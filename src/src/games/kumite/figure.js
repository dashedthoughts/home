// NEON KUMITE · figure drawing. Takes a solved 3D skeleton (skel.js) and draws it as a flat, inked, two-tone cel figure.
// Every limb, garment and facial feature is placed on the 3D form and projected, so shoulders turn, stripes wrap and faces
// go from three-quarter to profile without ever being squashed. Shadows and rim light are cut from the same geometry
// (no canvas clipping), so a whole fighter costs about a hundred small fills.
import { pr, depth, TILT, V, BODY } from './skel.js';
const D2R = Math.PI / 180;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const lerp = (a, b, t) => a + (b - a) * t;
const L2 = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
const L3 = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

export const INK = '#0d0a14';
export const LOOKS = {
  rin: { skin: '#f0b98e', skinD: '#b8695a', hair: '#2a2030', hairD: '#120d18', hairH: '#5b4866', main: '#c8ff2e', mainD: '#6fa312', trim: '#eef6ff', trimD: '#93a3bd', dark: '#33364a', darkD: '#1a1b2a', leg: '#474c68', legD: '#262941', shoe: '#fbf8f0', shoeD: '#a9a3c0', sole: '#c8ff2e', cap: '#2b2d3f', capD: '#15161f', glove: '#2b2d3f', gloveD: '#15161f', pop: '#ff8a1f', eye: '#8a4b1d', visor: '#ffb21f' },
  ganji: { skin: '#cf8a5b', skinD: '#874a3c', hair: '#2b1d1a', hairD: '#140c0c', hairH: '#5a3d33', main: '#8f7450', mainD: '#4f3b30', trim: '#ff5a1f', trimD: '#a8300f', dark: '#40434f', darkD: '#22232d', leg: '#454955', legD: '#262832', shoe: '#2a2328', shoeD: '#120e14', sole: '#0f0c12', shirt: '#f1e8d4', shirtD: '#a89a92', metal: '#b9c3d4', metalD: '#5f6b84', metalH: '#f4f8ff', pop: '#ff5a1f', eye: '#3a2417' },
  suzu: { skin: '#f6d0b0', skinD: '#b9837f', hair: '#3a4f86', hairD: '#1c2748', hairH: '#7f9be0', main: '#2f6296', mainD: '#173357', trim: '#00f0ff', trimD: '#008fa8', dark: '#f0f4fa', darkD: '#9aa9c4', leg: '#566487', legD: '#2d3654', shoe: '#1b2233', shoeD: '#0b0f1a', sole: '#00f0ff', glove: '#f0f4fa', gloveD: '#9aa9c4', pop: '#00f0ff', eye: '#1f6fb0' },
  sayo: { skin: '#efc3a2', skinD: '#ab6a72', hair: '#1f1626', hairD: '#0c0811', hairH: '#5a3f70', main: '#7d1f6e', mainD: '#420f40', trim: '#ff2bd6', trimD: '#a00f84', dark: '#332440', darkD: '#1a1024', leg: '#5a2358', legD: '#301033', shoe: '#efe9f5', shoeD: '#a295b8', sole: '#2b2033', wrap: '#eee6f2', wrapD: '#a797b8', pop: '#ff2bd6', eye: '#a11f8a', mask: '#fbf6ee', maskD: '#c3b4c4' },
};
const ALT = {
  rin: { main: '#ff8a1f', mainD: '#a8480c', sole: '#ff8a1f', cap: '#f0ece2', capD: '#a39cb0', hair: '#d8cdbb', hairD: '#8e7f7c', hairH: '#fff6e0', glove: '#f0ece2', gloveD: '#a39cb0', visor: '#00d8ff', dark: '#5a3b2c', darkD: '#331e1c' },
  ganji: { main: '#ece5d5', mainD: '#9c92a0', trim: '#00d8ff', trimD: '#007ba0', shirt: '#2a2c3a', shirtD: '#14151f', metal: '#e0b84e', metalD: '#8a6420', metalH: '#fff2c0', pop: '#00d8ff' },
  suzu: { main: '#6a2450', mainD: '#36102e', trim: '#ff5aa8', trimD: '#a82464', hair: '#ded8ee', hairD: '#9088b0', hairH: '#ffffff', sole: '#ff5aa8', pop: '#ff5aa8' },
  sayo: { main: '#1f5a92', mainD: '#102f56', leg: '#24507e', legD: '#122a48', trim: '#00e5ff', trimD: '#0088a8', hair: '#f0ebe4', hairD: '#a79fb0', hairH: '#ffffff', dark: '#22344e', darkD: '#101a2c', pop: '#00e5ff' },
};
const altC = {};
export const look = (id, alt) => (alt ? altC[id] || (altC[id] = { ...LOOKS[id], ...ALT[id] }) : LOOKS[id]);
export function sideColor(id, alt) { return alt ? ALT[id].pop || ALT[id].main : null; }

// ---------------------------------------------------------------- paths
// Closed outline through points [x, y, corner?]: smooth except where a point is flagged as a corner.
function outline(pts) {
  const p = new Path2D(), n = pts.length; p.moveTo(pts[0][0], pts[0][1]);
  for (let i = 0; i < n; i++) {
    const a = pts[(i + n - 1) % n], b = pts[i], c = pts[(i + 1) % n], d = pts[(i + 2) % n];
    const l = Math.hypot(c[0] - b[0], c[1] - b[1]);
    const t = (u, v, w, k) => { if (v[2]) return [0, 0]; const x = w[0] - u[0], y = w[1] - u[1], m = Math.hypot(x, y) || 1; return [(x / m) * l * k, (y / m) * l * k]; };
    const t1 = t(a, b, c, 0.34), t2 = t(b, c, d, 0.34);
    p.bezierCurveTo(b[0] + t1[0], b[1] + t1[1], c[0] - t2[0], c[1] - t2[1], c[0], c[1]);
  }
  p.closePath(); return p;
}
function openLine(ctx, pts) { ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length - 1; i++) { const m = [(pts[i][0] + pts[i + 1][0]) / 2, (pts[i][1] + pts[i + 1][1]) / 2]; ctx.quadraticCurveTo(pts[i][0], pts[i][1], m[0], m[1]); } const q = pts[pts.length - 1]; ctx.lineTo(q[0], q[1]); }
// a pen stroke that swells in the middle and tapers to points at both ends
function pen(ctx, pts, w, col = INK) {
  const L = [], R = []; const n = pts.length - 1;
  for (let i = 0; i <= n; i++) { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n, i + 1)]; const dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy) || 1; const k = w * 0.5 * Math.sin(Math.PI * (0.08 + 0.84 * (i / n))) ; L.push([pts[i][0] - (dy / d) * k, pts[i][1] + (dx / d) * k]); R.push([pts[i][0] + (dy / d) * k, pts[i][1] - (dx / d) * k]); }
  ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(L[0][0], L[0][1]);
  for (let i = 1; i <= n; i++) { const m = i < n ? L2(L[i], L[i + 1], 0.5) : L[i]; ctx.quadraticCurveTo(L[i][0], L[i][1], m[0], m[1]); }
  for (let i = n; i >= 0; i--) { const m = i > 0 ? L2(R[i], R[i - 1], 0.5) : R[i]; ctx.quadraticCurveTo(R[i][0], R[i][1], m[0], m[1]); }
  ctx.closePath(); ctx.fill();
}
function stroke(ctx, pts, w, col) { ctx.strokeStyle = col; ctx.lineWidth = w; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; openLine(ctx, pts); ctx.stroke(); }

// ---------------------------------------------------------------- shapes with their own shadow and rim, cut geometrically
let KEY = [0.48, 0.88], RIM = [-0.82, 0.57], RIMC = '#00f0ff', LW = 1.5, DETAIL = 1;
// L and R are matching edge points along a form (L = left of travel). Returns the outline, the shadow band and the rim band.
function form(Lp, Rp, capA, capB, o = {}) {
  const n = Lp.length; const pts = [...capA, ...Lp, ...capB, ...Rp.slice().reverse()];
  const sh = [], ri = [];
  const shK = o.sh == null ? 1 : o.sh;
  const S = { a: [], b: [] }, M = { a: [], b: [] };
  for (let i = 0; i < n; i++) {
    const l = Lp[i], r = Rp[i]; const wx = l[0] - r[0], wy = l[1] - r[1], w = Math.hypot(wx, wy) || 1; const nx = wx / w, ny = wy / w;
    const a = nx * KEY[0] + ny * KEY[1]; const k = shK * (0.1 + 0.36 * Math.min(1, Math.abs(a) * 1.25)) * (1 + 0.16 * Math.sin(i * 2.1 + 0.6));
    if (o.shBoth !== 0) { if (a >= 0) { S.a.push(r); S.b.push([r[0] + wx * k, r[1] + wy * k]); } else { S.a.push(l); S.b.push([l[0] - wx * k, l[1] - wy * k]); } S.side = (S.side || 0) + a; }
    const q = nx * RIM[0] + ny * RIM[1]; M.side = (M.side || 0) + q; M.a.push([l, r, nx, ny, w, q]);
  }
  // one band per form: take the side most of the form agrees on, so the shadow never hops across half way along
  const lit = S.side >= 0;
  for (let i = 0; i < n; i++) { const l = Lp[i], r = Rp[i], wx = l[0] - r[0], wy = l[1] - r[1], w = Math.hypot(wx, wy) || 1; const a = Math.abs((wx * KEY[0] + wy * KEY[1]) / w); const k = shK * (0.1 + 0.36 * Math.min(1, a * 1.25)) * (1 + 0.16 * Math.sin(i * 2.1 + 0.6)); if (lit) { sh.push([[r[0] + wx * k, r[1] + wy * k], r]); } else sh.push([[l[0] - wx * k, l[1] - wy * k], l]); }
  const shadow = shK > 0 ? [...sh.map((q) => q[1]), ...(lit ? [] : []), ...sh.map((q) => q[0]).reverse()] : null;
  if (shadow && (lit ? o.shCapB !== 0 : true) && capB.length) { /* the cap belongs to the lit tone: keeps joints clean */ }
  if (DETAIL && o.rim !== 0) {
    const left = M.side >= 0; const A = [], B2 = [];
    for (const [l, r, nx, ny, w, q] of M.a) { const s = left ? 1 : -1, e = left ? l : r; const t = Math.max(0, q * s) * 1.9 * (o.rimW || 1); A.push([e[0] - nx * s * 0.5, e[1] - ny * s * 0.5]); B2.push([e[0] - nx * s * (0.5 + t), e[1] - ny * s * (0.5 + t)]); }
    if (Math.abs(M.side) / n > 0.12) ri.push(...A, ...B2.reverse());
  }
  return { pts, shadow, rim: ri.length ? ri : null };
}
const perp = (a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy) || 1e-3; return [-dy / d, dx / d, dx / d, dy / d, d]; };
// one bone as a tapered, muscled form. prof: [t, front half-width, back half-width]; `front` is the 3D direction of the front of the limb
function tube(A, B, prof, o = {}) {
  const a = pr(A), b = pr(B); const [nx, ny, dx, dy] = perp(a, b);
  const f = o.front ? pr(o.front) : [0, 0]; const c = clamp((f[0] * nx + f[1] * ny) * 1.3, -1, 1);
  const Lp = [], Rp = [];
  for (const [t, wf, wb] of prof) { const k = depth(lerp(A[2], B[2], t)) * (o.k || 1); const x = lerp(a[0], b[0], t), y = lerp(a[1], b[1], t); const wl = lerp(wb, wf, (1 + c) / 2) * k, wr = lerp(wf, wb, (1 + c) / 2) * k; Lp.push([x + nx * wl, y + ny * wl]); Rp.push([x - nx * wr, y - ny * wr]); }
  const w0 = (prof[0][1] + prof[0][2]) * 0.5 * (o.k || 1), w1 = (prof[prof.length - 1][1] + prof[prof.length - 1][2]) * 0.5 * depth(B[2]) * (o.k || 1);
  const ca = o.capA === 0 ? [] : [[a[0] - dx * w0 * 0.75, a[1] - dy * w0 * 0.75]], cb = o.capB === 0 ? [] : [[b[0] + dx * w1 * 0.75, b[1] + dy * w1 * 0.75]];
  const F = form(Lp, Rp, ca, cb, o); F.n = [nx, ny]; F.d = [dx, dy]; F.c = c; return F;
}
// a stack of elliptical rings (torso, coat, pelvis) as one form. ring: { c, r, f, w, d, b } (half width, half depth, forward bulge)
function ringExt(q, n) { const wr = q.r[0] * n[0] + pr(q.r)[1] * n[1], wf = q.f[0] * n[0] + pr(q.f)[1] * n[1]; return [Math.sqrt((q.w * wr) ** 2 + (q.d * wf) ** 2), (q.b || 0) * wf]; }
function stack(rings, o = {}) {
  const C = rings.map((q) => pr(q.c)); const Lp = [], Rp = []; const n = rings.length;
  for (let i = 0; i < n; i++) { const [nx, ny] = perp(C[Math.max(0, i - 1)], C[Math.min(n - 1, i + 1)]); const [e, s] = ringExt(rings[i], [nx, ny]); Lp.push([C[i][0] + nx * (e + s), C[i][1] + ny * (e + s)]); Rp.push([C[i][0] - nx * (e - s), C[i][1] - ny * (e - s)]); }
  return { ...form(Lp, Rp, o.capA || [], o.capB || [], o), Lp, Rp, C };
}
// a point on the surface of a ring stack: t is a ring index (fractional), phi degrees from the front, positive toward the body's right
function surf(rings, t, phi) {
  const i = clamp(Math.floor(t), 0, rings.length - 2), u = t - i, a = rings[i], b = rings[i + 1]; const w = lerp(a.w, b.w, u), d = lerp(a.d, b.d, u), bl = lerp(a.b || 0, b.b || 0, u), c = L3(a.c, b.c, u), r = L3(a.r, b.r, u), f = L3(a.f, b.f, u);
  const s = Math.sin(phi * D2R) * w, q = Math.cos(phi * D2R) * d + bl; return [c[0] + r[0] * s + f[0] * q, c[1] + r[1] * s + f[1] * q, c[2] + r[2] * s + f[2] * q];
}
function visRange(ring) { const c = Math.atan2(ring.r[2] / ring.w, ring.f[2] / ring.d) / D2R; return [c - 88, c + 88]; }
// a patch wrapped around the surface between two heights and two angles, cut to the side the viewer can see
function patch(rings, t0, t1, p0, p1, t0b = t0, t1b = t1) {
  let [v0, v1] = visRange(rings[clamp(Math.round((t0 + t1) / 2), 0, rings.length - 1)]);
  let a = Math.max(p0, v0), b = Math.min(p1, v1); if (b - a < 3) { v0 += 360; v1 += 360; a = Math.max(p0, v0); b = Math.min(p1, v1); if (b - a < 3) { v0 -= 720; v1 -= 720; a = Math.max(p0, v0); b = Math.min(p1, v1); if (b - a < 3) return null; } }
  const n = 5, out = []; const at = (ph, x, y) => lerp(x, y, (ph - p0) / (p1 - p0 || 1));
  for (let i = 0; i <= n; i++) { const ph = lerp(a, b, i / n); out.push([...pr(surf(rings, at(ph, t1, t1b), ph)), i === 0 || i === n ? 1 : 0]); }
  for (let i = n; i >= 0; i--) { const ph = lerp(a, b, i / n); out.push([...pr(surf(rings, at(ph, t0, t0b), ph)), i === 0 || i === n ? 1 : 0]); }
  return out;
}
function sline(rings, list) { // a line on the surface: returns the visible runs
  const runs = []; let cur = null; for (const [t, ph] of list) { const [v0, v1] = visRange(rings[clamp(Math.round(t), 0, rings.length - 1)]); const vis = [0, 360, -360].some((k) => ph + k >= v0 && ph + k <= v1); if (vis) { if (!cur) runs.push((cur = [])); cur.push(pr(surf(rings, t, ph))); } else cur = null; } return runs.filter((r) => r.length > 1);
}

