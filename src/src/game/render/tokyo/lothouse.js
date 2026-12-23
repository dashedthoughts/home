// ONE HOUSE PER LOT: a building made to measure for the ground it stands on, so no two in a wall of them are alike.
//   const p = lotHouse({ w, h, d, look: 'fins', seed, open: [l, r], traffic: 1, from, quality })  ->  { parts: [...], pools, size }
// Model space is the kit's: the front stands in z = 0 and looks along +z, x runs across it, the ground is y = 0, the house goes back to -d.
//   look     how the front is made: see LOOKS. GINZA, DENKI, OFFICE and OLD list which belong to which part of town
//   open     which ends face a side street and get windows of their own
//   traffic  the end (-1 or 1) a driver sees first: blades, stacks and roof boards turn that way
//   neon     beside a high road: 1 upright signs, 2 a lit picture on brackets, 3 a stack of floor signs, all at the height of the deck
//   from     nothing below this height is ever seen, so nothing is built there (houses beside a high road)
// Every house is merged with its neighbours afterwards: it costs triangles, never a draw call.
import { Kit, KIND, WALL, lin, rng } from './kit/signbase.js';
import { addBlade, addSign, addStack, findSign, spread } from './kit/signs.js';
import { makeShop } from './kit/fronts.js';
import { showroom } from './houses.js';
import { art, eastBoards, POSTERS, WIDE, NAMES, UPRIGHT } from './eastart.js';

const PI = Math.PI, { WINDOW, GLOW, FLATWIN } = KIND, DARK = [0.022, 0.022, 0.026], STEEL = [0.08, 0.082, 0.09], ROOF = [0.05, 0.05, 0.056], AC = [0.34, 0.34, 0.33];
const WARM = lin('#ffd9a4'), SOFT = lin('#fff0dc'), COOL = lin('#e6f0ff'), TUBE = lin('#f2f8ff');

/** a real room behind glass; far off or on a small machine a flat lit pane */
const pane = (k, x, y, z, w, h, tint, on, type, seed, sill = 0.5) => k.panel(x, y, z, w, h, tint, { kind: WINDOW, gain: on, uv: [0, 0, w, h], seed: CALM[(seed * CALM.length) | 0], wall: type, e: [Math.min(12.5, w), Math.min(12.5, h), sill] });
/** a room number whose walls are bare: offices and quiet shops have no goods on show */
const h11 = (p) => { p = (p * 0.1031) % 1; p *= p + 33.33; p *= p + p; return p % 1; }, CALM = Array.from({ length: 250 }, (_, i) => i).filter((i) => h11(i + 5) < 0.34);
const pick = (r, a) => a[(r() * a.length) | 0];

/** the lit part of a front. each look: { wall, tex, fh, tint, on, draw(k, c) } where c has X, y0, y1, n, fh, r, tint, on */
const bays = (c, want) => { const n = Math.max(1, Math.round((c.X * 2) / want)); return { n, w: (c.X * 2) / n }; };
const rows = (c, f) => { for (let i = 0; i < c.n; i++) f(c.y0 + i * c.fh, i); };
const lit = (c) => (c.r() < c.on ? 0.5 + c.r() * 0.55 : 0.03 + c.r() * 0.03);

