// VESPERA 12 from the back axle on: a tail of its own, because everything in it is a real opening. One sheet F(q, y) runs from the middle of the tail out along
// its face, round the corner and forward along the flank to where the shared skin ends (S.end); the parts below are bands of that sheet, and what is open in it
// has edges turned in, walls and a back. From the top down: the lip of the deck, the blind with the lamps behind it, a plain panel with the plate sunk in it, and
// a slatted opening low in the bumper with the pipes set into its ends. The bumper's bottom edge climbs to the wheel, so the wide tyres stand free below it.
import { ss, mix, clamp, plateText } from './tools.js';

const FX = 0.86, ZS = 2.085, QS = FX + 1; // the flat face ends at x = FX, the corner's far end is at z = ZS. q: 0..FX = x, then 0..1 round the corner, then metres forward along the flank
export const TOP = 0.738, FOOT = 0.546; // the blind, from its foot to its top, metres over the road
const PLATE = [0.305, 0.272, 0.498, 0.392], GRILLE = 0.344, BOX = [0.388, 0.575, 0.376]; // half widths and heights of the plate's recess, top of the low opening, and the pipes' box: x0, x1, top

/** a line through points, walked by number: 0 = the first, 1.5 = half way from the second to the third */
const walk = (P) => (i) => { const k = clamp(Math.floor(i), 0, P.length - 2), t = i - k; return P[k].map((v, j) => mix(v, P[k + 1][j], t)); };
const count = (P) => P.map((_, i) => i);

