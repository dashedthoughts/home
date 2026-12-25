// NEON KUMITE · the pen the portraits are drawn with. Every shape is a list of points put down by hand on a sheet 1000 wide and 1250 tall, head facing right.
//   'x y, x y, x y!'   a smooth line through the points; ! is a sharp corner
// A line has weight: it swells and tapers, and an outline is heavier on the side away from the light. Light falls from the upper right, one hard shade, one edge light.
const parse = (s) => (Array.isArray(s) ? s : s.split(',').map((q) => { const c = q.includes('!'), [x, y] = q.replace('!', '').trim().split(/\s+/).map(Number); return { x, y, c }; }));
// through the points: each bend is weighed by how far its neighbours stand
export function curve(s, closed = false, n = 12) {
  const P = parse(s), N = P.length, out = [], at = (i) => P[(i + N) % N], D = (a, b) => Math.hypot(b.x - a.x, b.y - a.y) || 1e-6;
  const tan = (i) => { if (P[i % N].c || (!closed && (i === 0 || i === N - 1))) return null; const a = at(i - 1), b = at(i), c = at(i + 1), d0 = D(a, b), d1 = D(b, c); return [((b.x - a.x) / d0 * d1 + (c.x - b.x) / d1 * d0) / (d0 + d1), ((b.y - a.y) / d0 * d1 + (c.y - b.y) / d1 * d0) / (d0 + d1)]; };
  const S = closed ? N : N - 1; for (let i = 0; i < S; i++) {
    const a = at(i), b = at(i + 1), L = D(a, b), dx = b.x - a.x, dy = b.y - a.y; let t0 = tan(i), t1 = tan((i + 1) % N); t0 = t0 && [t0[0] * L, t0[1] * L]; t1 = t1 && [t1[0] * L, t1[1] * L];
    if (!t0 && !t1) { t0 = [dx, dy]; t1 = t0; } else if (!t0) t0 = [1.5 * dx - 0.5 * t1[0], 1.5 * dy - 0.5 * t1[1]]; else if (!t1) t1 = [1.5 * dx - 0.5 * t0[0], 1.5 * dy - 0.5 * t0[1]];
    for (let k = 0; k < n; k++) { const t = k / n, u = t * t, v = u * t, h1 = 2 * v - 3 * u + 1, h2 = v - 2 * u + t, h3 = 3 * u - 2 * v, h4 = v - u; out.push([h1 * a.x + h2 * t0[0] + h3 * b.x + h4 * t1[0], h1 * a.y + h2 * t0[1] + h3 * b.y + h4 * t1[1]]); }
  }
  if (!closed) out.push([P[N - 1].x, P[N - 1].y]); return out;
}
const wide = (w, t) => { if (!Array.isArray(w)) return w * (0.22 + 0.78 * Math.pow(Math.sin(Math.PI * Math.min(1, Math.max(0, t))), 0.6)); const q = t * (w.length - 1), i = Math.min(w.length - 2, Math.floor(q)), f = q - i, e = f * f * (3 - 2 * f); return w[i] + (w[i + 1] - w[i]) * e; };
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
export const mix = (a, b, t) => { const p = rgb(a), q = rgb(b); return '#' + p.map((v, i) => Math.round(v + (q[i] - v) * t).toString(16).padStart(2, '0')).join(''); };
export const rgba = (h, a) => `rgba(${rgb(h).join(',')},${a})`;
const ellipse = ([x, y, rx, ry, r = 0]) => { const o = []; for (let i = 0; i < 40; i++) { const a = (i / 40) * Math.PI * 2, c = Math.cos(a) * rx, s = Math.sin(a) * ry; o.push([x + c * Math.cos(r) - s * Math.sin(r), y + c * Math.sin(r) + s * Math.cos(r)]); } return o; };
const poly = (s) => (typeof s === 'string' ? curve(s, true) : typeof s[0] === 'number' ? ellipse(s) : s);
const trace = (g, p) => { g.moveTo(p[0][0], p[0][1]); for (let i = 1; i < p.length; i++) g.lineTo(p[i][0], p[i][1]); g.closePath(); };

