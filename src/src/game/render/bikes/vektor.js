// VEKTOR: a neon bike of black glass. Two wheels without hubs, a ring of light round each hole, and one long body between them that the rider lies in.
// All of it is drawn from measured points (millimetres; tools/review/FIGURES.md): 1.80 m between the axles, 2.59 m long, 0.59 m wide, tyres 0.76 m high.
// In the tables below z counts forwards, as you read a side view; the game's forward is minus, and mm() turns it round.
const AF = [902, 378], AR = [-900, 358], RF = 0.378, RR = 0.358, RING = [264, 315];
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), mix = (a, b, t) => a + (b - a) * t;
/** a smooth line from b to c, a and d are its neighbours */
const cr = (a, b, c, d, t) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3);
const mm = ([x, y, z]) => [x / 1000, y / 1000, -z / 1000];
/** a line of numbers through knots, smooth, and it never swings past a knot: at([[z, value, ...], ...])(z) => values. The skin takes its shine from the slope, so a corner in here would be a crack in the reflection */
const at = (T) => { const n = T.length - 1, C = T[0].length - 1, h = (i) => T[i + 1][0] - T[i][0], s = (i, k) => (T[i + 1][k] - T[i][k]) / h(i), D = T.map((_, i) => Array.from({ length: C }, (_, c) => { const k = c + 1; if (i === 0) return s(0, k); if (i === n) return s(n - 1, k); const a = s(i - 1, k), b = s(i, k); return a * b <= 0 ? 0 : (3 * (h(i - 1) + h(i))) / ((2 * h(i) + h(i - 1)) / a + (h(i) + 2 * h(i - 1)) / b); }));
  return (z) => { let i = 0; while (i < n - 1 && z > T[i + 1][0]) i++; const w = h(i), t = Math.min(1, Math.max(0, (z - T[i][0]) / w)), u = 1 - t; return D[i].map((d, c) => T[i][c + 1] * u * u * (1 + 2 * t) + d * w * t * u * u + T[i + 1][c + 1] * t * t * (3 - 2 * t) - D[i + 1][c] * w * t * t * u); }; };

// ---- the outline, front section: where its skin ends on each ray from the axle [z, y, half width there]. From the foot of the cowl up over the nose, back along the hood, down the gap and along the bottom
const NOSE = [[1160, 80, 60], [1190, 91, 60], [1222, 122, 66], [1256, 185, 97], [1276, 255, 97], [1287, 340, 97], [1285, 420, 97], [1272, 495, 97], [1243, 568, 94], [1200, 640, 74], [1140, 700, 70], [1066, 752, 70], [960, 771, 84], [850, 791, 100], [800, 805, 110], [720, 818, 118], [600, 817, 118], [500, 770, 115], [412, 731, 112], [440, 640, 165], [468, 550, 212], [488, 450, 243], [500, 350, 257], [508, 250, 261], [512, 160, 258], [514, 80, 250], [610, 76, 250], [720, 74, 256], [778, 74, 262]];
// ---- the hood on the middle line and at its ridges [z, half width, y of the ridge, y of the middle]
const HOOD = [[412, 112, 731, 727], [500, 115, 770, 764], [600, 118, 817, 812], [700, 118, 819, 819], [770, 113, 811, 822], [850, 100, 791, 797], [920, 90, 777, 781], [985, 82, 766, 770]];
// ---- the rear cowl the same way round: from its foot behind the tyre, up over it, down in front where the body takes over
const TAILC = [[-1160, 76, 0], [-1192, 86, 0], [-1226, 128, 0], [-1258, 200, 0], [-1284, 290, 0], [-1302, 365, 0], [-1300, 450, 0], [-1276, 540, 0], [-1241, 606, 0], [-1200, 655, 0], [-1150, 696, 0], [-1100, 722, 0], [-1040, 742, 0], [-960, 762, 0], [-870, 768, 60], [-780, 752, 120], [-700, 705, 160], [-640, 640, 180], [-594, 560, 200], [-562, 470, 220], [-548, 370, 240], [-556, 270, 250], [-580, 180, 252], [-615, 92, 250], [-700, 84, 250], [-770, 80, 256]];
// ---- the long body: the upper edge of its flank [z, half width, y]: down the side of the pad, round the hollow for the leg, up the back of the seat, along the tail
const EDGE = at([[-720, 90, 772], [-620, 97, 767], [-560, 98, 764], [-450, 101, 758], [-337, 104, 748], [-325, 114, 700], [-310, 142, 600], [-290, 172, 500], [-275, 186, 450], [-250, 198, 405], [-200, 203, 388], [-130, 198, 405], [-100, 188, 445], [-75, 176, 500], [-45, 157, 548], [0, 151, 564], [100, 146, 598], [200, 141, 632], [300, 136, 667], [388, 128, 698]]);
/** the same edge as if there were no hollow for the leg: the flank bulges after this one, and the hollow is only cut out of it */
const FULL = at([[-720, 90, 772], [-450, 101, 758], [-337, 104, 748], [-200, 118, 690], [-100, 126, 645], [-45, 134, 615], [20, 145, 588], [100, 146, 598], [200, 141, 632], [300, 136, 667], [388, 128, 698]]);
const WIDE = at([[-720, 284], [-620, 285], [-560, 281], [-500, 268], [-400, 245], [-300, 226], [-200, 216], [-100, 212], [0, 215], [100, 221], [200, 230], [300, 242], [400, 255], [510, 264]]);
const FOOT = at([[-720, 96], [-620, 93], [-580, 93], [-560, 102], [-530, 113], [-500, 123], [-400, 132], [-300, 136], [-200, 133], [-100, 126], [0, 117], [100, 106], [200, 93], [300, 80], [350, 72], [400, 63], [440, 55], [475, 50], [505, 60]]);
/** the flank at a height: z along its upper edge, y as it is. Its front end leans with the gap */
const lean = (z) => Math.max(0, Math.min(1, (z - 120) / 268)), under = (z) => FOOT(z + lean(z) ** 2 * 112)[0];
function skin(z, y) {
  const [ex, ey] = EDGE(z), y1 = under(z), zz = z + lean(z) ** 2 * 116 * (1 - Math.max(0, (y - y1) / (ey - y1)) ** 1.35), w = WIDE(zz)[0], ym = 262, [fx, fy] = FULL(z), up = (Y) => Math.max(0, (Y - ym) / (fy - ym)), dn = Math.max(0, (ym - y) / (ym - y1)), X = (Y) => w - (w - fx) * up(Y) ** 1.55;
  return [y > ym ? X(y) + (ex - X(ey)) * Math.min(1, (y - ym) / (ey - ym)) ** 5 : w - 40 * dn ** 2.6 - 4 * dn, y, zz];
}
/** b 0 = its upper edge .. 1 = the edge underneath */
const flank = (z, b) => { const ey = EDGE(z)[1]; return skin(z, ey + (under(z) - ey) * b); };
/** behind, it ends on a circle under the ring of light, so that nothing of it stands in the open wheel */
const cut = (z, b) => { if (z >= -520) return flank(z, b); const y = flank(z, b)[1], e = Math.max(-700, AR[0] + Math.sqrt(Math.max(0, 296 ** 2 - (y - AR[1]) ** 2))); return flank(-520 + ((z + 520) / -180) * (e + 520), b); };
/** what lies on the flank (lights, seams, the pod) is given by z and y as measured */
function on(z, y, lift = 0) { let s = z; for (let i = 0; i < 9; i++) s = Math.min(388, s + (z - skin(s, y)[2]) * 0.8); return [skin(s, y)[0] + lift, y, z]; }

