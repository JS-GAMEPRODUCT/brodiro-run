import { DT, GRAVITY, JUMP_V, LANE_W, RUN } from '../config/balance';
import type { ObKind } from '../obstacles/defs';

/** Commandes joueur, identiques pour le tactile, le clavier, les robots de test et les replays. */
export const Act = { Left: 1, Right: 2, Up: 3, Down: 4, Special: 5 } as const;
export type ActId = 1 | 2 | 3 | 4 | 5;

/** Obstacle. Les mouvements dépendent de la distance p du joueur (jamais du temps) : le point de rencontre est donc garanti. */
export interface Ob {
  id: number; type: string; kind: ObKind; lane: number; s: number; len: number; y0: number; y1: number; smash: boolean;
  k: number; m: number; D: number;                       // déplacement longitudinal : k mètres par mètre couru autour du point m
  x0: number; pa: number; pb: number;                    // déplacement latéral depuis x0 entre p=pa et p=pb
  drop: number;                                          // p d'impact pour une caisse parachutée (0 = aucune)
  flip: boolean; gone: boolean; missed: boolean; hw: number;
}
export const laneX = (l: number) => l * LANE_W;
export const obS = (o: Ob, p: number) => o.k === 0 ? o.s : o.s + o.k * Math.max(-o.D, Math.min(90, p - o.m));
export const obX = (o: Ob, p: number) => { if (o.pb <= o.pa) return laneX(o.lane); const t = Math.max(0, Math.min(1, (p - o.pa) / (o.pb - o.pa))); return o.x0 + (laneX(o.lane) - o.x0) * t; };
export const obY = (o: Ob, p: number) => o.drop > 0 ? Math.max(0, (o.drop - p) * .62) : 0;

export type Hit = null | { type: 'crash' | 'side' | 'soft' | 'smash' | 'hop'; ob: Ob };

/** État cinématique du joueur ; petit et copiable, partagé par la partie réelle, le validateur et le pilote automatique. */
export class Body {
  s = 0; x = 0; y = 0; vy = 0; lane = 0; fromX = 0; laneT = 1; prevLane = 0; sinceLane = 9; ground = 0; air = false; slide = 0; drop = false; stumble = 0; lastBump = -99; t = 0; buf = 0; bufT = 0; onOb = 0; fly = false; inv = false; ret = false;
  copy(o: Body) { this.s = o.s; this.x = o.x; this.y = o.y; this.vy = o.vy; this.lane = o.lane; this.fromX = o.fromX; this.laneT = o.laneT; this.prevLane = o.prevLane; this.sinceLane = o.sinceLane; this.ground = o.ground; this.air = o.air; this.slide = o.slide; this.drop = o.drop; this.stumble = o.stumble; this.lastBump = o.lastBump; this.t = o.t; this.buf = o.buf; this.bufT = o.bufT; this.onOb = o.onOb; this.fly = o.fly; this.inv = o.inv; this.ret = o.ret; return this; }
  get height() { return this.slide > 0 ? RUN.slideH : RUN.standH; }
}

export interface BodyEvents { jump?: boolean; slide?: boolean; land?: number; lane?: number; roll?: boolean; edge?: number }

function startLane(b: Body, dir: number, ev: BodyEvents) { const n = b.lane + dir; if (n < -1 || n > 1) { ev.edge = dir; return; } b.prevLane = b.lane; b.lane = n; b.fromX = b.x; b.laneT = 0; b.sinceLane = 0; b.ret = false; ev.lane = dir; }
/** Applique une commande ; renvoie false si elle doit être mémorisée. */
function tryAct(b: Body, a: number, ev: BodyEvents): boolean {
  if (a === Act.Left || a === Act.Right) { if (b.laneT < .55) return false; startLane(b, a === Act.Left ? -1 : 1, ev); return true; }
  if (b.fly) return true;
  if (a === Act.Up) { if (b.air) return false; b.air = true; b.vy = JUMP_V; b.slide = 0; b.drop = false; ev.jump = true; return true; }
  if (a === Act.Down) { if (b.air) { b.drop = true; b.vy = -RUN.fastFall * .55; return true; } b.slide = RUN.slideTime; ev.slide = true; return true; }
  return true;
}

