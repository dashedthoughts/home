// VELENO V4 from the saddle: low clip-ons, a wide colour screen close behind the glass, chin on the tank.
import { saddleOf, DIAL } from './saddle.js';
import { screenAt } from '../bikes/veleno-body.js';
const [W, H] = DIAL;

/** revs as one bar bent over the top, the gear in the middle of it, speed on the right */
function face({ g, T, hot, clamp }, d) {
  const now = hot(d); g.fillStyle = now ? '#2a0608' : '#07080b'; g.fillRect(0, 0, W, H); const n = 40, y = (k) => 74 - 46 * Math.sin(k * 1.9), red = 0.86;
  for (let i = 0; i < n; i++) { const k = i / n; g.fillStyle = k < d.rpm ? (k > red ? '#ff2a30' : now || '#f1f2f5') : k > red ? 'rgba(255,42,48,.3)' : 'rgba(255,255,255,.13)'; g.fillRect(18 + i * 15.2, y(k), 10.5, 30); }
  T(String(d.gear), 318, 172, 150, now || d.line); T(String(d.speed), 622, 160, 104, '#fff', 'right'); T(d.unit, 622, 226, 28, '#8e98b0', 'right', 600);
  const bar = (yy, name, k, c) => { T(name, 22, yy, 24, '#8e98b0', 'left', 600); g.fillStyle = 'rgba(255,255,255,.12)'; g.fillRect(22, yy + 14, 180, 12); g.fillStyle = c; g.fillRect(22, yy + 14, 180 * clamp(k, 0, 1), 12); };
  bar(146, 'NITROUS', d.nos, d.nosOn ? '#fff' : '#37b6ff'); bar(200, 'TYRES', d.tyre, d.tyre > 0.85 ? '#ff4a48' : '#a6f08a');
}
export default saddleOf({ piv: [0, 0.945, -0.44], rake: -0.4276, half: 0.33, up: -0.066, back: 0.045, dash: [0, 0.9285, -0.6145, -0.57], dw: 0.156, dh: 0.082, mirrors: [0.322, 1.075, -0.575], black: true, cap: null, cowl: false, elbow: [0.4, 0.93, 0.02],
  knees: [[0.12, 0.93, 0.45, 0.1, 0.1], [0.21, 0.87, 0.2, 0.085, 0.09], [0.262, 0.8, 0.055, 0.066, 0.07], [0.24, 0.62, 0.2, 0.06, 0.06]], screen: screenAt }, face);