/** one ray of a cowl: from the lip of the ring out to the outline */
const ray = ([oz, oy], [z, y, x], open) => { const dz = z - oz, dy = y - oy, R = Math.hypot(dz, dy), c = dz / R, s = dy / R, P = (px, r) => [px, Math.max(74, oy + s * r), oz + c * r], r3 = Math.min(R - 20, 402);
  if (open === 2) { const st = (t) => 319 + (R - 319) * t; return [P(288, 318), P(294, mix(318, R, 0.12)), P(mix(294, x, 0.2), st(0.38)), P(mix(294, x, 0.48), st(0.64)), P(mix(294, x, 0.78), st(0.85)), P(x, R)]; }
  const r4 = r3 + (R - r3) * 0.62, x4 = R > 425 ? mix(248, x, 0.55) : 178; return [P(287, 318), P(295, 336), P(287, mix(336, r3, 0.55)), P(250, r3), P(x4, R > 425 ? r4 : R - 3), P(Math.min(x, x4 - 6), R)]; };
/** the machine as a drawing of light (render/entrance.js): its outline, its ridges, some ribs across it, and the two rings. [{ p: points in metres, w: how strong }] */
export function wire() {
  const out = [], line = (P, w = 0.55, both = true) => { const p = P.map(mm); out.push({ p, w }); if (both) out.push({ p: p.map(([x, y, z]) => [-x, y, z]), w }); }, seq = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => a + ((b - a) * i) / n), round = ([z, y], r, x, w, n) => line(seq(0, Math.PI * 2, n).map((a) => [x, y + Math.cos(a) * r, z + Math.sin(a) * r]), w);
  for (const A of [AF, AR]) { round(A, 290, 268, 1.5, 44); round(A, 245, 200, 0.4, 30); }
  line(NOSE.map(([z, y, x]) => [x + 4, y, z]), 0.95); line(TAILC.map(([z, y, x]) => [x + 4, y, z]), 0.95); line(HOOD.map(([z, , , y]) => [0, y + 4, z]), 0.8, false); line([[-337, 748], [-600, 766], [-900, 782], [-1056, 792]].map(([z, y]) => [0, y + 4, z]), 0.8, false);
  line(seq(-700, 388, 26).map((z) => { const [x, y] = cut(z, 0); return [x + 4, y + 2, z]; }), 0.95); line(seq(-700, 388, 18).map((z) => { const p = cut(z, 1); return [p[0] + 3, p[1], p[2]]; }), 0.9); line(seq(-680, 380, 16).map((z) => { const p = cut(z, 0.5); return [p[0] + 4, p[1], p[2]]; }), 0.5);
  for (const z of [-640, -500, -400, -300, -200, -100, 0, 100, 200, 300, 380]) line(seq(0, 1, 5).map((b) => { const p = cut(z, b); return [p[0] + 4, p[1], p[2]]; }), 0.42);
  const rib = (T, O, i, open) => { const r = ray(O, T[i], open); line(r.slice(1).map(([x, y, z]) => [x + 4, y, z]), 0.42); }; for (let i = 1; i < NOSE.length - 1; i += 2) rib(NOSE, AF, i, i > 18 ? 2 : 1); for (let i = 1; i < TAILC.length - 1; i += 2) rib(TAILC, AR, i, 1);
  for (const [z, x, , y] of HOOD) line([[-x, y - 4, z], [0, y + 3, z], [x, y - 4, z]], 0.4, false); return out;
}
function build(q, K) {
  const { Mesh, hi, lin, TAU, mix, clamp, tube, body, pair, plate, rider, whole, PAINT, STRIPE, TRIM, RUBBER, METAL, HEAD, TAIL, DRL, LENS, LINE, RIM, CALIPER } = K, m = new Mesh(), glass = new Mesh();
  /** a smooth skin through rows of points; na, nb = how many steps between two of them */
  const loft = (rows, slot, na, nb, M = m, lift = 0) => { const R = rows.length - 1, C = rows[0].length - 1, P = (i, j) => { const r = rows[clamp(i, 0, R)], a = r[clamp(j, 0, C)]; return a; }, ends = (p, a, b) => (p ? p : a.map((v, k) => 2 * v - b[k]));
    const row = (i, v) => { const j = Math.min(C - 1, Math.max(0, Math.floor(v))), t = v - j, b = P(i, j), c = P(i, j + 1), a = ends(j > 0 && P(i, j - 1), b, c), d = ends(j < C - 1 && P(i, j + 2), c, b); return b.map((_, k) => cr(a[k], b[k], c[k], d[k], t)); };
    return M.surf((u, v) => { const i = Math.min(R - 1, Math.max(0, Math.floor(u))), t = u - i, b = row(i, v), c = row(i + 1, v), a = i > 0 ? row(i - 1, v) : b.map((x, k) => 2 * x - c[k]), d = i < R - 1 ? row(i + 2, v) : c.map((x, k) => 2 * x - b[k]); return mm(b.map((_, k) => cr(a[k], b[k], c[k], d[k], t))); }, lin(0, R, R * na + 1), lin(0, C, C * nb + 1), slot, lift); };
  const A = hi ? 3 : 1, B = hi ? 3 : 1;
  pair(m, () => {
    // ---- the two cowls and what belongs to them: side, crown, a fold where the front one ends at the gap
    const F = NOSE.map((p, i) => ray(AF, p, i > 18 ? 2 : 1)), T = TAILC.map((p) => ray(AR, p, 1)); // the skin of the side runs on into the hood
    loft(F.map((r) => r.slice(0, 4)), PAINT, A, hi ? 2 : 1); loft(F.map((r) => r.slice(3)), PAINT, A, B); loft(T.map((r) => r.slice(0, 4)), PAINT, A, hi ? 2 : 1); loft(T.map((r) => r.slice(3)), PAINT, A, B);
    loft(F.slice(18, 26).map((r) => { const e = r[5]; return [e, [e[0] - 26, e[1], e[2] + 3]]; }), TRIM, A, 1); loft(F.slice(0, 13).map((r) => { const e = r[5]; return [e, [e[0] + 1, AF[1] + (e[1] - AF[1]) * 0.955, AF[0] + (e[2] - AF[0]) * 0.955]]; }), TRIM, A, 1);
    // ---- the flank, its lower edge and the floor
    const zs = hi ? lin(-700, 388, 54) : lin(-700, 388, 26), bs = hi ? [0, 0.03, 0.1, 0.2, 0.32, 0.45, 0.58, 0.7, 0.8, 0.88, 0.94, 0.98, 1] : [0, 0.12, 0.35, 0.6, 0.85, 1]; for (const z of [-337, -325, -310, -290, -275, -250, -200, -130, -100, -75, -45]) if (hi) zs.push(z); zs.sort((a, b) => a - b);
    m.surf((z, b) => mm(cut(z, b)), zs, bs, PAINT); m.surf((z, t) => { const p = cut(z, 1); return mm([p[0] * (1 - t), p[1] + 6 * t, p[2]]); }, zs, [0, 1], TRIM); m.surf((b, t) => { const p = flank(388, b); return mm([p[0] - 30 * t, p[1], p[2]]); }, lin(0, 1, hi ? 14 : 5), [0, 1], TRIM);
  });
  // ---- the hood between the two ridges: a dome in the middle that is highest where the screen would be, open at the front over the tyre
  loft(HOOD.map(([z, x, y, c]) => [[-x, y, z], [-x * 0.55, mix(y, c, 0.7) - 5, z], [0, c, z + (z > 900 ? 6 : 0)], [x * 0.55, mix(y, c, 0.7) - 5, z], [x, y, z]]), PAINT, A, B);
  loft(HOOD.slice(2).map(([z, x, y, c]) => [[-x * 0.5, mix(y, c, 0.72) - 2.5, z], [0, c + 2.5, z], [x * 0.5, mix(y, c, 0.72) - 2.5, z]]), LENS, A, B); // a pane let into it
  // ---- the tail: a flat ridge that runs back over the rear cowl and ends in a square cut
  const DECK = [[-337, 104, 748], [-450, 101, 758], [-600, 96, 766], [-750, 88, 774], [-900, 74, 782], [-1000, 60, 788], [-1056, 48, 792]];
  loft(DECK.map(([z, x, y]) => [[-x, y - 4, z], [-x * 0.8, y, z], [0, y, z], [x * 0.8, y, z], [x, y - 4, z]]), PAINT, A, 2); pair(m, () => loft(DECK.slice(2).map(([z, x, y]) => [[x, y - 4, z], [x + 22, y - 34, z - (z < -1000 ? 4 : 0)], [x + 58, y - 92, z + (z < -1000 ? -8 : 0)]]), PAINT, A, B));
  m.surf((u, v) => mm([u * mix(48, 74, v), mix(792, 742, v), mix(-1056, -1062, v)]), [-1, 0, 1], [0, 1], TRIM);
  // ---- the seat: leather that hangs over both sides of the hollow, and the long pad he lies on
  const SEAT = [[-331, 747], [-318, 738], [-303, 705], [-284, 650], [-260, 612], [-225, 587], [-180, 571], [-130, 567], [-70, 571], [-20, 583], [50, 610], [150, 649], [250, 686], [330, 711], [362, 715], [388, 702]];
  loft(SEAT.map(([z, y]) => { const [ex, ey] = EDGE(z), d = y - ey, o = clamp((d - 40) / 110, 0, 1), half = [0, 1, 2].map((i) => [ex * [0.42, 0.78 - 0.04 * o, 0.97 - 0.03 * o][i], y - [1 + 3 * o, 8 + 26 * o, Math.min(26, 10 + d * 0.3) + 62 * o][i], z]), out = [ex + (d > 40 ? 3 : 0), ey + 2, z], mid = [ex + 2 - (d < 40 ? 6 : 0), mix(y - 14 - 62 * o, ey, 0.5), z]; const side = [...half, mid, out]; return [...side.slice().reverse().map(([x, a, b]) => [-x, a, b]), [0, y, z], ...side]; }), RUBBER, hi ? 3 : 1, hi ? 3 : 1);
  if (hi) { const top = at(SEAT); for (const z0 of [90, 185, 280]) for (const s of [-1, 1]) m.surf((t, u) => { const z = z0 + 62 * t + (u - 0.5) * 4; return mm([s * t * 0.7 * EDGE(z)[0], top(z)[0] - 6.5 * t * t + 1.5, z]); }, lin(0, 1, 5), s > 0 ? [0, 1] : [1, 0], TRIM); } // its stitching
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
  const man = rider({ ...POSE, suit: (r, P) => suit(r, P, K) }, HANG);
  return whole({ m, bars: (b) => bars(b, K), glass, man, L: 2.59, W: 0.59, turn: 0.1, broad: [0.289, 0.046], heel: 0.045, wheels: [{ geo: wheel(RF, 0.226), z: -0.902, R: RF, w: 0.226 }, { geo: wheel(RR, 0.245), z: 0.9, R: RR, w: 0.245 }],
    lamps: { halo: 0.35, head: [[0, 0.735, -1.0]], tail: [[0, 0.766, 1.07]], pipe: [[0, 0.44, 1.3]], band: [0.154, 0.13, 0.62, 1.28] }, view: { back: 0.35, up: -0.05, hood: [0.66, 1.06], show: 4.9, aim: 0.56, box: [1.2, 0.46] }, trail: 'ribbon' });
}