export function pen(g, ink = '#120a16', weight = 1) {
  const T = {
    g, curve,
    fill(s, col) { g.fillStyle = col; g.beginPath(); trace(g, poly(s)); g.fill(); },
    // everything f draws stays inside the shape
    inside(s, f) { g.save(); g.beginPath(); trace(g, poly(s)); g.clip(); f(); g.restore(); },
    // a stroke along points; w is one width (tapered at both ends) or a list of widths from start to end
    line(s, w = 6, col = ink) { const p = typeof s === 'string' ? curve(s) : s, n = p.length - 1, W = Array.isArray(w) ? (t) => { const q = t * (w.length - 1), i = Math.min(w.length - 2, Math.floor(q)), f = q - i, e = f * f * (3 - 2 * f); return w[i] + (w[i + 1] - w[i]) * e; } : (t) => w * (0.22 + 0.78 * Math.pow(Math.sin(Math.PI * Math.min(1, Math.max(0, t))), 0.6)); const L = [0]; for (let i = 1; i <= n; i++) L.push(L[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1])); ribbon(p, (i) => W(L[i] / (L[n] || 1)), col); },
    // round a whole shape: thin toward the light, heavy away from it, and drawn out fine where it comes to a point
    edge(s, w = 6, col = ink) { let p = poly(s); let A = 0; for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length]; A += a[0] * b[1] - b[0] * a[1]; } const sg = A > 0 ? 1 : -1, N = p.length; const near = new Float32Array(N).fill(99); for (let i = 0; i < N; i++) { const a = p[(i + N - 1) % N], b = p[i], c = p[(i + 1) % N], u = [b[0] - a[0], b[1] - a[1]], v = [c[0] - b[0], c[1] - b[1]]; if ((u[0] * v[0] + u[1] * v[1]) / ((Math.hypot(...u) * Math.hypot(...v)) || 1) < 0.1) for (const s of [1, -1]) for (let k = 0, d = 0, j = i; k < N && d < 40; k++) { near[j] = Math.min(near[j], d); const q = (j + s + N) % N; d += Math.hypot(p[q][0] - p[j][0], p[q][1] - p[j][1]); j = q; } } p = [...p, p[0]]; ribbon(p, (i) => { const pt = Math.min(1, 0.34 + near[i % N] / 40); const a = p[Math.max(0, i - 1)], b = p[Math.min(p.length - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, k = (dy / l) * sg * -0.55 + (-dx / l) * sg * 0.83; return w * weight * pt * (0.84 + 0.4 * k); }, col); },
    // flat colour, what lies on it, then its outline
    shape(s, col, on, w = 6, line = ink) { const p = poly(s); T.fill(p, col); if (on) T.inside(p, on); if (w) T.edge(p, w, line); },
    // a colour that turns into others along a line: [x0, y0, x1, y1], then [share, colour] pairs
    turn([x0, y0, x1, y1], ...st) { const q = g.createLinearGradient(x0, y0, x1, y1); st.forEach(([t, c]) => q.addColorStop(t, c)); return q; },
    // a breath of colour with no edge
    glow(x, y, rx, ry, rgb, a, r = 0) { g.save(); g.translate(x, y); g.rotate(r); g.scale(rx, ry); const q = g.createRadialGradient(0, 0, 0, 0, 0, 1); q.addColorStop(0, `rgba(${rgb},${a})`); q.addColorStop(0.5, `rgba(${rgb},${a * 0.55})`); q.addColorStop(1, `rgba(${rgb},0)`); g.fillStyle = q; g.fillRect(-1, -1, 2, 2); g.restore(); },
    // the band of light on hair: a clean upper edge, and below it the light runs out along the strands. h: how deep, n: how many strands
    halo(s, h, n, col, seed = 1) { const p = curve(s), N = p.length - 1, rnd = (i) => { const x = Math.sin(i * 78.2 + seed * 13.7) * 43758.5; return x - Math.floor(x); }, at = (t) => { const f = Math.min(N - 1e-6, Math.max(0, t * N)), i = Math.floor(f), a = p[i], b = p[i + 1], q = f - i, l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [a[0] + (b[0] - a[0]) * q, a[1] + (b[1] - a[1]) * q, -(b[1] - a[1]) / l, (b[0] - a[0]) / l]; }; const o = (t, d) => { const [x, y, nx, ny] = at(t); return [x + nx * d, y + ny * d]; };
      g.fillStyle = col; g.beginPath(); g.moveTo(...o(0, 0)); for (let i = 1; i <= 40; i++) g.lineTo(...o(i / 40, -h * 0.16 * Math.sin((i / 40) * Math.PI))); for (let i = n; i > 0; i--) { const cut = (j) => (j <= 0 ? 0 : j >= n ? 1 : (j + (rnd(j * 5) - 0.5) * 0.7) / n), a = cut(i), b = cut(i - 1), m = (a + b) / 2 + (rnd(i) - 0.5) * 0.3 * (a - b), e = Math.pow(Math.sin(Math.PI * Math.min(0.96, Math.max(0.04, m))), 0.7), d = h * e * (0.35 + 0.65 * rnd(i * 3)), k = h * e * 0.1; g.quadraticCurveTo(...o(a * 0.4 + m * 0.6, k), ...o(m, d)); g.quadraticCurveTo(...o(b * 0.4 + m * 0.6, k), ...o(b, b > 0 ? k * 0.7 : 0)); } g.closePath(); g.fill(); },
    // the shade one shape throws on what is under it
    cast(s, dx, dy, col) { T.fill(poly(s).map(([x, y]) => [x + dx, y + dy]), col); },
    dot(x, y, rx, ry, col, r = 0) { g.fillStyle = col; g.beginPath(); g.ellipse(x, y, rx, ry, r, 0, 7); g.fill(); },
  };
  // --- paint -----------------------------------------------------------------------------------------------------------------
  // a shape with a soft border, r wide. Its blurred shade falls on the sheet while the shape itself stands far outside it (works in every browser)
  T.soft = (s, col, r = 14) => { const m = (g.getTransform && g.getTransform()) || { a: 1, b: 0 }, k = Math.hypot(m.a, m.b) || 1, D = 6000; g.save(); g.shadowColor = col; g.shadowBlur = Math.max(0.1, 2 * r * k); g.shadowOffsetX = D * m.a; g.shadowOffsetY = D * m.b; g.fillStyle = '#000'; g.beginPath(); trace(g, poly(s).map(([x, y]) => [x - D, y])); g.fill(); g.restore(); };
  // the outline of a stroke as one shape; w as in line()
  T.strip = (s, w) => { const p = typeof s === 'string' ? curve(s) : s, n = p.length - 1, a = [], b = []; for (let i = 0; i <= n; i++) { const t = i / n, q = Math.min(n, i + 1), o = Math.max(0, i - 1), dx = p[q][0] - p[o][0], dy = p[q][1] - p[o][1], l = Math.hypot(dx, dy) || 1, r = wide(w, t) / 2; a.push([p[i][0] - (dy / l) * r, p[i][1] + (dx / l) * r]); b.push([p[i][0] + (dy / l) * r, p[i][1] - (dx / l) * r]); } T.sides = [a, b]; return a.concat(b.slice().reverse()); };
  T.softline = (s, w, col, r = 5) => T.soft(T.strip(s, w), col, r);
  T.mode = (op, a, f) => { g.save(); g.globalCompositeOperation = op; g.globalAlpha = a; f(); g.restore(); };
  // a shadow on skin: a warm glowing border, then the cool body of the shade inside it
  T.shadow = (s, cool, warm, r = 16) => { T.soft(s, warm, r); T.soft(s, cool, r * 0.45); };
  // cel shade: one flat tone with a crisp edge, and along that edge a thin warm line
  T.cel = (s, tone, warm = 'rgba(222,84,58,0.85)', r = 2.4) => { const p = poly(s); if (warm) T.soft(p, warm, r); T.fill(p, tone); };
  // one tapered lock of hair, coloured from root to tip; st: [share, colour] pairs. Dark on its far side, a thin light on the near one
  T.lock = (s, w, st, dark, light) => { const p = typeof s === 'string' ? curve(s) : s, q = T.strip(p, w), [a, b] = T.sides, n = p.length - 1; T.fill(q, T.turn([p[0][0], p[0][1], p[n][0], p[n][1]], ...st)); if (dark) { g.strokeStyle = dark; g.lineWidth = 1.5; g.beginPath(); a.forEach((c, i) => (i ? g.lineTo(...c) : g.moveTo(...c))); g.stroke(); } if (light) { g.strokeStyle = light; g.lineWidth = 1.3; g.beginPath(); b.slice(Math.floor(n * 0.12), Math.floor(n * 0.7)).forEach((c, i) => (i ? g.lineTo(...c) : g.moveTo(...c))); g.stroke(); } };
  // many locks between two guides, a and b. o: w width, root/mid/tip colours, shine colour, at [where the band of light crosses on a, on b], band how wide it is, jit how unruly, seed
  T.locks = (a, b, n, o) => { const A = curve(a, false, 10), B = curve(b, false, 10), N = Math.min(A.length, B.length), pick = (P, i) => { const f = (i / (N - 1)) * (P.length - 1), k = Math.min(P.length - 2, Math.floor(f)), q = f - k; return [P[k][0] + (P[k + 1][0] - P[k][0]) * q, P[k][1] + (P[k + 1][1] - P[k][1]) * q]; }, rnd = (i) => { const x = Math.sin(i * 127.1 + (o.seed || 1) * 311.7) * 43758.5453; return x - Math.floor(x); }, J = o.jit === undefined ? 10 : o.jit, order = []; for (let i = 0; i < n; i++) order.push(i); order.sort((x, y) => rnd(x + 900) - rnd(y + 900));
    for (const i of order) { const u = n > 1 ? i / (n - 1) : 0.5, r1 = rnd(i) - 0.5, r2 = rnd(i + 50) - 0.5, r3 = rnd(i + 99), end = 1 - r3 * (o.uneven === undefined ? 0.22 : o.uneven), p = []; for (let j = 0; j < N; j++) { const t = (j / (N - 1)) * end, x = pick(A, t * (N - 1)), y = pick(B, t * (N - 1)), v = Math.min(1, Math.max(0, u + r2 * 0.1 * t)), k = J * (r1 * Math.sin(t * 5 + r3 * 6) + r2 * t); p.push([x[0] + (y[0] - x[0]) * v + k, x[1] + (y[1] - x[1]) * v + k * 0.5]); }
      const dim = 0.55 * rnd(i + 7), c = (h) => mix(h, o.root, dim), at = Math.min(0.9, Math.max(0.08, (o.at ? o.at[0] + (o.at[1] - o.at[0]) * u : 0.35) + r1 * 0.05)), bw = (o.band || 0.12) * (0.7 + r3 * 0.6), st = [[0, o.root], [Math.max(0.01, at - bw), c(o.mid)]]; if (o.shine && r3 > 0.12) st.push([at, mix(o.shine, o.mid, 0.15 + dim)]); st.push([Math.min(0.94, at + bw * 1.5), c(o.mid)], [1, mix(o.tip, o.mid, dim * 0.6)]); const w = o.w * (0.4 + 1.15 * Math.pow(rnd(i + 31), 1.4));
      T.lock(p, o.wp ? o.wp.map((q) => q * w) : [w * 0.7, w, w * 0.8, 0.5], st, rgba(o.dark || o.root, 0.25 + 0.5 * r3 * r3), r3 > 0.45 && o.shine ? rgba(o.shine, 0.35) : null); } };
  // a painted eye. up, lo: the lids from the inner corner out; iris [x, y, rx, ry]; c: dark, mid, light, tip of the iris; lid: skin colours; n: lash clumps, len their length, out: which way they turn
  T.look = (e) => { const up = curve(e.up), lo = curve(e.lo), ball = [...up, ...lo.slice().reverse()], [x, y, rx, ry] = e.iris, c = e.c, I = e.ink || ink, n = up.length - 1, xs = up.map((p) => p[0]), x0 = Math.min(...xs), x1 = Math.max(...xs), wd = x1 - x0, ys = up.map((p) => p[1]), y0 = Math.min(...ys), y1 = Math.max(...lo.map((p) => p[1]));
    if (!e.cel) T.soft(ball.map(([a, b]) => [a, b - 5]), e.socket || 'rgba(150,62,66,0.4)', 11);
    T.fill(ball, T.turn([x, y0, x, y1], [0, e.cel ? '#d9cfdc' : '#a9a0bd'], [0.45, '#efe8ea'], [1, '#fff6ee']));
    T.inside(ball, () => {
      if (!e.cel) for (const q of [up[0], up[n]]) T.glow(q[0], q[1] + 3, wd * 0.2, 26, '176,82,92', 0.55);
      T.soft([x, y, rx, ry], 'rgba(60,34,70,0.55)', 4);
      T.dot(x, y, rx, ry, T.turn([x, y - ry, x, y + ry], [0, mix(c.dark, '#0c0614', 0.55)], [0.36, c.dark], [0.62, c.mid], [0.88, c.light], [1, c.mid]));
      T.inside([x, y, rx, ry], () => {
        T.mode('screen', 0.85, () => T.glow(x - rx * 0.1, y + ry * 0.62, rx * 0.85, ry * 0.48, e.lit || '255,190,90', 0.9)); if (e.cel) T.mode('screen', 0.7, () => T.glow(x, y + ry * 0.55, rx * 0.95, ry * 0.5, rgb(c.light).join(','), 0.9));
        for (let i = 0; i < 34; i++) { const q = (i / 34) * 6.283 + 0.09 * Math.sin(i * 7), r = 0.6 + 0.36 * Math.abs(Math.sin(i * 12.9)); g.strokeStyle = rgba(i % 3 ? c.tip : c.dark, Math.sin(q) > -0.2 ? (i % 3 ? 0.42 : 0.28) : 0.12); g.lineWidth = rx * (i % 3 ? 0.045 : 0.03); g.beginPath(); g.moveTo(x + Math.cos(q) * rx * 0.38, y + Math.sin(q) * ry * 0.38); g.lineTo(x + Math.cos(q) * rx * r, y + Math.sin(q) * ry * r); g.stroke(); }
        g.lineWidth = rx * 0.2; g.strokeStyle = rgba(c.dark, 0.6); g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, 7); g.stroke();
        T.soft([x, y - ry * 0.04, rx * 0.44, ry * 0.46], c.pupil || '#120810', rx * 0.05);
      });
      T.softline(up.map(([a, b]) => [a, b + (e.cast || 6)]), (e.cast || 6) * 3.4, 'rgba(34,12,46,0.85)', 5);
      T.fill([x + rx * 0.36, y - ry * (e.hi === undefined ? 0.1 : e.hi), rx * 0.23, ry * 0.19, -0.5], '#fffdf8'); T.dot(x - rx * 0.42, y + ry * 0.4, rx * 0.15, rx * 0.16, e.spark || '#bff4ff'); T.softline([[x + rx * 0.5, y + ry * 0.35], [x + rx * 0.66, y + ry * 0.05]], rx * 0.13, 'rgba(255,240,220,0.7)', 1);
    });
    if (e.broken) { const y1 = lo.map(([a, b]) => [a, b + 1.4]); T.line(y1.slice(0, Math.round(n * 0.3)), [0.4, 1.4, 0.3], e.lowc || '#8a3a40'); T.line(y1.slice(Math.round(n * 0.46)), [0.3, 2.4, 3.4], e.lowc || '#8a3a40'); } else T.line(lo.map(([a, b]) => [a, b - 1]), [0.4, 2.2, 2.4, 0.6], 'rgba(255,214,200,0.9)'); if (!e.broken) T.line(lo.map(([a, b]) => [a, b + 1.4]), [0.4, 1.2, 2.4, 3], e.lowc || '#8a3a40');
    // the lid: a crease with a soft shade in it, and light on the lid itself
    if (e.fold) { if (!e.cel) T.softline(e.fold, [2, 8, 8, 2], 'rgba(158,60,62,0.45)', 3); T.line(e.fold, [0.4, 2.6, 2.4, 0.4], e.foldc || '#7c3038'); }
    if (e.cel) { T.fill(T.strip(e.over, e.lash), T.turn([up[0][0], 0, up[n][0], 0], [0, e.warm || '#6a2830'], [0.22, I], [1, I])); return; }
    const W = e.lash || [3, 8, 11, 9, 3]; T.fill(T.strip(up, W), T.turn([up[0][0], 0, up[n][0], 0], [0, e.warm || '#6a2830'], [0.25, I], [1, I]));
    const m = e.n || 7, L = e.len || 20, d = Math.sign(up[n][0] - up[0][0]); for (let i = 0; i < m; i++) { const t = 0.34 + 0.66 * (i / (m - 1)), p = up[Math.round(t * n)], l = L * (0.35 + 0.75 * t) * (i % 2 ? 0.72 : 1), a = (e.fan || 0.9) * t; const qx = p[0] + d * l * Math.sin(a), qy = p[1] - l * Math.cos(a) * 0.8; T.line([[p[0] - d * 3, p[1] + 1], [p[0] + d * l * 0.45, p[1] - l * 0.18], [qx + d * l * 0.25, qy]], [6, 4, 0.5], I); } if (e.wing) T.line(e.wing, [e.wingw || 10, 6, 0.4], I);
    for (let i = 0; i < 3; i++) { const p = lo[Math.round((0.72 + i * 0.09) * n)] || lo[n - 2]; T.line([[p[0], p[1] + 1], [p[0] + d * 3, p[1] + 3], [p[0] + d * 7, p[1] + 5 - i]], [2, 1.2, 0.3], e.lowc || '#6a2830'); } };
  function ribbon(p, W, col) {
    g.fillStyle = col; g.beginPath(); for (let i = 0; i < p.length; i++) { const r = Math.max(0.3, W(i) / 2); g.moveTo(p[i][0] + r, p[i][1]); g.arc(p[i][0], p[i][1], r, 0, Math.PI * 2, true); if (i) { const a = p[i - 1], b = p[i], q = Math.max(0.3, W(i - 1) / 2), dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy); if (l < 1e-4) continue; const x = -dy / l, y = dx / l; g.moveTo(a[0] + x * q, a[1] + y * q); g.lineTo(b[0] + x * r, b[1] + y * r); g.lineTo(b[0] - x * r, b[1] - y * r); g.lineTo(a[0] - x * q, a[1] - y * q); g.closePath(); } } g.fill();
  }
  // one eye. up and lo: the lids from the inner corner to the outer. iris [x, y, rx, ry]. lash: widths along the upper lid. hi: where the two lights sit, in shares of the iris
  T.eye = (e) => {
    const up = curve(e.up), lo = curve(e.lo), ball = [...up, ...lo.slice().reverse()], [x, y, rx, ry] = e.iris; T.fill(ball, e.white || '#fbf6f0');
    T.inside(ball, () => {
      // cut like a stone: a dark upper rim, light gathered below, thin facets round the pupil
      const mid = e.mid || e.light, tip = e.tip || e.light; T.dot(x, y, rx, ry, T.turn([x, y - ry, x, y + ry], [0, e.dark], [0.34, e.dark], [0.58, mid], [0.8, e.light], [1, tip]));
      for (let i = 0; i < 7; i++) { const q = Math.PI * (0.12 + (i / 6) * 0.76), c = Math.cos(q), d = Math.sin(q); T.line([[x + c * rx * 0.42, y + d * ry * 0.46], [x + c * rx * 0.66, y + d * ry * 0.68], [x + c * rx * 0.86, y + d * ry * 0.87]], [rx * 0.05, rx * 0.1, rx * 0.03], tip); }
      T.dot(x, y - ry * 0.02, rx * 0.4, ry * 0.45, e.pupil || '#1a0d16'); T.line([[x - rx * 0.24, y + ry * 0.2], [x, y + ry * 0.33], [x + rx * 0.24, y + ry * 0.2]], [0.6, rx * 0.11, 0.6], mid);
      g.lineWidth = rx * 0.13; g.strokeStyle = e.rim || e.pupil || '#1a0d16'; g.beginPath(); g.ellipse(x, y, rx * 0.95, ry * 0.97, 0, 0, 7); g.stroke();
      T.line(up.map(([a, b]) => [a, b + (e.cast || 9)]), [e.cast || 9, (e.cast || 9) * 2.1, (e.cast || 9) * 2.2, (e.cast || 9) * 1.8], e.shade || 'rgba(70,36,72,0.5)');
      const h = e.hi || [0.34, -0.4, 0.3, 0.26, -0.42, 0.45, 0.14]; T.dot(x + rx * h[0], y + ry * h[1], rx * h[2], ry * h[3], '#fff'); T.dot(x + rx * h[4], y + ry * h[5], rx * h[6], rx * h[6] * 1.1, '#fff');
    });
    T.line(up, e.lash, e.ink || ink); (e.flicks || []).forEach((f) => T.line(f, [e.fw || 9, 5, 0.6], e.ink || ink)); if (e.low) T.line(e.low, e.lw || [0.8, 3.4, 4.6, 2], e.lowc || ink); if (e.fold) T.line(e.fold, [0.8, 3.2, 2.6, 0.6], e.foldc || ink);
  };
  return T;
}
// the same pen with a painter's hand, for the standing figures: every form leans a little from violet to lamplight, shades have a crisp edge, a teal light runs down the side away from the lamp, and the outline takes the colour of what it goes round
export function painted(T, ink) {
  const hex = (c) => typeof c === 'string' && /^#[0-9a-f]{6}$/i.test(c), lum = (c) => { const [r, g, b] = rgb(c); return r * 0.3 + g * 0.59 + b * 0.11; }, far = (a, b) => { const p = rgb(a), q = rgb(b), m = (v) => { const h = Math.max(...v, 1); return v.map((x) => x / h); }, x = m(p), y = m(q); return Math.hypot(x[0] - y[0], x[1] - y[1], x[2] - y[2]); };
  let base = null; const P = { ...T };
  P.fill = (s, c) => (base && hex(c) && lum(c) < lum(base) && far(c, base) < 0.55 ? T.soft(s, rgba(mix(c, '#3a1c58', 0.12), 0.92), P.soften) : T.fill(s, c)); P.soften = 1;
  P.line = (s, w, c = ink) => { const k = c === ink; T.line(s, k ? (Array.isArray(w) ? w.map((x) => x * 0.7) : w * 0.7) : w, k && base ? mix(base, '#170a1e', 0.75) : k ? '#1c1228' : c); };
  P.shape = (s, c, on, w = 6) => { const p = typeof s === 'string' ? T.curve(s, true) : typeof s[0] === 'number' ? null : s; if (!p || !hex(c)) { T.shape(s, c, on, w); return; }
    const X = p.map((q) => q[0]), Y = p.map((q) => q[1]), x0 = Math.min(...X), x1 = Math.max(...X), y0 = Math.min(...Y), y1 = Math.max(...Y), big = Math.min(x1 - x0, y1 - y0), was = base, sw = P.soften, bright = lum(c) > 90;
    T.fill(p, T.turn([x0, y0 + (y1 - y0) * 0.7, x1, y0 + (y1 - y0) * 0.3], [0, mix(c, '#2a1646', bright ? 0.1 : 0.2)], [0.55, c], [1, mix(c, '#ffd9ae', bright ? 0.12 : 0.1)]));
    base = c; P.soften = 1; T.inside(p, () => { if (on) on();
      if (big > 34) { let A = 0; const N = p.length; for (let i = 0; i < N; i++) { const a = p[i], b = p[(i + 1) % N]; A += a[0] * b[1] - b[0] * a[1]; } const sg = A > 0 ? 1 : -1; const run = (dx, dy, col, wd) => { let r = []; const out = () => { if (r.length > 6) { T.line(r, [0.4, wd, wd * 0.8, 0.3], rgba(col, 0.85)); } r = []; }; for (let i = 0; i <= N; i++) { const a = p[i % N], b = p[(i + 1) % N], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = ((b[1] - a[1]) / l) * sg, ny = (-(b[0] - a[0]) / l) * sg; if (nx * dx + ny * dy > 0.62) r.push(a); else out(); } out(); }; const k = Math.min(5, 1.6 + big * 0.02); run(-0.94, -0.34, '#6fe6ec', k); run(0.9, -0.44, '#ffc486', k * 0.8); } });
    base = was; P.soften = sw; if (w) T.edge(p, w * 0.62, mix(c, '#170a1e', 0.74)); };
  return P;
}
