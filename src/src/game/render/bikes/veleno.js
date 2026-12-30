// VELENO V4: a V4 superbike, built from the measurements of the kind of machine it stands for, not by eye (tools/review/FIGURES.md has the sheet).
// Between the axles 1.469 m, 2.105 m from tyre to tyre, 1.17 m to the top of the screen, 0.85 m to the seat, 0.805 m across the mirrors. The fork leans 24.5 degrees.
// The arm of the back wheel is on the left only: from the right the wheel stands free. veleno-body.js = the panels, veleno-parts.js = what they are bolted to, veleno-form.js = how both are made.
import { bodywork } from './veleno-body.js';
import { works, wheel, AXLE } from './veleno-parts.js';
import { loft, rod, tolerance } from './veleno-form.js';

const ZF = AXLE.zf / 1000, ZR = AXLE.zr / 1000, RF = 0.3, RR = 0.336, { sin, cos, PI } = Math;

/** what the hands hold, the clocks and the mirrors: from the saddle it is left out and cabins/veleno.js draws its own */
function cockpit(K, b, part) {
  const { hi, pair, TRIM, RUBBER, METAL, LENS, CALIPER, lin } = K, n = (p, q) => (hi ? p : q);
  part('yoke'); loft(b, [[-150, 0], [-110, 1], [-60, 0.4], [0, 0.9], [60, 0.4], [110, 1], [150, 0]].map(([x, k]) => { const f = 16 + 22 * k, c = -452 + (Math.abs(x) < 80 ? 16 * (1 - Math.abs(x) / 80) : 0), y = 938; return [[x, y, c - f], [x, y + 7, c - f * 0.9], [x, y + 7, c + f * 0.9], [x, y, c + f], [x, y - 9, c + f * 0.8], [x, y - 9, c - f * 0.8], [x, y, c - f]]; }), METAL + 0.336, { a: n(3, 1), b: 1, creases: [1, 2, 3] });
  b.cyl(0, 0.947, -0.436, 0.017, 0.02, 0.014, METAL + 0.33, 'y', n(20, 8)); if (hi) b.cyl(0, 0.9545, -0.436, 0.009, 0.009, 0.003, RUBBER, 'y', 12);
  pair(b, () => { const cap = (r0, r1, h, up, k, s) => b.geo(new K.THREE.CylinderGeometry(r0, r1, h, k).rotateX(0.4276).translate(0.115, 0.944 + up * 0.91, -0.4555 + up * 0.415), s); cap(0.025, 0.0275, 0.014, 0, n(20, 9), METAL + 0.335); cap(0.0165, 0.0175, 0.012, 0.012, 6, CALIPER);
    part('grip'); rod(K, b, [[104, 896, -472, 24, 13], [136, 902, -462, 15, 12], [180, 902, -452, 11, 11]], METAL + 0.33, n(4, 2), n(12, 6)); rod(K, b, [[176, 903, -452, 10.8], [262, 888, -430, 10.8]], TRIM, 2, 8); rod(K, b, [[196, 900, -446, 19, 21], [224, 896, -439, 21, 24], [246, 891, -434, 17, 18]], RUBBER + 0.35, n(5, 2), n(10, 6), 0.7); if (hi) { b.box(0.215, 0.916, -0.428, 0.014, 0.008, 0.01, K.RED); b.box(0.232, 0.906, -0.421, 0.018, 0.006, 0.008, METAL); }
    rod(K, b, [[250, 890, -433, 18, 18], [256, 889, -431, 16.5, 16.5], [364, 851, -388, 16.5, 16.5]], RUBBER, n(5, 3), n(14, 6));
    rod(K, b, [[362, 851.5, -389, 18, 18], [372, 848, -385, 18.5, 18.5], [379, 845.5, -382, 16, 16]], METAL + 0.335, n(4, 2), n(16, 6)); b.cyl(0.38, 0.8453, -0.3816, 0.009, 0.009, 0.004, RUBBER, 'x', 8);
    // the lever, bent like a finger, with a ball at its end
    part('lever'); rod(K, b, [[196, 892, -486, 11, 9], [240, 872, -510, 7, 5.5], [300, 847, -506, 6.5, 4.5], [350, 828, -497, 6, 4.5], [384, 812, -490, 5, 4]], METAL + 0.33, n(9, 4), n(6, 5), 0.8); b.ball(0.385, 0.811, -0.49, 0.0082, 0.0082, 0.0082, METAL + 0.33, n(8, 5), n(6, 4)); rod(K, b, [[150, 905, -480, 9, 9], [205, 896, -486, 12, 11]], METAL + 0.3, 3, 8);
    part('mirrorArm'); rod(K, b, [[104, 938, -676, 14, 24], [130, 960, -660, 9, 20], [190, 1000, -630, 7.5, 15], [244, 1036, -604, 7, 12]], TRIM + 0.36, n(7, 3), n(9, 5), 0.8);
    // the mirror: a flat drop, sharp outside, its glass looking back
    part('mirror'); { const O = [[241, 1036], [251, 1070], [268, 1096], [295, 1113], [330, 1122], [365, 1123], [393, 1118], [404, 1103], [405, 1090], [398, 1070], [380, 1048], [350, 1036], [300, 1030], [256, 1027]], f = K.lin(0, 1, n(5, 3)), g = (k, t) => { const u = ((t % 1) + 1) % 1 * O.length, i = Math.floor(u) % O.length, j = (i + 1) % O.length, w = u - Math.floor(u), x = O[i][0] + (O[j][0] - O[i][0]) * w, y = O[i][1] + (O[j][1] - O[i][1]) * w, s = cos((k * PI) / 2), e = sin((k * PI) / 2), c = 1075 - 38 * e; return [322 + (x - 322) * s, c + (y - 1075) * s, -547 + (x - 322) * 0.06 * s - (y - 1075) * 0.38 * s - 96 * e]; };
      b.surf((k, t) => g(k, t).map((v) => v / 1000), f, lin(0, 1, n(25, 10)), TRIM + 0.37); b.surf((k, t) => { const [x, y, z] = g(0, t); return [(322 + (x - 322) * k) / 1000, (1075 + (y - 1075) * k) / 1000, (z + (1 - k) * (y - 1075) * 0.38 + 2) / 1000]; }, [0.01, 0.9], lin(0, 1, n(25, 10)), LENS); b.surf((k, t) => { const [x, y, z] = g(0, t); return [(322 + (x - 322) * k) / 1000, (1075 + (y - 1075) * k) / 1000, (z + (1 - k) * (y - 1075) * 0.38 + 2) / 1000]; }, [0.9, 1], lin(0, 1, n(25, 10)), TRIM); } });
  // the clocks: a flat pane in a dark frame, and the pot of the brake beside it
  part('dash'); b.box(0, 0.909, -0.6385, 0.176, 0.104, 0.036, RUBBER, { rx: -0.57 }); b.box(0, 0.9205, -0.6215, 0.156, 0.082, 0.014, LENS, { rx: -0.57 }); part('pots'); b.cyl(0.108, 0.98, -0.516, 0.0215, 0.0235, 0.04, RUBBER, 'y', n(18, 8)); b.cyl(0.108, 1.005, -0.516, 0.0245, 0.0245, 0.014, TRIM, 'y', n(18, 8)); b.cyl(-0.105, 0.974, -0.512, 0.0145, 0.016, 0.03, RUBBER, 'y', n(14, 7)); b.cyl(-0.105, 0.991, -0.512, 0.0165, 0.0165, 0.008, TRIM, 'y', n(14, 7)); if (hi) rod(K, b, [[105, 966, -510, 4], [130, 940, -494, 4], [160, 912, -482, 4]], RUBBER, 8, 6);
}

