// NEON KUMITE · the card portraits: each fighter under the viaduct, lit like a film still. A paper lantern is the key, the cold tube light of the arcade cuts the edge.
// Drawn on the spot from the same figure that fights, so nothing more has to be loaded.
import { solve, CI } from './skel.js';
import { stillPose } from './anim.js';
import { drawFigure, makeCloth, stepCloth, clothLocal } from './figure.js';
import { FACES } from './face.js';
import { mixc } from './cards.js';

const H = (n) => { const x = Math.sin(n * 127.1 + 9.7) * 43758.5453; return x - Math.floor(x); };
// p: pose · F: face · zoom: picture height in head sizes · at: where the head stands (0..1) · key: where the lantern is · hue: the lamps behind
export const SHOTS = {
  rin: { p: { hyaw: 25, cyaw: 22, hrol: -7, hpit: 3, lean: 10, lx: 14, ly: -44, lz: 16, rx: 4, ry: -20, rz: 24, re: 34 }, H: [1, 1], F: 'smirk', zoom: 3.05, at: [0.45, 0.51], key: [0.62, 0.52, 0.6], side: -1, hue: ['#ff7a35', '#ffb45e'], cold: '#59e6d6' },
  ganji: { p: { hyaw: 24, cyaw: 18, hpit: 3, lean: 6, lx: 6, ly: -46, lz: 14, rx: 22, ry: -11, rz: 14, re: 40 }, H: [1, 1], F: 'focus', zoom: 3.35, at: [0.45, 0.52], key: [0.66, 0.42, 0.62], side: -1, hue: ['#ff5b2c', '#ffa04a'], cold: '#7fc4ff' },
  suzu: { p: { hyaw: 20, cyaw: 16, hrol: 6, hpit: 2, lean: 0, lx: 23, ly: 6, lz: 6, le: 24, rx: 6, ry: -40, rz: 14 }, H: [4, 4], F: 'calm', zoom: 3.05, at: [0.44, 0.51], key: [0.5, 0.5, 0.71], side: -1, hue: ['#ff8a4a', '#6fe0ee'], cold: '#66f0ff' },
  sayo: { p: { hyaw: 24, cyaw: 12, hrol: -9, hpit: 5, lean: 6, lx: 23, ly: -3, lz: 12, le: 20, rx: -22, ry: -34 }, H: [4, 2], F: 'smirk', zoom: 3.1, at: [0.46, 0.51], key: [0.58, 0.5, 0.64], side: -1, hue: ['#ff5a4a', '#ff9ac0'], cold: '#8fb8ff' },
};
const layer = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; };
// a soft copy without ctx.filter (not every phone has it): halve and halve again, then stretch
function soft(src, times) { let c = src; for (let i = 0; i < times; i++) { const n = layer(c.width / 2, c.height / 2), g = n.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(c, 0, 0, n.width, n.height); c = n; } for (let i = 0; i < times - 1; i++) { const n = layer(c.width * 2, c.height * 2), g = n.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(c, 0, 0, n.width, n.height); c = n; } return c; }
const glow = (g, x, y, r, col, a) => { const q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, col); q.addColorStop(0.35, col + '66'); q.addColorStop(1, col + '00'); g.globalAlpha = a; g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r * 2); g.globalAlpha = 1; };

