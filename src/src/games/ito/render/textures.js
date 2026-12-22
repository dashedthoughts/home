// Canvas-drawn textures: vertical neon signs (invented shop names, real Japanese), animated billboard panels,
// onomatopoeia stickers. Everything is drawn at runtime; nothing is downloaded but the page's fonts.
import * as THREE from 'three';

// Invented shop names. Each is a real Japanese word or name pattern; none is a real chain.
export const SHOPS = [
  ['居酒屋', 'とりまる'], ['ラーメン', '星屋'], ['カラオケ', '月夜'], ['喫茶', 'ひなた'],
  ['焼肉', '炎丸'], ['薬局', 'あおば'], ['書店', '青空堂'], ['寿司', '波千鳥'],
  ['ホテル', '銀河'], ['うどん', '麦の音'], ['眼鏡', '光学堂'], ['餃子', '二代目'],
  ['ゲーム', '夜光'], ['整体', 'ほぐし庵'], ['酒', '月見屋'], ['古着', '風見鶏'],
];
const NEON = ['#ff2bd6', '#18e7ff', '#ffe14a', '#ff5a3c', '#b8ff2e', '#ffffff'];

export async function loadFonts() {
  if (typeof document === 'undefined' || !document.fonts) return;
  const all = SHOPS.flat().join('') + 'いいパシャチリンシュッドンビュンズザッスタッヒュオ!折り鶴夜を駆けろ眠らない街新発売深夜便受付中急げネオン祭限定百円雨のち晴れ配達中ソーダなみしゅわっと猫の手お貸し湯気朝まで月夜行き大漁魚市場五時かさ屋はれ屋上庭園はじめひとつどうぞ柿上へエレベーター点検狐の湯手ぶら音春近し町花まつり空くじら毎晩飛んで手紙まだ届きます海終点寝てよし急がば飛べ横丁ようこそ飲み食いらめん営業';
  try {
    await Promise.race([
      Promise.all([document.fonts.load(`900 64px "Noto Sans JP"`, all), document.fonts.load(`700 64px "Noto Sans JP"`, all), document.fonts.load(`64px "Bangers"`, 'PERFECT CHAIN')]),
      new Promise((r) => setTimeout(r, 2500)),
    ]);
  } catch { /* fall back to whatever is there */ }
}

const JP = '"Noto Sans JP", "Hiragino Sans", "Yu Gothic", sans-serif';
// vertical text: the long-vowel mark turns 90 degrees, as on real tategaki signs
function vchar(g, ch, x, y) {
  if (ch === 'ー' || ch === '〜') { g.save(); g.translate(x, y); g.rotate(Math.PI / 2); g.fillText(ch, 0, 0); g.restore(); }
  else g.fillText(ch, x, y);
}

// 8 x 2 atlas of 128 x 512 vertical signs
export function signAtlas() {
  const W = 1024, H = 1024, cw = 128, ch = 512;
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d');
  g.fillStyle = '#0b0716'; g.fillRect(0, 0, W, H);
  SHOPS.forEach(([kind, name], k) => {
    const x = (k % 8) * cw, y = Math.floor(k / 8) * ch;
    const neon = NEON[k % NEON.length], neon2 = NEON[(k * 3 + 1) % NEON.length];
    const dark = k % 3 === 0;
    // panel
    g.fillStyle = dark ? '#160c2c' : neon;
    g.fillRect(x + 6, y + 6, cw - 12, ch - 12);
    g.lineWidth = 6; g.strokeStyle = dark ? neon : '#160c2c';
    g.strokeRect(x + 9, y + 9, cw - 18, ch - 18);
    // top: the kind of shop, small band
    g.fillStyle = dark ? neon2 : '#160c2c';
    g.fillRect(x + 16, y + 18, cw - 32, 92);
    g.fillStyle = dark ? '#160c2c' : neon;
    g.textAlign = 'center'; g.textBaseline = 'middle';
    const kchars = [...kind];
    const ks = Math.min(40, 84 / kchars.length + 12);
    if (kchars.length <= 2) { g.font = `900 ${ks + 8}px ${JP}`; kchars.forEach((ch2, i) => vchar(g, ch2, x + cw / 2, y + 64 - (kchars.length - 1) * 20 + i * 40)); }
    else { g.font = `900 ${Math.min(30, 100 / kchars.length + 4)}px ${JP}`; const step = 84 / kchars.length; kchars.forEach((ch2, i) => vchar(g, ch2, x + cw / 2, y + 26 + step / 2 + i * step)); }
    // name, vertical, big
    const chars = [...name];
    const avail = ch - 150, size = Math.min(92, avail / chars.length - 6);
    g.font = `900 ${size}px ${JP}`;
    g.fillStyle = dark ? neon : '#160c2c';
    if (dark) { g.shadowColor = neon; g.shadowBlur = 14; }
    chars.forEach((ch2, i) => vchar(g, ch2, x + cw / 2, y + 130 + (i + 0.5) * (avail / chars.length)));
    g.shadowBlur = 0;
  });
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.NoColorSpace; t.anisotropy = 4; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter;
  return t;
}

