// RYUSEI TT, the honest sports car of the nineties. The scuttle lies low and the road starts right behind it. One black pad runs out of the left
// door, round the corner, across under the glass and back into the right door in a single sweep, a row of red thread all the way along it. Two round
// dials with orange needles, a twin gauge for the turbos, a cassette deck with its lights dancing, three round dials for the air, and a short lever
// with a ball of titanium high on the slope beside the hand. Red carpet. Nothing glows that does not have to.
import { THREE, Parts, S, FEEL, skin, spline, area, mat4, on, lin, ss, mix, fillet, rrect, inset, disc, panel, panels, panelGeo, glazing } from './kit.js';
import { chair, roomMirror, doorMirror, pillar, legs, pedals, rim } from './fittings.js';
import { hands } from './hands.js';
import { SAY } from './dials.js';

const { SOFT, SUEDE, GLOSS, METAL, STITCH, KNOB, LINING, RUBBER, SKIN, SEAT, CARPET, ACCENT, DARK, A, B } = S;
const X = 0.36;
// where things lie on the canvas: two dials, the window between them, the air dials under it, two boost gauges, the cassette deck
const DIAL = 232, WIN = [464, 0, 176, 164], AIR = [464, 192, 58], POD = 132, DECK = [640, 136, 384, 118];

/** corners rounded like fillet(), but every corner gives the same number of points each time, and each strip knows which corner it starts from */
function edge(p) { const pts = [], from = []; p.forEach(([a, b, r = 0], i) => { const q = !r || !i || i === p.length - 1 ? [[a, b]] : fillet([p[i - 1], [a, b, r], p[i + 1]], 0, 2, false).slice(1, -1); for (const v of q) { pts.push(v); from.push(i); } }); return { pts, from }; }

