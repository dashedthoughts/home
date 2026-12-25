// SKADI V8, the northern one. A drop of dark glass set far forward: one visor from door to door, nearly a half circle seen from above, under a painted roof whose front edge is a
// round U. Behind the doors the body closes over it and falls in a single line to a tail cut off clean. High round wing tops with a valley either side of a short bonnet, wide hips over
// larger back wheels, and one long scoop low in the flank that begins as a point in the door and ends under the front edge of the back wing.
// Here: every curve of the body, the roof and the glass, the scoop, the mirrors, the blade over the tail. The face is in skadi-front.js.
import { ss, mix, clamp, cut, belt } from './tools.js';
import { side } from './skadi-side.js';
import { front, gill } from './skadi-front.js';
import { rear, engine, hips, E as BACKEND } from './skadi-rear.js';

const { PI } = Math;
/** a smooth line through points [z, value] that never swings past them */
const line = (P) => {
  const n = P.length, h = [], d = [], t = []; for (let i = 0; i < n - 1; i++) { h[i] = P[i + 1][0] - P[i][0]; d[i] = (P[i + 1][1] - P[i][1]) / h[i]; }
  t[0] = d[0]; t[n - 1] = d[n - 2]; for (let i = 1; i < n - 1; i++) t[i] = d[i - 1] * d[i] <= 0 ? 0 : (3 * (h[i - 1] + h[i])) / ((2 * h[i] + h[i - 1]) / d[i - 1] + (h[i] + 2 * h[i - 1]) / d[i]);
  return (z) => { if (z <= P[0][0]) return P[0][1]; if (z >= P[n - 1][0]) return P[n - 1][1]; let i = 0; while (z > P[i + 1][0]) i++; const s = (z - P[i][0]) / h[i], u = 1 - s; return P[i][1] * (1 + 2 * s) * u * u + h[i] * t[i] * s * u * u + P[i + 1][1] * s * s * (3 - 2 * s) - h[i] * t[i + 1] * s * s * u; };
};
// THE TOP OF THE BODY. crest = the highest line of the wings and hips, which is the outline in side view; the skin of the flank ends EDGE lower, still leaning in, and the deck rounds it off.
// mid = the height on the centre line, vale = how far the valley between the two lies under them
const EDGE = 0.024, TOP = [[-2.01, 0.486], [-1.972, 0.528], [-1.93, 0.56], [-1.855, 0.604], [-1.704, 0.67], [-1.553, 0.718], [-1.371, 0.768], [-1.1, 0.784], [-0.6, 0.79], [0, 0.798], [0.414, 0.806], [0.8, 0.826], [1.15, 0.848], [1.35, 0.85], [1.52, 0.843], [1.764, 0.816], [1.9, 0.803], [2.01, 0.795]];
const crest = line(TOP), midH = line([[-2.01, 0.476], [-1.972, 0.512], [-1.85, 0.558], [-1.7, 0.625], [-1.55, 0.688], [-1.41, 0.752], [-1.1, 0.781], [-0.5, 0.78], [1.1, 0.806], [1.4, 0.79], [1.75, 0.756], [2.01, 0.74]]), vale = line([[-2.01, 0], [-1.8, 0.02], [-1.55, 0.036], [-1.25, 0.032], [-0.85, 0.016], [-0.5, 0], [1.0, 0], [1.4, 0.014], [1.75, 0]]);
const topY = (z, a) => { const c = crest(z), out = a > 0.8 ? c - EDGE * ((a - 0.8) / 0.2) ** 2 : 0; if (a > 0.8) return out; const k = ss(mix(0.12, 0.5, ss(1.2, 1.75, z)), 0.8, a); return mix(midH(z), c, k) + 0.013 * ss(-1.985, -1.9, z) * (1 - ss(-1.5, -1.2, z)) * (1 - ss(mix(0.16, 0.27, ss(-2, -1.35, z)), mix(0.25, 0.37, ss(-2, -1.35, z)), a)) - vale(z) * Math.exp(-(((a - mix(0.36, 0.47, ss(-2, -1.5, z))) / (a < mix(0.36, 0.47, ss(-2, -1.5, z)) ? mix(0.1, 0.17, ss(-1.5, -1.1, z)) : 0.18)) ** 2)); };
// THE SCOOP. Its lower and upper edge along the car, how deep it lies, and where the front edge of the back wing stands over it at a height
const sLo = line([[-0.5, 0.214], [0.2, 0.216], [0.42, 0.232], [0.6, 0.28], [0.8, 0.33]]), sHi = line([[-0.5, 0.268], [-0.36, 0.33], [-0.144, 0.398], [0.193, 0.476], [0.503, 0.531], [0.8, 0.567]]), sIn = (z) => 0.17 * ss(-0.52, 0.62, z) ** 1.2;
const rows = (z) => { const a = sLo(z), b = sHi(z), w = b - a; return [a - 0.012, a + 0.45 * w, b - 0.12 * w, b + 0.004]; }, END = [0.8, 0.82], hollow = (z, y) => { const r = rows(z); return sIn(z) * ss(r[0], r[1], y) * (1 - ss(r[2], r[3], y)); };
// THE ROOF. RA = the angle round the section where glass turns to roof; brow = its front edge, the U; DOOR = where the glass ends
const RA = 0.47, brow = (a) => -0.7 + 0.34 * (Math.abs(a - PI / 2) / (PI / 2 - RA)) ** 3, DOOR = (a) => mix(0.425, 0.365, clamp(a / RA, 0, 1));

