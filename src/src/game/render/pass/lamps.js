// The lamps of the pass. There are about forty on the whole mountain, each set down by hand in SCENE.lamps (track/pass.js), so nothing here
// may count on a lamp every so many metres. What each of them throws on the road, the rock and the cars is worked out from where it stands.
import { getMap, sample } from '../../track/circuit.js';

const hex = (h) => { const n = parseInt(h.slice(1), 16), f = (v) => ((v / 255 + 0.055) / 1.055) ** 2.4; return [f(n >> 16), f((n >> 8) & 255), f(n & 255)]; };
let list = null;
/** [{ x, y, z, h (its height over the road), c: [r, g, b], k, s, side, roof, base: [x, y, z] }] in the numbers of the lap driven the usual way */
export function lamps() {
  if (list) return list; const M = getMap('pass'), o = {};
  list = M.SCENE.lamps.map((l) => {
    sample(M.main, l.s, o); const e = l.side < 0 ? o.wl : o.wr, x = l.roof ? l.side * (e - 1.1) : l.side * (e - 0.6), h = l.roof ? (l.side ? 4.5 : 5.1) : 6.9, at = (u, y) => [o.x + Math.cos(o.h) * u, o.y - Math.sin(o.cam) * u + y, o.z + Math.sin(o.h) * u], p = at(x, h);
    return { x: p[0], y: p[1], z: p[2], h, c: hex(l.color), k: l.gain, s: l.s, side: l.side, roof: !!l.roof, base: at(l.side * (e + 1.15), -0.4), top: at(l.side * (e + 1.15), h + 0.25), dir: o.h };
  });
  for (const e of M.SCENE.shine || []) { sample(M.main, e.s, o); list.push({ x: o.x + Math.cos(o.h) * e.x, y: o.y + e.y, z: o.z + Math.sin(o.h) * e.x, h: e.y, c: hex(e.color), k: e.k, s: e.s, side: 0, dim: true }); } // a lit window, a lantern, the vending machine: light, but no lamp post
  return list;
}
const L = { e: 0, c: [1, 1, 1] };
/** the light at a place: { e (1 = right under a lamp), c (its colour) }. The same object every time */
export function lightAt(x, y, z) {
  let e = 0, r = 0, g = 0, b = 0;
  for (const l of lamps()) {
    const dx = x - l.x, dz = z - l.z, dy = y - l.y; if (dx > 46 || dx < -46 || dz > 46 || dz < -46 || dy > 4 || dy < -26) continue;
    const h2 = l.h * l.h, q = h2 / (Math.max(h2, dy * dy) * (dy > 0 ? 1 + dy : 1) + dx * dx + dz * dz), k = q * q * l.k; e += k; r += l.c[0] * k; g += l.c[1] * k; b += l.c[2] * k;
  }
  if (e > 1e-4) { L.c[0] = r / e; L.c[1] = g / e; L.c[2] = b / e; } else L.c[0] = L.c[1] = L.c[2] = 0.8; L.e = Math.min(1.5, e); return L;
}
/** the eight lamps nearest to a place, for the rain that falls through them: fills out[i] = [x, y, z, strength] */
export function lampsNear(x, z, out, dim) {
  for (const p of out) p[3] = 0;
  for (const l of lamps()) { const d = (l.x - x) ** 2 + (l.z - z) ** 2; if (d > 16900) continue; let w = -1, far = d; for (let i = 0; i < out.length; i++) { if (!out[i][3]) { w = i; break; } const q = (out[i][0] - x) ** 2 + (out[i][2] - z) ** 2; if (q > far) { far = q; w = i; } } if (w >= 0) { const p = out[w]; p[0] = l.x; p[1] = l.y; p[2] = l.z; p[3] = dim * l.k; } }
  for (const p of out) if (!p[3]) { p[0] = x; p[1] = -999; p[2] = z; }
  return out;
}
