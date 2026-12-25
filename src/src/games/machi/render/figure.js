// The people of the street, as drawn figures: grown proportions, a skeleton of 24 bones, clothes with cut and folds,
// hair in locks. Everything is built here in code from a short description (see cast.js). Pure geometry, no DOM.
// Lengths are in heads: a grown person is a little over seven of them tall. +z is ahead, +x the person's own left.
export const BONES = ['hips', 'spine', 'chest', 'neck', 'head', 'armL', 'foreL', 'handL', 'armR', 'foreR', 'handR', 'thighL', 'shinL', 'footL', 'thighR', 'shinR', 'footR', 'toeL', 'toeR', 'hairA', 'hairB', 'clothF', 'clothB', 'prop'];
export const B = Object.fromEntries(BONES.map((k, i) => [k, i]));
export const PARENT = [-1, 0, 1, 2, 3, 2, 5, 6, 2, 8, 9, 0, 11, 12, 0, 14, 15, 13, 16, 4, 19, 0, 0, 10];
export const KIND = { cloth: 0, skin: 1, hair: 2, face: 3, gloss: 4, glow: 5 };
// where each drawn part sits on the 512 x 1024 sheet, in 0..1 from the top left: x, y, w, h
export const SHEET = { face: [0, 0, 0.5, 0.25], torso: [0, 0.5, 1, 0.25], legs: [0, 0.75, 0.5, 0.25], sleeve: [0.5, 0.75, 0.5, 0.25] };

