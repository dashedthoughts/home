// What stands over and round the streets: railways, expressways, crossings, corner buildings, the parking area, the Tower.
// Every entry says how it was found: map = OpenStreetMap, aerial = measured on the aerial photograph (to about a metre), known = published figures or
// general knowledge of the place, est = worked out from the layer number in the map. No height of a deck is in the map itself: all are known or est.
import { box as fit, inside } from './osm.mjs';

/** guide lines along which to gather the railway: every track that runs within `reach` metres of the guide becomes one strip */
const RAIL = {
  shibuya: [
    { id: 'loop line', via: [[92, -290], [86, -120], [66, 0], [80, 40]], reach: 26, y: 6.2, under: 4.6, how: 'known', kind: 'steel girders on brick and concrete walls' },
    { id: 'subway in the air', via: [[-12, 98], [83, 73], [174, 48], [255, 22]], reach: 9, y: 11, under: 9, how: 'est', kind: 'steel arch hall over the road, then a viaduct' },
  ],
  kabukicho: [{ id: 'main line', via: [[-195, -330], [-172, -150], [-152, -30], [-142, 22], [-120, 170]], reach: 40, y: 6, under: 4.7, how: 'known', kind: 'low steel girders, eight tracks deep, tiled walls below' }],
  akihabara: [
    { id: 'high line', via: [[-314, -39], [-278, -34], [-14, -7], [60, 1], [162, 11], [295, 24]], reach: 8, y: 13.5, under: 11, how: 'est', kind: 'steel truss and girder bridge over the avenue, high enough for a second line under it' },
    { id: 'loop line', via: [[205, -333], [181, -125], [169, 0], [157, 100], [130, 260]], reach: 40, y: 7, under: 4.8, how: 'est', kind: 'concrete viaduct with shops below' },
    { id: 'canal line', via: [[-238, 20], [-209, 44], [-130, 104], [-60, 165], [-21, 220]], reach: 14, y: 6.5, under: 4.5, how: 'est', kind: 'red brick arches beside the canal' },
  ],
  ginza: [{ id: 'main line', via: [[-95, -465], [-180, -385], [-240, -335], [-300, -280]], reach: 34, y: 7, under: 4.8, how: 'est', kind: 'brick arches and concrete, restaurants below' }],
  hamazaki: [
    { id: 'main line', via: [[-210, -400], [-262, -170], [-313, -10], [-352, 120], [-392, 215]], reach: 45, y: 5, under: 0, how: 'est', kind: 'tracks on a low bank' },
    { id: 'monorail', via: [[-303, -345], [-311, -235], [-308, -208]], reach: 6, y: 14, under: 11, how: 'est', kind: 'one concrete beam each way on T posts' },
    { id: 'rubber wheel line', via: [[148, -376], [94, -15], [47, 45], [-60, 330]], reach: 14, y: 15, under: 12, how: 'est', kind: 'slim concrete deck on single posts' },
  ],
};
const DECK = { shibuya: { 3: 15 }, tower: { 2: 11 }, hamazaki: { 1: 6, 2: 11, 3: 17, 4: 23 }, daikoku: { 1: 6, 2: 8, 3: 13, 4: 19, 5: 25 } }; // road surface above the ground by layer, est
const REACH = { shibuya: 330, tower: 640, hamazaki: 340, daikoku: 330 };

