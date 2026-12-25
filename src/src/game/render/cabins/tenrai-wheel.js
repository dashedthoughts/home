// TENRAI HX, everything the driver holds and reads: the squared wheel with its keys on short wings of carbon and its lamps in the top of the rim, the long
// paddles behind it, the hood with one round dial between two screens, and what is drawn on them. The cabin itself is in tenrai.js.
//   wheel(w, D) draws into the turning mesh, column(m, D) and cluster(m, scr, D) into the car, face(ui, d) on the canvas. LABELS = three squares of the canvas for the caps on the bridge
import { THREE, Parts, S, curve, area, mat4, on, lin, ss, mix, clamp, fillet, rrect, disc, inset } from './kit.js';
import { SAY } from './dials.js';

const { SOFT, SUEDE, GLOSS, METAL, CARBON, KNOB, LINING, RUBBER, HOT, DARK, A, B } = S;
/** what this file asks for beyond the shared slots: the yellow of the boss, and A, a carbon whose weave can be read from an arm's length. look() of the cabin takes PAINT in */
const SUN = S.CARPET;
export const PAINT = { [SUN]: ['#f7bd08', 0.35, 0.34, 0], [B]: ['#cc121c', 0.2, 0.3, 0], [SOFT]: ['#26272b', 0.2, 0.62, 0], [A]: ['#101114', 0.19, 0.03, 3] }, GLOW = '#ffdca0';

const both = (h) => [...h, ...[...h].reverse().map(([x, ...q]) => [-x, ...q])]; // the right half of an outline, from the bottom up, and its mirror image
/** a round line through points, n of them evenly spread. The right half from the top down: its mirror image closes it */
const round = (h, n) => { const p = [...h, ...h.slice(1, -1).reverse().map(([x, y]) => [-x, y])].map(([x, y]) => new THREE.Vector3(x, y, 0)); return new THREE.CatmullRomCurve3(p, true, 'centripetal').getSpacedPoints(n).slice(0, n).map((v) => [v.x, v.y]).reverse(); };
const flip = (o, s) => (s > 0 ? o : o.map(([x, ...q]) => [-x, ...q]).reverse());

// ---- letters cut from strokes, for words a few millimetres high. Each stroke = x0 y0 x1 y1 on a field 4 wide and 6 high
const ABC = { A: '0026 2640 1232', B: '0006 0636 3645 4544 4433 0333 3342 4241 4130 3000', C: '4536 3616 1605 0501 0110 1030 3041', E: '4606 0600 0040 0333', F: '4606 0600 0333', G: '4536 3616 1605 0501 0110 1030 3041 4143 4323', I: '2026', N: '0006 0640 4046', O: '4536 3616 1605 0501 0110 1030 3041 4145', P: '0006 0636 3645 4544 4433 3303', R: '0006 0636 3645 4544 4433 3303 2340', S: '4536 3616 1605 0504 0413 1333 3342 4241 4130 3010 1001', T: '0646 2620', W: '0610 1024 2430 3046', 0: '0006 0646 4640 4000', '-': '0343' };
function ink(m, M, text, h, slot, wd = h * 0.17) { const k = h / 6, step = 5.4 * k, x0 = -((text.length - 1) * step) / 2 - 2 * k; [...text].forEach((c, n) => { for (const q of (ABC[c] || '').split(' ')) { if (!q) continue; const [a, b, e, f] = [...q].map((v) => v * k), l = Math.hypot(e - a, f - b) || 1, ux = ((e - a) / l) * wd * 0.5, uy = ((f - b) / l) * wd * 0.5, X = x0 + n * step, Y = -3 * k; m.face(M, [[X + a - ux + uy, Y + b - uy - ux], [X + e + ux + uy, Y + f + uy - ux], [X + e + ux - uy, Y + f + uy + ux], [X + a - ux - uy, Y + b - uy + ux]], slot); } }); }
const stroke = (m, M, a, b, wd, slot) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = ((b[0] - a[0]) / l) * wd * 0.5, uy = ((b[1] - a[1]) / l) * wd * 0.5; m.face(M, [[a[0] + uy, a[1] - ux], [b[0] + uy, b[1] - ux], [b[0] - uy, b[1] + ux], [a[0] - uy, a[1] + ux]], slot); };

