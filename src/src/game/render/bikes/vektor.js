// VEKTOR: a neon bike of black glass. Two wheels without hubs, a ring of light round each hole, and one long body between them that the rider lies in.
// All of it is drawn from measured points (millimetres; tools/review/FIGURES.md): 1.80 m between the axles, 2.59 m long, 0.59 m wide, tyres 0.76 m high.
// In the tables below z counts forwards, as you read a side view; the game's forward is minus, and mm() turns it round.
import { REST } from '../afoot.js';
import { suitOf } from './vektor-suit.js'; import { suitHere, suitDue, buildSuit, nameOf, look } from '../suit/read.js';

const AF = [902, 378], AR = [-900, 358], RF = 0.378, RR = 0.358, RING = [264, 315];
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), mix = (a, b, t) => a + (b - a) * t;
/** a smooth line from b to c, a and d are its neighbours */
const cr = (a, b, c, d, t) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3);
const mm = ([x, y, z]) => [x / 1000, y / 1000, -z / 1000];
/** a line of numbers through knots, smooth, and it never swings past a knot: at([[z, value, ...], ...])(z) => values. The skin takes its shine from the slope, so a corner in here would be a crack in the reflection */
const at = (T) => { const n = T.length - 1, C = T[0].length - 1, h = (i) => T[i + 1][0] - T[i][0], s = (i, k) => (T[i + 1][k] - T[i][k]) / h(i), D = T.map((_, i) => Array.from({ length: C }, (_, c) => { const k = c + 1; if (i === 0) return s(0, k); if (i === n) return s(n - 1, k); const a = s(i - 1, k), b = s(i, k); return a * b <= 0 ? 0 : (3 * (h(i - 1) + h(i))) / ((2 * h(i) + h(i - 1)) / a + (h(i) + 2 * h(i - 1)) / b); }));
  return (z) => { let i = 0; while (i < n - 1 && z > T[i + 1][0]) i++; const w = h(i), t = Math.min(1, Math.max(0, (z - T[i][0]) / w)), u = 1 - t; return D[i].map((d, c) => T[i][c + 1] * u * u * (1 + 2 * t) + d * w * t * u * u + T[i + 1][c + 1] * t * t * (3 - 2 * t) - D[i + 1][c] * w * t * t * u); }; };

// ---- the outline, front section: where its skin ends on each ray from the axle [z, y, half width there]. From the foot of the cowl up over the nose, back along the hood, down the gap and along the bottom
// It is one taut line: round the wheel it runs beside the tyre all the way, and from the top it leaves the circle straight back into the hood
const round_ = ([oz, oy], a, b, from, to, n) => Array.from({ length: n + 1 }, (_, i) => { const t = ((from + ((to - from) * i) / n) * Math.PI) / 180; return [oz + a * Math.cos(t), oy + b * Math.sin(t)]; });
const NOSE = [...round_(AF, 386, 398, -48, 82, 12).map((p, i) => [...p, [60, 66, 80, 93, 97, 97, 97, 97, 97, 97, 98, 99, 101][i]]), [860, 786, 106], [790, 796, 111], [700, 806, 117], [600, 808, 118], [500, 770, 115], [412, 731, 112], [440, 640, 165], [468, 550, 212], [488, 450, 243], [500, 350, 257], [508, 250, 261], [512, 160, 258], [514, 80, 250], [610, 76, 250], [720, 74, 256], [778, 74, 262]];
// ---- the hood between its two ridges, which are the upper edge of the side [z, half width, y of the ridge, y of the middle]
const HOOD = [-4, -7, 2, 11, 14, 13, 5].map((d, i) => { const [z, y, x] = NOSE[18 - i]; return [z, x, y, y + d]; });
// ---- the rear cowl the same way round: from its foot behind the tyre, up over it, down in front where the body takes over
const TAILC = [...round_([-900, 358], -402, 410, -44, 72, 12), [-958, 764]].map((p) => [...p, 0]).concat([[-870, 768, 60], [-780, 752, 120], [-700, 705, 160], [-640, 640, 180], [-594, 560, 200], [-562, 470, 220], [-548, 370, 240], [-556, 270, 250], [-580, 180, 252], [-615, 92, 250], [-700, 84, 250], [-770, 80, 256]]);
/**
 * HOW HE LIES IN IT. The joints as saddle.js wants them (metres, forward is minus, the road is y = 0): [y, z] on the middle line, [x, y, z] on his right side. What is not here (shoulder, elbow, knee) saddle.js works out.
 * Hips low in the hollow behind the spine, belly and chest along the pad, thighs straight down beside it, shins back under the edge of the cowl, soles flat against two rests in front of the rear wheel,
 * arms forward and down to two upright grips in the yoke of the front wheel. axis = which way such a grip runs, from the top down
 */
