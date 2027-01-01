// What each engine is made of, for the model in model.js: when its cylinders fire, how long its pipes are, what rings, what whistles, and what its gearbox does. Numbers only.
import { hide } from '../white.js';
/* red, idle = revs a minute · turns = turns of the shaft until the pattern comes round again · cyl = [degrees, pipe, metres of its own pipe] for each push ·
   pipe = [strength, metres further than the first] · skew = how unlike each other the cylinders are, for good [level, degrees], seed = which draw of it ·
   fc, n = where the pressure pulse begins to fall off and how steeply [foot down, foot off] · snap = ms the valve takes to let go · echo = how much its own pipe throws back · bite = how far a strong wave steepens on its way ·
   lift = how loud it stays with the foot off · over = what the foot off does to the firing: [each cylinder its own way, one bank under the other, how much of the slow push is left] · purr = how loud it is at rest · wild = how unlike one turn is to the next [foot down, foot off, at rest] · miss = how many faces fail to light at rest · ring = what does not move, whatever the revs [Hz, Q, dB] ·
   tail = the last pipe [Hz between its notes, how much comes back] · hiss = the air torn off behind it, and where that sits [level, Hz from, Hz to, Hz where it falls off for good] ·
   lung = how much the second bank draws beside the first · brap = how much noise a rough edge brings · intake = [behind the car, from the seat, [Hz, Q, dB] twice] · valves = [level, Hz] · sing = tones over it: [what it follows, times that, level, at the back, from the seat] (road = Hz for each m/s,
   revs = times a turn, gear = times a turn, stepping with the gear) · turbo = [Hz at rest, Hz it climbs, level, rush] · dump = what the pressure does when the foot comes off ·
   pops = what lights in the pipe then: how many groups, how loud beside the engine (dB), Hz, how hard 0..1, ms · limit = how the red line is held: [times a second, part of it off, what is left, chance of a bang] ·
   flap = a lid in the pipe: [shut up to these revs, open from these, how much of fc is left while shut] · first = a big gearbox: [what is struck as it moves off, level, how much harder first to second is] ·
   up, down = the change of gear, in ms (see model.js) · seat = what the cabin lets through [Hz, level] · gain = evened out by measurement [behind, seat] ·
   hum = a machine without cylinders (hum.js), top = its top speed in m/s: at = Hz at rest, rise = octaves up to the top, step = [half tones to a step, how much of a step it glides], other = the second motor beside the first, beat = [Hz apart at rest, at the top, level of the second],
   off, on = how strong each overtone is, foot off and down, growl = [depth, times a turn], choir = [overtone, level] of each voice, wide = how far its two singers stand apart, throat = three Hz that do not move and what gets past them,
   whine = the turbine [Hz at rest, Hz it climbs, level, breath, s it takes], lift = the note of the dynamo [from, to (times the hum), s, level], air = [wind, tyre], ratchet = the brake [a second at rest, more at the top, Hz, level], thud = leaving hard [Hz, level, ms], seat = the same from the saddle [hum, voices, turbine, air] */
const row = (n, step, pipes, long) => Array.from({ length: n }, (_, i) => [step(i), pipes[i % pipes.length], long[i % long.length]]);

/** what a machine without cylinders leaves empty */
const STILL = { turns: 1, cyl: [], pipe: [[1, 0]], skew: [0, 0], seed: 1, fc: 200, n: [1, 1], snap: 0.1, echo: 0, bite: 0, lift: 1, over: [0, 0, 1], wild: [0, 0, 0], ring: [[200, 1, 0], [400, 1, 0], [800, 1, 0]], tail: [100, 0], hiss: [0, 1000, 5000], intake: [0, 0, [300, 1, 0], [600, 1, 0]], valves: [0, 3000], sing: [], dump: null, pops: { groups: [0, 0], db: 0, hz: 400, hard: 0, ms: 5 }, limit: [14, 0, 1, 0], up: null, down: null, seat: [1000, 1] };