// ---------------------------------------------------------------- the hands: closed gloves. The bar runs along y through 0, +x is outside, +z faces the driver
function grip(m, M, r) {
  const { GLOVE, ARMOUR, STITCH } = S, h = new Parts();
  h.tube([[0.07, -0.088, 0.078, 0.022, 0.027], [0.06, -0.058, 0.056, 0.0225, 0.032], [0.0475, -0.024, 0.036, 0.0215, 0.038], [0.039, 0, 0.018, 0.019, 0.0425], [0.0345, 0.004, 0.004, 0.0155, 0.0425], [0.03, 0.004, -0.008, 0.008, 0.039]], GLOVE, 10, 16, 0.8); // palm and back
  h.ball(0.029, -0.013, 0.031, 0.021, 0.03, 0.0185, GLOVE, 9, 6);
  for (let k = 0; k < 4; k++) { const y = 0.0355 - k * 0.0208, q = [0.0104, 0.011, 0.0106, 0.0094][k], o = [0, 0.002, 0.001, -0.002][k]; // four fingers lying side by side, each touching the next, their tips tucked against the ball of the thumb
    h.tube([[0.0345 + o, y, 0.01, q * 1.12, q * 1.2], [0.033 + o, y, -0.012, q * 1.08, q * 1.14], [0.016, y, -0.0285, q, q * 1.1], [-0.005, y, -0.0285, q * 0.96, q * 1.08], [-0.0215, y - 0.0005, -0.0165, q * 0.94, q * 1.06], [-0.026, y - 0.001, -0.0005, q * 0.92, q * 1.04], [-0.0205, y - 0.0012, 0.0145, q * 0.9, q * 1.02], [-0.0095, y - 0.0015, 0.0222, q * 0.84, q * 0.98], [0.0005, y - 0.0015, 0.0245, q * 0.66, q * 0.8], [0.0045, y - 0.0015, 0.025, 0.0004, 0.0004]], GLOVE, 12, 8); }
  h.tube([[0.044, -0.034, 0.043, 0.0165, 0.0165], [0.034, -0.012, 0.0415, 0.0152, 0.0145], [0.022, 0.006, 0.0385, 0.0134, 0.0128], [0.0095, 0.0195, 0.0365, 0.0122, 0.0114], [-0.002, 0.0285, 0.0355, 0.0112, 0.01], [-0.0098, 0.033, 0.0345, 0.0084, 0.0074], [-0.0135, 0.035, 0.034, 0.0004, 0.0004]], GLOVE, 11, 9); // the thumb closes over the first two
  h.tube([[0.063, -0.073, 0.067, 0.0268, 0.0308], [0.066, -0.08, 0.072, 0.0276, 0.032], [0.078, -0.104, 0.091, 0.0292, 0.0342]], S.RUBBER, 4, 16, 0.85); h.tube([[0.0685, -0.0855, 0.0762, 0.0294, 0.0338], [0.0715, -0.0915, 0.0808, 0.0297, 0.0343]], STITCH, 2, 16, 0.85); void ARMOUR;
  const d = 0.0158 - r; for (let i = 0; i < h.c; i++) { const x = h.p[i * 3], z = h.p[i * 3 + 2], q = Math.hypot(x, z) || 1, k = (q - d * ss(0.075, 0.03, q)) / q; h.p[i * 3] *= k; h.p[i * 3 + 2] *= k; }
  m.join(h, M);
}

