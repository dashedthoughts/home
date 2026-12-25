// ITO city renderer. Everything static is merged into 3 x 3 chunks (so the camera only pays for what it sees);
// cars, people, trains and the whale are instanced and moved in the vertex shader or from the sim clock.
import * as THREE from 'three';
import { K, ST, D, makeRng, HALF, insideAny } from '../sim/city.js';
import { whaleAt } from '../sim/index.js';
import { paintTextures, buildingMaterial, signMaterial, screenMaterial, groundMaterial, propMaterial, additive, shared } from './materials.js';
import { signAtlas, screenAtlas, placeTexture } from './textures.js';
import { breathe } from '../../pace.js';
import { facadeBuilder, propBuilder, rgb, mul } from './build.js';
import { fineChunks, dressWalls, poles, leaves, washes } from './detail.js';
import { makeCars, makePeople, streams, loft } from './traffic.js';

const DARK = [0.17, 0.16, 0.21], STEEL = [0.45, 0.45, 0.5], CREAM = [0.76, 0.72, 0.66], GREEN = [0.2, 0.3, 0.17], PINK = [0.62, 0.45, 0.47], WOOD = [0.42, 0.3, 0.22];
const CLOTH = ['#d8d2c4', '#8e97a6', '#5f7f95', '#b9a274', '#7d8f7a', '#e2ddd4', '#a77a62'].map(rgb);
const AWN = ['#7a3b36', '#2f5a55', '#a67c45', '#34476e', '#5b4a5e', '#4d6038'].map(rgb);

// walls take their colour from concrete, tile and old paint, not from a paintbox: each building keeps its hue, a long way down
const tone = (c) => { const l = 0.3 * c[0] + 0.55 * c[1] + 0.15 * c[2], k = 0.36, m = 0.22 + l * 0.62; return [0, 1, 2].map((i) => Math.min(0.9, Math.max(0.03, (l + (c[i] - l) * k) * (m / Math.max(l, 0.05)) * [1.03, 1, 0.97][i]))); };

