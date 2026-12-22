// Kite Bay: every building, sign, crane and lantern. All drawn in code. Each district has its own silhouette:
//   SKYWAY      offices and glass towers shoulder to shoulder, seen from the fourth floor
//   LANTERN ROW low, narrow, crowded: shopfronts, upright signs, paper lanterns over the street
//   THE DOCKS   wide and dark: sheds, container stacks, gantry cranes, black water
//   KITE BRIDGE nothing but cables, water and the whole skyline
//   THE COIL    a ramp wound round one lit drum tower
import * as THREE from 'three';
import { paths, main, branches, sample, LAP_LENGTH, LOOKOUT, BLOCKS } from '../track/circuit.js';
import { SLOGANS, TOKYO_SIGNS } from '../config.js';
import { mulberry } from '../sim.js';
import { box, mat, beam, cyl, rgb, panel, block, quad } from './batch.js';
import { inWater } from './track3d.js';

// ---------------------------------------------------------------- one atlas for everything lit
const AW = 2048, AH = 2048;
const JP_SYS = '"Hiragino Sans", "Yu Gothic", "Noto Sans CJK JP", sans-serif', JP_WEB = '"Noto Sans JP", ' + JP_SYS, EN = 'Rajdhani, "Chakra Petch", "Arial Narrow", sans-serif';
export function createAtlas(quiet = false) {
  const JP = quiet ? JP_SYS : JP_WEB; // the home backdrop letters its tiny signs with the phone's own type, not a 650 KB download
  const c = document.createElement('canvas'); c.width = AW; c.height = AH;
  const g = c.getContext('2d'), uv = {}, r = mulberry(11);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  const cells = [];
  let px = 0, py = 0, rowH = 0;
  const cell = (name, w, h, draw) => {
    if (px + w > AW) { px = 0; py += rowH + 4; rowH = 0; }
    cells.push([px, py, w, h, draw]); uv[name] = [(px + 1) / AW, 1 - (py + h - 1) / AH, (px + w - 1) / AW, 1 - (py + 1) / AH];
    px += w + 4; rowH = Math.max(rowH, h);
  };
  const bg = (w, h, f) => { g.fillStyle = f; g.fillRect(0, 0, w, h); };
  const txt = (s, x, y, size, color, o = {}) => { g.font = `${o.w || 700} ${size}px ${o.jp ? JP : EN}`; g.textAlign = o.a || 'center'; g.textBaseline = 'middle'; g.fillStyle = color; if (o.max) while (g.measureText(s).width > o.max && size > 10) { size -= 2; g.font = `${o.w || 700} ${size}px ${o.jp ? JP : EN}`; } g.fillText(s, x, y); };

  for (const d of [1, -1]) cell(d > 0 ? 'chevR' : 'chevL', 128, 100, (w, h) => {
    bg(w, h, '#0c0c0e'); g.save(); if (d < 0) { g.translate(w, 0); g.scale(-1, 1); }
    g.fillStyle = '#ffd21a'; for (const x of [14, 62]) { g.beginPath(); g.moveTo(x, 12); g.lineTo(x + 24, 12); g.lineTo(x + 50, h / 2); g.lineTo(x + 24, h - 12); g.lineTo(x, h - 12); g.lineTo(x + 26, h / 2); g.fill(); } g.restore();
  });
  cell('split', 128, 136, (w, h) => { bg(w, h, '#ffd21a'); g.strokeStyle = '#0c0c0e'; g.lineWidth = 15; g.beginPath(); g.moveTo(64, 120); g.lineTo(64, 74); g.moveTo(64, 78); g.lineTo(26, 30); g.moveTo(64, 78); g.lineTo(102, 30); g.stroke(); });
  cell('start', 1000, 88, (w, h) => { bg(w, h, '#0a0a0c'); g.fillStyle = '#f2efe6'; for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++) if ((i + j) % 2) { g.fillRect(i * 22, j * 22, 22, 22); g.fillRect(w - 132 + i * 22, j * 22, 22, 22); } txt('KITE BAY LOOP', w / 2, h / 2 + 4, 74, '#ffd21a', { max: 640 }); });
  const road = (name, en, jp, arrow, colr = '#0b5a3c') => cell(name, 512, 174, (w, h) => {
    bg(w, h, colr); g.strokeStyle = '#eef6f0'; g.lineWidth = 6; g.strokeRect(9, 9, w - 18, h - 18);
    const ax = 66; g.save(); g.translate(ax, h / 2); g.rotate(arrow); g.fillStyle = '#eef6f0'; g.beginPath(); g.moveTo(0, -48); g.lineTo(34, -8); g.lineTo(12, -8); g.lineTo(12, 46); g.lineTo(-12, 46); g.lineTo(-12, -8); g.lineTo(-34, -8); g.fill(); g.restore();
    txt(jp, 122, 56, 50, '#eef6f0', { jp: 1, a: 'left', max: 360 }); txt(en, 122, 122, 54, '#eef6f0', { a: 'left', max: 360 });
  });
  road('signLantern', 'LANTERN ROW', '提灯町', 0.7); road('signBridge', 'KITE BRIDGE', '凧大橋', 0.6); road('signCoil', 'THE COIL', '大渦', -0.7);
  road('signAlleyL', 'LANTERN ROW', '提灯町', -0.7); road('signAlleyR', 'NEEDLE ALLEY', '針小路 近道', 0.25, '#8a3d08');
  road('signCutL', 'HARBOUR ROAD', '埠頭', -0.2); road('signCutR', 'CONTAINER CUT', '貨物道 近道', 0.7, '#8a3d08');
  cell('underline', 700, 100, (w, h) => { bg(w, h, '#15120e'); txt('UNDERLINE', w * 0.36, h / 2 + 4, 76, '#ffc27a'); txt('地下線', w * 0.8, h / 2, 58, '#ffc27a', { jp: 1 }); });

  // upright shop signs: white boxes, amber, red, a little teal. Lit from inside, never neon soup
  const names = quiet ? ['喫茶', '銭湯', '居酒屋', '本屋', '食堂', '花屋', '写真館', '酒場', '宿', '茶'] : ['居酒屋', '喫茶', '焼鳥', '本屋', '食堂', '銭湯', '酒場', '写真館', '寿司', '時計'];
  const pal = [['#f5ecd9', '#b3141c'], ['#c4161f', '#fff3df'], ['#f2a531', '#26120a'], ['#f5ecd9', '#17243d'], ['#0f6f6a', '#f0fff8'], ['#f5ecd9', '#26120a'], ['#17325c', '#f5ecd9'], ['#c4161f', '#ffe2a8'], ['#f5ecd9', '#0f6f6a'], ['#f2a531', '#5a0d10']];
  names.forEach((n, i) => cell(`v${i}`, 92, 340, (w, h) => {
    const [a, b] = pal[i]; const q = g.createLinearGradient(0, 0, 0, h); q.addColorStop(0, a); q.addColorStop(1, a); bg(w, h, q); g.strokeStyle = b; g.lineWidth = 5; g.strokeRect(7, 7, w - 14, h - 14);
    const L = [...n], st = Math.min(84, (h - 40) / L.length); L.forEach((ch, k) => txt(ch, w / 2, h / 2 + (k - (L.length - 1) / 2) * st, Math.min(66, st * 0.84), b, { jp: 1, w: 900 }));
  }));
  // shopfronts
  for (let i = 0; i < 6; i++) cell(`shop${i}`, 400, 176, (w, h) => {
    const warm = ['#ffd9a0', '#ffe9c8', '#ffcf8a', '#e8f2ff', '#ffd9a0', '#ffe3b8'][i];
    bg(w, h, '#120d0b'); const q = g.createLinearGradient(0, 40, 0, h); q.addColorStop(0, warm); q.addColorStop(1, '#6b4322'); g.fillStyle = q; g.fillRect(10, 50, w - 20, h - 56);
    g.fillStyle = 'rgba(40,18,8,.75)';
    if (i % 3 === 0) { for (let k = 0; k < 9; k++) g.fillRect(16 + k * 42, 92 + r() * 26, 26, 64); for (let k = 0; k < 4; k++) { g.beginPath(); g.arc(60 + k * 92, 92, 11, 0, 7); g.fill(); g.fillRect(46 + k * 92, 102, 28, 60); } }
    else if (i % 3 === 1) { for (let y = 66; y < h - 20; y += 26) { g.fillRect(14, y + 18, w - 28, 4); for (let x = 18; x < w - 24; x += 11) { g.fillStyle = ['#a33', '#d9a441', '#2d5a6b', '#efe2c8', '#5a2b1a'][(r() * 5) | 0]; g.fillRect(x, y + 4 + r() * 5, 8, 13); } g.fillStyle = 'rgba(40,18,8,.8)'; } }
    else { g.fillRect(w * 0.56, 60, 6, h); g.fillRect(w * 0.28, 60, 4, h); g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(24, 62, 80, 90); g.fillStyle = 'rgba(40,18,8,.8)'; g.beginPath(); g.arc(250, 100, 13, 0, 7); g.fill(); g.fillRect(234, 112, 32, 60); }
    const b = ['#8f1219', '#16345c', '#a34a12', '#0d4f4b', '#5b1023', '#22314a'][i]; g.fillStyle = b; g.fillRect(4, 4, w - 8, 42);
    txt(['ラーメン 八番', '古本 月光', '居酒屋 凧', '深夜薬局', '焼鳥 とり平', '喫茶 夜'][i], w / 2, 26, 31, '#fff3df', { jp: 1, max: w - 30 });
    if (i % 2 === 0) { g.fillStyle = b; for (let k = 0; k < 6; k++) g.fillRect(120 + k * 28, 50, 25, 34); }
  });
  // billboards: the house lines, set like posters
  const lines = quiet ? TOKYO_SIGNS.slice(0, 8) : SLOGANS;
  const pb = [['#f4c20d', '#121212'], ['#101a33', '#f2efe6'], ['#c8102e', '#fff3df'], ['#efe9dc', '#121212'], ['#0e4f48', '#f4e7c4'], ['#121212', '#f4c20d'], ['#efe9dc', '#c8102e'], ['#27466f', '#fff3df']];
  lines.forEach((n, i) => cell(`b${i}`, 500, 250, (w, h) => {
    const [a, b] = pb[i % 8]; bg(w, h, a); g.fillStyle = b; g.globalAlpha = 0.14;
    if (i % 4 === 0) { g.beginPath(); g.arc(w * 0.82, h * 0.3, 120, 0, 7); g.fill(); } else if (i % 4 === 1) for (let k = 0; k < 9; k++) g.fillRect(0, 20 + k * 27, w, 8); else if (i % 4 === 2) { g.beginPath(); g.moveTo(w * 0.6, 0); g.lineTo(w, h * 0.5); g.lineTo(w * 0.6, h); g.lineTo(w * 0.36, h * 0.5); g.fill(); } else for (let k = 0; k < 14; k++) for (let j = 0; j < 7; j++) { g.beginPath(); g.arc(18 + k * 36, 18 + j * 36, 3 + k * 0.7, 0, 7); g.fill(); }
    g.globalAlpha = 1; const W = n.split(' '); if (W.length > 1 && !quiet) { const m = Math.ceil(W.length / 2); txt(W.slice(0, m).join(' '), 30, h * 0.36, 104, b, { a: 'left', max: w - 60 }); txt(W.slice(m).join(' '), 30, h * 0.72, 104, b, { a: 'left', max: w - 60 }); } else txt(n, w / 2, h / 2, 104, b, { max: w - 60, jp: quiet });
  }));
  cell('kite', 320, 320, (w, h) => { bg(w, h, '#0b1020'); g.translate(w / 2, h / 2); g.fillStyle = '#ffd21a'; g.beginPath(); g.moveTo(0, -130); g.lineTo(86, -20); g.lineTo(0, 120); g.lineTo(-86, -20); g.fill(); g.fillStyle = '#c8102e'; g.beginPath(); g.moveTo(0, -130); g.lineTo(86, -20); g.lineTo(0, -20); g.fill(); g.beginPath(); g.moveTo(0, 120); g.lineTo(-86, -20); g.lineTo(0, -20); g.fill(); });
  for (let i = 0; i < 3; i++) cell(`vend${i}`, 90, 150, (w, h) => { bg(w, h, ['#e9eef5', '#c8102e', '#f5ecd9'][i]); g.fillStyle = '#0d1a2a'; g.fillRect(9, 9, w - 18, 82); for (let y = 0; y < 3; y++) for (let x = 0; x < 6; x++) { g.fillStyle = ['#e33', '#fc3', '#3af', '#fff', '#3c8', '#f83'][(r() * 6) | 0]; g.fillRect(14 + x * 11, 15 + y * 26, 8, 19); } g.fillStyle = '#222'; g.fillRect(16, 104, 38, 22); });
  cell('arrowL', 100, 100, (w, h) => { bg(w, h, '#0c0c0e'); });
  const paint = () => { for (const [x, y, w, h, draw] of cells) { g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.translate(x, y); draw(w, h); g.restore(); } tex.needsUpdate = true; };
  paint();
  if (py + rowH > AH) console.warn('atlas overflow', py + rowH);
  // fonts may arrive after the first paint
  if (!quiet) document.fonts?.load?.('900 60px "Noto Sans JP"', '居酒屋').then(() => paint()).catch(() => {});
  document.fonts?.load?.('700 60px Rajdhani').then(() => paint()).catch(() => {});
  return { tex, uv, names: names.length, boards: lines.length };
}

