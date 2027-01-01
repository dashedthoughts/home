// REDLINE handling. Pure maths, fixed step, no allocation. stepBody drives the player's car or bike.
//
// Real figures go in (config.js) and real figures come out: test/figures.test.mjs times every car against tools/review/FIGURES.md.
// The car is a proper two-axle car. It has a nose (heading), a direction it is really travelling, and a yaw rate.
// Nothing here knows where the road goes, apart from turning road space with it: hands off, the car goes straight on.
//
//   tyres     each axle pushes sideways by its slip angle: up to a peak, then gently down (tyre()). Past the peak it slides.
//   load      brakes and lift-off put weight on the front (it tucks in), power puts it on the rear, bends lean on the outside pair.
//   circle    a tyre that is busy braking or driving has less left for cornering. That is what a drift is held with.
//   engine    power over weight, through real gears: thrust = watts per kilo / speed. In the low gears the tyres are the limit, not the engine.
//   steering  a rack: full lock asks for more than the front tyres have, so holding it there scrubs wide. Steering into a slide opens the lock further.
//   springs   the road pushes the body up in a dip and drops away under it at a crest, and the tyres carry that much more or less.
//
// Road space: s along the road, x to the side. V = speed (negative when reversing), phi = direction of travel against the road,
// beta = how far the nose is turned away from that (the slide). heading = phi + beta. r = yaw rate, clockwise (right) +.
import { GEARBOX, SHIFT, NITROUS, TYRES } from './config.js';
import { blade } from './blade.js';

export const DT = 1 / 120;
export const BOOST_TOP = NITROUS.top, BOOST_ACC = NITROUS.shove;
const SUB = 2, PI = Math.PI, CATCH = 0.4;
export const TOOTH = 1.5; // metres from one kerb tooth to the next
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const wrapA = (a) => (a > PI ? a - 2 * PI : a < -PI ? a + 2 * PI : a);

export function freshBody(car) {
  return {
    V: 0, phi: 0, beta: 0, r: 0, steer: 0, bars: 0, delta: 0, lat: 0, long: 0,
    gear: 1, rpm: 0.15, shift: 0, limT: 0, grade: '', throttle: 0, brake: 0, rev: false,
    drift: 0, driftT: 0, driftIn: 0, driftOut: 0, liftT: 9, clutch: 0, spin: 0, bog: 0, kick: 0,
    boosting: false, purge: 0, boostOff: 9, temp: TYRES.start, af: 0, ar: 0, loadX: 0, loadY: 0,
    spool: 0, held: 0, dive: 0, stood: 0, lean: 0, leanR: 0, wheelie: 0, up: 0, upR: 0, upT: 0, upMost: 0, upWas: false, wob: 0, touch: 0, rub: 0, wf: 0, wr: 0, rubF: 0, rubR: 0, // wf, wr = how fast the front and rear wheels go round (m/s at the tread); rubF, rubR = how hard they are being dragged, 0..1. dive = how far a bike's weight has gone onto its front wheel under the brakes, 0..1. stood = seconds it has been at rest with the brake on
    pitch: 0, pRate: 0, roll: 0, rRate: 0, heave: 0, hRate: 0, bump: 0, load: 1, free: 0, stab: 0, gasT: 0, sing: 0, ask: 0, over: 0, ease: 0, off: 9, road: 0, slip: 0, under: 0, car,
  };
}

/** what the state of the tyres does to the grip: cold and overheated both cost a little */
export const tempGrip = (t) => 1 - 0.05 * clamp((TYRES.warm - t) / 0.3, 0, 1) - 0.1 * clamp((t - TYRES.hot) / 0.3, 0, 1);

/** V m/s -> the most the car can pull sideways, m/s² */
export const gripAt = (car, V, env) => (car.grip + (car.aero || 0) * V * V) * env.grip;
/** what the brakes can do, m/s². The air presses the car onto them too */
export const stopAt = (car, V = 0) => car.brake * (1 + ((car.aero || 0) * V * V) / car.grip);
const G = 9.8;

/** the tyre: rises to 1 at a slip of 1, then falls away gently towards sin(C * 90 degrees) */
const PEAK = {};
export function tyre(s, C) { const k = (PEAK[C] ||= Math.tan(PI / (2 * C))); return Math.sin(C * Math.atan(k * s)); }

/** how many gears it has, and the speed at the red line in gear g, m/s */
export const gearsOf = (car) => (car.speeds || GEARBOX.tops).length - 1;
export const gearTop = (car, g) => (car.speeds ? car.speeds[g] / 3.6 : car.top * GEARBOX.tops[g]) * (car.gearing || 1);
/** the engine's shape: [torque from low down, where it is strongest, how fast it fades past that, how suddenly it arrives] */
const ENGINE = [0.8, 0.55, 0.9, 0.9];
const torque = (r, [low, at, fade, rush]) => (r < at ? low + (1 - low) * Math.min(1, r / at) ** rush : 1 - fade * (r - at) ** 2);
/** torque times revs is power, and the most of it anywhere up to the red line is the figure on the car's papers */
const MOST = new WeakMap(), most = (e) => { let m = MOST.get(e); if (!m) { m = 0; for (let r = 0.3; r <= 1; r += 0.01) m = Math.max(m, r * torque(r, e)); MOST.set(e, m); } return m; };
/** watts for every kilo at the wheels, flat out */
export const wattsOf = (car) => (car.kw * (car.eta || TYRES.eta)) / car.mass;
/** engine push at the wheels, m/s², flat out. Off the line the clutch slips and keeps the engine where it pulls */
export function thrustAt(car, V, g) {
  const e = car.engine || ENGINE, r = Math.abs(V) / gearTop(car, g);
  if (car.electric) return (wattsOf(car) / Math.max(Math.abs(V), car.electric)) * (r > 1 ? clamp(1 - (r - 1) * 6, 0, 1) : 1); // a motor: the same shove from standstill up to this speed (m/s), and from there on the same power
  return wattsOf(car) / gearTop(car, g) * (torque(g === 1 ? Math.max(r, 0.45) : r, e) / most(e)) * (r > 1 ? clamp(1 - (r - 1) * (g === gearsOf(car) ? 6 : 60), 0, 1) : 1);
}
/** what is left of the push in the best gear once the air has had its share: how the other drivers accelerate */
export function pullAt(car, V) { let m = 0; for (let g = 1; g <= gearsOf(car); g++) m = Math.max(m, thrustAt(car, V, g)); return Math.min(m, launchOf(car, V)) - drag(car) * V * V; }
/** and what its driven tyres can put down, with the weight thrown back onto them */
const launchOf = (car, V) => { const g = car.grip + (car.aero || 0) * V * V, r = (1 - car.front || 0.55) + car.shift * 0.85 || 0.7; return g * TYRES.long * (car.bite || 1) * (car.bike ? 0.95 : car.rwd * r + (1 - car.rwd)) * 0.9; };
/** where to hold the wheel to pull a share f (-1..1) of the grip: the other way round through the rack and the tyre */
export const wheelFor = (car, f) => { const a = Math.min(1, Math.abs(f)); if (car.bike) return Math.sign(f) * a; const s = 0.68 * a + 0.32 * a ** 6; return Math.sign(f) * (Math.sqrt(RACK * RACK + 2 * (1 - RACK) * s * (1 + s)) - RACK) / (2 * (1 - RACK)); };
const RACK = 0.74; // the first bit of wheel turns the car this much of what an even rack would: small corrections stay small, and still say something
/** air: half its density times the car's own drag area (cda, m²), over its weight. How fast that lets it go is what it is. A car with no drag area of its own
 * (the police) is given the one that stops it at its top speed */
