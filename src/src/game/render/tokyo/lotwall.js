// A STREET WALL FROM A LIST OF REAL LOTS, laid along any road of the game. The lots come from lots.js in the order they stand in the city;
// a gap stays a gap, and where the city has a side street there is one here too: paved, lit, lined, and closed at the far end by a taller house.
//   const w = createWalls(T)      T: the street builder's own tools (see buildStreets)
//   yield* w.lay(P, s0, s1, side, lots, { town, off, looks, ... })     one side of a road
//   yield* w.streets()            the side streets, once every wall is up
import { lotHouse, LOOKS, GINZA, DENKI, OFFICE } from './lothouse.js';
import { rng, lin } from './kit/signbase.js';
import { spread } from './kit/signs.js';
import { createNames } from './kit/names.js';
import { GROUND } from './floor.js';

const PI = Math.PI, sin = Math.sin, cos = Math.cos, DECK = { ginza: GINZA, denki: DENKI, office: OFFICE };

export function createWalls(T) {
  const { P: put, fits, claim, clearOfRoads, inWater, floor, items, heading, q, parts, glowOf, shine, people, lean } = T, r = rng(90210), lanes = []; let rows = 5e5, seed = 1, houses = 0; const names = createNames(), had = [];
  /** one or two shops for a house, never the kind next door and never a name twice in a look */
  const TRADE = { denki: ['drug', 'arcade', 'konbini', 'karaoke', 'ticket', 'soba', 'bar', 'ramen', 'shutter', 'arcade', 'drug', 'parking'], office: ['shutter', 'konbini', 'ramen', 'shutter', 'izakaya', 'parking', 'soba', 'bar', 'drug', 'hotel', 'flower'] }, WIDEST = { ticket: 6, bar: 8, soba: 8, konbini: 14, arcade: 14 }, NARROWEST = { konbini: 6, arcade: 6, parking: 5, karaoke: 5.5, drug: 4.5 };
  const let_ = (town, w, x, z) => { const pool = TRADE[town] || TRADE.office, n = w > 11 ? 2 : 1, out = []; for (let i = 0; i < n; i++) { let best = null, bd = -1; for (let t = 0; t < pool.length; t++) { const k = pool[(houses * 5 + i * 3 + t) % pool.length], e = w / n; if (e > (WIDEST[k] || 13) || e < (NARROWEST[k] || 0)) continue; let d = 200; for (const h of had) if (h[0] === k) d = Math.min(d, Math.hypot(h[1] - x, h[2] - z)); if (out.some((q) => q[0] === k)) d = 0; if (d > bd) { best = k; bd = d; } if (d >= 70) break; } best ||= 'shutter'; had.push([best, x, z]); out.push([best, names.shop(best, x, z)]); } return out; };
  /** where the building line runs: x, z, y and the heading of the road at s */
  const at = (P, s, side, off, o) => { P.at(s, o); const u = side * (P.edge(s, side, o) + off); return [o.x + cos(o.h) * u, o.z + sin(o.h) * u, o.y, o.h]; };

  function* lay(P, s0, s1, side, src, { town = 'office', off = 4.8, looks = DECK[town], first = 0, scale = 1, max = 20, min = 3.4, depth = 15, low = 14, high = 60, tall = 1, margin = 2, lift = 0.17, from = 0, boards = 0.2, mouths = 1, sideLen = 74, haze = 0.3, quality = q, blade = 1, shop = 1, neon = 0, forceBoard = null, reach = 1, special = null, skip = null, rear = 0, park = false } = {}) {
    const row = ++rows, o = {}; let s = s0, i = first, last = null, prevLook = '', n = 0, hung = null, stuck = 0, open = 0, mouthAt = -99, nextNeon = s0 + (side > 0 ? 0.5 : 0) * neon;
    /** a house waits until the next is known, so its free end can have windows */
    const flush = (gap, next = 8) => {
      if (!hung) return; const h = hung, L = side > 0 ? 1 : 0, op = [0, 0]; op[1 - L] = gap ? 1 : 0; op[L] = h.open; const nb = [0, 0]; nb[L] = h.before; nb[1 - L] = gap ? 0 : Math.min(h.h, next) - 0.5; hung = null;
      spread.at(h.x, h.z); const m = lotHouse({ ...h, shops: town !== 'ginza' && !from ? let_(town, h.w, h.x, h.z) : null, open: op, neighbours: nb, traffic: side > 0 ? 1 : -1, town, quality, blade, shop, rear }); spread.off(); for (const p of m.parts) put(p, h.x, h.y, h.z, h.face); if (!from) shine(glowOf(m.pools), h.x, h.y, h.z, h.face, h.w, { haze, reach }); houses++; last = h;
    };
    while (s < s1) {
      if (skip && skip(s)) { flush(1); open = 1; s += 4; continue; }
      const e = src[i % src.length];
      if (e.kind !== 'lot') { // the city stops for a street here: so do we
        i++; const wide = e.kind === 'road' ? Math.min(11, Math.max(7, e.w * 0.75)) : e.kind === 'lane' ? Math.min(6, Math.max(3.6, e.w * 0.7)) : Math.min(e.w, e.kind === 'gap' ? 1.6 : 5); if (e.kind !== 'gap' && (from || !mouths || s - mouthAt < 26)) continue; flush(wide > 2.5); if (wide > 2.5) { lanes.push({ P, s: s + wide / 2, side, off, w: wide, lean: e.lean || 0, town, len: sideLen, row, y: lift, looks }); mouthAt = s; open = 1; if (lanes.at(-1)) mouth(lanes.at(-1), o); } s += wide + 0.2; continue;
      }
      let w = Math.min(max, Math.max(min, e.w * scale)); const A = at(P, s, side, off, o); if (w > s1 - s + 4) break;
      let t = s + w, B = A; for (let k = 0; k < 4; k++) { B = at(P, t, side, off, o); t += (w - Math.hypot(B[0] - A[0], B[1] - A[1])) * 0.9; }
      const face = Math.atan2(B[0] - A[0], -(B[1] - A[1])) - (side * PI) / 2, x = (A[0] + B[0]) / 2, z = (A[1] + B[1]) / 2; let d = 0;
      for (const v of [Math.min(depth, Math.max(9, e.d)), 11, 8, 5.5]) { const bx = x - sin(face) * v / 2, bz = z + cos(face) * v / 2; if (!inWater(bx, bz) && clearOfRoads(bx, bz, w, v, face, margin) && fits(bx, bz, w, v, face, row, park)) { d = v; break; } }
      if (!d) { if (w > min + 2.5 && stuck < 1) { stuck = 1; src = src.slice(); src[i % src.length] = { ...e, w: Math.max(min, w * 0.55) }; continue; } stuck = 0; flush(1); open = 1; s += 1.8; continue; }
      stuck = 0; let look = looks[(n * 3 + ((r() * 2) | 0) + i) % looks.length]; for (let k = 0; k < 6 && (look === prevLook || (LOOKS[look].wrap && LOOKS[prevLook]?.wrap)); k++) look = looks[(r() * looks.length) | 0]; if (town !== 'office' && e.use === 'h' && w < 9) look = 'tile';
      if (special && special[n]) look = special[n]; const h = Math.min(high, Math.max(low + r() * 3, e.h * tall * (0.93 + r() * 0.14))), y = (A[2] + B[2]) / 2 + lift, wrap = LOOKS[look].wrap; prevLook = look; flush(0, h);
      claim(x - sin(face) * d / 2, z + cos(face) * d / 2, w, d, face, row); const lamp = neon && s >= nextNeon && w > 6 ? 1 + (houses + n) % 3 : 0; if (lamp) nextNeon = s + neon;
      hung = { neon: lamp, w: w - 0.06, h, d, look, seed: seed++, x: x - sin(face) * 0.05, y: from ? T.ground : y, z: z + cos(face) * 0.05, face, from: from ? Math.max(3.2, y - T.ground - from) : 0, board: forceBoard ? forceBoard(n, h) : r() < boards * (wrap ? 0.6 : 1.3) && h < high * 0.8 ? 1 : 0, open: open, before: last && !open ? Math.min(last.h, h) - 0.5 : 0 }; if (from) hung.h = Math.max(hung.h, hung.from + 4);
      open = 0; n++; i++; s = t + 0.04; if (n % 3 === 0) yield;
    }
    flush(1); yield;
  }

  /** a side street claims its ground before the next house can take it */
  function mouth(m, o) {
    const [x, z, y, h] = at(m.P, m.s, m.side, 0.7, o); m.h = h + (m.side * PI) / 2; m.x = x; m.z = z; m.y += y - 0.16; const f = [sin(m.h), -cos(m.h)]; let L = 0;
    for (let d = m.off + 4; d < m.len; d += 4) { const cx = x + f[0] * d, cz = z + f[1] * d; if (inWater(cx, cz) || !clearOfRoads(cx, cz, m.w, 4, m.h, 1.6) || !fits(cx, cz, m.w, 4, m.h, -7)) break; L = d; }
    m.L = L; if (L > 14) claim(x + f[0] * L / 2, z + f[1] * L / 2, m.w, L, m.h, 0); m.f = f;
  }
  function* streets() {
    for (const m of lanes) {
      const { x, z, y, h, f, L, w } = m, R = [cos(h), sin(h)], P = { L, at: (s, o) => { o.x = x + f[0] * s; o.z = z + f[1] * s; o.h = h; o.y = y; return o; }, edge: () => w / 2 }, mid = L / 2, gin = m.town === 'ginza', road = w > 6.5; if (L < 14) continue;
      floor.rect(GROUND.ASPHALT, x + f[0] * mid, y + 0.17, z + f[1] * mid, h, w, L); if (road) for (const s of [-1, 1]) floor.rect(GROUND.SLAB, x + f[0] * mid + R[0] * s * (w / 2 - 0.7), y + 0.2, z + f[1] * mid + R[1] * s * (w / 2 - 0.7), h, 1.4, L); if (road) floor.rect(GROUND.ZEBRA, x + f[0] * 6.4, y + 0.19, z + f[1] * 6.4, h + PI / 2, 2.6, w - 3);
      const lots = Array.from({ length: 12 }, () => ({ kind: 'lot', w: 4 + r() * 6, h: gin ? 20 + r() * 16 : 12 + r() * 20, d: 9, use: 's' })); for (const s of [-1, 1]) yield* lay(P, m.off + 1, L, s, lots, { town: m.town, looks: gin ? ['tile', 'bank', 'slot', 'milk', 'piers'] : m.town === 'denki' ? ['grey', 'tile', 'floors', 'grey', 'concrete'] : ['concrete', 'tile', 'flats', 'punched'], off: 0.15, depth: 9, margin: 1.5, low: 10, high: 38, max: 10, boards: 0, mouths: 0, lift: 0.1, quality: q === 'high' ? 'mid' : 'low', haze: 0.2 });
      { const ew = Math.min(24, w + 14), ed = 13; let k = 0; for (; k < 5; k++) { const e = L + 1 + ed / 2 + k * 3; if (clearOfRoads(x + f[0] * e, z + f[1] * e, ew, ed, h + PI, 2) && fits(x + f[0] * e, z + f[1] * e, ew, ed, h + PI, 0)) break; } if (k < 5) { const e = L + 1 + k * 3, face = h + PI, X = x + f[0] * e, Z = z + f[1] * e, b = lotHouse({ shops: gin ? null : let_(m.town, ew, X, Z), w: ew, h: gin ? 40 : 34, d: ed, look: gin ? 'fins' : 'floors', town: m.town, seed: seed++, quality: q === 'high' ? 'mid' : 'low', board: m.town === 'denki' ? 1 : 0 }); claim(X + f[0] * ed / 2, Z + f[1] * ed / 2, ew, ed, face, 0); for (const p of b.parts) put(p, X, y + 0.1, Z, face); shine(glowOf(b.pools), X, y + 0.1, Z, face, ew, { haze: 0.5 }); houses++; } } // the house that closes the view
      for (let s = m.off + 7, i = 0; s < L - 3; s += gin ? 15 : 9, i++) { const side = i % 2 ? 1 : -1, u = side * (w / 2 - 0.45), X = x + f[0] * s + R[0] * u, Z = z + f[1] * s + R[1] * u; if (gin) items.push({ kind: 'lampTown', x: X, z: Z, y: y + 0.18, h: heading(h + side * PI / 2 + PI), H: 4.4 }); else items.push({ kind: ['vending', 'pole', 'flag', 'crates', 'bin', 'pole'][i % 6], x: X, z: Z, y: y + 0.18, h: heading(h - side * PI / 2), style: i % 3, cans: 1 }); }
      if (!lean) people(x + f[0] * mid, z + f[1] * mid, L / 2 + 4, { lanes: [-0.22, 0.24].map((u) => { const a = m.off + 2; return [[x + f[0] * a + R[0] * u * w, z + f[1] * a + R[1] * u * w], [x + f[0] * (L - 2) + R[0] * u * w, z + f[1] * (L - 2) + R[1] * u * w]]; }), count: gin ? 8 : 14, seed: seed, y: y + 0.18 }, 90);
      yield;
    }
  }
  void lin; return { lay, streets, lanes, get houses() { return houses; } };
}