const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), mix = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = (a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const rgb = (h) => { const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
// a value along a list of [x, y] pairs, eased between them
export const curve = (pts, x) => { if (x <= pts[0][0]) return pts[0][1]; for (let i = 1; i < pts.length; i++) if (x <= pts[i][0]) { const [a, p] = pts[i - 1], [b, q] = pts[i]; return mix(p, q, smooth(a, b, x)); } return pts[pts.length - 1][1]; };
const line = (pts, x) => { if (x <= pts[0][0]) return pts[0][1]; for (let i = 1; i < pts.length; i++) if (x <= pts[i][0]) { const [a, p] = pts[i - 1], [b, q] = pts[i]; return mix(p, q, (x - a) / (b - a)); } return pts[pts.length - 1][1]; };

export class Mesh {
  // thin: keep every other row and column, for people further off
  constructor(thin = false) { this.thin = thin; this.p = []; this.n = []; this.c = []; this.b = []; this.u = []; this.k = []; this.i = []; }
  // rows of points: a skin stretched over them. wrap: the rows are closed rings.
  // bone(r, s) -> [b0, b1, w]; uv(r, s) -> [u, v] on the sheet or null; ink: line weight 0..1
  grid(rows, { wrap = true, color = '#888888', kind = 0, bone, uv = null, ink = 1, cap0 = false, cap1 = false, flip = false, normal = null, shade = null }) {
    if (this.thin && !this.keep) {
      const odd = (n, min, end) => { const q = []; for (let i = 0; i < n; i++) if (n < min || i % 2 === 0 || (end && i === n - 1)) q.push(i); return q; }, r0 = rows.length, s0 = rows[0].length, kr = odd(r0, 5, true), ks = odd(s0, 8, !wrap);
      if (kr.length < r0 || ks.length < s0) { this.keep = true; const v = rows.length - 1, w = wrap ? s0 : s0 - 1; this.grid(kr.map((r) => ks.map((s) => rows[r][s])), { wrap, color, kind, cap0, cap1, flip, bone: (r, s, q) => bone(kr[r], ks[s], q), uv: uv ? (a, b, q) => uv(kr[Math.round(a * (kr.length - 1))] / v, wrap && Math.round(b * ks.length) === ks.length ? 1 : ks[Math.round(b * (wrap ? ks.length : ks.length - 1))] / w, q) : null, ink: typeof ink === 'function' ? (a) => ink(kr[Math.round(a * (kr.length - 1))] / v) : ink, normal: normal ? (q, n, r, s) => normal(q, n, kr[r], s) : null, shade: shade ? (r, s, q) => shade(kr[r], ks[s], q) : null }); this.keep = false; return this; }
    }
    const R = rows.length, S = rows[0].length, cols = wrap ? S + 1 : S, v0 = this.p.length / 3, col = rgb(color), at = (r, s) => rows[clamp(r, 0, R - 1)][wrap ? ((s % S) + S) % S : clamp(s, 0, S - 1)];
    for (let r = 0; r < R; r++) for (let s = 0; s < cols; s++) {
      const q = at(r, s); let n = norm(cross(sub(at(r, s + 1), at(r, s - 1)), sub(at(r + 1, s), at(r - 1, s)))); if (flip) n = n.map((v) => -v);
      if (normal) n = norm(normal(q, n, r, s));
      const bw = bone(r, s % S, q), t = uv ? uv(r / (R - 1), s / (wrap ? S : S - 1), q) : null, sh = shade ? shade(r, s % S, q) : 1;
      this.p.push(q[0], q[1], q[2]); this.n.push(n[0], n[1], n[2]); this.c.push(col[0] * sh, col[1] * sh, col[2] * sh, Math.round((typeof ink === 'function' ? ink(r / (R - 1)) : ink) * 255)); this.b.push(bw[0], bw[1], Math.round(bw[2] * 255), kind); this.u.push(t ? t[0] : -1, t ? t[1] : -1);
    }
    const tri = (a, b, c) => (flip ? this.i.push(a, c, b) : this.i.push(a, b, c));
    for (let r = 0; r < R - 1; r++) for (let s = 0; s < cols - 1; s++) { const a = v0 + r * cols + s, b = a + 1, c = a + cols, d = c + 1; tri(a, b, d); tri(a, d, c); }
    for (const [on, r, sgn] of [[cap0, 0, -1], [cap1, R - 1, 1]]) if (on) {
      const m = [0, 0, 0]; for (let s = 0; s < S; s++) for (let k = 0; k < 3; k++) m[k] += rows[r][s][k] / S;
      const o = norm(sub(m, rows[r - sgn].reduce((a, q) => add(a, q, 1 / S), [0, 0, 0]))), bw = bone(r, 0, m), c0 = this.p.length / 3, off = typeof on === 'number' ? on : 0;
      const top = add(m, o, off), sh = shade ? shade(r, 0, m) : 1;
      this.p.push(top[0], top[1], top[2]); this.n.push(o[0], o[1], o[2]); this.c.push(col[0] * sh, col[1] * sh, col[2] * sh, Math.round((typeof ink === 'function' ? ink(r / (R - 1)) : ink) * 255)); this.b.push(bw[0], bw[1], Math.round(bw[2] * 255), kind); this.u.push(-1, -1);
      for (let s = 0; s < cols; s++) { const q = at(r, s); this.p.push(q[0], q[1], q[2]); const nn = norm(add(o, norm(sub(q, m)), 0.5)); this.n.push(nn[0], nn[1], nn[2]); this.c.push(col[0] * sh, col[1] * sh, col[2] * sh, Math.round((typeof ink === 'function' ? ink(r / (R - 1)) : ink) * 255)); const b2 = bone(r, s % S, q); this.b.push(b2[0], b2[1], Math.round(b2[2] * 255), kind); this.u.push(-1, -1); }
      for (let s = 0; s < cols - 1; s++) { const a = c0 + 1 + s, b = a + 1; if ((sgn > 0) !== flip) this.i.push(c0, a, b); else this.i.push(c0, b, a); }
    }
    return this;
  }
  out() { return { pos: Float32Array.from(this.p), nor: Float32Array.from(this.n), col: Uint8Array.from(this.c.map((v) => clamp(Math.round(v), 0, 255))), bone: Uint8Array.from(this.b), uv: Float32Array.from(this.u), idx: Uint32Array.from(this.i) }; }
}
// a flat ring round the y axis; angle 0 faces ahead and runs to the person's left. sq > 2 squares it off
export function ring(y, cx, cz, rx, rzf, rzb, seg, { sq = 2, mod = null, tilt = 0 } = {}) {
  const out = []; for (let s = 0; s < seg; s++) {
    const a = s / seg * Math.PI * 2 - Math.PI, sn = Math.sin(a), cs = Math.cos(a), k = sq === 2 ? 1 : 1 / (Math.abs(sn) ** sq + Math.abs(cs) ** sq) ** (1 / sq), m = mod ? mod(a) : 1, z = (cs > 0 ? rzf : rzb) * cs * k * m;
    out.push([cx + rx * sn * k * m, y + tilt * z, cz + z]);
  } return out;
}
// a lock of hair or a cord: a flattened tube along a bent line. pts: 3 or 4 control points
export function lock(mesh, pts, w, { th = 0.45, n = 7, color, kind = KIND.hair, bone, out = null, seg = 6, tip = 0.02, root = 0.7, belly = 0.35, ink = 1, id = 0 }) {
  const P = (t) => { const u = 1 - t; if (pts.length === 3) return [0, 1, 2].map((k) => u * u * pts[0][k] + 2 * u * t * pts[1][k] + t * t * pts[2][k]); return [0, 1, 2].map((k) => u * u * u * pts[0][k] + 3 * u * u * t * pts[1][k] + 3 * u * t * t * pts[2][k] + t * t * t * pts[3][k]); };
  const rows = [], norms = [];
  for (let r = 0; r <= n; r++) {
    const t = r / n, c = P(t), d = norm(sub(P(Math.min(1, t + 0.02)), P(Math.max(0, t - 0.02)))), o = out ? out(c, t) : [0, 0, 1];
    const side = norm(cross(d, o)), up = norm(cross(side, d)), ww = w * (t < belly ? mix(root, 1, smooth(0, belly, t)) : Math.max(tip, 1 - ((t - belly) / (1 - belly)) ** 1.7));
    const row = []; for (let s = 0; s < seg; s++) { const a = s / seg * Math.PI * 2, x = Math.cos(a) * ww, y = Math.sin(a) * ww * th; row.push(add(add(c, side, x), up, y)); } rows.push(row); norms.push(up);
  }
  mesh.grid(rows, { color, kind, flip: true, ink: Math.min(ink, w * 9), cap1: 0.001, bone: (r) => bone(r / n), uv: (v, u) => [2 + (id * 0.618) % 1 + u * 0.12, v], normal: (q, nn, r) => add(nn, norms[r], 0.4) });
}

// ---------- the head ----------
const HW = [[0, 0.075], [0.04, 0.142], [0.1, 0.203], [0.2, 0.277], [0.33, 0.33], [0.48, 0.352], [0.62, 0.368], [0.76, 0.352], [0.87, 0.285], [0.95, 0.18], [1, 0.0]];
const HF = [[0, 0.285], [0.06, 0.315], [0.14, 0.335], [0.24, 0.35], [0.36, 0.35], [0.46, 0.345], [0.58, 0.365], [0.72, 0.35], [0.86, 0.27], [0.95, 0.16], [1, 0.0]];
const HB = [[0, -0.2], [0.08, -0.1], [0.18, 0.08], [0.28, 0.24], [0.4, 0.35], [0.55, 0.415], [0.7, 0.415], [0.82, 0.35], [0.92, 0.22], [1, 0.0]];
// a point on the head: angle, height 0 (chin) .. 1 (crown), k: how far out
export function headAt(a, y, k = 1, f = {}) {
  const jaw = f.jaw || 1, w = line(HW, y) * (y < 0.45 ? mix(jaw, 1, smooth(0.05, 0.45, y)) : 1) * (f.wide || 1), cs = Math.cos(a), sn = Math.sin(a), q = cs > 0 ? 2.25 : 2.1, e = 1 / (Math.abs(sn) ** q + Math.abs(cs) ** q) ** (1 / q);
  let z = cs > 0 ? line(HF, y) * cs * e : line(HB, y) * cs * e;
  if (cs > 0) { const n = Math.exp(-((sn / 0.13) ** 2)) * curve([[0.17, 0], [0.265, 1], [0.3, 0.8], [0.46, 0.12], [0.5, 0]], y); z += n * 0.052 * (f.nose || 1); }
  return [w * sn * e * k, (y - 0.5) * (1 + (k - 1) * 0.7) + 0.5, z * k + (k - 1) * 0.02];
}

// ---------- the figure ----------
// d: { heads, build: { sh, chest, waist, hip, limb }, top, lower, shoes, hair, ... }. See cast.js
export function buildFigure(d, thin = false) {
  const m = new Mesh(thin), heads = d.heads || 7.2, k = (heads - 1) / 6.2, bw = { sh: 0.92, chest: 0.66, waist: 0.52, hip: 0.6, limb: 1, belly: 0, bust: 0, ...(d.build || {}) };
  const Y = { ankle: 0.33 * k, knee: 1.92 * k, hip: 3.62 * k, crotch: 3.32 * k, waist: 4.42 * k, chest: 5.25 * k, sh: 5.9 * k, neck: 6.05 * k, chin: heads - 1, top: heads };
  const sw = bw.sh * (0.4 + 0.6 * k), lim = bw.limb * (0.45 + 0.55 * k), hx = 0.31 * (bw.hip / 0.6) * (0.4 + 0.6 * k);
  const elbow = Y.sh - 0.06 - 1.28 * k, wrist = elbow - 1.1 * k, HL = 0.7 * (0.35 + 0.65 * k);
  const J = []; const j = (b, x, y, z = 0) => { J[B[b]] = [x, y, z]; };
  j('hips', 0, Y.hip + 0.12 * k); j('spine', 0, Y.waist); j('chest', 0, Y.chest - 0.35 * k, -0.02); j('neck', 0, Y.neck, -0.05); j('head', 0, Y.chin + 0.12, 0.0);
  for (const [s, L] of [[1, 'L'], [-1, 'R']]) { j('arm' + L, s * (sw - 0.13 * lim), Y.sh - 0.06, -0.03); j('fore' + L, s * (sw - 0.05 * lim), elbow, -0.03); j('hand' + L, s * (sw - 0.03 * lim), wrist, 0); j('thigh' + L, s * hx, Y.hip); j('shin' + L, s * hx * 0.96, Y.knee, 0.02); j('foot' + L, s * hx * 0.94, Y.ankle, -0.02); j('toe' + L, s * hx * 0.96, 0.08 * k, 0.4 * (0.4 + 0.6 * k)); }
  const hd = (q) => [q[0] * HS, Y.chin + (q[1]) * HS, q[2] * HS + 0.03], HS = d.headScale || 1;
  j('hairA', ...(d.tail ? hd([0, d.tail.y, -0.42]) : hd([0, 0.4, -0.3]))); j('hairB', ...(d.tail ? hd([0, d.tail.y - 0.55, -0.55]) : hd([0, -0.2, -0.35])));
  j('clothF', 0, Y.hip + 0.1 * k, 0.15); j('clothB', 0, Y.hip + 0.1 * k, -0.15); j('prop', -(sw - 0.03 * lim), wrist - HL * 0.5, 0.05);

  // ---- weights ----
  const trunk = (q) => { const y = q[1]; if (y < Y.waist - 0.25 * k) return [B.hips, B.spine, 0]; if (y < Y.waist + 0.35 * k) return [B.hips, B.spine, smooth(Y.waist - 0.25 * k, Y.waist + 0.35 * k, y)]; if (y < Y.chest + 0.05) return [B.spine, B.chest, smooth(Y.waist + 0.35 * k, Y.chest, y)]; return [B.chest, B.neck, smooth(Y.sh, Y.neck + 0.12, y)]; };
  const limb = (a, b, y0, h) => (r, s, q) => [B[a], B[b], 1 - smooth(y0 - h, y0 + h, q[1])];
  // cloth below the hips follows the legs in front and lags behind
  const skirtW = (q) => { const w = smooth(Y.hip + 0.3 * k, Y.crotch - 0.9 * k, q[1]); return [B.hips, q[2] > 0 ? B.clothF : B.clothB, clamp(w * 1.05, 0, 1) * clamp(Math.abs(q[2]) * 6, 0.35, 1)]; };
  const TX = SHEET.torso, onTorso = (y0, y1) => (v, u, q) => [TX[0] + u * TX[2], TX[1] + TX[3] * clamp(1 - (q[1] - y0) / (y1 - y0), 0.004, 0.996)];
  const fold = (seed, amt) => (y) => (a) => 1 + amt * (Math.sin(a * 3 + y * 5.1 + seed) * 0.5 + Math.sin(a * 5 - y * 9.3 + seed * 2.1) * 0.35);

  // ---- trunk: hips, chest, shoulders. Widths by height ----
  const top = d.top || {}, tc = top.color || '#445566', slack = top.slack === undefined ? 0.06 : top.slack;
  const TW = [[Y.crotch - 0.25 * k, bw.hip * 0.86], [Y.hip, bw.hip], [Y.waist, bw.waist], [Y.chest - 0.15 * k, bw.chest], [Y.chest + 0.25 * k, bw.chest * 1.05], [Y.sh - 0.28 * k, sw * 0.93], [Y.sh - 0.1 * k, sw * 0.86], [Y.sh + 0.02, sw * 0.66], [Y.sh + 0.1, sw * 0.46], [Y.neck, 0.27 * HS], [Y.neck + 0.16, 0.2 * HS]];
  const TF = [[Y.crotch - 0.25 * k, bw.hip * 0.55], [Y.hip, bw.hip * 0.6 + bw.belly * 0.4], [Y.waist, bw.waist * 0.68 + bw.belly], [Y.chest - 0.2 * k, bw.chest * 0.62 + bw.belly * 0.55 + bw.bust * 0.5], [Y.chest + 0.05 * k, bw.chest * 0.64 + bw.belly * 0.2 + bw.bust], [Y.sh - 0.1, bw.chest * 0.45], [Y.sh + 0.03, 0.26], [Y.neck, 0.2 * HS], [Y.neck + 0.16, 0.17 * HS]];
  const TB = [[Y.crotch - 0.25 * k, bw.hip * 0.62], [Y.hip, bw.hip * 0.72], [Y.waist, bw.waist * 0.6], [Y.chest, bw.chest * 0.66], [Y.sh - 0.1, bw.chest * 0.6], [Y.sh + 0.03, 0.34], [Y.neck, 0.24 * HS], [Y.neck + 0.16, 0.2 * HS]];
  const body = (y0, y1, n, { off = 0, low = 0, flare = 0, amt = 0.02, seg = 22, seed = 0 } = {}) => {
    const rows = [], f = fold(seed, amt); for (let r = 0; r <= n; r++) { const y = mix(y0, y1, r / n), g = off + low * smooth(Y.waist + 0.2 * k, Y.waist - 0.3 * k, y) + flare * smooth(Y.waist, y0, y) + slack * Math.exp(-(((y - Y.waist) / (0.5 * k)) ** 2)) * 1.1; rows.push(ring(y, 0, curve([[Y.hip, 0], [Y.chest, -0.02], [Y.neck, -0.05]], y), curve(TW, y) + g, curve(TF, y) + g, curve(TB, y) + g, seg, { sq: 2.3, mod: f(y), tilt: y > Y.sh - 0.1 ? 0.25 : 0 })); } return rows;
  };
  const lower = d.lower || {}, lc = lower.color || '#333344', long = top.hem === undefined ? Y.hip - 0.12 * k : Y.hip - top.hem * k;
  if (lower.type !== 'none') m.grid(body(Y.crotch - 0.16 * k, Y.waist + 0.12 * k, 6, { off: 0.0, seg: 20 }), { color: lc, bone: (r, s, q) => trunk(q), cap0: 0.05 });
  const coat = long < Y.crotch;
  m.grid(body(long, Y.neck + (top.collar === 'high' ? 0.17 : 0.03), coat ? 18 : 13, { off: 0.035, low: heads < 6 || d.apron ? (lower.type === 'skirt' ? 0.07 : coat ? 0.09 : 0.02) : lower.type === 'skirt' ? 0.125 : coat ? 0.12 : 0.075, /* a grown person's jacket hangs clear of what is under it, unless an apron holds it */ flare: top.flare || 0.03, amt: top.fold || 0.022, seg: 24, seed: d.seed || 0 }), { color: tc, uv: onTorso(long, Y.neck + 0.17), bone: (r, s, q) => (q[1] < Y.hip + 0.1 && coat ? skirtW(q) : trunk(q)) });
  // the neck, and the collar standing round it
  m.grid([0, 1, 2, 3].map((r) => { const t = r / 3; return ring(mix(Y.neck - 0.1, Y.chin + 0.22, t), 0, mix(-0.05, -0.03, t), (0.2 + 0.03 * (1 - t)) * HS * (bw.neck || 1), 0.19 * HS * (bw.neck || 1), 0.2 * HS, 12); }), { color: d.skin, kind: KIND.skin, shade: (r) => [1, 0.94, 0.7, 0.55][r], bone: (r) => [B.neck, B.head, r / 3 * 0.6] });
  if (top.collar === 'fold' || top.collar === 'stand') {
    const cc = top.collarColor || tc, st = top.collar === 'stand', rows = []; for (let r = 0; r <= 3; r++) { const t = r / 3; rows.push(ring(Y.neck + (st ? mix(-0.03, 0.17, t) : mix(0.13, -0.07, t)), 0, -0.05, HS * (st ? 0.27 - t * 0.02 : mix(0.225, 0.36, t)), HS * (st ? 0.24 : mix(0.2, 0.33, t)), HS * (st ? 0.26 : mix(0.22, 0.33, t)), 16, { tilt: 0.42, mod: (a) => (Math.abs(a) < 0.35 ? 0.94 : 1) })); }
    m.grid(rows, { color: cc, flip: !st, bone: () => [B.chest, B.neck, 0.35], ink: 0.8 });
  }

  // ---- sleeves, forearms, hands ----
  const sl = top.sleeve || 'long', wide = top.sleeveWide || 0;
  for (const [s, L] of [[1, 'L'], [-1, 'R']]) {
    const ax = (y) => s * mix(sw - 0.03 * lim, sw - 0.13 * lim, smooth(wrist, Y.sh, y)), az = (y) => mix(0, -0.03, smooth(wrist, elbow, y));
    const end = sl === 'long' ? wrist + 0.06 * k : sl === 'half' ? elbow - 0.22 * k : sl === 'rolled' ? elbow - 0.28 * k : elbow + 0.55 * k;
    const aw = limb('arm' + L, 'fore' + L, elbow, 0.26 * k), foreW = (r, i, q) => (q[1] < wrist + 0.12 * k ? [B['fore' + L], B['hand' + L], 1 - smooth(wrist - 0.1 * k, wrist + 0.14 * k, q[1])] : aw(r, i, q));
    const RS = [[wrist, 0.115], [elbow - 0.35 * k, 0.165], [elbow, 0.15], [elbow + 0.5 * k, 0.17], [Y.sh - 0.3 * k, 0.2], [Y.sh + 0.02, 0.19]];
    if (sl !== 'long') m.grid([0, 1, 2, 3, 4, 5, 6].map((r) => { const y = mix(wrist - 0.04, end + 0.1, r / 6), q = curve(RS, y) * lim; return ring(y, ax(y), az(y), q * 0.92, q, q, 10); }), { color: d.skin, kind: KIND.skin, bone: foreW });
    const n = 14, rows = [], f = fold(s * 2 + (d.seed || 0), 0.05); for (let r = 0; r <= n; r++) {
      const y = mix(end, Y.sh + 0.0, r / n), t = r / n, bag = 0.05 + wide * smooth(0.65, 0, t), el = Math.exp(-(((y - elbow) / (0.22 * k)) ** 2)), cuff = sl === 'long' && !wide ? smooth(0.1, 0, t) : 0;
      let q = curve(RS, y) * lim + bag * (1 - cuff * 0.75) + el * 0.012; 
      const drop = wide * smooth(0.5, 0, t) * 0.9; // a wide sleeve hangs away behind the wrist
      // the cap of the shoulder: the outer side rounds over and runs into the slope of the neck, the inner side stays in the body
      const u = clamp((y - (Y.sh - 0.52 * k)) / (0.54 * k), 0, 1), rx = q * (wide ? mix(0.7, 1, t) : 0.98), inn = ax(y) * s - rx, ou = mix(inn, ax(y) * s + rx, Math.sqrt(Math.max(0.0, 1 - u ** 2.6))), fz = mix(1, Math.sqrt(Math.max(0, 1 - u ** 3)), 0.7);
      rows.push(ring(y - drop * 0.12, s * (inn + ou) / 2, az(y) - drop * 0.5 - 0.02 * u, Math.max(0.02, (ou - inn) / 2), q * fz, q * fz + drop * 0.9, 14, { mod: (a) => f(y * 1.6)(a) + el * 0.05 * Math.sin(y * 34 + a) }));
    }
    // near the seam the sleeve stays with the chest, the inner side most: a lifted arm no longer stands the shoulder up like a pad
    const seam = (r, i, q) => (q[1] < Y.sh - 0.42 * k ? aw(r, i, q) : [B['arm' + L], B.chest, smooth(Y.sh - 0.42 * k, Y.sh, q[1]) * mix(0.55, 1, clamp((ax(q[1]) * s - q[0] * s) / 0.16 + 0.5, 0, 1))]);
    const SX = SHEET.sleeve; m.grid(rows, { color: top.sleeveColor || tc, uv: (v, u) => [SX[0] + 0.004 + u * (SX[2] - 0.008), SX[1] + SX[3] * (0.996 - v * 0.992)], bone: heads < 6 ? aw : seam, cap1: 0.01, cap0: -0.03, ink: (v) => 1 - smooth(0.8, 0.9, v) });
    if (sl === 'rolled') { const y = end; m.grid([0, 1, 2, 3].map((r) => { const q = curve(RS, y) * lim + 0.075 - (r === 0 || r === 3 ? 0.02 : 0); return ring(y - 0.03 + r * 0.055, ax(y), az(y), q, q, q, 12); }), { color: top.cuff || tc, bone: aw, shade: () => 1.06 }); }
    hand(m, [ax(wrist), wrist, 0], s, HL, L, d);
  }

  // ---- legs or a skirt ----
  const lt = lower.type || 'pants', shoe = d.shoes || {}, sk = (0.4 + 0.6 * k);
  if (lt === 'skirt' || lt === 'kimono') {
    const y1 = Y.waist + 0.1 * k, y0 = lower.len === undefined ? 0.55 * k : lower.len * k, n = 14, rows = [], kim = lt === 'kimono', fl = kim ? 0.02 : lower.flare === undefined ? 0.4 : lower.flare, pl = kim ? 0 : lower.pleats === undefined ? 9 : lower.pleats;
    for (let r = 0; r <= n; r++) { const y = mix(y0, y1, r / n), t = 1 - r / n, g = 0.045 + fl * t ** 1.2 * 0.62 - (kim ? 0.16 * smooth(0.45, 1, t) : 0); const base = Math.max(y, Y.hip); const f = 0.055 * smooth(0.1, 1, t); rows.push(ring(y, 0, 0, curve(TW, base) + g, (curve(TF, base) + g) * (kim ? 1 : 1.12), (curve(TB, base) + g) * (kim ? 0.95 : 1.05), kim ? 22 : 36, { sq: kim ? 2.6 : 2, mod: (a) => 1 + (pl ? f * Math.sin(a * pl + Math.sin(a * 2) * 0.8) : 0.012 * Math.sin(a * 4 + y * 3)) })); }
    const LX = SHEET.legs; m.grid(rows, { color: lc, uv: (v, u) => [LX[0] + 0.004 + u * (LX[2] - 0.008), LX[1] + LX[3] * (0.996 - v * 0.992)], bone: (r, i, q) => skirtW(q), cap0: 0.06 });
  }
  for (const [s, L] of [[1, 'L'], [-1, 'R']]) {
    const lx = (y) => s * mix(hx * 0.94, hx, smooth(Y.ankle, Y.hip, y)), W = limb('thigh' + L, 'shin' + L, Y.knee, 0.3 * k);
    const LR = [[Y.ankle, 0.125], [Y.knee - 0.75 * k, 0.215], [Y.knee, 0.19], [Y.knee + 0.6 * k, 0.26], [Y.crotch, 0.33], [Y.hip, 0.33]];
    const bare = lt === 'skirt' || lt === 'kimono' || lt === 'shorts', cut = lt === 'shorts' ? Y.knee + 0.35 * k : 0.2 * k, slim = lower.slim ? 0.0 : lower.wide || 0.075;
    if (bare || shoe.type === 'geta') m.grid([0, 1, 2, 3, 4, 5, 6, 7].map((r) => { const y = mix(Y.ankle - 0.12 * k, bare ? Y.knee + 0.9 * k : Y.ankle + 0.4 * k, r / 7), q = curve(LR, y) * lim; return ring(y, lx(y), 0, q * 0.95, q, q * (1 + 0.12 * Math.exp(-(((y - (Y.knee - 0.6 * k)) / 0.3) ** 2))), 12); }), { color: d.sock || d.skin, kind: d.sock ? 0 : KIND.skin, bone: (r, i, q) => (q[1] < Y.ankle + 0.1 ? [B['shin' + L], B['foot' + L], 1 - smooth(Y.ankle - 0.08, Y.ankle + 0.1, q[1])] : W(r, i, q)) });
    if (!bare || lt === 'shorts') {
      const n = lt === 'shorts' ? 6 : 17, rows = [], f = fold(s * 3, lower.slim ? 0.012 : 0.035);
      for (let r = 0; r <= n; r++) { const y = mix(cut, Y.hip + 0.05, r / n), t = r / n, kn = Math.exp(-(((y - Y.knee) / (0.24 * k)) ** 2)), stack = lower.slim ? 0 : smooth(0.16, 0.02, t); const q = curve(LR, Math.max(y, Y.ankle)) * lim + slim * smooth(1, 0.7, t) + (lower.wide ? lower.wide * smooth(0.6, 0, t) * 0.8 : 0); rows.push(ring(y, lx(y), -0.01, q * 0.95, q, q, 16, { sq: 2.2, mod: (a) => f(y * 1.3)(a) + (kn * 0.035 + stack * 0.045) * Math.sin(y * 24 + a * 1.2) })); }
      const LX = SHEET.legs; m.grid(rows, { color: lc, uv: (v, u) => [LX[0] + 0.004 + u * (LX[2] - 0.008), LX[1] + LX[3] * (0.996 - v * 0.992)], bone: (r, i, q) => (q[1] > Y.hip - 0.25 * k ? [B['thigh' + L], B.hips, smooth(Y.hip - 0.25 * k, Y.hip + 0.12, q[1])] : W(r, i, q)), cap0: -0.02 });
    }
    foot(m, [lx(Y.ankle), 0, -0.02], s, sk * (shoe.size || 1), L, shoe, Y.ankle, d);
  }

  // ---- apron: a cloth in front, tied round the waist ----
  if (d.apron) {
    const A = d.apron, y1 = A.bib ? Y.chest + 0.28 * k : Y.waist + 0.08 * k, y0 = (A.len === undefined ? 1.75 : A.len) * k, n = 14, S = 13, rows = [], sp = A.span || 1.25, off = 0.075 + (top.slack || 0.06) * 0.5;
    for (let r = 0; r <= n; r++) {
      const y = mix(y0, y1, r / n), base = Math.max(y, Y.hip - 0.1), t = clamp((Y.waist - y) / (Y.waist - y0), 0, 1), sp2 = y > Y.waist + 0.1 ? mix(sp, 0.62, smooth(Y.waist + 0.1, Y.waist + 0.5 * k, y)) : sp; const pt = (a, o) => { const g = 0.075 + off + o + (0.1 + (lower.type === 'skirt' ? (lower.flare || 0) * 0.42 : 0)) * t + (y < Y.waist ? 0.03 : 0), w = curve(TW, base) + g, f = curve(TF, base) + g + 0.02 * Math.sin(a * 6 + y * 2) * t; const e = heads < 6 || d.obi ? 1 : 2 / 2.3, sn = Math.sin(a), cs = Math.cos(a); /* the same squareness as the jacket under it, so its corners stay covered */ return [w * Math.sign(sn) * Math.abs(sn) ** e, y, f * Math.sign(cs) * Math.abs(cs) ** e]; };
      const row = []; for (let i = 0; i < S; i++) row.push(pt(mix(-sp2, sp2, i / (S - 1)), 0)); for (let i = S - 1; i >= 0; i--) row.push(pt(mix(-sp2, sp2, i / (S - 1)), -0.035)); rows.push(row);
    }
    m.grid(rows, { color: A.color, bone: (r, s, q) => (q[1] < Y.hip + 0.15 ? [B.hips, B.clothF, smooth(Y.hip + 0.25 * k, Y.crotch - 0.8 * k, q[1])] : trunk(q)), cap0: 0.001 });
    m.grid([0, 1, 2].map((r) => ring(Y.waist + (0.02 + r * 0.05) * k, 0, 0, curve(TW, Y.waist) + 0.14, curve(TF, Y.waist) + 0.14, curve(TB, Y.waist) + 0.13, 22, { sq: 2.3 })), { color: A.tie || A.color, bone: (r, s, q) => trunk(q), shade: () => 0.92 });
    for (const s of [1, -1]) lock(m, [[0, Y.waist + 0.05 * k, -curve(TB, Y.waist) - 0.12], [s * 0.16, Y.waist - 0.2 * k, -curve(TB, Y.waist) - 0.22], [s * 0.14, Y.waist - 0.75 * k, -curve(TB, Y.waist) - 0.24]], 0.05, { color: A.tie || A.color, kind: 0, tip: 0.6, bone: (t) => [B.hips, B.clothB, t * 0.7] });
    if (A.bib) for (const s of [1, -1]) lock(m, [[s * 0.33, y1 - 0.05, curve(TF, y1) + 0.1], [s * 0.42, Y.sh + 0.25, 0.1], [s * 0.2, Y.chest, -curve(TB, Y.chest) - 0.08]], 0.05, { color: A.tie || A.color, kind: 0, tip: 0.9, root: 1, n: 9, bone: () => [B.chest, B.chest, 0], out: (c) => [c[0] * 0.3, 0.5, c[2] + 0.1] });
  }
  if (d.obi) m.grid([0, 1, 2, 3].map((r) => { const y = Y.waist + mix(-0.18, 0.34, r / 3) * k; return ring(y, 0, 0, curve(TW, y) + 0.11, curve(TF, y) + 0.11, curve(TB, y) + 0.11, 22, { sq: 2.3 }); }), { color: d.obi, bone: (r, s, q) => trunk(q) });
  if (d.belt) m.grid([0, 1].map((r) => { const y = Y.waist + mix(-0.09, 0.02, r) * k; return ring(y, 0, 0, curve(TW, y) + 0.085, curve(TF, y) + 0.085, curve(TB, y) + 0.08, 22, { sq: 2.3 }); }), { color: d.belt, bone: (r, s, q) => trunk(q) });
  if (d.scarf) { m.grid([0, 1, 2, 3, 4].map((r) => { const t = r / 4, q = 0.29 + 0.085 * Math.sin(t * Math.PI); return ring(Y.neck + mix(-0.05, 0.24, t), 0, -0.03, q, q * 0.98, q, 14, { tilt: 0.2, mod: (a) => 1 + 0.05 * Math.sin(a * 5 + t * 6) }); }), { color: d.scarf, bone: () => [B.chest, B.neck, 0.5] }); lock(m, [[0.14, Y.neck, 0.28], [0.2, Y.chest, 0.52], [0.16, Y.waist, 0.46]], 0.13, { color: d.scarf, kind: 0, tip: 0.8, th: 0.25, bone: (t) => [B.chest, B.spine, t * 0.5] }); }
  if (d.pack) { // a school satchel
    const x = 0.36, h0 = Y.waist - 0.05, h1 = Y.sh + 0.02, z = -curve(TB, Y.chest) - 0.05, rows = []; for (let r = 0; r <= 5; r++) { const t = r / 5, g = r === 0 || r === 5 ? 0.8 : 1; const row = []; for (const [a, b] of [[-1, 0], [-1, -0.85], [-0.8, -1], [0.8, -1], [1, -0.85], [1, 0]]) row.push([a * x * g, mix(h0, h1, t), z + b * 0.33 * g]); rows.push(row.reverse()); }
    m.grid(rows, { color: d.pack, kind: KIND.gloss, bone: () => [B.chest, B.spine, 0.2], cap0: 0.02, cap1: 0.03 });
    for (const s of [1, -1]) lock(m, [[s * 0.25, h1, z], [s * 0.36, Y.sh + 0.42, 0.12], [s * 0.42, Y.chest, 0.5], [s * 0.4, Y.waist + 0.1, z]], 0.055, { color: d.pack, kind: 0, tip: 1, root: 1, n: 10, bone: () => [B.chest, B.chest, 0], out: (c) => [c[0], 0.3, c[2]] });
  }

  // ---- head and hair ----
  const f = d.face || {}, HN = 17, HSG = 26, rows = []; for (let r = 0; r <= HN; r++) { const y = (r / HN) ** 0.9; const row = []; for (let s = 0; s < HSG; s++) row.push(hd(headAt(s / HSG * Math.PI * 2 - Math.PI, Math.min(0.995, y), 1, f))); rows.push(row); }
  const FX = SHEET.face, c0 = hd([0, 0.52, -0.02]);
  m.grid(rows, { color: d.skin, kind: KIND.face, bone: () => [B.head, B.neck, 0], cap0: 0.02, uv: (v, u, q) => { const x = q[0] / HS, y = (q[1] - Y.chin) / HS; return q[2] < 0.06 ? null : [FX[0] + FX[2] * clamp(0.5 + x / 0.86, 0.01, 0.99), FX[1] + FX[3] * clamp(1 - y / 0.86, 0.01, 0.99)]; }, normal: (q, n) => { const o = norm(sub(q, c0)); return [mix(n[0], o[0], 0.75), mix(n[1], o[1] * 0.8, 0.8), mix(n[2], o[2], 0.7)]; } });
  // ears
  if (!f.noEars) for (const s of [1, -1]) { const c = hd(headAt(s * 1.62, 0.36, 1.0, f)); m.grid([0, 1, 2, 3].map((r) => { const t = r / 3, row = []; for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2 * s, q = [1, 1.12, 0.9, 0.5][r]; row.push([c[0] + s * (t * 0.05 - 0.02) * HS, c[1] + Math.sin(a) * 0.098 * q * HS, c[2] + Math.cos(a) * 0.055 * q * HS - t * 0.02]); } return row; }), { color: d.skin, kind: KIND.skin, flip: false, bone: () => [B.head, B.neck, 0], cap1: -0.01 }); }
  hair(m, d, hd, HS, Y, f);
  props(m, d, J, Y, { sw, lim, wrist, HL, k });
  return { ...m.out(), joints: J, Y, k, heads, hx, HS };
}

// a hand hanging at the side: palm to the thigh, fingers a little curled, the thumb ahead
function hand(m, w, s, L, B2, d) {
  const b = () => [B['hand' + B2], B['fore' + B2], 0], col = d.gloves || d.skin, kind = d.gloves ? 0 : KIND.skin, t = L;
  const rows = []; for (let r = 0; r <= 4; r++) { const v = r / 4, y = w[1] + 0.05 - v * 0.46 * t - 0.03, wz = mix(0.1, 0.205, smooth(0, 0.7, v)) * t, wx = mix(0.095, 0.075, v) * t; rows.push(ring(y, w[0] - s * 0.015 * v, w[2] + 0.01, wx, wz, wz, 10, { sq: 2.4 }).reverse()); }
  m.grid(rows, { color: col, kind, bone: (r) => (r === 0 ? [B['fore' + B2], B['hand' + B2], 0.6] : b()), cap1: 0.02 });
  const k0 = w[1] - 0.42 * t; for (let i = 0; i < 4; i++) {
    const z = w[2] + (0.135 - i * 0.09) * t, len = [0.36, 0.41, 0.38, 0.3][i] * t, cu = [0.3, 0.42, 0.5, 0.56][i], x = w[0] - s * 0.015;
    lock(m, [[x, k0 + 0.03, z], [x - s * 0.02 * t, k0 - len * 0.55, z + 0.005], [x - s * cu * len * 0.75, k0 - len * (1 - cu * 0.25), z]], 0.052 * t, { color: col, kind, th: 0.95, tip: 0.6, root: 0.95, belly: 0.3, seg: 6, n: 4, bone: b, out: () => [s, 0, 0], ink: 0.6 });
  }
  lock(m, [[w[0] - s * 0.02, w[1] - 0.12 * t, w[2] + 0.12 * t], [w[0] - s * 0.05 * t, w[1] - 0.26 * t, w[2] + 0.3 * t], [w[0] - s * 0.1 * t, w[1] - 0.48 * t, w[2] + 0.27 * t]], 0.06 * t, { color: col, kind, th: 0.95, tip: 0.6, root: 1, seg: 6, n: 4, bone: b, out: () => [s, 0, 0.4], ink: 0.6 });
}
// a shoe with a sole; the front bends with the toes
function foot(m, a, s, z, L, sh, ankle, d) {
  const type = sh.type || 'shoe', col = sh.color || '#2a2628', FB = B['foot' + L], TB2 = B['toe' + L], bone = (r, i, q) => [FB, TB2, smooth(a[2] + 0.28 * z, a[2] + 0.5 * z, q[2])];
  const W = [[-0.26, 0.09], [-0.18, 0.15], [0, 0.155], [0.25, 0.185], [0.42, 0.19], [0.6, 0.15], [0.7, 0.07]], H = type === 'boot' ? [[-0.26, 0.4], [0, 0.5], [0.16, 0.42], [0.35, 0.24], [0.6, 0.2], [0.7, 0.1]] : [[-0.26, 0.28], [-0.1, 0.34], [0.08, 0.32], [0.25, 0.22], [0.45, 0.165], [0.62, 0.14], [0.7, 0.07]];
  const sole = type === 'geta' ? 0.17 : type === 'sneaker' ? 0.09 : 0.06, up = type === 'geta' ? d.skin : col, zs = [-0.27, -0.24, -0.16, -0.04, 0.1, 0.24, 0.38, 0.5, 0.6, 0.67, 0.71];
  const toe = (t) => a[0] + s * 0.05 * smooth(0, 0.7, t) * z;
  const rows = zs.map((t) => { const w = line(W, t) * z, h = line(H, t) * z, row = []; for (let i = 0; i < 12; i++) { const g = i / 12 * Math.PI * 2, cs = Math.cos(g), sn = Math.sin(g); row.push([toe(t) + cs * w * (sn > 0 ? 1 - sn * 0.28 : 1), sole * z + Math.max(0, h * 0.42 + sn * h * 0.58), a[2] + t * z]); } return row; });
  m.grid(rows, { color: type === 'geta' && d.tabi ? d.tabi : up, kind: type === 'geta' && !d.tabi ? KIND.skin : type === 'shoe' || type === 'boot' ? KIND.gloss : 0, bone, cap0: 0.01, cap1: 0.01 });
  const sr = zs.map((t) => { const w = (line(W, t) + 0.016) * z * (type === 'geta' ? 1.02 : 1), row = []; for (const [x, y] of [[1, 0.15], [1, 1], [0, 1.05], [-1, 1], [-1, 0.15], [0, 0]]) row.push([toe(t) + x * w, y * sole * z, a[2] + t * z]); return row; });
  m.grid(sr, { color: sh.sole || '#1c1a1e', bone, cap0: 0.01, cap1: 0.01, ink: 0.7 });
  if (type === 'geta') for (const q of [1, -1]) lock(m, [[toe(0.45), 0.32 * z, a[2] + 0.47 * z], [toe(0.2) + q * 0.1 * z, 0.42 * z, a[2] + 0.26 * z], [toe(0) + q * 0.17 * z, 0.18 * z, a[2] + 0.02]], 0.032, { color: sh.thong || '#7a2a2a', kind: 0, tip: 1, root: 1, n: 5, bone: () => [FB, TB2, 0.3], out: () => [0, 1, 0] });
  if (type === 'shoe' || type === 'sneaker') m.grid([0, 1, 2].map((r) => ring(ankle * 0.9 + r * 0.06, a[0], a[2], 0.14 * z, 0.15 * z, 0.16 * z, 12)), { color: d.sock || '#e8e2d6', bone: () => [FB, B['shin' + L], 0.4] });
}

// ---------- hair, hats ----------
function hair(m, d, hd, HS, Y, f) {
  const h = d.hair || {}, col = h.color || '#1c1a20', st = h.style; let id = 0;
  const hb = () => [B.head, B.neck, 0], outer = (c) => norm([c[0], (c[1] - Y.chin - 0.6 * HS) * 0.5, c[2]]);
  const at = (a, y, k) => hd(headAt(a, y, k, f));
  // one lock: from the crown down over the head and on. a0: where it starts, a: where it hangs, y1: how low it ends
  const L = (a0, a, y1, w, o = {}) => {
    const k = o.k || 1.1, ya = o.ya === undefined ? 0.97 : o.ya, mid = o.mid === undefined ? 0.74 : o.mid, p0 = at(a0, ya, o.k0 || 1.02), p1 = at(mix(a0, a, 0.6), mid + 0.12, k + 0.1 + (o.puff || 0)), low = Math.max(y1, 0.32);
    const p2 = at(a, mix(low, mid, 0.45), k + 0.06 + (o.puff || 0)), p3q = at(a + (o.curl || 0), low, k + (o.flare || 0)), p3 = [p3q[0] + (o.dx || 0), p3q[1] + (y1 - low) * HS, p3q[2] + (o.dz || 0)];
    lock(m, [p0, p1, p2, p3], w * HS, { color: o.color || col, th: o.th || 0.42, n: o.n || 8, belly: o.belly || 0.55, root: o.root || 0.55, tip: o.tip || 0.03, out: outer, id: id++, bone: o.bone || hb });
  };
  // the cap the locks grow from: hairline by angle
  const cap = (line2, k = 1.05, c = col, ink = 1) => { const S = 28, rows = []; for (let r = 0; r <= 8; r++) { const row = []; for (let s = 0; s < S; s++) { const a = s / S * Math.PI * 2 - Math.PI, y0 = line2(Math.abs(a)); row.push(at(a, mix(y0, 0.998, (r / 8) ** 0.85), k * (r === 0 ? 0.985 : 1))); } rows.push(row); } m.grid(rows, { color: c, kind: KIND.hair, bone: hb, ink, uv: (v, u) => [2.3 + u * 3, 1 - v * 0.8] }); };
  const back = (y0, k = 1.06) => cap((a) => curve([[0, 0.8], [0.9, 0.74], [1.25, 0.5], [1.7, 0.42], [2.1, y0], [3.15, y0]], a), k);
  const sweep = (n, a0, a1, fn) => { for (let i = 0; i < n; i++) { const t = n === 1 ? 0.5 : i / (n - 1); const q = fn(t, i); L(...q); } void a0; void a1; };
  const J = (i, k) => (Math.sin(i * 12.9898 + k * 4.1) * 43758.5453 % 1 + 1) % 1; // a steady scatter

  if (st === 'bob') { // black, cut at the jaw, a full fringe
    back(0.2, 1.08);
    sweep(17, 0, 0, (t, i) => { const a = mix(0.98, Math.PI * 2 - 0.98, t); const front = Math.min(t, 1 - t) < 0.07; return [a * 0.98, a, (front ? -0.02 : 0.03) + J(i, 1) * 0.045, 0.115, { k: 1.13, puff: 0.03, curl: (t < 0.5 ? -1 : 1) * 0.1, belly: 0.8, tip: 0.25, flare: front ? 0.02 : 0.04 }]; });
    sweep(9, 0, 0, (t, i) => [mix(-0.5, 0.5, t), mix(-0.86, 0.86, t), 0.5 + J(i, 2) * 0.045 - Math.abs(t - 0.5) * 0.05, 0.088, { k: 1.08, puff: 0.03, belly: 0.7, tip: 0.12, n: 7 }]);
  } else if (st === 'long') { // long, brown, gathered low, a parted fringe
    back(0.12, 1.07);
    sweep(13, 0, 0, (t, i) => { const a = mix(1.35, Math.PI * 2 - 1.35, t); return [a, mix(a, Math.PI, 0.25), -0.75 - 0.5 * Math.sin(t * Math.PI) - J(i, 1) * 0.12, 0.13, { k: 1.12, puff: 0.03, belly: 0.75, n: 11, dz: 0.03, bone: (v) => (v < 0.45 ? [B.head, B.hairA, 0] : [B.head, B.hairA, smooth(0.45, 0.8, v)]) }]; });
    for (const s of [1, -1]) { sweep(4, 0, 0, (t, i) => [s * 0.15, s * mix(0.6, 1.3, t), mix(0.56, 0.05, t) - J(i, 3) * 0.05, 0.095, { k: 1.09, puff: 0.05, belly: 0.55, tip: 0.05, n: 9, curl: s * 0.1 }]); L(s * 1.0, s * 1.35, -0.42, 0.08, { k: 1.12, belly: 0.4, n: 10, dz: 0.1, dx: s * 0.02 }); }
  } else if (st === 'tail') { // tied up high, a runner
    back(0.24, 1.035);
    sweep(12, 0, 0, (t, i) => [mix(1.0, Math.PI * 2 - 1.0, t), Math.PI + (t - 0.5) * 0.5, 0.72, 0.1, { k: 1.05, mid: 0.8, ya: mix(0.62, 0.4, Math.sin(t * Math.PI)), k0: 1.05, belly: 0.4, th: 0.3 }]);
    for (const s of [1, -1]) { sweep(3, 0, 0, (t, i) => [s * 0.12, s * mix(0.35, 0.95, t), mix(0.56, 0.4, t) - J(i, 5) * 0.06, 0.07, { k: 1.07, puff: 0.05, belly: 0.4 }]); L(s * 1.1, s * 1.36, 0.08, 0.045, { k: 1.08, belly: 0.4 }); }
    const r0 = hd([0, 0.8, -0.47]); for (let i = 0; i < 6; i++) { const q = (i - 2.5) / 2.5, w = J(i, 7); lock(m, [r0, [q * 0.1 * HS, r0[1] + 0.22 * HS, r0[2] - 0.3 * HS], [q * 0.16 * HS, r0[1] - 0.35 * HS, r0[2] - 0.42 * HS], [q * 0.22 * HS, r0[1] - (0.95 + w * 0.3) * HS, r0[2] - (0.16 + 0.12 * w) * HS]], 0.1 * HS, { color: col, n: 9, th: 0.6, belly: 0.5, id: id++, out: (c) => [c[0] * 0.5, 0.2, -1], bone: (t) => (t < 0.5 ? [B.head, B.hairA, smooth(0.0, 0.3, t)] : [B.hairA, B.hairB, smooth(0.45, 0.8, t)]) }); }
    m.grid([0, 1, 2].map((r) => ring(0, 0, 0, 0.09, 0.09, 0.09, 8).map((p) => [r0[0] + p[0], r0[1] + p[2] + 0.02 * HS, r0[2] + 0.03 - r * 0.045])), { color: h.tie || '#e8e2d6', kind: 0, bone: hb, flip: true });
  } else if (st === 'tails') { // a little girl's two tails
    back(0.2, 1.06);
    sweep(9, 0, 0, (t, i) => [mix(-0.4, 0.4, t), mix(-1.0, 1.0, t), 0.5 + J(i, 2) * 0.05 - Math.abs(t - 0.5) * 0.12, 0.09, { k: 1.09, puff: 0.03, belly: 0.65, tip: 0.1, n: 7 }]);
    for (const s of [1, -1]) {
      sweep(6, 0, 0, (t) => [s * mix(0.5, 3.05, t), s * mix(1.5, 2.0, t), 0.42, 0.11, { k: 1.07, mid: 0.7, belly: 0.4, th: 0.3 }]);
      const r0 = hd([s * 0.4, 0.44, -0.12]); m.grid([0, 1, 2].map((r) => ring(0, 0, 0, 0.075, 0.075, 0.075, 8).map((p) => [r0[0] + s * (r * 0.05 - 0.03), r0[1] + p[0], r0[2] + p[2]])), { color: h.tie || '#c8402c', kind: 0, bone: hb, flip: s > 0 });
      for (let i = 0; i < 4; i++) { const q = (i - 1.5) / 1.5; lock(m, [r0, [r0[0] + s * 0.24 * HS, r0[1] + 0.04 * HS, r0[2] + q * 0.1], [r0[0] + s * 0.22 * HS, r0[1] - 0.3 * HS, r0[2] + q * 0.14], [r0[0] + s * (0.1 + 0.05 * i) * HS, r0[1] - (0.62 + J(i, 9) * 0.12) * HS, r0[2] + q * 0.12]], 0.085 * HS, { color: col, th: 0.65, id: id++, out: (c) => [s, 0.2, 0], bone: (t) => [B.head, B.hairA, smooth(0.1, 0.9, t) * 0.85] }); }
    }
  } else if (st === 'bun') { // silver, combed back into a knot
    cap((a) => curve([[0, 0.71], [0.55, 0.69], [0.95, 0.6], [1.3, 0.44], [1.7, 0.4], [2.1, 0.2], [3.15, 0.2]], a), 1.07);
    for (const s of [1, -1]) { sweep(7, 0, 0, (t) => [s * mix(0.06, 1.0, t), s * mix(2.5, 2.0, t), mix(0.8, 0.45, t), 0.115, { k: 1.09, mid: mix(0.95, 0.68, t), ya: mix(0.73, 0.58, t), k0: 1.06, belly: 0.4, th: 0.4, puff: 0.05, root: 0.8 }]); L(s * 1.2, s * 1.42, 0.12, 0.028, { k: 1.06, belly: 0.4 }); }
    const c = hd([0, 0.66, -0.5]); m.grid([0, 1, 2, 3, 4, 5, 6].map((r) => { const t = r / 6 * Math.PI, q = Math.max(0.012, Math.sin(t)) * 0.19 * HS; return ring(0, 0, 0, q, q, q, 12).map((p) => [c[0] + p[0] * 1.1, c[1] + p[2], c[2] + Math.cos(t) * 0.14 * HS]); }), { color: col, kind: KIND.hair, bone: hb, flip: false, uv: (v, u) => [2 + u, v] });
    if (h.pin) { lock(m, [hd([-0.3, 0.78, -0.5]), hd([0, 0.7, -0.52]), hd([0.3, 0.6, -0.5])], 0.02, { color: h.pin, kind: KIND.gloss, tip: 1, root: 1, n: 3, bone: hb }); lock(m, [hd([0.3, 0.6, -0.5]), hd([0.33, 0.58, -0.5]), hd([0.36, 0.56, -0.5])], 0.05, { color: '#c23a2c', kind: KIND.gloss, tip: 0.6, root: 1, n: 3, th: 1, bone: hb }); }
  } else if (st === 'bald') { // shaved, grey at the sides
    cap((a) => curve([[0, 0.8], [0.8, 0.74], [1.3, 0.46], [2.0, 0.3], [3.15, 0.26]], a), 1.022, h.stubble || '#8d6e5c', 0.1);
  } else { // short, cut close at the sides, loose on top
    const wild = h.wild === undefined ? 0.5 : h.wild, fr = h.fringe === undefined ? 0.56 : h.fringe;
    back(0.24, 1.045);
    sweep(15, 0, 0, (t, i) => { const a = mix(1.15, Math.PI * 2 - 1.15, t), md = Math.sin(t * Math.PI); return [a, a + (J(i, 1) - 0.5) * 0.2, mix(0.36, 0.1, md) - J(i, 4) * 0.06, 0.1, { k: 1.07, puff: 0.02, belly: 0.55, flare: 0.03 * wild }]; });
    if (!h.under) {
      sweep(11, 0, 0, (t, i) => { const a = mix(-2.6, 2.6, t); return [a * 0.6 + 3.1 * Math.sign(a) * 0.02, a, 0.62 - J(i, 5) * 0.12, 0.12, { k: 1.09, puff: 0.05 + wild * 0.05, belly: 0.5, flare: 0.08 * wild * J(i, 8), ya: 0.985 }]; });
      sweep(7, 0, 0, (t, i) => [0.35 - t * 0.5, mix(0.95, -0.95, t), fr + J(i, 2) * 0.09 * (0.4 + wild) - (i % 2) * 0.03, 0.082, { k: 1.09, puff: 0.06 + 0.04 * wild, belly: 0.45, curl: -0.16 * wild, n: 8 }]);
    }
  }
  // beards
  if (h.beard) { const bc = h.beardColor || col, full = h.beard === 'full'; if (full) for (let i = 0; i < 9; i++) { const a = mix(-1.25, 1.25, i / 8), e = Math.abs(i - 4) / 4; lock(m, [at(a, mix(0.1, 0.36, e * e), 1.0), at(a, mix(0.02, 0.2, e), 1.09), at(a * 0.85, mix(-0.12, 0.08, e), 1.06)], 0.075 * HS, { color: bc, id: id++, bone: hb, out: outer, n: 5, belly: 0.3 }); } }
  if (h.moustache) for (const s of [1, -1]) lock(m, [at(s * 0.03, 0.215, 1.02), at(s * 0.22, 0.225, 1.05), at(s * 0.5, 0.15, 1.05)], 0.042 * HS, { color: h.moustache, id: id++, bone: hb, out: outer, n: 5, belly: 0.3 });
  // on the head
  const w = d.hat;
  if (w) {
    if (w.type === 'band') { // a towel twisted round the brow, the knot behind
      const N = 30, rows = []; for (let r = 0; r <= N; r++) { const a = r / N * Math.PI * 2 - Math.PI, c = at(a, 0.68 + 0.04 * Math.cos(a), 1.235), o = outer(c), row = []; for (let i = 0; i < 8; i++) { const g = i / 8 * Math.PI * 2, q = (0.066 + 0.01 * Math.sin(r * 2.1 + i * 0.8)) * HS; row.push([c[0] + o[0] * Math.cos(g) * q, c[1] + Math.sin(g) * q * 1.1, c[2] + o[2] * Math.cos(g) * q]); } rows.push(row); }
      m.grid(rows, { color: w.color, bone: hb, flip: true, ink: 0.7 }); const p = at(Math.PI, 0.64, 1.2); for (const s of [1, -1]) lock(m, [p, add(p, [s * 0.16, 0.08, -0.08]), add(p, [s * 0.24, -0.12, -0.06])], 0.055, { color: w.color, kind: 0, tip: 0.7, th: 0.6, n: 5, bone: hb, out: () => [0, 0, -1] });
    }
    if (w.type === 'sweat') m.grid([0, 1, 2].map((r) => { const row = []; for (let s = 0; s < 26; s++) { const a = s / 26 * Math.PI * 2 - Math.PI; row.push(at(a, 0.61 + r * 0.045 + 0.05 * Math.cos(a), 1.115)); } return row; }), { color: w.color, bone: hb });
    if (w.type === 'cap') {
      const bk = w.back ? Math.PI : 0, rows = []; for (let r = 0; r <= 7; r++) { const t = r / 7, row = []; for (let s = 0; s < 26; s++) { const a = s / 26 * Math.PI * 2 - Math.PI; row.push(at(a, mix(0.64 + 0.03 * Math.cos(a), 1.0, t ** 0.8), 1.17 - 0.01 * t)); } rows.push(row); } m.grid(rows, { color: w.color, bone: hb, cap1: 0.01 });
      const brim = []; for (const [rr, dy] of [[0, 0.03], [0.22, 0.02], [0.44, -0.05], [0.45, -0.085], [0.22, -0.02], [0, -0.01]]) { const row = []; for (let s = 0; s <= 12; s++) { const a = mix(-0.95, 0.95, s / 12), e = 1 - ((s - 6) / 6) ** 2, c = at(a, 0.66, 1.15); const p = [c[0] * (1 + rr * 0.12 * e), c[1] + (dy - 0.05 * (1 - e)) * HS, c[2] + rr * e ** 0.55 * HS]; row.push(w.back ? [-p[0], p[1], -p[2] * 1.12 - 0.02] : p); } brim.push(row); } brim.push(brim[0]);
      m.grid(brim, { color: w.brim || w.color, wrap: false, bone: hb }); void bk;
    }
    if (w.type === 'hat') { // a soft felt hat, pinched, the brim turned down in front
      const crown = []; for (let r = 0; r <= 8; r++) { const t = r / 8, row = []; for (let s = 0; s < 28; s++) { const a = s / 28 * Math.PI * 2 - Math.PI, c = at(a, 0.7, 1.13), g = r === 8 ? 0.55 : 1 - 0.1 * t; const dent = Math.exp(-((Math.sin(a) / 0.45) ** 2)) * smooth(0.6, 1, t) * 0.07; row.push([c[0] * g, c[1] + (t * 0.47 - dent - (r === 8 ? 0.045 : 0)) * HS, (c[2]) * g]); } crown.push(row); } m.grid(crown, { color: w.color, bone: hb, cap1: 0.001 });
      const br = []; for (const [g, dy] of [[1.0, 0.02], [1.3, 0.0], [1.56, 0.0], [1.57, -0.025], [1.3, -0.025], [1.0, -0.01]]) { const row = []; for (let s = 0; s < 28; s++) { const a = s / 28 * Math.PI * 2 - Math.PI, c = at(a, 0.7, 1.12), e = (g - 1) / 0.57; row.push([c[0] * g, c[1] + (dy - 0.1 * Math.cos(a) * e + 0.05 * Math.abs(Math.sin(a)) * e) * HS, c[2] * g]); } br.push(row); } br.push(br[0].map((p) => [...p])); m.grid(br, { color: w.color, bone: hb, flip: true });
      m.grid([0, 1, 2].map((r) => { const row = []; for (let s = 0; s < 28; s++) { const a = s / 28 * Math.PI * 2 - Math.PI, c = at(a, 0.7, 1.15); row.push([c[0], c[1] + (0.03 + r * 0.05) * HS, c[2]]); } return row; }), { color: w.band || '#2a2220', bone: hb });
    }
  }
  if (d.glasses) for (const s of [1, -1]) { const c = hd([s * 0.155, 0.425, 0.405]), rows = []; for (let r = 0; r <= 16; r++) { const a = r / 16 * Math.PI * 2, row = []; for (let i = 0; i < 4; i++) { const g = i / 4 * Math.PI * 2, q = 0.105 + Math.cos(g) * 0.011; row.push([c[0] + Math.cos(a) * q * HS, c[1] + Math.sin(a) * q * 0.86 * HS, c[2] - Math.abs(Math.cos(a) * 0.5 + 0.5 * s) * 0.03 + Math.sin(g) * 0.011]); } rows.push(row); } m.grid(rows, { color: d.glasses, kind: KIND.gloss, bone: hb, ink: 0.2 }); lock(m, [hd([s * 0.25, 0.44, 0.39]), hd([s * 0.4, 0.45, 0.2]), hd([s * 0.38, 0.4, -0.05])], 0.012, { color: d.glasses, kind: KIND.gloss, tip: 1, root: 1, n: 3, bone: hb, ink: 0.2 }); if (s > 0) lock(m, [hd([-0.05, 0.44, 0.41]), hd([0, 0.455, 0.42]), hd([0.05, 0.44, 0.41])], 0.011, { color: d.glasses, kind: KIND.gloss, tip: 1, root: 1, n: 2, bone: hb, ink: 0.2 }); }
}

// ---------- things in the right hand (bone: prop). Origin: the middle of the closed hand ----------
function props(m, d, J, Y, g) {
  const c = J[B.prop], b = () => [B.prop, B.prop, 0], H = d.hold; if (!H) return;
  const at = (x, y, z) => [c[0] + x, c[1] + y, c[2] + z];
  const box = (x0, y0, z0, x1, y1, z1, color, o = {}) => { const rows = [y0, y1].map((y) => [[x0, z0], [x0, z1], [x1, z1], [x1, z0]].map(([x, z]) => at(x, y, z))); m.grid(rows, { color, bone: b, cap0: 0.001, cap1: 0.001, ...o }); };
  const rod = (p, q, r, color, o = {}) => lock(m, [at(...p), at(...p.map((v, i) => (v + q[i]) / 2)), at(...q)], r, { color, kind: KIND.cloth, th: 1, tip: 1, root: 1, n: 2, seg: 8, bone: b, ...o });
  if (H === 'cane') { rod([0, 0.06, 0], [0, -c[1] + 0.03, 0.02], 0.035, '#4a3020', { kind: KIND.gloss }); rod([0, 0.06, -0.12], [0, 0.07, 0.14], 0.045, '#3a2418', { kind: KIND.gloss }); }
  if (H === 'book') { box(-0.03, -0.3, 0.02, 0.0, 0.3, 0.46, '#a5432f'); box(0.0, -0.28, 0.03, 0.05, 0.28, 0.44, '#efe6d2'); box(0.05, -0.3, 0.02, 0.075, 0.3, 0.46, '#a5432f'); }
  if (H === 'cig') { rod([-0.02, -0.17, 0.02], [-0.02, -0.19, 0.24], 0.014, '#f2ece0', { ink: 0.3 }); rod([-0.02, -0.19, 0.24], [-0.02, -0.192, 0.262], 0.016, '#ff7a30', { kind: KIND.glow, ink: 0 }); }
  if (H === 'can') { rod([-0.02, -0.17, 0.05], [-0.02, 0.17, 0.05], 0.095, '#8a4a2a', { kind: KIND.gloss }); rod([-0.02, 0.17, 0.05], [-0.02, 0.18, 0.05], 0.085, '#c9ccd0', { kind: KIND.gloss }); }
  if (H === 'phone') box(-0.03, -0.12, 0.03, 0.0, 0.26, 0.24, '#23262c', { kind: KIND.gloss });
  if (H === 'towel') for (const [x, w, len, z] of [[-0.33, 0.15, 0.95, 0.5], [-0.24, 0.13, 0.72, 0.535]]) { // tucked in the apron string, two ends hanging
    const y = Y.waist + 0.06; lock(m, [[x, y, z - 0.03], [x - 0.01, y - len * 0.5, z + 0.05], [x + 0.02, y - len, z + 0.03]], w, { color: '#e6dfd0', kind: 0, tip: 0.92, root: 0.6, belly: 0.4, th: 0.2, n: 6, seg: 8, bone: (t) => [B.hips, B.clothF, 1 - t * 0.8], out: () => [0, 0, 1] });
  }
  if (H === 'flowers') { lock(m, [at(0, -0.45, 0.02), at(0, 0, 0.03), at(0, 0.35, 0.08)], 0.16, { color: '#d9c7a4', kind: 0, tip: 1.6, root: 0.35, belly: 0.99, th: 0.9, n: 5, seg: 9, bone: b }); for (let i = 0; i < 9; i++) { const a = i * 2.4, r = 0.06 + 0.13 * Math.sqrt(i / 9), p = [Math.cos(a) * r, 0.42 + 0.09 * Math.sin(i * 1.7), 0.08 + Math.sin(a) * r]; m.grid([0, 1, 2, 3].map((q) => { const t = q / 3 * Math.PI, w = Math.max(0.01, Math.sin(t)) * 0.075; return ring(0, 0, 0, w, w, w, 7).map((v) => at(p[0] + v[0], p[1] - Math.cos(t) * 0.06, p[2] + v[2])); }), { color: ['#d94f58', '#f2c1c8', '#f0d27a', '#e98a5a', '#f4eee0'][i % 5], bone: b, ink: 0.6 }); } }
  if (H === 'bottle') { rod([0, -0.2, 0.05], [0, 0.32, 0.05], 0.1, '#3c5a3a', { kind: KIND.gloss }); rod([0, 0.32, 0.05], [0, 0.6, 0.05], 0.038, '#3c5a3a', { kind: KIND.gloss }); rod([0, -0.08, 0.05], [0, 0.18, 0.05], 0.104, '#e8dcc0', { ink: 0 }); }
  if (H === 'camera') { box(-0.12, -0.02, 0.0, 0.26, 0.24, 0.16, '#26262b', { kind: KIND.gloss }); rod([0.07, 0.11, 0.16], [0.07, 0.11, 0.3], 0.085, '#3b3b42', { kind: KIND.gloss }); }
  if (H === 'paper') { box(-0.06, -0.12, 0.02, -0.03, 0.62, 0.06, '#d9d2c0'); m.grid([0, 1].map((r) => [[-0.52, 0.12], [-0.05, 0.02], [0.42, 0.12], [-0.05, 0.05]].map(([x, z]) => at(x, -0.1 + r * 0.74, z))), { color: '#ddd6c4', bone: b, cap0: 0.001, cap1: 0.001, ink: 0.6 }); }
  if (H === 'bag') { box(-0.05, -0.95, -0.3, 0.09, -0.25, 0.32, '#c7b48c'); rod([0, -0.25, -0.18], [0, 0, 0], 0.02, '#a08a60'); rod([0, -0.25, 0.2], [0, 0, 0], 0.02, '#a08a60'); }
}
