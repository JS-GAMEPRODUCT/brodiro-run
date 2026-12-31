import { UPGRADE_COST } from '../config/balance';
import { SKINS } from '../player/skins';
import { cleanName, type Profile } from '../save/profile';
import { ACHIEVEMENTS, buySkin, buyUp, claim, claimDaily, commitRun, refresh, titlesOf, unlock, type Ach, type RunLike, type RunResult } from './progress';

/** À augmenter dès qu'un changement modifie le déroulement d'une partie (vitesse, parcours, bonus, points) : le serveur ne sait rejouer que la version en cours. */
export const RULES_VERSION = 2;

/** Partie terminée. `log` : une valeur par commande, (pas écoulés depuis la précédente) x 8 + commande. */
export interface RunOp { t: 'run'; v: number; seed: number; ticks: number; log: number[]; up: Record<string, number>; session?: string; score: number }
/**
 * Tout ce qui modifie un profil passe par une action. Le jeu l'applique tout de suite, puis l'envoie au serveur qui l'applique avec les mêmes règles.
 * Chaque action peut être reçue plusieurs fois sans être comptée deux fois : partie = identifiant unique, amélioration = niveau de départ, mission et solde = période.
 */
export type Act = RunOp | { t: 'skin' | 'equip' | 'title' | 'name'; v: string } | { t: 'up'; v: string; n: number } | { t: 'claim'; w: boolean; key: string; m: string } | { t: 'daily'; key: string } | { t: 'import'; p: unknown };
export type Op = Act & { id: string; at: number };
export interface Outcome { ok: boolean; coins: number; ach: Ach[]; run?: RunResult }

const UPGRADES = ['magnet', 'double', 'score', 'jetpack', 'boots', 'shield', 'mode'];
export const packLog = (inputs: [number, number][]) => { let last = 0; return inputs.map(([t, a]) => { const n = (t - last) * 8 + a; last = t; return n; }); };
export const unpackLog = (log: number[]) => { let t = 0; return log.map(n => [t += Math.floor(n / 8), n % 8] as [number, number]); };

/** Applique une action au profil. `run` : résultat de la partie (celle du joueur côté jeu, celle rejouée côté serveur). */
export function applyOp(p: Profile, op: Act, now: Date, run?: RunLike): Outcome {
  refresh(p, now); const before = p.coins; let ok = false, res: RunResult | undefined;
  switch (op.t) {
    case 'run': if (run) { res = commitRun(p, run, now); if (p.tuto < 3) p.tuto++; ok = true; } break;
    case 'skin': ok = p.skins.includes(op.v) || buySkin(p, op.v); break;
    case 'equip': ok = p.skins.includes(op.v); if (ok) p.skin = op.v; break;
    case 'up': { const n = p.up[op.v] ?? 0; ok = UPGRADES.includes(op.v) && (n > op.n || n === op.n && n < UPGRADE_COST.length && buyUp(p, op.v)); break; }
    case 'claim': { const g = op.w ? p.weekly : p.daily, m = g.key === op.key ? g.list.find(x => x.id === op.m) : undefined; ok = !!m && (m.claimed || claim(p, m) > 0); break; }
    case 'daily': ok = p.login.key === op.key && (p.login.claimed || claimDaily(p) > 0); break;
    case 'title': ok = titlesOf(p).includes(op.v); if (ok) p.title = op.v; break;
    case 'name': { const n = cleanName(op.v); ok = n.length >= 2; if (ok) p.name = n; break; }
    case 'import': ok = true; merge(p, op.p as Profile); break;
  }
  const coins = p.coins - before; return { ok, coins, ach: res ? res.ach : unlock(p, now), run: res };
}

const CAP = { xp: 300_000, coins: 50_000, games: 3000, dist: 6_000_000, best: 500_000, bestDist: 60_000, count: 2_000_000 };
/**
 * Reprise d'une ancienne sauvegarde locale, ajoutée à la progression en cours. Rien ne permet de vérifier son contenu : les montants sont plafonnés,
 * et ses records restent personnels (ils n'entrent jamais dans le classement).
 */
export function merge(p: Profile, o: Profile) {
  const cap = (v: number, m: number) => Math.max(0, Math.min(m, Math.floor(v) || 0));
  p.xp += cap(o.xp, CAP.xp); p.coins += cap(o.coins, CAP.coins); p.games += cap(o.games, CAP.games); p.dist += cap(o.dist, CAP.dist);
  p.best = Math.max(p.best, cap(o.best, CAP.best)); p.bestDist = Math.max(p.bestDist, cap(o.bestDist, CAP.bestDist)); p.tuto = Math.max(p.tuto, cap(o.tuto, 9)); p.lvlClaimed = Math.max(p.lvlClaimed, cap(o.lvlClaimed, 60));
  p.skins = SKINS.map(s => s.id as string).filter(id => p.skins.includes(id) || o.skins.includes(id)); if (p.skin === 'classic' && p.skins.includes(o.skin)) p.skin = o.skin;
  for (const k of UPGRADES) { const n = Math.max(p.up[k] ?? 0, cap(o.up[k] ?? 0, UPGRADE_COST.length)); if (n) p.up[k] = n; }
  for (const a of ACHIEVEMENTS) if (o.ach[a.id] && !p.ach[a.id]) p.ach[a.id] = o.ach[a.id];
  for (const [k, v] of Object.entries(o.count)) if (/^(ev:)?[a-zA-Z]{2,12}$/.test(k)) p.count[k] = (p.count[k] ?? 0) + cap(v, CAP.count);
  for (const [a, b] of [[p.daily, o.daily], [p.weekly, o.weekly]] as const) if (a.key === b.key) for (const m of a.list) { const q = b.list.find(x => x.id === m.id && x.goal === m.goal); if (q) { m.prog = Math.min(m.goal, Math.max(m.prog, q.prog)); m.claimed ||= q.claimed; } }
  if (p.login.key === o.login.key) { p.login.claimed ||= o.login.claimed; p.login.streak = Math.max(p.login.streak, cap(o.login.streak, 400)); }
  if (titlesOf(p).includes(o.title) && p.title === 'Recrue maladroite') p.title = o.title;
  p.board = [...p.board, ...o.board].sort((a, b) => b.score - a.score).slice(0, 20);
}
