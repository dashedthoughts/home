// VESPERA 12, an Italian twelve of the eighties. Drawn with a ruler: a square box over a flat face, orange figures on black, two big dials and two small ones
// between them. Tan leather wherever a hand or a knee can land, black on top so nothing shines in the glass. A thick wheel on three flat drilled spokes,
// rows of square rockers, each with its lamp, a radio with a real dial glass, and an open gate of polished steel with a thin tall lever and a black ball.
import { THREE, Parts, S, FEEL, skin, area, mat4, on, lin, ss, mix, clamp, fillet, rrect, inset, disc, panel, panels, panelGeo, screen, glazing, pane } from './kit.js';
import { chair, roomMirror, doorMirror, pillar, legs, pedals, rim } from './fittings.js';
import { hands } from './hands.js';
import { SAY } from './dials.js';

const { SOFT, GLOSS, METAL, STITCH, KNOB, LINING, RUBBER, HOT, SKIN, SEAT, CARPET, ACCENT, DARK } = S;
const TOPS = S.SUEDE, CHROME = S.A, OFFLAMP = S.B, CAP = S.CARBON; // black leather over the dash, polished steel, a lamp that is out, the caps of the switches
const X = 0.36, P2 = Math.PI / 2, DIALS = [0, 0, 640, 222], RADIO = [640, 0, 384, 112], ROWS = [[640, 114, 384, 28], [640, 144, 384, 28]], CLOCK = [640, 176, 80, 80]; // where things lie on the canvas

