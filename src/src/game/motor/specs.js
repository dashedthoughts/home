// What each engine is made of, for the model in model.js: when its cylinders fire, how long its pipes are, what rings, what whistles, and what its gearbox does. Numbers only.
/* red, idle = revs a minute · turns = turns of the shaft until the pattern comes round again · cyl = [degrees, pipe, metres of its own pipe] for each push ·
   pipe = [strength, metres further than the first] · skew = how unlike each other the cylinders are, for good [level, degrees], seed = which draw of it ·
   fc, n = where the pressure pulse begins to fall off and how steeply [foot down, foot off] · snap = ms the valve takes to let go · echo = how much its own pipe throws back · bite = how far a strong wave steepens on its way ·
   lift = how loud it stays with the foot off · wild = how unlike one turn is to the next [foot down, foot off, at rest] · miss = how many faces fail to light at rest · ring = what does not move, whatever the revs [Hz, Q, dB] ·
   tail = the last pipe [Hz between its notes, how much comes back] · hiss = the air torn off behind it, and where that sits [level, Hz from, Hz to] ·
   intake = [behind the car, from the seat, [Hz, Q, dB] twice] · valves = [level, Hz] · sing = tones over it: [what it follows, times that, level, at the back, from the seat] (road = Hz for each m/s,
   revs = times a turn, gear = times a turn, stepping with the gear) · turbo = [Hz at rest, Hz it climbs, level, rush] · dump = what the pressure does when the foot comes off ·
   pops = what lights in the pipe then: how many groups, how loud beside the engine (dB), Hz, how hard 0..1, ms · limit = how the red line is held: [times a second, part of it off, what is left, chance of a bang] ·
   up, down = the change of gear, in ms (see model.js) · seat = what the cabin lets through [Hz, level] · gain = evened out by measurement [behind, seat] */
const row = (n, step, pipes, long) => Array.from({ length: n }, (_, i) => [step(i), pipes[i % pipes.length], long[i % long.length]]);

