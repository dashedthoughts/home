// The race of light: six of the same machine, each with a light of its own, and a way of riding that is there and nowhere else. Numbers only, no drawing in here.
// The race's id carries everything: whoever asks for one of LIGHTS (track/routes.js, raced) gets this machine, these five and these rules. No setting switches it on.
import { CARS, tuned } from './config.js';

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

/**
 * How it rides (blade.js). The hands, per second: on = winding it over, softly at first (soft), off = letting go, flip = across the middle, stick = what a stick or a thumb may ask. bite = how fast the road answers
 * share = the least that is left of the brakes at full lean, late = what of them comes with the weight, sink = seconds that takes
 * The hand brake: back = m/s² it stops with, swing = how far round it goes, radians, turn = how fast, least = seconds a swing lasts at the least, reach = m/s² the way is pulled round with when it bites again, kick, kickT = the shove out of it
 * surge, over = the bottle: m/s² and how far past the top · rub = what a barrier takes: RUB of hits.js at less than half the price · build = seconds from breaking up to riding again, out = m/s it leaves with
 */
export const RIDE = { on: 6, soft: 0.45, off: 10, flip: 14, stick: 16, bite: 18, share: 0.35, late: 0.12, sink: 0.06, back: 30, swing: 1.22, turn: 4.2, least: 0.35, reach: 50, kick: 18, kickT: 0.4, surge: 14, over: 14, rub: { easy: 0.54, hard: 0.87, away: 0.055, cost: [0.01, 0.1], least: 0.6 }, build: 1.8, out: 14 };
/** the machine, the same one for all six: no tuning, no weather and no list of real figures changes it. The road holds it at 42 m/s², so a bend is less than half as wide as it is for the one in the street */
export const LIGHT = tuned({ ...CARS.vektor, grip: 42, aero: 0.0004, brake: 38, electric: 70, kw: 429.3, cda: 0.35, top: 120, speeds: [0, 480], bite: 1.2, pop: 0, ride: RIDE });
/** how far it lies over at full grip, radians: 55 degrees. No bend is ever asked for more, so tyre, rests and rider stay clear of the road */
export const LEAN = 0.96;
/** the lean you see for a share u of the grip (-1..1). It cannot come from the forces, they would want 77 degrees: it goes over early and comes to rest softly. Yours and theirs */
export const leanFor = (u) => LEAN * Math.sin((Math.PI / 2) * clamp(u, -1, 1));

/** the six, by the colour of their light. manner = whose way of riding he has when he is not you (racers.js) */
export const RIDERS = [
  { id: 'ice', name: 'ICE', line: '#8ff2ff' }, { id: 'gold', name: 'GOLD', line: '#ffe600' }, { id: 'orange', name: 'ORANGE', line: '#ff7a00' },
  { id: 'green', name: 'GREEN', line: '#1aff1a' }, { id: 'rose', name: 'ROSE', line: '#ff0095' }, { id: 'violet', name: 'VIOLET', line: '#8833ff' },
];
/** black, all of them: only the light says who is who */
export const BODY = '#0e0e11';
const WAYS = ['kurogane', 'mira', 'otto', 'kurogane', 'mira'];
/** who you are (settings: light = one of the ids above) and the five others, front row first */
export const mineOf = (c) => RIDERS.find((r) => r.id === c?.light) || RIDERS[0];
export const othersOf = (c) => { const me = mineOf(c); return RIDERS.filter((r) => r !== me).map((r, i) => ({ ...r, car: 'vektor', body: BODY, stripe: r.line, manner: WAYS[i], idx: i })); };

/** the races, in the shape of ROUTES (track/routes.js) but not among them: there they would count as races to be found. Both are laps of the whole road with every way off it shut */
export const LIGHTS = [
  { id: 'light-tokyo', map: 'tokyo', name: 'LIGHT WALLS', kind: 'circuit', light: true, from: 0, laps: 1, ways: [], traffic: 0, police: false, line: 'Six machines, six walls of light, one lap. Nobody can touch a wall, and nobody is hurt.' },
  { id: 'light-field', map: 'field', name: 'LIGHT WALLS', kind: 'circuit', light: true, from: 0, laps: 2, ways: [], traffic: 0, police: false, line: 'Six machines, six walls of light, two laps of their own world.' },
];
/** five metres from one to the next, left and right by turns. You are the last */
export const gridOf = (i) => ({ d: -12 - 5 * i, x: i % 2 ? 2.6 : -2.6 });
/** after the flag the others stop on the straight behind it, one behind the other. d = metres past the line, place = how many were home before him */
export const stopsBy = (d, place) => Math.sqrt(56 * Math.max(0, 260 + 9 * place - d));