function build(D) {
  const m = new Parts(D.eye), w = new Parts([0, 0.34, 0.5]), scr = panels(), mir = panels(), [by, bz] = D.base, [hy, hz] = D.head;

  // ---- the dash: a flat black shelf from door to door, a black strip under its edge for the air, a sewn tan roll, a groove, then an upright tan panel with the lid of the glove box, and a
  // black kick board under that. Cut out where the box with the dials sits
  const out = (x) => 0.045 * ss(0.58, 0.8, Math.abs(x)), face0 = (z) => [[0.75, z - 0.001, 0.003], [0.746, z - 0.014, 0.002], [0.7, z - 0.016, 0.002], [0.695, z + 0.008, 0.005], [0.673, z + 0.018, 0.012], [0.65, z + 0.011, 0.008], [0.645, z - 0.004, 0.002], [0.64, z - 0.004, 0.002], [0.636, z + 0.003, 0.003], [0.545, z - 0.004, 0.008], [0.535, z - 0.026, 0.006], [0.22, z - 0.06, 0]];
  const full = (x) => { const z = -0.4 + out(x); return fillet([[by - 0.006, bz - 0.006, 0], [0.764, -0.63, 0.04], [0.77, z - 0.01, 0.007], [0.764, z, 0.004], ...face0(z)], 0.01, 2, false).map(([y, q]) => [x, y, q]); };
  const low = (x) => fillet([[by - 0.006, bz - 0.006, 0], [0.764, -0.63, 0.04], [0.765, -0.566, 0.003], [0.699, -0.562, 0.003], ...face0(-0.4).slice(3)], 0.01, 2, false).map(([y, q]) => [x, y, q]);
  const kindOf = (row) => (i) => { const y = (row[i][1] + row[i + 1][1]) / 2, z = (row[i][2] + row[i + 1][2]) / 2; return y > 0.747 || z < -0.57 ? TOPS : y > 0.699 ? DARK : y > 0.54 ? SKIN : CARPET; };
  const L = [-0.8, -0.74, -0.68, -0.6, -0.5, -0.35, -0.2, -0.05, 0.08, 0.142], left = L.map(full), right = [0.578, 0.61, 0.65, 0.7, 0.75, 0.8].map(full), dl = skin(left, L), dr = skin(right, [0.578, 0.61, 0.65, 0.7, 0.75, 0.8]);
  m.loft(left, kindOf(left[0])); m.loft([0.142, 0.29, 0.43, 0.578].map(low), kindOf(low(0.3))); m.loft(right, kindOf(right[0]));
  const at = (y) => { const r = left[5]; for (let i = r.length - 2; i > 0; i--) if (r[i][1] >= y) return i + (r[i][1] - y) / (r[i][1] - r[i + 1][1]); return 1; }, lip = at(0.7655);
  for (const [f, a, b, n] of [[dl, -0.78, -0.13, 24], [dr, 0.595, 0.785, 9]]) m.seam(m.trace(f, [[a, at(0.686)], [b, at(0.686)]], n), SKIN, { two: false, w: 0.008 });
  m.gap(m.trace((x, k) => [x, by + 0.0035 + 0.006 * k, bz + 0.085 + 0.02 * k], [[-0.62, 0], [0.62, 0]], 12), 0.011); void lip; // where the air for the glass comes out
  // the lid of the glove box: a panel of its own with round corners, standing a little proud in a dark joint, sewn along its top, with a black catch to push
  { const M = mat4(-0.36, 0.5905, -0.4005, 0.077), W = 0.42, H = 0.079; m.plate(M, rrect(W + 0.008, H + 0.008, 0.011, 4), 0.0012, RUBBER, { bevel: 0.0003 }); m.plate(on(M, 0, 0, 0.0042), rrect(W, H, 0.008, 4), 0.005, SKIN, { bevel: 0.0022 }); m.seam(m.trace((x, y) => new THREE.Vector3(x, y, 0.0043).applyMatrix4(M).toArray(), [[-W / 2 + 0.012, H / 2 - 0.009], [W / 2 - 0.012, H / 2 - 0.009]], 16), SKIN, { two: false, w: 0.007 });
    m.plate(on(M, 0, 0.016, 0.0052), rrect(0.05, 0.021, 0.003, 2), 0.0014, RUBBER, { bevel: 0.0004 }); m.key(on(M, 0, 0.016, 0.0056), 0.045, 0.0165, { slot: DARK, out: 0.0042, r: 0.002 }); }
  // air: louvres that stand out of the panel, five blades one over the other as on the tail of this car, each lying over so that its back catches the light
  const louvre = (M, W, H, n = 5) => { m.plate(on(M, 0, 0, 0.0004), rrect(W, H, 0.002, 2), 0.001, RUBBER, { bevel: 0.0003 }); m.bezel(on(M, 0, 0, 0.0004), rrect(W, H, 0.002, 2), 0.0022, 0.005, CAP, { lip: 0.001, bevel: 0.0005 }); const h = (H - 0.005) / n;
    for (let k = 0; k < n; k++) { const y = (k - (n - 1) / 2) * h, q = fillet([[-h * 0.42, 0.0062], [-h * 0.3, 0.0068], [h * 0.36, 0.0012], [h * 0.2, 0.0006]], 0.0003, 1); m.loft([-1, 1].map((a) => q.map(([b, z]) => [a * (W / 2 - 0.0024), y + b, z])), CAP, { loop: true, M, hard: 40 }); } };
  { const M = mat4(0.012, 0.7255, -0.4135), r = 0.0185; m.turn(M, [[r * 1.14, 0], [r * 1.14, 0.003], [r * 1.06, 0.0042], [r * 1.02, 0.0036], [r, 0.0012]], CHROME, { seg: 26 }); m.face(M, disc(r * 1.01, 26), GLOSS, { z: 0.0011 }); panel(scr, on(M, 0, 0, 0.0016), r * 2, r * 2, area(...CLOCK), 0, r * 0.98); } // the clock between the two in the middle
  louvre(mat4(-0.5, 0.7235, -0.4125), 0.18, 0.038); louvre(mat4(-0.265, 0.7235, -0.4125), 0.18, 0.038); for (const s of [-1, 1]) louvre(mat4(0.012 + s * 0.0695, 0.7235, -0.4125), 0.08, 0.038); louvre(mat4(0.668, 0.7235, -0.3975, 0, -0.285), 0.125, 0.038);

  // ---- the box: a deep square hood sewn in black leather, as thick as a thumb, standing out over a flat black face sunk at the back of it. Its cheeks run down into the shelf
  { const M = mat4(X, 0.7675, -0.468, -0.06), PW = 0.38, PH = 0.1318, W = PW + 0.02, H = PH + 0.012, tx = 0.024, tt = 0.014, tb = 0.009, o = rrect(W + tx * 2, H + tt + tb, 0.011, 3).map(([x, y]) => [x, y + (tt - tb) / 2]), i0 = rrect(W, H, 0.004, 3), rise = (q, z, k = 1) => q.map(([x, y]) => [x, y, z + k * (0.05 + 0.03 * clamp((y + H / 2) / H, 0, 1))]), n = 0.0065; // it stands 8 cm out at the top and 5 at the foot
    m.loft([rise(o, -0.115, 0).map(([x, y, z]) => [x, y > 0 ? y - 0.009 : y, z]), rise(o, -n), rise(inset(o, n * 0.3), -n * 0.3), rise(inset(o, n), 0), rise(inset(i0, -n * 0.8), 0), rise(inset(i0, -n * 0.22), -n * 0.26), rise(i0, -n), rise(i0, -0.004, 0)], TOPS, { loop: true, M, hard: 50 });
    { const top = (x, z) => new THREE.Vector3(x, H / 2 + tt + 0.0003, z).applyMatrix4(M).toArray(); m.seam(m.trace(top, [[-W / 2, 0.055], [W / 2, 0.055]], 20), TOPS, { two: false, w: 0.008 }); }
    m.plate(on(M, 0, 0, -0.0022), inset(i0, 0.0004), 0.002, GLOSS); panel(scr, on(M, 0, 0, -0.0012), PW, PH, area(...DIALS)); for (const a of [-1, 1]) for (const b of [-1, 1]) m.bolt(on(M, a * (W / 2 - 0.0055), b * (H / 2 - 0.0065), -0.002), 0.0022, METAL); }
  // the column: a round backed shroud in two shells with a joint between them and two screws, drawn in towards the wheel. A stalk each side out of a collar, ending in a flat paddle with a mark
  { const path = [[X, 0.566, -0.44, 1.2], [X, 0.583, -0.33, 1.12], [X, 0.5945, -0.245, 0.84], [X, 0.5975, -0.228, 0.72]]; m.sweep(path, fillet([[-0.0365, 0.0012], [0.0365, 0.0012], [0.031, 0.027], [-0.031, 0.027]], 0.016, 3), TOPS, { n: 5, cap: 0.004 }); m.sweep(path, fillet([[-0.0365, -0.0012], [-0.031, -0.031], [0.031, -0.031], [0.0365, -0.0012]], 0.017, 3), TOPS, { n: 5, cap: 0.004 }); m.sweep(path.map(([x, y, z, k]) => [x, y, z - 0.003, k * 0.95]), rrect(0.07, 0.008, 0.002, 1), RUBBER, { n: 4 });
    for (const s of [-1, 1]) { m.bolt(mat4(X + s * 0.018, 0.6175, -0.272, -P2 + 0.35), 0.0036, METAL); const Q = [X + s * 0.0285, 0.601, -0.272]; m.turn(mat4(...Q, 0, s * (P2 - 0.1)), [[0.0105, 0], [0.0105, 0.007], [0.0085, 0.0095], [0.0052, 0.0095, DARK], [0.0001, 0.0095, DARK]], TOPS, { seg: 16 });
      m.sweep([[Q[0] + s * 0.007, Q[1], Q[2], 1], [X + s * 0.075, 0.614, -0.274, 0.9], [X + s * 0.104, 0.623, -0.272, 0.9]], disc(0.0048, 8), DARK, { n: 5 }); const K = mat4(X + s * 0.123, 0.629, -0.2705, -0.12, s * 0.12, s * 0.3); m.plate(K, fillet([[-0.025, -0.0055], [0.025, -0.0085], [0.025, 0.0085], [-0.025, 0.0055]], 0.004, 3), 0.0055, DARK, { bevel: 0.0014 }); for (const k of [-1, 0, 1]) m.plate(on(K, s * 0.008 + k * 0.0055, 0, 0.0003), rrect(0.0016, 0.0085 - Math.abs(k) * 0.003, 0.0004, 1), 0.0004, STITCH, { bevel: 0.0001 }); } }

  // ---- the middle: tan flows out from under the black strip and falls in one straight plane to the plate of the gate; let into it the radio, two rows of rockers and the slides for the heat
  const cx = 0.012, KZ = -0.28, KY = 0.602, SL = 0.8056, T0 = (z) => (z < KZ ? Math.min(0.694, KY + (KZ - z) * SL) : KY - 0.23 * Math.min(z - KZ, 0.2) - 0.042 * ss(-0.082, 0.04, z) - 0.04 * ss(0.04, 0.4, z)), F = mat4(cx, KY + 0.0496 + 0.0026, KZ - 0.0616 + 0.0021, -Math.atan2(1, SL)); m.plate(F, rrect(0.224, 0.146, 0.005, 3), 0.007, DARK, { bevel: 0.0012 });
  { const M = on(F, 0, 0.0395, 0.0026); m.plate(M, rrect(0.22, 0.06, 0.003, 2), 0.004, DARK, { bevel: 0.0012 }); screen(m, scr, on(M, 0.0, 0.0, 0.0018), 0.17, 0.0496, area(...RADIO), { t: 0.0018, d: 0.003, r: 0.0015, frame: CHROME }); // a set of the time: glass in the middle, a round knob at each end
    for (const s of [-1, 1]) { m.turn(on(M, s * 0.0985, 0.005, 0), [[0.0112, 0], [0.0112, 0.0015], [0.0104, 0.0025]], CHROME, { seg: 20 }); m.knob(on(M, s * 0.0985, 0.005, 0.0015), 0.0086, 0.0135, { side: DARK, cap: CHROME, mark: KNOB, turn: s * 0.8, seg: 20 }); m.key(on(M, s * 0.0985, -0.0185, 0), 0.017, 0.0075, { slot: DARK, out: 0.0018, r: 0.001 }); } }
  // a rocker: a square cap that lies over to one side in its frame, a small lamp in its upper half
  const rocker = (M, down, lamp) => { const a = 0.0262, h = 0.0225; m.plate(M, rrect(a, h, 0.0018, 2), 0.002, RUBBER, { bevel: 0.0004 }); m.bezel(on(M, 0, 0, 0.0012), rrect(a, h, 0.0018, 2), 0.0012, 0.0024, DARK, { lip: 0.0012, bevel: 0.0003 }); const Q = on(M, 0, 0, 0.0035, down ? 0.2 : -0.2); m.plate(Q, rrect(a - 0.0036, h - 0.0036, 0.0014, 2), 0.005, CAP, { bevel: 0.0007 }); m.plate(on(Q, 0, 0.0042, 0.0003), rrect(0.0125, 0.0036, 0.0008, 1), 0.0006, lamp, { bevel: 0.0002 }); };
  ROWS.forEach((r, j) => { const y = 0.0035 - j * 0.0355; panel(scr, on(F, 0, y - 0.0005, 0.0006), 0.216, 0.0086, area(...r)); for (let k = 0; k < 6; k++) rocker(on(F, (k - 2.5) * 0.036, y - 0.0162, 0.0006), [1, 0, 0, 1, 0, 0, 0, 1, 0, 0, 1, 0][j * 6 + k], [KNOB, OFFLAMP, OFFLAMP, KNOB, OFFLAMP, OFFLAMP, OFFLAMP, KNOB, OFFLAMP, OFFLAMP, HOT, OFFLAMP][j * 6 + k]); });
  for (let k = 0; k < 2; k++) { const y = -0.0675; if (!k) m.plate(on(F, 0, y, 0.0004), rrect(0.2, 0.0032, 0.0012, 1), 0.0006, RUBBER, { bevel: 0.0002 }); m.plate(on(F, [-0.045, 0.06][k], y, 0.0066), rrect(0.013, 0.0072, 0.0012, 2), 0.006, CHROME, { bevel: 0.0008 }); }

  // ---- the tunnel: tan, wide and square, a black plate on its back with the open gate in it
  const wide = (z) => mix(0.127, 0.1, ss(-0.3, -0.09, z)), tun = (z) => { const W = wide(z), t = T0(z); return fillet([[-W - 0.03, 0.2], [-W - 0.014, t - 0.05, 0.02], [-W, t, 0.013], [W, t, 0.013], [W + 0.014, t - 0.05, 0.02], [W + 0.03, 0.2]], 0.01, 3, false).map(([x, y]) => [cx + x, y, z]); }, tz = [-0.46, -0.4, -0.392, -0.345, -0.286, -0.274, -0.18, -0.085, -0.05, -0.02, 0.01, 0.05, 0.24, 0.4, 0.9], tr = tz.map(tun); m.loft(tr, SKIN);
  { const f = skin(tr, tz), n = tr[0].length; for (const i of [5.2, n - 6.2]) m.seam(m.trace((z, k) => f(z, i + k), [[-0.4, 0], [0.85, 0]], 34), SKIN, { two: true, w: 0.01 }); }
  { const zg = -0.181, tilt = Math.atan(0.23), G = mat4(cx, T0(zg) + 0.0055, zg, -P2 + tilt), g0 = 0.0375; m.contact(on(G, 0, 0, -0.004), rrect(0.176, 0.192, 0.006, 3), SKIN, 0.012, 0.8); m.plate(on(G, 0, 0, -0.001), rrect(0.176, 0.192, 0.006, 3), 0.007, DARK, { bevel: 0.0012, holes: [rrect(0.088, 0.1, 0.004, 2).map(([x, y]) => [x, y + g0])] }); // it leans to you, and the gate is at its front, where you can see it past your own arm
    // the gate: polished steel, three slots and the lane that joins them, dark below
    const a = 0.0048, H = 0.0345, s = 0.0245, y1 = 0.0052, hole = fillet([[-s - a, -H], [-s + a, -H], [-s + a, -y1], [-a, -y1], [-a, -H], [a, -H], [a, -y1], [s - a, -y1], [s - a, -H], [s + a, -H], [s + a, H], [s - a, H], [s - a, y1], [a, y1], [a, H], [-a, H], [-a, y1], [-s + a, y1], [-s + a, H], [-s - a, H]], 0.0022, 2), Q = on(G, 0, g0, 0.0014);
    m.plate(Q, rrect(0.094, 0.106, 0.005, 3), 0.0042, CHROME, { bevel: 0.001, holes: [hole] }); m.plate(on(G, 0, g0, -0.0032), rrect(0.09, 0.102, 0.003, 1), 0.001, RUBBER, { bevel: 0.0003 }); for (const i of [-1, 1]) for (const j of [-1, 1]) m.bolt(on(Q, i * 0.0405, j * 0.0465, 0), 0.0032, METAL);
    // the lever: thin, tall, leaning to you, and a black ball
    const V = on(G, 0, g0, -0.01, 0.2, 0.05); m.turn(V, [[0.0052, 0], [0.0046, 0.02], [0.0043, 0.092], [0.0062, 0.0935], [0.0062, 0.1], [0.0085, 0.102, DARK], ...lin(-1.12, 1.25, 9).map((q) => [Math.cos(q) * 0.0208, 0.1205 + Math.sin(q) * 0.0208, DARK]), [0.0068, 0.1405, CHROME], [0.0001, 0.1407, CHROME]], CHROME, { seg: 24, hard: 44 });
    for (const k of [0, 1, 2]) rocker(on(G, (k - 1) * 0.036, -0.0365, 0.0002), k === 1, k === 1 ? KNOB : OFFLAMP); // three more behind it, for the windows and the lamps that lift
    { const M = on(G, 0, -0.0715, 0); m.turn(on(M, 0.045, 0, 0), [[0.0125, 0], [0.0125, 0.002], [0.0105, 0.0032], [0.01, 0.0014, RUBBER], [0.0001, 0.0014, RUBBER]], CHROME, { seg: 20 }); m.turn(on(M, 0.045, 0, 0.0014), [[0.0055, 0], [0.0052, 0.012], [0.0088, 0.0135], [0.0088, 0.018], [0.0001, 0.019]], DARK, { seg: 14 }); m.plate(on(M, -0.022, 0, 0.0006), rrect(0.075, 0.026, 0.002, 2), 0.001, RUBBER, { bevel: 0.0003 }); for (let k = 0; k < 6; k++) m.plate(on(M, -0.05 + k * 0.0112, 0, 0.0014), rrect(0.0034, 0.021, 0.0008, 1), 0.0014, DARK, { bevel: 0.0004 }); } } // a lighter and an ash tray, as they all had
  m.sweep([[cx - 0.01, T0(0.3) - 0.014, 0.27, 1], [cx - 0.01, T0(0.4) + 0.006, 0.42, 1.03], [cx - 0.01, T0(0.6) + 0.01, 0.8, 1.03]], fillet([[-0.075, -0.034], [0.075, -0.034], [0.07, 0.016], [-0.07, 0.016]], 0.012, 3), SKIN, { n: 7, cap: 0.006 });

  // ---- the doors: a black ledge, tan below it with three long pleats, a square rest for the arm. Inside them the sill, tall and as wide as a hand
  const post = (t, s) => [s * mix(D.wb + 0.012, D.wt + 0.02, t), mix(by - 0.025, hy + 0.012, t), mix(bz + 0.02, hz + 0.02, t)];
  const belt = by + 0.045, zs = [-0.66, -0.52, -0.4, -0.3, -0.2, -0.08, 0.1, 0.3, 0.7, 1.1];
  const card = (z) => { const a = 0.05 * ss(-0.36, -0.26, z), pl = [0.695, 0.668, 0.641].flatMap((y) => [[0.7715, y + 0.0025, 0.002], [0.775, y, 0.001], [0.7715, y - 0.0025, 0.002]]); return fillet([[0.812, belt - 0.006], [0.803, belt, 0.003], [0.754, belt - 0.002, 0.006], [0.75, belt - 0.034, 0.005], [0.771, belt - 0.042, 0.003], ...pl, [0.771, 0.618, 0.004], [0.771 - a, 0.612, 0.006], [0.768 - a, 0.572, 0.008], [0.774, 0.556, 0.006], [0.774, 0.44, 0.006], [0.764, 0.2]], 0.006, 2, false).map(([x, y]) => [x, y, z]); };
  const rows = zs.map(card), c0 = rows[5], what = (i) => { const y = (c0[i][1] + c0[i + 1][1]) / 2; return y > belt - 0.036 ? TOPS : y > 0.44 ? SKIN : CARPET; };
  const sill = (z) => fillet([[0.772, 0.47], [0.764, 0.472, 0.006], [0.652, 0.464, 0.014], [0.634, 0.44, 0.014], [0.626, 0.2]], 0.01, 3, false).map(([x, y]) => [x, y, z]);
  for (const s of [-1, 1]) { const flip = (r) => r.map(([x, y, z]) => [s * x, y, z]); m.loft(rows.map(flip), what); m.loft([-0.5, -0.3, 0, 0.3, 0.7, 1.1].map((z) => flip(sill(z))), (i) => (sill(0)[i][1] > 0.43 ? SKIN : CARPET));
    for (let k = 0; k < 4; k++) m.plate(mat4(s * (0.675 + k * 0.022), 0.4668 + k * 0.0014, -0.02, -P2, 0, 0).multiply(mat4(0, 0, 0, 0, -s * 0.06)), rrect(0.0065, 0.44, 0.002, 1), 0.0016, CHROME, { bevel: 0.0005 }); // four steel strips where shoes land
    { const f = skin(rows.map(flip), zs); void f; m.sweep([[s * 0.79, 0.722, -0.335, 1], [s * 0.738, 0.72, -0.312, 1], [s * 0.735, 0.712, -0.2, 1], [s * 0.738, 0.704, -0.1, 1], [s * 0.79, 0.7, -0.076, 1]], rrect(0.0075, 0.02, 0.003, 2), TOPS, { n: 12, up: [0, 1, 0] }); } // the pull: a strap of black leather
    { const M = mat4(s * 0.7705, 0.655, -0.42, 0, -s * P2); m.plate(M, rrect(0.066, 0.036, 0.003, 2), 0.004, DARK, { bevel: 0.001 }); m.plate(on(M, -s * 0.006, 0, 0.006, 0, s * 0.12), rrect(0.046, 0.013, 0.003, 2), 0.004, CHROME, { bevel: 0.0012 }); } // the catch
    { const M = mat4(s * 0.7735, 0.505, -0.36, 0, -s * P2); m.plate(M, rrect(0.12, 0.088, 0.006, 3), 0.003, DARK, { bevel: 0.001 }); for (let k = 0; k < 9; k++) m.plate(on(M, 0, -0.034 + k * 0.0085, 0.002), rrect(0.104, 0.0034, 0.001, 1), 0.002, RUBBER, { bevel: 0.0005 }); } // a square loudspeaker
    for (const k of [0, 1]) rocker(mat4(s * 0.742, 0.6135, -0.12 + k * 0.034, -P2, 0, 0), k, OFFLAMP);
    pillar(m, [0, 0.5, 1].map((t) => post(t, s)), 0.0185, 0.04, SOFT, { r: 0.003, n: 3 }); pillar(m, [post(0.995, s), [s * (D.wt + 0.026), hy + 0.02, hz + 0.05], [s * (D.wt + 0.036), hy + 0.033, hz + 0.12], [s * (D.wt + 0.044), hy + 0.036, hz + 0.3]], 0.0185, 0.04, SOFT, { r: 0.003, n: 10 }); // ruled straight from the corner of the dash to the corner of the roof, and there turned back in a hand's width
    m.sweep([[s * (D.wt + 0.036), hy + 0.034, hz + 0.2, 1], [s * (D.wt + 0.05), hy + 0.034, hz + 0.6, 1], [s * (D.wt + 0.05), hy + 0.01, hz + 1.3, 1]], rrect(0.044, 0.038, 0.007, 2), SOFT, { n: 5 });
    doorMirror(m, mir, s, [0.945, 0.852, -0.7], 0.15, 0.08, [0.8, belt - 0.01, -0.66], { ry: 0.28, r: 0.012, deep: 0.085, arm: S.BODY, chord: 0.018, thick: 0.013 });
  }

  // ---- overhead: a tan lining stretched flat, two square visors, a square lamp, a plain square mirror
  const RW = D.wt + 0.034, roofAt = (x, z) => hy + 0.022 * (1 - (x / RW) ** 2) + 0.045 * ss(0, 0.3, z - hz) - 0.03 * ss(0.5, 1.3, z - hz);
  m.loft([-0.03, -0.012, 0.02, 0.07, 0.14, 0.24, 0.45, 0.8, 1.3].map((dz, j) => lin(-1, 1, 13).map((u) => [u * RW, roofAt(u * RW, hz + dz) + (j === 0 ? 0.014 : 0), hz + dz])), LINING);
  for (const x of [-0.33, 0.35]) { const M = mat4(x, roofAt(x, hz + 0.085) - 0.004, hz + 0.085, P2 - 0.2); m.plate(M, rrect(0.3, 0.115, 0.007, 3), 0.008, LINING, { bevel: 0.002 }); }
  { const M = mat4(0.01, roofAt(0, hz + 0.09) - 0.004, hz + 0.09, P2 - 0.16); m.plate(M, rrect(0.075, 0.05, 0.004, 2), 0.008, DARK, { bevel: 0.0015 }); m.plate(on(M, 0, 0, 0.001), rrect(0.058, 0.032, 0.003, 2), 0.001, OFFLAMP, { bevel: 0.0004 }); }
  roomMirror(m, mir, mat4(0.06, hy - 0.044, hz - 0.15, 0.08, 0.42), 0.182, 0.048, [0.125, hy + 0.03, hz + 0.0], { r: 0.005, d: 0.016, frame: DARK });

  // ---- seats in tan with a ribbed middle, the floor, the legs
  const seat = [[0.4, 0.02, 0.2, 0.04, 0.05], [0.425, 0.1, 0.225, 0.062, 0.07], [0.4, 0.3, 0.235, 0.075, 0.08], [0.41, 0.46, 0.235, 0.085, 0.07], [0.56, 0.575, 0.23, 0.09, 0.05], [0.76, 0.65, 0.23, 0.085, 0.045], [0.9, 0.7, 0.19, 0.045, 0.04], [0.98, 0.73, 0.13, 0.02, 0.04], [1.05, 0.75, 0.11, 0.012, 0.035]];
  chair(m, -X, seat, { n: 20, shell: SKIN }); chair(m, X, seat, { to: 0.32, n: 7, sew: false, shell: SKIN });
  m.surf((x, z) => [x, 0.2, z], lin(-0.8, 0.8, 7), lin(-0.5, 1.2, 6), CARPET); m.surf((x, y) => [x, y, -0.462 - 0.05 * (0.6 - y)], lin(-0.8, 0.8, 7), [0.2, 0.35, 0.5, 0.62], CARPET); m.plate(mat4(X, 0.206, 0.02, -P2), rrect(0.36, 0.5, 0.03, 3), 0.006, SKIN, { bevel: 0.002 });
  legs(m, X, -0.045, { apart: 0.148 }); pedals(m, X, 0.31, -0.4);
  m.surf((x, t) => [x * D.wb, by - 0.035 + 0.03 * t, bz - 0.05 + 0.05 * t], lin(-1, 1, 9), [0, 1], RUBBER); // where the wipers sleep

  // ---- the wheel: round and thick, black leather, three flat black spokes with holes in them, a broad flat boss. Local: z faces the driver, y is up the wheel
  const R = D.rim, r = 0.0152, deep = 0.03;
  rim(w, (a) => [Math.cos(a) * R, Math.sin(a) * R, 1 + 0.07 * Math.max(0, Math.cos(2 * (a > Math.PI ? 2 * Math.PI - a : a) - 0.5)) ** 4], disc(r, 14), SOFT, { n: 62, hard: 180 });
  { const inner = (a, k) => { const q = Math.PI * 0.82 + k * 0.12, e = r * 1.01; return [Math.cos(a) * (R + Math.cos(q) * e), Math.sin(a) * (R + Math.cos(q) * e), Math.sin(q) * e]; }; for (const [a, b, n] of [[0.17, Math.PI - 0.17, 32], [Math.PI + 0.17, Math.PI * 1.5 - 0.15, 16], [Math.PI * 1.5 + 0.15, Math.PI * 2 - 0.17, 16]]) w.seam(w.trace(inner, [[a, 0], [b, 0]], n), SOFT, { two: false, w: 0.008, lift: 0.0012 }); }
  const Ln = Math.hypot(R - 0.05, deep), slope = Math.atan2(deep - 0.002, R - 0.05), o = fillet([[-0.014, -0.03], [0.022, -0.0235], [Ln * 0.6, -0.0165], [Ln - 0.004, -0.0235], [Ln - 0.004, 0.0235], [Ln * 0.6, 0.0165], [0.022, 0.0235], [-0.014, 0.03]], 0.012, 3), holes = [[0.034, 0.0105], [0.064, 0.0088], [0.0905, 0.0074]].map(([x, q]) => disc(q, 16).map(([a, b]) => [a + x, b]));
  for (const a of [0, Math.PI, -P2]) { const M = mat4(0, 0, 0, 0, 0, a).multiply(mat4(0.05, 0, -deep, 0, -slope)); w.plate(M, o, 0.0045, CHROME, { bevel: 0.0011, top: DARK, holes }); }
  w.turn(mat4(0, 0, -deep), [[0.038, -0.05], [0.042, -0.02], [0.054, -0.006, DARK], [0.0565, 0.001, DARK], [0.0555, 0.0036, DARK], [0.0375, 0.0036, DARK], [0.037, 0.0068, CHROME], [0.0355, 0.0082, CHROME], [0.0338, 0.0082, CHROME], [0.0332, 0.0064, RUBBER], [0.03, 0.0098, SOFT], [0.014, 0.0124, SOFT], [0.0001, 0.0127, SOFT]], SOFT, { seg: 32, hard: 34 });
  for (let k = 0; k < 6; k++) { const a = (k + 0.5) * (Math.PI / 3); w.bolt(mat4(Math.cos(a) * 0.0465, Math.sin(a) * 0.0465, -deep + 0.0036), 0.0042, METAL); }
  for (let k = 0; k < 5; k++) w.plate(mat4(0.0012 * (k - 2), (2 - k) * 0.0052, -deep + 0.0128), rrect(0.026 - Math.abs(k - 2) * 0.0036, 0.002, 0.0007, 1), 0.0014, ACCENT, { bevel: 0.0003 }); // our own mark: five blades, like the ones in the door
  const wrists = hands(w, R, { r, grip: 0.22 }), elbows = [1, -1].map((s) => new THREE.Vector3(X + s * 0.29, 0.562, 0.3)); void STITCH; void SEAT;

  // the side window: both panes end on the pillar, so there is one line there and not two
  const G0 = glazing(D, belt), W0 = D.wb, onPost = (y) => post(clamp((y - by + 0.025) / (hy + 0.037 - by), 0, 1.05), 1); G0.glass[0] = pane((u, v) => { const q = u * 2 - 1, y = by + (hy - by) * v + 0.035 + 0.022 * Math.sin(Math.PI * v), p = onPost(y); return [q * p[0], y, p[2] - 0.006 - 0.045 * (1 - q * q)]; }, (u, v) => [(u * 2 - 1) * (W0 + (D.wt - W0) * v), v * G0.slope]);
  G0.glass[1] = pane((u, v) => { const y = belt + (hy + 0.03 - belt) * v, p = onPost(y), k = u ** 0.8; return [mix(p[0] + 0.004, 0.792 - (0.792 - D.wt - 0.03) * v, Math.min(1, u * 3)), y, mix(p[2] + 0.012, 0.95, k)]; }, (u, v) => [v * 0.4, u * 1.9]);

  m.bake(); w.bake({ cell: 0.008, reach: 6, strength: 0.9 });
  return { shell: m.build(), wheel: w.build(), screens: panelGeo(scr), mirrors: panelGeo(mir), wrists, elbows, ...G0, dash: [X, 0.79, -0.4], arm: 0.046 };
}

