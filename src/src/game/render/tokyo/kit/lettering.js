// Sign writing on a canvas. One system font has to look like twenty sign shops, so a word is always fitted to its box (sign
// writers squeeze and stretch), then fattened, contrasted, slanted, extruded, outlined, dotted or brushed. Kana can also be
// painted from the hand-drawn strokes in glyphs.js; if the machine has no Japanese font, everything is.
import { glyph, canDraw, ICONS, trace } from './glyphs.js';

export const GOTH = '"Hiragino Kaku Gothic StdN","Hiragino Sans","Hiragino Kaku Gothic ProN","Yu Gothic UI","Yu Gothic","Meiryo","BIZ UDPGothic","Noto Sans JP","Noto Sans CJK JP","Source Han Sans JP","IPAPGothic","IPAGothic","MS PGothic","Droid Sans Fallback",sans-serif';
export const MARU = '"Hiragino Maru Gothic ProN","Hiragino Maru Gothic Pro","Tsukushi A Round Gothic","Arial Rounded MT Bold",' + GOTH;
export const MIN = '"Hiragino Mincho StdN","Hiragino Mincho ProN","Yu Mincho","YuMincho","BIZ UDPMincho","Noto Serif JP","Noto Serif CJK JP","MS PMincho",' + GOTH;
let has = null;
/** two different kanji that come out identical are two empty boxes */
export function hasJapanese() {
  if (has !== null) return has;
  try {
    const c = document.createElement('canvas'); c.width = 96; c.height = 32; const g = c.getContext('2d', { willReadFrequently: true }); g.fillStyle = '#000'; g.font = `28px ${GOTH}`; g.textBaseline = 'middle';
    [...'鳥薬麻'].forEach((ch, i) => g.fillText(ch, i * 32, 16)); const d = g.getImageData(0, 0, 96, 32).data; let a = 0, b = 0, ink = 0;
    for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) { const q = (k) => d[(y * 96 + x + k * 32) * 4 + 3]; ink += q(0); a += Math.abs(q(0) - q(1)); b += Math.abs(q(1) - q(2)); }
    has = ink > 2000 && a > 2000 && b > 2000;
  } catch { has = true; }
  return has;
}
export const forceStrokes = (v = true) => { has = !v; }; // for tests: pretend there is no Japanese font
const TURN = 'ー〜（）()-・…', isSmall = (c) => 'ァィゥェォッャュョぁぃぅぇぉっゃゅょ'.includes(c);
const isKanji = (c) => c >= '\u4e00' && c <= '\u9fff', thin = (c, lw) => (isKanji(c) ? lw * (lw > 0.15 ? 0.66 : 0.3) : lw); // dense characters take less ink or they fill in
const width = (c) => (/[A-Z&]/.test(c) ? 0.66 : /[0-9]/.test(c) ? 0.6 : c === ' ' || c === '　' ? 0.4 : c === '・' || c === '、' ? 0.55 : 1);

