// The twelve favours. A sleepy block, one evening, a neighbour at a time. Each favour teaches one thing,
// is checked by counting blocks in a box, and wakes part of the block up. Pure.
import { ID } from './blocks.js';

export const LIGHTS = ['lantern', 'paperlamp', 'shoplight', 'konbini', 'window', 'neonpink', 'neoncyan', 'neonred', 'neonamber', 'neongreen', 'neonblue', 'screen'];
const PLANTS = ['grass', 'flowers', 'fern', 'leaves', 'sakura'];
const PAINTS = ['paintcoral', 'paintsun', 'paintmint', 'paintsky', 'paintplum', 'paintrose'];
const FLOORS = ['wood', 'darkwood', 'paving', 'stone', 'tile', 'tileblue', 'cream', 'plaster', 'concrete', 'grass', ...PAINTS];

// who lives here. `post`: where they wait to ask; `look`: model options (see models.js person)
export const RESIDENTS = {
  hana: { name: 'Hana', job: 'runs the bathhouse', pitch: 0.86, post: [20.5, 43], look: { hair: 'bun', skin: '#eec39f', hairCol: '#c9c6cf', top: '#7a5aa0', legs: '#4c3a5c', accent: '#f1d9e6', apron: true, scale: 0.92 } },
  kenta: { name: 'Kenta', job: 'cooks the ramen', pitch: 0.7, post: [40, 41.5], look: { hair: 'band', skin: '#d9a273', hairCol: '#1d1a20', top: '#2b3566', legs: '#24242c', accent: '#f4f1ea', apron: true, scale: 1.06 } },
  yui: { name: 'Yui', job: 'is seven and a half', pitch: 1.45, post: [19, 34.5], look: { hair: 'tails', skin: '#f3cba8', hairCol: '#3a2320', top: '#f0b429', legs: '#c4432e', accent: '#c4432e', scale: 0.74 } },
  ono: { name: 'Mr Ono', job: 'owns the empty plot', pitch: 0.6, post: [58.5, 42], look: { hair: 'hat', skin: '#e2b18a', hairCol: '#8c8a90', top: '#7b6a4e', legs: '#4a4236', accent: '#4a3a2a', scale: 1.0 } },
  aoi: { name: 'Aoi', job: 'sells books', pitch: 1.12, post: [28, 42.5], look: { hair: 'bob', skin: '#f0c8a8', hairCol: '#22222e', top: '#4f9a8a', legs: '#2f3b4c', accent: '#f4f1ea', scale: 0.98 } },
  taro: { name: 'Taro', job: 'drives the little truck', pitch: 0.78, post: [44, 49.5], look: { hair: 'cap', skin: '#c98f63', hairCol: '#2c2a30', top: '#d8dde2', legs: '#3d5a80', accent: '#3f8fd0', scale: 1.04 } },
  emi: { name: 'Emi', job: 'wants to open a flower shop', pitch: 1.22, post: [63.5, 42], look: { hair: 'long', skin: '#f2c9a6', hairCol: '#7a4a2e', top: '#e98ba6', legs: '#f1ead9', accent: '#5fb37a', apron: true, scale: 0.96 } },
  rin: { name: 'Rin', job: 'runs by the canal', pitch: 1.05, post: [36, 82], look: { hair: 'tail', skin: '#dba67c', hairCol: '#2a1e1e', top: '#ff6a4a', legs: '#23232b', accent: '#f4f1ea', scale: 1.0 } },
  goro: { name: 'Goro', job: 'pours at the izakaya', pitch: 0.55, post: [34, 49.5], look: { hair: 'bald', skin: '#dba57a', hairCol: '#3a3436', top: '#8e2f2a', legs: '#2a2630', accent: '#f0e4c8', apron: true, scale: 1.1 } },
  haru: { name: 'Haru', job: 'loves trains', pitch: 1.3, post: [74.5, 47], look: { hair: 'cap', skin: '#f0c49c', hairCol: '#241c1c', top: '#5aa7dc', legs: '#33435c', accent: '#f4bf3a', scale: 0.8 } },
};

