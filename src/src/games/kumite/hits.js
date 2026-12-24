// NEON KUMITE · the drawings of a blow. A smear is one loaded brush dragged after the limb; contact is a cut of paper light held for two drawings and then
// broken up; a heavy blow gets an impact drawing, where the street drops away to ink and brush lines and only the two bodies are left.
const H = (n) => { const x = Math.sin(n * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x); };
// what the striking limb leaves behind: [light, body, dark]
const PAINT = { rin: ['#fbf8ea', '#cdd84e', '#6f7f35'], ganji: ['#f2f6fa', '#aebccc', '#c65a2c'], suzu: ['#ffe9f2', '#e88ab4', '#7a3c68'], sayo: ['#e8fbff', '#8fd0dc', '#2f5f7c'] };
export function brush(ctx, Q, scale, k, id, alt, seed) { // Q: screen points, old to new
  const n = Q.length, C = PAINT[id] || PAINT.rin, N = 9, S = []; const M = 18; for (let i = 0; i <= M; i++) { const u = (i / M) * (n - 1), j = Math.min(n - 2, Math.floor(u)), t = u - j, a = Q[Math.max(0, j - 1)], b = Q[j], c = Q[j + 1], d = Q[Math.min(n - 1, j + 2)]; S.push([0, 1].map((q) => 0.5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t * t + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t * t * t))); }
  const nr = S.map((_, i) => { const a = S[Math.max(0, i - 1)], b = S[Math.min(M, i + 1)], x = b[0] - a[0], y = b[1] - a[1], l = Math.hypot(x, y) || 1; return [-y / l, x / l]; });
  ctx.save(); for (let h = 0; h < N; h++) { const o = (h / (N - 1)) * 2 - 1, r = H(seed + h * 3.1), i0 = Math.min(M - 4, Math.floor(M * (0.04 + r * 0.5 + Math.abs(o) * 0.18))), w = (1.5 + H(seed + h) * 1.5) * scale * k; // each hair starts where it runs dry
    ctx.fillStyle = h === 0 || h === N - 1 ? C[2] : H(seed + h * 7) < 0.34 ? C[0] : C[1]; ctx.globalAlpha = 0.92; ctx.beginPath(); const e = (i, s) => { const u = (i - i0) / (M - i0), sp = (2 + 8.5 * Math.pow(i / M, 1.3)) * scale * k, q = w * Math.sin(Math.PI * Math.min(1, 0.05 + u * 0.8)) * s; return [S[i][0] + nr[i][0] * (o * sp + q), S[i][1] + nr[i][1] * (o * sp + q)]; };
    ctx.moveTo(...e(i0, 1)); for (let i = i0 + 1; i <= M; i++) ctx.lineTo(...e(i, 1)); for (let i = M; i >= i0; i--) ctx.lineTo(...e(i, -1)); ctx.fill(); } ctx.restore();
}
// contact. t drawing number, r reach in units, dir the way the blow travels, a its tilt
export function burst(ctx, x, y, r, t, life, dir, a, col, scale, seed) {
  const k = t / life, R = r * scale; ctx.save(); ctx.translate(x, y); ctx.rotate(a); if (dir < 0) ctx.scale(-1, 1);
  const n = 11, star = (m, c) => { ctx.fillStyle = c; ctx.beginPath(); for (let i = 0; i < n * 2; i++) { const g = (i / (n * 2)) * 6.2832 + (H(seed + i) - 0.5) * 0.2, long = 0.62 + 0.75 * Math.pow(Math.abs(Math.sin(g)), 2) + (Math.cos(g) > 0.4 ? 0.35 : 0), q = i % 2 ? 0.26 + 0.1 * H(seed + i * 3) : long * (0.6 + 0.6 * H(seed + i * 5)); ctx.lineTo(Math.cos(g) * q * R * m * 0.8, Math.sin(g) * q * R * m); } ctx.closePath(); ctx.fill(); };
  if (k < 0.45) { star(1.12, col); star(0.8, '#fffaf0'); } // held
  else { const u = (k - 0.45) / 0.55; ctx.globalAlpha = 1 - u * u; for (let i = 0; i < 9; i++) { const g = (i / 9) * 6.2832 + H(seed + i) * 0.6, d = R * (0.55 + u * 1.1) * (0.7 + 0.6 * H(seed + i * 2)), l = R * 0.5 * (1 - u) * (0.5 + H(seed + i * 9)), w = R * 0.045 * (1.2 - u); ctx.save(); ctx.rotate(g); ctx.fillStyle = i % 3 ? '#fffaf0' : col; ctx.beginPath(); ctx.moveTo(d, 0); ctx.lineTo(d + l * 0.4, -w); ctx.lineTo(d + l, 0); ctx.lineTo(d + l * 0.4, w); ctx.fill(); ctx.restore(); } }
  ctx.restore();
}
// the ground of an impact drawing: ink with dry pale strokes flying from the contact, or for the hardest blow the paper itself
export function impact(ctx, W, HH, x, y, paper, a, seed, dir) {
  ctx.save(); ctx.globalAlpha = a; ctx.fillStyle = paper ? '#e9dcc2' : '#0b0d14'; ctx.fillRect(-30, -30, W + 60, HH + 60); const L = Math.hypot(W, HH), n = 46;
  for (let i = 0; i < n; i++) { const g = ((i + H(seed + i) * 0.9) / n) * 6.2832, near = 0.16 + 0.22 * H(seed + i * 3) + (Math.cos(g) * dir < -0.3 ? 0.1 : 0), d0 = L * near, w = L * 0.0035 * (0.5 + 3 * Math.pow(H(seed + i * 5), 2)), c = Math.cos(g), s = Math.sin(g); ctx.fillStyle = paper ? (i % 5 ? '#17131a' : '#b8402a') : i % 5 ? '#d9cfba' : '#c8552c'; ctx.globalAlpha = a * (paper ? 0.9 : 0.34 + 0.5 * H(seed + i * 7));
    ctx.beginPath(); ctx.moveTo(x + c * d0, y + s * d0); ctx.lineTo(x + c * L - s * w * 5, y + s * L + c * w * 5); ctx.lineTo(x + c * L + s * w * 5, y + s * L - c * w * 5); ctx.fill(); }
  ctx.restore();
}
let ink = null; // a body as one flat shape of ink
export function inked(W, H2, dpr, col, draw) { if (!ink) ink = document.createElement('canvas'); const w = Math.round(W * dpr), h = Math.round(H2 * dpr); if (ink.width !== w || ink.height !== h) { ink.width = w; ink.height = h; } const g = ink.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, w, h); g.setTransform(dpr, 0, 0, dpr, 0, 0); draw(g); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = col; g.fillRect(0, 0, w, h); return ink; }
