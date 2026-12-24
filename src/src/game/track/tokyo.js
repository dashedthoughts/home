// TOKYO NIGHT LOOP: real places in their real directions from each other, folded up until they fit one lap of just under ten kilometres.
// North is up (-z) and the map is laid like the city: Shibuya west, Shinjuku north of it, the Tower east, Ginza north-east of the Tower,
// Akihabara north of Ginza, the bay and Daikoku south. Traffic keeps left, so most ways out are on the left.
//
//   SHIBUYA      a broad avenue pointed straight east at the Tower, then the scramble beside the tracks: a wide open square, one long left-hand slide
//   OMOTESANDO   under the railway, a left that keeps closing, and down an avenue of trees          [CAT STREET cuts the corner]
//   SHINJUKU     back under the tracks, six metres either side, signs to the sky: an S, a square right into the tilted grid, a hairpin [OMOIDE ALLEY]
//   C1 RING      a ramp that tightens as it climbs, south over the avenue you started on, then linked bends at roof height above the Furukawa canal
//   SHIBA PARK   two ways round the Tower: over the top on the upper deck, or                       [the LOWER DECK, inside and underneath]
//   GINZA        the drop: twenty metres down into the widest boulevard in town, north-east as it really runs, and a wide 126 degree left round the clock
//   AKIHABARA    one straight avenue due north between two square rights, blue and green light       [CANAL ROAD, on the right, down on the water]
//   SUMIDA       south on a deck over the river, bend after bend, and over the suspension bridge, the top of the lap
//   DAIKOKU      down a great ring of ramps with the parking area inside it, out underneath your own road, and up again [LORRY ROW, between the trailers]
//   BAYSHORE     most of a kilometre dead straight over the water, and Haneda, a right that tightens as it falls
//   PORT TUNNEL  thirteen metres under the harbour mouth, up under the ring you were on, and the Tower is dead ahead again
//
// Everything a builder needs to dress it hangs off SCENE at the bottom: world positions in metres, headings as in build.js.
import { S, C, RAD, sample, inPoly, squares } from './build.js';

// lamp, wall, env, gap, slow: see kitebay.js. open = a square, no walls near and no lane paint
const DISTRICTS = {
  shibuya: { name: 'SHIBUYA', jp: '渋谷', color: '#ff5ea8', lamp: '#ffe2c4', wall: 'street', env: [1.5, 14], gap: 110, slow: true },
  scramble: { name: 'SHIBUYA', jp: '渋谷', color: '#ff5ea8', lamp: '#fff0e0', wall: 'plaza', env: [1.6, 26], gap: 0, slow: true, open: true },
  omote: { name: 'OMOTESANDO', jp: '表参道', color: '#8fdc8a', lamp: '#ffd2a0', wall: 'street', env: [0.9, 12], gap: 110, slow: true },
  shinjuku: { name: 'SHINJUKU', jp: '新宿', color: '#ffb52e', lamp: '#ffcfa0', wall: 'street', env: [1.8, 8], gap: 160, slow: true },
  ginza: { name: 'GINZA', jp: '銀座', color: '#ffd98a', lamp: '#fff0d6', wall: 'street', env: [1.4, 13], gap: 110, slow: true },
  akiba: { name: 'AKIHABARA', jp: '秋葉原', color: '#7dff5e', lamp: '#d8f0ff', wall: 'street', env: [1.8, 8], gap: 150, slow: true },
  canal: { name: 'KANDA RIVER', jp: '神田川', color: '#5fbcff', lamp: '#ffd9a0', wall: 'lot', env: [0.5, 14], gap: 0 },
  deck: { name: 'SHIBA PARK', jp: '芝公園', color: '#5fbcff', lamp: '#ffc98f', wall: 'rail', env: [0.7, 14], gap: 0 },
  river: { name: 'SUMIDA RIVER', jp: '隅田川', color: '#5fbcff', lamp: '#ffc98f', wall: 'rail', env: [0.6, 18], gap: 110 },
  shuto: { name: 'SHIBA PARK', jp: '芝公園', color: '#5fbcff', lamp: '#ffc98f', wall: 'rail', env: [0.9, 16], gap: 78 },
  trench: { name: 'SHIBA PARK', jp: '芝公園', color: '#5fbcff', lamp: '#ffa04a', wall: 'rail', env: [1.3, 9], gap: 78, roof: true }, // the ring where a second deck runs overhead: its lamps hang from the beams, not on posts
  bridge: { name: 'HARBOUR BRIDGE', jp: '港大橋', color: '#e8ecff', lamp: '#dfe8ff', wall: 'rail', env: [0.12, 40], gap: 78 },
  daikoku: { name: 'DAIKOKU PA', jp: '大黒PA', color: '#b79bff', lamp: '#eef0ff', wall: 'rail', env: [0.5, 20], gap: 0 },
  lot: { name: 'DAIKOKU PA', jp: '大黒PA', color: '#b79bff', lamp: '#eef0ff', wall: 'lot', env: [0.5, 24], gap: 0 },
  wangan: { name: 'BAYSHORE LINE', jp: '湾岸線', color: '#3fe0d0', lamp: '#ffd9b0', wall: 'rail', env: [0.15, 40], gap: 78 },
  tunnel: { name: 'PORT TUNNEL', jp: '東京港トンネル', color: '#ffa630', lamp: '#ffb35c', wall: 'tunnel', env: [0.6, 7], gap: 105, bare: 'wangan' }, // bare = what its walls are where there is no roof
};

const STREET = 0.5; // every street, the square and the parking area lie at this height; the city floor is at 0.1

const TOWER = { x: 964, z: 0 }; // on the avenue's own axis (z = 0), so it stands dead ahead from the tunnel to the square