// ---------------------------------------------------------------- groups: inked as one silhouette, painted shape by shape
function G(list, o = {}) { const g = { s: [], ...o }; list.push(g); g.add = (F, col, shd, after, x = {}) => { g.s.push({ F, col, shd, after, path: outline(F.pts), ...x }); return g; }; g.raw = (pts, col, shd, after, x) => g.add({ pts }, col, shd, after, x); return g; }
function paint(ctx, groups, lwo) {
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  // 1. the outside contour, heavier on the side away from the light
  ctx.save(); ctx.translate(-KEY[0] * lwo * 0.3, -KEY[1] * lwo * 0.3); ctx.fillStyle = INK; ctx.strokeStyle = INK; ctx.lineWidth = lwo;
  for (const g of groups) for (const s of g.s) { if (s.ghost) continue; ctx.stroke(s.path); ctx.fill(s.path); } ctx.restore();
  // 2. each group: its cast shadow on what is already there, its own ink, then its tones
  for (const g of groups) {
    if (g.drop && DETAIL) { ctx.save(); ctx.globalCompositeOperation = 'source-atop'; ctx.globalAlpha *= 0.42; ctx.fillStyle = '#1a0c2c'; ctx.translate(-KEY[0] * g.drop, -KEY[1] * g.drop); for (const s of g.s) ctx.fill(s.path); ctx.restore(); }
    const lw = g.lw || LW * 1.9;
    ctx.strokeStyle = INK; ctx.lineWidth = lw; for (const s of g.s) if (!s.noInk) ctx.stroke(s.path);
    for (const s of g.s) {
      if (s.seam) { ctx.strokeStyle = INK; ctx.lineWidth = lw * 0.9; ctx.stroke(s.path); }
      ctx.fillStyle = s.col; ctx.fill(s.path);
      if (s.F.shadow && s.shd) { ctx.fillStyle = s.shd; ctx.fill(outline(s.F.shadow)); }
      if (s.after) s.after(ctx, s);
      if (s.F.rim && DETAIL) { ctx.fillStyle = RIMC; ctx.globalAlpha *= 0.9; ctx.fill(outline(s.F.rim)); ctx.globalAlpha /= 0.9; }
    }
  }
}
function fillPts(ctx, pts, col) { if (!pts) return; ctx.fillStyle = col; ctx.fill(outline(pts)); }
const shiftShadow = (pts, k = 0.4) => null;

// ---------------------------------------------------------------- hands. Local frame: x along the forearm, y toward the thumb
const HAND = {
  0: { o: [[-3, -4], [3, -5.4], [9, -5.6], [14.5, -5.2], [17, -3.2], [15.4, -1.6], [18.6, -0.4], [18, 1.8], [14, 2.2], [9.6, 4], [10.6, 8.2], [7.6, 9], [4, 5.6], [-3, 4]], l: [[[15, -1.7], [9.5, -1.6]], [[14, 2], [9.4, 1.2]]] },
  1: { o: [[-3, -4.6], [2, -6.4], [9, -7], [13.6, -5], [14.6, -0.5], [13.6, 4], [10, 7], [4, 7], [-3, 5]], l: [[[14.2, -2.8], [9.6, -2.6]], [[14.6, 0.6], [10, 0.4]], [[4.2, 6.2], [5.6, 2.8], [11, 3.4], [12.4, 5.4]]] },
  2: { o: [[-3, -4], [4, -5], [13, -4], [20.5, -1.4], [20.8, 1], [14, 2.8], [9, 3.6], [9.6, 6.8], [6.6, 7.4], [3, 4.8], [-3, 4]], l: [[[19, 0], [9, -0.8]]] },
  3: { o: [[-3, -4.6], [4, -6.6], [12, -8.6], [16.5, -6.4], [15.5, -4], [11.2, -4.4], [17.5, -1.6], [17.8, 0.9], [11.6, 0], [15.6, 3.8], [14.8, 6], [9.2, 3.6], [8.8, 9], [5.8, 9.4], [3, 5.4], [-3, 4.6]], l: [] },
  4: { o: [[-3, -4], [3, -5.4], [8.6, -5.4], [10.4, -3.4], [20.4, -4.6], [21.8, -2.4], [21, -0.6], [22.6, 0.8], [21.6, 3.2], [12, 4.2], [10.6, 8.4], [7.2, 8.8], [3.6, 5.2], [-3, 4]], l: [[[21, -0.6], [11, 0]], [[10, -3.2], [6.5, -2.4]]] }, // two fingers held together, thumb out: a pilot's hand signal
  5: { o: [[-2, -4.6], [4, -7], [9.6, -7.6], [13.4, -9.6], [15.6, -7.6], [13.6, -4], [17.6, -2.6], [17.4, 0], [13.6, 0.6], [16.4, 3.4], [15, 5.8], [10.6, 4.6], [8.6, 9.6], [5.6, 9.2], [3.4, 5.4], [-2, 4.6]], l: [] },
};
function handForm(E, H, kind, wrist, k, flip) {
  const a = pr(E), b = pr(H); const ang = Math.atan2(b[1] - a[1], b[0] - a[0]) + (wrist || 0) * D2R; const c = Math.cos(ang), s = Math.sin(ang); const z = k * depth(H[2]); const h = HAND[kind] || HAND[1];
  const T = ([x, y]) => [b[0] + (x * c - y * flip * s) * z, b[1] + (x * s + y * flip * c) * z];
  const pts = h.o.map(T); const n = pts.length >> 1;
  // shadow: the lower half of the hand, away from the light
  const mid = T([7, 0]); const low = pts.filter((q) => (q[0] - mid[0]) * KEY[0] + (q[1] - mid[1]) * KEY[1] < -1.2 * z);
  return { pts, T, z, lines: h.l.map((l) => l.map(T)), low: low.length > 2 ? low : null };
}
function addHand(g, E, H, kind, wrist, k, flip, col, shd, extra) {
  const h = handForm(E, H, kind, wrist, k, flip);
  g.raw(h.pts, col, shd, (ctx) => { if (h.low) fillPts(ctx, h.low, shd); for (const l of h.lines) pen(ctx, l.length === 2 ? [l[0], L2(l[0], l[1], 0.5), l[1]] : l, LW * 1.15); if (extra) extra(ctx, h); }, { seam: 1 });
  return h;
}

// ---------------------------------------------------------------- shoes, built on the ankle and the ball of the foot
function shoe(g, id, A, Bf, fd, fu, C, far) {
  const a = pr(A); const ex0 = pr(fd), ey = pr(fu); const el = Math.hypot(ex0[0], ex0[1]); const mn = 0.55; // a foot pointing at the viewer still has width
  const sx = ex0[0] >= 0 ? 1 : -1; const ex = el < mn ? [ex0[0] + sx * (mn - el), ex0[1]] : ex0;
  const B = BODY[id], h = B.ankle, k = depth(A[2]);
  const flat = fu[1] > 0.25 && Bf[1] < 5; // ball planted: the toes stay on the floor while the heel lifts
  const w = [fd[0], 0, fd[2]]; const wl = Math.hypot(w[0], w[2]) || 1; const tx = flat ? (() => { const e = pr([w[0] / wl, 0, w[2] / wl]); const m = Math.hypot(e[0], e[1]); return m < mn ? [e[0] + (e[0] >= 0 ? 1 : -1) * (mn - m), e[1]] : e; })() : ex; const ty = flat ? [0, 1] : ey;
  const T = (x, y) => [a[0] + (ex[0] * x + ey[0] * y) * k, a[1] + (ex[1] * x + ey[1] * y) * k];
  const b0 = T(B.foot * 0.72, -h); const U = (x, y) => [b0[0] + (tx[0] * x + ty[0] * y) * k, b0[1] + (tx[1] * x + ty[1] * y) * k];
  const S = { rin: { heel: -7.5, toe: 11, top: 5, col: 7, th: 6 }, ganji: { heel: -8, toe: 11, top: 9, col: 8, th: 7 }, suzu: { heel: -6, toe: 12, top: 6, col: 6, th: 4 }, sayo: { heel: -6, toe: 9, top: 5, col: 6.5, th: 4.6 } }[id];
  const pts = [[...T(-S.col * 0.95, S.top)], [...T(S.heel, -h * 0.35)], [...T(S.heel + 0.6, -h), 1], [...T(B.foot * 0.35, -h)], b0, [...U(S.toe * 0.8, 0)], [...U(S.toe, S.th * 0.35)], [...U(S.toe * 0.72, S.th)], [...U(1, S.th + 2.4)], [...T(S.col * 1.05, 0.5)], [...T(S.col * 0.92, S.top)]];
  g.raw(pts, C.shoe, C.shoeD, (ctx) => {
    fillPts(ctx, [T(S.heel, -h * 0.55), T(S.heel + 0.6, -h), T(B.foot * 0.35, -h), b0, U(S.toe * 0.8, 0), U(S.toe, S.th * 0.4), U(S.toe * 0.4, S.th * 0.5), T(B.foot * 0.4, -h * 0.55), T(0, -h * 0.3)], C.shoeD);
    if (id === 'rin' || id === 'suzu') { stroke(ctx, [T(S.heel + 1.4, -h + 1.4), T(B.foot * 0.35, -h + 1.4), U(0, 1.4), U(S.toe * 0.92, 1.4)], id === 'rin' ? 2.8 * k : 1.5, C.sole); }
    if (id === 'rin') { stroke(ctx, [T(5, 1.2), T(8.6, -1.4)], 1.1, INK); stroke(ctx, [T(7.6, -0.8 + 1), T(10.6, -3)], 1.1, INK); fillPts(ctx, [T(-5.5, 3.6), T(-6, -1), T(-2, 0.6), T(-1.5, 3.4)], C.main); }
    if (id === 'ganji') { stroke(ctx, [T(S.heel + 1.4, -h + 1.2), T(B.foot * 0.35, -h + 1.2), U(0, 1.2), U(S.toe * 0.92, 1.2)], 2.6, '#6d5a50'); for (let i = 0; i < 3; i++) stroke(ctx, [T(3.4 + i * 1.6, 5 - i * 3.4), T(7 + i * 1.4, 3.6 - i * 3.4)], 1.2, '#c9a878'); }
    if (id === 'sayo') { pen(ctx, [U(S.toe * 0.5, S.th * 0.95), U(S.toe * 0.72, S.th * 0.5), U(S.toe * 0.8, 0.2)], 1.7); stroke(ctx, [T(S.heel + 1, -h + 0.8), T(B.foot * 0.35, -h + 0.8), U(0, 0.8), U(S.toe * 0.8, 0.8)], 1.6, C.sole); }
    if (id === 'suzu') fillPts(ctx, [T(-5, S.top), T(-3.4, 0), T(-1.4, 0), T(-1.6, S.top)], C.trim);
  }, { seam: 1 });
}

