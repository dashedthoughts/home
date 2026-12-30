// What drives on the road besides you: which vehicle each driver sits in, and how large it really is. The rules read it (sim.js, roam.js) and so do the pictures (render/road/), so a hit lands
// where the metal is. Sizes are the published ones: width without mirrors, length, and a weight for the rules.
export const ROAD = {
  cab: { kind: 'sedan', size: [1.695, 4.4, 1.1], high: 1.75 }, // the tall taxi of today
  saloon: { kind: 'sedan', size: [1.84, 4.91, 1.1], high: 1.445 },
  hybrid: { kind: 'hatch', size: [1.745, 4.48, 0.9], high: 1.49 },
  box: { kind: 'van', size: [1.695, 4.695, 1.7], high: 1.98 },
};
const FOR = { sedan: ['saloon'], hatch: ['hybrid'], van: ['box'] };
/** the vehicle a driver of this kind sits in. Told from the number of the car and not by the dice, so a race runs the same whatever is on the road. Nothing for a truck: it has one look */
export const lookOf = (kind, id) => { const l = FOR[kind]; return l ? l[(id * 7) % l.length] : undefined; };
export const sizeOf = (look) => ROAD[look]?.size;
