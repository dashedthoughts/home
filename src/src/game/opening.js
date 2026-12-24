// REDLINE, before a race: three shots over the grid. First everybody from the front, then past the noses of the others, then round your own car to where the
// drive begins. Pure numbers: where the lens is and what it looks at, in metres along (d) and across (x) the road. world.js looks, engine.js keeps the time.
export const WIDE = 1.5, EACH = 0.95, YOU = 1.5;
const ease = (u) => { const v = Math.max(0, Math.min(1, u)); return v * v * (3 - 2 * v); }, mix = (a, b, u) => a + (b - a) * u;
/** how long it takes with n others on the grid */
export const lasts = (n) => WIDE + EACH * n + YOU;
/** who is in the picture at t: 0 everybody, 1..n the others from the front, n + 1 you, -1 it is over */
export const who = (t, n) => (t >= lasts(n) ? -1 : t < WIDE ? 0 : Math.min(n + 1, 1 + Math.floor((t - WIDE) / EACH)));
/** the lens at t. foes: the others from the front, you: your own car, each { d, x }. → { d, x, y, td, tx, ty, fov, wide: the first one }, t.. = what it looks at */
export function shot(t, foes, you, out = {}) {
  const n = foes.length, front = foes[0];
  if (t < WIDE) { // from under the gantry, coming down
    const u = ease(t / WIDE), mid = (front.d + you.d) / 2; return Object.assign(out, { d: front.d + mix(10.5, 8.5, u), x: mix(-1.6, 1.2, u), y: mix(4.7, 2.3, u), td: mix(mid, front.d - 6, u), tx: 0, ty: 0.7, fov: 46, wide: true });
  }
  if (t < WIDE + EACH * n) { // low, backwards down the row: a nose, a flank, and the next one
    const p = (t - WIDE) / EACH, i = Math.min(n - 1, p | 0), f = foes[i], u = p - i, side = f.x > 0 ? -1 : 1;
    return Object.assign(out, { d: f.d + mix(6.6, 4.6, u), x: f.x + side * mix(2.1, 3, u), y: 0.85, td: f.d + 0.4, tx: f.x + side * 0.3, ty: 0.55, fov: 40, wide: false });
  }
  const u = ease((t - WIDE - EACH * n) / YOU), side = you.x > 0 ? -1 : 1, a = mix(1.15, 0, u), r = mix(4.6, 6.1, u); // from beside the back wheel to the place behind the car
  return Object.assign(out, { d: you.d - Math.cos(a) * r, x: you.x + side * Math.sin(a) * r, y: mix(0.8, 2.05, u), td: you.d + mix(0.4, 14, u * u), tx: you.x, ty: mix(0.6, 1.1, u), fov: mix(44, 56, u), wide: false });
}
