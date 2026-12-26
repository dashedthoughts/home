// VEKTOR: a neon bike of black glass. Two wheels without hubs, a ring of light round each hole, and one long body between them that the rider lies in.
// All of it is drawn from measured points (millimetres; tools/review/FIGURES.md): 1.80 m between the axles, 2.59 m long, 0.59 m wide, tyres 0.76 m high.
// In the tables below z counts forwards, as you read a side view; the game's forward is minus, and mm() turns it round.
const AF = [902, 378], AR = [-900, 358], RF = 0.378, RR = 0.358, RING = [264, 315];
const mm = ([x, y, z]) => [x / 1000, y / 1000, -z / 1000];
/** a line of numbers through knots, smooth: at([[z, value, ...], ...]) (z) => values */
const at = (T) => (z) => { let i = 0; while (i < T.length - 2 && z > T[i + 1][0]) i++; const a = T[i], b = T[i + 1], t = Math.min(1, Math.max(0, (z - a[0]) / (b[0] - a[0]))); return a.slice(1).map((v, k) => v + (b[k + 1] - v) * t); };

// ---- the outline, front section: where its skin ends on each ray from the axle [z, y, half width there]. From the foot of the cowl up over the nose, back along the hood, down the gap and along the bottom
const NOSE = [[1160, 80, 60], [1190, 91, 60], [1222, 122, 66], [1256, 185, 97], [1276, 255, 97], [1287, 340, 97], [1285, 420, 97], [1272, 495, 97], [1243, 568, 94], [1200, 640, 74], [1140, 700, 70], [1066, 752, 70], [960, 771, 84], [850, 791, 100], [800, 805, 110], [720, 818, 118], [600, 817, 118], [500, 770, 115], [412, 731, 112], [440, 640, 165], [468, 550, 212], [488, 450, 243], [500, 350, 257], [508, 250, 261], [512, 160, 258], [514, 80, 250], [610, 76, 250], [720, 74, 256], [778, 74, 262]];
// ---- the hood on the middle line and at its ridges [z, half width, y of the ridge, y of the middle]
const HOOD = [[412, 112, 731, 727], [500, 115, 770, 764], [600, 118, 817, 812], [700, 118, 819, 819], [770, 113, 811, 822], [850, 100, 791, 797], [920, 90, 777, 781], [985, 82, 766, 770]];
// ---- the rear cowl the same way round: from its foot behind the tyre, up over it, down in front where the body takes over
const TAILC = [[-1160, 76, 0], [-1192, 86, 0], [-1226, 128, 0], [-1258, 200, 0], [-1284, 290, 0], [-1302, 365, 0], [-1300, 450, 0], [-1276, 540, 0], [-1241, 606, 0], [-1200, 655, 0], [-1150, 696, 0], [-1100, 722, 0], [-1040, 742, 0], [-960, 762, 0], [-870, 768, 60], [-780, 752, 120], [-700, 705, 160], [-640, 640, 180], [-594, 560, 200], [-562, 470, 220], [-548, 370, 240], [-556, 270, 250], [-580, 180, 252], [-615, 92, 250], [-700, 84, 250], [-770, 80, 256]];
// ---- the long body: the upper edge of its flank [z, half width, y]: down the side of the pad, round the hollow for the leg, up the back of the seat, along the tail
const EDGE = at([[-720, 90, 772], [-620, 97, 767], [-560, 98, 764], [-450, 101, 758], [-337, 104, 748], [-325, 114, 700], [-310, 142, 600], [-290, 172, 500], [-275, 186, 450], [-250, 198, 405], [-200, 203, 388], [-130, 198, 405], [-100, 188, 445], [-75, 176, 500], [-45, 157, 548], [0, 151, 564], [100, 146, 598], [200, 141, 632], [300, 136, 667], [388, 128, 698]]);
const WIDE = at([[-720, 284], [-620, 285], [-560, 281], [-500, 268], [-400, 245], [-300, 226], [-200, 216], [-100, 212], [0, 215], [100, 221], [200, 230], [300, 242], [400, 255], [510, 264]]);
const FOOT = at([[-720, 96], [-620, 93], [-580, 93], [-560, 102], [-530, 113], [-500, 123], [-400, 132], [-300, 136], [-200, 133], [-100, 126], [0, 117], [100, 106], [200, 93], [300, 80], [350, 72], [400, 63], [440, 55], [475, 50], [505, 60]]);
/** the flank: b 0 = its upper edge .. 1 = the edge underneath. Its front end leans with the gap */
function flank(z, b) {
  const [ex, ey] = EDGE(z), k = Math.max(0, Math.min(1, (z - 120) / 268)), f0 = z + k * k * 112, y1 = FOOT(f0)[0], y = ey + (y1 - ey) * b, zz = z + k * k * 116 * (1 - Math.max(0, 1 - b) ** 1.35), w = WIDE(zz)[0], ym = 262, up = Math.max(0, (y - ym) / Math.max(60, ey - ym)), dn = Math.max(0, (ym - y) / (ym - y1));
  const x = y > ym ? w - (w - ex) * up ** 1.55 : w - 40 * dn ** 2.6 - 4 * dn; return [x, y, zz];
}
/** the b of a height on the flank: what lies on it (lights, seams, the pod) is given by z and y as measured */
function on(z, y, lift = 0) { let q = flank(z, 0.5), s = z; for (let i = 0; i < 9; i++) { const [, ey] = EDGE(s), k = Math.max(0, Math.min(1, (s - 120) / 268)), y1 = FOOT(s + k * k * 112)[0]; q = flank(s, Math.max(0, Math.min(1, (y - ey) / (y1 - ey)))); s = Math.min(388, s + (z - q[2]) * 0.8); } return [q[0] + lift, y, z]; }