function build(q, given) {
  tolerance(q > 0.6 ? 1.1 : 6);
  const { Mesh, hi, rider, whole } = given, m = new Mesh(), glass = new Mesh(), parts = [], part = (n) => { parts.push([n, m.c]); }; // which points belong to what, so that it can be measured
  const K = { ...given, pair: (M, f) => { if (M !== m) return M.mirrorX(f); const i0 = parts.length, a = m.c, name = parts[i0 - 1]?.[0]; M.mirrorX(f); const n = (m.c - a) / 2, own = parts.slice(i0); parts.push([name, a + n], ...own.map(([k, c]) => [k, c + n])); return M; } };
  works(K, m, part); bodywork(K, m, glass, part, hi ? 15 : 46);
  const man = rider({ hip: [0.955, 0.4], chest: [1.075, 0.13], neck: [1.12, -0.12], head: { y: 1.172, z: -0.312, pitch: -0.31 }, shoulder: [0.172, 1.1, -0.09], elbow: [0.38, 0.895, -0.14], hand: [0.315, 0.872, -0.41], knee: [0.262, 0.8, 0.055], ankle: [0.226, 0.485, 0.362], toe: [0.234, 0.408, 0.218], back: 0.05, hump: 1 }, { hip: 0.14, chest: 0.26, head: 0.33, drop: 0.1, knee: 0.27 });
  const g = whole({ m, bars: (b) => cockpit(K, b, part), glass, man, L: 2.105, W: 0.33, wheels: [{ geo: wheel(K, { back: false }), z: ZF, R: RF, w: 0.121 }, { geo: wheel(K, { back: true }), z: ZR, R: RR, w: 0.2 }],
    lamps: { halo: 0.5, head: [[-0.13, 0.75, -0.8], [0.13, 0.75, -0.8]], tail: [[0, 0.98, 0.72]], pipe: [[0.14, 0.225, 0.36], [-0.14, 0.225, 0.36]] }, view: { back: -0.05 } });
  g.body.userData.parts = parts; return g;
}

export default {
  build, opts: { caliper: '#b98a35', rim: '#17181b', blue: ['#8d8168', 0.3, 0.42, 0, 0] /* the pale bronze of the engine covers */ },
  sits: { back: 0.045, top: [[-0.4, 0.91], [-0.3, 0.97], [-0.2, 1.02], [-0.1, 1.02], [0.05, 0.98], [0.1, 0.95], [0.2, 0.85], [0.35, 0.85], [0.45, 0.88], [0.55, 1.01]] /* seat and tank on the middle line, z and y */, peg: [0.235, 0.422, 0.2985], tank: 0.165, G: { hip: 0.115, chest: 0.26, drop: 0.1, knee: 0.27 } }, // half the width of the tank between his knees, and how far he goes off (saddle.js)
  seat: { eye: [0, 1.3, 0.1], tip: 0.2, base: [0.975, -0.82], head: [1.12, -0.47], wb: 0.12, wt: 0.17, style: 'bike', cut: 0.12, roof: 0, bike: true, clear: true },
  measure: { Z0: -0.87, Z1: 0.806, zf: ZF, zr: ZR, af: RF, ar: RR, ry: RF, rr: RR, sill: 0.14, hw: 0.27, ys: 0.88, yc: 0.98, edge: 0.13, low: 0.28, roof: 1, cz: [-0.38, 0.3], screen: [-0.38, -0.12], roofPanel: [-0.12, 0.18], rail: 0.9, faired: true },
};
