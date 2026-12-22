// The sleeping block. The awake Tokyo corner is the truth; this derives how it looks before anyone has
// helped (shutters down, tubes dead, lanterns dark) and, for each favour, the voxels that wake up. Pure.
import { ID, SOLID } from './blocks.js';
import { tokyo, GY } from './gen.js';

const OFF = {
  lantern: 'lanternoff', paperlamp: 'lanternoff', shoplight: 'paneloff', konbini: 'paneloff', window: 'darkglass', shoji: 'shojioff', screen: 'darkglass',
  neonpink: 'neonoff', neoncyan: 'neonoff', neonred: 'neonoff', neonamber: 'neonoff', neongreen: 'neonoff', neonblue: 'neonoff',
};
const OFFID = new Uint8Array(256);
for (const [k, v] of Object.entries(OFF)) OFFID[ID[k]] = ID[v];
const OPEN = new Set([ID.air, ID.glass, ID.shoji, ID.norenblue, ID.norenred, ID.darkglass]);

// region boxes, and the shop fronts that get a shutter: [x0, x1, z, yTop]
export const REGIONS = {
  strings: { box: [0, GY + 6, 41, 77, GY + 6, 49] },
  shrine: { box: [0, 3, 0, 29, 30, 39] },
  sento: { box: [0, 4, 50, 17, 47, 64], fronts: [[5, 7, 52, GY + 3], [10, 12, 52, GY + 3]] },
  ramen: { box: [34, 4, 8, 45, 47, 41], fronts: [[35, 44, 39, GY + 4]] },
  homes: { box: [62, 4, 50, 77, 30, 64] },
  southhomes: { box: [0, 4, 86, 77, 30, 95] },
  kissa: { box: [48, 4, 44, 61, 47, 64], fronts: [[49, 60, 52, GY + 4]] },
  bookshop: { box: [18, 4, 46, 27, 30, 64], fronts: [[19, 26, 52, GY + 4]] },
  vending: { box: [40, 4, 52, 47, 12, 63] },
  arches: { box: [78, 4, 0, 87, 14, 95] },
  karaoke: { box: [68, 4, 8, 77, 47, 40], fronts: [[69, 76, 39, GY + 4]] },
  konbini: { box: [46, 4, 8, 59, 47, 40], fronts: [[47, 58, 39, GY + 4]] },
  canal: { box: [0, 4, 65, 77, 20, 85] },
  izakaya: { box: [28, 4, 46, 39, 47, 64], fronts: [[29, 38, 52, GY + 4]] },
  east: { box: [88, 4, 0, 95, 47, 95], fronts: [[89, 94, 39, GY + 4]] },
};
// things lying about that the awake block does not have
export const CRATES = [[61, 0, 26], [62, 0, 26], [62, 1, 26], [64, 0, 29], [65, 0, 29], [65, 0, 30], [62, 0, 33], [65, 0, 35], [65, 1, 35], [64, 0, 35]].map(([x, y, z]) => [x, GY + y, z]);

let cache = null;
// { world (asleep), patches: { region: [x, y, z, asleepId, awakeId, ...] } }
export function sleepingBlock() {
  if (!cache) {
    const w = tokyo();
    const patches = {}, seen = new Uint8Array(w.N);
    for (const [name, r] of Object.entries(REGIONS)) {
      const p = []; const [x0, y0, z0, x1, y1, z1] = r.box;
      const put = (x, y, z, off) => { const i = w.idx(x, y, z); if (seen[i]) return; const on = w.blocks[i]; if (on === off) return; seen[i] = 1; p.push(x, y, z, off, on); };
      for (const [a, b, z, yt] of r.fronts || []) for (let y = GY; y <= yt; y++) for (let x = a; x <= b; x++) if (OPEN.has(w.get(x, y, z))) put(x, y, z, ID.shutter);
      for (let y = y0; y <= Math.min(y1, w.H - 1); y++) for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) { const off = OFFID[w.get(x, y, z)]; if (off) put(x, y, z, off); }
      patches[name] = p;
    }
    cache = { patches };
  }
  const w = tokyo();
  for (const p of Object.values(cache.patches)) for (let i = 0; i < p.length; i += 5) w.setRaw(p[i], p[i + 1], p[i + 2], p[i + 3]);
  for (const [x, y, z] of CRATES) w.setRaw(x, y, z, ID.crate);
  w.relight();
  return { world: w, patches: cache.patches };
}
// voxels to change for one region, in the order they should light: near the street first, then up
export function wakeList(world, patches, region) {
  const p = patches[region] || [], out = [];
  for (let i = 0; i < p.length; i += 5) if (world.get(p[i], p[i + 1], p[i + 2]) === p[i + 3]) out.push([p[i], p[i + 1], p[i + 2], p[i + 4]]);
  const shut = (q) => (SOLID[q[3]] && q[1] <= GY + 4 ? 0 : 1);
  out.sort((a, b) => a[1] - b[1] || shut(a) - shut(b) || a[0] - b[0]);
  return out;
}
const ISOFF = new Set(Object.values(OFF).map((k) => ID[k]));
export const isOff = (id) => ISOFF.has(id);
