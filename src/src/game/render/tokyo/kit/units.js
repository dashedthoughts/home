// Ground floors the shops in fronts.js do not cover: the two-storey window of a fashion house, a cafe, an office lobby, a stair door,
// the back door of a house, and the stalls of the lantern alley (which are whole buildings, two floors of black timber and tin).
//   makeUnit({ unit, w, seed, quality })    face at z = 0, opening towards +z, like makeShop; size.h says how high it stands
import { KIND, WALL, lin, rng } from './signbase.js';
import { signAtlas, findSign, addNeon } from './signs.js';
import { bits } from './fronts.js';

const { GLOW, SIGN, WINDOW, FLATWIN } = KIND, { begin, pic, person, room, noren, lantern, crate, steam, frame, entrance, unit, lampIn, pick, STEEL, DARK, WOOD, WARM, COOL, H } = bits;
const WHITE = [1, 1, 1], BLACK = [0.035, 0.033, 0.034], strip = (k, x, y, z, w, d, c, gain = 3) => k.box(x, y, z, w, 0.05, d, c, { kind: GLOW, gain, skip: 'tb' });
const pane = (k, x, y, z, w, h, tint, on, type = 0, seed = 3) => (k.lo ? k.panel(x, y, z, w, h, tint, { kind: FLATWIN, gain: on * 0.55, uv: [0, 0, 1, 1] }) : k.panel(x, y, z, w, h, tint, { kind: WINDOW, gain: on, uv: [0, 0, w, h], seed, wall: type, e: [w, h, 0.7] }));
/** a dress stand: post, body, coat, no head */
const stand = (k, x, y, z, c) => { k.turned(x, y, z, [[0.17, 0], [0.02, 0.02], [0.02, 0.62]], k.hi ? 8 : 5, STEEL); k.turned(x, y + 0.6, z, [[0.27, 0], [0.23, 0.3], [0.17, 0.52], [0.23, 0.82], [0.08, 0.95], [0.05, 1.02]], k.hi ? 10 : 6, c); };
const COATS = [[0.5, 0.42, 0.32], [0.06, 0.06, 0.075], [0.42, 0.05, 0.05], [0.12, 0.2, 0.3], [0.6, 0.58, 0.54], [0.24, 0.27, 0.16]];

