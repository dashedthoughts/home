// VANTA GT: what the driver holds and what he reads. A thick leather wheel with a flat foot, a big soft boss, two black pods with a bright bar through
// them and long silver paddles behind; a wide flat glass under a sewn cowl with two round cream dials; the display in the middle of the car.
// The cabin file calls wheel(), cluster(), centre() and face(). All places come from D, so they move with the car's body.
import { THREE, S, area, mat4, on, lin, ss, mix, clamp, fillet, rrect, inset, disc, panel } from './kit.js';
import { rim, flatRim } from './fittings.js';
import { hands } from './hands.js';
import { SAY } from './dials.js';
import { emblem } from './emblems.js';

const { SOFT, SUEDE, GLOSS, METAL, KNOB, RUBBER, SKIN, DARK } = S, PI = Math.PI;
/** where things lie on the canvas: the glass in front of the driver, the display in the middle, and what is printed on the keys */
export const CLUSTER = [0, 0, 640, 248], CENTRE = [640, 0, 384, 149];
const cell = (x, y, w, h) => [x + 1, y + 1, w - 2, h - 2], ROW = ['screen', 'rear', 'AUTO', 'lock', 'hazard', 'unlock', 'A/C', 'air', 'SYNC'];
/** key name -> its little picture: panel(scr, M, w, h, area(...KEYS.P)) */
export const KEYS = { ...Object.fromEntries(ROW.map((k, i) => [k, cell(640 + i * 42.6, 152, 42, 32)])), ...Object.fromEntries(['P', 'R', 'N', 'D'].map((k, i) => [k, cell(640 + i * 38, 186, 38, 36)])), START: cell(794, 186, 70, 68), ...Object.fromEntries(['TEMP', 'FAN', 'VOLUME'].map((k, i) => [k, cell(866 + i * 52, 186, 52, 22)])), ...Object.fromEntries(['damper', 'pipe', 'slip', 'park'].map((k, i) => [k, cell(866 + i * 39, 210, 38, 44)])), heat: cell(640, 222, 38, 34), cool: cell(678, 222, 38, 34), gt: cell(716, 222, 76, 34) };