export function extras(id, M, place, { simplify, dist, num, r1, layer }) {
  const [ox, oz] = place.origin, out = {}, rel = (p) => p.map(([x, z]) => [r1(x - ox), r1(z - oz)]), flat = (p, t = 1) => simplify(rel(p), t).flat().map((v) => Math.round(v));
  const R = REACH[id] || 330, clip = (p) => { const runs = []; let run = []; for (const q of rel(p)) { if (Math.hypot(...q) < R) run.push(q); else { if (run.length > 1) runs.push(run); run = []; } } if (run.length > 1) runs.push(run); return runs; };

  if (RAIL[id]) out.rail = RAIL[id].map((g) => {
    const p = [], ws = [], ns = []; for (let i = 1; i < g.via.length; i++) { const a = g.via[i - 1], b = g.via[i], L = dist(a, b), n = Math.max(1, Math.round(L / 40)); for (let k = i === 1 ? 0 : 1; k <= n; k++) p.push([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n, (b[0] - a[0]) / L, (b[1] - a[1]) / L]); }
    const mid = p.map(([x0, z0, ux, uz]) => { const x = x0 + ox, z = z0 + oz, hits = []; for (const w of M.ways) if (/^(rail|subway|light_rail|monorail)$/.test(w.t.railway || '') && layer(w.t) >= (w.t.railway === 'rail' ? 0 : 1) && w.t.tunnel !== 'yes') for (let i = 1; i < w.p.length; i++) { const a = w.p[i - 1], b = w.p[i], sa = (a[0] - x) * ux + (a[1] - z) * uz, sb = (b[0] - x) * ux + (b[1] - z) * uz; if (sa * sb > 0 || sa === sb) continue; const t = sa / (sa - sb), o = (a[0] + (b[0] - a[0]) * t - x) * -uz + (a[1] + (b[1] - a[1]) * t - z) * ux; if (Math.abs(o) < g.reach) hits.push(o); }
      if (!hits.length) return null; const lo = Math.min(...hits), hi = Math.max(...hits); ws.push(hi - lo + 4); ns.push(new Set(hits.map((v) => Math.round(v / 1.6))).size); return [x0 - uz * (lo + hi) / 2, z0 + ux * (lo + hi) / 2]; }).filter(Boolean);
    const md = (a) => [...a].sort((x, y) => x - y)[a.length >> 1]; return { id: g.id, y: g.y, under: g.under, w: r1(md(ws)), tracks: md(ns), how: g.how, kind: g.kind, line: simplify(mid.map((q) => q.map(r1)), 1.5).flat().map(Math.round) };
  });
  if (DECK[id]) {
    out.deck = []; for (const w of M.ways) if (/^(motorway|motorway_link|trunk_link)$/.test(w.t.highway || '') && layer(w.t) > 0 && w.t.highway !== 'construction') { const slip = /_link/.test(w.t.highway), n = num(w.t.lanes) || (slip ? 1 : 2); for (const run of clip(w.p)) { let L = 0; for (let i = 1; i < run.length; i++) L += dist(run[i - 1], run[i]); if (L > 25) out.deck.push({ y: DECK[id][layer(w.t)] ?? layer(w.t) * 6, n, w: slip && n === 1 ? 6.5 : r1(n * 3.4 + 2.2), line: simplify(run, 2).flat().map(Math.round) }); } }
  }

  if (id === 'shibuya') {
    out.scramble = {
      how: 'aerial', // kerb to kerb, clockwise from the north kerb of Dogenzaka
      kerb: [-30, -13, -21, -19, -15, -20, -10, -13, 0, -15, 4, -17, 6, -25, 20, -24, 19, -12, 20, -7, 28, -4, 26, 11, 18, 11, 9, 14, 9, 22, -2, 21, -14, 19, -15, 12, -20, 11, -28, 12],
      // five and only five: one on each arm and ONE long diagonal. ax, az, bx, bz the way people walk; wide across the walk; bar = heading of the painted bars
      zebras: [
        { id: 'west', a: [-25, -13], b: [-26, 11], wide: 8, bar: 98 }, { id: 'north', a: [4, -20], b: [19, -18], wide: 9.5, bar: 10 },
        { id: 'east', a: [24, -6], b: [22, 11], wide: 8, bar: 97 }, { id: 'south', a: [-15, 15], b: [9, 20], wide: 6.5, bar: 10 },
        { id: 'diagonal', a: [-4.5, -13], b: [12.5, 11.5], wide: 9.5, bar: 66 },
      ],
      pitch: 0.95,
    };
    out.corners = corner([[-12, -42, 'round glass front, screen two thirds of the way up'], [-56, -34, 'white slab, boards on the roof'], [-48, 28, 'narrow wedge with a stack of eight boards'], [38, -40, 'long thin block between the street and the tracks'], [59, 31, 'the station, low'], [-126, -9, 'silver drum on the prow of the block where the two streets fork', 42]]);
  }
  if (id === 'ginza') out.corners = corner([[-2, -46, 'north: curved stone front with a clock tower on the corner'], [54, -21, 'east: a department store in plain stone'], [-7, 42, 'south: a folded white metal screen over glass'], [-34, 4, 'west: a round glass drum with a ring of light on top, taken down in 2023']]);
  if (id === 'kabukicho') {
    out.zebras = [{ id: 'across the avenue, long way', a: [-19, 3], b: [5, -10], wide: 9 }, { id: 'across the avenue', a: [-6, -17], b: [-1, 9], wide: 8 }, { id: 'west', a: [-51, -31], b: [-55, 1], wide: 6 }];
    // the map draws the whole block as one outline (11 by 78 metres, 18 off the railway), so the alley inside it is set down from general knowledge
    out.alley = { how: 'known', len: 75, w: [1.7, 2.3], lots: { w: [1.8, 3.2], d: [3, 5], h: [5.2, 7], floors: 2 }, eaves: 2.3, oversail: 0.4, line: [-172, 73, -164, 13] };
  }
  if (id === 'tower') {
    const b = M.rels.find((r) => r.tags?.man_made === 'tower');
    out.tower = { how: 'known', high: 333, decks: [150, 250], feet: 88, ground: 18, hall: { w: 60, d: 40, h: 21 }, seen: !!b };
  }
  if (id === 'daikoku') {
    out.lots = M.ways.filter((w) => w.t.amenity === 'parking' && w.p.length > 3).map((w) => flat(w.p.map((q) => q), 2)).filter((p) => Math.hypot(p[0], p[1]) < 330);
    out.aisles = M.ways.filter((w) => w.t.highway === 'service').flatMap((w) => clip(w.p).map((r) => simplify(r, 1.5).flat().map(Math.round))).filter((l) => Math.hypot(l[0], l[1]) < 170);
    out.blocks = M.builds.filter((B) => Math.hypot(B.c[0] - ox, B.c[1] - oz) < 300).map((B) => { const b = fit(B.p); return [Math.round(b.x - ox), Math.round(b.z - oz), Math.round(b.w), Math.round(b.d), Math.round(B.h), Math.round(b.h)]; });
  }
  return out;

  function corner(list) { return list.map(([x, z, note, known]) => { const p = [x + ox, z + oz]; let best = null, bd = 1e9; for (const B of M.builds) { if (B.A < 250) continue; const d = inside(B.p, ...p) ? 0 : dist(B.c, p); if (d < bd) { bd = d; best = B; } } const b = fit(best.p); return { x: r1(b.x - ox), z: r1(b.z - oz), w: r1(b.w), d: r1(b.d), h: known || Math.round(best.h), turn: Math.round(b.h), src: known ? 2 : best.src, note }; }); }
}