function build(q, K) {
  const { Mesh, hi, lin, TAU, mix, clamp, tube, body, pair, plate, rider, whole, PAINT, STRIPE, TRIM, RUBBER, METAL, HEAD, TAIL, DRL, LENS, LINE, RIM, CALIPER } = K, m = new Mesh(), glass = new Mesh();
  const cr = (a, b, c, d, t) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3);
  /** a smooth skin through rows of points; na, nb = how many steps between two of them */
  const loft = (rows, slot, na, nb, M = m, lift = 0) => { const R = rows.length - 1, C = rows[0].length - 1, P = (i, j) => { const r = rows[clamp(i, 0, R)], a = r[clamp(j, 0, C)]; return a; }, ends = (p, a, b) => (p ? p : a.map((v, k) => 2 * v - b[k]));
    const row = (i, v) => { const j = Math.min(C - 1, Math.max(0, Math.floor(v))), t = v - j, b = P(i, j), c = P(i, j + 1), a = ends(j > 0 && P(i, j - 1), b, c), d = ends(j < C - 1 && P(i, j + 2), c, b); return b.map((_, k) => cr(a[k], b[k], c[k], d[k], t)); };
    return M.surf((u, v) => { const i = Math.min(R - 1, Math.max(0, Math.floor(u))), t = u - i, b = row(i, v), c = row(i + 1, v), a = i > 0 ? row(i - 1, v) : b.map((x, k) => 2 * x - c[k]), d = i < R - 1 ? row(i + 2, v) : c.map((x, k) => 2 * x - b[k]); return mm(b.map((_, k) => cr(a[k], b[k], c[k], d[k], t))); }, lin(0, R, R * na + 1), lin(0, C, C * nb + 1), slot, lift); };
  const A = hi ? 3 : 1, B = hi ? 3 : 1;
  /** one ray of a cowl: from the lip of the ring out to the outline */
  const ray = ([oz, oy], [z, y, x], open) => { const dz = z - oz, dy = y - oy, R = Math.hypot(dz, dy), c = dz / R, s = dy / R, P = (px, r) => [px, Math.max(74, oy + s * r), oz + c * r], r3 = Math.min(R - 20, 402);
    if (open === 2) { const st = (t) => 319 + (R - 319) * t; return [P(288, 318), P(294, mix(318, R, 0.12)), P(mix(294, x, 0.2), st(0.38)), P(mix(294, x, 0.48), st(0.64)), P(mix(294, x, 0.78), st(0.85)), P(x, R)]; }
    const r4 = r3 + (R - r3) * 0.62, x4 = R > 425 ? mix(248, x, 0.55) : 178; return [P(287, 318), P(295, 336), P(287, mix(336, r3, 0.55)), P(250, r3), P(x4, R > 425 ? r4 : R - 3), P(Math.min(x, x4 - 6), R)]; };
  pair(m, () => {
    // ---- the two cowls and what belongs to them: side, crown, a fold where the front one ends at the gap
    const F = NOSE.map((p, i) => ray(AF, p, i > 18 ? 2 : 1)), T = TAILC.map((p) => ray(AR, p, 1)); // the skin of the side runs on into the hood
    loft(F.map((r) => r.slice(0, 4)), PAINT, A, B); loft(F.map((r) => r.slice(3)), PAINT, A, B); loft(T.map((r) => r.slice(0, 4)), PAINT, A, B); loft(T.map((r) => r.slice(3)), PAINT, A, B);
    loft(F.slice(18, 26).map((r) => { const e = r[5]; return [e, [e[0] - 26, e[1], e[2] + 3]]; }), TRIM, A, 1); loft(F.slice(0, 13).map((r) => { const e = r[5]; return [e, [e[0] + 1, AF[1] + (e[1] - AF[1]) * 0.955, AF[0] + (e[2] - AF[0]) * 0.955]]; }), TRIM, A, 1);
    // ---- the flank, its lower edge and the floor
    const zs = hi ? lin(-700, 388, 68) : lin(-700, 388, 26), bs = hi ? [0, 0.03, 0.1, 0.2, 0.32, 0.45, 0.58, 0.7, 0.8, 0.88, 0.94, 0.98, 1] : [0, 0.12, 0.35, 0.6, 0.85, 1]; for (const z of [-337, -325, -310, -290, -275, -250, -200, -130, -100, -75, -45]) if (hi) zs.push(z); zs.sort((a, b) => a - b);
    m.surf((z, b) => mm(flank(z, b)), zs, bs, PAINT); m.surf((z, t) => { const p = flank(z, 1); return mm([p[0] * (1 - t), p[1] + 6 * t, p[2]]); }, zs, [0, 1], TRIM); m.surf((b, t) => { const p = flank(388, b); return mm([p[0] - 30 * t, p[1], p[2]]); }, lin(0, 1, hi ? 14 : 5), [0, 1], TRIM);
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
  loft(SEAT.map(([z, y]) => { const [ex, ey] = EDGE(z), d = y - ey, half = [0, 0, 0].map((_, i) => [ex * [0.42, 0.78, 0.97][i], y - [1, 8, Math.min(26, 10 + d * 0.3)][i], z]), out = [ex + (d > 40 ? 3 : 0), ey + 2, z], mid = [ex + 2 - (d < 40 ? 6 : 0), mix(y - 14, ey, 0.55), z]; const side = [...half, mid, out]; return [...side.slice().reverse().map(([x, a, b]) => [-x, a, b]), [0, y, z], ...side]; }), RUBBER, hi ? 3 : 1, hi ? 3 : 1);
  const G = { m, glass }; detail(G, K);
  // ---- the wheels: a tyre as wide as the cowl lets it be, and a barrel you look through. Ring, hole and barrel have no hub, no spokes, no axle
  const wheel = (R, w) => { const g = new Mesh(), n = hi ? 52 : 26, h = w / 2;
    const S = (P, slot) => { for (let j = 0; j < P.length - 1; j++) g.surf((e, t) => [mix(P[j][0], P[j + 1][0], e), Math.cos(t) * mix(P[j][1], P[j + 1][1], e), Math.sin(t) * mix(P[j][1], P[j + 1][1], e)], [0, 1], lin(0, TAU, n + 1), slot); };
    g.surf((i, t) => { const s = Math.sin(i), c = Math.cos(i), e = 0.62; return [h * Math.sign(s) * Math.abs(s) ** e, Math.cos(t) * (R - 0.055 + 0.055 * Math.abs(c) ** 0.5 * Math.sign(c)), Math.sin(t) * (R - 0.055 + 0.055 * Math.abs(c) ** 0.5 * Math.sign(c))]; }, lin(-1.9, 1.9, hi ? 13 : 7), lin(0, TAU, n + 1), RUBBER);
    for (const s of [-1, 1]) { S([[s * 0.268, 0.262], [s * 0.262, 0.256], [s * 0.2, 0.25]], RIM); S([[s * 0.2, 0.25], [s * 0.196, 0.243]], TRIM); S([[s * 0.196, 0.243], [s * 0.13, 0.238], [s * 0.126, 0.198], [s * 0.118, 0.19]], METAL); }
    S([[-0.118, 0.19], [0.118, 0.19]], RIM);
    if (hi) for (const s of [-1, 1]) { for (let k = 0; k < 24; k++) { const a = (k / 24) * TAU; g.surf((r, t) => [s * (0.1285), Math.cos(t) * r, Math.sin(t) * r], [0.206, 0.23], lin(a, a + 0.1, 3), k % 6 ? TRIM : LINE); } for (let k = 0; k < 3; k++) { const a = (k / 3) * TAU; g.surf((x, t) => [s * x, Math.cos(t) * 0.2482, Math.sin(t) * 0.2482], [0.205, 0.255], lin(a, a + 0.42, 7), LINE); g.surf((x, t) => [s * x, Math.cos(t) * 0.2485, Math.sin(t) * 0.2485], [0.206, 0.252], lin(a + 0.6, a + 1.5, 12), TRIM); } }
    else for (const s of [-1, 1]) for (let k = 0; k < 3; k++) { const a = (k / 3) * TAU; g.surf((x, t) => [s * x, Math.cos(t) * 0.248, Math.sin(t) * 0.248], [0.205, 0.255], lin(a, a + 0.42, 4), LINE); }
    if (hi) for (let k = 0; k < 28; k++) { const a = (k / 28) * TAU; for (const s of [-1, 1]) g.surf((x, t) => [s * x, Math.cos(t + x * 0.5) * (R + 0.0008), Math.sin(t + x * 0.5) * (R + 0.0008)], [0.02, 0.085], [a, a + 0.018], TRIM); } // the tread
    return g; };
  const man = rider({ hip: [0.7, 0.225], chest: [0.785, 0.0], neck: [0.862, -0.275], head: { y: 0.945, z: -0.405, pitch: 0.06 }, shoulder: [0.185, 0.835, -0.235], elbow: [0.392, 0.705, -0.385], hand: [0.41, 0.766, -0.622], knee: [0.32, 0.366, 0.23], ankle: [0.372, 0.375, 0.665], toe: [0.392, 0.262, 0.742], hips: 0.1, back: 0.035, hump: 0, shell: (r) => shell(r, K) }, { hip: 0.06, chest: 0.13, head: 0.17, drop: 0.03, knee: 0.1 });
  return whole({ m, bars: (b) => bars(b, K), glass, man, L: 2.59, W: 0.59, turn: 0.1, broad: [0.289, 0.046], wheels: [{ geo: wheel(RF, 0.226), z: -0.902, R: RF, w: 0.226 }, { geo: wheel(RR, 0.245), z: 0.9, R: RR, w: 0.245 }],
    lamps: { halo: 0.35, head: [[0, 0.735, -1.0]], tail: [[0, 0.766, 1.07]], pipe: [[0, 0.44, 1.3]], band: [0.154, 0.13, 0.62, 1.28] }, view: { back: 0.35, up: -0.05, hood: [0.66, 1.06], show: 4.9, aim: 0.56, box: [1.2, 0.46] }, trail: 'ribbon' });
}

const polar = (T, [oz, oy]) => { const L = T.map(([z, y]) => [Math.atan2(y - oy, z - oz), Math.hypot(z - oz, y - oy)]); return L; };
const crown = (T, O) => { const L = polar(T, O).map(([a, r]) => [O === AR && a < -1.2 && a > -1.6 ? a : a, r]); return (a, x, lift = 3) => { let i = 0; while (i < L.length - 2 && (L[i + 1][0] - L[i][0]) * (a - L[i + 1][0]) > 0) i++; const t = Math.min(1, Math.max(0, (a - L[i][0]) / (L[i + 1][0] - L[i][0] || 1))), r = L[i][1] + (L[i + 1][1] - L[i][1]) * t - 3 * Math.min(1, x / 170) + lift; return [x, O[1] + Math.sin(a) * r, O[0] + Math.cos(a) * r]; }; };
const front = crown(NOSE.slice(0, 13), AF), RT = TAILC.slice(0, 13).map(([z, y]) => [-1800 - z, y]), back0 = crown(RT, AR), back = (a, x, lift) => { const [X, Y, Z] = back0(a, x, lift); return [X, Y, -1800 - Z]; }; // the rear one is read turned round, so that both start at the foot and go up

/** everything that lies on the skin: rings and lines of light, seams, the drive under glass, lamps, pegs, the neck, the underside */
function detail({ m, glass }, { hi, lin, TAU, mix, clamp, tube, pair, plate, PAINT, TRIM, RUBBER, METAL, HEAD, TAIL, DRL, LENS, LINE, RIM }) {
  const strip = (f, n, slot, M = m) => M.surf((t, u) => mm(f(t, u)), lin(0, 1, hi ? n : Math.ceil(n / 3) + 1), [0, 1], slot), path = (P) => { const L = [0]; for (let i = 1; i < P.length; i++) L.push(L[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1])); return (t) => { const d = clamp(t, 0, 1) * L[L.length - 1]; let i = 0; while (i < P.length - 2 && d > L[i + 1]) i++; const k = (d - L[i]) / (L[i + 1] - L[i]); return [mix(P[i][0], P[i + 1][0], k), mix(P[i][1], P[i + 1][1], k)]; }; };
  /** a point on the side of a cowl: angle from ahead, how far from the axle */
  const side = (O, a, q, lift = 1.5) => mm([(q < 366 ? mix(295, 287, clamp((q - 336) / 30, 0, 1)) : mix(287, 250, clamp((q - 366) / 32, 0, 1) ** 1.35)) + lift, O[1] + Math.sin(a) * q, O[0] + Math.cos(a) * q]);
  const arcs = (O, a0, a1, q, w = 1.8, slot = RUBBER) => m.surf((a, k) => side(O, a, q + (k - 0.5) * 2 * w, 1.6), lin(a0, a1, hi ? Math.ceil(Math.abs(a1 - a0) * 14) + 1 : 6), [0, 1], slot), spoke = (O, a, q0, q1, w = 0.005, slot = RUBBER) => m.surf((q, k) => side(O, a + (k - 0.5) * 2 * w, q, 1.6), lin(q0, q1, 5), [0, 1], slot);
  /** a band between two lines on the flank, both given as measured */
  const band = (A, B, n, slot, lift = 3, t0 = 0, t1 = 1) => { const a = path(A), b = path(B); strip((t, u) => { const k = mix(t0, t1, t), p = a(k), q = b(k); return on(mix(p[0], q[0], u), mix(p[1], q[1], u), lift); }, n, slot); };
  const seam = (P, w = 2.5, slot = RUBBER, lift = 1.2, n = 24) => { const a = path(P); strip((t, u) => { const p = a(t), q = a(Math.min(1, t + 0.01)), r = a(Math.max(0, t - 0.01)), l = Math.hypot(q[0] - r[0], q[1] - r[1]) || 1, k = (u - 0.5) * 2 * w; return on(p[0] - ((q[1] - r[1]) / l) * k, p[1] + ((q[0] - r[0]) / l) * k, lift); }, n, slot); };
  pair(m, () => {
    // ---- the rings: a flat tube of light sunk between two dark edges
    for (const [oz, oy] of [AF, AR]) { const R = (r0, r1, x0, x1, slot) => m.surf((k, a) => mm([mix(x0, x1, k), oy + Math.cos(a) * mix(r0, r1, k), oz + Math.sin(a) * mix(r0, r1, k)]), [0, 1], lin(0, TAU, hi ? 65 : 29), slot);
      R(262, 266, 280, 290, TRIM); R(266, 273, 289, 291, LINE + 0.2); R(273, 284, 291, 292, LINE); R(284, 294, 292, 292, LINE + 0.335); R(294, 306, 292, 291, LINE); R(306, 313, 291, 289, LINE + 0.2); if (hi) for (let k = 0; k < 36; k++) { const a = ((k + 0.5) / 36) * TAU, l = k % 4 ? 0.009 : 0.022; if (Math.abs(a - TAU / 2) > 0.36) m.surf((q, t) => mm([297, oy + Math.cos(t) * q, oz + Math.sin(t) * q]), [326, 332], [a - l, a + l], k % 4 ? METAL : LINE); } R(313, 319, 291, 288, TRIM); if (hi) R(262, 262, 280, 262, RIM); }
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
    if (hi) { arcs(AF, -0.5, 2.05, 347); spoke(AF, -0.5, 336, 384); spoke(AF, 0.62, 347, 384); spoke(AF, 0.02, 336, 384); spoke(AF, 0.07, 336, 384); arcs(AF, 0.7, 1.15, 366, 3, LINE); arcs(AR, 1.0, 3.75, 347); spoke(AR, 3.12, 336, 392); spoke(AR, 3.75, 336, 392); spoke(AR, 2.35, 347, 392); arcs(AR, 2.45, 2.95, 368, 3, LINE); spoke(AR, 1.0, 336, 392); }
    // ---- the hood: a thin light along each ridge
    strip((t, u) => { const z = mix(500, 930, t), i = HOOD.findIndex((h) => h[0] > z), [A0, B0] = [HOOD[i - 1], HOOD[i]], k = (z - A0[0]) / (B0[0] - A0[0]); return [mix(A0[1], B0[1], k) - 12 - 5 * u, mix(A0[2], B0[2], k) + 3.5, z]; }, 16, LINE);
    // ---- the drive: a drum under a pane, in an oval cut into the flank
    const oval = (a, r) => { const c = Math.cos(a), s = Math.sin(a), e = 0.72; return [119 + Math.sign(c) * Math.abs(c) ** e * 208 * r, 340 + Math.sign(s) * Math.abs(s) ** e * 116 * r]; }, na = hi ? 49 : 21;
    m.surf((a, k) => { const [z, y] = oval(a, mix(1, 0.93, k)); return mm(on(z, y, mix(1, 7, k))); }, lin(0, TAU, na), [0, 1], METAL); m.surf((a, r) => { const [z, y] = oval(a, r); return mm(on(z, y, 2.5)); }, lin(0, TAU, na), [0.93, 0.5, 0.02], LENS);
    const drum = (z, a, r = 1) => { const p = on(z, 340 + Math.sin(a) * 74 * r, 0); return [p[0] + 2 + Math.cos(a) * 34 * r, p[1], z]; }, dr = (z0, z1, r, slot, n = 2) => m.surf((z, a) => mm(drum(z, a, r)), lin(z0, z1, n), lin(-Math.PI / 2, Math.PI / 2, hi ? 15 : 7), slot);
    dr(-20, 254, 0.8, TRIM, 6); for (const [a, b, sl] of hi ? [[-24, 6, METAL], [18, 26, LINE], [40, 54, METAL], [66, 80, METAL], [92, 106, METAL], [118, 132, METAL], [144, 158, METAL], [170, 178, LINE], [190, 250, METAL]] : [[-20, 60, METAL], [90, 100, LINE], [130, 250, METAL]]) dr(a, b, 1, sl);
    glass.surf((a, r) => { const [z, y] = oval(a, r); return mm(on(z, y, 5 + 42 * Math.sqrt(Math.max(0, 1 - r * r)))); }, lin(0, TAU, na), [0.96, 0.85, 0.65, 0.4, 0.02], LENS);
    // ---- the vent low down at the front
    m.surf((t, u) => mm(on(mix(mix(245, 278, u), 392, t), mix(156, 106, u) - (1 - u) * 14 * t, 2)), [0, 0.5, 1], [0, 0.5, 1], RUBBER); if (hi) for (let k = 0; k < 9; k++) m.surf((t, u) => mm(on(262 + k * 15 + 14 * u + 5 * t, mix(152 - k * 1.6, 108, u), 3.4)), [0, 1], [0, 1], METAL);
    // ---- the nose: a pane of light on each side of the bare tyre, in a metal frame
    const pane = (a0, a1, x0, x1, slot, lift, n = 14) => strip((t, u) => front(mix(a0, a1, t), mix(x0, x1, u), lift), n, slot), TOP = 0.56, LOW = -0.68;
    for (const [a, b] of [[LOW + 0.05, -0.02], [0.02, TOP - 0.05]]) { pane(a, b, 104, 112, LINE + 0.2, 4); pane(a, b, 112, 124, LINE, 4.5); pane(a, b, 124, 140, LINE + 0.335, 5); pane(a, b, 140, 152, LINE, 4.5); pane(a, b, 152, 160, LINE + 0.2, 4); } pane(LOW, TOP, 166, 175, METAL, 6); pane(LOW, TOP, 98, 101, METAL, 5); pane(TOP - 0.022, TOP, 76, 175, METAL, 6, 2); pane(LOW, LOW + 0.022, 62, 175, METAL, 6, 2); pane(-0.86, LOW, 62, 70, METAL, 5, 6);
    // ---- under the edge of the hood: the lamps that light the road
    m.surf((t, u) => mm([mix(6, 66, t), mix(758, 744, u) - 6 * t, 992 - 14 * t + 4 * u]), [0, 1], [0, 1], HEAD); m.surf((t, u) => mm([mix(2, 72, t), mix(764, 738, u) - 6 * t, 989 - 14 * t]), [0, 1], [0, 1], TRIM);
    // ---- behind: one line of light down each side of the cowl, a thin one beside it, and the seam between
    const rl = (a0, a1, x0, x1, slot, lift = 3, n = 22) => strip((t, u) => { const a = mix(a0, a1, t); return back(a, mix(x0, x1, u) - 46 * clamp((a - 0.86) / 0.28, 0, 1), lift); }, n, slot);
    rl(-0.62, 1.16, 143, 149, LINE, 4, 21); rl(-0.62, 1.16, 149, 158, LINE + 0.335, 4.5, 21); rl(-0.62, 1.16, 158, 164, LINE, 4, 21); rl(-0.62, 0.86, 128, 132, RUBBER); rl(-0.5, 0.5, 176, 180, LINE, 3); rl(-0.66, 1.2, 137, 143, TRIM, 6, 21); rl(-0.66, 1.2, 164, 170, TRIM, 6, 26);
    if (hi) for (let k = 0; k < 7; k++) rl(-0.42 + k * 0.045, -0.4 + k * 0.045, 24, 104, RUBBER, 2, 2); rl(-0.62, 1.0, 0, 3, RUBBER, 2);
    strip((t, u) => back(mix(0.24, 0.3, u), mix(0, 100, t), 4), 5, TAIL); strip((t, u) => back(mix(0.22, 0.24, u), mix(0, 104, t), 5), 5, TRIM);
    // ---- the tail's square end carries the rear lamp
    strip((t, u) => [mix(0, 46, t), mix(782, 768, u), -1062 - 2 * u], 3, TAIL); strip((t, u) => [mix(0, 34, t), mix(760, 756, u), -1064], 3, TAIL);
    // ---- feet: a bracket out of the body beside the ring, and a peg
    tube(m, [mm([262, 345, -560]).concat(0.02, 0.026), mm([300, 345, -620]).concat(0.016, 0.026), mm([318, 338, -690]).concat(0.014, 0.024), mm([318, 332, -745]).concat(0.012, 0.018)], METAL, hi ? 9 : 4, hi ? 10 : 6, 0.5); m.cyl(0.366, 0.332, 0.715, 0.013, 0.013, 0.1, RUBBER, 'x', hi ? 14 : 7); m.cyl(0.418, 0.332, 0.715, 0.016, 0.016, 0.008, METAL, 'x', hi ? 14 : 7);
    if (hi) { m.box(0.301, 0.352, 0.63, 0.004, 0.022, 0.07, LINE); for (const [z, y] of [[-1250, 462], [1246, 462], [-640, 560], [640, 560], [500, 130], [480, 84]]) { const O = z > 0 ? AF : AR, r = Math.hypot(z - O[0], y - O[1]); if (r > 330 && r < 460) m.cyl(0.262, y / 1000, -z / 1000, 0.006, 0.006, 0.05, METAL, 'x', 8); } }
    // the skirt of the tyre behind, where the weight stands on it
    m.surf((a, k) => mm([mix(122, 60, k), Math.max(2, 374 - Math.cos(a) * mix(384, 394, k)), -884 + Math.sin(a) * mix(384, 394, k)]), lin(-0.8, 0.82, hi ? 25 : 9), [0, 1], RUBBER);
  });
  // ---- inside the gap: the neck the front swings on, with a line of light down it; and the floor
  m.surf((t, a) => { const [z, y] = [mix(400, 490, t), mix(705, 90, t)], w = mix(96, 226, Math.min(1, t * 1.7)); return mm([Math.sin(a) * w, y, z + Math.cos(a) * 46]); }, lin(0, 1, hi ? 6 : 4), lin(0, TAU, hi ? 13 : 9), TRIM);
  pair(m, () => strip((t, u) => { const y = mix(664, 500, t); return [mix(134, 206, t) + 10, y + (t > 0.45 && t < 0.55 ? 0 : 0), mix(420, 462, t) - 8 + 18 * u]; }, 5, LINE));
  if (hi) for (const z of [-420, -240, -60, 120]) m.surf((t, u) => mm([mix(-150, 150, u), FOOT(z)[0] - 1, z + 60 * t]), [0, 1], [0, 1], RUBBER);
}