const polar = (T, [oz, oy]) => { const L = T.map(([z, y]) => [Math.atan2(y - oy, z - oz), Math.hypot(z - oz, y - oy)]); return L; };
const crown = (T, O) => { const L = polar(T, O).map(([a, r]) => [O === AR && a < -1.2 && a > -1.6 ? a : a, r]); return (a, x, lift = 3) => { let i = 0; while (i < L.length - 2 && (L[i + 1][0] - L[i][0]) * (a - L[i + 1][0]) > 0) i++; const t = Math.min(1, Math.max(0, (a - L[i][0]) / (L[i + 1][0] - L[i][0] || 1))), r = L[i][1] + (L[i + 1][1] - L[i][1]) * t - 3 * Math.min(1, x / 170) + lift; return [x, O[1] + Math.sin(a) * r, O[0] + Math.cos(a) * r]; }; };
const front = crown(NOSE.slice(0, 13), AF), RT = TAILC.slice(0, 13).map(([z, y]) => [-1800 - z, y]), back0 = crown(RT, AR), back = (a, x, lift) => { const [X, Y, Z] = back0(a, x, lift); return [X, Y, -1800 - Z]; }; // the rear one is read turned round, so that both start at the foot and go up

/** everything that lies on the skin: rings and lines of light, seams, the drive under glass, lamps, pegs, the neck, the underside */
function detail({ m, glass }, { hi, lin, TAU, mix, clamp, tube, pair, plate, PAINT, TRIM, RUBBER, METAL, HEAD, TAIL, DRL, LENS, LINE, RIM }) {
  const strip = (f, n, slot, M = m) => M.surf((t, u) => mm(f(t, u)), lin(0, 1, hi ? n : Math.ceil(n / 3) + 1), [0, 1], slot), path = (P) => { const L = [0]; for (let i = 1; i < P.length; i++) L.push(L[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1])); return (t) => { const d = clamp(t, 0, 1) * L[L.length - 1]; let i = 0; while (i < P.length - 2 && d > L[i + 1]) i++; const k = (d - L[i]) / (L[i + 1] - L[i]); return [mix(P[i][0], P[i + 1][0], k), mix(P[i][1], P[i + 1][1], k)]; }; };
  /** a point on the side of a cowl: angle from ahead, how far from the axle. It lies on the skin and stops short of the outline */
  const side = (O, a, q, lift = 1.5) => { const T = O === AF ? NOSE.slice(0, 19) : TAILC, g = (i) => { let d = Math.atan2(T[i][1] - O[1], T[i][0] - O[0]) - a; d -= TAU * Math.round(d / TAU); return d; }; let i = 0; while (i < T.length - 2 && !(g(i) * g(i + 1) <= 0 && Math.abs(g(i) - g(i + 1)) < 1)) i++; const t = clamp(g(i) / (g(i) - g(i + 1) || 1), 0, 1), E = T[i].map((v, k) => mix(v, T[i + 1][k], t)), R = ray(O, E, 1), rr = R.map((p) => Math.hypot(p[1] - O[1], p[2] - O[0])); const w = Math.min(q, rr[5] - 14); let j = 0; while (j < 4 && w > rr[j + 1]) j++; const lo = j < 3 ? 0 : 3, hi1 = j < 3 ? 3 : 5, far = (p, q) => p.map((v, n) => 2 * v - q[n]), P0 = j > lo ? [...R[j - 1], rr[j - 1]] : far([...R[j], rr[j]], [...R[j + 1], rr[j + 1]]), P3 = j + 1 < hi1 ? [...R[j + 2], rr[j + 2]] : far([...R[j + 1], rr[j + 1]], [...R[j], rr[j]]), S = (n, k) => cr(P0[n], n > 2 ? rr[j] : R[j][n], n > 2 ? rr[j + 1] : R[j + 1][n], P3[n], k); let k0 = 0, k1 = 1; for (let n = 0; n < 14; n++) { const k = (k0 + k1) / 2; if (S(3, k) < w) k0 = k; else k1 = k; } return mm([S(0, k0) + lift, O[1] + Math.sin(a) * w, O[0] + Math.cos(a) * w]); };
  const arcs = (O, a0, a1, q, w = 1.8, slot = TRIM) => m.surf((a, k) => side(O, a, q + (k - 0.5) * 2 * w, 0.9), lin(a0, a1, hi ? Math.ceil(Math.abs(a1 - a0) * 14) + 1 : 6), [0, 1], slot), spoke = (O, a, q0, q1, w = 0.005, slot = TRIM) => m.surf((q, k) => side(O, a + (k - 0.5) * 2 * w, q, 0.9), lin(q0, q1, 5), [0, 1], slot);
  /** a band between two lines on the flank, both given as measured */
  const band = (A, B, n, slot, lift = 3, t0 = 0, t1 = 1) => { const a = path(A), b = path(B); strip((t, u) => { const k = mix(t0, t1, t), p = a(k), q = b(k); return on(mix(p[0], q[0], u), mix(p[1], q[1], u), lift); }, n, slot); };
  const seam = (P, w = 2.5, slot = RUBBER, lift = 1.2, n = 24) => { const a = path(P); strip((t, u) => { const p = a(t), q = a(Math.min(1, t + 0.01)), r = a(Math.max(0, t - 0.01)), l = Math.hypot(q[0] - r[0], q[1] - r[1]) || 1, k = (u - 0.5) * 2 * w; return on(p[0] - ((q[1] - r[1]) / l) * k, p[1] + ((q[0] - r[0]) / l) * k, lift); }, n, slot); };
  pair(m, () => {
    // ---- the rings: a flat tube of light sunk between two dark edges
    for (const [oz, oy] of [AF, AR]) { const R = (r0, r1, x0, x1, slot) => m.surf((k, a) => mm([mix(x0, x1, k), oy + Math.cos(a) * mix(r0, r1, k), oz + Math.sin(a) * mix(r0, r1, k)]), [0, 1], lin(0, TAU, hi ? 65 : 29), slot);
      R(262, 266, 280, 290, TRIM); R(266, 273, 289, 291, LINE + 0.2); R(273, 284, 291, 292, LINE); R(284, 294, 292, 292, LINE + 0.335); R(294, 306, 292, 291, LINE); R(306, 313, 291, 289, LINE + 0.2); R(313, 319, 291, 288, TRIM); if (hi) R(262, 262, 280, 262, RIM); }
    // ---- the crescent behind the rider and the line that runs forward from the hollow and down the front of the body. Each is cut where a panel ends
    const C0 = [[-392, 752], [-450, 741], [-500, 718], [-540, 690], [-562, 660], [-561, 625], [-542, 594], [-500, 562], [-450, 538], [-400, 519], [-350, 505], [-297, 492]], C1 = [[-352, 746], [-400, 730], [-450, 705], [-480, 680], [-496, 655], [-491, 626], [-471, 600], [-440, 575], [-400, 552], [-370, 538], [-335, 525], [-302, 514]];
    band(C0, C1, 34, LINE, 3, 0.03, 0.66); band(C0, C1, 14, LINE, 3, 0.685, 1);
    const L0 = [[-50, 511], [100, 509], [200, 502], [260, 490], [320, 466], [370, 428], [400, 392], [420, 350], [441, 270], [456, 180], [467, 92]], L1 = [[-50, 489], [100, 487], [180, 478], [250, 455], [300, 425], [332, 388], [355, 340], [370, 290], [384, 200], [394, 140], [400, 94]];
    band(L0, L1, 44, LINE, 3, 0, 0.8); band(L0, L1, 10, LINE, 3, 0.82, 1);
    band(C0.map((p, i) => [mix(p[0], C1[i][0], 0.36), mix(p[1], C1[i][1], 0.36)]), C0.map((p, i) => [mix(p[0], C1[i][0], 0.64), mix(p[1], C1[i][1], 0.64)]), 34, LINE + 0.335, 4, 0.05, 0.64); band(L0.map((p, i) => [mix(p[0], L1[i][0], 0.36), mix(p[1], L1[i][1], 0.36)]), L0.map((p, i) => [mix(p[0], L1[i][0], 0.64), mix(p[1], L1[i][1], 0.64)]), 44, LINE + 0.335, 4, 0.01, 0.79);
    if (hi) { seam(C0.map(([z, y]) => [z - 14, y])); seam(L0.map(([z, y], i) => [z + (i > 3 ? 13 : 0), y + (i < 6 ? 12 : 4)])); }
    // ---- seams
    seam([[-575, 368], [-400, 358], [-250, 345], [-92, 334]], 2.5); seam([[-600, 178], [-420, 205], [-200, 206], [60, 180], [240, 160]], 2); seam([[270, 640], [300, 606], [330, 596], [395, 594]], 2);
    for (const y of hi ? [352, 374] : []) strip((t, u) => [293 - 6 * t, y + 3 * (u - 0.5), 584 - 72 * t], 2, RUBBER);
    if (hi) { arcs(AF, -0.5, 2.05, 355); spoke(AF, -0.5, 345, 384); spoke(AF, 0.62, 355, 384); spoke(AF, 0.02, 345, 384); spoke(AF, 0.07, 345, 384); arcs(AF, 0.7, 1.15, 366, 3, LINE); arcs(AR, 1.0, 3.75, 355); spoke(AR, 3.12, 345, 392); spoke(AR, 3.75, 345, 392); spoke(AR, 2.35, 355, 392); arcs(AR, 2.45, 2.95, 368, 3, LINE); spoke(AR, 1.0, 345, 392); }
    // ---- the hood: a thin light along each ridge
    strip((t, u) => { const z = mix(500, 930, t), i = HOOD.findIndex((h) => h[0] > z), [A0, B0] = [HOOD[i - 1], HOOD[i]], k = (z - A0[0]) / (B0[0] - A0[0]); return [mix(A0[1], B0[1], k) - 12 - 5 * u, mix(A0[2], B0[2], k) + 3.5, z]; }, 16, LINE);
    // ---- the drive: a drum under a pane, in an oval cut into the flank
    const oval = (a, r) => { const c = Math.cos(a), s = Math.sin(a), e = 0.72; return [119 + Math.sign(c) * Math.abs(c) ** e * 208 * r, 340 + Math.sign(s) * Math.abs(s) ** e * 121 * r]; }, na = hi ? 49 : 21;
    m.surf((a, k) => { const [z, y] = oval(a, mix(1, 0.965, k)); return mm(on(z, y, mix(1, 7, k))); }, lin(0, TAU, na), [0, 1], METAL); m.surf((a, k) => { const [z, y] = oval(a, mix(0.965, 0.93, k)); return mm(on(z, y, mix(7, 1, k))); }, lin(0, TAU, na), [0, 1], TRIM);
    /** a dome of black glass with what is moulded in it: long ribs that run with the machine, two straps across them in front */
    const bump = (d, w) => { const t = clamp(1 - Math.abs(d) / w, 0, 1); return t * t * (3 - 2 * t); }, rib = (z, v) => { let h = 0; for (let k = 0; k < 4; k++) h = Math.max(h, bump(v - 0.82 + k * 0.16, 0.08) * 12 * Math.sqrt(clamp((z + 66 - k * 6) / 34, 0, 1) * clamp((166 - z) / 18, 0, 1))); for (const c of [190, 222]) h = Math.max(h, bump(z - c, 15) * 10 * clamp((0.36 - Math.abs(v - 0.55)) / 0.1, 0, 1)); return h; };
    m.surf((v, z) => { const c = clamp(1 - Math.abs((z - 119) / 208) ** 2.6, 0, 1) ** 0.38, e = clamp(4 * v * (1 - v), 0, 1) * clamp(c * 1.2, 0, 1); return mm(on(z, 340 + 117 * c * (2 * v - 1) + 4 * Math.sin(z / 46) * e, 3 + 20 * Math.sqrt(e) + (hi ? rib(z, v) * Math.min(1, e * 2) : 0))); }, hi ? [0, 0.02, 0.08, 0.16, 0.22, 0.26, 0.29, 0.32, 0.36, 0.4, 0.43, 0.46, 0.5, 0.54, 0.57, 0.6, 0.64, 0.68, 0.72, 0.76, 0.8, 0.84, 0.88, 0.94, 0.98, 1] : lin(0, 1, 5), hi ? [-88, -80, -66, -50, -30, 0, 40, 80, 120, 146, 158, 168, 179, 190, 201, 211, 222, 233, 250, 278, 302, 318, 326] : [-88, -40, 50, 150, 250, 326], LENS);
    // ---- the vent low down at the front
    m.surf((t, u) => mm(on(mix(mix(245, 278, u), 392, t), mix(156, 106, u) - (1 - u) * 14 * t, 2)), [0, 0.5, 1], [0, 0.5, 1], RUBBER); if (hi) for (let k = 0; k < 9; k++) m.surf((t, u) => mm(on(262 + k * 15 + 14 * u + 5 * t, mix(152 - k * 1.6, 108, u), 3.4)), [0, 1], [0, 1], METAL);
    // ---- the nose: a pane of light on each side of the bare tyre, in a metal frame
    const pane = (a0, a1, x0, x1, slot, lift, n = 14) => strip((t, u) => front(mix(a0, a1, t), mix(x0, x1, u), lift), n, slot), TOP = 0.56, LOW = -0.68;
    for (const [a, b] of [[LOW + 0.05, -0.02], [0.02, TOP - 0.05]]) { pane(a, b, 104, 112, LINE + 0.2, 4); pane(a, b, 112, 124, LINE, 4.5); pane(a, b, 124, 140, LINE + 0.335, 5); pane(a, b, 140, 152, LINE, 4.5); pane(a, b, 152, 160, LINE + 0.2, 4); } pane(LOW, TOP, 166, 175, METAL, 6); pane(LOW, TOP, 98, 101, METAL, 5); pane(TOP - 0.022, TOP, 76, 175, METAL, 6, 2); pane(LOW, LOW + 0.022, 62, 175, METAL, 6, 2); pane(-0.86, LOW, 62, 70, METAL, 5, 6);
    // ---- under the edge of the hood: the lamps that light the road
    { const bar = (x0, x1, y0, y1, d, slot) => m.surf((t, u) => mm([mix(x0, x1, t), mix(y0, y1, u) - 5 * t * t, 992 + d - 20 * t * t]), hi ? [0, 0.35, 0.7, 1] : [0, 1], [0, 1], slot); bar(0, 80, 768, 738, 0, TRIM); bar(7, 72, 763, 745, 1.5, METAL); bar(9, 70, 761, 747, 2.5, DRL); bar(14, 65, 757, 751, 3.5, HEAD); }
    // ---- behind: one line of light down each side of the cowl, a thin one beside it, and the seam between
    const rl = (a0, a1, x0, x1, slot, lift = 3, n = 22) => strip((t, u) => { const a = mix(a0, a1, t); return back(a, mix(x0, x1, u) - 46 * clamp((a - 0.86) / 0.28, 0, 1), lift); }, n, slot);
    rl(-0.62, 1.16, 143, 149, LINE, 4, 21); rl(-0.62, 1.16, 149, 158, LINE + 0.335, 4.5, 21); rl(-0.62, 1.16, 158, 164, LINE, 4, 21); rl(-0.62, 0.86, 128, 132, RUBBER); rl(-0.5, 0.5, 176, 180, LINE, 3); rl(-0.66, 1.2, 137, 143, TRIM, 6, 21); rl(-0.66, 1.2, 164, 170, TRIM, 6, 26);
    if (hi) for (let k = 0; k < 7; k++) rl(-0.42 + k * 0.045, -0.4 + k * 0.045, 24, 104, RUBBER, 2, 2); rl(-0.62, 1.0, 0, 3, RUBBER, 2);
    strip((t, u) => back(mix(0.24, 0.3, u), mix(0, 100, t), 4), 5, TAIL); strip((t, u) => back(mix(0.22, 0.24, u), mix(0, 104, t), 5), 5, TRIM);
    // ---- the tail's square end carries the rear lamp
    strip((t, u) => [mix(0, 46, t), mix(782, 768, u), -1062 - 2 * u], 3, TAIL); strip((t, u) => [mix(0, 34, t), mix(760, 756, u), -1064], 3, TAIL);
    // ---- feet: a peg out of the flank just ahead of the ring. He lies, so the ball of his foot pushes back against it
    m.cyl(0.264, PEG[0], PEG[1], 0.026, 0.02, 0.03, METAL, 'x', hi ? 20 : 8); m.cyl(0.317, PEG[0], PEG[1], 0.012, 0.012, 0.088, RUBBER, 'x', hi ? 14 : 7); m.cyl(0.364, PEG[0], PEG[1], 0.015, 0.015, 0.008, METAL, 'x', hi ? 14 : 7);
    if (hi) { for (const [z, y] of [[-1250, 462], [1246, 462], [-640, 560], [640, 560], [500, 130], [480, 84]]) { const O = z > 0 ? AF : AR, r = Math.hypot(z - O[0], y - O[1]); if (r > 330 && r < 460) m.cyl(0.262, y / 1000, -z / 1000, 0.006, 0.006, 0.05, METAL, 'x', 8); } }
  });
  // the foot of the tyre behind, pressed flat where the weight stands on it: one closed piece from wall to wall
  { const S = [[-119, 326], [-122, 352], [-118, 372], [-98, 385], [-60, 394], [60, 394], [98, 385], [118, 372], [122, 352], [119, 326]]; m.surf((a, i) => { const j = clamp(Math.floor(i), 0, S.length - 2), k = i - j, q = mix(S[j][1], S[j + 1][1], k); return mm([mix(S[j][0], S[j + 1][0], k), Math.max(1, 374 - Math.cos(a) * q), -884 + Math.sin(a) * q]); }, lin(-0.86, 0.86, hi ? 27 : 9), hi ? lin(0, 9, 10) : [0, 2, 4, 5, 7, 9], RUBBER); }
  // ---- inside the gap: the neck the front swings on, with a line of light down it; and the floor
  m.surf((t, a) => { const [z, y] = [mix(400, 490, t), mix(705, 90, t)], w = mix(96, 226, Math.min(1, t * 1.7)); return mm([Math.sin(a) * w, y, z + Math.cos(a) * 46]); }, lin(0, 1, hi ? 6 : 4), lin(0, TAU, hi ? 13 : 9), TRIM);
  pair(m, () => strip((t, u) => { const y = mix(664, 500, t); return [mix(134, 206, t) + 10, y + (t > 0.45 && t < 0.55 ? 0 : 0), mix(420, 462, t) - 8 + 18 * u]; }, 5, LINE));
  if (hi) for (const z of [-420, -240, -60, 120]) m.surf((t, u) => mm([mix(-150, 150, u), FOOT(z)[0] - 1, z + 60 * t]), [0, 1], [0, 1], RUBBER);
}