export const POSE = { hip: [0.7, 0.26], neck: [0.835, -0.27], head: { y: 0.89, z: -0.41, pitch: -0.05 }, hand: [0.366, 0.64, -0.7], axis: [0.04, -0.995, 0.09], knee: [0.19, 0.345, 0.02], ankle: [0.205, 0.365, 0.43], toe: [0.219, 0.12, 0.42] };
/** half the width of the machine between his knees */
const TANK = 0.13;
/** a point of his boot, told as he stands (afoot.js, REST), to where it is on its rest: the turn of saddle.js */
const FOOT_ = (() => { const J = POSE, a = Math.atan2(J.ankle[1] - J.toe[1], J.ankle[2] - J.toe[2]), b = Math.atan2(REST.ankle[1] - REST.toe[1], REST.ankle[2] - REST.toe[2]), t = b - a, c = Math.cos(t), n = Math.sin(t), e = Math.cos(-0.1), f = Math.sin(-0.1); return ([x, y, z]) => { const X = x - REST.ankle[0], Y = y - REST.ankle[1], Z = z - REST.ankle[2], v = Y * c - Z * n, w = Y * n + Z * c; return [J.ankle[0] + X * e + w * f, J.ankle[1] + v, J.ankle[2] - X * f + w * e]; }; })();
/** his leg in the side view, for the hollow it lies in: [z, y, x of its middle, half as thick as seen from the side, half as wide], millimetres, z forwards */
const LEG = [[-260, 700, 92, 92, 86], [-215, 625, 110, 92, 84], [-120, 490, 145, 82, 72], [-20, 345, 190, 70, 60], [-60, 347, 191, 68, 62], [-130, 350, 194, 66, 62], [-240, 356, 198, 62, 58], [-330, 361, 202, 60, 56], [-430, 365, 205, 60, 52]], BOOT = [[0.106, 0.07, 0.062, 60, 66], [0.106, 0.075, 0.03, 66, 60], [0.107, 0.05, -0.03, 66, 55], [0.116, 0.032, -0.12, 58, 58], [0.12, 0.028, -0.2, 50, 56]].map(([x, y, z, a, b]) => { const p = FOOT_([x, y, z]); return [-p[2] * 1000, p[1] * 1000, p[0] * 1000, a, b]; });
/** and where his thigh is when he sits up and waits */
const WAIT = [[-150, 590, 124, 50, 88], [-88, 655, 142, 58, 88], [-40, 570, 176, 58, 88]];
/** how far out the machine may stand at a place in the side view, so that his leg lies in it: a trough as wide as the leg with a finger's breadth of air, and a rounded lip where it ends */
function trough(z, y) {
  let x = 999; for (const C of [LEG, BOOT, WAIT]) for (let i = 0; i < C.length - 1; i++) { const a = C[i], b = C[i + 1], dz = b[0] - a[0], dy = b[1] - a[1], t = clamp(((z - a[0]) * dz + (y - a[1]) * dy) / (dz * dz + dy * dy), 0, 1), R = mix(a[3], b[3], t) + 7, W = mix(a[4], b[4], t) + 7, d = Math.hypot(z - a[0] - dz * t, y - a[1] - dy * t) / R, m = mix(a[2], b[2], t); if (d < 1.45) x = Math.min(x, d < 0.86 ? m - W * Math.sqrt(1 - d * d) : m - W * 0.51 + (W * 0.51 + 95) * ((d - 0.86) / 0.59) ** 1.6); }
  return x;
}
/** the top of the pad on the middle line [z, y]: it is his own underside as he lies there (test/vektor.test.mjs holds the two together) */
const SPINE = [[-425, 762], [-414, 752], [-405, 722], [-394, 684], [-375, 640], [-350, 614], [-330, 608], [-315, 603], [-300, 597], [-285, 597], [-270, 598], [-240, 607], [-210, 621], [-180, 637], [-150, 650], [-135, 656], [-105, 659], [-75, 667], [-45, 669], [0, 665], [30, 666], [75, 669], [105, 674], [135, 680], [165, 692], [195, 709], [225, 728], [245, 741], [300, 742], [340, 740], [388, 728]];
// ---- the long body: the upper edge of its flank [z, half width, y]: down the side of the pad, round the hollow for the leg, up the back of the seat, along the tail
const EDGE = at([[-720, 90, 772], [-620, 97, 767], [-560, 98, 764], [-470, 101, 760], [-425, 103, 754], [-405, 110, 715], [-388, 130, 640], [-365, 155, 540], [-335, 178, 440], [-305, 192, 350], [-270, 200, 300], [-200, 203, 283], [-100, 201, 279], [-30, 197, 284], [12, 186, 312], [40, 172, 375], [62, 160, 470], [84, 151, 560], [120, 145, 603], [200, 141, 632], [300, 136, 667], [388, 128, 698]]);
/** the same edge as if there were no hollow for the leg: the flank bulges after this one, and the hollow is only cut out of it */
const FULL = at([[-720, 90, 772], [-470, 101, 760], [-425, 103, 754], [-300, 112, 720], [-200, 118, 690], [-100, 126, 645], [-45, 134, 615], [20, 145, 588], [100, 146, 598], [200, 141, 632], [300, 136, 667], [388, 128, 698]]);
const WIDE = at([[-720, 284], [-620, 285], [-560, 281], [-500, 268], [-400, 245], [-300, 226], [-200, 216], [-100, 212], [0, 215], [100, 221], [200, 230], [300, 242], [400, 255], [510, 264]]);
const FOOT = at([[-720, 96], [-620, 93], [-580, 93], [-560, 97], [-530, 101], [-500, 105], [-400, 113], [-300, 124], [-200, 129], [-100, 126], [0, 117], [100, 106], [200, 93], [300, 80], [350, 72], [400, 63], [440, 55], [475, 50], [505, 60]]);
/** the flank at a height: z along its upper edge, y as it is. Its front end leans with the gap */
const lean = (z) => Math.max(0, Math.min(1, (z - 120) / 268)), under = (z) => FOOT(z + lean(z) ** 2 * 112)[0];
function skin(z, y) {
  const [ex, ey] = EDGE(z), y1 = under(z), zz = z + lean(z) ** 2 * 116 * (1 - Math.max(0, (y - y1) / (ey - y1)) ** 1.35), w = WIDE(zz)[0], ym = 262, [fx, fy] = FULL(z), up = (Y) => Math.max(0, (Y - ym) / (fy - ym)), dn = Math.max(0, (ym - y) / (ym - y1)), X = (Y) => w - (w - fx) * up(Y) ** 1.55;
  return [Math.min(y > ym ? X(y) + (ex - X(ey)) * Math.min(1, (y - ym) / (ey - ym)) ** 5 : w - 40 * dn ** 2.6 - 4 * dn, trough(zz, y)), y, zz];
}
/** the tail: from behind his seat one line runs back and down and lies against the circle of the rear cowl, where it goes under. [z, its height on the middle line, half its width, height of its edges]; as far as the flank goes its edges are the flank's */
const TOP = at([[-970, 752], [-930, 762.5], [-880, 769.5], [-800, 776], [-700, 783.5], [-600, 790], [-550, 793], [-510, 793.5], [-480, 790], [-455, 782], [-438, 771], [-429, 761], [-425, 754]]), REAR = at([[-970, 128, 738], [-880, 108, 760], [-800, 95, 769], [-720, 90, 772]]);
const deck = (z, s) => { const c = TOP(z)[0], [w, y] = z < -720 ? REAR(z) : EDGE(z); return [w * s, c - (c - y) * Math.abs(s) ** 2.2, z]; };
/** b 0 = its upper edge .. 1 = the edge underneath */
const flank = (z, b) => { const ey = EDGE(z)[1]; return skin(z, ey + (under(z) - ey) * b); };
/** behind, it ends on a circle under the ring of light, so that nothing of it stands in the open wheel */
const cut = (z, b) => { if (z >= -520) return flank(z, b); const y = flank(z, b)[1], e = Math.max(-700, AR[0] + Math.sqrt(Math.max(0, 296 ** 2 - (y - AR[1]) ** 2))); return flank(-520 + ((z + 520) / -180) * (e + 520), b); };
/** what lies on the flank (lights, seams, the pod) is given by z and y as measured */
function on(z, y, lift = 0) { let s = z; for (let i = 0; i < 9; i++) s = Math.min(388, s + (z - skin(s, y)[2]) * 0.8); return [skin(s, y)[0] + lift, y, z]; }

/** one ray of a cowl: from the lip of the ring out to the outline */
const ray = ([oz, oy], [z, y, x], open) => { const dz = z - oz, dy = y - oy, R = Math.hypot(dz, dy), c = dz / R, s = dy / R, P = (px, r) => [px, Math.max(74, oy + s * r), oz + c * r], r3 = Math.min(R - 20, 402);
  if (open === 2) { const st = (t) => 319 + (R - 319) * t; return [P(288, 318), P(294, mix(318, R, 0.12)), P(mix(294, x, 0.2), st(0.38)), P(mix(294, x, 0.48), st(0.64)), P(mix(294, x, 0.78), st(0.85)), P(x, R)]; }
  const k = clamp((R - 398) / 90, 0, 1), e = k * k * (3 - 2 * k), r4 = mix(R - 3, r3 + (R - r3) * 0.62, e), x4 = mix(178, mix(248, x, 0.55), e); return [P(287, 318), P(295, 336), P(287, mix(336, r3, 0.55)), P(250, r3), P(x4, r4), P(Math.min(x, x4 - 6), R)]; };