export const AIR = 1.2;
export const drag = (car) => { if (car.cda) return (AIR * car.cda) / (2000 * car.mass); if (!car.cd) { let m = 0; for (let g = 1; g <= gearsOf(car); g++) m = Math.max(m, thrustAt(car, car.top, g)); car.cd = Math.max(0.2, m - 0.15) / (car.top * car.top); } return car.cd; };

/** change the direction and speed of travel without turning the car: what a knock does */
export function setTravel(B, along, across) {
  const head = B.phi + B.beta, V = Math.hypot(along, across), nose = Math.cos(head) * along + Math.sin(head) * across;
  // thrown back off something, it rolls backwards with its nose where it was: it does not turn round
  if (B.V < 0 ? nose <= 0 || V > 10 : nose < 0 && (B.car.bike || (V < 10 && nose < -0.5 * V))) { B.V = -V; if (V > 0.3) B.phi = Math.atan2(-across, -along); }
  else { B.V = V; if (V > 0.3) B.phi = Math.atan2(across, along); }
  B.beta = wrapA(head - B.phi); B.rev = B.V < 0;
}
/** a knock that spins the car (a bike is thrown off its lean instead) */
export function nudge(B, dr) { if (B.car.bike) B.leanR += clamp(dr, -3, 3) * 0.9; else B.r += dr; }

function gearbox(B, inp, env, dt, ev, V) {
  const car = B.car, manual = !!env.manual, GEARS = gearsOf(car), cut = car.cut || SHIFT.normal;
  if (B.shift > 0) B.shift -= dt;
  const g = B.gear, raw = V / gearTop(car, g);
  B.limT = raw > 0.995 ? B.limT + dt : 0;
  B.off = B.throttle > 0.5 ? 0 : B.off + dt; let go = 0;
  if (manual) { if (inp.gup && g < GEARS && B.shift <= 0.04) go = 1; else if (inp.gdn && g > 1 && V / gearTop(car, g - 1) < 1.04) go = -1; }
  else if (B.shift <= 0) {
    if (g < GEARS && raw > (B.throttle > 0.5 || B.off < 1.2 ? (B.drift ? 0.995 : 0.965) : 0.8)) go = 1; // a lift for a bend is not a change of mind: it keeps the gear you will want on the way out
    else if (g > 1 && V / gearTop(car, g - 1) < (B.throttle > 0.5 ? 0.82 : 0.68)) go = -1;
  }
  if (go) {
    B.gear += go; B.grade = '';
    if (go > 0 && manual && B.throttle > 0.5) {
      const from = g === 1 ? SHIFT.first : SHIFT.from;
      B.grade = B.limT > SHIFT.grace ? 'late' : B.rpm >= from ? 'perfect' : B.rpm > from - 0.14 ? 'good' : 'early';
    }
    B.shift = go < 0 ? Math.min(0.12, cut * 0.6) : B.grade === 'perfect' ? cut * SHIFT.perfect : B.grade === 'late' ? cut * SHIFT.late : cut;
    if (B.grade === 'perfect') B.kick = Math.max(B.kick, SHIFT.kick);
    B.limT = 0; ev.shift = go; ev.grade = B.grade;
  }
  // the needle: wheelspin and a slipping clutch show on it
  const show = clamp(V / gearTop(car, B.gear) + 0.3 * B.spin + 0.12 * B.clutch, 0.14 + 0.12 * B.throttle, B.limT > 0 ? 0.985 + 0.02 * Math.sin(B.limT * 90) : 1.03);
  B.rpm += (show - B.rpm) * (1 - Math.exp(-dt * (B.shift > 0 ? 40 : 26)));
}

/** the cell of the race of light (light.js, RIDE). It burns or it does not: once it is empty it stays out until there is a real burst in it again (relit: after you have let go, and with the key still held), never on what trickles in.
 *  A tap burns for a third of a second, so every press is felt */
function lights(B, inp, env, dt, V) {
  const R = B.car.ride, held = !!inp.boost, n = env.boost; B.tapT = held && !B.held ? R.tap : Math.max(0, (B.tapT || 0) - dt); B.held = held; if (!env.canBoost || V <= 5) return false;
  if (n <= 0) B.dry = held ? 2 : 1; else if (B.dry) { if (!held) B.dry = 1; if (n >= R.relit[B.dry - 1]) { B.dry = 0; if (held) B.tapT = R.tap; } }
  return !B.dry && (held || B.tapT > 0);
}

/**
 * B body, inp { steer -1..1, throttle 0..1, brake 0..1, hand, boost, gup, gdn (change gear, one tick each), analog }, env { grip, brake, k road curvature, x, cam road
 * bank (right side down +), slope, draft 0..1, boost 0..1 (in the tank), canBoost, assist 0..1, help -1..1 (what the assist would steer), manual, kerb,
 * top, locked }. Things that happened this step are left in ev: drift, driftEnd, shift, grade, purge, clutch.
 */
