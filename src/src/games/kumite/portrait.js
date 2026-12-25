// NEON KUMITE · the drawn fighters under the viaduct, like a film still: a paper lantern on the right, the cold tube light of the arcade on the left.
import { mixc } from './cards.js';

const H = (n) => { const x = Math.sin(n * 127.1 + 9.7) * 43758.5453; return x - Math.floor(x); };
// hue: the lamps behind · cold: the tube light
const LAMPS = { rin: { hue: ['#ff7a35', '#ffb45e'], cold: '#59e6d6' }, ganji: { hue: ['#ff5b2c', '#ffa04a'], cold: '#7fc4ff' }, suzu: { hue: ['#ff8a4a', '#6fe0ee'], cold: '#66f0ff' }, sayo: { hue: ['#ff5a4a', '#ff9ac0'], cold: '#8fb8ff' } };
const layer = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; };
// a soft copy without ctx.filter (not every phone has it): halve and halve again, then stretch
function soft(src, times) { let c = src; for (let i = 0; i < times; i++) { const n = layer(c.width / 2, c.height / 2), g = n.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(c, 0, 0, n.width, n.height); c = n; } for (let i = 0; i < times - 1; i++) { const n = layer(c.width * 2, c.height * 2), g = n.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(c, 0, 0, n.width, n.height); c = n; } return c; }
const glow = (g, x, y, r, col, a) => { const q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, col); q.addColorStop(0.35, col + '66'); q.addColorStop(1, col + '00'); g.globalAlpha = a; g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r * 2); g.globalAlpha = 1; };

// the arcade behind, far out of focus: cold tube light on the left, a lit arch and lanterns on the right
export function street(g, W, h, id) {
  const S = LAMPS[id], seed = id.length * 13 + id.charCodeAt(0);
  const q = g.createLinearGradient(0, 0, W, h); q.addColorStop(0, '#0b2430'); q.addColorStop(0.5, '#1a1626'); q.addColorStop(1, '#3a1a1c'); g.fillStyle = q; g.fillRect(0, 0, W, h);
  const far = layer(W / 2, h / 2), f = far.getContext('2d'); f.scale(0.5, 0.5);
  f.strokeStyle = '#4a2420'; f.lineWidth = h * 0.16; f.beginPath(); f.arc(W * 0.8, h * 0.72, h * 0.62, Math.PI, 0); f.stroke(); f.fillStyle = '#d9853c'; f.globalAlpha = 0.55; f.beginPath(); f.arc(W * 0.8, h * 0.72, h * 0.5, Math.PI, 0); f.fill(); f.globalAlpha = 1;
  f.fillStyle = '#1b1220'; f.fillRect(W * 0.4, h * 0.5, W * 0.62, h * 0.12); for (let i = 0; i < 6; i++) f.fillRect(W * (0.52 + i * 0.1), h * 0.2, W * 0.012, h * 0.5);
  f.fillStyle = '#0c1a26'; f.fillRect(0, 0, W * 0.3, h); f.fillStyle = S.cold; f.globalAlpha = 0.8; f.fillRect(W * 0.05, h * 0.1, W * 0.2, h * 0.035); f.globalAlpha = 0.4; f.fillRect(W * 0.12, h * 0.3, W * 0.14, h * 0.025); f.globalAlpha = 1;
  g.drawImage(soft(far, 4), 0, 0, W, h); glow(g, W * 0.12, h * 0.12, h * 0.6, S.cold, 0.3); glow(g, W * 0.95, h * 0.3, h * 0.95, S.hue[0], 0.55);
  const lamps = layer(W / 2, h / 2), m = lamps.getContext('2d'); m.scale(0.5, 0.5); for (let i = 0; i < 13; i++) { const x = W * H(seed + i * 3), y = h * (0.03 + 0.55 * H(seed + i * 5)), r = h * (0.02 + 0.045 * H(seed + i * 7)), c = x < W * 0.35 ? S.cold : S.hue[i % 2]; m.globalAlpha = 0.2 + 0.4 * H(seed + i); m.fillStyle = mixc(c, '#ffffff', 0.15); m.beginPath(); m.arc(x, y, r, 0, 7); m.fill(); }
  g.globalCompositeOperation = 'screen'; g.globalAlpha = 0.8; g.drawImage(soft(lamps, 2), 0, 0, W, h); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
}

// fills the canvas, already sized. paint(g) draws the fighter on a layer of its own. flip: the whole picture mirrored, light and all · bare: only the fighter, the street stands behind already · full: head to foot
export function still(c, id, paint, { flip = false, bare = false, full = false, dim = false } = {}) {
  const S = LAMPS[id], W = c.width, h = c.height, g = c.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, W, h); if (flip) { g.translate(W, 0); g.scale(-1, 1); }
  if (!bare) street(g, W, h, id);
  const L = layer(W, h), q = L.getContext('2d'); q.save(); paint(q); q.restore(); q.globalCompositeOperation = 'source-atop'; // the light falls off across the figure
  const w1 = q.createLinearGradient(W, h * 0.2, W * 0.1, h * 0.8); w1.addColorStop(0, 'rgba(255,150,70,0.15)'); w1.addColorStop(0.5, 'rgba(255,150,70,0.05)'); w1.addColorStop(1, 'rgba(20,40,110,0.18)'); q.fillStyle = w1; q.fillRect(0, 0, W, h);
  const w2 = q.createLinearGradient(0, h * 0.62, 0, h); w2.addColorStop(0, 'rgba(14,10,28,0)'); w2.addColorStop(1, `rgba(14,10,28,${full ? 0.3 : 0.5})`); q.fillStyle = w2; q.fillRect(0, 0, W, h);
  g.globalAlpha = 0.45; if (!bare) g.globalCompositeOperation = 'screen'; g.drawImage(soft(L, 4), 0, 0, W, h); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; g.drawImage(L, 0, 0); // a halo of its own light, then the figure
  if (bare) { g.globalCompositeOperation = 'source-atop'; g.globalAlpha = 0.12; g.drawImage(soft(L, 4), 0, 0, W, h); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; } else {
    const now = soft(L, 4); g.globalCompositeOperation = 'screen'; g.globalAlpha = 0.16; g.drawImage(now, 0, 0, W, h); g.globalAlpha = 1; glow(g, W * 1.02, h * 0.18, h * 0.7, S.hue[0], 0.2); g.globalCompositeOperation = 'source-over'; // bloom, and the lantern just out of the picture
    const v = g.createRadialGradient(W * 0.5, h * 0.45, h * 0.35, W * 0.5, h * 0.5, Math.hypot(W, h) * 0.62); v.addColorStop(0, 'rgba(6,4,14,0)'); v.addColorStop(1, 'rgba(6,4,14,0.55)'); g.fillStyle = v; g.fillRect(0, 0, W, h); }
  if (dim) { g.fillStyle = 'rgba(12,6,20,0.55)'; g.fillRect(0, 0, W, h); }
}
