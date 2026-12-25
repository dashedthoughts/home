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
const ellipse = ([x, y, rx, ry, r = 0]) => { const o = []; for (let i = 0; i < 40; i++) { const a = (i / 40) * Math.PI * 2, c = Math.cos(a) * rx, s = Math.sin(a) * ry; o.push([x + c * Math.cos(r) - s * Math.sin(r), y + c * Math.sin(r) + s * Math.cos(r)]); } return o; };
const poly = (s) => (typeof s === 'string' ? curve(s, true) : typeof s[0] === 'number' ? ellipse(s) : s);
const trace = (g, p) => { g.moveTo(p[0][0], p[0][1]); for (let i = 1; i < p.length; i++) g.lineTo(p[i][0], p[i][1]); g.closePath(); };

export function pen(g, ink = '#120a16') {
  const T = {
    g, curve,
    fill(s, col) { g.fillStyle = col; g.beginPath(); trace(g, poly(s)); g.fill(); },
    // everything f draws stays inside the shape
    inside(s, f) { g.save(); g.beginPath(); trace(g, poly(s)); g.clip(); f(); g.restore(); },
    // a stroke along points; w is one width (tapered at both ends) or a list of widths from start to end
    line(s, w = 6, col = ink) { const p = typeof s === 'string' ? curve(s) : s, n = p.length - 1, W = Array.isArray(w) ? (t) => { const q = t * (w.length - 1), i = Math.min(w.length - 2, Math.floor(q)), f = q - i, e = f * f * (3 - 2 * f); return w[i] + (w[i + 1] - w[i]) * e; } : (t) => w * (0.22 + 0.78 * Math.pow(Math.sin(Math.PI * Math.min(1, Math.max(0, t))), 0.6)); const L = [0]; for (let i = 1; i <= n; i++) L.push(L[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1])); ribbon(p, (i) => W(L[i] / (L[n] || 1)), col); },
    // round a whole shape: thin toward the light, heavy away from it, and drawn out fine where it comes to a point
    edge(s, w = 6, col = ink) { let p = poly(s); let A = 0; for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length]; A += a[0] * b[1] - b[0] * a[1]; } const sg = A > 0 ? 1 : -1, N = p.length; const near = new Float32Array(N).fill(99); for (let i = 0; i < N; i++) { const a = p[(i + N - 1) % N], b = p[i], c = p[(i + 1) % N], u = [b[0] - a[0], b[1] - a[1]], v = [c[0] - b[0], c[1] - b[1]]; if ((u[0] * v[0] + u[1] * v[1]) / ((Math.hypot(...u) * Math.hypot(...v)) || 1) < 0.1) for (const s of [1, -1]) for (let k = 0, d = 0, j = i; k < N && d < 40; k++) { near[j] = Math.min(near[j], d); const q = (j + s + N) % N; d += Math.hypot(p[q][0] - p[j][0], p[q][1] - p[j][1]); j = q; } } p = [...p, p[0]]; ribbon(p, (i) => { const pt = Math.min(1, 0.34 + near[i % N] / 40); const a = p[Math.max(0, i - 1)], b = p[Math.min(p.length - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, k = (dy / l) * sg * -0.55 + (-dx / l) * sg * 0.83; return w * pt * (0.84 + 0.4 * k); }, col); },
    // flat colour, what lies on it, then its outline
    shape(s, col, on, w = 6, line = ink) { const p = poly(s); T.fill(p, col); if (on) T.inside(p, on); if (w) T.edge(p, w, line); },
    // the shade one shape throws on what is under it
    cast(s, dx, dy, col) { T.fill(poly(s).map(([x, y]) => [x + dx, y + dy]), col); },
    dot(x, y, rx, ry, col, r = 0) { g.fillStyle = col; g.beginPath(); g.ellipse(x, y, rx, ry, r, 0, 7); g.fill(); },
  };
  function ribbon(p, W, col) {
    g.fillStyle = col; g.beginPath(); for (let i = 0; i < p.length; i++) { const r = Math.max(0.3, W(i) / 2); g.moveTo(p[i][0] + r, p[i][1]); g.arc(p[i][0], p[i][1], r, 0, Math.PI * 2, true); if (i) { const a = p[i - 1], b = p[i], q = Math.max(0.3, W(i - 1) / 2), dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy); if (l < 1e-4) continue; const x = -dy / l, y = dx / l; g.moveTo(a[0] + x * q, a[1] + y * q); g.lineTo(b[0] + x * r, b[1] + y * r); g.lineTo(b[0] - x * r, b[1] - y * r); g.lineTo(a[0] - x * q, a[1] - y * q); g.closePath(); } } g.fill();
  }
  // one eye. up and lo: the lids from the inner corner to the outer. iris [x, y, rx, ry]. lash: widths along the upper lid. hi: where the two lights sit, in shares of the iris
  T.eye = (e) => {
    const up = curve(e.up), lo = curve(e.lo), ball = [...up, ...lo.slice().reverse()], [x, y, rx, ry] = e.iris; T.fill(ball, e.white || '#fbf6f0');
    T.inside(ball, () => {
      T.dot(x, y, rx, ry, e.dark); T.dot(x, y + ry * 0.34, rx * 0.8, ry * 0.58, e.light); T.dot(x, y - ry * 0.02, rx * 0.44, ry * 0.5, e.pupil || '#1a0d16'); g.lineWidth = rx * 0.13; g.strokeStyle = e.pupil || '#1a0d16'; g.beginPath(); g.ellipse(x, y, rx * 0.95, ry * 0.97, 0, 0, 7); g.stroke();
      T.line(up.map(([a, b]) => [a, b + (e.cast || 9)]), [e.cast || 9, (e.cast || 9) * 2.1, (e.cast || 9) * 2.2, (e.cast || 9) * 1.8], e.shade || 'rgba(70,36,72,0.5)');
      const h = e.hi || [0.34, -0.4, 0.3, 0.26, -0.42, 0.45, 0.14]; T.dot(x + rx * h[0], y + ry * h[1], rx * h[2], ry * h[3], '#fff'); T.dot(x + rx * h[4], y + ry * h[5], rx * h[6], rx * h[6] * 1.1, '#fff');
    });
    T.line(up, e.lash, e.ink || ink); (e.flicks || []).forEach((f) => T.line(f, [e.fw || 9, 5, 0.6], e.ink || ink)); if (e.low) T.line(e.low, e.lw || [0.8, 3.4, 4.6, 2], e.lowc || ink); if (e.fold) T.line(e.fold, [0.8, 3.2, 2.6, 0.6], e.foldc || ink);
  };
  return T;
}
