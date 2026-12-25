// MACHI chunk mesher: hidden-face culling, classic 4-level vertex AO, smooth coloured light, and the shapes that are not
// cubes: paper lanterns, poles, hanging cloth, sloped tile roofs, and crowns of leaves rounded over with sprays on them.
// Pure: returns typed arrays. Vertex = pos (3 f32) + dat (4 u8: id, face, ao, flags) + lit (4 u8: sky, r, g, b scaled 0..255) + nor (4 i8:
// normal, and the corner 1..4 of a spray). flags: 0 cube, 1 plant, 2 cloth, 4 spray, 5 round thing; + 16 * the edges of a face that
// stand free (bit 0 u-, 1 u+, 2 v-, 3 v+).
import { OPAQUE, SHAPE, TRANSPARENT, ID } from './blocks.js';
import { CS } from './world.js';

// face: 0 +X, 1 -X, 2 +Y, 3 -Y, 4 +Z, 5 -Z  => normal, origin offset, u, v (u x v = normal)
export const FACES = [
  { n: [1, 0, 0], o: [1, 0, 0], u: [0, 1, 0], v: [0, 0, 1] },
  { n: [-1, 0, 0], o: [0, 0, 0], u: [0, 0, 1], v: [0, 1, 0] },
  { n: [0, 1, 0], o: [0, 1, 0], u: [0, 0, 1], v: [1, 0, 0] },
  { n: [0, -1, 0], o: [0, 0, 0], u: [1, 0, 0], v: [0, 0, 1] },
  { n: [0, 0, 1], o: [0, 0, 1], u: [1, 0, 0], v: [0, 1, 0] },
  { n: [0, 0, -1], o: [0, 0, 0], u: [0, 1, 0], v: [1, 0, 0] },
];
// a hook for things drawn by their own file in place of their cubes (render/objects.js): return true to leave a block out of the mesh
export const HOOK = { hide: null };
const mix = (a, b, t) => a + (b - a) * t;
const CORNERS = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
// the piece of the world being meshed with a margin of three cells round it, in flat arrays: neighbours are a step away, never past an edge
const M = 3; let PB = new Uint8Array(1 << 14), PL = new Uint16Array(1 << 14);
// worked out once for each corner of the grid: the way out of a crown (4 numbers) and the height of a roof. A cell counts while its stamp is this mesh's
let LG = new Float64Array(1 << 16), LS = new Uint32Array(1 << 14), RG = new Float64Array(1 << 14), RS = new Uint32Array(1 << 14), stamp = 0;
// light is the mean of one to four cells, 0..15 -> 0..255
const MEAN = [0, 1, 2, 3, 4].map((n) => Uint8Array.from({ length: 64 }, (_, s) => (n ? Math.round(s * (17 / n)) : 0)));
// the 64 cells round a corner that say how leaves thin out: how much each counts, and that times where it stands
const NEAR = []; for (let j = -2; j < 2; j++) for (let k = -2; k < 2; k++) for (let i = -2; i < 2; i++) { const w = (i === -2 || i === 1 ? 0.45 : 1) * (j === -2 || j === 1 ? 0.45 : 1) * (k === -2 || k === 1 ? 0.45 : 1); NEAR.push({ i, j, k, w }); }
const NW = Float64Array.from(NEAR, (q) => q.w), NX = Float64Array.from(NEAR, (q) => (q.i + 0.5) * q.w), NY = Float64Array.from(NEAR, (q) => (q.j + 0.5) * q.w), NZ = Float64Array.from(NEAR, (q) => (q.k + 0.5) * q.w), NAT = new Int32Array(64);
const SAKURA = ID.sakura, LEAVES = ID.leaves, ROOF = ID.rooftile, COPPER = ID.copper, SLABR = ID.slabroof, SLABC = ID.slabcopper, WATER = ID.water, GLASS = ID.glass, CROSS = 8, CURTAIN = 9;

