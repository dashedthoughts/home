// ITO city renderer. Everything static is merged into 3 x 3 chunks (so the camera only pays for what it sees);
// cars, people, trains and the whale are instanced and moved in the vertex shader or from the sim clock.
import * as THREE from 'three';
import { K, ST, D, makeRng, HALF, insideAny } from '../sim/city.js';
import { whaleAt } from '../sim/index.js';
import { buildingMaterial, signMaterial, screenMaterial, groundMaterial, propMaterial, additive, shared } from './materials.js';
import { signAtlas, screenAtlas, placeTexture } from './textures.js';
import { facadeBuilder, propBuilder, rgb, mul } from './build.js';

const DARK = [0.2, 0.16, 0.26], STEEL = [0.5, 0.5, 0.58], CREAM = [0.95, 0.9, 0.82], GREEN = [0.3, 0.55, 0.32], PINK = [1, 0.62, 0.75], WOOD = [0.6, 0.4, 0.28];
const CLOTH = ['#f4ecd8', '#ff6f91', '#58b4d8', '#ffd25a', '#8fd18a', '#c79bff', '#ff8f5a'].map(rgb);
const AWN = ['#e5484d', '#2f8f83', '#f2a33c', '#3a62c4', '#c14f8f', '#6a9a3f'].map(rgb);

