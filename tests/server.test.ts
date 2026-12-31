import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { handle } from '../server/api';
import { checkName } from '../server/names';
import { Bot } from '../src/gameplay/bot';
import { RunSim } from '../src/gameplay/sim';
import { RULES_VERSION, packLog, unpackLog, type Act, type Op, type RunOp } from '../src/progression/ops';
import { weekStart } from '../src/progression/progress';
import { fresh } from '../src/save/profile';
import type { SyncReply } from '../server/api';
// @ts-expect-error module JavaScript sans types
import { start } from '../server/emulateur.mjs';

let emu: any; beforeAll(async () => { emu = await start({ handle }); }, 60000); afterAll(() => emu.close());
const uuid = () => crypto.randomUUID(); const op = (a: Act, at = Date.now()): Op => ({ ...a, id: uuid(), at });
const post = async (path: string, body: unknown, token = '', key = 'publique') => { const r = await fetch(emu.url + path, { method: 'POST', headers: { apikey: key, ...(token ? { authorization: 'Bearer ' + token } : {}) }, body: JSON.stringify(body) }); const t = await r.text(); return { status: r.status, j: t ? JSON.parse(t) : null }; };
class Player {
  token = ''; uid = ''; device = uuid(); seats: SyncReply['sessions'] = []; last!: SyncReply; constructor(public name: string) { }
  async open() { const r = await post('/auth/v1/signup', {}); this.token = r.j.access_token; this.uid = r.j.user.id; await this.sync(); return this; }
  async raw(ops: Op[], x: object = {}) { return post('/functions/v1/jeu/sync', { device: this.device, name: this.name, ops, keep: this.seats.map(s => s.id), want: 3, ...x }, this.token); }
  async sync(ops: Op[] = [], x: object = {}) { const r = await this.raw(ops, x); if (r.status !== 200) throw new Error(r.status + JSON.stringify(r.j)); this.last = r.j; this.seats = r.j.sessions; return this.last; }
  /** Simule le temps réel (parties ouvertes il y a une heure) et fixe les parcours, pour que les scores comparés soient toujours les mêmes. */
  async wait() { for (const [i, x] of this.seats.entries()) { x.seed = 500 + i; await emu.db.query("update public.sessions set created_at = now() - interval '1 hour', seed = $2 where id = $1", [x.id, x.seed]); } }
  seat() { return this.seats.shift()!; }
  async board(type = 'score', week: string | null = null) { return (await post('/rest/v1/rpc/classement', { p_type: type, p_week: week }, this.token)).j as any[]; }
}
const run = (seed: number, sec: number, session?: string, up: Record<string, number> = {}): RunOp => { const s = new RunSim({ seed, up }), b = new Bot(s); while (!s.over && s.time < sec) { b.update(); s.step(); s.events.length = 0; } while (!s.over) { s.step(); s.events.length = 0; } return { t: 'run', v: RULES_VERSION, seed, ticks: s.tick, log: packLog(s.inputs), up, session, score: s.score }; };

it('le journal des commandes se compresse sans perte', () => { const i: [number, number][] = [[1, 5], [9, 1], [9, 2], [4000, 4]]; expect(unpackLog(packLog(i))).toEqual(i); });
it('filtre les pseudos', () => { expect(checkName('  Brodi  5LE ')).toBe('Brodi 5LE'); expect(checkName('<b>Zoé</b>')).toBe('bZoéb'); for (const n of ['Admin', 'C0nnard', 'x', '<>', 'H1tler', 42]) expect(checkName(n)).toBeNull(); for (const n of ['Конст', '小鸭', 'Bec d’Acier', 'Constance', 'Nathan']) expect(checkName(n)).toBe(n); });

