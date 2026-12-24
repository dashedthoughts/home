// Buildings the kit does not have, made from its parts: the glass corner on the square, walls for the big screens, the station,
// boutiques under the zelkovas, department stores in Ginza, the house with the clock. Same shader, two draw calls each.
// Origin on the pavement under the middle of the face, front +z, metres. What they return: { group, pools, size, dispose }.
import * as THREE from 'three';
import { finish } from '../batch.js';
import { Kit, KIND, WALL, lin, rng } from './kit/signbase.js';
import { addSign, addBlade, addStack, addNeon, addNeonBlade, findSign, signAtlas } from './kit/signs.js';
import { frontSheet } from './kit/frontsheet.js';
import { box, boards, streetSheet } from './signs.js';

const { GLOW, WINDOW, LIT, CLOTH, FLATWIN } = KIND, DARK = [0.03, 0.032, 0.038], STEEL = [0.16, 0.165, 0.175], WHITE = [1, 1, 1];
const TINT = ['#ffd8a4', '#fff0d8', '#eaf4ff', '#ffe2b8', '#ffc890', '#d8ecff'];
const start = (q) => { signAtlas({ quality: q }); frontSheet({ quality: q }); streetSheet(); return new Kit(q); };
/** a pane with a room behind it */
const pane = (k, x, y, z, w, h, tint, on, type, seed, sill = 0.05) => (k.lo ? k.panel(x, y, z, w, h, tint, { kind: FLATWIN, gain: on * 0.6, uv: [0, 0, 1, 1] }) : k.panel(x, y, z, w, h, tint, { kind: WINDOW, gain: on, uv: [0, 0, w, h], seed: seed * 251, wall: type, e: [w, h, sill] }));
/** the outline of a corner: nose at the origin, wings running back at 45 degrees. [x, z, nx, nz, distance] */
export function nose(R, wing, step) {
  const out = [], a = Math.PI / 4, n = Math.max(4, Math.round((R * 2 * a) / step)), m = Math.max(1, Math.round(wing / step)), c = Math.SQRT1_2; let s = 0;
  for (let i = m; i > 0; i--) { const t = (i / m) * wing; out.push([-c * R - c * t, -R + c * R - c * t, -c, c, s]); s += wing / m; }
  for (let i = 0; i <= n; i++) { const q = -a + (i / n) * 2 * a; out.push([Math.sin(q) * R, -R + Math.cos(q) * R, Math.sin(q), Math.cos(q), s]); s += (R * 2 * a) / n; } s -= (R * 2 * a) / n;
  for (let i = 1; i <= m; i++) { const t = (i / m) * wing; s += wing / m; out.push([c * R + c * t, -R + c * R - c * t, c, c, s]); }
  return out;
}

/** THE GLASS CORNER: a rounded nose of stacked shop floors, each lit its own way, bright edges on every slab, signs climbing the wings.
 *  gap: [from, to] heights left dark for a screen that wraps the nose */
