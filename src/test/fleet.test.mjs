// A van, a truck or a bus that has been hit: the windscreen stays in front of whatever is behind it (render/vehicles.js, FLEET_DENT).
import assert from 'node:assert/strict';
import { FLEET_DENT, SLOT } from '../src/game/render/vehicles.js';
import { buildRoad } from '../src/game/render/road/index.js';

const RIM = 0.012; // the pane sits in its frame: at the edge the frame may stand this much in front of it, and nothing else may
const { sin } = Math, smoothstep = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
// the shader's own words, read as JavaScript
const js = FLEET_DENT.replace('float f', 'let f'); assert.notEqual(js, FLEET_DENT);
const bend = new Function('smoothstep', 'sin', 'position', 'k', 'uEnd', 'end', 'dent', `const pos = { ...position }; ${js} return pos;`);

for (const kind of ['box', 'lounge', 'kei', 'tray', 'lorry', 'bus']) for (const dent of [0, 0.25, 0.6, 1]) {
  const G = buildRoad(kind, 'near'), P = G.body.attributes.position.array, N = G.body.attributes.normal.array, S = G.body.attributes.aS.array, I = G.body.index.array, uEnd = G.L / 2, at = (A, i) => ({ x: A[i * 3], y: A[i * 3 + 1], z: A[i * 3 + 2] });
  const where = Array.from(S, (s, i) => bend(smoothstep, sin, at(P, i), Math.round(s), uEnd, -1, dent)), glass = [], metal = [];
  for (let i = 0; i < I.length; i += 3) { const t = [I[i], I[i + 1], I[i + 2]], z = Math.max(...t.map((q) => P[q * 3 + 2])); if (z > -uEnd + 1.2 || t.some((q) => Math.abs(N[q * 3 + 2]) < 0.3)) continue; const s = Math.round(S[t[0]]); if (s === SLOT.LENS) glass.push(t); else if (s === SLOT.PAINT || s === SLOT.TRIM) metal.push(t); }
  assert.ok(glass.length > 3 && metal.length > 50, `${kind}: found ${glass.length} and ${metal.length}`);
  /** how far forward the skin made of these triangles lies at (x, y), or null beside it */
  const skin = (T, x, y) => { let best = null; for (const t of T) { const [a, b, c] = t.map((q) => where[q]), d = (b.y - c.y) * (a.x - c.x) + (c.x - b.x) * (a.y - c.y); if (Math.abs(d) < 1e-9) continue; const u = ((b.y - c.y) * (x - c.x) + (c.x - b.x) * (y - c.y)) / d, v = ((c.y - a.y) * (x - c.x) + (a.x - c.x) * (y - c.y)) / d, w = 1 - u - v; if (u < 0 || v < 0 || w < 0) continue; const z = a.z * u + b.z * v + c.z * w; if (best === null || z < best) best = z; } return best; };
  let least = 9, n = 0; const y = glass.flat().map((q) => where[q].y), lo = Math.min(...y), hi = Math.max(...y);
  for (let i = 1; i < 40; i++) for (let j = 1; j < 24; j++) { const X = -1.1 + (2.2 * i) / 40, Y = lo + ((hi - lo) * j) / 24, g = skin(glass, X, Y), m = skin(metal, X, Y); if (g === null) continue; n++; if (m === null) continue; /* the glass is set in a hole now: often there is nothing behind it but the dark inside */ least = Math.min(least, m - g); }
  console.log(kind, dent, `${n} places, glass ahead by at least`, least.toFixed(4)); assert.ok(n > 300 && least > -RIM, `${kind} struck ${dent}: the frame or what lies inside is ${(-least).toFixed(3)} m in front of its windscreen`);
}
console.log('ok: the glass of a struck van stays in front of its metal');