describe('parties et classement', () => {
  it('inscrit une vraie partie une seule fois, avec le score recalculé', async () => {
    const a = await new Player('Alpha').open(); expect(a.seats.length).toBe(3); expect(a.last.profile.name).toBe('Alpha'); await a.wait();
    const s = a.seat(), o = op(run(s.seed, 40, s.id)); const r = await a.sync([o]); expect(r.results[0]).toMatchObject({ ok: true, ranked: true }); expect(r.official.score).toBe(Math.floor(o.t === 'run' ? o.score : 0)); expect(r.profile.games).toBe(1); expect(r.sessions.length).toBe(3);
    const again = await a.sync([o]); expect(again.profile.coins).toBe(r.profile.coins); expect(again.profile.games).toBe(1); expect((await a.board()).filter(x => x.nom === 'Alpha')).toMatchObject([{ valeur: r.official.score, moi: true }]);
    const same = await a.sync([op({ ...o, session: s.id } as Act)]); expect(same.results[0].ranked).toBe(false);                    // même partie sous un autre identifiant : le parcours autorisé est déjà consommé
  });
  it('refuse les parties inventées', async () => {
    const a = await new Player('Tricheur').open(); await a.wait(); const s = a.seats[0], g = run(s.seed, 30, s.id); const why = async (x: Partial<RunOp>) => (await a.sync([op({ ...g, ...x })])).results[0];
    expect(await why({ score: g.score + 5000 })).toMatchObject({ ok: false, why: 'score différent' }); expect(await why({ seed: s.seed + 1 })).toMatchObject({ ok: false, why: 'session' }); expect(await why({ up: { magnet: 5 } })).toMatchObject({ ok: false, why: 'améliorations' }); expect(await why({ v: 1 })).toMatchObject({ ok: false, why: 'version' });
    expect((await why({ log: g.log.slice(6) })).ok).toBe(false); expect((await why({ log: [9999999 * 8 + 1] })).ok).toBe(false); expect((await why({ ticks: NaN })).ok).toBe(false); expect((await why({ log: 'x' as any })).ok).toBe(false);
    expect(a.last.profile).toMatchObject({ games: 0, coins: 0, best: 0 }); expect((await a.board()).some(x => x.moi)).toBe(false); expect((await emu.db.query('select count(*)::int as n from public.rejects where player_id = $1', [a.uid])).rows[0].n).toBe(8);
  });
  it('refuse une partie plus longue que le temps écoulé', async () => { const a = await new Player('Pressé').open(); const s = a.seat(); expect((await a.sync([op(run(s.seed, 30, s.id))])).results[0]).toMatchObject({ ok: false, why: 'session' }); });
  it('limite le temps de jeu total à l’horloge réelle', async () => { const a = await new Player('Marathon').open(); await emu.db.query('update public.players set play_clock = now() where id = $1', [a.uid]); expect((await a.sync([op(run(77, 60))])).results[0].why).toBe('temps de jeu impossible'); });
  it('compte une partie hors ligne pour la progression, pas pour le classement', async () => { const a = await new Player('Hors ligne').open(); const r = await a.sync([op(run(1234, 30))]); expect(r.results[0]).toMatchObject({ ok: true, ranked: false }); expect(r.profile.best).toBeGreaterThan(0); expect(r.official.score).toBe(0); expect((await a.board()).some(x => x.moi)).toBe(false); });
  it('classe deux joueurs, une ligne chacun, sur les trois tableaux', async () => {
    const [a, b] = [await new Player('Duel').open(), await new Player('Duel').open()]; expect(b.last.profile.name).toBe('Duel 2'); await a.wait(); await b.wait();
    const s1 = a.seat(), s2 = a.seat(), s3 = b.seat(); await a.sync([op(run(s1.seed, 20, s1.id)), op(run(s2.seed, 60, s2.id))]); await b.sync([op(run(s3.seed, 40, s3.id))]);
    for (const t of ['score', 'week', 'dist']) { const l = await b.board(t), n = l.filter(x => x.nom.startsWith('Duel')); expect(n.map(x => x.nom)).toEqual(['Duel', 'Duel 2']); expect(n.map(x => x.moi)).toEqual([false, true]); expect(l.map(x => x.valeur)).toEqual(l.map(x => x.valeur).sort((x, y) => y - x)); expect(l.map(x => x.rang)).toEqual(l.map((_, i) => i + 1)); }
    expect(b.last.official.rank).toBe((await b.board()).find(x => x.moi)!.rang);
  });
  it('garde les semaines passées et recommence le lundi, heure de Paris', async () => {
    const a = await new Player('Hebdo').open(); await a.wait(); const s = a.seat(); await a.sync([op(run(s.seed, 20, s.id))]); const now = weekStart(), prev = weekStart(new Date(), 1); expect((await emu.db.query('select public.bd_semaine()::text as w')).rows[0].w).toBe(now);
    await emu.db.query('update public.weekly_scores set week = $1 where player_id = $2', [prev, a.uid]); expect((await a.board('week')).some(x => x.moi)).toBe(false); expect((await a.board('week', prev)).some(x => x.moi)).toBe(true); expect((await a.board()).some(x => x.moi)).toBe(true);
    for (const t of ['2027-03-28T21:59:59Z', '2027-03-28T22:00:00Z', '2027-10-31T22:59:59Z', '2027-10-31T23:00:00Z', '2026-12-31T12:00:00Z']) expect((await emu.db.query("select date_trunc('week', $1::text::timestamptz at time zone 'Europe/Paris')::date::text as w", [t])).rows[0].w).toBe(weekStart(new Date(t)));
  });
});

