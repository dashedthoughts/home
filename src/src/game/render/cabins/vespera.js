// VESPERA 12, an Italian twelve of the eighties. One long low wedge of black leather from door to door, sewn along its edges: a big padded lid before the passenger, a shorter pad over three
// vents, and a box with leaning cheeks over orange dials. Under it a narrow ladder with three bays leans down to a level console full of square tiles: an open gate of polished steel at its left,
// a thin cranked lever with a black ball, three round knobs in yellow, blue and red. Smooth tan seats with fat round rolls, tan doors with one black arm that dives out of the dash, dark blue carpet.
import { THREE, Parts, S, FEEL, skin, area, mat4, on, lin, ss, mix, clamp, fillet, rrect, inset, disc, panel, panels, panelGeo, screen, glazing, pane } from './kit.js';
import { roomMirror, doorMirror, pillar, legs } from './fittings.js';
import { cluster, column, wheel, radio, gauges, counters, face } from './vespera-wheel.js';

const { SOFT, GLOSS, METAL, STITCH, KNOB, LINING, RUBBER, HOT, SKIN, SEAT, CARPET, ACCENT, DARK } = S;
const TOPS = S.SUEDE, CHROME = S.A, CAP = S.CARBON, YELLOW = S.LED, BLUE = S.B, GREEN = S.KNOB, RED = S.HOT; // black leather over the dash, polished steel, the caps of the switches, the rings round the knobs
const X = 0.36, P2 = Math.PI / 2;

