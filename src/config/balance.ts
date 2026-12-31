import { dexp, dpow } from '../core/dmath';
/** Tous les paramètres d'équilibrage du jeu. Aucune valeur de gameplay ne doit être codée ailleurs. */
export const SIM_HZ = 120;
export const DT = 1 / SIM_HZ;
export const LANE_W = 2.2;

export const RUN = {
  speedStart: 10.5, speedMax: 24, speedRamp: 2100,       // m/s, m/s, m (constante de montée)
  laneTimeSlow: 0.21, laneTimeFast: 0.16,             // s
  jumpHeight: 1.72, jumpTime: 0.75,                   // m, s
  slideTime: 0.65, fastFall: 34,                      // s, m/s
  buffer: 0.2,                                        // s : mémorisation d'une commande donnée trop tôt
  stumbleTime: 0.6, stumbleMemory: 4.5,               // s : deux chocs latéraux rapprochés = chute
  graceAfterHit: 1.4,                                 // s d'invincibilité après un choc absorbé
  standH: 1.3, slideH: 0.72,                          // m : hauteur de la zone de collision
  hitX: 0.98, grazeX: 0.62, stepUp: 0.62,             // m : demi-largeur, frôlement toléré, marche franchissable
};
export const GRAVITY = 8 * RUN.jumpHeight / RUN.jumpTime ** 2;
export const JUMP_V = GRAVITY * RUN.jumpTime / 2;

export const SCORE = { perMeter: 1, coin: 5, nearMiss: 25, smash: 20, roof: 0, eventBonus: 250 };

export const POWER = {
  magnet: { dur: 10, up: 1.5 }, helmet: { dur: 0, up: 0 }, double: { dur: 15, up: 2 }, jetpack: { dur: 7, up: 0.8 },
  boots: { dur: 5, up: 0.7 }, score: { dur: 15, up: 2 }, shield: { dur: 8, up: 1 },
} as const;
export type PowerId = keyof typeof POWER;
export const POWER_IDS = Object.keys(POWER) as PowerId[];
export const POWER_WEIGHTS: Record<PowerId, number> = { magnet: 22, double: 17, score: 15, helmet: 16, boots: 12, shield: 9, jetpack: 9 };
export const MAGNET_RANGE = 8.5;
export const JET = { height: 7.6, speed: 1.35, clearBefore: 6, clearAfter: 34 };
export const BOOTS_SPEED = 1.5;

export const MODE = { dur: 6, up: 0.5, speed: 1.35, coin: 0.62, nearMiss: 7, perMeter: 0.022, smash: 0 };

export const BIOME_LEN = 800;
export const BIOMES = ['base', 'rail', 'forest', 'desert', 'snow', 'port'] as const;
export type BiomeId = typeof BIOMES[number];
export const biomeIndex = (s: number) => Math.max(0, Math.floor(s / BIOME_LEN)) % BIOMES.length;
export const biomeAt = (s: number): BiomeId => BIOMES[biomeIndex(s)];

export const GEN = {
  look: 210, behind: 24, warmup: 46, easyUntil: 260,
  reactSlow: 1.12, reactFast: 0.7,                    // s entre deux rangées, au début / à pleine difficulté
  coinStep: 1.7, powerEvery: [230, 330], eventFirst: 420, eventEvery: [380, 560], tunnel: 26,
};

export const baseSpeed = (s: number) => RUN.speedStart + (RUN.speedMax - RUN.speedStart) * (1 - dexp(-Math.max(0, s) / RUN.speedRamp));
export const difficulty = (s: number) => 1 - dexp(-Math.max(0, s - 120) / 2400);

/** Niveaux d'amélioration des bonus (boutique) : coût en Duck Coins par niveau. */
export const UPGRADE_COST = [300, 800, 1800, 3500, 7000];
export const XP_PER_METER = 0.25, XP_PER_COIN = 0.6;
export const xpForLevel = (lvl: number) => Math.round(220 * dpow(lvl, 1.42));
