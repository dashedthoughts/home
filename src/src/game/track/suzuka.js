// SUZUKA, ON A RACE NIGHT: the real circuit, true to its size. 5.8 kilometres, and the only lap here that crosses over itself.
//
// Where the shape comes from. Corner order, directions, length (5.807 km), width (10 to 16 m), the 800 m straight that runs
// downhill, the back straight on the bridge and the two-part 130R:
//   https://www.suzukacircuit.jp/eng/course_s    https://en.wikipedia.org/wiki/Suzuka_Circuit    https://www.webcartop.jp/2022/06/910806
// The straights and arcs below were worked out by hand and then adjusted against two open survey outlines, which are not in this repo:
//   https://github.com/TUMFTM/racetrack-database    https://github.com/bacinger/f1-circuits
// Heights: the 5 m laser survey of the Geospatial Information Authority of Japan, read along the lap, less ten metres:
//   https://maps.gsi.go.jp/development/ichiran.html#dem
// Different on purpose: 12 m of road where the real one has 10, half a metre more air under the bridge, a sea ten times nearer, and
// scenery that is made up. Every board carries an invented name.
//
// Extra to what build.js asks of a piece:  run [left, right] metres of grass before the wall, sand [left, right] = it is gravel.
import { S, C, RAD, sample, squares } from './build.js';

const PIT_S = 150; // where the car stands in the menu: this far down the pit lane

const zone = (name, jp, color, o = {}) => ({ name, jp, color, lamp: '#eef2ff', wall: 'none', env: [0.55, 22], gap: 0, ...o });
const DISTRICTS = {
  grid: zone('MAIN STRAIGHT', 'メインストレート', '#ff4d6d', { env: [1, 16] }),
  ess: zone('S CURVES', 'S字', '#ffb52e'),
  climb: zone('THE CLIMB', '逆バンク', '#8fdc8a'),
  degner: zone('DEGNER', 'デグナー', '#5fbcff'),
  hairpin: zone('HAIRPIN', 'ヘアピン', '#ff8a3c'),
  spoon: zone('SPOON', 'スプーン', '#c7a6ff'),
  back: zone('BACK STRAIGHT', '西ストレート', '#3fe0d0'),
  last: zone('LAST CHICANE', '最終シケイン', '#ff5ea8'),
};

