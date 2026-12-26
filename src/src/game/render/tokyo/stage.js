// WHO PUTS THE STREETS UP. streets.js works out where everything stands and what it looks like. That takes seconds, and needs no picture, so the
// workshop next door does it (away.js, on the thread of ../shop.js) while the page shows the garage. What is left for the page is in here:
//   hands(ctx, yard, q)      puts up what only the page can: screens, people, parked cars, the train, the trees, and any mesh
//   scribe(log)              the same names in the workshop: writes down what is wanted
//   raiseStreets(ctx, laid)  the page puts up what came over, in the order in which it would have made it itself
// Without a workshop streets.js does all of it on the page, with the same hands, and the same town comes out to the last point (test/away.test.mjs).
import * as THREE from 'three';
import { U, COMMON, roadUniforms } from '../lib.js';
import { kitUniforms, kitMaterial, haloMaterial } from './kit/signbase.js';
import { signAtlas } from './kit/signs.js';
import { frontSheet } from './kit/frontsheet.js';
import { makeScreen } from './kit/screens.js';
import { posePeople, makePeople } from './kit/people.js';
import { makeParked, modelCars } from './kit/parked.js';
import { viaductSteps, makeTrain } from './kit/train.js';
import { paintCards } from './kit/cardart.js';
import { cardStuff, takeover, setCalm } from './kit/cards.js';
import { clutterStuff, soften } from './kit/clutter.js';
import { boardMaterial, streetSheet } from './signs.js';
import { eastMaterial, eastSheet } from './eastart.js';
import { floorMaterial } from './floor.js';
import { trees as plant } from './marks.js';
import { createYard, lightMeshes } from './blocks.js';
import { bound } from '../bundle.js';
import { finish } from '../batch.js';

/** what stands at the station */
export const TAXIS = (q) => ({ quality: q === 'high' ? 'mid' : q, kinds: ['cab', 'kei'] });
export const yardOf = (q, lite) => (q === 'low' ? { near: 24, far: 300, puddle: 0 } : lite ? { near: 30, far: 420, puddle: 140 } : { near: 25, joined: true });

export function hands(ctx, yard, q) {
  const live = [], crowds = [], { hang } = ctx;
  return {
    live, crowds,
    thing(m, how) { yard.thing(m, how); },
    screen(opt, x, y, z, face) { const s = makeScreen({ quality: q === 'low' ? 'low' : q, ...opt }); s.group.position.set(x, y, z); s.group.rotation.y = Math.PI - face; yard.thing(s.group, { x, z, r: opt.w / 2, far: 520, mfar: 170 }); s.at = [x, z]; live.push(s); return s; },
    people(x, z, r2, opt, far) { const c = makePeople({ quality: q, rain: 0.5, ...opt }); yard.thing(c.group, { x, z, r: r2, far, mfar: 24 }); for (const m of c.group.children) if (m.renderOrder > 0) yard.thing(m, { x, z, r: r2, far: 34, mfar: 0 }); /* a shadow under a shoe is not seen from across the street */ crowds.push({ c, x, z, r: r2 + far }); },
    park(opt, x, z, r2, far) { const p = makeParked({ quality: q === 'high' ? 'mid' : q, ...opt }); yard.thing(p.group, { x, z, r: r2, far, mfar: 40 }); crowds.push({ c: p, x, z, r: r2 + far }); },
    poses: () => posePeople({ quality: q }), cabs: () => modelCars(TAXIS(q)),
    *viaduct(opt, how) { hang(yield* viaductSteps(opt), how); },
    train(opt, how) { const t = makeTrain(opt); hang(t, { ...how, update: (dt, clock) => t.update(clock) }); },
    trees: (list) => plant({ hang, trees: list, q }),
  };
}
export function scribe(log) {
  const H = { live: [], crowds: [] }; for (const k of ['thing', 'people', 'park', 'train']) H[k] = (...a) => { log.push([k, ...a]); }; for (const k of ['poses', 'cabs', 'viaduct', 'trees']) H[k] = function* (...a) { log.push([k, ...a]); };
  H.screen = (opt, ...at) => { log.push(['screen', opt, ...at]); const s = makeScreen({ ...opt, quality: 'low', frame: false }); H.live.push(s); return s; }; // for the light it gives
  return H;
}

/** what the streets are painted with, by name. On the page the pictures are drawn on the way */
export function* stuffs(q) {
  const HI = q === 'high' ? 'high' : 'mid'; for (const s = signAtlas({ quality: q === 'low' ? 'mid' : 'high', lazy: true }); typeof document !== 'undefined' && !document.nobody && !s.step(6);) yield;
  yield; yield* paintCards({ quality: HI }); frontSheet({ quality: HI }); yield; streetSheet(); yield; eastSheet({ quality: q === 'low' ? 'low' : 'high' }); yield; const c = clutterStuff(); yield;
  return { kit: kitMaterial(), halo: haloMaterial(), board: boardMaterial(), east: eastMaterial(), floor: floorMaterial(false), paint: floorMaterial(true), ...cardStuff(HI), ...c };
}