// 4 x 4 billboard panels, 256 x 160 each: small posters for things that do not exist
export function screenAtlas() {
  const cw = 256, ch = 160;
  const c = document.createElement('canvas'); c.width = 1024; c.height = 640;
  const g = c.getContext('2d');
  const INK = '#160c2c', CR = '#fff6e0', MG = '#ff2b8f', CY = '#18d7ff', YE = '#ffd93a', RD = '#ff4a3c', GN = '#2fae7a', NV = '#23318f';
  const circ = (x, y, r, f) => { g.fillStyle = f; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
  const poly = (f, ...p) => { g.fillStyle = f; g.beginPath(); g.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.fill(); };
  const rays = (x, y, f, n = 14) => { g.fillStyle = f; for (let i = 0; i < n; i++) { const a = (i / n) * 6.283; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * 330, y + Math.sin(a) * 330); g.lineTo(x + Math.cos(a + 0.22) * 330, y + Math.sin(a + 0.22) * 330); g.fill(); } };
  const text = (s, x, y, size, f, o = {}) => { g.font = `${o.w || 900} ${size}px ${JP}`; g.textAlign = o.a || 'left'; g.textBaseline = 'alphabetic'; if (o.s) { g.lineWidth = size * 0.16; g.lineJoin = 'round'; g.strokeStyle = o.s; g.strokeText(s, x, y); } g.fillStyle = f; g.fillText(s, x, y); };
  const art = [
    () => { g.fillStyle = CY; g.fillRect(0, 0, cw, ch); rays(196, 84, '#7feaff'); g.save(); g.translate(196, 84); g.rotate(0.14); g.fillStyle = RD; g.fillRect(-25, -46, 50, 92); g.fillStyle = CR; g.fillRect(-25, -14, 50, 28); g.fillStyle = '#cfd6e6'; g.fillRect(-21, -53, 42, 8); text('波', 0, 10, 24, RD, { a: 'center' }); g.restore(); text('なみソーダ', 12, 74, 28, INK); text('しゅわっと、深夜。', 14, 104, 14, INK, { w: 700 }); },
    () => { g.fillStyle = INK; g.fillRect(0, 0, cw, ch); circ(190, 70, 54, YE); poly(INK, 150, 160, 150, 84, 160, 62, 172, 80, 204, 80, 216, 62, 226, 84, 226, 160); circ(178, 98, 6, YE); circ(200, 98, 6, YE); text('猫の手', 14, 76, 40, CR); text('お貸しします', 16, 108, 19, YE, { w: 700 }); },
    () => { g.fillStyle = RD; g.fillRect(0, 0, cw, ch); rays(180, 96, '#ff6a50'); g.fillStyle = CR; g.beginPath(); g.arc(180, 92, 56, 0, Math.PI); g.fill(); g.fillStyle = NV; g.fillRect(126, 98, 108, 8); g.fillStyle = YE; g.beginPath(); g.ellipse(180, 92, 54, 12, 0, 0, 7); g.fill(); circ(166, 88, 9, CR); circ(166, 88, 4, '#ff9a2b'); g.strokeStyle = CR; g.lineWidth = 5; for (let i = 0; i < 3; i++) { g.beginPath(); for (let k = 0; k < 20; k++) g.lineTo(160 + i * 20 + Math.sin(k * 0.5 + i) * 5, 72 - k * 2.6); g.stroke(); } text('湯気', 14, 84, 48, CR); text('朝まで。', 16, 116, 20, INK); },
    () => { g.fillStyle = NV; g.fillRect(0, 0, cw, ch); circ(70, 60, 34, CR); circ(84, 52, 30, NV); for (let i = 0; i < 26; i++) circ((i * 97) % 256, (i * 53) % 90, 1.4, CR); poly('#121a5c', 0, 160, 0, 120, 60, 104, 110, 126, 170, 96, 256, 122, 256, 160); text('月夜行き', 104, 84, 34, YE); text('MOON LINE', 106, 110, 16, CR, { w: 700 }); },
    () => { g.fillStyle = MG; g.fillRect(0, 0, cw, ch); g.fillStyle = CR; g.beginPath(); g.ellipse(170, 88, 66, 38, 0, 0, 7); g.fill(); poly(CR, 226, 88, 252, 60, 252, 114); circ(134, 80, 6, INK); g.strokeStyle = MG; g.lineWidth = 4; for (let i = 0; i < 3; i++) { g.beginPath(); g.arc(152 + i * 20, 88, 17, -1, 1); g.stroke(); } text('大漁', 12, 66, 42, INK); text('魚市場 五時', 12, 148, 18, CR, { w: 700 }); },
    () => { g.fillStyle = YE; g.fillRect(0, 0, cw, ch); for (let i = 0; i < 9; i++) { g.strokeStyle = NV; g.lineWidth = 3; g.beginPath(); g.moveTo(140 + i * 15, 8 + (i % 3) * 14); g.lineTo(134 + i * 15, 32 + (i % 3) * 14); g.stroke(); } g.fillStyle = RD; g.beginPath(); g.arc(196, 112, 48, Math.PI, 0); g.fill(); g.strokeStyle = INK; g.lineWidth = 5; g.beginPath(); g.moveTo(196, 110); g.lineTo(196, 146); g.arc(188, 146, 8, 0, Math.PI); g.stroke(); text('雨の日も', 12, 78, 30, INK); text('かさ屋 はれ', 12, 110, 18, INK, { w: 700 }); },
    () => { g.fillStyle = GN; g.fillRect(0, 0, cw, ch); for (let i = 0; i < 5; i++) poly(i % 2 ? '#1d7a5e' : '#58d29a', 130 + i * 26, 160, 150 + i * 26, 40 + (i % 3) * 18, 170 + i * 26, 160); text('屋上庭園', 12, 72, 32, CR); text('はじめました', 14, 104, 18, YE, { w: 700 }); },
    () => { g.fillStyle = CR; g.fillRect(0, 0, cw, ch); circ(190, 80, 50, RD); text('百円', 14, 92, 56, INK); text('ひとつ、どうぞ', 16, 126, 18, RD, { w: 700 }); text('柿', 190, 98, 50, CR, { a: 'center' }); },
    () => { g.fillStyle = '#3b1d78'; g.fillRect(0, 0, cw, ch); poly(RD, 170, 30, 226, 84, 200, 84, 200, 140, 140, 140, 140, 84, 114, 84); text('上へ', 14, 88, 46, CY); text('エレベーター点検中', 14, 118, 12, CR, { w: 700 }); },
    () => { g.fillStyle = '#ff9a3c'; g.fillRect(0, 0, cw, ch); poly(CR, 150, 130, 162, 60, 178, 84, 202, 84, 218, 60, 230, 130); poly('#ff6a2b', 162, 60, 178, 84, 164, 92); poly('#ff6a2b', 218, 60, 202, 84, 216, 92); circ(176, 104, 5, INK); circ(204, 104, 5, INK); circ(190, 118, 4, INK); text('狐の湯', 12, 78, 36, INK); text('手ぶらでどうぞ', 14, 108, 17, INK, { w: 700 }); },
    () => { g.fillStyle = INK; g.fillRect(0, 0, cw, ch); g.lineWidth = 7; [MG, CY, YE].forEach((q, i) => { g.strokeStyle = q; g.beginPath(); for (let k = 0; k <= 64; k++) g.lineTo(k * 4, 112 + i * 14 - Math.abs(Math.sin(k * 0.45 + i)) * (30 - Math.abs(k - 32) * 0.7)); g.stroke(); }); text('夜の音', 14, 66, 40, CR); text('RADIO 80.9', 150, 40, 14, YE, { w: 700 }); },
    () => { g.fillStyle = '#ffb3cf'; g.fillRect(0, 0, cw, ch); for (let i = 0; i < 9; i++) { const x = 140 + (i * 47) % 110, y = 16 + (i * 31) % 120; for (let k = 0; k < 5; k++) circ(x + Math.cos(k * 1.257) * 9, y + Math.sin(k * 1.257) * 9, 6.5, CR); circ(x, y, 4, MG); } text('春、近し', 12, 84, 34, INK); text('庭園町 花まつり', 14, 112, 16, MG); },
    () => { g.fillStyle = CY; g.fillRect(0, 0, cw, ch); g.fillStyle = CR; g.beginPath(); g.ellipse(176, 92, 70, 40, 0, Math.PI, 0); g.fill(); g.fillStyle = NV; g.beginPath(); g.ellipse(176, 92, 70, 36, 0, 0, Math.PI); g.fill(); poly(NV, 240, 92, 254, 60, 256, 100); circ(130, 84, 5, INK); g.strokeStyle = CR; g.lineWidth = 5; g.beginPath(); g.arc(166, 40, 14, 3.4, 5.6); g.stroke(); text('空のくじら', 10, 42, 24, INK); text('毎晩 飛んでます', 10, 148, 16, INK, { w: 700 }); },
    () => { g.fillStyle = RD; g.fillRect(0, 0, cw, ch); g.fillStyle = CR; g.fillRect(12, 12, cw - 24, ch - 24); text('糸', 60, 108, 84, RD, { a: 'center' }); text('手紙、', 112, 72, 30, INK); text('まだ届きます。', 112, 104, 18, INK, { w: 700 }); },
    () => { g.fillStyle = '#1d6f7a'; g.fillRect(0, 0, cw, ch); for (let i = 0; i < 6; i++) { g.strokeStyle = '#6fe0d2'; g.lineWidth = 4; g.beginPath(); for (let k = 0; k < 30; k++) g.lineTo(k * 9, 104 + i * 11 + Math.sin(k * 0.7 + i) * 4); g.stroke(); } circ(198, 58, 28, YE); text('海まで', 12, 62, 36, CR); text('終点まで寝ててよし', 14, 86, 14, CR, { w: 700 }); },
    () => { g.fillStyle = YE; g.fillRect(0, 0, cw, ch); rays(128, 80, '#ffe98a', 18); text('急がば', 128, 72, 42, INK, { a: 'center' }); text('飛べ', 128, 132, 58, RD, { a: 'center', s: CR }); },
  ];
  art.forEach((f, k) => { g.save(); g.beginPath(); g.rect((k % 4) * cw, Math.floor(k / 4) * ch, cw, ch); g.clip(); g.translate((k % 4) * cw, Math.floor(k / 4) * ch); f(); g.strokeStyle = INK; g.lineWidth = 6; g.strokeRect(0, 0, cw, ch); g.restore(); });
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.NoColorSpace; t.flipY = false; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = 4;
  return t;
}