export function stepBody(B, inp, env, dt, ev) {
  const car = B.car, V = Math.abs(B.V), sp = clamp(V / 80, 0, 1.2);

  // ---- hands. The assist is a light second hand on the same wheel: you can see it move, and yours always wins
  let want = clamp(inp.steer, -1, 1);
  if (env.assist) want = clamp(want + env.assist * (env.help || 0) * (1 - Math.abs(want)), -1, 1);
  const st0 = B.steer, now = Math.abs(st0), flip = want * st0 < 0, slip = car.bike ? 0 : clamp((Math.abs(B.beta) - 0.1) / 0.2, 0, 1);
  // keys are on or off, hands are not. A key winds the wheel on: gently at first, so that a tap is a small correction, then faster, and slower at speed.
  // A car that sits on its tyres answers at once, so its first bit of wheel comes slower: a tap of a tenth of a second is a nudge and no jolt, and a held key is as quick as ever. (The one that hangs its tail out is slower to answer and keeps the old hands.)
  // Across the middle, back to it, and into a slide, hands are quicker. A stick or a thumb already says how far, so the wheel only follows it
  const fast = V / 70, hold = (car.bike || car.hang ? 4 : 5.2) / (1 + 0.3 * fast) * (car.hang ? 0.95 + 0.4 * Math.min(1, now * 1.6) : 0.7 + 0.68 * Math.min(1, now * 2.5)) * (0.75 + 0.25 * car.turn);
  const rate = inp.analog ? 9 : Math.abs(want) >= now && !flip ? hold * (1 + 1.4 * slip) : flip ? (6.4 / (1 + 0.45 * fast)) * (1 + 0.6 * slip) : ((car.hang ? 4.6 : 7) / (1 + 0.25 * fast)) * (0.35 + 0.65 * Math.min(1, now * 2.2)) * (1 + 0.6 * slip);
  // catching a slide: the first two thirds of the wheel point it down the road, and come at once. The rest throws the car over to the other side, and wants a key held on
  const most = !inp.analog && slip > 0.7 && want * B.beta < 0 && now >= CATCH && !flip ? 1.7 : rate, to = B.steer + clamp(want - st0, -most * dt, most * dt);
  B.steer = most === rate && !inp.analog && slip > 0.7 && want * B.beta < 0 && Math.abs(to) > CATCH && now < CATCH ? Math.sign(to) * CATCH : to;

  // let go of the wheel and the car straightens up by itself, whatever the right foot is doing: a slide lasts as long as you ask for it (carStep, ease)
  B.ease = inp.analog || Math.abs(inp.steer) > 0.05 || inp.hand || env.locked || V < 5 ? Math.max(0, B.ease - dt * 8) : Math.min(1, B.ease + dt / (TYRES.ease * (car.hang || 1)));

  // ---- feet
  const th0 = B.throttle;
  B.throttle += clamp(inp.throttle - B.throttle, -10 * dt, (car.ride ? car.ride.gas : 7) * dt);
  B.brake += clamp(inp.brake - B.brake, -14 * dt, (car.hang ? 9 : 13) * dt);
  // clutch kick: a quick lift and straight back on, while turning
  if (inp.brake > 0.1) B.liftT = 9;
  else if (inp.throttle < 0.25) { if (th0 > 0.8 && B.liftT === 9) B.liftT = 0; else if (B.liftT < 9) B.liftT = Math.min(8, B.liftT + dt); }
  else { if (inp.throttle > 0.8 && B.liftT > 0.03 && B.liftT < 0.22 && Math.abs(want) > 0.5 && Math.abs(B.steer) > 0.6 && V > 11 && (car.hang || env.tc === false) && !car.bike && !env.locked) { B.clutch = 1; ev.clutch = true; } B.liftT = 9; }
  asked(B, inp, env, dt, ev, want, V);
  B.clutch = Math.max(0, B.clutch - dt / 0.42);
  B.spin = Math.max(0, B.spin - dt / 0.9); B.bog = Math.max(0, B.bog - dt / 0.7);

  gearbox(B, inp, env, dt, ev, V);

  // ---- nitrous: a short purge, then the shove
  const press = car.ride ? lights(B, inp, env, dt, V) : env.canBoost && inp.boost && env.boost > 0 && V > 5;
  if (press) { if (B.boostOff > 0.5 && !car.ride) { B.purge = NITROUS.purge; ev.purge = true; } B.boostOff = 0; } else B.boostOff += dt;
  if (B.purge > 0) B.purge -= dt;
  B.boosting = press && B.purge <= 0;

  // ---- the road under it: az = how hard it pushes up (a dip +) or falls away (a crest -), m/s²
  const az = env.az || 0; B.load += (clamp(1 + az / G, 0.6, 1.4) - B.load) * (1 - Math.exp(-dt * 14));

  // ---- push along the nose, m/s²
  const top = car.top * (env.top || 1);
  let drive = 0;
  // turbos: they need revs and an open throttle to spin up, and a moment to do it. Lift, and they start again from nearly nothing
  if (car.lag) { const r = V / gearTop(car, B.gear), to = B.throttle * clamp((Math.max(r, B.gear === 1 ? 0.4 : 0) - 0.12) / 0.38, 0, 1); B.spool += (to - B.spool) * (1 - Math.exp(-dt / (to > B.spool ? car.lag[1] : 0.12))); }
  if (B.throttle > 0.02 && B.shift <= 0) drive = thrustAt(car, V, B.gear) * B.throttle * (1 - 0.45 * B.bog) * (car.lag ? 1 - car.lag[0] * (1 - B.spool) : 1);
  // the engine has to get its push through the tyres; the nitrous shoves the car itself, and still costs the tyres some of their sideways hold
  let shove = B.boosting ? (car.ride ? car.ride.surge : BOOST_ACC) * clamp((top + (car.ride ? car.ride.over : BOOST_TOP) - V) / 12, 0, 1) : 0;
  if (B.kick > 0) { const k = Math.min(B.kick, dt * 1.6); B.kick -= k; if (V < top + 6) drive += (k / dt) * 3; }
  if (env.top && env.top < 1) { const k = clamp((top - V) / 5, 0, 1); drive *= k; shove *= k; }
  const air = drag(car) * V * V * (1 - 0.6 * env.draft) + 0.15;
  const coast = B.throttle < 0.05 && !B.clutch ? (0.35 + 1.25 * clamp(V / gearTop(car, B.gear), 0, 1.1)) : 0;

  if (car.ride) blade(B, inp, env, dt, want, drive, air, coast, shove); // the race of light (light.js)
  else if (car.bike) bike(B, inp, env, dt, ev, want, drive, air, coast, shove);
  else for (let i = 0; i < SUB; i++) carStep(B, inp, env, dt / SUB, drive, air, coast, shove);

  wheels(B, inp, env, dt);
  slide(B, inp, env, dt, ev);

  // ---- tyre heat: one number. Sliding makes it, air and water take it away. They never go cold on the move, and holding the wheel over is not sliding
  const work = (Math.max(0, Math.abs(B.ar) - 0.8) + Math.max(0, Math.abs(B.af) - 1.6)) * Math.min(1, V / 25) * 0.075 + Math.abs(B.lat) * 0.0024 + B.spin * 0.12 + B.brake * 0.02 * Math.min(1, V / 25);
  B.temp = clamp(B.temp + (Math.min(work, 0.16) - (B.temp - 0.2) * (0.045 + 0.0006 * V) * (env.wet ? 1.6 : 1)) * dt, Math.min(TYRES.warm, B.temp + 0.3 * dt), 1.3);

  // ---- the body on its springs, for the eye. Nose up +, right side down + (it rolls out of the bend)
  const pT = clamp(B.long / 18, -1.05, 0.75) * (car.bike && B.long < 0 ? 0.05 * BRAKES.dip : 0.05), rT = -clamp(B.lat / 14, -1.35, 1.35) * (car.bike ? 0.01 : car.soft || 0.055);
  B.pRate += (230 * (pT - B.pitch) - 17 * B.pRate) * dt; B.pitch += B.pRate * dt;
  B.rRate += (210 * (rT - B.roll) - 16 * B.rRate) * dt; B.roll += B.rRate * dt;
  // a dip squashes the springs, a crest lets them out. Kerb teeth and coarse tarmac come through as a shake, quicker the faster you go
  B.hRate += (-260 * B.heave - 17 * B.hRate - 1.9 * az) * dt; B.heave = clamp(B.heave + B.hRate * dt, -0.075, 0.075);
  B.road = (B.road + V * dt) % 1e4; const w = B.road, k = Math.min(1, V / 9);
  B.bump = k * ((env.kerb ? 0.008 * Math.sin((w / TOOTH) * 2 * PI) : 0) + (0.0006 + 0.0016 * Math.min(1, V / 80) ** 2) * (Math.sin(w * 1.31) + Math.sin(w * 2.17 + 1) + 0.6 * Math.sin(w * 3.4 + 2)));
  return B;
}

