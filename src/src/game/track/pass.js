// FOXFIRE PASS: a mountain road at night, made up from nothing. Up one side of the hill, over the top and down the other.
// It is the other half of Tokyo: two lanes, eight metres of asphalt, a wall of rock on the right and a drop on the left, and almost no lamps.
//
//   foot     shrine gate, tea house, three easy bends            dam      flat and straight across the water, nothing to hide behind
//   gallery  a road cut into the cliff, open on one side         spur     a hard right inside the mouth of a tunnel
//   steps    six stacked hairpins that look down on each other   run      quick linked bends down the valley
//   crest    blind over the shoulder, past the lay-by that looks at the city, then the summit     cedar    no lamps at all until you are out again
//
// The city is on the plain to the south-east (bearing 125 from the start line): over the drop on your left for most of the climb, between the
// pillars of the gallery, and dead ahead from the lay-by on the crest. Nothing below the summit is wider than two cars.
import { S, C, RAD, sample } from './build.js';

const zone = (name, jp, color, o = {}) => ({ name, jp, color, lamp: '#ffc98f', wall: 'cliff', env: [0.12, 9], gap: 340, slow: true, lanes: 2, ...o });
const DISTRICTS = {
  foot: zone('SHRINE GATE', '鳥居前', '#ff7a4a'),
  gallery: zone('CLIFF GALLERY', '崖の回廊', '#ffb052'),
  steps: zone('FOX STEPS', '狐坂', '#ffd15c'),
  crest: zone('SUMMIT', '峠', '#9fd0ff'),
  cedar: zone('CEDAR WOOD', '杉の森', '#7fd08a'),
  run: zone('VALLEY RUN', '谷の走り', '#8ff0c0'),
  bore: zone('OLD BORE', '旧隧道', '#c9a27a', { lamp: '#ffb35c' }),
  char: zone('CHARCOAL TRACK', '炭焼き道', '#7fd08a'),
  dam: zone('NIGHT DAM', '夜のダム', '#6fc3ff'),
  tunnel: zone('SPUR TUNNEL', '尾根トンネル', '#ffa630', { lamp: '#ffa630', bare: 'dam' }),
};

