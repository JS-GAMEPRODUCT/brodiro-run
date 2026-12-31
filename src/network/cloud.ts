import { RULES_VERSION, applyOp, type Act, type Op } from '../progression/ops';
import type { RunLike } from '../progression/progress';
import { sanitize, type Store } from '../save/profile';
import type { Seat, SyncReply } from '../../server/api';
/**
 * Classement et sauvegarde en ligne. Le jeu reste jouable sans réseau : chaque action est appliquée tout de suite, gardée dans une file sur l'appareil,
 * puis envoyée. Le serveur refait le calcul et renvoie le profil qui fait foi. Sans adresse configurée, tout ceci est inactif et le jeu reste purement local.
 */
const URL_ = ((import.meta.env.VITE_SUPABASE_URL as string | undefined) ?? '').replace(/\/$/, ''), KEY = (import.meta.env.VITE_SUPABASE_KEY as string | undefined) ?? '';
export type Board = 'score' | 'week' | 'dist'; export interface Entry { rank: number; name: string; level?: number; skin?: string; value: number; me?: boolean; total?: number }
export type Status = 'off' | 'new' | 'sync' | 'ok' | 'offline' | 'login' | 'banned';
export type Notice = { t: 'record'; rank: number; score: number } | { t: 'refused'; why: string } | { t: 'name'; name: string; why?: string } | { t: 'login' } | { t: 'update' };
type Stored = Op & { res?: RunLike };                                                                                    // res : résultat local, jamais envoyé
interface State { uid: string; access: string; refresh: string; exp: number; device: string; pool: Seat[]; live: { id: string; until: number }[]; ops: Stored[]; skew: number; guard: boolean; official: SyncReply['official']; at: number }
class Http extends Error { constructor(public status: number, message: string) { super(message); } }
const LS = 'brodiro-run-cloud', MIN = 6e4, uid = () => { const a = crypto.getRandomValues(new Uint8Array(16)); a[6] = a[6] & 15 | 64; a[8] = a[8] & 63 | 128; const h = [...a].map(x => x.toString(16).padStart(2, '0')).join(''); return [h.slice(0, 8), h.slice(8, 12), h.slice(12, 16), h.slice(16, 20), h.slice(20)].join('-'); };
const blank = (): State => ({ uid: '', access: '', refresh: '', exp: 0, device: uid(), pool: [], live: [], ops: [], skew: 0, guard: false, official: { score: 0, dist: 0, rank: 0 }, at: 0 });
/** Un seul onglet à la fois envoie ou renouvelle la connexion. */
const locked = <T>(name: string, f: () => Promise<T>): Promise<T> => navigator.locks ? navigator.locks.request('brodiro-' + name, f) as Promise<T> : f();

export class Cloud {
  readonly on = !!URL_ && !!KEY; status: Status = this.on ? 'new' : 'off'; private s: State; private mem = false; private busy: Promise<boolean> | null = null; private timer = 0; private fails = 0; private full = false;
  constructor(private store: Store, private changed: () => void, private notice: (n: Notice) => void) {
    const old = this.read(); this.s = old ?? blank(); if (!this.on) return;
    if (!old) { const p = store.p; if (store.status !== 'new' && (p.games || p.coins || p.xp)) this.s.ops.push({ t: 'import', p: JSON.parse(JSON.stringify(p)), id: uid(), at: Date.now() }); this.write(); }   // sauvegarde d'avant le jeu en ligne : reprise une seule fois
    addEventListener('online', () => this.soon(500)); addEventListener('offline', () => this.set('offline')); document.addEventListener('visibilitychange', () => { if (!document.hidden && (this.s.ops.length || Date.now() - this.s.at > 5 * MIN)) this.soon(800); });
  }
  get pending() { return this.s.ops.length; } get guarded() { return this.s.guard; } get official() { return this.s.official; } get syncedAt() { return this.s.at; }
  /** Heure du serveur : un téléphone mal réglé ne décale ni les missions ni les semaines. */
  now() { return new Date(Date.now() + this.s.skew); }
  private read(): State | null { try { const r = JSON.parse(localStorage.getItem(LS) ?? 'null'); return r && typeof r.device === 'string' && Array.isArray(r.ops) ? { ...blank(), ...r } : null; } catch { return null; } }
  private write() { try { localStorage.setItem(LS, JSON.stringify(this.s)); } catch { this.mem = true; } }
  private edit(f: (s: State) => void) { if (!this.mem) this.s = this.read() ?? this.s; f(this.s); this.write(); }
  private set(s: Status) { if (this.status === s || this.status === 'off') return; this.status = s; this.changed(); }

