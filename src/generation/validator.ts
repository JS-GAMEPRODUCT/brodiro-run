import { DT, RUN, baseSpeed } from '../config/balance';
import { Act, Body, obS, stepBody, type BodyEvents, type Ob } from '../gameplay/body';

const STEP = 12;                                   // une décision toutes les 0,1 s : plus lent qu'un vrai joueur
const ACTS = [0, Act.Up, Act.Down, Act.Left, Act.Right];
export interface PathResult { ok: boolean; reached: number; nodes: number; acts: number[] }

/** Cherche, avec la vraie physique, un parcours sans aucun choc entre deux distances (recherche en profondeur mémorisée). */
export function findPath(obs: Ob[], start: Body, end: number, opt: { speed?: (s: number) => number; maxNodes?: number; order?: (b: Body) => number[] } = {}): PathResult {
  const speed = opt.speed ?? baseSpeed, max = opt.maxNodes ?? 60000; const windows: Ob[][] = []; const seen = new Set<number>(); const pool: Body[] = [new Body().copy(start)]; const next: number[] = [0], acts: number[] = []; const orders: number[][] = [opt.order ? opt.order(pool[0]) : ACTS]; let depth = 0, nodes = 0, reached = start.s; const tmp = new Body(), ev: BodyEvents = {};
  while (depth >= 0) {
    const b = pool[depth]; if (b.s >= end) return { ok: true, reached: b.s, nodes, acts: acts.slice(0, depth) };
    const i = next[depth]++; const order = orders[depth]; if (i >= order.length) { depth--; continue; } const a = order[i];
    if ((a === Act.Left && b.lane < 0) || (a === Act.Right && b.lane > 0)) continue; if ((a === Act.Left || a === Act.Right) && b.laneT < .55) continue; if (a === Act.Up && b.air) continue; if (a === Act.Down && (b.slide > .2 || b.drop)) continue;
    if (++nodes > max) return { ok: false, reached, nodes, acts: acts.slice(0, depth) };
    let w = windows[depth]; if (!w) { w = []; for (const o of obs) if (!o.gone) { const d = obS(o, b.s) - b.s; if (d < o.len / 2 + 9 && d > -o.len / 2 - 4) w.push(o); } windows[depth] = w; }
    tmp.copy(b); let hit = false; for (let t = 0; t < STEP; t++) { if (stepBody(tmp, t ? 0 : a, speed(tmp.s), w, ev)) { hit = true; break; } } if (hit) { for (const o of w) if (o.kind === 'soft') o.missed = false; continue; }
    if (tmp.s > reached) reached = tmp.s;
    const key = (depth + 1) * 4096 + ((tmp.lane + 1) * 1024 + (tmp.laneT < 1 ? 512 : 0) + (tmp.air ? 256 : 0) + (tmp.slide > 0 ? 128 : 0) + (tmp.vy > 0 ? 64 : 0) + Math.min(63, Math.round(tmp.y * 10))); if (seen.has(key)) continue; seen.add(key);
    acts[depth] = a; depth++; (pool[depth] ??= new Body()).copy(tmp); next[depth] = 0; orders[depth] = opt.order ? opt.order(pool[depth]) : ACTS;
  }
  return { ok: false, reached, nodes, acts: [] };
}
export const REACTION_MARGIN = STEP * DT; export const LANE_TIME = RUN.laneTimeSlow;
