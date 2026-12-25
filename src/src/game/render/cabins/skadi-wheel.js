// SKADI V8, what the driver holds and what he reads. A thick wheel cut flat at the foot: pale leather where the hands lie, bare weave over the top and round
// both lower corners, two broad arms with four keys each, a dark domed boss. Behind it a deep round hood, and in the hood a frame cast like a bird with
// its wings out: one round glass in the middle, a pod under each wing. No hand of metal turns in there: all three are drawn, in cyan and orange on night blue.
//   wheel(w, D)  the wheel in its own space, says where the wrists are          cluster(m, scr, D)  hood, frame, three glasses, column and stalks
//   display(m, scr, M, w)  the touch screen, wherever the console wants it       face(ui, d)         everything on the canvas
import { THREE, Parts, S, area, mat4, on, lin, ss, mix, fillet, rrect, inset, disc } from './kit.js';
import { flatRim } from './fittings.js';
import { SAY } from './dials.js';
import { emblem } from './emblems.js';

const { SOFT, SUEDE, GLOSS, METAL, CARBON, LED, KNOB, RUBBER, HOT, DARK, A, LINING: CAST } = S, TAU = Math.PI * 2, DEG = Math.PI / 180;
/** the colour of the lamps behind the keys, for look() */
export const LAMP = '#3f6dff';

// ---------------------------------------------------------------- the wheel. Local: z faces the driver, y is up the wheel
export const BAR = 0.0171; // half the rim, as the hands feel it
const SEC = Array.from({ length: 14 }, (_, i) => { const a = ((i + 0.5) / 14) * TAU, c = Math.cos(a), s = Math.sin(a), p = 0.86; return [Math.sign(c) * Math.abs(c) ** p * BAR, Math.sign(s) * Math.abs(s) ** p * 0.0176]; });
export function wheel(w, D) {
  const R = D.rim, path = flatRim(R, 0.835, 0.014), G0 = -0.56, G1 = 1.07; // the leather runs from below the arm to eleven and one o'clock
  const swell = (a) => { const q = Math.atan2(Math.sin(a), Math.abs(Math.cos(a))); return 0.965 + 0.09 * Math.exp(-(((q - 0.62) / 0.24) ** 2)); }, thumb = (a) => { const q = Math.atan2(Math.sin(a), Math.abs(Math.cos(a))); return 1 + 0.42 * Math.exp(-(((q - 0.74) / 0.17) ** 2)); }; // where the thumb rests the leather swells, towards the middle only
  const at = (a, u, v) => { const [x, y] = path(a), p = path(a - 0.012), q = path(a + 0.012), tx = q[0] - p[0], ty = q[1] - p[1], l = Math.hypot(tx, ty); return [x + (ty / l) * u, y - (tx / l) * u, v]; };
  // one piece of the rim from a to b. Its ends are drawn in, so every join is a true step. la, lb = how far the join leans along the rim on the inside
  const piece = (a, b, n, slot, k, { la = 0, lb = 0, step = 0.962 } = {}) => {
    const row = (t, g) => SEC.map(([u, v]) => { const e = ((BAR - u) / (2 * BAR)) * mix(la, lb, t), q = a + (b - a) * t + e, f = k(q) * g; return at(q, u * f * (u < 0 && slot === A ? thumb(q) : 1), v * f); }), L = Math.abs(b - a) * R, c = 0.0014 / L;
    w.loft([row(0, 0.6), row(0, step), row(c, 0.985), row(c * 2.2, 1), ...lin(0, 1, n + 1).slice(1, -1).map((t) => row(t, 1)), row(1 - c * 2.2, 1), row(1 - c, 0.985), row(1, step), row(1, 0.6)], slot, { loop: true, hard: 50 });
  };
  const lean = 0.115, one = () => 0.965;
  piece(G0, G1, 14, A, swell, { lb: -lean }); piece(Math.PI - G0, Math.PI - G1, 14, A, swell, { lb: lean });
  piece(G1 + 0.006, Math.PI - G1 - 0.006, 11, CARBON, one, { la: -lean, lb: lean });
  piece(Math.PI - G0 + 0.006, TAU + G0 - 0.006, 18, CARBON, one); // the foot in one run of weave, and on its flat a bare dark plate with slanted ends
  { const y = path(Math.PI * 1.5)[1]; w.plate(mat4(0, y + 0.001, 0.0178, -0.06), fillet([[-0.046, -0.0055], [0.046, -0.0055], [0.057, 0.0062], [-0.057, 0.0062]], 0.0014, 2), 0.004, GLOSS, { bevel: 0.0008 }); }
  for (const s of [1, -1]) for (const [p, q] of [[0.3, G1 - 0.2]]) // thread on the inside of the leather
    w.seam(w.trace((a, k) => { const g = s > 0 ? a : Math.PI - a, f = swell(g) * thumb(g); return at(g, -BAR * f * 0.99, 0.004 + k * 0.004); }, [[p, 0], [q, 0]], p > 0 ? 14 : 7), A, { two: false, w: 0.007, lift: 0.0006 });

  // the arms: leather runs in from the rim and takes the pod between two fingers
  for (const s of [1, -1]) {
    const x0 = 0.098, rows = lin(0, 1, 13).map((t) => { const top = mix(0.004, 0.0085, t) + 0.034 * ss(0.45, 1, t) ** 2.4, bot = -mix(0.047, 0.05, t) - 0.042 * ss(0.4, 1, t) ** 2, f = mix(0.0085, 0.0168, ss(0.08, 0.8, t)), b = -mix(0.013, 0.0115, t);
      return fillet([[bot, b], [bot, f], [top, f], [top, b]], 0.0125, 4).map(([y, z]) => [s * mix(x0, Math.sqrt(R * R - y * y) - 0.0035, t), y, z - 0.0012 * Math.sin(Math.PI * t)]); });
    w.loft(rows, A, { loop: true, hard: 60 });
  }
  // the pods: one plate of gloss weave from arm to arm behind the boss, a little arch over it
  const H = [0, -0.012], half = [[0.05, -0.064, 0], [0.072, -0.06, 0.004], [0.122, -0.052, 0.022], [0.142, -0.036, 0.024], [0.141, 0.0, 0.026], [0.114, 0.0125, 0.02], [0.074, 0.031, 0.006], [0.05, 0.031, 0]];
  for (const s of [1, -1]) { const o = fillet(half.map(([x, y, r]) => [x * s, y, r]), 0, 4); if (s < 0) o.reverse(); const M = mat4(0, 0, 0.0135, 0, s * -0.045); w.plate(M, o, 0.024, GLOSS, { bevel: 0.0042 }); w.face(on(M, 0, 0, -0.0045), inset(o, -0.0016), RUBBER);
    const P = on(M, s * 0.1035, -0.0195, 0.0002), kw = 0.0268, kh = 0.0222; w.plate(P, rrect(kw * 2 + 0.004, kh * 2 + 0.004, 0.0055, 3), 0.001, DARK, { bevel: 0.0005 }); // the well they sit in
    w.plate(on(P, 0, 0, 0.0009), rrect(kw * 2 - 0.004, 0.0009, 0.0003, 1), 0.0007, LED, { bevel: 0.0001 }); w.plate(on(P, 0, 0, 0.0009), rrect(0.0009, kh * 2 - 0.003, 0.0003, 1), 0.0007, LED, { bevel: 0.0001 }); // the blue cross between them
    for (const i of [-1, 1]) for (const j of [-1, 1]) { const K = on(P, i * kw * 0.5, j * kh * 0.5, 0.0004); w.plate(on(K, 0, 0, 0.0022), rrect(kw - 0.0026, kh - 0.0026, 0.0024, 2), 0.0022, DARK, { bevel: 0.0007 }); mark(w, on(K, 0, 0, 0.0025), s, i, j); } }
  { const arch = [...lin(12, 168, 15).map((g) => [Math.cos(g * DEG) * 0.0815 + H[0], Math.sin(g * DEG) * 0.0815 + H[1]]), ...lin(168, 12, 9).map((g) => [Math.cos(g * DEG) * 0.062, Math.sin(g * DEG) * 0.062 + H[1]])]; w.plate(mat4(0, 0, -0.016), arch, 0.012, CARBON, { bevel: 0.002 }); }
  // the boss: a dark dome with a second, flatter disc in it and in the middle of it the wolf
  w.turn(mat4(...H, 0), [[0.03, -0.05, DARK], [0.045, -0.03, DARK], [0.072, -0.014], [0.0762, -0.002], [0.0774, 0.008], [0.0764, 0.0165], [0.0735, 0.0245], [0.069, 0.0292], [0.0638, 0.0302], [0.0602, 0.028], [0.0585, 0.0238], [0.0574, 0.0215, RUBBER], [0.0562, 0.0218], [0.044, 0.0196], [0.024, 0.0184], [0.0001, 0.018]], DARK, { seg: 28, hard: 34 }); emblem(w, 'skadi', mat4(H[0], H[1] + 0.004, 0.0194), 1.18);
  for (const s of [1, -1]) { const o = [[0.112, -0.02, 0.004], [0.13, -0.02, 0.004], [0.1335, 0.022, 0.05], [0.1415, 0.073, 0.005], [0.1315, 0.073, 0.006], [0.1175, 0.022, 0.05]].map(([x, y, r]) => [x * s, y, r]); if (s < 0) o.reverse(); w.plate(mat4(0, 0, -0.033, -0.05), fillet(o, 0.004, 5), 0.0075, SOFT, { bevel: 0.0024 }); } // the paddles: tall, slim, dark
  return hold(w, R, BAR, 0.27);
}
/** two gloved hands closed round the rim, the right one drawn and turned over for the left. The bar runs along y, +x is outside, +z faces the driver. The fingers
 *  leave the knuckles outside, go round the back of the leather, and only their last joints come into sight on the inside: a rim this thick lets them get no further */
