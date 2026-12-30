// FALCE V4: a V4 superbike in a bare frame, built from the measurements of the kind of machine it stands for, not by eye (tools/review/FIGURES.md has the sheet).
// Between the axles 1.436 m, 2.055 m from guard to plate, 1.17 m to the top of the screen, 0.845 m to the seat, 0.735 m across the bars. The fork leans 24.5 degrees.
// falce-body.js = the panels, falce-parts.js = what they are bolted to, falce-force.js = what the patrol hangs on it; falce-form.js = the tools.
import { bodywork } from './falce-body.js';
import { works, wheel, AXLE } from './falce-parts.js';
import { force } from './falce-force.js';
import { loft, rod, outline, mix, clamp, tolerance } from './falce-form.js';
import { CARS } from '../../config.js';

const ZF = AXLE.zf / 1000, ZR = AXLE.zr / 1000, RF = 0.2999, RR = 0.3259, { sin, cos, PI } = Math;
/** measured on tyres that carry the machine and are pressed flat below by a few millimetres; ours are round, so all of it stands that much higher. metres */
export const stand = (z) => 0.0039 + ((z - ZF) / (ZR - ZF)) * 0.005;

/** what the hands hold, the clocks and the mirrors: from the saddle it is left out and cabins/ draws its own */
function cockpit(K, b, part) {
  const { hi, pair, TRIM, RUBBER, METAL, LENS, CALIPER, lin } = K, n = (p, q) => (hi ? p : q);
  part('yoke'); loft(b, [[-134, 0], [-102, 1], [-62, 0.45], [0, 0.75], [62, 0.45], [102, 1], [134, 0]].map(([x, k]) => { const f = 14 + 22 * k, c = -440 + (Math.abs(x) < 80 ? 14 * (1 - Math.abs(x) / 80) : 0), y = 916; return [[x, y, c - f], [x, y + 7, c - f * 0.9], [x, y + 7, c + f * 0.9], [x, y, c + f], [x, y - 11, c + f * 0.8], [x, y - 11, c - f * 0.8], [x, y, c - f]]; }), RUBBER + 0.3, { a: n(3, 1), b: 1, creases: [1, 2, 3] });
  b.cyl(0, 0.927, -0.424, 0.017, 0.019, 0.012, METAL + 0.336, 'y', n(22, 8)); if (hi) b.cyl(0, 0.934, -0.424, 0.009, 0.009, 0.003, RUBBER, 'y', 12); b.cyl(0, 0.932, -0.462, 0.019, 0.022, 0.026, RUBBER + 0.3, 'y', n(18, 8));
  pair(b, () => { const cap = (r0, r1, h, up, k, s) => b.geo(new K.THREE.CylinderGeometry(r0, r1, h, k).rotateX(0.4276).translate(0.102, 0.926 + up * 0.91, -0.4405 + up * 0.415), s); cap(0.0265, 0.0265, 0.016, 0, n(24, 9), CALIPER); cap(0.0215, 0.024, 0.006, 0.01, n(24, 9), METAL + 0.336); cap(0.0135, 0.0145, 0.012, 0.018, 6, CALIPER + 0.1);
    part('grip'); rod(K, b, [[102, 893, -455, 30, 14], [128, 900, -448, 17, 13], [168, 902, -440, 11, 11]], METAL + 0.33, n(4, 2), n(12, 6)); rod(K, b, [[164, 902, -441, 10.8], [240, 890, -420, 10.8]], TRIM, 2, 8);
    rod(K, b, [[178, 903, -436, 19, 21], [204, 899, -428, 22, 26], [226, 893, -422, 18, 19]], RUBBER + 0.33, n(3, 2), n(10, 6), 0.7); if (hi) { b.box(0.196, 0.92, -0.416, 0.014, 0.008, 0.012, K.STRIPE); b.box(0.212, 0.91, -0.41, 0.018, 0.006, 0.008, METAL); }
    rod(K, b, [[224, 893, -423, 20, 20], [230, 891, -421, 20, 20], [235, 889.5, -419, 16, 16], [326, 856.5, -374, 16, 16]], RUBBER, n(3, 2), n(12, 6)); rod(K, b, [[324, 857, -375, 21, 21], [330, 855, -372, 21, 21]], RUBBER, 1, n(14, 6)); if (hi) for (let k = 0; k < 3; k++) for (let j = 0; j < 2; j++) { const t = (k + (j % 2) * 0.5) / 3, a = 0.7 + j * 0.8, x = 246 + t * 72; b.box(x / 1000, (889.5 - (x - 235) * 0.363 + sin(a) * 16) / 1000, (-419 + (x - 235) * 0.495 + cos(a) * 16) / 1000, 0.009, 0.0022, 0.0022, RUBBER + 0.2, { rz: -0.35 }); }
    rod(K, b, [[329, 855, -371, 15, 15], [334, 853, -368, 17, 17], [354, 846, -357, 15, 15], [361, 843.5, -353, 10, 10]], RUBBER + 0.3, n(3, 2), n(12, 6)); b.ball(0.36, 0.8438, -0.3532, 0.004, 0.0095, 0.0095, TRIM, 8, 5);
    part('pots'); rod(K, b, [[140, 903, -470, 10, 10], [190, 898, -472, 13, 12]], METAL + 0.1, 3, 8); });
  // the levers: bent like a finger, a ball at the end. The right one stands a little closer and higher
  part('lever'); for (const [s, P] of [[1, [[186, 894, -478, 11, 9], [226, 876, -492, 7, 5.5], [284, 854, -484, 6.5, 4.5], [336, 836, -470, 6, 4.5], [368, 825.5, -461, 5, 4]]], [-1, [[184, 894, -480, 11, 9], [220, 876, -516, 7, 5.5], [272, 852, -522, 6.5, 4.5], [320, 834, -518, 6, 4.5], [346, 826, -514, 5, 4]]]]) { rod(K, b, P.map(([x, ...r]) => [s * x, ...r]), METAL + 0.336, n(7, 4), n(6, 5), 0.8); const e = P[4]; b.ball((s * e[0]) / 1000, e[1] / 1000, e[2] / 1000, 0.0085, 0.0085, 0.0085, METAL + 0.336, n(9, 5), n(7, 4)); }
  // the mirrors: a flat drop with a long pointed arm, far out in front of the hands
  pair(b, () => { part('mirror'); rod(K, b, [[153, 892, -698, 6, 20], [172, 915, -690, 7, 25], [206, 956, -664, 6.5, 20], [246, 1000, -632, 6, 14], [287, 1032, -604, 5.5, 12]], TRIM + 0.355, n(6, 3), n(9, 5), 0.8);
    // a wedge with six straight edges and small corners, folded once from its inner point to the outer end
    const O = [[277, 1034], [300, 1077], [394, 1081], [418, 1060], [395, 995], [361, 986]], T = hi ? outline(O.map(([x, y]) => [x, y, 6]), 2).pts : O, F = (x, y, d) => [x, y, -588 + (x - 350) * 0.1 + (y - 1040) * 0.12 + d], c = [345, 1036], ring = (k, h, y0, d) => [...T, T[0]].map(([x, y]) => F(c[0] + (x - c[0]) * k, y0 + (y - c[1]) * h, d)), put = (k, d) => ring(1 - k, 1 - k, c[1], d), nose = ring(0.7, 0.26, 1016, -94);
    loft(b, [put(0, 0), put(0, -8), ring(0.88, 0.7, 1029, -52), nose], TRIM + 0.36, { a: 1, b: 1, creases: hi ? [] : [1, 2, 3, 4, 5] }); const tip = nose.reduce((s, p) => s.map((v, e) => v + p[e] / nose.length), [0, 0, 0]); loft(b, [nose, nose.map(() => tip)], TRIM + 0.36, { a: 1, b: 1 }); loft(b, [put(0, 0), put(0.07, 1.5)], TRIM, { a: 1, b: 1 }); loft(b, [put(0.07, 1.5), put(0.99, 1.5)], LENS, { a: 1, b: 1 }); });
  // the clocks: one pane under a hood, the pot of the front brake on the right
  part('clocks'); { const box = (y, z, w, h, d, s) => b.box(0, y, z, w, h, d, s, { rx: -0.42 }); box(0.951, -0.562, 0.164, 0.098, 0.03, RUBBER + 0.2); box(0.953, -0.5455, 0.112, 0.064, 0.004, LENS); loft(b, [[-590, 1018, 60, 998, 80], [-566, 1012, 62, 996, 84], [-540, 1003, 64, 990, 86]].map(([z, y, w, y1, w1]) => [[-w1, y1 - 26, z], [-w1, y1, z], [-w, y, z], [0, y + 3, z], [w, y, z], [w1, y1, z], [w1, y1 - 26, z]]), RUBBER + 0.25, { a: 1, b: 1, creases: [1, 2, 4, 5] }); if (hi) for (const s of [-1, 1]) for (const k of [0, 1, 2]) b.ball(s * 0.0665, 0.935 + k * 0.016, -0.5405 - k * 0.007, 0.0032, 0.0032, 0.002, RUBBER + 0.35, 6, 4); }
  part('pots'); b.cyl(0.13, 0.973, -0.471, 0.021, 0.0215, 0.042, RUBBER, 'y', n(20, 8)); b.cyl(0.13, 0.9995, -0.471, 0.0235, 0.0235, 0.013, TRIM, 'y', n(20, 8)); rod(K, b, [[130, 954, -471, 6], [142, 930, -468, 6], [158, 908, -468, 6]], RUBBER, n(5, 2), 7); if (hi) { rod(K, b, [[-120, 925, -480, 4], [-60, 935, -505, 4], [0, 915, -520, 4]], RUBBER, 7, 6); rod(K, b, [[102, 944, -432, 4], [90, 975, -440, 4], [60, 968, -480, 4], [30, 930, -500, 4]], RUBBER, 8, 6); }
}