function build(D) {
  const m = new Parts(D.eye), w = new Parts([0, 0.34, 0.5]), scr = panels(), mir = panels(), [by, bz] = D.base, [hy, hz] = D.head;

  // ---- the sweep: one line from door to door, seen from above, and one section carried along it. The dash's ledge grows into the arm rest
  const half = [ // the lip x y z, where the top begins x y z (under the glass, then along the side window), how much of it is door
    [0, 0.836, -0.41, 0, by - 0.004, bz - 0.03, 0], [0.16, 0.836, -0.418, 0.2, by - 0.004, bz - 0.028, 0], [0.33, 0.838, -0.422, 0.4, by - 0.004, bz - 0.02, 0], [0.5, 0.844, -0.405, 0.6, by - 0.002, bz - 0.01, 0], [0.63, 0.853, -0.355, 0.735, by, bz + 0.01, 0.06], [0.705, 0.862, -0.265, 0.795, by + 0.012, -0.6, 0.35],
    [0.74, 0.87, -0.14, 0.808, by + 0.026, -0.36, 0.8], [0.752, 0.876, 0.02, 0.81, by + 0.034, -0.1, 1], [0.756, 0.878, 0.25, 0.81, by + 0.036, 0.2, 1], [0.756, 0.876, 0.6, 0.81, by + 0.036, 0.6, 1], [0.756, 0.872, 1.1, 0.81, by + 0.036, 1.1, 1]], H = half.length - 1;
  const way = spline([...half.slice(1).reverse().map(([a, b, c, d, ...r]) => [-a, b, c, -d, ...r]), ...half]), at = (u) => way((u + H) / (2 * H));
  const names = ['top', 'top', 'top', 'pad', 'under', 'under', 'panel', 'ledge', 'low', 'low', 'low', 'foot', 'foot'];
  const line = (u) => { const q = at(u), a = at(Math.max(-H, u - 0.02)), b = at(Math.min(H, u + 0.02)), l = Math.hypot(b[0] - a[0], b[2] - a[2]), nx = -(b[2] - a[2]) / l, nz = (b[0] - a[0]) / l, e = q[6], M = (p, d) => mix(p, d, e); // nx, nz points into the cabin
    const s = edge([[-0.05, 0.002], [-0.022, 0.0015, 0.01], [0, -0.001, 0.012], [M(0.003, 0.002), -0.036, 0.005], [-0.007, -0.043, 0.003], [M(-0.02, -0.01), -0.047, 0.004], [M(-0.026, -0.002), M(-0.118, -0.158), 0.008], [M(-0.012, 0.058), M(-0.124, -0.166), 0.005], [M(-0.014, 0.06), M(-0.14, -0.196), 0.012], [M(-0.05, 0.004), M(-0.2, -0.262), 0.03], [M(-0.062, -0.012), M(-0.4, -0.46), 0.02], [M(-0.062, 0.004), M(-0.46, -0.48), 0.008], [M(-0.062, 0.004), 0.2 - q[1]]]);
    const P = s.pts.map(([o, y]) => [q[0] + nx * o, q[1] + y, q[2] + nz * o]), O = [q[3], q[4], q[5]]; return { row: [O, [0, 1, 2].map((k) => mix(O[k], P[0][k], 0.5) + (k === 1 ? 0.003 : 0)), ...P], from: [-1, -1, ...s.from] }; };
  const us = [-10, -8.6, -7.4, -6.7, -6.2, -5.8, -5.4, -5, -4.6, -4.2, -3.8, -3.3, -2.6, -1.8, -1, -0.4, 0], all = [...us, ...us.slice(0, -1).reverse().map((v) => -v)], L = all.map(line), rows = L.map((q) => q.row), from = L[0].from, f = skin(rows, all), N = from.length;
  const stuff = (door) => (i) => { const k = names[Math.max(0, from[i])]; return k === 'top' ? SOFT : k === 'pad' ? SKIN : k === 'under' ? RUBBER : k === 'panel' ? (door ? ACCENT : A) : k === 'ledge' ? (door ? SKIN : DARK) : k === 'low' ? SOFT : CARPET; };
  const cut = us.indexOf(-5.8); m.loft(rows.slice(0, cut + 1), stuff(true)); m.loft(rows.slice(cut, all.length - cut), stuff(false)); m.loft(rows.slice(all.length - cut - 1), stuff(true));
  const last = (k) => from.lastIndexOf(k), pad = (last(2) + from.indexOf(3)) / 2 + 0.16, face = (k) => last(5) + k * (from.indexOf(6) - last(5));
  m.seam(m.trace(f, [[-9.8, pad], [9.8, pad]], 76), SKIN, { two: false, w: 0.01 }); // the thread, door to door
  m.seam(m.trace(f, [[-9.8, 2.45], [9.8, 2.45]], 60), SOFT, { two: false, w: 0.008 });
  for (const s of [-1, 1]) { m.gap(m.trace(f, [[s * 5.8, 1.2], [s * 5.8, last(3)]], 8), 0.003); m.gap(m.trace(f, [[s * 5.8, last(5)], [s * 5.8, N - 4]], 14), 0.004); m.seam(m.trace(f, [[s * 6.4, last(8) + 0.35], [s * 9.8, last(8) + 0.35]], 22), SKIN, { two: false, w: 0.009 }); } // where the door shuts
  m.gap(m.trace((x, k) => [x, by - 0.001 - 0.002 * k, bz + 0.055 + 0.03 * k + 0.05 * x * x], [[-0.6, 0], [0.6, 0]], 14), 0.012); // air for the glass
  /** a place on the dash's own face: u along the sweep, k down the panel, z out of it */
  const spot = (u, k) => { const [q] = m.trace(f, [[u, face(k)], [u + 0.01, face(k)]], 2), a = f(u - 0.05, face(k)), b = f(u + 0.05, face(k)), z = new THREE.Vector3(...q.n), x = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize(), y = new THREE.Vector3().crossVectors(z, x); return new THREE.Matrix4().makeBasis(x, y, z).setPosition(...q.p); };
  for (const [u, wd] of [[-3.75, 0.125], [3.75, 0.108], [-1.9, 0.125]]) m.vent(on(spot(u, 0.47), 0, 0, 0.0035), wd, 0.05, { n: 3, frame: DARK, slat: DARK, t: 0.0022, r: 0.005, lean: 0.4 });
  m.gap(m.trace(f, [[-3.4, last(8) + 0.4], [-3.36, last(9) + 0.6], [-1.3, last(9) + 0.6], [-1.26, last(8) + 0.4]], 22), 0.003); // the glove box

  // ---- the binnacle: a low hood that swells out of the pad, two dials in thin rings, a small window between them
  const P = mat4(X, 0.838, -0.387, -0.25), pw = 0.35, ph = 0.128, R0 = 0.0535, DX = 0.1105;
  const shape = fillet([[-pw / 2, -ph / 2, 0.02], [pw / 2, -ph / 2, 0.02], [pw / 2 - 0.004, ph / 2 - 0.006, 0.05], [0.06, ph / 2 + 0.002, 0.1], [-0.06, ph / 2 + 0.002, 0.1], [-pw / 2 + 0.004, ph / 2 - 0.006, 0.05]], 0, 7), out = (y) => 0.008 + 0.034 * ss(-0.03, ph / 2, y);
  { const O = (d, z, k = 1, dy = 0) => inset(shape, d).map(([x, y]) => [x * k, y * k + dy, z(y)]), hood = [O(0, () => -0.21, 0.72, -0.05), O(0, () => -0.13, 0.9, -0.024), O(0, () => -0.06, 0.98, -0.005), O(0, (y) => out(y) - 0.02), O(0, (y) => out(y) - 0.004), O(0.0014, out), O(0.0056, out), O(0.007, (y) => out(y) - 0.003), O(0.0075, () => -0.001)];
    m.loft(hood.slice(0, 5), SKIN, { loop: true, M: P }); m.loft(hood.slice(4), SUEDE, { loop: true, M: P, hard: 60 }); m.face(P, inset(shape, 0.006), A);
    const back = hood.map((r) => r.map((q) => new THREE.Vector3(...q).applyMatrix4(P).toArray())), g = skin(back, back.map((_, i) => i)), n0 = shape.findIndex(([x, y]) => x > 0.1 && y > 0), n1 = shape.length - 1; m.seam(m.trace(g, [[3.35, n0 - 6], [3.35, n1]], 36), SKIN, { two: false, w: 0.009 }); }
  const ring = (M, r, t = 0.0034, h = 0.006, slot = METAL) => m.turn(M, [[r + t, 0], [r + t, h - 0.0012], [r + t - 0.001, h], [r + 0.0012, h], [r, h - 0.001], [r - 0.0012, 0.0006, RUBBER]], slot, { seg: 34 });
  [-1, 1].forEach((s, i) => { const M = on(P, s * DX, 0, 0.0002); ring(M, R0); panel(scr, on(M, 0, 0, 0.0014), R0 * 2, R0 * 2, area(i * DIAL, 0, DIAL, DIAL), 0, R0 * 0.985); });
  { const M = on(P, 0, 0.002, 0.0002), a = 0.1, b = (a * WIN[3]) / WIN[2]; m.bezel(on(M, 0, 0, 0.0034), rrect(a + 0.006, b + 0.006, 0.007, 3), 0.003, 0.004, DARK, { lip: 0.003 }); panel(scr, on(M, 0, 0, 0.0012), a, b, area(...WIN), 0, 0.004); }
  m.sweep([[X, 0.72, -0.44, 1.25], [X, 0.72, -0.3, 1.12], [X, 0.706, -0.19, 1]], fillet([[-0.034, -0.034], [0.034, -0.034], [0.028, 0.024], [-0.028, 0.024]], 0.013, 3), SOFT, { n: 5 }); // the column
  for (const s of [-1, 1]) { m.sweep([[X + s * 0.028, 0.716, -0.232, 1.1], [X + s * 0.08, 0.728, -0.236, 1], [X + s * 0.128, 0.736, -0.226, 0.9]], disc(0.0052, 7), DARK, { n: 4, cap: 0 }); m.sweep([[X + s * 0.104, 0.7325, -0.2315, 1], [X + s * 0.13, 0.7365, -0.2258, 1.05]], disc(0.0078, 8), DARK, { n: 2 }); m.sweep([[X + s * 0.112, 0.7338, -0.2297, 1], [X + s * 0.1145, 0.734, -0.2292, 1]], disc(0.0081, 8), KNOB, { n: 2, cap: 0 }); } // lights left, wipers right

  // ---- twin boost: two small cups in one moulded foot, turned to your eye
  { const Q = mat4(0.094, 0.866, -0.452, -0.2, 0.3), r = 0.0275; m.loft([[0.86, -0.075, -0.016], [1, -0.03, -0.004], [1, 0.0, 0]].map(([k, z, y]) => fillet([[-0.068, -0.05, 0.004], [0.068, -0.05, 0.004], [0.06, 0.004, 0.02], [-0.06, 0.004, 0.02]], 0, 4).map(([a, b]) => [a * k, b * k + y, z])), SOFT, { loop: true, M: Q }); m.face(Q, fillet([[-0.068, -0.05, 0.004], [0.068, -0.05, 0.004], [0.06, 0.004, 0.02], [-0.06, 0.004, 0.02]], 0, 4), SOFT);
    [-1, 1].forEach((s, i) => { const M = on(Q, s * 0.0325, 0, 0); m.turn(M, [[0.0001, -0.07], [0.012, -0.069], [0.022, -0.058], [r + 0.003, -0.036], [r + 0.0038, 0.004], [r + 0.0038, 0.0095], [r + 0.0028, 0.0108, METAL], [r + 0.0006, 0.0108, METAL], [r, 0.0098, METAL], [r - 0.0004, 0.0005, RUBBER]], DARK, { seg: 24 }); panel(scr, on(M, 0, 0, 0.0016), r * 2, r * 2, area(640 + i * POD, 0, POD, POD), 0, r * 0.985); }); }

  // ---- the slope in the middle: deck, air, then the lever, then down between the seats
  const cx = -0.035, spine = [[-0.44, 0.822, 0.1], [-0.4, 0.8, 0.1], [-0.318, 0.655, 0.094], [-0.29, 0.64, 0.09], [-0.2, 0.631, 0.082], [-0.08, 0.619, 0.074], [0.02, 0.6, 0.07], [0.1, 0.545, 0.066], [0.18, 0.515, 0.064], [0.4, 0.505, 0.064], [0.8, 0.5, 0.064]];
  const shelf = (z) => { let i = 0; while (i < spine.length - 2 && spine[i + 1][0] < z) i++; const [a, b] = [spine[i], spine[i + 1]], t = (z - a[0]) / (b[0] - a[0]); return [mix(a[1], b[1], t), mix(a[2], b[2], t)]; };
  const zc = [-0.44, -0.4, -0.322, -0.314, -0.296, -0.284, -0.2, -0.08, 0.0, 0.04, 0.085, 0.115, 0.18, 0.4, 0.8], over = (z) => { const [y, b] = shelf(z), t = 0.01; return edge([[-b - 0.03, 0.2], [-b - 0.014, y - 0.08, 0.02], [-b - 0.002, y - t, 0.004], [-b, y - 0.002, 0.003], [-b + 0.004, y, 0.002], [b - 0.004, y, 0.002], [b, y - 0.002, 0.003], [b + 0.002, y - t, 0.004], [b + 0.014, y - 0.08, 0.02], [b + 0.03, 0.2]]); };
  { const E = over(0), R = zc.map((z) => over(z).pts.map(([x, y]) => [cx + x, y, z])), g = skin(R, zc), side = E.from.lastIndexOf(2), other = E.from.indexOf(7); m.loft(R.slice(0, 11), (i) => { const k = E.from[i]; return k < 1 || k > 8 ? CARPET : k === 4 ? DARK : k > 1 && k < 7 ? METAL : SKIN; }); m.loft(R.slice(10), (i) => (E.from[i] > 1 && E.from[i] < 7 ? SKIN : CARPET));
    for (const i of [side - 0.9 - 2, other + 0.9 + 2]) m.seam(m.trace(g, [[-0.38, i], [0.06, i]], 16), SKIN, { two: false, w: 0.009 }); }
  const slope = (d, x = 0) => { const a = [0.8, -0.4], b = [0.655, -0.318], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return mat4(cx + x, mix(a[0], b[0], d / l), mix(a[1], b[1], d / l) + 0.0002, -Math.PI / 2 + Math.atan2(a[0] - b[0], b[1] - a[1])); }; // lying on the steep part, up is up
  const flat = (z, x = 0) => mat4(cx + x, shelf(z)[0] + 0.0002, z, -Math.PI / 2 + Math.atan2(shelf(z - 0.01)[0] - shelf(z + 0.01)[0], 0.02));
  { const M = slope(0.043), a = 0.172, b = (a * DECK[3]) / DECK[2]; m.plate(on(M, 0, -0.004, 0.0052), rrect(a + 0.012, b + 0.022, 0.004, 2), 0.005, DARK, { bevel: 0.0012 }); m.bezel(on(M, 0, 0, 0.0066), rrect(a + 0.003, b + 0.003, 0.003, 2), 0.0014, 0.002, RUBBER, { lip: 0.001, bevel: 0.0003 }); panel(scr, on(M, 0, 0, 0.0058), a, b, area(...DECK), 0, 0.002);
    for (let k = 0; k < 7; k++) m.key(on(M, (k - 3) * 0.0235, -0.0325, 0.0053), 0.021, 0.0062, { slot: A, out: 0.0018, r: 0.0012, mark: null }); } // the deck and its keys
  for (let k = 0; k < 3; k++) { const M = slope(0.126, (k - 1) * 0.058); m.turn(M, [[0.0262, 0], [0.0262, 0.0022], [0.0252, 0.0032], [0.0236, 0.0032], [0.0228, 0.001, RUBBER]], METAL, { seg: 28 }); panel(scr, on(M, 0, 0, 0.0014), 0.046, 0.046, area(AIR[0] + k * AIR[2], AIR[1], AIR[2], AIR[2]), 0, 0.0226); m.knob(on(M, 0, 0, 0.0014), 0.0128, 0.013, { side: B, cap: DARK, turn: [-0.7, 0.35, 0][k], seg: 16 }); } // air: how warm, how much, where to
  // the lever: a leather boot in a titanium frame, a thin stalk, the ball
  { const z = -0.165, y = shelf(z)[0], M = flat(z), o = rrect(0.078, 0.094, 0.014, 4); m.contact(M, o, DARK, 0.01, 0.7); m.bezel(on(M, 0, 0, 0.004), o, 0.0052, 0.004, METAL, { lip: 0.003, bevel: 0.001 }); const I = inset(o, 0.005), top = [cx + 0.003, y + 0.04, z - 0.004], ball = [cx + 0.004, y + 0.094, z - 0.008];
    m.loft([[1, 0.0015, 0], [0.93, 0.008, 0], [0.72, 0.0135, 1], [0.6, 0.02, 0], [0.42, 0.026, 1], [0.32, 0.033, 0], [0.13, 0.04, 0]].map(([k, h, fold], j) => I.map(([a, b], i) => { const c = 1 + 0.045 * Math.cos(i * 1.7 + j) * (j > 0 && j < 6) + 0.05 * fold; return [cx + a * k * c + (h / 0.04) * 0.003, y + h - 0.0008 * b, z - b * k * c - (h / 0.04) * 0.004]; })), SKIN, { loop: true, hard: 80 });
    m.sweep([[...top, 1], [mix(top[0], ball[0], 0.5), mix(top[1], ball[1], 0.5), mix(top[2], ball[2], 0.5), 0.9], [...ball, 0.9]], disc(0.0056, 12), METAL, { n: 4, up: [1, 0, 0] }); m.sweep([[...top, 1], [top[0], top[1] + 0.006, top[2], 0.9]], disc(0.0085, 14), DARK, { n: 2, up: [1, 0, 0] });
    const G = mat4(...ball, -Math.PI / 2 + 0.12, 0, 0), r = 0.0225; m.turn(G, [[0.0064, -0.026], [0.0085, -0.025], [0.0092, -0.0205], ...lin(-1.12, 1.25, 11).map((a) => [Math.cos(a) * r, Math.sin(a) * r]), [0.0062, 0.0213], [0.0001, 0.0211]], METAL, { seg: 24, hard: 24 }); m.turn(G, [[0.0066, 0.0212], [0.0062, 0.0219], [0.0054, 0.0215], [0.0001, 0.0215]], DARK, { seg: 16 }); }
  { const M = flat(-0.262, -0.036); m.key(M, 0.022, 0.014, { slot: ACCENT, out: 0.003, r: 0.002 }); for (const x of [0.02, 0.046]) m.toggle(flat(-0.262, x), 0.015, { nut: METAL, up: x > 0.03 ? 1 : -1 }); }
  for (const [z, x] of [[0.012, -0.058], [0.012, 0.058]]) m.bolt(flat(z, x), 0.0034, METAL);
  { m.sweep([[cx + 0.0, 0.5, 0.36, 1], [cx + 0.0, 0.545, 0.25, 0.95], [cx + 0.0, 0.583, 0.13, 0.82], [cx + 0.0, 0.592, 0.095, 0.8]], fillet([[-0.015, -0.014], [0.015, -0.014], [0.015, 0.013], [-0.015, 0.013]], 0.009, 3), SKIN, { n: 8, cap: 0.004 }); m.turn(mat4(cx, 0.594, 0.088, 0.3, Math.PI), [[0.007, 0], [0.007, 0.006], [0.0058, 0.0078], [0.0001, 0.0078]], METAL, { seg: 14 }); } // the hand brake

  // ---- the doors: what sits on the sweep. A pull, two window keys, a round speaker, then the pillars
  const belt = by + 0.04, arm = (z) => 0.878 - 0.166 + 0.0006 - 0.004 * ss(0.4, 1, z);
  for (const s of [-1, 1]) {
    m.sweep([[s * 0.772, 0.774, -0.03, 1], [s * 0.735, 0.776, -0.012, 1], [s * 0.728, 0.777, 0.06, 1], [s * 0.735, 0.776, 0.132, 1], [s * 0.772, 0.774, 0.15, 1]], rrect(0.008, 0.013, 0.0035, 2), METAL, { n: 9 }); // the pull
    for (const k of [0, 1]) m.key(mat4(s * 0.722, arm(0.2), 0.2 + k * 0.034, -Math.PI / 2, 0, 0), 0.02, 0.028, { slot: DARK, out: 0.003 });
    { const G = mat4(s * 0.7665, 0.45, 0.02, 0, -s * Math.PI / 2); m.turn(G, [[0.078, 0], [0.078, 0.004], [0.075, 0.006], [0.071, 0.004], [0.0001, 0.007, B]], DARK, { seg: 24 }); }
    pillar(m, [[s * (D.wb + 0.012), by - 0.02, bz + 0.02, 1.25], [s * mix(D.wb, D.wt, 0.45), mix(by, hy, 0.5) + 0.004, mix(bz, hz, 0.47), 1], [s * (D.wt + 0.02), hy + 0.012, hz + 0.02, 1.15], [s * (D.wt + 0.04), hy + 0.036, hz + 0.3, 1.5]], 0.024, 0.044, SOFT, { r: 0.007, n: 12 });
    m.sweep([[s * (D.wt + 0.036), hy + 0.034, hz + 0.2, 1], [s * (D.wt + 0.05), hy + 0.034, hz + 0.6, 1], [s * (D.wt + 0.05), hy + 0.01, hz + 1.3, 1]], rrect(0.046, 0.04, 0.012, 3), LINING, { n: 6 });
    doorMirror(m, mir, s, [0.95, 0.948, -0.6], 0.158, 0.09, [0.79, belt - 0.004, -0.56], { ry: 0.3, arm: S.BODY, chord: 0.024, thick: 0.012, r: 0.03, deep: 0.085 });
  }

  // ---- overhead, plain: a dark cloth roof, two visors, the mirror
  const roofAt = (x, z) => hy + 0.022 * (1 - (x / (D.wt + 0.05)) ** 2) + 0.045 * ss(0, 0.3, z - hz) - 0.03 * ss(0.5, 1.3, z - hz);
  m.loft([-0.03, -0.012, 0.02, 0.07, 0.14, 0.24, 0.45, 0.8, 1.3].map((dz, j) => lin(-1, 1, 13).map((u) => [u * (D.wt + 0.05), roofAt(u * (D.wt + 0.05), hz + dz) + (j === 0 ? 0.014 : 0), hz + dz])), LINING);
  for (const x of [-0.33, 0.35]) m.plate(mat4(x, roofAt(x, hz + 0.085) - 0.0035, hz + 0.085, Math.PI / 2 - 0.2), rrect(0.33, 0.12, 0.022, 4), 0.007, SKIN, { bevel: 0.0025 });
  roomMirror(m, mir, mat4(0.06, hy - 0.036, hz - 0.15, 0.08, 0.42), 0.172, 0.046, [0.046, hy + 0.004, hz - 0.2], { r: 0.021, frame: DARK, arm: DARK });

  // ---- seats with red middles, red carpet, legs, pedals
  const seat = [[0.43, 0.02, 0.2, 0.035, 0.05], [0.45, 0.1, 0.225, 0.058, 0.07], [0.425, 0.3, 0.24, 0.072, 0.08], [0.435, 0.46, 0.24, 0.085, 0.07], [0.58, 0.575, 0.235, 0.1, 0.05], [0.78, 0.65, 0.23, 0.085, 0.045], [0.92, 0.7, 0.18, 0.04, 0.045], [1.0, 0.73, 0.13, 0.022, 0.05], [1.09, 0.75, 0.115, 0.014, 0.04]];
  chair(m, -X, seat, { n: 17, shell: SOFT }); chair(m, X, seat, { to: 0.32, n: 7, sew: false, shell: SOFT });
  m.surf((x, z) => [x, 0.2, z], lin(-0.8, 0.8, 7), lin(-0.5, 1.2, 6), CARPET); m.plate(mat4(X, 0.206, 0.02, -Math.PI / 2), rrect(0.36, 0.5, 0.03, 3), 0.006, CARPET, { bevel: 0.002 });
  legs(m, X, -0.005, { apart: 0.15 }); pedals(m, X, 0.33, -0.4);
  m.surf((x, t) => [x * D.wb, by - 0.035 + 0.03 * t, bz - 0.06 + 0.04 * t], lin(-1, 1, 9), [0, 1], RUBBER); // where the wipers sleep

  // ---- the wheel: a true circle, thin, stitched in red, three drilled spokes set deep, one plain button. Local: z faces the driver, y is up the wheel
  const R = D.rim, r = 0.0116, sec = Array.from({ length: 10 }, (_, i) => { const a = (i / 10) * Math.PI * 2; return [Math.cos(a) * r, Math.sin(a) * r * 1.1]; }), circle = (a) => [Math.cos(a) * R, Math.sin(a) * R, 1 + 0.1 * Math.max(0, Math.cos(2 * (a > Math.PI ? 2 * Math.PI - a : a) - 0.7)) ** 4];
  rim(w, circle, sec, B, { n: 68, hard: 180 });
  w.seam(w.trace((a, k) => { const q = Math.PI * 0.86 + k * 0.3, c = circle(a)[2]; return [Math.cos(a) * (R + Math.cos(q) * r * c), Math.sin(a) * (R + Math.cos(q) * r * c), Math.sin(q) * r * 1.1 * c]; }, [[0, 0], [Math.PI * 2, 0]], 76), B, { two: false, w: 0.0075, lift: 0.0007 });
  const reach = R - 0.004, deep = 0.036, dish = Math.atan2(deep, reach - 0.03);
  for (const a of [0.06, Math.PI - 0.06, -Math.PI / 2]) { const Len = Math.hypot(reach - 0.03, deep), M = mat4(0, 0, 0, 0, 0, a).multiply(mat4(0.03, 0, -deep + 0.0005, 0, -dish)), o = fillet([[-0.004, -0.0165], [Len * 0.45, -0.0125], [Len, -0.0155], [Len, 0.0155], [Len * 0.45, 0.0125], [-0.004, 0.0165]], 0.02, 3), hole = [[0.36, 0.0052], [0.54, 0.0046], [0.7, 0.004]].map(([k, q]) => disc(q, 14).map(([x, y]) => [x + Len * k, y])); w.plate(M, o, 0.0034, DARK, { bevel: 0.0009, holes: hole }); for (const h of hole) w.loft([h.map(([x, y]) => [x, y, 0.0003]), inset(h, -0.0011).map(([x, y]) => [x, y, 0.0002])], METAL, { loop: true, M }); }
  w.turn(mat4(0, 0, -deep), [[0.03, -0.055, SOFT], [0.034, -0.02, SOFT], [0.041, -0.006, DARK], [0.0425, 0.0005, DARK], [0.0425, 0.004, DARK], [0.0415, 0.005, DARK], [0.0335, 0.005, DARK], [0.0325, 0.004, RUBBER], [0.032, 0.0045, METAL], [0.0315, 0.0092, METAL], [0.0302, 0.0104, METAL], [0.0286, 0.0104, METAL], [0.0278, 0.0092, SOFT], [0.0264, 0.0098, SOFT], [0.014, 0.0126, SOFT], [0.0001, 0.0132, SOFT]], DARK, { seg: 30, hard: 34 });
  for (let k = 0; k < 6; k++) { const a = (k / 6) * Math.PI * 2 + 0.52; w.turn(mat4(Math.cos(a) * 0.0374, Math.sin(a) * 0.0374, -deep + 0.005), [[0.0026, 0], [0.0021, 0.0013], [0.0012, 0.0013], [0.0001, 0.0002, RUBBER]], METAL, { seg: 8 }); }
  { const M = mat4(0.001, -0.001, -deep + 0.0131, 0, 0, 0.72); w.plate(M, fillet([[-0.0135, 0], [0.006, -0.0014], [0.0095, 0], [0.006, 0.0014]], 0.0004, 1), 0.0007, STITCH, { bevel: 0.0002 }); } // our own mark: a falling star, one stroke
  const wrists = hands(w, R, { r: 0.0126, grip: 0.24 }), elbows = [1, -1].map((s) => new THREE.Vector3(X + s * 0.3, 0.53, 0.3));

  m.bake(); w.bake({ cell: 0.008, reach: 6, strength: 0.9 });
  return { shell: m.build(), wheel: w.build(), screens: panelGeo(scr), mirrors: panelGeo(mir), wrists, elbows, ...glazing(D, belt), dash: [X, 0.84, -0.34], arm: 0.045 };
}