/** the plate he wears on his back. It goes on from his shoulders to the ridge of the tail, so that helmet, back and machine are one line */
function shell(r, { hi, lin, mix, PAINT, TRIM, LINE }) {
  const L = at([[-400, 97, 766, 14], [-350, 104, 780, 28], [-290, 132, 812, 44], [-210, 160, 856, 64], [-110, 174, 902, 78], [0, 178, 942, 84], [110, 166, 966, 84], [205, 130, 970, 70], [262, 70, 958, 40]]), P = (z, a, lift = 0) => { const [w, y, d] = L(z), s = Math.sin(a), c = Math.cos(a); return mm([Math.sign(s) * Math.abs(s) ** 0.8 * (w + lift), y - d * (1 - Math.max(0, c) ** 0.8) + lift * c, z]); }, zs = lin(-400, 262, hi ? 28 : 10);
  r.surf((z, a) => P(z, a), zs, lin(-1.57, 1.57, hi ? 21 : 9), PAINT); for (const s of [-1, 1]) { r.surf((z, k) => { const p = P(z, s * 1.57), [, , d] = L(z); return [p[0] * (1 - 0.3 * k), p[1] - (0.012 + d / 4000) * k, p[2]]; }, zs, [0, 1], TRIM); r.surf((z, k) => { const e = Math.sin((Math.PI * (z + 335)) / 597) ** 0.6; return P(z, s * (1.2 - 0.12 * e + 0.2 * e * k), 3); }, lin(-322, 236, hi ? 22 : 9), [0, 1], LINE); }
  if (hi) r.surf((z, k) => P(z, (k - 0.5) * 0.05, 1.5), lin(-300, 230, 16), [0, 1], TRIM);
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
  seat: { eye: [0, 1.08, -0.2], tip: 0.2, base: [0.826, -0.82], head: [0.9, -0.72], wb: 0.1, wt: 0.13, style: 'bike', cut: 0.02, roof: 0, bike: true, clear: true },
  measure: { Z0: -1.29, Z1: 1.3, zf: -0.902, zr: 0.9, af: 0.32, ar: 0.32, ry: RF, rr: RR, sill: 0.13, hw: 0.26, ys: 0.62, yc: 0.8, edge: 0.12, low: 0.09, roof: 0.85, cz: [-0.42, 0.3], screen: [-0.8, -0.6], roofPanel: [0.35, 1.0], rail: 0.7 },
};
