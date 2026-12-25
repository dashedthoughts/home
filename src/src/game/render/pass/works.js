// What people built up here: rails, gutters, walls, lamps, mirrors, the gallery, three tunnels, the dam, and the few things worth stopping for.
import * as THREE from 'three';
import { main, map, branches, paths, sample, SCENE, WALL, TUNNELS, HOUSES } from '../../track/circuit.js';
import { box, mat, beam, cyl, quad, rgb, panel, structBatch, signBatch } from '../batch.js';
import { glowMaterial, yardMaterial } from '../lib.js';
import { solidMaterial, fallMaterial, shine } from './skin.js';
import { makeSigns, boardMaterial } from './signs.js';
import { lamps, lightAt } from './lamps.js';
import { open } from './ground.js';
import { buildYard } from './yard.js';

const CONC = [0.15, 0.147, 0.138], OLD = [0.1, 0.098, 0.088], DARK = [0.03, 0.03, 0.032], RAIL = [0.34, 0.345, 0.34], POST = [0.16, 0.16, 0.155], RED = [0.42, 0.055, 0.022], WOOD = [0.085, 0.055, 0.035], ORANGE = [0.75, 0.28, 0.04], STONE = [0.13, 0.13, 0.125], WHITE = [0.6, 0.6, 0.56];
export const frame = (path, s) => { const o = sample(path, path.closed ? ((s % path.L) + path.L) % path.L : s, {}), c = Math.cos(o.h), n = Math.sin(o.h), t = Math.sin(o.cam); return { ...o, at: (x, y = 0, f = 0) => [o.x + c * x + n * f, o.y - t * x + y + o.g * f, o.z + n * x - c * f] }; };

