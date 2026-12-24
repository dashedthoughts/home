// KITE BAY LOOP: an invented city, an invented road.
import { S, C, RAD } from './build.js';

// lamp = colour of the street lamps · wall = what stands at the edge of the road · env = [lit walls, how far] for the cars' paint
// gap = metres between ordinary cars (0 = none), slow = town traffic
const DISTRICTS = {
  skyway: { name: 'SKYWAY', jp: '高架線', color: '#ffb45e', lamp: '#ffc98f', wall: 'rail', env: [0.9, 15], gap: 78 },
  lantern: { name: 'LANTERN ROW', jp: '提灯町', color: '#ff4d6d', lamp: '#ffb07a', wall: 'street', env: [1.6, 9], gap: 150, slow: true },
  tunnel: { name: 'UNDERLINE', jp: '地下線', color: '#ffa630', lamp: '#ffb35c', wall: 'tunnel', env: [0.6, 7], gap: 105, bare: 'docks' }, // bare = what its walls are where there is no roof
  docks: { name: 'THE DOCKS', jp: '埠頭', color: '#7fe3c4', lamp: '#d5efe4', wall: 'quay', env: [0.4, 16], gap: 150, slow: true },
  bridge: { name: 'KITE BRIDGE', jp: '凧大橋', color: '#8fc7ff', lamp: '#dfe8ff', wall: 'rail', env: [0.12, 40], gap: 78 },
  coil: { name: 'THE COIL', jp: '大渦', color: '#c7a6ff', lamp: '#e3dcff', wall: 'rail', env: [0.6, 20], gap: 0 },
};

