// The race of light: six of the same machine, each with a light of its own, and a way of riding that is there and nowhere else. Numbers only, no drawing in here.
// The race's id carries everything: whoever asks for one of LIGHTS (track/routes.js, raced) gets this machine, these five and these rules. No setting switches it on.
import { CARS, tuned } from './config.js';

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

/**
 * How it rides (blade.js). The hands, per second: on = winding it over, almost as fast from the first moment as later (soft, more), so that the key is answered within a tenth of a second and a tap still is a small thing, off = letting go, flip = across the middle, stick = what a stick or a thumb may ask. bite = how fast the road answers, roll = radians a second the body comes over with at the most
 * share = the least that is left of the brakes at full lean, late = what of them comes with the weight, sink = seconds that takes
 * The hand brake: back = m/s² it stops with, swing = how far round it goes, radians, turn = how fast, least = seconds a swing lasts at the least, reach = m/s² the way is pulled round with when it bites again, kick, kickT = the shove out of it
 * surge, over = the bottle: m/s² and how far past the top · punch, fade, refill = it comes as a blow first: so many times more at the start, gone after about so many seconds, and ready again so many seconds after the last · calm = how fast the clock of the race runs, and where light cuts: slower than the world outside, so that there is time to look (engine.js, rate) · rub = what a barrier takes (hits.js, RUB): a tenth of the speed for five degrees, a quarter for twenty, and from forty on he breaks. soft = m/s into it from which it costs that: only leaning on it costs the scraping and no blow. It sets you off it by away, hardly more than along it: where you go then is yours · build = seconds from breaking up to riding again, out = m/s it leaves with
 */
export const RIDE = { on: 5.4, soft: 1, more: 0.35, off: 20, flip: 18, stick: 16, bite: 36, roll: 15, share: 0.6, late: 0.12, sink: 0.06, back: 30, swing: 1.22, turn: 4.2, least: 0.35, reach: 50, kick: 18, kickT: 0.4, surge: 19, over: 16, punch: 1.2, fade: 0.35, refill: 0.8, gas: 20, jolt: 21, joltT: 0.24, joltBack: 0.7, sheds: 0.6, tap: 0.35, relit: [0.1, 0.34], cell: 0.05, regen: 0.16, calm: [0.85, 0.93], rub: { easy: 0.4, hard: 0.72, away: 0.03, cost: [0.07, 0.55], least: 0.6, soft: 4 }, build: 1.8, out: 14 };
/** the machine, the same one for all six: no tuning, no weather and no list of real figures changes it. The road holds it at 42 m/s², so a bend is less than half as wide as it is for the one in the street */
export const LIGHT = tuned({ ...CARS.vektor, grip: 42, aero: 0.0004, brake: 38, electric: 84, kw: 545, cda: 0.35, top: 120, speeds: [0, 480], bite: 1.2, pop: 0, ride: RIDE });
/** how far it lies over at full grip, radians: 55 degrees. No bend is ever asked for more, so tyre, rests and rider stay clear of the road */
export const LEAN = 0.96;
/** the lean you see for a share u of the grip (-1..1). It cannot come from the forces, they would want 77 degrees: it goes over early and comes to rest softly. Yours and theirs */
export const leanFor = (u) => LEAN * Math.sin((Math.PI / 2) * clamp(u, -1, 1));

/** the six, by the colour of their light. ICE is the one you are until you pick another. gain = how much brighter its lines are drawn (blue is dark to the eye), half = 1: only half as bright beside the two strongest */
export const RIDERS = [
  { id: 'ice', name: 'ICE', line: '#8ff2ff' }, { id: 'red', name: 'RED', line: '#ff1c22' }, { id: 'amber', name: 'AMBER', line: '#ff8a00' /* burning it goes yellow: so it is made of a deeper one than its sign in the lobby (line.js). The machine, its rider and the wall behind them are of this one colour */ },
  { id: 'rose', name: 'ROSE', line: '#ff3dc8', half: 1 }, { id: 'green', name: 'GREEN', line: '#1aff1a', half: 1 }, { id: 'blue', name: 'BLUE', line: '#2250ff', half: 1, gain: 1.3 },
];
/** the seventh, in no list: whoever has won the white machine rides it here too (settings: light: 'white'). All five others stay as they are, nobody has to make room */
export const FIRST = { id: 'white', name: 'WHITE', line: '#ffffff' };
/** black, all of them: only the light says who is who */
export const BODY = '#0e0e11';
/** the five others, front row first, and how each of them rides (racers.js). RED goes down the inside, AMBER lives in your light: they are the two to beat. Whoever wears one of the colours himself gives its place to ICE */
const PLACES = [['red', 'red'], ['amber', 'amber'], ['rose', 'rose'], ['green', 'green'], ['blue', 'blue']];
/** who you are (settings: light = one of the ids above) and the five others */
export const mineOf = (c) => (c?.light === FIRST.id ? FIRST : RIDERS.find((r) => r.id === c?.light) || RIDERS[0]);
const FIVE = {}; // the same five every time they are asked for: the picture knows by that whether anybody has changed (render/world.js, applyConfig)
export const othersOf = (c) => { const me = mineOf(c); return (FIVE[me.id] ||= PLACES.map(([id, manner], idx) => Object.freeze({ ...RIDERS.find((r) => r.id === (id === me.id ? 'ice' : id)), car: 'vektor', body: BODY, stripe: BODY, manner, idx }))); };
const COATS = {};
/** what one of the six wears, in the shape of a paint (config.js, paintFor). rider = which of them it is: his suit and his helmet go by it (render/helmet.js, render/bikes/vektor.js) */
export const coatOf = (r) => (COATS[r.id] ||= { name: r.name, body: BODY, stripe: BODY, trim: '#111', flake: 0.3, line: r.line, lamps: [r.line, 1], seen: BODY, ...(r === FIRST ? { ...CARS.white.works, seen: CARS.white.works.body } : null), rider: r.id, key: `light ${r.id}` });
/** the name his suit and his helmet are asked for by (render/vehicles.js, ofSix) */
export const sixOf = (r) => `six-${r.id}`;
/** how strongly a rider's light burns. The two strongest and your own fully, the other three at half, so that never two strange colours shout at once */
export const shineOf = (r, mine = false) => (r.half && !mine ? 0.5 : 1) * (r.gain || 1);