export function tailOf(c) {
  const { m, deck, hi, mid, lin, lamps, S } = c, { PAINT, TRIM, RUBBER, METAL, TAIL, RIM, LENS, BLUE: AMBER } = c, QE = QS + ZS - S.end;
  const lean = c.curve([[0.12, -0.085], [0.17, -0.052], [0.22, -0.03], [0.3, -0.008], [0.4, 0.006], [0.5, 0.012], [0.535, 0.009], [FOOT, 0.002], [TOP, 0], [0.775, -0.006], [0.8, -0.015], [0.818, -0.029], [0.83, -0.05], [0.86, -0.13]]); // the face in profile
  const face = (x, y) => S.L / 2 - 0.006 + lean(y) - 0.045 * (x / FX) ** 2, skin = (z, y) => c.skin(z, c.hAt(z, y))[0];
  const F = (q, y) => { const n = q < 0; if (n) q = -q; let x, z;
    if (q <= FX) { x = q; z = face(q, y); } else if (q >= QS) { z = ZS - (q - QS); x = skin(z, y); }
    else { const t = q - FX, x1 = skin(ZS, y), z0 = face(FX, y), sl = (x1 - skin(ZS - 0.05, y)) / 0.05, k = 1.62, a = (x1 - FX) * k, b = (z0 - ZS) * k, t2 = t * t, t3 = t2 * t, h0 = 2 * t3 - 3 * t2 + 1, h1 = t3 - 2 * t2 + t, h2 = 3 * t2 - 2 * t3, h3 = t3 - t2; x = h0 * FX + h1 * a + h2 * x1 + h3 * -sl * b; z = h0 * z0 + h1 * (-0.09 / FX) * a + h2 * ZS - h3 * b; }
    return [n ? -x : x, y, z]; };
  const G = (q, y, d) => { const p = F(q, y), a = F(q - 0.004, y), b = F(q + 0.004, y), tx = b[0] - a[0], tz = b[2] - a[2], l = Math.hypot(tx, tz) || 1; return [p[0] + (tz / l) * d, y, p[2] - (tx / l) * d]; }; // the same sheet, d deeper
  const over = (x, z) => deck(z, clamp(x / (c.hw(z) - 0.044), -1, 1))[1], top = (q) => { let y = 0.82; for (let i = 0; i < 4; i++) { const p = F(q, y); y = over(p[0], p[2]); } return y; }; // the height of the deck, and of the sheet's top edge
  const bot = c.curve([[0, 0.146], [0.4, 0.151], [0.6, 0.163], [0.75, 0.182], [FX, 0.206]]), foot = (q) => (q <= FX ? bot(q) : q >= QS ? c.low(ZS - (q - QS)) : mix(0.206, c.low(ZS), (q - FX) ** 1.2)); // the bumper's bottom edge
  const sill = (q) => (q < BOX[1] ? 0.2 + 0.035 * Math.abs(q / BOX[1]) ** 1.4 : Math.max(0.235, foot(q) + 0.012)); // the line just over it: the bottom of the low opening
  const face_ = (a, b, n) => lin(a, b, hi ? n : Math.max(2, Math.ceil(n * 0.45))), CORNER = hi ? lin(FX, QS, 13) : lin(FX, QS, mid ? 5 : 3), FLANK = lin(QS, QE, hi ? 12 : mid ? 5 : 3), rows = [FOOT, 0.543, 0.535, 0.52, 0.5, PLATE[2], 0.47, 0.44, 0.41, PLATE[3], BOX[2], 0.36, GRILLE, 0.32, 0.29, 0.26, 0.235].filter((y, i, A) => hi || [FOOT, 0.535, PLATE[2], PLATE[3], BOX[2], GRILLE, 0.29, 0.235].includes(y));
  const between = (a, b) => rows.filter((y) => y <= a + 1e-6 && y >= b - 1e-6);
  const outer = [...face_(BOX[1], FX, 9), ...CORNER.slice(1), ...FLANK.slice(1)];

  m.mirrorX(() => {
    // ---- the lip of the deck, and the deck behind the shared skin's end: every point of the edge drawn in to the foot of the sail
    const all = [...face_(0, FX, 15), ...CORNER.slice(1), ...FLANK.slice(1)];
    m.surf((q, t) => F(q, mix(TOP, top(q), t)), all, hi ? [0, 0.2, 0.4, 0.6, 0.72, 0.82, 0.9, 0.96, 1] : [0, 0.5, 0.8, 1], PAINT);
    m.surf((q, t) => { const p = F(q, top(q)), x = q <= FX ? (q / FX) * 0.5 : 0.5, z = Math.min(1.96, p[2]), X = mix(p[0], x, t), Z = mix(p[2], z, t); return [X, over(X, Z), Z]; }, [...all.slice(0, -1), QE + 0.004], hi ? [0, 0.06, 0.16, 0.35, 0.6, 1] : [0, 0.3, 1], PAINT);
    // ---- the panel under the blind and the bumper, in columns round what is open in them
    const sheet = (q0, y0, y1) => m.surf((q, y) => F(q, y), q0, between(y0, y1), PAINT);
    sheet(face_(0, PLATE[0], 7), FOOT, PLATE[2]); sheet(face_(0, PLATE[0], 7), PLATE[3], GRILLE); sheet(face_(PLATE[0], BOX[0], 3), FOOT, GRILLE); sheet(face_(BOX[0], BOX[1], 5), FOOT, BOX[2]);
    m.surf((q, y) => { const b = sill(q); return F(q, FOOT - ((FOOT - y) * (FOOT - b)) / (FOOT - 0.235)); }, outer, between(FOOT, 0.235), PAINT);
    m.surf((q, t) => F(q, mix(sill(q), foot(q), t)), [...face_(0, BOX[1], 11), ...outer.slice(1)], hi ? [0, 0.35, 0.7, 1] : [0, 1], PAINT);
    m.surf((q, t) => { const y = foot(q), p = G(q, y, 0.024 * Math.min(1, t)); return [p[0], y + 0.006 * Math.max(0, t - 1), p[2]]; }, all, [0, 1, 2], PAINT); // its edge has a thickness
    if (mid) m.surf((q, t) => { const p = G(q, foot(q) + 0.005, 0.02), x = q <= FX ? (q / FX) * 0.6 : 0.6, z = q >= QS ? p[2] : 1.62; return [mix(p[0], x, t), mix(p[1], 0.19, Math.max(0, t) ** 0.5), mix(p[2], z, t)]; }, all, [0, 0.25, 0.6, 1], RUBBER); // and under it a flat black floor
    else m.surf((x, t) => [x, mix(0.16, 0.2, t), mix(2.12, 1.6, t)], [0, 0.85], [0, 1], RUBBER);

    m.surf((x, y) => [Math.min(x, skin(1.66, 0.45) - 0.03 - Math.max(0, 0.42 - y) * 0.6), y, 1.655], [0.6, 0.8, 1], [0.44, 0.38, 0.33], RUBBER); // the end of the wheel's liner
    // ---- the plate: a recess with leaning walls in the body's colour, the plate standing in it and hanging over the opening below
    { const [xa, xb, ya, yb] = PLATE, D = 0.034, E = [[0, ya], [xa, ya], [xb, yb], [0, yb]], I = [[0, ya - 0.012], [xa - 0.03, ya - 0.012], [xb - 0.012, yb + 0.02], [0, yb + 0.02]], ab = (A, i, s) => [mix(A[i][0], A[i + 1][0], s), mix(A[i][1], A[i + 1][1], s)];
      for (let i = 0; i < 3; i++) m.surf((s, d) => { const a = ab(E, i, s), b = ab(I, i, s); return G(mix(a[0], b[0], d), mix(a[1], b[1], d), D * d); }, [0, 1], [0, 1], PAINT);
      m.surf((s, t) => { const a = ab(I, 0, s), b = [I[2][0] * s, I[2][1]]; return G(mix(a[0], b[0], t), mix(a[1], b[1], t), D); }, lin(0, 1, 3), [0, 1], PAINT);
      m.surf((y, t) => F(mix(mix(xb, xa, (y - yb) / (ya - yb)), xa, t), y), between(ya, yb), [0, 1], PAINT);
    }
    // ---- the low opening: a painted edge, black walls, blades between the two boxes, two pipes in each
    { const [bx0, bx1, by] = BOX, R = 0.022, arc = (x, y, a0) => (hi ? lin(0, 1, 5) : [0, 0.5, 1]).map((t) => { const a = a0 - (t * Math.PI) / 2; return [x + Math.cos(a) * R, y + Math.sin(a) * R]; });
      const low = (hi ? lin(1, 0, 7) : [1, 0]).map((t) => [bx0 * t, sill(bx0 * t)]), yb = sill(bx1), A1 = arc(bx1 - R, by - R, Math.PI / 2), A2 = arc(bx1 - R, yb + R, 0), path = [[0, GRILLE], [bx0, GRILLE], [bx0, by], ...A1, ...A2, ...low], D = 0.13;
      const way = walk(path); m.surf((k, t) => { const [x, y] = way(k); return G(x, y, 0.01 * t); }, count(path), [0, 1], PAINT);
      for (let i = 0; i < path.length - 1; i++) m.surf((u, t) => G(mix(path[i][0], path[i + 1][0], u), mix(path[i][1], path[i + 1][1], u), mix(0.01, D, t)), [0, 1], [0, 1], RUBBER);
      for (const [A, x, y] of [[A1, bx1, by], [A2, bx1, yb]]) { const w = walk(A); m.surf((i, k) => { const p = w(i); return F(mix(x, p[0], k), mix(y, p[1], k)); }, count(A), [0, 1], PAINT); } // the paint left in the rounded corners
      m.surf((x, y) => G(x, y, D), [0, 0.3, bx1 + 0.01], [0.17, by + 0.01], RUBBER);
      m.box(bx0 + 0.003, (by + sill(bx0)) / 2, F(bx0, 0.29)[2] - 0.05, 0.008, by - sill(bx0) - 0.001, 0.07, TRIM); // the wall between the blades and the pipes
      const bl = walk(hi ? [[0.045, 0.003], [0.016, 0.0055], [0.01, 0], [0.016, -0.0055], [0.045, -0.003]] : [[0.045, 0.003], [0.01, 0.004], [0.01, -0.004]]); for (let k = 0; k < 4; k++) { const y = 0.322 - k * 0.031; m.surf((x, i) => { const [d, dy] = bl(i); return G(x, y + dy, d); }, face_(0, bx0, 5), hi ? [0, 1, 2, 3, 4] : [0, 1, 2], TRIM); }
      for (const x of [0.4435, 0.5215]) { const p = F(x, 0.306), n = hi ? 28 : mid ? 12 : 8, r = 0.0335, z = p[2] - 0.004, tube = walk([[r - 0.004, -0.1], [r - 0.004, 0], [r - 0.002, 0.003], [r, 0.001], [r, -0.12]]);
        m.surf((i, a) => { const t = tube(i); return [x + Math.cos(a) * t[0], p[1] + Math.sin(a) * t[0], z + t[1]]; }, hi ? [0, 1, 2, 3, 4] : [1, 4], lin(0, Math.PI * 2, n), METAL); m.cyl(x, p[1], z - (hi ? 0.075 : 0.01), r - 0.003, r - 0.003, 0.004, RUBBER, 'z', n);
        if (hi) m.surf((a, t) => { const y = mix(by, 0.432, Math.max(0, t)), e = Math.sqrt(Math.max(0, 1 - Math.max(0, (t - 0.55) / 0.45) ** 2)), s = Math.sin(a) * e; return G(x + Math.cos(a) * 0.031 * e, y, 0.002 - 0.013 * s); }, lin(0, Math.PI, 9), [0, 0.3, 0.55, 0.7, 0.82, 0.92, 0.98, 1], PAINT); } // the panel swells a little over each of them
      { const p = F(0.4825, 0.306); lamps.pipe.push([p[0], p[1], p[2] + 0.02], [-p[0], p[1], p[2] + 0.02]); } }

    // ---- the blind. A trough right across the tail and round the corner, where it runs out into the flank
    const qe = QS + 0.045, dep = (q) => 0.056 * (1 - ss(qe - 0.42, qe, q)), T = [...face_(0, FX, 9), ...CORNER.slice(1), qe];
    m.surf((q, t) => G(q, TOP, dep(q) * t), T, [0, 1], TRIM); m.surf((q, t) => G(q, FOOT, dep(q) * t), T, [0, 1], PAINT); m.surf((q, y) => G(q, y, dep(q)), T, [FOOT, (FOOT + TOP) / 2, TOP], RUBBER);
    m.surf((q, y) => F(q, y), [qe, ...FLANK.filter((q) => q > qe + 0.01)], [FOOT, 0.6, 0.66, 0.7, TOP], PAINT);
    // behind it a lamp each side in two rows: amber and a small clear pane above, one long red one below. Dark glass with a black frame, till it is lit
    const Q = (x) => (x <= FX ? x : FX + (x - FX) * 3.2), pane = (x0, x1, y0, y1, slot) => { const s = [Q(x0), ...(hi ? [0.7, FX, FX + 0.1] : [FX]).filter((q) => q > Q(x0) + 0.01 && q < Q(x1) - 0.01), Q(x1)]; m.surf((q, y) => G(q, y, 0.03), s, [y0, y1], slot); if (hi) { for (const y of [y0, y1]) m.surf((q, d) => G(q, y, d), s, [0.03, 0.055], TRIM); for (const q of [s[0], s[s.length - 1]]) m.surf((y, d) => G(q, y, d), [y0, y1], [0.03, 0.055], TRIM); } };
    pane(0.65, 0.93, 0.656, 0.728, AMBER); pane(0.54, 0.642, 0.656, 0.728, RIM); pane(0.54, 0.93, 0.555, 0.648, TAIL); { const p = F(0.74, 0.6); lamps.tail.push([p[0], p[1], p[2]]); }
    // five blades in front of all that, standing a finger proud of the paint, and a post at each end that holds them
    const sec = [[0.03, 0.0025], [0.004, 0.0058], [-0.005, 0.004], [-0.005, -0.004], [0.004, -0.0058], [0.03, -0.0025]], q1 = QS + 0.02, J = [...face_(0, FX, 13), ...CORNER.slice(1), q1], far = [[0.02, 0.006], [-0.004, 0.0065], [-0.004, -0.0065], [0.02, -0.006]], C = hi ? sec : far, w = walk(C);
    for (let k = 0; k < 5; k++) { const y = 0.7065 - k * 0.0322; m.surf((q, i) => { const s = w(i); return G(q, y + s[1], s[0]); }, J, count(C), TRIM); }
    { const w = walk([[0.012, -0.004], [-0.006, -0.004], [-0.006, 0.012], [0.012, 0.012]]); m.surf((y, i) => { const [d, e] = w(i); return G(q1 + e, y, d); }, [0.5715, 0.7125], [0, 1, 2, 3], TRIM); }

    // ---- shut lines: the lid's edge down the lip, the bumper's top edge round the corner to the wheel, and the joint below it
    if (mid) { const line = (f, w, n) => m.surf((s, t) => { const p = f(s), o = f(s + 0.01), dx = o[0] - p[0], dy = o[1] - p[1], l = Math.hypot(dx, dy) || 1; return G(p[0] - (dy / l) * w * (t - 0.5) * 2, p[1] + (dx / l) * w * (t - 0.5) * 2, -0.003); }, lin(0, 1, hi ? n : 4), [0, 1], RUBBER);
      line((s) => [0.655, mix(TOP + 0.002, top(0.655) - 0.002, s)], 0.0022, 13); line((s) => [mix(BOX[1] + 0.004, FX + 0.42, s), mix(0.318, 0.346, s)], 0.0022, 12); line((s) => [mix(FX + 0.42, QE - 0.07, s), mix(0.346, 0.412, Math.max(0, s) ** 1.5)], 0.0022, 14); line((s) => [FX + 0.42, mix(0.346, foot(FX + 0.42) + 0.002, s)], 0.0022, 6); }
  });
  { const p = F(0, 0.408); plateText(c, [0, 0.41, p[2] - 0.002], 'VES-12', 0.33, 0.165, TRIM, RIM); }
  return { F, G, over };
}