export const MOTORS = {
  // a V8 with its crank pins crosswise and two turbos between the banks: low, wide, uneven
  wedge: {
    red: 7000, idle: 650, turns: 2, cyl: [[0, 0, 0.28], [90, 1, 0.38], [180, 0, 0.38], [270, 0, 0.45], [360, 1, 0.28], [450, 0, 0.33], [540, 1, 0.33], [630, 1, 0.45]], pipe: [[1, 0], [0.75, 0.35]], skew: [0.08, 3], seed: 76,
    fc: 164, n: [1.43, 2.1], snap: 0.12, echo: 0.28, bite: 0.2, lift: 1, wild: [0.035, 0.14, 0.24], ring: [[85, 3, 5], [190, 2, 4], [480, 1.5, 4]], tail: [65, 0.2], hiss: [0.6, 900, 2300],
    intake: [0.1, 0.4, [240, 1.4, 5], [620, 1.6, 4]], valves: [0.02, 3600], sing: [['road', 19, 0.004, 0.2, 1]], turbo: [2400, 3400, 0.012, 0.05], dump: { kind: 'blow', from: 3600, to: 1600, ms: 200, lv: 0.05 },
    pops: { groups: [2, 5], db: 8, hz: 170, hard: 0.25, ms: 9 }, limit: [14, 0.4, 0.22, 0.12],
    up: { box: 'auto', hold: 30, land: 200, line: true, under: 0, settle: 60, hole: [25, 190, 0.62, 70], dim: 0.35, sag: 0.25, burst: { at: -120, p: 1, n: [1, 2], db: -7, hz: 130, hard: 0.08, ms: 22, gap: 26 }, clacks: [] },
    down: { dip: 0, up: 120, back: 150, over: 0.02, load: 0.6, pops: [1, 2], clacks: [] }, seat: [950, 0.4], gain: [0.813, 1.453],
  },
  // six in a row, smooth, one big turbo, and a race gearbox with straight teeth
  yoru: {
    red: 8200, idle: 1050, turns: 2, cyl: [[0, 0, 0.55], [120, 1, 0.6], [240, 0, 0.6], [360, 1, 0.65], [480, 0, 0.65], [600, 1, 0.55]], pipe: [[1, 0], [0.9, 0.12]], skew: [0.07, 3], seed: 34,
    fc: 250, n: [1.52, 1.75], snap: 0.15, echo: 0.28, bite: 0.23, lift: 0.62, wild: [0.03, 0.14, 0.12], ring: [[210, 2, 5], [520, 1.5, 4], [1450, 1.5, 5]], tail: [85, 0.2], hiss: [0.6, 1000, 6000],
    intake: [0.2, 0.6, [420, 1.4, 4], [1700, 1.2, 6]], valves: [0.03, 4000], sing: [['road', 19, 0.004, 0.2, 1], ['revs', 23, 0.013, 0.5, 1.4], ['gear', 14, 0.011, 0.4, 1.3]], turbo: [2100, 4600, 0.03, 0.1], dump: { kind: 'flutter', n: [5, 7], gap: 51, from: 3800, to: 3300, lv: 0.16 },
    pops: { groups: [3, 6], db: 12, hz: 480, hard: 0.6, ms: 6 }, limit: [14, 0.42, 0.12, 0.5],
    up: { box: 'dog', shake: 0.012, hold: 8, land: 62, scale: true, under: 0.03, settle: 100, hole: [0, 65, 0.03, 5], rough: [0.3, 100], burst: { at: 0, p: 0.67, n: [1, 2], db: 14, hz: 480, hard: 0.6, ms: 11, gap: 18 }, clacks: [[0, 'dogs', 0.5], [58, 'engage', 0.8, true]] },
    down: { dip: 0, up: 60, back: 120, over: 0.1, load: 0.8, pops: [0, 1], bang: 0.33, clacks: [[0, 'dogs', 0.5], [30, 'engage', 0.6]] }, seat: [1200, 0.42], gain: [0.886, 1.603],
  },
  // a flat twelve that breathes by itself, four pipes of three: it sings, and you hear the lever in its gate
  vespera: {
    red: 6900, idle: 1000, turns: 2, cyl: row(12, (i) => i * 60, [0, 2, 1, 3], [0.75, 0.79, 0.77]), pipe: [[1, 0], [0.85, 0.1], [0.95, 0.05], [0.8, 0.15]], skew: [0.06, 3], seed: 16,
    fc: 261, n: [1.38, 1.75], snap: 0.14, echo: 0.28, bite: 0.31, lift: 0.9, wild: [0.03, 0.12, 0.12], ring: [[260, 1.5, 5], [620, 1.5, 4], [1250, 1.5, 3]], tail: [70, 0.2], hiss: [0.42, 1100, 5000],
    intake: [0.5, 1.1, [330, 1.3, 6], [580, 1.6, 5]], valves: [0.05, 3400], sing: [['road', 19, 0.004, 0.2, 1], ['revs', 9.5, 0.007, 0.5, 1]], dump: null,
    pops: { groups: [0, 2], db: 5, hz: 420, hard: 0.4, ms: 6 }, limit: [14, 0.38, 0.25, 0],
    up: { box: 'gate', shake: 0.012, hold: 40, land: 160, scale: true, line: true, under: -0.06, settle: 100, hole: [10, 165, 0.6, 80], dim: 1, clacks: [[25, 'clutch', 0.4], [52, 'gate', 0.75, true], [117, 'home', 1, true]] },
    down: { dip: 60, up: 130, back: 200, over: 0.12, load: 0.7, pops: [0, 1], clacks: [[8, 'gate', 0.75], [150, 'home', 1]] }, seat: [1300, 0.45], gain: [0.81, 0.931],
  },
  // a twelve of sixty five degrees on plain pins: it limps by five degrees, a hair, and turns past nine thousand with a motor singing over it
  tenrai: {
    red: 9250, idle: 1000, turns: 2, cyl: row(12, (i) => i * 60 + (i % 2 ? 5 : 0), [0, 1], [0.55]), pipe: [[1, 0], [0.8, -0.22]], skew: [0.06, 3], seed: 27,
    fc: 329, n: [1.26, 1.65], snap: 0.13, echo: 0.28, bite: 0.46, lift: 1, wild: [0.03, 0.12, 0.12], ring: [[480, 1.5, 4], [1100, 1.5, 5], [2500, 1.5, 5]], tail: [92, 0.2], hiss: [0.42, 1300, 7500],
    intake: [0.35, 0.9, [350, 1.4, 5], [1000, 1.6, 4]], climb: [350, 700], valves: [0.03, 4800], sing: [['road', 58, 0.006, 0.6, 1]], dump: null,
    pops: { groups: [1, 3], db: 6, hz: 1300, hard: 0.95, ms: 3 }, limit: [20, 0.36, 0.2, 0.1],
    up: { box: 'twin', shake: 0.012, hold: 0, land: 58, under: 0, settle: 30, hole: [0, 42, 0.48, 6], rough: [0.18, 100], swell: [5, 100], burst: { at: 0, p: 1, n: [1, 1], db: 14, hz: 1500, hard: 1, ms: 6, gap: 14 }, clacks: [] },
    down: { dip: 0, up: 50, back: 80, over: 0.065, load: 0.8, pops: [0, 1], clacks: [] }, seat: [1400, 0.5], gain: [0.551, 0.819],
  },
  // two rotors with three faces each: a port that opens like a door. It stumbles at rest and buzzes like a saw at the top
  ryusei: {
    red: 8600, idle: 1050, turns: 3, rotary: true, cyl: row(6, (i) => i * 180, [0, 1], [0.45, 0.53]), pipe: [[1, 0], [0.88, 0]], skew: [0.12, 5], seed: 96,
    fc: 299, n: [1.24, 1.58], snap: 0.15, echo: 0.28, bite: 0.07, lift: 0.5, wild: [0.05, 0.14, 0.12], miss: 0.2, ring: [[280, 1.5, 4], [800, 1.5, 5], [1800, 1.5, 6]], tail: [60, 0.32], hiss: [0.55, 1100, 7000],
    intake: [0.3, 0.7, [380, 1.4, 4], [4600, 1, 5]], valves: [0, 4000], sing: [['road', 19, 0.004, 0.2, 1]], turbo: [2600, 5200, 0.022, 0.09], dump: { kind: 'both', n: [3, 5], gap: 51, from: 5000, to: 2000, ms: 180, lv: 0.13 },
    pops: { groups: [4, 7], db: 14, hz: 620, hard: 0.8, ms: 6 }, limit: [14, 0.44, 0.1, 0.7],
    up: { box: 'rods', shake: 0.014, hold: 40, land: 200, scale: true, under: 0, settle: 80, hole: [10, 205, 0.55, 60], dim: 1, dump: 30, burst: { at: -110, p: 1, n: [1, 2], db: 4, hz: 620, hard: 0.7, ms: 7, gap: 40 }, clacks: [[70, 'clunk', 0.6, true], [130, 'clunk', 0.8, true]] },
    down: { dip: 20, up: 80, back: 180, over: 0.15, load: 0.75, pops: [2, 4], clacks: [[20, 'clunk', 0.6], [80, 'clunk', 0.7]] }, seat: [1200, 0.42], gain: [0.77, 1.52],
  },
  // a V8 again, but every pipe as long as the next, two big turbos and a hard edge: it barks where the other one rumbles
  skadi: {
    red: 8000, idle: 900, turns: 2, cyl: [[0, 0, 0.5], [90, 0, 0.5], [180, 1, 0.5], [270, 0, 0.5], [360, 1, 0.5], [450, 1, 0.5], [540, 0, 0.5], [630, 1, 0.5]], pipe: [[1, 0], [0.9, 0.1]], skew: [0.06, 2.5], seed: 7,
    fc: 224, n: [1.39, 2.14], snap: 0.12, echo: 0.28, bite: 0.49, lift: 1.45, wild: [0.035, 0.16, 0.3], ring: [[95, 2.5, 5], [330, 2, 4], [700, 1.5, 5]], tail: [70, 0.3], hiss: [0.6, 1000, 6000],
    intake: [0.22, 0.6, [300, 1.3, 4], [900, 1.3, 5]], valves: [0.08, 3300], sing: [['road', 19, 0.004, 0.2, 1]], turbo: [1900, 5400, 0.024, 0.14], light: true, dump: { kind: 'blow', from: 5000, to: 2000, ms: 180, lv: 0.17 },
    pops: { groups: [3, 5], db: 10, hz: 280, hard: 0.5, ms: 8 }, limit: [14, 0.42, 0.14, 0.4],
    up: { box: 'twin', shake: 0.012, hold: 0, land: 58, steep: true, under: 0.02, settle: 130, hole: [0, 60, 0.3, 10], dump: 30, puff: 0.35, rough: [0.4, 130], swell: [3, 130], burst: { at: 4, p: 1, n: [4, 5], db: 5, hz: 240, hard: 0.35, ms: 8, gap: 21 }, clacks: [[56, 'thud', 1]] },
    down: { dip: 0, up: 70, back: 130, over: 0.05, load: 0.75, pops: [1, 3], clacks: [[4, 'thud', 0.7]] }, seat: [1050, 0.42], gain: [0.686, 1.194],
  },
  // a wide V6, evenly spaced, three to a turn: one clean chord, with a motor between it and the gearbox
  aliseo: {
    red: 8500, idle: 1000, turns: 2, cyl: row(6, (i) => i * 120, [0, 1], [0.33]), pipe: [[1, 0], [0.86, 0.1]], skew: [0.05, 2], seed: 22,
    fc: 311, n: [1.1, 2.16], snap: 0.12, echo: 0.28, bite: 0.24, lift: 1.1, wild: [0.022, 0.12, 0.1], ring: [[230, 2, 5], [850, 1.5, 4], [1700, 1.5, 4]], tail: [93, 0.2], hiss: [0.45, 1200, 6500],
    intake: [0.14, 0.6, [360, 1.5, 5], [760, 1.5, 4]], valves: [0.03, 4400], sing: [['road', 19, 0.004, 0.2, 1], ['revs', 26, 0.006, 0.7, 1.1]], turbo: [3000, 5200, 0.011, 0.05], dump: { kind: 'blow', from: 6000, to: 3000, ms: 120, lv: 0.035 },
    pops: { groups: [0, 2], db: 5, hz: 700, hard: 0.6, ms: 5 }, limit: [20, 0.36, 0.22, 0],
    up: { box: 'twin', shake: 0.012, hold: 0, land: 52, under: 0, settle: 20, hole: [0, 32, 0.6, 6], swell: [3, 70], burst: { at: 10, p: 1, n: [1, 1], db: 4, hz: 1700, hard: 1, ms: 4, gap: 14 }, clacks: [] },
    down: { dip: 0, up: 50, back: 80, over: 0.05, load: 0.8, pops: [0, 0], clacks: [] }, seat: [1300, 0.5], gain: [0.724, 1.105],
  },
  // four in a row, tiny and very fast, with the airbox under your chin
  bike: {
    red: 14600, idle: 1270, turns: 2, cyl: row(4, (i) => i * 180, [0, 1], [0.38]), pipe: [[1, 0], [0.92, 0.03]], skew: [0.05, 3], seed: 69,
    fc: 298, n: [1.32, 2.14], snap: 0.12, echo: 0.28, bite: 0.41, lift: 1.1, wild: [0.02, 0.14, 0.17], ring: [[220, 1.5, 4], [380, 1.5, 4], [1700, 1.2, 3]], tail: [148, 0.2], hiss: [0.5, 1300, 8000],
    intake: [0.35, 1.1, [300, 1.3, 6], [480, 1.6, 5]], valves: [0.03, 5200], sing: [['revs', 21.5, 0.006, 0.5, 1], ['road', 22, 0.004, 0.4, 0.8]], dump: null,
    pops: { groups: [0, 2], db: 5, hz: 700, hard: 0.7, ms: 4 }, limit: [20, 0.4, 0.12, 0.05],
    up: { box: 'quick', shake: 0.01, hold: 30, land: 55, scale: true, under: 0.015, settle: 80, hole: [0, 46, 0.03, 3], rough: [0.1, 90], swell: [4, 110], air: [5, 90], burst: { at: 0, p: 0.5, n: [1, 1], db: 12, hz: 1900, hard: 1, ms: 9, gap: 14 }, clacks: [[0, 'tick', 0.6]] },
    down: { dip: 0, up: 90, back: 170, over: 0.14, load: 0.7, pops: [0, 0], clacks: [[0, 'tick', 0.4]] }, seat: [1800, 0.62], gain: [0.645, 0.75],
  },
};

