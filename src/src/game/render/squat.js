// How the others sit on their springs along the road, from nothing but how their speed changes: the tail goes down once as they pull away, the nose
// goes down under the brakes, and at rest they are level. Critically damped, so it comes and goes in one move and never rocks. Pure numbers: test/startline.test.mjs
const RATE = 11, REACH = 0.0028, MOST = { up: 0.032, down: -0.026 };
/** v = whatever keeps the springs of this one (vehicles.js), V = its speed now, dt = seconds since the last picture. Returns the pitch, radians, nose up + */
export function squat(v, V, dt) {
  const s = (v.squat_ ||= { V, p: 0, r: 0 }); if (!(dt > 0)) return s.p;
  const a = (V - s.V) / dt; s.V = V; if (Math.abs(a) > 45) return s.p; // it was set down somewhere else, or struck: that is not its engine
  const to = Math.max(MOST.down, Math.min(MOST.up, a * REACH)), n = Math.max(1, Math.ceil(dt * 120)), d = dt / n;
  for (let i = 0; i < n; i++) { s.r += ((to - s.p) * RATE * RATE - 2 * RATE * s.r) * d; s.p += s.r * d; }
  return s.p;
}