export const LOOKS = {
  // ---------------------------------------------------------------- Ginza: pale, calm, every one of another stuff
  piers: { wall: [0.5, 0.47, 0.42], tex: WALL.PANEL, fh: 4, tint: WARM, on: 0.55, wash: 3.2, draw(k, c) { const b = bays(c, 3.2); rows(c, (y) => { for (let i = 0; i < b.n; i++) pane(k, -c.X + (i + 0.5) * b.w, y + c.fh / 2 + 0.1, 0.02, b.w - 1.1, c.fh - 1.1, c.tint, lit(c), pick(c.r, [0, 0, 1, 4]), c.r()); if (!k.lo) k.box(0, y, 0.1, c.X * 2, 0.24, 0.2, c.wall, { skip: 'b' }); }); if (!k.lo) for (let i = 0; i <= b.n; i++) k.box(-c.X + i * b.w + (i ? (i === b.n ? -0.24 : 0) : 0.24), (c.y0 + c.y1) / 2, 0.16, 0.48, c.y1 - c.y0, 0.34, c.wall, { skip: 'btd', div: 3 }); } },
  fins: { wall: [0.52, 0.54, 0.56], tex: WALL.PLAIN, fh: 3.9, tint: COOL, on: 0.8, wash: 2.4, draw(k, c) { rows(c, (y) => { const g = lit(c); k.panel(0, y + c.fh / 2, 0.03, c.X * 2 - 0.5, c.fh - 0.35, c.tint, { kind: GLOW, gain: g > 0.2 ? 0.32 + g * 0.3 : 0.05 }); }); const b = bays(c, k.lo ? 1.5 : 0.72); for (let i = 0; i <= b.n; i++) k.box(-c.X + i * b.w * 0.996 + 0.04, (c.y0 + c.y1) / 2, 0.3, 0.07, c.y1 - c.y0, 0.56, c.wall, { skip: 'btd', div: 6 }); } },
  milk: { wall: [0.4, 0.41, 0.42], tex: WALL.PLAIN, fh: 3.8, tint: COOL, on: 0.85, wash: 1.4, draw(k, c) { const b = bays(c, 2.4); rows(c, (y) => { const g = lit(c) > 0.2 ? 0.5 + c.r() * 0.2 : 0.06; k.panel(0, y + c.fh / 2, 0.05, c.X * 2, c.fh - 0.12, c.tint, { kind: FLATWIN, gain: g, uv: [0, 0, 1, 1] }); }); if (!k.lo) for (let i = 1; i < b.n; i++) k.box(-c.X + i * b.w, (c.y0 + c.y1) / 2, 0.08, 0.05, c.y1 - c.y0, 0.08, STEEL, { skip: 'btd' }); } },
  lattice: { wall: [0.58, 0.57, 0.55], tex: WALL.PLAIN, fh: 3.9, tint: SOFT, on: 0.9, wash: 2.6, draw(k, c) { rows(c, (y) => k.panel(0, y + c.fh / 2, 0.02, c.X * 2, c.fh, c.tint, { kind: GLOW, gain: 0.22 + lit(c) * 0.34 })); const H = c.y1 - c.y0, s = k.lo ? 3.4 : 1.95, n = Math.max(2, Math.round((c.X * 2) / s)), m = Math.max(2, Math.round(H / s)), a = (c.X * 2) / n, b = H / m; for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const x0 = -c.X + i * a, y0 = c.y0 + j * b, z = 0.2, t = 0.13, up = (i + j) % 2; const [p, q] = up ? [[x0, y0], [x0 + a, y0 + b]] : [[x0, y0 + b], [x0 + a, y0]]; k.quad([p[0], p[1] - t, z], [q[0], q[1] - t, z], [q[0], q[1] + t, z], [p[0], p[1] + t, z], c.wall); } } },
  metal: { wall: [0.58, 0.61, 0.65], tex: WALL.PANEL, fh: 4, tint: COOL, on: 0.6, wash: 3.6, draw(k, c) { rows(c, (y, f) => { pane(k, c.X * (f % 2 ? 0.32 : -0.32), y + c.fh * 0.5, 0.02, c.X * 1.05, c.fh * 0.42, c.tint, lit(c), 0, c.r()); if (!k.lo) for (const e of [0.24, 0.76]) k.box(0, y + c.fh * e, 0.08, c.X * 2, 0.06, 0.12, c.wall, { skip: 'b' }); }); } },
  red: { wall: [0.4, 0.012, 0.01], tex: WALL.PANEL, fh: 3.8, tint: lin('#ff3a22'), on: 1, wash: 1.2, draw(k, c) { const b = bays(c, 1.9), H = c.y1 - c.y0, m = Math.round(H / 1.9), hh = H / m; for (let i = 0; i < b.n; i++) for (let j = 0; j < m; j++) { const g = 0.16 + 0.34 * Math.pow(0.5 + 0.5 * Math.sin(i * 1.1 + j * 0.7 + c.seed), 2) + c.r() * 0.08; k.panel(-c.X + (i + 0.5) * b.w, c.y0 + (j + 0.5) * hh, 0.04, b.w - 0.09, hh - 0.09, c.tint, { kind: GLOW, gain: g }); } } },
  slot: { wall: [0.045, 0.045, 0.05], tex: WALL.PANEL, fh: 4, tint: lin('#ffc06a'), on: 0.7, wash: 1.6, draw(k, c) { const n = Math.max(2, Math.round(c.X / 1.6)); for (let i = 0; i < n; i++) { const x = -c.X + ((i + 0.5) * c.X * 2) / n; rows(c, (y, f) => { if ((f + i) % 3 === 2) return; k.panel(x, y + c.fh / 2, 0.05, 0.42, c.fh - 0.02, c.tint, { kind: GLOW, gain: 0.3 + lit(c) * 0.5 }); }); } } },
  bank: { wall: [0.46, 0.4, 0.31], tex: WALL.PANEL, fh: 4.1, tint: WARM, on: 0.45, wash: 3.4, draw(k, c) { const b = bays(c, 3); rows(c, (y, f) => { for (let i = 0; i < b.n; i++) { const x = -c.X + (i + 0.5) * b.w; pane(k, x, y + c.fh / 2, 0.02, 1.35, c.fh - 1.3, c.tint, lit(c), pick(c.r, [1, 2, 3]), c.r()); if (!k.lo) { k.box(x, y + 0.5, 0.14, 1.75, 0.16, 0.28, c.wall, { skip: 'b' }); if (f % 2) k.box(x, y + c.fh - 0.44, 0.12, 1.7, 0.22, 0.24, c.wall, { skip: 'b' }); } } }); for (const y of [c.y0 + 0.1, c.y1 - c.fh, c.y1 - 0.2]) k.box(0, y, 0.24, c.X * 2 + 0.2, 0.42, 0.5, c.wall, { skip: 'b', div: 3 }); } },
  // ---------------------------------------------------------------- the electric town: a wrapped front between two grey ones
  redgrid: { wall: [0.5, 0.01, 0.012], tex: WALL.PLAIN, fh: 3.5, tint: lin('#ff2414'), on: 1, wash: 3, wrap: 1, draw(k, c) { const b = bays(c, 1.5), H = c.y1 - c.y0, m = Math.round(H / 1.5), hh = H / m; for (let i = 0; i < b.n; i++) for (let j = 0; j < m; j++) k.panel(-c.X + (i + 0.5) * b.w, c.y0 + (j + 0.5) * hh, 0.04, b.w - 0.12, hh - 0.12, c.tint, { kind: GLOW, gain: 0.34 + ((i * 7 + j * 3) % 5) * 0.05 }); if (!k.lo) for (let i = 0; i <= b.n; i++) k.box(-c.X + i * b.w * 0.996 + 0.03, (c.y0 + c.y1) / 2, 0.07, 0.07, H, 0.06, [0.6, 0.55, 0.5], { skip: 'btd' }); } },
  yellow: { wall: [0.72, 0.46, 0.015], tex: WALL.PANEL, fh: 3.5, tint: TUBE, on: 0.8, wash: 7, wrap: 1, draw: posted }, teal: { wall: [0.02, 0.36, 0.38], tex: WALL.PANEL, fh: 3.5, tint: TUBE, on: 0.8, wash: 7, wrap: 1, draw: posted }, white: { wall: [0.66, 0.68, 0.7], tex: WALL.PANEL, fh: 3.5, tint: TUBE, on: 0.8, wash: 5, wrap: 1, draw: posted }, blue: { wall: [0.02, 0.09, 0.5], tex: WALL.PANEL, fh: 3.5, tint: TUBE, on: 0.8, wash: 7, wrap: 1, draw: posted }, pink: { wall: [0.6, 0.06, 0.26], tex: WALL.PANEL, fh: 3.5, tint: TUBE, on: 0.8, wash: 6, wrap: 1, draw: posted },
  floors: { wall: [0.2, 0.2, 0.205], tex: WALL.PLAIN, fh: 3.4, tint: TUBE, on: 0.9, wash: 1.6, draw(k, c) { const b = bays(c, 3.6); rows(c, (y) => { const g = lit(c) * 1.05; for (let i = 0; i < b.n; i++) pane(k, -c.X + (i + 0.5) * b.w, y + c.fh / 2 + 0.05, 0.02, b.w - 0.16, c.fh - 0.75, c.tint, g, 0, c.r(), 0.6); k.box(0, y + 0.02, 0.1, c.X * 2, 0.5, 0.22, c.wall, { skip: 'b', div: 4 }); }); } },
  grey: { wall: [0.21, 0.205, 0.2], tex: WALL.PLAIN, fh: 3.2, tint: COOL, on: 0.36, wash: 1.4, mess: 1, draw(k, c) { rows(c, (y) => { const b = bays(c, 2.5); for (let i = 0; i < b.n; i++) pane(k, -c.X + (i + 0.5) * b.w, y + c.fh * 0.56, 0.02, b.w - 0.5, 1.45, c.tint, lit(c), pick(c.r, [0, 2, 2, 3]), c.r(), 0.95); }); } },
  tile: { wall: [0.27, 0.19, 0.14], tex: WALL.TILE, fh: 3.1, tint: WARM, on: 0.5, wash: 1.4, mess: 1, draw(k, c) { const b = bays(c, 2.1); rows(c, (y) => { for (let i = 0; i < b.n; i++) pane(k, -c.X + (i + 0.5) * b.w, y + c.fh * 0.56, 0.02, 1.15, 1.35, c.tint, lit(c), pick(c.r, [1, 2, 3, 0]), c.r(), 0.95); }); } },
  // ---------------------------------------------------------------- offices and flats, hard against the high road
  ribbon: { wall: [0.24, 0.235, 0.225], tex: WALL.TILE, fh: 3.7, tint: COOL, on: 0.4, wash: 0, draw(k, c) { const b = bays(c, 6); rows(c, (y) => { const all = lit(c); for (let i = 0; i < b.n; i++) pane(k, -c.X + (i + 0.5) * b.w, y + c.fh * 0.55, 0.02, b.w - 0.22, 1.75, c.tint, c.r() < 0.75 ? all : lit(c), pick(c.r, [0, 2, 0]), c.r(), 0.9); }); } },
  punched: { wall: [0.2, 0.15, 0.12], tex: WALL.TILE, fh: 3.6, tint: SOFT, on: 0.42, wash: 0, draw(k, c) { const b = bays(c, 2.7); rows(c, (y) => { for (let i = 0; i < b.n; i++) pane(k, -c.X + (i + 0.5) * b.w, y + c.fh * 0.54, 0.02, 1.7, 1.8, c.tint, lit(c), pick(c.r, [0, 2, 1]), c.r(), 0.9); }); } },
  curtain: { wall: [0.06, 0.075, 0.09], tex: WALL.PLAIN, fh: 3.9, tint: COOL, on: 0.4, wash: 0, draw(k, c) { const b = bays(c, 3.2); rows(c, (y) => { const g = lit(c); for (let i = 0; i < b.n; i++) pane(k, -c.X + (i + 0.5) * b.w, y + c.fh / 2, 0.02, b.w - 0.1, c.fh - 0.45, c.tint, c.r() < 0.8 ? g : 0.04, 0, c.r(), 0.3); }); if (!k.lo) for (let i = 0; i <= b.n; i++) k.box(-c.X + i * b.w * 0.994 + 0.05, (c.y0 + c.y1) / 2, 0.1, 0.09, c.y1 - c.y0, 0.16, [0.3, 0.31, 0.32], { skip: 'btd' }); } },
  flats: { wall: [0.36, 0.33, 0.28], tex: WALL.TILE, fh: 2.95, tint: WARM, on: 0.55, wash: 0, home: 1, draw(k, c) { const b = bays(c, 3.4); rows(c, (y) => { for (let i = 0; i < b.n; i++) { const x = -c.X + (i + 0.5) * b.w; pane(k, x, y + 1.25, -0.02 + 0.03, b.w - 0.9, 1.95, c.tint, lit(c), pick(c.r, [1, 3, 4, 1]), c.r(), 0.1); if (!k.lo && c.r() < 0.3) k.box(x + b.w * 0.3, y + 0.42, 0.5, 0.75, 0.55, 0.3, AC, { skip: 'bd' }); } k.quad([-c.X, y + 0.05, 1.05], [c.X, y + 0.05, 1.05], [c.X, y + 1.1, 1.05], [-c.X, y + 1.1, 1.05], c.wall, { div: 5 }); k.quad([-c.X, y + 0.05, 0], [c.X, y + 0.05, 0], [c.X, y + 0.05, 1.05], [-c.X, y + 0.05, 1.05], DARK); k.quad([c.X, y - 0.08, 0], [-c.X, y - 0.08, 0], [-c.X, y - 0.08, 1.05], [c.X, y - 0.08, 1.05], c.wall); }); } },
  concrete: { wall: [0.17, 0.168, 0.16], tex: WALL.PLAIN, fh: 3.3, tint: COOL, on: 0.35, wash: 0, mess: 1, draw(k, c) { const st = Math.min(2.6, c.X * 0.5); rows(c, (y) => { const w = c.X * 2 - st - 0.8, b = Math.max(1, Math.round(w / 2.6)); for (let i = 0; i < b; i++) pane(k, -c.X + 0.4 + ((i + 0.5) * w) / b, y + c.fh * 0.55, 0.02, w / b - 0.35, 1.5, c.tint, lit(c), pick(c.r, [0, 2, 3]), c.r(), 0.9); const x = c.X - st / 2; k.quad([x - st / 2, y + 0.1, 0.9], [x + st / 2, y + 1.6, 0.9], [x + st / 2, y + 2.5, 0.9], [x - st / 2, y + 1, 0.9], [0.3, 0.3, 0.29]); k.panel(x, y + 2.7, 0.03, 1.2, 0.1, COOL, { kind: GLOW, gain: 0.9 }); }); } }, // the stair on the outside, a tube lamp on every landing
};
/** a front turned into a frame for pictures: the plain colour shows round and between them */
function posted(k, c) {
  const X = c.X, H = c.y1 - c.y0, wide = X * 2 - 1, two = wide > 9.5, cw = two ? wide * 0.5 - 0.25 : Math.min(wide, 6.4), ph = cw * 1.23; let y = c.y1 - 0.7, i = (c.seed * 3) | 0;
  for (; y - ph > c.y0 - 0.2; y -= ph + 0.7) { for (const s of two ? [-1, 1] : [0]) art(c.p, POSTERS[i++ % 8], s * (cw / 2 + 0.25) + (two ? 0 : (X - 0.5 - cw / 2) * -c.side), y - ph / 2, 0.16, cw, ph, { b: k, gain: 0.92 }); if (H < ph * 2 + 6 || y - ph * 2 - 4.6 < c.y0) { y -= ph + 0.9; break; } const g = wide * 0.214; if (y - ph - g > c.y0 + ph * 0.4) { art(c.p, WIDE[(c.seed + i) % 6 | 0], 0, y - ph - 0.7 - g / 2, 0.16, wide, g, { b: k, gain: 1 }); y -= g + 0.6; } }
  const n = Math.floor((y - c.y0) / c.fh), b = bays(c, 3.2); for (let f = 0; f < n; f++) for (let q = 0; q < b.n; q++) pane(k, -X + (q + 0.5) * b.w, c.y0 + (f + 0.52) * c.fh, 0.03, b.w - 0.24, c.fh - 0.9, c.tint, lit(c), 0, c.r(), 0.6);
  if (!two && X * 2 - cw > 2.6) for (let f = 0, m = Math.floor(H / c.fh) - 1; f < m; f++) pane(k, (cw / 2 + 0.3) * c.side, c.y0 + (f + 0.55) * c.fh, 0.03, X * 2 - cw - 1.2, 1.5, c.tint, lit(c), 0, c.r(), 0.8);
}
export const GINZA = ['piers', 'fins', 'metal', 'slot', 'milk', 'bank', 'lattice', 'curtain', 'piers', 'fins', 'metal'], DENKI = ['yellow', 'floors', 'redgrid', 'grey', 'white', 'tile', 'teal', 'floors', 'pink', 'blue', 'grey', 'yellow', 'floors', 'redgrid', 'tile'], OFFICE = ['ribbon', 'punched', 'concrete', 'curtain', 'flats', 'ribbon', 'tile', 'punched', 'flats', 'curtain'];