/** the machine as a drawing of light (render/entrance.js): its outline, its ridges, some ribs across it, and the two rings. [{ p: points in metres, w: how strong }] */
export function wire() {
  const out = [], line = (P, w = 0.55, both = true) => { const p = P.map(mm); out.push({ p, w }); if (both) out.push({ p: p.map(([x, y, z]) => [-x, y, z]), w }); }, seq = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => a + ((b - a) * i) / n), round = ([z, y], r, x, w, n) => line(seq(0, Math.PI * 2, n).map((a) => [x, y + Math.cos(a) * r, z + Math.sin(a) * r]), w);
  for (const A of [AF, AR]) { round(A, 290, 268, 1.5, 44); round(A, 245, 200, 0.4, 30); }
  line(NOSE.map(([z, y, x]) => [x + 4, y, z]), 0.95); line(TAILC.map(([z, y, x]) => [x + 4, y, z]), 0.95); line(HOOD.map(([z, , , y]) => [0, y + 4, z]), 0.8, false); line(seq(-425, -930, 12).map((z) => [0, TOP(z)[0] + 4, z]), 0.8, false);
  line(seq(-700, 388, 26).map((z) => { const [x, y] = cut(z, 0); return [x + 4, y + 2, z]; }), 0.95); line(seq(-700, 388, 18).map((z) => { const p = cut(z, 1); return [p[0] + 3, p[1], p[2]]; }), 0.9); line(seq(-680, 380, 16).map((z) => { const p = cut(z, 0.5); return [p[0] + 4, p[1], p[2]]; }), 0.5);
  for (const z of [-640, -500, -400, -300, -200, -100, 0, 100, 200, 300, 380]) line(seq(0, 1, 5).map((b) => { const p = cut(z, b); return [p[0] + 4, p[1], p[2]]; }), 0.42);
  const rib = (T, O, i, open) => { const r = ray(O, T[i], open); line(r.slice(1).map(([x, y, z]) => [x + 4, y, z]), 0.42); }; for (let i = 1; i < NOSE.length - 1; i += 2) rib(NOSE, AF, i, i > 18 ? 2 : 1); for (let i = 1; i < TAILC.length - 1; i += 2) rib(TAILC, AR, i, 1);
  for (const [z, x, , y] of HOOD) line([[-x, y - 4, z], [0, y + 3, z], [x, y - 4, z]], 0.4, false); return out;
}
function build(q, K) {
  const { Mesh, hi, lin, TAU, mix, clamp, tube, body, pair, plate, whole, PAINT, STRIPE, TRIM, RUBBER, METAL, HEAD, TAIL, DRL, LENS, LINE, RIM, CALIPER } = K, m = new Mesh(), glass = new Mesh();
  /** a smooth skin through rows of points; na, nb = how many steps between two of them */
  const loft = (rows, slot, na, nb, M = m, lift = 0) => { const R = rows.length - 1, C = rows[0].length - 1, P = (i, j) => { const r = rows[clamp(i, 0, R)], a = r[clamp(j, 0, C)]; return a; }, ends = (p, a, b) => (p ? p : a.map((v, k) => 2 * v - b[k]));
    const row = (i, v) => { const j = Math.min(C - 1, Math.max(0, Math.floor(v))), t = v - j, b = P(i, j), c = P(i, j + 1), a = ends(j > 0 && P(i, j - 1), b, c), d = ends(j < C - 1 && P(i, j + 2), c, b); return b.map((_, k) => cr(a[k], b[k], c[k], d[k], t)); };
    return M.surf((u, v) => { const i = Math.min(R - 1, Math.max(0, Math.floor(u))), t = u - i, b = row(i, v), c = row(i + 1, v), a = i > 0 ? row(i - 1, v) : b.map((x, k) => 2 * x - c[k]), d = i < R - 1 ? row(i + 2, v) : c.map((x, k) => 2 * x - b[k]); return mm(b.map((_, k) => cr(a[k], b[k], c[k], d[k], t))); }, lin(0, R, R * na + 1), lin(0, C, C * nb + 1), slot, lift); };
  const A = hi ? 3 : 1, B = hi ? 3 : 1;
  pair(m, () => {
    // ---- the two cowls and what belongs to them: side, crown, a fold where the front one ends at the gap
    const F = NOSE.map((p, i) => ray(AF, p, i > 18 ? 2 : 1)), T = TAILC.map((p) => ray(AR, p, 1)); // the skin of the side runs on into the hood
    loft(F.map((r) => r.slice(0, 4)), PAINT, A, hi ? 2 : 1); loft(F.map((r) => r.slice(3)), PAINT, A, B); loft(T.map((r) => r.slice(0, 4)), PAINT, A, hi ? 2 : 1); loft(T.map((r) => r.slice(3)), PAINT, A, B);
    loft(F.slice(18, 26).map((r) => { const e = r[5]; return [e, [e[0] - 26, e[1], e[2] + 14]]; }), TRIM, A, 1); loft(F.slice(0, 13).map((r) => { const e = r[5]; return [e, [e[0] + 1, AF[1] + (e[1] - AF[1]) * 0.955, AF[0] + (e[2] - AF[0]) * 0.955]]; }), TRIM, A, 1);
    // ---- the flank, its lower edge and the floor
    // cut finely where his leg lies in it, and coarsely where it is one long sweep. The rows follow the lips of the trough, or its edge would be a saw
    const zs = hi ? [-700, -660, -620, -585, -560, ...lin(-545, -395, 14), ...lin(-375, 60, 21), ...lin(100, 388, 11)] : [-700, -600, -545, ...lin(-515, -410, 4), ...lin(-360, 60, 7), ...lin(160, 388, 4)], K_ = hi ? [2, 2, 3, 3, 2, 3] : [1, 1, 1, 1, 1, 1], rows = K_.flatMap((k, i) => lin(i, i + 1, k + 1).slice(0, -1)).concat(6);
    const lips = (z, w) => { const e = EDGE(z)[1], u = under(z), c = 345 + 20 * clamp((z + 20) / -410, 0, 1), L = [e, c + 88, c + 58, c, c - 58, c - 84, u]; for (let i = 1; i < 6; i++) L[i] = clamp(L[i], u + (6 - i) * 4, e - i * 3); const i = clamp(Math.floor(w), 0, 5); return (mix(L[i], L[i + 1], w - i) - e) / (u - e); };
    m.surf((z, w) => mm(cut(z, lips(z, w))), zs, rows, PAINT); m.surf((z, t) => { const p = cut(z, 1); return mm([p[0] * (1 - t), p[1] + 6 * t, p[2]]); }, zs, [0, 1], TRIM); m.surf((b, t) => { const p = flank(388, b); return mm([p[0] - 30 * t, p[1], p[2]]); }, lin(0, 1, hi ? 14 : 5), [0, 1], TRIM);
  });
  // ---- the hood between the two ridges: a dome in the middle that is highest where the screen would be, open at the front over the tyre
  // Behind each ridge runs a gutter with a light in it: the ridge hides it from whoever looks from the side, where it would be thinner than a dot of the screen
  const deep = (z) => (z < 590 || z > 940 ? 0.05 : 1), dome = (h) => h.map(([z, x, y, c]) => { const k = deep(z), e = x - 14 * k, g = y - 6 * k, f = mix(g, c, 0.8); return [[-e, g, z], [-e * 0.55, f, z], [0, c, z], [e * 0.55, f, z], [e, g, z]]; }); loft(dome(HOOD), PAINT, A, B);
  for (const s_ of [-1, 1]) { const run = (h, p, q, slot) => loft(h.map(([z, x, y], i, all, k = deep(z)) => (s_ > 0 ? [p, q] : [q, p]).map(([d, v]) => [s_ * (x - d * k), y - v * k, z])), slot, A, 1); run(HOOD, [5, 6], [0, 0], PAINT); for (const [a, b, slot] of [[0, 3, PAINT], [2, 6, LINE], [5, 7, PAINT]]) run(HOOD.slice(a, b), [14, 6], [5, 6], slot); }
  loft(HOOD.slice(2).map(([z, x, y, c]) => { const e = (x - 14) * 0.5, f = mix(y - 6, c, 0.84) + 2; return [[-e, f, z], [0, c + 2.5, z], [e, f, z]]; }), LENS, A, B); // a pane let into it
  // ---- the tail (TOP), and where the flank has ended, its sides
  { const zs = hi ? [-425, -427, -430, -434, -440, -448, -458, -470, ...lin(-485, -700, 9), ...lin(-725, -970, 11)] : [-425, -429, -438, -458, -520, -610, -700, -790, -880, -970], ss = hi ? lin(-1, 1, 17) : lin(-1, 1, 7); m.surf((z, u) => mm(deck(z, u)), zs, ss, PAINT);
    pair(m, () => m.surf((z, u) => { const [x, y] = deck(z, 1), t = u * u; return mm([x + 20 * u + 75 * t, y - 40 * u - 130 * t, z]); }, hi ? lin(-690, -970, 13) : lin(-690, -970, 5), lin(0, 1, hi ? 8 : 4), PAINT)); }
  // ---- the spine he lies on: a long pad that follows him from the crotch to the collar bones, dished as his belly is round, and leather that falls from it into the hollows for his legs
  { const top = at(SPINE), side = at([[-425, 98], [-400, 92], [-330, 74], [-240, 74], [-160, 82], [-60, 96], [60, 104], [200, 104], [300, 98], [388, 88]]), row = (z, u) => { const [h] = top(z), [w] = side(z), [ex, ey] = EDGE(z), s = Math.abs(u), k = clamp((s - 0.42) / 0.58, 0, 1), q = Math.min(1, s / 0.42), y = s <= 0.42 ? h + 9 * clamp((z + 340) / 80, 0, 1) * q ** 2 - 10 * Math.max(0, q - 0.8) / 0.2 : mix(h - 1, ey, k ** 1.25), x = s <= 0.42 ? w * q : mix(w, ex, Math.min(1, k * 1.7) ** 0.8); return [Math.sign(u) * Math.max(s > 0.42 ? 18 : 0, Math.min(x, trough(z, y))), y, z]; };
    const zs = hi ? [-425, -414, -405, -394, -375, -350, -320, ...lin(-290, 90, 17), ...lin(125, 388, 9)] : [-425, -405, -375, -335, ...lin(-280, 60, 6), ...lin(140, 388, 4)], half = hi ? [0, 0.18, 0.34, 0.42, 0.45, ...lin(0.52, 1, 9)] : [0, 0.34, 0.42, ...lin(0.6, 1, 4)], us = [...half.slice(1).map((v) => -v).reverse(), ...half];
    m.surf((z, u) => mm(row(z, u)), zs, us, RUBBER); for (const e of [-1, 1]) for (const [a, b, s] of [[0, 1, 0], [0.36, 0.64, 0.335]]) m.surf((t, v) => { const p = row(mix(mix(98, 155, v), mix(84, 146, v), t), e * mix(1, 0.56, t)); return mm([p[0] + e * (3 + s * 4), p[1] + 3 + s * 4, p[2]]); }, lin(0, 1, hi ? 7 : 3), e > 0 ? [a, (a + b) / 2, b] : [b, (a + b) / 2, a], LINE + s); /* the light of the flank runs on over the leather to the band on his side */ if (hi) for (const z0 of [-250, -150, -50, 50, 150]) for (const e of [-1, 1]) m.surf((t, u) => { const p = row(z0 + 34 * t + (u - 0.5) * 5, e * 0.36 * t); return mm([p[0], p[1] + 1.6, p[2]]); }, lin(0, 1, 5), e > 0 ? [0, 1] : [1, 0], TRIM); } // its stitching
  const G = { m, glass }; detail(G, K);
  // ---- the wheels: a tyre as wide as the cowl lets it be, and a barrel you look through. Ring, hole and barrel have no hub, no spokes, no axle
  const wheel = (R, w) => { const g = new Mesh(), n = hi ? 52 : 26, h = w / 2;
    const S = (P, slot) => { for (let j = 0; j < P.length - 1; j++) g.surf((e, t) => [mix(P[j][0], P[j + 1][0], e), Math.cos(t) * mix(P[j][1], P[j + 1][1], e), Math.sin(t) * mix(P[j][1], P[j + 1][1], e)], [0, 1], lin(0, TAU, n + 1), slot); };
    g.surf((i, t) => { const s = Math.sin(i), c = Math.cos(i), e = 0.62; return [h * Math.sign(s) * Math.abs(s) ** e, Math.cos(t) * (R - 0.055 + 0.055 * Math.abs(c) ** 0.5 * Math.sign(c)), Math.sin(t) * (R - 0.055 + 0.055 * Math.abs(c) ** 0.5 * Math.sign(c))]; }, lin(-1.9, 1.9, hi ? 13 : 7), lin(0, TAU, n + 1), RUBBER);
    for (const s of [-1, 1]) { S([[s * 0.268, 0.262], [s * 0.262, 0.256], [s * 0.2, 0.25]], RIM); S([[s * 0.2, 0.25], [s * 0.196, 0.243]], TRIM); S([[s * 0.196, 0.243], [s * 0.13, 0.238], [s * 0.126, 0.198], [s * 0.118, 0.19]], METAL); }
    S([[-0.118, 0.19], [0.118, 0.19]], RIM);
    if (hi) for (const s of [-1, 1]) { for (let k = 0; k < 24; k++) { const a = (k / 24) * TAU; g.surf((r, t) => [s * (0.1285), Math.cos(t) * r, Math.sin(t) * r], [0.206, 0.23], lin(a, a + 0.1, 3), TRIM); } for (let k = 0; k < 3; k++) { const a = (k / 3) * TAU; g.surf((x, t) => [s * x, Math.cos(t) * 0.2482, Math.sin(t) * 0.2482], [0.222, 0.238], lin(a, a + 0.42, 7), LINE); g.surf((x, t) => [s * x, Math.cos(t) * 0.2485, Math.sin(t) * 0.2485], [0.206, 0.252], lin(a + 0.6, a + 1.5, 12), TRIM); } }
    else for (const s of [-1, 1]) for (let k = 0; k < 3; k++) { const a = (k / 3) * TAU; g.surf((x, t) => [s * x, Math.cos(t) * 0.248, Math.sin(t) * 0.248], [0.222, 0.238], lin(a, a + 0.42, 4), LINE); }
    if (hi && R === RF) for (const s of [-1, 1]) for (const [x, d] of [[0.03, 0.007], [0.066, 0.007]]) { const at = (u) => R + 0.0012 - 0.055 * (1 - Math.sqrt(Math.sqrt(Math.max(0, 1 - (u / h) ** (2 / 0.62))))); g.surf((u, t) => [s * u, Math.cos(t) * at(u), Math.sin(t) * at(u)], s > 0 ? [x, x + d] : [x + d, x], lin(0, TAU, n + 1), TRIM); } // the tread: grooves that run round
    return g; };
  const man = { joints: POSE }; // the man himself: vektor-suit.js, put into the saddle by saddle.js
  let bare = 0; const all = whole({ m, bars: (b) => { bars(b, K); bare = b.i.length; mirrors(b, K); }, glass, man, L: 2.59, W: 0.59, turn: 0.1, broad: [0.289, 0.046], heel: 0.045, wheels: [{ geo: wheel(RF, 0.226), z: -0.902, R: RF, w: 0.226 }, { geo: wheel(RR, 0.245), z: 0.9, R: RR, w: 0.245 }],
    lamps: { halo: 0.35, head: [[0, 0.735, -0.985]], tail: [[0, 0.745, 1.075]], pipe: [[0, 0.44, 1.3]], band: [0.154, 0.13, 0.62, 1.28] }, view: { back: 0.35, up: -0.05, hood: [0.66, 1.06], show: 4.9, aim: 0.56, box: [1.2, 0.46] }, trail: 'ribbon' }); all.body.userData.bare = bare; return all;
}

