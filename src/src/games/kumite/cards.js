// NEON KUMITE · colours by night, the mark of a wide dry brush, and the lines that race past in a super.
const H = (n) => { const x = Math.sin(n * 91.7 + 4.1) * 43758.5453; return x - Math.floor(x); };
const rgb = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)); export const mixc = (a, b, t) => { const A = rgb(a), B = rgb(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join(''); };
export const quiet = (c) => { if (!c || c.length !== 7 || c[0] !== '#') return c; const A = rgb(c), B = [150, 128, 108], q = A.map((v, i) => Math.round(v + (B[i] - v) * 0.45)); return '#' + q.map((v) => v.toString(16).padStart(2, '0')).join(''); }; // the colour as the night leaves it
// one stroke from (x0,y0) to (x1,y1): many hairs, each running dry at its own place
export function stroke(g, x0, y0, x1, y1, w, cols, seed, n = 26) {
  const dx = x1 - x0, dy = y1 - y0, l = Math.hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l; for (let i = 0; i < n; i++) { const o = (i / (n - 1) - 0.5) * w, a = H(seed + i) * 0.16, b = 1 - Math.pow(H(seed + i * 7), 2) * 0.5, h = (w / n) * (0.5 + H(seed + i * 3) * 0.9), bow = Math.sin(H(seed) * 6) * w * 0.12; g.fillStyle = cols[Math.floor(H(seed + i * 11) * cols.length)]; g.globalAlpha = 0.55 + 0.4 * H(seed + i * 5);
    const at = (t, s) => [x0 + dx * t + nx * (o + s + bow * Math.sin(t * 3.1)), y0 + dy * t + ny * (o + s + bow * Math.sin(t * 3.1))]; g.beginPath(); g.moveTo(...at(a, 0)); g.quadraticCurveTo(...at((a + b) / 2, -h * 1.5), ...at(b, 0)); g.quadraticCurveTo(...at((a + b) / 2, h * 1.5), ...at(a, 0)); g.fill(); } g.globalAlpha = 1; }
// the cut of a super: thin lines of light racing past. t runs with the drawings
export function rush(g, W, y, h, col, t) {
  const n = t >> 1, P = W * 2, A = g.globalAlpha; for (let i = 0; i < 16; i++) { const l = W * (0.2 + 0.5 * H(i * 3)), x = ((H(i) * P - n * W * 0.1 * (0.6 + H(i * 9))) % P + P) % P - W * 0.6, yy = y + h * H(i * 13), w = h * (0.002 + 0.012 * Math.pow(H(i * 5), 2)); g.globalAlpha = A * (0.2 + 0.5 * H(i * 17)); g.fillStyle = i % 5 ? mixc(col, '#2a2236', 0.35) : '#f3e9d6'; g.beginPath(); g.moveTo(x, yy); g.lineTo(x + l * 0.4, yy - w); g.lineTo(x + l, yy); g.lineTo(x + l * 0.4, yy + w); g.fill(); } g.globalAlpha = A;
}
