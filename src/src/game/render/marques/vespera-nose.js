// VESPERA 12, the front: a real trough in the body, cut round both corners. In the middle of it a black egg crate, at either end one big rectangular unit that lies flush
// in the bumper: an amber turn lamp above a clear lamp. Over it the shut line that parts the bumper from the bonnet, and at the foot of the screen a black louvred vent.
import { ss, mix, clamp, belt, cut } from './tools.js';

const Z0 = -2.25, QX = 0.73, DEEP = 0.075, QE = QX + 0.069, LQ = 0.425, AM = 0.398; // q runs in metres from the middle of the nose to its corner at QX, then back along the flank
export const G0 = 0.3146, G1 = 0.452, CHIN = 0.286; // the opening's foot and top, and where the black chin ends
/** how far the shared skin lies back inside the opening: vespera.js adds it to the lean of the nose. Its steps lie between two rows of the shared mesh, under the lips drawn here */
export const trough = (z, y) => Math.max(0, DEEP - (z - Z0)) * ss(0.3061, 0.3096, y) * (1 - ss(0.4515, 0.456, y));
/** a slot and a fraction is a darker shade of it, and of its light: paints the points from `st` on, in the order surf() laid them */
export const shade = (M, st, slot, as, bs, f) => { let k = st; for (const a of as) for (const b of bs) M.s[k++] = slot + clamp(f(a, b), 0, 0.31); };
/** the light a bulb leaves in its bowl: full at the bulb, all but gone at the edge */
export const fall = (x, y, wx, wy, floor = 0.31) => floor * (1 - Math.exp(-((x / wx) ** 2) - (y / wy) ** 2));

export function noseOf(c) {
  const { m, g, nose, Sd, hAt, hi, mid, lin } = c, { PAINT, TRIM, RUBBER, HEAD, DRL, LENS, BLUE: AMBER } = c;
  const F = (q, y) => { let p, z = Z0; if (q <= QX) p = nose(q / QX, (y - 0.165) / 0.329); else { z = Z0 + q - QX; p = Sd(z, hAt(z, y)); } return [p[0], p[1], p[2] - trough(z, y)]; }; // the skin as it was before the opening
  const G = (q, y, d) => { const p = F(q, y), a = F(q - 0.02, y), b = F(q + 0.02, y), tx = b[0] - a[0], tz = b[2] - a[2], l = Math.hypot(tx, tz) || 1; return [p[0] - (tz / l) * d, p[1], p[2] + (tx / l) * d]; }; // the same, d deeper
  const back = (q, y, d = 0.068) => { const p = F(q, y); return [p[0], p[1], q <= QX ? p[2] + d : Math.max(p[2], F(QE, y)[2] - 0.0005)]; }; // the floor of the trough, straight behind the skin
  const N = hi ? [...lin(0, 0.8, 9), 0.88, 0.93, 0.97, 1] : [0, 0.4, 0.8, 1], Q = [...N.map((u) => u * QX), ...lin(QX, QE, hi ? 5 : 3).slice(1)], over = [...Q, QX + 0.082], up = hi ? [G1, 0.46, 0.468] : [G1, 0.494], y0 = G0 + 0.004, y1 = G1 - 0.004;
  m.mirrorX(() => {
    // the lips: the body's own skin, carried up to a crisp edge, and the edge turned in
    m.surf(F, over, hi ? [0.3011, 0.3086, G0] : [mid ? 0.274 : 0.247, G0], PAINT, 0.0006); m.surf((q, y) => F(q, G1 + (y - G1) * (1 + (q > QX ? (q - QX) * (hi ? 20 : 6) : 0))), over, up, PAINT, 0.0006); // round the corner the shared rows climb, and the lip with them
    m.surf(F, [QE, QX + 0.082], [G0, G1], PAINT, 0.0006);
    // behind the edge everything is black. The floor climbs towards the back, over the slope of the shared skin that lies under it
    const rise = hi ? 0.333 : 0.346, deep = hi ? 0.034 : 0.014, to = (y, y2, d0, d1) => m.surf((q, t) => { const a = d0 < 0.01 ? G(q, y, d0) : back(q, y, d0), b = back(q, y2, d1); return a.map((v, i) => mix(v, b[i], t)); }, Q, [0, 1], RUBBER);
    for (const y of [G0, G1]) m.surf((q, t) => G(q, y + (y === G1 ? 0.0009 : -0.0009) * (1 - t), 0.009 * t), Q, [0, 1], PAINT);
    to(G1, hi ? 0.4385 : mid ? 0.436 : 0.415, 0.009, 0.068); to(G0, G0 + 0.0015, 0.009, deep); to(G0 + 0.0015, rise, deep, 0.069);
    m.surf((q, t) => { const k = ss(QX - 0.004, QX + 0.018, q); return G(q, mix(G0 + 0.0005, G0 + 0.02, k * t), mix(0.0085, 0.0125, t)); }, [QX - 0.004, QX + 0.006, QX + 0.018, QE], [0, 1], RUBBER);
    m.surf(back, Q, hi ? [G0, (G0 + G1) / 2, G1] : [G0, G1], RUBBER);
    // the unit at each end, almost level with the paint: a black frame, a shallow bowl under each half, amber over clear, the light of a bulb on the bowl
    const box = (slot, y0, y1, qb, wx, wy, base, d1) => { const yb = (y0 + y1) / 2, q0 = LQ + 0.007, q1 = QE - 0.005, A = lin(q0, q1, hi ? 25 : 6), B = lin(y0, y1, hi ? 7 : 3), st = m.c;
      m.surf((q, y) => { const e = Math.max(Math.abs((q - (q0 + q1) / 2) / ((q1 - q0) / 2)) ** 7, Math.abs((y - yb) / ((y1 - y0) / 2)) ** 3); return G(q, y, mix(d1, 0.0045, clamp(e, 0, 1))); }, A, B, slot);
      shade(m, st, slot, A, B, (q, y) => base + fall(q - qb, y - yb, wx, wy, 0.2)); };
    m.surf((q, y) => G(q, y, 0.0062), [LQ, ...Q.filter((q) => q > LQ + 0.01)], [G0, G1], TRIM);
    box(AMBER, AM + 0.0025, y1, 0.63, 0.1, 0.03, 0.02, 0.0058); box(DRL, y0, AM - 0.0025, 0.6, 0.09, 0.04, 0.0, 0.0058);
    m.surf((d, y) => G(LQ, y, d), [0.004, 0.066], [G0, G1], RUBBER); // its inner end, seen past the bars
    { const at = [0.6, (y0 + AM) / 2], r = 0.013; m.surf((k, a) => G(at[0] + Math.cos(a) * r * k, at[1] + Math.sin(a) * r * 0.8 * k, 0.005 - 0.0015 * (1 - k * k)), hi ? [0, 0.6, 1] : [0, 1], lin(0, Math.PI * 2, hi ? 17 : 7), HEAD); } // the bulb itself, small
    // the egg crate between the two: five thin bars across, and uprights a little further back
    const QG = [...Q.filter((q) => q < LQ - 0.01), LQ], nb = 5;
    for (let k = 0; k < nb; k++) { const y = mix(G0, G1, (k + 1) / (nb + 1)), P = [[0.026, 0.0026], [0.006, 0.002], [0.006, -0.002], [0.026, -0.0026]]; for (const [i, tone] of hi ? [[0, 0.335], [1, 0.1], [2, 0.3]] : [[0, 0.335], [1, 0.1]]) m.surf((q, t) => { const [d, e] = P[i].map((v, j) => mix(v, P[i + 1][j], t)); return G(q, y + e * (i === 1 ? 1.06 : 1), d); }, QG, [0, 1], RUBBER + tone); }
    if (mid) for (let k = 0; k < 8; k++) { const q = 0.027 + k * 0.054, w = 0.0017; m.surf((x, y) => G(q + x * w, y, 0.0085), [-1, 1], [G0, G1], RUBBER + 0.1); if (hi) for (const e of [-1, 1]) m.surf((d, y) => G(q + e * w, y, d), [0.0085, 0.034], [G0, G1], RUBBER + 0.3); }
  });
  // the glass over each unit: one clear sheet with fine upright ribs, level with the skin
  g.mirrorX(() => { const n = 20, w = (QE - LQ - 0.008) / n; g.surf((q, y) => G(q, y, 0.0022 + 0.0005 * Math.cos(((q - LQ - 0.004) / w) * Math.PI * 2)), hi ? lin(LQ + 0.004, QE - 0.004, n * 4 + 1) : lin(LQ + 0.004, QE - 0.004, 5), [y0, y1], LENS); });
  return { F, G };
}

