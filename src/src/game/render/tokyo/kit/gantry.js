// Expressway signs: gantries over the lanes and boards by the road. Green, white lettering in Japanese and Latin, a plain numbered
// badge for the route (our own shape, nobody's emblem), arrows, distances, and the amber message board. All text comes from options.
import * as THREE from 'three';
import { Beams, Solids, Lamps, part } from './marks-lib.js';
import { finish } from '../../batch.js';

/** places a sign may name with one word: to: 'shibuya' */
export const PLACES = {
  shibuya: ['渋谷', 'Shibuya'], shinjuku: ['新宿', 'Shinjuku'], shibakoen: ['芝公園', 'Shibakoen'], daikoku: ['大黒', 'Daikoku'], ginza: ['銀座', 'Ginza'], haneda: ['羽田', 'Haneda'],
  roppongi: ['六本木', 'Roppongi'], ariake: ['有明', 'Ariake'], daiba: ['台場', 'Daiba'], yokohama: ['横浜', 'Yokohama'], ikebukuro: ['池袋', 'Ikebukuro'], ueno: ['上野', 'Ueno'], hakozaki: ['箱崎', 'Hakozaki'],
  kasumigaseki: ['霞が関', 'Kasumigaseki'], yoyogi: ['代々木', 'Yoyogi'], meguro: ['目黒', 'Meguro'], shinagawa: ['品川', 'Shinagawa'], tokyo: ['東京', 'Tokyo'],
  bayshore: ['湾岸線', 'Bayshore Route'], loop: ['都心環状線', 'Inner Loop'], parking: ['大黒パーキング', 'Daikoku Parking Area'], bridge: ['港の大橋', 'Harbour Bridge'],
};
const GREEN = '#00703c', JP = '"Noto Sans JP", "Hiragino Sans", "Yu Gothic", "Noto Sans CJK JP", "WenQuanYi Zen Hei", sans-serif', EN = 'Inter, "Helvetica Neue", Helvetica, Arial, sans-serif';
const ANG = { up: 0, upright: 45, right: 90, downright: 135, down: 180, downleft: 225, left: 270, upleft: 315 };
const place = (s) => { const p = s.to && PLACES[s.to]; return { jp: s.jp ?? p?.[0] ?? '', en: s.en ?? p?.[1] ?? '' }; };

// ---------------------------------------------------------------- lettering, in metres
function text(g, t, x, y, size, { font = EN, weight = 600, align = 'left', max = 99, color = '#f7faf6', space = 0 } = {}) {
  g.save(); g.fillStyle = color; g.font = `${weight} 100px ${font}`; g.textAlign = 'left'; g.textBaseline = 'alphabetic'; if ('letterSpacing' in g) g.letterSpacing = `${space * 100}px`;
  let w = (g.measureText(t).width * size) / 100; const fit = Math.min(1, max / w), k = Math.max(fit, 0.84), z = Math.min(1, fit / 0.84); size *= z; w *= z; g.translate(align === 'center' ? x - (w * k) / 2 : align === 'right' ? x - w * k : x, y); g.scale((size / 100) * k, size / 100); g.fillText(t, 0, 0); g.restore(); return w * k;
}
function arrow(g, x, y, s, dir) { // s = overall length
  g.save(); g.translate(x, y); g.rotate(((typeof dir === 'number' ? dir : ANG[dir] ?? 0) * Math.PI) / 180); g.fillStyle = '#f7faf6'; g.beginPath();
  for (const [i, [px, py]] of [[0, -0.5], [0.36, -0.08], [0.36, 0.13], [0.095, -0.17], [0.095, 0.5], [-0.095, 0.5], [-0.095, -0.17], [-0.36, 0.13], [-0.36, -0.08]].entries()) g[i ? 'lineTo' : 'moveTo'](px * s, py * s); g.closePath(); g.fill(); g.restore();
}
const rr = (g, x, y, w, h, r) => { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); };
function badge(g, x, y, s, t) { // the route number: a white plate with a cut foot
  const w = s * (t.length > 2 ? 1.5 : 1.1); g.fillStyle = '#f7faf6'; g.beginPath(); g.moveTo(x + s * 0.1, y); g.lineTo(x + w - s * 0.1, y); g.lineTo(x + w, y + s * 0.12); g.lineTo(x + w, y + s * 0.74); g.lineTo(x + w * 0.5, y + s); g.lineTo(x, y + s * 0.74); g.lineTo(x, y + s * 0.12); g.closePath(); g.fill();
  text(g, t, x + w / 2, y + s * 0.67, s * (t.length > 2 ? 0.46 : 0.62), { align: 'center', weight: 800, color: GREEN, font: /[^\x00-\x7f]/.test(t) ? JP : EN, max: w * 0.84 }); return w;
}
const plate = (g, w, h, c = GREEN) => { g.fillStyle = c; g.fillRect(0, 0, w, h); g.strokeStyle = '#f7faf6'; g.lineWidth = 0.045; rr(g, 0.075, 0.075, w - 0.15, h - 0.15, 0.17); g.stroke(); };

