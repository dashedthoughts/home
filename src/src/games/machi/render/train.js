// The train on the viaduct: a commuter car of bare steel with a band of colour, drawn as a thing with a section,
// doors, glass with people standing behind it, gear under the floor and on the roof. Same vertex layout, paint and
// light as the blocks. One unit is half a metre; a car is 28 long and runs along z, its front at z = 28.
import { ID } from '../core/blocks.js';
import { Wire } from './props.js';

export const CAR = 28;
const hash = (a, b) => { let h = (a * 374761393 + b * 668265263) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
// half the section, from the sill up over the shoulder to the middle of the roof
const SECTION = [[2.5, 1.25], [2.7, 1.7], [2.7, 5.55], [2.62, 6.0], [2.36, 6.4], [1.8, 6.72], [1.0, 6.9], [0, 6.96]];

export function trainCar(kind = 'mid', seed = 1, lit = true) { // 'head': a cab at the front; 'tail': a cab at the back; 'mid': the car with the current collector
  const w = new Wire(), B = ID.black, S = ID.concrete, M = ID.metal, DOOR = ID.vendwhite;
  const quad = (a, b, c, d, n, id) => { const v = [a, b, c, d].map((p) => w._v(p, n, id)); w.idx.push(v[0], v[1], v[2], v[0], v[2], v[3], v[0], v[2], v[1], v[0], v[3], v[2]); };
  const box = (x0, y0, z0, x1, y1, z1, id) => {
    quad([x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [x1, y0, z1], [1, 0, 0], id); quad([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], [-1, 0, 0], id);
    quad([x0, y1, z0], [x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [0, 1, 0], id); quad([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], [0, -1, 0], id);
    quad([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], [0, 0, 1], id); quad([x0, y0, z0], [x0, y1, z0], [x1, y1, z0], [x1, y0, z0], [0, 0, -1], id);
  };
  // a flat piece on the side of the car (s = 1 right, -1 left), a hair proud of the steel
  const side = (s, z0, z1, y0, y1, id, out = 0.02) => { const x = s * (2.7 + out); quad([x, y0, z0], [x, y1, z0], [x, y1, z1], [x, y0, z1], [s, 0, 0], id); };
  // the shell
  const z0 = 0.2, z1 = CAR - 0.2, P = SECTION, nrm = P.map((p, i) => { const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1; return [dy / l, -dx / l]; });
  for (const s of [1, -1]) {
    const rows = P.map((p, i) => [w._v([s * p[0], p[1], z0], [s * nrm[i][0], nrm[i][1], 0], i > 2 ? M : S), w._v([s * p[0], p[1], z1], [s * nrm[i][0], nrm[i][1], 0], i > 2 ? M : S)]);
    for (let i = 0; i < P.length - 1; i++) { const a = rows[i], b = rows[i + 1]; w.idx.push(a[0], a[1], b[0], b[0], a[1], b[1], a[0], b[0], a[1], b[0], b[1], a[1]); }
  }
  quad([-2.5, 1.25, z0], [2.5, 1.25, z0], [2.5, 1.25, z1], [-2.5, 1.25, z1], [0, -1, 0], B);
  for (const [z, n] of [[z0, -1], [z1, 1]]) for (const s of [1, -1]) for (let i = 0; i < P.length - 1; i++) { const a = P[i], b = P[i + 1], v = [[s * a[0], a[1], z], [s * b[0], b[1], z], [0, b[1], z], [0, a[1], z]].map((p) => w._v(p, [0, 0, n], S)); w.idx.push(v[0], v[1], v[2], v[0], v[2], v[3], v[0], v[2], v[1], v[0], v[3], v[2]); }
  // sides: the band, three pairs of doors, the windows between, and who is riding
  const doors = [5.5, 14, 22.5], wins = [[1.3, 3.7], [7.3, 12.2], [15.8, 20.7], [24.3, 26.7]];
  for (const s of [1, -1]) {
    side(s, z0, z1, 2.5, 3.04, ID.tileblue); side(s, z0, z1, 2.36, 2.44, ID.vermilion); side(s, z0, z1, 1.25, 1.5, B, 0.0);
    side(s, z0, z1, 5.32, 5.5, M); // the rain strip over the doors
    for (const d of doors) {
      side(s, d - 1.34, d + 1.34, 1.72, 5.3, B, 0.03); // the dark of the gap round the leaves
      for (const k of [-1, 1]) { const a = d + k * 0.03, b = d + k * 1.28; side(s, Math.min(a, b), Math.max(a, b), 1.78, 5.24, DOOR, 0.045); side(s, Math.min(a, b) + 0.22, Math.max(a, b) - 0.22, 3.45, 4.95, (lit ? ID.konbini : ID.darkglass), 0.06); }
      side(s, d - 1.28, d + 1.28, 2.5, 3.04, ID.tileblue, 0.05);
    }
    wins.forEach(([a, b], wi) => {
      side(s, a - 0.1, b + 0.1, 3.2, 5.1, B, 0.03); side(s, a, b, 3.3, 5.0, (lit ? ID.konbini : ID.darkglass), 0.045);
      if (b - a > 3) side(s, (a + b) / 2 - 0.07, (a + b) / 2 + 0.07, 3.3, 5.0, B, 0.055); // a post in the long ones
      side(s, a, b, 4.42, 4.47, B, 0.055); // the top light opens
      // people: heads and shoulders against the light, some standing, some sitting with their backs to the glass
      const n = Math.floor((b - a) * (0.5 + hash(seed * 31 + wi, s + 7) * 0.9));
      for (let i = 0; i < n; i++) {
        const h = hash(seed * 131 + wi * 17 + i, s * 3 + 11), h2 = hash(i * 7 + wi, seed + s), zc = a + 0.35 + (b - a - 0.7) * hash(i * 13 + seed, wi * 5 + s), sit = h < 0.4, top = sit ? 3.78 + h2 * 0.1 : 4.5 + h2 * 0.38, sw = 0.24 + h2 * 0.08, x = s * 2.765;
        quad([x, 3.3, zc - sw - 0.05], [x, top - 0.26, zc - sw], [x, top - 0.26, zc + sw], [x, 3.3, zc + sw + 0.05], [s, 0, 0], B);
        const c = w._v([x, top - 0.02, zc], [s, 0, 0], B), ring = []; for (let k = 0; k < 8; k++) { const g = k / 8 * 6.283; ring.push(w._v([x, top - 0.02 + Math.sin(g) * 0.17, zc + Math.cos(g) * 0.14], [s, 0, 0], B)); } for (let k = 0; k < 8; k++) { const q = (k + 1) % 8; w.idx.push(c, ring[k], ring[q], c, ring[q], ring[k]); }
        if (!sit && h2 > 0.45) quad([x, top - 0.3, zc + sw - 0.02], [x, 5.0, zc + sw + 0.1], [x, 5.0, zc + sw + 0.19], [x, top - 0.4, zc + sw + 0.08], [s, 0, 0], B); // an arm up to the strap
      }
    });
  }
  // under the floor: two trucks with their wheels, boxes of gear between
  for (const zc of [4.6, CAR - 4.6]) {
    box(-1.9, 0.5, zc - 2.3, 1.9, 0.95, zc + 2.3, B);
    for (const dz of [-1.35, 1.35]) for (const s of [1, -1]) { w.tube([[s * 1.42, 0.55, zc + dz], [s * 1.62, 0.55, zc + dz]], 0.55, B, { seg: 12 }); w.tube([[s * 1.62, 0.55, zc + dz], [s * 1.64, 0.55, zc + dz]], 0.5, M, { r1: 0.12, seg: 12 }); }
    for (const s of [1, -1]) box(s * 1.95 - 0.12, 0.42, zc - 2.0, s * 1.95 + 0.12, 0.8, zc + 2.0, M);
  }
  for (const [a, b, s] of [[8.2, 11.6, 1], [12.4, 15, 1], [16, 19.6, 1], [8.6, 13, -1], [14, 16.4, -1], [17.2, 19.8, -1]]) box(s > 0 ? 1.1 : -2.4, 0.42, a, s > 0 ? 2.4 : -1.1, 1.25, b, B);
  // on the roof: coolers, and on the middle car the collector reaching for the wire
  for (const zc of [7.5, CAR - 7.5]) { box(-1.35, 6.9, zc - 2.2, 1.35, 7.32, zc + 2.2, ID.vendwhite); box(-1.2, 7.32, zc - 1.7, 1.2, 7.4, zc + 1.7, M); }
  if (kind === 'mid') {
    const zc = 14, y = 6.98; box(-0.9, y, zc - 1.3, 0.9, y + 0.12, zc + 1.3, B);
    for (const s of [1, -1]) { w.tube([[s * 0.7, y + 0.1, zc - 1.1], [s * 0.45, y + 0.95, zc + 0.5], [s * 0.6, y + 1.7, zc - 0.6]], 0.035, B, { seg: 4 }); w.tube([[s * 0.7, y + 0.1, zc + 1.1], [s * 0.45, y + 0.95, zc + 0.5]], 0.03, B, { seg: 4 }); }
    w.tube([[-1.15, y + 1.7, zc - 0.6], [1.15, y + 1.7, zc - 0.6]], 0.04, B, { seg: 4 }); w.tube([[-1.15, y + 1.7, zc - 0.82], [1.15, y + 1.7, zc - 0.82]], 0.03, B, { seg: 4 });
    for (const dz of [-0.9, 0.9]) for (const s of [1, -1]) w.tube([[s * 0.6, y + 0.12, zc + dz], [s * 0.6, y + 0.3, zc + dz]], 0.07, ID.vendwhite, { seg: 6 });
  }
  // the ends: a cab with its glass and lamps, or the dark folds of the way through to the next car
  const end = (z, n, cab) => {
    const q = (x0, y0, x1, y1, id, out) => { const zz = z + n * out; quad([x0, y0, zz], [x1, y0, zz], [x1, y1, zz], [x0, y1, zz], [0, 0, n], id); };
    if (!cab) { box(-1.05, 1.5, Math.min(z, z + n * 0.42), 1.05, 5.7, Math.max(z, z + n * 0.42), B); return; }
    q(-2.72, 1.25, 2.72, 2.2, B, 0.02); // the dark apron
    q(-2.3, 3.5, 2.3, 5.35, B, 0.02); q(-2.2, 3.58, -0.5, 5.27, ID.darkglass, 0.035); q(-0.38, 3.58, 2.2, 5.27, ID.darkglass, 0.035); // the screen, and the door beside the driver
    q(-2.7, 2.5, 2.7, 3.04, ID.tileblue, 0.02); q(-2.7, 2.36, 2.7, 2.44, ID.vermilion, 0.02);
    q(-1.1, 5.62, 1.1, 6.08, B, 0.02); q(-1.0, 5.68, 1.0, 6.02, ID.neonamber, 0.035); // where it is going
    for (const s of [1, -1]) { q(s * 1.75 - 0.36, 2.2, s * 1.75 + 0.36, 2.52, B, 0.03); q(s * 1.9 - 0.14, 2.26, s * 1.9 + 0.14, 2.46, n > 0 ? ID.konbini : ID.neonred, 0.045); q(s * 1.58 - 0.12, 2.26, s * 1.58 + 0.12, 2.46, n > 0 ? ID.shoplight : ID.neonred, 0.045); }
    box(-0.3, 0.9, Math.min(z, z + n * 0.5), 0.3, 1.3, Math.max(z, z + n * 0.5), B); // the coupler
    for (const s of [1, -1]) w.tube([[s * 2.45, 3.4, z + n * 0.05], [s * 2.45, 3.55, z + n * 0.3], [s * 2.2, 4.4, z + n * 0.12]], 0.025, B, { seg: 4 }); // wipers at rest
  };
  end(z1, 1, kind === 'head'); end(z0, -1, kind === 'tail');
  return w.mesh();
}
