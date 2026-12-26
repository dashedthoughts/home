// The liveries: each one a picture drawn by hand in code, on one sheet with five views of the car (left, right, above, front, back). vehicles.js lays the sheet
// on the panels. Everything is in the car's own metres and hangs on the car's own points (measure in vehicles.js: wheels, sill, shoulder, lamps, roof), so
// the same drawing sits right on a wedge and on a shoebox. Where nothing is drawn the paint shows. No three.js in here: the garage draws its buttons with it too.
// All of it is ours: the animals, the words, the sponsors (they have shops in the city).

/** where the views lie on the sheet, in points, and how many points a metre gets. The shader in vehicles.js reads the same numbers */
export const ATLAS = (() => { const K = 409.6, HL = 2.5, HS = 1.35, HW = 1.12, HF = 1.2, KF = 552, KB = 360, side = Math.ceil(HS * K); return { W: 2048, H: 2692, K, KF, KB, HL, HS, HW, HF, left: 0, right: side + 1, top: 2 * side + 2, face: Math.ceil(2 * side + 2 + 2 * HW * K) + 1, rear: 1238 }; })();
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), mix = (a, b, t) => a + (b - a) * t, TAU = Math.PI * 2;
const ss = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const dice = (a) => () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

// ---------------------------------------------------------------- the sheet
/** the brush: side(f), top(f), front(f), back(f) call f(c) with the canvas in the car's metres: sides (z, y up), above (z, x), front and back (x, y up) */
class Brush {
  constructor(c, M, k) { this.c = c; this.M = M; this.k = k; this.rnd = dice(7); this.crop = null; }
  view(a, b, d, e, f, box, fn, mx, tag) { const { c, k } = this; if (this.crop) return this.peek(fn, mx, tag); c.save(); c.setTransform(k, 0, 0, k, 0, 0); c.beginPath(); c.rect(...box); c.clip(); c.setTransform(a * k, b * k, 0, d * k, e * k, f * k); this.mx = mx; this.at = tag; c.lineJoin = c.lineCap = 'round'; fn(c, tag); c.restore(); }
  /** only a window on one view, for a small picture: [view, x, y, how many metres wide] */
  peek(fn, mx, tag) { const { c, crop: [v, x, y, w] } = this; if (tag !== v) return; const s = c.canvas.width / w; c.save(); c.setTransform(s * mx, 0, 0, -s, c.canvas.width / 2 - s * mx * x, c.canvas.height / 2 + s * y); this.mx = mx; this.at = tag; c.lineJoin = c.lineCap = 'round'; fn(c, tag); c.restore(); }
  left(fn) { const A = ATLAS; this.view(A.K, 0, -A.K, A.HL * A.K, A.left + A.HS * A.K, [0, A.left, A.W, A.right - 1], fn, 1, 'left'); }
  right(fn) { const A = ATLAS; this.view(-A.K, 0, -A.K, A.HL * A.K, A.right + A.HS * A.K, [0, A.right, A.W, A.right - 1], fn, -1, 'right'); }
  side(fn) { this.left(fn); this.right(fn); }
  top(fn) { const A = ATLAS; this.view(A.K, 0, -A.K, A.HL * A.K, A.top + A.HW * A.K, [0, A.top, A.W, 2 * A.HW * A.K], fn, 1, 'top'); }
  front(fn) { const A = ATLAS; this.view(-A.KF, 0, -A.KF, A.HW * A.KF, A.face + A.HF * A.KF, [0, A.face, A.rear, A.HF * A.KF], fn, -1, 'front'); }
  back(fn) { const A = ATLAS; this.view(A.KB, 0, -A.KB, A.rear + A.HW * A.KB, A.face + A.HF * A.KB, [A.rear, A.face, 2 * A.HW * A.KB, A.HF * A.KB], fn, 1, 'back'); }
  /** the right side is the left one in a mirror. For a skin, before anything with words goes on */
  twin() { const { c, k } = this, A = ATLAS, w = A.W * k, h = (A.right - 1) * k; c.save(); c.setTransform(-1, 0, 0, 1, 0, 0); c.imageSmoothingEnabled = false; c.drawImage(c.canvas, 0, A.left * k, w, h, -Math.round(2 * A.HL * A.K * k), A.right * k, w, h); c.restore(); }
  all(fn) { this.side(fn); this.top(fn); this.front(fn); this.back(fn); }
  /** the whole car in one colour */
  coat(col) { this.all((c) => { c.fillStyle = col; c.fillRect(-3, -3, 6, 6); }); }
}


// ---------------------------------------------------------------- letters: drawn with a pen, so nothing has to load. Each on a field 4 wide and 6 high
const PEN = { A: 'M0 6V2L1.4 0H2.6L4 2V6M0 4H4', B: 'M0 0V6H3L4 5V4L3 3H0M0 0H2.8L3.7 .9V2.1L3 3', C: 'M4 1L3 0H1L0 1V5L1 6H3L4 5', D: 'M0 0V6H2.6L4 4.6V1.4L2.6 0Z', E: 'M4 0H0V6H4M0 3H3', F: 'M4 0H0V6M0 3H3', G: 'M4 1L3 0H1L0 1V5L1 6H3L4 5V3.2H2.4', H: 'M0 0V6M4 0V6M0 3H4', I: 'M2 0V6', J: 'M3.4 0V5L2.4 6H1L0 5V4.4', K: 'M0 0V6M4 0L.2 3.4M1.6 2.4L4 6', L: 'M0 0V6H4', M: 'M0 6V0L2 2.8L4 0V6', N: 'M0 6V0L4 6V0', O: 'M1 0H3L4 1V5L3 6H1L0 5V1Z', P: 'M0 6V0H3L4 1V2.4L3 3.4H0', Q: 'M1 0H3L4 1V5L3 6H1L0 5V1ZM2.4 4.2L4.2 6.4', R: 'M0 6V0H3L4 1V2.2L3 3.2H0M2 3.2L4 6', S: 'M4 1L3 0H1L0 1V2L1 3H3L4 4V5L3 6H1L0 5', T: 'M0 0H4M2 0V6', U: 'M0 0V5L1 6H3L4 5V0', V: 'M0 0L2 6L4 0', W: 'M0 0L1 6L2 2.6L3 6L4 0', X: 'M0 0L4 6M4 0L0 6', Y: 'M0 0L2 3L4 0M2 3V6', Z: 'M0 0H4L0 6H4', 0: 'M1.2 0H2.8L4 1.2V4.8L2.8 6H1.2L0 4.8V1.2Z', 1: 'M.8 1.2L2.2 0V6M.8 6H3.6', 2: 'M0 1.2L1.2 0H2.8L4 1.2V2.2L0 6H4', 3: 'M0 0H4L2 2.4H2.8L4 3.6V4.8L2.8 6H1.2L0 4.8', 4: 'M3 6V0L0 4.2H4', 5: 'M3.8 0H.4L.2 2.6H2.8L4 3.8V4.8L2.8 6H1.2L0 5', 6: 'M3.4 0H2.2L0 2.6V4.8L1.2 6H2.8L4 4.8V3.6L2.8 2.6H.2', 7: 'M0 0H4L1.4 6', 8: 'M1.2 0H2.8L3.8 1V2L2.8 2.9H1.2L.2 2V1ZM1.2 2.9L0 4V5L1.2 6H2.8L4 5V4L2.8 2.9', 9: 'M.6 6H1.8L4 3.4V1.2L2.8 0H1.2L0 1.2V2.4L1.2 3.4H3.8', '&': 'M4 6L.8 1.8V.8L1.6 0H2.2L3 .8V1.6L0 4V5L1 6H2L4 3.6', '-': 'M.6 3H3.4', ':': 'M2 1.4V2M2 4.4V5', '.': 'M1.9 5.9H2.1', ',': 'M2 5.4L1.4 7', '!': 'M2 0V4M2 5.9V6', '?': 'M0 1L1 0H3L4 1V2L2 3.4V4M2 5.9V6' };
const pens = {};
/** a word at (x, y), h high, the right way round whichever side of the car it is on. w = how thick, in fields of six; turn = radians */
Brush.prototype.word = function word(c, str, x, y, h, col, { w = 0.9, turn = 0, gap = 1.7, align = 0, slant = 0, wide = 1 } = {}) {
  const s = h / 6, n = str.length, W = (n * 4 + (n - 1) * gap) * wide; c.save(); c.translate(x, y); c.scale(this.mx, -1); c.rotate(turn); c.transform(s * wide, 0, -slant * s, s, 0, 0); c.translate(-W / wide / 2 * (1 + align), -3); c.strokeStyle = col; c.lineWidth = w; c.lineJoin = 'miter'; c.miterLimit = 3; c.lineCap = 'butt';
  for (const ch of str) { if (ch !== ' ') c.stroke(pens[ch] ||= new Path2D(PEN[ch] || PEN['-'])); c.translate(4 + gap, 0); } c.restore(); return W * s;
};
const disc = (c, x, y, r, col) => { c.fillStyle = col; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); };
const oval = (c, x, y, a, b, col, rot = 0) => { c.fillStyle = col; c.beginPath(); c.ellipse(x, y, a, b, rot, 0, TAU); c.fill(); };
const poly = (c, pts, col) => { c.fillStyle = col; c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); c.fill(); };
/** a smooth line through points */
const thread = (c, pts, closed = false) => { const n = pts.length, at = (i) => (closed ? pts[(i + n) % n] : pts[clamp(i, 0, n - 1)]); c.moveTo(...at(0)); for (let i = 0; i < (closed ? n : n - 1); i++) { const a = at(i - 1), p = at(i), q = at(i + 1), b = at(i + 2); c.bezierCurveTo(p[0] + (q[0] - a[0]) / 6, p[1] + (q[1] - a[1]) / 6, q[0] - (b[0] - p[0]) / 6, q[1] - (b[1] - p[1]) / 6, q[0], q[1]); } };
/** a number in a round field */
Brush.prototype.roundel = function roundel(c, n, x, y, r, field, ink, o = {}) { disc(c, x, y, r, ink); disc(c, x, y, r * 0.93, field); this.word(c, String(n), x, y, r * (String(n).length > 2 ? 0.72 : 0.98), ink, { w: 1.35, gap: 2, ...o }); };
/** the corner of the nose: where the front ends and the side begins. That is where the sheet changes from one view to the other */
const cornerOf = (M) => { let z = M.Z0; while (z < M.zf && (M.hw(z + 0.01) - M.hw(z)) > 0.01) z += 0.01; return [z, M.hw(z)]; };

// ---------------------------------------------------------------- the two lizards
/** a skin of overlapping scales, small at the nose and large at the tail, each one a single flat colour: tone(z, t) gives it, t = 0 at the sill, 1 at the shoulder (more on the roof posts),
 *  2 on the centre line. shape(c, r) draws one, pointing back */