describe('progression', () => {
  const rich = (p: Player, n: number) => emu.db.query('update public.players set coins = $2 where id = $1', [p.uid, n]);
  it('vérifie les achats', async () => {
    const a = await new Player('Client').open(); expect((await a.sync([op({ t: 'skin', v: 'vip' }), op({ t: 'equip', v: 'vip' }), op({ t: 'up', v: 'magnet', n: 0 }), op({ t: 'title', v: 'Maréchal canard' })])).results.map(r => r.ok)).toEqual([false, false, false, false]);
    await rich(a, 2000); const buy = op({ t: 'skin', v: 'pilote' }), up = op({ t: 'up', v: 'magnet', n: 0 }); await a.sync([buy, up]); const r = await a.sync([buy, up, op({ t: 'up', v: 'magnet', n: 0 }), op({ t: 'up', v: 'inconnu', n: 0 }), op({ t: 'skin', v: 'inconnue' })]);
    expect(r.profile).toMatchObject({ coins: 700, skin: 'pilote', up: { magnet: 1 } }); expect(r.profile.skins).toEqual(['classic', 'pilote']);
  });
  it('ne verse le solde du jour et les missions qu’une fois', async () => {
    const a = await new Player('Soldat').open(), l = a.last.profile.login, m = a.last.profile.daily; const r = await a.sync([op({ t: 'daily', key: l.key }), op({ t: 'daily', key: l.key }), op({ t: 'claim', w: false, key: m.key, m: m.list[0].id }), op({ t: 'daily', key: '2020-01-01' })]); expect(r.results.map(x => x.ok)).toEqual([true, true, false, false]); expect(r.profile.coins).toBe(100);
    await emu.db.query("update public.players set daily = jsonb_set(daily, '{list,0,prog}', daily -> 'list' -> 0 -> 'goal') where id = $1", [a.uid]); const c = () => op({ t: 'claim', w: false, key: m.key, m: m.list[0].id }); await a.sync([c()]); expect((await a.sync([c(), c()])).profile.coins).toBe(100 + m.list[0].reward);
  });
  it('reprend une ancienne sauvegarde une seule fois, plafonnée, sans record officiel', async () => {
    const a = await new Player('Ancien').open(); await rich(a, 10); const p = { ...fresh(), coins: 9e8, xp: 50000, best: 45000, bestDist: 9000, games: 80, skins: ['classic', 'pirate', 'fausse'], up: { magnet: 3, boots: 99 }, count: { coins: 5000 } }; const r = await a.sync([op({ t: 'import', p })]);
    expect(r.profile).toMatchObject({ coins: 52610, xp: 50000, best: 45000, games: 80, up: { magnet: 3, boots: 5 } }); /* 10 + 50 000 (plafond) + succès de distance 100 + 1 500 + 1 000 */ expect(r.profile.skins).toEqual(['classic', 'pirate']); expect(r.official).toMatchObject({ score: 0, dist: 0, rank: 0 }); const again = await a.sync([op({ t: 'import', p })]); expect(again.results[0].ok).toBe(false); expect(again.profile.coins).toBe(r.profile.coins); expect((await a.board()).some(x => x.moi)).toBe(false);
  });
  it('additionne deux appareils qui envoient en même temps', async () => { const a = await new Player('Double').open(); const o = [op(run(11, 20)), op(run(12, 20)), op(run(13, 20))]; await Promise.all(o.map(x => a.raw([x], { device: uuid(), keep: [] }))); const r = await a.sync(o); expect(r.profile.games).toBe(3); expect(r.results.every(x => x.ok)).toBe(true); });
  it('découpe un gros envoi', async () => { const a = await new Player('Gros').open(); await emu.db.query("update public.players set play_clock = now() - interval '6 days' where id = $1", [a.uid]); const g = run(5, 20); const r = await a.sync([op(g), op({ ...g, ticks: 120 * 60 * 25 }), op(g)]); expect(r.more).toBe(true); expect(r.results.length).toBe(1); });
});