export const MOTORS = {
  // a V8 with its crank pins crosswise and two turbos between the banks: low, wide, uneven
  wedge: {
    red: 7000, idle: 650, turns: 2, cyl: [[0, 0, 0.28], [90, 1, 0.38], [180, 0, 0.38], [270, 0, 0.45], [360, 1, 0.28], [450, 0, 0.33], [540, 1, 0.33], [630, 1, 0.45]], pipe: [[1, 0], [0.89, 0.41]], skew: [0.03, 3], seed: 76,
    fc: 143, n: [1.53, 2.1], snap: 0.12, echo: 0.28, bite: 0.061, lift: 1, over: [0.25, 0, 0.9], purr: 2.67, wild: [0.035, 0.29, 0.24], ring: [[97.7, 3, 3], [314, 2, 2], [480, 1.5, 4]], tail: [81.5, 0.05], hiss: [0.72, 900, 2300, 1200],
    intake: [0.1, 0.4, [240, 1.4, 5], [620, 1.6, 4]], valves: [0.02, 3600], sing: [['road', 19, 0.004, 0.2, 1]], turbo: [2400, 3400, 0.009, 0.05], dump: { kind: 'blow', from: 3600, to: 1600, ms: 200, lv: 0.05 },
    pops: { groups: [2, 5], db: 8, hz: 170, hard: 0.25, ms: 9 }, limit: [14, 0.4, 0.22, 0.12],
    up: { box: 'auto', hold: 30, land: 200, line: true, under: 0, settle: 60, hole: [25, 190, 0.62, 70], dim: 0.35, sag: 0.25, burst: { at: -120, p: 1, n: [1, 2], db: -7, hz: 130, hard: 0.08, ms: 22, gap: 26 }, clacks: [] },
    down: { dip: 0, up: 120, back: 150, over: 0.02, load: 0.6, pops: [1, 2], clacks: [] }, seat: [950, 0.4], gain: [1.018, 1.635],
  },
  // six in a row, smooth, one big turbo, and a race gearbox with straight teeth
  yoru: {
    red: 8200, idle: 1050, turns: 2, cyl: [[0, 0, 0.55], [120, 1, 0.6], [240, 0, 0.6], [360, 1, 0.65], [480, 0, 0.65], [600, 1, 0.55]], pipe: [[1, 0], [0.76, 0.3]], skew: [0.1, 3], seed: 34,
    fc: 331, n: [1.52, 1.39], snap: 0.15, echo: 0.28, bite: 0.42, lift: 0.397, over: [0.6, 0.12, 1], purr: 1.19, wild: [0.045, 0.29, 0.22], ring: [[138, 3, 2], [464, 1.5, 6], [1450, 1.5, 5]], tail: [75.9, 0.1], hiss: [0.72, 1000, 6000, 1500],
    intake: [0.2, 0.6, [420, 1.4, 4], [1700, 1.2, 6]], valves: [0.03, 4000], sing: [['road', 19, 0.004, 0.2, 1], ['revs', 23, 0.013, 0.5, 1.4], ['gear', 14, 0.011, 0.4, 1.3]], turbo: [2100, 4600, 0.017, 0.1], dump: { kind: 'flutter', n: [5, 7], gap: 51, from: 3800, to: 3300, lv: 0.16 },
    pops: { groups: [3, 6], db: 12, hz: 480, hard: 0.6, ms: 6 }, limit: [14, 0.42, 0.12, 0.5],
    up: { box: 'dog', shake: 0.012, hold: 8, land: 62, scale: true, under: 0.03, settle: 100, hole: [0, 65, 0.03, 5], rough: [0.3, 100], burst: { at: 0, p: 0.67, n: [1, 2], db: 14, hz: 480, hard: 0.6, ms: 11, gap: 18 }, clacks: [[7, 'dogs', 2.2], [58, 'engage', 1.3, true]] },
    down: { dip: 0, up: 60, back: 120, over: 0.1, load: 0.8, pops: [0, 1], bang: 0.33, clacks: [[0, 'dogs', 0.5], [30, 'engage', 0.6]] }, seat: [1200, 0.42], gain: [0.964, 1.603],
  },
  // a flat twelve that breathes by itself, four pipes of three: it sings, and you hear the lever in its gate
  vespera: {
    red: 6900, idle: 1000, turns: 2, cyl: row(12, (i) => i * 60, [0, 2, 1, 3], [0.75, 0.79, 0.77]), pipe: [[1, 0], [0.85, 0.1], [0.95, 0.05], [0.8, 0.15]], skew: [0.09, 3], seed: 16,
    fc: 300, n: [1.38, 1.93], snap: 0.14, echo: 0.28, bite: 0.7, lift: 0.72, over: [0.25, 0.02, 0.65], purr: 1.70, wild: [0.03, 0.22, 0.12], ring: [[171, 1.5, 3], [694, 1.5, 6], [1250, 1.5, 3]], tail: [70, 0.1], hiss: [0.5, 1100, 5000, 1700],
    intake: [0.5, 1.1, [330, 1.3, 6], [580, 1.6, 5]], valves: [0.05, 3400], sing: [['road', 19, 0.004, 0.2, 1], ['revs', 9.5, 0.007, 0.5, 1]], dump: null,
    pops: { groups: [0, 2], db: 5, hz: 420, hard: 0.4, ms: 6 }, limit: [14, 0.38, 0.25, 0],
    up: { box: 'gate', shake: 0.012, hold: 40, land: 160, scale: true, line: true, under: -0.06, settle: 100, hole: [10, 165, 0.6, 80], dim: 1, clacks: [[25, 'clutch', 0.4], [52, 'gate', 0.75, true], [117, 'home', 1, true]] },
    down: { dip: 60, up: 130, back: 200, over: 0.12, load: 0.7, pops: [0, 1], clacks: [[8, 'gate', 0.75], [150, 'home', 1]] }, seat: [1300, 0.45], gain: [0.776, 0.982],
  },
  // a twelve of sixty five degrees on plain pins: it limps by five degrees, a hair, and turns past nine thousand with a motor singing over it
  tenrai: {
    red: 9250, idle: 1000, turns: 2, cyl: row(12, (i) => i * 60 + (i % 2 ? 5 : 0), [0, 1], [0.55]), pipe: [[1, 0], [0.6, -0.22]], skew: [0.03, 3], seed: 27,
    fc: 378, n: [1.26, 1.47], snap: 0.13, echo: 0.28, bite: 0.7, lift: 0.512, over: [0.6, 0, 0.9], purr: 1.63, wild: [0.045, 0.22, 0.12], ring: [[500, 1.5, 5], [1100, 1.5, 3], [2500, 1.5, 5]], tail: [92, 0.2], hiss: [0.5, 1300, 7500, 2000],
    lung: 0.4, intake: [0.35, 0.9, [350, 1.4, 5], [1000, 1.6, 4]], climb: [350, 700], valves: [0.03, 4800], sing: [['road', 58, 0.006, 0.6, 1]], dump: null,
    pops: { groups: [1, 3], db: 6, hz: 1300, hard: 0.95, ms: 3 }, limit: [20, 0.36, 0.2, 0.1],
    up: { box: 'twin', shake: 0.012, hold: 0, land: 58, under: 0, settle: 30, hole: [0, 42, 0.48, 6], rough: [0.34, 115], swell: [5, 110], burst: { at: 0, p: 1, n: [1, 1], db: 14, hz: 1500, hard: 1, ms: 6, gap: 14 }, clacks: [] },
    down: { dip: 0, up: 50, back: 80, over: 0.065, load: 0.8, pops: [0, 1], clacks: [] }, seat: [1400, 0.5], gain: [0.623, 0.96],
  },
  // two rotors with three faces each: a port that opens like a door. It stumbles at rest and buzzes like a saw at the top
  ryusei: {
    red: 8600, idle: 1050, turns: 3, rotary: true, cyl: row(6, (i) => i * 180, [0, 1], [0.45, 0.53]), pipe: [[1, 0], [0.95, 0.06]], skew: [0.09, 5], seed: 96,
    fc: 299, n: [1.14, 1.22], snap: 0.15, echo: 0.28, bite: 0.095, lift: 0.4, over: [0.55, 0.02, 0.65], purr: 1.98, wild: [0.05, 0.14, 0.12], miss: 0.2, ring: [[322, 1.9, 3], [800, 1.5, 6], [1800, 1.5, 6]], tail: [60, 0.2], hiss: [0.66, 1100, 7000, 1700],
    intake: [0.3, 0.7, [380, 1.4, 4], [4600, 1, 5]], valves: [0, 4000], sing: [['road', 19, 0.004, 0.2, 1]], turbo: [2600, 5200, 0.014, 0.09], dump: { kind: 'both', n: [3, 5], gap: 51, from: 5000, to: 2000, ms: 180, lv: 0.13 },
    pops: { groups: [4, 7], db: 14, hz: 620, hard: 0.8, ms: 6 }, limit: [14, 0.44, 0.1, 0.7],
    up: { box: 'rods', shake: 0.014, hold: 40, land: 200, scale: true, under: 0, settle: 80, hole: [10, 205, 0.55, 60], dim: 1, dump: 30, burst: { at: -110, p: 1, n: [1, 2], db: 4, hz: 620, hard: 0.7, ms: 7, gap: 40 }, clacks: [[70, 'clunk', 0.6, true], [130, 'clunk', 0.8, true]] },
    down: { dip: 20, up: 80, back: 180, over: 0.15, load: 0.75, pops: [2, 4], clacks: [[20, 'clunk', 0.6], [80, 'clunk', 0.7]] }, seat: [1200, 0.42], gain: [0.801, 1.578],
  },
  // a V8 again, but every pipe as long as the next, two big turbos and a hard edge: it barks where the other one rumbles
  skadi: {
    red: 8000, idle: 900, turns: 2, cyl: [[0, 0, 0.5], [90, 0, 0.5], [180, 1, 0.5], [270, 0, 0.5], [360, 1, 0.5], [450, 1, 0.5], [540, 0, 0.5], [630, 1, 0.5]], pipe: [[1, 0], [0.9, 0.16]], skew: [0.03, 2.5], seed: 7,
    fc: 258, n: [1.29, 2.2], snap: 0.12, echo: 0.28, bite: 0.49, lift: 1.45, over: [0.35, 0.12, 1], purr: 5.20, wild: [0.035, 0.16, 0.3], ring: [[82.4, 2.9, 3.5], [464, 2, 3], [700, 1.5, 5]], tail: [110, 0.04], hiss: [0.72, 1000, 6000, 1500],
    intake: [0.22, 0.6, [300, 1.3, 4], [900, 1.3, 5]], valves: [0.08, 3300], sing: [['road', 19, 0.004, 0.2, 1]], turbo: [1900, 5400, 0.015, 0.14], light: true, dump: { kind: 'blow', from: 5000, to: 2000, ms: 180, lv: 0.17 },
    pops: { groups: [3, 5], db: 10, hz: 280, hard: 0.5, ms: 8 }, limit: [14, 0.42, 0.14, 0.4],
    up: { box: 'twin', shake: 0.012, hold: 0, land: 58, steep: true, under: 0.02, settle: 130, hole: [0, 60, 0.3, 10], dump: 30, puff: 0.35, rough: [0.4, 130], swell: [3, 130], burst: { at: 4, p: 1, n: [4, 5], db: 5, hz: 240, hard: 0.35, ms: 8, gap: 21 }, clacks: [[56, 'thud', 1]] },
    down: { dip: 0, up: 70, back: 130, over: 0.05, load: 0.75, pops: [1, 3], clacks: [[4, 'thud', 0.7]] }, seat: [1050, 0.42], gain: [0.734, 1.192],
  },
  // a wide V6, evenly spaced, three to a turn: one clean chord, with a motor between it and the gearbox
  aliseo: {
    red: 8500, idle: 1000, turns: 2, cyl: row(6, (i) => i * 120, [0, 1], [0.33]), pipe: [[1, 0], [0.79, -0.02]], skew: [0.03, 2], seed: 22,
    fc: 270, n: [1, 2.2], snap: 0.12, echo: 0.28, bite: 0.178, lift: 1.1, over: [0.6, 0.22, 1], purr: 4.80, wild: [0.055, 0.27, 0.1], ring: [[230, 2.8, 1.5], [759, 1.5, 6], [1700, 1.5, 4]], tail: [93, 0.1], hiss: [0.54, 1200, 6500, 1800],
    intake: [0.14, 0.6, [360, 1.5, 5], [760, 1.5, 4]], valves: [0.03, 4400], sing: [['road', 19, 0.004, 0.2, 1], ['revs', 26, 0.006, 0.7, 1.1]], turbo: [3000, 5200, 0.0085, 0.05], dump: { kind: 'blow', from: 6000, to: 3000, ms: 120, lv: 0.035 },
    pops: { groups: [0, 2], db: 5, hz: 700, hard: 0.6, ms: 5 }, limit: [20, 0.36, 0.22, 0],
    up: { box: 'twin', shake: 0.012, hold: 0, land: 52, under: 0, settle: 20, hole: [0, 32, 0.6, 6], swell: [3, 70], burst: { at: 10, p: 1, n: [1, 1], db: 4, hz: 1700, hard: 1, ms: 4, gap: 14 }, clacks: [] },
    down: { dip: 0, up: 50, back: 80, over: 0.05, load: 0.55, pops: [0, 0], clacks: [] }, seat: [1300, 0.5], gain: [0.748, 1.161],
  },
  // a V8 on a flat crank: its two banks take turns, a push every quarter turn, so each bank is a four of its own and nothing burbles. Four short pipes a side run straight up and end behind your
  // head: hard and bright. A motor on the shaft and one in front sing with the road
  sturm: {
    red: 9150, idle: 950, turns: 2, cyl: row(8, (i) => i * 90, [0, 1], [0.36, 0.38]), pipe: [[1, 0], [0.8, 0.12]], skew: [0.05, 3], seed: 18,
    fc: 345, n: [1.1, 1.6], snap: 0.1, echo: 0.28, bite: 0.8, lift: 0.7, over: [0.5, 0.18, 0.8], purr: 2.4, wild: [0.045, 0.2, 0.14], ring: [[205, 1.5, 3], [880, 1.5, 6], [2050, 1.5, 5]], tail: [148, 0.08], hiss: [0.58, 1300, 7500, 2000],
    intake: [0.3, 1, [310, 1.4, 5], [840, 1.6, 5]], valves: [0.04, 4600], sing: [['road', 64, 0.006, 0.6, 1]], dump: null,
    pops: { groups: [2, 4], db: 8, hz: 900, hard: 0.85, ms: 4 }, limit: [18, 0.4, 0.16, 0.25],
    up: { box: 'twin', shake: 0.012, hold: 0, land: 54, under: 0, settle: 25, hole: [0, 40, 0.42, 6], rough: [0.3, 100], swell: [4, 95], burst: { at: 2, p: 1, n: [1, 2], db: 11, hz: 1000, hard: 0.9, ms: 6, gap: 15 }, clacks: [] },
    down: { dip: 0, up: 52, back: 85, over: 0.075, load: 0.8, pops: [0, 2], clacks: [] }, seat: [1500, 0.55], gain: [0.505, 0.762],
  },
  // sixteen in four banks: a push every eighth of a turn, so its note stands where a V8 has it an octave lower. Four turbos, two after the other two, and a great deal of air let go when the foot comes off
  colosse: {
    red: 6700, idle: 800, turns: 2, cyl: row(16, (i) => i * 45, [0, 1], [0.4, 0.42, 0.43, 0.41]), pipe: [[1, 0], [0.86, 0.1]], skew: [0.03, 2], seed: 16,
    fc: 210, n: [1.05, 2.1], snap: 0.12, echo: 0.28, bite: 0.4, lift: 1.2, over: [0.4, 0.14, 1], purr: 3.4, wild: [0.035, 0.18, 0.2], ring: [[92, 2.6, 3], [410, 2, 4], [980, 1.5, 5]], tail: [84, 0.05], hiss: [0.7, 900, 5000, 1500],
    intake: [0.3, 0.8, [240, 1.3, 5], [720, 1.3, 5]], valves: [0.05, 3000], sing: [['road', 17, 0.003, 0.2, 1]], turbo: [1500, 4300, 0.018, 0.2], dump: { kind: 'blow', from: 4200, to: 1500, ms: 260, lv: 0.2 },
    pops: { groups: [1, 3], db: 9, hz: 260, hard: 0.45, ms: 9 }, limit: [14, 0.42, 0.16, 0.3],
    up: { box: 'twin', shake: 0.01, hold: 0, land: 60, steep: true, under: 0.01, settle: 90, hole: [0, 52, 0.36, 8], dump: 34, puff: 0.3, rough: [0.3, 120], swell: [3, 120], burst: { at: 4, p: 1, n: [2, 3], db: 5, hz: 220, hard: 0.35, ms: 8, gap: 20 }, clacks: [[58, 'thud', 0.8]] },
    down: { dip: 0, up: 74, back: 130, over: 0.05, load: 0.75, pops: [0, 2], clacks: [[4, 'thud', 0.6]] }, seat: [1000, 0.45], gain: [0.6, 0.95],
  },
  // a narrow V of sixty five degrees over a plain flat crank: two pushes half a turn apart from one bank, then the same two from the other, sixty five degrees late. A four with a limp:
  // its note is still there, but the growl beside it (one and a half, two and a half, three and a half times a turn) is louder. One pipe for all of them, long and wide
  bike: {
    red: 13600, idle: 1400, turns: 2, cyl: [[0, 0, 0.42], [180, 0, 0.46], [425, 1, 0.36], [605, 1, 0.4]], pipe: [[1, 0], [0.94, 0.08]], skew: [0.05, 3], seed: 65,
    fc: 330, n: [1.0, 1.7], snap: 0.11, echo: 0.24, bite: 0.9, lift: 0.9, over: [0.35, 0.18, 0.7], purr: 3.8, wild: [0.045, 0.22, 0.2], ring: [[225, 1.3, 2], [760, 1.3, 6], [1600, 1.2, 5]], tail: [112, 0.07], hiss: [0.64, 1050, 6200, 1500],
    intake: [0.34, 1.1, [250, 1.3, 6], [540, 1.6, 5]], valves: [0.04, 4300], sing: [['revs', 17, 0.006, 0.5, 1], ['road', 22, 0.004, 0.4, 0.8]], dump: null,
    pops: { groups: [1, 3], db: 9, hz: 330, hard: 0.5, ms: 7 }, limit: [16, 0.4, 0.12, 0.3],
    up: { box: 'quick', shake: 0.012, hold: 24, land: 52, scale: true, under: 0.015, settle: 80, hole: [0, 43, 0.03, 3], rough: [0.18, 95], swell: [4, 110], air: [4, 90], burst: { at: 0, p: 0.8, n: [1, 1], db: 12, hz: 620, hard: 0.8, ms: 10, gap: 14 }, clacks: [[4, 'tick', 2]] },
    down: { dip: 0, up: 85, back: 165, over: 0.15, load: 0.78, pops: [0, 2], clacks: [[0, 'tick', 0.45]] }, seat: [1550, 0.6], gain: [0.41, 0.473],
  },
  // a wide four whose crank pins stand seventy degrees apart: it fires like two twins, one shortly after the other, then a long nothing. Uneven and dry low down, a hard howl at the top
  veleno: {
    red: 14000, idle: 1450, turns: 2, cyl: [[0, 0, 0.38], [90, 1, 0.3], [290, 0, 0.42], [380, 1, 0.34]], pipe: [[1, 0], [0.89, 0.08]], skew: [0.04, 3], seed: 10,
    fc: 305, n: [1.1, 1.5], snap: 0.09, echo: 0.15, bite: 0.87, lift: 0.65, over: [0.4, 0.14, 0.5], purr: 3.1, wild: [0.045, 0.22, 0.2], ring: [[282, 1.2, 1.5], [620, 1.5, 6.8], [1500, 1.3, 6]], tail: [141, 0.05], hiss: [0.62, 1200, 7500, 1800],
    intake: [0.32, 1.05, [280, 1.3, 6], [640, 1.6, 5]], valves: [0.045, 4600], sing: [['revs', 19, 0.005, 0.5, 1], ['road', 22, 0.004, 0.4, 0.8]], dump: null,
    pops: { groups: [1, 3], db: 8, hz: 420, hard: 0.6, ms: 6 }, limit: [18, 0.4, 0.12, 0.25],
    up: { box: 'quick', shake: 0.012, hold: 22, land: 48, scale: true, under: 0.015, settle: 80, hole: [0, 40, 0.03, 3], rough: [0.16, 90], swell: [4, 110], air: [4, 90], burst: { at: 0, p: 0.7, n: [1, 1], db: 12, hz: 900, hard: 0.9, ms: 9, gap: 14 }, clacks: [[3, 'tick', 2]] },
    down: { dip: 0, up: 75, back: 150, over: 0.14, load: 0.75, pops: [0, 2], clacks: [[0, 'tick', 0.5]] }, seat: [1700, 0.6], gain: [0.435, 0.503],
  },
  // four in a row on a flat crank, one push every half turn, the outer two into one pipe and the inner two into the other: nothing between the notes, a turbine low down and a howl at the top.
  // Its pipes are short and end in four small mouths, so it is thin where the V fours are thick, and bright. Towards ten thousand revs its breath is let go (flap) and it opens up
  diva: {
    red: 13500, idle: 1200, turns: 2, cyl: [[0, 0, 0.32], [180, 1, 0.33], [360, 0, 0.32], [540, 1, 0.33]], pipe: [[1, 0], [0.93, 0.03]], skew: [0.025, 1.5], seed: 41,
    fc: 420, n: [0.95, 1.5], snap: 0.08, echo: 0.2, bite: 1, lift: 0.6, over: [0.5, 0.12, 0.75], purr: 3.4, wild: [0.045, 0.22, 0.15], ring: [[450, 1.3, 2], [1150, 1.4, 6.5], [2600, 1.3, 6]], tail: [172, 0.06], hiss: [0.5, 1700, 9000, 2600], flap: [8600, 10400, 0.52], first: ['clunk', 1.5, 1.4],
    intake: [0.3, 1, [430, 1.3, 5], [980, 1.5, 6]], valves: [0.05, 5200], sing: [['revs', 21, 0.006, 0.5, 1], ['road', 24, 0.004, 0.4, 0.8]], dump: null,
    pops: { groups: [1, 2], db: 8, hz: 760, hard: 0.8, ms: 4 }, limit: [19, 0.4, 0.12, 0.2],
    up: { box: 'quick', shake: 0.012, hold: 20, land: 44, scale: true, under: 0.01, settle: 70, hole: [0, 38, 0.03, 3], rough: [0.14, 80], swell: [4, 100], air: [4, 80], burst: { at: 0, p: 0.75, n: [1, 1], db: 12, hz: 1300, hard: 0.95, ms: 6, gap: 12 }, clacks: [[3, 'tick', 2]] },
    down: { dip: 0, up: 70, back: 140, over: 0.13, load: 0.5, pops: [0, 1], clacks: [[0, 'tick', 0.5]] }, seat: [1900, 0.6], gain: [0.43, 0.71],
  },
  // one motor, no gears: a deep clean hum of two near tones that climbs by whole steps, voices over it that open with the foot, and a sinking note when it lets go
  vektor: { ...STILL, red: 9600, idle: 600, top: 116.7, hum: {
    at: 52, rise: 2.1, step: [2, 0.22], other: 1, beat: [0.6, 2.6, 0.42], off: [0.5, 0.42, 0.12, 0.05, 0.02, 0.01], on: [0.6, 0.62, 0.3, 0.2, 0.09, 0.05], growl: [0, 1], wide: 0.0032, choir: [[4, 0.15], [6, 0.17], [8, 0.14], [9, 0.11], [12, 0.1], [16, 0.05]], throat: [620, 1080, 2300, 0.18],
    lift: [3, 1.5, 0.9, 0.34], air: [1.6, 0.26], seat: [1.05, 1.1, 1, 0.7] }, gain: [0.311, 0.263] },
  // two motors that turn against each other, never quite in step: that is the growl. A turbine comes late over it, the brake rattles like a pawl, and leaving hard it kicks
  kurenai: { ...STILL, red: 6400, idle: 420, top: 111.1, hum: {
    at: 34, rise: 1.8, step: null, other: 1.031, beat: [0.9, 2.2, 0.9], off: [0.4, 0.4, 0.26, 0.16, 0.08, 0.05, 0.02, 0.01, 0, 0], on: [0.6, 0.64, 0.52, 0.42, 0.3, 0.22, 0.15, 0.1, 0.06, 0.035], growl: [0.42, 0.5], wide: 0.004, choir: [[7, 0.05], [10.5, 0.05], [14, 0.035]], throat: [430, 900, 1700, 0.25], whine: [760, 1900, 0.075, 0.3, 0.45],
    lift: [3.5, 2, 0.6, 0.16], air: [1.4, 0.3], ratchet: [9, 26, 720, 1.1], thud: [58, 2.7, 85], seat: [1.1, 0.9, 0.7, 0.7] }, gain: [0.214, 0.174] },
};
hide(MOTORS, MOTORS.vektor);
// the machine in the race of light growls and has no note (growl.js): at = Hz of the rotor at rest, rise = octaves up to the top, body = its four low tones, teeth = [Hz they reach at rest, more with foot and speed, more with the boost, level], breath = how far it heaves, air = the rush of the boost, purr = how loud the light hum over it is (growl.js, PURR). Not one of the list: nobody picks it
Object.defineProperty(MOTORS, 'light', { value: { ...STILL, red: 9600, idle: 600, top: 122, hum: { growls: true, at: 43, rise: 0.83, body: [0.5, 0.42, 0.3, 0.24], teeth: [260, 440, 620, 5], breath: 0.12, air: 0.08, purr: 0.2 }, gain: [0.184, 0.166] } });

