// The liveries: each one drawn in code on one sheet with five views of the car (left, right, above, front, back). vehicles.js lays the sheet on the panels.
// Everything is in the car's own metres and hangs on the car's own points (measure in vehicles.js: wheels, sill, shoulder, lamps, roof), so the same design sits
// right on a wedge and on a shoebox. Where nothing is drawn the paint shows. No three.js in here: the garage draws with it too. The names are ours (sponsors.js).
// How a race car wears its colours, measured on photographs: one large name a side, a third of the body high; the number on an upright white field at the front of the door;
// the small names in one column behind the front wheel, all one colour, flush with its edge; a banner across the head of the windscreen; the bonnet read from in front;
// everything below the knee dark; and more bare paint than print.
import { MARKS, letters, widthOf } from './sponsors.js';

/** where the views lie on the sheet, in points, and how many points a metre gets. The shader in vehicles.js reads the same numbers */
export const ATLAS = (() => { const K = 409.6, HL = 2.5, HS = 1.35, HW = 1.12, HF = 1.2, KF = 552, KB = 360, side = Math.ceil(HS * K); return { W: 2048, H: 2692, K, KF, KB, HL, HS, HW, HF, left: 0, right: side + 1, top: 2 * side + 2, face: Math.ceil(2 * side + 2 + 2 * HW * K) + 1, rear: 1238 }; })();
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), mix = (a, b, t) => a + (b - a) * t, TAU = Math.PI * 2;
const ss = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

// ---------------------------------------------------------------- the sheet
/** the brush: side(f), top(f), front(f), back(f) call f(c) with the canvas in the car's metres: sides (z, y up), above (z, x), front and back (x, y up) */
class Brush {
  constructor(c, M, k) { this.c = c; this.M = M; this.k = k; }
  view(a, b, d, e, f, box, fn, mx, tag) { const { c, k } = this; c.save(); c.setTransform(k, 0, 0, k, 0, 0); c.beginPath(); c.rect(...box); c.clip(); c.setTransform(a * k, b * k, 0, d * k, e * k, f * k); this.mx = mx; this.at = tag; c.lineJoin = c.lineCap = 'round'; fn(c, tag); c.restore(); }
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

// ---------------------------------------------------------------- tools
/** a mark (sponsors.js) h high, its middle at (x, y), the right way round whichever side of the car it is on. tall stretches what is read at a slant, rim draws an edge round it. at = -1: x is its front end, 1: its back end. max: no wider than this */
Brush.prototype.logo = function logo(c, id, x, y, h, col, { at = 0, turn = 0, max = 9, tall = 1, rim = null } = {}) { const m = MARKS[id]; h = Math.min(h, max / m.w); this.put(c, x - (at * m.w * h) / 2 * Math.cos(turn), y, turn, () => { c.scale(h, h * tall); if (rim) { c.save(); c.translate(-m.w / 2, -0.5); c.strokeStyle = rim; c.lineWidth = 0.13; c.lineJoin = 'round'; m.draw(c, rim, true); c.restore(); } c.translate(-m.w / 2, -0.5); m.draw(c, col); }); return m.w * h; };
/** plain lettering, the same way */
Brush.prototype.say = function say(c, face, s, x, y, h, col, { at = 0, turn = 0, max = 9, line = 0, ...o } = {}) { let w = widthOf(face, s, o); h = Math.min(h, max / w); w *= h; this.put(c, x - (at * w) / 2 * Math.cos(turn), y, turn, () => { c.beginPath(); letters(c, face, s, -w / 2 - (o.slant || 0) * h * 0.5, -h / 2, h, o); if (line) { c.strokeStyle = col; c.lineWidth = line; c.lineJoin = 'miter'; c.stroke(); } else { c.fillStyle = col; c.fill(); } }); return w; };
Brush.prototype.put = function put(c, x, y, turn, fn) { c.save(); c.translate(x, y); c.scale(this.mx, 1); c.rotate(turn); fn(); c.restore(); };
const FORE = -Math.PI / 2, AFT = Math.PI / 2; // from above: to be read by who stands in front of the car, or behind it
const poly = (c, pts, col) => { c.fillStyle = col; c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); c.fill(); };
const box = (c, x0, y0, x1, y1, col) => { c.fillStyle = col; c.fillRect(Math.min(x0, x1), Math.min(y0, y1), Math.abs(x1 - x0), Math.abs(y1 - y0)); };
const disc = (c, x, y, r, col) => { c.fillStyle = col; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); };