/** where each character sits in the box: centre and size of its square */
function cells(str, x, y, w, h, upright) {
  const L = [...str]; if (!L.length) return [];
  if (upright) { const u = L.map((c) => (c === '・' ? 0.55 : c === ' ' ? 0.4 : 1)), sum = u.reduce((a, b) => a + b, 0), st = Math.min(h / sum, w * 1.35), sw = Math.min(w, st * 1.4); let q = y + h / 2 - (st * sum) / 2; return L.map((c, i) => { const r = { c, x: x + w / 2, y: q + (st * u[i]) / 2, w: sw, h: st }; q += st * u[i]; return r; }); }
  const u = L.map(width), sum = u.reduce((a, b) => a + b, 0), st = Math.min(w / sum, h * 1.25), sh = Math.min(h, st * 1.75); let q = x + w / 2 - (st * sum) / 2; return L.map((c, i) => { const r = { c, x: q + (st * u[i]) / 2, y: y + h / 2, w: st, h: sh }; q += st * u[i]; return r; });
}
/** a loaded brush drawn along strokes: fat where it lands, thin where it flies, split bristles at the tail */
function brushStroke(g, L, sx, sy, wide, rnd) {
  let len = 0; const acc = [0]; for (let i = 1; i < L.length; i++) { len += Math.hypot((L[i][0] - L[i - 1][0]) * sx, (L[i][1] - L[i - 1][1]) * sy); acc.push(len); }
  wide *= Math.min(1, Math.max(0.42, len / (wide * 2.6))); const n = Math.max(3, Math.ceil(len / (wide * 0.16))); let k = 0; const lean = -0.6;
  for (let i = 0; i <= n; i++) {
    const d = (i / n) * len; while (k < acc.length - 2 && acc[k + 1] < d) k++; const f = (d - acc[k]) / Math.max(1e-4, acc[k + 1] - acc[k]), t = i / n;
    const px = (L[k][0] + (L[k + 1][0] - L[k][0]) * f) * sx, py = (L[k][1] + (L[k + 1][1] - L[k][1]) * f) * sy, w = wide * (1.12 - 0.42 * Math.sin(Math.min(1, t * 1.25) * Math.PI) - (t > 0.8 ? (t - 0.8) * 2.4 : 0)) * (0.95 + rnd() * 0.1);
    g.beginPath(); g.ellipse(px, py, Math.max(0.4, w * 0.56), Math.max(0.3, w * 0.42), lean, 0, 7); g.fill();
  }
}
/** letter(g, 'text', 'かな', x, y, w, h, { style, color, accent, ground, upright, rnd }) */
export function letter(g, str, kana, x, y, w, h, o) {
  const jp = hasJapanese(); let s = str; if (!jp && !canDraw(str)) s = kana || ''; if (!s) return;
  const { style = 'goth', color, accent = '#000', ground = '#000', upright = false, rnd = Math.random } = o;
  const hand = !jp || ((style === 'brush' || style === 'tube') && canDraw(s)), C = cells(s, x, y, w, h, upright), skew = style === 'slant' ? -0.2 : 0;
  g.save(); if (skew) { g.translate(x + w / 2, y + h / 2); g.transform(1, 0, skew, 1, 0, 0); g.scale(0.94, 0.94); g.translate(-x - w / 2, -y - h / 2); }
  g.lineJoin = 'round'; g.lineCap = 'round'; g.textAlign = 'center'; g.textBaseline = 'middle';
  const E = C[0].h; // an em, for weights
  const font = style === 'maru' || style === 'tube' ? MARU : style === 'min' || style === 'brush' ? MIN : GOTH, wt = style === 'tube' ? 400 : 900;
  /** mode: fill or stroke, moved by dx, dy; lw as a share of the em */
  const pass = (mode, col, dx = 0, dy = 0, lw = 0) => {
    g.fillStyle = col; g.strokeStyle = col;
    for (const q of C) {
      if (q.c === ' ' || q.c === '　') continue; g.save(); g.translate(q.x + dx, q.y + dy);
      if (hand) { const up = upright, G = glyph(q.c, { upright: up }), sx = (q.w * (width(q.c) < 0.7 && !up ? 0.78 * width(q.c) : 0.84)) / 100, sy = (q.h * 0.86) / 100; g.translate(-50 * sx, -50 * sy); g.lineWidth = Math.max(1, lw * Math.min(E, q.w * 1.25) * (isKanji(q.c) ? Math.min(1, 6 / G.length) : 1)); for (const l of G) { g.beginPath(); l.forEach(([a, b], i) => g[i ? 'lineTo' : 'moveTo'](a * sx, b * sy)); g.stroke(); } } else {
        const em = 100; g.font = `${isKanji(q.c) ? Math.min(wt, 800) : wt} ${em}px ${font}`; let sx = q.w / em, sy = q.h / em; const latin = width(q.c) < 0.9 && q.c !== '・'; if (!upright && latin) sx = q.w / em * 1.02; if (upright && latin) { sx *= 1.05; }
        const k = latin ? 1.06 : 0.95; g.scale(sx * k, sy * k); if (upright && TURN.includes(q.c)) g.rotate(Math.PI / 2), q.c === 'ー' && g.scale(1, -1); if (upright && isSmall(q.c)) g.translate(9, -9); g.translate(0, 4);
        if (mode === 'fill') g.fillText(q.c, 0, 0); else { g.lineWidth = thin(q.c, lw) * em; g.strokeText(q.c, 0, 0); }
      }
      g.restore();
    }
  };
  const solid = (col, dx, dy, fat) => { if (hand) pass('stroke', col, dx, dy, 0.09 + fat); else { if (fat) pass('stroke', col, dx, dy, fat); pass('fill', col, dx, dy); } };
  if (style === 'brush') {
    if (hand) { g.fillStyle = color; for (const q of C) { if (q.c === ' ') continue; g.save(); const sx = (q.w * 0.9) / 100, sy = (q.h * 0.92) / 100; g.translate(q.x - 50 * sx, q.y - 50 * sy); g.translate((rnd() - 0.5) * E * 0.04, (rnd() - 0.5) * E * 0.04); for (const l of glyph(q.c, { upright })) brushStroke(g, l, sx, sy, Math.min(q.w, q.h) * 0.145, rnd); g.restore(); } } else {
      // a font with its corners knocked off: wobbling copies, then dry streaks in the ground colour
      for (let i = 0; i < 5; i++) pass('stroke', color, (rnd() - 0.5) * E * 0.035, (rnd() - 0.5) * E * 0.035, 0.05); pass('fill', color, E * 0.012, E * 0.012);
      g.strokeStyle = ground; g.lineWidth = Math.max(0.6, E * 0.009); for (const q of C) for (let i = 0; i < 9; i++) { g.globalAlpha = 0.25 + rnd() * 0.5; const a = q.x - q.w / 2 + rnd() * q.w, b = q.y - q.h / 2 + rnd() * q.h; g.beginPath(); g.moveTo(a, b); g.lineTo(a + q.w * (0.12 + rnd() * 0.25), b - q.h * 0.05 * rnd()); g.stroke(); } g.globalAlpha = 1;
    }
  } else if (style === 'fat') solid(color, 0, 0, 0.11);
  else if (style === 'maru') solid(color, 0, 0, 0.09);
  else if (style === 'min') { if (hand) solid(color, 0, 0, -0.01); else { const e = E * 0.02 * Math.min(1, C[0].w / E); for (const d of [-1.5, -0.5, 0.5, 1.5]) pass('fill', color, d * e, 0); } }
  else if (style === 'edge') { solid(accent, 0, 0, 0.3); solid(o.mid || '#ffffff', 0, 0, 0.18); solid(color, 0, 0, 0.05); }
  else if (style === 'block') { const n = 9, d = E * 0.011; for (let i = n; i > 0; i--) solid(accent, i * d, i * d, 0.12); solid(color, 0, 0, 0.07); }
  else if (style === 'tube') { g.shadowColor = color; g.shadowBlur = E * 0.28; pass('stroke', color, 0, 0, 0.055); g.shadowBlur = E * 0.08; pass('stroke', color, 0, 0, 0.05); g.shadowBlur = 0; pass('stroke', '#ffffff', 0, 0, 0.018); }
  else solid(color, 0, 0, style === 'slant' ? 0.06 : 0.035);
  g.restore();
}
/** one of the small drawings, w square, in up to three colours */
export function icon(g, name, x, y, w, cols, lw = 0.07, glow = 0) {
  g.save(); g.translate(x, y); g.scale(w / 100, w / 100); g.lineCap = 'round'; g.lineJoin = 'round'; g.lineWidth = lw * 100;
  for (const [c, src] of ICONS[name]) { g.strokeStyle = cols[c % cols.length]; if (glow) { g.shadowColor = g.strokeStyle; g.shadowBlur = glow; } for (const l of trace(src)) { g.beginPath(); l.forEach(([a, b], i) => g[i ? 'lineTo' : 'moveTo'](a, b)); g.stroke(); } }
  g.restore();
}