const DRAW = {
  /** one or two destinations with an arrow: {to | jp, en, route, dist, arrow}, or rows: [...] of the same */
  guide(g, w, h, s) {
    plate(g, w, h, s.blue ? '#0b478f' : s.brown ? '#7a3a0a' : GREEN); const rows = s.rows || [s], side = s.arrow === 'right' || s.arrow === 'upright' ? 1 : -1, one = rows.length === 1, foot = one && ['up', 'down'].includes(s.arrow ?? 'up') && s.arrow !== null;
    const aw = foot || s.arrow === null ? 0 : Math.min(h * 0.42, 1.12), x0 = 0.3 + (side < 0 ? aw : 0), W = w - 0.6 - aw, H = (h - 0.3 - (foot ? h * 0.27 : 0)) / rows.length;
    rows.forEach((r, i) => { const p = place(r), y = 0.17 + i * H, b = r.route ? badge(g, x0, y + H * 0.24, H * 0.36, String(r.route)) + 0.2 : 0, d = r.dist ? 1.05 : 0; text(g, p.jp, x0 + b, y + H * 0.57, H * 0.47, { font: JP, weight: 700, max: W - b - d, space: p.jp.length < 3 ? 0.12 : 0.02 }); text(g, p.en, x0 + b, y + H * 0.9, H * 0.25, { max: W - b - d }); if (r.dist) text(g, r.dist, x0 + W, y + H * 0.62, H * 0.32, { align: 'right', weight: 700, max: d }); });
    if (foot) arrow(g, w / 2, h - 0.2 - h * 0.13, h * 0.27, s.arrow ?? 'up'); else if (aw) arrow(g, side < 0 ? 0.24 + aw / 2 : w - 0.24 - aw / 2, h / 2, aw * 0.92, s.arrow);
  },
  /** the way off: a white tab saying exit, the name, how far, an arrow */
  exit(g, w, h, s) {
    plate(g, w, h); const p = place(s), a = s.arrow ?? 'upleft', aw = Math.min(h * 0.46, 1.2), H = h - 0.3; g.fillStyle = '#f7faf6'; rr(g, 0.28, 0.24, 1.95, H * 0.27, 0.06); g.fill(); text(g, '出口', 0.4, 0.24 + H * 0.215, H * 0.21, { font: JP, weight: 800, color: GREEN }); text(g, 'Exit', 2.12, 0.24 + H * 0.205, H * 0.17, { color: GREEN, align: 'right', weight: 700 });
    if (s.route) badge(g, 2.45, 0.22, H * 0.29, String(s.route)); if (s.dist) text(g, s.dist, w - 0.3, 0.24 + H * 0.22, H * 0.24, { align: 'right', weight: 700 });
    text(g, p.jp, 0.32, 0.17 + H * 0.69, H * 0.36, { font: JP, weight: 700, max: w - 0.75 - aw, space: 0.05 }); text(g, p.en, 0.32, 0.17 + H * 0.92, H * 0.19, { max: w - 0.75 - aw }); arrow(g, w - 0.28 - aw / 2, 0.3 + H * 0.66, aw, a);
  },
  /** how far to where: rows [{to, dist}] */
  distance(g, w, h, s) {
    plate(g, w, h); const rows = s.rows || [s], H = (h - 0.32) / rows.length; rows.forEach((r, i) => { const p = place(r), y = 0.16 + i * H, k = Math.min(H, 0.95), top = y + (H - k) / 2; text(g, p.jp, 0.3, top + k * 0.6, k * 0.5, { font: JP, weight: 700, max: w * 0.55, space: p.jp.length < 3 ? 0.3 : 0.03 }); text(g, p.en, 0.3, top + k * 0.9, k * 0.24, { max: w * 0.55 }); const n = String(r.dist).replace(/\s*km$/, ''); const u = text(g, 'km', w - 0.3, top + k * 0.72, k * 0.32, { align: 'right' }); text(g, n, w - 0.38 - u, top + k * 0.72, k * 0.62, { align: 'right', weight: 700 }); });
  },
  /** amber lamps on black: text, or lines: [a, b] */
  message(g, w, h, s, ppm) {
    g.fillStyle = '#07080a'; g.fillRect(0, 0, w, h); const lines = s.lines || [s.text || '']; const H = (h - 0.3) / lines.length;
    lines.forEach((t, i) => text(g, t, w / 2, 0.15 + (i + 0.8) * H, H * 0.78, { font: JP, weight: 700, align: 'center', max: w - 0.5, color: s.colors?.[i] || (i ? '#ffb020' : '#ff9a1e') }));
    g.fillStyle = 'rgba(0,0,0,.78)'; const st = 0.052, t = 0.017; for (let x = 0; x < w; x += st) g.fillRect(x, 0, t, h); for (let y = 0; y < h; y += st) g.fillRect(0, y, w, t);
  },
  /** the little plate that counts the kilometres */
  km(g, w, h, s) { plate(g, w, h); if (s.route) badge(g, w * 0.5 - h * 0.15, 0.13, h * 0.27, String(s.route)); text(g, s.text ?? '12.4', w / 2, h * (s.route ? 0.76 : 0.66), h * 0.34, { align: 'center', weight: 700, max: w - 0.2 }); },
  /** blue, for a parking area */
  parking(g, w, h, s) { plate(g, w, h, '#0c4a9e'); const p = place(s); g.fillStyle = '#f7faf6'; rr(g, 0.28, 0.28, h * 0.52, h * 0.52, 0.08); g.fill(); text(g, 'P', 0.28 + h * 0.26, 0.28 + h * 0.43, h * 0.48, { align: 'center', weight: 800, color: '#0c4a9e' }); const x = 0.5 + h * 0.52; text(g, p.jp, x, h * 0.45, h * 0.27, { font: JP, weight: 700, max: w - x - 0.25 }); text(g, p.en, x, h * 0.66, h * 0.15, { max: w - x - 0.25 }); if (s.dist) text(g, s.dist, x, h * 0.88, h * 0.18, { weight: 700 }); if (s.arrow) arrow(g, w - 0.5, h * 0.78, h * 0.3, s.arrow); },
};
const SIZE = { guide: (s) => [s.rows ? 5.4 : s.route && !['up', 'down'].includes(s.arrow ?? 'up') ? 5 : 4.6, s.rows ? 1.35 * s.rows.length + 0.3 : 2.7], exit: () => [4.6, 2.6], distance: (s) => [4.4, (s.rows?.length || 1) * 0.95 + 0.4], message: (s) => [6.4, (s.lines?.length || 1) * 0.95 + 0.4], km: () => [0.72, 0.9], parking: () => [4.4, 2] };