export function createCityView(city, scene, opts = {}) {
  const disposables = [];
  const keep = (o) => { disposables.push(o); return o; };
  const rnd = makeRng(city.seed * 3 + 1), R = (a, b) => a + (b - a) * rnd(), pick = (a) => a[Math.floor(rnd() * a.length)];
  const group = new THREE.Group();
  scene.add(group);
  const lean = !!opts.lean;

  // ---------- chunks ----------
  const NC = 3, chunks = Array.from({ length: NC * NC }, () => facadeBuilder());
  const at = (x, z) => { const i = Math.max(0, Math.min(NC - 1, Math.floor(((x + HALF) / (2 * HALF)) * NC))), j = Math.max(0, Math.min(NC - 1, Math.floor(((z + HALF) / (2 * HALF)) * NC))); return chunks[i * NC + j]; };
  let uid = 4000;
  const bx = (x0, y0, z0, x1, y1, z1, col, o = {}) => at((x0 + x1) / 2, (z0 + z1) / 2).set({ col, id: o.id ?? uid++, ...o }).box(Math.min(x0, x1), y0, Math.min(z0, z1), Math.max(x0, x1), y1, Math.max(z0, z1), o.bottom, o.flat);
  const glows = { pts: [], cols: [], sizes: [], blink: [] };
  const glow = (x, y, z, c, s, bl = 0) => { glows.pts.push(x, y, z); glows.cols.push(...c); glows.sizes.push(s); glows.blink.push(bl); };

  // ---------- the boxes the simulation knows about ----------
  for (const b of city.boxes) {
    if (b.kind === K.TRAIN || b.kind === K.STALL) continue;
    const o = { id: b.i, st: b.st, lit: b.lit, seed: ((b.bid + 7) * 0.137) % 17 }, c = at((b.x0 + b.x1) / 2, (b.z0 + b.z1) / 2);
    const cx = (b.x0 + b.x1) / 2, cz = (b.z0 + b.z1) / 2, r = (b.x1 - b.x0) / 2;
    if (b.kind === K.BOARD) {
      bx(b.x0, b.y0, b.z0, b.x1, b.y1, b.z1, b.bid === -4 ? [0.6, 0.15, 0.4] : DARK, { id: b.i, bottom: true });
      if (b.bid >= 0) { const ax = b.x1 - b.x0 > b.z1 - b.z0, n = 3; for (let k = 0; k < n; k++) { const u = 0.12 + (0.76 * k) / (n - 1), x = ax ? b.x0 + (b.x1 - b.x0) * u : cx, z = ax ? cz : b.z0 + (b.z1 - b.z0) * u; bx(x - 0.2, b.y0 - 2, z - 0.2, x + 0.2, b.y0, z + 0.2, DARK, { id: b.i }); } }
    } else if (b.shape === 'tank') {
      const h = b.y1 - b.y0, y = b.y0 + h * 0.3;
      c.set({ col: DARK, id: b.i }); for (const [i, j] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) c.box(cx + i * r * 0.6 - 0.14, b.y0, cz + j * r * 0.6 - 0.14, cx + i * r * 0.6 + 0.14, y, cz + j * r * 0.6 + 0.14);
      c.set({ col: b.col, id: b.i + 1 }).prism(cx, cz, y, b.y0 + h * 0.8, r, r * 0.96, 10); c.set({ col: mul(b.col, 0.6), id: b.i + 2 }).prism(cx, cz, b.y0 + h * 0.8, b.y1 + 0.4, r * 1.08, 0, 10);
      c.set({ col: mul(b.col, 0.55), id: b.i + 3 }).prism(cx, cz, y + h * 0.18, y + h * 0.22, r * 1.03, r * 1.03, 10);
    } else if (b.shape === 'round' && b.kind === K.CHIMNEY) {
      c.set({ col: b.col, id: b.i }).prism(cx, cz, b.y0, b.y1, r * 1.12, r * 0.86, 10);
      c.set({ col: [0.85, 0.25, 0.22], id: b.i + 1 }); for (const u of [0.72, 0.9]) c.prism(cx, cz, b.y0 + (b.y1 - b.y0) * u, b.y0 + (b.y1 - b.y0) * u + 1.6, r * 1.0, r * 0.98, 10);
    } else if (b.shape === 'round') {
      c.set({ col: b.col, id: b.i }).prism(cx, cz, b.y0, b.y1, r * 1.06, r * 1.06, 14);
      c.set({ col: mul(b.col, 1.35), id: b.i + 1 }).prism(cx, cz, b.y0 + 4, b.y0 + 5.6, r * 1.09, r * 1.09, 14); c.set({ col: mul(b.col, 0.75), id: b.i + 2 }).prism(cx, cz, b.y0, b.y0 + 0.8, r * 1.14, r * 1.14, 14);
    } else if (b.shape === 'deck') {
      const y = b.y0, h = b.y1 - b.y0, rr = r * 1.13;
      c.set({ col: b.col, id: b.i }).prism(cx, cz, y, y + 2, rr * 0.8, rr, 16, false); c.set({ ...o, col: [0.35, 0.3, 0.45] }).prism(cx, cz, y + 2, y + h - 2.4, rr * 0.97, rr * 0.97, 16, false);
      c.set({ col: b.col, id: b.i + 2 }).prism(cx, cz, y + h - 2.4, y + h, rr, rr * 0.98, 16); c.set({ col: [1, 0.85, 0.5], st: 30, id: b.i + 3 }).prism(cx, cz, y + 1.6, y + 2.2, rr * 1.02, rr * 1.02, 16, false);
    } else if (b.bal) { // flats: walls set back, a slab and rail on every floor, washing out to dry
      const e = b.bal; bx(b.x0 + e, b.y0, b.z0 + e, b.x1 - e, b.y1, b.z1 - e, b.col, o);
      let f = 0; for (let y = b.y0 + 4.9; y < b.y1 - 2; y += 3.6, f++) {
        bx(b.x0, y, b.z0, b.x1, y + 0.95, b.z1, f % 2 ? mul(b.col, 1.22) : CREAM, { id: b.i + 11 + f, flat: true, bottom: true });
        for (let k = 0; k < 3; k++) if (rnd() < 0.6) { const s = rnd() < 0.5, x = R(b.x0 + 2, b.x1 - 4), w = R(0.8, 1.7), z = s ? b.z0 + 0.35 : b.z1 - 0.35; bx(x, y + 0.75, z - 0.05, x + w, y + 2.1, z + 0.05, pick(CLOTH), { bottom: true }); }
      }
      bx(b.x0, b.y1 - 0.8, b.z0, b.x1, b.y1, b.z1, mul(b.col, 0.8), { id: b.i + 3, bottom: true, flat: true });
    } else bx(b.x0, b.y0, b.z0, b.x1, b.y1, b.z1, b.col, { ...o, bottom: b.y0 > 1, flat: b.st === ST.LATTICE });
  }

  // ---------- roofs: a lip all round, then whatever people up here have made of the place ----------
  const clear = (x, y, z, m = 1.2) => !insideAny(city, x, y + 1, z, m);
  for (const r of city.roofs) {
    const b = city.boxes[r.box], w = r.x1 - r.x0, d = r.z1 - r.z0, y = r.y, col = mul(b.col, 1.18), p = 0.35, h = 0.5;
    if (b.shape === 'round') continue;
    bx(r.x0, y, r.z0, r.x1, y + h, r.z0 + p, col, { id: b.i + 5, flat: true }); bx(r.x0, y, r.z1 - p, r.x1, y + h, r.z1, col, { id: b.i + 5, flat: true });
    bx(r.x0, y, r.z0, r.x0 + p, y + h, r.z1, col, { id: b.i + 6, flat: true }); bx(r.x1 - p, y, r.z0, r.x1, y + h, r.z1, col, { id: b.i + 6, flat: true });
    if (w < 9 || d < 9) continue;
    const spot = (m) => { for (let q = 0; q < 6; q++) { const x = R(r.x0 + m + 0.6, r.x1 - m - 0.6), z = R(r.z0 + m + 0.6, r.z1 - m - 0.6); if (clear(x, y, z, m)) return [x, z]; } return null; };
    const garden = r.terrace || ((r.dis === D.OLD || r.dis === D.GARDEN) && rnd() < 0.7) || rnd() < 0.12;
    if (garden) for (let k = 0; k < 4 + Math.floor((w * d) / 130); k++) { // planters and shrubs along the edges
      const s = spot(1.4); if (!s) continue; const [x, z] = s, g = at(x, z);
      if (rnd() < 0.5) { bx(x - 1.3, y, z - 0.7, x + 1.3, y + 0.6, z + 0.7, WOOD); g.set({ col: rnd() < 0.3 ? PINK : GREEN, id: uid++ }).blob(x - 0.6, y + 1, z, 0.8, 0.7, 0.7); g.set({ col: mul(GREEN, 1.25), id: uid++ }).blob(x + 0.6, y + 1.1, z, 0.75, 0.85, 0.7); }
      else { g.set({ col: WOOD, id: uid++ }).prism(x, z, y, y + 1.4, 0.16, 0.12, 5, false); g.set({ col: rnd() < 0.35 ? PINK : mul(GREEN, R(0.85, 1.25)), id: uid++ }).blob(x, y + 2.3, z, 1.4, 1.3, 1.4); }
    }
    for (let k = 0; k < 1 + (w * d > 300 ? 2 : 0); k++) { const s = spot(1.8); if (!s) break; const [x, z] = s; // condenser units with a fan ring
      bx(x - 1.1, y, z - 0.6, x + 1.1, y + 1.5, z + 0.6, [0.78, 0.78, 0.82]); bx(x - 0.75, y + 0.3, z + 0.6, x + 0.35, y + 1.25, z + 0.64, DARK); }
    if (r.dis !== D.TOWERS && y < 80 && rnd() < 0.6) { const s = spot(3.4); if (s) { const [x, z] = s, ax = rnd() < 0.5; // washing line
      for (const e of [-3, 3]) bx(x + (ax ? e : 0) - 0.08, y, z + (ax ? 0 : e) - 0.08, x + (ax ? e : 0) + 0.08, y + 2.3, z + (ax ? 0 : e) + 0.08, DARK);
      bx(x - (ax ? 3 : 0.03), y + 2.2, z - (ax ? 0.03 : 3), x + (ax ? 3 : 0.03), y + 2.26, z + (ax ? 0.03 : 3), DARK);
      for (let q = -2.6; q < 2.4; q += R(0.9, 1.3)) { const ww = R(0.5, 0.95), hh = R(0.7, 1.4); bx(x + (ax ? q : -0.04), y + 2.2 - hh, z + (ax ? -0.04 : q), x + (ax ? q + ww : 0.04), y + 2.2, z + (ax ? 0.04 : q + ww), pick(CLOTH), { bottom: true }); } } }
    if (r.dis === D.TOWERS && r.top && w > 20 && d > 20 && rnd() < 0.6) { const c = at(r.x0, r.z0), x = (r.x0 + r.x1) / 2, z = (r.z0 + r.z1) / 2; if (clear(x, y, z, 5)) { c.set({ col: CREAM, id: uid++ }).prism(x, z, y, y + 0.12, 6, 6, 20); c.set({ col: [0.85, 0.25, 0.25], id: uid++ }).prism(x, z, y, y + 0.16, 5.2, 5.2, 20); c.set({ col: mul(b.col, 0.8), id: uid++ }).prism(x, z, y, y + 0.2, 4.5, 4.5, 20); for (const [a, e] of [[-1.5, 0.35], [1.5, 0.35]]) bx(x + a - e, y, z - 2.2, x + a + e, y + 0.26, z + 2.2, CREAM); bx(x - 1.5, y, z - 0.35, x + 1.5, y + 0.26, z + 0.35, CREAM); } }
    if (rnd() < 0.3) { const s = spot(1.2); if (s) { const [x, z] = s; bx(x - 0.06, y, z - 0.06, x + 0.06, y + 3.6, z + 0.06, STEEL); for (let q = 0; q < 4; q++) bx(x - 0.9 + q * 0.1, y + 2 + q * 0.42, z - 0.04, x + 0.9 - q * 0.1, y + 2.08 + q * 0.42, z + 0.04, STEEL); } }
  }

  // ---------- podium decks: the big low roofs you fly over, laid out as places people use ----------
  for (const b of city.boxes) {
    if (b.kind !== K.PODIUM || b.x1 - b.x0 < 16 || b.z1 - b.z0 < 16) continue;
    const y = b.y1, theme = Math.floor(rnd() * 3), hedge = mul(GREEN, R(0.8, 1.1)), deck = [[0.86, 0.6, 0.42], [0.42, 0.66, 0.58], [0.8, 0.5, 0.5]][theme];
    for (let f = 0; f < 4; f++) {
      const ax = f < 2, a = (ax ? b.x0 : b.z0) + 1.2, e = (ax ? b.x1 : b.z1) - 1.2, edge = f === 0 ? b.z0 : f === 1 ? b.z1 : f === 2 ? b.x0 : b.x1, sg = f % 2 ? -1 : 1;
      const put = (u0, u1, v0, v1, h0, h1, col, o) => { const p0 = edge + sg * v0, p1 = edge + sg * v1, lo = Math.min(p0, p1), hi = Math.max(p0, p1); if (ax) bx(u0, y + h0, lo, u1, y + h1, hi, col, o); else bx(lo, y + h0, u0, hi, y + h1, u1, col, o); };
      const free = (u, v, m) => (ax ? clear(u, y, edge + sg * v, m) : clear(edge + sg * v, y, u, m));
      for (let u = a; u < e - 4; u += 8) { // a hedge along the rim, a strip of decking, then one small thing per bay
        const w = Math.min(6.6, e - u); put(u, u + w, 0.7, 1.7, 0, 0.95, hedge); if (!free(u + 3, 4, 1.6)) continue;
        put(u - 0.4, u + w + 0.4, 2.2, 6, 0.02, 0.1, deck, { flat: true });
        const q = rnd(), c = ax ? [u + 3, edge + sg * 4] : [edge + sg * 4, u + 3], g = at(c[0], c[1]);
        if (q < 0.26) { g.set({ col: [0.38, 0.25, 0.22], id: uid++ }).prism(c[0], c[1], y, y + 2, 0.16, 0.12, 5, false); g.set({ col: rnd() < 0.5 ? PINK : mul(GREEN, 1.15), id: uid++ }).blob(c[0], y + 3.1, c[1], 1.7, 1.5, 1.7); }
        else if (q < 0.5) { const uc = pick(CLOTH); g.set({ col: uc, id: uid++ }).prism(c[0], c[1], y + 2.3, y + 3.1, 1.7, 0.05, 8); bx(c[0] - 0.05, y, c[1] - 0.05, c[0] + 0.05, y + 2.5, c[1] + 0.05, DARK); g.set({ col: CREAM, id: uid++ }).prism(c[0], c[1], y + 0.7, y + 0.8, 0.7, 0.7, 8); }
        else if (q < 0.64) { put(u + 0.6, u + 5.4, 3.2, 4.8, 0.1, 0.75, [1, 0.86, 0.5], { st: 30 }); put(u + 0.4, u + 5.6, 3, 5, 0.1, 0.4, DARK, {}); }
        else if (q < 0.76) { put(u + 1, u + 4.4, 3, 5.2, 0.1, 2.3, CREAM); put(u + 1.3, u + 4.1, 2.95, 3.05, 1, 1.8, [1, 0.8, 0.5], { st: 30 }); put(u + 0.7, u + 4.7, 2.5, 5.3, 2.3, 2.5, pick(CLOTH)); }
        else if (q < 0.88) { put(u + 1, u + 4.6, 3.3, 3.9, 0.45, 0.6, WOOD); put(u + 1, u + 4.6, 3.9, 4, 0.6, 1.1, WOOD); }
      }
    }
  }

  // ---------- masts and spires ----------
  for (const m of city.masts) {
    const c = at(m.x, m.z), h = m.y1 - m.y0, r = m.land ? 1.5 : m.spire ? 0.9 : 0.4;
    c.set({ col: m.land ? [0.95, 0.36, 0.24] : STEEL, id: uid++ }).prism(m.x, m.z, m.y0, m.y1, r, m.spire ? 0 : 0.2, 6);
    if (!m.spire || m.land) for (let y = m.y0 + 4; y < m.y1 - 5; y += 6) bx(m.x - 1.4, y, m.z - 0.1, m.x + 1.4, y + 0.22, m.z + 0.1, STEEL);
    glow(m.x, m.y1 + 0.3, m.z, [1, 0.12, 0.15], 3, 1);
  }
  for (const t of city.towers) if (t.H > 150) for (const x of [t.x0, t.x1]) glow(x, t.top + 0.6, t.z0, [1, 0.12, 0.15], 2.4, 1);

  // ---------- tracks and walkway dressing ----------
  const V = city.viaduct, zN = 12;
  for (let k = 0; k < zN; k++) { // in lengths, so each lands in its own chunk
    const a = V.z0 + ((V.z1 - V.z0) * k) / zN, b = V.z0 + ((V.z1 - V.z0) * (k + 1)) / zN;
    for (const s of [-1, 1]) bx(V.x + s * V.half, V.y1, a, V.x + s * (V.half - 0.5), V.y1 + 1, b, [0.7, 0.67, 0.72], { id: 1400, flat: true });
    for (const off of [-4.2, -2.6, 2.6, 4.2]) bx(V.x + off - 0.12, V.y1, a, V.x + off + 0.12, V.y1 + 0.25, b, [0.75, 0.6, 0.5], { id: 1402 });
    for (let z = a; z < b; z += 4) bx(V.x - 5.2, V.y1, z, V.x + 5.2, V.y1 + 0.1, z + 0.6, DARK, { id: 1403 });
  }
  const Wk = city.walk;
  for (const s of [-1, 1]) bx(Wk.x0, Wk.y1, Wk.z + s * Wk.half, Wk.x1, Wk.y1 + 0.9, Wk.z + s * (Wk.half - 0.2), [0.3, 0.62, 0.62], { id: 1410, flat: true });
  for (let x = Wk.x0 + 6; x < Wk.x1; x += 14) { bx(x - 0.08, Wk.y1, Wk.z - 0.08, x + 0.08, Wk.y1 + 3, Wk.z + 0.08, DARK); bx(x - 0.35, Wk.y1 + 3, Wk.z - 0.35, x + 0.35, Wk.y1 + 3.5, Wk.z + 0.35, [1, 0.9, 0.65], { st: 30 }); glow(x, Wk.y1 + 3.2, Wk.z, [1, 0.85, 0.5], 1.6); }

  // ---------- shrine roof, torii beams, park paths and trees ----------
  const pk = city.park;
  {
    const { x, z } = pk.hall, c = at(x, z), G = [0.24, 0.42, 0.42];
    c.set({ col: G, id: 1420 });
    const e = 11.5, f = 8.5, y0 = 6.6, y1 = 11.6; // a curved gable from three slopes a side
    for (const s of [-1, 1]) { const S = [[f, y0], [f * 0.6, y0 + 1.5], [f * 0.25, y0 + 3.6], [0, y1]]; for (let k = 0; k < 3; k++) { const A = S[k], B = S[k + 1]; if (s > 0) c.quad([x - e, A[1], z + A[0]], [x + e, A[1], z + A[0]], [x + e * 0.97, B[1], z + B[0]], [x - e * 0.97, B[1], z + B[0]], 0); else c.quad([x + e, A[1], z - A[0]], [x - e, A[1], z - A[0]], [x - e * 0.97, B[1], z - B[0]], [x + e * 0.97, B[1], z - B[0]], 0); } }
    for (const s of [-1, 1]) { const q = x + s * e * 0.96; const A = [q, y0, z - f], B = [q, y0, z + f], C2 = [q, y1, z]; c.set({ col: CREAM, id: 1421 }); if (s > 0) c.tri(B, A, C2); else c.tri(A, B, C2); }
    bx(x - 11, y1 - 0.2, z - 0.4, x + 11, y1 + 0.5, z + 0.4, [0.85, 0.65, 0.25], { id: 1424 });
    bx(x - 2.4, 0, z + 6, x + 2.4, 4.4, z + 6.15, [1, 0.75, 0.4], { st: 30, id: 1425 }); bx(x - 4, 0, z + 6, x + 4, 0.8, z + 9, [0.7, 0.66, 0.6], { id: 1426 });
    const T = pk.torii, VR = [0.88, 0.22, 0.2];
    bx(T.x - 6.4, 7.1, T.z - 0.35, T.x + 6.4, 7.8, T.z + 0.35, VR, { id: 1422 }); bx(T.x - 8.4, 10.2, T.z - 0.9, T.x + 8.4, 11, T.z + 0.9, DARK, { id: 1423, bottom: true }); bx(T.x - 0.6, 7.8, T.z - 0.3, T.x + 0.6, 9, T.z + 0.3, [0.9, 0.7, 0.3], { id: 1427 });
    for (let k = -3; k <= 3; k++) if (k) { bx(x + k * 2.6 - 0.35, 4.9, z + 6.6, x + k * 2.6 + 0.35, 5.8, z + 7.3, [1, 0.5, 0.25], { st: 30 }); glow(x + k * 2.6, 5.3, z + 7.2, [1, 0.55, 0.25], 1.8); }
    for (let k = 0; k < 10; k++) { const lx = T.x + (k % 2 ? 7 : -7), lz = T.z + 6 + Math.floor(k / 2) * 9; if (lz > pk.z1 - 4) continue; bx(lx - 0.35, 0, lz - 0.35, lx + 0.35, 1.3, lz + 0.35, [0.62, 0.6, 0.62]); bx(lx - 0.5, 1.3, lz - 0.5, lx + 0.5, 2.1, lz + 0.5, [1, 0.75, 0.45], { st: 30 }); bx(lx - 0.75, 2.1, lz - 0.75, lx + 0.75, 2.5, lz + 0.75, [0.55, 0.53, 0.58]); glow(lx, 1.7, lz, [1, 0.6, 0.3], 1.8); }
    for (const t of pk.trees) { const g = at(t.x, t.z), c1 = t.pink ? mul(PINK, R(0.92, 1.06)) : mul(GREEN, R(0.75, 1.2)); g.set({ col: [0.35, 0.22, 0.22], id: uid++ }).prism(t.x, t.z, 0, t.h * 0.6, 0.4, 0.25, 5, false); g.set({ col: c1, id: uid++ }).blob(t.x, t.h * 0.66, t.z, t.r, t.h * 0.3, t.r); g.set({ col: mul(c1, 1.14), id: uid++ }).blob(t.x + t.r * 0.4, t.h * 0.88, t.z - t.r * 0.3, t.r * 0.62, t.h * 0.2, t.r * 0.62); }
  }

  // ---------- the street: lamps, trees, awnings, vending machines, signals ----------
  const inBlockRow = (v, S, W) => { for (let k = 0; k < S.length; k++) if (Math.abs(v - S[k]) < W[k] / 2 + 1) return false; return true; };
  const lamp = (x, z, dx, dz) => { bx(x - 0.09, 0, z - 0.09, x + 0.09, 6.2, z + 0.09, DARK); bx(x + Math.min(0, dx * 1.6) - 0.06, 6.1, z + Math.min(0, dz * 1.6) - 0.06, x + Math.max(0, dx * 1.6) + 0.06, 6.25, z + Math.max(0, dz * 1.6) + 0.06, DARK); bx(x + dx * 1.6 - 0.3, 5.75, z + dz * 1.6 - 0.3, x + dx * 1.6 + 0.3, 6.1, z + dz * 1.6 + 0.3, [1, 0.85, 0.55], { st: 30, bottom: true }); };
  const tree = (x, z) => { const h = R(5, 8), r = R(1.5, 2.3), c = rnd() < 0.18 ? PINK : mul(GREEN, R(0.8, 1.25)), g = at(x, z); g.set({ col: [0.38, 0.25, 0.22], id: uid++ }).prism(x, z, 0, h * 0.6, 0.2, 0.14, 5, false); g.set({ col: c, id: uid++ }).blob(x, h * 0.75, z, r, h * 0.3, r); };
  for (let i = 0; i < city.sx.length; i++) for (const s of [-1, 1]) for (let z = -HALF + 20, k = 0; z < HALF - 20; z += 12, k++) { const x = city.sx[i] + s * (city.wx[i] / 2 - 2.1); if (i === 5 || !inBlockRow(z, city.sz, city.wz)) continue; if (k % 2) lamp(x, z, -s, 0); else if (rnd() < 0.6 && !insideAny(city, x, 3, z, 1)) tree(x, z); }
  for (let j = 0; j < city.sz.length; j++) for (const s of [-1, 1]) for (let x = -HALF + 20, k = 0; x < HALF - 20; x += 12, k++) { const z = city.sz[j] + s * (city.wz[j] / 2 - 2.1); if (!inBlockRow(x, city.sx, city.wx)) continue; if (k % 2) lamp(x, z, 0, -s); else if (rnd() < 0.6 && !insideAny(city, x, 3, z, 1)) tree(x, z); }
  for (const b of city.boxes) { // awnings and machines along the shop fronts
    if (b.y0 > 0.1 || !(b.kind === K.TOWER || b.kind === K.PODIUM) || b.bal) continue;
    for (let f = 0; f < 4; f++) {
      const ax = f < 2, a = ax ? b.x0 : b.z0, e = ax ? b.x1 : b.z1, pl = f === 0 ? b.z0 : f === 1 ? b.z1 : f === 2 ? b.x0 : b.x1, sg = f % 2 ? 1 : -1;
      for (let u = Math.ceil(a / 5.4) * 5.4; u + 5.4 < e; u += 5.4) {
        if (rnd() < (b.dis === D.NEON || b.dis === D.OLD ? 0.5 : 0.25)) { const c = pick(AWN), g = ax ? at(u, pl) : at(pl, u); g.set({ col: c, id: uid++ }); const P = (q, y, o) => (ax ? [q, y, pl + sg * o] : [pl + sg * o, y, q]); const A = P(u + 0.3, 3.5, 0), B = P(u + 5.1, 3.5, 0), C = P(u + 5.1, 2.9, 1.7), Dd = P(u + 0.3, 2.9, 1.7); const flip = (ax ? 1 : -1) * sg > 0; if (flip) g.quad(Dd, C, B, A, 0); else g.quad(A, B, C, Dd, 0); const E = P(u + 5.1, 2.55, 1.7), F = P(u + 0.3, 2.55, 1.7); g.set({ col: CREAM, id: uid++ }); if (flip) g.quad(F, E, C, Dd, 0); else g.quad(Dd, C, E, F, 0); }
        else if (rnd() < 0.1) { const o = 0.55, x = ax ? u + 1.2 : pl + sg * o, z = ax ? pl + sg * o : u + 1.2, c = pick([[0.9, 0.25, 0.25], [0.25, 0.5, 0.9], [0.95, 0.95, 0.95]]); bx(x - 0.55, 0, z - 0.55, x + 0.55, 2.1, z + 0.55, c); const q = ax ? [x - 0.42, 0.9, pl + sg * 1.1, x + 0.42, 1.85, pl + sg * 1.14] : [pl + sg * 1.1, 0.9, z - 0.42, pl + sg * 1.14, 1.85, z + 0.42]; bx(q[0], q[1], q[2], q[3], q[4], q[5], [0.85, 0.97, 1], { st: 30 }); }
      }
    }
  }

  // ---------- Hana's stall ----------
  const Sx = city.stall.x, Sz = city.stall.z;
  {
    bx(Sx - 3.2, 0, Sz - 1.2, Sx + 3.2, 1.15, Sz + 0.6, WOOD, { id: 1500 }); bx(Sx - 3.4, 1.15, Sz - 1.4, Sx + 3.4, 1.3, Sz + 0.95, [0.85, 0.62, 0.4], { id: 1501 });
    bx(Sx - 3.2, 1.3, Sz - 1.35, Sx + 3.2, 3, Sz - 1.2, [1, 0.8, 0.5], { st: 30, id: 1502 });
    for (const s of [-1, 1]) bx(Sx + s * 3.2 - 0.12, 0, Sz + 0.8, Sx + s * 3.2 + 0.12, 3, Sz + 1.04, DARK, { id: 1503 });
    bx(Sx - 4, 3, Sz - 2, Sx + 4, 3.4, Sz + 2, [0.72, 0.2, 0.2], { id: 1504, bottom: true }); bx(Sx - 3.7, 3.4, Sz - 1.6, Sx + 3.7, 3.7, Sz + 1.6, [0.5, 0.14, 0.18], { id: 1505 });
    for (let k = -2; k <= 2; k++) { at(Sx, Sz).set({ col: [0.85, 0.25, 0.25], id: 1510 + k }).prism(Sx + k * 1.25, Sz + 1.7, 0.62, 0.78, 0.36, 0.36, 8); bx(Sx + k * 1.25 - 0.06, 0, Sz + 1.64, Sx + k * 1.25 + 0.06, 0.62, Sz + 1.76, DARK, { id: 1520 }); }
    for (const x of [-1.6, 0.2]) at(Sx, Sz).set({ col: [0.75, 0.75, 0.8], id: 1530 + Math.round(x) }).prism(Sx + x, Sz - 0.6, 1.3, 1.85, 0.42, 0.42, 10);
    for (const s of [-1, 1]) glow(Sx + s * 4, 2.6, Sz + 2, [1, 0.35, 0.2], 4);
    glow(Sx, 2.3, Sz + 0.5, [1, 0.7, 0.35], 5);
  }

  // ---------- skyline beyond the streets you can reach ----------
  const far = facadeBuilder();
  for (let k = 0; k < 300; k++) {
    const a = rnd() * Math.PI * 2, r = 440 + rnd() * 640, x = Math.cos(a) * r, z = Math.sin(a) * r;
    if (Math.abs(x) < HALF + 45 && Math.abs(z) < HALF + 45) continue;
    const w = 20 + rnd() * 40, d = 20 + rnd() * 40, h = 24 + rnd() * rnd() * 210, c = mul(pick([[0.5, 0.42, 0.62], [0.42, 0.46, 0.66], [0.62, 0.46, 0.55]]), R(0.8, 1.15));
    far.set({ col: c, st: pick([0, 1, 2, 4]), lit: 0.6, seed: rnd() * 9, id: 2000 + k }).box(x - w / 2, 0, z - d / 2, x + w / 2, h, z + d / 2);
    if (rnd() < 0.4) far.set({ col: c, id: 2400 + k }).box(x - w / 4, h, z - d / 4, x + w / 4, h + 12, z + d / 4);
  }
  const bMat = keep(buildingMaterial());
  for (const c of [...chunks, far]) { const m = new THREE.Mesh(keep(c.geometry()), bMat); m.matrixAutoUpdate = false; if (c === far) m.frustumCulled = false; group.add(m); }

  // ---------- ground ----------
  const gGeo = keep(new THREE.PlaneGeometry(2600, 2600, 1, 1)); gGeo.rotateX(-Math.PI / 2);
  const ground = new THREE.Mesh(gGeo, keep(groundMaterial(city))); ground.matrixAutoUpdate = false; group.add(ground);

  // ---------- textured quads: blade signs, billboards, the gate and the stall curtain ----------
  const quads = () => {
    const P = [], UV = [], A = [], ID = [], SE = [], IX = []; let v = 0;
    return {
      add(pts, cell, seed, id) { P.push(...pts.flat()); UV.push(0, 0, 1, 0, 1, 1, 0, 1); for (let q = 0; q < 4; q++) { A.push(...cell); ID.push((1 + (id % 229)) / 255); SE.push(seed); } IX.push(v, v + 1, v + 2, v, v + 2, v + 3); v += 4; },
      mesh(mat) { const g = keep(new THREE.BufferGeometry()); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(UV, 2)); g.setAttribute('aUv', new THREE.Float32BufferAttribute(A, 4)); g.setAttribute('aId', new THREE.Float32BufferAttribute(ID, 1)); g.setAttribute('aSeed', new THREE.Float32BufferAttribute(SE, 1)); g.setIndex(IX); g.computeBoundingSphere(); const m = new THREE.Mesh(g, mat); m.matrixAutoUpdate = false; group.add(m); return m; },
    };
  };
  const sq = quads();
  city.signs.forEach((s, k) => {
    const o = 0.3, w = Math.min(3, s.h * 0.25) + o, cell = s.kind % 16, u0 = (cell % 8) / 8, v0 = 1 - (Math.floor(cell / 8) + 1) / 2;
    sq.add([[s.x + s.nx * o, s.y0, s.z + s.nz * o], [s.x + s.nx * w, s.y0, s.z + s.nz * w], [s.x + s.nx * w, s.y0 + s.h, s.z + s.nz * w], [s.x + s.nx * o, s.y0 + s.h, s.z + s.nz * o]], [u0 + 0.004, v0 + 0.004, 1 / 8 - 0.008, 1 / 2 - 0.008], (k * 0.377) % 1, k * 11);
  });
  sq.mesh(keep(signMaterial(keep(signAtlas()))));
  const bq = quads();
  const face = (f, c, w, p, y0, y1, seed, id, q = bq, cell = [0, 0, 1, 1]) => q.add(f === 0 ? [[c + w / 2, y0, p], [c - w / 2, y0, p], [c - w / 2, y1, p], [c + w / 2, y1, p]] : f === 1 ? [[c - w / 2, y0, p], [c + w / 2, y0, p], [c + w / 2, y1, p], [c - w / 2, y1, p]] : f === 2 ? [[p, y0, c - w / 2], [p, y0, c + w / 2], [p, y1, c + w / 2], [p, y1, c - w / 2]] : [[p, y0, c + w / 2], [p, y0, c - w / 2], [p, y1, c - w / 2], [p, y1, c + w / 2]], cell, seed, id);
  city.screens.forEach((s, k) => { const t = s.t, o = 0.4; face(s.face, s.face < 2 ? t.cx : t.cz, s.w, s.face === 0 ? t.z0 - o : s.face === 1 ? t.z1 + o : s.face === 2 ? t.x0 - o : t.x1 + o, s.y0, s.y0 + s.h, (s.seed % 1000) / 1000, k * 13 + 5); });
  for (const b of city.boxes) {
    if (b.kind !== K.BOARD || b.bid < 0) continue;
    const s = (b.i * 0.61) % 1, ax = b.x1 - b.x0 > b.z1 - b.z0, e = 0.06, m = 0.4;
    if (ax) { face(0, (b.x0 + b.x1) / 2, b.x1 - b.x0 - m, b.z0 - e, b.y0 + 0.2, b.y1 - 0.2, s, b.i * 13); face(1, (b.x0 + b.x1) / 2, b.x1 - b.x0 - m, b.z1 + e, b.y0 + 0.2, b.y1 - 0.2, (s + 0.37) % 1, b.i * 13 + 1); }
    else { face(2, (b.z0 + b.z1) / 2, b.z1 - b.z0 - m, b.x0 - e, b.y0 + 0.2, b.y1 - 0.2, s, b.i * 13); face(3, (b.z0 + b.z1) / 2, b.z1 - b.z0 - m, b.x1 + e, b.y0 + 0.2, b.y1 - 0.2, (s + 0.37) % 1, b.i * 13 + 1); }
  }
  bq.mesh(keep(screenMaterial(keep(screenAtlas()))));
  const pq = quads(), G = city.gate, gb = city.boxes[G.box];
  face(0, G.x, gb.x1 - gb.x0, gb.z0 - 0.06, gb.y0, gb.y1, 0.1, 77, pq, [0, 96 / 256, 1, 160 / 256]); face(1, G.x, gb.x1 - gb.x0, gb.z1 + 0.06, gb.y0, gb.y1, 0.1, 78, pq, [0, 96 / 256, 1, 160 / 256]);
  face(1, Sx, 6.4, Sz + 1.9, 2.15, 3.05, 0.1, 80, pq, [0, 0, 640 / 1024, 96 / 256]);
  pq.mesh(keep(signMaterial(keep(placeTexture()))));

  // ---------- cars, people ----------
  group.add(makeCars(city, rnd, keep, opts.trafficScale ?? 1));
  group.add(makePeople(city, rnd, keep, lean ? 110 : 220));
  const trafficGlow = makeTraffic(city, rnd, keep, lean ? 0.35 : 0.6); group.add(trafficGlow);
  group.add(makeGlows(glows, keep));

  // ---------- trains (from the sim's own boxes, so what you see is what you land on) ----------
  const train = makeTrain(city, keep); group.add(train.mesh);
  const whale = makeWhale(keep); group.add(whale);
  const wp = { x: 0, y: 0, z: 0, yaw: 0 };

  return {
    group,
    update(t) { train.update(); whaleAt(t, wp); whale.position.set(wp.x, wp.y, wp.z); whale.rotation.set(Math.sin(t * 0.2) * 0.05, wp.yaw, Math.sin(t * 0.33) * 0.04); trafficGlow.visible = shared.uNeon.value > 0.5; },
    dispose() { for (const d of disposables) d.dispose?.(); scene.remove(group); },
  };
}

