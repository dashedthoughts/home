// KURENAI from the saddle: low, leaning back, both arms out in front, the long red hood under a clear screen. One upright display stands between the grips.
import { saddleOf, DIAL } from './saddle.js';
const [W, H] = DIAL, w = 246; // the display is as wide as it is high: it is drawn 246 wide and pulled over the canvas

/** power as a stair of blocks along the top (or, in amber, what the brakes give back), the speed under it, two short bars at the foot. One gear, so none is named */
function face({ g, T, clamp }, d) {
  g.save(); g.scale(W / w, 1); g.fillStyle = '#0a0607'; g.fillRect(0, 0, w, H); const back = d.brake > 0.05, k = clamp(back ? d.brake : d.throttle, 0, 1), n = 11, c = back ? '#ffb347' : d.nosOn ? '#ffffff' : '#ff3a3f';
  for (let i = 0; i < n; i++) { const h = 14 + i * 4.4, x = 14 + i * 20; g.fillStyle = i / n < k ? (i > 8 && !back ? '#fff1ea' : c) : 'rgba(255,215,205,.13)'; g.fillRect(x, 74 - h, 15, h); }
  g.fillStyle = 'rgba(255,215,205,.35)'; g.fillRect(14, 80, 215, 3); T(String(d.speed), w / 2 + 2, 132, 98, '#fff4ee'); T(d.unit, w / 2, 186, 22, '#c49a90', 'center', 600);
  const bar = (x, name, q, col) => { T(name, x, 214, 19, '#c49a90', 'left', 600); g.fillStyle = 'rgba(255,215,205,.14)'; g.fillRect(x, 229, 98, 12); g.fillStyle = col; g.fillRect(x, 229, 98 * clamp(q, 0, 1), 12); };
  bar(14, 'NITROUS', d.nos, d.nosOn ? '#fff' : '#ff6a4a'); bar(134, 'TYRES', d.tyre, d.tyre > 0.85 ? '#ff3a3f' : '#e8d9a0'); g.restore();
}
export default saddleOf({ piv: [0, 0.91, -0.165], rake: -0.06, half: 0.313, up: -0.017, back: 0.019, dash: [0, 0.885, -0.068, -0.19], dw: 0.122, dh: 0.128, mirrors: [0.3555, 0.779, -0.2375], mirror: [0.108, 0.128, 0.15, -0.291], cap: null, cowl: false, elbow: [0.31, 0.77, 0.12],
  knees: [[0.11, 0.5, 0.16, 0.1, 0.1], [0.165, 0.58, 0, 0.085, 0.09], [0.215, 0.625, -0.15, 0.066, 0.07], [0.224, 0.46, -0.3, 0.058, 0.058]],
  // the glass itself, to its true cut edge: from the cowl up past the hands, round the corner and across over the hood. Laid as a fan, so that this edge is the only line one sees of it
  screen: (u, v) => { const E = [[0.256, 0.918, -0.292], [0.252, 0.974, -0.269], [0.252, 1.018, -0.231], [0.256, 1.056, -0.169], [0.26, 1.082, -0.09], [0.238, 1.128, -0.092], [0.186, 1.166, -0.146], [0.092, 1.169, -0.19], [0, 1.166, -0.205]], a = u * 2 - 1, t = (1 - Math.abs(a)) * 8, i = Math.min(7, Math.floor(t)), k = t - i, e = E[i].map((c, d) => c + (E[i + 1][d] - c) * k), q = v ** 0.8; return [Math.sign(a) * e[0] * q, 0.9 + (e[1] - 0.9) * q + 0.03 * Math.sin(Math.PI * q), -0.7 + (e[2] + 0.7) * q]; } }, face);
