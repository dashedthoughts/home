// The pieces a pursuit car is fitted with: lamp bars for the roof, a push bumper, mirrors, plates, handles, wheels. Sizes in metres, x to the right.
import { patrolWord } from '../afoot.js';

const { PI, sin, cos, abs, min, max } = Math, TAU = PI * 2, mix = (a, b, t) => a + (b - a) * t;

/** the red bar of the east: one lens like a shallow boomerang, swept back at both ends, a silver box in its middle, on a mount that lifts it clear of the roof */
export function redBar(k, { y, z, w = 0.6, sweep = 0.16, roof, lift = 0.1 }) {
  const { m, RED, BLUE, METAL, TRIM, RUBBER, LENS, hi, mid } = k, n = hi ? 8 : 6, sec = hi ? 14 : 8; void LENS; void lift;
  // a flat blade, twice as deep as it is tall, with an edge at its front and thin at the tips (tube: first the depth, then the height). A silver tray under the lens, dark ribs in it between the lamps
  const half = (s) => m.tube([[s * 0.02, y, z, 0.128, 0.056], [s * 0.3, y, z + sweep * 0.32, 0.126, 0.056], [s * (w - 0.16), y - 0.002, z + sweep * 0.72, 0.112, 0.052], [s * (w - 0.05), y - 0.008, z + sweep * 0.92, 0.076, 0.039], [s * w, y - 0.013, z + sweep, 0.03, 0.016]], s < 0 ? RED : BLUE, n, sec, 0.72);
  half(-1); half(1); if (mid) for (const s of [-1, 1]) for (const [x, t, d, r] of [[0.27, 0.27, 0.1285, 0.0585], [0.42, 0.56, 0.121, 0.0565]]) m.tube([[s * x, y, z + sweep * t, d, r], [s * (x + 0.012), y, z + sweep * (t + 0.02), d, r]], TRIM, 2, sec, 0.72);
  m.box(0, y - 0.004, z - 0.055, 0.215, 0.09, 0.19, METAL); if (mid) for (const i of [-1, 0, 1]) m.box(0, y - 0.004 + i * 0.024, z - 0.151, 0.165, 0.011, 0.006, RUBBER); // the horn behind its slats
  for (const s of [-1, 1]) m.tube([[s * 0.02, y - 0.062, z + 0.01, 0.118, 0.014], [s * 0.3, y - 0.062, z + sweep * 0.32, 0.115, 0.014], [s * (w - 0.08), y - 0.056, z + sweep * 0.84, 0.08, 0.012]], METAL, 3, 6, 0.4);
  for (const s of [-1, 1]) { const x = s * (w - 0.19), zz = z + sweep * 0.62, h = y - 0.07 - roof(x, zz); m.box(x, y - 0.07 - h / 2, zz, 0.07, max(0.012, h) + 0.02, 0.15, TRIM, { taper: 0.75 }); }
}
/** the bar of the west: long, low and square, red on one side and blue on the other, white in the middle */
export function longBar(k, { y, z, w = 0.61, d = 0.29, h = 0.075, roof }) {
  const { m, RED, BLUE, HEAD, TRIM, METAL, mid } = k; void METAL;
  m.box(0, y - h * 0.62, z, w * 2 - 0.05, 0.028, d * 0.92, TRIM); m.box(0, y + h * 0.56, z, w * 2 - 0.08, 0.016, d * 0.86, TRIM);
  const cells = mid ? 4 : 1, x0 = 0.1, cw = (w - x0) / cells; for (const s of [-1, 1]) for (let i = 0; i < cells; i++) m.box(s * (x0 + cw * (i + 0.5)), y, z + (i === cells - 1 ? 0.012 : 0), cw - 0.008, h, d * (i === cells - 1 ? 0.8 : 1), s < 0 ? RED : BLUE);
  m.box(0, y, z, 0.185, h, d * 0.98, TRIM); if (mid) m.box(0, y, z - d / 2, 0.13, h * 0.6, 0.012, HEAD);
  for (const s of [-1, 1]) { const f = roof(s * (w - 0.1), z); m.box(s * (w - 0.1), (y - h * 0.7 + f) / 2, z, 0.05, max(0.02, y - h * 0.7 - f + 0.02), 0.2, TRIM); }
}
/** the steel frame on the nose: two uprights bowed forward, plates between them */
export function pushBar(k, { x = 0.365, z, pts, bars, slot }) {
  const { m, TRIM, RUBBER, hi } = k, S = slot ?? TRIM; for (const s of [-1, 1]) m.tube(pts.map(([dz, y, d]) => [s * x, y, z + dz, 0.036, d]), S, hi ? 14 : 8, 8, 0.45);
  for (const [y, dz, h] of bars) m.box(0, y, z + dz, x * 2 - 0.02, h, 0.045, S); void RUBBER;
}
export function mirror(k, { x, y, z, w = 0.115, h = 0.07, d = 0.075, arm = [], slot, foot, rise = 0, sq = 0.72 }) {
  const { m, PAINT, TRIM, METAL, hi, mid } = k, S = slot ?? PAINT;
  m.mirrorX(() => { m.tube([[x - w * 0.98, y - rise, z, h * 0.62, d * 0.6], [x - w * 0.7, y - rise * 0.6, z, h * 0.94, d * 0.95], [x, y, z, h, d], [x + w * 0.72, y + rise * 0.4, z + 0.012, h * 0.8, d * 0.8], [x + w, y + rise * 0.6, z + 0.026, h * 0.38, d * 0.42]], S, hi ? 12 : 8, hi ? 14 : 11, sq); if (mid) m.box(x + (sq < 0.6 ? -w * 0.12 : -0.005), y, z + d * 0.92, w * (sq < 0.6 ? 1.5 : 1.45), h * (sq < 0.6 ? 1.45 : 1.2), 0.012, METAL); if (foot) m.tube([[...foot, 0.02, 0.045], [x - w * 0.55, y - h * 0.7, z + 0.005, 0.02, 0.035]], arm.length ? arm[0] : TRIM, 3, 6); });
}
/** a number plate with nothing on it that could be read as real */
export function plate(k, { y, z, w = 0.33, h = 0.165, back = 1, tilt = 0 }) { const { m, PAINT, TRIM } = k; m.box(0, y, z, w + 0.012, h + 0.012, 0.012, TRIM, { rx: tilt }); m.box(0, y, z + back * 0.007, w, h, 0.006, PAINT, { rx: tilt }); for (let i = 0; i < 4; i++) m.box((i - 1.5) * w * 0.19, y - h * 0.08, z + back * 0.0115, w * 0.1, h * 0.5, 0.003, TRIM, { rx: tilt }); }
export function handles(k, list, slot) { const { m, METAL, sideX, hi } = k; m.mirrorX(() => { for (const [z0, z1, y, dy = 0] of list) { const x = (z, yy) => sideX(z, yy) + 0.012; m.tube([[x(z0, y) - 0.014, y, z0, 0.011, 0.006], [x(z0 + 0.03, y) + 0.004, y + dy * 0.2, z0 + 0.03, 0.013, 0.008], [x((z0 + z1) / 2, y) + 0.008, y + dy * 0.5, (z0 + z1) / 2, 0.014, 0.009], [x(z1, y) - 0.012, y + dy, z1, 0.012, 0.006]], slot ?? METAL, hi ? 8 : 4, hi ? 8 : 5); } }); }

