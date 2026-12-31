/** Générateur pseudo-aléatoire déterministe (mulberry32) : même seed = même parcours. */
export class Rng {
  s: number;
  constructor(seed: number) { this.s = seed >>> 0; }
  next() { let t = (this.s = (this.s + 0x6d2b79f5) >>> 0); t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }
  range(a: number, b: number) { return a + (b - a) * this.next(); }
  int(a: number, b: number) { return a + Math.floor(this.next() * (b - a + 1)); }
  chance(p: number) { return this.next() < p; }
  pick<T>(a: readonly T[]): T { return a[Math.floor(this.next() * a.length)]; }
  weighted<T extends string>(w: Partial<Record<T, number>>): T { const e = Object.entries(w) as [T, number][]; let t = 0; for (const x of e) t += x[1]; let r = this.next() * t; for (const x of e) { r -= x[1]; if (r <= 0) return x[0]; } return e[e.length - 1][0]; }
}
export const hashSeed = (str: string) => { let h = 2166136261; for (let i = 0; i < str.length; i++) h = Math.imul(h ^ str.charCodeAt(i), 16777619); return h >>> 0; };
