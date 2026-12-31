// The red town: brushed red steel, no two silhouettes alike, and light only in short broken strokes, never along an edge.
//   const r = red({ part, M, low });  part: its lists from plan.js · r.group · r.slide(0..1, which = 0 | 1)  the great block that comes across one half of the road · r.update(dt) · r.dispose()
// Every block keeps to the ground the plan gives it; what stands on that ground is its own. Reads: stuff.js.
import * as THREE from 'three';
import { sample } from '../../track/build.js';
import { bodies, solidStuff, Solid, lineMesh, glow, rnd, free, KIND } from './stuff.js';

const mix = (a, b, t) => a + (b - a) * t, RED = '#ff4a30', CREAM = '#fff0e8';

/** one block on x0..x1, z0..z1. faces: the upright sides that may carry a stroke of light */
function build(S, faces, i, x0, x1, z0, z1, y0, y1, low) {
  const r = (k) => rnd(i * 31 + k), H = y1 - y0, W = x1 - x0, D = z1 - z0, long = W > D, o = { kind: KIND.red, foot: y0 }; let n = 0;
  const box = (a, b, c, d, lo, hi, e = {}) => { const top = Array.isArray(hi) ? Math.min(...hi) : hi; S.prism({ poly: [[a, d], [b, d], [b, c], [a, c]], y0: lo, y1: hi, ...o, seed: r(60 + n++), ...e }); if (hi !== lo && top - lo > 9) for (const [p, q] of [[[a, d], [b, d]], [[b, d], [b, c]], [[b, c], [a, c]], [[a, c], [a, d]]]) if (Math.hypot(q[0] - p[0], q[1] - p[1]) > 9) faces.push([p, q, lo, top, i]); };
  /** a piece along the long side, from u0 to u1 (0..1), over the whole depth but for `in_` metres on each side */
  const bar = (u0, u1, lo, hi, in_ = 0, e) => (long ? box(mix(x0, x1, u0), mix(x0, x1, u1), z0 + in_, z1 - in_, lo, hi, e) : box(x0 + in_, x1 - in_, mix(z0, z1, u0), mix(z0, z1, u1), lo, hi, e));
  const way = r(1) < 0.5, kind = Math.floor(r(2) * 6.999), slope = (hi, lo_) => (long === (r(3) < 0.7) ? (way ? [hi, lo_, lo_, hi] : [lo_, hi, hi, lo_]) : way ? [hi, hi, lo_, lo_] : [lo_, lo_, hi, hi]);
  if (kind === 0) box(x0, x1, z0, z1, y0, slope(y1 * (1.02 + 0.1 * r(4)), mix(y0, y1, 0.45 + 0.35 * r(5))));                                                                                  // cut off slantwise
  else if (kind === 1) { const c = 0.3 + 0.4 * r(4), g = 2.2 / Math.max(W, D) + 0.03, f = 0.12 + 0.3 * r(5); bar(0, 1, y0, mix(y0, y1, f), 1.5); bar(0, c - g, y0, y1); bar(c + g, 1, y0, mix(y0, y1, 0.55 + 0.35 * r(6))); }      // split from top to bottom
  else if (kind === 2) { let a = x0, b = x1, c = z0, d = z1, y = y0; for (let k = 0; k < 4; k++) { const to = k === 3 ? y1 * 1.04 : mix(y, y1, 0.34 + 0.24 * r(5 + k)); box(a, b, c, d, y, to); y = to; const s = 0.16 + 0.16 * r(9 + k); if (way) a += (b - a) * s; else b -= (b - a) * s; if (r(13) < 0.5) c += (d - c) * s; else d -= (d - c) * s; } } // steps, back towards one corner
  else if (kind === 3) { const f = 0.34 + 0.3 * r(4), m = 3 + Math.floor(3 * r(5)); bar(0, 1, y0, mix(y0, y1, f)); for (let k = 0; k < m; k++) bar((k + 0.12) / m, (k + 0.62) / m, mix(y0, y1, f), mix(y0, y1, 0.62 + 0.44 * r(6 + k)), 2 + 3 * r(11)); }                       // a comb
  else if (kind === 4) { const a = 0.24 + 0.1 * r(4), b = 0.74 - 0.08 * r(5), h = 0.62 + 0.2 * r(6); bar(0, a, y0, y1); bar(b, 1, y0, mix(y0, y1, h + 0.1)); bar(a, b, mix(y0, y1, h - 0.14), mix(y0, y1, h), 2.5, { base: true }); bar(a, b, y0, mix(y0, y1, 0.16)); } // two towers and a beam
  else if (kind === 5) { const t = 0.55 + 0.25 * r(4), q = (w) => { const cx = mix(x0, x1, 0.3 + 0.4 * r(5)), cz = mix(z0, z1, 0.3 + 0.4 * r(6)); return [[x0, z1], [x1, z1], [x1, z0], [x0, z0]].map(([x, z]) => [mix(cx, x, w), mix(cz, z, w)]); }; S.prism({ poly: q(1), up: q(t), y0, y1: y1 * 1.05, ...o, seed: r(7) }); faces.push([q(1)[0], q(1)[1], y0, y0 + 9.5, i]); } // leans in
  else { box(x0, x1, z0, z1, y0, y1 * 0.94); bar(0.1, 0.2 + 0.1 * r(4), y1 * 0.94, y1 * 1.24, 1 + D * 0.1); bar(0.55, 0.62, y1 * 0.94, y1 * (1 + 0.12 * r(5)), 3); }                                        // flat, with blades on the roof
  // upright ribs standing out of one long side, and a dark mouth at its foot: without them a wall of forty metres has no size
  if (kind === 5 || low) return; const m = 2 + Math.floor(4 * r(20)), hi = mix(y0, y1, 0.3 + 0.24 * r(21)), u0 = r(22) * 0.5, s = r(23) < 0.5; for (let k = 0; k < m; k++) { const u = u0 + (k * 2.6) / Math.max(W, D); if (u > 0.95) continue; const w = 1.1 / Math.max(W, D); if (long) box(mix(x0, x1, u), mix(x0, x1, u + w), s ? z1 : z0 - 0.9, s ? z1 + 0.9 : z0, y0, hi); else box(s ? x1 : x0 - 0.9, s ? x1 + 0.9 : x0, mix(z0, z1, u), mix(z0, z1, u + w), y0, hi); }
}

