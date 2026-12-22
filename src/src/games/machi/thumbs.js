// Little pictures drawn on canvas from the voxels themselves: pieces, starter blocks, faces.
import { BLOCKS } from './core/blocks.js';
import { portraitRows } from './core/models.js';

const cache = new Map();
const rgb = (hex) => { const n = parseInt(hex.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
const shade = (c, k) => `rgb(${Math.min(255, c[0] * k) | 0},${Math.min(255, c[1] * k) | 0},${Math.min(255, c[2] * k) | 0})`;
const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };

// isometric drawing of a stamp
export function stampThumb(st, size = 96) {
  const key = st; if (cache.has(key)) return cache.get(key);
  const c = canvas(size, size), x = c.getContext('2d'), { w, h, d, data } = st;
  const u = Math.min((size - 10) / ((w + d) * 0.866), (size - 10) / ((w + d) * 0.5 + h), 13);
  const at = (a, b, e) => (a < 0 || b < 0 || e < 0 || a >= w || b >= h || e >= d ? 0 : data[a + w * (e + d * b)]);
  const ox = size / 2 - (w - d) * 0.433 * u, oy = size / 2 + ((w + d) * 0.25 + h * 0.5) * u - (w + d) * 0.5 * u;
  const P = (a, b, e) => [ox + (a - e) * 0.866 * u, oy + (a + e) * 0.5 * u - b * u];
  const poly = (pts, f) => { x.fillStyle = f; x.beginPath(); pts.forEach((p, i) => (i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1]))); x.closePath(); x.fill(); x.strokeStyle = f; x.lineWidth = 0.6; x.stroke(); };
  for (let b = 0; b < h; b++) for (let s = 0; s <= w + d; s++) for (let a = 0; a < w; a++) {
    const e = s - a; if (e < 0 || e >= d) continue;
    const id = at(a, b, e); if (!id) continue;
    const B = BLOCKS[id], col = rgb(B.color), lit = B.em > 0.4 ? 1.25 : 1;
    let q = 0, t = 1; if (B.shape === 'slab') t = 0.5; else if (B.shape === 'post') q = 0.33; else if (B.shape === 'lantern') { q = 0.18; t = 0.9; } else if (B.shape === 'cross') { q = 0.15; t = 0.85; } else if (B.shape === 'curtain') q = 0.1;
    const a0 = a + q, a1 = a + 1 - q, e0 = e + q, e1 = e + 1 - q, y1 = b + t;
    if (!at(a, b + 1, e) || t < 1 || q) poly([P(a0, y1, e0), P(a1, y1, e0), P(a1, y1, e1), P(a0, y1, e1)], shade(col, 1.14 * lit));
    if (!at(a, b, e + 1) || q) poly([P(a0, b, e1), P(a1, b, e1), P(a1, y1, e1), P(a0, y1, e1)], shade(col, 0.88 * lit));
    if (!at(a + 1, b, e) || q) poly([P(a1, b, e0), P(a1, b, e1), P(a1, y1, e1), P(a1, y1, e0)], shade(col, 0.64 * lit));
  }
  const url = c.toDataURL(); cache.set(key, url); return url;
}
// a miniature of a whole world, seen from the south at a slant, every second voxel
export function worldThumb(key, world, sky = '#f0a36a') {
  if (cache.has(key)) return cache.get(key);
  const W = 208, H = 132, c = canvas(W, H), x = c.getContext('2d');
  const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#2b2f5e'); g.addColorStop(0.55, sky); g.addColorStop(1, '#1b1a2a'); x.fillStyle = g; x.fillRect(0, 0, W, H);
  const u = W / (world.W + 8);
  for (let z = 0; z < world.D; z++) for (let X = 0; X < world.W; X++) {
    let y = world.H - 1; while (y > 0 && !world.blocks[X + world.W * (z + world.D * y)]) y--;
    const B = BLOCKS[world.blocks[X + world.W * (z + world.D * y)]], col = rgb(B.color), px = (X + 4) * u, py = 32 + z * u * 0.5 * 0.94 - y * u * 0.72 + 14;
    x.fillStyle = shade(col, 0.98 + (y % 3) * 0.05); x.fillRect(px, py, u + 0.5, u * 0.5 + 0.8);
    const f = z + 1 < world.D ? z + 1 : z; let y2 = y; while (y2 > 3) { const bb = world.blocks[X + world.W * (z + world.D * y2)]; if (z + 1 < world.D && world.blocks[X + world.W * (f + world.D * y2)]) break; if (bb) { const b2 = BLOCKS[bb], c2 = rgb(b2.color); x.fillStyle = shade(c2, b2.em > 0.4 ? 1.15 : 0.62); x.fillRect(px, py + (y - y2) * u * 0.72 + u * 0.5, u + 0.5, u * 0.72 + 0.6); } y2--; }
  }
  const url = c.toDataURL(); cache.set(key, url); return url;
}
// pixel portrait for the speech card
export function portrait(id, look) {
  const key = 'p:' + id; if (cache.has(key)) return cache.get(key);
  const rows = portraitRows(look, 8, 26), n = rows[0].length, px = 8, c = canvas(n * px, rows.length * px), x = c.getContext('2d');
  rows.forEach((r, j) => r.forEach((v, i) => { if (!v) return; const col = rgb(v[0]); x.fillStyle = shade(col, 0.82 + v[1] * 0.017 + (j ? 0 : 0.05)); x.fillRect(i * px, j * px, px + 0.5, px + 0.5); }));
  const url = c.toDataURL(); cache.set(key, url); return url;
}