// streams along the streets: [x, z, dx, dz, length]
function streams(city) {
  const out = [], L = 2 * HALF;
  for (let i = 0; i < city.sx.length; i++) if (i !== 5) out.push([city.sx[i], -HALF, 0, 1, L, city.wx[i]]);
  for (let j = 0; j < city.sz.length; j++) out.push([-HALF, city.sz[j], 1, 0, L, city.wz[j]]);
  return out;
}
const STREAM_ATTR = (g, S, D2, X) => { g.setAttribute('aStart', new THREE.InstancedBufferAttribute(new Float32Array(S), 3)); g.setAttribute('aDir', new THREE.InstancedBufferAttribute(new Float32Array(D2), 2)); g.setAttribute('aMove', new THREE.InstancedBufferAttribute(new Float32Array(X), 4)); };
// aMove = length, speed, phase, tint
const STREAM_HEAD = 'attribute vec3 aStart; attribute vec2 aDir; attribute vec4 aMove; vec3 hue(float h) { return h < 0.2 ? vec3(0.9, 0.3, 0.28) : h < 0.4 ? vec3(0.95, 0.92, 0.86) : h < 0.55 ? vec3(0.3, 0.55, 0.85) : h < 0.7 ? vec3(1.0, 0.76, 0.25) : h < 0.85 ? vec3(0.3, 0.62, 0.52) : vec3(0.55, 0.42, 0.75); }';

