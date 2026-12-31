import type { BiomeId } from '../config/balance';
/** solid = à esquiver, low = à sauter, high = passer dessous, plat = toit praticable, ramp = rampe d'accès, soft = fait trébucher sans éliminer. */
export type ObKind = 'solid' | 'low' | 'high' | 'plat' | 'ramp' | 'soft';
export interface ObDef { kind: ObKind; len: number; y0: number; y1: number; smash: boolean }
const d = (kind: ObKind, len: number, y0: number, y1: number, smash = true): ObDef => ({ kind, len, y0, y1, smash });
export const OB: Record<string, ObDef> = {
  crates_a: d('solid', 1.4, 0, 2.1), crates_b: d('solid', 1.2, 0, 2.1), crates_c: d('solid', 1, 0, 2), boulder: d('solid', 1.9, 0, 1.7), sandwall: d('solid', .9, 0, 1.85),
  tank: d('solid', 4, 0, 2.5), jeep: d('solid', 4.5, 0, 2.3), jeep_sand: d('solid', 4.5, 0, 2.3),
  truck_olive: d('plat', 6.4, 0, 2.5, false), truck_camo: d('plat', 6.4, 0, 2.5, false), truck_supply: d('plat', 6.4, 0, 2.5, false),
  container_red: d('plat', 6.2, 0, 2.5, false), container_blue: d('plat', 6.2, 0, 2.5, false), container_green: d('plat', 6.2, 0, 2.5, false), container_yellow: d('plat', 6.2, 0, 2.5, false),
  wagon: d('plat', 8, 0, 2.5, false), wagon_red: d('plat', 8, 0, 2.5, false), wagon_rusty: d('plat', 8, 0, 2.5, false), wagon_vip: d('plat', 8, 0, 2.5, false),
  loco: d('plat', 8.1, 0, 3, false), loco_rusty: d('plat', 8.1, 0, 3, false), loco_vip: d('plat', 8.1, 0, 3, false), ramp: d('ramp', 5, 0, 2.5, false),
  barrier_low: d('low', .5, 0, .84), crate_low: d('low', .7, 0, .74), tyres: d('low', .7, 0, .66), log: d('low', .7, 0, .8), sandbags_low: d('low', .6, 0, .68), hedgehog: d('low', .7, 0, .86), ditch: d('low', 1.7, 0, .12, false), mud: d('soft', 1.7, 0, .1, false),
  barrel_roll: d('low', .8, 0, .72), crate_drop: d('low', 1, 0, .92), duckling: d('soft', .5, 0, .5),
  barrier_high: d('high', .5, 1, 2.4), sign_hang: d('high', .3, 1, 2.6), pipes: d('high', .6, 1, 2.4), gate_half: d('high', .6, 1, 2.8), camo_net: d('high', 1.7, 1, 1.9), gate_auto: d('high', .3, .98, 1.32),
};
type Set_ = Record<'solid' | 'long' | 'low' | 'high' | 'plat', string[]>;
export const BIOME_OB: Record<BiomeId, Set_> = {
  base: { solid: ['crates_a', 'crates_b', 'crates_c', 'sandwall'], long: ['jeep', 'tank', 'truck_olive', 'truck_supply'], low: ['barrier_low', 'crate_low', 'tyres', 'sandbags_low', 'hedgehog'], high: ['barrier_high', 'sign_hang', 'gate_half', 'camo_net'], plat: ['container_red', 'container_blue', 'container_green'] },
  rail: { solid: ['crates_a', 'crates_c', 'crates_b'], long: ['wagon', 'wagon_red', 'loco'], low: ['barrier_low', 'crate_low', 'tyres'], high: ['sign_hang', 'pipes', 'barrier_high'], plat: ['wagon', 'wagon_red', 'wagon_rusty'] },
  forest: { solid: ['boulder', 'crates_b', 'sandwall'], long: ['truck_camo', 'tank', 'jeep'], low: ['log', 'log', 'sandbags_low', 'ditch', 'mud'], high: ['camo_net', 'barrier_high', 'gate_half'], plat: ['container_green', 'truck_camo'] },
  desert: { solid: ['boulder', 'sandwall', 'crates_a'], long: ['jeep_sand', 'tank', 'truck_supply'], low: ['hedgehog', 'sandbags_low', 'tyres', 'ditch'], high: ['camo_net', 'barrier_high', 'sign_hang'], plat: ['container_yellow', 'container_red'] },
  snow: { solid: ['crates_a', 'boulder', 'crates_c'], long: ['truck_camo', 'tank', 'truck_olive'], low: ['log', 'crate_low', 'barrier_low', 'hedgehog'], high: ['pipes', 'barrier_high', 'gate_half'], plat: ['container_blue', 'container_red'] },
  port: { solid: ['crates_a', 'crates_b', 'crates_c'], long: ['truck_supply', 'jeep', 'truck_olive'], low: ['crate_low', 'barrier_low', 'tyres'], high: ['pipes', 'sign_hang', 'barrier_high'], plat: ['container_red', 'container_blue', 'container_yellow', 'container_green'] },
};
