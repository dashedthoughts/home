// RYUSEI TT, what the driver holds and what he reads. A round wheel in leather, punched with small holes where the hands lie, plain at the top and the
// bottom; a wide soft pad that is broad above and narrow below; one very wide spoke down, two short ones out to the sides, each flaring into the rim.
// Behind it five round dials in thin satin rings in one dark hollow: three small ones in a triangle, the revs in the middle, the speed on the right.
// The cabin file calls: cluster(m, scr, D) hood(m, D) column(m, D) wheel(w, D) radio(m, scr, M) face(ui, d), and lays WEAR over its own slots.
import { THREE, Parts, S, FEEL, skin, mat4, on, lin, ss, mix, fillet, rrect, inset, disc, panel, area } from './kit.js';
import { rim } from './fittings.js';
import { SAY } from './dials.js';
import { emblem } from './emblems.js';

const { SOFT, SUEDE, GLOSS, METAL, RUBBER, SKIN, DARK, A, B } = S, HOLES = S.CARBON, PADS = S.HOT; // no carbon and nothing hot in this car: their slots are the leather under the hands and the pad
/** what the wheel, the column and the dials are made of */
export const WEAR = { [A]: ['#0e0e11', 0.015, 0.85, FEEL.PLAIN], [B]: ['#1d1d1f', 0.08, 0.66, FEEL.LEATHER], [HOLES]: ['#1f1f21', 0.1, 0.62, FEEL.LEATHER], [DARK]: ['#1e1e21', 0.08, 0.6, FEEL.PLAIN], [PADS]: ['#2c2b2b', 0.06, 0.74, FEEL.LEATHER, 0] };
// where things lie on the canvas: revs, speed, three small dials, the lamps in the two slots, the scales round the air knobs, the radio's window
export const REVS = [0, 0, 232], SPEED = [232, 0, 232], SMALL = [[464, 0, 132], [596, 0, 132], [728, 0, 132]], LAMPS = [[864, 0, 156, 44], [864, 52, 156, 44]], AIR = [464, 192, 58], DECK = [640, 136, 384, 118];

// ---------------------------------------------------------------- the dials
// x, y in the panel (its middle is the middle of the revs), radius, its piece of the canvas
const DIALS = [[0, 0, 0.0525, REVS], [0.1055, -0.018, 0.0485, SPEED], [-0.158, -0.0105, 0.0262, SMALL[0]], [-0.1, 0.0235, 0.0262, SMALL[1]], [-0.0955, -0.0335, 0.0262, SMALL[2]]];
const HOLLOW = fillet([[-0.188, -0.079, 0.02], [0.203, -0.081, 0.016], [0.213, -0.036, 0.03], [0.176, 0.028, 0.05], [0.075, 0.06, 0.09], [-0.06, 0.064, 0.09], [-0.166, 0.036, 0.06], [-0.2, -0.036, 0.03]], 0, 6);
/** the plane the dials lie in. It hangs on the wheel, and stays under the line that keeps the road clear */
export function place(D) { const z = D.wheel[2] - 0.26, low = Math.atan2(D.eye[1] - D.base[0], D.eye[2] - D.base[1]) + 0.01, y = Math.min(D.wheel[1] + 0.172, D.eye[1] - (D.eye[2] - z - 0.03) * Math.tan(low) - 0.069); return mat4(D.wheel[0], y, z, -0.27); }

