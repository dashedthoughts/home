// Which of the others you can hear, and what their engines are doing. They have no gearbox in the game, only a speed: which gear that would be, and so how the
// engine turns, is worked out here, by the rule of the gearbox itself. Nothing in the game reads any of it.
import { gearTop, gearsOf } from '../physics.js';
const FAR = 90, UP = 0.965, DOWN = 0.82, P = { x: 0, z: 0 }, U = { pi: 0, d: 0, bs: 0, x: 0 };

/** answers a function: (S, camera, place) -> the others near you, nearest first, as audio.others() wants them */
export function createHearing() {
  const known = new WeakMap(), out = [];
  return (S, camera, place) => {
    out.length = 0; if (!S.rivals.length || S.over) return out; const m = camera.matrixWorld.elements, cx = camera.position.x, cz = camera.position.z;
    for (const r of S.rivals) {
      if (r.gone || !r.spec || !r.car) continue; U.pi = r.pi || 0; U.d = r.d; U.bs = r.bs || 0; U.x = r.x; place(U, P); const dx = P.x - cx, dz = P.z - cz, dist = Math.hypot(dx, dz); if (!(dist < FAR)) { known.delete(r); continue; }
      let k = known.get(r); if (!k) { k = { gear: 1, V: r.V, t: S.time, load: 1 }; while (k.gear < gearsOf(r.spec) && Math.abs(r.V) > UP * gearTop(r.spec, k.gear)) k.gear++; known.set(r, k); }
      const V = Math.abs(r.V), dt = S.time - k.t; let shift = null;
      if (dt > 0.004) {
        const pull = (V - k.V) / dt; k.V = V; k.t = S.time; k.load += ((r.brake || pull < -1.2 ? 0 : pull > 0.25 || r.boost > 0 ? 1 : 0.55) - k.load) * Math.min(1, dt * 9);
        const was = V / gearTop(r.spec, k.gear); if (was > UP && k.gear < gearsOf(r.spec)) { k.gear++; shift = true; } else if (k.gear > 1 && V / gearTop(r.spec, k.gear - 1) < (k.load > 0.5 ? DOWN : 0.68)) { k.gear--; shift = false; }
        if (shift !== null) { const cut = r.spec.cut || 0.09, usual = shift ? cut : Math.min(0.12, cut * 0.6); shift = { up: shift, was, now: V / gearTop(r.spec, k.gear), cut: usual, usual, load: k.load, pace: 1 }; }
      }
      // forwards is what the camera looks along (-z of its own); a car ahead shows you its pipes
      const ahead = dist > 0.1 ? -(dx * m[8] + dz * m[10]) / dist : 0;
      out.push({ key: r.id ?? r.name, voice: S.light ? 'light' : r.car, rpm: Math.max(0.15, Math.min(1.02, V / gearTop(r.spec, k.gear))), load: k.load, V, gear: k.gear, dist, side: (dx * m[0] + dz * m[2]) / Math.max(6, dist), tail: 0.5 + 0.5 * ahead, deep: S.deep || 0, shift });
    }
    return out.sort((a, b) => a.dist - b.dist);
  };
}
