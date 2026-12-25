// ALISEO V6, the open one. One low black wing of leather from door to door and nothing in the middle of it. Everything the driver needs is gathered in a
// shroud of his own: a hood of woven carbon over one bent sheet of glass, a leaf of a vent on either side with a silver line thrown round it and a wedge of
// black touch glass under that, and one coloured cord running round the lot. Between the seats a slim console with three small tabs in a polished gate.
import { THREE, Parts, S, FEEL, skin, area, mat4, on, lin, ss, mix, clamp, spline, fillet, rrect, inset, panel, panels, panelGeo, glazing, pane } from './kit.js';
import { chair, roomMirror, doorMirror, legs, pedals } from './fittings.js';
import { wheel, column, cluster, place, face, SIDE, GATE, CLIMATE, LIGHTS } from './aliseo-wheel.js';
import { aliseo, SCREEN } from '../marques/aliseo.js';

const { SOFT, SUEDE, GLOSS, METAL, CARBON, STITCH, LED, LINING, RUBBER, HOT, SKIN, SEAT, CARPET, DARK, B } = S, BLUE = S.A;
const X = 0.36;
const both = (h) => [...h, ...[...h].reverse().map(([x, ...q]) => [-x, ...q])];

/** the glass is the car's own screen, bent as it is bent, so the rain ends where the frame begins */
function glass(D, belt) { const o = glazing(D, belt), k = 1.0; return { ...o, glass: [pane((u, v) => { const p = SCREEN.at((u * 2 - 1) * k, v); return [p[0], p[1], p[2]]; }, (u, v) => [SCREEN.at((u * 2 - 1) * k, v)[0], v * o.slope], 25, 9), o.glass[1]] }; }

