// VEKTOR from the saddle: he lies with his chin over the hood, one low strip of light in front of him. No gears and no revs: what it shows is power out, and how fast.
import { saddleOf, clockTime, degrees } from './saddle.js';
const W = 1024, H = 384, SEG = [[1, 1, 1, 0, 1, 1, 1], [0, 0, 1, 0, 0, 1, 0], [1, 0, 1, 1, 1, 0, 1], [1, 0, 1, 1, 0, 1, 1], [0, 1, 1, 1, 0, 1, 0], [1, 1, 0, 1, 0, 1, 1], [1, 1, 0, 1, 1, 1, 1], [1, 0, 1, 0, 0, 1, 0], [1, 1, 1, 1, 1, 1, 1], [1, 1, 1, 1, 0, 1, 1]]; // top, upper left, upper right, middle, lower left, lower right, foot

/** nothing but lines of light under black glass: the speed in thin strokes, and a fan of them that opens on both sides as the motor pushes, or closes in amber as the brakes feed it */
function face({ g, T, clamp }, d) {
  g.fillStyle = '#04050a'; g.fillRect(0, 0, W, H); const back = d.brake > 0.05, k = back ? d.brake : d.throttle, c = back ? '#ffb347' : d.nosOn ? '#ffffff' : d.line; g.lineCap = g.lineJoin = 'round';
  const glow = (f, col, w) => { g.strokeStyle = col; g.globalAlpha = 0.16; g.lineWidth = w * 4; f(); g.stroke(); g.globalAlpha = 0.3; g.lineWidth = w * 2.2; f(); g.stroke(); g.globalAlpha = 1; g.lineWidth = w; f(); g.stroke(); };
  const digits = String(d.speed), cw = 104, ch = 172, gap = 40, x0 = W / 2 - (digits.length * (cw + gap) - gap) / 2, y0 = 50;
  glow(() => { g.beginPath(); [...digits].forEach((q, i) => { const s = SEG[+q], x = x0 + i * (cw + gap), m = y0 + ch / 2, e = y0 + ch, r = x + cw, L = [[x, y0, r, y0], [x, y0, x, m], [r, y0, r, m], [x, m, r, m], [x, m, x, e], [r, m, r, e], [x, e, r, e]]; L.forEach(([a, b, p, z], j) => { if (s[j]) { g.moveTo(a, b); g.lineTo(p, z); } }); }); }, '#eafcff', 11);
  const n = 12, ray = (i, s) => { const x = W / 2 + s * (252 + i * 20), h = 26 + i * 11; g.moveTo(x, 136 - h / 2); g.lineTo(x + s * 10, 136 + h / 2); }; g.beginPath(); for (let i = 0; i < n; i++) for (const s of [-1, 1]) ray(i, s); g.strokeStyle = 'rgba(255,255,255,.13)'; g.lineWidth = 5; g.stroke();
  glow(() => { g.beginPath(); for (let i = 0; i < n; i++) if (i / n < k) for (const s of [-1, 1]) ray(i, s); }, c, 6); T(d.unit, W / 2, 268, 42, '#a9b4cc', 'center', 600);
  // one long line at the foot that tips with the bike, and the bottle and the tyres as lines
  const row = (x, name, q, col, s) => { T(name, x, 312, 38, '#a9b4cc', s > 0 ? 'left' : 'right', 600); g.strokeStyle = 'rgba(255,255,255,.15)'; g.lineWidth = 7; g.beginPath(); g.moveTo(x, 350); g.lineTo(x + s * 270, 350); g.stroke(); if (q > 0.01) glow(() => { g.beginPath(); g.moveTo(x, 350); g.lineTo(x + s * 270 * clamp(q, 0, 1), 350); }, col, 7); };
  row(36, 'NITROUS', d.nos, d.nosOn ? '#fff' : d.line, 1); row(988, 'TYRES', d.tyre, d.tyre > 0.85 ? '#ff5a68' : '#b9f27c', -1); T(`${degrees(d)}°`, 466, 336, 52, '#eafcff', 'center', 600); T(clockTime(), 590, 336, 46, '#a9b4cc', 'center', 600); g.lineCap = 'butt'; g.lineJoin = 'miter';
}
export default saddleOf({ piv: [0, 0.8, -0.67], rake: -0.38, half: 0.4, up: -0.045, back: 0.07, dash: [0, 0.866, -0.58, -0.75], dw: 0.224, dh: 0.084, lines: H, flush: true, yoke: false, mirrors: [0.41, 0.865, -0.74], cap: null, cowl: false, elbow: [0.41, 0.66, -0.2],
  knees: [[0.1, 0.7, 0.24, 0.085, 0.085], [0.19, 0.57, 0.1, 0.08, 0.085], [0.277, 0.43, -0.06, 0.053, 0.055], [0.282, 0.37, 0.12, 0.053, 0.058]],
  screen: (u, v) => { const a = (u * 2 - 1) * 1.1; return [Math.sin(a) * (0.1 + 0.02 * v), 0.822 + 0.06 * v, -0.86 + 0.13 * v + 0.05 * (1 - Math.cos(a))]; } }, face);