export default {
  id: 'suzuka', name: 'Suzuka', jp: '鈴鹿', place: { name: 'SUZUKA', jp: '鈴鹿' }, DISTRICTS, linear: true,
  startH: 140 * RAD,
  lap: [
    S(618, { id: 'start', d: 'grid', w: 7.4, y: 11.2, run: [5, 6], bank: 0.5, free: 'a' }),
    C(111.5, 72.5, { id: 't1', w: 6.4, y: 7.2, run: [26, 6], name: 'Turn 1' }),
    C(50, 116.5, { id: 't2', y: 9.3, run: [24, 5], sand: [1, 0], name: 'Turn 2' }),
    S(99, { id: 's0', d: 'ess', w: 6, y: 12, run: [9, 9], sand: [0, 0] }),
    C(89.5, -54, { id: 's1', y: 14.6, run: [6, 13], name: 'S curves' }),
    S(4, {}),
    C(74, 71, { id: 's2', y: 19.8, run: [13, 6], name: 'S curves, second' }),
    S(31, {}),
    C(93, -74.5, { id: 's3', y: 28.4, run: [6, 13], name: 'S curves, third' }),
    S(8, {}),
    C(73.5, 108.5, { id: 's4', y: 27.6, run: [14, 5], bank: 0.2, name: 'S curves, last' }), // the camber falls away here: they call it the reverse bank
    S(10, {}),
    C(119.5, -101.5, { id: 'seven', d: 'climb', y: 40.2, run: [5, 16], bank: 0.6, name: 'Turn 7, the climb' }),
    C(152, -34, { id: 'seven2', y: 40.9 }),
    C(237, -25.5, { id: 'seven3', y: 39.2, run: [7, 12] }),
    S(94, { id: 'todeg', d: 'degner', y: 37.9 }),
    C(57.5, 45, { id: 'deg1', y: 36.4, run: [18, 5], sand: [1, 0], name: 'Degner 1' }),
    S(82, { id: 'degs', y: 34.4, run: [14, 6] }),
    C(39.5, 83, { id: 'deg2', y: 33.2, run: [18, 5], sand: [1, 0], name: 'Degner 2' }),
    S(135, { id: 'under', y: 33.2, run: [6, 6], sand: [0, 0] }),
    S(78, { id: 'rise', d: 'hairpin', y: 36.4, run: [10, 8] }),
    C(131.5, 35, { id: 'ten', y: 41.6, run: [13, 6], name: 'Turn 10' }),
    S(47, { id: 'brake', w: 6.6, y: 43.4 }),
    C(25.5, -176.5, { id: 'hairpin', y: 45.6, run: [3, 18], sand: [0, 1], name: 'Hairpin' }),
    S(65, { id: 'off', w: 6, y: 46.2, run: [8, 8], sand: [0, 0] }),
    C(191, 80, { id: 'long', d: 'spoon', y: 45, crest: 1.8, run: [14, 7], name: 'The long right' }),
    S(37, { y: 43 }),
    C(286, 48.5, { id: 'long2', y: 47.2 }),
    S(102, { id: 'tospoon', y: 47.6, run: [7, 14] }),
    C(75, -104.5, { id: 'spoon', w: 6.4, y: 47.8, run: [5, 24], sand: [0, 1], name: 'Spoon' }),
    S(5, {}),
    C(63, -100.5, { id: 'spoon2', y: 44.2, name: 'Spoon, second half' }),
    S(48, { id: 'exit', d: 'back', y: 41, run: [7, 14], sand: [0, 0] }),
    C(859, -9.5, { y: 34.8, run: [7, 8] }),
    C(859, -12, { y: 38.6 }),
    S(459, { id: 'back', y: 40.3, run: [6, 6], free: 'b' }),
    C(87.5, -37.5, { id: 'r130', d: 'last', w: 6.6, y: 40.8, run: [5, 26], sand: [0, 1], name: '130R' }), // tight first, then it opens: two radii since 2003
    C(332.5, -27.5, { id: 'r130b', w: 6.4, y: 41.9 }),
    S(120, { id: 'tochicane', y: 44.6, run: [9, 9], sand: [0, 0] }),
    C(31, 81.5, { id: 'chicane', w: 6.2, y: 44.6, run: [16, 2], name: 'Last chicane' }),
    S(10, {}),
    C(26, -77, { id: 'chicane2', y: 43.2, run: [2, 9], name: 'Last chicane, left' }),
    C(92.5, 47, { id: 'last', w: 6.6, y: 38.4, run: [13, 4], name: 'Last corner' }),
    S(15, {}),
    C(137, 46, { id: 'last2', w: 7.4, y: 30.4 }),
    S(66, { id: 'home', d: 'grid', y: 28.3, run: [5, 6] }),
  ],
  branches: () => [], // a real circuit has one way round
  // the ways out to the other maps and back in: off the back straight, and off the long right before Spoon. Both on the outside of the circuit
  links: (at) => [
    { id: 'toTokyo', to: 'tokyo', name: 'TOKYO', jp: '東京', road: 'COAST LINK',
      in: { s: at.back.s0 + 20, w: 5.5, bend: -40, deep: 24, pieces: [S(26), C(80, -70), S(120, { y: 36 })] },
      out: { s: at.back.s0 + 200, w: 5.5, bend: 0, deep: 16, pieces: [S(26), C(80, 70), S(120, { y: 36 })] } },
    { id: 'toKite', to: 'kite', name: 'KITE BAY', jp: '凧湾', road: 'SOUTH LINK',
      in: { s: at.long2.s0 - 20, w: 5.5, bend: -40, deep: 16, pieces: [S(26), C(70, -70), S(110, { y: 42 })] },
      out: { s: at.long2.s0 + 160, w: 5.5, bend: -60, deep: 16, pieces: [S(14), C(58, 90), S(100, { y: 42 })] } },
    { id: 'toPass', to: 'pass', name: 'FOXFIRE PASS', jp: '狐火峠', road: 'HILL LINK', // after Spoon, towards the hills in the west
      in: { s: at.exit.s0 + 15, w: 5.5, bend: 0, deep: 8, pieces: [S(26), C(60, -40), S(90, { y: 34 })] },
      out: { s: at.exit.s0 + 175, w: 5.5, bend: 0, deep: 16, pieces: [S(26), C(60, 70), S(90, { y: 31 })] } },
  ],
  *data(M) {
    const { main, at, LAP_LENGTH: L } = M, o = {};
    const P = (s, x = 0) => { sample(main, s, o); return { s, x: o.x + Math.cos(o.h) * x, y: o.y - Math.sin(o.cam) * x, z: o.z + Math.sin(o.h) * x, h: o.h, wl: o.wl, wr: o.wr, g: o.g }; };
    const CROSS = crossing(main, at);
    yield; yield* runoff(main, CROSS); yield;

    // every bend by its name, the fast ones too: this lap is learned corner by corner. call = say it on the screen
    const corners = [];
    for (const p of main.pieces) if (p.R && p.name) corners.push({ s: p.s0 + p.ease * 0.5, end: p.s1, mid: (p.s0 + p.s1) / 2, dir: Math.sign(p.deg), R: p.R, deg: Math.abs(p.deg), level: p.R < 45 ? 3 : p.R < 80 ? 2 : 1, name: p.name, call: true });

    const lane = P(PIT_S); sample(main, PIT_S, o); Object.assign(lane, P(PIT_S, o.wr + o.gr + 0.55 + 6.75)); // the middle of the pit lane (render/suzuka/marks.js)
    const grid = P(L - 31.5, -2.6); // third row, on the left: far enough back that the start sign is not mirrored in the floor
    return {
      ZONES: [{ id: 'ess', name: 'S CURVES', from: at.s1.s0 - 20, to: at.s4.s1 }, { id: 'hairpin', name: 'HAIRPIN', from: at.hairpin.s0 - 30, to: at.hairpin.s1 + 30 }],
      CAMERAS: [{ id: 'main', name: 'MAIN STRAIGHT', s: 520 }, { id: 'back', name: 'BACK STRAIGHT', s: at.back.s0 + 380 }],
      STOPS: [{ id: 'pits', kind: 'garage', name: 'PIT GARAGES', s: 70, r: 40 }, { id: 'over', kind: 'photo', name: 'CROSSOVER LOOKOUT', s: at.long.s0 + 60, r: 36 }],
      corners, TUNNELS: [], BURIED: [], ISLANDS: [], BLOCKS: [], POLICE_POSTS: [], GANTRIES: [],
      SECTORS: [{ s: at.todeg.s0, name: 'S CURVES' }, { s: at.off.s1, name: 'HAIRPIN' }, { s: at.exit.s1, name: 'SPOON' }, { s: L, name: '130R' }],
      ATTRACT: [at.start.s0 + 60, at.s0.s0 + 20, at.under.s0 - 30, at.off.s0, at.back.s0],
      HOME: { s: at.start.s0 + 60, V: 40, hold: 0 },
      FILE_SPOTS: [
        { p: 0, s: at.start.s0 + 380, x: 4.8 }, { p: 0, s: at.s0.s0 + 70, x: -3.4 }, { p: 0, s: at.s4.s0 + 96, x: 3.4 }, { p: 0, s: at.seven2.s0 + 40, x: -3.2 }, { p: 0, s: at.under.s0 + 70, x: 2.6 },
        { p: 0, s: at.off.s0 + 46, x: -3 }, { p: 0, s: at.long2.s0 + 120, x: 3.2 }, { p: 0, s: at.spoon2.s0 + 60, x: -3.4 }, { p: 0, s: CROSS.over, x: 3 }, { p: 0, s: at.tochicane.s0 + 100, x: -3.2 },
      ],
      waterPoly: [[1560, -900], [1500, -300], [1330, 160], [1120, 560], [980, 980], [900, 1700], [3000, 1700], [3000, -900]],
      GROUND: { y: -0.3, cut: -99, box: [880, -920, 2140, 2640] },
      LOOKOUT: { x: grid.x, z: grid.z, y: grid.y, h: grid.h - 0.12, g: grid.g, stage: { x: lane.x, y: lane.y + 0.045, z: lane.z, h: lane.h, g: lane.g, stand: [0.6, 0, 0.13], floor: [12.4, 60] }, finish: { me: [2.6, 9], second: [-2.4, 11.5], first: [-2.8, 14.5], rest: [[9.4, 3.4], [9, 0.8], [6, -1.8]] } },
      LABELS: [['Turn 1', 570, 370, 'end'], ['S curves', 50, 590, 'end'], ['Degner', -620, 330, 'middle'], ['Hairpin', -650, -330, 'middle'], ['Spoon', -1500, -420, 'middle'], ['130R', -630, -40, 'start'], ['Chicane', -290, -200, 'middle']],
      SCENE: { circuit: true, title: 'SUZUKA NIGHT RACE', cross: CROSS, wheel: { x: 330, z: 150, r: 26 }, pit: { from: L - 230, to: L + 330 }, stand: { from: L - 210, to: L + 420 } },
    };
  },
};