// ---------------------------------------------------------------- the wheel. Local: z faces the driver, y is up the wheel, 0 is where it turns
const N = 70, LAMPS = 7, HAND = 0.047, MID = -0.012; // how high the hands hold, and the middle of the boss
const LINE = (() => { const o = round([[0, 0.1315], [0.05, 0.129], [0.088, 0.1225], [0.1165, 0.1075], [0.1335, 0.084], [0.146, 0.05], [0.156, 0.012], [0.1625, -0.026], [0.164, -0.058], [0.1595, -0.092], [0.1455, -0.1225], [0.121, -0.1435], [0.086, -0.1545], [0.042, -0.157], [0, -0.157]], N); return o.map(([x, y]) => [x, y - 0.006]); })(); // it hangs a little low, clear of the dial
/** the wheel, its keys and both hands. Gives back wrists and elbows, and move(), which lights the lamps in the rim */
export function wheel(w, D) {
  const K = (D.rim - 0.006) / 0.164, line = LINE.map(([x, y]) => [x * K, y]), sec = lin(0, 1, 13).slice(0, 12).map((t) => [Math.cos(t * Math.PI * 2) * 0.0148, Math.sin(t * Math.PI * 2) * 0.0168]); // a full round tube
  const frame = (i) => { const p = line[(i + N) % N], a = line[(i + N - 1) % N], b = line[(i + 1) % N], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [p, (b[1] - a[1]) / l, -(b[0] - a[0]) / l]; }, out = LINE[0][0] * frame(0)[1] + LINE[0][1] * frame(0)[2] > 0 ? 1 : -1; // which way the line runs
  const ringAt = (i, k = 1, f = 0) => { const [p, nx, ny] = frame(i), q = 1 + 0.1 * ss(0.12, 0.15, Math.abs(p[0])); return sec.map(([u, v]) => [p[0] + nx * out * u * k * q - ny * f, p[1] + ny * out * u * k * q + nx * f, v * k * q]); };
  const soft = (i) => Math.abs((line[(i + N) % N][0] + line[(i + 1) % N][0]) / 2) > 0.119 * K; let from = 0; while (soft(from) === soft(from - 1)) from++;
  const su = -0.0148 * 1.07 * Math.cos(0.42), sv = 0.0168 * Math.sin(0.42); // the inner edge that looks at you: there runs the thread
  for (let a = from, n = 0; n < N;) { let k = 1; while (n + k < N && soft(a + k) === soft(a)) k++; w.loft(Array.from({ length: k + 1 }, (_, q) => ringAt(a + q)), soft(a) ? SUEDE : A, { loop: true, hard: 80 });
    if (soft(a)) w.seam(Array.from({ length: k - 1 }, (_, q) => q).filter((q) => line[(a + 1 + q) % N][1] < 0.012).map((q) => { const [p, nx, ny] = frame(a + 1 + q), f = 1.05; return { p: [p[0] + nx * out * su * f, p[1] + ny * out * su * f, sv * f], n: [-nx * out * 0.9, -ny * out * 0.9, 0.44] }; }), SUEDE, { two: false, w: 0.0048, lift: 0.0007 });
    w.loft([ringAt(a, 0.99, -0.0011), ringAt(a, 1.03, -0.0007), ringAt(a, 1.03, 0.0007), ringAt(a, 0.99, 0.0011)], RUBBER, { loop: true }); a += k; n += k; }
  // the shift lamps: a long dark window let into the top of the rim, bent with it
  const crown = Array.from({ length: N }, (_, i) => i).filter((i) => line[i][1] > 0 && Math.abs(line[i][0]) < 0.064).sort((a, b) => line[a][0] - line[b][0]), arc = (x) => { let i = 0; while (i < crown.length - 2 && line[crown[i + 1]][0] < x) i++; const a = line[crown[i]], b = line[crown[i + 1]], t = (x - a[0]) / (b[0] - a[0]); return [mix(a[1], b[1], t), Math.atan2(b[1] - a[1], b[0] - a[0])]; };
  const bed = (hw, z, x) => { const [y, r] = arc(x), k = Math.sqrt(Math.max(0.02, 1 - Math.max(0, (Math.abs(x) - 0.055) / 0.0062) ** 2)); return [[-hw, z - 0.004], [-hw * 0.94, z], [hw * 0.94, z], [hw, z - 0.004]].map(([u, v]) => [x - Math.sin(r) * (u * k + 0.0005), y + Math.cos(r) * (u * k + 0.0005), v]); }, along = [-0.061, -0.0595, -0.057, ...lin(-0.052, 0.052, 13), 0.057, 0.0595, 0.061];
  w.loft(along.map((x) => bed(0.0082, 0.0172, x)), DARK, { hard: 20 }); w.loft(along.map((x) => bed(0.0066, 0.0178, x * 0.985)), GLOSS, { hard: 20 });
  const lampA = w.c; for (let i = 0; i < LAMPS; i++) { const x = (i - (LAMPS - 1) / 2) * 0.0152, [y, r] = arc(x); w.face(mat4(x, y + 0.0005, 0.0181, 0, 0, r), rrect(0.0098, 0.0058, 0.0024, 4), LINING); } const lampN = (w.c - lampA) / LAMPS;

  // the wings: suede runs in from the rim, then one plate of carbon that carries the keys and hangs down either side of the boss
  for (const s of [-1, 1]) w.loft([[0.158, 0.05, 0.0125], [0.151, 0.034, 0.0118], [0.143, 0.0285, 0.0105], [0.134, 0.0268, 0.0092], [0.1235, 0.0262, 0.0085], [0.1235, 0.0002, 0.0002]].map(([x, h, t]) => fillet([[-h, -t], [h, -t], [h, t], [-h, t]], 0.007, 3).map(([a, b]) => [s * x * K, a + MID - 0.0065, b - 0.0015])), SUEDE, { loop: true, hard: 60 });
  const E = mat4(0, MID, 0), wing = fillet(both([[0.03, -0.081, 0.006], [0.059, -0.0875, 0.012], [0.079, -0.0795, 0.013], [0.0975, -0.056, 0.013], [0.0965, -0.036, 0.008], [0.099, -0.016, 0.006], [0.1255, -0.0135, 0.004], [0.1255, 0.004, 0.004], [0.121, 0.022, 0.006], [0.084, 0.034, 0.01]]), 0.004, 2);
  w.plate(on(E, 0, 0, -0.004), wing, 0.011, GLOSS, { bevel: 0.0018, top: A });
  // the spoke below: short and wide, open down its middle behind two bright edges
  for (const s of [-1, 1]) { if (s > 0) continue; const yr = [-0.055, -0.068, -0.08, -0.092, -0.104, -0.116, -0.126, -0.134, -0.141], hw = [0.041, 0.0385, 0.0345, 0.031, 0.03, 0.0325, 0.04, 0.053, 0.072]; // one waisted piece that grows out of the boss and flares into the bar
    const yf = curve(yr.map((y, j) => [j, y])), hf = curve(hw.map((h, j) => [j, h])); w.loft(lin(0, 8, 15).map((j) => { const y = yf(j), h = hf(j), z = -0.003 + 0.006 * ss(-0.11, -0.141, y); return [[-h, z - 0.009], [-h, z - 0.003], [-h + 0.004, z + 0.0005], [-h * 0.45, z + 0.0035], [0, z + 0.0045], [h * 0.45, z + 0.0035], [h - 0.0022, z + 0.0002], [h, z - 0.0018], [h, z - 0.009]].map(([x, q]) => [x, MID + y, q]); }), (i) => (i === 6 ? METAL : A), { hard: 70 }); }
  w.plate(mat4(0, -0.168, 0.0166, 0.4), rrect(0.078, 0.0088, 0.0014, 2), 0.004, METAL, { bevel: 0.0007 }); // the bright plate on the bar at the bottom, bare
  // the boss: a big soft shield of leather
  const pad = round([[0, 0.0755], [0.032, 0.0735], [0.056, 0.066], [0.0725, 0.05], [0.081, 0.026], [0.0815, 0], [0.074, -0.028], [0.058, -0.055], [0.043, -0.071], [0.028, -0.0775], [0, -0.0785]], 48);
  w.loft([[0.95, -0.03], [0.985, -0.018], [1, -0.009], [0.99, 0.0005], [0.955, 0.0072], [0.88, 0.0118], [0.72, 0.015], [0.42, 0.0168], [0.0001, 0.0172]].map(([k, z]) => pad.map(([x, y]) => [x * k, MID + y * k, z])), SOFT, { loop: true, hard: 70 });
  { const M = on(E, 0, 0, 0.0163); w.turn(M, [[0.0302, -0.002], [0.0302, 0.0012], [0.029, 0.0024], [0.0225, 0.0026], [0.0218, 0.0018]], GLOSS, { seg: 36 }); w.turn(M, [[0.0219, 0.0018], [0.0212, 0.0024], [0.015, 0.0031], [0.0001, 0.0034]], SUN, { seg: 36, hard: 60 });
    for (const k of [-1, 0, 1]) w.plate(on(M, k * 0.0072, 0, 0.0038), [[-0.0048, -0.0075], [-0.0018, -0.0075], [0.0048, 0.0075], [0.0018, 0.0075]], 0.001, RUBBER, { bevel: 0.0002 }); } // a bare yellow disc with this game's own mark: three strokes
  ink(w, on(E, 0, -0.0515, 0.0156, 0.055), 'AIRBAG', 0.0034, DARK, 0.0007); // pressed into the leather
  // the keys under the thumbs: arrows above, lamps and wipers below them
  const Z = -0.004;
  for (const s of [-1, 1]) { const a = fillet([[0.0885, 0.031], [0.1, 0.0205], [0.1045, 0.0045], [0.1195, 0.004], [0.12, 0.012], [0.115, 0.0385], [0.0885, 0.0415]], 0.0045, 3), b = fillet([[0.0985, -0.034], [0.11, -0.0435], [0.1235, -0.033], [0.1235, -0.0185], [0.0985, -0.0185]], 0.004, 3);
    w.plate(on(E, 0, 0, Z + 0.0068, 0, 0, 0), flip(a, s), 0.0085, DARK, { bevel: 0.0016 }); w.plate(on(E, 0, 0, Z + 0.0055), flip(b, s), 0.012, DARK, { bevel: 0.0016 });
    const I = on(E, s * 0.112, 0.0115, Z + 0.007), t = 0.0007; for (const [p, q] of [[[-0.0035, 0.0012], [0, 0.0012]], [[0, 0.0012], [0, 0.003]], [[0, 0.003], [0.0035, 0]], [[0.0035, 0], [0, -0.003]], [[0, -0.003], [0, -0.0012]], [[0, -0.0012], [-0.0035, -0.0012]], [[-0.0035, -0.0012], [-0.0035, 0.0012]]]) stroke(w, I, [p[0] * s, p[1]], [q[0] * s, q[1]], t, KNOB);
    const J = on(E, s * 0.1115, -0.0265, Z + 0.0057); if (s < 0) { for (const y of [-0.0022, 0, 0.0022]) stroke(w, J, [-0.0052, y], [-0.0015, y], t, KNOB); const o = [[0, -0.0028], [0.0026, -0.0026], [0.0042, 0], [0.0026, 0.0026], [0, 0.0028]]; o.forEach((p, i) => stroke(w, J, p, o[(i + 1) % 5], t, KNOB)); }
    else { const o = lin(0.35, 2.8, 6).map((q) => [Math.cos(q) * 0.0058, Math.sin(q) * 0.0058 - 0.0025]); for (let i = 0; i < 5; i++) stroke(w, J, o[i], o[i + 1], t, KNOB); stroke(w, J, [0, -0.0035], [0.0032, 0.0018], t, KNOB); stroke(w, on(J, 0, -0.0085), [-0.0012, 0], [0.0012, 0], 0.0022, KNOB); } }
  { const M = on(E, -0.081, -0.0475, Z), T = 0.0014; w.turn(M, [[0.0148, 0], [0.0147, 0.0018], [0.0138, 0.0026], [0.0132, 0.0014]], DARK, { seg: 26 }); w.turn(M, [[0.013, 0.001], [0.013, 0.0052], [0.0122, 0.0062], [0.0001, 0.0056]], B, { seg: 26 }); ink(w, on(M, 0, 0.0027, 0.0062), 'ENGINE', 0.0031, KNOB, 0.00055); ink(w, on(M, 0, -0.0027, 0.0062), 'START', 0.0031, KNOB, 0.00055); void T; }
  { const M = on(E, -0.0635, -0.0705, Z); w.turn(M, [[0.0104, 0], [0.0103, 0.0014], [0.0095, 0.002], [0.0089, 0.001, RUBBER], [0.0087, 0.001, RUBBER], [0.0086, 0.0044, DARK], [0.0079, 0.005, DARK], [0.0001, 0.0045, DARK]], METAL, { seg: 22 }); const o = [[-0.004, -0.003], [-0.0012, -0.001], [0.0004, 0.0012], [0.004, 0.0032]]; for (let i = 0; i < 3; i++) stroke(w, on(M, 0, 0, 0.0052), o[i], o[i + 1], 0.0009, KNOB); }
  { const M = on(E, 0.0815, -0.0565, Z); w.plate(on(M, 0, 0, 0.0009), [...lin(-0.45, 2.6, 14).map((q) => [Math.cos(q) * 0.0262, Math.sin(q) * 0.0262]), ...lin(2.6, -0.45, 6).map((q) => [Math.cos(q) * 0.0125, Math.sin(q) * 0.0125])], 0.004, DARK, { bevel: 0.0008, top: DARK }); w.turn(M, [[0.0146, 0], [0.0145, 0.0014], [0.0138, 0.0022], [0.0132, 0.001]], METAL, { seg: 30 }); w.turn(M, [[0.0129, 0], [0.0127, 0.0058], [0.012, 0.0068], [0.0001, 0.0068]], DARK, { seg: 28 }); // five ways to drive, and a red lever that says which
    const say = ['WET', 'SPORT', 'RACE', 'CT', 'ESC']; say.forEach((t, k) => { const a = -0.42 + k * 0.53, c = Math.sin(a), e = Math.cos(a); ink(w, on(M, c * 0.0206, e * 0.0206, 0.0014), t, [0.0022, 0.002, 0.0021, 0.0022, 0.0022][k], k > 2 ? HOT : KNOB, 0.00038); stroke(w, on(M, 0, 0, 0.007), [c * 0.0092, e * 0.0092], [c * 0.0118, e * 0.0118], 0.0012, k === 0 ? KNOB : k > 2 ? HOT : SUN); });
    const L = on(M, 0, 0, 0.0074, 0, 0, -0.64); w.plate(on(L, 0, 0.0028, 0.0062), fillet([[-0.0036, -0.009], [0.0036, -0.009], [0.0046, 0.0092], [-0.0046, 0.0092]], 0.0022, 3), 0.0064, B, { bevel: 0.0014 }); stroke(w, on(L, 0, 0.0028, 0.0064), [0, 0.003], [0, 0.0078], 0.0012, KNOB); }
  // the box behind, where the wheel sits on its column
  w.turn(mat4(0, MID * 0.5, -0.03), [[0.05, -0.022], [0.05, 0.004], [0.042, 0.012]], DARK, { seg: 24 });

  const gx = (y) => { let best = null; for (let i = 0; i < N; i++) { const [a, b] = [line[i], line[(i + 1) % N]]; if (a[0] > 0 && b[0] > 0 && (a[1] - y) * (b[1] - y) <= 0 && a[1] !== b[1]) best = mix(a[0], b[0], (y - a[1]) / (b[1] - a[1])); } return best; }, lean = Math.atan2(gx(HAND - 0.02) - gx(HAND + 0.025), 0.045);
  const wrists = [1, -1].map((s) => { const M = mat4(s * gx(HAND), HAND, 0, 0, 0, s * lean, s, 1, 1); grip(w, M, 0.0166); return new THREE.Vector3(0.08, -0.106, 0.094).applyMatrix4(M); }), elbows = [1, -1].map((s) => new THREE.Vector3(D.wheel[0] + s * 0.265, 0.5, 0.32));
  let was = '', clock = 0;
  /** the lamps in the rim, red, one after another, and all of them at once when it is time. It only repaints their own points */
  const move = (slots) => (_, b, dt) => { clock += dt; const now = (b.shiftWin ?? 0) > 0.01, k = now ? (Math.sin(clock * 40) > -0.2 ? LAMPS : 0) : Math.round(clamp((b.rpm - 0.55) / 0.4, 0, 1) * LAMPS), key = `${k}`; if (key === was) return; was = key;
    for (let i = 0; i < LAMPS; i++) for (let j = 0; j < lampN; j++) slots.array[lampA + i * lampN + j] = i < k ? HOT : LINING; slots.clearUpdateRanges(); slots.addUpdateRange(lampA, LAMPS * lampN); slots.needsUpdate = true; };
  return { wrists, elbows, move };
}

