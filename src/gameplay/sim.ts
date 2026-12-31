import { BOOTS_SPEED, DT, GEN, JET, MAGNET_RANGE, MODE, POWER, POWER_IDS, RUN, SCORE, baseSpeed, type PowerId } from '../config/balance';
import { Rng } from '../core/rng';
import { Generator, type Coin, type Ev, type EventId, type Pow } from '../generation/generator';
import { Act, Body, bumpBack, laneX, obS, obX, stepBody, type BodyEvents, type Ob } from './body';

export interface SimConfig { seed: number; up?: Partial<Record<PowerId | 'mode', number>> }
export type SimEvent =
  | { t: 'jump' } | { t: 'slide' } | { t: 'land'; v: number } | { t: 'roll' } | { t: 'lane'; d: number } | { t: 'edge'; d: number }
  | { t: 'coin'; c: Coin; mag: boolean; n: number } | { t: 'pow'; p: PowerId; pow: Pow } | { t: 'powEnd'; p: PowerId } | { t: 'near'; o: Ob; n: number } | { t: 'bump'; o: Ob } | { t: 'soft'; o: Ob }
  | { t: 'smash'; o: Ob; x: number } | { t: 'saved'; by: 'helmet' | 'shield'; o: Ob } | { t: 'crash'; o: Ob } | { t: 'modeReady' } | { t: 'mode' } | { t: 'modeEnd' } | { t: 'evStart'; e: Ev } | { t: 'evEnd'; e: Ev; bonus: number } | { t: 'jetStart' } | { t: 'jetEnd' } | { t: 'roof' };
export interface Stats { dist: number; coins: number; jumps: number; slides: number; rolls: number; near: number; smash: number; modes: number; bumps: number; powers: number; roofTime: number; cleanDist: number; lanes: number; pow: Record<PowerId, number>; events: Record<EventId, number> }

