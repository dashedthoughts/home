// The sleeping block. The awake Tokyo corner is the truth; this derives how it looks before anyone has
// helped (shutters down, tubes dead, lanterns dark) and, for each favour, the voxels that wake up. Pure.
import { ID, SOLID } from './blocks.js';
import { tokyo, GY, STRINGS } from './gen.js';

const OFF = {
  lantern: 'lanternoff', paperlamp: 'lanternoff', shoplight: 'paneloff', konbini: 'paneloff', window: 'darkglass', shoji: 'shojioff', screen: 'darkglass',
  neonpink: 'neonoff', neoncyan: 'neonoff', neonred: 'neonoff', neonamber: 'neonoff', neongreen: 'neonoff', neonblue: 'neonoff',
};
const OFFID = new Uint8Array(256);
for (const [k, v] of Object.entries(OFF)) OFFID[ID[k]] = ID[v];
const OPEN = new Set([ID.air, ID.glass, ID.shoji, ID.norenblue, ID.norenred, ID.darkglass]);

// region boxes, and the shop fronts that get a shutter: [x0, x1, z, yTop]
export const REGIONS = {
  strings: { box: [0, STRINGS.y, 41, 77, STRINGS.y, 49] },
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
  windows: { box: [0, 4, 8, 95, 47, 64] }, // the last one: everybody who is still in the dark, over the shopping street
};
// things lying about that the awake block does not have
export const CRATES = [[61, 0, 26], [62, 0, 26], [62, 1, 26], [64, 0, 29], [65, 0, 29], [65, 0, 30], [62, 0, 33], [65, 0, 35], [65, 1, 35], [64, 0, 35]].map(([x, y, z]) => [x, GY + y, z]);

let cache = null;
// { world (asleep), patches: { region: [x, y, z, asleepId, awakeId, ...] } }
export function sleepingBlock() {
  if (!cache) {
    const w = tokyo(undefined, true); // built once, then copied: the block is asked for three times while the game starts
    const patches = {}, seen = new Uint8Array(w.N);
    for (const [name, r] of Object.entries(REGIONS)) {
      const p = []; const [x0, y0, z0, x1, y1, z1] = r.box;
      const put = (x, y, z, off) => { const i = w.idx(x, y, z); if (seen[i]) return; const on = w.blocks[i]; if (on === off) return; seen[i] = 1; p.push(x, y, z, off, on); };
      for (const [a, b, z, yt] of r.fronts || []) for (let y = GY; y <= yt; y++) for (let x = a; x <= b; x++) if (OPEN.has(w.get(x, y, z))) put(x, y, z, ID.shutter);
      for (let y = y0; y <= Math.min(y1, w.H - 1); y++) for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) { const off = OFFID[w.get(x, y, z)]; if (off) put(x, y, z, off); }
      if (name === 'windows') for (let y = y0; y <= Math.min(y1, w.H - 1); y++) for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) if (w.get(x, y, z) === ID.darkglass && !seen[w.idx(x, y, z)]) p.push(x, y, z, ID.darkglass, ID.window);
      patches[name] = p;
    }
    for (const p of Object.values(patches)) for (let i = 0; i < p.length; i += 5) w.setRaw(p[i], p[i + 1], p[i + 2], p[i + 3]);
    for (const [x, y, z] of CRATES) w.setRaw(x, y, z, ID.crate);
    w.relight();
    cache = { patches, world: w };
  }
  const w = cache.world.clone(); w.meta = structuredClone(cache.world.meta);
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

// A block saved before the lanterns were raised: thirteen low strings of three over the shopping street. If most of them
// still hang where they hung, take them down and hang today's strings, dark or lit as they were, only where there is
// room. If the player has been at them they stay. Gives back how many blocks changed.
export function rehang(world) {
  const y0 = GY + 6, lamp = (b) => b === ID.lantern || b === ID.paperlamp || b === ID.lanternoff, old = [];
  let dark = 0; for (let x = 3; x < 78; x += 6) for (const z of [42, 45, 48]) if (lamp(world.get(x, y0, z))) { old.push([x, y0, z]); if (world.get(x, y0, z) === ID.lanternoff) dark++; }
  if (old.length < 30) return 0;
  const M = world.meta, now = tokyo(), off = dark > old.length / 2; let n = old.length;
  for (const q of old) world.setRaw(...q, 0);
  const isOld = (x) => Math.abs((x - 3.5) / 6 - Math.round((x - 3.5) / 6)) < 0.01 && x > 3 && x < 76;
  const wire = (a) => a[2] === 39.6 && a[0] === a[3] && isOld(a[0]) && Math.abs(a[1] - y0 - 1.25) < 0.01, pool = (a) => isOld(a[0]) && [42.5, 45.5, 48.5].includes(a[2]) && a[3] === 2.6;
  const put = (x, y, z, b) => { if (!world.get(x, y, z)) { world.setRaw(x, y, z, b); n++; } };
  for (const x of STRINGS.x) {
    for (let y = GY + 1; y <= STRINGS.y + 2; y++) if (now.get(x, y, 39) === ID.pole) put(x, y, 39, ID.pole);
    for (const z of STRINGS.z) put(x, STRINGS.y, z, off ? ID.lanternoff : now.get(x, STRINGS.y, z));
  }
  M.wires = [...(M.wires || []).filter((a) => !wire(a)), ...now.meta.wires.filter((a) => a[2] === 39.6 && a[1] === STRINGS.y + 1.5)];
  M.lamps = [...(M.lamps || []).filter((a) => !pool(a)), ...now.meta.lamps.filter((a) => a[3] === 3 && STRINGS.x.includes(a[0] - 0.5) && STRINGS.z.includes(a[2] - 0.5))];
  return n;
}