function skin(P, M, { r0, r1, tone, shape, step = 1.5, row = 1.9 }) {
  const size = (z) => mix(r0, r1, clamp((z - M.Z0) / M.L, 0, 1) ** 0.85), cols = []; for (let z = M.Z0 - 0.25; z < M.Z1 + 0.35; z += size(z) * step) cols.push(z);
  const cover = (c, a, b, t, on) => { for (let i = cols.length - 1; i >= 0; i--) { const z = cols[i], r = size(z), d = r * row; for (let v = Math.floor(a / d) * d + (i % 2 ? d / 2 : 0); v < b; v += d) { if (!on(z, v, r)) continue; c.fillStyle = tone(z, t(z, v), P.rnd()); c.save(); c.translate(z, v); shape(c, r); c.restore(); } } };
  const flank = (c) => { P.rnd = dice(11); cover(c, 0.05, 1.36, (z, y) => clamp((y - M.sill) / (M.ys(z) - M.sill), 0, 1.6), (z, y, r) => M.bike || (y < (z > M.cz[0] - 0.15 ? 1.36 : M.ys(z) + 0.25 + r) && Math.hypot(z - M.zf, y - M.ry) > M.af - 0.05 - 2 * r && Math.hypot(z - M.zr, y - M.rr) > M.ar - 0.05 - 2 * r)); }; // what no panel will show is not drawn
  if (P.crop) P.side(flank); else { P.left(flank); P.twin(); }
  // the two ends: rows that point up over the nose, and down over the tail
  const end = (c, y0, y1, r, dir, z) => { const d = r * row, h = r * step; for (let i = 0, n = Math.ceil((y1 - y0) / h); i <= n; i++) { const y = dir > 0 ? y1 - i * h : y0 + i * h; for (let x = -1.15 + (i % 2 ? d / 2 : 0); x < 1.15; x += d) { c.fillStyle = tone(z, clamp((y - M.sill) / (M.ys(z) - M.sill), 0, 1.2), P.rnd(), true); c.save(); c.translate(x, y); c.rotate(dir * Math.PI / 2); shape(c, r); c.restore(); } } };
  P.front((c) => { P.rnd = dice(13); end(c, M.low(M.Z0) + 0.05, M.ys(M.Z0) + 0.12, r0 * 1.7, 1, M.Z0); }); P.back((c) => { P.rnd = dice(14); end(c, M.low(M.Z1) - 0.2, M.ys(M.Z1) + 0.2, r1, -1, M.Z1); });
  P.top((c) => { P.rnd = dice(12); cover(c, -1.12, 1.12, (z, x) => 2 - clamp(Math.abs(x) / M.edge(z), 0, 1), (z, x, r) => Math.abs(x) < M.hw(z) + 0.12 + r); });
}
/** one tooth from a to b along the lip, its tip at t. k = -1 hangs, 1 stands */
const tooth = (c, x0, x1, y, k, l, lean, col, line, w = 0.006) => { const m = (x0 + x1) / 2, q = (x1 - x0) / 2, y0 = y - k * l * 0.12; c.beginPath(); c.moveTo(x0, y0); c.bezierCurveTo(x0 + q * 0.05, y + k * l * 0.55, m + lean - q * 0.3, y + k * l * 0.85, m + lean, y + k * l); c.bezierCurveTo(m + lean + q * 0.3, y + k * l * 0.85, x1 - q * 0.05, y + k * l * 0.55, x1, y0); c.closePath(); c.fillStyle = col; c.fill(); c.strokeStyle = line; c.lineWidth = w; c.stroke(); };

/** the head: a mouth from one front wheel round the nose to the other, teeth, nostrils, and an eye round each lamp */
function head(P, M, D) {
  const wee = !!M.bike; if (wee) D = { ...D, eye: [0.07, 0.056, 0.095], brow: D.brow * 0.45, lip: D.lip * 0.6, teethF: D.biteF, teethS: D.biteS }; // a motorbike has a small face: it sits on the cowl round the lamp, above the wheel
  const [zj, xj] = wee ? [-0.88, 0.14] : cornerOf(M), [lx, ly, lz] = M.lamp, yb = wee ? Math.min(0.7, ly - 0.2) : M.low(M.Z0), yt = wee ? yb + 0.2 : M.ys(M.Z0), up = lz > M.Z0 + 0.3, zc = wee ? -0.5 : M.zf - M.af - 0.035, room = zc - zj; // up = the lamps stand on the bonnet
  const yL = yb + 0.012, yU = Math.min(yb + (yt - yb) * 0.7, up ? 9 : ly - (wee ? 0.07 : 0.075)), open = yU - yL, yC = wee ? yU + 0.03 : Math.min(yU + D.curl * open + 0.05, M.ys(zc) - 0.2);
  // the lips. On the front: a slow wave. On the side: level at first, then up into the cheek. Both meet on the corner at the same height
  const lipF = (x) => yU + 0.02 * Math.cos(clamp(x / xj, -1, 1) * Math.PI) + 0.02, lowF = () => yL, S = (z) => clamp((z - zj) / room, 0, 1), lipS = (z) => { const t = S(z); return mix(yU, yC, t * t * (1.6 - 0.6 * t)); }, lowS = (z) => { const t = S(z); return mix(yL, yC, t ** 3.2); };
  const mouth = (c, a, b, hi, lo) => { const n = 26, U = [], W = []; for (let i = 0; i <= n; i++) { const u = mix(a, b, i / n); U.push([u, hi(u)]); W.push([u, lo(u)]); } return [U, W.reverse()]; };
  const jaws = (c, a, b, hi, lo, teeth, sideways) => {
    const [U, W] = mouth(c, a, b, hi, lo); c.beginPath(); thread(c, U); W.forEach((p) => c.lineTo(...p)); c.closePath(); c.lineWidth = D.lip * 2.4; c.strokeStyle = D.dark; c.stroke(); c.lineWidth = D.lip * 1.3; c.strokeStyle = D.gum; c.stroke(); c.fillStyle = D.maw; c.fill();
    c.save(); c.beginPath(); thread(c, U); W.forEach((p) => c.lineTo(...p)); c.closePath(); c.clip(); if (D.tongue && !sideways) { oval(c, 0, yL - 0.02, xj * 0.5, open * 0.42, D.tongue); c.strokeStyle = D.maw; c.lineWidth = 0.012; c.beginPath(); c.moveTo(0, yL); c.lineTo(0, yL + open * 0.3); c.stroke(); } c.restore();
    for (const k of [1, -1]) { const R = dice(k > 0 ? 21 : 22), n = teeth, st = (b - a) / n; for (let i = 0; i < n; i++) { const j = (n - 1) / 2 - Math.abs(i - (n - 1) / 2), t = sideways ? (i + 0.5) / n : 0, x0 = a + st * (i + (k < 0 ? 0 : 0.5)), x1 = x0 + st * 0.98, m = (x0 + x1) / 2; if (k > 0 && i === n - 1) break; void j;
      const gape = hi(m) - lo(m), l = Math.min(gape * (k < 0 ? D.fang : D.under), st * 2.6) * (0.78 + 0.44 * R()); if (gape < 0.035) continue; tooth(c, x0, x1, k < 0 ? hi(m) + 0.006 : lo(m) - 0.006, k, l, sideways ? st * D.lean * (0.5 + t) : 0, D.gold && k < 0 && i === D.gold && !sideways ? '#e8b53a' : k < 0 ? D.tooth : D.tooth2, D.dark, 0.0055); } }
  };
  const E = [...D.eye], dy = 0, q = yt - ly; let zt = lz; if (!up && q > 0.02) { E[1] = clamp(q / 0.6, E[1], E[1] * 1.45); zt = M.Z0 + 0.03 - clamp(q / E[1], 0, 0.8) * E[2]; } // a lamp under the edge of the bonnet: the ring on the front and the ring on top meet on that edge
  // an eye is one ball round the lamp, seen from three sides. The lamp is its pupil
  const eye = (c, a, b, ra, rb, brow) => { oval(c, a, b, ra + 0.03, rb + 0.03, D.dark); oval(c, a, b, ra, rb, D.white); oval(c, a, b, ra * 0.8, rb * 0.8, D.iris); oval(c, a, b, ra * 0.52, rb * 0.6, D.dark); if (brow) brow(); };
  // three small feathers that stand up off the outer corner of the eye
  const tufts = (c, x, y, s, a, b) => { if (!D.tuft) return; for (let i = 2; i >= 0; i--) { const t = 0.3 + i * 0.46, g = t + 0.12, l = 0.085 + 0.022 * i, X = x + s * Math.cos(t) * (a + 0.02), Y = y + Math.sin(t) * (b + 0.02), dx = s * Math.cos(g), dy = Math.sin(g), at = (u, v) => [X + dx * l * u - dy * l * v, Y + dy * l * u + dx * l * v]; c.beginPath(); c.moveTo(...at(-0.15, -0.16)); c.quadraticCurveTo(...at(0.55, -0.36), ...at(1.1, 0.04)); c.quadraticCurveTo(...at(0.5, 0.34), ...at(-0.15, 0.16)); c.closePath(); c.fillStyle = D.tuft; c.fill(); c.strokeStyle = D.dark; c.lineWidth = 0.009; c.stroke(); } };
  P.front((c) => {
    c.fillStyle = D.chin; c.fillRect(-2, -1, 4, 1 + yb + (yt - yb) * 0.2); { const w = wee ? 0.26 : Math.max(xj + 0.12, 0.98), n = Math.round((D.teethF * w) / (xj + 0.12) / 2 - 0.5) * 2 + 1; jaws(c, -w, w, lipF, lowF, n, false); } // as wide as any corner may be: a round nose looks forward further out than a square one
    for (const s of [-1, 1]) { if (wee) oval(c, s * 0.028, yU + 0.045, 0.014, 0.009, D.dark, s * 0.35); else oval(c, s * 0.15, yt - 0.03, 0.05, 0.022, D.dark, s * 0.35); eye(c, s * lx, ly + dy, E[0], E[1], () => { c.strokeStyle = D.dark; c.lineWidth = D.brow; c.beginPath(); c.moveTo(s * (lx - E[0] * 1.35), ly + dy + E[1] * 0.55); c.quadraticCurveTo(s * lx, ly + dy + E[1] * 1.5, s * (lx + E[0] * 1.5), ly + dy + E[1] * 1.75); c.stroke(); }); tufts(c, s * lx, ly + dy, s, E[0], E[1]); }
  });
  P.side((c) => {
    { const a = wee ? -1.02 : Math.min(zj - 0.14, M.Z0 - 0.1); jaws(c, a, zc, lipS, lowS, Math.round((D.teethS * (zc - a)) / (zc - zj + 0.14)), true); }
    c.strokeStyle = D.dark; c.lineWidth = 0.02; c.beginPath(); c.arc(zc - 0.012, yC + 0.035, 0.06, -1.9, 1.1); c.stroke(); // the dimple at the end of a grin
    eye(c, lz, ly + dy, E[2], E[1], () => { c.strokeStyle = D.dark; c.lineWidth = D.brow; c.beginPath(); c.moveTo(lz - E[2] * 1.3, ly + dy + E[1] * 0.7); c.quadraticCurveTo(lz, ly + dy + E[1] * 1.6, lz + E[2] * 1.5, ly + dy + E[1] * 1.5); c.stroke(); }); tufts(c, lz, ly + dy, 1, E[2], E[1]);
  });
  if (!wee) P.top((c) => { for (const s of [-1, 1]) { eye(c, zt, s * lx, E[2], E[0]); oval(c, M.Z0 + 0.02, s * 0.15, 0.05, 0.05, D.dark); } });
  return { zj, xj, zc, yC, yU, yL };
}

