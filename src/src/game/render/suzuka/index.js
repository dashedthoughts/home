// SUZUKA, STANDING UP. The road is track3d.js; everything round it is here, and nothing here knows how to drive.
//   land.js       grass, gravel, banks, the hill, the trees        trackside.js  rails, tyres, wire, boards, marshals, floodlight masts
//   stands.js     grandstands and the crowd in them                marks.js      start gantry, pits, bridge, wheel, sky beams, far shore
//   signs.js      every board and screen                         calls.js      the suits, the arrow, the cards, the rules
// ctx is the one tokyo/index.js writes down, and gives the same back: { lights, tick(dt, clock, S) }.
import { main, map, SCENE, LAP_LENGTH, corners, inWater } from '../../track/circuit.js';
import { structBatch, named } from '../batch.js';
import { U, structMaterial } from '../lib.js';
import { cityKit } from '../kit.js';
import { makeLand, buildLand, buildTrees } from './land.js';
import { makeSigns } from './signs.js';
import { crowdBatch, crowdMaterial, stand } from './stands.js';
import { buildTrackside } from './trackside.js';
import { buildMarks } from './marks.js';
import { planCalls, buildCalls } from './calls.js';

const JP = { 'Turn 1': '一コーナー', 'Turn 2': '二コーナー', 'S curves': 'S字', 'S curves, last': '逆バンク', 'Turn 7, the climb': '上り', 'Degner 1': 'デグナー', 'Degner 2': 'デグナー', Hairpin: 'ヘアピン', Spoon: 'スプーン', '130R': '百三十アール', 'Last chicane': '最終シケイン', 'Last corner': '最終コーナー' };
const NUMBER = { 'Turn 1': 1, 'Turn 2': 2, 'S curves': 3, 'S curves, second': 4, 'S curves, third': 5, 'S curves, last': 6, 'Turn 7, the climb': 7, 'Degner 1': 8, 'Degner 2': 9, 'Turn 10': 10, Hairpin: 11, 'The long right': 12, Spoon: 13, 'Spoon, second half': 14, '130R': 15, 'Last chicane': 16, 'Last chicane, left': 17, 'Last corner': 18 };

export function* buildSuzuka({ S, F, G, atlas, add, addStatic, addBatch, detail = 1, lite = false, phone = false }) {
  U.uMastL.value = LAP_LENGTH; const kit = cityKit(S, F, G, { detail, seed: 5807 }); yield; const L = structBatch(), ticks = [], land = makeLand(), X = SCENE.cross, { at } = map, taken = [], crowd = crowdBatch();
  const signs = yield* makeSigns({ quiet: lite, names: corners.map((c) => [String(NUMBER[c.name] || ''), c.name.replace(/,.*/, '').toUpperCase(), JP[c.name]]) }); yield;
  // the stands claim their ground first. s0 and s1 are distances along the lap
  const list = [
    { s0: LAP_LENGTH - 205, s1: LAP_LENGTH + 210, side: -1, rows: 19, color: '#ff2f4e', beams: true, name: 'main' }, { s0: LAP_LENGTH + 236, s1: LAP_LENGTH + 470, side: -1, rows: 13, color: '#ffb52e' },
    { s0: at.t1.s0 + 40, s1: at.t2.s0 + 60, side: -1, rows: 12, color: '#3fe0d0', beams: true, name: 't1' }, { s0: at.s1.s0 + 10, s1: at.s1.s1 - 6, side: 1, rows: 9, roof: false }, { s0: at.s3.s0 + 8, s1: at.s3.s1 - 10, side: 1, rows: 10, roof: false }, { s0: at.s2.s0 + 6, s1: at.s2.s1 - 6, side: -1, rows: 9, roof: false },
    { s0: at.brake.s0 - 40, s1: at.hairpin.s1 - 20, side: 1, rows: 10, color: '#ff8a3c', name: 'hair' },
    { s0: at.spoon.s0 + 30, s1: at.spoon2.s0 + 30, side: 1, rows: 9, color: '#c7a6ff', beams: true, name: 'spoon' }, { s0: at.r130.s0 + 60, s1: at.r130b.s1 - 20, side: 1, rows: 7, roof: false }, { s0: at.tochicane.s0 + 30, s1: at.chicane2.s0 - 4, side: -1, rows: 13, color: '#ff5ea8', beams: true, name: 'chic' },
  ];
  const ctx = { S, F, G, L, stat: L, atlas, add, addStatic, addBatch, detail, lite, phone, ticks, land, signs, X, taken, crowd, pit: SCENE.pit, stands: [], ...kit };
  for (const q of list) { const b = stand(ctx, q); if (b) ctx.stands.push({ ...q, ...b, mid: (q.s0 + q.s1) / 2, half: (q.s1 - q.s0) / 2 }); yield; }
  ctx.calls = planCalls(ctx); yield 'calls';
  yield* named('land', buildLand(ctx));
  yield* named('trackside', buildTrackside(ctx));
  yield* named('marks', buildMarks(ctx));
  yield* named('calls', buildCalls(ctx));
  // screens on the roofs
  const roof = (name, t, d, y) => { const q = ctx.stands.find((z) => z.name === name); if (!q) return null; const f = q.at(q.s0 + (q.s1 - q.s0) * t); return { p: f.p(d < 0 ? q.back - 1.9 : d, q.top + y), h: f.h, q }; };
  const screen = (name, t, w, turn) => { const z = roof(name, t, -1, 0); if (!z) return; const y = w * 0.281 + 0.4, h = z.h + turn; signs.screen(z.p[0], z.p[1] + y, z.p[2], w, h); };
  screen('main', 0.12, 22, -1.15); screen('main', 0.86, 22, -1.15); screen('t1', 0.78, 20, -0.5); screen('hair', 0.2, 14, 0.7); screen('spoon', 0.8, 17, 0.7); screen('chic', 0.2, 15, -0.7);
  const sea = (x, z) => inWater(x, z) || x > 760, avoid = (x, z, r) => taken.some((t) => (t[0] - x) ** 2 + (t[1] - z) ** 2 < (t[2] + r) ** 2);
  yield* named('trees', buildTrees({ ...ctx, sea, avoid, count: phone || lite ? 900 : 2600 }));
  const CM = crowdMaterial(); addBatch(crowd, CM); addBatch(signs.G, signs.material); addBatch(signs.SB, signs.SM);
  yield* L.steps(structMaterial({ side: 2, haze: 0.4 }), add);
  ticks.push((dt, clock, st, calm) => { CM.uniforms.uCheer.value = st && (st.count > 0 || st.done) ? 1 : 0.25; CM.uniforms.uFlash.value = calm ? 0 : 1; signs.tick(clock, st, calm); });
  void main;
  return { lights: kit.lights, ground: land.at, tick(dt, clock, state, calm = false) { for (const f of ticks) f(dt, clock, state, calm); } };
}
