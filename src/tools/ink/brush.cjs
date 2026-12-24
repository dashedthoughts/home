// NIGHT BRUSH: a small brush engine. Everything is a stroke made of bristle lanes.
// Channel colours (drawn straight onto the canvas, mixing is exact): ink = black, fill = R, line = G, shade = B, cover = A
const { Path2D } = require('./canvas.cjs');
const INK = '#000', FILL = '#f00', LINE = '#0f0', SHADE = '#00f';
const rng = s => { s = (s * 2654435761) >>> 0; return () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
const clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x, lerp = (a, b, t) => a + (b - a) * t;
const ss = (a, b, x) => { x = clamp((x - a) / (b - a || 1e-6)); return x * x * (3 - 2 * x); };
// smooth 1D noise, -1..1
const noise1 = seed => { const r = rng(seed), g = Array.from({ length: 64 }, () => r() * 2 - 1); return x => { const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f); return lerp(g[i & 63], g[(i + 1) & 63], u); }; };
// Catmull-Rom through points, resampled evenly; gives points, normals, u 0..1
function curve(P, n = 90) {
  const raw = []; const g = i => P[clamp(i, 0, P.length - 1)];
  for (let i = 0; i < P.length - 1; i++) for (let k = 0; k < 16; k++) { const t = k / 16, a = g(i - 1), b = g(i), c = g(i + 1), d = g(i + 2), f = j => .5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t * t * t); raw.push([f(0), f(1)]); }
  raw.push(P[P.length - 1]); const L = [0]; for (let i = 1; i < raw.length; i++) L.push(L[i - 1] + Math.hypot(raw[i][0] - raw[i - 1][0], raw[i][1] - raw[i - 1][1]));
  const T = L[L.length - 1] || 1, pts = []; let j = 0; for (let i = 0; i < n; i++) { const s = T * i / (n - 1); while (j < L.length - 2 && L[j + 1] < s) j++; const f = clamp((s - L[j]) / (L[j + 1] - L[j] || 1)); pts.push([lerp(raw[j][0], raw[j + 1][0], f), lerp(raw[j][1], raw[j + 1][1], f)]); }
  const nor = pts.map((p, i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)], x = b[0] - a[0], y = b[1] - a[1], l = Math.hypot(x, y) || 1; return [-y / l, x / l]; });
  const ds = T / (n - 1), kap = nor.map((m, i) => { const a = nor[Math.max(0, i - 2)], b = nor[Math.min(n - 1, i + 2)], k = Math.min(n - 1, i + 2) - Math.max(0, i - 2); return (a[0] * b[1] - a[1] * b[0]) / (k * ds || 1); }); // signed curvature: + bends towards +normal
  return { pts, nor, len: T, n, kap };
}
// a scroll: comes in from `from`, sweeps round (cx,cy) and winds in. dir +1 clockwise on screen. outer side is v = -1
function scroll({ cx, cy, R, a0, sweep, dir = 1, k = .28, from, bend = .9, squash = 1, rot = 0 }) {
  const S = [], C = Math.cos(rot), Z = Math.sin(rot), at = (t) => { const a = a0 + dir * sweep * t, r = R * Math.pow(k, Math.pow(t, 1.15)); let x = Math.cos(a) * r, y = Math.sin(a) * r * squash; return [cx + x * C - y * Z, cy + x * Z + y * C]; };
  if (from) { const p1 = at(0), p2 = at(.004), l = Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) || 1, d = Math.hypot(p1[0] - from[0], p1[1] - from[1]) * bend, q = [p1[0] - (p2[0] - p1[0]) / l * d * .5, p1[1] - (p2[1] - p1[1]) / l * d * .5], q0 = [lerp(from[0], q[0], .55), lerp(from[1], q[1], .55)]; // cubic that arrives along the circle
    const m = 14; for (let i = 0; i < m; i++) { const t = i / m, u = 1 - t; S.push([0, 1].map(j => u * u * u * from[j] + 3 * u * u * t * q0[j] + 3 * u * t * t * q[j] + t * t * t * p1[j])); } }
  const m = Math.max(8, Math.ceil(sweep / .22)); for (let i = 0; i <= m; i++) S.push(at(i / m));
  for (let k2 = 0; k2 < 2; k2++) for (let i = 1; i < S.length - 1; i++) S[i] = [0, 1].map(j => (S[i - 1][j] + 2 * S[i][j] + S[i + 1][j]) / 4);
  return S;
}
// width profiles
const prof = {
  comma: u => .16 + .84 * ss(0, .5, u) * (1 - .45 * ss(.62, 1, u)),
  ball: u => (.2 + .8 * ss(0, .34, u)) * (1 - .66 * ss(.5, 1, u)),
  plume: u => (.13 + .87 * ss(-.02, .46, u)) * (1 - .62 * ss(.6, 1, u)),
  moon: u => Math.pow(Math.sin(Math.PI * clamp(.012 + .976 * Math.pow(u, .8))), 1.3),
  fat: u => .55 + .45 * Math.sin(Math.PI * clamp(u * .9 + .08)),
  dash: u => Math.pow(Math.sin(Math.PI * clamp(.06 + u * .94)), .7),
  punch: u => (1 - .72 * u) * (.35 + .65 * ss(0, .12, u)),
  flick: u => ss(0, .18, u) * (1 - ss(.35, 1, u) * .92), even: () => 1,
};
// billows on the outer edge: [[u0, u1, height], ...] , round humps that meet in a cusp
const billow = (L, u) => { for (const [a, b, h] of L) if (u > a && u < b) return 1 + h * Math.pow(Math.sin(Math.PI * Math.pow((u - a) / (b - a), 1.25)), .62); return 1; };
// Build the bristle lanes of a stroke as one path.
// w: full width; dryA/dryB: how far (0..1 of u) the bristles split at the start/end; hollow: 0..1 eaten from the inner side (v = +1 side)
// vr: v range function(u) -> [lo, hi]; gaps: flying white 0..1; round: round tip at start / end
function lanes(c, o) {
  const { w, p = prof.comma, dryA = 0, dryB = 0, trimA = 0, trimB = 1, hollow = 0, gaps = 0, cuts = [], scal = null, seed = 1, roundA = 0, roundB = .06, vr, wob = .05, clump = 3 } = o;
  const r = rng(seed), N = o.n || clamp(Math.round(w / 4.2), 5, 24), out = new Path2D(), nw = noise1(seed + 7), nh = noise1(seed + 13), R0 = [], R1 = [];
  for (let i = 0; i <= N + clump; i++) { R0.push(r()); R1.push(r()); }
  // strips that split are not all alike: groups of bristles hold together
  const cl = (A, i) => .62 * A[Math.floor(i / clump)] + .38 * A[i];
  const wet = u => { let h = p(u) * w / 2 * (1 + wob * nw(u * 7 + seed)); const cap = h; if (roundA) h = Math.min(h, cap * Math.sqrt(clamp(1 - (1 - clamp((u - trimA) / roundA)) ** 2))); if (roundB) h = Math.min(h, cap * Math.sqrt(clamp(1 - (1 - clamp((trimB - u) / roundB)) ** 2))); return h; };
  let any = false;
  for (let i = 0; i < N; i++) {
    const v = -1 + (2 * i + 1) / N, mid = 1 - Math.abs(v) * .35, a = trimA + dryA * cl(R0, i) * (trimB - trimA) * (1.15 - mid * .3), b = trimB - dryB * cl(R1, i) * (trimB - trimA);
    if (b - a < .03) continue;
    const gs = []; if (gaps) { const k = Math.floor(r() * 2 + gaps * 2.4); for (let g = 0; g < k; g++) if (r() < gaps * 1.2) { const m = lerp(a, b, r()), l = (.03 + .16 * r()) * gaps * 1.6; gs.push([m - l, m + l]); } }
    let run = []; const flush = () => { if (run.length > 1) { const A = run; out.moveTo(A[0][0], A[0][1]); for (let q = 1; q < A.length; q++) out.lineTo(A[q][0], A[q][1]); for (let q = A.length - 1; q >= 0; q--) out.lineTo(A[q][2], A[q][3]); out.closePath(); any = true; } run = []; };
    for (let j = 0; j < c.n; j++) {
      const u = j / (c.n - 1); if (u < a - 1e-6 || u > b + 1e-6) { flush(); continue; }
      const H = wet(u); let s = 1.32; if (dryA) s *= ss(a, a + .1 + dryA * .16, u); if (dryB) s *= ss(b, b - .1 - dryB * .16, u);
      for (const [x, y] of gs) if (u > x && u < y) s *= clamp(1 - 1.5 * Math.sin(Math.PI * (u - x) / (y - x)));
      for (const [m, l] of cuts) { const q = Math.abs(u - m - (cl(R0, i) - .5) * l * .9) / (l / 2 + 1e-6); s *= q < 1 ? 0 : ss(1, 1 + .07 / l, q); } // the stroke tears in two
      let lo = -1, hi = 1; if (vr) [lo, hi] = vr(u);
      if (hollow) hi = Math.min(hi, lerp(1, -1.05, clamp(hollow * (1 + .35 * nh(u * 5 + 3)) * (.75 + .5 * ss(0, .5, u)))) + (cl(R1, i) - .5) * .3 * ss(0, .3, hollow));
      s *= ss(lo - 1.2 / N, lo + .6 / N, v) * ss(hi + 1.2 / N, hi - .9 / N, v);
      const hw = s * H / N; if (hw < .16) { flush(); continue; }
      const q = c.pts[j], m = c.nor[j], sg = o.flip ? -1 : 1, bl = scal ? billow(scal, u) : 1, K = c.kap[j], lim = d => { d *= d * sg < 0 && bl > 1 ? 1 + (bl - 1) * Math.min(1, Math.abs(d) / H) ** 2 : 1; return K * d > .92 ? .92 / K : d; }, d0 = lim(clamp(v - s / N, -1, 1) * H * sg), d1 = lim(clamp(v + s / N, -1, 1) * H * sg);
      run.push([q[0] + m[0] * d0, q[1] + m[1] * d0, q[0] + m[0] * d1, q[1] + m[1] * d1]);
    } flush();
  } return any ? out : null;
}
// one full brush mark: ink under, flat colour, shade on the low side, bone line on the crest
function mark(g, P, o) {
  const c = curve(P, o.res || 90), out = o.out === undefined ? 3.2 : o.out, flip = o.flip; const body = lanes(c, o); if (!body) return c;
  g.lineJoin = 'round'; g.lineCap = 'round';
  if (o.op !== 'noink' && out > 0) { g.strokeStyle = INK; g.fillStyle = INK; g.lineWidth = out * 2; g.stroke(body); g.save(); g.translate(out * .45, out * .7); g.stroke(body); g.restore(); }
  g.fillStyle = o.color || FILL; g.fill(body);
  const L = o.light || [-.5, -.86];
  if (o.shade) { const sh = lanes(c, { ...o, seed: o.seed + 31, hollow: o.hollow || 0, dryA: Math.min(.8, (o.dryA || 0) + .42), dryB: Math.min(.85, (o.dryB || 0) + .3), trimA: Math.max(o.trimA || 0, .1), gaps: .25,
      vr: u => { const j = Math.round(u * (c.n - 1)), n = c.nor[j], d = (n[0] * L[0] + n[1] * L[1]) * (flip ? -1 : 1), s = o.shade; // d > 0: v = +1 side is lit
        return d < 0 ? [1 - 2 * s * (.45 + .55 * -d), 1.1] : [-1.1, -1 + 2 * s * (.15 + .85 * d) * (d > .25 ? 1 : 0)]; } });
    if (sh) { g.save(); g.clip(body); g.fillStyle = SHADE; g.fill(sh); g.restore(); } }
  if (o.line) for (const l of [].concat(o.line)) hair(g, c, { p: o.p || prof.comma, w: o.w, flip, seed: o.seed, ...l });
  if (o.scal && !o.noNotch) for (const [a, b, h] of o.scal) if (h > .05 && b < .9) hair(g, c, { p: o.p || prof.comma, w: o.w, flip, seed: o.seed + 5, v: s => -1.02 + (.3 + h * 1.4) * Math.pow(s, .7), a: b - .004, b: b + .05 + h * .22, t: 2.2 + o.w * .035, color: INK, taper: 1 });
  if (o.streak) { const r = rng(o.seed + 77); for (let i = 0; i < o.streak; i++) { const a = (o.trimA || 0) + .06 + r() * .3, l = .08 + r() * .22; hair(g, c, { p: o.p || prof.comma, w: o.w, flip, seed: o.seed + i, v: -.75 + 1.5 * r(), a, b: a + l, t: 1.3 + r() * 1.6, color: INK }); } }
  if (o.flick) for (const [u, len, th, lift = .5] of o.flick) { const j = Math.round(u * (c.n - 1)), q = c.pts[j], q2 = c.pts[Math.min(c.n - 1, j + 1)], m = c.nor[j], H = (o.p || prof.comma)(u) * o.w / 2 * (flip ? -1 : 1), l = Math.hypot(q2[0] - q[0], q2[1] - q[1]) || 1, t = [(q2[0] - q[0]) / l, (q2[1] - q[1]) / l], n0 = [m[0] * (flip ? 1 : -1), m[1] * (flip ? 1 : -1)], e = [q[0] - m[0] * H * .93, q[1] - m[1] * H * .93];
    const f = new Path2D(), n = n0, w2 = th / 2; f.moveTo(e[0] - t[0] * len * .5 - n[0] * th, e[1] - t[1] * len * .5 - n[1] * th); f.quadraticCurveTo(e[0] + n[0] * th * .9, e[1] + n[1] * th * .9, e[0] + t[0] * len + n[0] * len * lift, e[1] + t[1] * len + n[1] * len * lift); f.quadraticCurveTo(e[0] + t[0] * len * .35 - n[0] * th * .2, e[1] + t[1] * len * .35 - n[1] * th * .2, e[0] + t[0] * len * .3 - n[0] * th * 1.4, e[1] + t[1] * len * .3 - n[1] * th * 1.4); f.closePath();
    g.save(); g.globalCompositeOperation = 'destination-over'; g.fillStyle = o.color || FILL; g.fill(f); g.strokeStyle = INK; g.lineWidth = out * 2; g.stroke(f); g.restore(); g.fillStyle = o.color || FILL; g.fill(f); }
  return c;
}
// thin confident line that follows a mark at offset v, thick and thin
function hair(g, c, { v = -.62, a = .3, b = .8, t = 4, w, p, flip, seed = 1, color = LINE, ink = 0, wav = 0, taper = 0 }) {
  const f = new Path2D(), A = [], B = [], nz = noise1(seed + 91); const i0 = Math.round(a * (c.n - 1)), i1 = Math.round(b * (c.n - 1)); if (i1 - i0 < 2) return;
  for (let j = i0; j <= i1; j++) { const s = (j - i0) / (i1 - i0), u = j / (c.n - 1), q = c.pts[j], m = c.nor[j], H = p(u) * w / 2 * (flip ? -1 : 1), d = ((typeof v === 'function' ? v(s) : v) + wav * nz(u * 9)) * H, h = t / 2 * (taper ? Math.pow(1 - s, .8) : Math.pow(Math.sin(Math.PI * clamp(.04 + s * .94)), .8)) * (.8 + .45 * nz(u * 11 + 5)); A.push([q[0] + m[0] * (d - h), q[1] + m[1] * (d - h)]); B.push([q[0] + m[0] * (d + h), q[1] + m[1] * (d + h)]); }
  A.forEach((q, i) => i ? f.lineTo(q[0], q[1]) : f.moveTo(q[0], q[1])); B.reverse().forEach(q => f.lineTo(q[0], q[1])); f.closePath();
  if (ink) { g.strokeStyle = INK; g.lineWidth = ink * 2; g.lineJoin = 'round'; g.stroke(f); } g.fillStyle = color; g.fill(f);
}
// flung ink: fat drop with a neck pointing back at where it came from
function drop(g, x, y, ang, r, tail, { color = FILL, ink = 2.4 } = {}) {
  const f = new Path2D(), c = Math.cos(ang), s = Math.sin(ang), T = (a, b) => [x + a * c - b * s, y + a * s + b * c]; const K = 1.25;
  const m = (n, ...q) => f[n](...q.flatMap(p => T(...p))); m('moveTo', [-tail, 0]); m('bezierCurveTo', [-tail * .45, -r * .12], [-r * .9, -r], [r * .15, -r]); m('bezierCurveTo', [r * K, -r], [r * K, r], [r * .15, r]); m('bezierCurveTo', [-r * .9, r], [-tail * .45, r * .12], [-tail, 0]); f.closePath();
  if (ink) { g.strokeStyle = INK; g.lineWidth = ink * 2; g.lineJoin = 'round'; g.stroke(f); } g.fillStyle = color; g.fill(f);
}
// bite a hole: ragged lobed shape, with a rim of ink, then nothing
function bite(g, x, y, r, seed, { rim = 3, sx = 1, sy = 1, rot = 0, color = INK } = {}) {
  const nz = noise1(seed), pts = []; const M = 30; for (let i = 0; i < M; i++) { const a = i / M * Math.PI * 2, q = r * (1 + .3 * nz(i / M * 6 % 6 + (i / M > .83 ? 0 : 0)) * Math.sin(Math.PI * i / M) + .16 * Math.sin(a * 3 + seed)); let X = Math.cos(a) * q * sx, Y = Math.sin(a) * q * sy; pts.push([x + X * Math.cos(rot) - Y * Math.sin(rot), y + X * Math.sin(rot) + Y * Math.cos(rot)]); }
  const f = new Path2D(); pts.forEach((p, i) => { const q = pts[(i + 1) % M], m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]; i ? f.quadraticCurveTo(p[0], p[1], m[0], m[1]) : f.moveTo(m[0], m[1]); }); { const p = pts[0], q = pts[1]; f.quadraticCurveTo(p[0], p[1], (p[0] + q[0]) / 2, (p[1] + q[1]) / 2); } f.closePath();
  if (rim) { g.save(); g.globalCompositeOperation = 'source-atop'; g.strokeStyle = color; g.fillStyle = color; g.lineWidth = rim * 2; g.stroke(f); g.restore(); }
  g.save(); g.globalCompositeOperation = 'destination-out'; g.fillStyle = '#000'; g.fill(f); g.restore();
}
module.exports = { INK, FILL, LINE, SHADE, rng, clamp, lerp, ss, noise1, curve, scroll, prof, lanes, mark, hair, drop, bite };