// ---------------------------------------------------------------- one sheet for all the signs, filled as they are asked for
let sheets = [];
class Sheet {
  constructor() {
    this.S = 2048; const c = document.createElement('canvas'); c.width = c.height = this.S; this.g = c.getContext('2d', { willReadFrequently: true }); this.cells = new Map(); this.x = this.y = this.row = 0; this.users = 0;
    this.tex = new THREE.CanvasTexture(c); this.tex.colorSpace = THREE.SRGBColorSpace; this.tex.anisotropy = 8; this.uniform = { value: this.tex };
  }
  put(s, w, h, ppm) {
    const key = JSON.stringify([s, w, h, ppm]), old = this.cells.get(key); if (old) return old.uv;
    const W = Math.ceil(w * ppm), H = Math.ceil(h * ppm); if (this.x + W > this.S) { this.x = 0; this.y += this.row + 4; this.row = 0; } if (this.y + H > this.S) return null;
    const c = { s, w, h, ppm, x: this.x, y: this.y, W, H, uv: [(this.x + 1) / this.S, 1 - (this.y + H - 1) / this.S, (this.x + W - 1) / this.S, 1 - (this.y + 1) / this.S] };
    this.x += W + 4; this.row = Math.max(this.row, H); this.cells.set(key, c); this.paint(c); this.font(s); return c.uv;
  }
  paint(c) { const g = this.g; g.save(); g.beginPath(); g.rect(c.x, c.y, c.W, c.H); g.clip(); g.translate(c.x, c.y); g.scale(c.ppm, c.ppm); (DRAW[c.s.kind || 'guide'] || DRAW.guide)(g, c.w, c.h, c.s, c.ppm); g.restore(); this.tex.needsUpdate = true; }
  font(s) { // the web font arrives in pieces, by character: ask for ours, then letter the sheet again, once for all of them
    const t = [...new Set([s, ...(s.rows || [])].flatMap((r) => [...place(r).jp, ...(r.text || ''), ...(r.lines || []).join('')]))].join('') + '出口', f = globalThis.document?.fonts; if (!f?.load) return;
    Promise.all([f.load('700 40px "Noto Sans JP"', t), f.load('600 40px Inter', 'Shibuya')]).then(() => { clearTimeout(this.wait); this.wait = setTimeout(() => { if (this.tex) for (const c of this.cells.values()) this.paint(c); }, 60); }).catch(() => {});
  }
  free() { if (--this.users <= 0) { sheets = sheets.filter((x) => x !== this); clearTimeout(this.wait); this.tex.dispose(); this.tex = null; } }
}
function sheetFor(list) { // every sign of one build must sit on one sheet
  for (const sh of [...sheets, null]) { const S = sh || new Sheet(); if (list.every((o) => (o.uv = S.put(o.s, o.w, o.h, o.ppm)))) { if (!sh) sheets.push(S); S.users++; return S; } if (!sh) throw new Error('too many signs for one sheet: build them in smaller groups'); }
}