const PEBBLE = (c, r) => { c.beginPath(); c.moveTo(-r * 0.9, -r * 0.62); c.quadraticCurveTo(r * 0.2, -r * 1.08, r * 0.82, -r * 0.52); c.quadraticCurveTo(r * 1.12, 0, r * 0.82, r * 0.52); c.quadraticCurveTo(r * 0.2, r * 1.08, -r * 0.9, r * 0.62); c.closePath(); c.fill(); c.lineWidth = r * 0.17; c.stroke(); };
const FEATHER = (c, r) => { c.beginPath(); c.moveTo(-r, -r * 0.82); c.quadraticCurveTo(r * 0.8, -r * 1.02, r * 1.75, 0); c.quadraticCurveTo(r * 0.8, r * 1.02, -r, r * 0.82); c.closePath(); c.fill(); c.lineWidth = r * 0.14; c.stroke(); };
/** a shape that follows a line: w(t) = half its width, t = 0..1 along it */
const along = (pts, n = 28) => { const N = pts.length - 1, out = []; for (let i = 0; i <= n; i++) { const u = (i / n) * N, k = Math.min(N - 1, Math.floor(u)), t = u - k, a = pts[Math.max(0, k - 1)], p = pts[k], q = pts[k + 1], b = pts[Math.min(N, k + 2)], h = (j) => 0.5 * (2 * p[j] + (q[j] - a[j]) * t + (2 * a[j] - 5 * p[j] + 4 * q[j] - b[j]) * t * t + (3 * p[j] - a[j] - 3 * q[j] + b[j]) * t ** 3); out.push([h(0), h(1)]); } return out.map((p, i) => { const a = out[Math.max(0, i - 1)], b = out[Math.min(n, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [...p, -(b[1] - a[1]) / l, (b[0] - a[0]) / l]; }); };
const ribbon = (c, L, w, col) => { const n = L.length - 1; poly(c, [...L.map(([x, y, a, b], i) => [x + a * w(i / n), y + b * w(i / n)]), ...L.map(([x, y, a, b], i) => [x - a * w(i / n), y - b * w(i / n)]).reverse()], col); };
/** cut the film away: the paint shows through */
const cutOut = (c, f) => { c.save(); c.globalCompositeOperation = 'destination-out'; c.globalAlpha = 1; f(); c.restore(); };
/** take the shine off: this part of the film is matt */
const dull = (P) => P.crop || P.all((c) => { c.globalCompositeOperation = 'destination-out'; c.fillStyle = 'rgba(0,0,0,.24)'; c.fillRect(-3, -3, 6, 6); });
/** where things go between the wheels: the door's middle, its height, and how long it is. n = where a number can be read: [z, y, size], and split = that is not the door, because strakes
 *  cut the door up (split in vehicles.js), but the back wing */
const doorOf = (M) => { const a = M.zf + M.af, b = M.zr - M.ar, z = mix(a, b, 0.42), y = mix(M.sill, M.ys(z), 0.54), w0 = M.zr + M.ar, q = mix(w0, M.Z1, 0.36); return { a, b, z, len: b - a, y, h: M.ys(z) - M.sill, split: !!M.split, n: M.split === 'fore' ? [a + 0.27, y, 0.155] : M.split ? [q, mix(M.low(q), M.ys(q), 0.53), Math.min(M.Z1 - w0, M.ys(q) - M.low(q)) * 0.28] : [z, y, 0.2] }; };
/** the number on an egg, with a few spots */
const hatch = (P, c, n, [x, y, r], ink, shell, spots, col) => { const k = r / 0.2; egg(c, x, y, r, ink); egg(c, x, y, r * 0.91, shell); for (const [a, b, q] of spots) disc(c, x + a * k, y + b * k, q * k, col); P.word(c, n, x, y - 0.01 * k, 0.19 * k, ink, { w: 1.5, gap: 2 }); };
/** three claws, dragged */
const claws = (P, c, x, y, l, dark, turn) => { c.save(); c.translate(x, y); c.rotate(turn); for (let i = 0; i < 4; i++) { const v = (i - 1.5) * l * 0.2, s = 1 - 0.14 * Math.abs(i - 1.3), L = along([[-l * 0.5 * s + i * 0.02, v], [0, v + l * 0.05], [l * 0.5 * s + i * 0.02, v - l * 0.03]], 14), w = (t) => l * 0.05 * s * Math.sin(Math.PI * clamp(t, 0, 1)) ** 0.7 * (1.25 - 0.6 * t); ribbon(c, L, (t) => w(t) + 0.009, dark); cutOut(c, () => ribbon(c, L, w, '#000')); } c.restore(); };
const egg = (c, x, y, r, col) => { c.fillStyle = col; c.beginPath(); c.moveTo(x, y + r * 1.32); c.bezierCurveTo(x + r * 0.62, y + r * 1.3, x + r * 1.08, y + r * 0.35, x + r, y - r * 0.18); c.bezierCurveTo(x + r * 0.9, y - r * 1.28, x - r * 0.9, y - r * 1.28, x - r, y - r * 0.18); c.bezierCurveTo(x - r * 1.08, y + r * 0.35, x - r * 0.62, y + r * 1.3, x, y + r * 1.32); c.fill(); };

const ART = {};
// GULP: a big one. Hard scales, dark saddles, few large teeth, very small arms
ART.gulp = { crop: ['front', 0, 0.47, 1.62], over: true, shine: 0.07, draw(P, M) {
  const G = ['#efe8ac', '#b4d84e', '#6cc03c', '#359a3c', '#1d7a3c', '#125430'], INK = '#0a2416', D = doorOf(M); P.coat(INK);
  const saddle = (z, t) => t > 0.5 && Math.abs((((z - M.zf + 0.1) / 0.46) % 1 + 1) % 1 - 0.5) < 0.06 + 0.2 * ss(0.5, 1.7, t); // dark bands, wide on the spine, to a point on the flank
  skin(P, M, { r0: 0.015, r1: 0.082, step: 1.42, row: 1.72, shape: (c, r) => { c.strokeStyle = 'rgba(8,40,20,.75)'; PEBBLE(c, r); }, tone: (z, t, r) => { if (t < 0.17) return r < 0.7 ? G[0] : '#e2d890'; const k = t < 0.27 ? 1 : t < 0.52 ? 2 : t < 1.3 ? 3 : 4; return saddle(z, t) ? G[5] : r > 0.93 && t > 0.3 ? G[k - 1] : G[k]; } });
  const H = head(P, M, { dark: INK, gum: '#d1495b', maw: '#3a0b14', tongue: '#e0647a', tooth: '#fffaea', tooth2: '#f8f1de', chin: G[0], white: '#ffe23a', iris: '#ffb01e', lip: 0.02, curl: 0.6, teethF: 11, teethS: 4, biteF: 7, biteS: 6, fang: 0.86, under: 0.5, lean: 0.35, brow: 0.055, eye: [0.17, 0.09, 0.2] }); void H;
  P.side((c) => {
    // the arms. We do not talk about the arms
    const x = D.a + (M.split === 'fore' ? 0.6 : 0.4), y = D.y + 0.05, arm = (w, col) => { for (const [L, k] of [[along([[x - 0.02, y + 0.07], [x + 0.08, y - 0.005], [x + 0.13, y - 0.045]], 10), 0.04], [along([[x + 0.13, y - 0.045], [x + 0.06, y - 0.085], [x - 0.03, y - 0.075]], 10), 0.026]]) { ribbon(c, L, (t) => k * (1.15 - 0.4 * t) + w, col); disc(c, L[10][0], L[10][1], k * 0.8 + w, col); } }; arm(0.012, INK); arm(0, G[2]);
    for (const [a, b] of [[-0.03, -0.062], [-0.028, -0.088]]) poly(c, [[x + a, y + b + 0.011], [x + a - 0.052, y + b - 0.016], [x + a, y + b - 0.011]], G[0]);
    P.word(c, 'DO NOT LAUGH', x + 0.07, y - 0.145, 0.022, INK, { w: 1 });
    hatch(P, c, '65', D.split ? D.n : [D.z + 0.12, D.y - 0.01, 0.2], INK, G[0], [[-0.11, 0.09, 0.02], [0.1, 0.13, 0.026], [0.13, -0.07, 0.018], [-0.12, -0.1, 0.024], [0.02, 0.2, 0.014]], '#cfc06a');
    if (!M.bike && !D.split) { claws(P, c, D.b - 0.16, D.y + 0.06, 0.46, INK, -0.95); if (M.kind !== 'aliseo') /* its corner turns right behind the wheel: no room for a word */ P.word(c, 'SHE STARTED IT', M.zr + M.ar + 0.28, M.low(M.zr + M.ar) + 0.2, 0.03, INK, { w: 1 }); }
    P.word(c, 'KOBAYU BATHS', D.z + 0.02, M.sill + 0.045, 0.03, INK, { w: 1 });
  });
  P.top((c) => { const z = (M.roofPanel[0] + M.roofPanel[1]) / 2; P.word(c, '65', z, 0, 0.3, G[0], { w: 1.5, gap: 2, turn: -Math.PI / 2 }); if (!M.flap) P.word(c, 'YOU ARE IN BITING RANGE', M.Z1 - 0.09, 0, 0.042, G[0], { w: 1.1, turn: -Math.PI / 2 }); });
} };
// NIBBLE: a small one. Feathers, a blue crest and brows to match, freckles, a great many small teeth and one of gold
ART.nibble = { crop: ['front', 0, 0.47, 1.62], over: true, shine: 0.07, draw(P, M) {
  const G = ['#fff0e6', '#ffc4da', '#ff8dbd', '#fb5a9d', '#d92f7f', '#8f1a5c'], INK = '#3b0a2c', SEA = '#1fc4bb', D = doorOf(M); P.coat(INK);
  const spots = []; { const R = dice(5); for (let z = M.zf + 0.25; z < M.Z1; z += 0.17 + 0.05 * spots.length / 9) spots.push([z, 0.62 + 0.3 * (spots.length % 2) + 0.1 * R(), 0.055 + 0.035 * clamp((z - M.Z0) / M.L, 0, 1)]); }
  skin(P, M, { r0: 0.015, r1: 0.066, step: 1.35, row: 1.7, shape: (c, r) => { c.strokeStyle = 'rgba(94,14,66,.55)'; FEATHER(c, r); }, tone: (z, t, r, end) => { const zig = 0.05 * Math.sin(z * 19);
    if (t > 1.62 + zig && z < M.Z0 + 0.2) return G[4]; if (t > 1.74 + zig) return r < 0.35 ? '#0f8f94' : SEA; if (t > 1.62 + zig) return G[5]; if (t < 0.2) return G[0]; const h = M.ys(z) - M.sill; if (!end) for (const [a, b, q] of spots) { const e = Math.hypot(z - a, (t - b) * h * (t > 1 ? 1.4 : 1)); if (e < q) return e < q * 0.5 ? G[1] : G[5]; }
    return G[clamp((t < 0.32 ? 1 : t < 0.6 ? 2 : t < 1.2 ? 3 : 4) - (r > 0.9 ? 1 : 0), 1, 4)]; } });
  const H = head(P, M, { dark: INK, gum: '#ff2f76', maw: '#4a0a2a', tongue: '#ff8fb0', tooth: '#ffffff', tooth2: '#fff0e8', gold: 6, chin: '#ffa9c8', white: '#fff6ea', iris: '#27cfc6', lip: 0.026, curl: 0.8, teethF: 19, teethS: 7, biteF: 11, biteS: 9, fang: 0.62, under: 0.44, lean: 0.15, brow: 0.026, eye: [0.17, 0.09, 0.2], tuft: SEA }); void H;
  P.side((c) => {
    for (const [a, b, r] of [[0.02, 0.13, 0.016], [0.07, 0.16, 0.012], [0.08, 0.1, 0.013]]) disc(c, H.zj + a + 0.12, H.yC + b - 0.02, r, G[5]); // freckles
    hatch(P, c, '66', D.split ? D.n : [D.z + 0.04, D.y - 0.01, 0.2], INK, G[0], [[-0.1, 0.1, 0.022], [0.11, 0.11, 0.018], [0.12, -0.09, 0.024], [-0.13, -0.08, 0.016]], '#ffb3cf');
    // somebody has had a bite of the back wing: it opens into the dark over the wheel, and there are crumbs
    if (!M.bike) { const bx = M.zr - M.ar * 0.8, by = M.rr + M.ar * 0.66, bite = (q) => { c.beginPath(); for (let i = 0; i < 6; i++) { const a = 0.75 + (i / 5) * 2.75, X = bx + Math.cos(a) * 0.13, Y = by + Math.sin(a) * 0.13; c.moveTo(X, Y); c.arc(X, Y, 0.042 + q, 0, TAU); } c.moveTo(bx, by); c.arc(bx, by, 0.135 + q, 0, TAU); c.moveTo(M.zr, M.rr); c.arc(M.zr, M.rr, M.ar + 0.004, 0, TAU); c.fill(); }; c.fillStyle = INK; bite(0.02); c.fillStyle = G[0]; bite(0.011); c.fillStyle = '#0b070a'; bite(0);
      for (const [a, l, r] of [[2.2, 0.24, 0.014], [2.6, 0.27, 0.009], [1.7, 0.235, 0.008], [2.9, 0.23, 0.011]]) { const X = bx + Math.cos(a) * l, Y = by + Math.sin(a) * l; poly(c, [[X - r, Y], [X, Y + r * 1.2], [X + r, Y + r * 0.2], [X + r * 0.2, Y - r]], G[0]); }
      if (!D.split && M.kind !== 'aliseo') P.word(c, 'HE STARTED IT', M.zr + M.ar + 0.27, M.low(M.zr + M.ar) + 0.2, 0.03, INK, { w: 1 }); }
    P.word(c, 'TSUKIMI SOFT SERVE', D.z + 0.02, M.sill + 0.045, 0.03, INK, { w: 1 });
  });
  P.top((c) => { const z = (M.roofPanel[0] + M.roofPanel[1]) / 2; P.word(c, '66', z, 0, 0.3, G[0], { w: 1.5, gap: 2, turn: -Math.PI / 2 }); if (!M.flap) P.word(c, 'SMALL. NOT KIND.', M.Z1 - 0.09, 0, 0.042, G[0], { w: 1.1, turn: -Math.PI / 2 }); });
} };
// ---------------------------------------------------------------- BREAKER: a wave cut in wood. It stands up out of the back wheel and falls on the door
/** foam along a line (points with the way out, from along): a white cap with a cloud's edge, one cloud against the next, and a few strokes of the knife inside */
const foam = (c, L, size, ink, col, seed = 31) => {
  const q = dice(seed), N = L.length - 1, at = []; let next = 0, run = 0; for (let i = 0; i <= N; i++) { if (i) run += Math.hypot(L[i][0] - L[i - 1][0], L[i][1] - L[i - 1][1]); if (run < next) continue; const s = size(i / N) * (0.7 + 0.6 * q()); at.push([...L[i], s, s * (0.05 + 0.4 * q())]); next = run + s * 0.8; }
  for (const w of [0.008, 0]) { c.fillStyle = w ? ink : col; for (const [x, y, a, b, s, o] of at) { disc(c, x + a * o, y + b * o, s * 0.62 + w, c.fillStyle); disc(c, x - a * s * 0.3, y - b * s * 0.3, s * 0.55 + w, c.fillStyle); } }
  c.strokeStyle = ink; c.lineWidth = 0.0045; at.forEach(([x, y, a, b, s, o], i) => { if (s < 0.028 || i % 2) return; const g = Math.atan2(b, a); c.beginPath(); c.arc(x + a * o * 0.4, y + b * o * 0.4, s * 0.36, g - 1.3, g + 0.6); c.stroke(); });
};
/** and where it breaks: claws of water, each a hook that curls over. at = [x, y, which way it reaches, how long, which way it curls] */
const hooks = (c, list, ink, col) => { for (const w of [0.008, 0]) for (const [x, y, a, l, k] of list) { const P2 = []; let g = a, X = x, Y = y; for (let i = 0; i <= 9; i++) { P2.push([X, Y]); X += Math.cos(g) * l * 0.13; Y += Math.sin(g) * l * 0.13; g += k * (0.12 + 0.05 * i); } ribbon(c, along(P2, 20), (t) => l * 0.17 * (1 - Math.max(0, t)) ** 0.75 + w * (1 - 0.5 * t), w ? ink : col); } };
/** the old pattern of waves: circles in rows, each row over the last */
const scallops = (c, x0, x1, y0, y1, r, cols, keep = () => true) => { for (let j = Math.ceil((y1 - y0) / (r * 0.5)); j >= 0; j--) for (let i = -1; i <= (x1 - x0) / (2 * r) + 1; i++) { const x = x0 + (i * 2 + (j % 2)) * r, y = y0 + j * r * 0.5; if (!keep(x, y)) continue; cols.forEach((col, k) => disc(c, x, y, r * (1 - k * 0.2), col)); } };
ART.breaker = { crop: ['left', -0.45, 0.55, 1.15], shine: 0.12, draw(P, M) {
  const INK = '#10254f', B = ['#1c3f7c', '#2f68ab', '#6fa9d2', '#b9d9e6'], FOAM = '#f7f1e2', SKY = '#efe2c4', SUN = '#d9402c', D = doorOf(M), h = D.h, y0 = M.sill, Y = (t) => y0 + h * t; P.coat(SKY);
  const grain = (c, a, b, u, v, col) => { const R = dice(3); c.strokeStyle = col; c.lineWidth = 0.0016; for (let i = 0; i < 70; i++) { const y = u + (v - u) * R(), k = R() * 6; c.beginPath(); c.moveTo(a, y); for (let x = a; x <= b; x += 0.35) c.lineTo(x, y + 0.006 * Math.sin(x * 3 + k)); c.stroke(); } };
  const at = (u, v) => [D.z + 0.12 - u * h * 1.2, Y(v)], nose = M.low(M.Z0) + (M.ys(M.Z0) - M.low(M.Z0)) * 0.75, fan = [INK, FOAM, B[1], FOAM, B[0]]; // the wave in its own measure: u forward from the crest, v up the door
  P.side((c, on) => {
    const g = c.createLinearGradient(0, Y(1.15), 0, Y(0.35)); g.addColorStop(0, '#7fa9ba'); g.addColorStop(0.62, '#93b8c0'); g.addColorStop(1, '#b4cdcd'); // darker behind the crest and in the hollow, so the foam stands out
    c.fillStyle = g; c.fillRect(-3, 0, 6, 1.4); grain(c, -2.5, 2.5, 0, 1.35, 'rgba(120,100,60,.16)');
    // the sea in front of it, two rows of small water
    for (const [u, a, col, k] of [[0.3, 0.045, B[3], 0], [0.17, 0.04, B[2], 1.7]]) { const L = []; for (let x = -2.6; x <= D.z + 0.7; x += 0.02) L.push([x, Y(u) + a * Math.sin(x * 5.2 + k) + a * 0.4 * Math.sin(x * 11 + k)]); poly(c, [...L, [D.z + 0.7, 0], [-2.6, 0]], col); c.strokeStyle = INK; c.lineWidth = 0.008; c.beginPath(); L.forEach((p, i) => (i ? c.lineTo(...p) : c.moveTo(...p))); c.stroke(); let cap = []; const done = () => { if (cap.length > 8) foam(c, along(cap.filter((_, i) => i % 4 === 0), 60).map(([x, y, a2, b2]) => [x, y, b2 < 0 ? -a2 : a2, Math.abs(b2)]), (t) => 0.012 + 0.02 * Math.sin(Math.PI * t), INK, FOAM); cap = []; }; for (const p of L) (Math.sin(p[0] * 5.2 + k) > 0.45 ? cap.push(p) : done()); done(); }
    // the great one. Its edge runs from the tail up over the crest, out to the tip of the lip, back into the hollow and down the face to the front wheel
    const over = [[M.Z1 + 0.4, Y(0.72)], [M.zr + 0.4, Y(0.98)], [D.b + 0.1, Y(1.12)], at(-0.32, 1.1), at(0.02, 1.0), at(0.34, 0.86), at(0.56, 0.62), at(0.6, 0.46)], hollow = [at(0.6, 0.46), at(0.46, 0.6), at(0.24, 0.66), at(0.02, 0.58), at(-0.1, 0.38), at(-0.02, 0.17), at(0.26, 0.0), at(0.75, -0.14), at(1.5, -0.3)];
    const E = [...along(over, 60), ...along(hollow, 60).slice(1)], body = () => { c.beginPath(); E.forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]))); c.lineTo(D.z - 1.2, -1); c.lineTo(M.Z1 + 0.4, -1); c.closePath(); }; body(); c.fillStyle = B[0]; c.fill();
    // stripes: one that keeps its distance from that edge, the others run along the back, turn over and pour down the face
    const hx = at(-0.1, 0)[0], stripe = (o) => [[M.Z1 + 0.5, Y(0.7) - o], [M.zr + 0.4, Y(0.98) - o], [Math.max(D.b, hx + o + 0.34), Y(1.1) - o * 1.02], [hx + o * 1.05 + 0.17, Y(0.93) - o * 0.85], [hx + o, Y(0.45) - o * 0.2], [at(-0.02, 0)[0] + o * 0.98, Y(0.17) - o * 0.35], [at(0.26, 0)[0] + o * 0.8, Y(0) - o * 0.8], [at(0.75, 0)[0] + o * 0.6, Y(-0.14) - o]];
    c.save(); body(); c.clip(); c.lineJoin = 'round'; for (const [o, col] of [[0.095, B[2]], [0.058, B[0]], [0.012, INK]]) { c.strokeStyle = col; c.lineWidth = o * 2; c.beginPath(); E.forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]))); c.stroke(); }
    for (const [o, w, col] of [[0.155, 0.018, B[1]], [0.215, 0.009, B[3]], [0.29, 0.024, B[1]], [0.375, 0.008, B[2]]]) ribbon(c, along(stripe(o), 70), (t) => w * (0.65 + 0.5 * ss(0.3, 0.6, t)), col); c.restore();
    // the claws: they grow toward the tip and all curl the same way, down and back. Then the foam they come out of
    const lip = along([at(0.12, 0.95), at(0.34, 0.84), at(0.55, 0.62), at(0.585, 0.46)], 40), q = dice(17), claw = []; for (let i = 0; i < 11; i++) { const t = i / 10, [x, y] = lip[Math.round(t * 40)]; claw.push([x, y, Math.PI * mix(0.86, 1.16, t) + 0.2 * (q() - 0.5), (i % 2 ? 0.17 : 0.25) * mix(0.8, 1.1, t), 1]); } hooks(c, claw, INK, FOAM);
    foam(c, [...along(over.slice(0, 5), 160), ...along(over.slice(4), 80).slice(1)].map(([x, y, a, b]) => [x, y, -a, -b]).map(([x, y, a, b]) => (b > 0 || x < D.z - 0.3 ? [x, y, a, b] : [x, y, -a, -b])), (t) => mix(0.034, 0.062, ss(0.2, 0.7, t)) * (1 - 0.45 * ss(0.8, 1, t)), INK, FOAM);
    { const R = dice(9), [px, py] = at(0.62, 0.7); for (let i = 0; i < 26; i++) disc(c, px - 0.42 * R() ** 1.3, py + h * 0.5 * (R() - 0.45), 0.004 + 0.01 * R(), i % 3 ? FOAM : B[1]); }
    // the pattern of the bonnet comes round the nose and the tail as far as the wheels
    c.save(); c.beginPath(); c.rect(-3, -1, 3 + M.zf - M.af * 0.6, 4); c.clip(); scallops(c, -2.6, M.zf, M.low(M.Z0) - 0.3, nose, 0.115, fan); c.restore(); const zt = M.zr + M.ar * 0.7, yt = M.ys(M.Z1) - 0.3; scallops(c, zt, M.Z1 + 0.3, 0, yt, 0.115, fan, (x, y) => y < mix(M.sill - 0.05, yt, ss(zt, M.Z1 - 0.05, x)));
    // the printer's mark, and who paid
    c.fillStyle = SUN; c.fillRect(D.z + 0.6, M.sill + 0.09, 0.062, 0.15); P.word(c, 'NAMI', D.z + 0.631, M.sill + 0.165, 0.032, SKY, { turn: on === 'left' ? Math.PI / 2 : -Math.PI / 2, w: 1 }); P.word(c, 'NAGISA TIDE TABLES', D.z + 0.62, M.sill + 0.05, 0.028, FOAM, { w: 1 });
  });
  P.top((c) => {
    const z0 = M.screen[0], zb = M.roofPanel[1]; grain(c, -2.5, 2.5, -1.1, 1.1, 'rgba(120,100,60,.16)');
    disc(c, z0 - 0.42, 0, 0.36, SUN); // a red sun over the bonnet, and the pattern of waves rising to it
    scallops(c, -2.6, z0, -1.2, 1.2, 0.115, [INK, FOAM, B[1], FOAM, B[0]], (x, y) => { const k = z0 - 0.42 - x + 0.1 * Math.cos(y * 4); return k > 0.28 && k < 9; }); 
    // behind the lip: the back of the wave, over the roof and the tail
    const edge = (o) => { const L = []; for (let i = 0; i <= 40; i++) { const x = mix(-1.2, 1.2, i / 40); L.push([D.z + 0.08 + o + 0.09 * Math.cos(x * 3.2) - 0.25 * (1 - Math.min(1, Math.abs(x))) , x]); } return L; };
    [[-0.012, INK], [0, B[0]], [0.12, B[2]], [0.17, B[0]], [0.42, B[1]], [0.5, B[0]], [0.9, B[3]], [0.94, B[0]], [1.35, B[1]], [1.45, B[0]], [1.9, B[2]], [1.96, B[0]]].forEach(([o, col]) => poly(c, [...edge(o), [3, 1.2], [3, -1.2]], col)); const E = along(edge(0).filter((_, i) => i % 4 === 0), 30), q = dice(23); hooks(c, E.map(([x, y], i) => [x, y, Math.PI + 0.5 * (q() - 0.5), i % 2 ? 0.16 : 0.24, y > 0 ? 1 : -1]), INK, FOAM); foam(c, E, () => 0.1, INK, FOAM, 6);
  });
  P.front((c) => { const yt = M.ys(M.Z0), yb = M.low(M.Z0); scallops(c, -1.2, 1.2, yb - 0.3, yb + (yt - yb) * 0.75, 0.115, fan); c.strokeStyle = INK; c.lineWidth = 0.01; });
  P.back((c) => { c.fillStyle = B[0]; c.fillRect(-2, 0, 4, 2); scallops(c, -1.2, 1.2, 0, M.ys(M.Z1) - 0.3, 0.115, fan); });
} };