function street(g, W, h, S, seed) { // the arcade behind, far out of focus
  const q = g.createLinearGradient(0, 0, W, h); q.addColorStop(0, '#0b2430'); q.addColorStop(0.5, '#1a1626'); q.addColorStop(1, '#3a1a1c'); g.fillStyle = q; g.fillRect(0, 0, W, h);
  const far = layer(W / 2, h / 2), f = far.getContext('2d'); f.scale(0.5, 0.5);
  f.strokeStyle = '#4a2420'; f.lineWidth = h * 0.16; f.beginPath(); f.arc(W * 0.8, h * 0.72, h * 0.62, Math.PI, 0); f.stroke(); f.fillStyle = '#d9853c'; f.globalAlpha = 0.55; f.beginPath(); f.arc(W * 0.8, h * 0.72, h * 0.5, Math.PI, 0); f.fill(); f.globalAlpha = 1;
  f.fillStyle = '#1b1220'; f.fillRect(W * 0.4, h * 0.5, W * 0.62, h * 0.12); for (let i = 0; i < 6; i++) f.fillRect(W * (0.52 + i * 0.1), h * 0.2, W * 0.012, h * 0.5);
  f.fillStyle = '#0c1a26'; f.fillRect(0, 0, W * 0.3, h); f.fillStyle = S.cold; f.globalAlpha = 0.8; f.fillRect(W * 0.05, h * 0.1, W * 0.2, h * 0.035); f.globalAlpha = 0.4; f.fillRect(W * 0.12, h * 0.3, W * 0.14, h * 0.025); f.globalAlpha = 1;
  g.drawImage(soft(far, 4), 0, 0, W, h); glow(g, W * 0.12, h * 0.12, h * 0.6, S.cold, 0.3); glow(g, W * 0.95, h * 0.3, h * 0.95, S.hue[0], 0.55);
  const lamps = layer(W / 2, h / 2), m = lamps.getContext('2d'); m.scale(0.5, 0.5); for (let i = 0; i < 13; i++) { const x = W * H(seed + i * 3), y = h * (0.03 + 0.55 * H(seed + i * 5)), r = h * (0.02 + 0.045 * H(seed + i * 7)), c = x < W * 0.35 ? S.cold : S.hue[i % 2]; m.globalAlpha = 0.2 + 0.4 * H(seed + i); m.fillStyle = mixc(c, '#ffffff', 0.15); m.beginPath(); m.arc(x, y, r, 0, 7); m.fill(); }
  g.globalCompositeOperation = 'screen'; g.globalAlpha = 0.8; g.drawImage(soft(lamps, 2), 0, 0, W, h); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
}

// fills the canvas: W x h points, already sized
export function filmStill(c, id) {
  const S = SHOTS[id], W = c.width, h = c.height, g = c.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); const base = stillPose(id, 'portrait'); const p = Float64Array.from(base.p); for (const k in S.p) p[CI[k]] = S.p[k];
  const J = solve(id, p), cloth = makeCloth(id); for (let i = 0; i < 90; i++) stepCloth(cloth, J, 0, 0, 1, 1, -0.22 + 0.06 * Math.sin(i * 0.2));
  const s = Math.min(h / (S.zoom * J.B.head), W / (2.9 * J.B.head)), ox = W * S.at[0] - J.H[0] * s, oy = h * S.at[1] + J.H[1] * s; street(g, W, h, S, id.length * 13 + id.charCodeAt(0));
  const L = layer(W, h), q = L.getContext('2d'); q.setTransform(s, 0, 0, -s, ox, oy);
  drawFigure(q, J, { hands: S.H, face: FACES[S.F], cloth: clothLocal(cloth, 0, 0, 1, 1), rim: S.cold, rimK: 1, rimDir: [S.side * 0.88, 0.48], key: S.key, lit: [1.2, 1.1, 1.03], amb: [0.7, 0.76, 1.06], bounce: [1, 0.45, 0.2, 0.3], tone: 0.12, px: s, lw: 1 });
  q.setTransform(1, 0, 0, 1, 0, 0); q.globalCompositeOperation = 'source-atop'; // the light falls off across the figure
  const w1 = q.createLinearGradient(W, h * 0.2, W * 0.2, h * 0.8); w1.addColorStop(0, 'rgba(255,150,70,0.16)'); w1.addColorStop(0.5, 'rgba(255,150,70,0.05)'); w1.addColorStop(1, 'rgba(20,40,110,0.16)'); q.fillStyle = w1; q.fillRect(0, 0, W, h);
  const w2 = q.createLinearGradient(0, h * 0.62, 0, h); w2.addColorStop(0, 'rgba(14,10,28,0)'); w2.addColorStop(1, 'rgba(14,10,28,0.62)'); q.fillStyle = w2; q.fillRect(0, 0, W, h);
  g.globalAlpha = 0.5; g.globalCompositeOperation = 'screen'; g.drawImage(soft(L, 4), 0, 0, W, h); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; g.drawImage(L, 0, 0); // a halo of its own light, then the figure
  g.globalCompositeOperation = 'screen'; g.globalAlpha = 0.2; g.drawImage(soft(c, 4), 0, 0, W, h); g.globalAlpha = 1; glow(g, W * 1.02, h * 0.18, h * 0.7, S.hue[0], 0.24); g.globalCompositeOperation = 'source-over'; // bloom, and the lantern just out of the picture
  const v = g.createRadialGradient(W * 0.5, h * 0.45, h * 0.35, W * 0.5, h * 0.5, Math.hypot(W, h) * 0.62); v.addColorStop(0, 'rgba(6,4,14,0)'); v.addColorStop(1, 'rgba(6,4,14,0.62)'); g.fillStyle = v; g.fillRect(0, 0, W, h);
}
