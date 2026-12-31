import { expect, it } from 'vitest';
import { Generator } from '../src/generation/generator';
import { obS, obX, obY } from '../src/gameplay/body';
import { RunSim, replay } from '../src/gameplay/sim';
import { Bot } from '../src/gameplay/bot';
/** Deux obstacles ne doivent jamais s'interpénétrer visiblement au moment où le joueur les voit (de 45 m avant jusqu'à la rencontre). */
it('aucun obstacle ne traverse un autre obstacle', { timeout: 120000 }, () => {
  const bad = new Map<string, number>(); let n = 0;
  for (let i = 0; i < 60; i++) { const g = new Generator(9000 + i * 13); g.ensure(5000); const obs = g.t.obs.slice().sort((a, b) => a.s - b.s); n += obs.length; const seen = new Set<string>();
    for (let p = 0; p < 4900; p += 6) { const w = obs.filter(o => { const d = obS(o, p) - p; return d > -4 && d < 45; });
      for (let a = 0; a < w.length; a++) for (let b = a + 1; b < w.length; b++) { const A = w[a], B = w[b]; if (Math.abs(obX(A, p) - obX(B, p)) > (A.type === 'duckling' && B.type === 'duckling' ? .5 : 1.3)) continue; const ov = (A.len + B.len) / 2 - Math.abs(obS(A, p) - obS(B, p)); if (ov < .25) continue; const ya = obY(A, p), yb = obY(B, p); if (A.y0 + ya > B.y1 + yb - .1 || B.y0 + yb > A.y1 + ya - .1) continue; const k = A.id + '/' + B.id; if (seen.has(k)) continue; seen.add(k); const t = [A.type, B.type].sort().join(' + '); bad.set(t, (bad.get(t) ?? 0) + 1); } } }
  if (bad.size) console.log(n + ' obstacles ; chevauchements', [...bad].sort((a, b) => b[1] - a[1]).slice(0, 15)); expect([...bad.values()].reduce((a, b) => a + b, 0)).toBe(0);
});
it('coût de vérification d\'un score côté serveur', { timeout: 120000 }, () => {
  for (const T of [60, 180, 420]) { const s = new RunSim({ seed: 4242 + T, up: { magnet: 3 } }); const bot = new Bot(s); while (!s.over && s.time < T) { bot.update(); s.step(); s.events.length = 0; } const t0 = performance.now(); const r = replay({ seed: 4242 + T, up: { magnet: 3 } }, s.inputs, s.tick); const ms = performance.now() - t0; console.log(`partie de ${s.time.toFixed(0)} s, ${s.dist.toFixed(0)} m, ${s.inputs.length} commandes, journal ${JSON.stringify(s.inputs).length} o : rejeu ${ms.toFixed(0)} ms`); expect(r.score).toBe(s.score); }
});
