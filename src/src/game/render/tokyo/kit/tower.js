// Tokyo Tower, 333 m, member by member: four lattice legs that curve in and grow together, an arch under each side, the main
// deck at 150 m, the top deck at 250 m, the aerial above. Orange and white bands, warm floodlight from the feet up.
import { finish } from '../../batch.js';
import { Beams, Solids, Lamps, part, ring, rect, smooth, ramp, mix, mix3, clamp } from './marks-lib.js';

const HALF = smooth([[0, 43.5], [15, 36.8], [40, 27.4], [60, 21.9], [80, 17.9], [100, 14.9], [125, 12.2], [145, 10.6], [170, 8.9], [200, 7.1], [225, 5.7], [250, 4.4]]); // centre line to the corner of a leg
const LEG = smooth([[0, 9.2], [40, 7], [80, 5.4], [120, 4.3], [145, 3.9]]);   // how thick a leg is
const ORANGE = [0.84, 0.15, 0.022], GOLD = [1, 0.27, 0.04], WHITE = [0.8, 0.72, 0.6];
const WHITES = [[140, 166], [196, 220], [262, 297]];
const isWhite = (y) => WHITES.some(([a, b]) => y > a && y < b);
const FLOOD = ramp([[0, 1.5], [14, 1.32], [40, 0.95], [70, 0.7], [105, 0.54], [138, 0.5], [142, 0.62], [160, 0.6], [200, 0.4], [250, 0.4], [256, 0.32], [333, 0.2]]);
const range = (a, b, step) => { const out = [a]; let y = a; while (y < b - 0.01) { const s = step(y); y = y + s * 1.5 > b ? b : y + s; out.push(y); } return out; };

