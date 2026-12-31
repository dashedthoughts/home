// Lettering and trade marks for the liveries. The letters are outlines (letters.js, SIL Open Font License 1.1). Every firm in here is invented and lives in our city or on our
// tracks: a tyre maker, a body shop, a tuner and the people who sell them parts. Each mark is drawn in its own small world: 1 high, baseline at y 0, x from 0 to its width, y up.
import * as L from './letters.js';

const TAU = Math.PI * 2, cut = new Map();
/** 'M12 34L..' as a list of numbers, once */
const outline = (d) => { let o = cut.get(d); if (!o) { o = []; for (const m of d.matchAll(/([MLQCHVZ])([^MLQCHVZ]*)/g)) o.push([m[1], ...(m[2].match(/-?\d+/g) || []).map(Number)]); cut.set(d, o); } return o; };
function trace(c, d, X, Y) { // X(x, y), Y(x, y): from the face's field to the canvas
  let x = 0, y = 0; for (const [k, ...a] of outline(d)) {
    if (k === 'Z') { c.closePath(); continue; } if (k === 'H') { for (const v of a) c.lineTo(X((x = v), y), Y(x, y)); continue; } if (k === 'V') { for (const v of a) c.lineTo(X(x, (y = v)), Y(x, y)); continue; }
    const n = { M: 2, L: 2, Q: 4, C: 6 }[k]; for (let i = 0; i + n <= a.length; i += n) { const p = a.slice(i, i + n); x = p[n - 2]; y = p[n - 1];
      if (k === 'Q') c.quadraticCurveTo(X(p[0], p[1]), Y(p[0], p[1]), X(x, y), Y(x, y)); else if (k === 'C') c.bezierCurveTo(X(p[0], p[1]), Y(p[0], p[1]), X(p[2], p[3]), Y(p[2], p[3]), X(x, y), Y(x, y)); else c[k === 'M' && !i ? 'moveTo' : 'lineTo'](X(x, y), Y(x, y)); } }
}
const glyph = (face, ch) => { const g = L[face].g[ch] || L.kana.g[ch]; if (!g) throw new Error(`no ${ch} in ${face}: tools/letters.py`); return g; };
/** how wide a line of capitals is that stand 1 high */
export function widthOf(face, s, { wide = 1, gap = 0 } = {}) { const F = L[face]; let x = 0; for (let i = 0; i < s.length; i++) x += s[i] === ' ' ? 0.36 * F.cap : glyph(face, s[i])[0] + (F.k[s[i] + s[i + 1]] || 0) + (i < s.length - 1 ? gap * F.cap : 0); return (x / F.cap) * wide; }
/** puts a line of letters into the path: baseline at (x, y), capitals h high. slant leans it, wide stretches it, gap opens it */
export function letters(c, face, s, x, y, h, { wide = 1, gap = 0, slant = 0 } = {}) {
  const F = L[face], q = h / F.cap; let at = 0; for (let i = 0; i < s.length; i++) { if (s[i] === ' ') { at += 0.36 * F.cap; continue; } const [adv, d] = glyph(face, s[i]), o = at; trace(c, d, (a, b) => x + ((a + o) * wide + b * slant) * q, (a, b) => y + b * q); at += adv + (F.k[s[i] + s[i + 1]] || 0) + gap * F.cap; }
}
const say = (c, face, s, x, y, h, col, o) => { c.fillStyle = col; c.beginPath(); letters(c, face, s, x, y, h, o); c.fill(); };
const shape = (c, col, ...rings) => { c.fillStyle = col; c.beginPath(); for (const r of rings) { r.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); } c.fill(); };
/** everything but these bands: letters drawn now have slits in them, and what lies under them shows */
const without = (c, w, bands, fn) => { c.save(); c.beginPath(); c.moveTo(-1, -1); c.lineTo(w + 1, -1); c.lineTo(w + 1, 2); c.lineTo(-1, 2); c.closePath(); for (const b of bands) b(c); c.clip('evenodd'); fn(); c.restore(); };

