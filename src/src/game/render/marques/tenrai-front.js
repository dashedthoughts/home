import { clamp, ss, mix } from './tools.js';
import { outline, spline } from './skin.js';

// TENRAI HX, what belongs to its nose: the sunken middle of the bonnet with its outlet, the mouth and all that stands in it, the wing under it and the splitter
const { abs, max, min, sin, cos, PI } = Math;

// THE MIDDLE OF THE BONNET lies lower than the two folded edges beside it: from the foot of the screen it falls away under them, is deepest at the outlet, and comes up to meet them again at the beak
const depth = spline([[-2.4, 0], [-2.34, 0.003], [-2.28, 0.012], [-2.18, 0.014], [-2.015, 0.047], [-1.9, 0.08], [-1.77, 0.104], [-1.66, 0.114], [-1.52, 0.062], [-1.42, 0.017], [-1.36, 0.0], [-1.3, 0]]);
/** metres the bonnet lies under its own line. edge = where the fold stands: a sharp brink above, a soft foot below */
export const sunk = (x, z, edge) => { if (z > -1.36 || z < -2.34) return 0; const k = clamp((edge - abs(x)) / mix(0.075, 0.036, ss(-2.2, -1.95, z)), 0, 1); return max(0, depth(z)) * (1 - (1 - k) ** 2); };

/** the panel between that fold and the lid's joint lies a little hollow towards the screen, so that the joint runs along a ridge of its own */
export const dish = (x, z, edge) => { if (z > -1.15 || z < -1.95) return 0; const b = LID(z), u = (2 * abs(x) - edge - b) / (b - edge); return abs(u) >= 1 ? 0 : 0.011 * (1 - u * u) ** 2 * ss(-1.95, -1.6, z) * (1 - ss(-1.3, -1.15, z)); };

// THE FLANK OF THE NOSE is folded: from the corner a line climbs back to the arch, and under it the metal falls in and comes out again to the floor
export const foldLine = spline([[-2.0, 0.455], [-1.8, 0.492], [-1.65, 0.516], [-1.5, 0.532]]);
export const cheek = (y, z) => { if (z > -1.3 || z < -2.0) return 0; const d = foldLine(z) - y; return d <= 0 ? 0 : 0.017 * ss(-2.0, -1.8, z) * (1 - ss(-1.6, -1.35, z)) * (1 - Math.exp(-d / 0.045)) * (1 - 0.75 * ss(0.12, 0.34, d)); };

// seen from above (x, z): the outlet, one bent edge towards the nose and one straight edge towards the screen; the joint across the nose; the joint of the lid
export const VENT = outline([[-0.1, -2.022], [0.05, -2.02], [0.135, -2.004], [0.166, -1.97, 0.03], [0.186, -1.88], [0.215, -1.684, 0.015], [-0.1, -1.684]]);
export const NOSE = spline([[0, -2.18], [0.125, -2.168], [0.297, -2.098], [0.46, -2.02], [0.66, -1.915]]), LID = spline([[-2.098, 0.297], [-1.93, 0.366], [-1.762, 0.437], [-1.6, 0.497], [-1.465, 0.535], [-1.34, 0.546], [-1.2, 0.522], [-1.07, 0.482]]);
// seen from the front (x, y): the mouth, round where it meets the post, falling outwards to the wheel
export const MOUTH = outline([[0.085, 0.08], [0.07, 0.178, 0.03], [0.036, 0.222, 0.03], [0.036, 0.366, 0.14], [0.3, 0.374], [0.585, 0.402, 0.09], [0.672, 0.27, 0.06], [0.745, 0.18], [0.79, 0.08]]);

/** the one long wiper, parked low across the foot of the screen: an arm from the middle of the scuttle, and a blade that lies along the glass */
export function wiper({ m, hi, top, RUBBER, TRIM }) {
  const on = (x, z, up, r, s = r) => [x, top(x, z) + up, z, r, s];
  m.tube([[0.06, -1.19], [0.2, -1.12], [0.33, -1.03], [0.44, -0.93], [0.53, -0.84], [0.595, -0.765]].filter((_, i) => hi || i % 2 == 1 || !i).map(([x, z], i, l) => on(x, z, 0.01, i && i < l.length - 1 ? 0.007 : 0.004, 0.011)), RUBBER, hi ? 9 : 3, hi ? 6 : 4);
  m.tube([on(0.03, -1.285, 0.005, 0.014, 0.012), on(0.17, -1.2, 0.016, 0.011, 0.008), on(0.33, -1.035, 0.02, 0.0065, 0.006)], TRIM, hi ? 9 : 3, hi ? 7 : 4);
}