const V = (target, yaw, pitch, dist) => ({ target, yaw, pitch, dist });
export const REQUESTS = [
  { id: 'bench', who: 'hana', title: 'A bench under the cherry', text: 'My knees are not what they were. Could you put a bench under the cherry tree?', how: ['Click the ground by the tree', 'Tap the ground by the tree'], thanks: 'Oh, that is lovely. I might even open the baths tonight.',
    box: [1, 4, 19, 12, 6, 36], ids: ['slabwood', 'stairwoodN', 'stairwoodE', 'stairwoodS', 'stairwoodW'], need: 2, tool: 'stamp', stamp: 'Bench', rot: 1, spot: [8, 4, 31], wakes: ['shrine', 'sento'], news: 'The bathhouse lights its boiler', look: V([10, 5, 31], -1.75, 0.34, 28), hour: 17.8 },
  { id: 'ramen', who: 'kenta', title: 'Find the ramen', text: 'I have soup on, but nobody can see the shop. Hang three lanterns along the front?', how: ['Click along the shop front', 'Tap along the shop front'], thanks: 'Now that is a shop. First bowl is yours.',
    box: [33, 4, 38, 46, 13, 42], ids: LIGHTS, need: 3, tool: 'place', block: 'lantern', spot: [39, 8, 40], wakes: ['ramen'], news: 'Kenta opens the ramen bar', look: { ...V([39, 7, 41], -1.22, 0.3, 21), street: 1 }, hour: 18.05 },
  { id: 'cat', who: 'yui', title: 'Somewhere high for Mochi', text: 'Mochi only likes high places. Stack three blocks in the shrine yard so she can sit on top!', how: ['Click the top of a block to stack', 'Tap the top of a block to stack'], thanks: 'She likes it! She never likes anything!',
    box: [13, 4, 18, 28, 12, 36], ids: null, need: 3, tool: 'place', block: 'crate', spot: [22, 4, 33], wakes: ['homes', 'southhomes'], news: 'Lights come on in the houses', look: V([21, 6, 29], 0.42, 0.42, 27), hour: 18.25, cat: true },
  { id: 'crates', who: 'ono', title: 'Clear the plot', text: 'Somebody left ten crates on my land. Take them away and the plot is yours to use.', how: ['Click the crates, or sweep across them', 'Tap the crates, or sweep across them'], thanks: 'Clean as a whistle. I am opening the cafe to celebrate.',
    box: [60, 4, 20, 67, 10, 39], ids: ['crate'], less: true, need: 10, tool: 'remove', spot: [64, 5, 30], wakes: ['kissa'], news: 'The corner cafe raises its shutter', look: V([64, 5, 31], 0.1, 0.72, 34), hour: 18.42 },
  { id: 'mural', who: 'aoi', title: 'A brighter alley', text: 'That alley wall is so bare. Paint ten blocks of it, any colours you like.', how: ['Hold and sweep across the wall', 'Drag a finger across the wall'], thanks: 'I am putting a poem next to it. Come in and read.',
    box: [34, 4, 24, 34, 13, 39], ids: PAINTS, need: 10, tool: 'paint', block: 'paintcoral', bar: ['paintcoral', 'paintsun', 'paintmint', 'paintsky', 'paintplum', 'paintrose'], spot: [34, 7, 33], wakes: ['bookshop'], news: 'Aoi opens the bookshop', look: V([34, 8, 32], -2.55, 0.3, 22), hour: 18.58 },
  { id: 'vending', who: 'taro', title: 'Something cold for the drive', text: 'Long night ahead. A vending machine in the south alley would save me.', how: ['Click to place, R turns it', 'Tap to place, Turn spins it'], thanks: 'Hot coffee in a can. You are a legend.',
    box: [40, 4, 50, 47, 9, 64], ids: ['screen'], need: 2, tool: 'stamp', stamp: 'Vending machine', rot: 1, spot: [45, 4, 57], wakes: ['arches', 'vending'], news: 'The south alley hums and lights up', look: V([44, 6, 57], 0.25, 0.48, 30), hour: 18.75 },
  { id: 'floor', who: 'emi', title: 'A floor for Emi', text: 'Mr Ono says I can have the plot! Could you lay me a floor? Any material, 24 blocks.', how: ['Drag from one corner to the other', 'Tap one corner, then the other'], thanks: 'I can stand on it! It is real!',
    box: [60, 3, 20, 67, 4, 40], ids: FLOORS, need: 24, tool: 'box', block: 'wood', spot: [64, 4, 34], wakes: [], news: 'Emi moves her pots in', look: V([64, 4, 33], 0.05, 0.9, 32), hour: 18.92 },
  { id: 'shop', who: 'emi', title: 'Four walls and a roof', text: 'Now the shop. Use the Flower shop piece, or build your own with 70 blocks or more.', how: ['Click the plot to put it down', 'Tap the plot to put it down'], thanks: 'My own shop. I am going to cry on the tulips.',
    box: [60, 4, 20, 67, 30, 41], ids: null, need: 70, tool: 'stamp', stamp: 'Flower shop', spot: [64, 5, 35], wakes: ['karaoke'], news: 'Emi opens. Karaoke starts next door', look: V([64, 6, 35], 0.12, 0.66, 32), hour: 19.08, gift: 'flowers' },
  { id: 'canal', who: 'rin', title: 'Light the canal path', text: 'I run here every night and I keep meeting the same step. Three street lamps, please.', how: ['Click along the path', 'Tap along the path'], thanks: 'I can see my feet. Personal best coming.',
    box: [0, 4, 79, 77, 14, 85], ids: LIGHTS, need: 3, tool: 'stamp', stamp: 'Street lamp', spot: [32, 4, 82], wakes: ['canal', 'konbini'], news: 'The corner store switches on', look: V([32, 5, 80], -1.6, 0.38, 38), hour: 19.25 },
  { id: 'train', who: 'haru', title: 'Catch the train', text: 'The evening train is coming! Open the camera and take its picture as it goes by.', how: ['Press the shutter as it passes', 'Press the shutter as it passes'], thanks: 'You got it! That one is going on my wall.',
    photo: true, need: 1, tool: null, wakes: ['east'], news: 'The hotel sign flickers on', look: V([79, 14, 62], -0.95, 0.2, 52), hour: 19.42 },
  { id: 'garden', who: 'goro', title: 'A garden on the roof', text: 'The view from my roof is good. The roof is not. Six plants up there would do it.', how: ['Click the izakaya roof', 'Tap the izakaya roof'], thanks: 'Tables up here by summer. Kanpai.',
    box: [28, 22, 52, 39, 34, 63], ids: PLANTS, need: 6, tool: 'stamp', stamp: 'Planter', spot: [34, 23, 57], wakes: ['izakaya'], news: 'Goro lights the red lanterns', look: V([34, 23, 57], 0.3, 0.62, 36), hour: 19.8 },
  { id: 'walk', who: 'hana', title: 'Come and see it', text: 'Look what you did. Come down to the street and walk with us to the shrine gate.', how: ['Walk to the red gate', 'Walk to the red gate'], thanks: 'Look up.',
    walk: [15, 39, 5], need: 1, tool: null, wakesFirst: ['strings'], wakes: ['windows'], news: 'The whole block is awake', look: V([15, 8, 40], -1.1, 0.28, 36), hour: 20.8, finale: true },
];

export function countIn(world, box, ids) {
  const [x0, y0, z0, x1, y1, z1] = box;
  const set = ids ? new Set(ids.map((k) => ID[k])) : null;
  let n = 0;
  for (let y = y0; y <= y1; y++) for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) { const b = world.get(x, y, z); if (set ? set.has(b) : b !== 0) n++; }
  return n;
}
// how far along a favour is, against the untouched sleeping block
export function progress(req, world, baseWorld) {
  if (req.photo || req.walk) return 0;
  const d = countIn(world, req.box, req.ids) - countIn(baseWorld, req.box, req.ids);
  return Math.max(0, req.less ? -d : d);
}
export function nextRequest(state) { return REQUESTS.find((r) => !state.done.includes(r.id)) || null; }
// who has moved in after `n` favours (the one asking now is always about)
export function aboutNow(done) {
  const s = new Set(['hana']);
  for (const r of REQUESTS) { if (done.includes(r.id)) s.add(r.who); }
  const nx = nextRequest({ done }); if (nx) s.add(nx.who);
  return [...s];
}
