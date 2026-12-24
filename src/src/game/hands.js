// What a stick, a thumb or a tilted phone says, on its way to the wheel. Pure sums (test/feel.test.mjs). Keys are on or off and do not come through here.
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const bend = (a, p) => Math.sign(a) * Math.abs(a) ** p;

/** the pad's stick: a tenth of dead middle, then finer near it than at the edge */
export const stick = (x) => { const a = Math.abs(x); return a < 0.1 ? 0 : bend((Math.sign(x) * (a - 0.1)) / 0.9, 1.35); };
/**
 * the faster you go, the finer the first part of the way. The air presses the car down, so at 400 km/h the same small push would pull it
 * a third harder to the side than at 200, and there is less time to take it back. All the way over is all the way over at any speed.
 */
export const steady = (axis, V) => bend(clamp(axis, -1, 1), 1 + 0.45 * clamp((Math.abs(V) - 28) / 83, 0, 1));
