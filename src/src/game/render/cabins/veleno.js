// VELENO V4 from the saddle: low clip-ons, a wide colour screen close behind the glass, chin on the tank.
import { saddleOf, clockTime, degrees } from './saddle.js';
import { screenAt } from '../bikes/veleno-body.js';
const W = 1024, H = 500, INK = '#f4f5f8', GREY = '#99a2b5', DIM = 'rgba(255,255,255,.13)', RED = 0.86;

/** a strip of lamps that fills towards the middle, revs as one bar bent under it, the gear large in the middle, speed on the left, the lean of the bike on the right */
function face({ g, T, hot, clamp }, d) {
  const now = hot(d), box = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x, y, w, h); }; box(0, 0, W, H, now ? '#22070b' : '#080a0f');
  const lit = clamp((d.rpm - 0.62) / 0.3, 0, 1) * 7; for (let i = 0; i < 14; i++) { const k = Math.min(i, 13 - i), on = k < lit; g.fillStyle = on ? now || (k < 3 ? '#3ddc7b' : k < 5 ? '#ffc53d' : '#ff3038') : '#1d212b'; g.beginPath(); g.roundRect(24 + i * 70, 12, 62, 18, 9); g.fill(); }
  const n = 60, y = (k) => 122 - 62 * Math.sin(k * 1.75); for (let i = 0; i < n; i++) { const k = i / n, x = 26 + i * 16.3; g.fillStyle = k < d.rpm ? (k > RED ? '#ff3038' : now || INK) : k > RED ? 'rgba(255,48,56,.32)' : DIM; g.beginPath(); g.moveTo(x + 4, y(k)); g.lineTo(x + 15, y(k)); g.lineTo(x + 11, 136); g.lineTo(x, 136); g.fill(); }
  for (let i = 0; i <= 14; i += 2) T(String(i), 34 + (i / 14) * 940, 160, 32, i > 11 ? '#ff7a74' : GREY, 'center', 600);
  { const s = g.createLinearGradient(0, 186, 0, 400); s.addColorStop(0, now || '#232936'); s.addColorStop(1, now || '#10131a'); g.fillStyle = s; g.beginPath(); g.roundRect(412, 186, 200, 218, 20); g.fill(); g.lineWidth = 5; g.strokeStyle = now || d.line; g.stroke(); } T(String(d.gear), 512, 306, 230, now ? '#080a0f' : INK);
  T(String(d.speed), 384, 280, 188, INK, 'right'); T(d.unit, 380, 376, 42, GREY, 'right', 600);
  const X = 808, Y = 372, R = 150, L = clamp(d.lean, -1.1, 1.1); g.lineWidth = 14; g.strokeStyle = DIM; g.beginPath(); g.arc(X, Y, R, -Math.PI / 2 - 1.1, -Math.PI / 2 + 1.1); g.stroke(); g.strokeStyle = d.line; g.beginPath(); g.arc(X, Y, R, -Math.PI / 2 + Math.min(0, -L), -Math.PI / 2 + Math.max(0.02, -L)); g.stroke();
  g.lineWidth = 3; g.strokeStyle = GREY; for (let i = -3; i <= 3; i++) { const a = -Math.PI / 2 + i * 0.349, c = Math.cos(a), s = Math.sin(a); g.beginPath(); g.moveTo(X + c * (R - 26), Y + s * (R - 26)); g.lineTo(X + c * (R - 12), Y + s * (R - 12)); g.stroke(); } T(`${degrees(d)}°`, X + 8, 318, 92, INK); T('LEAN', X, 378, 36, GREY, 'center', 600);
  box(0, 420, W, 80, 'rgba(255,255,255,.05)'); const bar = (x, name, k, c) => { T(name, x, 461, 36, GREY, 'left', 600); box(x + 132, 450, 190, 22, DIM); box(x + 132, 450, 190 * clamp(k, 0, 1), 22, c); }; bar(26, 'NITROUS', d.nos, d.nosOn ? '#fff' : '#37b6ff'); bar(440, 'TYRES', d.tyre, d.tyre > 0.85 ? '#ff4a48' : '#a6f08a'); T(clockTime(), 998, 461, 50, INK, 'right');
}
export default saddleOf({ piv: [0, 0.945, -0.44], rake: -0.4276, half: 0.33, up: -0.066, back: 0.045, dash: [0, 0.9365, -0.6145, -0.57], dw: 0.192, dh: 0.094, lines: H, mirrors: [0.322, 1.075, -0.575], black: true, cap: null, cowl: false, elbow: [0.4, 0.93, 0.02],
  knees: [[0.12, 0.93, 0.45, 0.1, 0.1], [0.21, 0.87, 0.2, 0.085, 0.09], [0.262, 0.8, 0.055, 0.066, 0.07], [0.24, 0.62, 0.2, 0.06, 0.06]], screen: screenAt }, face);
