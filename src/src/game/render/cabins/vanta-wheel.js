// VANTA GT: what the driver holds and what he reads. A thick leather wheel with a flat foot, a big soft boss, two black pods with a bright bar through
// them and long silver paddles behind; a wide flat glass under a sewn cowl with two round cream dials; the display in the middle of the car.
// The cabin file calls wheel(), cluster(), centre() and face(). All places come from D, so they move with the car's body.
import { THREE, S, area, mat4, on, lin, ss, mix, clamp, fillet, rrect, inset, disc, panel } from './kit.js';
import { rim, flatRim } from './fittings.js';
import { hands } from './hands.js';
import { SAY } from './dials.js';

const { SOFT, SUEDE, GLOSS, METAL, KNOB, RUBBER, SKIN, DARK } = S, PI = Math.PI;
/** where things lie on the canvas: the glass in front of the driver, the display in the middle, and what is printed on the keys */
export const CLUSTER = [0, 0, 640, 248], CENTRE = [640, 0, 384, 149];
const cell = (x, y, w, h) => [x + 1, y + 1, w - 2, h - 2], ROW = ['screen', 'rear', 'AUTO', 'lock', 'hazard', 'unlock', 'A/C', 'air', 'SYNC'];
/** key name -> its little picture: panel(scr, M, w, h, area(...KEYS.P)) */
export const KEYS = { ...Object.fromEntries(ROW.map((k, i) => [k, cell(640 + i * 42.6, 152, 42, 32)])), ...Object.fromEntries(['P', 'R', 'N', 'D'].map((k, i) => [k, cell(640 + i * 38, 186, 38, 36)])), START: cell(794, 186, 70, 68), ...Object.fromEntries(['TEMP', 'FAN', 'VOLUME'].map((k, i) => [k, cell(866 + i * 52, 186, 52, 22)])), ...Object.fromEntries(['damper', 'pipe', 'slip', 'park'].map((k, i) => [k, cell(866 + i * 39, 210, 38, 44)])), heat: cell(640, 222, 38, 34), cool: cell(678, 222, 38, 34), gt: cell(716, 222, 76, 34) };