function hold(w, R, r, grip) {
  return [1, -1].map((s) => { const M = mat4(s * Math.cos(grip) * R, Math.sin(grip) * R, 0, 0, 0, s * grip, s, 1, 1), h = new Parts(), { GLOVE, RUBBER: CUFF, STITCH } = S;
    h.tube([[0.07, -0.088, 0.078, 0.021, 0.026], [0.061, -0.058, 0.057, 0.0215, 0.032], [0.05, -0.026, 0.036, 0.0215, 0.0395], [0.0415, 0.0, 0.018, 0.0195, 0.0435], [0.037, 0.004, 0.003, 0.0165, 0.0425], [0.031, 0.004, -0.013, 0.0125, 0.0405], [0.021, 0.003, -0.0245, 0.0095, 0.037], [0.012, 0.003, -0.028, 0.0004, 0.03]], GLOVE, 13, 16, 0.8); // wrist, back of the hand, knuckles, and the roots of the fingers in one piece
    for (let k = 0; k < 4; k++) { const y = 0.0365 - k * 0.0204, q = [0.0106, 0.0111, 0.0108, 0.0098][k], o = [0, 0.0016, 0.0008, -0.002][k], l = [0, 0.0035, 0.002, -0.003][k];
      h.tube([[0.034 + o, y, -0.002, q, q], [0.027 + o, y + 0.0005, -0.0195, q, q], [0.0105, y + 0.001, -0.0288, q, q], [-0.0075, y, -0.0285, q * 0.98, q * 0.98], [-0.0215, y - 0.001, -0.0195, q * 0.95, q * 0.98], [-0.0272, y - 0.002, -0.0065 + l * 0.6, q * 0.93, q * 0.98], [-0.0262, y - 0.0024, 0.006 + l, q * 0.88, q * 0.96], [-0.0218, y - 0.0027, 0.0142 + l, q * 0.78, q * 0.86], [-0.0182, y - 0.0028, 0.0182 + l, q * 0.5, q * 0.58], [-0.0166, y - 0.0028, 0.0194 + l, 0.0004, 0.0004]], GLOVE, 11, 10); }
    h.tube([[0.05, -0.05, 0.05, 0.0165, 0.018], [0.0425, -0.026, 0.0425, 0.0168, 0.0172], [0.0325, -0.004, 0.0365, 0.0148, 0.0142], [0.0215, 0.0135, 0.0325, 0.0124, 0.0118], [0.0085, 0.0265, 0.0288, 0.0114, 0.0106], [-0.0055, 0.0355, 0.0258, 0.0106, 0.0096], [-0.0145, 0.0405, 0.0205, 0.008, 0.0074], [-0.0185, 0.0425, 0.0172, 0.0004, 0.0004]], GLOVE, 14, 11); // the thumb lies across the leather and closes over it
    h.tube([[0.063, -0.073, 0.067, 0.0262, 0.0302], [0.066, -0.08, 0.072, 0.0272, 0.0315], [0.078, -0.104, 0.091, 0.029, 0.034]], CUFF, 4, 16, 0.85); h.tube([[0.0685, -0.0855, 0.0762, 0.0292, 0.0335], [0.0715, -0.0915, 0.0808, 0.0295, 0.034]], STITCH, 2, 16, 0.85);
    w.join(h, M); return new THREE.Vector3(0.08, -0.106, 0.094).applyMatrix4(M); });
}
/** the small white signs on the eight keys. s = which arm, i, j = which key */
function mark(w, M, s, i, j) {
  const bar = (x, y, a, b, r = 0) => w.face(on(M, x, y, 0, 0, 0, r), [[-a / 2, -b / 2], [a / 2, -b / 2], [a / 2, b / 2], [-a / 2, b / 2]], KNOB), t = 0.0009, vee = (x, d) => { for (const q of [-1, 1]) bar(x, q * 0.0012, 0.0036, t, -q * d * 0.78); };
  if (s < 0 && j > 0) { bar(0, 0, 0.0056, t); if (i > 0) bar(0, 0, t, 0.0056); } else if (s < 0) { vee(i * 0.0012, i); vee(i * -0.0014, i); }
  else if (j > 0 && i < 0) { bar(0, 0, 0.0052, 0.0013, 0.8); bar(-0.0021, -0.0014, 0.0022, 0.0018, 0.8); bar(0.0013, 0.0022, 0.0022, 0.0018, 0.8); } else if (j > 0) { bar(0, 0.0014, 0.0058, t); bar(0, -0.0002, 0.0058, t); bar(0, -0.0018, 0.0034, t); } else { bar(0, 0, 0.005, t); bar(i * 0.0018, 0.0009, 0.0026, t, -i * 0.78); bar(i * 0.0018, -0.0009, 0.0026, t, i * 0.78); }
}