/**
 * The tail of a car goes when it is told to and not before. On the keys there are two ways to tell it: the handbrake, or a stab of the brake while the gas stays down and
 * the wheel is hard over. Going from the gas to the brake and back is only driving, and so is a dab off the gas in a bend: somebody is minding his speed (the drift coupe
 * takes a dab for a kick of the clutch all the same, and so does any car with its electronics switched off)
 */
function asked(B, inp, env, dt, ev, want, V) {
  const gas = inp.throttle > 0.5, over = !B.car.bike && !env.locked && V > 11 && Math.abs(want) > 0.5 && Math.abs(B.steer) > 0.6;
  if (inp.brake > 0.5) B.stab = gas && over && (B.stab > 0 || (B.stab === 0 && B.gasT > 0.2)) ? B.stab + dt : -1;
  else { if (B.stab > 0.03 && B.stab < 0.3 && gas && over) { B.clutch = B.free = 1; B.r += Math.sign(B.steer) * 0.3; /* the weight thrown forwards turns it in, so the tail is out a quarter of a second after the pedal comes up */ ev.clutch = true; } B.stab = 0; }
  B.gasT = gas ? Math.min(1, B.gasT + dt) : 0;
}

/** a tyre never pulls for nothing: the nearer it is to its limit l, the more of the push x goes into turning the wheel faster. Past it, all of it does */
const grab = (x, l) => (x > l ? l * (1 - TYRES.slip) : x > 0 ? x * (1 - TYRES.slip * (x / l) ** 3) : x);
/** how fast the driven wheels slip for a push of q times what their tyres have, in the same measure as the slip angle. Next to nothing while they grip, and then, without a step, as fast as the engine cares to go */
const spinOf = (q, late = 3) => TYRES.spin * (q < 1 ? q ** late : 3 * q - 2), pushFor = (s, late = 3) => { const k = s / TYRES.spin; return k < 1 ? k ** (1 / late) : (k + 2) / 3; };