export const ART = {};
// ---------------------------------------------------------------- where there is room
// Read off a sheet of squared paper laid on every car (metres): between the door gaps, clear of lamps, ducts and strakes. x is taken from the middle, z from the middle to the tail.
// name = the large name on the side [z, y, width, height] · low = along the sill · num = the number [z, y, height] · col = the column of small names [front edge, top, width] · quarter = behind
// the back wheel [z, y, width] · hood = [z, width, height], read from in front · nose = in front of it [z, width] · roof = [z, height] · tail = [y, width, height, and how far from the middle if the middle is taken: then the number stands on the other side] · chin = under the bonnet [y, width, height]
const ROOM = {
  yoru: { name: [-0.2, 0.495, 1.42, 0.16], low: [-0.2, 0.47, 1.4, 0.13], num: [-0.36, 0.73, 0.25], col: [-0.94, 0.8, 0.23], quarter: [1.84, 0.36, 0.3], hood: [-1.86, 0.86, 0.115], roof: [0.52, 0.34], tail: [0.415, 1.06, 0.09], chin: [0.505, 0.72, 0.05], deck: null },
  wedge: { name: [0.04, 0.44, 1.62, 0.19], low: [0.03, 0.255, 1.5, 0.125], num: [-0.36, 0.71, 0.25], col: [-1, 0.64, 0.25], quarter: [1.98, 0.6, 0.26], hood: [-1.3, 1.1, 0.14], nose: [-1.98, 0.42], roof: [0.55, 0.36], tail: [0.67, 0.78, 0.09] },
  tenrai: { who: [0.02, 0.635], name: [0.02, 0.243, 1.5, 0.12], low: [0.02, 0.23, 1.45, 0.115], num: [-0.42, 0.56, 0.25], col: [-0.74, 0.665, 0.17], quarter: [2, 0.38, 0.2], hood: [-1.42, 0.34, 0.05], nose: [-2.1, 0.3], tail: [0.713, 0.34, 0.036, 0.335] },
  vespera: { name: [-0.02, 0.264, 1.4, 0.062], low: [-0.02, 0.26, 1.3, 0.062], num: [1.8, 0.655, 0.2], col: [-0.83, 0.67, 0.2], hood: [-1.68, 0.78, 0.13], roof: [0.2, 0.34], tail: [0.44, 0.46, 0.06, 0.56], chin: [0.505, 0.9, 0.042] },
  ryusei: { heel: false, name: [-0.12, 0.222, 1.2, 0.07], low: [-0.12, 0.222, 1.2, 0.07], num: [-0.58, 0.727, 0.18], col: [-0.94, 0.72, 0.13], quarter: [1.9, 0.42, 0.2], hood: [-1.92, 0.66, 0.08], roof: [0, 0.3], tail: [0.62, 1.1, 0.105] },
  skadi: { bend: 0.09, ledge: false, name: [0.3, 0.7, 1, 0.1], low: [0.3, 0.7, 1, 0.1], num: [-0.64, 0.52, 0.27], hood: [-1.82, 0.86, 0.09], tail: [0.715, 0.86, 0.045], chin: [0.34, 0.72, 0.065] },
  aliseo: { bend: 0.1, ledge: false, heel: false, name: [0.1, 0.36, 1.56, 0.185], low: [0.1, 0.29, 1.4, 0.112], num: [-0.36, 0.585, 0.21], col: [-0.72, 0.72, 0.2], quarter: [2.02, 0.6, 0.26], hood: [-1.62, 1.1, 0.14], tail: [0.69, 1.1, 0.062], chin: [0.405, 0.86, 0.055] },
  sturm: { bend: 0.1, ledge: false, heel: false, name: [0, 0.49, 0.95, 0.15], low: [-0.05, 0.195, 1.3, 0.1], num: [-0.3, 0.665, 0.18], col: [-0.7, 0.74, 0.16], quarter: [1.94, 0.42, 0.15], hood: [-1.65, 1, 0.135], tail: [0.622, 0.86, 0.05], chin: [0.345, 0.72, 0.055] },
  colosse: { bend: 0.1, ledge: false, heel: false, name: [-0.35, 0.5, 0.9, 0.14], low: [-0.35, 0.32, 0.9, 0.1], num: [-0.35, 0.7, 0.17], col: [-0.78, 0.7, 0.15], quarter: [1.8, 0.56, 0.16], hood: [-1.75, 0.9, 0.11], tail: [0.8, 0.8, 0.045] },
  bike: { hump: [0.06, 0.07], name: [-0.2, 0.862, 0.24, 0.04], face: [0.782, 0.062] },
  veleno: { hump: [0.68, 0.075], name: [-0.2, 0.205, 0.36, 0.055], num: [-0.52, 0.735, 0.115], face: [0.79, 0.075] },
  diva: { hump: [0.69, 0.08], name: [-0.265, 0.495, 0.38, 0.055], num: [0.08, 0.205, 0.105] },
  vektor: { hump: [0.78, 0.13], name: [0.02, 0.172, 0.5, 0.055], num: [0.52, 0.41, 0.12] },
  kurenai: { hump: [0.83, 0.075], name: [0.33, 0.17, 0.46, 0.06], num: [-0.86, 0.55, 0.18], quarter: [0.69, 0.81, 0.26], face: [0.71, 0.065] },
};
// hump = [z, height] on the tail of a motorbike
// who = the driver's name [z, y], where the line under the window is no good place
// bend = how far under the shoulder a panel begins to look up · ledge: false = no step low on the flank
// heel: false = the corners of the tail are ducts and fins, nothing to print on
/** where there is room on a car nobody has laid the paper on */
const roomOf = (M) => ROOM[M.kind] || { name: [(M.zf + M.zr) / 2, mix(M.sill, M.ys(0), 0.42), (M.zr - M.ar - M.zf - M.af) * 0.94, 0.18], low: [(M.zf + M.zr) / 2, M.sill + 0.13, (M.zr - M.ar - M.zf - M.af) * 0.88, 0.12], num: [M.zf + M.af + 0.6, M.ys(0) - 0.16, 0.24], col: [M.zf + M.af + 0.04, M.ys(M.zf) - 0.06, 0.22], quarter: [mix(M.zr + M.ar, M.Z1, 0.45), mix(M.low(M.Z1), M.ys(M.Z1), 0.5), 0.28], hood: [mix(M.Z0, M.screen[0], 0.5), 0.9, 0.12], roof: M.roofPanel && [(M.roofPanel[0] + M.roofPanel[1]) / 2, 0.32], tail: [M.ys(M.Z1) - 0.14, 0.9, 0.08] };