// ---------------------------------------------------------------- the instruments. Everything is laid out in points of one drawing: P metres each, 0, 0 = the middle of the round glass, y down
const P = 0.00046, RD = 155, Q = 0.8; // Q = points of the canvas for one point of the drawing
const mir = (o) => o.map(([x, y, r]) => [-x, y, r]), up = (o, r = 0, seg = 4) => { const f = fillet(o.map(([x, y, q]) => [x * P, -y * P, (q ?? r) * P]), 0, seg); let a = 0; f.forEach((p, i) => { const q = f[(i + 1) % f.length]; a += p[0] * q[1] - q[0] * p[1]; }); return a < 0 ? f.reverse() : f; };
const FLAT = 97, CUT = Math.asin(FLAT / RD), ROUND = (r, flat, soft) => { const c = Math.asin(flat / r), n = 30, o = Array.from({ length: n + 1 }, (_, i) => { const a = c - (Math.PI + 2 * c) * (i / n); return [Math.cos(a) * r, Math.sin(a) * r, i === 0 || i === n ? soft : 0]; }); return o; };
const POD = [[276, 27, 16], [203, 25, 8], [194, 58, 40], [161, 103, 44], [104, 129, 24], [56, 135, 10], [44, 149, 8], [60, 164, 10], [112, 176, 14], [126, 208, 10], [291, 208, 14], [304, 192, 14], [297, 72, 40]];
const WINDOW = [[167, -97, 5], [187, -98, 9], [276, -20, 6], [272, -9, 6], [208, -7, 14], [195, -34, 30]];
const WING = [[172, -112, 6], [196, -114, 16], [309, -28, 34], [322, 20, 40], [327, 74, 40], [331, 130, 0], [330, 206, 18], [310, 230, 14], [102, 230, 16], [88, 208, 18], [58, 203, 14], [30, 206, 10]];
const LEFT = [256, 0], RIGHT = [464, 0], PY = 20; // where the three glasses lie on the canvas
export const SONG = [676, 0, 348, 205]; // and the touch screen

