import type { BiomeId } from '../config/balance';
/** Description visuelle des environnements : couleurs, lumière, terrain, végétation et décors. */
export interface Layer { side: -1 | 1 | 0; x: [number, number]; step: [number, number]; items: Record<string, number>; face?: 'road' | 'along' | 'any' | 'cam'; scale?: [number, number]; far?: boolean; skip?: number }
export interface BiomeLook {
  name: string; sky: [string, string, string]; fog: string; fogR: [number, number]; sun: string; sunI: number; amb: string; gnd: string; ambI: number; rim: string; cloud: string;
  road: [string, string]; line: string; lineK: number; edge: string; tracks: number; slabs: number; patch: number; side: [string, string, string]; sea: [boolean, boolean]; hills: number; water: string; weather: 'none' | 'snow' | 'sand' | 'leaves' | 'pollen'; rails: boolean; over: string[]; overStep: [number, number]; mountains: string; layers: Layer[];
}
const L = (side: -1 | 1 | 0, x: [number, number], step: [number, number], items: Record<string, number>, o: Partial<Layer> = {}): Layer => ({ side, x, step, items, ...o });
export const LOOKS: Record<BiomeId, BiomeLook> = {
  base: {
    name: 'Base 5LE', sky: ['#2f86e8', '#7fc4f7', '#d9f1fb'], fog: '#bfe3f7', fogR: [55, 250], sun: '#fff0cf', sunI: 3.1, amb: '#cfe6ff', gnd: '#b9a77c', ambI: 1.55, rim: '#bfe0ff', cloud: '#ffffff',
    road: ['#b3ada1', '#97928a'], line: '#fff6dd', lineK: .95, edge: '#f2b91d', tracks: .28, slabs: .55, patch: .12, side: ['#8cc855', '#68ad47', '#cdbd86'], sea: [false, true], hills: 1, water: '#1f9fd0', weather: 'pollen', rails: false, over: ['gantry_flag', 'gantry', 'bridge_over'], overStep: [95, 150], mountains: 'mountain_a',
    layers: [
      L(-1, [5.7, 5.7], [6.1, 6.1], { fence: 1 }, { face: 'along', skip: .28 }), L(1, [5.6, 6.2], [9, 15], { sandbags: 3, barrels: 2, cratepile: 2, tyrepile: 1, flowers: 2, pallet_stack: 1 }, { face: 'road' }), L(0, [5.3, 5.3], [26, 26], { lamp: 1 }, { face: 'road' }),
      L(-1, [15, 18], [19, 26], { hangar_a: 3, barracks: 3, hangar_b: 2, warehouse: 2, hq: 2, barracks_b: 2, bunker: 1, tent_olive: 1 }, { face: 'road' }), L(1, [10.5, 12.5], [16, 24], { tent_olive: 3, tent_camo: 3, tower: 2.4, watertank: 1.6, checkpoint: 1.5, radar: 1.6, antenna: 1, floodlight: 1.5, billboard: 2, heli: .9, poster_board: 1 }, { face: 'road' }),
      L(-1, [7.8, 9.4], [7, 13], { cratepile: 2, barrels: 2, bush_a: 3, tree_b: 2, floodlight: 1, target_range: 1, poster_board: 1.3, pine_c: 2, signpost: 1 }, { face: 'road' }), L(0, [6.6, 13], [3, 5.5], { grass: 5, flowers: 2.5, bush_b: 1.5, bush_a: 1 }, { face: 'any', scale: [.9, 1.5] }),
      L(-1, [27, 62], [5, 10], { pine_a: 3, tree_a: 3, pine_b: 2, tree_b: 2, rock_b: .7 }, { face: 'any', scale: [.9, 1.5] }), L(1, [60, 120], [70, 120], { island: 2, ship: 1.4, lighthouse: 1.2, buoy: 1 }, { face: 'any', far: true }),
    ],
  },
  rail: {
    name: 'Gare ferroviaire', sky: ['#4a86d8', '#9cc4ec', '#ffe6c4'], fog: '#e9d9c2', fogR: [50, 230], sun: '#ffe0b0', sunI: 3, amb: '#dfe4ff', gnd: '#b0906a', ambI: 1.45, rim: '#ffdfba', cloud: '#fff3e2',
    road: ['#9d8f7e', '#7f7264'], line: '#e9ddc6', lineK: 0, edge: '#d8cbb4', tracks: 0, slabs: 0, patch: .22, side: ['#a3b454', '#86993f', '#b79f78'], sea: [false, false], hills: 1, water: '#3f9fc0', weather: 'pollen', rails: true, over: ['bridge_over', 'gantry', 'bridge_over'], overStep: [100, 160], mountains: 'mountain_b',
    layers: [
      L(0, [5.4, 5.4], [30, 44], { signal: 2, lamp: 2 }, { face: 'cam' }), L(-1, [9.6, 10.2], [26, 44], { station: 3, warehouse: 2, contstack: 2, watertank: 1 }, { face: 'road' }), L(1, [11, 14], [16, 26], { warehouse: 3, station: 1.4, contstack: 2.5, watertank: 2, barracks_b: 1.5, crane: .8, tower: 1 }, { face: 'road' }),
      L(1, [6.2, 7.6], [8, 14], { pallet_stack: 2, barrels: 2, cratepile: 3, tyrepile: 1, fence_wood: 1, bush_a: 1, signpost: 1 }, { face: 'road' }), L(-1, [6, 6.8], [10, 18], { cratepile: 2, barrels: 2, fence_wood: 2, bush_a: 2 }, { face: 'road' }),
      L(0, [6, 15], [4, 7], { grass_dry: 4, grass: 3, bush_b: 1, flowers: 1 }, { face: 'any', scale: [.9, 1.4] }), L(0, [26, 60], [6, 11], { tree_autumn: 3, tree_b: 2, tree_a: 2, pine_a: 1, rock_b: .6 }, { face: 'any', scale: [.9, 1.5] }),
    ],
  },
  forest: {
    name: 'Forêt militaire', sky: ['#3f93c9', '#93cfe2', '#e8f6d8'], fog: '#c3e2c4', fogR: [34, 190], sun: '#fff2b8', sunI: 2.9, amb: '#d6f2d8', gnd: '#8f7a4c', ambI: 1.4, rim: '#e6ffc2', cloud: '#ffffff',
    road: ['#a9875a', '#8a6b44'], line: '#d9c08f', lineK: 0, edge: '#7a5f3c', tracks: .5, slabs: 0, patch: .42, side: ['#5faa3f', '#3f8a35', '#8a7a48'], sea: [false, false], hills: 1.5, water: '#3a9fb0', weather: 'leaves', rails: false, over: ['bridge_over', 'gantry_flag'], overStep: [130, 210], mountains: 'mountain_a',
    layers: [
      L(0, [6.4, 9], [3.6, 6.5], { pine_a: 3, tree_a: 3, pine_c: 3, tree_b: 2, bush_a: 2, rock_a: 1.5 }, { face: 'any', scale: [.9, 1.35] }), L(0, [5.4, 6.4], [5, 9], { stump: 1.4, bush_b: 2, flowers: 2, rock_a: 1, grass: 3, fence_wood: .7 }, { face: 'any' }), L(0, [10, 24], [2.6, 4.6], { pine_b: 4, pine_a: 4, tree_a: 3, tree_b: 1, rock_b: .5 }, { face: 'any', scale: [1, 1.6] }),
      L(-1, [12, 14], [46, 80], { tent_camo: 3, tower: 2, bunker: 2, checkpoint: 1 }, { face: 'road' }), L(1, [11, 13], [40, 76], { tent_camo: 3, campfire: 1, tower: 1.5, radar: 1, bunker: 1.5 }, { face: 'road' }), L(0, [27, 60], [4, 8], { pine_b: 3, pine_a: 3 }, { face: 'any', scale: [1.2, 1.9] }),
    ],
  },
  desert: {
    name: 'Désert', sky: ['#3a8fdc', '#a6d3ec', '#ffe9bd'], fog: '#f4dcab', fogR: [48, 220], sun: '#ffe6ad', sunI: 3.3, amb: '#ffeed6', gnd: '#d2a663', ambI: 1.4, rim: '#ffe2a8', cloud: '#fff6e6',
    road: ['#d9b878', '#c29d5e'], line: '#fff0c8', lineK: .25, edge: '#b58f52', tracks: .34, slabs: 0, patch: .55, side: ['#ecc987', '#ddb26c', '#c9985a'], sea: [false, false], hills: 1.7, water: '#36b0b8', weather: 'sand', rails: false, over: ['gantry', 'gantry_flag'], overStep: [150, 230], mountains: 'mountain_sand',
    layers: [
      L(0, [5.8, 9], [6, 11], { cactus_b: 3, rock_sand: 2, grass_dry: 3, cactus_a: 2, barrels: .8, sandbags: .8, tyrepile: .6 }, { face: 'any' }), L(0, [10, 19], [11, 19], { cactus_a: 3, palm: 2.4, rock_sand: 2, tent_camo: 1.1, ruins: 1.6, billboard: .7, watertank: .5, bunker: .6 }, { face: 'road' }), L(0, [22, 60], [12, 20], { dune: 4, rock_sand: 2, palm: 1, ruins: .7 }, { face: 'any', scale: [1, 2] }), L(1, [12, 14], [70, 120], { heli: 1, radar: 1, plane: 1 }, { face: 'any' }),
    ],
  },
  snow: {
    name: 'Base enneigée', sky: ['#5b8fd6', '#b4d3f2', '#f3ecff'], fog: '#dfe9f8', fogR: [40, 205], sun: '#fff0e2', sunI: 2.6, amb: '#d5e2ff', gnd: '#a7b5d4', ambI: 1.7, rim: '#ffffff', cloud: '#f5f8ff',
    road: ['#dbe5f2', '#bccbe0'], line: '#ffd45c', lineK: .3, edge: '#9fb3d1', tracks: .42, slabs: 0, patch: .6, side: ['#f7fbff', '#dfeaf8', '#c3d2e8'], sea: [false, false], hills: 1.4, water: '#5aa8d8', weather: 'snow', rails: false, over: ['gantry', 'bridge_over'], overStep: [120, 190], mountains: 'mountain_snow',
    layers: [
      L(0, [6, 9], [5, 9], { pine_snow_b: 4, bush_snow: 3, rock_snow: 2, snowman: 1.1, barrels: .8, icerock: 1 }, { face: 'any', scale: [.9, 1.3] }), L(-1, [13, 16], [22, 36], { hangar_b: 2, barracks_b: 2, igloo: 2, radar: 1.4, bunker: 1.4, hq: .8, tent_camo: 1 }, { face: 'road' }), L(1, [11, 14], [16, 28], { igloo: 2, tower: 2, watertank: 1, radar: 1, antenna: 1, tent_olive: 1, floodlight: 1.2 }, { face: 'road' }), L(0, [17, 58], [4, 8], { pine_snow: 5, pine_snow_b: 2, snowbank: 1, icerock: 1 }, { face: 'any', scale: [1, 1.7] }), L(0, [5.3, 5.3], [34, 34], { lamp: 1 }, { face: 'road' }),
    ],
  },
  port: {
    name: 'Port militaire', sky: ['#2b7fdc', '#86c8f2', '#ffeccf'], fog: '#cfe4ee', fogR: [55, 250], sun: '#ffeccb', sunI: 3, amb: '#d2e8ff', gnd: '#9aa0a6', ambI: 1.5, rim: '#cfeaff', cloud: '#ffffff',
    road: ['#9ba3aa', '#838b93'], line: '#ffd23c', lineK: .9, edge: '#f2b91d', tracks: .3, slabs: .7, patch: .1, side: ['#a4abae', '#8f979b', '#7f8890'], sea: [true, false], hills: .15, water: '#1887bd', weather: 'none', rails: false, over: ['gantry', 'bridge_over', 'gantry_flag'], overStep: [110, 170], mountains: 'mountain_b',
    layers: [
      L(-1, [6.6, 6.6], [9, 9], { bollard: 1 }, { face: 'any' }), L(1, [11, 13], [9, 15], { contstack: 6, warehouse: 2, crane: 2, tower: .7, watertank: .6 }, { face: 'along' }), L(1, [6.3, 7.4], [8, 13], { cratepile: 2, barrels: 2, pallet_stack: 2, tyrepile: 1, sandbags: 1, signpost: .7 }, { face: 'road' }), L(-1, [22, 60], [26, 48], { ship: 3, buoy: 2 }, { face: 'any' }), L(1, [22, 50], [12, 22], { contstack: 3, warehouse: 3, crane: 1 }, { face: 'along' }), L(-1, [80, 130], [90, 150], { island: 2, lighthouse: 1 }, { face: 'any', far: true }), L(0, [5.4, 5.4], [28, 28], { lamp: 1 }, { face: 'road' }),
    ],
  },
};
/** Amplitude du balancement au vent : trois valeurs seulement, donc trois programmes graphiques. */
export const FOLIAGE: Record<string, number> = { pine_a: .012, pine_b: .012, pine_c: .012, pine_snow: .012, pine_snow_b: .012, tree_a: .012, tree_b: .012, tree_autumn: .012, palm: .012, bush_a: .03, bush_b: .03, bush_snow: .03, grass: .15, grass_dry: .15, flowers: .15 };
