// VESPERA 12: what the driver holds and what he reads. A round black leather wheel on three plain flat spokes, two almost level and one straight down, each sleeved in leather where
// it runs into the rim, and a bare domed disc in the hub. Behind it a square column box, and in the hood two big dials and two small ones between them, all orange red on black, each
// in a square plate of its own. For the ladder under the middle vents: a radio, two small dials, and the panel with the clock and the counters.
// Each block takes the place it goes to: cluster(m, scr, M), column(m, D), wheel(w, D), radio / gauges / counters(m, scr, M). face(ui, d) paints them all.
import { THREE, S, area, mat4, on, lin, ss, clamp, fillet, rrect, disc, panel, screen } from './kit.js';
import { rim } from './fittings.js';
import { hands } from './hands.js';
import { SAY } from './dials.js';

const { SOFT, GLOSS, METAL, RUBBER, ACCENT, DARK } = S, CHROME = S.A, PI = Math.PI, P2 = PI / 2;
/** where things lie on the canvas. The rev counter stays on the side of the car's middle, the speed next to the door */
const REVS = [0, 0, 256, 256], SPEED = [256, 0, 256, 256], NITRO = [514, 0, 122, 122], TYRES = [514, 126, 122, 122], RADIO = [640, 0, 384, 112], COUNT = [640, 116, 164, 140], OILT = [806, 116, 108, 108], FUEL = [916, 116, 108, 108];
/** how big the field with the dials is: the hood goes round this */
export const FIELD = [0.392, 0.136];
/** the back of the hood, by the wheel in front of it */
export const clusterAt = (D) => mat4(D.wheel[0], D.wheel[1] + 0.1485, D.wheel[2] - 0.328, -0.06);

// ---------------------------------------------------------------- the dials
/** a dial let into its plate: the face lies deep, a dark cone and a thin turned ring round it */
function well(m, scr, M, r, uv, seg = 44, deep = 0.0052) {
  panel(scr, on(M, 0, 0, -deep + 0.0004), r * 2.02, r * 2.02, area(...uv), 0, r * 1.01);
  m.turn(M, [[r * 0.985, -deep], [r * 1.0, 0.0002], [r + 0.0012, 0.0012], [r + 0.0027, -0.0003]].reverse(), RUBBER, { seg, hard: 34 });
}
/** a square black plate with one round hole in it */
const tile = (m, M, x, y, w, h, r) => m.plate(on(M, x, y, 0), rrect(w, h, 0.0012, 2), 0.0062, DARK, { bevel: 0.0007, holes: [disc(r + 0.0012, r > 0.05 ? 44 : 28)] });
/** the four dials. M = the middle of the field, z to the driver, h = how high the plates are (all four together are 2.69 times as wide). ends = a plain strip at each side, for a hood that is wider */
export function cluster(m, scr, M, h = FIELD[1], ends = true) {
  const k = h / 0.136, big = 0.1455 * k, sm = 0.0705 * k, g = 0.0022, X = sm / 2 + g + big / 2, H = (h - g) / 2, Q = on(M, 0, 0, 0.001), W = FIELD[0] * k, E = W / 2 - (X + big / 2 + g), r0 = 0.0628 * k, r1 = 0.0292 * k;
  m.plate(on(M, 0, 0, -0.0052), rrect(ends ? W + 0.022 : X * 2 + big + 0.004, h + (ends ? 0.014 : 0.004), 0.002, 2), 0.002, GLOSS, { bevel: 0.0004 }); // black behind everything
  for (const [x, y, w, q, r, uv] of [[-X, 0, big, h, r0, REVS], [X, 0, big, h, r0, SPEED], [0, H / 2 + g / 2, sm, H, r1, NITRO], [0, -H / 2 - g / 2, sm, H, r1, TYRES]]) { tile(m, Q, x, y, w, q, r); well(m, scr, on(Q, x, y, 0), r, uv, r > 0.05 ? 44 : 28); }
  if (ends) for (const s of [-1, 1]) m.plate(on(Q, s * (W / 2 - E / 2 + 0.0045), 0, -0.0012), rrect(E + 0.009, h + 0.01, 0.0012, 1), 0.004, RUBBER, { bevel: 0.0006 });
}