// ---------------------------------------------------------------- the wheel. Local: z faces the driver, y is up the wheel. Gives the wrists
export function wheel(w, D, { skin = SKIN } = {}) {
  const R = D.rim, k = R / 0.1665, r = 0.0156, at0 = flatRim(R, 0.835, 0.034), swell = (a) => { const h = Math.abs(((a + PI * 2.5) % (PI * 2)) - PI); return Math.exp(-(((h - 0.75) / 0.3) ** 2)); };
  const sec = lin(0, PI * 2, 13).slice(0, 12).map((t) => { const c = Math.cos(t), s = Math.sin(t); return [c * r * (c < 0 ? 1.02 : 0.97), s * r * (1.05 - 0.05 * c)]; }); // a little flatter outside, fuller where the fingers close
  rim(w, (a) => [...at0(a), 1 + 0.11 * swell(a)], sec, skin, { n: 64, hard: 180 });
  const skinAt = (a, t) => { const [x, y] = at0(a), p = at0(a - 0.01), q = at0(a + 0.01), l = Math.hypot(q[0] - p[0], q[1] - p[1]), tx = (q[0] - p[0]) / l, ty = (q[1] - p[1]) / l, c = Math.cos(t), s = Math.sin(t), g = 1 + 0.11 * swell(a), u = c * r * (c < 0 ? 1.02 : 0.97) * g, v = s * r * (1.05 - 0.05 * c) * g; return [x + ty * u, y - tx * u, v]; };
  // the hides meet at ten, two, four and eight o'clock: a fold right across, thread beside it. Along the inner edge the leather is laced shut
  for (const a of [0.86, PI - 0.86, PI + 0.7, -0.7]) { w.band(w.trace(skinAt, [[a, 0.15], [a, PI - 0.1]], 12), 0.0011, skin, { dark: 0.9, lift: 0.0003 }); w.seam(w.trace(skinAt, [[a + (Math.sin(a) > 0 ? 0.02 : -0.02) * Math.sign(Math.cos(a)), 0.15], [a + (Math.sin(a) > 0 ? 0.02 : -0.02) * Math.sign(Math.cos(a)), 2.45]], 12), skin, { two: false, w: 0.004, lift: 0.0004 }); }
  for (const [a, b, n] of [[0.24, PI - 0.24, 34], [-0.24, -PI + 0.24, 34]]) w.seam(w.trace(skinAt, [[a, 2.55], [b, 2.55]], n), skin, { two: false, w: 0.006, lift: 0.0006 });

  // the boss: a big soft dome with one round crease let into it. In its middle the raven
  w.turn(mat4(0, 0, 0), [[0.044, -0.062, DARK], [0.052, -0.04, DARK], [0.064, -0.034, DARK], [0.0668, -0.028, skin], [0.0695, -0.018, skin], [0.07, -0.009, skin], [0.0685, 0.0005, skin], [0.0655, 0.006, skin], [0.0595, 0.0095, skin], [0.0495, 0.0118, skin], [0.0444, 0.0125, skin], [0.0433, 0.0113, skin], [0.0424, 0.0113, skin], [0.0412, 0.0129, skin], [0.03, 0.0138, skin], [0.0001, 0.0143, skin]].map(([a, z, s]) => [a * k, z, s]), skin, { seg: 30, hard: 40 }); emblem(w, 'vanta', mat4(0, 0, 0.0141), 1.1);

  // the pods left and right: black, their outer ends cut to a point that runs into the rim, a thin silver line round them, a bright bar across the middle
  const E = R - 0.009, body = (s, d) => { const o = fillet([[0.055 * k, -0.0325 * k + d], [0.127 * k - d * 0.3, -0.0325 * k + d, 0.006], [E - d, -0.0135 * k + d * 0.5, 0.004], [E - d, 0.0135 * k - d * 0.5, 0.004], [0.127 * k - d * 0.3, 0.0325 * k - d, 0.006], [0.055 * k, 0.0325 * k - d]], 0, 3); return s > 0 ? o : o.map(([x, y]) => [-x, y]).reverse(); };
  for (const s of [1, -1]) {
    const M = mat4(0, 0, -0.001); w.plate(M, body(s, 0), 0.022, GLOSS, { bevel: 0.0025 }); w.bezel(on(M, 0, 0, 0.0004), body(s, 0.0042), 0.0016, 0.001, S.LED, { lip: 0.0008, bevel: 0.0003 });
    const bar = fillet([[0.074 * k, 0], [0.081 * k, -0.0021], [E - 0.013, -0.0021], [E - 0.0075, 0], [E - 0.013, 0.0021], [0.081 * k, 0.0021]], 0.0008, 1); w.plate(on(M, 0, 0, 0.0026), s > 0 ? bar : bar.map(([x, y]) => [-x, y]).reverse(), 0.0022, METAL, { bevel: 0.0008 });
    { const q = on(M, s * 0.087 * k, s * -0.0172 * k, 0.0002, 0, 0, PI / 2); w.turn(on(q, 0, 0.0052, 0, PI / 2), [[0.0001, 0, DARK], [0.0042, 0, DARK], [0.0042, 0.0104, DARK], [0.0001, 0.0104, DARK]], DARK, { seg: 10 }); } // one small roller each
    const flat = (x, y, a, b, sl, t = 0) => w.face(on(M, x, y, 0.0003, 0, 0, t), [[-a / 2, -b / 2], [a / 2, -b / 2], [a / 2, b / 2], [-a / 2, b / 2]], sl); for (const q of [1, -1]) { flat(s * 0.103 * k, q * 0.0163 * k, 0.0009, 0.021 * k, RUBBER); flat(s * 0.106 * k, q * 0.0062, 0.062 * k, 0.0008, RUBBER); } // the keys are cut from one black skin
    const mark = (x, y, a, b, t = 0) => flat(s * x * k, y * k, a, b, KNOB, t); // small signs, silk white
    if (s < 0) { mark(0.119, 0.017, 0.0036, 0.0007); mark(0.119, 0.017, 0.0007, 0.0036); mark(0.119, -0.0165, 0.0036, 0.0007); mark(0.1385, 0.0095, 0.0024, 0.0024, PI / 4); mark(0.1385, -0.0095, 0.0034, 0.0007); mark(0.1385, -0.0075, 0.002, 0.0007); mark(0.088, -0.0245, 0.0046, 0.0006); mark(0.088, 0.0195, 0.0046, 0.0007); mark(0.088, 0.0172, 0.003, 0.0007); mark(0.088, 0.0149, 0.0046, 0.0007); }
    else { for (const q of [-1, 1]) { mark(0.117, 0.017 * q + 0.0009, 0.003, 0.0007, 0.7 * q); mark(0.117, 0.017 * q - 0.0009, 0.003, 0.0007, -0.7 * q); } mark(0.1385, 0.0095, 0.0034, 0.0007); mark(0.1385, 0.0077, 0.0034, 0.0007); mark(0.1385, -0.0095, 0.0007, 0.0036); mark(0.1365, -0.0088, 0.0007, 0.002); mark(0.088, 0.0225, 0.0046, 0.0006); mark(0.0865, -0.0155, 0.0007, 0.0036); mark(0.0895, -0.0175, 0.0046, 0.0007); }
  }

  // the foot: a black V down to the flat of the rim, silver round its edge, a slot in it
  { const y0 = -0.055 * k, y1 = -0.835 * R + 0.009, foot = (d) => fillet([[-0.0275 * k + d, y1 + d, 0.008], [0.0275 * k - d, y1 + d, 0.008], [0.041 * k - d, y0 - d, 0.003], [-0.041 * k + d, y0 - d, 0.003]], 0.004, 3), slot = fillet([[-0.0065, y1 + 0.016], [0.0065, y1 + 0.016], [0.0095, y1 + 0.05], [-0.0095, y1 + 0.05]], 0.003, 2), M = mat4(0, 0, -0.006);
    w.plate(M, foot(0), 0.018, GLOSS, { bevel: 0.0025 }); w.plate(on(M, 0, 0, 0.0012), foot(0.0105), 0.002, GLOSS, { bevel: 0.0008 }); w.bezel(on(M, 0, 0, 0.0004), foot(0.0045), 0.0013, 0.0012, DARK, { lip: 0.0008, bevel: 0.0003 }); w.face(on(M, 0.001, 0, 0.0015), slot.map(([a, b]) => [a * 0.8 + (b - y1 - 0.033) * 0.42, b]), RUBBER); }

  // the paddles: one long bright blade a side, standing out above the pod and below it. Minus is left, plus is right
  for (const s of [1, -1]) { const rim2 = lin(-1, 1, 9).map((t) => [(0.1425 - 0.03 * Math.abs(t) ** 2.2 - (t < 0 ? 0.004 * t * t : 0)) * k, (t > 0 ? 0.08 : 0.076) * t * k, Math.abs(t) > 0.99 ? 0.0045 : 0]), inn = lin(0.98, -0.98, 9).map((t) => [(0.1225 - 0.021 * Math.abs(t) ** 1.8 + (t < 0 ? 0.004 * t * t : 0)) * k, (t > 0 ? 0.0835 : 0.079) * t * k, Math.abs(t) > 0.97 ? 0.0045 : 0]), o = fillet([...rim2, ...inn], 0, 3), M = mat4(0, 0, -0.036, 0, s * 0.1);
    w.plate(M, s > 0 ? o : o.map(([x, y]) => [-x, y]).reverse(), 0.0036, METAL, { bevel: 0.0011 }); const N = on(M, s * 0.1222 * k, 0.055 * k, 0.0004); w.plate(N, rrect(0.006, 0.0011, 0.0004, 1), 0.0004, RUBBER, { bevel: 0.0001 }); if (s > 0) w.plate(N, rrect(0.0013, 0.0075, 0.0004, 1), 0.0004, RUBBER, { bevel: 0.0001 }); w.sweep([[s * 0.1 * k, 0, -0.04, 1], [s * 0.066 * k, 0, -0.043, 1]], rrect(0.026, 0.006, 0.002, 1), DARK, { n: 2, up: [0, 0, 1], cap: 0 }); }
  return hands(w, R, { r, grip: 0.37 });
}

