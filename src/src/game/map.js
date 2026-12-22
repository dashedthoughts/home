// The loop as a drawing: one outline for the minimap, the garage and the results. North is up.
import { main, paths, branches, sample, DISTRICTS } from './track/circuit.js';

const R = (v) => Math.round(v), step = 6;
const line = (p) => { let d = ''; for (let i = 0; i <= p.n; i += step) d += `${i ? 'L' : 'M'}${R(p.X[i])} ${R(p.Z[i])}`; if (!p.closed) d += `L${R(p.X[p.n])} ${R(p.Z[p.n])}`; return d + (p.closed ? 'Z' : ''); };
export const LOOP = line(main);
export const CUTS = branches.map((b) => ({ id: b.id, name: b.name, d: line(b.path) }));
const xs = Array.from(main.X), zs = Array.from(main.Z), pad = 110;
const x0 = Math.min(...xs) - pad, z0 = Math.min(...zs) - pad, w = Math.max(...xs) + pad - x0, h = Math.max(...zs) + pad - z0;
export const VIEW = `${R(x0)} ${R(z0)} ${R(w)} ${R(h)}`, ASPECT = w / h;
/** the same loop cut into districts, with somewhere to write each name */
export const PARTS = (() => {
  const out = []; let cur = null;
  for (let i = 0; i <= main.n; i += step) { const d = main.D[i]; if (!cur || cur.id !== d) { if (cur) cur.d += `L${R(main.X[i])} ${R(main.Z[i])}`; cur = { id: d, ...DISTRICTS[d], d: `M${R(main.X[i])} ${R(main.Z[i])}`, i0: i }; out.push(cur); } else cur.d += `L${R(main.X[i])} ${R(main.Z[i])}`; cur.i1 = i; }
  for (const p of out) { const m = R((p.i0 + p.i1) / 2); p.x = main.X[m]; p.z = main.Z[m]; p.h = main.H[m]; }
  return out;
})();
const o = {};
export const spot = (pi, s, x = 0) => { sample(paths[pi], s, o); return [o.x + Math.cos(o.h) * x, o.z + Math.sin(o.h) * x, o.h]; };