// ------------------------------------------------------------------ four wheels
const easeOf = (B, st) => { const q = clamp((B.ease - 0.3) / 0.7, 0, 1); return Math.max(q * q * (3 - 2 * q), st * B.beta < 0 ? (Math.min(1, Math.abs(st) * 1.5) * clamp((Math.abs(B.beta) - 0.1) / 0.1, 0, 1) * TYRES.catch) / (B.car.hang || 1) ** 2 : 0); };
function carStep(B, inp, env, h, drive, air, coast, shove) {
  const car = B.car, wb = car.wb, a = wb * (1 - car.front), b = wb * car.front;       // axle distances from the centre of mass
  const psi = B.phi + B.beta; let u = B.V * Math.cos(B.beta), v = -B.V * Math.sin(B.beta), r = B.r;
  const spd = Math.abs(B.V), U = Math.max(4, Math.abs(u)), way = u < -0.5 ? -1 : 1;
  const g = gripAt(car, spd, env) * tempGrip(B.temp) * (1 + TYRES.sink * (B.load - 1)), gn = car.grip;

  // sit: nobody has asked for a slide, so the back sits down on the road: a little more tyre than the front, and the electronics (hold_) take gas and brake off it as it begins to move
  const sit = car.hang || env.tc === false || B.held > 0 || env.rail ? 0 : 1 - B.free;
  // ---- weight: how much of the grip each axle has right now
  const nf = clamp(car.front - car.shift * (B.loadX / gn), 0.2, 0.8), side = clamp((B.loadY / gn) ** 2, 0, 1.3);
  const capF = g * nf * car.gripF * (1 + car.barF * (1 - side)), capR = g * (1 - nf) * car.gripR * (1 + car.barR * (1 - side)) * (env.kerb ? 0.97 : 1), wideR = capR * (1 + TYRES.sit * sit * (0.35 + 0.65 * Math.min(1, 2 * B.throttle))), hold_ = sit * clamp((Math.abs(B.beta) - 0.035) / 0.07, 0, 1);

  // ---- steering. Lock is set by speed: about three quarters of it is the front tyres' best, and past that they scrub and it runs wide. Into a slide the wheel can go further, as far as the car's own lock
  const fast = Math.min(1, spd / 80), vf = Math.atan2(v + a * r, U), lock = Math.min(car.lock, (wb * g) / Math.max(25, spd * spd) + car.peakF * (TYRES.scrub - 0.4 * fast) - car.peakR * (0.55 + 0.15 * fast));
  const st = B.steer * (RACK + (1 - RACK) * Math.abs(B.steer)), away = vf * B.beta < 0 && way > 0 ? clamp((Math.abs(B.beta) - 0.03) / 0.08, 0, 1) * vf : 0, into = st * away > 0 ? Math.abs(away) * car.counter : 0;
  let delta = clamp(st * (lock + into) + (env.assist ? away : clamp(away, -TYRES.caster, TYRES.caster)) * car.caster * (1 - Math.abs(st)) * Math.min(1, spd / 10), -car.lock, car.lock);
  // in line, the wheels turn a little past what the front tyres can use and no further. At town speed that is less than the rack allows
  if (way > 0) { const most = car.peakF * 1.5; delta = clamp(delta, Math.min(0, vf - most), Math.max(0, vf + most)); }
  else delta = clamp(delta, -0.95 * wb / Math.max(1.5, spd), 0.95 * wb / Math.max(1.5, spd)); // backwards it turns as briskly as you can follow, and no quicker
  B.delta = delta;

  // ---- along the tyres: drive and brakes. The valve eases the rear brakes as the weight comes off them
  const stop = stopAt(car, spd) * env.brake * B.brake, rear = (1 - car.bias) * ((1 - nf) / (1 - car.front)) ** 2.2 * (1 - 0.8 * hold_) + (car.trail || 0) * Math.min(1, Math.abs(B.steer)), dir = u > 0.3 ? -1 : u < -0.3 ? 1 : 0;
  const bite = B.throttle > B.brake ? car.bite || 1 : 1, lf = capF * TYRES.long * bite, lr = capR * TYRES.long * bite;
  // the car's own electronics, if it has any (tc), let the driven wheels slip this much and no more: a small slide, then they hold it. The handbrake or a kick of the
  // clutch tells them you mean it, and they stay out of it until the car is straight again. A key is all or nothing and a foot is not, so on the keys every car has some:
  // hold the wheel and the gas right down for the best part of a second and the drift coupe lets the tail go after all; the others wait to be asked. Steering help minds the engine too, and sooner
  B.ask = clamp(B.ask + (Math.abs(st) > 0.85 && B.throttle > 0.9 && st * B.beta > -0.1 ? h / 1.2 : -h / 0.3), 0, 1.4);
  B.over = Math.abs(st) > 0.85 ? B.over + h : Math.max(0, Math.min(B.over, 0.4) - h * 2);
  if (inp.hand || (B.clutch > 0.2 && (inp.analog || B.over > 0.25))) B.free = 1; else if ((Math.abs(B.beta) < 0.1 && (car.hang ? Math.abs(B.loadY) < 0.35 * gn : B.held <= 0 && B.clutch < 0.2)) || (car.tc && Math.abs(B.beta) < 0.17 && st * B.beta < 0)) /* straight again, or a small slide on its way to being caught */ B.free = Math.max(0, B.free - h * 2);
  if (B.ease > (car.hang ? 0.9 : 0.4)) B.free = Math.max(0, B.free - h * 5); // and with nobody asking for the slide the engine is minded again
  const tc = B.free > 0 ? 0 : Math.min(env.tc === false ? 99 : Math.min(car.tc || 99, inp.analog && !sit ? 99 : TYRES.keys * (1 - 0.75 * hold_) + (sit ? 0 : 6 * Math.max(0, B.ask - 0.6))), env.assist ? 0.9 : 99);
  // in a straight line they let it dig in: it is only sideways that spin costs anything
  const ease = car.power * (1 + ((car.loose || 1) - 1) * (env.tc === false && car.tc ? 1 : B.free)); // with nobody minding it, a wheel that has begun to spin spins up
  if (tc > 0 && tc < 99) { const bend = clamp(Math.max(Math.abs(B.lat) / gn * 2.4 - 0.2, Math.abs(B.beta) * 9 - 0.1), 0, 1), most = (lr * (1.6 - (1.6 - pushFor(tc / ease, car.late)) * bend)) / car.rwd; if (drive > most) { drive = most; B.spin = Math.max(B.spin, 0.12); } }
  let xf = drive * (1 - car.rwd), xr = drive * car.rwd - coast * (u > 0.5 ? 1 - 0.6 * hold_ : 0);
  const reversing = inp.brake > 0.5 && u < 0.6 && !(inp.throttle > 0.1);
  if (reversing) xr = u > -9.6 ? -7 : 0;
  else { xf += dir * stop * (1 - rear); xr += dir * stop * rear; }
  if (u < -3 && inp.throttle > 0.3 && !(inp.brake > 0.1)) xf += lf * 0.5; // thrown round and rolling backwards: a foot is on the brake as well until it has stopped
  // the circle at the back, under power: the tyre slides along and across at once and pulls against the sum of the two, so the faster the wheels spin the less is
  // left to hold the tail, a little at a time. And the further round it goes, the more of the pull is sideways again: the throttle sets the angle, and holds it
  let qf = Math.abs(xf) / lf, qr = xr > 0 ? 0 : Math.abs(xr) / lr;
  const push = Math.max(0, xr) / lr, sx = (push > 0 ? ease * spinOf(push + 0.35 * shove * car.rwd / lr, car.late) : 0) + 2.6 * B.clutch * car.rwd;
  if (push > 1) B.spin = Math.max(B.spin, Math.min(0.7, 0.12 + 0.5 * (push - 1)));
  xr = grab(xr, lr);
  xf = grab(xf, lf);
  // the anti-lock: brakes may take nearly all of a tyre in a straight line, and leave some of it to steer with in a bend
  const most = 0.95 - 0.17 * Math.min(1, Math.abs(st));
  if (xf > lf * 0.95) xf = lf * 0.95; else if (xf < -lf * most) xf = -lf * most;
  if (xr < -lr * most) xr = -lr * most;
  qf = Math.min(qf, xf < 0 ? most : 0.94); qr = Math.min(qr, most);
  const holdF = Math.sqrt(1 - qf * qf), holdR = Math.sqrt(1 - qr * qr);

  // ---- across the tyres: slip angles
  const cd = Math.cos(delta), sd = Math.sin(delta), wy = v + a * r;
  const af = Math.atan2(wy * cd - u * sd, Math.max(4, Math.abs(u * cd + wy * sd))), ar = Math.atan2(v - b * r, U);
  B.af = af / car.peakF; B.ar = ar / car.peakR;
  let yf = -capF * holdF * tyre(B.af, car.fallF), s2 = Math.hypot(sx, B.ar), yr = -wideR * holdR * tyre(s2, car.fallR) * (sx > 0.001 ? B.ar / s2 : Math.sign(B.ar));
  if (xr > 0) xr = Math.min(xr, lr * Math.sqrt(1 - Math.min(0.9, (yr / wideR) ** 2)));
  // the handbrake: locked wheels hold nothing sideways. Let go, and they take a third of a second to come round and bite again, so a dab is enough
  const hand = inp.hand && !env.locked && spd > 1; B.held = hand ? 1 : Math.max(0, B.held - h / 0.4);
  if (B.held > 0) { yr += (-capR * 0.3 * Math.sin(ar) - yr) * Math.min(1, B.held * 1.3); if (hand) { xr = -capR * 0.7 * Math.cos(ar) * Math.sign(u || 1); B.throttle = Math.min(B.throttle, 0.6); } }

  // ---- the sum (brakes pull back along the road, drive pulls where the wheel points)
  const pull = Math.max(0, xf);
  let ax = xf * cd - yf * sd + xr + shove - (spd > 0.05 ? (air * u) / Math.max(1, spd) : 0) - G * (env.slope || 0) * 0.6 * Math.cos(psi);
  const bank = G * (env.cam || 0), ay = yf * cd + pull * sd + yr + bank * Math.cos(psi);
  ax += bank * Math.sin(psi);
  const kerb = env.kerb && spd > 8 ? Math.sin((B.road / TOOTH) * 2 * PI) * 0.9 : 0;
  // the air on the tail holds it straight, more with every km/h (fin). The body is calm while the tyres grip, and free to swing once they let go: past 30 degrees or so it resists again
  // rest: with the foot off, or the hands off, a car made loose settles by itself, and with the wheel free it runs out straight, as the trail of real front wheels has it
  const ab = Math.abs(B.beta), loose = B.held > 0 || B.clutch > 0.2 ? 0 : 1 - clamp((ab - 0.06) / TYRES.fin, 0, 1);
  // held round with the gas or the handbrake it goes as far as a big slide and stops there: at speed nobody is spun who did not hit something. Under 60 km/h it is yours to turn on the spot
  const home = TYRES.home / (car.hang || 1), over = r * B.beta > 0 ? clamp((ab - car.wide - TYRES.most) / 0.35, 0, 1.5) * clamp((spd - 13) / 8, 0, 1) : 0;
  // the car that hangs its tail out: the wheel let go while the nose comes home fast, it is caught on the way and not thrown over to the other side. Hold the key and it goes over as ever
  const ex = r - B.lat / Math.max(8, spd), swing = car.hang && way > 0 && B.held <= 0 && !inp.hand && Math.abs(inp.steer) < 0.05 ? 10 * Math.sign(ex) * Math.max(0, Math.abs(ex) - 0.3) * clamp((0.45 - ab) / 0.3, 0, 1) * Math.min(1, spd / 12) : 0;
  const rd = (a * (yf * cd + pull * sd) - b * yr) / car.turnInertia - r * car.calm * (0.5 - 0.38 * B.held + TYRES.wide * clamp(ab - car.wide, 0, 0.6) * (1 - TYRES.into * clamp(st * Math.sign(B.beta), 0, 1))) - loose * ((r - B.lat / Math.max(8, spd)) * car.fin * Math.min(2.5 * (car.sure || 1), ((spd * spd) / 2400) ** (car.sure || 1)) + (r - B.lat / Math.max(8, spd) * Math.min(1, Math.abs(st) * 4)) * (inp.hand ? 0 : car.rest || 0) * (1 - B.throttle * Math.min(1, Math.abs(st) * 4)) * (1 - clamp((inp.brake || 0) * 2, 0, 1)) * Math.min(1, spd / 20) * (1 - B.free * clamp((Math.abs(st) - 0.4) / 0.4, 0, 1)) + r * (5 + 6 * sit) * (1 - Math.min(1, Math.abs(st) * (20 - 14 * sit))) * (inp.hand ? 0 : Math.min(1, spd / 20))) - way * easeOf(B, st) * (home * B.beta + 2 * Math.sqrt(home) * (r - B.lat / Math.max(8, spd))) - over * r * 5 - swing + kerb; // easeOf: hands off, the nose comes home, and a hand on opposite lock brings it there sooner. The term before it: a slide caught and the wheel let go, no car goes on turning by itself

  if (spd < 0.6 && B.throttle < 0.05 && !reversing) { u *= 1 - 8 * h; v *= 1 - 8 * h; r *= 1 - 8 * h; ax = 0; }
  if (!reversing && stop > 0.5 && Math.abs(u) < stop * h) { u = 0; ax = 0; }
  const nu = u + (ax + r * v) * h, nv = v + (ay - r * u) * h, nr = r + rd * h;

  // ---- back to speed, direction and slide
  const V = Math.hypot(nu, nv);
  B.rev = V < 10 && nu < -0.2 * V ? true : nu > 0 || V > 12 ? false : B.rev;
  const s = B.rev ? -1 : 1, bet = V > 0.02 ? -Math.atan2(nv * s, nu * s) : 0;
  const ds = (Math.cos(B.phi) * B.V) / Math.max(0.35, 1 - env.x * env.k);
  const npsi = psi + (nr - env.k * ds) * h;
  B.V = s * V; B.r = nr; B.phi = wrapA(npsi - bet); B.beta = wrapA(npsi - B.phi);

  // what the driver (and the camera) feels: across and along the way it is going
  const cb = Math.cos(bet), sb = Math.sin(bet), latA = ay * cb + ax * sb * s, longA = ax * cb - ay * sb;
  B.lat += (latA - B.lat) * (1 - Math.exp(-h * 30)); B.long += (longA - B.long) * (1 - Math.exp(-h * 14));
  B.loadX += (ax - B.loadX) * (1 - Math.exp(-h * 9)); B.loadY += (ay - B.loadY) * (1 - Math.exp(-h * 11));
}