/** the game's own word, in letters of bars, on both flanks: read from the back to the front on the right, from the front to the back on the left. No force of anywhere is written on these cars */
export function flank(k, { z0, z1, y, h, slot }) { if (!k.mid) return; const { m, sideX } = k; for (const s of [-1, 1]) patrolWord(m, (u, v) => { const z = s > 0 ? z1 - (z1 - z0) * u : z0 + (z1 - z0) * u, q = y + v * h; return [s * (sideX(z, q) + 0.0045), q, z]; }, slot, 0); }
/** and across the back */
export function across(k, { w, y, h, slot }) { if (!k.mid) return; const { m, tailZ } = k; patrolWord(m, (u, v) => { const x = (u - 0.5) * w, q = y + v * h; return [x, q, tailZ(x, q) + 0.005]; }, slot, 0); }

// ---------------------------------------------------------------- wheels
/** a low tyre on a rim of its own size: the side wall comes in and covers the shared one's edge */
const tyre = (F) => (h, r) => [[-h, r * 0.79], [-h - 0.004, r * 0.82], [-h, r - 0.03], [-h + 0.022, r - 0.006], [-h + 0.05, r], [h - 0.05, r], [h - 0.022, r - 0.006], [h + 0.004, r - 0.03], [h + 0.011, r * (F + 1) / 2], [h + 0.0105, r * (F + 0.03)], [h + 0.006, r * (F + 0.004)]];
export function spokes({ F, n, dish = 0.05, w0 = 0.03, w1 = 0.022, twin = 0, slot, back, cap = 0.032, capSlot, lip = 0.016, bow = 1.6 }) {
  const f = ({ m, r, h, q, lin, lathe, ...s }) => { const R = r * F, near = q > 0.7, S = s[slot] ?? s.RIM, B = s[back] ?? s.TRIM; lathe([[h + 0.0085, R + 0.002], [h + 0.009, R - 0.004], [h + 0.006, R - lip], [h - 0.012, R - lip - 0.004]], s.RIM); lathe([[h - 0.012, R - lip - 0.004], [h - 0.09, R - lip - 0.01], [h - 0.1, 0.05]], B);
    for (let k = 0; k < n; k++) for (const e of twin ? [-1, 1] : [0]) { const a0 = (k / n) * TAU, p = (t0, v) => { const t = max(0, t0), d = 0.026 + (R - 0.008 - 0.026) * t, a = a0 + e * twin * t ** 1.3 / n, u = (v - 0.5) * 2 * mix(w0, w1, t), x = h - dish + (dish + 0.003) * t ** bow - 0.008 * abs(2 * v - 1); return [x, cos(a) * d - sin(a) * u, sin(a) * d + cos(a) * u]; };
      m.surf(p, lin(0, 1, near ? 6 : 3), [0, 0.5, 1], S); if (near) for (const v of [0, 1]) m.surf((t, g) => { const o = p(t, v); return [o[0] - 0.026 * g, o[1], o[2]]; }, lin(0, 1, 4), [0, 1], s.TRIM); }
    m.cyl(h - dish + 0.008, 0, 0, cap, cap + 0.012, 0.03, s[capSlot] ?? s.TRIM, 'x', near ? 16 : 9); };
  f.tyre = tyre(F); f.bed = 2; return f;
}
/** pressed steel, painted: a dished face with a ring of oval holes and a bright cap */
export function steel({ F }) {
  const f = ({ m, r, h, q, lin, lathe, RIM, TRIM, METAL, RUBBER }) => { const R = r * F, near = q > 0.7, N = 5; lathe([[h + 0.0085, R + 0.002], [h + 0.009, R - 0.004], [h + 0.002, R - 0.016], [h - 0.03, R - 0.022]], RIM); lathe([[h - 0.055, R - 0.02], [h - 0.09, 0.05]], RUBBER);
    for (let k = 0; k < N; k++) { const a0 = (k / N) * TAU, W = (t) => mix(0.42, 0.3, max(0, sin(PI * min(1, t * 1.15))) ** 1.5) + 0.2 * max(0, t - 0.8) * 5 * 0.45, p = (t, v) => { const d = mix(0.05, R - 0.018, t), a = a0 + (v * 2 - 1) * W(t), x = h - 0.034 + 0.012 * sin(PI * t) - 0.01 * abs(v * 2 - 1) ** 2; return [x, cos(a) * d, sin(a) * d]; }; m.surf(p, lin(0, 1, near ? 8 : 4), lin(0, 1, near ? 5 : 3), RIM); }
    m.cyl(h - 0.028, 0, 0, 0.058, 0.074, 0.03, METAL, 'x', near ? 20 : 12); m.cyl(h - 0.008, 0, 0, 0.03, 0.05, 0.016, METAL, 'x', near ? 18 : 10); void TRIM; };
  f.tyre = tyre(F); f.bed = 2; return f;
}
export const COP_WHEELS = {
  copTen: spokes({ F: 0.69, n: 10, twin: 0.62, w0: 0.012, w1: 0.0105, dish: 0.03 }), // patrol: ten fine pairs
  copDark: spokes({ F: 0.722, n: 7, twin: 1.05, w0: 0.016, w1: 0.013, dish: 0.045 }), // swift: seven dark pairs that spread
  copSteel: steel({ F: 0.63 }), // heavy
  copTrek: spokes({ F: 0.6, n: 6, twin: 0.62, w0: 0.03, w1: 0.024, dish: 0.03, cap: 0.05, capSlot: 'RUBBER' }), // heavy: six wide pairs under a tall tyre
  copFork: spokes({ F: 0.705, n: 10, twin: 0.42, w0: 0.013, w1: 0.012, dish: 0.036 }), // elite: ten pairs, dark, to the edge of the rim
  copFive: spokes({ F: 0.735, n: 5, twin: 0.55, w0: 0.026, w1: 0.021, dish: 0.05, cap: 0.03 }), // elite: five forks
};
