// VEKTOR from the saddle: he lies with his chin over the hood, one low strip of light in front of him. No gears and no revs: what it shows is power out, and how fast.
import { saddleOf, clockTime, degrees } from './saddle.js';
import { S, FEEL } from './kit.js';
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
/** the same machine in the race of light: the speed, the fan of light on both sides, and one line for what is in the tank. No words, no clock */
function bare({ g, clamp }, d) {
  g.fillStyle = '#020305'; g.fillRect(0, 0, W, H); const back = d.brake > 0.05, k = back ? d.brake : d.throttle, c = back ? '#ffb347' : d.nosOn ? '#ffffff' : d.line; g.lineCap = g.lineJoin = 'round';
  const glow = (f, col, w) => { g.strokeStyle = col; for (const [a, q] of [[0.16, 4], [0.3, 2.2], [1, 1]]) { g.globalAlpha = a; g.lineWidth = w * q; g.beginPath(); f(); g.stroke(); } }, digits = String(d.speed), cw = 104, ch = 172, gap = 40, x0 = W / 2 - (digits.length * (cw + gap) - gap) / 2, y0 = 66;
  glow(() => { [...digits].forEach((q, i) => { const s = SEG[+q], x = x0 + i * (cw + gap), m = y0 + ch / 2, e = y0 + ch, r = x + cw; [[x, y0, r, y0], [x, y0, x, m], [r, y0, r, m], [x, m, r, m], [x, m, x, e], [r, m, r, e], [x, e, r, e]].forEach(([a, b, p, z], j) => { if (s[j]) { g.moveTo(a, b); g.lineTo(p, z); } }); }); }, '#eafcff', 11);
  const n = 12, ray = (i, s) => { const x = W / 2 + s * (252 + i * 20), h = 26 + i * 11; g.moveTo(x, 152 - h / 2); g.lineTo(x + s * 10, 152 + h / 2); }; g.beginPath(); for (let i = 0; i < n; i++) for (const s of [-1, 1]) ray(i, s); g.strokeStyle = 'rgba(255,255,255,.10)'; g.lineWidth = 5; g.stroke(); glow(() => { for (let i = 0; i < n; i++) if (i / n < k) for (const s of [-1, 1]) ray(i, s); }, c, 6);
  const L = 470, q = clamp(d.nos, 0, 1); g.strokeStyle = 'rgba(255,255,255,.12)'; g.lineWidth = 6; g.beginPath(); g.moveTo(W / 2 - L, 330); g.lineTo(W / 2 + L, 330); g.stroke(); if (q > 0.01) glow(() => { g.moveTo(W / 2 - L * q, 330); g.lineTo(W / 2 + L * q, 330); }, d.nosOn ? '#ffffff' : d.line, 9); // the tank empties from both ends towards the middle
  g.globalAlpha = 1; g.lineCap = 'butt'; g.lineJoin = 'miter';
}
/** black gloves and black sleeves with one line in his own colour; everything he holds is black too, no caps, no red key, no blue one */
const dark = (p) => { const line = p.line || '#8ff2ff', K = (c, a, b, f = FEEL.PLAIN) => [c, a * 0.22, b, f]; /* hardly any shine: under the lamps of a real street black has to stay black */ return { dash: '#cfe2ee', thread: '#1b1d21', mood: [line, 1.7, 0.93, -0.5], // the light of his own lines lies on his hands and on the hood
  slots: { [S.CARPET]: K('#0e0f12', 0.5, 0.35), [S.METAL]: K('#24272c', 0.8, 0.34), [S.A]: K('#1a1c20', 0.7, 0.34), [S.B]: K('#15171a', 0.6, 0.36), [S.CARBON]: K('#101114', 0.5, 0.32), [S.DARK]: K('#0b0c0e', 0.45, 0.4), [S.HOT]: K('#121316', 0.4, 0.4), [S.ACCENT]: K('#15171a', 0.5, 0.36), [S.KNOB]: K('#2b2e33', 0.2, 0.6), [S.SOFT]: K('#0d0e10', 0.3, 0.5), [S.GLOSS]: K('#070809', 0.5, 0.26), [S.RUBBER]: K('#0c0d0f', 0.2, 0.6), [S.SKIN]: K('#101114', 0.3, 0.6),
    [S.GLOVE]: K('#121518', 0.5, 0.40), [S.SLEEVE]: K('#0f1215', 0.5, 0.40), [S.SEAT]: K('#0d0f12', 0.4, 0.44), [S.ARMOUR]: K('#191c20', 0.6, 0.32), [S.BODY]: K('#07080a', 0.3, 0.34), [S.STITCH]: [line, 0, 1, 0, 1.3], [S.LED]: [line, 0, 1, 0, 2.6] } }; };
const FIT = { piv: [0, 0.8, -0.67], rake: -0.38, half: 0.4, up: -0.045, back: 0.07, dash: [0, 0.866, -0.58, -0.75], dw: 0.224, dh: 0.084, lines: H, flush: true, yoke: false, mirrors: [0.41, 0.865, -0.74], cap: null, cowl: false, elbow: [0.41, 0.66, -0.2],
  knees: [[0.1, 0.7, 0.24, 0.085, 0.085], [0.19, 0.57, 0.1, 0.08, 0.085], [0.277, 0.43, -0.06, 0.053, 0.055], [0.282, 0.37, 0.12, 0.053, 0.058]],
  screen: (u, v) => { const a = (u * 2 - 1) * 1.1; return [Math.sin(a) * (0.1 + 0.02 * v), 0.822 + 0.06 * v, -0.86 + 0.13 * v + 0.05 * (1 - Math.cos(a))]; } };
export default saddleOf(FIT, face);
/** the seat in the race of light (cockpit.js, lit). Nobody has mirrors there: what is behind you, you see in your own wall */
const lit = saddleOf({ ...FIT, mirrors: null }, bare, dark);
export const race = { ...lit, *build(D, kind) { const c = yield* lit.build(D, kind);
  c.sleeves = [1, -1].map((side) => { const g = c.sleeve.clone(), P = g.attributes.position, A = g.attributes.aS; for (let i = 0; i < A.count; i++) if (A.getX(i) === S.STITCH && P.getX(i) * side > 0.35) A.setX(i, S.SLEEVE); return g; }); // right arm, left arm. One line down each: the outer one is seen edge on from here and falls apart into dots
  return c; } };