// ---------------------------------------------------------------- steel
const STEEL = [0.3, 0.33, 0.33], DARK = [0.12, 0.13, 0.135], CON = [0.25, 0.25, 0.25];
const FACE = 0.12; // the lettering stands this far in front of the middle of a board, 7 cm clear of its backing: any closer and the two flicker through each other from down the road
/** a board, face to +z, its middle at x, y, z. lampsOn: a bar of floodlights in front of its lower edge */
function board(k, s, x, y, z, w, h, q, lampsOn) {
  k.signs.push({ s, w, h, ppm: q === 3 ? (w < 1.5 ? 180 : 96) : 60, k, at: k.S.n }); const m = s.kind === 'message';
  k.S.quad([x - w / 2, y - h / 2, z + FACE], [x + w / 2, y - h / 2, z + FACE], [x + w / 2, y + h / 2, z + FACE], [x - w / 2, y + h / 2, z + FACE], [1, 1, 1], m ? 0 : 1, { mode: m ? 6 : 5, seed: lampsOn ? 1 : 0.35, uv: [[0, 0], [1, 0], [1, 1], [0, 1]] });
  const e = 0.05; k.S.box(x, y, z, w + e, h + e, 0.1, DARK, 0.4); // its back and edge
  { const n = Math.max(1, Math.round(w / 1.4)), p = w / n; for (let i = 0; i < n; i++) k.S.box(x - w / 2 + (i + 0.5) * p, y, z - 0.062, p - 0.04, h - 0.04, 0.024, [0.3 + 0.05 * (i % 2), 0.32 + 0.05 * (i % 2), 0.33 + 0.05 * (i % 2)], 0.9, { skip: 'x' }); if (q > 1) k.S.box(x + w * 0.36, y - h * 0.34, z - 0.08, 0.36, 0.22, 0.01, [0.7, 0.68, 0.6], 0.9); } // from behind: bare zinc sheets side by side, and the works plate
  if (q > 1 && w > 1.5) { for (let i = 0; i < 4; i++) k.B.add([x - w / 2 + 0.1, y - h / 2 + 0.25 + (i * (h - 0.5)) / 3, z - 0.1], [x + w / 2 - 0.1, y - h / 2 + 0.25 + (i * (h - 0.5)) / 3, z - 0.1], 0.07, STEEL, { flood: 0.4 }); }
  if (m) { k.S.box(x, y + h / 2 + 0.05, z + 0.2, w + 0.1, 0.06, 0.4, DARK, 0.3); k.L.add(x, y, z + 0.3, w * 1.3, [0.12, 0.07, 0.015]); return; }
  if (!lampsOn) return;
  const n = Math.max(2, Math.round(w / 1.5)), ly = y - h / 2 - 0.48, lz = z + 0.8; k.B.add([x - w / 2, ly, lz], [x + w / 2, ly, lz], 0.06, STEEL, { flood: 0.5 });
  for (let i = 0; i < n; i++) { const lx = x - w / 2 + ((i + 0.5) * w) / n; k.B.add([lx, ly, z], [lx, ly, lz], 0.05, STEEL, { flood: 0.5 }); k.B.add([lx - 0.24, ly + 0.06, lz], [lx + 0.24, ly + 0.06, lz], 0.13, DARK, { flood: 0.4 }); k.B.add([lx - 0.2, ly + 0.14, lz - 0.02], [lx + 0.2, ly + 0.14, lz - 0.02], 0.06, [1, 0.96, 0.86], { glow: 2.4 }); if (q > 1) k.L.add(lx, ly + 0.15, lz, 1, [0.5, 0.48, 0.42]); }
}
const sized = (s) => { const [w, h] = (SIZE[s.kind || 'guide'] || SIZE.guide)(s); return [s.w || w, s.h || h]; };

