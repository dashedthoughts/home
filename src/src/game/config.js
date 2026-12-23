// REDLINE · everything the garage can change. Pure data, shared by sim, renderer and UI.
// All names, cars and liveries are original.

// ---------------------------------------------------------------- how they drive (physics.js reads all of this)
// top m/s · accel first-gear push m/s² · grip sideways m/s² · brake m/s² · turn = how fast the wheel goes round · charge = boost earned
// tough = damage taken (lower is tougher) · w, l = footprint in metres
// wb = wheelbase · front = share of the weight on the front · shift = how much of it moves under power and brakes · turnInertia = how hard it is to
// turn the body (m²) · lock = most the front wheels turn (rad) · gripF, gripR = each axle's share of the grip · barF, barR = what hard cornering takes
// from each axle · peakF, peakR = slip angle of best grip (rad) · fallF, fallR = shape past it (higher falls away more) · rwd = share of drive at the
// engine (optional) = [push from low revs, revs of the strongest push, fade past it, how suddenly it arrives] · tops, pull (optional) = its own gears
// back · power = how much the throttle loosens the rear · bias = brakes at the front · counter, caster = how the wheel follows a slide · calm = yaw damping
export const CARS = {
  wedge: {
    name: 'VANTA GT', kind: 'Grand tourer', blurb: 'Planted and honest. Brake late, trust it.',
    top: 79, accel: 19.5, grip: 25, brake: 33, turn: 1, charge: 1, tough: 1, mass: 1.3, w: 1.98, l: 4.6,
    wb: 2.7, front: 0.5, shift: 0.13, turnInertia: 2.05, lock: 0.6, gripF: 1.0, gripR: 1.1, barF: 0.1, barR: 0.08, peakF: 0.17, peakR: 0.12, fallF: 1.45, fallR: 1.2,
    rwd: 0.95, power: 0.95, at: 1.15, snap: 1.4, gas: 0.5, bias: 0.62, counter: 1, caster: 0.5, calm: 1.65, fin: 12, wide: 0.22, soft: 0.05,
    stats: { SPEED: 0.8, LAUNCH: 0.74, GRIP: 0.92, SLIDE: 0.5 },
  },
  yoru: {
    name: 'YORU 90', kind: 'Drift coupe', blurb: 'Boxy, loud and tail-happy. Slides fill the boost fast.',
    top: 77, accel: 19.9, grip: 23.6, brake: 31, turn: 1.15, charge: 1.5, tough: 0.9, mass: 1.2, w: 1.86, l: 4.35,
    wb: 2.5, front: 0.525, shift: 0.15, turnInertia: 1.6, lock: 0.72, gripF: 1.03, gripR: 1.07, barF: 0.07, barR: 0.09, peakF: 0.165, peakR: 0.12, fallF: 1.4, fallR: 1.22,
    rwd: 1, power: 1.2, bias: 0.66, counter: 1.2, caster: 0.7, calm: 1.2, fin: 13, wide: 0.34, soft: 0.075,
    stats: { SPEED: 0.7, LAUNCH: 0.78, GRIP: 0.74, SLIDE: 1 },
  },
  // wide and heavy at the back: it holds and holds, then swings. The twelve wants revs
  vespera: {
    name: 'VESPERA 12', kind: 'Eighties wedge', blurb: 'Twelve cylinders behind your ears. Keep the revs up, and do not lift in a bend.',
    top: 85, accel: 19.6, grip: 24.6, brake: 31, turn: 0.92, charge: 0.95, tough: 0.9, mass: 1.5, w: 2.06, l: 4.46, engine: [0.6, 0.86, 1.2, 1],
    wb: 2.55, front: 0.43, shift: 0.18, turnInertia: 2.0, lock: 0.56, gripF: 1.05, gripR: 1.055, barF: 0.1, barR: 0.07, peakF: 0.18, peakR: 0.115, fallF: 1.45, fallR: 1.36,
    rwd: 1, power: 0.92, bias: 0.6, counter: 1, caster: 0.45, calm: 1.25, fin: 11, wide: 0.38, soft: 0.04,
    stats: { SPEED: 0.95, LAUNCH: 0.7, GRIP: 0.86, SLIDE: 0.62 },
  },
  // motors fill every hole in the engine and all four wheels pull, so it leaves a slow corner first. The motors are spent by the top end, and it breaks if you hit things
  tenrai: {
    name: 'TENRAI HX', kind: 'Hybrid hypercar', blurb: 'Electric shove out of every slow corner. Out of breath on the long straights, and it hates walls.',
    top: 81, accel: 20.5, grip: 24.35, brake: 35, turn: 1.05, charge: 0.6, tough: 1.5, mass: 1.35, w: 2.02, l: 4.72, engine: [0.96, 0.5, 0.45, 1],
    wb: 2.63, front: 0.46, shift: 0.1, turnInertia: 1.95, lock: 0.58, gripF: 1.01, gripR: 1.12, barF: 0.08, barR: 0.07, peakF: 0.165, peakR: 0.12, fallF: 1.42, fallR: 1.22,
    rwd: 0.66, power: 0.85, bias: 0.62, counter: 1, caster: 0.5, calm: 1.5, fin: 13, wide: 0.4, soft: 0.03,
    stats: { SPEED: 0.8, LAUNCH: 0.94, GRIP: 0.86, SLIDE: 0.35 },
  },
  // nothing, nothing, then everything: the push arrives late and all at once
  ryusei: {
    name: 'RYUSEI TT', kind: 'Nineties twin turbo', blurb: 'Quiet, quiet, then both turbos arrive at once. Have the wheel straight by then.',
    top: 81.4, accel: 21.6, grip: 23.9, brake: 28.5, turn: 1, charge: 1.15, tough: 0.95, mass: 1.45, w: 1.97, l: 4.7, engine: [0.46, 0.66, 1.3, 2.2],
    wb: 2.55, front: 0.53, shift: 0.15, turnInertia: 1.95, lock: 0.64, gripF: 1.06, gripR: 1.135, barF: 0.09, barR: 0.08, peakF: 0.17, peakR: 0.123, fallF: 1.42, fallR: 1.22,
    rwd: 1, power: 0.92, bias: 0.64, counter: 1.1, caster: 0.55, calm: 1.3, fin: 12, wide: 0.37, soft: 0.06,
    stats: { SPEED: 0.86, LAUNCH: 0.68, GRIP: 0.85, SLIDE: 0.66 },
  },
  // half the weight of the others, short gears, more steering lock than sense
  hibari: {
    name: 'HIBARI 18', kind: 'Drift saloon', blurb: 'Four doors, bare steel arches, no weight. Slow in a line, silly sideways.',
    top: 75.5, accel: 19.1, grip: 23, brake: 30, turn: 1.25, charge: 1.75, tough: 0.8, mass: 1, w: 1.76, l: 4.25, engine: [0.7, 0.78, 1.6, 0.9],
    tops: [0, 0.27, 0.43, 0.58, 0.74, 0.89, 1.08], pull: [0, 1, 0.84, 0.69, 0.55, 0.45, 0.37],
    wb: 2.45, front: 0.52, shift: 0.17, turnInertia: 1.4, lock: 0.8, gripF: 1.04, gripR: 1.09, barF: 0.06, barR: 0.09, peakF: 0.165, peakR: 0.125, fallF: 1.4, fallR: 1.18,
    rwd: 1, power: 1.48, bias: 0.66, counter: 1.2, caster: 0.75, calm: 1.2, fin: 13, wide: 0.34, soft: 0.085,
    stats: { SPEED: 0.5, LAUNCH: 0.66, GRIP: 0.68, SLIDE: 1 },
  },
  bike: {
    name: 'TSUBAME', kind: 'Superbike', blurb: 'Violent off the line, thin enough for any gap. Lean early: it takes time to tip.',
    top: 85, accel: 23, pull: [0, 1, 0.84, 0.72, 0.62, 0.53, 0.45], grip: 17.4, field: 0.95, aero: 0.0002, bite: 1.25, brake: 24.5, turn: 0.8, charge: 0.8, tough: 1.7, mass: 0.35, w: 0.8, l: 2.15, bike: true, lean: 1.0, rwd: 1, power: 1, bias: 0.75, peakF: 0.15, peakR: 0.15,
    stats: { SPEED: 1, LAUNCH: 1, GRIP: 0.66, SLIDE: 0.1 },
  },
};

