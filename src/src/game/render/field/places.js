// The places of the field that are dressed. A place that is not in this list is drawn as the plain masses and lines of plan.js (index.js).
// One file for each place, one line for each file. The name is the one of plan.js (PLACES). What a file gives:
//   name({ part, M, low }) -> { group, update(dt, S), dispose() }     part = this place's lists in plan.js, M = the map (track/circuit.js), low = few triangles, please
//   and by name what else can be asked of it (call() in index.js): gate: side(-1 | 1), open(0..1) · red: slide(0..1) · hall: cut(i)
// Joining one:  import { hall } from './hall.js';  and  hall,  in DRESSED
export const DRESSED = {
};
