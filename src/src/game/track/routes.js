// The races. Every one is a stretch of road that is already there: nothing here draws anything, and adding a line adds a race.
//
//   id      also the name its records are kept under. A full lap has the id of its map and keeps the records it always had
//   kind    circuit | sprint | duel | speed | drift. What decides it: the first three are won on the road, speed by the highest speed you reach, drift by points
//   from,to metres along the lap, the usual way round, whichever way the race goes. to may lie past the end of the lap (bayshore runs over the line)
//   back    raced against the usual direction
//   ends    a duel: where its finish stands, in words
//   loop    a lap of its own: the stretch of the ordinary lap that this branch closes into a ring (loopMap in build.js). from = its start line
//   ways    the shortcuts that are open. Every other way off is shut, with barriers and lit arrows across it
//   field   how many cars, with you. foes: a duel has one rival at a time, and the next one steps up when you have beaten the last
//   sky,    what it is raced in, unless you pick your own under More
//   rain
//   pace    how hard the others drive it, times what the map says (1 = nothing taken off). The climb is all hairpins, where keys lose most
//   marks   speed (km/h) and drift (points): what the three couriers did there. Harder difficulty, higher marks (MARKS)
import { getMap, sample, MAPS, HIDDEN } from './circuit.js';
import { STREETS } from '../config.js';
import { ROAD } from '../last.js';
import { LIGHTS } from '../light.js';

export const ROUTES = [
  { id: 'tokyo', map: 'tokyo', name: 'Tokyo Night Loop', kind: 'circuit', full: true, line: 'All of it: the scramble, the ring, the bridge, the bay.' },
  { id: 'tower-ring', map: 'tokyo', name: 'Tower Ring', kind: 'circuit', loop: 'ring', from: 3722, laps: 4, police: false, traffic: 0, line: 'Four quick laps round the Tower, twenty metres up.' },
  { id: 'ginza-drop', map: 'tokyo', name: 'Ginza Drop', kind: 'sprint', from: 2130, to: 5640, ways: ['lower'], line: 'Two ways round the Tower, a long drop, then up along the river.' },
  { id: 'bayshore', map: 'tokyo', name: 'Bayshore Flat Out', kind: 'speed', from: 6940, to: 10300, ways: [], field: 1, traffic: 0.35, police: false, marks: [320, 292, 258], line: 'Nobody to pass. Reach the highest speed you can before the avenue.' },
  { id: 'scramble-spiral', map: 'tokyo', name: 'Scramble to Spiral', kind: 'drift', from: 290, to: 7130, ways: ['yokocho', 'cat'], field: 1, traffic: 0, police: false, marks: [14000, 9000, 4500], line: 'Slide through the city. Points win, not the clock.' },
  { id: 'wrong-way-home', map: 'tokyo', name: 'Wrong Way Home', kind: 'sprint', back: true, from: 3320, to: 330, ways: ['yokocho'], rain: true, line: 'The ring, Shinjuku and Shibuya backwards, in the rain.' },
  { id: 'kite', map: 'kite', name: 'Kite Bay Loop', kind: 'circuit', full: true, line: 'The old lap: skyway, lanterns, river tunnel, docks.' },
  { id: 'lantern-dive', map: 'kite', name: 'Lantern Dive', kind: 'sprint', from: 500, to: 3610, ways: ['alley'], line: 'Off the skyway, through the market, under the river.' },
  { id: 'suzuka', map: 'suzuka', name: 'Suzuka', kind: 'circuit', full: true, line: 'The whole circuit. Brake late, but not that late.' },
  { id: 'far-half', map: 'suzuka', name: 'Far Half', kind: 'sprint', from: 2190, to: 5790, ways: [], line: 'Under the bridge, one hairpin, then hold your nerve to the flag.' },
  { id: 'pass', map: 'pass', name: 'Foxfire Pass', kind: 'circuit', full: true, line: 'Over the mountain and back round. Two cars wide.' },
  { id: 'hill-climb', map: 'pass', name: 'Hairpin Climb', kind: 'sprint', from: 200, to: 2660, ways: [], traffic: 0, pace: 0.965, police: false, line: 'Six stacked hairpins to the summit.' },
  { id: 'downhill-duel', map: 'pass', name: 'Downhill Duel', kind: 'duel', from: 2690, to: 5760, ways: [], field: 2, traffic: 0, pace: 0.975, police: false, ends: 'by the dam', line: 'You and one other car, down to the dam. Cross first.' },
  { id: 'bay-duel', map: 'tokyo', name: 'Bay Duel', kind: 'duel', from: 6340, to: 8450, ways: [], field: 2, traffic: 0, police: false, ends: 'on the Bayshore Line', line: 'Off the bridge, round the spiral, flat out to the gate.' },
  { id: 'bridge-duel', map: 'kite', name: 'Bridge and Coil', kind: 'duel', from: 4400, to: 6300, ways: [], field: 2, traffic: 0, police: false, ends: 'on the skyway', line: 'The long bridge, then the Coil. Whoever brakes last leads out of it.' },
  { id: 'spoon-duel', map: 'suzuka', name: 'Hairpin and Spoon', kind: 'duel', from: 2100, to: 4400, ways: [], field: 2, traffic: 0, police: false, ends: 'on the back straight', line: 'One hairpin, one long left, and a run to the gate.' },
];
export const KINDS = { circuit: 'Laps', sprint: 'Sprint', duel: 'Duel', speed: 'Top speed', drift: 'Drift' };
/** who steps up first in a duel, as numbers in RIVALS: Otto, then Mira, then Kurogane */
export const FOES = [2, 1, 0];
/** the couriers' marks at each difficulty */
export const MARKS = { chill: 0.86, street: 0.95, redline: 1 };