// six gears: speed at the red line as a share of top speed, and how hard each one pulls against first
export const GEARBOX = { tops: [0, 0.25, 0.41, 0.57, 0.74, 0.9, 1.07], pull: [0, 1, 0.82, 0.66, 0.52, 0.42, 0.35] };
// the green part of the rev counter (rpm 0 to 1). Change up inside it and the box snaps home: a shove and a sip of nitrous
export const SHIFT = { first: 0.8, from: 0.88, grace: 0.12, perfect: 0.04, normal: 0.13, late: 0.24, kick: 0.18, sip: 0.04 };
// the start: have the revs in the window as the lights go out. They rush up at first and then creep, so a press a third to two thirds of a second
// early is perfect; held from the start they sit on the limiter and the tyres spin. late = a press this long after green still counts
export const LAUNCH = { climb: 2.2, fall: 1.6, perfect: [0.58, 0.86], good: [0.42, 0.965], late: [0.18, 0.35], early: 0.16 }; // early: a press this close before green is a press at green, not half a pedal
export const NITROUS = { shove: 13, top: 13, purge: 0.12, burn: 0.34, start: 0.35 };
// long = grip along the road against grip across it · stop = share of a car's brake figure that reaches the road · slip = share of a hard launch that only spins the wheel · mix = what the throttle costs the rear sideways · gas, at = how far the throttle keeps a slide going, once the rear is this many times past its best · caster = how far the wheel turns itself
// into a slide with nobody holding it (all of it when Steering help is on) · fin = how gradually the tail stops following the nose (rad) · wide = how firmly a very wide slide is pulled back, into = how much of that goes if you steer further into the slide
export const TYRES = { long: 1.3, stop: 0.66, slip: 0.14, gas: 0.4, at: 2.2, mix: 0.75, fin: 0.24, caster: 0.75, wide: 6, into: 0.7, start: 0.45, warm: 0.5, hot: 0.9 };
// drift chains: points for angle and speed, a multiplier that climbs with time and with every change of side, banked when you straighten up
export const CHAIN = { rate: 40, step: 1.6, swap: 1, max: 8, grace: 0.9, min: 300, pass: 250, gift: 0.05 };