// ---------------------------------------------------------------- what goes into the bays of the ladder, 0.134 wide. M = the middle of the front of each. They need 4 mm of room behind it
/** a small square key */
const push = (m, M, w, h) => m.plate(on(M, 0, 0, 0.0024), rrect(w, h, 0.0008, 1), 0.0024, DARK, { bevel: 0.0006 });
/** the set: a glass as wide as the bay, six keys and a knob each side under it. 0.052 high */
export function radio(m, scr, M) {
  m.plate(M, rrect(0.134, 0.052, 0.002, 2), 0.004, DARK, { bevel: 0.0008 }); screen(m, scr, on(M, 0, 0.0056, 0.0014), 0.126, 0.03675, area(...RADIO), { t: 0.0007, d: 0.003, r: 0.0011, frame: DARK, rim: 0.001 });
  for (let k = 0; k < 6; k++) push(m, on(M, (k - 2.5) * 0.0162, -0.0202, 0), 0.0148, 0.0062); m.face(on(M, -2.5 * 0.0162, -0.0202, 0.0026), rrect(0.0055, 0.0014, 0), ACCENT); // one of them is lit
  for (const s of [-1, 1]) m.turn(on(M, s * 0.0585, -0.0201, 0), [[0.005, 0], [0.0046, 0.001], [0.0043, 0.0088], [0.0036, 0.0096], [0.0001, 0.0096]], DARK, { seg: 14 });
}
/** oil and fuel, side by side. 0.052 high */
export function gauges(m, scr, M) {
  const X = 0.0325; m.plate(M, rrect(0.134, 0.052, 0.0015, 2), 0.0036, DARK, { bevel: 0.0007, holes: [-X, X].map((x) => disc(0.0232, 28).map(([a, b]) => [a + x, b])) }); m.plate(on(M, 0, 0, -0.0037), rrect(0.132, 0.05, 0.001, 1), 0.001, GLOSS, { bevel: 0.0003 });
  [[-X, OILT], [X, FUEL]].forEach(([x, uv]) => well(m, scr, on(M, x, 0, 0), 0.0222, uv, 28, 0.0034));
}
/** the clock in its dark red window, under it the long counter and the short one; at the right three buttons in a column and two knobs. 0.084 high */
export function counters(m, scr, M) {
  m.plate(M, rrect(0.134, 0.084, 0.0015, 2), 0.004, DARK, { bevel: 0.0007 }); panel(scr, on(M, -0.02, 0, 0.0004), 0.0867, 0.074, area(...COUNT)); m.bezel(on(M, -0.02, 0, 0.001), rrect(0.0885, 0.0758, 0.0012, 2), 0.001, 0.0012, DARK, { lip: 0.0009, bevel: 0.0002 });
  for (let k = 0; k < 3; k++) push(m, on(M, 0.0455, 0.0305 - k * 0.0098, 0), 0.0108, 0.0066);
  for (const y of [-0.0095, -0.0275]) { m.turn(on(M, 0.0455, y, 0), [[0.0068, 0.0004], [0.005, 0.001], [0.0046, 0.0092], [0.004, 0.0098], [0.0001, 0.0098]], DARK, { seg: 14 }); m.face(on(M, 0.0455, y + 0.0016, 0.01), rrect(0.0008, 0.0042, 0), METAL); }
}