// ---------------------------------------------------------------- the dials: white numerals lit from behind, orange needles, and nothing you could not explain to your father
const INK = '#f4ecdc', SOFTINK = '#a89f90', FAINT = 'rgba(244,236,220,.16)', ORANGE = '#ff7a1c', BLACK = '#0a0908', RED = '#ff3a2c';
/** a round dial. n = how many numbers, of = what they say, red = where the red begins, name = what it is */
function dial(ui, x, y, r, v, { n, small = 2, of, red = 2, size = 0.2, a0 = Math.PI * 0.75, sp = Math.PI * 1.5, ring = null, w = 1 }) {
  const { g, T, clamp } = ui; g.fillStyle = BLACK; g.fillRect(x - r - 4, y - r - 4, r * 2 + 8, r * 2 + 8);
  const G = g.createRadialGradient(x, y, r * 0.2, x, y, r); G.addColorStop(0, 'rgba(255,214,160,.02)'); G.addColorStop(0.75, 'rgba(255,214,160,.075)'); G.addColorStop(1, 'rgba(255,214,160,0)'); g.fillStyle = G; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
  if (red < 1) ui.arc(x, y, r * 0.93, a0 + sp * red, a0 + sp, r * 0.075, RED); if (ring) ui.arc(x, y, r * 0.955, 0, 7, r * 0.09, ring);
  for (let i = 0; i <= n * small; i++) { const a = a0 + (sp * i) / (n * small), big = i % small === 0, c = Math.cos(a), s = Math.sin(a), hotter = i / (n * small) >= red - 0.001; ui.line(x + c * r * (big ? 0.79 : 0.86), y + s * r * (big ? 0.79 : 0.86), x + c * r * 0.96, y + s * r * 0.96, (big ? 0.036 : 0.018) * r * w, hotter ? RED : big ? INK : SOFTINK); if (big && of(i / small) !== '') T(of(i / small), x + c * r * 0.6, y + s * r * 0.61, r * size, hotter ? '#ff7b6e' : INK, 'center', 600); }
  return (k = 1) => { const a = a0 + sp * clamp(v, -0.01, 1.03), c = Math.cos(a), s = Math.sin(a); g.fillStyle = ORANGE; g.beginPath(); const p = (q, t) => g.lineTo(x + c * q - s * t, y + s * q + c * t); p(-r * 0.2, -r * 0.04 * k); p(r * 0.9, -r * 0.014 * k); p(r * 0.9, r * 0.014 * k); p(-r * 0.2, r * 0.04 * k); g.fill(); g.fillStyle = '#1c1a18'; g.beginPath(); g.arc(x, y, r * 0.13, 0, 7); g.fill(); ui.arc(x, y, r * 0.13, 0, 7, r * 0.012, 'rgba(255,255,255,.2)'); };
}
function face(ui, d) {
  const { g, T, box, arc, clamp, hot } = ui, now = hot(d), mph = d.unit === 'mph', c = DIAL / 2; g.fillStyle = BLACK; g.fillRect(0, 0, 1024, 256);
  { const go = dial(ui, c, c, c, d.speed / (mph ? 275 : 440), { n: 11, of: (i) => String(i * (mph ? 25 : 40)), size: 0.165 }); T(d.unit, c, c + c * 0.42, 19, SOFTINK, 'center', 600); go(); }
  { const x = DIAL + c, go = dial(ui, x, c, c, d.rpm * 0.9, { n: 9, of: String, red: 0.835, size: 0.25, ring: now }); T('x1000', x, c + c * 0.42, 18, SOFTINK, 'center', 600); go(); }
  { // the window: how fast, which gear, how warm the tyres are, and a lamp across the top that says change up
    const [x, y, wd, h] = WIN; box(x, y, wd, h, '#0c0b0a'); box(x + 8, y + 7, wd - 16, 13, now || 'rgba(244,236,220,.09)'); T(String(d.speed), x + wd - 9, y + 66, 101, INK, 'right', 700);
    box(x + 8, y + 109, wd - 16, 1.5, FAINT); T(d.unit, x + 10, y + 126, 24, SOFTINK, 'left', 600); T(String(d.gear), x + wd - 10, y + 138, 60, now || ORANGE, 'right', 700);
    const t = clamp(d.tyre, 0, 1), col = d.tyre > 0.85 ? RED : d.tyre < 0.3 ? '#7db4ff' : '#d9cfbd'; T('TYRE', x + 10, y + 148, 18, SOFTINK, 'left', 600); box(x + 50, y + 144, 72, 8, FAINT); box(x + 50, y + 144, 72 * t, 8, col); }
  // boost, and what is left in the bottle
  { const x = 640 + POD / 2, y = POD / 2, go = dial(ui, x, y, POD / 2, d.load, { n: 4, of: (i) => ['0', '', '1', '', '2'][i], red: 0.88, size: 0.34, w: 1.6 }); T('BOOST', x, y + 44, 23, INK, 'center', 700); go(1.7); }
  { const x = 640 + POD * 1.5, y = POD / 2, go = dial(ui, x, y, POD / 2, d.nos, { n: 4, of: (i) => ['E', '', '\u00bd', '', 'F'][i], size: 0.34, w: 1.6, ring: d.nosOn ? '#6fd0ff' : null }); T('NITRO', x, y + 44, 23, d.nosOn ? '#6fd0ff' : INK, 'center', 700); go(1.7); }
  // the scales round the air dials
  for (let k = 0; k < 3; k++) { const q = AIR[2], x = AIR[0] + k * q + q / 2, y = AIR[1] + q / 2; for (let i = 0; i < 9; i++) { const a = Math.PI * 0.75 + (Math.PI * 1.5 * i) / 8, t = i / 8, r = q * 0.4; if (k === 0) arc(x, y, r, a - 0.2, a + 0.2, 5, t < 0.45 ? '#5f9be8' : t < 0.6 ? '#d9cfbd' : RED); else if (k === 1) arc(x, y, r, a - 0.12, a + 0.12, 1.5 + t * 6, INK); else if (i % 2 === 0) { g.fillStyle = INK; g.beginPath(); g.arc(x + Math.cos(a) * r, y + Math.sin(a) * r, 3.4, 0, 7); g.fill(); } } }
  { // the deck: the song in amber, and the lights that move with it
    const [x, y, wd, h] = DECK; box(x, y, wd, h, '#0b0705'); const name = d.track || 'Radio'; let size = 45; g.font = `700 ${size}px ${ui.F}`; const need = g.measureText(name).width; if (need > wd - 24) size = Math.max(28, (size * (wd - 24)) / need); g.save(); g.beginPath(); g.rect(x + 8, y, wd - 16, h); g.clip(); T(name, x + 12, y + 25, size, '#ffa040', 'left', 700); T(SAY[d.radio] || SAY.off, x + 12, y + 60, 29, '#c47a35', 'left', 600); g.restore();
    const Lv = d.levels, n = 30; for (let i = 0; i < n; i++) { const q = Lv ? Lv[Math.floor((i / n) * Lv.length)] : 0, on = Math.max(1, Math.round(q * 5)); for (let j = 0; j < 5; j++) box(x + 12 + i * 12.1, y + h - 8 - j * 7.4, 9, 5, j < on ? (j > 3 ? RED : ORANGE) : 'rgba(255,130,40,.12)'); } }
}

