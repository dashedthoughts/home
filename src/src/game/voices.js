// The engines, as numbers, and the short loops they are played from. Pure: no Web Audio in here, so a test can read the orders off a loop.
// An engine is a row of pressure pulses, one for each cylinder that fires. A loop holds LAPS full cycles (two turns of the crank each, STEPS samples),
// no two of them quite alike, and is simply played faster as the revs rise: the note is right by construction, and so is what lies between the notes.
// What stays put while the revs climb, pipes and intake, is done with fixed filters in audio.js.
import { hide } from './white.js';
export const STEPS = 960, LAPS = 64;

const even = (n, w = [1], late = [0]) => Array.from({ length: n }, (_, i) => [i / n + late[i % late.length] / 720, w[i % w.length]]);
// a V8 whose crank pins stand crosswise fires left, right, right, left, right, left, left, right: evenly in all, unevenly in each pipe. That is the burble
const crosswise = (other, late) => ['L', 'R', 'R', 'L', 'R', 'L', 'L', 'R'].map((b, i) => [i / 8 + (b === 'R' ? late / 720 : 0), b === 'R' ? other : 1]);

/* red = revs a minute at the red line, idle = at rest · fire = [when in the cycle 0..1, how hard] for each cylinder · edge = degrees the pressure takes to rise (less is
   harder) · tail = degrees it takes to fall · own = how unlike each other the cylinders are, which is what puts notes under the main one · rough = how
   unlike one turn is to the next, foot down and foot off · rasp = the air torn off with each pulse, the same two ·
   pipe = two resonances that do not move [Hz, Q, dB] · open = how far the filter opens [rest, revs, load] · gain = evened out by measurement, so that no car is louder than
   another · turbo [Hz at rest, Hz it climbs, level], whine [Hz per m/s or per rev, level, 'road' | 'revs'] = what sings over it · dump = the breath a turbo lets go
   (0 none, 1 one long, 2 it flutters) · crackle = what goes off in the pipe when you lift · box = the sound of its gear change */