function gantry(k, { width = 15, clear = 5.6, signs = [{ to: 'shibuya', route: '3', arrow: 'up' }], arm = 'span', lit = true }, q) {
  const { S, B, L } = k, sz = signs.map(sized), tall = Math.max(1.2, ...sz.map((v) => v[1])), beamY = clear + tall * 0.5, hw = width / 2, D = 0.55, HT = 0.62;
  const cant = arm === 'left' || arm === 'right', sd = arm === 'right' ? 1 : -1, x0 = cant && sd > 0 ? hw - width * 0.72 : -hw, x1 = cant && sd < 0 ? -hw + width * 0.72 : hw, posts = cant ? [sd * hw] : [-hw, hw], top = beamY + HT + 0.35;
  for (const x of posts) { // twin tubes tied together, on a block
    S.box(x, 0.35, 0, 1.1, 0.7, 1.9, CON, 0.7); for (const z of [-D, D]) { B.add([x, 0.6, z], [x, top, z], 0.3, STEEL, { flood: 0.7 }); S.box(x, 0.74, z, 0.55, 0.08, 0.55, STEEL, 0.7); }
    if (q > 1) for (let y = 1.4, i = 0; y < top - 0.6; y += 1.1, i++) { B.add([x, y, -D], [x, y, D], 0.1, STEEL, { flood: 0.6 }); B.add([x, y, i % 2 ? D : -D], [x, y + 1.1, i % 2 ? -D : D], 0.08, STEEL, { flood: 0.6 }); }
    if (q > 1) S.box(x, 1.6, D + 0.2, 0.34, 0.5, 0.14, [0.22, 0.24, 0.22], 0.7);
  }
  const n = Math.max(3, Math.round((x1 - x0) / 1.25)); // the boom: a four cornered truss
  for (const y of [beamY - HT, beamY + HT]) for (const z of [-D, D]) B.add([x0, y, z], [x1, y, z], 0.17, STEEL, { flood: 0.6 });
  for (let i = 0; i <= n; i++) { const x = x0 + ((x1 - x0) * i) / n, u = x + (x1 - x0) / n; for (const z of [-D, D]) { if (q > 1) B.add([x, beamY - HT, z], [x, beamY + HT, z], 0.08, STEEL, { flood: 0.6 }); if (i < n) B.add([x, beamY + (i % 2 ? HT : -HT), z], [u, beamY + (i % 2 ? -HT : HT), z], 0.09, STEEL, { flood: 0.6 }); } if (q > 1) for (const y of [-HT, HT]) { B.add([x, beamY + y, -D], [x, beamY + y, D], 0.07, STEEL, { flood: 0.6 }); if (i < n && q === 3) B.add([x, beamY + y, i % 2 ? D : -D], [u, beamY + y, i % 2 ? -D : D], 0.06, STEEL, { flood: 0.6 }); } }
  if (q === 3) { for (const y of [0.5, 1]) B.add([x0, beamY + HT + y, -D], [x1, beamY + HT + y, -D], 0.045, STEEL, { flood: 0.5 }); for (let i = 0; i <= n; i += 2) { const x = x0 + ((x1 - x0) * i) / n; B.add([x, beamY + HT, -D], [x, beamY + HT + 1, -D], 0.045, STEEL, { flood: 0.5 }); } } // the hand rail of the walkway
  const total = sz.reduce((a, v) => a + v[0], 0), gap = Math.min(0.6, Math.max(0.15, (x1 - x0 - 0.8 - total) / (signs.length + 1))); let x = (x0 + x1) / 2 - (total + gap * (signs.length - 1)) / 2;
  signs.forEach((s, i) => { const [w, h] = sz[i], cx = s.x ?? x + w / 2; x += w + gap; board(k, s, cx, clear + 0.35 + h / 2 + (tall - h) / 2, D + 0.28, w, h, q, lit); });
  if (cant) L.add(sd < 0 ? x1 : x0, beamY + HT + 0.2, 0, 1.2, [1.4, 0.06, 0.04], 0.2);
}
function post(k, { sign = { kind: 'distance', rows: [{ to: 'shibuya', dist: 3 }] }, bottom, lit = false }, q) {
  const { S, B } = k, [w, h] = sized(sign), small = w < 1.5, y0 = bottom ?? (small ? 1.1 : 2.3), n = small ? 1 : 2;
  for (let i = 0; i < n; i++) { const x = n === 1 ? 0 : (i ? 1 : -1) * w * 0.32; B.add([x, 0, 0], [x, y0 + h - 0.1, 0], small ? 0.07 : 0.15, STEEL, { flood: 0.6 }); S.box(x, 0.12, 0, small ? 0.26 : 0.5, 0.24, small ? 0.26 : 0.5, CON, 0.6); if (!small && q > 1) B.add([x, 0.2, -0.9], [x, y0 * 0.9, -0.05], 0.09, STEEL, { flood: 0.5 }); }
  board(k, sign, 0, y0 + h / 2, 0.14, w, h, q, lit);
}