// ---------------------------------------------------------------- colour
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255), hex = (v) => '#' + v.map((x) => Math.round(clamp(x, 0, 1) * 255).toString(16).padStart(2, '0')).join('');
const hsl = (h) => { const [r, g, b] = rgb(h), a = Math.max(r, g, b), i = Math.min(r, g, b), d = a - i, l = (a + i) / 2; return [d ? (((a === r ? (g - b) / d : a === g ? 2 + (b - r) / d : 4 + (r - g) / d) * 60) + 360) % 360 : 0, d ? d / (1 - Math.abs(2 * l - 1)) : 0, l]; };
const tint = (h, s, l) => { const f = (n) => { const k = (n + h / 30) % 12; return l - s * Math.min(l, 1 - l) * Math.max(-1, Math.min(k - 3, 9 - k, 1)); }; return hex([f(0), f(8), f(4)]); };
const luma = (h) => { const [r, g, b] = rgb(h); return 0.3 * r + 0.59 * g + 0.11 * b; };
/** the paint you chose, as the second colour of a design: with body enough to stand beside white. A paint that is no colour at all leaves the design its own */
const accent = (M, own, s, l) => { const [h, q, v] = hsl(M.body || '#d9d3c4'); if (q < 0.24 || v < 0.05 || v > 0.93) return own; let t = l ?? clamp(v, 0.26, 0.5); while (t > 0.2 && luma(tint(h, Math.max(q, s), t)) > (h > 35 && h < 70 ? 0.72 : 0.44)) t -= 0.02; return tint(h, Math.max(q, s), t); };

// ---------------------------------------------------------------- what they all have
/** the number on its field: upright, a strip at the head of it for the class, a hair of the car's colour round it */
function plate(P, c, x, y, h, n, { field = '#f6f5f1', ink = '#101114', band = ink, word = '', on = field, turn = 0, w = 0.92 } = {}) {
  const s = h / 1; P.put(c, x, y, turn, () => { const W = w * s, b = 0.2 * s; box(c, -W / 2, -s / 2, W / 2, s / 2, field); if (word) box(c, -W / 2, s / 2 - b, W / 2, s / 2, band); });
  const lift = word ? 0.1 * h : 0; P.say(c, 'race', n, x + lift * Math.sin(turn), y - lift * Math.cos(turn), h * (word ? 0.54 : 0.62), ink, { turn, max: w * h * 0.84, gap: 0.02 }); if (word) P.say(c, 'tech', word, x - 0.4 * h * Math.sin(turn), y + 0.4 * h * Math.cos(turn), 0.085 * h, on, { turn, max: w * h * 0.86, gap: 0.12 });
}
/** the column of small names behind the front wheel: one colour, flush with its front edge, the first one the largest */
const column = (P, c, [x, y, w], names, col, h = 0.034) => { let v = y; for (const [i, n] of names.entries()) { const q = Math.min(h, w / MARKS[n].w); P.logo(c, n, x, v - q / 2, q, col, { at: -1 }); v -= q + (i ? 0.02 : 0.026); } };
/** the band across the head of the windscreen (banner.js cuts it to the glass), with its name */
const banner = (P, M, field, id, col) => { if (M.bike) return; P.top((c) => { const z = M.head ?? M.screen[1]; box(c, z - 0.14, -0.62, z + 0.012, 0.62, field); P.logo(c, id, z - 0.068, 0, 0.07, col, { turn: FORE, max: 0.8 }); }); };
/** a cut on the slant that goes on over the shoulder: where the line z = at(y) of the side meets the edge of the car as seen from above, [z, how far out] */
const knee = (M, z) => M.ys(clamp(z, M.Z0, M.Z1)) - (ROOM[M.kind]?.bend || 0); // the height on the flank where the panel begins to look up
const meets = (M, at) => { let z = 0; for (let i = 0; i < 12; i++) z = mix(z, at(knee(M, z)), 0.6); return [z, M.edge(clamp(z, M.Z0, M.Z1))]; };
/** a band on the slant, from the line at(y) + a to at(y) + b. On the flank it leans; over the shoulder it stands straight up the pillar, for there a panel is seen from the side and from above by turns, and only a line
    square to the car lies in the same place in both pictures; on the roof it runs forward to the middle like the head of an arrow. A motorbike has no pillars: it leans all the way */
