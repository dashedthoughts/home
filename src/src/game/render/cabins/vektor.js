// VEKTOR from the saddle: he lies with his chin over the hood, one low strip of light in front of him. No gears and no revs: what it shows is power out, and how fast.
import { saddleOf, DIAL } from './saddle.js';
const [W, H] = DIAL;

/** two rows of blocks that open from the middle as the motor pushes, or close in the other colour as the brakes feed it. The figure stands between them */
function face({ g, T, clamp }, d) {
  g.fillStyle = '#06060c'; g.fillRect(0, 0, W, H); const n = 13, k = d.brake > 0.05 ? d.brake : d.throttle, c = d.brake > 0.05 ? '#ffb347' : d.nosOn ? '#ffffff' : d.line;
  for (let i = 0; i < n; i++) for (const s of [-1, 1]) { const on = i / n < k, x = W / 2 + s * (128 + i * 14.5) - 4, h = 30 + i * 5; g.fillStyle = on ? c : 'rgba(255,255,255,.1)'; g.fillRect(x, 112 - h / 2, 9, h); }
  T(String(d.speed), W / 2, 104, 128, '#fff'); T(d.unit, W / 2, 178, 28, '#9a9bb4', 'center', 600); const bar = (x, name, q, col) => { T(name, x, 206, 24, '#9a9bb4', 'left', 600); g.fillStyle = 'rgba(255,255,255,.12)'; g.fillRect(x, 224, 200, 12); g.fillStyle = col; g.fillRect(x, 224, 200 * clamp(q, 0, 1), 12); };
  bar(26, 'NITROUS', d.nos, d.nosOn ? '#fff' : d.line); bar(414, 'TYRES', d.tyre, d.tyre > 0.85 ? '#ff5a68' : '#b9f27c');
}
export default saddleOf({ piv: [0, 0.8, -0.67], rake: -0.38, half: 0.4, up: -0.045, back: 0.07, dash: [0, 0.866, -0.58, -0.75], dw: 0.2, dh: 0.075, mirrors: [0.41, 0.865, -0.74], cap: null, cowl: false, elbow: [0.37, 0.62, -0.36],
  knees: [[0.1, 0.7, 0.24, 0.085, 0.085], [0.19, 0.57, 0.1, 0.08, 0.085], [0.277, 0.43, -0.06, 0.053, 0.055], [0.282, 0.37, 0.12, 0.053, 0.058]],
  screen: (u, v) => { const a = (u * 2 - 1) * 1.1; return [Math.sin(a) * (0.1 + 0.02 * v), 0.822 + 0.06 * v, -0.86 + 0.13 * v + 0.05 * (1 - Math.cos(a))]; } }, face);
