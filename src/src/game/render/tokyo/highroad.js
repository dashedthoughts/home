// THE HIGH ROAD: everything that makes the expressway an expressway. The asphalt, parapets and lamp posts are track3d.js.
import { soon } from '../dock.js';
import * as THREE from 'three';
import { main, map, paths, branches, sample, SCENE, TUNNELS, DISTRICTS } from '../../track/circuit.js';
import { box, mat, beam, quad, rgb } from '../batch.js';
import { lampGap } from '../track3d.js';
import { onSideRoad } from '../kit.js';
import { signsSteps } from './kit/gantry.js';
import { edge } from './edges.js';
import { Lamps } from './kit/marks-lib.js';

const STEEL = [0.115, 0.125, 0.125], CONC0 = [0.085, 0.086, 0.092], GREY = [0.075, 0.08, 0.085], YEL = [0.42, 0.3, 0.02], BLK = [0.018, 0.018, 0.02];
const railed = (path, s) => DISTRICTS[path.D[Math.min(path.n, Math.max(0, Math.round(s / path.ds)))]].wall === 'rail';

/** one pier under a deck at o: called by track3d.js, which knows where a pier may stand */
/** Daikoku's ring stands in sodium light: its girders and piers are amber, the bays inside it white */
const AMBER = [0.3, 0.175, 0.08], ringed = (o) => { const c = SCENE.lot?.spirals?.[0]; return !!c && Math.hypot(o.x - c.x, o.z - c.z) < c.r + 45; };
export function pier(b, o) {
  const CONC = ringed(o) ? AMBER : CONC0;
  const h = o.h, top = o.y - 3.75, hw = o.wl, at = (x, y, f = 0) => [o.x + Math.cos(h) * x + Math.sin(h) * f, y, o.z + Math.sin(h) * x - Math.cos(h) * f];
  box(b, mat(...at(0, top - 0.5), hw * 1.9, 1.0, 2.1, h), CONC); box(b, mat(...at(0, top - 1.45), hw * 1.25, 1.0, 1.9, h), CONC); box(b, mat(...at(0, top - 2.2), hw * 0.75, 0.6, 1.75, h), CONC);
  const H = top - 2.4; box(b, mat(...at(0, H / 2), 2.5, H, 1.7, h), CONC);
  for (const k of [-1, 1]) { box(b, mat(...at(k * 1.28, H / 2 + 0.6), 0.1, H - 2, 1.2, h), STEEL); box(b, mat(...at(k * hw * 0.55, top + 0.1), 0.9, 0.3, 1.3, h), BLK); } // steel jacket, bearings
  if (H > 4) for (let i = 0; i < 6; i++) box(b, mat(...at(0, 0.85 + i * 0.3), 2.56, 0.3, 1.76, h), i % 2 ? BLK : YEL);  // a warning band where cars pass
  box(b, mat(...at(hw * 0.35, H * 0.5 + 1), 0.14, H + 1, 0.14, h), GREY); // rain pipe
}

export function* buildHighroad(ctx) {
  const { S, hang, air, r, q, phone } = ctx, o = {}, p = {};
  yield;
  // ---- under the deck: two box girders, cross frames, a pipe, a row of lamps where a street runs below
  for (const path of [main, branches[2].path]) for (let s = 0; s < path.L - 8; s += 8) {
    if (s % 96 === 88) yield; sample(path, s, o); sample(path, s + 8, p); if (o.y < 5.2 || !railed(path, s)) continue;
    const b = S.at(o.x, o.z), at = (k, x, y) => [k.x + Math.cos(k.h) * x, k.y + y, k.z + Math.sin(k.h) * x], over = SCENE.ring.over, near = path === main && Math.abs(s - over.s) < 46;
    const c = near ? [0.17, 0.165, 0.155] : path === main && ringed(o) ? AMBER : GREY;
    for (const x of [-o.wl * 0.52, o.wl * 0.52]) for (const [a, d] of [[-0.8, 0.8]]) { // sides and belly of each girder
      quad(b, at(p, x + a, -2.3), at(o, x + a, -2.3), at(o, x + a, -3.6), at(p, x + a, -3.6), c); quad(b, at(o, x + d, -2.3), at(p, x + d, -2.3), at(p, x + d, -3.6), at(o, x + d, -3.6), c); quad(b, at(o, x + d, -3.6), at(p, x + d, -3.6), at(p, x + a, -3.6), at(o, x + a, -3.6), c); }
    if (c === AMBER) quad(b, at(o, o.wl * 0.97, -2.34), at(p, p.wl * 0.97, -2.34), at(p, -p.wl * 0.97, -2.34), at(o, -o.wl * 0.97, -2.34), [0.2, 0.112, 0.048]); // the belly of the slab takes the same bounce of the lamps, a little less of it
    box(b, mat(...at(o, 0, -2.9), o.wl * 1.9, 0.9, 0.22, o.h), c);
    if (near && s % 16 < 8) box(b, mat(...at(o, 0, -2.45), 0.3, 0.12, 2.4, o.h), rgb('#ffe6c0', 0.9), 0.5);
  }
  yield;
  // ---- sodium in the haze, all along: every lamp of the lap leaves a little of itself in the air
  for (let s = 0; s < main.L; s += 38) { if (TUNNELS.some((t) => s > t[0] && s < t[1])) continue; sample(main, s, o); const D = main.D[Math.round(s / main.ds)], amber = D === 'shuto' || D === 'trench' || D === 'river' || D === 'wangan'; air.add(o.x, o.y + 5, o.z, amber ? 28 : 18, amber ? '#ff9030' : DISTRICTS[D].lamp, amber ? 0.32 : 0.06); }
  yield;
  { const w = branches[2].path; for (let s = 20; s < w.L; s += 40) { sample(w, s, o); air.add(o.x, o.y + 4, o.z, 20, '#ff8a2c', 0.2); } }
  yield* tunnel(ctx); yield* signs(ctx); void r; void q; void phone; void paths;
}