// the bench in the garage. Each dial runs -1 to 1 in quarters; 0 is how the car leaves the factory
export const TUNING = {
  balance: { name: 'BALANCE', low: 'GRIP', high: 'DRIFT', hint: 'How easily the back steps out' },
  gearing: { name: 'GEARING', low: 'LAUNCH', high: 'TOP SPEED', hint: 'Short gears leap, long gears fly' },
  brakes: { name: 'BRAKES', low: 'REAR', high: 'FRONT', hint: 'Rear turns in on the brakes, front stays straight' },
  nitrous: { name: 'NITROUS', low: 'LIGHT', high: 'BIG TANK', hint: 'A bigger tank lasts longer and weighs more' },
};
export const STOCK = { balance: 0, gearing: 0, brakes: 0, nitrous: 0 };
/** the car as it leaves the bench */
export function tuned(car, t = STOCK) {
  const d = (k) => Math.max(-1, Math.min(1, +(t && t[k]) || 0)), b = d('balance'), g = d('gearing'), k = d('brakes'), n = d('nitrous');
  return {
    ...car, cd: 0, tank: 1 + 0.35 * n, gearing: 1 + 0.07 * g, top: car.top * (1 + 0.045 * g), accel: car.accel * (1 - 0.05 * g) * (1 - 0.025 * n),
    gripR: (car.gripR || 1) * (1 - 0.045 * b), power: car.power * (1 + 0.18 * b), charge: car.charge * (1 + 0.15 * b), bias: car.bias + 0.12 * k,
    grip: car.bike ? car.grip * (1 - 0.03 * b) : car.grip, turn: car.bike ? car.turn : car.turn * (1 + 0.05 * b),
  };
}