// ---------------------------------------------------------------- the wheel. Local: z faces the driver, y is up the wheel. Gives the wrists
export function wheel(w, D, { skin = SKIN } = {}) {
  const R = D.rim, k = R / 0.1665, r = 0.0156, at0 = flatRim(R, 0.835, 0.034), swell = (a) => { const h = Math.abs(a - PI / 2); return Math.exp(-(((h - 0.75) / 0.3) ** 2)); };
  const sec = lin(0, PI * 2, 13).slice(0, 12).map((t) => { const c = Math.cos(t), s = Math.sin(t); return [c * r * (c < 0 ? 1.02 : 0.97), s * r * (1.05 - 0.05 * c)]; }); // a little flatter outside, fuller where the fingers close
  rim(w, (a) => [...at0(a), 1 + 0.07 * swell(a)], sec, skin, { n: 64, hard: 180 });
  const skinAt = (a, t) => { const [x, y] = at0(a), p = at0(a - 0.01), q = at0(a + 0.01), l = Math.hypot(q[0] - p[0], q[1] - p[1]), tx = (q[0] - p[0]) / l, ty = (q[1] - p[1]) / l, c = Math.cos(t), s = Math.sin(t), g = 1 + 0.07 * swell(a), u = c * r * (c < 0 ? 1.02 : 0.97) * g, v = s * r * (1.05 - 0.05 * c) * g; return [x + ty * u, y - tx * u, v]; };
  // the hides meet at ten, two, four and eight o'clock: a fold right across, thread beside it. Along the inner edge the leather is laced shut
  for (const a of [0.86, PI - 0.86, PI + 0.7, -0.7]) { w.band(w.trace(skinAt, [[a, 0.15], [a, PI - 0.1]], 12), 0.0011, skin, { dark: 0.9, lift: 0.0003 }); w.seam(w.trace(skinAt, [[a + (Math.sin(a) > 0 ? 0.02 : -0.02) * Math.sign(Math.cos(a)), 0.15], [a + (Math.sin(a) > 0 ? 0.02 : -0.02) * Math.sign(Math.cos(a)), 2.45]], 12), skin, { two: false, w: 0.004, lift: 0.0004 }); }
  for (const [a, b, n] of [[0.24, PI - 0.24, 34], [-0.24, -PI + 0.24, 34]]) w.seam(w.trace(skinAt, [[a, 2.55], [b, 2.55]], n), skin, { two: false, w: 0.006, lift: 0.0006 });

  // the boss: a big soft dome with one round crease let into it. Where a maker's sign would sit, one short bright line of our own
  w.turn(mat4(0, 0, 0), [[0.044, -0.062, DARK], [0.052, -0.04, DARK], [0.064, -0.034, DARK], [0.0668, -0.028, skin], [0.0695, -0.018, skin], [0.07, -0.009, skin], [0.0685, 0.0005, skin], [0.064, 0.0075, skin], [0.056, 0.0128, skin], [0.0478, 0.0161, skin], [0.0442, 0.0171, skin], [0.0431, 0.0155, skin], [0.042, 0.0155, skin], [0.0408, 0.0175, skin], [0.03, 0.0191, skin], [0.015, 0.02, skin], [0.0001, 0.0204, skin]].map(([a, z, s]) => [a * k, z, s]), skin, { seg: 36, hard: 40 });
  w.plate(mat4(0, 0.001, 0.0213), fillet([[-0.0235, 0], [-0.0205, -0.0026], [0.0205, -0.0026], [0.0235, 0], [0.0205, 0.0026], [-0.0205, 0.0026]], 0.0012, 2), 0.0018, METAL, { bevel: 0.0005 });

  // the pods left and right: black, their outer ends cut to a point that runs into the rim, a thin silver line round them, a bright bar across the middle
  const E = R - 0.009, body = (s, d) => { const o = fillet([[0.055 * k, -0.0325 * k + d], [0.127 * k - d * 0.3, -0.0325 * k + d, 0.006], [E - d, -0.0135 * k + d * 0.5, 0.004], [E - d, 0.0135 * k - d * 0.5, 0.004], [0.127 * k - d * 0.3, 0.0325 * k - d, 0.006], [0.055 * k, 0.0325 * k - d]], 0, 3); return s > 0 ? o : o.map(([x, y]) => [-x, y]).reverse(); };
  for (const s of [1, -1]) {
    const M = mat4(0, 0, -0.001); w.plate(M, body(s, 0), 0.022, GLOSS, { bevel: 0.0025 }); w.bezel(on(M, 0, 0, 0.0004), body(s, 0.0042), 0.0014, 0.001, METAL, { lip: 0.0008, bevel: 0.0003 });
    const bar = fillet([[0.074 * k, 0], [0.081 * k, -0.0034], [E - 0.013, -0.0034], [E - 0.0075, 0], [E - 0.013, 0.0034], [0.081 * k, 0.0034]], 0.0008, 1); w.plate(on(M, 0, 0, 0.0026), s > 0 ? bar : bar.map(([x, y]) => [-x, y]).reverse(), 0.0026, METAL, { bevel: 0.0011 });
    const flat = (x, y, a, b, sl, t = 0) => w.face(on(M, x, y, 0.0003, 0, 0, t), [[-a / 2, -b / 2], [a / 2, -b / 2], [a / 2, b / 2], [-a / 2, b / 2]], sl); for (const q of [1, -1]) { flat(s * 0.103 * k, q * 0.0163 * k, 0.0009, 0.021 * k, RUBBER); flat(s * 0.106 * k, q * 0.0062, 0.062 * k, 0.0008, RUBBER); } // the keys are cut from one black skin
    const mark = (x, y, a, b, t = 0) => flat(s * x * k, y * k, a, b, KNOB, t); // small signs, silk white
    for (const [x, y] of s > 0 ? [[0.088, 0.018], [0.119, -0.017]] : [[0.12, 0.017], [0.089, -0.018]]) { mark(x, y, 0.0052, 0.0009); mark(x, y, 0.0009, 0.0052); }
    for (const [x, y] of s > 0 ? [[0.117, 0.017], [0.089, -0.018]] : [[0.088, 0.018], [0.118, -0.017]]) { mark(x - 0.0014, y + 0.0011, 0.0042, 0.0009, 0.7); mark(x - 0.0014, y - 0.0011, 0.0042, 0.0009, -0.7); mark(x + 0.0032, y, 0.0009, 0.0052); }
  }

  // the foot: a black V down to the flat of the rim, silver round its edge, a slot in it
  { const y0 = -0.055 * k, y1 = -0.835 * R + 0.009, foot = (d) => fillet([[-0.0275 * k + d, y1 + d, 0.008], [0.0275 * k - d, y1 + d, 0.008], [0.041 * k - d, y0 - d, 0.003], [-0.041 * k + d, y0 - d, 0.003]], 0.004, 3), slot = fillet([[-0.0065, y1 + 0.016], [0.0065, y1 + 0.016], [0.0095, y1 + 0.05], [-0.0095, y1 + 0.05]], 0.003, 2), M = mat4(0, 0, -0.006);
    w.plate(M, foot(0), 0.018, GLOSS, { bevel: 0.0025, holes: [slot] }); w.bezel(on(M, 0, 0, 0.0004), foot(0.0045), 0.0013, 0.0012, METAL, { lip: 0.0008, bevel: 0.0003 }); w.bezel(on(M, 0, 0, 0.0003), inset(slot, -0.0014), 0.0014, 0.002, DARK, { lip: 0.004, bevel: 0.0003 }); w.face(mat4(0, 0, -0.02), slot, RUBBER); }

  // the paddles: one long bright blade a side, standing out above the pod and below it. Minus is left, plus is right
  for (const s of [1, -1]) { const rim2 = lin(-1, 1, 9).map((t) => [(0.1395 - 0.037 * Math.abs(t) ** 2.3) * k, 0.082 * t * k]), inn = lin(0.98, -0.98, 9).map((t) => [(0.1175 - 0.0265 * Math.abs(t) ** 1.8) * k, 0.0845 * t * k]), o = [...rim2, ...inn], M = mat4(0, 0, -0.036, 0, s * 0.1);
    w.plate(M, s > 0 ? o : o.map(([x, y]) => [-x, y]).reverse(), 0.0036, METAL, { bevel: 0.0011 }); const N = on(M, s * 0.1145 * k, 0.055 * k, 0.0004); w.plate(N, rrect(0.0075, 0.0013, 0.0004, 1), 0.0004, RUBBER, { bevel: 0.0001 }); if (s > 0) w.plate(N, rrect(0.0013, 0.0075, 0.0004, 1), 0.0004, RUBBER, { bevel: 0.0001 }); w.sweep([[s * 0.1 * k, 0, -0.04, 1], [s * 0.066 * k, 0, -0.043, 1]], rrect(0.026, 0.006, 0.002, 1), DARK, { n: 2, up: [0, 0, 1], cap: 0 }); }
  return hands(w, R, { r, grip: 0.37 });
}

