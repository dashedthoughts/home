// LAMPS: one small way to build a real lamp, for every car. A lamp is mostly DARK: a hole in the body with walls, a black housing with depth,
// one or two projector barrels with a glassy glint, a clear cover that follows the body and takes the street's reflection, and ONE hair thin line of light.
// Only triangles, in the slots and the two meshes a car already has (m = body, g = glass): no new material, light, texture or draw call.
//   frame(c, w)                 a place and a way to face: c = centre, w = the way out of the lamp
//   lathe(M, F, rows, slot, o)  a profile [[radius, depth along w], ...] turned round the frame; o.shape makes it an oval or a rounded box, o.a0 / o.a1 an arc
//   barrel(M, F, r, c, o)       a projector: thin bright bezel, dark tube, black glass lens with a coloured edge, a small very bright core
//   line(M, at, c, o)           the thin line of light on any curve: tapering, brightest at t = 0, and standing on a dark blade if it has a foot
//   recess(S, tris, o)          for a body drawn with skin.js: shut line, walls, floor and cover glass of a hole cut to any outline
//   well(M, G, F, c, o)         the same for a flat or tilted face: a hole of any outline with walls, a floor and a cover, laid in a frame
import { clamp, ss, mix } from './tools.js';
const { cos, sin, PI, hypot, abs, floor, min } = Math;
const unit = (v) => { const l = hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const lin = (a, b, n) => Array.from({ length: n }, (_, i) => a + ((b - a) * i) / (n - 1)), pick = (l, k, j) => { const i = clamp(floor(k), 0, l.length - 2); return mix(l[i][j], l[i + 1][j], clamp(k - i, 0, 1)); };

/** where a lamp sits and which way it looks. w = out of the lamp (need not be a unit), up = roughly up */
export function frame(c, w, up = [0, 1, 0]) { w = unit(w); const u = unit(cross(up, w)), v = cross(w, u); return { c, u, v, w }; }
/** a point in a frame: x across, y up, d out (below nothing = into the lamp) */
export const place = (F, x, y, d = 0) => [F.c[0] + F.u[0] * x + F.v[0] * y + F.w[0] * d, F.c[1] + F.u[1] * x + F.v[1] * y + F.w[1] * d, F.c[2] + F.u[2] * x + F.v[2] * y + F.w[2] * d];
/** outlines for lathe and well, each a(angle) -> [x, y] with a radius of 1: an oval sx by sy, squarer as n goes up (2 = an ellipse, 6 = a rounded box) */
export const oval = (sx = 1, sy = 1, n = 2) => (a) => { const c = cos(a), s = sin(a), e = (abs(c) ** n + abs(s) ** n) ** (-1 / n); return [c * e * sx, s * e * sy]; };

/** a profile turned round the frame. rows = [[radius, depth], ...] from outside to inside; crisp = every stretch of it is a face of its own, with an edge between */
export function lathe(M, F, rows, slot, { n = 24, a0 = 0, a1 = PI * 2, shape = null, crisp = false } = {}) {
  const A = lin(a0, a1, n + 1), f = (R) => (a, k) => { const r = pick(R, k, 0), q = shape ? shape(a) : [cos(a), sin(a)]; return place(F, q[0] * r, q[1] * r, pick(R, k, 1)); };
  if (crisp) for (let i = 0; i < rows.length - 1; i++) M.surf(f([rows[i], rows[i + 1]]), A, [0, 1], slot); else M.surf(f(rows), A, rows.map((_, i) => i), slot);
  return M;
}

/** a projector barrel of radius r looking along F.w. c = the car's slots. Seen by day it is a black eye with a glint; by night only its core burns.
 *  o.core = slot of the light (HEAD), o.tint = slot of the coloured edge of the lens (BLUE; null = none), o.fine = all its rings */
export function barrel(M, F, r, c, { core = c.HEAD, tint = c.BLUE, fine = true, n = fine ? 20 : 10, eye = 0.24 } = {}) {
  lathe(M, F, [[r * 1.2, -r * 0.5], [r * 1.2, -0.001], [r * 1.14, 0.003], [r * 1.05, 0.003], [r, -0.003]], c.METAL + 0.12, { n }); // the bezel: a thin ring of dull bright metal
  lathe(M, F, [[r, -0.003], [r * 0.95, -r * 0.62]], c.RUBBER, { n });                                                              // the tube, in the dark
  if (fine && tint != null) lathe(M, F, [[r * 0.95, -r * 0.62], [r * 0.86, -r * 0.5]], tint, { n });                                // the coloured edge of the lens
  lathe(M, F, [[r * (fine && tint != null ? 0.86 : 0.95), -r * (fine && tint != null ? 0.5 : 0.62)], [r * 0.66, -r * 0.34], [r * 0.42, -r * 0.25], [r * eye, -r * 0.21]], c.LENS, { n }); // the lens: a dome of black glass
  lathe(M, F, [[r * eye, -r * 0.21], [r * eye * 0.5, -r * 0.2], [0.0004, -r * 0.2]], core, { n: fine ? 12 : 8 });                  // the core: small and very bright
  return M;
}

/** the thin line of light. at(t, s) = the point at t (0..1) along it and s metres to the side, on whatever it lies on.
 *  o.w = width at its bright end (0.012), o.tip = what is left of the width at the far end, o.fade = how much dimmer the far end is (0 .. 0.3),
 *  o.foot(t) = the point under it: then it is the lit top of a dark blade (slot o.blade) standing in the housing, not a strip in the air */
export function line(M, at, c, { w = 0.012, tip = 0.28, fade = 0.2, n = 24, slot = c.DRL, foot = null, blade = c.TRIM, round = 0.05 } = {}) {
  const T = lin(0, 1, n + 1), W = (t) => 0.5 * w * mix(1, tip, t) * min(1, ss(-0.02, round, t) * 1.02) * ss(1.02, 1 - round, t), st = M.c;
  M.surf((t, k) => at(t, k * W(t)), T, [-1, 0, 1], slot);
  for (let i = 0; i <= n; i++) for (let j = 0; j < 3; j++) M.s[st + i * 3 + j] = slot + clamp(fade * ss(0.1, 1, T[i]), 0, 0.31); // a slot and a fraction is a shade of it (the car shader)
  if (foot) for (const e of [-1, 1]) M.surf((t, k) => { const a = at(t, e * W(t)), b = foot(t), s = at(t, e * (W(t) + 0.004)); return [mix(a[0], b[0] + s[0] - a[0], k), mix(a[1], b[1] + s[1] - a[1], k), mix(a[2], b[2] + s[2] - a[2], k)]; }, T, [0, 1], blade);
  return M;
}

/** a hole in a body made with skin.js. tris = the triangles inside the lamp's outline (already parted from the body), edge(q, a, b) = distance to that outline (below nothing inside),
 *  into(q) = [x, y, z], how far and which way the floor lies under the skin at q (one direction for the whole lamp keeps the walls straight), own = the skin's normals,
 *  rim = width of the shut line. Gives { rim, wall, floor, glass }: lay the first three in the body (RUBBER, TRIM, RUBBER) and the glass in the glass mesh (LENS) */
export function* recess(S, tris, { edge, into, own = null, rim = 0.004, cover = 0.0006 }) {
  const k = rim ? S.part(tris, (q, a, b) => edge(q, a, b) + rim) : { in: tris, out: [], seam: [] }, f = (a, b) => { const q = S.f(a, b), v = into(q); return [q[0] + v[0], q[1] + v[1], q[2] + v[2]]; };
  return { rim: rim ? yield* S.take(k.out, { own, sink: 0.0015 }) : null, wall: S.fold(k.seam, (q) => into(q)), floor: yield* S.take(k.in, { f }), glass: yield* S.take(k.in, { own, sink: cover }) };
}

/** a hole on a face that is flat or nearly so (a nose, a tail panel): a lip, walls going in, a floor, and a cover of glass over it.
 *  o.shape = its outline (oval(...)), o.r = its size, o.depth, o.lip = width of the dark lip round it, o.bow = how far the glass stands out in the middle */
export function well(M, G, F, c, { shape = null, r = 0.1, depth = 0.04, lip = 0.005, bow = 0.003, n = 28, floor: fl = c.RUBBER, wall = c.TRIM } = {}) {
  lathe(M, F, [[r + lip, 0.001], [r, -0.002]], c.RUBBER, { n, shape }); lathe(M, F, [[r, -0.002], [r - depth * 0.12, -depth]], wall, { n, shape }); lathe(M, F, [[r - depth * 0.12, -depth], [0.0005, -depth]], fl, { n, shape });
  if (G) lathe(G, F, [[r, -0.002], [r * 0.6, -0.002 + bow * 0.7], [0.0005, -0.002 + bow]], c.LENS, { n, shape });
  return M;
}