function* lattice(q, near) { // q: 3 every member, 2 fewer, 1 far away. near: seen close to, so without the lift that carries it through haze
  const B = new Beams(), fat = q === 1 ? 1.75 : q === 2 ? 1.2 : 1;
  const add = (a, b, w, o = {}) => {
    const y = (a[1] + b[1]) / 2, far = near ? (q === 1 ? 0.85 : 1) : q === 1 ? 1.45 : 1.12, r = Math.hypot((a[0] + b[0]) / 2, (a[2] + b[2]) / 2), f = FLOOD(y) * (o.f || 1) * (1 + 0.14 * Math.sin(y * 0.9 + a[0])) * (y < 140 ? 1.12 - 0.22 * clamp(r / 60, 0, 1) : 1);
    const c = isWhite(y) ? WHITE : mix3(ORANGE, GOLD, clamp(f * 0.72 - 0.1, 0, 0.95));
    B.add(a, b, w * fat, c, { flood: f * far, d: o.d ? o.d * fat : undefined });
  };
  const chord = (P, ys, w) => { for (let i = 0; i < ys.length - 1; i++) add(P(ys[i]), P(ys[i + 1]), w); };
  /** cross bracing between two chords */
  const brace = (P, Q, ys, w, { x = true, h = true, hw = w } = {}) => {
    for (let i = 0; i < ys.length - 1; i++) {
      const a = ys[i], b = ys[i + 1];
      if (x || i % 2) add(P(a), Q(b), w); if (x || !(i % 2)) add(Q(a), P(b), w);
      if (h && i) add(P(a), Q(a), hw);
    }
  };
  /** a laced girder: two bars with a zigzag between them */
  const girder = (a, b, dep, n, w, up = null) => {
    if (q < 3) return add(a, b, dep * 0.8);
    const L = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), t = [(b[0] - a[0]) / L, (b[1] - a[1]) / L, (b[2] - a[2]) / L];
    // across the girder, inside the wall it lies in: n is the wall's outward direction
    let s = up || [n[1] * t[2] - n[2] * t[1], n[2] * t[0] - n[0] * t[2], n[0] * t[1] - n[1] * t[0]]; const S = Math.hypot(...s) || 1; s = s.map((v) => (v / S) * dep * 0.5);
    const at = (u, k) => [a[0] + (b[0] - a[0]) * u + s[0] * k, a[1] + (b[1] - a[1]) * u + s[1] * k, a[2] + (b[2] - a[2]) * u + s[2] * k];
    add(at(0, 1), at(1, 1), w); add(at(0, -1), at(1, -1), w);
    const m = Math.max(2, Math.round(L / (dep * 1.25))); for (let i = 0; i < m; i++) add(at(i / m, i % 2 ? 1 : -1), at((i + 1) / m, i % 2 ? -1 : 1), w * 0.55);
  };

  // ---- the legs: four chords each, laced on all sides
  const legY = range(0, 141, (y) => LEG(y) * (q === 3 ? 0.78 : q === 2 ? 1.15 : 2.1));
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    yield; const C = (ix, iz) => (y) => { const w = HALF(y), t = LEG(y); return [sx * (w - ix * t), y, sz * (w - iz * t)]; };
    const [o, a, b, i] = [C(0, 0), C(1, 0), C(0, 1), C(1, 1)];
    chord(o, legY, 0.95); chord(a, legY, 0.8); chord(b, legY, 0.8); if (q > 1) chord(i, legY, 0.7);
    brace(o, a, legY, 0.34, { x: q > 1 }); brace(o, b, legY, 0.34, { x: q > 1 });
    if (q > 1) { brace(a, i, legY, 0.3, { x: q > 2 }); brace(b, i, legY, 0.3, { x: q > 2 }); }
  }
  // ---- the four walls
  for (let f = 0; f < 4; f++) {
    yield; const co = [1, 0, -1, 0][f], si = [0, 1, 0, -1][f], W = (u, y, d) => [co * u + si * d, y, -si * u + co * d], n = [si, 0, co];
    const L = (y) => W(-(HALF(y) - LEG(y)), y, HALF(y)), R = (y) => W(HALF(y) - LEG(y), y, HALF(y));
    // the arch: springs from the legs, crown at 37 m, hung from the first level truss
    const y0 = 11, crown = 37.5, top = 45, N = q === 1 ? 10 : 18, xs = HALF(y0) - LEG(y0);
    const arch = (k, up) => { const a = Math.PI * (k / N), y = y0 + (crown - y0) * Math.sin(a) ** 0.82 + up * (0.35 + 0.65 * Math.sin(a)), lim = HALF(y) - LEG(y); return W(clamp(-Math.cos(a) * xs, -lim, lim), y, HALF(y)); };
    for (let k = 0; k < N; k++) {
      add(arch(k, 0), arch(k + 1, 0), 0.95, { f: 1.15 }); add(arch(k, 3), arch(k + 1, 3), 0.55, { f: 1.1 });
      if (q > 1) { add(arch(k, 0), arch(k, 3), 0.3, { f: 1.1 }); add(k % 2 ? arch(k, 0) : arch(k, 3), k % 2 ? arch(k + 1, 3) : arch(k + 1, 0), 0.3, { f: 1.1 }); }
    }
    const M = q === 1 ? 6 : 12, tl = HALF(top) - LEG(top);
    for (let k = 1; k < M; k++) { // hangers from the truss to the arch, crossed where there is room
      const X = (kk) => -tl + (2 * tl * kk) / M, under = (x) => { const a = Math.acos(clamp(-x / xs, -1, 1)); return y0 + (crown - y0) * Math.sin(a) ** 0.82 + 3 * (0.35 + 0.65 * Math.sin(a)); };
      const x = X(k), y = under(x); add(W(x, top, HALF(top)), W(x, y, HALF(y)), 0.34);
      const x2 = X(k < M / 2 ? k - 1 : k + 1), y2 = under(x2); if (Math.abs(x2) < tl) add(W(x, top, HALF(top)), W(x2, y2, HALF(y2)), 0.3);
    }
    yield; // level trusses and the big crosses between them
    const lv = [45, 61, 75.5, 88.5, 100, 110.5, 120, 129, 137.5];
    lv.forEach((y, i) => {
      const h = i === 0 ? 3.4 : 2.1, m = Math.max(4, Math.round((2 * (HALF(y) - LEG(y))) / (h * (q === 3 ? 1.1 : 1.9)))), yy = Math.min(y + h, 141);
      add(L(y), R(y), 0.6); add(L(yy), R(yy), 0.6);
      if (q > 1) for (let k = 0; k < m; k++) { const u = (kk, Y) => { const a = L(Y), b = R(Y), t = kk / m; return [mix(a[0], b[0], t), Y, mix(a[2], b[2], t)]; }; add(u(k, k % 2 ? y : yy), u(k + 1, k % 2 ? yy : y), 0.26); if (q > 2) add(u(k, y), u(k, yy), 0.2); }
      if (i === lv.length - 1) return;
      const b = lv[i + 1], a = yy, mid = (a + b) / 2, half = (P) => P;
      girder(L(a), R(b), 1.15, n, 0.3); girder(R(a), L(b), 1.15, n, 0.3);
      if (q > 1) { // the quiet second lattice inside each cross
        const c = W(0, mid, HALF(mid)), at = (P, Q, t) => [mix(P[0], Q[0], t), mix(P[1], Q[1], t), mix(P[2], Q[2], t)];
        const la = L(a), ra = R(a), lb = L(b), rb = R(b), ml = L(mid), mr = R(mid), tm = at(lb, rb, 0.5), bm = at(la, ra, 0.5);
        half(0); add(ml, c, 0.34); add(c, mr, 0.34); add(c, tm, 0.34); add(c, bm, 0.34);
        const ql = at(la, rb, 0.25), qr = at(ra, lb, 0.25), pl = at(ra, lb, 0.75), pr = at(la, rb, 0.75);
        add(ml, ql, 0.26); add(ml, pl, 0.26); add(mr, qr, 0.26); add(mr, pr, 0.26); add(tm, pl, 0.26); add(tm, pr, 0.26); add(bm, ql, 0.26); add(bm, qr, 0.26);
      }
    });
    yield; // ---- above the main deck: one slim square mast of crosses
    const uy = range(156, 246, (y) => HALF(y) * (q === 3 ? 0.78 : q === 2 ? 1.05 : 1.6)), P = (s) => (y) => W(s * HALF(y), y, HALF(y));
    chord(P(1), uy, 0.85); brace(P(-1), P(1), uy, 0.42, { hw: 0.5 });
    if (q > 1) for (let i = 0; i < uy.length - 1; i++) { const m = (uy[i] + uy[i + 1]) / 2, c = W(0, m, HALF(m)); add(P(-1)(m), c, 0.24); add(c, P(1)(m), 0.24); if (q > 2) { const t = uy[i + 1]; add(c, W(0, t, HALF(t)), 0.22); } }
    // ---- the aerial: a lattice, a slimmer lattice, then a pole
    const mast = (a, b, r0, r1, w, k) => { const r = (y) => mix(r0, r1, (y - a) / (b - a)), my = range(a, b, () => k), S = (s) => (y) => W(s * r(y), y, r(y)); chord(S(1), my, w); brace(S(-1), S(1), my, w * 0.5, { x: q > 1 }); };
    mast(253, 279, 2.1, 1.7, 0.42, q === 3 ? 2.6 : 5.2); mast(279, 306, 1.15, 0.95, 0.34, q === 3 ? 1.9 : 4.5);
    if (q > 1) for (let y = 281; y < 330; y += q === 3 ? 1.9 : 3.8) add(W(0, y, 0.4), W(0, y, y < 306 ? 2 : 1.3), 0.16); // the little arms
  }
  for (let y = 306; y < 333; y += 4.5) add([0, y, 0], [0, y + 4.5, 0], y < 320 ? 0.95 : 0.6);
  // ---- lift shaft up the middle, stairs folded round it
  const core = (a, b, r, step, w) => {
    const ys = range(a, b, () => step), S = (sx, sz) => (y) => [sx * r, y, sz * r];
    for (const [p, s] of [[[-1, 1], [1, 1]], [[1, 1], [1, -1]], [[1, -1], [-1, -1]], [[-1, -1], [-1, 1]]]) { chord(S(...p), ys, w); if (q > 1) brace(S(...p), S(...s), ys, w * 0.5, { x: q > 2 }); }
  };
  core(19, 141, 3.4, q === 3 ? 3.9 : 7.8, 0.5); if (q > 1) core(156, 246, 1.5, q === 3 ? 3 : 6, 0.34);
  if (q === 3) for (let y = 20, k = 0; y < 137; y += 3, k++) { const e = 5.2, c = [[-e, e], [e, e], [e, -e], [-e, -e]], p = c[k % 4], s = c[(k + 1) % 4]; add([p[0], y, p[1]], [s[0], y + 3, s[1]], 0.26, { d: 1, f: 1.2 }); add([p[0], y + 1.1, p[1]], [s[0], y + 4.1, s[1]], 0.1); add([p[0], y, p[1]], [p[0], y + 3, p[1]], 0.16); }
  return B;
}