// ---------------------------------------------------------------- the glass before the driver, its cowl, the column and its one stalk
/** what a cabin's dash has to leave free: about 0.35 wide round x, from the wheel's height up. top = what the cowl is covered with */
export function cluster(m, scr, D, { x = D.wheel[0], top = SOFT, sew = true } = {}) {
  const [, ey, ez] = D.eye, low = Math.atan2(ey - D.base[0], ez - D.base[1]) - (2.1 * PI) / 180, over = (z) => ey - Math.tan(low) * (ez - z); // the highest a thing at z may stand and leave the road free
  const zc = D.wheel[2] - 0.255, yt = Math.min(over(zc), D.base[0] + 0.15), pw = 0.27, ph = (pw * CLUSTER[3]) / CLUSTER[2], lean = -0.22, yc = yt - 0.0275 - ph / 2, P = mat4(x, yc, zc - 0.004, lean), yb = yc - ph / 2 - 0.02;
  // the cowl: one sewn hood, flat on top, its shoulders running down into a point left and right. Under them the housing stands back, dark
  const tip = yt - 0.054, side = (s, o, q) => [[s * (0.157 + 0.018 * q - o), yb + o, 0.02], [s * (0.159 + 0.0168 * q - o), tip - 0.017, 0.012], [s * (0.1765 - o), tip, 0.014], [s * (0.143 - o * 0.6), yt - 0.004 - o, 0.045]], shape = (o, d = 0, q = 0) => fillet([...side(1, o, q), [0, yt + 0.001 - o, 0.2], ...side(-1, o, q).reverse()], 0.02, 5).map(([a, b]) => [a, b - d * ss(yb, yt, b)]);
  const lip = (y) => zc + 0.012 + 0.024 * ss(tip - 0.03, tip - 0.002, y) + 0.034 * ss(tip - 0.004, yt - 0.008, y), row = (o, d, z, wide = 1, q = 0) => shape(o, d, q).map(([a, b], i) => [x + a * wide, b, z(shape(0)[i][1])]), flat = shape(0.0125).map(([a, b]) => [a, (b - yc) / Math.cos(lean)]);
  const rows = [row(0.01, 0.125, () => zc - 0.31, 1.2, 1), row(0.004, 0.074, () => zc - 0.215, 1.12, 1), row(0, 0.028, () => zc - 0.125, 1.04, 0.75), row(0, 0.0065, () => zc - 0.05, 1, 0.2), row(-0.0008, 0.0015, (y) => lip(y) - 0.036), row(0, 0.0035, (y) => lip(y) - 0.012), row(0.0014, 0.0045, (y) => lip(y) - 0.003), row(0.0045, 0.0045, lip), row(0.0085, 0.0045, (y) => lip(y) - 0.002)];
  const base = shape(0); m.loft(rows, (i) => ((base[i][1] + base[(i + 1) % base.length][1]) / 2 < tip - 0.011 ? DARK : top), { loop: true, hard: 180 }); m.loft([rows[rows.length - 1], row(0.0105, 0.003, (y) => lip(y) - 0.012), flat.map(([a, b]) => { const v = new THREE.Vector3(a, b, 0.0004).applyMatrix4(P); return v.toArray(); })], SUEDE, { loop: true }); // dull inside, so that nothing shines back
  if (sew) { const n = rows[0].length, sk = (t, q) => { const i = Math.min(n - 1.001, Math.max(0, t)), a = Math.floor(i), f = i - a, j = Math.min(rows.length - 1.001, q), b = Math.floor(j), g = j - b; return [0, 1, 2].map((d) => mix(mix(rows[b][a][d], rows[b][a + 1][d], f), mix(rows[b + 1][a][d], rows[b + 1][a + 1][d], f), g)); }; m.seam(m.trace(sk, [[15, 4.55], [n - 16, 4.55]], 34), top, { w: 0.011 }); }
  // the glass: black from edge to edge, the picture in it, a bright upright at each end
  m.face(P, flat, GLOSS, { z: 0.0003 }); m.bezel(on(P, 0, 0, 0.0022), rrect(pw + 0.007, ph + 0.007, 0.006, 3), 0.0018, 0.0022, DARK, { lip: 0.0012, bevel: 0.0004 }); panel(scr, on(P, 0, 0, 0.0012), pw, ph, area(...CLUSTER), 0, 0.005);
  for (const s of [-1, 1]) m.plate(on(P, s * (pw / 2 + 0.0078), -0.003, 0.0062, 0, -s * 0.3), rrect(0.0044, ph * 0.84, 0.0016, 2), 0.0055, METAL, { bevel: 0.0012 });

  // the column runs back from the boss into the dash, and carries one stalk, on the left
  const W = mat4(...D.wheel, -D.tilt), pt = (a, b, c) => new THREE.Vector3(a, b, c).applyMatrix4(W).toArray(), k = D.rim / 0.1665;
  m.sweep([[...pt(0, -0.012, -0.3), 1.15], [...pt(0, -0.004, -0.16), 1.05], [...pt(0, 0, -0.062), 0.95]], fillet([[-0.05, -0.044], [0.05, -0.044], [0.046, 0.03], [-0.046, 0.03]], 0.018, 3), SOFT, { n: 6 });
  m.sweep([[...pt(0, -0.002, -0.088), 1], [...pt(0, 0, -0.064), 1]], fillet([[-0.052, -0.046], [0.052, -0.046], [0.049, 0.033], [-0.049, 0.033]], 0.018, 3), DARK, { n: 2, up: [0, 1, 0] });
  { const a = [-0.045, 0.026, -0.074], b = [-0.152 * k, 0.047 * k, -0.069], q = (t) => pt(...[0, 1, 2].map((d) => mix(a[d], b[d], t))), pr = disc(0.0088, 12); m.sweep([[...q(0), 0.8], [...q(0.45), 0.86], [...q(0.62), 1.05], [...q(1), 1]], pr, DARK, { n: 7, cap: 0.003, hard: 180 }); m.sweep([[...q(0.6), 1.12], [...q(0.63), 1.12]], pr, METAL, { n: 2, hard: 180 }); m.sweep([[...q(0.8), 1.07], [...q(0.86), 1.07]], pr, RUBBER, { n: 2, hard: 180 }); }
  return { dash: [x, yc, zc + 0.03], arm: 0.045, top: yt, foot: yb, z: zc };
}