/** a hood of its own round the hollow: soft outside, dull inside. The dash may bring a better one */
export function hood(m, D) {
  const P = place(D), out = (y) => 0.006 + 0.036 * ss(-0.04, 0.06, y), O = (d, z, k = 1, dy = 0) => inset(HOLLOW, d).map(([x, y]) => [x * k, y * k + dy, z(y)]);
  const R = [O(0, () => -0.2, 0.74, -0.06), O(0, () => -0.12, 0.9, -0.028), O(-0.004, () => -0.05, 0.99, -0.006), O(-0.006, (y) => out(y) - 0.02), O(-0.0055, (y) => out(y) - 0.006), O(-0.003, (y) => out(y) - 0.0012), O(0.0004, out), O(0.004, (y) => out(y) - 0.0014), O(0.0058, (y) => out(y) - 0.006), O(0.0062, () => -0.001)];
  m.loft(R.slice(0, 8), SOFT, { loop: true, M: P, hard: 60 }); m.loft(R.slice(7), SUEDE, { loop: true, M: P, hard: 60 });
}
/** the hollow's floor, five dials in their rings, two slots of lamps, the small knob that sets the trip to nothing */
export function cluster(m, scr, D) {
  const P = place(D);
  for (const [x, y, r, [u, v, q]] of DIALS) { const M = on(P, x, y, 0), t = r > 0.04 ? 0.0013 : 0.0011, h = r > 0.04 ? 0.0062 : 0.0052;
    m.contact(M, disc(r + t + 0.0012, 26), SKIN, 0.006, 0.5); m.turn(M, [[r + t + 0.0014, -0.001, DARK], [r + t + 0.0012, h - 0.0016, DARK], [r + t, h - 0.0004, DARK], [r + t - 0.0004, h], [r + 0.0007, h], [r, h - 0.0009], [r - 0.0009, h - 0.0024, RUBBER], [r - 0.0016, 0.0005, RUBBER]], METAL, { seg: r > 0.04 ? 40 : 28 });
    panel(scr, on(M, 0, 0, 0.0012), r * 2, r * 2, area(u, v, q, q), 0, r * 0.985); }
  [[-0.166, -0.0615, 0.05], [0.173, -0.0655, -0.06]].forEach(([x, y, a], i) => { const M = on(P, x, y, 0, 0, 0, a), w = 0.067, h = 0.0168, o = rrect(w + 0.005, h + 0.005, 0.0108, 5); m.bezel(on(M, 0, 0, 0.0005), o, 0.0026, 0.001, RUBBER, { lip: 0.0004, bevel: 0.0002 }); panel(scr, on(M, 0, 0, 0.0004), w, h, area(...LAMPS[i]), 0, h * 0.49); });
  m.turn(on(P, 0.1765, -0.0385, 0), [[0.0062, 0], [0.0062, 0.0012], [0.0046, 0.0018, RUBBER], [0.004, 0.002], [0.0038, 0.0092], [0.0031, 0.0102], [0.0001, 0.0102]], DARK, { seg: 14 });
}
/** a plain radio, one unit high: M = the middle of its face. 0.182 x 0.047 */
export function radio(m, scr, M) {
  const a = 0.118, b = (a * DECK[3]) / DECK[2]; m.plate(on(M, 0, 0, 0.004), rrect(0.182, 0.0495, 0.0026, 3), 0.008, DARK, { bevel: 0.0011 });
  const Q = on(M, -0.0265, 0.0045, 0.0052); m.bezel(Q, rrect(a + 0.0036, b + 0.0036, 0.0026, 3), 0.0014, 0.0014, RUBBER, { lip: 0.001, bevel: 0.0004 }); panel(scr, on(Q, 0, 0, -0.0007), a, b, area(...DECK), 0, 0.0018);
  m.knob(on(M, 0.0625, 0.002, 0.004), 0.0125, 0.0085, { side: DARK, cap: DARK, mark: METAL, seg: 16, turn: -0.5 }); m.plate(on(M, -0.0265, -0.0197, 0.0052), rrect(0.118, 0.0058, 0.0012, 1), 0.0014, SKIN, { bevel: 0.0005 }); for (let k = 0; k < 5; k++) m.face(on(M, -0.0265 + (k - 2) * 0.0197, -0.0197, 0.0053), [[-0.0005, -0.0029], [0.0005, -0.0029], [0.0005, 0.0029], [-0.0005, 0.0029]], RUBBER); } // a window, six keys under it, one knob

