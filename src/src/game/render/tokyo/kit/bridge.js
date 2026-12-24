// The harbour suspension bridge: two white H towers, twin main cables, hangers, a two level truss under the road, lamps along the
// cables. It runs along x, the middle of the span over the origin, water at y = 0. The road itself can be left to the road builder.
import { finish } from '../../batch.js';
import { Beams, Solids, Lamps, part, rgb, mix, clamp } from './marks-lib.js';

const WHITE = [0.74, 0.78, 0.8], STEEL = [0.5, 0.53, 0.55], CON = [0.24, 0.24, 0.25];

/**
 * span: tower to tower. side: from a tower to the anchorage. deckY: road height at the middle. camber: how much lower the road is at the ends.
 * width: between the two trusses (the road is a little narrower). towerH: top of the towers. roadway: false leaves the road surface out, posts: false the lamp posts.
 * Returns deckAt(x), the road height, and cableAt(x), the cable height, so that others can hang things on it.
 */
export const makeBridge = (o) => finish(bridgeSteps(o));
export function* bridgeSteps({ span = 570, side = span * 0.2, deckY = 50, camber = 6, width = 29, towerH = deckY + span * 0.132, truss = 8.6, roadway = true, posts = true, lamp = '#f2fff4', light = 1, quality = 'high', lod = true, haze = 0.42, deck = null, hang = [false, false] } = {}) { // deck(x): the height of a road that is already there, in place of deckY and camber. hang: [the -x end, the +x end]: true where a road runs below, so the anchorage is a slab under the deck and not a block down to the ground
  const half = span / 2, end = half + side, Z = width / 2;
  const deckAt = deck || ((x) => deckY - camber * (x / end) ** 2);
  const topY = towerH - 2.6, low = deckY + 4.2, sagK = (topY - low) / (half * half);
  const cableAt = (x) => { const a = Math.abs(x); if (a <= half) return low + sagK * a * a; const t = (a - half) / side, y1 = deckAt(end) + 1.5; return mix(topY, y1, t) - 4 * side * side * sagK * 0.55 * t * (1 - t); };
  const lean = (y) => Z + 1.9 + (towerH - y) * 0.018;            // the legs stand a little apart at the foot
  const bay = span / Math.max(8, Math.round(span / 12));

  function steel(q) {
    const B = new Beams(), fat = q === 1 ? 1.8 : 1;
    const N = Math.round(end / bay), step = q === 1 ? 3 : 1, lampC = rgb(lamp);
    const F = (x) => 0.2 + 0.5 * Math.exp(-(((Math.abs(x) - half) / 40) ** 2));
    for (const s of [-1, 1]) {
      const z = s * Z, cz = (x) => s * mix(Z + 0.9, lean(topY), clamp(1 - Math.abs(Math.abs(x) - half) / 60, 0, 1) ** 2);
      const m = q === 1 ? bay : bay / 2;                             // cable: short straight pieces
      for (let x = -end; x < end - 0.01; x += m) { const b = Math.min(end, x + m); B.add([x, cableAt(x), cz(x)], [b, cableAt(b), cz(b)], 0.72, WHITE, { flood: 0.3 + F(x) }); }
      for (let i = -N; i <= N; i += 1) {
        const x = i * bay, c = cableAt(x), d = deckAt(x); if (Math.abs(x) > end - 4 || c - d < 2) continue; if (Math.abs(Math.abs(x) - half) < 5) continue;
        if (q > 1) for (const k of q === 3 ? [-0.35, 0.35] : [0]) B.add([x + k, d, z], [x + k, c, cz(x)], 0.09, STEEL, { flood: 0.5 });
        else if (i % 2 === 0) B.add([x, d, z], [x, c, cz(x)], 0.3, STEEL, { flood: 0.4 });
      }
      // the stiffening truss: uprights and a zigzag, a rail above
      for (let i = -N; i < N; i += step) {
        const x = i * bay, b = Math.min(end, x + bay * step), mx = (x + b) / 2, d = deckAt(x), e = deckAt(b), dm = deckAt(mx), f = 0.24 + 0.55 * F(x) + (i % 4 === 0 ? 0.22 : 0);
        B.add([x, d - 0.5, z], [b, e - 0.5, z], 0.95, WHITE, { d: 1.1, flood: f }); B.add([x, d - truss, z], [b, e - truss, z], 0.85, WHITE, { d: 1, flood: f * 1.7 });
        B.add([x, d - truss, z], [mx, dm - 0.5, z], 0.55, WHITE, { flood: f }); B.add([mx, dm - 0.5, z], [b, e - truss, z], 0.55, WHITE, { flood: f });
        if (q === 1) continue;
        B.add([x, d - truss, z], [x, d - 0.5, z], 0.5, WHITE, { flood: f }); B.add([mx, dm - truss, z], [mx, dm - 0.5, z], 0.36, WHITE, { flood: f });
        B.add([x, d + 1.35, z + s * 0.5], [b, e + 1.35, z + s * 0.5], 0.12, WHITE, { flood: 0.7 });
        if (q === 3) { B.add([x, d + 0.95, z + s * 0.5], [b, e + 0.95, z + s * 0.5], 0.07, WHITE, { flood: 0.7 }); for (let k = 0; k < 6; k++) { const px = x + (k * bay) / 6; B.add([px, deckAt(px), z + s * 0.5], [px, deckAt(px) + 1.35, z + s * 0.5], 0.08, WHITE, { flood: 0.7 }); } }
        if (s > 0) { // across, once
          B.add([x, d - truss, -Z], [x, d - truss, Z], 0.6, STEEL, { flood: 0.5 }); B.add([x, d - 1, -Z], [x, d - 1, Z], 0.5, STEEL, { d: 1.2, flood: 0.35 });
          if (q === 3) { B.add([x, d - truss, -Z], [b, e - truss, Z], 0.3, STEEL, { flood: 0.4 }); B.add([x, d - truss, Z], [b, e - truss, -Z], 0.3, STEEL, { flood: 0.4 }); }
        }
      }
    }
    if (posts && q > 1) for (let i = -Math.floor(N / 3) * 3; i <= N; i += 3) for (const s of [-1, 1]) { const x = i * bay, d = deckAt(x), z = s * (Z - 0.3); if (Math.abs(x) > end - 4) continue; B.add([x, d, z], [x, d + 8.4, z], 0.16, STEEL, { flood: 0.5 }); B.add([x, d + 8.4, z], [x, d + 9.2, z - s * 2.2], 0.12, STEEL, { flood: 0.5 }); B.add([x, d + 9.2, z - s * 2.2], [x, d + 9.25, z - s * 3.3], 0.3, [1, 0.9, 0.72], { d: 0.1, glow: 3 * light }); }
    // tubes of light: a thin line under the parapet, and the lower deck's strip lamps
    for (let i = -N; i < N; i++) { const x = i * bay, b = x + bay; for (const s of [-1, 1]) { if (q > 1) B.add([x + 1.2, deckAt(x) - 1.5, s * (Z - 1.5)], [b - 1.2, deckAt(b) - 1.5, s * (Z - 1.5)], 0.14, [1, 0.86, 0.62], { glow: 1.5 * light }); } }
    return B;
  }

  function mass(q) {
    const S = new Solids(), oct = (x, z, w, d, k = 0.28) => { const a = w / 2, b = d / 2, c = Math.min(a, b) * k * 2; return [[x - a + c, z + b], [x + a - c, z + b], [x + a, z + b - c], [x + a, z - b + c], [x + a - c, z - b], [x - a + c, z - b], [x - a, z - b + c], [x - a, z + b - c]]; };
    const top = towerH, beamsAt = [[deckAt(half) - truss - 6.5, 5.5], [top - 7.5, 6.6]];
    for (const e of [-1, 1]) {
      const X = e * half, N = q === 1 ? 5 : 12, y0 = 7;
      const Fl = (y) => { const d = deckAt(half); return y < d ? 0.2 + 0.85 * Math.exp(-(y - y0) / 13) : 0.24 + 0.95 * Math.exp(-(y - d) / 20); };
      for (const s of [-1, 1]) {
        const o = (y) => oct(X, s * lean(y), mix(7.6, 5.4, (y - y0) / (top - y0)), mix(5.2, 4.2, (y - y0) / (top - y0)));
        const ys = []; for (let i = 0; i <= N; i++) ys.push(mix(y0, top, i / N)); ys.push(deckAt(half) - 0.01, deckAt(half) + 0.01); ys.sort((a, b) => a - b);
        for (let i = 0; i < ys.length - 1; i++) S.wall(o(ys[i]), ys[i], o(ys[i + 1]), ys[i + 1], WHITE, [Fl(ys[i] + 0.02), Fl(ys[i] + 0.02), Fl(ys[i + 1] - 0.02), Fl(ys[i + 1] - 0.02)]);
        S.cap(o(top), top, WHITE, 0.4); S.wall(oct(X, s * lean(top), 4.4, 3.2), top, oct(X, s * lean(top), 3.4, 2.4), top + 2.2, WHITE, 0.6); S.cap(oct(X, s * lean(top), 3.4, 2.4), top + 2.2, WHITE, 0.4);
      }
      for (const [y, h] of beamsAt) { // cross beams with deep haunches: the soft shouldered H
        const zi = lean(y + h / 2) - 2, d = 4.4, P = [[-zi, -h * 0.5 - 4.2], [-zi + 4.6, -h * 0.5], [zi - 4.6, -h * 0.5], [zi, -h * 0.5 - 4.2]], f = Fl(Math.max(8, y - 6)) * 1.1;
        for (let k = 0; k < 3; k++) { const [a, b] = [P[k], P[k + 1]]; for (const s of [-1, 1]) { const g = (z, yy) => [X + (s * d) / 2, y + yy, z]; if (s > 0) S.quad(g(b[0], b[1]), g(a[0], a[1]), g(a[0], h * 0.5), g(b[0], h * 0.5), WHITE, f); else S.quad(g(a[0], a[1]), g(b[0], b[1]), g(b[0], h * 0.5), g(a[0], h * 0.5), WHITE, f); } S.quad([X - d / 2, y + a[1], a[0]], [X + d / 2, y + a[1], a[0]], [X + d / 2, y + b[1], b[0]], [X - d / 2, y + b[1], b[0]], WHITE, f * 1.25); }
        S.quad([X - d / 2, y + h / 2, zi], [X + d / 2, y + h / 2, zi], [X + d / 2, y + h / 2, -zi], [X - d / 2, y + h / 2, -zi], WHITE, f * 0.6);
      }
      // the foot: a great block in the water with rubber fenders
      const pw = 24, pd = width + 26; S.wall(oct(X, 0, pw, pd, 0.35), -3, oct(X, 0, pw, pd, 0.35), 5.2, CON, 0.42); S.cap(oct(X, 0, pw, pd, 0.35), 5.2, CON, 0.6); S.wall(oct(X, 0, pw - 7, pd - 8, 0.35), 5.2, oct(X, 0, pw - 8, pd - 9, 0.35), 7, CON, 0.8); S.cap(oct(X, 0, pw - 8, pd - 9, 0.35), 7, CON, 0.9);
      if (q > 1) for (const s of [-1, 1]) for (let k = -3; k <= 3; k++) S.box(X + s * (pw / 2 + 0.3), 2, (k * pd) / 9, 0.7, 4.4, 1.6, [0.03, 0.03, 0.035], 0.2);
      // anchorage: where the cables go to ground
      const ax = e * (end + 13), ay = deck ? Math.min(deckAt(e * end), deckAt(e * (end + 14)), deckAt(e * (end + 28))) - 2.4 : deckAt(end); if (hang[e < 0 ? 0 : 1]) S.cap(rectO(ax, 28, width + 8), ay - truss + 1.4, CON, 0.5, false); else S.wall(rectO(ax, 34, width + 10), -3, rectO(ax, 28, width + 8), ay - truss - 1, CON, [0.4, 0.4, 0.14, 0.14]); S.wall(rectO(ax, 28, width + 8), ay - truss + (hang[e < 0 ? 0 : 1] ? 1.4 : -1), rectO(ax, 28, width + 8), ay - 0.9, CON, 0.3); S.cap(rectO(ax, 28, width + 8), ay - 0.9, CON, 0.4);
      for (const s of [-1, 1]) S.box(e * (end + 4), deckAt(e * end) + 0.6, s * (Z + 0.9), 9, 3, 3.4, CON, 0.7, { rz: e * -0.18 });
    }
    // the decks
    const n = Math.max(8, Math.round((2 * end) / (q === 1 ? 60 : 24)));
    for (let i = 0; i < n; i++) {
      const a = mix(-end, end, i / n), b = mix(-end, end, (i + 1) / n), ya = deckAt(a), yb = deckAt(b), sl = [0.055, 0.057, 0.063], zz = Z - 0.6, bot = truss - 0.4;
      if (roadway) S.quad([a, ya, zz], [b, yb, zz], [b, yb, -zz], [a, ya, -zz], sl, 0.3);
      S.quad([a, ya - 0.55, -zz], [b, yb - 0.55, -zz], [b, yb - 0.55, zz], [a, ya - 0.55, zz], STEEL, 0.3);
      S.quad([a, ya - bot, zz], [b, yb - bot, zz], [b, yb - bot, -zz], [a, ya - bot, -zz], [0.12, 0.12, 0.13], 0.9); S.quad([a, ya - bot - 0.4, -zz], [b, yb - bot - 0.4, -zz], [b, yb - bot - 0.4, zz], [a, ya - bot - 0.4, zz], STEEL, 0.22);
      for (const s of [-1, 1]) { const z = s * (Z - 0.5), p = [[a, ya - 0.5, z], [b, yb - 0.5, z], [b, yb + 0.55, z], [a, ya + 0.55, z]]; if (s > 0) S.quad(...p, WHITE, 0.24); else S.quad(p[1], p[0], p[3], p[2], WHITE, 0.24); if (s > 0) S.quad(p[1], p[0], p[3], p[2], WHITE, 0.3); else S.quad(...p, WHITE, 0.3); }
    }
    return S;
  }
  const rectO = (x, w, d) => [[x - w / 2, d / 2], [x + w / 2, d / 2], [x + w / 2, -d / 2], [x - w / 2, -d / 2]];

  function lamps(q) {
    const L = new Lamps(), c = rgb(lamp), k = (s) => c.map((v) => v * s), N = Math.floor((end - 5) / bay), red = [2.4, 0.08, 0.05];
    for (let i = -N; i <= N; i += q === 1 ? 2 : 1) for (const s of [-1, 1]) { const x = i * bay, y = cableAt(x); L.add(x, y + 0.75, s * mix(Z + 0.9, lean(topY), clamp(1 - Math.abs(Math.abs(x) - half) / 60, 0, 1) ** 2), q === 1 ? 9 : 4.6, k(q === 1 ? 2.6 : 1.3)); }
    for (const e of [-1, 1]) { for (const s of [-1, 1]) { L.add(e * half, towerH + 3, s * lean(towerH), 7, red, e > 0 ? 0.5 : 0.01); if (q > 1) for (const o of [-6, 6]) L.add(e * half + o, deckAt(half) + 1.6, s * (Z + 1.6), 5, k(1.6)); } L.add(e * half, deckY + (towerH - deckY) * 0.35, 0, 130, k(q === 1 ? 0.13 : 0.06)); L.add(e * half, 12, 0, 80, k(0.05)); L.add(e * half, 7.6, Z + 9, 5, [0.3, 1.6, 0.7], 0.3); }
    if (q > 1 && posts) for (let i = -N; i <= N; i += 3) for (const s of [-1, 1]) L.add(i * bay, deckAt(i * bay) + 9.1, s * (Z - 3), 4.4, [1.5, 1.32, 1.05]); // the road lamps
    if (q > 1) for (let i = -N; i <= N; i++) for (const s of [-1, 1]) L.add((i + 0.5) * bay, deckAt(i * bay) - 1.7, s * (Z - 1.5), 2.6, [0.75, 0.56, 0.32]); // the lower deck's lamps, seen through the truss
    return L;
  }

  const m = { haze, flood: [1.6 * light, 1.62 * light, 1.6 * light], floodDir: [0.35, -0.7, 0.6] }, mf = { ...m, flood: [2.7 * light, 2.75 * light, 2.7 * light] }, soft = quality === 'low', top = quality === 'high' ? 3 : quality === 'mid' ? 2 : 1;
  const level = function* (q) { const a = steel(q); yield; const l = [a.mesh({ ...(q === 1 ? mf : m), ribbon: q === 1, soft })]; yield; l.push(mass(q).mesh({ ...(q === 1 ? mf : m), grime: 0.35 })); yield; l.push(lamps(q).mesh({ haze, gain: light })); yield; return l; }, levels = [];
  const at = [[0, 3], [half + 420, 2], [half + 1100, 1]].filter(([, q]) => q <= top).map(([d, q], i) => [i ? d : 0, q]);
  for (const [d, q] of lod ? at : at.slice(0, 1)) levels.push([d, yield* level(q)]);
  return part('harbour-bridge', [], { levels, extra: { deckAt, cableAt, length: end * 2, width, towerX: half } });
}
