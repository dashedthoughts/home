// ITO city renderer. Everything static is merged into chunks (so the camera only pays for what it sees);
// cars, people, trains and the whale are instanced and moved in the vertex shader or from the sim clock.
// The sim knows only boxes. What is hung on them here (ledges, fire stairs, wires, roof clutter, trees) is paint: nothing collides with it.
import * as THREE from 'three';
import { K, ST, D, makeRng, HALF, insideAny } from '../sim/city.js';
import { whaleAt } from '../sim/index.js';
import { propMaterial, additive, shared } from './materials.js';
import { placeBuilding, placeGround, placeSky, placeCar, placeLines, placeDecal, placeHalo, placeSign, placeScreen, followLight } from './place.js';
import { signAtlas, screenAtlas, placeTexture, SIGN_LIGHT } from './textures.js';
import { facadeBuilder, propBuilder, meshBuilder, rgb, mul } from './build.js';

const DARK = [0.13, 0.12, 0.17], STEEL = [0.4, 0.42, 0.48], CREAM = [0.82, 0.79, 0.72], GREEN = [0.2, 0.4, 0.24], PINK = [1, 0.7, 0.78], WOOD = [0.42, 0.3, 0.22], CONC = [0.5, 0.5, 0.54], IRON = [0.2, 0.16, 0.16];
const CLOTH = ['#e8e2d0', '#c9788a', '#6f9fb8', '#d9b86a', '#8fb58a', '#a591c4', '#cf8a66'].map(rgb);
const AWN = ['#a83a3e', '#2f6f68', '#b9853c', '#34508f', '#8f4470', '#5a7a3f', '#c9c2ae'].map(rgb);
const FLOOR = [3.8, 4, 4.2, 4.5, 4.4, 3.6, 4.1, 4, 9, 4, 4]; // height of a storey for each kind of wall, as the wall shader draws it
const LAMP = [0.72, 1, 0.88]; // street lamps are cold, so that every warm light is a room or a sign