// ---------------------------------------------------------------- the column: a round-cornered shroud, two fat stalks, the key
export function column(m, D) {
  const W = mat4(...D.wheel, -D.tilt), Q = place(D), X = D.wheel[0], v3 = (M, a) => new THREE.Vector3(...a).applyMatrix4(M).toArray(), o = (w, h, r, dy, z) => rrect(w, h, r, 4).map(([x, y]) => v3(W, [x, y + dy, z]));
  // the shroud: it swells out from behind the pad and climbs to the foot of the dials
  const near = v3(W, [0, 0.05, -0.076]), top = [near[0], near[1] + 0.012, v3(Q, [0, -0.1, 0])[2]], t0 = v3(W, [0, 0.044, -0.076]), b0 = v3(W, [0, -0.05, -0.1]), far = (k, w, r) => { const y1 = mix(t0[1], top[1], k ** 0.8), y0 = b0[1] - 0.02 * k, z = mix(t0[2], top[2], k); return fillet([[-w * 0.4, y0, r * 0.7], [w * 0.4, y0, r * 0.7], [w / 2, y1 - 0.05, 0.03], [w * 0.4, y1, r], [-w * 0.4, y1, r], [-w / 2, y1 - 0.05, 0.03]], r, 3).map(([x, y]) => [X + x, y, z]); };
  m.loft([o(0.02, 0.02, 0.006, 0, -0.066), o(0.112, 0.076, 0.024, -0.001, -0.066), o(0.12, 0.084, 0.028, -0.001, -0.0685), o(0.125, 0.089, 0.03, -0.002, -0.074)], PADS, { loop: true, hard: 50 }); m.loft([[0, 0.126, 0.03], [0.12, 0.15, 0.034], [0.3, 0.164, 0.036], [0.6, 0.17, 0.036], [0.92, 0.166, 0.034], [1, 0.156, 0.03]].map((a) => far(...a)), PADS, { loop: true, hard: 60 }); for (const s of [-1, 1]) m.sweep([[...v3(W, [s * 0.066, 0.034, -0.112]), 1], [...v3(W, [s * 0.092, 0.041, -0.109]), 0.78]], rrect(0.036, 0.03, 0.01, 2), RUBBER, { n: 2, cap: 0.002 }); // a boot where each stalk leaves it
  for (const s of [-1, 1]) { const at = (k) => [[0, 0.126], [0.12, 0.15], [0.3, 0.164], [0.6, 0.17], [0.92, 0.166]].reduce((a, b, i, L) => (i && k > L[i - 1][0] ? mix(L[i - 1][1], b[1], Math.min(1, (k - L[i - 1][0]) / (b[0] - L[i - 1][0]))) : a), 0.126); m.gap(m.trace((k, u) => [X + s * (at(k) / 2 - 0.0002), mix(t0[1], top[1], k ** 0.8) - 0.047 + u, mix(t0[2], top[2], k)], [[0.06, 0], [0.9, 0]], 12), 0.0018, { lift: 0.0008 }); } // where its two halves meet
  for (const s of [-1, 1]) { // lights on the right, wipers on the left: a neck, a fat ribbed barrel, a ring that turns, a flat end
    const at = (k) => [s * mix(0.05, 0.176, k), 0.032 + 0.05 * k, -0.112 + 0.014 * k], p = (k, r) => { const v = new THREE.Vector3(...at(k)).applyMatrix4(W); return [v.x, v.y, v.z, r]; }, sec = disc(0.0096, 14);
    m.sweep([p(0, 1), p(0.24, 0.9), p(0.4, 0.92)], sec, DARK, { n: 4, cap: 0 });
    if (s > 0) { m.sweep([p(0.36, 1), p(0.44, 1.12), p(0.7, 1.22)], sec, DARK, { n: 4 }); m.sweep([p(0.715, 1.08), p(0.73, 1.08)], sec, RUBBER, { n: 2, cap: 0 }); m.sweep([p(0.728, 1.3), p(0.98, 1.32)], disc(0.0096, 14).map(([a, b], i) => (i % 2 ? [a * 0.93, b * 0.93] : [a, b])), DARK, { n: 2, cap: 0.0016, hard: 30 }); } // the lamps: a ribbed end that turns
    else { m.sweep([p(0.36, 1), p(0.5, 1.12), p(0.8, 1.02)], sec, DARK, { n: 5 }); m.sweep([p(0.815, 0.9), p(0.83, 0.9)], sec, RUBBER, { n: 2, cap: 0 }); m.sweep([p(0.83, 1.12), p(1, 0.92)], sec, DARK, { n: 3, cap: 0.0028 }); } // the wipers: slimmer, a blunt tip
  }
  const K = on(W, 0.087, -0.004, -0.14, 0.1, 0.95); m.plate(on(K, 0, 0, 0.021, 0, Math.PI / 2 - 0.2, 0), rrect(0.024, 0.02, 0.008, 3), 0.0024, DARK, { bevel: 0.0008 }); m.turn(K, [[0.0175, -0.02, DARK], [0.0175, 0.004, DARK], [0.016, 0.0065, DARK], [0.0125, 0.0068, DARK], [0.012, 0.0055], [0.0105, 0.0062], [0.0001, 0.0062]], METAL, { seg: 20 }); m.plate(on(K, 0, 0, 0.0066, 0, 0, 0.5), rrect(0.0022, 0.012, 0.0008, 1), 0.0006, RUBBER, { bevel: 0.0002 });
}

