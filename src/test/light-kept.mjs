// What every other ride does, written down step by step before the race of light came: five bikes, three cars, both figures, dry and rain, race, street fight and free drive.
// node test/light-kept.mjs --write puts it into light-kept.json. It was done on the code before that race (299 rides); do it again only when another ride is changed on purpose.
import { writeFileSync, readFileSync } from 'node:fs';
import { createSim, STEP } from '../src/game/sim.js';
import * as T from '../src/game/track/circuit.js';

const FILE = new URL('./light-kept.json', import.meta.url), RIDES = ['bike', 'veleno', 'diva', 'vektor', 'kurenai', 'wedge', 'yoru', 'sturm'], SECONDS = 60;
export const RUNS = RIDES.flatMap((car, i) => ['balanced', 'real'].flatMap((stats) => ['clear', 'rain'].flatMap((weather) => ['race', 'brawl', 'roam'].filter((m) => m !== 'brawl' || i < 5).flatMap((mode) => [1, 2, 3].map((seed) => ({ car, stats, weather, mode, seed }))))));
// the other maps, the other kinds of race and the drives without one: once each, with everybody in the traffic and in the police as well
const more = (o) => ({ stats: 'balanced', weather: 'clear', mode: 'race', seed: 1, ...o, all: true });
RUNS.push(...['kite', 'suzuka', 'pass'].flatMap((map, m) => RIDES.map((car, i) => more({ car, map, stats: (i + m) % 2 ? 'real' : 'balanced', weather: (i + m) % 3 ? 'clear' : 'rain', seed: 1 + ((i + m) % 3) }))),
  ...['tower-ring', 'ginza-drop', 'bayshore', 'scramble-spiral', 'wrong-way-home', 'bay-duel'].flatMap((route) => ['vektor', 'wedge'].map((car) => more({ car, map: 'tokyo', route }))), ...['hill-climb', 'downhill-duel'].map((route) => more({ car: 'vektor', map: 'pass', route, seed: 2 })),
  ...['trial', 'zen', 'attract'].flatMap((mode) => ['vektor', 'yoru'].map((car) => more({ car, map: 'tokyo', mode }))), ...['kite', 'suzuka', 'pass'].map((map) => more({ car: 'vektor', map, mode: 'roam' })));
export const nameOf = (r) => Object.entries(r).filter(([k]) => k !== 'all').map(([, v]) => v).join(' ');
const bits = new Float64Array(1), words = new Uint32Array(bits.buffer), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
/** the numbers themselves, to the last bit */
const digest = () => { let a = 0x811c9dc5, b = 0x9e3779b9; return { add(v) { bits[0] = v; for (const w of words) { a = Math.imul(a ^ w, 0x01000193); a ^= a >>> 15; b = Math.imul(b ^ w, 0x85ebca6b); b ^= b >>> 13; } }, get() { return (a >>> 0).toString(16).padStart(8, '0') + (b >>> 0).toString(16).padStart(8, '0'); } }; };
/** another engine may round a sine differently in the last place, and a minute of racing makes metres of it: then the two cannot be compared to the digit */
export const maths = () => { const h = digest(); for (let i = 1; i < 4000; i++) { const x = i * 0.0137; for (const f of [Math.sin, Math.cos, Math.tan, Math.atan, Math.exp, Math.log, Math.tanh, Math.cbrt]) h.add(f(x)); h.add(Math.atan2(x, 1.7)); h.add(x ** 1.37); h.add(Math.hypot(x, 2.1)); } return h.get(); };
/** a pair of hands of its own, so that nobody who changes the others changes this: keys, late and rough, with the brake, the hand brake, the front wheel and the bottle now and then */
function hands(seed) {
  let n = 0; return (i, S, sim) => {
    n++; const V = Math.max(6, S.B.V), t = n * STEP, k = T.curvature(T.paths[S.pi], (S.pi ? S.bs : S.d) + V * 0.3), to = S.pi ? 0 : T.lineAt(S.d + V * 0.4), want = (k * V * V) / (S.car.grip * 1.1) + ((to - S.x) * 0.035 - S.B.phi) * V * 0.13, prof = sim.profile(S.car), aim = prof[Math.floor((T.wrap(S.d + V * 0.2) / T.LAP_LENGTH) * prof.length) % prof.length] * (0.86 + 0.04 * seed);
    const on = Math.abs(want) > 0.15 + 0.7 * ((n % 13) / 13); i.left = on && want < 0; i.right = on && want > 0; i.down = V > aim + 1.5; i.up = !i.down && t > 3; i.auto = false;
    i.hand = (t + seed) % 11 < 0.35; i.boost = (t + seed * 2) % 9 < 2.2; i.wheel = (t + seed * 3) % 13 < 1.4; i.punchL = (t + seed) % 5 < 0.2; i.punchR = (t + seed) % 7 < 0.2; i.slow = (t + seed) % 17 < 1; i.axis = t % 20 > 15 ? clamp(want, -1, 1) : 0; if (i.axis) i.left = i.right = false;
  };
}
/** one minute of it: a digest of everything, and where you were after eight seconds and at the end, for whoever has to look for the difference */
export function ride(r) {
  const map = r.map || 'tokyo', still = r.mode === 'attract'; T.useMap(map); const h = digest(), go = hands(r.seed), sim = createSim({ mode: still ? 'attract' : 'play', seed: r.seed, config: { mode: still ? 'race' : r.mode, car: r.car, bike: r.car, stats: r.stats, weather: r.weather, map, ...(r.route ? { route: r.route } : null), difficulty: ['chill', 'street', 'redline'][r.seed - 1], gears: r.seed === 2 ? 'manual' : 'auto', assist: r.seed === 3 } }); let eight = 0;
  for (let n = 0; n < SECONDS / STEP; n++) { const S = sim.S; go(sim.input, S, sim); sim.step(STEP); const B = S.B; h.add(S.d); h.add(S.x); h.add(B.V); h.add(B.phi); h.add(B.lean); for (const q of S.rivals) { h.add(q.d); h.add(q.V); } if (r.all) { for (const q of [...S.cars, ...S.cops]) { h.add(q.d); h.add(q.x); } h.add(S.boost); h.add(S.hp); h.add(S.pos); h.add(S.score); } if (n === Math.round(8 / STEP)) eight = S.d; }
  return [h.get(), +eight.toFixed(2), +sim.S.d.toFixed(1)];
}
export const kept = () => JSON.parse(readFileSync(FILE, 'utf8'));
if (process.argv.includes('--write')) { const out = { maths: maths(), runs: {} }; for (const r of RUNS) out.runs[nameOf(r)] = ride(r); writeFileSync(FILE, `{"maths":"${out.maths}","runs":{\n${Object.entries(out.runs).map(([k, v]) => `${JSON.stringify(k)}:${JSON.stringify(v)}`).join(',\n')}\n}}\n`); console.log(`${RUNS.length} rides written down`); }