const LOOK = `if (mode > 4.5 && mode < 5.5) { // a painted sheet: its own lamps from below, and it throws headlights straight back
  vec4 t = texture2D(map, vU.xy); float up = fract(vU.w) * 1.0; vec3 l = uAmb * .8 + vec3(1., .97, .9) * uGain * (floor(vU.w) > .5 ? .34 + .5 * spow(1. - up, 2.) : .3) + vec3(1., .98, .92) * headlight(vWp, n) * 2.2 * uGain; col = t.rgb * l; }
if (mode > 5.5 && mode < 6.5) { vec4 t = texture2D(map, vU.xy); col = t.rgb * 2.6 * uGain + vec3(.004); }`;
function letter(k) {
  const sheet = sheetFor(k.signs); // now that the sheet is known, point the boards at their cells
  for (const o of k.signs) { const [u0, v0, u1, v1] = o.uv, U = o.k.S.u; [[u0, v0, 0], [u1, v0, 0], [u1, v1, 0.98], [u0, v1, 0.98]].forEach(([u, v, up], i) => { const a = (o.at + i) * 4; U[a] = u; U[a + 1] = v; U[a + 3] = (U[a + 3] >= 0.99 ? 1 : 0) + up; }); }
  return sheet;
}
const kit = () => ({ S: new Solids(), B: new Beams(), L: new Lamps(), signs: [] });

