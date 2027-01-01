// The first machine, the one all others were made after: a closed cabin, white over black. One big round pod carries the front wheel and runs out behind it like a drop; the back wheel stands bare in a black block.
// Drawn from measured points, millimetres; z counts forwards in the tables, mm() turns it round. Whoever sits in it lies as on VEKTOR (vektor.js), behind black glass.
import { POSE, mood } from './vektor.js';
import { suitOf } from './vektor-suit.js';
import { suitHere, suitDue, buildSuit, nameOf, look, WHITE_SUIT } from '../suit/read.js';

const RF = 0.322, RR = 0.385, AF = [902, 322], AR = [-900, 385], TANK = 0.13;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), mix = (a, b, t) => a + (b - a) * t, H = Math.PI / 2, mm = ([x, y, z]) => [x / 1000, y / 1000, -z / 1000];
/** a line through knots [[z, value], ...], smooth, that never swings past a knot */
const at = (T) => { const n = T.length - 1, h = (i) => T[i + 1][0] - T[i][0], s = (i) => (T[i + 1][1] - T[i][1]) / h(i), D = T.map((_, i) => { if (i === 0) return s(0); if (i === n) return s(n - 1); const a = s(i - 1), b = s(i); return a * b <= 0 ? 0 : (3 * (h(i - 1) + h(i))) / ((2 * h(i) + h(i - 1)) / a + (h(i) + 2 * h(i - 1)) / b); });
  return (z) => { z = clamp(z, T[0][0], T[n][0]); let i = 0; while (i < n - 1 && z > T[i + 1][0]) i++; const w = h(i), t = (z - T[i][0]) / w, u = 1 - t; return T[i][1] * u * u * (1 + 2 * t) + D[i] * w * t * u * u + T[i + 1][1] * t * t * (3 - 2 * t) - D[i + 1] * w * t * t * u; }; };
/** the smaller of two, without a corner where they meet */
const soft = (a, b, w) => { const h = clamp(0.5 + (b - a) / (2 * w), 0, 1); return mix(b, a, h) - w * h * (1 - h); };

// ---- the white shell: its back on the middle line, the crease along its flank where it is widest, half its width there, and where it ends below
const ROOF = at([[-716, 855], [-588, 875], [-459, 895], [-319, 915], [-179, 935], [-40, 954], [100, 963], [182, 961], [287, 951], [380, 936], [520, 905], [660, 863], [753, 827], [847, 780], [940, 722], [1033, 649], [1115, 572]]);
const CREASE = at([[-716, 829], [-588, 820], [-401, 751], [-168, 657], [65, 570], [299, 488], [503, 430], [1115, 315]]), WIDE = at([[-716, 192], [-588, 216], [-459, 245], [-319, 271], [-179, 294], [-40, 315], [100, 329], [240, 338], [357, 339], [473, 332], [613, 315], [765, 286], [940, 239], [1115, 187]]);
const LOW = at([[-494, 199], [-471, 187], [-436, 198], [-395, 249], [-337, 318], [-284, 360], [-226, 367], [-51, 363], [124, 358], [205, 368], [275, 395], [357, 437], [473, 498], [590, 553], [707, 600], [800, 629], [893, 647], [987, 651], [1033, 644]]);
const STRIP = at([[-716, 87], [-588, 108], [-401, 111], [182, 111], [765, 108], [1115, 101]]); // half of the flat band along its back
const Z0 = -716, Z1 = 1000, TAILZ = (y) => -487 - 190 * clamp((y - 700) / 160, 0, 1) ** 1.6; // the back edge of the shell: upright below, raked forwards above
/** the shell at z: t 0 = middle of the back .. 1 = the edge of the band .. 2 = the crease .. 3 = its foot */
const half = (z, y) => { const T = ROOF(z) - 5, C = CREASE(z), b = STRIP(z), W = WIDE(z); if (y >= C) { const t = clamp((T - y) / (T - C), 0, 1); return b + (W - b) * (t + 0.34 * t * (1 - t)); } return W - 0.05 * (C - y) - 0.00005 * (C - y) ** 2; };
const flank = (z, y, up = 0) => [half(z, y) + up, y, z];

