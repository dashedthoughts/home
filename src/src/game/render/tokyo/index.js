// TOKYO, standing up. The road itself (asphalt, kerbs, lamps, piers, tunnel, signs over the road) is track3d.js. Everything
// else is here, in two files that never touch each other's things:
//   streets.js  buildStreets(ctx)  what lines the road: Shibuya and the square, the railway, Omotesando's trees, Shinjuku, the
//                                  offices along the expressway, the far city between them
//   marks.js    buildMarks(ctx)    what you steer by: the Tower, the harbour bridge, Daikoku's parking area, the port
//
// WHERE things go is data: SCENE in track/tokyo.js (its comment lists every anchor). Import it live:
//   import { SCENE, main, paths, at..., sample, place, inWater, map } from '../../track/circuit.js'   (map.at.<piece id> = { s0, s1, R, deg })
//
// ctx, the same object for both:
//   S, F, G      batches for static geometry, merged into 260 m tiles and culled by distance. S = structMaterial (baked colour,
//                a = glow), F = facadeMaterial (walls of windows, 5 styles), G = signMaterial on the shared atlas.
//                b = S.at(x, z), then box / beam / cyl / quad / block / panel(b, ...) from ../batch.js
//   L            a struct batch for LANDMARKS: drawn at any distance, and only a third as deep in the haze. Few, big things
//   atlas        { uv: { name: [u0, v0, u1, v1] }, names, boards }: v0..v9 upright shop signs, b0..b7 posters, shop0..5 shopfronts,
//                vend0..2 machines, chevL chevR, and the road signs. Drawn in ../city.js createAtlas
//   addBatch(batch, material)      your own batch with your own material (say, a second sign atlas): tiled and culled like S
// All of it may be built while somebody drives in from another map: make the builders generators (function*) and `yield` after every few
// milliseconds of work, never with half a mesh in your hands. A plain function still works, but its whole time lands in one frame
//   add(mesh, { mirror = true })   anything that moves or is instanced; mirror: false keeps it out of the wet road's reflection
//   addStatic(mesh)                one mesh culled by its bounding sphere (geometry in world space, no transform)
//   ticks        push fn(dt, clock, S) to be called every frame with the sim's state S (S.d, S.count ...). No allocation in there
//   lights       push [x, y, z, kind]: far-seen soft lights. kind 1 red beacon, 2 warm work lamp, 3 big red, 4 small warm
//   air          the coloured haze: air.add(x, y, z, radius, colour, k) for every bright thing you put up. See Air in ../lib.js
//   hang(part, { x, y, z, ry, r, far, mfar, mirror, update, when })   puts a kit part (kit/*.js) in the world. r: how far it reaches from
//                its middle, far: hide it beyond this many metres (never further than the quality setting sees), mfar: the same for the
//                wet road's mirror (120 unless you say), mirror: false keeps it out of the mirror. update(dt, clock, S, camera) runs while
//                it is in sight. when(metres) can hide it for reasons of its own. at: [x, z] when the part is built in world coordinates and only its middle is needed
//   mirrored(part, { x, y, z, ry })   the same thing upside down below y: its reflection in the bay
//   glints       push [x, z, height, width, colour, strength]: a light that lays a streak on the water. Twelve at most
//   q            'high' | 'mid' | 'low': what to ask of the kit. done.railway: marks.js has already built the viaduct and its train
//   trees        push [x, y, z, size] for a round clipped tree, lit from below; marks.js plants them all at the end
//   plan         carries places that belong to no road (the far shore, the wheel) along when the map is redrawn, see plan.js
//   r()          seeded random. detail 0.6 (LOW) or 1. lite = the home page's backdrop. phone = true on a phone
//   tower(x, z, w, d, high, h, style, glow, { plain })   one building, and it is remembered so the next one keeps off it
//   row(path, s0, s1, side, opt)   buildings along a road, see ../kit.js. face(...) gives the wall that looks at the road
//   clearOfRoads(x, z, w, d, h, margin), free(x, z, r)     may something stand here? Covers all roads, the railway, the Tower's feet,
//                the square and the sight line from the avenue to the Tower (KEEP in tokyo.js)
import { BLOCKS, GROUND, map, paths, sample, inWater, flipped } from '../../track/circuit.js';
import { box, mat, panel, rgb, some, structBatch, named } from '../batch.js';
import { structMaterial, Air } from '../lib.js';
import { cityKit } from '../kit.js';
import { kitUniforms } from './kit/signbase.js';
import { plan } from './plan.js';
import { buildStreets } from './streets.js';
import { TAXIS, raiseStreets, seal, stuffs } from './stage.js';
import { ask, order } from '../shop.js';
import { askCars } from './kit/parked.js';
import { askPeople } from './kit/people.js';
import { buildMarks } from './marks.js';