/**
 * Many at once in three draw calls. list: [{ type: 'gantry' | 'post', at: [x, y, z], ry, ...that part's options }]. A driver going along -z reads a sign with ry 0.
 * gantry: width between the posts, clear (height under the boards), arm 'span' | 'left' | 'right', signs: [sign, ...].
 * post: sign, bottom (height of its lower edge). lit: true hangs lamps on it.
 * sign: { kind: 'guide' | 'exit' | 'distance' | 'message' | 'km' | 'parking', to: 'shibuya' or jp + en, route: 'C1', arrow: 'up' | 'upleft' | ... | degrees | null, dist: '500 m', rows: [...], w, h }  blue: a town street, brown: a short cut
 */
export const makeSigns = (o) => finish(signsSteps(o));
export function* signsSteps({ list = [], quality = 'high', light = 1, haze = 1 } = {}) {
  const q = quality === 'high' ? 3 : quality === 'mid' ? 2 : 1, parts = []; for (const o of list) { const k = kit(); (o.type === 'post' ? post : gantry)(k, o, q); parts.push([k, new THREE.Matrix4().makeRotationY(o.ry || 0).setPosition(...(o.at || [0, 0, 0]))]); if (parts.length % 4 === 0) yield; } yield;
  const all = { signs: parts.flatMap(([k]) => k.signs) }, sheet = letter(all), S = new Solids(), B = new Beams(), L = new Lamps(); yield; for (const [k, M] of parts) { S.append(k.S, M); B.append(k.B, M); L.append(k.L, M); } yield;
  const m = { haze, flood: [0.62 * light, 0.62 * light, 0.6 * light], floodDir: [0.2, -0.6, 0.7] };
  const p = part('road-signs', [S.mesh({ ...m, uniforms: { map: sheet.uniform, uGain: { value: 1 } /* dress.js puts them out */ }, key: 'signs' + sheet.tex.id, head: 'uniform sampler2D map; uniform float uGain;', look: LOOK }), B.mesh({ ...m, soft: q === 1 }), L.n ? L.mesh({ haze, gain: light }) : null], {}), free = p.dispose;
  p.dispose = () => { free(); sheet.free(); }; return p;
}
/** one gantry over the road, the middle of the road at the origin */
export const makeGantry = ({ quality, light, haze, ...o } = {}) => makeSigns({ list: [{ type: 'gantry', ...o }], quality, light, haze });
/** one board by the roadside, its foot at the origin */
export const makeRoadSign = ({ quality, light, haze, ...o } = {}) => makeSigns({ list: [{ type: 'post', ...o }], quality, light, haze });
