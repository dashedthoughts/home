// The painted parts of the city: wall modules, shop fronts, leaves and the grain that weathers everything. All of it is drawn here, on
// a canvas, while the game opens. Nothing is downloaded.
import * as THREE from 'three';
import { SHOPS } from './fonts.js';

const JP = '"Noto Sans JP", "Hiragino Sans", "Yu Gothic", sans-serif';
const seedOf = (s) => () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
const gone = (t) => { t.image.data = null; }; // once the card has it, the page need not keep a second copy (a lost card means a reload here)
const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };

// four kinds of soft noise in one small tile: r broad stains, g cloud, b fine grain, a long streaks that run down
export function noiseTexture(S = 256) {
  const d = new Uint8Array(S * S * 4), rnd = seedOf(977);
  // each layer adds itself to a plane, a row at a time
  const plane = (L) => {
    const o = new Float32Array(S * S); let t = 0;
    for (const [nx, ny, w] of L) {
      const g = new Float32Array(nx * ny), H = new Float64Array(ny * S), sm = (a) => a * a * (3 - 2 * a); for (let k = 0; k < g.length; k++) g[k] = rnd(); t += w;
      // the few rows of the lattice are drawn out to full width once, then blended down the tile
      for (let x = 0; x < S; x++) { const u = (x / S) * nx, i = Math.floor(u), k = (i + 1) % nx, a = Math.fround(sm(u - i)); for (let j = 0; j < ny; j++) { const p = g[j * nx + i]; H[j * S + x] = p + (g[j * nx + k] - p) * a; } }
      for (let y = 0, q = 0; y < S; y++) { const u = (y / S) * ny, j = Math.floor(u), b = sm(u - j); for (let x = 0, r0 = j * S, r1 = ((j + 1) % ny) * S; x < S; x++, q++) { const m = H[r0 + x]; o[q] += (m + (H[r1 + x] - m) * b) * w; } }
    }
    for (let q = 0; q < o.length; q++) o[q] /= t; return o;
  };
  const R = plane([[4, 4, 1], [9, 9, 0.6], [23, 23, 0.35]]), G = plane([[5, 5, 1], [11, 11, 0.55], [26, 26, 0.3], [64, 64, 0.16]]), B = plane([[64, 64, 1], [128, 128, 1]]), A = plane([[40, 3, 1], [96, 5, 0.8], [12, 2, 0.8]]);
  const put = (P, k, at) => { for (let q = 0, i = at; q < P.length; q++, i += 4) { const v = ((P[q] - 0.5) * k + 0.5) * 255; d[i] = v <= 0 ? 0 : v >= 255 ? 255 : v + 0.5; } };
  put(R, 2, 0); put(G, 2, 1); put(B, 1.6, 2); put(A, 2, 3);
  const t = new THREE.DataTexture(d, S, S); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.onUpdate = gone; t.needsUpdate = true; return t;
}

