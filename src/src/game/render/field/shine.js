// VEKTOR FIELD: THE LIGHT THAT PASSES OVER WHOEVER RIDES. Black glass shows only what stands round it. In the town these are the signs at the road (world.js, signsBy); out here it is the tall lights of the place:
// each lies in the paint and on the suit, swells as you come level with it and is gone ten metres on. Nothing is drawn here, it is only the list of where they stand.
const EVERY = 34, OUT = 5; // metres from one to the next, left and right in turn; metres beyond the edge of the road
const COLD = [0.86, 0.96, 1], WARM = [1, 0.8, 0.56], RED = [1, 0.2, 0.1], GREEN = [0.5, 1, 0.8], PALE = [0.66, 0.82, 1];
const HUE = { axis: COLD, axis0: COLD, ring: COLD, bridge: COLD, gate: WARM, red: RED, floor: COLD, hall: GREEN, old: PALE };

/** at(s): the place at that metre; sample(s, o): the road there */
export function shine({ length, at, sample }) {
  const out = [], o = {}; let k = 0;
  for (let s = EVERY / 2; s < length; s += EVERY, k++) {
    sample(s, o); const side = k % 2 ? 1 : -1, x = side > 0 ? o.wr + OUT : -(o.wl + OUT), warm = k % 7 === 3, c = warm ? WARM : HUE[at(s)] || COLD, m = warm ? 1.5 : 2.1; // one in seven is warm: beside it the cold ones look cold
    out.push({ x: o.x + Math.cos(o.h) * x, y: o.y, z: o.z + Math.sin(o.h) * x, w: 3.2, lo: 0.6, hi: 8.5, c: c.map((v) => v * m) });
  }
  return out;
}
