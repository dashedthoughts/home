// The one canvas every instrument in a cabin is drawn on (1024 x 256, never more), and the pens to draw with. A cabin's face(ui, d) paints it
// about thirty times a second. d = { rpm 0..1, gear, speed, unit, nos, nosOn, tyre, load, shift 0..1, t seconds, lat, long (m/s²), brake, throttle,
// line = the car's accent, track, radio, levels }. Fonts the page has already loaded: Rajdhani 500 to 700, Chakra Petch, Share Tech Mono.
import { THREE, CW, CH, clamp } from './kit.js';

const F = 'Rajdhani, "Chakra Petch", "Arial Narrow", sans-serif';
export const SAY = { playing: 'now playing', loading: 'Loading', waiting: 'Press N to play', off: 'Music off. N to play' }; // the same words as the strip on the screen, Radio.jsx
export function createDials() {
  const c = document.createElement('canvas'); c.width = CW; c.height = CH; const g = c.getContext('2d'), tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4; tex.generateMipmaps = true; tex.minFilter = THREE.LinearMipmapLinearFilter;
  /** words: size in pixels, weight, and another family if the car has its own */
  const T = (s, x, y, size, col, a = 'center', w = 700, fam = F) => { g.font = `${w} ${size}px ${fam}`; g.textAlign = a; g.textBaseline = 'middle'; g.fillStyle = col; g.fillText(s, x, y); };
  const arc = (x, y, r, a, b, w, col) => { g.beginPath(); g.arc(x, y, r, a, b); g.lineWidth = w; g.strokeStyle = col; g.stroke(); };
  const box = (x, y, w, h, col) => { g.fillStyle = col; g.fillRect(x, y, w, h); };
  const line = (x0, y0, x1, y1, w, col, cap = 'butt') => { g.strokeStyle = col; g.lineWidth = w; g.lineCap = cap; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); g.lineCap = 'butt'; };
  function needle(x, y, r, a, col, w = 5, back = 14) { const co = Math.cos(a), si = Math.sin(a); line(x - co * back, y - si * back, x + co * r, y + si * r, w, col, 'round'); }
  function gauge(x, y, r, v, n, red, ink, lab, needleC) { // a round dial: 0..1 over 250 degrees
    const a0 = Math.PI * 0.78, sp = Math.PI * 1.44; g.fillStyle = '#060608'; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); arc(x, y, r - 3, 0, 7, 2, 'rgba(255,255,255,.18)'); if (red < 1) arc(x, y, r - 10, a0 + sp * red, a0 + sp, 6, '#ff2a30');
    for (let i = 0; i <= n * 2; i++) { const a = a0 + (sp * i) / (n * 2), big = i % 2 === 0, k = big ? 0.2 : 0.1; g.strokeStyle = i / (n * 2) >= red ? '#ff4a48' : ink; g.lineWidth = big ? 3 : 1.6; g.beginPath(); g.moveTo(x + Math.cos(a) * (r - 7), y + Math.sin(a) * (r - 7)); g.lineTo(x + Math.cos(a) * (r - 7 - r * k), y + Math.sin(a) * (r - 7 - r * k)); g.stroke(); if (big && lab) T(String(lab * (i / 2)), x + Math.cos(a) * r * 0.62, y + Math.sin(a) * r * 0.62, r * 0.17, ink, 'center', 600); }
    needle(x, y, r * 0.84, a0 + sp * clamp(v, -0.02, 1.03), needleC, r * 0.05, r * 0.16); g.fillStyle = '#18181c'; g.beginPath(); g.arc(x, y, r * 0.12, 0, 7); g.fill();
  }
  const bar = (x, y, w, h, v, col, n = 12) => { for (let i = 0; i < n; i++) { g.fillStyle = i / n < v ? col : 'rgba(255,255,255,.1)'; g.fillRect(x + (i * w) / n, y, w / n - 3, h); } };
  /** the colour of "change up now": blue in the window, red past it, nothing before */
  const hot = (d) => (d.shift > 0.01 && Math.sin(d.t * 40) > -0.2 ? '#5fd0ff' : d.rpm > 0.93 ? '#ff2a30' : null);
  /** draw a tall picture (w x h) lying on its side in the corner x, y: inside f the paper is upright. It goes with tall() in kit.js */
  const upright = (x, y, w, h, f) => { g.save(); g.translate(x + h, y); g.rotate(Math.PI / 2); g.beginPath(); g.rect(0, 0, w, h); g.clip(); f(w, h); g.restore(); };
  const ui = { g, T, F, arc, box, line, needle, gauge, bar, hot, upright, clamp };
  return { tex, draw(face, d) { face(ui, d); tex.needsUpdate = true; }, dispose() { tex.dispose(); } };
}