// ---------------------------------------------------------------- placing things so nothing stands in a road
const HASH = 24, roadCells = new Map(), P = {};
paths.forEach((p) => {
  for (let i = 0; i <= p.n; i += 2) {
    const s = i * p.ds; if (p === main && s > 2560 && s < 3170) continue;     // under the hill
    const k = `${Math.floor(p.X[i] / HASH)},${Math.floor(p.Z[i] / HASH)}`; if (!roadCells.has(k)) roadCells.set(k, []);
    roadCells.get(k).push([p.X[i], p.Z[i], Math.max(p.WL[i], p.WR[i])]);
  }
});
function clearOfRoads(x, z, w, d, h, margin) {
  const c = Math.cos(h), s = Math.sin(h), R = Math.hypot(w, d) / 2 + 22, n = Math.ceil(R / HASH);
  const ci = Math.floor(x / HASH), cj = Math.floor(z / HASH);
  for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) {
    const L = roadCells.get(`${ci + i},${cj + j}`); if (!L) continue;
    for (const [rx, rz, rw] of L) {
      const dx = rx - x, dz = rz - z, u = Math.max(0, Math.abs(dx * c + dz * s) - w / 2), v = Math.max(0, Math.abs(-dx * s + dz * c) - d / 2);
      if (Math.hypot(u, v) < rw + margin) return false;
    }
  }
  return true;
}

