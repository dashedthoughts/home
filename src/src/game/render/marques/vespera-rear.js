// VESPERA 12, the engine's cover between the two sails: a low, broad hump in the body's colour that fills the space behind the back window, narrows to a straight
// edge at the back with a dark slit in it, and leaves black slats only behind it and in the two corners beside it.
import { ss, mix, clamp } from './tools.js';

const ZA = 0.815, ZC = 1.13, ZB = 1.52, WB = 0.345; // its front, where it starts to narrow, its back edge, and half of that edge
export function lidOf(c, { over, inner }) {
  const { m, hi, mid, lin } = c, { PAINT, RUBBER } = c;
  const W = (z) => (z <= ZC ? inner(z) - 0.03 : mix(inner(ZC) - 0.03, WB, (z - ZC) / (ZB - ZC))), foot = (x, z) => over(clamp(x, -0.5, 0.5), z) + 0.004;
  const Y = (x, z) => { const f = ss(0.27, 0.53, Math.abs(x)), y = mix(0.876, 0.858, ss(ZA, ZB, z)) - 0.006 * (x / 0.4) ** 2; return mix(y, foot(x, z) + 0.034, f); }; // flat in the middle, falling to the foot of the sails
  const R = 0.012, zz = [ZA, 0.9, 1.02, ZC, ...lin(1.2, ZB, hi ? 7 : 3)], uu = hi ? [-1, -0.92, -0.84, -0.76, -0.68, -0.6, -0.5, -0.25, 0, 0.25, 0.5, 0.6, 0.68, 0.76, 0.84, 0.92, 1] : mid ? [-1, -0.8, -0.6, 0, 0.6, 0.8, 1] : [-1, -0.6, 0.6, 1];
  const inX = (z) => W(z) - R, inZ = (z) => Math.min(z, ZB - R);
  m.surf((z, u) => { const x = u * inX(z), Z = inZ(z); return [x, Y(x, Z), Z]; }, zz, uu, PAINT);
  // its edge: rolled over, then down to the deck. t: 0..1 the roll, 2 the foot
  const down = (x, z, dx, dz, t) => { const a = (clamp(t, 0, 1) * Math.PI) / 2, r = R * Math.sin(a), y = Y(x, z) - R * (1 - Math.cos(a)), k = Math.max(0, t - 1), o = r + 0.012 * k; return [x + dx * o, mix(y, foot(x, z) - 0.006, k), z + dz * o]; };
  const T = hi ? [0, 0.35, 0.7, 1, 2] : [0, 1, 2];
  for (const s of [-1, 1]) m.surf((z, t) => { const n = z > ZC ? 0.5 : 0; return down(s * inX(z), inZ(z), s * (1 - n * 0.2), n, t); }, s > 0 ? zz : [...zz].reverse(), T, PAINT);
  m.surf((x, t) => down(x, ZB - R, x / inX(ZB) * 0.8, 1, t), lin(inX(ZB), -inX(ZB), hi ? 9 : 3), T, PAINT);
  if (mid) { // the slit across its back edge, with a lip under it
    const f = (x, y) => { const y1 = Y(x, ZB - R) - R, k = clamp((y1 - y) / (y1 - foot(x, ZB)), 0, 1); return ZB + 0.012 * k + 0.0025; }, e = 0.285, top = (x) => Y(x, ZB - R) - 0.021 - 0.004 * ss(0.9, 1, Math.abs(x) / e), low = (x) => top(x) - 0.03 * (1 - 0.35 * ss(0.92, 1, Math.abs(x) / e));
    m.surf((x, t) => { const y = mix(top(x), low(x), t); return [x, y, f(x, y)]; }, lin(e, -e, hi ? 13 : 3), [0, 1], RUBBER);
    // the slats in the corners it leaves free
    for (let z = 1.51; z > 1.24; z -= hi ? 0.046 : 0.092) for (const s of [-1, 1]) { const a = W(z) + 0.03, b = inner(z) - 0.03; if (b - a < 0.02) continue; for (const [p, q] of [[[0, 0.004], [0.031, 0.012]], [[0.031, 0.012], [0.033, 0.003]]]) m.surf((u, t) => { const x = s * mix(a, b, s > 0 ? u : 1 - u), g = clamp(t, 0, 1); return [x, over(x, z) + mix(p[1], q[1], g), z + mix(p[0], q[0], g)]; }, [0, 1], [0, 1], RUBBER); }
  }
}