class Buf {
  constructor(maxV) { this.pos = new Float32Array(maxV * 3); this.dat = new Uint8Array(maxV * 4); this.lit = new Uint8Array(maxV * 4); this.nor = new Int8Array(maxV * 4); this.idx = new Uint32Array(maxV * 1.5); this.nv = 0; this.ni = 0; this.max = maxV; }
  reset() { this.nv = 0; this.ni = 0; }
  grow() {
    const n = this.max * 2, o = this;
    const p = new Float32Array(n * 3); p.set(o.pos); const d = new Uint8Array(n * 4); d.set(o.dat); const l = new Uint8Array(n * 4); l.set(o.lit); const nn = new Int8Array(n * 4); nn.set(o.nor); this.nor = nn; const ix = new Uint32Array(n * 1.5); ix.set(o.idx);
    this.pos = p; this.dat = d; this.lit = l; this.idx = ix; this.max = n;
  }
  out() {
    return { pos: this.pos.slice(0, this.nv * 3), dat: this.dat.slice(0, this.nv * 4), lit: this.lit.slice(0, this.nv * 4), nor: this.nor.slice(0, this.nv * 4), idx: this.idx.slice(0, this.ni), nv: this.nv, ni: this.ni };
  }
}
const OP = new Buf(1 << 15), TR = new Buf(1 << 13);

export function meshChunk(world, ci) {
  const cx = ci % world.cx, cz = ((ci / world.cx) | 0) % world.cz, cy = (ci / (world.cx * world.cz)) | 0;
  return meshRegion(world, cx * CS, cy * CS, cz * CS, Math.min(world.W, cx * CS + CS), Math.min(world.H, cy * CS + CS), Math.min(world.D, cz * CS + CS));
}