export function lotHouse({ w = 10, h = 30, d = 14, look = 'grey', town = 'office', seed = 1, open = [0, 0], traffic = 1, from = 0, quality = 'high', board = 0, blade = 1, shop = 1, neighbours = [0, 0], rear = 0, shops: rooms = null, neon = 0 } = {}) {
  const k = new Kit(quality), p = new Kit(quality), r = rng(seed * 2654435 + 77), L = LOOKS[look], X = w / 2, gin = town === 'ginza', den = town === 'denki', gh = from > 3 ? from : gin ? 5 : 4.2, tone = (0.82 + r() * 0.36) * (town === 'ginza' ? 0.46 : 1), wall = L.wall.map((v) => v * tone), side = L.wrap ? [0.2, 0.2, 0.2].map((v) => v * tone) : wall;
  const n = Math.max(1, Math.round((h - gh - 0.8) / L.fh)), fh = (h - gh - 0.8) / n, top = gh + n * fh, c = { X, y0: gh, y1: top, n, fh, r, tint: L.tint, on: L.on, wall, seed, p, side: traffic };
  // the front itself, washed by the light of the street
  k.quad([-X, gh, 0], [X, gh, 0], [X, h, 0], [-X, h, 0], wall, { wall: L.tex, div: 3.2 }); L.draw(k, c);
  { const c2 = town === 'office' ? 1 : 0; if (c2) for (let y = Math.max(gh, 2) + 2; y < Math.min(h, gh + 24); y += 8) k.pool(0, y, 6, lin('#ffd2a0'), 11 * Math.pow(0.4, (y - gh) / 8), { w, h: 6, quiet: 1 }); }
  if (L.wash && !from) { k.pool(0, gh + 0.5, 5, SOFT, L.wash * (gin ? 2.4 : 5), { w, h: 2, quiet: 1 }); for (let y = gh + 9; y < h; y += 9) k.pool(0, y, 5.5, SOFT, L.wash * 3.4 * Math.pow(0.42, (y - gh) / 9), { w, h: 5, quiet: 1 }); }
  // the two party walls: bare above the neighbour, windows where a side street runs past
  for (const [i, s] of [[0, -1], [1, 1]]) {
    const lo = open[i] || from ? 0 : neighbours[i] || 0; if (lo > h - 0.5) continue; const q = s > 0 ? [[X, lo, 0], [X, lo, -d], [X, h, -d], [X, h, 0]] : [[-X, lo, -d], [-X, lo, 0], [-X, h, 0], [-X, h, -d]]; k.quad(...q, side, { wall: L.wrap ? WALL.PLAIN : L.tex === WALL.PANEL ? WALL.PLAIN : L.tex, div: 5 });
    k.at(s * X, 0, -d / 2, (s * Math.PI) / 2, () => {
      const op = open[i] || from, m = Math.max(1, Math.round(d / (op ? 3 : 5.5))), bw = d / m; for (let f = 0; f < n; f++) { const y = gh + f * fh; if (y < Math.max(lo, from) + 0.6) continue; for (let j = 0; j < m; j++) if (op || (j + seed) % 3 === 0) pane(k, -d / 2 + (j + 0.5) * bw, y + fh * 0.55, 0.03, op ? bw - 0.7 : 1, Math.min(1.7, fh - 1.4), L.wrap ? COOL : c.tint, lit(c) * 0.8, pick(r, [0, 2, 3]), r(), 0.9); }
      if (!k.lo && h - lo > 9) { k.box(d * 0.36, (lo + h) / 2, 0.09, 0.16, h - lo, 0.16, STEEL, { skip: 'btd' }); if (r() < 0.6) for (let f = 1; f < n; f += 1 + (r() < 0.4)) { const y = gh + f * fh + 0.5; if (y > lo + 1) k.box(-d * 0.3, y, 0.28, 0.85, 0.66, 0.42, AC, { skip: 'b' }); } }
      if (den && s === traffic && h - lo > 13 && d > 9) { const bw2 = Math.min(d - 2.5, 9), y = h - 1.6 - bw2 * 0.61; art(p, POSTERS[(seed * 5) % 8 | 0], d * 0.02, y, 0.2, bw2 * 0.8, bw2, { b: k, gain: 0.92 }); } // the blank end towards the traffic carries a painting
    });
  }
  if (from) k.quad([-X, 0, 0], [X, 0, 0], [X, gh, 0], [-X, gh, 0], side, { wall: L.tex });
  k.quad([X, 0, -d], [-X, 0, -d], [-X, h, -d], [X, h, -d], side, { wall: WALL.PLAIN });
  if (rear) k.at(0, 0, -d, PI, () => { const m = Math.max(1, Math.round(w / 3)); for (let f = 0; f < n; f++) for (let j = 0; j < m; j++) if ((j * 3 + f + seed) % 5) pane(k, -X + ((j + 0.5) * w) / m, gh + (f + 0.55) * fh, 0.03, w / m - 1, 1.5, L.wrap ? COOL : c.tint, lit(c) * 0.8, pick(r, [0, 2, 3]), r(), 0.9); });
  roof(k, { X, h, d, r, wall, from, gin });
  let shops = []; if (!from) shops = ground(k, p, { X, gh, d, r, wall, gin, den, seed, open, L, shop, rooms });
  // ---- what hangs on it
  const e = traffic * (X - 0.12), hot = den ? 1 : 0;
  const up = gin && !from && blade && w > 5 ? spread.pick(UPRIGHT.slice(0, 6), seed % 6, 45) : null; if (up) { const y = gh + 1.9; art(p, up, e, y + 1.75, 0.85, 1.25, 3, { two: true, ry: Math.PI / 2, d: 0.18, gain: 0.86, rim: [0.5, 0.48, 0.44], b: k, light: 0.5 }); for (const q of [0.5, 3]) k.box(e, y + q, 0.16, 0.06, 0.06, 0.3, STEEL); } // one height all down the street, thin and white
  if (hot) {
    const ns = L.wrap ? 0 : Math.min(n, 7); if (ns >= 3 && w > 4) { const fl = []; for (let i = 0; i < ns; i++) fl.push(r() < 0.86 ? findSign(null, { shape: 'v', rnd: r }) : null); const sw = Math.min(1.9, w * 0.24); addStack(k, fl, e, gh + 0.4, sw, { first: 2, rnd: r, ph: Math.min(fh - 0.3, sw * 0.62) }); }
    if (h > 14) { const m = 1 + (r() < 0.55); let y = gh + (L.wrap ? 1.2 : ns * 1.15 + 2.6); for (let i = 0; i < m && y < h - 6; i++) { const bh = Math.min(h - y - 1, 5 + r() * 5); addBlade(k, findSign(null, { shape: 'v', rnd: r }), e, y, bh, { gap: 0.35 + r() * 0.7, z: 0.05, fl: r() < 0.08 ? 1 : 0 }); y += bh + 1 + r() * 2; } }
    if (L.wrap) for (let i = 0; i < Math.min(8, n); i++) { const y = gh + (i + 0.5) * fh; k.box(-e * 0.985, y, 0.2, 0.9, 0.9, 0.16, [0.5, 0.5, 0.5], { skip: 'b' }); k.panel(-e * 0.985, y, 0.3, 0.74, 0.74, lin('#fff6d8'), { kind: GLOW, gain: 0.9 }); }
  } else if (!gin && blade && !from) { const bh = 2.6 + r() * 3; addBlade(k, findSign(null, { shape: 'v', rnd: r }), e, gh + 0.4 + r() * 2, bh, { z: 0.04 }); }
  if (neon && from) {
    const room = Math.min(h, from + 26) - from; if (neon === 1) { let y = gh + 1.6; for (let i = 0; i < 2 && y + 5 < from + room; i++) { const bh = Math.min(from + room - y, 7 + r() * 4); addBlade(k, findSign(null, { shape: 'v', rnd: r }), e - i * traffic * 0.4, y, bh, { gap: 0.4 + i * 0.5, z: 0.1 }); y += bh + 0.8; } }
    else if (neon === 2) { const W2 = Math.min(w * 0.7, 6.2), H2 = Math.min(W2 * 1.2, room - 2.5), W3 = H2 / 1.2, y = gh + 2 + H2 / 2, turn = traffic * 0.42, z = 0.5 + Math.sin(0.42) * W3 / 2, put = () => { art(p, spread.pick(POSTERS.slice(0, 8), seed), 0, 0, 0, W3, H2, { b: k, gain: 0.78 }); k.box(0, 0, -0.16, W3 + 0.3, H2 + 0.3, 0.24, STEEL, {}); for (let i = 0; i < 3; i++) k.box((i - 1) * W3 * 0.33, H2 / 2 + 0.4, 0.8, 0.5, 0.1, 0.24, SOFT, { kind: GLOW, gain: 2 }); }; k.at(0, y, z, turn, () => p.at(0, y, z, turn, put)); k.pool(0, y, z + 1.5, SOFT, 12, { w: W3, h: H2, radius: 12 }); }
    else { const m = Math.min(6, Math.floor(room / 2)), fl = []; for (let i = 0; i < m; i++) fl.push(findSign(null, { shape: 'v', rnd: r })); addStack(k, fl, e, gh + 1.4, 2.3, { first: 2, rnd: r, ph: 1.6 }); }
  }
  if (board) { // a hoarding on the roof, bigger than the shop under it, with lamps on arms
    const bw = Math.min(w * 1.02, 15), key = WIDE[(seed * 7) % 6 | 0], bh = bw * 0.214, two = bw < 9 ? POSTERS[(seed * 3) % 8 | 0] : null, H = two ? bw * 1.05 : bh * 1.9, W2 = two ? bw * 0.86 : bw, y = h + 1.7, z = -0.9; const turn = traffic * (from ? 0.5 : 0.18);
    const deck = () => { for (let i = 0; i <= 3; i++) { const x = -W2 / 2 + (i * W2) / 3; k.box(x, (H + 1.7) / 2 - 1.7, -0.3, 0.13, H + 1.7, 0.13, STEEL, { skip: 'td' }); k.bar([x, -1.7, -2.4], [x, H * 0.75, -0.35], 0.09, STEEL); } if (two) art(p, two, 0, H / 2, 0, W2, H, { b: k, gain: 1 }); else { art(p, key, 0, H * 0.76, 0, W2, H * 0.46, { b: k, gain: 1.05 }); art(p, WIDE[(seed * 7 + 2) % 6 | 0], 0, H * 0.25, 0, W2, H * 0.46, { b: k, gain: 1.05 }); } k.box(0, -0.2, 0.7, W2, 0.06, 0.6, STEEL); for (let i = 0; i < 4; i++) { const x = -W2 / 2 + ((i + 0.5) * W2) / 4; k.bar([x, H + 0.1, 0], [x, H + 0.55, 1.5], 0.05, STEEL); k.box(x, H + 0.5, 1.55, 0.5, 0.1, 0.24, SOFT, { kind: GLOW, gain: 2.2 }); } };
    k.at(0, y, z, turn, () => p.at(0, y, z, turn, deck));
  }
  const a = k.done(), parts = [a]; for (const m of shops) { parts.push(m); a.pools.push(...m.pools); } if (p.n) parts.push(eastBoards(p)); return { parts, pools: a.pools, size: { w, h, d } };
}

