// Shop lights that are lamps and not white cubes: a shade on a cord where the light hangs from a ceiling, a paper
// lamp in a wooden frame where it stands on a counter. The light block stays in the world (its light, rules, saves);
// only its cube is left out of the mesh and this is drawn in its cell. Same paint and light as the blocks.
import * as THREE from 'three';
import { ID, OPAQUE } from '../core/blocks.js';
import { Wire } from './props.js';

const LIGHT = ID.shoplight, PANEL = ID.konbini;
// which light blocks become lamps: `at` gives the block at a place
export function lampKind(id, x, y, z, at) {
  if (id === PANEL) return at(x, y - 1, z) === ID.darkwood && at(x, y + 1, z) === 0 && [[1, 0], [-1, 0], [0, 1], [0, -1]].every(([a, b]) => at(x + a, y, z + b) === 0) ? 2 : 0; // a light panel alone on a counter of dark wood is a lamp too
  if (id !== LIGHT) return 0;
  const below = at(x, y - 1, z), above = at(x, y + 1, z);
  if (below === 0) return 1; // hangs
  if (above === 0 && below !== 255 && OPAQUE[below] === 1) return 2; // stands
  return 0;
}

function plate(w, x, y, z, f, id) { // close the hole a missing cube leaves in its neighbour
  const P = [[[1, 0, 0], [1, 1, 0], [1, 1, 1], [1, 0, 1], [-1, 0, 0]], [[0, 0, 0], [0, 0, 1], [0, 1, 1], [0, 1, 0], [1, 0, 0]], [[0, 1, 0], [0, 1, 1], [1, 1, 1], [1, 1, 0], [0, -1, 0]], [[0, 0, 0], [1, 0, 0], [1, 0, 1], [0, 0, 1], [0, 1, 0]], [[0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1], [0, 0, -1]], [[0, 0, 0], [0, 1, 0], [1, 1, 0], [1, 0, 0], [0, 0, 1]]][f];
  const n = P[4], v = []; for (let i = 0; i < 4; i++) v.push(w._v([x + P[i][0] - n[0] * -0.001, y + P[i][1], z + P[i][2]], n, id));
  w.idx.push(v[0], v[1], v[2], v[0], v[2], v[3], v[0], v[2], v[1], v[0], v[3], v[2]);
}

