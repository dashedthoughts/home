// Everything above the shop: one real lot's wall, from the lintel to the water tank. Windows are painted by the kit's shader (one quad
// is a whole wall of rooms, KIND.FACADE), so what is modelled is what stands out from the wall: bands, balconies, fins, outside
// stairs, machines, pipes, the column of names, blades, the parapet and what stands on the roof. A few hundred triangles each.
//   lotWall(k, { w, d, h, g, style, seed, tone, left, right, cut, signs, ... })
//     face at z = 0 between -w/2 and w/2, body behind. g: how high the ground floor is. left, right: how high the neighbour stands
//     (0: nobody, a side street). cut: metres cut off the corner on that side, { side: -1 | 1, by }
//     hole: { side, from, to } leaves room in an open side wall for a shop round the corner (z, from the front back). sign: picks the signs
//   STYLES   office glass tile zakkyo flats retail lantern blank plaster timber steel
import { KIND, WALL, PANES, lin, rng } from './signbase.js';
import { signAtlas, addSign, addBlade, addStack, findSign, HOUSES } from './signs.js';
import { bits } from './fronts.js';

const { FACADE, GLOW, RAIL } = KIND, { pic, unit, pipe, fireStair, pick, STEEL, DARK } = bits, P = PANES, FH = 3.3;
// what Tokyo is really made of: cream, grey and brown tile, very little black
const CREAM = [0.5, 0.44, 0.35], PALE = [0.44, 0.44, 0.43], GREY = [0.27, 0.27, 0.275], BROWN = [0.25, 0.14, 0.095], BEIGE = [0.4, 0.32, 0.235], WHITE = [0.6, 0.6, 0.58], TERRA = [0.34, 0.17, 0.11], OLIVE = [0.23, 0.25, 0.2], SLATE = [0.13, 0.135, 0.155], INK = [0.075, 0.08, 0.1];
export const STYLE = {
  office: { pane: P.RIBBON, tex: WALL.PANEL, cell: [1.5, 2.2], lit: 0.5, tones: [PALE, GREY, BEIGE, WHITE, SLATE] },
  glass: { pane: P.CURTAIN, tex: WALL.PLAIN, cell: [1.3, 1.9], lit: 0.62, tones: [SLATE, INK, GREY] },
  tile: { pane: P.PUNCHED, tex: WALL.TILE, cell: [2.2, 3.0], lit: 0.46, tones: [CREAM, BROWN, BEIGE, TERRA, WHITE, OLIVE, GREY] },
  zakkyo: { pane: P.SLOTS, tex: WALL.TILE, cell: [1.9, 2.7], lit: 0.6, tones: [BEIGE, GREY, CREAM, BROWN, SLATE, PALE] },
  flats: { pane: P.DOORS, tex: WALL.TILE, cell: [2.9, 3.6], lit: 0.5, tones: [CREAM, WHITE, BEIGE, TERRA, PALE] },
  retail: { pane: P.WIDE, tex: WALL.PANEL, cell: [2.6, 3.6], lit: 0.72, tones: [WHITE, PALE, SLATE, BEIGE] },
  lantern: { pane: P.LANTERN, tex: WALL.PLAIN, cell: [1.4, 1.6], lit: 1, tones: [lin('#26fb89')] },
  blank: { pane: P.BLIND, tex: WALL.PANEL, cell: [4, 5], lit: 0.3, tones: [WHITE, PALE, GREY, SLATE, CREAM] },
  plaster: { pane: P.WIDE, tex: WALL.PLAIN, cell: [2.8, 3.8], lit: 0.7, tones: [WHITE, CREAM, PALE, [0.46, 0.36, 0.3], [0.2, 0.26, 0.27]] },
  timber: { pane: P.PUNCHED, tex: WALL.WOOD, cell: [2.4, 3.2], lit: 0.66, tones: [[0.2, 0.12, 0.07], [0.12, 0.085, 0.06], [0.3, 0.2, 0.12]] },
  steel: { pane: P.WIDE, tex: WALL.RIBS, cell: [2.6, 3.4], lit: 0.7, tones: [[0.3, 0.31, 0.32], [0.14, 0.15, 0.17], [0.34, 0.3, 0.24], [0.18, 0.1, 0.07]] },
};
export const STYLES = Object.keys(STYLE);
const fade = (c, k) => c.map((v) => v * k);