// ------------------------------------------------------------------ two wheels: it goes where it leans
const HANG = 1.02;
/** a bike's brakes. late = share that comes with the weight, sink, rise = seconds the weight takes forwards and back · lean = the most of its grip a bend may keep from the brakes · up = share of the bend full brakes take
 *  tail = how high the back wheel comes, radians · back = the back brake alone, m/s², slide = how far it swings the tail out in a tight bend, radians, calm = how much less of that at speed · wait = seconds at rest before it goes backwards · dip = the fork, against a car's nose */
export const BRAKES = { late: 0.24, sink: 0.08, rise: 0.16, lean: 0.9, up: 0.29, tail: 0.115, back: 5, slide: 0.3, calm: 0.13, wait: 0.4, dip: 1.5 };
/**
 * The front wheel in the air because the rider wants it there. B.up: 0 = he does not, 1 = he does; B.wheelie is the angle. Holding the key pulls it up to HOLD and keeps it there by itself for EASY seconds.
 * There is no speed at which it says no (to = more than any of them does): on a fast straight the key did nothing, and nobody was told why.
 * After that the hand has to do it: held, the front goes on rising a little at a time, let go, it sinks. Past BACK it falls backwards by itself and only the back brake brings it home; at OVER it is too late
 */
export const WHEELIE = { from: 5.5, to: 130, hold: 0.84, easy: 2.8, back: 1.06, over: 1.42, counts: 0.35 };
const upTo = (car) => WHEELIE.hold + 0.05 * clamp(((car.pop ?? 1) - 1) * 2, -1, 1);
function wheelie(B, inp, env, dt, ev, V) {
  const W = WHEELIE, pop = clamp(B.car.pop ?? 1, 0.7, 1.3), pull = !!inp.wheel, gas = inp.throttle, brake = inp.brake > 0.1 ? inp.brake : inp.hand ? 0.8 : 0;
  if (!B.up) { if (!pull || B.upWas || gas < 0.25 || brake || V < W.from || V > W.to || B.V < 0 || B.wob > 0 || env.locked || Math.abs(B.lean) > 0.4) { B.upWas = pull && B.upWas; return false; } B.up = 1; B.upWas = true; B.upR = 1.1 * pop; B.upT = B.upMost = 0; B.wheelie = Math.max(0, B.wheelie); ev.wheelUp = true; }
  if (!pull) B.upWas = false;
  const a = B.wheelie, hold = upTo(B.car), tired = clamp((B.upT - W.easy) / 2.5, 0, 1), late = clamp((a - W.back) / (W.over - W.back), 0, 1); let want;
  if (brake) want = -0.9 - 2.4 * brake;
  else if (pull && gas > 0.2 && V < W.to + 5) want = a < hold - 0.12 ? 1.7 * pop * (0.55 + 0.45 * gas) : (hold - a) * 4 * (1 - tired) + tired * 0.17 * pop * (0.5 + 0.5 * gas + (B.boosting ? 0.5 : 0));
  else want = -(gas > 0.2 ? 0.34 : 1.1) - 0.5 * clamp((hold - a) / hold, 0, 1);
  if (a > W.back && !brake) want = Math.max(want, 0) * 0.5 + 0.1 + 0.55 * late; // past the balance: it goes on by itself, slowly at first
  if (V < 3.5 || B.wob > 0) want = Math.min(want, -1.2);
  B.upR += (want - B.upR) * (1 - Math.exp(-dt * (brake ? 11 : 7))); B.wheelie = a + B.upR * dt; B.upMost = Math.max(B.upMost, B.wheelie);
  if (B.wheelie > W.counts) B.upT += dt;
  if (B.wheelie >= W.over) { ev.wheelOver = true; B.wheelie = W.over; }
  else if (B.wheelie <= 0) { ev.wheelDown = B.upT; ev.wheelHard = clamp(-B.upR / 2, 0.2, 1); B.wheelie = 0; B.up = 0; B.pRate -= 0.5 * ev.wheelHard; B.hRate -= 0.35 * ev.wheelHard; B.wf *= 0.35; B.upR = 0; } // the wheel had nearly stopped: it chirps as the road takes it, and the fork goes down
  return true;
}
function bike(B, inp, env, dt, ev, want, drive, air, coast, shove) {
  const car = B.car, V = Math.abs(B.V), g = gripAt(car, V, env) * tempGrip(B.temp) * (1 + TYRES.sink * (B.load - 1)), rev = B.V < 0 ? -1 : 1, up = 1 - Math.min(1, Math.abs(B.lean) * 1.3);
  // the brakes bite at once, and the last quarter of them comes with the weight: the front tyre has to be pressed onto the road before it can take all of it
  B.dive += ((V > 0.5 ? B.brake : 0) - B.dive) * (1 - Math.exp(-dt / (B.brake > B.dive ? BRAKES.sink : BRAKES.rise)));
  let stop = stopAt(car, V) * env.brake * B.brake * (1 - BRAKES.late * (1 - Math.min(1, B.dive / Math.max(0.05, B.brake))));
  // it touched something: the bars shake for a second, and nobody opens the throttle until they stop
  if (B.wob > 0) { drive *= 1 - 0.75 * Math.min(1, B.wob * 1.6); B.leanR += 9 * Math.min(1, B.wob) * Math.sin(B.wob * 17) * dt * Math.min(1, V / 12); B.wob = Math.max(0, B.wob - dt); }
  // the back tyre lets go if the engine asks for more than it has. Leaned over it has little to spare, and the bike's own electronics hold the engine to that
  const along = g * TYRES.long * (B.throttle > B.brake ? car.bite || 1 : 1), most = along * 0.98; if (drive > most) { drive = most; B.spin = Math.max(B.spin, 0.35); }
  drive = grab(Math.min(drive, along * Math.sqrt(Math.max(0.05, 1 - Math.min(1, B.lat / g) ** 2))), along) + shove;
  // leaned over, the tyres have one lot of grip for both jobs. A key asks for all of the brake, so the bike's electronics share it out: as much brake as the bend leaves over, and more and more of it as it comes up
  stop = Math.min(stop, along * Math.sqrt(1 - Math.min(BRAKES.lean, Math.abs(B.lat) / g) ** 2));
  // along: the front wheel lifts under power and the rear under hard brakes, and the rider keeps both close to the road
  const mono = wheelie(B, inp, env, dt, ev, V), high = mono ? clamp(B.wheelie / 0.5, 0, 1) : 0; if (high) { drive *= 1 - 0.5 * high; stop *= 1 - 0.55 * high; } // on one wheel the engine holds the bike up as well as pushing it, and there is only the back brake
  const lift = clamp((drive - 8) / 7, 0, 1) * clamp((46 - V) / 18, 0, 1) * clamp(V / 5, 0, 1) * B.throttle * up, stoppie = clamp((stop / car.brake - 0.72) / 0.28, 0, 1) * clamp((V - 4) / 10, 0, 1) * up;
  if (!mono) B.wheelie += ((lift * 0.2 - stoppie * BRAKES.tail) * (car.pop ?? 1) - B.wheelie) * (1 - Math.exp(-dt * (stoppie ? 6 : 4.5)));
  // hard brakes bring it up a little: a quarter of the bend goes to stopping, no more, and it goes smoothly. It slows faster than it opens, so the line stays where it was or gets tighter: you can brake into a bend
  const heavy = clamp((B.dive * env.brake - 0.28) / 0.72, 0, 1);
  const q = Math.min(0.92, Math.hypot(Math.max(drive * 0.6, stop) / along, inp.hand ? 0.35 : 0)), hold = Math.sqrt(1 - q * q);
  // the hands ask for a lean. Getting there takes time, more of it at speed: the wheels are gyroscopes. A bend at a given pace needs one lean and
  // no other: the one that balances it against its weight. The rider hanging off the inside saves it a few degrees
  const ask = want * Math.min(g * 0.99, (V * V) / 5.2) * (1 - BRAKES.up * heavy), target = high ? clamp(Math.atan(ask / (G * HANG)), -0.34 - 0.78 * (1 - high), 0.34 + 0.78 * (1 - high)) : Math.atan(ask / (G * HANG)); // on the back wheel it steers a little, by leaning
  const tip = car.tip || 1, w = (15 - 3.8 * clamp(V / 80, 0, 1)) * (inp.hand ? 1.12 : 1) * tip, quick = (6 - 1.4 * clamp(V / 80, 0, 1)) * tip * (1 - 1.3 * clamp(B.wheelie, 0, 0.4));
  const pull = clamp(w * w * (target - B.lean) - 1.75 * w * B.leanR, -80, 80);
  B.leanR = clamp(B.leanR + pull * dt, -quick, quick); B.lean = clamp(B.lean + B.leanR * dt, -1.12, 1.12);
  // the bars go the other way first: that is what tips it in, and the wheels step out from under it for a moment
  const lean = G * HANG * Math.tan(B.lean), cap = g * hold, over = Math.max(0, Math.abs(lean) - cap) / g;
  const lat = clamp(lean, -cap, cap) - 0.02 * pull * Math.min(1, V / 14);
  // the bars are hands, not a switch: a quarter of a second from rest to the stop. Up to a walk they go where you steer, then more and more with the lean (it used to change over at once, at 32 km/h, and they jumped)
  const rolls = clamp((V - 4) / 10, 0, 1), bars = clamp(want * (1 - rolls) + (B.lean / car.lean) * 0.55 * rolls - pull * 0.005 * Math.min(1, V / 12), -1, 1), reach = 4.2 * dt;
  B.steer = B.bars += clamp((bars - B.bars) * (1 - Math.exp(-dt * 14)), -reach, reach); B.delta = B.steer * 0.3 / (1 + V * 0.02);
  B.lat += (lat - B.lat) * (1 - Math.exp(-dt * 26));
  B.under = clamp(over * 5, 0, 1); B.af = Math.abs(B.lat) / g + over * 2; B.ar = B.af;
  let ax = drive * (1 - 0.6 * B.spin) - air - coast - stop - (inp.hand ? BRAKES.back : 0) - B.under * 2 - G * (env.slope || 0) * 0.6;
  B.stood = inp.brake > 0.5 && B.V < 0.6 && !(inp.throttle > 0.1) ? B.stood + dt : 0; const reversing = B.stood > 0 && (B.V < -0.1 || B.stood > BRAKES.wait); // it stops first. Only then do the feet push it back
  if (reversing) B.V = Math.max(-6, B.V - 6 * dt);
  else if (B.V < 0) B.V = Math.min(0.05, B.V + (drive + stop + 3) * dt);
  else B.V = Math.max(0, B.V + (V < 0.4 && !(drive > 0) ? -V * 6 : ax) * dt);
  B.long += (ax * rev - B.long) * (1 - Math.exp(-dt * 12));
  const Vs = Math.max(2.5, V);
  B.r = clamp(((B.lat + G * (env.cam || 0)) / Vs) * Math.min(1, V / 2) * rev, -3, 3);
  B.phi = wrapA(B.phi + (B.r - (env.k * V * rev * Math.cos(B.phi)) / Math.max(0.35, 1 - env.x * env.k)) * dt);
  const bT = 0.045 * clamp(B.lat / g, -1, 1) + (inp.hand ? (BRAKES.slide - BRAKES.calm * clamp((V - 14) / 10, 0, 1)) * clamp((V - 5) / 8, 0, 1) * clamp(B.lean * 1.6, -1, 1) : 0) + 0.12 * over * Math.sign(B.lean) + (car.skid || 0) * heavy * Math.min(1, V / 12) * clamp(B.lean * 2.5, -1, 1); // skid: a long one steps out at the back under hard brakes, and comes back by itself
  // knocked sideways, the nose comes back round to the way it is going, but no quicker than a hand can turn it
  B.beta += clamp((bT - B.beta) * (1 - Math.exp(-dt * 7)), -2.6 * dt, 2.6 * dt);
  B.loadX = B.long; B.loadY = B.lat;
}

