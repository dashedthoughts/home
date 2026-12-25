// VESPERA 12 from the back axle on: a tail of its own, because everything in it is a real opening. One sheet F(q, y) runs from the middle of the tail out along
// its face, round the corner and forward along the flank to where the shared skin ends (S.end); the parts below are bands of that sheet, and what is open in it
// has edges turned in, walls and a back. From the top down: the lip of the deck, the blind with the lamps behind it, a plain panel with the plate sunk in it, and
// a slatted opening low in the bumper with the pipes set into its ends. The bumper's bottom edge climbs to the wheel, so the wide tyres stand free below it.
import { ss, mix, clamp, plateText } from './tools.js';
import { shade } from './vespera-nose.js';
import { lidOf } from './vespera-rear.js';

const FX = 0.82, ZT = 2.1, ZS = 1.95, QS = FX + 1, EDGE = 0.03; // the bumper is the furthest back, at ZT, and EDGE is how far in from the widest the shoulder lies.
// The flat face ends at x = FX, the corner's far end is at z = ZS. q: 0..FX = x, then 0..1 round the corner, then metres forward along the flank
export const TOP = 0.738, FOOT = 0.546; // the blind, from its foot to its top, metres over the road
const PLATE = [0.305, 0.272, 0.498, 0.392], GRILLE = 0.344, BOX = [0.388, 0.575, 0.376]; // half widths and heights of the plate's recess, top of the low opening, and the pipes' box: x0, x1, top

/** a line through points, walked by number: 0 = the first, 1.5 = half way from the second to the third */
const walk = (P) => (i) => { const k = clamp(Math.floor(i), 0, P.length - 2), t = i - k; return P[k].map((v, j) => mix(v, P[k + 1][j], t)); };
const count = (P) => P.map((_, i) => i);

