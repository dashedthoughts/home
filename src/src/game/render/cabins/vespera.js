// VESPERA 12, an Italian twelve of the eighties. One long low wedge of black leather from door to door, sewn along its edges: a big padded lid before the passenger, a shorter pad over three
// vents, and a box with leaning cheeks over orange dials. Under it a narrow ladder with three bays leans down to a level console full of square tiles: an open gate of polished steel at its left,
// a thin cranked lever with a black ball, three round knobs in yellow, blue and red. Smooth tan seats with fat round rolls, tan doors with one black arm that dives out of the dash, dark blue carpet.
import { THREE, Parts, S, FEEL, skin, area, mat4, on, lin, ss, mix, clamp, fillet, rrect, inset, disc, panel, panels, panelGeo, screen, glazing, pane } from './kit.js';
import { roomMirror, doorMirror, pillar, legs } from './fittings.js';
import { cluster, column, wheel, radio, gauges, counters, face } from './vespera-wheel.js';

const { SOFT, GLOSS, METAL, STITCH, KNOB, LINING, RUBBER, HOT, SKIN, SEAT, CARPET, ACCENT, DARK } = S;
const TOPS = S.SUEDE, CHROME = S.A, CAP = S.CARBON, YELLOW = S.LED, BLUE = S.B, GREEN = S.KNOB, RED = S.HOT, BROWN = S.LINING; // black leather over the dash, polished steel, the caps of the switches, the rings round the knobs
const X = 0.36, P2 = Math.PI / 2;

