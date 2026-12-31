// The signs only these streets have: the red gate of Shinjuku, the arches over side streets, roof boards, shop names for
// Omotesando and Ginza, the tall banners of the electric town. One atlas of our own beside the kit's (kit/signs.js), same shader.
// Place names are real places. Every shop and every product is made up.
import * as THREE from 'three';
import { Kit, KIND, WALL, lin, kitMaterial } from './kit/signbase.js';
import { addBulbs, addNeon, signAtlas } from './kit/signs.js';
import { letter, icon } from './kit/lettering.js';

const S = 2048, T = 3456; let sheet = null, board = null;
export function streetSheet({ quality = 'high' } = {}) {
  if (sheet) return sheet;
  const k = quality === 'low' ? 0.5 : 1, c = document.createElement('canvas'); c.width = S * k; c.height = T * k; const g = c.getContext('2d', { willReadFrequently: true }); g.scale(k, k); g.fillStyle = '#000'; g.fillRect(0, 0, S, T); const uv = {}; let x = 4, y = 4, row = 0;
  const cell = (key, w, h, draw) => { if (x + w + 4 > S) { x = 4; y += row + 8; row = 0; } g.save(); g.beginPath(); g.rect(x - 3, y - 3, w + 6, h + 6); g.clip(); g.translate(x, y); draw(w, h); g.restore(); uv[key] = [(x + 1) / S, 1 - (y + h - 1) / T, (x + w - 1) / S, 1 - (y + 1) / T]; x += w + 8; row = Math.max(row, h); };
  const wash = (w, h, a, b, up) => { const q = up ? g.createLinearGradient(0, 0, 0, h) : g.createLinearGradient(0, 0, w, 0); q.addColorStop(0, a); q.addColorStop(1, b); g.fillStyle = q; g.fillRect(-4, -4, w + 8, h + 8); };
  const tubes = (w, h, n) => { g.globalCompositeOperation = 'multiply'; for (let i = 0; i < n; i++) { const q = g.createLinearGradient(0, (i / n) * h, 0, ((i + 1) / n) * h); q.addColorStop(0, '#b8b8b8'); q.addColorStop(0.5, '#ffffff'); q.addColorStop(1, '#b8b8b8'); g.fillStyle = q; g.fillRect(-4, (i / n) * h, w + 8, h / n + 1); } g.globalCompositeOperation = 'source-over'; }; // the lamps behind the plastic
  const frame = (w, h, col, d = 10, lw = 5) => { g.strokeStyle = col; g.lineWidth = lw; g.strokeRect(d, d, w - d * 2, h - d * 2); };
  // ---- the gate
  cell('gate', 1500, 300, (w, h) => { wash(w, h, '#e01208', '#a80604', true); tubes(w, h, 3); frame(w, h, '#ffd9a0', 14, 7); frame(w, h, '#ff6a3c', 26, 3); letter(g, '歌舞伎町', 'かぶきちょう', 110, 36, w - 220, 190, { style: 'edge', color: '#fff6e2', mid: '#d01208', accent: '#5a0402' }); letter(g, 'SHINJUKU KABUKICHO', 'SHINJUKU KABUKICHO', 330, 238, w - 660, 38, { style: 'goth', color: '#ffe6b8' }); });
  cell('gateTop', 500, 150, (w, h) => { wash(w, h, '#fff4dc', '#ffe2b0', true); tubes(w, h, 2); frame(w, h, '#c41208', 10, 8); letter(g, '新宿', 'しんじゅく', 90, 20, w - 180, h - 40, { style: 'fat', color: '#c40c06' }); });
  // ---- arches over the side streets
  const arch = (key, t, kana, sub, a, b, ink, style = 'fat') => cell(key, 1010, 170, (w, h) => { wash(w, h, a, b, true); tubes(w, h, 2); frame(w, h, ink, 9, 5); letter(g, t, kana, 60, 16, w - 120, 104, { style, color: ink }); letter(g, sub, sub, w * 0.28, 126, w * 0.44, 28, { style: 'goth', color: ink }); });
  arch('center', '渋谷センター街', 'しぶやセンターがい', 'SHIBUYA CENTER-GAI', '#1fb46a', '#0c7a44', '#fffbe8');
  arch('yokocho', '思い出横丁', 'おもいでよこちょう', 'OMOIDE YOKOCHO', '#fff0cc', '#ffd68a', '#1c5a34', 'brush');
  arch('denki', '秋葉原電気街', 'あきはばらでんきがい', 'AKIHABARA ELECTRIC TOWN', '#1a58ff', '#0a2ab0', '#fff8d8');
  arch('cat', '裏原宿', 'うらはらじゅく', 'CAT STREET', '#14161c', '#0a0b10', '#ffd9b0', 'maru');
  // ---- boards on roofs: nothing here is for sale anywhere
  const roof = (key, a, b, up, draw) => cell(key, 1010, 380, (w, h) => { wash(w, h, a, b, up); draw(w, h); });
  roof('b0', '#041a7a', '#0a7ad8', true, (w, h) => { for (let i = 0; i < 9; i++) { g.strokeStyle = `rgba(150,230,255,${0.5 - i * 0.045})`; g.lineWidth = 7; g.beginPath(); g.ellipse(230, 236, 34 + i * 34, 12 + i * 15, 0, 0, 7); g.stroke(); } g.fillStyle = '#e8fbff'; g.beginPath(); g.moveTo(230, 40); g.bezierCurveTo(300, 150, 300, 220, 230, 224); g.bezierCurveTo(160, 220, 160, 150, 230, 40); g.fill(); letter(g, 'よるの水', 'よるのみず', 420, 60, 540, 170, { style: 'maru', color: '#ffffff' }); letter(g, '眠らない街の、つめたい一杯。', 'ねむらないまちの つめたいいっぱい', 430, 270, 520, 46, { style: 'goth', color: '#c8f2ff' }); });
  roof('b1', '#ffb21a', '#ff7a08', false, (w, h) => { g.fillStyle = '#fff3cf'; g.beginPath(); g.arc(820, 190, 140, 0, 7); g.fill(); g.fillStyle = '#4a1c06'; g.beginPath(); g.ellipse(820, 200, 92, 60, 0, 0, 7); g.fill(); g.fillStyle = '#fff3cf'; g.beginPath(); g.arc(850, 182, 40, 0, 7); g.fill(); g.fillStyle = '#4a1c06'; g.beginPath(); g.arc(866, 172, 34, 0, 7); g.fill(); letter(g, '月面珈琲', 'げつめんコーヒー', 50, 50, 600, 190, { style: 'min', color: '#3a1404' }); letter(g, 'MOONSIDE COFFEE 24H', 'MOONSIDE COFFEE 24H', 60, 280, 560, 46, { style: 'goth', color: '#5a2208' }); });
  roof('b2', '#0a0a10', '#1a0c22', true, (w, h) => { icon(g, 'note', 30, 40, 300, ['#ff3c8c', '#28d8ff', '#ffc83c'], 0.05, 26); letter(g, '真空管ラジオ', 'しんくうかんラジオ', 370, 50, 600, 150, { style: 'tube', color: '#ff9a28', rnd: Math.random }); letter(g, 'ヨナガ電機', 'ヨナガでんき', 440, 240, 460, 84, { style: 'goth', color: '#fff0d8' }); });
  roof('b3', '#e8e2d2', '#fff8ea', true, (w, h) => { g.fillStyle = '#d8121c'; g.beginPath(); g.arc(190, 190, 150, 0, 7); g.fill(); letter(g, '夜行便', 'やこうびん', 70, 120, 240, 130, { style: 'fat', color: '#fff8ea' }); letter(g, '朝までに、届ける。', 'あさまでに とどける', 390, 80, 580, 130, { style: 'slant', color: '#1a1820' }); g.fillStyle = '#d8121c'; g.fillRect(400, 250, 560, 10); letter(g, 'YAKOBIN NIGHT CARRIERS', 'YAKOBIN NIGHT CARRIERS', 400, 282, 560, 44, { style: 'goth', color: '#4a4650' }); });
  roof('b4', '#0a7a4a', '#023a2a', true, (w, h) => { icon(g, 'onsen', 700, 50, 270, ['#fff6da', '#ffb23c', '#fff6da'], 0.08); letter(g, '屋上温泉', 'おくじょうおんせん', 50, 50, 600, 180, { style: 'brush', color: '#fff6da', ground: '#0a5a3a', rnd: () => 0.5 }); letter(g, '空にいちばん近い湯', 'そらにいちばんちかいゆ', 70, 270, 560, 60, { style: 'maru', color: '#ffd98a' }); });
  // ---- names over glass: small, calm, white
  const name = (key, t, kana, style) => cell(key, 496, 84, (w, h) => { g.fillStyle = '#000'; g.fillRect(-4, -4, w + 8, h + 8); letter(g, t, kana, 14, 12, w - 28, h - 24, { style, color: '#fff4e4' }); });
  [['SHIRONAMI', 'SHIRONAMI', 'min'], ['織と糸', 'おりといと', 'min'], ['KUMOI & SON', 'KUMOI & SON', 'goth'], ['硝子堂', 'ガラスどう', 'min'], ['MOSS', 'MOSS', 'goth'], ['AOBA 1964', 'AOBA 1964', 'min'], ['月と靴', 'つきとくつ', 'maru'], ['NAGISA', 'NAGISA', 'goth']].forEach(([a, b, s], i) => name(`n${i}`, a, b, s));
  // ---- upright: Ginza in gold, the electric town in anything but
  const up = (key, t, kana, a, b, ink, style, o = {}) => cell(key, 148, 620, (w, h) => { wash(w, h, a, b, true); if (o.lit) tubes(w, h, 5); letter(g, t, kana, 14, 26, w - 28, h - 52, { style, color: ink, accent: o.accent, mid: o.mid, upright: true }); frame(w, h, o.edge || ink, 6, 4); });
  up('g0', '真珠店', 'しんじゅてん', '#120d06', '#0a0704', '#ffcf7a', 'min'); up('g1', '時計台', 'とけいだい', '#fff3da', '#ffe3b0', '#3a2408', 'min', { lit: 1 }); up('g2', '呉服', 'ごふく', '#3a0a14', '#22040a', '#ffdca0', 'brush'); up('g3', '画廊', 'がろう', '#0a0c10', '#06070a', '#f4efe4', 'min');
  up('d0', '電子部品', 'でんしぶひん', '#ffe020', '#ffc400', '#d00c14', 'fat', { lit: 1 }); up('d1', '中古無線', 'ちゅうこむせん', '#0a34d8', '#0822a0', '#fffbe0', 'fat', { lit: 1 }); up('d2', '模型王国', 'もけいおうこく', '#ff5a10', '#e03004', '#fffbe8', 'edge', { lit: 1, accent: '#4a0a02', mid: '#ffffff' }); up('d3', '基板の森', 'きばんのもり', '#04c46a', '#027a44', '#fffff0', 'maru', { lit: 1 }); up('d4', 'ゲーム五階', 'ゲームごかい', '#f8f4ff', '#d8d0ff', '#4a18c8', 'fat', { lit: 1 }); up('d5', '真空管', 'しんくうかん', '#10060a', '#1a0a08', '#ff8a2a', 'tube'); up('d6', '免税', 'めんぜい', '#f01020', '#c00410', '#ffffff', 'fat', { lit: 1 }); up('d7', '写真機', 'しゃしんき', '#101418', '#1c2228', '#e8f4ff', 'goth');
  cell('station', 700, 130, (w, h) => { wash(w, h, '#f6f8f4', '#e4ece4', true); tubes(w, h, 2); g.fillStyle = '#1f9a3c'; g.fillRect(-4, h - 26, w + 8, 14); letter(g, '渋谷駅', 'しぶやえき', 24, 12, 300, 86, { style: 'fat', color: '#16221a' }); letter(g, 'SHIBUYA STATION', 'SHIBUYA STATION', 350, 38, 326, 46, { style: 'goth', color: '#16221a' }); });
  // painted on the road
  cell('stop', 240, 480, (w, h) => { g.fillStyle = '#000'; g.fillRect(-4, -4, w + 8, h + 8); letter(g, '止まれ', 'とまれ', 10, 10, w - 20, h - 20, { style: 'fat', color: '#ffffff', upright: true }); });
  cell('taxi', 380, 200, (w, h) => { g.fillStyle = '#000'; g.fillRect(-4, -4, w + 8, h + 8); letter(g, 'タクシー', 'タクシー', 10, 10, w - 20, h - 20, { style: 'fat', color: '#ffffff' }); });
  if (y + row > T) console.warn('street sheet overflow', y + row);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8; tex.minFilter = THREE.LinearMipmapLinearFilter;
  return (sheet = { tex, uv });
}
/** the kit's shader, reading our atlas */
export function boardMaterial() { if (board) return board; const m = kitMaterial(); board = new THREE.ShaderMaterial({ side: m.side, vertexShader: m.vertexShader, fragmentShader: m.fragmentShader }); board.uniforms = { ...m.uniforms, tSign: { value: streetSheet().tex } }; return board; }
/** finish a Kit whose signs come from our atlas */
export function boards(k, extra) { const p = k.done(extra); for (const m of p.group.children) if (m.userData.kit === 'solid') { m.material = boardMaterial(); m.userData.kit = 'board'; } return p; }