/**
 * The head to heads of free drive. Same shape as a race above; the duels of the race menu are offered on the road too. Every one starts where two cars fit
 * side by side and ends under a gate you can see from 250 m or more, clear of bends, tunnels and turnings (test/duels.test.mjs measures all of it).
 * Every way off is shut while one is on
 */
const head = (map, id, name, from, to, ends, back) => ({ id, map, name, kind: 'duel', from, to, ...(back ? { back: true } : {}), ways: [], field: 2, traffic: 0, police: false, ends, ...(map === 'pass' ? { pace: 0.98 } : {}) });
export const DUELS = [
  ...ROUTES.filter((r) => r.kind === 'duel'),
  head('tokyo', 'scramble-tower', 'Scramble to the Tower', 160, 2300, 'by Shiba Park'),
  head('tokyo', 'tower-half', 'Half the Tower', 2700, 4330, 'in Ginza'),
  head('tokyo', 'river-run', 'River Run', 4340, 6150, 'on the Harbour Bridge'),
  head('tokyo', 'bay-return', 'Bay Return', 8450, 6360, 'on the Harbour Bridge', true),
  head('tokyo', 'river-return', 'River Return', 6120, 4050, 'under the Tower', true),
  head('tokyo', 'tower-scramble', 'Tower to the Scramble', 2700, 150, 'at the Scramble', true),
  head('kite', 'market-bridge', 'Market to the Bridge', 1440, 4470, 'on Kite Bridge'),
  head('kite', 'coil-skyway', 'Coil and Skyway', 5300, 7150, 'on the skyway'),
  head('kite', 'dock-return', 'Docks to the Skyway', 3820, 1250, 'on the skyway', true),
  head('kite', 'coil-return', 'Skyway to the Bridge', 1200, 4900, 'on Kite Bridge', true),
  head('kite', 'market-return', 'Market to the Skyway', 1845, 300, 'on the skyway', true),
  head('suzuka', 'esses', 'Through the Esses', 400, 2150, 'past the climb'),
  head('suzuka', 'last-chicane', 'Last Chicane', 4400, 6141, 'on the main straight'),
  head('suzuka', 'esses-return', 'Esses Return', 2150, 300, 'on the main straight', true),
  head('suzuka', 'spoon-return', 'Spoon and Hairpin', 4380, 2600, 'before the hairpin bridge', true),
  head('suzuka', 'straight-return', 'Two Straights', 700, 4810, 'on the back straight', true),
  head('pass', 'steps-up', 'Fox Steps', 560, 2340, 'at the summit'),
  head('pass', 'valley-down', 'Summit to the Valley', 2560, 4765, 'on the valley road'),
  head('pass', 'dam-shrine', 'Dam to the Shrine', 5000, 6647, 'past the shrine gate'),
  head('pass', 'steps-down', 'Down the Steps', 2000, 6495, 'just past the shrine gate', true),
  head('pass', 'dam-valley', 'Shrine to the Valley', 6300, 4610, 'on the valley road', true),
  head('pass', 'gallery-dam', 'Gallery to the Dam', 590, 5540, 'by the dam', true),
];

