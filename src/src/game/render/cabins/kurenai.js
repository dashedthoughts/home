// KURENAI from the saddle: leaning back, the bars come to you, and a long way ahead one round dial over the lamps.
import { saddleOf, DIAL } from './saddle.js';
const [W, H] = DIAL;

/** drawn into the middle of the canvas, for the dial is round: the speed as a ring that fills, two small arcs under it */
function face({ g, T, clamp }, d) {
  const X = W / 2, Y = H / 2, ring = (r, w, a, b, c) => { g.lineWidth = w; g.strokeStyle = c; g.beginPath(); g.arc(X, Y, r, a, b); g.stroke(); }, a0 = Math.PI * 0.78, a1 = Math.PI * 2.22, k = clamp(d.rpm, 0, 1); g.fillStyle = '#0a0908'; g.fillRect(0, 0, W, H);
  ring(112, 14, a0, a1, 'rgba(255,240,215,.16)'); if (k > 0.004) ring(112, 14, a0, a0 + (a1 - a0) * k, d.nosOn ? '#fff' : d.line); for (let i = 0; i <= 10; i++) ring(97, 9, a0 + (a1 - a0) * (i / 10) - 0.012, a0 + (a1 - a0) * (i / 10) + 0.012, '#e8dcc2');
  T(String(d.speed), X, Y - 4, 92, '#fff4e0'); T(d.unit, X, Y + 52, 26, '#b3a78f', 'center', 600); ring(76, 8, Math.PI * 0.62, Math.PI * 0.62 - 0.55 * clamp(d.nos, 0.01, 1) + 0.55, 'rgba(0,0,0,0)');
  g.fillStyle = 'rgba(255,240,215,.16)'; g.fillRect(X - 52, Y + 74, 104, 9); g.fillStyle = d.nosOn ? '#fff' : '#ffc46b'; g.fillRect(X - 52, Y + 74, 104 * clamp(d.nos, 0, 1), 9); g.fillStyle = 'rgba(255,240,215,.16)'; g.fillRect(X - 40, Y + 89, 80, 6); g.fillStyle = d.tyre > 0.85 ? '#ff5a48' : '#a9d98a'; g.fillRect(X - 40, Y + 89, 80 * clamp(d.tyre, 0, 1), 6);
}
export default saddleOf({ piv: [0, 0.97, -0.56], rake: -0.6, half: 0.4, up: -0.16, back: 0.47, dash: [0, 1.06, -0.56, -0.5], dw: 0.24, dh: 0.096, mirrors: [0.36, 1.2, -0.3], cap: null, cowl: false, elbow: [0.45, 1.02, 0.36],
  knees: [[0.13, 0.77, 0.42, 0.1, 0.1], [0.19, 0.8, 0.2, 0.085, 0.09], [0.235, 0.8, 0, 0.066, 0.07], [0.235, 0.62, -0.14, 0.06, 0.06]],
  screen: (u, v) => { const a = (u * 2 - 1) * 1.2; return [Math.sin(a) * (0.075 + 0.02 * v), 0.94 + 0.1 * v, -0.73 + 0.07 * v + 0.05 * (1 - Math.cos(a))]; } }, face);
