// TENRAI HX, the hybrid hypercar: half racing prototype. No dash to speak of: a carbon beam hangs from door to door with nothing under it but the bare
// tub and its struts, one wide bent screen stands low on the beam under a visor, a squared wheel carries its own shift lamps, and a narrow bridge of
// carbon climbs from between the seats to the beam with the start button and three gear keys on its back. Carbon, titanium, ash grey pads, white light.
import { THREE, Parts, S, FEEL, skin, area, mat4, on, lin, ss, mix, clamp, fillet, rrect, disc, panel, panels, panelGeo, glazing } from './kit.js';
import { chair, roomMirror, doorMirror, pillar, legs, pedals } from './fittings.js';
import { hand } from './hands.js';
import { SAY } from './dials.js';

const { SOFT, SUEDE, GLOSS, METAL, CARBON, STITCH, LED, KNOB, LINING, RUBBER, HOT, SKIN, SEAT, ACCENT, DARK, A, B } = S, BLUE = S.CARPET; // no carpet in here: its slot is the blue lamp
const X = 0.36, WIDE = [0, 0, 1024, 200], MARKS = 204, SW = 0.5, SH = 0.0977, BOW = 0.045; // the screen: how wide, how high, how far its ends come to you
const LAMPS = 11;

/** more points on the long edges of an outline, so that it can be bent */
const dense = (o, d = 0.03, closed = true) => o.flatMap((a, i) => { if (!closed && i === o.length - 1) return [a]; const b = o[(i + 1) % o.length], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / d)); return Array.from({ length: n }, (_, k) => [mix(a[0], b[0], k / n), mix(a[1], b[1], k / n)]); });
const both = (h) => [...h, ...[...h].reverse().map(([x, ...q]) => [-x, ...q])]; // the right half of an outline, from the bottom up, and its mirror image