function makeCars(city, rnd, keep, scale) {
  const p = propBuilder();
  p.add('box', '#ffffff', { s: [1.9, 0.7, 4.2], p: [0, 0.7, 0], id: 0 }).add('box', '#2c2540', { s: [1.7, 0.62, 2.3], p: [0, 1.35, -0.15], id: 1 }).add('box', '#ffffff', { s: [1.6, 0.1, 1.9], p: [0, 1.7, -0.15], id: 0 });
  p.add('box', '#fff2c0', { s: [1.7, 0.22, 0.1], p: [0, 0.78, 2.12], em: 1, id: 2 }).add('box', '#ff2a35', { s: [1.7, 0.2, 0.1], p: [0, 0.82, -2.12], em: 1, id: 3 }).add('box', '#ffcf5a', { s: [0.5, 0.22, 0.3], p: [0, 1.85, -0.1], em: 1, id: 2 });
  for (const x of [-0.85, 0.85]) for (const z of [-1.3, 1.35]) p.add('box', '#1a1428', { s: [0.3, 0.6, 0.66], p: [x, 0.32, z], id: 1 });
  const S = [], Dd = [], X = [];
  for (const [sx, sz, dx, dz, len, w] of streams(city)) for (const lo of w >= 28 ? [2.4, 6.6] : [2.2, 5.4]) for (const sg of [1, -1]) {
    const n = Math.max(1, Math.round((len / 62) * scale)), sp = 7 + rnd() * 5, off = rnd() * len;
    for (let k = 0; k < n; k++) { const ox = -dz * lo * -sg, oz = dx * lo * -sg; S.push(sg > 0 ? sx + ox : sx + ox + dx * len, 0, sg > 0 ? sz + oz : sz + oz + dz * len); Dd.push(dx * sg, dz * sg); X.push(len, sp, off + ((k + rnd() * 0.5) * len) / n, rnd()); }
  }
  const src = keep(p.geometry()), g = keep(new THREE.InstancedBufferGeometry()); g.index = src.index; for (const k of ['position', 'normal', 'aCol', 'aEm', 'aId']) g.setAttribute(k, src.getAttribute(k));
  STREAM_ATTR(g, S, Dd, X); g.instanceCount = X.length / 4;
  const m = new THREE.Mesh(g, keep(propMaterial({ head: STREAM_HEAD, vert: `
    float t = mod(aMove.z + uTime * aMove.y, aMove.x); vec2 f = aDir; mat3 rot = mat3(f.y, 0.0, -f.x, 0.0, 1.0, 0.0, f.x, 0.0, f.y);
    float ends = smoothstep(0.0, 10.0, t) * smoothstep(0.0, 10.0, aMove.x - t);
    p = rot * (p * ends) + aStart + vec3(f.x, 0.0, f.y) * t; n = rot * n; if (aCol.r > 0.99 && aEm < 0.5) vC = hue(aMove.w); vI += floor(aMove.z * 3.7) * 4.0;` })));
  m.frustumCulled = false; return m;
}