/** an engine nobody has written a sheet for: made from the loops' own numbers (voices.js), so that a new car is never silent */
export function motorFor(id, v) {
  if (MOTORS[id]) return MOTORS[id]; if (!v) return MOTORS.wedge; const like = MOTORS[v.box === 'dog' ? 'yoru' : v.box === 'gate' ? 'vespera' : v.box === 'quick' ? 'bike' : 'aliseo'], fc = Math.max(110, Math.min(380, 5200 / (v.edge + 6)));
  return MOTORS[id] = { ...like, gain: like.gain.map((g) => g * 0.62), purr: 6, red: v.red, idle: v.idle, turns: 2, rotary: false, miss: 0, cyl: v.fire.map(([at, w], i) => [at * 720, i, 0.4]), pipe: v.fire.map(([, w]) => [w, 0]), skew: [v.own * 0.5, v.own * 14], fc, wild: [Math.min(0.05, v.rough[0]), Math.min(0.16, v.rough[1]), Math.min(0.16, v.rough[1])],
    ring: [v.pipe[0], v.pipe[1], [2400, 1, 2]], hiss: [2.6 * v.rasp[0], 1000, 6000, 1700], sing: v.whine ? [[v.whine[2], v.whine[0], 0.02 * v.whine[1], 0.6, 1]] : [], turbo: v.turbo ? [v.turbo[0], v.turbo[1], 0.024 * v.turbo[2], 0.08] : null, dump: v.dump ? { kind: 'blow', from: 5000, to: 1800, ms: 180, lv: 0.1 } : null, pops: { ...like.pops, db: 4 + 6 * v.crackle, groups: v.crackle ? [1, 3] : [0, 0] } };
}

/** the revs a needle at 0..1 stands for. A straight line, so a change of gear is a true interval, except near rest, where it settles to the idle */
export function revsAt(m, r) { const k = 0.32, x = r > 0 ? r : 0; return x >= k ? x * m.red : m.idle + (k * m.red - m.idle) * Math.max(0, (x - 0.15) / (k - 0.15)); }