const ROOF = 0.4;
const cut = (M, at, d) => (d > 4 ? null : meets(M, (y) => at(y) + d));
const band = (c, M, at, a, b, col) => { const run = (d, far) => { const q = cut(M, at, d); if (!q || d < -4) return [[far, -1], [far, 2]]; return M.bike ? [[at(-1) + d, -1], [at(2) + d, 2]] : [[at(-1) + d, -1], [q[0], knee(M, q[0])], [q[0], 2]]; }; poly(c, [...run(a, -6), ...run(b, 6).reverse()], col); };
const arrow = (c, M, at, a, b, k, col) => { const run = (d, far, s) => { if (d < -4 || d > 4) return [[far, 0], [far, s * 1.3]]; const [z, e] = cut(M, at, d), o = M.bike ? e : ROOF; return [[z - k * o, 0], [z, s * o], [z, s * e], [z + (M.bike ? 0.2 : 0), s * 1.3]]; }; for (const s of [1, -1]) poly(c, [...run(a, -6, s), ...run(b, 6, s).reverse()], col); };
/** from above, what stands out beyond the shoulder is a sill or a step low on the flank: there the picture of the side goes on, at that height. fn(s) draws one side of it */
const ledge = (c, M, fn) => { if (M.bike || ROOM[M.kind]?.ledge === false) return; for (const s of [1, -1]) { c.save(); c.beginPath(); const a = M.zf + M.af, b = M.zr - M.ar; for (let i = 0; i <= 12; i++) { const z = mix(a, b, i / 12); c.lineTo(z, s * (Math.max(M.hw(0), M.hw(z)) - (M.hw(z) > M.hw(0) + 0.01 ? 0 : 0.045))); } c.lineTo(M.zr - M.ar, s * 1.12); c.lineTo(M.zf + M.af, s * 1.12); c.closePath(); c.clip(); fn(s); c.restore(); } };
/** a motorbike has its number on the hump behind the seat, for whoever is behind it */
const hump = (P, c, { hump: q }, n, col) => { if (!q) return; if (MARKS[n]) P.logo(c, n, q[0], 0, q[1], col, { turn: AFT }); else P.say(c, 'race', n, q[0], 0, q[1], col, { turn: AFT }); };
/** the name across the tail. Where a plate or a spine has the middle: the name to the left of it, the number (or the seal) to the right */
const rear = (P, c, { tail }, id, n, col) => { if (!tail) return; const [y, w, h, x = 0] = tail; P.logo(c, id, -x, y, h, col, { max: w }); if (x) { if (MARKS[n]) P.logo(c, n, x, y, h * 1.5, col); else P.say(c, 'race', n, x, y, h * 1.5, col); } };
/** everything below the knee: from the floor up to a line that follows the car */
const skirt = (c, M, up, col) => { c.fillStyle = col; c.beginPath(); c.moveTo(-3, -1); for (let z = -2.6; z <= 2.6; z += 0.1) c.lineTo(z, M.low(clamp(z, M.Z0, M.Z1)) + up); c.lineTo(3, -1); c.closePath(); c.fill(); };
/** a name on a motorbike that lies on the dark foot of the fairing */
const low = (M, R) => M.bike && R.name[1] < M.low(R.name[0]) + 0.02;
/** who drives: a small flag and a name, on the line under the side window. edge: a pale strip for it to stand on where the colour changes behind it */
const driver = (P, c, M, name, col, strip) => { if (M.bike || M.kind === 'skadi') return; const [z, y] = ROOM[M.kind]?.who || (M.split ? [-0.2, M.ys(-0.2) - 0.052] : [0.16, M.ys(0.16) - 0.052]), h = 0.021, w = widthOf('race', name) * h, s = P.at === 'left' ? 1 : -1; if (strip) box(c, z - 0.055 - w / 2 - 0.02, y - 0.021, z + w / 2 + 0.075, y + 0.021, strip); const f = z - s * (w / 2 + 0.03); box(c, f - 0.021, y - 0.014, f + 0.021, y + 0.014, '#f7f7f4'); disc(c, f, y, 0.0085, '#c4122e'); P.say(c, 'race', name, z + s * 0.012, y, h, col); };
const matt = (P) => P.all((c) => { c.globalCompositeOperation = 'destination-out'; c.fillStyle = 'rgba(0,0,0,.24)'; c.fillRect(-3, -3, 6, 6); }); // from gloss to a dull film

// ---------------------------------------------------------------- the body shop's show car
/** a wide arch screwed on over the wing: a band with flat feet, a lit rim, and the heads of its screws */
function flare(c, z, y, r, floor, col, rim, bolt) {
  const o = r + 0.072, i = r - 0.09, a = Math.asin(clamp((floor - y) / o, -1, 1)); c.beginPath(); c.arc(z, y, o, a, Math.PI - a, false); c.lineTo(z - i, floor); c.arc(z, y, i, Math.PI - Math.asin(clamp((floor - y) / i, -1, 1)), Math.asin(clamp((floor - y) / i, -1, 1)), true); c.closePath(); c.fillStyle = col; c.fill();
  c.strokeStyle = rim; c.lineWidth = 0.006; c.beginPath(); c.arc(z, y, o - 0.003, a, Math.PI - a, false); c.stroke(); for (let k = 0; k < 9; k++) { const t = mix(a + 0.1, Math.PI - a - 0.1, k / 8), x = z + Math.cos(t) * (o - 0.03), v = y + Math.sin(t) * (o - 0.03); disc(c, x, v, 0.0105, bolt); disc(c, x, v, 0.0045, col); }
}
ART.onigawara = { shine: 0.07, draw(P, M) {
  const R = roomOf(M), [, , l] = hsl(M.body || '#8a1020'), INK = '#141519', coal = luma(M.body || '#8a1020') < 0.1 && l < 0.12, EDGE = coal ? '#4d5057' : '#16171b', RIM = coal ? '#8c9098' : '#4a4d55', BOLT = '#a9adb5', W = M.pale ? INK : '#f7f5ef', SEAL = M.pale ? '#a8202a' : W /* on a light car the seal is in the red of the ink pad */, GHOST = M.pale ? 'rgba(20,21,25,.13)' : 'rgba(255,255,255,.1)';
  P.side((c) => {
    skirt(c, M, M.bike ? 0 : 0.035, INK); if (!M.bike) { flare(c, M.zf, M.ry, M.af, M.low(M.zf) + 0.03, EDGE, RIM, BOLT); flare(c, M.zr, M.rr, M.ar, M.low(M.zr) + 0.03, EDGE, RIM, BOLT); }
    const L = R.low || R.name; P.logo(c, 'onigawara', L[0], L[1], L[3], W, { max: L[2] }); if (R.col) column(P, c, R.col, ['namiura', 'sagari', 'wadachi', 'hibana'], W, 0.026); if (R.quarter) P.logo(c, 'oni', R.quarter[0], R.quarter[1], M.bike ? 0.065 : 0.12, SEAL, { max: R.quarter[2] });
  });
  P.top((c) => { hump(P, c, R, 'oni', SEAL); if (!M.bike) { P.logo(c, 'oni', R.hood[0], 0, 0.3, GHOST, { turn: FORE, max: 0.8 }); if (R.nose) P.logo(c, 'bodyworks', R.nose[0], 0, 0.07, W, { turn: FORE, max: R.nose[1] }); } });
  banner(P, M, INK, 'onigawara', '#f7f5ef');
  P.front((c) => { box(c, -1.2, -1, 1.2, M.low(M.Z0) + 0.035, INK); if (R.chin) P.logo(c, 'bodyworks', 0, R.chin[0], R.chin[2], W, { max: R.chin[1] }); if (R.face) P.logo(c, 'oni', 0, R.face[0], R.face[1], SEAL); });
  P.back((c) => { box(c, -1.2, -1, 1.2, M.low(M.Z1) + 0.035, INK); rear(P, c, R, 'onigawara', 'oni', W); });
} };