/** where the back straight goes over: { under, over } distances along the lap, and the point itself */
function crossing(m, at) {
  let best = 1e9, u = 0, v = 0; const a = at.under, b = at.back;
  for (let i = Math.round(a.s0 / m.ds); i < a.s1 / m.ds; i++) for (let j = Math.round(b.s0 / m.ds); j < b.s1 / m.ds; j++) { const d = Math.hypot(m.X[i] - m.X[j], m.Z[i] - m.Z[j]); if (d < best) { best = d; u = i; v = j; } }
  return { under: u * m.ds, over: v * m.ds, x: m.X[u], z: m.Z[u], y0: m.Y[u], y1: m.Y[v], half: 15 };
}

/** main.GL, GR = metres of grass or gravel between the asphalt and the wall. main.SL, SR = 1 where it is gravel */
function* runoff(m, X) {
  const n = m.n, ds = m.ds, G = [new Float64Array(n + 1), new Float64Array(n + 1)], sand = [new Float64Array(n + 1), new Float64Array(n + 1)];
  let run = [6, 6], sd = [0, 0], i = 0;
  for (const p of m.pieces) { run = p.run || run; sd = p.sand || sd; for (; i <= n && i * ds < p.s1 + 1e-6; i++) for (const k of [0, 1]) { G[k][i] = run[k]; sand[k][i] = sd[k]; } }
  const near = (s, q) => Math.abs(((s - q + 1.5 * m.L) % m.L) - m.L / 2);
  const road = squares(30); for (let j = 0; j < n; j += 3) road.put(m.X[j], m.Z[j], j);
  for (const k of [0, 1]) {
    const side = k ? 1 : -1, g = G[k], wrap = (j) => ((j % n) + n) % n;
    for (let a = 0; a < n; a++) {
      if (!(a % 400)) yield; const s = a * ds, over = near(s, X.over), under = near(s, X.under), w = k ? m.WR[a] : m.WL[a];
      if (over < X.half + 7) g[a] = 0; else if (under < 13) g[a] = 0.6;
      // no wall may stand nearer to another piece of road than to its own
      for (; g[a] > 0.6; g[a] -= 1) {
        const r = w + g[a] + 1, x = m.X[a] + Math.cos(m.H[a]) * r * side, z = m.Z[a] + Math.sin(m.H[a]) * r * side;
        if (!road.near(x, z, (j) => { const d2 = (m.X[j] - x) ** 2 + (m.Z[j] - z) ** 2; return d2 < 900 && Math.abs(m.Y[j] - m.Y[a]) < 5 && d2 < (Math.min(near(s, j * ds), 90) < 60 ? r - 0.8 : m.WL[j] + 5.5) ** 2; })) break;
      }
      g[a] = Math.max(0, g[a]);
    }
    yield; // the wall never steps: it closes in at one metre in four, and is then rounded
    for (let q = 0; q < 2; q++) { for (let a = 0; a < 2 * n; a++) g[wrap(a + 1)] = Math.min(g[wrap(a + 1)], g[wrap(a)] + ds * 0.25); for (let a = 2 * n; a > 0; a--) g[wrap(a - 1)] = Math.min(g[wrap(a - 1)], g[wrap(a)] + ds * 0.25); }
    const T = new Float64Array(n + 1); for (let q = 0; q < 2; q++) { for (let a = 0; a <= n; a++) { let t = 0; for (let j = -4; j <= 4; j++) t += g[wrap(a + j)]; T[a] = t / 9; } g.set(T); } g[n] = g[0]; sand[k][n] = sand[k][0];
  }
  [m.GL, m.GR] = G; [m.SL, m.SR] = sand;
}