// the gate over Neon Row, the stall's curtain and its lantern, on one strip
export function placeTexture() {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = '#160c2c'; g.fillRect(0, 0, 1024, 160);
  g.strokeStyle = '#ff2b8f'; g.lineWidth = 10; g.strokeRect(10, 10, 1004, 140);
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.font = `900 96px ${JP}`; g.fillStyle = '#ffd93a'; g.shadowColor = '#ff7a3d'; g.shadowBlur = 18; g.fillText('ネオン横丁', 400, 84); g.shadowBlur = 0;
  g.font = `900 38px ${JP}`; g.fillStyle = '#18d7ff'; g.fillText('ようこそ', 820, 60); g.fillStyle = '#fff6e0'; g.fillText('飲み食い', 820, 108);
  g.fillStyle = '#23318f'; g.fillRect(0, 160, 640, 96); // noren
  g.fillStyle = '#fff6e0'; g.font = `900 62px ${JP}`; ['ら', 'ー', 'め', 'ん'].forEach((s, i) => { g.save(); g.translate(80 + i * 160, 210); g.fillText(s, 0, 0); g.restore(); });
  g.fillStyle = '#160c2c'; for (const x of [158, 318, 478]) g.fillRect(x, 160, 4, 96);
  g.fillStyle = '#ff4a3c'; g.fillRect(640, 160, 192, 96); g.fillStyle = '#fff6e0'; g.font = `900 56px ${JP}`; g.fillText('はな', 736, 210);
  g.fillStyle = '#ffd93a'; g.fillRect(832, 160, 192, 96); g.fillStyle = '#160c2c'; g.font = `900 40px ${JP}`; g.fillText('営業中', 928, 210);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.NoColorSpace; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = 4;
  return t;
}

