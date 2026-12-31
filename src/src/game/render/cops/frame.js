// What the four pursuit cars have in common. Each car is a set of measured curves (patrol.js, swift.js, heavy.js, elite.js); here they become one skin (marques/cage.js),
// every opening is sawn out of it, and behind the openings stand lamps, grilles, a cabin with somebody in it, and what makes it a police car: the livery and the lamps on the roof.
// The curves are written from the middle between the axles, forward is -z, metres; at the very end the whole car is moved so that its length is centred.
import * as THREE from 'three';
import { mix, clamp, ss } from '../marques/tools.js';
import { thin } from './thin.js';
import { Skin, round, shrink, wall, sheet, lay, oval } from '../marques/cage.js';

const { PI, sin, cos, abs, min, max, hypot, ceil } = Math, TAU = PI * 2;
export { round, shrink, oval, mix, clamp, ss, sheet, lay };
/** straight lines through measured points; the skin itself does the smoothing */
export const K = (k) => (z) => { if (z <= k[0][0]) return k[0][1]; for (let i = 1; i < k.length; i++) if (z <= k[i][0]) { const a = k[i - 1], b = k[i]; return mix(a[1], b[1], (z - a[0]) / (b[0] - a[0])); } return k[k.length - 1][1]; };
const ZY = [2, 1], XY = [0, 1], XZ = [0, 2], AX = { side: ZY, front: XY, rear: XY, top: XZ }, WAY = { side: [0, 1], front: [2, -1], rear: [2, 1], top: [1, 1] };
const area = (o) => o.reduce((s, p, i) => { const q = o[(i + 1) % o.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0) / 2;
/** any outline as a few convex pieces: the saw (Skin.cut) only takes those */
export function pieces(o) {
  const P = area(o) < 0 ? [...o].reverse() : o, turn = (a, b, c) => (P[b][0] - P[a][0]) * (P[c][1] - P[b][1]) - (P[b][1] - P[a][1]) * (P[c][0] - P[b][0]), convex = (f) => f.every((_, i) => turn(f[i], f[(i + 1) % f.length], f[(i + 2) % f.length]) > -1e-9);
  const all = P.map((_, i) => i); if (convex(all)) return [P]; const F = THREE.ShapeUtils.triangulateShape(P.map((p) => new THREE.Vector2(...p)), []).map((t) => (turn(...t) < 0 ? [t[0], t[2], t[1]] : [...t])).filter((t) => turn(...t) > 1e-10);
  for (let i = 0; i < F.length; i++) for (let again = true; again;) { again = false; for (let j = i + 1; j < F.length && !again; j++) for (let a = 0; a < F[i].length && !again; a++) { const p = F[i][a], q = F[i][(a + 1) % F[i].length], b = F[j].findIndex((v, k) => v === q && F[j][(k + 1) % F[j].length] === p); if (b < 0) continue; const n = F[j].length, add = []; for (let k = 2; k < n; k++) add.push(F[j][(b + k) % n]); const f = [...F[i].slice(0, a + 1), ...add, ...F[i].slice(a + 1)]; if (convex(f)) { F[i] = f; F.splice(j, 1); again = true; } } }
  return F.map((f) => f.map((i) => P[i]));
}

/** the cage of a car from its curves */
function cage(D) {
  const f = {}; for (const k in D.form) f[k] = K(D.form[k]); const P = [], Q = [], H = 7, st = D.stations, N = st.length, S = [], T = [], put = (x, y, z) => P.push([x, y, z]) - 1;
  const bowed = (i, x, w) => st[i] + f.bow(st[i]) * (1 - (x / w) ** f.pow(st[i]));
  st.forEach((z, i) => {
    const W = f.W(z), yW = f.yW(z), yb = f.yb(z), cx = f.cx(z), cy = f.cy(z), e = i === 0 ? D.nose : i === N - 1 ? D.tail : [0, 0, 0, 0, 0, 0, 0], u = f.u5 ? f.u5(z) : 0.36, v = f.v5 ? f.v5(z) : 0.62;
    const side = [[W - f.tuck(z), yb], [W - f.tuck(z) * 0.45, yb + 0.07], [W - f.in2(z), mix(yb + 0.07, yW, 0.36)], [W - f.in3(z), mix(yb + 0.07, yW, 0.7)], [W, yW], [mix(W, cx, u), mix(yW, cy, v)], [cx, cy]];
    S.push(side.map(([x, y], h) => put(x, y, z + (e[h] || 0)))); const n = (x) => bowed(i, x, cx) + (e[H - 1] || 0);
    let fx = f.fx(z), rx = f.rx(z); fx = f.fx(n(fx)); rx = f.rx(n(rx)); const zf = n(fx), zr = n(rx), fy = f.fy(zf), ry = f.ry(zr), hx = rx * 0.52, zh = n(hx), yc = f.yc(n(0)), mx = (fx + rx) / 2 + (f.bulge ? f.bulge(z) : 0);
    const gap = f.yc(zh) - f.ry(zh); T.push([S[i][H - 1], put(fx, fy, zf), put(mx, (fy + ry) / 2 + (f.bulge ? f.bulge(z) * 0.6 : 0), n(mx)), put(rx, ry, zr), put(hx, f.ry(zh) + gap * 0.74, zh), put(0, yc, n(0))]);
  });
  const face = (i, e) => { const F = [], top = P[S[i][H - 1]]; for (let h = 0; h < H; h++) F.push(h === H - 1 ? T[i] : T[i].map((t, k) => { if (!k) return S[i][h]; const p = P[t], q = P[S[i][h]], x = p[0] * (q[0] / top[0]); return put(x, q[1] + (p[1] - top[1]) * (h === 5 ? 0.8 : h === 4 ? 0.45 : h === 3 ? 0.15 : 0), bowed(i, x, q[0]) + mix(e[h] || 0, (i ? D.tailMid : D.noseMid)?.[h] ?? (e[h] || 0), ss(1, 0.55, x / q[0]))); })); return F; };
  const A = face(0, D.nose), B = face(N - 1, D.tail);
  for (let i = 0; i < N - 1; i++) { for (let h = 0; h < H - 1; h++) Q.push([S[i][h], S[i][h + 1], S[i + 1][h + 1], S[i + 1][h]]); for (let k = 0; k < 5; k++) Q.push([T[i][k], T[i][k + 1], T[i + 1][k + 1], T[i + 1][k]]); }
  for (let h = 0; h < H - 1; h++) for (let k = 0; k < 5; k++) { Q.push([A[h][k + 1], A[h + 1][k + 1], A[h + 1][k], A[h][k]]); Q.push([B[h][k], B[h + 1][k], B[h + 1][k + 1], B[h][k + 1]]); }
  return [P, Q];
}

function* own(c, D) {
  const { m, g, hi, mid, lin, S, lamps, driver, police, PAINT, STRIPE, TRIM, RUBBER, METAL, HEAD, TAIL, CLOTH, DRL, LENS, RED, BLUE } = c;
  const slim = D.skin ? (t) => t : thin, sk = D.skin ? D.skin(c) : yield* Skin.make(...cage(D), hi ? 3 : mid ? 2 : 1, hi ? 0.99 : mid ? (D.fineness ?? 0.84) : 0.88), half = [], pane = [], FL = D.front ?? S0(D.zf - 0.1), RL = D.rear ?? D.zr + 0.1;
  const at = (w, sg, a, b, near) => sk.at(w, sg, a, b, near), sideX = (z, y) => at(0, 1, y, z)?.[0] ?? 0.9, topY = (x, z) => at(1, 1, abs(x), z)?.[1] ?? 0.9, noseZ = (x, y) => at(2, -1, abs(x), y)?.[2] ?? -2.2, tailZ = (x, y) => at(2, 1, abs(x), y)?.[2] ?? 2.2;
  const nz = (t) => t[0][5] + t[1][5] + t[2][5], ny = (t) => t[0][4] + t[1][4] + t[2][4];
  const MAY = { side: (x, y, z, t) => x > 0.4 && t[0][3] + t[1][3] + t[2][3] > 0.12, front: (x, y, z, t) => z < FL && nz(t) < 0.06, rear: (x, y, z, t) => z > RL && nz(t) > -0.06, top: (x, y, z, t) => ny(t) > 0.12 };
  const both = (may, extra) => (extra ? (x, y, z, t) => may(x, y, z, t) && extra(x, y, z, t) : may);
  const move = (T, f, slot) => { const M = new Map(), k = (p) => { let r = M.get(p); if (!r) M.set(p, (r = [...f(p), p[3], p[4], p[5]])); return r; }; return T.map(([a, b, d, s]) => [k(a), k(b), k(d), slot ?? s]); };
    /** a colour sawn into the skin. view = side, front, rear, top; if = only where this is true */
  const paint = (o, view, slot, cond) => { for (const f of pieces(o)) sk.cut(f, AX[view], both(MAY[view], cond), slot); };
  const all = (slot) => { for (const t of sk.t) t[3] = slot; };
  /** a part of the skin taken out along any outline: { out, rim } */
  const saw = (o, view, cond) => { const P = pieces(o); if (P.length === 1) return sk.cut(P[0], AX[view], both(MAY[view], cond)); const [u, v] = AX[view], out = [], rim = [], tmp = 97, was = new Map();
    for (const f of P) sk.cut(f, AX[view], (x, y, z, t) => t[3] !== tmp && MAY[view](x, y, z, t) && (!cond || cond(x, y, z, t)), tmp); void was;
    const n = o.length, A = area(o) < 0 ? -1 : 1, seg = o.map((p, i) => { const q = o[(i + 1) % n], l = hypot(q[0] - p[0], q[1] - p[1]) || 1; return [p[0], p[1], (q[0] - p[0]) / l, (q[1] - p[1]) / l, l]; }), on = (p, s) => { const a = p[u] - s[0], b = p[v] - s[1], d = a * s[2] + b * s[3]; return abs(a * s[3] - b * s[2]) < 0.0004 && d > -0.0006 && d < s[4] + 0.0006; };
    sk.t = sk.t.filter((t) => { if (t[3] !== tmp) return true; t[3] = PAINT; out.push(t); for (let i = 0; i < 3; i++) { const p = t[i], q = t[(i + 1) % 3]; for (const s of seg) if (on(p, s) && on(q, s)) { const N = [0, 0, 0]; N[u] = -s[3] * A; N[v] = s[2] * A; rim.push([p, q, N, PAINT]); break; } } return false; }); return { out, rim }; };
  const dirOf = { side: [-1, 0, 0], front: [0, 0, 1], rear: [0, 0, -1], top: [0, -1, 0] };
  /** a hollow: the piece goes in by deep, along the view or (skinwise) along its own normals, with a wall round it */
  const pocket = (o, view, { deep = 0.04, floor = RUBBER, side = TRIM, normal = false, lip = 0, cond } = {}) => { if (!mid) { paint(o, view, floor, cond); return null; } const { out, rim } = saw(o, view, cond), d = dirOf[view], to = (p) => (normal ? [p[0] - p[3] * deep, p[1] - p[4] * deep, p[2] - p[5] * deep] : [max(0, p[0] + d[0] * deep), p[1] + d[1] * deep, p[2] + d[2] * deep]); if (lip) { const f = min(0.4, lip / deep), at = (p) => { const q = to(p); return [mix(p[0], q[0], f), mix(p[1], q[1], f), mix(p[2], q[2], f)]; }; half.push(...wall(rim, at, PAINT + 0.2), ...rim.flatMap(([a, b, N]) => wall([[[...at(a), a[3], a[4], a[5]], [...at(b), b[3], b[4], b[5]], N]], (p) => { const q = [p[0] - (d[0] * deep) * f, p[1] - (d[1] * deep) * f, p[2] - (d[2] * deep) * f]; return to([...q, p[3], p[4], p[5]]); }, side + 0.2))); } else half.push(...wall(rim, to, side)); // lip = how far the paint turns in with the edge
    half.push(...move(hi ? out : slim(out), to, floor)); return { out, rim }; };
  const bend = (pts, k = hi ? 6 : 3) => { const o = []; for (let i = 0; i < pts.length - 1; i++) for (let j = 0; j < k; j++) { const t = j / k, p0 = pts[max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[min(pts.length - 1, i + 2)]; o.push([0, 1].map((a) => 0.5 * (2 * p1[a] + (p2[a] - p0[a]) * t + (2 * p0[a] - 5 * p1[a] + 4 * p2[a] - p3[a]) * t * t + (3 * p1[a] - p0[a] - 3 * p2[a] + p3[a]) * t ** 3))); } o.push(pts[pts.length - 1]); return o; };
  /** a ribbon lying on the skin along a path in a view: a shut line, a seal, a line of light. wd = half its width, up = how far it stands off (less than nothing: in a hollow) */
  const fine = (pts, d = D.step ?? (hi ? 0.05 : 0.085)) => { const o = [pts[0]]; for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], b = pts[i], k = max(1, ceil(hypot(b[0] - a[0], b[1] - a[1]) / d)); for (let j = 1; j <= k; j++) o.push([mix(a[0], b[0], j / k), mix(a[1], b[1], j / k)]); } return o; };
  const line = (pts0, view, wd = 0.003, slot = RUBBER, up = view === 'top' ? 0.0042 : 0.0024) => { if (!mid) up = max(up, 0.004); const pts = fine(pts0), [w, sg] = WAY[view], sw = view === 'side', L = pts.length, W = typeof wd === 'function' ? wd : () => wd, R = sw ? pts.map(([z, y]) => [y, z]) : pts, Q2 = R.map((p, i) => { const a = R[max(0, i - 1)], b = R[min(L - 1, i + 1)], l = hypot(b[0] - a[0], b[1] - a[1]) || 1; return (!i || i === L - 1) && !sw && abs(p[0]) < 1e-3 ? [0, b[0] < a[0] ? -1 : 1] : [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; }); // from the middle a line starts square, so its two halves meet
    const P = R.map((p, i) => [-1, 1].map((s) => { const d = W(i / (L - 1)), o = at(w, sg, p[0] + Q2[i][0] * d * s, p[1] + Q2[i][1] * d * s); if (!o) return null; if (up > -0.01) return [o[0] + o[3] * up, o[1] + o[4] * up, o[2] + o[5] * up, o[3], o[4], o[5]]; const q = [...o]; q[w] += sg * up; return q; })), T = [];
    for (let i = 0; i < L - 1; i++) { const [a, b] = P[i], [d, e] = P[i + 1]; if (a && b && d && e) T.push([a, b, e, slot], [a, e, d, slot]); } half.push(...T); };
  const ringOf = (o, step) => { const E = []; o.forEach((p, i) => { const b = o[(i + 1) % o.length], k = ceil(hypot(b[0] - p[0], b[1] - p[1]) / step); for (let j = 0; j < k; j++) E.push([mix(p[0], b[0], j / k), mix(p[1], b[1], j / k)]); }); E.push(E[0], E[1]); return E; };
  const loop = (o, view, wd, slot, up, d = 0) => line(ringOf(d ? shrink(o, d) : o, D.step ?? (hi ? 0.04 : 0.09)), view, wd, slot, up);
  /** a turned part: rings [radius, how far out] about a point, looking along d */
  const turn = (p, d, prof, slot, seg = 20, M = m) => { const l = hypot(...d), z = d.map((v) => v / l), a = abs(z[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0], x = [a[1] * z[2] - a[2] * z[1], a[2] * z[0] - a[0] * z[2], a[0] * z[1] - a[1] * z[0]], lx = hypot(...x); for (let i = 0; i < 3; i++) x[i] /= lx; const y = [z[1] * x[2] - z[2] * x[1], z[2] * x[0] - z[0] * x[2], z[0] * x[1] - z[1] * x[0]], N = prof.length;
    return M.surf((i, t) => { const k = clamp(Math.floor(i), 0, N - 2), f = i - k, r = mix(prof[k][0], prof[k + 1][0], f), h = mix(prof[k][1], prof[k + 1][1], f); return [0, 1, 2].map((j) => p[j] + z[j] * h + (x[j] * cos(t) + y[j] * sin(t)) * r); }, prof.map((_, i) => i + (i === N - 1 ? -0.002 : i ? 0 : 0.002)), lin(0, TAU, hi ? seg + 1 : max(7, Math.round(seg * 0.62) + 1)), slot); };
  /** a flat piece along an outline: where(u, v) = its place, n = which way it faces */
  const flat = (o, where, n, slot) => { for (const f of pieces(o)) { const V = f.map(([a, b]) => [...where(a, b), ...n]); for (let i = 1; i < V.length - 1; i++) half.push([V[0], V[i], V[i + 1], slot]); } };
  const rod = (pts, r, slot, seg = 6, M = m) => M.tube(pts.map((p) => [...p, r, r]), slot, mid ? max(2, (pts.length - 1) * (hi ? 3 : 2)) : 2, hi ? min(9, seg + 1) : 5), n = hi ? 5 : mid ? 3 : 1;
  const k = { ...c, D, sk, all, half, pane, at, sideX, topY, noseZ, tailZ, paint, saw, pocket, bend, line, loop, turn, flat, rod, n, move, round, shrink, oval, mix, ss, clamp };

  // ---- paint
  if (D.livery) D.livery(k);
  for (const [o, slot, view = 'side'] of D.lower || []) paint(o, view, slot ?? TRIM);
  if (D.dlo) paint(round(D.dlo, n), 'side', TRIM, (x, y) => y > 0.75);
  if (D.cowl) paint(D.cowl, 'top', TRIM, (x, y) => y > D.cowlY);
  yield;
  // ---- glass
  const window_ = (o0, view, cond, d = 0.012) => { const o = round(o0, n), { out, rim } = saw(o, view, cond), sink = (e) => (p) => [p[0] - p[3] * e, p[1] - p[4] * e, p[2] - p[5] * e]; pane.push(...move(out, sink(0.004), LENS)); if (hi) half.push(...wall(rim, sink(d), TRIM)); };
  for (const o of D.sideGlass) window_(o, 'side', (x, y) => y > 0.75);
  window_(D.screen, D.screenView ?? 'top', (x, y, z) => y > D.cowlY - 0.05 && z < 0.3 + (D.screenZ || 0)); if (D.back) window_(D.back, D.backView ?? 'top', (x, y, z) => y > 0.8 && z > 0.5); yield;
  // ---- the wheels' openings, with a lip rolled in, then the well
  const WH = [[D.zf, S.wr / (D.sy || 1), S.arch], [D.zr, (S.wrR || S.wr) / (D.sy || 1), S.archR || S.arch]], bot = K(D.form.yb);
  for (const [z, y, r] of D.oneArch ? WH.slice(0, 1) : WH) {
    const N = hi ? 60 : mid ? 28 : 14, { rim } = sk.cut(Array.from({ length: N }, (_, i) => [z + cos((i / N) * TAU) * r, y + sin((i / N) * TAU) * r]), ZY, (x, h) => x > 0.42 && h < y + r + 0.05), a0 = Math.asin(clamp((y - (D.well ?? 0.17)) / r, -1, 1)), a1 = min(0.5, a0), A = lin(-a0, PI + a0, hi ? 33 : mid ? 17 : 11);
    if (mid) half.push(...wall(rim, (p) => [p[0] - 0.03, p[1], p[2]], D.lip ?? TRIM));
    half.push(...sheet(A.map((a) => { const p = [y + sin(a) * r, z + cos(a) * r]; return [[sideX(p[1], max(p[0], bot(p[1]) + 0.03)) - (mid ? 0.028 : 0.004), p[0], p[1]], [0.5, p[0], p[1]]]; }), RUBBER, [0, -1, 0]));
    m.mirrorX(() => m.surf((q, t) => [0.5, y + sin(t) * r * q * 1.03, z + cos(t) * r * q * 1.03], [0, 1], lin(-a1, PI + a1, hi ? 19 : 9), RUBBER));
  } yield;
  D.cuts(k); yield; // the openings of its own face and back
  if (!hi) sk.t = slim(sk.t); yield;
  lay(m, sk.t); lay(m, half.splice(0)); lay(D.solid ? m : g, pane); yield; // solid: dark glass and nothing behind it, for the many cars of the road
  D.parts(k); if (mid) for (const [pts, wd = hi ? 0.003 : 0.0042, sm = 1] of D.shuts || []) line(sm ? bend(pts) : pts, 'side', wd, RUBBER); if (mid) for (const pts of D.lids || []) line(bend(pts), 'top', hi ? 0.003 : 0.0045, RUBBER);
  lay(m, half.splice(0)); yield;
  // ---- through the glass: a dark tub, the dash, seats, a wheel and somebody at it
  if (!D.solid) { const C = D.cabin, fl = 0.5, [z0, z1, z2] = C.z, b = C.belt, w = C.w; m.surf((x, z) => [x * w, fl, z], [-1, 1], [z0, z2], TRIM); m.surf((x, t) => [x * w, mix(b - 0.01, fl, t), z0 + (t > 0.01 ? 0.5 : 0) + 0.06 * abs(x)], lin(-1, 1, 3), [0, 0.02, 1], RUBBER); m.surf((x, t) => [x * w * 0.96, b + 0.01, mix(z1, z2, t)], [-1, 1], [0, 1], TRIM); m.surf((x, t) => [x * w * 0.96, mix(fl, b + 0.01, t), z1], [1, -1], [0, 1], TRIM); m.mirrorX(() => m.surf((z, t) => [w, mix(fl, b - 0.03, t), z], [z0 + 0.1, z1], [1, 0], TRIM));
    if (mid) { const X = 0.37, Z = C.seat, y = C.y; const seat = (z, h) => m.mirrorX(() => m.tube([[X, y, z - 0.14, 0.2, 0.06], [X, y + 0.2, z - 0.06, 0.225, 0.06], [X, y + 0.42, z + 0.02, 0.18, 0.05], [X, y + h, z + 0.05, 0.11, 0.045], [X, y + h + 0.08, z + 0.06, 0.09, 0.03]], CLOTH, hi ? 10 : 5, hi ? 11 : 6)); seat(Z, 0.55); if (C.bench) seat(C.bench, 0.5);
      if (hi) m.geo(new THREE.TorusGeometry(0.18, 0.013, 7, 24).rotateX(-0.42).translate(X, y + 0.23, Z - 0.56), RUBBER);
      if (driver) for (const [q, wheel] of police ? [[X, 1], [-X, 0]] : [[X, 1]]) { m.tube([[q, y, Z - 0.12, 0.19, 0.11], [q, y + 0.2, Z - 0.09, 0.215, 0.115], [q, y + 0.33, Z - 0.07, 0.15, 0.09], [q, y + 0.38, Z - 0.07, 0.06, 0.06]], CLOTH, hi ? 9 : 5, hi ? 11 : 7); m.ball(q, y + 0.475, Z - 0.09, 0.083, 0.115, 0.1, CLOTH, hi ? 14 : 9, hi ? 10 : 7); m.ball(q, y + 0.535, Z - 0.085, 0.1, 0.055, 0.118, police && D.cap ? PAINT : RUBBER, hi ? 14 : 9, 6); if (wheel) for (const [a, d, e] of [[-0.19, -0.2, -0.13], [0.19, 0.2, 0.13]]) m.tube([[q + a, y + 0.28, Z - 0.09, 0.05, 0.05], [q + d, y + 0.13, Z - 0.34, 0.042, 0.042], [q + e, y + 0.24, Z - 0.55, 0.033, 0.033]], CLOTH, hi ? 7 : 3, hi ? 8 : 5); } } }
  if (police && D.bar) D.bar(k);
  // ---- under it all
  if (D.under !== false) { const y = 0.02, zs = [D.end[0] + 0.12, D.zf - S.arch - 0.02, D.zf - S.arch, D.zf + S.arch, D.zf + S.arch + 0.02, D.zr - (S.archR || S.arch) - 0.02, D.zr - (S.archR || S.arch), D.zr + (S.archR || S.arch), D.zr + (S.archR || S.arch) + 0.02, D.end[1] - 0.14], W = K(D.form.W), ws = [D.under?.[0] ?? 0.62, 0, 0.5, 0.5, 0, 0, 0.5, 0.5, 0, D.under?.[1] ?? 0.6].map((w, i) => w || W(zs[i]) - 0.06); m.surf((i, x) => [x * ws[Math.round(i)], bot(zs[Math.round(i)]) + y, zs[Math.round(i)]], zs.map((_, i) => i), [-1, 1], RUBBER); }
  // ---- the whole car moves so that its length is centred
  const dz = D.dz, sy = D.sy || 1; for (const M of [m, g]) { const b = M.build.bind(M); M.build = () => { const G = b(); if (sy !== 1) G.scale(1, sy, 1); G.translate(0, 0, dz); return G; }; }
  for (const k2 of ['head', 'tail', 'pipe']) for (const p of D.lamps?.[k2]?.(k) || []) lamps[k2].push([p[0], p[1] * sy, p[2] + dz]);
  c.shut.body = Infinity; c.shut.glass = Infinity;
}
const S0 = (z) => z;

/** a car for the list in vehicles.js: what the shared parts of the game ask of any car (damage, shadow, size) is read off the same curves */
export function pursuit(D) {
  const f = D.form, dz = (D.dz = -(D.end[0] + D.end[1]) / 2), up = (k) => k.map(([z, v]) => [z + dz, v * (D.sy || 1)]), L = D.end[1] - D.end[0], W = K(f.W), z0 = D.stations[0], z1 = D.stations[D.stations.length - 1], cab = D.cabin.z;
  const hw = [[-L / 2, W(z0) * 0.72], ...D.stations.map((z) => [z + dz, W(z)]).filter(([z]) => z > -L / 2 + 0.05 && z < L / 2 - 0.05), [L / 2, W(z1) * 0.8]];
  return { L, wr: D.wr, wrR: D.wrR || D.wr, zf: D.zf + dz, zr: D.zr + dz, tw: D.tw, twR: D.twR || D.tw, arch: D.arch, archR: D.archR || D.arch, sill: K(f.yb)(0), nose0: K(f.yb)(z0), tail0: K(f.yb)(z1), wheel: D.wheel, opts: { rim: D.rim, caliper: D.caliper, ...D.opts }, poke: D.poke || [0, 0], hw, ys: up(f.cy), yc: up(f.yc.filter(([z]) => z < cab[0] || z > cab[2])), prof: [[0, 0.05], [0.2, 0.03], [0.45, 0.02], [0.68, 0], [0.88, 0.02], [1, 0.09]],
    roof: up(f.yc.filter(([z]) => z >= cab[0] - 0.05 && z <= cab[2] + 0.05)), cab: [[cab[0] + dz, 0.5], [cab[0] + 0.4 + dz, 0.76], [0.4 + dz, 0.74], [cab[2] + dz, 0.45]], cz: [cab[0] + dz, cab[2] + dz], screen: [cab[0] + dz, cab[0] + 0.75 + dz], roofPanel: [cab[0] + 0.8 + dz, cab[2] - 0.8 + dz], rail: 0.9, own: (c) => own(c, D), look: D.look };
}
