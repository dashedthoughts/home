// The night's deliveries. Each one bends the same swinging into a different game.
//   rings: the route, as knots on a thread. [i, j, h] is a point on the street grid (one of i, j may be fractional:
//   mid-street) or an object: { park }, { tower }, { stall }, { roof: [i, j] }, { board }, { front }.
//   kind: what the job measures. hour: the light. rain / wind: weather.
export const MISSIONS = [
  {
    id: 'first', kind: 'time', name: 'First drop', jp: '初便', hour: 'dusk', item: 'a knitted hat',
    rule: 'Follow the red thread. Faster is better.',
    start: { stall: true }, assist: { magnet: 62, guide: 1.4, gate: 16 }, medals: { gold: 26, silver: 45, bronze: 90 },
    rings: [[4.6, 1, 26], [4.2, 1, 26], [3.75, 1, 24], [3.3, 1, 28], [2.85, 1, 26], [2.4, 1, 28], [1.95, 1, 28], [1.5, 1, 26], [1.05, 1.05, 26], [1, 1.55, 28], [1, 1.95, 26], [1.45, 2, 28], [1.85, 2, 28], { roof: [2, 2.3], h: 50 }],
  },
  {
    id: 'noodles', kind: 'heat', name: 'While it is hot', jp: '熱いうちに', hour: 'sunset', item: 'one bowl of noodles',
    rule: 'The bowl cools as you fly. Every knot warms it. Street landings spill.',
    start: { stall: true }, assist: { magnet: 56, guide: 1.2, gate: 15 }, medals: { gold: 75, silver: 40, bronze: 1 },
    rings: [[5, 1.5, 26], [5, 1.93, 28], [4.55, 2, 26], [4.1, 2, 28], [3.65, 2, 28], [3.15, 2, 30], [3, 2.45, 32], [3.05, 2.92, 32], [3.5, 3, 34], [3.95, 3.05, 32], [4, 3.5, 28], [4.05, 3.95, 26], [4.5, 4, 24], { roof: [4.6, 4.5], h: 30, dis: 3 }],
  },
  {
    id: 'glass', kind: 'glass', name: 'Do not drop it', jp: 'われもの', hour: 'night', item: 'a glass wind chime',
    rule: 'It is glass. Land soft, keep off the walls, take your time.',
    start: { roof: [4, 4], h: 34, dis: 3 }, assist: { magnet: 56, guide: 1.2, gate: 15 }, medals: { gold: 90, silver: 65, bronze: 1 },
    rings: [[4, 3.6, 30], [4, 3.15, 28], [3.6, 3, 32], [3.1, 3, 34], [2.6, 3, 34], [2.15, 3, 30], [1.6, 3, 28], [1.08, 3.05, 28], [1, 3.5, 26], [1.05, 3.95, 24], [1.35, 4, 20], { park: true, dz: -4 }],
  },
  {
    id: 'balloon', kind: 'balloon', name: 'Runaway carp', jp: 'こいのぼり', hour: 'sunset', item: 'a balloon that will not wait',
    rule: 'The carp balloon is loose. Get close and grab the string.',
    start: { roof: [1, 3], h: 40 }, assist: { magnet: 70, guide: 1.1, gate: 5 }, medals: { gold: 40, silver: 75, bronze: 140 },
    path: [[1, 2.7, 34], [1, 2.2, 30], [1, 1.6, 32], [1, 1.15, 34], [1.5, 1, 30], [2, 0.7, 34], [2, 0.2, 38], [2.5, 0, 36], [3, 0.4, 40], [3, 0.9, 38], [2.5, 1, 34], [2, 1.4, 34], [2, 1.9, 36], [1.5, 2, 32]],
  },
  {
    id: 'drone', kind: 'race', name: 'Beat the machine', jp: '勝負', hour: 'night', item: 'a letter, by hand',
    rule: 'A company drone has the same address. Be there first.',
    start: { roof: [2, 1], h: 40 }, assist: { magnet: 48, guide: 1.0, gate: 14 }, medals: { gold: 8, silver: 0, bronze: -12 },
    cut: { at: 4, to: 10, p: [3.9, 1.9, 66] }, // the thread goes round a block; straight on and up is shorter
    rings: [[2, 1.4, 32], [2, 1.8, 28], [2.4, 2, 26], [2.8, 2, 26], [3, 2.4, 32], [3, 2.85, 36], [3.45, 3, 38], [3.9, 3, 36], [4, 2.55, 34], [4, 2.1, 32], [4, 1.65, 30], [4, 1.2, 30], [3.55, 1, 28], [3.1, 1, 30], [3, 0.6, 34], { roof: [3.1, 0.1], h: 40 }],
  },
  {
    id: 'train', kind: 'time', name: 'Last train', jp: '終電', hour: 'late', item: 'the driver’s umbrella',
    rule: 'Land on the train, run to the front, and hop off at the end.',
    start: { roof: [4, 0.2], h: 40 }, assist: { magnet: 44, guide: 0.9, gate: 14 }, medals: { gold: 28, silver: 55, bronze: 110 },
    rings: [[4, 0.6, 32], [4.1, 0.95, 30], [4.55, 1, 28], [4.95, 1.15, 30], { board: true }, { front: true }, [5, 4.1, 32], [4.6, 4, 28], [4.15, 4, 28], [4, 4.45, 28], { roof: [4, 5], h: 30 }],
  },
  {
    id: 'seek', kind: 'seek', name: 'Five kittens', jp: 'かくれんぼ', hour: 'late', item: 'a tin of sardines',
    rule: 'Five kittens on five roofs. The bell gets faster when you are close.',
    start: { roof: [1, 2], h: 40 }, assist: { magnet: 0, guide: 0, gate: 5 }, medals: { gold: 70, silver: 130, bronze: 240 },
    hides: [[1, 1], [1.5, 2], [2, 3], [1, 3.4], [0.6, 2.4]],
  },
  {
    id: 'dawn', kind: 'climb', name: 'A thousand threads', jp: '夜明け', hour: 'storm', item: 'everything that is left',
    rule: 'Through the storm, up the tower, before the sun.',
    start: { stall: true }, rain: 1, wind: 1, assist: { magnet: 56, guide: 1.1, gate: 15 }, medals: { gold: 54, silver: 90, bronze: 160 },
    rings: [[5, 1.5, 28], [5, 1.95, 30], [4.55, 2, 32], [4.1, 2, 32], [3.6, 2, 32], [3.1, 2, 34], [2.6, 2, 34], [2.1, 2, 34], [2, 2.5, 36], [2.05, 2.95, 38], [2.55, 3, 42], [2.95, 3.05, 48], { tower: true, a: 1.2, r: 36, h: 72 }, { tower: true, a: 0.7, r: 32, h: 100 }, { tower: true, a: 0.2, r: 28, h: 126 }, { tower: true, a: -0.3, r: 26, h: 152 }, { tower: true, a: -0.8, r: 24, h: 176 }, { tower: true, top: true }],
  },
];
export const medalFor = (m, r) => {
  const M = m.medals;
  if (m.kind === 'heat' || m.kind === 'glass' || m.kind === 'race') return r.v >= M.gold ? 'gold' : r.v >= M.silver ? 'silver' : r.v >= M.bronze ? 'bronze' : null;
  return r.v <= M.gold ? 'gold' : r.v <= M.silver ? 'silver' : r.v <= M.bronze ? 'bronze' : null;
};
// is a better than b?
export const better = (m, a, b) => (b == null ? true : m.kind === 'heat' || m.kind === 'glass' || m.kind === 'race' ? a > b : a < b);
