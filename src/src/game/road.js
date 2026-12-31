// What drives on the road besides you: which vehicle each driver sits in, and how large it really is. The rules read it (sim.js, roam.js) and so do the pictures (render/road/), so a hit lands
// where the metal is. Sizes are the published ones: width without mirrors, length, and a weight for the rules.
export const ROAD = {
  cab: { kind: 'sedan', size: [1.695, 4.4, 1.1], high: 1.75 }, // the tall taxi of today
  saloon: { kind: 'sedan', size: [1.84, 4.91, 1.1], high: 1.445 },
  hybrid: { kind: 'hatch', size: [1.745, 4.48, 0.9], high: 1.49 },
  lounge: { kind: 'van', size: [1.85, 4.915, 1.9], high: 1.88 },
  compact: { kind: 'hatch', size: [1.695, 3.885, 0.8], high: 1.5 },
  kei: { kind: 'van', size: [1.475, 3.395, 0.8], high: 1.815 },
  roadster: { kind: 'hatch', size: [1.735, 3.915, 0.8], high: 1.235 },
  tray: { kind: 'van', size: [1.475, 3.395, 0.75], high: 1.765 }, // the smallest truck
  lorry: { kind: 'truck', size: [2.2, 6.47, 5.5], high: 3.38 },
  bus: { kind: 'truck', size: [2.485, 10.43, 6.5], high: 3.04 },
  box: { kind: 'van', size: [1.695, 4.695, 1.7], high: 1.98 },
};
const FOR = { sedan: ['saloon'], hatch: ['hybrid', 'compact', 'hybrid', 'compact', 'roadster'], van: ['box', 'kei', 'lounge', 'tray'], truck: ['lorry'] };
/** the vehicle a driver of this kind sits in. Told from the number of the car and not by the dice, so a race runs the same whatever is on the road. In town a lorry may be a bus instead (roam.js) */
export const lookOf = (kind, id) => { const l = FOR[kind]; return l ? l[(id * 7) % l.length] : undefined; };
export const sizeOf = (look) => ROAD[look]?.size;