function* build(D) {
  const m = new Parts(D.eye), w = new Parts([0, 0.34, 0.5]), dim = (a, v) => { for (let i = a; i < m.c; i++) m.x[i * 3] = v; m.keep = (m.keep || []).concat([[a, m.c]]); }, scr = panels(), mir = panels(), [by, bz] = D.base, [hy, hz] = D.head;

  yield;
  // ---- the dash: one long low wedge from door to door, flat faces and crisp sewn edges. It is made of blocks that stand side by side with a dark joint between them: the pod at the far door,
  // the big padded lid before the passenger, a shorter pad in the middle over a band of vents, the box with the dials, and the pod at your own door. Its height comes from the glass, so the road stays clear
  const low0 = Math.atan2(D.eye[1] - by, D.eye[2] - bz) - 0.0524, under = (z, y, a = 0.014) => Math.min(y, D.eye[1] - (D.eye[2] - z) * Math.tan(low0 + a)), TY = Math.min(under(-0.552, by + 0.098), under(-0.78, by + 0.104, 0.006)), HT = under(-0.402, 0.848);
  const back = [[TY - 0.03, -0.655, 0], [TY - 0.0015, -0.645, 0.004]], seg = 3;
  const pad = [...back, [TY, -0.552, 0.005], [0.714, -0.417, 0.0025], [0.632, -0.411, 0.005], [0.622, -0.436, 0.006], [0.63, -0.64, 0]]; // the passenger's: two flat faces and one sharp fold
  const mid = [...back, [TY, -0.552, 0.005], [0.7225, -0.419, 0.0025], [0.714, -0.4175, 0.002], [0.7125, -0.47, 0.002], [0.6515, -0.466, 0.002], [0.6495, -0.413, 0.002], [0.622, -0.434, 0.005], [0.63, -0.64, 0]]; // the middle: the band of vents lies flush in the leather
  const pod = (k, deep) => [...back, [TY - 0.002, -0.556, 0.004], [0.697, -0.4215 + 0.045 * k, 0.0012], [0.692, -0.4195 + 0.045 * k, 0.0012], [mix(0.63, 0.592, deep), -0.44 + 0.05 * k, 0.008], [mix(0.622, 0.582, deep), -0.47 + 0.04 * k, 0.008], [0.62, -0.64, 0]]; // the ends: the upper face looks up at you, the lower one falls away under a sharp edge
  const block = (x0, x1, of, xs = [x0 + 0.0024, x1 - 0.0024]) => { const row = (x, k) => fillet(of(x), 0.006, seg, false).map(([y, z]) => [x, mix(0.7, y, k), mix(-0.6, z, k)]), q = [x0 + 0.0008, ...xs, x1 - 0.0008], R0 = q.map((x, j) => row(x, j === 0 || j === q.length - 1 ? 0.985 : 1)); m.loft(R0, TOPS); return { f: skin(R0, q), r: R0[1], at: (y, after = 7) => { const r = R0[1]; for (let i = after; i < r.length - 1; i++) if (r[i][1] >= y && r[i + 1][1] <= y) return i + (r[i][1] - y) / (r[i][1] - r[i + 1][1]); return r.length - 2; } }; };
  /** a place on a block: z stands out of the skin, x runs along the dash */
  const stand = (f, a, s) => { const v = (p, q) => new THREE.Vector3(...p).sub(new THREE.Vector3(...q)), ax = v(f(a + 0.003, s), f(a - 0.003, s)).normalize(), up = v(f(a, s - 0.02), f(a, s + 0.02)), az = ax.clone().cross(up).normalize(), ay = az.clone().cross(ax); return new THREE.Matrix4().makeBasis(ax, ay, az).setPosition(...f(a, s)); };
  /** the cheap ones: a flat mark, and a small bar with its edges broken */
  const mark = (M, w, h, slot) => m.face(M, [[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]], slot), slab = (M, w, h, t, slot, e = 0.0007) => { const o = [[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]], i = inset(o, e); m.loft([o.map(([x, y]) => [x, y, 0]), o.map(([x, y]) => [x, y, t - e]), i.map(([x, y]) => [x, y, t])], slot, { loop: true, M }); m.face(M, i, slot, { z: t }); };
  const XL = -0.605, XA = -0.168, XB = 0.112, XR = 0.58, endK = (x) => ss(0.585, 0.77, Math.abs(x));
  for (const e of [XL, XA]) m.loft([e - 0.008, e + 0.005].map((x) => fillet(pad, 0.006, 2, false).map(([y, z]) => [x, mix(0.7, y, 0.955), mix(-0.62, z, 0.96)])), RUBBER); // the dark in the joints
  const bFar = block(-0.8, XL, (x) => pod(endK(x), 0), [-0.795, -0.76, -0.7, -0.65, XL - 0.004]), bPad = block(XL, XA, () => pad), bMid = block(XA, XB + 0.002, () => mid), bOwn = block(0.556, 0.8, (x) => pod(endK(x), 1), [0.56, 0.59, 0.62, 0.66, 0.7, 0.76, 0.795]);
  for (const [b, a, z] of [[bPad, XL, XA], [bMid, XA, XB]]) for (const y of [TY - 0.012, 0.7285]) m.seam(m.trace(b.f, [[a + 0.007, b.at(y)], [z - 0.007, b.at(y)]], 14), TOPS, { two: false, w: 0.005 }); // sewn along the top edge and along the fold
  for (const [b, a, z] of [[bFar, -0.79, XL], [bOwn, XR, 0.79]]) m.seam(m.trace(b.f, [[a + 0.006, b.at(0.708)], [z - 0.006, b.at(0.708)]], 14), TOPS, { two: false, w: 0.005 });
  // the top: one flat matt deck from the pads to the glass, the whole width of the car, with its seams running over it and a row of dark mouths along the glass
  { const zb = (x) => mix(-0.8, -0.742, (x / 0.79) ** 2), xs = lin(-0.79, 0.79, 9), P = (x) => [[by - 0.004, mix(bz + 0.004, -0.945, (x / 0.79) ** 2)], [TY - 0.02, zb(x) - 0.03], [TY - 0.006, zb(x)], [TY - 0.0035, -0.66], [TY - 0.0012, -0.55]].map(([y, z]) => [x, y, z]), R = xs.map(P), f = skin(R, xs), a = m.c; m.loft(R, TOPS, { hard: 60 }); dim(a, 0.42);
    for (const x of [XL, XA, XB, XR]) m.gap(m.trace(f, [[x, 2.05], [x, 3.95]], 3), 0.0024, { lift: 0.0008 });
    const b = m.c; for (let k = 0; k < 8; k++) { const x = -0.602 + k * 0.172, z = zb(x) + 0.047, M = mat4(x, TY - 0.005, z, -P2 + 0.018); m.face(M, rrect(0.112, 0.036, 0.004, 1), RUBBER, { z: 0.0008 }); } dim(b, 0.96); }
  // three mouths side by side under the middle pad, flat slats with two uprights behind, a small tab under each
  for (let k = 0; k < 3; k++) { const x = (XA + XB) / 2 + (k - 1) * 0.0885, M = mat4(x, 0.6825, -0.4185); m.vent(M, 0.0875, 0.0605, { n: 9, d: 0.026, lean: 0.35, frame: RUBBER, slat: CAP, r: 0.0015, t: 0.0011, tab: false }); for (const a of [-1, 1]) mark(on(M, a * 0.0145, 0, -0.0175), 0.0012, 0.057, CAP); mark(mat4(x, 0.6425, -0.4172, -0.6), 0.011, 0.0016, STITCH); }
  // the round mouths in the pods: a ring, a ball that turns in it, one flap across. Under yours a deep round hollow, under the other a small round one
  const eyeball = (M, r, turn) => { m.turn(M, [[r * 1.24, -0.004], [r * 1.24, 0.009], [r * 1.17, 0.0145], [r * 1.05, 0.0145], [r * 0.97, 0.009], [r * 0.95, 0.0008, RUBBER], [0.0001, 0.0008, RUBBER]], CAP, { seg: 26 }); // the flap: it shuts the lower half, its upper edge a flat bow
    const Q = on(M, 0, 0, 0.0078, -0.3, 0, turn), R = r * 0.93, a0 = 0.16, o = [...lin(Math.PI - a0, Math.PI * 2 + a0, 15).map((q) => [Math.cos(q) * R, Math.sin(q) * R]), ...lin(0.75, -0.75, 6).map((u) => [u * R, R * (0.02 + 0.13 * u * u)])]; m.plate(Q, o, 0.004, CAP, { bevel: 0.0014 }); for (const y of [0.3, 0.6]) slab(on(M, 0, r * y, 0.002, 0.3, 0, 0), r * 1.8 * Math.sqrt(1 - y * y), 0.0035, 0.004, CAP, 0.001); };
  eyeball(stand(bOwn.f, 0.693, bOwn.at(0.757)), 0.0335, -0.25); eyeball(stand(bFar.f, -0.7, bFar.at(0.757)), 0.0335, 0.25);
  { const M = stand(bOwn.f, 0.694, bOwn.at(0.638)), r = 0.04; m.plate(on(M, 0, 0, 0.0145), fillet([[-0.03, -0.066], [0.05, -0.064], [0.092, 0.0], [0.092, 0.053], [-0.058, 0.053], [-0.062, -0.02]], 0.003, 2), 0.045, TOPS, { bevel: 0.007, holes: [disc(r * 1.12, 26)] }); m.turn(M, [[r * 1.13, 0.0135], [r * 1.08, 0.0158], [r * 0.99, 0.0148], [r * 0.8, 0.0042], [r * 0.72, 0.0052], [r * 0.6, 0.0008, RUBBER], [0.0001, 0.0006, RUBBER]], CAP, { seg: 24, hard: 50 });
    const K = stand(bOwn.f, 0.608, bOwn.at(0.662)); m.turn(K, [[0.0185, 0], [0.0185, 0.002], [0.0165, 0.0034], [0.0128, 0.0034], [0.0125, 0.014], [0.0112, 0.0165], [0.0001, 0.0165]], DARK, { seg: 22 }); mark(on(K, 0, 0.0075, 0.0167), 0.0014, 0.0065, STITCH);
    m.turn(stand(bFar.f, -0.7, bFar.at(0.665)), [[0.0245, 0], [0.0245, 0.002], [0.0222, 0.003], [0.0215, 0.0135], [0.019, 0.017], [0.01, 0.0182], [0.0001, 0.0184]], CAP, { seg: 22 }); }

  yield;
  // ---- the box: the flat top of the dash runs on over the dials to a sewn lip. Its cheeks lean, wider at the foot than at the top, the one towards the middle a broad plane of its own; a flat black face lies deep in it
  { const zf = -0.402, zp = -0.476, yTop = HT, yIn = HT - 0.0075, yB = 0.681, yBi = 0.6885, n = 0.004;
    // how much of the field the rim leaves free. A wheel that stands high is read through, and then the dials lie low in it under a tall blank band; over a low wheel they fill the height
    const top = D.rim + 0.016, ry = D.wheel[1] + top * Math.cos(D.tilt), rz = D.wheel[2] - top * Math.sin(D.tilt), over = D.eye[1] - ((D.eye[1] - ry) * (D.eye[2] - zp)) / (D.eye[2] - rz), high = over > yIn - 0.03;
    const H = high ? 0.108 : clamp(yIn - 0.004 - over - 0.003, 0.098, 0.121), cy = high ? yBi + 0.008 + H / 2 : yIn - 0.0045 - H / 2, wd = H * 1.36;
    const inner = [[X - wd - 0.042, yBi, 0.003], [X + wd + 0.03, yBi, 0.003], [X + wd + 0.004, yIn, 0.008], [X - wd + 0.004, yIn, 0.008]], outer = [[X - wd - 0.056, yB, 0.004], [X + wd + 0.04, yB, 0.004], [X + wd + 0.012, yTop, 0.012], [X - wd - 0.004, yTop, 0.012]], O = fillet(outer, 0.004, 3), I = fillet(inner, 0.004, 3), HI = O.length / 4;
    const put = (o, z) => o.map(([x, y]) => [x, y, z]), ends = [XB + 0.001, XR - 0.001, XR - 0.001, XB + 0.001];
    /** behind the thin edge the box widens at once: a broad plain cheek runs out to the middle block, another into the pod, and its top falls to the top of the dash */
    const rear = (z, k, kt) => O.map(([x, y], i) => [mix(x, ends[Math.floor(i / HI)], k), i >= HI * 2 ? mix(yTop, TY - 0.0045, kt) : y, z]);
    const a0 = m.c; m.loft([rear(-0.66, 1, 1), rear(-0.556, 1, 1), rear(-0.436, 1, 0.24), put(O, zf - n), put(inset(O, n * 0.3), zf - n * 0.3), put(inset(O, n), zf), put(inset(I, -n * 0.8), zf), put(inset(I, -n * 0.22), zf - n * 0.26), put(I, zf - n)], TOPS, { loop: true, hard: 50 }); dim(a0, 0.42);
    const a1 = m.c; m.loft([put(I, zf - n), put(inset(I, 0.0015), zf - 0.012), put(inset(I, 0.002), zp - 0.0135)], RUBBER, { loop: true, hard: 50 }); m.face(mat4(0, 0, zp - 0.013), I, RUBBER); dim(a1, 0.85); // all black inside
    if (high) m.plate(mat4(X, (yIn + cy + H / 2) / 2, zp + 0.003, -0.06), rrect(wd * 1.25, 0.011, 0.001, 1), 0.004, GLOSS, { bevel: 0.0005 }); // the long blank strip over the dials
    cluster(m, scr, mat4(X + 0.0005, cy, zp, -0.06), H, false); // the dials, each in its own square plate (vespera-wheel.js)
    // under the box the leather runs on, down and away, to where the column comes out of it
    const a2 = m.c, kp = fillet([[yB + 0.001, zf - 0.003], [0.652, -0.415, 0.004], [0.572, -0.438, 0.012], [0.56, -0.47, 0.006], [0.57, -0.66]], 0.004, 2, false); m.loft([[XB - 0.004, 0.7], [XB + 0.001, 1], [XR - 0.002, 1]].map(([x, k]) => kp.map(([y, z]) => [x, mix(0.64, y, k), mix(-0.6, z, k)])), TOPS); dim(a2, 0.55); }
  column(m, D);

  yield;
  // ---- the middle: under the vents a narrow ladder leans back to the console, two raised rails and two rungs with three bays between them. Then a level box between the seats, its black plate full of square tiles
  const cx = -0.022, KZ = -0.258, KY = 0.462, SL = 1, SW = 0.083, T0 = (z) => (z < KZ ? Math.min(0.66, KY + (KZ - z) * SL) : KY - 0.035 * Math.min(z - KZ, 0.4)), LEAN = -Math.atan2(1, SL);
  { const H0 = 0.648 - KY, zs = lin(KZ - H0, KZ, 4), side = (z) => { const t = T0(z); return [[-SW - 0.03, 0.2], [-SW - 0.003, t - 0.05], [-SW, t + 0.002], [-SW + 0.0025, t + 0.005], [-SW + 0.0125, t + 0.005], [-SW + 0.0155, t + 0.002], [-SW + 0.0155, t - 0.046], [SW - 0.0155, t - 0.046], [SW - 0.0155, t + 0.002], [SW - 0.0125, t + 0.005], [SW - 0.0025, t + 0.005], [SW, t + 0.002], [SW + 0.003, t - 0.05], [SW + 0.03, 0.2]].map(([x, y]) => [cx + x, y, z]); };
    const R0 = zs.map(side); m.loft(R0, (i) => (i === 6 ? RUBBER : TOPS), { hard: 34 }); }
  { const mid0 = (KY + 0.63) / 2, F = mat4(cx, mid0 - 0.0285 * Math.SQRT1_2, KZ - (mid0 - KY) - 0.0285 * Math.SQRT1_2, LEAN), W = SW * 2 - 0.031; // F lies on the floor of the bays, its y runs up the slope
    const q0 = m.c; for (const y of [0.0505, -0.0125]) m.sweep([[-W / 2 - 0.001, y, 0.0305, 1], [W / 2 + 0.001, y, 0.0305, 1]].map(([a, b, c, k]) => { const v = new THREE.Vector3(a, b, c).applyMatrix4(F); return [v.x, v.y, v.z, k]; }), rrect(0.0075, 0.0065, 0.002, 2), METAL, { n: 2, up: [0, 1, 1], cap: 0 }); dim(q0, 0.55);
    radio(m, scr, on(F, 0, 0.0835, 0.0045)); gauges(m, scr, on(F, 0, 0.019, 0.0045)); counters(m, scr, on(F, 0, -0.0615, 0.0045)); }

  yield;
  // ---- the console: black leather outside, a tray of black plastic let into its back, and a plain padded lid for the arm behind it
  const HW = 0.096, tun = (z) => { const t = T0(z); return fillet([[-HW - 0.024, 0.2], [-HW - 0.005, t - 0.05, 0.02], [-HW, t + 0.007, 0.003], [-HW + 0.0165, t + 0.007, 0.002], [-HW + 0.018, t - 0.006, 0.002], [HW - 0.0145, t - 0.006, 0.002], [HW - 0.013, t + 0.007, 0.003], [HW, t + 0.007, 0.003], [HW + 0.005, t - 0.05, 0.02], [HW + 0.024, 0.2]], 0.005, 2, false).map(([x, y]) => [cx + x, y, z]); };
  { const tz = [KZ - 0.012, KZ, KZ + 0.4, 0.9], tr = tz.map(tun), c0 = m.c; m.loft(tr, TOPS); dim(c0, 0.42); // one even shade down its sides
    m.loft([tun(KZ - 0.012), tun(KZ - 0.012).map(([x, y, z]) => [x, Math.min(y, 0.3), z])], TOPS); }
  // a black strip with fine ridges across it, where the ladder meets the box
  { const M = mat4(cx, T0(KZ) + 0.0065, KZ + 0.012, -P2 + 0.5); m.plate(M, rrect(SW * 2 - 0.01, 0.036, 0.002, 1), 0.012, RUBBER, { bevel: 0.0008 }); for (let k = 0; k < 12; k++) slab(on(M, 0, -0.0162 + k * 0.00295, 0), SW * 2 - 0.014, 0.0017, 0.0018, CAP, 0.0004); }
  { const tilt = 0.035, zc = -0.075, G = mat4(cx + 0.001, T0(zc) - 0.0045, zc, -P2 + tilt), L0 = 0.302, W = HW * 2 - 0.033; // G: x across, y forward, z up. The whole tray is one black plate; every tile on it is its own square with a joint round it
    m.plate(on(G, 0, 0, 0.0015), rrect(W, L0, 0.002, 1), 0.003, RUBBER, { bevel: 0.0005, holes: [rrect(0.062, 0.074, 0.003, 2).map(([x, y]) => [x - 0.0395, y + 0.0885])] });
    const tile = (x, y, w, h) => { const M = on(G, x, y, 0.0046); slab(on(M, 0, 0, -0.0034), w - 0.0016, h - 0.0016, 0.0034, DARK, 0.0008); return M; };
    // the gate, at the left of the tray whichever side you sit: a bare polished plate, three slots along the car, one lane across them, two screws
    { const a = 0.0033, H = 0.0285, s = 0.0185, y1 = 0.0035, hole = fillet([[-s - a, -H], [-s + a, -H], [-s + a, -y1], [-a, -y1], [-a, -H], [a, -H], [a, -y1], [s - a, -y1], [s - a, -H], [s + a, -H], [s + a, H], [s - a, H], [s - a, y1], [a, y1], [a, H], [-a, H], [-a, y1], [-s + a, y1], [-s + a, H], [-s - a, H]], 0.0031, 2), Q = on(G, -0.0395, 0.0885, 0.0062);
      { const a = m.c; m.plate(Q, rrect(0.07, 0.088, 0.004, 3), 0.0046, METAL, { bevel: 0.001, holes: [hole] }); for (let i = a; i < m.c; i++) m.x[i * 3] = clamp(0.3 + (m.p[i * 3 + 2] + 0.1635) * 5.5 + (m.p[i * 3] - cx + 0.0385) * 3, 0.05, 0.62); m.keep = (m.keep || []).concat([[a, m.c]]); } // light at one corner, dark at the other, as polished steel is { const a = m.c; m.face(on(Q, 0, 0, -0.0052), rrect(0.066, 0.08, 0.003, 1), RUBBER); dim(a, 0.96); } for (const x of [-0.0292, 0.0292]) { const N = on(Q, x, 0, 0); m.turn(N, [[0.0046, 0.0001], [0.0042, 0.0009], [0.0001, 0.0011]], CHROME, { seg: 12 }); const a = m.c; for (const q of [0.5, 0.5 + P2]) mark(on(N, 0, 0, 0.0013, 0, 0, q), 0.0056, 0.0012, RUBBER); dim(a, 0.9); }
      // the lever: a thin chromed rod with a slight crank in it, and a black ball that shines
      const foot = new THREE.Vector3(0, 0, -0.01).applyMatrix4(Q), at = (x, y, z) => [foot.x + x, foot.y + y, foot.z + z]; m.sweep([[...at(0, 0, 0), 1.1], [...at(-0.001, 0.026, -0.002), 1.1], [...at(0.004, 0.05, 0.009), 1], [...at(0.008, 0.1, 0.022), 0.95], [...at(0.013, 0.149, 0.034), 0.9]], disc(0.0037, 10), CHROME, { n: 12, up: [1, 0, 0], cap: 0 });
      const V = mat4(...at(0.0135, 0.15, 0.0345), -P2 + 0.34, 0.08); m.turn(V, [[0.0062, -0.004], [0.0066, 0.003], [0.0098, 0.0045, GLOSS], ...lin(-1.12, 1.25, 8).map((q) => [Math.cos(q) * 0.0232, 0.0245 + Math.sin(q) * 0.0232, GLOSS]), [0.0001, 0.0478, GLOSS]], CHROME, { seg: 20, hard: 44 });
      for (const x of [-0.0062, 0, 0.0062]) mark(on(V, x, 0, 0.0477 - x * x * 21), 0.0011, 0.0125, STITCH); mark(on(V, 0, 0, 0.0479), 0.0124, 0.0011, STITCH); }
    // beside it a small lamp and three little knobs, one behind the other
    { const M = tile(0.038, 0.0885, 0.081, 0.124); m.plate(on(M, 0.0, 0.034, 0.0024), rrect(0.019, 0.0165, 0.0014, 1), 0.0026, CAP, { bevel: 0.0007 }); mark(on(M, 0, 0.034, 0.0027), 0.006, 0.007, HOT); for (let k = 0; k < 3; k++) { const Q = on(M, (k - 1) * 0.0245, -0.0155, 0); slab(Q, 0.0225, 0.0225, 0.0009, CAP, 0.0004); m.turn(Q, [[0.0092, 0], [0.0088, 0.012], [0.0076, 0.0138], [0.0001, 0.0138]], DARK, { seg: 14 }); mark(on(Q, 0.001, 0.0034, 0.0141, 0, 0, -0.4), 0.0008, 0.0036, STITCH); } }
    // three round knobs in coloured rings: yellow, blue with red, red. Left of them the triangle, the green one, and the little cross that moves the mirrors. Right, beside your thigh, four flat rockers
    const ys = [-0.0005, -0.0495, -0.0985], arc = (a0, a1, r0, r1, k = 11) => [...lin(a0, a1, k).map((a) => [Math.cos(a) * r1, Math.sin(a) * r1]), ...lin(a1, a0, k).map((a) => [Math.cos(a) * r0, Math.sin(a) * r0])];
    ys.forEach((y, k) => { const M = tile(0.0095, y, 0.05, 0.049), r = 0.0142, ring = (c, a, b) => m.face(on(M, 0, 0, 0.0005), arc(a, b, r * 1.12, r * 1.34), c); if (k === 0) ring(YELLOW, 1.4, 5.4); if (k === 1) { ring(RED, 1.7, 3.6); ring(BLUE, 3.7, 6.6); } if (k === 2) ring(RED, 0, 6.27);
      m.turn(M, [[r * 1.06, 0], [r * 1.06, 0.0018], [r * 0.95, 0.0028], [r * 0.94, 0.0094], [r * 0.86, 0.0108], [r * 0.6, 0.0104], [0.0001, 0.0103]], CAP, { seg: 20 }); if (k < 2) mark(on(M, r * 0.42, r * 0.42, 0.0111, 0, 0, -0.78), 0.0013, 0.005, STITCH); });
    { const A1 = tile(-0.0405, ys[0], 0.049, 0.049), A2 = tile(-0.0405, ys[1], 0.049, 0.049), A3 = tile(-0.0405, ys[2], 0.049, 0.049), dish = (M, c) => m.turn(M, [[0.0142, 0], [0.0142, 0.0014], [0.0128, 0.0022], [0.0118, 0.0014, c], [0.0001, 0.0024, c]], CAP, { seg: 20 }); dish(A1, GLOSS); dish(A2, GREEN);
      const tri = (q, z, c, holes) => m.plate(on(A1, 0, -0.0008, z), [[0, q], [-q * 0.87, -q / 2], [q * 0.87, -q / 2]], 0.0004, c, { bevel: 0.0001, holes }); tri(0.0086, 0.0032, STITCH, [[[0, 0.0071], [-0.0062, -0.00355], [0.0062, -0.00355]]]); tri(0.0056, 0.0031, RED, [[[0, 0.0042], [-0.00365, -0.0021], [0.00365, -0.0021]]]);
      for (let k = 0; k < 4; k++) mark(on(A2, 0.0035, (k - 1.5) * 0.0028, 0.0026), 0.0065, 0.001, STITCH); m.plate(on(A2, -0.0045, 0, 0.0026), arc(-P2, P2, 0.0001, 0.0044, 6), 0.0003, STITCH, { bevel: 0.0001 });
      m.turn(A3, [[0.0158, 0], [0.0158, 0.0007], [0.0148, 0.0011], [0.0001, 0.0011]], CAP, { seg: 20 }); m.plate(on(A3, 0, 0, 0.0095), [[-1, -3], [1, -3], [1, -1], [3, -1], [3, 1], [1, 1], [1, 3], [-1, 3], [-1, 1], [-3, 1], [-3, -1], [-1, -1]].map(([a, b]) => [a * 0.0033, b * 0.0033]), 0.0085, GLOSS, { bevel: 0.0012 }); }
    const flat = (M, w, h, tip) => { mark(on(M, 0, 0, 0.0004), w, h, RUBBER); m.plate(on(M, 0, 0, 0.0044, tip), rrect(w - 0.0024, h - 0.0024, 0.0018, 1), 0.0048, CAP, { bevel: 0.0009 }); mark(on(M, 0, h * 0.22, 0.0049, tip), w * 0.34, 0.002, STITCH); };
    for (let k = 0; k < 4; k++) flat(tile(0.0575, 0.0055 - k * 0.0368, 0.043, 0.0365), 0.0335, 0.0225, k % 2 ? 0.13 : -0.13);
    // the rail with a long slot in it, on the passenger's side
    { const M = on(G, -HW + 0.0085, -0.053, 0.0128); m.plate(M, rrect(0.0135, 0.176, 0.0015, 1), 0.005, CAP, { bevel: 0.0008 }); const a = m.c; m.face(on(M, 0, 0, 0.0004), rrect(0.0055, 0.162, 0.002, 2), RUBBER); dim(a, 0.95); }
  }
  // at its end a plate across with two short slides in brown slots, and one more rocker
  { const zb = 0.071, M = mat4(cx + 0.001, T0(zb) - 0.0001, zb, -P2 + 0.035); m.plate(M, rrect(HW * 2 - 0.033, 0.047, 0.0014, 1), 0.006, DARK, { bevel: 0.0008 }); for (const [x, q] of [[-0.052, 0.007], [-0.024, -0.005]]) { const a = m.c; mark(on(M, x, 0, 0.0004), 0.0085, 0.034, SKIN); dim(a, 0.93); m.plate(on(M, x, q, 0.0056), rrect(0.0125, 0.0045, 0.001, 1), 0.0052, DARK, { bevel: 0.0008 }); } m.plate(on(M, 0.045, 0, 0.0008), rrect(0.044, 0.026, 0.002, 1), 0.001, RUBBER, { bevel: 0.0003 }); m.plate(on(M, 0.045, 0, 0.0044, 0, 0.12), rrect(0.0415, 0.0236, 0.0018, 2), 0.0048, CAP, { bevel: 0.0009 }); }
  m.sweep([[cx, T0(0.1) - 0.004, 0.103, 1], [cx, T0(0.3) + 0.0, 0.35, 1.0], [cx, T0(0.6) + 0.004, 0.85, 1.0]], fillet([[-HW - 0.002, -0.05], [HW + 0.002, -0.05], [HW + 0.001, 0.022], [-HW - 0.001, 0.022]], 0.011, 3), TOPS, { n: 3, cap: 0.007 });
  { const y = T0(0.3) + 0.0227; for (const s of [-1, 1]) m.seam(m.trace((z, k) => [cx + s * (HW - 0.012) + k, y - 0.004 * (z < 0.2 ? 0.25 : 0), z], [[0.14, 0], [0.75, 0]], 16), TOPS, { two: false, w: 0.005, lift: 0.0016 }); }

  yield;
  // ---- the doors: tan above, and out of the dash comes a thick black arm, high at the front, that dives in one long line to the rear. Carpet below it. A wide low sill with a dark plate on it
  const post = (t, s) => [s * mix(D.wb + 0.012, D.wt + 0.02, t), mix(by - 0.025, hy + 0.012, t), mix(bz + 0.02, hz + 0.02, t)];
  const belt = by + 0.045, zs = [-0.7, -0.45, -0.25, 0, 0.35, 0.7, 1.1];
  const card = (z) => fillet([[0.812, belt - 0.006], [0.803, belt, 0.003], [0.778, belt - 0.001, 0.009], [0.768, belt - 0.03, 0.02], [0.779, 0.64, 0.02], [0.777, 0.585, 0.003], [0.775, 0.581, 0.002], [0.777, 0.577, 0.003], [0.772, 0.2]], 0.006, 2, false).map(([x, y]) => [x, y, z]);
  const rows = zs.map(card), c0 = rows[5], what = (i) => { const y = (c0[i][1] + c0[i + 1][1]) / 2; return y > 0.582 ? SKIN : CARPET; };
  const SY = 0.262, HY = 0.334, sill = (z) => fillet([[0.778, SY - 0.003], [0.768, SY, 0.004], [0.66, SY - 0.006, 0.014], [0.643, SY - 0.028, 0.014], [0.637, 0.2]], 0.01, 3, false).map(([x, y]) => [x, y, z]);
  for (const s of [-1, 1]) { const flip = (r) => r.map(([x, y, z]) => [s * x, y, z]); const c0 = m.c; m.loft(rows.map(flip), what); let run = -1; for (let i = c0; i <= m.c; i++) { const low = i < m.c && m.s[i] === CARPET; if (low) m.x[i * 3] = clamp((0.6 - m.p[i * 3 + 1]) * 0.4, 0, 0.2); if (low && run < 0) run = i; if (!low && run >= 0) { m.keep = (m.keep || []).concat([[run, i]]); run = -1; } } // the carpet on the lower door keeps its light
    m.loft([-0.44, 0.3, 1.1].map((z) => flip(sill(z))), (i) => (i < 1 ? RUBBER : CARPET)); m.sweep([[s * 0.772, 0.3, -0.45, 1], [s * 0.772, 0.3, 1.1, 1]], rrect(0.018, 0.02, 0.006, 1), RUBBER, { n: 2, cap: 0 }); // the seal of the door
    { const f = skin(rows.map(flip), zs); m.seam(m.trace(f, [[-0.36, 7.2], [0.9, 7.2]], 16), SKIN, { two: false, w: 0.008 }); }
    { const M = mat4(s * 0.717, SY + 0.001, 0.12, -P2, 0, 0).multiply(mat4(0, 0, 0, 0, -s * 0.06)); m.plate(M, rrect(0.07, 0.66, 0.006, 2), 0.004, RUBBER, { bevel: 0.0014 }); } // the dark plate where shoes land
    // the arm
    { const way = [[s * 0.802, 0.64, -0.5, 1, 1.12], [s * 0.798, 0.634, -0.38, 1.04, 1.12], [s * 0.79, 0.603, -0.24, 1.06, 1.02], [s * 0.782, 0.556, -0.08, 1.06, 0.9], [s * 0.779, 0.53, 0.1, 1.04, 0.82], [s * 0.779, 0.527, 0.4, 1.04, 0.8], [s * 0.779, 0.53, 0.95, 1.04, 0.8]]; m.sweep(way, fillet([[-0.06, -0.075, 0.04], [0.06, -0.075, 0.04], [0.054, 0.07, 0.034], [-0.054, 0.07, 0.034]], 0.03, 4), TOPS, { n: 10, cap: 0.012, hard: 70 });
      // the long hollow carved in it to pull by, with a sewn lip; the catch above
      const line = [[0.7905 - 0.0585, 0.622, -0.33, 0.35], [0.7885 - 0.0605, 0.606, -0.27, 1], [0.783 - 0.061, 0.571, -0.15, 1], [0.7785 - 0.0605, 0.548, -0.05, 1], [0.778 - 0.0595, 0.538, 0.0, 0.35]].map(([x, y, z, k]) => [s * x, y, z, 1, k]); m.sweep(line, rrect(0.0085, 0.05, 0.004, 2), TOPS, { n: 9, cap: 0.002 }); const q = m.c; m.sweep(line.map(([x, y, z, a, k]) => [x - s * 0.0012, y, z + (k < 1 ? (z < -0.2 ? 0.012 : -0.012) : 0), a, k]), rrect(0.0085, 0.031, 0.004, 2), RUBBER, { n: 9, cap: 0.002 }); dim(q, 0.95);
      const K = mat4(s * 0.7745, 0.682, -0.12, 0, -s * P2); { const q = m.c; m.plate(K, rrect(0.1, 0.042, 0.012, 3), 0.004, RUBBER, { bevel: 0.0016 }); dim(q, 0.8); } m.plate(on(K, s * 0.004, 0, 0.0075, 0, -s * 0.1), rrect(0.054, 0.0125, 0.004, 2), 0.0045, GLOSS, { bevel: 0.0014 }); }
    pillar(m, [0, 0.5, 1].map((t) => post(t, s)), 0.027, 0.045, LINING, { r: 0.003, n: 3 }); pillar(m, [post(0.995, s), [s * (D.wt + 0.026), hy + 0.02, hz + 0.05], [s * (D.wt + 0.036), hy + 0.033, hz + 0.12], [s * (D.wt + 0.044), hy + 0.036, hz + 0.3]], 0.027, 0.045, LINING, { r: 0.003, n: 10 }); // ruled straight from the corner of the dash to the corner of the roof, and there turned back in a hand's width
    m.sweep([[s * (D.wt + 0.036), hy + 0.034, hz + 0.2, 1], [s * (D.wt + 0.05), hy + 0.034, hz + 0.6, 1], [s * (D.wt + 0.05), hy + 0.01, hz + 1.3, 1]], rrect(0.044, 0.038, 0.007, 2), LINING, { n: 5 });
    m.sweep([0, 0.5, 1].map((t) => { const T = clamp((-0.2 - bz - 0.02) / (hz - bz), 0, 1), q = post(T, 1); return [s * mix(0.802, q[0] + 0.006, t), mix(belt - 0.035, q[1] + 0.004, t), -0.2, 1]; }), rrect(0.016, 0.022, 0.003, 1), RUBBER, { n: 3, up: [0, 0, 1], cap: 0 }); // the black post of the small front window
    doorMirror(m, mir, s, [0.93, 0.846, -0.7], 0.15, 0.08, [0.83, belt + 0.012, -0.69], { ry: 0.28, r: 0.012, deep: 0.085, arm: S.BODY, chord: 0.034, thick: 0.009 });
    // low on the outer wall of the footwell a round plate full of small holes, in rows like the rays of a sun
    m.surf((z, y) => [s * (0.715 - 0.02 * (y > 0.4 ? 0 : 1)), y, z], [-0.68, -0.5, -0.42], [0.2, 0.42, 0.66], CARPET);
    { const M = mat4(s * 0.7085, 0.485, -0.535, 0, -s * P2), P = on(M, 0, 0, 0.0014); m.plate(P, disc(0.073, 24), 0.003, CARPET, { bevel: 0.0012 }); for (let k = 0; k < 7; k++) { const n = 20, r = 0.0135 + k * 0.0086, q = 0.0008 + k * 0.00022; for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2; m.face(on(P, Math.cos(a) * r, Math.sin(a) * r, 0.0004, 0, 0, a), [[-q * 1.3, -q], [q * 1.3, -q], [q * 1.3, q], [-q * 1.3, q]], RUBBER); } } }
  }
  // the handbrake lies along the sill beside your seat: a bright bar with a black grip
  { const x = 0.625, y = HY; m.plate(mat4(x, y, 0.2, -P2), rrect(0.046, 0.36, 0.01, 3), 0.13, TOPS, { bevel: 0.004, holes: [rrect(0.026, 0.32, 0.008, 2)] }); m.face(mat4(x, y - 0.02, 0.2, -P2), rrect(0.03, 0.32, 0.004, 1), RUBBER); // a sewn trough beside the sill
    m.sweep([[x, y - 0.012, 0.33, 1], [x, y + 0.004, 0.2, 1], [x, y + 0.016, 0.1, 1]], rrect(0.012, 0.017, 0.004, 2), TOPS, { n: 4 }); m.sweep([[x, y + 0.014, 0.12, 0.9], [x, y + 0.023, 0.06, 1.05], [x, y + 0.03, -0.01, 0.95]], disc(0.0135, 10), CAP, { n: 4, cap: 0.005 });
    for (const z of [0.42, 0.475]) { const M = mat4(x + 0.004, y + 0.001, z, -P2); m.plate(M, rrect(0.04, 0.045, 0.003, 1), 0.004, RUBBER, { bevel: 0.001 }); m.plate(on(M, 0, 0, 0.004, 0.2), rrect(0.024, 0.03, 0.003, 1), 0.004, CAP, { bevel: 0.001 }); } }

  yield;
  // ---- overhead: a tan lining stretched flat, two square visors, a square lamp, a plain square mirror
  const RW = D.wt + 0.034, roofAt = (x, z) => hy + 0.022 * (1 - (x / RW) ** 2) + 0.045 * ss(0, 0.3, z - hz) - 0.03 * ss(0.5, 1.3, z - hz);
  m.loft([-0.03, -0.012, 0.02, 0.07, 0.14, 0.24, 0.45, 0.8, 1.3].map((dz, j) => lin(-1, 1, 11).map((u) => [u * RW, roofAt(u * RW, hz + dz) + (j === 0 ? 0.014 : 0), hz + dz])), LINING);
  for (const x of [-0.33, 0.35]) { const M = mat4(x, roofAt(x, hz + 0.085), hz + 0.085, P2 - Math.atan2(roofAt(x, hz + 0.14) - roofAt(x, hz + 0.03), 0.11)), a = m.c; m.plate(on(M, 0, 0, 0.004), rrect(0.32, 0.12, 0.014, 3), 0.008, LINING, { bevel: 0.0035 }); dim(a, 0.55); }
  { const M = mat4(0.01, roofAt(0, hz + 0.09) - 0.004, hz + 0.09, P2 - 0.16); m.plate(M, rrect(0.082, 0.026, 0.004, 2), 0.008, RUBBER, { bevel: 0.0015 }); m.plate(on(M, 0, 0, 0.001), rrect(0.06, 0.015, 0.003, 2), 0.001, LINING, { bevel: 0.0004 }); }
  roomMirror(m, mir, mat4(0.085, hy - 0.016, hz - 0.045, 0.08, 0.42), 0.155, 0.05, [0.07, hy + 0.012, hz - 0.09], { r: 0.003, d: 0.02, frame: RUBBER, arm: RUBBER, edge: 0.0045 });

  yield;
  // ---- the seats: low buckets in smooth tan leather. A flat middle with one seam down it, a fat round roll along each side, one more across the front of the cushion and one across the top of the back
  const seat = [[0.392, 0.05], [0.398, 0.2], [0.388, 0.36], [0.41, 0.475], [0.53, 0.55], [0.73, 0.622], [0.89, 0.675], [0.99, 0.708]];
  const bucket = (x, own) => { const f = (t) => { const q = t * (seat.length - 1), i = Math.min(seat.length - 2, Math.floor(q)), e = q - i, s = (k) => { const p = (j) => seat[clamp(j, 0, seat.length - 1)][k]; return 0.5 * (2 * p(i) + (p(i + 1) - p(i - 1)) * e + (2 * p(i - 1) - 5 * p(i) + 4 * p(i + 1) - p(i + 2)) * e * e + (3 * p(i) - p(i - 1) - 3 * p(i + 1) + p(i + 2)) * e * e * e); }; return [s(0), s(1)]; };
    const N = (t) => { const a = f(Math.max(0, t - 0.01)), b = f(Math.min(1, t + 0.01)), l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [(b[1] - a[1]) / l, -(b[0] - a[0]) / l]; }, top = own ? 0.42 : 0.96, us = [-1, -0.5, -0.05, 0, 0.05, 0.5, 1];
    const T = lin(0.06, top, own ? 9 : 18), M = T.map((t) => { const [y, z] = f(t), [ny, nz] = N(t); return us.map((u) => { const h = 0.016 * (1 - u * u) - (Math.abs(u) < 0.01 ? 0.005 : 0) - 0.006; return [x + u * 0.155, y + ny * h, z + nz * h]; }); }); m.loft(M, SEAT, { hard: 60 });
    m.seam(m.trace((a, b) => skin(M, T)(b, 3 + (a - 3)), [[2.55, 0.09], [2.55, top - 0.02]], own ? 10 : 20), SEAT, { two: false, w: 0.005, lift: 0.0016 });
    for (const [t0, t1] of own ? [[0, 0.44]] : [[0, 0.42], [0.5, 0.97]]) for (const s of [-1, 1]) m.sweep(lin(t0, t1, 5).map((t, i, l) => { const [y, z] = f(t), [ny, nz] = N(t), h = i === 0 ? 0.012 : 0.024, k = i === 0 || i === l.length - 1 ? 0.84 : 1; return [x + s * 0.193, y + ny * h, z + nz * h, k, k]; }), fillet([[-0.046, -0.06, 0.03], [0.046, -0.06, 0.03], [0.044, 0.042, 0.04], [-0.044, 0.042, 0.04]], 0.03, 3), SEAT, { n: own ? 5 : 8, up: [0, 1, -1], cap: 0.028, hard: 80 });
    const roll = (t, h, a, b, w) => { const [y, z] = f(t), [ny, nz] = N(t); m.sweep([[x - w, y + ny * h, z + nz * h, 1], [x, y + ny * (h + 0.003), z + nz * (h + 0.003), 1.02], [x + w, y + ny * h, z + nz * h, 1]], fillet([[-a, -b], [a, -b], [a, b], [-a, b]], Math.min(a, b) * 0.98, 4), SEAT, { n: 3, up: [0, ny, nz], cap: 0.018, hard: 80 }); };
    roll(0.075, -0.006, 0.066, 0.036, 0.152); if (own) return; roll(0.925, -0.007, 0.056, 0.032, 0.146); 
    m.loft(lin(0, 0.96, 9).map((t) => { const [y, z] = f(t), [ny, nz] = N(t); return [[-0.24, 0.0], [-0.235, -0.055], [0.235, -0.055], [0.24, 0.0]].map(([u, h]) => [x + u, y + ny * h, z + nz * h]); }), TOPS); };
  bucket(-X, false); bucket(X, true);
  for (const x of [-0.128, 0.105]) { const M = mat4(x, 0.445, 0.4, -0.5); m.plate(M, rrect(0.02, 0.055, 0.004, 2), 0.012, DARK, { bevel: 0.002 }); mark(on(M, 0, 0.018, 0.0004), 0.008, 0.006, RED); } // the buckles

  yield;
  // ---- the floor in dark blue carpet, a thin cord across it, a ribbed mat under your heels and one that stands up before the passenger's feet
  m.surf((x, z) => [x, 0.2, z], lin(-0.8, 0.8, 5), lin(-0.7, 1.2, 6), CARPET); { const a = m.c; m.surf((x, y) => [x, y, -0.69 + 0.1 * (y - 0.2)], lin(-0.8, 0.8, 5), [0.2, 0.35, 0.5, 0.7], CARPET); for (let i = a; i < m.c; i++) m.x[i * 3] = 0.62; m.keep = (m.keep || []).concat([[a, m.c]]); } // the bulkhead stays in the dark
  const ribs = (M, W, H, n) => { m.plate(M, rrect(W, H, 0.012, 2), 0.006, RUBBER, { bevel: 0.0016 }); for (let k = 0; k < n; k++) slab(on(M, (k - (n - 1) / 2) * ((W - 0.02) / n), 0, 0), (W / n) * 0.45, H - 0.024, 0.004, DARK, 0.0015); };
  ribs(mat4(-0.36, 0.375, -0.585, -0.62), 0.29, 0.25, 13); m.plate(mat4(-0.36, 0.207, -0.3, -P2), rrect(0.32, 0.3, 0.014, 2), 0.006, CARPET, { bevel: 0.002 }); ribs(mat4(X, 0.209, -0.22, -P2), 0.27, 0.24, 12);
  { const q = m.c; for (const w of [[[-0.63, 0.12], [-0.6, -0.02], [-0.5, -0.1], [-0.3, -0.13], [-0.13, -0.135]], [[0.63, 0.12], [0.6, -0.01], [0.5, -0.075], [0.3, -0.095], [0.1, -0.1]]]) m.piping(m.trace((x, z) => [x, 0.2035, z], w, 12), 0.0026, STITCH, 5); dim(q, 0.82); }
  legs(m, X, -0.045, { apart: 0.148 });
  for (const [dx, w, h] of [[-0.115, 0.05, 0.058], [-0.005, 0.054, 0.058], [0.1, 0.042, 0.115]]) { const M = mat4(X + dx, 0.315, -0.43, -0.4); m.plate(M, rrect(w, h, 0.006, 3), 0.008, RUBBER, { bevel: 0.0014 }); m.sweep([[X + dx, 0.31, -0.445, 1], [X + dx, 0.44, -0.52, 1], [X + dx, 0.62, -0.645, 1]], rrect(0.018, 0.02, 0.003, 1), RUBBER, { n: 5, up: [1, 0, 0], cap: 0 }); }
  m.surf((x, t) => [x * D.wb, by - 0.035 + 0.03 * t, bz - 0.05 + 0.05 * t], lin(-1, 1, 9), [0, 1], RUBBER); // where the wipers sleep

  yield;
  const wrists = wheel(w, D), elbows = [1, -1].map((s) => new THREE.Vector3(X + s * 0.2, 0.56, 0.66));

  // the side window: both panes end on the pillar, so there is one line there and not two
  const G0 = glazing(D, belt), W0 = D.wb, onPost = (y) => post(clamp((y - by + 0.025) / (hy + 0.037 - by), 0, 1.05), 1); G0.glass[0] = pane((u, v) => { const q = u * 2 - 1, y = by + (hy - by) * v + 0.035 + 0.022 * Math.sin(Math.PI * v), p = onPost(y); return [q * p[0], y, p[2] - 0.006 - 0.045 * (1 - q * q)]; }, (u, v) => [(u * 2 - 1) * (W0 + (D.wt - W0) * v), v * G0.slope]);
  G0.glass[1] = pane((u, v) => { const y = belt + (hy + 0.03 - belt) * v, p = onPost(y), k = u ** 0.8; return [mix(p[0] + 0.004, 0.792 - (0.792 - D.wt - 0.03) * v, Math.min(1, u * 3)), y, mix(p[2] + 0.012, 0.95, k)]; }, (u, v) => [v * 0.4, u * 1.9]);

  m.bake(); w.bake({ cell: 0.008, reach: 6, strength: 0.9 });
  yield;
  const shell = m.build(); yield;
  return { shell, wheel: w.build(), screens: panelGeo(scr), mirrors: panelGeo(mir), wrists, elbows, ...G0, dash: [X, 0.79, -0.4], arm: 0.041 };
}

