// KOLBEN 12 from the saddle: you sit up behind wide bars, one small dash over the lamp, and the road starts right under it.
import { saddleOf, DIAL } from './saddle.js';
const [W, H] = DIAL;

/** a rev counter with a needle on the left, plain figures on the right */
function face({ g, T, hot, clamp }, d) {
  const now = hot(d), X = 138, Y = 142, R = 108, A = (k) => Math.PI * (0.82 + 1.36 * k); g.fillStyle = '#0b0c0e'; g.fillRect(0, 0, W, H); g.lineWidth = 7; g.strokeStyle = now || '#e9e6dc'; g.beginPath(); g.arc(X, Y, R, A(0), A(0.86)); g.stroke(); g.strokeStyle = '#e0352c'; g.beginPath(); g.arc(X, Y, R, A(0.86), A(1)); g.stroke();
  g.lineWidth = 4; for (let i = 0; i <= 8; i++) { const a = A(i / 8), c = Math.cos(a), s = Math.sin(a); g.strokeStyle = i > 6 ? '#ff7a70' : '#e9e6dc'; g.beginPath(); g.moveTo(X + c * (R - 22), Y + s * (R - 22)); g.lineTo(X + c * (R - 6), Y + s * (R - 6)); g.stroke(); T(String(i), X + c * (R - 38), Y + s * (R - 38), 25, '#c9c6bd', 'center', 600); }
  { const a = A(clamp(d.rpm, 0, 1.02)); g.lineWidth = 7; g.strokeStyle = '#ff5a2c'; g.beginPath(); g.moveTo(X, Y); g.lineTo(X + Math.cos(a) * (R - 18), Y + Math.sin(a) * (R - 18)); g.stroke(); } T(String(d.gear), X, Y + 66, 52, now || '#fff');
  T(String(d.speed), 500, 92, 140, '#fff', 'right'); T(d.unit, 514, 122, 32, '#a09c92', 'left', 600); const bar = (x, name, k, c) => { T(name, x, 186, 26, '#a09c92', 'left', 600); g.fillStyle = 'rgba(255,255,255,.13)'; g.fillRect(x, 208, 160, 15); g.fillStyle = c; g.fillRect(x, 208, 160 * clamp(k, 0, 1), 15); };
  bar(276, 'NITROUS', d.nos, d.nosOn ? '#fff' : '#37b6ff'); bar(458, 'TYRES', d.tyre, d.tyre > 0.85 ? '#ff4a48' : '#a6f08a');
}
// the measures are those of the bike itself (render/bikes/kolben.js): bar, display, mirrors, lid and the small screen stand where they stand outside
export default saddleOf({ piv: [0, 1.024, -0.37], rake: -0.36, half: 0.4, up: 0.042, back: 0.137, dash: [0, 1.0575, -0.5265, -0.52], dw: 0.186, dh: 0.0875, mirrors: [0.36, 1.267, -0.262], cap: [1.026, -0.083], cowl: false, elbow: [0.42, 1.14, 0.02],
  knees: [[0.12, 0.905, 0.3, 0.095, 0.095], [0.185, 0.865, 0.13, 0.083, 0.088], [0.222, 0.8, 0.005, 0.064, 0.068], [0.222, 0.6, 0.12, 0.058, 0.058]],
  screen: (u, v) => { const x = (u * 2 - 1) * 0.117, k = (x / 0.107) ** 2; return [x, 0.95 + (0.102 + 0.022 * Math.min(1, k)) * v + 0.03 * k * (1 - v), -0.567 - 0.021 * v + 0.02 * k]; } }, face);