// ---------------------------------------------------------------- the column: a box with square edges, its flat top showing over the hub. A stalk to each side with a small flat end, a short one under the left, the lock at the right
export function column(m, D) {
  const [X, wy, wz] = D.wheel, C = on(mat4(X, wy, wz, -D.tilt), 0, 0, -0.03), at = (x, y, z) => new THREE.Vector3(x, y, z).applyMatrix4(C).toArray(); // C: the hub, z towards the driver
  const box = (k) => fillet([[-0.0365 * k, -0.034 * k], [0.0365 * k, -0.034 * k], [0.0375 * k, 0.0445], [-0.0375 * k, 0.0445]], 0.0028, 2);
  m.loft([[0.93, -0.024], [0.985, -0.0245], [1, -0.027], [1, -0.075], [1.02, -0.17], [1.03, -0.28]].map(([k, z]) => box(k).map(([a, b]) => at(a * (k < 1 ? k : 1), k < 1 ? b * k + 0.001 : b, z))), RUBBER, { loop: true, hard: 40 }); m.face(on(C, 0, 0, -0.0241), box(0.925).map(([a, b]) => [a, b * 0.93]), RUBBER);
  for (const q of [-1, 1]) m.loft([[-0.03, 0.0006], [-0.18, 0.0006]].map(([z, d]) => [[q * (0.0372 + d), 0.0055, z], [q * (0.0372 + d), 0.0067, z]].map((p) => at(...p))), GLOSS); // the joint between its two halves
  // the stalks: thin black rods. The paddle at the end is as big as the top of a thumb and has its mark in white
  const stalk = (p, a, w, h, mark) => { m.sweep(p.map((q) => [...at(...q), 1]), disc(0.0034, 7), DARK, { n: 3 }); const K = on(C, ...p[p.length - 1], 0, 0, a), o = fillet([[-w * 0.5, -h * 0.4], [w * 0.5, -h / 2], [w * 0.5, h / 2], [-w * 0.5, h * 0.4]], 0.0022, 3); m.plate(on(K, 0, 0, 0.0042), o, 0.0078, DARK, { bevel: 0.0013 });
    if (mark) for (const q of [-1, 1]) m.face(on(K, q * 0.0042, 0, 0.0045), q > 0 ? [[-0.0022, -0.003], [0.0036, 0], [-0.0022, 0.003]] : [[0.0022, 0.003], [-0.0036, 0], [0.0022, -0.003]], METAL); else for (const q of [-1, 0, 1]) m.face(on(K, q * 0.0042, 0, 0.0045), rrect(0.0011, 0.0058, 0), METAL); };
  stalk([[-0.034, -0.012, -0.05], [-0.09, -0.018, -0.046], [-0.143, -0.022, -0.044]], 0.02, 0.031, 0.0135, true); stalk([[-0.03, -0.024, -0.075], [-0.07, -0.046, -0.074], [-0.108, -0.066, -0.072]], 0.36, 0.026, 0.0115, false); stalk([[0.034, 0.006, -0.05], [0.08, 0.02, -0.046], [0.128, 0.036, -0.044]], 0.3, 0.031, 0.0135, false);
  // the lock, with the key in it and a strap of leather on the ring
  { const L = on(C, 0.052, -0.036, -0.032, 0.15, 0.35); m.turn(L, [[0.0175, -0.06], [0.0185, -0.01], [0.0182, -0.001], [0.0165, 0.001], [0.0135, 0.001], [0.0128, -0.001, CHROME], [0.0105, 0.0004, CHROME], [0.0001, 0.0004, CHROME]], RUBBER, { seg: 18 }); m.plate(on(L, 0, 0, 0.0095), rrect(0.0022, 0.0086, 0.0005, 1), 0.0095, CHROME, { bevel: 0.0004 }); m.plate(on(L, 0, -0.001, 0.031, 0, P2, 0), rrect(0.0215, 0.0195, 0.006, 3), 0.0032, DARK, { bevel: 0.0008 });
    const a = new THREE.Vector3(0, -0.011, 0.034).applyMatrix4(L); m.sweep([[a.x, a.y, a.z, 0.5], [a.x + 0.001, a.y - 0.02, a.z + 0.002, 1], [a.x + 0.003, a.y - 0.055, a.z, 1.05]], rrect(0.017, 0.0032, 0.001, 1), RUBBER, { n: 6, up: [0, 0, 1] }); }
}