export default {
  id: 'tokyo', name: 'Tokyo Night Loop', jp: '東京夜環', place: { name: 'TOKYO', jp: '東京' }, DISTRICTS, linear: true, side: -1,
  startH: 90 * RAD,
  lap: [
    // ---- Shibuya and Omotesando: wide, one huge slide, then trees. The avenue is Dogenzaka, the way out is Jingu-dori
    S(370, { id: 'avenue', d: 'shibuya', w: 9.6, y: STREET, bank: 0.15 }),
    C(58, -88, { id: 'scramble', d: 'scramble', w: 18.5, y: STREET, bank: 0, ease: 30, name: 'The scramble' }),
    S(96, { id: 'rail', d: 'shibuya', w: 9, y: STREET, bank: 0.15 }),
    C(86, 48, { id: 'trees1', d: 'omote', w: 8 }),
    S(80, { id: 'trees' }),
    C(92, -112, { id: 'trees2', to: 46, y: STREET, name: 'Zelkova bend' }),
    S(80, { id: 'trees3' }),
    // ---- Shinjuku: six metres either side, signs to the sky. Its grid is turned fifteen degrees, and so is this
    S(100, { id: 'gate', d: 'shinjuku', w: 6.4, y: STREET }),
    C(88, -42, { id: 'ess1', name: 'Neon S' }),
    C(84, 31, { id: 'ess2' }),
    S(60, { id: 'neon' }),
    C(38, 86, { id: 'left', name: 'Kabukicho right' }),   // the name of the piece is older than the way the map is turned
    S(34, { id: 'up' }),
    C(31, -172, { id: 'hairpin', name: 'Kabukicho hairpin' }),
    S(66, { id: 'down' }),
    C(42, 87, { id: 'out', y: STREET, name: 'Last orders' }),
    // ---- the C1 ring: up a ramp that tightens, over the avenue, and past the offices in one long run of linked bends
    S(80, { id: 'ramp', d: 'shuto', w: 7, y: 3, bank: 1 }),
    C(130, -106, { id: 'climb', to: 80, w: 7.4, y: 14, name: 'On-ramp' }),
    S(400, { id: 'offices', w: 7, y: 16 }),
    C(110, -84, { id: 'offices2', to: 170, y: 17, name: 'Avenue flyover' }),
    S(225, { id: 'ring1' }),
    C(160, 46, { id: 'ring2', y: 14, name: 'Ring S' }),
    C(130, -88, { id: 'ring3', to: 84, y: 20 }),
    C(120, 42, { id: 'ring4', y: 17 }),
    // ---- the Tower: the upper deck climbs over the top of the city and round it, then drops into Ginza
    S(310, { id: 'split', w: 7.4, y: 21 }),
    C(165, -90, { id: 'tower', to: 135, y: 25, crest: 5, name: 'Tower curve' }),
    S(40, { id: 'towerout', y: 21 }),
    C(140, 40, { id: 'offtower', name: 'The drop' }),
    S(130, { id: 'drop', y: STREET }),
    // ---- Ginza, wide and straight, then Akihabara, square and tight
    S(210, { id: 'ginza', d: 'ginza', w: 9, y: STREET, bank: 0.15 }),
    C(44, -126, { id: 'ginzaturn', w: 13, bank: 0, name: 'Clock corner' }),
    S(40, { id: 'akiba', d: 'akiba', w: 6.8, bank: 0.15 }),
    C(36, 90, { id: 'akiba1', name: 'Radio right' }),
    S(110, { id: 'akiba2' }),
    C(44, 90, { id: 'akiba3', to: 34, name: 'Electric right' }),
    S(70, { id: 'akiba4', y: STREET }),
    // ---- the Sumida: a deck over the river all the way south to the harbour
    C(90, 90, { id: 'river1', d: 'river', w: 7.4, y: 2, bank: 1 }),
    S(150, { id: 'river2', y: 8 }),
    C(240, 44, { id: 'river3', y: 12 }),
    C(240, -24, { id: 'river4', y: 13 }),
    S(306, { id: 'river', y: 14 }),
    // ---- the harbour bridge and Daikoku: the parking area lies inside the ring of ramps that brings you down to it
    S(600, { id: 'bridge', d: 'bridge', w: 7.4, y: 21, crest: 16 }),
    C(120, 226, { id: 'spiral', d: 'daikoku', w: 6.4, y: 3, name: 'Daikoku ring' }),
    C(42, 102, { id: 'spiralin', y: STREET, name: 'Parking' }),
    S(24, { id: 'lotin', d: 'lot', w: 7, y: STREET, bank: 0 }),
    C(34, 66, { id: 'lot1' }),
    C(34, -66, { id: 'lot2', name: 'Lamp bay' }),
    S(50, { id: 'lotrow' }),
    C(34, -66, { id: 'lot3' }),
    C(34, 66, { id: 'lot4', y: STREET }),
    S(90, { id: 'lotout', d: 'daikoku', w: 6.4, y: 1, bank: 1 }),
    C(54, -264, { id: 'spiralup', w: 7, y: 14, name: 'Bayshore spiral', ease: 34 }),
    // ---- the Bayshore line and the port tunnel
    S(865, { id: 'wangan', d: 'wangan', w: 9, y: 12 }),
    C(210, 80, { id: 'kasai', to: 90, w: 8, y: 7, name: 'Haneda bend' }),
    S(90, { id: 'link', y: 2 }),
    C(150, -20, { id: 'port', d: 'tunnel', w: 7.4, y: -5, name: 'Port tunnel' }),
    S(300, { id: 'tunnel', free: 'a', y: -13 }),
    C(150, 114, { id: 'rise', to: 200, y: -2 }),
    S(100, { id: 'exit', w: 9.6, y: STREET, bank: 0.15 }),
    S(200, { id: 'avenue0', d: 'shibuya', y: STREET, free: 'b' }),
  ],
  // The first two keep their places in the list: people find them as branches[0] and branches[1]
  branches: (at) => [
    { // past the stalls behind the main street: misses the hairpin, costs you four tight bends
      id: 'yokocho', name: 'OMOIDE ALLEY', jp: '思い出横丁', d: 'shinjuku', w: 3.7, s0: at.neon.s0 + 22, s1: at.ramp.s0 + 34,
      pieces: [S(45, { free: 1 }), C(30, -78), S(56, { free: 1 }), C(29, 100), S(44), C(30, 42), S(16), C(28, -63, { fit: 1 }), S(20)],
    },
    { // between the rows of parked cars
      id: 'rows', name: 'LORRY ROW', jp: '大型車列', d: 'lot', w: 4.2, s0: at.lotin.s0 + 4, s1: at.lotout.s0 + 6,
      pieces: [S(16), C(60, -12), S(20, { free: 1 }), C(60, 24), S(26, { free: 1 }), C(60, -24), S(10), C(60, 12, { fit: 1 }), S(16)],
    },
    { // the lower deck: dives under the skyline, cuts inside the Tower and comes up in the middle of the drop
      id: 'lower', name: 'LOWER DECK', jp: '下層', d: 'deck', w: 5, s0: at.split.s0 + 10, s1: at.drop.s0 + 70,
      pieces: [S(30), C(130, -50, { y: 12 }), S(230, { free: 1, y: 7.5 }), C(130, 42, { y: 7.5 }), S(38, { free: 1, y: 7 }), C(100, -42, { fit: 1 }), S(24)],
    },
    { // down to the water: flat along the canal with only a kerb between you and it, and it misses the last corner of the electric town
      id: 'canal', name: 'CANAL ROAD', jp: '運河沿い', d: 'canal', w: 4.2, side: 1, s0: at.akiba2.s0 + 44, s1: at.river2.s0 + 80,
      pieces: [S(20), C(32, 90, { y: -0.7 }), S(40, { free: 1, y: -0.7 }), C(50, 26), S(20), C(50, -26, { y: -0.7 }), C(40, 80, { y: 0.5, fit: 1 }), S(60, { free: 1, y: 4 }), S(20)],
    },
    { // the lane behind the shops: a quick, narrow wriggle with a wall at the end of it, where the avenue swings wide
      id: 'cat', name: 'CAT STREET', jp: '猫通り', d: 'omote', w: 3.7, s0: at.rail.s1 - 24, s1: at.gate.s0 + 85,
      pieces: [S(20), C(80, -20), S(20, { free: 1 }), C(64, 24), S(20), C(64, 20), S(60, { free: 1 }), C(64, -84, { fit: 1 }), S(18)],
    },
    { // the way back round the Tower: it leaves the upper deck where the drop begins, passes north of the hill and joins the deck again before the bend, so the ring closes on itself
      id: 'ring', name: 'TOWER RING', jp: '塔環状', d: 'shuto', w: 6, s0: at.towerout.s0 + 38, s1: at.tower.s0 - 34, turns: 1,
      pieces: [S(20), S(40, { free: 1, y: 20.6 }), C(72, -84, { y: 21 }), S(60, { free: 1, y: 19.5 }), C(70, 26, { y: 18.8 }), S(12), C(70, -30, { y: 18.8 }), S(16, { y: 19.2 }), C(184, -170, { fit: 1, y: 21 }), S(26)],
    },
  ],
  // The ways out to the other maps, and back in. See buildLink in build.js, and EXITS below for how to use them
  links: (at) => [
    { id: 'toKite', to: 'kite', name: 'KITE BAY', jp: '凧湾', road: 'BAY LINK',
      in: { s: at.river.s0 + 152, w: 5.5, bend: -20, deep: -22, pieces: [S(20), C(46, 92), S(236, { y: STREET })] },
      out: { s: at.bridge.s0 + 10, w: 5.5, bend: 20, deep: -22, pieces: [S(26), C(46, -122), S(262, { y: STREET })] } },
    { id: 'toSuzuka', to: 'suzuka', name: 'SUZUKA', jp: '鈴鹿', road: 'COAST LINK',
      out: { s: at.wangan.s1 - 30, w: 5.5, bend: -20, deep: -14, pieces: [S(26), C(200, -12), S(230, { y: STREET })] },
      in: { s: at.link.s0 + 58, w: 5.5, bend: 20, deep: -22, pieces: [S(26), C(60, 80), S(100, { y: STREET })] } },
    // the hills lie in the west: off the high road there, down to the street and under it
    { id: 'toPass', to: 'pass', name: 'FOXFIRE PASS', jp: '狐火峠', road: 'VALLEY LINK',
      out: { s: at.offices.s0 + 37, w: 5.5, bend: -70, deep: -24, pieces: [S(26), C(46, -65), S(90, { y: STREET })] },
      in: { s: at.offices.s1 - 13, w: 5.5, bend: 70, deep: -14, pieces: [S(26), C(46, 65), S(90, { y: STREET })] } },
  ],
  *data(M) {
    const { main, at, LAP_LENGTH: L, paths, branches, links } = M, R1 = (v) => Math.round(v * 10) / 10;
    /** a spot on the road: x metres right of the centre line at s */
    const P = (s, x = 0, path = main) => { const o = sample(path, s, {}); return { s, x: R1(o.x + Math.cos(o.h) * x), y: R1(o.y - Math.sin(o.cam) * x), z: R1(o.z + Math.sin(o.h) * x), h: o.h, wl: o.wl, wr: o.wr }; };
    const down = (from, to, y) => { for (let s = from; s < to; s += main.ds) if (sample(main, s, {}).y < y) return s; return to; }, up = (from, to, y) => { for (let s = from; s < to; s += main.ds) if (sample(main, s, {}).y > y) return s; return to; };
    // the roof starts and ends a metre and a half under the street
    const TUNNELS = [[Math.round(down(at.port.s0, at.port.s1, -1.5)), Math.round(up(at.rise.s0, at.exit.s1, -1.5))]];
    const paint = (s0, s1, d) => { for (let i = Math.round(s0 / main.ds); i <= Math.round(s1 / main.ds); i++) main.D[i] = d; };
    paint(at.port.s0, TUNNELS[0][0] - 60, 'wangan'); paint(at.exit.s0, up(at.exit.s0, at.exit.s1 + 20, STREET - 0.1), 'tunnel');
    const DECKED = [[at.offices2.s0 + 52, at.ring1.s0 + 150], [at.ring3.s0 + 14, at.ring4.s0 + 60]]; for (const [a, b] of DECKED) paint(a, b, 'trench');

    // ---- the water. One outline: the bay to the south, and three fingers of it that reach into the town under the roads that follow them
    const bank = (from, to, off, step = 24, path = main) => { const q = [], n = Math.max(1, Math.round(Math.abs(to - from) / step)); for (let i = 0; i <= n; i++) { const o = P(from + ((to - from) * i) / n, off, path); q.push([o.x, o.z]); } return q; };
    const wet = branches[3].path, half = wet.WR[0] + 1.6, r2 = at.river2.s0;
    // the Sumida comes down from the north beside the road, and from the third bend on the road stands in it
    const SUMIDA_EAST = [...bank(at.river.s1, at.river1.s0 + 130, -62), [1572, -640], [1580, -6000]], SUMIDA_WEST = [[1508, -6000], [1500, -640], ...bank(at.river1.s0 + 130, r2 + 114, -12)];
    // the Kanda river: a basin along the canal road, always a metre and a half from its asphalt, and a cut under the high road into the Sumida
    const KANDA = [P(r2 + 118, 13), P(r2 + 90, 22)].map((o) => [o.x, o.z]).concat(bank(wet.L - 40, 84, half, 18, wet), [[1294, -530], [1294, -432], [1414, -440], [1412, -336]], bank(r2 + 142, at.river.s1, 12));
    // the Furukawa: the ring road stands in it from Shibuya to the bay, as it really does
    const FURUKAWA = [[912, 286], ...bank(at.split.s1 - 18, at.ring1.s0 + 60, -10), ...bank(at.ring1.s0 + 60, at.split.s1 - 44, 10), [884, 288]];
    const SHORE = [[640, 284], [480, 296], [380, 302], [250, 290], [100, 270], [-60, 262], [-190, 275], [-215, 330], [-225, 520], [-228, 715], [-300, 900], [-600, 960]];
    const waterPoly = [[-6000, 6000], [6000, 6000], [6000, 660], [1900, 560], [1600, 470], [1260, 384], [1160, 300], ...SUMIDA_EAST, ...SUMIDA_WEST, ...KANDA, [1040, 262], [980, 284], ...FURUKAWA, ...SHORE, [-6000, 1060]];
    // Daikoku is drawn round the middle of its ring, so the whole island follows the road if the lap is moved
    const q0 = P((at.spiral.s0 + at.spiral.s1) / 2, at.spiral.R), ox = q0.x, oz = q0.z;
    const ISLANDS = [[[-176, -120], [-146, -152], [118, -152], [150, -70], [162, -20], [230, 30], [240, 330], [200, 376], [-130, 376], [-176, 330]].map(([x, z]) => [R1(x + ox), R1(z + oz)])];
    const PORT = [[-6000, 1060], ...SHORE.slice(6).reverse(), [-190, 170], [-6000, 170]];   // the container yard over the tunnel
    const LOOKOUT = { x: R1(-141 + ox), z: R1(-117 + oz), y: STREET, h: 55 * RAD, stand: [-15, -4] }; // at the sea wall, outside the ring: the bridge and the Tower fill the picture behind a parked car

    const SCENE = yield* scene({ M, P, TUNNELS, LOOKOUT, ISLANDS, DECKED, ox, oz });
    const SQUARE = Array.from({ length: 16 }, (_, i) => [SCENE.crossing.x + Math.cos(i * Math.PI / 8) * 92, SCENE.crossing.z + Math.sin(i * Math.PI / 8) * 92]);
    return {
      TUNNELS, waterPoly, ISLANDS, LOOKOUT, SCENE,
      BURIED: [[TUNNELS[0][0] + 80, TUNNELS[0][1] - 80]],
      SECTORS: [{ s: branches[0].s1 + 30, name: 'SHINJUKU' }, { s: at.drop.s1, name: 'SHIBA PARK' }, { s: at.lotin.s0, name: 'HARBOUR' }, { s: L, name: 'BAYSHORE' }],
      ATTRACT: [at.scramble.s0 - 170, at.gate.s0 - 40, at.ring2.s0 - 40, at.split.s0 + 120, at.ginza.s0 - 60, at.bridge.s0 - 20, at.wangan.s0 + 10],
      // The home page: on the avenue, the Tower dead ahead, five seconds short of the square at a town speed, held for `hold` seconds
      HOME: { s: at.scramble.s0 - 154, V: 32, hold: 9, to: at.out.s1 - 24 }, // to: there the picture fades and starts again from s, so only this much of the city has to stand behind the page
      FILE_SPOTS: [
        { p: 0, s: 300, x: 5.4 }, { p: 0, s: at.trees.s0 + 60, x: -4.2 }, { p: 1, s: 150, x: 0.4 }, { p: 0, s: at.offices.s0 + 190, x: 4 }, { p: 3, s: 250, x: 1.4 },
        { p: 0, s: at.ginza.s0 + 120, x: -5 }, { p: 4, s: 210, x: 2 }, { p: 0, s: at.bridge.s0 + 300, x: 4.4 }, { p: 2, s: 152, x: 0 }, { p: 0, s: at.wangan.s0 + 520, x: -4.8 },
      ],
      BLOCKS: [
        { p: 1, s: 74, x: 2.6, w: 1.6, l: 2.2, soft: true, kind: 'stall' }, { p: 1, s: 122, x: -2.6, w: 1.6, l: 2.2, soft: true, kind: 'stall' },
        { p: 1, s: 196, x: 2.6, w: 1.4, l: 1.6, soft: true, kind: 'crates' }, { p: 1, s: 258, x: -2.6, w: 1.6, l: 2.2, soft: true, kind: 'stall' },
        { p: 2, s: 66, x: -2.95, w: 2.5, l: 7.4, soft: false, kind: 'lorry' }, { p: 2, s: 132, x: 2.95, w: 2.5, l: 7.4, soft: false, kind: 'lorry' },
        { p: 2, s: 176, x: -2.8, w: 1.6, l: 1.6, soft: true, kind: 'crates' }, { p: 2, s: 214, x: 2.8, w: 1.6, l: 1.6, soft: true, kind: 'crates' },
        { p: 5, s: 128, x: 2.5, w: 1.4, l: 1.6, soft: true, kind: 'crates' }, { p: 5, s: 206, x: -2.6, w: 1.4, l: 1.6, soft: true, kind: 'crates' },
        { p: 4, s: 122, x: 2.9, w: 1.6, l: 1.6, soft: true, kind: 'crates' }, { p: 4, s: 204, x: -2.9, w: 1.6, l: 1.6, soft: true, kind: 'crates' },
      ],
      POLICE_POSTS: [{ s: at.offices.s0 + 190, x: -1 }, { s: at.ginza.s0 + 60, x: -1 }, { s: at.bridge.s0 + 380, x: -1 }, { s: at.wangan.s0 + 420, x: -1 }], // on the left-hand shoulder, like anybody who stops here
      GROUND: { y: 0.1, cut: 0.3, box: [-780, -900, 2640, 2040], sea: true, plain: [PORT, SQUARE] }, // sea: the water at the edge of the box goes on for ever. plain: paved, no streets drawn on it
      GANTRIES: [[60, 'signShibuya'], [at.trees.s0 + 70, 'signShinjuku'], [at.offices.s0 + 110, 'signTower'], [at.towerout.s0 + 20, 'signGinza'], [at.ginza.s1 - 60, 'signAkiba'], [at.river1.s0 + 40, 'signBridge'], [at.bridge.s1 - 90, 'signDaikoku'], [at.wangan.s0 + 70, 'signBayshore']],
      LABELS: [['Shibuya', 250, -40, 'middle'], ['Omotesando', 655, -350, 'start'], ['Shinjuku', 235, -690, 'start'], ['C1 Ring', -165, -300, 'start'], ['Shiba Park', 740, 285, 'middle'], ['Ginza', 1200, -270, 'end'], ['Akihabara', 1205, -520, 'end'], ['Sumida', 1300, 10, 'start'], ['Harbour Bridge', 960, 520, 'start'], ['Daikoku', 850, 780, 'start'], ['Bayshore', 250, 950, 'middle'], ['Port Tunnel', -290, 400, 'start']],
      /**
       * The ways out, for whoever joins this map to the others. to: the map at the other end. Each way out has a slip road off the left-hand
       * edge and one back on, and their tunnel mouths stand near each other: leave.s and join.s are where they meet the lap, x how far right of its centre line (so below zero),
       * mouth where the tunnel starts (h = the way a car drives through it: out of here, or into here; half = kerb to middle; high = to the roof).
       * link is the whole thing with both roads as paths { X, Y, Z, H ... }. Both are in paths and
       * ways like any other road; the lap is only wide enough to use them after openLinks(true), in free drive
       */
      // free drive (roam.js): where slides are counted, speed cameras, places to stop
      ZONES: [{ id: 'scramble', name: 'THE SCRAMBLE', from: at.scramble.s0 - 40, to: at.scramble.s1 + 40 }, { id: 'spiral', name: 'DAIKOKU RING', from: at.spiral.s0, to: at.spiralin.s1 }, { id: 'spiralup', name: 'BAYSHORE SPIRAL', from: at.spiralup.s0, to: at.spiralup.s1 }],
      CAMERAS: [{ id: 'ring', name: 'RING FLYOVER', s: (at.offices.s0 + at.offices.s1) / 2 }, { id: 'bridge', name: 'BAY BRIDGE', s: (at.bridge.s0 + at.bridge.s1) / 2 }, { id: 'wangan', name: 'BAYSHORE', s: at.wangan.s0 + 620 }],
      STOPS: [{ id: 'daikoku', kind: 'garage', name: 'DAIKOKU PARKING', s: (at.lotrow.s0 + at.lotrow.s1) / 2, r: 46 }, { id: 'bay', kind: 'photo', name: 'BRIDGE LOOKOUT', s: at.bridge.s0 + 300, r: 40 }, { id: 'cross', kind: 'photo', name: 'SCRAMBLE LOOKOUT', s: (at.scramble.s0 + at.scramble.s1) / 2, r: 30 }],
      HOUSES: [{ id: 'ramp', kind: 'garage', name: 'RAMP GARAGE', jp: '坂下車庫', s: at.ramp.s0 + 6, side: 1 }, { id: 'solder', kind: 'garage', name: 'SOLDER LANE LOCKUP', jp: '半田横丁車庫', s: at.akiba2.s1 - 20, side: -1 }, { id: 'shed', kind: 'shed', name: 'SHED NINE', jp: '九番倉庫', s: at.lotout.s0 + 36, side: 1 }], // safe houses (game/safehouse.js)
      // Where there is room to turn round: r = half the clear width, so a car that turns inside r can go back the way it came
      TURNS: [['start', 0], ['scramble', (at.scramble.s0 + at.scramble.s1) / 2], ['ginza', at.ginza.s0 + 60], ['clock', (at.ginzaturn.s0 + at.ginzaturn.s1) / 2], ['lot', (at.lotrow.s0 + at.lotrow.s1) / 2], ['bayshore', at.wangan.s0 + 400]].map(([id, s]) => { const o = P(s); return { id, s, x: o.x, y: o.y, z: o.z, h: o.h, r: R1(Math.min(o.wl, o.wr)) }; }),
      // Ground nothing may be built on, besides the roads: segments with a half width in metres
      KEEP: [
        { x0: 478, z0: 0, x1: TOWER.x - 60, z1: 0, half: 24 },                          // the sight line from the avenue to the Tower
        { x0: TOWER.x, z0: 0, x1: TOWER.x, z1: 0, half: 74 },                           // its feet
        { x0: SCENE.crossing.x, z0: SCENE.crossing.z, x1: SCENE.crossing.x, z1: SCENE.crossing.z, half: 40 }, // the square
        ...SCENE.train.path.slice(1).map(([x, z], i) => ({ x0: SCENE.train.path[i][0], z0: SCENE.train.path[i][1], x1: x, z1: z, half: SCENE.train.half + 3 })),
      ],
    };
  },
};