/** the display in the middle: black glass, flush. M = the middle of it, its up is up the slope */
export function centre(m, scr, M, w = 0.245) { const h = (w * CENTRE[3]) / CENTRE[2], o = rrect(w + 0.012, h + 0.012, 0.005, 4); m.plate(on(M, 0, 0, 0.0004), o, 0.007, GLOSS, { bevel: 0.0012 }); m.bezel(on(M, 0, 0, 0.0006), inset(o, -0.0012), 0.0012, 0.006, METAL, { lip: 0.001, bevel: 0.0004 }); panel(scr, on(M, 0, 0, 0.0009), w, h, area(...CENTRE), 0, 0.004); }

/** the nine flat keys that lie in one row under that display, each with its sign. M = the middle of the row, w = as wide as the display */
export function keyRow(m, scr, M, w = 0.245, h = 0.0165) { const n = ROW.length, a = w / n; m.plate(on(M, 0, 0, 0.0002), rrect(w + 0.008, h + 0.005, 0.003, 2), 0.004, GLOSS, { bevel: 0.0008 }); ROW.forEach((k, i) => { const K = on(M, (i - (n - 1) / 2) * a, 0, 0.0004); m.key(K, a - 0.0008, h, { out: 0.0016, r: 0.0014, gap: 0.0004 }); const kw = Math.min(a - 0.004, h * 1.25); panel(scr, on(K, 0, 0, 0.0018), kw, (kw * 32) / 42, area(...KEYS[k])); }); }