export const glassCorner = (o) => finish(glassSteps(o));
export function* glassSteps({ floors = 10, R = 7, wing = 15, ground = 5.2, fh = 3.7, gap = null, seed = 1, quality = 'high' } = {}) {
  const k = start(quality), r = rng(seed * 977 + 5), P = nose(R, wing, quality === 'low' ? 3.4 : 1.75), H = ground + floors * fh, at = (p, y, o = 0) => [p[0] + p[2] * o, y, p[1] + p[3] * o], cream = [0.4, 0.39, 0.37];
  const band = (y0, y1, o, c, q) => { for (let i = 1; i < P.length; i++) k.quad(at(P[i - 1], y0, o), at(P[i], y0, o), at(P[i], y1, o), at(P[i - 1], y1, o), c, q); }, lid = (y, o0, o1, c, down) => { for (let i = 1; i < P.length; i++) { const a = P[i - 1], b = P[i]; if (down) k.quad(at(a, y, o0), at(b, y, o0), at(b, y, o1), at(a, y, o1), c); else k.quad(at(a, y, o1), at(b, y, o1), at(b, y, o0), at(a, y, o0), c); } };
  const glass = (y, h, tint, on, type, sill) => { for (let i = 1; i < P.length; i++) { const a = P[i - 1], b = P[i], w = Math.hypot(b[0] - a[0], b[1] - a[1]); k.at((a[0] + b[0]) / 2, y + h / 2, (a[1] + b[1]) / 2, Math.atan2(a[2] + b[2], a[3] + b[3]), () => { pane(k, 0, 0, 0, w, h, tint, on * (0.8 + r() * 0.3), type, r(), sill); }); if (!k.lo) k.bar(at(a, y, 0.05), at(a, y + h, 0.05), 0.07, STEEL); } };
  // the street floor: tall, very bright, open
  glass(0.12, ground - 0.9, lin('#fff2dc'), 1.25, 0, 0.02); band(ground - 0.8, ground + 0.05, 0.5, DARK); lid(ground - 0.8, 0, 0.5, [0.4, 0.38, 0.34], true); lid(ground + 0.05, 0, 0.5, cream);
  const white = lin('#fff4e2'); for (let i = 1; i < P.length; i++) k.tube([at(P[i - 1], ground - 0.84, 0.46), at(P[i], ground - 0.84, 0.46)], 0.05, white, 2.6); k.pool(0, 2.4, 1.6, white, 9, { w: 8, h: 4, radius: 12 }); for (const s of [-1, 1]) k.pool(s * (wing * 0.55 + R * 0.5), 2.4, -wing * 0.45, white, 7, { w: 6, h: 4, radius: 10 });
  const MOOD = [['#fff0d8', 0, 1.1], ['#ffb46a', 0, 0.95], ['#d8ecff', 0, 1.15], ['#ff7ab8', 3, 0.7], ['#ffe2b0', 0, 1.05], ['#8ad8ff', 3, 0.65], ['#fff6ea', 2, 0.9], ['#ff9a5a', 1, 0.8], ['#c8a0ff', 3, 0.6], ['#fff0d8', 0, 1.0], ['#e8fff0', 0, 1.0]], NEONS = ['#ff2a50', '#ffb030', '#30e0a0', '#48b8ff', '#ffffff'];
  for (let f = 0; f < floors; f++) {
    yield; const y = ground + f * fh, dark = gap && y + fh > gap[0] + 0.6 && y < gap[1] - 0.6; band(y + fh - 0.42, y + fh, 0.3, cream); lid(y + fh - 0.42, 0, 0.3, [0.2, 0.19, 0.18], true); lid(y + fh, 0, 0.3, cream);
    if (dark) { band(y, y + fh - 0.42, 0, DARK, { wall: WALL.PANEL }); continue; } const [c, t, on] = MOOD[(f + seed) % MOOD.length]; glass(y + 0.06, fh - 0.5, lin(c), on, t, 0.05);
    const e = lin(f % 3 === 2 ? NEONS[(f + seed) % 5] : '#fff2e0'); if (!k.lo || f % 2) for (let i = 1; i < P.length; i++) k.tube([at(P[i - 1], y + fh - 0.45, 0.31), at(P[i], y + fh - 0.45, 0.31)], 0.04, e, 1.9); k.pool(0, y + 1.8, 0.8, lin(c), 1.4 * on, { w: 7, h: 2, radius: 5 });
    // names along the wings
    for (const s of [-1, 1]) if (r() < 0.85) { const d = R * 0.5 + wing * (0.3 + 0.35 * r()), c2 = Math.SQRT1_2; k.at(s * c2 * (R + d * 0.9), 0, -R + c2 * R - c2 * d * 0.9, (s * Math.PI) / 4, () => addSign(k, findSign(null, { shape: 'h', up: true, rnd: r }), 0, y + fh - 0.95, 4.2 + r() * 1.6, { z: 0.34, d: 0.2 })); }
  }
  // blades on the ends of the wings, one above another
  for (const [i, s] of [[0, -1], [P.length - 1, 1]]) { const p = P[i]; k.at(p[0], 0, p[1], (s * Math.PI) / 4, () => { let y = ground + 0.6; while (y < H - 3) { const h = 3.4 + r() * 3.4; addBlade(k, findSign(null, { shape: 'v', rnd: r }), -s * 0.5, y, Math.min(h, H - y), { z: 0.1, gap: 0.2 + r() * 0.5 }); y += h + 0.4; } }); }
  // plain sides, the roof, and what stands on it
  const E = P[P.length - 1], A = P[0], D = E[1] - 14; k.quad([E[0], 0, E[1]], [E[0], 0, D], [E[0], H, D], [E[0], H, E[1]], cream, { wall: WALL.PANEL, div: 4 }); k.quad([A[0], 0, D], [A[0], 0, A[1]], [A[0], H, A[1]], [A[0], H, D], cream, { wall: WALL.PANEL, div: 4 }); k.quad([E[0], 0, D], [A[0], 0, D], [A[0], H, D], [E[0], H, D], cream, { wall: WALL.PANEL, div: 6 });
  for (let i = 1; i < P.length; i++) { const a = P[i - 1], b = P[i]; k.quad([a[0], H, a[1]], [b[0], H, b[1]], [b[0], H, D], [a[0], H, D], DARK); } band(H, H + 1, 0.05, cream); for (let i = 1; i < P.length; i++) k.tube([at(P[i - 1], H + 1.02, 0.08), at(P[i], H + 1.02, 0.08)], 0.06, lin('#ff3a5a'), 2.4);
  yield; return yield* k.doneSteps({ size: { w: E[0] * 2, h: H, d: -D } });
}