// ---------------------------------------------------------------- SCENE: where everything stands
// All in metres, world axes (x east, z south, y up), headings h in radians (0 north, clockwise). A thing with heading h faces
// (sin h, -cos h) and its right hand is (cos h, sin h). s is distance along the lap, x "off" is metres right of its centre line.
//
//   crossing   { x, y, z, r }  middle of the scramble and the radius of open asphalt round it
//     .arms    five streets: { id, h (away from the square), x, z (its mouth), half (kerb to middle), len, drive (cars race on it) }. As at the real
//              crossing: avenue west, north, tower east (under the tracks), south past the station, center-gai north-west
//     .zebras  { id, x, z, h (the way people walk), len (along the walk), wide (across it), y }  one on each street, ONE long diagonal, from the
//              station to the mouth of center-gai, and a shorter slant the other way on the avenue's side. Bars run across the walk: paint bars BAR metres deep and `wide` long, one every 2 x BAR along `len`
//     .crowd   strips where people wait: { x, z, h (they look this way), w (along the kerb), d (deep), y }. Clear of the driven road
//     .corners building plots round the square: { id, x, z, h (faces the square), w, d }  the big screens go here
//   rail       the first railway bridge over the lap, where Omotesando begins: { s, x, z, h (of the track), y (underside), half }
//   train      { path [[x, z]...], y (top of rail), half (of the deck), over [{ p, s, x, z, h, half (of the road) }] }  the whole line, beside the square and
//              then over the road twice, the second time into Shinjuku. `over` = every road at street level it crosses: no pier may stand there
//   trees      { from, to, off, every }  rows of zelkovas either side of Omotesando, off metres beyond the asphalt
//   gate       Shinjuku's street arch: { s, x, y, z, h (the way you drive under it), half, high }
//   neon       { from, to }  the canyon: signs on both sides between these distances
//   tower      { x, z, y, high, base (half the square the feet stand on) }
//   bridge     { from, to, towers [{ s, x, y (road), z, h, half }], anchors [the same], sag }  deck is drawn by the track
//   lot        { y, bays [{ x, z, h (nose), w, l }], lamps [{ x, z, high }], shops { x, z, h, w, d }, spirals [{ x, z, r, y0, y1 }] }  the first spiral is
//              the great ring round the parking area, the second the way up to the Bayshore line
//   ring       the C1 between the ramp and the Tower: { from, to, over: { s, x, y, z, h, half, under (y of the deck's belly), road (lap distance below) }, deck [[from, to]...] where a second deck runs over it }
//              over = where it crosses the avenue. You meet it as the first thing overhead out of the tunnel
//   decks      the two ways round the Tower: { split { s }, join { s }, upper { from, to, top { x, y, z } }, lower { p (index in paths), from, to, low { s, x, y, z } } }
//   ginza      { from, to, clock { x, z, h, r } }  the boulevard, and the plot inside the wide left: one landmark building with a clock belongs there
//   akiba      { from, to, corners [{ x, z, h (faces the way you arrive), r }] }  the electric street: a wall of screens where the road turns away
//   canal      { p (index in paths), from, to, y, water: { x, z } }  the low road along the Kanda, water a metre below it on the right
//   river      { from, to }  the high road down the Sumida: along the bank at first, then on piers in the water
//   furukawa   { from, to }  the stretch of the ring that stands in its canal
//   water      { y }   island { poly }   tunnel { mouths [{ s, x, y, z, h, in }] }   wangan { from, to }
const BAR = 0.45, R2 = (v) => Math.round(v * 100) / 100;
function* scene({ M, P, TUNNELS, LOOKOUT, ISLANDS, DECKED, ox, oz }) {
  const { main, at, paths } = M, q = at.scramble, mid = P((q.s0 + q.s1) / 2);
  const cx = Math.round(mid.x + 5), cz = Math.round(mid.z - 5), y = STREET;
  const arm = (id, deg, half, len, drive, d) => { const h = deg * RAD; return { id, h, x: Math.round(cx + Math.sin(h) * d), z: Math.round(cz - Math.cos(h) * d), half, len, drive }; };
  const road = (id, s, turn, len) => { const o = P(s); return { id, h: o.h + turn, x: o.x, z: o.z, half: Math.min(o.wl, 10), len, drive: true }; };
  const north = P(q.s1 - 8), west = P(q.s0 + 6);
  const zebra = (id, x, z, h, len, wide) => ({ id, x: Math.round(x * 10) / 10, z: Math.round(z * 10) / 10, h, len, wide, y });
  const kerb = (s, side, from, w, d) => { const o = sample(main, s, {}), e = side < 0 ? o.wl : o.wr, off = side * (e + from + d / 2), x = o.x + Math.cos(o.h) * off, z = o.z + Math.sin(o.h) * off; return { x: Math.round(x * 10) / 10, z: Math.round(z * 10) / 10, h: o.h - side * Math.PI / 2, w, d, y: y + 0.12 }; };
  const crowd = [];
  for (let s = q.s0 + 2; s < q.s1; s += 9) crowd.push(kerb(s, 1, 1.6, 11, 7));   // the wide side: station and east arm
  for (let s = q.s0 + 4; s < q.s1; s += 18) crowd.push(kerb(s, -1, 1.6, 8, 5));

  // the parking area: double rows of bays wherever the roads, the ring and the lookout leave room. They lie along the road through them, 21.5 m apart
  const roads = []; for (const p of paths) for (let i = 0; i <= p.n; i += 2) if (Math.hypot(p.X[i] - ox, p.Z[i] - oz) < 420) roads.push([p.X[i], p.Z[i], (Math.max(p.WL[i], p.WR[i]) + 4.6) ** 2]);
  const coil = (p) => { const o = P((p.sa + p.sb) / 2, Math.sign(p.deg) * p.R); return { x: Math.round(o.x), z: Math.round(o.z), r: p.R, y0: P(p.s0).y, y1: P(p.s1).y }; };
  const spirals = [coil(at.spiral), coil(at.spiralup)], shops = { x: ox - 90, z: oz - 2, h: 90 * RAD, w: 46, d: 12 };
  const kerbs = squares(Math.sqrt(Math.max(...roads.map((q) => q[2])))); roads.forEach(([a, b], i) => kerbs.put(a, b, i));
  const near = (x, z) => { if (kerbs.near(x, z, (i) => (roads[i][0] - x) ** 2 + (roads[i][1] - z) ** 2 < roads[i][2])) return true; return Math.hypot(x - LOOKOUT.x, z - LOOKOUT.z) < 31 || Math.hypot(x - spirals[1].x, z - spirals[1].z) < spirals[1].r + 9 || (Math.abs(x - shops.x) < shops.d / 2 + 8 && Math.abs(z - shops.z) < shops.w / 2 + 3); };
  const row = P((at.lotrow.s0 + at.lotrow.s1) / 2), rc = Math.cos(row.h), rs = Math.sin(row.h), spot = (u, v) => [R2(ox + rc * u + rs * v), R2(oz + rs * u - rc * v)]; // u across the rows, v along them
  const bays = [], lamps = [];
  for (let k = -12; k <= 12; k++) for (const e of [-1, 1]) {
    const u = k * 21.5 + 4 + e * 2.65; let run = []; const keep = () => { if (run.length > 4) bays.push(...run); run = []; };   // three spaces on their own are not a car park
    for (let v = -370; v < 170; v += 2.75) { const [x, z] = spot(u, v), n = [spot(u - 6, v), spot(u + 6, v), spot(u - 2.6, v), spot(u + 2.6, v)]; if (inPoly(ISLANDS[0], ...n[0]) && inPoly(ISLANDS[0], ...n[1]) && !near(...n[2]) && !near(...n[3])) run.push({ x, z, h: row.h - (e * Math.PI) / 2, w: 2.75, l: 5.2 }); else keep(); }
    keep();
    yield; if (e > 0) for (let v = -352; v < 160; v += 44) { const [x, z] = spot(k * 21.5 + 4, v); if (inPoly(ISLANDS[0], x, z) && !near(x, z)) lamps.push({ x, z, high: 11 }); }
  }

  yield; const B = at.bridge, span = 330, t0 = (B.s0 + B.s1) / 2 - span / 2 + 4;
  const post = (s) => { const o = P(s); return { s, x: o.x, y: o.y, z: o.z, h: o.h, half: o.wl }; };
  // the loop line: up from the south under the ring road, past the square on its east side, over Omotesando and over the way into Shinjuku
  const train = { path: [[-1500, 420], [-700, 320], [-380, 262], [-150, 236], [100, 246], [270, 262], [400, 264], [480, 252], [528, 212], [544, 150], [541, 60], [537, -60], [534, -160], [526, -262], [506, -370], [474, -480], [436, -610], [396, -760], [350, -1000], [300, -1500]], y: 7.6, half: 5, over: [] };
  const across = (p, path, [ax, az], [bx, bz]) => { // where a road passes under one straight of it
    const dx = bx - ax, dz = bz - az, side = (i) => (path.X[i] - ax) * dz - (path.Z[i] - az) * dx, on = (i) => { const t = ((path.X[i] - ax) * dx + (path.Z[i] - az) * dz) / (dx * dx + dz * dz); return t >= 0 && t < 1; };
    for (let i = 1; i <= path.n; i++) if (side(i - 1) * side(i) <= 0 && on(i) && path.Y[i] < 5 && path.Y[i] > -3) { const o = P(i * path.ds, 0, path); train.over.push({ p, s: o.s, x: o.x, z: o.z, h: Math.atan2(dx, -dz), half: Math.max(o.wl, o.wr) }); }
  };
  for (let k = 0; k < train.path.length - 1; k++) { paths.slice(0, M.branches.length + 1).forEach((path, p) => across(p, path, train.path[k], train.path[k + 1])); if (k % 4 === 3) yield; }
  train.over.sort((a, b) => a.p - b.p || a.s - b.s);
  yield; const rail = train.over[0], gate = P(at.gate.s0 + 62);
  // the gate over the way into Shinjuku: where a side road runs along the street it spans that too, so no foot stands in either
  { const c = Math.cos(gate.h), n = Math.sin(gate.h); let L = gate.wl; for (const b of M.branches) for (let i = 0; i <= b.path.n; i++) { const dx = b.path.X[i] - gate.x, dz = b.path.Z[i] - gate.z, u = dx * c + dz * n; if (Math.abs(dx * n - dz * c) < 1.5 && u < 0 && u > -gate.wl - 12) L = Math.max(L, b.path.WL[i] - u); } gate.half = (L + gate.wr) / 2 + 1.4; gate.off = (gate.wr - L) / 2; }

  // where the ring crosses the avenue
  let over = null; for (let s = at.offices.s0; s < at.offices2.s1; s += 1) { const o = P(s); if (!over || Math.abs(o.z) < Math.abs(over.z)) over = o; }
  over = { s: over.s, x: over.x, y: over.y, z: over.z, h: over.h, half: over.wl, under: Math.round((over.y - 2.3) * 10) / 10, road: main.L + over.x };
  // the two decks round the Tower
  const low = M.branches[2], pick = (path, s0, s1, best) => { let b = null; for (let s = s0; s < s1; s += 2) { const o = P(s, 0, path); if (!b || best(o, b)) b = o; } return { s: Math.round(b.s), x: b.x, y: b.y, z: b.z }; };
  const decks = { split: { s: low.s0 }, join: { s: low.s1 }, upper: { from: low.s0, to: low.s1, top: pick(main, low.s0, low.s1, (a, b) => a.y > b.y) }, lower: { p: 3, from: 0, to: low.path.L, low: pick(low.path, 0, low.path.L, (a, b) => a.y < b.y - 0.05) } };
  const wet = M.branches[3].path, canal = { p: 4, from: 30, to: wet.L - 110, y: pick(wet, 0, wet.L, (a, b) => a.y < b.y - 0.01).y, water: (({ x, z }) => ({ x, z }))(P(wet.L / 2, wet.WR[0] + 12, wet)) };
  // the plot a bend turns round, and the wall you see as you come up to it
  const inside = (p) => { const o = P((p.s0 + p.s1) / 2), k = Math.sign(p.deg), d = p.R; return { x: Math.round((o.x + Math.cos(o.h) * k * d) * 10) / 10, z: Math.round((o.z + Math.sin(o.h) * k * d) * 10) / 10, h: o.h - k * Math.PI / 2, r: Math.round((d - o.wl - 5) * 10) / 10 }; };
  const ahead = (p) => { const o = P(p.s0), d = p.R + o.wl + 6; return { x: Math.round((o.x + Math.sin(o.h) * d) * 10) / 10, z: Math.round((o.z - Math.cos(o.h) * d) * 10) / 10, h: o.h + Math.PI, r: 9 }; };
  const clock = inside(at.ginzaturn);
  return {
    crossing: {
      x: cx, z: cz, y, r: 36, bar: BAR,
      arms: [road('avenue', q.s0, Math.PI, 400), road('north', q.s1, 0, 110), arm('tower', 93, 9, 240, false, 36), arm('south', 190, 7, 150, false, 36), arm('center-gai', 322, 5.5, 130, false, 36)],
      zebras: [
        zebra('west', west.x, west.z, 0, 27, 6.5), zebra('north', north.x, north.z, north.h + Math.PI / 2, 26, 6.5),
        zebra('east', cx + 29, cz + 2, 3 * RAD, 24, 8), zebra('south', cx - 5, cz + 29, 100 * RAD, 23, 8),
        zebra('diagonal', cx + 3, cz - 1, 146 * RAD, 38, 9.5),
        zebra('slant', cx - 22, cz + 11.3, 30 * RAD, 51, 9.5), // the first fifty metres past the near one were bare tarmac
      ],
      crowd,
      corners: [{ id: 'station', x: cx + 45, z: cz + 58, h: 322 * RAD, w: 34, d: 26 }, { id: 'thin', x: cx + 51, z: cz - 52, h: 225 * RAD, w: 26, d: 20 }, { id: 'round', x: cx - 18, z: cz - 68, h: 165 * RAD, w: 32, d: 26 }, { id: 'slab', x: cx - 66, z: cz - 27, h: 108 * RAD, w: 30, d: 26 }, { id: 'wedge', x: cx - 48, z: cz + 58, h: 40 * RAD, w: 36, d: 30 }],
    },
    rail: { s: rail.s, x: rail.x, z: rail.z, h: rail.h, y: 5.9, half: 5 }, train,
    trees: { from: at.trees.s0 + 30, to: at.trees3.s1 - 10, off: 2.6, every: 9 },
    gate: { s: gate.s, x: gate.x + Math.cos(gate.h) * gate.off, y: gate.y, z: gate.z + Math.sin(gate.h) * gate.off, h: gate.h, half: gate.half, high: 8.5 }, neon: { from: at.gate.s0 + 62, to: at.out.s1 },
    tower: { ...TOWER, y: 0.1, high: 333, base: 40 },
    bridge: { from: B.s0 + 20, to: B.s1 - 10, towers: [post(t0), post(t0 + span)], anchors: [post(B.s0 + 72), post(B.s1 - 16)], high: 78, sag: 60 },
    lot: { y, bays, lamps, shops, spirals },
    ring: { from: at.climb.s0, to: at.split.s1, over, deck: DECKED }, decks, 
      // where people have pulled in: the rail stops, the kerb gives way and somebody is parked there, out of your way. track3d.js leaves the rail out, tokyo/kerbside.js fills them
      bays: [[at.avenue.s0 + 22, 46, -1, 'cab'], [at.avenue.s0 + 92, 44, -1, 'work'], [at.avenue.s0 + 168, 34, -1, 'bus'], [at.avenue.s0 + 232, 52, -1, 'mix'], [at.avenue.s0 + 6, 48, 1, 'work'], [at.avenue.s0 + 76, 36, 1, 'bus'], [at.avenue.s0 + 136, 56, 1, 'cab'], [at.avenue.s0 + 216, 50, 1, 'mix'], [at.avenue.s0 + 290, 40, 1, 'cab'],
        [at.avenue0.s0 + 8, 40, -1, 'mix'], [at.avenue0.s0 + 66, 44, -1, 'cab'], [at.avenue0.s0 + 26, 34, 1, 'bus'], [at.avenue0.s0 + 74, 40, 1, 'mix'], [at.rail.s0 + 34, 30, 1, 'cab'], [at.trees.s0 + 26, 30, -1, 'mix'],
        [at.gate.s0 + 30, 34, -1, 'cab'], [at.gate.s0 + 34, 28, 1, 'work'], [at.neon.s0 + 4, 32, 1, 'cab'], [at.down.s0 + 14, 34, 1, 'work'],
        [at.ginza.s0 + 12, 62, -1, 'cab'], [at.ginza.s0 + 104, 60, -1, 'mix'], [at.ginza.s0 + 8, 50, 1, 'mix'], [at.ginza.s0 + 90, 74, 1, 'cab'], [at.akiba.s0 + 4, 30, -1, 'cab'], [at.akiba2.s0 + 6, 52, -1, 'work'], [at.akiba2.s0 + 6, 28, 1, 'mix'], [at.akiba4.s0 + 10, 44, -1, 'work'], [at.akiba4.s0 + 16, 34, 1, 'mix'],
      ].map(([s, len, side, kind]) => ({ s0: s, s1: s + len, side, kind })),
      ginza: { from: at.ginza.s0, to: at.ginzaturn.s1, clock }, akiba: { from: at.akiba.s0, to: at.akiba4.s1, corners: [ahead(at.akiba1), ahead(at.akiba3)] },
    canal, river: { from: at.river1.s0, to: at.bridge.s0 }, furukawa: { from: at.ring1.s0 + 60, to: at.split.s1 - 30 },
    water: { y: -1.2 }, island: { poly: ISLANDS[0] }, wangan: { from: at.wangan.s0, to: at.port.s0 + 140 },
    tunnel: { mouths: [{ ...post(TUNNELS[0][0]), in: true }, { ...post(TUNNELS[0][1]), in: false }] },
  };
}