// ---------------------------------------------------------------- the wheel. Local: z faces the driver, y is up the wheel
/** the pad seen from the front */
const PAD = fillet([[-0.049, -0.112, 0.008], [0.049, -0.112, 0.008], [0.116, -0.036, 0.018], [0.101, 0.0385, 0.012], [0.05, 0.0585, 0.05], [0, 0.0625, 0.06], [-0.05, 0.0585, 0.05], [-0.101, 0.0385, 0.012], [-0.116, -0.036, 0.018]], 0, 5), MID = [0, -0.022];
const DOME = [[1, -0.056], [1.004, -0.031], [0.996, -0.0272], [0.976, -0.0242], [0.94, -0.0215], [0.84, -0.0172], [0.66, -0.013], [0.42, -0.0102], [0.2, -0.0092], [0.002, -0.009]]; // how big, how high
/** how high the pad stands at x, y */
const padZ = (x, y) => { const dx = x - MID[0], dy = y - MID[1]; let k = 1; for (let i = 0, n = PAD.length; i < n; i++) { const a = PAD[i], b = PAD[(i + 1) % n], ax = a[0] - MID[0], ay = a[1] - MID[1], ex = b[0] - a[0], ey = b[1] - a[1], q = dx * ey - dy * ex; if (Math.abs(q) < 1e-12) continue; const t = (ax * ey - ay * ex) / q, u = (ax * dy - ay * dx) / q; if (t > 0 && u >= -1e-6 && u <= 1 + 1e-6) k = 1 / t; } for (let j = 2; j < DOME.length; j++) if (k >= DOME[j][0]) return mix(DOME[j][1], DOME[j - 1][1], Math.min(1, (k - DOME[j][0]) / (DOME[j - 1][0] - DOME[j][0]))); return DOME.at(-1)[1]; };