// ---------------------------------------------------------------- KOI POND: the paint is the water. Fish, leaves, and the rings where something came up
const koi = (c, pts, w, seed, white = '#fbf5e9', red = '#ee4a22', ink = '#1a1720') => {
  const L = along(pts, 40), R = dice(seed), at = (t) => L[clamp(Math.round(t * 40), 0, 40)], W = (t) => w * (t < 0.16 ? Math.sqrt(clamp(t / 0.16, 0, 1)) * 0.86 + 0.02 : mix(0.88, 0.16, clamp((t - 0.2) / 0.72, 0, 1) ** 1.35) + 0.1 * Math.sin(Math.PI * clamp((t - 0.1) / 0.4, 0, 1)));
  const fin = (t, sd, l, spread, sweep) => { const [x, y, a, b] = at(t), k = W(t) * 0.8 * sd, X = x + a * k, Y = y + b * k, dx = b, dy = -a; const tip = (q, m) => [X + a * sd * l * q + dx * l * m, Y + b * sd * l * q + dy * l * m]; c.beginPath(); c.moveTo(X - dx * l * 0.16, Y - dy * l * 0.16); c.quadraticCurveTo(...tip(0.75, sweep * 0.2), ...tip(0.95, sweep)); c.quadraticCurveTo(...tip(0.5, sweep + spread * 0.6), ...tip(0.1, spread * 0.8)); c.closePath(); c.strokeStyle = ink; c.lineWidth = 0.013; c.stroke(); c.fillStyle = white; c.fill(); c.strokeStyle = '#c9bfae'; c.lineWidth = w * 0.035; for (const q of [0.3, 0.5, 0.7]) { c.beginPath(); c.moveTo(X, Y); c.lineTo(...tip(q, sweep * 0.9 + (0.75 - q) * 0.5)); c.stroke(); } };
  fin(0.24, 1, w * 2.1, 0.55, 0.75); fin(0.24, -1, w * 2.1, 0.55, 0.75); fin(0.6, 1, w * 1.1, 0.6, 0.9); fin(0.6, -1, w * 1.1, 0.6, 0.9);
  { const [x, y, a, b] = at(1), dx = b, dy = -a, l = w * 2.3, T = (q, m) => [x + a * l * q + dx * l * m, y + b * l * q + dy * l * m]; c.beginPath(); c.moveTo(x - dx * w * 0.6 + a * w * 0.18, y - dy * w * 0.6 + b * w * 0.18); c.quadraticCurveTo(...T(0.25, 0.45), ...T(0.62, 1.1)); c.quadraticCurveTo(...T(0.12, 0.85), ...T(0.02, 0.5)); c.quadraticCurveTo(...T(-0.15, 0.8), ...T(-0.45, 1.25)); c.quadraticCurveTo(...T(-0.3, 0.4), x - dx * w * 0.6 - a * w * 0.18, y - dy * w * 0.6 - b * w * 0.18); c.closePath(); c.strokeStyle = ink; c.lineWidth = 0.013; c.stroke(); c.fillStyle = white; c.fill(); c.strokeStyle = red; c.lineWidth = w * 0.06; for (const q of [0.35, 0.1, -0.22]) { c.beginPath(); c.moveTo(x, y); c.lineTo(...T(q, 0.75)); c.stroke(); } }
  ribbon(c, L, (t) => W(t) + 0.0065, ink); ribbon(c, L, W, white); c.save(); c.beginPath(); L.forEach(([x, y, a, b], i) => c[i ? 'lineTo' : 'moveTo'](x + a * W(i / 40), y + b * W(i / 40))); [...L].reverse().forEach(([x, y, a, b], i) => c.lineTo(x - a * W(1 - i / 40), y - b * W(1 - i / 40))); c.closePath(); c.clip();
  for (const [t0, col, k] of [[0.07, red, 0.8], [0.36, red, 1.15], [0.62, R() < 0.5 ? red : ink, 0.8], [0.27, ink, 0.4], [0.82, red, 0.7]]) { const [x, y, a, b] = at(t0 + 0.03 * R()), o = (R() - 0.5) * w * 0.9, n = 11; c.fillStyle = col; const Q = []; for (let i = 0; i < n; i++) { const g = (i / n) * TAU, q = w * k * (0.85 + 0.42 * R()); Q.push([x + a * o + Math.cos(g) * q, y + b * o + Math.sin(g) * q]); } c.beginPath(); thread(c, Q, true); c.fill(); }
  c.strokeStyle = 'rgba(60,30,30,.28)'; c.lineWidth = w * 0.045; for (let i = 9; i < 38; i++) for (let j = -3; j <= 3; j++) { const [x, y, a, b] = L[i], q = (j + (i % 2) / 2) * w * 0.27; c.beginPath(); const g = Math.atan2(-a, b); c.arc(x + a * q, y + b * q, w * 0.17, g - 1.2, g + 1.2); c.stroke(); } c.restore();
  for (const s of [-1, 1]) { const [x, y, a, b] = at(0.085); disc(c, x + a * s * W(0.085) * 0.72, y + b * s * W(0.085) * 0.72, w * 0.12, ink); const [X, Y, A, B] = at(0.012); c.strokeStyle = white; c.lineWidth = w * 0.07; c.beginPath(); c.moveTo(X + A * s * w * 0.3, Y + B * s * w * 0.3); c.quadraticCurveTo(X + A * s * w * 0.6 - B * w * 0.4, Y + B * s * w * 0.6 + A * w * 0.4, X + A * s * w * 0.95 - B * w * 0.25, Y + B * s * w * 0.95 + A * w * 0.25); c.stroke(); }
  c.strokeStyle = 'rgba(60,30,30,.45)'; c.lineWidth = w * 0.09; { const A = along(pts, 40).slice(9, 25); c.beginPath(); A.forEach(([x, y], i) => c[i ? 'lineTo' : 'moveTo'](x, y)); c.stroke(); }
};
let pale = false; // is the paint underneath a light one
const maple = (c, x, y, r, turn, col, vein) => { c.save(); c.translate(x, y); c.rotate(turn); c.fillStyle = col; c.beginPath(); const T = [[0, 1], [0.86, 0.86], [1.62, 0.66], [2.3, 0.4]]; const arm = (a, l) => { const w = 0.17; return [[Math.sin(a - w * 1.35) * l * 0.62, Math.cos(a - w * 1.35) * l * 0.62], [Math.sin(a) * l, Math.cos(a) * l], [Math.sin(a + w * 1.35) * l * 0.62, Math.cos(a + w * 1.35) * l * 0.62]]; }; const pts = []; for (let i = -3; i <= 3; i++) { const [a, l] = T[Math.abs(i)], A = arm(Math.sign(i) * a, l * r); pts.push(...A); if (i < 3) { const g = (Math.sign(i) * a + Math.sign(i + 1) * T[Math.abs(i + 1)][0]) / 2; pts.push([Math.sin(g) * r * 0.27, Math.cos(g) * r * 0.27]); } } pts.push([0, -r * 0.16]); pts.forEach((p, i) => c[i ? 'lineTo' : 'moveTo'](...p)); c.closePath(); c.fill(); c.strokeStyle = vein; c.lineWidth = r * 0.035; for (let i = -3; i <= 3; i++) { const [a, l] = T[Math.abs(i)]; c.beginPath(); c.moveTo(0, 0); c.lineTo(Math.sin(Math.sign(i) * a) * l * r * 0.85, Math.cos(a) * l * r * 0.85); c.stroke(); } c.strokeStyle = col; c.lineWidth = r * 0.06; c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(r * 0.04, -r * 0.4, r * 0.16, -r * 0.62); c.stroke(); c.restore(); };
const rings = (c, x, y, r, n = 4, M = pale) => { for (let i = 0; i < n; i++) { c.strokeStyle = `${M ? 'rgba(40,64,84,' : 'rgba(236,246,246,'}${0.85 - i * 0.15})`; c.lineWidth = 0.011 - i * 0.0018; c.beginPath(); c.ellipse(x, y, r * (0.3 + i * 0.27), r * (0.3 + i * 0.27) * 0.86, 0, i * 0.5, i * 0.5 + TAU * (0.96 - i * 0.12)); c.stroke(); } };
ART.pond = { crop: ['left', -0.42, 0.5, 1.2], shine: 0.05, draw(P, M) {
  pale = M.pale; const D = doorOf(M), k = D.h / 0.62, LEAF = [['#d8321f', '#8f1712'], ['#f08a24', '#a8500f'], ['#e9b43a', '#9a6a12'], ['#b81f2e', '#6d0f1c']], y = D.y;
  const leaves = (c, list) => list.forEach(([x, v, r, t, i]) => maple(c, x, v, r * 1.35, t, ...LEAF[i]));
  P.side((c) => {
    rings(c, D.a + 0.28, y - 0.02, 0.32 * k); rings(c, M.zr + M.ar + 0.16, y + 0.12, 0.2 * k, 3);
    koi(c, [[D.a + 0.2, y + 0.02], [D.a + 0.55, y + 0.1 * k], [D.a + 0.95, y - 0.02 * k], [D.a + 1.35, y + 0.06 * k]], 0.125 * k, 3); koi(c, [[M.zr + 0.42, M.ys(M.zr) - 0.02], [M.zr + 0.2, M.ys(M.zr) + 0.0], [M.zr - 0.15, M.ys(M.zr) - 0.06], [M.zr - 0.42, y + 0.1]], 0.06 * k, 8, '#f9a13a', '#ee4a22');
    leaves(c, [[M.zf - 0.02, M.ys(M.zf) - 0.03, 0.09, 0.6, 0], [D.a + 0.02, y - 0.19 * k, 0.1, 2.1, 1], [D.z + 0.18, y - 0.2 * k, 0.075, 1.2, 0], [D.b - 0.1, y - 0.12 * k, 0.12, 0.4, 3], [D.b - 0.32, y + 0.2 * k, 0.07, 2.7, 2], [M.zr + M.ar + 0.28, y - 0.02, 0.1, 4.2, 0], [M.zr + M.ar + 0.14, y + 0.16, 0.065, 1.9, 1], [M.Z0 + 0.32, M.low(M.Z0) + 0.16, 0.075, 5, 3]]);
    P.word(c, 'ORIHARA POND SUPPLY', D.z + 0.1, M.sill + 0.05, 0.026, M.pale ? '#2a3a46' : '#f6efe0', { w: 1 });
  });
  P.top((c) => { const z = M.screen[0], b = (M.Z0 + z) / 2, r = (M.roofPanel[0] + M.roofPanel[1]) / 2;
    rings(c, b - 0.05, -0.26, 0.42); rings(c, b + 0.36, 0.42, 0.24, 3); koi(c, [[b - 0.42, -0.34], [b - 0.12, -0.12], [b + 0.12, 0.06], [b + 0.34, 0.36], [b + 0.24, 0.55]], 0.14, 5); koi(c, [[b + 0.02, 0.5], [b - 0.2, 0.36], [b - 0.34, 0.24], [b - 0.55, 0.28]], 0.075, 12, '#f9a13a', '#ee4a22');
    koi(c, [[r + 0.42, 0.16], [r + 0.12, 0.2], [r - 0.12, -0.02], [r - 0.4, -0.1]], 0.12, 21); rings(c, M.Z1 - 0.36, 0.3, 0.26, 3);
    leaves(c, [[b - 0.62, 0.05, 0.1, 1, 0], [b + 0.42, -0.42, 0.13, 2.2, 1], [b + 0.05, -0.62, 0.09, 4, 3], [r + 0.3, -0.34, 0.1, 0.5, 0], [M.Z1 - 0.3, -0.28, 0.13, 2.6, 3], [M.Z1 - 0.18, -0.52, 0.09, 1.2, 2], [M.Z1 - 0.14, 0.52, 0.1, 4.4, 0], [b + 0.5, 0.05, 0.07, 3.4, 2]]); });
  P.front((c) => leaves(c, [[0.62, M.low(M.Z0) + 0.1, 0.07, 0.7, 0], [-0.7, M.ys(M.Z0) - 0.06, 0.07, 2.4, 1]])); P.back((c) => leaves(c, [[0.05, M.ys(M.Z1) - 0.05, 0.09, 1, 0], [-0.7, M.ys(M.Z1) - 0.3, 0.09, 2, 1]]));
} };