function makePeople(city, rnd, keep, count) {
  const p = propBuilder();
  p.add('box', '#ffffff', { s: [0.5, 0.72, 0.3], p: [0, 1.12, 0], id: 0 }).add('lowball', '#f0c8a4', { s: [0.2, 0.22, 0.2], p: [0, 1.7, 0], id: 1 }).add('lowball', '#2b1c30', { s: [0.22, 0.16, 0.22], p: [0, 1.8, -0.03], id: 2 });
  p.add('box', '#2f2b45', { s: [0.19, 0.78, 0.22], p: [-0.13, 0.39, 0], id: 3, em: 0.01 }).add('box', '#2f2b45', { s: [0.19, 0.78, 0.22], p: [0.13, 0.39, 0], id: 3, em: 0.02 });
  p.add('hemi', '#ffffff', { s: [0.85, 0.4, 0.85], p: [0, 2.05, 0], id: 2, em: 0.03 }); // umbrella, folded away when dry
  const S = [], Dd = [], X = [], L = streams(city);
  for (let k = 0; k < count; k++) { const [sx, sz, dx, dz, len, w] = L[Math.floor(rnd() * L.length)], sg = rnd() < 0.5 ? 1 : -1, lo = (w / 2 - 1.2 + (rnd() - 0.5) * 1.6) * (rnd() < 0.5 ? 1 : -1); S.push((sg > 0 ? sx : sx + dx * len) - dz * lo, 0.02, (sg > 0 ? sz : sz + dz * len) + dx * lo); Dd.push(dx * sg, dz * sg); X.push(len, 1.1 + rnd() * 0.7, rnd() * len, rnd()); }
  const src = keep(p.geometry()), g = keep(new THREE.InstancedBufferGeometry()); g.index = src.index; for (const k of ['position', 'normal', 'aCol', 'aEm', 'aId']) g.setAttribute(k, src.getAttribute(k));
  STREAM_ATTR(g, S, Dd, X); g.instanceCount = count;
  const m = new THREE.Mesh(g, keep(propMaterial({ side: THREE.DoubleSide, head: STREAM_HEAD, vert: `
    float t = mod(aMove.z + uTime * aMove.y, aMove.x); vec2 f = aDir; mat3 rot = mat3(f.y, 0.0, -f.x, 0.0, 1.0, 0.0, f.x, 0.0, f.y); float st = t * 3.6;
    if (aEm > 0.025) { p.xz *= uWet > 0.8 ? 1.0 : 0.0; p.y = uWet > 0.8 ? p.y : 1.2; } else if (aEm > 0.005) p.z += sin(st) * (0.78 - p.y) * (aEm > 0.015 ? -0.5 : 0.5);
    p.y += abs(sin(st)) * 0.05; vE = 0.0;
    p = rot * p + aStart + vec3(f.x, 0.0, f.y) * t; n = rot * n; if (aCol.r > 0.99) vC = hue(fract(aMove.w * (aEm > 0.02 ? 7.0 : 1.0))); vI += floor(aMove.z * 3.7) * 4.0;` })));
  m.frustumCulled = false; return m;
}