/**
 * How he lies on it: man and machine are one line. The joints as kit.js wants them (metres, forward is minus, the road is y = 0): [y, z] on the middle line, [x, y, z] on his right side.
 * Hips in the hollow of the seat, chest along the pad, head up and looking down the road, elbows in front of the knees, shins back and down to pegs ahead of the rear wheel.
 * His own measures: hip to knee 0.445, knee to ankle 0.43, shoulder to elbow 0.30, elbow to wrist 0.265, hip to neck 0.55 (test/bikes.test.mjs holds them). Everything he wears is drawn from these joints: another pose needs nothing else
 */
export const POSE = { hip: [0.7, 0.24], chest: [0.75, -0.02], neck: [0.777, -0.295], head: { y: 0.888, z: -0.44, pitch: -0.08 }, shoulder: [0.19, 0.762, -0.215], elbow: [0.346, 0.557, -0.369], wrist: [0.394, 0.728, -0.566], hand: [0.405, 0.757, -0.628], knee: [0.277, 0.425, -0.066], ankle: [0.292, 0.285, 0.345], toe: [0.324, 0.141, 0.479], hips: 0.1 };
/** where the ball of his foot rests [y, z] */
const PEG = [0.232, 0.482];
/** how far he hangs off at full lean, metres (kit.js) */
const HANG = { hip: 0.045, chest: 0.13, head: 0.17, drop: 0.008, knee: 0.1, out: 0, bones: true };

