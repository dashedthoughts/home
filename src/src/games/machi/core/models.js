// The train, built small out of blocks: a tiny World meshed with the same mesher; `scale` is model voxels -> world voxels.
import { World } from './world.js';
import { ID } from './blocks.js';

// commuter train car, 14 m long. Runs along z. Original livery.
export function trainCar() {
  const w = new World(11, 15, 56);
  w.fill(1, 0, 6, 9, 1, 12, ID.black); w.fill(1, 0, 43, 9, 1, 49, ID.black);
  w.fill(1, 2, 0, 9, 2, 55, ID.steel);
  w.fill(0, 3, 0, 10, 12, 55, ID.vendwhite);
  w.fill(1, 13, 1, 9, 13, 54, ID.metal);
  for (const z of [8, 30, 48]) w.fill(3, 14, z, 7, 14, z + 4, ID.vendwhite); // roof air-con
  for (const x of [0, 10]) {
    w.fill(x, 5, 0, x, 5, 55, ID.tileblue); w.fill(x, 4, 0, x, 4, 55, ID.vermilion);
    for (let z = 2; z < 54; z++) {
      const door = (z >= 9 && z <= 12) || (z >= 26 && z <= 29) || (z >= 43 && z <= 46);
      if (door) { for (let y = 3; y <= 11; y++) w.setRaw(x, y, z, ID.steel); for (let y = 7; y <= 9; y++) w.setRaw(x, y, z, ID.konbini); }
      else if ((z % 6) < 4) for (let y = 7; y <= 10; y++) w.setRaw(x, y, z, ID.konbini);
    }
  }
  for (const z of [0, 55]) {
    w.fill(2, 7, z, 8, 10, z, ID.darkglass);
    w.setRaw(2, 5, z, ID.konbini); w.setRaw(8, 5, z, ID.konbini);
    w.fill(3, 11, z, 7, 11, z, ID.neonamber);
  }
  return { world: w, scale: 0.5 };
}
