// VESPERA 12, the opening across its nose: a real trough in the body, cut round both corners, with four thin black slats in front of it and the lamps standing in the
// dark behind them. From the middle outwards: nothing but black, a slim driving lamp (a bulb in a black bowl), and an amber corner lamp that looks round the side.
import { ss, mix, clamp } from './tools.js';

const Z0 = -2.23, QX = 0.785, DEEP = 0.075, QE = QX + 0.069; // q runs in metres from the middle of the nose to its corner at QX, then back along the flank
export const G0 = 0.342, G1 = 0.442; // the opening's foot and top
/** how far the shared skin lies back inside the opening: vespera.js adds it to the lean of the nose. Its steps lie between two rows of the shared mesh, under the lips drawn here */
export const trough = (z, y) => Math.max(0, DEEP - (z - Z0)) * ss(0.3335, 0.337, y) * (1 - ss(0.4515, 0.456, y));
/** a slot and a fraction is a darker shade of it, and of its light: paints the points from `st` on, in the order surf() laid them */
export const shade = (M, st, slot, as, bs, f) => { let k = st; for (const a of as) for (const b of bs) M.s[k++] = slot + clamp(f(a, b), 0, 0.31); };
/** the light a bulb leaves in its bowl: full at the bulb, all but gone at the edge */
export const fall = (x, y, wx, wy, floor = 0.31) => floor * (1 - Math.exp(-((x / wx) ** 2) - (y / wy) ** 2));