const polar = (T, [oz, oy]) => { const L = T.map(([z, y]) => [Math.atan2(y - oy, z - oz), Math.hypot(z - oz, y - oy)]); return L; };
const crown = (T, O) => { const L = polar(T, O).map(([a, r]) => [O === AR && a < -1.2 && a > -1.6 ? a : a, r]); return (a, x, lift = 3) => { let i = 0; while (i < L.length - 2 && (L[i + 1][0] - L[i][0]) * (a - L[i + 1][0]) > 0) i++; const t = Math.min(1, Math.max(0, (a - L[i][0]) / (L[i + 1][0] - L[i][0] || 1))), r = L[i][1] + (L[i + 1][1] - L[i][1]) * t - 3 * Math.min(1, x / 170) + lift; return [x, O[1] + Math.sin(a) * r, O[0] + Math.cos(a) * r]; }; };
const front = crown(NOSE.slice(0, 13), AF), RT = TAILC.slice(0, 13).map(([z, y]) => [-1800 - z, y]), back0 = crown(RT, AR), back = (a, x, lift) => { const [X, Y, Z] = back0(a, x, lift); return [X, Y, -1800 - Z]; }; // the rear one is read turned round, so that both start at the foot and go up

/** everything that lies on the skin: rings and lines of light, seams, the drive under glass, lamps, pegs, the neck, the underside */
/** the drive in the flank, ahead of his knee: where its middle is and half its length */
const POD = [204, 118];
function detail({ m, glass }, { hi, lin, TAU, mix, clamp, tube, pair, plate, PAINT, TRIM, RUBBER, METAL, HEAD, TAIL, DRL, LENS, LINE, RIM }) {
  const strip = (f, n, slot, M = m) => M.surf((t, u) => mm(f(t, u)), lin(0, 1, hi ? n : Math.ceil(n / 3) + 1), [0, 1], slot), path = (P) => { const L = [0]; for (let i = 1; i < P.length; i++) L.push(L[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1])); return (t) => { const d = clamp(t, 0, 1) * L[L.length - 1]; let i = 0; while (i < P.length - 2 && d > L[i + 1]) i++; const k = (d - L[i]) / (L[i + 1] - L[i]); return [mix(P[i][0], P[i + 1][0], k), mix(P[i][1], P[i + 1][1], k)]; }; };
  /** a point of a smooth line through points, the t-th part of them on */
  const fine = (P, t) => { const n = P.length - 1, i = Math.min(n - 1, Math.floor(t * n)), k = t * n - i, g = (j) => (j < 0 ? P[0].map((v, e) => 2 * v - P[1][e]) : j > n ? P[n].map((v, e) => 2 * v - P[n - 1][e]) : P[j]); return P[0].map((_, e) => cr(g(i - 1)[e], g(i)[e], g(i + 1)[e], g(i + 2)[e], k)); };
  /** a point on the side of a cowl: angle from ahead, how far from the axle. It lies on the skin and stops short of the outline */
  const side = (O, a, q, lift = 1.5) => { const T = O === AF ? NOSE.slice(0, 19) : TAILC, g = (i) => { let d = Math.atan2(T[i][1] - O[1], T[i][0] - O[0]) - a; d -= TAU * Math.round(d / TAU); return d; }; let i = 0; while (i < T.length - 2 && !(g(i) * g(i + 1) <= 0 && Math.abs(g(i) - g(i + 1)) < 1)) i++; const t = clamp(g(i) / (g(i) - g(i + 1) || 1), 0, 1), E = T[i].map((v, k) => mix(v, T[i + 1][k], t)), R = ray(O, E, 1), rr = R.map((p) => Math.hypot(p[1] - O[1], p[2] - O[0])); const w = Math.min(q, rr[5] - 14); let j = 0; while (j < 4 && w > rr[j + 1]) j++; const lo = j < 3 ? 0 : 3, hi1 = j < 3 ? 3 : 5, far = (p, q) => p.map((v, n) => 2 * v - q[n]), P0 = j > lo ? [...R[j - 1], rr[j - 1]] : far([...R[j], rr[j]], [...R[j + 1], rr[j + 1]]), P3 = j + 1 < hi1 ? [...R[j + 2], rr[j + 2]] : far([...R[j + 1], rr[j + 1]], [...R[j], rr[j]]), S = (n, k) => cr(P0[n], n > 2 ? rr[j] : R[j][n], n > 2 ? rr[j + 1] : R[j + 1][n], P3[n], k); let k0 = 0, k1 = 1; for (let n = 0; n < 14; n++) { const k = (k0 + k1) / 2; if (S(3, k) < w) k0 = k; else k1 = k; } return mm([S(0, k0) + lift, O[1] + Math.sin(a) * w, O[0] + Math.cos(a) * w]); };
  const arcs = (O, a0, a1, q, w = 1.8, slot = TRIM) => m.surf((a, k) => side(O, a, q + (k - 0.5) * 2 * w, slot === LINE ? 3 : 0.9), lin(a0, a1, hi ? Math.ceil(Math.abs(a1 - a0) * 14) + 1 : 6), [0, 1], slot), spoke = (O, a, q0, q1, w = 0.005, slot = TRIM) => m.surf((q, k) => side(O, a + (k - 0.5) * 2 * w, q, 0.9), lin(q0, q1, 5), [0, 1], slot);
  /** a band between two lines on the flank, both given as measured */
  const band = (A, B, n, slot, lift = 3, t0 = 0, t1 = 1) => { const a = path(A), b = path(B); strip((t, u) => { const k = mix(t0, t1, t), p = a(k), q = b(k); return on(mix(p[0], q[0], u), mix(p[1], q[1], u), lift); }, n, slot); };
  const seam = (P, w = 2.5, slot = RUBBER, lift = 1.2, n = 24) => { const a = path(P); strip((t, u) => { const p = a(t), q = a(Math.min(1, t + 0.01)), r = a(Math.max(0, t - 0.01)), l = Math.hypot(q[0] - r[0], q[1] - r[1]) || 1, k = (u - 0.5) * 2 * w; return on(p[0] - ((q[1] - r[1]) / l) * k, p[1] + ((q[0] - r[0]) / l) * k, lift); }, n, slot); };
  pair(m, () => {
    // ---- the rings: a flat tube of light sunk between two dark edges
    for (const [oz, oy] of [AF, AR]) { const R = (r0, r1, x0, x1, slot) => m.surf((k, a) => mm([mix(x0, x1, k), oy + Math.cos(a) * mix(r0, r1, k), oz + Math.sin(a) * mix(r0, r1, k)]), [0, 1], lin(0, TAU, hi ? 65 : 29), slot);
      R(262, 266, 280, 290, TRIM); R(266, 273, 289, 291, LINE + 0.2); R(273, 284, 291, 292, LINE); R(284, 294, 292, 292, LINE + 0.335); R(294, 306, 292, 291, LINE); R(306, 313, 291, 289, LINE + 0.2); R(313, 319, 291, 288, TRIM); if (hi) R(262, 262, 280, 262, RIM); }
    // ---- the crescent behind the rider and the line that runs forward from the hollow and down the front of the body. Each is cut where a panel ends
    const C0 = [[-438, 741], [-478, 727], [-519, 704], [-548, 674], [-560, 640], [-552, 606], [-522, 575], [-476, 551], [-420, 533], [-362, 520]], C1 = [[-438, 741], [-462, 717], [-484, 692], [-497, 665], [-498, 638], [-487, 613], [-462, 590], [-430, 569], [-396, 545], [-362, 520]], moon = (a, b, t0, t1, slot, lift) => strip((t, u) => { const k = mix(t0, t1, t), c = fine(C0, k), d = fine(C1, k), v = mix(a, b, u); return on(mix(c[0], d[0], v), mix(c[1], d[1], v), lift); }, 40, slot);
    moon(0, 1, 0, 1, LINE, 3); moon(0.3, 0.7, 0.06, 0.94, LINE + 0.335, 5.5); // the crescent: one piece that runs out to a point at both ends
    const L0 = [[155, 607], [190, 580], [228, 552], [270, 522], [318, 480], [362, 434], [396, 392], [420, 350], [441, 270], [456, 180], [467, 92]], L1 = [[98, 568], [125, 535], [160, 505], [205, 479], [250, 457], [300, 425], [332, 388], [355, 340], [370, 290], [384, 200], [400, 94]];
    band(L0, L1, 44, LINE, 3, 0, 0.8); band(L0, L1, 10, LINE, 3, 0.82, 1);
    band(L0.map((p, i) => [mix(p[0], L1[i][0], 0.36), mix(p[1], L1[i][1], 0.36)]), L0.map((p, i) => [mix(p[0], L1[i][0], 0.64), mix(p[1], L1[i][1], 0.64)]), 44, LINE + 0.335, 5.5, 0.01, 0.79);
    if (hi) { seam(L0.map(([z, y], i) => [z + (i > 3 ? 13 : 0), y + (i < 6 ? 12 : 4)])); }
    // ---- seams
    seam([[-300, 208], [-200, 212], [60, 184], [240, 160]], 2); seam([[270, 640], [300, 606], [330, 596], [395, 594]], 2);
    for (const y of hi ? [352, 374] : []) strip((t, u) => [293 - 6 * t, y + 3 * (u - 0.5), 584 - 72 * t], 2, RUBBER);
    if (hi) { arcs(AF, -0.5, 2.05, 352); arcs(AR, 1.0, 3.75, 352); }
    // ---- the drive: a drum under a pane, in an oval cut into the flank
    const oval = (a, r) => { const c = Math.cos(a), s = Math.sin(a), e = 0.72; return [POD[0] + Math.sign(c) * Math.abs(c) ** e * POD[1] * r, 340 + Math.sign(s) * Math.abs(s) ** e * 121 * r]; }, na = hi ? 49 : 21;
    m.surf((a, k) => { const [z, y] = oval(a, mix(1, 0.965, k)); return mm(on(z, y, mix(1, 7, k))); }, lin(0, TAU, na), [0, 1], METAL); m.surf((a, k) => { const [z, y] = oval(a, mix(0.965, 0.93, k)); return mm(on(z, y, mix(7, 1, k))); }, lin(0, TAU, na), [0, 1], LINE + 0.46 /* it glows while the boost burns (burn.js) */);
    /** a dome of black glass with what is moulded in it: long ribs that run with the machine, two straps across them in front */
    const bump = (d, w) => { const t = clamp(1 - Math.abs(d) / w, 0, 1); return t * t * (3 - 2 * t); }, rib = (z, v) => { let h = 0; for (let k = 0; k < 4; k++) h = Math.max(h, bump(v - 0.82 + k * 0.16, 0.08) * 12 * Math.sqrt(clamp((z + 66 - k * 6) / 34, 0, 1) * clamp((166 - z) / 18, 0, 1))); for (const c of [190, 222]) h = Math.max(h, bump(z - c, 15) * 10 * clamp((0.36 - Math.abs(v - 0.55)) / 0.1, 0, 1)); return h; };
    m.surf((v, w) => { const z = POD[0] + ((w - 119) / 208) * POD[1], c = clamp(1 - Math.abs((w - 119) / 208) ** 2.6, 0, 1) ** 0.38, e = clamp(4 * v * (1 - v), 0, 1) * clamp(c * 1.2, 0, 1); return mm(on(z, 340 + 117 * c * (2 * v - 1) + 4 * Math.sin(w / 46) * e, 3 + 20 * Math.sqrt(e) + (hi ? rib(w, v) * Math.min(1, e * 2) : 0))); }, hi ? [0, 0.02, 0.08, 0.16, 0.22, 0.26, 0.29, 0.32, 0.36, 0.4, 0.43, 0.46, 0.5, 0.54, 0.57, 0.6, 0.64, 0.68, 0.72, 0.76, 0.8, 0.84, 0.88, 0.94, 0.98, 1] : lin(0, 1, 5), hi ? [-88, -80, -66, -50, -30, 0, 40, 80, 120, 146, 158, 168, 179, 190, 201, 211, 222, 233, 250, 278, 302, 318, 326] : [-88, -40, 50, 150, 250, 326], LENS);
    // ---- the vent low down at the front
    m.surf((t, u) => mm(on(mix(mix(245, 278, u), 392, t), mix(156, 106, u) - (1 - u) * 14 * t, 2)), [0, 0.5, 1], [0, 0.5, 1], RUBBER); if (hi) for (let k = 0; k < 9; k++) m.surf((t, u) => mm(on(262 + k * 15 + 14 * u + 5 * t, mix(152 - k * 1.6, 108, u), 3.4)), [0, 1], [0, 1], METAL);
    // ---- the nose: a pane of light on each side of the bare tyre, in a metal frame
    const pane = (a0, a1, x0, x1, slot, lift, n = 13) => strip((t, u) => front(mix(a0, a1, t), mix(x0, x1, u), lift + 1.6), n, slot), TOP = 0.56, LOW = -0.68;
    for (const [a, b] of [[LOW + 0.05, -0.02], [0.02, TOP - 0.05]]) { pane(a, b, 104, 112, LINE + 0.2, 1.5); pane(a, b, 112, 124, LINE, 1.7); pane(a, b, 124, 140, LINE + 0.335, 1.9); pane(a, b, 140, 152, LINE, 1.7); pane(a, b, 152, 160, LINE + 0.2, 1.5); } { const up = (a) => 5 * Math.min(1, (TOP - a) * 9, (a - LOW) * 9); strip((t, u) => { const a = mix(LOW, TOP, t); return front(a, mix(165, 173, u), up(a)); }, 27, TRIM); for (const [x, d] of [[165, 0], [173, 1]]) strip((t, u) => { const a = mix(LOW, TOP, t); return front(a, x, up(a) * (d ? 1 - u : u)); }, 27, TRIM); } /* seen from the side the lip hides the light behind it, which would be a row of dots there */ pane(LOW, TOP, 98, 101, TRIM, 3); pane(TOP - 0.022, TOP, 98, 165, TRIM, 2.5, 2); pane(LOW, LOW + 0.022, 98, 165, TRIM, 2.5, 2);
    // ---- under the edge of the hood: the lamps that light the road
    { const bar = (x0, x1, y0, y1, d, slot) => m.surf((t, u) => mm([mix(x0, x1, t), mix(y0, y1, u) - 5 * t * t, 962 + d - 14 * t * t]), hi ? [0, 0.35, 0.7, 1] : [0, 1], [0, 1], slot); bar(0, 86, 777, 742, 0, TRIM); bar(7, 76, 768, 749, 1.5, METAL); bar(9, 74, 766, 751, 2.5, DRL); bar(14, 69, 762, 755, 3.5, HEAD); }
    // ---- behind: one line of light down each side of the cowl, a thin one beside it, and the seam between
    const rl = (a0, a1, x0, x1, slot, lift = 3, n = 22) => strip((t, u) => { const a = mix(a0, a1, t); return back(a, mix(x0, x1, u) - 46 * clamp((a - 0.86) / 0.28, 0, 1), lift); }, n, slot);
    rl(-0.62, 1.16, 143, 149, LINE, 1.4, 27); rl(-0.62, 1.16, 149, 158, LINE + 0.335, 1.6, 27); rl(-0.62, 1.16, 158, 164, LINE, 1.4, 27); rl(-0.62, 0.86, 128, 132, RUBBER); rl(-0.66, 1.2, 137, 143, TRIM, 3, 27); rl(-0.66, 1.2, 164, 171, TRIM, 4.5, 27); for (const [x, d] of [[164, 0], [171, 1]]) strip((t, u) => { const a = mix(-0.66, 1.2, t); return back(a, x - 46 * clamp((a - 0.86) / 0.28, 0, 1), 4.5 * (d ? 1 - u : u)); }, 27, TRIM); // the lip outside is higher than the light: from the side one sees neither a line nor dots
    if (hi) for (let k = 0; k < 7; k++) rl(-0.42 + k * 0.045, -0.4 + k * 0.045, 24, 104, RUBBER, 2, 2); rl(-0.62, 1.0, 0, 3, RUBBER, 2);
    strip((t, u) => back(mix(0.24, 0.3, u), mix(0, 100, t), 4), 5, TAIL); strip((t, u) => back(mix(0.22, 0.24, u), mix(0, 104, t), 5), 5, TRIM);
    // ---- the rear lamp: a slim bar let into the crown of the cowl, where the tail has run out
    for (const [a0, a1, x, slot, l] of [[1.085, 1.165, 76, TRIM, 2], [1.1, 1.15, 70, TAIL, 3]]) strip((t, u) => back(mix(a0, a1, u), x * t, l), 5, slot);
    // ---- the cell: five of them one above the other down the back of the cowl, where whoever rides behind it reads how much is left. They narrow towards the road and go out from the top
    { const row = (i, x0, x1, a0, a1, slot, l) => m.surf((t, u) => { const w = mix(0.62, 1, (i + u) / 5); return mm(back(0.375 + 0.132 * (i + mix(a0, a1, u)), mix(x0, x1 * w, t), l)); }, [0, 1], [0, 1], slot);
      for (let i = 0; i < 5; i++) { row(i, 9, 104, 0.02, 0.98, TRIM, 2.5); row(i, 13, 98, 0.16, 0.84, LINE + 0.4 + i * 0.01, 4.5); row(i, 19, 90, 0.34, 0.66, LINE + 0.404 + i * 0.01, 6); } }
    // ---- his feet: a rest on each side as long as the boot, with ribs across it, held from behind. The whole sole stands against it
    { const slab = (x0, x1, y0, y1, z0, z1, slot) => { const F = (f, as, bs) => m.surf((a, b) => FOOT_(f(a, b)), as, bs, slot), X = [x0, x1], Y = [y1, y0], Z = [z0, z1]; F((x, z) => [x, y1, z], X, [z1, z0]); F((x, z) => [x, y0, z], X, Z); F((y, z) => [x1, y, z], Y, [z1, z0]); F((y, z) => [x0, y, z], Y, Z); F((x, y) => [x, y, z0], X, [y0, y1]); F((x, y) => [x, y, z1], X, Y); };
      slab(0.058, 0.172, -0.0165, -0.0035, -0.226, 0.092, METAL); slab(0.075, 0.15, -0.05, -0.0165, -0.17, 0.05, TRIM); for (let k = 0; k < (hi ? 9 : 4); k++) { const z = hi ? -0.21 + k * 0.0345 : -0.2 + k * 0.08; slab(0.064, 0.166, -0.0036, -0.0002, z, z + (hi ? 0.016 : 0.03), RUBBER); }
      slab(0.1725, 0.1755, -0.0145, -0.0055, -0.216, 0.082, LINE); }
    if (hi) { for (const [z, y] of [[500, 130], [480, 84]]) { const O = z > 0 ? AF : AR, r = Math.hypot(z - O[0], y - O[1]); if (r > 330 && r < 460) m.cyl(0.262, y / 1000, -z / 1000, 0.006, 0.006, 0.05, METAL, 'x', 8); } }
  });
  // the foot of the tyre behind, pressed flat where the weight stands on it: one closed piece from wall to wall
  { const S = [[-119, 326], [-122, 352], [-118, 372], [-98, 385], [-60, 394], [60, 394], [98, 385], [118, 372], [122, 352], [119, 326]]; m.surf((a, i) => { const j = clamp(Math.floor(i), 0, S.length - 2), k = i - j, q = mix(S[j][1], S[j + 1][1], k); return mm([mix(S[j][0], S[j + 1][0], k), Math.max(1, 374 - Math.cos(a) * q), -884 + Math.sin(a) * q]); }, lin(-0.86, 0.86, hi ? 27 : 9), hi ? lin(0, 9, 10) : [0, 2, 4, 5, 7, 9], RUBBER); }
  // ---- inside the gap: the neck the front swings on,; and the floor
  m.surf((t, a) => { const [z, y] = [mix(400, 490, t), mix(705, 90, t)], w = mix(96, 226, Math.min(1, t * 1.7)); return mm([Math.sin(a) * w, y, z + Math.cos(a) * 46]); }, lin(0, 1, hi ? 6 : 4), lin(0, TAU, hi ? 13 : 9), TRIM);
  if (hi) for (const z of [-420, -240, -60, 120]) m.surf((t, u) => mm([mix(-150, 150, u), FOOT(z)[0] - 1, z + 60 * t]), [0, 1], [0, 1], RUBBER);
}

