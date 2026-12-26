// NEON KUMITE · three Tokyo night stages, painted in code. Every sign is an invented shop or a plain word in correct Japanese.
//   viaduct: brick arches under the Shimbashi tracks, bars inside the arches, a train going over.
//   alley:   the underpass in the rain: one great arch with a road through it, cold, one small lamp. (Its old lantern alley is the fallback drawing.)
//   roof:    a helipad above Hamamatsucho, a round water tank and the city all round.
// Depth is one rule for everything: a thing with parallax k stands on the ground at depth k. k = 1 is the fighting line, 0.65 the back wall, 1.35 the near kerb.
// Each layer is painted once into a canvas; only trains, people, steam, rain, lights and a few signs move.
import { mixc as mix } from './cards.js';
import { placeOf, paintBack, paintFloor, paintPerson, PLACES } from './place.js';
export const STAGES = {
  viaduct: { id: 'viaduct', name: 'SHIMBASHI VIADUCT', jp: '新橋 高架下', fact: '12:40 AM. The last trains go over your head.', key: [0.45, 0.89], rim: '#ffb35c', rim2: '#ffb35c', rimSide: -1, reflect: 0.2, wind: 0.02, tone: 0.2, amb: [0.74, 0.84, 1.06], lit: [0.95, 0.94, 0.96] },
  alley: { id: 'alley', name: 'THE UNDERPASS', jp: 'ガード下', fact: '1:10 AM. It rains. Nobody comes through.', key: [0.2, 0.98], rim: '#9fd8dc', rim2: '#9fd8dc', rimSide: 1, reflect: 0.3, wind: -0.03 },
  roof: { id: 'roof', name: 'HELIPAD ROOF', jp: '屋上ヘリポート', fact: '1:40 AM. Windy, and a long way down.', key: [0.55, 0.83], rim: '#8fdcff', rim2: '#8fdcff', rimSide: -1, reflect: 0.12, wind: -0.16 },
};
export const STAGE_IDS = ['viaduct', 'alley', 'roof'];
// The light of each place, as plain data for whoever draws the fighters. Directions are in screen space and point TO the light: x > 0 is screen right, y > 0 is up.
//   rim/rimDir/rimW   the edge light from the scene behind, its direction and its width (1 = as today)
//   key/keyDir/keyAmt the colour that tints the lit tones, where it comes from, how strongly (0..1)
//   shade/shadeAmt    the colour of the air in the shadow tones, how strongly
//   bounce/bounceAmt  what the wet ground throws back up under chins, arms and hems
//   haze              the colour things take as they recede; contact shadows are this, darkened
//   pulse             a light that comes and goes (a train, a beacon); createStage keeps its present strength 0..1 in st.pulse
export const LIGHT = {
  viaduct: { rim: '#ffb35c', rimDir: [-0.82, 0.57], rimW: 1.15, key: '#ffd9a0', keyDir: [-0.45, 0.89], keyAmt: 0.22, shade: '#3a2a6e', shadeAmt: 0.34, bounce: '#ff9a4a', bounceAmt: 0.16, haze: '#4a3a7a', pulse: { col: '#cfe8ff', dir: [0.2, 0.98], amt: 0.5 } },
  alley: { rim: '#9fd8dc', rimDir: [0.35, 0.94], rimW: 1.1, key: '#cfe9ea', keyDir: [0.2, 0.98], keyAmt: 0.12, shade: '#0c2230', shadeAmt: 0.5, bounce: '#5fa8b0', bounceAmt: 0.22, haze: '#1c4450', pulse: { col: '#ffb765', dir: [-0.9, 0.44], amt: 0.25 } },
  roof: { rim: '#8fdcff', rimDir: [-0.5, 0.87], rimW: 1.0, key: '#dff2ff', keyDir: [-0.55, 0.83], keyAmt: 0.14, shade: '#2a1638', shadeAmt: 0.46, bounce: '#ff8a3c', bounceAmt: 0.3, haze: '#5a2f4a', pulse: { col: '#ff2a2a', back: '#ff9a52', dir: [0.7, 0.71], amt: 0.45 } },
};
for (const id of STAGE_IDS) { // the same light, ready for the fighters' shader (pbr.js)
  const S = STAGES[id], Q = (S.light = LIGHT[id]), c = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255), air = (h, a, k) => { const v = c(h), m = Math.max(...v); return v.map((x) => 1 + ((x / m) * k - 1) * a); };
  if (!S.lit) S.lit = air(Q.key, Math.min(1, Q.keyAmt * 2.2), 0.94); if (!S.amb) S.amb = air(Q.shade, Q.shadeAmt, 0.9); if (!S.tone) S.tone = 0.18; S.bounce = [...c(Q.bounce), Q.bounceAmt]; S.flash = [...c(Q.pulse.col), Q.pulse.amt];
}
const MID = 550, CAMH = 120, WALL = 0.65, TAU = Math.PI * 2; // CAMH: eye height; the ground at depth k lies (k-1)*CAMH below the fighting line
const JP = '"Noto Sans JP", "Hiragino Sans", sans-serif';
const hexA = (hex, a) => { const n = parseInt(hex.slice(1), 16); return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`; };
const mixH = (a, b, t) => { const p = (h) => { const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }; const A = p(a), B = p(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join(''); };
function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const cv = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(2, Math.ceil(w)); c.height = Math.max(2, Math.ceil(h)); return c; };
const lin = (g, x0, y0, x1, y1, ...st) => { const q = g.createLinearGradient(x0, y0, x1, y1); st.forEach((c, i) => q.addColorStop(Array.isArray(c) ? c[0] : i / (st.length - 1), Array.isArray(c) ? c[1] : c)); return q; };
const box = (g, x, y, w, h, c) => { if (c) g.fillStyle = c; g.fillRect(x, y, w, h); };
const poly = (g, P, c) => { if (c) g.fillStyle = c; g.beginPath(); P.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); g.closePath(); g.fill(); };
function rr(g, x, y, w, h, r, c) { if (c) g.fillStyle = c; g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); g.fill(); }
const halo = (g, x, y, r, col, a = 0.5, ry = r) => { g.save(); g.translate(x, y); g.scale(1, ry / r); const q = g.createRadialGradient(0, 0, 0, 0, 0, r); q.addColorStop(0, hexA(col, a)); q.addColorStop(0.4, hexA(col, a * 0.38)); q.addColorStop(1, hexA(col, 0)); g.globalCompositeOperation = 'lighter'; g.fillStyle = q; g.beginPath(); g.arc(0, 0, r, 0, 7); g.fill(); g.restore(); };

// the place steps back behind the fighters: from the ground to the height of a head its small contrasts and its colour are taken down by about a quarter; the signs above keep theirs.
// Once for each picture, before it is first hung. air: the colour things take as they recede · a: how much · top, end: rows of the picture where it begins and where it is whole
function hush(img, air, a, top, end) {
  const w = img.width, h = img.height, C = cv(w, h), g = C.getContext('2d'), L = cv(w, h), q = L.getContext('2d'); let s = img; for (let i = 0; i < 5; i++) { const n = cv(s.width / 2, s.height / 2), m = n.getContext('2d'); m.drawImage(s, 0, 0, n.width, n.height); s = n; } // a soft copy: the lights without the clutter
  q.drawImage(s, 0, 0, w, h); q.globalAlpha = 0.45; q.fillStyle = air; q.fillRect(0, 0, w, h); q.globalAlpha = 1; const fade = (k) => { q.globalCompositeOperation = 'destination-in'; q.fillStyle = lin(q, 0, top, 0, Math.max(top + 1, end), `rgba(0,0,0,0)`, `rgba(0,0,0,${k})`); q.fillRect(0, 0, w, h); q.globalCompositeOperation = 'source-over'; };
  fade(a); g.drawImage(img, 0, 0); g.drawImage(L, 0, 0); q.globalCompositeOperation = 'copy'; q.fillStyle = '#808080'; q.fillRect(0, 0, w, h); fade(a * 0.4); g.globalCompositeOperation = 'saturation'; g.drawImage(L, 0, 0); g.globalCompositeOperation = 'destination-in'; g.drawImage(img, 0, 0); return C; // clear places stay clear
}
const AIR = { viaduct: '#47363e', alley: '#24424e', roof: '#54405e' };
function settle(A, id) { // the painted places (place.js), as soon as their pictures are here
  const F = A.P.far, W = A.P.wall, row = (img, y0, y1, y) => (img.height * (y1 - y)) / (y0 + y1); A.calm = true; const c = AIR[id] || AIR.viaduct;
  A.far = hush(A.far, c, id === 'viaduct' ? 0.3 : 0.44, row(A.far, F[2], F[3], 330), row(A.far, F[2], F[3], 200)); A.wall = hush(A.wall, c, id === 'viaduct' ? 0.36 : 0.5, row(A.wall, W[1], W[2], 196), row(A.wall, W[1], W[2], 140)); A.wet = hush(A.wet, c, 0.2, -1, 0); if (A.crowd) A.crowd = hush(A.crowd, c, 0.3, -1, 0);
}

// ---------------------------------------------------------------- signs, lanterns
function neon(g, x, y, text, col, size, o = {}) { // vertical by default
  const T = [...text], n = T.length, st = size * 1.12; g.save(); g.font = `900 ${size}px ${JP}`; const w = o.h ? g.measureText(text).width + size * 0.9 : size * 1.55, h = o.h ? size * 1.6 : n * st + size * 0.5;
  rr(g, x - w / 2 - 2, y - 2, w + 4, h + 4, 4, '#1c1226'); rr(g, x - w / 2, y, w, h, 3, o.bg || mixH('#1a1024', col, 0.18)); g.strokeStyle = col; g.lineWidth = 1.6; g.strokeRect(x - w / 2 + 3, y + 3, w - 6, h - 6);
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.shadowColor = col; g.shadowBlur = size * 1.1; const put = () => (o.h ? g.fillText(text, x, y + h / 2 + 1) : T.forEach((c, i) => { const bar = c === 'ー'; if (bar) { g.save(); g.translate(x, y + size * 0.75 + i * st); g.rotate(Math.PI / 2); g.fillText(c, 0, 0); g.restore(); } else g.fillText(c, x, y + size * 0.75 + i * st); })); g.fillStyle = col; put(); g.shadowBlur = 0; g.fillStyle = mixH(col, '#ffffff', 0.75); put(); g.restore(); return h;
}
function lantern(g, x, y, r, col, text) {
  halo(g, x, y, r * 4.2, col, 0.5); rr(g, x - r * 0.5, y - r * 1.45, r, r * 0.35, 1, '#2a1420'); rr(g, x - r * 0.5, y + r * 1.12, r, r * 0.3, 1, '#2a1420'); g.fillStyle = col; g.beginPath(); g.ellipse(x, y, r, r * 1.2, 0, 0, 7); g.fill();
  g.save(); g.clip(); g.fillStyle = 'rgba(255,240,190,0.5)'; g.beginPath(); g.ellipse(x - r * 0.1, y, r * 0.55, r * 0.9, 0, 0, 7); g.fill(); g.strokeStyle = 'rgba(80,10,20,0.35)'; g.lineWidth = 1; for (let i = -3; i <= 3; i++) { g.beginPath(); g.ellipse(x, y + i * r * 0.34, r * 1.05, r * 0.12, 0, 0, Math.PI); g.stroke(); } g.restore();
  if (text) { g.fillStyle = '#3a0a14'; g.font = `900 ${r * 0.85}px ${JP}`; g.textAlign = 'center'; g.textBaseline = 'middle'; [...text].forEach((c, i, a) => g.fillText(c, x, y + (i - (a.length - 1) / 2) * r * 0.86)); }
}
function noren(g, x, y, w, h, col, text) { const n = Math.max(2, text.length), q = w / n; box(g, x - 4, y - 3, w + 8, 3, '#4a2c22'); for (let i = 0; i < n; i++) { const sw = (i % 2 ? 1 : -1) * 1.2; poly(g, [[x + i * q + 0.8, y], [x + (i + 1) * q - 0.8, y], [x + (i + 1) * q - 0.8 + sw, y + h], [x + i * q + 0.8 + sw, y + h]], i % 2 ? col : mixH(col, '#000000', 0.12)); g.fillStyle = '#fff3dc'; g.font = `900 ${Math.min(q, h) * 0.66}px ${JP}`; g.textAlign = 'center'; g.textBaseline = 'middle'; if (text[i]) g.fillText(text[i], x + (i + 0.5) * q + sw * 0.5, y + h * 0.52); } }
function tower(g, x, base, w, h, c, R, lit, tint) { // an office block with real window rows
  box(g, x, base - h, w, h, c); box(g, x, base - h, w * 0.3, h, mixH(c, '#ffffff', 0.05)); const cw = 5 + (R() * 4 | 0), ch = 8 + (R() * 4 | 0); const st = R();
  for (let yy = base - h + 7; yy < base - 4; yy += ch) { const row = R(); for (let xx = x + 4; xx < x + w - cw; xx += cw) if ((st < 0.4 ? row : R()) < lit) { g.fillStyle = tint[(R() * tint.length) | 0]; g.globalAlpha = 0.45 + R() * 0.55; g.fillRect(xx, yy, cw - 2, ch - 4.5); } } g.globalAlpha = 1;
  if (R() < 0.5) { box(g, x + w * 0.4, base - h - 12, 2, 12, c); box(g, x + w * 0.4 - 0.5, base - h - 13, 3, 3, '#ff5a5a'); }
}

// ---------------------------------------------------------------- the crowd: small painted people, three drawings each, plus a six-drawing walk
const SK = ['#f0c3a0', '#e2ac86', '#c98d66', '#f5d0b0'];
function person(g, v, pose) { // about 160 units tall, feet at 0,0, up is negative. They stand like people waiting: weight on one leg, turned to the fight
  const O = [ // outfit: what they wear decides how they stand
    { top: '#4d5a86', leg: '#2f3354', shirt: '#eef0f6', tie: '#c8455a', hair: 0, arms: 'beer', kind: 'suit' },
    { top: '#c4586e', leg: '#4a3558', shirt: '#ffe9dc', hair: 1, arms: 'phone', kind: 'skirt' },
    { top: '#3f7f78', leg: '#343048', hair: 2, arms: 'cross', kind: 'hood' },
    { top: '#ece6e0', leg: '#3a3450', hair: 3, arms: 'hip', kind: 'cook' },
    { top: '#d08a3e', leg: '#3c3a5a', hair: 4, arms: 'phone', kind: 'tee' },
    { top: '#75559a', leg: '#2e2a48', shirt: '#f6e6f0', hair: 5, arms: 'cross', kind: 'coat' },
    { top: '#5a6478', leg: '#2b2e44', shirt: '#dfe6ee', tie: '#e0a030', hair: 6, arms: 'pocket', kind: 'suit' },
    { top: '#5f8f58', leg: '#4a3a54', hair: 7, arms: 'beer', kind: 'coat' }][v % 8];
  const skin = SK[(v * 5 + 1) % 4], hc = ['#1f1a2a', '#4a2a30', '#2a2238', '#231c2c', '#7a4a32', '#a85a3c', '#8c8494', '#2c2034'][O.hair]; const sh = (c, k = 0.32) => mixH(c, '#2a1244', k); const up = pose === 1, clap = pose === 2; g.lineCap = g.lineJoin = 'round';
  const limb = (P, wd, col) => { g.strokeStyle = col; g.lineWidth = wd; g.beginPath(); g.moveTo(...P[0]); if (P.length === 3) g.quadraticCurveTo(...P[1], ...P[2]); else g.lineTo(...P[1]); g.stroke(); }; const el = (x, y, a, b, c, r = 0) => { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, a, b, r, 0, 7); g.fill(); };
  const hx = 3, S = [2, -119], H = [5, -139]; // hips out over the straight leg, shoulders back, head turned a little
  limb([[hx + 6, -78], [15, -42], [11, -5]], 12, sh(O.leg)); limb([[hx - 5, -78], [-6, -40], [-6, -5]], 13.5, O.leg); poly(g, [[-13, 0], [-12, -6], [-4, -8], [1, -5], [2, 0]], '#1a1226'); poly(g, [[6, 0], [6, -6], [14, -8], [21, -4], [22, 0]], '#1a1226');
  if (O.kind === 'skirt') { poly(g, [[-11, -84], [16, -84], [21, -46], [-15, -46]], O.leg); poly(g, [[8, -84], [16, -84], [21, -46], [10, -46]], sh(O.leg)); }
  const farS = [S[0] + 16, S[1] + 5], nearS = [S[0] - 17, S[1] + 5]; const slv = O.kind === 'tee' || O.kind === 'cook'; const armc = slv ? skin : O.top; const hand = (P) => el(P[0], P[1], 5, 5.4, skin);
  const arm = (A, E, P, far) => { const c = far ? sh(armc) : armc; limb([A, E, P], slv ? 8 : 10, c); if (slv) limb([A, [(A[0] * 1.5 + E[0]) / 2.5, (A[1] * 1.5 + E[1]) / 2.5]], 12, far ? sh(O.top) : O.top); hand(P); };
  if (up) arm(farS, [S[0] + 30, S[1] - 12], [S[0] + 25, S[1] - 47], 1); else if (clap) arm(farS, [S[0] + 24, S[1] + 26], [S[0] + 8, S[1] + 13], 1); else if (O.arms === 'phone') arm(farS, [S[0] + 25, S[1] + 32], [S[0] + 13, S[1] + 12], 1); else if (O.arms === 'cross') arm(farS, [S[0] + 24, S[1] + 32], [S[0] - 9, S[1] + 27], 1); else if (O.arms === 'hip') arm(farS, [S[0] + 34, S[1] + 26], [hx + 14, -80], 1); else arm(farS, [S[0] + 24, S[1] + 28], [S[0] + 17, S[1] + 48], 1);
  const long = O.kind === 'coat'; const b = long ? -52 : -76; const T = [[S[0] - 19, S[1] + 6], [S[0] - 8, S[1] - 2], [S[0] + 9, S[1] - 2], [S[0] + 19, S[1] + 6], [hx + 15, -90], [hx + (long ? 18 : 14), b], [hx - (long ? 16 : 13), b], [hx - 14, -90]]; g.fillStyle = O.top; g.beginPath(); g.moveTo(...T[0]); T.slice(1).forEach((q) => g.lineTo(...q)); g.closePath(); g.fill(); poly(g, [[S[0] + 9, S[1] - 2], [S[0] + 19, S[1] + 6], [hx + 15, -90], [hx + (long ? 18 : 14), b], [hx + 4, b], [hx + 7, -92]], sh(O.top));
  if (O.shirt) poly(g, [[S[0] - 4, S[1] - 3], [S[0] + 9, S[1] - 3], [S[0] + 5, S[1] + 24]], O.shirt); if (O.tie) poly(g, [[S[0] + 1.4, S[1]], [S[0] + 5, S[1]], [S[0] + 6.6, S[1] + 20], [S[0] + 4.6, S[1] + 25], [S[0] + 2.4, S[1] + 20]], O.tie); if (O.kind === 'cook') { poly(g, [[hx - 13, -96], [hx + 13, -96], [hx + 15, -46], [hx - 15, -46]], '#3a5a9a'); box(g, hx - 13, -97, 26, 3, '#274078'); } if (O.kind === 'hood') { el(S[0] + 1, S[1] + 1, 14, 7, sh(O.top, 0.2)); limb([[S[0] - 2, S[1] + 7], [S[0] - 3, S[1] + 20]], 1.4, '#f0f4f0'); limb([[S[0] + 6, S[1] + 7], [S[0] + 7, S[1] + 19]], 1.4, '#f0f4f0'); } if (O.kind === 'tee') { box(g, S[0] - 8, S[1] + 15, 18, 3, '#fff0d0'); box(g, S[0] - 8, S[1] + 21, 12, 3, '#fff0d0'); }
  limb([[S[0] + 1, S[1] + 1], [H[0] - 1, H[1] + 10]], 9, sh(skin)); if (O.hair === 1 || O.hair === 5) { g.fillStyle = sh(hc); g.beginPath(); g.ellipse(H[0] - 8, H[1] + 5, 7.5, 19, 0.16, 0, 7); g.fill(); }
  // the head: a real jaw, an ear, a brow and a nose shadow; small, soft, never a mask
  g.fillStyle = skin; g.beginPath(); g.moveTo(H[0] - 10, H[1] - 6); g.quadraticCurveTo(H[0] - 9, H[1] + 7, H[0] + 1, H[1] + 13); g.quadraticCurveTo(H[0] + 5, H[1] + 14, H[0] + 8, H[1] + 10); g.quadraticCurveTo(H[0] + 11.5, H[1] + 3, H[0] + 10.5, H[1] - 6); g.quadraticCurveTo(H[0], H[1] - 16, H[0] - 10, H[1] - 6); g.fill(); g.fillStyle = sh(skin, 0.2); g.beginPath(); g.moveTo(H[0] - 10, H[1] - 6); g.quadraticCurveTo(H[0] - 9, H[1] + 7, H[0] + 1, H[1] + 13); g.quadraticCurveTo(H[0] - 5, H[1] + 4, H[0] - 5, H[1] - 6); g.fill(); el(H[0] - 9, H[1] + 1, 2.6, 3.6, sh(skin, 0.12));
  g.fillStyle = '#2a1830'; const op = up || clap ? 1.9 : 1.5; el(H[0] + 1.4, H[1] + 0.6, 1.3, op, '#2a1830'); el(H[0] + 7.6, H[1] + 0.6, 1.2, op, '#2a1830'); limb([[H[0] - 1.2, H[1] - 3.4], [H[0] + 3, H[1] - 4]], 1.2, hc); limb([[H[0] + 6.4, H[1] - 4], [H[0] + 9.6, H[1] - 3.2]], 1.2, hc); limb([[H[0] + 5.4, H[1] + 2], [H[0] + 6, H[1] + 4.6]], 1, sh(skin, 0.3)); if (up || clap) { g.fillStyle = '#7a2438'; g.beginPath(); g.ellipse(H[0] + 4.4, H[1] + 7.6, 3.2, 2.8, 0, 0, Math.PI); g.fill(); } else limb([[H[0] + 2.6, H[1] + 8], [H[0] + 4.6, H[1] + 8.8], [H[0] + 6.6, H[1] + 7.8]], 1.1, sh(skin, 0.55));
  g.fillStyle = hc; g.beginPath(); g.moveTo(H[0] - 11, H[1] + 3); g.quadraticCurveTo(H[0] - 15, H[1] - 13, H[0] - 1, H[1] - 16); g.quadraticCurveTo(H[0] + 13, H[1] - 16, H[0] + 11.5, H[1] - 4); if (O.hair % 3 === 0) { g.quadraticCurveTo(H[0] + 7, H[1] - 9, H[0] - 2, H[1] - 8); g.quadraticCurveTo(H[0] - 6, H[1] - 6, H[0] - 7, H[1] - 1); } else { g.quadraticCurveTo(H[0] + 9, H[1] - 5, H[0] + 4, H[1] - 6.5); g.quadraticCurveTo(H[0], H[1] - 4, H[0] - 5, H[1] - 3.4); g.lineTo(H[0] - 7, H[1] + 4); } g.closePath(); g.fill(); if (O.kind === 'cook') { poly(g, [[H[0] - 12, H[1] - 9], [H[0] + 11, H[1] - 9.5], [H[0] + 11.6, H[1] - 4.6], [H[0] - 11.6, H[1] - 4]], '#f4f0ea'); limb([[H[0] - 12, H[1] - 6], [H[0] - 18, H[1] - 2]], 3, '#f4f0ea'); } if (O.hair === 4) { g.fillStyle = '#d84a5a'; g.beginPath(); g.ellipse(H[0] - 0.5, H[1] - 8, 12, 9, 0, Math.PI, 0); g.fill(); limb([[H[0] + 4, H[1] - 7.4], [H[0] + 16, H[1] - 6]], 3, '#a83448'); }
  if (up) arm(nearS, [S[0] - 33, S[1] - 8], [S[0] - 24, S[1] - 44]); else if (clap) arm(nearS, [S[0] - 25, S[1] + 28], [S[0] + 3, S[1] + 15]); else if (O.arms === 'phone') { arm(nearS, [S[0] - 24, S[1] + 30], [S[0] - 14, S[1] + 50]); rr(g, S[0] + 8.5, S[1] - 1, 9.5, 15, 2, '#151827'); rr(g, S[0] + 10, S[1] + 0.6, 6.5, 11.6, 1, '#c4ecff'); el(S[0] + 13, S[1] + 14, 4.6, 4, skin); } else if (O.arms === 'cross') { arm(nearS, [S[0] - 25, S[1] + 34], [S[0] + 13, S[1] + 25]); } else if (O.arms === 'beer') { arm(nearS, [S[0] - 26, S[1] + 34], [S[0] - 8, S[1] + 22]); rr(g, S[0] - 13, S[1] + 8, 10, 15, 2, '#ffc246'); rr(g, S[0] - 13.6, S[1] + 5, 11.2, 5, 2, '#fffaf0'); } else if (O.arms === 'hip') arm(nearS, [S[0] - 26, S[1] + 26], [S[0] - 21, S[1] + 48]); else arm(nearS, [S[0] - 26, S[1] + 28], [hx - 13, -74]);
}
function walker(g, v, f) { // side view facing right, six drawings, with an umbrella for the alley
  const a = (f / 6) * TAU, coat = ['#5a4a7a', '#3f6e7c', '#8a5a4a', '#6a6a80'][v % 4], dk = mixH(coat, '#1c1030', 0.36), leg = '#2a2540', bob = 2.4 * Math.abs(Math.cos(a)); g.lineCap = g.lineJoin = 'round'; const L = (P, w, c) => { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); P.forEach((p, i) => (i ? g.lineTo(...p) : g.moveTo(...p))); g.stroke(); };
  const lg = (ph, c) => { const s = Math.sin(ph), cc = Math.cos(ph); const lift = Math.max(0, cc) * 9; const fx = s * 23, kx = s * 11 + 5 + Math.max(0, cc) * 7; L([[0, -76 - bob], [kx, -41 - bob], [fx, -5 - lift]], 12, c); L([[fx - 2, -3 - lift], [fx + 9, -2.5 - lift]], 6, '#17121f'); }; lg(a + Math.PI, mixH(leg, '#000000', 0.2)); const s = Math.sin(a); L([[0, -118 - bob], [s * 12 - 3, -94 - bob], [s * 20 + 3, -76 - bob]], 9, dk); rr(g, -13, -128 - bob, 27, 58, 10, coat); rr(g, -13, -128 - bob, 9, 58, 5, dk); lg(a, leg);
  g.fillStyle = SK[v % 4]; g.beginPath(); g.ellipse(3, -140 - bob, 10.5, 12.5, 0, 0, 7); g.fill(); g.fillStyle = '#231a2c'; g.beginPath(); g.ellipse(-0.5, -145 - bob, 12, 10, -0.2, 2.6, 6.5); g.quadraticCurveTo(3, -142 - bob, -3, -134 - bob); g.fill(); L([[1, -118 - bob], [10, -98 - bob], [17, -108 - bob]], 9, coat);
  const u = ['#d8486a', '#3aa6b8', '#e8b040', '#7a6ad8'][v % 4]; L([[17, -104 - bob], [13, -178 - bob]], 2, '#e8e0ea'); g.fillStyle = u; g.beginPath(); g.moveTo(-34, -160 - bob); g.quadraticCurveTo(-26, -196 - bob, 13, -198 - bob); g.quadraticCurveTo(52, -194 - bob, 58, -156 - bob); for (let i = 3; i >= 0; i--) g.quadraticCurveTo(-34 + i * 23 + 11.5, -168 - bob, -34 + i * 23, -159 - bob); g.fill(); g.fillStyle = 'rgba(20,8,40,0.28)'; g.beginPath(); g.moveTo(13, -198 - bob); g.quadraticCurveTo(52, -194 - bob, 58, -156 - bob); g.quadraticCurveTo(46, -168 - bob, 35, -159 - bob); g.fill();
}

// ---------------------------------------------------------------- building a stage
export function createStage(id, res = 1.6, o = {}) {
  const S = STAGES[id] || STAGES.viaduct, R = rng(id.length * 977 + 13), st = { ...S, L: [], t: 0, res, excite: 0, train: { x: -2200, v: 0, wait: 90 }, pulse: 0, puffs: [], people: [], walkers: [], hot: [], art: placeOf(id), reduced: !!o.reduced, crowdN: 0, spin: 0 };
  res = Math.min(2.4, Math.max(0.35, res));
  // a layer: k depth, x0..x1 in its own units (MID is its centre), h tall, foot = how far below its ground line the canvas goes
  const layer = (k, w, h, paint, q = 1, foot = 0) => { const r = Math.min(res * q, 4000 / w), c = cv(w * r, (h + foot) * r), g = c.getContext('2d'); g.scale(r, r); g.translate(w / 2 - MID, h); paint(g, MID - w / 2, MID + w / 2); const L = { c: k < 0.3 ? c : hush(c, AIR[id] || AIR.viaduct, 0.3, 0, Math.max(1, c.height - 150 * r)), k, w, h, foot }; st.L.push(L); return L; };
  const haze = (g, x0, x1, h, col, a, a2 = a) => { g.save(); g.globalCompositeOperation = 'source-atop'; g.fillStyle = lin(g, 0, -h, 0, 0, hexA(col, a), hexA(col, a2)); g.fillRect(x0, -h, x1 - x0, h + 40); g.restore(); };
  const spr = (w, h, r, paint, foot = 4) => { const c = cv(w * r, (h + foot) * r), g = c.getContext('2d'); g.scale(r, r); g.translate(w / 2, h); paint(g); return { c, w, h, foot }; };
  st.spr = spr; const WARM = ['#ffd98a', '#ffe9b8', '#ffc870', '#a8dcff'];

  if (id === 'viaduct') {
    st.sky = ['#1d1b4a', '#4d2f78', '#b04f7c', '#ff9a6e']; const PW = 190;
    layer(0.12, 960, 440, (g, a, b) => { for (let x = a; x < b; x += 34 + R() * 40) tower(g, x, 0, 40 + R() * 50, 170 + R() * 190, mixH('#3a2f68', '#5a3c78', R()), R, 0.3, WARM); haze(g, a, b, 440, '#c05a86', 0.12, 0.5); }, 0.5);
    layer(0.3, 1000, 420, (g, a, b) => { for (let x = a; x < b; x += 90 + R() * 60) tower(g, x, 0, 70 + R() * 40, 190 + R() * 130, mixH('#2c2556', '#40285a', R()), R, 0.42, WARM); neon(g, 330, -318, '酒場', '#ff5a6a', 26); neon(g, 772, -300, 'カラオケ', '#58e0ff', 20); neon(g, 560, -292, '喫茶', '#ffd24a', 20); haze(g, a, b, 420, '#8a3f7c', 0.05, 0.4); }, 0.6);
    st.trainY = 158; // the track bed, above the arches
    layer(0.6, 1120, 178, (g, a, b) => { g.strokeStyle = '#3a2a4c'; g.lineWidth = 2; for (let x = a; x < b; x += 160) { box(g, x, -230 + 60, 4, 60, '#3a2a4c'); } }, 0.6);
    layer(WALL, 1240, 190, (g, a, b) => {
      const H = 152; box(g, a, -H, b - a, H, '#a35c58'); // brick, lit from below by the bars
      for (let y = -H; y < 0; y += 7) for (let x = a - 20; x < b; x += 17) { const q = R(); if (q < 0.5) { g.fillStyle = q < 0.16 ? '#c4766a' : q < 0.34 ? '#8c4a50' : '#b46a60'; g.fillRect(x + ((y / 7) & 1) * 8.5, y + 0.8, 15.8, 5.6); } } g.fillStyle = lin(g, 0, -H, 0, 0, 'rgba(60,22,72,0.62)', 'rgba(90,30,70,0.12)'); g.fillRect(a, -H, b - a, H);
      box(g, a, -H - 9, b - a, 12, '#4d3a5e'); box(g, a, -H - 9, b - a, 3, '#8a6a90'); for (let x = a; x < b; x += 24) box(g, x, -H - 5, 3, 8, '#3a2a4c'); // parapet
      box(g, a, -H - 26, b - a, 2, '#5a4468'); box(g, a, -H - 18, b - a, 1.6, '#5a4468'); for (let x = a; x < b; x += 30) box(g, x, -H - 26, 2, 18, '#5a4468');
      const names = [['やきとり', '#b8342e'], ['おでん', '#2c5a8c'], ['立ち飲み', '#7a3a8e'], ['ラーメン', '#c04a2a'], ['ホルモン', '#8c2c4e'], ['うどん', '#2f7a5a'], ['大衆酒場', '#a8402e']];
      let n = 0; for (let x = a + 24; x < b; x += PW, n++) { const cx = x + PW / 2 - 10, r = 66, sp = -58; const arch = (e) => { g.beginPath(); g.moveTo(cx - r - e, 0); g.lineTo(cx - r - e, sp); g.arc(cx, sp, r + e, Math.PI, 0); g.lineTo(cx + r + e, 0); g.closePath(); };
        arch(9); g.fillStyle = '#6a3a4a'; g.fill(); g.strokeStyle = '#d08a78'; g.lineWidth = 1.4; for (let q = 0; q <= 16; q++) { const an = Math.PI + (q / 16) * Math.PI; g.beginPath(); g.moveTo(cx + Math.cos(an) * r, sp + Math.sin(an) * r); g.lineTo(cx + Math.cos(an) * (r + 9), sp + Math.sin(an) * (r + 9)); g.stroke(); } arch(0); g.save(); g.clip();
        g.fillStyle = lin(g, 0, -124, 0, 0, '#ffb765', '#ffd894', '#f09a58'); g.fillRect(cx - r, -130, r * 2, 130); box(g, cx - r, -96, r * 2, 5, '#b5633a'); for (let q = 0; q < 9; q++) rr(g, cx - r + 6 + q * 14.5, -112 + (q % 2), 7, 16, 2, ['#8a4a3a', '#5a7a5a', '#d8e0d0', '#a83a3a'][(q + n) % 4]); for (let q = 0; q < 8; q++) { box(g, cx - r + 8 + q * 16, -88, 9, 17, '#fff2d2'); box(g, cx - r + 11 + q * 16, -85, 3, 11, '#a8563a'); }
        box(g, cx - r, -34, r * 2, 6, '#8a4a30'); box(g, cx - r, -28, r * 2, 28, '#6a3428'); for (let q = 0; q < 7; q++) box(g, cx - r + q * 20, -28, 1.5, 28, '#4a2220'); for (let q = 0; q < 3; q++) { const px = cx - 38 + q * 38 + R() * 8, c = ['#5a3a50', '#4a4a68', '#70404a'][(q + n) % 3]; rr(g, px - 13, -58, 26, 30, 9, c); g.fillStyle = mixH(c, '#20102a', 0.4); g.beginPath(); g.arc(px, -66, 9, 0, 7); g.fill(); rr(g, px - 7, -20, 14, 4, 2, '#d8a060'); box(g, px - 1.5, -18, 3, 18, '#3a2020'); }
        halo(g, cx, -78, 80, '#fff0b0', 0.35); g.restore(); const [t, c] = names[n % 7]; noren(g, cx - 54, -102, 108, 25, c, t); lantern(g, cx - r - 1, -76, 9.5, '#ff4a3a', '酒'); lantern(g, cx + r + 1, -76, 9.5, '#ff4a3a', '肴'); halo(g, cx, -20, 110, '#ffae5a', 0.3, 50); }
      neon(g, 454, -146, '高さ制限 3.2m', '#ffe04a', 9, { h: 1, bg: '#4a3420' }); haze(g, a, b, 190, '#5a2a78', 0.22, 0.02);
    }, 1);
    st.ground = { far: '#8a6076', near: '#352a46', line: 'rgba(255,236,210,0.5)' }; st.pools = []; for (let x = MID - 620 + 24 + PW / 2 - 10; x < 1300; x += PW) st.pools.push([MID + (x - MID) , '#ffb060', 0.5]);
    st.stall = 1; st.steam = [[300, 0.72], [905, 0.72]];
  } else if (id === 'alley') {
    st.sky = ['#1a1244', '#3a1f66', '#8a2f7c', '#d8508a']; 
    layer(0.16, 960, 440, (g, a, b) => { for (let x = a; x < b; x += 40 + R() * 40) tower(g, x, 0, 50 + R() * 50, 200 + R() * 210, mixH('#33265e', '#4c2a6c', R()), R, 0.34, ['#ffd98a', '#ff9ad0', '#8fe4ff']); haze(g, a, b, 440, '#b0408c', 0.1, 0.45); }, 0.5);
    layer(0.4, 1060, 400, (g, a, b) => { let i = 0; for (let x = a; x < b; x += 104, i++) { const h = 226 + R() * 90, c = mixH('#4a3066', '#6a3a66', R()); box(g, x, -h, 100, h, c); box(g, x, -h, 100, 6, mixH(c, '#000000', 0.3)); for (let y = -h + 24; y < -120; y += 34) for (let q = 0; q < 3; q++) { const on = R() < 0.55; rr(g, x + 9 + q * 30, y, 21, 20, 2, on ? ['#ffd58a', '#ffb0d8', '#a8ecff'][(q + i) % 3] : '#33204a'); if (on) box(g, x + 19 + q * 30, y, 1.5, 20, '#4a3066'); } neon(g, x + 92, -h + 40, ['麺処', 'スナック', '占い', '寿司', '電器', '薬局', 'お茶', '古本', '銭湯', '写真'][i % 10], ['#ff4fb0', '#4fe6ff', '#ffd24a', '#7dff9a'][i % 4], 17); } haze(g, a, b, 400, '#7a2c80', 0.02, 0.34); }, 0.7);
    layer(WALL, 1240, 210, (g, a, b) => {
      const shops = [['味処', '#b8342e', '#ffcf7a'], ['ゆめや', '#8c2c6e', '#ffa8d8'], ['そば', '#2c5a8c', '#ffdf9a'], ['くじら', '#2f6a7a', '#a8f0ff'], ['もつ煮', '#a8402e', '#ffc870'], ['すずめ', '#5a3a8e', '#d8b8ff'], ['たこ焼', '#c04a2a', '#ffd88a']]; let i = 0;
      for (let x = a; x < b; x += 138, i++) { const [t, c, l] = shops[i % 7]; const w = 134, wood = ['#6a4058', '#584468', '#74465a'][i % 3]; box(g, x, -168 - (i % 3) * 12, w, 190, wood); box(g, x, -168 - (i % 3) * 12, w, 4, '#3a2448'); for (let q = 0; q < 9; q++) box(g, x + q * 15, -164 - (i % 3) * 12, 1.4, 60, 'rgba(40,20,50,0.35)');
        const up = R() < 0.7; rr(g, x + 14, -150, 46, 26, 2, up ? l : '#33204a'); box(g, x + 36, -150, 2, 26, wood); box(g, x + 14, -138, 46, 1.6, wood); rr(g, x + 76, -150, 42, 26, 2, up ? '#33204a' : l); box(g, x + 96, -150, 2, 26, wood);
        poly(g, [[x - 2, -100], [x + 6, -116], [x + w - 4, -116], [x + w + 4, -100]], mixH(c, '#2a1436', 0.25)); for (let q = 0; q < 8; q++) poly(g, [[x + 4 + q * 16.5, -100], [x + 10 + q * 15.8, -116], [x + 17 + q * 15.8, -116], [x + 12 + q * 16.5, -100]], 'rgba(255,240,220,0.24)');
        g.fillStyle = lin(g, 0, -98, 0, 0, l, mixH(l, '#ff8a5a', 0.4)); g.fillRect(x + 8, -98, w - 16, 98); for (let q = 0; q < 6; q++) { box(g, x + 12 + q * 19, -72, 2, 72, mixH(wood, '#2a1436', 0.4)); } box(g, x + 8, -40, w - 16, 2, wood); box(g, x + 8, -14, w - 16, 14, mixH(wood, '#2a1436', 0.3)); for (let q = 0; q < 2; q++) { const px = x + 40 + q * 46 + R() * 10; g.fillStyle = hexA('#4a2050', 0.5); rr(g, px - 12, -56, 24, 42, 9); g.beginPath(); g.arc(px, -64, 9, 0, 7); g.fill(); }
        noren(g, x + 18, -98, w - 36, 27, c, t); lantern(g, x + 6, -82, 10, i % 2 ? '#ff5a3a' : '#ffb040', ''); neon(g, x + w - 6, -172 - (i % 3) * 8, ['酒', '灯', '夢', '雨', '肉', '月', '鯨'][i % 7], ['#ff4fb0', '#4fe6ff', '#ffd24a'][i % 3], 20); halo(g, x + w / 2, -50, 90, l, 0.26);
        if (i % 3 === 1) { rr(g, x + 96, -66, 30, 66, 3, '#d8e4f0'); rr(g, x + 99, -62, 24, 34, 2, '#5ad0ff'); for (let q = 0; q < 8; q++) rr(g, x + 101 + (q % 4) * 5.6, -59 + (q >> 2) * 15, 4, 11, 1, ['#ff5a6a', '#ffd24a', '#ffffff', '#5aff9a'][q % 4]); halo(g, x + 111, -40, 46, '#7ae0ff', 0.4); } else if (i % 3 === 2) { for (let q = 0; q < 3; q++) rr(g, x + 92 + (q % 2) * 3, -16 - q * 15, 30, 14, 1, ['#e8b84a', '#d84a4a', '#4a8ad8'][q]); } }
      haze(g, a, b, 210, '#4a1c78', 0.3, 0.02);
    }, 1);
    st.ground = { far: '#6a3a72', near: '#241a40', line: 'rgba(255,190,240,0.22)' }; st.pools = []; for (let i = 0, x = MID - 620; x < 1200; x += 138, i++) st.pools.push([x + 66, ['#ffb860', '#ff7ac8', '#ffcf80', '#7ae8ff', '#ffb060', '#c89aff', '#ffc060'][i % 7], 0.55]);
    st.rain = 1; st.steam = [[190, 0.7], [640, 0.7], [980, 0.7]]; st.strings = 1;
  } else {
    st.sky = ['#101a4e', '#2f3a8c', '#7a4a9c', '#ff8a8a'];
    layer(0.06, 940, 400, (g, a, b) => { halo(g, 300, -330, 120, '#fff0d8', 0.4); g.fillStyle = '#fff4dc'; g.beginPath(); g.arc(300, -330, 27, 0, 7); g.fill(); g.fillStyle = '#ecdcc8'; for (const [x, y, r] of [[-8, -6, 6], [9, 4, 8], [-4, 11, 4]]) { g.beginPath(); g.arc(300 + x, -330 + y, r, 0, 7); g.fill(); }
      for (let i = 0; i < 9; i++) { const x = a + R() * (b - a), y = -150 - R() * 200, w = 90 + R() * 130; g.fillStyle = hexA(i % 2 ? '#ff9ab0' : '#a07ad8', 0.3); for (let q = 0; q < 5; q++) { g.beginPath(); g.ellipse(x + (q - 2) * w * 0.2, y + (q % 2) * 4, w * 0.22, 7 + (q === 2 ? 5 : 0), 0, 0, 7); g.fill(); } } }, 0.4);
    layer(0.14, 980, 330, (g, a, b) => { for (let x = a; x < b; x += 26 + R() * 30) tower(g, x, 0, 34 + R() * 44, 70 + R() * 90, mixH('#3a3a80', '#5a4088', R()), R, 0.5, WARM); haze(g, a, b, 330, '#e87a9a', 0.1, 0.5);
      // the tower: a lattice of orange light, drawn as a shape everyone knows from the skyline and nobody owns
      const X = 690, top = -318; halo(g, X, -170, 150, '#ff8a3a', 0.5, 190); const leg = (y) => 5 + 50 * Math.pow(Math.max(0, (y - top) / -top), 2.1); g.fillStyle = '#ff7a2e'; for (const s of [-1, 1]) { g.beginPath(); for (let y = top + 50; y <= 0; y += 6) g.lineTo(X + s * leg(y), y); for (let y = 0; y >= top + 50; y -= 6) g.lineTo(X + s * leg(y) * 0.62, y); g.fill(); } g.strokeStyle = '#ffb060'; g.lineWidth = 1.8; for (let y = top + 56; y < 0; y += 15) { const w = leg(y), w2 = leg(y + 15); g.beginPath(); g.moveTo(X - w, y); g.lineTo(X + w2, y + 15); g.moveTo(X + w, y); g.lineTo(X - w2, y + 15); g.moveTo(X - w, y); g.lineTo(X + w, y); g.stroke(); } rr(g, X - 26, -126, 52, 13, 3, '#fff0c8'); rr(g, X - 28, -115, 56, 4, 2, '#d8502a'); rr(g, X - 11, -224, 22, 9, 3, '#fff0c8'); box(g, X - 2, top, 4, 60, '#ffd0a0'); }, 0.9);
    layer(0.34, 1040, 260, (g, a, b) => { for (let x = a; x < b; x += 74 + R() * 60) tower(g, x, 0, 66 + R() * 60, 60 + R() * 110, mixH('#2c2f6c', '#43327a', R()), R, 0.46, WARM); neon(g, 402, -150, '天然温泉', '#ff6a8a', 13, { h: 1 }); neon(g, 860, -168, '星空ホテル', '#6ae8ff', 13, { h: 1 }); haze(g, a, b, 260, '#a04a90', 0.02, 0.3); }, 0.7);
    layer(WALL, 1240, 200, (g, a, b) => { // parapet, plant rooms, a glass stair head, warm lights along the edge
      const plant = (x, w, h, c) => { box(g, x, -h, w, h, c); box(g, x, -h, w, 3, mixH(c, '#ffffff', 0.3)); box(g, x + w * 0.72, -h, w * 0.28, h, mixH(c, '#1a1040', 0.25)); }; plant(a + 10, 170, 88, '#7278a8'); for (let q = 0; q < 6; q++) { rr(g, a + 22 + q * 25, -74, 20, 40, 2, '#4a4f80'); g.strokeStyle = '#8a90c0'; g.lineWidth = 1; for (let y = -70; y < -36; y += 5) { g.beginPath(); g.moveTo(a + 23 + q * 25, y); g.lineTo(a + 41 + q * 25, y); g.stroke(); } } plant(300, 128, 104, '#7f82b0'); rr(g, 318, -84, 44, 84, 2, '#ffe2a0'); box(g, 339, -84, 2.4, 84, '#6a6d9a'); rr(g, 372, -86, 40, 20, 2, '#2a2c56'); g.fillStyle = '#7dffb0'; g.font = `900 12px ${JP}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('非常口', 392, -75.5); halo(g, 340, -40, 90, '#ffd890', 0.5);
      plant(760, 180, 72, '#6f74a4'); for (let q = 0; q < 3; q++) { g.fillStyle = '#4a4f80'; g.beginPath(); g.arc(794 + q * 54, -38, 21, 0, 7); g.fill(); } plant(1010, 120, 96, '#7a7eae'); neon(g, 1068, -150, '屋上', '#ffcf4a', 22, { h: 1 }); g.strokeStyle = '#8a8fc4'; g.lineWidth = 2; g.beginPath(); g.moveTo(870, -72); g.lineTo(870, -186); g.moveTo(850, -160); g.lineTo(890, -160); g.moveTo(856, -140); g.lineTo(884, -140); g.stroke();
      box(g, a, -26, b - a, 26, '#8286b6'); box(g, a, -28, b - a, 5, '#c0c2e4'); for (let x = a; x < b; x += 46) box(g, x, -23, 1.6, 23, '#6a6e9e'); g.strokeStyle = '#a4a8d4'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(a, -50); g.lineTo(b, -50); g.moveTo(a, -39); g.lineTo(b, -39); g.stroke(); for (let x = a; x < b; x += 46) box(g, x, -50, 2, 24, '#a4a8d4'); haze(g, a, b, 200, '#6a3a98', 0.26, 0.04); }, 1);
    st.ground = { far: '#7f84b4', near: '#343a68', line: 'rgba(255,255,255,0.4)' }; st.pools = [[340, '#ffd890', 0.45], [860, '#8fdcff', 0.3]]; st.pad = 1; st.heli = 1;
  }
  // people at the back edge. Each has three drawings: standing, arms up, clapping
  const pr = Math.min(2.2, res) * WALL; const kinds = o.thumb ? 4 : 8; st.pk = []; for (let v = 0; v < kinds; v++) st.pk.push([0, 1, 2].map((p) => spr(76, 178, pr, (g) => { person(g, v + (id === 'alley' ? 3 : id === 'roof' ? 5 : 0), p); g.globalCompositeOperation = 'source-atop'; g.fillStyle = hexA(id === 'roof' ? '#4a3f86' : '#5a2668', 0.42); g.fillRect(-40, -190, 80, 200); })));
  const spots = id === 'roof' ? [180, 214, 505, 738, 985] : id === 'alley' ? [60, 236, 366, 574, 752, 1010, 1046] : [30, 70, 262, 452, 640, 826, 1000, 1080]; st.people = spots.map((x, i) => ({ x: MID + (x - MID) * 1.12 + R() * 14, v: i % kinds, ph: R() * TAU, bias: 0.25 + R() * 0.5, up: 0, y: 0, k: WALL + 0.035 + (i % 3) * 0.02, flip: R() < 0.5 }));
  const CR = PLACES[id] && PLACES[id].crowd; if (CR) st.people = CR.at.map(([x, v], i) => ({ x: MID + x, v, ph: R() * TAU, bias: 0.25 + R() * 0.5, up: 0, y: 0, k: 0.68 + (i % 3) * 0.018, flip: x > 0 }));
  if (id === 'alley' && !o.thumb && !PLACES.alley) { st.wk = [0, 1, 2, 3].map((v) => [0, 1, 2, 3, 4, 5].map((f) => spr(110, 206, pr, (g) => { walker(g, v, f); g.globalCompositeOperation = 'source-atop'; g.fillStyle = hexA('#5a2668', 0.42); g.fillRect(-60, -210, 120, 220); }))); st.walkers = [{ x: 100, d: 1, v: 0, s: 0.72 }, { x: 900, d: -1, v: 1, s: 0.76 }]; }
  if (id === 'viaduct') { const r = res * 0.6; st.tr = spr(520, 60, r, (g) => { rr(g, -260, -54, 519, 46, 5, '#e6e2ee'); box(g, -260, -24, 519, 7, '#3fb878'); box(g, -260, -14, 519, 6, '#8a86a0'); for (let q = 0; q < 2; q++) for (let i = 0; i < 9; i++) { const x = -250 + q * 260 + i * 27; if (i % 4 === 3) { rr(g, x, -47, 21, 36, 2, '#c8c4d6'); rr(g, x + 2.5, -44, 7, 17, 1, '#ffe9a8'); rr(g, x + 11.5, -44, 7, 17, 1, '#ffe9a8'); } else { rr(g, x, -46, 22, 18, 2, '#ffeaa8'); if ((i * 7 + q) % 3) { g.fillStyle = '#7a5a78'; g.beginPath(); g.arc(x + 7, -36, 4.4, 0, 7); g.fill(); rr(g, x + 1.5, -33, 11, 5, 2); } } } box(g, -2, -54, 3, 46, '#4a4460'); box(g, -260, -8, 519, 5, '#3a3450'); }, 2); }
  st.puff = spr(64, 32, 1, (g) => { const q = g.createRadialGradient(0, 0, 2, 0, 0, 31); q.addColorStop(0, 'rgba(255,244,240,0.5)'); q.addColorStop(0.6, 'rgba(255,236,240,0.2)'); q.addColorStop(1, 'rgba(255,236,240,0)'); g.fillStyle = q; g.fillRect(-32, -32, 64, 64); }, 32);
  st.poolS = {}; for (const [, c] of st.pools) st.poolS[c] = st.poolS[c] || spr(128, 64, 1, (g) => { const q = g.createRadialGradient(0, 0, 0, 0, 0, 63); q.addColorStop(0, hexA(c, 0.8)); q.addColorStop(0.5, hexA(c, 0.3)); q.addColorStop(1, hexA(c, 0)); g.fillStyle = q; g.fillRect(-64, -64, 128, 128); }, 64);
  return st;
}