// ---------------------------------------------------------------- the glass before the driver, its cowl, the column and its one stalk
/** what a cabin's dash has to leave free: about 0.35 wide round x, from the wheel's height up. top = what the cowl is covered with */
export function cluster(m, scr, D, { x = D.wheel[0], top = SOFT, sew = true } = {}) {
  const [, ey, ez] = D.eye, low = Math.atan2(ey - D.base[0], ez - D.base[1]) - (2.1 * PI) / 180, over = (z) => ey - Math.tan(low) * (ez - z); // the highest a thing at z may stand and leave the road free
  const zc = D.wheel[2] - 0.274, yt = Math.min(over(zc), D.base[0] + 0.15), pw = 0.27, ph = (pw * CLUSTER[3]) / CLUSTER[2], lean = -0.2, yc = yt - 0.0225 - ph / 2, P = mat4(x, yc, zc - 0.004, lean), yb = yc - ph / 2 - 0.02, yd = D.base[0] + 0.03;
  // the cowl: a low brow of leather that grows out of the pad, half as wide again as the glass, falling away left and right. It has no foot: the glass sinks behind the
  // roll of the dash. Its edge rakes back as it comes down, so a deep dark cheek stands open either side of the glass, with a satin line round it
  const half = (s) => [[s * 0.222, yd - 0.034, 0], [s * 0.204, yd + 0.002, 0.018], [s * 0.189, yt - 0.034, 0.02], [s * 0.15, yt - 0.003, 0.045]], out = (f) => fillet([...f(1), [0, yt + 0.0015, 0.2], ...f(-1).reverse()], 0.02, 4, false), base = out(half);
  const lip = (y) => zc + 0.002 + 0.066 * ss(yd - 0.006, yt - 0.002, y), row = (o, d, z, wide = 1) => base.map(([a, b]) => [x + a * wide * (1 - o / 0.19), b - d * ss(yd - 0.02, yt, b) - o * ss(yd, yt - 0.01, b), z(b)]);
  const rows = [row(0, 0.12, () => zc - 0.31, 1.24), row(0, 0.08, () => zc - 0.21, 1.14), row(0, 0.049, () => zc - 0.12, 1.06), row(0, 0.028, () => zc - 0.052, 1.01), row(0, 0.0115, (y) => Math.max(zc - 0.051, lip(y) - 0.03)), row(0, 0.003, (y) => lip(y) - 0.009), row(0.0012, 0.003, (y) => lip(y) - 0.002), row(0.0036, 0.0026, lip)];
  m.loft(rows, top, { hard: 180 }); m.loft([rows[7], row(0.0072, 0.0015, (y) => lip(y) - 0.0004), row(0.0086, 0.001, (y) => lip(y) - 0.003)], (i) => ((base[i][1] + base[i + 1][1]) / 2 < yt - 0.012 ? DARK : top));
  const back = (y) => zc - 0.0036 + (y - yc) * Math.tan(lean), edge = out((s) => [[s * 0.1475, yb - 0.02, 0], [s * 0.1475, yc - 0.02, 0.004], [s * 0.1475, yt - 0.04, 0.004], [s * 0.143, yt - 0.0125, 0.008]]).map(([a, b], i) => [x + a, Math.min(b, yt - 0.0125), back(b)]);
  m.loft([row(0.0086, 0.001, (y) => lip(y) - 0.003), row(0.013, -0.002, (y) => Math.min(lip(y) - 0.012, zc - 0.03 + 0.08 * ss(yt - 0.03, yt - 0.006, y))), edge], (i) => ((base[i][1] + base[i + 1][1]) / 2 < yt - 0.02 ? DARK : SUEDE), { hard: 60 }); // dull inside, so that nothing shines back
  if (sew) { const n = base.length, sk = (t, q) => { const i = Math.min(n - 1.001, Math.max(0, t)), a = Math.floor(i), f = i - a, j = Math.min(rows.length - 1.001, q), b = Math.floor(j), g = j - b; return [0, 1, 2].map((d) => mix(mix(rows[b][a][d], rows[b][a + 1][d], f), mix(rows[b + 1][a][d], rows[b + 1][a + 1][d], f), g)); }; m.seam(m.trace(sk, [[4, 5.02], [n - 5, 5.02]], 40), top, { w: 0.008, lift: 0.0005 }); }
  // the glass: black from edge to edge, the picture in it
  m.face(on(P, 0, -0.008), rrect(0.297, ph + 0.022, 0.004, 3), GLOSS, { z: 0.0002 }); for (const s of [-1, 1]) m.plate(on(P, s * 0.1445, 0, 0.0026), rrect(0.0022, ph * 0.92, 0.0009, 1), 0.002, METAL, { bevel: 0.0005 }); panel(scr, on(P, 0, 0, 0.001), pw, ph, area(...CLUSTER), 0, 0.005);

  // the column runs back from the boss into the dash, and carries one stalk, on the left
  const W = mat4(...D.wheel, -D.tilt), pt = (a, b, c) => new THREE.Vector3(a, b, c).applyMatrix4(W).toArray(), k = D.rim / 0.1665;
  m.sweep([[...pt(0, -0.012, -0.3), 1.15], [...pt(0, -0.004, -0.16), 1.05], [...pt(0, 0, -0.062), 0.95]], fillet([[-0.062, -0.05], [0.062, -0.05], [0.058, 0.034], [-0.058, 0.034]], 0.022, 3), SOFT, { n: 5 });
  m.sweep([[...pt(0, -0.002, -0.088), 1], [...pt(0, 0, -0.064), 1]], fillet([[-0.063, -0.051], [0.063, -0.051], [0.059, 0.035], [-0.059, 0.035]], 0.022, 3), DARK, { n: 2, up: [0, 1, 0] });
  { const a = [-0.045, 0.026, -0.074], b = [-0.152 * k, 0.047 * k, -0.069], q = (t) => pt(...[0, 1, 2].map((d) => mix(a[d], b[d], t))), pr = disc(0.0088, 12); m.sweep([[...q(0), 0.8], [...q(0.45), 0.86], [...q(0.62), 1.05], [...q(1), 1]], pr, DARK, { n: 7, cap: 0.003, hard: 180 });  m.sweep([[...q(0.8), 1.07], [...q(0.86), 1.07]], pr, RUBBER, { n: 2, hard: 180 }); }
  return { dash: [x, yc, zc + 0.03], arm: 0.045, top: yt, foot: yb, z: zc };
}

