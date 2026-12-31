import { applyOp, RULES_VERSION, type Op, type RunOp } from '../src/progression/ops';
import { levelOf, refresh } from '../src/progression/progress';
import { fresh, sanitize, type Profile } from '../src/save/profile';
import { SKINS } from '../src/player/skins';
import { checkName } from './names';
import { LIMITS, verify } from './verify';
/**
 * Fonction serveur « jeu ». Seul code autorisé à écrire dans la base.
 * /sync   : reçoit les actions du joueur, rejoue ses parties, applique les règles et renvoie le profil qui fait foi.
 * /compte : protéger un profil par mot de passe, le récupérer sur un autre appareil, le supprimer.
 */
export interface Env { url: string; secret: string; origins: string[] }
export interface Seat { id: string; seed: number; at: string }
export interface Result { id: string; ok: boolean; why?: string; ranked?: boolean }
export interface SyncReply { now: number; profile: Profile; sessions: Seat[]; results: Result[]; more: boolean; official: { score: number; dist: number; rank: number }; protected: boolean; rules: number }
interface Row { [k: string]: any; rev: number; play_clock: string; op_clock: string; imported: boolean; banned: boolean }
interface Loaded { quota: boolean; now: string; player: Row | null; done: string[]; sessions: { id: string; seed: number; rules: number; at: string }[] }

class Refus extends Error { constructor(public status: number, message: string) { super(message); } }
const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/; const DAY = 864e5;
const headers = (e: Env) => ({ 'content-type': 'application/json', apikey: e.secret, ...(e.secret.startsWith('sb_') ? {} : { authorization: 'Bearer ' + e.secret }) });
async function http(e: Env, method: string, path: string, body?: unknown, h: Record<string, string> = {}) { const r = await fetch(e.url + path, { method, headers: { ...headers(e), ...h }, body: body === undefined ? undefined : JSON.stringify(body) }); const t = await r.text(); let j: any = null; try { j = t ? JSON.parse(t) : null; } catch { /* réponse non JSON */ } return { ok: r.ok, status: r.status, j, t }; }
async function rpc<T>(e: Env, fn: string, args: unknown): Promise<T> { const r = await http(e, 'POST', '/rest/v1/rpc/' + fn, args); if (!r.ok) throw Object.assign(new Error(`${fn} : ${r.status} ${r.t.slice(0, 300)}`), { code: r.j?.code as string }); return r.j as T; }
async function who(e: Env, req: Request) { const a = req.headers.get('authorization') ?? ''; if (!/^Bearer .{20,}/.test(a)) throw new Refus(401, 'Connexion requise.'); const r = await http(e, 'GET', '/auth/v1/user', undefined, { authorization: a }); if (!r.ok || !UUID.test(r.j?.id)) throw new Refus(r.status >= 500 ? 503 : 401, 'Connexion expirée.'); return r.j.id as string; }

const toProfile = (r: Row): Profile => ({ ...sanitize({ v: 3, id: r.id, name: r.name, xp: r.xp, coins: r.coins, best: r.own_score, bestDist: r.own_dist, games: r.games, dist: r.total_dist, skins: r.skins, skin: r.skin, up: r.upgrades, daily: r.daily, weekly: r.weekly, ach: r.achievements, count: r.counts, login: r.login, settings: r.settings, board: r.history, title: r.title, tuto: r.tuto, lvlClaimed: r.lvl_claimed, created: Date.parse(r.created_at) }) });
const toRow = (p: Profile) => ({ name: p.name, level: levelOf(p.xp).level, xp: Math.min(2e9, Math.round(p.xp)), coins: Math.min(2e9, p.coins), games: p.games, total_dist: Math.round(p.dist), own_score: Math.min(2e9, p.best), own_dist: Math.min(2e9, p.bestDist), skins: p.skins, skin: p.skin, title: p.title, upgrades: p.up, achievements: p.ach, daily: p.daily, weekly: p.weekly, login: p.login, counts: p.count, settings: p.settings, history: p.board, tuto: p.tuto, lvl_claimed: p.lvlClaimed });