// ---------------------------------------------------------------- the street answers the fight
export function stageEvent(st, kind, k = 1) { if (!st) return; const v = kind === 'ko' || kind === 'win' ? 1.5 : kind === 'super' ? 0.9 : kind === 'fight' ? 0.7 : [0.02, 0.05, 0.16, 0.34][k] || 0.1; st.excite = Math.min(1.6, st.excite + v); }
// how strong the light that comes and goes is now, 0..1. Slow and soft on purpose: never more than two swells a second
export function pulseOf(st) {
  if (st.id === 'viaduct') { const d = (st.train.x - 522 - MID) / 1050; if (st.train.wait || Math.abs(d) >= 1) return 0; const e = 1 - d * d; return e * e * (0.88 + 0.12 * Math.sin(st.train.x * 0.02)); } // the last train goes over, its windows with it
  if (st.id === 'roof') return Math.pow(0.5 + 0.5 * Math.sin(st.t * TAU / 156), 4); // the red lamp for the helicopters
  return 0.55 + 0.25 * Math.sin(st.t * 0.021) + 0.12 * Math.sin(st.t * 0.057); // one old bulb
}
export function tickStage(st, S) { // once per sim frame, so everything here is repeatable
  if (!st) return; st.t++; st.excite *= 0.985; const e = st.excite;
  for (const p of st.people) { if (st.calm) { p.up = p.y = p.pose = 0; continue; } const on = e > p.bias; p.up += ((on ? 1 : 0) - p.up) * 0.14; p.y = st.reduced ? 0 : Math.abs(Math.sin(st.t * 0.16 + p.ph)) * 11 * p.up; p.pose = p.up > 0.45 ? (Math.sin(p.ph * 9) > 0.1 || e > 1 ? 1 : 2) : 0; }
  for (const w of st.walkers) { w.x += w.d * 0.95; if (w.x > 1330) w.x = -230; if (w.x < -230) w.x = 1330; w.f = ((st.t * 0.95) / 9 | 0) % 6; }
  const T = st.train; if (st.id === 'viaduct') { if (T.wait > 0) { T.wait--; if (!T.wait) { T.x = -900; T.v = 7.2; } } else { T.x += T.v; if (T.x > 2500) { T.wait = 420; } } }
  st.pulse = pulseOf(st);
}