export default {
  id: 'kite', name: 'Kite Bay Loop', jp: '凧湾環状', place: { name: 'KITE BAY', jp: '凧湾' }, DISTRICTS,
  startH: 90 * RAD,
  lap: [
    S(330, { d: 'skyway', w: 7.4, y: 15 }),
    C(200, 34, { y: 17, name: 'Skyway sweep' }),
    S(90, { y: 18.5 }),
    C(170, -44, { y: 17 }),
    S(300, { y: 15, free: 'a' }),
    C(210, 42, { y: 15.5 }),
    S(170, { y: 13 }),
    C(62, 96, { d: 'lantern', w: 6.6, y: 5, name: 'Off-ramp' }),
    S(105, { w: 5.6, y: 3 }),
    C(36, -88, { y: 3, name: 'Lantern left' }),
    S(120, { y: 3 }),
    C(38, 90, { y: 3, name: 'Noodle corner' }),
    S(150, { y: 4.5 }),
    C(70, -42, { y: 3.5 }),
    C(60, 46, { y: 2, name: 'Market S' }),
    S(80, { y: 1 }),
    C(48, 78, { d: 'tunnel', w: 6.2, y: -3, name: 'Tunnel mouth' }),
    S(120, { y: -8 }),
    C(230, -58, { y: -11, name: 'Under the river' }),
    S(170, { y: -9 }),
    C(170, 53, { y: -4 }),
    S(100, { y: 2 }),
    C(58, -84, { d: 'docks', w: 6.6, y: 2.2, name: 'Crane left' }),
    S(190, { y: 2.2 }),
    C(66, 92, { y: 2.2, name: 'Pier bend' }),
    S(120, { y: 2.2 }),
    C(95, -48, { y: 2.5 }),
    S(80, { y: 3 }),
    C(105, 122, { d: 'bridge', w: 7.2, y: 14, name: 'Bridge ramp' }),
    S(640, { y: 27, free: 'b', crest: 6 }),
    C(300, -18, { y: 26 }),
    S(150, { y: 27 }),
    C(72, -150, { d: 'coil', w: 6.8, y: 21, name: 'The Coil', ease: 40 }),
    C(98, -121, { y: 15.5, ease: 44 }),
    S(120, { d: 'skyway', w: 7.4, y: 15 }),
  ],
  branches: () => [
    {
      id: 'alley', name: 'NEEDLE ALLEY', jp: '針小路', d: 'lantern', w: 3.7, s0: 1690, s1: 2112,
      pieces: [S(30, { free: 1 }), C(36, -56), S(60, { free: 1 }), C(34, -24), S(16), C(34, 24), S(50), C(36, 20, { fit: 1 }), S(20)],
    },
    {
      id: 'cut', name: 'CONTAINER CUT', jp: '貨物道', d: 'docks', w: 4.0, s0: 3478, s1: 4022,
      pieces: [S(26), C(70, 78), S(60, { free: 1 }), C(76, -54), S(60, { free: 1 }), C(76, 20, { fit: 1 }), S(24)], // open bends, so 70 m shorter is also a second quicker
    },
  ],
  // the ways out to the other maps and back in, all from the skyway: see buildLink in build.js
  links: () => [
    { id: 'toTokyo', to: 'tokyo', name: 'TOKYO', jp: '東京', road: 'BAY LINK',
      in: { s: 112, w: 5.5, bend: 60, deep: -29, pieces: [S(26), C(60, -80), S(150, { y: 0 })] },
      out: { s: 262, w: 5.5, bend: -20, deep: -29, pieces: [S(26), C(60, 80), S(150, { y: 0 })] } },
    { id: 'toSuzuka', to: 'suzuka', name: 'SUZUKA', jp: '鈴鹿', road: 'SOUTH LINK',
      in: { s: 806, w: 5.5, bend: 40, deep: -29, pieces: [S(26), C(60, -80), S(150, { y: 0 })] },
      out: { s: 990, w: 5.5, bend: -20, deep: -20, pieces: [S(26), C(60, 80), S(150, { y: 0 })] } },
  ],
  data: ({ LAP_LENGTH }) => ({
    ZONES: [{ id: 'coil', name: 'THE COIL', from: LAP_LENGTH - 640, to: LAP_LENGTH - 120 }, { id: 'lantern', name: 'LANTERN BENDS', from: 1620, to: 2060 }],
    CAMERAS: [{ id: 'skyway', name: 'SKYWAY', s: 1000 }, { id: 'kbridge', name: 'KITE BRIDGE', s: 4700 }, { id: 'river', name: 'RIVER TUNNEL', s: 3000 }],
    STOPS: [{ id: 'span', kind: 'photo', name: 'KITE BRIDGE LOOKOUT', s: 4800, r: 40 }, { id: 'docks', kind: 'garage', name: 'DOCK GARAGE', s: 3720, r: 34 }],
    HOUSES: [{ id: 'lane', kind: 'garage', name: 'BACK LANE GARAGE', jp: '裏通り車庫', s: 1909, side: -1 }, { id: 'four', kind: 'shed', name: 'WAREHOUSE FOUR', jp: '四番倉庫', s: 3476, side: -1 }], // safe houses (game/safehouse.js)
    TUNNELS: [[2478, 3255]],                       // where there is a roof (dry road, echo, sodium lights)
    BURIED: [[2560, 3170]],                        // where buildings may stand on top of the road
    SECTORS: [{ s: 1474, name: 'SKYWAY' }, { s: 3313, name: 'UNDERLINE' }, { s: 4332, name: 'THE DOCKS' }, { s: LAP_LENGTH, name: 'THE COIL' }], // splits: one per quarter, named after where they end
    ATTRACT: [40, 1150, 4200, 4320],               // where the autopilot may start
    HOME: { s: 330, V: 40, hold: 0 },              // where it starts behind the home page
    // the ten case files. p = path (0 the lap, 1 Needle Alley, 2 Container Cut)
    FILE_SPOTS: [
      { p: 0, s: 640, x: 4.4 }, { p: 0, s: 1240, x: -4.2 }, { p: 1, s: 150, x: 0 }, { p: 0, s: 2070, x: -3.2 }, { p: 0, s: 2720, x: 3.4 },
      { p: 0, s: 3170, x: -3.4 }, { p: 2, s: 250, x: 0.6 }, { p: 0, s: 4470, x: -4.6 }, { p: 0, s: 4960, x: 4.6 }, { p: 0, s: 5470, x: 3.8 },
    ],
    // things you can hit. soft = goes flying and costs a little speed; hard = a wall
    BLOCKS: [
      { p: 1, s: 96, x: 2.6, w: 1.6, l: 2.2, soft: true, kind: 'stall' }, { p: 1, s: 128, x: -2.5, w: 1.6, l: 2.2, soft: true, kind: 'stall' },
      { p: 1, s: 196, x: -2.6, w: 1.4, l: 1.6, soft: true, kind: 'crates' }, { p: 1, s: 232, x: 2.6, w: 1.6, l: 2.2, soft: true, kind: 'stall' },
      { p: 2, s: 118, x: -2.7, w: 2.5, l: 6.2, soft: false, kind: 'container' }, { p: 2, s: 176, x: 2.75, w: 2.5, l: 6.2, soft: false, kind: 'container' },
      { p: 2, s: 292, x: -2.7, w: 1.6, l: 1.6, soft: true, kind: 'crates' }, { p: 2, s: 330, x: 2.6, w: 1.6, l: 1.6, soft: true, kind: 'crates' },
    ],
    // parked cruisers: pass one flat out and it comes after you
    POLICE_POSTS: [{ s: 980, x: 1 }, { s: 3900, x: -1 }, { s: 4700, x: 1 }],
    // a dozen points of coast: the bay the bridge crosses (east, south)
    waterPoly: [[-1600, 420], [60, 300], [150, 560], [120, 760], [-10, 900], [-120, 930], [-262, 1012], [-160, 1090], [120, 1110], [260, 1105], [320, 1040], [420, 960], [560, 1010], [900, 1020], [1100, 1500], [-1600, 1500]],
    ISLANDS: [],
    LOOKOUT: { x: -330, z: -70, y: 33, h: 172 * RAD, stage: { x: 69.7, z: 843.6, y: 1.3, h: -0.823, stand: [0, 7, 0.14], floor: [44, 40] } }, // stage: the quay across the water from the bridge
    GROUND: { y: -0.35, cut: 1.2, box: [-700, -500, 2600, 2100] }, // height of the city floor, roads lower than `cut` open it, and the map square the mask covers
    // overhead direction signs: distance, name in the sign atlas
    GANTRIES: [[900, 'signLantern'], [4060, 'signBridge'], [5150, 'signCoil']],
    // where each district's name is written on the garage map: x, z, anchor
    LABELS: [['Skyway', 930, 0, 'middle'], ['Lantern Row', 1270, 470, 'end'], ['Underline', 800, 740, 'middle'], ['The Docks', 143, 1230, 'middle'], ['Kite Bridge', -140, 520, 'start'], ['The Coil', -120, -270, 'start']],
  }),
};