export function meshRegion(world, x0, y0, z0, x1, y1, z1, opts = {}) {
  const { W, H, D, blocks, light } = world;
  const flat = !!opts.flat; // models: no world light, full sky
  OP.reset(); TR.reset();
  const SZ = x1 - x0 + 2 * M, SY = SZ * (z1 - z0 + 2 * M), size = SY * (y1 - y0 + 2 * M), X0 = x0 - M, Y0 = y0 - M, Z0 = z0 - M; // a step in z, a step in y
  if (size > PB.length) { PB = new Uint8Array(size); PL = new Uint16Array(size); LG = new Float64Array(size * 4); LS = new Uint32Array(size); RG = new Float64Array(size); RS = new Uint32Array(size); }
  stamp++; PB.fill(0, 0, size); PL.fill(15, 0, size); // past the edge and over the top: nothing, in full light. Under the floor: solid and dark
  const xa = Math.max(0, X0), xb = Math.min(W, x1 + M);
  for (let y = Y0; y < Math.min(H, y1 + M); y++) for (let z = Math.max(0, Z0); z < Math.min(D, z1 + M); z++) {
    const o = xa - X0 + SZ * (z - Z0) + SY * (y - Y0), a = W * (z + D * y); if (y < 0) { PB.fill(255, o, o + xb - xa); if (!flat) PL.fill(0, o, o + xb - xa); continue; }
    PB.set(blocks.subarray(a + xa, a + xb), o); if (!flat) PL.set(light.subarray(a + xa, a + xb), o);
  }
  const cell = (x, y, z) => x - X0 + SZ * (z - Z0) + SY * (y - Y0), blk = (x, y, z) => PB[cell(x, y, z)], lit = (x, y, z) => PL[cell(x, y, z)];
  const step = (d) => d[0] + d[1] * SY + d[2] * SZ, SN = FACES.map((F) => step(F.n)), SU = FACES.map((F) => step(F.u)), SV = FACES.map((F) => step(F.v)); for (let q = 0; q < 64; q++) NAT[q] = NEAR[q].i + NEAR[q].j * SY + NEAR[q].k * SZ;
  const opq = (b) => b === 255 || OPAQUE[b] === 1;
  const hash = (x, y, z) => { let h = (x * 374761393 + y * 668265263 + z * 2147483647) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  const isLeaf = (b) => b === SAKURA || b === LEAVES, isRoof = (b) => b === ROOF || b === COPPER || b === SLABR || b === SLABC;
  // how the leaves thin out around a corner of the grid: which way is out, and how full it is there
  const G = [0, 0, 0, 0], leafAt = (X, Y, Z) => {
    const at = cell(X, Y, Z), o = at * 4;
    if (LS[at] !== stamp) {
      let gx = 0, gy = 0, gz = 0, n = 0; for (let q = 0; q < 64; q++) if (isLeaf(PB[at + NAT[q]])) { gx += NX[q]; gy += NY[q]; gz += NZ[q]; n += NW[q]; }
      const l = Math.hypot(gx, gy, gz) || 1; LS[at] = stamp; LG[o] = -gx / l; LG[o + 1] = -gy / l; LG[o + 2] = -gz / l; LG[o + 3] = n / 24.4;
    }
    G[0] = LG[o]; G[1] = LG[o + 1]; G[2] = LG[o + 2]; G[3] = LG[o + 3]; return G;
  };
  // the height of a tiled roof over a corner of the grid: the mean of the columns that meet there, so steps become a slope
  const roofTop = (x, y, z) => { for (let j = 1; j >= -1; j--) { const b = blk(x, y + j, z); if (isRoof(b)) { const a = blk(x, y + j + 1, z); return isRoof(a) || (a && a !== 255 && !SHAPE[a]) ? NaN : y + j + (SHAPE[b] === 1 ? 0.5 : 1); } } return -1; };
  const roofAt = (X, y, Z) => { const at = cell(X, y, Z); if (RS[at] !== stamp) { RS[at] = stamp; RG[at] = roofMean(X, y, Z); } return RG[at]; };
  const roofMean = (X, y, Z) => { let s = 0, n = 0, m = 0; for (const [a, b] of [[-1, -1], [0, -1], [-1, 0], [0, 0]]) { const h = roofTop(X + a, y, Z + b); if (h !== h) return NaN; if (h >= 0) { s += h; n++; } else m++; } return n ? s / n - (m ? 0.12 : 0) : NaN; };

  const cu2 = (v, d) => (v === v ? v : d);
  const quad = (buf, x, y, z, f, id, aoArr, litArr, flags, dy0, dy1) => {
    if (buf.nv + 4 > buf.max) buf.grow();
    const F = FACES[f], v0 = buf.nv;
    for (let c = 0; c < 4; c++) {
      const cu = c === 1 || c === 2 ? 1 : 0, cv = c > 1 ? 1 : 0;
      let px = x + F.o[0] + F.u[0] * cu + F.v[0] * cv;
      let py = y + F.o[1] + F.u[1] * cu + F.v[1] * cv;
      const pz = z + F.o[2] + F.u[2] * cu + F.v[2] * cv;
      const up = py > y + 0.5; if (dy1 !== 1 && up) py = y + dy1; // lowered top (water surface)
      const k = (v0 + c);
      let nx = F.n[0], ny = F.n[1], nz = F.n[2], ox = 0, oy = 0, oz = 0;
      if (!flat && isLeaf(id)) { // a crown, not a stack of boxes
        leafAt(px, py, pz); const h = hash(px, py, pz), b = 0.1 + 0.95 * Math.max(0, 0.62 - G[3]) - h * 0.34; nx = G[0]; ny = G[1]; nz = G[2]; ox = -nx * b; oy = -ny * b; oz = -nz * b;
      } else if (!flat && isRoof(id) && (f === 2 || (f !== 3 && !isRoof(blk(x, y + 1, z))))) {
        const h = roofAt(px, y, pz);
        if (h === h) { if (up) oy = h - py; else if (h > py - 0.6 && isRoof(blk(x + F.n[0], y - 1, z + F.n[2]))) oy = Math.min(0.5, h - py); }
        if (f === 2) { const e = roofAt(px + 1, y, pz), w2 = roofAt(px - 1, y, pz), s2 = roofAt(px, y, pz + 1), n2 = roofAt(px, y, pz - 1), hh = h === h ? h : y + 1, dx = (cu2(e, hh) - cu2(w2, hh)) / 2, dz = (cu2(s2, hh) - cu2(n2, hh)) / 2, l = Math.hypot(dx, 1, dz); nx = -dx / l; ny = 1 / l; nz = -dz / l; }
      }
      buf.pos[k * 3] = px + ox; buf.pos[k * 3 + 1] = py + oy; buf.pos[k * 3 + 2] = pz + oz; buf.nor[k * 4] = nx * 127; buf.nor[k * 4 + 1] = ny * 127; buf.nor[k * 4 + 2] = nz * 127; buf.nor[k * 4 + 3] = 0;
      buf.dat[k * 4] = id; buf.dat[k * 4 + 1] = f; buf.dat[k * 4 + 2] = aoArr[c]; buf.dat[k * 4 + 3] = flags;
      buf.lit[k * 4] = litArr[c * 4]; buf.lit[k * 4 + 1] = litArr[c * 4 + 1]; buf.lit[k * 4 + 2] = litArr[c * 4 + 2]; buf.lit[k * 4 + 3] = litArr[c * 4 + 3];
    }
    const i = buf.ni;
    // flip the diagonal so AO/light interpolates without the anisotropy artefact
    const b0 = aoArr[0] * 16 + litArr[0], b1 = aoArr[1] * 16 + litArr[4], b2 = aoArr[2] * 16 + litArr[8], b3 = aoArr[3] * 16 + litArr[12];
    if (b0 + b2 < b1 + b3) { buf.idx[i] = v0 + 1; buf.idx[i + 1] = v0 + 2; buf.idx[i + 2] = v0 + 3; buf.idx[i + 3] = v0 + 1; buf.idx[i + 4] = v0 + 3; buf.idx[i + 5] = v0; }
    else { buf.idx[i] = v0; buf.idx[i + 1] = v0 + 1; buf.idx[i + 2] = v0 + 2; buf.idx[i + 3] = v0; buf.idx[i + 4] = v0 + 2; buf.idx[i + 5] = v0 + 3; }
    buf.nv += 4; buf.ni += 6;
  };
  const litB = new Uint8Array(16), aoB = new Uint8Array(4);
  // full-voxel face with AO + smooth light sampled in the neighbour layer
  const cubeFace = (buf, x, y, z, f, id, dy1) => {
    const at = cell(x, y, z), up = at + SN[f], U = SU[f], V = SV[f], l0 = PL[up];
    for (let c = 0; c < 4; c++) {
      const a = up + (c === 1 || c === 2 ? U : -U), v = c > 1 ? V : -V, b = up + v, q = a + v; // along one edge, along the other, and the corner between
      const s1 = opq(PB[a]) ? 1 : 0, s2 = opq(PB[b]) ? 1 : 0, cc = opq(PB[q]) ? 1 : 0;
      aoB[c] = s1 && s2 ? 0 : 3 - (s1 + s2 + cc);
      // smooth light: average the non-opaque cells around this vertex
      let n = 1, l = l0;
      let s = l & 15, r = (l >> 4) & 15, g = (l >> 8) & 15, w = l >> 12;
      if (!s1) { l = PL[a]; s += l & 15; r += (l >> 4) & 15; g += (l >> 8) & 15; w += l >> 12; n++; }
      if (!s2) { l = PL[b]; s += l & 15; r += (l >> 4) & 15; g += (l >> 8) & 15; w += l >> 12; n++; }
      if (!cc && !(s1 && s2)) { l = PL[q]; s += l & 15; r += (l >> 4) & 15; g += (l >> 8) & 15; w += l >> 12; n++; }
      const m = MEAN[n], o = c * 4; litB[o] = m[s]; litB[o + 1] = m[r]; litB[o + 2] = m[g]; litB[o + 3] = m[w];
    }
    const edges = (opq(PB[at - U]) ? 0 : 1) | (opq(PB[at + U]) ? 0 : 2) | (opq(PB[at - V]) ? 0 : 4) | (opq(PB[at + V]) ? 0 : 8);
    quad(buf, x, y, z, f, id, aoB, litB, edges * 16, 0, dy1);
  };
  // box faces for shapes: flat light from the cell itself, no AO
  const flatLit = new Uint8Array(16), flatAo = new Uint8Array([3, 3, 3, 3]);
  const boxFaces = (buf, x, y, z, id, bx0, by0, bz0, bx1, by1, bz1, flags) => {
    const l = lit(x, y, z);
    for (let c = 0; c < 4; c++) { flatLit[c * 4] = (l & 15) * 17; flatLit[c * 4 + 1] = ((l >> 4) & 15) * 17; flatLit[c * 4 + 2] = ((l >> 8) & 15) * 17; flatLit[c * 4 + 3] = (l >> 12) * 17; }
    const lo = [bx0, by0, bz0], hi = [bx1, by1, bz1];
    for (let f = 0; f < 6; f++) {
      const F = FACES[f];
      const ax = F.n[0] !== 0 ? 0 : F.n[1] !== 0 ? 1 : 2;
      const pos = F.n[ax] > 0;
      const atEdge = pos ? hi[ax] === 1 : lo[ax] === 0;
      if (atEdge && opq(blk(x + F.n[0], y + F.n[1], z + F.n[2]))) continue;
      if (buf.nv + 4 > buf.max) buf.grow();
      const v0 = buf.nv;
      for (let c = 0; c < 4; c++) {
        const [su, sv] = CORNERS[c];
        const p = [0, 0, 0];
        for (let a = 0; a < 3; a++) {
          if (a === ax) p[a] = pos ? hi[a] : lo[a];
          else {
            const t = (F.u[a] !== 0 ? (su > 0) : (sv > 0));
            p[a] = t ? hi[a] : lo[a];
          }
        }
        const k = v0 + c;
        buf.pos[k * 3] = x + p[0]; buf.pos[k * 3 + 1] = y + p[1]; buf.pos[k * 3 + 2] = z + p[2];
        buf.dat[k * 4] = id; buf.dat[k * 4 + 1] = f; buf.dat[k * 4 + 2] = 3; buf.dat[k * 4 + 3] = flags; buf.nor[k * 4] = F.n[0] * 127; buf.nor[k * 4 + 1] = F.n[1] * 127; buf.nor[k * 4 + 2] = F.n[2] * 127; buf.nor[k * 4 + 3] = 0;
        buf.lit.set(flatLit.subarray(c * 4, c * 4 + 4), k * 4);
      }
      const i = buf.ni;
      buf.idx[i] = v0; buf.idx[i + 1] = v0 + 1; buf.idx[i + 2] = v0 + 2; buf.idx[i + 3] = v0; buf.idx[i + 4] = v0 + 2; buf.idx[i + 5] = v0 + 3;
      buf.nv += 4; buf.ni += 6;
    }
  };
  // any four corners with their own normals. q: [[x, y, z, nx, ny, nz], ...] inside the cell; both: seen from either side
  const free4 = (buf, x, y, z, id, f, flags, q, l, corner = false) => {
    if (buf.nv + 4 > buf.max) buf.grow(); const v0 = buf.nv;
    for (let c = 0; c < 4; c++) {
      const k = v0 + c, p = q[c]; buf.pos[k * 3] = x + p[0]; buf.pos[k * 3 + 1] = y + p[1]; buf.pos[k * 3 + 2] = z + p[2]; buf.nor[k * 4] = p[3] * 127; buf.nor[k * 4 + 1] = p[4] * 127; buf.nor[k * 4 + 2] = p[5] * 127; buf.nor[k * 4 + 3] = corner ? c + 1 : 0;
      buf.dat[k * 4] = id; buf.dat[k * 4 + 1] = f; buf.dat[k * 4 + 2] = 3; buf.dat[k * 4 + 3] = flags; buf.lit[k * 4] = (l & 15) * 17; buf.lit[k * 4 + 1] = ((l >> 4) & 15) * 17; buf.lit[k * 4 + 2] = ((l >> 8) & 15) * 17; buf.lit[k * 4 + 3] = (l >> 12) * 17;
    }
    const i = buf.ni; buf.idx[i] = v0; buf.idx[i + 1] = v0 + 1; buf.idx[i + 2] = v0 + 2; buf.idx[i + 3] = v0; buf.idx[i + 4] = v0 + 2; buf.idx[i + 5] = v0 + 3; buf.nv += 4; buf.ni += 6;
  };
  // something turned on a lathe round the middle of the cell. prof: [y, radius] from the foot up
  const lathe = (x, y, z, id, prof, n, caps, sq = 0) => {
    const l = lit(x, y, z), at = (a, p, ny) => { const c = Math.cos(a), s = Math.sin(a), e = sq ? 1 / Math.pow(Math.abs(c) ** 6 + Math.abs(s) ** 6, 1 / 6) : 1; return [0.5 + s * p[1] * e, p[0], 0.5 + c * p[1] * e, s * Math.sqrt(1 - ny * ny), ny, c * Math.sqrt(1 - ny * ny)]; };
    for (let r = 0; r < prof.length - 1; r++) {
      const A = prof[r], C = prof[r + 1], slope = (i) => { const p = prof[Math.max(0, i - 1)], q = prof[Math.min(prof.length - 1, i + 1)], dr = p[1] - q[1], dy = q[0] - p[0]; return dr / (Math.hypot(dr, dy) || 1); }, n0 = slope(r), n1 = slope(r + 1);
      for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, b = (i + 1) / n * Math.PI * 2; free4(OP, x, y, z, id, 4, 5, [at(a, A, n0), at(b, A, n0), at(b, C, n1), at(a, C, n1)], l); }
    }
    if (caps) for (const [p, ny] of [[prof[0], -1], [prof[prof.length - 1], 1]]) for (let i = 0; i < n; i += 2) { const q = [0, 1, 2].map((k) => { const v = at((i + (ny > 0 ? k : 2 - k)) / n * Math.PI * 2, p, 0); return [v[0], v[1], v[2], 0, ny, 0]; }); free4(OP, x, y, z, id, ny > 0 ? 2 : 3, 5, [[0.5, p[0], 0.5, 0, ny, 0], ...q], l); }
  };
  // a spray of leaves or petals: a card with a drawing on it, shaded like the crown it sits on
  const spray = (x, y, z, id, c, n, size, turn, l) => {
    let ux = -n[2], uy = 0, uz = n[0], ul = Math.hypot(ux, uz); if (ul < 0.2) { ux = 1; uz = 0; ul = 1; } ux /= ul; uz /= ul; const vx = n[1] * uz - n[2] * uy, vy = n[2] * ux - n[0] * uz, vz = n[0] * uy - n[1] * ux, ca = Math.cos(turn) * size, sa = Math.sin(turn) * size;
    const q = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => { const i = a * ca - b * sa, j = a * sa + b * ca; return [c[0] + ux * i + vx * j, c[1] + uy * i + vy * j, c[2] + uz * i + vz * j, n[0], n[1], n[2]]; });
    free4(OP, x, y, z, id, 2, 4, q, l, true);
  };
  const crossQuads = (x, y, z, id) => {
    const l = lit(x, y, z), t = hash(x, y, z) * 1.5, soil = blk(x, y - 1, z), pot = soil !== ID.soil && soil !== ID.grass && soil !== 0 && OPAQUE[soil];
    const lift = pot ? 0.2 : 0; if (pot) lathe(x, y, z, hash(z, x, y) < 0.5 ? ID.brick : ID.steel, [[0, 0.17], [0.2, 0.23], [0.24, 0.25], [0.26, 0.2]], 8, true);
    for (let k = 0; k < 3; k++) { const a = t + k * 1.047, c = Math.cos(a) * 0.5, s = Math.sin(a) * 0.5; for (const d of [1, -1]) free4(OP, x, y, z, id, 4, 4, [[0.5 - c * d, lift, 0.5 - s * d, s * d * 0.6, 0.7, -c * d * 0.6], [0.5 + c * d, lift, 0.5 + s * d, s * d * 0.6, 0.7, -c * d * 0.6], [0.5 + c * d, 0.95 + lift, 0.5 + s * d, s * d * 0.6, 0.7, -c * d * 0.6], [0.5 - c * d, 0.95 + lift, 0.5 - s * d, s * d * 0.6, 0.7, -c * d * 0.6]], l, true); }
  };
  // cloth on a rail: strips with a slit between them, fine enough to swing
  const cloth = (x, y, z, id, alongZ, y0, first, last) => {
    const l = lit(x, y, z), R = 4, C = 4; void first; void last;
    for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) for (const d of [1, -1]) {
      const at = (i, j) => { const u = i / C, v = mix(y0, 1, j / R), w = Math.sin(u * 12.566) * 0.035 * (1 - v * 0.6), k = Math.cos(u * 12.566) * 0.4, m = Math.hypot(1, k); return alongZ ? [0.5 + w + d * 0.006, v, u, d / m, 0, -d * k / m] : [u, v, 0.5 + w + d * 0.006, -d * k / m, 0, d / m]; };
      const q = [at(c, r), at(c + 1, r), at(c + 1, r + 1), at(c, r + 1)]; free4(OP, x, y, z, id, alongZ ? (d > 0 ? 0 : 1) : (d > 0 ? 4 : 5), 2, (d > 0) !== alongZ ? q : [q[1], q[0], q[3], q[2]], l);
    }
  };
  // one block into faces or a shape
  const block = (id, x, y, z, i) => {
    if (HOOK.hide && !flat && HOOK.hide(id, x, y, z, blk)) return;
    const sh = SHAPE[id];
    if (sh === 0) {
      const tr = TRANSPARENT[id] === 1;
      const buf = tr ? TR : OP;
      let top = 1;
      if (id === WATER && blk(x, y + 1, z) !== WATER) top = 0.82;
      for (let f = 0; f < 6; f++) {
        const nb = PB[i + SN[f]];
        if (opq(nb)) continue;
        if (tr && nb === id) continue;
        if (id === WATER && f !== 2 && nb === GLASS) continue;
        cubeFace(buf, x, y, z, f, id, top);
      }
      if (!flat && isLeaf(id)) for (let f = 0; f < 6; f++) { // sprays on the skin of the crown
        const F = FACES[f], nb = blk(x + F.n[0], y + F.n[1], z + F.n[2]); if (opq(nb) || isLeaf(nb)) continue; const h = hash(x * 7 + f, y * 3 + f, z * 5); if (h > (f === 3 ? 0.4 : id === LEAVES ? 0.95 : 0.82)) continue;
        const h2 = hash(z, x + f, y), h3 = hash(y, z, x + f), X = x + 0.5 + F.n[0] * 0.5, Y = y + 0.5 + F.n[1] * 0.5, Z = z + 0.5 + F.n[2] * 0.5; leafAt(Math.round(X), Math.round(Y), Math.round(Z)); const n = [G[0] + (h2 - 0.5) * 0.9, G[1] + (h3 - 0.5) * 0.9, G[2] + (h - 0.4) * 0.9], nl = Math.hypot(...n) || 1, sh = [G[0], G[1], G[2]], pull = 0.28 * Math.max(0, 0.62 - G[3]);
        const c = [X - x + (h2 - 0.5) * 0.5 - sh[0] * pull, Y - y + (h3 - 0.5) * 0.4 - sh[1] * pull, Z - z + (h - 0.4) * 0.5 - sh[2] * pull], l = lit(x + F.n[0], y + F.n[1], z + F.n[2]), v0 = OP.nv; spray(x, y, z, id, c, n.map((v) => v / nl), 0.62 + h2 * 0.3, h3 * 6.28, l);
        for (let k = v0; k < OP.nv; k++) { OP.nor[k * 4] = sh[0] * 127; OP.nor[k * 4 + 1] = sh[1] * 127; OP.nor[k * 4 + 2] = sh[2] * 127; OP.dat[k * 4 + 2] = f === 3 ? 1 : 3; }
      }
    } else if (!flat && isRoof(id)) {
      for (let f = 0; f < 6; f++) { const F = FACES[f], nb = blk(x + F.n[0], y + F.n[1], z + F.n[2]); if (f !== 2 && (opq(nb) || (f === 3 && isRoof(nb)))) continue; cubeFace(OP, x, y, z, f, id, 0.5); }
    } else if (sh === 1) boxFaces(OP, x, y, z, id, 0, 0, 0, 1, 0.5, 1, 0);
    else if (sh >= 2 && sh <= 5) {
      boxFaces(OP, x, y, z, id, 0, 0, 0, 1, 0.5, 1, 0);
      if (sh === 2) boxFaces(OP, x, y, z, id, 0, 0.5, 0, 1, 1, 0.5, 0);
      else if (sh === 3) boxFaces(OP, x, y, z, id, 0.5, 0.5, 0, 1, 1, 1, 0);
      else if (sh === 4) boxFaces(OP, x, y, z, id, 0, 0.5, 0.5, 1, 1, 1, 0);
      else boxFaces(OP, x, y, z, id, 0, 0.5, 0, 0.5, 1, 1, 0);
    } else if (sh === 6) lathe(x, y, z, id, [[0, id === ID.pole ? 0.17 : 0.15], [1, id === ID.pole ? 0.17 : 0.15]], id === ID.pole ? 10 : 12, !opq(blk(x, y + 1, z)) && SHAPE[blk(x, y + 1, z)] !== 6, id !== ID.pole);
    else if (sh === 7) lathe(x, y, z, id, id === ID.lantern ? [[0.02, 0.19], [0.1, 0.2], [0.11, 0.24], [0.25, 0.335], [0.5, 0.37], [0.75, 0.335], [0.89, 0.24], [0.9, 0.2], [0.98, 0.19]] : [[0.1, 0.15], [0.16, 0.16], [0.17, 0.2], [0.3, 0.33], [0.5, 0.385], [0.7, 0.33], [0.83, 0.2], [0.84, 0.16], [0.9, 0.15]], 12, true);
    else if (sh === CROSS) crossQuads(x, y, z, id);
    else if (sh === CURTAIN) {
      // hang along whichever axis has neighbours (doorway frame); default along x
      const alongZ = !(OPAQUE[blk(x - 1, y, z)] || OPAQUE[blk(x + 1, y, z)] || SHAPE[blk(x - 1, y, z)] === CURTAIN || SHAPE[blk(x + 1, y, z)] === CURTAIN)
        && (OPAQUE[blk(x, y, z - 1)] || OPAQUE[blk(x, y, z + 1)] || SHAPE[blk(x, y, z - 1)] === CURTAIN || SHAPE[blk(x, y, z + 1)] === CURTAIN);
      cloth(x, y, z, id, alongZ, SHAPE[blk(x, y - 1, z)] === CURTAIN ? 0 : 0.12);
    }
  };
  for (let y = y0; y < y1; y++) for (let z = z0; z < z1; z++) for (let x = x0, i = cell(x0, y, z); x < x1; x++, i++) if (PB[i] !== 0) block(PB[i], x, y, z, i);
  return { opaque: OP.out(), trans: TR.out() };
}

// mesh a whole (small) world, e.g. a model, into one buffer set
export function meshWorld(world, flat = true) {
  return meshRegion(world, 0, 0, 0, world.W, world.H, world.D, { flat });
}