export const VOICES = {
  // front V8, two turbos, crosswise crank: low, wide, uneven
  wedge: { red: 7000, idle: 780, fire: crosswise(0.58, 7), edge: 26, tail: 62, own: 0.16, rough: [0.1, 0.22], rasp: [0.16, 0.12], pipe: [[105, 1.1, 7], [255, 1.2, 5]], open: [420, 1500, 1700], gain: 0.79, turbo: [2600, 3600, 0.35], dump: 1, crackle: 0.8, box: 'snap' },
  // straight six and one big turbo, a race gearbox with straight teeth
  yoru: { red: 8200, idle: 1050, fire: even(6, [1, 0.94, 1, 0.9, 1, 0.95]), edge: 23, tail: 60, own: 0.3, rough: [0.08, 0.3], rasp: [0.24, 0.2], pipe: [[205, 1.3, 5], [1450, 1.4, 6]], open: [500, 2400, 2600], gain: 0.88, turbo: [2100, 5200, 1], whine: [33, 0.5, 'road'], dump: 2, crackle: 1, box: 'dog' },
  // a flat twelve that breathes by itself, two banks of six, each heard on its own: metal, chain and intake
  vespera: { red: 6900, idle: 950, fire: even(12, [1, 0.66], [0, 4]), edge: 13, tail: 34, own: 0.22, rough: [0.1, 0.2], rasp: [0.12, 0.1], pipe: [[265, 1.2, 5], [980, 1.2, 4]], open: [600, 2200, 1900], gain: 0.79, whine: [9.5, 0.3, 'revs'], dump: 0, crackle: 0.35, box: 'gate' },
  // a twelve that turns past nine thousand, its pulses nearly alike (each bank a shade its own, an octave under the note), and a motor singing over it
  tenrai: { red: 9250, idle: 1100, fire: even(12, [1, 0.85]), edge: 8, tail: 26, own: 0.13, rough: [0.035, 0.12], rasp: [0.1, 0.06], pipe: [[480, 0.9, 5], [2500, 1.3, 6]], open: [700, 4600, 3600], gain: 0.66, whine: [58, 0.45, 'road'], dump: 0, crackle: 0.55, box: 'snap' },
  // two rotors, a port that opens like a door: it stumbles at rest and buzzes like a saw at the top
  ryusei: { red: 8600, idle: 1000, fire: even(4, [1, 0.86, 0.97, 0.9]), edge: 7, tail: 56, own: 0.24, rough: [0.1, 0.62], rasp: [0.3, 0.3], pipe: [[330, 1.6, 4], [1750, 1.5, 7]], open: [600, 2500, 2700], gain: 1.15, turbo: [2400, 5600, 0.7], dump: 1, crackle: 1.3, box: 'gate' },
  // a V8 again, but short pipes, two big turbos and a hard edge: it barks where the other one rumbles
  skadi: { red: 8000, idle: 900, fire: crosswise(0.84, 3), edge: 11, tail: 70, own: 0.2, rough: [0.07, 0.2], rasp: [0.2, 0.14], pipe: [[92, 1.2, 9], [560, 1.4, 4]], open: [380, 2300, 2000], gain: 0.95, turbo: [1900, 6400, 1.1], dump: 1, crackle: 1, box: 'gate' },
  // a wide V6, evenly spaced, three to a turn: one clear note with its octave over it
  aliseo: { red: 8500, idle: 1000, fire: even(6, [1, 0.76]), edge: 9, tail: 30, own: 0.07, rough: [0.03, 0.12], rasp: [0.1, 0.07], pipe: [[215, 1.2, 5], [1500, 1.1, 5]], open: [450, 3700, 3000], gain: 0.8, turbo: [3400, 4200, 0.3], whine: [71, 0.35, 'road'], dump: 1, crackle: 0.6, box: 'snap' },
  // a V8 on a flat crank: eight even strokes, left and right by turns, out of short pipes behind your head. Hard and high, and motors that sing with the road
  sturm: { red: 9150, idle: 950, fire: even(8, [1, 0.8]), edge: 9, tail: 34, own: 0.1, rough: [0.04, 0.16], rasp: [0.16, 0.1], pipe: [[260, 1.1, 5], [1300, 1.3, 5]], open: [560, 3900, 3300], gain: 0.8, whine: [64, 0.3, 'road'], dump: 0, crackle: 0.75, box: 'snap' },
  // sixteen small strokes in two turns, four banks a shade unlike each other, and four turbos over it: a low, thick hum that turns into a roar
  colosse: { red: 6700, idle: 800, fire: even(16, [1, 0.84, 0.94, 0.8]), edge: 8, tail: 26, own: 0.1, rough: [0.05, 0.16], rasp: [0.14, 0.1], pipe: [[150, 1.1, 6], [620, 1.2, 5]], open: [380, 2000, 1800], gain: 0.85, turbo: [1700, 4600, 1.1], dump: 1, crackle: 0.5, box: 'snap' },
  // a V4 of sixty five degrees: one bank at 0 and 180, the other at 425 and 605 degrees. The note of a four with a growl on either side of it
  bike: { red: 13600, idle: 1400, fire: [[0, 1], [180 / 720, 0.94], [425 / 720, 0.97], [605 / 720, 0.9]], edge: 15, tail: 56, own: 0.09, rough: [0.05, 0.16], rasp: [0.2, 0.12], pipe: [[205, 1.1, 7], [900, 1.2, 5]], open: [650, 3900, 3200], gain: 0.92, whine: [5.4, 0.18, 'revs'], dump: 0, crackle: 0.95, box: 'quick' },
  // ---- the four other bikes. Two of them have no pulses at all: their row is only there to make a hum, and nothing changes gear
  // a V4 whose pins stand so that it fires in two close pairs, 0, 90, 290 and 380 degrees: a big twin that revs like a four
  veleno: { red: 14000, idle: 1450, fire: [[0, 1], [90 / 720, 0.9], [290 / 720, 1], [380 / 720, 0.88]], edge: 13, tail: 52, own: 0.08, rough: [0.05, 0.15], rasp: [0.2, 0.12], pipe: [[170, 1.1, 7], [1250, 1.2, 5]], open: [700, 4300, 3300], gain: 0.92, dump: 0, crackle: 0.9, box: 'quick' },
  // four in a row on a flat crank, one push every half turn: a thin, clean note low down, and at the top the highest scream in the garage, out of four short pipes
  diva: { red: 13500, idle: 1200, fire: even(4, [1, 0.95]), edge: 12, tail: 38, own: 0.03, rough: [0.03, 0.11], rasp: [0.12, 0.09], pipe: [[620, 1.1, 5], [2150, 1.2, 7]], open: [800, 4900, 3700], gain: 0.8, whine: [14, 0.16, 'revs'], dump: 0, crackle: 0.7, box: 'quick' },
  // a clean hum that only ever rises, and a second voice a little off it
  vektor: { red: 9600, idle: 600, fire: even(6, [1, 0.97]), edge: 52, tail: 26, own: 0, rough: [0.004, 0.004], rasp: [0, 0], pipe: [[430, 0.8, 4], [1300, 0.9, 3]], open: [900, 2600, 1500], gain: 0.62, whine: [16.7, 1.1, 'road'], turbo: [640, 2300, 0.8], dump: 0, crackle: 0, box: 'snap' },
  // a deep growl like a turbine running up, and the whine of its gear wheels
  kurenai: { red: 6400, idle: 420, fire: even(5, [1, 0.82, 0.94]), edge: 34, tail: 40, own: 0.03, rough: [0.06, 0.05], rasp: [0.34, 0.26], pipe: [[88, 0.9, 9], [610, 1.3, 4]], open: [300, 1500, 1500], gain: 0.86, whine: [41, 0.8, 'road'], turbo: [900, 3100, 0.5], dump: 0, crackle: 0, box: 'snap' },
};
hide(VOICES, VOICES.vektor);
// the race of light (motor/growl.js) where the page cannot work an engine out: a low rough growl, no whine and nothing singing over it
Object.defineProperty(VOICES, 'light', { value: { red: 4600, idle: 2600, fire: even(2, [1, 0.86]), edge: 60, tail: 80, own: 0.1, rough: [0.3, 0.3], rasp: [0.5, 0.34], pipe: [[90, 0.8, 4], [240, 0.7, 3]], open: [170, 60, 160], gain: 0.8, dump: 0, crackle: 0, box: 'snap' } });