// ---- the pod round the front wheel, seen from the side: a circle and the two lines that run from it to one point behind
const POD = 346, TIP = [540, 0.045], TILT = Math.acos(POD / TIP[0]);
/** how far from the axle its outline is at an angle (0 = ahead, PI = behind) */
const podR = (a) => { let b = a - (Math.PI - TIP[1]); b = Math.atan2(Math.sin(b), Math.cos(b)); const k = TILT - Math.abs(b), r = k <= 0 ? POD : POD / Math.cos(k), n = Math.abs(b) < 1.2 ? 512 / Math.max(0.3, Math.cos(b)) : 1e4; return soft(soft(r, n, 26), Math.sin(a) < -0.05 ? (AF[1] - 44) / -Math.sin(a) : 1e4, 26); };
/** half its width there: full round the hub, drawn in towards the point */
const podW = (z) => { const t = clamp((z - 380) / 330, 0, 1); return mix(212, 290, t * t * (3 - 2 * t)); };
/** the skin of the pod: k 0 = middle .. 1 = where the side goes flat .. 2 = the lip round the hub */
const pod = (a, k) => { const R = podR(a), e = 52, r0 = 222; let r, x; if (k <= 1) { const f = clamp((k - 0.5) / 0.5, 0, 1) * H; r = R - e * (1 - Math.cos(f)); x = (w) => (k <= 0.5 ? (w - e) * k * 2 : w - e + e * Math.sin(f)); } else { const t = k - 1, l = R - e - 15; r = t < 0.2 ? mix(R - e, l, t / 0.2) : t < 0.3 ? mix(l, l - 5, (t - 0.2) / 0.1) : mix(l - 5, r0, (t - 0.3) / 0.7); x = (w) => w - 8 * clamp((t - 0.2) / 0.1, 0, 1); } const z = AF[0] + Math.cos(a) * r; return [x(podW(z)), AF[1] + Math.sin(a) * r, z]; };