function decks(q) {
  const S = new Solids(), W = [0.74, 0.7, 0.62], warm = [1, 0.8, 0.52], cool = [1, 0.9, 0.72], F = 0.62;
  // main deck: two storeys of leaning glass between white bands
  const R = (r, cut = 2.6) => ring(4, r, { cut });
  S.cap(R(11.2, 1.6), 140.2, W, 0.9, false); S.wall(R(11.2, 1.6), 140.2, R(13.6), 143, W, 1.05); S.wall(R(13.6), 143, R(13.9), 143.9, W, 0.85);
  S.wall(R(13.75), 143.9, R(14.3), 147.2, warm, -1.25, { mode: 1, seed: 3 });
  S.wall(R(14.5), 147.2, R(14.6), 148.7, W, 0.95); S.cap(R(14.5), 147.2, W, 1, false);
  S.wall(R(14.35), 148.7, R(14.8), 152.4, cool, -1.35, { mode: 1, seed: 9 });
  S.wall(R(15), 152.4, R(15), 153.9, W, 0.9); S.cap(R(15), 152.4, W, 1, false); S.wall(R(15), 153.9, R(13.4), 155, W, 0.5); S.cap(R(13.4), 155, W, 0.35);
  if (q > 1) { for (const [x, z] of [[-9.5, 4], [9.5, -3], [3, 9.8], [-4, -9.8]]) S.box(x, 156, z, 4.2, 2, 3, W, 0.4); }
  // top deck: an eight-sided lantern
  const O = (r) => ring(8, r);
  S.wall(O(3.6), 244.6, O(6.1), 247.3, W, 0.75); S.wall(O(6.1), 247.3, O(6.6), 250.2, cool, -1.5, { mode: 1, seed: 21 }); S.wall(O(6.8), 250.2, O(6.8), 251.2, W, 0.6); S.cap(O(6.8), 250.2, W, 0.8, false); S.wall(O(6.8), 251.2, O(3.2), 253.4, W, 0.4); S.cap(O(3.2), 253.4, W, 0.3);
  // the lift's white motor room under the main deck, and the cars going up it
  S.wall(rect(8.4, 8.4), 137.6, rect(9.6, 9.6), 140.2, W, 0.9);
  // the feet: stepped concrete blocks
  const con = [0.3, 0.28, 0.26];
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const c = HALF(0) - LEG(0) / 2; S.box(sx * c, 0.9, sz * c, 14, 1.8, 14, con, 0.55, { skip: 'b' }); if (q > 1) for (const u of [0, 1]) for (const v of [0, 1]) S.box(sx * (HALF(1.8) - u * LEG(1.8)), 2.5, sz * (HALF(1.8) - v * LEG(1.8)), 2.6, 1.5, 2.6, con, 0.9, { skip: 'b' }); }
  // FootTown: a long low block between the legs, five storeys of shops with a roof garden
  const wall = [0.2, 0.17, 0.16], w = 50, d = 46, st = 3.7;
  S.wall(rect(w, d), 0, rect(w, d), 4.4, [1, 0.7, 0.4], -1.0, { mode: 1, seed: 40 });
  S.wall(rect(w + 3.4, d + 3.4), 4.4, rect(w + 3.4, d + 3.4), 5.3, WHITE, 0.4); S.cap(rect(w + 3.4, d + 3.4), 4.4, WHITE, 0.9, false); S.cap(rect(w + 3.4, d + 3.4), 5.3, wall, 0.3);
  for (let k = 0; k < 3; k++) { const y = 5.3 + k * st; S.wall(rect(w, d), y, rect(w, d), y + 1.1, wall, 0.5); S.wall(rect(w - 0.4, d - 0.4), y + 1.1, rect(w - 0.4, d - 0.4), y + st, [1, k === 1 ? 0.78 : 0.66, k === 1 ? 0.5 : 0.36], k === 1 ? -0.7 : -0.6, { mode: 1, seed: 50 + k * 7 }); }
  const ry = 5.3 + 3 * st; S.wall(rect(w, d), ry, rect(w, d), ry + 1.6, WHITE, 0.4); S.cap(rect(w, d), ry + 0.4, wall, 0.5);
  S.wall(rect(16, 16), ry + 0.4, rect(16, 16), ry + 3.6, warm, -0.7, { mode: 1, seed: 90 }); S.cap(rect(17, 17), ry + 3.6, wall, 0.6); S.wall(rect(17, 17), ry + 3.6, rect(17, 17), ry + 4.2, WHITE, 0.8);
  if (q > 1) for (const z of [-1, 1]) for (let k = -3; k <= 3; k++) S.box(k * 6.6, 2.2, z * (d / 2 + 0.25), 0.7, 4.4, 0.5, wall, 0.7);
  return S;
}

