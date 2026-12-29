// KOLBEN 12 from the saddle: you sit up behind wide bars, one small dash over the lamp, and the road starts right under it.
import { S, lin } from './kit.js';
import { saddleOf, clockTime, degrees } from './saddle.js';
const W = 1024, H = 448, INK = '#efece3', GREY = '#a8a399', DIM = 'rgba(255,255,255,.13)', trip = { t: 0, m: 0, s: 0, lean: 0 };

/** revs as one wide sweep that fills like a tide, the speed inside it, and on the right what the ride has been so far */
function face({ g, T, hot, clamp }, d) {
  { const h = d.t - trip.t; trip.t = d.t; if (h > 0 && h < 0.5) { trip.m += (d.speed / 3.6) * h; trip.s += h; } trip.lean = Math.max(trip.lean, degrees(d)); } // counted from when he first sat down, in the unit he reads his speed in
  const now = hot(d), X = 300, Y = 292, R = 232, A = (k) => Math.PI * (0.93 + 1.14 * k), box = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x, y, w, h); }, ring = (r, a, b, w, c) => { g.beginPath(); g.arc(X, Y, r, A(a), A(b)); g.lineWidth = w; g.strokeStyle = c; g.stroke(); };
  box(0, 0, W, H, '#0b0c0f'); const v = clamp(d.rpm, 0.004, 1); ring(R, 0, 0.86, 44, '#23262d'); ring(R, 0.86, 1, 44, '#5a1716'); { const s = g.createLinearGradient(60, 0, 540, 0); s.addColorStop(0, '#8c3a18'); s.addColorStop(0.6, '#ff7a2c'); s.addColorStop(1, '#ffd9a0'); ring(R, 0, v, 44, now || s); } ring(R + 26, 0, 1, 3, 'rgba(255,255,255,.4)');
  for (let i = 0; i <= 8; i++) { const a = A(i / 8), c = Math.cos(a), s = Math.sin(a); g.lineWidth = 5; g.strokeStyle = '#0b0c0f'; g.beginPath(); g.moveTo(X + c * (R - 24), Y + s * (R - 24)); g.lineTo(X + c * (R + 24), Y + s * (R + 24)); g.stroke(); T(String(i), X + c * (R - 50), Y + s * (R - 50), 40, i > 6 ? '#ff8a80' : GREY, 'center', 600); }
  T(String(d.speed), X, 262, 178, INK); T(d.unit, X, 356, 40, GREY, 'center', 600); T('x1000 r/min', X, 412, 30, GREY, 'center', 600);
  g.fillStyle = now || '#1b1e25'; g.beginPath(); g.roundRect(596, 28, 148, 176, 16); g.fill(); T(String(d.gear), 670, 122, 170, now ? '#0b0c0f' : INK); T(clockTime(), 996, 62, 66, INK, 'right'); T('TRIP', 776, 118, 36, GREY, 'left', 600); T((trip.m / 1000).toFixed(1), 996, 118, 46, INK, 'right'); T('AVERAGE', 776, 176, 36, GREY, 'left', 600); T(String(Math.round(trip.s > 1 ? (trip.m / trip.s) * 3.6 : d.speed)), 996, 176, 46, INK, 'right');
  box(596, 226, 400, 3, DIM); T('LEAN', 596, 268, 36, GREY, 'left', 600); T(`${degrees(d)}°`, 770, 268, 46, INK, 'right'); T('MOST', 810, 268, 36, GREY, 'left', 600); T(`${trip.lean}°`, 996, 268, 46, INK, 'right');
  const bar = (y, name, k, c) => { T(name, 596, y, 36, GREY, 'left', 600); box(746, y - 13, 250, 26, DIM); box(746, y - 13, 250 * clamp(k, 0, 1), 26, c); }; bar(334, 'NITROUS', d.nos, d.nosOn ? '#fff' : '#37b6ff'); bar(396, 'TYRES', d.tyre, d.tyre > 0.85 ? '#ff4a48' : '#a6f08a');
}
// the same leaf shaped mirrors as outside, on stems that grow out of the brake and clutch reservoirs: [x, y] round the glass
const LEAF = [[0.284, 1.2465], [0.291, 1.228], [0.309, 1.2205], [0.35, 1.221], [0.388, 1.2305], [0.4125, 1.256], [0.4245, 1.286], [0.418, 1.3085], [0.396, 1.3165], [0.366, 1.314], [0.332, 1.2955], [0.301, 1.267]], CX = 0.356, CY = 1.268;
function wing(m, w, mir, s, at) {
  const on = (i, f, d) => { const j = Math.floor(i + 1e-6), P = LEAF[((j % 12) + 12) % 12], N = LEAF[(((j + 1) % 12) + 12) % 12], [a, b] = P.map((v, c) => v + (N[c] - v) * (i - j)), x = CX + (a - CX) * f, y = CY + (b - CY) * f; return [s * x, y, -0.241 - 0.058 * ((0.42 - x) / 0.14) - (y - 1.27) * 0.06 - d]; };
  const rim = [[0.9, 0.001], [0.94, -0.002], [0.985, 0], [1, 0.006], [0.97, 0.016], [0.82, 0.028], [0.5, 0.037], [0.05, 0.039]];
  m.surf((k, i) => { const j = Math.max(0, Math.min(6, Math.floor(k))); return on(s > 0 ? i : 12 - i, ...rim[j].map((v, c) => v + (rim[j + 1][c] - v) * (k - j))); }, lin(0, 7, 8), lin(0, 12, 13), S.SOFT);
  { const st = mir.p.length / 3, mid = s > 0 ? 0.76 : 0.24, put = (p) => { mir.p.push(...p); mir.u.push(mid + (p[0] - s * CX) * 2.2, 0.5 + (p[1] - CY) * 9.6); }; put([s * CX, CY, on(0, 0, 0)[2]]); for (let i = 0; i < 12; i++) put(on(i, 0.93, 0)); for (let i = 0; i < 12; i++) { const a = st + 1 + i, b = st + 1 + ((i + 1) % 12); mir.i.push(st, ...(s > 0 ? [a, b] : [b, a])); } }
  m.tube([[0.189, 1.095, -0.376, 0.011, 0.011], [0.189, 1.125, -0.362, 0.011, 0.011], [0.191, 1.156, -0.345, 0.008, 0.008], [0.206, 1.184, -0.33, 0.0065, 0.0065], [0.25, 1.2065, -0.316, 0.0065, 0.0065], [0.277, 1.22, -0.31, 0.009, 0.009], [0.302, 1.236, -0.306, 0.014, 0.012]].map(([x, ...r]) => [s * x, ...r]), S.SOFT, 18, 10);
  w.box(...at(s * 0.168, 0.02, -0.004), 0.09, 0.036, 0.056, S.SOFT, { ry: -s * 0.2 }); w.box(...at(s * 0.168, 0.041, -0.004), 0.096, 0.008, 0.061, S.GLOSS, { ry: -s * 0.2 }); w.tube([at(s * 0.17, -0.02, 0.018, 0.019, 0.019), at(s * 0.17, 0.005, 0.0, 0.013, 0.013)], S.SOFT, 4, 10);
}
// the measures are those of the bike itself (render/bikes/kolben.js): bar, display, mirrors, lid and the small screen stand where they stand outside
export default saddleOf({ piv: [0, 1.024, -0.37], rake: -0.36, half: 0.4, up: 0.042, back: 0.137, dash: [0, 1.0585, -0.5265, -0.52], dw: 0.224, dh: 0.098, lines: H, cup: false, mirrors: null, wing, cap: [1.026, -0.083], cowl: false, elbow: [0.42, 1.14, 0.02],
  knees: [[0.12, 0.905, 0.3, 0.095, 0.095], [0.185, 0.865, 0.13, 0.083, 0.088], [0.222, 0.8, 0.005, 0.064, 0.068], [0.222, 0.6, 0.12, 0.058, 0.058]],
  screen: (u, v) => { const x = (u * 2 - 1) * 0.117, k = (x / 0.107) ** 2; return [x, 0.95 + (0.102 + 0.022 * Math.min(1, k)) * v + 0.03 * k * (1 - v), -0.567 - 0.021 * v + 0.02 * k]; } }, face);