/** where the instruments stand: as far behind the wheel as the column is long, and exactly in the gap between the top of the rim and the boss */
export function place(D) {
  const K = mat4(...D.wheel, -D.tilt), eye = new THREE.Vector3(...D.eye), v = new THREE.Vector3(), down = (p) => { v.set(...p).applyMatrix4(K); return Math.atan2(eye.y - v.y, eye.z - v.z); };
  const a1 = down([0, D.rim - BAR * 0.97, 0.004]), z = D.wheel[2] - 0.205, far = eye.z - z, a = a1 + Math.atan((RD + 3) * P / (far / Math.cos(a1))) * 1.0;
  return { K, C: mat4(D.wheel[0], eye.y - Math.tan(a) * far, z, -a * 0.94), a, clear: Math.atan2(D.eye[1] - D.base[0], D.eye[2] - D.base[1]) - 3 * DEG };
}
/** a glass of any outline with its piece of the canvas */
function glass(scr, M, o, to) { const st = scr.p.length / 3, v = new THREE.Vector3(); for (const [x, y] of o) { v.set(x, y, 0).applyMatrix4(M); scr.p.push(v.x, v.y, v.z); const [a, b] = to(x / P, -y / P); scr.u.push(Math.min(1, Math.max(0, a / 1024)), Math.min(1, Math.max(0, 1 - b / 256))); } for (const t of THREE.ShapeUtils.triangulateShape(o.map((q) => new THREE.Vector2(...q)), [])) scr.i.push(st + t[0], st + t[1], st + t[2]); }