// ---------------------------------------------------------------- the faces: two cream rings with dark figures, a short copper needle in each, words between them
const CREAM = '#aeb5a4', FIG = '#14161d', INK = '#eef0f2', GREY = '#8d919f', COPPER = '#e07c3a', COPPER2 = 'rgba(214,120,66,.75)', GROUND = '#10121b', HOLE = '#08090e', RED = '#e8252e', q2 = PI / 2, SWEEP = PI * 1.5;
const MPH = [30, 60, 90, 120, 150, 180, 210, 240, 280], KMH = [40, 80, 120, 160, 200, 240, 300, 360, 440];
/** where a value stands on a dial whose marks are even though its figures are not */
const along = (v, m) => { let a = 0; for (let i = 0; i < m.length; i++) { if (v <= m[i]) return (i + (v - a) / (m[i] - a)) / m.length; a = m[i]; } return 1; };
function dial(ui, x, y, marks, v, { red = 2, needle = COPPER, trail = null, small = 1 } = {}) {
  const { g, T, arc, line } = ui, n = marks.length, from = marks[0] === 0 ? 1 : 0, N = n - from, A = (t) => q2 + SWEEP * t; // nought is at the foot, the end a quarter turn short of it
  g.fillStyle = HOLE; g.beginPath(); g.arc(x, y, 113, 0, 7); g.fill(); arc(x, y, 112, 0, 7, 1.2, 'rgba(230,235,245,.28)');
  for (let i = 0; i <= N * 5; i++) { const t = i / (N * 5), a = A(t), c = Math.cos(a), s = Math.sin(a), big = i % 5 === 0; line(x + c * 111, y + s * 111, x + c * (big ? 102 : 106), y + s * (big ? 102 : 106), big ? 2.4 : 1.2, t >= red ? RED : INK); }
  if (red < 1) arc(x, y, 104, A(red), A(1), 4, RED);
  arc(x, y, 86.5, 0, 7, 27, CREAM); arc(x, y, 100, 0, 7, 1.4, '#6f7669'); arc(x, y, 73, 0, 7, 1.4, '#6f7669');
  for (let i = 0; i < n; i++) { const t = (i + 1 - from) / N, a = A(t), hot = t >= red - 0.001; T(String(marks[i]), x + Math.cos(a) * 86.5, y + Math.sin(a) * 86.5 + 1, small * (marks[i] > 99 ? 18 : 22), hot ? '#a80f18' : FIG, 'center', 700); }
  if (trail) arc(x, y, 69.5, A(0), A(clamp(v, 0, 1)), 6, trail);
  arc(x, y, 63, 0, 7, 2, 'rgba(238,240,242,.85)'); const a = A(clamp(v, 0, 1.02)), c = Math.cos(a), s = Math.sin(a); g.fillStyle = needle; g.beginPath(); g.moveTo(x + c * 62 - s * 6.5, y + s * 62 + c * 6.5); g.lineTo(x + c * 101 - s * 1.8, y + s * 101 + c * 1.8); g.lineTo(x + c * 101 + s * 1.8, y + s * 101 - c * 1.8); g.lineTo(x + c * 62 + s * 6.5, y + s * 62 - c * 6.5); g.fill();
}
const two = (g, s, w, font) => { const out = ['']; g.font = font; for (const q of s.split(' ')) { const t = out[out.length - 1] ? `${out[out.length - 1]} ${q}` : q; if (g.measureText(t).width > w && out[out.length - 1]) out.push(q); else out[out.length - 1] = t; } return out; };
export function face(ui, d) {
  const { g, T, box, line, arc, clamp: cl } = ui, now = ui.hot(d), [, , W, H] = CLUSTER, y = 130, xl = 141, xr = W - 141, v = cl(d.rpm, 0, 1), f = g.createLinearGradient(0, 0, 0, H); f.addColorStop(0, '#0b0c13'); f.addColorStop(0.5, '#181b29'); f.addColorStop(1, GROUND); box(0, 0, 1024, 256, '#050608'); g.fillStyle = f; g.fillRect(0, 0, W, 256);
  // speed on the left with its figures in the middle, revs on the right with the gear in the middle
  dial(ui, xl, y, d.unit === 'mph' ? MPH : KMH, along(d.speed, d.unit === 'mph' ? MPH : KMH)); T(String(d.speed), xl, y - 4, d.speed > 199 ? 74 : 80, '#fff', 'center', 700); T(d.unit, xl, y + 37, 20, GREY, 'center', 600);
  dial(ui, xr, y, [0, 1, 2, 3, 4, 5, 6, 7, 8], v, { red: 7 / 8, needle: now || COPPER, trail: now || COPPER2, small: 1.12 }); T(String(d.gear), xr, y - 3, 96, now || '#fff', 'center', 700); T('x1000', xr, y + 41, 15, GREY, 'center', 600);
  if (now) arc(xr, y, 112, 0, 7, 4, now);
  // outside them two thin arcs: the bottle on the left, how warm the tyres are on the right
  const side = (x, s, k, col, name) => { const m = s < 0 ? PI : 0, a = 0.62; arc(x, y, 126, m - a, m + a, 8, 'rgba(255,255,255,.14)'); const e = a * 2 * cl(k, 0, 1); if (s < 0) arc(x, y, 126, m - a * -1 - e, m + a, 8, col); else arc(x, y, 126, a - e, a, 8, col); T(name, s < 0 ? 6 : W - 6, 238, 21, INK, s < 0 ? 'left' : 'right', 600); };
  side(xl, -1, d.nos, d.nosOn ? '#fff' : '#58c2ff', 'NOS'); side(xr, 1, d.tyre, d.tyre > 0.85 ? '#ff4a42' : d.tyre < 0.3 ? '#6fa8ff' : '#dfe5d6', 'TYRES');
  // between them: a copper line that runs over and down round both dials, the station, and a few lamps
  const cx = W / 2; g.strokeStyle = COPPER2; g.lineWidth = 2.4; g.beginPath(); g.moveTo(xl + 118 * Math.cos(0.5), y + 118 * Math.sin(0.5)); g.arc(xl, y, 118, 0.5, -0.76, true); g.lineTo(cx - 60, 34); g.lineTo(cx + 60, 34); g.arc(xr, y, 118, PI + 0.76, PI - 0.5, true); g.stroke();
  T(d.gear === 'R' ? 'R' : 'D', cx - 34, 17, 20, GREY, 'center', 600); T('GT', cx + 4, 17, 22, INK, 'center', 700); const L = d.levels; for (let i = 0; i < 11; i++) { const k = L ? L[Math.floor((i / 11) * L.length)] : 0.06 + 0.1 * Math.abs(Math.sin(i * 1.9)); box(cx - 38 + i * 7, 84 - 40 * cl(k, 0.04, 1), 4.6, 40 * cl(k, 0.04, 1), L ? COPPER : '#5c4a42'); }
  const name = two(g, d.track || 'Radio', 116, `700 23px ${ui.F}`).slice(0, 2); name.forEach((t, i) => T(t, cx, 107 + i * 23, 23, INK, 'center', 700)); const sub = two(g, SAY[d.radio] || SAY.off, 116, `600 17px ${ui.F}`).slice(0, 2); sub.forEach((t, i) => T(t, cx, 107 + name.length * 23 + i * 17, 17, GREY, 'center', 600));
  { const Y = 226, lamp = (x, on, col, f) => { g.save(); g.translate(x, Y); g.strokeStyle = g.fillStyle = on ? col : 'rgba(255,255,255,.1)'; g.lineWidth = 2; f(); g.restore(); }; // lights on, grip lost, tyres too hot
    lamp(cx - 34, true, '#2fd06a', () => { g.beginPath(); g.arc(2, 0, 7, -q2, q2); g.closePath(); g.fill(); for (let i = -1; i < 2; i++) { g.beginPath(); g.moveTo(-3, i * 5); g.lineTo(-11, i * 5 + 2); g.stroke(); } });
    lamp(cx, Math.abs(d.lat) > 11 && d.tyre > 0.5, '#ffb020', () => { g.beginPath(); g.moveTo(0, -9); g.lineTo(10, 8); g.lineTo(-10, 8); g.closePath(); g.stroke(); g.fillRect(-1, -4, 2, 7); g.fillRect(-1, 4.5, 2, 2); });
    lamp(cx + 34, d.tyre > 0.85, '#ff4a42', () => { g.beginPath(); g.arc(0, 0, 8, 0, 7); g.stroke(); g.fillRect(-1, -5, 2, 6); g.fillRect(-1, 3, 2, 2); }); }

  // the display in the middle: a row of small squares, the music on a pale card, how hard the car leans beside it
  { const [x, y0, w, h] = CENTRE; g.save(); g.beginPath(); g.rect(x, y0, w, h); g.clip(); g.translate(x, y0); const b = g.createLinearGradient(0, 0, w, h); b.addColorStop(0, '#0e131c'); b.addColorStop(0.6, '#182231'); b.addColorStop(1, '#0c1017'); g.fillStyle = b; g.fillRect(0, 0, w, h); const card = (a, c, e, i, col) => { g.fillStyle = col; g.beginPath(); g.roundRect(a, c, e, i, 8); g.fill(); };
    ['#3fc46b', '#e24a5a', '#4a90e8'].forEach((c, i) => card(9, 14 + i * 30, 21, 21, c)); g.strokeStyle = INK; g.lineWidth = 2; g.beginPath(); g.roundRect(12, 114, 15, 15, 4); g.stroke();
    card(40, 9, 208, h - 18, 'rgba(214,226,244,.13)'); const nm = two(g, d.track || 'Radio', 188, `700 29px ${ui.F}`).slice(0, 2); nm.forEach((t, i) => T(t, 51, 31 + i * 28, 29, INK, 'left', 700)); T(SAY[d.radio] || SAY.off, 51, 88, 20, '#aab2c2', 'left', 600);
    for (let i = 0; i < 26; i++) { const k = L ? L[Math.floor((i / 26) * L.length)] : 0; box(51 + i * 7.3, 130 - 2 - k * 24, 4.6, 2 + k * 24, L ? COPPER : 'rgba(255,255,255,.3)'); }
    card(256, 9, 119, h - 18, 'rgba(214,226,244,.08)'); const X0 = 316, Y0 = 66, R = 42; for (const k of [1, 0.5]) arc(X0, Y0, R * k, 0, 7, 1.6, 'rgba(255,255,255,.28)'); line(X0 - R, Y0, X0 + R, Y0, 1, 'rgba(255,255,255,.2)'); line(X0, Y0 - R, X0, Y0 + R, 1, 'rgba(255,255,255,.2)'); const px = cl(d.lat / 13, -1, 1) * R, py = cl(-d.long / 13, -1, 1) * R; line(X0, Y0, X0 + px, Y0 + py, 3, 'rgba(224,124,58,.5)', 'round'); g.fillStyle = COPPER; g.beginPath(); g.arc(X0 + px, Y0 + py, 6.5, 0, 7); g.fill(); T(`${(Math.hypot(d.lat, d.long) / 9.81).toFixed(1)} g`, X0, 125, 20, INK, 'center', 600); g.restore(); }
  keys(ui, d);
}
/** what is printed on the keys of the console */
function keys(ui, d) {
  const { g, T } = ui, P = (k, f) => { const [x, y, w, h] = KEYS[k]; g.save(); g.translate(x + w / 2, y + h / 2); g.strokeStyle = g.fillStyle = '#c9cdd6'; g.lineWidth = 2; f(w, h); g.restore(); }, say = (k, size, col = '#c9cdd6') => P(k, () => T(k, 0, 1, size, col, 'center', 600)), path = (...p) => { g.beginPath(); p.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke(); };
  for (const k of ['AUTO', 'A/C', 'SYNC']) say(k, 16); for (const k of ['TEMP', 'FAN', 'VOLUME']) say(k, 15); for (const k of ['P', 'R', 'N', 'D']) say(k, 34, (k === 'R' ? d.gear === 'R' : k === 'D' && d.gear !== 'R') ? '#ff8a3c' : '#b9bdc6');
  P('screen', () => { path([-12, 7], [-9, -7], [9, -7], [12, 7], [-12, 7]); for (const x of [-4, 0, 4]) path([x, 4], [x, -4]); }); P('rear', () => { g.strokeRect(-11, -7, 22, 14); for (const x of [-4, 0, 4]) path([x, 4], [x, -4]); });
  for (const [k, o] of [['lock', 0], ['unlock', 5]]) P(k, () => { g.fillRect(-7, -1, 14, 10); g.beginPath(); g.arc(o, -2, 5, PI, 0); g.stroke(); }); P('hazard', () => { g.strokeStyle = RED; g.lineWidth = 2.6; path([0, -10], [11, 9], [-11, 9], [0, -10], [11, 9]); path([0, -3], [5, 5.5], [-5, 5.5], [0, -3]); }); P('air', () => { path([-13, 6], [-8, -1], [-4, -7], [6, -7], [10, -1], [13, 1], [13, 6], [-13, 6]); g.beginPath(); g.arc(0, 0, 3.5, 0.6, 5.2); g.stroke(); });
  P('START', () => { T('START', 0, -9, 23, INK, 'center', 700); T('STOP', 0, 12, 23, INK, 'center', 700); }); P('gt', () => T('GT', 0, 1, 28, INK, 'center', 700));
  P('damper', () => { path([0, -12], [0, -5]); g.strokeRect(-4, -5, 8, 10); path([0, 5], [0, 12]); }); P('pipe', () => { g.beginPath(); g.arc(-5, 0, 5, 0, 7); g.moveTo(12, 0); g.arc(7, 0, 5, 0, 7); g.stroke(); }); P('slip', () => { g.strokeRect(-6, -10, 12, 9); for (const s of [-1, 1]) path([s * 5, 2], [s * 8, 6], [s * 4, 9], [s * 7, 13]); }); P('park', () => T('P', 0, 1, 28, '#c9cdd6', 'center', 600));
  for (const [k, c] of [['heat', '#ff8a5a'], ['cool', '#6fb8ff']]) P(k, () => { g.lineWidth = 3.4; g.lineCap = g.lineJoin = 'round'; path([-9, -10], [-5, 7], [9, 7]); g.lineWidth = 2; g.strokeStyle = c; for (const x of [0, 6]) path([x, 1], [x + 2.5, -2.5], [x, -6], [x + 2.5, -10]); });
}