/**
 * What he can do in here, told from the state of ../ride.js: he goes with the machine. His hips stay where they are, his knees in and his boots on their rests. In a bend his head and the inner shoulder go to the inside, on the brakes his chest comes up
 * by three degrees and his arms take it, with full power he lies down flat, and waiting he sits up over the foot he puts down, his hands on the edge of the hood
 */
export function mood(s, o) {
  for (const k in s) o[k] = s[k]; const w = s.stand, r = 1 - w, b = Math.min(1, Math.abs(s.hipX)), p = (s.pitch > 0 ? Math.max(0, s.pitch - 0.2 * b) /* in a bend he stays down */ : s.pitch) * r, z = s.hipZ + 0.2 * w;
  o.hipY = 0.12 * s.hipY * r + 0.019 * w; o.hipZ = 0.05 * z - 0.045 * w; o.hipRoll = 0.15 * s.hipRoll; o.hipYaw = 0.12 * s.hipYaw; o.curl = 0; const flat = Math.tanh(Math.max(0, -p) / 0.15) * (s.life ? 0.3 + 0.7 * s.life.flat : 1); o.pitch = p > 0 ? 0.046 * Math.tanh(p / 0.16) : -0.024 * flat; o.chestRoll = 0.35 * s.chestRoll; o.chestYaw = 0.3 * s.chestYaw;
  o.kneeL = o.kneeR = 0.15 * w; o.footL = Math.min(s.footL, w); o.footR = Math.min(s.footR, w); o.elbow = mix(-1.1 + 0.35 * clamp(p / 0.25, 0, 1) - 0.35 * flat, 0.1, w); o.nod = mix((s.nod < 0 ? 0.65 : 0.45) * s.nod + 0.25 - 0.4 * flat, s.nod, w); o.look = 0.8 * s.look; o.level = 0.36 * s.level; o.crane = Math.max(-0.8, 0.4 * s.crane - 0.5 * r); const L = s.life; if (L) {
    // he lives (../suit/life.js). Riding along he carries his chest a little higher than he could, so that lying down flat is something he does
    const go = 1 - Math.max(L.flat, 0); o.pitch += r * (0.05 * go + 0.075 * L.rise - 0.13 * L.give + 0.013 * L.breath); o.hipY += r * (0.03 * L.rise - 0.004 * L.give); o.hipZ += r * 0.03 * L.flat; o.elbow += r * (0.05 * L.breath + 0.3 * L.give - 0.3 * L.flat);
    o.look += r * 0.42 * L.lead; o.level += r * 0.12 * L.lead; o.nod += r * (0.12 * L.give - 0.1 * L.rise - 0.02 * L.breath); o.chestX += r * (0.45 * L.weight - 0.35 * L.lead); o.hipX += r * 1.2 * L.weight; o.chestRoll += r * 0.06 * L.weight; o.chestYaw += r * 0.08 * L.weight;
  } return o;
}