function build(D) {
  const m = new Parts(D.eye), w = new Parts([0, 0.34, 0.5]), scr = panels(), mir = panels(), [by, bz] = D.base, [hy, hz] = D.head;

  // ---- the beam, door to door. It drops where the screen stands on it
  const low = (x) => ss(0.292, 0.268, Math.abs(x - X)), wrap = (x) => ss(0.55, 0.8, Math.abs(x)) ** 1.5;
  const sect = (x) => { const p = low(x), e = 0.05 * wrap(x), t = 0.746 - 0.054 * p, f = -0.425 + e - 0.03 * p, u = 0.694 - 0.022 * p; return fillet([
    [by - 0.004, bz - 0.006, 0], [0.69, -0.8, 0.05], [0.697 - 0.01 * p, -0.655, 0.03], [t, -0.565, 0.012], [t, f - 0.046 + 0.026 * p, 0.003], [u, f, 0.003], [u - 0.012, f - 0.005, 0.004], [u - 0.026, f - 0.07, 0.02], [0.652, -0.655, 0.03], [0.5, -0.71, 0.05], [0.2, -0.66, 0]], 0.01, 2, false).map(([y, z]) => [x, y, z]); };
  const xs = [-0.8, -0.74, -0.68, -0.6, -0.4, -0.2, 0, 0.066, 0.074, 0.082, 0.09, 0.1, 0.24, 0.36, 0.48, 0.62, 0.63, 0.638, 0.646, 0.654, 0.7, 0.75, 0.8], mid = sect(-0.3), N = mid.length;
  const kind = (i) => { const y = (mid[i][1] + mid[i + 1][1]) / 2, z = (mid[i][2] + mid[i + 1][2]) / 2; return y > 0.7445 || (y > 0.68 && z < -0.5) ? SUEDE : z > -0.48 && y > 0.692 ? CARBON : y > 0.655 ? DARK : CARBON; };
  const rows = xs.map(sect); m.loft(rows, kind); const beam = skin(rows, xs), at = (y, front) => { for (let i = 0; i < N - 1; i++) { const a = mid[i], b = mid[i + 1]; if (a[2] > -0.48 && a[1] >= y && b[1] < y) return i + (a[1] - y) / (a[1] - b[1]); } return front; }, edge = at(0.7385, 8), foot = at(0.699, 9);
  for (const [a, b, n] of [[-0.775, 0.045, 24], [0.672, 0.78, 6]]) m.light(m.trace(beam, [[a, edge], [b, edge]], n), 0.0018); // a white thread along the upper edge
  const slope = Math.atan2(0.046, 0.052), faceM = (x, y) => { const p = beam(x, at(y, 8)); return mat4(p[0], p[1], p[2], -slope); };
  for (const [x, wd, n] of [[-0.67, 0.12, 6], [-0.2, 0.15, 8], [0.725, 0.07, 4]]) m.vent(on(faceM(x, 0.717), 0, 0, 0.0008), wd, 0.032, { n, across: true, r: 0.007, frame: METAL, slat: DARK, t: 0.0016, lean: x > 0 ? -0.4 : 0.4, tab: false });
  for (const x of [-0.575, -0.46, -0.31]) m.bolt(on(faceM(x, 0.717), 0, 0, 0.0004), 0.0045);
  { const M = on(faceM(-0.385, 0.717), 0, 0, 0.0008); m.plate(M, rrect(0.1, 0.02, 0.004, 2), 0.0016, METAL, { bevel: 0.0004 }); for (const k of [-1, 0, 1]) m.plate(on(M, k * 0.011, 0, 0.0005), [[-0.006, -0.0055], [-0.0025, -0.0055], [0.006, 0.0055], [0.0025, 0.0055]], 0.0006, k ? DARK : HOT, { bevel: 0.0001 }); } // a plate with our own mark: three strokes
  // under it: the bare tub, and the struts that carry the beam
  const rod = fillet(disc(0.0085, 8), 0, 1), node = (x, y, z) => { m.turn(mat4(x, y, z + 0.004), [[0.02, -0.012], [0.02, 0.006], [0.017, 0.009], [0.009, 0.009]], DARK, { seg: 12 }); m.bolt(mat4(x, y, z + 0.0125), 0.0055); };
  for (const [a, b] of [[-0.7, -0.52], [-0.52, -0.52], [-0.34, -0.16]]) { const top = a === b ? null : 1; if (top) { m.sweep([[a, 0.66, -0.5, 1], [b, 0.36, -0.6, 1]], rod, METAL, { n: 2 }); m.sweep([[2 * b - a > 0 ? 0.0 : 2 * b - a, 0.66, -0.5, 1], [b, 0.36, -0.6, 1]], rod, METAL, { n: 2 }); node(b, 0.36, -0.6); } }

  // ---- the screen: one bent sheet of black glass, narrower at its foot, under a visor of carbon
  const P = mat4(X, 0.7485, -0.468, -0.25), bend = ([x, y], z = 0) => [x, y, z + BOW * (x / 0.25) ** 2], glass = dense(fillet(both([[0.24, -0.053], [0.262, 0.053]]), 0.009, 3), 0.03);
  m.loft([[1, -0.034, 0.5], [1, -0.024, 0.9], [1, -0.008, 1], [1, -0.001, 1], [0.996, 0, 0.985], [0.996, 0, 0]].map(([k, z, h]) => glass.map(([x, y]) => bend([x * k, y * h], z))), (i) => GLOSS, { loop: true, M: P, hard: 30 });
  { const v = new THREE.Vector3(), nu = 29, st = scr.p.length / 3, [u0, v0, u1, v1] = area(...WIDE); for (let j = 0; j < 2; j++) for (let i = 0; i < nu; i++) { const h = mix(0.234, 0.2495, j), x = h * ((2 * i) / (nu - 1) - 1); v.set(...bend([x, (j - 0.5) * SH], 0.0006)).applyMatrix4(P); scr.p.push(v.x, v.y, v.z); scr.u.push(mix(u0, u1, x / SW + 0.5), mix(v0, v1, j)); if (i && j) { const k = st + nu + i; scr.i.push(k - nu - 1, k - nu, k, k - nu - 1, k, k - 1); } } }
  { const way = dense(fillet([[0.262, -0.05], [0.278, 0.052], [0.24, 0.0615], [-0.24, 0.0615], [-0.278, 0.052], [-0.262, -0.05]], 0.012, 3, false), 0.034, false), n = way.length; // the visor goes over the top and down both ends
    m.loft(way.map(([x, y], i) => { const a = way[Math.max(0, i - 1)], b = way[Math.min(n - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[1] - a[1]) / l, uy = -(b[0] - a[0]) / l, out = 0.02; return [[-0.0045, -0.03], [0, -0.034], [0, out - 0.004], [-0.0012, out], [-0.0034, out], [-0.0045, out - 0.003]].map(([d, z]) => bend([x + ux * d, y + uy * d], z)); }), (i) => (i === 1 ? CARBON : i === 2 || i === 3 ? METAL : SUEDE), { loop: true, M: P, hard: 25 }); }
  m.sweep([[X - 0.2, 0.694, -0.476, 1], [X, 0.694, -0.5, 1], [X + 0.2, 0.694, -0.476, 1]], rrect(0.03, 0.03, 0.004, 2), DARK, { n: 7 }); // its foot, all along

  // ---- the column, and on it two long paddles that stay where they are when the wheel turns
  const W = mat4(D.wheel[0], D.wheel[1], D.wheel[2], -D.tilt), R = D.rim;
  m.turn(on(W, 0, 0, -0.03), [[0.0001, -0.16], [0.03, -0.16], [0.034, -0.07], [0.03, -0.05], [0.03, -0.022], [0.027, -0.02], [0.0001, -0.02]], DARK, { seg: 18 });
  m.sweep([[X, 0.672, -0.5, 1.3], [X, 0.625, -0.405, 1], [X, 0.592, -0.33, 0.9]], rrect(0.07, 0.03, 0.006, 2), CARBON, { n: 6 });
  for (const s of [1, -1]) { const o = fillet([[0.03, -0.012], [0.085, -0.02], [0.098, -0.078], [0.112, -0.084], [0.13, -0.03], [0.131, 0.04], [0.118, 0.112], [0.098, 0.13], [0.09, 0.122], [0.1, 0.06], [0.094, 0.02], [0.03, 0.012]].map(([x, y]) => [x * s, y]), 0.012, 3); if (s < 0) o.reverse(); m.plate(on(W, 0, 0, -0.045), o, 0.004, METAL, { bevel: 0.0012, top: CARBON });
    m.plate(on(W, s * 0.1165, 0.085, -0.0443, 0, 0, -s * 0.14), rrect(0.011, 0.0022, 0.0006, 1), 0.0008, KNOB, { bevel: 0.0002 }); if (s > 0) m.plate(on(W, s * 0.1165, 0.085, -0.0443, 0, 0, -s * 0.14), rrect(0.0022, 0.011, 0.0006, 1), 0.0008, KNOB, { bevel: 0.0002 }); }

  // ---- the bridge: a narrow blade of carbon from between the seats up to the beam, daylight under it
  const cx = -0.045, up = [[-0.53, 0.735], [-0.45, 0.729], [-0.36, 0.7], [-0.24, 0.65], [-0.12, 0.606], [0.02, 0.566], [0.18, 0.534], [0.4, 0.512], [0.9, 0.505]], ridge = (z) => { let i = 0; while (i < up.length - 2 && up[i + 1][0] < z) i++; const g = (k) => { const a = up[Math.max(0, k - 1)], b = up[Math.min(up.length - 1, k + 1)]; return (b[1] - a[1]) / (b[0] - a[0]); }, [z0, y0] = up[i], [z1, y1] = up[i + 1], h = z1 - z0, t = (z - z0) / h; return y0 * (1 + 2 * t) * (1 - t) ** 2 + h * g(i) * t * (1 - t) ** 2 + y1 * t * t * (3 - 2 * t) + h * g(i + 1) * t * t * (t - 1); };
  const HW = 0.036, bar = fillet(both([[0.014, -0.052, 0.006], [HW - 0.004, -0.036, 0.004], [HW + 0.002, -0.008, 0], [HW - 0.0015, -0.0012, 0], [HW - 0.006, 0, 0]]), 0, 2);
  m.loft([...lin(-0.52, 0.2, 17), 0.3, 0.45, 0.7, 0.9].map((z) => bar.map(([x, y]) => [cx + x, ridge(z) + y, z])), (i) => { const y = (bar[i][1] + bar[(i + 1) % bar.length][1]) / 2; return y > -0.0078 && y < -0.0001 ? METAL : CARBON; }, { loop: true, hard: 20 });
  const top = (z, x = 0) => mat4(cx + x, ridge(z) + 0.0002, z, -Math.PI / 2 + Math.atan2(ridge(z - 0.01) - ridge(z + 0.01), 0.02)); // lying on it, its up is forwards
  const put = (z, o, x = 0) => { const M = top(z, x); m.contact(M, o, CARBON, 0.008, 0.75); return M; };
  { const M = put(-0.368, disc(0.0235, 18)); m.turn(M, [[0.024, 0], [0.024, 0.004], [0.0225, 0.0056], [0.0195, 0.0056], [0.0188, 0.002, RUBBER], [0.018, 0.002, RUBBER], [0.0177, 0.0068, B], [0.0166, 0.008, B], [0.006, 0.0072, B], [0.0001, 0.0072, B]], METAL, { seg: 28 }); // start
    m.turn(on(M, 0, 0, 0.0079), [[0.0128, 0], [0.0126, 0.0006], [0.0116, 0.0006], [0.0114, 0]], HOT, { seg: 28 }); m.plate(on(M, 0, 0.0008, 0.0078), rrect(0.0018, 0.0105, 0.0008, 2), 0.0004, KNOB, { bevel: 0.0002 });
    for (const s of [-1, 1]) m.sweep([[...new THREE.Vector3(s * 0.027, -0.02, 0).applyMatrix4(M).toArray(), 1], [...new THREE.Vector3(s * 0.027, -0.012, 0.013).applyMatrix4(M).toArray(), 1], [...new THREE.Vector3(s * 0.027, 0.012, 0.013).applyMatrix4(M).toArray(), 1], [...new THREE.Vector3(s * 0.027, 0.02, 0).applyMatrix4(M).toArray(), 1]], rrect(0.004, 0.004, 0.001, 1), METAL, { n: 9, up: [1, 0, 0] }); } // a guard rail either side
  [0, 1, 2].forEach((k) => { const o = rrect(0.044, 0.034, 0.005, 3), M = put(-0.31 + k * 0.043, o); m.bezel(on(M, 0, 0, 0.0022), rrect(0.048, 0.038, 0.006, 3), 0.0022, 0.0024, METAL, { lip: 0.002 }); m.key(M, 0.044, 0.034, { slot: GLOSS, out: 0.0062, r: 0.004 }); panel(scr, on(M, 0, 0, 0.0065), 0.03, 0.027, area(2 + k * 50, MARKS + 1, 48, 48)); });
  { const M = put(-0.155, disc(0.017, 14)); m.knob(M, 0.0165, 0.019, { side: METAL, cap: DARK, turn: -0.5, seg: 20 }); }
  for (const s of [-1, 1]) m.toggle(put(-0.108, disc(0.0065, 8), s * 0.016), 0.022, { up: s, nut: METAL });
  for (const z of [-0.418, -0.068, 0.02]) for (const s of [-1, 1]) m.bolt(top(z, s * (HW - 0.011)), 0.0034);
  for (const [z, d] of [[0.13, 0.06], [0.62, 0.09]]) m.loft([0, 0.35, 0.7, 1].map((t) => fillet([[-0.013, -d], [0.013, -d], [0.013, d], [-0.013, d]], 0.005, 2).map(([a, b]) => [cx + a * (1 + 1.2 * (2 * t - 1) ** 4), mix(0.35, ridge(z) - 0.045, t), z + b * (1 + 0.5 * (2 * t - 1) ** 2) + 0.03 * (1 - t)])), CARBON, { loop: true }); // what it stands on

  // ---- the tub: one shell. Sill, floor, tunnel, floor, sill, and the seats lie in it
  const tubP = fillet([[-0.82, 0.425, 0], [-0.672, 0.425, 0.014], [-0.632, 0.3, 0.04], [-0.6, 0.215, 0.03], [-0.16, 0.215, 0.03], [-0.115, 0.36, 0.02], [0.025, 0.36, 0.02], [0.07, 0.215, 0.03], [0.6, 0.215, 0.03], [0.632, 0.3, 0.04], [0.672, 0.425, 0.014], [0.82, 0.425, 0]], 0.02, 3, false), tz = [-0.7, -0.5, -0.2, 0.2, 0.7, 1.2];
  const tub = tz.map((z) => tubP.map(([x, y]) => [x, y, z])); m.loft(tub, CARBON); { const f = skin(tub, tz); for (const s of [-1, 1]) { const i = tubP.findIndex(([x, y], j) => (s < 0 ? x > -0.672 && y < 0.424 : j > 20 && y > 0.415)); m.light(m.trace(f, [[-0.62, i], [1.1, i]], 6), 0.002); } }
  m.plate(mat4(X, 0.2185, -0.2, -Math.PI / 2), rrect(0.34, 0.36, 0.02, 3), 0.003, METAL, { bevel: 0.001 }); for (let k = 0; k < 5; k++) m.plate(mat4(X, 0.2205, -0.31 + k * 0.055, -Math.PI / 2), rrect(0.28, 0.007, 0.002, 1), 0.002, RUBBER, { bevel: 0.0006 }); // where the heels rest
  m.plate(mat4(-X, 0.31, -0.565, -0.95), rrect(0.36, 0.2, 0.016, 3), 0.005, METAL, { bevel: 0.0012, holes: [-1, 0, 1].map((k) => rrect(0.075, 0.12, 0.012, 2).map(([a, b]) => [a + k * 0.105, b])) }); // and the passenger's
  { const M = mat4(-X, 0.272, -0.235, 0, Math.PI / 2); m.turn(M, [[0.012, -0.19], [0.03, -0.18], [0.04, -0.16], [0.04, 0.12], [0.03, 0.14], [0.014, 0.146], [0.014, 0.172, METAL], [0.0001, 0.172, METAL]], B, { seg: 18 }); for (const z of [-0.1, 0.06]) m.turn(on(M, 0, 0, z), [[0.0404, -0.012], [0.0424, -0.011], [0.0424, 0.011], [0.0404, 0.012]], METAL, { seg: 18 }); } // the red bottle that puts fires out

  const seat = [[0.36, -0.03, 0.2, 0.05, 0.05], [0.4, 0.06, 0.228, 0.085, 0.09], [0.375, 0.28, 0.246, 0.11, 0.1], [0.385, 0.46, 0.246, 0.13, 0.07], [0.54, 0.59, 0.24, 0.13, 0.05], [0.74, 0.68, 0.24, 0.12, 0.04], [0.88, 0.735, 0.225, 0.09, 0.036], [0.97, 0.765, 0.17, 0.085, 0.034], [1.05, 0.785, 0.14, 0.075, 0.03]];
  const back = chair(m, -X, seat, { n: 19, side: CARBON, sew: false, waist: 0.66, sink: 0.01 }), mine = chair(m, X, seat, { to: 0.32, n: 7, side: CARBON, sew: false, waist: 0.66, sink: 0.01 });
  const over = (rs, u0, u1, j0, j1, n = 14) => lin(0, 1, n).map((t) => { const j = Math.min(rs.length - 1.001, mix(j0, j1, t)), a = Math.floor(j), f = j - a, i = 7 + mix(u0, u1, t) * 2, k = Math.min(rs[0].length - 2, Math.floor(i)), g = i - k, q = (r) => [0, 1, 2].map((d) => mix(rs[r][k][d], rs[r][k + 1][d], g)), p = [0, 1, 2].map((d) => mix(q(a)[d], q(a + 1)[d], f)), A0 = q(a), A1 = q(a + 1), n2 = new THREE.Vector3(0, A1[2] - A0[2], A0[1] - A1[1]).normalize(); if (n2.z > 0 ? n2.y < 0 : n2.y < 0) n2.negate(); if (n2.z > 0) n2.negate(); return { p, n: n2.toArray() }; });
  for (const s of [-1, 1]) { m.band(over(back, s * 0.45, s * 0.12, 15.5, 6.2), 0.046, ACCENT, { lift: 0.006 }); m.band(over(back, s * 0.45, s * 0.12, 15.5, 6.2), 0.03, STITCH, { lift: 0.0066 }); } // the harness
  { const q = over(back, 0, 0, 6, 6.1, 2)[0].p; m.turn(mat4(q[0], q[1] + 0.012, q[2] - 0.012, -0.95), [[0.034, -0.008], [0.034, 0.004], [0.03, 0.008], [0.014, 0.008], [0.012, 0.011, B], [0.0001, 0.011, B]], METAL, { seg: 18 }); }
  for (const u of [-0.5, 0.5]) for (const rs of [mine, back]) m.gap(over(rs, u * 1.9, u * 1.9, 0.6, rs === mine ? 5.6 : 17, 14), 0.004); void mine;

  // ---- the doors: a rail of suede on top, bare carbon, one pad, a strap to pull
  const belt = by + 0.042, door = (z) => { const f = ss(-0.6, -0.35, z), k = ss(-0.42, -0.36, z); return fillet([[0.815, belt - 0.006], [0.808, belt, 0.003], [0.768 - 0.004 * f, belt - 0.002, 0.006], [0.76 - 0.004 * f, belt - 0.024, 0.005], [0.782, belt - 0.04, 0.006], [0.79, 0.655, 0.006], [0.788 - 0.02 * k, 0.632, 0.005], [0.786 - 0.026 * k, 0.505, 0.005], [0.79, 0.482, 0.006], [0.785, 0.42, 0]], 0.006, 2, false); };
  const zs = [-0.72, -0.56, -0.46, -0.41, -0.385, -0.36, -0.2, 0.1, 0.5, 1.1], dn = door(0), nD = dn.length, what = (i) => { const y = (dn[i][1] + dn[i + 1][1]) / 2; return y > belt - 0.026 ? SUEDE : y > 0.636 ? CARBON : y > 0.5 ? SKIN : CARBON; };
  for (const s of [-1, 1]) {
    const card = zs.map((z) => door(z).map(([x, y]) => [s * x, y, z])), f = skin(card, zs), find = (y) => { for (let i = 1; i < nD - 1; i++) if (dn[i + 1][1] <= y) return i + (dn[i][1] - y) / (dn[i][1] - dn[i + 1][1] || 1); return 1; }; m.loft(card, what);
    m.light(m.trace(f, [[-0.6, find(belt - 0.047)], [1, find(belt - 0.047)]], 12), 0.0018); for (const y of [0.548, 0.59]) m.seam(m.trace(f, [[-0.34, find(y)], [1, find(y)]], 6), SKIN, { two: false, w: 0.008 });
    m.sweep([[s * 0.786, 0.668, -0.3, 1], [s * 0.752, 0.655, -0.27, 1], [s * 0.735, 0.585, -0.2, 1], [s * 0.742, 0.52, -0.13, 1], [s * 0.77, 0.5, -0.105, 1]], rrect(0.026, 0.0035, 0.001, 1), ACCENT, { n: 14, up: [0, 0.6, 1], cap: 0 }); for (const [y, z] of [[0.672, -0.303], [0.498, -0.1]]) m.plate(mat4(s * (y > 0.6 ? 0.782 : 0.765), y, z, 0, -s * Math.PI / 2, s * 0.6), rrect(0.034, 0.014, 0.003, 2), 0.006, METAL, { bevel: 0.0008 });
    pillar(m, [[s * (D.wb + 0.012), by - 0.025, bz + 0.02, 1.2], [s * mix(D.wb, D.wt, 0.45), mix(by, hy, 0.5) + 0.004, mix(bz, hz, 0.47), 1], [s * (D.wt + 0.02), hy + 0.012, hz + 0.02, 1.1], [s * (D.wt + 0.04), hy + 0.036, hz + 0.3, 1.5]], 0.024, 0.052, SUEDE, { r: 0.003, n: 14 });
    m.sweep([[s * (D.wt + 0.036), hy + 0.034, hz + 0.2, 1], [s * (D.wt + 0.05), hy + 0.034, hz + 0.6, 1], [s * (D.wt + 0.05), hy + 0.01, hz + 1.3, 1]], rrect(0.044, 0.05, 0.004, 2), CARBON, { n: 6 });
    doorMirror(m, mir, s, [0.965, 0.818, -0.7], 0.172, 0.074, [0.8, belt - 0.004, -0.62], { ry: 0.3, r: 0.006, arm: CARBON, chord: 0.026, thick: 0.004, deep: 0.06 });
  }

  // ---- overhead: the bare shell with one rib down its middle, two white threads of light, a slim mirror
  const roofAt = (x, z) => hy + 0.02 * (1 - (x / (D.wt + 0.05)) ** 2) + 0.045 * ss(0, 0.3, z - hz) - 0.03 * ss(0.5, 1.3, z - hz) - 0.012 * ss(0.075, 0.055, Math.abs(x)) * ss(0.03, 0.09, z - hz);
  const ru = [-1, -0.8, -0.6, -0.4, -0.2, -0.119, -0.087, 0, 0.087, 0.119, 0.2, 0.4, 0.6, 0.8, 1]; m.loft([-0.03, -0.012, 0.03, 0.06, 0.1, 0.18, 0.3, 0.6, 1.3].map((dz, j) => ru.map((u) => [u * (D.wt + 0.05), roofAt(u * (D.wt + 0.05), hz + dz) + (j === 0 ? 0.014 : 0), hz + dz])), CARBON, { hard: 25 });
  for (const s of [-1, 1]) { const f = (x, z) => [x, roofAt(x, z), z]; m.light(m.trace(f, [[s * 0.12, hz + 0.075], [s * 0.44, hz + 0.075], [s * 0.5, hz + 0.13], [s * 0.5, hz + 0.6]], 18), 0.0028); }
  roomMirror(m, mir, mat4(0.06, hy - 0.036, hz - 0.15, 0.08, 0.42), 0.19, 0.04, [0.046, hy + 0.004, hz - 0.2], { r: 0.004, d: 0.01 });

  legs(m, X, -0.06, { apart: 0.15 }); pedals(m, X, 0.33, -0.5);
  m.surf((x, t) => [x * D.wb, by - 0.035 + 0.03 * t, bz - 0.05 + 0.05 * t], lin(-1, 1, 9), [0, 1], RUBBER); // where the wipers sleep

  // ---- the wheel. Local: z faces the driver, y is up the wheel. Flat on top and at the bottom, upright grips, one plate of carbon in the middle
  const GX = R - 0.006, ry = 0.114, line = dense(fillet(both([[0.088, -ry, 0.02], [GX - 0.014, -0.082, 0.026], [GX, -0.03, 0.03], [GX, 0.05, 0.03], [GX - 0.018, 0.094, 0.024], [0.1, ry, 0.018]]), 0.02, 4), 0.0125), nL = line.length;
  const sec = fillet([[-0.0118, -0.011], [-0.002, -0.016], [0.0112, -0.009], [0.0118, 0.006], [0.004, 0.0148], [-0.009, 0.0125]], 0.0075, 2);
  const ringAt = (i, k = 1) => { const p = line[(i + nL) % nL], a = line[(i + nL - 1) % nL], b = line[(i + 1) % nL], l = Math.hypot(b[0] - a[0], b[1] - a[1]), tx = (b[0] - a[0]) / l, ty = (b[1] - a[1]) / l, g = Math.abs(p[0]) > GX - 0.012 ? 1.1 : 0.94; return sec.map(([u, v]) => [p[0] + ty * u * k * g, p[1] - tx * u * k * g, v * k * g]); };
  const soft = (i) => Math.abs((line[i][0] + line[(i + 1) % nL][0]) / 2) > GX - 0.0135; { let from = 0; while (soft(from) === soft((from + nL - 1) % nL)) from++; for (let a = from, n = 0; n < nL;) { let k = 1; while (n + k < nL && soft((a + k) % nL) === soft(a % nL)) k++; w.loft(Array.from({ length: k + 1 }, (_, q) => ringAt(a + q)), soft(a % nL) ? A : CARBON, { loop: true, hard: 60 }); const c = ringAt(a, 1.05), d = ringAt(a, 1.0), e = line[(a + 1) % nL], o = line[a % nL], h = Math.hypot(e[0] - o[0], e[1] - o[1]), mv = (q, f) => q.map(([x, y, z]) => [x + ((e[0] - o[0]) / h) * f, y + ((e[1] - o[1]) / h) * f, z]); w.loft([mv(d, -0.0016), mv(c, -0.001), mv(c, 0.001), mv(d, 0.0016)], METAL, { loop: true }); a += k; n += k; } } // suede where the hands are, carbon between, a thin ring where they meet
  const slab = fillet(both([[0.086, -0.106, 0.004], [0.094, -0.07, 0.014], [0.092, -0.01, 0.02], [0.1, 0.05, 0.02], [0.112, 0.104, 0.004]]), 0.004, 3), w1 = fillet([[0.066, 0.071], [0.084, 0.099], [-0.084, 0.099], [-0.066, 0.071]], 0.006, 3), w2 = fillet([[-0.034, -0.1], [0.034, -0.1], [0.026, -0.071], [-0.026, -0.071]], 0.005, 2);
  w.plate(mat4(0, 0, 0.002), slab, 0.009, METAL, { bevel: 0.0014, top: CARBON, holes: [w1, w2] });
  w.plate(mat4(0, -0.004, -0.007), fillet(both([[0.05, -0.05], [0.07, 0.03], [0.05, 0.055]]), 0.012, 2), 0.026, DARK, { bevel: 0.003 }); w.turn(mat4(0, 0, -0.03), [[0.034, -0.02], [0.034, 0], [0.028, 0.002]], METAL, { seg: 18 }); // the box behind it
  // the shift lamps, let into the top of the rim
  w.plate(mat4(0, ry + 0.0005, 0.0158), rrect(0.178, 0.0135, 0.004, 2), 0.004, GLOSS, { bevel: 0.0008 }); const lampA = w.c; for (let i = 0; i < LAMPS; i++) w.face(mat4((i - (LAMPS - 1) / 2) * 0.0153, ry + 0.0005, 0.0161), rrect(0.0115, 0.0062, 0.0016, 1), LINING); const lampN = (w.c - lampA) / LAMPS;
  // what the thumbs find: the big mode dial in the middle, arrows either side of the mark, three buttons a side
  const Z = 0.0021, round = (x, y, slot, r = 0.0068) => w.turn(mat4(x, y, Z), [[r + 0.0026, 0], [r + 0.0024, 0.0036], [r + 0.0008, 0.0044], [r + 0.0004, 0.0016, RUBBER], [r, 0.0016, slot], [r, 0.0058, slot], [r - 0.001, 0.0066, slot], [0.0001, 0.0062, slot]], METAL, { seg: 14 });
  { const M = mat4(0, -0.004, Z); w.turn(M, [[0.031, 0], [0.031, 0.0012], [0.03, 0.002], [0.0225, 0.002], [0.022, 0.001]], DARK, { seg: 30 }); w.knob(on(M, 0, 0, 0.001), 0.019, 0.0165, { side: METAL, cap: B, mark: KNOB, turn: 0.52, seg: 30 }); for (let k = 0; k < 7; k++) { const a = (k - 3) * 0.52; w.plate(on(M, Math.sin(a) * 0.0263, Math.cos(a) * 0.0263, 0.0024, 0, 0, -a), rrect(0.0016, 0.0048, 0.0004, 1), 0.0006, k === 4 ? KNOB : k === 6 ? HOT : METAL, { bevel: 0.0001 }); } }
  for (const s of [-1, 1]) { w.key(mat4(s * 0.052, 0.0535, Z), 0.032, 0.0165, { slot: DARK, out: 0.0042, r: 0.004 }); const t = [[-0.0042, -0.0045], [0.0052, 0], [-0.0042, 0.0045]].map(([x, y]) => [x * s, y]); if (s < 0) t.reverse(); w.face(mat4(s * 0.052, 0.0535, Z + 0.0045), t, LED);
    round(s * 0.082, 0.029, s < 0 ? BLUE : KNOB); round(s * 0.0765, 0.0035, DARK); round(s * 0.075, -0.022, s < 0 ? ACCENT : DARK); w.key(mat4(s * 0.055, -0.052, Z), 0.026, 0.013, { slot: DARK, out: 0.0036, r: 0.003, mark: METAL }); for (const [x, y] of [[0.098, 0.092], [0.081, -0.093]]) w.bolt(mat4(s * x, y, Z), 0.0036); }
  for (const k of [-1, 0, 1]) w.plate(mat4(k * 0.0075, 0.053, Z + 0.0008), [[-0.004, -0.006], [-0.0015, -0.006], [0.004, 0.006], [0.0015, 0.006]], 0.0008, k ? METAL : ACCENT, { bevel: 0.0002 }); // our own mark again
  const wrists = [1, -1].map((s) => { const M = mat4(s * GX, 0.008, 0, 0, 0, 0, s, 1, 1); hand(w, M, 0.0138); return new THREE.Vector3(0.08, -0.106, 0.094).applyMatrix4(M); }), elbows = [1, -1].map((s) => new THREE.Vector3(X + s * 0.265, 0.5, 0.32));

  m.bake(); w.bake({ cell: 0.008, reach: 6, strength: 0.9 });
  const wheel = w.build(), slots = wheel.attributes.aS; let was = '', clock = 0;
  /** the lamps in the rim: from both ends to the middle, white, red, blue, and all of them blue when it is time. It only repaints their own points */
  const move = (_, b, dt) => { clock += dt; const v = clamp((b.rpm - 0.55) / 0.4, 0, 1), now = (b.shiftWin ?? 0) > 0.01, half = (LAMPS + 1) / 2, k = now ? (Math.sin(clock * 40) > -0.2 ? 99 : 0) : Math.round(v * half), key = `${k}`; if (key === was) return; was = key;
    for (let i = 0; i < LAMPS; i++) { const e = Math.min(i, LAMPS - 1 - i), s = k === 99 ? BLUE : e >= k ? LINING : e < 2 ? KNOB : e < 5 ? HOT : BLUE; for (let j = 0; j < lampN; j++) slots.array[lampA + i * lampN + j] = s; } slots.clearUpdateRanges(); slots.addUpdateRange(lampA, LAMPS * lampN); slots.needsUpdate = true; };
  return { shell: m.build(), wheel, screens: panelGeo(scr), mirrors: panelGeo(mir), wrists, elbows, move, ...glazing(D, belt), dash: [X, 0.76, -0.42], arm: 0.044 };
}

// ---------------------------------------------------------------- the glass: the revs go up one side, over the top and down the other, like the wheel in front of them.
// Inside that arch the gear and the speed. Left of it where the power goes, right of it the music
const INK = '#eef2f7', GREY = '#8d95a3', DIM = 'rgba(255,255,255,.12)', VOLT = '#58c2ff';
const ARCH = (() => { const p = fillet([[282, 188], [306, 22, 40], [718, 22, 40], [742, 188]], 0, 8, false), L = [0]; for (let i = 1; i < p.length; i++) L.push(L[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1])); const all = L[L.length - 1];
  return (t) => { const s = clamp(t, 0, 1) * all; let i = 1; while (i < p.length - 1 && L[i] < s) i++; const f = (s - L[i - 1]) / (L[i] - L[i - 1]), dx = (p[i][0] - p[i - 1][0]) / (L[i] - L[i - 1]), dy = (p[i][1] - p[i - 1][1]) / (L[i] - L[i - 1]); return [mix(p[i - 1][0], p[i][0], f), mix(p[i - 1][1], p[i][1], f), -dy, dx]; }; })(); // a point, and which way is in