// ---------------------------------------------------------------- drawing
const base = (cam, k) => cam.gy - (cam.gyOff || 0) * (1 - k) + (k - 1) * CAMH * cam.scale; // screen y of the ground at depth k
const sx = (cam, x, k) => cam.W / 2 + (x - MID - (cam.x - MID) * k) * cam.scale; // screen x of layer unit x at depth k
export const floorX = (cam, x, k) => cam.W / 2 + (x - cam.x) * k * cam.scale; // screen x of world x lying on the ground at depth k
function sprite(ctx, s, x, y, k, flip = 1, sy = 1) { ctx.save(); ctx.translate(x, y); ctx.scale(flip * k, k * sy); ctx.drawImage(s.c, -s.w / 2, -s.h, s.w, s.h + s.foot); ctx.restore(); }

export function drawBack(ctx, st, cam) {
  if (st.art && st.art.ready) { if (!st.art.calm) settle(st.art, st.id); paintBack(ctx, st.art, st, cam); return; }
  const { W, H, gy, scale: s } = cam; const wy = base(cam, WALL);
  if (!st.skyG || st.skyH !== Math.round(gy / 24)) { st.skyH = Math.round(gy / 24); st.skyG = lin(ctx, 0, 0, 0, Math.max(60, wy - 80 * s), ...st.sky); } ctx.fillStyle = st.skyG; ctx.fillRect(-20, -20, W + 40, H + 40);
  const T = st.t || cam.t * 60;
  for (const L of st.L) {
    if (st.heli && L.k > 0.3 && L.k < 0.5) heli(ctx, st, cam, T); if (st.tr && L.k === WALL && !st.train.wait) for (let i = 0; i < 3; i++) { const x = sx(cam, st.train.x - i * 519, 0.6); if (x > -300 * s && x < W + 300 * s) sprite(ctx, st.tr, x, base(cam, 0.6) - st.trainY * s, s); }
    const yb = L.k < WALL ? wy - (gy - (cam.gyOff || 0) - wy) * 0 + (cam.gyOff || 0) * (L.k - WALL) * 0.6 - (L.k < 0.6 ? 6 : 0) * s : base(cam, L.k); const x = sx(cam, MID - L.w / 2, L.k); ctx.drawImage(L.c, x, yb - L.h * s, L.w * s, (L.h + L.foot) * s);
  }
  if (st.id === 'viaduct') { const on = Math.sin(T * 0.05) > -0.9; if (!on) { ctx.fillStyle = 'rgba(40,16,60,0.35)'; } }
}
function heli(ctx, st, cam, T) {
  const s = cam.scale, u = (T * 0.0011) % 1.4 - 0.2, x = cam.W * u - cam.x * 0.1 * s, y = base(cam, 0.3) - (196 + 8 * Math.sin(T * 0.02)) * s; ctx.save(); ctx.translate(x, y); ctx.scale(s * 0.62, s * 0.62); const a = 0.25 * Math.sin(T * 0.012) + 0.2;
  ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = 'rgba(210,235,255,0.13)'; ctx.beginPath(); ctx.moveTo(8, 8); ctx.lineTo(Math.sin(a) * 420 - 60, 420); ctx.lineTo(Math.sin(a) * 420 + 60, 420); ctx.fill(); ctx.globalCompositeOperation = 'source-over'; ctx.fillStyle = '#262a5c'; ctx.beginPath(); ctx.ellipse(0, 0, 26, 12, 0, 0, 7); ctx.fill(); ctx.fillRect(-64, -5, 50, 5); ctx.fillRect(-68, -14, 5, 14); ctx.fillStyle = '#ffe2a0'; ctx.beginPath(); ctx.ellipse(13, -2, 10, 6, 0, 0, 7); ctx.fill(); ctx.fillStyle = 'rgba(200,210,255,0.6)'; const r = 46 * Math.abs(Math.cos(T * 0.9)) + 12; ctx.fillRect(-r, -16, r * 2, 2.4); if (T % 50 < 12) { ctx.fillStyle = '#ff5a5a'; ctx.beginPath(); ctx.arc(-64, -16, 4, 0, 7); ctx.fill(); } ctx.restore();
}
function strings(ctx, st, cam) { const { W, scale: s } = cam, T = st.t || cam.t * 60, k = 0.72, y0 = Math.max(base(cam, k) - 262 * s, 34); if (!st.lan) st.lan = [['#ff5a3a', '祭'], ['#ffb040', '酒'], ['#ff5ac0', '夜']].map(([c, t]) => st.spr(80, 40, Math.min(2.4, st.res), (g) => lantern(g, 0, 0, 10, c, t), 40)); ctx.strokeStyle = '#2a1640'; ctx.lineWidth = 1.6 * s; ctx.beginPath(); for (let i = -2; i < 14; i++) { const x0 = sx(cam, i * 130 - 200, k), x1 = sx(cam, (i + 1) * 130 - 200, k); if (x1 < -60 || x0 > W + 60) continue; ctx.moveTo(x0, y0); ctx.quadraticCurveTo((x0 + x1) / 2, y0 + 26 * s, x1, y0); } ctx.stroke(); for (let i = -2; i < 14; i++) for (let q = 1; q < 3; q++) { const u = q / 3, x = sx(cam, (i + u) * 130 - 200, k); if (x < -60 || x > W + 60) continue; ctx.save(); ctx.translate(x, y0 + 52 * s * u * (1 - u)); ctx.rotate(0.06 * Math.sin(T * 0.03 + i * 2 + q)); ctx.scale(s, s); const L = st.lan[(i + q + 6) % 3]; ctx.drawImage(L.c, -40, -26, 80, 80); ctx.restore(); } }
export function drawFloor(ctx, st, cam) {
  const { W, H, gy, scale: s } = cam; const wy = base(cam, WALL), G = st.ground; const kN = 1 + (H - gy) / (CAMH * s); const T = st.t || cam.t * 60;
  const art = st.art && st.art.ready; if (art) paintFloor(ctx, st.art, st, cam); else {
  if (!st.floG || st.floK !== Math.round(gy / 16) * 1000 + Math.round(s * 20)) { st.floK = Math.round(gy / 16) * 1000 + Math.round(s * 20); st.floG = lin(ctx, 0, wy, 0, Math.min(H, wy + 130 * s), G.far, mixH(G.far, G.near, 0.6), G.near); }
  ctx.fillStyle = st.floG; ctx.fillRect(-20, wy - 1, W + 40, H - wy + 40);
  const line = (x, k0, k1, w, c) => { const a = floorX(cam, x, k0), b = floorX(cam, x, k1); const y0 = gy + (k0 - 1) * CAMH * s, y1 = gy + (k1 - 1) * CAMH * s; ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(a - w * k0 * s, y0); ctx.lineTo(a + w * k0 * s, y0); ctx.lineTo(b + w * k1 * s, y1); ctx.lineTo(b - w * k1 * s, y1); ctx.fill(); }; const row = (k, h, c) => { ctx.fillStyle = c; ctx.fillRect(-20, gy + (k - 1) * CAMH * s - (h * k * s) / 2, W + 40, h * k * s); };
  if (st.strings) strings(ctx, st, cam);
  // light falling out of the doorways
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; for (const [x, c, a] of st.pools) { const px = sx(cam, x, 0.72); if (px < -200 * s || px > W + 200 * s) continue; ctx.globalAlpha = a; const p = st.poolS[c].c; ctx.drawImage(p, px - 120 * s, wy - 26 * s, 240 * s, 92 * s); } ctx.restore();
  if (st.id === 'viaduct') {
    row(0.71, 3, 'rgba(255,220,190,0.35)'); row(0.725, 5, 'rgba(50,28,60,0.45)'); // kerb
    for (let x = -300; x < 1500; x += 150) line(x, 0.74, kN, 0.7, 'rgba(40,24,60,0.22)'); for (let x = 430; x < 690; x += 34) line(x, 0.79, Math.min(kN, 1.42), 9, 'rgba(255,240,225,0.34)'); row(0.765, 2, 'rgba(255,214,90,0.5)');
    ctx.fillStyle = 'rgba(30,16,46,0.4)'; const mx = floorX(cam, 250, 1.16), my = gy + 0.16 * CAMH * s; ctx.beginPath(); ctx.ellipse(mx, my, 34 * s, 7 * s, 0, 0, 7); ctx.fill(); ctx.strokeStyle = 'rgba(255,220,200,0.2)'; ctx.lineWidth = 1.4 * s; ctx.beginPath(); ctx.ellipse(mx, my, 28 * s, 5.4 * s, 0, 0, 7); ctx.stroke();
  } else if (st.id === 'alley') {
    if (!cam.dry) { const L = st.L[st.L.length - 1]; ctx.save(); ctx.globalAlpha = 0.3; ctx.beginPath(); ctx.rect(-20, wy, W + 40, H - wy); ctx.clip(); ctx.translate(0, wy * 2); ctx.scale(1, -1); ctx.drawImage(L.c, sx(cam, MID - L.w / 2, L.k), wy - L.h * s * 0.9, L.w * s, L.h * s * 0.9); ctx.restore(); }
    for (let k = 0.7; k < kN; k *= 1.075) row(k, 0.9, 'rgba(20,8,44,0.35)'); for (let r = 0, k = 0.7; k < Math.min(kN, 1.5); k *= 1.075, r++) for (let x = -300 + (r & 1) * 25; x < 1450; x += 50) { const a = floorX(cam, x, k); if (a > -40 && a < W + 40) line(x, k, k * 1.075, 0.4, 'rgba(20,8,44,0.3)'); }
    ctx.fillStyle = 'rgba(255,210,250,0.13)'; for (const [x, k, w] of [[160, 1.12, 70], [520, 0.86, 90], [760, 1.2, 84], [1010, 0.9, 60]]) { ctx.beginPath(); ctx.ellipse(floorX(cam, x, k), gy + (k - 1) * CAMH * s, w * k * s, w * 0.12 * k * s, 0, 0, 7); ctx.fill(); }
  } else {
    for (let x = -400; x < 1500; x += 100) line(x, 0.66, kN, 0.6, 'rgba(40,40,90,0.25)'); for (let k = 0.72; k < kN; k *= 1.16) row(k, 0.8, 'rgba(40,40,90,0.22)');
    const cy = gy, el = (r, w, c) => { ctx.strokeStyle = c; ctx.lineWidth = w * s; ctx.beginPath(); for (let i = 0; i <= 48; i++) { const a = (i / 48) * TAU, k = 1 + Math.sin(a) * r * 0.00086, X = 550 + Math.cos(a) * r; const px = floorX(cam, X, k), py = cy + (k - 1) * CAMH * s; i ? ctx.lineTo(px, py) : ctx.moveTo(px, py); } ctx.stroke(); }; el(330, 5, 'rgba(255,214,80,0.85)'); el(268, 2.4, 'rgba(255,255,255,0.45)');
    line(480, 0.86, 1.15, 13, 'rgba(255,255,255,0.42)'); line(620, 0.86, 1.15, 13, 'rgba(255,255,255,0.42)'); poly(ctx, [[floorX(cam, 490, 0.97), gy - 0.03 * CAMH * s], [floorX(cam, 610, 0.97), gy - 0.03 * CAMH * s], [floorX(cam, 610, 1.03), gy + 0.03 * CAMH * s], [floorX(cam, 490, 1.03), gy + 0.03 * CAMH * s]], 'rgba(255,255,255,0.42)');
    for (let i = 0; i < 14; i++) { const x = -200 + i * 115, on = ((T / 9 | 0) + i) % 14 < 4, px = floorX(cam, x, 0.7), py = gy - 0.3 * CAMH * s; ctx.fillStyle = on ? '#b0ffd0' : '#3f8a78'; ctx.beginPath(); ctx.arc(px, py, (on ? 3 : 2.2) * s, 0, 7); ctx.fill(); }
  }
  }
  // the crowd stands at the back of the ground, in front of the wall
  for (const p of st.people) { const x = sx(cam, p.x, p.k); if (x < -40 * s || x > W + 40 * s) continue; const y = base(cam, p.k); ctx.fillStyle = art ? 'rgba(4,8,14,0.5)' : 'rgba(24,8,40,0.34)'; ctx.beginPath(); ctx.ellipse(x, y, 17 * s, 3.2 * s, 0, 0, 7); ctx.fill(); const br = 1 + 0.008 * Math.sin(T * 0.045 + p.ph); if (art && st.art.crowd) { paintPerson(ctx, st.art, p.v, p.pose || 0, x, y - p.y * 0.45 * p.k * s, p.k * s, p.flip, br); continue; } sprite(ctx, st.pk[p.v][p.pose || 0], x, y - p.y * p.k * s, p.k * s, p.flip ? -1 : 1, br); }
  for (const w of st.walkers) { const x = sx(cam, w.x, w.s); if (x < -80 * s || x > W + 80 * s) continue; const y = base(cam, w.s); ctx.fillStyle = 'rgba(24,8,40,0.34)'; ctx.beginPath(); ctx.ellipse(x, y, 20 * s, 3.4 * s, 0, 0, 7); ctx.fill(); sprite(ctx, st.wk[w.v][w.f || 0], x, y, w.s * s, w.d); }
  // steam from the kitchens
  if (st.steam && !cam.lowFx) for (const [x, k] of st.steam) for (let i = 0; i < 5; i++) { const u = ((T * 0.004 + i / 5) % 1), px = sx(cam, x, k) + (Math.sin(u * 5 + i) * 9 + u * 16) * s, py = base(cam, k) - (30 + u * 110) * s, r = (14 + u * 30) * s; ctx.globalAlpha = Math.sin(u * Math.PI) * 0.6; ctx.drawImage(st.puff.c, px - r, py - r, r * 2, r * 2); } ctx.globalAlpha = 1;
  // a soft band of light on the fighting line, so the two fighters always read first
  if (!art && (!st.bandG || st.bandK !== st.floK)) { st.bandK = st.floK; st.bandG = lin(ctx, 0, gy - 22 * s, 0, gy + 26 * s, 'rgba(255,236,220,0)', 'rgba(255,236,220,0.17)', 'rgba(255,236,220,0)'); } if (!art) { ctx.fillStyle = st.bandG; ctx.fillRect(-20, gy - 22 * s, W + 40, 48 * s); }
}

