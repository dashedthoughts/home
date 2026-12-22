// REDLINE handling. Pure maths, fixed step, no allocation. One function drives the player's car.
//
// The car lives in road space: s along the road, x to the side, V speed, phi the direction it is TRAVELLING relative to
// the road, beta how far the nose is turned away from that (the slide). heading = phi + beta. That split is what makes
// the car readable: steering turns the nose at once, the tyres then bend the path as hard as their grip allows, and the
// difference between the two is the slide you see.
//
//   grip   the tyres can pull `lat` m/s² sideways. Radius = V² / lat, so too fast means a wider arc (understeer), never a snap.
//   drift  a brake tap or the handbrake while turning lets the rear go. The nose hangs in, the car turns tighter than grip
//          allows, bleeds a little speed and fills the boost. Steer in to tighten, steer out to widen, let go to straighten.
//   weight braking loads the front (sharper turn-in), full brake plus full lock shares the grip between the two.
export const DT = 1 / 120;
export const GEARS = 6;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
export const BOOST_TOP = 11, BOOST_ACC = 9;

export function freshBody(car) {
  return {
    V: 0, phi: 0, beta: 0, bRate: 0, steer: 0, lat: 0, long: 0,
    gear: 1, rpm: 0.15, shift: 0, shifted: 0, throttle: 0, brake: 0,
    drift: 0, driftT: 0, driftOut: 0, brakeHeld: 0, idle: 9, fresh: true, kick: 0, boosting: false,
    pitch: 0, pRate: 0, roll: 0, rRate: 0, heave: 0, hRate: 0, slip: 0, under: 0, car,
  };
}

/** top of each gear as a fraction of top speed */
const TOP_OF = [0, 0.2, 0.36, 0.53, 0.7, 0.87, 1.2];

/** V m/s -> lateral grip m/s² */
export const gripAt = (car, V, env) => (car.grip + 0.0007 * V * V) * env.grip;

/**
 * B body, inp { steer -1..1, throttle 0..1, brake 0..1, hand bool, boost bool }, env { grip, brake, k (road curvature), draft 0..1,
 * boost 0..1 (what is in the tank), assist, wheel (kerb under it) }. Returns events in ev (bit flags reused each step).
 */
