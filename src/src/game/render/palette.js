// The shaders of a map, known by heart: they are asked for before a single wall of it stands, and the card builds them while the city is being laid.
// The card tells shaders apart by their text, so a stand-in material with the same text is as good as the one the city will come with.
// The garage asks only for what it shows itself, and for the plain make of it (rich.js): whatever else is asked for stands in the same queue on the card. The rest follows when it is open (warm.js).
import * as THREE from 'three';
import * as L from './lib.js';
import { vehicleMaterial } from './vehicles.js';
import { kitMaterial, haloMaterial } from './tokyo/kit/signbase.js';
import { makesOf } from './rich.js';

const two = { side: THREE.DoubleSide };
/** [make, how it hangs on its mesh: '' alone, 'i' many of it, 'c' many of it in colours, own: the city keeps the material itself] */
const GARAGE = [[vehicleMaterial], [() => vehicleMaterial({ glass: true })], [L.roadMaterial], [L.skyMaterial], [() => L.structMaterial(two)], [L.facadeMaterial], [() => L.signMaterial(null)]], ALL = [...GARAGE, [L.stageMaterial]];
const CITY = [[kitMaterial, '', true], [kitMaterial, 'i', true], [haloMaterial, '', true], [() => vehicleMaterial({ instanced: true }), 'i']];
const LIGHTS = [[() => L.glowMaterial({ gain: 1.4 }), 'c'], [L.poolMaterial, 'c'], [L.shadeMaterial, 'c'], [L.coneMaterial, 'c']];

/** ask for them one after another: next() until done. garage: only what stands in the first picture there. The materials are held until let() is called, by then the city holds the shaders */
export function createPalette(renderer, map, garage = false) {
  const stage = new THREE.Scene(), lens = new THREE.PerspectiveCamera(), quad = new THREE.PlaneGeometry(1, 1), mine = [], list = garage ? [...GARAGE, ...(map === 'tokyo' ? [] : [ALL.at(-1)])] : [...ALL, ...(map === 'tokyo' ? CITY : []), ...LIGHTS], makes = makesOf(renderer), white = new THREE.Color();
  return {
    next() {
      const [make, how = '', own] = list.shift() || []; if (!make) return false; const m = make(), o = how ? new THREE.InstancedMesh(quad, m, 1) : new THREE.Mesh(quad, m); if (how === 'c') o.setColorAt(0, white); makes.dress(m);
      renderer.compile({ traverse: (f) => f(o), traverseVisible() {} }, lens, stage); if (!own) mine.push(m); return true;
    },
    let() { list.length = 0; for (const m of mine) m.dispose(); mine.length = 0; quad.dispose(); },
  };
}
