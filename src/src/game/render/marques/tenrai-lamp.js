// THE HEADLAMP OF TENRAI. Every line of it was read off pictures of a real one: cameras solved from the wheels and the body, each point sent back on to this skin. A point is [x, z] in metres, the right lamp, nose at -z.
// It is a boomerang: a broad arm of even width up the crest of the wing, cut off blunt at the back, and at its foot a bowl twice as wide that turns in towards the nose and ends in an upright edge.
// In the arm, side by side: a band of frosted light guide, a plain grey bar, a ladder of six clear blocks. In the bowl: one black projector far back, and a silver lip that comes out from under it.
import { spline } from './skin.js';
import { ss, mix } from './tools.js';
import { frame, lathe, oval, place } from './lamps.js';
const { hypot, abs, min, max, floor, cos, PI } = Math;

/** the outline: from the outer corner at the back down the outer side, round the blunt front, and back up the inner side */
const LINE = [[0.9145, -1.383], [0.919, -1.3845], [0.9198, -1.393], [0.9185, -1.42], [0.914, -1.45], [0.904, -1.53], [0.8875, -1.62], [0.87, -1.7], [0.8515, -1.775], [0.832, -1.843], [0.801, -1.902], [0.752, -1.944], [0.704, -1.973], [0.668, -1.985], [0.646, -1.984], [0.633, -1.967], [0.6275, -1.925], [0.6235, -1.878], [0.629, -1.8445], [0.6525, -1.8175], [0.687, -1.79], [0.727, -1.76], [0.762, -1.719], [0.786, -1.672], [0.805, -1.61], [0.82, -1.545], [0.834, -1.487], [0.8445, -1.453], [0.8555, -1.4285], [0.871, -1.409], [0.889, -1.3965], [0.904, -1.3885]];
/** a closed line made smooth (it has no loose ends: three points of it are run through twice), t = 0..1 once round */
const loop = (p) => { const N = p.length, q = []; let s = 0, s0 = 0, s1 = 0; for (let i = -3; i <= N + 3; i++) { const a = p[(i + N) % N], b = p[(i - 1 + 2 * N) % N]; if (i > -3) s += hypot(a[0] - b[0], a[1] - b[1]); if (i === 0) s0 = s; if (i === N) s1 = s; q.push([s, a]); } const f = spline(q); return (t) => f(mix(s0, s1, t - floor(t))); };
const open = (p) => { let s = 0; const q = p.map((a, i) => { if (i) s += hypot(...a.map((v, k) => v - p[i - 1][k])); return [s, a]; }), f = spline(q); return (t) => f(t * s); };
const EDGE_ = loop(LINE);
/** n + 1 places on a closed line, closer together where it turns */
const bends = (f, n) => { const N = 720, W = [0], T = [0]; for (let i = 0; i < N; i++) { const a = f((i - 6) / N), b = f(i / N), c = f((i + 6) / N), ux = b[0] - a[0], uz = b[1] - a[1], vx = c[0] - b[0], vz = c[1] - b[1]; W.push(W[i] + (hypot(vx, vz) + 0.034 * abs(Math.atan2(ux * vz - uz * vx, ux * vx + uz * vz))) / 6); } for (let k = 1, i = 0; k < n; k++) { const w = (W[N] * k) / n; while (W[i + 1] < w) i++; T.push((i + (w - W[i]) / (W[i + 1] - W[i])) / N); } T.push(1); return T; };
export const EDGE = [LINE[0], ...Array.from({ length: 107 }, (_, i) => EDGE_((i + 1) / 108))];
/** the two sides of the arm, by z */
const side = (l) => spline(l.map(([x, z]) => [z, x]).sort((a, b) => a[0] - b[0])), outer = side(LINE.slice(2, 10)), inner = side(LINE.slice(22, -1));