// put together a stretch at a time, so the page can draw and answer in between
export async function createCityView(city, scene, opts = {}) {
  const disposables = [];
  const keep = (o) => { disposables.push(o); return o; };
  const rnd = makeRng(city.seed * 3 + 1), R = (a, b) => a + (b - a) * rnd(), pick = (a) => a[Math.floor(rnd() * a.length)];
  const group = new THREE.Group();
  scene.add(group);
  const lean = !!opts.lean;

  // ---------- chunks ----------
  const NC = 3, chunks = Array.from({ length: NC * NC }, () => facadeBuilder(32768));
  const at = (x, z) => { const i = Math.max(0, Math.min(NC - 1, Math.floor(((x + HALF) / (2 * HALF)) * NC))), j = Math.max(0, Math.min(NC - 1, Math.floor(((z + HALF) / (2 * HALF)) * NC))); return chunks[i * NC + j]; };
  let uid = 4000;
  for (const b of city.boxes) b.tone = tone(b.col);
  const fine = fineChunks(lean ? 80 : opts.plain ? 120 : 190), leaf = leaves(keep, lean);
  const bx = (x0, y0, z0, x1, y1, z1, col, o = {}) => at((x0 + x1) / 2, (z0 + z1) / 2).set({ col, id: o.id ?? uid++, ...o }).box(Math.min(x0, x1), y0, Math.min(z0, z1), Math.max(x0, x1), y1, Math.max(z0, z1), o.bottom, o.flat);
  const fx = (x0, y0, z0, x1, y1, z1, col, o = {}) => fine.at((x0 + x1) / 2, (z0 + z1) / 2).set({ col, id: o.id ?? uid++, ...o }).box(Math.min(x0, x1), y0, Math.min(z0, z1), Math.max(x0, x1), y1, Math.max(z0, z1), o.bottom, o.flat);
  const glows = { pts: [], cols: [], sizes: [], blink: [] };
  const glow = (x, y, z, c, s, bl = 0) => { glows.pts.push(x, y, z); glows.cols.push(...c); glows.sizes.push(s); glows.blink.push(bl); };

  // ---------- the boxes the simulation knows about ----------
  for (const b of city.boxes) {
    if (b.kind === K.TRAIN || b.kind === K.STALL) continue;
    const o = { id: b.i, st: b.st, lit: b.lit, seed: ((b.bid + 7) * 0.137) % 17 }, c = at((b.x0 + b.x1) / 2, (b.z0 + b.z1) / 2);
    const cx = (b.x0 + b.x1) / 2, cz = (b.z0 + b.z1) / 2, r = (b.x1 - b.x0) / 2;
    if (b.kind === K.BOARD) {
      bx(b.x0, b.y0, b.z0, b.x1, b.y1, b.z1, b.bid === -4 ? [0.3, 0.14, 0.2] : DARK, { id: b.i, bottom: true });
      if (b.bid >= 0) { const ax = b.x1 - b.x0 > b.z1 - b.z0, n = 3; for (let k = 0; k < n; k++) { const u = 0.12 + (0.76 * k) / (n - 1), x = ax ? b.x0 + (b.x1 - b.x0) * u : cx, z = ax ? cz : b.z0 + (b.z1 - b.z0) * u; bx(x - 0.2, b.y0 - 2, z - 0.2, x + 0.2, b.y0, z + 0.2, DARK, { id: b.i }); } }
    } else if (b.shape === 'tank') {
      const h = b.y1 - b.y0, y = b.y0 + h * 0.3;
      c.set({ col: DARK, id: b.i }); for (const [i, j] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) c.box(cx + i * r * 0.6 - 0.14, b.y0, cz + j * r * 0.6 - 0.14, cx + i * r * 0.6 + 0.14, y, cz + j * r * 0.6 + 0.14);
      c.set({ col: b.tone, id: b.i + 1 }).prism(cx, cz, y, b.y0 + h * 0.8, r, r * 0.96, 10); c.set({ col: mul(b.tone, 0.6), id: b.i + 2 }).prism(cx, cz, b.y0 + h * 0.8, b.y1 + 0.4, r * 1.08, 0, 10);
      c.set({ col: mul(b.tone, 0.55), id: b.i + 3 }).prism(cx, cz, y + h * 0.18, y + h * 0.22, r * 1.03, r * 1.03, 10);
    } else if (b.shape === 'round' && b.kind === K.CHIMNEY) {
      c.set({ col: b.tone, id: b.i }).prism(cx, cz, b.y0, b.y1, r * 1.12, r * 0.86, 10);
      c.set({ col: [0.45, 0.2, 0.17], id: b.i + 1 }); for (const u of [0.72, 0.9]) c.prism(cx, cz, b.y0 + (b.y1 - b.y0) * u, b.y0 + (b.y1 - b.y0) * u + 1.6, r * 1.0, r * 0.98, 10);
    } else if (b.shape === 'round') {
      c.set({ col: b.tone, id: b.i }).prism(cx, cz, b.y0, b.y1, r * 1.06, r * 1.06, 14);
      c.set({ col: mul(b.tone, 1.35), id: b.i + 1 }).prism(cx, cz, b.y0 + 4, b.y0 + 5.6, r * 1.09, r * 1.09, 14); c.set({ col: mul(b.tone, 0.75), id: b.i + 2 }).prism(cx, cz, b.y0, b.y0 + 0.8, r * 1.14, r * 1.14, 14);
    } else if (b.shape === 'deck') {
      const y = b.y0, h = b.y1 - b.y0, rr = r * 1.13;
      c.set({ col: b.tone, id: b.i }).prism(cx, cz, y, y + 2, rr * 0.8, rr, 16, false); c.set({ ...o, col: [0.35, 0.3, 0.45] }).prism(cx, cz, y + 2, y + h - 2.4, rr * 0.97, rr * 0.97, 16, false);
      c.set({ col: b.tone, id: b.i + 2 }).prism(cx, cz, y + h - 2.4, y + h, rr, rr * 0.98, 16); c.set({ col: [1, 0.85, 0.5], st: 30, id: b.i + 3 }).prism(cx, cz, y + 1.6, y + 2.2, rr * 1.02, rr * 1.02, 16, false);
    } else if (b.bal) { // flats: walls set back, a slab and rail on every floor, washing out to dry
      const e = b.bal; bx(b.x0 + e, b.y0, b.z0 + e, b.x1 - e, b.y1, b.z1 - e, b.tone, o);
      let f = 0; for (let y = b.y0 + 4.9; y < b.y1 - 2; y += 3.6, f++) {
        bx(b.x0, y, b.z0, b.x1, y + 0.95, b.z1, f % 2 ? mul(b.tone, 1.22) : CREAM, { id: b.i + 11 + f, flat: true, bottom: true });
        for (let k = 0; k < 3; k++) if (rnd() < 0.6) { const s = rnd() < 0.5, x = R(b.x0 + 2, b.x1 - 4), w = R(0.8, 1.7), z = s ? b.z0 + 0.35 : b.z1 - 0.35; bx(x, y + 0.75, z - 0.05, x + w, y + 2.1, z + 0.05, pick(CLOTH), { bottom: true }); }
      }
      bx(b.x0, b.y1 - 0.8, b.z0, b.x1, b.y1, b.z1, mul(b.tone, 0.8), { id: b.i + 3, bottom: true, flat: true });
    } else bx(b.x0, b.y0, b.z0, b.x1, b.y1, b.z1, b.tone, { ...o, bottom: b.y0 > 1, flat: b.st === ST.LATTICE });
  }

  await breathe();
  // ---------- roofs: a lip all round, then whatever people up here have made of the place ----------
  const clear = (x, y, z, m = 1.2) => !insideAny(city, x, y + 1, z, m);
  for (const r of city.roofs) {
    const b = city.boxes[r.box], w = r.x1 - r.x0, d = r.z1 - r.z0, y = r.y, col = mul(b.tone, 1.18), p = 0.35, h = 0.5;
    if (b.shape === 'round') continue;
    fx(r.x0, y, r.z0, r.x1, y + h, r.z0 + p, col, { id: b.i + 5, flat: true }); fx(r.x0, y, r.z1 - p, r.x1, y + h, r.z1, col, { id: b.i + 5, flat: true });
    fx(r.x0, y, r.z0, r.x0 + p, y + h, r.z1, col, { id: b.i + 6, flat: true }); fx(r.x1 - p, y, r.z0, r.x1, y + h, r.z1, col, { id: b.i + 6, flat: true });
    if (w < 9 || d < 9) continue;
    const spot = (m) => { for (let q = 0; q < 6; q++) { const x = R(r.x0 + m + 0.6, r.x1 - m - 0.6), z = R(r.z0 + m + 0.6, r.z1 - m - 0.6); if (clear(x, y, z, m)) return [x, z]; } return null; };
    const garden = r.terrace || ((r.dis === D.OLD || r.dis === D.GARDEN) && rnd() < 0.7) || rnd() < 0.12;
    if (garden) for (let k = 0; k < 4 + Math.floor((w * d) / 130); k++) { // planters and shrubs along the edges
      const s = spot(1.4); if (!s) continue; const [x, z] = s, g = fine.at(x, z);
      if (rnd() < 0.5) { fx(x - 1.3, y, z - 0.7, x + 1.3, y + 0.6, z + 0.7, WOOD); leaf.clump(x - 0.6, y + 1, z, 0.75, 0.8, GREEN); leaf.clump(x + 0.6, y + 1.1, z, 0.7, 1, mul(GREEN, 1.2)); }
      else { g.set({ col: WOOD, id: uid++ }).prism(x, z, y, y + 1.4, 0.16, 0.12, 5, false); leaf.clump(x, y + 2.3, z, 1.3, 0.95, mul(GREEN, R(0.8, 1.3))); }
    }
    for (let k = 0; k < 1 + (w * d > 300 ? 2 : 0); k++) { const s = spot(1.8); if (!s) break; const [x, z] = s; // condenser units with a fan ring
      fx(x - 1.1, y, z - 0.6, x + 1.1, y + 1.5, z + 0.6, [0.78, 0.78, 0.82]); fx(x - 0.75, y + 0.3, z + 0.6, x + 0.35, y + 1.25, z + 0.64, DARK); }
    if (r.dis !== D.TOWERS && y < 80 && rnd() < 0.6) { const s = spot(3.4); if (s) { const [x, z] = s, ax = rnd() < 0.5; // washing line
      for (const e of [-3, 3]) fx(x + (ax ? e : 0) - 0.08, y, z + (ax ? 0 : e) - 0.08, x + (ax ? e : 0) + 0.08, y + 2.3, z + (ax ? 0 : e) + 0.08, DARK);
      fx(x - (ax ? 3 : 0.03), y + 2.2, z - (ax ? 0.03 : 3), x + (ax ? 3 : 0.03), y + 2.26, z + (ax ? 0.03 : 3), DARK);
      for (let q = -2.6; q < 2.4; q += R(0.9, 1.3)) { const ww = R(0.5, 0.95), hh = R(0.7, 1.4); fx(x + (ax ? q : -0.04), y + 2.2 - hh, z + (ax ? -0.04 : q), x + (ax ? q + ww : 0.04), y + 2.2, z + (ax ? 0.04 : q + ww), pick(CLOTH), { bottom: true }); } } }
    if (r.dis === D.TOWERS && r.top && w > 20 && d > 20 && rnd() < 0.6) { const c = fine.at(r.x0, r.z0), x = (r.x0 + r.x1) / 2, z = (r.z0 + r.z1) / 2; if (clear(x, y, z, 5)) { c.set({ col: CREAM, id: uid++ }).prism(x, z, y, y + 0.12, 6, 6, 20); c.set({ col: [0.5, 0.22, 0.2], id: uid++ }).prism(x, z, y, y + 0.16, 5.2, 5.2, 20); c.set({ col: mul(b.tone, 0.8), id: uid++ }).prism(x, z, y, y + 0.2, 4.5, 4.5, 20); for (const [a, e] of [[-1.5, 0.35], [1.5, 0.35]]) fx(x + a - e, y, z - 2.2, x + a + e, y + 0.26, z + 2.2, CREAM); fx(x - 1.5, y, z - 0.35, x + 1.5, y + 0.26, z + 0.35, CREAM); } }
    if (rnd() < 0.3) { const s = spot(1.2); if (s) { const [x, z] = s; fx(x - 0.06, y, z - 0.06, x + 0.06, y + 3.6, z + 0.06, STEEL); for (let q = 0; q < 4; q++) fx(x - 0.9 + q * 0.1, y + 2 + q * 0.42, z - 0.04, x + 0.9 - q * 0.1, y + 2.08 + q * 0.42, z + 0.04, STEEL); } }
  }

  await breathe();
  // ---------- podium decks: the big low roofs you fly over, laid out as places people use ----------
  for (const b of city.boxes) {
    if (b.kind !== K.PODIUM || b.x1 - b.x0 < 16 || b.z1 - b.z0 < 16) continue;
    const y = b.y1, theme = Math.floor(rnd() * 3), hedge = mul(GREEN, R(0.8, 1.1)), deck = [[0.44, 0.33, 0.25], [0.36, 0.38, 0.38], [0.4, 0.34, 0.32]][theme];
    for (let f = 0; f < 4; f++) {
      const ax = f < 2, a = (ax ? b.x0 : b.z0) + 1.2, e = (ax ? b.x1 : b.z1) - 1.2, edge = f === 0 ? b.z0 : f === 1 ? b.z1 : f === 2 ? b.x0 : b.x1, sg = f % 2 ? -1 : 1;
      const put = (u0, u1, v0, v1, h0, h1, col, o) => { const p0 = edge + sg * v0, p1 = edge + sg * v1, lo = Math.min(p0, p1), hi = Math.max(p0, p1); if (ax) fx(u0, y + h0, lo, u1, y + h1, hi, col, o); else fx(lo, y + h0, u0, hi, y + h1, u1, col, o); };
      const free = (u, v, m) => (ax ? clear(u, y, edge + sg * v, m) : clear(edge + sg * v, y, u, m));
      for (let u = a; u < e - 4; u += 8) { // a hedge along the rim, a strip of decking, then one small thing per bay
        const w = Math.min(6.6, e - u); put(u, u + w, 0.7, 1.7, 0, 0.95, hedge); if (!free(u + 3, 4, 1.6)) continue;
        put(u - 0.4, u + w + 0.4, 2.2, 6, 0.02, 0.1, deck, { flat: true });
        const q = rnd(), c = ax ? [u + 3, edge + sg * 4] : [edge + sg * 4, u + 3], g = fine.at(c[0], c[1]);
        if (q < 0.26) { g.set({ col: [0.38, 0.25, 0.22], id: uid++ }).prism(c[0], c[1], y, y + 2, 0.16, 0.12, 5, false); leaf.crown(c[0], y + 3.1, c[1], 1.4, 1.2, mul(GREEN, R(0.85, 1.25)), rnd); }
        else if (q < 0.5) { const uc = pick(CLOTH); g.set({ col: uc, id: uid++ }).prism(c[0], c[1], y + 2.3, y + 3.1, 1.7, 0.05, 8); fx(c[0] - 0.05, y, c[1] - 0.05, c[0] + 0.05, y + 2.5, c[1] + 0.05, DARK); g.set({ col: CREAM, id: uid++ }).prism(c[0], c[1], y + 0.7, y + 0.8, 0.7, 0.7, 8); }
        else if (q < 0.64) { put(u + 0.6, u + 5.4, 3.2, 4.8, 0.1, 0.75, [1, 0.86, 0.5], { st: 30 }); put(u + 0.4, u + 5.6, 3, 5, 0.1, 0.4, DARK, {}); }
        else if (q < 0.76) { put(u + 1, u + 4.4, 3, 5.2, 0.1, 2.3, CREAM); put(u + 1.3, u + 4.1, 2.95, 3.05, 1, 1.8, [1, 0.8, 0.5], { st: 30 }); put(u + 0.7, u + 4.7, 2.5, 5.3, 2.3, 2.5, pick(CLOTH)); }
        else if (q < 0.88) { put(u + 1, u + 4.6, 3.3, 3.9, 0.45, 0.6, WOOD); put(u + 1, u + 4.6, 3.9, 4, 0.6, 1.1, WOOD); }
      }
    }
  }

  // ---------- masts and spires ----------
  for (const m of city.masts) {
    const c = at(m.x, m.z), h = m.y1 - m.y0, r = m.land ? 1.5 : m.spire ? 0.9 : 0.4;
    c.set({ col: m.land ? [0.6, 0.3, 0.24] : STEEL, id: uid++ }).prism(m.x, m.z, m.y0, m.y1, r, m.spire ? 0 : 0.2, 6);
    if (!m.spire || m.land) for (let y = m.y0 + 4; y < m.y1 - 5; y += 6) bx(m.x - 1.4, y, m.z - 0.1, m.x + 1.4, y + 0.22, m.z + 0.1, STEEL);
    glow(m.x, m.y1 + 0.3, m.z, [1, 0.12, 0.15], 3, 1);
  }
  for (const t of city.towers) if (t.H > 150) for (const x of [t.x0, t.x1]) glow(x, t.top + 0.6, t.z0, [1, 0.12, 0.15], 2.4, 1);

  await breathe();
  // ---------- tracks and walkway dressing ----------
  const V = city.viaduct, zN = 12, lines = [];
  for (let k = 0; k < zN; k++) { // in lengths, so each lands in its own chunk
    const a = V.z0 + ((V.z1 - V.z0) * k) / zN, b = V.z0 + ((V.z1 - V.z0) * (k + 1)) / zN;
    for (const s of [-1, 1]) { const ex = V.x + s * V.half; bx(ex, V.y1, a, ex - s * 0.4, V.y1 + 1, b, [0.46, 0.45, 0.49], { id: 1400, flat: true }); bx(ex + s * 0.22, V.y1 + 1, a, ex - s * 0.55, V.y1 + 1.16, b, [0.56, 0.54, 0.57], { id: 1401 }); bx(ex + s * 0.3, V.y1 - 0.55, a, ex, V.y1 - 0.15, b, [0.4, 0.39, 0.43], { id: 1404, bottom: true }); }
    for (const t of [-3.3, 3.3]) { bx(V.x + t - 1.9, V.y1, a, V.x + t + 1.9, V.y1 + 0.16, b, [0.3, 0.27, 0.27], { id: 1402 }); for (const off of [-0.8, 0.8]) bx(V.x + t + off - 0.07, V.y1 + 0.16, a, V.x + t + off + 0.07, V.y1 + 0.46, b, [0.52, 0.45, 0.42], { id: 1405 }); }
    for (let z = Math.ceil(a / 1.5) * 1.5; z < b; z += 1.5) for (const t of [-3.3, 3.3]) fx(V.x + t - 1.35, V.y1 + 0.16, z, V.x + t + 1.35, V.y1 + 0.27, z + 0.34, [0.47, 0.45, 0.45], { id: 1403 });
  }
  // masts over the line and the wires they carry
  for (let z = V.z0 + 20, last = null; z < V.z1; z += 40) {
    const top = V.y1 + 7.4; for (const s of [-1, 1]) { const x = V.x + s * (V.half - 0.25); bx(x - 0.13, V.y1, z - 0.13, x + 0.13, top + 0.9, z + 0.13, STEEL, { id: 1406 }); fx(x - 0.3, V.y1, z - 0.3, x + 0.3, V.y1 + 0.5, z + 0.3, [0.5, 0.49, 0.52], { id: 1407 }); }
    bx(V.x - V.half, top, z - 0.09, V.x + V.half, top + 0.16, z + 0.09, STEEL, { id: 1406, bottom: true }); fx(V.x - V.half, top + 0.62, z - 0.05, V.x + V.half, top + 0.72, z + 0.05, STEEL, { id: 1406, bottom: true });
    if (last !== null) for (const t of [-3.3, 3.3]) { lines.push([[V.x + t, top - 1.7, last], [V.x + t, top - 1.7, z], 0], [[V.x + t, top - 0.05, last], [V.x + t, top - 0.05, z], 1.1]); } last = z;
  }
  const Wk = city.walk;
  for (const s of [-1, 1]) { bx(Wk.x0, Wk.y1, Wk.z + s * Wk.half, Wk.x1, Wk.y1 + 0.28, Wk.z + s * (Wk.half - 0.22), [0.42, 0.42, 0.45], { id: 1410, flat: true }); for (const y of [0.62, 1.0]) bx(Wk.x0, Wk.y1 + y, Wk.z + s * (Wk.half - 0.07), Wk.x1, Wk.y1 + y + 0.07, Wk.z + s * (Wk.half - 0.14), STEEL, { id: 1411, bottom: true }); for (let x = Wk.x0 + 1; x < Wk.x1; x += 2.5) fx(x - 0.04, Wk.y1 + 0.28, Wk.z + s * (Wk.half - 0.07), x + 0.04, Wk.y1 + 1, Wk.z + s * (Wk.half - 0.14), STEEL, { id: 1411 }); }
  // tall lamps, each with an arm and a small flat head, one side then the other
  for (let x = Wk.x0 + 6, k = 0; x < Wk.x1; x += 14, k++) { const s = k % 2 ? 1 : -1, z = Wk.z + s * (Wk.half - 0.35), e = z - s * 1.1; bx(x - 0.06, Wk.y1, z - 0.06, x + 0.06, Wk.y1 + 3.9, z + 0.06, DARK); fx(x - 0.04, Wk.y1 + 3.82, Math.min(z, e), x + 0.04, Wk.y1 + 3.9, Math.max(z, e), DARK, { bottom: true }); bx(x - 0.14, Wk.y1 + 3.74, e - 0.32, x + 0.14, Wk.y1 + 3.82, e + 0.32, [1, 0.82, 0.55], { st: 30, bottom: true }); glow(x, Wk.y1 + 3.72, e, [1, 0.76, 0.45], 1.3); }

  // ---------- shrine roof, torii beams, park paths and trees ----------
  const pk = city.park; city.crowns = []; // where the leaves are: the camera on the result screen keeps clear of them
  {
    const { x, z } = pk.hall, c = at(x, z), G = [0.24, 0.42, 0.42];
    c.set({ col: G, id: 1420 });
    const e = 11.5, f = 8.5, y0 = 6.6, y1 = 11.6; // a curved gable from three slopes a side
    for (const s of [-1, 1]) { const S = [[f, y0], [f * 0.6, y0 + 1.5], [f * 0.25, y0 + 3.6], [0, y1]]; for (let k = 0; k < 3; k++) { const A = S[k], B = S[k + 1]; if (s > 0) c.quad([x - e, A[1], z + A[0]], [x + e, A[1], z + A[0]], [x + e * 0.97, B[1], z + B[0]], [x - e * 0.97, B[1], z + B[0]], 0); else c.quad([x + e, A[1], z - A[0]], [x - e, A[1], z - A[0]], [x - e * 0.97, B[1], z - B[0]], [x + e * 0.97, B[1], z - B[0]], 0); } }
    for (const s of [-1, 1]) { const q = x + s * e * 0.96; const A = [q, y0, z - f], B = [q, y0, z + f], C2 = [q, y1, z]; c.set({ col: CREAM, id: 1421 }); if (s > 0) c.tri(B, A, C2); else c.tri(A, B, C2); }
    bx(x - 11, y1 - 0.2, z - 0.4, x + 11, y1 + 0.5, z + 0.4, [0.85, 0.65, 0.25], { id: 1424 });
    { // paper doors in a wooden frame, a deep step, the posts of the porch and a rope over the box
      const WD = [0.2, 0.13, 0.11], f0 = z + 6; for (let k = -2; k < 2; k++) { bx(x + k * 1.45 + 0.04, 0.95, f0, x + k * 1.45 + 1.41, 3.5, f0 + 0.08, [0.86, 0.56, 0.29], { st: 30, id: 1425 }); for (let j = 1; j < 4; j++) fx(x + k * 1.45 + j * 0.36, 0.95, f0 + 0.08, x + k * 1.45 + j * 0.36 + 0.05, 3.5, f0 + 0.14, WD, { id: 1428 }); for (let j = 1; j < 6; j++) fx(x + k * 1.45, 0.95 + j * 0.43, f0 + 0.08, x + k * 1.45 + 1.45, 0.99 + j * 0.43, f0 + 0.13, WD, { id: 1428 }); }
      for (let k = -2; k <= 2; k++) bx(x + k * 1.45 - 0.09, 0.8, f0 - 0.05, x + k * 1.45 + 0.09, 3.7, f0 + 0.2, WD, { id: 1429 }); bx(x - 3.2, 3.5, f0, x + 3.2, 3.8, f0 + 0.26, WD, { id: 1429, bottom: true });
      for (const s of [-1, 1]) for (const q of [3.6, 9]) c.set({ col: WD, id: 1430 }).prism(x + s * q, z + 8, 0, 6.7, 0.24, 0.22, 8); bx(x - 10, 6.1, z + 7.8, x + 10, 6.5, z + 8.2, WD, { id: 1431, bottom: true });
      for (let k = 0; k < 3; k++) bx(x - 4 - k * 0.3, 0, z + 6, x + 4 + k * 0.3, 0.8 - k * 0.27, z + 8.4 + k * 0.45, [0.44, 0.42, 0.42], { id: 1426 + k * 10 }); bx(x - 0.8, 0.8, z + 7, x + 0.8, 1.55, z + 7.7, WD, { id: 1432 }); fine.at(x, z).limb([x, 5.9, z + 7.4], [x, 1.9, z + 7.4], 0.09, 0.07);
    }
    const T = pk.torii, VR = [0.5, 0.19, 0.15];
    bx(T.x - 6.4, 7.1, T.z - 0.35, T.x + 6.4, 7.8, T.z + 0.35, VR, { id: 1422 }); bx(T.x - 8.4, 10.2, T.z - 0.9, T.x + 8.4, 11, T.z + 0.9, DARK, { id: 1423, bottom: true }); bx(T.x - 0.6, 7.8, T.z - 0.3, T.x + 0.6, 9, T.z + 0.3, [0.9, 0.7, 0.3], { id: 1427 });
    for (let k = -3; k <= 3; k++) if (k) { const g = fine.at(x, z), lx = x + k * 2.6, lz = z + 8; g.set({ col: [0.95, 0.55, 0.27], st: 30, id: 1440 + k }).prism(lx, lz, 4.72, 5.05, 0.2, 0.33, 10).prism(lx, lz, 5.05, 5.4, 0.33, 0.33, 10).prism(lx, lz, 5.4, 5.7, 0.33, 0.2, 10); g.set({ col: DARK, id: 1450 }).prism(lx, lz, 5.7, 6.1, 0.13, 0.1, 6); glow(lx, 5.2, lz + 0.2, [1, 0.5, 0.22], 1.5); }
    for (let k = 0; k < 10; k++) { const lx = T.x + (k % 2 ? 7 : -7), lz = T.z + 6 + Math.floor(k / 2) * 9; if (lz > pk.z1 - 4) continue; const g = fine.at(lx, lz), SN = [0.4, 0.39, 0.41]; g.set({ col: SN, id: 1460 + k }).prism(lx, lz, 0, 0.25, 0.5, 0.42, 6).prism(lx, lz, 0.25, 1.15, 0.17, 0.15, 8).prism(lx, lz, 1.15, 1.38, 0.2, 0.42, 6).prism(lx, lz, 1.86, 2.25, 0.62, 0.1, 6).prism(lx, lz, 2.25, 2.45, 0.1, 0.03, 6); g.set({ col: [1, 0.66, 0.34], st: 30, id: 1470 + k }).prism(lx, lz, 1.38, 1.86, 0.25, 0.25, 6); glow(lx, 1.65, lz, [1, 0.55, 0.26], 1.3); }
    for (const t of pk.trees) { const g = at(t.x, t.z), c1 = t.pink ? mul(PINK, R(0.85, 1.05)) : mul(GREEN, R(0.75, 1.3)); g.set({ col: [0.2, 0.15, 0.14], id: uid++ }).prism(t.x, t.z, 0, t.h * 0.62, 0.38, 0.2, 6, false); for (let k = 0; k < 4; k++) { const a = rnd() * 6.28, r = t.r * R(0.4, 0.7); g.limb([t.x, t.h * R(0.36, 0.55), t.z], [t.x + Math.cos(a) * r, t.h * R(0.62, 0.8), t.z + Math.sin(a) * r], 0.16, 0.05); } leaf.crown(t.x, t.h * 0.72, t.z, t.r * 0.86, t.h * 0.26, c1, rnd); leaf.crown(t.x + t.r * 0.35, t.h * 0.86, t.z - t.r * 0.3, t.r * 0.6, t.h * 0.17, mul(c1, 1.1), rnd); city.crowns.push([t.x, t.h * 0.76, t.z, t.r * 1.05, t.h * 0.32]); }
  }

  await breathe();
  // ---------- the street: lamps, trees, awnings, vending machines, signals ----------
  const inBlockRow = (v, S, W) => { for (let k = 0; k < S.length; k++) if (Math.abs(v - S[k]) < W[k] / 2 + 1) return false; return true; };
  const lamp = (x, z, dx, dz) => { fx(x - 0.09, 0, z - 0.09, x + 0.09, 6.2, z + 0.09, DARK); fx(x + Math.min(0, dx * 1.6) - 0.06, 6.1, z + Math.min(0, dz * 1.6) - 0.06, x + Math.max(0, dx * 1.6) + 0.06, 6.25, z + Math.max(0, dz * 1.6) + 0.06, DARK); fx(x + dx * 1.6 - 0.3, 5.75, z + dz * 1.6 - 0.3, x + dx * 1.6 + 0.3, 6.1, z + dz * 1.6 + 0.3, [1, 0.85, 0.55], { st: 30, bottom: true }); };
  const tree = (x, z) => { const h = R(5.5, 8.5), r = R(1.4, 2), c = mul(GREEN, R(0.8, 1.35)), g = fine.at(x, z); g.set({ col: [0.21, 0.17, 0.16], id: uid++ }).prism(x, z, 0, h * 0.6, 0.16, 0.1, 6, false); for (let k = 0; k < 4; k++) { const a = k * 1.7 + rnd(), q = r * R(0.5, 0.8); g.limb([x, h * R(0.36, 0.55), z], [x + Math.cos(a) * q, h * R(0.66, 0.82), z + Math.sin(a) * q], 0.075, 0.025); } g.set({ col: [0.3, 0.29, 0.32], id: uid++ }).box(x - 0.6, 0, z - 0.6, x + 0.6, 0.12, z + 0.6); leaf.crown(x, h * 0.76, z, r, h * 0.2, c, rnd); city.crowns.push([x, h * 0.76, z, r, h * 0.2]); };
  for (let i = 0; i < city.sx.length; i++) for (const s of [-1, 1]) for (let z = -HALF + 20, k = 0; z < HALF - 20; z += 12, k++) { const x = city.sx[i] + s * (city.wx[i] / 2 - 2.1); if (i === 5 || !inBlockRow(z, city.sz, city.wz)) continue; if (k % 2) lamp(x, z, -s, 0); else if (rnd() < 0.6 && !insideAny(city, x, 3, z, 1)) tree(x, z); }
  for (let j = 0; j < city.sz.length; j++) for (const s of [-1, 1]) for (let x = -HALF + 20, k = 0; x < HALF - 20; x += 12, k++) { const z = city.sz[j] + s * (city.wz[j] / 2 - 2.1); if (!inBlockRow(x, city.sx, city.wx)) continue; if (k % 2) lamp(x, z, 0, -s); else if (rnd() < 0.6 && !insideAny(city, x, 3, z, 1)) tree(x, z); }
  for (const b of city.boxes) { // awnings and machines along the shop fronts
    if (b.y0 > 0.1 || !(b.kind === K.TOWER || b.kind === K.PODIUM) || b.bal) continue;
    for (let f = 0; f < 4; f++) {
      const ax = f < 2, a = ax ? b.x0 : b.z0, e = ax ? b.x1 : b.z1, pl = f === 0 ? b.z0 : f === 1 ? b.z1 : f === 2 ? b.x0 : b.x1, sg = f % 2 ? 1 : -1;
      for (let u = Math.ceil(a / 5.4) * 5.4; u + 5.4 < e; u += 5.4) {
        if (rnd() < (b.dis === D.NEON || b.dis === D.OLD ? 0.5 : 0.25)) { const c = pick(AWN), g = ax ? fine.at(u, pl) : fine.at(pl, u); g.set({ col: c, id: uid++ }); const P = (q, y, o) => (ax ? [q, y, pl + sg * o] : [pl + sg * o, y, q]); const A = P(u + 0.3, 3.5, 0), B = P(u + 5.1, 3.5, 0), C = P(u + 5.1, 2.9, 1.7), Dd = P(u + 0.3, 2.9, 1.7); const flip = (ax ? 1 : -1) * sg > 0; if (flip) g.quad(Dd, C, B, A, 0); else g.quad(A, B, C, Dd, 0); const E = P(u + 5.1, 2.55, 1.7), F = P(u + 0.3, 2.55, 1.7); g.set({ col: CREAM, id: uid++ }); if (flip) g.quad(F, E, C, Dd, 0); else g.quad(Dd, C, E, F, 0); }
        else if (rnd() < 0.1) { const o = 0.55, x = ax ? u + 1.2 : pl + sg * o, z = ax ? pl + sg * o : u + 1.2, c = pick([[0.42, 0.2, 0.18], [0.2, 0.3, 0.45], [0.78, 0.78, 0.76]]); fx(x - 0.55, 0, z - 0.55, x + 0.55, 2.1, z + 0.55, c); const q = ax ? [x - 0.42, 0.9, pl + sg * 1.1, x + 0.42, 1.85, pl + sg * 1.14] : [pl + sg * 1.1, 0.9, z - 0.42, pl + sg * 1.14, 1.85, z + 0.42]; fx(q[0], q[1], q[2], q[3], q[4], q[5], [0.85, 0.97, 1], { st: 30 }); }
      }
    }
  }

  // ---------- Hana's stall ----------
  const Sx = city.stall.x, Sz = city.stall.z;
  {
    fx(Sx - 3.2, 0, Sz - 1.2, Sx + 3.2, 1.15, Sz + 0.6, WOOD, { id: 1500 }); fx(Sx - 3.4, 1.15, Sz - 1.4, Sx + 3.4, 1.3, Sz + 0.95, [0.85, 0.62, 0.4], { id: 1501 });
    fx(Sx - 3.2, 1.3, Sz - 1.35, Sx + 3.2, 3, Sz - 1.2, [0.86, 0.58, 0.32], { st: 30, id: 1502 });
    for (const s of [-1, 1]) fx(Sx + s * 3.2 - 0.12, 0, Sz + 0.8, Sx + s * 3.2 + 0.12, 3, Sz + 1.04, DARK, { id: 1503 });
    { // a pitched canvas roof on a wooden frame, shelves of bowls, lanterns, a flue, crates and the gas behind
      const g = fine.at(Sx, Sz), RD = [0.36, 0.1, 0.12], WD = [0.2, 0.13, 0.11], e = 4.1, y0 = 3.05, y1 = 3.95;
      g.set({ col: RD, id: 1504 }).quad([Sx - e, y0, Sz + 2.2], [Sx + e, y0, Sz + 2.2], [Sx + e, y1, Sz - 0.2], [Sx - e, y1, Sz - 0.2], 0); g.quad([Sx + e, y0 + 0.1, Sz - 2], [Sx - e, y0 + 0.1, Sz - 2], [Sx - e, y1, Sz - 0.2], [Sx + e, y1, Sz - 0.2], 0);
      for (const s of [-1, 1]) { const A = [Sx + s * e, y0, Sz + 2.2], B = [Sx + s * e, y0 + 0.1, Sz - 2], C = [Sx + s * e, y1, Sz - 0.2]; g.set({ col: mul(RD, 0.8), id: 1505 }); if (s > 0) g.tri(A, B, C); else g.tri(B, A, C); }
      fx(Sx - e, y0 - 0.12, Sz - 2, Sx + e, y0, Sz + 2.2, WD, { id: 1506, bottom: true }); for (const s of [-1, 1]) fx(Sx + s * 3.3 - 0.06, 0, Sz - 1.45, Sx + s * 3.3 + 0.06, 3, Sz - 1.3, WD, { id: 1503 });
      for (const y of [1.95, 2.45]) { fx(Sx - 3.1, y, Sz - 1.2, Sx + 3.1, y + 0.05, Sz - 0.95, WD, { id: 1507, bottom: true }); for (let k = 0; k < 17; k++) if ((k * 7 + (y > 2 ? 3 : 0)) % 5) { const h = 0.12 + ((k * 3) % 4) * 0.05; g.set({ col: [[0.62, 0.6, 0.56], [0.3, 0.36, 0.44], [0.5, 0.26, 0.2]][(k * 5) % 3], id: 1540 + k }).prism(Sx - 2.9 + k * 0.36, Sz - 1.07, y + 0.05, y + 0.05 + h, 0.08, 0.13, 7); } }
      for (const s of [-1, 1]) { const lx = Sx + s * 3.75, lz = Sz + 1.95; g.set({ col: [0.86, 0.2, 0.13], st: 30, id: 1560 + s }).prism(lx, lz, 1.9, 2.05, 0.16, 0.26, 10).prism(lx, lz, 2.05, 2.62, 0.26, 0.26, 10).prism(lx, lz, 2.62, 2.78, 0.26, 0.15, 10); g.set({ col: DARK, id: 1564 }).prism(lx, lz, 2.78, 3, 0.13, 0.1, 8); g.prism(lx, lz, 1.82, 1.9, 0.12, 0.14, 8); }
      g.set({ col: [0.4, 0.4, 0.43], id: 1570 }).prism(Sx + 2.7, Sz - 1.75, 0, 4.7, 0.13, 0.13, 7).prism(Sx + 2.7, Sz - 1.75, 4.7, 4.95, 0.24, 0.05, 7).prism(Sx - 3.75, Sz - 1.2, 0, 1.25, 0.2, 0.2, 9); for (const [x, z, y, q] of [[-4.2, -0.3, 0, 0], [-4.15, -0.35, 0.42, 1], [4.1, -0.6, 0, 1]]) fx(Sx + x - 0.32, y, Sz + z - 0.42, Sx + x + 0.32, y + 0.4, Sz + z + 0.42, q ? [0.5, 0.36, 0.2] : [0.2, 0.32, 0.44], { id: 1580 + q });
      for (let k = 0; k < 5; k++) g.set({ col: [0.6, 0.57, 0.52], id: 1590 }).prism(Sx + (k - 2) * 1.25, Sz + 0.66, 1.3, 1.44, 0.1, 0.18, 9);
    }
    for (let k = -2; k <= 2; k++) { fine.at(Sx, Sz).set({ col: [0.5, 0.22, 0.2], id: 1510 + k }).prism(Sx + k * 1.25, Sz + 1.7, 0.62, 0.78, 0.36, 0.36, 8); fx(Sx + k * 1.25 - 0.06, 0, Sz + 1.64, Sx + k * 1.25 + 0.06, 0.62, Sz + 1.76, DARK, { id: 1520 }); }
    for (const x of [-1.6, 0.2]) fine.at(Sx, Sz).set({ col: [0.48, 0.48, 0.52], id: 1530 + Math.round(x) }).prism(Sx + x, Sz - 0.6, 1.3, 1.85, 0.42, 0.42, 10);
    for (const s of [-1, 1]) glow(Sx + s * 3.75, 2.35, Sz + 2, [1, 0.3, 0.16], 1.6);
    glow(Sx, 2.6, Sz + 0.2, [1, 0.62, 0.3], 3);
  }

  await breathe();
  // ---------- skyline beyond the streets you can reach ----------
  const far = facadeBuilder(32768);
  for (let k = 0; k < 300; k++) {
    const a = rnd() * Math.PI * 2, r = 440 + rnd() * 640, x = Math.cos(a) * r, z = Math.sin(a) * r;
    if (Math.abs(x) < HALF + 45 && Math.abs(z) < HALF + 45) continue;
    const w = 20 + rnd() * 40, d = 20 + rnd() * 40, h = 24 + rnd() * rnd() * 210, c = tone(mul(pick([[0.5, 0.42, 0.5], [0.42, 0.46, 0.56], [0.55, 0.46, 0.46]]), R(0.8, 1.15)));
    const seed = rnd() * 9, st = pick([0, 1, 2, 4]), crown = rnd() < 0.4; if (lean && k % 2) continue; // Low: every other one
    far.set({ col: c, st, lit: 0.6, seed, id: 2000 + k }).box(x - w / 2, 0, z - d / 2, x + w / 2, h, z + d / 2);
    if (crown) far.set({ col: c, id: 2400 + k }).box(x - w / 4, h, z - d / 4, x + w / 4, h + 12, z + d / 4);
  }
  await breathe();
  dressWalls(city, fine, rnd, (...a) => fx(...a));
  group.add(poles(city, fine, rnd, fx, keep, lines), washes(city, keep));
  await breathe();
  const green = leaf.build(); group.add(green.group);
  for (let k = 0; k < 620; k++) { // the low town that never ends
    const a = rnd() * Math.PI * 2, r = 380 + rnd() * rnd() * 760, x = Math.cos(a) * r, z = Math.sin(a) * r; if (Math.abs(x) < HALF + 30 && Math.abs(z) < HALF + 30) continue;
    const w = 14 + rnd() * 34, d = 14 + rnd() * 34, h = 9 + rnd() * 26; far.set({ col: tone([0.45 + rnd() * 0.12, 0.42, 0.42]), st: pick([0, 1, 5, 6]), lit: 0.7, seed: rnd() * 9, id: 3000 + k }).box(x - w / 2, 0, z - d / 2, x + w / 2, h, z + d / 2);
  }
  await breathe();
  const paint = keep(paintTextures(lean, opts.phone)), bMat = keep(buildingMaterial(paint, opts.plain ?? lean)), solid = [];
  for (const c of [...chunks, far]) { const m = new THREE.Mesh(keep(c.geometry()), bMat); m.matrixAutoUpdate = false; if (c === far) { m.frustumCulled = false; m.renderOrder = 0.8; } else { m.geometry.computeBoundingBox(); solid.push(m); } group.add(m); }

  // first only how far away everything solid is: after that no wall is painted that another one hides
  const depth = keep(new THREE.ShaderMaterial({ colorWrite: false, vertexShader: 'invariant gl_Position; void main() { gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0); }', fragmentShader: 'void main() { gl_FragColor = vec4(1.0); }' }));
  for (const c of solid) { const m = new THREE.Mesh(c.geometry, depth); m.matrixAutoUpdate = false; m.renderOrder = -1; group.add(m); }
  for (const m of fine.meshes(bMat, keep)) group.add(m);

  // ---------- ground ----------
  const gGeo = keep(new THREE.PlaneGeometry(2600, 2600, 1, 1)); gGeo.rotateX(-Math.PI / 2);
  const ground = new THREE.Mesh(gGeo, keep(groundMaterial(city))); ground.matrixAutoUpdate = false; ground.renderOrder = 0.9; group.add(ground);

  await breathe();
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

  await breathe();
  // ---------- cars, people ----------
  const cars = makeCars(city, rnd, keep, opts.trafficScale ?? 1, lean), folk = makePeople(city, rnd, keep, lean ? 260 : 460); group.add(cars.group, folk.group);
  const trafficGlow = makeTraffic(city, rnd, keep, lean ? 0.35 : 0.6); group.add(trafficGlow);
  group.add(makeGlows(glows, keep));

  // ---------- trains (from the sim's own boxes, so what you see is what you land on) ----------
  const train = makeTrain(city, keep); group.add(train.mesh);
  const whale = makeWhale(keep); group.add(whale);
  const wp = { x: 0, y: 0, z: 0, yaw: 0 };

  return {
    group, solid, ready: paint.finish,
    update(t, cam) {
      for (const m of solid) m.renderOrder = 0.1 + Math.min(0.6, m.geometry.boundingBox.distanceToPoint(cam.position) / 2000); // near blocks first: a wall behind a wall is never painted
      fine.update(); green.update(t, cam); cars.update(t, cam); folk.update(t, cam); train.update(); whaleAt(t, wp); whale.position.set(wp.x, wp.y, wp.z); whale.rotation.set(Math.sin(t * 0.2) * 0.05, wp.yaw, Math.sin(t * 0.33) * 0.04); trafficGlow.visible = shared.uNeon.value > 0.5; },
    dispose() { for (const d of disposables) d.dispose?.(); scene.remove(group); },
  };
}

