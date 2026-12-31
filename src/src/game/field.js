// REDLINE, who stands on the grid with you and in what. The three of them are the same people every night (RIVALS in config.js) and each has a car for every class (racers.js);
// here is what you have picked for them instead. Settings it reads, all of them may be missing:
//   foeCount 1..3 · foeCars [id, id, id], '' = their own · duelCar id, for one against one · three = true: a race of three, you in one car of the set and the other two against you
// A car that is not there (yet, or any more), or has another number of wheels than yours, counts as not picked. No page and no drawing in here (Rivals.jsx has those).
import { CARS, RIVALS, DEFAULT_CONFIG, paintFor } from './config.js';
import { rideOf } from './racers.js';
import { mapOf } from './track/circuit.js';
import { raced, FOES } from './track/routes.js';

/** the race of three: the first three of these that are in the garage */
export const TRIO = { name: 'Three of a kind', line: 'Take one of the three and race the other two.', cars: ['sturm', 'petrel', 'tenrai', 'aliseo', 'skadi'] };
export const trio = (cars = CARS) => TRIO.cars.filter((k) => cars[k]).slice(0, 3);
/** does this race have a field to put the three in? */
export const open = (race) => !!race && race.kind !== 'duel' && race.field !== 1;
/** the settings for it: your car if it is one of them, the first of them if not */
export const takeTrio = (c) => ({ three: true, ...(trio().includes(c.car) ? {} : { car: trio()[0] }) });
export const inTrio = (c) => !!c.three && trio().length === 3 && trio().includes(c.car);
/** what can be put against this one: everything on as many wheels */
export const against = (car) => Object.keys(CARS).filter((k) => !!CARS[k].bike === !!CARS[car]?.bike);
const fits = (id, car) => Object.hasOwn(CARS, id) && !!CARS[id].bike === !!CARS[car]?.bike, many = (c) => Math.max(1, Math.min(3, Math.round(c.foeCount) || 3)), own = (i, c) => rideOf(RIVALS[i].id, c.car);
/** the grid of a race: [{ i: which of the three, car }], front row first */
export function fieldOf(c, race = raced('race', mapOf(c.map), c.route)) {
  if (race?.kind === 'duel') { const i = FOES[(c.foe || 0) % 3]; return [{ i, car: fits(c.duelCar, c.car) ? c.duelCar : own(i, c) }]; }
  if (inTrio(c)) return trio().filter((k) => k !== c.car).map((car, i) => ({ i, car }));
  return RIVALS.slice(0, many(c)).map((_, i) => ({ i, car: fits(c.foeCars?.[i], c.car) ? c.foeCars[i] : own(i, c) }));
}
/** what each of the three sits in, race or not: for the garage, which has them ready before you start */
export function ridesOf(c) {
  const all = RIVALS.map((_, i) => own(i, c)); if (c.mode !== 'race') return all; const race = raced('race', mapOf(c.map), c.route);
  if (race?.kind === 'duel') return fits(c.duelCar, c.car) ? all.map(() => c.duelCar) : all; // whoever is next in line has it: a rematch needs no new car
  for (const q of fieldOf(c, race)) all[q.i] = q.car; return all;
}
// Two of the same car in one race: then only the paint says who is who, also at a hundred metres and by night. Whoever would come in a colour too near to one that is there already comes in his second or third
const OTHER = { kurogane: [['#c01526', '#0b0b0f'], ['#e8a90a', '#0b0b0f']], mira: [['#e2560f', '#e8e4da'], ['#1d57c8', '#e8e4da']], otto: [['#e0b21c', '#1f5a4a'], ['#2f9fc4', '#0d1412']] };
const lab = (h) => { const [r, g, b] = [1, 3, 5].map((i) => { const v = parseInt(h.slice(i, i + 2), 16) / 255; return v > 0.04045 ? ((v + 0.055) / 1.055) ** 2.4 : v / 12.92; }), f = (v) => (v > 0.008856 ? Math.cbrt(v) : 7.787 * v + 16 / 116), X = f((0.4124 * r + 0.3576 * g + 0.1805 * b) / 0.9505), Y = f(0.2126 * r + 0.7152 * g + 0.0722 * b), Z = f((0.0193 * r + 0.1192 * g + 0.9505 * b) / 1.089); return [116 * Y - 16, 500 * (X - Y), 200 * (Y - Z)]; };
/** how far apart two paints are to the eye: 40 is black beside dark green */
export const apart = (a, b) => Math.hypot(...lab(a).map((v, i) => v - lab(b)[i]));
export const FAR = 45;
/** what each of the three is painted, [{ body, stripe }]: his own colours unless somebody in the same car wears nearly the same */
export function coatsOf(c) {
  const cars = ridesOf(c), here = c.mode === 'race' ? fieldOf(c).map((q) => q.i) : [0, 1, 2], worn = [[c.car, paintFor(c).seen]], out = RIVALS.map((r) => ({ body: r.body, stripe: r.stripe }));
  for (const i of here) { const near = (b) => Math.min(...worn.filter(([k]) => k === cars[i]).map(([, w]) => apart(b, w)), 999), all = [out[i], ...OTHER[RIVALS[i].id].map(([body, stripe]) => ({ body, stripe }))]; out[i] = all.find((q) => near(q.body) >= FAR) || all.sort((a, b) => near(b.body) - near(a.body))[0]; worn.push([cars[i], out[i].body]); }
  return out;
}
/** power and weight as the list shows them: of the figures you drive on */
export const papersOf = (k, c) => CARS[k].papers; // eslint-disable-line no-unused-vars -- c: for the published figures, when they are there
/** the switch for published figures, when the settings have one (DEFAULT_CONFIG.stats: 'balanced' | 'real'). Until then nothing of it is shown */
export const realStats = { there: 'stats' in DEFAULT_CONFIG, on: (c) => c.stats === 'real', set: (on) => ({ stats: on ? 'real' : 'balanced' }) };