// ---------------------------------------------------------------- AFTER DARK: a city drawn like a circuit. Windows along the sill, roads as copper, one of them lit
ART.after = { crop: ['left', -0.5, 0.42, 0.95], shine: 0.1, draw(P, M) {
  const NIGHT = '#0b0e1a', DIM = '#2c3a66', C = ['#29e2ff', '#ff3d8b', '#ffb52e'], WIN = ['#ffd27a', '#fff0c4', '#ff9a4a', '#8fdcff'], D = doorOf(M); P.coat(NIGHT); dull(P);
  /** a road: runs along, steps over at 45 degrees, ends in a ring. pts = [along, across] */
  const road = (c, pts, w, col, end = true) => { const draw = (W, k) => { c.strokeStyle = k; c.lineWidth = W; c.lineJoin = 'round'; c.beginPath(); pts.forEach((p, i) => c[i ? 'lineTo' : 'moveTo'](...p)); c.stroke(); }; if (col !== DIM) { w *= 1.45; draw(w * 4.2, `${col}2a`); draw(w * 2.5, `${col}55`); } draw(w, col); if (col !== DIM) draw(w * 0.3, '#ffffff'); if (end) for (const p of [pts[0], pts[pts.length - 1]]) { disc(c, ...p, w * 1.7, col); disc(c, ...p, w * 0.9, NIGHT); } };
  const net = (c, a, b, u, v, seed, n) => { const R = dice(seed), g = 0.055; for (let i = 0; i < n; i++) { let x = a + Math.round((R() * (b - a)) / g) * g, y = u + Math.round((R() * (v - u)) / g) * g; const L = [[x, y]]; for (let k = 0; k < 3; k++) { const l = g * (2 + Math.floor(R() * 7)); x += l; L.push([x, y]); const s = (R() < 0.5 ? -1 : 1) * g * (1 + Math.floor(R() * 2)); x += Math.abs(s); y += s; L.push([x, y]); } L.push([x + g * 3, y]); road(c, L, 0.0065, DIM); } };
  P.side((c) => {
    net(c, -2.4, 2.2, M.sill, 1.0, 5, 60);
    // the skyline: nearer houses in front, each window its own lamp
    for (const [seed, top, col, lit] of [[2, 0.78, '#18203a', 0.3], [6, 0.5, '#26315a', 0.55]]) { const R = dice(seed); for (let x = -2.45; x < 2.45;) { const w = 0.09 * (1 + Math.floor(R() * 3)), t = (0.3 + 0.7 * R()) * top, y0 = M.low(x) - 0.02, H = (M.ys(clamp(x, M.Z0, M.Z1)) - M.sill) * t; c.fillStyle = col; c.fillRect(x, y0, w * 0.94, H); if (R() < 0.25) c.fillRect(x + w * 0.45, y0 + H, 0.006, 0.06); for (let i = 0; i < w / 0.03 - 0.6; i++) for (let j = 0; j < H / 0.04 - 1; j++) if (R() < lit) { c.fillStyle = WIN[Math.floor(R() * 4)]; c.fillRect(x + 0.0085 + i * 0.03, y0 + 0.02 + j * 0.04, 0.017, 0.022); } x += w; } }
    const y = D.y + 0.1; road(c, [[M.Z0 - 0.1, M.ys(M.Z0) - 0.09], [M.zf - M.af - 0.16, M.ys(M.Z0) - 0.09], [M.zf - M.af + 0.08, M.ys(M.zf) - 0.045], [M.zf + M.af * 0.7, M.ys(M.zf) - 0.045], [D.a + 0.28, y], [D.z + 0.35, y], [D.z + 0.45, y + 0.1], [M.zr + M.ar, y + 0.1], [M.zr + M.ar + 0.08, y + 0.02], [M.Z1 + 0.2, y + 0.02]], 0.016, C[0], false);
    road(c, [[D.a + 0.12, y - 0.14], [D.z - 0.1, y - 0.14], [D.z, y - 0.05], [D.b + 0.02, y - 0.05]], 0.012, C[1]); road(c, [[D.z + 0.62, y + 0.19], [D.z + 0.2, y + 0.19], [D.z + 0.08, y + 0.075], [D.a + 0.46, y + 0.075]], 0.01, C[2]);
    P.word(c, 'NEEDLE ALLEY', D.z - 0.3, y - 0.112, 0.024, C[1], { w: 1 }); P.word(c, 'HARBOUR ROAD', D.z + 0.08, y + 0.034, 0.024, C[0], { w: 1 }); disc(c, D.z + 0.35, y, 0.03, C[0]); disc(c, D.z + 0.35, y, 0.019, '#fff');
  });
  P.top((c) => {
    net(c, -2.4, 2.2, -1.05, 1.05, 9, 120); const s0 = M.screen[0], r = M.roofPanel;
    for (const s of [1, -1]) { road(c, [[M.Z0 - 0.2, s * 0.16], [s0 - 0.75, s * 0.16], [s0 - 0.5, s * 0.41], [r[0] + 0.1, s * 0.41], [r[0] + 0.25, s * 0.26], [r[1], s * 0.26], [r[1] + 0.24, s * 0.5], [M.Z1 + 0.2, s * 0.5]], 0.018, s > 0 ? C[0] : C[1], false); road(c, [[M.Z0 + 0.4, s * 0.5], [M.Z0 + 0.7, s * 0.5], [M.Z0 + 0.85, s * 0.65], [s0 - 0.1, s * 0.65]], 0.011, C[2]); }
    road(c, [[M.Z0 + 0.3, 0], [s0 - 0.6, 0], [s0 - 0.52, 0.08], [s0 - 0.12, 0.08]], 0.01, C[2]); const x = s0 - 0.36, v = -0.18; disc(c, x, v, 0.055, C[1]); disc(c, x, v, 0.036, '#fff'); disc(c, x, v, 0.018, C[1]); P.word(c, 'YOU ARE HERE', x + 0.09, v, 0.034, '#ffffff', { turn: Math.PI / 2, w: 1 }); P.word(c, '3:33', (r[0] + r[1]) / 2, 0, 0.17, C[2], { turn: -Math.PI / 2, w: 0.8 });
  });
  for (const f of ['front', 'back']) P[f]((c) => { const e = f === 'front', t = e ? M.ys(M.Z0) : M.ys(M.Z1); net(c, -1.1, 0.7, 0.1, t, 4, 34); road(c, e ? [[-1.2, t - 0.09], [-0.5, t - 0.09], [-0.42, t - 0.17], [0.42, t - 0.17], [0.5, t - 0.09], [1.2, t - 0.09]] : [[-1.2, D.y + 0.12], [1.2, D.y + 0.12]], 0.013, C[0], false); });
} };