function build(D) {
  const m = new Parts(D.eye), w = new Parts([0, 0.34, 0.5]), scr = panels(), mir = panels(), [by, bz] = D.base, [hy, hz] = D.head;

  // ---- the dash: one long low wedge from door to door, flat faces and crisp sewn edges. It is made of blocks that stand side by side with a dark joint between them: the pod at the far door,
  // the big padded lid before the passenger, a shorter pad in the middle over a band of vents, the box with the dials, and the pod at your own door. Its height comes from the glass, so the road stays clear
  const TY = by + 0.08, low0 = Math.atan2(D.eye[1] - by, D.eye[2] - bz) - 0.0524, HT = Math.min(0.846, D.eye[1] - (D.eye[2] + 0.402) * Math.tan(low0 + 0.014));
  const back = [[by - 0.006, bz - 0.006, 0], [TY - 0.012, -0.66, 0.03]], seg = 3;
  const pad = [...back, [TY, -0.552, 0.006], [0.716, -0.422, 0.008], [0.64, -0.402, 0.016], [0.622, -0.424, 0.012], [0.63, -0.64, 0]]; // the passenger's
  const mid = [...back, [TY, -0.552, 0.006], [0.724, -0.4365, 0.005], [0.714, -0.4345, 0.004], [0.709, -0.478, 0.003], [0.6535, -0.474, 0.003], [0.649, -0.426, 0.003], [0.636, -0.426, 0.006], [0.63, -0.64, 0]]; // the middle: a ledge over the band, a lip under it
  const pod = (k, deep) => [...back, [TY - 0.002, -0.56, 0.006], [0.7, -0.425 + 0.045 * k, 0.005], [0.692, -0.419 + 0.045 * k, 0.003], [mix(0.63, 0.592, deep), -0.44 + 0.05 * k, 0.008], [mix(0.622, 0.582, deep), -0.47 + 0.04 * k, 0.008], [0.62, -0.64, 0]]; // the ends: the upper face looks up at you, the lower one falls away under a sharp edge
  const block = (x0, x1, of, xs = [x0 + 0.004, x1 - 0.004]) => { const row = (x, k) => fillet(of(x), 0.006, seg, false).map(([y, z]) => [x, mix(0.7, y, k), mix(-0.6, z, k)]), q = [x0 + 0.0015, ...xs, x1 - 0.0015], R0 = q.map((x, j) => row(x, j === 0 || j === q.length - 1 ? 0.972 : 1)); m.loft(R0, TOPS); return { f: skin(R0, q), r: R0[1], at: (y, after = 7) => { const r = R0[1]; for (let i = after; i < r.length - 1; i++) if (r[i][1] >= y && r[i + 1][1] <= y) return i + (r[i][1] - y) / (r[i][1] - r[i + 1][1]); return r.length - 2; } }; };
  /** a place on a block: z stands out of the skin, x runs along the dash */
  const stand = (f, a, s) => { const v = (p, q) => new THREE.Vector3(...p).sub(new THREE.Vector3(...q)), ax = v(f(a + 0.003, s), f(a - 0.003, s)).normalize(), up = v(f(a, s - 0.02), f(a, s + 0.02)), az = ax.clone().cross(up).normalize(), ay = az.clone().cross(ax); return new THREE.Matrix4().makeBasis(ax, ay, az).setPosition(...f(a, s)); };
  /** the cheap ones: a flat mark, and a small bar with its edges broken */
  const mark = (M, w, h, slot) => m.face(M, [[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]], slot), slab = (M, w, h, t, slot, e = 0.0007) => { const o = [[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]], i = inset(o, e); m.loft([o.map(([x, y]) => [x, y, 0]), o.map(([x, y]) => [x, y, t - e]), i.map(([x, y]) => [x, y, t])], slot, { loop: true, M }); m.face(M, i, slot, { z: t }); };
  const XL = -0.605, XA = -0.168, XB = 0.112, XR = 0.58, endK = (x) => ss(0.585, 0.77, Math.abs(x));
  for (const e of [XL, XA]) m.loft([e - 0.008, e + 0.005].map((x) => fillet(pad, 0.006, 2, false).map(([y, z]) => [x, mix(0.7, y, 0.955), mix(-0.62, z, 0.96)])), RUBBER); // the dark in the joints
  const bFar = block(-0.8, XL, (x) => pod(endK(x), 0), [-0.795, -0.76, -0.7, -0.65, XL - 0.004]), bPad = block(XL, XA, () => pad), bMid = block(XA, 0.163, () => mid), bOwn = block(0.556, 0.8, (x) => pod(endK(x), 1), [0.56, 0.59, 0.62, 0.66, 0.7, 0.76, 0.795]);
  for (const [b, a, z] of [[bPad, XL, XA], [bMid, XA, XB]]) for (const y of [TY - 0.012, 0.7305]) m.seam(m.trace(b.f, [[a + 0.007, b.at(y)], [z - 0.007, b.at(y)]], 14), TOPS, { two: false, w: 0.007 }); // sewn along the top edge and along the fold
  for (const [b, a, z] of [[bFar, -0.79, XL], [bOwn, XR, 0.79]]) m.seam(m.trace(b.f, [[a + 0.006, b.at(0.708)], [z - 0.006, b.at(0.708)]], 14), TOPS, { two: false, w: 0.007 });
  // where the air for the glass comes out: a row of narrow mouths along its foot
  { const y0 = by - 0.006, sl = Math.atan2(TY - 0.012 - y0, -0.66 - bz), zz = Math.max(bz + 0.12, -0.9); for (let k = 0; k < 9; k++) { const M = mat4(-0.62 + k * 0.155, y0 + (zz - bz) * Math.tan(sl) + 0.0024, zz, -P2 + sl); m.plate(M, rrect(0.094, 0.02, 0.004, 1), 0.004, DARK, { bevel: 0.001 }); m.plate(on(M, 0, 0, 0.0006), rrect(0.084, 0.0095, 0, 1), 0.001, RUBBER, { bevel: 0.0002 }); } }
  // three mouths side by side under the middle pad, flat slats with two uprights behind, a small tab under each
  for (let k = 0; k < 3; k++) { const x = (XA + XB) / 2 + (k - 1) * 0.0885, M = mat4(x, 0.6815, -0.4415); m.vent(M, 0.086, 0.053, { n: 5, d: 0.022, lean: 0.5, frame: DARK, slat: CAP, r: 0.003, t: 0.0024, tab: false }); for (const a of [-1, 1]) slab(on(M, a * 0.0135, 0, -0.009), 0.0022, 0.046, 0.006, CAP, 0.0004); slab(mat4(x, 0.6425, -0.4262), 0.017, 0.0055, 0.0024, DARK); }
  // the round mouths in the pods: a ring, a ball that turns in it, one flap across. Under yours a deep round hollow, under the other a small round one
  const eyeball = (M, r, turn) => { m.turn(M, [[r * 1.2, -0.004], [r * 1.18, 0.005], [r * 1.12, 0.0078], [r * 1.03, 0.0074], [r * 0.97, 0.004], [r * 0.95, 0.0006, RUBBER], [0.0001, 0.0006, RUBBER]], DARK, { seg: 24 }); const Q = on(M, 0, 0, 0, 0, 0, turn), half = lin(0, Math.PI, 11).map((a) => [Math.cos(a) * r * 0.94, Math.sin(a) * r * 0.94]); m.plate(on(Q, 0, 0.0016, 0.0032), half, 0.0024, DARK, { bevel: 0.0008 }); m.plate(on(Q, 0, -0.0016, 0.0064), half.map(([a, b]) => [-a, -b]), 0.0056, CAP, { bevel: 0.0016 }); slab(on(Q, 0, r * 0.2, 0.0024), 0.0085, 0.013, 0.0055, CAP, 0.0014); };
  eyeball(stand(bOwn.f, 0.693, bOwn.at(0.7465)), 0.0325, -0.25); eyeball(stand(bFar.f, -0.7, bFar.at(0.7465)), 0.0325, 0.25);
  { const M = stand(bOwn.f, 0.712, bOwn.at(0.643)), r = 0.0275; m.plate(on(M, 0, 0, 0.0105), rrect(0.104, 0.088, 0.018, 4), 0.012, TOPS, { bevel: 0.004, holes: [disc(r * 1.12, 24)] }); m.turn(M, [[r * 1.13, 0.0095], [r * 1.08, 0.0128], [r * 0.99, 0.0118], [r * 0.8, 0.0042], [r * 0.72, 0.005], [r * 0.6, 0.0008, RUBBER], [0.0001, 0.0006, RUBBER]], DARK, { seg: 24, hard: 50 });
    const K = stand(bOwn.f, 0.613, bOwn.at(0.655)); m.turn(K, [[0.0185, 0], [0.0185, 0.002], [0.0165, 0.0034], [0.0128, 0.0034], [0.0125, 0.014], [0.0112, 0.0165], [0.0001, 0.0165]], DARK, { seg: 22 }); mark(on(K, 0, 0.0075, 0.0167), 0.0014, 0.0065, STITCH);
    m.turn(stand(bFar.f, -0.7, bFar.at(0.6665)), [[0.0165, 0], [0.0165, 0.0026], [0.0145, 0.004], [0.0128, 0.0022, RUBBER], [0.0001, 0.0022, RUBBER]], DARK, { seg: 22 }); }

  // ---- the box: the flat top of the dash runs on over the dials to a sewn lip. Its cheeks lean, wider at the foot than at the top, the one towards the middle a broad plane of its own; a flat black face lies deep in it
  { const zf = -0.402, zp = -0.476, PW = 0.318, PH = PW * 222 / 640, yp = Math.min(0.7575, HT - 0.0885), M = mat4(X, yp, zp, -0.06), yTop = HT, yIn = HT - 0.0125, yB = 0.668, yBi = 0.692, z0 = -0.7, topAt = (z) => mix(by, yTop, clamp((z - bz) / (zf - bz), 0, 1));
    const outer = [[XB + 0.003, yB, 0.004], [XR - 0.0015, yB, 0.004], [XR - 0.022, yTop, 0.012], [0.166, yTop, 0.012]], inner = [[0.168, yBi, 0.004], [0.5525, yBi, 0.004], [0.54, yIn, 0.008], [0.184, yIn, 0.008]], O = fillet(outer, 0.004, 3), I = fillet(inner, 0.004, 3), n = 0.005;
    const put = (o, z) => o.map(([x, y]) => [x, y, z]), rear = (z, k) => O.map(([x, y]) => [mix(x, x < X ? XB + 0.003 : XR - 0.002, k), y > 0.75 ? y - (yTop - topAt(z)) : y, z]);
    m.loft([rear(z0, 1), rear(-0.55, 0.45), put(O, zf - n), put(inset(O, n * 0.3), zf - n * 0.3), put(inset(O, n), zf), put(inset(I, -n * 0.8), zf), put(inset(I, -n * 0.22), zf - n * 0.26), put(I, zf - n), put(inset(I, 0.002), zp - 0.0135)], TOPS, { loop: true, hard: 50 });
    { const lip = (x, k) => [x, mix(yIn, yTop, 0.5 * k), zf + 0.0003]; m.seam(m.trace(lip, [[0.19, 1], [0.536, 1]], 20), TOPS, { two: false, w: 0.007 }); m.seam(m.trace((a, k) => [mix(0.147, 0.1755, a) + k * 0.001, mix(yBi, yIn, a), zf + 0.0003], [[0, 0], [1, 0]], 10), TOPS, { two: false, w: 0.007 }); }
    m.face(mat4(0, 0, zp - 0.013), I, RUBBER); cluster(m, scr, mat4(X + 0.0005, (yBi + yIn) / 2 - 0.001, zp, -0.06), Math.min(0.128, yIn - yBi - 0.01), false); // the dials, each in its own square plate (vespera-wheel.js)
    m.loft([[0.17, 0.55].map((x) => [x, yB + 0.001, zf - 0.004]), [0.17, 0.55].map((x) => [x, yB - 0.006, -0.62])], RUBBER); }
  column(m, D);

  // ---- the middle: under the vents a narrow ladder leans back to the console, two raised rails and two rungs with three bays between them. Then a level box between the seats, its black plate full of square tiles
  const cx = -0.022, KZ = -0.258, KY = 0.462, SL = 1, SW = 0.083, T0 = (z) => (z < KZ ? Math.min(0.66, KY + (KZ - z) * SL) : KY - 0.035 * Math.min(z - KZ, 0.4)), LEAN = -Math.atan2(1, SL);
  { const H0 = 0.648 - KY, zs = lin(KZ - H0, KZ, 4), side = (z) => { const t = T0(z); return [[-SW - 0.03, 0.2], [-SW - 0.004, t - 0.03], [-SW, t - 0.002], [-SW + 0.003, t], [-SW + 0.014, t], [-SW + 0.0155, t - 0.003], [-SW + 0.0155, t - 0.026], [SW - 0.0155, t - 0.026], [SW - 0.0155, t - 0.003], [SW - 0.014, t], [SW - 0.003, t], [SW, t - 0.002], [SW + 0.004, t - 0.03], [SW + 0.03, 0.2]].map(([x, y]) => [cx + x, y, z]); };
    const R0 = zs.map(side); m.loft(R0, (i) => (i === 6 ? DARK : i === 5 || i === 7 ? RUBBER : TOPS), { hard: 34 }); }
  { const mid0 = (KY + 0.63) / 2, F = mat4(cx, mid0 - 0.0145 * Math.SQRT1_2, KZ - (mid0 - KY) - 0.0145 * Math.SQRT1_2, LEAN), W = SW * 2 - 0.031; // F lies on the floor of the bays, its y runs up the slope
    for (const y of [0.0505, -0.0125]) m.sweep([[-W / 2 - 0.001, y, 0.0135, 1], [W / 2 + 0.001, y, 0.0135, 1]].map(([a, b, c, k]) => { const v = new THREE.Vector3(a, b, c).applyMatrix4(F); return [v.x, v.y, v.z, k]; }), rrect(0.008, 0.0075, 0.0022, 2), CAP, { n: 2, up: [0, 1, 1], cap: 0 });
    radio(m, scr, on(F, 0, 0.0835, 0.0045)); gauges(m, scr, on(F, 0, 0.019, 0.0045)); counters(m, scr, on(F, 0, -0.0615, 0.0045)); }

  // ---- the console: black leather outside, a tray of black plastic let into its back, and a plain padded lid for the arm behind it
  const HW = 0.096, tun = (z) => { const t = T0(z); return fillet([[-HW - 0.024, 0.2], [-HW - 0.005, t - 0.05, 0.02], [-HW, t + 0.007, 0.007], [-HW + 0.0165, t + 0.007, 0.003], [-HW + 0.018, t - 0.006, 0.002], [HW - 0.0145, t - 0.006, 0.002], [HW - 0.013, t + 0.007, 0.003], [HW, t + 0.007, 0.007], [HW + 0.005, t - 0.05, 0.02], [HW + 0.024, 0.2]], 0.005, 2, false).map(([x, y]) => [cx + x, y, z]); };
  { const tz = [KZ - 0.012, -0.12, 0.085, 0.4, 0.9], tr = tz.map(tun); m.loft(tr, TOPS); m.loft([tun(KZ - 0.012), tun(KZ - 0.012).map(([x, y, z]) => [x, Math.min(y, 0.3), z])], TOPS); }
  // a black strip with fine ridges across it, where the ladder meets the box
  { const M = mat4(cx, T0(KZ) + 0.0065, KZ + 0.012, -P2 + 0.5); m.plate(M, rrect(SW * 2 - 0.01, 0.036, 0.002, 1), 0.012, RUBBER, { bevel: 0.0008 }); for (let k = 0; k < 9; k++) slab(on(M, 0, -0.0156 + k * 0.0039, 0), SW * 2 - 0.014, 0.0022, 0.002, DARK, 0.0005); }
  { const tilt = 0.035, zc = -0.075, G = mat4(cx + 0.001, T0(zc) - 0.0045, zc, -P2 + tilt), L0 = 0.302, W = HW * 2 - 0.033; // G: x across, y forward, z up. The whole tray is one black plate; every tile on it is its own square with a joint round it
    m.plate(on(G, 0, 0, 0.0015), rrect(W, L0, 0.002, 1), 0.003, RUBBER, { bevel: 0.0005, holes: [rrect(0.062, 0.074, 0.003, 2).map(([x, y]) => [x - 0.0395, y + 0.0885])] });
    const tile = (x, y, w, h) => { const M = on(G, x, y, 0.0046); slab(on(M, 0, 0, -0.0034), w - 0.0016, h - 0.0016, 0.0034, DARK, 0.0008); return M; };
    // the gate, at the left of the tray whichever side you sit: a bare polished plate, three slots along the car, one lane across them, two screws
    { const a = 0.0047, H = 0.0285, s = 0.0185, y1 = 0.0047, hole = fillet([[-s - a, -H], [-s + a, -H], [-s + a, -y1], [-a, -y1], [-a, -H], [a, -H], [a, -y1], [s - a, -y1], [s - a, -H], [s + a, -H], [s + a, H], [s - a, H], [s - a, y1], [a, y1], [a, H], [-a, H], [-a, y1], [-s + a, y1], [-s + a, H], [-s - a, H]], 0.0042, 2), Q = on(G, -0.0395, 0.0885, 0.0062);
      m.plate(Q, rrect(0.07, 0.088, 0.004, 3), 0.0046, CHROME, { bevel: 0.001, holes: [hole] }); m.plate(on(Q, 0, 0, -0.012), rrect(0.066, 0.08, 0.003, 1), 0.001, RUBBER, { bevel: 0.0003 }); for (const [x, y] of [[-0.0295, 0.0], [0.0295, 0.0]]) m.bolt(on(Q, x, y + 0.0385 * (x < 0 ? 1 : -1), 0), 0.0034, METAL);
      // the lever: a thin chromed rod with a slight crank in it, and a black ball that shines
      const foot = new THREE.Vector3(0, 0, -0.01).applyMatrix4(Q), at = (x, y, z) => [foot.x + x, foot.y + y, foot.z + z]; m.sweep([[...at(0, 0, 0), 1.05], [...at(0.001, 0.042, 0.003), 1], [...at(0.006, 0.085, 0.017), 1], [...at(0.013, 0.149, 0.034), 0.95]], disc(0.0045, 10), CHROME, { n: 9, up: [1, 0, 0], cap: 0 });
      const V = mat4(...at(0.0135, 0.15, 0.0345), -P2 + 0.34, 0.08); m.turn(V, [[0.0062, -0.004], [0.0066, 0.003], [0.0098, 0.0045, GLOSS], ...lin(-1.12, 1.25, 8).map((q) => [Math.cos(q) * 0.0232, 0.0245 + Math.sin(q) * 0.0232, GLOSS]), [0.0001, 0.0478, GLOSS]], CHROME, { seg: 20, hard: 44 });
      for (const [x, y] of [[-0.006, 0.0055], [0, 0.0055], [0.006, 0.0055], [-0.006, -0.0055], [0, -0.0055], [0.006, -0.0055]]) mark(on(V, x, y, 0.0474 - (x * x + y * y) * 21), 0.0012, 0.0045, STITCH); mark(on(V, 0, 0, 0.0479), 0.0132, 0.0011, STITCH); }
    // beside it a small lamp and three little knobs, one behind the other
    { const M = tile(0.038, 0.0885, 0.081, 0.124); m.plate(on(M, 0.0, 0.043, 0.0024), rrect(0.017, 0.0145, 0.0014, 1), 0.0026, CAP, { bevel: 0.0007 }); m.plate(on(M, 0, 0.043, 0.0028), rrect(0.0055, 0.0065, 0.001, 1), 0.0006, HOT, { bevel: 0.0002 }); for (let k = 0; k < 3; k++) { const Q = on(M, -0.004 + k * 0.0, 0.008 - k * 0.0225, 0); slab(Q, 0.0185, 0.0195, 0.0009, CAP, 0.0004); m.turn(Q, [[0.0068, 0], [0.0062, 0.012], [0.0052, 0.0135], [0.0001, 0.0135]], DARK, { seg: 12 }); mark(on(Q, 0.001, 0.0024, 0.0138, 0, 0, -0.4), 0.0009, 0.0036, STITCH); } }
    // three round knobs in coloured rings: yellow, blue with red, red. Left of them the triangle, the green one, and the little cross that moves the mirrors. Right, beside your thigh, four flat rockers
    const ys = [-0.0005, -0.0495, -0.0985], arc = (a0, a1, r0, r1, k = 11) => [...lin(a0, a1, k).map((a) => [Math.cos(a) * r1, Math.sin(a) * r1]), ...lin(a1, a0, k).map((a) => [Math.cos(a) * r0, Math.sin(a) * r0])];
    ys.forEach((y, k) => { const M = tile(0.0095, y, 0.05, 0.049), r = 0.0142, ring = (c, a, b) => m.face(on(M, 0, 0, 0.0005), arc(a, b, r * 1.0, r * 1.42), c); if (k === 0) ring(YELLOW, 1.4, 5.4); if (k === 1) { ring(RED, 1.7, 3.6); ring(BLUE, 3.7, 6.6); } if (k === 2) ring(RED, 0, 6.27);
      m.turn(M, [[r * 1.06, 0], [r * 1.06, 0.004], [r * 0.94, 0.0058], [r * 0.88, 0.0165], [r * 0.8, 0.0182], [r * 0.58, 0.0176], [0.0001, 0.0174]], DARK, { seg: 18 }); if (k < 2) mark(on(M, r * 0.42, r * 0.42, 0.0184, 0, 0, -0.78), 0.0013, 0.005, STITCH); });
    { const A1 = tile(-0.0405, ys[0], 0.049, 0.049), A2 = tile(-0.0405, ys[1], 0.049, 0.049), A3 = tile(-0.0405, ys[2], 0.049, 0.049), dish = (M, c) => m.turn(M, [[0.0142, 0], [0.0142, 0.0014], [0.0128, 0.0022], [0.0118, 0.0014, c], [0.0001, 0.0024, c]], CAP, { seg: 20 }); dish(A1, GLOSS); dish(A2, GREEN);
      const tri = (q, z, c, holes) => m.plate(on(A1, 0, -0.0008, z), [[0, q], [-q * 0.87, -q / 2], [q * 0.87, -q / 2]], 0.0004, c, { bevel: 0.0001, holes }); tri(0.0086, 0.0032, STITCH, [[[0, 0.0062], [-0.0054, -0.0031], [0.0054, -0.0031]]]); tri(0.0056, 0.0031, RED, [[[0, 0.0034], [-0.003, -0.0017], [0.003, -0.0017]]]);
      for (let k = 0; k < 4; k++) mark(on(A2, 0.0035, (k - 1.5) * 0.0028, 0.0026), 0.0065, 0.001, STITCH); m.plate(on(A2, -0.0045, 0, 0.0026), arc(-P2, P2, 0.0001, 0.0044, 6), 0.0003, STITCH, { bevel: 0.0001 });
      m.turn(A3, [[0.0158, 0], [0.0158, 0.0007], [0.0148, 0.0011], [0.0001, 0.0011]], CAP, { seg: 20 }); for (const a of [0, P2]) m.plate(on(A3, 0, 0, 0.0085, 0, 0, a), rrect(0.0185, 0.0062, 0.0016, 1), 0.0075, GLOSS, { bevel: 0.0014 }); }
    const flat = (M, w, h, tip) => { mark(on(M, 0, 0, 0.0004), w, h, RUBBER); m.plate(on(M, 0, 0, 0.0044, tip), rrect(w - 0.0024, h - 0.0024, 0.0018, 1), 0.0048, CAP, { bevel: 0.0009 }); mark(on(M, 0, h * 0.22, 0.0049, tip), w * 0.34, 0.002, STITCH); };
    for (let k = 0; k < 4; k++) flat(tile(0.0575, 0.0055 - k * 0.0368, 0.043, 0.0365), 0.0335, 0.0225, k % 2 ? 0.13 : -0.13);
    // the rail with a long slot in it, on the passenger's side
    { const M = on(G, -HW + 0.0085, -0.053, 0.0128); m.plate(M, rrect(0.0085, 0.166, 0.003, 2), 0.004, RUBBER, { bevel: 0.0004 }); m.bezel(on(M, 0, 0, 0.0012), rrect(0.0115, 0.17, 0.0035, 2), 0.0016, 0.004, DARK, { lip: 0.002, bevel: 0.0005 }); }
  }
  // at its end a plate across with two short slides in brown slots, and one more rocker
  { const zb = 0.071, M = mat4(cx + 0.001, T0(zb) - 0.0001, zb, -P2 + 0.035); m.plate(M, rrect(HW * 2 - 0.033, 0.047, 0.0014, 1), 0.006, DARK, { bevel: 0.0008 }); for (const x of [-0.052, -0.019]) { m.plate(on(M, x, 0, 0.0006), rrect(0.026, 0.0085, 0.0012, 1), 0.0008, BROWN, { bevel: 0.0002 }); m.plate(on(M, x + (x < -0.03 ? 0.006 : -0.004), 0, 0.0056), rrect(0.0042, 0.0125, 0.001, 1), 0.0052, DARK, { bevel: 0.0008 }); } m.plate(on(M, 0.045, 0, 0.0008), rrect(0.044, 0.026, 0.002, 1), 0.001, RUBBER, { bevel: 0.0003 }); m.plate(on(M, 0.045, 0, 0.0044, 0, 0.12), rrect(0.0415, 0.0236, 0.0018, 2), 0.0048, CAP, { bevel: 0.0009 }); }
  m.sweep([[cx, T0(0.1) - 0.004, 0.103, 1], [cx, T0(0.3) + 0.0, 0.35, 1.0], [cx, T0(0.6) + 0.004, 0.85, 1.0]], fillet([[-HW - 0.002, -0.05], [HW + 0.002, -0.05], [HW + 0.001, 0.022], [-HW - 0.001, 0.022]], 0.011, 3), TOPS, { n: 3, cap: 0.007 });
  { const y = T0(0.3) + 0.0227; for (const s of [-1, 1]) m.seam(m.trace((z, k) => [cx + s * (HW - 0.012) + k, y - 0.004 * (z < 0.2 ? 0.25 : 0), z], [[0.14, 0], [0.75, 0]], 16), TOPS, { two: false, w: 0.007, lift: 0.0016 }); }

  // ---- the doors: tan above, and out of the dash comes a thick black arm, high at the front, that dives in one long line to the rear. Carpet below it. A wide low sill with a dark plate on it
  const post = (t, s) => [s * mix(D.wb + 0.012, D.wt + 0.02, t), mix(by - 0.025, hy + 0.012, t), mix(bz + 0.02, hz + 0.02, t)];
  const belt = by + 0.045, zs = [-0.7, -0.45, -0.25, 0, 0.35, 0.7, 1.1];
  const card = (z) => fillet([[0.812, belt - 0.006], [0.803, belt, 0.003], [0.778, belt - 0.001, 0.009], [0.768, belt - 0.03, 0.02], [0.779, 0.64, 0.02], [0.777, 0.585, 0.003], [0.775, 0.581, 0.002], [0.777, 0.577, 0.003], [0.772, 0.2]], 0.006, 2, false).map(([x, y]) => [x, y, z]);
  const rows = zs.map(card), c0 = rows[5], what = (i) => { const y = (c0[i][1] + c0[i + 1][1]) / 2; return y > 0.582 ? SKIN : CARPET; };
  const sill = (z) => fillet([[0.778, 0.407], [0.768, 0.41, 0.004], [0.654, 0.403, 0.014], [0.638, 0.381, 0.014], [0.632, 0.2]], 0.01, 3, false).map(([x, y]) => [x, y, z]);
  for (const s of [-1, 1]) { const flip = (r) => r.map(([x, y, z]) => [s * x, y, z]); m.loft(rows.map(flip), what); m.loft([-0.44, 0.3, 1.1].map((z) => flip(sill(z))), CARPET);
    { const f = skin(rows.map(flip), zs); m.seam(m.trace(f, [[-0.36, 7.2], [0.9, 7.2]], 16), SKIN, { two: false, w: 0.008 }); }
    { const M = mat4(s * 0.717, 0.4105, 0.0, -P2, 0, 0).multiply(mat4(0, 0, 0, 0, -s * 0.06)); m.plate(M, rrect(0.082, 0.86, 0.006, 2), 0.004, DARK, { bevel: 0.0014 }); for (let k = 0; k < 5; k++) slab(on(M, (k - 2) * 0.013, 0, 0), 0.004, 0.82, 0.0012, RUBBER, 0.0004); } // the dark plate where shoes land
    // the arm
    { const way = [[s * 0.806, 0.648, -0.5, 1, 1.02], [s * 0.803, 0.638, -0.38, 1, 1], [s * 0.798, 0.603, -0.25, 1, 0.86], [s * 0.792, 0.56, -0.1, 0.98, 0.66], [s * 0.79, 0.54, 0.08, 0.98, 0.52], [s * 0.79, 0.54, 0.4, 0.98, 0.5], [s * 0.79, 0.545, 0.95, 0.98, 0.5]]; m.sweep(way, fillet([[-0.06, -0.07, 0.03], [0.06, -0.07, 0.03], [0.052, 0.07, 0.024], [-0.052, 0.07, 0.024]], 0.02, 3), TOPS, { n: 11, cap: 0.01 });
      // the hollow in it to pull by, with a bar across; the catch above
      const M = mat4(s * 0.7415, 0.624, -0.27, 0, -s * P2, 0).multiply(mat4(0, 0, 0, 0, 0, s * 0.38)); m.plate(on(M, 0, 0, 0.0005), rrect(0.125, 0.036, 0.012, 4), 0.003, DARK, { bevel: 0.0012 }); m.plate(on(M, 0, 0, 0.0012), rrect(0.113, 0.025, 0.009, 3), 0.001, RUBBER, { bevel: 0.0003 }); for (let k = 0; k < 6; k++) slab(on(M, -0.043 + k * 0.0172, 0, 0.0008), 0.0036, 0.0245, 0.003, DARK);
      const K = mat4(s * 0.7745, 0.682, -0.12, 0, -s * P2); m.plate(K, rrect(0.074, 0.03, 0.005, 3), 0.004, DARK, { bevel: 0.0012 }); m.plate(on(K, s * 0.004, 0, 0.0075, 0, -s * 0.1), rrect(0.054, 0.0125, 0.004, 2), 0.0045, GLOSS, { bevel: 0.0014 }); }
    pillar(m, [0, 0.5, 1].map((t) => post(t, s)), 0.0185, 0.04, SKIN, { r: 0.003, n: 3 }); pillar(m, [post(0.995, s), [s * (D.wt + 0.026), hy + 0.02, hz + 0.05], [s * (D.wt + 0.036), hy + 0.033, hz + 0.12], [s * (D.wt + 0.044), hy + 0.036, hz + 0.3]], 0.0185, 0.04, SKIN, { r: 0.003, n: 10 }); // ruled straight from the corner of the dash to the corner of the roof, and there turned back in a hand's width
    m.sweep([[s * (D.wt + 0.036), hy + 0.034, hz + 0.2, 1], [s * (D.wt + 0.05), hy + 0.034, hz + 0.6, 1], [s * (D.wt + 0.05), hy + 0.01, hz + 1.3, 1]], rrect(0.044, 0.038, 0.007, 2), SKIN, { n: 5 });
    doorMirror(m, mir, s, [0.945, 0.852, -0.7], 0.15, 0.08, [0.8, belt - 0.01, -0.66], { ry: 0.28, r: 0.012, deep: 0.085, arm: S.BODY, chord: 0.018, thick: 0.013 });
    // low on the outer wall of the footwell a round plate full of small holes, in rows like the rays of a sun
    m.surf((z, y) => [s * (0.715 - 0.02 * (y > 0.4 ? 0 : 1)), y, z], [-0.68, -0.5, -0.42], [0.2, 0.42, 0.66], CARPET);
    { const M = mat4(s * 0.7085, 0.485, -0.535, 0, -s * P2), P = on(M, 0, 0, 0.004); m.plate(P, disc(0.07, 24), 0.005, CARPET, { bevel: 0.0022 }); for (let k = 0; k < 6; k++) { const n = 18 + (k > 2 ? 9 : 0), r = 0.018 + k * 0.0088; for (let i = 0; i < n; i++) { const a = ((i + (k % 2) * 0.5) / n) * Math.PI * 2; m.face(on(P, Math.cos(a) * r, Math.sin(a) * r, 0.0004, 0, 0, a), [[-0.0021, -0.0016], [0.0021, -0.0016], [0.0021, 0.0016], [-0.0021, 0.0016]], BROWN); } } }
  }
  // the handbrake lies along the sill beside your seat: a bright bar with a black grip
  { m.plate(mat4(0.668, 0.4085, 0.19, -P2, 0.06), rrect(0.03, 0.2, 0.008, 3), 0.004, DARK, { bevel: 0.0015 }); m.sweep([[0.668, 0.417, 0.27, 1], [0.668, 0.431, 0.14, 1], [0.668, 0.445, 0.06, 1]], rrect(0.012, 0.016, 0.004, 2), CHROME, { n: 4 }); m.sweep([[0.668, 0.443, 0.075, 0.9], [0.668, 0.45, 0.02, 1.08], [0.668, 0.457, -0.05, 0.95]], disc(0.0148, 10), SOFT, { n: 4, cap: 0.005 }); }

  // ---- overhead: a tan lining stretched flat, two square visors, a square lamp, a plain square mirror
  const RW = D.wt + 0.034, roofAt = (x, z) => hy + 0.022 * (1 - (x / RW) ** 2) + 0.045 * ss(0, 0.3, z - hz) - 0.03 * ss(0.5, 1.3, z - hz);
  m.loft([-0.03, -0.012, 0.02, 0.07, 0.14, 0.24, 0.45, 0.8, 1.3].map((dz, j) => lin(-1, 1, 11).map((u) => [u * RW, roofAt(u * RW, hz + dz) + (j === 0 ? 0.014 : 0), hz + dz])), LINING);
  for (const x of [-0.33, 0.35]) { const M = mat4(x, roofAt(x, hz + 0.085) - 0.004, hz + 0.085, P2 - 0.2); m.plate(M, rrect(0.3, 0.115, 0.007, 3), 0.008, LINING, { bevel: 0.002 }); }
  { const M = mat4(0.01, roofAt(0, hz + 0.09) - 0.004, hz + 0.09, P2 - 0.16); m.plate(M, rrect(0.075, 0.05, 0.004, 2), 0.008, DARK, { bevel: 0.0015 }); m.plate(on(M, 0, 0, 0.001), rrect(0.058, 0.032, 0.003, 2), 0.001, LINING, { bevel: 0.0004 }); }
  roomMirror(m, mir, mat4(0.06, hy - 0.044, hz - 0.15, 0.08, 0.42), 0.182, 0.048, [0.125, hy + 0.03, hz + 0.0], { r: 0.005, d: 0.016, frame: DARK });

  // ---- the seats: low buckets in smooth tan leather. A flat middle with one seam down it, a fat round roll along each side, one more across the front of the cushion and one across the top of the back
  const seat = [[0.392, 0.05], [0.398, 0.2], [0.388, 0.36], [0.41, 0.475], [0.53, 0.55], [0.73, 0.622], [0.89, 0.675], [0.99, 0.708]];
  const bucket = (x, own) => { const f = (t) => { const q = t * (seat.length - 1), i = Math.min(seat.length - 2, Math.floor(q)), e = q - i, s = (k) => { const p = (j) => seat[clamp(j, 0, seat.length - 1)][k]; return 0.5 * (2 * p(i) + (p(i + 1) - p(i - 1)) * e + (2 * p(i - 1) - 5 * p(i) + 4 * p(i + 1) - p(i + 2)) * e * e + (3 * p(i) - p(i - 1) - 3 * p(i + 1) + p(i + 2)) * e * e * e); }; return [s(0), s(1)]; };
    const N = (t) => { const a = f(Math.max(0, t - 0.01)), b = f(Math.min(1, t + 0.01)), l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [(b[1] - a[1]) / l, -(b[0] - a[0]) / l]; }, top = own ? 0.42 : 0.93, us = [-1, -0.5, -0.05, 0, 0.05, 0.5, 1];
    const T = lin(0.06, top, own ? 9 : 18), M = T.map((t) => { const [y, z] = f(t), [ny, nz] = N(t); return us.map((u) => { const h = 0.016 * (1 - u * u) - (Math.abs(u) < 0.01 ? 0.005 : 0) - 0.006; return [x + u * 0.155, y + ny * h, z + nz * h]; }); }); m.loft(M, SEAT, { hard: 60 });
    m.seam(m.trace((a, b) => skin(M, T)(b, 3 + (a - 3)), [[2.55, 0.09], [2.55, top - 0.02]], own ? 10 : 20), SEAT, { two: false, w: 0.008, lift: 0.002 });
    for (const s of [-1, 1]) m.sweep(lin(0, own ? 0.46 : 0.9, own ? 5 : 8).map((t, i, l) => { const [y, z] = f(t), [ny, nz] = N(t), h = i === 0 ? 0.004 : 0.024, k = i === 0 || i === l.length - 1 ? 0.86 : 1; return [x + s * 0.193, y + ny * h, z + nz * h, k, k]; }), fillet([[-0.046, -0.06, 0.03], [0.046, -0.06, 0.03], [0.044, 0.042, 0.04], [-0.044, 0.042, 0.04]], 0.03, 3), SEAT, { n: own ? 7 : 14, up: [0, 1, -1], cap: 0.02, hard: 60 });
    const roll = (t, h, a, b, w) => { const [y, z] = f(t), [ny, nz] = N(t); m.sweep([[x - w, y + ny * h, z + nz * h, 1], [x, y + ny * (h + 0.003), z + nz * (h + 0.003), 1.02], [x + w, y + ny * h, z + nz * h, 1]], fillet([[-a, -b], [a, -b], [a, b], [-a, b]], Math.min(a, b) * 0.98, 4), SEAT, { n: 3, up: [0, ny, nz], cap: 0.018, hard: 60 }); };
    roll(0.075, 0.011, 0.06, 0.034, 0.132); if (own) return; roll(0.885, 0.01, 0.055, 0.026, 0.136); { const [y, z] = f(1); m.sweep([[x - 0.12, y + 0.035, z + 0.014, 1], [x, y + 0.038, z + 0.012, 1.03], [x + 0.12, y + 0.035, z + 0.014, 1]], fillet([[-0.055, -0.024], [0.055, -0.024], [0.055, 0.024], [-0.055, 0.024]], 0.018, 3), SEAT, { n: 3, up: [0, 0.32, -0.95], cap: 0.012, hard: 60 }); }
    m.loft(lin(0, 1, 9).map((t) => { const [y, z] = f(t), [ny, nz] = N(t); return [[-0.24, 0.0], [-0.235, -0.055], [0.235, -0.055], [0.24, 0.0]].map(([u, h]) => [x + u, y + ny * h, z + nz * h]); }), TOPS); };
  bucket(-X, false); bucket(X, true);
  for (const x of [-0.128, 0.105]) { const M = mat4(x, 0.445, 0.4, -0.5); m.plate(M, rrect(0.02, 0.055, 0.004, 2), 0.012, DARK, { bevel: 0.002 }); mark(on(M, 0, 0.018, 0.0004), 0.008, 0.006, RED); } // the buckles

  // ---- the floor in dark blue carpet, a thin cord across it, a ribbed mat under your heels and one that stands up before the passenger's feet
  m.surf((x, z) => [x, 0.2, z], lin(-0.8, 0.8, 5), lin(-0.7, 1.2, 6), CARPET); m.surf((x, y) => [x, y, -0.69 + 0.1 * (y - 0.2)], lin(-0.8, 0.8, 5), [0.2, 0.35, 0.5, 0.66], CARPET);
  const ribs = (M, W, H, n) => { m.plate(M, rrect(W, H, 0.012, 2), 0.006, RUBBER, { bevel: 0.0016 }); for (let k = 0; k < n; k++) slab(on(M, (k - (n - 1) / 2) * ((W - 0.02) / n), 0, 0), (W / n) * 0.45, H - 0.024, 0.004, DARK, 0.0015); };
  ribs(mat4(-0.36, 0.375, -0.585, -0.62), 0.29, 0.25, 15); m.plate(mat4(-0.36, 0.207, -0.3, -P2), rrect(0.32, 0.3, 0.014, 2), 0.006, CARPET, { bevel: 0.002 }); ribs(mat4(X, 0.209, -0.22, -P2), 0.27, 0.24, 14);
  m.piping([[-0.62, -0.02], [-0.55, -0.1], [-0.3, -0.13], [-0.13, -0.135]].map(([x, z]) => ({ p: [x, 0.203, z], n: [0, 1, 0] })), 0.0032, SKIN, 5); m.piping([[0.62, 0.06], [0.52, -0.055], [0.3, -0.085], [0.1, -0.09]].map(([x, z]) => ({ p: [x, 0.203, z], n: [0, 1, 0] })), 0.0032, SKIN, 5);
  legs(m, X, -0.045, { apart: 0.148 });
  for (const [dx, w, h] of [[-0.115, 0.05, 0.058], [-0.005, 0.054, 0.058], [0.1, 0.042, 0.115]]) { const M = mat4(X + dx, 0.315, -0.43, -0.4); m.plate(M, rrect(w, h, 0.006, 3), 0.008, RUBBER, { bevel: 0.0014 }); for (let k = 0; k < 4; k++) slab(on(M, 0, (k - 1.5) * h * 0.21, 0), w * 0.78, 0.005, 0.0016, DARK); m.sweep([[X + dx, 0.31, -0.44, 1], [X + dx, 0.45, -0.52, 1], [X + dx, 0.6, -0.55, 1]], rrect(0.014, 0.008, 0.002, 1), CARPET, { n: 4, up: [1, 0, 0], cap: 0 }); }
  m.surf((x, t) => [x * D.wb, by - 0.035 + 0.03 * t, bz - 0.05 + 0.05 * t], lin(-1, 1, 9), [0, 1], RUBBER); // where the wipers sleep

  const wrists = wheel(w, D), elbows = [1, -1].map((s) => new THREE.Vector3(X + s * 0.29, 0.562, 0.3));

  // the side window: both panes end on the pillar, so there is one line there and not two
  const G0 = glazing(D, belt), W0 = D.wb, onPost = (y) => post(clamp((y - by + 0.025) / (hy + 0.037 - by), 0, 1.05), 1); G0.glass[0] = pane((u, v) => { const q = u * 2 - 1, y = by + (hy - by) * v + 0.035 + 0.022 * Math.sin(Math.PI * v), p = onPost(y); return [q * p[0], y, p[2] - 0.006 - 0.045 * (1 - q * q)]; }, (u, v) => [(u * 2 - 1) * (W0 + (D.wt - W0) * v), v * G0.slope]);
  G0.glass[1] = pane((u, v) => { const y = belt + (hy + 0.03 - belt) * v, p = onPost(y), k = u ** 0.8; return [mix(p[0] + 0.004, 0.792 - (0.792 - D.wt - 0.03) * v, Math.min(1, u * 3)), y, mix(p[2] + 0.012, 0.95, k)]; }, (u, v) => [v * 0.4, u * 1.9]);

  m.bake(); w.bake({ cell: 0.008, reach: 6, strength: 0.9 });
  return { shell: m.build(), wheel: w.build(), screens: panelGeo(scr), mirrors: panelGeo(mir), wrists, elbows, ...G0, dash: [X, 0.79, -0.4], arm: 0.046 };
}