/** the races, in the shape of ROUTES (track/routes.js) but not among them: there they would count as races to be found. Both are laps of the whole road with every way off it shut */
export const LIGHTS = [
  { id: 'light-tokyo', map: 'tokyo', name: 'LIGHT WALLS', kind: 'circuit', light: true, from: 0, laps: 1, ways: [], traffic: 0, police: false, line: 'Six machines, six walls of light, one lap. Nobody can touch a wall, and nobody is hurt.' },
  { id: 'light-field', map: 'field', name: 'LIGHT WALLS', kind: 'circuit', light: true, from: 0, laps: 2, ways: [], traffic: 0, police: false, line: 'Six machines, six walls of light, two laps of their own world.' },
];
/** five metres from one to the next, left and right by turns. You are the last */
export const gridOf = (i) => ({ d: -12 - 5 * i, x: i % 2 ? 2.6 : -2.6 });
/** after the flag the others stop on the straight behind it, one behind the other. d = metres past the line, place = how many were home before him */
export const stopsBy = (d, place) => Math.sqrt(56 * Math.max(0, 296 - 9 * place - d));
/** and so do you if you have not won: at rest this far past the line, this far to the right of the middle. A winner rides on */
/** home first in the field: the axis runs on, straight at the open gate. slow, pace: from there on time runs at this pace · white: metres after the flag from where the picture is white (the road bends away at 620, he never sees that), in: seconds it takes · hold: seconds of white before anything is written, most: seconds of white after which it is written, whatever happened
 *  to: where he comes out. All of it as it happens stands in S.light.out (deeds.js) */
export const OUT = { slow: 530, pace: 0.42, white: 590, in: 0.2, hold: 1.2, most: 5, to: { map: 'tokyo', s: 9810 /* the mouth of the avenue, as its first houses begin: 527 dead straight metres of lit signs with the Tower at the end, ten and a half seconds at V, before the great crossing bends */, V: 50 } };
export const REST = { at: 300, x: 3, stop: 38, left: -2.4 };
/** what the card says when it is over: first by a gap, first by a long way, anything else */
export const HOME = { win: 'First home, by {gap}.', alone: 'First home by a long way.', lose: '{who} was {gap} ahead.', out: 'No lives left.' };
/** the race these settings mean, if it is one of these (track/routes.js says the same, this one is for the picture) */
export const lightOf = (c) => (c?.mode === 'race' && LIGHTS.find((q) => q.id === c.route && q.map === (c.map || 'tokyo'))) || null;
/** the settings of a race of light, on top of whatever you have picked: nothing of them is kept (engine.js, light()). hard: false = open light, 'glitch' = its walls hold, true = they cut (hard.js) */
export const settingsFor = (id = 'light-tokyo', rider = null, hard = false) => { const r = LIGHTS.find((q) => q.id === id) || LIGHTS[0]; return { mode: 'race', map: r.map, route: r.id, car: rider === FIRST.id ? 'white' : 'vektor', bike: 'vektor', time: 'lines', weather: 'slick', foe: 0, hard: hard === 'glitch' ? hard : !!hard, ...(rider ? { light: rider } : null) }; };
/** the wall of fire in the field: its gate has two halves, one bright and open, the other shut by fire. They change over every so many seconds, never when you are less than hold seconds from it. pays = tank for the bright one · post = metres from the middle that belong to neither */
export const FIRE = { every: 2, hold: 2.2, pays: 0.2, post: 0.35 };
/** the high bank round the tower: whoever rides at least from metres outside the middle fills his tank, pays a second */
export const BANK = { from: 3, pays: 0.055 };
/** the pillars in the hall (hard.js, PILLAR). pays = tank for each, all = for the whole row */
export const THREADS = { wide: 1.3 /* times as far from the middle in the second lap */, pays: 0.03, all: 0.1 };
/** the light you leave behind stands for so long, seconds (short: on a small machine, only the picture of it), and is so high, metres: with its bright line it ends at the crown of the tyre (0.716), so its front corner lies in the rubber and never beside it */
export const WALLS = { life: 5, short: 3.2, high: 0.68 };
/** riding in somebody's light: near, far = metres behind him, wide = metres beside the line he drew, from = m/s, tank = what it fills a second right behind him, half of it at the far end
 *  a close pass: gap = metres between you, over = m/s faster, pays, paid = what it is worth to whoever passes and to whoever is passed, again = metres apart before the same two count once more */
export const FOLLOW = { near: 5, far: 90, wide: 1.7, from: 28, tank: 0.12 }, PASS = { gap: 0.95, over: 4, pays: 0.16, paid: 0.08, again: 15 };