function build(q, given, police = false) {
  tolerance(q > 0.6 ? 1.4 : 7);
  const { Mesh, hi, rider, whole } = given, m = new Mesh(), glass = new Mesh(), parts = [], part = (n) => { parts.push([n, m.c]); }; // which points belong to what, so that it can be measured
  const K = { ...given, SKIN: police ? given.PAINT : given.SKIN, pair: (M, f) => { if (M !== m) return M.mirrorX(f); const i0 = parts.length, a = m.c, name = parts[i0 - 1]?.[0]; M.mirrorX(f); const n = (m.c - a) / 2, own = parts.slice(i0); parts.push([name, a + n], ...own.map(([k, c]) => [k, c + n])); return M; } };
  works(K, m, part); bodywork(K, m, glass, part, hi ? 15 : 46);
  if (police) force(K, m, glass);
  const man = rider({ hip: [0.95, 0.36], chest: [1.085, 0.1], neck: [1.138, -0.112], head: { y: 1.192, z: -0.3, pitch: -0.31 }, shoulder: [0.172, 1.112, -0.11], elbow: [0.37, 0.915, -0.12], hand: [0.282, 0.884, -0.391], knee: [0.255, 0.8, 0.02], ankle: [0.222, 0.482, 0.352], toe: [0.228, 0.402, 0.208], back: 0.05, hump: 1, force: police }, { hip: 0.14, chest: 0.26, head: 0.33, drop: 0.1, knee: 0.27 });
  const g = whole({ m, bars: (b) => cockpit(K, b, part), glass, man, L: 2.055, W: 0.31, wheels: [{ geo: wheel(K, { back: false }), z: ZF, R: RF, w: 0.12 }, { geo: wheel(K, { back: true }), z: ZR, R: RR, w: 0.2 }],
    lamps: { halo: 0.5, head: [[-0.14, 0.775, -0.73], [0.14, 0.775, -0.73], [0, 0.722, -0.815]], tail: [[0.06, 0.95, 0.77], [-0.06, 0.95, 0.77]], pipe: [[0.178, 0.67, 0.85]] }, view: {} });
  for (const e of [g.body, g.glass]) { const P = e.attributes.position.array; for (let i = 0; i < P.length; i += 3) P[i + 1] += stand(P[i + 2]); }
  g.body.userData.parts = parts; return g;
}