/** the skin seen from above: the point over [z, x], on the deck or, further out, on the rounding of the flank */
export const over = (c, z, x) => { const w = c.deck(z, 1)[0]; if (x <= w) return c.deck(z, x / w); let a = 0.5, b = 1; for (let i = 0; i < 12; i++) { const h = (a + b) / 2; if (c.Sd(z, h)[0] > x) a = h; else b = h; } return c.Sd(z, (a + b) / 2); };

export const skadi = {
  L: 4.02, wr: 0.335, wrR: 0.358, zf: -1.317, zr: 1.345, tw: 0.265, twR: 0.345, arch: 0.351, archR: 0.371, sill: 0.118, tail0: 0.125, floor1: 0.14, nose0: 0.112, lip: 0.006, snout: 0.02,
  hw: [[-2.01, 0.77], [-1.96, 0.828], [-1.88, 0.878], [-1.78, 0.924], [-1.583, 0.965], [-1.38, 0.973], [-1.1, 0.96], [-0.8, 0.943], [-0.32, 0.926], [0.1, 0.94], [0.55, 0.964], [0.95, 0.988], [1.2, 0.997], [1.36, 0.998], [1.52, 0.98], [1.68, 0.962], [1.82, 0.94], [1.92, 0.912], [1.98, 0.878], [2.01, 0.84]],
  ys: TOP.map(([z, y]) => [z, y - EDGE]), yc: TOP.map(([z, y]) => [z, y - EDGE]), dip: (z, a) => crest(z) - EDGE + 0.018 * (1 - a * a) - topY(z, a),
  prof: [[0, 0.06], [0.1, 0.024], [0.3, 0.005], [0.5, 0], [0.7, 0.002], [0.8, 0.013], [0.88, 0.036], [0.94, 0.072], [1, 0.135]], scallop: 0, bulge: 0.15, bulgeR: 0, end: BACKEND, peak: 0.36,
  zs: [-1.99, -1.95, -1.925, -1.9, -1.875, -1.85, -1.82, -1.79, -1.75, -1.72, -1.7, -1.64, -1.6, -1.55, -0.6, -0.5, -0.4, 0.4, 0.5, 0.6, 0.7, 0.76, END[0], 0.81, END[1], 0.83, 1.9, 1.94, 1.965, 1.985, 2.0],
  cut: (z, H, y) => { if (z < -1.69) return gill(z, y); const r = rows(z); return (hollow(z, y) + 0.022 * ss(-0.49, -0.42, z) * ss(r[0] + 0.012, r[0] + 0.05, y) * (1 - ss(r[3] - 0.028, r[3] - 0.006, y))) * (1 - ss(END[0], END[1], z)); }, rows,
  roof: [[-1.41, 0.735], [-1.3, 0.782], [-1.1, 0.848], [-0.9, 0.935], [-0.66, 1.026], [-0.45, 1.079], [-0.2, 1.105], [-0.03, 1.108], [0.1, 1.105], [0.36, 1.076], [0.645, 1.014], [0.92, 0.938], [1.19, 0.86], [1.4, 0.822], [1.6, 0.784], [1.88, 0.72]],
  cab: [[-1.41, 0.08], [-1.385, 0.21], [-1.33, 0.34], [-1.24, 0.48], [-1.08, 0.62], [-0.84, 0.73], [-0.606, 0.768], [-0.36, 0.768], [-0.035, 0.74], [0.3, 0.688], [0.6, 0.635], [1, 0.55], [1.4, 0.46], [1.65, 0.42], [1.88, 0.38]], cz: [-1.41, 0.52], tumble: 0.5, square: 0.5, crown: 0.42,
  rake: (z, y) => (z < -1.75 ? 0.045 * clamp((y - 0.33) / 0.1323, 0, 1) ** 2.4 * (1 - ss(-2.01, -1.75, z)) : 0), // the nose rounds back into the bonnet
  visor: true, even: true, style: 'marque', wheel: 'fork', opts: { caliper: '#1d1e21', rim: '#d9dadb' }, sz: -0.12, seatUp: -0.045, mirrors: true, poke: [0.01, 0.0195],
  seat: { eye: [0.36, 0.95, 0.3], tip: 0.11, base: [0.69, -1.11], head: [1.066, -0.2], wb: 0.75, wt: 0.57, wheel: [0.36, 0.655, -0.14], tilt: 0.42, rim: 0.18, dy: -0.025, style: 'gt', cut: -1.0, roof: 1, sq: 0.4, hood: 0.97 },
  faces(c) {
    const { m, tail, Sd, hi, mid, lin, lamps, Z1, S } = c, { PAINT, TRIM, RUBBER, METAL, TAIL, LENS } = c;
    const tv = (y) => (y - c.low(Z1)) / (c.ys(Z1) - c.low(Z1));
    // the dome: the same section as the glass, but it runs on to the tail (BACK), where the glass stops behind the door
    const cab = c.curve(S.cab), BACK = 1.88, canopy = (z, a) => { z = clamp(z, S.cz[0], BACK); const b = c.ys(z) - 0.05 - 0.05 * ss(1.35, 1.75, z), C = Math.cos(a), yn = Math.max(0, Math.sin(a)) ** S.crown; return [C * (1 + S.square - S.square * C * C) * cab(z) * (1 - S.tumble * yn * yn), b + (c.roof(z) - b) * yn, z]; };
    // THE GLASSHOUSE: roof and engine cover are one painted skin laid round the glass
    const off = (z, a, l) => { const p = canopy(z, a), n = Math.max(0, Math.sin(a)); return [p[0] * (1 + l * 0.8), p[1] + l * n, p[2]]; }, ra = lin(RA, PI - RA, hi ? 25 : mid ? 11 : 5);
    m.surf((t, a) => off(mix(brow(a), 0.366, t), a, 0.009), lin(0, 1, hi ? 16 : mid ? 7 : 4), ra, PAINT);
    m.surf((t, a) => off(mix(DOOR(Math.min(a, PI - a)), BACK, t), a, 0.009), hi ? [...lin(0, 0.4, 9), ...lin(0.45, 1, 12)] : lin(0, 1, mid ? 9 : 5), hi ? [...lin(0, RA, 9), ...lin(RA, PI - RA, 23).slice(1, -1), ...lin(PI - RA, PI, 9)] : lin(0, PI, mid ? 19 : 11), PAINT);
    m.surf((a, k) => off(brow(a) - 0.03 * (1 - k), a, 0.004 + 0.005 * k), ra, [0, 1], TRIM); // the black line round the front of the roof
    if (mid) m.surf((a, k) => off(0.362 + 0.007 * k, a, 0.0105), ra, [0, 1], TRIM); // where the roof panel ends
    side(c, { line, crest, off, RA, DOOR, END, S, hollow }); // the flank, the paint and the lines round the door glass, the mirrors: skadi-side.js
    // THE FOOT OF THE SCREEN, a thin black line where the glass meets the bonnet: r = how far out from a point under the roof, found by hand for every direction
    { const O = -0.5, on = (x, z) => { let a = 0, b = PI / 2; for (let i = 0; i < 11; i++) { const h = (a + b) / 2; if (canopy(z, h)[0] > x) a = h; else b = h; } return canopy(z, a)[1]; }, at = (q, r) => [r * Math.sin(q), O - r * Math.cos(q)];
      const foot = lin(0, PI / 2, hi ? 28 : 9).map((q) => { let a = 0.4, b = 0.95; for (let i = 0; i < 10; i++) { const h = (a + b) / 2, [x, z] = at(q, h); if (z > S.cz[0] && canopy(z, 0)[0] > x && on(x, z) > over(c, z, x)[1]) a = h; else b = h; } return (a + b) / 2; }), R = (i) => { const k = clamp(Math.floor(i), 0, foot.length - 2); return mix(foot[k], foot[k + 1], i - k); };
      m.mirrorX(() => m.surf((i, k) => { const q = (i / (foot.length - 1)) * PI / 2, [x, z] = at(q, R(i) + mix(-0.022, 0.012, k)), p = over(c, z, x); return [x, p[1] + 0.004 + 0.012 * (1 - k), z]; }, foot.map((_, i) => i), [0, 0.5, 1], TRIM)); }
    engine(c, off); hips(c, over); // black down the middle, and a vent on each hip: skadi-rear.js

    front(c, over); // the nose, its openings, the lamps, the vents: skadi-front.js
    rear(c); // everything behind the back wheel, the lamps, the outlet, the blade: skadi-rear.js
  },
};
export { fork } from './skadi-side.js'; // its wheel
