// What every saddle shares: the rider's leathers, the hand on the bar with all it holds, a top yoke for a bike that brings none of its own, and what they are made of.
// saddle.js puts them together for a bike of any measure; falce.js draws its own yoke and bars and takes the rider from here.
import { THREE, Parts, S, FEEL, mat4, on, lin, ss, curve, fillet, rrect } from './kit.js';
import { hand } from './hands.js';

const { CARPET: CUP, GLOSS, METAL, CARBON, STITCH, GLOVE, ARMOUR, LED, KNOB, RUBBER, HOT, SKIN, ACCENT, DARK, A: EDGE, B: GOLD } = S, V = (...a) => new THREE.Vector3(...a);
const flat = (y = 0) => mat4(0, y, 0, -Math.PI / 2); // a plate that lies on the yoke: its x to the right, its y forward

// ---------------------------------------------------------------- the rider: race leathers. The arm is an oval that runs from the wrist to the elbow; both the glove and the sleeve are cut from it, with the same panels
const ANG = [...lin(58, 122, 7), 125.5, ...lin(136, 404, 19), 414.5], N = ANG.length, oval = () => ANG.map((d) => { const a = (d / 180) * Math.PI, c = Math.cos(a), s = Math.sin(a); return [Math.sign(c) * Math.pow(Math.abs(c), 0.86), Math.sign(s) * Math.pow(Math.abs(s), 0.86), a]; });
/** what a strip of the arm is made of: the pale panel on top between two thin lines in the bike's colour, black leather round the rest */
const suit = (i) => (i < 6 ? S.SEAT : i === 6 || i === N - 1 ? STITCH : GLOVE);
/** the sleeve, in the arm's own space: z = 0 at the wrist, 1 at the elbow, 1 across = D.arm. The first fifth is all a rider sees of it, so that is where the work is */
export function sleeve() {
  const m = new Parts([0, 4, -0.6]), O = oval(), z = [0, 0.03, 0.045, ...lin(0.055, 0.125, 20), 0.14, ...lin(0.16, 0.3, 6), 0.5, 1];
  const wide = curve([[0, 0.84], [0.05, 0.9], [0.15, 1.02], [0.35, 1.2], [1, 1.5]]), rib = (q) => ss(0.05, 0.062, q) * ss(0.13, 0.118, q);
  m.loft(z.map((q) => O.map(([x, y, a]) => { const top = Math.max(0, Math.sin(a)), lace = Math.pow(1 - top, 0.4), // the pleats run round the outside and leave the panel alone
    fold = 0.034 * rib(q) * lace * Math.cos(((q - 0.055) / 0.07) * Math.PI * 2 * 4.5) + 0.022 * ss(0.13, 0.17, q) * ss(0.4, 0.2, q) * Math.sin(q * 95 + Math.cos(a) * 2.2 + 1) * lace, pan = a < 2.2 || a > 7.2 ? 0.03 : 0;
    const r = wide(q) * (1 + fold) + pan; return [x * r, y * r * 0.96, q]; })), (i) => (suit(i) === GLOVE ? S.SLEEVE : suit(i)), { loop: true, hard: 70, uv: (j, i) => [z[j] * 0.75, (i / N) * 0.27] });
  // the gauntlet turns with the arm, not with the bar: a strap round the wrist, then leather that opens over the sleeve to a hem with a real thickness. Here in metres, k = one of them in the arm's own space
  const R = 1 / 0.041, k = 1 / 0.747, ring = (d, x, y) => O.map((q) => [q[0] * x * R, q[1] * y * R, d * k]), skinUV = (d) => (j, i) => [d[j], (i / N) * 0.23];
  { const d = lin(0.012, 0.058, 8), w = curve([[0.012, 0.0352], [0.022, 0.0372], [0.044, 0.0405], [0.058, 0.0418]]), h = curve([[0.012, 0.0325], [0.022, 0.0352], [0.044, 0.0388], [0.058, 0.0402]]); m.loft(d.map((q) => ring(q, w(q), h(q))), suit, { loop: true, hard: 70, uv: skinUV(d) }); }
  m.loft([ring(0.0565, 0.0418, 0.0402), ring(0.057, 0.0434, 0.0418), ring(0.0585, 0.0442, 0.0426), ring(0.0605, 0.0436, 0.042), ring(0.0612, 0.042, 0.0404), ring(0.056, 0.036, 0.034)], RUBBER, { loop: true, hard: 70 });
  m.loft([ring(-0.0125, 0.03, 0.028), ring(-0.014, 0.0345, 0.0318), ring(-0.013, 0.0357, 0.0331), ring(0.0145, 0.0372, 0.0349), ring(0.0155, 0.0368, 0.0344), ring(0.0155, 0.035, 0.0325)], RUBBER, { loop: true, hard: 50 });
  { const T = new THREE.Matrix4().set(-R, 0, 0, 0, 0, 0, R, 0.0352 * R, 0, k, 0, 0.0005 * k, 0, 0, 0, 1); m.plate(on(T, 0, 0, 0.0014), rrect(0.034, 0.0165, 0.004, 3), 0.004, ARMOUR, { bevel: 0.0009 }); m.plate(on(T, 0, 0, 0.0018), rrect(0.022, 0.0028, 0.0012, 2), 0.001, STITCH, { bevel: 0.0003 }); } // the tab with its hard end
  return m.build();
}
// ---- the glove: the shared hand, its wrist brought in behind the bar, a hard shell on the knuckles, and a gauntlet of its own that runs down the arm
export function glove(m, M, elbow) {
  const first = m.i.length; // which of the triangles are this glove: a hand that strikes is not on the bar (cockpit.js, hand)
  const h = new Parts(); hand(h, new THREE.Matrix4()); { const I = []; for (let i = 0; i < h.i.length; i += 3) if (h.s[h.i[i]] === GLOVE) I.push(h.i[i], h.i[i + 1], h.i[i + 2]); h.i = I; } // its short cuff makes room for the long one
  const shell = (y, z, a, b, c) => h.ball(0.049, y, z, a, b, c, ARMOUR, 12, 7); shell(0.004, 0.012, 0.0075, 0.036, 0.0145); for (let k = 0; k < 3; k++) h.tube([[0.0572, 0.026 - k * 0.0212, 0.003, 0.0016, 0.0016], [0.0572, 0.026 - k * 0.0212, 0.021, 0.0016, 0.0016]], RUBBER, 2, 5);
  const k = 0.92; for (let i = 0; i < h.c; i++) { const z = h.p[i * 3 + 2], d = z - 0.02; if (d <= 0) continue; h.p[i * 3 + 1] += k * d; h.n[i * 3 + 2] -= k * h.n[i * 3 + 1]; const l = Math.hypot(h.n[i * 3], h.n[i * 3 + 1], h.n[i * 3 + 2]) || 1; for (let j = 0; j < 3; j++) h.n[i * 3 + j] /= l; }
  m.join(h, M); const W = V(0.088, -0.12 + k * 0.083, 0.103).applyMatrix4(M), A = V(0.054, -0.044 + k * 0.032, 0.052).applyMatrix4(M), out = elbow.clone().sub(W).normalize(), Q = (p, q, r) => [p.x, p.y, p.z, q, r];
  m.sweep([Q(A, 0.026, 0.0235), Q(A.clone().lerp(W, 0.45), 0.0312, 0.0275), Q(W.clone().addScaledVector(out, -0.012), 0.0322, 0.0292), Q(W.clone().addScaledVector(out, 0.008), 0.031, 0.028)], oval().map(([x, y]) => [x, y]), GLOVE, { n: 8, up: [0, 1, 0], cap: 0, hard: 70 }); // it ends inside the strap, which belongs to the arm (sleeve above)
  W.glove = [first, m.i.length]; return W;
}