// ---------------------------------------------------------------- the tyre maker's works car
ART.namiura = { shine: 0.06, draw(P, M) {
  const R = roomOf(M), [hue, sat] = hsl(M.body || '#d9d3c4'), gold = sat > 0.24 && hue > 36 && hue < 72 /* yellow is a field to print on, no ink */, BLUE = gold ? tint(hue, 0.96, 0.5) : accent(M, '#12348f', 0.62, 0.32), LIGHT = tint(hsl(BLUE)[0], 0.6, 0.62), WHITE = '#f6f6f3', INK = '#0f1116', PEN = gold ? INK : BLUE, ON = gold ? INK : WHITE, w = M.bike ? 0.4 : 1, zb = M.bike ? 0.16 : M.zr - 0.1, lean = 0.62, y0 = M.ys(M.zr);
  // the tail is blue, and the blue comes in like the edge of a tread: three bars, each wider than the last. From above the same bars run forward to the middle of the car
  const bars = [[-0.34, 0.035, LIGHT], [-0.25, 0.06, BLUE], [-0.135, 0.09, BLUE], [0, 9, BLUE]].map(([a, b, k]) => [zb + a * w, b > 5 ? 5 : b * w, k]);
  P.coat(WHITE);
  P.side((c) => { for (const [z, b, k] of bars) band(c, M, (y) => z - (y - y0) * lean, 0, b, k); skirt(c, M, M.bike ? 0.02 : 0.05, INK); });
  P.top((c) => { for (const [z, b, k] of bars) arrow(c, M, (y) => z - (y - y0) * lean, 0, b, 0.75, k); ledge(c, M, () => box(c, -3, -1.2, 3, 1.2, WHITE)); });
  P.back((c) => box(c, -1.2, -1, 1.2, 1.4, BLUE));
  P.side((c) => {
    P.logo(c, 'namiura', R.name[0], R.name[1], R.name[3], low(M, R) ? WHITE : PEN, { max: R.name[2] }); driver(P, c, M, 'S. KUJO', INK);
    if (R.num) plate(P, c, R.num[0], R.num[1], R.num[2], '31', { field: BLUE, ink: ON, band: INK, word: 'TYRE TEST', on: WHITE }); if (R.col) column(P, c, R.col, ['mukudori', 'sagari', 'tobiuo'], INK, 0.026); if (R.quarter) P.logo(c, 'namiura', R.quarter[0], R.quarter[1], 0.05, ON, { max: R.quarter[2] });
  });
  P.top((c) => { hump(P, c, R, '31', ON); if (M.bike) return; P.logo(c, 'namiura', R.hood[0], 0, R.hood[2], PEN, { turn: FORE, max: R.hood[1], tall: 1.3 }); if (R.roof) P.say(c, 'race', '31', R.roof[0] - 0.18, 0, R.roof[1], INK, { turn: AFT }); });
  banner(P, M, BLUE, 'tyres', ON);
  P.front((c) => { box(c, -1.2, -1, 1.2, M.low(M.Z0) + 0.05, INK); if (R.chin) P.logo(c, 'tyres', 0, R.chin[0], R.chin[2], PEN, { max: R.chin[1] }); if (R.face) P.say(c, 'race', '31', 0, R.face[0], R.face[1], PEN); });
  P.back((c) => { box(c, -1.2, -1, 1.2, M.low(M.Z1) + 0.05, INK); rear(P, c, R, 'tyres', '31', ON); });
} };

// ---------------------------------------------------------------- the drift team
ART.zanzo = { shine: 0.06, draw(P, M) {
  const R = roomOf(M), HOT = accent(M, '#f0431a', 0.7, 0.46), BONE = '#f4f1ea', INK = '#121318', w = M.bike ? 0.4 : 1, zb = M.bike ? 0.05 : 0.42, lean = 0.8;
  // colour in front, bone behind, cut on the slant. The colour stays behind in stripes, thinner and thinner, like a picture that has not left the eye
  const edge = (y) => zb - (y - 0.5) * lean, slab = (c, a, b, k) => band(c, M, edge, a, b, k);
  P.coat(BONE);
  P.side((c) => { slab(c, -9, 0, HOT); for (const [a, b] of [[0.05, 0.15], [0.21, 0.28], [0.35, 0.395], [0.475, 0.5]]) slab(c, a * w, b * w, HOT); skirt(c, M, M.bike ? 0.02 : 0.05, INK); });
  P.top((c) => { const run = (a, b) => arrow(c, M, edge, a, b, 0.62, HOT); run(-9, 0); for (const [a, b] of [[0.05, 0.15], [0.21, 0.28], [0.35, 0.395], [0.475, 0.5]]) run(a * w, b * w);
    ledge(c, M, () => { const q = edge(0.3); box(c, -3, -1.2, 3, 1.2, BONE); for (const [a, b] of [[-9, 0], [0.05, 0.15], [0.21, 0.28], [0.35, 0.395], [0.475, 0.5]]) box(c, q + a, -1.2, q + b, 1.2, HOT); }); });
  P.front((c) => box(c, -1.2, -1, 1.2, 1.4, HOT));
  P.side((c) => {
    const N = R.name, big = !M.bike && R.name[3] > 0.15, h = big ? 0.27 : N[3]; P.logo(c, 'zanzou', big ? N[0] + 0.12 : N[0], N[1], h, INK, { max: big ? 1.14 : N[2], rim: BONE }); driver(P, c, M, 'R. ASAHINA', INK, BONE);
    if (R.num) plate(P, c, big ? R.num[0] - 0.1 : R.num[0], R.num[1] + (big ? 0.03 : 0), R.num[2], '86', { field: BONE, ink: INK, band: INK, word: 'ZANZO', on: BONE }); if (R.quarter) P.logo(c, 'zanzo', R.quarter[0], R.quarter[1], 0.06, INK, { max: R.quarter[2] });
  });
  P.top((c) => { hump(P, c, R, '86', INK); if (M.bike) return; P.logo(c, 'zanzo', R.hood[0], 0, R.hood[2] * 1.25, BONE, { turn: FORE, max: R.hood[1], tall: 1.3 }); });
  banner(P, M, INK, 'zanzo', BONE);
  P.front((c) => { box(c, -1.2, -1, 1.2, M.low(M.Z0) + 0.05, INK); if (R.chin) P.logo(c, 'namiura', 0, R.chin[0], R.chin[2], BONE, { max: R.chin[1] }); if (R.face) P.say(c, 'race', '86', 0, R.face[0], R.face[1], BONE); });
  P.back((c) => { box(c, -1.2, -1, 1.2, M.low(M.Z1) + 0.05, INK); rear(P, c, R, 'zanzo', '86', INK); });
} };

