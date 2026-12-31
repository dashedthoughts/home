// Kite Bay: every building, sign, crane and lantern. All drawn in code. Each district has its own silhouette:
//   SKYWAY      offices and glass towers shoulder to shoulder, seen from the fourth floor
//   LANTERN ROW low, narrow, crowded: shopfronts, upright signs, paper lanterns over the street
//   THE DOCKS   wide and dark: sheds, container stacks, gantry cranes, black water
//   KITE BRIDGE nothing but cables, water and the whole skyline
//   THE COIL    a ramp wound round one lit drum tower
import * as THREE from 'three';
import { buildField } from './field/index.js';
import { paths, main, branches, sample, inWater, LOOKOUT, BLOCKS, mapId } from '../track/circuit.js';
import { SLOGANS, TOKYO_SIGNS } from '../config.js';
import { mulberry } from '../sim.js';
import { box, mat, beam, cyl, rgb, panel, block, quad } from './batch.js';
import { cityKit } from './kit.js';
import { U, COMMON, roadUniforms } from './lib.js';
import { groundLight } from './tokyo/blocks.js';
import { buildTokyo } from './tokyo/index.js';
import { buildSuzuka } from './suzuka/index.js';
import { buildPass } from './pass/index.js';
import { buildRange, RANGES } from './pass/far.js';

// ---------------------------------------------------------------- one atlas for everything lit
const AW = 2048, AH = 2400;
const JP_SYS = '"Hiragino Sans", "Yu Gothic", "Noto Sans CJK JP", sans-serif', JP_WEB = '"Noto Sans JP", ' + JP_SYS, EN = 'Rajdhani, "Chakra Petch", "Arial Narrow", sans-serif';
/** in steps (finish() in batch.js runs them all). Cells are named; uv[name] = [u0, v0, u1, v1] for panel(). The direction signs and the start board belong to the map */
export function* atlasSteps(quiet = false, map = 'kite') {
  const JP = quiet ? JP_SYS : JP_WEB; // the home backdrop letters its tiny signs with the phone's own type, not a 650 KB download
  const c = document.createElement('canvas'); c.width = AW; c.height = AH;
  const g = c.getContext('2d', { willReadFrequently: true }), uv = {}, r = mulberry(11);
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
  cell('start', 1000, 88, (w, h) => { bg(w, h, '#0a0a0c'); g.fillStyle = '#f2efe6'; for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++) if ((i + j) % 2) { g.fillRect(i * 22, j * 22, 22, 22); g.fillRect(w - 132 + i * 22, j * 22, 22, 22); } txt(map === 'kite' ? 'KITE BAY LOOP' : 'TOKYO NIGHT LOOP', w / 2, h / 2 + 4, 74, '#ffd21a', { max: 640 }); });
  const road = (name, en, jp, arrow, colr = '#0b5a3c') => cell(name, 508, 172, (w, h) => {
    bg(w, h, colr); g.strokeStyle = '#eef6f0'; g.lineWidth = 6; g.strokeRect(9, 9, w - 18, h - 18);
    const ax = 66; g.save(); g.translate(ax, h / 2); g.rotate(arrow); g.fillStyle = '#eef6f0'; g.beginPath(); g.moveTo(0, -48); g.lineTo(34, -8); g.lineTo(12, -8); g.lineTo(12, 46); g.lineTo(-12, 46); g.lineTo(-12, -8); g.lineTo(-34, -8); g.fill(); g.restore();
    txt(jp, 122, 56, 50, '#eef6f0', { jp: 1, a: 'left', max: 360 }); txt(en, 122, 122, 54, '#eef6f0', { a: 'left', max: 360 });
  });
  if (map === 'kite') {
    road('signLantern', 'LANTERN ROW', '提灯町', 0.7); road('signBridge', 'KITE BRIDGE', '凧大橋', 0.6); road('signCoil', 'THE COIL', '大渦', -0.7);
    road('fork0L', 'LANTERN ROW', '提灯町', -0.7); road('fork0R', 'NEEDLE ALLEY', '針小路 近道', 0.25, '#8a3d08');
    road('fork1L', 'HARBOUR ROAD', '埠頭', -0.2); road('fork1R', 'CONTAINER CUT', '貨物道 近道', 0.7, '#8a3d08');
  } else {
    road('signShibuya', 'Shibuya', '渋谷', 0); road('signShinjuku', 'Shinjuku', '新宿', -0.6, '#0d3f7a'); road('signTower', 'Shiba Park', '芝公園', 0);
    road('signBridge', 'Harbour Bridge', '港大橋', 0); road('signDaikoku', 'Daikoku PA', '大黒PA', 0.7); road('signBayshore', 'Bayshore Line', '湾岸線', 0);
    road('fork0L', 'Omoide Alley', '思い出横丁 近道', -0.25, '#8a3d08'); road('fork0R', 'Kabukicho', '歌舞伎町', 0.7, '#0d3f7a');
    road('fork1L', 'Lorry Row', '大型車 近道', -0.4, '#8a3d08'); road('fork1R', 'Cars', '小型車', 0.6, '#0d3f7a');
    road('fork2L', 'Lower Deck', '下層', -0.7); road('fork2R', 'Upper Deck', '上層', 0);
    road('fork3L', 'Akihabara', '秋葉原', 0, '#0d3f7a'); road('fork3R', 'Canal Road', '運河 近道', 0.7, '#8a3d08');
    road('fork4L', 'Cat Street', '猫通り 近道', -0.4, '#8a3d08'); road('fork4R', 'Omotesando', '表参道', 0.4, '#0d3f7a');
    road('signGinza', 'Ginza', '銀座', 0); road('signAkiba', 'Akihabara', '秋葉原', -0.7, '#0d3f7a');
  }
  cell('underline', 700, 100, (w, h) => { bg(w, h, '#15120e'); txt(map === 'kite' ? 'UNDERLINE' : 'PORT TUNNEL', w * 0.3, h / 2 + 4, map === 'kite' ? 76 : 62, '#ffc27a', { max: 360 }); txt(map === 'kite' ? '地下線' : '東京港トンネル', w * 0.78, h / 2, 58, '#ffc27a', { jp: 1, max: 280 }); });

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
  const one = ([x, y, w, h, draw]) => { g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.translate(x, y); draw(w, h); g.restore(); }, paint = () => { cells.forEach(one); tex.needsUpdate = true; };
  for (const [i, k] of cells.entries()) { one(k); yield; } tex.needsUpdate = true;
  if (py + rowH > AH) console.warn('atlas overflow', py + rowH);
  // fonts may arrive after the first paint
  const late = (f, t) => { try { if (document.fonts.check(f, t)) return; } catch { /* ask for it anyway */ } document.fonts?.load?.(f, t).then(() => paint()).catch(() => {}); };
  if (!quiet) late('900 60px "Noto Sans JP"', '居酒屋'); late('700 60px Rajdhani', 'A');
  return { tex, uv, names: names.length, boards: lines.length };
}