function build(D) {
  const m = new Parts(D.eye), w = new Parts([0, 0.34, 0.5]), scr = panels(), mir = panels(), [by, bz] = D.base, [hy, hz] = D.head;

  // ---- the dash: one long low wing of black leather from the glass to a rounded nose, a slim black band let in under it, and below that a deep padded roll
  // in the colour of the seats from door to door. No screen in the middle, no stack: the wing just runs
  const wrap = (x) => ss(0.5, 0.8, Math.abs(x)) ** 1.4;
  const sect = (x) => { const q = ss(0.415, 0.35, Math.abs(x - X)), z = -0.438 + 0.045 * wrap(x), n = z - 0.075 * q, k = ss(0.02, -0.16, x), dn = -0.034 * k, o = 0.012 * k - 0.012 * (1 - k); return fillet([
    [by - 0.006, bz - 0.008, 0], [0.735, -0.84, 0.06], [0.744, -0.64, 0.09], [0.722, n - 0.075, 0.05], [0.676, n, 0.014], [0.66, n - 0.012, 0.004], [0.656, n - 0.02, 0.003], [0.609, n - 0.012, 0.003], [0.605, z - 0.004, 0.004], [0.597, z + 0.028 + o * 0.5, 0.018], [0.548 + dn * 0.4, z + 0.034 + o, 0.04], [0.498 + dn, z + 0.012 + o, 0.032], [0.478 + dn, z - 0.05, 0.02], [0.468 + dn * 0.6, -0.72, 0]], 0.01, 2, false).map(([y, q]) => [x, y, q]); };
  const xs = [-0.8, -0.74, -0.68, -0.6, -0.5, -0.3, -0.12, -0.07, -0.045, -0.02, 0.01, 0.12, 0.36, 0.6, 0.72, 0.8], mid = sect(-0.3), N = mid.length, my = (i) => [(mid[i][1] + mid[i + 1][1]) / 2, (mid[i][2] + mid[i + 1][2]) / 2];
  const kind = (i) => { const [y, z] = my(i); return y > 0.6605 ? SOFT : y > 0.6065 ? GLOSS : y > 0.44 && z > -0.5 ? SKIN : DARK; };
  const rows = xs.map(sect), dash = skin(rows, xs); m.loft(rows, kind);
  const at = (y, zmin) => { for (let i = 0; i < N - 1; i++) if (mid[i][2] > zmin && mid[i][1] >= y && mid[i + 1][1] < y) return i + (mid[i][1] - y) / (mid[i][1] - mid[i + 1][1]); return 8; }, deep = (z) => { for (let i = 0; i < N - 1; i++) if (mid[i][1] > 0.7 && mid[i + 1][2] >= z) return i + (z - mid[i][2]) / (mid[i + 1][2] - mid[i][2]); return 3; };
  /** a place on a skin with a face of its own: x to the right, z out of the skin */
  const stand = (f, a, b, e = 0.001) => { const [{ p, n }] = m.trace(f, [[a, b], [a + e, b]], 2), Z = new THREE.Vector3(...n), Xx = new THREE.Vector3(1, 0, 0).addScaledVector(Z, -Z.x).normalize(), Y = Z.clone().cross(Xx); return new THREE.Matrix4().makeBasis(Xx, Y, Z).setPosition(...p); };
  /** a piece of another stuff laid on a skin between two lines across it: lo(t), hi(t) for t = 0..1 along a0..a1 */
  const lay = (f, a0, a1, lo, hi, slot, { nu = 14, nv = 3, lift = 0.0008 } = {}) => m.loft(lin(0, 1, nu).map((t) => m.trace(f, [[mix(a0, a1, t), lo(t)], [mix(a0, a1, t), hi(t)]], nv).map(({ p, n }) => p.map((q, k) => q + n[k] * lift))), slot, { hard: 80, uv: (j, i) => [(j / (nu - 1)) * Math.abs(a1 - a0), i * 0.02] });
  const chin = at(0.587, -0.6), bed = at(0.634, -0.6);
  m.seam(m.trace(dash, [[-0.79, chin], [0.79, chin]], 34), SKIN, { two: false, w: 0.008 });
  { const a = deep(-0.68), b = deep(-0.56), c = (a + b) / 2, h = (b - a) / 2; lay(dash, -0.27, 0.0, (t) => c - h * Math.sin(Math.PI * t) ** 0.6, (t) => c + h * Math.sin(Math.PI * t) ** 0.6, S.SEAT, { nu: 13 }); for (const e of [-1, 1]) m.gap(m.trace(dash, lin(0, 1, 7).map((t) => [mix(-0.272, 0.002, t), c + e * h * Math.sin(Math.PI * clamp(t, 0.01, 0.99)) ** 0.6]), 14), 0.0024, { lift: 0.0011 }); // the loudspeaker: a leaf of fine holes in the top
    const s = deep(-0.9), w = 0.22; for (const [p, q] of [[-0.62, -0.16], [0.14, 0.58]]) lay(dash, p, q, () => s - w, () => s + w, RUBBER, { nu: 7, nv: 2 }); } // and the slots that clear the glass
  { // the glovebox: its joint in the roll and a small dark pull
    const t0 = at(0.592, -0.6), t1 = at(0.462, -0.6); m.gap(m.trace(dash, [[-0.63, t0], [-0.63, t1]], 12), 0.002, { lift: 0.0018 }); m.gap(m.trace(dash, [[-0.1, t0], [-0.13, t1]], 12), 0.002, { lift: 0.0018 }); m.gap(m.trace(dash, [[-0.63, t0], [-0.1, t0]], 16), 0.002, { lift: 0.0018 });
    const M = stand(dash, -0.33, at(0.522, -0.6)), o = fillet([[-0.046, -0.008], [0.036, -0.011], [0.046, 0.005], [0.03, 0.011], [-0.03, 0.01]], 0.007, 3); m.bezel(on(M, 0, 0, 0.0014), inset(o, -0.002), 0.002, 0.0016, SKIN, { lip: 0.002 }); m.face(M, o, RUBBER, { z: 0.0008 }); }
  { const M = stand(dash, -0.45, bed); panel(scr, on(M, 0, 0, 0.0016), 0.225, 0.0365, area(...SIDE), 0, 0.003); // what the passenger gets to see
    m.bezel(on(M, 0, 0, 0.0018), rrect(0.23, 0.042, 0.004, 2), 0.0016, 0.002, DARK, { lip: 0.001 }); const Q = stand(dash, -0.2, bed); m.plate(on(Q, 0, 0, 0.0014), fillet([[-0.075, -0.016], [0.1, -0.013], [0.115, 0.006], [0.06, 0.017], [-0.075, 0.017]], 0.004, 2), 0.0014, CARBON, { bevel: 0.0006 }); m.plate(on(Q, -0.03, 0, 0.0022), rrect(0.03, 0.003, 0.001, 1), 0.001, METAL, { bevel: 0.0003 }); }

  /** a vent: a leaf cut into a shell, dark behind, upright vanes deep in it and one blade like a smaller leaf that you push about */
  const span = (o, x) => { let a = 9, b = -9; o.forEach(([p, q], i) => { const [r, t] = o[(i + 1) % o.length]; if ((x - p) * (x - r) <= 0 && p !== r) { const y = q + ((t - q) * (x - p)) / (r - p); a = Math.min(a, y); b = Math.max(b, y); } }); return [a, b]; };
  const leaf = (M, shell, hole, slot, { d = 0.04, back = 0.05, blade }) => { m.plate(M, shell, back, slot, { bevel: 0.0025, holes: [hole] }); const lo = Math.min(...hole.map((q) => q[0])), hi = Math.max(...hole.map((q) => q[0])), R = (k, z) => { const cx = (lo + hi) / 2; return hole.map(([x, y]) => [cx + (x - cx) * k, y * k, z]); };
    m.loft([R(1, -0.0005), R(0.985, -0.012), R(0.93, -d)], GLOSS, { loop: true, M }); m.face(M, R(0.93).map(([x, y]) => [x, y]), RUBBER, { z: -d });
    for (let k = 1; k < 7; k++) { const x = mix(lo, hi, k / 7), [a, b] = span(hole, x); if (b - a > 0.012) m.loft([a + 0.001, b - 0.001].map((y) => [[x - 0.0009, y, -0.024], [x + 0.0009, y, -0.024], [x + 0.0022, y, -d], [x + 0.0004, y, -d]]), LINING, { loop: true, M }); }
    m.plate(on(M, 0, 0, -0.003, 0.05), blade, 0.005, DARK, { bevel: 0.0014, holes: [inset(blade, 0.0045)] }); };
  const flip = (o, s) => (s > 0 ? o : o.map(([x, y, ...r]) => [-x, y, ...r]).reverse()), band = (M, pts, prof, slot, n) => m.sweep(pts.map(([x, y, z = 0, k = 1]) => [...new THREE.Vector3(x, y, z).applyMatrix4(M).toArray(), k]), prof, slot, { n, up: new THREE.Vector3(0, 0, 1).transformDirection(M).toArray() });
  { // the passenger's vent: a small nacelle at the end of the wing, its inner end cut on the slant
    const M = mat4(-0.655, 0.701, -0.386, -0.14, 0.24), o = fillet([[-0.118, -0.045, 0.012], [0.052, -0.048, 0.016], [0.12, 0.02, 0.014], [0.108, 0.043, 0.014], [-0.06, 0.041, 0.03], [-0.122, 0.018, 0.016]], 0.01, 3), h = fillet([[-0.105, -0.031, 0.008], [0.044, -0.034, 0.01], [0.1, 0.018, 0.01], [0.092, 0.03, 0.01], [-0.055, 0.029, 0.02], [-0.108, 0.011, 0.01]], 0.01, 3); leaf(M, o, h, SOFT, { back: 0.08, blade: fillet([[-0.06, -0.012], [0.03, -0.013], [0.066, 0.011], [-0.045, 0.01]], 0.004, 2) });
    band(M, [[-0.1, 0.0175, 0.002, 0.55], [-0.055, 0.0315, 0.002, 0.55], [0.0, 0.0325, 0.002, 0.55], [0.088, 0.033, 0.002, 0.6], [0.1035, 0.022, 0.003, 0.9], [0.076, -0.0075, 0.003, 1.05], [0.045, -0.0365, 0.003, 1.15], [-0.03, -0.0355, 0.003, 1.15], [-0.098, -0.0335, 0.003, 1.05], [-0.1095, -0.02, 0.003, 0.9]], rrect(0.0075, 0.007, 0.002, 1), METAL, 24); }

  // ---- the driver's own shroud: a wide flat wing with a pod at each end, one line of coloured leather running all the way round it
  const HY = place(D).y - 0.009, dy = HY - 0.757; // the middle of the driver's glass: the shroud goes up and down with it
  // the pods are drawn the way they look from the seat, in units of 0.43 mm, then set in their places
  const U = 0.00043, q_ = ([x, y, ...r]) => [0.105 - (525 - x) * U, -0.01 + (235 - y) * U, ...r], POD = (s) => mat4(X + s * 0.285, 0.686 + dy * 0.6, -0.412, -0.24, -s * 0.24);
  const hoop = [[0.012, 0.606, -0.414], [0.12, 0.601, -0.404]]; // the way of the coloured line: under the pod, round its tip, over the top and behind the hood
  { const M = POD(1), v = new THREE.Vector3(); for (const p of [[60, 406], [300, 406], [405, 398], [488, 326], [527, 238], [500, 152], [430, 82], [330, 46], [200, 24], [70, 8]]) { v.set(...q_(p), 0.002).applyMatrix4(M); hoop.push([v.x - X, v.y, v.z]); } hoop.push([0.115, 0.796 + dy, -0.474], [0.065, 0.824 + dy, -0.492], [0, 0.838 + dy, -0.5]); }
  const way = [...hoop.map(([a, y, z]) => [X + a, y, z]), ...hoop.slice(0, -1).reverse().map(([a, y, z]) => [X - a, y, z])];
  { const f = spline(way), pts = lin(0, 1, 49).map(f); m.sweep(way, fillet([[-0.0055, -0.006], [0.0055, -0.006], [0.0055, 0.003], [0, 0.006], [-0.0055, 0.003]], 0, 1), SKIN, { n: 49, up: [0, 0.22, 1] });
    const back = [[1.012, 1.03, 0], [1.022, 1.05, 0.006], [1.022, 1.05, 0.022], [1.005, 1.0, 0.06], [0.97, 0.84, 0.12], [0.92, 0.55, 0.2], [0.84, 0.25, 0.3]].map(([kx, ky, dz]) => pts.map(([x, y, z]) => [X + (x - X) * kx, 0.705 + (y - 0.705) * ky, z - dz])); m.loft(back, SOFT, { hard: 60 }); m.seam(m.trace((a, b) => { const j = clamp(b, 0, 48), i = Math.min(47, Math.floor(j)); return [0, 1, 2].map((k) => mix(mix(back[1][i][k], back[1][i + 1][k], j - i), mix(back[2][i][k], back[2][i + 1][k], j - i), a)); }, [[0.62, 6], [0.62, 42]], 38), SOFT, { two: false, w: 0.008 }); }
  for (const s of [1, -1]) { const M = POD(s), P_ = (o, r, n = 3) => flip(fillet(o.map(q_), r, n), s);
    leaf(M, P_([[60, 398, 0.004], [402, 390, 0.02], [470, 330, 0.03], [516, 240, 0.02], [490, 160, 0.03], [425, 92, 0.03], [310, 54, 0.05], [60, 20, 0.004]], 0.02), P_([[208, 238, 0.008], [468, 234, 0.012], [478, 182, 0.02], [425, 140, 0.03], [168, 94, 0.012], [112, 130, 0.008]], 0.01), SOFT, { back: 0.05, blade: P_([[215, 205], [395, 212], [430, 190], [380, 168], [200, 142]], 0.004, 2) });
    band(M, [[150, 100, 0.4], [168, 88, 0.6], [290, 108, 0.75], [420, 131, 0.95], [474, 160, 1.15], [492, 204, 1.2], [474, 244, 1.2], [400, 251, 1.15], [225, 252, 1.15], [180, 272, 1.15], [145, 316, 1.05], [112, 360, 0.7]].map(([x, y, k]) => { const [a, b] = q_([x, y]); return [a * s, b, 0.003, k]; }), fillet([[-0.0042, -0.004], [0.0042, -0.004], [0.0042, 0.0018], [0.0018, 0.004], [-0.0018, 0.004], [-0.0042, 0.0018]], 0, 1), METAL, 30);
    { // the touch panel: a wedge of black glass with its signs lit in it
      const g = P_([[132, 382], [396, 380], [500, 276], [230, 272], [196, 292]], 0.006); m.plate(on(M, 0, 0, 0.0022), g, 0.0022, GLOSS, { bevel: 0.0008 }); { const [a, b] = q_(s > 0 ? [322, 327] : [330, 330]); panel(scr, on(M, a * s, b, 0.0026), 0.1, 0.0326, area(...(s > 0 ? LIGHTS : CLIMATE)), 0, 0.002); } } }
  m.loft([[0.715 + dy, -0.462], [0.66, -0.456], [0.612, -0.436], [0.59, -0.432]].map(([y, z]) => lin(-0.2, 0.2, 9).map((a) => [X + a, y, z + 0.02 * (a / 0.21) ** 2])), SUEDE); // the dark cowl under the glass, where the column comes through

  cluster(m, scr, D); column(m, D);

  // ---- the bridge: a low slim console that comes up out of the dark under the dash and runs back between the seats. A tray, a row of keys, the gate, two switches, then a padded box
  const cx = 0, up = [[-0.66, 0.345], [-0.48, 0.39], [-0.33, 0.425], [-0.18, 0.452], [-0.04, 0.472], [0.08, 0.486], [0.2, 0.494], [0.62, 0.5]], ridge = (z) => { let i = 0; while (i < up.length - 2 && up[i + 1][0] < z) i++; const g = (k) => { const a = up[Math.max(0, k - 1)], b = up[Math.min(up.length - 1, k + 1)]; return (b[1] - a[1]) / (b[0] - a[0]); }, [z0, y0] = up[i], [z1, y1] = up[i + 1], h = z1 - z0, t = clamp((z - z0) / h, 0, 1); return y0 * (1 + 2 * t) * (1 - t) ** 2 + h * g(i) * t * (1 - t) ** 2 + y1 * t * t * (3 - 2 * t) + h * g(i + 1) * t * t * (t - 1); };
  const bar = fillet(both([[0.08, -0.15, 0], [0.074, -0.03, 0.02], [0.066, 0.0035, 0.005], [0.052, 0.003, 0.003], [0.0495, -0.0012, 0.002], [0.047, -0.0012, 0]]), 0.001, 2, false), wd = (z) => mix(0.82, 1, ss(-0.6, -0.25, z)), barZ = [...lin(-0.66, 0.15, 17)];
  m.loft(barZ.map((z) => bar.map(([x, y]) => [cx + x * wd(z), ridge(z) + y, z])), (i) => { const a = bar[i], b = bar[i + 1], y = (a[1] + b[1]) / 2; return y < -0.02 ? CARBON : Math.abs(a[0]) < 0.0475 && Math.abs(b[0]) < 0.0475 ? GLOSS : DARK; }, { hard: 30 });
  const top = (z, x = 0) => mat4(cx + x, ridge(z) - 0.0008, z, -Math.PI / 2 + Math.atan2(ridge(z - 0.01) - ridge(z + 0.01), 0.02));
  { // the tray for a telephone, padded, with a bright hoop over the cup behind it
    const M = top(-0.4), o = rrect(0.078, 0.125, 0.018, 3); m.plate(on(M, 0, 0, 0.0024), o, 0.0024, DARK, { bevel: 0.001 }); m.plate(on(M, 0, 0, 0.0034), inset(o, 0.007), 0.0012, RUBBER, { bevel: 0.0006 });
    const C = top(-0.285); m.turn(C, [[0.0395, 0], [0.0395, 0.0024], [0.037, 0.0036], [0.0345, 0.0024], [0.034, 0.0006, RUBBER], [0.0001, 0.0006, RUBBER]], DARK, { seg: 26 }); band(C, [[-0.037, 0.004, 0.003], [-0.024, 0.0275, 0.0045], [0, 0.0365, 0.005], [0.024, 0.0275, 0.0045], [0.037, 0.004, 0.003]], rrect(0.005, 0.004, 0.0012, 1), METAL, 14); }
  { // the keys in front of the gate: the red triangle and four signs
    const M = top(-0.195), t = [[-0.0062, -0.0048], [0.0062, -0.0048], [0, 0.0062]]; m.plate(on(M, 0, 0, 0.0016), fillet([[-0.044, -0.03], [0.044, -0.03], [0.04, 0.026], [0.02, 0.034], [-0.02, 0.034], [-0.04, 0.026]], 0.008, 3), 0.0016, GLOSS, { bevel: 0.0007 }); m.face(M, t, HOT, { z: 0.002, holes: [t.map(([x, y]) => [x * 0.55, (y + 0.0011) * 0.55 - 0.0011])] });
    for (const [x, y] of [[-0.029, 0.004], [0.029, 0.004], [-0.029, -0.016], [0.029, -0.016], [0, -0.018]]) { m.face(on(M, x, y, 0.002), rrect(0.009, 0.0012, 0.0003, 1), LED); m.face(on(M, x, y + 0.004, 0.002), rrect(0.0032, 0.0028, 0.0006, 1), LED); } }
  { // the gate: a polished plate with a step round it, three slots cut in it, a small flat tab standing in each
    const M = top(-0.095), o = fillet([[-0.037, -0.05], [0.037, -0.05], [0.041, -0.02], [0.041, 0.046], [0.034, 0.052], [-0.034, 0.052], [-0.041, 0.046], [-0.041, -0.02]], 0.006, 3), slot = rrect(0.0115, 0.044, 0.003, 3); m.contact(M, o, GLOSS, 0.006, 0.75); m.plate(on(M, 0, 0, 0.0048), o, 0.005, METAL, { bevel: 0.002, holes: [-1, 0, 1].map((k) => slot.map(([a, b]) => [a + k * 0.0225, b + 0.0135])) }); m.face(M, inset(o, 0.004), RUBBER, { z: 0.0002 });
    m.gap([[-0.036, -0.0135], [0.036, -0.0135]].map(([x, y]) => { const v = new THREE.Vector3(x, y, 0.0046).applyMatrix4(M); return { p: v.toArray(), n: new THREE.Vector3(0, 0, 1).transformDirection(M).toArray() }; }), 0.0012);
    for (const k of [-1, 0, 1]) { const L = on(M, k * 0.0225, 0.0135 + [-0.01, 0.008, -0.004][k + 1], 0.001, [0.28, -0.2, 0.1][k + 1]); m.plate(on(L, 0, 0, 0.017), rrect(0.0088, 0.0125, 0.002, 2), 0.017, METAL, { bevel: 0.0016 }); m.plate(on(L, 0, 0, 0.0174), rrect(0.0056, 0.0085, 0.0015, 2), 0.0006, DARK, { bevel: 0.0003 }); }
    panel(scr, on(M, 0, -0.0295, 0.0051), 0.0588, 0.014, area(...GATE), 0, 0.002); }
  for (const x of [-0.021, 0.021]) { const M = top(0.005, x); m.key(M, 0.032, 0.026, { slot: DARK, out: 0.003, r: 0.004, mark: METAL }); } { const M = top(0.075); m.plate(on(M, 0, 0, 0.0016), rrect(0.088, 0.075, 0.01, 3), 0.0016, CARBON, { bevel: 0.0008 }); }
  { // the padded box between the seats, in their leather, its lid sewn down both sides
    const box_ = fillet(both([[0.09, -0.16, 0], [0.09, -0.02, 0.02], [0.074, 0.019, 0.016], [0.03, 0.022, 0.02]]), 0.012, 3, false), zs = [0.112, 0.118, 0.135, 0.2, 0.4, 0.66], k = [0, 0.86, 0.985, 1, 1, 1], R = zs.map((z, j) => box_.map(([x, y]) => [cx + x * mix(0.8, 1, k[j]), ridge(z) + (y < -0.1 ? y : mix(-0.03, y, k[j])), z])); m.loft(R, SKIN, { hard: 70 });
    const f = (x, z) => [cx + x, ridge(z) + 0.0208, z]; for (const s of [-1, 1]) m.seam(m.trace(f, [[s * 0.056, 0.15], [s * 0.056, 0.62]], 10), SKIN, { two: false, w: 0.008 }); }

  // ---- floor, tunnel, sills
  const tub = fillet([[-0.82, 0.41, 0], [-0.69, 0.41, 0.014], [-0.66, 0.24, 0.03], [-0.17, 0.215, 0.03], [-0.12, 0.31, 0.03], [0.12, 0.31, 0.03], [0.17, 0.215, 0.03], [0.66, 0.24, 0.03], [0.69, 0.41, 0.014], [0.82, 0.41, 0]], 0.02, 3, false), tz = [-0.74, -0.5, -0.2, 0.2, 0.62]; m.loft(tz.map((z) => tub.map(([x, y]) => [x, y, z])), (i) => (Math.abs(tub[i][0]) > 0.68 ? SOFT : CARPET));
  m.surf((x, t) => [x, mix(0.2, 0.62, t), -0.74 + 0.03 * t], [-0.8, 0.8], [0, 1], CARPET);
  for (const s of [-1, 1]) for (let k = 0; k < 3; k++) m.plate(mat4(s * (0.706 + k * 0.018), 0.4115, -0.12, -Math.PI / 2), rrect(0.009, 0.56, 0, 1), 0.0015, DARK, { bevel: 0.0004 }); // the tread
  for (const s of [-1, 1]) { const o = rrect(0.36, 0.42, 0.04, 2), M = mat4(s * X * 1.02, 0.236, -0.22, -Math.PI / 2); m.plate(M, o, 0.006, CARPET, { bevel: 0.002 }); }
  m.plate(mat4(X - 0.19, 0.31, -0.58, -0.85), rrect(0.09, 0.2, 0.012, 2), 0.006, DARK, { bevel: 0.0014, holes: [-1, 0, 1].map((k) => rrect(0.055, 0.009, 0.004, 2).map(([a, b]) => [a, b + k * 0.045])) }); // the rest for the left foot

  // ---- the seats: one shell from the cushion to the head, two high sides that stand clear of a smooth middle with a few long seams
  const seat = [[0.345, -0.075, 0.2, 0.004, 0.05], [0.4, -0.05, 0.232, 0.014, 0.09], [0.412, 0.05, 0.245, 0.06, 0.1], [0.39, 0.25, 0.25, 0.105, 0.1], [0.4, 0.41, 0.25, 0.135, 0.08], [0.54, 0.505, 0.248, 0.14, 0.06], [0.7, 0.555, 0.242, 0.125, 0.05], [0.83, 0.59, 0.205, 0.075, 0.045], [0.925, 0.61, 0.152, 0.04, 0.05], [1.01, 0.625, 0.135, 0.03, 0.045], [1.05, 0.635, 0.105, 0.012, 0.03]];
  for (const [x, to, n] of [[-X, 1, 22], [X, 0.3, 8]]) { const f = chair(m, x, seat, { to, n, mid: SKIN, shell: GLOSS, waist: 0.6, sink: 0.016 }), g = skin(f, lin(0, to, n)), r0 = (to * (to < 1 ? 2 : 3)) / (n - 1), r1 = to < 1 ? to : 14 / (n - 1), nr = to < 1 ? n - 2 : 12; for (const u of [5.75, 7, 8.25]) m.seam(m.trace(g, [[r0, u], [r1, u]], nr), SKIN, { two: false, w: 0.008 });
    m.seam(m.trace(g, [[r0, 5], [r0, 9]], 5), SKIN, { two: false, w: 0.008 });
    for (const u of [0.5, 13.5]) m.band(m.trace(g, [[0, u], [to, u]], n), 0.0075, GLOSS, { lift: 0.0016 }); /* the edge of the shell */
    if (to === 1) { for (const c of [3, 11]) lay(g, 10 / 21, 15 / 21, (t) => c - 0.8 * Math.sin(Math.PI * t) ** 0.6, (t) => c + 0.8 * Math.sin(Math.PI * t) ** 0.6, RUBBER, { nu: 11, nv: 3, lift: 0.003 }); /* the gap you can put a hand through */ m.gap(m.trace(g, [[15 / 21, 5], [15 / 21, 9]], 5), 0.002); m.seam(m.trace(g, [[16 / 21, 7], [20 / 21, 7]], 5), SKIN, { two: false, w: 0.008 }); } }
  m.surf((x, y) => [x, y, 0.7], lin(-0.8, 0.8, 5), [0.3, 0.96], SOFT); m.plate(mat4(cx, 0.7, 0.67), rrect(0.2, 0.3, 0.02, 3), 0.02, SOFT, { bevel: 0.004 });

  // ---- the doors: black leather along the top that carries on the line of the dash; under it the coloured roll of the dash runs on into the door and widens like the
  // blade of a spear, with a dark hollow in it where the pull lies on the slant; below that black, with a mesh over the loudspeaker
  const belt = by + 0.03, yT = (z) => mix(0.606, belt - 0.085, ss(-0.55, 0.15, z)), yB = (z) => mix(0.512, 0.455, ss(-0.5, 0.1, z));
  const door = (z) => { const f = ss(-0.62, -0.38, z), t = yT(z), b = yB(z); return fillet([[0.86, belt - 0.012], [0.84, belt + 0.002, 0.012], [0.786 - 0.006 * f, belt - 0.002, 0.016], [0.768 - 0.004 * f, belt - 0.034, 0.02], [0.774, t + 0.006, 0.006], [0.777, t + 0.001, 0.001], [0.774, t - 0.004, 0.003], [0.764 - 0.01 * f, t - 0.022, 0.012], [0.758 - 0.014 * f, mix(b, t, 0.5), 0.03], [0.762 - 0.012 * f, b + 0.016, 0.014], [0.778, b, 0.003], [0.774, b - 0.01, 0.006], [0.768, 0.43, 0.015], [0.785, 0.4, 0]], 0.006, 2, false); };
  const zs = [-0.78, -0.62, -0.5, -0.4, -0.28, -0.14, 0, 0.16, 0.34, 0.66], dn = door(0), nD = dn.length, what = (i) => { const y = (dn[i][1] + dn[i + 1][1]) / 2; return y > yT(0) + 0.0012 ? SOFT : y > yT(0) - 0.0016 ? RUBBER : y > yB(0) + 0.0005 ? SKIN : DARK; };
  for (const s of [-1, 1]) {
    const card = zs.map((z) => door(z).map(([x, y]) => [s * x, y, z])), f = skin(card, zs), find = (z, y) => { for (let i = 1; i < nD - 1; i++) { const a = f(z, i)[1], b = f(z, i + 1)[1]; if (b <= y) return i + clamp((a - y) / (a - b || 1), 0, 1); } return 1; }, lineOn = (g, a, b, n) => lin(a, b, n).map((z) => m.trace(f, [[z, find(z, g(z))], [z + 0.002, find(z + 0.002, g(z + 0.002))]], 2)[0]); m.loft(card, what);
    m.seam(lineOn(() => belt - 0.05, -0.7, 0.62, 14), SOFT); m.seam(lineOn((z) => yT(z) - 0.03, -0.7, 0.62, 16), SKIN, { two: false, w: 0.008 }); m.seam(lineOn((z) => yB(z) + 0.022, -0.7, 0.62, 16), SKIN, { two: false, w: 0.008 });
    // the hollow and the pull across it: a bar of pierced leather between two ends of satin metal, high in front, low behind
    { const z0 = -0.44, z1 = 0.06, mid_ = (t) => mix(0.562, 0.556, t), hgt = (t) => 0.062 * Math.sin(Math.PI * clamp(t, 0.002, 0.998)) ** 0.62; m.loft(lin(0, 1, 15).map((t) => { const z = mix(z0, z1, t); return lin(-1, 1, 7).map((k) => { const y = mid_(t) + k * hgt(t), p = f(z, find(z, y)), e = 0.0026; return [p[0] - s * e, p[1], p[2]]; }); }), RUBBER, { hard: 80 });
      const P0 = [s * 0.748, 0.636, -0.375], P1 = [s * 0.75, 0.508, -0.055], way_ = [[P0[0], P0[1], P0[2], 0.9], [s * 0.716, 0.63, -0.352, 1.05], [s * 0.706, 0.6, -0.285, 1.1], [s * 0.708, 0.553, -0.165, 1.1], [s * 0.72, 0.518, -0.085, 1.05], [P1[0], P1[1], P1[2], 0.95]], pr = fillet([[-0.007, -0.012], [0.007, -0.012], [0.009, 0], [0.006, 0.012], [-0.006, 0.012], [-0.008, 0]].map(([x, y]) => [x * 1.25, y * 1.2]), 0.006, 1); m.sweep(way_, pr, METAL, { n: 14 }); const g = spline(way_); m.sweep(lin(0.3, 0.76, 6).map((t) => { const q = g(t); return [q[0], q[1], q[2], q[3] * 1.1]; }), pr, S.SEAT, { n: 9 });
      const k = g(0.2), K = mat4(k[0] - s * 0.0088, k[1], k[2], 0, -s * Math.PI / 2); m.plate(K, rrect(0.016, 0.01, 0.003, 2), 0.001, DARK, { bevel: 0.0003 }); }
    { // the mesh low in front, and the strip of small keys by the sill
      lay(f, -0.66, -0.43, (t) => find(-0.55, 0.492), (t) => find(-0.55, 0.42), S.SEAT, { nu: 6, nv: 4 }); const p = f(0.02, find(0.02, 0.432)), M = mat4(p[0] - s * 0.002, p[1], p[2], 0, -s * Math.PI / 2); m.plate(on(M, 0, 0, 0.002), rrect(0.1, 0.022, 0.008, 3), 0.003, GLOSS, { bevel: 0.0008 }); for (let k = 0; k < 4; k++) m.face(on(M, -0.033 + k * 0.022, 0, 0.0024), rrect(0.007, 0.0016, 0.0004, 1), LED); }
    doorMirror(m, mir, s, [0.96, 0.845, -0.63], 0.172, 0.078, [0.8, belt - 0.004, -0.58], { ry: 0.3, r: 0.026, arm: CARBON, chord: 0.024, thick: 0.007, deep: 0.07 });
  }
  // the frame of the screen in one piece from door to door, wrapped in black suede: two broad pillars and a deep flat rail over the glass
  { const way = SCREEN.frame(8, 9, 6).map(([a, k]) => { const p = SCREEN.at(a, k); return [p[0] * 0.988, p[1] - 0.012, p[2] + 0.014, mix(1.3, 1.1, ss(0.6, 1, k))]; }), nL = way.length, prof = fillet([[-0.02, -0.014], [0.02, -0.016], [0.022, 0.004], [0.012, 0.015], [-0.014, 0.015], [-0.021, 0.005]], 0.006, 1), rows = [], T = new THREE.Vector3(), Rr = new THREE.Vector3(), Y = new THREE.Vector3(), Z = new THREE.Vector3(0, 0.62, -0.78);
    for (let i = 0; i < nL; i++) { const a = way[Math.max(0, i - 1)], b = way[Math.min(nL - 1, i + 1)], q = way[i]; T.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize(); Rr.crossVectors(T, Z).normalize(); Y.crossVectors(Rr, T); rows.push(prof.map(([x, y]) => [q[0] + (Rr.x * x + Y.x * y) * q[3], q[1] + (Rr.y * x + Y.y * y) * q[3], q[2] + (Rr.z * x + Y.z * y) * q[3]])); }
    m.loft(rows, SUEDE, { loop: true, hard: 40 }); }
  { const rail = (u) => { const p = SCREEN.at(u, 1), e = ss(0.88, 0.55, Math.abs(u)); return [p[0] * 0.985, p[1] - 0.006 - 0.012 * e, p[2] + mix(0.012, 0.048, e), mix(0.3, 1, e)]; }; m.sweep(lin(-0.88, 0.88, 13).map(rail), fillet([[-0.045, -0.009], [0.045, -0.011], [0.047, 0.008], [-0.045, 0.012]], 0.006, 1), SUEDE, { n: 19 });
    for (const s of [-1, 1]) { const q = rail(s * 0.55), M = mat4(q[0], q[1] - 0.0045, q[2] + 0.047, 0.1, 0, -s * 0.05); m.plate(M, rrect(0.085, 0.011, 0.002, 2), 0.004, METAL, { bevel: 0.0008 }); m.plate(on(M, 0, 0, 0.0006), rrect(0.03, 0.005, 0.0016, 2), 0.001, RUBBER, { bevel: 0.0003 }); } } // the plates the roof locks into
  roomMirror(m, mir, mat4(0.02, hy - 0.075, hz - 0.1, 0.08, 0.42), 0.2, 0.042, [0.016, hy + 0.016, hz - 0.03], { r: 0.012, d: 0.01 });

  legs(m, X, -0.055, { apart: 0.14 }); pedals(m, X, 0.33, -0.52); m.surf((x, t) => [x * D.wb, by - 0.036 + 0.03 * t, bz - 0.05 + 0.05 * t], lin(-1, 1, 9), [0, 1], RUBBER);

  const helm = wheel(w, D);

  // ---- the hard roof, for rain. It comes last, so that leaving it out is a shorter list and nothing more
  m.lid = m.i.length;
  { const roofAt = (u, t) => { const p = SCREEN.at(u, 1); return [mix(p[0] * 1.02, u * 0.645, ss(0, 0.6, t)), mix(p[1] - 0.004, 1.116 - 0.15 * Math.abs(u) ** 4.6, t) + 0.022 * Math.sin(Math.PI * t), mix(p[2] + 0.004, 0.62 - 0.12 * u ** 4, t)]; }; m.loft([0, 0.03, 0.12, 0.3, 0.5, 0.75, 1].map((t) => lin(-1, 1, 15).map((u) => roofAt(u, t))), SUEDE);
    for (const u of [-0.42, 0.42]) m.seam(m.trace(roofAt, [[u, 0.08], [u, 0.95]], 10), SUEDE, { two: true });
    for (const s of [-1, 1]) { m.sweep([-1, 0.1, 0.35, 0.7, 1].map((t) => { const q = t < 0 ? SCREEN.at(s, 0.87) : roofAt(s * 0.985, t); return [q[0], q[1] - 0.004, q[2] + (t < 0 ? 0.01 : 0), t < 0 ? 0.8 : 1]; }), rrect(0.044, 0.034, 0.008, 2), SOFT, { n: 12 }); const q = roofAt(s, 0.8); m.sweep([[s * 0.782, belt - 0.02, 0.44, 1.5], [s * 0.735, belt + 0.18, 0.46, 1.2], [q[0], q[1], q[2], 1.1]], rrect(0.05, 0.05, 0.008, 2), SOFT, { n: 7, up: [0, 0, 1] }); } }

  m.bake(); w.bake({ cell: 0.008, reach: 6, strength: 0.9 });
  const helmG = w.build();
  return { shell: m.build(), lid: m.lid, wheel: helmG, screens: panelGeo(scr), mirrors: panelGeo(mir), wrists: helm.wrists, elbows: helm.elbows, move: helm.lamps(helmG.attributes.aS), ...glass(D, belt), dash: [X, 0.75, -0.41], arm: 0.044 };
}

