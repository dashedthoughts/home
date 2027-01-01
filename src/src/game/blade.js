// How the machine of the race of light rides (light.js, RIDE). It stands beside bike() in physics.js and is called in its place: the same body, the same inputs, nothing of the other bikes in it.
// Glued to the road: no wet, no cold tyre, no crest takes anything from it. It falls into a bend at once and comes up at once, a bend costs no speed and braking takes nothing from the bend.
// The hand brake throws it broadside, low and slow. Let go, it bites and shoots off the way it points. New on the body, and only here: h = how far the hands have it over, -1..1, sw, swT = which way it is swung round and for how long,
// low = how low it lies in that, lose = how much of its speed the bite
// still has to take (a logarithm), kt = seconds of shove left, bp = how much of the blow is in the bottle, 0..1, gp = the same for the throttle
import { stopAt } from './physics.js';
import { leanFor } from './light.js';

const PI = Math.PI, G = 9.8, clamp = (v, a, b) => (v < a ? a : v > b ? b : v), wrapA = (a) => (a > PI ? a - 2 * PI : a < -PI ? a + 2 * PI : a);

const LOW = 0.62; // radians: how low it lies in the swing
/** env.snap: somebody else says where it points for this step (snap.js), and only brakes and power are left to do here */
export function blade(B, inp, env, dt, want, drive, air, coast, shove) {
  const car = B.car, R = car.ride, V = Math.abs(B.V), rev = B.V < 0 ? -1 : 1, g = car.grip + car.aero * V * V, snap = env.snap;
  if (B.h === undefined) { B.h = B.sw = B.swT = B.low = B.lose = B.kt = 0; B.bp = B.gp = 1; }

  // ---- the hands. A key winds it over at once and evenly, so that what you get is as long as you press, and quicker across the middle. A stick says how far, and it follows
  const h = B.h, rate = inp.analog ? R.stick : want * h < 0 ? R.flip : Math.abs(want) >= Math.abs(h) ? R.on * (R.soft + R.more * Math.min(1, 2.5 * Math.abs(h))) : R.off;
  B.h = h + clamp(want - h, -rate * dt, rate * dt);

  // ---- the hand brake: round it goes, to the side you steer, or the side it leans
  const hand = inp.hand && !env.locked && !snap && B.V > (B.sw ? 3 : 8);
  if (hand && !B.sw) { B.sw = Math.sign(Math.abs(want) > 0.1 ? want : Math.abs(B.lean) > 0.1 ? B.lean : B.beta || 1); B.swT = 0; }
  const swung = B.sw && (hand || B.swT < R.least) && B.V > 3;
  if (swung) { B.swT += dt; B.beta += clamp((B.sw * R.swing - B.beta) * 8, -R.turn, R.turn) * dt; B.kt = B.lose = 0; }
  else if (B.sw) { B.sw = 0; B.lose = Math.log(Math.max(0.2, Math.cos(B.beta))); B.kt = B.throttle > 0.3 ? R.kickT : 0; } // only the part of its speed that goes where it points is kept
  const over = 1 - Math.abs(Math.sin(B.beta));

  // ---- across the road
  B.lat += ((snap ? 0 : B.h) * Math.min(g, (V * V) / 6) * over - B.lat) * (1 - Math.exp(-dt * R.bite));
  const u = clamp(B.lat / g, -1, 1), was = B.lean; B.low += ((swung ? B.sw * LOW : 0) - B.low) * (1 - Math.exp(-dt * 11)); B.lean = snap ? snap.lean : was + clamp(leanFor(u) * (1 - Math.abs(B.low) / LOW) + B.low - was, -R.roll * dt, R.roll * dt); // the road answers the hands at once, the body comes over no faster than R.roll radians a second. Broadside it lies low, away from the way it goes
  B.leanR = clamp((B.lean - was) / dt, -12, 12);

  // ---- along it
  B.dive += ((V > 0.5 ? B.brake : 0) - B.dive) * (1 - Math.exp(-dt / R.sink));
  let stop = stopAt(car, V) * B.brake * Math.max(R.share, Math.sqrt(1 - u * u)) * (1 - R.late * (1 - Math.min(1, B.dive / Math.max(0.05, B.brake))));
  if (B.boosting) { shove *= 1 + R.punch * B.bp; B.bp *= Math.exp(-dt / R.fade); } else B.bp = Math.min(1, B.bp + dt / R.refill); // the bottle: a blow in the back first, then the long push. Dabbing at it gives no second blow
  const jolt = B.throttle > 0.3 ? R.jolt * B.gp * B.throttle * clamp((car.top - V) / 12, 0, 1) : 0; B.gp = B.throttle > 0.3 ? B.gp * Math.exp(-dt / R.joltT) : Math.min(1, B.gp + dt / R.joltBack); // and so does the throttle: it is an electric machine, all of it is there at once
  if (swung) { stop = Math.max(stop, R.back); drive = shove = 0; }
  const go = (drive + jolt) * over + shove + (B.kt > 0 && B.throttle > 0.3 ? R.kick : 0); B.kt = Math.max(0, B.kt - dt);
  const shed = !B.boosting && V > car.top ? (V - car.top) * R.sheds : 0; // what the cell gave on top of the machine's own speed is gone again in two seconds: there is room for the next one
  const ax = go - air - coast - stop - shed - G * (env.slope || 0) * 0.6;
  B.stood = inp.brake > 0.5 && B.V < 0.6 && !(inp.throttle > 0.1) ? B.stood + dt : 0; const reversing = B.stood > 0 && (B.V < -0.1 || B.stood > 0.4); // it stops first, and only then goes back
  if (reversing) B.V = Math.max(-6, B.V - 6 * dt);
  else if (B.V < 0) B.V = Math.min(0.05, B.V + (go + stop + 3) * dt);
  else B.V = Math.max(0, B.V + (V < 0.4 && !(go > 0) ? -V * 6 : ax) * dt);
  if (B.lose < 0) { const q = Math.max(B.lose, -dt * 12); B.lose -= q; B.V *= Math.exp(q); }
  B.long += (ax * rev - B.long) * (1 - Math.exp(-dt * 12));

  // ---- where that takes it. A bank holds it only while it leans: upright on a sloping road it runs straight on
  const Vs = Math.max(2.5, Math.abs(B.V));
  B.r = clamp(((B.lat + G * (env.cam || 0) * Math.min(1, Math.abs(u) * 3)) / Vs) * Math.min(1, V / 2) * rev, -6, 6);
  if (snap) { B.phi = snap.phi; B.beta = snap.beta || 0; B.h = 0; }
  else {
    B.phi = wrapA(B.phi + (B.r - (env.k * V * rev * Math.cos(B.phi)) / Math.max(0.35, 1 - env.x * env.k)) * dt);
    if (!swung && B.beta) { const most = B.skim > 0 ? 4 : R.reach / Vs, m = clamp(14 * B.beta, -most, most) * dt; if (!(B.skim > 0)) B.phi = wrapA(B.phi + m); B.beta = Math.abs(B.beta) < 1e-4 ? 0 : B.beta - m; } // it bites: the way it goes comes round to the way it points. Along a barrier (skim) it is the other way round, or it would ride into it again and again
    if (B.skim > 0) B.skim = Math.abs(B.beta) < 0.01 ? 0 : B.skim - dt;
  }

  // ---- what everybody else reads off a bike
  B.wheelie = B.up = B.upR = B.spin = B.bog = B.wob = B.under = 0;
  const rolls = clamp((V - 4) / 10, 0, 1), bars = clamp(want * (1 - rolls) + (B.lean / car.lean) * 0.55 * rolls - (swung ? B.sw * 0.8 : 0), -1, 1), reach = 6 * dt;
  B.steer = B.bars += clamp((bars - B.bars) * (1 - Math.exp(-dt * 16)), -reach, reach); B.delta = (B.steer * 0.3) / (1 + V * 0.02);
  B.af = B.ar = Math.abs(u); B.loadX = B.long; B.loadY = B.lat;
}
