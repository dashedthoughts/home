// FOXFIRE PASS, STANDING UP. The asphalt is track3d.js; everything round it is here, and nothing here knows how to drive.
//   land.js    how high the ground is, anywhere (numbers only)     works.js  rails, walls, lamps, gallery, tunnels, dam, gate, tea house, lay-by
//   ground.js  that ground as a mesh, and the lake                 signs.js  every board
//   trees.js   cedars, maples, bushes, grass                       city.js   Tokyo far below     far.js  mountains on the skyline, for every map
//   tubes.js   link tunnels are not drawn from outside
//   lamps.js   where the few lamps stand and what they light       mist.js   mist, leaves, foxfire        skin.js  the materials
// ctx is the one tokyo/index.js writes down, and gives the same back.
import { houses, PLAN } from '../../safehouse.js';
import { map, paths, SCENE, LOOKOUT } from '../../track/circuit.js';
import { U, COMMON, Air } from '../lib.js';
import { makeLand, LAKE } from './land.js';
import { buildGround, lakeMesh } from './ground.js';
import { buildTrees } from './trees.js';
import { buildWorks } from './works.js';
import { buildMist, place } from './mist.js';
import { buildFarCity } from './city.js';
import { buildRange, RANGES } from './far.js';
import { lamps } from './lamps.js';
import { hideTubes } from './tubes.js';

export function* buildPass({ G, atlas, add, addStatic, lite = false, phone = false }) {
  const land = yield* makeLand(), [x0, z0, x1, z1] = land.box, ticks = [], lights = [], air = new Air([-900, -560, 1300, 2160], 10); yield; void x0; void z0; void x1; void z1;
  const clear = (x, z, r) => houses().some((h) => { const dx = x - h.o.x, dz = z - h.o.z, a = dx * Math.sin(h.o.h) - dz * Math.cos(h.o.h), u = (dx * Math.cos(h.o.h) + dz * Math.sin(h.o.h)) * h.side; return Math.abs(a) < 9 + r && u > h.w - 0.5 && u < h.door + PLAN.deep + 1; }) || (SCENE.pads || []).some((p) => (p.x - x) ** 2 + (p.z - z) ** 2 < (p.r + r) ** 2);
  const ctx = { G, atlas, add, addStatic: (m) => { m.userData.hill = true; return addStatic(m); }, land, ticks, lights, air, lite, phone, clear };
  add(buildRange(RANGES.pass)); yield; yield* buildFarCity(ctx); yield;
  yield* buildGround(ctx);
  add(lakeMesh(SCENE.dam.water, U, COMMON, LAKE, lamps().filter((l) => l.s > SCENE.dam.from && l.s < SCENE.dam.to)), { mirror: false }); yield;
  yield* buildWorks(ctx);
  yield* buildTrees(ctx);
  buildMist(ctx); yield;
  const at = map.at, sky = yield* air.baking(); let show = null; yield;
  return {
    lights, ground: land.at, air: sky, yard: true,
    *done(P) { if (paths.some((p) => p.tube)) show = yield* hideTubes(P); },
    tick(dt, clock, state, calm = false, camera, reach = 1400, garage = false) { show?.(state); for (const f of ticks) f(dt, clock, state, calm, camera, reach, garage); },
    /** the Outrun sun comes up over the city: ahead of you from the lay-by, and at the end of the dam */
    sunAt(S, view) { const s = S ? place(S) : 0; return view === 'showroom' ? LOOKOUT.h : s > at.run2.s0 ? 1.62 : LOOKOUT.h; },
  };
}