export default {
  look: () => ({
    dash: '#ffdcae', mood: ['#ffb088', 0.55, 0.47, -0.2], thread: '#d5202a',
    slots: { [S.GLOVE]: ['#2d2a28', 0.24, 0.62, FEEL.LEATHER], [STITCH]: ['#c81e28', 0.1, 0.7, 0], [S.SLEEVE]: ['#24252b', 0.12, 0.95, FEEL.SUEDE], [SOFT]: ['#202023', 0.24, 0.72, FEEL.LEATHER], [SKIN]: ['#2c2c2f', 0.34, 0.6, FEEL.LEATHER], [SUEDE]: ['#19191b', 0.06, 1, FEEL.SUEDE], [A]: ['#1a1a1c', 0.5, 0.46, FEEL.PLAIN], [B]: ['#1b1b1d', 0.34, 0.5, FEEL.LEATHER],
      [DARK]: ['#232326', 0.6, 0.38, FEEL.PLAIN], [METAL]: ['#a29b90', 0.95, 0.3, FEEL.PLAIN], [ACCENT]: ['#8f141b', 0.12, 0.9, FEEL.SUEDE], [SEAT]: ['#93141b', 0.12, 0.9, FEEL.SUEDE], [CARPET]: ['#8c1218', 0.05, 1, FEEL.CARPET], [LINING]: ['#242427', 0.05, 1, FEEL.SUEDE], [GLOSS]: ['#0a0a0c', 0.5, 0.14, 0] },
  }), build, face,
};