// ---------------------------------------------------------------- the wheel. Local: z faces the driver, y is up the wheel. Gives back where the wrists are
export function wheel(w, D) {
  const R = D.rim, r = 0.0152, deep = 0.03, up = 0.15, arms = [up, PI - up, -P2], x0 = 0.034, x1 = R * 0.635, zc = (x) => -deep + (deep - 0.001) * clamp((x - 0.04) / (R - 0.04), 0, 1);
  rim(w, (a) => [Math.cos(a) * R, Math.sin(a) * R, 1], disc(r, 14), SOFT, { n: 60, hard: 180 }); // round all the way, the same thickness everywhere
  // sewn along the inside of the rim, between the sleeves
  { const inner = (a, k) => { const q = PI * 0.85 + k * 0.12, e = r * 1.01; return [Math.cos(a) * (R + Math.cos(q) * e), Math.sin(a) * (R + Math.cos(q) * e), Math.sin(q) * e]; }, c = 0.165; for (const [a, b, n] of [[up + c, PI - up - c, 34], [PI - up + c, PI * 1.5 - c, 18], [PI * 1.5 + c, PI * 2 + up - c, 18]]) w.seam(w.trace(inner, [[a, 0], [b, 0]], n), SOFT, { two: false, w: 0.006, lift: 0.001 }); }
  // a spoke: flat black metal, broad at the hub and drawn in towards the middle. No holes
  const half = (x) => 0.0158 + 0.0105 * clamp((0.112 - x) / 0.078, 0, 1) ** 1.55, xs = lin(x0, x1 + 0.006, 9), o = [...xs.map((x) => [x, -half(x)]), ...xs.slice().reverse().map((x) => [x, half(x)])], tilt = Math.atan2(deep - 0.001, R - 0.04);
  // its sleeve: leather pulled over the outer third, folded in at its end, growing thicker and running out into the rim in a soft web
  const T = [[x1 - 0.0002, 0.0157, 0.0028], [x1, 0.0166, 0.0037], [x1 + 0.0014, 0.0174, 0.0045], [R - 0.034, 0.0181, 0.0069], [R - 0.023, 0.0202, 0.0086], [R - 0.0165, 0.0238, 0.0101], [R - 0.0115, 0.0288, 0.0112], [R - 0.0065, 0.035, 0.0112], [R - 0.001, 0.042, 0.0095]];
  for (const a of arms) { const M = mat4(0, 0, 0, 0, 0, a), P = on(M, 0.04, 0, -deep, 0, -tilt); w.plate(P, o.map(([x, y]) => [(x - 0.04) / Math.cos(tilt), y]), 0.0042, DARK, { bevel: 0.0009 });
    w.loft(T.map(([x, b, t]) => rrect(b * 2, t * 2, Math.min(t * 0.92, 0.009), 3).map(([u, v]) => [x, u, zc(x) - 0.0018 * (1 - ss(x1, R - 0.02, x)) + v])), SOFT, { loop: true, M, hard: 60 }); }
  // the hub: a round black pad, a groove, a black ring, and in the middle a plain domed disc
  w.turn(mat4(0, 0, -deep), [[0.031, -0.03, RUBBER], [0.037, -0.012, RUBBER], [0.0436, -0.003], [0.0449, 0.0045], [0.0428, 0.0086], [0.0385, 0.0102], [0.0308, 0.0104], [0.0296, 0.0068, DARK], [0.0282, 0.0068, DARK], [0.0272, 0.0106, DARK], [0.0226, 0.0111, DARK], [0.0217, 0.009, DARK], [0.0213, 0.0104, ACCENT], [0.0192, 0.0121, ACCENT], [0.012, 0.0138, ACCENT], [0.0001, 0.0144, ACCENT]], SOFT, { seg: 32, hard: 34 });
  return hands(w, R, { r, grip: 0.22 });
}