/** Partie complète et déterministe : (seed, améliorations, journal des commandes) redonnent toujours le même score. */
export class RunSim {
  gen: Generator; b = new Body(); rng: Rng; tick = 0; time = 0; over = false; killer: Ob | null = null; score = 0; gauge = 0; modeT = 0; readySent = false; speed = RUN.speedStart; combo = 0; comboT = 0;
  power: Record<PowerId, number> = { magnet: 0, helmet: 0, double: 0, jetpack: 0, boots: 0, score: 0, shield: 0 }; powerMax: Record<PowerId, number> = { magnet: 1, helmet: 1, double: 1, jetpack: 1, boots: 1, score: 1, shield: 1 };
  grace = 0; flyEnd = 0; flyFrom = 0; events: SimEvent[] = []; inputs: [number, number][] = []; pending: number[] = []; private near: Ob[] = []; private hitDist = 0; private lastOn = 0;
  stats: Stats = { dist: 0, coins: 0, jumps: 0, slides: 0, rolls: 0, near: 0, smash: 0, modes: 0, bumps: 0, powers: 0, roofTime: 0, cleanDist: 0, lanes: 0, pow: { magnet: 0, helmet: 0, double: 0, jetpack: 0, boots: 0, score: 0, shield: 0 }, events: { trainRust: 0, trainVip: 0, drop: 0, alert: 0, ducks: 0, runaway: 0 } };
  constructor(public cfg: SimConfig) { this.gen = new Generator(cfg.seed); this.rng = new Rng(cfg.seed ^ 0x51e51e); this.gen.ensure(GEN.look); }
  get t() { return this.gen.t; } get dist() { return this.b.s; } get invincible() { return this.modeT > 0 || this.power.boots > 0 || this.power.shield > 0 || this.grace > 0; }
  get mult() { return (this.power.score > 0 ? 2 : 1) * (this.modeT > 0 ? 2 : 1); }
  input(a: number) { if (!this.over) this.pending.push(a); }
  private lvl(p: PowerId | 'mode') { return this.cfg.up?.[p] ?? 0; }
  private give(p: PowerId, pow: Pow) {
    const dur = POWER[p].dur + POWER[p].up * this.lvl(p); this.stats.powers++; this.stats.pow[p]++;
    if (p === 'helmet') this.power.helmet = 1; else { this.power[p] = dur; this.powerMax[p] = dur; }             // un même bonus se recharge, il ne s'additionne pas
    if (p === 'jetpack') this.takeOff(dur); this.events.push({ t: 'pow', p, pow });
  }
  private takeOff(dur: number) {
    const b = this.b, v = baseSpeed(b.s) * JET.speed; b.fly = true; b.air = false; b.slide = 0; b.vy = 0; this.flyFrom = b.s; this.flyEnd = b.s + v * dur; this.power.jetpack = dur; this.powerMax.jetpack = dur;
    let lane = b.lane; let s = b.s + v * 1.1; const r = this.rng, g = this.gen;                                       // chemin de pièces aérien, entièrement devant le joueur
    while (s < this.flyEnd - v * .7) { const n = r.int(5, 9); g.coinLine(lane, s, n, JET.height - .5, 1.9); s += n * 1.9; const o = [-1, 0, 1].filter(l => Math.abs(l - lane) === 1); const nl = r.pick(o); for (let i = 1; i < 4; i++) g.coin(laneX(lane) + (laneX(nl) - laneX(lane)) * i / 4, s + i * 1.6 - 1.6, JET.height - .5); s += 5; lane = nl; }
    g.ensure(this.flyEnd + JET.clearAfter + 60);                                                                    // retour au sol sûr : la zone d'atterrissage est dégagée
    for (const o of g.t.obs) { const os = obS(o, this.flyEnd); if (os + o.len / 2 > this.flyEnd - JET.clearBefore && os - o.len / 2 < this.flyEnd + JET.clearAfter) o.gone = true; }
    this.events.push({ t: 'jetStart' });
  }
  private addGauge(v: number) { if (this.modeT > 0) return; this.gauge = Math.min(100, this.gauge + v); if (this.gauge >= 100 && !this.readySent) { this.readySent = true; this.events.push({ t: 'modeReady' }); } }
  private startMode() { if (this.gauge < 100 || this.modeT > 0 || this.b.fly) return; this.gauge = 0; this.readySent = false; this.modeT = MODE.dur + MODE.up * this.lvl('mode'); this.stats.modes++; this.events.push({ t: 'mode' }); }
  /** Avance la partie d'un pas de 1/120 s. */
  step() {
    if (this.over) return; const b = this.b, st = this.stats, E = this.events; this.tick++; this.time += DT; let act = 0;
    if (this.pending.length) { act = this.pending.shift()!; this.inputs.push([this.tick, act]); if (act === Act.Special) { this.startMode(); act = 0; } }
    // Vitesse
    let target = baseSpeed(b.s); if (b.fly) target *= JET.speed; else if (this.modeT > 0) target *= MODE.speed; else if (this.power.boots > 0) target *= BOOTS_SPEED; if (b.stumble > 0) target *= .82; this.speed += (target - this.speed) * Math.min(1, DT * 5);
    b.inv = this.invincible; const s0 = b.s, p0 = b.s, obs = this.t.obs; if (this.tick % 6 === 1) { this.near.length = 0; for (const o of obs) { const d = obS(o, p0) - p0; if (d < o.len / 2 + 8 && d > -o.len / 2 - 6) this.near.push(o); } }
    const ev: BodyEvents = {}; const hit = stepBody(b, act, this.speed, this.near, ev);
    if (ev.jump) { st.jumps++; E.push({ t: 'jump' }); } if (ev.slide) { st.slides++; E.push({ t: 'slide' }); } if (ev.land !== undefined) { E.push({ t: 'land', v: ev.land }); } if (ev.roll) { st.rolls++; st.slides++; E.push({ t: 'roll' }); } if (ev.lane) { st.lanes++; E.push({ t: 'lane', d: ev.lane }); } if (ev.edge) E.push({ t: 'edge', d: ev.edge });
    if (b.onOb && b.y > 2 && !this.lastOn) E.push({ t: 'roof' }); this.lastOn = b.onOb && b.y > 2 ? 1 : 0; if (b.y > 2 && !b.fly) st.roofTime += DT;
    if (b.fly) { b.y += (JET.height - b.y) * Math.min(1, DT * 3.2); if (b.s >= this.flyEnd) { b.fly = false; b.air = true; b.vy = -1; this.power.jetpack = 0; this.grace = Math.max(this.grace, 1.2); E.push({ t: 'jetEnd' }); } else this.power.jetpack = Math.max(.01, (this.flyEnd - b.s) / Math.max(1, this.flyEnd - this.flyFrom) * this.powerMax.jetpack); }
    if (hit) this.onHit(hit.type, hit.ob);
    // Distance, score, jauge
    const ds = b.s - s0; st.dist = b.s; this.score += ds * SCORE.perMeter * this.mult; this.addGauge(ds * MODE.perMeter); this.hitDist += ds; st.cleanDist = Math.max(st.cleanDist, this.hitDist);
    // Pièces et bonus
    const mag = this.power.magnet > 0 || this.modeT > 0; const reach = mag ? MAGNET_RANGE : .75;
    for (const c of this.t.coins) { if (c.taken) continue; const cs = c.k ? c.s + c.k * Math.max(-c.D, Math.min(90, b.s - c.m)) : c.s; const d = cs - b.s; if (d > reach || d < -1) continue; if (!mag && (Math.abs(c.x - b.x) > .95 || Math.abs(c.y - (b.y + (b.slide > 0 ? .35 : .72))) > 1)) continue; if (mag && Math.abs(c.y - b.y - .7) > 4.5) continue; c.taken = true; const n = this.power.double > 0 ? 2 : 1; st.coins += n; this.score += SCORE.coin * this.mult; this.addGauge(MODE.coin); E.push({ t: 'coin', c, mag: mag && d > .9, n }); }
    for (const c of this.t.pows) { if (c.taken) continue; const cs = c.k ? c.s + c.k * Math.max(-c.D, Math.min(90, b.s - c.m)) : c.s; if (Math.abs(cs - b.s) > .9 || Math.abs(c.x - b.x) > 1 || Math.abs(c.y - b.y - .7) > 1.35) continue; c.taken = true; let p = c.type as PowerId; if (c.type === 'crate') p = this.rng.weighted<PowerId>({ magnet: 3, double: 4, score: 4, helmet: 2, boots: 3, shield: 3 }); this.give(p, c); }
    // Esquives de dernière seconde
    if (!b.fly && b.sinceLane < .4) for (const o of this.near) if (!o.missed && !o.gone && o.kind !== 'soft' && o.kind !== 'ramp') { const f = obS(o, b.s) - o.len / 2; if (f <= b.s && f > b.s - .35 && Math.abs(obX(o, b.s) - laneX(b.prevLane)) < .6 && b.prevLane !== b.lane && !b.ret) { o.missed = true; st.near++; this.combo = Math.min(9, this.combo + 1); this.comboT = 6; const n = SCORE.nearMiss * this.combo; this.score += n * this.mult; this.addGauge(MODE.nearMiss); E.push({ t: 'near', o, n }); } }
    if (this.comboT > 0) { this.comboT -= DT; if (this.comboT <= 0) this.combo = 0; }
    // Minuteries
    for (const p of POWER_IDS) if (p !== 'helmet' && p !== 'jetpack' && this.power[p] > 0) { this.power[p] -= DT; if (this.power[p] <= 0) { this.power[p] = 0; if (p === 'boots' || p === 'shield') this.grace = Math.max(this.grace, .8); E.push({ t: 'powEnd', p }); } }
    if (this.modeT > 0) { this.modeT -= DT; if (this.modeT <= 0) { this.modeT = 0; this.grace = Math.max(this.grace, 1); E.push({ t: 'modeEnd' }); } } if (this.grace > 0) this.grace -= DT;
    // Évènements
    for (const e of this.t.evs) { if (!e.started && b.s >= e.s0 - 12) { e.started = true; e.hitsAtStart = st.bumps; E.push({ t: 'evStart', e }); } else if (e.started && !e.ended && b.s >= e.s1) { e.ended = true; st.events[e.id]++; const bonus = e.id === 'alert' ? 50 : e.hitsAtStart === st.bumps ? 20 : 0; st.coins += bonus; this.score += SCORE.eventBonus; E.push({ t: 'evEnd', e, bonus }); } }
    if (this.tick % 30 === 0) { this.gen.ensure(b.s + GEN.look); if (this.tick % 240 === 0) this.recycle(); }
  }
  private onHit(type: string, o: Ob) {
    const b = this.b, st = this.stats, E = this.events;
    if (type === 'smash') { if (o.kind !== 'soft') o.gone = true; st.smash++; this.score += SCORE.smash * this.mult; E.push({ t: 'smash', o, x: obX(o, b.s) }); return; }
    if (type === 'hop') { if (o.kind === 'low') { return; } if (o.kind === 'ramp') { b.y = Math.max(b.y, o.y1); return; } b.y = o.y1; b.vy = 4.5; b.air = true; b.drop = false; E.push({ t: 'roof' }); return; }   // trop massif pour voler en éclats : Brodiro bondit sur le toit
    this.hitDist = 0;
    if (type === 'soft') { b.stumble = RUN.stumbleTime; st.bumps++; E.push({ t: 'soft', o }); return; }
    if (type === 'side') { st.bumps++; const again = bumpBack(b, o); E.push({ t: 'bump', o }); if (!again) return; }
    if (this.power.helmet > 0) { this.power.helmet = 0; this.grace = RUN.graceAfterHit; b.stumble = RUN.stumbleTime; b.inv = true; if (o.smash) o.gone = true; else if (type !== 'side') { b.y = o.y1; b.vy = 4; b.air = true; } E.push({ t: 'saved', by: 'helmet', o }); return; }
    this.over = true; this.killer = o; E.push({ t: 'crash', o });
  }
  private recycle() { const cut = this.b.s - GEN.behind, t = this.t, p = this.b.s; t.obs = t.obs.filter(o => obS(o, p) + o.len / 2 > cut || (o.k > 0 && p < o.m + 95)); t.coins = t.coins.filter(c => !c.taken && (c.k ? c.s + 90 : c.s) > cut); t.pows = t.pows.filter(c => !c.taken && (c.k ? c.s + 90 : c.s) > cut); t.evs = t.evs.filter(e => !e.ended); t.rails = t.rails.filter(r => r.s1 > cut - 10); }
  drain() { const e = this.events; this.events = []; return e; }
}
/** Rejoue un journal de commandes : base de la vérification des scores côté serveur. */
export function replay(cfg: SimConfig, inputs: [number, number][], ticks: number) { const s = new RunSim(cfg); let i = 0; while (s.tick < ticks && !s.over) { while (i < inputs.length && inputs[i][0] === s.tick + 1) s.pending.push(inputs[i++][1]); s.step(); s.events.length = 0; } return s; }