// ---------------------------------------------------------------- the port tunnel: more than tiles and tubes
function* tunnel({ S, hang }) {
  const o = {}, [t0, t1] = TUNNELS[0], L = new Lamps(), at = (x, y, f = 0) => [o.x + Math.cos(o.h) * x + Math.sin(o.h) * f, o.y + y, o.z + Math.sin(o.h) * x - Math.cos(o.h) * f];
  yield;
  for (let s = t0 + 14; s < t1 - 10; s += 4) {
    sample(main, s, o); const b = S.at(o.x, o.z), k = Math.round((s - t0 - 14) / 4), W = o.wl;
    if (k % 3 === 0) box(b, mat(...at(0, 5.72), W * 2 - 2.2, 0.16, 0.26, o.h), [0.05, 0.048, 0.045]);        // ribs of the ceiling
    if (k % 16 === 8) for (const x of [-1.25, 1.25]) { // jet fans
      for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2, c = ((i + 1) / 10) * Math.PI * 2, R = 0.46, P = (t, f) => at(x + Math.cos(t) * R, 5.15 + Math.sin(t) * R, f); quad(b, P(a, -1.5), P(c, -1.5), P(c, 1.5), P(a, 1.5), [0.16, 0.165, 0.17]); }
      box(b, mat(...at(x, 5.15, -1.45), 0.5, 0.5, 0.06, o.h), BLK); }
    if (k % 12 === 4) { // the way out for people: a green door in a lit frame, and over it the sign with somebody running
      const x = W + 0.62, sx = -W - 0.5, ON = [0.42, 0.48, 0.44], RIM = [0.24, 0.28, 0.25], DOOR = [0.012, 0.12, 0.055], put = (f, y, h, l, c, g, out = 0) => box(b, mat(...at(sx + out, y, f), 0.06, h, l, o.h), c, g), limb = (f0, y0, f1, y1, w) => beam(b, ...at(sx + 0.02, y0, f0), ...at(sx + 0.02, y1, f1), w, ON, 0.1);
      box(b, mat(...at(-W - 0.59, 1.09), 0.3, 2.18, 1.2, o.h), DOOR, 0.05); for (const f of [-0.6, 0.6]) put(f, 1.09, 2.18, 0.07, RIM, 0.06, 0.05); put(0, 2.18, 0.07, 1.27, RIM, 0.06, 0.05); put(0, 1.62, 0.5, 0.46, ON, 0.06, 0.05); put(0.42, 1.02, 0.05, 0.2, RIM, 0.05, 0.06);
      box(b, mat(...at(-W - 0.62, 2.62), 0.24, 0.62, 1.7, o.h), [0.008, 0.2, 0.075], 0.1);
      put(0.52, 2.6, 0.5, 0.34, ON, 0.1); for (const [q, h, l] of [[-0.62, 0.05, 0.3]]) put(q, 2.62, h, l, ON, 0.1); limb(-0.77, 2.62, -0.64, 2.74, 0.05); limb(-0.77, 2.62, -0.64, 2.5, 0.05); // an open door to run to, an arrow back to the last one
      put(0.13, 2.82, 0.1, 0.1, ON, 0.1); limb(0.08, 2.75, -0.03, 2.56, 0.1); limb(0.07, 2.73, 0.22, 2.64, 0.045); limb(0.05, 2.73, -0.13, 2.7, 0.045); limb(-0.13, 2.7, -0.17, 2.6, 0.04); limb(-0.01, 2.56, 0.13, 2.5, 0.055); limb(0.13, 2.5, 0.12, 2.38, 0.05); limb(-0.04, 2.56, -0.14, 2.45, 0.055); limb(-0.14, 2.45, -0.28, 2.44, 0.05);
      L.add(...at(-x + 0.4, 2.62), 2.4, [0.02, 0.2, 0.08]); }
    if (k % 12 === 10) { const x = W + 0.62; // the hose cupboard: a red frame, a steel door, a lamp that is always lit
      box(b, mat(...at(x, 1.6), 0.12, 1.0, 1.5, o.h), [0.42, 0.025, 0.018], 0.05); box(b, mat(...at(x - 0.06, 1.56, -0.2), 0.04, 0.74, 0.86, o.h), [0.2, 0.205, 0.21], 0.03); box(b, mat(...at(x - 0.09, 1.56, 0.14), 0.03, 0.18, 0.05, o.h), BLK); box(b, mat(...at(x - 0.06, 1.72, 0.48), 0.04, 0.2, 0.2, o.h), [0.62, 0.6, 0.52], 0.08); box(b, mat(...at(x - 0.02, 2.24), 0.14, 0.14, 0.34, o.h), [1, 0.1, 0.05], 0.5); L.add(...at(x - 0.4, 2.24), 1.6, [0.7, 0.05, 0.02]); }
    for (const x of [-W + 0.35, W - 0.35]) if (k % 2 === 0) { L.add(...at(x, 0.55), 0.55, x < 0 ? [0.9, 0.42, 0.08] : [0.75, 0.75, 0.7]); } // studs of light at the kerb
  }
  const m = L.mesh({ haze: 1 }), mid = sample(main, (t0 + t1) / 2, {}); hang({ group: new THREE.Group().add(m), stats: {} }, { x: 0, z: 0, at: [mid.x, mid.z], r: 330, far: 200 });
}