const byId = Object.fromEntries(ROUTES.map((r) => [r.id, r]));
/** the head to heads of a map that go the way you are facing */
export const duelsOf = (map, back) => DUELS.filter((r) => r.map === map && !!r.back === !!back);
/** the race of that name on that map, or the map's full lap */
export const routeOf = (id, map) => (byId[id]?.map === map ? byId[id] : byId[map]);
export const routesOf = (map, mode = 'race') => ROUTES.filter((r) => r.map === map && fits(r, mode));
/** a clock can be raced on laps and sprints. The others need somebody to beat */
const fits = (r, mode) => mode === 'race' || (mode === 'trial' && (r.kind === 'circuit' || r.kind === 'sprint'));
/** the roads of the street fight season as races, a road and a level each: 'high-0' is High Road, level one. road = its id in STREETS, sky = what it is raced in */
export const FIGHTS = STREETS.flatMap((r) => r.legs.map((q, level) => ({ id: `${r.id}-${level}`, road: r.id, level, map: r.map, name: r.name, line: r.line, kind: 'sprint', from: q.from, to: q.to, ways: r.ways, sky: q.time, ...(r.back ? { back: true } : null), ...(r.traffic ? { traffic: r.traffic } : null), ...(q.rain ? { rain: true } : null) })));
export const fightOf = (road, level) => FIGHTS.find((r) => r.road === road && r.level === level) || null;
/** the race these settings mean, or null where there are no races (free drive, zen). A full lap comes back as itself */
export const raced = (mode, map, id) => { const own = mode === 'race' && LIGHTS.find((q) => q.id === id && q.map === map); if (own) return own; /* the race of light is no route like the others (light.js) */ if (mode === 'brawl') return [...FIGHTS, ROAD].find((q) => q.id === id && q.map === map) || null; /* without one: a lap of the map */ const r = mode === 'race' || mode === 'trial' ? routeOf(id, map) : null; return r && !fits(r, mode) ? byId[map] : r; };

const plans = {};
/**
 * A route in the numbers the race counts in, the way it is driven: { from, len (one lap, or the whole of it), laps, sectors: [{ s, name }] measured from its start line }.
 * high, low, up, down = heights in metres. line = [x, z] all along it, for the maps
 */
export function planOf(r) {
  if (plans[r.id]) return plans[r.id]; const M = getMap(r.map), m = M.main, L = M.LAP_LENGTH, o = {}, line = []; let from = r.full ? 0 : r.from, len = L, high = -1e9, low = 1e9, up = 0, down = 0, y = null;
  if (r.loop) { const b = M.branches.find((q) => q.id === r.loop), run = [[m, r.from, b.s0], [b.path, 0, b.path.L], [m, b.s1, r.from]]; len = run.reduce((n, [, a, z]) => n + z - a, 0); for (const [p, a, z] of run) for (let s = a; s < z; s += 12) add(p, s); from = 0; }
  else { if (!r.full && !r.light) { len = r.back ? (r.from - r.to + L) % L : r.to - r.from; if (r.back) from = L - r.from; } for (let s = 0; s <= len; s += 12) add(m, r.back ? r.from - s : from + s); }
  function add(p, s) { sample(p, s, o); line.push([o.x, o.z]); high = Math.max(high, o.y); low = Math.min(low, o.y); if (y != null) { up += Math.max(0, o.y - y); down += Math.max(0, y - o.y); } y = o.y; }
  const at = (d) => { const [x, z] = line[Math.min(line.length - 1, Math.round(d / 12))]; let best = 1e18, k = 0; for (let i = 0; i < m.n; i += 6) { const e = (m.X[i] - x) ** 2 + (m.Z[i] - z) ** 2; if (e < best) { best = e; k = i; } } return best > 2.25e4 ? 'FAR SIDE' : M.DISTRICTS[m.D[k]].name; }; // 150 m from the lap is nobody's district
  const sectors = r.full ? null : [1, 2, 3].map((k) => ({ s: (len * k) / 3, name: k === 3 ? 'FINISH' : at((len * k) / 3) })); if (sectors && sectors[0].name === sectors[1].name) sectors[1].name = `${up > down ? 'UPPER' : 'LOWER'} ${sectors[1].name}`;
  return (plans[r.id] = { from, len, laps: r.laps || (r.full ? 2 : 1), sectors, high, low, up, down, line, start: { ...sample(m, r.full ? 0 : r.from, {}) } });
}
/** where its lit gate stands in free drive: metres along the lap the usual way round. A full lap starts at its own arch */
export const GATES = Object.fromEntries([...Object.keys(MAPS), ...Object.keys(HIDDEN)].map((id) => [id, routesOf(id).map((r) => ({ route: r.id, name: r.name, kind: r.kind, s: r.full ? 0 : r.from, back: !!r.back, r: 34 }))]));