// ------------------------------------------------------------------ how fast the wheels go round, and what they rub off on the road
function wheels(B, inp, env, dt) {
  const V = Math.abs(B.V), u = B.V * Math.cos(B.beta), locked = inp.hand && !env.locked && V > 1, slow = Math.min(1, V / 9);
  const out = B.car.bike ? 0 : 0.22 * B.throttle * clamp(Math.abs(B.ar) - 1.2, 0, 1) * slow, spin = Math.max(B.spin, 0.6 * B.clutch);
  const wr = locked ? 0 : u < 0 ? u : Math.max(u * (1 + 1.5 * spin + out), u + 7 * spin) * (1 - 0.1 * B.brake);
  B.wr += (wr - B.wr) * (1 - Math.exp(-dt * (locked ? 30 : 45)));
  if (B.car.bike && B.wheelie > 0.03) B.wf *= 1 - 0.3 * dt; // in the air it only coasts
  else B.wf += (u * (1 - 0.26 * B.brake * slow) - B.wf) * (1 - Math.exp(-dt * 45));
  const drag = (w) => clamp((Math.abs(w - u) / Math.max(5, V) - 0.1) * 1.5, 0, 1);
  B.rubR = clamp(Math.min(0.75, Math.max(0, Math.abs(B.ar) - 1.1) * 0.5) * slow + drag(B.wr), 0, 1);
  B.rubF = clamp(Math.min(0.6, Math.max(0, Math.abs(B.af) - 1.15) * 0.4) * slow + (B.car.bike && B.wheelie > 0.03 ? 0 : drag(B.wf)), 0, 1);
}