export function tailOf(c) {
  const { m, g, deck, hi, mid, lin, lamps, S } = c, { PAINT, TRIM, RUBBER, METAL, TAIL, RIM, LENS, BLUE: AMBER } = c, QE = QS + ZS - S.end;
  const lean = c.curve([[0.12, -0.52], [0.172, -0.425], [0.235, -0.285], [0.29, -0.17], [0.353, -0.08], [0.4, -0.025], [0.44, -0.005], [0.5, 0], [0.535, -0.003], [FOOT, -0.048], [TOP, -0.05], [0.772, -0.051], [0.784, -0.055], [0.79, -0.065], [0.8, -0.1], [0.86, -0.3]]); // the face in profile: the bumper stands out under the blind, and from there down it is cut away forward, all the way to the back wheels
  const face = (x, y) => ZT + lean(y) - 0.03 * (x / FX) ** 2, far = (y) => Math.max(S.end + 0.015, Math.min(ZS, face(FX, y) - 0.03)), along = (q, y) => (q <= QE ? mix(far(y), S.end, (q - QS) / (QE - QS)) : S.end - (q - QE)), /* where on the flank: low down it starts further forward, because the face does */ skin = (z, y) => c.skin(z, c.hAt(z, y))[0];
  const F = (q, y) => { const n = q < 0; if (n) q = -q; let x, z;
    if (q <= FX) { x = q; z = face(q, y); } else if (q >= QS) { z = along(q, y); x = skin(z, y); }
    else { const t = q - FX, zs = far(y), x1 = skin(zs, y), z0 = face(FX, y), sl = (x1 - skin(zs - 0.05, y)) / 0.05, k = 1.62, a = (x1 - FX) * k, b = (z0 - zs) * k, t2 = t * t, t3 = t2 * t, h0 = 2 * t3 - 3 * t2 + 1, h1 = t3 - 2 * t2 + t, h2 = 3 * t2 - 2 * t3, h3 = t3 - t2; x = h0 * FX + h1 * a + h2 * x1 + h3 * -sl * b; z = h0 * z0 + h1 * (-0.06 / FX) * a + h2 * zs - h3 * b; }
    return [n ? -x : x, y, z]; };
  const G = (q, y, d) => { const p = F(q, y), a = F(q - 0.004, y), b = F(q + 0.004, y), tx = b[0] - a[0], tz = b[2] - a[2], l = Math.hypot(tx, tz) || 1; return [p[0] + (tz / l) * d, y, p[2] - (tx / l) * d]; }; // the same sheet, d deeper
  const over = (x, z) => deck(z, clamp(x / (c.hw(z) - EDGE), -1, 1))[1], top = (q) => { let y = 0.785; for (let i = 0; i < 4; i++) { const p = F(q, y); y = over(p[0], p[2]); } return y; }; // the height of the deck, and of the sheet's top edge
  const bot = c.curve([[0, 0.158], [0.4, 0.16], [0.55, 0.166], [0.7, 0.19], [FX, 0.228]]), under = (q) => { let y = 0.24; for (let i = 0; i < 8; i++) y = (y + c.low(along(q, y))) / 2; return y; }, foot = (q) => (q <= FX ? bot(q) : q >= QS ? under(q) : mix(0.228, under(QS), q - FX)); // the bumper's bottom edge
  const sill = (q) => (q < BOX[1] ? 0.2 + 0.035 * Math.abs(q / BOX[1]) ** 1.4 : Math.max(0.235, foot(q) + 0.012)); // the line just over it: the bottom of the low opening
  const face_ = (a, b, n) => lin(a, b, hi ? n : Math.max(2, Math.ceil(n * 0.45))), CORNER = hi ? lin(FX, QS, 13) : lin(FX, QS, mid ? 5 : 3), FLANK = lin(QS, QE, hi ? 12 : mid ? 5 : 3), ARCH = [QE + 0.03, QS + ZS - S.zr - S.archR - 0.004], rows = [FOOT, 0.543, 0.535, 0.52, 0.5, PLATE[2], 0.47, 0.44, 0.41, PLATE[3], BOX[2], 0.36, GRILLE, 0.32, 0.29, 0.26, 0.235].filter((y, i, A) => hi || [FOOT, 0.535, PLATE[2], PLATE[3], BOX[2], GRILLE, 0.29, 0.235].includes(y));
  const between = (a, b) => rows.filter((y) => y <= a + 1e-6 && y >= b - 1e-6);
  const outer = [...face_(BOX[1], FX, 9), ...CORNER.slice(1), ...FLANK.slice(1)];

  m.mirrorX(() => {
    // ---- the lip of the deck, and the deck behind the shared skin's end: every point of the edge drawn in to the foot of the sail
    const all = [...face_(0, FX, 15), ...CORNER.slice(1), ...FLANK.slice(1)];
    m.surf((q, t) => F(q, mix(TOP, top(q), t)), all, hi ? [0, 0.2, 0.4, 0.6, 0.72, 0.82, 0.9, 0.96, 1] : [0, 0.5, 0.8, 1], PAINT);
    m.surf((q, t) => { const p = F(q, top(q)), x = q <= FX ? (q / FX) * 0.5 : 0.5, z = Math.min(1.8, p[2]), X = mix(p[0], x, t), Z = mix(p[2], z, t); return [X, over(X, Z), Z]; }, [...all.slice(0, -1), QE + 0.004], hi ? [0, 0.06, 0.16, 0.35, 0.6, 1] : [0, 0.3, 1], PAINT);
    // ---- the panel under the blind and the bumper, in columns round what is open in them
    const sheet = (q0, y0, y1) => m.surf((q, y) => F(q, y), q0, between(y0, y1), PAINT);
    sheet(face_(0, PLATE[0], 7), FOOT, PLATE[2]); sheet(face_(0, PLATE[0], 7), PLATE[3], GRILLE); sheet(face_(PLATE[0], BOX[0], 3), FOOT, GRILLE); sheet(face_(BOX[0], BOX[1], 5), FOOT, BOX[2]);
    m.surf((q, y) => { const b = sill(q); return F(q, FOOT - ((FOOT - y) * (FOOT - b)) / (FOOT - 0.235)); }, outer, between(FOOT, 0.235), PAINT);
    m.surf((q, t) => F(q, mix(sill(q), foot(q), t)), [...face_(0, BOX[1], 11), ...outer.slice(1)], hi ? [0, 0.35, 0.7, 1] : [0, 1], PAINT);
    m.surf((q, t) => { const y = foot(q), p = G(q, y, 0.024 * Math.min(1, t)); return [p[0], y + 0.006 * Math.max(0, t - 1), p[2]]; }, [...all, ...ARCH], [0, 1, 2], PAINT); // its edge has a thickness, as far as the arch
    if (mid) { // and under it a flat black floor between the wheels, with a side to it, and a roof behind the tyre at the height of the edge that is cut up over it: nothing of it hangs below the paint
      const XI = 0.615, flo = (x, z) => mix(0.19, bot(x) + 0.006, clamp((z - 1.62) / 0.55, 0, 1)); m.surf((x, t) => { const p = G(x, bot(x) + 0.005, 0.02), z = mix(p[2], 1.62, t); return [x, flo(x, z), z]; }, [0, 0.2, 0.4, XI], [0, 0.5, 1], RUBBER);
      m.surf((z, t) => [XI, mix(flo(XI, z), 0.3, t), z], [1.62, 1.65, 1.68], [0, 1], RUBBER); m.surf((q, t) => { const y = foot(q) + 0.006, p = G(q, y, 0.022); return [mix(p[0], XI, t), y, p[2]]; }, [XI, 0.75, ...CORNER, ...FLANK.slice(1), ...ARCH], [0, 1], RUBBER); }
    else m.surf((x, t) => [x, mix(0.19, 0.2, t), mix(1.68, 1.6, t)], [0, 0.85], [0, 1], RUBBER);

    // ---- the plate: a recess with leaning walls in the body's colour, the plate standing in it and hanging over the opening below
    { const [xa, xb, ya, yb] = PLATE, D = 0.034, E = [[0, ya], [xa, ya], [xb, yb], [0, yb]], I = [[0, ya - 0.012], [xa - 0.03, ya - 0.012], [xb - 0.012, yb + 0.02], [0, yb + 0.02]], ab = (A, i, s) => [mix(A[i][0], A[i + 1][0], s), mix(A[i][1], A[i + 1][1], s)];
      for (let i = 0; i < 3; i++) m.surf((s, d) => { const a = ab(E, i, s), b = ab(I, i, s); return G(mix(a[0], b[0], d), mix(a[1], b[1], d), D * d); }, [0, 1], [0, 1], PAINT);
      m.surf((s, t) => { const a = ab(I, 0, s), b = [I[2][0] * s, I[2][1]]; return G(mix(a[0], b[0], t), mix(a[1], b[1], t), D); }, lin(0, 1, 3), [0, 1], PAINT);
      m.surf((y, t) => F(mix(mix(xb, xa, (y - yb) / (ya - yb)), xa, t), y), between(ya, yb), [0, 1], PAINT);
    }
    // ---- the low opening: a painted edge, black walls, blades between the two boxes, two pipes in each
    { const [bx0, bx1, by] = BOX, R = 0.022, arc = (x, y, a0) => (hi ? lin(0, 1, 5) : [0, 0.5, 1]).map((t) => { const a = a0 - (t * Math.PI) / 2; return [x + Math.cos(a) * R, y + Math.sin(a) * R]; });
      const low = (hi ? lin(1, 0, 7) : [1, 0]).map((t) => [bx0 * t, sill(bx0 * t)]), yb = sill(bx1), A1 = arc(bx1 - R, by - R, Math.PI / 2), A2 = arc(bx1 - R, yb + R, 0), path = [[0, GRILLE], [bx0, GRILLE], [bx0, by], ...A1, ...A2, ...low], D = 0.13;
      const way = walk(path), rim = (I) => m.surf((k, t) => { const [x, y] = way(k); return G(x, y, 0.01 * t); }, I, [0, 1], PAINT); rim([0, 1]); rim(count(path).slice(2));
      for (let i = 0; i < path.length - 1; i++) m.surf((u, t) => G(mix(path[i][0], path[i + 1][0], u), mix(path[i][1], path[i + 1][1], u), mix(0.01, D, t)), [0, 1], [0, 1], RUBBER);
      for (const [A, x, y] of [[A1, bx1, by], [A2, bx1, yb]]) { const w = walk(A); m.surf((i, k) => { const p = w(i); return F(mix(x, p[0], k), mix(y, p[1], k)); }, count(A), [0, 1], PAINT); } // the paint left in the rounded corners
      m.surf((x, y) => G(x, y, D), [0, 0.3, bx1 + 0.01], [0.17, by + 0.01], RUBBER + 0.25);
      m.surf((y, t) => G(bx0 + 0.003, y, mix(0.012, 0.09, t)), lin(sill(bx0), by, 3), [0, 1], TRIM); // the wall between the blades and the pipes
      const bl = walk([[0.045, 0.0055], [0.012, 0.0055], [0.012, -0.0055], [0.045, -0.0055]]); for (let k = 0; k < 4; k++) { const y = 0.322 - k * 0.031; for (const [i, tone] of hi ? [[0, 0.34], [1, 0], [2, 0.2]] : [[0, 0.34], [1, 0]]) m.surf((x, t) => { const [d, dy] = bl(i + clamp(t, 0.001, 0.999)); return G(x, y + dy, d); }, face_(0, bx0, 5), [0, 1], RUBBER + tone); }
      for (const x of [0.4435, 0.5215]) { const p = F(x, 0.306), n = hi ? 28 : mid ? 12 : 8, r = 0.0335, z = p[2] - 0.004, tube = walk([[r - 0.004, -0.1], [r - 0.004, 0], [r - 0.002, 0.003], [r, 0.001], [r, -0.12]]);
        m.surf((i, a) => { const t = tube(i); return [x + Math.cos(a) * t[0], p[1] + Math.sin(a) * t[0], z + t[1]]; }, hi ? [0, 1, 2, 3, 4] : [1, 4], lin(0, Math.PI * 2, n), METAL); m.cyl(x, p[1], z - (hi ? 0.075 : 0.01), r - 0.003, r - 0.003, 0.004, RUBBER, 'z', n); }
      { const p = F(0.4825, 0.306); lamps.pipe.push([p[0], p[1], p[2] + 0.02], [-p[0], p[1], p[2] + 0.02]); } }

    // ---- the blind. A trough right across the tail and round the corner, as deep there as in the middle, with a wall at its far end
    const qe = QS + 0.034, D = 0.052, T = [...face_(0, FX, 9), ...CORNER.slice(1), qe], DARK = RUBBER + 0.27;
    m.surf((q, t) => G(q, TOP, D * t), T, [0, 1], DARK); m.surf((q, t) => G(q, FOOT, 0.011 * t), T, [0, 1], PAINT); m.surf((q, t) => G(q, FOOT, mix(0.011, D, t)), T, [0, 1], DARK); m.surf((q, y) => G(q, y, D), T, [FOOT, TOP], DARK); m.surf((y, t) => G(qe, y, D * t), [FOOT, TOP], [0, 1], DARK);
    m.surf((q, y) => F(q, y), [qe, ...FLANK.filter((q) => q > qe + 0.01)], [FOOT, 0.6, 0.66, 0.7, TOP], PAINT);
    // behind it a lamp each side in two rows, each row a line of glasses: a small clear one and amber over deep red, one bright block in each, and dark glass from there right round the corner
    const qOf = (x) => { let a = 0, b = QS; for (let i = 0; i < 26; i++) { const k = (a + b) / 2; if (F(k, 0.64)[0] < x) a = k; else b = k; } return a; }, END = QS - 0.012;
    // each glass is a box of its own: a moulded back that is brightest at its bulb, dark walls between it and the next, and one smoked sheet over them all
    const pane = (q0, q1, y0, y1, slot, base) => { const qm = (q0 + q1) / 2, ym = (y0 + y1) / 2, n = hi ? Math.max(5, Math.round((q1 - q0) / 0.016)) : 3, A = mid ? lin(q0, q1, n) : [q0, ...(q1 > FX + 0.1 ? [FX + 0.3, FX + 0.65] : []), q1], B = hi ? lin(y0, y1, 5) : [y0, y1], st = m.c, e = (q, y) => Math.max(Math.abs((q - qm) / ((q1 - q0) / 2)) ** 4, Math.abs((y - ym) / ((y1 - y0) / 2)) ** 3);
      m.surf((q, y) => G(q, y, mix(0.049, 0.036, clamp(e(q, y), 0, 1))), A, B, slot); shade(m, st, slot, A, B, (q, y) => base + (hi ? 0.09 * clamp(e(q, y), 0, 1) : 0.03));
      if (hi) for (const q of [q0, q1]) m.surf((d, y) => G(q, y, d), [0.0325, 0.05], [y0 - 0.004, y1 + 0.004], RUBBER); };
    const row = (y0, y1, cells) => cells.forEach(([x0, x1, slot, base]) => pane(x0 > 1.2 ? x0 : qOf(x0), x1 > 1.2 ? x1 : qOf(x1), y0, y1, slot, base));
    row(0.654, 0.731, [[0.552, 0.664, RIM, 0.1], [0.671, 0.768, AMBER, 0.14], [0.775, 0.868, AMBER, 0.15], [0.875, END, AMBER, 0.16]]);
    row(0.553, 0.647, [[0.552, 0.664, TAIL, 0.085], [0.671, 0.768, TAIL, 0.08], [0.775, 0.868, TAIL, 0.08], [0.875, END, TAIL, 0.085]]); { const p = F(0.74, 0.6); lamps.tail.push([p[0], p[1], p[2]]); }
    if (hi) { m.surf((x, y) => G(x, y, 0.033), [0.542, 0.552], [FOOT, TOP], RUBBER); m.surf((x, y) => G(x, y, 0.034), [0.552, ...CORNER, END], [0.6435, 0.6575], RUBBER); } // the frame between the glasses
    // five flat blades in front of all that, matt black, standing a finger proud of the paint, and a post at each end that holds them
    const q1 = QS + 0.02, J = [...face_(0, FX, 9), ...CORNER.slice(1), q1], w = walk([[0.026, 0.0056], [-0.006, 0.0056], [-0.006, -0.0056], [0.026, -0.0056]]);
    for (let k = 0; k < 5; k++) { const y = 0.7065 - k * 0.0322; for (const [i, tone] of hi ? [[0, 0.34], [1, 0], [2, 0.25]] : [[0, 0.34], [1, 0]]) m.surf((q, t) => { const s = w(i + clamp(t, 0.001, 0.999)); return G(q, y + s[1] * (i === 1 ? 1.05 : 1), s[0]); }, J, [0, 1], RUBBER + tone); }
    { const w = walk([[0.03, -0.004], [-0.007, -0.004], [-0.007, 0.012], [0.012, 0.012]]); m.surf((y, i) => { const [d, e] = w(i); return G(q1 + e, y, d); }, [0.562, 0.722], [0, 1, 2, 3], RUBBER); }

    // ---- shut lines: the lid's edge down the lip, and the joint where the bumper meets the flank
    if (mid) { const line = (f, w, n) => m.surf((s, t) => { const p = f(s), o = f(s + 0.01), dx = o[0] - p[0], dy = o[1] - p[1], l = Math.hypot(dx, dy) || 1; return G(p[0] - (dy / l) * w * (t - 0.5) * 2, p[1] + (dx / l) * w * (t - 0.5) * 2, -0.003); }, lin(0, 1, hi ? n : 4), [0, 1], RUBBER);
      line((s) => [0.655, mix(TOP + 0.002, top(0.655) - 0.002, s)], 0.0022, 13); line((s) => [mix(BOX[1] + 0.004, FX + 0.42, s), mix(0.318, 0.346, s)], 0.0022, 12); line((s) => [QS + 0.012, mix(FOOT, foot(QS + 0.012) + 0.002, s)], 0.0035, 9); line((s) => [mix(FX + 0.42, QS + 0.012, s), mix(0.346, 0.362, s)], 0.0022, 8); } // the bumper is a piece of its own: it ends in an upright line where the flank ends
  });
  g.mirrorX(() => { const q0 = 0.545, q1 = QS + 0.004; g.surf((q, y) => { const v = (y - (FOOT + TOP) / 2) / ((TOP - FOOT) / 2); return G(q, y, 0.031 - 0.003 * (1 - v * v)); }, [q0, 0.7, ...CORNER.slice(0, -1), q1], hi ? [FOOT + 0.002, 0.6, (FOOT + TOP) / 2, 0.69, TOP - 0.002] : [FOOT + 0.002, TOP - 0.002], LENS); });
  { const p = F(0, 0.408); plateText(c, [0, 0.41, p[2] - 0.002], 'DASH', 0.37, 0.165, TRIM, c.DRL, { A: [[0, 0, 0, 1.3], [0, 1.3, 1, 2], [1, 2, 2, 1.3], [2, 1.3, 2, 0], [0, 0.72, 2, 0.72]], D: [[0, 0, 0, 2], [0, 2, 1.3, 2], [1.3, 2, 2, 1.4], [2, 1.4, 2, 0.6], [2, 0.6, 1.3, 0], [1.3, 0, 0, 0]] }, 0.0085); }
  return { F, G, over };
}