export default {
  look: (p) => { const own = (p.name === 'ROSSO' && aliseo.tint.ROSSO) || p.line || '#9cc0dc', h = new THREE.Color(p.body).getHSL({}), tan = h.s > 0.35 && h.h > 0.07 && h.h < 0.9, c = (k) => new THREE.Color(tan ? '#e2cbab' : own).multiplyScalar(k); return { // red leather, but saddle brown under a blue, green or yellow skin
    dash: '#e6eefc', mood: ['#e8eeff', 0.7, 0.64, -0.43], thread: c(0.7),
    slots: { [S.GLOVE]: ['#26272c', 0.25, 0.62, FEEL.LEATHER], [SOFT]: ['#1d1d21', 0.28, 0.62, FEEL.LEATHER], [SUEDE]: ['#18181b', 0.06, 0.95, FEEL.SUEDE], [SKIN]: [tan ? '#9c5f33' : '#8e1016', 0.3, 0.58, FEEL.LEATHER], [SEAT]: ['#222226', 0.2, 0.75, FEEL.PERF], [STITCH]: [c(0.62), 0.1, 0.8, 0], [S.ARMOUR]: ['#202125', 0.16, 0.6, FEEL.PLAIN], [S.ACCENT]: ['#eab226', 0.35, 0.4, FEEL.PLAIN], [B]: ['#a80f16', 0.7, 0.26, FEEL.PLAIN],
      [METAL]: ['#8d9198', 0.95, 0.26, FEEL.BRUSHED], [DARK]: ['#1b1c20', 0.55, 0.42, FEEL.PLAIN], [CARBON]: ['#2b2d33', 0.65, 0.2, FEEL.WEAVE], [CARPET]: ['#1a1a1d', 0.05, 1, FEEL.CARPET], [LINING]: ['#0e0e12', 0.12, 0.7, 0], [LED]: ['#e6efff', 0, 1, 0, 0.6], [BLUE]: ['#4fbaff', 0, 1, 0, 0.9] },
  }; }, build, face,
};
