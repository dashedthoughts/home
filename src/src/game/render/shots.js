// Where the last camera of a drive may stand. A wrecked car is anywhere: in a narrow street, a tunnel, on a bend beside a shop sign.
// The camera stands wide if the road is wide there, and closer behind the car if it is not, so it is never inside a wall, a sign or a house.
import { sample } from '../track/circuit.js';

const o = {}, WIDE = [0.95, 0.75, 0.55, 0.4, 0.25, -0.25, -0.4, 0.12, 0], NOSE = [0.95, 0.75, 0.55, 0.4, 0.25, 0.12, 0, -0.25], /* a police car stands on the other side */ ROOM = 0.3; // radians off the line of the road (+ is the left side), and how far inside the kerb it stays
/** is this point on the asphalt between the walls of the road, near s? */
export function onRoad(path, s, x, z, reach = 14) {
  let best = 1e9, u = 0, l = 0, r = 0;
  for (let a = s - reach; a <= s + reach; a += 0.5) { sample(path, a, o); const dx = x - o.x, dz = z - o.z, d = dx * dx + dz * dz; if (d < best) { best = d; u = dx * Math.cos(o.h) + dz * Math.sin(o.h); l = o.wl + o.gl; r = o.wr + o.gr; } }
  return u > -l + ROOM && u < r - ROOM;
}
/** how far round a car at p a camera at that distance may stand. h: the road's heading at s. front: it looks at the nose. Closes to `end` of the angle as it moves */
export function roomFor(path, s, p, h, dist, front = false, end = 0.74) {
  for (const a of front ? NOSE : WIDE) { let ok = true; for (const e of [1, (1 + end) / 2, end]) for (const f of [0.35, 0.7, 1]) { const az = h + (front ? 0 : Math.PI) + a * e, d = dist * f; if (ok && !onRoad(path, s, p.x + Math.sin(az) * d, p.z - Math.cos(az) * d)) ok = false; } if (ok) return a; }
  return 0;
}
