// The shaders of a map, known by heart: they are asked for before a single wall of it stands, and the card builds them while the city is being laid.
// The card tells shaders apart by their text, so a stand-in material with the same text is as good as the one the city will come with.
// What the garage shows comes first, then what the start of the drive in the city needs. Whatever is not in the list is found while the map is laid.
import * as THREE from 'three';
import * as L from './lib.js';
import { vehicleMaterial } from './vehicles.js';
import { kitMaterial, haloMaterial } from './tokyo/kit/signbase.js';

const two = { side: THREE.DoubleSide };
/** [make, how it hangs on its mesh: '' alone, 'i' many of it, 'c' many of it in colours, own: the city keeps the material itself] */
const ALL = [[L.skyMaterial], [L.roadMaterial], [vehicleMaterial], [() => vehicleMaterial({ glass: true })], [L.stageMaterial], [() => L.structMaterial(two)], [L.facadeMaterial], [() => L.signMaterial(null)]];
const CITY = [[kitMaterial, '', true], [kitMaterial, 'i', true], [haloMaterial, '', true], [() => vehicleMaterial({ instanced: true }), 'i']];
const LIGHTS = [[() => L.glowMaterial({ gain: 1.4 }), 'c'], [L.poolMaterial, 'c'], [L.shadeMaterial, 'c'], [L.coneMaterial, 'c']];

/** ask for them one after another: next() until done. The materials are held until let() is called, by then the city holds the shaders */
export function createPalette(renderer, map) {
  const stage = new THREE.Scene(), lens = new THREE.PerspectiveCamera(), quad = new THREE.PlaneGeometry(1, 1), mine = [], list = [...ALL, ...(map === 'tokyo' ? CITY : []), ...LIGHTS], white = new THREE.Color();
  return {
    next() {
      const [make, how = '', own] = list.shift() || []; if (!make) return false; const m = make(), o = how ? new THREE.InstancedMesh(quad, m, 1) : new THREE.Mesh(quad, m); if (how === 'c') o.setColorAt(0, white);
      renderer.compile({ traverse: (f) => f(o), traverseVisible() {} }, lens, stage); if (!own) mine.push(m); return true;
    },
    let() { list.length = 0; for (const m of mine) m.dispose(); mine.length = 0; quad.dispose(); },
  };
}
