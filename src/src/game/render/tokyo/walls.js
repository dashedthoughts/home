// THE WALLS: street walls laid from surveyed lots (lots.js), in their real order, each its own width, height and age. The ground
// floor of a lot is one or two shops set down as instances (the yard draws near ones in full), everything above it is one light mesh
// of its own (kit/lotwall.js), and every opening the survey knows of is a side street with walls, signs and an end to it.
//   const walls = createWalls({ yard, parts, shine, glowOf, claim, fits, clearOfRoads, inWater, floor, items, people, q, HI, r, lean });
//   yield* walls.row(P, s0, s1, side, lots, { off, lift, shops, look, ... })    P: a road's own frame. lots: one side of street(...), or several joined
//   walls.set(L, x, y, z, face, shops)     one building anywhere, face looking along `face`
//   walls.unit(name)                       a ground floor, made once, with no name on it: set() and front() write one over each, never the same twice in a look (kit/names.js)
import { Kit, KIND, rng } from './kit/signbase.js';
import { makeShop, shopInto, board, bits } from './kit/fronts.js';
import { signAtlas } from './kit/signs.js';
import { createNames } from './kit/names.js';
import { makeUnit } from './kit/units.js';
import { lotWall, slot } from './kit/lotwall.js';
import { spread } from './kit/signs.js';
import { GROUND } from './floor.js';
import { heading } from './kit/clutter.js';

const PI = Math.PI, sin = Math.sin, cos = Math.cos;
/** the ground floors there are: how wide they are drawn, and how far they may be stretched */
const UNIT = {
  ramen: { shop: 'ramen', w: 5.4 }, izakaya: { shop: 'izakaya', w: 5 }, tavern: { shop: 'izakaya', w: 8, seed: 5 }, bar: { shop: 'bar', w: 5.2, seed: 3 }, shutter: { shop: 'shutter', w: 5, seed: 2 }, shut: { shop: 'shutter', w: 3, seed: 9 }, drug: { shop: 'drug', w: 7.4 }, konbini: { shop: 'konbini', w: 9 }, flower: { shop: 'flower', w: 5.6 }, arcade: { shop: 'arcade', w: 9, seed: 2 },
  vitrine: { unit: 'vitrine', w: 10, seed: 2, kind: 1 }, window: { unit: 'vitrine', w: 6.4, seed: 7, kind: 0 }, salon: { unit: 'vitrine', w: 7.6, seed: 5, kind: 2 }, cafe: { unit: 'cafe', w: 5.4, seed: 3 }, bistro: { unit: 'cafe', w: 4.4, seed: 8 }, lobby: { unit: 'lobby', w: 7.6, seed: 2 }, soba: { shop: 'soba', w: 4.6, seed: 3 }, ticket: { shop: 'ticket', w: 3.4, seed: 2 }, karaoke: { shop: 'karaoke', w: 6.4, seed: 4 }, hotel: { shop: 'hotel', w: 4.8, seed: 6 }, parking: { shop: 'parking', w: 5.4, seed: 7 },
  closet0: { unit: 'closet', w: 3.5, kind: 0, seed: 3 }, closet1: { unit: 'closet', w: 4, kind: 1, seed: 9 }, closet2: { unit: 'closet', w: 3.2, kind: 2, seed: 12 }, stairs: { unit: 'stairs', w: 1.8, seed: 4 }, home: { unit: 'home', w: 6, seed: 2 }, home2: { unit: 'home', w: 5, seed: 5 },
  stall0: { unit: 'stall', w: 2.6, kind: 0, seed: 1 }, stall1: { unit: 'stall', w: 2.4, kind: 1, seed: 2 }, stall2: { unit: 'stall', w: 3, kind: 2, seed: 3 }, stall3: { unit: 'stall', w: 2.7, kind: 3, seed: 4 }, stall4: { unit: 'stall', w: 2.3, kind: 4, seed: 6 }, stall5: { unit: 'stall', w: 2.5, kind: 1, seed: 12 }, stall6: { unit: 'stall', w: 2.9, kind: 3, seed: 19 },
};
const FLAT = { shutter: 1, shut: 1, ticket: 1, hotel: 1, parking: 1 }; // drawn into the house itself, not set down as a model
const TALL = { vitrine: 1, window: 1, salon: 1 };