/** the display in the middle: black glass, flush. M = the middle of it, its up is up the slope */
export function centre(m, scr, M, w = 0.245) { const h = (w * CENTRE[3]) / CENTRE[2], o = rrect(w + 0.012, h + 0.012, 0.005, 4); m.plate(on(M, 0, 0, 0.0004), o, 0.005, GLOSS, { bevel: 0.0008 }); panel(scr, on(M, 0, 0, 0.0009), w, h, area(...CENTRE), 0, 0.004); }

/** the nine flat keys that lie in one row under that display, each with its sign. M = the middle of the row, w = as wide as the display */
export function keyRow(m, scr, M, w = 0.245, h = 0.0165) { const n = ROW.length, a = w / n; m.plate(on(M, 0, 0, 0.0002), rrect(w + 0.008, h + 0.005, 0.003, 2), 0.004, GLOSS, { bevel: 0.0008 }); ROW.forEach((k, i) => { const K = on(M, (i - (n - 1) / 2) * a, 0, 0.0004); m.key(K, a - 0.0008, h, { out: 0.0016, r: 0.0014, gap: 0.0004 }); const kw = Math.min(a - 0.004, h * 1.25); panel(scr, on(K, 0, 0, 0.0018), kw, (kw * 32) / 42, area(...KEYS[k])); }); }