/** the front of the frame, cut in two down the middle so that every opening lies cleanly in its piece: the right half, and the same turned over */
function plateFace(m, F, out, holes) {
  const right = (o) => { const r = []; o.forEach((a, i) => { const b = o[(i + 1) % o.length]; if (a[0] >= 0) r.push(a); if (a[0] * b[0] < 0) r.push([0, mix(a[1], b[1], a[0] / (a[0] - b[0]))]); }); return r; }, order = (o) => { const i = o.findIndex((a, k) => a[0] < 1e-9 && o[(k + 1) % o.length][0] > 1e-9); return [...o.slice(i), ...o.slice(0, i)]; };
  const O = order(right(out)), H = order(right(holes[0])), half = [...O, ...H.slice().reverse()], inner = holes.slice(1).filter((h) => h[0][0] > 0); // from the foot up the outside, over the top, and back down round the glass
  m.face(F, half, CAST, { holes: inner }); m.face(F, half.map(([x, y]) => [-x, y]).reverse(), CAST, { holes: inner.map((h) => h.map(([x, y]) => [-x, y]).reverse()) });
}
export function cluster(m, scr, D, { hood = SUEDE, lip = SUEDE } = {}) {
  const { K, C, clear } = place(D), X = D.wheel[0], eye = D.eye;
  // the frame: cast, with soft shoulders, holes and all
  const ring = lin(0, 1, 17).map((t) => { const a = -Math.PI / 2 + mix(-50, 50, t) * DEG; return [Math.cos(a) * 181, Math.sin(a) * 181]; });
  const out = up([...ring, ...WING.map((q) => q), [0, 216, 10], ...mir(WING).reverse()], 0, 4), holes = [up(ROUND(RD + 1, FLAT + 1, 14)), up(POD, 0, 3), up(mir(POD), 0, 3), up(WINDOW, 0, 3), up(mir(WINDOW), 0, 3)], F = on(C, 0, 0, 0.007);
  { const at = (o, k, z) => inset(o, k).map((q) => [...q, z]); m.loft([at(out, 0, -0.012), at(out, 0, -0.008), at(out, 0.0012, -0.0044), at(out, 0.0028, -0.0016), at(out, 0.005, 0)], CAST, { loop: true, M: F, hard: 60 });
    const soft = [0.0044, 0.0054, 0.0054, 0.0048, 0.0048]; for (const [i, h] of holes.entries()) m.loft([at(h, -soft[i], 0), at(h, -soft[i] * 0.45, -0.0011), at(h, -soft[i] * 0.12, -0.003), at(h, 0, -0.0055), at(h, 0, -0.012)], CAST, { loop: true, M: F, hard: 60 }); plateFace(m, F, inset(out, 0.005), holes.map((h, i) => inset(h, -soft[i]))); }
  { const h = holes[0], thin = (y) => mix(1, 0.42, ss(-0.012, 0.045, y)), O = [0.0015, 0.0098].map((k) => inset(h, -k)), R0 = (k, z) => O[0].map((q, i) => { const f = thin(q[1]), e = ((k - 0.0015) / 0.0083) * f; return [mix(q[0], O[1][i][0], e), mix(q[1], O[1][i][1], e), z * mix(0.6, 1, f)]; }); m.loft([R0(0.0015, -0.003), R0(0.0012, 0.0006), R0(0.0026, 0.0018), R0(0.0054, 0.002), R0(0.0082, 0.0012), R0(0.0098, -0.0002)], CAST, { loop: true, M: F, hard: 60 }); } // a round collar stands up about the middle glass
  { const B = up([[-24, 112, 6], [24, 112, 6], [22, 142, 8], [0, 172, 5], [-22, 142, 8]], 0, 3); m.plate(on(F, 0, 0, 0.0026), B, 0.003, METAL, { bevel: 0.0012 }); } // where others hang their arms: a bare plate
  // the three glasses
  glass(scr, C, up(ROUND(RD + 3, FLAT + 3, 12)), (x, y) => [128 + x * Q, 126 + y * Q]); const grow = (o) => inset(o, -0.0008);
  glass(scr, C, grow(up(mir(POD))), (x, y) => [LEFT[0] + (x + 304) * Q, (y - PY + 1) * Q]); glass(scr, C, grow(up(POD)), (x, y) => [RIGHT[0] + (x - 41) * Q, (y - PY + 1) * Q]);
  // the hood: a deep round drum in dark suede. Its brow stays under the road and its back falls away behind the brow, so the driver never sees more of it than its edge
  const zl = 0.062, c0 = new THREE.Vector3(0, 0, zl).applyMatrix4(C), topA = clear + 1.3 * DEG, wantY = eye[1] - Math.tan(topA) * (eye[2] - c0.z + 0.03), cosA = new THREE.Vector3(0, 1, 0).transformDirection(C).y, top = Math.max((wantY - c0.y) / cosA, RD * P + 0.012), low = 0.166, rx = 0.172, mid = (top - low) / 2, ry = (top + low) / 2, n = 33, v = new THREE.Vector3();
  const E = (t, k, z) => { const c = Math.cos(t), s = Math.sin(t), p = s < 0 ? 0.8 : 0.94; v.set(Math.sign(c) * Math.abs(c) ** p * (rx - (1 - k) * 0.2), mid + Math.sign(s) * Math.abs(s) ** p * (ry - (1 - k) * 0.2), z).applyMatrix4(C); return v.toArray(); };
  const back = (t, k) => { const p = E(t, 1.012, zl - 0.014), f = (k - 1) / 0.9, x = X + (p[0] - X) * (1 - 0.1 * f * f), y = eye[1] - (eye[1] - p[1]) * k, up_ = p[1] > c0.y ? 1 : 0; const yy = up_ ? y - 0.05 * f * f - 0.004 * f : mix(p[1], y, 0.35); return [x, yy, eye[2] - (eye[2] - p[2]) * k]; };
  const sect = (t) => [E(t, 0.02, -0.008), E(t, 0.86, -0.008), E(t, 0.872, 0.004), E(t, 0.885, zl - 0.012), E(t, 0.905, zl - 0.001), E(t, 0.95, zl + 0.003), E(t, 0.99, zl - 0.002), E(t, 1.004, zl - 0.008), E(t, 1.012, zl - 0.014), back(t, 1.15), back(t, 1.45), back(t, 1.9)];
  const rows = Array.from({ length: n }, (_, j) => sect((j / n) * TAU)); m.loft(rows, (i) => (i < 1 ? RUBBER : i < 3 ? hood : i < 7 ? lip : hood), { ring: true, hard: 48 });
  m.seam(m.trace((t, k) => { const a = E(t, 1.006, zl - 0.0095), b = E(t, 1.012, zl - 0.014); return [0, 1, 2].map((q) => mix(a[q], b[q], 0.5 + k)); }, lin(-0.3, Math.PI + 0.3, 11).map((t) => [t, 0]), 56), hood, { two: false, w: 0.0045 });

  // the column: a cowl of weave on the wheel's own axis, and the two stalks with their round tips of metal
  const cowl = fillet([[-0.046, -0.05], [0.046, -0.05], [0.054, 0.012], [0.034, 0.036], [-0.034, 0.036], [-0.054, 0.012]], 0.014, 3), put = (z, k, dy = 0) => cowl.map(([x, y]) => [x * k, y * k + dy, z]); m.loft([put(-0.052, 0.72), put(-0.054, 0.86), put(-0.06, 0.93), put(-0.16, 1, -0.004), put(-0.34, 1.05, -0.02)], CARBON, { loop: true, M: K }); m.face(on(K, 0, 0, -0.052), put(0, 0.73).map(([x, y]) => [x, y]), RUBBER);
  for (const s of [1, -1]) { const pt = (x, y, z) => new THREE.Vector3(s * x, y, z).applyMatrix4(K).toArray(), a = pt(0.044, 0.012, -0.095), b = pt(0.14, 0.034, -0.084), c = pt(0.236, 0.05, -0.066); m.sweep([[...a, 1.25], [...b, 1], [...c, 0.95]], disc(0.0066, 9), DARK, { n: 6 });
    const T = new THREE.Matrix4().lookAt(new THREE.Vector3(...c), new THREE.Vector3(...b), new THREE.Vector3(0, 1, 0)).setPosition(...c); m.turn(T, [[0.006, -0.004, DARK], [0.0088, -0.003], [0.01, -0.001], [0.01, 0.021], [0.009, 0.0236], [0.0072, 0.0242], [0.0001, 0.0236, DARK]], METAL, { seg: 18 }); }
  return { C, K };
}
/** the touch screen: dark glass in a bevelled well. M = the middle of the glass, w = its width (0.153 on the real scale) */
export function display(m, scr, M, w = 0.153) {
  const h = w * 0.69, o = rrect(w + 0.012, h + 0.0085, 0.005, 3), I = rrect(w + 0.001, h + 0.001, 0.002, 3), z = (q, d) => q.map((a) => [a[0], a[1], d]);
  m.loft([z(inset(o, -0.0016), -0.0005), z(inset(o, -0.0004), 0.0032), z(o, 0.0038), z(inset(o, 0.0012), 0.0036), z(I, -0.0008), z(inset(I, 0.001), -0.0012)], RUBBER, { loop: true, M, hard: 30 }); glass(scr, M, rrect(w, h, 0.002, 3), (x, y) => [SONG[0] + SONG[2] * ((x * P) / w + 0.5), SONG[1] + SONG[3] * ((y * P) / h + 0.5)]);
}