export default {
  look: (p) => ({
    dash: '#b0683a', mood: ['#ffd2b0', 0.07, 0.66, -0.36], thread: '#37363a',
    slots: { // one leather over everything, black plastic for what is let into it, tan seats and door tops, dark blue carpet
      [S.GLOVE]: ['#2c2622', 0.24, 0.64, FEEL.LEATHER], [SOFT]: ['#1f1f22', 0.26, 0.66, FEEL.LEATHER], [TOPS]: ['#28282b', 0.17, 0.7, FEEL.LEATHER], [SKIN]: ['#b98a52', 0.2, 0.66, FEEL.LEATHER], [SEAT]: ['#c4945a', 0.22, 0.62, FEEL.LEATHER], [CARPET]: ['#3b3e4e', 0.05, 1, FEEL.CARPET], [LINING]: ['#29282b', 0.05, 0.95, FEEL.PLAIN], [RUBBER]: ['#0b0b0c', 0.06, 0.9, FEEL.PLAIN], [GLOSS]: ['#060607', 0.2, 0.42, FEEL.PLAIN],
      [CAP]: ['#18191b', 0.18, 0.56, FEEL.PLAIN], [DARK]: ['#121315', 0.16, 0.62, FEEL.PLAIN], [CHROME]: ['#5c5f65', 0.9, 0.24, FEEL.PLAIN], [METAL]: ['#5e6167', 0.75, 0.24, FEEL.PLAIN], [YELLOW]: ['#e5c81e', 0.2, 0.6, FEEL.PLAIN], [BLUE]: ['#2f6fc4', 0.2, 0.6, FEEL.PLAIN], [GREEN]: ['#0f3325', 0.2, 0.5, FEEL.PLAIN], [RED]: ['#d0402e', 0, 1, 0, 0.5], [ACCENT]: ['#e6c820', 0.2, 0.5, FEEL.PLAIN], [STITCH]: ['#c9c6bd', 0.1, 0.8, 0],
    },
  }), build, face,
};