function lights(q) {
  const L = new Lamps(), hot = [1, 0.66, 0.3], red = [2.6, 0.1, 0.06], k = (c, s) => c.map((v) => v * s);
  // haze lit from inside: strongest between the legs
  L.add(0, 34, 0, 210, k([1, 0.36, 0.1], 0.13)); L.add(0, 96, 0, 150, k([1, 0.36, 0.1], 0.075)); L.add(0, 150, 0, 92, k([1, 0.62, 0.32], 0.1)); L.add(0, 210, 0, 110, k([1, 0.36, 0.12], 0.04)); L.add(0, 250, 0, 40, k([1, 0.7, 0.42], 0.09));
  // the projectors themselves: bright beads on every level
  const lv = q === 1 ? [3, 45, 75, 100, 120, 137] : [3, 24, 45, 61, 75.5, 88.5, 100, 110.5, 120, 129, 137.5, 170, 196, 222];
  for (const y of lv) for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const w = HALF(y), t = y < 140 ? LEG(y) : 0.4, b = y < 5 ? 3.4 : y > 140 ? 0.8 : 1.5, s = y < 5 ? 9 : 3; L.add(sx * (w - t), y + 1.4, sz * w, s, k(hot, b)); if (y < 140) L.add(sx * w, y + 1.4, sz * (w - t), s, k(hot, b)); }
  if (q > 1) for (const s of [-1, 1]) for (let i = -4; i <= 4; i++) { L.add(i * 3, 140, s * 13.2, 1.7, k([1, 0.86, 0.62], 1.6)); L.add(s * 13.2, 140, i * 3, 1.7, k([1, 0.86, 0.62], 1.6)); } // the row under the deck
  // red warning lamps: the tip, the aerial, both decks, the waist
  L.add(0, 333.6, 0, 8, red, 0.01); for (const [y, r, s, ph] of [[306, 1, 3, 0.01], [279, 1.8, 3, 0.5], [253.8, 6, 3, 0.01], [205, 7.2, 3, 0.5], [156, 14.4, 3.4, 0.01], [98, 15.6, 3, 0.5], [52, 24.6, 3, 0.01]]) for (const [a, b] of q === 1 ? [[1, 1], [-1, -1]] : [[1, 1], [-1, 1], [1, -1], [-1, -1]]) L.add(a * r, y, b * r, s, red, ph);
  return L;
}