// ---------- wall modules: one bay wide, one floor high ----------
// red: how light the wall is (160 = as painted). green: glass (255), or a drawn curtain (about 120). blue: 30 dark metal, 128 wall, 230 pale trim.
export const STYLES = 9, VARIANTS = 4; // the last variant of each style is a service bay: pipes, vents, a ladder. Whole columns use it.
export const MODULE = [[3.0, 3.8], [2.6, 4.0], [1.9, 4.2], [5.2, 4.5], [3.4, 4.4], [4.4, 3.6], [3.6, 4.1], [4.0, 4.0], [3.0, 9.0]];
export function moduleTexture(S = 256) {
  const c = canvas(S, S), g = c.getContext('2d', { willReadFrequently: true }), out = new Uint8Array(S * S * 4 * STYLES * VARIANTS);
  g.scale(S / 256, S / 256);
  const f = (r, gg, b) => { g.fillStyle = `rgb(${r},${gg},${b})`; }, box = (x, y, w, h, r, gg = 0, b = 128) => { f(r, gg, b); g.fillRect(x, y, w, h); };
  const wall = (r = 160) => box(0, 0, 256, 256, r);
  const soft = (x, y, w, h, r, a) => { g.fillStyle = `rgba(${r},0,128,${a})`; g.fillRect(x, y, w, h); };
  const under = (x, y, w, h = 14) => { const q = g.createLinearGradient(0, y, 0, y + h); q.addColorStop(0, 'rgba(60,0,110,.95)'); q.addColorStop(1, 'rgba(60,0,110,0)'); g.fillStyle = q; g.fillRect(x, y, w, h); };
  // a window set back in the wall: the reveal is dark above and lit on the sill
  const win = (x, y, w, h, o = {}) => {
    const e = o.e ?? 7; box(x - e, y - e, w + 2 * e, h + 2 * e, o.trim ?? 190, 0, o.tb ?? 175); box(x - 2, y - 2, w + 4, h + 4, 70, 0, 60); box(x, y, w, h, 160, 255, 128);
    if (o.cur) { const q = o.cur === 2 ? w : w * 0.42; for (const side of o.cur === 2 ? [0] : [0, 1]) { const x0 = side ? x + w - q : x; box(x0, y, q, h, 170, 122, 128); for (let k = 0; k < q; k += 9) box(x0 + k, y, 3, h, 100, 118, 128); } }
    if (o.blind) for (let k = 0; k < h * o.blind; k += 6) box(x, y + k, w, 3.6, 185, 120, 160);
    const m = o.mull ?? 1, bar = o.bar ?? 4; for (let k = 1; k <= m; k++) box(x + (w * k) / (m + 1) - bar / 2, y, bar, h, 90, 0, 45); if (o.tran) box(x, y + h * o.tran, w, bar, 90, 0, 45);
    box(x, y, w, 7, 50, 90, 60); box(x, y, 4, h, 60, 60, 60); // the lintel's own shadow
    if (o.sill !== 0) { box(x - e - 4, y + h + e - 2, w + 2 * e + 8, 6, 215, 0, 200); under(x - e - 4, y + h + e + 4, w + 2 * e + 8, 12); }
  };
  const ac = (x, y, w = 54, h = 36) => { under(x - 2, y + h, w + 6, 16); box(x, y, w, h, 200, 0, 215); box(x, y, w, 3, 235, 0, 235); f(120, 0, 90); g.beginPath(); g.arc(x + w * 0.36, y + h / 2, h * 0.38, 0, 7); g.fill(); f(70, 0, 60); for (let k = 0; k < 5; k++) g.fillRect(x + w * 0.36 - h * 0.36, y + h * 0.22 + k * h * 0.14, h * 0.72, 1.6); box(x + w * 0.74, y + 6, w * 0.18, h - 12, 165, 0, 200); box(x + 4, y + h, 5, 5, 70, 0, 40); box(x + w - 9, y + h, 5, 5, 70, 0, 40); };
  const pipe = (x, w = 9, r = 175, b = 185) => { soft(x + w, 0, 9, 256, 70, 0.55); box(x, 0, w, 256, r, 0, b); box(x + w * 0.2, 0, w * 0.22, 256, 230, 0, b + 20); box(x + w * 0.75, 0, w * 0.25, 256, 95, 0, b - 30); for (const y of [40, 168]) box(x - 3, y, w + 6, 6, 110, 0, 90); };
  const ladder = (x, w = 34) => { box(x, 0, 4, 256, 80, 0, 40); box(x + w, 0, 4, 256, 80, 0, 40); for (let y = 4; y < 256; y += 16) { box(x, y, w + 4, 3, 105, 0, 45); soft(x + 3, y + 4, w, 3, 70, 0.5); } };
  const louver = (x, y, w, h) => { box(x - 4, y - 4, w + 8, h + 8, 185, 0, 185); for (let k = 0; k < h; k += 8) { box(x, y + k, w, 5, 70, 0, 80); box(x, y + k + 5, w, 3, 185, 0, 150); } };
  const grain = (seed) => { const r = seedOf(seed); for (let k = 0; k < 60; k++) soft(r() * 256, r() * 256, 6 + r() * 40, 2 + r() * 5, r() < 0.5 ? 120 : 200, 0.1); };
  const slab = (h = 14, r = 205, b = 170) => { box(0, 0, 256, h, r, 0, b); box(0, 0, 256, 3, 240, 0, b + 20); under(0, h, 256, 18); };
  const joint = (y) => { soft(0, y, 256, 2, 70, 0.7); soft(0, y + 2, 256, 1.5, 230, 0.5); }, vjoint = (x) => { soft(x, 0, 2, 256, 70, 0.7); soft(x + 2, 0, 1.5, 256, 230, 0.4); };
  const V = [
    // 0 punched windows, tiled
    [() => { wall(); grain(3); slab(); vjoint(0); joint(196); win(52, 62, 152, 112, { mull: 1, cur: 1 }); }, () => { wall(); grain(5); slab(); vjoint(0); joint(196); win(52, 62, 152, 112, { mull: 1, blind: 0.45 }); ac(170, 204, 56, 36); }, () => { wall(); grain(7); slab(); vjoint(0); joint(196); win(52, 62, 152, 112, { mull: 2, tran: 0.3 }); }, () => { wall(150); grain(9); slab(); pipe(40); pipe(58, 6); louver(104, 70, 92, 96); pipe(222, 12, 150, 100); }],
    // 1 ribbon glazing between long bands
    [() => { wall(); grain(11); slab(10); joint(120); win(0, 54, 256, 122, { e: 0, mull: 1, sill: 0 }); box(0, 176, 256, 8, 225, 0, 205); under(0, 184, 256, 16); }, () => { wall(); grain(12); slab(10); win(0, 54, 256, 122, { e: 0, mull: 1, blind: 0.6, sill: 0 }); box(0, 176, 256, 8, 225, 0, 205); under(0, 184, 256, 16); }, () => { wall(); grain(13); slab(10); win(0, 54, 256, 122, { e: 0, mull: 2, tran: 0.26, sill: 0 }); box(0, 176, 256, 8, 225, 0, 205); under(0, 184, 256, 16); }, () => { wall(140); slab(10); louver(18, 56, 220, 116); box(0, 176, 256, 8, 225, 0, 205); under(0, 184, 256, 16); pipe(8, 7); }],
    // 2 deep fins, tall glass
    [0, 1, 2, 3].map((k) => () => { wall(150); slab(12, 190); win(70, 22, 116, 216, { e: 0, mull: 0, tran: [0.74, 0.5, 0.74, 0.5][k], sill: 0, blind: k === 1 ? 0.35 : 0, cur: k === 2 ? 1 : 0 }); if (k === 3) { box(70, 22, 116, 216, 120, 0, 100); louver(78, 40, 100, 180); } soft(70, 0, 26, 256, 60, 0.75); box(30, 0, 40, 256, 200, 0, 190); box(30, 0, 7, 256, 235, 0, 215); box(62, 0, 8, 256, 110, 0, 120); box(186, 0, 12, 256, 215, 0, 190); soft(198, 0, 14, 256, 70, 0.5); }),
    // 3 pods with a round window
    [0, 1, 2, 3].map((k) => () => { wall(70); f(172, 0, 170); g.beginPath(); g.roundRect(8, 8, 240, 240, 26); g.fill(); f(210, 0, 200); g.beginPath(); g.roundRect(8, 8, 240, 12, 10); g.fill(); soft(8, 220, 240, 26, 100, 0.45); joint(210); if (k === 3) { louver(74, 66, 108, 100); pipe(24, 8); } else { f(110, 0, 80); g.beginPath(); g.arc(128, 122, 74, 0, 7); g.fill(); f(215, 0, 215); g.beginPath(); g.arc(128, 122, 69, 0, 7); g.fill(); f(60, 0, 60); g.beginPath(); g.arc(128, 122, 59, 0, 7); g.fill(); g.save(); g.beginPath(); g.arc(128, 122, 56, 0, 7); g.clip(); box(60, 60, 140, 130, 160, 255); if (k === 1) for (let q = 0; q < 60; q += 7) box(60, 62 + q, 140, 4, 185, 120, 160); if (k === 2) { box(60, 60, 44, 130, 170, 122); for (let q = 0; q < 44; q += 9) box(60 + q, 60, 3, 130, 100, 118); } box(60, 60, 140, 12, 50, 90, 60); g.restore(); } if (k === 1) ac(180, 208, 46, 30); }),
    // 4 curtain glass, thin mullions, spandrels
    [0, 1, 2, 3].map((k) => () => { box(0, 0, 256, 256, 160, 255); box(0, 196, 256, 60, 120, 110, 100); if (k === 1) for (let q = 0; q < 80; q += 6) box(0, 8 + q, 256, 3.4, 185, 120, 160); if (k === 2) { box(0, 0, 90, 196, 170, 122); for (let q = 0; q < 90; q += 9) box(q, 0, 3, 196, 100, 118); } if (k === 3) { box(0, 0, 256, 196, 115, 0, 90); louver(14, 20, 228, 160); } box(0, 194, 256, 5, 190, 0, 190); box(0, 0, 256, 6, 200, 0, 190); under(0, 6, 256, 10); box(0, 0, 6, 256, 205, 0, 200); box(6, 0, 5, 256, 60, 0, 60); box(126, 0, 4, 256, 150, 0, 150); }),
    // 5 flats behind their balconies: sliding doors, curtains, a fan unit, somebody's things
    [() => { wall(150); grain(21); slab(10); win(34, 34, 188, 196, { e: 5, mull: 1, cur: 1, sill: 0 }); }, () => { wall(150); grain(22); slab(10); win(34, 34, 120, 196, { e: 5, mull: 1, cur: 2, sill: 0 }); ac(176, 186, 60, 44); pipe(168, 5); }, () => { wall(150); grain(23); slab(10); win(20, 34, 150, 196, { e: 5, mull: 1, sill: 0 }); win(196, 70, 36, 60, { e: 5, mull: 0, cur: 2 }); }, () => { wall(140); slab(10); box(60, 34, 84, 206, 110, 0, 60); box(66, 40, 72, 200, 130, 0, 80); box(126, 140, 6, 10, 220, 0, 220); louver(170, 60, 50, 60); pipe(24, 9); pipe(232, 7); }],
    // 6 brick, tall old windows
    [0, 1, 2, 3].map((k) => () => { const r = seedOf(41 + k); wall(110); for (let y = 0; y < 32; y++) for (let x = -1; x < 9; x++) box(x * 32 + (y % 2) * 16 + 1.2, y * 8 + 1.2, 29.6, 5.8, 138 + r() * 52, 0, 118 + r() * 18); if (k === 3) { ladder(100, 44); pipe(28, 10, 110, 60); box(0, 244, 256, 12, 90, 0, 40); soft(0, 226, 256, 18, 60, 0.45); } else { win(84, 58, 88, 134, { e: 9, trim: 205, tb: 205, mull: 1, tran: 0.45, cur: k === 0 ? 1 : k === 1 ? 2 : 0 }); box(70, 34, 116, 16, 210, 0, 205); under(70, 50, 116, 8); if (k === 2) ac(178, 196, 58, 38); } box(0, 0, 256, 8, 200, 0, 190); under(0, 8, 256, 12); }),
    // 7 bare concrete: joints, tie holes, the odd vent
    [0, 1, 2, 3].map((k) => () => { wall(158); grain(51 + k); joint(0); joint(128); vjoint(0); vjoint(128); f(90, 0, 110); for (const x of [32, 96, 160, 224]) for (const y of [32, 96, 160, 224]) { g.beginPath(); g.arc(x, y, 3, 0, 7); g.fill(); } if (k === 1) louver(146, 40, 80, 56); if (k === 2) pipe(60, 10, 170, 150); if (k === 3) { ladder(40, 36); pipe(200, 14, 160, 110); } }),
    // 8 corrugated sheds, a high strip of glass
    [0, 1, 2, 3].map((k) => () => { for (let x = 0; x < 256; x += 16) { box(x, 0, 6, 256, 185); box(x + 6, 0, 4, 256, 140); box(x + 10, 0, 6, 256, 100); } box(0, 0, 256, 6, 205, 0, 190); under(0, 6, 256, 10); if (k !== 3) { win(12, 36, 232, 52, { e: 4, mull: 3, tran: 0.5, bar: 3 }); } else { louver(40, 40, 170, 50); pipe(222, 12, 140, 70); } const r = seedOf(81 + k); for (let q = 0; q < 9; q++) { const y = 100 + r() * 120; soft(r() * 256, y, 6 + r() * 14, 256 - y, 70, 0.22); } }),
  ];
  V.flat().forEach((fn, k) => { g.globalAlpha = 1; fn(); const d = g.getImageData(0, 0, S, S).data; for (let y = 0; y < S; y++) out.set(d.subarray((S - 1 - y) * S * 4, (S - y) * S * 4), (k * S + y) * S * 4); });
  const t = new THREE.DataArrayTexture(out, S, S, STYLES * VARIANTS); t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.onUpdate = gone; t.needsUpdate = true; return t;
}