/** what lies between the cabin and the tail: two thin sails that carry the roof down to the deck, the roof's own edge standing over the back window like the mouth of a tunnel, and a flat black deck with the engine's lid a step above it */
export function sailsOf(c, { over }) {
  const { m, canopy, hi, mid, lin, S, THREE } = c, { PAINT, TRIM, RUBBER, LENS } = c;
  const top = c.curve([[0.3, 1.046], [0.56, 1.038], [0.72, 1.02], [1.1, 0.968], [1.5, 0.914], [1.78, 0.88], [1.93, 0.849], [2.03, 0.812]]), ox = c.curve([[0.3, 0.754], [0.8, 0.752], [1.4, 0.715], [2.03, 0.655]]), tx = c.curve([[0.3, 0.55], [0.62, 0.562], [1.2, 0.588], [2.03, 0.628]]), wd = 0.046, zz = lin(0.42, 2.02, hi ? 24 : mid ? 9 : 5);
  const out = (z, t) => { const f = Math.max(0, 1 - t * 6); return [mix(ox(z), tx(z), clamp(t, 0, 1) ** 1.1) + 0.022 * f * f * ss(0.44, 0.75, z), mix(over(ox(z), z) - 0.012, top(z), t), z]; }, inner = (z) => tx(z) - wd;
  m.mirrorX(() => {
    m.surf(out, zz, hi ? [0, 0.05, 0.1, 0.18, 0.5, 0.94, 1] : [0, 0.12, 1], PAINT);
    m.surf((z, t) => { const s = Math.PI * t; return [tx(z) - wd * (0.5 - 0.5 * Math.cos(s)), top(z) + 0.011 * Math.sin(s), z]; }, zz, hi ? [0, 0.2, 0.4, 0.6, 0.8, 1] : [0, 0.5, 1], PAINT);
    m.surf((z, t) => { const x = inner(z) - 0.012 * t; return [x, mix(top(z), over(x, z) - 0.012, t), z]; }, zz.map((z) => Math.max(z, 0.5)), [0, 1], PAINT);
    m.patch(out, [[0.425, 0.13], [1.0, 0.13], [0.62, 0.86], [0.425, 0.86]], TRIM, 0.004, 6, 4, new THREE.Vector3(1, 0, 0)); m.patch(out, [[0.445, 0.18], [0.945, 0.18], [0.607, 0.81], [0.445, 0.81]], LENS, 0.008, 6, 4, new THREE.Vector3(1, 0, 0)); // the small three cornered window
  });
  // the edge of the roof, carried back past the glass, with a thickness and an underside
  const A0 = S.rail - 0.03, hood = (a, t) => { const p = canopy(0.53, a), u = (a - Math.PI / 2) / (Math.PI / 2 - A0); return [p[0] * (1 - 0.055 * t * Math.abs(u) ** 3), p[1] + 0.0085 - (0.022 - 0.004 * u * u) * t - 0.006 * t * t, 0.53 + (0.19 + 0.02 * u * u) * t]; }, drip = (a) => 0.034 + 0.06 * Math.abs((a - Math.PI / 2) / (Math.PI / 2 - A0)) ** 5, as = lin(A0, Math.PI - A0, hi ? 19 : mid ? 9 : 5);
  m.surf(hood, as, hi ? [0, 0.4, 0.8, 0.95, 1] : [0, 1], PAINT); m.surf((a, k) => { const p = hood(a, 1); return [p[0], p[1] - drip(a) * k, p[2] + 0.004 * Math.sin(Math.PI * k)]; }, as, hi ? [0, 0.5, 1] : [0, 1], PAINT); m.surf((a, t) => { const p = hood(a, t); return [p[0], p[1] - drip(a), p[2]]; }, as, [0.25, 1], PAINT);
  // the deck, black from sail to sail, with blades across it behind the lid
  m.surf((z, u) => { const x = u * (inner(z) - 0.008); return [x, over(x, z) + 0.004, z]; }, lin(0.62, 2.035, hi ? 12 : 5), lin(-1, 1, 7), RUBBER);
  if (mid) for (let k = 0; k < (hi ? 6 : 3); k++) { const z = 1.6 + k * (hi ? 0.068 : 0.14); const w = walk([[0, 0.005], [0.044, 0.017], [0.046, 0.005]]); m.surf((u, i) => { const [dz, dy] = w(i), x = u * (inner(z) - 0.05); return [x, over(x, z) + dy, z + dz]; }, lin(-1, 1, 5), [0, 1, 2], TRIM); }
  // the lid: a low step in the body's colour with a black shadow under it, its back edge sloped, black blades let into the top
  { const za = 0.9, zb = 1.45, Y = (z) => mix(0.922, 0.9, (z - za) / (zb - za)), w0 = 0.405, w1 = 0.35, base = (z) => over(0.3, z) + 0.012, ring = [[-w0, zb + 0.07, 0], [w0, zb + 0.07, 0], [w0, za - 0.02, 0], [-w0, za - 0.02, 0]], up = [[-w1, zb], [w1, zb], [w1, za + 0.02], [-w1, za + 0.02]];
    for (let i = 0; i < 4; i++) { const j = (i + 1) % 4, A = (s) => [mix(ring[i][0], ring[j][0], s), 0, mix(ring[i][1], ring[j][1], s)], B = (s) => [mix(up[i][0], up[j][0], s), 0, mix(up[i][1], up[j][1], s)]; m.surf((s, t) => { const a = A(s), b = B(s), z = mix(a[2], b[2], t), y0 = base(a[2]), y1 = Y(clamp(b[2], za, zb)); return [mix(a[0], b[0], t), mix(y0, y1, t) + 0.004 * Math.sin(Math.PI * clamp(t, 0, 1)), z]; }, hi ? [0, 0.5, 1] : [0, 1], hi ? [0, 0.5, 0.85, 1] : [0, 1], PAINT); m.surf((s, t) => { const a = A(s); return [a[0] * (1 - 0.03 * t), base(a[2]) - 0.014 * t, a[2]]; }, [0, 1], [0, 1], TRIM); }
    const lid = (u, z) => [u * w1, Y(z) + 0.004 * (1 - u * u), z]; m.surf(lid, lin(-1, 1, hi ? 7 : 3), [za + 0.02, 1.1, 1.3, zb], PAINT);
    if (mid) { m.surf((u, z) => { const p = lid(u, z); return [p[0], p[1] + 0.002, z]; }, lin(-0.84, 0.84, 5), [za + 0.055, zb - 0.055], RUBBER); for (let k = 0; k < (hi ? 8 : 4); k++) { const n = hi ? 8 : 4, z = za + 0.06 + (k * (zb - za - 0.115)) / n; m.surf((u, t) => { const p = lid(u, z + t * 0.62 * ((zb - za - 0.115) / n)); return [p[0], p[1] + 0.003 + 0.011 * t, p[2]]; }, lin(-0.82, 0.82, 5), [0, 1], TRIM); } } }
}
/** a mirror out on a stalk: a square shouldered shell in the body's colour, drawn out into an arm that stands on the door by the foot of the glass */
export function mirrorOf(c) {
  const { m, hi, mid, lin } = c, z = -0.5, X = 0.905, Y = 0.892, N = hi ? 28 : 12, A = [0.745, 0.79, -0.53]; // the middle of its glass, and where the arm stands
  const sq = (a, k) => Math.sign(k) * Math.abs(k) ** 0.42 * a, R = (t, a) => { const w = mix(0.081, 0.05, Math.abs(t) ** 2.6), h = mix(0.037, 0.02, Math.abs(t) ** 2.4); return [X + sq(w, Math.cos(a)) - 0.022 * t * t, Y + sq(h, Math.sin(a)) - 0.004 * t * t + 0.004 * Math.cos(a), z + 0.055 - 0.13 * t]; };
  m.surf((a, t) => R(t, a), lin(0, Math.PI * 2, N), hi ? [0, 0.08, 0.35, 0.6, 0.8, 0.93, 1] : [0, 0.6, 1], c.PAINT); m.surf((a, k) => { const p = R(1, a); return [mix(p[0], X - 0.022, k), mix(p[1], Y - 0.004, k), p[2] - 0.012 * k]; }, lin(0, Math.PI * 2, N), [0, 1], c.PAINT);
  { const w = walk([[1, 0], [0.93, 0.001], [0.92, 0.008]]); m.surf((a, k) => { const p = R(0, a), [s, d] = w(k); return [X + (p[0] - X) * s, Y + (p[1] - Y) * s, p[2] - d]; }, lin(0, Math.PI * 2, N), [0, 1, 2], c.PAINT); }
  m.surf((a, k) => { const p = R(0, a), s = 0.92 * k; return [X + (p[0] - X) * s, Y + (p[1] - Y) * s, z + 0.048]; }, lin(0, Math.PI * 2, N), [0.02, 1], c.RIM);
  m.tube([[A[0] - 0.03, A[1] - 0.03, A[2], 0.03, 0.02], [A[0] + 0.03, A[1] + 0.028, A[2] + 0.004, 0.028, 0.014], [X - 0.06, Y - 0.012, z - 0.012, 0.034, 0.018]], c.PAINT, mid ? 8 : 3, hi ? 10 : 6);
}
