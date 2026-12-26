// VELENO V4 from the saddle: low clip-ons, a wide colour screen close behind the glass, chin on the tank.
import { saddleOf, DIAL } from './saddle.js';
const [W, H] = DIAL;

/** revs as one bar bent over the top, the gear in the middle of it, speed on the right */
function face({ g, T, hot, clamp }, d) {
  const now = hot(d); g.fillStyle = now ? '#2a0608' : '#07080b'; g.fillRect(0, 0, W, H); const n = 40, y = (k) => 74 - 46 * Math.sin(k * 1.9), red = 0.86;
  for (let i = 0; i < n; i++) { const k = i / n; g.fillStyle = k < d.rpm ? (k > red ? '#ff2a30' : now || '#f1f2f5') : k > red ? 'rgba(255,42,48,.3)' : 'rgba(255,255,255,.13)'; g.fillRect(18 + i * 15.2, y(k), 10.5, 30); }
  T(String(d.gear), 318, 172, 150, now || d.line); T(String(d.speed), 622, 160, 104, '#fff', 'right'); T(d.unit, 622, 226, 28, '#8e98b0', 'right', 600);
  const bar = (yy, name, k, c) => { T(name, 22, yy, 24, '#8e98b0', 'left', 600); g.fillStyle = 'rgba(255,255,255,.12)'; g.fillRect(22, yy + 14, 180, 12); g.fillStyle = c; g.fillRect(22, yy + 14, 180 * clamp(k, 0, 1), 12); };
  bar(146, 'NITROUS', d.nos, d.nosOn ? '#fff' : '#37b6ff'); bar(200, 'TYRES', d.tyre, d.tyre > 0.85 ? '#ff4a48' : '#a6f08a');
}
export default saddleOf({ piv: [0, 0.955, -0.45], rake: -0.4, half: 0.35, up: -0.06, back: 0.09, dash: [0, 1.05, -0.585, -0.5], dw: 0.2, dh: 0.094, mirrors: [0.38, 1.05, -0.66], cap: [1.05, -0.12], cowl: false, elbow: [0.42, 0.98, 0.1],
  knees: [[0.12, 0.95, 0.45, 0.1, 0.1], [0.2, 0.9, 0.18, 0.085, 0.09], [0.245, 0.82, 0, 0.066, 0.07], [0.22, 0.66, 0.1, 0.06, 0.06]],
  screen: (u, v) => { const a = (u * 2 - 1) * 1.45; return [Math.sin(a) * (0.09 + 0.085 * v), 0.955 + 0.165 * v * (0.5 + 0.5 * Math.cos(a)) + 0.025 * Math.cos(a), -0.83 + 0.36 * v]; } }, face);