/** a yoke on each side takes hold of the inner rim, the grips point back from the top of it */
function bars(b, { hi, tube, pair, plate, TRIM, RUBBER, METAL, LENS, LINE, RIM }) {
  const n = hi ? 16 : 8; pair(b, () => {
    const pl = (x, P, th, slot) => plate(b, x / 1000, P.map(([z, y]) => [-z / 1000, y / 1000]), th / 1000, slot);
    /** a blade with round ends from p to q, r half as wide */
    const blade = (x, p, q, r, th, slot) => { const a = Math.atan2(q[1] - p[1], q[0] - p[0]), k = hi ? 7 : 3; pl(x, [...Array.from({ length: k }, (_, i) => [p, a + Math.PI / 2 + (Math.PI * i) / (k - 1)]), ...Array.from({ length: k }, (_, i) => [q, a - Math.PI / 2 + (Math.PI * i) / (k - 1)])].map(([o, t]) => [o[0] + r * Math.cos(t), o[1] + r * Math.sin(t)]), th, slot); };
    blade(302, [798, 548], [676, 728], 20, 12, TRIM); // the fork: one slim plate over the ring to the rim, everywhere as far from the cowl
    tube(b, [[0.276, 0.556, -0.79, 0.02, 0.03], [0.306, 0.556, -0.79, 0.02, 0.03]], TRIM, 2, 8, 0.6); tube(b, [[0.268, 0.572, -0.845, 0.012, 0.018], [0.27, 0.51, -0.74, 0.012, 0.018]], TRIM, 3, 8, 0.6); // the shoes that hold the rim
    // the grip: upright, held above and below by the yoke, so that a hand coming from behind and above closes round it with the elbow down
    { const [x, y, z] = [POSE.hand[0], POSE.hand[1], -POSE.hand[2]], at = (d, o = 0, f = 0) => [x + POSE.axis[0] * d + o, y + POSE.axis[1] * d, -z + POSE.axis[2] * d - f], A = at(-0.062), B = at(0.062); tube(b, [[...A, 0.0165, 0.0165], [...at(-0.03), 0.0185, 0.0185], [...at(0.02), 0.0175, 0.0175], [...B, 0.0165, 0.0165]], RUBBER, hi ? 10 : 4, hi ? 14 : 7);
      { const p = at(-0.07); tube(b, [[0.312, p[1], p[2] - 0.004, 0.016, 0.0085], [0.34, p[1], p[2], 0.017, 0.0085], [p[0] + 0.012, p[1], p[2], 0.019, 0.0085], [p[0] + 0.026, p[1], p[2], 0.012, 0.007]].map(([X, Y, Z, w, h]) => [X, Y, Z, h, w]), TRIM, hi ? 8 : 4, hi ? 10 : 6, 0.7); } }
  });
  { const h = (z) => { const i = z > 500 ? 1 : 0, [a, c] = [HOOD[i], HOOD[i + 1]]; return mix(a[3], c[3], (z - a[0]) / (c[0] - a[0])); }; b.surf((x, t) => mm([x * 74, h(436 + 56 * t) + 3.5, 436 + 56 * t]), [-1, 0, 1], [0, 0.5, 1], LENS); b.surf((x, t) => mm([x * 60, h(452 + 7 * t) + 5, 452 + 7 * t]), [-1, 1], [0, 1], LINE); } // his instruments lie flat on the end of the hood, below its ridges
}