// ---------------------------------------------------------------- behind it, and not turning with it: the column, and two long blades of carbon to change gear with
export function column(m, D) {
  const W = mat4(D.wheel[0], D.wheel[1], D.wheel[2], -D.tilt);
  m.turn(on(W, 0, 0, -0.03), [[0.0001, -0.2], [0.044, -0.2], [0.047, -0.09], [0.047, -0.03], [0.043, -0.024], [0.0001, -0.024]], DARK, { seg: 14 });
  m.loft([[-0.036, 1], [-0.05, 1.04], [-0.12, 1.06], [-0.2, 1.1]].map(([z, k]) => fillet(both([[0.05, -0.05], [0.072, 0.012], [0.052, 0.042]]), 0.016, 2).map(([x, y]) => [x * k, y * k, z])), SUEDE, { loop: true, M: W }); // the shroud
  // the apron: woven, it falls from under the screens to the column and hides whatever lies behind it
  { const c = place(D), y0 = c.y - 0.074, z0 = c.z + 0.012, e = new THREE.Vector3(0, 0.05, -0.05).applyMatrix4(W); m.loft([[-0.1, 0.02, 0.125], [0.12, 0.02, 0.122], [0.35, 0.16, 0.11], [0.6, 0.45, 0.094], [0.82, 0.76, 0.08], [1, 1, 0.068], [1.06, 1.25, 0.06]].map(([t, q, h]) => { const z = mix(z0, e.z, t), y = mix(y0, e.y, q); return fillet([[-h * 0.5, y - 0.12, 0], [-h, y - 0.075, 0.03], [-h * 0.86, y - 0.012, 0.045], [0, y + 0.012, 0.09], [h * 0.86, y - 0.012, 0.045], [h, y - 0.075, 0.03], [h * 0.5, y - 0.12, 0]], 0.02, 3, false).map(([x, v]) => [D.wheel[0] + x, v, z]); }), SUEDE, { hard: 80 }); }
  for (const s of [1, -1]) { const o = flip(fillet([[0.07, -0.014], [0.122, -0.022, 0.012], [0.1275, 0.012, 0.03], [0.121, 0.052, 0.04], [0.1045, 0.0935, 0.0125], [0.0825, 0.0915, 0.0125], [0.0955, 0.05, 0.03], [0.0995, 0.012, 0.012], [0.07, 0.008]], 0.004, 4), s), M = on(W, 0, 0.004, -0.044);
    m.plate(M, o, 0.0042, DARK, { bevel: 0.0012, top: A }); const P = on(M, s * 0.0965, 0.081, 0.0006); stroke(m, P, [-0.0025, 0], [0.0025, 0], 0.0008, KNOB); if (s > 0) stroke(m, P, [0, -0.0025], [0, 0.0025], 0.0008, KNOB); }
}

