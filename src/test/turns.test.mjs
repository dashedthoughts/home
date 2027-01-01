// A bend you have to slow for is said in time, and the great square, which has no wall to read it from, says it in the street as well.
import assert from 'node:assert/strict';
const ink = () => new Proxy({ measureText: (s) => ({ width: s.length * 50 }), createLinearGradient: () => ({ addColorStop() {} }), createRadialGradient: () => ({ addColorStop() {} }) }, { get: (o, k) => (k in o ? o[k] : () => {}), set: (o, k, v) => ((o[k] = v), true) });
globalThis.document = { createElement: () => ({ getContext: ink, width: 0, height: 0 }) }; globalThis.window = globalThis;
const G = '../src/game/', C = await import(G + 'track/circuit.js'), { createSim } = await import(G + 'sim.js'), { CARS } = await import(G + 'config.js'), fs = await import('node:fs');
C.useMap('tokyo'); const sq = C.map.at.scramble, c = C.corners.find((q) => q.mid > sq.s0 && q.mid < sq.s1); assert.ok(c, 'the square is a corner');
for (const car of ['wedge', 'tenrai', 'bike', 'vektor'].filter((k) => CARS[k])) for (const V of [30, 50, 70]) { // metres a second
  const sim = createSim({ mode: 'play', seed: 1, onEvent() {}, config: { mode: 'trial', map: 'tokyo', car } }), S = sim.S; S.count = 0; let first = null;
  for (let s = sq.s0 - 330; s < c.s && first === null; s += 2) { S.d = s; S.x = 0; S.B.V = V; sim.step(1 / 240); S.B.V = V; if (S.corner?.dir === c.dir && Math.abs(S.corner.dist - (c.s - s)) < 6) first = S.corner.dist; }
  assert.ok(first / V >= 2.9, `${car} at ${V} m/s is told ${(first / V).toFixed(1)} s before the square`);
}
const fork = C.branches.find((b) => b.id === 'cat'); assert.ok(fork.s0 > c.s, 'Cat Street leaves behind the bend, so the bend is said first');
const jsx = fs.readFileSync(new URL('../src/game/Shell.jsx', import.meta.url), 'utf8'); assert.ok(/c\.level > 1 && c\.dist < f\.dist/.test(jsx), 'a side road behind a bend does not push the bend out of the sign');
const { structBatch, signBatch } = await import(G + 'render/batch.js'), { buildTrack } = await import(G + 'render/track3d.js');
const P = [], GB = signBatch(), uv = new Proxy({}, { get: (_, k) => (k === 'chevL' ? [0.11, 0.12, 0.13, 0.14] : [0.5, 0.5, 0.6, 0.6]) });
for (const _ of buildTrack(structBatch(), GB, { uv, tex: null }, () => {}));
for (const b of GB.cells.values()) { const g = b.geometry().attributes; for (let i = 0; i < g.uv.count; i += 4) if (Math.abs(g.uv.getX(i) - 0.11) < 1e-6) P.push([g.position.getX(i), 0, g.position.getZ(i), g.aG.getX(i)]); }
const mid = C.sample(C.main, c.mid, {}), near = P.filter((p) => Math.hypot(p[0] - mid.x, p[2] - mid.z) < 75);
assert.ok(near.length >= 8, `${near.length} arrows round the square`); assert.ok(near.every((p) => p[3] < 0), 'they burn on when the town goes dark');
console.log(`turns: ok, ${near.length} arrows round the square`); process.exit(0);
