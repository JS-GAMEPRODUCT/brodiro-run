import { describe, expect, it } from 'vitest';
import { Store, fresh, sanitize } from '../src/save/profile';
import { buySkin, buyUp, claim, claimDaily, commitRun, levelOf, refresh } from '../src/progression/progress';
import { RunSim } from '../src/gameplay/sim';
import { Bot } from '../src/gameplay/bot';
const mem = (o: Record<string, string> = {}) => ({ o, getItem: (k: string) => o[k] ?? null, setItem: (k: string, v: string) => { o[k] = v; } });
describe('sauvegarde', () => {
  it('aller-retour', () => { const m = mem(), a = new Store(m); expect(a.status).toBe('new'); a.p.coins = 1234; a.p.name = 'Coin'; a.save(); const b = new Store(m); expect(b.p.coins).toBe(1234); expect(b.p.id).toBe(a.p.id); expect(b.status).toBe('ok'); });
  it('restaure la copie de secours si la sauvegarde est corrompue', () => { const m = mem(), a = new Store(m); a.p.coins = 10; a.save(); a.p.coins = 20; a.save(); m.o['brodiro-run'] = m.o['brodiro-run'].replace('"coins":20', '"coins":99'); const b = new Store(m); expect(b.status).toBe('restored'); expect(b.p.coins).toBe(10); });
  it('répare des données invalides', () => { const p = sanitize({ coins: -5, xp: NaN, name: '<b>Bob</b>', skins: ['vip', 3], skin: 'dore', up: { magnet: 99 }, settings: { master: 7 } }); expect(p.coins).toBe(0); expect(p.xp).toBe(0); expect(p.name).not.toMatch(/[<>]/); expect(p.skins).toEqual(['classic', 'vip']); expect(p.skin).toBe('classic'); expect(p.up.magnet).toBe(5); expect(p.settings.master).toBe(1); });
  it('migre les anciennes versions', () => { const p = sanitize({ v: 1, pieces: 500, scores: [{ score: 3, dist: 2 }] }); expect(p.coins).toBe(500); expect(p.board[0].score).toBe(3); });
  it('exporte et importe un code', () => { const a = new Store(mem()); a.p.name = 'Éclair'; a.p.coins = 77; const b = new Store(mem()); expect(b.import(a.export())).toBe(true); expect(b.p.name).toBe('Éclair'); expect(b.p.coins).toBe(77); expect(b.import('nimporte')).toBe(false); });
});
describe('progression', () => {
  it('une partie met à jour missions, niveau, pièces et classement', () => { const p = fresh(); refresh(p); const s = new RunSim({ seed: 12 }); const bot = new Bot(s); while (!s.over && s.b.s < 1500) { bot.update(); s.step(); s.events.length = 0; } const r = commitRun(p, s); expect(p.games).toBe(1); expect(p.coins).toBeGreaterThanOrEqual(s.stats.coins); expect(r.ach.map(a => a.id)).toContain('km1'); expect(levelOf(p.xp).level).toBeGreaterThan(1); expect(p.board).toHaveLength(1); });
  it('récompense quotidienne une seule fois, série conservée le lendemain', () => { const p = fresh(); refresh(p, new Date('2027-01-05T22:59:00Z')); expect(claimDaily(p)).toBe(100); expect(claimDaily(p)).toBe(0); refresh(p, new Date('2027-01-05T23:01:00Z')); expect(p.login.streak).toBe(2); expect(claimDaily(p)).toBe(150); refresh(p, new Date('2027-01-08T23:00:00Z')); expect(p.login.streak).toBe(1); });
  it('achats impossibles sans solde, jamais deux fois', () => { const p = fresh(); expect(buySkin(p, 'recrue')).toBe(false); p.coins = 900; expect(buySkin(p, 'recrue')).toBe(true); expect(p.coins).toBe(400); expect(buySkin(p, 'recrue')).toBe(false); expect(buyUp(p, 'magnet')).toBe(true); expect(p.coins).toBe(100); expect(buyUp(p, 'magnet')).toBe(false); });
  it('une mission ne se réclame qu’une fois', () => { const p = fresh(); refresh(p); const m = p.daily.list[0]; expect(claim(p, m)).toBe(0); m.prog = m.goal; expect(claim(p, m)).toBe(m.reward); expect(claim(p, m)).toBe(0); });
});