/** what a spoke is: v = -1..1 across, t = 0..1 out to the rim. Its edges run into the rim's own line, so it flares like something poured */
function spoke(R, p0, d0, a, { zm = [-0.036, -0.001], h = [0.0085, 0.0102] } = {}) {
  return (t, v, side = 1) => { const p = p0(v), d = d0(v), g = a(v), e = [Math.cos(g), Math.sin(g)], q = [e[0] * (R - 0.0045), e[1] * (R - 0.0045)], w = Math.abs(v) ** 2.2, f = Math.sign(v) * w, n = [e[0] * (1 - w) - e[1] * f, e[1] * (1 - w) + e[0] * f], L = Math.hypot(q[0] - p[0], q[1] - p[1]), ld = Math.hypot(...d), ln = Math.hypot(...n), k = 1 - t, b0 = k * k * k, b1 = 3 * k * k * t, b2 = 3 * k * t * t, b3 = t * t * t;
    const xy = [0, 1].map((i) => b0 * p[i] + b1 * (p[i] + (d[i] / ld) * L * 0.42) + b2 * (q[i] - (n[i] / ln) * L * 0.46) + b3 * q[i]); return [...xy, mix(zm[0], zm[1], ss(0.05, 1, t)) + side * mix(h[0], h[1], t) * Math.sqrt(Math.max(0, 1 - Math.abs(v) ** 3.4))]; };
}
export function wheel(w, D) {
  const R = D.rim, r = 0.0146, DEG = Math.PI / 180, sec = Array.from({ length: 12 }, (_, i) => { const a = (i / 12) * Math.PI * 2; return [Math.cos(a) * r, Math.sin(a) * r * 1.06]; });
  // the rim: holes from a little under the spokes to well above the hands, plain leather over the top and under
  const turn = (a) => { let q = a % (Math.PI * 2); if (q > Math.PI) q -= Math.PI * 2; return q > Math.PI / 2 ? Math.PI - q : q < -Math.PI / 2 ? -Math.PI - q : q; }, held = (a) => { const q = turn(a); return q > -37.4 * DEG && q < 47.4 * DEG; };
  rim(w, (a) => [Math.cos(a) * R, Math.sin(a) * R, 1 + 0.12 * Math.exp(-(((turn(a) - 0.68) / 0.2) ** 2))], sec, (a) => (held(a) ? HOLES : B), { n: 72, hard: 180 });
  const fat = (a) => 1 + 0.12 * Math.exp(-(((turn(a) - 0.68) / 0.2) ** 2)), skinAt = (a, q, up = 0) => { const k = r * fat(a) + up; return [Math.cos(a) * (R + Math.cos(q) * k), Math.sin(a) * (R + Math.cos(q) * k), Math.sin(q) * k * 1.06]; };
  for (const a of [-37.5, 47.5, 132.5, 217.5]) w.gap(Array.from({ length: 13 }, (_, i) => { const q = (i / 12) * Math.PI * 1.5 - 0.6, p = skinAt(a * DEG, q), m = skinAt(a * DEG, q, 1); return { p, n: new THREE.Vector3(m[0] - p[0], m[1] - p[1], m[2] - p[2]).normalize().toArray() }; }), 0.0008, { lift: 0.0002 }); // where two hides meet
  for (const [a, b, n] of [[21, 159, 46], [-116, -146, 12], [-34, -64, 12]]) w.seam(w.trace((t, k) => skinAt(t, Math.PI * 0.8 + k * 0.3), [[a * DEG, 0], [b * DEG, 0]], n), B, { two: false, w: 0.0075, lift: 0.0007 }); // sewn on the inside

  // the spokes
  const V = [-1, -0.97, -0.88, -0.7, -0.46, -0.2, 0.08, 0.34, 0.58, 0.78, 0.92, 0.98, 1], T = lin(0, 1, 11), lay = (f, slot, M) => w.loft(T.map((t) => [...V.map((v) => f(t, v, 1)), ...V.slice(1, -1).reverse().map((v) => f(t, v, -1))]), slot, { loop: true, hard: 75, M });
  const side = spoke(R, (v) => [mix(0.1, 0.092, (v + 1) / 2), mix(-0.04, 0.032, (v + 1) / 2)], (v) => [1, mix(-0.62, -0.24, (v + 1) / 2)], (v) => mix(-0.68, 0.34, (v + 1) / 2)), down = spoke(R, (v) => [v * 0.051, -0.102], (v) => [-v * 0.36, -1], (v) => -Math.PI / 2 + v * 0.56, { zm: [-0.034, -0.001] }), flip = mat4(0, 0, 0, 0, 0, 0, -1, 1, 1);
  lay(side, HOLES); lay(side, HOLES, flip); lay(down, B);
  // one oval key on each: a groove round it, a soft top
  { let best = [9]; const cx = 0.1395, cy = -0.0125; for (const t of lin(0.2, 0.9, 40)) for (const v of lin(-0.7, 0.7, 40)) { const q = side(t, v), d = Math.hypot(q[0] - cx, q[1] - cy); if (d < best[0]) best = [d, q[2], t, v]; } const [, z, t, v] = best, a = side(t - 0.06, v), b = side(t + 0.06, v), ry = -Math.atan2(b[2] - a[2], b[0] - a[0]);
    for (const s of [1, -1]) { const M = mat4(s * cx, cy, z, 0, s * ry, s * -0.12), oval = (k, e = 0) => Array.from({ length: 26 }, (_, i) => { const g = (i / 26) * Math.PI * 2; return [Math.cos(g) * (0.0205 * k + e), Math.sin(g) * (0.0112 * k + e)]; }); w.loft([[oval(1, 0.0022), -0.002], [oval(1, 0.0018), 0.0008], [oval(1, 0.0008), 0.0012], [oval(1), 0.0004]].map(([o, q]) => o.map(([x, y]) => [x, y, q])), RUBBER, { loop: true, M }); w.loft([[1, 0.0002], [0.965, 0.0004], [0.955, 0.0022], [0.9, 0.0031], [0.6, 0.0039], [0.01, 0.0042]].map(([k, q]) => oval(k).map(([x, y]) => [x, y, q])), A, { loop: true, M }); } }

  // the pad: one soft skin, the lines along which it would open, and a bare shield of its own leather below
  w.loft(DOME.map(([k, z]) => PAD.map(([x, y]) => [MID[0] + (x - MID[0]) * k, MID[1] + (y - MID[1]) * k, z])), PADS, { loop: true, hard: 60 });
  const f = (x, y) => [x, y, padZ(x, y)]; for (const s of [-1, 1]) w.gap(w.trace(f, [[s * 0.1085, -0.0035], [s * 0.084, -0.0015], [s * 0.061, -0.0035], [s * 0.0475, -0.0135], [s * 0.0425, -0.031], [s * 0.0405, -0.07], [s * 0.037, -0.1085]], 30), 0.0013, { lift: 0.0005 }); w.gap(w.trace(f, [[-0.0432, -0.0265], [0.0432, -0.0265]], 12), 0.0013, { lift: 0.0005 }); emblem(w, 'ryusei', mat4(0, 0.013, padZ(0, 0.013) - 0.0004, Math.atan((padZ(0, 0.025) - padZ(0, 0.001)) / 0.024)));
  w.turn(mat4(0, -0.004, 0), [[0.044, -0.068], [0.056, -0.06], [0.058, -0.046], [0.05, -0.04], [0.0001, -0.04]], DARK, { seg: 26 }); // the hub behind it
}