// body = paint, stripe = livery stripe, trim = wing / rims / accents
export const LIVERIES = [
  { name: 'BONE', body: '#d9d3c4', line: '#ff2448', stripe: '#ff003c', trim: '#15121d', flake: 0.2 },
  { name: 'SIGNAL', body: '#f0c800', line: '#ffb800', stripe: '#0d0d0d', trim: '#0d0d0d', flake: 0.15 },
  { name: 'MIDNIGHT', body: '#0d1a3c', line: '#00f0ff', stripe: '#00f0ff', trim: '#0b0b12', flake: 0.9 },
  { name: 'ROSSO', body: '#a80a1c', line: '#ffd9cc', stripe: '#f5f2ea', trim: '#111111', flake: 0.35 },
  { name: 'EMBER', body: '#d6480c', line: '#ff4a08', stripe: '#1a0d0f', trim: '#1a0d0f', flake: 0.6 },
  { name: 'GHOST', body: '#7d8696', line: '#b8ff2e', stripe: '#b8ff2e', trim: '#1b1b22', flake: 1, lock: 'win', how: 'Win a race' },
  { name: 'JADE', body: '#0b4a3a', line: '#ff9d2e', stripe: '#e9c46a', trim: '#0d1412', flake: 0.8, lock: 'files', how: 'Find 5 files' },
  { name: 'ORCHID', body: '#5a2a86', line: '#ff8ad8', stripe: '#ff8ad8', trim: '#120d1a', flake: 0.9, lock: 'drift', how: 'Score at every drift spot in free drive' },
  { name: 'FLASH', body: '#aeb6c4', line: '#ff2448', stripe: '#c4162c', trim: '#14161c', flake: 0.5, lock: 'camera', how: 'Pass every speed camera in free drive' },
  { name: 'COPPER', body: '#8a4524', line: '#ffcf9a', stripe: '#f0d9b8', trim: '#170f0c', flake: 1, lock: 'rivals', how: 'Beat all three rivals in free drive' },
  { name: 'TARMAC', body: '#24262c', line: '#f0c800', stripe: '#f0c800', trim: '#0d0d0f', flake: 0.05, lock: 'roads', how: 'Drive every road and every tunnel' },
  { name: 'BLOSSOM', body: '#d98aa2', line: '#ffffff', stripe: '#fff4f0', trim: '#1a1216', flake: 0.4, lock: 'tenfiles', how: 'Find all ten case files' },
];

// A livery goes over the paint: a film with the paint showing wherever it is cut away. Drawn in render/liveries.js, to the measure of the car it is on.
// line, stripe = the lights and small parts that go with it · seen = the colour the police call out · best = the car it was drawn for
// button shows: [metres from the nose, height, metres wide]. '' = bare paint. Saved by id, so the order here is free
export const WRAPS = [
  { id: 'gulp', name: 'GULP', note: 'Big green lizard. Has not had lunch.', seen: '#3f9b3a', stripe: '#f3d13a', line: '#c8f04a' },
  { id: 'nibble', name: 'NIBBLE', note: 'Small pink one. Worse manners.', seen: '#ff5fa8', stripe: '#2fd0c0', line: '#ff8ad8' },
  { id: 'breaker', name: 'BREAKER', note: 'One wave, cut in wood, printed in blue.', seen: '#1f4f9a', stripe: '#efe6d0', line: '#bfe4ff', best: 'ryusei' },
  { id: 'pond', name: 'KOI POND', note: 'Your paint is the water.', seen: '', stripe: '#f0552a', line: '#ffb48a', best: 'yoru' },
  { id: 'after', name: 'AFTER DARK', note: 'A city you can drive, drawn like a circuit.', seen: '#12131f', stripe: '#ff3d8b', line: '#38e0ff', best: 'tenrai' },
  { id: 'night24', name: 'LONG NIGHT 24', note: 'Sixties paint. Ends at breakfast.', seen: '', stripe: '#f3ead2', line: '#ffd9a0', best: 'wedge', lock: 'win', how: 'Win a race' },
  { id: 'sawtooth', name: 'SAWTOOTH', note: 'Hard edges only. No curves were used.', seen: '#f3efe6', stripe: '#ff4a1c', line: '#ff7a3a', best: 'vespera' },
  { id: 'inkstorm', name: 'INKSTORM', note: 'Torn paper and one very large brush.', seen: '#ece5d6', stripe: '#c8261c', line: '#ff5a4a', lock: 'files', how: 'Find 5 files' },
];
/** what a feat pays besides its paint */
export const wrapOf = (lock) => WRAPS.find((w) => w.lock === lock);
/** a light paint? Some liveries go dark on it */
export const isPale = (hex) => { const n = parseInt(hex.slice(1), 16); return 0.3 * (n >> 16) + 0.59 * ((n >> 8) & 255) + 0.11 * (n & 255) > 128; };
let lastPaint = null;
/** what the car wears: its paint, and the livery over it. The same object as long as nothing changes */
export function paintFor(c) {
  const L = LIVERIES[c.livery] || LIVERIES[0], W = WRAPS.find((w) => w.id === c.wrap), small = !!W && resolveQuality(c.quality) === 'low', key = `${L.name}|${W?.id || ''}|${small}`;
  if (lastPaint?.key !== key) lastPaint = W ? { ...L, stripe: W.stripe, line: W.line, wrap: W.id, seen: W.seen || L.body, small, pale: isPale(L.body), key } : { ...L, seen: L.body, key };
  return lastPaint;
}