const { SIGN, GLOW, WINDOW } = KIND, W3 = [1, 1, 1], DARK = [0.03, 0.03, 0.034], STEEL = [0.16, 0.165, 0.175];
/** a lit face from the atlas, with its box. two: read from both sides */
export function box(k, key, x, y, z, w, h, d, gain, c, o = {}) {
  const u = streetSheet().uv[key], s = o.seed || 0; k.box(x, y, z, w + 0.12, h + 0.12, d, o.rim || DARK, { skip: 'f' + (o.two ? 'b' : '') }); k.panel(x, y, z + d / 2, w, h, W3, { kind: SIGN, uv: u, gain, seed: s, fl: o.fl }); if (o.two) k.panel(x, y, z - d / 2, w, h, W3, { kind: SIGN, uv: u, gain, ry: Math.PI, seed: s, fl: o.fl });
  if (c) { k.halo(x, y, z, w, h, 0.6 + h * 0.6, c, o.halo ?? 0.12, { seed: s, fl: o.fl }); for (const q of o.two ? [1, -1] : [1]) k.pool(x, y, z + q * (d / 2 + 0.6), c, w * h * 0.3, { w, h, seed: s, fl: o.fl }); }
}

/** SHINJUKU'S GATE, across the whole street. half: road centre to post, high: clear height under it. Runs along x, read from +z and -z */
export function streetGate({ half = 8.1, high = 8.5, quality = 'high' } = {}) {
  signAtlas({ quality }); const k = new Kit(quality), red = lin('#ff1408'), lac = [0.42, 0.02, 0.012], gold = lin('#ffb84a'), X = half + 0.55, W = X * 2 + 1.5, bh = Math.min(3.4, W * 0.19), cy = high + bh / 2 + 0.5;
  for (const s of [-1, 1]) {
    k.box(s * X, 0.45, 0, 1.25, 0.9, 1.25, [0.2, 0.19, 0.18], { div: 0.5 }); k.box(s * X, high / 2 + 0.3, 0, 0.72, high, 0.72, lac, { div: 0.8 }); for (const y of [1.0, 3.1, 5.2, 7.3]) k.box(s * X, y, 0, 0.82, 0.14, 0.82, [0.5, 0.34, 0.08]);
    for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) k.tube([[s * X + a * 0.4, 1.1, b * 0.4], [s * X + a * 0.4, high - 0.2, b * 0.4]], 0.035, red, 2.6);
    for (const z of [-1, 1]) k.pool(s * X, high * 0.5, z * 0.9, red, 2.2, { w: 0.4, h: high * 0.8 });
    // a square lantern on each foot
    k.box(s * X, high * 0.42, 0.62, 0.62, 1.5, 0.36, gold, { kind: GLOW, gain: 0.9 }); k.box(s * X, high * 0.42, -0.62, 0.62, 1.5, 0.36, gold, { kind: GLOW, gain: 0.9 });
  }
  // the lattice behind, the box in front
  for (const y of [high + 0.05, high + bh + 0.95]) k.box(0, y, 0, W, 0.3, 0.62, lac, { div: 1.4 }); const n = 22; for (let i = 0; i <= n; i++) { const x = -W / 2 + (i / n) * W; k.box(x, cy, 0, 0.1, bh + 0.8, 0.5, lac); if (i < n && quality !== 'low') k.bar([x, high + 0.1, i % 2 ? 0.2 : -0.2], [x + W / n, high + bh + 0.9, i % 2 ? 0.2 : -0.2], 0.06, lac); }
  box(k, 'gate', 0, cy, 0, W - 1.4, bh, 1.0, 1.7, red, { two: 1, halo: 0.2, rim: [0.2, 0.012, 0.008] });
  for (const s of [0, Math.PI]) k.at(0, 0, 0, s, () => { addBulbs(k, 0, cy, W - 1.05, bh + 0.34, 0.56, '#ffc860', 0.2); for (const [y, c] of [[high + 0.18, '#ff2010'], [high + bh + 0.86, '#ff2010'], [high + bh + 1.02, '#ffb030']]) k.tube([[-W / 2, y, 0.42], [W / 2, y, 0.42]], 0.045, lin(c), 2.6); });
  box(k, 'gateTop', 0, high + bh + 1.95, 0, 4.6, 1.38, 0.8, 1.35, lin('#ffd9a0'), { two: 1, halo: 0.12 }); for (const s of [-1, 1]) { k.box(s * 3.4, high + bh + 1.6, 0, 1.7, 0.7, 0.5, lac); for (const z of [0, Math.PI]) k.at(s * 3.4, high + bh + 1.62, 0, z, () => addNeon(k, s * (z ? -1 : 1) > 0 ? 'cat' : 'moon', 0, 0, 1.15, { z: 0.3, back: 'none', colors: ['amber', 'red', 'white'] })); }
  for (const z of [-1.4, 1.4]) k.pool(0, high - 0.2, z, red, 9, { w: W * 0.8, h: 0.5, radius: 14 });
  return boards(k, { size: { w: W, h: high + bh + 2.7 } });
}
/** a lit arch over the mouth of a side street. half: middle to post */
export function streetArch({ key = 'center', half = 4.5, high = 5.2, tone = '#ffe2a8', post = [0.05, 0.14, 0.1], quality = 'high' } = {}) {
  const k = new Kit(quality), c = lin(tone), W = half * 2 + 0.3, h = W * 0.168, y = high + h / 2; for (const s of [-1, 1]) { k.box(s * half, 0.3, 0, 0.55, 0.6, 0.55, [0.2, 0.2, 0.2]); k.box(s * half, (high + h) / 2, 0, 0.24, high + h, 0.24, post, { div: 1 }); for (const z of [-0.14, 0.14]) k.tube([[s * half, 0.7, z], [s * half, high - 0.1, z]], 0.025, c, 1.5); k.turned(s * half, high + h + 0.05, 0, [[0.05, 0], [0.24, 0.12], [0.28, 0.3], [0.2, 0.5], [0.02, 0.56]], 10, c, { kind: GLOW, gain: 1.6 }); k.halo(s * half, high + h + 0.35, 0, 0.2, 0.2, 1, c, 0.2); }
  box(k, key, 0, y, 0, W - 0.5, h, 0.5, 1.35, c, { two: 1 }); for (const s of [0, Math.PI]) k.at(0, 0, 0, s, () => { k.tube([[-W / 2 + 0.2, high - 0.14, 0.2], [W / 2 - 0.2, high - 0.14, 0.2]], 0.03, c, 2); k.tube([[-W / 2 + 0.2, high + h + 0.16, 0.2], [0, high + h + 0.62, 0.2], [W / 2 - 0.2, high + h + 0.16, 0.2]], 0.03, c, 2); });
  return boards(k, { size: { w: W, h: high + h } });
}
/** a big board on legs, for a roof. The feet stand at y = 0 */
export function roofBoard({ key = 'b0', w = 14, lift = 2.2, quality = 'high', gain = 1.25 } = {}) {
  const k = new Kit(quality), h = w * 0.376, n = Math.round(w / 2.6), tone = { b0: '#2a9aff', b1: '#ffa020', b2: '#ff6a3c', b3: '#fff0dc', b4: '#28d890' }[key] || '#ffffff';
  for (let i = 0; i <= n; i++) { const x = -w / 2 + (i / n) * w; k.box(x, (lift + h) / 2, -0.35, 0.16, lift + h, 0.16, STEEL); k.bar([x, 0, -2.6], [x, lift + h * 0.8, -0.4], 0.12, STEEL); if (i < n) { k.bar([x, 0.1, -0.35], [x + w / n, lift, -0.35], 0.08, STEEL); k.bar([x + w / n, 0.1, -0.35], [x, lift, -0.35], 0.08, STEEL); } } k.box(0, lift - 0.25, 0.15, w, 0.08, 0.7, STEEL);
  box(k, key, 0, lift + h / 2, 0, w, h, 0.3, gain, lin(tone), { halo: 0.07 }); return boards(k, { size: { w, h: lift + h } });
}
export { WINDOW, WALL };
