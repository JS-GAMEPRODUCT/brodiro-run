export type QualityId = 'low' | 'medium' | 'high';
export interface Quality { id: QualityId; dprMax: number; dprMin: number; shadow: 0 | 1 | 2; shadowSize: number; scenery: number; view: number; normalMap: boolean; particles: number; weather: number; coinLod: number }
export const QUALITY: Record<QualityId, Quality> = {
  low: { id: 'low', dprMax: 1.25, dprMin: .8, shadow: 0, shadowSize: 0, scenery: .6, view: 150, normalMap: false, particles: .5, weather: 140, coinLod: 12 },
  medium: { id: 'medium', dprMax: 1.75, dprMin: 1, shadow: 1, shadowSize: 1024, scenery: .85, view: 185, normalMap: true, particles: .8, weather: 320, coinLod: 22 },
  high: { id: 'high', dprMax: 2, dprMin: 1.2, shadow: 2, shadowSize: 2048, scenery: 1, view: 215, normalMap: true, particles: 1, weather: 600, coinLod: 34 },
};
export function guessQuality(): QualityId { const n = navigator as Navigator & { deviceMemory?: number }; const mobile = matchMedia('(pointer: coarse)').matches; const cores = n.hardwareConcurrency ?? 4, mem = n.deviceMemory ?? 6; if (mobile) return cores <= 4 && !/iPhone|iPad/.test(n.userAgent) || mem <= 3 ? 'low' : 'medium'; return cores >= 6 ? 'high' : 'medium'; }