// far away a car is just its lights
function makeTraffic(city, rnd, keep, scale) {
  const S = [], Dd = [], X = [];
  for (const [sx, sz, dx, dz, len, w] of streams(city)) for (const lo of w >= 28 ? [2.4, 6.6] : [2.2, 5.4]) for (const sg of [1, -1]) { const n = Math.floor((len / 26) * scale), sp = 7 + rnd() * 5; for (let k = 0; k < n; k++) { const ox = -dz * lo * -sg, oz = dx * lo * -sg; S.push(sg > 0 ? sx + ox : sx + ox + dx * len, 0.9, sg > 0 ? sz + oz : sz + oz + dz * len); Dd.push(dx * sg, dz * sg); X.push(len, sp, rnd() * len, sg > 0 ? 1 : 0); } }
  const base = keep(new THREE.PlaneGeometry(1, 1)), g = keep(new THREE.InstancedBufferGeometry());
  g.index = base.index; g.setAttribute('position', base.getAttribute('position')); g.setAttribute('uv', base.getAttribute('uv')); STREAM_ATTR(g, S, Dd, X); g.instanceCount = X.length / 4;
  const m = new THREE.Mesh(g, keep(new THREE.ShaderMaterial({ uniforms: { ...shared }, ...additive(),
    vertexShader: /* glsl */ `uniform float uTime; uniform vec3 uCamPos; attribute vec3 aStart; attribute vec2 aDir; attribute vec4 aMove; varying vec2 vUv; varying float vCol; varying float vF;
      void main() { float t = mod(aMove.z + uTime * aMove.y, aMove.x); vec3 c = aStart + vec3(aDir.x, 0.0, aDir.y) * t; vec4 mv = viewMatrix * vec4(c, 1.0); float d = length(c - uCamPos); mv.xy += position.xy * (0.8 + d * 0.005) * vec2(1.6, 0.6); vUv = uv; vCol = aMove.w; vF = smoothstep(70.0, 140.0, d) * smoothstep(900.0, 300.0, d) * smoothstep(8.0, 20.0, t) * smoothstep(8.0, 20.0, aMove.x - t); gl_Position = projectionMatrix * mv; }`,
    fragmentShader: /* glsl */ `varying vec2 vUv; varying float vCol; varying float vF; void main() { float a = 1.0 - smoothstep(0.0, 1.0, length(vUv - 0.5) * 2.0); gl_FragColor = vec4((vCol > 0.5 ? vec3(1.0, 0.92, 0.7) : vec3(1.0, 0.12, 0.2)) * 1.4, a * a * vF); }` })));
  m.frustumCulled = false; return m;
}