// ---------------------------------------------------------------- time attack
/** woven cloth under resin: two greys on the slant, so fine that it is a grey from ten steps away */
const weave = (P, dark, light, step = 0.013) => { P.coat(dark); P.all((c) => { c.strokeStyle = light; c.lineWidth = step * 0.46; c.lineCap = 'butt'; for (let v = -5.3; v < 2.5;) { c.beginPath(); for (let j = 0; j < 12; j++, v += step) { c.moveTo(v, -1.4); c.lineTo(v + 2.8, 1.4); } c.stroke(); } }); }; // a dozen threads at a time: a thousand in one stroke took half a second
/** where the hook is: a solid arrow and the word */
const tow = (P, c, x, y, h, col, dir) => { poly(c, [[x + dir * h * 0.8, y], [x, y + h / 2], [x, y - h / 2]], col); };
ART.tsumuji = { shine: 0.3, draw(P, M) {
  const R = roomOf(M), [h, s] = hsl(M.body || '#d9d3c4'), ACID = s < 0.24 ? '#d4ff1c' : tint(h, 0.98, h > 200 && h < 285 ? 0.64 : 0.55), DIM = '#c9ccd1', INK = '#0d0e11';
  weave(P, '#17181c', '#23252b'); matt(P);
  P.side((c) => {
    if (!M.bike) { const a = M.zf - M.af, l = M.low(M.Z0), b = M.zr + M.ar, t = M.low(M.Z1); poly(c, [[-3, l + 0.03], [a + 0.2, l + 0.03], [a + 0.2, l + 0.075], [M.Z0 + 0.2, l + 0.2], [-3, l + 0.2]], ACID); const e = M.Z1 - 0.17; if (R.heel !== false) poly(c, [[e, t + 0.03], [b - 0.2, t + 0.03], [b - 0.2, t + 0.06], [e - 0.06, t + 0.16], [e, t + 0.16]], ACID); }
    if (!M.bike) { c.fillStyle = ACID; c.beginPath(); for (let z = M.zf + M.af; z <= M.zr - M.ar + 0.001; z += 0.05) c.lineTo(z, M.low(z) + 0.05); for (let z = M.zr - M.ar; z >= M.zf + M.af - 0.001; z -= 0.05) c.lineTo(z, M.low(z) + 0.028); c.closePath(); c.fill(); }
    const N = R.name; P.logo(c, 'tsumuji', N[0], N[1], Math.min(N[3], 0.14), ACID, { max: N[2] }); driver(P, c, M, 'T. HAYAMI', DIM); if (R.num) { plate(P, c, R.num[0], R.num[1], R.num[2], '07', { field: ACID, ink: INK, band: INK, word: 'OPEN CLASS', on: ACID }); }
    if (R.col) column(P, c, R.col, ['namiura', 'kohaku', 'hibana', 'mukudori'], DIM, 0.024); if (R.quarter && R.heel !== false) tow(P, c, R.quarter[0] + 0.1, R.quarter[1] - 0.1, 0.07, ACID, 1);
  });
  P.top((c) => { hump(P, c, R, '07', ACID); if (M.bike) return; P.logo(c, 'tsumuji', R.hood[0], 0, R.hood[2] * 0.8, ACID, { turn: FORE, max: R.hood[1], tall: 1.3 }); if (R.roof) P.say(c, 'race', '07', R.roof[0], 0, R.roof[1] * 0.8, DIM, { turn: AFT }); });
  banner(P, M, ACID, 'tsumuji', INK);
  P.front((c) => { if (R.chin) P.logo(c, 'namiura', 0, R.chin[0], R.chin[2], DIM, { max: R.chin[1] }); if (R.face) P.say(c, 'race', '07', 0, R.face[0], R.face[1], ACID); if (!M.bike) { const l = M.low(M.Z0), w = M.hw(M.zf - M.af) - 0.03; for (const s of [1, -1]) poly(c, [[s * w, l + 0.03], [s * 0.3, l + 0.03], [s * 0.34, l + 0.06], [s * 0.62, l + 0.075], [s * 0.74, l + 0.2], [s * w, l + 0.2], [s * w, l + 0.03]], ACID); } });
  P.back((c) => { rear(P, c, R, 'tsumuji', '07', ACID); if (!M.bike && R.heel !== false) { const t = M.low(M.Z1); for (const s of [1, -1]) poly(c, [[s * 1.2, t + 0.03], [s * 0.64, t + 0.03], [s * 0.72, t + 0.16], [s * 1.2, t + 0.16]], ACID); } });
} };