function build(q, K) {
  const { Mesh, hi, lin, TAU, tube, pair, whole, PAINT: BODY, TRIM, RUBBER, METAL, HEAD, TAIL, LENS, LINE, CALIPER } = K, PAINT = BODY + 0.341 /* throws back more light than the paint itself: the one white thing on a dark road */, m = new Mesh(), glass = new Mesh();
  /** a surface that looks away from `from`, whichever way round it is told */
  const face = (f, as, bs, slot, from, M = m, lift = 0) => { const a = as[as.length >> 1], b = bs[bs.length >> 1], e = 1e-3, g = (u, v) => mm(f(u, v)), p = g(a, b), u = g(a + e, b).map((v, i) => v - p[i]), w = g(a, b + e).map((v, i) => v - p[i]), n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], o = mm(from); return M.surf(g, as, n.reduce((s, v, i) => s + v * (p[i] - o[i]), 0) < 0 ? [...bs].reverse() : bs, slot, lift); };
  const S = (a, b, n) => lin(a, b, hi ? n : Math.max(3, Math.round(n / 3)));
  const seam = (f, z0, z1, n, w = 2.2, lift = 0.7, slot = TRIM) => face((z, t) => { const y = f(z) + t * w; return flank(z, y, lift); }, S(z0, z1, n), [-1, 1], slot, [0, 450, 0]);
  let hood; // the shell over the crease: from the seat it is in your way, so it goes with the glass (kit.js, whole: bars)
  pair(m, () => {
    // ---- the shell: the band along its back, the side down to the crease, and below it
    const end = TAILZ, cut = (z) => Math.max(CREASE(z), LOW(z)), upper = (z, t) => mix(ROOF(z) - 5, cut(z), t), lower = (z, t) => mix(cut(z), LOW(z), t);
    /** a side between its raked back edge and the front */
    const from = (f, z1) => (s, t) => { let e = -560; for (let i = 0; i < 9; i++) e = mix(e, end(f(e, t)), 0.8); const z = mix(e, z1, s); return flank(z, f(z, t)); };
    hood = () => { face((z, t) => [STRIP(z) * t, ROOF(z) - 5 * t ** 4, z], S(-650, 1112, 61), S(0, 1, 7), PAINT, [0, 500, 200]); face(from(upper, 1000), S(0, 1, 73), S(0, 1, 13), PAINT, [0, 500, 200]); seam((z) => ROOF(z) - 16, -640, 178, 25); };
    face(from(lower, 478), hi ? [...lin(0, 0.24, 25), ...lin(0.26, 1, 38)] : lin(0, 1, 19), S(0, 1, 11), PAINT, [0, 400, 0]);
    // its edges are thick: they turn in
    face((s, t) => { const z = mix(-487, 1000, s), y = LOW(z); const a = Math.min(1, t) * H; return [half(z, y) - 9 * (1 - Math.cos(a)) - 26 * Math.max(0, t - 1), y - 9 * Math.sin(a), z]; }, S(0, 1, 81), hi ? [0, 0.33, 0.66, 1, 2] : [0, 1, 2], PAINT, [100, 800, 0]);
    face((s, t) => { const y = mix(LOW(-487), 852, s), z = end(y); const a = Math.min(1, t) * H; return [half(z, y) - 9 * (1 - Math.cos(a)) - 30 * Math.max(0, t - 1), y, z - 9 * Math.sin(a)]; }, S(0, 1, 31), hi ? [0, 0.33, 0.66, 1, 2] : [0, 1, 2], PAINT, [100, 500, 600]);
    // ---- the pod
    { const as = hi ? lin(-Math.PI, Math.PI, 97) : lin(-Math.PI, Math.PI, 33), ks = hi ? [0, 0.5, ...lin(0.56, 1, 8), 1.2, 1.3, 1.31, 1.5, 1.75, 2] : [0, 0.5, 0.7, 0.85, 1, 1.2, 1.3, 2]; face((a, k) => pod(a, k), as, ks, PAINT, [0, 330, 860]);
      // the hub: a lip, a deep bright cone, and a thin ring of light in it
      const W = podW(902), R = (r0, r1, x0, x1, slot, from = -400) => face((k, a) => [mix(x0, x1, k), AF[1] + Math.cos(a) * mix(r0, r1, k), AF[0] + Math.sin(a) * mix(r0, r1, k)], [0, 1], S(0, TAU, 73), slot, [from, AF[1], AF[0]]);
      face((a, t) => { const p = pod(a, 2); return [mix(p[0], W + 1, t), mix(p[1], AF[1] + Math.sin(a) * 214, t), mix(p[2], AF[0] + Math.cos(a) * 214, t)]; }, as, [0, 1], PAINT, [-400, 330, 902]);
      R(214, 209, W + 1, W + 4, METAL); R(209, 203, W + 4, W + 2, METAL); R(203, 197, W + 2, W - 16, RUBBER); R(197, 193.5, W - 16, W - 16.5, LINE + 0.335); R(193.5, 186, W - 16.5, W - 12, RUBBER); R(186, 172, W - 12, W - 20, METAL + 0.3); R(172, 160, W - 20, W - 60, RUBBER);
    }
    // ---- the black body under the shell
    { const top = (z) => Math.min(LOW(z) + 90, ROOF(z) - 60), bot = at([[-518, 188], [-284, 176], [182, 156], [473, 139], [648, 82], [882, 53]]), w = at([[-560, 150], [-420, 158], [-200, 188], [0, 214], [180, 220], [300, 206], [400, 186], [620, 160]]);
      face((z, t) => { const a = t * H, y0 = bot(z), y1 = top(z), h = Math.max(20, y1 - y0); return t <= 1 ? [w(z) * Math.min(1, Math.abs(Math.sin(a)) ** 0.55), y0 + 70 * (1 - Math.cos(a)) ** 0.8, z] : [w(z) - 10 * (t - 1), y0 + 70 + (h - 70) * (t - 1), z]; }, S(-560, 610, 35), hi ? [...lin(0, 1, 9), 1.3, 1.6, 2] : [0, 0.4, 0.7, 1, 2], RUBBER, [0, 420, 100]); }
    // ---- an open angle of light where the flank ends, thinner towards both ends
    { const T = [[-418, 576], [-281, 395], [-418, 232]], n = hi ? 12 : 4, L = []; for (let i = 0; i <= n; i++) L.push([0, 1].map((k) => mix(T[0][k], T[1][k], (0.93 * i) / n))); for (const t of hi ? [0.25, 0.5, 0.75] : [0.5]) L.push([0, 1].map((k) => (1 - t) ** 2 * mix(T[0][k], T[1][k], 0.93) + 2 * t * (1 - t) * T[1][k] + t * t * mix(T[2][k], T[1][k], 0.93))); for (let i = n; i >= 0; i--) L.push([0, 1].map((k) => mix(T[2][k], T[1][k], (0.93 * i) / n)));
      const N = L.length - 1, on = (a, b, u0, u1, slot) => face((i, t) => { const j = clamp(Math.floor(i), 0, N - 1), p = L[j], q = L[j + 1], A = L[Math.max(0, j - 1)], B = L[Math.min(N, j + 2)], d = i - j < 0.5 ? [q[0] - A[0], q[1] - A[1]] : [B[0] - p[0], B[1] - p[1]], l = Math.hypot(...d) || 1, w = mix(a, b, t) * (0.35 + 0.65 * Math.sin((Math.PI * clamp(i, 0, N)) / N)), z = mix(p[0], q[0], i - j) - (d[1] / l) * w, y = mix(p[1], q[1], i - j) + (d[0] / l) * w; return flank(z, y, mix(u0, u1, t)); }, Array.from({ length: N + 1 }, (_, i) => i), [0, 1], slot, [0, 450, -450]);
      on(-13, -9, 0.8, 1.6, TRIM); on(-9, -6, 2, 2.6, LINE + 0.2); on(-6, 6, 2.6, 2.6, LINE + 0.335); on(6, 9, 2.6, 2, LINE + 0.2); on(9, 13, 1.6, 0.8, TRIM); }
    // the seams of the shell: along the crease, and beside the band
    seam((z) => CREASE(z) + 3, -585, 405, 41, 5, 2, BODY + 0.2); /* a fold in the white: wide enough for the lens, and only a shade darker */
    // ---- the black block round the back wheel: a cheek on each side of the tyre, joined over it
    { const x = (z) => mix(150, 176, clamp((z + 870) / 380, 0, 1)), y0 = 216, topY = (z) => 856 + 6 * clamp((z + 860) / 200, 0, 1), back = (y) => -862 + 70 * clamp((330 - y) / 114, 0, 1) ** 1.3 + 46 * clamp((y - 770) / 90, 0, 1) ** 1.6, Z = (s, y) => mix(back(y), -440, s), R = 58;
      const roof = (s, t) => { const a = t * H, y = topY(-650) - R + R * Math.cos(a), z = Z(s, y); return [x(z) - R + R * Math.sin(a), y, z]; }, wall = (a, b, d) => (s, t) => { const y = mix(a, b, t), z = Z(s, y); return [x(z) - d, y, z]; }, yR = topY(-650) - R, ss = S(0, 1, 13);
      face(roof, ss, S(0, 1, 9), RUBBER, [0, 500, -650]); face((s, t) => { const y = topY(-650); return [(x(-650) - R) * t, y, Z(s, y)]; }, ss, [0, 1], RUBBER, [0, 500, -650]); face(wall(yR, 474, 0), ss, S(0, 1, 5), RUBBER, [0, 500, -650]); face(wall(440, 262, 0), ss, S(0, 1, 7), RUBBER, [0, 400, -650]);
      face((s, t) => { const a = t * H, y = 262 - 46 * Math.sin(a), z = Z(s, y); return [x(z) - 46 * (1 - Math.cos(a)), y, z]; }, ss, S(0, 1, 7), RUBBER, [0, 500, -650]); face((s, t) => { const z = Z(s, y0); return [mix(x(z) - 46, 78, t), y0, z]; }, ss, [0, 1], RUBBER, [0, 500, -650]);
      // the joint: a deep plain gap
      face(wall(474, 440, 26), ss, [0, 1], TRIM, [0, 457, -650]); for (const [a, b] of [[474, 1], [440, -1]]) face((s, t) => { const z = Z(s, a); return [x(z) - 26 * t, a, z]; }, ss, [0, 1], RUBBER, [100, a + b * 200, -650]);
      // the back of both cheeks, and what is dark between them
      face((t, u) => { const y = mix(y0 + 6, topY(-650) - 4, t), k = y > yR ? R - Math.sqrt(Math.max(0, R * R - (y - yR) ** 2)) : y < 262 ? 46 - Math.sqrt(Math.max(0, 46 * 46 - (262 - y) ** 2)) : 0; return [mix(78, x(-862) - k, u), y, back(y)]; }, S(0, 1, 21), [0, 1], RUBBER, [100, 500, -500]); face((y, t) => [78 * t, y, back(y)], [774, 856], [0, 1], RUBBER, [0, 800, -500]); face((y, t) => [78, y, mix(back(y), -440, t)], [216, 330, 774], [0, 1], TRIM, [200, 500, -650]); }
    // the cell: five of them one above the other in the back of each cheek, beside the wheel. They go out from the top
    for (let i = 0; i < 5; i++) for (const [x0, x1, a, b, slot, l] of [[121, 169, 0, 1, TRIM, 2], [125, 165, 0.14, 0.86, LINE + 0.4 + i * 0.01, 4], [130, 160, 0.34, 0.66, LINE + 0.404 + i * 0.01, 6]]) face((t, u) => { const y = 318 + 47 * (i + mix(a, b, u)); return [mix(x0, x1, t), y, -862 + 70 * clamp((330 - y) / 114, 0, 1) ** 1.3 - l]; }, [0, 1], [0, 1], slot, [145, 430, -600]);
    // what stands out of it: a long black bullet on each side with a bright eye behind, the arm that holds the wheel, and a blade over the tyre
    { const n = hi ? 20 : 8, x = 0.118, y = 0.622; tube(m, [[x - 0.01, y + 0.02, 0.44, 0.05, 0.05], [x + 0.022, y + 0.008, 0.6, 0.068, 0.066], [x + 0.026, y, 0.76, 0.066, 0.064], [x + 0.022, y, 0.875, 0.056, 0.056], [x + 0.02, y, 0.905, 0.05, 0.05]], LENS, hi ? 18 : 6, n);
      const eye = (r0, r1, z0, z1, slot) => face((k, a) => [(x + 0.02) * 1000 + Math.cos(a) * mix(r0, r1, k), y * 1000 + Math.sin(a) * mix(r0, r1, k), mix(z0, z1, k)], [0, 1], S(0, TAU, 25), slot, [140, 622, -700]); eye(50, 44, -905, -911, TRIM); eye(44, 40, -911, -905, TRIM); eye(40, 0.1, -905, -905, RUBBER); face((u, t) => [(x + 0.02) * 1000 + u, y * 1000 + t * 3, -906.5], [-37, 37], [-1, 1], TAIL, [140, 622, -700]);
      tube(m, [[0.094, 0.74, 0.8, 0.02, 0.05], [0.098, 0.66, 0.876, 0.02, 0.046], [0.098, 0.52, 0.915, 0.018, 0.044], [0.094, 0.4, 0.902, 0.02, 0.05], [0.088, 0.352, 0.9, 0.016, 0.03]], TRIM, hi ? 16 : 6, n);
      face((k, a) => [98 + 16 * Math.cos(k * H), 385 + Math.cos(a) * 66 * Math.sin(k * H), -900 + Math.sin(a) * 66 * Math.sin(k * H)], hi ? [0.03, 0.25, 0.5, 0.75, 1] : [0.03, 0.6, 1], S(0, TAU, 29), METAL, [0, 385, -900]); face((k, a) => [mix(98, 60, k), 385 + Math.cos(a) * 66, -900 + Math.sin(a) * 66], [0, 1], S(0, TAU, 29), METAL, [0, 385, -900]);
      // the blade: a tongue with a round top, hollow towards the tyre
      { const w = (t) => 74 * Math.sqrt(Math.max(0, 1 - Math.max(0, (t - 0.42) / 0.58) ** 2)), y = (t) => mix(775, 912, t), z = (t) => -868 - 46 * t + 60 * t * t, ts = hi ? [0, 0.2, 0.42, 0.55, 0.68, 0.79, 0.88, 0.95, 0.985, 1] : [0, 0.42, 0.7, 0.9, 1];
        face((t, u) => [w(t) * u, y(t), z(t) - 34 + 10 * u * u], ts, hi ? [0, 0.4, 0.7, 0.88] : [0, 0.88], METAL, [0, 830, -600]); face((t, u) => [w(t) * mix(0.88, 1, u), y(t) + 4 * u, z(t) - 26 - 8 * Math.sin(u * Math.PI)], ts, hi ? [0, 0.5, 1] : [0, 1], LENS, [0, 830, -600]); face((t, u) => [w(t) * mix(1, 1.05, u), y(t) + 4 + 6 * u, z(t) - 26 + 90 * u], ts, [0, 1], LENS, [0, 700, -850]); } }
    // the foot it stands on
    face((z, t) => { const u = clamp((z + 430) / 100, -1, 1); return [58 * Math.max(0, 1 - t ** 3) ** 0.33, 222 - 105 * Math.sqrt(Math.max(0, 1 - u * u)) * t, z]; }, S(-529, -331, 17), hi ? lin(0, 1, 7) : [0, 0.7, 1], METAL, [0, 230, -430]);
  });
  // the lamp: a short line where the glass ends on the pod, and a slit across the tread with the dots beside it
  { const on = (x, a, up) => { const R = podR(a) + up; return [x, AF[1] + Math.sin(a) * R, AF[0] + Math.cos(a) * R]; }, st = (x0, x1, a, w, slot, up) => face((x, t) => on(x, a + t * w, up), S(x0, x1, 9), [-1, 1], slot, [0, 322, 860]);
    st(-104, 104, 0.95, 0.024, TRIM, 0.9); st(-98, 98, 0.95, 0.011, HEAD, 1.7); st(-134, 134, -0.3, 0.013, TRIM, 6.8); st(-128, 128, -0.3, 0.007, RUBBER, 7.4);
    // a raised band runs round the tread like a second skin, with a dark joint on each side of it
    const band = (x0, x1, u0, u1, slot, from) => face((a, t) => on(mix(x0, x1, t), a, mix(u0, u1, t)), S(-0.62, 0.86, 31), [0, 1], slot, from);
    band(-150, 150, 6, 6, PAINT, [0, 322, 860]); for (const s of [-1, 1]) { band(s * 150, s * 156, 6, 0.8, PAINT, [0, 322, 860]); band(s * 156, s * 162, 0.8, 0.8, TRIM, [0, 322, 860]); } for (const [a, d] of [[-0.62, -0.02], [0.86, 0.02]]) face((x, t) => on(x, a + d * t, mix(6, 0.4, t)), [-150, 0, 150], [0, 1], TRIM, [0, 322, 860]);
    face((x, a) => on(x, a, 0.8), [-196, 0, 196], S(-0.84, -0.7, 5), RUBBER, [0, 322, 860]); }
  // ---- the wheels. In front a broad tyre that only shows under the pod, with a bowl to look through; behind a thin one, white rim, a disc at the hub, light along its tread
  const wheel = (R, w, front) => { const g = new Mesh(), n = hi ? 60 : 26, h = w / 2, ring = (Q, slot) => { for (let j = 0; j < Q.length - 1; j++) g.surf((e, t) => [mix(Q[j][0], Q[j + 1][0], e), Math.cos(t) * mix(Q[j][1], Q[j + 1][1], e), Math.sin(t) * mix(Q[j][1], Q[j + 1][1], e)], [0, 1], lin(0, TAU, n + 1), slot); };
    g.surf((i, t) => { const s = Math.sin(i), c = Math.cos(i), e = 0.72, d = front ? 0.07 : 0.062, r = R - d + d * Math.abs(c) ** 0.6 * Math.sign(c); return [h * Math.sign(s) * Math.abs(s) ** e, Math.cos(t) * r, Math.sin(t) * r]; }, lin(-1.9, 1.9, hi ? (front ? 9 : 15) : 7), lin(0, TAU, n + 1), RUBBER);
    if (front) { for (const s of [-1, 1]) g.surf((x, t) => [s * x, Math.cos(t) * (0.163 - 0.012 * (1 - x / 0.256)), Math.sin(t) * (0.163 - 0.012 * (1 - x / 0.256))], [0.256, 0.13, 0], s > 0 ? lin(0, TAU, n + 1) : lin(0, TAU, n + 1).reverse(), CALIPER); }
    else { ring([[-0.0135, R - 0.0002], [-0.0075, R + 0.0016]], RUBBER); ring([[-0.0075, R + 0.0016], [0.0075, R + 0.0016]], LINE + 0.12); ring([[0.0075, R + 0.0016], [0.0135, R - 0.0002]], RUBBER); for (const s of [-1, 1]) { const o = (Q) => (s > 0 ? Q : Q.map(([x, r]) => [-x, r]).reverse()); ring(o([[0.05, 0.318], [0.052, 0.3], [0.044, 0.27], [0.02, 0.262], [0, 0.262]].reverse()), PAINT); ring(o([[0.068, 0], [0.066, 0.06], [0.056, 0.1], [0.04, 0.128], [0, 0.128]].reverse()), METAL); }
      for (const s of [-1, 1]) g.surf((r, t) => [s * (0.012 + 0.02 * ((0.262 - r) / 0.14)), Math.cos(t) * r, Math.sin(t) * r], hi ? [0.264, 0.19, 0.12] : [0.264, 0.12], s > 0 ? lin(0, TAU, n + 1).reverse() : lin(0, TAU, n + 1), RUBBER); }
    return g; };
  return whole({ m, bars: (b) => { pair(b, hood); bars(b, K); }, glass, man: { joints: POSE }, L: 2.55, W: 0.66, turn: 0.04, broad: [0.274, 0.054], heel: 0, wheels: [{ geo: wheel(RF, 0.4, true), z: -0.902, R: RF, w: 0.4 }, { geo: wheel(RR, 0.15), z: 0.9, R: RR, w: 0.15 }],
    lamps: { halo: 0.35, head: [[0, 0.45, -1.24]], tail: [[0, 0.7, 0.9]], pipe: [[0, 0.44, 1.2]], band: [0.154, 0.13, 0.62, 1.28] }, view: { back: 0.35, up: -0.05, hood: [0.66, 1.06], show: 4.9, aim: 0.56, box: [1.2, 0.46] }, trail: 'ribbon' });
}
/** the glass: black from outside. It is what the view from inside leaves out (kit.js, whole). Panes stand 4 mm proud, with an edge */
function bars(b, { Mesh, hi, lin, pair, TRIM, LENS, LINE }) {
  const S = (a, c, n) => lin(a, c, hi ? n : Math.max(3, Math.round(n / 3))), UP = 4, out = (f, as, bs, slot, from) => { const e = 1e-3, a = as[as.length >> 1], c = bs[bs.length >> 1], g = (u, v) => mm(f(u, v)), p = g(a, c), u = g(a + e, c).map((v, i) => v - p[i]), w = g(a, c + e).map((v, i) => v - p[i]), n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], o = mm(from); b.surf(g, as, n.reduce((s, v, i) => s + v * (p[i] - o[i]), 0) < 0 ? [...bs].reverse() : bs, slot); };
  const top = at([[165, 902], [299, 893], [415, 870], [532, 841], [648, 803], [765, 756], [882, 698], [975, 651]]), low = [[[[165, 902], [418, 633]], 13], [[[418, 633], [439, 697]], 3], [[[439, 697], [730, 701], [882, 656], [975, 651]], 25]];
  const under = (T) => (z) => { let i = 0; while (i < T.length - 2 && z > T[i + 1][0]) i++; return mix(T[i][1], T[i + 1][1], clamp((z - T[i][0]) / (T[i + 1][0] - T[i][0]), 0, 1)); };
  pair(b, () => {
    for (const [T, n] of low) { const f = under(T), zs = S(T[0][0], T[T.length - 1][0], n); out((z, t) => flank(z, mix(top(z), f(z), t), UP), zs, S(0, 1, 9), LENS, [0, 500, 300]); out((z, t) => flank(z, f(z) - 1.5 * t, mix(UP, -1, t)), zs, [0, 1], TRIM, [0, 800, 400]); }
    out((z, t) => flank(z, top(z) + 1.5 * t, mix(UP, -1, t)), S(182, 975, 31), [0, 1], TRIM, [0, 300, 400]);
    out((z, t) => [(STRIP(z) - 2) * t, ROOF(z) - 5 * t ** 4 + UP, z], S(182, 1112, 41), S(0, 1, 7), LENS, [0, 300, 300]); out((z, t) => [STRIP(z) - 2 + 1.5 * t, ROOF(z) - 5 + mix(UP, -1, t), z], S(182, 1112, 41), [0, 1], TRIM, [0, 500, 300]); out((x, t) => [x * (STRIP(182) - 2), ROOF(182) - 5 * x ** 4 + mix(UP, -1, t), 182 - t], S(0, 1, 7), [0, 1], TRIM, [0, 900, 400]);
  });
}