/** what stands on every Tokyo roof: a parapet, the lift house, tanks, a row of machines, a mast */
function roof(k, { X, h, d, r, wall, from, gin }) {
  k.quad([-X, h - 0.05, 0], [X, h - 0.05, 0], [X, h - 0.05, -d], [-X, h - 0.05, -d], ROOF); const t = 0.9; for (const [x, z, w, l] of [[0, -0.1, X * 2, 0.22], [0, -d + 0.1, X * 2, 0.22], [-X + 0.1, -d / 2, 0.22, d], [X - 0.1, -d / 2, 0.22, d]]) k.box(x, h + t / 2, z, w, t, l, wall, { skip: 'd' });
  const mw = Math.min(X * 0.9, 4.5), md = Math.min(d * 0.35, 5), mx = (r() < 0.5 ? -1 : 1) * (X - mw / 2 - 0.6), mz = -d * 0.62; k.box(mx, h + 1.6, mz, mw, 3.2, md, wall, { skip: 'd' }); if (k.lo) return;
  if (!gin && r() < 0.5) { k.turned(mx, h + 3.2, mz, [[0.95, 0], [0.98, 1.6], [0.7, 1.95], [0.02, 2.05]], 8, [0.4, 0.4, 0.38]); } const n = Math.min(5, Math.floor((X * 2 - mw - 1) / 1.6)); for (let i = 0; i < n; i++) k.box(-Math.sign(mx) * (X - 1.1 - i * 1.55), h + 0.85, -d * 0.45, 1.1, 1.3, 1.1, AC, { skip: 'd' });
  if (r() < 0.35 || from) { const a = 3 + r() * 5; k.box(mx * 0.6, h + 3 + a / 2, mz, 0.09, a, 0.09, STEEL, { skip: 'td' }); if (h > 40) k.box(mx * 0.6, h + 3 + a, mz, 0.3, 0.3, 0.3, [1, 0.04, 0.02], { kind: GLOW, gain: 2.4 }); }
}

