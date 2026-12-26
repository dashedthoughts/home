// KURENAI: our own long bike. A bare spine from the headstock to a boat tail, two ribbed drums of cells slung under it, a tall thin wheel far out in front and a fat one behind.
// Wheelbase 1.95 m, seat 0.66 m, about 2.62 m long. Feet forward, the rider leaning back a little, two round lamps one over the other.
const ZF = -0.975, ZR = 0.975, RF = 0.36, RR = 0.335;

function build(q, K) {
  const { Mesh, hi, lin, TAU, mix, body, tube, pair, covered, spoked, arc, rider, whole, PAINT, STRIPE, TRIM, RUBBER, METAL, HEAD, TAIL, DRL, LENS, LINE, RIM } = K, m = new Mesh(), glass = new Mesh(), n = hi ? 28 : 14;
  // ---- the spine: from the headstock down to the seat in one line, and out over the back wheel to a point
  body(m, [[0, 0.88, -0.6, 0.05, 0.05], [0, 0.86, -0.42, 0.1, 0.08], [0, 0.79, -0.16, 0.125, 0.085], [0, 0.69, 0.1, 0.11, 0.06], [0, 0.61, 0.32, 0.12, 0.05]], PAINT, 0.85);
  body(m, [[0, 0.6, 0.42, 0.13, 0.05], [0, 0.72, 0.62, 0.155, 0.07], [0, 0.77, 0.84, 0.15, 0.066], [0, 0.74, 1.1, 0.1, 0.05], [0, 0.67, 1.32, 0.02, 0.016]], PAINT, 0.9, hi ? 22 : 10); body(m, [[0, 0.88, -0.44, 0.012, 0.066], [0, 0.815, -0.16, 0.012, 0.066], [0, 0.715, 0.08, 0.012, 0.04]], STRIPE, 0.7, 9, 8);
  body(m, [[0, 0.655, 0.16, 0.1, 0.026], [0, 0.63, 0.34, 0.165, 0.03], [0, 0.66, 0.5, 0.16, 0.034], [0, 0.755, 0.58, 0.12, 0.03]], RUBBER, 0.75);
  // ---- the drums: across the bike, ribs all round, a lit window in each end
  for (const [z, r] of [[-0.31, 0.175], [0.09, 0.195]]) { m.cyl(0, 0.36, z, r, r, 0.3, TRIM, 'x', n); for (let k = -4; k <= 4; k++) if (hi || k % 2 === 0) m.cyl(0, 0.36, z, r + 0.012, r + 0.012, 0.012, METAL, 'x', n).i.length; for (const s of [-1, 1]) { m.cyl(s * 0.165, 0.36, z, r * 0.94, r, 0.03, PAINT, 'x', n); m.surf((k, a) => [s * 0.183, 0.36 + Math.cos(a) * mix(r * 0.5, r * 0.62, k), z + Math.sin(a) * mix(r * 0.5, r * 0.62, k)], s > 0 ? [0, 1] : [1, 0], lin(0.5, 2.4, n), LINE); m.cyl(s * 0.18, 0.36, z, 0.03, 0.03, 0.02, METAL, 'x', 8); } }
  pair(m, () => {
    tube(m, [[0.05, 0.84, -0.55, 0.016, 0.016], [0.1, 0.56, -0.53, 0.016, 0.016], [0.11, 0.2, -0.36, 0.018, 0.018], [0.11, 0.155, 0.1, 0.018, 0.018], [0.12, 0.32, 0.38, 0.018, 0.018], [0.1, 0.6, 0.44, 0.016, 0.016]], METAL, hi ? 20 : 10, 8); // the cradle under them
    tube(m, [[0.12, 0.33, 0.36, 0.022, 0.03], [0.17, 0.335, 0.66, 0.018, 0.034], [0.17, RR, ZR, 0.022, 0.045]], TRIM, 8, 10, 0.8); tube(m, [[0.1, 0.58, 0.44, 0.024, 0.024], [0.155, 0.36, 0.74, 0.018, 0.018]], METAL, 5, 9);
    // a girder: two thin legs a side, tied together, a long way out
    for (const d of [0, 0.075]) tube(m, [[0.075, 0.9 - d * 0.3, -0.56 - d, 0.012, 0.012], [0.09, 0.62, -0.77 - d * 0.6, 0.012, 0.012], [0.085, RF, ZF, 0.014, 0.014]], METAL, 8, 8); m.box(0.085, 0.66, -0.76, 0.03, 0.03, 0.1, TRIM, { rx: 0.6 }); m.cyl(0.09, RF, ZF, 0.032, 0.032, 0.02, TRIM, 'x', 12);
    tube(m, [[0.1, 0.4, -0.5, 0.014, 0.014], [0.17, 0.41, -0.46, 0.014, 0.014], [0.27, 0.41, -0.4, 0.017, 0.017]], METAL, 5, 7); // a peg, far forward
    tube(m, [[0.06, 0.8, 1.1, 0.006, 0.012], [0.05, 0.75, 1.2, 0.006, 0.02], [0.03, 0.68, 1.28, 0.006, 0.012]], TAIL, 7, 6);
  });
  for (const [y, z, r] of [[0.83, -0.74, 0.075], [0.68, -0.8, 0.058]]) { m.cyl(0, y, z, r, r * 0.72, 0.12, TRIM, 'z', n); m.geo(new K.THREE.TorusGeometry(r, 0.008, 6, n).translate(0, y, z - 0.062), METAL); m.ball(0, y, z - 0.058, r * 0.82, r * 0.82, 0.016, HEAD, 14, 8); m.geo(new K.THREE.TorusGeometry(r * 0.88, 0.005, 5, n).translate(0, y, z - 0.068), DRL); }
  body(m, [[0, 0.52, 1.3, 0.05, 0.008], [0, 0.68, 1.12, 0.12, 0.012], [0, 0.705, 0.92, 0.13, 0.014]], TRIM, 0.6, 8, 9);
  const bars = (b) => { b.box(0, 0.93, -0.56, 0.17, 0.028, 0.09, METAL); b.cyl(0, 1.0, -0.6, 0.058, 0.05, 0.05, TRIM, 'z', n); b.surf((r, a) => [Math.cos(a) * r, 1.0 + Math.sin(a) * r, -0.573], [0.004, 0.05], lin(0, TAU, n), LENS); pair(b, () => { tube(b, [[0.06, 0.94, -0.56, 0.014, 0.014], [0.2, 1.05, -0.42, 0.014, 0.014], [0.34, 1.04, -0.18, 0.014, 0.014], [0.4, 0.97, 0.05, 0.018, 0.018]], RUBBER, 12, 9); tube(b, [[0.31, 1.05, -0.25, 0.005, 0.005], [0.34, 1.16, -0.3, 0.005, 0.005]], METAL, 3, 6); b.ball(0.35, 1.185, -0.3, 0.055, 0.055, 0.016, METAL, 14, 8); }); };
  glass.surf((t, u) => [Math.sin(u) * (0.075 + 0.02 * t), 0.94 + 0.1 * t, -0.73 + 0.07 * t + 0.05 * (1 - Math.cos(u))], lin(0, 1, 5), lin(-1.2, 1.2, 9), LENS);
  const mark = (w, s, x, r1) => { for (let k = 0; k < 7; k++) arc(w, s, x, (k / 7) * TAU, (k / 7) * TAU + 0.42, r1 * 0.36, r1 * 0.82, k ? RIM : LINE); };
  const man = rider({ hip: [0.76, 0.42], chest: [1.03, 0.45], neck: [1.29, 0.5], head: { y: 1.4, z: 0.46, pitch: 0.02 }, shoulder: [0.19, 1.23, 0.48], elbow: [0.37, 1.02, 0.3], hand: [0.385, 0.985, 0.01], knee: [0.23, 0.8, 0], ankle: [0.23, 0.44, -0.28], toe: [0.25, 0.49, -0.43], back: 0.04, hump: 0, hips: 0.1 }, { hip: 0.03, chest: 0.1, head: 0.12, drop: 0.03, knee: 0.08 });
  return whole({ m, bars, glass, man, L: 2.62, W: 0.36,
    wheels: [{ geo: spoked({ R: RF, w: 0.11, thick: 0.07, n: 9, fork: 0, disc: 0.15 }), z: ZF, R: RF, w: 0.11 }, { geo: covered({ R: RR, w: 0.24, thick: 0.115, dish: 0.03 }, mark), z: ZR, R: RR, w: 0.24 }],
    lamps: { head: [[0, 0.83, -0.83], [0, 0.68, -0.88]], tail: [[0, 0.75, 1.24]], pipe: [[-0.17, 0.36, 0.3], [0.17, 0.36, 0.3]] }, view: { back: 0.55, up: -0.05, hood: [0.62, 1.2], show: 5.3, end: 7, wreck: 7.9, aim: 0.66, box: [1.55, 0.44] } });
}

export default {
  build, opts: { rim: '#b9a27a' },
  seat: { eye: [0, 1.45, 0.38], tip: 0.2, base: [0.94, -0.73], head: [1.04, -0.66], wb: 0.075, wt: 0.095, style: 'bike', cut: 0.3, roof: 0, bike: true, clear: true },
  measure: { Z0: -1.335, Z1: 1.32, zf: ZF, zr: ZR, af: RF, ar: RR, ry: RF, rr: RR, sill: 0.56, hw: 0.14, ys: 0.8, yc: 0.86, edge: 0.1, low: 0.54, roof: 0.9, cz: [-0.55, 0.3], screen: [-0.55, -0.4], roofPanel: [-0.4, 0.1], rail: 0.8 },
};