/** the machine as a drawing of light, for its entrance: [{ p: points in metres, w: how strong }] */
export function wire() {
  const out = [], seq = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => a + ((b - a) * i) / n), put = (Q, w = 0.55, both = true) => { const p = Q.map(mm); out.push({ p, w }); if (both) out.push({ p: p.map(([x, y, z]) => [-x, y, z]), w }); }, round = seq(0, Math.PI * 2, 48);
  put(round.map((a) => [292, AF[1] + Math.cos(a) * 196, AF[0] + Math.sin(a) * 196]), 1.5); put(round.map((a) => pod(a - Math.PI, 1)), 1.1); put(round.map((a) => [0, AR[1] + Math.cos(a) * 386, AR[0] + Math.sin(a) * 386]), 1.5, false); put(round.map((a) => [62, AR[1] + Math.cos(a) * 300, AR[0] + Math.sin(a) * 300]), 0.7);
  put([[-418, 576], [-281, 395], [-418, 232]].map(([z, y]) => flank(z, y, 3)), 1.5); put(seq(-650, 1110, 30).map((z) => [0, ROOF(z), z]), 0.9, false); put(seq(-650, 1040, 30).map((z) => [STRIP(z), ROOF(z) - 5, z]), 0.6); put(seq(-560, 420, 20).map((z) => flank(z, CREASE(z), 2)), 0.9); put(seq(-487, 980, 40).map((z) => flank(z, LOW(z), 2)), 0.9);
  for (const z of [-480, -300, -120, 60, 240, 420, 600]) put(seq(0, 1, 7).map((t) => flank(z, mix(ROOF(z) - 5, LOW(z), t))), 0.4); for (const a of [-0.9, -0.45, 0, 0.45, 0.9]) put(seq(0, 1, 7).map((k) => pod(a, k)), 0.4); return out;
}