export default {
  id: 'pass', name: 'Foxfire Pass', jp: '狐火峠', DISTRICTS, linear: true,
  startH: 180 * RAD,
  lap: [
    // ---- the foot: the shrine gate, the tea house, three easy bends to get the tyres warm
    S(250, { id: 'start', y: 20, d: 'foot', w: 4.3 }),
    C(64, -44, { id: 'tea' }),
    S(56, { id: 'teahouse', w: 5.4 }),
    C(56, 74, { id: 'tea2', w: 4 }),
    S(50, { id: 'vend', w: 4 }),
    C(62, -48, { id: 'tea3' }),
    S(50, { id: 'togallery' }),
    // ---- a gallery cut into the cliff, open on the left: the city goes past between the pillars
    C(240, 42, { id: 'gallery', d: 'gallery', w: 4.1 }),
    S(40, { id: 'outgallery', y: 71 }),
    // ---- the steps: legs that run at the city and away from it, one above the other
    C(24, -122, { id: 'h0', d: 'steps', w: 4.6, name: 'Lantern corner' }),
    S(70, { id: 'leg0', w: 4 }),
    C(17, 178, { id: 'h1', w: 5, name: 'First step' }),
    S(120, { id: 'leg1', w: 4 }),
    C(16, -180, { id: 'h2', w: 5, name: 'Second step' }),
    S(44, { id: 'leg2', w: 4 }),
    S(34, { id: 'wide1', w: 5.6 }),
    S(42, { w: 4 }),
    C(15, 182, { id: 'h3', w: 5, name: 'Third step' }),
    S(104, { id: 'leg3', w: 4 }),
    C(18, -180, { id: 'h4', w: 5, name: 'Fourth step' }),
    S(136, { id: 'leg4', w: 4 }),
    C(20, 178, { id: 'h5', y: 157.5, w: 5.2, name: 'City corner' }),
    // ---- the shoulder, and over the top without seeing what is there
    S(150, { id: 'shoulder', w: 4 }),
    C(50, -66, { id: 'es1' }),
    S(150, { id: 'crestrun', y: 188, d: 'crest', w: 4.2 }),
    S(70, { id: 'blind', y: 189.5 }),
    C(80, 34, { id: 'overcrest', y: 185 }),
    S(90, { id: 'bowl' }),
    C(70, 62, { id: 'crestbend', y: 199.4, w: 4.6 }),
    S(120, { id: 'summit', y: 202, w: 5.6 }),
    C(56, 80, { id: 'summit2', y: 202, w: 4 }),
    // ---- down the far side
    S(90, { id: 'fall' }),
    C(75, -40, { id: 'fall2', y: 187.5 }),
    S(80, { id: 'towood', d: 'cedar', w: 3.8 }),
    C(100, 92, { id: 'wood1' }),
    S(110, { id: 'wood', y: 168.5 }),
    C(80, -62, { id: 'wood2' }),
    S(120, { id: 'woodout' }),
    C(15, -174, { id: 'd1', w: 5, name: 'Cedar hairpin' }),
    S(120, { id: 'dleg', w: 4 }),
    C(18, 176, { id: 'd2', y: 124, w: 5, name: 'Last step' }),
    // ---- the run: quick linked bends down the valley
    S(150, { id: 'run', y: 112.5, d: 'run', w: 4.3 }),
    C(90, -52, { id: 'run1' }),
    S(38, { id: 'runa' }),
    S(34, { id: 'wide2', w: 5.8 }),
    S(38, { w: 4.3 }),
    C(84, 56, { id: 'runb' }),
    S(50, {}),
    C(84, -60, { id: 'runb2' }),
    S(236, { id: 'runb3' }),
    C(80, 88, { id: 'runb4' }),
    S(230, { id: 'run2', free: 'b' }),
    C(90, -64, { id: 'runc' }),
    S(60, {}),
    C(80, 46, { id: 'rund' }),
    S(60, { id: 'todam0' }),
    C(44, 74, { id: 'todam', y: 61 }),
    S(260, { id: 'dam', y: 60.5, d: 'dam', w: 4.4, free: 'a' }),
    // ---- a bend you cannot see round, inside the mouth of the tunnel, and home
    C(26, 76, { id: 'mouth', d: 'tunnel', w: 5, name: 'Tunnel mouth' }),
    S(110, { id: 'spur', w: 4 }),
    C(60, -80, { id: 'spurout', d: 'foot' }),
    S(44, { id: 'homerun' }),
    C(80, 50, {}),
    S(70, {}),
    C(70, 44, {}),
    S(100, { id: 'home', y: 14, w: 4.3 }),
  ],
  branches: (at) => [
    { // the first tunnel, dug by hand: one car wide, no lamps, straight through under the crest
      id: 'bore', name: 'OLD BORE', jp: '旧隧道', d: 'bore', w: 2.9, s0: at.crestrun.s0 + 17, s1: at.summit.s0 + 82,
      pieces: [S(16), C(160, 15), S(80, { free: 1, y: 187.6 }), C(160, 31), S(80, { free: 1, y: 194.6 }), C(80, 51, { fit: 1 }), S(16)],
    },
    { // the charcoal burners' track: straight through the trees where the road goes round them
      id: 'char', name: 'CHARCOAL TRACK', jp: '炭焼き道', d: 'char', w: 3.4, s0: at.fall2.s0 + 48, s1: at.wood.s1 + 6,
      pieces: [S(16), C(130, 17), S(40, { free: 1, y: 179.9 }), C(130, 14), S(40, { free: 1, y: 173.8 }), C(130, 47, { fit: 1 }), S(16)],
    },
  ],
  // the ways out to the other maps and back in, all on the inside of the lap, into the hill: see buildLink in build.js
  links: (at) => [
    { id: 'toTokyo', to: 'tokyo', name: 'TOKYO', jp: '東京', road: 'VALLEY LINK',
      in: { s: at.start.s0 + 24, w: 5.5, bend: 0, deep: -14, pieces: [S(26), C(60, -80), S(110, { y: 17 })] },
      out: { s: at.start.s0 + 180, w: 5.5, bend: 0, deep: -14, pieces: [S(26), C(60, 80), S(110, { y: 17 })] } },
    { id: 'toSuzuka', to: 'suzuka', name: 'SUZUKA', jp: '鈴鹿', road: 'HILL LINK',
      out: { s: at.runb3.s0 + 6, w: 5.5, bend: 40, deep: 56, pieces: [S(20), C(46, 104), S(90, { y: 84 })] },
      in: { s: at.runb3.s0 + 224, w: 5.5, bend: 70, deep: 56, pieces: [S(20), C(46, -104), S(90, { y: 82 })] } },
  ],
  // y on the middle straight makes both climb evenly from where they leave to where they come back
  data(M) {
    const { main, at, LAP_LENGTH: L, paths, branches } = M, R1 = (v) => Math.round(v * 10) / 10;
    const P = (s, x = 0, path = main) => { const o = sample(path, s, {}); return { s: R1(s), x: R1(o.x + Math.cos(o.h) * x), y: R1(o.y), z: R1(o.z + Math.sin(o.h) * x), h: o.h, g: o.g, wl: o.wl, wr: o.wr }; };
    const mid = (p) => (p.s0 + p.s1) / 2;
    const GALLERY = [Math.round(at.gallery.s0 + 8), Math.round(at.gallery.s1 - 8)], SPUR = [Math.round(at.mouth.s0 + 16), Math.round(at.spurout.s0 + 14)];
    for (const [i, d] of [[1, 'bore']]) { const p = branches[i - 1].path; p.TUN = [[52, p.L - 46]]; for (let j = 0; j <= p.n; j++) p.D[j] = d; }
    const LOOKOUT = { ...P(at.blind.s0 + 36, -9.5), h: 122 * RAD, g: 0, stand: [2, 0.4], finish: { me: [-1.2, -4.5], second: [-6.4, -2.4], first: [-7.6, -2.4], rest: [] } };
    { const y = P(101, 24.5); LOOKOUT.stage = { x: y.x, y: y.y + 0.06, z: y.z, h: y.h + 90 * RAD, stand: [0, -1, 0] }; } // the gravel yard of the shrine, on the hill side of the road just past its gate (render/pass/yard.js)
    // the lay-by is small: every car stands three metres or more from its wall (tools/redline-room.cjs measures it) // the lay-by on the blind crest: nose to the city

    // ---- where everything stands. Few things, and dark between them. side -1 is the drop, 1 the hill
    const lamp = (s, side, gain = 1, color = '#ffc98f') => ({ s: Math.round(s), side, gain, color });
    const lamps = [
      lamp(L - 40, 1), lamp(20, 1), lamp(110, 1), lamp(mid(at.teahouse) - 30, 1), lamp(at.vend.s0 + 20, 1, 0.8, '#dff1ff'),
      lamp(at.outgallery.s0 + 24, 1), ...['h0', 'h1', 'h2', 'h3', 'h4', 'h5'].map((k) => lamp(mid(at[k]), -Math.sign(at[k].deg))),
      lamp(at.summit.s0 + 30, 1), lamp(at.blind.s0 + 14, -1), lamp(mid(at.d2), -1), lamp(at.run2.s0 + 40, 1),
      lamp(at.dam.s0 + 20, -1, 0.8, '#cfe4ff'), lamp(at.dam.s0 + 95, -1, 0.8, '#cfe4ff'), lamp(at.dam.s0 + 170, -1, 0.8, '#cfe4ff'), lamp(at.dam.s1 - 14, -1, 0.8, '#cfe4ff'),
      lamp(at.spurout.s1 - 10, 1),
    ];
    for (let s = GALLERY[0] + 14; s < GALLERY[1]; s += 38) lamps.push({ ...lamp(s, 1, 0.75, '#ffb35c'), roof: true });
    for (let s = SPUR[0] + 10; s < SPUR[1]; s += 26) lamps.push({ ...lamp(s, 0, 0.9, '#ffa630'), roof: true });
    lamps.sort((a, b) => a.s - b.s);
    const hair = M.corners.filter((c) => c.R < 30 || c.name);
    const HOUSES = [{ id: 'barn', kind: 'barn', name: 'TEA HOUSE BARN', jp: '茶屋の納屋', s: Math.round(at.teahouse.s0 + 8), side: 1 }, { id: 'mill', kind: 'barn', name: 'OLD SAWMILL', jp: '旧製材所', s: Math.round(at.runb3.s0 + 68), side: -1 }]; // safe houses (game/safehouse.js), each on level ground of its own (pads)
    const SCENE = {
      pass: true, lamps, gallery: GALLERY, spur: SPUR,
      bars: hair.map((c) => ({ s: Math.round(c.s - 26), dir: c.dir })),               // red bars across the road where you should be braking
      mirrors: hair.map((c) => ({ s: Math.round(c.mid), side: -c.dir })),             // on the outside of every bend you cannot see round
      wide: [mid(at.teahouse), mid(at.wide1), mid(at.wide2)].map(Math.round),         // passing places, marked with a blue sign
      view: { x: LOOKOUT.x, y: LOOKOUT.y + 1.6, z: LOOKOUT.z, h: 122 * RAD },              // what the lay-by looks at: nothing stands in this wedge
      lay: { s: Math.round(at.blind.s0 + 36), half: 15 },                              // the lay-by on the crest, on the drop side
      gate: P(6), tea: P(mid(at.teahouse), at.teahouse.w + 7.6), vend: P(at.vend.s0 + 24, at.vend.w + 1.7),
      yard: { ...P(101, 24.5), r: 15.5 },
      pads: [{ ...P(101, 24.5), r: 16.2, g: 0, low: 0.12 }, { ...P(mid(at.teahouse), at.teahouse.w + 7), r: 9.5, g: 0 }, ...[16, 26, 36, 46, 56].map((d) => ({ ...P(at.blind.s0 + d, -10), r: 9, low: 0.35 })), { ...P(at.vend.s0 + 24, at.vend.w + 2.2), r: 2.4 }, ...HOUSES.map((q) => { const o = P(q.s); return { ...P(q.s, q.side * ((q.side < 0 ? o.wl : o.wr) + 11)), r: 11, g: 0 }; })], // level ground beside the road
      // light that comes from no lamp post: s along the lap, x across, y up
      shine: [...[[-8.6, 9.4, 3.6, 1], [8.8, 8.6, 3.6, 1.15], [-0.4, 14.5, 3.4, 0.9], [12.5, -2, 2.4, 0.7], [-12.5, -1, 2.4, 0.7]].map(([u, f, y, k]) => ({ s: 101 - u, x: 24.5 + f, y, k: k * 0.8, color: '#ffc48c' })), { s: Math.round(at.vend.s0 + 24), x: at.vend.w + 0.2, y: 1.5, k: 1.1, color: '#dbeeff' }, { s: 6, x: -5.4, y: 1.4, k: 0.8, color: '#ff9a4a' }, { s: 6, x: 5.4, y: 1.4, k: 0.8, color: '#ff9a4a' }, { s: Math.round(mid(at.dam)), x: 6.5, y: 4.2, k: 0.7, color: '#ffd9a0' }],
      grid: [{ side: 1, from: Math.round(at.leg2.s0 + 6), to: Math.round(at.h3.s0 - 4) }, { side: 1, from: Math.round(at.togallery.s0 + 4), to: Math.round(at.gallery.s0) }, { side: 1, from: Math.round(at.run.s0 + 20), to: Math.round(at.runa.s1) }], // cuttings held up by a concrete grid
      // which side of the road the hill is on where the lie of the land leaves it open: 1 right, -1 left, 0 a cutting right through it. Along the valley the road goes round one spur, through its neck and round the next
      hill: [[at.shoulder.s0 + 20, at.es1.s1, 1], [at.wood1.s0 - 20, at.wood1.s1 - 20, 1], [at.wide2.s0, at.runb3.s0 + 130, 1], [at.runb3.s0 + 110, at.runb3.s1 - 12, -1], [at.runb4.s0 - 4, at.runb4.s1 - 20, 1], [at.runb4.s1 - 20, at.runc.s0 + 6, 0], [at.runc.s0 + 6, at.runc.s1 + 26, -1], [at.rund.s0 - 10, at.dam.s0 - 14, 1], [at.spurout.s0 + 20, at.home.s0 - 30, 1]],
      falls: Math.round(at.runb2.s0 + 30),                                            // water coming down the rock beside the valley run
      dam: { from: Math.round(at.dam.s0 + 8), to: Math.round(at.dam.s1 - 4), y: P(mid(at.dam)).y, water: P(mid(at.dam)).y - 5, foot: P(mid(at.dam)).y - 58 },
      lookout: LOOKOUT, dark: [Math.round(at.towood.s0), Math.round(at.d1.s0)],        // the wood: no lamps
      city: { x: 1720, z: 2260, h: 118 * RAD, y: -76 },                                 // the middle of Tokyo on the plain, and which way is away from the lay-by, which looks straight at it
    };
    return {
      TUNNELS: [GALLERY, SPUR], BURIED: [SPUR], SCENE, LOOKOUT,
      waterPoly: [[-9001, -9001], [-9000, -9001], [-9000, -9000]], ISLANDS: [],        // no sea up here: the lake behind the dam has its own level
      SECTORS: [{ s: at.h5.s1, name: 'FOX STEPS' }, { s: at.summit2.s1, name: 'SUMMIT' }, { s: at.d2.s1, name: 'CEDAR WOOD' }, { s: L, name: 'VALLEY' }],
      ATTRACT: [at.tea3.s0, at.leg1.s0, at.leg4.s0, at.crestrun.s0, at.towood.s0, at.runb3.s0, at.dam.s0 + 10],
      HOME: { s: at.tea2.s0, V: 20, hold: 0 },
      FILE_SPOTS: [
        { p: 0, s: at.teahouse.s0 + 30, x: 3.6 }, { p: 0, s: mid(at.gallery), x: -2.6 }, { p: 0, s: at.leg1.s0 + 70, x: 2.4 }, { p: 0, s: at.leg4.s0 + 60, x: -2.4 }, { p: 1, s: 210, x: 0.6 },
        { p: 0, s: at.summit.s0 + 78, x: -3.8 }, { p: 2, s: 130, x: -0.6 }, { p: 0, s: at.dleg.s0 + 60, x: 2.4 }, { p: 0, s: at.run2.s0 + 40, x: -2.6 }, { p: 0, s: at.dam.s0 + 160, x: 2.8 },
      ],
      BLOCKS: [
        { p: 1, s: 150, x: 2, w: 1.4, l: 1.6, soft: true, kind: 'crates' }, { p: 1, s: 286, x: -2, w: 1.4, l: 1.6, soft: true, kind: 'crates' },
        { p: 2, s: 112, x: -2.6, w: 1.4, l: 1.6, soft: true, kind: 'crates' }, { p: 2, s: 196, x: 2.6, w: 1.4, l: 1.6, soft: true, kind: 'crates' },
      ],
      HEAT: 3, // a road two cars wide has no room for more of them than this
      POLICE_POSTS: [{ s: at.start.s0 + 225, x: 1 }, { s: at.dam.s1 - 60, x: 1 }].map((p) => ({ ...p, s: Math.round(p.s) })), // on the two long straights, where you can see each other coming
      GROUND: { y: -400, cut: 0, box: [0, 0, 64, 64] },                                 // the hill is its own mesh (render/pass/land.js); there is no city floor
      GANTRIES: [],
      LABELS: [['Shrine Gate', -60, 40, 'end'], ['Fox Steps', 330, 1310, 'end'], ['Summit', -230, 1640, 'middle'], ['Cedar Wood', -640, 1130, 'end'], ['Valley Run', -790, 470, 'end'], ['Night Dam', -480, -610, 'middle']],
      KEEP: [],
      TURNS: [['gate', 60], ['tea', mid(at.teahouse)], ['summit', at.summit.s0 + 70], ['dam', at.dam.s0 + 130]].map(([id, s]) => { const o = P(s); return { id, s: o.s, x: o.x, y: o.y, z: o.z, h: o.h, r: R1(Math.min(o.wl, o.wr) + (id === 'summit' ? 9 : 3)) }; }),
      // free drive
      ZONES: [{ id: 'steps', name: 'Fox Steps', p: 0, from: Math.round(at.h1.s0 - 20), to: Math.round(at.h5.s1) }, { id: 'last', name: 'Last Steps', p: 0, from: Math.round(at.d1.s0 - 40), to: Math.round(at.d2.s1) }],
      CAMERAS: [{ id: 'dam', name: 'Night Dam', s: Math.round(at.dam.s1 - 70) }, { id: 'crest', name: 'Blind Crest', s: Math.round(at.blind.s0) }],
      HOUSES,
      STOPS: [{ id: 'tea', kind: 'garage', name: 'TEA HOUSE', s: Math.round(mid(at.teahouse)), r: 34 }, { id: 'lookout', kind: 'photo', name: 'SUMMIT LOOKOUT', s: Math.round(at.blind.s0 + 36), r: 36 }],
    };
  },
};