export default {
  build, force: true /* it has a form for the patrol */, opts: { caliper: '#b98a35', rim: '#17181b', metal: ['#73726f', 0.55, 0.36, 0, 0] /* brushed, not blue */, red: ['#151413', 0.035, 0.8, 0, 0] /* the seat: black, and in its own colour under its own paint */ },
  tint: { TARMAC: { body: '#101115', stripe: CARS.bike.second, line: '#ff2430', red: ['#c21a14', 0.035, 0.75, 0, 0] } }, // as it leaves the works: black, wings, shield, belly and seat red. Number 10 of LIVERIES (config.js)
  sits: { back: 0.07, top: [[-0.4, 0.88], [-0.3, 0.94], [-0.1, 0.99], [0.05, 0.99], [0.1, 0.96], [0.2, 0.845], [0.35, 0.852], [0.45, 0.89], [0.55, 0.96], [0.6, 1.01]] /* seat and tank on the middle line, z and y */, tank: 0.15, peg: [0.226, 0.413, 0.297], G: { hip: 0.115, chest: 0.26, drop: 0.1, knee: 0.27 } }, // half the width of the tank between his knees, and how far he goes off (saddle.js)
  seat: { eye: [0, 1.3, 0.07], tip: 0.2, base: [0.96, -0.8], head: [1.12, -0.45], wb: 0.12, wt: 0.17, style: 'bike', cut: 0.12, roof: 0, bike: true, clear: true },
  measure: { Z0: -0.847, Z1: 0.985, zf: ZF, zr: ZR, af: RF, ar: RR, ry: RF, rr: RR, sill: 0.13, hw: 0.25, ys: 0.88, yc: 0.98, edge: 0.13, low: 0.28, roof: 1, cz: [-0.36, 0.3], screen: [-0.38, -0.12], roofPanel: [-0.12, 0.18], rail: 0.9, faired: true },
};