// ---------------------------------------------------------------- the faces: two cream rings with dark figures, a short copper needle in each, words between them
const CREAM = '#aeb5a4', FIG = '#14161d', INK = '#eef0f2', GREY = '#8d919f', COPPER = '#d2632a', COPPER2 = 'rgba(200,108,62,.6)', GROUND = '#10121b', HOLE = '#08090e', RED = '#e8252e', q2 = PI / 2, SWEEP = PI * 1.5;
const MPH = [30, 60, 90, 120, 150, 180, 210, 240, 280], KMH = [40, 80, 120, 160, 200, 240, 300, 360, 440];
/** where a value stands on a dial whose marks are even though its figures are not */
const along = (v, m) => { let a = 0; for (let i = 0; i < m.length; i++) { if (v <= m[i]) return (i + (v - a) / (m[i] - a)) / m.length; a = m[i]; } return 1; };
/** every second figure only, so that those that stay can be read from the seat */
const thin = (m) => m.map((q, i) => (i % 2 ? q : ''));
function dial(ui, x, y, marks, v, { red = 2, needle = COPPER, small = 1 } = {}) {
  const { g, T, arc, line } = ui, n = marks.length, from = marks[0] === 0 ? 1 : 0, N = n - from, A = (t) => q2 + SWEEP * t; // nought is at the foot, the end a quarter turn short of it
  g.fillStyle = HOLE; g.beginPath(); g.arc(x, y, 113, 0, 7); g.fill(); arc(x, y, 112, 0, 7, 1.2, 'rgba(230,235,245,.28)');
  for (let i = 0; i <= N * 5; i++) { const t = i / (N * 5), a = A(t), c = Math.cos(a), s = Math.sin(a), big = i % 5 === 0; line(x + c * 111, y + s * 111, x + c * (big ? 102 : 106), y + s * (big ? 102 : 106), big ? 2.4 : 1.2, t >= red ? RED : INK); }
  if (red < 1) arc(x, y, 104, A(red), A(1), 4, RED);
  arc(x, y, 84, 0, 7, 33, CREAM); arc(x, y, 100.5, 0, 7, 1.4, '#6f7669'); arc(x, y, 67.5, 0, 7, 1.4, '#6f7669');
  for (let i = 0; i < n; i++) { const t = (i + 1 - from) / N, a = A(t), hot = t >= red - 0.001; if (marks[i] !== '') T(String(marks[i]), x + Math.cos(a) * 83.5, y + Math.sin(a) * 83.5 + 1, small * (marks[i] > 99 ? 21.5 : 27), hot ? '#a80f18' : FIG, 'center', 700); }
  arc(x, y, 62, 0, 7, 2, 'rgba(238,240,242,.85)'); const a = A(clamp(v, 0, 1.02)), c = Math.cos(a), s = Math.sin(a); g.fillStyle = needle; g.beginPath(); g.moveTo(x + c * 58 - s * 3.4, y + s * 58 + c * 3.4); g.lineTo(x + c * 100 - s * 1.6, y + s * 100 + c * 1.6); g.lineTo(x + c * 100 + s * 1.6, y + s * 100 - c * 1.6); g.lineTo(x + c * 58 + s * 3.4, y + s * 58 - c * 3.4); g.fill();
}
const two = (g, s, w, font) => { const out = ['']; g.font = font; for (const q of s.split(' ')) { const t = out[out.length - 1] ? `${out[out.length - 1]} ${q}` : q; if (g.measureText(t).width > w && out[out.length - 1]) out.push(q); else out[out.length - 1] = t; } return out; };
export function face(ui, d) {
  const { g, T, box, line, arc, clamp: cl } = ui, now = ui.hot(d), [, , W, H] = CLUSTER, y = 130, xl = 141, xr = W - 141, v = cl(d.rpm, 0, 1), f = g.createLinearGradient(0, 0, 0, H); f.addColorStop(0, '#0b0c13'); f.addColorStop(0.5, '#181b29'); f.addColorStop(1, GROUND); box(0, 0, 1024, 256, '#0b0c0e'); g.fillStyle = f; g.fillRect(0, 0, W, 256);
  // speed on the left with its figures in the middle, revs on the right with the gear in the middle
  dial(ui, xl, y, thin(d.unit === 'mph' ? MPH : KMH), along(d.speed, d.unit === 'mph' ? MPH : KMH)); T(String(d.speed), xl, y - 4, d.speed > 199 ? 72 : 78, '#fff', 'center', 700); T(d.unit, xl, y + 37, 20, GREY, 'center', 600);
  dial(ui, xr, y, [0, 1, 2, 3, 4, 5, 6, 7, 8], v, { red: 7 / 8, needle: now || COPPER, small: 1.02 }); T(String(d.gear), xr, y - 5, 90, now || '#fff', 'center', 700); T('GEAR', xr, y + 38, 20, GREY, 'center', 600); T('x1000', xr + 50, y + 66, 17, FIG, 'center', 700);
  if (now) arc(xr, y, 112, 0, 7, 4, now);
  // outside them two thin arcs: the bottle on the left, how warm the tyres are on the right
  const side = (x, s, k, col, name) => { const m = s < 0 ? PI : 0, a = 0.62; arc(x, y, 126, m - a, m + a, 8, 'rgba(255,255,255,.14)'); const e = a * 2 * cl(k, 0, 1); if (s < 0) arc(x, y, 126, m - a * -1 - e, m + a, 8, col); else arc(x, y, 126, a - e, a, 8, col); T(name, s < 0 ? 5 : W - 5, 17, 28, INK, s < 0 ? 'left' : 'right', 600); };
  side(xl, -1, d.nos, d.nosOn ? '#fff' : '#58c2ff', 'NOS'); side(xr, 1, d.tyre, d.tyre > 0.85 ? '#ff4a42' : d.tyre < 0.3 ? '#6fa8ff' : '#dfe5d6', 'TYRES');
  // between them: a copper line that runs over and down round both dials, the station, and a few lamps
  const cx = W / 2; g.strokeStyle = COPPER2; g.lineWidth = 2.4; g.beginPath(); g.moveTo(xl + 118 * Math.cos(0.5), y + 118 * Math.sin(0.5)); g.arc(xl, y, 118, 0.5, -0.76, true); g.lineTo(cx - 60, 34); g.lineTo(cx + 60, 34); g.arc(xr, y, 118, PI + 0.76, PI - 0.5, true); g.stroke();
  T(d.gear === 'R' ? 'R' : 'D', cx - 20, 16, 26, GREY, 'center', 600); T('GT', cx + 16, 16, 26, INK, 'center', 700); const L = d.levels; for (let i = 0; i < 11; i++) { const k = L ? L[Math.floor((i / 11) * L.length)] : 0.06 + 0.1 * Math.abs(Math.sin(i * 1.9)); box(cx - 38 + i * 7, 74 - 30 * cl(k, 0.04, 1), 4.6, 30 * cl(k, 0.04, 1), L ? COPPER : '#5c4a42'); }
  const name = two(g, d.track || 'Radio', 128, `700 30px ${ui.F}`).slice(0, 2); name.forEach((t, i) => T(t, cx, 96 + i * 28, 30, INK, 'center', 700)); const sub = two(g, SAY[d.radio] || SAY.off, 126, `600 24px ${ui.F}`).slice(0, 2); sub.forEach((t, i) => T(t, cx, 98 + name.length * 28 + i * 23, 24, '#b4b8c4', 'center', 600));
  { const Y = 222, lamp = (x, on, col, f) => { g.save(); g.translate(x, Y); g.scale(1.45, 1.45); g.strokeStyle = g.fillStyle = on ? col : 'rgba(255,255,255,.1)'; g.lineWidth = 2; f(); g.restore(); }; // lights on, grip lost, tyres too hot
    lamp(cx - 42, true, '#2fd06a', () => { g.beginPath(); g.arc(2, 0, 7, -q2, q2); g.closePath(); g.fill(); for (let i = -1; i < 2; i++) { g.beginPath(); g.moveTo(-3, i * 5); g.lineTo(-11, i * 5 + 2); g.stroke(); } });
    lamp(cx, Math.abs(d.lat) > 11 && d.tyre > 0.5, '#ffb020', () => { g.beginPath(); g.moveTo(0, -9); g.lineTo(10, 8); g.lineTo(-10, 8); g.closePath(); g.stroke(); g.fillRect(-1, -4, 2, 7); g.fillRect(-1, 4.5, 2, 2); });
    lamp(cx + 42, d.tyre > 0.85, '#ff4a42', () => { g.beginPath(); g.arc(0, 0, 8, 0, 7); g.stroke(); g.fillRect(-1, -5, 2, 6); g.fillRect(-1, 3, 2, 2); }); }

  // the display in the middle: a row of small squares, the music on a pale card, how hard the car leans beside it
  { const [x, y0, w, h] = CENTRE; g.save(); g.beginPath(); g.rect(x, y0, w, h); g.clip(); g.translate(x, y0); const b = g.createLinearGradient(0, 0, w, h); b.addColorStop(0, '#0b0d12'); b.addColorStop(0.6, '#12161e'); b.addColorStop(1, '#090b0f'); g.fillStyle = b; g.fillRect(0, 0, w, h); const card = (a, c, e, i, col) => { g.fillStyle = col; g.beginPath(); g.roundRect(a, c, e, i, 8); g.fill(); };
    T('21:40', 8, 14, 16, INK, 'left', 500); ['#3fa865', '#c8505c', '#4a86c8'].forEach((c, i) => { g.fillStyle = c; g.beginPath(); g.roundRect(13, 28 + i * 27, 16, 16, 3); g.fill(); g.fillStyle = 'rgba(255,255,255,.85)'; g.fillRect(18, 33 + i * 27, 6, 6); }); g.strokeStyle = INK; g.lineWidth = 1.6; g.strokeRect(15, 114, 12, 12);
    card(44, 9, 204, 82, 'rgba(200,212,232,.1)'); card(44, 97, 98, h - 106, 'rgba(200,212,232,.1)'); card(150, 97, 98, h - 106, 'rgba(232,238,248,.82)'); const nm = two(g, d.track || 'Radio', 184, `500 25px ${ui.F}`).slice(0, 2); nm.forEach((t, i) => T(t, 55, 26 + i * 24, 25, INK, 'left', 500)); T(SAY[d.radio] || SAY.off, 55, 76, 20, '#aab2c2', 'left', 500); T('22.0', 199, 119, 21, '#14171f', 'center', 600);
    for (let i = 0; i < 11; i++) { const k = L ? L[Math.floor((i / 11) * L.length)] : 0; box(54 + i * 7.3, 131 - 2 - k * 24, 4.6, 2 + k * 24, L ? COPPER : 'rgba(255,255,255,.3)'); }
    card(256, 9, 119, h - 18, 'rgba(214,226,244,.08)'); const X0 = 316, Y0 = 66, R = 42; for (const k of [1, 0.5]) arc(X0, Y0, R * k, 0, 7, 1.6, 'rgba(255,255,255,.28)'); line(X0 - R, Y0, X0 + R, Y0, 1, 'rgba(255,255,255,.2)'); line(X0, Y0 - R, X0, Y0 + R, 1, 'rgba(255,255,255,.2)'); const px = cl(d.lat / 13, -1, 1) * R, py = cl(-d.long / 13, -1, 1) * R; line(X0, Y0, X0 + px, Y0 + py, 3, 'rgba(224,124,58,.5)', 'round'); g.fillStyle = COPPER; g.beginPath(); g.arc(X0 + px, Y0 + py, 6.5, 0, 7); g.fill(); T(`${(Math.hypot(d.lat, d.long) / 9.81).toFixed(1)} g`, X0, 125, 20, INK, 'center', 600); g.restore(); }
  keys(ui, d);
}
/** what is printed on the keys of the console */
function keys(ui, d) {
  const { g, T } = ui, P = (k, f) => { const [x, y, w, h] = KEYS[k]; g.save(); g.translate(x + w / 2, y + h / 2); g.strokeStyle = g.fillStyle = '#c9cdd6'; g.lineWidth = 2; f(w, h); g.restore(); }, say = (k, size, col = '#c9cdd6') => P(k, () => T(k, 0, 1, size, col, 'center', 600)), path = (...p) => { g.beginPath(); p.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke(); };
  for (const k of ['AUTO', 'A/C', 'SYNC']) say(k, 16); for (const k of ['TEMP', 'FAN', 'VOLUME']) say(k, 15); for (const k of ['P', 'R', 'N', 'D']) say(k, 34, (k === 'R' ? d.gear === 'R' : k === 'D' && d.gear !== 'R') ? '#ff8a3c' : '#b9bdc6');
  P('screen', () => { path([-12, 7], [-9, -7], [9, -7], [12, 7], [-12, 7]); for (const x of [-4, 0, 4]) path([x, 4], [x, -4]); }); P('rear', () => { g.strokeRect(-11, -7, 22, 14); for (const x of [-4, 0, 4]) path([x, 4], [x, -4]); });
  for (const [k, o] of [['lock', 0], ['unlock', 5]]) P(k, () => { g.fillRect(-7, -1, 14, 10); g.beginPath(); g.arc(o, -2, 5, PI, 0); g.stroke(); }); P('hazard', () => { g.strokeStyle = RED; g.lineWidth = 2; path([0, -8], [9, 7], [-9, 7], [0, -8], [9, 7]); path([0, -2], [4, 4.2], [-4, 4.2], [0, -2]); }); P('air', () => { path([-13, 6], [-8, -1], [-4, -7], [6, -7], [10, -1], [13, 1], [13, 6], [-13, 6]); g.beginPath(); g.arc(0, 0, 3.5, 0.6, 5.2); g.stroke(); });
  P('START', () => { T('START', 0, -9, 23, INK, 'center', 700); T('STOP', 0, 12, 23, INK, 'center', 700); }); P('gt', () => T('GT', 0, 1, 28, INK, 'center', 700));
  P('damper', () => { path([0, -12], [0, -5]); g.strokeRect(-4, -5, 8, 10); path([0, 5], [0, 12]); }); P('pipe', () => { g.beginPath(); g.arc(-5, 0, 5, 0, 7); g.moveTo(12, 0); g.arc(7, 0, 5, 0, 7); g.stroke(); }); P('slip', () => { g.strokeRect(-6, -10, 12, 9); for (const s of [-1, 1]) path([s * 5, 2], [s * 8, 6], [s * 4, 9], [s * 7, 13]); }); P('park', () => T('P', 0, 1, 28, '#c9cdd6', 'center', 600));
  for (const [k, c] of [['heat', '#ff8a5a'], ['cool', '#6fb8ff']]) P(k, () => { g.lineWidth = 3.4; g.lineCap = g.lineJoin = 'round'; path([-9, -10], [-5, 7], [9, 7]); g.lineWidth = 2; g.strokeStyle = c; for (const x of [0, 6]) path([x, 1], [x + 2.5, -2.5], [x, -6], [x + 2.5, -10]); });
}
