// What is drawn on the cards, the rule boards and the counters: one sheet, painted once. Also the four suits as line drawings,
// which cards.js bends into glass tube. Every suit is about the same thing: the spade holds a road, the heart is a rev counter,
// the diamond is an eye, the club is three wheels.
import * as THREE from 'three';

export const SUITS = ['spade', 'heart', 'diamond', 'club'];
export const INK = '#07080c', PAPER = '#dfe8f6', BLOOD = '#d3061c';

// ---------------------------------------------------------------- lines. Unit square, -1 to 1, y up
const bez = (p, n, ...segs) => { const out = [p]; for (const [a, b, c, d, x, y] of segs) { const [u, v] = out[out.length - 1]; for (let i = 1; i <= n; i++) { const t = i / n, k = 1 - t; out.push([k * k * k * u + 3 * k * k * t * a + 3 * k * t * t * c + t * t * t * x, k * k * k * v + 3 * k * k * t * b + 3 * k * t * t * d + t * t * t * y]); } } return out; };
const ring = (x, y, r, n, a0 = 0, a1 = Math.PI * 2) => Array.from({ length: n + 1 }, (_, i) => { const a = a0 + ((a1 - a0) * i) / n; return [x + Math.cos(a) * r, y + Math.sin(a) * r]; });
const flip = (L) => L.map(([x, y]) => [-x, y]);
/** a line moved sideways by d (to the right of its direction), cut where it would cross the middle */
const inset = (L, d) => L.map(([x, y], i) => { const a = L[Math.max(0, i - 1)], b = L[Math.min(L.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [x + ((b[1] - a[1]) / l) * d, y - ((b[0] - a[0]) / l) * d]; }).filter(([x]) => x > 0.035);

/** right half of each outline, from the top of the middle line to the bottom */
const half = (name, n) => (name === 'spade' ? [...bez([0, 1], n, [0.16, 0.64, 0.92, 0.3, 0.94, -0.16], [0.95, -0.58, 0.36, -0.7, 0.1, -0.34]), ...bez([0.1, -0.34], n >> 1, [0.1, -0.66, 0.2, -0.88, 0.42, -1]).slice(1), [0, -1]]
  : name === 'heart' ? bez([0, 0.5], n, [0.1, 0.8, 0.34, 0.93, 0.56, 0.9], [0.86, 0.86, 1.02, 0.56, 0.95, 0.22], [0.86, -0.2, 0.36, -0.5, 0, -0.98])
    : name === 'diamond' ? bez([0, 1], n, [0.16, 0.62, 0.42, 0.24, 0.74, 0], [0.42, -0.24, 0.16, -0.62, 0, -1])
      : null);
const LOBE = 0.42, LOBES = [[0, 0.52], [0.5, -0.17]], STEM = [0.055, -0.1];
const stem = (n) => [...bez(STEM, n, [0.07, -0.6, 0.16, -0.86, 0.4, -1]), [0, -1]];

/** The suit as tubes: { side: 1 right, -1 left, 0 the middle; w: weight; red; L: points }. `outline` gives only its edge */
export function suitTubes(name, { fine = 14, outline = false } = {}) {
  const out = [], n = fine, put = (L, w = 1, o = {}) => out.push({ side: 1, w, L, ...o }), both = (L, w = 1, o = {}) => { out.push({ side: 1, w, L, ...o }, { side: -1, w, L: flip(L), ...o }); };
  if (name === 'club') {
    both(ring(...LOBES[1], LOBE, n * 2, Math.PI * 0.8, Math.PI * 2.8)); both(ring(...LOBES[0], LOBE, n, -Math.PI / 2, Math.PI / 2)); both(stem(n >> 1));
    if (outline) return out;
    both(ring(...LOBES[1], LOBE * 0.66, n * 2), 0.7); both(ring(...LOBES[0], LOBE * 0.66, n, -Math.PI / 2, Math.PI / 2), 0.7);
    const spokes = (x, y, a, k) => { const c = Math.cos(a), s = Math.sin(a); return [[x + c * LOBE * 0.16, y + s * LOBE * 0.16], [x + c * LOBE * k, y + s * LOBE * k]]; };
    for (let i = 0; i < 5; i++) { both(spokes(...LOBES[1], (i / 5) * Math.PI * 2 + 0.5, 0.56), 0.7); const a = (i / 5) * Math.PI * 2 + Math.PI / 2; if (Math.cos(a) > -0.01) both(spokes(...LOBES[0], a, 0.56), 0.7); }
    return out;
  }
  const H = half(name, n); both(H); if (outline) return out;
  if (name === 'spade') { // a road running up into the point of the blade
    both(inset(half(name, n).slice(0, n * 2 + 1), 0.1), 0.7);
    both([[0.34, -0.4], [0.18, -0.02], [0.035, 0.62]], 0.8);
    for (const [a, b] of [[-0.44, -0.24], [-0.12, 0.04], [0.13, 0.25], [0.32, 0.4]]) out.push({ side: 0, w: 0.8, L: [[0, a], [0, b]], red: true });
  } else if (name === 'heart') { // a rev counter: marks all the way round, the needle on the good side
    const I = inset(H, 0.1); both(I, 0.7); const len = [0]; for (let i = 1; i < I.length; i++) len.push(len[i - 1] + Math.hypot(I[i][0] - I[i - 1][0], I[i][1] - I[i - 1][1]));
    for (let k = 0; k < 9; k++) { const d = ((k + 0.7) / 9.4) * len[len.length - 1]; let i = 1; while (len[i] < d) i++; const a = I[i - 1], b = I[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = (b[1] - a[1]) / l, ny = -(b[0] - a[0]) / l, m = k % 2 ? 0.09 : 0.17; both([[a[0] + nx * 0.06, a[1] + ny * 0.06], [a[0] + nx * (0.06 + m), a[1] + ny * (0.06 + m)]], 0.7); }
    out.push({ side: -1, w: 1, white: true, L: [[0.05, -0.22], [-0.42, 0.42]] }, { side: 0, w: 0.8, white: true, L: ring(0, -0.15, 0.07, 10) });
  } else { // an eye
    both(inset(H, 0.1), 0.7); const lid = bez([0, 0.27], n, [0.18, 0.27, 0.36, 0.12, 0.5, 0]); both(lid, 0.9); both(lid.map(([x, y]) => [x, -y]), 0.9);
    both(ring(0, 0, 0.17, n, -Math.PI / 2, Math.PI / 2), 0.9); both(ring(0, 0, 0.055, 8, -Math.PI / 2, Math.PI / 2), 0.9, { white: true });
    for (const [x, y0, y1] of [[0.0, 0.4, 0.7], [0.15, 0.38, 0.52]]) (x ? both : put)([[x, y0], [x, y1]], 0.7, x ? {} : { side: 0 }), (x ? both : put)([[x, -y0], [x, -y1]], 0.7, x ? {} : { side: 0 });
  }
  return out;
}
/** how far x, y is from the edge of the suit: below nought inside */
export function suitField(name) {
  const poly = (L) => { const n = L.length, E = new Float64Array(n * 5); L.forEach(([a, b], i) => { const [c, e] = L[(i + n - 1) % n], u = c - a, v = e - b; E.set([a, b, u, v, u * u + v * v || 1], i * 5); }); // asked for nine thousand dots, each looks at every edge
    return (x, y) => { let d = 81, inside = false; for (let i = 0; i < n * 5; i += 5) { const a = E[i], b = E[i + 1], u = E[i + 2], v = E[i + 3], X = x - a, Y = y - b, q = (X * u + Y * v) / E[i + 4], k = q < 0 ? 0 : q > 1 ? 1 : q, p = X - u * k, r = Y - v * k, m = p * p + r * r; if (m < d) d = m; if (b > y !== b + v > y && x < (u * Y) / v + a) inside = !inside; } d = Math.sqrt(d); return inside ? -d : d; }; };
  if (name !== 'club') { const h = half(name, 10); return poly([...h, ...flip(h).reverse()]); }
  const s = stem(8), P = [poly([...s, ...flip(s).reverse()]), poly([[-0.24, -0.16], [0.24, -0.16], [0.24, 0.28], [-0.24, 0.28]])], C = [LOBES[0], LOBES[1], [-LOBES[1][0], LOBES[1][1]]]; return (x, y) => Math.min(...P.map((f) => f(x, y)), ...C.map(([a, b]) => Math.hypot(x - a, y - b) - LOBE));
}
/** the suit filled in on a canvas, centred on x, y, r = half its height */
export function drawSuit(g, name, x, y, r, color, turn = 0) {
  g.save(); g.translate(x, y); if (turn) g.rotate(turn); g.scale(r, -r); g.fillStyle = color;
  const poly = (L) => { g.beginPath(); L.forEach(([a, b], i) => g[i ? 'lineTo' : 'moveTo'](a, b)); g.closePath(); g.fill(); };
  if (name === 'club') { for (const [a, b] of [LOBES[0], LOBES[1], [-LOBES[1][0], LOBES[1][1]]]) { g.beginPath(); g.arc(a, b, LOBE, 0, 7); g.fill(); } const s = stem(10); poly([...s, ...flip(s).reverse()]); g.fillRect(-0.24, -0.16, 0.48, 0.44); } else { const h = half(name, 14); poly([...h, ...flip(h).reverse()]); }
  g.restore();
}

// ---------------------------------------------------------------- figures: our own, cut like a stencil
const FIG = [
  [[1, 0, 0, 1, 0, 1, 1, 0, 1]], [[0, 0.12, 0.17, 0.55, 0, 0.55, 1]], [[0, 0, 0.22, 0, 0, 1, 0, 1, 0.45, 0, 1, 1, 1]], [[0, 0, 0.2, 0, 0, 1, 0, 1, 0.47, 0.35, 0.47], [0, 0.35, 0.47, 1, 0.47, 1, 1, 0, 1, 0, 0.8]], [[0, 0.74, 1, 0.74, 0, 0, 0.72, 1, 0.72]],
  [[0, 1, 0, 0, 0, 0, 0.43, 1, 0.43, 1, 1, 0, 1, 0, 0.8]], [[0, 1, 0.18, 1, 0, 0, 0, 0, 1, 1, 1, 1, 0.44, 0, 0.44]], [[0, 0, 0, 1, 0, 0.36, 1]], [[1, 0, 0, 1, 0, 1, 0.47, 0, 0.47], [1, 0, 0.47, 1, 0.47, 1, 1, 0, 1]], [[0, 0, 0.82, 0, 1, 1, 1, 1, 0, 0, 0, 0, 0.56, 1, 0.56]],
];
const CUTS = [[0, 1], [], [0], [0, 1], [], [1], [0, 1], [], [0, 1], [0, 1]];
/** figure d in the box x, y, w, h. thick is the stroke as a share of w */
export function figure(g, d, x, y, w, h, color, ground, thick = 0.24) {
  const t = w * thick, X = (u) => x + t / 2 + u * (w - t), Y = (v) => y + t / 2 + v * (h - t), sharp = d === 1 || d === 4 || d === 7; g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.strokeStyle = color; g.lineWidth = t; g.lineCap = 'butt'; g.lineJoin = 'miter';
  for (const [closed, ...q] of FIG[d]) {
    const P = []; for (let i = 0; i < q.length; i += 2) P.push([X(q[i]), Y(q[i + 1])]); g.beginPath(); const r = sharp ? 0 : w * 0.3;
    if (closed) { const m = [(P[0][0] + P[1][0]) / 2, P[0][1]]; g.moveTo(...m); for (let i = 1; i <= P.length; i++) { const a = P[i % P.length], b = P[(i + 1) % P.length]; g.arcTo(...a, ...b, Math.min(r, Math.hypot(b[0] - a[0], b[1] - a[1]) / 2)); } g.closePath(); }
    else { g.moveTo(...P[0]); for (let i = 1; i < P.length - 1; i++) { const a = P[i], b = P[i + 1], tight = (d === 2 && i > 2) || (d === 5 && i < 3); if (tight || !r) g.lineTo(...a); else g.arcTo(...a, ...b, Math.min(r, Math.hypot(b[0] - a[0], b[1] - a[1]) / 2, Math.hypot(P[i - 1][0] - a[0], P[i - 1][1] - a[1]) * 0.9)); } g.lineTo(...P[P.length - 1]); }
    g.stroke();
  }
  g.fillStyle = ground; for (const c of CUTS[d]) g.fillRect(x + w / 2 - w * 0.028, c ? y + h - t * 1.12 : y - t * 0.1, w * 0.056, t * 1.24);
  g.restore();
}
const number = (g, n, x, y, w, h, c, bg, right = false) => { const s = String(n), W = w * (s.length === 1 ? 1 : 0.74), gap = W * 0.16, tot = s.length * W + (s.length - 1) * gap, x0 = right ? x - tot : x; [...s].forEach((d, i) => figure(g, +d, x0 + i * (W + gap), y, W, h, c, bg, s.length === 1 ? 0.24 : 0.27)); return tot; };

// ---------------------------------------------------------------- the cards: a road at night, with as many studs in it as the card says
export const FACES = [['spade', 1], ['heart', 4, 1], ['diamond', 7], ['club', 9, 1], ['heart', 13], ['spade', 11, 1], ['diamond', 2, 1], ['club', 5], ['heart', 12]];
function drawCard(g, suit, rank, night, w, h) {
  const red = suit === 'heart' || suit === 'diamond', bg = night ? INK : PAPER, ink = night ? PAPER : INK, sc = red ? BLOOD : ink, seed = SUITS.indexOf(suit) * 13 + rank;
  g.fillStyle = bg; g.fillRect(-8, -8, w + 16, h + 16); const hz = h * 0.4, sw = seed % 2 ? 1 : -1, cx = w * 0.5;
  const row = (u) => { const k = (1 / (1 + 11 * u * u + 1.2 * u) - 0.0757) / 0.9243; return { y: hz + (h * 1.02 - hz) * k, x: cx + sw * (Math.sin(u * 5.2 + seed * 0.13) * 118 * (1 - u * 0.75) * Math.min(1, u * 6) + 16 * u), w: 340 * k + 10 }; };
  if (rank > 1 && rank < 11) {
    // the sun or the moon on the horizon, the horizon, the road
    g.fillStyle = sc; g.strokeStyle = sc; g.lineWidth = 3; g.beginPath(); g.arc(w * (sw > 0 ? 0.66 : 0.5), hz, 62, Math.PI, 0); if (red) g.fill(); else g.stroke();
    g.fillStyle = ink; g.fillRect(28, hz - 1.5, w - 56, 3); g.beginPath(); for (let i = 0; i <= 60; i++) { const q = row(i / 60); g[i ? 'lineTo' : 'moveTo'](q.x - q.w / 2, q.y); } for (let i = 60; i >= 0; i--) { const q = row(i / 60); g.lineTo(q.x + q.w / 2, q.y); } g.fill();
    const fall = rank > 5 ? 0.87 : 0.78, sum = (1 - fall ** rank) / (1 - fall), s0 = Math.min(44, (h * 0.96 - hz - 16) / (sum * 2.3)); let y = h * 0.955; // near ones big, far ones small, and you can always count them
    for (let i = 0; i < rank; i++) { const s = s0 * fall ** i; let u = 0; while (row(u).y > y - s && u < 1) u += 0.002; drawSuit(g, suit, row(u).x, y - s, s, red ? BLOOD : bg); y -= s0 < 44 ? s * 2.3 : (s * (h * 0.96 - hz - 24)) / sum; }
  } else if (rank === 1) { // one, and nothing else on the card but the road inside it
    drawSuit(g, suit, w / 2, h * 0.55, 178, sc); g.fillStyle = bg; g.beginPath(); g.moveTo(w / 2 - 56, h * 0.55 + 66); g.lineTo(w / 2 - 2, h * 0.55 - 92); g.lineTo(w / 2 + 2, h * 0.55 - 92); g.lineTo(w / 2 + 56, h * 0.55 + 66); g.fill(); g.fillStyle = BLOOD; for (const [a, b, c] of [[58, 26, 7], [8, 22, 5], [-34, 16, 3.4], [-66, 10, 2.2]]) g.fillRect(w / 2 - c / 2, h * 0.55 + a - b, c, b);
  } else if (rank === 11) { // the driver: a helmet with nobody in it
    g.fillStyle = ink; g.beginPath(); g.moveTo(92, 470); g.bezierCurveTo(56, 380, 60, 226, 200, 222); g.bezierCurveTo(340, 226, 344, 380, 308, 470); g.bezierCurveTo(286, 512, 250, 520, 200, 520); g.bezierCurveTo(150, 520, 114, 512, 92, 470); g.fill();
    g.fillStyle = bg; g.beginPath(); g.moveTo(84, 372); g.bezierCurveTo(140, 326, 260, 326, 316, 372); g.lineTo(306, 428); g.bezierCurveTo(250, 446, 150, 446, 94, 428); g.fill(); g.fillStyle = BLOOD; g.fillRect(118, 400, 164, 4); g.fillStyle = bg; for (let i = 0; i < 5; i++) g.fillRect(164 + i * 16, 476, 6, 22); drawSuit(g, suit, 200, 276, 26, bg);
  } else if (rank === 12) { // the passenger: a mirror with two lamps in it that are getting closer
    g.fillStyle = ink; g.fillRect(193, 214, 14, 70); g.beginPath(); g.roundRect(34, 280, 332, 128, 46); g.fill(); g.fillStyle = bg; g.beginPath(); g.roundRect(46, 292, 308, 104, 36); g.fill(); g.fillStyle = ink; g.beginPath(); g.roundRect(52, 298, 296, 92, 31); g.fill();
    for (const x of [168, 232]) { g.fillStyle = bg; g.beginPath(); g.arc(x, 346, 11, 0, 7); g.fill(); g.strokeStyle = sc; g.lineWidth = 2.5; g.beginPath(); g.arc(x, 346, 19, 0, 7); g.stroke(); } g.fillStyle = sc; drawSuit(g, suit, 200, 478, 44, sc);
  } else { // the car behind it: very low, very wide, lamps on
    g.fillStyle = ink; g.beginPath(); g.moveTo(36, 424); g.bezierCurveTo(34, 392, 44, 376, 82, 368); g.bezierCurveTo(112, 326, 128, 312, 150, 308); g.lineTo(250, 308); g.bezierCurveTo(272, 312, 288, 326, 318, 368); g.bezierCurveTo(356, 376, 366, 392, 364, 424); g.closePath(); g.fill(); g.fillRect(48, 420, 50, 26); g.fillRect(302, 420, 50, 26); g.fillRect(28, 446, 344, 3);
    g.fillStyle = bg; g.beginPath(); g.moveTo(106, 366); g.bezierCurveTo(124, 336, 136, 320, 154, 318); g.lineTo(246, 318); g.bezierCurveTo(264, 320, 276, 336, 294, 366); g.fill(); g.fillStyle = sc; for (const x of [84, 316]) { g.fillRect(x - 34, 386, 68, 7); for (let i = 0; i < 8; i++) { const q = 60 - i * 6.5; g.globalAlpha = 1 - i / 9; g.fillRect(x - q / 2, 460 + i * 12, q, 4); } g.globalAlpha = 1; } drawSuit(g, suit, 200, 396, 15, bg);
  }
  for (const t of [0, 1]) { g.save(); if (t) { g.translate(w, h); g.rotate(Math.PI); g.scale(0.5, 0.5); if (rank > 1 && rank < 11) g.globalAlpha = 0; } const tw = number(g, rank, 30, 30, 92, 150, ink, bg); drawSuit(g, suit, 30 + tw + 34, 58, 27, sc); g.restore(); }
  g.fillStyle = ink; g.globalAlpha = 0.5; g.fillRect(30, 194, w - 60, 1.5); g.globalAlpha = 1;
}
function drawBack(g, w, h) { // the back: a road seen from above, folded until it will not fold again
  g.fillStyle = INK; g.fillRect(-8, -8, w + 16, h + 16); g.strokeStyle = PAPER; g.lineWidth = 5; g.lineJoin = 'round'; const m = 34, n = 11, dy = (h - m * 2) / n; g.beginPath(); g.moveTo(m, m); for (let i = 0; i <= n; i++) { const y = m + i * dy, a = i % 2 ? w - m : m, b = i % 2 ? m : w - m; g.lineTo(b, y); if (i < n) { g.lineTo(b, y + dy); } void a; } g.stroke();
  g.fillStyle = INK; g.beginPath(); g.arc(w / 2, h / 2, 74, 0, 7); g.fill(); g.strokeStyle = BLOOD; g.lineWidth = 6; g.beginPath(); g.arc(w / 2, h / 2, 60, 0, 7); g.stroke(); g.fillStyle = BLOOD; g.beginPath(); g.arc(w / 2, h / 2, 7, 0, 7); g.fill();
}

// ---------------------------------------------------------------- the rules of the road
export const RULES = [
  ['止まるな。', 'DO NOT STOP.'], ['後ろを見るな。\n近づくだけだ。', 'DO NOT LOOK BACK. IT ONLY HELPS THEM.'], ['ブレーキは\n一度だけ。', 'YOU MAY BRAKE ONCE.'], ['速い者から\n家に帰れる。', 'THE FAST GO HOME FIRST.'],
  ['雨は\n数に入れない。', 'THE RAIN DOES NOT COUNT.'], ['道は\n覚えている。', 'THE ROAD REMEMBERS YOU.'], ['この角に\n二度目はない。', 'THIS CORNER IS GIVEN ONCE.'], ['燃料は朝まで。\n朝は遠い。', 'FUEL UNTIL MORNING. MORNING IS FAR.'],
  ['出口はない。\nそこまで走れ。', 'THERE IS NO EXIT. DRIVE TO IT.'], ['誰も見ていない。\n踏め。', 'NOBODY IS WATCHING. PUSH.'], ['助手席は\n空けておけ。', 'KEEP THE OTHER SEAT EMPTY.'], ['数えるな。\n走れ。', 'DO NOT COUNT. DRIVE.'],
];
const NUM = '一二三四五六七八九', kanji = (n) => (n < 10 ? NUM[n - 1] : n === 10 ? '十' : `十${NUM[n - 11]}`);
// a heavy gothic on purpose: a mincho has hairlines that go at speed, and this is read from a car
const GOTHIC = '"Yu Gothic",YuGothic,"Hiragino Sans","Hiragino Kaku Gothic ProN","Noto Sans JP","Noto Sans CJK JP","BIZ UDPGothic",Meiryo,"IPAPGothic",sans-serif', SANS = '"Helvetica Neue",Helvetica,"Arial Nova",Arial,"Liberation Sans",sans-serif';
const spaced = (g, s, x, y, gap) => { for (const c of s) { g.fillText(c, x, y); x += g.measureText(c).width + gap; } return x; }, spacedW = (g, s, gap) => [...s].reduce((a, c) => a + g.measureText(c).width + gap, -gap);
function drawRule(g, i, w, h) {
  const [jp, en] = RULES[i], L = jp.split('\n'); g.textBaseline = 'alphabetic'; g.fillStyle = BLOOD; g.font = `700 27px ${GOTHIC}`; g.fillText(`第${kanji(i + 1)}条`, 40, 52); g.fillRect(40, 66, 30, 3);
  const size = Math.min(L.length > 1 ? 88 : 116, (w - 84) / Math.max(...L.map((l) => [...l].length - (l.endsWith('。') ? 0.5 : 0)))); g.fillStyle = '#ffffff'; g.font = `700 ${size}px ${GOTHIC}`; L.forEach((l, k) => g.fillText(l, 38, (L.length > 1 ? 156 : 206) + k * size * 1.14));
  let f = 25; g.font = `500 ${f}px ${SANS}`; const full = spacedW(g, en, 3.4); if (full > w - 80) { f *= (w - 80) / full; g.font = `500 ${f}px ${SANS}`; } spaced(g, en, 40, h - 30, 3.4 * (f / 25));
}
function drawLabel(g, jp, en, w, h, red, mid) { g.textBaseline = 'middle'; g.fillStyle = red ? BLOOD : '#ffffff'; g.font = `700 50px ${GOTHIC}`; const a = g.measureText(jp).width, room = w - a - 44; const jpFont = g.font; let f = 28; g.font = `500 ${f}px ${SANS}`; const q = spacedW(g, en, 4); if (q > room) f *= room / q; g.font = `500 ${f}px ${SANS}`; const x0 = mid ? (w - a - 22 - Math.min(q, room)) / 2 : 8; spaced(g, en, x0 + a + 22, h / 2 + 3, (4 * f) / 28); g.font = jpFont; g.fillText(jp, x0, h / 2 + 2); }

// ---------------------------------------------------------------- the sheet: 4096 x 2048, everything on a fixed grid the shader knows
const W = 4096, H = 2048, uv = (x, y, w, h) => [(x + 1) / W, 1 - (y + h - 1) / H, (x + w - 1) / W, 1 - (y + 1) / H];
export const CARD = [396, 634], RULE = [672, 336], FIGURE = [200, 330], SUITC = [360, 360], LABEL = [672, 72], FIELD = 160;
// the field: how far each point of a suit is from its edge, over -REACH to REACH. 0.5 on the edge, more inside, DEEP from black to white
export const REACH = 1.4, DEEP = 1.2;
const cx = (i) => 6 + i * 408, rx = (i) => 5 + i * 682, ry = (j) => 660 + j * 346, fx = (i) => 1456 + i * 216;
export const CELL = {
  card: Object.fromEntries([...FACES.map(([s, n], i) => [`${s}${n}`, uv(cx(i), 6, ...CARD)]), ['back', uv(cx(9), 6, ...CARD)]]),
  rule: uv(rx(0), ry(0), ...RULE), ruleStep: [682 / W, -346 / H, 6], figure: uv(fx(0), 1366, ...FIGURE), figureStep: 216 / W, colon: uv(fx(10), 1366, ...FIGURE),
  suit: uv(4, 1360, ...SUITC), suitStep: 364 / W, field: uv(8, 1856, FIELD, FIELD), fieldStep: (FIELD + 12) / W, label: (i) => uv(rx(i % 6), 1760 + ((i / 6) | 0) * 82, ...LABEL),
};
export const LABELS = { drivers: 0, driving: 1, morning: 2, shutter: 3, towards: 4 };
const LTEXT = [['ドライバー', 'DRIVERS'], ['まだ帰っていない', 'NOT HOME YET'], ['朝まで', 'UNTIL MORNING'], ['出庫注意', 'ONE IS COMING OUT', 1], ['こちら', 'THIS WAY']];
const SCALE = { high: 1, mid: 0.75, low: 0.5 };
let sheet = null;
/** the sheet, at the size this quality needs. Asked for a bigger one it paints again; a smaller one has to wait until the map goes */
export function cardAtlas(o) { const g = paintCards(o); for (;;) { const r = g.next(); if (r.done) return r.value; } }
/** the same, a few cells at a time: ask for it first when a map is built while somebody drives, and cardAtlas() finds it done */
export function* paintCards({ quality = 'high' } = {}) {
  const k = SCALE[quality] || 1; if (sheet && sheet.k >= k) return sheet; sheet?.dispose();
  const c = document.createElement('canvas'); c.width = W * k; c.height = H * k; const g = c.getContext('2d', { willReadFrequently: true }); g.scale(k, k); g.fillStyle = '#000'; g.fillRect(0, 0, W, H);
  const cell = (x, y, [w, h], fn, pad = 4) => { g.save(); g.beginPath(); g.rect(x - pad, y - pad, w + pad * 2, h + pad * 2); g.clip(); g.translate(x, y); fn(w, h); g.restore(); };
  for (const [i, [s, n, night]] of FACES.entries()) { cell(cx(i), 6, CARD, (w, h) => { g.scale(w / 400, h / 640); drawCard(g, s, n, !!night, 400, 640); }); yield; } cell(cx(9), 6, CARD, (w, h) => { g.scale(w / 400, h / 640); drawBack(g, 400, 640); });
  for (const i of RULES.keys()) { cell(rx(i % 6), ry((i / 6) | 0), RULE, (w, h) => drawRule(g, i, w, h)); if (i % 3 === 2) yield; } yield;
  SUITS.forEach((s, i) => cell(4 + i * 364, 1360, SUITC, () => drawSuit(g, s, 180, 180, 172, '#fff'), 0)); yield;
  for (let d = 0; d < 10; d++) cell(fx(d), 1366, FIGURE, (w, h) => figure(g, d, 6, 6, w - 12, h - 12, '#fff', '#000', 0.23)); cell(fx(10), 1366, FIGURE, (w, h) => { g.fillStyle = '#fff'; for (const y of [0.32, 0.68]) g.fillRect(w / 2 - 22, h * y - 22, 44, 44); });
  yield; LTEXT.forEach(([jp, en, r], i) => cell(rx(i % 6), 1760, LABEL, (w, h) => drawLabel(g, jp, en, w, h, r, i > 2)));
  { const n = 96, f = document.createElement('canvas'); f.width = n; f.height = n; const q = f.getContext('2d', { willReadFrequently: true }), I = q.createImageData(n, n); for (const [i, name] of SUITS.entries()) { yield; const d = suitField(name); for (let y = 0; y < n; y++) { if (y % 12 === 11) yield; for (let x = 0; x < n; x++) { const v = 0.5 - d(((x + 0.5) / n * 2 - 1) * REACH, (1 - (y + 0.5) / n * 2) * REACH) / DEEP, e = Math.max(0, Math.min(1, v)), o = (y * n + x) * 4; I.data[o] = I.data[o + 1] = I.data[o + 2] = Math.round(255 * (e < 0.0031308 ? e * 12.92 : 1.055 * e ** (1 / 2.4) - 0.055)); I.data[o + 3] = 255; } } q.putImageData(I, 0, 0); g.drawImage(f, 8 + i * (FIELD + 12), 1856, FIELD, FIELD); } }
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8; tex.minFilter = THREE.LinearMipmapLinearFilter;
  return (sheet = { tex, k, canvas: c, dispose() { tex.dispose(); if (sheet?.tex === tex) sheet = null; } });
}
