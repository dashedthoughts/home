// The drawn sheet of one figure: four faces and the lines, collars, pockets and folds of the clothes, painted on a canvas
// once and laid over the coloured body. Transparent where nothing is drawn.
import { features, ink, shape, tone } from './faces.js';
import { SHEET } from './figure.js';

export function drawSheet(d, F, k = 1) {
  const W = 512 * k, H = 1024 * k, c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'); x.scale(k, k);
  // faces: open, shut, talking, glad
  for (const [i, o] of [[0, {}], [1, { open: 0 }], [2, { talk: 1 }], [3, { smile: 1, talk: 0.7 }]]) { const ox = (i % 2) * 256, oy = (i >> 1) * 256, s = 256 / 0.86; x.save(); x.beginPath(); x.rect(ox + 1, oy + 1, 254, 254); x.clip(); features(x, d.face || {}, d.skin, (a, b) => [ox + 128 + a * s, oy + 256 - b * s], s, o); x.restore(); }
  torso(x, d, F); legs(x, d); sleeve(x, d); return c;
}
const DK = '#120c1c', region = (x, r, f) => { x.save(); x.beginPath(); x.rect(r[0] * 512, r[1] * 1024, r[2] * 512, r[3] * 1024); x.clip(); f(); x.restore(); };
// a fold: a wedge of shadow with one sharp edge
const fold = (x, a, b, w, col) => { const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l, m = [(a[0] + b[0]) / 2 + nx * w * 0.6, (a[1] + b[1]) / 2 + ny * w * 0.6]; x.fillStyle = col; x.beginPath(); x.moveTo(a[0], a[1]); x.quadraticCurveTo(m[0] + nx * w, m[1] + ny * w, b[0], b[1]); x.quadraticCurveTo(m[0], m[1], a[0], a[1]); x.fill(); };