/** the names over the doors, by trade */
/** the metres you drive past */
function ground(k, p, { X, gh, d, r, wall, gin, den, seed, open, L, shop, rooms }) {
  const w = X * 2, stuff = gin ? WARM : TUBE, light = (x, y, z, c, s, o) => k.pool(x, y, z, c, s, o), out = []; if (gin || !shop) k.quad([-X, 0, gin && !k.lo ? -2.7 : -0.02], [X, 0, gin && !k.lo ? -2.7 : -0.02], [X, gh, gin && !k.lo ? -2.7 : -0.02], [-X, gh, gin && !k.lo ? -2.7 : -0.02], wall, { div: 2.4 });
  for (const [i, s] of [[0, -1], [1, 1]]) if (open[i]) k.at(s * X, 0, -d / 2, (s * Math.PI) / 2, () => { const m = Math.max(1, Math.round(d / 4)); for (let j = 0; j < m; j++) { const x = -d / 2 + ((j + 0.5) * d) / m; if (j % 3 === 1) { k.box(x, 1.4, 0.06, d / m - 0.7, 2.7, 0.08, [0.25, 0.25, 0.25], { wall: WALL.SLATS, skip: 'b' }); continue; } pane(k, x, 1.7, 0.04, d / m - 0.7, 2.7, stuff, 0.9, 0, r(), 0); } light(0, 2.4, 1.4, stuff, 6, { w: d * 0.8, h: 2 }); });
  if (gin) { // plate glass between stone, a name in small letters, a row of downlights under the canopy
    const n = Math.max(1, Math.round(w / 4.2)), b = w / n; for (let i = 0; i < n; i++) { const x = -X + (i + 0.5) * b; if (k.lo) pane(k, x, 2.15, 0.03, b - 0.7, 3.9, i % 3 === 1 ? SOFT : WARM, 1.15, 0, r(), 0.15); else showroom(k, x - b / 2 + 0.3, x + b / 2 - 0.3, 4.4, 2.5, [[0.36, 0.31, 0.24], [0.42, 0.035, 0.03], [0.14, 0.12, 0.1], [0.4, 0.39, 0.37], [0.07, 0.12, 0.3], [0.34, 0.1, 0.2], [0.05, 0.05, 0.055]][(seed * 3 + (i >> 1)) % 7], ['#ffe2b4', '#fff0dc', '#ffd9a0'][seed % 3], r, k.hi); if (!k.lo) { k.box(x, 0.2, 0.1, b - 0.6, 0.4, 0.2, DARK, { skip: 'b' }); k.box(x, 2.15, 0.06, 0.05, 3.9, 0.06, [0.4, 0.33, 0.2], { skip: 'btd' }); } }
    for (let i = 0; i <= n; i++) k.box(-X + i * b + (i ? (i === n ? -0.3 : 0) : 0.3), gh / 2, 0.14, 0.62, gh, 0.3, wall, { skip: 'btd', div: 1.6 });
    k.box(0, gh - 0.35, 0.5, w, 0.5, 1, wall, { skip: 'b', div: 2 }); k.tube([[-X + 0.2, gh - 0.64, 0.9], [X - 0.2, gh - 0.64, 0.9]], 0.03, WARM, 2.2); const nw = Math.min(5, w * 0.6), name = spread.pick(NAMES.slice(0, 8), seed % 8, 70); if (name) k.at(0, 0, 0, 0, () => art(p, name, 0, gh - 0.35, 1.04, nw, nw * 0.18, { d: 0.04, gain: 1.7, halo: 0.02, rim: wall, light: 0.8 }));
    light(0, 2.4, 1.6, WARM, 5 + w * 0.6, { w: w * 0.85, h: 3 });
  } else { // the kit's own shops, each with its goods, its people and its sign, in the width this lot has
    const big = rooms?.length || 1; rooms ||= [['shutter']]; if (!shop) { k.box(0, 1.6, 0.04, w - 1.4, 3, 0.1, [0.26, 0.26, 0.25], { wall: WALL.SLATS, skip: 'b', div: 1.6 }); light(0, 3.4, 1, SOFT, 3, { w: 2, h: 0.4 }); return out; }
    for (let i = 0; i < big; i++) { const m = makeShop({ shop: rooms[i][0], name: rooms[i][1], w: w / big, seed: seed + i * 17, quality: k.hi ? 'mid' : 'low' }); if (big > 1) { const x = (i - 0.5) * (w / 2); m.group.children.forEach((c) => c.geometry.translate(x, 0, 0)); m.pools.forEach((q) => { q.x += x; }); } out.push(m); }
  }
  return out;
}