/** A WALL FOR SCREENS: glass and dark panels, a lit cornice, blades at both ends. holes: [x0, y0, x1, y1] left plain */
export function screenHouse({ w = 32, h = 38, d = 24, ground = 4.4, holes = [], seed = 1, tone = '#ff3c6a', style = 0, quality = 'high' } = {}) {
  const k = start(quality), r = rng(seed * 613 + 9), fh = 3.6, n = Math.floor((h - ground - 1) / fh), X = w / 2, wall = [[0.13, 0.13, 0.15], [0.32, 0.3, 0.27], [0.07, 0.075, 0.09]][style], hit = (x, y, a, b) => holes.some((q) => x + a / 2 > q[0] && x - a / 2 < q[2] && y + b / 2 > q[1] && y - b / 2 < q[3]);
  k.quad([-X, ground, 0], [X, ground, 0], [X, h, 0], [-X, h, 0], wall, { wall: WALL.PANEL, div: 1.6 }); k.quad([X, 0, 0], [X, 0, -d], [X, h, -d], [X, h, 0], wall, { wall: WALL.PANEL, div: 3 }); k.quad([-X, 0, -d], [-X, 0, 0], [-X, h, 0], [-X, h, -d], wall, { wall: WALL.PANEL, div: 3 }); k.quad([X, 0, -d], [-X, 0, -d], [-X, h, -d], [X, h, -d], wall, {}); k.quad([-X, h, 0], [X, h, 0], [X, h, -d], [-X, h, -d], DARK);
  const m = Math.round(w / 1.9), pw = (w - 1.2) / m; for (let f = 0; f < n; f++) { const y = ground + 0.5 + f * fh, on = r() < 0.75, t = lin(TINT[(r() * 6) | 0]); for (let i = 0; i < m; i++) { const x = -X + 0.6 + (i + 0.5) * pw; if (hit(x, y + 1.6, pw, fh)) continue; pane(k, x, y + 1.55, 0.03, pw - 0.12, fh - 0.9, t, on ? 0.6 + r() * 0.5 : 0.03, [0, 0, 2, 1][(r() * 4) | 0], r(), 0.3); } if (!k.lo) for (const [a, b] of [[-X, X]]) k.box((a + b) / 2, y - 0.25, 0.1, b - a, 0.2, 0.2, STEEL, { skip: 'b', div: 3 }); }
  const c = lin(tone); for (const s of [-1, 1]) { k.tube([[s * (X - 0.15), ground + 0.4, 0.18], [s * (X - 0.15), h - 0.1, 0.18]], 0.07, c, 2.4); k.pool(s * (X - 0.4), h * 0.55, 0.9, c, 5, { w: 0.4, h: h * 0.8, radius: 9 }); let y = ground + 0.5; while (y < h - 3) { const q = Math.min(h - y, 3.2 + r() * 4); if (r() < 0.3) { addNeonBlade(k, ['酒', '珈琲', '麻雀', 'カラオケ'][(r() * 4) | 0], s * (X - 0.7), y, 0.95, { z: 0.1, colors: [['red', 'white'], ['green', 'amber'], ['cyan', 'pink']][(r() * 3) | 0] }); } else addBlade(k, findSign(null, { shape: 'v', rnd: r }), s * (X - 0.7), y, q, { z: 0.1, gap: 0.2 + r() * 0.7 }); y += q + 0.5; } }
  k.tube([[-X, h + 0.05, 0.12], [X, h + 0.05, 0.12]], 0.07, c, 2.4); k.box(0, h + 0.5, -0.15, w, 1, 0.3, wall, { div: 3 });
  for (let f = 0; f < 3; f++) { const x = (r() - 0.5) * w * 0.7, y = ground + 0.7 + f * fh; if (!hit(x, y, 6, 1)) addSign(k, findSign(null, { shape: 'h', rnd: r }), x, y + 2.6, 5, { z: 0.1, d: 0.25 }); }
  return k.done({ size: { w, h, d } });
}

