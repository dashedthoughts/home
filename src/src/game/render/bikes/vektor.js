// VEKTOR: our own neon street bike. Its body is one open hoop: you see the street through the middle of it, and a line of light runs round the inside.
// Wheelbase 1.62 m, seat 0.8 m, about 2.28 m long. Closed wheels with three curved lights each, a tall blade of light for a face, two fins for a tail.
const ZF = -0.81, ZR = 0.81, R = 0.33;

function build(q, K) {
  const { Mesh, hi, lin, TAU, body, tube, pair, plate, covered, arc, rider, whole, PAINT, STRIPE, TRIM, RUBBER, METAL, HEAD, TAIL, DRL, LENS, LINE } = K, m = new Mesh(), glass = new Mesh(), n = hi ? 24 : 12;
  // ---- the hoop: a rounded shape leaning forward, thick below where the cells are, thin above under the rider
  const hoop = (a, grow = 0) => { const c = Math.cos(a), s = Math.sin(a), e = 0.72, z = Math.sign(c) * Math.abs(c) ** e * (0.4 + grow), y = Math.sign(s) * Math.abs(s) ** e * (0.225 + grow); return [y + 0.56, z + 0.02 - y * 0.35]; };
  const ring = (grow, rx, ry, slot, a0 = 0, a1 = TAU) => m.surf((a, b) => { const [y, z] = hoop(a, grow), [y1, z1] = hoop(a + 0.02, grow), l = Math.hypot(y1 - y, z1 - z) || 1, up = -(z1 - z) / l, bk = (y1 - y) / l, w = rx(a) * Math.sign(Math.cos(b)) * Math.abs(Math.cos(b)) ** 0.7, t = ry(a) * Math.sign(Math.sin(b)) * Math.abs(Math.sin(b)) ** 0.7; return [w, y - up * t, z - bk * t]; }, lin(a0, a1, hi ? 65 : 29), lin(0, TAU, hi ? 15 : 9), slot);
  const low = (a) => 0.5 - 0.5 * Math.sin(a); ring(0, (a) => 0.085 + 0.055 * low(a), (a) => 0.036 + 0.04 * low(a), PAINT); ring(-0.058, (a) => 0.03 + 0.02 * low(a), () => 0.022, TRIM); ring(-0.082, () => 0.016, () => 0.007, LINE);
  m.cyl(0, 0.36, 0.26, 0.105, 0.105, 0.25, METAL, 'x', n); for (const s of [-1, 1]) m.cyl(s * 0.128, 0.36, 0.26, 0.07, 0.07, 0.012, TRIM, 'x', n); // the motor sits in the lower back corner
  // ---- on top of it: a narrow shoulder the knees hold, the seat, and two fins that part behind it
  body(m, [[0, 0.88, -0.5, 0.06, 0.045], [0, 0.915, -0.34, 0.12, 0.075], [0, 0.915, -0.14, 0.135, 0.085], [0, 0.85, 0.08, 0.105, 0.065], [0, 0.8, 0.2, 0.09, 0.035]], STRIPE, 0.7); body(m, [[0, 0.785, 0.14, 0.09, 0.028], [0, 0.782, 0.34, 0.13, 0.026], [0, 0.825, 0.5, 0.11, 0.03], [0, 0.86, 0.56, 0.07, 0.016]], RUBBER, 0.7);
  pair(m, () => { tube(m, [[0.1, 0.74, 0.18, 0.02, 0.035], [0.12, 0.78, 0.42, 0.022, 0.04], [0.11, 0.87, 0.66, 0.018, 0.045], [0.1, 1.0, 0.92, 0.01, 0.022]], PAINT, hi ? 14 : 7, 10, 0.75); tube(m, [[0.122, 0.83, 0.6, 0.006, 0.009], [0.12, 0.9, 0.76, 0.006, 0.01], [0.106, 0.99, 0.928, 0.006, 0.012]], TAIL, 9, 6); tube(m, [[0.09, 0.9, -0.44, 0.005, 0.005], [0.136, 0.915, -0.18, 0.005, 0.005], [0.112, 0.85, 0.06, 0.005, 0.005]], LINE, 9, 5);
    // the back wheel hangs in a straight arm on each side, the front one in two flat blades
    tube(m, [[0.13, 0.36, 0.28, 0.022, 0.05], [0.15, 0.345, 0.55, 0.018, 0.038], [0.145, R, ZR, 0.02, 0.045]], TRIM, 8, 10, 0.7); plate(m, 0.105, [[-0.8, 0.29], [-0.86, 0.34], [-0.62, 0.92], [-0.5, 0.9], [-0.56, 0.7]], 0.026, TRIM); m.cyl(0.12, R, ZF, 0.036, 0.036, 0.02, METAL, 'x', n); tube(m, [[0.12, 0.38, 0.0, 0.012, 0.012], [0.21, 0.375, 0.16, 0.012, 0.012]], METAL, 3, 6); });
  // ---- the face: a shield no wider than the wheel, split from top to bottom by one blade of light
  body(m, [[0, 0.7, -0.77, 0.05, 0.05], [0, 0.82, -0.755, 0.1, 0.05], [0, 0.94, -0.68, 0.1, 0.045], [0, 1.0, -0.6, 0.06, 0.02]], PAINT, 0.7, 12, 12); tube(m, [[0, 0.68, -0.826, 0.008, 0.006], [0, 0.82, -0.808, 0.013, 0.009], [0, 0.95, -0.73, 0.01, 0.007]], HEAD, 9, 7); pair(m, () => tube(m, [[0.05, 0.76, -0.806, 0.004, 0.005], [0.085, 0.86, -0.77, 0.004, 0.005], [0.08, 0.95, -0.69, 0.004, 0.005]], DRL, 6, 5));
  const bars = (b) => { b.box(0, 0.965, -0.5, 0.2, 0.024, 0.06, TRIM); b.box(0, 1.035, -0.57, 0.24, 0.05, 0.012, LENS, { rx: -0.6 }); pair(b, () => { tube(b, [[0.06, 0.965, -0.5, 0.013, 0.013], [0.24, 0.985, -0.5, 0.013, 0.013], [0.39, 0.965, -0.45, 0.017, 0.017]], RUBBER, 7, 8); tube(b, [[0.39, 0.965, -0.45, 0.004, 0.012], [0.43, 1.0, -0.47, 0.004, 0.02]], TRIM, 4, 6); }); };
  glass.surf((t, u) => [Math.sin(u) * (0.1 + 0.03 * t), 0.965 + 0.1 * t, -0.71 + 0.15 * t + 0.06 * (1 - Math.cos(u))], lin(0, 1, 6), lin(-1.2, 1.2, 9), LENS);
  const mark = (w, s, x, r1) => { for (let k = 0; k < 3; k++) { const a = (k / 3) * TAU; arc(w, s, x, a, a + 1.35, r1 * 0.78, r1 * 0.86, LINE); arc(w, s, x, a + 0.7, a + 1.75, r1 * 0.42, r1 * 0.47, STRIPE); } };
  const man = rider({ hip: [0.9, 0.36], chest: [1.12, 0.17], neck: [1.26, -0.06], head: { y: 1.35, z: -0.18, pitch: -0.04 }, shoulder: [0.18, 1.22, -0.05], elbow: [0.36, 1.02, -0.16], hand: [0.34, 0.99, -0.47], knee: [0.23, 0.79, -0.04], ankle: [0.19, 0.43, 0.22], toe: [0.2, 0.38, 0.06], back: 0.04, hump: 0.6 }, { hip: 0.08, chest: 0.18, head: 0.22, drop: 0.06, knee: 0.2 });
  return whole({ m, bars, glass, man, L: 2.28, W: 0.34, wheels: [ZF, ZR].map((z, i) => ({ geo: covered({ R, w: i ? 0.18 : 0.14, thick: 0.088 }, mark), z, R, w: i ? 0.18 : 0.14 })),
    lamps: { head: [[0, 0.82, -0.84]], tail: [[0, 0.92, 0.95]], pipe: [[-0.14, 0.36, 0.42], [0.14, 0.36, 0.42]] }, view: { back: 0.1, hood: [0.52, 1.26] }, trail: 'sparks' });
}

export default {
  build, opts: { rim: '#c9ccd4' },
  seat: { eye: [0, 1.4, 0.06], tip: 0.2, base: [0.965, -0.71], head: [1.065, -0.56], wb: 0.1, wt: 0.13, style: 'bike', cut: 0.02, roof: 0, bike: true, clear: true },
  measure: { Z0: -1.14, Z1: 1.14, zf: ZF, zr: ZR, af: R, ar: R, ry: R, rr: R, sill: 0.34, hw: 0.14, ys: 0.84, yc: 0.98, edge: 0.1, low: 0.32, roof: 1, cz: [-0.5, 0.3], screen: [-0.5, -0.34], roofPanel: [-0.34, 0.1], rail: 0.88 },
};