// ---------------------------------------------------------------- LONG NIGHT 24: sixties paint. A cream nose, a race number that is a clock, and the hours from moonrise to breakfast
ART.night24 = { crop: ['left', -0.17, 0.5, 0.95], shine: 0.09, draw(P, M) {
  const PALE = '#f4ead0', CREAM = M.pale ? '#1d3350' : PALE, INK = '#1b1a1d', RED = '#d24a2c', D = doorOf(M), k = Math.min(0.3, D.h * 0.45);
  const clock = (c, x, y, r, turn = 0, n = '24') => { disc(c, x, y, r * 1.06, INK); disc(c, x, y, r, PALE); c.strokeStyle = INK; for (let i = 0; i < 24; i++) { const a = (i / 24) * TAU, l = i % 6 ? 0.07 : 0.13; c.lineWidth = r * (i % 6 ? 0.018 : 0.035); c.beginPath(); c.moveTo(x + Math.cos(a) * r * 0.95, y + Math.sin(a) * r * 0.95); c.lineTo(x + Math.cos(a) * r * (0.95 - l), y + Math.sin(a) * r * (0.95 - l)); c.stroke(); } P.word(c, n, x, y, r * 0.98, INK, { w: 1.5, gap: 1.8, turn }); };
  const moon = (c, x, y, r, t) => { // t 0 = new, 1 = full, over 1 the sun is up
    if (t > 1) { disc(c, x, y, r, RED); c.strokeStyle = RED; c.lineWidth = r * 0.22; for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; c.beginPath(); c.moveTo(x + Math.cos(a) * r * 1.35, y + Math.sin(a) * r * 1.35); c.lineTo(x + Math.cos(a) * r * 1.75, y + Math.sin(a) * r * 1.75); c.stroke(); } return; }
    c.fillStyle = CREAM; c.beginPath(); c.arc(x, y, r, -Math.PI / 2, Math.PI / 2); c.ellipse(x, y, r * Math.abs(1 - 2 * t), r, 0, Math.PI / 2, -Math.PI / 2, t < 0.5); c.fill(); };
  const nz = M.Z0 + 0.36;
  P.side((c, at) => {
    // the cap over the nose ends in a clean curve, with a thin line after it
    c.fillStyle = CREAM; c.beginPath(); c.moveTo(-3, -1); c.lineTo(nz - 0.12, -1); c.quadraticCurveTo(nz - 0.1, M.sill + 0.3, nz + 0.06, 1.4); c.lineTo(-3, 1.4); c.fill(); c.strokeStyle = RED; c.lineWidth = 0.022; c.beginPath(); c.moveTo(nz - 0.075, -1); c.quadraticCurveTo(nz - 0.055, M.sill + 0.3, nz + 0.105, 1.4); c.stroke();
    const [cx, cy, cr] = D.split ? D.n : [D.z + 0.06, D.y, k]; clock(c, cx, cy, cr); const x0 = cx + cr + 0.07, x1 = M.Z1 + 0.1, y = (x) => mix(D.y, M.ys(M.zr) - 0.09, ss(D.b - 0.35, M.zr - 0.2, x)); // the hours: one stroke each along the back wing, the moon fills, then the sun
    c.lineCap = 'butt'; const top = (x, o) => y(x) + o; for (const [o, w, col] of [[0.05, 0.036, CREAM], [0.012, 0.012, RED]]) { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); for (let x = x0; !D.split && x <= x1; x += 0.03) c[x === x0 ? 'moveTo' : 'lineTo'](x, top(x, o)); c.stroke(); c.beginPath(); for (let x = D.split ? M.Z1 + 0.1 : cx - cr - 0.07, i = 0; x > nz + 0.16; x -= 0.03, i++) { const e = ss(M.zf + M.af + 0.1, M.zf + 0.1, x); c[i ? 'lineTo' : 'moveTo'](x, D.split ? M.ys(x) - 0.07 + o * 0.7 : mix(D.y, M.ys(M.zf) - 0.09, e) + o); } c.stroke(); }
    if (!D.split) for (let i = 0; i < 4; i++) moon(c, D.z + 0.06 + k + 0.1 + i * 0.1, D.y - 0.075, 0.032, [0.15, 0.4, 0.7, 1][i]); if (!D.split) moon(c, mix(M.zr + M.ar, M.Z1, 0.42), mix(M.low(mix(M.zr + M.ar, M.Z1, 0.42)), M.ys(M.Z1), 0.42), 0.062, 2);
    P.word(c, 'KUMOI & SON', D.a + 0.3, M.sill + 0.09, 0.034, CREAM, { w: 1.1 }); P.word(c, 'WATCHES', D.a + 0.3, M.sill + 0.045, 0.022, CREAM, { w: 1 }); P.word(c, 'TSUKIMI COFFEE', D.b - 0.3, M.sill + 0.06, 0.028, CREAM, { w: 1 }); void at;
  });
  P.top((c) => {
    c.fillStyle = CREAM; const e = (o) => { c.beginPath(); c.moveTo(-3, -1.3); c.lineTo(nz + 0.07 + o, -1.3); c.lineTo(nz + 0.07 + o, -M.edge(nz)); c.bezierCurveTo(nz + 0.1 + o, -0.6, nz + 0.28 + o, -0.42, nz + 0.5 + o, 0); c.bezierCurveTo(nz + 0.28 + o, 0.42, nz + 0.1 + o, 0.6, nz + 0.07 + o, M.edge(nz)); c.lineTo(nz + 0.07 + o, 1.3); c.lineTo(-3, 1.3); c.closePath(); }; c.fillStyle = RED; e(0.055); c.fill(); cutOut(c, () => { e(0.033); c.fill(); }); c.fillStyle = CREAM; e(0); c.fill();
    clock(c, M.lid ? M.Z0 + M.lid[0] : nz + 0.12, 0, M.lid ? M.lid[1] : 0.26, Math.PI / 2); const r = (M.roofPanel[0] + M.roofPanel[1]) / 2; for (const s of [-1, 1]) { c.fillStyle = CREAM; c.fillRect(M.screen[0] - 0.5, s * 0.2 - 0.05, 4, 0.1); c.fillStyle = RED; c.fillRect(M.screen[0] - 0.5, s * 0.115 - 0.013, 4, 0.026); } if (M.boot) clock(c, M.Z1 - M.boot[0], 0, M.boot[1], -Math.PI / 2); void r;
  });
  P.front((c) => { c.fillStyle = CREAM; c.fillRect(-2, -1, 4, 4); if (!M.lid || M.lid[0] > 0.25) P.word(c, 'KEEP THE LIGHTS ON', 0, M.ys(M.Z0) - 0.035, 0.026, M.pale ? PALE : INK, { w: 1 }); });
  P.back((c) => { for (const s of [-1, 1]) { c.fillStyle = CREAM; c.fillRect(s * 0.2 - 0.05, M.ys(M.Z1) - 0.14, 0.1, 1); c.fillStyle = RED; c.fillRect(s * 0.115 - 0.013, M.ys(M.Z1) - 0.14, 0.026, 1); } });
} };