// ---------------------------------------------------------------- limb profiles [t, front, back]
const P_THIGH = [[0, 10.4, 10.4], [0.25, 11, 10.4], [0.55, 9.8, 9], [0.85, 7.6, 7], [1, 7, 6.4]];
const P_SHIN = [[0, 6.8, 6.4], [0.18, 6.4, 8.2], [0.42, 5.2, 8], [0.72, 4.4, 5], [1, 4.2, 4.4]];
const P_UARM = [[0, 7.6, 7.6], [0.25, 7.8, 7.4], [0.55, 6.8, 6.4], [0.85, 5.6, 5.4], [1, 5.2, 5.2]];
const P_FARM = [[0, 5.2, 5.2], [0.2, 6.4, 5.8], [0.5, 5.6, 5.2], [0.85, 4, 4], [1, 3.8, 3.8]];
const P_BAG_T = [[0, 11.6, 11.6], [0.35, 11.8, 11.6], [0.7, 10.8, 10.6], [1, 10, 9.8]];
const P_BAG_S = [[0, 9.8, 9.6], [0.3, 9.6, 10.6], [0.65, 9, 10], [0.9, 9.4, 9.8], [1, 8.6, 8.6]];
const P_HAK_T = [[0, 11.6, 11.6], [0.4, 12, 12], [0.8, 11.6, 11.6], [1, 11.4, 11.4]];
const P_HAK_S = [[0, 11.2, 11.2], [0.35, 11.8, 12.6], [0.66, 13, 14.4]];
const P_G_UARM = [[0, 11.4, 11.4], [0.3, 11.6, 11], [0.65, 10, 9.6], [1, 8.6, 8.6]];
const P_G_FARM = [[0, 7.8, 7.8], [0.24, 9.6, 8.8], [0.55, 8.4, 7.8], [0.88, 6.2, 6], [1, 5.8, 5.8]];
const P_G_STEEL = [[0, 9, 9], [0.12, 10.4, 10.4], [0.5, 10.6, 10.2], [0.8, 8.6, 8.4], [1, 7.4, 7.4]];
const scaleP = (p, k) => p.map(([t, a, b]) => [t, a * k, b * k]);
const cut = (p, t1) => { const o = p.filter((q) => q[0] < t1); let i = o.length; const a = p[i - 1], b = p[i]; const u = (t1 - a[0]) / (b[0] - a[0]); o.push([t1, lerp(a[1], b[1], u), lerp(a[2], b[2], u)]); return o; };

function folds(ctx, A, Bj, C2, col, k = 1) { // creases fanning out of the inside of a bend; more bend, more folds
  const a = pr(A), b = pr(Bj), c = pr(C2); const u = perp(b, a), v = perp(b, c); const bx = u[2] + v[2], by = u[3] + v[3]; const m = Math.hypot(bx, by); if (m < 0.45) return; const ix = bx / m, iy = by / m; const s = Math.min(1, (m - 0.4) * 1.1) * k;
  for (const [t, w] of [[0.62, 1], [-0.62, 0.9], [0.05, 0.7]]) { const dx = t > 0.1 ? u[2] : t < -0.1 ? v[2] : -ix, dy = t > 0.1 ? u[3] : t < -0.1 ? v[3] : -iy; const p0 = [b[0] + ix * 5.2 * k, b[1] + iy * 5.2 * k]; pen(ctx, [p0, [p0[0] + dx * 4 * s - ix * 1.6, p0[1] + dy * 4 * s - iy * 1.6], [p0[0] + dx * 9 * s - ix * 4.4, p0[1] + dy * 9 * s - iy * 4.4]], 1.7 * w * k, col); }
}

