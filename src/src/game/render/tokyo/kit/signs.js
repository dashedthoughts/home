// Signs for a Tokyo night: one painted atlas of over a hundred invented shop signs, and the things that carry them.
//   signAtlas({ quality })                the texture (made once, shared): .list (what there is), .uv, .sheet (the canvas)
//   makeSign({ sign, ... })               a lit box on a wall
//   makeBlade({ sign, ... })              a lit box standing out from the wall, read from both sides
//   makeStack({ floors, ... })            the tall column that names every floor of a building
//   makeNeon({ text | icon, ... })        open glass tube, bent letter by letter, with mounts and a dead letter if you like
//   makeRoofSign({ sign, ... })           a big one on a steel frame, for roofs
//   makeSignWall({ w, h, density, seed }) a whole building face laid out in one call
// All: { group, pools, stats, dispose }. Metres, y up, front +z; origin at the foot of the wall, wall in the plane z = 0.
// Inside another kit part, use the add* versions on its own buffer (fronts.js does).
import * as THREE from 'three';
import { Kit, KIND, FLICK, kitUniforms, lin, rng, mergeKit, flickerAt } from './signbase.js';
import { SIGNS, PAL, FASCIA, HOUSES, TUBES } from './signdata.js';
import { letter, icon } from './lettering.js';
import { glyph, trace, ICONS, isNarrow, canDraw } from './glyphs.js';

export { SIGNS, FASCIA, HOUSES, TUBES, mergeKit, flickerAt, FLICK };
export const NEON = { red: '#ff1e12', pink: '#ff2c8c', amber: '#ff7a10', green: '#18ff70', cyan: '#18c8ff', blue: '#2c4cff', violet: '#9a3cff', white: '#ffe8cc' };
const DARK = 'KkmynuN', METAL = [0.05, 0.052, 0.058], STEEL = [0.16, 0.165, 0.175], W = 4096;
const SIZE = { v: [170, 607], h: [496, 155], q: [256, 256], plate: [330, 66], fascia: [495, 58], num: [74, 66] }, DRAW = { v: [196, 700], h: [640, 200], q: [300, 300], fascia: [1016, 122] }; // room on the sheet, and the size it is drawn at