// ---------------------------------------------------------------- SAWTOOTH: the eighties with a ruler. Teeth of colour that run up the flank and on across the roof
ART.sawtooth = { crop: ['left', -0.1, 0.5, 1.5], shine: 0.06, draw(P, M) {
  const WHITE = '#f5f1e8', INK = '#15131c', C = ['#ffc21c', '#ff6a17', '#e8263f', '#8a1f6b'], D = doorOf(M), y0 = M.sill - 0.2; P.coat(WHITE);
  // one saw: teeth of the same slope, each colour a step behind the last. Along the side it climbs to the shoulder, on top it closes on the middle: the points meet at the edge
  const n = 4, pitch = (M.Z1 + 0.35 - (M.zf - 0.62)) / n, lean = 0.62, start = M.zf - 0.62;
  const side = (c) => { for (let i = -1; i <= n; i++) for (let k = 0; k < 4; k++) { const x = start + i * pitch + k * pitch * 0.13, Y = (z) => M.ys(clamp(z, M.Z0, M.Z1)), x1 = x + lean + 0.0, top = Y(x1); poly(c, [[x - 0.35, y0], [x1, top], [x1, 1.4], [x + pitch + 1, 1.4], [x + pitch + 1, y0]], C[k]); } for (let i = -1; i <= n; i++) { const x = start + i * pitch + 4 * pitch * 0.13, Y = M.ys(clamp(x + lean, M.Z0, M.Z1)), e = start + (i + 1) * pitch; poly(c, [[x - 0.35, y0], [x + lean, Y], [x + lean, 1.4], [e + lean, 1.4], [e + lean, M.ys(clamp(e + lean, M.Z0, M.Z1))], [e - 0.35, y0]], i % 2 ? WHITE : INK); } };
  const top = (c) => { for (const s of [1, -1]) for (let i = -1; i <= n; i++) { const e = start + (i + 1) * pitch; for (let k = 0; k <= 4; k++) { const x = start + i * pitch + k * pitch * 0.13 + lean, w = M.edge(clamp(x, M.Z0, M.Z1)); poly(c, [[x, s * 1.3], [x, s * w], [x + 0.55, 0], [e + lean + 0.55, 0], [e + lean, s * M.edge(clamp(e + lean, M.Z0, M.Z1))], [e + lean, s * 1.3]], k < 4 ? C[k] : i % 2 ? WHITE : INK); } } };
  P.side((c) => {
    side(c); c.fillStyle = WHITE; const f = start - 0.35; poly(c, [[-3, 0], [f - pitch + 0.9, 0], [f - pitch + 0.9, 0], [M.zf - 0.5, 0], [M.zf + 0.12, M.ys(M.zf + 0.12)], [M.zf + 0.12, 1.4], [-3, 1.4]], WHITE); for (let k = 0; k < 4; k++) { const x = M.zf - 0.56 - k * 0.075; poly(c, [[x, 0], [x + 0.05, 0], [x + 0.67, 1.4 * 0.62 + 0.2], [x + 0.62, 1.4 * 0.62 + 0.2]], C[3 - k]); }
    c.fillStyle = INK; c.fillRect(-3, -1, 6, 1 + M.sill + 0.075);
    const [x, y, r] = D.split ? D.n : [D.z + 0.02, D.y, 0.2], q = D.split ? r / 0.27 : 1, para = (a, b, u, v, col) => poly(c, [[x - a * q, y - u * q], [x + b * q, y - u * q], [x + a * q, y + v * q], [x - b * q, y + v * q]], col); para(0.34, 0.2, 0.19, 0.16, INK); para(0.314, 0.19, 0.175, 0.145, WHITE); P.word(c, '88', x, y - 0.015 * q, 0.22 * q, INK, { w: 1.55, gap: 2, slant: 0.2 }); P.word(c, 'SHIRONAMI FERRY LINE', D.z + 0.05, M.sill + 0.035, 0.03, WHITE, { w: 1.1, slant: 0.2 });
  });
  P.top((c) => { c.fillStyle = WHITE; c.fillRect(-3, -2, 6, 4); top(c); const e = M.zf + 0.12; for (const s of [1, -1]) poly(c, [[-3, 0], [e + 0.62, 0], [e, s * M.edge(e)], [e, s * 1.3], [-3, s * 1.3]], WHITE); for (let k = 0; k < 4; k++) for (const s of [1, -1]) { const x = e - 0.04 - k * 0.075; poly(c, [[x, s * 1.3], [x, s * M.edge(x)], [x + 0.62, 0], [x + 0.57, 0], [x - 0.05, s * M.edge(x)], [x - 0.05, s * 1.3]], C[3 - k]); } P.word(c, '88', M.Z0 + (M.lid?.[0] || 0.55), 0, M.lid ? M.lid[1] * 1.15 : 0.26, INK, { w: 1.55, gap: 2, turn: Math.PI / 2 }); });
  P.front((c) => { c.fillStyle = WHITE; c.fillRect(-2, -1, 4, 4); const b = M.low(M.Z0); for (let k = 0; k < 4; k++) for (const s of [1, -1]) poly(c, [[0, b + 0.2 - k * 0.045], [s * 1.2, b + 0.44 - k * 0.045], [s * 1.2, -1], [0, -1]], C[k]); for (const s of [1, -1]) poly(c, [[0, b + 0.02], [s * 1.2, b + 0.26], [s * 1.2, -1], [0, -1]], INK); });
  P.back((c) => { c.fillStyle = INK; c.fillRect(-2, -1, 4, 4); const t = M.ys(M.Z1); for (let k = 0; k < 4; k++) for (const s of [1, -1]) poly(c, [[0, t - 0.36 - k * 0.07], [s * 1.2, t + 0.12 - k * 0.07], [s * 1.2, t + 0.05 - k * 0.07], [0, t - 0.43 - k * 0.07]], C[k]); });
} };