// the mouth of the bowl, and the foot of the shoulder round it
const MOUTH = loop([[0.806, -1.768], [0.792, -1.75], [0.766, -1.744], [0.735, -1.76], [0.7, -1.794], [0.667, -1.825], [0.646, -1.852], [0.6415, -1.885], [0.6445, -1.93], [0.6515, -1.955], [0.665, -1.964], [0.704, -1.95], [0.746, -1.925], [0.786, -1.884], [0.811, -1.838], [0.814, -1.797]]);
const FOOT = loop([[0.826, -1.765], [0.808, -1.722], [0.772, -1.711], [0.733, -1.744], [0.69, -1.781], [0.655, -1.808], [0.634, -1.842], [0.6295, -1.88], [0.6335, -1.925], [0.6385, -1.963], [0.649, -1.9775], [0.668, -1.979], [0.704, -1.967], [0.75, -1.941], [0.797, -1.897], [0.827, -1.841], [0.839, -1.803]]);
const MID = [0.722, -1.842], BED = 0.452; // the middle of the bowl, and how high its floor lies
/** the eye: where the projector stands and which way it looks */
export const EYE = { at: [0.742, 0.541, -1.728], w: [0.06, 0.1, -1], r: 0.0412 };
// the silver lip: its lower edge from beside the eye round under it to the tip and back up the inner side; and the line where its bright band meets the flat of the tongue
const LOW = open([[0.7898, 0.561, -1.7491], [0.7874, 0.548, -1.7554], [0.7816, 0.531, -1.7631], [0.7738, 0.519, -1.7761], [0.7583, 0.512, -1.7895], [0.7306, 0.507, -1.8071], [0.7002, 0.504, -1.8235], [0.6837, 0.503, -1.8316], [0.6713, 0.504, -1.8218], [0.6661, 0.508, -1.8043], [0.6661, 0.517, -1.7804], [0.6712, 0.532, -1.7618], [0.6804, 0.545, -1.7567], [0.6942, 0.554, -1.7609]]);
const HIGH = open([[0.7893, 0.562, -1.7515], [0.7860, 0.551, -1.7600], [0.7785, 0.537, -1.7710], [0.7672, 0.527, -1.7767], [0.7488, 0.520, -1.7816], [0.7226, 0.514, -1.7937], [0.6970, 0.511, -1.8213], [0.6865, 0.509, -1.8329], [0.6776, 0.510, -1.8253], [0.6726, 0.513, -1.8104], [0.6725, 0.522, -1.7899], [0.6772, 0.536, -1.7725], [0.6847, 0.548, -1.7677], [0.6956, 0.556, -1.7683]]);

// The clear plastic of the lamp is one slot that is dark grey while the lamps are off; k times as light by day is k * k times as bright by night (vehicles.js: a slot and a fraction is a shade of it).
const lighter = (k) => (k < 1 ? min(0.316, (1 - k) / 2.6) : 0.32 + (min(k, 9) - 1) / 50);

/** the cover: one clear glass over arm and bowl, flush with the skin. It has nothing of its own but what it mirrors */
export function cover(c, g, Y) {
  g.surf((t, k) => { const a = EDGE_(t), b = EDGE_(1 - t), x = mix(a[0], b[0], k), z = mix(a[1], b[1], k); return [x, Y(x, z) + 0.0002, z]; }, c.lin(0.004, 0.499, c.hi ? 18 : c.mid ? 18 : 16), c.hi ? [0, 0.33, 0.67, 1] : [0, 0.5, 1], c.METAL);
}

