// The grand scenes. Twice in every duel the fight stops being a fight and becomes a painting: once when the master
// changes stance, once at the last cut. Drawn live (never a video), so they are sharp on any screen; any press ends them.
// Space: the origin is the middle of the screen, one unit is H/900 (landscape) or W/620 (portrait).
import { INK, rng, clamp, lerp, smooth, makeCanvas } from './brush.js';
import { drawFrame, frameAt, sizeOf } from './actors.js';
import { BOSSES, ARMS } from './data.js';
const RED = '#b3161a', PAPER = '#f4eddd', TAU = Math.PI * 2;
const E = (a, b, t) => smooth(a, b, t), out = (u) => 1 - Math.pow(1 - clamp(u, 0, 1), 3), inn = (u) => Math.pow(clamp(u, 0, 1), 3);
const JP = '"Yu Mincho","YuMincho","Hiragino Mincho ProN","Noto Serif JP","Noto Serif CJK JP","Noto Sans JP",serif';

// ---------- brushes: one loaded stroke, painted once per colour, then laid along any path in slices ----------
// (four strokes, wet or dry, are worked out once; every colour after that is a quick dip of the same brush)
const TEX = new Map();
function brushTex(col, seed, dry) {
  const m = (seed & 3) + (dry > 0.72 ? 4 : 0), key = col + m; if (TEX.has(key)) return TEX.get(key); const a = brushMask(m), c = makeCanvas(a.width, a.height), g = c.getContext('2d'); g.drawImage(a, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = col; g.fillRect(0, 0, c.width, c.height); TEX.set(key, c); return c;
}
function brushMask(m) {
  if (TEX.has(m)) return TEX.get(m); const seed = 1 + (m & 3), dry = m > 3 ? 0.82 : 0.6;
  const W = 1100, H = 190, c = makeCanvas(W, H), g = c.getContext('2d'), D = g.createImageData(W, H), R = rng(seed * 977 + 5);
  const hair = Array.from({ length: H }, () => R()), load = Array.from({ length: H }, () => R()), st = Array.from({ length: H }, () => R() * 46), en = Array.from({ length: H }, () => R());
  const NX = 64, grid = Array.from({ length: (NX + 2) * 48 }, () => R());
  const nz = (x, y) => { const X = x * NX / W, Y = y * 46 / H, i = X | 0, j = Y | 0, u = X - i, v = Y - j, q = (a, z) => grid[(z % 48) * (NX + 2) + a]; return lerp(lerp(q(i, j), q(i + 1, j), u), lerp(q(i, j + 1), q(i + 1, j + 1), u), v); };
  for (let y = 0; y < H; y++) {
    const e = Math.abs(y / H * 2 - 1), row = 0.5 * hair[y] + 0.3 * hair[Math.max(0, y - 1)] + 0.2 * load[y >> 2];
    for (let x = 0; x < W; x++) {
      const u = x / W; if (x < st[y] * (0.3 + e)) continue; if (u > 0.8 + 0.2 * en[y] * (1.15 - e * 0.4)) continue;
      const wet = 1.25 - u * dry - e * e * 0.62 - Math.max(0, e - 0.86) * 5, k = row * 0.66 + nz(x, y) * 0.5, a = clamp((wet - k) * 5, 0, 1);
      if (a <= 0) continue; const p = (y * W + x) * 4; D.data[p + 3] = a * 255;
    }
  }
  g.putImageData(D, 0, 0); TEX.set(m, c); return c;
}
// lay a stroke along P(u) from u0 to u1; the texture keeps its place on the path so the ink does not swim
export function lay(g, tex, P, w, u0, u1, n = 46, taper = 0.25) {
  if (u1 <= u0) return; const W = tex.width, H = tex.height, thin = g.globalAlpha < 1, a = Math.floor(u0 * n), z = Math.ceil(u1 * n);
  for (let i = a; i < z; i++) {
    const s0 = Math.max(u0, i / n), s1 = Math.min(u1, (i + 1) / n); if (s1 <= s0) continue; const p = P(s0), q = P(s1), dx = q[0] - p[0], dy = q[1] - p[1], L = Math.hypot(dx, dy), k = w * (1 - taper + taper * Math.sin(Math.PI * clamp(s0 * 0.95 + 0.03, 0, 1))) * (u0 > 0 ? Math.min(1, 0.12 + (s0 - u0) * 6) : 1);
    g.save(); g.translate(p[0], p[1]); g.rotate(Math.atan2(dy, dx)); g.drawImage(tex, s0 * W, 0, Math.max(1, (s1 - s0) * W), H, thin ? 0 : -0.6, -k / 2, thin ? L + 0.35 : L + 1.6 + k * 0.012, k); g.restore();
  }
}
const SPL = new Map();
function splat(col, seed) { // ink thrown at paper: a broken heart, long tongues, and beads that flew further
  const key = col + seed; if (SPL.has(key)) return SPL.get(key); const S = 760, c = makeCanvas(S, S), g = c.getContext('2d'), R = rng(seed * 311 + 9); g.translate(S / 2, S / 2); g.fillStyle = col;
  const blob = (x, y, r, ph) => { g.beginPath(); for (let i = 0; i <= 40; i++) { const a = i / 40 * TAU, q = r * (0.8 + 0.18 * Math.sin(a * 3 + ph) + 0.12 * Math.sin(a * 7 + ph * 2) + R() * 0.07); g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } g.closePath(); g.fill(); };
  blob(0, 0, 62, seed); for (let i = 0; i < 13; i++) { const a = R() * TAU, q = 34 + R() * 50; blob(Math.cos(a) * q, Math.sin(a) * q * 0.9, 12 + R() * 34, i); }
  // tongues bend as they fly, swell at the end and let go of beads
  for (let i = 0; i < 30; i++) { const a = R() * TAU, L = 90 + Math.pow(R(), 1.7) * 210, bend = (R() - 0.5) * 0.7, w = 2.5 + R() * 9, n = 90; let ex = 0, ey = 0; for (let j = 0; j <= n; j++) { const u = j / n, q = 45 + L * u, an = a + bend * u * u, r = w * (1 - u) * (1 - u * 0.4) + 0.7 + (u > 0.86 ? w * 0.34 : 0); ex = Math.cos(an) * q; ey = Math.sin(an) * q; if (u > 0.55 && u < 0.86 && Math.sin(j * 0.5 + i) > 0.86) continue; g.beginPath(); g.arc(ex, ey, r, 0, TAU); g.fill(); if (j < n) { const u2 = (j + 0.5) / n, q2 = 45 + L * u2, a2 = a + bend * u2 * u2; g.beginPath(); g.arc(Math.cos(a2) * q2, Math.sin(a2) * q2, r * 0.95, 0, TAU); g.fill(); } } for (let k = 0; k < 3; k++) { const q = 45 + L + 9 + R() * 52, an = a + bend * 1.1 + (R() - 0.5) * 0.08, r = 1.2 + R() * w * 0.55; if (q < 368) { g.save(); g.rotate(an); g.beginPath(); g.ellipse(q, 0, r * (1 + R() * 1.4), r, 0, 0, TAU); g.fill(); g.restore(); } } }
  for (let i = 0; i < 260; i++) { const a = R() * TAU + (R() < 0.6 ? 0 : 0.4), q = 80 + Math.pow(R(), 0.8) * 290, r = 0.6 + Math.pow(R(), 4) * 6; g.beginPath(); g.arc(Math.cos(a) * q, Math.sin(a) * q, r, 0, TAU); g.fill(); }
  SPL.set(key, c); return c;
}
const throwInk = (g, col, seed, x, y, s, u, rot = 0) => { if (u <= 0) return; const k = s * out(u) / 760; g.save(); g.translate(x, y); g.rotate(rot); g.scale(k, k); g.drawImage(splat(col, seed), -380, -380); g.restore(); };

// ---------- the five images. draw(g, t, V, k): k is how far the image has come alive (0..1), past 1 it breaks ----------
let CULM = null; // one bamboo stem, brushed once
// brushes, splashes and the stem live only as long as the chapter that dipped them (a phone has no room for five masters' paints)
export const brushKeys = () => [...TEX.keys()].filter((k) => typeof k === 'string').concat([...SPL.keys()].map((k) => 'splat ' + k), CULM ? ['culm'] : []);
export function dropBrushes(all) { // all: the eight uncoloured strokes too, when he leaves the game
  const wash = (c) => { c.width = c.height = 0; }; for (const [k, c] of TEX) if (all || typeof k === 'string') { wash(c); TEX.delete(k); } for (const c of SPL.values()) wash(c); SPL.clear(); if (CULM) wash(CULM); CULM = null;
}
function culm() { if (CULM) return CULM; const c = makeCanvas(120, 1500), g = c.getContext('2d'), R = rng(77); for (let j = 0; j < 7; j++) { const y = j * 215; for (let x = 8; x < 112; x += 1.6) { const e = Math.abs(x - 60) / 52, a = 0.94 - 0.5 * Math.max(0, 1 - Math.abs(e - 0.28) * 3.4) - R() * 0.34 * (R() < 0.55 ? 1 : 0); g.globalAlpha = clamp(a, 0, 1); g.fillStyle = INK; g.fillRect(x, y + 5 + R() * 7 + e * e * 5, 1.8, 203 - R() * 9 - e * e * 5); } g.globalAlpha = 1; g.beginPath(); g.ellipse(60, y + 3, 58, 5, 0, 0, TAU); g.fill(); } return (CULM = c); }
function bird(g, x, y, s, f, a) { g.save(); g.translate(x, y); g.rotate(a); g.scale(s, s); g.beginPath(); g.moveTo(9, 0); g.quadraticCurveTo(3, -2.4, -1, -1.4); g.quadraticCurveTo(-4, -12 * f, -13, -15 * f); g.quadraticCurveTo(-8, -5 * f, -6, 0); g.lineTo(-13, 1.6); g.lineTo(-6, 1.8); g.quadraticCurveTo(-7, 5 * f, -11, 12 * f); g.quadraticCurveTo(-2, 8 * f, 0, 2); g.quadraticCurveTo(4, 2.6, 9, 0); g.fill(); g.restore(); }
const BIRDS = (() => { const R = rng(41); return Array.from({ length: 230 }, () => ({ a: R() * TAU, r: Math.sqrt(R()), z: 0.4 + R() * 1.1, v: 0.7 + R() * 0.7, p: R() * TAU })); })();
const PET = (() => { const R = rng(63); return Array.from({ length: 150 }, () => ({ x: R() * 2 - 1, y: R() * 2 - 1, z: 0.4 + R() * 1.6, p: R() * TAU, v: 0.6 + R() })); })();
const IMG = {
  gonroku: { sky: ['#e7ecd2', '#a9bd7c'], tint: '#4d6b2c', kan: '割', draw(g, t, V, k) {
    const c = culm(), R = rng(12), n = 15; for (let i = 0; i < n; i++) { const d = i / n, z = 0.45 + d * d * 1.5, x = (((i * 0.618) % 1) * 2 - 1) * (V.hw + 90), cy = -120 + x * 0.24 + R() * 40, f = clamp((k - 1) * 1.9 - ((i * 0.37) % 1) * 0.5, 0, 1), w = 62 * z; g.globalAlpha = 0.2 + d * 0.8;
      if (k <= 1) { const h = lerp(0, V.hh * 2 + 120, out(clamp(k * 1.5 - (i % 5) * 0.1, 0, 1))); g.drawImage(c, 0, 1500 - Math.min(1500, h / z), 120, Math.min(1500, h / z), x - w / 2, V.hh + 40 - h, w, h); continue; }
      g.save(); g.beginPath(); g.moveTo(x - w, cy - w * 0.35); g.lineTo(x + w, cy + w * 0.35); g.lineTo(x + w, V.hh + 60); g.lineTo(x - w, V.hh + 60); g.clip(); g.drawImage(c, x - w / 2, V.hh + 60 - 1500 * z, w, 1500 * z); g.restore();
      g.fillStyle = '#f3edcf'; g.strokeStyle = INK; g.lineWidth = 1.5 * z; g.beginPath(); g.ellipse(x, cy, w * 0.53, w * 0.13, 0.34, 0, TAU); g.fill(); g.stroke();
      g.save(); g.translate(x + f * f * 130, cy + f * f * 460); g.rotate(f * f * (i % 2 ? 0.62 : 0.42)); g.beginPath(); g.moveTo(-w, -w * 0.35); g.lineTo(w, w * 0.35); g.lineTo(w, -1200); g.lineTo(-w, -1200); g.clip(); g.drawImage(c, -w / 2, -1180, w, 1200); g.restore(); }
    g.globalAlpha = 1; } },
  ono: { sky: ['#fbe5b4', '#e29a3a'], tint: '#a54a12', kan: '鴉', draw(g, t, V, k) {
    g.globalAlpha = 0.95; g.fillStyle = '#c33a17'; g.beginPath(); g.arc(V.hw * 0.12, -30, 250, 0, TAU); g.fill(); g.globalAlpha = 1; g.fillStyle = INK;
    // a thousand crows draw one great wheel, and then the wheel comes down
    const br = Math.max(0, k - 1); for (const b of BIRDS) { const w = b.a + t * b.v * 1.5, r = (170 + 340 * b.r) * (1 + br * 2.2 * b.z), tilt = 0.44, x = V.hw * 0.12 + Math.cos(w) * r * 1.35 + (1 - out(k * 1.4)) * V.hw * 2.2 * (b.p > 3 ? 1 : -1), y = -30 + Math.sin(w) * r * tilt + Math.sin(w * 2 + b.p) * 34 + br * br * 700 * b.z, s = b.z * (1.5 + 0.9 * Math.sin(w)) * (1 + br); bird(g, x, y, s, Math.sin(t * 13 * b.v + b.p), Math.atan2(Math.cos(w) * tilt, -Math.sin(w) * 1.35)); } } },
  shizu: { sky: ['#f5efe9', '#c9d3d6'], tint: '#8e1f1a', kan: '鳥居', draw(g, t, V, k) {
    // flying down the thousand gates
    const sp = t * (0.8 + 1.6 * k); for (let i = 11; i >= 0; i--) { const d = i + 1 - (sp % 1), z = 1 / (d * 0.36 + 0.05), a = clamp((12 - d) / 5, 0, 1) * clamp(d * 1.8, 0, 1); if (a <= 0) continue; const w = 210 * z, h = 200 * z, th = 26 * z, y0 = 60 * z; g.globalAlpha = a; const col = `rgb(${Math.round(lerp(196, 168, clamp(z / 2, 0, 1)))},${Math.round(lerp(120, 26, clamp(z / 1.4, 0, 1)))},${Math.round(lerp(110, 22, clamp(z / 1.4, 0, 1)))})`; g.fillStyle = col;
      for (const s of [-1, 1]) { g.beginPath(); g.moveTo(s * w - th / 2, y0 - h); g.lineTo(s * w + th / 2, y0 - h); g.lineTo(s * w * 1.05 + th * 0.62, y0 + h); g.lineTo(s * w * 1.05 - th * 0.62, y0 + h); g.fill(); }
      g.fillRect(-w * 1.16, y0 - h * 0.74, w * 2.32, th * 0.7); g.beginPath(); g.moveTo(-w * 1.5, y0 - h * 1.22); g.quadraticCurveTo(0, y0 - h * 0.98, w * 1.5, y0 - h * 1.22); g.lineTo(w * 1.42, y0 - h * 0.97); g.quadraticCurveTo(0, y0 - h * 0.86, -w * 1.42, y0 - h * 0.97); g.fill(); g.fillStyle = INK; g.beginPath(); g.moveTo(-w * 1.54, y0 - h * 1.32); g.quadraticCurveTo(0, y0 - h * 1.07, w * 1.54, y0 - h * 1.32); g.lineTo(w * 1.5, y0 - h * 1.21); g.quadraticCurveTo(0, y0 - h * 0.97, -w * 1.5, y0 - h * 1.21); g.fill(); }
    g.globalAlpha = 1; for (const p of PET) { const q = ((p.x + t * p.v * 0.5 * (1 + k)) % 2 + 2) % 2 - 1, x = q * (V.hw + 60), y = p.y * V.hh + Math.sin(t * 2 + p.p) * 40; g.fillStyle = p.p > 4.4 ? RED : '#e9a9a6'; g.save(); g.translate(x, y); g.rotate(p.p + t * 3 * p.v); g.beginPath(); g.ellipse(0, 0, 9 * p.z, 4.2 * p.z * Math.abs(Math.cos(t * 4 + p.p)) + 1, 0, 0, TAU); g.fill(); g.restore(); } } },
  hyoe: { sky: ['#1b2230', '#4b556b'], tint: '#e07a1c', dark: 1, kan: '灯', draw(g, t, V, k) {
    // the lamplight goes up the mountain like a tide
    const rise = out(k) * V.hh * 1.45, gl = g.createRadialGradient(0, V.hh, 40, 0, V.hh, V.hh * 2); gl.addColorStop(0, 'rgba(255,176,70,0.95)'); gl.addColorStop(0.5, 'rgba(214,92,24,0.5)'); gl.addColorStop(1, 'rgba(60,30,20,0)'); g.globalAlpha = clamp(k * 1.3, 0, 1); g.fillStyle = gl; g.fillRect(-V.hw, -V.hh, V.hw * 2, V.hh * 2); g.globalAlpha = 1;
    const cols = ['#4a1510', '#9c2c10', '#d9611a', '#f5a53a', '#ffe2a0']; for (let L = 0; L < 5; L++) { const tex = brushTex(cols[L], 11 + L, 0.75), n = 6 + L * 2; for (let i = 0; i <= n; i++) { const ph = i * 2.39 + L * 1.7, x = lerp(-V.hw - 40, V.hw + 40, (i + 0.5 * (L % 2)) / n) + Math.sin(ph * 3) * 50, life = (t * (0.34 + 0.12 * Math.sin(ph)) + ph) % 1, h = rise * (1.05 - L * 0.19) * (0.55 + 0.45 * Math.sin(ph * 5) * Math.sin(ph * 5)) + 30, sw = 46 + 30 * Math.sin(ph * 2), P = (u) => [x + Math.sin(u * 4.6 + t * 3.1 + ph) * sw * u + Math.sin(t * 0.8) * 50 * u * u, V.hh + 50 - u * h * (0.86 + 0.2 * Math.sin(t * 5 + ph))]; lay(g, tex, P, (290 - L * 46) * (V.port ? 0.7 : 1), 0, 1, 14, -0.0 + 0.5); if (L > 1) lay(g, tex, (u) => { const q = P(0.7 + u * 0.35); return [q[0] + Math.sin(ph + life * 5) * 22, q[1] - life * 130]; }, 34 * (1 - life), 0, 1, 7, 1); } }
    for (const p of PET) { const y = V.hh - (((p.y + 1) / 2 + t * 0.22 * p.v) % 1) * V.hh * 2.1, x = p.x * V.hw + Math.sin(t * 2 + p.p) * 30; g.fillStyle = p.p > 3 ? '#ffd48a' : '#f4f1ea'; g.globalAlpha = 0.85; g.beginPath(); g.arc(x, y, 1.6 * p.z + 0.8, 0, TAU); g.fill(); } g.globalAlpha = 1; } },
  sotetsu: { sky: ['#f7e3de', '#d9a9a6'], tint: '#7d1016', kan: '月', draw(g, t, V, k) {
    const r = 330 * (0.9 + 0.1 * k), cut = clamp(k - 1, 0, 1); for (const s of cut > 0 ? [-1, 1] : [0]) { g.save(); if (s) { g.translate(0, -60); g.rotate(-0.24); g.translate(s * out(cut) * 70, s * out(cut) * 13); g.beginPath(); g.rect(-900, s < 0 ? -900 : 0, 1800, 900); g.clip(); g.rotate(0.24); g.translate(0, 60); } g.fillStyle = '#b81b1f'; g.beginPath(); g.arc(0, -60, r, 0, TAU); g.fill(); g.save(); g.beginPath(); g.arc(0, -60, r - 2, 0, TAU); g.clip(); for (let i = 0; i < 6; i++) { g.globalAlpha = 0.34; lay(g, brushTex(i % 3 ? '#7d1016' : '#d8483a', 31 + i, 0.8), (w) => [-r * 1.05 + r * 2.1 * w, -60 - r * 0.8 + i * r * 0.33 + Math.sin(w * 3 + i) * 22], 130, 0, 1, 36, 0.2); } g.restore(); g.globalAlpha = 1; g.restore(); }
    // the wave: seven loaded strokes that climb and curl
    const tx = brushTex(INK, 3, 0.75), tw = brushTex(PAPER, 4, 1.0); for (let i = 0; i < 5; i++) { const d = i / 5, u = clamp(k * 1.5 - d * 0.35, 0, 1), X = -V.hw - 60, W = V.hw * 2 + 120, rise = (120 + 330 * (1 - d)) * out(k), P = (v) => [X + W * v, V.hh - 40 + d * 60 - rise * Math.pow(Math.sin(Math.PI * clamp(v * 1.06, 0, 1)), 1.5) * (0.75 + 0.25 * Math.sin(t * 1.4 + i)) + Math.sin(v * 9 + t * 2.4 + i) * 16]; lay(g, tx, P, 150 - d * 30, 0, out(u), 34, 0.1); if (i % 2 === 0) lay(g, tw, (v) => { const p = P(v); return [p[0], p[1] - 40]; }, 34, 0.08, out(u) * 0.94, 34, 0.6); }
  } },
};
// the colours each master's paintings dip a brush in (which of the eight strokes, 0 to 7) and the splashes they throw.
// Nothing else is prepared: a brush nobody lays down is memory a phone needs. test.mjs holds these lists to the scenes.
const DIPS = { all: [[INK, '1567'], [RED, '67'], [PAPER, '56'], ['#fffaf0', '02']], gonroku: [['#4d6b2c', '7'], ['#a9bd7c', '13'], ['#5d0a0d', '12']], ono: [['#a54a12', '7'], ['#e29a3a', '13'], [INK, '2'], ['#5d0a0d', '12']], shizu: [['#8e1f1a', '7'], ['#c9d3d6', '13'], [INK, '2']],
  hyoe: [['#e07a1c', '7'], ['#4b556b', '13'], ['#6b7894', '02'], ['#5d0a0d', '12'], ['#4a1510', '7'], ['#9c2c10', '4'], ['#d9611a', '5'], ['#f5a53a', '6'], ['#ffe2a0', '7'], ['#d9a566', '13']], sotetsu: [['#7d1016', '745'], ['#d9a9a6', '13'], ['#d8483a', '67'], [PAPER, '4']] };
const THROWS = { all: [[INK, 2], [INK, 1], [INK, 3], [INK, 4], [RED, 5]], ono: [[RED, 2]], shizu: [[RED, 1], [RED, 2], [RED, 3]] };
const ATTACK = { gonroku: ['cut', 'flurry'], ono: ['lunge', 'sweep'], shizu: ['flurry', 'rthrust'], hyoe: ['overhead', 'sweep'], sotetsu: ['rthrust', 'cut2'] };

// how each master's exchange is cut: seconds a picture is held. Sotetsu has none; he only stands there.
const EDIT = { gonroku: [0.9, 0.85], ono: [0.35, 0.35, 1.05], shizu: [0.4, 0.4, 0.95], hyoe: [1.75], sotetsu: [] };
export class Cine {
  constructor(cast) { this.cast = cast; this.on = null; this.beat = null; }
  // before it is needed: fetch and wet the close-up drawings
  warm(boss) { if (!IMG[boss]) return; if (!this.cast.has('x_' + boss, 'fall')) this.cast.pack(boss).warm('fall'); for (const k in ARMS) if (ARMS[k].from === boss && ARMS[k].fig) { this.cast.pack('x_' + ARMS[k].fig).warm('guardidle'); this.cast.pack(ARMS[k].fig).warm('guardidle'); } const a = this.cast.pack('x_ren'), b = this.cast.pack('x_' + boss); for (const k of ['runsword', 'dash', 'heavy', 'counter', 'guardin', 'sheathe']) a.warm(k); for (const k of ['shift', 'fall', ...ATTACK[boss]]) b.warm(k); const T = this.todo = []; for (let m = 0; m < 8; m++) T.push(() => brushMask(m)); if (boss === 'gonroku') T.push(culm);
    for (const [c, ms] of [...DIPS[boss], ...DIPS.all]) for (const m of ms) T.push(() => brushTex(c, m & 3, m > 3 ? 0.8 : 0.6)); for (const [c, s] of [...THROWS.all, ...(THROWS[boss] || [])]) T.push(() => splat(c, s)); }
  idle() { if (this.todo && this.todo.length) this.todo.shift()(); } // one small job a frame, while the duel is still being announced
  start(kind, boss) { if (kind === 'gift') { const A = ARMS[boss]; if (A && A.from) this.on = { kind, boss: A.from, arm: boss, t: 0, n: 0, T: 5.4 }; return; } if (!IMG[boss]) return; this.on = { kind, boss, t: 0, n: 0, T: kind === 'shift' ? 6.4 : kind === 'ran' ? 6.2 : 6.6 }; }
  // who must be on the paper when the picture opens. A scene holds its breath on the last frame of the fight until they are dry (never longer than 0.6 s)
  cast0(o) { return o.kind === 'gift' ? [[ARMS[o.arm].fig, 'guardidle']] : o.kind === 'shift' ? [[o.boss, 'shift']] : o.kind === 'ran' ? [[o.boss, 'fall'], ['ren', 'run']] : [[o.boss, ATTACK[o.boss][0]], ['ren', 'guardin']]; }
  dry(o) { let all = true; for (const [who, n] of this.cast0(o)) { let one = false; for (const w of ['x_' + who, who]) if (this.cast.ready(w) && this.cast.has(w, n)) { const c = this.cast.get(w, n); if (c && c.st === 3) one = true; } if (!one) all = false; } return all; }
  // the chapter is over, or the run is: let go of everything that was painted for it
  drop(all) { this.on = null; this.todo = null; dropBrushes(all); const wash = (c) => { c.width = c.height = 0; }; if (this.sheet) wash(this.sheet.k); this.sheet = null; for (const k in this.flats || {}) wash(this.flats[k]); this.flats = null; }
  ask() { if (this.on && this.on.t > 0.4) this.on.note = this.on.t; } // a key was pressed: say how to go on
  skip() { if (this.on && this.on.t > 0.5) this.on.t = Math.max(this.on.t, this.on.T - 0.45); }
  get active() { return !!this.on; }
  // the pose `n` of a figure, `s` screen units to a body unit
  fig(g, who, n, t, x, y, s, face, alone) { if (!alone) s *= sizeOf(who); // two people in one picture stand at their true heights
    for (const w of ['x_' + who, who]) { if (!this.cast.ready(w) || !this.cast.has(w, n)) continue; const c = this.cast.get(w, n); if (!c || c.st !== 3) continue; drawFrame(g, c, t < 0 ? 0 : frameAt(c, t), x, y, face, 1, s); return true; } return false;
  }
  dur(who, n) { const c = this.cast.get('x_' + who, n) || this.cast.get(who, n); return c ? c.dur : 1; }
  hit(name) { if (this.beat) this.beat(name); }
  at(t0, name) { const o = this.on; if (o.t >= t0 && o.pt < t0) this.hit(name); }
  // one painted sheet per scene, kept; a scene zooms about its middle, so the sheet has a little to spare
  sky(g, V, c, dark) { const key = c.join() + V.hw + V.hh; if (!this.sheet || this.sheet.key !== key) { const u = Math.min(1, 900 / V.hh), k = makeCanvas((V.hw * 2 + 18) * u, (V.hh * 2 + 18) * u), q = k.getContext('2d'); q.setTransform(u, 0, 0, u, k.width / 2, k.height / 2); this.paintSky(q, V, c, dark); this.sheet = { key, k }; } g.globalAlpha = 1; g.drawImage(this.sheet.k, -V.hw - 9, -V.hh - 9, V.hw * 2 + 18, V.hh * 2 + 18); }
  flat(g, V, c) { const key = c + V.hw + V.hh, F = this.flats || (this.flats = {}); if (!F[key]) { const k = makeCanvas(V.hw + 9, V.hh + 9), q = k.getContext('2d'); q.setTransform(0.5, 0, 0, 0.5, k.width / 2, k.height / 2); q.fillStyle = c; q.fillRect(-V.hw - 9, -V.hh - 9, V.hw * 2 + 18, V.hh * 2 + 18); this.tooth(q, V); F[key] = k; } g.drawImage(F[key], -V.hw - 9, -V.hh - 9, V.hw * 2 + 18, V.hh * 2 + 18); }
  paintSky(g, V, c, dark) { const s = g.createLinearGradient(0, -V.hh, 0, V.hh); s.addColorStop(0, c[1]); s.addColorStop(0.62, c[0]); s.addColorStop(1, dark ? '#0f131c' : PAPER); g.globalAlpha = 1; g.fillStyle = s; g.fillRect(-V.hw - 9, -V.hh - 9, V.hw * 2 + 18, V.hh * 2 + 18);
    // broad wet washes, dragged once across, and the tooth of the paper
    for (let i = 0; i < 5; i++) { g.globalAlpha = 0.3 - i * 0.03; lay(g, brushTex(i % 2 ? (dark ? '#6b7894' : '#fffaf0') : c[1], 21 + i, 0.55), (w) => [(i % 2 ? -1 : 1) * (V.hw * 1.25 - V.hw * 2.5 * w), -V.hh * 0.86 + i * V.hh * 0.27 + Math.sin(w * 4 + i) * 26], 250 - i * 14, 0, 1, 70, 0.12); } g.globalAlpha = 1; this.tooth(g, V); }
  tooth(g, V) { if (!this.grain) { const c = makeCanvas(256, 256), q = c.getContext('2d'), D = q.createImageData(256, 256), R = rng(5); for (let i = 0; i < D.data.length; i += 4) { const v = 206 + R() * 49; D.data[i] = v; D.data[i + 1] = v - 3; D.data[i + 2] = v - 9; D.data[i + 3] = 255; } q.putImageData(D, 0, 0); q.globalAlpha = 0.5; q.strokeStyle = '#b9ad98'; for (let i = 0; i < 46; i++) { const x = R() * 256, y = R() * 256; q.lineWidth = 0.5; q.beginPath(); q.moveTo(x, y); q.quadraticCurveTo(x + R() * 20, y + R() * 14 - 7, x + 14 + R() * 26, y + R() * 18 - 9); q.stroke(); } this.grain = c; } g.globalCompositeOperation = 'multiply'; g.globalAlpha = 0.75; g.fillStyle = g.createPattern(this.grain, 'repeat'); g.fillRect(-V.hw - 9, -V.hh - 9, V.hw * 2 + 18, V.hh * 2 + 18); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; }
  kanji(g, V, ch, x, y, s, u, col) { // written with a loaded brush: the ink arrives top to bottom
    g.save(); g.beginPath(); g.rect(x - s, y - s * 0.6, s * 2, s * 1.25 * ch.length * clamp(u, 0, 1)); g.clip(); g.fillStyle = col; g.font = `900 ${s}px ${JP}`; g.textAlign = 'center'; g.textBaseline = 'middle'; for (let i = 0; i < ch.length; i++) g.fillText(ch[i], x, y + i * s * 1.04); g.restore();
  }
  // returns true while the scene owns the screen
  draw(g, dt, view) {
    const o = this.on; if (!o) return false; if (o.t === 0 && (o.wait || 0) < 0.6 && !this.dry(o)) { o.wait = (o.wait || 0) + dt; return true; } o.pt = o.t; o.t += dt; if (o.t >= o.T) { this.on = null; return false; }
    const { W, H } = view, port = W / H < 1.1, u = port ? W / 620 : H / 900, V = { hw: W / 2 / u, hh: H / 2 / u, u, port, labels: view.labels || {} };
    g.setTransform(u, 0, 0, u, W / 2, H / 2); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.lineCap = 'round';
    (o.kind === 'gift' ? this.gift : o.kind === 'shift' ? this.shift : o.kind === 'ran' ? this.ran : this.fall).call(this, g, o, V, view.reduced);
    // the bars of a film, and the ink that closes the scene
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.fillStyle = '#0d0b09'; const b = H * (port ? 0.13 : 0.085) * out(o.t * 4); g.fillRect(0, 0, W, b); g.fillRect(0, H - b, W, b);
    if (o.note != null && o.t - o.note < 2 && view.skip) { g.globalAlpha = 0.75 * clamp((2 - (o.t - o.note)) * 2, 0, 1); g.fillStyle = PAPER; g.font = `italic ${Math.round(Math.max(13, 17 * u))}px Georgia,serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(view.skip, W / 2, H - b / 2); g.globalAlpha = 1; }
    const f = E(o.T - 0.42, o.T, o.t); if (f > 0) { g.globalAlpha = f; g.fillStyle = PAPER; g.fillRect(0, 0, W, H); g.globalAlpha = 1; } return true;
  }
  // ---------- what he hands over ----------
  gift(g, o, V) {
    const t = o.t, A = ARMS[o.arm], I = IMG[o.boss]; this.at(0.001, 'stroke'); this.at(0.9, 'sheathe'); this.sky(g, V, I.dark ? ['#e9dcc6', '#d9a566'] : [PAPER, I.sky[1]]); const px = V.port ? 0 : -V.hw * 0.42, fy = V.port ? 170 : 400, sc = V.port ? 3.7 : 5;
    lay(g, brushTex(I.tint, 7, 0.8), (v) => { const a = lerp(2.3, 7.6, v), r = V.port ? 235 : 330; return [px + Math.cos(a) * r, fy - 320 * (sc / 5) + Math.sin(a) * r * 0.92]; }, 120, 0, out(t / 0.8), 60, 0.4);
    lay(g, brushTex(INK, 1, 0.6), (w) => [px - 420 + 840 * w, fy + 10], 60, 0, out((t - 0.2) / 0.6), 24, 0.3); this.fig(g, A.fig, 'guardidle', t * 0.8, px, fy, sc, 1);
    const tx = V.port ? 0 : V.hw * 0.4, ty = V.port ? 300 : -130; if (!V.port) this.kanji(g, V, A.jp, V.hw - 130, -V.hh * 0.45, 130, (t - 0.4) / 0.8, INK);
    g.textAlign = 'center'; g.fillStyle = INK; g.globalAlpha = E(0.6, 1.1, t); g.font = `italic ${V.port ? 44 : 58}px Georgia,serif`; g.fillText(A.name, tx, ty); g.globalAlpha = E(1.1, 1.6, t); g.font = `italic ${V.port ? 25 : 27}px Georgia,serif`; const words = A.note.split('. ').map((x) => x.replace(/\.$/, '') + '.'); words.forEach((x, i) => { let y = ty + 58 + i * 40, line = ''; void y; line = x; g.fillText(line, tx, ty + 58 + i * 40, V.hw * (V.port ? 1.8 : 0.95)); });
    g.globalAlpha = E(1.5, 2, t); g.fillStyle = RED; g.fillText(V.labels.swap === 'Change' ? 'Tap Change to swap weapons' : `${V.labels.swap || 'C'}: change what you carry`, tx, ty + 58 + words.length * 40 + 34); g.globalAlpha = 1;
  }
  // ---------- one: the master changes stance ----------
  shift(g, o, V, calm) {
    const t = o.t, I = IMG[o.boss], B = o.boss, K = B === 'hyoe' ? 0.92 : 1; this.at(0.001, 'slam'); 
    if (t < 1.95 || calm && t < 3.7) { // he rises, larger than the screen
      const u = t / 1.95, z = calm ? 1 : 1 + 0.09 * u; this.sky(g, V, I.sky, I.dark); g.save(); g.scale(z, z); this.at(0.16, 'stroke');
      const bw = V.port ? 300 : 380; lay(g, brushTex(I.dark ? '#e07a1c' : I.tint, 7, 0.8), (v) => { const a = lerp(2.5, 7.9, v); return [Math.cos(a) * bw * 1.05 + 20, Math.sin(a) * bw * 0.92 - 10]; }, 150, 0, out((t - 0.12) / 0.7), 60, 0.35);
      if (t > 0.5) throwInk(g, INK, 2, V.port ? -60 : -230, 170, 620, (t - 0.5) / 0.35, 0.4);
      const kx = V.port ? -V.hw + 104 : V.hw - 200, ks = V.port ? 120 : I.kan.length > 1 ? 200 : 280; this.kanji(g, V, I.kan, kx, V.port ? -V.hh + 300 : -170, ks, (t - 0.45) / 0.6, I.dark ? '#ffe0a8' : INK);
      this.fig(g, B, 'shift', 0.1 + t * 0.62, V.port ? 20 : -30, 420 + 30 * u, (V.port ? 5.0 : 6.1) * K, -1, 1); g.restore();
      const nm = BOSSES[B] && BOSSES[B].name; if (nm && t > 0.8) { g.globalAlpha = E(0.8, 1.2, t); g.fillStyle = I.dark ? PAPER : INK; g.font = 'italic 34px Georgia,serif'; g.textAlign = 'center'; g.fillText(nm, V.port ? 0 : V.hw - 220, V.port ? V.hh * 0.68 : 262); g.globalAlpha = 1; }
      if (t < 0.16 && !calm) { g.globalAlpha = 1 - t / 0.16; g.fillStyle = INK; g.fillRect(-V.hw, -V.hh, V.hw * 2, V.hh * 2); g.globalAlpha = 1; } return;
    }
    if (t < 3.7 && !EDIT[B].length) { // he does not fight at all: two people on bare paper, no sound, one petal going by
      const q = (t - 1.95) / 1.75, sc = V.port ? 2.1 : 3, gy = 250, x0 = V.port ? 170 : 420; this.flat(g, V, PAPER); lay(g, brushTex(INK, 1, 0.55), (w) => [-V.hw * 1.1 + V.hw * 2.2 * w, gy + 8 + Math.sin(w * 5) * 4], 34, 0, 1, 24, 0.2);
      this.fig(g, B, 'guard', 9, x0, gy, sc, -1); this.fig(g, 'ren', 'guardidle', t, -x0, gy, sc, 1);
      g.save(); g.translate(lerp(V.hw * 0.7, -V.hw * 0.6, q), -120 + 170 * q + 26 * Math.sin(q * 9)); g.rotate(q * 7); g.fillStyle = '#d98a9c'; g.beginPath(); g.ellipse(0, 0, 11, 5 + 4 * Math.abs(Math.cos(q * 12)), 0, 0, TAU); g.fill(); g.restore(); return;
    }
    if (t < 3.7) { // the exchange: each cut a single held drawing in motion, and each master cut to his own time
      const L = EDIT[B]; let n = 0, s0 = 1.95; while (n < L.length - 1 && t >= s0 + L[n]) s0 += L[n++]; const one = B === 'shizu' || L.length < 3, i = L.length === 1 ? 0 : n % 3, v = clamp((t - s0) / L[n], 0, 1), e = out(v * 1.15), light = one ? B === 'shizu' : i === 1, bg = light ? PAPER : '#a81418', dir = i % 2 ? -1 : 1, last = n === L.length - 1; this.at(s0 + 0.01, 'clash');
      this.flat(g, V, bg); g.save(); g.rotate([-0.12, 0.09, -0.05][i]); const z = 1.12 + 0.1 * e; g.scale(z, z);
      const sp = V.hw * 2.6; for (let j = 0; j < 9; j++) { const y = -V.hh * 1.1 + j * V.hh * 0.27 + 20 * Math.sin(j * 3.1); lay(g, brushTex(light ? INK : '#5d0a0d', 1 + (j % 2), 0.7), (w) => [dir * (-sp / 2 + sp * w), y], 20 + 110 * Math.pow((j * 0.618) % 1, 2), clamp(e * 1.2 - 0.95 - j * 0.02, 0, 1), clamp(e * 1.7 - j * 0.03, 0, 1), 48, 0.85); }
      const gap = V.port ? 120 : 190, sc = V.port ? 3.4 : 4.5, rn = ['heavy', 'dash', 'counter'][i], bn = [ATTACK[B][0], ATTACK[B][1], ATTACK[B][0]][i];
      this.fig(g, B, bn, this.dur(B, bn) * (0.3 + 0.34 * v), dir * (gap + 30 * (1 - e)), 330, sc, -dir); this.fig(g, 'ren', rn, this.dur('ren', rn) * (0.3 + 0.36 * v), -dir * (gap + 60 * (1 - e)), 330, sc, dir);
      const A = (w) => { const a = lerp(i === 1 ? 0.5 : -2.4, i === 1 ? -2.6 : 0.7, w), r = V.port ? 260 : 390; return [dir * (-gap * 0.8 + Math.cos(a) * r), 40 + Math.sin(a) * r * 0.9]; }; lay(g, brushTex(light ? INK : PAPER, 5, 0.9), A, 120, clamp(v * 1.6 - 0.75, 0, 1), out(v * 3), 44, 0.8);
      if (v > 0.12) throwInk(g, light ? RED : INK, 1 + i, dir * 10, -30, 520, (v - 0.12) / 0.25, i * 2); g.restore();
      if (!calm && last && t - s0 < 0.06) { g.globalCompositeOperation = 'difference'; g.fillStyle = '#fff'; g.fillRect(-V.hw, -V.hh, V.hw * 2, V.hh * 2); g.globalCompositeOperation = 'source-over'; } return;
    }
    // the whole sky answers him, and one small man stands in front of it with the wind
    const v = (t - 3.7) / 2.7, k = calm ? 1 : clamp(v * 1.7, 0, 1); this.at(3.71, 'grand'); this.at(4.75, 'gale'); this.sky(g, V, I.sky, I.dark); g.save(); const z = calm ? 1.04 : 1.16 - 0.12 * out(v * 1.4); g.scale(z, z); I.draw(g, calm ? 3.7 + (t - 3.7) * 0.12 : t, V, k); // (calm: a still painting that breathes, no flight and no fall)
    const x0 = V.port ? 150 : V.hw * 0.42, gy = V.hh * (V.port ? 0.6 : 0.74), sc = V.port ? 1.7 : 2.0; g.fillStyle = INK; lay(g, brushTex(INK, 1, 0.55), (w) => [-V.hw * 1.2 + V.hw * 2.4 * w, gy + 8 + Math.sin(w * 5) * 5], 46, 0, 1, 24, 0.1);
    this.fig(g, B, 'shift', 0.95 + v * 0.3, x0, gy, sc, -1); this.fig(g, 'ren', t < 4.75 ? 'guardin' : 'heavy', t < 4.75 ? t - 3.7 : (t - 4.75) * 0.8 + 0.1, -x0, gy, sc, 1);
    if (t > 4.75) { const w = (t - 4.75) / 1.1, ax = -x0 + 30, ay = gy - 60 * sc; for (let j = 0; j < 9; j++) { const tex = brushTex(j % 4 === 1 ? RED : j % 4 === 3 ? PAPER : INK, 1 + (j % 3), 0.85), d = j / 9, R0 = 0.55 + d * 0.75, f = clamp(w * 1.35 - j * 0.045, 0, 1), P = (q) => { const e = q * q * (3 - 2 * q), hx = lerp(ax - 150 * (1 - q) * d, x0 + 60 - d * 110, e), lift = Math.sin(Math.PI * Math.pow(q, 0.82)) * V.hh * 0.95 * R0; return [hx + Math.sin(q * 7 + j) * 12, ay - lift + q * q * 60 + (j - 4) * 7 * (1 - q)]; }; lay(g, tex, P, (120 - j * 7) * (V.port ? 0.7 : 1), clamp(f * 1.35 - 1, 0, 1), out(f), 54, 0.94); } if (w > 0.55) { throwInk(g, INK, 4, x0 + 10, gy - 70, 640, (w - 0.55) / 0.3, 1.1); throwInk(g, RED, 5, x0 - 20, gy - 90, 420, (w - 0.62) / 0.3, 2); } }
    g.restore();
  }
  // ---------- the last lesson: he was never beaten, he was only obeyed ----------
  ran(g, o, V) {
    const t = o.t, I = IMG[o.boss], gy = V.hh * (V.port ? 0.44 : 0.56), sc = V.port ? 1.8 : 2.4; this.at(0.001, 'hush'); this.sky(g, V, I.sky, 0); g.save(); const z = 1.1 - 0.012 * t; g.scale(z, z);
    g.globalAlpha = E(0, 1.2, t); g.fillStyle = '#b81b1f'; g.beginPath(); g.arc(V.port ? 60 : V.hw * 0.34, -60, V.port ? 210 : 290, 0, TAU); g.fill(); g.globalAlpha = 1;
    lay(g, brushTex(INK, 1, 0.55), (w) => [-V.hw * 1.2 + V.hw * 2.4 * w, gy + 8 + Math.sin(w * 5) * 5], 46, 0, 1, 24, 0.1);
    // he kneels under the red moon, small and straight; the boy goes out of the picture the way he did that night
    this.fig(g, o.boss, 'fall', Math.max(0, t - 1.6) * 0.62, V.port ? 60 : V.hw * 0.34, gy, sc, -1);
    const rx = (V.port ? -20 : -V.hw * 0.06) - t * (V.port ? 120 : 190); if (rx > -V.hw - 220) this.fig(g, 'ren', 'run', (t * 1.05) % this.dur('ren', 'run'), rx, gy, sc, -1);
    for (let i = 0; i < 9; i++) { const p = PET[i * 3], q = ((p.x + 1) / 2 + t * 0.09 * p.v) % 1; g.fillStyle = '#d98a9c'; g.save(); g.translate(V.hw * (1.1 - 2.2 * q), p.y * V.hh * 0.7 + 60 * q + 18 * Math.sin(t * 1.6 + p.p)); g.rotate(p.p + t * 1.4); g.beginPath(); g.ellipse(0, 0, 8 * p.z, 3 + 3 * Math.abs(Math.cos(t * 2 + p.p)), 0, 0, TAU); g.fill(); g.restore(); }
    g.restore();
  }
  // ---------- two: the last cut ----------
  fall(g, o, V, calm) {
    const t = o.t, I = IMG[o.boss], B = o.boss, gy = V.hh * (V.port ? 0.5 : 0.6), x0 = V.port ? 150 : 380, sc = V.port ? 1.8 : 2.3; this.at(0.001, 'hush'); this.at(1.5, 'cut'); this.at(2.9, 'break'); this.at(5.2, 'sheathe');
    if (t < 4.1) { // two people, a line of ground, and no sound
      const done = t > 1.5, br = clamp((t - 2.9) / 1.2, 0, 1), z = calm ? 1 : 1 + 0.035 * t + (done ? 0.03 : 0); this.sky(g, V, I.sky, I.dark); g.save(); g.scale(z, z); if (calm) I.draw(g, 1.5 + t * 0.12, V, 1); else I.draw(g, done && t < 2.9 ? 1.5 + (t - 1.5) * 0.02 : t < 1.5 ? t * 0.35 : 1.53 + (t - 2.9), V, done ? 1 + br : 0.85 + t * 0.1); 
      lay(g, brushTex(INK, 1, 0.55), (w) => [-V.hw * 1.2 + V.hw * 2.4 * w, gy + 8 + Math.sin(w * 5) * 5], 46, 0, 1, 24, 0.1); const u = clamp((t - 1.5) / 0.16, 0, 1); if (t > 2.9) throwInk(g, INK, 1, 250, gy - 170, 380, (t - 2.9) / 0.22, 0.5);
      this.fig(g, B, done && t > 2.9 ? 'fall' : ATTACK[B][0], done && t > 2.9 ? (t - 2.9) * 0.55 : 0.12, 60, gy, sc, -1);
      if (!done) this.fig(g, 'ren', 'guardin', t, -x0, gy, sc, 1); else if (u >= 1) this.fig(g, 'ren', 'dash', this.dur('ren', 'dash') * lerp(0.62, 0.9, clamp((t - 1.66) / 2, 0, 1)), 60 + x0, gy, sc, 1);
      if (done) { const e = clamp((t - 1.5) / 0.2, 0, 1), P = (w) => [-V.hw * 1.15 + V.hw * 2.3 * w, gy - 120 * sc / 2 + 70 - 150 * w + 34 * Math.sin(w * 3)]; lay(g, brushTex(INK, 1, 0.7), P, 96, clamp((t - 3) * 0.9, 0, 1), e, 60, 0.7); lay(g, brushTex(RED, 2, 0.8), (w) => { const p = P(w); return [p[0], p[1] + 30]; }, 46, clamp((t - 2.9) * 0.9, 0, 1), clamp(e * 1.1 - 0.1, 0, 1), 60, 0.8); }
      g.restore();
      if (done && t < 1.62 && !calm) { g.globalCompositeOperation = 'difference'; g.fillStyle = '#fff'; g.fillRect(-V.hw, -V.hh, V.hw * 2, V.hh * 2); g.globalCompositeOperation = 'source-over'; } return;
    }
    // he puts the sword away; behind him, everything he was afraid of settles as ink
    const v = (t - 4.1) / 2.5; this.sky(g, V, I.dark ? ['#e9dcc6', '#d9a566'] : [PAPER, I.sky[1]]); g.save(); const z = calm ? 1.04 : 1.02 + 0.05 * v; g.scale(z, z); throwInk(g, INK, 3, V.port ? 60 : 260, -60, V.port ? 760 : 1050, 0.55 + v, 0.2);
    lay(g, brushTex(INK, 1, 0.7), (w) => [V.hw * 1.1 - V.hw * 2.2 * w, V.hh * 0.5 + Math.sin(w * 4) * 30], 130, 0, out(v * 2.2), 40, 0.3); this.fig(g, 'ren', 'sheathe', v * this.dur('ren', 'sheathe') * 1.15, V.port ? -10 : -80, 440, V.port ? 4.9 : 5.8, 1); g.restore();
  }
}