/** Avance d'un pas fixe. `v` = vitesse, `obs` = obstacles proches. Même code pour le jeu et pour la validation des parcours. */
export function stepBody(b: Body, act: number, v: number, obs: Ob[], ev: BodyEvents): Hit {
  b.t += DT; b.sinceLane += DT;
  if (act && act !== Act.Special) { if (!tryAct(b, act, ev)) { b.buf = act; b.bufT = RUN.buffer; } }
  else if (b.buf) { b.bufT -= DT; if (b.bufT <= 0) b.buf = 0; else { const a = b.buf; b.buf = 0; if (!tryAct(b, a, ev)) b.buf = a; } }
  const s0 = b.s; b.s += v * DT; const p = b.s;
  if (b.laneT < 1) { const f = (v - RUN.speedStart) / (RUN.speedMax - RUN.speedStart); b.laneT = Math.min(1, b.laneT + DT / (RUN.laneTimeSlow + (RUN.laneTimeFast - RUN.laneTimeSlow) * Math.max(0, Math.min(1, f)))); const u = b.laneT; b.x = b.fromX + (laneX(b.lane) - b.fromX) * (u * (2 - u)); }
  if (b.slide > 0) b.slide -= DT; if (b.stumble > 0) b.stumble -= DT;
  // Sol praticable sous le joueur (rampes, toits)
  let g = 0; b.onOb = 0;
  if (!b.fly) for (let i = 0; i < obs.length; i++) { const o = obs[i]; if (o.gone || (o.kind !== 'plat' && o.kind !== 'ramp')) continue; const os = obS(o, p), h = o.len / 2 + .3; if (p < os - h || p > os + h) continue; if (Math.abs(b.x - obX(o, p)) > 1.12) continue; let top = o.y1; if (o.kind === 'ramp') top = o.y1 * Math.max(0, Math.min(1, (p - (os - o.len / 2)) / o.len)); if (b.y >= top - RUN.stepUp && top > g) { g = top; b.onOb = o.id; } }
  b.ground = g;
  if (!b.fly) {
    if (b.air) { b.vy -= GRAVITY * DT; if (b.drop) b.vy = Math.min(b.vy, -RUN.fastFall * .55); b.y += b.vy * DT; if (b.y <= g && b.vy <= 0) { ev.land = -b.vy; b.y = g; b.air = false; b.vy = 0; if (b.drop) { b.drop = false; b.slide = RUN.slideTime * .8; ev.roll = true; } } }
    else if (b.y > g + .08) { b.air = true; b.vy = 0; }                    // bord d'un toit : chute libre
    else b.y = g;
  }
  if (b.fly) return null;
  // Collisions
  for (let i = 0; i < obs.length; i++) {
    const o = obs[i]; if (o.gone || o.id === b.onOb) continue; const os = obS(o, p), h = o.len / 2; const front = os - h; if (p + .3 < front || p - .25 > os + h) continue;
    const dx = Math.abs(b.x - obX(o, p)); if (dx > RUN.hitX * o.hw) continue;
    const oy = obY(o, p); let y0 = o.y0 + oy, y1 = o.y1 + oy; if (o.kind === 'ramp') { y1 = o.y1 * Math.max(0, Math.min(1, (p - front) / o.len)); if (y1 < RUN.stepUp) continue; }
    if (b.y >= y1 - (o.kind === 'plat' ? RUN.stepUp : .14)) continue; if (b.y + b.height <= y0 + .06) continue;
    if (o.kind === 'soft') { if (b.stumble <= 0 && !o.missed) { o.missed = true; return { type: b.inv ? 'smash' : 'soft', ob: o }; } continue; }
    if (b.inv) return { type: o.smash ? 'smash' : 'hop', ob: o };
    const wasFront = s0 + .3 < obS(o, s0) - h + v * DT * 2.5; const moving = b.laneT < 1;
    if ((!wasFront || dx > RUN.grazeX) && moving) { if (b.ret) continue; return { type: 'side', ob: o }; }
    return { type: 'crash', ob: o };
  }
  return null;
}
/** Choc latéral : rebond vers la voie d'origine, ou simple accrochage si l'obstacle est dans la voie quittée. Renvoie vrai si c'est le second choc rapproché. */
export function bumpBack(b: Body, o: Ob) {
  if (Math.abs(laneX(b.lane) - obX(o, b.s)) < 1.1) { const back = b.prevLane; b.prevLane = b.lane; b.lane = back; b.fromX = b.x; b.laneT = 0; }
  b.ret = true; b.sinceLane = 9; b.stumble = RUN.stumbleTime; b.buf = 0; const again = b.t - b.lastBump < RUN.stumbleMemory; b.lastBump = b.t; return again;
}