export function createCityView(city, scene, opts = {}) {
  const disposables = [];
  const keep = (o) => { disposables.push(o); return o; };
  const rnd = makeRng(city.seed * 3 + 1), R = (a, b) => a + (b - a) * rnd(), pick = (a) => a[Math.floor(rnd() * a.length)];
  const group = new THREE.Group();
  scene.add(group);
  const lean = !!opts.lean;

  // the sky belongs to the place: the dome the engine made gets this paint
  const dome = scene.children.find((o) => o.isMesh && o.renderOrder === -1);
  if (dome) { dome.material.dispose(); dome.material = placeSky(); }
  followLight();

  // ---------- chunks ----------
  const NC = 3, chunks = Array.from({ length: NC * NC }, () => facadeBuilder());
  const at = (x, z) => { const i = Math.max(0, Math.min(NC - 1, Math.floor(((x + HALF) / (2 * HALF)) * NC))), j = Math.max(0, Math.min(NC - 1, Math.floor(((z + HALF) / (2 * HALF)) * NC))); return chunks[i * NC + j]; };
  let CEN = null; // the building whose layer of haze the next pieces sit in
  const S = (g, o) => g.set({ cen: CEN, ...o });
  const bx = (x0, y0, z0, x1, y1, z1, col, o = {}) => S(at((x0 + x1) / 2, (z0 + z1) / 2), { col, ...o }).box(Math.min(x0, x1), y0, Math.min(z0, z1), Math.max(x0, x1), y1, Math.max(z0, z1), o.bottom, o.flat);
  const glows = { pts: [], cols: [], sizes: [], blink: [] };
  const glow = (x, y, z, c, s, bl = 0) => { glows.pts.push(x, y, z); glows.cols.push(...c); glows.sizes.push(s); glows.blink.push(bl); };
  // wires, rails, lattice: ribbons the shader keeps at least a pixel wide
  const LN = { P: [], O: [], S: [], IX: [], v: 0 };
  const line = (a, b, w = 0.05) => { LN.P.push(...a, ...a, ...b, ...b); LN.O.push(...b, ...b, ...a, ...a); LN.S.push(1, w, -1, w, 1, w, -1, w); const v = LN.v; LN.IX.push(v, v + 1, v + 2, v, v + 2, v + 3); LN.v += 4; };
  const wire = (a, b, sag, w = 0.05, n = 6) => { let p = a; for (let k = 1; k <= n; k++) { const t = k / n, q = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - 4 * sag * t * (1 - t), a[2] + (b[2] - a[2]) * t]; line(p, q, w); p = q; } };
  // light laid on walls and ground: quads with a soft falloff
  const DC = { P: [], UV: [], C: [], IX: [], v: 0 };
  const decal = (a, b, c, d, col) => { DC.P.push(...a, ...b, ...c, ...d); DC.UV.push(0, 0, 1, 0, 1, 1, 0, 1); for (let k = 0; k < 4; k++) DC.C.push(...col); const v = DC.v; DC.IX.push(v, v + 1, v + 2, v, v + 2, v + 3); DC.v += 4; };

  const cenOf = {}; // one centre per building, so all its boxes fade together
  for (const b of city.boxes) if (b.bid >= 0 && !cenOf[b.bid] && b.x1 - b.x0 < 120 && b.z1 - b.z0 < 120) cenOf[b.bid] = [(b.x0 + b.x1) / 2, (b.z0 + b.z1) / 2];
  const cenFor = (b) => (b.x1 - b.x0 > 120 || b.z1 - b.z0 > 120 ? null : cenOf[b.bid] || [(b.x0 + b.x1) / 2, (b.z0 + b.z1) / 2]);

  // ---------- the boxes the simulation knows about ----------
  for (const b of city.boxes) {
    if (b.kind === K.TRAIN || b.kind === K.STALL) continue;
    CEN = cenFor(b);
    const o = { st: b.st, lit: b.lit, seed: ((b.bid + 7) * 0.137) % 17, cen: CEN }, c = at((b.x0 + b.x1) / 2, (b.z0 + b.z1) / 2);
    const cx = (b.x0 + b.x1) / 2, cz = (b.z0 + b.z1) / 2, r = (b.x1 - b.x0) / 2;
    if (b.kind === K.BOARD) {
      bx(b.x0, b.y0, b.z0, b.x1, b.y1, b.z1, b.bid === -4 ? [0.3, 0.1, 0.2] : DARK, { bottom: true });
      if (b.bid >= 0) { // the frame a hoarding stands on: posts, and struts back to the roof
        const ax = b.x1 - b.x0 > b.z1 - b.z0, n = 4, bc = cenOf[b.bid] || [cx, cz];
        for (let k = 0; k < n; k++) { const u = 0.06 + (0.88 * k) / (n - 1), x = ax ? b.x0 + (b.x1 - b.x0) * u : cx, z = ax ? cz : b.z0 + (b.z1 - b.z0) * u; bx(x - 0.14, b.y0 - 2, z - 0.14, x + 0.14, b.y0, z + 0.14, IRON); const back = ax ? [x, b.y0 - 2, z + (cz > bc[1] ? -3 : 3)] : [x + (cx > bc[0] ? -3 : 3), b.y0 - 2, z]; line([x, b.y1 - 1, z], back, 0.12); line([x, b.y0 + (b.y1 - b.y0) * 0.4, z], back, 0.1); }
      }
    } else if (b.shape === 'tank') {
      const h = b.y1 - b.y0, y = b.y0 + h * 0.3;
      S(c, { col: IRON }); for (const [i, j] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) c.box(cx + i * r * 0.6 - 0.14, b.y0, cz + j * r * 0.6 - 0.14, cx + i * r * 0.6 + 0.14, y, cz + j * r * 0.6 + 0.14);
      for (const [i, j, i2, j2] of [[-1, -1, 1, -1], [1, -1, 1, 1], [1, 1, -1, 1], [-1, 1, -1, -1]]) { line([cx + i * r * 0.6, b.y0, cz + j * r * 0.6], [cx + i2 * r * 0.6, y, cz + j2 * r * 0.6], 0.07); line([cx + i * r * 0.6, y, cz + j * r * 0.6], [cx + i2 * r * 0.6, b.y0, cz + j2 * r * 0.6], 0.07); }
      S(c, { col: mul(b.col, 0.8) }).prism(cx, cz, y, b.y0 + h * 0.8, r, r * 0.96, 10); S(c, { col: mul(b.col, 0.5) }).prism(cx, cz, b.y0 + h * 0.8, b.y1 + 0.4, r * 1.08, 0, 10);
      for (const q of [0.12, 0.3, 0.44]) S(c, { col: mul(b.col, 0.42) }).prism(cx, cz, y + h * q, y + h * q + 0.12, r * 1.03, r * 1.03, 10, false);
    } else if (b.shape === 'round' && b.kind === K.CHIMNEY) {
      S(c, { col: b.col }).prism(cx, cz, b.y0, b.y1, r * 1.12, r * 0.86, 10);
      S(c, { col: [0.62, 0.2, 0.18] }); for (const u of [0.72, 0.9]) c.prism(cx, cz, b.y0 + (b.y1 - b.y0) * u, b.y0 + (b.y1 - b.y0) * u + 1.6, r * 1.0, r * 0.98, 10);
      line([cx + r * 1.14, b.y0, cz], [cx + r * 0.9, b.y1, cz], 0.07); // the ladder
    } else if (b.shape === 'round') {
      S(c, { col: b.col }).prism(cx, cz, b.y0, b.y1, r * 1.06, r * 1.06, 14);
      S(c, { col: mul(b.col, 1.2) }).prism(cx, cz, b.y0 + 4, b.y0 + 5.6, r * 1.09, r * 1.09, 14); S(c, { col: mul(b.col, 0.75) }).prism(cx, cz, b.y0, b.y0 + 0.8, r * 1.14, r * 1.14, 14);
    } else if (b.shape === 'deck') {
      const y = b.y0, h = b.y1 - b.y0, rr = r * 1.13;
      S(c, { col: b.col }).prism(cx, cz, y, y + 2, rr * 0.8, rr, 16, false); S(c, { ...o, col: [0.35, 0.3, 0.45] }).prism(cx, cz, y + 2, y + h - 2.4, rr * 0.97, rr * 0.97, 16, false);
      S(c, { col: b.col }).prism(cx, cz, y + h - 2.4, y + h, rr, rr * 0.98, 16); S(c, { col: [1, 0.85, 0.5], st: 30 }).prism(cx, cz, y + 1.6, y + 2.2, rr * 1.02, rr * 1.02, 16, false);
    } else if (b.bal) { // flats: walls set back, a slab and a front on every floor, washing out to dry
      const e = b.bal; bx(b.x0 + e, b.y0, b.z0 + e, b.x1 - e, b.y1, b.z1 - e, b.col, o);
      let f = 0; for (let y = b.y0 + 4.7; y < b.y1 - 2; y += 3.6, f++) {
        bx(b.x0, y, b.z0, b.x1, y + 0.16, b.z1, mul(b.col, 0.9), { flat: true, bottom: true });
        const front = f % 2 ? mul(b.col, 1.1) : CREAM;
        bx(b.x0, y + 0.16, b.z0, b.x1, y + 0.95, b.z0 + 0.1, front); bx(b.x0, y + 0.16, b.z1 - 0.1, b.x1, y + 0.95, b.z1, front); bx(b.x0, y + 0.16, b.z0, b.x0 + 0.1, y + 0.95, b.z1, front); bx(b.x1 - 0.1, y + 0.16, b.z0, b.x1, y + 0.95, b.z1, front);
        if (!lean) for (const [p, q] of [[[b.x0, y + 1.15, b.z0], [b.x1, y + 1.15, b.z0]], [[b.x0, y + 1.15, b.z1], [b.x1, y + 1.15, b.z1]], [[b.x0, y + 1.15, b.z0], [b.x0, y + 1.15, b.z1]], [[b.x1, y + 1.15, b.z0], [b.x1, y + 1.15, b.z1]]]) line(p, q, 0.05);
        for (let k = 0; k < 3; k++) if (rnd() < 0.6) { const s = rnd() < 0.5, x = R(b.x0 + 2, b.x1 - 4), w = R(0.8, 1.7), z = s ? b.z0 + 0.35 : b.z1 - 0.35; bx(x, y + 0.95, z - 0.05, x + w, y + 2.2, z + 0.05, pick(CLOTH), { bottom: true }); }
      }
      // the walls between flats, out to the edge of the slabs
      for (let x = b.x0 + 4.4; x < b.x1 - 2; x += 8.8) { bx(x - 0.1, b.y0 + 4.7, b.z0, x + 0.1, b.y1 - 0.8, b.z0 + e, mul(b.col, 0.85)); bx(x - 0.1, b.y0 + 4.7, b.z1 - e, x + 0.1, b.y1 - 0.8, b.z1, mul(b.col, 0.85)); }
      bx(b.x0, b.y1 - 0.8, b.z0, b.x1, b.y1, b.z1, mul(b.col, 0.8), { bottom: true, flat: true });
    } else bx(b.x0, b.y0, b.z0, b.x1, b.y1, b.z1, b.col, { ...o, bottom: b.y0 > 1, flat: b.st === ST.LATTICE });
    // a belt course over the shops and a cornice under the roof: real ledges, with a lit underside
    if ((b.kind === K.TOWER || b.kind === K.PODIUM) && !b.bal && !b.shape && b.st !== ST.LATTICE) {
      const lc = mul(b.col, 0.78), e = 0.32;
      if (b.y0 < 0.1) { bx(b.x0 - e, 4.42, b.z0 - e, b.x1 + e, 4.72, b.z0, lc, { bottom: true }); bx(b.x0 - e, 4.42, b.z1, b.x1 + e, 4.72, b.z1 + e, lc, { bottom: true }); bx(b.x0 - e, 4.42, b.z0, b.x0, 4.72, b.z1, lc, { bottom: true }); bx(b.x1, 4.42, b.z0, b.x1 + e, 4.72, b.z1, lc, { bottom: true }); }
      if (b.st !== ST.GLASS && b.y1 - b.y0 > 8) { const y = b.y1 - 0.5, c2 = mul(b.col, 0.92); bx(b.x0 - e, y, b.z0 - e, b.x1 + e, y + 0.5, b.z0, c2, { bottom: true }); bx(b.x0 - e, y, b.z1, b.x1 + e, y + 0.5, b.z1 + e, c2, { bottom: true }); bx(b.x0 - e, y, b.z0, b.x0, y + 0.5, b.z1, c2, { bottom: true }); bx(b.x1, y, b.z0, b.x1 + e, y + 0.5, b.z1, c2, { bottom: true }); }
    }
  }

  // ---------- fire stairs: iron zigzags down the sides of the older blocks ----------
  for (const b of city.boxes) {
    if (b.kind !== K.TOWER || b.y0 > 0.1 || b.bal || b.shape || b.y1 < 15 || b.y1 > 52 || b.dis === D.TOWERS || b.st === ST.GLASS || b.st === ST.SHED || rnd() > (lean ? 0.3 : 0.6)) continue;
    CEN = cenFor(b);
    const f = Math.floor(rnd() * 4), ax = f < 2, len = ax ? b.x1 - b.x0 : b.z1 - b.z0; if (len < 9) continue;
    const u0 = (ax ? b.x0 : b.z0) + R(1.5, len - 5.5), pl = f === 0 ? b.z0 : f === 1 ? b.z1 : f === 2 ? b.x0 : b.x1, sg = f % 2 ? 1 : -1, fh = FLOOR[b.st] || 4, W = 3.8, Dp = 1.15;
    const P = (u, y, o) => (ax ? [u, y, pl + sg * o] : [pl + sg * o, y, u]);
    const mid = P(u0 + W / 2, b.y1 * 0.5, 2.2); if (insideAny(city, mid[0], mid[1], mid[2], 0.8)) continue;
    const g = ax ? at(u0, pl) : at(pl, u0), n = Math.floor((b.y1 - 4.7 - 1.5) / fh);
    for (let k = 0; k <= n; k++) {
      const y = 4.7 + k * fh, A = P(u0, y, 0), B = P(u0 + W, y + 0.1, Dp);
      bx(Math.min(A[0], B[0]), y, Math.min(A[2], B[2]), Math.max(A[0], B[0]), y + 0.1, Math.max(A[2], B[2]), IRON, { bottom: true });
      line(P(u0, y + 1.05, Dp), P(u0 + W, y + 1.05, Dp), 0.05); line(P(u0, y + 0.55, Dp), P(u0 + W, y + 0.55, Dp), 0.035);
      if (k < n) { // a flight to the next landing, turning at each floor
        const d = k % 2 ? -1 : 1, a = u0 + W / 2 - d * (W / 2 - 0.5), e = u0 + W / 2 + d * (W / 2 - 0.5);
        const q0 = P(a, y + 0.1, 0.12), q1 = P(e, y + fh, 0.12), q2 = P(e, y + fh, Dp * 0.62), q3 = P(a, y + 0.1, Dp * 0.62);
        S(g, { col: mul(IRON, 1.15) }); g.quad(q0, q1, q2, q3, 0); g.quad(q3, q2, q1, q0, 0);
        line(P(a, y + 1.1, Dp * 0.62), P(e, y + fh + 1, Dp * 0.62), 0.05);
      }
    }
    for (const u of [u0, u0 + W]) line(P(u, 4.7, Dp), P(u, 4.7 + n * fh + 1.05, Dp), 0.06);
    line(P(u0 + 0.5, 4.7, Dp * 0.5), P(u0 + 0.5, 2.6, Dp * 0.5), 0.05); line(P(u0 + 0.95, 4.7, Dp * 0.5), P(u0 + 0.95, 2.6, Dp * 0.5), 0.05); // the drop ladder
  }
  CEN = null;

  // ---------- roofs: a lip all round, then whatever people up here have made of the place ----------
  const clear = (x, y, z, m = 1.2) => !insideAny(city, x, y + 1, z, m);
  for (const r of city.roofs) {
    const b = city.boxes[r.box], w = r.x1 - r.x0, d = r.z1 - r.z0, y = r.y, col = mul(b.col, 1.12), p = 0.35, h = 0.5;
    if (b.shape === 'round') continue;
    CEN = cenFor(b);
    bx(r.x0, y, r.z0, r.x1, y + h, r.z0 + p, col, { flat: true }); bx(r.x0, y, r.z1 - p, r.x1, y + h, r.z1, col, { flat: true });
    bx(r.x0, y, r.z0, r.x0 + p, y + h, r.z1, col, { flat: true }); bx(r.x1 - p, y, r.z0, r.x1, y + h, r.z1, col, { flat: true });
    if (w < 9 || d < 9) continue;
    const spot = (m) => { for (let q = 0; q < 6; q++) { const x = R(r.x0 + m + 0.6, r.x1 - m - 0.6), z = R(r.z0 + m + 0.6, r.z1 - m - 0.6); if (clear(x, y, z, m)) return [x, z]; } return null; };
    const garden = r.terrace || ((r.dis === D.OLD || r.dis === D.GARDEN) && rnd() < 0.7) || rnd() < 0.12;
    if (garden) for (let k = 0; k < 4 + Math.floor((w * d) / 130); k++) { // planters and shrubs along the edges
      const s = spot(1.4); if (!s) continue; const [x, z] = s, g = at(x, z);
      if (rnd() < 0.5) { bx(x - 1.3, y, z - 0.7, x + 1.3, y + 0.6, z + 0.7, WOOD); S(g, { col: rnd() < 0.3 ? PINK : GREEN, st: 20 }).leaf(x - 0.6, y + 1, z, 0.8, 0.7, 0.7, 0.3); S(g, { col: mul(GREEN, 1.25), st: 20 }).leaf(x + 0.6, y + 1.1, z, 0.75, 0.85, 0.7, 0.3); }
      else { S(g, { col: WOOD, st: 21 }).prism(x, z, y, y + 1.4, 0.16, 0.12, 5, false); S(g, { col: rnd() < 0.35 ? PINK : mul(GREEN, R(0.85, 1.25)), st: 20 }).leaf(x, y + 2.3, z, 1.4, 1.3, 1.4, 0.35); }
    }
    if (garden && !lean && y < 70) { const q = 0.2, yy = y + 1.25; for (const [A, B] of [[[r.x0 + q, yy, r.z0 + q], [r.x1 - q, yy, r.z0 + q]], [[r.x1 - q, yy, r.z0 + q], [r.x1 - q, yy, r.z1 - q]], [[r.x1 - q, yy, r.z1 - q], [r.x0 + q, yy, r.z1 - q]], [[r.x0 + q, yy, r.z1 - q], [r.x0 + q, yy, r.z0 + q]]]) { line(A, B, 0.05); const n = Math.max(2, Math.round(Math.hypot(B[0] - A[0], B[2] - A[2]) / 3.2)); for (let k = 0; k < n; k++) { const t = k / n, x = A[0] + (B[0] - A[0]) * t, z = A[2] + (B[2] - A[2]) * t; line([x, y + 0.5, z], [x, yy, z], 0.045); } } }
    // the stair head: a small house with a lit door and a lamp over it
    if (r.top && w > 11 && d > 11 && rnd() < 0.75) { const s = spot(2.6); if (s) { const [x, z] = s, c2 = mul(b.col, 0.86), sx = rnd() < 0.5 ? 1 : -1;
      bx(x - 1.5, y, z - 1.9, x + 1.5, y + 2.9, z + 1.9, c2); bx(x - 1.65, y + 2.9, z - 2.05, x + 1.65, y + 3.05, z + 2.05, mul(c2, 0.8), { bottom: true });
      bx(x + sx * 1.5 - 0.03, y + 0.1, z - 0.5, x + sx * 1.5 + 0.03, y + 2.1, z + 0.5, [1, 0.74, 0.42], { st: 30 }); glow(x + sx * 1.7, y + 2.4, z, [1, 0.66, 0.34], 1.5);
      const dz = rnd() < 0.5 ? 1 : -1, L = R(3, Math.max(3.5, Math.min(9, (dz > 0 ? r.z1 - z : z - r.z0) - 3))); bx(x - 0.9, y + 0.25, z + dz * 1.9, x - 0.45, y + 0.7, z + dz * (1.9 + L), STEEL, { bottom: true }); // a duct across the roof
    } }
    // air units in rows, each with its dark fan
    for (let k = 0; k < (lean ? 1 : 1 + (w * d > 300 ? 2 : 1)); k++) { const s = spot(2.6); if (!s) break; const [x, z] = s, n = 1 + Math.floor(rnd() * 3), ax = rnd() < 0.5;
      for (let q = 0; q < n; q++) { const ox = ax ? (q - (n - 1) / 2) * 1.5 : 0, oz = ax ? 0 : (q - (n - 1) / 2) * 1.5, X = x + ox, Z = z + oz; if (!clear(X, y, Z, 0.8)) continue;
        bx(X - 0.6, y + 0.18, Z - 0.6, X + 0.6, y + 1.3, Z + 0.6, [0.6, 0.61, 0.62], { bottom: true }); bx(X - 0.45, y + 1.3, Z - 0.45, X + 0.45, y + 1.34, Z + 0.45, DARK, { flat: true }); bx(X - 0.5, y, Z - 0.5, X + 0.5, y + 0.18, Z + 0.5, DARK, { flat: true }); } }
    if (r.dis !== D.TOWERS && y < 80 && rnd() < 0.6) { const s = spot(3.4); if (s) { const [x, z] = s, ax = rnd() < 0.5; // washing line
      for (const e of [-3, 3]) bx(x + (ax ? e : 0) - 0.06, y, z + (ax ? 0 : e) - 0.06, x + (ax ? e : 0) + 0.06, y + 2.3, z + (ax ? 0 : e) + 0.06, DARK);
      line([x - (ax ? 3 : 0), y + 2.22, z - (ax ? 0 : 3)], [x + (ax ? 3 : 0), y + 2.22, z + (ax ? 0 : 3)], 0.03);
      for (let q = -2.6; q < 2.4; q += R(0.9, 1.3)) { const ww = R(0.5, 0.95), hh = R(0.7, 1.4); bx(x + (ax ? q : -0.04), y + 2.2 - hh, z + (ax ? -0.04 : q), x + (ax ? q + ww : 0.04), y + 2.2, z + (ax ? 0.04 : q + ww), pick(CLOTH), { bottom: true }); } } }
    if (r.dis === D.TOWERS && r.top && w > 20 && d > 20 && rnd() < 0.6) { const c = at(r.x0, r.z0), x = (r.x0 + r.x1) / 2, z = (r.z0 + r.z1) / 2; if (clear(x, y, z, 5)) { S(c, { col: CREAM }).prism(x, z, y, y + 0.12, 6, 6, 20); S(c, { col: [0.6, 0.2, 0.2] }).prism(x, z, y, y + 0.16, 5.2, 5.2, 20); S(c, { col: mul(b.col, 0.7) }).prism(x, z, y, y + 0.2, 4.5, 4.5, 20); for (const [a, e] of [[-1.5, 0.35], [1.5, 0.35]]) bx(x + a - e, y, z - 2.2, x + a + e, y + 0.26, z + 2.2, CREAM); bx(x - 1.5, y, z - 0.35, x + 1.5, y + 0.26, z + 0.35, CREAM); } }
    // an aerial: a mast and its combs
    if (rnd() < (r.dis === D.TOWERS ? 0.25 : 0.55)) { const s = spot(1.2); if (s) { const [x, z] = s, hh = R(3.5, 6.5), ax = rnd() < 0.5; line([x, y, z], [x, y + hh, z], 0.07); for (let q = 0; q < 4; q++) { const e = 0.9 - q * 0.14, yy = y + hh - 0.3 - q * 0.42; line([x - (ax ? e : 0), yy, z - (ax ? 0 : e)], [x + (ax ? e : 0), yy, z + (ax ? 0 : e)], 0.04); } line([x, y + hh * 0.6, z], [x + (ax ? 0 : 1.6), y, z + (ax ? 1.6 : 0)], 0.025); } }
  }
  CEN = null;

  // ---------- podium decks: the big low roofs you fly over, laid out as places people use ----------
  for (const b of city.boxes) {
    if (b.kind !== K.PODIUM || b.x1 - b.x0 < 16 || b.z1 - b.z0 < 16) continue;
    CEN = cenFor(b);
    const y = b.y1, theme = Math.floor(rnd() * 3), hedge = mul(GREEN, R(0.8, 1.1)), deck = [[0.5, 0.36, 0.27], [0.28, 0.42, 0.38], [0.46, 0.32, 0.32]][theme];
    for (let f = 0; f < 4; f++) {
      const ax = f < 2, a = (ax ? b.x0 : b.z0) + 1.2, e = (ax ? b.x1 : b.z1) - 1.2, edge = f === 0 ? b.z0 : f === 1 ? b.z1 : f === 2 ? b.x0 : b.x1, sg = f % 2 ? -1 : 1;
      const put = (u0, u1, v0, v1, h0, h1, col, o) => { const p0 = edge + sg * v0, p1 = edge + sg * v1, lo = Math.min(p0, p1), hi = Math.max(p0, p1); if (ax) bx(u0, y + h0, lo, u1, y + h1, hi, col, o); else bx(lo, y + h0, u0, hi, y + h1, u1, col, o); };
      const free = (u, v, m) => (ax ? clear(u, y, edge + sg * v, m) : clear(edge + sg * v, y, u, m));
      for (let u = a; u < e - 4; u += 8) { // a hedge along the rim, a strip of decking, then one small thing per bay
        const w = Math.min(6.6, e - u); put(u, u + w, 0.7, 1.7, 0, 0.95, hedge, { st: 20 }); if (!free(u + 3, 4, 1.6)) continue;
        put(u - 0.4, u + w + 0.4, 2.2, 6, 0.02, 0.1, deck, { flat: true });
        const q = rnd(), c = ax ? [u + 3, edge + sg * 4] : [edge + sg * 4, u + 3], g = at(c[0], c[1]);
        if (q < 0.26) { S(g, { col: [0.22, 0.16, 0.15], st: 21 }).prism(c[0], c[1], y, y + 2, 0.16, 0.12, 5, false); S(g, { col: rnd() < 0.5 ? PINK : mul(GREEN, 1.15), st: 20 }).leaf(c[0], y + 3.1, c[1], 1.7, 1.5, 1.7, 0.4); }
        else if (q < 0.5) { const uc = pick(CLOTH); S(g, { col: uc }).prism(c[0], c[1], y + 2.3, y + 3.1, 1.7, 0.05, 8); bx(c[0] - 0.05, y, c[1] - 0.05, c[0] + 0.05, y + 2.5, c[1] + 0.05, DARK); S(g, { col: CREAM }).prism(c[0], c[1], y + 0.7, y + 0.8, 0.7, 0.7, 8); }
        else if (q < 0.64) { put(u + 0.6, u + 5.4, 3.2, 4.8, 0.1, 0.75, [1, 0.8, 0.5], { st: 30 }); put(u + 0.4, u + 5.6, 3, 5, 0.1, 0.4, DARK, {}); glow(c[0], y + 0.9, c[1], [1, 0.7, 0.4], 2.2); }
        else if (q < 0.76) { put(u + 1, u + 4.4, 3, 5.2, 0.1, 2.3, CREAM); put(u + 1.3, u + 4.1, 2.95, 3.05, 1, 1.8, [1, 0.8, 0.5], { st: 30 }); put(u + 0.7, u + 4.7, 2.5, 5.3, 2.3, 2.5, pick(CLOTH)); }
        else if (q < 0.88) { put(u + 1, u + 4.6, 3.3, 3.9, 0.45, 0.6, WOOD); put(u + 1, u + 4.6, 3.9, 4, 0.6, 1.1, WOOD); }
      }
    }
  }
  CEN = null;

  // ---------- masts and spires ----------
  for (const m of city.masts) {
    const c = at(m.x, m.z), r = m.land ? 1.5 : m.spire ? 0.9 : 0.4;
    S(c, { col: m.land ? [0.8, 0.3, 0.22] : STEEL, cen: [m.x, m.z] }).prism(m.x, m.z, m.y0, m.y1, r, m.spire ? 0 : 0.2, 6);
    if (!m.spire || m.land) for (let y = m.y0 + 4; y < m.y1 - 5; y += 6) line([m.x - 1.4, y, m.z], [m.x + 1.4, y, m.z], 0.14);
    glow(m.x, m.y1 + 0.3, m.z, [1, 0.12, 0.15], 3, 1);
  }
  for (const t of city.towers) if (t.H > 150) for (const x of [t.x0, t.x1]) glow(x, t.top + 0.6, t.z0, [1, 0.12, 0.15], 2.4, 1);

  // ---------- tracks and walkway dressing ----------
  const V = city.viaduct, zN = 12;
  for (let k = 0; k < zN; k++) { // in lengths, so each lands in its own chunk
    const a = V.z0 + ((V.z1 - V.z0) * k) / zN, b = V.z0 + ((V.z1 - V.z0) * (k + 1)) / zN;
    for (const s of [-1, 1]) bx(V.x + s * V.half, V.y1, a, V.x + s * (V.half - 0.5), V.y1 + 1, b, [0.5, 0.49, 0.53], { flat: true });
    for (const off of [-4.2, -2.6, 2.6, 4.2]) bx(V.x + off - 0.12, V.y1, a, V.x + off + 0.12, V.y1 + 0.25, b, [0.42, 0.36, 0.33]);
    for (let z = a; z < b; z += 4) bx(V.x - 5.2, V.y1, z, V.x + 5.2, V.y1 + 0.1, z + 0.6, DARK);
  }
  // the overhead line: a portal every thirty metres and the wire the trains run under
  for (let z = V.z0 + 20; z < V.z1 - 10; z += 30) { for (const s of [-1, 1]) line([V.x + s * 6.2, V.y1, z], [V.x + s * 6.2, V.y1 + 7.2, z], 0.16); line([V.x - 6.2, V.y1 + 7, z], [V.x + 6.2, V.y1 + 7, z], 0.14); for (const off of [-3.4, 3.4]) { wire([V.x + off, V.y1 + 6.8, z], [V.x + off, V.y1 + 6.8, z + 30], 0.5, 0.045, 4); line([V.x + off, V.y1 + 5.9, z], [V.x + off, V.y1 + 5.9, z + 30], 0.04); line([V.x + off, V.y1 + 6.55, z + 15], [V.x + off, V.y1 + 5.9, z + 15], 0.03); } }
  const Wk = city.walk;
  for (const s of [-1, 1]) { bx(Wk.x0, Wk.y1, Wk.z + s * Wk.half, Wk.x1, Wk.y1 + 0.35, Wk.z + s * (Wk.half - 0.2), [0.2, 0.36, 0.36], { flat: true }); line([Wk.x0, Wk.y1 + 1.1, Wk.z + s * (Wk.half - 0.1)], [Wk.x1, Wk.y1 + 1.1, Wk.z + s * (Wk.half - 0.1)], 0.07); line([Wk.x0, Wk.y1 + 0.72, Wk.z + s * (Wk.half - 0.1)], [Wk.x1, Wk.y1 + 0.72, Wk.z + s * (Wk.half - 0.1)], 0.04); for (let x = Wk.x0; x <= Wk.x1; x += 3.5) line([x, Wk.y1 + 0.35, Wk.z + s * (Wk.half - 0.1)], [x, Wk.y1 + 1.1, Wk.z + s * (Wk.half - 0.1)], 0.05); }
  for (let x = Wk.x0 + 6; x < Wk.x1; x += 14) { bx(x - 0.08, Wk.y1, Wk.z - 0.08, x + 0.08, Wk.y1 + 3, Wk.z + 0.08, DARK); bx(x - 0.3, Wk.y1 + 3, Wk.z - 0.3, x + 0.3, Wk.y1 + 3.4, Wk.z + 0.3, [1, 0.86, 0.6], { st: 30 }); glow(x, Wk.y1 + 3.2, Wk.z, [1, 0.8, 0.5], 1.7); }

  // ---------- trees: a trunk, limbs, and leaves in masses ----------
  const tree = (x, z, kind, sc = 1) => {
    const g = at(x, z), bark = kind === 'sakura' ? [0.2, 0.14, 0.15] : [0.24, 0.2, 0.17];
    const h = (kind === 'sakura' ? R(5, 6.6) : kind === 'ginkgo' ? R(8, 11) : R(6.5, 9)) * sc, rr = (kind === 'sakura' ? R(2.3, 3.1) : kind === 'ginkgo' ? R(1.3, 1.7) : R(2, 2.7)) * sc;
    const fork = [x + R(-0.3, 0.3), h * (kind === 'ginkgo' ? 0.4 : 0.44), z + R(-0.3, 0.3)];
    const lc = kind === 'sakura' ? mul([1, 0.74, 0.82], R(0.88, 1.02)) : kind === 'ginkgo' ? mul([0.5, 0.6, 0.24], R(0.85, 1.1)) : mul([0.2, 0.38, 0.23], R(0.8, 1.2));
    S(g, { col: bark, st: 21 }).limb([x, 0, z], fork, 0.22 * sc, 0.14 * sc, 5);
    const blobs = [];
    if (kind === 'ginkgo') { blobs.push([fork[0], h * 0.56, fork[2], rr, h * 0.2], [fork[0] + R(-0.3, 0.3), h * 0.75, fork[2] + R(-0.3, 0.3), rr * 0.82, h * 0.17], [fork[0], h * 0.93, fork[2], rr * 0.5, h * 0.13]); if (!lean) { const a = rnd() * 6.3; blobs.push([fork[0] + Math.cos(a) * rr * 0.6, h * 0.5, fork[2] + Math.sin(a) * rr * 0.6, rr * 0.6, h * 0.11]); } }
    else { const n = lean ? 3 : 4, a0 = rnd() * 6.3, flat = kind === 'sakura' ? 0.5 : 0.62; blobs.push([fork[0], h * 0.8, fork[2], rr * 0.82, rr * 0.82 * flat * 1.2]); for (let k = 0; k < n; k++) { const a = a0 + (k / n) * 6.3 + R(-0.3, 0.3), q = rr * R(0.55, 0.72); blobs.push([fork[0] + Math.cos(a) * q, h * R(0.62, 0.76), fork[2] + Math.sin(a) * q, rr * R(0.52, 0.68), rr * R(0.5, 0.66) * flat * 1.3]); } }
    blobs.forEach((q, k) => { if (k && k < 4) S(g, { col: bark, st: 21 }).limb(fork, [q[0], q[1] - q[4] * 0.3, q[2]], 0.1 * sc, 0.04 * sc, 3); S(g, { col: mul(lc, 0.92 + (0.16 * ((k * 7) % 3)) / 2), st: 20 }).leaf(q[0], q[1], q[2], q[3], q[4], q[3], 0.45); });
  };

  // ---------- shrine roof, torii beams, park paths and trees ----------
  const pk = city.park;
  {
    const { x, z } = pk.hall, c = at(x, z), G = [0.16, 0.28, 0.28];
    S(c, { col: G });
    const e = 11.5, f = 8.5, y0 = 6.6, y1 = 11.6; // a curved gable from three slopes a side
    for (const s of [-1, 1]) { const Sl = [[f, y0], [f * 0.6, y0 + 1.5], [f * 0.25, y0 + 3.6], [0, y1]]; for (let k = 0; k < 3; k++) { const A = Sl[k], B = Sl[k + 1]; if (s > 0) c.quad([x - e, A[1], z + A[0]], [x + e, A[1], z + A[0]], [x + e * 0.97, B[1], z + B[0]], [x - e * 0.97, B[1], z + B[0]], 0); else c.quad([x + e, A[1], z - A[0]], [x - e, A[1], z - A[0]], [x - e * 0.97, B[1], z - B[0]], [x + e * 0.97, B[1], z - B[0]], 0); } }
    for (const s of [-1, 1]) { const q = x + s * e * 0.96; const A = [q, y0, z - f], B = [q, y0, z + f], C2 = [q, y1, z]; S(c, { col: CREAM }); if (s > 0) c.tri(B, A, C2); else c.tri(A, B, C2); }
    bx(x - 11, y1 - 0.2, z - 0.4, x + 11, y1 + 0.5, z + 0.4, [0.6, 0.46, 0.2]);
    bx(x - 2.4, 0, z + 6, x + 2.4, 4.4, z + 6.15, [1, 0.75, 0.4], { st: 30 }); bx(x - 4, 0, z + 6, x + 4, 0.8, z + 9, [0.5, 0.48, 0.45]);
    const T = pk.torii, VR = [0.7, 0.17, 0.15];
    bx(T.x - 6.4, 7.1, T.z - 0.35, T.x + 6.4, 7.8, T.z + 0.35, VR); bx(T.x - 8.4, 10.2, T.z - 0.9, T.x + 8.4, 11, T.z + 0.9, DARK, { bottom: true }); bx(T.x - 0.6, 7.8, T.z - 0.3, T.x + 0.6, 9, T.z + 0.3, [0.7, 0.55, 0.25]);
    for (let k = -3; k <= 3; k++) if (k) { bx(x + k * 2.6 - 0.35, 4.9, z + 6.6, x + k * 2.6 + 0.35, 5.8, z + 7.3, [1, 0.5, 0.25], { st: 30 }); glow(x + k * 2.6, 5.3, z + 7.2, [1, 0.5, 0.22], 1.9); }
    for (let k = 0; k < 10; k++) { const lx = T.x + (k % 2 ? 7 : -7), lz = T.z + 6 + Math.floor(k / 2) * 9; if (lz > pk.z1 - 4) continue; bx(lx - 0.35, 0, lz - 0.35, lx + 0.35, 1.3, lz + 0.35, [0.45, 0.44, 0.46]); bx(lx - 0.5, 1.3, lz - 0.5, lx + 0.5, 2.1, lz + 0.5, [1, 0.72, 0.42], { st: 30 }); bx(lx - 0.75, 2.1, lz - 0.75, lx + 0.75, 2.5, lz + 0.75, [0.4, 0.39, 0.43]); glow(lx, 1.7, lz, [1, 0.56, 0.26], 2); }
    for (const t of pk.trees) tree(t.x, t.z, t.pink ? 'sakura' : 'zelkova', t.h / (t.pink ? 6 : 8));
  }

  // ---------- the street: lamps, trees, poles and their wires, awnings, vending machines ----------
  const inBlockRow = (v, Sv, W) => { for (let k = 0; k < Sv.length; k++) if (Math.abs(v - Sv[k]) < W[k] / 2 + 1) return false; return true; };
  const lamp = (x, z, dx, dz) => { // a slim post, an arm out over the road, a cold head
    bx(x - 0.1, 0, z - 0.1, x + 0.1, 0.9, z + 0.1, DARK); bx(x - 0.06, 0.9, z - 0.06, x + 0.06, 6.6, z + 0.06, STEEL);
    line([x, 6.55, z], [x + dx * 0.7, 6.95, z + dz * 0.7], 0.09); line([x + dx * 0.7, 6.95, z + dz * 0.7], [x + dx * 1.5, 6.95, z + dz * 1.5], 0.09);
    const hx = x + dx * 1.5, hz = z + dz * 1.5; bx(hx - 0.42 - Math.abs(dx) * 0.1, 6.78, hz - 0.42 - Math.abs(dz) * 0.1, hx + 0.42 + Math.abs(dx) * 0.1, 6.9, hz + 0.42 + Math.abs(dz) * 0.1, LAMP, { st: 30, bottom: true });
    glow(hx, 6.8, hz, LAMP, 1.9);
  };
  const kinds = (k) => (k === 2 || k === 4 ? 'ginkgo' : k % 3 === 1 ? 'sakura' : 'zelkova'); // each street keeps to one kind of tree
  for (let i = 0; i < city.sx.length; i++) for (const s of [-1, 1]) for (let z = -HALF + 20, k = 0; z < HALF - 20; z += 12, k++) { const x = city.sx[i] + s * (city.wx[i] / 2 - 2.1); if (i === 5 || !inBlockRow(z, city.sz, city.wz)) continue; if (k % 2) lamp(x, z, -s, 0); else if (rnd() < 0.62 && !insideAny(city, x, 3, z, 1)) tree(x, z, kinds(i)); }
  for (let j = 0; j < city.sz.length; j++) for (const s of [-1, 1]) for (let x = -HALF + 20, k = 0; x < HALF - 20; x += 12, k++) { const z = city.sz[j] + s * (city.wz[j] / 2 - 2.1); if (!inBlockRow(x, city.sx, city.wx)) continue; if (k % 2) lamp(x, z, 0, -s); else if (rnd() < 0.62 && !insideAny(city, x, 3, z, 1)) tree(x, z, kinds(j + 1)); }
  // utility poles down one side of the narrower streets: three wires on top, two below, a fat cable under them, and drops across to the houses
  const pole = (x, z, ax, s) => { // ax: the street runs along x
    bx(x - 0.15, 0, z - 0.15, x + 0.15, 11.2, z + 0.15, CONC);
    const arm = (y, e) => bx(x - (ax ? 0.06 : e), y, z - (ax ? e : 0.06), x + (ax ? 0.06 : e), y + 0.12, z + (ax ? e : 0.06), STEEL, { bottom: true });
    arm(10.6, 1.0); arm(9.7, 0.8);
    if (rnd() < 0.45) { const g = at(x, z); S(g, { col: [0.45, 0.46, 0.5] }).prism(x + (ax ? 0 : s * 0.45), z + (ax ? s * 0.45 : 0), 8.1, 9.1, 0.3, 0.3, 7); }
    if (rnd() < 0.3) bx(x - 0.22, 2.2, z - 0.22, x + 0.22, 2.9, z + 0.22, [0.7, 0.66, 0.3]);
  };
  const strung = (A, B, ax) => { const o = (e, y) => [[A[0] + (ax ? 0 : e), y, A[1] + (ax ? e : 0)], [B[0] + (ax ? 0 : e), y, B[1] + (ax ? e : 0)]]; const L = Math.hypot(B[0] - A[0], B[1] - A[1]), sag = L * 0.018, n = lean ? 4 : 6;
    for (const e of [-0.9, 0, 0.9]) wire(...o(e, 10.75), sag, 0.04, n); for (const e of [-0.7, 0.7]) wire(...o(e, 9.85), sag * 1.2, 0.04, n); wire(...o(0.2, 7.6), sag * 1.6, 0.1, n); wire(...o(-0.2, 7.1), sag * 1.9, 0.06, n); };
  const drop = (x, z, nx, nz) => { for (let q = 2.5; q < 11; q += 1) { const X = x + nx * q + R(-4, 4) * Math.abs(nz), Z = z + nz * q + R(-4, 4) * Math.abs(nx), Y = R(5.5, 8.5); if (insideAny(city, X + nx * 0.4, Y, Z + nz * 0.4, 0)) { wire([x, 9.6, z], [X, Y, Z], 0.35, 0.035, 4); return; } } };
  for (let i = 0; i < city.sx.length; i++) { if (city.wx[i] > 24 || i === 5) continue; const s = i % 2 ? 1 : -1, x = city.sx[i] + s * (city.wx[i] / 2 - 2.5); let prev = null;
    for (let z = -HALF - 30; z < HALF + 40; z += 36) { if (!inBlockRow(z, city.sz, city.wz)) continue; pole(x, z, false, s); if (prev !== null) strung([x, prev], [x, z], false); prev = z; if (Math.abs(z) < HALF) { drop(x, z, s, 0); if (!lean && rnd() < 0.6) drop(x, z, -s, 0); } } }
  for (let j = 0; j < city.sz.length; j++) { if (city.wz[j] > 24 || j === 2) continue; const s = j % 2 ? 1 : -1, z = city.sz[j] + s * (city.wz[j] / 2 - 2.5); let prev = null;
    for (let x = -HALF - 30; x < HALF + 40; x += 36) { if (!inBlockRow(x, city.sx, city.wx)) continue; pole(x, z, true, s); if (prev !== null) strung([prev, z], [x, z], true); prev = x; if (Math.abs(x) < HALF) { drop(x, z, 0, s); if (!lean && rnd() < 0.6) drop(x, z, 0, -s); } } }
  for (const b of city.boxes) { // awnings and machines along the shop fronts
    if (b.y0 > 0.1 || !(b.kind === K.TOWER || b.kind === K.PODIUM) || b.bal) continue;
    CEN = cenFor(b);
    for (let f = 0; f < 4; f++) {
      const ax = f < 2, a = ax ? b.x0 : b.z0, e = ax ? b.x1 : b.z1, pl = f === 0 ? b.z0 : f === 1 ? b.z1 : f === 2 ? b.x0 : b.x1, sg = f % 2 ? 1 : -1;
      for (let u = Math.ceil(a / 5.4) * 5.4; u + 5.4 < e; u += 5.4) {
        if (rnd() < (b.dis === D.NEON || b.dis === D.OLD ? 0.5 : 0.25)) { const c = pick(AWN), g = ax ? at(u, pl) : at(pl, u); S(g, { col: c }); const P = (q, y, o) => (ax ? [q, y, pl + sg * o] : [pl + sg * o, y, q]); const A = P(u + 0.3, 3.5, 0), B = P(u + 5.1, 3.5, 0), C = P(u + 5.1, 2.9, 1.7), Dd = P(u + 0.3, 2.9, 1.7); const flip = (ax ? 1 : -1) * sg > 0; g.quad(Dd, C, B, A, 0); g.quad(A, B, C, Dd, 0); const E = P(u + 5.1, 2.62, 1.7), F = P(u + 0.3, 2.62, 1.7); S(g, { col: mul(c, 0.8) }); if (flip) g.quad(F, E, C, Dd, 0); else g.quad(Dd, C, E, F, 0); }
        else if (rnd() < 0.12) { const o = 0.55, x = ax ? u + 1.2 : pl + sg * o, z = ax ? pl + sg * o : u + 1.2, c = pick([[0.6, 0.16, 0.16], [0.16, 0.3, 0.55], [0.75, 0.75, 0.75]]); bx(x - 0.55, 0, z - 0.55, x + 0.55, 2.1, z + 0.55, c); const q = ax ? [x - 0.42, 0.7, pl + sg * 1.1, x + 0.42, 1.85, pl + sg * 1.14] : [pl + sg * 1.1, 0.7, z - 0.42, pl + sg * 1.14, 1.85, z + 0.42]; bx(q[0], q[1], q[2], q[3], q[4], q[5], [0.82, 0.95, 1], { st: 30 }); glow(ax ? x : pl + sg * 1.3, 1.3, ax ? pl + sg * 1.3 : z, [0.6, 0.8, 1], 1.6); const gx = ax ? x : pl + sg * 2.6, gz = ax ? pl + sg * 2.6 : z; decal([gx - 1.8, 0.05, gz - 1.8], [gx + 1.8, 0.05, gz - 1.8], [gx + 1.8, 0.05, gz + 1.8], [gx - 1.8, 0.05, gz + 1.8], [0.2, 0.3, 0.42]); }
      }
    }
  }
  CEN = null;

  // ---------- Hana's stall ----------
  const Sx = city.stall.x, Sz = city.stall.z;
  {
    bx(Sx - 3.2, 0, Sz - 1.2, Sx + 3.2, 1.15, Sz + 0.6, WOOD); bx(Sx - 3.4, 1.15, Sz - 1.4, Sx + 3.4, 1.3, Sz + 0.95, [0.6, 0.45, 0.3]);
    bx(Sx - 3.2, 1.3, Sz - 1.35, Sx + 3.2, 3, Sz - 1.2, [1, 0.8, 0.5], { st: 30 });
    for (const s of [-1, 1]) bx(Sx + s * 3.2 - 0.12, 0, Sz + 0.8, Sx + s * 3.2 + 0.12, 3, Sz + 1.04, DARK);
    bx(Sx - 4, 3, Sz - 2, Sx + 4, 3.4, Sz + 2, [0.5, 0.15, 0.15], { bottom: true }); bx(Sx - 3.7, 3.4, Sz - 1.6, Sx + 3.7, 3.7, Sz + 1.6, [0.35, 0.1, 0.13]);
    for (let k = -2; k <= 2; k++) { S(at(Sx, Sz), { col: [0.6, 0.18, 0.18] }).prism(Sx + k * 1.25, Sz + 1.7, 0.62, 0.78, 0.36, 0.36, 8); bx(Sx + k * 1.25 - 0.06, 0, Sz + 1.64, Sx + k * 1.25 + 0.06, 0.62, Sz + 1.76, DARK); }
    for (const x of [-1.6, 0.2]) S(at(Sx, Sz), { col: [0.55, 0.55, 0.6] }).prism(Sx + x, Sz - 0.6, 1.3, 1.85, 0.42, 0.42, 10);
    for (const s of [-1, 1]) glow(Sx + s * 4, 2.6, Sz + 2, [1, 0.35, 0.2], 4);
    glow(Sx, 2.3, Sz + 0.5, [1, 0.7, 0.35], 5);
    decal([Sx - 7, 0.05, Sz - 1], [Sx + 7, 0.05, Sz - 1], [Sx + 7, 0.05, Sz + 9], [Sx - 7, 0.05, Sz + 9], [0.5, 0.3, 0.14]);
  }

  // ---------- billboards on the towers: a dark case behind each screen ----------
  const scr = city.screens.map((s) => { const t = s.t, o = 0.4, c = s.face < 2 ? t.cx : t.cz, p = s.face === 0 ? t.z0 - o : s.face === 1 ? t.z1 + o : s.face === 2 ? t.x0 - o : t.x1 + o;
    const fr = 0.3, P = (u, d) => (s.face < 2 ? [u, p + (s.face === 0 ? d : -d)] : [p + (s.face === 2 ? d : -d), u]), A = P(c - s.w / 2 - fr, 0.38), B = P(c + s.w / 2 + fr, 0.05);
    bx(Math.min(A[0], B[0]), s.y0 - fr, Math.min(A[1], B[1]), Math.max(A[0], B[0]), s.y0 + s.h + fr, Math.max(A[1], B[1]), DARK, { bottom: true, cen: [t.cx, t.cz] }); return { s, c, p }; });

  // ---------- skyline beyond the streets you can reach: every street runs on to the horizon between its blocks ----------
  const far = facadeBuilder();
  const inStreet = (v, Sv, W, m) => { for (let k = 0; k < Sv.length; k++) if (Math.abs(v - Sv[k]) < W[k] / 2 + m) return true; return false; };
  for (let k = 0; k < 340; k++) {
    const a = rnd() * Math.PI * 2, r = 440 + rnd() * 640, x = Math.cos(a) * r, z = Math.sin(a) * r;
    if (Math.abs(x) < HALF + 45 && Math.abs(z) < HALF + 45) continue;
    const w = 20 + rnd() * 40, d = 20 + rnd() * 40, h = 24 + rnd() * rnd() * 210, c = mul(pick([[0.4, 0.38, 0.46], [0.36, 0.4, 0.5], [0.46, 0.4, 0.42]]), R(0.8, 1.15));
    if ((Math.abs(x) > HALF && inStreet(z, city.sz, city.wz, d / 2 + 4)) || (Math.abs(z) > HALF && inStreet(x, city.sx, city.wx, w / 2 + 4))) continue;
    far.set({ col: c, st: pick([0, 1, 2, 4]), lit: 0.6, seed: rnd() * 9, cen: [x, z] }).box(x - w / 2, 0, z - d / 2, x + w / 2, h, z + d / 2);
    if (rnd() < 0.4) far.set({ col: c, cen: [x, z] }).box(x - w / 4, h, z - d / 4, x + w / 4, h + 12, z + d / 4);
  }
  // pylons march across the end of every street that runs toward the light, their lines sagging between them
  {
    const PX = -HALF - 150, zs = [...city.sz.map((z, j) => z + (j % 2 ? -9 : 9)), HALF + 150, HALF + 320, -HALF - 150, -HALF - 320].sort((a, b) => a - b);
    const arms = [[52, 13], [63, 10.5], [74, 8]], top = 84;
    const tips = zs.map((z, k) => { const x = PX + Math.sin(k * 2.1) * 26, half = (y) => 4.6 * (1 - y / top) + 0.5;
      for (const [s1, s2] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { let p = [x + s1 * half(0), 0, z + s2 * half(0)]; for (let y = 12; y <= top; y += 12) { const q = [x + s1 * half(y), y, z + s2 * half(y)]; line(p, q, 0.5); p = q; } }
      for (let y = 0; y < top; y += 12) { const a = half(y), b = half(y + 12); for (const [s1, s2, t1, t2] of [[-1, -1, 1, -1], [1, -1, 1, 1], [1, 1, -1, 1], [-1, 1, -1, -1]]) { line([x + s1 * a, y, z + s2 * a], [x + t1 * b, y + 12, z + t2 * b], 0.26); line([x + t1 * a, y, z + t2 * a], [x + s1 * b, y + 12, z + s2 * b], 0.26); line([x + s1 * b, y + 12, z + s2 * b], [x + t1 * b, y + 12, z + t2 * b], 0.26); } }
      const T = []; for (const [y, e] of arms) { line([x - e, y, z], [x + e, y, z], 0.4); line([x - e, y, z], [x, y + 5, z], 0.26); line([x + e, y, z], [x, y + 5, z], 0.26); for (const s of [-1, 1]) { line([x + s * e, y, z], [x + s * e, y - 2.6, z], 0.22); T.push([x + s * e, y - 2.6, z]); } }
      T.push([x, top, z]); return T; });
    for (let k = 0; k + 1 < tips.length; k++) for (let q = 0; q < tips[k].length; q++) wire(tips[k][q], tips[k + 1][q], q === 6 ? 5 : 9, 0.16, 8);
  }
  const bMat = keep(placeBuilding());
  for (const c of [...chunks, far]) { const m = new THREE.Mesh(keep(c.geometry()), bMat); m.matrixAutoUpdate = false; if (c === far) m.frustumCulled = false; group.add(m); }

  // ---------- ground ----------
  const gGeo = keep(new THREE.PlaneGeometry(2600, 2600, 1, 1)); gGeo.rotateX(-Math.PI / 2);
  const ground = new THREE.Mesh(gGeo, keep(placeGround(city))); ground.matrixAutoUpdate = false; group.add(ground);

  // ---------- textured quads: blade signs, billboards, the gate and the stall curtain ----------
  const quads = () => {
    const P = [], UV = [], A = [], SE = [], IX = []; let v = 0;
    return {
      add(pts, cell, seed) { P.push(...pts.flat()); UV.push(0, 0, 1, 0, 1, 1, 0, 1); for (let q = 0; q < 4; q++) { A.push(...cell); SE.push(seed); } IX.push(v, v + 1, v + 2, v, v + 2, v + 3); v += 4; },
      mesh(mat) { const g = keep(new THREE.BufferGeometry()); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(UV, 2)); g.setAttribute('aUv', new THREE.Float32BufferAttribute(A, 4)); g.setAttribute('aSeed', new THREE.Float32BufferAttribute(SE, 1)); g.setIndex(IX); g.computeBoundingSphere(); const m = new THREE.Mesh(g, mat); m.matrixAutoUpdate = false; group.add(m); return m; },
    };
  };
  const sq = quads();
  city.signs.forEach((s, k) => {
    const o = 0.3, w = Math.min(3, s.h * 0.25) + o, cell = s.kind % 16, u0 = (cell % 8) / 8, v0 = 1 - (Math.floor(cell / 8) + 1) / 2;
    sq.add([[s.x + s.nx * o, s.y0, s.z + s.nz * o], [s.x + s.nx * w, s.y0, s.z + s.nz * w], [s.x + s.nx * w, s.y0 + s.h, s.z + s.nz * w], [s.x + s.nx * o, s.y0 + s.h, s.z + s.nz * o]], [u0 + 0.004, v0 + 0.004, 1 / 8 - 0.008, 1 / 2 - 0.008], (k * 0.377) % 1);
    // brackets to the wall, the light the sign throws on that wall, and the pool under it
    for (const y of [s.y0 + s.h * 0.12, s.y0 + s.h * 0.88]) line([s.x, y, s.z], [s.x + s.nx * w, y, s.z + s.nz * w], 0.09);
    const c = SIGN_LIGHT[cell], tx = -s.nz, tz = s.nx, e = w + 2.6, m = 2.4, q = 0.07, cy = s.y0 + s.h / 2, wc = mul(c, 0.3);
    decal([s.x + s.nx * q - tx * e, s.y0 - m, s.z + s.nz * q - tz * e], [s.x + s.nx * q + tx * e, s.y0 - m, s.z + s.nz * q + tz * e], [s.x + s.nx * q + tx * e, s.y0 + s.h + m, s.z + s.nz * q + tz * e], [s.x + s.nx * q - tx * e, s.y0 + s.h + m, s.z + s.nz * q - tz * e], wc);
    if (s.y0 < 16) { const gx = s.x + s.nx * 2.4, gz = s.z + s.nz * 2.4, k2 = 0.24 * (1 - s.y0 / 30), a = 4.2, l = 6.5; decal([gx - tx * a - s.nx * 2.6, 0.05, gz - tz * a - s.nz * 2.6], [gx + tx * a - s.nx * 2.6, 0.05, gz + tz * a - s.nz * 2.6], [gx + tx * a + s.nx * l, 0.05, gz + tz * a + s.nz * l], [gx - tx * a + s.nx * l, 0.05, gz - tz * a + s.nz * l], mul(c, k2)); }
    glow(s.x + (s.nx * (o + w)) / 2, cy, s.z + (s.nz * (o + w)) / 2, mul(c, 0.42), Math.min(9, s.h * 0.55));
  });
  sq.mesh(keep(placeSign(keep(signAtlas()))));
  const bq = quads();
  const face = (f, c, w, p, y0, y1, seed, q = bq, cell = [0, 0, 1, 1]) => q.add(f === 0 ? [[c + w / 2, y0, p], [c - w / 2, y0, p], [c - w / 2, y1, p], [c + w / 2, y1, p]] : f === 1 ? [[c - w / 2, y0, p], [c + w / 2, y0, p], [c + w / 2, y1, p], [c - w / 2, y1, p]] : f === 2 ? [[p, y0, c - w / 2], [p, y0, c + w / 2], [p, y1, c + w / 2], [p, y1, c - w / 2]] : [[p, y0, c + w / 2], [p, y0, c - w / 2], [p, y1, c - w / 2], [p, y1, c + w / 2]], cell, seed);
  for (const { s, c, p } of scr) face(s.face, c, s.w, p, s.y0, s.y0 + s.h, (s.seed % 1000) / 1000);
  for (const b of city.boxes) {
    if (b.kind !== K.BOARD || b.bid < 0) continue;
    const s = (b.i * 0.61) % 1, ax = b.x1 - b.x0 > b.z1 - b.z0, e = 0.06, m = 0.4;
    if (ax) { face(0, (b.x0 + b.x1) / 2, b.x1 - b.x0 - m, b.z0 - e, b.y0 + 0.2, b.y1 - 0.2, s); face(1, (b.x0 + b.x1) / 2, b.x1 - b.x0 - m, b.z1 + e, b.y0 + 0.2, b.y1 - 0.2, (s + 0.37) % 1); }
    else { face(2, (b.z0 + b.z1) / 2, b.z1 - b.z0 - m, b.x0 - e, b.y0 + 0.2, b.y1 - 0.2, s); face(3, (b.z0 + b.z1) / 2, b.z1 - b.z0 - m, b.x1 + e, b.y0 + 0.2, b.y1 - 0.2, (s + 0.37) % 1); }
  }
  bq.mesh(keep(placeScreen(keep(screenAtlas()))));
  const pq = quads(), G = city.gate, gb = city.boxes[G.box];
  face(0, G.x, gb.x1 - gb.x0, gb.z0 - 0.06, gb.y0, gb.y1, 0.1, pq, [0, 96 / 256, 1, 160 / 256]); face(1, G.x, gb.x1 - gb.x0, gb.z1 + 0.06, gb.y0, gb.y1, 0.1, pq, [0, 96 / 256, 1, 160 / 256]);
  face(1, Sx, 6.4, Sz + 1.9, 2.15, 3.05, 0.1, pq, [0, 0, 640 / 1024, 96 / 256]);
  pq.mesh(keep(placeSign(keep(placeTexture()))));

  // ---------- wires and light ----------
  {
    const g = keep(new THREE.BufferGeometry()); g.setAttribute('position', new THREE.Float32BufferAttribute(LN.P, 3)); g.setAttribute('aOther', new THREE.Float32BufferAttribute(LN.O, 3)); g.setAttribute('aSide', new THREE.Float32BufferAttribute(LN.S, 2)); g.setIndex(LN.IX);
    const m = new THREE.Mesh(g, keep(placeLines())); m.frustumCulled = false; m.matrixAutoUpdate = false; m.renderOrder = 2; group.add(m);
    const dg = keep(new THREE.BufferGeometry()); dg.setAttribute('position', new THREE.Float32BufferAttribute(DC.P, 3)); dg.setAttribute('uv', new THREE.Float32BufferAttribute(DC.UV, 2)); dg.setAttribute('aCol', new THREE.Float32BufferAttribute(DC.C, 3)); dg.setIndex(DC.IX);
    const dm = new THREE.Mesh(dg, keep(placeDecal())); dm.frustumCulled = false; dm.matrixAutoUpdate = false; dm.renderOrder = 1; group.add(dm);
  }

  // ---------- cars, people ----------
  makeCars(city, rnd, keep, opts.trafficScale ?? 1, group);
  group.add(makePeople(city, rnd, keep, lean ? 110 : 220));
  const trafficGlow = makeTraffic(city, rnd, keep, lean ? 0.35 : 0.6); group.add(trafficGlow);
  group.add(makeGlows(glows, keep));

  // ---------- trains (from the sim's own boxes, so what you see is what you land on) ----------
  const train = makeTrain(city, keep); group.add(train.mesh);
  const whale = makeWhale(keep); group.add(whale);
  const wp = { x: 0, y: 0, z: 0, yaw: 0 };

  return {
    group,
    counts: { lines: LN.v / 4, decals: DC.v / 4 },
    update(t) { followLight(); train.update(); whaleAt(t, wp); whale.position.set(wp.x, wp.y, wp.z); whale.rotation.set(Math.sin(t * 0.2) * 0.05, wp.yaw, Math.sin(t * 0.33) * 0.04); trafficGlow.visible = shared.uNeon.value > 0.5; },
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

// ---------- cars: a body with a line to it, a glass house, arches over the wheels, lamps. Four kinds; no makes, no badges ----------
const GLASS = [0.2, 0.26, 0.32], TYRE = [0.05, 0.05, 0.06], HEAD = [1, 0.93, 0.72], TAIL = [1, 0.1, 0.08], TRIM = [0.62, 0.63, 0.66];
function carGeometry(kind) {
  const m = meshBuilder(), body = '#ffffff';
  // the skin over a side profile [z, y], from the tail over the roof to the nose; part and colour can change per panel
  const skin = (P, W, paint) => { for (let k = 0; k + 1 < P.length; k++) { const [z0, y0] = P[k], [z1, y1] = P[k + 1], p = paint ? paint(k) : null; if (p) m.set(...p); m.quad([-W, y0, z0], [W, y0, z0], [W, y1, z1], [-W, y1, z1]); } };
  const sides = (P, W) => { m.fan(P.map(([z, y]) => [W, y, z]).reverse(), [1, 0, 0]); m.fan(P.map(([z, y]) => [-W, y, z]), [-1, 0, 0]); };
  const wheels = (W, zs, r = 0.33) => { for (const z of zs) { m.set(TYRE, 2).box(-W + 0.02, 0.02, z - r * 0.8, W - 0.02, r * 1.55, z + r * 0.8, true);
    for (const s of [-1, 1]) { const x = s * (W + 0.012), arch = [], tyre = [], hub = []; for (let k = 0; k <= 6; k++) { const a = (k / 6) * Math.PI; arch.push([x, 0.36 + Math.sin(a) * (r + 0.13), z + Math.cos(a) * (r + 0.13) * s]); } for (let k = 0; k < 8; k++) { const a = (k / 8) * Math.PI * 2; tyre.push([x + s * 0.006, r + Math.sin(a) * r, z + Math.cos(a) * r * s]); hub.push([x + s * 0.012, r + Math.sin(a) * r * 0.55, z + Math.cos(a) * r * 0.55 * s]); }
      m.set([0.02, 0.02, 0.03], 2).fan(arch, [s, 0, 0]); m.set(TYRE, 2).fan(tyre, [s, 0, 0]); m.set(TRIM, 4).fan(hub, [s, 0, 0]); } } };
  const lamps = (W, zf, zr, yf, yr, tall = 0.16) => {
    for (const s of [-1, 1]) { m.set(HEAD, 3, 1).quad([s * W * 0.5, yf, zf], [s * W * 0.92, yf, zf], [s * W * 0.92, yf + tall, zf], [s * W * 0.5, yf + tall, zf], [0, 0, 1]); m.set(TAIL, 3, 1).quad([s * W * 0.92, yr, zr], [s * W * 0.45, yr, zr], [s * W * 0.45, yr + tall, zr], [s * W * 0.92, yr + tall, zr], [0, 0, -1]); }
    m.set([0.03, 0.03, 0.04], 2).quad([-W * 0.42, yf - 0.02, zf + 0.004], [W * 0.42, yf - 0.02, zf + 0.004], [W * 0.42, yf + tall, zf + 0.004], [-W * 0.42, yf + tall, zf + 0.004], [0, 0, 1]);
    m.set([0.8, 0.8, 0.74], 4).quad([W * 0.24, yr - 0.2, zr - 0.004], [-W * 0.24, yr - 0.2, zr - 0.004], [-W * 0.24, yr - 0.04, zr - 0.004], [W * 0.24, yr - 0.04, zr - 0.004], [0, 0, -1]);
  };
  if (kind === 0 || kind === 1) { // saloon; kind 1 is the same car working as a taxi
    const W = 0.86, P = [[-2.12, 0.34], [-2.17, 0.62], [-2.1, 0.92], [-1.5, 1.0], [0.85, 0.98], [1.9, 0.84], [2.15, 0.66], [2.12, 0.34]];
    m.set(body, 0); skin(P, W); sides(P, W);
    const cb = [[-1.42, 0.99], [-0.98, 1.43], [0.22, 1.45], [0.84, 0.98]], w0 = 0.8, w1 = 0.66; // the glass house leans in toward the roof
    m.set(GLASS, 1).quad([-w0, cb[0][1], cb[0][0]], [w0, cb[0][1], cb[0][0]], [w1, cb[1][1], cb[1][0]], [-w1, cb[1][1], cb[1][0]]);
    m.set(body, 0).quad([-w1, cb[1][1], cb[1][0]], [w1, cb[1][1], cb[1][0]], [w1, cb[2][1], cb[2][0]], [-w1, cb[2][1], cb[2][0]]);
    m.set(GLASS, 1).quad([-w1, cb[2][1], cb[2][0]], [w1, cb[2][1], cb[2][0]], [w0, cb[3][1], cb[3][0]], [-w0, cb[3][1], cb[3][0]]);
    for (const s of [-1, 1]) { const q = [[s * w0, cb[0][1], cb[0][0]], [s * w1, cb[1][1], cb[1][0]], [s * w1, cb[2][1], cb[2][0]], [s * w0, cb[3][1], cb[3][0]]]; m.set(GLASS, 1).fan(s > 0 ? q.reverse() : q); const px = (s * (w0 + w1)) / 2 + s * 0.012; m.set(body, 0).quad([px, 1.0, -0.42], [px, 1.0, -0.3], [px, 1.44, -0.34], [px, 1.44, -0.44], [s, 0, 0]); } // and a pillar between the doors
    wheels(W, [-1.32, 1.34]); lamps(W, 2.155, -2.175, 0.64, 0.7);
    if (kind === 1) { m.set([1, 0.78, 0.3], 3, 1).box(-0.26, 1.45, -0.5, 0.26, 1.62, -0.24); m.set([0.9, 0.9, 0.86], 4).quad([-W - 0.006, 0.62, -1.9], [-W - 0.006, 0.62, 1.9], [-W - 0.006, 0.7, 1.9], [-W - 0.006, 0.7, -1.9], [-1, 0, 0]).quad([W + 0.006, 0.62, 1.9], [W + 0.006, 0.62, -1.9], [W + 0.006, 0.7, -1.9], [W + 0.006, 0.7, 1.9], [1, 0, 0]); }
  } else if (kind === 2) { // a van: one tall box with a sloping screen
    const W = 0.9, P = [[-2.25, 0.36], [-2.3, 1.0], [-2.24, 1.86], [1.15, 1.86], [1.78, 1.26], [2.2, 1.0], [2.27, 0.6], [2.22, 0.36]];
    skin(P, W, (k) => (k === 3 ? [GLASS, 1] : [body, 0])); m.set(body, 0); sides(P, W);
    for (const s of [-1, 1]) { const x = s * (W + 0.008); for (const [a, b] of [[0.2, 1.12], [-1.0, 0.08]]) { const q = [[x, 1.22, a], [x, 1.22, b], [x, 1.72, b - (b > 1 ? 0.42 : 0)], [x, 1.72, a]]; m.set(GLASS, 1).fan(s > 0 ? q : q.reverse(), [s, 0, 0]); } }
    m.set(GLASS, 1).quad([W * 0.8, 1.2, -2.262], [-W * 0.8, 1.2, -2.262], [-W * 0.8, 1.7, -2.25], [W * 0.8, 1.7, -2.25], [0, 0, -1]);
    wheels(W, [-1.4, 1.42], 0.34); lamps(W, 2.265, -2.3, 0.66, 0.9, 0.2);
  } else { // a kei truck: a cab over the front wheels and a flat bed
    const W = 0.72, P = [[0.5, 0.4], [0.5, 1.78], [1.36, 1.78], [1.64, 1.14], [1.68, 0.4]];
    skin(P, W, (k) => (k === 2 ? [GLASS, 1] : [body, 0])); m.set(body, 0); sides(P, W);
    for (const s of [-1, 1]) { const x = s * (W + 0.008), q = [[x, 1.18, 0.66], [x, 1.18, 1.5], [x, 1.68, 1.28], [x, 1.68, 0.66]]; m.set(GLASS, 1).fan(s > 0 ? q.reverse() : q, [s, 0, 0]); }
    m.set(GLASS, 1).quad([W * 0.7, 1.25, 0.496], [-W * 0.7, 1.25, 0.496], [-W * 0.7, 1.66, 0.496], [W * 0.7, 1.66, 0.496], [0, 0, -1]);
    m.set(body, 0).box(-W, 0.62, -1.68, W, 0.98, 0.46, true); m.set([0.3, 0.3, 0.32], 2).quad([-W + 0.06, 0.985, -1.62], [-W + 0.06, 0.985, 0.4], [W - 0.06, 0.985, 0.4], [W - 0.06, 0.985, -1.62], [0, 1, 0]);
    m.set([0.5, 0.36, 0.2], 4).box(-0.5, 0.99, -1.4, 0.3, 1.4, -0.5); // something on the bed
    wheels(W, [-1.1, 1.12], 0.28); lamps(W, 1.685, -1.685, 0.6, 0.66, 0.14);
  }
  return m;
}
const CAR_HEAD = `attribute vec3 aStart; attribute vec2 aDir; attribute vec4 aMove; uniform float uKind;
  vec3 hue(float h) {
    vec3 c = vec3(0.8, 0.81, 0.82);
    if (h > 0.24) c = vec3(0.46, 0.48, 0.52);
    if (h > 0.44) c = vec3(0.05, 0.05, 0.07);
    if (h > 0.62) c = vec3(0.1, 0.16, 0.34);
    if (h > 0.76) c = vec3(0.42, 0.08, 0.1);
    if (h > 0.88) c = vec3(0.3, 0.37, 0.33);
    if (uKind > 0.5 && uKind < 1.5) { c = vec3(0.1, 0.3, 0.22); if (h > 0.5) c = vec3(0.06, 0.06, 0.08); if (h > 0.8) c = vec3(0.86, 0.6, 0.14); }
    if (uKind > 1.5) { c = vec3(0.8, 0.8, 0.77); if (h > 0.5) c = vec3(0.5, 0.52, 0.55); if (h > 0.78) c = vec3(0.4, 0.52, 0.62); }
    if (uKind > 2.5 && h > 0.6) c = vec3(0.5, 0.62, 0.52);
    return c;
  }`;
const CAR_MOVE = `float t = mod(aMove.z + uTime * aMove.y, aMove.x); vec2 f = aDir; mat3 rot = mat3(f.y, 0.0, -f.x, 0.0, 1.0, 0.0, f.x, 0.0, f.y);
    float ends = smoothstep(0.0, 10.0, t) * smoothstep(0.0, 10.0, aMove.x - t);
    p = rot * (p * ends) + aStart + vec3(f.x, 0.0, f.y) * t;`;
function makeCars(city, rnd, keep, scale, group) {
  const S = [[], [], [], []], Dd = [[], [], [], []], X = [[], [], [], []];
  for (const [sx, sz, dx, dz, len, w] of streams(city)) for (const lo of w >= 28 ? [2.4, 6.6] : [2.2, 5.4]) for (const sg of [1, -1]) {
    const n = Math.max(1, Math.round((len / 62) * scale)), sp = 7 + rnd() * 5, off = rnd() * len;
    for (let k = 0; k < n; k++) { const q = rnd(), kind = q < 0.5 ? 0 : q < 0.68 ? 1 : q < 0.88 ? 2 : 3; const ox = -dz * lo * -sg, oz = dx * lo * -sg; S[kind].push(sg > 0 ? sx + ox : sx + ox + dx * len, 0, sg > 0 ? sz + oz : sz + oz + dz * len); Dd[kind].push(dx * sg, dz * sg); X[kind].push(len, sp, off + ((k + rnd() * 0.5) * len) / n, rnd()); }
  }
  for (let kind = 0; kind < 4; kind++) {
    const src = keep(carGeometry(kind).geometry()), g = keep(new THREE.InstancedBufferGeometry()); g.index = src.index; for (const k of ['position', 'normal', 'aCol', 'aEm', 'aId']) g.setAttribute(k, src.getAttribute(k));
    STREAM_ATTR(g, S[kind], Dd[kind], X[kind]); g.instanceCount = X[kind].length / 4;
    const mat = keep(placeCar({ head: CAR_HEAD, vert: `${CAR_MOVE} n = rot * n; if (aId < 0.5) vC = hue(aMove.w);` })); mat.uniforms.uKind = { value: kind };
    const m = new THREE.Mesh(g, mat); m.frustumCulled = false; group.add(m);
  }
  // what their lamps do to the road: a long warm pool ahead, a red smear behind
  const P = [], UV = [], C = [], IX = [];
  const q = (x0, z0, x1, z1, c) => { const v = P.length / 3; P.push(x0, 0.06, z0, x1, 0.06, z0, x1, 0.06, z1, x0, 0.06, z1); UV.push(0, 0, 1, 0, 1, 1, 0, 1); for (let k = 0; k < 4; k++) C.push(...c); IX.push(v, v + 1, v + 2, v, v + 2, v + 3); };
  q(-2.2, 0.6, 2.2, 13, [0.42, 0.37, 0.26]); q(-1.7, -7, 1.7, -0.4, [0.5, 0.04, 0.03]);
  const g = keep(new THREE.InstancedBufferGeometry()); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(UV, 2)); g.setAttribute('aCol', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(IX);
  STREAM_ATTR(g, S.flat(), Dd.flat(), X.flat()); g.instanceCount = X.flat().length / 4;
  const m = new THREE.Mesh(g, keep(placeDecal({ wet: true, head: 'attribute vec3 aStart; attribute vec2 aDir; attribute vec4 aMove;', vert: CAR_MOVE }))); m.frustumCulled = false; m.renderOrder = 1; group.add(m);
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
  const m = new THREE.Points(g, keep(placeHalo()));
  m.frustumCulled = false; m.renderOrder = 3; return m;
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