function face(ui, d) {
  const { g, T, box, line, hot } = ui, v = clamp(d.rpm, 0, 1), now = hot(d); box(0, 0, 1024, 256, '#040507');
  const seg = (a, b, wd, col) => { const p = ARCH(a), q = ARCH(b); g.fillStyle = col; g.beginPath(); g.moveTo(p[0], p[1]); g.lineTo(q[0], q[1]); g.lineTo(q[0] + q[2] * wd, q[1] + q[3] * wd); g.lineTo(p[0] + p[2] * wd, p[1] + p[3] * wd); g.fill(); };
  const n = 64; for (let i = 0; i < n; i++) { const k = (i + 0.5) / n, on = k <= v, red = k > 0.875; seg(i / n + 0.0022, (i + 1) / n - 0.0022, on ? 19 : 13, on ? now || (red ? '#ff3a36' : k > v - 0.045 ? d.line : INK) : red ? 'rgba(255,52,48,.42)' : DIM); }
  for (let i = 0; i <= 8; i++) { const p = ARCH(0.012 + 0.976 * (i / 8)); T(String(i), p[0] + p[2] * 35, p[1] + p[3] * 35, 23, i > 6 ? '#ff6a62' : GREY, 'center', 600); }
  // gear and speed
  if (now) { g.fillStyle = now; g.beginPath(); g.moveTo(352, 78); g.lineTo(424, 78); g.lineTo(416, 172); g.lineTo(344, 172); g.fill(); } T(String(d.gear), 384, 128, 104, now ? '#040507' : d.line); T(String(d.speed), 646, 122, 126, INK, 'right'); T(d.unit, 646, 180, 24, GREY, 'right', 600);
  // the car from above, nose to the left: two motors in front, the engine behind, and which way the power runs
  const cy = 62, xf = 86, xr = 214, go = d.throttle > 0.05, back = !go && d.brake > 0.05, run = (d.t * (go ? 1 : -1) * 3) % 1, warm = d.tyre > 0.85 ? '#ff5a4e' : d.tyre < 0.3 ? '#7db4ff' : '#9fd6a4';
  g.strokeStyle = 'rgba(255,255,255,.34)'; g.lineWidth = 2.5; g.beginPath(); [[44, cy], [54, cy - 26], [110, cy - 32], [180, cy - 28], [240, cy - 35], [256, cy - 24], [256, cy + 24], [240, cy + 35], [180, cy + 28], [110, cy + 32], [54, cy + 26]].forEach(([x, y]) => g.lineTo(x, y)); g.closePath(); g.stroke();
  for (const x of [xf, xr]) for (const s of [-1, 1]) box(x - 17, cy + s * 41 - 6, 34, 12, warm);
  const flow = (x0, y0, x1, y1, col, live) => { line(x0, y0, x1, y1, 5, DIM); if (!live) return; const l = Math.hypot(x1 - x0, y1 - y0); g.save(); g.setLineDash([9, 7]); g.lineDashOffset = -run * 16; line(x0, y0, x1, y1, 5, col); g.restore(); void l; }, volt = d.nosOn ? '#fff' : back ? '#7dff9a' : VOLT;
  flow(140, cy, xf, cy, volt, go || back); for (const s of [-1, 1]) { flow(xf, cy + s * 8, xf, cy + s * 33, volt, go || back); flow(xr, cy + s * 12, xr, cy + s * 33, d.line, go); }
  box(xf - 9, cy - 9, 18, 18, go || back ? volt : '#5a616d'); box(128, cy - 13, 44, 26, '#1a1e26'); box(130, cy - 11, 40 * clamp(d.nos, 0, 1), 22, volt); box(xr - 20, cy - 13, 40, 26, go ? d.line : '#5a616d');
  const row = (y, name, k, col) => { T(name, 44, y, 23, GREY, 'left', 600); box(142, y - 6, 120, 9, DIM); box(142, y - 6, 120 * clamp(k, 0, 1), 9, col); }; row(143, 'NITROUS', d.nos, d.nosOn ? '#fff' : VOLT); row(177, 'TYRES', d.tyre, warm);
  // the music
  const L = d.levels, x0 = 764, W = 216; for (let i = 0; i < 24; i++) { const q = L ? L[Math.floor((i / 24) * L.length)] : 0, k = 3 + q * 58; box(x0 + i * 9, 80 - k, 5.5, k, L ? (i % 6 === 0 ? d.line : INK) : 'rgba(255,255,255,.3)'); } box(x0, 84, W, 2, DIM);
  const words = (d.track || 'Radio').split(' '), out = ['']; g.font = `700 30px ${ui.F}`; for (const q of words) { const t = out[out.length - 1] ? `${out[out.length - 1]} ${q}` : q; if (g.measureText(t).width > W && out[out.length - 1]) out.push(q); else out[out.length - 1] = t; }
  out.slice(0, 2).forEach((t, i) => T(t, x0, 108 + i * 29, 30, INK, 'left')); T(SAY[d.radio] || SAY.off, x0, 108 + Math.min(2, out.length) * 29 + 1, 22, GREY, 'left', 600);
  ['R', 'N', 'D'].forEach((k, i) => T(k, 26 + i * 50, MARKS + 26, 44, (k === 'R' ? d.gear === 'R' : k === 'D' && d.gear !== 'R') ? d.line : '#c3c8d2', 'center', 700)); // printed on the three keys
}