export default {
  look: (p) => ({
    dash: '#ff9a44', mood: ['#ffb27a', 0.2, 0.66, -0.36], thread: '#83796a',
    slots: {
      [S.GLOVE]: ['#2c2622', 0.24, 0.64, FEEL.LEATHER], [SOFT]: ['#222124', 0.34, 0.58, FEEL.LEATHER], [TOPS]: ['#323134', 0.38, 0.58, FEEL.LEATHER], [SKIN]: ['#b98a52', 0.3, 0.56, FEEL.LEATHER], [SEAT]: ['#c4945a', 0.32, 0.54, FEEL.LEATHER], [CARPET]: ['#3a4462', 0.05, 1, FEEL.CARPET], [LINING]: ['#6e5b42', 0.06, 1, FEEL.SUEDE],
      [CAP]: ['#35353a', 0.4, 0.46, FEEL.PLAIN], [DARK]: ['#1f1f22', 0.5, 0.44, FEEL.PLAIN], [CHROME]: ['#c9ccd0', 1, 0.16, FEEL.PLAIN], [METAL]: ['#8f9299', 0.9, 0.32, FEEL.PLAIN], [YELLOW]: ['#e5c81e', 0.2, 0.6, FEEL.PLAIN], [BLUE]: ['#2f6fc4', 0.2, 0.6, FEEL.PLAIN], [GREEN]: ['#2e6b52', 0.4, 0.4, FEEL.PLAIN], [RED]: ['#f04a28', 0, 1, 0, 0.62], [ACCENT]: ['#efcf22', 0.46, 0.2, FEEL.PLAIN], [STITCH]: ['#c9c6bd', 0.1, 0.8, 0],
    },
  }), build, face,
};