/** the last of it, once everything has its place: light on the ground, the yard, and what moves */
export function* finishStreets(ctx, { yard, H, light, lamps, shells = null }) {
  ctx.signs = lamps.slice(); // a car passing them wears their light, see signsBy in ../world.js
  const wet = lightMeshes(light, { uniforms: { ...U, ...kitUniforms, uMirror: roadUniforms.uMirror }, COMMON }); for (const m of wet.meshes) ctx.add(m, { mirror: false });
  yield; { const sort = yield* yard.open(shells); (ctx.before || []).push(sort); }
  let glowAt = 0, calm = null; kitUniforms.uWall.value = 0.4;
  ctx.ticks.push((dt, clock, S, still) => {
    if (still !== calm) { calm = still; setCalm(still ? true : null); kitUniforms.uCalm.value = still ? 1 : 0; } // 'Camera shake and flashes' is off: steady signs, and no card called
    const e = yard.eye, h = takeover(clock); kitUniforms.uNeon.value = 0.92 - 0.76 * h.hush;
    for (const s of H.live) if ((s.at[0] - e.x) ** 2 + (s.at[1] - e.z) ** 2 < 620 * 620) s.update(clock);
    for (const p of H.crowds) if ((p.x - e.x) ** 2 + (p.z - e.z) ** 2 < p.r * p.r) p.c.update(clock, dt, e);
    if (clock - glowAt > 0.05 || clock < glowAt) { glowAt = clock; wet.update(); }
  });
}

/** where the landmarks stand, in one number each: if the workshop had another town before it, nothing of what it sends is used */
export const seal = (ctx) => [ctx.placed.length, ctx.lights.length, ctx.trees.length, ctx.placed.reduce((n, p) => n + p[0] * 3 + p[1] * 7 + p[2], 0)].join();

const LAMP = ['x', 'y', 'z', 'lo', 'hi', 'w'], N = 11, PUT = 22;
/** the streets as buildStreets gave them back (ctx.scribe), without a class or a function in them */
export function crateStreets({ yard, light, lamps, shells }, log, H, names) {
  const mesh = (m) => { const s = names.get(m.material); if (!s || m.children.length || m.isInstancedMesh) throw new Error(`a mesh nobody knows: ${m.name || m.geometry.type}`); return { g: m.geometry, s, o: m.renderOrder, d: m.userData, still: !m.matrixAutoUpdate }; };
  const live = new Map(H.live.map((s, i) => [s.glow, i])), who = (l) => l.map(({ live: s, k }) => [live.get(s), k]), row = new Float64Array(lamps.length * N); lamps.forEach((p, i) => { LAMP.forEach((k, j) => { row[i * N + j] = p[k]; }); row.set(p.c, i * N + 6); row[i * N + 9] = p.live ? live.get(p.live) : -1; row[i * N + 10] = p.k ?? 0; });
  const kinds = yard.kinds.map((k) => { const at = new Float64Array(k.at.length * PUT); k.at.forEach((p, i) => { at.set(p.m.elements, i * PUT); at.set([p.x, p.y, p.z, p.fx, p.fz, p.g], i * PUT + 16); }); return { hi: k.hi.group.children.map(mesh), lo: k.lo.group.children.map(mesh), bareFar: k.bareFar, size: { w: k.w, d: k.d, h: k.h }, at }; });
  // what is drawn together (../bundle.js) lies together already, in numbers no longer than they need be
  const tiles = log.filter(([k, m]) => k === 'thing' && (m.userData.static || m.userData.tiled)).map(([, m]) => m), sets = finish(bound(tiles, (l, G) => ({ G, l: l.map((m) => tiles.indexOf(m)) })));
  return { log: log.map(([k, a, ...b]) => (k === 'thing' ? [k, mesh(a), ...b] : [k, a, ...b])), sets, kinds, shells, lamps: row, light: { P: light.P, L: light.L, a: who(light.a), b: who(light.b) } };
}
export function* raiseStreets(ctx, it) {
  const { q, lite } = ctx, own = yield* stuffs(q), mesh = ({ g, s, o, d, still }) => { const m = new THREE.Mesh(g, own[s]); if (s === 'fine') soften(m); m.renderOrder = o; m.userData = d; if (still) m.matrixAutoUpdate = false; return m; }; // d.tile: its points lie among those of others
  for (const k of ['S', 'F', 'G']) for (const t of it[k]) { ctx[k].graft(t); yield; } for (const l of it.lights) ctx.lights.push(l); for (const a of it.air) ctx.air.add(...a); yield;
  const yard = createYard(ctx.add, yardOf(q, lite)), H = hands(ctx, yard, q); for (const [k, ...a] of it.log) { if (k === 'thing') a[0] = a[0].is = mesh(a[0]); const r = H[k](...a); if (r?.next) yield* r; yield; }
  const tiles = it.log.filter(([k, m]) => k === 'thing' && (m.d.static || m.d.tiled)).map(([, m]) => m.is); ctx.sets = it.sets.map(({ G, l }) => [l.map((i) => tiles[i]), G]);
  for (const k of it.kinds) { const part = (l) => ({ group: { children: l.map(mesh) } }), K = yard.kind(part(k.hi), part(k.lo), k.size, k.bareFar), A = k.at; for (let i = 0; i < A.length; i += PUT) { const m = new THREE.Matrix4(); for (let j = 0; j < 16; j++) m.elements[j] = A[i + j]; K.at.push({ m, x: A[i + 16], y: A[i + 17], z: A[i + 18], fx: A[i + 19], fz: A[i + 20], g: A[i + 21] }); } yield; }
  const glow = (i) => (i < 0 ? undefined : H.live[i].glow), who = (l) => l.map(([i, k]) => ({ live: glow(i), k })), lamps = []; for (let i = 0, A = it.lamps; i < A.length; i += N) { const p = { c: [A[i + 6], A[i + 7], A[i + 8]] }; LAMP.forEach((k, j) => { p[k] = A[i + j]; }); if (A[i + 9] >= 0) { p.live = glow(A[i + 9]); p.k = A[i + 10]; } lamps.push(p); } yield;
  yield* finishStreets(ctx, { yard, H, light: { P: it.light.P, L: it.light.L, a: who(it.light.a), b: who(it.light.b) }, lamps, shells: it.shells });
}
