import { describe, expect, it } from 'vitest';
import { Generator } from '../src/generation/generator';
import { findPath } from '../src/generation/validator';
import { Body } from '../src/gameplay/body';
/** Seeds réparties sur plusieurs processus via SHARD/SHARDS ; COUNT = nombre de parcours vérifiés par processus. */
const SHARD = +(process.env.SHARD ?? 0), COUNT = +(process.env.COUNT ?? 60), LEN = +(process.env.LEN ?? 2600);
describe('génération', () => {
  it('est reproductible pour une même seed', () => { const a = new Generator(42), b = new Generator(42); a.ensure(3000); b.ensure(3000); expect(JSON.stringify(a.t)).toBe(JSON.stringify(b.t)); const c = new Generator(43); c.ensure(3000); expect(JSON.stringify(a.t)).not.toBe(JSON.stringify(c.t)); });
  it(`${COUNT} parcours de ${LEN} m sont franchissables sans aucun choc`, { timeout: 280000 }, () => {
    const fails: string[] = []; let nodes = 0, obs = 0;
    for (let i = 0; i < COUNT; i++) { const seed = 1000 + SHARD * 100000 + i * 7; const g = new Generator(seed); g.ensure(LEN + 200); const r = findPath(g.t.obs, new Body(), LEN); nodes += r.nodes; obs += g.t.obs.length; if (!r.ok) fails.push(`seed ${seed} bloqué vers ${r.reached.toFixed(0)} m (${r.nodes} nœuds)`); }
    console.log(`${COUNT} parcours, ${(COUNT * LEN / 1000).toFixed(0)} km, ${obs} obstacles, ${nodes} nœuds, échecs ${fails.length}`); if (fails.length) console.log(fails.slice(0, 12).join('\n')); expect(fails).toEqual([]);
  });
});