export function buildCity(S, F, G, atlas, add, { detail = 1 } = {}) {
  const r = mulberry(2077), placed = [], lights = [];
  const free = (x, z, q) => { for (const p of placed) if (Math.hypot(p[0] - x, p[1] - z) < p[2] + q) return false; return true; };
  const tower = (x, z, w, d, hgt, h, style, glow, o = {}) => {
    const seed = r(), b = F.at(x, z);
    placed.push([x, z, (w + d) * 0.25 + 1]);
    if (o.plain || hgt < 30 || r() < 0.4) block(b, x, z, w, d, 0, hgt, h, seed, style, glow);
    else if (r() < 0.55) { const k = 0.55 + r() * 0.2; block(b, x, z, w, d, 0, hgt * k, h, seed, style, glow); block(b, x, z, w * 0.74, d * 0.74, hgt * k, hgt * (1 - k), h, seed, style, 0, 0); }
    else { block(b, x, z, w * 0.62, d, 0, hgt, h, seed, style, glow); const c = Math.cos(h), s = Math.sin(h), q = w * 0.36; block(b, x + c * q, z + s * q, w * 0.36, d * 0.8, 0, hgt * (0.6 + r() * 0.25), h, seed * 0.7, style, glow); }
    if (hgt > 70 && r() < 0.7) { lights.push([x, hgt + 7, z, 1]); beam(S.at(x, z), x, hgt, z, x, hgt + 7, z, 0.4, [0.05, 0.05, 0.06]); }
    if (hgt < 60 && detail > 0.7) { const sb = S.at(x, z); for (let k = 0; k < 2; k++) box(sb, mat(x + (r() - 0.5) * w * 0.5, hgt + 0.9, z + (r() - 0.5) * d * 0.5, 2 + r() * 2.5, 1.8, 2 + r() * 2, h), [0.045, 0.047, 0.055]); }
  };
  const o = {};
  // ---- along the lap
  const row = (path, s0, s1, side, opt) => {
    let s = s0;
    while (s < s1) {
      const w = opt.w[0] + r() * (opt.w[1] - opt.w[0]), d = opt.d[0] + r() * (opt.d[1] - opt.d[0]);
      sample(path, s + w / 2, o);
      const edge = side < 0 ? o.wl : (path.WB ? path.WB[Math.min(path.n, Math.round((s + w / 2) / path.ds))] : o.wr);
      const off = side * (edge + opt.off[0] + r() * (opt.off[1] - opt.off[0]) + d / 2);
      const x = o.x + Math.cos(o.h) * off, z = o.z + Math.sin(o.h) * off, h = o.h + Math.PI / 2;
      s += w + opt.gap[0] + r() * (opt.gap[1] - opt.gap[0]);
      if (r() < (opt.skip || 0) || inWater(x, z) || !clearOfRoads(x, z, d, w, o.h, opt.margin ?? 2.5) || !free(x, z, (w + d) * 0.17)) continue;
      const hgt = opt.h[0] + Math.pow(r(), opt.pow || 1.6) * (opt.h[1] - opt.h[0]);
      // the block's long face looks at the road: heading turned a quarter, so w runs along the road
      tower(x, z, w, d, hgt, h, opt.style[(r() * opt.style.length) | 0], opt.glow ?? 1, { plain: opt.plain });
      opt.dress?.(x, z, w, d, hgt, o.h, side, o);
    }
  };
  const face = (x, z, d, rh, side) => [x - Math.cos(rh) * side * (d / 2 + 0.12), z - Math.sin(rh) * side * (d / 2 + 0.12), rh + side * Math.PI / 2];
  let bi = 0, vi = 0, si = 0;
  const skyDress = (x, z, w, d, hgt, rh, side, q) => { // the odd poster, level with the skyway
    if (r() < 0.16 && hgt > q.y + 16 && w > 13) { const [fx, fz, fh] = face(x, z, d, rh, side); panel(G.at(fx, fz), atlas.uv[`b${bi++ % atlas.boards}`], fx, q.y + 9 + r() * 5, fz, 12, 6, fh, 0.8); }
    else if (r() < 0.2 && hgt > q.y + 14) { const [fx, fz] = face(x, z, d, rh, side); panel(G.at(fx, fz), atlas.uv[`v${vi++ % atlas.names}`], fx - Math.cos(rh) * side * 0.9, q.y + 6 + r() * 6, fz - Math.sin(rh) * side * 0.9, 1.9, 7, rh, 0.9); }
  };
  const sky = { w: [14, 30], d: [13, 24], off: [3.5, 12], gap: [1.5, 8], h: [24, 88], style: [0, 4, 1, 0, 4], dress: skyDress, skip: 0.06 };
  for (const side of [-1, 1]) {
    row(main, 0, 1440, side, sky); row(main, 0, 1440, side, { ...sky, off: [40, 70], w: [20, 40], h: [50, 170], skip: 0.25, dress: null });
    row(main, 5840, 5950, side, sky);
    row(main, 5060, 5340, side, { ...sky, style: [4], h: [16, 44], skip: 0.35 }); // the city steps down to the Coil, so the lit drum stands alone against the sky
    row(main, 5380, 5800, side, { ...sky, style: [4], h: [10, 26], off: [8, 26], skip: 0.5 });
    row(main, 3300, 3420, side, { ...sky, h: [14, 30], off: [6, 14] });
  }
  // Lantern Row: shops to the kerb, signs on every wall
  const lan = {
    w: [7, 12], d: [9, 13], off: [3.6, 4.1], gap: [0.15, 0.6], h: [9, 24], style: [2, 2, 1], pow: 1.3, plain: true, glow: 1.6, margin: 2.6,
    dress(x, z, w, d, hgt, rh, side, q) {
      const [fx, fz, fh] = face(x, z, d, rh, side), nx = -Math.cos(rh) * side, nz = -Math.sin(rh) * side, b = S.at(fx, fz), y = 0.2;
      const gy = Math.max(0, q.y);
      panel(G.at(fx, fz), atlas.uv[`shop${si++ % 6}`], fx, gy + y + 1.75, fz, Math.min(w - 0.7, 8.2), 3.5, fh, 0.95);
      box(b, mat(fx + nx * 0.7, gy + 3.75, fz + nz * 0.7, 1.5, 0.12, w - 0.5, rh, 0, side * 0.22), [[0.24, 0.05, 0.04], [0.05, 0.09, 0.15], [0.16, 0.12, 0.07]][(r() * 3) | 0]);
      if (r() < 0.75) { const t = (r() - 0.5) * (w - 2); panel(G.at(fx, fz), atlas.uv[`v${vi++ % atlas.names}`], fx + nx * 0.95 + Math.sin(rh) * t, gy + 6.4 + r() * 2.6, fz + nz * 0.95 - Math.cos(rh) * t, 1.25, 4.4, rh, 1.05); }
      if (r() < 0.24) { const t = (r() - 0.5) * (w - 2); panel(G.at(fx, fz), atlas.uv[`vend${(r() * 3) | 0}`], fx + nx * 0.72 + Math.sin(rh) * t, gy + 1.15, fz + nz * 0.72 - Math.cos(rh) * t, 1.1, 1.9, fh, 1.15); box(b, mat(fx + nx * 0.35 + Math.sin(rh) * t, gy + 1.15, fz + nz * 0.35 - Math.cos(rh) * t, 0.7, 1.9, 1.1, rh), [0.1, 0.1, 0.1]); }
      if (r() < 0.2 && hgt > 14) panel(G.at(fx, fz), atlas.uv[`b${bi++ % atlas.boards}`], fx, gy + hgt - 3, fz, Math.min(w, 8), 4, fh, 0.75);
    },
  };
  for (const side of [-1, 1]) {
    row(main, 1560, 2370, side, lan);
    row(main, 1500, 2380, side, { ...sky, off: [20, 34], h: [26, 80], w: [14, 26], skip: 0.1, dress: null });
    row(branches[0].path, 6, branches[0].path.L - 6, side, { ...lan, off: [1.7, 1.9], h: [8, 16], margin: 1.6, w: [5, 9] });
  }
  // The docks: long sheds, stacked boxes
  const dockShed = { w: [26, 46], d: [16, 26], off: [9, 18], gap: [6, 18], h: [9, 14], style: [3], plain: true, glow: 0.4, skip: 0.15 };
  row(main, 3420, 4080, -1, dockShed); row(main, 3440, 4080, 1, dockShed); row(branches[1].path, 10, 460, 1, { ...dockShed, off: [16, 26] });
  const CC = [[0.2, 0.05, 0.035], [0.04, 0.1, 0.16], [0.16, 0.12, 0.05], [0.05, 0.13, 0.1], [0.15, 0.15, 0.15], [0.2, 0.09, 0.03]];
  const boxes = (path, s0, s1, side, off0, tiers) => {
    for (let s = s0; s < s1; s += 6.4) {
      sample(path, s, o); const edge = side < 0 ? o.wl : o.wr;
      if (r() < 0.12) { s += 6; continue; }
      for (let k = 0; k < 2; k++) {
        const off = side * (edge + off0 + k * 2.7), x = o.x + Math.cos(o.h) * off, z = o.z + Math.sin(o.h) * off;
        if (inWater(x, z) || !clearOfRoads(x, z, 2.5, 6.1, o.h, 1.25)) continue;
        const n = 1 + ((r() * tiers) | 0) + k; const lit = path === main ? 0.8 : 1.15;
        for (let t = 0; t < n; t++) { const c = CC[(r() * 6) | 0], b = S.at(x, z), y = o.y - 0.2 + 1.3 + t * 2.62, f = lit / (1 + t * 0.4); box(b, mat(x, y, z, 2.44, 2.56, 6.06, o.h), c.map((v) => v * f)); for (const e of [-1, 1]) box(b, mat(x + Math.sin(o.h) * e * 3.02, y, z - Math.cos(o.h) * e * 3.02, 2.3, 0.1, 0.06, o.h), c.map((v) => v * f * 0.4)); }
      }
    }
  };
  boxes(branches[1].path, 34, 440, -1, 2.0, 3); boxes(branches[1].path, 34, 440, 1, 2.0, 3); boxes(main, 3560, 3630, -1, 4, 3); boxes(main, 3790, 3880, -1, 4, 2);
  // gantry cranes along the quay
  const red = [0.3, 0.045, 0.03];
  for (const [x, z, h] of [[352, 1008, 0.75], [246, 1092, 0.1], [130, 1114, 0], [18, 1082, 0]]) {
    const b = S.at(x, z), c = Math.cos(h), s = Math.sin(h), at = (u, y, v) => [x + c * u - s * v, y, z + s * u + c * v];
    for (const u of [-9, 9]) { for (const v of [-8, 8]) beam(b, ...at(u, 0, v), ...at(u, 34, v), 1.1, red); beam(b, ...at(u, 34, -8), ...at(u, 34, 8), 1.1, red); beam(b, ...at(u, 14, -8), ...at(u, 14, 8), 0.8, red); beam(b, ...at(u, 14, -8), ...at(u, 34, 8), 0.5, red); }
    for (const u of [-3, 3]) { beam(b, ...at(u, 35.5, -26), ...at(u, 35.5, 46), 1.1, red); beam(b, ...at(u, 52, 2), ...at(u, 36, 42), 0.35, red); beam(b, ...at(u, 52, 2), ...at(u, 36, -24), 0.35, red); beam(b, ...at(u, 34, 0), ...at(u, 52, 2), 0.8, red); }
    for (let k = -2; k <= 4; k++) { const p = at(0, 34.6, k * 10); box(b, mat(...p, 1.6, 0.2, 0.7), [1, 0.92, 0.75], 0.5); lights.push([p[0], p[1], p[2], 2]); }
    lights.push([...at(0, 53, 2), 1]); lights.push([...at(0, 36.5, 46), 1]);
  }
  // a freighter asleep at the quay
  { const b = S.at(190, 1190), x = 170, z = 1172, h = 1.52; box(b, mat(x, 4, z, 22, 12, 150, h), [0.05, 0.022, 0.022]); box(b, mat(x - 56, 17, z, 20, 16, 14, h), [0.15, 0.15, 0.15]); for (let k = 0; k < 3; k++) box(b, mat(x - 48.5, 14 + k * 4.4, z, 17, 1, 0.3, h), [1, 0.85, 0.6], 0.35); for (let i = 0; i < 9; i++) for (let j = 0; j < 7; j++) if (r() < 0.86) { const n = 1 + ((r() * 3) | 0); for (let t = 0; t < n; t++) box(b, mat(x - 36 + i * 11, 11.4 + t * 2.6, z - 8.6 + j * 2.8, 2.5, 2.5, 10, h), CC[(r() * 6) | 0].map((v) => v * 0.55)); } }

  // ---- downtown, inside the loop: the thing you are always driving round
  for (let gx = -640; gx < 1800; gx += 74) for (let gz = -520; gz < 1420; gz += 58) {
    const x = gx + 37 + (r() - 0.5) * 12, z = gz + 29 + (r() - 0.5) * 8;
    if (r() < 0.12 || inWater(x, z) || inWater(x + 30, z) || inWater(x - 30, z) || inWater(x, z + 26)) continue;
    const dc = Math.hypot(x - 700, z - 460), core = Math.max(0, 1 - dc / 430);
    if (x < 20 && z > 260) continue;
    const tall = 14 + r() * 26 + core * (60 + r() * 170) * (r() < 0.8 ? 1 : 0.3), hgt = Math.hypot(x + 142, z + 126) < 300 ? Math.min(tall, 12 + tall * 0.4) : tall, w = 22 + r() * 24, d = 20 + r() * 18;
    if (!clearOfRoads(x, z, w, d, 0, 12) || !free(x, z, (w + d) * 0.2) || Math.hypot(x - 762, z - 470) < 46 || Math.hypot(x + 142, z + 126) < 60 || Math.hypot(x - LOOKOUT.x, z - LOOKOUT.z) < 52) continue;
    tower(x, z, w, d, hgt, (r() < 0.5 ? 0 : Math.PI / 2) + (r() - 0.5) * 0.06, core > 0.25 ? [0, 4, 4, 0, 1][(r() * 5) | 0] : [1, 1, 0, 2][(r() * 4) | 0], 1);
  }
  // Kite Tower: a lattice mast with a lantern on top, seen from every part of the lap
  {
    const x = 762, z = 470, b = S.at(x, z), H = 330, c = rgb('#ff8a3c', 0.55), w = [0.16, 0.16, 0.17];
    const rad = (t) => 20 * Math.pow(1 - t, 1.7) + 2.2;
    for (let k = 0; k < 4; k++) { const a = (k / 4) * 6.2832 + 0.785; for (let i = 0; i < 12; i++) { const t0 = i / 12, t1 = (i + 1) / 12, A = (t, q) => [x + Math.cos(q) * rad(t) * 1.4, t * H, z + Math.sin(q) * rad(t) * 1.4]; beam(b, ...A(t0, a), ...A(t1, a), 1.9 - t0, i % 3 === 2 ? w : c, i % 3 === 2 ? 0 : 0.09); beam(b, ...A(t0, a), ...A(t1, a + 1.5708), 0.7, c, 0.05); beam(b, ...A(t1, a), ...A(t0, a + 1.5708), 0.7, c, 0.05); beam(b, ...A(t1, a), ...A(t1, a + 1.5708), 0.8, w); } }
    cyl(b, x, H * 0.56, z, 13, 14.5, 8, 20, rgb('#ffe2b0', 0.8), 0.12); cyl(b, x, H * 0.56 + 8, z, 15, 9, 3, 20, w); cyl(b, x, H * 0.86, z, 6, 7, 6, 14, rgb('#ffe2b0', 0.8), 0.2);
    beam(b, x, H, z, x, H + 46, z, 1.2, w); lights.push([x, H + 47, z, 3], [x, H * 0.72, z, 1]);
  }
  // the drum in the middle of the Coil, wound with light
  {
    const x = -142, z = -126, b = S.at(x, z); cyl(b, x, 0, z, 27, 27, 66, 40, [0.045, 0.045, 0.06]);
    for (let i = 0; i < 150; i++) { const a = (i / 40) * 6.2832, y = 6 + i * 0.4; const p = (q, yy) => [x + Math.cos(q) * 27.4, yy, z + Math.sin(q) * 27.4]; quad(b, p(a + 0.1575, y + 0.4), p(a, y), p(a, y + 1.1), p(a + 0.1575, y + 1.5), rgb('#c7a6ff', 0.75), 0.24); }
    for (let i = 0; i < 40; i++) { const a = (i / 40) * 6.2832, p = (q, yy) => [x + Math.cos(q) * 27.2, yy, z + Math.sin(q) * 27.2]; for (let k = 0; k < 5; k++) if (r() < 0.45) quad(b, p(a + 0.13, 38 + k * 5.4), p(a, 38 + k * 5.4), p(a, 40.6 + k * 5.4), p(a + 0.13, 40.6 + k * 5.4), rgb('#ffe2b0', 0.5), 0.07); }
    cyl(b, x, 66, z, 29, 29, 2.2, 40, [0.09, 0.09, 0.11]); lights.push([x, 71, z, 1]);
    panel(G.at(x, z), atlas.uv.kite, x + 28.6, 56, z, 15, 15, -Math.PI / 2, 0.95); panel(G.at(x, z), atlas.uv.kite, x, 56, z + 28.6, 15, 15, 0, 0.95);
  }
  // paper lanterns across Lantern Row
  const lans = [];
  for (let s = 1625; s < 2360; s += 15) {
    sample(main, s, o); if (o.wr > 7.6) continue;
    const at = (x, y) => [o.x + Math.cos(o.h) * x, o.y + y, o.z + Math.sin(o.h) * x], w = o.wl + 3.8, b = S.at(o.x, o.z);
    let prev = at(-w, 7.2);
    for (let k = 1; k <= 10; k++) { const u = k / 5 - 1, p = at(u * w, 7.2 - 1.3 * (1 - u * u)); beam(b, ...prev, ...p, 0.035, [0.02, 0.02, 0.02]); if (k < 10) lans.push([p[0], p[1] - 0.5, p[2]]); prev = p; }
  }
  const lg = new THREE.SphereGeometry(0.34, 10, 7).scale(1, 1.25, 1), lm = new THREE.InstancedMesh(lg, new THREE.MeshBasicMaterial({ color: '#ffffff' }), lans.length), m = new THREE.Matrix4(), cc = new THREE.Color();
  lans.forEach((p, i) => { m.makeTranslation(...p); lm.setMatrixAt(i, m); lm.setColorAt(i, cc.set(i % 7 === 3 ? '#fff0d0' : '#ff4a2a').multiplyScalar(i % 7 === 3 ? 1.5 : 1.35)); });
  lm.computeBoundingSphere(); add(lm);

  // ---- shortcut furniture that never moves (the containers); the breakable things live in props
  for (const k of BLOCKS) if (!k.soft) { sample(paths[k.p], k.s, o); const x = o.x + Math.cos(o.h) * k.x, z = o.z + Math.sin(o.h) * k.x; box(S.at(x, z), mat(x, o.y + 1.3, z, 2.44, 2.6, 6.06, o.h), [0.3, 0.13, 0.03]); panel(G.at(x, z), k.x < 0 ? atlas.uv.chevR : atlas.uv.chevL, x - Math.sin(o.h) * 3.1, o.y + 1.4, z + Math.cos(o.h) * 3.1, 2.2, 1.7, o.h, 1.5); }

  // ---- the lookout: a rooftop car park with the whole bay in front of it
  {
    const { x, z, y, h } = LOOKOUT, b = S.at(x, z), c = Math.cos(h), s = Math.sin(h), at = (u, yy, f) => [x + c * u + s * f, y + yy, z + s * u - c * f];
    block(F.at(x, z), x, z, 44, 40, 0, y - 0.3, h, 0.31, 1, 1);
    box(b, mat(x, y - 0.19, z, 44.6, 0.3, 40.6, h), [0.04, 0.04, 0.045]);
    for (const u of [-22, 22]) box(b, mat(...at(u, 0.5, 0), 0.3, 1.1, 40, h), [0.11, 0.11, 0.12]);
    box(b, mat(...at(0, 0.35, 20), 44, 0.8, 0.3, h), [0.11, 0.11, 0.12]); box(b, mat(...at(0, 1.1, 20), 44, 0.08, 0.08, h), [0.2, 0.2, 0.22]);
    for (const u of [-15, 15]) { beam(b, ...at(u, 0, 18), ...at(u, 6, 18), 0.14, [0.05, 0.05, 0.06]); box(b, mat(...at(u, 6, 17.4), 0.9, 0.08, 1.2, h), rgb('#ffd3a0', 0.9), 0.4); lights.push([...at(u, 5.9, 17.4), 4]); }
    for (let k = 0; k < 2; k++) { const p = at(-19 + k * 1.3, 1, -14); panel(G.at(x, z), atlas.uv[`vend${k}`], ...at(-19 + k * 1.3, 1.02, -13.55), 1.1, 1.95, h + Math.PI, 1.1); box(b, mat(...p, 1.1, 1.95, 0.8, h), [0.12, 0.12, 0.12]); }
  }

  // the big wheel, turning
  const wheel = new THREE.Group();
  {
    const W = new THREE.BufferGeometry(), pos = [], colr = [], idx = [];
    const seg = (x0, y0, x1, y1, t, c, z0 = 0) => { const L = Math.hypot(x1 - x0, y1 - y0), nx = (-(y1 - y0) / L) * t, ny = ((x1 - x0) / L) * t, i = pos.length / 3; for (const [a, b] of [[x0 + nx, y0 + ny], [x0 - nx, y0 - ny], [x1 - nx, y1 - ny], [x1 + nx, y1 + ny]]) { pos.push(a, b, z0); colr.push(...c); } idx.push(i, i + 1, i + 2, i, i + 2, i + 3); };
    const N = 32, R = 38, a = (k) => (k / N) * Math.PI * 2;
    for (let k = 0; k < N; k++) { const c = rgb(k % 4 < 2 ? '#ffd9a0' : '#ff5a4a', 1.1); seg(Math.cos(a(k)) * R, Math.sin(a(k)) * R, Math.cos(a(k + 1)) * R, Math.sin(a(k + 1)) * R, 0.28, c); seg(Math.cos(a(k)) * (R - 5), Math.sin(a(k)) * (R - 5), Math.cos(a(k + 1)) * (R - 5), Math.sin(a(k + 1)) * (R - 5), 0.14, rgb('#ffd9a0', 0.6)); if (k % 2 === 0) { seg(0, 0, Math.cos(a(k)) * R, Math.sin(a(k)) * R, 0.09, rgb('#9fcaff', 0.45)); const x = Math.cos(a(k)) * (R + 1.5), y = Math.sin(a(k)) * (R + 1.5); seg(x - 1.4, y, x + 1.4, y, 1.3, rgb('#fff0d0', 0.8)); } }
    W.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); W.setAttribute('color', new THREE.Float32BufferAttribute(colr, 3)); W.setIndex(idx);
    const mesh = new THREE.Mesh(W, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide })); wheel.add(mesh); wheel.position.set(190, 45, 800); wheel.rotation.y = 1.15; add(wheel); wheel.userData.spin = mesh;
    const b = S.at(190, 800); for (const k of [-1, 1]) for (const q of [-1, 1]) beam(b, 190 + Math.cos(1.15) * k * 16 + q * 3, 0, 800 - Math.sin(1.15) * k * 16 + q * 2, 190 + q, 45, 800 + q, 1.2, [0.14, 0.14, 0.16]);
  }
  return { lights, wheel };
}