/** last of all, and by themselves: in the world of light nothing looks back, and the machine is drawn up to here (vehicles.js, plainOf) */
function mirrors(b, { hi, tube, pair, TRIM, LENS }) {
  pair(b, () => {
    // an eye that looks back, on the head of the yoke
    tube(b, [[0.32, 0.79, -0.705, 0.006, 0.008], [0.36, 0.806, -0.712, 0.006, 0.008], [0.392, 0.812, -0.715, 0.006, 0.008]], TRIM, 4, 6); b.ball(0.418, 0.814, -0.722, 0.036, 0.018, 0.032, TRIM, hi ? 16 : 8, hi ? 10 : 6); b.ball(0.418, 0.814, -0.704, 0.029, 0.0125, 0.018, LENS, hi ? 14 : 7, 6);
  });
}

/** who wears what on these machines (../suit/read.js). name(lid, near) = one name for the same clothes, '' as long as they are not here: then it is the suit drawn in vektor-suit.js. due = they are on their way */
export const WORN = { name: (lid, near) => (suitHere(lid, near) ? nameOf(look(lid)) : ''), due: suitDue, man: (K, name) => (name ? buildSuit(name, K.hi, K.SLOT) : suitOf(K)) };

export default {
  build, six: true, opts: { rim: '#aeb4be', ink: ['#050506', 0.055, 0.4] /* satin black: its colour, how much it mirrors, how softly */, blue: ['#0c0c0f', 0.05, 0.42, 0, 0] /* dull black: the frame of his helmet */, red: ['#b4b9c2', 0.42, 0.26, 0, 0] /* the pale metal let into it */, caliper: '#141418' /* there are no brakes to be seen on it: the armour of his suit */, cloth: ['#141a24', 0.032, 0.5, 0, 0] },
  sits: { deep: true, tank: TANK, G: { hip: 0.005, chest: 0.069, drop: 0.012, knee: 0.4 }, lies: { mood, give: 0.12, rest: [0.13, 0.814, -0.455] }, face: [0.024, -0.024, 0.05, 0.12, 0.917], toes: 0.27, man: WORN.man, worn: WORN }, // half the width between his knees, how far he goes to the side, how he lies in it, and his own suit (saddle.js)
  seat: { eye: [0, 1.08, -0.2], tip: 0.2, base: [0.826, -0.82], head: [0.9, -0.72], wb: 0.1, wt: 0.13, style: 'bike', cut: 0.02, dark: -1.4, roof: 0, bike: true, clear: true },
  measure: { Z0: -1.29, Z1: 1.3, zf: -0.902, zr: 0.9, af: 0.32, ar: 0.32, ry: RF, rr: RR, sill: 0.13, hw: 0.26, ys: 0.62, yc: 0.8, edge: 0.12, low: 0.09, roof: 0.85, cz: [-0.42, 0.3], screen: [-0.8, -0.6], roofPanel: [0.35, 1.0], rail: 0.7 },
};