/** half of what stands in the mouth and under it; the other half is its mirror. off(p, d, y) = a point d metres inside the plan */
export function front({ m, hi, lin, n, P, off, at, top, PAINT, TRIM, RUBBER }) {
  const p1 = P(0.86), pe = P(0.628);
  // the dark: a back wall and a roof
  m.surf((p, k) => off(p, 0.17, mix(0.11, 0.44, k)), lin(0, p1, n(16, 8)), [0, 1], RUBBER);
  m.surf((p, k) => { const q = off(p, mix(0.012, 0.17, k), 0); const y = top(q[0], q[2]) - 0.03; q[1] = mix(y, min(y, 0.445), ss(0.5, 0.58, q[0])); return q; }, lin(0, p1, n(16, 8)), [0, 1], RUBBER);
  // the wire before the coolers, fine and close
  const D = 0.085, x0 = 0.012, x1 = 0.45, y0 = 0.155, y1 = 0.388;
  if (hi) { const w = 0.0013, g = 0.0135, h = y1 - y0; for (const s of [-1, 1]) for (let c = x0 - (s > 0 ? h : 0); c < x1 + (s > 0 ? 0 : h); c += g) { const t0 = max(0, s > 0 ? (x0 - c) / h : (c - x1) / h), t1 = min(1, s > 0 ? (x1 - c) / h : (c - x0) / h); if (t1 - t0 < 0.03) continue; m.surf((t, k) => off(P(max(0.002, c + s * h * t + (k - 0.5) * 2 * w)), D + 0.002 * k * s, y0 + h * t), [t0, t1], [0, 1], TRIM); } }
  // the blade beside it: an upright edge, and a black skin that swings outwards from it into the dark and spreads at its foot into the floor
  { const f = (u, v) => { const foot = (1 - v) ** 3, x = mix(0.45, 0.735, u) + 0.045 * foot * u, d = 0.08 + 0.1 * max(0, u) ** 1.4 * (1 - 0.6 * foot) - 0.012 * sin(PI * min(1, u * 1.8)); return off(P(x), d, mix(0.152, 0.415, v)); };
    m.surf(f, lin(0, 1, n(11, 5)), hi ? [0, 0.08, 0.18, 0.32, 0.6, 1] : [0, 0.3, 1], TRIM); m.surf((k, v) => off(P(0.45 - 0.002 * k), mix(0.08, 0.12, k), mix(0.152, 0.41, v)), [0, 1], [0, 1], RUBBER); }
  // the wing in the body's colour: a thin blade from the foot of the post, bowed, blunt and free at its ends
  { const f = (p, a) => { const u = p / pe, c = mix(0.1, 0.062, u ** 2), h = mix(0.02, 0.012, u), e = 0.5 - 0.5 * cos(a), lift = 0.03 * e * mix(1, 0.6, u) + 0.012 * u ** 2; return off(p, mix(-0.002, 0.012, u ** 2) + c * e, 0.169 + lift + h * sin(a) * (1 - 0.55 * e)); };
    const A = lin(0, PI * 2, n(13, 7)); m.surf(f, lin(0, pe, n(16, 8)), A, PAINT); m.surf((k, a) => { const q = f(pe, a), o = f(pe, PI / 2); return q.map((v, i) => mix(v, (o[i] + f(pe, PI * 1.5)[i]) / 2, k)); }, [0, 1], A, PAINT); }
  // the splitter: hidden behind the wing in the middle, black and thin at the corners, close under the body and back to the wheel
  { const ends = (() => { let a = 0, b = P(0.965); for (let i = 0; i < 22; i++) { const q = (a + b) / 2; if (at(q).z < -1.545) a = q; else b = q; } return a; })();
    const edge = (p, k) => { const D = mix(0.085, 0.036, ss(pe * 0.75, pe * 1.15, p)), y = 0.147 + 0.008 * ss(pe * 0.9, pe * 1.4, p) - 0.01 * ss(-1.8, -1.55, at(p).z), a = PI * (1.5 - clamp(k, 1, 2)); return off(p, k < 1 ? mix(0.2, D, k) : k > 2 ? mix(D, 0.3, k - 2) : D - 0.005 * cos(a), y + 0.012 * sin(a) + (k < 1 ? 0.012 * (1 - k) : 0)); };
    for (const [K, slot] of [[[0, 0.999], RUBBER], [hi ? [1, 1.3, 1.7, 2] : [1, 2], RUBBER], [[2.001, 3], RUBBER]]) m.surf(edge, lin(0, ends, n(30, 12)), K, slot);
    const p2 = P(0.7), p3 = P(0.8); m.surf((p, k) => off(p, 0.045, mix(0.14, mix(0.15, at(p).low + 0.02, ss(p2, p3, p)), k)), lin(p2, ends, n(14, 6)), [0, 1], RUBBER); } // the dark between it and the body
}