// ---------------------------------------------------------------- the face: orange on black. Speed on the left, revs on the right, the bottle and the tyres between, and the speed in figures over them
const INK = '#ff8f24', PALE = '#ffd3a0', DIM = 'rgba(255,143,36,.16)', NEEDLE = '#ff4a1c', A0 = Math.PI * 0.75, SP = Math.PI * 1.5;
function dial(ui, x, y, r, v, n, sub, lab, { red = 1, ring = 'rgba(255,170,90,.3)', size = 27 } = {}) {
  const { g, T, arc, line, needle } = ui; g.fillStyle = '#0a0705'; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); arc(x, y, r - 1.5, 0, 7, 3, ring); if (red < 1) arc(x, y, r - 11, A0 + SP * red, A0 + SP, 12, '#e0261a');
  for (let i = 0; i <= n * sub; i++) { const a = A0 + (SP * i) / (n * sub), big = i % sub === 0, c = Math.cos(a), s = Math.sin(a), l = big ? 21 : 11; line(x + c * (r - 7), y + s * (r - 7), x + c * (r - 7 - l), y + s * (r - 7 - l), big ? 5 : 2.4, INK); if (big) T(String(lab(i / sub)), x + c * (r - 44), y + s * (r - 42), size, i / (n * sub) > red ? '#ff6a50' : INK, 'center', 700); }
  needle(x, y, r - 15, A0 + SP * ui.clamp(v, 0, 1.02), NEEDLE, 7, 22); g.fillStyle = '#1c1512'; g.beginPath(); g.arc(x, y, 17, 0, 7); g.fill(); arc(x, y, 17, 0, 7, 2, '#4a3524');
}
function face(ui, d) {
  const { g, T, arc, box, line, needle, hot, clamp } = ui, v = clamp(d.rpm, 0, 1.02), now = hot(d), blue = now && now !== '#ff2a30', km = d.unit !== 'mph'; box(0, 0, 1024, 256, '#070504');
  // the two big ones. The rim of the rev counter lights up when it is time
  if (now) box(DIALS[0] + 318, 0, 322, 222, blue ? '#0a2a38' : '#330a06');
  dial(ui, 110, 111, 107, d.speed / (km ? 320 : 200), km ? 4 : 5, 4, (i) => i * (km ? 80 : 40), { size: 31 }); T(d.unit, 110, 186, 24, PALE, 'center', 600);
  dial(ui, 530, 111, 107, v, 8, 4, (i) => i, { red: 0.88, ring: now || undefined, size: 32 }); if (now) arc(530, 111, 103, 0, 7, 9, now); box(502, 160, 56, 58, '#070504'); T(String(d.gear), 530, 191, 64, now ? '#ffffff' : PALE, 'center', 700);
  // two small ones between them
  [['NITROUS', d.nos, 270, d.nosOn ? '#ffffff' : '#62cdff'], ['TYRES', d.tyre, 370, d.tyre > 0.85 ? '#ff4a3a' : d.tyre < 0.3 ? '#7db4ff' : '#8fe08a']].forEach(([name, k, x, col]) => { const y = 146, q = 40, a = Math.PI * 0.8, s = Math.PI * 1.4; g.fillStyle = '#0a0705'; g.beginPath(); g.arc(x, y, q, 0, 7); g.fill(); arc(x, y, q - 1, 0, 7, 2, 'rgba(255,170,90,.3)'); arc(x, y, q - 8, a, a + s, 7, DIM); arc(x, y, q - 8, a, a + s * clamp(k, 0.01, 1), 7, col); for (let i = 0; i <= 4; i++) { const c = Math.cos(a + (s * i) / 4), e = Math.sin(a + (s * i) / 4); line(x + c * (q - 13), y + e * (q - 13), x + c * (q - 21), y + e * (q - 21), 3, INK); } needle(x, y, q - 13, a + s * clamp(k, 0, 1), NEEDLE, 5, 8); T(name, x, 97, 19, PALE, 'center', 700); });
  // the speed in figures, as big as there is room for, and the word that says when
  g.strokeStyle = 'rgba(255,170,90,.34)'; g.lineWidth = 2.5; g.strokeRect(224, 3, 192, 82); box(226, 5, 188, 78, now ? (blue ? '#0c3a4c' : '#450d08') : '#120a05'); T(String(d.speed), 320, 48, 104, now ? '#ffffff' : '#ff9c34', 'center', 700);
  // the radio: a glass with a scale on it, the name, what it does, and the bars
  { const [x, y, W, H] = RADIO, name = d.track || 'Radio', lv = d.levels, n = 16, x1 = x + 194; box(x, y, W, H, '#140a03'); g.font = `700 48px ${ui.F}`; const k = Math.min(1, (W - 24) / g.measureText(name).width); T(name, x + 12, y + 25, 46 * k, '#ffab48', 'left', 700); line(x + 12, y + 50, x + W - 12, y + 50, 2, 'rgba(255,143,36,.4)'); for (let i = 0; i <= 24; i++) line(x + 12 + i * 15, y + 50, x + 12 + i * 15, y + (i % 4 ? 46 : 43), 2, 'rgba(255,143,36,.55)');
    g.font = `600 25px ${ui.F}`; const say = SAY[d.radio] || SAY.off, s = Math.min(1, 174 / g.measureText(say).width); T(say, x + 12, y + 82, 25 * s, PALE, 'left', 600); for (let i = 0; i < n; i++) { const q = lv ? lv[Math.floor((i / n) * lv.length)] : 0, c = Math.max(1, Math.round(q * 7)); for (let j = 0; j < 7; j++) box(x1 + i * 11.2, y + 101 - j * 7, 8.6, 5, j < c ? (j > 5 ? '#ff4a1c' : '#ffab48') : DIM); } }
  ROWS.forEach(([x, y, W, H], j) => { box(x, y, W, H, '#17181a'); [['FAN', 'WIPE', 'FOG', 'LAMP', 'COLD', 'HORN'], ['ROOF', 'GLASS', 'PUMP', 'CLOCK', 'STOP', 'PARK']][j].forEach((q, i) => T(q, x + W * (i + 0.5) / 6, y + 15, 22, '#c9b9a4', 'center', 700)); });
  // the clock tells the time where you are
  { const [x, y] = CLOCK, X0 = x + 40, Y0 = y + 40, t = new Date(), n = t.getMinutes() / 60, h = (t.getHours() % 12) / 12 + n / 12; box(...CLOCK, '#0a0705'); for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; line(X0 + Math.cos(a) * 36, Y0 + Math.sin(a) * 36, X0 + Math.cos(a) * (i % 3 ? 30 : 25), Y0 + Math.sin(a) * (i % 3 ? 30 : 25), i % 3 ? 2.5 : 5, INK); } needle(X0, Y0, 18, h * Math.PI * 2 - P2, PALE, 5, 4); needle(X0, Y0, 29, n * Math.PI * 2 - P2, PALE, 3.5, 5); }
}