// ---------- shop fronts: 5.4 m wide, 4.7 m high. Colour as painted, alpha = how much of it is a light ----------
export const FRONTS = 12;
export function shopTexture(S = 512) {
  const W = 512, c = canvas(S, S), e = canvas(S, S), g = c.getContext('2d', { willReadFrequently: true }), h = e.getContext('2d', { willReadFrequently: true }), out = new Uint8Array(S * S * 4 * FRONTS);
  g.scale(S / W, S / W); h.scale(S / W, S / W);
  const box = (x, y, w, hh, col, em = 0) => { g.fillStyle = col; g.fillRect(x, y, w, hh); h.fillStyle = `rgb(${em},${em},${em})`; h.fillRect(x, y, w, hh); };
  const grad = (x, y, w, hh, a, b, em) => { const q = g.createLinearGradient(0, y, 0, y + hh); q.addColorStop(0, a); q.addColorStop(1, b); g.fillStyle = q; g.fillRect(x, y, w, hh); h.fillStyle = `rgb(${em},${em},${em})`; h.fillRect(x, y, w, hh); };
  const shade = (x, y, w, hh, a = 0.6) => { const q = g.createLinearGradient(0, y, 0, y + hh); q.addColorStop(0, `rgba(14,8,26,${a})`); q.addColorStop(1, 'rgba(14,8,26,0)'); g.fillStyle = q; g.fillRect(x, y, w, hh); };
  const word = (s, x, y, size, col, em = 0, vert = false) => { g.fillStyle = col; h.fillStyle = `rgb(${em},${em},${em})`; for (const q of [g, h]) { q.font = `900 ${size}px ${JP}`; q.textAlign = 'center'; q.textBaseline = 'middle'; if (vert) [...s].forEach((ch, i) => { q.save(); q.translate(x, y + i * size * 1.08); if (ch === 'ー') q.rotate(Math.PI / 2); q.fillText(ch, 0, 0); q.restore(); }); else q.fillText(s, x, y); } };
  const COL = [['#7a2433', '#f0e2c4'], ['#e8dcc0', '#3a2430'], ['#1f3a4a', '#f2d79a'], ['#3b2a22', '#e9c88a'], ['#284a3c', '#efe3c4'], ['#d9a441', '#2c1a22'], ['#2a2740', '#e8e2f0'], ['#8a4a2a', '#f4e6c8']];
  // the title looks over the roofs: the shops are painted one at a time while it stands there, a plain warm light until then
  for (let i = 0; i < out.length; i += 4) { out[i] = 190; out[i + 1] = 122; out[i + 2] = 72; out[i + 3] = 150; }
  const one = (k) => {
    const r = seedOf(300 + k * 17), [kind, name] = SHOPS[(k * 5 + 2) % 16], [bg, fg] = COL[k % COL.length], shut = k % 6 === 5;
    box(0, 0, W, W, '#6d655f'); for (let y = 0; y < W; y += 22) box(0, y, W, 2, '#57504e'); // tiled piers
    // the fascia
    box(0, 34, W, 92, bg, shut ? 0 : 60); box(0, 34, W, 5, '#cfc6b8'); shade(0, 126, W, 34, 0.85);
    word(name, 210, 82, 60, fg, shut ? 20 : 235); word(kind, 420, 84, kind.length > 3 ? 26 : 34, fg, shut ? 10 : 190); for (const x of [60, 256, 452]) { box(x - 3, 18, 6, 18, '#2a2430'); box(x - 12, 14, 24, 7, '#e9dcc0', shut ? 0 : 255); }
    const y0 = 132, y1 = W;
    if (shut) { box(28, y0, W - 56, y1 - y0, '#7f7c84'); for (let y = y0; y < y1; y += 13) { box(28, y, W - 56, 4, '#5d5a66'); box(28, y + 4, W - 56, 2, '#a39faa'); } shade(28, y0, W - 56, 60); box(200, 300, 74, 96, '#d8cfbd'); for (let q = 0; q < 7; q++) box(208, 312 + q * 11, 30 + r() * 28, 4, '#6b5f68'); continue_(k); return; }
    // inside: back wall, shelves of goods, a counter, hanging lamps; people as dark shapes
    grad(28, y0, W - 56, y1 - y0, '#ffe2a8', '#b5713c', 225);
    const wallC = ['#e9b368', '#f3cf92', '#e6d8b8', '#d98f54'][k % 4]; grad(40, y0 + 14, W - 80, 210, wallC, '#a4603a', 215);
    if (k % 3 !== 2) for (let sh = 0; sh < 4; sh++) { const y = y0 + 58 + sh * 52; box(44, y, W - 88, 5, '#5a3226', 60); let x = 48; while (x < W - 60) { const w = 6 + r() * 16, hh = 16 + r() * 26; box(x, y - hh, w, hh, ['#8a3a30', '#d9b25a', '#3f5a66', '#efe0be', '#5d7a4a', '#a8603a', '#2f2a3a'][Math.floor(r() * 7)], 90 + r() * 60); x += w + 1 + r() * 5; } }
    else { box(44, 330, W - 88, 14, '#7a4428', 100); box(44, 344, W - 88, 90, '#4a2a26', 60); for (let q = 0; q < 5; q++) { const x = 80 + q * 80; box(x - 16, 384, 32, 8, '#8a3a30', 60); box(x - 2, 392, 4, 60, '#2a1c26', 20); } }
    for (let q = 0; q < 3; q++) { const x = 110 + q * 140 + r() * 20; box(x - 1, y0, 2, 44, '#2a1c26', 20); g.fillStyle = '#fff3cf'; g.beginPath(); g.ellipse(x, y0 + 54, 20, 13, 0, 0, 7); g.fill(); h.fillStyle = '#fff'; h.beginPath(); h.ellipse(x, y0 + 54, 20, 13, 0, 0, 7); h.fill(); }
    for (let q = 0; q < 1 + (k % 3); q++) { const x = 90 + r() * 200, y = 300 + r() * 20; for (const [ctx, col] of [[g, '#38202c'], [h, 'rgb(40,40,40)']]) { ctx.fillStyle = col; ctx.beginPath(); ctx.arc(x, y - 34, 16, 0, 7); ctx.fill(); ctx.beginPath(); ctx.roundRect(x - 27, y - 16, 54, 150, 20); ctx.fill(); } }
    // the frame: a low wall, mullions, a sliding door
    box(28, 440, 300, 72, ['#4a3028', '#5b5560', '#2e3a40'][k % 3]); for (let x = 28; x < 328; x += 25) box(x, 442, 2, 70, '#2a1c26'); box(28, 434, 300, 8, '#cdb48a', 40);
    for (const x of [20, 124, 226, 326, 412, 488]) { box(x, y0, 9, y1 - y0, '#3a2a30'); box(x, y0, 2, y1 - y0, '#8a7468'); } box(28, y0 + 74, W - 56, 6, '#3a2a30');
    if (k % 2 === 0) { const nc = ['#28324f', '#7a2433', '#e8dcc0', '#2c4a40'][(k / 2) % 4]; for (let q = 0; q < 4; q++) { const x = 334 + q * 38; box(x, y0 + 6, 36, 84, nc, 70); box(x + 30, y0 + 6, 6, 84, 'rgba(0,0,0,.25)', 40); } word(kind.slice(0, 4), 410, y0 + 48, kind.length > 2 ? 34 : 48, nc === '#e8dcc0' ? '#3a2430' : '#f0e2c4', 90); }
    // what stands outside: papers on the glass, a menu board, crates and a plant
    for (let q = 0; q < 3; q++) { const x = 40 + r() * 230, y = 250 + r() * 90; box(x, y, 26 + r() * 18, 34 + r() * 16, ['#f0e2c4', '#d9b25a', '#c9d6d0'][q], 60); box(x + 5, y + 8, 14, 3, '#5a3a40', 30); box(x + 5, y + 15, 18, 2, '#5a3a40', 30); }
    if (k % 3 === 0) { box(248, 396, 60, 104, '#2a2026'); box(254, 402, 48, 88, '#23382f'); for (let q = 0; q < 6; q++) box(260, 412 + q * 12, 20 + r() * 18, 3, '#d8d2bf'); } else if (k % 3 === 1) { for (let q = 0; q < 3; q++) { box(40 + q * 52, 462, 48, 50, '#a8763f'); box(40 + q * 52, 472, 48, 4, '#6d4426'); box(40 + q * 52, 488, 48, 4, '#6d4426'); for (let z = 0; z < 5; z++) { g.fillStyle = ['#c9803a', '#8a3a30', '#7a9a4a'][q]; g.beginPath(); g.arc(48 + q * 52 + z * 8, 460, 6, 0, 7); g.fill(); } } } else { box(290, 470, 34, 42, '#8a4a34'); g.fillStyle = '#2f4a38'; for (let z = 0; z < 16; z++) { g.beginPath(); g.ellipse(307 + (r() - 0.5) * 54, 440 + (r() - 0.5) * 56, 13, 6, r() * 3, 0, 7); g.fill(); } }
    shade(28, y0, W - 56, 26, 0.55); continue_(k);
  };
  function continue_(k) { // into the array, bottom row first
    const a = g.getImageData(0, 0, S, S).data, b = h.getImageData(0, 0, S, S).data;
    for (let y = 0; y < S; y++) { const i = (S - 1 - y) * S * 4, o = (k * S + y) * S * 4; out.set(a.subarray(i, i + S * 4), o); for (let x = 0; x < S * 4; x += 4) out[o + x + 3] = b[i + x]; }
  }
  const t = new THREE.DataArrayTexture(out, S, S, FRONTS); t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true;
  const last = () => { t.onUpdate = gone; t.needsUpdate = true; };
  let k = 0, timer = setTimeout(function next() { one(k++); if (k < FRONTS) timer = setTimeout(next, 24); else last(); }, 120);
  t.finish = () => { if (k >= FRONTS) return; clearTimeout(timer); while (k < FRONTS) one(k++); last(); }; // someone is off down the street already
  t.addEventListener('dispose', () => clearTimeout(timer)); return t;
}

// a spray of leaves, 2 x 2: red = light, alpha = cut out
export function leafTexture() {
  const S = 512, c = canvas(S, S), g = c.getContext('2d'); g.clearRect(0, 0, S, S);
  for (let q = 0; q < 4; q++) {
    const r = seedOf(700 + q * 31), ox = (q % 2) * 256 + 128, oy = Math.floor(q / 2) * 256 + 128; g.save(); g.beginPath(); g.rect(ox - 128, oy - 128, 256, 256); g.clip();
    for (let k = 0; k < 150; k++) { const a = r() * 6.283, d = Math.pow(r(), 0.6) * 100, x = ox + Math.cos(a) * d, y = oy + Math.sin(a) * d * 0.86, v = Math.round(90 + (1 - (y - oy + 90) / 180) * 90 + r() * 60); g.save(); g.translate(x, y); g.rotate(a + (r() - 0.5) * 1.8); g.fillStyle = `rgb(${v},${v},${v})`; g.beginPath(); g.moveTo(-15, 0); g.quadraticCurveTo(0, -9, 17, 0); g.quadraticCurveTo(0, 9, -15, 0); g.fill(); g.restore(); }
    g.restore();
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.NoColorSpace; t.premultiplyAlpha = false; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; return t;
}