// ---------------------------------------------------------------- one city per map
/** ctx (all of it is written down in tokyo/index.js) -> { lights, tick(dt, clock, S), ground(x, z) if the land is not flat }. In steps */
export function* buildCity(ctx) {
  if (mapId !== 'pass' && RANGES[mapId]) ctx.add(buildRange(RANGES[mapId]), { mirror: false }); // Foxfire Pass on the skyline: always the way it lies
  return yield* (mapId === 'kite' ? buildKite(ctx) : mapId === 'suzuka' ? buildSuzuka(ctx) : mapId === 'pass' ? buildPass(ctx) : mapId === 'field' ? buildField(ctx) : buildTokyo(ctx));
}

function* buildKite({ S, F, G, atlas, add, detail }) {
  const { r, lights, free, tower, row, face, clearOfRoads } = cityKit(S, F, G, { detail }), o = {}; yield;
  let bi = 0, vi = 0, si = 0; const wet = [], HUE = [[1, .8, .55], [1, .12, .1], [1, .55, .14], [1, .8, .55], [.1, .7, .65], [1, .8, .55], [.2, .35, 1], [1, .12, .1], [1, .8, .55], [1, .55, .14]], streak = (x, y, z, lo, hi, w, c, k) => wet.push({ x, y, z, lo, hi, w, c: c.map((v) => v * k) }); // what the shops of Lantern Row draw on a wet road where there is no mirror
  const skyDress = (x, z, w, d, hgt, rh, side, q) => { // the odd poster, level with the skyway
    if (r() < 0.16 && hgt > q.y + 16 && w > 13) { const [fx, fz, fh] = face(x, z, d, rh, side); panel(G.at(fx, fz), atlas.uv[`b${bi++ % atlas.boards}`], fx, q.y + 9 + r() * 5, fz, 12, 6, fh, 0.8); }
    else if (r() < 0.2 && hgt > q.y + 14) { const [fx, fz] = face(x, z, d, rh, side); panel(G.at(fx, fz), atlas.uv[`v${vi++ % atlas.names}`], fx - Math.cos(rh) * side * 0.9, q.y + 6 + r() * 6, fz - Math.sin(rh) * side * 0.9, 1.9, 7, rh, 0.9); }
  };
  const sky = { w: [14, 30], d: [13, 24], off: [3.5, 12], gap: [1.5, 8], h: [24, 88], style: [0, 4, 1, 0, 4], dress: skyDress, skip: 0.06 };
  for (const side of [-1, 1]) {
    yield* row(main, 0, 1440, side, sky); yield; yield* row(main, 0, 1440, side, { ...sky, off: [40, 70], w: [20, 40], h: [50, 170], skip: 0.25, dress: null }); yield;
    yield* row(main, 5840, 5950, side, sky); yield;
    yield* row(main, 5060, 5340, side, { ...sky, style: [4], h: [16, 44], skip: 0.35 }); yield; // the city steps down to the Coil, so the lit drum stands alone against the sky
    yield* row(main, 5380, 5800, side, { ...sky, style: [4], h: [10, 26], off: [8, 26], skip: 0.5 }); yield;
    yield* row(main, 3300, 3420, side, { ...sky, h: [14, 30], off: [6, 14] }); yield;
  }
  yield;
  // Lantern Row: shops to the kerb, signs on every wall
  const lan = {
    w: [7, 12], d: [9, 13], off: [3.6, 4.1], gap: [0.15, 0.6], h: [9, 24], style: [2, 2, 1], pow: 1.3, plain: true, glow: 1.6, margin: 2.6,
    dress(x, z, w, d, hgt, rh, side, q) {
      const [fx, fz, fh] = face(x, z, d, rh, side), nx = -Math.cos(rh) * side, nz = -Math.sin(rh) * side, b = S.at(fx, fz), y = 0.2;
      const gy = Math.max(0, q.y);
      panel(G.at(fx, fz), atlas.uv[`shop${si++ % 6}`], fx, gy + y + 1.75, fz, Math.min(w - 0.7, 8.2), 3.5, fh, 0.95); streak(fx + nx * 0.4, gy + 0.03, fz + nz * 0.4, 0.3, 3.1, Math.min(w * 0.45, 4), [1, 0.66, 0.34], 0.5);
      box(b, mat(fx + nx * 0.7, gy + 3.75, fz + nz * 0.7, 1.5, 0.12, w - 0.5, rh, 0, side * 0.22), [[0.24, 0.05, 0.04], [0.05, 0.09, 0.15], [0.16, 0.12, 0.07]][(r() * 3) | 0]);
      if (r() < 0.75) { const t = (r() - 0.5) * (w - 2); streak(fx + nx * 0.95 + Math.sin(rh) * t, gy + 0.03, fz + nz * 0.95 - Math.cos(rh) * t, 4.6, 9, 1.4, HUE[vi % atlas.names], 0.8); panel(G.at(fx, fz), atlas.uv[`v${vi++ % atlas.names}`], fx + nx * 0.95 + Math.sin(rh) * t, gy + 6.4 + r() * 2.6, fz + nz * 0.95 - Math.cos(rh) * t, 1.25, 4.4, rh, 1.05); }
      if (r() < 0.24) { const t = (r() - 0.5) * (w - 2); panel(G.at(fx, fz), atlas.uv[`vend${(r() * 3) | 0}`], fx + nx * 0.72 + Math.sin(rh) * t, gy + 1.15, fz + nz * 0.72 - Math.cos(rh) * t, 1.1, 1.9, fh, 1.15); box(b, mat(fx + nx * 0.35 + Math.sin(rh) * t, gy + 1.15, fz + nz * 0.35 - Math.cos(rh) * t, 0.7, 1.9, 1.1, rh), [0.1, 0.1, 0.1]); }
      if (r() < 0.2 && hgt > 14) panel(G.at(fx, fz), atlas.uv[`b${bi++ % atlas.boards}`], fx, gy + hgt - 3, fz, Math.min(w, 8), 4, fh, 0.75);
    },
  };
  for (const side of [-1, 1]) {
    yield* row(main, 1560, 2370, side, lan); yield;
    yield* row(main, 1500, 2380, side, { ...sky, off: [20, 34], h: [26, 80], w: [14, 26], skip: 0.1, dress: null }); yield;
    yield* row(branches[0].path, 6, branches[0].path.L - 6, side, { ...lan, off: [1.7, 1.9], h: [8, 16], margin: 1.6, w: [5, 9] }); yield;
  }
  yield;
  // The docks: long sheds, stacked boxes
  const dockShed = { w: [26, 46], d: [16, 26], off: [9, 18], gap: [6, 18], h: [9, 14], style: [3], plain: true, glow: 0.4, skip: 0.15 };
  yield* row(main, 3420, 4080, -1, dockShed); yield; yield* row(main, 3440, 4080, 1, dockShed); yield; yield* row(branches[1].path, 10, 460, 1, { ...dockShed, off: [16, 26] });
  const CC = [[0.2, 0.05, 0.035], [0.04, 0.1, 0.16], [0.16, 0.12, 0.05], [0.05, 0.13, 0.1], [0.15, 0.15, 0.15], [0.2, 0.09, 0.03]];
  const boxes = function* (path, s0, s1, side, off0, tiers) {
    let turn = 0; for (let s = s0; s < s1; s += 6.4) {
      if (++turn % 6 === 0) yield;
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
  yield* boxes(branches[1].path, 34, 440, -1, 2.0, 3); yield; yield* boxes(branches[1].path, 34, 440, 1, 2.0, 3); yield; yield* boxes(main, 3560, 3630, -1, 4, 3); yield* boxes(main, 3790, 3880, -1, 4, 2);
  yield;
  // gantry cranes along the quay
  const red = [0.3, 0.045, 0.03];
  for (const [x, z, h] of [[352, 1008, 0.75], [246, 1092, 0.1], [130, 1114, 0], [18, 1082, 0], [90, 807, 2.318]]) { // the last one stands beside the quay of the garage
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
    if ((gz + 520) % 348 === 0) yield;
    const x = gx + 37 + (r() - 0.5) * 12, z = gz + 29 + (r() - 0.5) * 8;
    if (r() < 0.12 || inWater(x, z) || inWater(x + 30, z) || inWater(x - 30, z) || inWater(x, z + 26)) continue;
    const dc = Math.hypot(x - 700, z - 460), core = Math.max(0, 1 - dc / 430);
    if (x < 20 && z > 260) continue;
    const tall = 14 + r() * 26 + core * (60 + r() * 170) * (r() < 0.8 ? 1 : 0.3), hgt = Math.hypot(x + 142, z + 126) < 300 ? Math.min(tall, 12 + tall * 0.4) : tall, w = 22 + r() * 24, d = 20 + r() * 18;
    if (!clearOfRoads(x, z, w, d, 0, 12) || !free(x, z, (w + d) * 0.2) || Math.hypot(x - 762, z - 470) < 46 || Math.hypot(x + 142, z + 126) < 60 || Math.hypot(x - LOOKOUT.x, z - LOOKOUT.z) < 52 || Math.hypot(x - LOOKOUT.stage.x, z - LOOKOUT.stage.z) < 82) continue;
    tower(x, z, w, d, hgt, (r() < 0.5 ? 0 : Math.PI / 2) + (r() - 0.5) * 0.06, core > 0.25 ? [0, 4, 4, 0, 1][(r() * 5) | 0] : [1, 1, 0, 2][(r() * 4) | 0], 1);
  }
  yield;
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
  yield;
  // paper lanterns across Lantern Row
  const lans = [];
  for (let s = 1625; s < 2360; s += 15) {
    sample(main, s, o); if (o.wr > 7.6) continue;
    const at = (x, y) => [o.x + Math.cos(o.h) * x, o.y + y, o.z + Math.sin(o.h) * x], w = o.wl + 3.8, b = S.at(o.x, o.z);
    let prev = at(-w, 7.2);
    for (let k = 1; k <= 10; k++) { const u = k / 5 - 1, p = at(u * w, 7.2 - 1.3 * (1 - u * u)); beam(b, ...prev, ...p, 0.035, [0.02, 0.02, 0.02]); if (k < 10) lans.push([p[0], p[1] - 0.5, p[2]]); if (k === 3 || k === 7) streak(p[0], o.y + 0.03, p[2], 5.4, 6.8, 0.7, [1, 0.3, 0.12], 0.5); prev = p; }
  }
  const lg = new THREE.SphereGeometry(0.34, 10, 7).scale(1, 1.25, 1), lm = new THREE.InstancedMesh(lg, new THREE.MeshBasicMaterial({ color: '#ffffff' }), lans.length), m = new THREE.Matrix4(), cc = new THREE.Color();
  lans.forEach((p, i) => { m.makeTranslation(...p); lm.setMatrixAt(i, m); lm.setColorAt(i, cc.set(i % 7 === 3 ? '#fff0d0' : '#ff4a2a').multiplyScalar(i % 7 === 3 ? 1.5 : 1.35)); });
  lm.computeBoundingSphere(); add(lm);
  yield;
  for (const m of (yield* groundLight({ pools: [], lamps: wet, sum: 30, dry: 0.3, by: main, uniforms: { ...U, uNeon: { value: 1 }, uMirror: roadUniforms.uMirror }, COMMON })).meshes) add(m, { mirror: false });

  yield;
  // ---- shortcut furniture that never moves (the containers); the breakable things live in props
  for (const k of BLOCKS) if (!k.soft) { sample(paths[k.p], k.s, o); const x = o.x + Math.cos(o.h) * k.x, z = o.z + Math.sin(o.h) * k.x; box(S.at(x, z), mat(x, o.y + 1.3, z, 2.44, 2.6, 6.06, o.h), [0.3, 0.13, 0.03]); panel(G.at(x, z), k.x < 0 ? atlas.uv.chevR : atlas.uv.chevL, x - Math.sin(o.h) * 3.1, o.y + 1.4, z + Math.cos(o.h) * 3.1, 2.2, 1.7, o.h, 1.5); }

  // ---- the quay your car stands on in the menu: stone to the water, wheel stops, bollards, boxes waiting for the crane, and the bridge across the bay
  function* quay(b, L) {
    const c = Math.cos(L.h), s = Math.sin(L.h), at = (u, y, f) => [L.x + c * u + s * f, L.y + y, L.z + s * u - c * f], put = (u, y, f, w, h, d, col, g = 0, turn = 0) => box(b, mat(...at(u, y, f), w, h, d, L.h + turn), col, g), STONE = [0.11, 0.11, 0.115], YEL = [0.5, 0.33, 0.02], BLK = [0.02, 0.02, 0.022], IRON = [0.045, 0.046, 0.052];
    put(0, -2.32, 0, 44.6, 4.6, 40.6, STONE.map((v) => v * 0.7)); put(0, 0.0, 19.86, 44.6, 0.16, 0.9, STONE); // the edge stone
    for (let i = -7; i <= 7; i++) for (let k = 0; k < 6; k++) put(i * 2.9 - 0.95 + k * 0.38, 0.2, 19.2, 0.382, 0.26, 0.3, k % 2 ? YEL : BLK);
    for (const u of [-17.4, -8.7, 0, 8.7, 17.4]) { const p = at(u, 0, 18.3); cyl(b, p[0], p[1], p[2], 0.42, 0.42, 0.08, 14, IRON); cyl(b, p[0], p[1] + 0.08, p[2], 0.24, 0.2, 0.42, 14, IRON); cyl(b, p[0], p[1] + 0.5, p[2], 0.2, 0.36, 0.12, 14, IRON); cyl(b, p[0], p[1] + 0.62, p[2], 0.36, 0.3, 0.07, 14, YEL); }
    yield; // boxes: corrugated sides, a frame round every one, doors to the yard
    const can = (u, t, f, col, turn, long = 6.06) => { const y = 1.33 + t * 2.62, C = Math.cos(turn), N = Math.sin(turn), q = (a, h, d, w, hh, dd, k, g = 0) => put(u + C * a - N * -d, y + h, f - N * a + C * d, w, hh, dd, k, g, turn), lo = col.map((v) => v * 0.62), hi = col.map((v) => v * 1.25); q(0, 0, 0, 2.34, 2.5, long - 0.1, col); for (const x of [-1.17, 1.17]) { for (const h of [-1.22, 1.22]) q(x, h, 0, 0.12, 0.14, long, hi); for (const d of [-long / 2 + 0.06, long / 2 - 0.06]) q(x, 0, d, 0.14, 2.56, 0.14, hi); for (let d = -long / 2 + 0.34; d < long / 2 - 0.2; d += 0.34) q(x, 0, d, 0.07, 2.3, 0.15, lo); } for (const d of [-long / 2, long / 2]) { for (const x of [-0.8, -0.3, 0.3, 0.8]) q(x, 0, d * 1.004, 0.05, 2.3, 0.05, hi); q(0, 0, d * 1.002, 0.03, 2.3, 0.04, lo); } };
    const K = [[0.42, 0.075, 0.045], [0.05, 0.16, 0.26], [0.36, 0.22, 0.05], [0.06, 0.2, 0.15], [0.3, 0.3, 0.29], [0.44, 0.17, 0.05]];
    for (const [i, [u, f, a, n]] of [[-20, 12.5, 0, 3], [-17.4, 12.7, 0.02, 2], [-20.2, 5.8, 0.01, 2], [-19.6, -8, 0, 3], [20, 9.5, 0, 2], [20.2, 3.1, 0.015, 3], [19.8, -9, 0, 2]].entries()) for (let t = 0; t < n; t++) { can(u + (t ? 0.04 : 0), t, f, K[(i * 2 + t * 3) % 6], a); yield; }
    for (const u of [-13, 13]) { beam(b, ...at(u, 0, 18.6), ...at(u, 9, 18.6), 0.17, IRON); put(u, 0.3, 18.6, 0.6, 0.7, 0.6, YEL); beam(b, ...at(u - 0.9, 9, 18.5), ...at(u + 0.9, 9, 18.5), 0.12, IRON); for (const k of [-0.75, 0.75]) { put(u + k, 9.05, 18.2, 0.62, 0.14, 0.9, IRON); put(u + k, 8.96, 18.2, 0.5, 0.05, 0.76, rgb('#ffe0b4', 1), 0.55); } lights.push([...at(u, 8.9, 18.1), 4]); }
  }
  // ---- the lookout: a rooftop car park with the whole bay in front of it
  {
    const { x, z, y, h } = LOOKOUT, b = S.at(x, z), c = Math.cos(h), s = Math.sin(h), at = (u, yy, f) => [x + c * u + s * f, y + yy, z + s * u - c * f];
    block(F.at(x, z), x, z, 44, 40, 0, y - 0.3, h, 0.31, 1, 1);
    box(b, mat(x, y - 0.19, z, 44.6, 0.3, 40.6, h), [0.04, 0.04, 0.045]);
    for (const u of [-22, 22]) box(b, mat(...at(u, 0.5, 0), 0.3, 1.1, 40, h), [0.11, 0.11, 0.12]);
    box(b, mat(...at(0, 0.35, 20), 44, 0.8, 0.3, h), [0.11, 0.11, 0.12]); box(b, mat(...at(0, 1.1, 20), 44, 0.08, 0.08, h), [0.2, 0.2, 0.22]);
    for (const u of [-15, 15]) { beam(b, ...at(u, 0, 18), ...at(u, 6, 18), 0.14, [0.05, 0.05, 0.06]); box(b, mat(...at(u, 6, 17.4), 0.9, 0.08, 1.2, h), rgb('#ffd3a0', 0.9), 0.4); lights.push([...at(u, 5.9, 17.4), 4]); }
    yield; yield* quay(b, LOOKOUT.stage); yield;
    for (let k = 0; k < 2; k++) { const p = at(-19 + k * 1.3, 1, -14); panel(G.at(x, z), atlas.uv[`vend${k}`], ...at(-19 + k * 1.3, 1.02, -13.55), 1.1, 1.95, h + Math.PI, 1.1); box(b, mat(...p, 1.1, 1.95, 0.8, h), [0.12, 0.12, 0.12]); }
  }

  yield;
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
  return { lights, tick(dt) { wheel.userData.spin.rotation.z += dt * 0.08; } };
}