function makeGlows(G, keep) {
  const g = keep(new THREE.BufferGeometry());
  g.setAttribute('position', new THREE.Float32BufferAttribute(G.pts, 3)); g.setAttribute('aCol', new THREE.Float32BufferAttribute(G.cols, 3)); g.setAttribute('aSize', new THREE.Float32BufferAttribute(G.sizes, 1)); g.setAttribute('aBlink', new THREE.Float32BufferAttribute(G.blink, 1));
  const m = new THREE.Points(g, keep(new THREE.ShaderMaterial({ uniforms: { ...shared }, ...additive(),
    vertexShader: /* glsl */ `uniform float uTime; uniform vec2 uRes; uniform float uNeon; attribute vec3 aCol; attribute float aSize; attribute float aBlink; varying vec3 vCol;
      void main() { vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mv; float on = aBlink > 0.5 ? 0.35 + 0.65 * smoothstep(0.2, 0.5, abs(fract(uTime * 0.35 + position.x * 0.01) - 0.5) * 2.0) : 1.0; vCol = aCol * on * (0.35 + 0.65 * uNeon); gl_PointSize = clamp(aSize * uRes.y * 0.9 / -mv.z, 2.0, 60.0); }`,
    fragmentShader: /* glsl */ `varying vec3 vCol; void main() { float a = 1.0 - smoothstep(0.1, 1.0, length(gl_PointCoord - 0.5) * 2.0); gl_FragColor = vec4(vCol * 1.3, a * a); }` })));
  m.frustumCulled = false; return m;
}

