import { baseSpeed } from '../config/balance';
import { findPath } from '../generation/validator';
import { Act, Body, laneX, obS } from './body';
import type { RunSim } from './sim';

/** Pilote automatique : sert aux tests, à la démonstration du menu et aux captures. Il passe par les mêmes commandes qu'un joueur. */
export class Bot {
  plan: number[] = []; wait = 0; lastPlan = -1; private tmp = new Body();
  constructor(public sim: RunSim, public greed = 1, public horizon = 2.3) { }
  private wantLane(b: Body) { const c = [0, 0, 0]; for (const k of this.sim.t.coins) { if (k.taken) continue; const d = (k.k ? k.s + k.k * Math.max(-k.D, Math.min(90, b.s - k.m)) : k.s) - b.s; if (d > 1 && d < 24 && Math.abs(k.y - b.y - .7) < 2.6) c[Math.round(k.x / laneX(1)) + 1] += 1 / (1 + d * .08); } for (const k of this.sim.t.pows) if (!k.taken) { const d = k.s - b.s; if (d > 0 && d < 36 && Math.abs(k.y - b.y - .7) < 3) c[Math.round(k.x / laneX(1)) + 1] += 14; } let best = b.lane; for (let l = -1; l <= 1; l++) if (c[l + 1] > c[best + 1] + .5) best = l; return best; }
  update() {
    const s = this.sim, b = s.b; if (s.over) return; if (this.wait-- > 0) return; this.wait = 11;
    if (s.gauge >= 100 && !b.fly && s.tick % 5 === 0) { s.input(Act.Special); }
    const v = s.speed, end = b.s + v * this.horizon; const want = this.greed ? this.wantLane(b) : b.lane; if (b.fly) { if (want !== b.lane && b.laneT >= 1) s.input(want < b.lane ? Act.Left : Act.Right); return; }
    const order = (q: Body) => { const o: number[] = []; if (q.lane > want) o.push(Act.Left); else if (q.lane < want) o.push(Act.Right); o.push(0, Act.Up, Act.Down); o.push(q.lane > want ? Act.Right : Act.Left, q.lane > want ? Act.Left : Act.Right); return o; };
    this.tmp.copy(b); const obs = s.t.obs.filter(o => { const d = obS(o, b.s) - b.s; return !o.gone && d < v * this.horizon + 60 && d > -o.len - 3; }); const snap = obs.map(o => o.missed);
    const r = findPath(obs, this.tmp, end, { speed: () => s.speed > baseSpeed(b.s) ? s.speed : baseSpeed(b.s), maxNodes: 5000, order }); obs.forEach((o, i) => o.missed = snap[i]);
    const a = r.acts[0] ?? 0; if (a) s.input(a);
  }
}
