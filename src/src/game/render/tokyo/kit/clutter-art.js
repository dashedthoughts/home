// One picture sheet for the street furniture: drinks behind glass, walking figures, lantern characters, grilles, leaves.
// Every name and label is made up. Drawn once, shared by every part.
import * as THREE from 'three';
import { dice } from './life-lib.js';

const W = 2048, H = 1280, JP = '"Noto Sans JP", "Hiragino Sans", "Yu Gothic", "Noto Sans CJK JP", IPAGothic, sans-serif', EN = 'Rajdhani, "Chakra Petch", "Arial Narrow", sans-serif';
export const FLAGS = ['ramen', 'yaki', 'open'], STANDS = ['coffee', 'bar', 'kara', 'sake'], LANTERNS = ['sake', 'fest', 'yaki'], VENDS = 4;
let art = null;
export function sheet() {
  if (art) return art;
  const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d', { willReadFrequently: false }), uv = {}, cells = [];
  let px = 0, py = 0, rh = 0; const defs = [], cell = (n, w, h, f) => defs.push([n, w, h, f]);
  const box = (x, y, w, h, f) => { g.fillStyle = f; g.fillRect(x, y, w, h); }, txt = (s, x, y, f, col, al = 'center') => { g.font = f; g.fillStyle = col; g.textAlign = al; g.textBaseline = 'middle'; g.fillText(s, x, y); };
  const down = (s, x, y0, y1, size, col, face = JP) => { const ch = [...s], st = (y1 - y0) / ch.length; ch.forEach((q, i) => txt(q === 'ー' ? '｜' : q, x, y0 + st * (i + 0.5), `900 ${Math.min(size, st * 0.95)}px ${face}`, col)); };
  const grad = (x0, x1, a) => { const q = g.createLinearGradient(x0, 0, x1, 0); a.forEach(([t, col]) => q.addColorStop(t, col)); return q; };

  // ---- vending machines: the lit window and the door under it
  const DRINKS = [['#e8f0ea', '#1f7a4a', '緑'], ['#1d120c', '#c79a55', '珈'], ['#c21f2c', '#ffffff', 'HA'], ['#1f5fb0', '#ffffff', '水'], ['#f4b81c', '#8a2a10', '檸'], ['#f3efe6', '#5a3a22', '乳'], ['#2b2f7a', '#ffd84a', '夜'], ['#e8772a', '#ffffff', '橙'], ['#7fc8e8', '#ffffff', '雲'], ['#111418', '#e03a3a', 'NO'], ['#d8e8b0', '#3a7a30', '茶'], ['#6a2a5a', '#ffd0e0', '葡']];
  const can = (x, y, w, h, [bod, ink, ch], tall, r) => { // one bottle or can, round and lit from above
    const lid = tall ? h * 0.2 : h * 0.06, m = x + w / 2; g.fillStyle = bod;
    if (tall) { g.beginPath(); g.moveTo(m - w * 0.17, y + lid * 0.45); g.lineTo(m + w * 0.17, y + lid * 0.45); g.lineTo(m + w * 0.2, y + lid); g.quadraticCurveTo(x + w, y + lid * 1.3, x + w, y + lid * 2.1); g.lineTo(x + w, y + h); g.lineTo(x, y + h); g.lineTo(x, y + lid * 2.1); g.quadraticCurveTo(x, y + lid * 1.3, m - w * 0.2, y + lid); g.fill(); box(m - w * 0.2, y, w * 0.4, lid * 0.5, ink); }
    else { g.fillRect(x, y + lid, w, h - lid * 2); g.fillStyle = '#c8ccd2'; g.fillRect(x + w * 0.07, y, w * 0.86, lid); g.fillRect(x + w * 0.05, y + h - lid, w * 0.9, lid); }
    const l0 = y + h * (tall ? 0.46 : 0.18), lh = h * (tall ? 0.36 : 0.6); box(x, l0, w, lh, tall ? ink : bod); if (!tall) { g.fillStyle = ink; g.beginPath(); g.ellipse(m, l0 + lh * 0.45, w * 0.36, lh * 0.34, 0, 0, 7); g.fill(); }
    txt(ch, m, l0 + lh * 0.46, `900 ${w * 0.56}px ${JP}`, bod);
    g.fillStyle = grad(x, x + w, [[0, 'rgba(0,0,0,.55)'], [0.2, 'rgba(255,255,255,.28)'], [0.34, 'rgba(255,255,255,.1)'], [0.7, 'rgba(0,0,0,.05)'], [1, 'rgba(0,0,0,.6)']]); g.fillRect(x, y + lid * (tall ? 1.6 : 0), w, h - lid * (tall ? 1.6 : 0)); void r;
  };
  const machines = [['#f1f3f4', '#d8dde2', '#1766b8', 'つめた〜い', '夜霧'], ['#b51c25', '#8c141c', '#ffffff', 'あったか〜い', 'HARE'], ['#17336e', '#10244e', '#ffd23a', 'つめた〜い', 'KUMO'], ['#17191d', '#0e1013', '#ff4a6a', 'つめた〜い', '月波']];
  machines.forEach(([bod, dark, ink, word, name], k) => {
    const r = dice(k * 31 + 5);
    cell(`vendW${k}`, 380, 400, (w, h) => {
      const bgk = g.createLinearGradient(0, 0, 0, h); bgk.addColorStop(0, '#ffffff'); bgk.addColorStop(1, '#c9dcea'); g.fillStyle = bgk; g.fillRect(0, 0, w, h); const hd = 40; box(0, 0, w, hd, bod); txt(name, 16, hd / 2 + 1, `900 30px ${JP}`, k ? '#fff' : ink, 'left'); txt('DRINK CORNER', w - 14, hd / 2 + 1, `700 20px ${EN}`, k ? '#fff' : ink, 'right');
      const rows = 3, rowH = (h - hd) / rows; for (let i = 0; i < rows; i++) {
        const y0 = hd + i * rowH, tall = i < 2, n = tall ? 9 : 10, cw = (w - 16) / n, warm = i === 2 || k === 1; let d = 0, left = 0; box(0, y0, w, 6, 'rgba(60,80,100,.35)');
        for (let j = 0; j < n; j++) { if (!left) { d = Math.floor(r() * DRINKS.length); left = 1 + Math.floor(r() * 3); } left--; const cx = 8 + j * cw; can(cx + cw * 0.13, y0 + (tall ? 12 : 26), cw * 0.74, rowH - (tall ? 46 : 60), DRINKS[d], tall, r); box(cx + 2, y0 + rowH - 32, cw - 4, 11, '#fff'); txt(['130', '160', '140', '110', '180'][Math.floor(r() * 5)], cx + cw / 2, y0 + rowH - 26, `700 11px ${EN}`, '#222'); box(cx + 5, y0 + rowH - 18, cw - 10, 12, warm ? '#d8282a' : '#1b7fd8'); box(cx + cw * 0.38, y0 + rowH - 15, cw * 0.24, 5, r() < 0.12 ? '#ff5a3a' : '#e8f8ff'); }
        box(0, y0 + rowH - 5, w, 5, '#7e8a94');
      }
      txt(word, w / 2, h - 4 - rowH - 2, `900 1px ${JP}`, ink);
    });
    cell(`vendD${k}`, 380, 300, (w, h) => {
      box(0, 0, w, h, bod); g.fillStyle = grad(0, w, [[0, 'rgba(0,0,0,.25)'], [0.06, 'rgba(255,255,255,.12)'], [0.9, 'rgba(0,0,0,0)'], [1, 'rgba(0,0,0,.3)']]); g.fillRect(0, 0, w, h);
      g.save(); g.beginPath(); g.rect(12, 12, 236, 150); g.clip(); box(0, 0, 260, 180, dark); g.fillStyle = ink; for (let i = 0; i < 5; i++) { g.globalAlpha = 0.2 + i * 0.16; g.beginPath(); g.ellipse(130, 190 - i * 8, 220 - i * 40, 110 - i * 18, 0, 0, 7); g.fill(); } g.globalAlpha = 1; txt(name, 130, 62, `900 64px ${JP}`, '#fff'); txt(word, 130, 122, `900 24px ${JP}`, k === 0 ? '#fff' : bod); g.restore();
      box(268, 14, 98, 146, '#c4c9ce'); box(276, 22, 82, 34, '#0a0c0e'); txt('¥ 160', 317, 40, `700 24px ${EN}`, '#ff6a3a'); box(280, 66, 46, 9, '#0c0d0f'); box(336, 64, 18, 26, '#14161a'); box(280, 84, 40, 22, '#1c4aa0'); txt('IC', 300, 96, `700 18px ${EN}`, '#fff'); g.fillStyle = '#3cff8a'; g.beginPath(); g.arc(348, 104, 5, 0, 7); g.fill(); box(280, 122, 72, 6, '#8d949b'); g.fillStyle = '#8d949b'; g.beginPath(); g.arc(300, 146, 9, 0, 7); g.fill();
      box(24, 190, 330, 74, '#0a0b0d'); g.fillStyle = 'rgba(150,170,190,.18)'; g.fillRect(30, 196, 318, 34); box(24, 262, 330, 4, '#5a6066'); box(0, h - 14, w, 14, '#1a1c1f');
    });
  });
  // ---- people signals: standing, walking. Dots, like the real lamps
  const dots = (w, h, col, draw) => { box(0, 0, w, h, '#050607'); g.fillStyle = '#fff'; draw(); const im = g.getImageData(cur[0], cur[1], w, h), D = im.data; box(0, 0, w, h, '#050607'); const st = 4; g.fillStyle = col; for (let y = 3; y < h; y += st) for (let x = 3; x < w; x += st) if (D[(y * w + x) * 4] > 128) { g.beginPath(); g.arc(x, y, 1.75, 0, 7); g.fill(); } };
  let cur = [0, 0]; const limb = (pts, wd) => { g.lineWidth = wd; g.lineCap = g.lineJoin = 'round'; g.strokeStyle = '#fff'; g.beginPath(); pts.forEach((p, i) => (i ? g.lineTo(...p) : g.moveTo(...p))); g.stroke(); };
  cell('wait', 124, 124, (w, h) => dots(w, h, '#ff2a1c', () => { g.beginPath(); g.arc(62, 24, 11, 0, 7); g.fill(); limb([[62, 46], [62, 72]], 24); limb([[47, 46], [43, 74]], 8); limb([[77, 46], [81, 74]], 8); limb([[56, 74], [55, 110]], 11); limb([[68, 74], [69, 110]], 11); }));
  cell('walk', 124, 124, (w, h) => dots(w, h, '#1effa0', () => { g.beginPath(); g.arc(66, 22, 11, 0, 7); g.fill(); limb([[64, 44], [60, 68]], 20); limb([[60, 44], [42, 56], [36, 72]], 8); limb([[70, 44], [82, 60], [94, 64]], 8); limb([[58, 70], [44, 88], [32, 108]], 11); limb([[63, 70], [78, 88], [82, 110]], 11); }));
  cell('lens', 92, 92, (w, h) => { box(0, 0, w, h, '#000'); g.fillStyle = '#fff'; for (let i = 0; i < 9; i++) { const n = i ? i * 6 : 1; for (let j = 0; j < n; j++) { const a = (j / n) * 6.283; g.beginPath(); g.arc(46 + Math.cos(a) * i * 5, 46 + Math.sin(a) * i * 5, 2.1, 0, 7); g.fill(); } } });
  cell('stripe', 124, 124, (w, h) => { box(0, 0, w, h, '#e8b400'); g.fillStyle = '#121212'; for (let i = -2; i < 4; i++) { g.beginPath(); g.moveTo(i * 62, h); g.lineTo(i * 62 + 31, h); g.lineTo(i * 62 + 31 + h, 0); g.lineTo(i * 62 + h, 0); g.fill(); } });
  cell('cover', 188, 188, (w, h) => { box(0, 0, w, h, '#3a3c3f'); const m = 94; g.strokeStyle = '#17181a'; g.lineWidth = 5; for (const q of [88, 78]) { g.beginPath(); g.arc(m, m, q, 0, 7); g.stroke(); } g.save(); g.beginPath(); g.arc(m, m, 74, 0, 7); g.clip(); g.lineWidth = 4; for (let y = 0; y < 9; y++) for (let x = -1; x < 9; x++) for (const q of [13, 8, 3]) { g.beginPath(); g.arc(x * 28 + (y % 2) * 14, 30 + y * 15, q, Math.PI, 0); g.stroke(); } g.restore(); });
  cell('grille', 188, 188, (w, h) => { box(0, 0, w, h, '#a9aca9'); g.fillStyle = '#0b0c0d'; g.beginPath(); g.arc(94, 94, 84, 0, 7); g.fill(); g.strokeStyle = '#26282a'; g.lineWidth = 26; for (let i = 0; i < 3; i++) { const a = i * 2.094; g.beginPath(); g.moveTo(94, 94); g.quadraticCurveTo(94 + Math.cos(a + 0.5) * 44, 94 + Math.sin(a + 0.5) * 44, 94 + Math.cos(a) * 72, 94 + Math.sin(a) * 72); g.stroke(); } g.strokeStyle = '#8d908e'; g.lineWidth = 2; for (let q = 14; q < 86; q += 8) { g.beginPath(); g.arc(94, 94, q, 0, 7); g.stroke(); } g.lineWidth = 3; for (let i = 0; i < 6; i++) { const a = i * 1.047; g.beginPath(); g.moveTo(94, 94); g.lineTo(94 + Math.cos(a) * 85, 94 + Math.sin(a) * 85); g.stroke(); } });
  cell('leaf', 252, 252, (w, h) => { g.clearRect(0, 0, w, h); const r = dice(77); g.strokeStyle = '#3a2c1e'; for (let b = 0; b < 7; b++) { const a = -2.6 + b * 0.36, ex = 126 + Math.cos(a) * 112, ey = 246 + Math.sin(a) * 200; g.lineWidth = 3; g.beginPath(); g.moveTo(126, 250); g.quadraticCurveTo(126 + (ex - 126) * 0.3, 150, ex, ey); g.stroke(); for (let i = 0; i < 26; i++) { const t = 0.25 + 0.78 * r(), x = 126 + (ex - 126) * t * t * 0.9 + (r() - 0.5) * 34, y = 250 + (ey - 250) * t + (r() - 0.5) * 30, s = 9 + r() * 8, q = r() * 6.28, l = 0.5 + r() * 0.5; g.fillStyle = `rgb(${90 * l + 40},${125 * l + 40},${50 * l + 14})`; g.save(); g.translate(Math.max(14, Math.min(238, x)), Math.max(14, Math.min(238, y))); g.rotate(q); g.beginPath(); g.moveTo(-s, 0); g.quadraticCurveTo(0, -s * 0.62, s, 0); g.quadraticCurveTo(0, s * 0.62, -s, 0); g.fill(); g.restore(); } } });
  [['酒', '酒'], ['祭', '祭'], ['やきとり', 'やきとり']].forEach(([s], k) => cell(`lant${k}`, 252, 188, (w, h) => { box(0, 0, w, h, '#ff2a12'); const q = g.createLinearGradient(0, 0, 0, h); q.addColorStop(0, 'rgba(60,0,0,.7)'); q.addColorStop(0.3, 'rgba(255,120,40,.35)'); q.addColorStop(0.7, 'rgba(255,120,40,.35)'); q.addColorStop(1, 'rgba(60,0,0,.75)'); g.fillStyle = q; g.fillRect(0, 0, w, h); for (const x of [63, 189]) k < 2 ? txt(s, x, 98, `900 92px ${JP}`, '#150202') : down(s, x, 14, 176, 44, '#150202'); g.fillStyle = 'rgba(40,0,0,.45)'; for (let y = 0; y < h; y += 13) g.fillRect(0, y, w, 2.5); }));
  [['らーめん', '#c4161c', '#fff'], ['やきとり', '#17181c', '#ffb428'], ['営業中', '#0f5a3c', '#fff']].forEach(([s, bk, fg], k) => cell(`flag${k}`, 108, 380, (w, h) => { box(0, 0, w, h, bk); box(6, 6, w - 12, 5, fg); box(6, h - 11, w - 12, 5, fg); down(s, w / 2, 22, h - 22, 84, fg); }));
  [['珈琲', '#f6ead2', '#4a2410', 'COFFEE'], ['酒場', '#1a0c2a', '#ff5ab0', 'BAR 2F'], ['歌', '#fff24a', '#d01a3a', 'ROOM 24H'], ['地酒', '#e8f4ff', '#14305a', 'B1F']].forEach(([s, bk, fg, e], k) => cell(`stand${k}`, 156, 380, (w, h) => { const q = g.createLinearGradient(0, 0, 0, h); q.addColorStop(0, bk); q.addColorStop(1, bk); g.fillStyle = q; g.fillRect(0, 0, w, h); g.strokeStyle = fg; g.lineWidth = 5; g.strokeRect(8, 8, w - 16, h - 16); down(s, w / 2, 26, 280, 108, fg); box(16, 292, w - 32, 46, fg); txt(e, w / 2, 316, `700 30px ${EN}`, bk); txt('→', w / 2, 356, `900 26px ${JP}`, fg); }));
  cell('bin', 124, 188, (w, h) => { box(0, 0, w, h, '#aeb4b8'); g.fillStyle = '#0a0b0c'; for (const x of [36, 88]) { g.beginPath(); g.arc(x, 44, 19, 0, 7); g.fill(); } box(10, 84, w - 20, 34, '#1766b8'); txt('缶・びん', w / 2, 102, `900 24px ${JP}`, '#fff'); for (let y = 130; y < 182; y += 9) box(14, y, w - 28, 3, '#8b9195'); });
  cell('crate', 156, 124, (w, h) => { box(0, 0, w, h, '#fff'); g.fillStyle = '#333'; for (let i = 0; i < 4; i++) for (const y of [8, 88]) g.fillRect(10 + i * 36, y, 26, 26); txt('月波', w / 2, 62, `900 44px ${JP}`, '#444'); });
  cell('plate', 92, 188, (w, h) => { box(0, 0, w, h, '#0e4a8a'); g.strokeStyle = '#fff'; g.lineWidth = 3; g.strokeRect(5, 5, w - 10, h - 10); down('坂下三丁目', w / 2, 12, 132, 26, '#fff'); txt('7', w / 2, 156, `700 40px ${EN}`, '#fff'); });
  cell('white', 12, 12, (w, h) => box(0, 0, w, h, '#fff'));

  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  const paint = () => { g.clearRect(0, 0, W, H); for (const [x, y, w, h, f] of cells) { cur = [x, y]; g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.translate(x, y); f(w, h); g.restore(); } tex.needsUpdate = true; };
  for (const [n, w, h, f] of defs.sort((a, b) => b[2] - a[2])) { if (px + w > W) { px = 0; py += rh + 4; rh = 0; } cells.push([px, py, w, h, f]); uv[n] = [(px + 1) / W, 1 - (py + h - 1) / H, (px + w - 1) / W, 1 - (py + 1) / H]; px += w + 4; rh = Math.max(rh, h); } // tallest first, so the shelves fill
  if (py + rh > H) throw new Error('clutter-art: the sheet is full');
  paint(); document.fonts?.load?.('900 60px "Noto Sans JP"', '酒祭珈琲').then((l) => l.length && paint()).catch(() => {});
  const wt = uv.white; art = { tex, uv, white: [(wt[0] + wt[2]) / 2, (wt[1] + wt[3]) / 2], used: py + rh, canvas: c }; return art;
}
