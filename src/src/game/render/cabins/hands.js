// A gloved right hand round a bar. The bar runs along y through the origin, +x is outside, +z faces the driver.
import { THREE, Parts, S, mat4, ss } from './kit.js';
const { GLOVE, ARMOUR, RUBBER, STITCH } = S;

/** a finger let go: the same bones, each joint turned less, so it rolls off the bar and never through it. p = [x, y, z, rx, ry]..., bent in xz */
const unroll = (p, k) => { const o = p.map((q) => [...q]); let was = null, a = 0; for (let i = 1; i < p.length; i++) { const dx = p[i][0] - p[i - 1][0], dz = p[i][2] - p[i - 1][2], l = Math.hypot(dx, dz), t = Math.atan2(dz, dx); if (was == null) a = t + k * 0.3; else { let d = t - was; d -= Math.PI * 2 * Math.round(d / (Math.PI * 2)); a += d * (1 - k * 0.88); } was = t; o[i][0] = o[i - 1][0] + Math.cos(a) * l; o[i][2] = o[i - 1][2] + Math.sin(a) * l; } return o; };
/** m = where it goes, M = how the bar lies there, r = how thick the bar is, open = 0 closed round it .. 1 flat, ready to take it or let it go (the same points in the same order) */
export function hand(m, M, r = 0.0158, open = 0) {
  const let_ = (p) => (open ? unroll(p, open) : p), lift = (p, q) => (open ? p.map((a, i) => a.map((x, k) => x + (q[i][k] - x) * open)) : p);
  const h = new Parts(), ball = (x, y, z, q, sl = GLOVE, ry = q, rz = q) => h.ball(x, y, z, q, ry, rz, sl, 9, 6);
  // palm and back: a slab from the wrist to the knuckles, lying on the outside of the bar
  h.tube([[0.07, -0.088, 0.078, 0.021, 0.026], [0.06, -0.058, 0.056, 0.021, 0.031], [0.047, -0.024, 0.034, 0.02, 0.037], [0.038, 0.001, 0.016, 0.017, 0.0405], [0.034, 0.005, 0.004, 0.0135, 0.0385], [0.032, 0.005, -0.002, 0.006, 0.034]], GLOVE, 11, 16, 0.8);
  ball(0.03, -0.014, 0.031, 0.0195, GLOVE, 0.028, 0.0175); // the heel of the thumb
  for (let k = 0; k < 4; k++) { // fingers: out over the bar, round the far side, tips tucked in
    const y = 0.036 - k * 0.0212, q = [0.0102, 0.0108, 0.0104, 0.009][k], out = [0, 0.002, 0.001, -0.003][k];
    h.tube(let_([[0.034 + out, y, 0.008, q * 1.12, q * 1.12], [0.032 + out, y + 0.001, -0.012, q * 1.08, q * 1.05], [0.016, y + 0.002, -0.0285, q, q], [-0.005, y + 0.001, -0.0285, q * 0.96, q * 0.96], [-0.0218, y - 0.0005, -0.0172, q * 0.94, q * 0.96], [-0.0268, y - 0.001, -0.001, q * 0.9, q * 0.94], [-0.0215, y - 0.0015, 0.0155, q * 0.86, q * 0.92], [-0.0125, y - 0.002, 0.0228, q * 0.76, q * 0.84], [-0.0068, y - 0.002, 0.0246, q * 0.5, q * 0.55], [-0.0045, y - 0.002, 0.025, 0.0004, 0.0004]]), GLOVE, 14, 8);
    ball(0.0405 + out, y, 0.003, 0.0068, GLOVE, 0.0088, 0.0125); // the pad over the knuckle
  }
  // the thumb lies up the near side of the bar, blunt, its last joint bent a little inwards
  h.tube(lift([[0.043, -0.036, 0.043, 0.016, 0.0155], [0.034, -0.01, 0.0395, 0.0142, 0.0138], [0.0235, 0.013, 0.034, 0.0122, 0.0118], [0.0145, 0.032, 0.029, 0.0112, 0.0106], [0.0065, 0.049, 0.0255, 0.0106, 0.0096], [0.0015, 0.0605, 0.0238, 0.0096, 0.0084], [-0.0015, 0.0672, 0.0228, 0.0066, 0.0058], [-0.0025, 0.0695, 0.0225, 0.0004, 0.0004]], [[0.043, -0.036, 0.043, 0.016, 0.0155], [0.043, -0.012, 0.0505, 0.0142, 0.0138], [0.0425, 0.01, 0.0575, 0.0122, 0.0118], [0.0415, 0.0285, 0.064, 0.0112, 0.0106], [0.04, 0.0445, 0.07, 0.0106, 0.0096], [0.0385, 0.055, 0.0735, 0.0096, 0.0084], [0.0375, 0.0612, 0.0755, 0.0066, 0.0058], [0.037, 0.0632, 0.0762, 0.0004, 0.0004]]), GLOVE, 13, 10);
  // cuff, and one strap in the car's colour
  h.tube([[0.063, -0.073, 0.067, 0.0262, 0.0302], [0.066, -0.08, 0.072, 0.0272, 0.0315], [0.078, -0.104, 0.091, 0.029, 0.034]], RUBBER, 5, 14, 0.85); h.tube([[0.0685, -0.0855, 0.0762, 0.0292, 0.0335], [0.0715, -0.0915, 0.0808, 0.0295, 0.034]], STITCH, 3, 14, 0.85); ball(0.087, -0.077, 0.087, 0.0045, ARMOUR, 0.0075, 0.0075);
  const d = 0.0158 - r; if (d) for (let i = 0; i < h.c; i++) { const x = h.p[i * 3], z = h.p[i * 3 + 2], q = Math.hypot(x, z) || 1, k = (q - d * ss(0.075, 0.03, q)) / q; h.p[i * 3] *= k; h.p[i * 3 + 2] *= k; } // a thinner bar: everything that holds it comes closer
  m.join(h, M); return m;
}
/** both hands on a rim of radius R in the xy plane. grip = how high they hold, radians above the middle. Says where the wrists are */
export function hands(m, R, { grip = 0.3, r = 0.0158, z = 0 } = {}) {
  return [1, -1].map((s) => { const M = mat4(s * Math.cos(grip) * R, Math.sin(grip) * R, z, 0, 0, s * grip, s, 1, 1); hand(m, M, r); return new THREE.Vector3(0.08, -0.106, 0.094).applyMatrix4(M); });
}