export const UNITS = {
  // two floors of warm glass. seed turns the stone round it from pale to black
  vitrine(k, w, r, o) {
    const X = w / 2, T = 7.6, [stone, light, wall] = [[[0.09, 0.09, 0.1], WARM, [0.42, 0.3, 0.2]], [[0.42, 0.39, 0.34], lin('#ffd9a8'), [0.5, 0.42, 0.33]], [[0.2, 0.15, 0.11], lin('#ffe2bc'), [0.36, 0.33, 0.3]]][o.kind | 0], D = 3.6, x0 = -X + 0.35, x1 = X - 0.35;
    room(k, x0, x1, D, 3.7, wall, [0.34, 0.3, 0.26], { ceil: [0.6, 0.57, 0.52] }); k.at(0, 4.0, 0, 0, () => room(k, x0, x1, D, 3.1, wall, [0.3, 0.26, 0.22], { ceil: [0.6, 0.57, 0.52] }));
    for (const y of [3.62, 7.02]) { strip(k, 0, y, -0.7, w - 1.6, 0.1, light, 2.6); strip(k, 0, y, -2.4, w - 1.6, 0.1, light, 1.6); for (const s of [-0.28, 0.28]) lampIn(k, s * w, y - 0.4, -1.1, light, 1.05, w * 0.3); }
    const n = Math.max(2, Math.round((w - 1.5) / 1.5)); for (let i = 0; i < n; i++) { const x = x0 + 0.8 + (i * (x1 - x0 - 1.6)) / (n - 1); if (Math.abs(x - w * 0.24) < 0.9) continue; k.box(x, 0.14, -0.8, 0.8, 0.28, 0.8, [0.6, 0.57, 0.52], { skip: 'bd' }); stand(k, x, 0.28, -0.8, pick(r, COATS)); if (i % 2 === 0) stand(k, x + 0.1, 4.05, -0.9, pick(r, COATS)); }
    for (let f = 0; f < 2; f++) { const y = f * 4; k.bar([x0 + 0.5, y + 1.75, -D + 0.5], [x1 - 0.5, y + 1.75, -D + 0.5], 0.04, STEEL); if (!k.lo) for (let x = x0 + 0.6; x < x1 - 0.6; x += 0.24) if (r() > 0.25) k.box(x, y + 1.2 + r() * 0.08, -D + 0.5, 0.13, 1.05, 0.5, pick(r, COATS), { skip: 'btd' }); }
    if (!k.lo) { person(k, w * 0.05, 0.02, -2.0, 2.6, false, r); person(k, -w * 0.2, 4.05, -1.9, 0.5, false, r); }
    const m = Math.max(2, Math.round(w / 2.4)); for (let i = 0; i <= m; i++) k.box(x0 + ((x1 - x0) * i) / m, T / 2 - 0.2, 0, 0.06, T - 0.5, 0.12, DARK, { skip: 'btd' }); k.box(0, 3.85, 0.02, x1 - x0, 0.34, 0.2, DARK, { skip: 'b' }); k.box(0, 0.05, 0, x1 - x0, 0.1, 0.12, DARK, { skip: 'bd' });
    for (const s of [-1, 1]) k.box(s * (X - 0.175), T / 2, -0.1, 0.35, T, 0.4, stone, { skip: 'btd', wall: WALL.PANEL, div: 1.5 }); k.box(0, T - 0.24, 0, w, 0.48, 0.5, stone, { skip: 'b', div: 1.5 });
    const s = findSign(null, { shape: 'h', rnd: r }); k.panel(w * 0.24, 2.98, 0.08, Math.min(2.4, w * 0.3), Math.min(2.4, w * 0.3) / s.aspect, WHITE, { kind: SIGN, uv: signAtlas().uv[s.key], gain: s.dark ? 2 : 1.1 }); strip(k, w * 0.24, 3.3, 0.35, 2, 0.5, light, 0.9); k.pool(0, 2, 1.4, light, 5.2, { w: w * 0.9, h: 5, radius: 7 }); return T; void o;
  },
  // a painted timber front with one wide window and the lamps low
  cafe(k, w, r) {
    const X = w / 2, D = 4, c = pick(r, [[0.07, 0.12, 0.1], [0.24, 0.13, 0.07], [0.1, 0.12, 0.17], [0.5, 0.46, 0.38]]); room(k, -X, X, D, H, [0.42, 0.3, 0.2], [0.16, 0.1, 0.06], { wall: WALL.WOOD, ceil: [0.14, 0.1, 0.07] }); pic(k, 'bottles', 0.3, 1.9, -D + 0.03, w * 0.7, 0.9, 0.8); k.box(0.2, 0.55, -2.8, w * 0.66, 1.1, 0.6, [0.26, 0.15, 0.08], { wall: WALL.WOOD, div: 0.8 });
    for (let i = 0; i < 4; i++) { const x = -X + 0.7 + (i * (w - 1.4)) / 3; k.bar([x, H, -1.3], [x, 2.2, -1.3], 0.012, DARK); k.turned(x, 2.05, -1.3, [[0, 0], [0.09, 0.05], [0.07, 0.15]], 6, WARM, { kind: GLOW, gain: 4 }); lampIn(k, x, 1.95, -1.2, WARM, 0.9); }
    if (!k.lo) for (let i = 0; i < Math.floor((w - 1.8) / 1.3); i++) { const x = -X + 0.8 + i * 1.3; k.turned(x, 0, -0.75, [[0.2, 0], [0.03, 0.04], [0.03, 0.7], [0.32, 0.72], [0, 0.74]], 8, [0.3, 0.18, 0.1]); if (r() < 0.75) person(k, x + 0.42, -0.02, -0.75, -Math.PI / 2, true, r); }
    const dx = X - 0.75; k.box((dx - 0.5 - X) / 2, 0.36, 0, w - 1.25, 0.72, 0.12, c, { wall: WALL.WOOD, skip: 'b' }); for (let i = 0; i <= 3; i++) k.box(-X + (i * (w - 1.25)) / 3, 1.7, 0, 0.08, 2.0, 0.1, c, { skip: 'btd' }); k.box(dx, 0.5, 0, 0.9, 1, 0.06, c, { skip: 'b' }); k.box(dx - 0.5, H / 2, 0, 0.1, H, 0.14, c, { skip: 'btd' }); k.box(X - 0.06, H / 2, 0, 0.12, H, 0.14, c, { skip: 'btd' }); k.box(0, 2.76, 0, w, 0.12, 0.14, c, { skip: 'b' });
    k.box(0, H + 0.5, 0.05, w, 1.1, 0.16, c, { skip: 'b', wall: WALL.WOOD, div: 1.2 }); const s = findSign('ながい午後'); k.panel(-w * 0.1, H + 0.45, 0.14, 2.2, 2.2 / Math.max(2.4, s.aspect), WHITE, { kind: SIGN, uv: signAtlas().uv[s.plate], gain: 1.5 }); for (const x of [-0.3, 0.12]) { k.bar([x * w, H + 1.0, 0.1], [x * w, H + 1.05, 0.5], 0.03, DARK); k.box(x * w, H + 0.98, 0.5, 0.18, 0.1, 0.14, WARM, { kind: GLOW, gain: 1.6 }); }
    k.box(-X + 1.1, 0.42, 0.55, 1.5, 0.07, 0.36, [0.3, 0.19, 0.1]); for (const q of [-0.6, 0.6]) k.box(-X + 1.1 + q, 0.2, 0.55, 0.06, 0.4, 0.3, DARK); if (k.hi) { pic(k, 'board2', dx - 0.75, 0.48, 0.75, 0.58, 0.85, 0, { rx: -0.2 }); pic(k, 'leaf', X - 0.25, 0.85, 0.5, 0.9, 1.2, 0, { ry: 0.4 }); k.turned(X - 0.25, 0, 0.45, [[0.16, 0], [0.22, 0.38], [0, 0.34]], 8, [0.32, 0.14, 0.08]); }
    k.pool(-0.3, 1.5, 0.9, WARM, 2.0, { w: w * 0.7, h: 1.6, radius: 5 }); return 4.2;
  },
  // stone, a glass wall, a desk nobody is at
  lobby(k, w, r) {
    const X = w / 2, D = 4.5, st = pick(r, [[0.3, 0.29, 0.27], [0.12, 0.12, 0.13], [0.42, 0.38, 0.32]]), t = pick(r, [COOL, lin('#fff2dc'), COOL]), p = Math.min(1.5, w * 0.18); room(k, -X + p, X - p, D, H + 0.3, [0.5, 0.48, 0.44], [0.3, 0.29, 0.28], { tiles: 1, wall: WALL.PANEL, ceil: [0.6, 0.6, 0.58] });
    for (const z of [-0.8, -2.4]) { strip(k, 0, H + 0.24, z, w - p * 2 - 0.8, 0.16, t, 2.8); lampIn(k, 0, H, z, t, 1.8, w * 0.4); } for (const x of [-0.14, 0.14]) pic(k, 'lift', x * w, 1.1, -D + 0.03, 1.0, 2.15, 0.6); k.box(X - p - 0.9, 0.5, -2.6, 0.7, 1, 1.8, [0.34, 0.2, 0.1], { wall: WALL.WOOD }); if (r() < 0.6 && !k.lo) person(k, -w * 0.1, 0, -1.6, 0.4, false, r);
    for (const s of [-1, 1]) k.box(s * (X - p / 2), H / 2 + 0.4, 0, p, H + 1.0, 0.36, st, { skip: 'b', wall: WALL.PANEL, div: 1.2 }); k.box(0, 3.85, 0.0, w, 0.9, 0.5, st, { skip: 'b', wall: WALL.PANEL, div: 1.5 }); k.box(0, 3.36, 0.55, w - p, 0.1, 1.1, STEEL); strip(k, 0, 3.3, 0.6, w * 0.4, 0.4, t, 1.3);
    const m = Math.max(3, Math.round((w - p * 2) / 1.3)); for (let i = 0; i <= m; i++) k.box(-X + p + ((w - p * 2) * i) / m, 1.68, 0, 0.05, 3.36, 0.08, STEEL, { skip: 'btd' }); pic(k, 'post', -X + p * 0.5, 1.35, 0.19, Math.min(p * 0.8, 1), 0.66, 0); k.pool(0, 1.7, 0.9, t, 2, { w: w * 0.6, h: 2, radius: 5 }); return 4.3;
  },
  // the stair or the lift to everything above
  // one small room with a window, a step and a door: a rail of coats, two dummies, somebody who has not decided. kind 0 pale wood, 1 white, 2 black
  closet(k, w, r, o) {
    const X = w / 2, D = 2.8, K = o.kind | 0, [edge, wall, light] = [[[0.34, 0.23, 0.13], [0.62, 0.55, 0.45], WARM], [[0.6, 0.58, 0.54], [0.7, 0.68, 0.64], lin('#fff0d8')], [[0.05, 0.05, 0.055], [0.4, 0.24, 0.16], lin('#ffc890')]][K], s = K === 1 ? -1 : 1, dx = s * (X - 0.65);
    room(k, -X + 0.1, X - 0.1, D, 2.75, wall, [0.4, 0.33, 0.25], { ceil: [0.6, 0.57, 0.52] }); k.quad([-X, 2.75, 0.02], [X, 2.75, 0.02], [X, 3.6, 0.02], [-X, 3.6, 0.02], edge.map((v) => v * 0.8), { wall: K === 1 ? WALL.PLAIN : WALL.WOOD, div: 1.2 }); for (const q of [-1, 1]) lampIn(k, q * w * 0.24, 2.4, -1, light, 1.5, 1.8); strip(k, 0, 2.7, -0.5, w - 0.8, 0.07, light, 2.6);
    if (K === 2) { k.box(-0.3 * s, 0.5, -1.4, w * 0.5, 0.9, 0.6, WOOD, { skip: 'bd' }); for (let i = 0; i < 8; i++) k.box(-0.3 * s + (i / 7 - 0.5) * w * 0.44, 1.02 + r() * 0.05, -1.4, 0.12, 0.16, 0.3, pick(r, COATS)); for (let q = 0; q < 3; q++) { k.box(0, 0.9 + q * 0.6, -D + 0.18, w - 0.5, 0.05, 0.3, WOOD); if (!k.lo) for (let i = 0; i < 9; i++) if (r() < 0.8) k.box(-X + 0.45 + (i * (w - 0.9)) / 8, 1.06 + q * 0.6, -D + 0.2, 0.14, 0.26, 0.16, pick(r, COATS)); } }
    else { k.bar([-X + 0.3, 1.6, -D + 0.4], [X - 0.3, 1.6, -D + 0.4], 0.04, STEEL); if (!k.lo) for (let x = -X + 0.4; x < X - 0.4; x += 0.17) if (r() > 0.2) k.box(x, 1.08 + r() * 0.06, -D + 0.42, 0.1, 0.98, 0.44, pick(r, COATS), { skip: 'btd' }); for (let i = 0; i < 2; i++) stand(k, -s * (X - 0.7 - i * 0.85), 0.16, -0.7, pick(r, COATS)); k.box(-s * 0.55, 0.08, -0.7, w - 1.3, 0.16, 0.9, edge); }
    if (!k.lo) person(k, dx * 0.5, 0.02, -1.7, 2.4, false, r); k.box(-s * 0.6, 0.2, 0, w - 1.4, 0.4, 0.14, edge, { skip: 'b', wall: WALL.WOOD }); for (const x of [-X + 0.06, X - 0.06, dx - s * 0.52]) k.box(x, 1.4, 0, 0.09, 2.8, 0.14, edge, { skip: 'btd' }); k.box(0, 2.76, 0, w, 0.09, 0.16, edge, { skip: 'b' }); k.box(dx, 0.07, 0.3, 1.3, 0.14, 0.62, [0.36, 0.35, 0.33], { skip: 'bd' }); if (K === 0) { k.quad([-X, 2.62, 0.95], [X, 2.62, 0.95], [X, 2.98, 0.06], [-X, 2.98, 0.06], [0.5, 0.48, 0.42], { wall: WALL.RIBS }); k.quad([X, 2.6, 0.95], [-X, 2.6, 0.95], [-X, 2.96, 0.06], [X, 2.96, 0.06], [0.4, 0.38, 0.33]); }
    k.pool(0, 1.6, 0.9, light, 2.6, { w: w * 0.8, h: 1.7, radius: 5 }); return 3.6;
  },
  stairs(k, w, r) { entrance(k, -w / 2, w / 2, r); k.box(0, H + 0.58, 0.02, w, 1.1, 0.1, [0.16, 0.16, 0.17], { skip: 'b' }); const s = findSign(null, { up: true, rnd: r }); k.panel(0, H + 0.55, 0.08, w * 0.82, w * 0.2, WHITE, { kind: SIGN, uv: signAtlas().uv[s.plate], gain: 1.5 }); return 4.2; },
  // a house: block wall, a door with a lamp, a lit bathroom, plants in foam boxes
  home(k, w, r) {
    const X = w / 2, c = pick(r, [[0.36, 0.33, 0.28], [0.24, 0.23, 0.22], [0.3, 0.24, 0.18]]); k.quad([-X, 0, 0], [X, 0, 0], [X, 3.1, 0], [-X, 3.1, 0], c, { wall: pick(r, [WALL.TILE, WALL.PLAIN, WALL.RIBS]), div: k.lo ? 0 : 0.8 }); const d = X - 1.1; pic(k, 'door1', d, 1.05, 0.03, 0.95, 2.05, 0); k.box(d, 2.3, 0.35, 1.5, 0.08, 0.7, DARK); k.box(d - 0.75, 1.9, 0.12, 0.16, 0.26, 0.16, WARM, { kind: GLOW, gain: 2.4 }); k.pool(d - 0.7, 1.9, 0.5, WARM, 0.9, { radius: 3 });
    pane(k, -X + 1.5, 1.7, 0.02, 1.6, 0.9, lin('#ffe0b0'), r() < 0.6 ? 0.8 : 0.03, 3, 9); k.box(-X + 1.5, 1.2, 0.08, 1.7, 0.06, 0.12, STEEL); unit(k, -X + 0.6, 0.05, 0.3); for (let i = 0; i < 3; i++) { k.box(0.1 + i * 0.5, 0.16, 0.35, 0.42, 0.3, 0.3, [0.55, 0.55, 0.52]); if (!k.lo) pic(k, 'leaf', 0.1 + i * 0.5, 0.6, 0.35, 0.6, 0.66, 0, { ry: i }); }
    k.box(-X + 0.3, 0.9, 0.55, 0.5, 1.2, 0.02, [0.4, 0.42, 0.42]); return 3.1;
  },
};
/** the lantern alley. Two floors, one counter wide: black timber, a tin eave you could touch from a car, a lit paper window above. kind 0..4 */
function stall(k, w, r, kind, o) {
  const X = w / 2, D = 2.3, y1 = 2.55, top = 5.4 + r() * 1.2, warm = lin('#ffb45a'), shut = kind === 4, c = pick(r, [BLACK, [0.07, 0.045, 0.03], [0.05, 0.05, 0.055]]);
  if (shut) { k.quad([-X + 0.05, 0.02, -0.05], [X - 0.05, 0.02, -0.05], [X - 0.05, y1, -0.05], [-X + 0.05, y1, -0.05], [0.2, 0.22, 0.22], { wall: WALL.SLATS, div: k.lo ? 0 : 0.6 }); pic(k, 'closed', -0.2, 1.5, -0.02, 0.45, 0.33, 0); pic(k, `poster${(r() * 8) | 0}`, X - 0.45, 1.5, -0.02, 0.46, 0.66, 0); }
  else {
    room(k, -X + 0.08, X - 0.08, D, y1, [0.3, 0.18, 0.1], [0.09, 0.07, 0.055], { wall: WALL.WOOD, ceil: [0.1, 0.065, 0.04] }); pic(k, kind % 2 ? 'bottles' : 'kitchen', 0, 1.55, -D + 0.02, w - 0.2, 0.95, 0.85); pic(k, 'menu', 0, 2.25, -D + 0.04, w - 0.2, 0.38, 0.9); k.box(0, 0.5, -0.75, w - 0.5, 1, 0.1, [0.24, 0.13, 0.07], { wall: WALL.WOOD }); k.box(0, 1.03, -0.88, w - 0.4, 0.06, 0.42, [0.4, 0.24, 0.12]);
    const n = Math.max(2, Math.round((w - 0.4) / 0.62)); for (let i = 0; i < n; i++) { const x = -X + 0.45 + (i * (w - 0.9)) / (n - 1); if (k.lo) continue; k.turned(x, 0, -0.28, [[0.14, 0], [0.03, 0.03], [0.03, 0.56], [0.15, 0.58], [0.15, 0.64], [0, 0.65]], 7, [0.32, 0.05, 0.035]); if (r() < 0.8) person(k, x, 0.16, -0.28, Math.PI, true, r); } if (!k.lo) { person(k, 0.2, 0.1, -1.6, 0, false, () => 0.9); steam(k, -0.4, 1.7, -1.4, 0.55); }
    k.box(0, 2.3, -0.5, w * 0.6, 0.05, 0.07, WARM, { kind: GLOW, gain: 3 }); lampIn(k, 0, 2.1, -0.7, warm, 1.3, w * 0.5); lampIn(k, 0, 2.0, 0.4, warm, 0.8, w * 0.6); noren(k, [0, 1, 2, 5][kind % 4], kind === 1 ? -0.2 : 0.05, 2.42, 0.1, w * (kind === 2 ? 0.55 : 0.82), 0.62); k.pool(0, 1.6, 0.8, warm, 1.5, { w: w * 0.7, h: 1.2, radius: 4 });
  }
  for (const s of [-1, 1]) k.box(s * (X - 0.05), top / 2, 0, 0.1, top, 0.14, c, { skip: 'btd' });
  // upstairs: boards, a paper window, a machine on brackets, the eave of rust and tin
  k.quad([-X, y1, 0.02], [X, y1, 0.02], [X, top, 0.02], [-X, top, 0.02], c, { wall: kind === 3 ? WALL.RIBS : WALL.WOOD, div: k.lo ? 0 : 0.7 }); pane(k, kind === 2 ? 0.25 : -0.15, y1 + 1.55, 0.04, w * 0.52, 0.95, lin('#ffb868'), r() < 0.75 ? 0.8 : 0.03, 3, 5 + kind); if (!k.lo) for (let i = 0; i <= 4; i++) k.box((kind === 2 ? 0.25 : -0.15) + (i / 4 - 0.5) * w * 0.52, y1 + 1.55, 0.06, 0.03, 0.95, 0.03, BLACK, { skip: 'btd' });
  const e = 0.85, tin = pick(r, [[0.16, 0.12, 0.1], [0.12, 0.14, 0.14], [0.2, 0.1, 0.06]]); k.quad([-X, y1 - 0.02, e], [X, y1 - 0.02, e], [X, y1 + 0.42, 0.03], [-X, y1 + 0.42, 0.03], tin, { wall: WALL.RIBS, div: 0.6 }); k.quad([X, y1 - 0.05, e], [-X, y1 - 0.05, e], [-X, y1 + 0.36, 0.03], [X, y1 + 0.36, 0.03], WOOD, { div: 0.6 }); k.box(0, y1 - 0.06, e - 0.02, w, 0.07, 0.05, WOOD);
  const m = Math.max(2, Math.round(w / 0.85)); if (!shut) for (let i = 0; i < m; i++) lantern(k, (kind + (i % 2)) % 2 ? 1 : 0, -X + 0.35 + (i * (w - 0.7)) / Math.max(1, m - 1), y1 - 0.78, e - 0.12, 0.85, r() > 0.08); else k.pool(0, 2.2, 0.8, warm, 0.5, { quiet: true, w });
  if (!k.lo) { unit(k, X - 0.55, y1 + 0.55, 0.22); k.bar([-X + 0.12, 0, 0.1], [-X + 0.12, top, 0.1], 0.07, [0.13, 0.13, 0.13]); k.bar([-X, y1 + 0.52, 0.08], [X, y1 + 0.62, 0.08], 0.03, BLACK); }
  if (kind === 1 || kind === 3) { const s = findSign(o.seed === 2 ? '鳥越し苦労' : null, { shape: 'v', rnd: r }), h = 1.7, sw = h * s.aspect; k.box(X - 0.1, y1 + 1.7, 0.3, 0.12, h, sw, STEEL, { skip: 'lr' }); for (const q of [-1, 1]) k.panel(X - 0.1 + q * 0.064, y1 + 1.7, 0.3, sw, h, WHITE, { kind: SIGN, uv: signAtlas().uv[s.key], gain: s.dark ? 2 : 1.1, ry: (q * Math.PI) / 2 }); k.pool(X - 0.1, y1 + 1.7, 0.5, s.color, 0.7, { h, radius: 3 }); }
  if (kind === 2) addNeon(k, 'glass', 0.7, y1 + 2.45, 0.5, { colors: ['amber', 'red'], back: 'none', z: 0.02 }); k.quad([-X, top, 0.2], [X, top, 0.2], [X, top + 0.35, -3], [-X, top + 0.35, -3], tin, { wall: WALL.RIBS }); for (const s of [-1, 1]) { const f = s > 0 ? [[X, 0, 0], [X, 0, -3], [X, top, -3], [X, top, 0]] : [[-X, 0, -3], [-X, 0, 0], [-X, top, 0], [-X, top, -3]]; k.quad(...f, c, { wall: WALL.RIBS }); }
  return top;
}
export function makeUnit(o = {}) { const k = begin(o), r = rng((o.seed || 1) * 811 + 3), w = o.w || 6, h = o.unit === 'stall' ? stall(k, w, r, o.kind | 0, o) : UNITS[o.unit](k, w, r, o); if (k.hi && o.unit === 'home') crate(k, -w / 2 + 2.6, 0, 0.4, [0.1, 0.3, 0.2]); void frame; return k.done({ size: { w, h, d: o.unit === 'stall' ? 3 : 4.5 } }); }
