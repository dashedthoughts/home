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
export default saddleOf({ piv: [0, 1.04, -0.42], rake: -0.36, half: 0.45, up: 0.02, back: 0.12, dash: [0, 1.105, -0.545, -0.6], dw: 0.2, dh: 0.094, mirrors: [0.36, 1.25, -0.42], cap: [1.04, -0.2], cowl: false, elbow: [0.47, 1.2, 0.04],
  knees: [[0.13, 0.9, 0.3, 0.1, 0.1], [0.2, 0.86, 0.08, 0.085, 0.09], [0.255, 0.78, -0.12, 0.066, 0.07], [0.23, 0.6, -0.04, 0.06, 0.06]],
  screen: (u, v) => { const a = (u * 2 - 1) * 1.2; return [Math.sin(a) * (0.11 + 0.015 * v), 0.985 + 0.13 * v, -0.69 + 0.1 * v + 0.07 * (1 - Math.cos(a))]; } }, face);