export class Lamps {
  constructor(R) { this.R = R; this.dirty = true; this.t = 0; this.mesh = null; }
  drop() { if (this.mesh) { this.R.scene.remove(this.mesh); this.mesh.geometry.dispose(); this.mesh = null; } }
  build() {
    const R = this.R, w = R.world; this.drop(); this.dirty = false; if (!w) return;
    const { W, H, D, blocks } = w, at = (x, y, z) => (x < 0 || y < 0 || z < 0 || x >= W || y >= H || z >= D ? 0 : blocks[x + W * (z + D * y)]);
    const wire = new Wire(), lits = []; let n = 0;
    const N = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
    for (let y = 1; y < H - 1; y++) for (let z = 0; z < D; z++) for (let x = 0; x < W; x++) {
      const id = blocks[x + W * (z + D * y)]; if (id !== LIGHT && id !== PANEL) continue; const kind = lampKind(id, x, y, z, at); if (!kind) continue;
      const v0 = wire.pos.length / 3, cx = x + 0.5, cz = z + 0.5, WOOD = ID.darkwood, K = ID.black;
      for (let f = 0; f < 6; f++) { const b = at(x + N[f][0], y + N[f][1], z + N[f][2]); if (b && OPAQUE[b] === 1) plate(wire, x, y, z, f, f === 2 ? ID.darkwood : b); }
      if (kind === 1) {
        // a rose on the ceiling, a cord, an enamel shade, the bulb in it
        const top = y + 1, drop = 0.62 + 0.2 * (((x * 7 + z * 13) % 5) / 5), sy = top - drop;
        wire.tube([[cx, top - 0.001, cz], [cx, top - 0.06, cz]], 0.09, K, { seg: 8 });
        wire.tube([[cx, top - 0.05, cz], [cx, sy + 0.2, cz]], 0.014, K, { seg: 4 });
        wire.tube([[cx, sy + 0.22, cz], [cx, sy + 0.14, cz]], 0.055, WOOD, { seg: 8 });
        wire.tube([[cx, sy + 0.16, cz], [cx, sy + 0.1, cz], [cx, sy, cz]], 0.06, K, { r1: 0.36, seg: 12 });
        wire.tube([[cx, sy, cz], [cx, sy + 0.1, cz], [cx, sy + 0.155, cz]], 0.35, ID.cream, { r1: 0.06, seg: 12 }); // the white inside of the shade
        wire.lump([cx, sy + 0.03, cz], [0.1, 0.12, 0.1], ID.paperlamp, 8, 5);
      } else {
        // a paper lamp in a wooden frame: narrow at the foot, a board under it, a lid and a carrying bar on top
        const y0 = y + 0.1, y1 = y + 0.74, r0 = 0.2, r1 = 0.27, q = Math.PI / 4, sq = (i0) => { for (let i = i0; i < wire.pos.length / 3; i++) { const px = wire.pos[i * 3] - cx, pz = wire.pos[i * 3 + 2] - cz; wire.pos[i * 3] = cx + (px - pz) * 0.7071; wire.pos[i * 3 + 2] = cz + (px + pz) * 0.7071; const nx = wire.nor[i * 4], nz = wire.nor[i * 4 + 2]; wire.nor[i * 4] = (nx - nz) * 0.7071; wire.nor[i * 4 + 2] = (nx + nz) * 0.7071; } };
        const ring = (yy, rr, t) => { const p = []; for (let i = 0; i < 4; i++) p.push([cx + Math.cos(q + i * Math.PI / 2) * rr, yy, cz + Math.sin(q + i * Math.PI / 2) * rr]); wire.tube(p, t, WOOD, { seg: 4, shut: true }); };
        let b0 = wire.pos.length / 3; wire.tube([[cx, y0, cz], [cx, y1, cz]], r0, ID.paperlamp, { r1, seg: 4 }); sq(b0);
        b0 = wire.pos.length / 3; wire.tube([[cx, y, cz], [cx, y + 0.05, cz]], 0.4, WOOD, { seg: 4 }); wire.tube([[cx, y + 0.05, cz], [cx, y + 0.0501, cz]], 0.4, WOOD, { r1: 0.001, seg: 4 }); // the board
        wire.tube([[cx, y1, cz], [cx, y1 + 0.05, cz]], r1 * 1.25, WOOD, { seg: 4 }); wire.tube([[cx, y1 + 0.05, cz], [cx, y1 + 0.0501, cz]], r1 * 1.25, WOOD, { r1: 0.001, seg: 4 }); sq(b0); // the lid
        ring(y0 + 0.02, r0 * 1.06, 0.028); ring(y1 - 0.02, r1 * 1.05, 0.028); ring(y0 + (y1 - y0) * 0.36, (r0 + (r1 - r0) * 0.36) * 1.03, 0.012); ring(y0 + (y1 - y0) * 0.68, (r0 + (r1 - r0) * 0.68) * 1.03, 0.012);
        for (let i = 0; i < 4; i++) { const a2 = q + i * Math.PI / 2, c = Math.cos(a2), d = Math.sin(a2); wire.tube([[cx + c * r0 * 1.12, y + 0.04, cz + d * r0 * 1.12], [cx + c * r1 * 1.08, y1 + 0.02, cz + d * r1 * 1.08]], 0.03, WOOD, { seg: 4 }); }
        wire.tube([[cx - 0.2, y1 + 0.05, cz], [cx - 0.2, y1 + 0.2, cz], [cx + 0.2, y1 + 0.2, cz], [cx + 0.2, y1 + 0.05, cz]], 0.02, WOOD, { seg: 4 });
      }
      const l = w.sampleLight(x, y, z), nv = wire.pos.length / 3 - v0; lits.push([nv, (l & 15) * 17, ((l >> 4) & 15) * 17, ((l >> 8) & 15) * 17, (l >> 12) * 17]); n++;
    }
    if (!n) return;
    const m = wire.mesh(); let v = 0; for (const [nv, a, b, c, d] of lits) for (let i = 0; i < nv; i++, v++) { m.lit[v * 4] = a; m.lit[v * 4 + 1] = b; m.lit[v * 4 + 2] = c; m.lit[v * 4 + 3] = d; }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(m.pos, 3)); g.setAttribute('aDat', new THREE.BufferAttribute(m.dat, 4)); g.setAttribute('aLit', new THREE.BufferAttribute(m.lit, 4, true)); g.setAttribute('aNor', new THREE.BufferAttribute(m.nor, 4));
    g.setIndex(new THREE.BufferAttribute(m.idx, 1)); g.computeBoundingSphere();
    this.mesh = new THREE.Mesh(g, R.matOpaque); this.mesh.matrixAutoUpdate = false; R.scene.add(this.mesh); this.count = n; this.tris = m.idx.length / 3;
  }
  step(now) {
    if (!this.dirty || now - this.t < 160) return;
    this.t = now; const w = this.R.world, b = w.blocks, up = w.W * w.D; let sig = 0; for (let i = 0; i < b.length; i++) if (b[i] === LIGHT || b[i] === PANEL) sig = (Math.imul(sig, 31) + i * 4 + (b[i - up] ? 1 : 0) + (b[i + up] ? 2 : 0) + (b[i] === PANEL && b[i - up] === ID.darkwood ? 7 + (b[i + 1] ? 11 : 0) + (b[i - 1] ? 13 : 0) + (b[i + w.W] ? 17 : 0) + (b[i - w.W] ? 19 : 0) : 0)) | 0;
    if (sig !== this.sig || this.world !== w) { this.sig = sig; this.world = w; this.build(); } else this.dirty = false;
  }
  dispose() { this.drop(); }
}