/** what lies between the cabin and the tail: two thin sails that carry the roof down to the deck, the roof's own edge standing over the back window like the mouth of a tunnel, and a flat black deck with the engine's lid a step above it */
export function sailsOf(c, { over }) {
  const { m, canopy, hi, mid, lin, S, THREE } = c, { PAINT, TRIM, RUBBER, LENS } = c;
  const top = c.curve([[0.7, 1.048], [0.79, 1.031], [0.82, 1.016], [0.85, 1.005], [1.0, 0.97], [1.4, 0.872], [1.7, 0.795], [1.87, 0.752]]), ox = c.curve([[0.7, 0.77], [1.0, 0.735], [1.4, 0.69], [1.87, 0.635]]), tx = c.curve([[0.7, 0.545], [1.2, 0.58], [1.87, 0.624]]), wd = 0.056, zz = [0.705, 0.76, 0.79, 0.81, 0.83, 0.85, ...lin(0.9, 1.87, hi ? 18 : mid ? 6 : 3)];
  const out = (z, t) => { const f = Math.max(0, 1 - t * 6); return [mix(ox(z), tx(z), clamp(t, 0, 1) ** 1.1) + 0.022 * f * f * ss(0.74, 1.0, z) + 0.03 * Math.sin(Math.PI * clamp(t, 0, 1)) * (1 - ss(0.8, 1.5, z)), mix(over(ox(z), z) - 0.012, top(z), t), z]; }, inner = (z) => tx(z) - wd;
  // one skin from the hip over the crest and down inside to the deck. The crest is as round as a wrist, so what shines on it is a broad soft line and not a thread
  const sail = (z, t) => { if (t <= 1) return out(z, t); const zi = Math.max(z, 0.8), x = inner(z); if (t >= 2) { const k = t - 2, X = x - 0.012 * k; return [X, mix(top(z), over(X, zi) - 0.012, k), z]; } const s = Math.PI * (t - 1); return [tx(z) - wd * (0.5 - 0.5 * Math.cos(s)), top(z) + 0.021 * Math.sin(s), z]; };
  m.mirrorX(() => {
    m.surf(sail, zz, hi ? [0, 0.05, 0.1, 0.18, 0.5, 0.9, 1, 1.12, 1.25, 1.38, 1.5, 1.62, 1.75, 1.88, 2, 2.1, 3] : [0, 0.12, 1, 1.5, 2, 3], PAINT);
  });
  // the edge of the roof, carried back past the glass: its face is a flat band, and the opening under it runs level till the last hand's width, where it turns down into the sails
  const A0 = S.rail - 0.03, N = 0.125, hood = (a, t) => { const p = canopy(0.69, a), u = (a - Math.PI / 2) / (Math.PI / 2 - A0); return [p[0] * (1 - 0.045 * t * Math.abs(u) ** 3), p[1] + 0.0085 - 0.012 * t - 0.012 * t * t, 0.69 + N * t]; };
  const xe = hood(A0, 1)[0], Rc = 0.075, yo = (x) => { const k = clamp((Math.abs(x) - (xe - Rc)) / Rc, 0, 1); return 1.036 - 0.012 * (x / xe) ** 2 - Rc * (1 - Math.sqrt(1 - k * k * 0.98)); }, as = hi ? [...lin(0, 1, 9).map((k) => mix(A0, A0 + 0.34, k)), ...lin(A0 + 0.45, Math.PI - A0 - 0.45, 9), ...lin(0, 1, 9).map((k) => mix(Math.PI - A0 - 0.34, Math.PI - A0, k))] : lin(A0, Math.PI - A0, mid ? 11 : 5), drip = (a) => { const p = hood(a, 1); return Math.max(0.012, p[1] - yo(p[0])); };
  m.surf(hood, as, hi ? [0, 0.4, 0.8, 0.94, 1] : [0, 1], PAINT); m.surf((a, k) => { const p = hood(a, 1); return [p[0], p[1] - drip(a) * k, p[2] + 0.004 * Math.sin(Math.PI * k)]; }, as, hi ? [0, 0.5, 1] : [0, 1], PAINT); m.surf((a, t) => { const p = hood(a, t); return [p[0], p[1] - drip(a), p[2]]; }, as, [0.25, 1], PAINT);
  // the deck, black from sail to sail, with flat matt blades across it behind the lid
  m.surf((z, u) => { const x = u * (inner(z) - 0.008); return [x, over(x, z) + 0.004, z]; }, lin(0.8, 1.84, hi ? 12 : 5), lin(-1, 1, 7), RUBBER + 0.2);
  if (mid) for (let k = 0; k < (hi ? 6 : 3); k++) { const z = 1.56 + k * (hi ? 0.046 : 0.092), w = walk([[0, 0.004], [0.031, 0.012], [0.033, 0.003]]); for (const i of [0, 1]) m.surf((u, t) => { const [dz, dy] = w(i + clamp(t, 0.001, 0.999)), x = u * (inner(z) - 0.05); return [x, over(x, z) + dy, z + dz]; }, lin(-1, 1, 5), [0, 1], RUBBER); }
  lidOf(c, { over, inner });
}
/** a mirror out on a stalk: a square shouldered shell in the body's colour, drawn out into an arm that stands on the door by the foot of the glass */
export function mirrorOf(c) {
  const { m, hi, mid, lin } = c, z = -0.6, X = 0.915, Y = 0.965, N = hi ? 28 : 12, A = [0.66, 0.888, -0.63]; // the middle of its glass, and where the arm stands
  const sq = (a, k) => Math.sign(k) * Math.abs(k) ** 0.42 * a, R = (t, a) => { const w = mix(0.081, 0.05, Math.abs(t) ** 2.6), h = mix(0.037, 0.02, Math.abs(t) ** 2.4); return [X + sq(w, Math.cos(a)) - 0.022 * t * t, Y + sq(h, Math.sin(a)) - 0.004 * t * t + 0.004 * Math.cos(a), z + 0.055 - 0.13 * t]; };
  m.surf((a, t) => R(t, a), lin(0, Math.PI * 2, N), hi ? [0, 0.08, 0.35, 0.6, 0.8, 0.93, 1] : [0, 0.6, 1], c.PAINT); m.surf((a, k) => { const p = R(1, a); return [mix(p[0], X - 0.022, k), mix(p[1], Y - 0.004, k), p[2] - 0.012 * k]; }, lin(0, Math.PI * 2, N), [0, 1], c.PAINT);
  { const w = walk([[1, 0], [0.93, 0.001], [0.92, 0.008]]); m.surf((a, k) => { const p = R(0, a), [s, d] = w(k); return [X + (p[0] - X) * s, Y + (p[1] - Y) * s, p[2] - d]; }, lin(0, Math.PI * 2, N), [0, 1, 2], c.PAINT); }
  m.surf((a, k) => { const p = R(0, a), s = 0.92 * k; return [X + (p[0] - X) * s, Y + (p[1] - Y) * s, z + 0.048]; }, lin(0, Math.PI * 2, N), [0.02, 1], c.RIM);
  m.tube([[A[0] - 0.03, A[1] - 0.03, A[2], 0.03, 0.02], [A[0] + 0.03, A[1] + 0.028, A[2] + 0.004, 0.028, 0.014], [X - 0.06, Y - 0.012, z - 0.012, 0.034, 0.018]], c.PAINT, mid ? 8 : 3, hi ? 10 : 6);
}