// ---------------------------------------------------------------- the faces
const NIGHT = '#060918', CYAN = '#04d0fa', PALE = '#80e7fc', BLUE = '#2fa6dc', RAY = '#3d6f96', NEEDLE = '#f0602a', RED = '#ff4a30', GREEN = '#a2ec4a', INK = '#f2f5f8', FAM = '"Chakra Petch", Rajdhani, sans-serif';
export function face(ui, d) {
  const { g, arc, box, line, hot, clamp } = ui, T = (s, x, y, z, c = INK, a = 'center', w = 500, wide = 1.42) => { g.save(); g.translate(x, y); g.scale(wide, 1); ui.T(s, 0, 0, z, c, a, w, FAM); g.restore(); }, now = hot(d), v = clamp(d.rpm, 0, 1), mph = d.unit === 'mph'; box(0, 0, 1024, 256, '#04060f');

  // ---- the round glass. Thin wide figures, and much black between them
  const cx = 128, cy = 126, a0 = 159 * DEG, sp = 223 * DEG, rad = g.createRadialGradient(cx, cy, 20, cx, cy, 130); rad.addColorStop(0, '#0a1024'); rad.addColorStop(1, '#04060e'); box(0, 0, 256, 206, rad);
  // engine speed: a narrow bar of cyan out where the ticks are, bright at its head and fading behind. The scale ends at eight, the last two in red
  if (now) arc(cx, cy, 108, a0 - 0.05, a0 + sp + 0.05, 18, now);
  { const e = a0 + sp * v, n = 30; if (v > 0.005) { for (let i = 0; i < n; i++) { g.globalAlpha = 0.9 * (i / (n - 1)) ** 2.2; arc(cx, cy, 108, a0 + ((e - a0) * i) / n, a0 + ((e - a0) * (i + 1)) / n + 0.004, 6.5, now || '#12a4dc'); } g.globalAlpha = 1; arc(cx, cy, 108, e - 0.022, e, 10, '#e8fbff'); } }
  for (let i = 0; i <= 16; i++) { const a = a0 + (sp * i) / 16, big = i % 2 === 0, c = Math.cos(a), s = Math.sin(a), red = i >= 14, k = now ? '#05070f' : red ? RED : INK; line(cx + c * (big ? 101 : 104), cy + s * (big ? 101 : 104), cx + c * 114, cy + s * 114, big ? 3.4 : 2.2, k); if (big) T(String(i / 2), cx + c * 91, cy + s * 91, 13.5, red ? RED : INK, 'center', 400, 1.4); }
  // road speed: a thin blue arc, sixteen figures, one long orange hand from the ring to the arc
  const top = mph ? 300 : 450, step = top / 15; arc(cx, cy, 78, a0, a0 + sp, 2, BLUE);
  for (let i = 0; i <= 15; i++) { const a = a0 + (sp * i) / 15, c = Math.cos(a), s = Math.sin(a); line(cx + c * 75, cy + s * 75, cx + c * 79, cy + s * 79, 1.4, PALE); if (i % 2 === 0 || i < 5 || i > 10 || mph) T(String(i * step), cx + c * (62 - 1.5 * Math.abs(c)), cy + s * 67, 7.6, INK, 'center', 400, i > 4 && i < 11 ? 1.2 : 1.42); }
  { const a = a0 + sp * clamp(d.speed / top, 0, 1.01), c = Math.cos(a), s = Math.sin(a), q = 2.1; g.fillStyle = NEEDLE; g.beginPath(); g.moveTo(cx + c * 38 - s * q, cy + s * 38 + c * q); g.lineTo(cx + c * 87 - s * 0.7, cy + s * 87 + c * 0.7); g.lineTo(cx + c * 87 + s * 0.7, cy + s * 87 - c * 0.7); g.lineTo(cx + c * 38 + s * q, cy + s * 38 - c * q); g.fill(); }
  // the glowing ring with the figures you drive by, and two small lines of white under it
  g.fillStyle = '#050816'; g.beginPath(); g.arc(cx, cy, 39, 0, TAU); g.fill(); const lit = now || '#24a4e8'; for (const [w, k] of [[15, 0.1], [10, 0.22], [5, 0.7]]) { g.globalAlpha = k; arc(cx, cy, 38, 0, TAU, w, lit); } g.globalAlpha = 1; arc(cx, cy, 38, 0, TAU, 2, '#b9ecff');
  T(String(d.speed), cx, cy - 11, d.speed > 99 ? 27 : 30, '#ffffff', 'center', 500, 1.24); T(d.unit, cx, cy + 7, 9, '#c9d6e4'); T(String(d.gear), cx, cy + 23, 21, now || GREEN, 'center', 600, 1.35);
  T('428', cx, cy + 49, 7.4); T('18.6', cx, cy + 57, 7.4); T(d.unit, 47, 181, 9);
  // boost, straight along the foot: short red ticks and a thin bar
  { const x = (b) => 76 + ((b + 1) / 3) * 104, b = clamp(-0.7 + 0.5 * v + 2.2 * (d.load || 0), -1, 2), q = g.createLinearGradient(x(-1) - 6, 0, x(0), 0); q.addColorStop(0, 'rgba(230,40,30,0)'); q.addColorStop(0.3, 'rgba(230,40,30,.34)'); q.addColorStop(1, 'rgba(230,40,30,0)'); box(x(-1) - 6, 192, 46, 12, q); { const w = x(b) - x(-1), f = g.createLinearGradient(x(-1), 0, x(-1) + Math.max(1, w), 0); f.addColorStop(0, 'rgba(230,40,30,.1)'); f.addColorStop(1, 'rgba(230,40,30,.5)'); box(x(-1), 198, w, 5, f); } for (let i = 0; i <= 6; i++) box(x(-1 + i / 2) - 0.8, i % 2 ? 197 : 194, 1.6, i % 2 ? 6 : 9, RED); for (const k of [-1, 0, 1, 2]) T(String(k), x(k), 189, 9); T('bar', x(1.5), 189, 8); }

  pod(ui, T, d, v, -1); pod(ui, T, d, v, 1); screen(ui, (t, x, y, z, c = INK, a = 'center', w = 600) => ui.T(t, x, y, z, c, a, w, FAM), d);
}
/** a pod is one fan about a small ring: a temperature over it, a pressure beside it, a long scale under it. s = -1 left, 1 right (its mirror image; words and figures never are) */
function pod(ui, T, d, v, s) {
  const { g, box, line, arc, clamp } = ui, L = s < 0, bx = L ? 256 : 464, cx = L ? bx + 103 * Q : bx + 162 * Q, cy = 107 * Q, X = (a) => cx + s * a * Q, Y = (b) => cy + b * Q; g.save(); g.beginPath(); g.rect(bx, 0, 208, 152); g.clip(); box(bx, 0, 208, 152, '#04060e');
  const rays = (n, a, b, col, w = 1.2) => { for (let i = 0; i <= n; i++) { const t = (a + ((b - a) * i) / n) * DEG; line(cx, cy, cx + s * Math.cos(t) * 170, cy - Math.sin(t) * 170, w, col); } }, wedge = (a, b, col) => { g.fillStyle = col; g.beginPath(); g.moveTo(cx, cy); g.arc(cx, cy, 220, s > 0 ? -b * DEG : Math.PI + a * DEG, s > 0 ? -a * DEG : Math.PI + b * DEG); g.fill(); };
  const blue = () => { const q = g.createRadialGradient(cx, cy, 24, cx, cy, 120); q.addColorStop(0, '#0f4a6b'); q.addColorStop(1, '#0c9cc6'); return q; };
  // over the ring: a fan, filled up to the reading. Left the tyres, right the water
  const temp = L ? clamp(d.tyre, 0, 1) : 0.42 + 0.12 * v, hotT = L && d.tyre > 0.85, f0 = 25, f1 = 84; wedge(f0, mix(f0, f1, temp), hotT ? RED : L && d.tyre < 0.3 ? '#5a8df5' : blue()); rays(6, f0, f1, '#7fb4d8');
  // the box beside it, inside its own blue line with a round shoulder
  const cut = (x, y, r) => { g.beginPath(); g.moveTo(X(-140), Y(y)); g.lineTo(X(x - r), Y(y)); g.quadraticCurveTo(X(x), Y(y), X(x), Y(y + r)); g.lineTo(X(x), Y(140)); }, dark = () => { cut(42, -56, 14); g.lineTo(X(-140), Y(140)); g.fillStyle = '#04060e'; g.fill(); };
  dark(); box(Math.min(X(120), X(42)), Y(-40), 78 * Q, 90 * Q, '#04060e'); rays(7, -24, 14, '#6d9dc0'); dark(); cut(42, -56, 14); g.strokeStyle = BLUE; g.lineWidth = 2; g.stroke(); line(X(42), Y(-40), X(110), Y(-40), 2, BLUE);
  // under it: power at the left, nitrous at the right, both from the inside outwards
  const y0 = 41, u0 = 92, u1 = -38, val = L ? clamp((d.load || 0) * (0.25 + 0.8 * v), 0, 1) : clamp(d.nos, 0, 1), foot = mix(u1, u0, val); g.fillStyle = '#04060e'; g.fillRect(bx, Y(y0), 208, 60); { const a = X(u1), b = X(foot); g.fillStyle = d.nosOn && !L ? '#ffffff' : blue(); if (val > 0.01) g.fillRect(Math.min(a, b), Y(y0), Math.abs(b - a), 60); }
  for (let i = 0; i <= 12; i++) { const x = mix(u1, u0, i / 12); line(X(x * 0.93), Y(i % 2 ? 66 : 62), X(x * 1.1), Y(98), 1.1, i % 2 ? '#6d9dc0' : '#bfe0f4'); }
  g.beginPath(); g.moveTo(X(120), Y(y0)); g.lineTo(X(u1 + 6), Y(y0)); g.quadraticCurveTo(X(u1 - 6), Y(y0), X(u1 - 6), Y(y0 + 13)); g.lineTo(X(u1 - 6), Y(120)); g.strokeStyle = PALE; g.lineWidth = 2; g.stroke();
  const ink = !L && d.nosOn ? '#0a1020' : INK, tag = (t, x, y, z = 11, c = INK, w = 500, k = 1.42) => T(t, X(x), Y(y), z, c, 'center', w, k);
  if (L) { ['0', '200', '400', '600', '800', '1000', '1200'].forEach((t, i) => tag(t, [-30, -14, 3, 20, 37, 53, 69][i], i % 2 ? 58 : 50, 7.2, INK, 500, 1.15)); tag('150', 25, -84); tag('90', 62, -72); tag('40', 78, -48); }
  else { ['0', '1/4', '1/2', '3/4', '1/1'].forEach((t, i) => tag(t, [-30, -7, 18, 43, 67][i], 51, 8.6, ink, 500, 1.2)); tag('130', 25, -84); tag('90', 62, -72); tag('40', 78, -48); }
  [['6', -20], ['4', 0], ['2', 20]].forEach(([t, y]) => tag(t, 86, y)); tag('bar', 82, 33, 8);
  // the small ring and its orange hand
  { const p = L ? 0.3 + 0.55 * v : 0.45 + 0.35 * (d.throttle || 0), a = mix(-22, 14, p) * DEG, c = Math.cos(a), q = -Math.sin(a), z = 74 * Q; g.fillStyle = NEEDLE; g.beginPath(); g.moveTo(cx + s * c * 9, cy + q * 9 - 2.6); g.lineTo(cx + s * c * z, cy + q * z); g.lineTo(cx + s * c * 9, cy + q * 9 + 2.6); g.fill(); g.fillStyle = '#050816'; g.beginPath(); g.arc(cx, cy, 9, 0, TAU); g.fill(); arc(cx, cy, 9, 0, TAU, 2, BLUE); }
  // small signs: an oil can, a thermometer in water, a pump. The two that matter in the game stand in words
  const can = (x, y) => { box(x - 5, y - 2, 9, 6, INK); line(x + 4, y + 2, x + 10, y - 3, 1.4, INK); line(x - 5, y - 1, x - 9, y - 4, 1.4, INK); line(x - 2, y - 4, x + 2, y - 4, 1.4, INK); };
  if (L) { T('TYRE', X(17), Y(-38), 10.5, hotT ? RED : INK, 'center', 600); T('°C', X(-15), Y(-38), 8); can(X(16), Y(24)); T('bhp', X(-22), Y(31), 8.5); }
  else { const x = X(17), y = Y(-38); line(x, y - 6, x, y + 4, 2, INK); line(x, y - 5, x + 4, y - 5, 1.1, INK); line(x, y - 2, x + 4, y - 2, 1.1, INK); for (const k of [-7, 7]) line(x + k - 2.5, y + 5, x + k + 2.5, y + 5, 1.2, INK); T('°C', X(-8), Y(-38), 8); T('Fuel', X(16), Y(28), 8); T('NOS', X(-24), Y(27), 10.5, d.nosOn ? '#ffffff' : d.nos > 0.02 ? CYAN : '#7f8fa3', 'center', 600);
    const p = X(-52), q = Y(56); box(p - 4, q - 6, 7, 12, INK); box(p - 2.6, q - 4.4, 4.2, 3.6, '#04060e'); line(p - 5.5, q + 6.4, p + 4.5, q + 6.4, 1.4, INK); line(p + 3, q - 1, p + 6, q - 1, 1.1, INK); line(p + 6, q - 4, p + 6, q + 4, 1.1, INK); }
  // the lamps in the arm of the frame: the brake at the left, side lights and belt at the right
  if (L) { const c = d.speed < 1 || d.brake > 0.05 ? '#ff5a2a' : '#8c3a20', x = X(-104), y = Y(10); arc(x, y, 6.5, 0, TAU, 1.8, c); T('P', x, y + 0.5, 9.5, c, 'center', 600, 1.1); arc(x, y, 9.6, 2.4, 3.9, 1.7, c); arc(x, y, 9.6, -0.75, 0.75, 1.7, c); }
  else { const x = X(-118), y = Y(10); g.fillStyle = '#58d24a'; for (const k of [-1, 1]) { g.beginPath(); g.arc(x + k * 2.4, y, 4, k < 0 ? Math.PI / 2 : -Math.PI / 2, k < 0 ? Math.PI * 1.5 : Math.PI / 2); g.fill(); for (const e of [-3, 0, 3]) line(x + k * 5, y + e, x + k * 10, y + e * 1.4, 1.4, '#58d24a'); } const u = X(-90); g.fillStyle = '#e8452e'; g.beginPath(); g.arc(u, y - 5.5, 2.6, 0, TAU); g.fill(); line(u, y - 2, u, y + 6.5, 5.4, '#e8452e'); line(u - 4.5, y + 5, u + 4.5, y - 2, 1.4, '#04060e'); }
  g.restore();
}
/** the touch screen, dark grey: a row of tabs, a column of grey keys, two boxed rows with one orange key each. Over them the line of the radio */
function screen(ui, T, d) {
  const { g, box, line } = ui, [x, y, w, h] = SONG, bg = g.createLinearGradient(0, y, 0, y + h); bg.addColorStop(0, '#20242a'); bg.addColorStop(1, '#14171b'); box(x, y, w, h, bg); const ON = '#f09a1e', on_ = d.radio === 'playing' || d.radio === 'loading';
  const key = (a, b, c, e, t, hot, z = 14) => { const q = g.createLinearGradient(0, b + y, 0, b + y + e); q.addColorStop(0, hot === 1 ? '#f2a02c' : hot ? '#aab2bc' : '#575e68'); q.addColorStop(1, hot === 1 ? '#d47c10' : hot ? '#7e8792' : '#343a43'); box(x + a, y + b, c, e, q); box(x + a, y + b, c, 1.3, hot === 1 ? '#ffc878' : '#7d8590'); if (t) T(t, x + a + c / 2, y + b + e / 2 + 1, z, hot ? '#1a1408' : '#cdd4dc', 'center', 600); };
  { const t = d.track || 'Radio', m = w - 24; let z = 18; g.font = `500 ${z}px ${FAM}`; z *= Math.min(1, m / Math.max(1, g.measureText(t).width)); ui.T(t, x + 12, y + 15, Math.max(13, z), '#ffffff', 'left', 500, FAM); }
  T(SAY[d.radio] || SAY.off, x + 12, y + 38, 18, on_ ? ON : '#c4ccd6', 'left', 600); { const n = 12, lv = d.levels; for (let i = 0; i < n; i++) { const e = 2 + (lv ? lv[Math.floor((i / n) * lv.length)] : 0) * 18; box(x + w - 82 + i * 6, y + 49 - e, 4, e, lv ? ON : '#4a515b'); } }
  ['SOUND', 'MAP', 'CLIMA', 'CAR', 'SET'].forEach((t, i) => key(6 + i * 67.6, 57, 65, 24, t, i === 0 ? 2 : 0, 13)); ['1', '2', '3', '4'].forEach((t, i) => key(6, 88 + i * 28.5, 50, 25, t, i === 3 ? 2 : 0, 13));
  [['TONE', ['LOW', 'MID', 'HIGH'], 1], ['STAGE', ['LEFT', 'ALL', 'RIGHT'], 0]].forEach(([name, keys, k], j) => { const b = 92 + j * 57; g.strokeStyle = '#6a727d'; g.lineWidth = 1.3; g.strokeRect(x + 64, y + b, w - 72, 49); box(x + 64 + (w - 72) / 2 - 28, y + b - 4, 56, 8, '#191c21'); T(name, x + 64 + (w - 72) / 2, y + b + 1, 10, '#aeb6c0'); keys.forEach((t, i) => key(71 + i * 90, b + 11, 84, 30, t, i === k ? 1 : 0, 15)); });
}