// far away a car is just its lights
function makeTraffic(city, rnd, keep, scale) {
  const S = [], Dd = [], X = [];
  for (const [sx, sz, dx, dz, len, w] of streams(city)) for (const lo of w >= 28 ? [2.4, 6.6] : [2.2, 5.4]) for (const sg of [1, -1]) { const n = Math.floor((len / 26) * scale), sp = 7 + rnd() * 5; for (let k = 0; k < n; k++) { const ox = -dz * lo * -sg, oz = dx * lo * -sg; S.push(sg > 0 ? sx + ox : sx + ox + dx * len, 0.9, sg > 0 ? sz + oz : sz + oz + dz * len); Dd.push(dx * sg, dz * sg); X.push(len, sp, rnd() * len, sg > 0 ? 1 : 0); } }
  const base = keep(new THREE.PlaneGeometry(1, 1)), g = keep(new THREE.InstancedBufferGeometry());
  g.index = base.index; g.setAttribute('position', base.getAttribute('position')); g.setAttribute('uv', base.getAttribute('uv')); g.setAttribute('aStart', new THREE.InstancedBufferAttribute(new Float32Array(S), 3)); g.setAttribute('aDir', new THREE.InstancedBufferAttribute(new Float32Array(Dd), 2)); g.setAttribute('aMove', new THREE.InstancedBufferAttribute(new Float32Array(X), 4)); g.instanceCount = X.length / 4;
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
  const T = city.train, p = propBuilder(), L = T.car, h = T.y1 - T.y0, w = T.w, e = L / 2 - 0.28;
  const BODY = '#8d9097', DARKT = '#1c1d26', BAND = '#2f5f63', LIT = '#e8b574', prof = (z, k) => [z, w * k, w * k * 0.94, 0.95, h - 0.02];
  const rnd8 = new THREE.CircleGeometry(1, 8);
  const shell = loft([prof(-e, 0.95), prof(-e + 0.35, 1), prof(e - 0.35, 1), prof(e, 0.95)], 0.62); p.add(shell, BODY, { id: 210 }); shell.dispose();
  p.add('box', '#5d6068', { s: [w * 1.5, 0.12, L - 1.6], p: [0, h, 0], id: 211 }).add('box', DARKT, { s: [w * 1.75, 0.62, L - 3], p: [0, 0.62, 0], id: 212 });
  for (const z of [-6.6, 6.6]) { p.add('box', '#25262e', { s: [w * 1.5, 0.5, 2.9], p: [0, 0.42, z], id: 213 }); }
  for (const s of [-1, 1]) {
    const x = s * (w - 0.012); p.add('box', BAND, { s: [0.05, 0.3, L - 1.2], p: [x, 1.5, 0], id: 215 });
    for (let k = 0; k < 4; k++) { const z = -7.2 + k * 4.8; for (const q of [-1, 1]) { p.add('box', '#a3a6ac', { s: [0.05, 2.5, 0.7], p: [x, 2.16, z + q * 0.37], id: 216 + (q > 0 ? 1 : 0) }); p.add('box', LIT, { s: [0.07, 0.95, 0.44], p: [x, 2.72, z + q * 0.37], em: 0.95, id: 218 }); } p.add('box', DARKT, { s: [0.075, 2.5, 0.05], p: [x, 2.16, z], id: 219 }); }
    for (let k = 0; k < 3; k++) { const z = -4.8 + k * 4.8; p.add('box', DARKT, { s: [0.045, 1.25, 2.9], p: [x, 2.62, z], id: 219 }); for (const q of [-0.72, 0.72]) p.add('box', LIT, { s: [0.06, 1.05, 1.3], p: [x, 2.62, z + q], em: 0.95, id: 218 }); // and the ones who are going home
      for (let j = 0; j < 4; j++) if ((k * 5 + j * 3 + (s > 0 ? 1 : 0)) % 4 !== 1) { const pz = z - 1.05 + j * 0.7; const q = ((k * 7 + j * 5) % 4) * 0.05; p.add(rnd8, '#3c2c30', { s: [0.23, 0.36, 1], r: [0, s * Math.PI / 2, 0], p: [x + s * 0.045, 2.14 + q, pz], id: 220 }).add(rnd8, '#30242a', { s: [0.095, 0.13, 1], r: [0, s * Math.PI / 2, 0], p: [x + s * 0.045, 2.58 + q, pz + 0.02], id: 220 }); } }
    for (const q of [-1, 1]) p.add('box', LIT, { s: [0.06, 0.8, 0.6], p: [x, 2.7, q * 9.05], em: 0.6, id: 218 });
    // the face: glass across the whole front, a door in the middle, two lamps low
    const z = s * (e + 0.01); p.add('box', DARKT, { s: [w * 1.72, 1.5, 0.08], p: [0, 2.62, z], id: 221 }).add('box', BAND, { s: [w * 1.8, 0.3, 0.06], p: [0, 1.5, z], id: 215 }).add('box', '#777a82', { s: [0.9, 2.5, 0.1], p: [0, 2.1, z], id: 222 }).add('box', '#5a4c46', { s: [0.6, 0.9, 0.12], p: [0, 2.75, z], em: 0.6, id: 221 });
    p.add('box', '#ffb466', { s: [1.5, 0.3, 0.1], p: [0, 3.62, z], em: 1, id: 223 }); for (const q of [-1, 1]) p.add('box', '#fff0cf', { s: [0.42, 0.2, 0.1], p: [q * 1.45, 1.22, z], em: 1, id: 224 });
  }
  for (const z of [-5, 5]) p.add('box', '#6d7078', { s: [1.7, 0.36, 3.4], p: [0, h + 0.16, z], id: 217 });
  for (const s of [-1, 1]) p.add('box', '#3a3b44', { s: [0.05, 0.05, 1.5], p: [0, h + 0.62, s * 0.6], r: [s * 0.75, 0, 0], id: 225 }); p.add('box', '#3a3b44', { s: [1.7, 0.05, 0.12], p: [0, h + 1.12, 0], id: 225 });
  rnd8.dispose();
  const n = city.dyn.length * T.cars, mesh = new THREE.InstancedMesh(keep(p.geometry()), keep(propMaterial()), n), m4 = new THREE.Matrix4();
  mesh.frustumCulled = false;
  return { mesh, update() { let k = 0; for (const b of city.dyn) for (let c = 0; c < T.cars; c++) { m4.makeTranslation((b.x0 + b.x1) / 2, b.y0, b.z0 + (c + 0.5) * L); mesh.setMatrixAt(k++, m4); } mesh.instanceMatrix.needsUpdate = true; } };
}
// the sky whale: an airship somebody shaped like one. Long, pale below, ribs showing through the cloth, small lamps along the keel
function makeWhale(keep) {
  const p = propBuilder(), RAD = [[-19, 0.35], [-16, 0.9], [-12, 1.9], [-7, 3.3], [-1, 4.6], [5, 5.3], [10, 5.2], [14, 4.3], [16.6, 2.9], [18, 1.2], [18.3, 0.02]];
  const shape = (s0, s1, k, from, to) => { const nU = 48, nV = Math.max(4, Math.round((to - from) * 5)), P = [], IX = []; const rad = (z) => { let i = 0; while (i < RAD.length - 2 && z > RAD[i + 1][0]) i++; const A = RAD[i], B = RAD[i + 1], w = (z - A[0]) / (B[0] - A[0]); return A[1] + (B[1] - A[1]) * w * (z > 14 ? Math.sqrt(Math.max(0, 2 - w)) : 1); };
    for (let i = 0; i <= nU; i++) { const z = s0 + (s1 - s0) * i / nU, r = rad(z) * k, y0 = -0.012 * (z - 4) * (z - 4) * (z < 4 ? 0.7 : 0.2); for (let j = 0; j <= nV; j++) { const a = from + (to - from) * j / nV; P.push(Math.sin(a) * r, y0 * -0.8 + Math.cos(a) * r * (Math.cos(a) < 0 ? 0.92 : 0.82), z); } }
    for (let i = 0; i < nU; i++) for (let j = 0; j < nV; j++) { const a = i * (nV + 1) + j, b = a + nV + 1; IX.push(a, b, a + 1, a + 1, b, b + 1); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(IX); g.computeVertexNormals(); return g; };
  const part = (g, c, o) => { p.add(g, c, o); g.dispose(); };
  part(shape(-19, 18.3, 1, -1.85, 1.85), '#3f5266', { id: 190 }); part(shape(-19, 18.3, 0.995, 1.8, Math.PI * 2 - 1.8), '#8d8a88', { id: 191 });
  for (let k = 0; k < 7; k++) part(shape(-2, 17.4, 1.012, 2.2 + k * 0.29, 2.24 + k * 0.29), '#5f6068', { id: 192 });
  for (const s of [-1, 1]) {
    const fl = loft([[0, 1.5, 1.3, 0, 0.5], [3.4, 1.35, 1.2, 0, 0.36], [6.6, 0.8, 0.7, 0, 0.2], [8.6, 0.16, 0.12, 0, 0.08]], 0.1); p.add(fl, '#3b4c60', { p: [s * 4.3, -2.4, 7], r: [0.5, s * 2.0, 0], id: 193 }); fl.dispose();
    const tl = loft([[0, 1.0, 0.9, 0, 0.36], [3, 1.3, 1.1, 0, 0.28], [6.4, 0.6, 0.5, 0, 0.14], [7.6, 0.1, 0.08, 0, 0.06]], 0.1); p.add(tl, '#3b4c60', { p: [0, 2.6, -18], r: [-0.12, s * 2.05, 0], id: 194 }); tl.dispose();
    p.add('ball', '#15151d', { s: [0.16, 0.26, 0.34], p: [s * 4.72, -0.7, 12.3], id: 195 });
  }
  p.add('box', '#2a2c36', { s: [1.7, 1.3, 5.4], p: [0, -5.9, 5], id: 196 }).add('box', '#ffcf8c', { s: [1.76, 0.42, 4.8], p: [0, -5.75, 5], em: 1, id: 197 });
  for (let k = 0; k < 6; k++) p.add('lowball', k === 5 ? '#ff4438' : '#ffd9a0', { s: [0.13, 0.13, 0.13], p: [0, k === 5 ? 3.6 : -4.95 + Math.abs(k - 3) * 0.35, k === 5 ? -18 : -5 + k * 5], em: 1, id: 198 });
  const m = new THREE.Mesh(keep(p.geometry()), keep(propMaterial())); m.rotation.order = 'YXZ'; m.frustumCulled = false; return m;
}