// ---------------------------------------------------------------- the faces. Everything is one orange red on black. The figures are square and lean over, each drawn in one stroke
const INK = '#f5562c', LIT = '#ff7a45', FAINT = 'rgba(245,86,44,.16)', FACE = '#0a0a0c', BAND = '#141519', A0 = PI * 0.795, SP = PI * 1.41;
const FIG = { 0: [[0, 0], [1, 0], [1, 2], [0, 2], [0, 0]], 1: [[1, 0], [1, 2]], 2: [[0, 0], [1, 0], [1, 1], [0, 1], [0, 2], [1, 2]], 3: [[0, 0], [1, 0], [1, 1], [0.3, 1], [1, 1], [1, 2], [0, 2]], 4: [[0, 0], [0, 1], [1, 1], [1, 0], [1, 2]], 5: [[1, 0], [0, 0], [0, 1], [1, 1], [1, 2], [0, 2]], 6: [[1, 0], [0, 0], [0, 2], [1, 2], [1, 1], [0, 1]], 7: [[0, 0], [1, 0], [1, 2]], 8: [[0, 1], [0, 0], [1, 0], [1, 2], [0, 2], [0, 1], [1, 1]], 9: [[1, 1], [0, 1], [0, 0], [1, 0], [1, 2], [0, 2]], R: [[0, 2], [0, 0], [1, 0], [1, 1], [0, 1], [1, 2]], N: [[0, 2], [0, 0], [1, 2], [1, 0]] };
/** figures h high round the point x, y */
function figs(g, s, x, y, h, col, w = h * 0.145, wide = 0.52) {
  const b = h * wide, gap = h * 0.22, lean = 0.13, n = s.length, wid = (c) => (c === '1' ? 0.42 : c === ':' ? 0.5 : 1) * b, all = [...s].reduce((q, c) => q + wid(c), 0) + (n - 1) * gap; let X = 0; g.save(); g.translate(x - all / 2, y); g.transform(1, 0, -lean, 1, 0, 0); g.beginPath();
  for (let k = 0; k < n; X += wid(s[k]) + gap, k++) { const p = FIG[s[k]]; if (p) p.forEach(([u, v], i) => (i ? g.lineTo : g.moveTo).call(g, X + (s[k] === '1' ? 0.21 : u) * b, (v - 1) * h * 0.5)); else if (s[k] === ':') for (const v of [-0.22, 0.22]) { g.moveTo(X + b * 0.25, v * h - w * 0.1); g.lineTo(X + b * 0.25, v * h + w * 0.1); } }
  g.strokeStyle = col; g.lineWidth = w; g.lineJoin = 'round'; g.lineCap = 'round'; g.stroke(); g.lineCap = 'butt'; g.lineJoin = 'miter'; g.restore();
}
/** a big one: v = 0..1 along the scale, n long marks with a figure at each, sub short ones between */
function dial(ui, [X, Y], v, n, sub, lab, { red = 0, size = 19, word = '', ring = null } = {}) {
  const { g, T, arc, line } = ui, x = X + 128, y = Y + 128, r = 126, at = (k) => A0 + SP * k; g.fillStyle = FACE; g.fillRect(X, Y, 256, 256);
  // the dark band across the foot of the dial, where the lamps are
  g.fillStyle = ring ? (ring === '#ff2a30' ? '#4a0f0b' : '#0d3a4c') : BAND; g.beginPath(); g.moveTo(x - 109, y + 72); g.quadraticCurveTo(x - 104, y + 59, x - 84, y + 58); g.quadraticCurveTo(x, y + 52, x + 84, y + 58); g.quadraticCurveTo(x + 104, y + 59, x + 109, y + 72); g.arc(x, y, r + 4, 0.55, PI - 0.55); g.fill();
  if (red) { arc(x, y, r - 11, at(red), at(1), 9, '#ff3f28'); line(x + Math.cos(at(1)) * (r - 6), y + Math.sin(at(1)) * (r - 6), x + Math.cos(at(1)) * (r - 26), y + Math.sin(at(1)) * (r - 26), 5, INK); }
  for (const big of [0, 1]) { g.beginPath(); for (let i = 0; i <= n * sub; i++) { if ((i % sub === 0) !== !!big) continue; const a = at(i / (n * sub)), c = Math.cos(a), s = Math.sin(a), out = red && i / (n * sub) > red ? r - 6 : r - 7, l = big ? 21 : 15; g.moveTo(x + c * out, y + s * out); g.lineTo(x + c * (out - l), y + s * (out - l)); } g.strokeStyle = INK; g.lineWidth = big ? 4.6 : 2.6; g.stroke(); }
  for (let i = 0; i <= n; i++) { const a = at(i / n), t = String(lab(i)), k = r - 32 - size * 0.5, half = (t.length * 0.52 + (t.length - 1) * 0.22) * size * 0.5; figs(ui.g, t, x + Math.cos(a) * (k - half * 0.8 * Math.abs(Math.cos(a)) ** 0.85), y + Math.sin(a) * k, size, INK); }
  T('electronic', x + 1, y - 31, 12, INK, 'center', 600); T(word, x + 2, y + 34, 18, INK, 'center', 700);
  const a = at(clamp(v, 0, 1.01)), c = Math.cos(a), s = Math.sin(a); line(x - c * 13, y - s * 13, x + c * (r - 33), y + s * (r - 33), 8.5, '#ff5426'); line(x + c * 4, y + s * 4, x + c * (r - 34), y + s * (r - 34), 3, '#ff8a5a'); // a straight bar, no cap over its middle
  if (ring) arc(x, y, r - 2, 0, 7, 7, ring);
}
/** the small lamps in the band: a dim ring with a sign in it */
const lamp = (ui, x, y, on_, sign) => { const { g, arc, line } = ui, c = on_ || 'rgba(190,200,215,.36)'; arc(x, y, 9.5, 0, 7, 1.8, c); g.fillStyle = 'rgba(160,170,190,.08)'; g.beginPath(); g.arc(x, y, 9.5, 0, 7); g.fill(); if (sign === 0) { line(x - 5, y, x + 5, y, 2, c); line(x, y - 4, x, y + 4, 2, c); } else if (sign === 1) { arc(x, y, 4, 0.6, 5.6, 2, c); } else if (sign === 2) { line(x - 4, y + 3, x + 4, y + 3, 2, c); line(x - 3, y - 3, x + 3, y - 3, 2, c); line(x - 3, y - 3, x - 3, y + 3, 2, c); line(x + 3, y - 3, x + 3, y + 3, 2, c); } else line(x, y - 5, x, y + 3, 2.4, c); };
/** a small one: marks in a flat bow at the top, three figures in a row, a needle that comes up from below, a sign or a word under it */
function small(ui, [X, Y, W], v, labs, sign, { col = INK, ndl = '#ff5426', say = null, size = 15, high = false } = {}) {
  const { g, T, line } = ui, k = W / 122, x = X + W / 2, y = Y + W / 2, py = y + (high ? 36 : 26) * k, R = 76 * k, open = 0.86, at = (q) => -P2 + (q - 0.5) * 2 * open; g.fillStyle = FACE; g.fillRect(X, Y, W, W);
  for (let i = 0; i <= 8; i++) { const a = at(i / 8), c = Math.cos(a), s = Math.sin(a), big = i % 4 === 0, R0 = R * (1 - 0.1 * Math.abs(i / 4 - 1)); line(x + c * R0, py + s * R0, x + c * (R0 - (big ? 15 : 10) * k), py + s * (R0 - (big ? 15 : 10) * k), (big ? 4 : 2.4) * k, INK); }
  labs.forEach((t, i) => figs(g, t, x + (i - 1) * 35 * k, y + (high ? 6 : 0) - (i === 1 ? 7 : 3) * k, size * k, INK, Math.max(1.6, size * k * 0.14)));
  const a = at(clamp(v, 0, 1)), c = Math.cos(a), s = Math.sin(a); line(x + c * 13 * k, py + s * 13 * k, x + c * (R - 12 * k), py + s * (R - 12 * k), 6 * k, ndl); if (say) T(say, x, high ? y - 48 * k : y + 33 * k, (high ? 16 : 18) * k, col, 'center', 700); else sign(g, x, y + 32 * k, k, col, line);
}
const PUMP = (g, x, y, k, col, line) => { g.fillStyle = col; g.fillRect(x - 8 * k, y - 8 * k, 11 * k, 17 * k); g.fillStyle = FACE; g.fillRect(x - 6 * k, y - 6 * k, 7 * k, 5 * k); line(x + 5 * k, y - 6 * k, x + 8 * k, y - 2 * k, 2 * k, col); line(x + 8 * k, y - 2 * k, x + 8 * k, y + 7 * k, 2 * k, col); };
const CAN = (g, x, y, k, col, line) => { g.fillStyle = col; g.fillRect(x - 9 * k, y - 3 * k, 15 * k, 9 * k); line(x + 5 * k, y + 2 * k, x + 14 * k, y - 5 * k, 3 * k, col); line(x - 4 * k, y - 7 * k, x + 2 * k, y - 7 * k, 3 * k, col); line(x - 1 * k, y - 7 * k, x - 1 * k, y - 2 * k, 2.5 * k, col); };
const road = { t: null, km: 0 }; // the short counter really counts
export function face(ui, d) {
  const { g, T, box, line, hot } = ui, v = clamp(d.rpm, 0, 1.02), now = hot(d), km = d.unit !== 'mph', per = km ? 1 : 1.609; g.fillStyle = '#060607'; g.fillRect(0, 0, 1024, 256);
  // the engine, times a hundred. It stops pulling at 75, where the red began a while ago. The gear stands in the band at the foot
  dial(ui, REVS, v * 0.75, 10, 4, (i) => i * 10, { red: 0.68, size: 18, word: 'x 100', ring: now }); lamp(ui, 62, 212, null, 0); lamp(ui, 194, 212, now, 3); figs(g, String(d.gear), 128, 212, 50, now ? '#ffffff' : LIT, 7.5, 0.6);
  // the speed: on the scale, and in the band in figures
  dial(ui, SPEED, d.speed / (km ? 400 : 280), km ? 10 : 7, 4, (i) => i * 40, { word: d.unit, size: 14.5 }); lamp(ui, 311, 211, null, 2); lamp(ui, 457, 211, null, 1); figs(g, String(d.speed), 384, 212, 44, LIT, 6.6, 0.58);
  // the bottle and the tyres
  small(ui, NITRO, d.nos, ['0', '6', '12'], null, { say: 'NITRO', col: d.nosOn ? '#ffffff' : INK, ndl: d.nosOn ? '#ffffff' : '#ff5426' });
  small(ui, TYRES, d.tyre, ['60', '90', '120'], null, { say: 'TYRES', col: d.tyre > 0.85 ? '#ff2a20' : d.tyre < 0.3 ? '#7db4ff' : INK, size: 14, high: true });
  // the radio: the name, what it does, and the bars
  { const [x, y, W, H] = RADIO, name = d.track || 'Radio', lv = d.levels, n = 16, x1 = x + 194; box(x, y, W, H, '#0d0706'); g.font = `700 50px ${ui.F}`; const k = Math.min(1, (W - 24) / g.measureText(name).width); T(name, x + 12, y + 30, 50 * k, '#ff7a45', 'left', 700); line(x + 12, y + 59, x + W - 12, y + 59, 2, 'rgba(245,86,44,.4)'); for (let i = 0; i <= 24; i++) line(x + 12 + i * 15, y + 59, x + 12 + i * 15, y + (i % 4 ? 55 : 52), 2, 'rgba(245,86,44,.55)');
    g.font = `600 26px ${ui.F}`; const say = SAY[d.radio] || SAY.off, s = Math.min(1, 174 / g.measureText(say).width); T(say, x + 12, y + 86, 26 * s, '#ffb08c', 'left', 600); for (let i = 0; i < n; i++) { const q = lv ? lv[Math.floor((i / n) * lv.length)] : 0, c = Math.max(1, Math.round(q * 6)); for (let j = 0; j < 6; j++) box(x1 + i * 11.2, y + 102 - j * 7, 8.6, 5, j < c ? (j > 4 ? '#ff2f1c' : INK) : FAINT); } }
  // the ladder: oil, fuel, the clock with your own time, and the counters
  small(ui, OILT, 0.18 + 0.32 * (1 - Math.exp(-d.t / 80)), ['60', '', '140'], CAN, { size: 16 }); small(ui, FUEL, 0.82, ['0', '', '1'], PUMP, { size: 16, col: '#ff8a3c' });
  { const [x, y, W, H] = COUNT, t = new Date(), dt = road.t == null ? 0 : clamp(d.t - road.t, 0, 0.5), two = (n) => String(n).padStart(2, '0'); road.t = d.t; road.km = (road.km + (d.speed * per * dt) / 3600) % 1000; box(x, y, W, H, '#101114'); box(x + 10, y + 8, 112, 42, '#2a0707'); figs(g, `${two(t.getHours())}:${two(t.getMinutes())}`, x + 66, y + 29, 25, '#ff3322', 3.4, 0.54);
    const drum = (s, X, Y, last) => [...s].forEach((c, i) => { const end = last && i === s.length - 1; box(X + i * 18.5, Y, 17, 24, end ? '#b3241a' : '#050506'); T(c, X + i * 18.5 + 8.5, Y + 13, 22, '#ece9e2', 'center', 600); });
    T('TOTAL', x + 11, y + 62, 14, INK, 'left', 700); drum(String(Math.floor(38412 + road.km / per)).padStart(6, '0'), x + 10, y + 70, false); T('TRIP', x + 11, y + 104, 14, INK, 'left', 700); drum(((road.km / per) % 1000).toFixed(1).replace('.', '').padStart(4, '0'), x + 10, y + 112, true); }
}