/** his suit: black like the machine and quiet, and a few thin lines of light that run with the body. Each function draws one part of him from the joints in P */
function suit(r, P, { hi, lin, mix, clamp, pipe, tube, TAU, PAINT, TRIM, RUBBER, LENS, CLOTH: BLACK, LINE }) {
  const CLOTH = BLACK + 0.335, n = (a, b) => (hi ? a : b), { hip: H, chest: T, neck: N, shoulder: S, elbow: E, wrist: W, hand: G, knee: J, ankle: A, toe: F } = P, sub = (a, b) => a.map((v, i) => v - b[i]), add = (a, b, k = 1) => a.map((v, i) => v + b[i] * k), unit = (a) => { const l = Math.hypot(...a) || 1; return a.map((v) => v / l); }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  // ---- the spine: one arch through hip, chest and neck. bow(t, d) = d metres out of his back at t (0 the hip, 1 the neck)
  const Q = (t, k) => H[k] * (1 - t) * (1 - 2 * t) + T[k] * 4 * t * (1 - t) + N[k] * t * (2 * t - 1), bow = (t, d) => { const y = Q(t + 0.01, 0) - Q(t - 0.01, 0), z = Q(t + 0.01, 1) - Q(t - 0.01, 1), l = Math.hypot(y, z); return [Q(t, 0) - (z / l) * d, Q(t, 1) + (y / l) * d]; };
  /** a limb from a to b: rows [how far along, half as wide, half as deep, how far the muscle stands out in front] */
  const limb = (a, b, rows) => { const d = sub(b, a), t = unit(d), x = unit([1 - t[0] * t[0], -t[0] * t[1], -t[0] * t[2]]), u = cross(x, t); return rows.map(([k, w, h, o = 0]) => [...add(add(a, d, k), u, o), w, h]); };
  const draw = (p, slot, seg, ring, power = 1) => tube(r, p, slot, seg, ring, power);
  /** a thin line of light along points that each know which way is out */
  const light = (pts, from, to, seg, wide = n(0.0042, 0.0065)) => { const k = pts.length - 1, f = (t) => { const i = Math.min(k - 1, Math.max(0, Math.floor(t))), q = (j) => pts[clamp(j, 0, k)]; return [0, 1, 2, 3, 4, 5].map((c) => cr(q(i - 1)[c], q(i)[c], q(i + 1)[c], q(i + 2)[c], t - i)); }; r.surf((t, v) => { const p = f(t), a = f(Math.max(0, t - 0.05)), b = f(Math.min(k, t + 0.05)), o = unit(p.slice(3)), s = unit(cross(o, sub(b, a).slice(0, 3))); return [0, 1, 2].map((c) => p[c] + s[c] * v * wide + o[c] * 0.0025); }, lin(from, to, seg), [-1, 1], LINE); };
  /** points for it on the outside of a limb */
  const edge = (p, ts, a = 0) => { const f = pipe(p); return ts.map((t) => { const q = f(t, a), m = [0, 1, 2].map((c) => (f(t, 0)[c] + f(t, Math.PI)[c]) / 2); return [...q, ...unit(sub(q, m))]; }); };
  // ---- his limbs: slim, fullest where the muscle is
  const upper = limb(S, E, [[-0.16, 0.05, 0.056], [0, 0.066, 0.07], [0.2, 0.062, 0.068, 0.003], [0.52, 0.05, 0.055, 0.005], [0.82, 0.043, 0.045], [1.02, 0.04, 0.042]]), fore = limb(E, W, [[-0.02, 0.041, 0.043], [0.2, 0.046, 0.048, -0.004], [0.5, 0.041, 0.043, -0.002], [0.85, 0.031, 0.034], [1.04, 0.028, 0.031]]), cuff = limb(E, W, [[0.6, 0.0425, 0.0445], [0.63, 0.0425, 0.0445], [0.85, 0.036, 0.039], [1.08, 0.031, 0.034]]);
  const Hp = [P.hips, H[0], H[1]], thigh = limb(Hp, J, [[-0.02, 0.082, 0.08], [0.08, 0.09, 0.092], [0.25, 0.088, 0.093, 0.002], [0.52, 0.075, 0.08, 0.005], [0.78, 0.06, 0.064, 0.005], [0.94, 0.053, 0.056, 0.002], [1.03, 0.046, 0.05]]), shin = limb(J, A, [[-0.03, 0.05, 0.052], [0.12, 0.053, 0.056, -0.003], [0.3, 0.054, 0.06, -0.01], [0.56, 0.046, 0.05, -0.007], [0.8, 0.038, 0.041], [1, 0.036, 0.04]]), boot = limb(J, A, [[0.5, 0.0515, 0.057, -0.008], [0.53, 0.052, 0.057, -0.008], [0.72, 0.045, 0.049, -0.003], [0.9, 0.041, 0.046], [1.06, 0.04, 0.048, -0.004]]), foot = limb(A, F, [[-0.24, 0.026, 0.026, -0.03], [-0.12, 0.036, 0.043, -0.02], [0.1, 0.039, 0.05, -0.012], [0.36, 0.04, 0.041, -0.01], [0.68, 0.044, 0.028, -0.014], [0.92, 0.037, 0.02, -0.016], [1.02, 0.018, 0.01, -0.016]]);
  return {
    back() {
      const V = (t, w, h, d = 0) => [0, ...bow(t, d), w, h], nape = [P.head.y - 0.03, P.head.z + 0.035];
      draw([V(-0.15, 0.07, 0.035, 0.05), V(-0.08, 0.118, 0.065, 0.024), V(0.05, 0.146, 0.1), V(0.2, 0.139, 0.104, -0.006), V(0.36, 0.131, 0.108, -0.014), V(0.54, 0.147, 0.115, -0.016), V(0.72, 0.164, 0.113, -0.01), V(0.87, 0.156, 0.094), V(0.96, 0.108, 0.076), V(1.04, 0.067, 0.066), [0, mix(N[0], nape[0], 0.62), mix(N[1], nape[1], 0.62), 0.058, 0.06], [0, ...nape, 0.056, 0.058]], CLOTH, n(38, 14), n(30, 11), 0.88);
      // the plate on his back, of the same glass as the machine: from the nape over the shoulders to the ridge of the tail. [along the spine, half its width, how high, how far its sides come down]
      const L = at([[-0.31, 0.085, 0.098, 0.016], [-0.16, 0.106, 0.104, 0.03], [0, 0.132, 0.117, 0.05], [0.2, 0.139, 0.126, 0.062], [0.45, 0.143, 0.137, 0.072], [0.7, 0.16, 0.15, 0.084], [0.84, 0.142, 0.154, 0.078], [0.97, 0.084, 0.146, 0.048]]), pl = (t, a, o = 0) => { const [w, h, d] = L(t), s = Math.sin(a), c = Math.max(0, Math.cos(a)), [y, z] = bow(t, h - d * (1 - c ** 0.8) + o * c); return [Math.sign(s) * Math.abs(s) ** 0.8 * (w + o), y, z]; }, ts = lin(-0.31, 0.97, n(34, 12));
      r.surf((t, a) => pl(t, a), ts, lin(-1.57, 1.57, n(29, 11)), PAINT); r.surf((k, a) => { const p = pl(0.97, a), q = bow(0.985, 0.07); return [p[0] * (1 - 0.3 * k), mix(p[1], q[0], k), mix(p[2], q[1], k)]; }, [0, 1], lin(-1.57, 1.57, n(15, 7)), TRIM);
      for (const s of [-1, 1]) { r.surf((t, k) => { const p = pl(t, s * 1.57), q = bow(t, L(t)[1] - L(t)[2] - 0.03); return [p[0] * (1 - 0.25 * k), mix(p[1], q[0], k), mix(p[2], q[1], k)]; }, ts, [0, 1], TRIM); r.surf((t, k) => pl(t, s * (1.17 + 0.13 * k), 0.003), lin(-0.27, 0.93, n(30, 10)), [0, 1], LINE); }
      r.surf((t, k) => pl(t, k * 0.022, 0.0025), lin(0.1, 0.8, n(16, 5)), [-1, 1], LINE);
    },
    head: () => helm(r, P.head, { hi, lin, clamp, TRIM, RUBBER, LENS, LINE }),
    arm: () => r.mirrorX(() => {
      r.ball(S[0] - 0.006, S[1] - 0.002, S[2], 0.074, 0.07, 0.08, CLOTH, n(16, 8), n(10, 6)); draw(upper, CLOTH, n(18, 7), n(20, 9)); r.ball(...E, 0.0415, 0.042, 0.042, CLOTH, n(12, 7), n(8, 5)); draw(fore, CLOTH, n(14, 6), n(20, 9)); draw(cuff, TRIM, n(10, 5), n(20, 9));
      { const l = [...edge(fore, [1.1, 1.8]), ...edge(cuff, [0.6, 1.6, 2.7])]; light(edge(upper, [0.9, 1.8, 2.7, 3.7]), 0, 3, n(16, 5)); light(l, 0, 4, n(16, 5)); }
      // the hand: its back runs from the wrist to the knuckles over the grip, four fingers go round it and the thumb goes under
      const ax = [0.785, 0, 0.619], fw = [0.619, 0, -0.785], rim = (o, a, q) => [0, 1, 2].map((c) => G[c] + ax[c] * o + fw[c] * Math.cos(a) * q + (c === 1 ? Math.sin(a) * q : 0));
      if (hi) { for (let k = 0; k < 4; k++) draw([1.75, 1.0, 0.2, -0.7, -1.6, -2.3].map((a, i) => [...rim(0.031 - k * 0.0205, a, 0.03 + (i < 2 ? 0.006 : 0)), 0.0105 - 0.0005 * i, 0.0105 - 0.0005 * i]), RUBBER, 9, 7); draw([[...rim(-0.045, 2.6, 0.034), 0.014, 0.014], [...rim(-0.052, -2.6, 0.032), 0.012, 0.012], [...rim(-0.048, -1.4, 0.03), 0.01, 0.01]], RUBBER, 6, 7); }
      else r.ball(...G, 0.045, 0.036, 0.04, RUBBER, 8, 6);
      { const a = add(W, unit(sub(W, E)), -0.01), b = rim(0, 1.75, 0.036); r.surf((t, v) => { const c = Math.cos(v), s = Math.sin(v), w = mix(0.03, 0.04, clamp(t * 1.3, 0, 1)), h = mix(0.031, 0.014, clamp(t * 1.2, 0, 1)); return [0, 1, 2].map((i) => mix(a[i], b[i], t) + ax[i] * w * c + (i === 1 ? 1 : 0) * h * s + (i === 1 ? 0.012 * Math.sin(Math.PI * t) : 0)); }, lin(0, 1, n(8, 4)), lin(0, TAU, n(13, 8)), RUBBER); }
    }),
    thigh: () => r.mirrorX(() => { r.ball(P.hips - 0.004, H[0] + 0.008, H[1] - 0.008, 0.09, 0.084, 0.084, CLOTH, n(20, 8), n(12, 6)); draw(thigh, CLOTH, n(20, 7), n(24, 10)); light(edge(thigh, [0.7, 1.8, 2.9, 4, 5]), 0, 4, n(22, 6)); }),
    shin: () => r.mirrorX(() => { r.ball(...J, 0.053, 0.0545, 0.0545, CLOTH, n(16, 8), n(10, 6)); draw(shin, CLOTH, n(16, 7), n(22, 10)); draw(boot, TRIM, n(14, 5), n(22, 10)); light([...edge(shin, [1, 1.8, 2.5]), ...edge(boot, [1, 2, 3, 3.9])], 0, 6, n(24, 7)); }),
    foot: () => r.mirrorX(() => { draw(foot, TRIM, n(20, 8), n(20, 9), 0.9); }),
  };
}
/** his helmet: one smooth black shell, a band of dark glass across the face, and one line of light that runs from the brow round to the nape */
function helm(r, { y: Y, z: Z, pitch = 0 }, { hi, lin, clamp, TRIM, RUBBER, LENS, LINE }) {
  const rad = Math.PI / 180, ss = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }, co = Math.cos(pitch), si = Math.sin(pitch), n = (a, b) => (hi ? a : b);
  const jaw = (u) => -15 + 9 * ss(30, 96, Math.abs(u));
  /** u round the head from the face (0) to the nape (180), v up, both in degrees. The crown lies back over the nape, and under the visor the chin stands a little forward */
  const P = (u, v, o = 0) => { const cu = Math.cos(u * rad), su = Math.sin(u * rad), cv = Math.cos(v * rad), sv = Math.sin(v * rad), low = ss(-8, -52, v), k = 1 - 0.1 * low * ss(60, 130, Math.abs(u)), chin = 0.005 * ss(jaw(u) + 0.5, jaw(u) - 3, v) * ss(80, 40, Math.abs(u)), q = o + chin, x = (0.113 + q) * cv * su * k * (1 - 0.16 * low * Math.max(0, cu)), y = (v > 0 ? 0.113 + o : 0.126 + o) * sv, z = -((cu > 0 ? 0.139 + 0.026 * low : 0.186) + q) * cv * cu * k + 0.034 * Math.max(0, sv) ** 1.6; return [x, Y + y * co - z * si, Z + y * si + z * co]; };
  const halo = (u) => { const a = Math.abs(u); return 33 - 19 * ss(20, 110, a) - 26 * ss(95, 180, a); }, us = lin(-180, 180, n(73, 25)), brow = (u) => halo(u) - 3.5 - 5 * ss(60, 96, Math.abs(u));
  r.surf((v, u) => P(u, v), lin(90, -58, n(44, 12)), us, TRIM); r.surf((t, u) => { const p = P(u, -58), k = 1 - 0.32 * t; return [p[0] * k, p[1] + 0.02 * t, Z + (p[2] - Z) * k]; }, [0, 1], us, RUBBER);
  r.surf((t, u) => P(u, jaw(u) + (brow(u) - jaw(u)) * t, t <= 0 || t >= 1 ? 0 : 0.0032 * Math.sqrt(1 - (u / 97) ** 8)), hi ? [1, 0.99, 0.94, 0.8, 0.6, 0.4, 0.2, 0.06, 0.01, 0] : [1, 0.9, 0.5, 0.1, 0], lin(-96, 96, n(37, 11)), LENS);
  r.surf((k, u) => P(u, jaw(u) + (0.3 + k * n(1.7, 3)) * Math.sqrt(Math.max(0, 1 - (u / 90) ** 4)), 0.0042), [1, 0], lin(-90, 90, n(31, 11)), LINE + 0.27); // a faint light along the foot of the glass: you see that there is a face to it, and which way it looks
  r.surf((k, u) => P(u, halo(u) + (0.5 - k) * n(3, 5), 0.0022), [0, 1], us, LINE);
}