// ---------------------------------------------------------------- INKSTORM: two sheets of paper torn along the car, and one word written across both with a brush as wide as a door
/** a loaded brush: many hairs, each runs dry in its own time. dry = how soon */
const brush = (c, pts, w, col, seed, dry = 0.5, n = 64) => { const L = along(pts, 44), R = dice(seed); c.strokeStyle = c.fillStyle = col; c.lineCap = 'round'; const press = (t) => w * (0.55 + 0.45 * Math.sin(Math.PI * clamp(t * 1.1 + 0.18, 0, 1)));
  for (let j = 0; j < n; j++) { const v = (j / (n - 1)) * 2 - 1, edge = Math.abs(v), end = 1 - dry * (0.15 + 0.85 * edge) * R(), from = 0.02 * R() + 0.015 * edge; let on = true, start = Math.round(from * 44); const stroke = (a, b) => { if (b - a < 1) return; c.lineWidth = ((w * 2) / n) * (1.1 + 1.1 * R()); c.beginPath(); for (let i = a; i <= b; i++) { const [x, y, nx, ny] = L[i], q = press(i / 44) * v; c[i === a ? 'moveTo' : 'lineTo'](x + nx * q, y + ny * q); } c.stroke(); };
    for (let i = start; i <= 44 * end; i++) { const t = i / 44, gap = R() < dry * 0.34 * clamp((t - 0.4) * 1.8, 0, 1); if (on && (gap || i + 1 > 44 * end)) { stroke(start, i); on = false; } else if (!on && !gap) { on = true; start = i; } } } };
const splash = (c, x, y, r, n, seed, col, dx = 0, dy = 0) => { const R = dice(seed); for (let i = 0; i < n; i++) { const a = R() * TAU, d = r * R() ** 0.6, s = r * 0.05 * R() ** 3 + 0.0025, X = x + Math.cos(a) * d + dx * R(), Y = y + Math.sin(a) * d + dy * R(); oval(c, X, Y, s * (1 + R()), s, col, a); } };
/** a torn edge: the ink stops, the white of the paper goes on a little, with hairs */
const torn = (f, seed, amp = 0.022) => { const R = dice(seed), k = [R() * 9, R() * 9, R() * 9, R() * 9]; return (x, o = 0) => f(x) + amp * (Math.sin(x * 7 + k[0]) * 0.8 + Math.sin(x * 19 + k[1]) * 0.45 + Math.sin(x * 47 + k[2] + o * 3) * 0.24 + Math.sin(x * 131 + k[3] + o * 9) * 0.12) + o * (0.018 + 0.012 * Math.sin(x * 11 + k[1])); };
ART.inkstorm = { crop: ['left', -0.35, 0.5, 1.5], shine: 0.2, draw(P, M) {
  const PAPER = '#ece4d3', WHITE = '#fbf8f0', INK = '#17161b', RED = '#c9281e', D = doorOf(M); P.coat(PAPER);
  const line = (o) => { const L = []; for (let x = -2.6; x <= 2.6; x += 0.012) L.push([x, o(x)]); return L; };
  const base = (x) => mix(M.low(M.Z0) + 0.12, M.ys(M.zr) - 0.02, ss(M.Z0, M.zr + 0.2, x) ** 1.15), dark = torn(base, 4), red = torn((x) => base(x) + 0.055 + 0.03 * Math.sin(x * 1.7), 8);
  const fibres = (c) => { const R = dice(14); for (let i = 0; i < 260; i++) { const x = -2.5 + 5 * R(), y = -1.1 + 2.5 * R(), a = R() * TAU; c.strokeStyle = i % 5 ? 'rgba(150,130,95,.35)' : 'rgba(255,255,255,.8)'; c.lineWidth = 0.0022; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + 0.03 * Math.cos(a), y + 0.03 * Math.sin(a), x + 0.05 * Math.cos(a + 0.7), y + 0.05 * Math.sin(a + 0.7)); c.stroke(); } };
  P.all(fibres);
  P.side((c) => {
    for (const [f, o, col] of [[red, -0.35, 'rgba(60,40,30,.28)'], [red, 1, WHITE], [red, 0, RED], [dark, 1.3, 'rgba(40,20,20,.35)'], [dark, 1, WHITE], [dark, 0, INK]]) poly(c, [...line((x) => f(x, Math.max(0, o)) + (o < 0 ? 0.045 : 0)), [2.6, -1], [-2.6, -1]], col);
    // the stroke starts behind the front wheel, crosses the tear and runs dry on the back wing. White on the ink, ink on the paper
    const go = [[D.a + 0.05, D.y - 0.1], [D.a + 0.5, D.y + 0.12], [D.z + 0.3, D.y + 0.03], [D.b + 0.05, D.y + 0.17], [M.Z1 + 0.05, M.ys(M.Z1) - 0.05]]; c.save(); c.beginPath(); line((x) => dark(x)).forEach((p, i) => c[i ? 'lineTo' : 'moveTo'](...p)); c.lineTo(2.6, 3); c.lineTo(-2.6, 3); c.clip(); brush(c, go, 0.13, INK, 5, 0.75); c.restore(); c.save(); c.beginPath(); line((x) => dark(x)).forEach((p, i) => c[i ? 'lineTo' : 'moveTo'](...p)); c.lineTo(2.6, -3); c.lineTo(-2.6, -3); c.clip(); brush(c, go, 0.13, WHITE, 5, 0.75); splash(c, D.a + 0.1, D.y - 0.08, 0.26, 60, 3, WHITE, 0.2); c.restore();
    splash(c, M.zr + M.ar + 0.1, D.y + 0.1, 0.24, 26, 6, WHITE, 0.2); splash(c, M.zf - M.af, M.ys(M.zf) - 0.1, 0.2, 40, 7, INK, -0.2);
    c.fillStyle = RED; const sx = M.zr + M.ar + 0.24, sy = M.low(M.zr + M.ar) + 0.14; c.fillRect(sx - 0.05, sy - 0.05, 0.1, 0.1); c.strokeStyle = WHITE; c.lineWidth = 0.008; c.strokeRect(sx - 0.041, sy - 0.041, 0.082, 0.082); P.word(c, 'GO', sx, sy, 0.042, WHITE, { w: 1 }); P.word(c, 'ORIHARA PAPER AND INK', D.z, M.sill + 0.045, 0.026, WHITE, { w: 1 });
  });
  P.top((c) => {
    const z = M.screen[0], b = (M.Z0 + z) / 2 + 0.06, w = M.edge(b) * 0.92, s = Math.min((z - M.Z0) * 0.5, 0.62);
    // the word is RUN, seven strokes, read from in front of the car: X goes to its right, Y up it
    const at = (X, Y) => [b + Y * s, -X * s * 1.12], S = (pts, k, seed, dry) => brush(c, pts.map((p) => at(...p)), s * k, INK, seed, dry, 40); S([[0, 0.98], [0.02, 0.62], [0.0, 0.3]], 0.085, 2, 0.1); S([[-0.5, 0.68], [0, 0.72], [0.52, 0.76]], 0.08, 3, 0.3); S([[-0.82, 0.24], [0, 0.29], [0.86, 0.34]], 0.095, 4, 0.35); S([[0.02, 0.27], [0.03, -0.1], [0.0, -0.5]], 0.085, 5, 0.1); S([[0.06, -0.06], [0.3, -0.05], [0.56, 0.0]], 0.075, 6, 0.3); S([[-0.36, 0.06], [-0.46, -0.32], [-0.92, -0.78]], 0.085, 7, 0.45); S([[-0.5, -0.38], [-0.1, -0.66], [0.98, -0.72]], 0.12, 8, 0.6); splash(c, b, 0, w, 60, 9, INK);
    c.fillStyle = RED; const q = at(0.84, -0.42); c.fillRect(q[0] - 0.05, q[1] - 0.05, 0.1, 0.1); P.word(c, 'GO', q[0], q[1], 0.045, WHITE, { w: 1, turn: Math.PI / 2 });
    // from the middle of the roof back, the dark sheet, torn across
    const T = (o, k) => { const f = torn((x) => (M.roofPanel[0] + M.roofPanel[1]) / 2 + 0.12 * Math.sin(x * 2) + k, 21 + k * 9); const L = []; for (let x = -1.2; x <= 1.2; x += 0.012) L.push([f(x, -o), x]); return L; }; for (const [o, k, col] of [[1, -0.09, WHITE], [0, -0.09, RED], [1.4, 0, 'rgba(40,20,20,.35)'], [1, 0, WHITE], [0, 0, INK]]) poly(c, [...T(o, k), [3, 1.2], [3, -1.2]], col); brush(c, [[M.roofPanel[1] - 0.1, -0.5], [M.Z1 - 0.7, 0.12], [M.Z1 + 0.05, 0.42]], 0.15, WHITE, 12, 0.8);
  });
  P.front((c) => { const f = torn((x) => M.low(M.Z0) + 0.12 + 0.05 * x, 5); for (const [o, d, col] of [[1, 0.06, WHITE], [0, 0.06, RED], [1, 0, WHITE], [0, 0, INK]]) poly(c, [...line((x) => f(x, o) + d), [2.6, -1], [-2.6, -1]], col); });
  P.back((c) => { c.fillStyle = INK; c.fillRect(-2, -1, 4, 4); splash(c, 0.3, 0.6, 0.6, 60, 2, WHITE); }); dull(P);
} };
export { ART };

/** draw livery id on a canvas for a car. k = 1 is the full sheet. Says how it shines, or null when there is no such livery */
export function drawWrap(c, id, M, k = 1) { const A = ART[id]; if (!A) return null; const P = new Brush(c, M, k); A.draw(P, M); return A; }

/** a car of no make, for the small pictures in the garage */
export const DUMMY = { kind: 'none', L: 4.5, Z0: -2.25, Z1: 2.25, zf: -1.35, zr: 1.3, af: 0.39, ar: 0.4, ry: 0.35, rr: 0.35, sill: 0.15, hw: (z) => 0.95 - 0.2 * ss(-1.9, -2.25, z), ys: (z) => 0.62 + 0.2 * ss(-2.25, -1.4, z), yc: () => 0.75, edge: (z) => 0.89 - 0.2 * ss(-1.9, -2.25, z), low: () => 0.17, roof: () => 1.1, cz: [-0.95, 1.7], screen: [-0.9, -0.1], roofPanel: [0, 0.8], rail: 0.8, boot: [0.42, 0.25], lamp: [0.56, 0.52, -2.2], tail: [0.55, 0.7, 2.25], pale: false };
/** a small picture of a livery on a canvas, over the paint of the car: the part of it you would know it by */
export function thumb(cv, id, paint = '#1d3cae', pale = false) {
  const A = ART[id], c = cv.getContext('2d'); if (!A) return false; c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, cv.width, cv.height);
  const M = { ...DUMMY, pale }, P = new Brush(c, M, 1); P.crop = A.crop; A.draw(P, M); c.globalCompositeOperation = 'destination-over'; c.fillStyle = paint; c.fillRect(0, 0, cv.width, cv.height); c.globalCompositeOperation = 'source-over'; return true;
}
