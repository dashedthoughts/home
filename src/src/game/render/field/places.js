// The places of the field that are dressed. A place that is not in this list is drawn as the plain masses and lines of plan.js (index.js).
// One file for each place, one line for each file. The name is the one of plan.js (PLACES). What a file gives:
//   name({ part, M, low, plan, calm }) -> { group, update(dt, S), dispose() }, and rest = lists of the plan that are still to be drawn bare, if any     part = this place's lists in plan.js, plan = all of it, M = the map (track/circuit.js), low = few triangles, please
//   name.slow, if it has one: a generator that gives the same at its end, in small pieces (index.js asks for that one)
//   and by name what else can be asked of it (call() in index.js): gate: side(-1 | 1), open(0..1) · red: slide(0..1) · hall: cut(i), hit(i, V, side) · axis, ring: wake(0..1), sink(0..1) (index.js does both) · old: slab(i, 0..1), not used: slab.js draws all four, across the road and as wide as it
// Joining one:  import { hall } from './hall.js';  and  hall,  in DRESSED
import { axis, ring } from './axis.js';
import { bridge } from './bridge.js';
import { fire } from './fire.js';
import { floor } from './floor.js';
import { hall } from './hall.js';
import { old } from './old.js';
import { red } from './red.js';

/** the wall of fire: made with its gate at the origin, the road along z, so it is set on the road here. side(1) = the right half for whoever rides through, as in the race's own rule (light.js, FIRE). Its road and the lamps along that are the plan's */
function gate({ part, M, low, plan }) {
  const f = fire({ low }), w = plan.wall; f.group.position.set(w.x, w.y, w.z); f.group.rotation.y = -w.h; f.open(1);
  return { ...f, rest: { ...part, quads: part.quads.filter((q) => q.kind !== 'sheet'), solids: part.solids.filter((q) => q.kind !== 'gate' && q.kind !== 'over'), lines: part.lines.filter((q) => q[4] < 1.5) }, update(dt, S) { if (S.light?.fire) f.side(S.light.fire.side); f.update(dt); } };
}

export const DRESSED = { // calm = less movement, please
  axis, ring, bridge, gate, red, floor, hall, old,
};
