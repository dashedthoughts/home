// Won and lost in the race of light (rules: light-race.js, after; how a part is made: render/light-view.js). Still empty.
// Won (S.done && S.light.won): the throttle stays open, S.d - S.end runs on, and the light goes back into the city away from you (ctx.dress: U.uDark with a radius below 0). The lens sinks by itself (lens.js, LOW.home).
// Lost (S.done && !S.light.won): the machine comes to rest at S.end + REST.at, REST.x to the right of the middle. The door stands across the road beyond it and shuts 0.3 s before you stand: until(S) says how long that is.
import { REST } from '../../light.js';

/** seconds until you stand, for whoever has lost: a straight brake of about REST.stop */
export const until = (S) => { const left = S.end + REST.at - S.d, V = Math.abs(S.B.V), slow = (V * V) / (2 * REST.stop); return left > slow ? (left - slow) / Math.max(1, V) + V / REST.stop : (2 * Math.max(0, left)) / Math.max(1, V); };
export function createEnds(ctx) { // eslint-disable-line no-unused-vars
  return { enter() {}, step() {}, leave() {}, on() {} };
}