// ---------------------------------------------------------------- painting
function lampShade(g, w, h, lamps, upright, dirt, r) { // tubes behind the plastic: bright where they run, dim at the edges, a season of dust
  const q = g.createLinearGradient(0, 0, upright ? w : 0, upright ? 0 : h); g.globalCompositeOperation = 'multiply';
  q.addColorStop(0, '#8d8d8d'); for (let i = 0; i < lamps; i++) { const c = (i + 0.5) / lamps, d = 0.36 / lamps; q.addColorStop(c - d, i ? '#dedede' : '#d8d8d8'); q.addColorStop(c, '#ffffff'); q.addColorStop(c + d, '#d8d8d8'); } q.addColorStop(1, '#858585'); g.fillStyle = q; g.fillRect(0, 0, w, h);
  const e = g.createLinearGradient(0, 0, upright ? 0 : w, upright ? h : 0); e.addColorStop(0, '#8a8a8a'); e.addColorStop(0.07, '#ffffff'); e.addColorStop(0.93, '#ffffff'); e.addColorStop(1, '#7d7d7d'); g.fillStyle = e; g.fillRect(0, 0, w, h);
  for (let i = 0; i < dirt; i++) { const x = r() * w, l = h * (0.1 + r() * 0.4), b = g.createLinearGradient(0, 0, 0, l); b.addColorStop(0, 'rgba(70,60,50,.32)'); b.addColorStop(1, 'rgba(120,110,100,0)'); g.fillStyle = b; g.fillRect(x, 0, 1 + r() * 5, l); }
  g.globalCompositeOperation = 'source-over';
}
const BREAK = { コインランドリー: 3, バッティング: 2, 中古レコード: 2, まだ帰らん: 2, 土用でなくても: 3, 夜のとばり: 2, お好み焼: 3, 立ち飲み: 2, 韓国料理: 2, のびる前に: 3, 'ジャズ喫茶': 3, 夜ふかし薬局: 4, ダーツバー: 3, 'ひと突き': 2 }; // where a word may be broken over two lines
const cut2 = (t, y) => { const n = [...t].length, m = BREAK[t] || Math.ceil(n / 2), q = Math.round((y.length * m) / n), a = [...t]; return [a.slice(0, m).join(''), y.slice(0, q), a.slice(m).join(''), y.slice(q)]; };
function drawSign(g, s, w, h, r) {
  const [f, trade, tk, name, nk, note, pal, style, lay, ic] = s, [bg, fg, ac] = PAL[pal], dark = DARK.includes(pal), up = f === 'v', o = (st, color, x = {}) => ({ style: st, color, accent: ac, ground: bg, rnd: r, ...x });
  g.fillStyle = bg; g.fillRect(-8, -8, w + 16, h + 16);
  const L = (t, k, x, y, a, b, st, c, x2) => letter(g, t, k, x, y, a, b, o(st, c, x2)), box = (x, y, a, b, c) => { g.fillStyle = c; g.fillRect(x, y, a, b); }, frame = (m, t, c) => { g.strokeStyle = c; g.lineWidth = t; g.strokeRect(m, m, w - 2 * m, h - 2 * m); };
  const neon = (m, c) => { g.save(); g.shadowColor = c; g.shadowBlur = 14; frame(m, 4, c); g.shadowBlur = 0; frame(m, 1.4, '#ffffff'); g.restore(); };
  const big = style === 'tube' || style === 'brush' || style === 'edge' || style === 'block' ? style : style;
  if (up && lay === 'a') { // the trade across the top in its own block, the name running down
    const th = 116; box(0, 0, w, th, dark ? fg : ac === '#1c1716' ? fg : ac); const tc = dark ? bg : ac === '#ffd23c' || ac === '#ffe14a' || ac === '#fff06a' || ac === '#ffcf5a' || ac === '#7fe6ff' ? '#1a1010' : '#fff6e6';
    L(trade, tk, 12, 16, w - 24, th - 30, 'fat', tc); const nh = note ? 58 : 0; L(name, nk, 20, th + 20, w - 40, h - th - 38 - nh, big, fg, { upright: true });
    if (note) { box(16, h - nh - 6, w - 32, 3, fg); L(note, '', 14, h - nh + 4, w - 28, nh - 18, 'goth', fg); }
  } else if (up && lay === 'b') { // one huge word, the name small beside its foot
    L(trade, tk, 14, ic ? h * 0.15 : 18, w - 28, ic ? h * 0.58 : h * 0.7, big === 'min' ? 'min' : big === 'goth' ? 'fat' : big, fg, { upright: true }); box(0, h * 0.755, w, h * 0.245, dark ? '#1a1214' : ac); const tc = dark ? ac : PAL[pal][2] === '#d3121a' || PAL[pal][2] === '#c3121c' || PAL[pal][2] === '#b3141c' || PAL[pal][2] === '#2a0f06' || PAL[pal][2] === '#1c1716' || PAL[pal][2] === '#e0203a' ? '#fff6e6' : '#161016';
    const L2 = [...name]; if (L2.length > 4) { const c2 = cut2(name, nk); L(c2[0], c2[1], 14, h * 0.775, w - 28, h * 0.095, 'goth', tc); L(c2[2], c2[3], 14, h * 0.875, w - 28, h * 0.095, 'goth', tc); } else L(name, nk, 14, h * 0.79, w - 28, h * 0.12, 'goth', tc), note && L(note, '', 20, h * 0.925, w - 40, h * 0.05, 'goth', tc);
    if (ic) icon(g, ic, w * 0.2, h * 0.02, w * 0.6, [ac, ac, ac], 0.08);
  } else if (up) { // a bordered board with a small drawing on top
    if (dark) neon(12, ac); else { frame(10, 6, fg); frame(20, 2, fg); }
    if (ic) icon(g, ic, w * 0.24, 34, w * 0.52, dark ? [ac, fg, '#fff0d0'] : [ac, fg, ac], 0.07, dark ? 10 : 0); const t0 = ic ? 150 : 40;
    L(trade, tk, 34, t0, w - 68, 52, dark ? 'maru' : 'goth', dark ? ac : fg); L(name, nk, 30, t0 + 70, w - 60, h - t0 - 100 - (note ? 48 : 0), big, fg, { upright: true }); if (note) L(note, '', 32, h - 70, w - 64, 36, 'goth', dark ? ac : fg);
  } else if (f === 'h' && lay === 'a') { // trade in a block on the left
    const n = [...trade].length, bw = n <= 2 ? 150 : n <= 4 ? 176 : 214, st2 = n <= 3; box(0, 0, bw, h, dark ? fg : ac === '#1c1716' ? fg : ac); const tc = dark ? bg : /ffd23c|ffe14a|fff06a|ffcf5a|7fe6ff/.test(ac) ? '#1a1010' : '#fff6e6';
    if (st2) L(trade, tk, 14, 16, bw - 28, h - 32, 'fat', tc, { upright: n > 1 }); else { const c2 = cut2(trade, tk); L(c2[0], c2[1], 14, 20, bw - 28, h / 2 - 28, 'fat', tc); L(c2[2], c2[3], 14, h / 2 + 8, bw - 28, h / 2 - 28, 'fat', tc); }
    L(name, nk, bw + 18, note ? 14 : 24, w - bw - 36, note ? h - 74 : h - 48, big, fg); if (note) L(note, '', bw + 24, h - 52, w - bw - 48, 36, 'goth', dark ? ac : fg);
  } else if (f === 'h' && lay === 'c') { // drawing, name, small print, inside a line
    if (dark) neon(12, ac); else frame(10, 5, fg); const a = ic ? 156 : 30; if (ic) icon(g, ic, 28, 34, 128, dark ? [ac, fg, '#fff0d0'] : [ac, fg, ac], 0.07, dark ? 10 : 0);
    L(trade, tk, a + 14, 24, w - a - 180, 40, 'goth', dark ? ac : fg); L(name, nk, a + 14, 68, w - a - 46, note ? 82 : 104, big, fg); if (note) L(note, '', w - 176, 26, 150, 34, 'goth', dark ? ac : fg);
  } else if (f === 'h') { // bands above and below
    box(0, 0, w, 54, ac === '#1c1716' ? fg : ac); box(0, h - 14, w, 14, ac); const tc = /ffd23c|ffe14a|fff06a|ffcf5a|7fe6ff|ff7ad0|ffd9a0/.test(ac) ? '#1a1010' : '#fff6e6'; L(trade, tk, 20, 8, w * 0.5, 40, 'fat', tc); if (note) L(note, '', w * 0.6, 11, w * 0.37, 34, 'goth', tc); L(name, nk, 22, 62, w - 44, h - 84, big, fg);
  } else { // round
    g.fillStyle = dark ? '#050507' : '#14100e'; g.fillRect(-8, -8, w + 16, h + 16); g.fillStyle = bg; g.beginPath(); g.arc(w / 2, h / 2, w / 2 - 4, 0, 7); g.fill(); g.lineWidth = 9; g.strokeStyle = dark ? ac : fg; g.beginPath(); g.arc(w / 2, h / 2, w / 2 - 20, 0, 7); g.stroke();
    if (ic) { icon(g, ic, w * 0.27, h * 0.12, w * 0.46, dark ? [ac, fg, '#fff0d0'] : [fg, ac, ac], 0.075, dark ? 10 : 0); L(name, nk, w * 0.17, h * 0.61, w * 0.66, h * 0.2, big, fg); } else { L(trade, tk, w * 0.2, h * 0.12, w * 0.6, h * 0.52, 'fat', fg); L(name, nk, w * 0.18, h * 0.68, w * 0.64, h * 0.15, big, fg); }
  }
  if (!dark || lay === 'a') lampShade(g, w, h, f === 'q' ? 2 : 2, up, 5, r);
}
function drawPlate(g, s, w, h, r) {
  const [, trade, tk, name, nk, , pal, style] = s, [bg, fg, ac] = PAL[pal]; g.fillStyle = bg; g.fillRect(-4, -4, w + 8, h + 8); const n = [...trade].length, tw = Math.min(104, 34 + n * 17), dark = DARK.includes(pal);
  letter(g, trade, tk, 10, 9, tw, h - 18, { style: 'goth', color: dark ? ac : fg, rnd: r }); g.fillStyle = dark ? ac : fg; g.fillRect(tw + 16, 12, 2.5, h - 24); letter(g, name, nk, tw + 25, 6, w - tw - 36, h - 12, { style: style === 'tube' || style === 'edge' || style === 'block' ? 'maru' : style, color: fg, accent: ac, ground: bg, rnd: r }); lampShade(g, w, h, 1, false, 2, r);
}
function drawFascia(g, s, w, h, r) {
  const [key, trade, tk, name, nk, note, pal, style] = s;
  if (key.startsWith('konbini')) { // two-colour bands of our own: plum and lemon, petrol and coral, black and lime, brick and sky. Nobody's colours
    const [A, B] = { konbini: ['#6a1f78', '#ffd21c'], konbini1: ['#0c5560', '#ff8f78'], konbini2: ['#141a14', '#b8f03a'], konbini3: ['#8a2f1c', '#8fd8ea'] }[key];
    g.fillStyle = '#fffdf4'; g.fillRect(-8, -8, w + 16, h + 16); g.fillStyle = A; g.fillRect(-8, 0, w + 16, 26); g.fillStyle = B; g.fillRect(-8, 26, w + 16, 12); g.fillStyle = A; g.fillRect(-8, h - 14, w + 16, 22);
    g.fillStyle = B; g.beginPath(); g.arc(92, 72, 27, 0, 7); g.fill(); g.fillStyle = A; g.beginPath(); g.arc(104, 66, 24, 0, 7); g.fill(); letter(g, name, nk, 150, 42, 560, 64, { style: 'maru', color: A, rnd: r }); letter(g, '24', '24', 770, 42, 90, 64, { style: 'fat', color: A }); letter(g, '酒・たばこ', 'さけ', 868, 50, 130, 48, { style: 'goth', color: A }); lampShade(g, w, h, 2, false, 3, r); return;
  }
  const [bg, fg, ac] = PAL[pal], dark = DARK.includes(pal); g.fillStyle = bg; g.fillRect(-8, -8, w + 16, h + 16); const o = { rnd: r, ground: bg, accent: ac };
  if (trade) { const n = [...trade].length, tw = 80 + n * 26; g.fillStyle = dark ? fg : ac === '#1c1716' ? fg : ac; g.fillRect(-8, -8, tw + 8, h + 16); letter(g, trade, tk, 16, 24, tw - 32, h - 48, { ...o, style: 'fat', color: dark ? bg : /ffd23c|ffe14a|fff06a|ffcf5a|7fe6ff/.test(ac) ? '#1a1010' : '#fff6e6' }); letter(g, name, nk, tw + 40, 10, w * 0.46, h - 20, { ...o, style, color: fg }); letter(g, note, '', w - 268, 38, 240, h - 76, { ...o, style: 'goth', color: dark ? ac : fg }); } else { icon(g, 'moon', 60, 14, 92, [ac, fg, ac], 0.07, 10); letter(g, name, nk, 210, 12, 480, h - 24, { ...o, style, color: fg }); letter(g, note, '', 740, 34, 230, h - 68, { ...o, style: 'tube', color: ac }); }
  if (key.startsWith('shut')) { g.fillStyle = 'rgba(60,48,36,.35)'; g.fillRect(-8, -8, w + 16, h + 16); for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(${50 + r() * 60 | 0},${36 + r() * 30 | 0},20,${0.1 + r() * 0.3})`; g.fillRect(r() * w, 0, 1 + r() * 4, r() * h); } } else lampShade(g, w, h, 2, false, 4, r);
}
let atlas = null;
/** the painted sheet, made on first use. quality high = 4096 square, otherwise 2048. Painting takes a while (half a second or
 *  so): signAtlas({ lazy: true }) returns at once, and .step(ms) paints for that long and says when it is done */
export function signAtlas({ quality = 'high', lazy = false } = {}) {
  if (atlas) return atlas;
  const k = quality === 'high' ? 1 : 0.5, c = document.createElement('canvas'); c.width = c.height = W * k; const g = c.getContext('2d', { willReadFrequently: true }), r = rng(77), uv = {}, list = [];
  g.fillStyle = '#000'; g.fillRect(0, 0, c.width, c.height); let px = 6, py = 6, row = 0; const todo = [];
  const cell = (key, [w, h], draw) => { if (px + w + 6 > W) { px = 6; py += row + 12; row = 0; } const x = px, y = py; todo.push(() => { g.save(); g.scale(k, k); g.beginPath(); g.rect(x - 5, y - 5, w + 10, h + 10); g.clip(); g.translate(x, y); draw(w, h); g.restore(); }); uv[key] = [(px + 1) / W, 1 - (py + h - 1) / W, (px + w - 1) / W, 1 - (py + 1) / W]; px += w + 12; row = Math.max(row, h); };
  const brk = () => { px = 6; py += row + 12; row = 0; };
  const id = (s) => `${s[1]} ${s[3]}`;
  for (const f of ['v', 'h', 'q']) { SIGNS.forEach((s, i) => { if (s[0] !== f) return; const key = `s${i}`; cell(key, SIZE[f], (w, h) => { const [a, b] = DRAW[f]; g.scale(w / a, h / b); drawSign(g, s, a, b, r); }); const [bg, fg, ac] = PAL[s[6]], a = lin(bg), b = lin(fg), e = lin(ac), dk = DARK.includes(s[6]), m = dk ? [0.15, 0.62, 0.23] : [0.8, 0.07, 0.13]; list.push({ key, plate: `p${i}`, i, shape: f, name: id(s), trade: s[1], up: s[10], aspect: SIZE[f][0] / SIZE[f][1], dark: dk, color: [0, 1, 2].map((j) => a[j] * m[0] + b[j] * m[1] + e[j] * m[2]) }); }); brk(); }
  for (const l of list) cell(l.plate, SIZE.plate, (w, h) => drawPlate(g, SIGNS[l.i], w, h, r)); brk();
  HOUSES.forEach(([n, y], i) => cell(`house${i}`, SIZE.plate, (w, h) => { g.fillStyle = i % 2 ? '#101a30' : '#f4ead4'; g.fillRect(-4, -4, w + 8, h + 8); letter(g, n, y, 12, 9, w - 24, h - 18, { style: i % 3 ? 'goth' : 'min', color: i % 2 ? '#fff2d8' : '#2b1a10', rnd: r }); lampShade(g, w, h, 1, false, 2, r); }));
  for (const [i, n] of ['B1', '1F', '2F', '3F', '4F', '5F', '6F', '7F', '8F', '9F'].entries()) cell(`n${i}`, SIZE.num, (w, h) => { g.fillStyle = '#fbf8f0'; g.fillRect(-4, -4, w + 8, h + 8); letter(g, n, n, 8, 10, w - 16, h - 20, { style: 'fat', color: '#1a1a20' }); lampShade(g, w, h, 1, false, 0, r); });
  cell('blank', SIZE.plate, (w, h) => { g.fillStyle = '#e9e4d8'; g.fillRect(-4, -4, w + 8, h + 8); lampShade(g, w, h, 1, false, 9, r); });
  cell('vacant', SIZE.plate, (w, h) => { g.fillStyle = '#f6f2e6'; g.fillRect(-4, -4, w + 8, h + 8); letter(g, 'テナント募集中', 'テナントぼしゅうちゅう', 16, 11, w - 32, h - 22, { style: 'goth', color: '#c3121c' }); lampShade(g, w, h, 1, false, 3, r); }); brk();
  for (const s of FASCIA) cell(`f_${s[0]}`, SIZE.fascia, (w, h) => { const [a, b] = DRAW.fascia; g.scale(w / a, h / b); drawFascia(g, s, a, b, r); });
  if (py + row > W) console.warn('sign atlas overflow', py + row);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8; tex.minFilter = THREE.LinearMipmapLinearFilter; kitUniforms.tSign.value = tex; tex.userData.wet = true; // while it is being painted nobody hands it to the card
  const step = (ms = 1e9) => { const t = performance.now(); if (!todo.length) return true; while (todo.length && performance.now() - t < ms) todo.shift()(); if (!todo.length) { tex.userData.wet = false; tex.needsUpdate = true; } return !todo.length; };
  if (!lazy) step();
  atlas = { tex, uv, list, sheet: c, used: (py + row) / W, step, dispose() { tex.dispose(); kitUniforms.tSign.value = null; atlas = null; } };
  return atlas;
}
/** a sign by number, by a piece of its name ('ドラ猫') or by shape and chance */
export function findSign(want, { shape, rnd = Math.random, up } = {}) {
  const { list } = signAtlas(); if (typeof want === 'number') return list[((want % list.length) + list.length) % list.length]; if (typeof want === 'string') return list.find((l) => l.name.includes(want)) || list[0];
  if (want && want.key) return want; const L = list.filter((l) => (!shape || l.shape === shape) && (up === undefined || !!l.up === up)); if (!spread.on) return L[(rnd() * L.length) | 0];
  let best = null, far = -1; for (let i = 0; i < 7; i++) { const s = L[(rnd() * L.length) | 0], d = spread.gap(s.key); if (d > far) { far = d; best = s; } if (d >= 150) break; } spread.put(best.key); return best;
}
/** WHICH NAME HANGS WHERE. Nobody reads the same board twice in one look: while the builder says where it stands, a sign picked by chance is the
 *  one whose last copy is furthest off, over both sides of the road. at(x, z) before a house, off() after it, clear() for a new city */
export const spread = {
  on: false, x: 0, z: 0, all: new Map(), clear() { this.all.clear(); this.on = false; }, at(x, z) { this.on = true; this.x = x; this.z = z; }, off() { this.on = false; },
  gap(key) { const L = this.all.get(key); let d = 150; if (L) for (let i = 0; i < L.length; i++) { const u = L[i][0] - this.x, v = L[i][1] - this.z, e = Math.sqrt(u * u + v * v); if (e < d) d = e; } return d; },
  put(key) { if (!this.all.has(key)) this.all.set(key, []); this.all.get(key).push([this.x, this.z]); return key; },
  /** of these, the one not seen for longest; null when even that is nearer than `least` */
  pick(keys, start = 0, least = 0) { let best = null, far = -1; for (let i = 0; i < keys.length; i++) { const k = keys[(i + start) % keys.length], d = this.gap(k); if (d > far) { far = d; best = k; } } return far < least ? null : this.put(best); },
};

// ---------------------------------------------------------------- carrying them
const SIGN = KIND.SIGN, lum = (c) => c[0] * 0.3 + c[1] * 0.55 + c[2] * 0.15;
/** a lit face with its metal rim. Drawn in the plane z = 0, facing +z */
function face(k, uv, w, h, o) {
  const t = Math.min(0.05, w * 0.05); k.panel(0, 0, 0, w - t, h - t, [1, 1, 1], { kind: SIGN, uv, gain: o.dead ? 0.045 : o.gain, fl: o.fl, seed: o.seed });
  if (k.lo) return; const c = o.rim || METAL, d = 0.045;
  for (const s of [-1, 1]) { k.box(s * (w - t) / 2, 0, d / 2 - 0.02, t, h, d, c, { skip: 'btd' }); k.box(0, s * (h - t) / 2, d / 2 - 0.02, w - t * 2, t, d, c, { skip: 'blr' }); }
}
const glowOf = (s) => { const c = s.color, m = Math.max(c[0], c[1], c[2], 0.05); return c.map((v) => Math.min(1, v / m)); };
/** a lit box flat on the wall: centre x, y; w wide */
export function addSign(k, want, x, y, w, o = {}) {
  const s = findSign(want, o), A = signAtlas(), h = o.h || w / s.aspect, d = o.d ?? 0.28, z = (o.z || 0) + (o.gap ?? 0.04), gain = o.gain ?? (s.dark ? 2.3 : 1.25), seed = o.seed ?? (x * 7 + y * 13 + 100) % 250, c = glowOf(s), on = !o.dead;
  k.box(x, y, z + d / 2, w, h, d, o.rim || METAL, { skip: 'bf' }); k.at(x, y, z + d, 0, () => face(k, o.uv || A.uv[s.key], w, h, { gain, fl: o.fl, seed, dead: o.dead, rim: o.rim }));
  if (!k.lo) for (const s1 of [-0.3, 0.3]) k.box(x + s1 * w, y - h / 2 - 0.03, z + d * 0.4, 0.05, 0.06, 0.06, STEEL, { skip: 'b' });
  if (on) { k.halo(x, y, z + d * 0.5, w, h, 0.7 + h * 0.5, c, (o.halo ?? 0.1) * (0.6 + lum(c))); k.pool(x, y, z + d + 0.25, c, w * h * 0.32 * (s.dark ? 0.7 : 1), { fl: o.fl, seed, w, h, radius: 1.5 + w * 0.8 }); }
  return s;
}
/** a lit box standing out from the wall at x, its foot at y, h tall; side: which way the wall runs has no say, it is read from both */
export function addBlade(k, want, x, y, h, o = {}) {
  const s = findSign(want, { shape: 'v', ...o }), A = signAtlas(), w = h * s.aspect, d = o.d ?? 0.24, gap = o.gap ?? 0.22, z = (o.z || 0) + gap + w / 2, cy = y + h / 2, gain = o.gain ?? (s.dark ? 2.3 : 1.3), seed = o.seed ?? (x * 17 + y * 5 + 100) % 250, c = glowOf(s), uv = o.uv || A.uv[s.key];
  k.box(x, cy, z, d, h, w, o.rim || METAL, { skip: 'lr' });
  for (const q of [-1, 1]) k.at(x + q * (d / 2), cy, z, (q * Math.PI) / 2, () => face(k, uv, w, h, { gain, fl: o.fl, seed, dead: o.dead, rim: o.rim }));
  arms(k, x, y, h, (o.z || 0), gap + 0.05, d);
  if (!o.dead) { k.halo(x, cy, z, w, h, 0.6 + w * 0.7, c, (o.halo ?? 0.11) * (0.6 + lum(c)), { ry: Math.PI / 2, fl: o.fl, seed }); k.pool(x, cy, z, c, w * h * 0.42 * (s.dark ? 0.7 : 1), { fl: o.fl, seed, w: d, h, radius: 1.8 + h * 0.4 }); }
  return s;
}
function arms(k, x, y, h, z, out, d) { const n = Math.max(2, Math.round(h / 1.6)); for (let i = 0; i < n; i++) { const q = y + h * ((i + 0.5) / n); k.box(x, q, z + out / 2, Math.min(0.08, d * 0.4), 0.09, out, STEEL, { skip: 'fb' }); if (k.hi) k.box(x, q, z + 0.012, d * 1.2, 0.24, 0.024, STEEL, { skip: 'b' }); } }
/** the column that names every floor. floors: from the ground up, a sign, null (dark, to let) or 'blank'. flat: against the wall instead of across it */
export function addStack(k, floors, x, y, w, o = {}) {
  const A = signAtlas(), ph = o.ph || w * 0.3, gapY = 0.035, headH = w * 0.24, n = floors.length, h = n * (ph + gapY) + headH + 0.1, d = o.d ?? 0.3, gap = o.flat ? 0.05 : o.gap ?? 0.25, z = (o.z || 0) + (o.flat ? gap + d / 2 : gap + w / 2), first = o.first ?? 2, cy = y + h / 2, r = o.rnd || rng(n * 91 + 7), ry = o.flat ? [0] : [-Math.PI / 2, Math.PI / 2];
  if (o.flat) k.box(x, cy, z, w + 0.08, h, d, METAL, { skip: 'b' }); else k.box(x, cy, z, d, h, w + 0.08, METAL, {}); // the plates stand clear of the box: at four hundred metres a finger's breadth is nothing
  const cs = [], nw = w * 0.17;
  for (const a of ry) k.at(x, y, z, a, () => {
    const q = d / 2 + 0.05; k.panel(0, h - headH / 2 - 0.03, q, w, headH - 0.02, [1, 1, 1], { kind: SIGN, uv: A.uv[`house${o.house || 0}`], gain: 1.2 });
    floors.forEach((f, i) => {
      const s = f && f !== 'blank' ? findSign(f) : null, cyy = 0.05 + (i + 0.5) * (ph + gapY), fl = o.flick === i ? FLICK.DYING : 0, gain = !f ? 0.05 : s && s.dark ? 1.9 : 1.15; if (a === ry[0] && s) cs.push([s, cyy, fl, i]);
      k.panel(-w / 2 + nw / 2, cyy, q, nw - 0.02, ph, [1, 1, 1], { kind: SIGN, uv: A.uv[`n${Math.min(9, first + i)}`], gain: f ? 1.05 : 0.05, fl, seed: i });
      k.panel(nw / 2, cyy, q, w - nw, ph, [1, 1, 1], { kind: SIGN, uv: A.uv[s ? s.plate : f === 'blank' ? 'blank' : 'vacant'], gain, fl, seed: i });
    });
    if (!k.lo) for (const e of [-1, 1]) k.box(e * (w / 2 + 0.02), h / 2, d / 2 + 0.04, 0.04, h, 0.09, STEEL, { skip: 'btd' });
  });
  if (!o.flat) arms(k, x, y, h, o.z || 0, gap + 0.05, d);
  k.halo(x, cy, z, o.flat ? w : w, h, 0.9, [1, 0.86, 0.7], 0.09, { ry: o.flat ? 0 : Math.PI / 2 });
  for (let i = 0; i < cs.length; i += 2) { const [s, cyy, fl, seed] = cs[i], c = glowOf(s); k.pool(x, y + cyy, z + (o.flat ? 0.3 : 0), c, w * ph * 0.95, { fl, seed, w: o.flat ? w : d, h: ph * 2, radius: 2.4 }); }
  void r; return { h, w };
}

// ---------------------------------------------------------------- neon
const isIcon = (t) => t in ICONS;
/** size of a run of tube letters, in letter heights */
const runLen = (T, up) => T.reduce((a, c) => a + (up ? 1.06 : isNarrow(c) ? 0.86 : 1.06), 0);
/** open tube. x, y = centre; size = height of a letter. text or icon; colors: names in NEON or hex, one per letter in turn.
 *  dead: letters that are out; tired: letters that stutter; back: 'plate' | 'bars' | 'none'; double: colour of a second, thinner line beside the first */
export function addNeon(k, text, x, y, size, o = {}) {
  const pic = isIcon(text), T = pic ? [text] : [...text], up = !!o.upright, cols = (o.colors || ['red']).map((c) => lin(NEON[c] || c)), len = (pic ? 1 : runLen(T, up)) * size, w = up ? size : len, h = up ? len : size, z0 = (o.z || 0), so = o.off ?? 0.14, rad = o.r || Math.min(0.034, 0.01 + size * 0.0145), back = o.back || (size > 0.7 ? 'plate' : 'bars'), pad = size * 0.16, gain = o.gain ?? 2.6, seg = k.hi ? 5 : k.lo ? 2 : 3, dead = o.dead || [], tired = o.tired || [];
  const plateZ = z0 + 0.09;
  if (back === 'plate') { k.box(x, y, z0 + 0.05, w + pad * 2, h + pad * 2, 0.08, o.plate || [0.03, 0.028, 0.035], { div: k.lo ? 0 : Math.max(0.16, size * 0.22), skip: 'b' }); if (!k.lo) for (const e of [-1, 1]) { k.box(x, y + e * (h / 2 + pad), z0 + 0.07, w + pad * 2 + 0.05, 0.04, 0.14, STEEL, { skip: 'b' }); k.box(x + e * (w / 2 + pad), y, z0 + 0.07, 0.04, h + pad * 2, 0.14, STEEL, { skip: 'b' }); } }
  else if (back === 'bars') for (const e of [-0.27, 0.27]) { if (up) { k.box(x + e * size, y, z0 + 0.06, 0.035, h + 0.1, 0.035, STEEL, { skip: 'b' }); } else k.box(x, y + e * size, z0 + 0.06, w + 0.1, 0.035, 0.035, STEEL, { skip: 'b' }); }
  const put = (L, cx, cy, sz, c, fl, seed, off) => { // one letter: strokes to tube, blacked ends, glass posts
    for (const l0 of L) for (const dbl of o.double && !off ? [0, 1] : [0]) {
      const l = dbl ? l0.map(([a, b]) => [a + 7, b + 7]) : l0, P = l.map(([a, b]) => [cx + (a / 100 - 0.5) * sz, cy + (0.5 - b / 100) * sz, plateZ + so]); if (P.length < 2) continue; k.tube(P, dbl ? rad * 0.7 : rad, dbl ? lin(NEON[o.double] || NEON.white) : c, off ? 0 : dbl ? gain * 0.7 : gain, { fl, seed });
      if (k.hi && !dbl) { const a = P[0], b = P[P.length - 1]; for (const q of [a, b]) k.tube([[q[0], q[1], plateZ], [q[0], q[1], plateZ + so]], rad * 1.15, [0.01, 0.01, 0.012], 0, { sides: 4 }); }
    }
  };
  if (pic) { ICONS[text].forEach(([ci, s]) => put(trace(s, 7, seg), x, y, size, cols[ci % cols.length], o.fl || 0, o.seed || 0, dead.includes(ci))); } else {
    let q = up ? y + h / 2 : x - w / 2; T.forEach((c, i) => {
      const a = (up || !isNarrow(c) ? 1.06 : 0.86) * size, off = dead.includes(i), fl = tired.includes(i) ? FLICK.DYING : o.fl || 0, col = cols[i % cols.length], cx = up ? x : q + a / 2, cy = up ? q - a / 2 : y, sd = o.fl === FLICK.CHASE ? i * 3 : (o.seed || 0) + i;
      let L = glyph(c, { upright: up, seg }); if (isNarrow(c)) L = L.map((l) => l.map(([u, v]) => [50 + (u - 50) * 0.78, v])); put(L, cx, cy, size * 0.94, col, fl, sd, off);
      if (!off) { k.halo(cx, cy, plateZ + so * 0.6, size * 0.12, size * 0.16, size * 1.05 + 0.2, col, 0.24, { fl, seed: sd }); for (const [a1, b1] of [[-0.22, 0.2], [0.2, -0.18]]) k.pool(cx + a1 * size, cy + b1 * size, plateZ + so + 0.18, col, 0.17 * size * size + 0.04, { quiet: true, fl, seed: sd, w: 0.05, h: 0.05 }); }
      q += up ? -a : a;
    });
  }
  const mean = cols[0]; if (pic) { k.halo(x, y, plateZ + so * 0.6, size * 0.5, size * 0.5, size * 0.8, mean, 0.16, { fl: o.fl, seed: o.seed }); k.pool(x, y, plateZ + so + 0.15, mean, 0.5 * size * size, { quiet: true, w: size * 0.6, h: size * 0.6 }); }
  if (k.hi) { k.box(x + (up ? 0 : w / 2 - 0.2), y - h / 2 - pad - 0.12, z0 + 0.07, 0.3, 0.16, 0.12, METAL, { skip: 'b' }); k.bar([x + (up ? 0 : w / 2 - 0.2), y - h / 2 - pad - 0.05, z0 + 0.06], [x + (up ? 0 : w / 2 - 0.2), y - h / 2 + 0.05, z0 + 0.06], 0.025, METAL); }
  k.pool(x, y, plateZ + so + 0.4, mean, w * h * 0.6 + 0.2, { dry: true, w, h, radius: 1.6 + Math.max(w, h) * 0.6 });
  return { w: w + pad * 2, h: h + pad * 2 };
}
/** neon standing out from the wall like a blade sign, tubes on both faces of a dark plate */
export function addNeonBlade(k, text, x, y, size, o = {}) {
  const n = isIcon(text) ? 1 : [...text].length, h = n * 1.06 * size, gap = 0.25, w = size * 1.32, z = (o.z || 0) + gap + w / 2;
  for (const s of [-1, 1]) k.at(x, y + h / 2 + size * 0.16, z, (s * Math.PI) / 2, () => addNeon(k, text, 0, 0, size, { ...o, z: 0, upright: true, back: 'plate' }));
  arms(k, x, y, h, o.z || 0, gap + 0.05, 0.16); return { w, h: h + size * 0.32 };
}
/** a string of chasing bulbs round a rectangle */
export function addBulbs(k, x, y, w, h, z, color = '#ffc25a', step = 0.16) { const c = lin(color), t = 0.09, b = (cx, cy, L, up, s0) => { const n = Math.round(L / step), q = { kind: KIND.BULBS, uv: [0, 0, n, 1], gain: 2.2, seed: s0 }; if (up) k.quad([cx + t / 2, cy - L / 2, z], [cx + t / 2, cy + L / 2, z], [cx - t / 2, cy + L / 2, z], [cx - t / 2, cy - L / 2, z], c, q); else k.panel(cx, cy, z, L, t, c, q); }; b(x, y + h / 2, w, false, 0); b(x, y - h / 2, w, false, 1); b(x - w / 2, y, h, true, 2); b(x + w / 2, y, h, true, 3); }

// ---------------------------------------------------------------- a whole face at once
const COLS = ['red', 'pink', 'amber', 'green', 'cyan', 'blue', 'violet', 'white'];
/** Fill the face w x h (from y0 up) of the buffer's wall. density 0..1.5. floor = storey height, so boards sit on the bands
 *  between windows. Returns the boxes taken: [x0, y0, x1, y1] */
export function layoutFace(k, { w, h, y0 = 4.1, density = 0.8, rnd = rng(1), floor = 3.3, z = 0, edges = 'both', roof = true, house = 0, keep = [] }) {
  const taken = keep.slice(), hit = (a, b, c, d) => taken.some((t) => a < t[2] && c > t[0] && b < t[3] && d > t[1]), take = (a, b, c, d) => taken.push([a, b, c, d]);
  const used = new Set(), pick = (shape, up) => { for (let i = 0; i < 24; i++) { const s = findSign(null, { shape, up, rnd }); if (!used.has(s.i)) { used.add(s.i); return s; } } return findSign(null, { shape, rnd }); };
  const flick = () => (rnd() < 0.07 ? FLICK.DYING : rnd() < 0.05 ? FLICK.BLINK : 0), n = Math.max(1, Math.floor((h - y0) / floor)), top = y0 + n * floor;
  // the column of floors, at one end of the wall
  const e = rnd() < 0.5 ? -1 : 1, sides = edges === 'both' ? [e, -e] : edges === 'left' ? [-1] : edges === 'right' ? [1] : [];
  sides.forEach((s, i) => {
    const x = s * (w / 2 - 0.22); if (i === 0 && n >= 2 && rnd() < 0.35 + density * 0.5) {
      const m = Math.min(n, 8), fw = Math.min(1.7, 1.15 + n * 0.08), fl = Array.from({ length: m }, () => (rnd() < 0.1 ? null : rnd() < 0.05 ? 'blank' : pick(undefined, true))), r = addStack(k, fl, x, y0 + 0.4, fw, { z, ph: Math.min(fw * 0.34, (floor * m - 1) / m), house: (rnd() * HOUSES.length) | 0, flick: rnd() < 0.3 ? (rnd() * m) | 0 : -1, rnd }); let y = y0 + 0.4 + r.h + 0.4; take(x - 0.35, y0, x + 0.35, y);
      if (y + 3 < top && density > 0.5) { const hh = Math.min(5.5, top - y); addBlade(k, pick('v'), x, y, hh, { z, fl: flick() }); take(x - 0.35, y, x + 0.35, y + hh); }
    } else if (density > 0.25 + i * 0.3) { // blades one above another, none the same depth
      let y = y0 + 0.2 + rnd() * 0.6; while (y + 2 < top) { const hh = Math.min(top - y, 2.4 + rnd() * rnd() * 4.5); if (rnd() < 0.55 + density * 0.4) { if (rnd() < 0.2) { const t = TUBES[(rnd() * TUBES.length) | 0], m = [...t[0]].length, sz = Math.min(1, hh / (m * 1.06 + 0.35)); if (sz > 0.42 && canDraw(t[0])) addNeonBlade(k, t[0], x, y, sz, { z, colors: t[1], tired: rnd() < 0.3 ? [(rnd() * m) | 0] : [] }); } else addBlade(k, pick('v'), x, y, hh, { z, gap: 0.12 + rnd() * 0.35, fl: flick(), dead: rnd() < 0.05 }); take(x - 0.35, y, x + 0.35, y + hh); } y += hh + 0.18 + rnd() * 0.5; }
    }
  });
  // one piece of open neon where the eye lands
  if (w > 5 && n >= 2 && rnd() < 0.3 + density * 0.5) { const flat = TUBES.filter((t) => [...t[0]].length > 1), t = flat[(rnd() * flat.length) | 0], m = runLen([...t[0]], false), sz = Math.min(1.5, (w - 2.4) / (m + 0.4), floor * 0.52), y = y0 + floor * (1 + ((rnd() * Math.min(3, n - 1)) | 0)) + 0.05, x = (rnd() - 0.5) * Math.max(0, w - 1.6 - m * sz); if (sz > 0.45) { addNeon(k, t[0], x, y, sz, { z, colors: t[1], tired: rnd() < 0.35 ? [(rnd() * 3) | 0] : [], dead: rnd() < 0.15 ? [(rnd() * 3) | 0] : [] }); take(x - (m * sz) / 2 - 0.3, y - sz * 0.7, x + (m * sz) / 2 + 0.3, y + sz * 0.7); } }
  // boards on the bands between the windows
  for (let i = 0; i < n; i++) { const y = y0 + i * floor + 0.02; for (let t = 0; t < 1 + density * 1.6; t++) { if (rnd() > density * 0.62) continue; const s = pick(rnd() < 0.16 ? 'q' : 'h', true), bh = s.shape === 'q' ? 1.0 + rnd() * 0.4 : 0.7 + rnd() * 0.42, bw = bh * s.aspect; if (bw > w - 1.4) continue; const x = (rnd() - 0.5) * (w - bw - 1.2); if (hit(x - bw / 2, y - bh / 2, x + bw / 2, y + bh / 2)) continue; take(x - bw / 2 - 0.1, y - bh / 2 - 0.05, x + bw / 2 + 0.1, y + bh / 2 + 0.05); addSign(k, s, x, y, bw, { z, d: 0.14 + rnd() * 0.2, fl: flick(), dead: rnd() < 0.05 }); } }
  // small drawings in tube, tucked beside things
  if (density > 0.6) for (let t = 0; t < 2; t++) { const N = Object.keys(ICONS), sz = 0.8 + rnd() * 0.6, x = (rnd() - 0.5) * (w - 2.4), y = y0 + floor * (0.5 + ((rnd() * n) | 0)); if (hit(x - sz / 2, y - sz / 2, x + sz / 2, y + sz / 2)) continue; take(x - sz / 2, y - sz / 2, x + sz / 2, y + sz / 2); addNeon(k, N[(rnd() * N.length) | 0], x, y, sz, { z: z + 0.02, back: 'bars', colors: [COLS[(rnd() * 8) | 0], COLS[(rnd() * 8) | 0], COLS[(rnd() * 8) | 0]] }); }
  if (roof && density > 0.55 && w > 6 && rnd() < density * 0.7) addRoofSign(k, pick('h'), 0, h, Math.min(w * 0.9, 9), { z: z - 0.8 });
  return taken;
}
export function addRoofSign(k, want, x, y, w, o = {}) {
  const s = findSign(want, { shape: 'h' }), h = w / s.aspect, foot = 0.9, z = o.z || 0; addSign(k, s, x, y + foot + h / 2, w, { z, gap: 0, d: 0.35, halo: 0.12, ...o });
  const n = Math.max(2, Math.round(w / 1.8)); for (let i = 0; i <= n; i++) { const u = x - w / 2 + 0.1 + (i / n) * (w - 0.2); k.bar([u, y, z - 0.1], [u, y + foot + h, z - 0.1], 0.08, STEEL); k.bar([u, y, z - 1.5], [u, y + foot + h * 0.8, z - 0.1], 0.06, STEEL); if (i < n && !k.lo) { const v = u + (w - 0.2) / n; k.bar([u, y + 0.1, z - 0.1], [v, y + foot, z - 0.1], 0.05, STEEL); k.bar([v, y + 0.1, z - 0.1], [u, y + foot, z - 0.1], 0.05, STEEL); } }
  return { h: h + foot };
}

// ---------------------------------------------------------------- ready-made parts
const start = (o) => { signAtlas(o); return new Kit(o.quality || 'high'); };
export function makeSign(o = {}) { const k = start(o); addSign(k, o.sign ?? 0, 0, o.y ?? 3, o.w || 3, o); return k.done(); }
export function makeBlade(o = {}) { const k = start(o); addBlade(k, o.sign, 0, o.y ?? 3, o.h || 4, { rnd: rng(o.seed || 1), ...o }); return k.done(); }
export function makeStack(o = {}) { const k = start(o), r = rng(o.seed || 1), n = o.count || 6; addStack(k, o.floors || Array.from({ length: n }, () => (r() < 0.12 ? null : findSign(null, { up: true, rnd: r }))), 0, o.y ?? 3.4, o.w || 1.4, { house: (r() * HOUSES.length) | 0, ...o }); return k.done(); }
export function makeNeon(o = {}) { const k = start(o); addNeon(k, o.icon || o.text || '酒', 0, o.y ?? 3, o.size || 1, o); return k.done(); }
export function makeNeonBlade(o = {}) { const k = start(o); addNeonBlade(k, o.icon || o.text || '酒', 0, o.y ?? 3, o.size || 1, o); return k.done(); }
export function makeRoofSign(o = {}) { const k = start(o); addRoofSign(k, o.sign, 0, o.y ?? 0, o.w || 8, o); return k.done(); }
export function makeSignWall(o = {}) { const k = start(o); const taken = layoutFace(k, { w: 9, h: 20, ...o, rnd: rng(o.seed || 1) }); return k.done({ taken }); }