/** draws the right lamp. c = what faces() gets, m = the body's mesh, Y(x, z) = the height of the skin */
export function headlamp(c, m, Y) {
  const { hi, mid, lin, TRIM, RUBBER, METAL, RED, LENS, BLUE: CLEAR } = c, n = (a, b, d) => (hi ? a : mid ? b : d), on = (p, d) => [p[0], Y(p[0], p[1]) - d, p[1]];
  const shade = (st, count, f) => { for (let k = 0; k < count; k++) m.s[st + k] = f(k); }, SATIN = RUBBER + 0.4, GREY = METAL + 0.19, DEEP = RUBBER + 0.02;
  // ---- the frame: a hair of black seal flush with the skin, a fine light edge inside it, a wall going in
  { const e = 1e-3, in_ = (t, d) => { const a = EDGE_(t - e), b = EDGE_(t + e), l = hypot(b[0] - a[0], b[1] - a[1]) || 1, p = EDGE_(t); return [p[0] + ((b[1] - a[1]) / l) * d, p[1] - ((b[0] - a[0]) / l) * d]; }, T = bends(EDGE_, n(58, 36, 28));
    const thin = (t) => mix(0.5, 1, ss(0.34, 0.42, t)) - 0.5 * ss(0.975, 0.995, t), at_ = (rows, f) => (t, k) => { const i = max(0, min(rows.length - 2, floor(k))), u = k - i; return on(in_(t, mix(rows[i][0], rows[i + 1][0], u) * f(t)), mix(rows[i][1], rows[i + 1][1], u)); };
    const strip = (rows, slot, U = T, f = thin) => m.surf(at_(rows, f), U, rows.map((_, i) => i), slot);
    strip(hi ? [[-0.0032, -0.0002], [-0.001, -0.0007], [0.0034, 0.0004]] : [[-0.003, -0.0003], [0.005, 0.0004]], TRIM); if (hi) strip([[0.0034, 0.0004], [0.0046, 0.0009]], METAL); strip([[hi ? 0.0046 : 0.005, 0.0009], [0.0066, 0.024]], RUBBER);
    if (mid) { const I = T.map((t) => mix(0.4, 0.992, t)), f = (t) => ss(0.395, 0.45, t) * (1 - 0.6 * ss(0.94, 0.99, t)); strip([[0.0044, 0.0009], [0.0112, 0.0058]], GREY, I, f); if (hi) for (const [d, y] of [[0.0072, 0.0025], [0.0112, 0.0053]]) strip([[d, y], [d + 0.0011, y + 0.0004]], METAL + 0.33, I, f); } } // the thick clear edge of the cover, all along the inner side, with its lines of light
  if (hi) m.surf((x, k) => on([x, -1.3838 - 0.12 * (x - 0.92) + 0.0022 * k], -0.0005), lin(0.919, 0.985, 6), [0, 1], RUBBER); // the joint in the skin that leaves its back corner for the arch
  // ---- the arm. s = metres in from its outer side, along lines that lean like its cut end
  const arm = (z, s, d) => { const q = z - 0.25 * s; return on([outer(q) - s, q], d); }, wide = (z) => { const q = z - 0.016; return outer(q) - inner(q); };
  m.surf((z, k) => arm(z, mix(0.004, wide(z) - 0.003, k), 0.022), lin(-1.386, -1.728, n(14, 8, 5)), [0, 0.5, 1], DEEP);
  const band = spline([[-1.8, 0.036], [-1.775, 0.035], [-1.74, 0.033], [-1.7, 0.029], [-1.62, 0.0245], [-1.5, 0.0215], [-1.385, 0.0195]]), bar = (z) => mix(0.0112, 0.0145, ss(-1.44, -1.72, z));
  // the band: frosted plastic with a grain of beads, and a row of soft lights behind it. Its foot is cut on a slant beside the lens
  { const U = lin(-1.393, -1.788, n(37, 13, 5)), V = hi ? [0, 0.33, 0.67, 1] : [0, 1], st = m.c; m.surf((z, k) => { const s = mix(0.0042, band(z), k); return arm(z + (0.004 - 0.3 * s + 0.012 * max(0, k - 0.6) ** 2 * 6.25 + 0.006 * max(0, 0.3 - k) ** 2 * 11) * ss(-1.72, -1.788, z), s, 0.0052 - 0.0034 * k * (1 - k)); }, U, V, CLEAR);
    shade(st, U.length * V.length, (k) => { const i = floor(k / V.length), j = k % V.length, q = (((U[i] + 1.42) / 0.052) % 1 + 1) % 1 - 0.5, v = V[j] - 0.5, dot = Math.exp(-(q * q * 34 + v * v * 9)); return CLEAR + lighter(!hi ? 1.25 : 1.15 + ((i + j) & 1 ? 0.12 : -0.12) + 0.5 * dot + (j === 0 || j === V.length - 1 ? 0.15 : 0)); }); }
  { const U = lin(-1.397, -1.738, n(8, 7, 3)); m.surf((z, k) => { const a = band(z) + 0.0008; return arm(z, a + k * bar(z), 0.0072); }, U, [0, 1], GREY); } // the plain bar
  const from = (z) => band(z) + bar(z) + 0.0022, to = (z) => max(from(z) + 0.012, wide(z) - 0.0122), STEP = 0.047, LONG = 0.0305, Z = -1.449;
  if (hi) for (const [a, b, slot] of [[-1.42, -1.4445, LENS], [-1.4445, -1.446, METAL]]) m.surf((z, k) => arm(z, mix(from(z), to(z), k), 0.0085), [a, b], [0, 1], slot); // a black window over the first block
  for (let b = 0; b < 6; b++) { const z0 = Z - b * STEP, U = hi ? [...lin(0, 0.92, 13), 0.93, 1] : [0, 1], V = [0, 1], st = m.c, at = (u, k, d) => { const z = z0 - u * LONG; return arm(z, mix(from(z), to(z), k), d); }; // a block of clear plastic, with fine ribs across it, light only along its front edge
    m.surf((u, k) => at(u, k, 0.0066), U, V, CLEAR);
    shade(st, U.length * V.length, (k) => { const i = floor(k / V.length); return CLEAR + lighter(!hi ? 1.05 : i >= U.length - 2 ? 1.8 : i & 1 ? 0.5 : 1.35); });
    if (hi) { m.surf((k, d) => at(1, k, mix(0.0066, 0.0105, d)), [0, 1], [0, 1], TRIM); // its front end, and two small lights in the dark behind it
      if (b < 5) for (const k of [0.3, 0.7]) { const z = z0 - LONG - (STEP - LONG) / 2, p = arm(z, mix(from(z), to(z), k), 0.0135); lathe(m, frame(p, [0.15, 1, -0.4]), [[0.006, 0], [0.0042, 0.0008], [0.0001, 0.004]], METAL, { n: 7 }); } } }
  // ---- the bowl: a broad satin shoulder that rolls into the mouth, walls that go back under it to where the eye stands, and far down a black floor
  { const T = bends(MOUTH, n(32, 22, 14)), D = (k) => 0.009 + 0.002 * k + 0.012 * k ** 3; m.surf((t, k) => { const a = FOOT(t), b = MOUTH(t); return on([mix(a[0], b[0], k), mix(a[1], b[1], k)], D(k)); }, T, n([0, 0.3, 0.55, 0.75, 0.9, 1], [0, 0.6, 1], [0, 1]), SATIN); if (hi) m.surf((t, k) => { const a = FOOT(t), b = MOUTH(t), q = 0.9 + 0.055 * k; return on([mix(a[0], b[0], q), mix(a[1], b[1], q)], D(q) - 0.0005); }, T, [0, 1], METAL + 0.12);
    const IN = [0, 0.03, 0.08, 0.16, 0.45, 1], DOWN = [0, 0.08, 0.6, 0.95, 1, 1], BACK = [0, 0.9, 1, 1, 0.5, 0], pick = (l, k) => { const i = max(0, min(l.length - 2, floor(k))); return mix(l[i], l[i + 1], k - i); };
    m.surf((t, k) => { const b = MOUTH(t), s = pick(IN, k), back = pick(BACK, k) * max(0, -1.692 - b[1]) * ss(-1.875, -1.835, b[1]) * ss(0.625, 0.66, b[0]); return [mix(b[0], MID[0], s), mix(Y(b[0], b[1]) - 0.023, BED, pick(DOWN, k)), mix(b[1], MID[1], s) + back]; }, T, n([0, 1, 2, 3, 4, 5], [0, 1, 3, 5], [0, 3, 5]), DEEP); }
  // ---- the lip: only its lower edge is a band of satin silver; the tongue above it is matt dark grey. It hangs free over the floor
  { const T = lin(0, 1, n(24, 14, 8)), F = frame(EYE.at, EYE.w), R = EYE.r + 0.0125, DROP = 0.0015, turn = spline([[0, 1.06], [0.28, 0.62], [0.55, 0.28], [0.8, 0], [1, -0.16]]), collar = (t) => { const a = PI * turn(t); return place(F, cos(a) * R, -Math.sin(a) * R, -0.002); }, low = (t) => { const a = LOW(t); return [a[0] + 0.004, a[1] - DROP, a[2] - 0.001]; }, high = (t) => { const a = LOW(t), b = HIGH(t), k = mix(0.3, 0.95, ss(0, 0.3, t)) * mix(1, 0.3, ss(0.5, 0.66, t)); return [mix(a[0], b[0], k) + 0.004, mix(a[1], b[1], k) - DROP, mix(a[2], b[2], k) - 0.001]; };
    m.surf((t, k) => { const a = low(t); return [mix(a[0], EYE.at[0], 0.08 * k), a[1] - 0.016 * k, mix(a[2], EYE.at[2], 0.08 * k)]; }, T, [0, 1], DEEP);
    m.surf((t, k) => { const a = low(t), b = high(t); return [mix(a[0], b[0], k), mix(a[1], b[1], k) + 0.0012 * Math.sin(k * PI), mix(a[2], b[2], k)]; }, T, [0, 1], CLEAR);
    m.surf((t, k) => { const a = high(t), b = collar(t); return [mix(a[0], b[0], k), mix(a[1], b[1], k) - 0.003 * Math.sin(k * PI), mix(a[2], b[2], k)]; }, T, n([0, 0.5, 1], [0, 1], [0, 1]), METAL + 0.22); }
  // ---- the eye: a black barrel, two short arcs of dark red, a flat dome of black glass, and deep in it the light
  { const F = frame(EYE.at, EYE.w), r = EYE.r, o = { n: n(24, 14, 9) }; lathe(m, F, [[r + 0.0095, -0.03], [r + 0.0085, -0.003], [r + 0.0005, -0.004], [r, 0]], TRIM, o);
    if (hi) for (const [a0, a1] of [[0.6 * PI, 1.04 * PI], [-0.05 * PI, 0.07 * PI], [1.17 * PI, 1.24 * PI]]) lathe(m, F, [[r + 0.0012, 0.0004], [r - 0.0014, 0.0022]], RED + 0.14, { n: 8, a0, a1 });
    lathe(m, F, hi ? [[r, 0], [r * 0.9, 0.0045], [r * 0.62, 0.0105], [r * 0.3, 0.0138], [0.00002, 0.0146]] : [[r, 0], [r * 0.3, 0.0138], [0.00002, 0.0146]], LENS, o);
    if (hi) lathe(m, F, [[r + 0.0062, -0.0012], [r + 0.0048, -0.0008]], CLEAR + lighter(0.8), o); // a hair of light round it
    const st = m.c, A = n(14, 10, 6), K = [4, 8]; for (const [x, y, d, l] of [[-0.0085, 0.0065, 0.0152, 0.0082], [-0.0215, 0.015, 0.0112, 0.0042]]) lathe(m, frame(place(F, x, y, d), [EYE.w[0] - x * 22, EYE.w[1] + y * 22, EYE.w[2]]), [[l, -l / 7], [0.00002, 0.0004]], CLEAR, { n: A + 4, shape: oval(1.6, 0.55) }); shade(st, m.c - st, (k) => CLEAR + lighter(K[k % 2])); } // by day a glint high on the glass, by night the beam
}
