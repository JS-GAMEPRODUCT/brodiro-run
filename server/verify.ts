import { replay, type RunSim } from '../src/gameplay/sim';
import { RULES_VERSION, unpackLog, type RunOp } from '../src/progression/ops';
/** Vérification d'une partie : le serveur la rejoue entièrement. Le score annoncé par le navigateur ne sert qu'à détecter un écart, jamais à remplir le classement. */
export type Verdict = { ok: true; sim: RunSim } | { ok: false; why: string };
export const LIMITS = { ticks: 120 * 60 * 45, batch: 120 * 60 * 25, perSecond: 12, bytes: 400_000, ops: 40 };
const no = (why: string): Verdict => ({ ok: false, why });
export function verify(r: RunOp, levels: Record<string, number>): Verdict {
  if (r.v !== RULES_VERSION) return no('version');
  if (!Number.isInteger(r.seed) || r.seed < 0 || r.seed > 0xffffffff || !Number.isInteger(r.ticks) || r.ticks < 60 || r.ticks > LIMITS.ticks) return no('durée');
  if (!Array.isArray(r.log) || r.log.length > r.ticks / 120 * LIMITS.perSecond + 20 || !r.log.every(n => Number.isInteger(n) && n > 0 && n % 8 >= 1 && n % 8 <= 5)) return no('commandes');
  const up: Record<string, number> = {}; for (const k of Object.keys(r.up ?? {})) { const v = r.up[k]; if (!Number.isInteger(v) || v < 0 || v > (levels[k] ?? 0)) return no('améliorations'); up[k] = v; }
  const inputs = unpackLog(r.log); if (inputs.length && (inputs[0][0] < 1 || inputs[inputs.length - 1][0] > r.ticks)) return no('commandes');
  const sim = replay({ seed: r.seed, up }, inputs, r.ticks);
  if (sim.tick !== r.ticks || !sim.over) return no('fin différente');
  if (Math.abs(Math.floor(sim.score) - Math.floor(r.score)) > 1) return no('score différent');
  return { ok: true, sim };
}
