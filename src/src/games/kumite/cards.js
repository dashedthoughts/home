// NEON KUMITE · what stands behind a close-up: night, one lamp in the fighter's colour, and the marks of a wide dry brush.
const H = (n) => { const x = Math.sin(n * 91.7 + 4.1) * 43758.5453; return x - Math.floor(x); };
const rgb = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)); export const mixc = (a, b, t) => { const A = rgb(a), B = rgb(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join(''); };
export const quiet = (c) => { if (!c || c.length !== 7 || c[0] !== '#') return c; const A = rgb(c), B = [150, 128, 108], q = A.map((v, i) => Math.round(v + (B[i] - v) * 0.45)); return '#' + q.map((v) => v.toString(16).padStart(2, '0')).join(''); }; // the colour as the night leaves it
// one stroke from (x0,y0) to (x1,y1): many hairs, each running dry at its own place
export function stroke(g, x0, y0, x1, y1, w, cols, seed, n = 26) {
  const dx = x1 - x0, dy = y1 - y0, l = Math.hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l; for (let i = 0; i < n; i++) { const o = (i / (n - 1) - 0.5) * w, a = H(seed + i) * 0.16, b = 1 - Math.pow(H(seed + i * 7), 2) * 0.5, h = (w / n) * (0.5 + H(seed + i * 3) * 0.9), bow = Math.sin(H(seed) * 6) * w * 0.12; g.fillStyle = cols[Math.floor(H(seed + i * 11) * cols.length)]; g.globalAlpha = 0.55 + 0.4 * H(seed + i * 5);
    const at = (t, s) => [x0 + dx * t + nx * (o + s + bow * Math.sin(t * 3.1)), y0 + dy * t + ny * (o + s + bow * Math.sin(t * 3.1))]; g.beginPath(); g.moveTo(...at(a, 0)); g.quadraticCurveTo(...at((a + b) / 2, -h * 1.5), ...at(b, 0)); g.quadraticCurveTo(...at((a + b) / 2, h * 1.5), ...at(a, 0)); g.fill(); } g.globalAlpha = 1; }
export function backing(g, W, h, colour, side = 1) {
  const col = quiet(colour);   const S = Math.max(W, h); g.save(); g.fillStyle = mixc(col, '#120f1c', 0.86); g.fillRect(0, 0, W, h);
  const lx = W * (side > 0 ? 0.78 : 0.22), ly = h * 0.3, q = g.createRadialGradient(lx, ly, 0, lx, ly, S * 0.75); q.addColorStop(0, mixc(col, '#3a3048', 0.5)); q.addColorStop(0.45, mixc(col, '#1c1828', 0.76)); q.addColorStop(1, mixc(col, '#0d0b14', 0.94)); g.fillStyle = q; g.fillRect(0, 0, W, h);
  for (let i = 0; i < 4; i++) stroke(g, W * (side > 0 ? 0.2 + i * 0.22 : 0.8 - i * 0.22), h * 1.08, W * (side > 0 ? 0.44 + i * 0.22 : 0.56 - i * 0.22), -h * 0.08, S * (0.2 - i * 0.025), [mixc(col, '#241d30', 0.62), mixc(col, '#241d30', 0.74), mixc(col, '#0f0c17', 0.88)], 3 + i * 41, 22);
  for (let i = 0; i < 7; i++) { const r = S * (0.012 + 0.03 * H(i * 3 + 2)), x = W * H(i * 5 + 1), y = h * (0.06 + 0.5 * H(i * 7 + 3)); g.globalAlpha = 0.16 + 0.2 * H(i); g.fillStyle = i % 2 ? '#ffca86' : mixc(col, '#ffffff', 0.3); g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); } // far lamps, out of focus
  g.globalAlpha = 1; const f = g.createLinearGradient(0, h * 0.55, 0, h); f.addColorStop(0, 'rgba(12,9,18,0)'); f.addColorStop(1, 'rgba(12,9,18,0.7)'); g.fillStyle = f; g.fillRect(0, 0, W, h); g.restore();
}
// the band of a super: streaming brush lines over night. t runs with the drawings
export function streak(g, W, y, h, col, t, dir) {
  const n = t >> 1; g.fillStyle = mixc(col, '#110e19', 0.84); g.fillRect(-40, y - 20, W + 80, h + 40); for (let i = 0; i < 22; i++) { const l = W * (0.25 + 0.6 * H(i * 3)), x = ((H(i) * W * 1.8 - dir * n * W * 0.09 * (0.6 + H(i * 9))) % (W * 1.8) + W * 1.8) % (W * 1.8) - W * 0.5, yy = y + h * H(i * 13), w = h * (0.012 + 0.05 * Math.pow(H(i * 5), 2)); g.globalAlpha = 0.25 + 0.6 * H(i * 17); g.fillStyle = i % 6 ? mixc(col, '#2a2236', 0.45) : '#f3e9d6'; g.beginPath(); g.moveTo(x, yy); g.lineTo(x + l * 0.4, yy - w); g.lineTo(x + l, yy); g.lineTo(x + l * 0.4, yy + w); g.fill(); } g.globalAlpha = 1;
}
