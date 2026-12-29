import { ss, mix, clamp } from './tools.js';

// TENRAI HX, THE MOVING WING. At rest there is no wing to see: the deck ends in a thin edge, under the edge runs a black slot from lamp to lamp, and what lies under the slot,
// the painted band over the mesh, IS the wing: the back of a long blade, hollow side up, whose front half lies hidden under the deck. It swings up out of the slot on two levers.
// Measured from photographs and from a true to scale kit: 1.31 m wide, 0.32 m deep in the middle and 0.18 at the ends, its lip bowed 0.12 m. Metres, x across, y up, z along.
const { abs, min, max, cos, sin, sqrt, asin, atan2, hypot, PI } = Math;
/** half its width: it ends beside the drums of the lamps */
export const WIDE = 0.656;
/** the edge of the deck, the slot under it, and how far the lip stands out behind the deck */
export const EDGE = 0.024, SLOT = 0.016, OUT = 0.012;
const CURL = 2.3; // how suddenly it turns up
/** how much further forward the deck ends beside the lamps than its plan says: the edge is bowed. (x, z) */
export const bow = (x, z) => (z < 2 ? 0 : 0.056 * ss(0.12, 0.64, abs(x)) * (1 - ss(0.7, 0.79, abs(x))) * ss(2.0, 2.18, z));
/** and how much lower it is there: it meets the lamp a third of the way down */
export const dip = (x, z) => { if (z < 1.9) return 0; const d = abs(x) - 0.645; return 0.034 * Math.exp(-((d / (d < 0 ? 0.13 : 0.05)) ** 2)) * ss(1.9, 2.2, z); };
/** its lower edge, seen from behind: the top of the mouth */
export const lowAt = (x) => 0.664 - 0.022 * (x / WIDE) ** 2;
/** the head of the post, from behind: a dome that spreads where the wing lies on it, its flanks swept back on to the wing. [y, half width, z in the middle, how far back its edge stands] */
export const HEAD = [[0.7215, 0.001, 2.294, 0], [0.7195, 0.032, 2.299, 0], [0.712, 0.058, 2.302, 0.005], [0.699, 0.081, 2.3045, 0.018], [0.682, 0.101, 2.307, 0.037], [0.663, 0.1165, 2.309, 0.072], [0.654, 0.104, 2.31, 0.058], [0.644, 0.093, 2.311, 0.04], [0.631, 0.0855, 2.312, 0.022]];

/** the wing over a deck whose edge is brink(x) = [z, y]. All of it at rest, in the car's own metres. t 0 = its front edge, 1 = its lip */
export function wingOn(brink) {
  const memo = new Map(), cut = (x) => { let c = memo.get(x); if (!c) { const [z, y] = brink(abs(x)), y0 = lowAt(x); memo.set(x, (c = { zt: z + OUT, y0, h: y - EDGE - SLOT - y0, z0: mix(1.972, 1.99, ss(0.3, WIDE, abs(x))), bend: mix(0.112, 0.1, ss(0.3, WIDE, abs(x))) })); } return c; };
  /** its underside: flat, then a bend that ends steep */
  const under = (x, t) => { const c = cut(x), z = mix(c.z0, c.zt, t), w = max(0, 1 - (c.zt - z) / c.bend); return [x, c.y0 + c.h * w ** CURL, z]; };
  /** the hollow side over it, square across from the underside: a round front, a thin lip, and a small flange that stands up at each end */
  const over = (x, t) => { const c = cut(x), q = under(x, t), w = max(0, 1 - (c.zt - q[2]) / c.bend), s = (CURL * c.h * w ** (CURL - 1)) / c.bend, l = sqrt(1 + s * s), d = mix(0.013, 0.006, ss(0.4, 1, t)) * sqrt(min(1, t / 0.03 + 0.1)); return [x, q[1] + d / l, q[2] - (d * s) / l]; };
  return { cut, under, over };
}

// HOW IT MOVES. One drive: k = 0 at rest, 1 = all the way up. Its front edge hangs on two levers that turn about a rod across the car, back and over; the wing itself turns the other way, lip up.
// JOINT = where lever and wing meet, ROD = the rod: [y, z]
export const JOINT = [0.646, 1.944], ROD = [0.481, 1.961], TURN = 0.51, SWING = 0.78;
const ARM = hypot(JOINT[0] - ROD[0], JOINT[1] - ROD[1]), REST = atan2(JOINT[1] - ROD[1], JOINT[0] - ROD[0]);
/** where the joint stands at k, how far the wing has turned and how far the levers have */
export const way = (k) => { const b = SWING * k, a = TURN * k * (0.64 + 0.36 * k); return { y: ROD[0] + ARM * cos(REST + b), z: ROD[1] + ARM * sin(REST + b), wing: -a, lever: b }; };
/** a point of the wing at rest, [x, y, z], where it is at k */
export const carried = (q, k) => { const w = way(k), c = cos(w.wing), s = sin(w.wing), y = q[1] - JOINT[0], z = q[2] - JOINT[1]; return [q[0], w.y + y * c - z * s, w.z + y * s + z * c]; };