/** cycles a second for a needle at rpm 0..1. It is a straight line, so a change of gear is a true interval, except near rest, where it settles to the idle */
export function cycleHz(v, rpm) {
  const r = Math.max(0, rpm), k = 0.32; return (r >= k ? r * v.red : v.idle + (k * v.red - v.idle) * Math.max(0, (r - 0.15) / (k - 0.15))) / 120;
}

/** the loop: foot down, or foot off (soft). The same numbers every time */
export function pulses(v, soft = false) {
  const n = STEPS * LAPS, out = new Float32Array(n), k = STEPS / 720, edge = v.edge * (soft ? 1.7 : 1) * k, tail = v.tail * (soft ? 0.8 : 1) * k, len = Math.ceil(edge + tail * 5), rough = v.rough[soft ? 1 : 0], rasp = v.rasp[soft ? 1 : 0] * 0.5;
  // one pulse: up, down, and a little under as the pipe draws behind it
  const shape = new Float32Array(len); for (let i = 0; i < len; i++) { const x = i - edge; shape[i] = (i < edge ? 0.5 - 0.5 * Math.cos((Math.PI * i) / edge) : Math.exp(-x / tail)) - 0.42 * Math.exp(-(((x - tail * 1.9) / (tail * 0.9)) ** 2)); } for (let i = 1; i < 25; i++) shape[len - i] *= i / 25;
  let seed = soft ? 7321 : 1931; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, AIR = 8192, air = new Float32Array(AIR), torn = new Float32Array(len);
  for (let i = 0, y = 0; i < AIR; i++) air[i] = y += (rnd() * 2 - 1 - y) * 0.3; for (let i = 0; i < len; i++) torn[i] = rasp * (shape[i] + 0.25 * Math.exp(-i / tail));
  const own = v.fire.map(() => [1 + (rnd() * 2 - 1) * v.own * 1.5, ((rnd() * 2 - 1) * v.own * 24 * STEPS) / 720]); // [how hard, how late]
  const long = new Float32Array(n + len); // the end is folded back over the beginning, so the loop closes on itself
  for (let c = 0; c < LAPS; c++) for (let q = 0; q < v.fire.length; q++) {
    const [when, w] = v.fire[q], at = (Math.round((c + when) * STEPS + own[q][1] + (rnd() - 0.5) * rough * 8) + n) % n, a = w * own[q][0] * (1 + (rnd() - 0.5) * 2 * rough), from = Math.floor(rnd() * AIR);
    for (let i = 0; i < len; i++) long[at + i] += a * (shape[i] + torn[i] * air[(from + i) & 8191]);
  }
  for (let i = 0; i < n + len; i++) out[i < n ? i : i - n] += long[i];
  let last = out[n - 1]; for (let i = 0; i < n; i++) { const x = out[i]; out[i] = x - 0.955 * last; last = x; } // what leaves the end of a pipe is how fast the flow changes, not the flow: the overtones come forward
  let m = 0, p = 0; for (const s of out) m += s; m /= n; for (let i = 0; i < n; i++) { out[i] -= m; p += out[i] ** 2; } p = 0.25 / Math.sqrt(p / n); for (let i = 0; i < n; i++) out[i] *= p; // no steady pressure, and every loop as strong as the next
  return out;
}

/** four seconds of what goes off in a hot pipe: cracks at odd times, some of them in twos and threes */
export function cracks(rate) {
  const n = rate * 4, out = new Float32Array(n); let s = 4711; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let t = 0.02; t < 3.9; t += rnd() < 0.42 ? 0.022 + rnd() * 0.03 : 0.06 + rnd() * 0.2) {
    const a = 0.25 + 0.75 * rnd() ** 2, d = rate * (0.003 + 0.007 * rnd()), at = Math.floor(t * rate), len = Math.min(n - at, Math.floor(d * 7)), f = (110 + 130 * rnd()) * 6.2832 / rate; let y = 0;
    for (let i = 0; i < len; i++) { y += (rnd() * 2 - 1 - y) * 0.32; out[at + i] += a * Math.min(1, i / 20) * (1.5 * y * Math.exp(-i / d) + 0.5 * Math.sin(f * i) * Math.exp(-i / d / 1.4)) * (1 - i / len); }
  }
  return out;
}