export const GLOWS = [
  { name: 'CYAN', color: '#00f0ff' },
  { name: 'MAGENTA', color: '#ff2bd6' },
  { name: 'ACID', color: '#b8ff2e' },
  { name: 'AMBER', color: '#ffb000' },
  { name: 'OFF', color: null },
];

// Time of day: sky, haze, ambient light and the colour of the windows. Blacks stay black; colour comes from lamps.
// win = warm, neutral, and two accents that only a few windows get. body = moon or sun: direction, size (radians), colour
export const TIMES = {
  tokyo: {
    name: 'MIDNIGHT', zenith: '#03050d', horizon: '#141c38', glow: '#8a5a3c', fog: '#090c17', fogTop: '#111930', amb: '#20273f', cloud: '#0f1827',
    win: ['#ffc98a', '#fff1d8', '#ff9a4a', '#a9dcff'], stars: 0.35, body: [-0.5, 0.42, -0.75, 0.028], bodyColor: '#e8ecff', haze: 0.0013, day: 0,
  },
  dusk: {
    name: 'DUSK', zenith: '#0c1033', horizon: '#8a3f45', glow: '#d9774a', fog: '#2a2038', fogTop: '#5a3448', amb: '#4a4468',
    win: ['#ffc98a', '#fff1d8', '#ff9a4a', '#a9dcff'], stars: 0.25, body: [0.6, 0.3, -0.7, 0.032], bodyColor: '#ffe9d6', haze: 0.0013, day: 0.12,
  },
  midnight: {
    name: 'BLUE HOUR', zenith: '#040a22', horizon: '#1f3f78', glow: '#4a78b8', fog: '#0c1a36', fogTop: '#1b3462', amb: '#30477a',
    win: ['#ffd29a', '#eef4ff', '#ffb060', '#8fd8ff'], stars: 0.6, body: [-0.5, 0.42, -0.75, 0.03], bodyColor: '#dfe9ff', haze: 0.0012, day: 0,
  },
  dawn: {
    name: 'DAWN', zenith: '#22305e', horizon: '#f09a62', glow: '#ffb27a', fog: '#6b5468', fogTop: '#c98468', amb: '#6d6a90',
    win: ['#ffc98a', '#fff1d8', '#ff9a4a', '#a9dcff'], stars: 0, body: [0.34, 0.1, 0.94, 0.05], bodyColor: '#ffd9a0', haze: 0.0012, day: 0.55,
  },
  outrun: {
    name: 'OUTRUN', zenith: '#150a33', horizon: '#c23a72', glow: '#ff7a59', fog: '#35163f', fogTop: '#7a2a5a', amb: '#4d3468',
    win: ['#ffd08a', '#ffe9c0', '#ff7ab0', '#8fe9ff'], stars: 0.2, body: [0.15, 0.14, -1, 0.16], bodyColor: '#ffb35c', haze: 0.0013, day: 0.16, sun: true,
  },
};

export const WEATHER = {
  clear: { name: 'CLEAR', grip: 1.0, brake: 1, rain: 0, wet: 0.55 },
  // rain: less grip and longer braking. Tunnels stay dry.
  rain: { name: 'RAIN', grip: 0.8, brake: 0.78, rain: 1, wet: 1.0 },
};

// difficulty = how quick the other drivers are and how much traffic there is
export const DIFFICULTY = {
  chill: { name: 'EASY', pace: 0.83, band: 0.27, traffic: 0.6, damage: 0.14 },
  street: { name: 'NORMAL', pace: 0.925, band: 0.15, traffic: 1, damage: 0.24 },
  redline: { name: 'HARD', pace: 1.0, band: 0.05, traffic: 1.25, damage: 0.45 },
};