export default {
  look: (p) => ({
    dash: '#ff9a44', mood: ['#ffb27a', 0.35, 0.7, -0.39], thread: '#d9b98a',
    slots: {
      [S.GLOVE]: ['#2c2622', 0.24, 0.64, FEEL.LEATHER], [SOFT]: ['#222124', 0.34, 0.58, FEEL.LEATHER], [TOPS]: ['#211f1e', 0.22, 0.74, FEEL.LEATHER], [SKIN]: ['#b2936c', 0.32, 0.56, FEEL.LEATHER], [SEAT]: ['#987a55', 0.26, 0.62, FEEL.PERF], [CARPET]: ['#54412f', 0.05, 1, FEEL.CARPET], [LINING]: ['#7c7058', 0.06, 1, FEEL.SUEDE],
      [CAP]: ['#54545b', 0.45, 0.4, FEEL.PLAIN], [DARK]: ['#1b1b1f', 0.6, 0.36, FEEL.PLAIN], [CHROME]: ['#c3c6cb', 1, 0.16, FEEL.PLAIN], [METAL]: ['#8f9299', 0.9, 0.32, FEEL.PLAIN], [OFFLAMP]: ['#7a4a26', 0.4, 0.3, FEEL.PLAIN], [KNOB]: ['#ff9a34', 0, 1, 0, 0.85], [ACCENT]: ['#ff8a24', 0.3, 0.5, 0, 0.5], [S.LED]: ['#ff8a24', 0, 1, 0, 0.5], [STITCH]: [new THREE.Color(p.line || '#8ff2ff').multiplyScalar(0.5), 0.1, 0.8, 0],
    },
  }), build, face,
};