/** the top yoke with all that stands on it, round the stem at 0: a bike of another kind may have it too (saddle.js) */
export function yoke(w) {
  // ---- the top yoke, in the stem's own axes: one block, pockets milled into it, a pinch bolt at each fork
  const FX = 0.099, arc = (cx, r, a0, a1, n) => lin(a0, a1, n).map((a) => [cx + Math.cos(a) * r, Math.sin(a) * r]);
  const top = [...arc(FX, 0.034, -1.9, 1.9, 13), [0.05, 0.023], [0.028, 0.034], [-0.028, 0.034], [-0.05, 0.023], ...arc(-FX, 0.034, Math.PI - 1.9, Math.PI + 1.9, 13), [-0.052, -0.021], [-0.03, -0.031], [0.03, -0.031], [0.052, -0.021]];
  const pocket = [1, -1].map((s) => { const o = fillet([[s * 0.031, -0.018], [s * 0.061, -0.0125], [s * 0.061, 0.013], [s * 0.031, 0.0215]], 0.005, 3); return s > 0 ? o : o.reverse(); });
  w.plate(flat(0.009), top, 0.02, METAL, { bevel: 0.0018, holes: pocket }); for (const o of pocket) w.face(flat(0.0015), o, DARK);
  for (const s of [1, -1]) {
    const F = (y) => mat4(s * FX, y, 0, -Math.PI / 2);
    w.turn(F(0.009), [[0.0262, 0], [0.0262, 0.0005], [0.0252, 0.0012], [0.0246, 0.0012, GOLD], [0.0246, 0.0085, GOLD], [0.0238, 0.0095, GOLD], [0.0216, 0.0095, DARK], [0.0212, 0.0082, DARK], [0.0205, 0.0082, METAL], [0.0205, 0.0125, METAL], [0.0195, 0.0135, METAL], [0.0138, 0.0135, METAL], [0.0132, 0.0125, DARK], [0.0001, 0.0125, DARK]], METAL, { seg: 34 });
    w.turn(F(0.0215), [[0.0118, 0], [0.0118, 0.0075], [0.0108, 0.0086], [0.0062, 0.0086]], s > 0 ? HOT : ACCENT, { seg: 6, hard: 20 }); w.turn(F(0.0215), [[0.0062, 0.0086, METAL], [0.0058, 0.0072, METAL], [0.0001, 0.0072, METAL]], METAL, { seg: 16 }); w.plate(on(F(0.0288), 0, 0, 0, 0, 0, s * 0.5), rrect(0.0098, 0.0016, 0.0004, 1), 0.0006, RUBBER, { bevel: 0.0001 }); // preload on the hexagon, damping on the screw
    w.cyl(s * FX, -0.1, 0, 0.0245, 0.0245, 0.18, GOLD, 'y', 26, false); w.turn(mat4(s * FX, -0.03, 0, Math.PI / 2), [[0.0245, 0], [0.0272, 0.001], [0.0272, 0.006], [0.0245, 0.007]], DARK, { seg: 24 }); // the fork below it
    w.bolt(mat4(s * 0.0715, -0.001, 0.0265, 0, s * 0.3), 0.0044, DARK); w.plate(mat4(s * FX, -0.001, 0.0344), rrect(0.0014, 0.017, 0.0005, 1), 0.004, RUBBER, { bevel: 0.0002 });
  }
  w.turn(mat4(0, 0.009, 0, -Math.PI / 2), [[0.0205, 0], [0.0205, 0.0018], [0.0195, 0.0026], [0.017, 0.0026]], METAL, { seg: 28 }); w.turn(mat4(0, 0.0112, 0, -Math.PI / 2), [[0.0168, 0], [0.0168, 0.0088], [0.0156, 0.01], [0.0112, 0.01], [0.0106, 0.009]], DARK, { seg: 6, hard: 20 }); w.turn(mat4(0, 0.0112, 0, -Math.PI / 2), [[0.0106, 0.0098, METAL], [0.0098, 0.0092, METAL], [0.0092, 0.001, RUBBER], [0.0001, 0.001, RUBBER]], METAL, { seg: 20 });
  // the steering damper across the front of it
  { const a = mat4(0.012, 0.0, -0.052, 0, Math.PI / 2); w.turn(on(a, 0, 0, -0.062), [[0.0001, 0], [0.0085, 0], [0.0095, 0.001], [0.0095, 0.016], [0.0082, 0.018, GOLD], [0.0082, 0.092, GOLD], [0.0095, 0.094, DARK], [0.0095, 0.108, DARK], [0.0085, 0.109, DARK], [0.0001, 0.109, DARK]], DARK, { seg: 18 }); w.cyl(-0.07, 0.0, -0.052, 0.0034, 0.0034, 0.05, METAL, 'x', 10); }
}
/** what one end of a bar carries: grip, lever, perch, reservoir, switches, hoses. M = how the bar lies there (x up, y in towards the stem, z to the rider), up = its x */
export function controls(t, M, s, up, { cup = true, hose = (r) => [[s * 0.134, -0.024, -0.075, r, r], [s * 0.088, -0.036, -0.071, r, r], [s * 0.06, -0.08, -0.08, r, r], [s * 0.058, -0.17, -0.105, r, r]], loom = (r) => [[s * 0.085, -0.055, -0.056, r, r], [s * 0.058, -0.16, -0.056, r, r]] } = {}) {
    const at = (x, y, q) => V(x, y, q).applyMatrix4(M).toArray(), B = (y) => on(M, 0, y, 0, -Math.PI / 2); // B: turned about the bar, its z runs in
    t.turn(on(M, 0, -0.07, 0, -Math.PI / 2), [[0.0001, -0.022, METAL], [0.0118, -0.022, METAL], [0.0145, -0.0195, METAL], [0.0145, -0.008, METAL], [0.0118, -0.006, DARK], [0.0118, 0.0, DARK], [0.0186, 0.0005, RUBBER], [0.0186, 0.004, RUBBER], [0.0158, 0.005, SKIN], [0.0158, 0.128, SKIN], [0.0186, 0.129, RUBBER], [0.0186, 0.133, RUBBER], [0.0112, 0.134, METAL], [0.0112, 0.245, METAL]], METAL, { seg: 20 });
    t.turn(on(M, 0, 0.172, 0, -Math.PI / 2), [[0.0112, 0], [0.0165, 0.0008], [0.0172, 0.002], [0.0172, 0.024], [0.0165, 0.0252], [0.0112, 0.026]], METAL, { seg: 22 }); // its collar
    // the lever: a flat blade, cranked at the pivot, thick at the end so that it stops a finger
    const lever = [[0.013, 0.104, -0.03, 0.9, 1], [0.013, 0.088, -0.05, 1.1, 1.1], [0.012, 0.05, -0.0605, 1, 1], [0.009, 0, -0.0615, 0.95, 0.9], [0.006, -0.045, -0.0595, 0.9, 0.85], [0.005, -0.066, -0.0615, 1, 1], [0.005, -0.076, -0.064, 1.3, 1.35]].map((p) => [...at(p[0], p[1], p[2]), p[3], p[4]]);
    t.sweep(lever, fillet([[-0.0055, -0.0042], [0.0055, -0.0042], [0.0055, 0.0042], [-0.0055, 0.0042]], 0.0022, 2), METAL, { n: 20, up: up.toArray() });
    t.turn(on(M, 0.013, 0.093, -0.043, 0, Math.PI / 2), [[0.0075, -0.006], [0.0075, 0.0062], [0.0066, 0.007], [0.0036, 0.007], [0.0032, 0.0055], [0.0001, 0.0055]], DARK, { seg: 16 }); t.knob(on(M, 0.0125, 0.071, -0.0515, -Math.PI / 2 + 0.3), 0.0075, 0.006, { side: ACCENT, cap: ACCENT, mark: null, seg: 16 });
    // the perch and the master cylinder
    t.sweep([at(0.0, 0.112, 0.006), at(0.006, 0.108, -0.018), at(0.012, 0.101, -0.036)].map((p) => [...p, 1]), rrect(0.022, 0.017, 0.004, 2), DARK, { n: 6, up: up.toArray() }); t.turn(B(0.1), [[0.0112, 0], [0.0168, 0.0006], [0.0168, 0.0215], [0.0112, 0.022]], DARK, { seg: 20 });
    if (cup) { const c = [at(0.013, 0.098, -0.034), at(0.014, 0.124, -0.054), at(0.015, 0.142, -0.068)]; t.tube([[...c[0], 0.0085, 0.0085], [...c[1], 0.0095, 0.0095], [...c[2], 0.0085, 0.0085]], METAL, 5, 14); t.tube([[...c[2], 0.006, 0.006], [...at(0.0155, 0.147, -0.072), 0.0062, 0.0062], [...at(0.0155, 0.15, -0.074), 0.0002, 0.0002]], GOLD, 3, 10);
      // the braided hose, down through the middle between the forks; and the cup with its fluid, upright, on a stay of its own
      t.tube([[...at(0.0155, 0.146, -0.071), 0.0036, 0.0036], ...hose(0.0034)], METAL, 18, 8);
      const r = s > 0 ? 0.0195 : 0.0145, h = s > 0 ? 0.032 : 0.025, R = V(...c[1]).add(V(s * 0.002, 0.027, 0.012)), up3 = mat4(R.x, R.y, R.z, -Math.PI / 2 + 0.12);
      t.turn(up3, [[0.0001, 0, DARK], [r * 0.8, 0, DARK], [r * 0.94, 0.002, CUP], [r, 0.005, CUP], [r, h * 0.42, CUP], [r, h * 0.42 + 0.0002, GLOSS], [r, h - 0.009, GLOSS], [r * 1.1, h - 0.0085, DARK], [r * 1.1, h - 0.001, DARK], [r * 1.04, h, DARK], [r * 0.72, h, DARK], [r * 0.7, h - 0.0008, METAL], [0.0001, h - 0.0008, METAL]], DARK, { seg: 24 }); for (const q of [1, -1]) t.bolt(on(up3, q * r * 0.42, 0, h - 0.0008), 0.0026, DARK);
      t.tube([[R.x, R.y + 0.001, R.z, 0.0042, 0.0042], [R.x - s * 0.002, R.y - 0.012, R.z - 0.006, 0.004, 0.004], [...at(0.018, 0.112, -0.044), 0.004, 0.004]], RUBBER, 6, 8); }
    // the switches: a box round the bar with its face turned up to the eye
    { const K = on(M, 0, 0.081, 0, 0, 0.72), F = on(K, -0.002, 0, 0.0225); t.plate(F, fillet([[-0.0215, -0.0165], [0.0215, -0.0165], [0.0215, 0.0165], [-0.0215, 0.0165]], 0.0055, 3), 0.041, DARK, { bevel: 0.0026 }); t.plate(on(F, 0, 0, 0.0003), rrect(0.034, 0.024, 0.0035, 3), 0.001, GLOSS, { bevel: 0.0003 });
      const turn = s > 0 ? Math.PI / 2 : -Math.PI / 2, P = (a, b) => on(F, a, b, 0.0006, 0, 0, turn); // the keys stand upright for the rider
      if (s > 0) { t.key(P(0.0105, 0), 0.0165, 0.0085, { slot: HOT, out: 0.0042 }); t.key(P(0, 0), 0.018, 0.0075, { out: 0.0028, mark: KNOB }); t.turn(on(F, -0.0105, 0, 0.0004), [[0.0052, 0], [0.0052, 0.0026], [0.0044, 0.0032], [0.0001, 0.0032]], ACCENT, { seg: 16 }); }
      else { t.key(P(0.0112, 0), 0.0165, 0.007, { out: 0.0032, mark: LED }); t.key(P(0.0005, 0.0052), 0.0085, 0.009, { out: 0.0026, mark: KNOB }); t.key(P(0.0005, -0.0052), 0.0085, 0.009, { out: 0.0026, mark: KNOB }); t.turn(on(F, -0.0108, 0, 0.0004), [[0.0058, 0], [0.0058, 0.0014], [0.0038, 0.002], [0.0036, 0.0052], [0.0028, 0.006], [0.0001, 0.006]], METAL, { seg: 14 }); }
      t.tube([[...at(-0.012, 0.092, 0.006), 0.0042, 0.0042], [...at(-0.016, 0.15, -0.012), 0.004, 0.004], ...loom(0.004)], RUBBER, 14, 7); }
    // the bow that keeps another bike's bar out of the lever
    t.sweep([[-0.0, -0.085, 0.001], [0.001, -0.1, -0.02], [0.004, -0.1, -0.05], [0.006, -0.082, -0.077], [0.007, -0.05, -0.083]].map((p) => [...at(...p), 1]), fillet([[-0.0032, -0.0075], [0.0032, -0.0075], [0.0032, 0.0075], [-0.0032, 0.0075]], 0.0024, 2), CARBON, { n: 16, up: up.toArray(), cap: 0.002 });
}

