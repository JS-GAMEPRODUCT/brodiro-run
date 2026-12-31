import { describe, expect, it } from 'vitest';
import { RunSim, replay } from '../src/gameplay/sim';
import { Bot } from '../src/gameplay/bot';
import { Act, Body, type Ob } from '../src/gameplay/body';
import { findPath } from '../src/generation/validator';
import { OB } from '../src/obstacles/defs';
import { DT, RUN } from '../src/config/balance';
const mk = (type: string, lane: number, s: number, x: Partial<Ob> = {}): Ob => { const d = OB[type]; return { id: Math.round(s * 10 + lane + 2), type, kind: d.kind, lane, s, len: d.len, y0: d.y0, y1: d.y1, smash: d.smash, k: 0, m: 0, D: 0, x0: lane * 2.2, pa: 0, pb: 0, drop: 0, flip: false, gone: false, missed: false, hw: 1, ...x }; };
const wall = (t: string, s: number) => [-1, 0, 1].map(l => mk(t, l, s));
const empty = (s: RunSim, obs: Ob[] = []) => { s.gen.t = { obs, coins: [], pows: [], evs: [], rails: [] }; s.gen.cur = 1e9; return s; };
const run = (s: RunSim, sec: number, at: Record<number, number> = {}) => { const n = Math.round(sec / DT); for (let i = 0; i < n; i++) { for (const k in at) if (Math.round(+k / DT) === i) s.input(at[k]); s.step(); } return s; };
describe('validateur', () => {
  it('refuse un mur infranchissable', () => { expect(findPath(wall('crates_a', 40), new Body(), 60).ok).toBe(false); });
  it('accepte sauter et glisser', () => { expect(findPath([...wall('barrier_low', 40), ...wall('barrier_high', 60)], new Body(), 90).ok).toBe(true); });
  it('refuse deux murs opposés trop rapprochés', () => { expect(findPath([...wall('barrier_low', 40), ...wall('barrier_high', 41.2)], new Body(), 60).ok).toBe(false); });
});
describe('partie', () => {
  it('saut : environ 1,7 m pendant 0,75 s', () => { const s = empty(new RunSim({ seed: 1 })); let top = 0, air = 0; s.input(Act.Up); for (let i = 0; i < 240; i++) { s.step(); top = Math.max(top, s.b.y); if (s.b.air) air += DT; } expect(top).toBeCloseTo(RUN.jumpHeight, 1); expect(air).toBeCloseTo(.75, 1); });
  it('changement de voie en 0,16 à 0,22 s, bloqué au bord', () => { const s = empty(new RunSim({ seed: 1 })); s.input(Act.Left); let t = 0; do { s.step(); t += DT; } while (s.b.laneT < 1); expect(t).toBeGreaterThan(.155); expect(t).toBeLessThan(.225); run(s, .1, { 0: Act.Left }); expect(s.b.lane).toBe(-1); });
  it('percute un obstacle de face', () => { const s = run(empty(new RunSim({ seed: 1 }), [mk('crates_a', 0, 20)]), 4); expect(s.over).toBe(true); });
  it('le casque absorbe un choc puis disparaît', () => { const s = empty(new RunSim({ seed: 1 }), [mk('crates_a', 0, 20), mk('crates_a', 0, 50)]); s.power.helmet = 1; run(s, 3); expect(s.over).toBe(false); expect(s.power.helmet).toBe(0); run(s, 4); expect(s.over).toBe(true); });
  it('rampe puis toit puis retour au sol sans choc', () => { const s = empty(new RunSim({ seed: 1 }), [mk('ramp', 0, 20), mk('container_red', 0, 25.7), mk('container_blue', 0, 32)]); let top = 0; for (let i = 0; i < 600; i++) { s.step(); top = Math.max(top, s.b.y); } expect(s.over).toBe(false); expect(top).toBeCloseTo(2.5, 1); expect(s.b.y).toBe(0); });
  it('choc latéral : rebond, puis chute au second', () => { const s = empty(new RunSim({ seed: 1 }), [mk('container_red', 1, 14), mk('container_red', 1, 20.2), mk('container_red', 1, 26.4)]); run(s, 1.35); s.input(Act.Right); run(s, .5); expect(s.over).toBe(false); expect(s.b.lane).toBe(0); expect(s.stats.bumps).toBe(1); s.input(Act.Right); run(s, .4); expect(s.over).toBe(true); });
  it('descente rapide en l’air puis roulade', () => { const s = empty(new RunSim({ seed: 1 })); run(s, .5, { 0: Act.Up, .25: Act.Down }); expect(s.b.air).toBe(false); expect(s.stats.rolls).toBe(1); });
  it('Mode Brodiro : invincible, détruit les obstacles, se termine', () => { const s = empty(new RunSim({ seed: 1 }), [mk('crates_a', 0, 30), mk('jeep', 0, 45)]); s.gauge = 100; s.input(Act.Special); run(s, 5); expect(s.over).toBe(false); expect(s.stats.smash).toBe(2); run(s, 2); expect(s.modeT).toBe(0); });
});
describe('robots', () => {
  it('le replay redonne exactement le même résultat', () => { const s = new RunSim({ seed: 77, up: { magnet: 2 } }); const bot = new Bot(s); while (!s.over && s.time < 45) { bot.update(); s.step(); s.events.length = 0; } const r = replay({ seed: 77, up: { magnet: 2 } }, s.inputs, s.tick); expect(r.score).toBe(s.score); expect(r.stats).toEqual(s.stats); });
  it('le robot court longtemps, bonus et évènements compris', { timeout: 120000 }, () => { const SH = +(process.env.SHARD ?? 0), N = +(process.env.BOTS ?? 8); const out: string[] = []; let long = 0; const kill: Record<string, number> = {}; for (let i = 0; i < N; i++) { const s = new RunSim({ seed: 500 + SH * 1000 + i }); const bot = new Bot(s); while (!s.over && s.b.s < 4000) { bot.update(); s.step(); s.events.length = 0; } if (!s.over) long++; else kill[s.killer!.type + (s.killer!.k ? '~' : '')] = (kill[s.killer!.type + (s.killer!.k ? '~' : '')] ?? 0) + 1; out.push(`${s.b.s.toFixed(0)}m/${s.stats.coins}p`); } console.log(out.join(' '), JSON.stringify(kill)); expect(long / N).toBeGreaterThan(.6); });
});