export function stepBody(B, inp, env, dt, ev) {
  const car = B.car;
  // ---- steering: the first tick already moves; quick off centre, slower to full lock at speed, quickest back to centre
  const V = B.V, sp = clamp(V / 80, 0, 1.2);
  const want = clamp(inp.steer, -1, 1);
  const back = want === 0 || Math.sign(want) !== Math.sign(B.steer || want);
  const rate = 1.12 * ((back ? 11 : 6.6 - 2.4 * sp) * (0.75 + 0.25 * car.turn));
  B.steer += clamp(want - B.steer, -rate * dt, rate * dt);
  const st = B.steer;

  // ---- pedals (analogue ramps on digital keys)
  B.throttle += clamp(inp.throttle - B.throttle, -9 * dt, 7 * dt);
  B.brake += clamp(inp.brake - B.brake, -12 * dt, 9 * dt);
  const braking = B.brake > 0.05;
  // a tap = pressed and let go inside a third of a second, out of the blue (not a pump of the brakes)
  let tap = false;
  if (inp.brake > 0.5) { B.brakeHeld += dt; B.idle = 0; } else {
    tap = B.brakeHeld > 0.02 && B.brakeHeld < 0.32 && B.fresh;
    if (B.brakeHeld > 0) B.fresh = false;
    B.brakeHeld = 0; B.idle += dt;
    if (B.idle > 0.8) B.fresh = true;
  }

  const g = gripAt(car, V, env);

  // ---- drift: in
  if (!B.drift && V > 17 && !env.locked) {
    if (Math.abs(st) > 0.3 && Math.abs(want) > 0.3 && (inp.hand || (tap && Math.abs(st) > 0.5))) {
      B.drift = Math.sign(want); B.driftT = 0; B.driftOut = 0;
      B.bRate += B.drift * 1.6 * car.slide;
      ev.drift = true;
    }
  }

  // ---- longitudinal
  let acc = 0;
  const boost = env.canBoost && inp.boost && env.boost > 0 && V > 6;
  B.boosting = boost;
  const top = car.top * env.top + (boost ? BOOST_TOP : 0) + 5 * env.draft;
  if (B.shift > 0) B.shift -= dt;
  if (B.throttle > 0.02 && !(B.brake > 0.5)) {
    const r = V / top, pull = car.accel * (1 - 0.62 * Math.min(1, r)) * Math.max(0, 1 - r ** 5);
    acc += pull * B.throttle * (B.shift > 0 ? 0.35 : 1) * (0.82 + 0.18 * env.grip);
    if (boost) acc += BOOST_ACC;
    acc += 2.6 * env.draft;
  }
  if (V > top) acc -= 7 * Math.min(1, (V - top) / 6) + 1.5;
  if (B.throttle < 0.05) acc -= 2.2 + 0.045 * V;                       // lifting off: engine braking
  if (B.brake > 0) acc -= car.brake * env.brake * B.brake * (V > 0.5 ? 1 : 0);
  if (inp.hand && V > 1) acc -= 7;

  // ---- lateral
  let lim = g * (1 - 0.3 * B.brake * Math.abs(st));                    // the friction circle: brake and turn share the tyres
  const load = 1 + 0.1 * clamp(-B.long / 30, 0, 1) - 0.05 * clamp(B.long / 14, 0, 1);
  let demand, bWant;
  B.under = 0;
  if (B.drift) {
    B.driftT += dt;
    const rel = clamp(st * B.drift, -1, 1);
    demand = B.drift * g * (0.8 + 0.44 * rel + (inp.hand ? 0.08 : 0));
    bWant = B.drift * (0.4 + 0.2 * rel) * car.slide * clamp((V - 8) / 16, 0.3, 1);
    acc -= (B.throttle > 0.3 ? 2.6 + 3.4 * Math.max(0, rel) : 9);
    // ---- drift: out
    const release = Math.abs(want) < 0.15 || rel < -0.45;
    B.driftOut = release ? B.driftOut + dt : 0;
    if (B.driftOut > 0.16 || V < 13 || inp.brake > 0.5 && B.brakeHeld > 0.25) {
      if (B.driftT > 0.7) { B.kick = clamp(B.driftT / 2.4, 0.3, 1); ev.kick = B.kick; }
      B.drift = 0; ev.driftEnd = B.driftT;
    }
  } else {
    const kMax = Math.min(1 / 7.5, (1.02 * g) / Math.max(36, V * V));   // full lock asks for all the grip there is, and no more
    demand = clamp(st * kMax * V * V * load, -lim, lim);
    // ask for more than the tyres have (full lock at speed, or on the brakes) and the front washes wide: squeal, scrub
    const over = Math.max(0, Math.abs(st) - 0.86) / 0.14;
    if (over > 0 && V > 24) { B.under = over * clamp((V - 24) / 30, 0, 1); demand *= 1 - 0.05 * B.under; acc -= 3.2 * B.under; }
    bWant = 0.05 * clamp(demand / g, -1, 1) + 0.05 * st * (1 - B.under);
  }
  if (B.kick > 0) { const k = Math.min(B.kick, dt * 1.6); B.kick -= k; if (V < top + 6) acc += (k / dt) * 6.5; }

  // the path answers in under a tenth of a second
  const resp = (13 - 3.5 * Math.min(1, sp)) * (0.6 + 0.4 * car.turn);
  B.lat += (demand - B.lat) * (1 - Math.exp(-resp * dt));

  const nV = clamp(V + acc * dt, inp.brake > 0.5 && !(inp.throttle > 0.1) && V < 0.6 ? -7 : 0, 130);
  if (V < 0.6 && inp.brake > 0.5) B.V = Math.max(-7, V - 6 * dt); else B.V = V < 0 ? Math.min(0.1, V + (inp.throttle > 0.1 ? 20 : 8) * dt) : nV;
  B.long += (acc - B.long) * (1 - Math.exp(-dt * 12));

  // direction of travel, relative to the road
  const Vs = Math.max(3, Math.abs(V));
  let dphi = (B.lat / Vs) * Math.min(1, Math.abs(V) / 5) - env.k * (V * Math.cos(B.phi)) / Math.max(0.35, 1 - env.x * env.k);
  // the road's own help: hands off, the car settles along the road and follows a little of the bend
  const free = 1 - Math.min(1, Math.abs(st) * 1.6);
  const follow = env.assist ? 0.92 : 0.34 * free;
  if (!B.drift) {
    dphi += follow * env.k * V;
    dphi -= (env.assist ? 2.4 : 1.15) * free * B.phi;
    if (env.assist) dphi += clamp((env.aim - env.x) * 0.05, -0.1, 0.1) * free * 2.2;
  }
  // never let it turn round: a firm hand past ~60 degrees
  const head = B.phi + B.beta;
  if (Math.abs(B.phi) > 0.95) dphi -= (B.phi - Math.sign(B.phi) * 0.95) * 6;
  B.phi += dphi * dt;

  // the nose: a damped spring onto the slide angle the tyres want
  const w = B.drift ? 7.5 : 10.5 * (0.7 + 0.3 * car.turn), z = B.drift ? 0.85 : 0.78;
  B.bRate += (w * w * (bWant - B.beta) - 2 * z * w * B.bRate) * dt;
  B.beta += B.bRate * dt;
  if (Math.abs(head) > 1.5) B.bRate -= Math.sign(head) * 20 * dt;
  B.slip = Math.abs(B.beta) * Math.min(1, Math.abs(V) / 12);

  // ---- gears: six, automatic, with a real gap in the pull
  const r = Math.abs(V) / car.top;
  if (B.shift <= 0) {
    if (B.gear < GEARS && r > TOP_OF[B.gear] * (B.throttle > 0.5 ? 1 : 0.86)) { B.gear++; B.shift = 0.13; ev.shift = 1; }
    else if (B.gear > 1 && r < TOP_OF[B.gear - 1] * 0.8) { B.gear--; B.shift = 0.07; ev.shift = -1; }
  }
  const lo = TOP_OF[B.gear - 1] * 0.55, hi = TOP_OF[B.gear];
  const rpm = clamp(0.28 + 0.72 * (r - lo) / (hi - lo), 0.14, 1.02);
  B.rpm += (rpm - B.rpm) * (1 - Math.exp(-dt * (B.shift > 0 ? 34 : 18)));

  // ---- the body on its springs (for the eye: squat, dive, roll)
  // nose up + (it squats when it pulls, dives when it brakes); right side down + (the body rolls out of the bend, never into it)
  const pT = clamp(B.long / 30, -1, 0.62) * 0.045, rT = -clamp(B.lat / 26, -1.3, 1.3) * 0.055;
  B.pRate += (150 * (pT - B.pitch) - 15 * B.pRate) * dt; B.pitch += B.pRate * dt;
  B.rRate += (130 * (rT - B.roll) - 13 * B.rRate) * dt; B.roll += B.rRate * dt;
  B.hRate += (260 * (0 - B.heave) - 17 * B.hRate) * dt; B.heave += B.hRate * dt;
  return B;
}