  /** Met une action en file. Elle a déjà été appliquée au profil local. */
  push(a: Act, res?: RunLike) { if (!this.on) return; this.edit(s => { s.ops.push({ ...a, id: uid(), at: this.now().getTime(), res: res && { score: res.score, stats: res.stats } }); if (a.t === 'run') s.live = s.live.filter(x => x.id !== a.session); }); this.soon(a.t === 'run' ? 50 : 700); }
  /** Parcours tiré par le serveur, à usage unique. Sans lui (hors ligne trop longtemps), la course compte pour la progression mais pas pour le classement. */
  seat(): Seat | undefined { if (!this.on) return; let r: Seat | undefined; this.edit(s => { const now = this.now().getTime(); s.pool = s.pool.filter(x => Date.parse(x.at) > now - 6.5 * 1440 * MIN); r = s.pool.shift(); s.live = s.live.filter(x => x.until > now); if (r) s.live.push({ id: r.id, until: now + 60 * MIN }); }); return r; }
  soon(ms = 0) { if (!this.on) return; clearTimeout(this.timer); this.timer = setTimeout(() => void this.sync(), ms) as unknown as number; }

  sync(): Promise<boolean> { if (!this.on || this.status === 'login') return Promise.resolve(false); return this.busy ??= locked('envoi', () => this.run()).finally(() => { this.busy = null; if (this.s.ops.length && this.status === 'ok') this.soon(300); }); }
  private async run() {
    if (!this.s.refresh && !this.store.p.name) return false; if (!navigator.onLine) { this.set('offline'); return false; } if (this.status !== 'ok') this.set('sync');
    try {
      for (let i = 0; i < 20; i++) {
        if (!this.mem) this.s = this.read() ?? this.s; const now = this.now().getTime(), ops: Op[] = []; let ticks = 0, size = 0;
        for (const { res: _, ...o } of this.s.ops) { const n = JSON.stringify(o).length; ticks += o.t === 'run' ? o.ticks : 0; size += n; if (ops.length && (ops.length >= 40 || ticks > 180000 || size > 300000)) break; ops.push(o as Op); }
        const live = this.s.live.filter(x => x.until > now).map(x => x.id), held = this.s.ops.flatMap(o => o.t === 'run' && o.session ? [o.session] : []);
        const r = await this.call<SyncReply>('/functions/v1/jeu/sync', { device: this.s.device, name: this.store.p.name, settings: this.store.p.settings, ops, keep: [...new Set([...this.s.pool.map(x => x.id), ...live, ...held])].slice(-10), want: 3 + Math.min(3, live.length) }); this.adopt(r, ops.map(o => o.id)); if (!r.more && !this.s.ops.length) break;
      }
      this.fails = 0; this.set('ok'); this.changed(); return true;
    } catch (e) {
      const st = (e as Http).status; if (st === 403) { this.set('banned'); return false; } if (this.status === 'login' as Status) return false;
      if (st === 413) this.edit(s => { s.ops.shift(); });                                                                  // action démesurée : elle ne doit pas bloquer les suivantes
      this.set('offline'); this.soon(Math.min(300, 4 * 3 ** this.fails++) * 1000); return false;
    }
  }
  /** Prend le profil du serveur, puis rejoue par-dessus les actions qu'il n'a pas encore reçues. */
  private adopt(r: SyncReply, asked: string[]) {
    const was = this.s.official, first = !this.s.at, done = new Map(r.results.map(x => [x.id, x])); if (!r.more) for (const id of asked) if (!done.has(id)) done.set(id, { id, ok: false }); const sent = this.s.ops.filter(o => done.has(o.id));
    this.edit(s => { const d = r.now - Date.now(); s.skew = Math.abs(d) < 3000 ? 0 : d; s.ops = s.ops.filter(o => !done.has(o.id)); const busy = new Set([...s.live.map(x => x.id), ...s.ops.map(o => o.t === 'run' ? o.session : '')]); s.pool = r.sessions.filter(x => !busy.has(x.id)); s.guard = r.protected; s.official = r.official; s.at = Date.now(); s.uid = r.profile.id; });
    const p = sanitize(r.profile), mine = this.store.p; if (!this.full) p.settings = mine.settings; this.full = false; for (const o of this.s.ops) applyOp(p, o, new Date(o.at), o.res); const named = sent.some(o => o.t === 'name' && done.get(o.id)!.ok); this.store.p = p; this.store.save(); this.changed();
    for (const o of sent) { const x = done.get(o.id)!; if (!x.ok && o.t === 'run') this.notice({ t: 'refused', why: x.why ?? '' }); if (!x.ok && o.t === 'import') this.notice({ t: 'refused', why: 'import' }); if (!x.ok && o.t === 'name') this.notice({ t: 'name', name: p.name, why: x.why }); }
    if ((named || first) && mine.name && mine.name !== p.name) this.notice({ t: 'name', name: p.name });                  // pseudo déjà pris : le serveur a ajouté un numéro
    if (r.official.score > was.score && sent.some(o => o.t === 'run')) this.notice({ t: 'record', rank: r.official.rank, score: r.official.score }); if (r.rules > RULES_VERSION) this.notice({ t: 'update' });
  }

