// Everybody else on the road, drawn in as few draws as there are kinds in sight: one shape near you, a lighter one far off, both under the same paint. world.js says where each of them stands.
import * as THREE from 'three';
import { vehicleMaterial, dress, SLOT } from '../vehicles.js';
import { order } from '../shop.js';
import { roadSteps, ROAD_SPECS, ROAD_LOOKS } from './index.js';

const FAR = 38, NEAR = 32; // metres: past the first it is the far shape, inside the second the near one
const STOP = { sedan: 'saloon', hatch: 'hybrid', van: 'box', truck: 'lorry' };
const nameOf = (c) => (ROAD_SPECS[c.look] ? c.look : STOP[c.kind] || c.kind);
/** the paint of a car on the road */
export const coatOf = (c) => ROAD_LOOKS[nameOf(c)]?.paint[c.paint] || '#888';

/** many = how many of a kind may be in sight. add(mesh), later = the list of builders that run while the game loads, sliced = a builder in steps */
export function createFleet({ many, add, later, sliced }) {
  const all = {}, near = new WeakSet();
  const put = (name, g, m) => { const geo = g.body, aI = new THREE.InstancedBufferAttribute(new Float32Array(many * 4), 4).setUsage(THREE.DynamicDrawUsage); geo.setAttribute('aI', aI); const im = new THREE.InstancedMesh(geo, m, many); im.count = 0; im.name = 'traffic'; im.frustumCulled = false; add(im); all[name] = { im, aI, m, g, n: 0, of: [] }; /* of = the car behind each of them (world.js, a takedown shows only some) */ };
  const paint = (own, rim) => { const m = dress(vehicleMaterial({ instanced: true }), { body: '#888', stripe: '#2b3550', trim: '#111', flake: 0.2 }, { rim }), c = m.uniforms.uCol.value, t = m.uniforms.uMt.value; for (const k in own) { c[SLOT[k]].set(own[k][0]); t[SLOT[k]].w = own[k][1]; } return m; };
  for (const id in ROAD_SPECS) later.push(sliced((function* () {
    const L = ROAD_LOOKS[id], m = paint(L.own, ROAD_SPECS[id].rim);
    for (const level of ['far', 'near']) { const g = yield* order('road', [id, level], () => roadSteps(id, level)); m.uniforms.uEnd.value = g.L / 2; put(level === 'far' ? `${id}:far` : id, g, m); yield; }
  })()));
  return {
    all,
    /** the shape for this car at this distance */
    of(c, gap) { const k = nameOf(c), g = Math.abs(gap); if (g < NEAR) near.add(c); else if (g > FAR) near.delete(c); return all[near.has(c) ? k : `${k}:far`] || all[k] || all[`${k}:far`]; },
    hide() { for (const k in all) all[k].im.visible = false; },
  };
}