/** whoever rides it wears white (../suit/read.js), and nothing else goes with it. As long as that is not here: the suit of vektor-suit.js */
const WORN = { name: (_, near) => (suitHere(WHITE_SUIT, near) ? nameOf(look(WHITE_SUIT)) : ''), due: (_, near) => suitDue(WHITE_SUIT, near), man: (K, name) => (name ? buildSuit(name, K.hi, K.SLOT) : suitOf(K)) };

export default {
  build, closed: true, /* he lies inside, behind black glass: not drawn while he rides or waits */
  opts: { rim: '#e6e8ec', satin: 0.42 /* ceramic, not lacquer */, metal: ['#b9bdc4', 0.4, 0.3, 0, 0], blue: ['#0c0c0f', 0.05, 0.42, 0, 0], red: ['#b4b9c2', 0.42, 0.26, 0, 0], caliper: '#5d6066', cloth: ['#e4e6e9', 0.03, 0.5, 0, 0] },
  sits: { deep: true, tank: TANK, G: { hip: 0.005, chest: 0.069, drop: 0.012, knee: 0.4 }, lies: { mood, give: 0.12, rest: [0.132, 0.804, -0.503] }, face: [0.028, -0.005, 0.05, 0.12, 0.92], toes: 0.27, man: WORN.man, worn: WORN },
  seat: { eye: [0, 1.03, -0.2] /* as high over its dash as on VEKTOR: from lower down the dash would hide the road */, tip: 0.2, base: [0.726, -0.84], head: [0.8, -0.74], wb: 0.1, wt: 0.13, style: 'bike', cut: 0.02, dark: -1.4, roof: 0, bike: true, clear: true, closed: true /* it closes over him: cabins/vektor-white.js */ },
  measure: { Z0: -1.25, Z1: 1.28, zf: -0.902, zr: 0.9, af: 0.32, ar: 0.32, ry: RF, rr: RR, sill: 0.13, hw: 0.26, ys: 0.62, yc: 0.8, edge: 0.12, low: 0.09, roof: 0.85, cz: [-0.42, 0.3], screen: [-0.8, -0.6], roofPanel: [0.35, 1.0], rail: 0.7 },
};
