// Sprays painted once on a small sheet: blossom, leaves, a potted flower, a fern. Red: light to dark; blue: where the flower is.
export function leafSheet() {
  const N = 128, c = document.createElement('canvas'); c.width = N * 4; c.height = N; const x = c.getContext('2d'); let s = 11; const R = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  const put = (cell, px, py, r1, r2, a, v, b = 0) => { x.save(); x.translate(cell * N + px, py); x.rotate(a); x.fillStyle = `rgb(${Math.round(v * 255)},0,${b * 255})`; x.beginPath(); x.moveTo(-r1, 0); x.quadraticCurveTo(-r1 * 0.2, -r2 * 1.5, r1, 0); x.quadraticCurveTo(-r1 * 0.2, r2 * 1.5, -r1, 0); x.fill(); x.restore(); };
  // blossom: loose five-petalled heads, dark ones first
  for (let i = 0; i < 30; i++) { const a = R() * 6.28, r = 50 * Math.sqrt(R()), px = 64 + Math.cos(a) * r, py = 64 + Math.sin(a) * r, k = i / 30, t = R() * 6.28, z = 7 + R() * 4; for (let p = 0; p < 5; p++) { const q = t + p * 1.2566; put(0, px + Math.cos(q) * z * 0.6, py + Math.sin(q) * z * 0.6, z * 0.62, z * 0.5, q, 0.18 + 0.66 * k + R() * 0.16); } x.fillStyle = `rgb(${60 + k * 60},0,0)`; x.beginPath(); x.arc(px, py, 1.6, 0, 7); x.fill(); }
  for (let i = 0; i < 46; i++) { const a = R() * 6.28, r = 50 * Math.sqrt(R()), k = i / 46; put(1, 64 + Math.cos(a) * r, 64 + Math.sin(a) * r, 11 + R() * 5, 4 + R() * 2, a + (R() - 0.5) * 1.6, 0.1 + 0.68 * k + R() * 0.2); }
  // stems grow from the bottom of the cell: canvas y runs down and the sheet is read the right way up
  for (let i = 0; i < 22; i++) { const u = (i + 0.5) / 22, a = (u - 0.5) * 1.9, L = 46 + R() * 34; for (let k = 0; k < 4; k++) { const t = 0.25 + k * 0.23; put(2, 64 + Math.sin(a) * L * t, 126 - Math.cos(a) * L * t, 9, 3.6, a - 1.57 + (k % 2 ? 0.7 : -0.7), 0.2 + t * 0.4 + R() * 0.16); } }
  for (let i = 0; i < 9; i++) { const a = -0.8 + i * 0.2, L = 62 + R() * 34, px = 64 + Math.sin(a) * L, py = 126 - Math.cos(a) * L, t = R() * 6; for (let p = 0; p < 6; p++) { const q = t + p * 1.047; put(2, px + Math.cos(q) * 6, py + Math.sin(q) * 6, 7, 5, q, 0.5 + R() * 0.5, 1); } x.fillStyle = 'rgb(90,0,255)'; x.beginPath(); x.arc(2 * N + px, py, 2.6, 0, 7); x.fill(); }
  for (let i = 0; i < 11; i++) { const a = -1.25 + i * 0.25, L = 78 + R() * 28; for (let k = 0; k < 11; k++) { const t = (k + 1) / 11, b = a * (1 + t * 0.35), px = 64 + Math.sin(b) * L * t, py = 126 - Math.cos(b) * L * t; for (const d of [1, -1]) put(3, px + d * 3, py, 9 * (1.1 - t * 0.8), 2.6, b - 1.57 + d * 0.9, 0.2 + 0.6 * t * (d > 0 ? 1 : 0.7) + R() * 0.14); } }
  return c;
}
// value noise with its easing baked in: 64 x 64 random points, eight steps between each two, and it repeats
export function noiseSheet() {
  const L = 64, K = 8, N = L * K, g = new Float32Array(L * L), out = new Uint8Array(N * N); let s = 7; for (let i = 0; i < g.length; i++) { s = (s * 16807) % 2147483647; g[i] = s / 2147483647; }
  const e = []; for (let i = 0; i < K; i++) { const f = (i + 0.5) / K; e.push(f * f * (3 - 2 * f)); }
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const a = (x / K) | 0, b = (y / K) | 0, c = (a + 1) % L, d = ((b + 1) % L) * L, u = e[x % K], v = e[y % K], p = g[b * L + a], q = g[b * L + c], r = g[d + a], t = g[d + c]; out[y * N + x] = Math.round(255 * ((p + (q - p) * u) * (1 - v) + (r + (t - r) * u) * v)); }
  return out;
}