function torso(x, d, F) {
  const T = d.top || {}, Y = F.Y, k = F.k, y0 = T.hem === undefined ? Y.hip - 0.12 * k : Y.hip - T.hem * k, y1 = Y.neck + 0.17, col = T.color, line = tone(col, DK, 0.62), sh = tone(col, '#1a1030', 0.42, 0.75), hi = T.trim || tone(col, '#ffffff', 0.3);
  const P = (a, y) => [256 + a / Math.PI * 256, 512 + 256 * (1 - (y - y0) / (y1 - y0))]; // a: angle round the body, 0 ahead, + to the person's left
  const st = (pts, w, c = line) => ink(x, pts.map((p) => P(...p)), w, c), sp = (pts, c, sm = false) => shape(x, pts.map((p) => P(...p)), c, sm), N = Y.neck, S = Y.sh, C = Y.chest, V = Y.waist, bot = y0;
  region(x, SHEET.torso, () => {
    if (T.print === 'stripe') { x.fillStyle = tone(col, '#e8d8d0', 0.2, 0.8); for (let i = 0; i < 40; i++) x.fillRect(i * 12.8 + 3, 512, 1.8, 256); }
    if (T.cut === 'striped') { x.fillStyle = T.trim; for (let i = 0; i < 9; i++) x.fillRect(0, 512 + 60 + i * 24, 512, 10); }
    // folds: from the armpits, over the waist, pulled by the belt or the apron
    for (const s of [1, -1]) { fold(x, P(s * 1.15, S - 0.15 * k), P(s * 0.62, C - 0.3 * k), 7, sh); fold(x, P(s * 1.3, C - 0.2 * k), P(s * 0.8, V + 0.15 * k), -8, sh); fold(x, P(s * 1.5, V + 0.3 * k), P(s * 0.9, V - 0.12 * k), 9, sh); fold(x, P(s * 1.9, S - 0.2), P(s * 2.5, C - 0.4 * k), 8, sh); fold(x, P(s * 2.0, V + 0.4 * k), P(s * 2.8, V), 9, sh); }
    st([[Math.PI, S - 0.1], [Math.PI, V]], [0.5, 1.4, 0.5], tone(line, col, 0.4));
    const vee = (depth, w, c) => sp([[-w, y1], [-w * 0.92, N + 0.02], [0, depth], [w * 0.92, N + 0.02], [w, y1]], c);
    if (T.cut === 'kimono' || T.cut === 'samue') {
      const deep = T.cut === 'samue' ? S - 0.42 * k : S - 0.28 * k; vee(deep, 0.72, d.skin); if (T.cut === 'kimono') vee(deep + 0.12, 0.95, '#ece4d8'); if (T.cut === 'kimono') vee(deep + 0.24, 0.8, d.skin);
      const band = T.trim; sp([[-1.05, y1], [-0.72, S + 0.05], [0.42, V - 0.05], [0.62, V + 0.06], [-0.4, S - 0.02], [-0.5, y1]], band); sp([[1.05, y1], [0.72, S + 0.05], [-0.42, V - 0.05], [-0.62, V + 0.06], [0.4, S - 0.02], [0.5, y1]], band);
      st([[0.72, S + 0.05], [0.25, C + 0.1 * k], [-0.42, V - 0.05], [-0.5, bot]], [2.2, 2.4, 1.8, 1]); st([[0.4, S - 0.02], [0.0, C + 0.16 * k], [-0.62, V + 0.06]], [1.6, 1.8, 1.4]); st([[-0.72, S + 0.05], [-0.4, C + 0.38 * k]], [1.8, 1.2]);
    }
    if (['suit', 'coat', 'trench', 'cardigan', 'work', 'vest'].includes(T.cut)) {
      const open = { suit: V + 0.12 * k, coat: V + 0.35 * k, trench: C + 0.1 * k, cardigan: V - 0.35 * k, work: V - 0.1 * k, vest: V }[T.cut], w = T.cut === 'cardigan' || T.cut === 'work' ? 0.62 : 0.78;
      sp([[-w, y1], [-w * 0.8, S - 0.05], [-0.12, open], [0.12, open], [w * 0.8, S - 0.05], [w, y1]], T.inner); sp([[-0.2, y1], [-0.16, N], [0, S - 0.16], [0.16, N], [0.2, y1]], d.skin);
      if (T.tie) { sp([[-0.075, N - 0.06], [0.075, N - 0.06], [0.05, N - 0.2], [0.11, open + 0.1], [0, open - 0.02], [-0.11, open + 0.1], [-0.05, N - 0.2]], T.tie); st([[-0.06, N - 0.2], [0.06, N - 0.2]], [1.5, 1.5], tone(T.tie, DK, 0.5)); } else st([[0, S - 0.16], [0, open]], [1.2, 1]);
      const inS = tone(T.inner, '#1a1030', 0.4, 0.8); fold(x, P(w * 0.6, S - 0.2), P(0.12, open + 0.05), -7, inS); fold(x, P(-0.3, C), P(-0.06, open), 5, inS);
      if (T.cut === 'suit' || T.cut === 'coat' || T.cut === 'trench') for (const s of [1, -1]) { sp([[s * 0.5, N + 0.05], [s * 0.95, S - 0.12], [s * 0.78, S - 0.24], [s * 0.9, S - 0.32], [s * 0.1, open], [s * 0.34, S - 0.1]], tone(col, '#ffffff', 0.07)); st([[s * 0.9, S - 0.12], [s * 0.78, S - 0.24], [s * 0.9, S - 0.32], [s * 0.1, open]], [1.4, 1.6, 2, 1.8]); st([[s * 0.52, N], [s * 0.36, S - 0.12], [s * 0.1, open]], [1.4, 1.8, 1.8]); }
      else for (const s of [1, -1]) st([[s * w, y1], [s * w * 0.8, S - 0.05], [s * 0.13, open]], [2, 2.2, 2]);
      st([[0.1, open], [0.08, V - 0.3 * k], [0.12, bot]], [2, 1.8, 1.4]); x.fillStyle = tone(col, DK, 0.75); for (let i = 0; i < 3; i++) { const q = P(0.2, open - 0.1 - i * 0.42 * k); x.beginPath(); x.arc(q[0], q[1], 2.2, 0, 7); x.fill(); if (T.cut === 'trench') { const e = P(-0.42, open - 0.1 - i * 0.42 * k); x.beginPath(); x.arc(e[0], e[1], 2.2, 0, 7); x.fill(); } }
      for (const s of [1, -1]) { st([[s * 0.55, V - 0.18 * k], [s * 1.0, V - 0.14 * k]], [2.4, 2.4]); st([[s * 0.55, V - 0.24 * k], [s * 1.0, V - 0.2 * k]], [1, 1]); if (T.cut === 'work') { sp([[s * 0.5, C + 0.32 * k], [s * 0.98, C + 0.32 * k], [s * 0.98, C - 0.12 * k], [s * 0.74, C - 0.17 * k], [s * 0.5, C - 0.12 * k]], tone(col, DK, 0.1)); st([[s * 0.5, C + 0.2 * k], [s * 0.98, C + 0.2 * k]], [1.6, 1.6]); st([[s * 0.5, C + 0.32 * k], [s * 0.5, C - 0.12 * k], [s * 0.74, C - 0.17 * k], [s * 0.98, C - 0.12 * k], [s * 0.98, C + 0.32 * k]], [1, 1, 1, 1, 1]); } }
      if (T.cut === 'cardigan') { x.fillStyle = tone(col, DK, 0.3, 0.5); for (let i = 0; i < 128; i++) x.fillRect(i * 4, 746, 1.2, 22); }
      if (T.cut === 'suit') sp([[0.62, C + 0.12 * k], [0.95, C + 0.16 * k], [0.94, C + 0.24 * k], [0.62, C + 0.2 * k]], '#dcd9d2');
    }
    if (T.cut === 'shirt') { sp([[-0.55, y1], [-0.42, N + 0.02], [0, S - 0.24], [0.42, N + 0.02], [0.55, y1]], d.skin); for (const s of [1, -1]) { sp([[s * 0.44, y1], [s * 0.4, N], [s * 0.03, S - 0.26], [s * 0.5, S - 0.3], [s * 0.95, N - 0.02]], T.trim); st([[s * 0.4, N], [s * 0.03, S - 0.26], [s * 0.5, S - 0.3], [s * 0.95, N]], [1.4, 2, 1.8, 1]); } st([[0, S - 0.26], [0, bot]], [1.6, 1.2]); }
    if (T.cut === 'hoodie') { sp([[-0.42, y1], [-0.3, N + 0.03], [0, N - 0.1], [0.3, N + 0.03], [0.42, y1]], d.skin); st([[-0.9, y1], [-0.5, S - 0.02], [0, S - 0.22], [0.5, S - 0.02], [0.9, y1]], [2, 3, 3.4, 3, 2]); for (const s of [1, -1]) { st([[s * 0.16, S - 0.18], [s * 0.18, C + 0.15 * k]], [2.2, 2.6], T.trim); st([[s * 0.75, V - 0.3 * k], [s * 0.5, V + 0.25 * k], [0, V + 0.25 * k]], [1.6, 2, 1.8]); } }
    if (T.cut === 'striped' || T.cut === 'knit') { sp([[-0.6, y1], [-0.5, N], [0, N - 0.12], [0.5, N], [0.6, y1]], T.cut === 'knit' ? tone(col, DK, 0.12) : d.skin); st([[-0.62, N + 0.02], [0, N - 0.13], [0.62, N + 0.02]], [1.6, 2.4, 1.6]); if (T.cut === 'knit') { x.fillStyle = tone(col, DK, 0.35, 0.35); for (let i = 0; i < 86; i++) x.fillRect(i * 6, 530, 1.6, 240); } }
    if (T.cut === 'track') { st([[0, y1], [0, bot]], [2.4, 2.2], T.trim); st([[0.02, y1], [0.02, bot]], [0.8, 0.8]); for (const s of [1, -1]) { st([[s * 0.95, S - 0.02], [s * 0.7, C], [s * 0.9, V], [s * 1.0, bot]], [5, 6, 5, 5], T.trim); st([[s * 0.42, V - 0.1 * k], [s * 0.72, V + 0.22 * k]], [2, 2]); } }
    // trim: a thin line of another colour along the edge of the collar and the hem, a bow or a pin
    if (T.pipe) { const op = { cardigan: V - 0.35 * k, work: V - 0.1 * k, trench: C + 0.1 * k }[T.cut]; for (const s of [1, -1]) { if (op !== undefined && T.cut !== 'trench') st([[s * 0.7, y1], [s * 0.57, S - 0.05], [s * 0.2, op]], [2.4, 2.8, 2.4], T.pipe); if (T.cut === 'trench') st([[s * 0.84, S - 0.13], [s * 0.73, S - 0.24], [s * 0.84, S - 0.32], [s * 0.16, op + 0.03]], [1.6, 1.8, 2, 1.6], T.pipe); if (T.cut === 'shirt') st([[s * 0.86, N - 0.04], [s * 0.47, S - 0.27], [s * 0.09, S - 0.235]], [1.4, 2.4, 1.4], T.pipe); } if (T.cut === 'samue') { st([[0.66, S + 0.02], [0.2, C + 0.14 * k], [-0.42, V + 0.01]], [2, 2.4, 2], T.pipe); st([[-0.66, S + 0.02], [-0.36, C + 0.42 * k]], [2, 2], T.pipe); } if (T.cut !== 'shirt') st([[-Math.PI, bot + 0.1], [0, bot + 0.1], [Math.PI, bot + 0.1]], [2.4, 2.4, 2.4], T.pipe); }
    if (T.bow) { const y = S - 0.27; for (const s of [1, -1]) { sp([[0, y], [s * 0.05, y - 0.2], [s * 0.16, y - 0.34], [s * 0.03, y - 0.3]], tone(T.bow, '#1a1030', 0.35)); sp([[0, y + 0.02], [s * 0.17, y + 0.08], [s * 0.25, y], [s * 0.17, y - 0.09], [0, y - 0.03]], T.bow); st([[0, y + 0.02], [s * 0.17, y + 0.08], [s * 0.25, y], [s * 0.17, y - 0.09], [0, y - 0.03]], [1, 1.4, 1.4, 1], tone(T.bow, DK, 0.6)); } sp([[-0.045, y + 0.04], [0.045, y + 0.04], [0.045, y - 0.05], [-0.045, y - 0.05]], tone(T.bow, '#ffffff', 0.12)); }
    if (T.pin) st([[-0.09, C + 0.05 * k], [0.09, C + 0.05 * k]], [2.4, 2.4], T.pin);
    st([[-Math.PI, bot + 0.05], [0, bot + 0.05], [Math.PI, bot + 0.05]], [1.4, 1.4, 1.4], tone(line, col, 0.3));
  });
}
function legs(x, d) {
  const L = d.lower || {}, r = SHEET.legs, X = r[0] * 512, Yy = r[1] * 1024, col = L.color || '#333333', line = tone(col, DK, 0.62), sh = tone(col, '#140c28', 0.45, 0.75), P = (u, v) => [X + u * 256, Yy + v * 256]; // u 0..1 round, .5 ahead; v 0 top
  region(x, r, () => {
    if (L.type === 'skirt') for (let i = 0; i < 14; i++) { const u = (i + 0.5) / 14, w = 0.02 + 0.03 * ((i * 7) % 3); fold(x, P(u, 0.1 + ((i * 5) % 4) * 0.05), P(u + w, 1), 7, sh); }
    else if (L.type === 'kimono') { if (L.print === 'stripe') { x.fillStyle = tone(col, '#e8d8d0', 0.2, 0.8); for (let i = 0; i < 26; i++) x.fillRect(X + i * 10 + 2, Yy, 1.6, 256); } ink(x, [P(0.44, 0), P(0.41, 0.5), P(0.36, 1)], [2, 2.6, 2.2], line); for (const [a, b] of [[0.6, 0.72], [0.3, 0.2], [0.8, 0.86]]) fold(x, P(a, 0.35), P(b, 1), 8, sh); }
    else {
      const kn = L.type === 'shorts' ? 1.2 : 0.53; for (const [a, v0, b, v1, w] of [[0.3, 0.06, 0.52, 0.16, 7], [0.68, 0.08, 0.5, 0.2, -6], [0.2, kn - 0.08, 0.46, kn - 0.02, 8], [0.78, kn - 0.05, 0.56, kn + 0.03, -8], [0.24, kn + 0.08, 0.5, kn + 0.05, -6], [0.98, kn - 0.02, 0.84, kn + 0.06, 8], [0.02, kn, 0.16, kn + 0.07, 8], [0.3, 0.9, 0.55, 0.84, 6], [0.72, 0.93, 0.5, 0.89, -6], [0.86, 0.88, 0.99, 0.94, 6]]) if (v0 < 1) fold(x, P(a, v0), P(b, v1), w * (L.slim ? 0.5 : 1), sh);
      ink(x, [P(0.5, 0.18), P(0.5, 0.48), P(0.5, 0.94)], [0.6, 1.4, 0.8], tone(line, col, 0.45)); for (const u of [0.25, 0.75]) ink(x, [P(u, 0), P(u, 1)], [1.1, 0.9], tone(line, col, 0.3));
      if (L.print === 'side') for (const u of [0.25, 0.75]) ink(x, [P(u, 0), P(u, 1)], [7, 5], '#d8623e'); ink(x, [P(0, 0.965), P(1, 0.965)], [1.4, 1.4], line);
    }
  });
}
function sleeve(x, d) {
  const T = d.top || {}, r = SHEET.sleeve, X = r[0] * 512, Yy = r[1] * 1024, col = T.sleeveColor || T.color, line = tone(col, DK, 0.6), sh = tone(col, '#140c28', 0.42, 0.75), P = (u, v) => [X + u * 256, Yy + v * 256], long = !T.sleeve || T.sleeve === 'long';
  region(x, r, () => {
    if (T.print === 'stripe') { x.fillStyle = tone(col, '#e8d8d0', 0.2, 0.8); for (let i = 0; i < 16; i++) x.fillRect(X + i * 16 + 4, Yy, 2.4, 256); }
    if (T.cut === 'striped') { x.fillStyle = T.trim; for (let i = 0; i < 6; i++) x.fillRect(X, Yy + 40 + i * 44, 256, 18); }
    if (T.cut === 'track') for (const u of [0.25, 0.75]) ink(x, [P(u, 0), P(u, 1)], [13, 11], T.trim);
    const e = long ? 0.56 : 0.9; for (const [a, v0, b, v1, w] of [[0.1, 0.12, 0.4, 0.22, 9], [0.9, 0.1, 0.62, 0.24, -9], [0.32, e - 0.1, 0.56, e - 0.02, 9], [0.7, e - 0.06, 0.48, e + 0.03, -9], [0.3, e + 0.09, 0.55, e + 0.05, -8], [0.9, e - 0.06, 0.99, e + 0.04, 9], [0.02, e - 0.02, 0.18, e + 0.06, 9], [0.35, 0.86, 0.6, 0.8, 7], [0.75, 0.9, 0.55, 0.85, -7]]) if (v1 < 1) fold(x, P(a, v0), P(b, v1), w, sh);
    if (long) ink(x, [P(0, 0.93), P(1, 0.93)], [2.4, 2.4], T.cut === 'suit' ? '#dcd9d2' : line);
    if (T.cut === 'work') { x.fillStyle = T.trim; x.fillRect(X + 40, Yy + 58, 46, 30); }
  });
}