// ---------------------------------------------------------------- legs
function leg(list, id, C, J, side, far) {
  const Q = J['Q' + side], K = J['K' + side], A = J['A' + side], Bf = J['B' + side], fd = J['fd' + side], fu = J['fu' + side];
  const g = G(list, { drop: far ? 0 : 4, n: 'leg' + side }); const fr = V.norm([K[0] - (Q[0] + A[0]) / 2 + J.pb.f[0] * 4, K[1] - (Q[1] + A[1]) / 2 + J.pb.f[1] * 4, K[2] - (Q[2] + A[2]) / 2 + J.pb.f[2] * 4]);
  const c = far ? { ...C, leg: C.legD, legD: C.legF || (C.legF = dim(C.legD)), dark: C.darkD, shoe: mixc(C.shoe, C.shoeD), } : C;
  if (id === 'rin') {
    shoe(g, id, A, Bf, fd, fu, c, far);
    const S = tube(K, A, P_SHIN, { front: fr, capB: 0 }); g.add(S, c.leg, c.legD);
    const kn = L3(Q, K, 0.62);
    const T = tube(Q, K, P_THIGH, { front: fr }); g.add(T, c.leg, c.legD, (ctx) => folds(ctx, Q, K, A, INK, 0.9));
    const pad = tube(L3(Q, K, 0.86), L3(K, A, 0.2), [[0, 6.6, 1], [0.5, 8.6, 1.2], [1, 6.2, 1]], { front: fr }); g.add(pad, far ? C.darkD : C.dark, C.darkD, (ctx) => { const a = pr(L3(Q, K, 0.95)), b = pr(L3(K, A, 0.12)), f = pr(fr); stroke(ctx, [[a[0] + f[0] * 5, a[1] + f[1] * 5], [b[0] + f[0] * 5, b[1] + f[1] * 5]], 2.2, far ? C.mainD : C.main); }, { seam: 1 });
    const sh = tube(Q, kn, [[0, 11.4, 11.6], [0.5, 12, 11.4], [1, 11.4, 10.8]], { front: fr, capB: 0 }); g.add(sh, far ? C.darkD : C.dark, C.darkD, (ctx) => { const [nx, ny] = perp(pr(Q), pr(kn)), e = pr(L3(Q, kn, 0.9)); stroke(ctx, [[e[0] + nx * 9.6, e[1] + ny * 9.6], [e[0] - nx * 9.6, e[1] - ny * 9.6]], 2.2, far ? C.mainD : C.main); }, { seam: 1 });
  } else if (id === 'ganji') {
    shoe(g, id, A, Bf, fd, fu, c, far);
    g.add(tube(K, A, P_BAG_S, { front: fr, capB: 0 }), c.leg, c.legD, (ctx) => { const a = pr(A), [nx, ny, dx, dy] = perp(pr(K), a); for (const t of [6, 10]) pen(ctx, [[a[0] - dx * t + nx * 8, a[1] - dy * t + ny * 8], [a[0] - dx * (t - 3), a[1] - dy * (t - 3)], [a[0] - dx * t - nx * 7, a[1] - dy * t - ny * 7]], 1.5); });
    g.add(tube(Q, K, P_BAG_T, { front: fr }), c.leg, c.legD, (ctx) => folds(ctx, Q, K, A, INK, 1.3));
  } else if (id === 'suzu') {
    shoe(g, id, A, Bf, fd, fu, c, far);
    const kn = L3(K, A, 0.12);
    g.add(tube(kn, A, [[0, 7.6, 7.8], [0.25, 6.6, 8.6], [0.6, 5.2, 6.4], [1, 5, 5.4]], { front: fr, capB: 0 }), far ? C.shoeD : C.shoe, C.shoeD, (ctx) => { const a = pr(kn), b = pr(A), [nx, ny] = perp(a, b); const s = (pr(fr)[0] * nx + pr(fr)[1] * ny) > 0 ? -1 : 1; stroke(ctx, [[a[0] + nx * 3 * s, a[1] + ny * 3 * s], L2(a, b, 0.5), [b[0] + nx * 2 * s, b[1] + ny * 2 * s]], 1.5, far ? C.trimD : C.trim); });
    g.add(tube(Q, K, scaleP(P_THIGH, 0.94), { front: fr }), c.leg, c.legD, (ctx) => folds(ctx, Q, K, A, INK, 0.9));
    g.add(tube(L3(Q, K, 0.93), kn, [[0, 7.6, 7.2], [1, 8, 8.4]], { front: fr, capA: 0, capB: 0 }), far ? C.trimD : C.trim, C.trimD, null, { seam: 1 });
  } else {
    // cropped hakama trousers over wrapped shins
    const an = L3(K, A, 0.6);
    shoe(g, id, A, Bf, fd, fu, c, far);
    g.add(tube(an, A, [[0, 5.2, 6], [1, 4.4, 4.6]], { front: fr }), far ? C.wrapD : C.wrap, C.wrapD, (ctx) => { const a = pr(an), b = pr(A), [nx, ny] = perp(a, b); for (const t of [0.35, 0.62, 0.9]) { const m = L2(a, b, t); pen(ctx, [[m[0] + nx * 5, m[1] + ny * 5], m, [m[0] - nx * 5, m[1] - ny * 5 - 1.6]], 1.1, C.wrapD); } });
    const sw = tube(K, A, P_HAK_S, { front: fr, capB: 0 }); g.add(sw, c.leg, c.legD, (ctx) => { const a = pr(K), b = pr(L3(K, A, 0.64)), [nx, ny] = perp(a, b); for (const o of [-4.5, 1.5, 6.5]) pen(ctx, [[a[0] + nx * o * 0.7, a[1] + ny * o * 0.7], [lerp(a[0], b[0], 0.5) + nx * o, lerp(a[1], b[1], 0.5) + ny * o], [b[0] + nx * o * 1.25, b[1] + ny * o * 1.25]], 1.6, INK); stroke(ctx, [[b[0] + nx * 12, b[1] + ny * 12], [b[0], b[1]], [b[0] - nx * 12, b[1] - ny * 12]], 2, far ? C.trimD : C.trim); });
    g.add(tube(Q, K, P_HAK_T, { front: fr }), c.leg, c.legD, (ctx) => { const a = pr(Q), b = pr(K), [nx, ny] = perp(a, b); for (const o of [-4, 2.5]) pen(ctx, [L2([a[0] + nx * o, a[1] + ny * o], [b[0] + nx * o, b[1] + ny * o], 0.3), L2([a[0] + nx * o * 1.2, a[1] + ny * o * 1.2], [b[0] + nx * o * 1.2, b[1] + ny * o * 1.2], 0.6), [b[0] + nx * o, b[1] + ny * o]], 1.5, INK); });
  }
  return g;
}
function hexv(h) { const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
const toHex = (v) => '#' + v.map((c) => Math.round(clamp(c, 0, 255)).toString(16).padStart(2, '0')).join('');
const mc = {}; const mixc = (a, b, t = 0.5) => { const k = a + b + t; return mc[k] || (mc[k] = toHex(hexv(a).map((c, i) => lerp(c, hexv(b)[i], t)))); };
const dim = (a) => mixc(a, '#0c0716', 0.35);

// ---------------------------------------------------------------- arms
function arm(list, id, C, J, side, far, kind, opt) {
  const S = J['S' + side], E = J['E' + side], H = J['H' + side], w = side === 'L' ? J.wL : J.wR; const steel = id === 'ganji' && side === opt.steel;
  const g = G(list, { drop: 4.5, n: 'arm' + side }); const fr = V.norm(V.mad(V.mad([0, 0, 0], J.cb.f, 1), J.cb.u, 0.3));
  const skin = far ? mixc(C.skin, C.skinD, 0.45) : C.skin, main = far ? mixc(C.main, C.mainD, 0.6) : C.main; const flip = opt.flip || 1;
  const wrist = L3(E, H, 0.995);
  if (id === 'ganji') {
    if (steel) {
      const m = far ? mixc(C.metal, C.metalD, 0.45) : C.metal;
      g.add(tube(E, wrist, P_G_STEEL, { front: fr, sh: 1.2 }), m, C.metalD, (ctx) => { const a = pr(E), b = pr(H), [nx, ny] = perp(a, b); const at = (t, o) => { const q = L2(a, b, t); return [q[0] + nx * o, q[1] + ny * o]; }; stroke(ctx, [at(0.12, 4), at(0.8, 3)], 3.4, C.metalD); stroke(ctx, [at(0.12, 4.4), at(0.6, 3.6)], 1.4, C.metalH); for (const t of [0.36, 0.7]) pen(ctx, [at(t, 10), at(t + 0.02, 0), at(t, -10)], 1.7); stroke(ctx, [at(0.42, -3), at(0.62, -2.6)], 2.6, C.trim); });
      g.add(tube(L3(S, E, 0.02), E, P_G_UARM, { front: fr }), main, C.mainD, (ctx) => folds(ctx, S, E, H, INK, 1.2));
      const e = pr(E); g.raw(circ(e, 8.6 * depth(E[2])), m, C.metalD, (ctx) => { fillPts(ctx, circ(e, 4.6), C.metalD); fillPts(ctx, circ(e, 3), C.trim); }, { seam: 1 });
      addHand(g, E, H, kind, w, 1.42 * opt.hk, flip, m, C.metalD, (ctx, h) => { fillPts(ctx, circ(h.T([2.6, 0.4]), 2.3 * h.z), C.trim); });
    } else {
      g.add(tube(E, wrist, P_G_FARM, { front: fr }), skin, C.skinD, (ctx) => { const a = pr(E), b = pr(H), [nx, ny] = perp(a, b); for (const t of [0.72, 0.82, 0.92]) { const q = L2(a, b, t); stroke(ctx, [[q[0] + nx * 5.4, q[1] + ny * 5.4], [q[0] - nx * 5.4, q[1] - ny * 5.4]], 3, far ? C.shirtD : C.shirt); } });
      g.add(tube(L3(S, E, 0.02), E, P_G_UARM, { front: fr }), main, C.mainD, (ctx) => folds(ctx, S, E, H, INK, 1.2));
      g.add(tube(L3(E, H, -0.06), L3(E, H, 0.2), [[0, 10, 10], [1, 10.4, 10.2]], { front: fr, capA: 0, capB: 0 }), far ? C.trimD : C.trim, C.trimD, null, { seam: 1 });
      addHand(g, E, H, kind, w, 1.3 * opt.hk, flip, skin, C.skinD);
    }
  } else if (id === 'rin') {
    g.add(tube(E, wrist, P_FARM, { front: fr, capB: 0 }), skin, C.skinD);
    g.add(tube(S, E, P_UARM, { front: fr }), skin, C.skinD);
    g.add(tube(S, L3(S, E, 0.86), [[0, 8.6, 8.8], [0.4, 9, 8.8], [1, 8.4, 8.2]], { front: fr, capB: 0 }), main, C.mainD, (ctx) => { const a = pr(S), b = pr(L3(S, E, 0.86)), [nx, ny] = perp(a, b); const q = L2(a, b, 0.72); stroke(ctx, [[q[0] + nx * 7.4, q[1] + ny * 7.4], [q[0] - nx * 7, q[1] - ny * 7]], 3.6, far ? C.trimD : C.trim); pen(ctx, [L2(a, b, 0.3), [L2(a, b, 0.45)[0] - nx * 3, L2(a, b, 0.45)[1] - ny * 3], [L2(a, b, 0.5)[0] - nx * 6, L2(a, b, 0.5)[1] - ny * 6]], 1.4); }, { seam: 1 });
    addHand(g, E, H, kind, w, 1.12 * opt.hk, flip, far ? C.gloveD : C.glove, C.gloveD, (ctx, h) => { if (kind !== 1) { for (const q of [[15, -3], [16.6, 0.4]]) fillPts(ctx, circ(h.T(q), 2.2 * h.z), skin); } stroke(ctx, [h.T([-1.4, -4]), h.T([-1.4, 4])], 2.8, far ? C.mainD : C.main); });
  } else if (id === 'suzu') {
    addHand(g, E, H, kind, w, 1.04 * opt.hk, flip, far ? C.gloveD : C.glove, C.gloveD);
    g.add(tube(E, L3(E, H, 0.94), [[0, 6.4, 6.4], [0.3, 7, 6.8], [0.75, 7.2, 7], [1, 8, 8]], { front: fr, capB: 0 }), main, C.mainD, (ctx) => { const a = pr(E), b = pr(L3(E, H, 0.88)), [nx, ny] = perp(a, b); stroke(ctx, [[b[0] + nx * 7, b[1] + ny * 7], [b[0] - nx * 7, b[1] - ny * 7]], 2.8, far ? C.trimD : C.trim); }, { seam: 1 });
    g.add(tube(S, E, [[0, 8, 8], [0.3, 8, 7.6], [0.7, 6.8, 6.6], [1, 6.4, 6.4]], { front: fr }), main, C.mainD, (ctx) => folds(ctx, S, E, H, INK, 0.9));
  } else {
    // sayo: bare shoulder, wrapped wrist, a wide drop sleeve swinging from the forearm
    const sl = opt.cloth && opt.cloth['sleeve' + side]; const m = far ? C.darkD : C.dark;
    if (sl) { const a = pr(L3(E, H, 0.92)), b = pr(E), c = pr(L3(S, E, 0.62)); const q1 = sl[1], q2 = sl[2]; g.raw([[...a, 1], [...q1], [...q2, 1], [(q2[0] + b[0]) / 2 - 3, (q2[1] + b[1]) / 2 - 2], c, L2(b, c, 0.4), L2(a, b, 0.5)], m, C.darkD, (ctx) => { fillPts(ctx, [[...L2(a, b, 0.3), 1], L2(q1, a, 0.2), [...q2, 1], [(q2[0] + b[0]) / 2 - 3, (q2[1] + b[1]) / 2 - 2], c], C.darkD); stroke(ctx, [L2(a, q1, 0.1), q1, q2], 3, far ? C.trimD : C.trim); }); }
    g.add(tube(E, wrist, P_FARM, { front: fr, capB: 0 }), skin, C.skinD, (ctx) => { const a = pr(E), b = pr(H), [nx, ny] = perp(a, b); for (const t of [0.6, 0.72, 0.84, 0.96]) { const q = L2(a, b, t); stroke(ctx, [[q[0] + nx * 3.7, q[1] + ny * 3.7], [q[0] - nx * 3.7, q[1] - ny * 3.7]], 2.7, far ? C.wrapD : C.wrap); } });
    g.add(tube(S, E, scaleP(P_UARM, 0.96), { front: fr }), skin, C.skinD);
    g.add(tube(L3(S, E, 0.6), L3(S, E, 1.02), [[0, 6.8, 6.8], [1, 7.4, 7.4]], { front: fr, capA: 0 }), m, C.darkD, (ctx) => { const a = pr(L3(S, E, 0.64)), [nx, ny] = perp(pr(S), pr(E)); stroke(ctx, [[a[0] + nx * 6.4, a[1] + ny * 6.4], [a[0] - nx * 6.4, a[1] - ny * 6.4]], 2.2, far ? C.trimD : C.trim); }, { seam: 1 });
    g.add(tube(L3(E, H, -0.05), L3(E, H, 0.5), [[0, 7.2, 7.2], [1, 6.6, 6.6]], { front: fr, capB: 0 }), m, C.darkD);
    addHand(g, E, H, kind, w, 1.02 * opt.hk, flip, skin, C.skinD);
  }
  return g;
}
const circ = (c, r) => Array.from({ length: 8 }, (_, i) => [c[0] + Math.cos((i / 8) * Math.PI * 2) * r, c[1] + Math.sin((i / 8) * Math.PI * 2) * r]);

// ---------------------------------------------------------------- trunk
const TRUNK = { // ring half-widths and depths: [hip, waist] below, [waist, ribs, chest, yoke] above; b is the forward bulge
  rin: { low: [[12.6, 9.6, 0], [11.6, 9, 0]], up: [[12.6, 9.8, 0], [13.6, 10.6, 0.6], [15.4, 11, 2.4], [14, 9, 1]] },
  ganji: { low: [[17, 13.4, 1], [18, 14.4, 2]], up: [[19, 15.4, 2.4], [21, 15.6, 2.6], [23.6, 15.6, 3], [21.5, 12.6, 1]] },
  suzu: { low: [[12.4, 9.4, 0], [10.8, 8.4, 0]], up: [[11.4, 9, 0], [13, 10, 0.6], [15, 10.6, 2.2], [14.6, 9, 0.6]] },
  sayo: { low: [[12.4, 9.4, 0], [10.6, 8.4, 0]], up: [[10.8, 8.6, 0], [12.4, 9.6, 0.6], [14, 10.4, 2.2], [12.6, 8.4, 0.6]] },
};
function trunkRings(id, J) {
  const T = TRUNK[id]; const mk = (c, B, [w, d, b]) => ({ c, r: B.r, f: B.f, w, d, b });
  const mixB = { r: V.norm(L3(J.pb.r, J.cb.r, 0.5)), f: V.norm(L3(J.pb.f, J.cb.f, 0.5)) };
  const low = [mk(V.mad(J.P, J.pb.u, -7), J.pb, [T.low[0][0] * 0.86, T.low[0][1] * 0.9, 0]), mk(J.P, J.pb, T.low[0]), mk(J.W, mixB, T.low[1])];
  const up = [mk(V.mad(J.W, J.cb.u, -3), mixB, T.up[0]), mk(L3(J.W, J.N, 0.3), J.cb, T.up[1]), mk(L3(J.W, J.N, 0.62), J.cb, T.up[2]), mk(L3(J.W, J.N, 0.86), J.cb, T.up[3])];
  return { low, up };
}
function trunkForm(id, J, up) {
  const s = stack(up, { sh: 0.92 }); const sl = pr(V.mad(J.SL, J.cb.u, id === 'ganji' ? 9 : 6.4)), sr = pr(V.mad(J.SR, J.cb.u, id === 'ganji' ? 9 : 6.4)); const N = pr(V.mad(J.N, J.cb.u, 1.5)); const nw = id === 'ganji' ? 11 : 6;
  const rightIsLeft = (sr[0] - sl[0]) * s.Lp[3][0] + (sr[1] - sl[1]) * s.Lp[3][1] - ((sr[0] - sl[0]) * s.Rp[3][0] + (sr[1] - sl[1]) * s.Rp[3][1]) > 0; const a = rightIsLeft ? sr : sl, b = rightIsLeft ? sl : sr;
  const [px, py] = perp(pr(J.W), N); const top = [[...a], [N[0] + px * nw, N[1] + py * nw], [N[0] - px * nw, N[1] - py * nw], [...b]];
  s.pts = [...s.Lp, ...top, ...s.Rp.slice().reverse()]; return s;
}
function trunk(list, id, C, J, mir, opt) {
  const { low, up } = trunkRings(id, J); const m = (ph) => ph * mir;
  const pel = G(list, { n: 'pelvis' });
  const PF = stack(low, {}); const pc = { rin: [C.dark, C.darkD], ganji: [C.leg, C.legD], suzu: [C.leg, C.legD], sayo: [C.leg, C.legD] }[id];
  pel.add(PF, pc[0], pc[1], (ctx) => { if (id === 'rin') { fillPts(ctx, patch(low, 1.55, 2.05, -180, 180), INK); fillPts(ctx, patch(low, 1.55, 2, -10, 10), C.trim); } });
  const midIdx = list.length; // legs that sit in front of the pelvis but under the jacket go here
  const g = G(list, { drop: 3.4, n: 'trunk' }); const TF = trunkForm(id, J, up);
  const mx = (p0, p1) => (mir > 0 ? [p0, p1] : [-p1, -p0]);
  if (id === 'rin') {
    g.add(TF, C.main, C.mainD, (ctx) => {
      fillPts(ctx, patch(up, 0, 3.2, -13, 13, 0, 3.2), C.darkD); fillPts(ctx, patch(up, 1.9, 3.4, -20, 20), C.dark); // open zip over a dark tee
      fillPts(ctx, patch(up, 1.05, 1.5, 14, 346), C.trim); fillPts(ctx, patch(up, 0, 0.26, 14, 346), C.mainD); // reflective band, ribbed hem
      for (const p of [-13, 13]) for (const r of sline(up, [[0, p], [1, p], [2, p], [3.2, p]])) pen(ctx, r, 1.9);
      for (const r of sline(up, [[3, m(-34)], [2.2, m(-22)], [1.4, m(0)], [0.7, m(24)], [0, m(52)]])) { stroke(ctx, r, 5, INK); stroke(ctx, r, 3, C.pop); } // bag strap
      for (const r of sline(up, [[0.4, 58], [0.9, 50], [1.05, 40]])) pen(ctx, r, 1.4); for (const r of sline(up, [[1.6, 62], [2, 48], [2.2, 30]])) pen(ctx, r, 1.4);
    });
  } else if (id === 'ganji') {
    g.add(TF, C.main, C.mainD, (ctx) => {
      fillPts(ctx, patch(up, 0, 3.3, -30, 30, 0, 3.3), C.shirt); const sh = patch(up, 0, 2.2, 8, 30); if (sh) fillPts(ctx, sh, C.shirtD);
      fillPts(ctx, patch(up, 0, 0.35, -30, 30), INK); fillPts(ctx, patch(up, 0.04, 0.32, -9, 9), C.metal);
      const tie = [...(sline(up, [[3.1, 0], [2, 3], [0.7, 0]])[0] || [])]; if (tie.length > 1) { stroke(ctx, tie, 7, INK); stroke(ctx, tie, 4.8, C.trim); }
      for (const p of [-30, 30]) for (const r of sline(up, [[0, p], [1, p * 1.05], [2, p], [3.3, p * 0.7]])) pen(ctx, r, 2.6);
      fillPts(ctx, patch(up, 1.9, 3.2, 26, 52, 2.6, 3.3), C.mainD); fillPts(ctx, patch(up, 1.9, 3.2, -52, -26, 3.2, 3.3), C.mainD); // lapels
      for (const r of sline(up, [[0.3, 80], [0.9, 66], [1.3, 60]])) pen(ctx, r, 1.8); for (const r of sline(up, [[2.4, 84], [2, 66], [1.8, 54]])) pen(ctx, r, 1.8);
    });
  } else if (id === 'suzu') {
    g.add(TF, C.main, C.mainD, (ctx) => {
      fillPts(ctx, patch(up, 0, 3.4, -24, 22, 0, 3.4), C.dark); const sh = patch(up, 0, 2, 4, 22); if (sh) fillPts(ctx, sh, C.darkD);
      for (const p of [-24, 22]) for (const r of sline(up, [[0, p], [1, p], [2, p * 1.1], [3.4, p * 0.8]])) { stroke(ctx, r, 4, INK); stroke(ctx, r, 2.2, C.trim); }
      fillPts(ctx, patch(up, 0, 0.5, -180, 180), INK); fillPts(ctx, patch(up, 0.05, 0.45, -8, 8), C.trim);
      for (const r of sline(up, [[2.9, 70], [2.2, 60], [1.6, 56]])) pen(ctx, r, 1.4);
    });
  } else {
    const [a0, a1] = mx(-60, 20);
    g.add(TF, C.dark, C.darkD, (ctx) => {
      fillPts(ctx, patch(up, 2, 3.5, -16, 16, 2.6, 3.5), C.skin); fillPts(ctx, patch(up, 0.4, 3.4, ...(mir > 0 ? [-10, 24] : [-24, 10])), C.dark);
      for (const r of sline(up, [[3.4, m(-24)], [2.4, m(-8)], [1.5, m(16)], [0.6, m(46)]])) { stroke(ctx, r, 5, INK); stroke(ctx, r, 3, C.trim); }
      for (const r of sline(up, [[3.4, m(24)], [2.8, m(8)], [2.3, m(-8)]])) { stroke(ctx, r, 5, INK); stroke(ctx, r, 3, C.trim); }
      for (const r of sline(up, [[1.9, m(60)], [1.5, m(44)], [1.2, m(34)]])) pen(ctx, r, 1.4);
    });
    const obi = [{ ...low[1], w: low[1].w * 0.98, d: low[1].d, c: L3(J.P, J.W, 0.55) }, { ...up[0], w: up[0].w + 1.2, d: up[0].d + 1.2, c: L3(J.P, J.W, 0.95) }, { ...up[1], w: up[1].w + 0.4, d: up[1].d + 0.4, c: L3(J.W, J.N, 0.17) }];
    g.add(stack(obi), C.trim, C.trimD, (ctx) => { for (const r of sline(obi, [[1, -90], [1, 0], [1, 90], [1, 180]])) { stroke(ctx, r, 3, C.dark); } for (const r of sline(obi, [[0.3, 70], [0.6, 40], [0.8, 10]])) pen(ctx, r, 1.3); }, { seam: 1 });
  }
  return { pelIdx: midIdx, up, low };
}

// ---------------------------------------------------------------- head: rings from chin to crown, features on the surface
// [y, half width, front, back, extra profile on the midline (nose, lips, chin)]
const HEADR = [[1.1, 0.3, 0.26, 0.4, 0], [0.98, 0.6, 0.56, 0.72, 0], [0.74, 0.84, 0.82, 0.98, 0], [0.45, 0.93, 0.93, 1.08, 0], [0.18, 0.92, 0.94, 1.08, 0.05], [0, 0.88, 0.9, 1.02, 0.0], [-0.24, 0.84, 0.89, 0.9, 0.27], [-0.4, 0.8, 0.87, 0.74, 0.06], [-0.58, 0.72, 0.84, 0.56, 0.1], [-0.72, 0.6, 0.8, 0.36, 0.04], [-0.9, 0.44, 0.76, 0.1, 0.09], [-1.02, 0.22, 0.6, -0.1, 0.06]];
const HEADV = { rin: { jaw: 0.96, chin: 0.98, nose: 0.86 }, ganji: { jaw: 1.2, chin: 1.08, nose: 1.15 }, suzu: { jaw: 0.94, chin: 1, nose: 0.86 }, sayo: { jaw: 0.92, chin: 1.03, nose: 0.92 } };
export const FACES = {
  idle: { brow: 0.4, eye: 0.95, mouth: 0, curve: 0, teeth: 0 }, focus: { brow: 0.8, eye: 0.8, mouth: 0, curve: -0.2, teeth: 0 }, smirk: { brow: 0.35, eye: 0.8, mouth: 0.05, curve: 0.9, teeth: 0 },
  atk: { brow: 1, eye: 1, mouth: 0.85, curve: -0.2, teeth: 1 }, hit: { brow: -0.6, eye: 0.05, mouth: 0.8, curve: -0.6, teeth: 1 }, block: { brow: 0.9, eye: 0.55, mouth: 0.3, curve: -0.6, teeth: 2 },
  win: { brow: 0.1, eye: 0.9, mouth: 0.6, curve: 1, teeth: 1 }, lose: { brow: -0.8, eye: 0.4, mouth: 0.1, curve: -0.9, teeth: 0 }, ko: { brow: -0.5, eye: 0, mouth: 0.55, curve: -0.4, teeth: 0 }, held: { brow: -0.9, eye: 1.25, mouth: 0.75, curve: -0.5, teeth: 1 }, calm: { brow: 0, eye: 0.6, mouth: 0, curve: 0.25, teeth: 0 },
};
function headGeo(id, th) {
  const v = HEADV[id], s = Math.sin(th), c = Math.cos(th);
  const at = (y) => { let i = 0; while (i < HEADR.length - 2 && y < HEADR[i + 1][0]) i++; const a = HEADR[i], b = HEADR[i + 1], u = clamp((a[0] - y) / (a[0] - b[0]), 0, 1); const j = y < -0.3 ? v.jaw : 1; return [lerp(a[1], b[1], u) * j, lerp(a[2], b[2], u), lerp(a[3], b[3], u), lerp(a[4], b[4], u)]; };
  const S = (lon, y, out = 0) => { const [w, f, b] = at(y); const l = lon * D2R, cl = Math.cos(l), sl = Math.sin(l); const z = (cl >= 0 ? f : b) * cl, x = w * sl; const k = 1 + out; return [(z * s - x * c) * k, y, (z * c + x * s) * k]; };
  const R = [], Lf = [];
  for (const [y0, w0, f, b, m0] of HEADR) { const j = y0 < -0.3 ? v.jaw : 1, w = w0 * j, y = y0 < -0.5 ? y0 * v.chin : y0; const m = f + m0 * (y0 === -0.24 ? v.nose : 1); const ext = (d) => Math.sqrt((Math.max(0, d) * s) ** 2 + (w * c) ** 2) + Math.min(0, d) * Math.abs(s); let r = ext(s >= 0 ? f : b), l = ext(s >= 0 ? b : f); if (s >= 0) r = Math.max(r, m * s); else l = Math.max(l, -m * s); R.push([r, y]); Lf.push([-l, y]); }
  return { S, R, L: Lf, s, c, at };
}
function headDraw(list, id, C, J, F, mir, opt) {
  const r = J.B.head * depth(J.H[2]); const o = pr(J.H); const th = J.hyaw * D2R; const geo = headGeo(id, th); const { S, s, c } = geo;
  const inplane = -(J.hpit * Math.abs(s) * (s >= 0 ? 1 : -1) + J.hrol) * D2R + (J.rot || 0) * D2R; const nod = -Math.sin(J.hpit * D2R) * c * 0.62;
  const ci = Math.cos(inplane), si = Math.sin(inplane); const T = ([x, y]) => [o[0] + (x * ci - y * si) * r, o[1] + (x * si + y * ci) * r];
  const U = (lon, y, out = 0) => { const q = S(lon, y, out); return [...T([q[0], q[1] + nod * q[2]]), q[2]]; }; // on the surface, with its depth
  const X = (lon, y, rad) => { const l = lon * D2R; const z = Math.cos(l) * rad, x = Math.sin(l) * rad; const q = [z * s - x * c, y, z * c + x * s]; return [...T([q[0], q[1] + nod * q[2]]), q[2]]; }; // free point around the head axis
  const near = s >= 0 ? 1 : -1; // which side of the face is toward the viewer (+ = body right)
  const g = G(list, { drop: 5.5, n: 'head', lw: Math.min(LW * 1.9, r * 0.2) });
  const face = [...geo.R.map(T), ...geo.L.slice().reverse().map(T)];
  const lw = r * 0.085; const vis = (q) => q[2] > 0.02;
  const locks = []; // [points on or around the head, width] → drawn behind or in front by depth
  const lock = (pts, w0, w1 = 0.02, col, shd) => { const q = pts.map((p) => X(p[0], p[1], p[2])); const z = q.reduce((a, b) => a + b[2], 0) / q.length; locks.push({ q, z, w0, w1, col, shd }); };
  const ribbon = (q, w0, w1) => { const A = [], B = []; const n = q.length - 1; for (let i = 0; i <= n; i++) { const [nx, ny] = perp(q[Math.max(0, i - 1)], q[Math.min(n, i + 1)]); const w = (i === n ? 0.02 : lerp(w0, w1, i / n) * (1 + 0.35 * Math.sin((i / n) * Math.PI))) * r; A.push([q[i][0] + nx * w, q[i][1] + ny * w, i === n ? 1 : 0]); B.push([q[i][0] - nx * w, q[i][1] - ny * w]); } return [...A, ...B.reverse()]; };
  const drawLocks = (front) => { for (const k of locks.filter((k) => (k.z >= 0) === front).sort((a, b) => a.z - b.z)) { const pts = ribbon(k.q, k.w0, k.w1); g.raw(pts, front ? k.col || C.hair : k.shd || C.hairD, null, (ctx) => { if (front && k.q.length > 2) pen(ctx, [k.q[0], k.q[1], L2(k.q[1], k.q[2], 0.6)], r * 0.16, C.hairH); }, { seam: 1 }); } };

  // ---- hair and headgear that hangs around the skull
  const HL = {
    rin: () => { lock([[150, 0.35, 0.95], [150, -0.35, 1.08], [138, -0.95, 1.12]], 0.3); lock([[-150, 0.35, 0.95], [-150, -0.35, 1.08], [-138, -0.95, 1.12]], 0.3); lock([[180, 0.3, 0.95], [180, -0.5, 1.1], [180, -1.1, 1.14]], 0.34); for (const m of [-1, 1]) { lock([[m * 78, 0.42, 0.98], [m * 74, -0.1, 1.04], [m * 66, -0.62, 1.0]], 0.17); lock([[m * 98, 0.4, 1.0], [m * 98, -0.3, 1.08], [m * 92, -0.8, 1.04]], 0.2); } lock([[24 * near, 0.5, 0.96], [20 * near, 0.32, 1.02], [6 * near, 0.17, 1.04]], 0.13); lock([[-10 * near, 0.5, 0.96], [-14 * near, 0.34, 1.02], [-26 * near, 0.2, 1.02]], 0.12); },
    ganji: () => {},
    suzu: () => { for (const a of [180, 145, -145, 115, -115]) lock([[a, 0.5, 1.02], [a, -0.35, 1.2], [a * 0.985, -0.98, 1.16]], 0.42, 0.24); for (const m of [-1, 1]) { lock([[m * 88, 0.62, 0.98], [m * 80, -0.2, 1.12], [m * 62, -1.12, 1.06]], 0.3, 0.16); } lock([[8 * near, 0.96, 0.62], [30 * near, 0.5, 1.02], [44 * near, 0.02, 1.08]], 0.26, 0.1); lock([[0, 0.98, 0.6], [2 * near, 0.55, 1.02], [6 * near, 0.18, 1.08]], 0.25, 0.1); lock([[-8 * near, 0.96, 0.62], [-26 * near, 0.55, 1.02], [-38 * near, 0.12, 1.06]], 0.24, 0.1); },
    sayo: () => { for (const m of [-1, 1]) lock([[m * 66, 0.7, 0.94], [m * 62, 0, 1.06], [m * 52, -1.05, 1.0]], 0.17, 0.08); lock([[26 * near, 0.95, 0.6], [34 * near, 0.55, 1.02], [52 * near, 0.12, 1.08]], 0.28, 0.1); lock([[14 * near, 0.95, 0.6], [6 * near, 0.55, 1.02], [-16 * near, 0.2, 1.06]], 0.26, 0.1); lock([[4 * near, 0.95, 0.6], [-28 * near, 0.6, 1.0], [-52 * near, 0.16, 1.02]], 0.24, 0.1); },
  }; HL[id]();
  if (DETAIL || 1) drawLocks(false);
  // ---- skull, with the hair mass painted as part of it so the hairline never drifts
  g.raw(face, C.skin, null, (ctx) => {
    // cel shadow: under the hairline, behind the cheek and under the jaw
    const nk = near; const sh = [U(118 * nk, 0.3), U(66 * nk, 0.24), U(60 * nk, -0.1), U(70 * nk, -0.42), U(44 * nk, -0.66), U(18 * nk, -0.86), U(0, -1.0), ...(near > 0 ? geo.L : geo.R).slice(-7).reverse().map(T)];
    fillPts(ctx, sh, C.skinD);
    if (c < -0.25 && Math.abs(s) < 0.9) fillPts(ctx, face, C.skinD);
    if (id === 'ganji') beard(ctx);
    ear(ctx, near); if (Math.abs(s) < 0.4) ear(ctx, -near);
    faceMarks(ctx, 0);
  });
  function ear(ctx, m) { const e = U(96 * m, -0.04, 0.02); if (e[2] < 0.05) return; const w = 0.2 * r * clamp(Math.abs(s) + 0.2, 0.4, 1), h = 0.29 * r; const pts = circ([0, 0], 1).map(([x, y]) => { const a = -0.25; const u = x * w, v = y * h; return [e[0] + (u * Math.cos(inplane + a) - v * Math.sin(inplane + a)), e[1] + (u * Math.sin(inplane + a) + v * Math.cos(inplane + a))]; }); ctx.fillStyle = INK; const p = outline(pts); ctx.lineWidth = lw * 1.4; ctx.strokeStyle = INK; ctx.stroke(p); ctx.fillStyle = C.skin; ctx.fill(p); pen(ctx, [pts[1], [e[0], e[1] + h * 0.2], [e[0] - w * 0.1, e[1] - h * 0.5]], lw * 1.1, C.skinD); }
  function beard(ctx) { const m = near; fillPts(ctx, [U(100 * m, 0.1), U(82 * m, -0.18), U(52 * m, -0.36), U(28 * m, -0.34), U(8, -0.32), U(-28 * m, -0.34), U(-60 * m, -0.36), ...geo.R.slice(-5).map((q) => T([q[0] * 1.02, q[1]])), ...geo.L.slice(-6).reverse().map(T)], C.hair); fillPts(ctx, [U(84 * m, -0.3), U(60 * m, -0.62), U(30 * m, -0.84), U(6 * m, -0.92), ...geo.L.slice(-3).reverse().map(T)], C.hairD); }
  function faceMarks(ctx, late) { // late: eyes and brows, painted over the fringe so they always read
    if (c < -0.55) return; const B = F.brow, E = clamp(F.eye, 0, 1.3), small = r * opt.px < 13; const big = small ? 1.18 : 1;
    const eye = (m) => { // m: +1 body right, -1 body left
      const L0 = 28 * m, wL = 17 * big; const inner = U(L0 - wL * m * 0.92, 0.0), outer = U(L0 + wL * m, 0.05), mid = U(L0, 0.02); if (mid[2] < 0.03 && outer[2] < 0.03 && inner[2] < 0.12) return; if (mid[2] < -0.02) return;
      const h = 0.31 * E * big; const up = U(L0 + 1 * m, 0.05 + h * 0.72), upi = U(L0 - wL * 0.6 * m, 0.03 + h * 0.6), dn = U(L0 + 2 * m, 0.02 - h * 0.42);
      if (E < 0.14) { pen(ctx, [inner, U(L0, -0.05), outer], lw * 2.4); return; }
      const e = new Path2D(); e.moveTo(inner[0], inner[1]); e.quadraticCurveTo(upi[0] * 2 - (inner[0] + up[0]) / 2, upi[1] * 2 - (inner[1] + up[1]) / 2, up[0], up[1]); e.quadraticCurveTo((up[0] + outer[0]) / 2, up[1], outer[0], outer[1]); e.quadraticCurveTo(dn[0], dn[1], inner[0], inner[1]); e.closePath();
      ctx.fillStyle = '#fffaf2'; ctx.fill(e); ctx.save(); ctx.clip(e); const ic = U(L0 - 5 * m * (1 - 0.6 * Math.abs(s)) + (F.look || 0), 0.05 + h * 0.08); const iw = Math.max(0.1, 0.17 * Math.abs(mid[2]) + 0.05) * r * big, ih = 0.2 * r * Math.min(1, E + 0.2) * big; ctx.fillStyle = C.eye; ctx.beginPath(); ctx.ellipse(ic[0], ic[1], iw, ih, inplane, 0, 7); ctx.fill(); ctx.fillStyle = INK; ctx.beginPath(); ctx.ellipse(ic[0], ic[1] + ih * 0.1, iw * 0.55, ih * 0.62, inplane, 0, 7); ctx.fill(); if (!small) { ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(ic[0] + iw * 0.35, ic[1] + ih * 0.42, r * 0.05, 0, 7); ctx.fill(); } ctx.restore();
      const lash = id !== 'ganji' ? 1.9 : 1.4; const o2 = U(L0 + (wL + 5) * m, 0.09); pen(ctx, [inner, upi, up, L2(up, outer, 0.6), id !== 'ganji' ? o2 : outer], lw * lash * 1.5 * big); if (!small) pen(ctx, [outer, dn, L2(dn, inner, 0.4)], lw * 0.7);
    };
    const brow = (m) => { const L0 = 28 * m; const y = 0.36 + (E > 1 ? 0.05 : 0); const a = U(L0 - 19 * m, y - B * 0.13), b = U(L0 + 2 * m, y + 0.05), d = U(L0 + 21 * m, y + 0.02 + B * 0.09); if (b[2] < 0.02) return; pen(ctx, [a, L2(a, b, 0.5), b, d], lw * (id === 'ganji' ? 4 : 2.6) * big, id === 'ganji' ? C.hair : mixc(C.hair, INK, 0.4)); };
    if (late || id === 'ganji') { eye(-near); eye(near); brow(-near); brow(near); if (late) return; }
    // nose: a small wedge in three-quarter, part of the contour in profile
    const nt = U(0, -0.24, 0.2), nb = U(9 * near, -0.31, 0.06); if (Math.abs(s) < 0.95) { pen(ctx, [L2(U(4 * near, 0.02, 0.05), nt, 0.55), nt, nb], lw * 1.35); } else pen(ctx, [nb, U(18 * near, -0.27, 0.04)], lw);
    // mouth
    const op = clamp(F.mouth, 0, 1), cu = F.curve, my = -0.56; const mw = (id === 'ganji' ? 20 : 17) * (1 + 0.45 * op); const l = U(-mw * near * 0.9, my + 0.1 * Math.max(0, cu) - 0.05 * Math.max(0, -cu)), q = U((mw + 6 * Math.max(0, cu)) * near, my + 0.15 * cu), mu = U(0, my - 0.03 * cu + op * 0.05, 0.05), md = U(2 * near, my - 0.02 - op * 0.44 - 0.05 * cu, 0.04);
    if (op < 0.14) { pen(ctx, [l, mu, q], lw * 1.8); if (cu > 0.5) pen(ctx, [q, U((mw + 9) * near, my + 0.24)], lw * 1.2); if (!small) pen(ctx, [U(-7 * near, my - 0.13), U(4 * near, my - 0.15), U(9 * near, my - 0.12)], lw * 0.7, C.skinD); }
    else { const p = outline([[...l.slice(0, 2), 1], mu, [...q.slice(0, 2), 1], md]); ctx.strokeStyle = INK; ctx.lineWidth = lw * 1.5; ctx.stroke(p); ctx.fillStyle = '#8c1f30'; ctx.fill(p); if (F.teeth) { ctx.save(); ctx.clip(p); ctx.fillStyle = '#fffaf2'; const t0 = L2(l, q, 0.5); ctx.beginPath(); const tk = F.teeth === 2 ? 0.34 : 0.08; const A = U(-mw * 1.4 * near, my + 0.2), Bq = U(mw * 1.6 * near, my + 0.2), C2 = U(mw * 1.6 * near, my - tk), D = U(-mw * 1.4 * near, my - tk); ctx.moveTo(A[0], A[1]); ctx.lineTo(Bq[0], Bq[1]); ctx.lineTo(C2[0], C2[1]); ctx.lineTo(D[0], D[1]); ctx.fill(); ctx.restore(); } }
    if (id === 'rin' && !small) { const b = U(44 * near, -0.2); if (b[2] > 0.1) { ctx.save(); ctx.translate(b[0], b[1]); ctx.rotate(inplane - 0.35); ctx.fillStyle = C.trim; ctx.fillRect(-r * 0.17, -r * 0.075, r * 0.34, r * 0.15); ctx.restore(); } } // sticking plaster
    if (id === 'sayo' && !small) for (const m of [near]) { const a = U(42 * m, -0.13), b = U(30 * m, -0.2); if (a[2] > 0) stroke(ctx, [a, b], lw * 1.3, C.trim); }
    if (id === 'suzu' && !small) { const a = U(12 * near, -0.72); if (a[2] > 0) { ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(a[0], a[1], r * 0.045, 0, 7); ctx.fill(); } }
  }
  // ---- masses on top of the skull
  const lateEyes = () => { const l = g.s[g.s.length - 1], a = l.after; l.after = (ctx, q) => { if (a) a(ctx, q); faceMarks(ctx, 1); }; };
  const dome = (k, y0, frontDrop, lonA = -92, lonB = 92) => { const top = [...geo.L.filter((q) => q[1] > y0).reverse(), ...geo.R.filter((q) => q[1] > y0)].map(([x, y]) => T([x * k, y0 + (y - y0) * (1 + (k - 1) * 1.8)])); const ph = Math.atan2(s, c) / D2R; const edge = []; for (let i = 0; i <= 8; i++) { const lon = lerp(ph + 90, ph - 90, i / 8); const q = S(lon, y0, k - 1); const fr = Math.max(0, Math.cos(lon * D2R)); edge.push(T([q[0], q[1] - 0.08 * q[2] + nod * q[2] + frontDrop * fr])); } return [...top, ...edge]; };
  if (id === 'rin') {
    const y0 = 0.42; g.raw(dome(1.1, y0, 0.02), C.cap, C.capD, (ctx) => { fillPts(ctx, [U(150 * near, 0.5, 0.1), U(100 * near, 0.95, 0.1), U(60 * near, 0.62, 0.1), U(84 * near, 0.44, 0.1), U(130 * near, 0.4, 0.1)], C.capD); const a = X(0, 0.5, 1.02), t = X(0, 0.92, 0.92); if (a[2] > -0.2) { fillPts(ctx, [X(22, 0.5, 1.04), X(17, 0.94, 0.88), X(-17, 0.94, 0.88), X(-22, 0.5, 1.04)], C.main); pen(ctx, [X(8 * near, 0.86, 0.96), X(-4 * near, 0.72, 1.02), X(5 * near, 0.72, 1.02), X(-7 * near, 0.55, 1.05)], lw * 1.9); } }, { seam: 1 });
    // the brim: a curved plate reaching forward, and a clip-on visor flipped up on it
    const br = [X(62, 0.44, 0.98), X(40, 0.34, 1.5), X(14, 0.3, 1.72), X(-14, 0.3, 1.72), X(-40, 0.34, 1.5), X(-62, 0.44, 0.98), X(-30, 0.5, 1.02), X(0, 0.52, 1.03), X(30, 0.5, 1.02)]; if (c > -0.5) g.raw(br, C.cap, null, (ctx) => { fillPts(ctx, [X(40, 0.34, 1.5), X(14, 0.3, 1.72), X(-14, 0.3, 1.72), X(-40, 0.34, 1.5), X(-14, 0.34, 1.42), X(14, 0.34, 1.42)], C.main); }, { seam: 1 });
    drawLocks(true); lateEyes();
  } else if (id === 'ganji') {
    g.raw(dome(1.03, 0.52, 0.22), C.hair, null, (ctx) => { for (const a of [-40, -10, 20, 50, 80]) pen(ctx, [X(a * near, 0.62, 0.95), X(a * near * 1.1, 0.86, 0.8), X(a * near * 1.3, 1.02, 0.55)], lw * 1.3, C.hairH); }, { noInk: 0 });
    // topknot
    const kn = X(170, 1.12, 0.36); g.raw(circ(kn, r * 0.36), C.hair, C.hairD, (ctx) => { fillPts(ctx, circ([kn[0] - r * 0.08, kn[1] - r * 0.1], r * 0.24), C.hairD); }, { seam: 1 }); const tb = X(175, 0.98, 0.42); g.raw(circ(tb, r * 0.17), C.trim, null, null, { seam: 1 });
    // round tinted glasses
    g.s[g.s.length - 1].after = (ctx) => { for (const m of [-near, near]) { const q = U(27 * m, 0.02, 0.1); if (q[2] < 0.1) continue; const w = r * 0.27 * clamp(0.35 + q[2] * 0.8, 0.3, 1), h = r * 0.25; ctx.save(); ctx.translate(q[0], q[1]); ctx.rotate(inplane); ctx.beginPath(); ctx.ellipse(0, 0, w, h, 0, 0, 7); ctx.fillStyle = 'rgba(255,120,30,0.42)'; ctx.fill(); ctx.lineWidth = lw * 1.5; ctx.strokeStyle = INK; ctx.stroke(); ctx.beginPath(); ctx.moveTo(-w * 0.5, h * 0.35); ctx.lineTo(w * 0.1, h * 0.75); ctx.lineWidth = lw * 1.1; ctx.strokeStyle = '#fff3d8'; ctx.stroke(); ctx.restore(); } const a = U(44 * near, 0.04, 0.1), b = U(92 * near, 0.06, 0.05); if (a[2] > 0) pen(ctx, [a, L2(a, b, 0.5), b], lw * 1.8); const n1 = U(12 * near, 0.05, 0.14), n2 = U(-12 * near, 0.05, 0.14); pen(ctx, [n1, L2(n1, n2, 0.5), n2], lw * 1.6); };
  } else if (id === 'suzu') {
    g.raw(dome(1.12, 0.45, 0.2), C.hair, C.hairD, (ctx) => { const h = [X(70 * near, 0.72, 1.06), X(30 * near, 0.86, 0.98), X(-10 * near, 0.84, 0.98)]; pen(ctx, h, r * 0.24, C.hairH); fillPts(ctx, [U(170 * near, 0.45, 0.12), U(120 * near, 0.86, 0.1), U(98 * near, 0.6, 0.12), U(112 * near, 0.4, 0.12)], C.hairD); });
    drawLocks(true);
    lateEyes();
    // the visor: one clean wedge across the eyes when she works, pushed up on the hair otherwise
    const vy = 0.5; const v = [X(74 * near, vy + 0.06, 1.16), X(40 * near, vy - 0.02, 1.2), X(0, vy - 0.06, 1.22), X(-40 * near, vy - 0.02, 1.2), X(-62 * near, vy + 0.06, 1.14), X(-34 * near, vy + 0.24, 1.14), X(0, vy + 0.24, 1.16), X(40 * near, vy + 0.26, 1.14)]; if (c > -0.2) g.raw(v, '#0b2a38', null, (ctx) => { stroke(ctx, [X(56 * near, vy + 0.12, 1.18), X(0, vy + 0.1, 1.2), X(-44 * near, vy + 0.12, 1.16)], r * 0.13, C.trim); }, { seam: 1 });
  } else {
    g.raw(dome(1.1, 0.46, 0.24), C.hair, C.hairD, (ctx) => { pen(ctx, [X(80 * near, 0.66, 1.04), X(44 * near, 0.86, 0.94), X(6 * near, 0.88, 0.9)], r * 0.2, C.hairH); });
    drawLocks(true);
    lateEyes();
    // a fox mask pushed to the side of the head
    const mm = mir > 0 ? near : near; const M = (a, y, rd) => X((84 + a) * mm, 0.42 + y, 1.14 + rd); const ms = [[...M(-30, 0.62, -0.12), 1], M(-24, 0.2, 0.06), M(-28, -0.06, 0.06), M(-14, -0.3, 0.1), [...M(0, -0.5, 0.12), 1], M(14, -0.3, 0.1), M(28, -0.06, 0.02), M(24, 0.2, 0), [...M(32, 0.62, -0.16), 1], M(12, 0.38, 0), M(-10, 0.38, 0)].map((q) => [q[0], q[1], q.length > 3 ? 1 : 0]);
    g.raw(ms, C.mask, null, (ctx) => { fillPts(ctx, [M(4, 0.36, 0), M(22, 0.2, 0), M(26, -0.06, 0.02), M(13, -0.3, 0.1), M(1, -0.48, 0.12), M(10, -0.1, 0.1)], C.maskD); pen(ctx, [M(-20, 0.06, 0.07), M(-11, 0.0, 0.1), M(-5, -0.07, 0.12)], lw * 1.9); pen(ctx, [M(20, 0.06, 0.05), M(11, 0.0, 0.1), M(5, -0.07, 0.12)], lw * 1.9); fillPts(ctx, circ(M(0, 0.22, 0.1), r * 0.08), C.trim); fillPts(ctx, circ(M(0, -0.42, 0.14), r * 0.07), INK); stroke(ctx, [M(-26, 0.46, -0.02), M(-22, 0.3, 0.02)], lw * 1.6, C.trim); stroke(ctx, [M(27, 0.46, -0.06), M(23, 0.3, 0)], lw * 1.6, C.trim); }, { seam: 1 });
  }
  return { U, X, T, near, r, tail: X(180, id === 'sayo' ? 0.72 : 0.1, 1.1) };
}
export function headTail(id, J) { // where the ponytail leaves the head (local 2D)
  const th = J.hyaw * D2R, r = J.B.head, o = pr(J.H); const y = id === 'sayo' ? 0.78 : 0.16, rad = 1.06; const a = -(J.hpit * Math.sin(th) + J.hrol) * D2R + (J.rot || 0) * D2R; const x = -rad * Math.sin(th); return [o[0] + (x * Math.cos(a) - y * Math.sin(a)) * r, o[1] + (x * Math.sin(a) + y * Math.cos(a)) * r];
}

// ---------------------------------------------------------------- cloth: chains simulated in world space, one step per sim frame
const CLOTH = {
  rin: { tail: { n: 5, len: 6.2, g: 0.62, d: 0.86 }, bag: { n: 2, len: 7, g: 1.3, d: 0.78 } },
  ganji: { cb1: { n: 5, len: 11, g: 0.9, d: 0.8, st: 0.05 }, cb2: { n: 5, len: 11.5, g: 0.9, d: 0.8, st: 0.05 }, cf: { n: 5, len: 10.5, g: 0.95, d: 0.8, st: 0.06 } },
  suzu: { cb1: { n: 7, len: 11, g: 0.62, d: 0.87, st: 0.035 }, cb2: { n: 7, len: 11.6, g: 0.62, d: 0.87, st: 0.035 }, cf: { n: 6, len: 11, g: 0.66, d: 0.86, st: 0.045 } },
  sayo: { tail: { n: 8, len: 8.4, g: 0.5, d: 0.88 }, scarf: { n: 8, len: 9, g: 0.3, d: 0.9 }, scarf2: { n: 7, len: 8, g: 0.34, d: 0.9 }, sleeveL: { n: 3, len: 11, g: 0.8, d: 0.82 }, sleeveR: { n: 3, len: 11, g: 0.8, d: 0.82 }, obi: { n: 4, len: 6.5, g: 0.6, d: 0.85 } },
};
function anchors(id, J) { // local anchor and rest direction of every chain
  const o = {}; const back = V.mad([0, 0, 0], J.pb.f, -1); const P = (q) => pr(q);
  if (id === 'rin') { o.tail = [headTail(id, J), [-0.9, -0.4]]; const { up } = trunkRings(id, J); o.bag = [P(surf(up, 0.4, 168)), [-0.2, -1]]; }
  if (id === 'sayo') { o.tail = [headTail(id, J), [-0.9, 0.2]]; const n = P(V.mad(J.N, J.cb.f, -5)); o.scarf = [[n[0], n[1] + 2], [-1, -0.1]]; o.scarf2 = [[n[0] - 1, n[1]], [-0.9, -0.4]]; for (const s of ['L', 'R']) o['sleeve' + s] = [P(L3(J['E' + s], J['H' + s], 0.55)), [-0.2, -1]]; const { low } = trunkRings(id, J); o.obi = [P(surf(low, 1.6, 172)), [-0.5, -0.9]]; }
  if (id === 'ganji' || id === 'suzu') { const { low, up } = trunkRings(id, J); const nr = 1; o.cb1 = [P(surf(up, 0.1, -140)), [-0.5, -0.9]]; o.cb2 = [P(surf(up, 0.1, 150)), [-0.62, -0.8]]; o.cf = [P(surf(up, 0.1, 72)), [-0.02, -1]]; }
  return o;
}
export function makeCloth(id) { return { id, c: {}, init: false }; }
export function stepCloth(K, J, fx, fy, face, sc, wind = 0) {
  const A = anchors(K.id, J), defs = CLOTH[K.id]; const W = (q) => [fx + q[0] * face * sc, fy + q[1] * sc];
  for (const k in defs) {
    const D = defs[k], a = A[k]; if (!a) continue; const w = W(a[0]), rd = [a[1][0] * face, a[1][1]]; const len = D.len * sc; let C = K.c[k];
    if (!C || Math.abs(C[0][0] - w[0]) > 170) { const m = Math.hypot(rd[0], rd[1]); C = K.c[k] = Array.from({ length: D.n }, (_, i) => { const x = w[0] + (rd[0] / m) * len * i, y = w[1] + (rd[1] / m) * len * i; return [x, y, x, y]; }); }
    C[0][0] = w[0]; C[0][1] = w[1];
    for (let i = 1; i < D.n; i++) { const q = C[i]; let vx = clamp((q[0] - q[2]) * D.d, -14, 14), vy = clamp((q[1] - q[3]) * D.d, -14, 14); q[2] = q[0]; q[3] = q[1]; q[0] += vx + wind * (0.6 + i * 0.12); q[1] += vy - D.g * sc; if (D.st) { q[0] += (C[i - 1][0] + rd[0] * len - q[0]) * D.st; q[1] += (C[i - 1][1] + rd[1] * len - q[1]) * D.st; } }
    for (let it = 0; it < 4; it++) for (let i = 1; i < D.n; i++) { const p = C[i - 1], q = C[i]; const dx = q[0] - p[0], dy = q[1] - p[1], d = Math.hypot(dx, dy) || 1e-3, e = (d - len) / d; if (i === 1) { q[0] -= dx * e; q[1] -= dy * e; } else { p[0] += dx * e * 0.4; p[1] += dy * e * 0.4; q[0] -= dx * e * 0.6; q[1] -= dy * e * 0.6; } if (q[1] < 1.5) { q[1] = 1.5; q[2] += (q[0] - q[2]) * 0.3; } }
  }
  K.init = true;
}
export function clothLocal(K, fx, fy, face, sc) { const o = {}; for (const k in K.c) o[k] = K.c[k].map((q) => [((q[0] - fx) * face) / sc, (q[1] - fy) / sc]); return o; }
function strip(pts, w0, w1, tip) { const A = [], B = []; const n = pts.length - 1; for (let i = 0; i <= n; i++) { const [nx, ny] = perp(pts[Math.max(0, i - 1)], pts[Math.min(n, i + 1)]); const w = tip && i === n ? 0.3 : lerp(w0, w1, i / n); A.push([pts[i][0] + nx * w, pts[i][1] + ny * w, i === n ? 1 : 0]); B.push([pts[i][0] - nx * w, pts[i][1] - ny * w, i === n ? 1 : 0]); } return { Lp: A, Rp: B, pts: [...A, ...B.reverse()] }; }

// ---------------------------------------------------------------- the whole figure, on a transparent canvas, in local units (y up)
// opt: { alt, hands: [lead, rear], face, cloth, mir, rim, lw, px (screen pixels per unit), detail }
export function drawFigure(ctx, J, opt = {}) {
  if (opt.key) KEY = opt.key; if (opt.rimDir) RIM = opt.rimDir;
  const id = J.id, C = { ...look(id, opt.alt) }; RIMC = opt.rim || '#00f0ff'; LW = opt.lw || 1.5; DETAIL = opt.detail === 0 ? 0 : 1; const mir = opt.mir || 1; const px = opt.px || 2; const cl = opt.cloth || {};
  const list = []; const hands = opt.hands || [1, 1], F = opt.face || FACES.idle;
  const oa = { steel: mir > 0 ? 'R' : 'L', cloth: cl, px };
  const nearLeg = J.QR[2] + J.KR[2] * 0.5 >= J.QL[2] + J.KL[2] * 0.5 ? 'R' : 'L', farLeg = nearLeg === 'R' ? 'L' : 'R';
  const nearArm = J.SR[2] >= J.SL[2] ? 'R' : 'L', farArm = nearArm === 'R' ? 'L' : 'R';
  const hk = (s) => ({ ...oa, hk: 1, flip: handFlip(J, s) }); const kindOf = (s) => (s === 'L' ? hands[0] : hands[1]);
  const back = J.cb.f[2] < -0.3; // turned away from the viewer
  // cloth and gear behind the body
  if (!back) backGear(list, id, C, J, cl, opt);
  const farZ = (J['E' + farArm][2] + J['H' + farArm][2]) / 2 - J.W[2]; const farFront = farZ > 5;
  if (!farFront) arm(list, id, C, J, farArm, true, kindOf(farArm), hk(farArm));
  leg(list, id, C, J, farLeg, true);
  const T = trunk(list, id, C, J, mir, opt); const trunkG = list.pop();
  const lift = J['K' + nearLeg][1] - J['Q' + nearLeg][1]; const over = lift > 6;
  if (!over) leg(list, id, C, J, nearLeg, false);
  list.push(trunkG);
  if (over) leg(list, id, C, J, nearLeg, false);
  if ((id === 'ganji' || id === 'suzu') && cl.cf && !back) sideCoat(list, id, C, J, cl, T);
  if (farFront) arm(list, id, C, J, farArm, true, kindOf(farArm), hk(farArm));
  // neck and head
  const ng = G(list, { n: 'neck' }); const nw = id === 'ganji' ? 9.4 : id === 'suzu' ? 5 : 5.2; const na = V.mad(J.N, J.cb.u, -4), nb = L3(J.N, J.H, 0.62);
  ng.add(tube(na, nb, [[0, nw * 1.15, nw * 1.15], [0.5, nw, nw], [1, nw, nw]], { rim: 0 }), id === 'suzu' ? C.dark : mixc(C.skin, C.skinD, 0.55), id === 'suzu' ? C.darkD : C.skinD);
  if (id === 'suzu') collar(list, C, J);
  if (id === 'ganji') collarG(list, C, J);
  if (id === 'rin') collarR(list, C, J);
  if (id === 'sayo') { const n = V.mad(J.N, J.cb.u, 2.4); const q = [{ c: V.mad(n, J.cb.u, -3.4), r: J.cb.r, f: J.cb.f, w: 9.6, d: 9 }, { c: n, r: J.cb.r, f: J.cb.f, w: 9.8, d: 9.2 }, { c: V.mad(n, J.cb.u, 3.6), r: J.cb.r, f: J.cb.f, w: 7.8, d: 7.4 }]; G(list, { drop: 3 }).add(stack(q), C.trim, C.trimD, (ctx) => { for (const l of [[[0.4, -70], [0.9, -10], [1.4, 60]], [[0.2, -20], [0.5, 30], [1, 80]]]) for (const r of sline(q, l)) pen(ctx, r, 1.6); }); }
  let HD = null; const headAt = list.length; HD = headDraw(list, id, C, J, F, mir, { px });
  if (back) backGear(list, id, C, J, cl, opt);
  arm(list, id, C, J, nearArm, false, kindOf(nearArm), hk(nearArm));
  paint(ctx, list, opt.lwo || LW * 3.5);
  return HD;
}
function handFlip(J, s) { const E = J['E' + s], H = J['H' + s]; return H[0] - E[0] >= -2 ? 1 : -1; } // thumb up
function backGear(list, id, C, J, cl) {
  if (id === 'rin') {
    if (cl.tail) { const g = G(list); const s = strip(cl.tail, 4.4, 2.6, 1); g.add({ pts: s.pts }, C.hair, C.hairD, (ctx) => pen(ctx, cl.tail.slice(1, 4), 1.6, C.hairH)); }
    if (cl.bag) { const [a, b] = cl.bag; const dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy) || 1, ux = dx / d, uy = dy / d, nx = -uy, ny = ux; const T = (x, y) => [a[0] + nx * x + ux * y, a[1] + ny * x + uy * y]; G(list).raw([[...T(-12, -6), 1], [...T(6, -7), 1], [...T(8, 11), 0], [...T(-10, 14), 0]], C.dark, C.darkD, (ctx) => { fillPts(ctx, [T(-12, -6), T(6, -7), T(6.6, 2), T(-11.6, 4)], C.cap); stroke(ctx, [T(-11, 4.2), T(6.6, 2.4)], 2.2, C.pop); fillPts(ctx, [[...T(-6, 6.6), 1], [...T(0, 6), 1], [...T(0.4, 10), 1], [...T(-5.6, 10.6), 1]], C.trim); }); }
  }
  if (id === 'sayo') {
    if (cl.scarf2) G(list).add({ pts: strip(cl.scarf2, 4.6, 5.4).pts }, C.trimD, null);
    if (cl.scarf) { const s = strip(cl.scarf, 5, 6.4); G(list).add(form(s.Lp, s.Rp, [], [], {}), C.trim, C.trimD, (ctx) => { const q = cl.scarf; stroke(ctx, [L2(q[6], q[7], 0.35), L2(q[6], q[7], 0.36)], 0.1, C.trim); }); }
    if (cl.obi) G(list).add({ pts: strip(cl.obi, 3, 4).pts }, C.trim, null);
    if (cl.tail) { const g = G(list); g.add({ pts: strip(cl.tail, 5.6, 3.6, 1).pts }, C.hair, null, (ctx) => pen(ctx, cl.tail.slice(1, 6), 2.2, C.hairH)); g.raw(circ(cl.tail[0], 4.2), C.trim, null); }
  }
  if ((id === 'ganji' || id === 'suzu') && cl.cb1) {
    const a = cl.cb1, b = cl.cb2; const n = a.length - 1; const lerpE = [0.33, 0.66].map((t, i) => { const q = L2(b[n], a[n], t); return [q[0], q[1] + (i ? 3 : -2)]; });
    const pts = [...b.map((q, i) => [...q, i === n ? 1 : 0]), ...lerpE, ...a.slice().reverse().map((q, i) => [...q, i === 0 ? 1 : 0])];
    G(list, { n: 'coatb' }).raw(pts, id === 'suzu' ? C.mainD : dim(C.mainD), null, (ctx) => { const m = a.map((q, i) => L2(b[i], q, 0.5)); pen(ctx, m.slice(1), 2.2); if (id === 'suzu') { fillPts(ctx, [...b.slice(2).map((q, i) => L2(q, a[i + 2], 0.06)), ...m.slice(2).reverse()], C.trimD); stroke(ctx, [b[n], ...lerpE, a[n]], 3, C.trim); } });
  }
}
// the near skirt of a long coat hangs over the near leg
function sideCoat(list, id, C, J, cl, T) {
  const f = cl.cf, b = cl.cb2; const n = Math.min(f.length, b.length) - 1; const e = L2(b[b.length - 1], f[f.length - 1], 0.5); e[1] -= 2.5;
  const Lp = [], Rp = []; for (let i = 0; i <= n; i++) { Lp.push(f[Math.min(i, f.length - 1)]); Rp.push(b[Math.min(i, b.length - 1)]); }
  const F = form(Rp, Lp, [], [], { sh: 0.8 }); F.pts = [...f.map((q, i) => [...q, i === f.length - 1 ? 1 : 0]), e, ...b.slice().reverse().map((q, i) => [...q, i === 0 ? 1 : 0])];
  G(list, { drop: 4, n: 'coat' }).add(F, C.main, C.mainD, (ctx) => { for (const t of [0.32, 0.68]) pen(ctx, [L2(f[1], b[1], t), L2(f[2], b[2], t), L2(f[n - 1], b[n - 1], t)], id === 'ganji' ? 2.2 : 1.6); if (id === 'suzu') stroke(ctx, [f[f.length - 1], e, b[b.length - 1]], 3.2, C.trim); else { const p = L2(f[2], b[2], 0.5); pen(ctx, [L2(f[1], b[1], 0.3), L2(f[1], b[1], 0.55), L2(f[1], b[1], 0.8)], 3); } });
}
function collar(list, C, J) { const u = J.cb.u, q = [{ c: V.mad(J.N, u, -3), r: J.cb.r, f: J.cb.f, w: 11, d: 9.6 }, { c: V.mad(J.N, u, 4), r: J.cb.r, f: J.cb.f, w: 10.6, d: 9.8, b: 0.6 }, { c: V.mad(J.N, u, 11), r: J.cb.r, f: J.cb.f, w: 12.6, d: 11.6, b: 1 }]; const g = G(list, { drop: 3 }); for (const [a, b] of [[24, 172], [-172, -24]]) { const p = patch(q, 0, 2, a, b, a > 0 ? 0 : 0, a > 0 ? 1.8 : 1.8); if (p) g.raw(p, C.main, C.mainD, (ctx) => { for (const r of sline(q, [[1.95, a], [1.9, (a + b) / 2], [1.8, b]])) stroke(ctx, r, 2.6, C.trim); }); } }
function collarG(list, C, J) { const u = J.cb.u, q = [{ c: V.mad(J.N, u, -5), r: J.cb.r, f: J.cb.f, w: 18, d: 13.5 }, { c: V.mad(J.N, u, 1), r: J.cb.r, f: J.cb.f, w: 14, d: 11.6, b: 1 }, { c: V.mad(J.N, u, 6.5), r: J.cb.r, f: J.cb.f, w: 13.4, d: 11.4, b: 1 }]; const g = G(list, { drop: 3 }); for (const [a, b] of [[24, 176], [-176, -24]]) { const p = patch(q, 0, 2, a, b, 0, 1.6); if (p) g.raw(p, C.main, C.mainD, (ctx) => { for (const r of sline(q, [[1.2, a + (a > 0 ? 8 : 0)], [1.5, (a + b) / 2], [1.4, b]])) pen(ctx, r, 1.5); }); } }
function collarR(list, C, J) { const u = J.cb.u, q = [{ c: V.mad(J.N, u, -3), r: J.cb.r, f: J.cb.f, w: 11, d: 9 }, { c: V.mad(J.N, u, 2), r: J.cb.r, f: J.cb.f, w: 9.6, d: 8.6, b: 0.8 }, { c: V.mad(J.N, u, 6), r: J.cb.r, f: J.cb.f, w: 10, d: 9, b: 1 }]; const g = G(list, { drop: 2.6 }); for (const [a, b] of [[16, 176], [-176, -16]]) { const p = patch(q, 0, 2, a, b, 0, 1.7); if (p) g.raw(p, C.main, C.mainD, (ctx) => { for (const r of sline(q, [[0.8, a], [1, (a + b) / 2], [1, b]])) pen(ctx, r, 1.4); }); } }

