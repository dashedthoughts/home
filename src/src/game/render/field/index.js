// VEKTOR FIELD: puts together what stands there. The tower, the places that are dressed (places.js), and all others bare: what plan.js says, as plain dark masses with their lines of light. Everything hangs on the map and goes with it.
import { gateOf } from './gate.js'; // how far the tower stands open
import * as THREE from 'three';
import { map, sample } from '../../track/circuit.js';
import { beam, box, quad } from '../batch.js';
import { planning, PLATE, SPIRE } from './plan.js';
import { DRESSED } from './places.js';
import { roadLight } from './road.js';
import { tower } from './tower.js';
import { count } from './count.js';
import { vast } from './vast.js';
import { grid } from './grid.js'; // the net that is worked out under the bridge
import { rise } from './rise.js';
import { shine } from './shine.js'; // the light that passes over whoever rides

/** wake: seconds before START in which the lights of the axis come on, pair by pair. The tower: seconds for the shaft that stands over it from the second lap on; plain = its colour when nobody races */
export const TOWER = { shaft: 0.7, wake: 2.6, plain: '#bfe6ff' };

/** metres to the nearest edge of a place from where it is left out: its lines have faded into the haze by then */
const REACH = 3000;

function* bare(S, P, skip) {
  let n = 0;
  for (const q of P.quads) { const [a, b, c, d] = q.p; quad(S.at(a[0], a[2]), a, b, c, d, q.c, q.glow, true, q.far); if (++n % 400 === 0) yield; }
  for (const q of P.solids) {
    if (skip(q.poly[0][0], q.poly[0][1])) continue; const A = q.poly, B = q.up || A, b = S.at(A[0][0], A[0][1]), m = A.length, v = (k) => [B[k % m][0], q.y1, B[k % m][1]];
    for (let i = 0; i < m; i++) { const j = (i + 1) % m; quad(b, [A[i][0], q.y0, A[i][1]], [A[j][0], q.y0, A[j][1]], [B[j][0], q.y1, B[j][1]], [B[i][0], q.y1, B[i][1]], q.c); }
    for (let i = 1; i + 1 < m; i += 2) quad(b, v(0), v(i), v(i + 1), v(Math.min(i + 2, m)), q.c); if (++n % 400 === 0) yield;
  }
  for (const [a, b, w, c, k] of P.lines) { if (skip(a[0], a[2])) continue; beam(S.at(a[0], a[2]), ...a, ...b, w, c.map((v) => v * k), 1); if (++n % 400 === 0) yield; }
  for (const [x, y, z, size, c] of P.lamps) box(S.at(x, z), new THREE.Matrix4().makeScale(size, size, size).setPosition(x, y, z), c, 1);
}

export function* buildField({ S, add, lite, phone, quality }) {
  const still = !!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches, plan = yield* planning(map), low = lite || phone || quality === 'low', places = {}, spire = (x, z) => Math.hypot(x - SPIRE.x, z - SPIRE.z) < SPIRE.r + 16, none = () => false; yield;
  for (const id in plan.parts) { const make = DRESSED[id]; if (make) { const o = { part: plan.parts[id], M: map, low, plan, calm: still }; places[id] = make.slow ? yield* make.slow(o) : make(o); add(places[id].group); if (places[id].rest) yield* bare(S, places[id].rest, none); } else yield* bare(S, plan.parts[id], id === 'ring' ? spire : none); yield; }
  const T = tower({ low }); T.group.position.set(SPIRE.x, PLATE, SPIRE.z); add(T.group); const five = count({ M: map }); add(five.group); yield; const wide = vast({ M: map, low }); add(wide.group); const net = grid({ M: map, low }); add(net.group, { mirror: false }); yield; const cubes = low ? null : rise({ M: map, plan }); if (cubes) add(cubes.group); yield; let gate = 0, shaft = 0, woke = 1; const at = {}, here = {};
  for (const id in places) { const b = new THREE.Box3(), c = new THREE.Box3(); places[id].group.traverse((m) => { if (m.isMesh && m.name !== 'glow' && m.name !== 'bolts') { m.geometry.computeBoundingBox(); b.union(c.copy(m.geometry.boundingBox)); } }); if (Math.hypot(b.max.x - b.min.x, b.max.z - b.min.z) < 1800) at[id] = b; } // only what has an edge near enough can be left out
  /** whose tower it is: the one who is in front */
  const first = (S) => { const L = S.light; let who = L.me, d = S.d; if (S.end) { if (L.won) return who.line; let t = 1e9; S.rivals.forEach((r, i) => { if (r.home && r.home < t && L.others[i]) { t = r.home; who = L.others[i]; } }); if (t < 1e9) return who.line; } /* whoever was home first keeps it, wherever the others roll to */ S.rivals.forEach((r, i) => { if (r.d > d && L.others[i]) { d = r.d; who = L.others[i]; } }); return who.line; };
  return {
    lights: [], signs: shine({ length: map.LAP_LENGTH, at: (s) => map.main.D[Math.min(map.main.n, Math.round(s / map.main.ds))], sample: (s, o) => sample(map.main, s, o) }), places, tower: T,
    /** ask a dressed place for something it alone can do; nothing happens as long as it is bare */
    call(id, what, ...a) { return places[id]?.[what]?.(...a); },
    tick(dt, _clock, S, calm) {
      five.update(S, calm); wide.update(dt, S, calm); net.update(dt, S, calm); cubes?.update(dt, S, calm);
      sample(map.main, S.d, here); const x = here.x + Math.cos(here.h) * S.x, z = here.z + Math.sin(here.h) * S.x;
      for (const id in at) { const b = at[id]; places[id].group.visible = Math.hypot(Math.max(b.min.x - x, 0, x - b.max.x), Math.max(b.min.z - z, 0, z - b.max.z)) < REACH; }
      roadLight({ x, z, h: here.h }, S.light ? S.light.me.line : '#000000', S.light && !S.down ? 1 : 0);
      const L = S.light; for (const id in places) if (!calm || (id !== 'old' && id !== 'axis' && id !== 'ring')) places[id].update(dt, S, calm); // these three only tremble or run
      const up = L && !calm && S.count > 0 ? Math.max(0, Math.min(1, 1 - (S.count - 0.2) / TOWER.wake)) : 1; if (up !== woke) { woke = up; for (const id of ['axis', 'ring']) places[id]?.wake?.(up); }
      T.lead(L ? first(S) : TOWER.plain); const g = gateOf(S, gate, dt, calm), b = L && S.d > map.LAP_LENGTH ? 1 : 0, to = (v, w, s) => (calm ? w : v + Math.max(-dt / s, Math.min(dt / s, w - v)));
      if (g !== gate) { T.gate((gate = g)); for (const id of ['axis', 'ring', 'old']) places[id]?.sink?.(gate); } if (b !== shaft) T.beam((shaft = to(shaft, b, TOWER.shaft))); T.update(dt);
    },
    forget() { wide.dispose(); net.dispose(); cubes?.dispose(); T.dispose(); five.dispose(); for (const id in places) places[id].dispose(); },
  };
}