// ---------------------------------------------------------------- the street racer
// KAMAITACHI: the wind that cuts, three sickles at a time. The car is parted down its length, colour on one side and ink on the other, by one pale sickle that begins as a needle at the nose.
// On each flank three more leave the hook behind the front wheel, cut to its curve, and draw out to needles on the back wing. All of it lies on lines the car has already.
/** the line [z, y] or [z, x] through some points, soft */
const course = (Q) => (z) => { let i = 0; while (i < Q.length - 2 && z > Q[i + 1][0]) i++; const a = Q[i], b = Q[i + 1], w = b[0] - a[0], t = clamp((z - a[0]) / w, 0, 1), slope = (j) => { const p = Q[Math.max(0, j - 1)], q = Q[Math.min(Q.length - 1, j + 1)]; return (q[1] - p[1]) / (q[0] - p[0]); }, u = t * t, v = u * t; return (2 * v - 3 * u + 1) * a[1] + (v - 2 * u + t) * w * slope(i) + (3 * u - 2 * v) * b[1] + (v - u) * w * slope(i + 1); };
/** what lies between two lines a(z) and b(z), from z0 to z1. nib(k): where its front end is cut, k = 0 at a and 1 at b */
const ribbon = (c, a, b, z0, z1, col, { nib = null, n = 48 } = {}) => { const from = (k) => (nib ? nib(k) : z0), p = []; for (let i = 0; i <= n; i++) { const z = mix(from(0), z1, i / n); p.push([z, a(z)]); } for (let i = n; i >= 0; i--) { const z = mix(from(1), z1, i / n); p.push([z, b(z)]); } if (nib) for (let i = 7; i > 0; i--) { const z = nib(i / 8); p.push([z, mix(a(z), b(z), i / 8)]); } poly(c, p, col); };
// the lines of the cars that have some of their own. hook = the slot behind the front wheel [y, z], low = the upper edge of the scoop in the door [z, y], high = the shoulder, part = where the two halves meet [z, x], hump = the crests over the engine
const LINES = {
  skadi: { hook: [[0.21, -0.68], [0.23, -0.725], [0.27, -0.765], [0.342, -0.81], [0.424, -0.855], [0.503, -0.89], [0.55, -0.906], [0.6, -0.88]], low: [[-0.95, 0.222], [-0.7, 0.236], [-0.52, 0.3], [-0.36, 0.361], [-0.144, 0.414], [0.193, 0.488], [0.503, 0.538], [0.772, 0.567], [1.06, 0.6], [1.35, 0.7], [1.7, 0.69]], high: [[-0.95, 0.625], [-0.4, 0.66], [0.2, 0.7], [0.7, 0.715], [1.3, 0.78], [1.7, 0.74]], ends: [1.5, 0.66, 0.2], name: [0.62, 0.708, 0.96, 0.084], chin: [0.1, 0.33, 0.5],
    part: [[-2.2, -0.36], [-1.95, -0.3], [-1.7, -0.2], [-1.45, 0.02], [-1.2, 0.26], [-0.8, 0.36], [-0.3, 0.3], [0.2, 0.12], [0.5, 0.02], [0.8, 0], [2.3, 0]], lamp: [[-1.72, 0.44], [-1.45, 0.53], [-1.2, 0.66], [-0.95, 0.79]], hump: [[0.3, 0.33], [0.7, 0.34], [1.0, 0.365], [1.4, 0.42], [1.9, 0.47]], humps: [0.42, 1.78] },
};
const linesOf = (M) => LINES[M.kind] || (M.bike ? { hook: [[0, M.zf + 0.16], [0.4, M.zf + 0.2], [1, M.zf + 0.42]], low: [[M.zf, M.low(0) + 0.06], [0, M.low(0) + 0.14], [M.zr, M.ys(0) - 0.12]], high: [[M.zf, M.ys(0) - 0.16], [0, M.ys(0) - 0.08], [M.zr, M.ys(0) + 0.02]], ends: [M.zr + 0.1, M.zr - 0.15, 0.1], part: [[-1.5, -0.03], [0, 0.02], [1.5, 0]] } : (() => {
  const h = M.zf + M.af + 0.07, f = M.low(h), r = M.zr - M.ar, y = (z, d) => M.ys(z) - (ROOM[M.kind]?.bend || 0.04) - d; return { hook: [[f, h + 0.16], [mix(f, y(h, 0), 0.5), h + 0.03], [y(h, 0), h]], low: [[h - 0.1, f + 0.09], [h + 0.35, f + 0.12], [mix(h, r, 0.6), f + 0.22], [r, f + 0.36], [M.zr, M.rr + M.ar + 0.05], [M.zr + M.ar, M.rr + M.ar]], high: [[h - 0.1, y(h, 0.05)], [mix(h, r, 0.5), y(0, 0.06)], [r, y(r, 0.05)], [M.zr + M.ar, y(M.zr, 0.03)]], ends: [M.zr + 0.06, r + 0.1, r - 0.35],
    part: [[M.Z0, -0.36], [mix(M.Z0, M.screen[0], 0.5), -0.16], [M.screen[0], 0.2], [M.screen[1], 0.34], [M.roofPanel?.[1] ?? 0.6, 0.06], [M.Z1, 0]] }; })());