// ---------------------------------------------------------------- the hands. A bar along y through the origin, +x outside, +z to the driver, as in hands.js:
// the palm on the outside, four fingers round the back that show only their tips inside, the thumb over the front and hooked inside
export function fists(w, R, { grip = 0.24, r = 0.0148 } = {}) {
  const { GLOVE, STITCH } = S; return [1, -1].map((s) => { const M = mat4(s * Math.cos(grip) * R, Math.sin(grip) * R, 0, 0, 0, s * grip, s, 1, 1), h = new Parts();
    h.tube([[0.07, -0.088, 0.078, 0.021, 0.026], [0.06, -0.058, 0.056, 0.0215, 0.031], [0.0465, -0.024, 0.036, 0.021, 0.037], [0.0375, 0.001, 0.018, 0.0185, 0.0415], [0.033, 0.005, 0.003, 0.0165, 0.0415], [0.028, 0.005, -0.012, 0.0125, 0.0395], [0.022, 0.005, -0.02, 0.006, 0.036]], GLOVE, 13, 16, 0.8);
    for (let k = 0; k < 4; k++) { const y = 0.0365 - k * 0.0208, q = [0.0106, 0.0112, 0.0108, 0.0096][k]; // rooted in the palm behind the bar
      h.tube([[0.03, y, -0.004, q * 1.1, q * 1.12], [0.024, y, -0.019, q * 1.1, q * 1.08], [0.008, y, -0.0278, q, q * 1.04], [-0.01, y - 0.0005, -0.0252, q * 0.96, q * 1.02], [-0.0222, y - 0.001, -0.014, q * 0.93, q], [-0.0262, y - 0.0012, 0.0005, q * 0.88, q * 0.97], [-0.0232, y - 0.0015, 0.0128, q * 0.76, q * 0.86], [-0.0205, y - 0.0015, 0.0172, q * 0.45, q * 0.5], [-0.0195, y - 0.0015, 0.0186, 0.0004, 0.0004]], GLOVE, 12, 8); }
    h.tube([[0.046, -0.044, 0.05, 0.019, 0.02], [0.036, -0.022, 0.0445, 0.0168, 0.0178], [0.0225, -0.003, 0.0375, 0.0136, 0.0142], [0.0085, 0.0125, 0.031, 0.0116, 0.012], [-0.005, 0.0255, 0.0262, 0.0108, 0.0112], [-0.0155, 0.0355, 0.0205, 0.0095, 0.0098], [-0.0205, 0.0405, 0.0165, 0.0062, 0.0064], [-0.022, 0.042, 0.0152, 0.0004, 0.0004]], GLOVE, 13, 10);
    h.tube([[0.063, -0.073, 0.067, 0.0262, 0.0302], [0.066, -0.08, 0.072, 0.0272, 0.0315], [0.078, -0.104, 0.091, 0.029, 0.034]], RUBBER, 5, 14, 0.85); h.tube([[0.0685, -0.0855, 0.0762, 0.0285, 0.0328], [0.0702, -0.0888, 0.0787, 0.0286, 0.033]], STITCH, 2, 14, 0.85);
    const d = 0.0158 - r; for (let i = 0; i < h.c; i++) { const x = h.p[i * 3], z = h.p[i * 3 + 2], q = Math.hypot(x, z) || 1, k = (q - d * ss(0.075, 0.03, q)) / q; h.p[i * 3] *= k; h.p[i * 3 + 2] *= k; }
    w.join(h, M); return new THREE.Vector3(0.08, -0.106, 0.094).applyMatrix4(M); });
}