async function sync(e: Env, uid: string, b: any): Promise<SyncReply> {
  if (!UUID.test(b.device) || !Array.isArray(b.ops) || b.ops.length > LIMITS.ops) throw new Refus(400, 'Demande invalide.');
  const ops = (b.ops as Op[]).filter(o => o && typeof o === 'object' && UUID.test(o.id)); const runs = ops.filter(o => o.t === 'run') as (Op & RunOp)[]; const keep = (Array.isArray(b.keep) ? b.keep : []).filter((x: unknown) => typeof x === 'string' && UUID.test(x)).slice(0, 10);
  const seen = new Map<string, ReturnType<typeof verify>>(), replayed = (o: Op & RunOp, up: Record<string, number>) => { const k = o.id + JSON.stringify(up); let v = seen.get(k); if (!v) seen.set(k, v = verify(o, up)); return v; };   // un nouvel essai ne rejoue pas les parties
  for (let turn = 0; ; turn++) {
    const l = await rpc<Loaded>(e, 'bd_charger', { p_id: uid, p_runs: runs.map(o => o.id), p_sessions: runs.map(o => o.session).filter(s => typeof s === 'string' && UUID.test(s)) }); if (!l.quota) throw new Refus(429, 'Trop de demandes, réessaie dans une minute.');
    const now = Date.parse(l.now); let p: Profile, clock: number, opClock: number, imported = false;
    if (l.player) { if (l.player.banned) throw new Refus(403, 'Ce profil est suspendu.'); p = toProfile(l.player); clock = Date.parse(l.player.play_clock); opClock = Date.parse(l.player.op_clock); imported = l.player.imported; }
    else { p = fresh(); p.id = uid; p.name = checkName(b.name) ?? 'Recrue'; clock = now - DAY / 2; opClock = now - 7 * DAY; }
    if (b.settings && typeof b.settings === 'object') p.settings = sanitize({ settings: b.settings }).settings;
    const results: Result[] = [], rows: unknown[] = [], rejects: { why: string; detail: unknown }[] = []; const used = new Set<string>(); let ticks = 0, more = false;
    for (const o of ops) {
      const at = Math.max(opClock, Math.min(now, Number(o.at) || now)); let out: Result = { id: o.id, ok: false };
      if (o.t === 'run') {
        if (l.done.includes(o.id) || rows.some((r: any) => r.id === o.id)) { results.push({ id: o.id, ok: true, why: 'déjà comptée' }); continue; }
        const n = Number.isInteger(o.ticks) ? Math.max(1, o.ticks) : 1; if (ticks && ticks + n > LIMITS.batch) { more = true; break; }                                      // le reste partira dans la demande suivante
        const seat = l.sessions.find(s => s.id === o.session && !used.has(s.id)), sec = n / 120; clock = Math.max(clock, now - 7 * DAY);
        const v = clock + sec * 1000 > now + 30_000 ? { ok: false as const, why: 'temps de jeu impossible' } : seat && (Number(seat.seed) !== o.seed || sec > (now - Date.parse(seat.at)) / 1000 + 5) ? { ok: false as const, why: 'session' } : replayed(o, p.up); ticks += n;
        if (v.ok) { clock += sec * 1000; const ranked = !!seat && seat.rules === RULES_VERSION; if (seat) used.add(seat.id); applyOp(p, o, new Date(at), v.sim); rows.push({ id: o.id, session: seat?.id ?? null, ranked, score: Math.floor(v.sim.score), dist: Math.floor(v.sim.dist), coins: v.sim.stats.coins, ticks: o.ticks, seed: o.seed, skin: p.skin }); out = { id: o.id, ok: true, ranked }; }
        else { rejects.push({ why: v.why, detail: { score: Number(o.score) || 0, ticks: Number(o.ticks) || 0, v: Number(o.v) || 0, session: !!seat } }); out.why = v.why; }
      } else if (o.t === 'import') { if (imported) out.why = 'déjà repris'; else { applyOp(p, { t: 'import', p: clean(o.p) }, new Date(at)); imported = true; out.ok = true; } }
      else if (o.t === 'name') { const n = checkName(o.v); if (n) { p.name = n; out.ok = true; } else out.why = 'pseudo refusé'; }
      else { out.ok = applyOp(p, o, new Date(at)).ok; if (!out.ok) out.why = 'impossible'; }
      opClock = at; results.push(out);
    }
    refresh(p, new Date(now));
    try {
      const w = await rpc<any>(e, 'bd_enregistrer', { p_id: uid, p_rev: l.player?.rev ?? 0, p_row: { ...toRow(p), imported, play_clock: new Date(clock).toISOString(), op_clock: new Date(opClock).toISOString() }, p_runs: rows, p_rejects: rejects, p_device: b.device, p_keep: keep, p_want: Math.max(0, Math.min(6, Number(b.want) || 0)), p_rules: RULES_VERSION });
      if (!w.conflict) return { now: Date.now(), profile: { ...p, name: w.name }, sessions: w.sessions, results, more, official: { score: w.score, dist: w.dist, rank: w.score ? w.rank : 0 }, protected: w.protected, rules: RULES_VERSION };
    } catch (x) { if ((x as { code?: string }).code !== '23505' || turn > 3) throw x; }
    if (turn > 3) throw new Refus(409, 'Profil modifié en même temps ailleurs, nouvel essai dans un instant.');
  }
}
/** Ancienne sauvegarde : seuls des champs connus et des tenues existantes passent. */
const clean = (raw: unknown) => { const p = sanitize(raw); p.skins = p.skins.filter(s => SKINS.some(k => k.id === s)); return p; };