describe('sécurité', () => {
  it('interdit toute écriture directe et toute lecture chez les autres', async () => {
    const a = await new Player('Curieux').open(), b = await new Player('Victime').open(); const direct = async (m: string, table: string, body?: object, tok = a.token) => { const r = await fetch(`${emu.url}/rest/v1/${table}`, { method: m, headers: { apikey: 'publique', authorization: 'Bearer ' + tok }, body: body && JSON.stringify(body) }); return { status: r.status, j: await r.json() as any }; };
    expect((await direct('PATCH', 'players', { coins: 999999 })).status).toBe(403); expect((await direct('POST', 'weekly_scores', { week: '2026-12-28', player_id: a.uid, score: 9e8, skin: 'classic' })).status).toBe(403); expect((await direct('DELETE', 'players')).status).toBe(403); expect((await direct('POST', 'runs', { id: uuid() })).status).toBe(403);
    const mine = await direct('GET', 'players'); expect(mine.j.map((x: any) => x.id)).toEqual([a.uid]); for (const t of ['sessions', 'weekly_scores', 'rejects', 'quotas']) expect((await direct('GET', t)).status).toBe(403);
    for (const f of [['bd_enregistrer', { p_id: b.uid, p_rev: 1, p_row: {}, p_runs: [], p_rejects: [], p_device: uuid(), p_keep: [], p_want: 1, p_rules: 2 }], ['bd_charger', { p_id: b.uid, p_runs: [], p_sessions: [] }], ['bd_quota', { p_key: 'x', p_max: 1, p_seconds: 60 }], ['bd_joueur_par_nom', { p_name: 'Victime' }], ['bd_protege', { p_id: b.uid }]] as const) for (const t of [a.token, '']) expect((await post('/rest/v1/rpc/' + f[0], f[1], t)).status, f[0]).toBe(403);
    expect((await post('/rest/v1/rpc/classement', { p_type: 'score' })).status).toBe(403); expect(Object.keys((await a.board())[0]).sort()).toEqual(['moi', 'niveau', 'nom', 'rang', 'tenue', 'total', 'valeur']);
  });
  it('exige une identité et limite les demandes', async () => { expect((await post('/functions/v1/jeu/sync', { ops: [] })).status).toBe(401); expect((await post('/functions/v1/jeu/sync', { ops: [] }, 'emu.' + 'f'.repeat(48))).status).toBe(401); const a = await new Player('Spam').open(); expect((await a.raw([], { device: 'x' })).status).toBe(400); let last = 200; for (let i = 0; i < 45 && last === 200; i++) last = (await a.raw([])).status; expect(last).toBe(429); });
  it('protège, récupère et supprime un profil', async () => {
    const a = await new Player('Coffre').open(); const acc = (b: object, t = '') => post('/functions/v1/jeu/compte', b, t); expect((await acc({ action: 'connexion', name: 'Coffre', password: 'motdepasse' })).status).toBe(403); expect((await acc({ action: 'proteger', password: 'court' }, a.token)).status).toBe(400);
    const s = await acc({ action: 'proteger', password: 'plume-et-train' }, a.token); expect(s.status).toBe(200); expect(s.j.uid).toBe(a.uid); expect((await a.raw([])).status).toBe(401); a.token = s.j.access; expect((await a.sync()).protected).toBe(true);
    expect((await acc({ action: 'connexion', name: 'coffre', password: 'mauvais-mdp' })).status).toBe(403); const b = new Player('Coffre'); const c = await acc({ action: 'connexion', name: 'coffre', password: 'plume-et-train' }); b.token = c.j.access; expect((await b.sync()).profile.id).toBe(a.uid);
    expect((await acc({ action: 'supprimer' }, b.token)).status).toBe(200); expect((await emu.db.query('select count(*)::int as n from public.players where id = $1', [a.uid])).rows[0].n).toBe(0); let last = 403; for (let i = 0; i < 25 && last === 403; i++) last = (await acc({ action: 'connexion', name: 'Coffre', password: 'essai-' + i })).status; expect(last).toBe(429);
  });
});