/** what lies above the opening: the shut line between bumper and bonnet, all the way round to the wheels, the edges of the bonnet, and the louvred vent before the screen */
export function bonnetOf(c) {
  const { m, deck, hi, mid, lin } = c, { TRIM, RUBBER } = c, ZS = -2.15, at = (y) => () => y;
  m.surf((u, t) => { const p = deck(ZS + 0.009 * t, u); return [p[0], p[1] + 0.003, p[2]]; }, hi ? [-1, -0.98, -0.95, -0.92, -0.89, -0.85, ...lin(-0.75, 0.75, 13), 0.85, 0.89, 0.92, 0.95, 0.98, 1] : lin(-1, 1, 9), [0, 1], RUBBER);
  m.mirrorX(() => {
    if (mid) { const y0 = c.ys(ZS) - 0.004, y = (z) => mix(y0, 0.505, ss(ZS, -1.95, z)); belt(c, ZS, -1.652, y, (z) => y(z) + 0.0075, RUBBER, 0.003, 16); cut(c, deck, [ZS, 0.487], [-1.4, 0.434], [0, 0.0085], 12); }
    // the vent: black, sunk at the back edge of the bonnet, with thin blades across it
    const bow = (z, u) => { const p = deck(z + 0.03 * (u / 0.43) ** 2, u); return p; }, U = lin(0, 0.43, hi ? 9 : 3), z0 = -1.41, z1 = -1.305;
    m.surf((z, u) => { const p = bow(z, u); return [p[0], p[1] + 0.003, p[2]]; }, lin(z0, z1, 4), U, RUBBER);
    if (mid) for (let k = 0; k < (hi ? 6 : 3); k++) { const z = mix(z0, z1, (k + 0.5) / (hi ? 6 : 3)); m.surf((t, u) => { const p = bow(z + 0.007 * t, u); return [p[0], p[1] + 0.0035 + 0.006 * t, p[2]]; }, [0, 1], U, TRIM); }
  });
}
