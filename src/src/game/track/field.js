// VEKTOR FIELD: a place made of light lines and black glass, for VEKTOR alone. It stands in HIDDEN (circuit.js), never in a menu.
// Eight places, each with its own light: see "Two places" in tools/review/together/PLAN.md. A drawing from above goes with it.
//   the axis    mirrored to the metre, the spire dead ahead     the red town   no two blocks alike, square turns
//   the spire   once round the centre, climbing                 the floor      an open lake of glass, sixteen metres either side
//   the bridge  the best part of a kilometre over nothing       the hall       ribs, and light that falls like water
//   the gate    down through a wall of fire                     the old plain  squares and right angles
import { S, C, sample } from './build.js';

const zone = (name, color, o = {}) => ({ name, jp: '', color, lamp: color, wall: 'none', env: [0.55, 22], gap: 0, ...o });
const DISTRICTS = {
  axis: zone('THE AXIS', '#bfe6ff'), ring: zone('THE SPIRE', '#e6f5ff'), bridge: zone('THE LONG BRIDGE', '#8fb4d0'), gate: zone('THE FIRE WALL', '#ff9a3c'),
  red: zone('THE RED TOWN', '#ff2a1f'), floor: zone('THE BLACK FLOOR', '#f2f8ff'), hall: zone('THE HALL', '#63ffb0'), old: zone('THE OLD PLAIN', '#3f7dff'),
};

export default {
  id: 'field', name: 'VEKTOR FIELD', jp: '', DISTRICTS, linear: true,
  startH: 0,
  lap: [
    // the capital, on its axis: both sides the same, the spire dead ahead
    S(620, { id: 'axis', d: 'axis', w: 11, y: 40 }),
    C(90, 62.4, { id: 'in', d: 'ring', w: 9, y: 43 }), // up a little first: the low side of the bank must stay above the plate
    C(170, -214.8, { id: 'ring', y: 58, bank: 10 }), // seventeen degrees: you ride round the spire on a wall
    C(90, 62.4, { id: 'out', y: 62, bank: 1 }),
    // the bridge over nothing, and the hundred metres of it that are not there
    S(360, { id: 'bridge', d: 'bridge', w: 8, y: 62, free: 'a' }),
    S(30, { id: 'ramp', y: 63.2 }),
    S(100, { id: 'gap', y: 62 }),
    S(435, { id: 'land', y: 62 }),
    // down through the wall of fire into the red town: square turns, never two alike
    C(240, -40, { id: 'fall', d: 'gate', y: 44 }),
    S(130, { id: 'gate', w: 9, y: 34 }),
    C(46, -50, { id: 'r1', d: 'red', w: 8 }),
    S(170, { id: 'ra', y: 24 }),
    C(34, 90, { id: 'r2', w: 9 }),
    S(74, { id: 'rb' }),
    C(34, -90, { id: 'r3' }),
    S(210, { id: 'rc', w: 8, y: 14 }),
    C(28, -90, { id: 'r4', w: 9 }),
    S(96, { id: 'rd', w: 11 }), // as wide as the old plain: a true corner has to fit in
    C(28, 90, { id: 'r5', w: 11 }),
    S(120, { id: 're', w: 8, y: 6 }),
    // the floor: a black glass lake, open to both sides
    C(120, -62, { id: 'f1', d: 'floor', w: 16, y: 4, bank: 0.2 }),
    S(150, { id: 'fa' }),
    C(150, 70, { id: 'f2' }),
    C(110, -98, { id: 'f3', y: 4 }),
    S(90, { id: 'fb', w: 12 }),
    // the hall where the light falls like water
    S(330, { id: 'hall', d: 'hall', w: 9, y: 10 }),
    C(220, 30, { id: 'hall2', y: 16 }),
    C(220, -30, { id: 'hall3', y: 20 }),
    // the old plain: squares, right angles, nothing else
    S(110, { id: 'old', d: 'old', w: 10, y: 20 }),
    C(26, 90, { id: 'o1', w: 11 }),
    S(120, { id: 'oa', w: 10 }),
    C(26, -90, { id: 'o2', w: 11 }),
    S(160, { id: 'ob', w: 10, y: 20, free: 'c' }),
    C(26, -90, { id: 'o3', w: 11 }),
    S(260, { id: 'oc', w: 10, y: 30, free: 'b' }),
    S(200, { id: 'axis0', d: 'axis', w: 11, y: 40 }),
  ],
  branches: () => [],
  data({ main, at, LAP_LENGTH: L }) {
    const P = (s) => { const o = sample(main, s, {}); return { x: o.x, y: o.y, z: o.z, h: o.h, g: o.g }; }, mid = (p) => (p.s0 + p.s1) / 2;
    // a right angle for each snap: s is its middle, the square of light that calls it lies on the floor before that, h is where the straight behind it points
    const snap = (id, next, side) => { const s = mid(at[id]); return { id, s, side, from: s - 18, to: s - 2, h: P(mid(at[next])).h }; };
    return {
      SECTORS: [{ s: at.bridge.s0, name: 'THE SPIRE' }, { s: at.r1.s0, name: 'THE FIRE WALL' }, { s: at.hall.s0, name: 'THE BLACK FLOOR' }, { s: L, name: 'THE OLD PLAIN' }],
      SNAPS: [snap('o1', 'oa', 1), snap('o2', 'ob', -1), snap('o3', 'oc', -1)], LESSON: snap('r5', 're', 1), GAP: { from: at.gap.s0, to: at.gap.s1 },
      ATTRACT: [100], HOME: { s: 60, V: 40, hold: 0 }, LOOKOUT: P(100), SCENE: { field: true, block: { s: 3000 } /* it shuts one half of the road, from the right in the first lap, from the left in the second (deeds.js) */, ring: { s: 4250, r: 7, sway: 8, every: 6 } /* it goes from side to side over the glass */, fire: at.gate.s0 + 4 /* the wall of fire: metres along the lap */, bank: [at.ring.s0, at.ring.s1, 1] /* where the road stands highest: from, to, which side is up */, threads: Array.from({ length: 24 }, (_, i) => ({ s: 4716 + (564 * i) / 23, x: 4.6 * Math.sin((i / 23) * Math.PI * 3.2) })) /* threads of light in the hall, on one soft curve */ },
      GROUND: { y: -400, cut: -999, box: [0, 0, 64, 64] }, waterPoly: [[-9001, -9001], [-9000, -9001], [-9000, -9000]], // no town and no sea below: what there is to stand on is built by render/field
      TUNNELS: [], BURIED: [], FILE_SPOTS: [], BLOCKS: [], POLICE_POSTS: [], ISLANDS: [], GANTRIES: [], LABELS: [], ZONES: [], CAMERAS: [], STOPS: [],
    };
  },
};