/** a wall of windows between two corners on the ground plan, from y0 to y1. pane, tex, cell: see STYLE; share: how many rooms are lit */
export function facade(k, [ax, az], [bx, bz], y0, y1, c, { pane, tex = 0, cell = 2.4, share = 0.5, seed = 1, div = 2.6, floors } = {}) {
  const w = Math.hypot(bx - ax, bz - az), h = y1 - y0; if (w < 0.2 || h < 0.3) return; const n = Math.max(1, Math.round(w / cell)), cw = Math.max(0.3, Math.min(12.7, Math.round((w / n) * 20) / 20)), m = floors ?? Math.max(1, Math.round(h / FH));
  k.quad([ax, y0, az], [bx, y0, bz], [bx, y1, bz], [ax, y1, az], c, { kind: FACADE, gain: share, seed: seed % 251, fl: pane * 8 + tex + (k.lo ? 128 : 0), wall: Math.round(cw * 20), uv: [0, 0, n * cw - 0.0005, m * FH - 0.0005], div: k.lo ? div * 2 : div });
}

/** a box of machinery or a tank: what makes a Tokyo roof a Tokyo roof */
function roof(k, w, d, h, r, trim, o) {
  const X = w / 2; k.quad([-X, h, 0], [X, h, 0], [X, h, -d], [-X, h, -d], [0.13, 0.13, 0.135]);
  for (const [x, z, a, b] of [[0, -0.1, w, 0.2], [-X + 0.1, -d / 2, 0.2, d], [X - 0.1, -d / 2, 0.2, d]]) k.box(x, h + 0.42, z, a, 0.9, b, trim, { skip: 'd' });
  const hut = w > 6 && d > 6 ? Math.min(3.4, w * 0.4) : 0, hx = (r() - 0.5) * (w - hut - 1); if (hut) k.box(hx, h + 1.5, -d * 0.62, hut, 3, 3, trim, { skip: 'bd', wall: WALL.PANEL });
  if (hut && r() < 0.62) { k.turned(hx, h + 3.3, -d * 0.62, [[0.95, 0], [0.95, 1.5], [0.2, 1.8], [0, 1.8]], k.hi ? 12 : 7, [0.42, 0.43, 0.42]); for (const a of [-0.6, 0.6]) k.box(hx + a, h + 3.15, -d * 0.62 + 0.6, 0.1, 0.4, 0.1, STEEL); }
  const n = Math.min(4, Math.floor(w / 2.2)); for (let i = 0; i < n; i++) if (r() < 0.7) k.box(-X + 1.2 + (i * (w - 2)) / Math.max(1, n), h + 0.75, -1.4, 0.95, 1.2, 0.8, [0.42, 0.42, 0.4], { skip: 'bd' });
  if (r() < 0.4) { const x = (r() - 0.5) * (w - 1), t = 3 + r() * 4; k.bar([x, h, -d * 0.35], [x, h + t, -d * 0.35], 0.07, STEEL); for (const q of [0.72, 0.84, 0.94]) k.bar([x - 0.5, h + t * q, -d * 0.35], [x + 0.5, h + t * q, -d * 0.35], 0.03, STEEL); }
  if (o.board) { // a board on legs, lit, seen from two streets away
    const s = (o.pick || ((e) => findSign(null, e)))({ shape: 'h', rnd: r }), bw = Math.min(w * 0.94, o.board), bh = bw / s.aspect, y = h + 1.6 + bh / 2; addSign(k, s, 0, y, bw, { z: -0.9, d: 0.4, halo: 0.05 }); for (let i = 0; i <= 3; i++) { const x = (i / 3 - 0.5) * bw * 0.92; k.bar([x, h, -0.75], [x, y - bh / 2, -0.75], 0.12, STEEL); k.bar([x, h, -2.6], [x, y, -0.95], 0.09, STEEL); }
  }
}