/** a yoke on each side takes hold of the inner rim, the grips point back from the top of it */
function bars(b, { hi, tube, pair, plate, TRIM, RUBBER, METAL, LENS, LINE, RIM }) {
  const n = hi ? 16 : 8; pair(b, () => {
    const pl = (x, P, th, slot) => plate(b, x / 1000, P.map(([z, y]) => [-z / 1000, y / 1000]), th / 1000, slot);
    pl(313, [[700, 768], [736, 754], [842, 592], [806, 578]], 20, METAL); pl(313, [[652, 736], [688, 752], [784, 548], [742, 522]], 20, METAL); pl(312, [[652, 736], [664, 768], [712, 776], [740, 750], [690, 728]], 28, METAL); pl(306, [[728, 520], [766, 506], [850, 566], [838, 612], [796, 592], [752, 562]], 26, METAL);
    tube(b, [[0.276, 0.556, -0.79, 0.02, 0.03], [0.306, 0.556, -0.79, 0.02, 0.03]], TRIM, 2, 8, 0.6); tube(b, [[0.268, 0.572, -0.845, 0.012, 0.018], [0.27, 0.51, -0.74, 0.012, 0.018]], TRIM, 3, 8, 0.6); // the shoes that hold the rim
    for (const [z, y] of [[757, 536], [824, 584], [684, 752]]) b.cyl(0.327, y / 1000, -z / 1000, 0.009, 0.009, 0.01, TRIM, 'x', n);
    tube(b, [[0.32, 0.756, -0.69, 0.014, 0.014], [0.36, 0.756, -0.662, 0.014, 0.014], [0.372, 0.756, -0.654, 0.0165, 0.0165], [0.438, 0.756, -0.602, 0.0165, 0.0165], [0.45, 0.756, -0.593, 0.014, 0.014]], RUBBER, hi ? 12 : 5, hi ? 12 : 7); tube(b, [[0.35, 0.756, -0.67, 0.021, 0.024], [0.368, 0.756, -0.657, 0.021, 0.024]], METAL, 2, hi ? 12 : 7, 0.6); b.ball(0.451, 0.756, -0.592, 0.014, 0.015, 0.012, METAL, hi ? 12 : 6, 6);
    tube(b, [[0.35, 0.766, -0.69, 0.006, 0.006], [0.385, 0.77, -0.7, 0.004, 0.008], [0.45, 0.768, -0.655, 0.004, 0.007]], METAL, hi ? 9 : 4, 6); if (hi) { tube(b, [[0.33, 0.762, -0.7, 0.004, 0.004], [0.345, 0.72, -0.755, 0.004, 0.004], [0.336, 0.63, -0.745, 0.004, 0.004], [0.3, 0.57, -0.76, 0.004, 0.004]], RUBBER, 14, 6); b.box(0.3135, 0.66, -0.735, 0.022, 0.05, 0.012, LINE, { rx: -0.45 }); }
    b.cyl(0.313, 0.802, -0.702, 0.017, 0.015, 0.04, RIM, 'y', n); b.cyl(0.313, 0.828, -0.702, 0.02, 0.02, 0.014, TRIM, 'y', n);
    // an eye that looks back, on the head of the yoke
    tube(b, [[0.32, 0.79, -0.705, 0.006, 0.008], [0.36, 0.806, -0.712, 0.006, 0.008], [0.392, 0.812, -0.715, 0.006, 0.008]], TRIM, 4, 6); b.ball(0.418, 0.814, -0.722, 0.036, 0.018, 0.032, TRIM, hi ? 16 : 8, hi ? 10 : 6); b.ball(0.418, 0.814, -0.704, 0.029, 0.0125, 0.018, LENS, hi ? 14 : 7, 6);
  });
  b.surf((x, t) => [x * 0.1, 0.752 + 0.03 * t, -0.455 - 0.075 * t], [-1, 1], [0, 1], LENS); b.surf((x, t) => [x * 0.084, 0.7615 + 0.006 * t, -0.4725 - 0.015 * t], [-1, 1], [0, 1], LINE);
}

export default {
  build, opts: { rim: '#aeb4be', smoke: 0.94 },
  sits: { own: true /* he keeps his own suit */, tank: 0.217, G: { hip: 0.045, chest: 0.13, drop: 0.008, knee: 0.1 } }, // half the width between his knees, and how far he goes off (saddle.js)
  seat: { eye: [0, 1.08, -0.2], tip: 0.2, base: [0.826, -0.82], head: [0.9, -0.72], wb: 0.1, wt: 0.13, style: 'bike', cut: 0.02, dark: -1.4, roof: 0, bike: true, clear: true },
  measure: { Z0: -1.29, Z1: 1.3, zf: -0.902, zr: 0.9, af: 0.32, ar: 0.32, ry: RF, rr: RR, sill: 0.13, hw: 0.26, ys: 0.62, yc: 0.8, edge: 0.12, low: 0.09, roof: 0.85, cz: [-0.42, 0.3], screen: [-0.8, -0.6], roofPanel: [0.35, 1.0], rail: 0.7 },
};