const mark = (w, draw) => ({ w, draw }), W = widthOf;
const line = (face, s, o = {}) => mark(W(face, s, o) + (o.slant || 0) * 0.8, (c, a) => say(c, face, s, 0, 0, 1, a, o));
/** a wave runs through the name from the lower left to the upper right: a groove in a tread */
const swell = (w, y, up, th) => (c) => { c.moveTo(-0.5, y); c.bezierCurveTo(w * 0.3, y - 0.06, w * 0.55, y + up * 1.1, w + 0.5, y + up); c.lineTo(w + 0.5, y + up + th * 0.55); c.bezierCurveTo(w * 0.55, y + up * 1.1 + th, w * 0.3, y - 0.06 + th, -0.5, y + th); c.closePath(); };
/** three curved blades that follow each other round, each a needle at its end */
const sickles = (c, a) => { c.fillStyle = a; for (const [x, y, r] of [[-0.06, 0, 0.78], [0.3, 0.12, 0.7], [0.64, 0.24, 0.62]]) { c.beginPath(); c.moveTo(x, y); c.bezierCurveTo(x + r * 0.62, y + r * 0.1, x + r * 0.98, y + r * 0.5, x + r * 0.95, y + r * 1.24); c.bezierCurveTo(x + r * 0.72, y + r * 0.78, x + r * 0.42, y + r * 0.42, x, y); c.closePath(); c.fill(); } };
export const MARKS = {
  /** the street crew of the bay: three sickles, and the name cut by the wind */
  kama: mark(1.3, (c, a) => sickles(c, a)),
  kamaitachi: (() => { const o = { slant: 0.26, wide: 1.12, gap: 0.02 }, w = W('race', 'KAMAITACHI', o) + 0.26; return mark(w + 1.5, (c, a) => { sickles(c, a); c.save(); c.translate(1.5, 0); without(c, w, [(q) => { q.moveTo(-0.5, 0.2); q.lineTo(w * 0.72, 0.47); q.lineTo(-0.5, 0.285); q.closePath(); }, (q) => { q.moveTo(w + 0.5, 0.83); q.lineTo(w * 0.3, 0.56); q.lineTo(w + 0.5, 0.745); q.closePath(); }], () => say(c, 'race', 'KAMAITACHI', 0, 0, 1, a, o)); c.restore(); }); })(),
  /** tyres. The big one */
  namiura: (() => { const o = { slant: 0.2, wide: 1.16, gap: 0.015 }, w = W('wide', 'NAMIURA', o) + 0.2; return mark(w, (c, a) => without(c, w, [swell(w, 0.2, 0.42, 0.085)], () => say(c, 'wide', 'NAMIURA', 0, 0, 1, a, o))); })(),
  tyres: (() => { const o = { slant: 0.2, wide: 1.16, gap: 0.015 }, w = W('wide', 'NAMIURA', o) + 0.2, w2 = W('wide', 'TYRES', { ...o, wide: 1 }); return mark(w + 0.34 + w2, (c, a) => { without(c, w, [swell(w, 0.2, 0.42, 0.085)], () => say(c, 'wide', 'NAMIURA', 0, 0, 1, a, o)); say(c, 'fine', 'TYRES', w + 0.3, 0, 0.62, a, { slant: 0.2 }); }); })(),
  /** body shop: heavy as a roof */
  onigawara: line('post', 'ONIGAWARA', { wide: 1.12, gap: -0.02 }),
  oni: mark(2.24, (c, a) => say(c, 'post', '鬼瓦', 0, -0.03, 0.82, a)),
  bodyworks: (() => { const w = W('post', 'ONIGAWARA', { wide: 1.12, gap: -0.02 }), s = 'BODY WORKS', t = W('fine', s, { gap: 0.5 }); return mark(w, (c, a) => { say(c, 'post', 'ONIGAWARA', 0, 0.36, 0.64, a, { wide: 1.12 / 0.64 * 0.64, gap: -0.02 }); void t; say(c, 'fine', s, 0.02, 0, 0.2, a, { gap: 0.5 }); }); })(),
  /** drift: the name drags its own picture behind it */
  zanzo: (() => { const o = { wide: 1.22, gap: 0.01 }, w = W('race', 'ZANZO', o) + 0.25; return mark(w, (c, a) => without(c, w, [0.1, 0.235, 0.375, 0.52].map((y, i) => (q) => { q.rect(-1, y, w + 2, 0.062 - i * 0.012); }), () => say(c, 'race', 'ZANZO', 0, 0, 1, a, o))); })(),
  zanzou: mark(4.5, (c, a, rim) => { c.fillStyle = a; c.beginPath(); letters(c, 'post', 'ザンゾウ', 0, 0, 0.8, { slant: 0.12 }); if (rim) c.stroke(); c.fill(); }),
  /** turbochargers: a compressor wheel, then the name */
  tsumuji: (() => { const o = { wide: 1.12, slant: 0.14 }, w = W('tech', 'TSUMUJI', o); return mark(w + 1.45, (c, a) => { c.fillStyle = a; c.beginPath(); for (let i = 0; i < 7; i++) { const t = (i / 7) * TAU, p = (r, d) => [0.56 + Math.cos(t + d) * r, 0.5 + Math.sin(t + d) * r]; c.moveTo(...p(0.17, 0)); c.quadraticCurveTo(...p(0.42, 0.1), ...p(0.58, 0.62)); c.lineTo(...p(0.58, 0.98)); c.quadraticCurveTo(...p(0.36, 0.62), ...p(0.17, 0.62)); c.closePath(); } c.fill(); say(c, 'tech', 'TSUMUJI', 1.3, 0, 1, a, o); }); })(),
  /** coilovers: down, and down again */
  sagari: (() => { const o = { wide: 1.06 }, w = W('race', 'SAGARI', o); return mark(w + 1.15, (c, a) => { for (const y of [1, 0.56]) shape(c, a, [[0, y], [0.42, y - 0.34], [0.84, y], [0.84, y - 0.22], [0.42, y - 0.56], [0, y - 0.22]]); say(c, 'race', 'SAGARI', 1, 0, 1, a, o); }); })(),
  /** forged wheels: the name between two ruts */
  wadachi: (() => { const o = { wide: 1.05, gap: 0.1 }, w = W('tech', 'WADACHI', o) * 0.62; return mark(w, (c, a) => { say(c, 'tech', 'WADACHI', 0, 0.19, 0.62, a, o); shape(c, a, [[0, 0], [w, 0], [w, 0.085], [0, 0.085]], [[0, 0.915], [w, 0.915], [w, 1], [0, 1]]); }); })(),
  /** exhausts: a spark off the last letter */
  hibana: (() => { const w = W('fast', 'HIBANA'); return mark(w + 0.75, (c, a) => { say(c, 'fast', 'HIBANA', 0, 0, 1, a); const x = w + 0.36, y = 0.72, s = (r, k) => Array.from({ length: 8 }, (_, i) => { const t = (i / 8) * TAU + 0.2, q = i % 2 ? r * k : r; return [x + Math.cos(t) * q, y + Math.sin(t) * q]; }); shape(c, a, s(0.44, 0.24)); }); })(),
  /** a can of thunder */
  raimei: (() => { const o = { slant: 0.2, wide: 0.96 }, w = W('post', 'RAIMEI', o); return mark(w + 0.95, (c, a) => { shape(c, a, [[0.52, 1.12], [0.02, 0.42], [0.34, 0.42], [0.1, -0.14], [0.78, 0.6], [0.44, 0.6], [0.82, 1.12]]); say(c, 'post', 'RAIMEI', 0.78, 0, 1, a, o); }); })(),
  /** oil: a drop, and the word in a field of its own */
  kohaku: (() => { const w = W('wide', 'KOHAKU'), v = W('wide', 'OIL') * 0.72; return mark(w + v + 1.28, (c, a) => { c.fillStyle = a; c.beginPath(); c.moveTo(0.36, 1.08); c.bezierCurveTo(0.42, 0.78, 0.74, 0.6, 0.74, 0.32); c.arc(0.36, 0.32, 0.38, 0, -Math.PI, true); c.bezierCurveTo(-0.02, 0.6, 0.3, 0.78, 0.36, 1.08); c.closePath(); c.fill(); say(c, 'wide', 'KOHAKU', 0.92, 0, 1, a); const x = w + 1.04; c.save(); c.beginPath(); c.moveTo(x, -0.08); c.lineTo(x + v + 0.24, -0.08); c.lineTo(x + v + 0.24, 1.08); c.lineTo(x, 1.08); c.closePath(); letters(c, 'wide', 'OIL', x + 0.12, 0.14, 0.72); c.fillStyle = a; c.fill('evenodd'); c.restore(); }); })(),
  /** brakes: a drilled disc */
  mukudori: (() => { const w = W('fast', 'MUKUDORI'); return mark(w + 1.3, (c, a) => { c.fillStyle = a; c.beginPath(); c.arc(0.55, 0.5, 0.56, 0, TAU); c.moveTo(0.73, 0.5); c.arc(0.55, 0.5, 0.18, 0, TAU, true); for (let i = 0; i < 9; i++) { const t = (i / 9) * TAU, x = 0.55 + Math.cos(t) * 0.38, y = 0.5 + Math.sin(t) * 0.38; c.moveTo(x + 0.055, y); c.arc(x, y, 0.055, 0, TAU, true); } c.fill('evenodd'); say(c, 'fast', 'MUKUDORI', 1.26, 0, 1, a); }); })(),
  /** fuel: a fish that flies */
  tobiuo: (() => { const o = { slant: 0.2, wide: 1.05 }, w = W('wide', 'TOBIUO', o); return mark(w + 1.75, (c, a) => { c.fillStyle = a; c.beginPath(); c.moveTo(0, 0.02); c.quadraticCurveTo(0.7, 0.08, 1.45, 0.62); c.quadraticCurveTo(0.95, 0.5, 0.62, 0.52); c.quadraticCurveTo(0.95, 0.7, 1.2, 1.08); c.quadraticCurveTo(0.6, 0.72, 0.36, 0.42); c.quadraticCurveTo(0.2, 0.26, 0, 0.02); c.closePath(); c.fill(); say(c, 'wide', 'TOBIUO', 1.45, 0, 1, a, o); }); })(),
  /** the tuning shop on the bay */
  shiokaze: (() => { const o = { wide: 1.05, gap: 0.04 }, w = W('tech', 'SHIOKAZE', o); return mark(w, (c, a) => { say(c, 'tech', 'SHIOKAZE', 0, 0.36, 0.64, a, { wide: 1.05, gap: 0.04 }); say(c, 'fine', 'SPEED', 0, 0, 0.22, a, { gap: 0.6 }); shape(c, a, [[w * 0.42, 0.07], [w * 0.64, 0.07], [w * 0.64, 0.15], [w * 0.42, 0.15]]); }); })(),
  /** the workshop that builds them */
  takibi: (() => { const w = W('fine', 'TAKIBI GARAGE', { gap: 0.12 }); return mark(w, (c, a) => say(c, 'fine', 'TAKIBI GARAGE', 0, 0.12, 0.76, a, { gap: 0.12 * 0.76 / 0.76 })); })(),
};
MARKS.shiokaze.w *= 0.64; MARKS.bodyworks.w *= 0.64; MARKS.takibi.w *= 0.76;
