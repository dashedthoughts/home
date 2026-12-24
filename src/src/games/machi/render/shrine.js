// The stone lanterns and the gate of the shrine, drawn as carved stone and turned, painted timber in place of their
// stacks of blocks. The blocks stay in the world (rules, saves, walking into them); they are only left out of the mesh
// while the thing is whole. Take a block out of one and it falls back to plain blocks. Same paint and light as the blocks.
import * as THREE from 'three';
import { ID, OPAQUE } from '../core/blocks.js';
import { Wire } from './props.js';

const MASK = { m: null, W: 0, WD: 0 };
export const shrineHidden = (x, y, z) => MASK.m !== null && MASK.m[x + MASK.W * z + MASK.WD * y] === 1;
const LANTERN = [ID.stone, ID.pole, ID.stone, ID.paperlamp, ID.slabstone];
const FN = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];

export class Shrine {
  constructor(R) { this.R = R; this.dirty = true; this.t = 0; this.mesh = null; this.lanterns = []; this.gates = []; }
  drop() { if (this.mesh) { this.R.scene.remove(this.mesh); this.mesh.geometry.dispose(); this.mesh = null; } }
  // find what is whole. Returns true when the set of hidden blocks has changed
  analyse() {
    const w = this.R.world, { W, H, D, blocks } = w, WD = W * D, N = blocks.length, mask = new Uint8Array(N); this.lanterns = []; this.gates = [];
    for (let i = WD * 3; i < N - WD; i++) if (blocks[i] === LANTERN[3]) {
      let ok = true; for (let k = 0; k < 5; k++) if (blocks[i + (k - 3) * WD] !== LANTERN[k]) { ok = false; break; }
      if (!ok) continue; const y = ((i / WD) | 0) - 3, r = i % WD, z = (r / W) | 0, x = r - z * W; for (let k = 0; k < 5; k++) mask[i + (k - 3) * WD] = 1; this.lanterns.push([x, y, z]);
    }
    const g = w.meta && w.meta.landmarks && w.meta.landmarks.torii;
    if (g) {
      const [x0, y0, z, x1] = g, cx = (x0 + x1) / 2, at = (x, y) => w.get(x, y, z); let ok = Number.isInteger(cx);
      for (const x of [cx - 3, cx + 3]) for (let y = y0 + 1; y <= y0 + 9 && ok; y++) if (at(x, y) !== ID.vermilion) ok = false;
      for (let x = cx - 4; x <= cx + 4 && ok; x++) if (at(x, y0 + 7) !== ID.vermilion || at(x, y0 + 9) !== ID.vermilion || at(x, y0 + 10) !== ID.black) ok = false;
      if (ok) { for (let y = y0; y <= y0 + 11; y++) for (let x = x0; x <= x1; x++) if (at(x, y)) mask[x + W * z + WD * y] = 1; this.gates.push([cx, y0, z]); }
    }
    let changed = !MASK.m || MASK.m.length !== N; if (!changed) for (let i = 0; i < N; i++) if (MASK.m[i] !== mask[i]) { changed = true; break; }
    MASK.m = mask; MASK.W = W; MASK.WD = WD; this.world = w; return changed;
  }
  build() {
    const R = this.R, w = R.world; this.drop(); this.dirty = false; if (!w || (!this.lanterns.length && !this.gates.length)) return;
    const wire = new Wire(), lits = [], S = ID.stone, { W, D } = w, WD = W * D;
    const quad = (a, b, c, d, n, id) => { const v = [a, b, c, d].map((p) => wire._v(p, n, id)); wire.idx.push(v[0], v[1], v[2], v[0], v[2], v[3], v[0], v[2], v[1], v[0], v[3], v[2]); };
    const box = (x0, y0, z0, x1, y1, z1, id) => {
      quad([x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [x1, y0, z1], [1, 0, 0], id); quad([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], [-1, 0, 0], id); quad([x0, y1, z0], [x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [0, 1, 0], id);
      quad([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], [0, -1, 0], id); quad([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], [0, 0, 1], id); quad([x0, y0, z0], [x0, y1, z0], [x1, y1, z0], [x1, y0, z0], [0, 0, -1], id);
    };
    const col = (cx, cz, ys, rs, id, seg) => wire.tube(ys.map((y) => [cx, y, cz]), rs[0], id, { r1: rs[1], seg }); // an upright piece that widens or narrows
    const lid = (cx, y, cz, r, id, seg) => wire.tube([[cx, y, cz], [cx, y + 0.0005, cz]], r, id, { r1: 0.001, seg });
    // close the holes the missing cubes leave in what they stand on
    const plates = (cells) => { for (const [x, y, z] of cells) { const b = w.get(x, y, z); if (!b || OPAQUE[b] !== 1) continue; for (let f = 0; f < 6; f++) { const nx = x + FN[f][0], ny = y + FN[f][1], nz = z + FN[f][2], nb = w.get(nx, ny, nz); if (!nb || OPAQUE[nb] !== 1 || MASK.m[nx + W * nz + WD * ny]) continue; const o = FN[f], a = o[0] ? 0 : 1, c = o[0] || o[1] ? 2 : 1, p = [x + (o[0] > 0 ? 1 : 0), y + (o[1] > 0 ? 1 : 0), z + (o[2] > 0 ? 1 : 0)], q = (da, dc) => { const v = [...p]; v[a === 0 ? 0 : a] += 0; const r = [x, y, z]; r[o[0] ? 0 : o[1] ? 1 : 2] = p[o[0] ? 0 : o[1] ? 1 : 2]; const ax = o[0] ? [1, 2] : o[1] ? [0, 2] : [0, 1]; r[ax[0]] += da; r[ax[1]] += dc; return r; }; quad(q(0, 0), q(1, 0), q(1, 1), q(0, 1), [-o[0], -o[1], -o[2]], nb); } } };
    const mark = (v0, x, y, z) => { const l = w.sampleLight(x, y, z); lits.push([wire.pos.length / 3 - v0, (l & 15) * 17, ((l >> 4) & 15) * 17, ((l >> 8) & 15) * 17, (l >> 12) * 17]); };
    for (const [x, y, z] of this.lanterns) {
      const v0 = wire.pos.length / 3, cx = x + 0.5, cz = z + 0.5;
      plates([[x, y, z], [x, y + 2, z]]);
      col(cx, cz, [y, y + 0.24], [0.5, 0.5], S, 6); lid(cx, y + 0.24, cz, 0.5, S, 6); col(cx, cz, [y + 0.24, y + 0.44], [0.4, 0.34], S, 6); // the foot, two steps
      col(cx, cz, [y + 0.44, y + 1.2, y + 2.3], [0.2, 0.16], S, 8); col(cx, cz, [y + 1.22, y + 1.3, y + 1.38], [0.2, 0.2], S, 8); wire.lump([cx, y + 1.3, cz], [0.25, 0.09, 0.25], S, 8, 4); // the shaft with its knot
      col(cx, cz, [y + 2.3, y + 2.62], [0.2, 0.52], S, 6); col(cx, cz, [y + 2.62, y + 2.8], [0.52, 0.52], S, 6); lid(cx, y + 2.8, cz, 0.52, S, 6); // the table
      col(cx, cz, [y + 2.8, y + 3.66], [0.29, 0.29], ID.paperlamp, 6); // the light in its box
      for (let k = 0; k < 6; k++) { const a = k / 6 * 6.28318, px = cx + Math.cos(a) * 0.33, pz = cz + Math.sin(a) * 0.33; wire.tube([[px, y + 2.8, pz], [px, y + 3.66, pz]], 0.055, S, { seg: 4 }); }
      col(cx, cz, [y + 2.8, y + 2.9], [0.37, 0.37], S, 6); col(cx, cz, [y + 3.56, y + 3.66], [0.37, 0.37], S, 6);
      col(cx, cz, [y + 3.6, y + 3.7], [0.3, 0.74], S, 6); col(cx, cz, [y + 3.7, y + 3.86, y + 4.2], [0.76, 0.14], S, 6); // the roof, wide and low
      wire.lump([cx, y + 4.33, cz], [0.13, 0.19, 0.13], S, 6, 4);
      mark(v0, x + 1, y + 3, z);
    }
    for (const [cx0, y, z] of this.gates) {
      const v0 = wire.pos.length / 3, cx = cx0 + 0.5, zc = z + 0.5, V = ID.vermilion, K = ID.black, cells = [];
      for (let yy = y; yy <= y + 11; yy++) for (let xx = cx0 - 7; xx <= cx0 + 7; xx++) cells.push([xx, yy, z]); plates(cells);
      // a beam that follows a shallow curve, its ends lifting
      const beam = (half, yb, th, zh, lift, id, flare = 0) => { const n = 12; for (let i = 0; i < n; i++) { const a = -1 + 2 * i / n, b = -1 + 2 * (i + 1) / n, xa = cx + a * half, xb = cx + b * half, ya = yb + lift * a * a * a * a, yb2 = yb + lift * b * b * b * b, ta = th + flare * a * a, tb = th + flare * b * b;
        quad([xa, ya + ta, zc - zh], [xa, ya + ta, zc + zh], [xb, yb2 + tb, zc + zh], [xb, yb2 + tb, zc - zh], [0, 1, 0], id); quad([xa, ya, zc - zh], [xb, yb2, zc - zh], [xb, yb2, zc + zh], [xa, ya, zc + zh], [0, -1, 0], id);
        quad([xa, ya, zc + zh], [xb, yb2, zc + zh], [xb, yb2 + tb, zc + zh], [xa, ya + ta, zc + zh], [0, 0, 1], id); quad([xa, ya, zc - zh], [xa, ya + ta, zc - zh], [xb, yb2 + tb, zc - zh], [xb, yb2, zc - zh], [0, 0, -1], id); }
        for (const s of [-1, 1]) { const xe = cx + s * half, ye = yb + lift, te = th + flare; quad([xe, ye, zc - zh], [xe, ye + te, zc - zh], [xe, ye + te, zc + zh], [xe, ye, zc + zh], [s, 0, 0], id); } };
      for (const s of [-1, 1]) { // the posts lean in a little and stand in black sleeves
        const xb = cx + s * 3, xt = cx + s * 2.72; wire.tube([[xb, y, zc], [xb + (xt - xb) * 0.5, y + 4.9, zc], [xt, y + 9.75, zc]], 0.43, V, { r1: 0.36, seg: 10 });
        wire.tube([[xb, y, zc], [xb + (xt - xb) * 0.1, y + 0.95, zc]], 0.52, K, { seg: 10 }); wire.tube([[xb + (xt - xb) * 0.1, y + 0.95, zc], [xb + (xt - xb) * 0.1, y + 0.951, zc]], 0.52, K, { r1: 0.4, seg: 10 });
        box(xb + (xt - xb) * 0.76 - 0.5, y + 7.5, zc - 0.34, xb + (xt - xb) * 0.76 + 0.5, y + 7.72, zc + 0.34, K); // the wedges through the post
      }
      beam(4.25, y + 7.02, 0.6, 0.2, 0, V); // the tie
      box(cx - 0.42, y + 7.62, zc - 0.14, cx + 0.42, y + 9.36, zc + 0.14, V); box(cx - 0.33, y + 7.75, zc - 0.17, cx + 0.33, y + 9.24, zc + 0.17, ID.signboard); // the tablet
      beam(5.35, y + 9.36, 0.5, 0.3, 0.32, V); beam(6.35, y + 9.86, 0.5, 0.42, 0.62, K, 0.12); beam(6.55, y + 10.34, 0.1, 0.52, 0.76, ID.copper, 0.0); // the two top beams and their weather cap
      // the straw rope and its folded papers
      const rope = []; for (let i = 0; i <= 10; i++) { const a = -1 + i / 5; rope.push([cx + a * 2.55, y + 6.5 - 0.55 * (1 - a * a), zc + 0.44]); } wire.tube(rope, 0.1, ID.cream, { seg: 6 });
      for (const a of [-0.55, 0, 0.55]) { const px = cx + a * 2.55, py = y + 6.4 - 0.55 * (1 - a * a), zz = zc + 0.46; for (let k = 0; k < 3; k++) { const dx = (k % 2 ? 0.12 : -0.12); quad([px + dx - 0.13, py - k * 0.3, zz], [px + dx + 0.13, py - k * 0.3, zz], [px + dx + 0.13, py - k * 0.3 - 0.32, zz], [px + dx - 0.13, py - k * 0.3 - 0.32, zz], [0, 0, 1], ID.plaster); } }
      mark(v0, cx0, y + 5, z + 1);
    }
    const m = wire.mesh(); let v = 0; for (const [nv, a, b, c, d] of lits) for (let i = 0; i < nv; i++, v++) { m.lit[v * 4] = a; m.lit[v * 4 + 1] = b; m.lit[v * 4 + 2] = c; m.lit[v * 4 + 3] = d; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(m.pos, 3)); g.setAttribute('aDat', new THREE.BufferAttribute(m.dat, 4)); g.setAttribute('aLit', new THREE.BufferAttribute(m.lit, 4, true)); g.setAttribute('aNor', new THREE.BufferAttribute(m.nor, 4));
    g.setIndex(new THREE.BufferAttribute(m.idx, 1)); g.computeBoundingSphere();
    this.mesh = new THREE.Mesh(g, R.matOpaque); this.mesh.matrixAutoUpdate = false; R.scene.add(this.mesh); this.tris = m.idx.length / 3;
  }
  step(now) { if (!this.dirty || now - this.t < 160) return; this.t = now; if (this.analyse()) this.R.world.markAll(); this.build(); }
  dispose() { this.drop(); MASK.m = null; }
}
