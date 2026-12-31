import { BIOME_LEN, GEN, POWER_WEIGHTS, RUN, baseSpeed, biomeAt, difficulty, type PowerId } from '../config/balance';
import { Rng } from '../core/rng';
import { BIOME_OB, OB } from '../obstacles/defs';
import { laneX, type Ob } from '../gameplay/body';

export interface Coin { id: number; s: number; x: number; y: number; k: number; m: number; D: number; taken: boolean }
export interface Pow { id: number; type: PowerId | 'crate'; s: number; x: number; y: number; k: number; m: number; D: number; taken: boolean }
export type EventId = 'trainRust' | 'trainVip' | 'drop' | 'alert' | 'ducks' | 'runaway';
export interface Ev { id: EventId; s0: number; s1: number; lane: number; started: boolean; ended: boolean; hitsAtStart: number }
export interface Rail { id: number; lane: number; s0: number; s1: number }
export interface Track { obs: Ob[]; coins: Coin[]; pows: Pow[]; evs: Ev[]; rails: Rail[] }
type Cell = '.' | 'S' | 'T' | 'L' | 'H';
interface Mv { k?: number; m?: number; D?: number; x0?: number; pa?: number; pb?: number; drop?: number; flip?: boolean; hw?: number }

/** Construit la piste par motifs autour d'une « voie sûre » : le chemin praticable est décidé d'abord, les obstacles ensuite. */
export class Generator {
  rng: Rng; cur = GEN.warmup; lane = 0; id = 1; nextPow = 130; nextEvent: number; lastAct: Cell = '.'; lastEvent: EventId | '' = ''; intro = 0; dense = 1;
  t: Track = { obs: [], coins: [], pows: [], evs: [], rails: [] }; log: string[] = [];
  constructor(seed: number) { this.rng = new Rng(seed); this.nextEvent = GEN.eventFirst + this.rng.range(0, 120); this.coinLine(0, 14, 10); }
  // ---- primitives
  put(type: string, lane: number, front: number, mv: Mv = {}) { const d = OB[type]; const o: Ob = { id: this.id++, type, kind: d.kind, lane, s: front + d.len / 2, len: d.len, y0: d.y0, y1: d.y1, smash: d.smash, k: mv.k ?? 0, m: mv.m ?? 0, D: mv.D ?? 0, x0: mv.x0 ?? laneX(lane), pa: mv.pa ?? 0, pb: mv.pb ?? 0, drop: mv.drop ?? 0, flip: mv.flip ?? false, gone: false, missed: false, hw: mv.hw ?? 1 }; this.t.obs.push(o); return o; }
  coin(x: number, s: number, y = 0, mv: Mv = {}) { this.t.coins.push({ id: this.id++, s, x, y: y + .72, k: mv.k ?? 0, m: mv.m ?? 0, D: mv.D ?? 0, taken: false }); }
  coinLine(lane: number, s: number, n: number, y = 0, step = GEN.coinStep) { for (let i = 0; i < n; i++) this.coin(laneX(lane), s + i * step, y); }
  coinArc(lane: number, mid: number, y = 0) { const d = baseSpeed(mid) * RUN.jumpTime, n = Math.max(5, Math.min(9, Math.round(d / 1.7))); for (let i = 0; i < n; i++) { const u = (i + .5) / n; this.coin(laneX(lane), mid + (u - .5) * d, y + 4 * RUN.jumpHeight * u * (1 - u)); } }
  /** Pièces d'un point à l'autre avec changement de voie progressif. */
  coinPath(l0: number, l1: number, s0: number, s1: number) { const n = Math.floor((s1 - s0) / GEN.coinStep); for (let i = 0; i <= n; i++) { const s = s0 + i * GEN.coinStep, u = n ? i / n : 0; const e = Math.max(0, Math.min(1, (u - .3) / .4)); this.coin(laneX(l0) + (laneX(l1) - laneX(l0)) * e * e * (3 - 2 * e), s); } }
  pow(type: PowerId | 'crate', lane: number, s: number, y = 0, mv: Mv = {}) { this.t.pows.push({ id: this.id++, type, s, x: laneX(lane), y: y + .85, k: mv.k ?? 0, m: mv.m ?? 0, D: mv.D ?? 0, taken: false }); }
  // ---- aides
  get v() { return baseSpeed(this.cur); } get d() { return difficulty(this.cur); } get ob() { return BIOME_OB[biomeAt(this.cur)]; }
  gap(extra = 0) { const base = GEN.reactSlow + (GEN.reactFast - GEN.reactSlow) * this.d; const min = this.lastAct === 'L' ? .86 : this.lastAct === 'H' ? .76 : .6; return this.v * Math.max(min, base * this.dense * this.rng.range(.96, 1.22)) + extra + 1; }
  model(c: Cell) { const o = this.ob; return c === 'S' ? this.rng.pick(o.solid) : c === 'T' ? this.rng.pick(o.long) : c === 'L' ? this.rng.pick(o.low) : this.rng.pick(o.high); }
  shift(max = 1) { const o = [-1, 0, 1].filter(l => Math.abs(l - this.lane) <= max && l !== this.lane); return this.rng.pick(o); }
  untilTunnel() { const b = (Math.floor(this.cur / BIOME_LEN) + 1) * BIOME_LEN - GEN.tunnel; return b - this.cur; }
  maybePow(s: number, lane: number) {
    if (s < this.nextPow) return false; this.nextPow = s + this.rng.range(GEN.powerEvery[0], GEN.powerEvery[1]);
    const w = { ...POWER_WEIGHTS }; const e = this.nextEvent; const toTunnel = BIOME_LEN - (s % BIOME_LEN);
    if (toTunnel < 330 || s % BIOME_LEN < 40 || e - s < 330) w.jetpack = 0;                    // jamais de vol à travers un tunnel ou un évènement
    this.pow(this.rng.chance(.14) ? 'crate' : this.rng.weighted<PowerId>(w), lane, s); return true;
  }
  /** Une rangée : `safe` est la voie sûre et `act` ce qu'elle exige. */
  row(cells: Cell[], safe: number, coins: boolean) {
    const s = this.cur; let len = 0; const act = cells[safe + 1];
    for (let l = -1; l <= 1; l++) { const c = cells[l + 1]; if (c === '.') continue; const o = this.put(this.model(c), l, s); if (o.kind === 'soft' || o.len < 2) len = Math.max(len, o.len); else len = Math.max(len, o.len); }
    if (coins && act === 'L') this.coinArc(safe, s + .35); else if (coins && act === 'H') this.coinLine(safe, s - GEN.coinStep * 1.5, 4, -.35);
    this.lastAct = act; this.lane = safe; return len;
  }
  /** Avance d'un intervalle, en posant pièces ou bonus sur le trajet vers la prochaine voie sûre. */
  lead(next: number, coins: boolean) {
    const s0 = this.cur, two = Math.abs(next - this.lane) > 1; const g = this.gap(two ? this.v * .24 : 0); const s1 = s0 + g; const from = this.lane;
    const a = s0 + (this.lastAct === 'L' ? this.v * .42 : 1.2);
    if (!this.maybePow(s0 + g * .55, this.rng.chance(.75) ? next : from) && coins && s1 - a > 5) this.coinPath(from, next, a, s1 - 2.6);
    this.cur = s1;
  }
  // ---- motifs
  rows(n: number) {
    for (let i = 0; i < n; i++) {
      const d = this.d, r = this.rng; const next = r.chance(.62) ? this.shift(r.chance(.18 + d * .25) ? 2 : 1) : this.lane; const coins = r.chance(.6); this.lead(next, coins);
      const cells: Cell[] = ['.', '.', '.']; const others = [-1, 0, 1].filter(l => l !== next);
      const hard = .25 + d * .6; for (const l of others) if (r.chance(.5 + d * .42)) cells[l + 1] = r.weighted<Cell>({ S: 5, T: 2.4, L: 2, H: 2 });
      if (r.chance(hard)) cells[next + 1] = r.chance(.55) ? 'L' : 'H'; else if (!cells.some(c => c !== '.')) cells[others[0] + 1] = 'S';
      this.cur += this.row(cells, next, coins);
      if (r.chance(.16 + d * .1)) { const risky = others.find(l => cells[l + 1] === 'S'); if (risky !== undefined && Math.abs(risky - next) === 1) this.coinLine(risky, this.cur - 13, 5); }   // pièces risquées : à quitter à temps
    }
  }
  slalom(n: number) { let dir = this.lane === 1 ? -1 : this.lane === -1 ? 1 : this.rng.chance(.5) ? 1 : -1; for (let i = 0; i < n; i++) { let nx = this.lane + dir; if (nx < -1 || nx > 1) { dir = -dir; nx = this.lane + dir; } this.lead(nx, true); const c: Cell[] = ['S', 'S', 'S']; if (this.rng.chance(.3)) c[this.rng.int(0, 2)] = 'T'; c[nx + 1] = '.' as Cell; this.cur += this.row(c, nx, false); } }
  wall(kind: 'L' | 'H') { this.lead(this.lane, true); this.cur += this.row([kind, kind, kind], this.lane, true); }
  combo() { const k: ('L' | 'H')[] = this.rng.chance(.5) ? ['L', 'H'] : ['H', 'L']; if (this.d > .5) k.push(this.rng.chance(.5) ? 'L' : 'H'); k.forEach(x => this.wall(x)); }
  /** Conteneurs ou wagons avec rampe : chemin haut risqué et généreux, chemin bas toujours praticable. */
  roofs() {
    const r = this.rng; const a = this.lane === 0 ? (r.chance(.5) ? -1 : 1) : r.chance(.6) ? 0 : this.lane; this.lead(this.lane, true);
    const ground = a === 0 ? (this.lane !== 0 ? this.lane : r.pick([-1, 1])) : r.pick([0, -a]); const s0 = this.cur + 2; this.put('ramp', a, s0); let s = s0 + 5; const n = r.int(2, 3 + Math.round(this.d * 2)); let set = this.ob.plat; let row = 0;
    if (r.chance(.5)) set = [r.pick(set)];
    const tops: [number, number][] = []; for (let i = 0; i < n; i++) { const o = this.put(r.pick(set), a, s); tops.push([s, s + o.len]); s += o.len + .1; if (i < n - 1 && r.chance(.25 + this.d * .3)) s += baseSpeed(s) * .3; }
    this.coinLine(a, s0 + 5.5, 2, 2.5); for (const [x, y] of tops) this.coinLine(a, x + 1.2, Math.floor((y - x - 1.6) / 1.5) + 1, 2.5, 1.5);
    const end = s; const b = a === 0 ? -ground : 0;                       // second toit accolé
    if (b !== ground && r.chance(.45 + this.d * .3) && n >= 3) { const bs = tops[1][0]; let q = bs; while (q < end - 5) { const o = this.put(r.pick(set), b, q); q += o.len + .1; } this.coinLine(b, bs + 3, 5, 2.5); if (r.chance(.5)) this.pow('crate', b, q - 3, 2.5); }
    // Au sol : petites rangées sur la voie sûre
    this.lane = ground; let g = s0 + 6; this.lastAct = '.'; while (g < end - 4) { const c = r.weighted<Cell>({ L: 3, H: 3, '.': 3 - this.d * 2 }); if (c !== '.') { this.put(this.model(c), ground, g); if (r.chance(.5)) c === 'L' ? this.coinArc(ground, g + .3) : this.coinLine(ground, g - 2, 3, -.35); this.lastAct = c; } else this.coinLine(ground, g, 4); g += baseSpeed(g) * (1.15 - this.d * .15) + 3; row++; if (row > 9) break; }
    this.cur = Math.max(end, g - baseSpeed(g) * .5);
  }
  traffic() { const r = this.rng, n = r.int(2, 3 + Math.round(this.d * 2)); for (let i = 0; i < n; i++) { const nx = r.chance(.6) ? this.shift(1) : this.lane; this.lead(nx, true); const m = this.cur; const ls = [-1, 0, 1].filter(l => l !== nx); if (r.chance(.55 - this.d * .4)) ls.splice(r.int(0, 1), 1); for (const l of ls) { const t = r.pick(this.ob.long.filter(x => !x.startsWith('wagon') && !x.startsWith('loco'))) ?? 'jeep'; this.put(t, l, m, { k: -.55, m, D: 48 }); } this.lane = nx; this.lastAct = '.'; this.cur += 4; } this.cur += 9; }
  barrels() { const r = this.rng, n = r.int(2, 4); for (let i = 0; i < n; i++) { this.lead(this.lane, false); const m = this.cur, all = r.chance(.45); for (let l = -1; l <= 1; l++) if (all || l !== this.lane || r.chance(.4)) this.put('barrel_roll', l, m, { k: -.4, m, D: 60 }); this.coinArc(this.lane, m + .3); this.lastAct = 'L'; this.cur += 1; } this.cur += 5; }
  gates() { const n = this.rng.int(1, 2); for (let i = 0; i < n; i++) { this.lead(this.lane, true); for (let l = -1; l <= 1; l++) this.put('gate_auto', l, this.cur); this.coinLine(this.lane, this.cur - 2.4, 4, -.35); this.lastAct = 'H'; this.cur += .5; } }
  crossing() { this.lead(this.lane, false); this.duckRow(this.cur + 2); this.lastAct = 'L'; this.cur += 5; }
  duckRow(m: number) { const dir = this.rng.chance(.5) ? 1 : -1; for (let i = 0; i < 6; i++) this.put('duckling', -dir * (3.1 - i * .36), m, { x0: dir * (4.4 + i * .8), pa: m - 34, pb: m + 14, hw: .55 }); this.coinArc(this.lane, m + .3); }
  breather() { this.lead(this.lane, false); const r = this.rng; if (r.chance(.5)) { for (let l = -1; l <= 1; l++) this.coinLine(l, this.cur, 6); this.cur += 11; } else { const l = this.shift(1); this.coinPath(this.lane, l, this.cur, this.cur + 16); this.coinPath(l, this.lane, this.cur + 17, this.cur + 33); this.cur += 34; } this.lastAct = '.'; }
  // ---- évènements
  /** Rangées limitées aux deux voies libres pendant qu'un train occupe la troisième. */
  beside(t: number, end: number) {
    const free = [-1, 0, 1].filter(l => l !== t); let guard = 0;
    while (this.cur < end - 6 && guard++ < 24) { const next = this.rng.chance(.55) ? free.find(l => l !== this.lane)! : this.lane; const coins = this.rng.chance(.55); this.lead(next, coins); if (this.cur > end) break; const c: Cell[] = ['.', '.', '.']; for (const l of free) c[l + 1] = l === next ? (this.rng.chance(.2 + this.d * .35) ? (this.rng.chance(.5) ? 'L' : 'H') : '.') : 'S'; this.cur += this.row(c, next, coins); }
    this.cur = Math.max(this.cur, end); this.lastAct = 'L';
  }
  sideTrack() { return this.lane === 1 ? -1 : this.lane === -1 ? 1 : this.rng.chance(.5) ? 1 : -1; }
  event(id: EventId) {
    const s0 = this.cur, r = this.rng; let lane = 0; this.lastEvent = id;
    if (id === 'trainRust') {
      lane = this.sideTrack(); const m = s0 + 34, k = -.8, D = 78; let f = m; const p = this.put('loco_rusty', lane, f, { k, m, D }); f += p.len + .3; for (let i = 0; i < 4; i++) { this.put('wagon_rusty', lane, f, { k, m, D }); f += 8.3; }
      this.t.rails.push({ id: this.id++, lane, s0: s0 - 4, s1: f + D * .8 + 8 }); this.beside(lane, m + D * .8 + 44);
    } else if (id === 'trainVip') {
      lane = this.sideTrack(); const m = s0 + 52, k = .5, D = 84, mv = { k, m, D }; let f = m; this.put('ramp', lane, f, mv); f += 5;
      for (let i = 0; i < 4; i++) { const w = this.put('wagon_vip', lane, f, { ...mv, flip: true }); for (let j = 0; j < 7; j++) this.coin(laneX(lane), f + .8 + j * 1.05, 2.5, mv); f += w.len + .15; }
      this.put('loco_vip', lane, f, { ...mv, flip: true }); this.pow('crate', lane, f + 5.5, 3, mv); f += 8.1; const end = m + (f - m) / (1 - k);
      this.t.rails.push({ id: this.id++, lane, s0: s0 - 2, s1: end + 60 }); this.beside(lane, end + this.v * .9);
    } else if (id === 'drop') {
      const n = r.int(6, 9); for (let i = 0; i < n; i++) { const nx = r.chance(.6) ? this.shift(1) : this.lane; this.lead(nx, true); const ls = [-1, 0, 1].filter(l => l !== nx); if (r.chance(.4 - this.d * .3)) ls.pop(); if (r.chance(this.d * .5)) ls.push(nx); for (const l of ls) this.put('crate_drop', l, this.cur, { drop: this.cur - this.v * .8 }); this.lane = nx; this.lastAct = ls.includes(nx) ? 'L' : '.'; this.cur += 1; } this.cur += 6;
    } else if (id === 'alert') { this.dense = .86; const end = s0 + this.v * 13; while (this.cur < end) { const c = r.next(); if (c < .55) this.rows(2); else if (c < .8) this.combo(); else this.slalom(3); } this.dense = 1; }
    else if (id === 'ducks') { const n = r.int(4, 6); for (let i = 0; i < n; i++) { this.lead(this.lane, false); this.duckRow(this.cur + 1); this.lastAct = 'L'; this.cur += 3; } this.cur += 6; }
    else { const n = this.d > .45 ? 2 : 1; for (let i = 0; i < n; i++) { const a = r.pick([-1, 0, 1]); const b = a === 0 ? r.pick([-1, 1]) : 0; const safe = [-1, 0, 1].find(l => l !== a && l !== b)!; const m = this.cur + this.v * 2.4; lane = b; this.put('loco_rusty', b, m, { k: -1.1, m, D: 80, x0: laneX(a), pa: m - 62, pb: m - 36 }); this.coinPath(this.lane, safe, this.cur + this.v * .6, m + 6); this.lane = safe; this.cur = m + 12; this.lastAct = '.'; } this.cur += this.v * .8 + (n > 1 ? 0 : 78); }
    this.t.evs.push({ id, s0, s1: this.cur, lane, started: false, ended: false, hitsAtStart: 0 }); this.nextEvent = this.cur + r.range(GEN.eventEvery[0], GEN.eventEvery[1]); this.log.push(id);
  }
  tunnel() { const b = Math.ceil(this.cur / BIOME_LEN) * BIOME_LEN; const s0 = Math.max(this.cur + 3, b - GEN.tunnel - 6); if (b + GEN.tunnel - s0 > 8) this.coinPath(this.lane, 0, s0, b + 6); this.lane = 0; this.lastAct = '.'; this.cur = b + GEN.tunnel - 6; this.log.push('tunnel'); }
  next() {
    const v = this.v, room = this.untilTunnel(), r = this.rng;
    if (room < v * 1.7 + 12) return this.tunnel();
    if (this.cur < GEN.easyUntil) { const i = this.intro++; const nx = i % 2 ? this.lane : this.shift(1); this.lead(nx, true); this.cur += 2; const c: Cell[] = ['.', '.', '.']; if (i % 3 === 0) { c[r.pick([-1, 0, 1].filter(l => l !== nx)) + 1] = 'S'; } else if (i % 3 === 1) c[nx + 1] = 'L'; else c[nx + 1] = 'H'; if (i > 3) c[r.pick([-1, 0, 1].filter(l => l !== nx)) + 1] = 'S'; this.cur += this.row(c, nx, true); this.cur += 2; return; }
    if (this.cur > this.nextEvent && room > 60) {
      const need: Record<EventId, number> = { trainRust: 175, trainVip: 215 + v, drop: v * 15, alert: v * 17, ducks: v * 12, runaway: v * 5 + 110 }; const w: Record<EventId, number> = { trainRust: 3, trainVip: 3, drop: 2.5, alert: 2.2, ducks: 2, runaway: 2 };
      const ok = Object.fromEntries(Object.entries(w).filter(([k]) => need[k as EventId] < room && k !== this.lastEvent)) as Partial<Record<EventId, number>>; if (Object.keys(ok).length) return this.event(r.weighted<EventId>(ok));
    }
    const d = this.d; const w: Record<string, number> = { rows: 5, slalom: 1.5 + d, wallL: 1.1, wallH: 1.1, combo: d * 2.2, roofs: 2.6, traffic: 1 + d * 1.6, barrels: .9, gates: .9, crossing: .6, breather: 1.1 - d * .6 };
    const long = room > v * 7 + 40; if (!long) { w.roofs = 0; w.traffic = 0; w.barrels = 0; w.slalom = 0; w.combo = 0; w.breather = 0; w.rows = 3; }
    const k = r.weighted(w); this.log.push(k);
    if (k === 'rows') this.rows(long ? r.int(2, 4) : 1); else if (k === 'slalom') this.slalom(r.int(3, 5)); else if (k === 'wallL') this.wall('L'); else if (k === 'wallH') this.wall('H'); else if (k === 'combo') this.combo(); else if (k === 'roofs') this.roofs(); else if (k === 'traffic') this.traffic(); else if (k === 'barrels') this.barrels(); else if (k === 'gates') this.gates(); else if (k === 'crossing') this.crossing(); else this.breather();
  }
  ensure(s: number) { let g = 0; while (this.cur < s && g++ < 400) this.next(); }
}