ART.kamaitachi = { shine: 0.07, draw(P, M) {
  const R = roomOf(M), Q = linesOf(M), HOT = accent(M, '#e00f46', 0.92, 0.46), INK = '#13111b', ICE = '#f4f3ee', hook = course(Q.hook), low = course(Q.low), high = course(Q.high), part = course(Q.part), [e1, e2, e3] = Q.ends, gap = M.bike ? 0.006 : 0.018;
  const G = { left: [HOT, INK], right: [INK, HOT] }, v = (k) => (z) => mix(low(z) + gap, high(z), k); // k = how high between the scoop and the shoulder
  // a blade: k0..k1 at the hook, a needle at its far end; it leans on its lower edge, so that all three run together
  const blade = (c, k0, k1, end, col) => { const at = v(k0), top = v(k1), z0 = Q.hook[0][1], thin = (z) => clamp((end - z) / (end - z0 + 0.25), 0, 1) ** 0.8, up = (z) => at(z) + (top(z) - at(z)) * thin(z); ribbon(c, at, up, z0, end, col, { nib: (k) => { let y = mix(at(z0), top(z0), k); for (let i = 0; i < 4; i++) { const z = hook(y); y = mix(at(z), top(z), k); } return hook(y) + (M.bike ? 0.01 : 0.032); }, n: 60 }); };
  P.side((c, s) => { const [g, k] = G[s]; box(c, -3, -1, 3, 2, g); if (Q.name || M.bike) { blade(c, 0, 0.46, e1, k); blade(c, 0.53, 0.63, e2, ICE); blade(c, 0.7, 1, e3, k); } else { blade(c, 0, 0.82, e1, k); blade(c, 0.89, 1, e2, ICE); } /* on other cars the name takes the door: one broad blade for it to stand on */ });
  P.top((c) => {
    box(c, -3, -1.3, 3, 1.3, INK); ribbon(c, () => -1.3, part, -3, 3, HOT, { n: 160 });
    // the pale sickle on the line where they meet: a needle at the nose, broad at the foot of the glass, a hair between the humps
    const wide = course(M.bike ? [[-1.5, 0.004], [0, 0.03], [1.5, 0.004]] : [[M.Z0, 0.006], [mix(M.Z0, M.screen[0], 0.55), 0.052], [M.screen[0], 0.105], [M.screen[1], 0.07], [0.9, 0.012], [M.Z1, 0.008]]); ribbon(c, (z) => part(z) - wide(z) * 0.25, (z) => part(z) + wide(z) * 0.75, -3, 3, ICE, { n: 160 }); if (!M.bike) ribbon(c, (z) => part(z) + wide(z) * 0.75 + 0.03, (z) => part(z) + wide(z) * 0.98 + 0.036, M.Z0, 0.3, HOT, { n: 90 });
    const slip = (Z, W, z0, z1) => { const f = course(Z), t = (z) => W * Math.sin(Math.PI * clamp((z - z0) / (z1 - z0), 0, 1) ** 0.6); for (const [g, col] of [[-1, INK], [1, HOT]]) ribbon(c, (z) => g * (f(z) - t(z) * 0.5), (z) => g * (f(z) + t(z) * 0.5), z0, z1, col); }; // one on each side, each in the colour of the other
    if (Q.lamp) slip(Q.lamp, 0.1, Q.lamp[0][0], Q.lamp[Q.lamp.length - 1][0]); if (Q.hump) slip(Q.hump, 0.15, ...Q.humps);
  });
  const x0 = part(M.Z0); P.front((c) => { box(c, -1.3, -1, 1.3, 1.4, HOT); poly(c, [[x0, 1.4], [x0, M.ys(M.Z0)], [x0 + 0.13, M.low(M.Z0)], [x0 + 0.13, -1], [1.3, -1], [1.3, 1.4]], INK); if (!M.bike) poly(c, [[x0 - 0.004, M.ys(M.Z0) + 0.05], [x0 + 0.004, M.ys(M.Z0) + 0.05], [x0 + 0.145, M.low(M.Z0) - 0.05], [x0 + 0.085, M.low(M.Z0) - 0.05]], ICE); });
  P.back((c) => { box(c, -1.3, -1, 0, 1.4, HOT); box(c, 0, -1, 1.3, 1.4, INK); });
  const N = Q.name || R.name; P.side((c) => P.logo(c, 'kamaitachi', N[0], N[1], N[3] * (Q.name ? 1 : 0.8), ICE, { max: N[2] }));
  P.top((c) => { hump(P, c, R, '33', ICE); if (M.bike) return; if (R.hood && M.kind !== 'ryusei' /* its bonnet is bare carbon */) P.say(c, 'race', '33', R.hood[0] + 0.05, Q.name ? 0.36 : 0.42, 0.25, ICE, { turn: FORE }); if (R.roof) P.logo(c, 'kama', R.roof[0], 0, R.roof[1], ICE, { turn: AFT }); });
  banner(P, M, INK, 'kamaitachi', ICE);
  P.front((c) => { if (R.face) P.say(c, 'race', '33', 0, R.face[0], R.face[1], ICE); if (R.chin) { const [x, y, w] = Q.chin || [0.2, R.chin[0], R.chin[1] * 0.6]; P.logo(c, 'kamaitachi', x, y, R.chin[2] * 0.8, ICE, { max: w }); } });
  P.back((c) => rear(P, c, R, 'kamaitachi', 'kama', ICE));
} };

/** draws one on a sheet. k = how large, 1 = 2048 wide */
export function drawWrap(c, id, M, k = 1) { const A = ART[id]; if (!A) return null; const P = new Brush(c, M, k); A.draw(P, M); return A; }