// what each mode turns on. laps 0 = until you park or open the tenth file
export const MODES = {
  roam: { name: 'FREE DRIVE', laps: 0, rivals: false, traffic: 0.9, police: true, heat: 5, damage: false, files: true, roam: true, blurb: 'Four places, one road. Go anywhere, either way round.' },
  race: { name: 'RACE', laps: 2, ghost: true, rivals: true, traffic: 1, police: true, heat: 3, damage: true, files: true, blurb: 'Laps, sprints and duels against the other couriers.' },
  trial: { name: 'TIME TRIAL', laps: 1, rolling: true, ghost: true, rivals: false, traffic: 0, police: false, damage: false, files: false, blurb: 'A flying lap on an empty road, against your own ghost.' },
  zen: { name: 'ZEN', laps: 1, rivals: false, traffic: 0.6, police: false, damage: false, files: true, assist: true, blurb: 'One slow lap towards sunrise. Nothing can go wrong.' },
  free: { name: 'FREE RUN', laps: 0, rivals: false, traffic: 0.9, police: true, heat: 5, damage: false, files: true, hidden: true, blurb: 'The whole city, no finish line. Park up when you like.' },
};
export const RIVALS = [
  { id: 'kurogane', name: 'KUROGANE', car: 'tenrai', body: '#0b0b0f', stripe: '#ff1f3d', pace: 1.0, bold: 1 },
  { id: 'mira', name: 'MIRA', car: 'ryusei', body: '#e8e4da', stripe: '#ff7a2a', pace: 0.965, bold: 0.6 },
  { id: 'otto', name: 'OTTO', car: 'vespera', body: '#1f5a4a', stripe: '#e9c46a', pace: 0.935, bold: 0.3 },
];

// Render budgets are in pixels, not device ratios: a 4K laptop and a phone both get a frame they can hold at 60.
// AUTO (default) resolves to BALANCED on desktops and LOW on phones, and steps down to LOW by itself if a machine can't hold the frame rate.
export const QUALITY = {
  auto: { name: 'AUTO' },
  low: { name: 'LOW', pixels: 0.72e6, samples: 2, bloom: 0.4, mirror: 0, reach: 520, detail: 0.6 },
  balanced: { name: 'BALANCED', pixels: 1.25e6, samples: 4, bloom: 0.4, mirror: 0.35, reach: 900, detail: 1 },
  high: { name: 'HIGH', pixels: 2.4e6, samples: 4, bloom: 0.5, mirror: 0.5, reach: 1400, detail: 1 },
};
export const isPhone = () => typeof window !== 'undefined' && (navigator.maxTouchPoints > 0 && Math.min(screen.width, screen.height) < 820);
export const resolveQuality = (q) => (q === 'auto' || !QUALITY[q] ? (isPhone() ? 'low' : 'balanced') : q);

// best laps and ghosts belong to a car on a map. Kite Bay came first, so its old saves keep their old names
// c.route = a race that is not the full lap (Shell.jsx decides): it keeps records of its own
export const keyOf = (kind, c) => (c.route ? `rl:${kind}:r:${c.route}` : c.map === 'kite' ? `rl:${kind}` : `rl:${kind}:${c.map || DEFAULT_CONFIG.map}`) + (kind === 'race' ? '' : `:${c.car}`);

export const DEFAULT_CONFIG = {
  map: 'tokyo',      // see track/circuit.js
  start: null,       // where free drive begins: { map, s, flip }. s counts the way the car faces. null = the map's own start
  mode: 'roam',      // roam | race | trial | zen
  car: 'wedge',
  livery: 0,         // the paint, a number in LIVERIES: saved settings from before the liveries mean this
  wrap: '',          // the livery over it, an id in WRAPS
  glow: 4,
  time: 'tokyo',
  weather: 'clear',
  difficulty: 'street',
  assist: null,      // a light second hand on the wheel: null = on for touch, off for keys. Off means off
  police: true,
  gears: 'auto',     // 'auto' | 'manual': change with Q and E, or the pad's bumpers
  tune: { balance: 0, gearing: 0, brakes: 0, nitrous: 0 }, // the bench, see TUNING
  auto: null,        // automatic throttle: null = on for touch, off for keys
  effects: 'full',   // 'full' | 'reduced' (no shake, no flashes, no blur)
  quality: 'auto',
  sound: true,
  music: true,
  volume: 0.7,
  units: 'kmh',
};

export const SLOGANS = [
  'FIND A WAY', 'SAID ≠ MEANT', 'BRAND IS A MEMORY', 'MEMELORE',
  'NO FREE LUNCH', 'SHIP IT', 'STAY CURIOUS', 'KEEP DRIVING',
];

// Night Shift's city: plain Tokyo street signage instead of the site's own lines
export const TOKYO_SIGNS = ['ラーメン', '喫茶 夜', 'カラオケ', '居酒屋', '東京 24H', '夜行バス', 'ネオン', '銭湯', '深夜営業', '高速 出口'];
