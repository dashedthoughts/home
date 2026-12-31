// DIVA 4: an inline four superbike, built from the measurements of the kind of machine it stands for, not by eye (tools/review/FIGURES.md has the sheet).
// Between the axles 1.43 m, 2.115 m from tyre to plate, 1.104 m to the top of the screen, 0.832 m to the seat, 0.74 m across the bars. The fork leans 23.5 degrees.
// diva-body.js = the panels, diva-parts.js = what they are bolted to; diva-form.js = the tools.
import { bodywork, mirrors } from './diva-body.js';
import { wheels, running, controls, AXLE } from './diva-parts.js';
import { tolerance } from './diva-form.js';

const ZF = AXLE.zf / 1000, ZR = AXLE.zr / 1000, RF = 0.2999, RR = 0.3259; // wheels(K) = [front, back], two meshes; controls = bars, levers, clocks

function build(q, given) {
  tolerance(q > 0.6 ? 1.4 : 7);
  const { Mesh, hi, rider, whole } = given, m = new Mesh(), glass = new Mesh(), parts = [], part = (n) => { parts.push([n, m.c]); }; // which points belong to what, so that it can be measured
  const K = { ...given, part, pair: (M, f) => { if (M !== m) return M.mirrorX(f); const i0 = parts.length, a = m.c, name = parts[i0 - 1]?.[0]; M.mirrorX(f); const n = (m.c - a) / 2, own = parts.slice(i0); parts.push([name, a + n], ...own.map(([k, c]) => [k, c + n])); return M; } };
  const [front, back] = wheels(K); running(K, m, glass, part); bodywork(K, m, glass, part, hi ? 15 : 60);
  const man = rider({ hip: [0.948, 0.35], chest: [1.078, 0.105], neck: [1.128, -0.1], head: { y: 1.178, z: -0.286, pitch: -0.31 }, shoulder: [0.172, 1.1, -0.095], elbow: [0.372, 0.893, -0.092], hand: [0.29, 0.856, -0.352], knee: [0.25, 0.786, 0.012], ankle: [0.224, 0.484, 0.342], toe: [0.234, 0.404, 0.206], back: 0.05, hump: 1 }, { hip: 0.14, chest: 0.26, head: 0.33, drop: 0.1, knee: 0.27 });
  const g = whole({ m, bars: (b) => { controls(K, b, part); mirrors(K, b, part); }, glass, man, L: 2.115, W: 0.31, wheels: [{ geo: front, z: ZF, R: RF, w: 0.12 }, { geo: back, z: ZR, R: RR, w: 0.2 }],
    lamps: { halo: 0.5, head: [[0, 0.836, -0.8], [0.07, 0.686, -0.785], [-0.07, 0.686, -0.785]], tail: [[0.036, 0.995, 0.96], [-0.036, 0.995, 0.96]], pipe: [[0.032, 0.89, 0.9], [-0.032, 0.89, 0.9], [0.1, 0.861, 0.79], [-0.1, 0.861, 0.79]] }, view: {} });
  g.body.userData.parts = parts; return g;
}

export default {
  build, opts: { caliper: '#b98a35', rim: '#141518', blue: ['#c9170f', 0.06, 0.1, 0, 0] },
  sits: { road: [0.33, 0.257], back: 0.08, top: [[-0.4, 0.93], [-0.2, 0.94], [0, 0.97], [0.15, 0.93], [0.25, 0.83], [0.4, 0.85], [0.5, 0.88], [0.55, 0.94], [0.6, 1.01]] /* seat and tank on the middle line, z and y */, tank: 0.158, peg: [0.25, 0.4155, 0.301], G: { hip: 0.115, chest: 0.26, drop: 0.1, knee: 0.27 } }, // half the width of the tank between his knees, and how far he goes off (saddle.js)
  seat: { eye: [0, 1.29, 0.05], tip: 0.2, base: [0.935, -0.8], head: [1.08, -0.45], wb: 0.12, wt: 0.17, style: 'bike', cut: 0.12, roof: 0, bike: true, clear: true },
  measure: { Z0: -0.894, Z1: 1.1, zf: ZF, zr: ZR, af: RF, ar: RR, ry: RF, rr: RR, sill: 0.126, hw: 0.235, ys: 0.86, yc: 0.965, edge: 0.13, low: 0.27, roof: 1, cz: [-0.36, 0.3], screen: [-0.4, -0.14], roofPanel: [-0.14, 0.18], rail: 0.9, faired: true },
};
