// Where a slip road runs along beside the lap, off to another map: how much ground is left between the two, and where its wall is.
// The grass, the painted strip and the rail of the lap end there, so nothing of the lap lies over the slip road.
import { main, links, sample } from '../../track/circuit.js';

/** -> (i, side) => null, or { room = metres from the edge of the asphalt to the slip road's own, wall = the back edge of the top of its wall, y = its asphalt } */
const known = new WeakMap(); // the ground and the rail both ask
export function beside() {
  if (known.has(main.WR)) return known.get(main.WR);
  const n = main.n, L = new Map(), o = {}, q = {};
  for (const l of links) for (const [e, dir] of [[l.out, 1], [l.in, -1]]) {
    const p = e.path, i0 = Math.round(e.s / main.ds);
    for (let c = 0, i = i0; c < 150; c++, i += dir) {
      const k = ((i % n) + n) % n; sample(main, k * main.ds, o); let d = 1e9, j = 0; for (let t = 0; t <= p.n; t++) { const u = (p.X[t] - o.x) ** 2 + (p.Z[t] - o.z) ** 2; if (u < d) { d = u; j = t; } }
      sample(p, j * p.ds, q); const side = Math.sign((q.x - o.x) * Math.cos(o.h) + (q.z - o.z) * Math.sin(o.h)) || 1, along = Math.cos(q.h - o.h) >= 0 ? 1 : -1, inner = -side * along, w = inner < 0 ? q.wl : q.wr, x = inner * (w + 0.98);
      const room = Math.sqrt(d) - w - (side < 0 ? o.wl : o.wr); if (room > 24) break;
      L.set(k * 2 + (side > 0 ? 1 : 0), { room, y: q.y, wall: [q.x + Math.cos(q.h) * x, q.y - Math.sin(q.cam) * x + 0.98, q.z + Math.sin(q.h) * x] });
    }
  }
  const ask = (i, side) => L.get((((i % n) + n) % n) * 2 + (side > 0 ? 1 : 0)) || null;
  known.set(main.WR, ask); return ask;
}