// ---------------------------------------------------------------- one render per fighter per frame: the figure goes to its own canvas, and the
// body, its reflection, after-images and the hit flash are all stamped from it.
export function makeStamp() {
  const c = document.createElement('canvas'), g = c.getContext('2d'); const t = document.createElement('canvas'), tg = t.getContext('2d');
  const S = { c, w: 0, h: 0, ox: 0, oy: 0, k: 1 };
  // k: canvas pixels per local unit. The figure is drawn facing right; the caller mirrors the stamp.
  S.render = (J, k, opt) => {
    const x0 = -150, x1 = 175, y0 = -40, y1 = 262; const w = Math.ceil((x1 - x0) * k), h = Math.ceil((y1 - y0) * k);
    if (c.width < w || c.height < h) { c.width = w; c.height = h; } else { g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, c.width, c.height); }
    S.w = w; S.h = h; S.k = k; S.ox = -x0 * k; S.oy = y1 * k; g.setTransform(k, 0, 0, -k, S.ox, S.oy); g.globalAlpha = 1;
    return drawFigure(g, J, opt);
  };
  S.tint = (col) => { if (t.width !== c.width || t.height !== c.height) { t.width = c.width; t.height = c.height; } tg.globalCompositeOperation = 'copy'; tg.drawImage(c, 0, 0); tg.globalCompositeOperation = 'source-in'; tg.fillStyle = col; tg.fillRect(0, 0, t.width, t.height); return t; };
  // draw at (sx, sy) = the root on screen, s = screen pixels per local unit
  S.put = (ctx, sx, sy, s, face, img = c, flipY = 1) => { ctx.save(); ctx.translate(sx, sy); ctx.scale((face * s) / S.k, (flipY * s) / S.k); ctx.drawImage(img, 0, 0, S.w, S.h, -S.ox, -S.oy, S.w, S.h); ctx.restore(); };
  return S;
}