// ------------------------------------------------------------------ is it sliding? (the renderer, the sound and the score all ask)
function slide(B, inp, env, dt, ev) {
  const V = Math.abs(B.V), car = B.car, ab = Math.abs(B.beta);
  B.slip = Math.min(1.2, ab) * Math.min(1, V / 12); B.sing = clamp((Math.max(Math.abs(B.af), Math.abs(B.ar), Math.abs(B.lat) / gripAt(car, V, env)) - 0.65) / 0.4, 0, 1) * clamp((V - 7) / 10, 0, 1); // the tyres begin to sing well before they let go: that is how you hear how much is left
  if (car.bike) { B.drift = 0; B.driftT = 0; return; }
  B.under = V > 10 && ab < 0.3 ? clamp((Math.abs(B.af) - 1.05) / 0.9, 0, 1) * clamp((V - 10) / 14, 0, 1) : 0;
  const sliding = V > 10 && B.V > 0 && !env.locked && ab > (B.drift ? 0.1 : 0.17) && Math.abs(B.ar) > (B.drift ? 0.7 : 1.15);
  if (!B.drift) {
    B.driftIn = sliding ? B.driftIn + dt : 0;
    if (B.driftIn > 0.07) { B.drift = Math.sign(B.beta); B.driftT = 0; B.driftOut = 0; ev.drift = true; }
    return;
  }
  B.driftT += dt;
  if (sliding && Math.sign(B.beta) !== B.drift) { B.drift = Math.sign(B.beta); ev.swap = true; }
  B.driftOut = sliding ? 0 : B.driftOut + dt;
  if (B.driftOut > 0.12 || env.locked) { ev.driftEnd = B.driftT; B.drift = 0; B.driftIn = 0; }
}