export function* buildWorks({ add, addStatic, land, ticks, atlas, G, air, lights, lite, phone }) {
  const B = structBatch(), chain = structBatch(), P = structBatch(), T = signBatch(), sign = makeSigns(), uv = sign.uv, { at } = map, S = SCENE, mid = (p) => (p.s0 + p.s1) / 2, L = main.L, list = lamps();
  const board = (cell, p, w, h, face, extra = 0) => { const l = lightAt(p[0], p[1], p[2]).e; panel(T.at(p[0], p[2]), uv[cell], p[0], p[1], p[2], w, h, face, 0.02 + extra + l * 0.9); };
  // ---- both edges of every road: a rail where the ground falls away, a low mossy wall and a gutter where it rises
  const dam = S.dam, inn = (s, [a, b], m = 0) => s > a - m && s < b + m, still = [...S.pads.map((p) => p)];
  for (const path of paths) {
    const st = Math.max(1, Math.round(4 / path.ds)); let fa = null;
    for (const side of [-1, 1]) {
      const n = Math.floor(path.n / st), fall = new Float32Array(n + 1), at0 = (o, e, y, f = 0) => o.at(side * ((side < 0 ? o.wl : o.wr) + e), y, f); // how far the ground lies above the road five metres out
      for (let i = 0; i <= n; i++) { const o = frame(path, Math.min(path.L, i * st * path.ds)), p = at0(o, 5, 0); fall[i] = land.at(p[0], p[2]) - o.y; }
      for (let i = 0; i < n; i++) {
        if (i % 16 === 0) yield; const s = i * st * path.ds, s1 = Math.min(path.L, (i + 1) * st * path.ds), a = frame(path, s), b = frame(path, s1), wa = side < 0 ? a.wl : a.wr, wb = side < 0 ? b.wl : b.wr;
        if (!open(path, s) || !open(path, s1) || (path.closed && (inn(s, S.gallery, -3) || inn(s, [dam.from, dam.to])))) continue;
        if (path.tube && (path.tube[0] > path.L / 2 ? s > path.mouth - 5 : s < path.mouth + 5)) continue;
        if (path === main && HOUSES.some((h) => h.side === side && Math.abs((s + s1) / 2 - h.s) < 6.2)) continue; // the door of a safe house
        if (path === main && Math.abs(wa - wb) > 2) continue;                                   // the mouth of a side road
        if (path === main) { const lay = Math.abs(s - S.lay.s) < S.lay.half + 2 && side < 0; if (lay) continue; } // the lay-by has a wall of its own
        if ([a, b].some((o) => { const p = at0(o, 0.7, 0); return land.other(p[0], p[2], paths.indexOf(path)) < 0.6; })) continue; // on another road's asphalt (where a side road ends, the lap's own edge runs on 0.7 m inside this wall)
        let m = 0; for (let k = -3; k <= 3; k++) m += fall[Math.max(0, Math.min(n, i + k))]; const c = B.at(a.x, a.z), up = m / 7 > 0.6, flip = (f) => (side < 0 ? f : [f[1], f[0], f[3], f[2]]), q4 = (e0, y0, e1, y1, col) => quad(c, ...flip([at0(a, e0, y0), at0(b, e0, y0), at0(b, e1, y1), at0(a, e1, y1)]), col);
        if (up) { q4(WALL - 0.1, -0.05, WALL, 0.52, OLD); q4(WALL, 0.52, WALL + 0.3, 0.55, CONC); q4(WALL + 0.3, 0.55, WALL + 0.34, -0.2, OLD); if (i % 3 === 0) { const g = at0(a, 0.24, 0.035); box(c, mat(g[0], g[1], g[2], 0.42, 0.03, 0.9, a.h), DARK); } }
        else {
          if (path.closed || path.tube) { q4(WALL + 0.06, 0.42, WALL, 0.52, RAIL); q4(WALL, 0.52, WALL + 0.08, 0.6, RAIL); q4(WALL + 0.08, 0.6, WALL, 0.68, RAIL); q4(WALL, 0.68, WALL + 0.06, 0.78, RAIL); }
          else beam(c, ...at0(a, WALL, 0.62), ...at0(b, WALL, 0.62), 0.09, WOOD); // a track has a log rail
          beam(c, ...at0(a, WALL + 0.16, -0.7), ...at0(a, WALL + 0.16, 0.74), 0.13, path.closed || path.tube ? POST : WOOD);
        }
        if (i % 3 === 1) { const r = at0(a, WALL - (up ? 0.02 : 0.05), up ? 0.4 : 0.6); box(c, mat(r[0], r[1], r[2], 0.05, 0.11, 0.16, a.h), side < 0 ? [0.6, 0.3, 0.03] : [0.55, 0.55, 0.5], -1); }
      }
    }
  }
  void still; yield;
  // ---- lamps: a square post, one arm, one head. Under a roof, a box on the ceiling
  const heads = [], steel = [0.09, 0.092, 0.095];
  for (const l of list) {
    if (l.dim) continue; const b = B.at(l.x, l.z), glow = l.c.map((v) => v * 0.9);
    if (!l.roof) { beam(b, ...l.base, ...l.top, 0.15, steel); beam(b, ...l.top, l.x, l.y + 0.18, l.z, 0.09, steel); box(b, mat(l.x, l.y + 0.1, l.z, 0.95, 0.12, 0.34, l.dir), steel); box(b, mat(l.x, l.y, l.z, 0.82, 0.05, 0.26, l.dir), glow, 0.7); }
    else { box(b, mat(l.x, l.y + 0.12, l.z, 0.28, 0.14, 1.3, l.dir), steel); box(b, mat(l.x, l.y + 0.02, l.z, 0.2, 0.05, 1.2, l.dir), glow, 0.6); }
    heads.push([l.x, l.y - 0.05, l.z, l.c, l.roof ? 1.7 : 4.4 * l.k]); air.add(l.x, l.y - 1, l.z, l.roof ? 13 : 19, l.c, 0.34 * l.k);
  }
  for (const l of list) if (l.dim) air.add(l.x, l.y, l.z, 10, l.c, 0.25 * l.k);
  // ---- red bars across the road where you should be braking, from either side, and the mirrors and arrows at the bend itself
  const bar = (s, w, col, len = 0.42) => { const a = frame(main, s), b = frame(main, s + len), lo = -a.wl * w, hi = a.wr * w; quad(P.at(a.x, a.z), a.at(lo, 0.02), a.at(hi, 0.02), b.at(hi, 0.02), b.at(lo, 0.02), col); };
  for (const q of S.bars) for (let i = 0; i < 6; i++) bar(q.s - i * (2.6 + i * 0.5), 0.86, [0.3, 0.035, 0.022]);
  for (let i = 0; i < 2; i++) for (let k = 0; k < 14; k++) { const a = frame(main, i * 0.6), b = frame(main, i * 0.6 + 0.6), w = (a.wl + a.wr) / 14, x = -a.wl + k * w; if ((i + k) % 2) quad(P.at(a.x, a.z), a.at(x, 0.022), a.at(x + w, 0.022), b.at(x + w, 0.022), b.at(x, 0.022), [0.5, 0.49, 0.46]); }
  for (const q of S.mirrors) {
    const o = frame(main, q.s), sd = q.side, e = (sd < 0 ? o.wl : o.wr) + 1.35, b = B.at(o.x, o.z), p = o.at(sd * e, 2.7), toRoad = o.h + (sd < 0 ? Math.PI / 2 : -Math.PI / 2); beam(b, ...o.at(sd * e, -0.8), ...o.at(sd * e, 3.3), 0.09, ORANGE);
    for (const turn of [-0.62, 0.62]) { const h = toRoad + turn, dx = Math.sin(h), dz = -Math.cos(h), rx = Math.cos(h), rz = Math.sin(h), R = 0.46, C = [p[0] + dx * 0.16, p[1] + 0.2, p[2] + dz * 0.16];
      for (const [r, col, gl, off] of [[R + 0.07, ORANGE, 0, 0], [R, [0.17, 0.2, 0.24], -1, 0.03]]) for (let i = 0; i < 12; i++) { const a0 = (i / 12) * 6.2832, a1 = ((i + 1) / 12) * 6.2832, pt = (a) => [C[0] + rx * Math.cos(a) * r + dx * off, C[1] + Math.sin(a) * r, C[2] + rz * Math.cos(a) * r + dz * off], c0 = [C[0] + dx * off, C[1], C[2] + dz * off]; quad(b, c0, pt(a0), pt(a1), c0, col, gl); } }
  }
  for (const c of map.corners) if (c.R < 30) { const p = main.pieces.find((q) => q.s0 <= c.mid && q.s1 >= c.mid), sd = -c.dir, m = c.R < 22 ? 4 : 5; for (let i = 0; i < m; i++) { const s = p.s0 + (p.s1 - p.s0) * ((i + 0.6) / (m + 0.2)), o = frame(main, s), x = sd * ((sd < 0 ? o.wl : o.wr) + 1.0), q = o.at(x, 1.35); if ((sd < 0 ? o.wl - o.bl : o.wr - o.br) > 0.4) continue; board(c.dir > 0 ? 'chevR' : 'chevL', q, 0.95, 0.95, o.h - c.dir * 0.75); beam(B.at(q[0], q[2]), ...o.at(x, -0.7, 0.06), ...o.at(x, 0.95, 0.06), 0.07, POST); } }
  // signs on posts: which cell, where, how large, how high, which side, read by whom
  const posted = (cell, s, side, w, h, y = 2.2, back = false, e = 1.5) => { const o = frame(main, s), x = side * ((side < 0 ? o.wl : o.wr) + e), p = o.at(x, y); board(cell, p, w, h, o.h + (back ? Math.PI : 0)); beam(B.at(p[0], p[2]), ...o.at(x, -0.8, back ? -0.06 : 0.06), ...o.at(x, y + h / 2, back ? -0.06 : 0.06), 0.08, POST); };
  for (const s of S.wide) posted('wide', s - (HOUSES.some((h) => Math.abs(h.s - s + 26) < 12) ? 46 : 26), 1, 0.8, 1.05, 2.1);
  for (const q of S.bars) if (!inn(q.s - 62, S.spur, 20) && !inn(q.s - 62, S.gallery, 6)) posted('bend', q.s - 62, q.dir > 0 ? 1 : -1, 1.05, 1.05, 2.2);
  posted('horn', at.blind.s0 - 46, 1, 0.85, 0.85, 2.2);
  branches.forEach((b) => { for (const [s, f] of [[b.s0, 1.4], [b.s1, -1.4]]) { const q = frame(main, s), x = b.side * ((b.side < 0 ? q.bl : q.br) + 0.9); cyl(B.at(q.x, q.z), ...q.at(x, -0.1, f), 0.42, 0.42, 1.05, 10, [0.6, 0.42, 0.03]); } posted(b.id, b.s0 - 42, b.side, 2.5, 0.88, 1.9, false, 2.1); });
  yield;
  // ---- the gallery: a roof hung on the cliff, held up on the open side by pillars you see the city through
  { const [a0, a1] = S.gallery, n = Math.round((a1 - a0) / 4.6), H = 5.5;
    for (let i = 0; i < n; i++) {
      const a = frame(main, a0 + ((a1 - a0) * i) / n), b = frame(main, a0 + ((a1 - a0) * (i + 1)) / n), c = B.at(a.x, a.z), l = (o) => -(o.wl + 1.5), r = (o) => o.wr + 4.6, q = (x0, y0, x1, y1, col) => quad(c, a.at(x0(a), y0), b.at(x0(b), y0), b.at(x1(b), y1), a.at(x1(a), y1), col), k = (v) => (o) => v(o), w = (o) => o.wr + WALL + 0.05;
      q(l, H, r, H + 0.15, CONC); q(l, H + 0.9, r, H + 1.7, OLD); q(k((o) => l(o) - 0.02), H - 0.25, k((o) => l(o) - 0.02), H + 0.95, CONC); q(k((o) => l(o) + 0.55), H, k((o) => l(o) + 0.55), H - 0.42, CONC); q(k((o) => l(o) - 0.02), H - 0.42, k((o) => l(o) + 0.55), H - 0.42, OLD);
      q(w, -0.1, w, 1.05, OLD); q(w, 1.05, k((o) => w(o) + 0.02), H + 0.1, CONC);
      if (i % 2 === 0) { const g = a.at(w(a) - 0.02, 2.7); box(c, mat(...g, 0.05, 5.4, 0.12, a.h), DARK); }
      const p = a.at(-(a.wl + 1.18), H / 2 - 0.4); box(c, mat(...p, 0.5, H + 0.8, 0.72, a.h), CONC); const f = a.at(-(a.wl + 0.92), 0.7); box(c, mat(f[0], f[1], f[2], 0.04, 0.5, 0.5, a.h), i % 2 ? [0.55, 0.4, 0.03] : DARK);
      const ra = a.at(-(a.wl + WALL), 0.62), rb = b.at(-(b.wl + WALL), 0.62); beam(c, ...ra, ...rb, 0.2, RAIL); beam(c, ra[0], ra[1] + 0.34, ra[2], rb[0], rb[1] + 0.34, rb[2], 0.09, RAIL); if (i % 12 === 0) yield;
    }
    for (const [s, d] of [[a0, -1], [a1, 1]]) { const o = frame(main, s), b = B.at(o.x, o.z), c = (o.wr + 4.6 - o.wl - 1.5) / 2; box(b, mat(...o.at(c, H + 0.6, d * 0.3), o.wl + o.wr + 6.4, 1.75, 0.8, o.h), CONC); box(b, mat(...o.at(-(o.wl + 1.18), H / 2 - 0.4, d * 0.2), 0.8, H + 0.8, 1, o.h), CONC); } }
  // ---- tunnels: a lining pulled along the road, and a wall round each mouth to hold the hill back
  const bored = function* (path, s0, s1, prof, cols, rough = 0) {
    const n = Math.ceil((s1 - s0) / (rough ? 3 : 2.5)), ring = (i) => { const s = s0 + ((s1 - s0) * i) / n, o = frame(path, s); return prof(o).map(([x, y], k, all) => { const j = rough && k && k < all.length - 1 && i && i < n ? rough : 0, t = Math.sin(i * 12.9 + k * 78.2) * 43758.5, u = (t - Math.floor(t)) * j; return o.at(x + Math.sign(x) * u, y + u); }); };
    let a = ring(0); for (let i = 1; i <= n; i++) { const b = ring(i), c = B.at(a[0][0], a[0][2]); for (let k = 1; k < a.length; k++) quad(c, a[k - 1], b[k - 1], b[k], a[k], cols[Math.min(k, a.length - k) - 1] || cols[cols.length - 1]); a = b; if (i % 10 === 0) yield; }
  };
  const mouth = (path, s, dir, prof, col, { w = 8, h = 9.6, cell = null, trim = CONC } = {}) => { // dir: the way you drive in
    const o = frame(path, s), b = B.at(o.x, o.z), pts = prof(o), free = (sd, x) => { let e = w; for (let k = 1; k <= w; k++) { const p = o.at(sd * (x + k), 0, -dir * 0.7); if (land.other(p[0], p[2], paths.indexOf(path)) < 1.4) { e = k - 1; break; } } return Math.max(0.5, e); }, W0 = Math.abs(pts[0][0]) + free(-1, Math.abs(pts[0][0])), W1 = pts[pts.length - 1][0] + free(1, pts[pts.length - 1][0]), n = pts.length;
    const outer = pts.map(([x], k) => { const t = k / (n - 1); return t < 0.2 ? [-W0, (t / 0.2) * h] : t > 0.8 ? [W1, ((1 - t) / 0.2) * h] : [-W0 + ((t - 0.2) / 0.6) * (W0 + W1), h]; }); outer[0][1] = outer[n - 1][1] = -2;
    for (let k = 1; k < n; k++) { quad(b, o.at(pts[k - 1][0], pts[k - 1][1], -dir * 0.7), o.at(pts[k][0], pts[k][1], -dir * 0.7), o.at(outer[k][0], outer[k][1], -dir * 0.7), o.at(outer[k - 1][0], outer[k - 1][1], -dir * 0.7), col); quad(b, o.at(...pts[k - 1], -dir * 0.7), o.at(...pts[k], -dir * 0.7), o.at(...pts[k], dir * 0.12), o.at(...pts[k - 1], dir * 0.12), trim);
      const g = (q, f, z) => o.at(q[0] * f, q[1] * f + 0.02, -dir * z); quad(b, g(pts[k - 1], 1, 0.82), g(pts[k], 1, 0.82), g(pts[k], 1.09, 0.82), g(pts[k - 1], 1.09, 0.82), trim); }
    box(b, mat(...o.at((W1 - W0) / 2, h + 0.15, -dir * 0.4), W0 + W1 + 0.5, 0.5, 1.5, o.h), trim); if (cell) { const top = Math.max(...pts.map((q) => q[1])); board(cell, o.at(0, top + 1.25, -dir * 0.86), 5, 1.03, dir > 0 ? o.h : o.h + Math.PI, 0.02); }
  };
  const arch = (o) => { const l = o.wl + WALL, r = o.wr + WALL; return [[-l, -0.1], [-l - 0.1, 2.3], [-l * 0.9, 4.1], [-l * 0.62, 5.3], [0, 5.9], [r * 0.62, 5.3], [r * 0.9, 4.1], [r + 0.1, 2.3], [r, -0.1]]; }, low = (o) => { const l = o.wl + WALL, r = o.wr + WALL; return [[-l, -0.1], [-l - 0.05, 1.9], [-l * 0.78, 3.5], [0, 4.5], [r * 0.78, 3.5], [r + 0.05, 1.9], [r, -0.1]]; };
  const spur = TUNNELS.find((t) => t[0] === S.spur[0]) || S.spur; yield* bored(main, spur[0], spur[1], arch, [OLD, CONC, OLD, [0.07, 0.067, 0.06]]); mouth(main, spur[0], 1, arch, OLD, { cell: 'spur', w: 9 }); mouth(main, spur[1], -1, arch, OLD, { cell: 'spur', w: 9 });
  for (const b of branches) for (const [a0, a1] of b.path.TUN || []) { yield* bored(b.path, a0, a1, low, [[0.06, 0.052, 0.042], [0.075, 0.062, 0.05], [0.05, 0.043, 0.036]], 0.42); mouth(b.path, a0, 1, low, [0.095, 0.07, 0.055], { w: 6.5, h: 7.4, trim: STONE }); mouth(b.path, a1, -1, low, [0.095, 0.07, 0.055], { w: 6.5, h: 7.4, trim: STONE }); }
  yield;
  // ---- the dam: the road runs along the top of it. Water on one hand, sixty metres of nothing on the other
  { const n = Math.round((dam.to - dam.from + 24) / 7), y0 = dam.foot, fr = (i) => frame(main, dam.from - 12 + (i * (dam.to - dam.from + 24)) / n); let a = fr(0);
    for (let i = 1; i <= n; i++) { const b = fr(i), c = B.at(a.x, a.z), l = (o, e, y) => { const p = o.at(-(o.wl + e), 0); return [p[0], y, p[2]]; }, r = (o, e, y) => { const p = o.at(o.wr + e, 0); return [p[0], y, p[2]]; }, H = a.y - y0, q = (p0, p1, p2, p3, col) => quad(c, p0, p1, p2, p3, col);
      let last = [1.7, a.y - 1.6]; for (const t of [0.12, 0.3, 0.55, 1]) { const e = 1.7 + H * t * (0.25 + 0.5 * t), y = a.y - 1.6 - H * t; q(l(a, last[0], last[1]), l(b, last[0], last[1]), l(b, e, y), l(a, e, y), [CONC, OLD, CONC, OLD][(i + (t * 10 | 0)) % 4].map((v) => v * 0.9)); last = [e, y]; }
      q(l(a, 0.5, a.y - 0.1), l(b, 0.5, b.y - 0.1), l(b, 1.9, b.y - 0.1), l(a, 1.9, a.y - 0.1), CONC); q(l(a, 1.9, a.y - 0.1), l(b, 1.9, b.y - 0.1), l(b, 1.7, b.y - 1.6), l(a, 1.7, a.y - 1.6), CONC); q(r(a, 0.5, a.y - 0.1), r(b, 0.5, b.y - 0.1), r(b, 1.9, b.y - 0.1), r(a, 1.9, a.y - 0.1), CONC); q(r(a, 1.9, a.y - 0.1), r(b, 1.9, b.y - 0.1), r(b, 2, a.y - 14), r(a, 2, a.y - 14), OLD);
      if (i > 2 && i < n - 1) for (const sd of [-1, 1]) { const e = WALL + 0.2, m = frame(main, dam.from - 12 + ((i - 0.5) * (dam.to - dam.from + 24)) / n), x = sd * ((sd < 0 ? m.wl : m.wr) + e); box(c, mat(...m.at(x, 0.42), 0.32, 0.95, 6.2, m.h), CONC); box(c, mat(...m.at(x, 0.96), 0.44, 0.13, 6.4, m.h), STONE); box(c, mat(...a.at(sd * ((sd < 0 ? a.wl : a.wr) + e), 0.55), 0.5, 1.3, 0.5, a.h), CONC); }
      if (i % 4 === 2) { for (let k = 0; k < 6; k++) { const t0 = k / 6, t1 = (k + 1) / 6, pt = (t) => { const e = 1.9 + H * t * (0.25 + 0.5 * t); return l(a, e + 0.5, a.y - 1.4 - H * t); }; beam(c, ...pt(t0), ...pt(t1), 0.9, CONC); } }
      a = b; if (i % 8 === 0) yield; }
    // the gate house, halfway: one window lit, and nobody at it
    const o = frame(main, mid(at.dam)), x = o.wr + 5.2, b = B.at(o.x, o.z); box(b, mat(...o.at(x, 1.7), 6.4, 4, 7, o.h), CONC); box(b, mat(...o.at(x, 3.9), 7.2, 0.35, 7.8, o.h), OLD); box(b, mat(...o.at(x, -8), 6.4, 16, 7, o.h), OLD); box(b, mat(...o.at(x - 3.22, 2.1, 1.4), 0.06, 1, 1.4, o.h), rgb('#ffcf87', 0.6), 0.25); box(b, mat(...o.at(x - 3.22, 1.2, -1.5), 0.06, 2.1, 0.95, o.h), [0.05, 0.07, 0.075]);
    beam(b, ...o.at(x + 1, 4), ...o.at(x + 1, 10.5), 0.12, POST); const top = o.at(x + 1, 10.7); lights.push([top[0], top[1], top[2], 1]); }
  // ---- the shrine gate over the start: two posts, two beams, one plaque, two stone lanterns with a light in them
  { const o = frame(main, 6), b = B.at(o.x, o.z), w = Math.max(o.wl, o.wr) + 1.45, H = 6.9; for (const k of [-1, 1]) { const p = o.at(k * w, -0.5), q = o.at(k * (w - 0.34), H); for (let i = 0; i < 10; i++) { const a0 = (i / 10) * 6.2832, a1 = ((i + 1) / 10) * 6.2832, f = (c, r, a) => [c[0] + Math.cos(a) * r, c[1], c[2] + Math.sin(a) * r]; quad(b, f(p, 0.37, a1), f(p, 0.37, a0), f(q, 0.31, a0), f(q, 0.31, a1), RED); } cyl(b, p[0], p[1], p[2], 0.52, 0.48, 1.15, 10, DARK);
      const g = o.at(k * (w + 1.5), 0, -0.6); cyl(b, g[0], g[1] - 0.6, g[2], 0.36, 0.3, 0.8, 6, STONE); cyl(b, g[0], g[1] + 0.2, g[2], 0.13, 0.13, 0.85, 6, STONE); box(b, mat(g[0], g[1] + 1.4, g[2], 0.62, 0.62, 0.62, o.h), STONE); box(b, mat(g[0], g[1] + 1.4, g[2], 0.66, 0.36, 0.3, o.h), rgb('#ff9a4a', 0.9), 0.4); box(b, mat(g[0], g[1] + 1.4, g[2], 0.3, 0.36, 0.66, o.h), rgb('#ff9a4a', 0.9), 0.4); cyl(b, g[0], g[1] + 1.7, g[2], 0.62, 0.08, 0.42, 4, STONE); heads.push([g[0], g[1] + 1.4, g[2], [1, 0.45, 0.16], 1.6]); }
    const lift = (x) => 0.035 * Math.max(0, Math.abs(x) - w * 0.55) ** 2, span = (y, hh, t, over, col) => { const n = 10, W = w + over; for (let i = 0; i < n; i++) { const x0 = -W + (2 * W * i) / n, x1 = x0 + (2 * W) / n, c = (x0 + x1) / 2, a = Math.atan2(lift(x1) - lift(x0), x1 - x0); box(b, mat(...o.at(c, y + (lift(x0) + lift(x1)) / 2), (x1 - x0) * 1.03, hh, t, o.h, 0, a), col); } };
    span(H + 0.28, 0.42, 0.62, 1.25, RED); span(H + 0.56, 0.16, 0.86, 1.5, DARK); box(b, mat(...o.at(0, H - 1.05), w * 2 + 1.1, 0.4, 0.34, o.h), RED); box(b, mat(...o.at(0, H - 0.42), 0.85, 1.25, 0.2, o.h), DARK); for (const back of [0, 1]) board('plaque', o.at(0, H - 0.42, back ? 0.13 : -0.13), 0.74, 1.14, o.h + (back ? Math.PI : 0), 0.05); }
  buildYard({ B, P, add, heads });
  // ---- the tea house, shut for the night: a deep roof, boarded front, a bench, a row of lanterns nobody lit
  { const s = mid(at.teahouse), o = frame(main, s), b = B.at(o.x, o.z), X = o.wr + 8.2, fr = X - 3, rd = [0.05, 0.052, 0.055]; const at1 = (u, y, f) => o.at(u, y - o.g * f, f);
    box(b, mat(...at1(X, 1.5, 0), 6, 3.4, 11, o.h), WOOD); for (const sd of [-1, 1]) { const p = (u, y, f) => at1(X + u, y, f); quad(b, p(sd * 4.6, 2.75, -6.6), p(sd * 4.6, 2.75, 6.6), p(0, 5.3, 6.1), p(0, 5.3, -6.1), rd); quad(b, p(sd * 4.6, 2.62, -6.6), p(sd * 4.6, 2.62, 6.6), p(0, 5.1, 6.1), p(0, 5.1, -6.1), WOOD); for (let i = 0; i <= 12; i++) beam(b, ...p(sd * 4.6, 2.86, -6.4 + i * 1.066), ...p(0, 5.38, -6.4 + i * 1.066), 0.09, DARK); quad(b, p(-3, 3.1, sd * 5.5), p(3, 3.1, sd * 5.5), p(0, 4.9, sd * 5.5), p(0, 4.9, sd * 5.5), [0.14, 0.125, 0.1]); }
    box(b, mat(...at1(X, 5.4, 0), 0.5, 0.36, 12.6, o.h), DARK); const face = o.h + Math.PI / 2; board('shutters', at1(fr - 0.04, 1.35, 0), 8.6, 2.5, face, 0.01); board('tea', at1(fr - 0.75, 3.05, 1.6), 3, 0.84, face, 0.02);
    for (const f of [-4.6, 4.6]) beam(b, ...at1(fr - 1.2, -0.1, f), ...at1(fr - 1.2, 2.9, f), 0.16, WOOD); for (const f of [-2.8, 1.2]) { box(b, mat(...at1(fr - 1.6, 0.42, f), 0.5, 0.07, 2.2, o.h), RED); for (const g of [-0.9, 0.9]) box(b, mat(...at1(fr - 1.6, 0.18, f + g), 0.4, 0.42, 0.08, o.h), WOOD); }
    for (let i = 0; i < 5; i++) { const p = at1(fr - 1.15, 2.32, -3.6 + i * 1.8); cyl(b, p[0], p[1] - 0.24, p[2], 0.15, 0.15, 0.46, 8, [0.36, 0.06, 0.035]); } }
  // ---- the falls: a thread of white water down the rock on the outside of a bend in the valley, where your lamps find it first, over the road's edge into a basin and away under the bridge
  if (S.falls) { const o = frame(main, S.falls), b = B.at(o.x, o.z), e = o.wr + 1.6, V = [], K = [], I = [], n = 16; let last = null;
    for (let i = 0; i <= n; i++) { const x = e + 0.9 + i * 0.75, p = o.at(x, 0), y = i ? land.at(p[0], p[2]) + 0.45 : o.y + 0.25, w = 1.3 + 0.9 * Math.sin(i * 2.1) ** 2 + (i < 3 ? 0.7 : 0), L = last ? last.l + Math.hypot(0.75, y - last.y) : 0; last = { y, l: L }; for (const u of [-1, 1]) { const q = o.at(x, 0, u * w + 0.5 * Math.sin(i * 0.9)); V.push(q[0], y, q[2]); K.push(u, L); } if (i) { const k = i * 2; I.push(k - 2, k - 1, k, k, k - 1, k + 1); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(V, 3)); g.setAttribute('aK', new THREE.Float32BufferAttribute(K, 2)); g.setIndex(I); add(new THREE.Mesh(g, fallMaterial()), { mirror: false }).name = 'falls';
    for (const [x, f, w, l] of [[e + 0.2, 0, 0.5, 5], [e + 1.6, 2.4, 3, 0.5], [e + 1.6, -2.4, 3, 0.5]]) box(b, mat(...o.at(x, 0.1, f), w, 1, l, o.h), STONE); const q = [[e, -2.3], [e + 3, -2.3], [e + 3, 2.3], [e, 2.3]].map(([x, f]) => o.at(x, 0.3, f)); quad(b, ...q, [0.05, 0.07, 0.08]);
    for (const sd of [-1, 1]) for (let i = -3; i < 3; i++) { const m = frame(main, S.falls + 2 + i * 4), x = sd * ((sd < 0 ? m.wl : m.wr) + WALL + 0.35); if (sd > 0 && i > -3 && i < 2) continue; box(B.at(m.x, m.z), mat(...m.at(x, 0.35), 0.36, 1.15, 4.05, m.h), STONE); box(B.at(m.x, m.z), mat(...m.at(x, 0.98), 0.5, 0.14, 4.1, m.h), CONC); } }
  // ---- one vending machine, and it works
  { const o = frame(main, at.vend.s0 + 24), x = o.wr + 1.75, b = B.at(o.x, o.z), p = o.at(x, 0.98); box(b, mat(...p, 0.78, 1.92, 1.08, o.h), [0.3, 0.32, 0.34]); const f = o.at(x - 0.41, 1.02); if (atlas.uv.vend0) panel(G.at(f[0], f[2]), atlas.uv.vend0, f[0], f[1], f[2], 1.0, 1.78, o.h + Math.PI / 2, 1.5); heads.push([f[0], f[1] + 0.2, f[2], [0.75, 0.9, 1], 3.4]); box(b, mat(...o.at(x, 0.4, 1.1), 0.4, 0.85, 0.42, o.h), [0.05, 0.12, 0.2]); }
  // ---- the lay-by at the top: room for a few cars, a low wall, a coin telescope, and the whole plain
  { const Y = S.lay, o = frame(main, Y.s), b = B.at(o.x, o.z), e0 = o.wl + 0.5, e1 = o.wl + 11; const V = [], I = [], n = 12; for (let i = 0; i <= n; i++) { const q = frame(main, Y.s - Y.half - 4 + ((Y.half * 2 + 8) * i) / n), k = i * 2; V.push(...q.at(-(q.wl - 0.05), 0.004), ...((c) => [c[0], q.y - 0.02, c[2]])(q.at(-(o.wl + 11.2))));  if (i) I.push(k - 2, k, k - 1, k - 1, k, k + 1); } // the asphalt of the road goes on to the wall
    { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(V, 3)); g.setIndex(I); const M = yardMaterial(); M.side = THREE.DoubleSide; const deck = new THREE.Mesh(g, M); deck.matrixAutoUpdate = false; deck.name = 'lay-by'; add(deck, { mirror: false }); }
    const p = (u, f, y) => { const q = o.at(-u, y, f); return q; }; const wall = (u0, f0, u1, f1) => { const n = Math.ceil(Math.hypot(u1 - u0, f1 - f0) / 2.4); for (let i = 0; i < n; i++) { const t = (i + 0.5) / n, q = p(u0 + (u1 - u0) * t, f0 + (f1 - f0) * t, 0.18), h = o.h + Math.atan2(-(u1 - u0), f1 - f0); box(b, mat(...q, 0.44, 0.95 + 0.05 * (i % 3), Math.hypot(u1 - u0, f1 - f0) / n + 0.02, h), STONE); } };
    wall(e1, -Y.half - 3, e1, Y.half + 3); wall(e0 + 1.4, -Y.half - 4, e1, -Y.half - 3); wall(e0 + 1.4, Y.half + 4, e1, Y.half + 3);
    const K = chain.at(o.x, o.z); for (let i = -7; i <= 7; i++) { const q = frame(main, Y.s + i * 2.3), a = q.at(-(q.wl + WALL + 0.1), -0.1), c = q.at(-(q.wl + WALL + 0.1), 0.72); beam(K, ...a, ...c, 0.09, [0.55, 0.3, 0.03]); if (i < 7) { const r = frame(main, Y.s + i * 2.3 + 2.3), d = r.at(-(r.wl + WALL + 0.1), 0.6), m = frame(main, Y.s + i * 2.3 + 1.15).at(-(q.wl + WALL + 0.1), 0.44); beam(K, c[0], c[1] - 0.12, c[2], ...m, 0.035, POST); beam(K, ...m, ...d, 0.035, POST); } } // closed at night: a chain on short posts. Off its hooks while a car stands here for its picture: the lens is out on the road then
    const t = p(e1 - 0.9, -7, 0); cyl(b, t[0], t[1], t[2], 0.1, 0.08, 1.15, 8, POST); box(b, mat(t[0], t[1] + 1.35, t[2], 0.26, 0.26, 0.62, map.LOOKOUT.h), [0.3, 0.32, 0.33]); const F = -11, g = p(e1 - 0.5, F, 1.5); /* the end behind the parked cars: at the other one it stood behind the words of the results */ board('summit', g, 2.7, 1.35, o.h - Math.PI / 2, 0.06); for (const k of [-1.5, 1.5]) { const q = p(e1 - 0.5, F + k, -0.2); beam(b, ...q, q[0], q[1] + 2.5, q[2], 0.14, WOOD); } }
  yield;
  // ---- leaves on the road, thick under the trees, swept to the edges elsewhere
  { let sd = 977; const r = () => ((sd = (sd * 16807) % 2147483647) / 2147483647), n = phone || lite ? 1600 : 4200, cs = [[0.2, 0.09, 0.02], [0.13, 0.05, 0.018], [0.09, 0.07, 0.02], [0.24, 0.03, 0.015]]; for (let i = 0; i < n; i++) { if (i % 300 === 299) yield; const in1 = r() < 0.55, s = in1 ? S.dark[0] + r() * (S.dark[1] - S.dark[0]) : r() * L; if (inn(s, S.spur) || inn(s, [dam.from, dam.to])) continue; const o = frame(main, s), side = r() < 0.5 ? -1 : 1, w = side < 0 ? o.wl : o.wr, x = side * (w + 0.35 - (in1 ? r() ** 2 * w : r() ** 3 * 2.4)), a = r() * 6.28, z = 0.05 + r() * 0.06, p = o.at(x, 0.025 + r() * 0.012), c = Math.cos(a) * z, q = Math.sin(a) * z; quad(P.at(p[0], p[2]), [p[0] - c, p[1], p[2] - q], [p[0] + q * 0.7, p[1], p[2] - c * 0.7], [p[0] + c, p[1], p[2] + q], [p[0] - q * 0.7, p[1], p[2] + c * 0.7], cs[(r() * 4) | 0]); } }
  // ---- hand it all over
  const M0 = solidMaterial(); for (const m of chain.meshes(M0)) { add(m); ticks.push((dt, clock, state, calm, lens, reach) => { m.visible = reach !== 2600; }); } // 2600: the garage and the finish (world.js)
  const M = M0, MP = solidMaterial(); MP.polygonOffset = true; MP.polygonOffsetFactor = -2; MP.polygonOffsetUnits = -4;
  for (const [batch, m] of [[B, M], [P, MP]]) for (const q of batch.steps(m, (mesh) => { shine(mesh.geometry); addStatic(mesh); })) { void q; yield; }
  const TM = boardMaterial(sign.tex); for (const m of T.meshes(TM)) addStatic(m);
  { const im = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), glowMaterial({ gain: 0.6 }), heads.length), m = new THREE.Matrix4(), c = new THREE.Color(); heads.forEach(([x, y, z, l, r], i) => { m.makeScale(r, r, r).setPosition(x, y, z); im.setMatrixAt(i, m); im.setColorAt(i, c.setRGB(...l)); }); im.frustumCulled = false; add(im); }
  void ticks; return { tex: sign.tex };
}