/** draws it. What moves goes into aero (and into stay: the levers, which turn on their own), in metres from the joint; the rod stays in the body */
export function mainWing({ m, aero, stay, hi, mid, lin, PAINT, TRIM, RUBBER, METAL }, { cut, under, over }) {
  const n = (a, b, c = b) => (hi ? a : mid ? b : c), O = ([x, y, z]) => [x, y - JOINT[0], z - JOINT[1]], W = mid ? WIDE : WIDE - 0.012; // far away the hollow of the lamp has fewer corners and comes nearer
  const across = hi ? [0, 0.08, 0.18, 0.3, 0.42, 0.54, 0.66, 0.77, 0.86, 0.93, 0.98, 1] : mid ? [0, 0.25, 0.5, 0.72, 0.88, 1] : [0, 0.4, 0.75, 1], xs = [...across.slice(1).reverse().map((v) => -v * W), ...across.map((v) => v * W)], sx = xs.slice().reverse();
  // points along it: a round front, one long flat, and close together through the bend. s 0..1 = the flat, 1..2 = the bend, wherever that starts at this x
  const S = n([0, 0.02, 0.06, 0.2, 0.6, 1, 1.15, 1.3, 1.45, 1.6, 1.75, 1.9, 2], [0, 0.06, 1, 1.35, 1.7, 2], [0, 1, 1.5, 2]), at = (x, s) => { const c = cut(x), b = 1 - c.bend / (c.zt - c.z0); return s < 1 ? s * b : b + (s - 1) * (1 - b); };
  aero.surf((x, s) => O(under(x, at(x, s))), xs, S, PAINT); const F = S.filter((s) => s <= 1), up = (x, s) => O(over(x, at(x, s))); aero.surf(up, sx, F, RUBBER); aero.surf(up, sx, S.filter((s) => s >= 1), PAINT); // the half that never comes out from under the deck is black: through the slot there is only dark
  for (const s of [0, 2]) aero.surf((x, k) => { const t = at(x, s), a = under(x, t), b = over(x, t); return O(a.map((v, i) => mix(v, b[i], k))); }, s ? xs : sx, [0, 1], PAINT); // its front edge, and the thin edge of the lip
  for (const e of [-1, 1]) aero.surf((s, k) => { const x = e * W, t = at(x, s), a = under(x, t), b = over(x, t); return O(a.map((v, i) => mix(v, b[i], k))); }, e > 0 ? S : S.slice().reverse(), [0, 1], PAINT);
  if (mid) { // the half round bed the head of the post lies in: a fine line in the paint, seen when the wing is up
    const find = (x, y) => { let a = 0, b = 1; for (let i = 0; i < 18; i++) { const q = (a + b) / 2; if (under(x, q)[1] < y) a = q; else b = q; } return under(x, (a + b) / 2); }, bed = (a, r) => { const x = r * 1.03 * cos(a), p = find(x, max(lowAt(x) + 5e-4, 0.655 + r * 0.64 * sin(a))); return O([x, p[1] - 0.0007, p[2] + 0.0009]); };
    aero.surf((a, r) => bed(a, r), lin(PI - 0.24, 0.24, n(23, 9)), [0.1185, 0.1215], RUBBER); }
  if (!hi) return;
  // what carries it, all of it under the deck: two arms in its own paint, two bare levers, one rod, and a black bracket in the middle
  aero.mirrorX(() => { const f = (k, a) => { const z = mix(2.02, JOINT[1] - 0.008, k), y = mix(lowAt(0.41) - 0.004, JOINT[0], k), h = mix(0.012, 0.016, k), w = mix(0.045, 0.026, k); return O([0.41 + w * cos(a), y + h * sin(a), z]); }; aero.surf(f, [0, 0.5, 1], lin(PI * 2, 0, 9), PAINT); });
  aero.surf((x, k) => O([mix(0.012, 0.055, k) * x, mix(JOINT[0] + 0.008, 0.666, k), mix(JOINT[1] + 0.012, 2.03, k)]), [-1, 1], [0, 1], TRIM);
  stay.mirrorX(() => stay.surf((k, a) => { const w = mix(0.011, 0.02, k), r = mix(0.011, 0.015, k); return O([0.41 + w * cos(a), mix(JOINT[0], ROD[0], k) + 0.003 * sin(a), mix(JOINT[1], ROD[1], k) + r * sin(a)]); }, [0, 0.33, 0.67, 1], lin(0, PI * 2, 9), METAL + 0.3));
  m.cyl(0, ROD[0], ROD[1], 0.012, 0.012, 0.9, METAL, 'x', 10);
}