const mail = (uid: string) => `${uid}@joueurs.brodiro-run.invalid`;                                                   // adresse technique : aucun courriel n'est demandé ni envoyé
const login = (e: Env, uid: string, password: string) => http(e, 'POST', '/auth/v1/token?grant_type=password', { email: mail(uid), password });
const tokens = (j: any) => ({ access: j.access_token, refresh: j.refresh_token, expires: j.expires_in, uid: j.user.id });
async function account(e: Env, req: Request, b: any) {
  const quota = (key: string, max: number, seconds: number) => rpc<boolean>(e, 'bd_quota', { p_key: key, p_max: max, p_seconds: seconds });
  if (b.action === 'connexion') {
    const pass = String(b.password ?? ''), name = String(b.name ?? '').slice(0, 40); const ip = (req.headers.get('x-forwarded-for') ?? '').split(',')[0].trim(); const h = [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(e.secret + ip)))].slice(0, 12).map(x => x.toString(16).padStart(2, '0')).join('');
    if (!await quota('ip:' + h, 20, 900) || !await quota('nom:' + name.toLowerCase().replace(/:/g, ''), 60, 3600)) throw new Refus(429, 'Trop d’essais. Attends un quart d’heure.');
    const uid = pass.length >= 8 ? await rpc<string | null>(e, 'bd_joueur_par_nom', { p_name: name }) : null; const r = uid ? await login(e, uid, pass) : null; if (!r?.ok) throw new Refus(r && r.status >= 500 ? 503 : 403, 'Pseudo ou mot de passe incorrect.'); return tokens(r.j);
  }
  const uid = await who(e, req); if (!await quota('compte:' + uid, 10, 3600)) throw new Refus(429, 'Trop d’essais. Réessaie dans une heure.');
  if (b.action === 'proteger') {
    const pass = b.password; if (typeof pass !== 'string' || pass.length < 8 || new TextEncoder().encode(pass).length > 72) throw new Refus(400, 'Mot de passe : 8 caractères minimum.');
    const r = await http(e, 'PUT', '/auth/v1/admin/users/' + uid, { email: mail(uid), password: pass, email_confirm: true }); if (!r.ok) throw new Refus(r.status >= 500 ? 503 : 400, r.j?.error_code === 'weak_password' ? 'Mot de passe trop simple.' : 'Ce mot de passe n’a pas été accepté.');
    await rpc(e, 'bd_protege', { p_id: uid }); const s = await login(e, uid, pass); if (!s.ok) throw new Refus(503, 'Mot de passe enregistré, mais la reconnexion a échoué.'); return tokens(s.j);
  }
  if (b.action === 'supprimer') { const r = await http(e, 'DELETE', '/auth/v1/admin/users/' + uid); if (!r.ok && r.status !== 404) throw new Refus(503, 'La suppression a échoué.'); return { ok: true }; }
  throw new Refus(400, 'Demande invalide.');
}

export async function handle(req: Request, e: Env): Promise<Response> {
  const o = req.headers.get('origin') ?? ''; const cors = { 'access-control-allow-origin': e.origins.includes(o) ? o : e.origins[0], vary: 'origin', 'access-control-allow-headers': 'authorization, apikey, content-type', 'access-control-allow-methods': 'POST, OPTIONS', 'access-control-max-age': '86400' };
  const send = (status: number, j: unknown) => new Response(JSON.stringify(j), { status, headers: { ...cors, 'content-type': 'application/json', 'cache-control': 'no-store' } });
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors }); if (req.method !== 'POST') return send(405, { error: 'Méthode refusée.' });
  try {
    const t = await req.text(); if (t.length > LIMITS.bytes) throw new Refus(413, 'Demande trop volumineuse.'); let b: any; try { b = JSON.parse(t); } catch { b = null; } if (!b || typeof b !== 'object') throw new Refus(400, 'Demande invalide.'); const path = new URL(req.url).pathname;
    if (path.endsWith('/sync')) return send(200, await sync(e, await who(e, req), b)); if (path.endsWith('/compte')) return send(200, await account(e, req, b)); return send(404, { error: 'Adresse inconnue.' });
  } catch (x) { if (x instanceof Refus) return send(x.status, { error: x.message }); console.error(x); return send(500, { error: 'Le serveur a trébuché.' }); }
}