function makeTrain(city, keep) {
  const T = city.train, p = propBuilder(), L = T.car, h = T.y1 - T.y0;
  p.add('box', '#ece8f0', { s: [T.w * 2, h - 0.9, L - 0.7], p: [0, 0.75 + (h - 0.9) / 2, 0], id: 210 }).add('box', '#c9c4d4', { s: [T.w * 1.7, 0.35, L - 1.2], p: [0, h - 0.17, 0], id: 211 }).add('box', '#3a3450', { s: [T.w * 1.8, 0.8, L - 1.6], p: [0, 0.4, 0], id: 212 });
  p.add('box', '#ff7a3d', { s: [T.w * 2 + 0.06, 0.34, L - 0.66], p: [0, 1.35, 0], id: 213 });
  for (let k = 0; k < 6; k++) p.add('box', k % 3 === 1 ? '#c2bccf' : '#ffe9b0', { s: [T.w * 2 + 0.08, k % 3 === 1 ? 2.1 : 1.05, 2.1], p: [0, k % 3 === 1 ? 1.95 : 2.35, -7.5 + k * 3], em: k % 3 === 1 ? 0 : 0.9, id: 214 + (k % 3) });
  p.add('box', '#8a869a', { s: [1.4, 0.3, 3.4], p: [0, h + 0.1, 2.5], id: 217 });
  for (const s of [-1, 1]) p.add('box', '#fff3c4', { s: [3, 0.7, 0.1], p: [0, 2.5, s * (L / 2 - 0.33)], em: 0.8, id: 218 });
  const n = city.dyn.length * T.cars, mesh = new THREE.InstancedMesh(keep(p.geometry()), keep(propMaterial()), n), m4 = new THREE.Matrix4();
  mesh.frustumCulled = false;
  return { mesh, update() { let k = 0; for (const b of city.dyn) for (let c = 0; c < T.cars; c++) { m4.makeTranslation((b.x0 + b.x1) / 2, b.y0, b.z0 + (c + 0.5) * L); mesh.setMatrixAt(k++, m4); } mesh.instanceMatrix.needsUpdate = true; } };
}

function makeWhale(keep) {
  const p = propBuilder();
  const body = (v) => { const u = (v.z + 1) / 2; const k = 0.18 + 0.82 * Math.sin(Math.PI * Math.min(1, 0.12 + u * 0.72)); v.x *= k; v.y *= k; };
  p.add('ball', '#5a8fd0', { s: [6.6, 6, 17], f: body, id: 190 }).add('ball', '#f4ecd8', { s: [6.2, 5.6, 16.4], p: [0, -0.9, 0.5], f: body, id: 191 });
  for (const s of [-1, 1]) { p.add('box', '#4677b8', { s: [7, 0.5, 3], p: [s * 7.5, -2, 4], r: [0, s * 0.5, s * -0.4], id: 192 }); p.add('box', '#4677b8', { s: [6, 0.5, 3], p: [s * 2.8, 0.6, -16.6], r: [0, s * 0.6, 0], id: 192 }); p.add('ball', '#231541', { s: [0.5, 0.7, 0.7], p: [s * 5.35, 0.4, 10.2], id: 193 }); p.add('ball', '#ff9fb2', { s: [0.3, 0.6, 0.9], p: [s * 5.5, -1.4, 9.4], id: 194 }); }
  p.add('box', '#ff7a3d', { s: [2.4, 1.8, 6], p: [0, -7, 2], id: 195 }).add('box', '#ffe9b0', { s: [2.5, 0.7, 5], p: [0, -6.8, 2], em: 1, id: 196 });
  const m = new THREE.Mesh(keep(p.geometry()), keep(propMaterial())); m.rotation.order = 'YXZ'; m.frustumCulled = false; return m;
}