// ---------------------------------------------------------------- the instruments: one round dial between two dark screens, all under a low hood of suede with a cap of carbon over the dial
const DIAL = [0, 0, 256, 256], LEFT = [258, 2, 326, 242], RIGHT = [588, 2, 326, 242], R0 = 0.053, PW = 0.12, PH = PW * (242 / 326); // pixels on the canvas, metres in the car
/** three squares of the canvas, 82 pixels each, for the caps on the bridge: R, AUTO, LAUNCH */
export const LABELS = [0, 1, 2].map((k) => area(920, 2 + k * 85, 82, 82));
/** where the middle of the dial stands: just over the wheel's rim, so that next to nothing of it is hidden, and square to the eye */
export function place(D) {
  const top = 0.1395, c = Math.cos(D.tilt), s = Math.sin(D.tilt), ry = D.wheel[1] + top * c + 0.012 * s, rz = D.wheel[2] - top * s + 0.012 * c, z = D.wheel[2] - 0.212, over = D.eye[1] - ((D.eye[1] - ry) / (D.eye[2] - rz)) * (D.eye[2] - z) + 0.0552,
    road = D.eye[1] - (D.eye[2] - z + 0.02) * Math.tan(Math.atan2(D.eye[1] - D.base[0], D.eye[2] - D.base[1]) - 0.0475), y = Math.min(over, road - 0.082); // and its hood stays under the road
  return { x: D.wheel[0], y, z, M: mat4(D.wheel[0], y, z, -Math.atan2(D.eye[1] - y, D.eye[2] - z) * 0.9) };
}
export function cluster(m, scr, D) {
  const { x: X, y: Y, z: ZC, M } = place(D), quad = (Q, wd, h, a) => { const v = new THREE.Vector3(), st = scr.p.length / 3; for (const [x, y, u, t] of [[-1, -1, a[0], a[1]], [1, -1, a[2], a[1]], [1, 1, a[2], a[3]], [-1, 1, a[0], a[3]]]) { v.set((x * wd) / 2, (y * h) / 2, 0).applyMatrix4(Q); scr.p.push(v.x, v.y, v.z); scr.u.push(u, t); } scr.i.push(st, st + 1, st + 2, st, st + 2, st + 3); };
  // walk(way, section): a section carried round an outline that lies across the car. d = out from the line, z = towards the driver
  const walk = (way, sect, slot, hard = 38) => { const n = way.length, rows = way.map(([x, y], i) => { const a = way[Math.max(0, i - 1)], b = way[Math.min(n - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[1] - a[1]) / l, uy = -(b[0] - a[0]) / l; return sect(x, y, i / (n - 1)).map(([d, z]) => [x + ux * d, y + uy * d, z]); }), mid = (r) => { const q = [0, 1, 2].map((k) => r.reduce((a, p) => a + p[k], 0) / r.length); return r.map(() => q); }; m.loft([mid(rows[0]), ...rows, mid(rows[n - 1])], slot, { loop: true, M, hard }); };
  // the dark glass everything lies in, then the pictures
  const well = fillet(both([[0.158, -0.063, 0.02], [0.188, -0.008, 0.004], [0.189, 0.028, 0.03], [0.166, 0.053, 0.03], [0.1, 0.061, 0.04]]), 0.02, 4); m.face(on(M, 0, 0, -0.004), well, GLOSS);
  for (const s of [-1, 1]) quad(on(M, s * (0.051 + PW / 2), -0.001, -0.0034), PW, PH, area(...(s < 0 ? LEFT : RIGHT)));
  { const v = new THREE.Vector3(), st = scr.p.length / 3, n = 48, [u0, v0, u1, v1] = area(...DIAL), O = on(M, 0, 0, 0.0052); [[0, 0], ...disc(R0, n)].forEach(([x, y]) => { v.set(x, y, 0).applyMatrix4(O); scr.p.push(v.x, v.y, v.z); const k = 0.5 / R0; scr.u.push(mix(u0, u1, 0.5 + x * k), mix(v0, v1, 0.5 + y * k)); }); for (let i = 0; i < n; i++) scr.i.push(st, st + 1 + i, st + 1 + ((i + 1) % n)); }
  m.turn(on(M, 0, 0, 0.005), [[R0 - 0.0004, 0], [R0 + 0.0008, 0.005], [R0 + 0.0016, 0.0046, METAL], [R0 + 0.0026, 0.0036], [R0 + 0.0052, 0.003], [R0 + 0.006, -0.012]], RUBBER, { seg: 52 });
  for (let k = 0; k < 16; k++) { const a = -0.5 + (k / 15) * 1.0, r = R0 + 0.0039; for (const s of [0, Math.PI]) m.face(on(M, Math.cos(a + s) * r, Math.sin(a + s) * r, 0.0083, 0, 0, a + s), [[-0.0008, -0.0003], [0.0008, -0.0003], [0.0008, 0.0003], [-0.0008, 0.0003]], METAL); } // fine teeth either side of the ring
  // the hood: thick, soft, ending halfway down
  const top = fillet(both([[0.19, -0.01], [0.194, 0.026, 0.04], [0.17, 0.0535, 0.05], [0.112, 0.066, 0.05], [0.072, 0.058, 0.03], [0.034, 0.068, 0.03]]), 0.02, 3, false), k = (x) => (0.55 + 0.45 * ss(0.2, 0.13, Math.abs(x))) * (0.3 + 0.7 * ss(0.04, 0.08, Math.abs(x)));
  walk(top, (x) => { const q = k(x); return [[0, -0.02], [0, 0.038], [0.0014, 0.0425], [0.0045, 0.0435], [0.0085 * q + 0.001, 0.038], [0.0135 * q + 0.001, 0.024], [0.017 * q + 0.001, 0], [0.0155 * q + 0.001, -0.04], [0.004 * q, -0.1], [-0.02, -0.16], [-0.055, -0.21]]; }, SUEDE, 50);
  // the cup below it: a bright edge that runs down and in
  const cup = fillet([[-0.1915, -0.009], [-0.155, -0.063, 0.022], [-0.06, -0.0665, 0.03], [0.06, -0.0665, 0.03], [0.155, -0.063, 0.022], [0.1915, -0.009]], 0.02, 4, false);
  walk(cup, (x, y) => { const f = 0.01 + 0.01 * ss(0.12, 0.19, Math.abs(x)); return [[0, -0.008], [0.0005, f - 0.002], [0.0012, f], [0.0024, f], [0.0034, f - 0.002], [0.007, f - 0.012], [0.004, -0.05], [-0.03, -0.17]]; }, (i) => (i === 2 ? GLOSS : i > 3 ? SUEDE : DARK), 30);
  for (const s of [-1, 1]) m.plate(on(M, s * 0.181, -0.0065, 0.004), rrect(0.017, 0.0075, 0.0014, 2), 0.005, DARK, { bevel: 0.0008 });
  // the cap: a cone of carbon that rises out of the hood and reaches over the dial
  { const cone = lin(0.66, Math.PI - 0.66, 19).map((a) => { const e = ss(0.66, 0.98, Math.min(a, Math.PI - a)), f = 0.012 + 0.032 * e, q = 0.0008 + 0.0132 * e; return [[0.061, -0.004], [0.0613, f - 0.003], [0.0621, f], [0.0639, f], [0.064 + q * 0.6, f - 0.009], [0.064 + q, f - 0.03], [0.0645 + q, -0.03], [0.063 + q, -0.1], [0.044 + q, -0.165], [0.012, -0.213]].map(([r, z]) => [Math.cos(a) * r, Math.sin(a) * r * 1, z]); }); m.loft(cone, (i) => (i < 3 ? DARK : CARBON), { M, hard: 28 }); }
  // the ledge it stands on, woven, falling towards you into the dash
  m.loft(lin(-1, 1, 11).map((u) => { const e = 1 - ss(0.6, 1, Math.abs(u)); return fillet([[-0.064, -0.03], [-0.0695, 0.006], [-0.079, 0.012 + 0.016 * e, 0.006], [-0.087, 0.008 + 0.014 * e, 0.004], [-0.1, -0.06]], 0.006, 2, false).map(([y, z]) => [X + u * 0.19, Y + y, ZC + z]); }), CARBON, { hard: 40 });
  return [X, Y + 0.004, ZC + 0.05]; // where its light comes from
}

// ---------------------------------------------------------------- what is drawn. The dial: yellow, revs in thousands from the bottom clockwise, the last two red, the gear in the black corner.
// Left of it where the power goes and how the tyres are, right of it the speed and the music
const RED = '#c8171b', INK = '#f2f3f5', GREY = '#a4a8b0', DIM = 'rgba(255,255,255,.14)', VOLT = '#58c2ff', LIMIT = 9.25;
const AT = (n) => Math.PI / 2 + (n * 27 * Math.PI) / 180; // where a number of the dial lies
let plate = null, set = false; // the dial's own face, painted once
function dialFace(F) {
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'), C = 128, arc = (r, a, b, w, col) => { g.beginPath(); g.arc(C, C, r, a, b); g.lineWidth = w; g.strokeStyle = col; g.stroke(); };
  let f = g.createRadialGradient(C, C, 74, C, C, 128); f.addColorStop(0, '#c47a00'); f.addColorStop(0.45, '#d89200'); f.addColorStop(1, '#a86200'); g.fillStyle = f; g.fillRect(0, 0, 256, 256);
  f = g.createRadialGradient(C - 8, C - 14, 8, C, C, 78); f.addColorStop(0, '#e6a604'); f.addColorStop(0.7, '#d08800'); f.addColorStop(1, '#9c5800'); g.fillStyle = f; g.beginPath(); g.arc(C, C, 77, 0, 7); g.fill(); arc(77, 0, 7, 2, 'rgba(90,50,0,.55)');
  arc(121, AT(8.6), AT(10), 10, RED); for (let i = 0; i <= 50; i++) { const n = i / 5, a = AT(n), big = i % 5 === 0, r = 126 - (big ? 15 : 9); g.beginPath(); g.moveTo(C + Math.cos(a) * r, C + Math.sin(a) * r); g.lineTo(C + Math.cos(a) * 126, C + Math.sin(a) * 126); g.lineWidth = big ? 4 : 2; g.strokeStyle = n >= 8.6 && !big ? '#5a0a0a' : '#17130a'; g.stroke(); }
  g.textAlign = 'center'; g.textBaseline = 'middle'; for (let n = 0; n <= 10; n++) { const a = AT(n), r = n === 10 ? 92 : 94, x = C + Math.cos(a) * r - (n === 0) * 6, y = C + Math.sin(a) * r + 2 - (n === 10) * 5; g.font = `600 ${n === 10 ? 38 : 44}px ${F}`; g.lineJoin = 'round'; g.lineWidth = 6; g.strokeStyle = n > 8 ? '#8e0c10' : '#1a1206'; g.strokeText(String(n), x, y); g.fillStyle = n > 8 ? '#ff8a4a' : '#f6bc3c'; g.fillText(String(n), x, y); }
  g.font = `700 13px ${F}`; g.fillStyle = '#3c2a04'; g.fillText('RPM', C + 44, C - 24); g.fillText('x1000', C + 44, C - 11); return c;
}
function face(ui, d) {
  const { g, T, F, box, line, hot } = ui, v = clamp(d.rpm, 0, 1.02), now = hot(d); box(0, 0, 1024, 256, '#040507');
  // the dial
  { const C = 128; if (!set) { set = document.fonts?.check?.('700 34px Rajdhani') ?? true; plate = dialFace(F); } g.drawImage(plate, 0, 0); if (now) { g.save(); g.globalAlpha = 0.45; g.fillStyle = '#ff2a1c'; g.beginPath(); g.arc(C, C, 128, AT(6.7), AT(10)); g.arc(C, C, 78, AT(10), AT(6.7), true); g.fill(); g.restore(); }
    g.save(); g.beginPath(); g.arc(C, C, 128, 0, 7); g.clip(); g.fillStyle = '#07080a'; g.beginPath(); g.rect(C + 10, C + 12, 128, 128); g.fill(); g.restore();
    T(String(d.gear), C + 55, C + 60, 84, now ? '#ff4a3a' : '#ffffff');
    const a = AT(v * LIMIT), co = Math.cos(a), si = Math.sin(a), tip = 112, n = [-si, co]; g.fillStyle = 'rgba(60,30,0,.35)'; g.beginPath(); g.moveTo(C + n[0] * 5 + 3, C + n[1] * 5 + 4); g.lineTo(C + co * tip + 3, C + si * tip + 4); g.lineTo(C - n[0] * 5 + 3, C - n[1] * 5 + 4); g.fill();
    g.fillStyle = '#4e2306'; g.beginPath(); g.moveTo(C - co * 16 + n[0] * 5, C - si * 16 + n[1] * 5); g.lineTo(C + co * tip + n[0] * 1.7, C + si * tip + n[1] * 1.7); g.lineTo(C + co * tip - n[0] * 1.7, C + si * tip - n[1] * 1.7); g.lineTo(C - co * 16 - n[0] * 5, C - si * 16 - n[1] * 5); g.fill(); g.fillStyle = '#1a1206'; g.beginPath(); g.arc(C, C, 11, 0, 7); g.fill(); g.fillStyle = '#5a3a08'; g.beginPath(); g.arc(C, C, 6, 0, 7); g.fill(); }
  // the thin bright frames: they turn away from the dial with a slant. s = which side
  const rails = (x, s) => { const a = s < 0 ? x : x + 326, b = s < 0 ? x + 282 : x + 44, e = s < 0 ? x + 316 : x + 10; for (const [y, q] of [[8, 1], [234, -1]]) { g.strokeStyle = '#7d828b'; g.lineWidth = 2; g.beginPath(); g.moveTo(a, y); g.lineTo(b, y); g.lineTo(e, y + q * 32); g.stroke(); g.strokeStyle = 'rgba(200,204,212,.25)'; g.lineWidth = 2; g.beginPath(); g.moveTo(a, y + q * 9); g.lineTo(b - s * -4, y + q * 9); g.stroke(); } };
  rails(LEFT[0], -1); rails(RIGHT[0], 1);
  // left: the car from above, nose to the left: the motor and its cells, the twelve, and which way the power runs
  { const X = LEFT[0] + 8, cy = 70, xf = X + 50, xr = X + 196, go = d.throttle > 0.05, back = !go && d.brake > 0.05, run = (d.t * (go ? 1 : -1) * 3) % 1, warm = d.tyre > 0.85 ? '#ff5a4e' : d.tyre < 0.3 ? '#7db4ff' : '#9fd6a4', volt = d.nosOn ? '#fff' : back ? '#7dff9a' : VOLT;
    g.strokeStyle = 'rgba(255,255,255,.4)'; g.lineWidth = 3; g.beginPath(); [[4, 0], [16, -28], [76, -34], [150, -29], [222, -37], [240, -25], [240, 25], [222, 37], [150, 29], [76, 34], [16, 28]].forEach(([x, y]) => g.lineTo(X + x, cy + y)); g.closePath(); g.stroke();
    for (const x of [xf, xr]) for (const s of [-1, 1]) box(x - 19, cy + s * 39 - 7, 38, 14, warm);
    const flow = (x0, y0, x1, y1, col, live) => { line(x0, y0, x1, y1, 6, DIM); if (!live) return; g.save(); g.setLineDash([10, 8]); g.lineDashOffset = -run * 18; line(x0, y0, x1, y1, 6, col); g.restore(); };
    flow(X + 118, cy, X + 178, cy, volt, go || back); for (const s of [-1, 1]) flow(xr, cy + s * 12, xr, cy + s * 31, go ? '#ff5a3c' : volt, go || back);
    box(X + 66, cy - 14, 52, 28, '#1a1e26'); box(X + 68, cy - 12, 48 * clamp(d.nos, 0, 1), 24, volt); box(xr - 18, cy - 13, 40, 26, go ? '#ff5a3c' : '#5a616d');
    const row = (y, name, k, col) => { T(name, X, y, 32, INK, 'left', 600); box(X + 124, y - 9, 158, 15, DIM); box(X + 124, y - 9, 158 * clamp(k, 0, 1), 15, col); }; row(148, 'NITROUS', d.nos, d.nosOn ? '#fff' : VOLT); row(190, 'TYRES', d.tyre, warm); }
  // right: the speed, and the music under it
  { const X = RIGHT[0] + 30, E = RIGHT[0] + 318, W = E - X; T(String(d.speed), E - 82, 72, 118, '#ffffff', 'right'); T(d.unit, E, 98, 32, GREY, 'right', 600); box(X, 126, W, 2, 'rgba(200,204,212,.35)');
    const L = d.levels; for (let i = 0; i < 9; i++) { const q = L ? L[Math.floor((i / 9) * L.length)] : 0, h = 3 + q * 40; box(E - 74 + i * 8.4, 74 - h, 5.6, h, L ? '#ffc21a' : 'rgba(255,255,255,.28)'); }
    const words = (d.track || 'Radio').split(' '), out = ['']; g.font = `700 36px ${F}`; for (const q of words) { const t = out[out.length - 1] ? `${out[out.length - 1]} ${q}` : q; if (g.measureText(t).width > W && out[out.length - 1]) out.push(q); else out[out.length - 1] = t; }
    const two = out.length > 1; out.slice(0, 2).forEach((t, i) => T(t, X, (two ? 144 : 152) + i * 31, two ? 32 : 36, INK, 'left')); T(SAY[d.radio] || SAY.off, X, two ? 206 : 192, 28, GREY, 'left', 600); }
  // the caps on the bridge
  ['R', 'AUTO', 'LAUNCH'].forEach((t, k) => { box(918, k * 85, 90, 86, '#26282b'); T(t, 961, 2 + k * 85 + 41, [32, 22, 16][k], (k === 0 ? d.gear === 'R' : k === 1 && d.gear !== 'R') ? '#d6d9de' : '#b4b8bf', 'center', 700); });
}
export { face };