/** THE STATION: a long glass hall, white inside, its name across the top */
export function station({ w = 40, h = 13, d = 20, quality = 'high' } = {}) {
  const k = start(quality), r = rng(41), X = w / 2, n = Math.round(w / 3.2), pw = w / n, conc = [0.3, 0.3, 0.29], cool = lin('#f2f8ff'); for (let i = 0; i <= n; i++) k.box(-X + i * pw, h / 2, 0.1, 0.42, h, 0.6, conc, { div: 2 });
  for (let i = 0; i < n; i++) { const x = -X + (i + 0.5) * pw; pane(k, x, 1.95, -0.1, pw - 0.42, 3.7, cool, 1.35, 0, r(), 0.02); pane(k, x, 6.3, -0.1, pw - 0.42, 3.9, lin(TINT[i % 3]), 1.0, 0, r(), 0.1); pane(k, x, 10.5, -0.1, pw - 0.42, 3.0, lin('#ffe4bc'), r() < 0.7 ? 0.7 : 0.05, 2, r(), 0.4); }
  for (const y of [4.05, 8.5, h]) k.box(0, y, 0.25, w + 0.6, 0.5, 1.1, conc, { div: 2 }); k.box(0, 4.2, 1.9, w, 0.22, 3.6, [0.24, 0.24, 0.24], { div: 2 }); for (let i = 0; i < n; i++) k.box(-X + (i + 0.5) * pw, 4.06, 2.1, pw * 0.6, 0.06, 0.2, cool, { kind: GLOW, gain: 3 }); for (let i = 0; i < 4; i++) k.pool(-X + (i + 0.5) * (w / 4), 3.6, 2.6, cool, 6, { w: w / 4, h: 0.4, radius: 9 });
  box(k, 'station', -w * 0.12, 9.9, 0.75, 15, 2.8, 0.4, 1.3, lin('#e8fff0'), { halo: 0.06 }); for (const s of [-1, 1]) k.tube([[-X, h + 0.3 * s, 0.85], [X, h + 0.3 * s, 0.85]], 0.05, lin('#30d868'), 2);
  k.quad([X, 0, 0], [X, 0, -d], [X, h, -d], [X, h, 0], conc, { wall: WALL.PANEL, div: 3 }); k.quad([-X, 0, -d], [-X, 0, 0], [-X, h, 0], [-X, h, -d], conc, { wall: WALL.PANEL, div: 3 }); k.quad([-X, h, 0], [X, h, 0], [X, h, -d], [-X, h, -d], DARK); k.quad([X, 0, -d], [-X, 0, -d], [-X, h, -d], [X, h, -d], conc, { wall: WALL.PANEL });
  return boards(k, { size: { w, h, d } });
}