  async board(type: Board, week: string | null): Promise<Entry[]> { if (this.s.ops.length || !this.s.refresh) await this.sync(); const r = await this.call<{ rang: number; nom: string; niveau: number; tenue: string; valeur: number; moi: boolean; total: number }[]>('/rest/v1/rpc/classement', { p_type: type, p_week: week }); return r.map(x => ({ rank: x.rang, name: x.nom, level: x.niveau, skin: x.tenue, value: x.valeur, me: x.moi, total: x.total })); }
  async protect(password: string) { if (!await this.sync()) throw new Http(0, 'Connexion au serveur impossible.'); this.enter(await this.call<Tokens>('/functions/v1/jeu/compte', { action: 'proteger', password })); this.edit(s => { s.guard = true; }); this.changed(); }
  /** Retrouve un profil protégé. La progression de cet appareil est d'abord envoyée, et une copie de secours est gardée. */
  async recover(name: string, password: string) {
    const t = await this.fetch<Tokens>('/functions/v1/jeu/compte', { action: 'connexion', name, password }); if (t.uid !== this.s.uid) { if (this.s.refresh) await this.sync(); try { localStorage.setItem('brodiro-run-avant', this.store.export()); } catch { /* stockage plein */ } this.edit(s => { s.ops = []; s.pool = []; s.live = []; s.official = blank().official; s.at = Date.now(); }); }
    this.enter(t); this.full = true; this.status = 'sync'; if (!await this.sync()) throw new Http(0, 'Profil trouvé, mais le serveur ne répond plus. Réessaie.');
  }
  /** Supprime le profil en ligne et ses scores, puis repart de zéro sur cet appareil. */
  async remove() { if (this.s.refresh) await this.call('/functions/v1/jeu/compte', { action: 'supprimer' }); this.edit(s => { Object.assign(s, blank()); }); this.status = 'new'; this.store.reset(); this.store.p.name = ''; this.store.save(); this.changed(); }

  private enter(t: Tokens) { this.edit(s => { s.uid = t.uid; s.access = t.access; s.refresh = t.refresh; s.exp = Date.now() + t.expires * 1000; }); }
  private async fetch<T>(path: string, body: unknown, token = ''): Promise<T> { const c = new AbortController(), k = setTimeout(() => c.abort(), 20000); try { const r = await fetch(URL_ + path, { method: 'POST', headers: { 'content-type': 'application/json', apikey: KEY, ...(token ? { authorization: 'Bearer ' + token } : {}) }, body: JSON.stringify(body), signal: c.signal }); const j = await r.json().catch(() => null); if (!r.ok) throw new Http(r.status, j?.error && typeof j.error === 'string' ? j.error : 'Le serveur ne répond pas.'); return j as T; } catch (e) { throw e instanceof Http ? e : new Http(0, 'Connexion au serveur impossible.'); } finally { clearTimeout(k); } }
  private async call<T>(path: string, body: unknown): Promise<T> { if (!this.s.refresh || this.s.exp < Date.now() + MIN) await this.renew(); const used = this.s.access; try { return await this.fetch<T>(path, body, used); } catch (e) { if ((e as Http).status !== 401) throw e; await this.renew(used); return this.fetch<T>(path, body, this.s.access); } }
  /** Ouvre une identité anonyme au premier passage, sinon renouvelle la connexion. */
  private renew(bad = '') {
    return locked('jeton', async () => {
      if (!this.mem) this.s = this.read() ?? this.s; if (this.s.refresh && this.s.access !== bad && this.s.exp > Date.now() + MIN) return;   // un autre onglet vient de le faire
      type R = { access_token: string; refresh_token: string; expires_in: number; user: { id: string } }; const enter = (r: R) => this.enter({ access: r.access_token, refresh: r.refresh_token, expires: r.expires_in, uid: r.user.id });
      if (this.s.refresh) try { return enter(await this.fetch<R>('/auth/v1/token?grant_type=refresh_token', { refresh_token: this.s.refresh })); } catch (e) {
        if (![400, 401, 403].includes((e as Http).status)) throw e; if (this.s.guard) { this.set('login'); this.notice({ t: 'login' }); throw new Http(401, 'Mot de passe demandé.'); }
        const p = JSON.parse(JSON.stringify(this.store.p)); this.edit(s => { Object.assign(s, blank(), { device: s.device, ops: [{ t: 'import', p, id: uid(), at: Date.now() }] }); });   // identité perdue : la progression locale repart sur une nouvelle
      }
      enter(await this.fetch<R>('/auth/v1/signup', { data: {} }));
    });
  }
}
interface Tokens { access: string; refresh: string; expires: number; uid: string }