/**
 * quality 'high' | 'mid' | 'low'. With lod on (the default) a part made at high steps down by itself at 520 m and 1300 m.
 * haze: how much of the world's fog it takes (1 = all). A landmark wants to be seen across the city, so it takes a third.
 */
export const makeTower = (o) => finish(towerSteps(o));
export function* towerSteps({ quality = 'high', lod = true, haze = 0.34, light = 1 } = {}) {
  const top = quality === 'high' ? 3 : quality === 'mid' ? 2 : 1, m = { haze, flood: [2.9 * light, 1.95 * light, 1.15 * light], floodDir: [0.1, -1, 0.25] }, md = { ...m, flood: [1.5 * light, 1.18 * light, 0.86 * light] }, soft = quality === 'low';
  const level = function* (q, near) { const a = yield* lattice(q, near); yield; const l = [a.mesh({ ...m, ribbon: q === 1, soft })]; yield; l.push(decks(q).mesh(md)); yield; l.push(lights(q).mesh({ haze, gain: light })); yield; return l; }, levels = [];
  const at = [[0, 3], [520, 2], [1300, 1]].filter(([, q]) => q <= top).map(([d, q], i) => [i ? d : 0, q]);
  for (const [d, q] of lod ? at : at.slice(0, 1)) levels.push([d, yield* level(q, !d)]);
  return part('tokyo-tower', [], { levels, extra: { height: 333, radius: 52 } });
}