const figure = (k, x, z, h, c) => { const n = k.hi ? 10 : 6; k.turned(x, 0.3, z, [[0.13, 0], [0.16, 0.5], [0.12, 0.92], [0.2, 1.3], [0.17, 1.42], [0.05, 1.48], [0.05, 1.54], [0.09, 1.6], [0.09, 1.74], [0.01, 1.8]].map(([a, b]) => [a, b * h]), n, c); k.box(x, 0.15, z, 0.7, 0.3, 0.7, [0.6, 0.58, 0.54]); };
/** a room behind open glass, lit from its own ceiling */
/** a lit window with a floor, three walls and somebody in it wearing the clothes. x0 to x1, h high, d deep */
export function showroom(k, x0, x1, h, d, wall, tint, r, props = true) {
  const v = k.lo ? 0 : 1, q = { div: v }, T = lin(tint); k.quad([x0, 0.03, 0], [x1, 0.03, 0], [x1, 0.03, -d], [x0, 0.03, -d], [0.3, 0.28, 0.25], q); k.quad([x0, h, -d], [x1, h, -d], [x1, h, 0], [x0, h, 0], wall, q); k.quad([x0, 0, -d], [x1, 0, -d], [x1, h, -d], [x0, h, -d], wall, q); k.quad([x0, 0, 0], [x0, 0, -d], [x0, h, -d], [x0, h, 0], wall, q); k.quad([x1, 0, -d], [x1, 0, 0], [x1, h, 0], [x1, h, -d], wall, q);
  const w = x1 - x0, n = Math.max(1, Math.round(w / 2.2)); for (let i = 0; i < n; i++) { const x = x0 + ((i + 0.5) * w) / n; k.box(x, h - 0.04, -1.1, 0.7, 0.05, 0.16, T, { kind: GLOW, gain: 3.2 }); k.pool(x, h - 0.3, -1.1, T, 1.5, { quiet: true, w: 0.8 }); if (props) { if (r() < 0.7) figure(k, x + (r() - 0.5) * 0.5, -0.8 - r() * 0.6, 0.95 + r() * 0.08, [[0.6, 0.55, 0.5], [0.05, 0.05, 0.06], [0.35, 0.05, 0.05], [0.1, 0.18, 0.3], [0.5, 0.36, 0.1]][(r() * 5) | 0]); else { k.box(x, 0.45, -1, 0.9, 0.9, 0.6, [0.5, 0.47, 0.42]); k.box(x, 0.99, -1, 0.4, 0.18, 0.24, [0.35, 0.06, 0.05]); } } }
  k.pool((x0 + x1) / 2, h * 0.5, 1, T, w * 0.75, { w: w * 0.9, h: h * 0.7, radius: 7 });
}
/** A BOUTIQUE: one tall lit window, a quiet name, a pattern of light above. look 0..3 */
export function boutique({ w = 13, floors = 3, look = 0, seed = 1, d = 9, quality = 'high' } = {}) {
  const k = start(quality), r = rng(seed * 379 + 3), X = w / 2, gh = 4.6, fh = 3.5, h = gh + 0.7 + floors * fh, wall = [[0.4, 0.385, 0.36], [0.05, 0.05, 0.055], [0.26, 0.15, 0.09], [0.36, 0.37, 0.38]][look], tint = ['#ffe6c0', '#fff2e0', '#ffd49a', '#f0f6ff'][look], e = 0.35;
  showroom(k, -X + e, X - e, gh, 3.4, [0.62, 0.58, 0.52], tint, r); for (const s of [-1, 1]) k.box(s * (X - e / 2), gh / 2, 0, e, gh, 0.4, wall, { div: 1.2 }); if (!k.lo) for (let i = 1; i < 4; i++) k.box(-X + (i * w) / 4, gh / 2, 0.02, 0.06, gh, 0.08, DARK);
  k.box(0, gh + 0.35, 0.05, w, 0.7, 0.5, wall, { div: 1.2 }); box(k, `n${(seed + look) % 8}`, -w * 0.18, gh + 0.36, 0.34, 3.6, 0.6, 0.04, 2.2, null, { rim: wall }); k.quad([-X, gh, 0], [X, gh, 0], [X, h, 0], [-X, h, 0], wall, { wall: look === 2 ? WALL.WOOD : look === 0 ? WALL.PANEL : WALL.PLAIN, div: 1.4 });
  const T = lin(tint); for (let f = 0; f < floors; f++) {
    const y = gh + 0.7 + f * fh; if (look === 0) { const n = Math.round(w / 1.25); for (let i = 0; i < n; i++) { const x = -X + ((i + 0.5) * w) / n; pane(k, x, y + fh / 2, 0.03, 0.72, fh - 0.5, T, r() < 0.75 ? 0.85 : 0.05, 3, r()); if (!k.lo) k.box(x + w / n / 2, y + fh / 2, 0.16, 0.12, fh, 0.32, wall, { skip: 'btd' }); } } // stone fins
    else if (look === 1) { const n = Math.round(w / 1.9); for (let i = 0; i < n; i++) for (let j = 0; j < 2; j++) { const x = -X + ((i + 0.5 + (j ? 0.5 : 0)) * w) / n; if (x > X - 0.8) continue; k.panel(x, y + 0.9 + j * 1.7, 0.04, 1.2, 1.2, T, { kind: GLOW, gain: r() < 0.6 ? 0.45 + r() * 0.5 : 0.04 }); } } // black, punched with squares of light
    else if (look === 2) { for (const s of [-1, 1]) pane(k, s * w * 0.24, y + fh / 2, 0.03, w * 0.4, fh - 0.7, T, 0.9, 0, r()); if (!k.lo) for (let i = 0; i < 16; i++) k.box(-X + ((i + 0.5) * w) / 16, y + fh / 2, 0.24, 0.09, fh, 0.2, [0.3, 0.16, 0.08], { skip: 'btd' }); } // cedar louvres over warm glass
    else { const n = Math.round(w / 1.6); for (let i = 0; i < n; i++) { const x = -X + ((i + 0.5) * w) / n, o = i % 2 ? 0.25 : 0; pane(k, x, y + fh / 2, 0.03 + o, w / n - 0.05, fh - 0.1, i % 3 ? T : lin('#cfe4ff'), 0.55 + r() * 0.35, 3, r()); } k.tube([[-X, y, 0.35], [X, y, 0.35]], 0.035, T, 1.8); } // pleated glass
  }
  for (const s of [-1, 1]) k.quad(...(s > 0 ? [[X, 0, 0], [X, 0, -d], [X, h, -d], [X, h, 0]] : [[-X, 0, -d], [-X, 0, 0], [-X, h, 0], [-X, h, -d]]), wall, { div: 3 }); k.box(0, h + 0.2, -0.1, w, 0.5, 0.3, wall, { div: 3 }); k.quad([-X, h, 0], [X, h, 0], [X, h, -d], [-X, h, -d], DARK); k.tube([[-X, h - 0.1, 0.12], [X, h - 0.1, 0.12]], 0.035, T, 1.8);
  return boards(k, { size: { w, h, d } });
}
/** A DEPARTMENT STORE for the boulevard: stone piers lit from below, gold signs, deep windows */
export function store({ w = 18, floors = 7, look = 0, seed = 1, d = 11, quality = 'high' } = {}) {
  const k = start(quality), r = rng(seed * 227 + 1), X = w / 2, gh = 5, fh = 3.7, h = gh + 0.9 + floors * fh, stone = [[0.36, 0.31, 0.24], [0.1, 0.1, 0.115], [0.4, 0.38, 0.35]][look % 3], tint = ['#ffdca4', '#ffe8c4', '#ffd090'][look % 3], T = lin(tint), gold = lin('#ffb648'), n = Math.round(w / 3.1), pw = w / n;
  for (let i = 0; i < n; i++) showroom(k, -X + i * pw + 0.3, -X + (i + 1) * pw - 0.3, gh - 0.5, 2.6, [0.5, 0.42, 0.32], tint, r, !k.lo); k.quad([-X, gh - 0.5, 0], [X, gh - 0.5, 0], [X, h, 0], [-X, h, 0], stone, { wall: WALL.PANEL, div: 1.5 });
  for (let i = 0; i <= n; i++) { const x = -X + i * pw; k.box(x, h / 2, 0.16, 0.7, h, 0.5, stone, { div: 1.3, skip: 'bd' }); k.pool(x, gh + 1.3, 0.9, gold, 1.7, { w: 0.4, h: 1.5 }); k.box(x, gh + 0.5, 0.55, 0.4, 0.16, 0.3, gold, { kind: GLOW, gain: 1.6 }); }
  k.box(0, gh + 0.1, 0.45, w + 0.3, 0.7, 1.1, stone, { div: 1.5 }); k.tube([[-X, gh - 0.3, 0.95], [X, gh - 0.3, 0.95]], 0.04, gold, 2.4); box(k, `n${(seed * 3 + look) % 8}`, 0, gh + 0.12, 1.04, 5, 0.6, 0.03, 2.4, null, { rim: stone });
  for (let f = 0; f < floors; f++) { const y = gh + 0.9 + f * fh, on = r() < 0.8; for (let i = 0; i < n; i++) pane(k, -X + (i + 0.5) * pw, y + fh / 2, 0.02, pw - 0.8, fh - 0.8, T, on ? 0.65 + r() * 0.4 : 0.05, [0, 1, 2][(r() * 3) | 0], r(), 0.4); if (!k.lo) k.box(0, y - 0.05, 0.2, w, 0.16, 0.35, stone, { skip: 'b', div: 1.6 }); }
  k.box(0, h + 0.3, 0.1, w + 0.4, 0.7, 0.9, stone, { div: 1.5 }); for (const y of [h - 0.12, h + 0.68]) k.tube([[-X, y, 0.6], [X, y, 0.6]], 0.045, gold, 2.2);
  const s = seed % 2 ? 1 : -1, g = `g${seed % 4}`, gy = gh + 6.2; k.box(s * (X - 0.4), gy, 1.25, 0.34, 7.6, 1.9, DARK); for (const q of [-1, 1]) k.panel(s * (X - 0.4) + q * 0.18, gy, 1.25, 1.75, 7.3, WHITE, { kind: KIND.SIGN, uv: streetSheet().uv[g], gain: g === 'g1' ? 1.2 : 2.2, ry: (q * Math.PI) / 2 }); k.halo(s * (X - 0.4), gy, 1.25, 1.8, 7.3, 1.6, gold, 0.12, { ry: Math.PI / 2 }); k.pool(s * (X - 0.4), gy, 1.6, gold, 4, { w: 0.3, h: 7, radius: 8 });
  for (const q of [-1, 1]) k.quad(...(q > 0 ? [[X, 0, 0], [X, 0, -d], [X, h, -d], [X, h, 0]] : [[-X, 0, -d], [-X, 0, 0], [-X, h, 0], [-X, h, -d]]), stone, { wall: WALL.PANEL, div: 3 }); k.quad([-X, h, 0], [X, h, 0], [X, h, -d], [-X, h, -d], DARK);
  return boards(k, { size: { w, h, d } });
}
/** THE HOUSE WITH THE CLOCK: a rounded stone corner with a lit tower on top. Hands stand at a quarter past two */
export function clockHouse({ floors = 6, R = 8, wing = 14, quality = 'high' } = {}) {
  const k = start(quality), r = rng(12), P = nose(R, wing, 2.3), stone = [0.38, 0.32, 0.24], gold = lin('#ffbe5a'), T = lin('#ffe0ac'), gh = 5.4, fh = 3.9, H = gh + floors * fh, at = (p, y, o = 0) => [p[0] + p[2] * o, y, p[1] + p[3] * o], band = (y0, y1, o, c, q) => { for (let i = 1; i < P.length; i++) k.quad(at(P[i - 1], y0, o), at(P[i], y0, o), at(P[i], y1, o), at(P[i - 1], y1, o), c, q); };
  band(0, H, 0, stone, { wall: WALL.PANEL, div: 1.5 }); for (let f = 0; f <= floors; f++) { const y = f ? gh + (f - 1) * fh : 0.2, h = f ? fh - 1.3 : gh - 1.1; for (let i = 1; i < P.length; i++) { const a = P[i - 1], b = P[i], w = Math.hypot(b[0] - a[0], b[1] - a[1]); k.at((a[0] + b[0]) / 2, y + 0.5 + h / 2, (a[1] + b[1]) / 2, Math.atan2(a[2] + b[2], a[3] + b[3]), () => pane(k, 0, 0, 0.04, w - 0.75, h, T, f ? (r() < 0.8 ? 0.9 : 0.05) : 1.4, f ? [0, 1, 2][(r() * 3) | 0] : 0, r(), 0.3)); } }
  for (const [y, o, t] of [[gh - 0.5, 0.7, 0.5], [gh + fh * (floors - 1) - 0.4, 0.35, 0.3], [H, 0.6, 0.6]]) { band(y, y + t, o, stone); for (let i = 1; i < P.length; i++) { const a = P[i - 1], b = P[i]; k.quad(at(a, y, 0), at(b, y, 0), at(b, y, o), at(a, y, o), stone); k.quad(at(a, y + t, o), at(b, y + t, o), at(b, y + t, 0), at(a, y + t, 0), stone); k.tube([at(a, y - 0.05, o), at(b, y - 0.05, o)], 0.045, gold, 2.4); } }
  for (let i = 0; i < P.length; i += 2) { const p = P[i]; k.pool(p[0] + p[2] * 1.1, gh + 0.7, p[1] + p[3] * 1.1, gold, 2.6, { w: 1, h: 1 }); } k.pool(0, 2, 2, T, 10, { w: 10, h: 4, radius: 13 });
  const E = P[P.length - 1], A = P[0], D = E[1] - 10; k.quad([E[0], 0, E[1]], [E[0], 0, D], [E[0], H, D], [E[0], H, E[1]], stone, { wall: WALL.PANEL, div: 4 }); k.quad([A[0], 0, D], [A[0], 0, A[1]], [A[0], H, A[1]], [A[0], H, D], stone, { wall: WALL.PANEL, div: 4 }); for (let i = 1; i < P.length; i++) { const a = P[i - 1], b = P[i]; k.quad([a[0], H + 0.6, a[1]], [b[0], H + 0.6, b[1]], [b[0], H + 0.6, D], [a[0], H + 0.6, D], DARK); }
  // the clock tower: four lit faces over the nose
  const z = -R * 0.72, s = 5.2, y0 = H + 0.6; k.box(0, y0 + 1.1, z, s + 1, 2.2, s + 1, stone, { div: 1.4 }); k.box(0, y0 + 5.2, z, s, 6, s, stone, { div: 1.2, wall: WALL.PANEL }); k.box(0, y0 + 8.4, z, s + 0.9, 0.5, s + 0.9, stone); k.turned(0, y0 + 8.6, z, [[2.6, 0], [2.3, 1.1], [1.2, 2.2], [0.3, 2.7], [0.12, 4.6], [0.01, 5]], k.lo ? 8 : 16, [0.12, 0.2, 0.17]);
  for (let q = 0; q < 4; q++) k.at(0, y0 + 5.2, z, (q * Math.PI) / 2, () => { const f = s / 2 + 0.03, M = k.lo ? 14 : 28, disc = (rad, o, c, g) => { for (let i = 0; i < M; i++) { const a = (i / M) * 6.2832, b = ((i + 1) / M) * 6.2832; k.quad([0, 0, f + o], [Math.sin(b) * rad, Math.cos(b) * rad, f + o], [Math.sin(a) * rad, Math.cos(a) * rad, f + o], [0, 0, f + o], c, { kind: GLOW, gain: g }); } };
    disc(2.25, 0, gold, 0.7); disc(2.05, 0.02, lin('#fff2d6'), 1.5); for (let i = 0; i < 12; i++) { const a = (i / 12) * 6.2832; k.at(Math.sin(a) * 1.75, Math.cos(a) * 1.75, f + 0.06, 0, () => k.panel(0, 0, 0, i % 3 ? 0.1 : 0.2, i % 3 ? 0.1 : 0.2, DARK)); } const hand = (a, L, t) => k.bar([-Math.sin(a) * 0.25, -Math.cos(a) * 0.25, f + 0.1], [Math.sin(a) * L, Math.cos(a) * L, f + 0.1], t, [0.02, 0.018, 0.02]); hand(1.18, 1.15, 0.16); hand(1.57, 1.7, 0.1); k.halo(0, 0, f + 0.1, 3, 3, 2.4, gold, 0.16); k.pool(0, 0, f + 1, gold, 6, { w: 3, h: 3, radius: 9 }); });
  return k.done({ size: { w: E[0] * 2, h: H + 12, d: -D } });
}
/** a tall banner of the electric town, flat on a wall or standing out from it */
export function banner({ key = 'd0', h = 12, out = true, quality = 'high' } = {}) { const k = start(quality), w = h * 0.239, c = lin({ d0: '#ffd020', d1: '#3a6aff', d2: '#ff6a20', d3: '#20e080', d4: '#c8b8ff', d5: '#ff8a2a', d6: '#ff2030', d7: '#c8e0ff' }[key] || '#ffffff'), g = key === 'd5' || key === 'd7' ? 2.2 : 1.35; if (out) k.at(0, h / 2, w / 2 + 0.5, Math.PI / 2, () => { box(k, key, 0, 0, 0, w, h, 0.4, g, c, { two: 1 }); }); else box(k, key, 0, h / 2, 0.3, w, h, 0.35, g, c); if (out) for (const y of [0.5, h / 2, h - 0.5]) k.bar([0, y, 0], [0, y, 0.7], 0.12, STEEL); return boards(k, { size: { w, h } }); }
void CLOTH; void LIT; void addStack; void addNeon; void THREE;