export function lotWall(k, L) {
  signAtlas(); bits.ready();
  const sign = L.sign || ((e) => findSign(null, e)), { w, d, seed = 1, left = 0, right = 0, signs = {}, g = 4.2 } = L, r = rng(seed * 6151 + 17), S = STYLE[L.style] || STYLE.tile, X = w / 2, tone = L.tone || pick(r, S.tones), trim = L.trim || fade(tone, r() < 0.5 ? 1.25 : 0.55), cell = S.cell[0] + r() * (S.cell[1] - S.cell[0]), share = L.share ?? S.lit * (0.7 + r() * 0.5);
  const floors = Math.max(1, Math.round((L.h - g) / FH)), fh = Math.max(2.7, (L.h - g) / floors), full = g + floors * fh, back = L.style !== 'lantern' && L.style !== 'glass' && floors > 5 && w > 5 && !L.bay && r() < 0.32 ? 1 + ((r() * 2) | 0) : 0, h = full - back * fh, cut = L.cut && w > 5.5 && d > 4 ? L.cut : null, up = floors - back;
  const Y = (i) => g + i * fh, base = { pane: S.pane, tex: S.tex, cell, share, seed: (seed * 37) % 251, floors: up }, wall = L.style === 'lantern' ? [0.1, 0.12, 0.11] : tone;
  // ---- the shell
  const ax = cut && cut.side < 0 ? -X + cut.by : -X, bx = cut && cut.side > 0 ? X - cut.by : X, stair = L.stair ?? (['tile', 'zakkyo', 'flats', 'steel', 'timber', 'plaster'].includes(L.style) && w > 6.4 && up > 1 && up < 11 && r() < (L.stairs ?? 0.24)), sl = cut ? cut.side > 0 : r() < 0.5, x0 = stair && sl ? ax + 2.5 : ax, x1 = stair && !sl ? bx - 2.5 : bx;
  if (stair) { const [a, b] = sl ? [ax, x0] : [x1, bx]; k.quad([a, g, 0], [b, g, 0], [b, h, 0], [a, h, 0], wall, { wall: S.tex, div: 2.4 }); fireStair(k, a + 0.1, b - 0.1, g + 0.1, fh, up, r); }
  facade(k, [x0, 0], [x1, 0], g, h, tone, base);
  const side = (u, n) => { // the walls you only see where a neighbour stops short
    if (n >= h - 0.5) return; const open = n < g, x = u * X, z0 = cut && cut.side === u ? -cut.by : 0, y0 = Math.max(0, n), blind = { pane: P.BLIND, tex: S.tex === WALL.PANEL ? WALL.TILE : S.tex, cell: 3.4, share: 0.35, seed: (seed * 53 + u) % 251, div: 3.2 }, a = u > 0 ? [x, z0] : [x, -d], b = u > 0 ? [x, -d] : [x, z0];
    if (open) { const H = L.hole && L.hole.side === u ? [L.hole.from, L.hole.to] : null, low = (p, q) => { if (Math.abs(q - p) > 0.05) k.quad([x, 0, p], [x, 0, q], [x, g, q], [x, g, p], wall, { wall: S.tex, div: 2 }); }; if (!H) low(a[1], b[1]); else if (u > 0) { low(a[1], H[0]); low(H[1], b[1]); } else { low(a[1], H[1]); low(H[0], b[1]); } facade(k, a, b, g, h, wall, L.style === 'lantern' ? base : cut || (signs.grid || 0) > 2 ? { ...base, share: share * 0.9, seed: base.seed + 5, floors: up } : { ...blind, floors: up }); } else facade(k, a, b, y0, h, wall, { ...blind, floors: Math.max(1, Math.round((h - y0) / FH)) });
    if (h - y0 > 9 && d > 4.5 && signs.corner !== 0 && !L.quiet && L.style !== 'lantern') k.at(x, 0, -d * 0.5, (u * Math.PI) / 2, () => { // a blank wall is where a city hangs its boards, from the top down
      let y = h - 1.2; for (let i = 0, m = Math.min(6, 1 + Math.round((h - y0) / ((signs.grid || 0) > 2 ? 6 : 9))); i < m; i++) { const s = sign({ shape: i || r() < 0.7 ? 'h' : 'v', rnd: r }), sw = Math.min(d * (0.66 + r() * 0.2), s.aspect > 1 ? 8.5 : 1.9), sh = sw / s.aspect; if (y - sh < y0 + 3) break; addSign(k, s, 0, y - sh / 2, sw, { z: 0.06, d: 0.3, halo: 0.05 }); y -= sh + 0.4 + r() * ((signs.grid || 0) > 2 ? 2 : 6); }
      k.pool(0, y0 + 1, 5, L.air || [1, 0.84, 0.68], (L.wash ?? 2.6) * 0.9, { quiet: true, w: d, h: 3, radius: 9 });
    });
    if (open && d > 4 && !(L.hole && L.hole.side === u)) k.at(x, 0, -d * 0.5, (u * Math.PI) / 2, () => { // and at eye level a side door under its lamp, a window with somebody in, a few bills on the wall
      const m = d * 0.5 - 0.7, q = r() < 0.5 ? -1 : 1; k.box(q * m * 0.5, 1.02, 0.03, 0.94, 2.04, 0.06, fade(trim, 0.45), { skip: 'b' }); k.box(q * m * 0.5, 2.36, 0.12, 0.34, 0.16, 0.2, lin('#ffe2b0'), { kind: GLOW, gain: 2.2 }); k.pool(q * m * 0.5, 2.2, 0.7, lin('#ffcf94'), 2.6, { w: 1.2, radius: 5 });
      if (n < 1) for (let i = 0; i < 3; i++) if (r() < 0.75) pic(k, `poster${(r() * 6) | 0}`, -q * m * 0.5 + (i - 1) * 0.72, 1.5 + (r() - 0.5) * 0.16, 0.03, 0.6, 0.85, 0.35); if (!k.lo && r() < 0.7) unit(k, q * m * 0.5, 2.7, 0.2);
    });
    if (!k.lo && d > 5 && L.style !== 'lantern') { void r(); const z = 0.5 - d, top = h + 0.5, foot = open ? 1.1 : y0; k.box(x + u * 0.22, (foot + top) / 2, z, 0.42, Math.max(0.5, top - foot), 0.5, STEEL, { skip: 'd' }); if (open) k.box(x + u * 0.36, 0.55, z + 0.1, 0.7, 1.1, 0.9, [0.34, 0.33, 0.31]); }
  };
  side(-1, left); side(1, right);
  facade(k, [X, -d], [-X, -d], 0, full, wall, { pane: P.BLIND, tex: S.tex === WALL.PANEL ? WALL.TILE : S.tex, cell: 2.9, share: 0.4, seed: seed % 241, div: 9, floors: floors + 1 }); // its back, seen from the next street
  if (cut) { // the cut corner: windows, and over the door the biggest sign it can carry
    const [a, b] = cut.side > 0 ? [[bx, 0], [X, -cut.by]] : [[-X, -cut.by], [ax, 0]], cw = cut.by * Math.SQRT2; facade(k, a, b, g, h, tone, { ...base, cell: cw, seed: base.seed + 9 });
    k.at((a[0] + b[0]) / 2, 0, (a[1] + b[1]) / 2, cut.side * Math.PI / 4, () => { k.panel(0, g / 2, 0, cw, g, fade(wall, 0.8), { wall: S.tex, div: 1.4 }); pic(k, 'lift', 0, 1.15, 0.03, 1.2, 2.3, 0.8); k.box(0, 2.6, 0.5, cw * 0.86, 0.14, 1.0, STEEL); k.box(0, 2.5, 0.5, 1.2, 0.05, 0.4, [0.8, 0.9, 1], { kind: GLOW, gain: 2.6, skip: 'tb' }); k.pool(0, 2.2, 0.8, [0.8, 0.9, 1], 1.2, { w: 1.4, radius: 4 }); if (signs.corner !== 0) { const s = sign({ shape: 'v', rnd: r }), sh = Math.min(h - g - 1.2, (cw * 0.72) / s.aspect, 11); addSign(k, s, 0, g + 0.7 + sh / 2, sh * s.aspect, { z: 0.05, d: 0.35, halo: 0.09 }); } });
  }
  // ---- what stands out from it, storey by storey
  const W = x1 - x0, cx = (x0 + x1) / 2, out = L.style === 'flats' ? 0.95 : 0.12;
  if (W > 1.5) for (let i = 0; i < up; i++) { const y = Y(i);
    if (L.style === 'office') k.box(cx, y + 0.34, 0.09, W, 0.62, 0.18, trim, { skip: 'b', wall: WALL.PANEL, div: 4 });
    else if (L.style === 'flats') { const rail = (seed >> 2) % 3; k.box(cx, y + 0.0, out / 2, W, 0.15, out, trim, { skip: 'b' }); if (rail === 1) { k.quad([x0, y + 0.08, out], [x1, y + 0.08, out], [x1, y + 1.12, out], [x0, y + 1.12, out], [0.16, 0.16, 0.17], { kind: RAIL, wall: 104, uv: [0, 0, W, 1.04] }); k.box(cx, y + 1.14, out - 0.01, W, 0.05, 0.07, STEEL, { skip: 'bd' }); } else k.box(cx, y + 0.58, out - 0.05, W, 1.0, 0.09, rail ? fade(tone, 0.6) : wall, { wall: rail ? 0 : S.tex, div: 3 }); const n = Math.max(1, Math.round(W / 5)); for (let j = 0; j <= n; j++) k.box(x0 + (j * W) / n, y + 1.4, out / 2, 0.08, fh - 0.2, out, fade(wall, 0.9), { skip: 'btd' }); if (!k.lo && r() < 0.6) unit(k, x0 + 0.8 + r() * (W - 1.6), y + 0.1, 0.42); if (k.hi && r() < 0.3) pic(k, 'wash', cx + (r() - 0.5) * W * 0.4, y + 1.75, out - 0.2, 1.7, 0.8, 0); }
    else if (L.style === 'retail' || L.style === 'lantern') k.box(cx, y, 0.1, W, 0.3, 0.2, trim, { skip: 'b' });
    else if (!k.lo && L.style !== 'glass' && L.style !== 'blank' && r() < 0.42) { const n = Math.max(1, Math.round(W / cell)), j = (r() * n) | 0; unit(k, x0 + ((j + 0.5) * W) / n, y + 0.12, 0.2); }
  }
  if (L.style === 'glass' || L.style === 'lantern') { const n = Math.max(2, Math.round(W / (cell * (L.style === 'lantern' ? 1 : 2)))); for (let j = 0; j <= n; j++) k.box(x0 + (j * W) / n, (g + h) / 2, 0.12, 0.07, h - g, 0.24, L.style === 'lantern' ? DARK : trim, { skip: 'btd', div: 5 }); }
  if (L.style === 'blank' || (L.style === 'tile' && r() < 0.3)) for (const x of [x0 + 0.2, x1 - 0.2]) k.box(x, (g + h) / 2, 0.08, 0.4, h - g, 0.16, trim, { skip: 'btd', div: 5 });
  if (!k.lo && !stair && L.style !== 'glass' && L.style !== 'lantern') { pipe(k, x0 + 0.14, g - 0.8, h, 0.08, fade(trim, 0.8)); if (r() < 0.5) pipe(k, x1 - 0.3, g - 0.8, h, 0.08, fade(trim, 0.8)); }
  k.box((ax + bx) / 2, g + 0.02, 0.1, bx - ax, 0.24, 0.22, trim, { skip: 'b' }); // the line between the shop and the house
  // ---- the setback the sun laws leave, then the roof
  if (back) { const z = -1.7; k.quad([-X, h, 0], [X, h, 0], [X, h, z], [-X, h, z], [0.15, 0.15, 0.15]); k.box(0, h + 0.5, -0.06, w, 1, 0.1, trim, { skip: 'bd' }); facade(k, [-X, z], [X, z], h, full, tone, { ...base, floors: back, seed: base.seed + 3 }); for (const u of [-1, 1]) if ((u < 0 ? left : right) < full) facade(k, u > 0 ? [X, z] : [-X, -d], u > 0 ? [X, -d] : [-X, z], h, full, wall, { pane: P.BLIND, tex: S.tex, cell: 3.4, share: 0.3, seed: base.seed, floors: back }); k.at(0, 0, z, 0, () => roof(k, w, Math.max(3, d + z), full, r, trim, { ...signs, pick: sign })); }
  else roof(k, w, d, h, r, trim, { ...signs, pick: sign });
  // ---- its signs. The column of names at one end, blades at the other, and never a carpet of them
  const e = cut ? -cut.side : stair ? (sl ? 1 : -1) : r() < 0.5 ? -1 : 1, at = (u, in_) => (u < 0 ? ax + in_ : bx - in_), z = L.style === 'flats' ? out : 0.12, room = h - g - 1; let n = 0;
  if (signs.stack && room > 5) { const ph = 0.44 + r() * 0.12, m = Math.min(up + 1, 9, Math.floor((room - 0.6) / (ph + 0.035))); addStack(k, Array.from({ length: m }, () => (r() < 0.1 ? null : sign({ up: true, rnd: r }))), at(e, 0.3), g + 0.5 + r(), 1.0 + r() * 0.45, { ph, z, house: (r() * HOUSES.length) | 0, gap: 0.25, flick: r() < 0.12 ? 2 : -1 }); n++; }
  for (let i = 0; i < (signs.blades || 0); i++) { const bh = Math.min(room - 0.5, 2.6 + r() * 4.2); if (bh < 2) break; const y = g + 0.4 + r() * Math.max(0, room - bh - 0.4); addBlade(k, sign({ shape: 'v', rnd: r }), at(i % 2 ? e : -e, 0.25 + (i > 1 ? 0.8 : 0)), y + (i % 2 && signs.stack ? 5.5 : 0) > h - bh ? h - bh : y + (i % 2 && signs.stack ? 5.5 : 0), bh, { z, gap: 0.3 + r() * 0.5, fl: r() < 0.08 ? 1 : 0 }); n++; }
  if (signs.flat && W > 3.5) { const s = sign({ shape: 'h', rnd: r }), sw = Math.min(W * (0.5 + r() * 0.35), 9), sh = sw / s.aspect, i = Math.max(1, Math.min(up - 1, signs.top ? up - 1 : 1 + ((r() * 2) | 0))); addSign(k, s, cx, Y(i) + 0.2 + sh / 2, sw, { z: z + 0.08, d: 0.25, halo: 0.07 }); n++; }
  if (signs.band && W > 3) { const m = Math.max(2, Math.round(W / 2.5)), bw = W / m; for (let i = 0; i < m; i++) if (r() < 0.9) { const s = sign({ shape: 'h', rnd: r }); addSign(k, s, x0 + (i + 0.5) * bw, g + 0.72, Math.min(bw - 0.12, 1.05 * s.aspect), { z: z + 0.04, d: 0.16, halo: 0.04 }); } } // a row of small boards over the shop
  if (signs.grid && W > 5) { let y = g + 2.4 + r() * 2; for (let i = 0; i < signs.grid && y < h - 3; i++) { const s = sign({ shape: 'h', rnd: r }), sw = Math.min(W * 0.84, 8.5), sh = sw / s.aspect; if (y + sh > h - 0.8) break; addSign(k, s, cx, y + sh / 2, sw, { z: z + 0.06, d: 0.35, halo: 0.05 }); y += sh + 0.5 + r() * 3; } }
  const glow = L.glow; if (glow) { // the house that is lit from outside: a coloured flood, tubes up its edges, or a line at every floor
    const strong = L.flood ?? 7; for (let y = g + 3; y < h; y += 7) k.pool(cx, y, 3.4, glow, strong, { quiet: true, w: W * 0.8, h: 5, radius: 9 });
    if (signs.tubes) for (const x of [ax + 0.06, bx - 0.06]) k.box(x, (g + h) / 2, 0.24, 0.1, h - g - 0.4, 0.1, glow, { kind: GLOW, gain: 2.2, skip: 'btd' }); if (signs.lines) for (let i = 1; i <= up; i++) k.box((ax + bx) / 2, Y(i) - 0.06, 0.24, bx - ax, 0.13, 0.08, glow, { kind: GLOW, gain: 1.8, skip: 'btd' });
    k.box((ax + bx) / 2, h + 0.9, 0.04, bx - ax, 0.1, 0.1, glow, { kind: GLOW, gain: 2.2, skip: 'b' });
  }
  k.pool(0, 3.8, 3.2, L.street || [1, 0.8, 0.6], L.wash ?? 2.6, { quiet: true, w, h: 2, radius: 6 }); if (h > 9) k.pool(0, g + 2, 5, L.air || [1, 0.84, 0.68], (L.wash ?? 2.6) * 1.1, { quiet: true, w, h: 3, radius: 9 }); // the lit street itself, on the wall above it: gone four floors up, where only the signs light a wall
  return { h: back ? full : h, signs: n };
}
/** a sheet of dark wall at the back of a slot between two houses, with what always hangs in one */
export function slot(k, w, h, r) { k.quad([-w / 2 - 0.4, 0, -5], [w / 2 + 0.4, 0, -5], [w / 2 + 0.4, h, -5], [-w / 2 - 0.4, h, -5], [0.12, 0.11, 0.1], { wall: WALL.BRICK, div: 4 }); if (!k.lo && w > 0.9) { unit(k, 0, 3 + r() * 2, -4.7); pipe(k, w * 0.3, 0, h, -4.8, STEEL); } }
