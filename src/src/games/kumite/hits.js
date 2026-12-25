// NEON KUMITE · the drawings of a blow. A smear is one loaded brush dragged after the limb; contact is a cut of paper light held for two drawings and then
// broken up; a heavy blow gets an impact drawing, where the street drops away to ink and brush lines and only the two bodies are left.
const H = (n) => { const x = Math.sin(n * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x); };
// what the striking limb leaves behind: [light, body, dark]
const PAINT = { rin: ['#fbf8ea', '#cdd84e', '#6f7f35'], ganji: ['#f2f6fa', '#aebccc', '#c65a2c'], sayo: ['#ffe9f2', '#dc6a9c', '#6c2f5c'], suzu: ['#e8fbff', '#8fd0dc', '#2f5f7c'] };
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
// Suzu's machine: a dark hull with one eye, four shrouded rotors, two folding vanes like a moth's
export function drone(ctx, t, lit, rim) {
  const P = (pts, col) => { ctx.fillStyle = col; ctx.beginPath(); pts.forEach((q, i) => (i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1]))); ctx.closePath(); ctx.fill(); }; const ink = '#07080f';
  const pod = (x, y, r, far) => { ctx.fillStyle = ink; ctx.beginPath(); ctx.ellipse(x, y, r + 1, r * 0.34 + 1.6, 0, 0, 7); ctx.fill(); ctx.fillStyle = far ? '#161b2a' : '#2a3346'; ctx.beginPath(); ctx.ellipse(x, y + 0.8, r, r * 0.34, 0, 0, 7); ctx.fill(); ctx.fillStyle = '#0c101b'; ctx.beginPath(); ctx.ellipse(x, y - 0.6, r * 0.84, r * 0.24, 0, 0, 7); ctx.fill(); ctx.strokeStyle = 'rgba(190,214,230,0.5)'; ctx.lineWidth = 0.7; const a = t * 1.7 + x; ctx.beginPath(); ctx.moveTo(x - Math.cos(a) * r * 0.8, y - 0.6 - Math.sin(a) * r * 0.2); ctx.lineTo(x + Math.cos(a) * r * 0.8, y - 0.6 + Math.sin(a) * r * 0.2); ctx.stroke(); ctx.strokeStyle = rim; ctx.lineWidth = 0.8; ctx.beginPath(); ctx.ellipse(x, y - 0.6, r, r * 0.34, 0, Math.PI * 1.02, Math.PI * 1.6); ctx.stroke(); };
  pod(-11, -8.5, 6.4, 1); pod(9, -9, 6, 1);
  P([[-9, -1], [-24, -9.5], [-27, -3], [-19, 2.4], [-8, 3.4]], ink); P([[-9.4, 0], [-23, -7.6], [-25.4, -3.2], [-18.4, 1.4]], '#33506b'); P([[-9.4, 0.4], [-24, -5.2], [-25.4, -3.2], [-18.4, 1.4]], '#1a2a44');
  P([[-13, -3.4], [-5, -7.4], [6, -7], [14.4, -3], [16.2, 1.6], [11, 6.2], [-3, 7.2], [-11.6, 3.6]], ink); P([[-12, -3], [-4.8, -6.4], [5.8, -6], [13.6, -2.4], [15, 1.5], [10.4, 5.2], [-2.8, 6.2], [-10.8, 3]], '#4a5a72'); P([[-11.4, 0.4], [2, 1.6], [9, 0.2], [15, 1.5], [10.4, 5.2], [-2.8, 6.2], [-10.8, 3]], '#1e2638'); P([[-12, -3], [-4.8, -6.4], [5.8, -6], [5.4, -5.1], [-4.6, -5.4], [-11, -2.4]], rim); P([[-6, -2.6], [2, -3.8], [2, -2.9], [-6, -1.7]], '#6cc4cc');
  ctx.fillStyle = ink; ctx.beginPath(); ctx.arc(9.6, 0, 4.4, 0, 7); ctx.fill(); ctx.fillStyle = lit ? '#e9ffff' : '#3aa7b8'; ctx.beginPath(); ctx.arc(10.2, 0, 2.7, 0, 7); ctx.fill(); ctx.fillStyle = '#dffcff'; ctx.beginPath(); ctx.arc(10.9, -0.9, 0.9, 0, 7); ctx.fill();
  pod(-6, 6.6, 7.4); pod(13, 6.4, 6.8);
}
// a bolt: a moth burnt into the air. Drawn on twos, the wings only half there, a hot thread for a body
export function bolt(ctx, r, age, big) {
  const n = age >> 1, up = [0.95, 0.35, -0.2, 0.45][n % 4]; ctx.lineJoin = 'round';
  for (const q of [-1, 1]) { const s = up * (q < 0 ? 1 : 0.8); ctx.fillStyle = '#1f7f9a'; ctx.globalAlpha = 0.8; ctx.beginPath(); ctx.moveTo(r * 0.5, 0); ctx.quadraticCurveTo(r * 0.1, q * r * (0.8 + s), -r * 1.3, q * r * (1.25 + s)); ctx.lineTo(-r * (0.9 + 0.3 * H(n)), q * r * (0.75 + s * 0.6)); ctx.lineTo(-r * 1.7, q * r * (0.7 + s * 0.4)); ctx.lineTo(-r * 0.8, q * r * 0.25); ctx.closePath(); ctx.fill();
    ctx.globalAlpha = 1; ctx.fillStyle = '#c9f6fa'; ctx.beginPath(); ctx.moveTo(r * 0.5, 0); ctx.quadraticCurveTo(r * 0.0, q * r * (0.7 + s), -r * 1.3, q * r * (1.25 + s)); ctx.quadraticCurveTo(-r * 0.2, q * r * (0.5 + s * 0.8), r * 0.1, q * r * 0.1); ctx.fill(); }
  for (let i = 0; i < 5 + big * 2; i++) { const y = (H(n * 3 + i) - 0.5) * r * 1.8, l = r * (1.4 + 2.4 * H(n + i * 7)), x = -r * (0.4 + H(i + n * 5)); ctx.fillStyle = i % 2 ? '#eafcff' : '#5fd0dc'; ctx.globalAlpha = 0.85; ctx.beginPath(); ctx.moveTo(x, y - r * 0.05); ctx.lineTo(x - l, y); ctx.lineTo(x, y + r * 0.05); ctx.fill(); }
  ctx.globalAlpha = 1; ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.moveTo(r * 1.25, 0); ctx.lineTo(r * 0.1, -r * 0.3); ctx.lineTo(-r * 2.1, 0); ctx.lineTo(r * 0.1, r * 0.3); ctx.fill();
}
// a field round a body: broken brush arcs that jump from drawing to drawing
export function arcs(ctx, x, y, rx, ry, col, frame) {
  const n = frame >> 1; ctx.save(); for (let i = 0; i < 9; i++) { const a0 = H(n + i * 3.7) * 6.283, l = 0.35 + 0.8 * H(n * 2 + i), k = 0.94 + 0.12 * H(i + n * 5), w = 1.4 + 3.4 * H(i * 5 + n); ctx.fillStyle = i % 3 ? col : '#ffffff'; ctx.globalAlpha = i % 3 ? 0.85 : 0.95; ctx.beginPath(); for (let j = 0; j <= 8; j++) { const a = a0 + (l * j) / 8; ctx.lineTo(x + Math.cos(a) * rx * k, y + Math.sin(a) * ry * k); } for (let j = 8; j >= 0; j--) { const a = a0 + (l * j) / 8, t = Math.sin((Math.PI * j) / 8) * w; ctx.lineTo(x + Math.cos(a) * (rx * k - t), y + Math.sin(a) * (ry * k - t)); } ctx.fill(); } ctx.restore();
}
// the beam of a super: a rope of torn light. open 0..1
export function beam(ctx, x0, y0, x1, h, frame) {
  const n = frame >> 1, L = x1 - x0, M = 14, lay = (k, col, a, rag) => { ctx.fillStyle = col; ctx.globalAlpha = a; ctx.beginPath(); const e = (i, s) => { const t = i / M, thick = Math.min(1, 0.12 + t * 5) * (1 + rag * (H(n * 7 + i * 3 + s) - 0.4)); return [x0 + L * t + (i === M ? Math.sign(L) * h * (H(n + s + k) - 0.6) : 0), y0 + s * h * k * thick]; }; ctx.moveTo(x0 - Math.sign(L) * h * 0.4, y0); for (let i = 0; i <= M; i++) ctx.lineTo(...e(i, -1)); for (let i = M; i >= 0; i--) ctx.lineTo(...e(i, 1)); ctx.fill(); };
  ctx.save(); lay(1.35, '#14586e', 0.55, 0.7); lay(1, '#49bccb', 0.9, 0.5); lay(0.55, '#f6fffb', 1, 0.35);
  for (let i = 0; i < 16; i++) { const t = H(n * 3 + i), y = y0 + (H(n + i * 7) - 0.5) * h * 3.2, l = L * (0.08 + 0.22 * H(i * 5 + n)), w = h * (0.03 + 0.07 * H(i + n * 2)); ctx.globalAlpha = 0.9; ctx.fillStyle = i % 3 ? '#8fe3ea' : '#ffffff'; ctx.beginPath(); ctx.moveTo(x0 + L * t * 0.8, y); ctx.lineTo(x0 + L * t * 0.8 + l * 0.4, y - w); ctx.lineTo(x0 + L * t * 0.8 + l, y); ctx.lineTo(x0 + L * t * 0.8 + l * 0.4, y + w); ctx.fill(); } ctx.restore();
}