/** an engine nobody has written a sheet for: made from the loops' own numbers (voices.js), so that a new car is never silent */
export function motorFor(id, v) {
  if (MOTORS[id]) return MOTORS[id]; if (!v) return MOTORS.wedge; const like = MOTORS[v.box === 'dog' ? 'yoru' : v.box === 'gate' ? 'vespera' : v.box === 'quick' ? 'bike' : 'aliseo'], fc = Math.max(110, Math.min(380, 5200 / (v.edge + 6)));
  return MOTORS[id] = { ...like, gain: like.gain.map((g) => g * 0.75), red: v.red, idle: v.idle, turns: 2, rotary: false, miss: 0, cyl: v.fire.map(([at, w], i) => [at * 720, i, 0.4]), pipe: v.fire.map(([, w]) => [w, 0]), skew: [v.own * 0.5, v.own * 14], fc, wild: [Math.min(0.05, v.rough[0]), Math.min(0.16, v.rough[1]), Math.min(0.16, v.rough[1])],
    ring: [v.pipe[0], v.pipe[1], [2400, 1, 2]], hiss: [2.2 * v.rasp[0], 1000, 6000], sing: v.whine ? [[v.whine[2], v.whine[0], 0.02 * v.whine[1], 0.6, 1]] : [], turbo: v.turbo ? [v.turbo[0], v.turbo[1], 0.024 * v.turbo[2], 0.08] : null, dump: v.dump ? { kind: 'blow', from: 5000, to: 1800, ms: 180, lv: 0.1 } : null, pops: { ...like.pops, db: 4 + 6 * v.crackle, groups: v.crackle ? [1, 3] : [0, 0] } };
}

/** the revs a needle at 0..1 stands for. A straight line, so a change of gear is a true interval, except near rest, where it settles to the idle */
export function revsAt(m, r) { const k = 0.32, x = r > 0 ? r : 0; return x >= k ? x * m.red : m.idle + (k * m.red - m.idle) * Math.max(0, (x - 0.15) / (k - 0.15)); }