export default {
  look: (p) => { const line = p.line || '#8ff2ff'; return {
    dash: '#e2ecff', mood: ['#dfeaff', 0.9, 0.662, -0.52], thread: '#c9ccd2',
    slots: { [S.GLOVE]: ['#2b2d33', 0.25, 0.62, FEEL.LEATHER], [SOFT]: ['#2a2b30', 0.2, 0.7, FEEL.LEATHER], [SUEDE]: ['#26272b', 0.08, 0.95, FEEL.SUEDE], [SKIN]: ['#8c8f96', 0.12, 0.9, FEEL.SUEDE], [SEAT]: ['#9a9da4', 0.12, 0.88, FEEL.PERF], [A]: ['#34363c', 0.12, 0.92, FEEL.SUEDE], [B]: ['#8f1016', 0.6, 0.3, FEEL.PLAIN],
      [METAL]: ['#8d8a86', 0.95, 0.3, FEEL.BRUSHED], [DARK]: ['#22242a', 0.6, 0.38, FEEL.PLAIN], [CARBON]: ['#3a3d45', 0.65, 0.2, FEEL.WEAVE], [LINING]: ['#15161a', 0.4, 0.4, 0], [ACCENT]: [new THREE.Color(line).multiplyScalar(0.5), 0.15, 0.8, 0], [STITCH]: [new THREE.Color(line).multiplyScalar(0.36), 0.1, 0.8, 0], [LED]: ['#e6efff', 0, 1, 0, 0.62], [BLUE]: ['#4fbaff', 0, 1, 0, 0.9] },
  }; }, build, face,
};