export const LOOK = (p) => { const line = p.line || '#8ff2ff', dim = (c, k) => new THREE.Color(c).multiplyScalar(k); return { dash: '#d6e4ff', thread: '#8d939e',
    slots: { [CUP]: ['#b5772a', 0.6, 0.18, FEEL.PLAIN], [METAL]: ['#7d8188', 0.95, 0.3, FEEL.BRUSHED], [GOLD]: ['#b98a3c', 1, 0.24, FEEL.PLAIN], [EDGE]: ['#8692a2', 1, 0.2, FEEL.PLAIN], [CARBON]: ['#292b31', 0.7, 0.18, FEEL.WEAVE], [DARK]: ['#1f2025', 0.6, 0.36, FEEL.PLAIN], [HOT]: ['#c4161c', 0.6, 0.3, FEEL.PLAIN], [SKIN]: ['#1b1c20', 0.3, 0.7, FEEL.LEATHER],
      [GLOVE]: ['#2a2b31', 0.32, 0.55, FEEL.LEATHER], [S.SLEEVE]: ['#26272d', 0.34, 0.55, FEEL.LEATHER], [S.SEAT]: ['#77787e', 0.3, 0.5, FEEL.LEATHER], [ARMOUR]: ['#3a3d45', 0.8, 0.24, FEEL.PLAIN], [STITCH]: [dim(line, 0.62), 0.2, 0.6, 0], [ACCENT]: [dim(line, 0.6), 0.9, 0.26, 0], [LED]: [line, 0, 1, 0, 0.7] } }; };
