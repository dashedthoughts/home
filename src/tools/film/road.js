// The road of the home page's film: stands in for track/tokyo.js in the filming build (build.mjs), in the same words as any other map.
// Out of a tunnel, along the harbour past the Tower, over the suspension bridge, down to an island and into a tunnel again. The tunnel is
// drawn twice, metre for metre the same: once where the take comes out of it and once where it goes in. TAKE metres after any place in the
// first lies the same place in the second, which is where shoot.cjs carries the car back (72 = the least length in which lane marks,
// joints, tubes and tiles all repeat). The tunnel bends, so from the place of the cut neither end of it can be seen.
import { S, C, RAD } from '../../src/game/track/build.js';

const DISTRICTS = {
  shore: { name: 'SHIBAURA', jp: '芝浦', color: '#5fbcff', lamp: '#ffc98f', wall: 'rail', env: [0.35, 24], gap: 0 },
  bridge: { name: 'HARBOUR BRIDGE', jp: '港大橋', color: '#e8ecff', lamp: '#dfe8ff', wall: 'rail', env: [0.12, 40], gap: 0 },
  tunnel: { name: 'PORT TUNNEL', jp: '東京港トンネル', color: '#ffa630', lamp: '#ffb35c', wall: 'tunnel', env: [0.6, 7], gap: 0, bare: 'shore' },
};
export const TAKE = 72 * 18, PRE = 40, BEND = [200, 47.5], TUBE = 216; // metres: the whole take, the bit of road before the tunnel starts, its bend, its length
const TURN = [S(10), C(...BEND), S(6)], len = (p) => (p.R ? p.R * Math.abs(p.deg) * RAD + p.ease : p.len), tube = () => TURN.map((p) => ({ ...p }));
{ const l = TURN.reduce((a, p) => a + len(p), 0); TURN[2].len += TUBE - l; if (TURN[2].len < 2) throw new Error('film: the tunnel is too short for its bend'); }
const Y0 = 9, OPEN = [
  S(70, { id: 'out', d: 'shore', y: 10 }),
  C(900, -7, { id: 'shore1', y: 14, ease: 60 }), C(900, 7, { id: 'shore2', y: 17, ease: 60 }),
  S(490, { id: 'bridge', d: 'bridge', y: 18, crest: 7 }),
  S(70, { id: 'cape', d: 'shore', y: 14 }),
  S(0, { id: 'in', y: Y0 }),
];
OPEN[5].len = TAKE - TUBE - OPEN.reduce((a, p) => a + len(p), 0);

window.FILM = { ...window.FILM };
export default {
  id: 'tokyo', name: 'Film', jp: '港', place: { name: 'TOKYO', jp: '東京' }, DISTRICTS, linear: true, side: -1, open: true,
  startH: -BEND[1] * RAD, start: [0, 0],
  lap: [
    S(PRE, { id: 'pre', d: 'tunnel', w: 7.4, y: Y0, y0: Y0 }), ...tube().map((p, i) => ({ ...p, y: Y0, ...(i ? {} : { id: 'a' }) })),
    ...OPEN,
    ...tube().map((p, i) => ({ ...p, y: Y0, d: 'tunnel', ...(i ? {} : { id: 'b' }) })), S(PRE, { id: 'post', y: Y0 }),
  ],
  branches: () => [], links: () => [],
  data(M) {
    const { main, at } = M, B = at.b.s0, mid = (at.bridge.s0 + at.bridge.s1) / 2 - 10, span = 336;
    const P = (s, x = 0) => { const i = Math.round(s / main.ds), h = main.H[i]; return { s, x: main.X[i] + Math.cos(h) * x, y: main.Y[i], z: main.Z[i] + Math.sin(h) * x, h, half: main.WL[i] }; };
    { const a = P(PRE + 62), b = P(PRE + TAKE + 62), f = (n) => n.toFixed(5), v = (x, z) => `vec2(${f(x)}, ${f(z)})`, right = (o) => v(Math.cos(o.h), Math.sin(o.h)), on = (o) => v(Math.sin(o.h), -Math.cos(o.h));
      for (const k of [62, 90, 120, 150]) if (Math.abs(P(PRE + TAKE + k).y - P(PRE + k).y) > 0.002) throw new Error('film: the two tunnels lie at different heights');
      window.FILM.same = () => `if (${f(b.z)} - vWp.z > -70.) { vec2 d = vWp.xz - ${v(b.x, b.z)}; pw.xz = dot(d, ${right(b)}) * ${right(a)} + dot(d, ${on(b)}) * ${on(a)}; nw.xz = dot(n.xz, ${right(b)}) * ${right(a)} + dot(n.xz, ${on(b)}) * ${on(a)}; } else pw.xz -= ${v(a.x, a.z)};`;
      const t = b.h - a.h, c = Math.cos(t), s = Math.sin(t); window.FILM.turn = (n, z) => (window.FILM.tun && b.z - z > -70 ? [n.x * c + n.z * s, n.z * c - n.x * s] : [n.x, n.z]); } // and the moon shades them as if they faced the same way
    const p = P(B), q = P(at.a.s0 + TUBE), E = [[-900, 1200], [1500, 1200], [1500, 300]];
    const cape = [[-58, -26], [-34, -52], [40, -58], [70, -30], [300, 60], [420, 260], [330, 420], [90, 380], [-70, 200]].map(([x, f]) => [p.x + x, p.z - f]); // the island the road goes to ground on
    return {
      TUNNELS: [[B, main.L], [0, at.a.s0 + TUBE]], BURIED: [], waterPoly: [[-6000, 6000], [6000, 6000], [6000, -6000], [-6000, -6000]], ISLANDS: [cape],
      LOOKOUT: { x: q.x, z: q.z, y: q.y, h: 0 }, SECTORS: [], ATTRACT: [at.a.s0 + 150], HOME: { s: at.a.s0 + 150, V: 48, hold: 0 },
      FILE_SPOTS: [], BLOCKS: [], POLICE_POSTS: [], GANTRIES: [], ZONES: [], CAMERAS: [], STOPS: [], TURNS: [], KEEP: [], LABELS: [],
      GROUND: { y: 0.1, cut: -99, box: [-1200, -1600, 2400, 2000], sea: true, plain: [cape] },
      SCENE: { film: { q, p, cape, E }, bridge: { from: mid - span / 2 - 66, to: mid + span / 2 + 66, span, mid, towers: [P(mid - span / 2), P(mid + span / 2)] }, train: { path: [], half: 5 }, water: { y: -1.2 }, tower: { x: q.x - 175, z: q.z - 330 }, wheel: { x: q.x + 190, z: q.z - 560 } },
    };
  },
};