export function noseOf(c) {
  const { m, g, nose, Sd, hAt, hi, mid, lin } = c, { PAINT, TRIM, RUBBER, HEAD, DRL, LENS, BLUE: AMBER } = c;
  const F = (q, y) => { let p, z = Z0; if (q <= QX) p = nose(q / QX, (y - 0.165) / 0.329); else { z = Z0 + q - QX; p = Sd(z, hAt(z, y)); } return [p[0], p[1], p[2] - trough(z, y)]; }; // the skin as it was before the opening
  const G = (q, y, d) => { const p = F(q, y), a = F(q - 0.02, y), b = F(q + 0.02, y), tx = b[0] - a[0], tz = b[2] - a[2], l = Math.hypot(tx, tz) || 1; return [p[0] - (tz / l) * d, p[1], p[2] + (tx / l) * d]; }; // the same, d deeper
  const back = (q, y, d = 0.068) => { const p = F(q, y); return [p[0], p[1], q <= QX ? p[2] + d : Math.max(p[2], F(QE, y)[2] - 0.0005)]; }; // the floor of the trough, straight behind the skin
  const N = hi ? [...lin(0, 0.8, 9), 0.88, 0.93, 0.97, 1] : [0, 0.4, 0.8, 1], Q = [...N.map((u) => u * QX), ...lin(QX, QE, hi ? 5 : 3).slice(1)], over = [...Q, QX + 0.082], up = hi ? [G1, 0.452, 0.468] : [G1, 0.494], y0 = G0 + 0.004, y1 = G1 - 0.004;
  m.mirrorX(() => {
    // the lips: the body's own skin, carried up to a crisp edge, and the edge turned in
    m.surf(F, over, hi ? [0.3285, 0.336, G0] : [0.329, G0], PAINT, 0.0006); m.surf((q, y) => F(q, G1 + (y - G1) * (1 + (q > QX ? (q - QX) * (hi ? 20 : 6) : 0))), over, up, PAINT, 0.0006); // round the corner the shared rows climb, and the lip with them
    m.surf(F, [QE, QX + 0.082], [G0, G1], PAINT, 0.0006);
    // behind the edge everything is black. The floor climbs towards the back, over the slope of the shared skin that lies under it
    const rise = hi ? 0.36 : mid ? 0.388 : 0.416, deep = hi ? 0.034 : 0.014, to = (y, y2, d0, d1) => m.surf((q, t) => { const a = d0 < 0.01 ? G(q, y, d0) : back(q, y, d0), b = back(q, y2, d1); return a.map((v, i) => mix(v, b[i], t)); }, Q, [0, 1], RUBBER);
    for (const y of [G0, G1]) m.surf((q, t) => G(q, y + (y === G1 ? 0.0009 : -0.0009) * (1 - t), 0.009 * t), Q, [0, 1], PAINT);
    to(G1, G1, 0.009, 0.068); to(G0, G0 + 0.0015, 0.009, deep); to(G0 + 0.0015, rise, deep, 0.069);
    m.surf((q, t) => { const k = ss(QX - 0.004, QX + 0.018, q); return G(q, mix(G0 + 0.0005, G0 + 0.02, k * t), mix(0.0085, 0.0125, t)); }, [QX - 0.004, QX + 0.006, QX + 0.018, QE], [0, 1], RUBBER);
    m.surf(back, Q, hi ? [G0, (G0 + G1) / 2, G1] : [G0, G1], RUBBER);
    // a lamp: a bowl that lies d1 deep at its bulb and comes forward to d0 at its rim, its light falling off to the sides, in a dark frame
    const lamp = (slot, q0, q1, qb, wx, wy, d0, d1, n, base = 0) => { const yb = (G0 + G1) / 2, A = [...new Set([...lin(q0, q1, n), ...(hi ? [-0.018, -0.009, 0, 0.009, 0.018].map((d) => qb + d) : [qb])])].sort((a, b) => a - b), B = lin(y0, y1, hi ? 9 : 4), st = m.c;
      m.surf((q, y) => { const e = Math.max(Math.abs((q - (q0 + q1) / 2) / ((q1 - q0) / 2)) ** 5, Math.abs((y - yb) / ((y1 - y0) / 2)) ** 3); return G(q, y, mix(d1, d0, clamp(e, 0, 1))); }, A, B, slot);
      shade(m, st, slot, A, B, (q, y) => base + fall(q - qb, y - yb, wx, wy)); };
    lamp(DRL, 0.492, 0.7, 0.596, 0.052, 0.026, 0.03, 0.052, hi ? 17 : 5); lamp(AMBER, 0.708, QE - 0.004, 0.755, 0.075, 0.05, 0.028, 0.044, hi ? 13 : 4, 0.07);
    { const at = [0.596, (G0 + G1) / 2 - 0.0045], r = 0.0105; m.surf((k, a) => G(at[0] + Math.cos(a) * r * k, at[1] + Math.sin(a) * r * 0.8 * k, 0.043 - 0.004 * (1 - k * k)), hi ? [0, 0.6, 1] : [0, 1], lin(0, Math.PI * 2, hi ? 17 : 7), HEAD); } // the bulb itself, small
    if (mid) for (const [a, b] of [[0.484, 0.492], [0.7, 0.708]]) { m.surf((q, y) => G(q, y, 0.0265), [a, b], [G0, G1], RUBBER); m.surf((d, y) => G(a, y, d), [0.0265, 0.066], [G0, G1], RUBBER); } // the frame: a post at the inner end and one between the two
    // four slats across the lot, matt black, as deep as a finger is wide
    for (let k = 0; k < 4; k++) { const y = mix(G0, G1, (k + 1) / 5), P = [[0.023, 0.0028], [0.003, 0.0022], [0.003, -0.0022], [0.023, -0.0028]]; for (const [i, tone] of hi ? [[0, 0.335], [1, 0.1], [2, 0.3]] : [[0, 0.335], [1, 0.1]]) m.surf((q, t) => { const [d, e] = P[i].map((v, j) => mix(v, P[i + 1][j], t)); return G(q, y + e * (i === 1 ? 1.06 : 1), d); }, Q, [0, 1], RUBBER + tone); }
  });
  // the glass over both lamps: one clear sheet with fine upright ribs, just behind the slats
  g.mirrorX(() => { const w = 0.017, n = Math.round((QE - 0.492) / w); g.surf((q, y) => G(q, y, 0.0255 + 0.0005 * Math.cos(((q - 0.492) / w) * Math.PI * 2)), hi ? lin(0.492, 0.492 + n * w, n * 4 + 1) : lin(0.492, QE, 5), [y0, y1], LENS); });
  return { F, G };
}
