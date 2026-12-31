// WHERE THE LENS OF THE RACE OF LIGHT SITS, place by place. A long lens makes far things great, a wide one makes room: so the angle belongs to the place you are in and not to how fast you go, and the tower grows as you ride at it.
// Nothing in it may be noticed as it happens. From one place into the next it takes about as much road as the air does (field/air.js, OVER), it is never quicker than MOST, begins and ends at rest, and holds still from 1.5 s before a right angle until that is over:
// the arc round the corner and the breath of the shove (light-view.js) lie on top of it. Rules and numbers only, light-view.js asks once a picture.
import { main, mapId, wrap } from '../track/circuit.js';

/** [angle, how high, how far back, how much it looks up: degrees, metres, metres, degrees]. start: the grid · axis: from, to · ring: with the 8 degrees it opens while it looks round at the tower (field/around.js) it is 64 · line: the last of the race · bay: Tokyo where it lies open to the water */
export const SEATS = {
  start: [46, 1.35, 5, 3.4], axis: [50, 1.5, 5.5, 3.4], axis2: [54, 1.5, 5.5, 3.4], ring: [56, 1.7, 6, 3.4], bridge: [68, 2, 7, 2.4], gate: [52, 1.35, 5, 3.4], red: [60, 1.35, 5, 3.4], floor: [70, 2.2, 7.5, 3.4],
  hall: [54, 1.35, 5, 3.4], old: [60, 1.6, 5.5, 3.4], line: [50, 1.5, 7, 3.4], home: [40, 0.45, 7, 3.4], tokyo: [56, 1.35, 5, 3.4], bay: [64, 1.35, 5, 3.4],
};
const BAY = new Set(['bridge', 'daikoku', 'lot', 'wangan']), SOON = new Set(['old', 'gate']);
/** most: of each of the four, a second · over: metres of road a change takes · soft: how quickly it gets under way, a second · still: seconds before a right angle · early: metres before the old plain and before the wall of fire at which theirs is asked for (SOON), so that it is there at the first corner, and at the gate · last: metres before the line, home: and behind it for whoever has won · calm: the one seat for whoever wants less movement, in every place */
export const EASE = { most: [4, 0.3, 0.9, 0.7], over: 200, soft: 4, still: 1.5, early: 250, last: 600, home: 500, calm: [60, 1.35, 5, 3.4] };
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), soft = (u) => u * u * (3 - 2 * u), mix = (A, B, k, out) => { for (let i = 0; i < 4; i++) out[i] = A[i] + (B[i] - A[i]) * k; return out; }, T = [0, 0, 0, 0];
const at = (s) => main.D[Math.min(main.n, Math.round(wrap(s) / main.ds))];
/** the seat of the place he is in: what the lens is on its way to */
export function seatOf(S, out = T) {
  if (S.light.won) return mix(SEATS.line, SEATS.home, soft(clamp((S.d - S.end) / EASE.home, 0, 1)), out); if (S.done || S.end - S.d < EASE.last) return mix(SEATS.line, SEATS.line, 0, out);
  if (mapId !== 'field') { const q = BAY.has(at(S.d)) ? SEATS.bay : SEATS.tokyo; return mix(q, q, 0, out); }
  const s = wrap(S.d), next = at(s + EASE.early), id = SOON.has(next) ? next : at(s); if (id !== 'axis') { const q = SEATS[id] || SEATS.axis; return mix(q, q, 0, out); }
  mix(SEATS.axis, SEATS.axis2, s < 1000 ? soft(clamp((s - 150) / 400, 0, 1)) : 0, out); return S.d < 300 ? mix(SEATS.start, out, soft(clamp(S.d / 300, 0, 1)), out) : out;
}
/** L = { fov, h, back, up }, eased. first: he has just been put there, so it is there at once */
export function createSeat() {
  const now = [0, 0, 0, 0], rate = [0, 0, 0, 0], L = {}; let on = false;
  return { step(S, dt, first, calm) {
    const to = calm ? EASE.calm : seatOf(S), V = Math.abs(S.B.V), K = S.light.slab, holds = !S.done && (!!S.light.turn || !!S.light.swing || !!(K && K.far < V * EASE.still + 20));
    if (first || !on || calm) { on = true; for (let i = 0; i < 4; i++) { now[i] = to[i]; rate[i] = 0; } }
    else { const n = Math.max(1, Math.ceil(dt * 60)), d = dt / n, k = clamp((3 * V) / EASE.over, 0.25, 1.2); for (let j = 0; j < n; j++) for (let i = 0; i < 4; i++) { const m = EASE.most[i]; rate[i] += ((holds ? 0 : clamp((to[i] - now[i]) * k, -m, m)) - rate[i]) * (1 - Math.exp(-d * EASE.soft)); now[i] += rate[i] * d; } }
    [L.fov, L.h, L.back, L.up] = now; return L;
  } };
}