// ---------------------------------------------------------------- the signs, all on one green sheet
function* signs({ hang, q }) {
  const { at } = map, o = {}, aside = onSideRoad(), lists = { all: [] }, on = () => 'all'; // one part: parted by districts, each part reached so far that all of them were drawn at once, three times over
  const over = (s, sg, { left = 0, right = 0, clear = 5.5 } = {}) => { sample(main, s, o); const L = Math.max(o.wl, left) + 1.5, R = Math.max(o.wr, right) + 1.5, x = (R - L) / 2, end = (u) => [o.x + Math.cos(o.h) * u - Math.sin(o.h) * 0.95, o.y + clear + 0.2, o.z + Math.sin(o.h) * u + Math.cos(o.h) * 0.95]; edge(end(-L), end(R)); lists[on(s)].push({ type: 'gantry', at: [o.x + Math.cos(o.h) * x, o.y, o.z + Math.sin(o.h) * x], ry: -o.h, width: L + R, clear, signs: sg }); };
  const post = (s, side, sign, off = 1.7, turn = 0) => { sample(main, s, o); const x = side * ((side < 0 ? o.wl : o.wr) + off), y = o.y - Math.sin(o.cam) * x, X = o.x + Math.cos(o.h) * x, Z = o.z + Math.sin(o.h) * x; if (!aside(X, y, Z, 0.4)) lists[on(s)].push({ type: 'post', at: [X, y, Z], ry: -o.h - side * turn, sign }); }; // never in the mouth of a side road
  const shiba = { jp: '芝公園', en: 'Shiba-koen' }, blue = true;
  over(60, [{ to: 'shibuya', arrow: 'up', blue }, { to: 'shinjuku', arrow: 'up', dist: '1.2', blue }]);
  over(at.scramble.s0 - 100, [{ jp: '表参道', en: 'Omotesando', arrow: 'left', blue }, { to: 'shinjuku', arrow: 'left', blue }]); // the avenue points at the Tower, and the road does not go there
  over(at.trees.s0 + 70, [{ to: 'shinjuku', arrow: 'up', blue }]);
  over(at.ramp.s0 + 46, [{ rows: [{ to: 'loop', route: 'C1' }, { ...shiba }], arrow: 'up' }]);
  over(at.offices.s0 + 40, [{ ...shiba, route: 'C1', arrow: 'up' }, { kind: 'message', lines: ['C1 内回り 順調', '芝公園まで 3分'] }]);
  post(at.offices.s0 + 196, -1, { kind: 'distance', rows: [{ ...shiba, dist: 1 }, { to: 'ginza', dist: 2 }, { to: 'daikoku', dist: 4 }] }, 2.6);
  over(at.ring2.s0 - 40, [{ rows: [{ ...shiba, route: 'C1' }, { to: 'ginza' }], arrow: 'up' }, { kind: 'exit', to: 'shibuya', arrow: 'upleft', dist: '300 m' }]);
  over(at.ring3.s0 - 24, [{ kind: 'message', lines: ['速度注意 カーブ', '100 km/h'] }]);
  over(at.towerout.s0 + 20, [{ to: 'ginza', route: 'C1', arrow: 'up' }, { kind: 'exit', to: 'ginza', arrow: 'upleft', dist: '200 m' }]);
  over(at.ginza.s1 - 60, [{ jp: '秋葉原', en: 'Akihabara', arrow: 'left', blue }, { to: 'daikoku', arrow: 'left', blue }]);
  over(at.river.s0 + 120, [{ rows: [{ to: 'bayshore', route: 'B' }, { to: 'daikoku' }], arrow: 'up' }]);
  post(at.bridge.s0 + 60, -1, { kind: 'distance', rows: [{ to: 'daikoku', dist: 1 }, { to: 'haneda', dist: 9 }] }, 3.4);
  over(at.bridge.s1 - 90, [{ to: 'daikoku', arrow: 'upright' }, { kind: 'parking', to: 'parking', arrow: 'upright', dist: '300 m', w: 6.2, h: 2.6 }]);
  over(at.wangan.s0 + 70, [{ to: 'bayshore', route: 'B', arrow: 'up' }, { rows: [{ to: 'haneda' }, { to: 'shibuya' }], arrow: 'up' }]);
  over(at.wangan.s0 + 430, [{ kind: 'message', lines: ['湾岸線 渋谷方面', '順調 深夜です'] }]);
  post(at.wangan.s0 + 610, -1, { kind: 'distance', rows: [{ to: 'shibuya', dist: 2 }, { ...shiba, dist: 3 }, { to: 'shinjuku', dist: 4 }] }, 2.6);
  over(at.link.s0 + 16, [{ jp: '東京港トンネル', en: 'Port Tunnel', arrow: 'up', w: 5.6 }, { to: 'shibuya', route: 'B', arrow: 'up' }]);
  // the forks: which way is which, both names over the road
  const FORK = [ // the way the lap goes, then the way out
    [{ jp: '歌舞伎町', en: 'Kabukicho', arrow: 'right', blue }, { jp: '思い出横丁', en: 'Omoide Alley', brown: true }],
    [{ jp: '小型車', en: 'Cars', arrow: 'up', blue }, { jp: '大型車', en: 'Lorry Row', brown: true }],
    [{ to: 'ginza', route: 'C1', arrow: 'up' }, { jp: '芝公園 下層', en: 'Lower Deck' }],
    [{ jp: '秋葉原', en: 'Akihabara', arrow: 'up', blue }, { jp: '運河通り', en: 'Canal Road', brown: true }],
    [{ jp: '表参道', en: 'Omotesando', arrow: 'right', blue }, { jp: '猫通り', en: 'Cat Street', brown: true }],
  ];
  branches.forEach((b, i) => { if (!FORK[i]) return; const [on, out] = FORK[i], left = b.o0 < 0, way = { ...out, arrow: left ? 'upleft' : 'upright' }; over(b.s0 - 62, left ? [way, on] : [on, way], left ? { left: b.w - b.o0 } : { right: b.o0 + b.w }); });
  // distance posts: every hundred metres of high road, a little green plate that streams past
  const gap = lampGap(main), km = (from, to, route, k0) => { let n = 0; for (let s = from; s < to; s += 100) post((Math.floor(s / gap) + 0.5) * gap, -1, { kind: 'km', route, text: (k0 + n++ / 10).toFixed(1) }, 0.74, 0.9); }; // half way between two lamp posts, on top of the parapet and turned to the road: further out the sound walls cut them in half
  km(at.offices.s0 + 60, at.towerout.s1, 'C1', 2.1); km(at.bridge.s0 + 40, at.bridge.s1 - 40, 'B', 21.0); km(at.wangan.s0 + 30, at.link.s0, 'B', 22.4);
  yield;
  for (const k in lists) { const L = lists[k]; if (!L.length) continue; const c = [0, 0]; for (const g of L) { c[0] += g.at[0] / L.length; c[1] += g.at[2] / L.length; } const R = Math.max(...L.map((g) => Math.hypot(g.at[0] - c[0], g.at[2] - c[1]))); const all = yield* signsSteps({ list: L, quality: q === 'high' ? 'mid' : 'low', light: 1.5 }), due = (e) => { let d = 1e9; for (const g of L) d = Math.min(d, soon(g.at[0], g.at[2], 12, e)); return d; }; all.group.traverse((m) => { m.userData.due = due; m.userData.glow = true; }); /* wanted when the nearest of them is, not when the middle of the town is (warm.js) */ hang(all, { at: c, r: R, far: 330 }); }
}