export function red({ part, M, low = false }) {
  const group = new THREE.Group(), faces = [], L = [], town = part.solids.filter((q) => q.kind === 'block'), y = Math.min(...town.map((q) => q.y0)); group.name = 'red';
  const S = bodies(part, (q, i, S) => { if (q.kind === 'slider') return true; if (q.kind !== 'block' || q.poly.length !== 4 || q.y0 > y + 4) return false; const xs = q.poly.map((v) => v[0]), zs = q.poly.map((v) => v[1]); build(S, faces, i, Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs), q.y0, q.y1, low); return true; });
  // behind the town, where its floor ends: great dark shapes, only for the haze
  const far = []; for (let s = 0; s < M.main.L; s += 30) { const v = sample(M.main, s, {}); far.push([v.x, v.z]); } // none of them within 300 m of any road: the bridge and the lake keep their empty sky
  for (let i = 0; i < 40; i++) { const w = 60 + 90 * rnd(i + 900), x = i < 28 ? -2130 - 190 * rnd(i + 910) : -2060 + (i - 28) * 60, z = i < 28 ? -820 + i * 34 : -900 - 130 * rnd(i + 920); if (far.some((v) => Math.hypot(v[0] - x, v[1] - z) < 300 + w / 2)) continue; S.prism({ poly: [[x - w / 2, z + 30], [x + w / 2, z + 30], [x + w / 2, z - 30], [x - w / 2, z - 30]], y0: -60, y1: rnd(i + 930) < 0.5 ? [1, 0.7, 0.7, 1].map((k) => k * (150 + 150 * rnd(i + 940))) : 130 + 170 * rnd(i + 940), kind: KIND.red, seed: rnd(i + 950) }); }
  const steel = solidStuff({ lit: '#ff3a1e', haze: 0.9, mist: [0.23, 42, 200] }), town_ = new THREE.Mesh(S.geometry(), steel); town_.name = 'dark'; group.add(town_);
  const G = glow({ x: -1600, z: -400, r: [900, 760], y: -60, high: 620, colour: '#ff2a12', k: 0.2 }); G.name = 'glow'; group.add(G);
  // the strokes: a few on a side, upright or across, one in ten nearly white; what the plan wrote for its plain boxes is left out, these lie on the shapes
  for (const l of part.lines) if (l[2] < 0.2) L.push(l);
  faces.forEach(([a, b, lo, hi, id], i) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = -(b[1] - a[1]) / l, nz = (b[0] - a[0]) / l, r = (k) => rnd(i * 17 + k + id), m = l < 14 ? (r(0) < 0.35 ? 1 : 0) : Math.floor(r(0) * (low ? 1.7 : 2.7)); for (let k = 0; k < m; k++) { const up = r(1 + k * 5) < 0.62, len = Math.min(5 + 26 * r(2 + k * 5) ** 1.5, (up ? hi - lo : l) - 5); if (len < 3) continue; const u = 2 + r(3 + k * 5) * (l - 4 - (up ? 0 : len)), h = mix(lo + 3, hi - (up ? len : 0) - 2, r(4 + k * 5) ** 1.5), at = (p, q) => [mix(a[0], b[0], p / l) + nx * 0.14, q, mix(a[1], b[1], p / l) + nz * 0.14]; L.push([at(u, h), up ? at(u, h + len) : at(u + len, h), 0.35, r(5 + k * 5) < 0.1 ? CREAM : RED, 1.25]); } });
  const light = lineMesh(L, { haze: 0.55, far: [750, 1150] }); group.add(light);
  // the two great blocks that slide: on their own, so that they can move
  const slide = part.solids.filter((q) => q.kind === 'slider').map((q, i) => { const g = new THREE.Group(), s = new Solid(), P = q.poly, c = P.reduce((v, p) => [v[0] + p[0] / P.length, v[1] + p[1] / P.length], [0, 0]); s.prism({ poly: P, y0: q.y0, y1: q.y1, kind: KIND.red, seed: 0.3 + 0.4 * i }); g.add(new THREE.Mesh(s.geometry(), steel.clone())); Object.assign(g.children[0].material.uniforms, steel.uniforms); g.children[0].name = 'dark'; const near = part.lines.filter((l) => l[2] >= 0.2 && [l[0], l[1]].every((v) => Math.hypot(v[0] - c[0], v[2] - c[1]) < 24) && l[4] > 1.6); g.add(lineMesh(near, { haze: 0.5 })); group.add(g);
    let best = 1e9, o = {}, at = {}; for (let v = 0; v < M.main.L; v += 4) { sample(M.main, v, o); const d = (o.x - c[0]) ** 2 + (o.z - c[1]) ** 2; if (d < best) { best = d; at = { ...o }; } } const dx = at.x - c[0], dz = at.z - c[1], k = Math.cos(at.h) * dx + Math.sin(at.h) * dz, way = Math.sign(k); return { g, x: Math.cos(at.h) * way * (at.wr + 1.1), z: Math.sin(at.h) * way * (at.wr + 1.1) }; });
  return { group, slide(k, which = 0) { const q = slide[which]; if (q) q.g.position.set(q.x * k, 0, q.z * k); }, update() {}, dispose() { free(group); } };
}