// ---------------------------------------------------------------- what is drawn on them: black faces, white figures, red needles, a warm lamp behind it all
const INK = '#eceae4', DULL = '#a9a6a0', FACE = '#0d0e10', NEEDLE = '#ff3a26', RED = '#e8281e', BLUE = '#79cfff', FIG = '"Helvetica Neue", Arial, sans-serif', DEG = Math.PI / 180;
/** a round face. a0 = where its scale begins, sp = how far it runs (degrees, clockwise from three o'clock), n = steps, fine = strokes to a step */
function plain(ui, [X, Y, q], { a0, sp, n, fine, of, size, at = 0.68, red = 2, len = [0.13, 0.07], w = [0.024, 0.011], edge = 0.965, ring = null, tail = 0.15 }) {
  const { g, T, arc, line } = ui, r = q / 2, x = X + r, y = Y + r; g.fillStyle = FACE; g.fillRect(X, Y, q, q); const G = g.createRadialGradient(x, y, r * 0.15, x, y, r); G.addColorStop(0, 'rgba(255,226,196,.05)'); G.addColorStop(0.7, 'rgba(255,226,196,.075)'); G.addColorStop(1, 'rgba(255,226,196,0)'); g.fillStyle = G; g.fillRect(X, Y, q, q);
  if (red < 1) arc(x, y, r * (edge - len[0] * 0.5), (a0 + sp * red) * DEG, (a0 + sp) * DEG, r * len[0], RED); if (ring) arc(x, y, r * 0.965, 0, 7, r * 0.05, ring);
  for (let i = 0; i <= n * fine; i++) { const a = (a0 + (sp * i) / (n * fine)) * DEG, big = i % fine === 0, half = !big && fine % 2 === 0 && i % (fine / 2) === 0, c = Math.cos(a), s = Math.sin(a), l = big ? len[0] : half ? mix(len[0], len[1], 0.45) : len[1]; line(x + c * r * (edge - l), y + s * r * (edge - l), x + c * r * edge, y + s * r * edge, (big ? w[0] : w[1]) * r, big || half ? INK : DULL); if (big) { const t = of(i / fine); if (t !== '') T(t, x + c * r * at, y + s * r * at * 0.99, r * size, INK, 'center', 400, FIG); } }
  return (v, k = 1) => { const a = (a0 + sp * ui.clamp(v, -0.012, 1.02)) * DEG, c = Math.cos(a), s = Math.sin(a), p = (u, t) => g.lineTo(x + c * u - s * t, y + s * u + c * t); g.save(); g.shadowColor = 'rgba(0,0,0,.8)'; g.shadowBlur = 5; g.shadowOffsetY = 3; g.fillStyle = NEEDLE; g.beginPath(); p(-r * tail, -r * 0.034 * k); p(r * 0.85, -r * 0.016 * k); p(r * 0.875, 0); p(r * 0.85, r * 0.016 * k); p(-r * tail, r * 0.034 * k); g.fill(); g.restore(); g.fillStyle = '#141416'; g.beginPath(); g.arc(x, y, r * 0.115, 0, 7); g.fill(); arc(x, y, r * 0.115, 0, 7, r * 0.012, 'rgba(255,255,255,.16)'); };
}
export function face(ui, d) {
  const { g, T, box, arc, line, clamp, hot } = ui, now = hot(d), mph = d.unit === 'mph'; g.fillStyle = '#070708'; g.fillRect(0, 0, 1024, 256);
  { // the revs: red from eight. Below the middle a dark window with the gear in it; the window lights up when it is time to change
    const c = 116, go = plain(ui, REVS, { a0: 121.5, sp: 297, n: 9, fine: 10, of: String, size: 0.185, at: 0.72, red: 8 / 9, len: [0.11, 0.055] }); T('x1000r/min', c, c - 42, 13, DULL, 'center', 500, FIG); go((d.rpm * 8.6) / 9); box(c - 23, c + 24, 46, 54, now || '#050506'); T(String(d.gear), c, c + 53, 62, now ? '#0b0b0c' : '#ffb45c', 'center', 700); }
  { // the speed, and once more in the window where the miles are counted
    const x = 232 + 116, c = 116, go = plain(ui, SPEED, { a0: 130.5, sp: 279, n: 9, fine: 10, of: (i) => String(i * (mph ? 30 : 50)), size: 0.135, at: 0.71, len: [0.09, 0.05], w: [0.022, 0.011], tail: 0.12 }); T(d.unit, x, c - 36, 16, DULL, 'center', 500, FIG); box(x - 38, c + 28, 72, 42, '#050506'); T(String(d.speed), x + 31, c + 50, 46, '#ffb45c', 'right', 700); go(d.speed / (mph ? 270 : 450)); }
  { // what is left in the bottle, like a fuel gauge
    const [X, Y, q] = SMALL[0], x = X + q / 2, y = Y + q / 2, on = d.nosOn, go = plain(ui, SMALL[0], { a0: 135, sp: 230, n: 4, fine: 2, of: (i) => ['E', '', '', '', 'F'][i], size: 0.3, at: 0.6, len: [0.2, 0.13], w: [0.045, 0.024], ring: on ? BLUE : null }); T('NITRO', x + 3, y + 49, 14, on ? BLUE : DULL, 'center', 600, FIG); go(d.nos, 1.8); }
  { // the turbos
    const [X, Y, q] = SMALL[1], x = X + q / 2, y = Y + q / 2, go = plain(ui, SMALL[1], { a0: 135, sp: 230, n: 4, fine: 2, of: (i) => ['0', '', '1', '', '2'][i], size: 0.3, at: 0.6, red: 0.88, len: [0.2, 0.13], w: [0.045, 0.024] }); T('BOOST', x + 3, y + 49, 14, DULL, 'center', 600, FIG); go(d.load, 1.8); }
  { // how warm the tyres are: its scale is an arch, so all of it shows over the wheel
    const [X, Y, q] = SMALL[2], x = X + q / 2, y = Y + q / 2, col = d.tyre > 0.85 ? '#ff5a4a' : d.tyre < 0.3 ? BLUE : INK, go = plain(ui, SMALL[2], { a0: 190, sp: 160, n: 4, fine: 2, of: (i) => ['C', '', '', '', 'H'][i], size: 0.36, at: 0.56, red: 0.85, len: [0.2, 0.13], w: [0.045, 0.024] }); T('TYRE', x, y + 25, 15, col, 'center', 600, FIG); go(d.tyre, 1.8); }
  // the lamps in their slots: asleep until there is something to say
  const lamp = ([X, Y, w, h], list) => { box(X, Y, w, h, '#0a0a0b'); list.forEach(([t, lit, col], i) => { const x = X + (w * (i + 0.5)) / list.length + (i ? -5 : 5); if (!lit) return; box(X + (w * i) / list.length + 3, Y + 5, w / list.length - 6, h - 10, col); T(t, x, Y + h / 2 + 1, t.length > 4 ? 17 : 21, '#0b0b0c', 'center', 700, FIG); }); };
  lamp(LAMPS[0], [['N\u2082O', d.nosOn, BLUE], ['TYRE', d.tyre > 0.85, '#ff9a2e']]); lamp(LAMPS[1], [['BRAKE', d.brake > 0.05, RED], ['SHIFT', !!now, now || RED]]);
  { // the air: from cold to warm, where it blows, how hard
    const q = AIR[2], y = AIR[1] + q / 2, at = (k) => AIR[0] + k * q + q / 2; for (let i = 0; i < 24; i++) { const t = i / 23, a = Math.PI * (0.78 + 1.44 * t); arc(at(0), y, q * 0.4, a - 0.11, a + 0.11, 5, t < 0.5 ? `rgb(${Math.round(mix(50, 150, t * 2))},${Math.round(mix(112, 130, t * 2))},${Math.round(mix(222, 170, t * 2))})` : `rgb(${Math.round(mix(150, 226, t * 2 - 1))},${Math.round(mix(130, 42, t * 2 - 1))},${Math.round(mix(170, 34, t * 2 - 1))})`); }
    for (let i = 0; i < 5; i++) { const a = Math.PI * (0.78 + 0.36 * i), c = Math.cos(a), s = Math.sin(a), px = at(1) + c * q * 0.4, py = y + s * q * 0.4; line(px - c * 4, py - s * 4, px + c * 4, py + s * 4, 3.2, i ? INK : BLUE); if (i < 4) line(at(1) + Math.cos(a + 0.565) * q * 0.38, y + Math.sin(a + 0.565) * q * 0.38, at(1) + Math.cos(a + 0.565) * q * 0.43, y + Math.sin(a + 0.565) * q * 0.43, 1.6, DULL); T(String(i), at(2) + c * q * 0.4, y + s * q * 0.4, 13, INK, 'center', 700, FIG); } }
  { // the radio: the song in amber, no longer than the hand on the wheel leaves free, and the lights that move with it
    const [x, y, wd, h] = DECK; box(x, y, wd, h, '#0b0705'); const name = d.track || 'Radio'; let size = 47; g.font = `700 ${size}px ${ui.F}`; const need = g.measureText(name).width; if (need > 268) size = Math.max(28, (size * 268) / need); g.save(); g.beginPath(); g.rect(x + 8, y, wd - 16, h); g.clip(); T(name, x + 12, y + 27, size, '#ffa040', 'left', 700); T(SAY[d.radio] || SAY.off, x + 12, y + 65, 32, '#d08542', 'left', 600); g.restore();
    const Lv = d.levels, n = 30; for (let i = 0; i < n; i++) { const q = Lv ? Lv[Math.floor((i / n) * Lv.length)] : 0, up = Math.max(1, Math.round(q * 4)); for (let j = 0; j < 4; j++) box(x + 12 + i * 12.1, y + h - 8 - j * 7, 9, 4.6, j < up ? (j > 2 ? RED : '#ff8a2c') : 'rgba(255,130,40,.12)'); } }
}