// onomatopoeia stickers: thick ink outline, offset print shadow
export function stickerTexture(text, fill = '#ffe14a', shadow = '#ff2bd6', latin = false) {
  const c = document.createElement('canvas'); c.width = 512; c.height = 256;
  const g = c.getContext('2d');
  g.textAlign = 'center'; g.textBaseline = 'middle';
  const size = latin ? 120 : Math.min(150, 420 / Math.max(2, [...text].length) + 40);
  g.font = latin ? `${size}px "Bangers", "Rajdhani", sans-serif` : `900 ${size}px ${JP}`;
  g.translate(256, 132); g.rotate(-0.08);
  g.lineJoin = 'round';
  g.lineWidth = 26; g.strokeStyle = shadow; g.strokeText(text, 10, 10);
  g.fillStyle = shadow; g.fillText(text, 10, 10);
  g.lineWidth = 22; g.strokeStyle = '#140a2a'; g.strokeText(text, 0, 0);
  g.fillStyle = fill; g.fillText(text, 0, 0);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.NoColorSpace;
  return t;
}

// the courier's pack decal: an invented knot mark and 糸
export function packTexture() {
  const c = document.createElement('canvas'); c.width = 128; c.height = 128;
  const g = c.getContext('2d');
  g.fillStyle = '#ff2bd6'; g.fillRect(0, 0, 128, 128);
  g.fillStyle = '#fff6e0'; g.fillRect(0, 50, 128, 14);
  g.fillStyle = '#140a2a'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.font = `900 64px ${JP}`; g.fillText('糸', 64, 60);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.NoColorSpace;
  return t;
}