const LOUD = { konbini: 120, drug: 60, arcade: 95, flower: 90, karaoke: 95, parking: 90, hotel: 70, ticket: 70, salon: 26, vitrine: 26, window: 26, cafe: 24, bistro: 24, lobby: 30, closet0: 9, closet1: 9, closet2: 9, home: 0, home2: 0 }, SAME = (n) => UNIT[n]?.shop || n; // metres before the same front may come again
export function createWalls(c) {
  const back = rng(41); // the side streets roll their own dice, the same ones every time
  const { yard, parts, shine, glowOf, claim, fits, clearOfRoads, inWater, floor, items, people, HI, r, lean } = c, made = (spread.clear(), new Map()), seen = [], strollers = [], o = {}, stats = { lots: 0, shops: 0, streets: 0, ends: 0, slots: 0 }; let rowId = 5000, seed = 1; const names = createNames();
  function unit(name) { if (made.has(name)) return made.get(name); const U = UNIT[name], f = (quality) => (U.shop ? makeShop({ ...U, quality, plain: true }) : makeUnit({ ...U, quality })), hi = f(HI), lo = f('low'), k = yard.kind(hi, lo, { ...hi.size, w: U.w }, true); k.glow = glowOf(hi.pools); made.set(name, k); return k; }
  const sum = (list) => { const g = { low: [0, 0, 0], all: [0, 0, 0], best: [] }; for (const [e, dx] of list) { for (let i = 0; i < 3; i++) { g.low[i] += e.low[i]; g.all[i] += e.all[i]; } for (const p of e.best) g.best.push(dx ? { ...p, x: p.x + dx } : p); } g.best = g.best.sort((a, b) => b.strength - a.strength).slice(0, 5); return g; };
  /** which shops fill a front this wide. pool: names, likeliest first come out most */
  function fill(w, pool, stair, x = 1e9, z = 1e9) {
    const near = (n) => { const L = LOUD[n] ?? 34, k = SAME(n); let bad = 0; if (L) for (const e of seen) if (e[0] === k) { const d = Math.hypot(e[1] - x, e[2] - z); if (d < 17 && L > 10) return 2.4; if (d < L) bad = 0.9; } return bad; }; // the same shop twice in one look gives the trick away
    const out = [], pick = () => pool[Math.min(pool.length - 1, (r() * pool.length) | 0)]; let left = w;
    if (stair && w > 5.4) { out.push(['stairs', Math.min(2, 1.7 + r() * 0.2)]); left -= out[0][1]; }
    const first = []; let tall = null;
    while (left > 0.4) { let best = null; for (let i = 0; i < 14; i++) { const n = pick(), U = UNIT[n]; if (!U || (tall !== null && !!TALL[n] !== tall)) continue; const k = Math.max(1, Math.round(left / U.w)), each = left / k, bad = Math.abs(Math.log(each / U.w)) + (first.some((e) => e[0] === n) ? 0.5 : 0) + near(n); if (!best || bad < best.bad) best = { n, bad, w: k > 1 && left - U.w > 2.6 ? U.w : left }; } if (!best) break; tall = !!TALL[best.n]; const wide = Math.min(best.w, UNIT[best.n].w * 1.45); if (left - wide < 2.2) { first.push([best.n, left]); left = 0; } else { first.push([best.n, wide]); left -= wide; } }
    for (const e of first) if (x < 1e8) seen.push([SAME(e[0]), x, z]);
    if (tall) return first; return r() < 0.5 ? [...out, ...first] : [...first, ...out];
  }
  /** the name over a shop between u0 and u1 on the kit's front, x, z: where in the city */
  function name(k, n, u0, u1, x, z) {
    const U = UNIT[n]; bits.ready(); if (U.shop) return board(k, U.shop, u0, u1, names.shop(U.shop, x, z), { cloth: ['izakaya', 'shutter', 'flower'].includes(n) || (n !== 'konbini' && n !== 'hotel' && n !== 'parking' && n !== 'bar' && r() < 0.3) ? (r() * 8) | 0 : null });
    if (U.unit === 'closet') { const s = names.sign({ shape: 'h' }, x, z, r), w = Math.min(1.5, (u1 - u0) * 0.42), h = w / s.aspect, c = (u0 + u1) / 2; k.box(c, 3.16, 0.1, w + 0.08, h + 0.08, 0.1, [0.05, 0.05, 0.05], { skip: 'bf' }); k.panel(c, 3.16, 0.156, w, h, [1, 1, 1], { kind: KIND.SIGN, uv: signAtlas().uv[s.key], gain: s.dark ? 1.7 : 0.9 }); }
  }
  /** a run of ground floors standing on their own, no wall above: list = [[name, width], ...] from u0 to the right */
  function front(list, x, y, z, face, u0) { const k = new Kit(HI); let u = u0; for (const [n, w] of list) { const m = u + w / 2; if (FLAT[n]) shopInto(k, UNIT[n].shop, u, u + w, u + 40); else { const K = unit(n); yard.put(K, x - cos(face) * m, y, z - sin(face) * m, face, w / K.w); } name(k, n, u, u + w, x - cos(face) * m, z - sin(face) * m); u += w; } const p = k.done(); p.group.position.set(x, y, z); p.group.rotation.y = PI - face; parts.push(p); shine(glowOf(p.pools || []), x, y, z, face, u - u0, { haze: 0.2 }); }
  /** a front cut fine: two or three small rooms with a window each, whatever the lot is */
  function fine(w, pool, stair, x, z) { const n = Math.max(1, Math.round(w / 3.7)), out = []; let last = ''; for (let i = 0; i < n; i++) { let p = null; for (let t = 0; t < 12; t++) { p = pool[(r() * pool.length) | 0]; if (SAME(p) === last || TALL[p] || (w / n) / UNIT[p].w > 1.35 || (w / n) / UNIT[p].w < 0.66) continue; const L = LOUD[p] ?? 34; if (!seen.some((e) => e[0] === SAME(p) && Math.hypot(e[1] - x, e[2] - z) < L * 0.6)) break; } last = SAME(p); seen.push([last, x, z]); out.push([p, w / n]); } return out; }
  /** one lot, shops and wall. L as lotWall wants it, plus shops: [[name, width], ...] and hill: metres its wall reaches below the pavement */
  function* set(L, x, y, z, face, haze) {
    const cut = L.cut ? L.cut.by : 0, lo = -L.w / 2 + (L.cut?.side < 0 ? cut : 0), hi = L.w / 2 - (L.cut?.side > 0 ? cut : 0), list = L.shops || [], tot = list.reduce((a, e) => a + e[1], 0) || 1, k2 = (hi - lo) / tot, glow = []; let u = lo; L.g = 4.2;
    const at = (lx, lz) => [x - cos(face) * lx + sin(face) * lz, z - sin(face) * lx - cos(face) * lz];
    for (const [n, w0] of list) { if (FLAT[n]) { u += w0 * k2; stats.shops++; continue; } const K = unit(n), w = w0 * k2, m = u + w / 2, [px, pz] = at(m, 0); yard.put(K, px, y, pz, face, w / K.w); glow.push([K.glow, m]); L.g = Math.max(K.h, 3.05); u += w; stats.shops++; }
    if (L.round) { const n = L.round, K = unit(n), s = L.cut.side, z0 = -cut - 0.5 - K.w / 2, [px, pz] = at((s * L.w) / 2, z0); L.hole = { side: s, from: z0 + K.w / 2, to: z0 - K.w / 2 }; yard.put(K, px, y, pz, face - s * PI / 2); shine(K.glow, px, y, pz, face - s * PI / 2, K.w, { haze: 0.1 }); }
    yield; const k = new Kit(HI); L.seed ??= seed++; spread.at(x, z); const res = lotWall(k, L); spread.off(); yield; { let v = lo; for (const [n, w0] of list) { const w = w0 * k2; if (FLAT[n]) shopInto(k, UNIT[n].shop, v, v + w, L.seed + v); name(k, n, v, v + w, ...at(v + w / 2, 0)); v += w; } if (L.round) { const s = L.cut.side, K = unit(L.round); k.at((s * L.w) / 2, 0, -cut - 0.5 - K.w / 2, (s * PI) / 2, () => name(k, L.round, -K.w / 2, K.w / 2, x, z)); } } yield; const p = yield* k.doneSteps(); p.group.position.set(x, y, z); p.group.rotation.y = PI - face; parts.push(p); stats.lots++; glow.push([glowOf(p.pools || []), 0]); shine(sum(glow), x, y, z, face, L.w, { haze: haze ?? 0.3, hue: L.hue }); return res;
  }
  /** a side street off the pavement: asphalt, two walls of small houses, something at the end of it */
  function* street(x, y, z, face, w, da, db, opt) {
    const into = face + PI, dir = [sin(into), -cos(into)], across = [cos(face), sin(face)], P = (t, u) => [x + dir[0] * t + across[0] * u, z + dir[1] * t + across[1] * u]; let len = 0;
    for (const t of [40, 32, 25, 18]) { const [mx, mz] = P(t / 2 + 1, 0); if (clearOfRoads(mx, mz, w, t, face, 2.5) && fits(mx, mz, w - 0.6, t - 1, face) && !inWater(mx, mz)) { len = t; break; } }
    if (!len) return false; const [mx, mz] = P(len / 2, 0); claim(mx, mz, w - 0.8, len - 1, face, 0); const S = []; for (let t = -(opt.off || 4); t <= len; t += 4) { const a = P(t, w / 2), b = P(t, -w / 2); S.push([[a[0], y - 0.03, a[1]], [b[0], y - 0.03, b[1]], t]); } floor.strip(GROUND.ASPHALT, S); stats.streets++;
    const houses = function* (u, from) { let t = from + 0.1; const id = ++rowId; while (t < len - 3.5) { const lw = Math.min(len - t, 5 + r() * 4), [fx, fz] = P(t + lw / 2, (u * w) / 2), f = face - u * PI / 2, d = 6, bx = fx - sin(f) * d / 2, bz = fz + cos(f) * d / 2; if (clearOfRoads(bx, bz, lw, d, f, 2.5) && fits(bx, bz, lw, d, f, id)) { claim(bx, bz, lw, d, f, 0); const h = (opt.low || 9) + r() * (opt.high || 14); yield* set({ w: lw, d, h, left: 0, right: 0, stairs: 0, wash: 1.4, ...opt.look({ w: lw, h, use: 's', tenants: 1 }, 1, undefined, back), shops: fill(lw, opt.shops, false, fx, fz), }, fx, y, fz, f, 0.2); } t += lw + 0.08; } };
    yield* houses(1, db); yield* houses(-1, da);
    { const ew = w + 7, [ex, ez] = P(len + 0.4, 0), d = 7, bx = ex - sin(face) * d / 2, bz = ez + cos(face) * d / 2; if (clearOfRoads(bx, bz, ew, d, face, 2) && fits(bx, bz, ew - 6, d, face)) { claim(bx, bz, ew - 5, d, face, 0); const h = 15 + r() * 16; yield* set({ w: ew, d, h, wash: 1.4, stairs: 0, ...opt.look({ w: ew, h, use: 's', tenants: 2 }, 1, undefined, back), signs: { flat: 1 }, shops: fill(ew, opt.shops, false, ex, ez) }, ex, y, ez, face, 0.25); stats.ends++; } }
    const I = (kind, t, u, e = {}) => { const [ix, iz] = P(t, u); if (clearOfRoads(ix, iz, 0.8, 0.8, 0, 1)) items.push({ kind, x: ix, z: iz, y: y - 0.02, h: heading(face - Math.sign(u) * PI / 2), ...e }); };
    I('vending', 3 + r() * 3, w / 2 - 0.45, { style: (r() * 4) | 0 }); I(r() < 0.5 ? 'stand' : 'crates', 2.4, -w / 2 + 0.6, { style: (r() * 4) | 0 }); I('lamp', len * 0.55, w / 2 - 0.4); if (w > 6) I('cone', len * 0.7, -w / 2 + 0.8);
    if (people && !lean && r() < 0.6) strollers.push({ x: mx, z: mz, y, len, lanes: [-0.2, 0.22].map((u) => [P(3, u * w), P(len - 3, u * w)]) }); return true;
  }
  /** a long building is let and built in pieces: each its own height and front, a dark slot between, so a bend is turned house by house and never as one smooth wall */
  function parcels(lots, most) { const out = []; for (const e of lots) { if (e.kind !== 'lot' || e.w <= most) { out.push(e); continue; } let left = e.w; while (left > 0) { let w = 6 + r() * 7; if (left - w < 5.5) w = left > 14 ? left / 2 : left; out.push({ ...e, w, h: Math.max(8, (e.h || 14) * (0.62 + r() * 0.62)), set: r() < 0.2 ? 0.8 : 0 }); left -= w; if (left > 0 && r() < 0.6) out.push({ ...e, kind: 'gap', w: 0.8 }); } } return out; }
  /** lots along a road, both the drawn and the open ones, in their order */
  function* row(P, s0, s1, side, lots, opt) {
    const { off = 4.6, lift = 0.17, margin = 1.4, shops, look, wide = 18, deep = 13, every = 34, low = 0, hk = 1, haze, lane = 6.5, depths = [8, 6, 4.8] } = opt, id = ++rowId, pt = (s) => { P.at(s, o); const u = side * (P.edge(s, side, o) + (typeof off === 'function' ? off(s) : off)); return [o.x + cos(o.h) * u, o.z + sin(o.h) * u, o.y, o.h]; };
    const out = []; let s = s0, sinceOpen = 14, i = 0, n = 0; if (opt.cut !== 0) lots = parcels(lots, opt.cut || 19);
    const chord = (w) => { const A = pt(s); let t = s + w, B = A; for (let j = 0; j < 5; j++) { B = pt(t); t += (w - Math.hypot(B[0] - A[0], B[1] - A[1])) * 0.9; } if (!(t > s + w * 0.3) || t > s + w * 3) return null; const face = Math.atan2(B[0] - A[0], -(B[1] - A[1])) - side * PI / 2; return { x: (A[0] + B[0]) / 2, z: (A[1] + B[1]) / 2, y: A[2] + lift, face, t, w }; };
    const place = (e, w, extra) => { const q = chord(w); if (!q || q.t > s1 + 3) return false; const back = Math.min(1.5, Math.max(0, e.set || 0)); q.x -= sin(q.face) * back; q.z += cos(q.face) * back;
      for (const d of [Math.min(deep, Math.max(7, e.d || 9)), ...depths]) { const bx = q.x - sin(q.face) * d / 2, bz = q.z + cos(q.face) * d / 2; if (inWater(bx, bz) || !clearOfRoads(bx, bz, w, d, q.face, margin) || !fits(bx, bz, w - 0.3, d, q.face, id)) continue; claim(bx, bz, w, d, q.face, id); out.push({ ...q, ...extra, e, d, s }); s = q.t; return true; } return null; };
    while (s < s1 - 2 && n < 900) {
      const e = lots[i % lots.length]; i++; n++; if (n % 5 === 0) yield;
      if (e.kind !== 'lot') { if (e.w < 3.2) { s += Math.min(e.w, 0.9); if (e.w > 0.45) out.push({ gap: Math.min(e.w, 0.9) }); continue; } if (sinceOpen < every || s > s1 - 16) { s += 0.4; continue; } const w = Math.min(9, Math.max(lane - 0.8, e.w * 0.7)); out.push({ open: w, ...chord(w) }); s += w; sinceOpen = 0; continue; }
      if (sinceOpen > 78 && s < s1 - 20) { const w = lane; out.push({ open: w, ...chord(w) }); s += w; sinceOpen = 0; }
      const bays = Math.max(1, Math.ceil(e.w / wide)), bw = Math.max(3.4, e.w / bays), sd = seed++; let ok = null; for (let b = 0; b < bays; b++) { ok = place(e, bw, { seed: sd * 7 + (bays > 1 ? 0 : 1), bay: bays > 1, first: b === 0, last: b === bays - 1 }); if (ok === false) break; if (ok) sinceOpen += bw; else { out.push({ gap: 1.5, hole: 1 }); s += 2; sinceOpen += 2; } } if (ok === false) { if (s1 - s < 5) break; s += 2.5; }
    }
    // now that everyone knows who stands next to him
    const hOf = (q) => { const h = Math.max(low || 6.5, (q.e.h || 12) * hk); return opt.cap ? Math.min(opt.cap, h) : h; };
    const stand = function* (q, j) {
      if (q.gap) { const A = out[j - 1], B = out[j + 1]; if (!q.hole && A?.e && B?.e) { const k = new Kit(HI), h = Math.min(hOf(A), hOf(B)), f = A.face; slot(k, q.gap, h, r); const p = k.done(); const ex = A.x + (B.x - A.x) * ((A.w / 2 + q.gap / 2) / (A.w / 2 + B.w / 2 + q.gap)), ez = A.z + (B.z - A.z) * ((A.w / 2 + q.gap / 2) / (A.w / 2 + B.w / 2 + q.gap)); p.group.position.set(ex, A.y, ez); p.group.rotation.y = PI - f; parts.push(p); stats.slots++; } return; }
      if (q.open) { const A = out[j - 1], B = out[j + 1]; q.ok = yield* street(q.x, q.y, q.z, q.face, q.open, side < 0 ? B?.d || 0 : A?.d || 0, side < 0 ? A?.d || 0 : B?.d || 0, { ...opt, off: typeof off === 'function' ? off(q.t) : off }); return; }
      const near = (a) => { if (!a) return 0; if (a.gap) { const b = out[j + (a === out[j - 1] ? -2 : 2)]; return a.hole || !b?.e ? 0 : hOf(b); } return a.open ? 0 : hOf(a); }, A = near(out[j - 1]), B = near(out[j + 1]), h = hOf(q), e = { ...q.e, h, w: q.w }, L = { w: q.w, d: q.d, h, seed: q.seed, bay: q.bay, left: side < 0 ? A : B, right: side < 0 ? B : A, ...look(e, 0, q.s, r) };
      if (q.bay && !q.first) L.signs = L.more || { flat: 0 }; const oa = !!out[j - 1]?.open, ob = !!out[j + 1]?.open; if ((oa || ob) && q.w > 7 && q.d > 6 && h > 11 && !q.bay) { L.cut = { side: (oa ? side : -side), by: 1.9 + r() * 0.7 }; if (q.d >= 9.4) L.round = opt.round || 'ramen'; }
      L.shops = L.shops || (opt.fine ? fine : fill)(q.w - (L.cut?.by || 0), L.pool || shops, L.stairDoor ?? (h > 15 && e.use !== 'r'), q.x, q.z); yield* set(L, q.x, q.y, q.z, q.face, haze); opt.dress?.(q, L);
    };
    for (let j = 0; j < out.length; j++) { yield* stand(out[j], j); yield; }
    return out;
  }
  /** the people of the side streets, a block of streets at a time: five lanes cost no more to draw than one */
  function* folk() { while (strollers.length) { const a = strollers.shift(), g = [a]; for (let i = strollers.length - 1; i >= 0; i--) { const b = strollers[i]; if (Math.hypot(a.x - b.x, a.z - b.z) < 95 && Math.abs(a.y - b.y) < 0.12) g.push(strollers.splice(i, 1)[0]); } const x = g.reduce((s, b) => s + b.x, 0) / g.length, z = g.reduce((s, b) => s + b.z, 0) / g.length; people(x, z, Math.max(...g.map((b) => Math.hypot(b.x - x, b.z - z) + b.len / 2)), { lanes: g.flatMap((b) => b.lanes), count: g.length * 7, seed: ++rowId, y: a.y }, 50); yield; } }
  return { row, set, unit, folk, front, fill, street, stats, kinds: made };
}
