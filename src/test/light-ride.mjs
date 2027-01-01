// Somebody who rides the race of light from the lights to the end, on keys or on a stick, for light.test.mjs and for whoever wants to look at a whole race: node test/light-ride.mjs [seed] [pace]
import { createSim, STEP } from '../src/game/sim.js';
import * as T from '../src/game/track/circuit.js';
import { corners, createSnap, TURN } from '../src/game/snap.js';
export { T, STEP };
/** a sim that stands on the grid of it */
export function grid({ map = 'tokyo', seed = 1, difficulty = 'street', weather = 'clear', light = 'ice', assist = true, hard = false } = {}) {
  T.useMap(map); const events = [], sim = createSim({ mode: 'play', seed, onEvent: (e) => events.push({ ...e, at: sim?.S.time }), config: { mode: 'race', map, route: `light-${map}`, car: 'vektor', bike: 'vektor', difficulty, weather, light, assist, hard } }); return { sim, S: sim.S, events };
}
/** pace = how much of the best possible speed he dares, keys = only full left, full right and nothing, by turns · stand: he never goes off · each(S, sim) after every step, false = enough · snap: he takes the right angles as RED does, a fifth of a second early (null = he leaves them alone) */
export function race({ pace = 0.92, keys = true, stand = false, max = 400, after = 12, each, snap = 0.2, ...o } = {}) {
  const { sim, S, events } = grid(o), i = sim.input, square = o.map === 'field' && snap !== null, prof = square ? createSnap({ S, emit() {} }).limits({ manner: 'red' }, sim.profile(S.car)) : sim.profile(S.car), at = (d) => prof[Math.floor((T.wrap(d) / T.LAP_LENGTH) * prof.length) % prof.length]; let n = 0; const aside = (x) => { // he sees the walls that cut, the pillars and which half of the gate is open
    if (S.light.fire && T.wrap(T.SCENE.fire - S.d) < 200) x = S.light.fire.side * 2.6; const wide = S.d > T.LAP_LENGTH ? 1.3 : 1; for (const q of T.SCENE?.threads || []) { const g = T.wrap(q.s - S.d), p = q.x * wide; if (g < 34 && Math.abs(x - p) < 1.5) x = p + (S.x > p ? 1.5 : -1.5); } return o.hard && !o.blind ? sim.way(x) : x; }; // blind: he takes no notice of walls
  while (S.time < max && !(S.done && S.doneT > after)) {
    n++; const V = Math.max(6, S.B.V), k = T.curvature(T.main, S.d + V * 0.2), want = (k * V * V) / (S.car.grip + 0.0004 * V * V) + ((aside(T.lineAt(S.d + V * 0.35)) - S.x) * (o.hard ? 0.1 : 0.05) - S.B.phi) * V * (o.hard ? 0.16 : 0.1), aim = at(S.d + V * 0.12) * (square && S.light.slab?.far < 130 ? 1 : pace);
    if (keys) { const on = Math.abs(want) > 0.08 + (0.8 * (n % 11)) / 11; i.left = on && want < 0; i.right = on && want > 0; } else i.axis = Math.max(-1, Math.min(1, want));
    i.down = !stand && V > aim + 1; i.up = !stand && !i.down && V < aim; i.boost = o.boostBy ? !stand && o.boostBy(S, k, V) && V < aim : !stand && S.boost > 0.3 && Math.abs(k) < 0.002 && V < aim - 5; if (square) { const K = S.light.slab, c = K && corners()[K.n], left = K ? (c.u + K.far - c.w - 0.5 * TURN.time * V) / V : 9; i.hand = !!K?.white && left < snap; if (left < 0.3 || S.light.turn) { i.left = i.right = false; i.axis = 0; } }
    sim.step(STEP); if (each?.(S, sim, n) === false) break;
  }
  return { sim, S, events };
}
if (process.argv[1]?.endsWith('light-ride.mjs')) { const { S, events } = race({ seed: +(process.argv[2] || 1), pace: +(process.argv[3] || 0.92), map: process.argv[4] || 'field', hard: process.argv[5] === 'hard', keys: process.argv[5] !== 'hard' }), c = {}; for (const e of events) c[e.type] = (c[e.type] || 0) + 1; console.log(`home after ${S.raceT.toFixed(1)} s, place ${S.pos}, the others ${S.rivals.map((r) => `${r.name} ${r.home ? r.home.toFixed(1) : '-'}`).join(', ')}`, JSON.stringify(c), S.light.hard || '', events.filter((e) => ['cut', 'chop', 'pillar'].includes(e.type)).map((e) => `${e.type} ${e.why || e.by || ''} ${e.idx ?? ''}`).join(', ')); }