// the box everybody wants: a taped carton marked FRAGILE. s is pixels per unit; open lifts the lid and lets the fighter's colour out
export function drawBox(g, bx, by, s, open, color) {
  const w = 34 * s, h = 24 * s, INK = '#1a1016', at = (x, y) => [bx + x * w, by - y * h]; const P = (pts, col, ink = 0.9) => { g.beginPath(); pts.forEach((v, i) => (i ? g.lineTo(...at(...v)) : g.moveTo(...at(...v)))); g.closePath(); g.fillStyle = col; g.fill(); if (ink) { g.lineWidth = ink * s; g.strokeStyle = INK; g.stroke(); } };
  const down = (y0, y1, a, b) => { const q = g.createLinearGradient(0, at(0, y0)[1], 0, at(0, y1)[1]); q.addColorStop(0, a); q.addColorStop(1, b); return q; };
  g.save(); g.lineJoin = 'round'; g.fillStyle = 'rgba(8,5,12,0.55)'; g.beginPath(); g.ellipse(bx + 5 * s, by + 0.6 * s, w * 0.74, 4.2 * s, 0, 0, 7); g.fill();
  if (open) { P([[-0.5, 1], [-0.22, 1.24], [0.78, 1.24], [0.5, 1]], '#2a1712'); P([[-0.22, 1.24], [-0.42, 1.66], [0.56, 1.7], [0.78, 1.24]], down(1.24, 1.7, mix(color, '#f0d9ae', 0.5), '#8a6340')); } else P([[-0.5, 1], [-0.22, 1.24], [0.78, 1.24], [0.5, 1]], '#b98e62');
  P([[0.5, 0], [0.78, 0.24], [0.78, 1.24], [0.5, 1]], down(0, 1.2, '#3f2a26', '#5e4132')); P([[-0.5, 0], [0.5, 0], [0.5, 1], [-0.5, 1]], down(1, 0, '#a47a52', '#74523c')); P([[-0.5, 0], [-0.1, 0], [-0.32, 0.5], [-0.5, 0.42]], 'rgba(52,30,34,0.45)', 0); // worn: a soft corner, a scuff
  if (open) { P([[0.5, 1], [0.78, 1.24], [0.92, 1.02], [0.63, 0.8]], '#8a6340'); P([[-0.5, 1], [0.5, 1], [0.44, 0.78], [-0.56, 0.8]], down(1, 0.78, mix(color, '#e6c79a', 0.6), '#a47a52')); } else { P([[-0.08, 0], [0.08, 0], [0.08, 1], [-0.08, 1]], 'rgba(222,200,160,0.5)', 0); P([[-0.08, 1], [0.2, 1.24], [0.36, 1.24], [0.08, 1]], 'rgba(236,218,182,0.6)', 0); }
  g.save(); g.translate(...at(open ? -0.02 : -0.3, 0.36)); g.rotate(-0.05); g.globalAlpha = 0.85; g.strokeStyle = g.fillStyle = '#7e241c'; g.lineWidth = 0.7 * s; g.strokeRect(-w * 0.17, -h * 0.15, w * 0.34, h * 0.3); g.font = `700 ${h * 0.21}px "Noto Sans JP", sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('割れ物', 0, h * 0.01); g.restore();
  if (open) { g.globalCompositeOperation = 'lighter'; const q = g.createLinearGradient(0, at(0, 1)[1], 0, at(0, 4.2)[1]); q.addColorStop(0, mix(color, '#fff2d8', 0.45) + '88'); q.addColorStop(0.3, color + '33'); q.addColorStop(1, color + '00'); g.fillStyle = q; for (const [a, b, m] of [[-0.95, 1.2, 0.5], [-0.62, 0.92, 0.6], [-0.4, 0.66, 0.7]]) { g.globalAlpha = m; g.beginPath(); g.moveTo(...at(-0.44, 1.02)); g.lineTo(...at(0.7, 1.16)); g.lineTo(...at(b, 4.2)); g.lineTo(...at(a, 4.2)); g.fill(); } }
  g.restore();
}
// in the fight it sits on the pavement a step behind the line, small and in shade. A heavy fall makes it jump; after the last blow of the night light leaks from the lid
export function drawFightBox(ctx, st, cam, hop, leak, color) {
  const k = 0.8, s = cam.scale * 0.72, r = Math.min(3, st.res), x = floorX(cam, MID, k), y = cam.gy + (k - 1) * CAMH * cam.scale; if (x < -60 * s || x > cam.W + 60 * s) return;
  if (!st.bx) st.bx = st.spr(70, 60, r, (g) => { drawBox(g, 0, 0, 1, false); g.globalCompositeOperation = 'source-atop'; g.fillStyle = 'rgba(20,14,30,0.4)'; g.fillRect(-60, -60, 120, 80); }, 14);
  sprite(ctx, st.bx, x, y - hop * cam.scale, s);
  if (leak > 0) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = leak; ctx.fillStyle = color; ctx.beginPath(); ctx.moveTo(x - 17 * s, y - 25 * s); ctx.lineTo(x + 17 * s, y - 25 * s); ctx.lineTo(x + 30 * s, y - 62 * s); ctx.lineTo(x - 26 * s, y - 62 * s); const q = ctx.createLinearGradient(0, y - 24 * s, 0, y - 62 * s); q.addColorStop(0, color); q.addColorStop(1, color + '00'); ctx.fillStyle = q; ctx.fill(); ctx.fillStyle = '#ffffff'; ctx.fillRect(x - 17 * s, y - 26 * s, 34 * s, 1.6 * s); ctx.restore(); }
}

// nearest things: rain and a soft edge. Drawn before the fighters, so nothing here ever covers a body.
export function drawFront(ctx, st, cam, dt) {
  const { W, H, gy, scale: s } = cam; const T = st.t || cam.t * 60;
  if (st.rain) { // drops are a function of time, so a paused street really stops
    const n = cam.lowFx ? 34 : 64; ctx.strokeStyle = 'rgba(214,214,255,0.26)'; ctx.lineWidth = 1; ctx.beginPath(); for (let i = 0; i < n; i++) { const sp = 13 + (i * 7) % 8, h = H * 1.15, y = ((i * 977.3 + T * sp) % h) - H * 0.08, x = (((i * 613.7 - y * 0.16 - cam.x * s * 0.9) % (W + 60)) + W + 60) % (W + 60) - 30, l = 12 + (i % 5) * 4; ctx.moveTo(x, y); ctx.lineTo(x + l * 0.16, y - l); } ctx.stroke();
    ctx.strokeStyle = 'rgba(235,225,255,0.4)'; ctx.beginPath(); for (let i = 0; i < (cam.lowFx ? 6 : 12); i++) { const c = (T + i * 11) / 22, q = Math.floor(c), u = c - q, k = 0.7 + ((i * 37 + q * 53) % 100) / 100 * 0.75, x = ((((i * 331 + q * 787) - cam.x * k * s) % W) + W) % W, y = gy + (k - 1) * CAMH * s; if (y > H) continue; const r = (2 + u * 9) * k; ctx.moveTo(x + r, y); ctx.ellipse(x, y, r, r * 0.28, 0, 0, 7); } ctx.globalAlpha = 0.7; ctx.stroke(); ctx.globalAlpha = 1; }
  if (!st.vig || st.vigK !== W * 10000 + H) { st.vigK = W * 10000 + H; const v = ctx.createRadialGradient(W / 2, H * 0.55, Math.min(W, H) * 0.5, W / 2, H * 0.55, Math.max(W, H) * 0.8); v.addColorStop(0, 'rgba(20,6,40,0)'); v.addColorStop(1, 'rgba(20,6,40,0.42)'); st.vig = v; } ctx.fillStyle = st.vig; ctx.fillRect(0, 0, W, H);
}