/** what the workshop is asked for (away.js). Whoever knows early that the streets will be wanted asks early (../place.js) */
const qualityOf = (phone, lite, quality) => (phone ? 'low' : quality === 'low' || lite ? 'mid' : 'high'), wanted = (phone, quality) => [phone, qualityOf(phone, false, quality), kitUniforms.uCalm.value];
export const askStreets = (phone, quality) => ask('streets', ...wanted(phone, quality));
export function* buildTokyo({ S, F, G, atlas, add, addStatic, addBatch, detail = 1, lite = false, phone = false, quality = 'high', acts = false }) { // acts: only what the garage looks out on, the streets follow with more()
  const kit = cityKit(S, F, G, { detail, seed: 1964 }), L = structBatch(), ticks = []; yield;
  const air = new Air(GROUND.box, 10), glints = [], P = plan(), q = qualityOf(phone, lite, quality), hung = []; // hung: what a map shows only from near
  const ctx = { S, F, G, L, atlas, add, addStatic, addBatch, detail, lite, phone, ticks, before: [], air, glints, q, inWater, done: {}, trees: [], plan: P, hang, mirrored, ...kit };
  function hang(p, { x = 0, y = 0, z = 0, ry = 0, at = null, r = 60, far = 1e6, mfar = null, mirror = true, update = null, when = null } = {}) {
    const g = p.group || p; g.position.set(x, y, z); g.rotation.y = ry; add(g, { mirror });
    hung.push({ g, x: at ? at[0] : x, z: at ? at[1] : z, r, far, mfar: far > 1e5 ? mfar ?? 1e6 : Math.min(far, mfar ?? 120), update, when, was: true }); return p;
  }
  hang.watch = (g, x, z, r, far) => hung.push({ g, x, z, r, far, mfar: 0, was: true });
  function mirrored(p, { x = 0, y = 0, z = 0, ry = 0 } = {}) { const g = p.group; g.position.set(x, y, z); g.rotation.y = ry; g.scale.y = -1; g.traverse((m) => { if (m.isMesh && m.material.transparent) m.renderOrder = -1; }); add(g, { mirror: false }); return p; }
  const next = acts && !flipped ? wanted(phone, quality) : null; if (!lite) askCars({ quality: q }); askPeople({ quality: q }); askCars(TAXIS(q)); // made next door meanwhile, in the order they are asked for
  yield* named('marks', some(buildMarks(ctx)));   // the landmarks claim their ground first
  /** the streets: laid next door (away.js) while the garage opens, and only put up here. With no such help, or if another town came back, they are laid here */
  const laid = function* () {
    if (!next) return yield* some(buildStreets(ctx)); yield* stuffs(q); const it = yield* order('streets', next, function* () { yield* some(buildStreets(ctx)); return null; });
    if (it) yield* it.was === seal(ctx) ? raiseStreets(ctx, it) : some(buildStreets(ctx));
  };
  const streets = function* () { yield* named('streets', laid()); lorries(ctx); }; if (!acts) yield* streets();
  yield* L.steps(structMaterial({ side: 2, haze: 0.34 }), add);
  const at = map.at; yield; const sky = yield* air.baking(); yield;
  return {
    more: acts && streets, /** what is drawn together, where the workshop has put it together: [[tiles, their one geometry], ...] */ get sets() { const l = ctx.sets || []; ctx.sets = null; return l; }, /* and the light they give: a function to call when they can be seen */ glow: () => air.bake(sky),
    lights: kit.lights, glints, get signs() { return ctx.signs; }, yard: true, air: sky, before: ctx.before, forget() { buildStreets.stats = null; }, // or the numbers for the tests keep the whole town in memory
    tick(dt, clock, state, calm, camera, reach = 1400) {
      const p = camera.position;
      for (const h of hung) { const X = h.x - p.x, Z = h.z - p.z, d = Math.sqrt(X * X + Z * Z) - h.r, on = d < (h.far > 1e5 ? 1e9 : Math.min(h.far, reach)) && (!h.when || h.when(d)); h.g.visible = h.was = on; if (on && h.update) h.update(dt, clock, state, camera); }
      for (const f of ticks) f(dt, clock, state, calm);
    },
    /** round the mirror's own picture: leave out what is too far off to show in a puddle */
    mirror(on, p) { for (const h of hung) h.g.visible = on ? h.was && Math.hypot(h.x - p.x, h.z - p.z) - h.r < h.mfar : h.was; },
    /** which way the Outrun sun stands (a heading): behind the Tower while you are on the avenue, at the end of the Bayshore line for the rest of the lap */
    sunAt(S, view) { return view === 'showroom' ? P.h(2.62) : S.d > at.exit.s0 - 200 || S.d < at.scramble.s1 ? P.h(1.5) : at.wangan.h ?? P.h(4.538); },
  };
}

/** the solid things in the shortcuts: the sim knows them as walls, so they always stand exactly here */
function lorries({ S, G, atlas }) {
  const o = {};
  for (const k of BLOCKS) if (!k.soft) {
    sample(paths[k.p], k.s, o); const c = Math.cos(o.h), n = Math.sin(o.h), at = (u, y, f) => [o.x + c * (k.x + u) + n * f, o.y + y, o.z + n * (k.x + u) - c * f], b = S.at(o.x, o.z);
    box(b, mat(...at(0, 1.95, -0.7), 2.45, 2.7, 5.9, o.h), [0.2, 0.2, 0.215]); box(b, mat(...at(0, 1.35, 3.0), 2.35, 2.2, 1.5, o.h), [0.05, 0.12, 0.2]); box(b, mat(...at(0, 0.45, 0), 2.2, 0.5, 7.2, o.h), [0.03, 0.03, 0.034]);
    for (const u of [-1, 1]) box(b, mat(...at(u, 0.75, -3.68), 0.3, 0.16, 0.06, o.h), rgb('#ff2a1a', 0.9), 0.5);
    panel(G.at(o.x, o.z), k.x < 0 ? atlas.uv.chevR : atlas.uv.chevL, ...at(0, 1.9, -3.72), 2.1, 1.5, o.h, 1.3);
  }
}
