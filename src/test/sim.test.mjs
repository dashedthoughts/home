// REDLINE, checked without a screen: how the cars drive, the shape of the track, and every way a run can end.
//   node test/sim.test.mjs [tokyo|kite|suzuka|pass]     VERBOSE=1 prints the measurements. With no name, every map is driven
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createSim, STEP } from '../src/game/sim.js';
import { freshBody, stepBody, gripAt, gearTop, gearsOf, wheelFor, tempGrip, tyre } from '../src/game/physics.js';
import { CARS, DIFFICULTY, MODES, LIVERIES, TIMES, WEATHER, TUNING, STOCK, SHIFT, LAUNCH, tuned, DEFAULT_CONFIG, keyOf } from '../src/game/config.js';
import { STORY, ENDS, HOW, GOAL } from '../src/game/story.js';
import { ROUTES } from '../src/game/track/routes.js';
import * as T from '../src/game/track/circuit.js';
import { BEAT, HOLD } from '../src/game/track/build.js';
import { across } from '../src/game/hits.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), DEG = 180 / Math.PI;
const env = (o = {}) => ({ grip: 1, brake: 1, k: 0, x: 0, cam: 0, slope: 0, draft: 0, boost: 0, canBoost: true, assist: 0, help: 0, top: 1, locked: false, ...o });
const press = (o = {}) => ({ steer: 0, throttle: 0, brake: 0, hand: false, boost: false, ...o });
const say = (...a) => process.env.VERBOSE && console.log('   ', ...a);
let n = 0, failed = 0; const check = (name, f) => { try { f(); n++; console.log(`ok ${name}`); } catch (e) { failed++; console.log(`FAILED ${name}\n    ${e.message}`); } }; // every check runs, so one failure never hides another

// ---------------------------------------------------------------- telemetry
const FOUR = ['wedge', 'yoru'];
/** the car already rolling at v, in the right gear */
const rolling = (car, v, o = {}) => { const b = freshBody(car); b.V = v; b.throttle = 0.4; while (b.gear < gearsOf(car) && v > gearTop(car, b.gear) * 0.95) b.gear++; return Object.assign(b, o); };
/** drive by a script of the time: f(t, body) -> controls. Straight open tarmac, no road to follow. each(body, t) looks on */
function drive(car, v, T_, f, { e = env(), hold = false, each } = {}) {
  const b = rolling(car, v), ev = {}; let head = 0, peak = 0, last = 0;
  for (let t = 0; t < T_; t += STEP) { stepBody(b, press(f(t, b)), e, STEP, ev); if (hold) b.V = v; const h = b.phi + b.beta; let d = h - last; d -= Math.round(d / (2 * Math.PI)) * 2 * Math.PI; head += d; last = h; peak = Math.max(peak, Math.abs(b.beta)); each?.(b, t); }
  return { b, ev, head, peak };
}
function measure(id) {
  const car = CARS[id], B = freshBody(car), ev = {}, m = { shifts: 0 };
  for (let t = 0; t < 75; t += STEP) { stepBody(B, press({ throttle: 1 }), env(), STEP, ev); if (ev.shift) { m.shifts++; ev.shift = 0; } if (!m.t100 && B.V > 27.78) m.t100 = t; if (!m.t200 && B.V > 55.56) m.t200 = t; }
  m.top = B.V * 3.6; B.V = 55.56; m.stop = 0; while (B.V > 0.5) { m.stop += B.V * STEP; stepBody(B, press({ brake: 1 }), env(), STEP, ev); }
  m.grip = {}; for (const v of [20, 30, 40, 50, 60, 70]) m.grip[v] = (v * v) / drive(car, v, 2, () => ({ steer: 1, throttle: v < 40 ? 0.2 : 0.5 }), { hold: true }).b.lat; /* half the gas in second gear is already a slide */
  return m;
}
const M = Object.fromEntries(Object.keys(CARS).map((k) => [k, measure(k)]));

check('the body moves the way weight does: squat under power, dive on the brakes, roll out of the bend', () => {
  const run = (o) => { const b = freshBody(CARS.wedge); b.V = 30; for (let t = 0; t < 0.6; t += STEP) stepBody(b, press(o), env(), STEP, {}); return b; };
  assert.ok(run({ throttle: 1 }).pitch > 0.003, 'nose lifts under power'); assert.ok(run({ brake: 1 }).pitch < -0.01, 'nose dips under braking');
  const r = run({ steer: 0.7, throttle: 0.5 }), l = run({ steer: -0.7, throttle: 0.5 });
  assert.ok(r.lat > 5 && r.roll < -0.01, 'turning right, the left side goes down'); assert.ok(l.lat < -5 && l.roll > 0.01, 'and the other way round');
});

check('three vehicles, each quick, each stoppable', () => {
  assert.ok(Object.keys(CARS).length >= 3);
  for (const [k, m] of Object.entries(M)) {
    say(k, `0-100 ${m.t100.toFixed(2)}s  0-200 ${m.t200.toFixed(2)}s  top ${m.top.toFixed(0)}  200-0 ${m.stop.toFixed(0)}m  skid pad radius ${[20, 40, 60].map((v) => `${m.grip[v].toFixed(0)} m at ${v}`).join(', ')}`);
    assert.ok(m.t200 > 4.6 && m.t200 < 7.4, `${k} 0-200 in ${m.t200}`); assert.ok(m.top > 265 && m.top < 430, `${k} top ${m.top}`); assert.ok(m.stop > 65 && m.stop < 100, `${k} stops in ${m.stop}`); const n = gearsOf(CARS[k]); assert.ok(CARS[k].electric ? n === 1 && m.shifts === 0 : n >= 5 && n <= 8 && m.shifts >= n - 2 && m.shifts <= n - 1, `${k} uses ${m.shifts + 1} of its ${n} gears`);
  }
  assert.ok(Object.values(M).every((m) => Math.abs(m.t200 - M.wedge.t200) < 1.2), 'one of them is left behind');
});
check('skid pad: the circle grows with speed, and full lock finds nearly all the grip there is', () => {
  for (const [k, m] of Object.entries(M)) { let was = 0; for (const v of [20, 30, 40, 50, 60, 70]) { assert.ok(m.grip[v] > was, `${k} at ${v}`); was = m.grip[v]; const used = (v * v) / m.grip[v] / gripAt(CARS[k], v, env()); assert.ok(used > 0.86 && used < 1.03, `${k} uses ${used} of its grip at ${v}`); } }
  for (const k of Object.keys(CARS)) { let was = 0; for (const steer of [0.15, 0.3, 0.45]) { const { b } = drive(CARS[k], 45, 2, () => ({ steer, throttle: 0.5, analog: true }), { hold: true }); assert.ok(b.lat > was + gripAt(CARS[k], 45, env()) * 0.04, `${k}: more wheel is not more turn at ${steer}`); was = b.lat; } }
});
check('a tyre gives its best at one slip angle and falls away gently past it', () => {
  for (const C of [1.2, 1.45]) { assert.ok(Math.abs(tyre(1, C) - 1) < 1e-9); assert.ok(tyre(0.5, C) < 0.97 && tyre(3, C) < 0.99 && tyre(3, C) > 0.8 && tyre(8, C) > 0.75); }
  assert.ok(tempGrip(0.7) === 1 && tempGrip(0.1) < 0.97 && tempGrip(1.3) < 0.93);
});
check('steering answers on the first tick, a held key takes the wheel to full lock in the time hands take, and it runs back without a snap', () => {
  for (const k of FOUR) {
    const b = rolling(CARS[k], 45); stepBody(b, press({ steer: 1, throttle: 1 }), env(), STEP, {}); assert.ok(b.steer > 0, `${k} ignores the first tick`);
    let i = 1; while (b.steer < 0.9 && i < 100) { stepBody(b, press({ steer: 1, throttle: 1 }), env(), STEP, {}); i++; } say(k, `90% steer in ${i} ticks (${((i * STEP) * 1000).toFixed(0)} ms)`); assert.ok(i * STEP > 0.15 && i * STEP < 0.32, `${k} takes ${i} ticks`);
    const flip = rolling(CARS[k], 45); for (let q = 0; q < 60; q++) stepBody(flip, press({ steer: 1 }), env(), STEP, {}); let j = 0; while (flip.steer > 0 && j < 100) { stepBody(flip, press({ steer: -1 }), env(), STEP, {}); j++; } assert.ok(j * STEP < 0.24, `${k} takes ${j} ticks to come back`);
    const back = rolling(CARS[k], 45); for (let q = 0; q < 60; q++) stepBody(back, press({ steer: 1 }), env(), STEP, {}); let c = 0, jump = 0; while (back.steer > 0.05 && c < 100) { const w = back.steer; stepBody(back, press(), env(), STEP, {}); jump = Math.max(jump, w - back.steer); c++; } say(k, `wheel back to centre in ${(c * STEP * 1000).toFixed(0)} ms`); assert.ok(c * STEP > 0.15 && c * STEP < 0.5 && jump < 0.1, `${k} centres in ${c * STEP}, biggest step ${jump}`);
  }
});
check('step steer: the nose overshoots by less than a quarter and is settled within six tenths, no assist', () => {
  for (const k of FOUR) for (const v of [20, 30, 45, 60, 70]) for (const steer of [0.5, 1]) {
    const r = []; drive(CARS[k], v, 1.6, () => ({ steer, throttle: 0.45 }), { hold: true, each: (b) => r.push(b.r) });
    const end = r.slice(-20).reduce((a, c) => a + c) / 20, over = Math.max(...r) / end - 1; let settle = 0; r.forEach((q, i) => { if (Math.abs(q - end) > 0.1 * end) settle = i * STEP; });
    say(k, `${v} m/s, ${steer} lock: overshoot ${(over * 100).toFixed(0)}%, settled ${settle.toFixed(2)} s`); assert.ok(over < 0.25, `${k} at ${v}/${steer} overshoots ${over}`); assert.ok(settle < 0.6, `${k} at ${v}/${steer} settles in ${settle}`);
  }
});
check('a tap of a key is a small move, and letting go leaves the car going straight where it points', () => {
  for (const k of Object.keys(CARS)) for (const [v, lo, hi] of [[20, 2, 9], [45, 1, 5], [65, 0.7, 4]]) { const { b, head } = drive(CARS[k], v, 1.4, (t) => ({ steer: t < 0.1 ? 1 : 0, throttle: 0.5 })); say(k, `tap at ${v}: ${(head * DEG).toFixed(1)} degrees`); assert.ok(head * DEG > lo && head * DEG < hi, `${k} at ${v}: ${head * DEG}`); assert.ok(Math.abs(b.r) < 0.02, 'still turning'); }
});
check('with the assist off nothing pulls the car to the road: hands off, a bend goes one way and the car the other', () => {
  for (const k of Object.keys(CARS)) {
    const e = env({ k: 0.01 }), b = rolling(CARS[k], 40); let turned = 0; for (let t = 0; t < 1; t += STEP) { stepBody(b, press({ throttle: 0.5 }), e, STEP, {}); turned += b.r * STEP; } assert.ok(Math.abs(turned) < 1e-6, `${k} steered itself by ${turned}`); assert.ok(b.phi < -0.35, `${k} followed the road: ${b.phi}`);
    const off = rolling(CARS[k], 40, { phi: 0.2 }); for (let t = 0; t < 1.5; t += STEP) stepBody(off, press({ throttle: 0.5 }), env(), STEP, {}); assert.ok(Math.abs(off.phi - 0.2) < 0.005, `${k} straightened itself to the road: ${off.phi}`);
  }
  // the same through the whole game: off is off, and on is a real hand on the wheel that you can overrule
  const go = (assist, steer = 0) => { const sim = createSim({ mode: 'play', seed: 1, config: { mode: 'trial', assist } }); let seen = 0, wheel = 0; for (let t = 0; t < 5.4; t += STEP) { sim.input.up = true; sim.input.axis = steer; if (sim.S.wall || sim.S.wallT) break; sim.step(STEP); seen = Math.max(seen, Math.abs(sim.S.B.steer)); wheel = sim.S.B.steer; } return { seen, wheel, x: sim.S.x }; };
  assert.equal(go(false).seen, 0); const on = go(true); assert.ok(on.seen > 0.02 && on.seen <= 0.451, `assist used ${on.seen}`); assert.ok(go(true, -1).wheel < -0.95, 'your hand wins');
});
check('braking and power cost cornering, lifting off tucks the nose in', () => {
  const car = CARS.wedge, turn = (f) => { let a = 0; const { b, peak } = drive(car, 40, 1.4, (t) => ({ steer: 0.8, throttle: 0.5, ...(t > 0.6 ? f : {}) }), { each: (q, t) => { if (t > 0.8 && t < 1) a += q.lat / 24; } }); return { lat: a / gripAt(car, 40, env()), b, peak }; };
  const base = turn({}), brake = turn({ throttle: 0, brake: 1 }); say('sideways share: steady', base.lat.toFixed(2), 'on the brakes', brake.lat.toFixed(2)); assert.ok(brake.lat < base.lat * 0.8 && brake.lat > base.lat * 0.3); assert.ok(brake.peak * DEG < 25, `the GT stays in line on the brakes, ${brake.peak * DEG}`);
  for (const k of FOUR) { const path = (th) => { let r = 0, n_ = 0; drive(CARS[k], 45, 1.3, (t) => ({ steer: 0.9, throttle: t < 0.6 ? 0.6 : th }), { each: (b, t) => { if (t > 0.75) { r += b.lat / (b.V * b.V); n_++; } } }); return r / n_; }; const lift = path(0), on = path(1); say(k, `lift-off tightens the line by ${((lift / on - 1) * 100).toFixed(0)}%`); assert.ok(lift > on * 1.08, `${k} does not tuck in`); }
});
check('the handbrake starts a slide, the throttle holds it, counter-steer catches it, and it all ends straight', () => {
  for (const k of FOUR) for (const v of [25, 35, 45]) {
    const catchIt = (b) => -clamp((b.beta - 0.05) * 2.4, 0, 1), start = (t) => ({ steer: 1, hand: true, throttle: 0 });
    const hold = drive(CARS[k], v, 1.4, (t, b) => (t < 0.3 ? start(t) : { steer: k === 'yoru' ? clamp((0.6 - b.beta) * 3, -1, 1) : 1, throttle: 1 })); /* the coupe is held with the wheel. Keep turning into it and it goes round */ assert.ok(hold.ev.drift, `${k} would not slide at ${v}`); assert.ok(hold.peak * DEG > (k === 'yoru' ? 35 : 15) && hold.peak * DEG < 75, `${k} at ${v} peaks at ${hold.peak * DEG}`);
    let gone = 9; const out = drive(CARS[k], v, 2.4, (t, b) => (t < 0.3 ? start(t) : { steer: catchIt(b), throttle: k === 'yoru' ? 0.3 : 0.7 }), { each: (b, t) => { if (Math.abs(b.beta) > 0.06) gone = t; } });
    say(k, `${v} m/s: held to ${(hold.peak * DEG).toFixed(0)} degrees, ${(hold.head * DEG).toFixed(0)} turned in 1.4 s; caught after ${(gone - 0.3).toFixed(2)} s, ${out.b.V.toFixed(0)} m/s left`); assert.ok(gone < (1.6), `${k} still sideways after ${gone}`); assert.ok(out.b.V > v * 0.85); assert.ok(Math.abs(out.b.r) < 0.15, `${k} still turning, ${out.b.r}`); assert.equal(out.b.drift, 0);
    const grip = drive(CARS[k], v, 1.4, () => ({ steer: 1, throttle: 1 })); if (v >= 35) assert.ok(hold.head > grip.head * 1.15, `${k} at ${v}: a slide should bring the nose round sooner, ${hold.head} against ${grip.head}`);
  }
  // on the throttle the coupe hangs further out than the GT. The GT holds one too: the car you start with has to cross the scramble sideways, which is what the owner asked for first
  const long = (k) => { let a = 0, n = 0; drive(CARS[k], 30, 4, (t, b) => (t < 0.3 ? { steer: 1, hand: true } : { steer: clamp((0.6 - b.beta) * 3, -1, 1), throttle: 1 }), { each: (b, t) => { if (t > 1.2) { a += b.beta * DEG; n++; } } }); return a / n; }; /* over nearly three seconds: a held slide breathes */ say('held on the gas', long('yoru').toFixed(0), long('wedge').toFixed(0)); assert.ok(long('yoru') > long('wedge') + 5 && long('wedge') > 15 && long('wedge') < 42, `${long('yoru')} ${long('wedge')}`);
});
check('a clutch kick breaks the coupe loose; an ordinary lift does not', () => {
  // the limit on the GT was 0.6 of the coupe. It is 0.8 now because a dab off the gas is how the car you start with goes sideways on the arrow keys alone, which the scramble asks of it. A plain lift must still leave it settled
  const kick = (k, a, b) => drive(CARS[k], 32, 1.6, (t) => ({ steer: 1, throttle: t > a && t < b ? 0 : 1 })); const y = kick('yoru', 0.4, 0.52), slow = kick('yoru', 0.4, 0.9), w = kick('wedge', 0.4, 0.52), lift = kick('wedge', 0.4, 0.9);
  say('clutch kick', [y, slow, w, lift].map((r) => (r.peak * DEG).toFixed(0)).join(' / ')); assert.ok(y.ev.clutch && y.peak * DEG > 20); assert.ok(!slow.ev.clutch && slow.peak < y.peak * 0.5); assert.ok(w.peak < y.peak * 0.8); assert.ok(!lift.ev.clutch && lift.peak * DEG < 15, `the GT lets go on a plain lift: ${lift.peak * DEG}`);
});
check('it can be spun if you insist, and driven away again', () => {
  const { b, peak } = drive(CARS.yoru, 40, 3, (t) => ({ steer: 1, hand: t < 1.6, throttle: 0 })); say('provoked', (peak * DEG).toFixed(0), 'degrees'); assert.ok(peak * DEG > 100, `only ${peak * DEG}`);
  for (let t = 0; t < 5; t += STEP) stepBody(b, press({ throttle: 1 }), env(), STEP, {}); assert.ok(b.V > 15 && Math.abs(b.beta) < 0.05 && !b.rev, `${b.V} ${b.beta}`);
  // and in the game, a car left facing the wrong way is put back on the road
  let put = 0; const s2 = createSim({ mode: 'play', seed: 1, config: { mode: 'free' }, onEvent: (e) => { if (e.type === 'recover') put++; } }); for (let t = 0; t < 4; t += STEP) s2.step(STEP); s2.S.B.beta = 3; for (let t = 0; t < 3.4; t += STEP) s2.step(STEP); assert.equal(put, 1); assert.ok(Math.abs(s2.S.B.phi + s2.S.B.beta) < 0.05);
});
check('the bike leans first and turns second, takes longer to change its mind, and never drifts', () => {
  const r = []; const { b, peak, ev } = drive(CARS.bike, 40, 1.6, () => ({ steer: 1, throttle: 0.5 }), { hold: true, each: (q, t) => r.push([t, q.lean, q.lat, q.steer]) });
  assert.ok(r.slice(0, 5).every((q) => q[1] >= 0 && q[2] <= 0.01 && q[3] < 0), 'the bars go left to go right'); const at = (i, f) => r.find((q) => q[i] > f)[0]; say('bike', `lean half way at ${at(1, b.lean / 2).toFixed(2)} s, turn half way at ${at(2, b.lat / 2).toFixed(2)} s, ${(b.lean * DEG).toFixed(0)} degrees`);
  assert.ok(at(1, b.lean / 2) < at(2, b.lat / 2), 'lean leads'); assert.ok(b.lean > 0.8 && b.lean < 1.13); assert.ok(!ev.drift && peak * DEG < 10);
  const flip = (k) => { const c = rolling(CARS[k], 40); for (let t = 0; t < 1.2; t += STEP) { stepBody(c, press({ steer: -1, throttle: 0.5 }), env(), STEP, {}); c.V = 40; } const to = c.lat * -0.8; let t = 0; while (c.lat < to && t < 3) { stepBody(c, press({ steer: 1, throttle: 0.5 }), env(), STEP, {}); c.V = 40; t += STEP; } return t; }; say('left to right', FOUR.map((k) => flip(k).toFixed(2)).join(' / '), 'bike', flip('bike').toFixed(2)); assert.ok(flip('bike') > flip('wedge') * 1.2 && flip('bike') < 1.1);
  const hand = drive(CARS.bike, 40, 1.5, () => ({ steer: 1, hand: true })); assert.ok(!hand.ev.drift && hand.peak * DEG < 14); const w = rolling(CARS.bike, 4); let up = 0; for (let t = 0; t < 2; t += STEP) { stepBody(w, press({ throttle: 1 }), env(), STEP, {}); up = Math.max(up, w.wheelie); } assert.ok(up > 0.08 && up < 0.22, `wheelie ${up}`);
});
check('slalom: the GT and the coupe weave through gates at speed, the bike needs them further apart', () => {
  const run = (k, gap, v) => { const c = CARS[k], b = rolling(c, v); let s = 0, x = 0, bad = 0, i = 0; for (; s < gap * 9;) { const w = (Math.PI * v) / gap, lead = k === 'bike' ? 0.3 : 0.1, want = 1.6 * Math.sin((Math.PI * s) / gap + w * lead), acc = -want * w * w; const vx = b.V * Math.sin(b.phi), wx = 1.6 * w * Math.cos((Math.PI * s) / gap + w * lead); const f = (acc + (wx - vx) * 5 + (want - x - vx * lead * 0.5) * 3) / gripAt(c, v, env()); stepBody(b, press({ steer: clamp(wheelFor(c, clamp(f, -1, 1)), -1, 1), throttle: b.V < v ? 1 : 0.2, analog: true }), env(), STEP, {}); s += b.V * Math.cos(b.phi) * STEP; x += b.V * Math.sin(b.phi) * STEP; i++; bad = Math.max(bad, Math.abs(x)); } return { bad, beta: b.beta }; };
  for (const [k, gap] of [['wedge', 36], ['yoru', 36], ['bike', 48]]) { const r = run(k, gap, 28); say('slalom', k, `${gap} m gates at 100 km/h, widest ${r.bad.toFixed(1)} m`); assert.ok(r.bad > 0.7 && r.bad < 4.5, `${k} wanders ${r.bad}`); assert.ok(Math.abs(r.beta) < 0.5); }
});
check('six gears by hand: a change in the green pays, the limiter and an early change cost, and automatic needs nothing', () => {
  const run = (at) => { const b = freshBody(CARS.wedge), e = env({ manual: at != null }), ev = {}, grades = []; let d = 0, was = false; for (let t = 0; t < 12; t += STEP) { const go = at != null && b.rpm >= (at === 'green' ? (b.gear === 1 ? SHIFT.first : SHIFT.from) + 0.02 : at); ev.shift = 0; stepBody(b, press({ throttle: 1, gup: go && !was }), e, STEP, ev); was = go; if (ev.shift) grades.push(ev.grade); d += b.V * STEP; } return { d, grades, g: b.gear }; };
  const auto = run(null), green = run('green'), early = run(0.6); say('12 s from rest:', `automatic ${auto.d.toFixed(0)} m, in the green ${green.d.toFixed(0)} m, too early ${early.d.toFixed(0)} m`); assert.ok(green.grades.length >= 4 && green.grades.every((g) => g === 'perfect'), `${green.grades}`); assert.ok(green.d > auto.d + 4 && early.d < auto.d - 4); assert.ok(early.grades.every((g) => g === 'early'));
  const b = freshBody(CARS.wedge); for (let t = 0; t < 4; t += STEP) stepBody(b, press({ throttle: 1 }), env({ manual: true }), STEP, {}); assert.equal(b.gear, 1); assert.ok(b.V < gearTop(CARS.wedge, 1) * 1.05); const ev = {}; stepBody(b, press({ throttle: 1, gup: true }), env({ manual: true }), STEP, ev); assert.equal(ev.grade, 'late');
});
check('nitrous: a short purge, a hard shove, and it runs out', () => {
  const go = (boost) => { const b = rolling(CARS.wedge, 45); let first = -1; for (let t = 0; t < 2; t += STEP) { stepBody(b, press({ throttle: 1, boost }), env({ boost: 1 }), STEP, {}); if (b.boosting && first < 0) first = t; } return [b.V, first]; }; const [on, at] = go(true), [off] = go(false); say('two seconds of nitrous', `+${((on - off) * 3.6).toFixed(0)} km/h`); assert.ok(on > off + 8); assert.ok(at > 0.05 && at < 0.2, `purge ${at}`);
  const sim = createSim({ mode: 'play', seed: 1, config: { mode: 'trial' } }); sim.S.boost = 1; let t = 0; while (sim.S.boost > 0.01 && t < 9) { sim.input.up = sim.input.boost = true; sim.step(STEP); t += STEP; } assert.ok(t > 1.8 && t < 4.5, `tank lasts ${t}`);
});
check('the bench changes what it says it changes', () => {
  assert.deepEqual(Object.keys(TUNING), Object.keys(STOCK)); const w = CARS.wedge, y = CARS.yoru, at = (o, c = w) => tuned(c, { ...STOCK, ...o });
  const slide = (c) => drive(c, 28, 1.2, (t) => (t < 0.3 ? { steer: 1, hand: true } : { steer: 1, throttle: 1 })).b.beta; /* before either of them has gone right round */ assert.ok(slide(at({ balance: 1 }, y)) > slide(at({ balance: -1 }, y)) + 0.15);
  const run = (c) => { const b = freshBody(c); let d = 0, t2 = 0; for (let t = 0; t < 45; t += STEP) { stepBody(b, press({ throttle: 1 }), env(), STEP, {}); if (t < 4) d = b.V; if (!t2 && b.V > 40) t2 = t; } return [d, b.V]; }, short = run(at({ gearing: -1 })), long = run(at({ gearing: 1 })); say('gearing', short.map((v) => v.toFixed(1)).join(' / '), long.map((v) => v.toFixed(1)).join(' / ')); assert.ok(short[0] > long[0] + 0.8 && long[1] > short[1] + 4);
  const trail = (c) => drive(c, 40, 1.5, (t) => ({ steer: 0.8, throttle: t < 0.5 ? 0.5 : 0, brake: t < 0.5 ? 0 : 1 })).peak; assert.ok(trail(at({ brakes: -1 }, y)) > trail(at({ brakes: 1 }, y)) + 0.08); assert.ok(at({ nitrous: 1 }).tank > at({}).tank && at({ nitrous: 1 }).mass > w.mass);
  assert.equal(tuned(w).grip, w.grip); assert.equal(tuned(w, { balance: 'x' }).gripR, w.gripR);
});
check('nothing in the car ever becomes NaN, whatever the hands do', () => {
  let s = 7; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  for (const k of Object.keys(CARS)) { const b = freshBody(CARS[k]); let i = press(); for (let q = 0; q < 24000; q++) { if (q % 14 === 0) i = press({ steer: r() * 2 - 1, throttle: r(), brake: r() > 0.7 ? 1 : 0, hand: r() > 0.7, boost: r() > 0.6, gup: r() > 0.9, gdn: r() > 0.9 }); stepBody(b, i, env({ manual: q > 12000, cam: (r() - 0.5) * 0.2, slope: (r() - 0.5) * 0.2, kerb: r() > 0.8, grip: 0.6 + r() * 0.5, k: (r() - 0.5) * 0.06, boost: r() }), STEP, {}); for (const v of [b.V, b.phi, b.beta, b.r, b.lat, b.steer, b.rpm, b.lean, b.temp, b.pitch]) assert.ok(Number.isFinite(v)); assert.ok(b.V < 100 && b.V > -12); } }
});

// ---------------------------------------------------------------- a driver for the full game
/** the same car on a wet road: less grip, longer braking, the same engine */
const DAMP = new Map(), damp = (car) => { let c = DAMP.get(car); if (!c) DAMP.set(car, c = { ...car, grip: car.grip * WEATHER.rain.grip, aero: (car.aero || 0) * WEATHER.rain.grip, brake: car.brake * WEATHER.rain.brake }); return c; };
function driver({ digital = false, delay = 0, pace = 1, cut = false, manual=false, drift=false, brave=false } = {}) {
  const q = []; let st = 0, br=false, tick=0, jam=0, round=0, side=0;
  return (inp, S, sim) => {
    const B = S.B, V = Math.max(1,B.V), road = S.wet && !brave ? damp(S.car) : S.car /* on a wet road he keeps the same share of what the wet road allows. brave: he drives as if it were dry, and slides for it */, prof = sim.profile(road), at = (d) => prof[Math.floor((T.wrap(d) / T.LAP_LENGTH) * prof.length) % prof.length]; let tx, k, aim;
    if (S.pi) {
      const p = T.paths[S.pi]; tx = 0; for (const b of S.blocks) if (b.p === S.pi && !b.gone && b.s > S.bs - 3 && b.s - S.bs < 45) { tx = b.x > 0 ? -1.6 : 1.6; break; }
      let vm = 99; for (let g = 0; g < 90; g += 6) { const c = Math.sqrt(road.grip*1.5 / Math.max(Math.abs(T.curvature(p, S.bs + g)), 1e-4)); vm = Math.min(vm, Math.sqrt(c * c + 20 * g)); } const out = T.branches[S.pi - 1]; if (out && out.s1 === out.s1) for (let g = 0; g < 50; g += 10) vm = Math.min(vm, Math.sqrt(at(out.s1 + g) ** 2 + 16 * Math.max(0, p.L - S.bs + g))); /* and to the speed of the bend it comes out in */ aim = vm * Math.min(pace, 0.95); k = T.curvature(p, S.bs + V * (0.12+delay));
    } else {
      tx = T.lineAt(S.d + V * (digital ? 0.36 : 0.3)); const s = T.wrap(S.d), turning = cut && T.branches.find((b) => (cut === true || b.id === cut) && b.s0 - s > 0 && b.s0 - s < 90); if (turning) tx = turning.o0;
      if (!turning && !S.fork?.in) { let best = tx, bc = 1e9; for (const c of [tx, -5.6, -3.6, -1.8, 0, 1.8, 3.6, 5.6]) { let v = Math.abs(c - tx) * 0.5 + Math.abs(c - S.x) * 0.15; for (const o of [...S.cars, ...S.rivals, ...S.cops]) { const g = o.d - S.d, look = 10 + Math.max(0, V - o.V) * 2.6; if (g > -5 && g < look && Math.abs(o.x - c) < (across(o) + S.car.w) / 2 + 0.5) v += 24 - (20 * g) / look; } if (v < bc) { bc = v; best = c; } } tx = best; }
      aim = Math.min(at(S.d + V * (0.05+delay)),at(S.d+V*(.2+delay))) * pace * (S.car.lock > 1 && !digital ? 0.94 : 1); if (turning) { aim *= 0.95; const p = T.paths[T.branches.indexOf(turning) + 1]; for (let g = 0; g < 60; g += 6) aim = Math.min(aim, Math.sqrt(road.grip * 1.3 / Math.max(Math.abs(T.curvature(p, g)), 1e-4) + 16 * (g + turning.s0 - s)) * Math.min(pace, 0.95)); } /* down to the speed of the side street before it begins */ /* a car set up to slide wants a little in hand */; k = T.curvature(T.main, S.d + V * ((S.car.bike?.34:0.12)+delay));
    }
    if (round > 0) { round -= STEP; tx = side; }
    const phi = clamp((tx - S.x) * (round > 0 ? 0.25 : digital ? 0.03 : 0.05), round > 0 ? -0.5 : -0.3, round > 0 ? 0.5 : 0.3), lead=(S.car.bike?.3:digital?.2:.06)+delay*.8, kn=T.curvature(T.paths[S.pi],S.pi?S.bs:S.d), dphi=B.lat/Math.max(8,V)-kn*V, soon=B.phi+dphi*lead, be=B.beta+(B.r-B.lat/Math.max(8,V))*delay*.6, slip=S.car.bike?0:Math.sign(be)*Math.max(0,Math.abs(be)-.1);
    const f=(k*V*V+(phi-soon)*V*(S.car.bike?2.6:digital?2.4:4))/gripAt(S.car,V,{grip:(S.wet?.8:1)*(S.pi?1.5:1)});
    q.push([clamp(wheelFor(S.car,f)-slip*(digital?1.6:2),-1,1), V - aim]); if (q.length > Math.round(delay / STEP) + 1) q.shift();
    const [a, ov] = q[0]; br = ov>(digital?1.5:.5)||(br&&ov>0); inp.auto = false; inp.hand = false; 
    inp.down=digital&&br; inp.up=digital&&!br&&ov<.6&&Math.abs(B.beta)<.6; if(!digital){inp.brake=clamp(ov*.35-.1,0,1)*(1-.45*Math.abs(a))*clamp(1.3-Math.abs(B.beta)*3,.3,1);inp.throttle=clamp(.7-ov*.5,0,1)*clamp(1.15-Math.abs(B.beta)*2.2,.3,1)/* with real power the foot minds the tail */;}
    if (digital) { // taps: a share of each tenth of a second
      const w=(tick++%14)/14, back=phi-soon; st=Math.abs(a)>.8||Math.abs(a)>.12+w*.75?Math.sign(a):0; if((V<14||[...S.cars,...S.cops].some(o=>o.d>S.d&&o.d-S.d<(o.l+S.car.l)/2+.6&&Math.abs(o.x-S.x)<(across(o)+S.car.w)/2))&&Math.abs(back)>.06)st=Math.sign(back); /* crawling through sand or behind a wreck: hold the wheel over until it comes round */
      jam = jam < 0 ? Math.min(0, jam + STEP) : V < (jam > 0 || V < 7 ? 99 : 22) && V < aim * 0.6 + 3 && !S.pi && [...S.cars, ...S.cops, ...(S.posts || [])].some((o) => o.d > S.d && o.d - S.d < (o.l + S.car.l) / 2 + 1 && Math.abs(o.x - S.x) < (across(o) + S.car.w) / 2) ? jam + STEP : 0; if (jam > 2.5) { jam = -2.4; round = 7; side = S.x > 0 ? S.x - 4 : S.x + 4; } if (jam < 0) { inp.up = false; inp.down = true; st = 0; } // shoving a wreck along gets nobody anywhere: back off it and go round
      inp.left = st < 0; inp.right = st > 0; inp.axis = 0; } else inp.axis = a;
    if(manual)inp.shiftUp=B.rpm>(B.gear===1?.83:.92)&&!inp.shiftUp;
    inp.boost = (S.boost > 0.25 && Math.abs(k) < 0.004 && V > 25 && aim > V + 3) || S.bust > 0.5; // boxed in: the page says Boost, so it boosts
  };
}
function play({ hands = driver(), config = {}, seed = 1, max = 800, mode = 'play', each } = {}) {
  const ev = {}, all = []; let end = null, t = 0;
  const sim = createSim({ mode, seed, config, onEvent: (e) => { ev[e.type] = (ev[e.type] || 0) + 1; all.push(e); if (e.type === 'over' || e.type === 'complete') end = e; } });
  for (; t < max && !end; t += STEP) { hands(sim.input, sim.S, sim); sim.step(STEP); each?.(sim.S, sim); }
  return { ev, all, end, S: sim.S, sim, t };
}
const EXPERT = {}, KEYS = { digital: true, delay: 0.1, pace: 0.92 }, NOVICE = { digital: true, delay: 0.2, pace: 0.78 };
const trial = (o = {}, c = {}) => play({ hands: driver(o), config: { mode: 'trial', ...c } });

check('the home page opens in Tokyo: the square five seconds off, the Tower dead ahead, at a speed you can read', () => {
  assert.equal(DEFAULT_CONFIG.map, 'tokyo'); T.useMap(DEFAULT_CONFIG.map); const { tower, crossing } = T.SCENE, sim = createSim({ mode: 'attract', home: true, config: {} }), q = {};
  let reach = 0, v = 0; const see = () => { T.place(T.main, sim.S.d, sim.S.x, q); return (Math.atan2(tower.x - q.x, -(tower.z - q.z)) - q.h) * DEG; };
  assert.ok(Math.abs(see()) < 3, `the Tower is ${see()} degrees off`); assert.ok(Math.hypot(crossing.x - q.x, crossing.z - q.z) < 260);
  // nothing the map keeps clear of may be narrower than the look at the Tower: the avenue's axis passes through its feet
  for (let t = 0; t < 12 && !reach; t += STEP) { sim.step(STEP); v = Math.max(v, sim.S.B.V); if (t < 4) assert.ok(Math.abs(see()) < 4, `${see()} at ${t}`); if (Math.hypot(T.place(T.main, sim.S.d, sim.S.x, q).x - crossing.x, q.z - crossing.z) < crossing.r + 6) reach = t; }
  say('home: on the square after', reach.toFixed(1), 's, never over', (v * 3.6).toFixed(0), 'km/h'); assert.ok(reach > 3.5 && reach < 7, `${reach}`); assert.ok(v < 36);
  assert.notEqual(T.getMap('kite').HOME, undefined); const was = T.mapId; T.getMap('kite'); assert.equal(T.mapId, was, 'looking at a map must not switch to it');
});

// everything from here to the words is driven on each map
const WANT = { kite: { L: [5000, 7000], lap: [98, 135], cuts: 2, tall: 30 }, tokyo: { L: [8500, 10000], lap: [172, 232], cuts: 5, tall: 45 }, suzuka: { L: [5700, 5900], lap: [108, 148], cuts: 0, tall: 38, circuit: true }, pass: { L: [5400, 6600], lap: [140, 200], cuts: 2, tall: 180, trap: [5400, 5690], demo: 3000 } }; // a circuit has no shortcuts, no traffic and no police, and its walls stand back behind the grass
const WAYS = { tokyo: ['kite', 'pass', 'suzuka'], kite: ['suzuka', 'tokyo'], suzuka: ['kite', 'pass', 'tokyo'], pass: ['suzuka', 'tokyo'] }; // the hills lie inland: no road from them to the bay
for (const id of process.argv[2] ? [process.argv[2]] : ['tokyo', 'kite', 'suzuka', 'pass']) {
const M = T.useMap(id), want = WANT[id]; console.log(`\n${T.MAPS[id].name}`);
// ---------------------------------------------------------------- the track
check('the loop closes, never kinks, and every shortcut meets the road', () => {
  const L = T.LAP_LENGTH, a = T.sample(T.main, 0, {}), b = T.sample(T.main, L - 0.01, {});
  assert.ok(L > want.L[0] && L < want.L[1], `${L}`); assert.ok(Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z) < 0.2);
  let p = T.sample(T.main, 0, {}); for (let s = 5; s < L; s += 5) { const q = T.sample(T.main, s, {}), d = Math.hypot(q.x - p.x, q.z - p.z); assert.ok(d > 4 && d < 5.4, `gap ${d} at ${s}`); assert.ok(Math.abs(Math.atan2(Math.sin(q.h - p.h), Math.cos(q.h - p.h))) < 0.35, `kink at ${s}`); p = q; }
  assert.equal(T.branches.filter((b) => !b.back).length, want.cuts); // a branch with `back` goes round again: it belongs to a race of its own (routes.test.mjs) and is no shortcut
  for (const br of T.branches) for (const [bs, s, o] of [[0, br.s0, br.o0], [br.path.L, br.s1, br.o1]]) { const q = T.sample(br.path, bs, {}), m = T.sample(T.main, s, {}); assert.ok(Math.abs(Math.hypot(q.x - m.x, q.z - m.z) - Math.abs(o)) < 0.4 && Math.abs(o) < m.wl + m.wr, `${br.name} misses the road by ${Math.hypot(q.x - m.x, q.z - m.z)}`); }
  assert.ok(new Set(Array.from(T.main.D)).size >= 5, 'districts'); assert.equal(T.SECTORS.length, 4); assert.equal(T.FILE_SPOTS.length, 10);
});

check('no road runs into another: where they cross there is headroom, and every slope and width is one you can drive', () => {
  const at = (p, i) => [p.X[i], p.Z[i], p.Y[i]], joins = (a, b, s) => (b && !a ? [T.allWays[b - 1].s0, T.allWays[b - 1].s1].some((q) => Math.abs(T.gap(q, s)) < 70) : false); let near = 99, steep = 0;
  T.allPaths.forEach((a, ai) => T.allPaths.forEach((b, bi) => { if (bi < ai) return;
    for (let i = 0; i <= a.n; i += 4) for (let j = ai === bi ? i + 60 : 0; j <= b.n; j += 4) {
      if (ai === bi && a.closed && a.n - j + i < 60) continue; const [x, z, y] = at(a, i), [X, Z, Y] = at(b, j), room = a.WR[i] + b.WR[j] + 1; if (Math.abs(x - X) > room || Math.abs(z - Z) > room || Math.hypot(x - X, z - Z) > room) continue;
      if (joins(ai, bi, i * a.ds)) continue; near = Math.min(near, Math.abs(y - Y)); assert.ok(Math.abs(y - Y) > 5.5, `${ai}:${(i * a.ds).toFixed(0)} meets ${bi}:${(j * b.ds).toFixed(0)}, ${Math.abs(y - Y).toFixed(1)} m apart`); } }));
  for (const p of T.allPaths) for (let i = 0; i < p.n; i++) { steep = Math.max(steep, Math.abs(p.Y[i + 1] - p.Y[i]) / p.ds); assert.ok(p.WL[i] >= 2.4 && p.WL[i] <= 20 && p.WR[i] >= 2.4 && p.WR[i] <= 20, `${p.WL[i]} wide`); }
  say('headroom', near === 99 ? 'never crosses' : near.toFixed(1), 'steepest', (steep * 100).toFixed(1), '%'); assert.ok(steep < 0.1, `${steep}`);
  let lo = 99, hi = -99; for (const y of T.main.Y) { lo = Math.min(lo, y); hi = Math.max(hi, y); } say('height', (hi - lo).toFixed(1)); assert.ok(hi - lo >= want.tall, `${hi - lo} m from top to bottom`);
  for (const k of T.POLICE_POSTS.concat(T.GANTRIES.map((g) => g[0]))) assert.ok((k.s ?? k) >= 0 && (k.s ?? k) < T.LAP_LENGTH);
});
check('the ways out lead to the maps they should: they leave and join the road, go under ground, and are shut in a race', () => {
  assert.deepEqual(T.EXITS.map((e) => e.to).sort(), WAYS[id]); const q = {}, all = T.links.flatMap((l) => [[l.out, l.out.s], [l.in, l.in.s]]), edge = (e, s) => T.lookup(T.main, e.o < 0 ? T.main.WL : T.main.WR, s);
  for (const e of T.EXITS) { assert.ok(!T.inWater(e.out.x, e.out.z) && !T.inWater(e.in.x, e.in.z), `${e.id} opens in the water`); }
  for (const l of T.links) { T.place(T.main, l.out.s, l.out.o, q); assert.ok(Math.hypot(q.x - l.out.path.X[0], q.z - l.out.path.Z[0]) < 0.2); const p = l.in.path; T.place(T.main, l.in.s, l.in.o, q); assert.ok(Math.hypot(q.x - p.X[p.n], q.z - p.Z[p.n]) < 0.2); assert.ok(Math.abs(Math.sin(p.H[p.n] - q.h)) < 0.02 && Math.cos(p.H[p.n] - q.h) > 0); }
  for (const [a, s] of all) { const p = a.path; assert.ok(p.L > 1200 && p.L < 2000, `${p.id} is ${p.L} m`); for (let i = 0; i < p.n; i++) assert.ok(Math.abs(p.Y[i + 1] - p.Y[i]) / p.ds < 0.1, `steep at ${i * p.ds}`); assert.ok(edge(a, s) < Math.abs(a.o) - a.w + 2, `${p.id} is open in a race`); }
  T.openLinks(true); for (const l of T.links) for (const e of [l.out, l.in]) assert.ok(edge(e, e.s) > Math.abs(e.o) + e.w - 0.3, `${l.id}: the lap does not open for its slip road`); T.openLinks(false);
  for (const t of T.TURNS) assert.ok(t.r >= 7, `${t.id} is too narrow to turn in`);
});
check('the tunnel at the end of a way out is the one at the start of the way in on the other map, metre for metre', () => {
  for (const l of T.links) { const N = T.getMap(l.to), back = N.links.find((k) => k.to === id), a = l.out.path, b = back.in.path; assert.equal(l.road, back.road); assert.ok(Math.abs((a.tube[1] - a.tube[0]) - (b.tube[1] - b.tube[0])) < 1e-6 && Math.abs((a.tube[0] / BEAT) % 1) < 1e-6 && Math.abs(a.ds - b.ds) < 1e-9, 'the walls would jump');
    for (let u = 0; u < b.tube[1]; u += 4) { const p = T.sample(a, a.tube[0] + u, {}), q = T.sample(b, u, {}); assert.ok(Math.abs(p.k - q.k) < 1e-3 && Math.abs(p.wl - q.wl) < 1e-6 && (u < 60 || u > 780 || Math.abs(p.g - q.g) < 1e-6), `${l.id} differs at ${u}`); }
    for (const u of [HOLD.from, HOLD.to]) for (const end of [0, b.tube[1]]) { const p = T.sample(b, u, {}), q = T.sample(b, end, {}); let far = 0; const n = 40; for (let i = 1; i < n; i++) { const s = u + ((end - u) * i) / n, m = T.sample(b, s, {}), x = p.x + ((q.x - p.x) * i) / n - m.x, z = p.z + ((q.z - p.z) * i) / n - m.z; far = Math.max(far, Math.abs(x * Math.cos(m.h) + z * Math.sin(m.h))); } assert.ok(far > 9, `you can see the end of the tunnel from ${u}`); } }
});
check('a map turned round is the same ground: every point keeps its place, and left is right', () => {
  const R = T.useMap(id, true); assert.ok(T.flipped); const a = {}, b = {};
  M.paths.forEach((p, pi) => { const q = R.paths[pi]; for (let s = 1; s < p.L; s += 9.7) for (const x of [-3, 0, 4]) { T.place(p, s, x, a); T.place(q, q.L - s, -x, b); assert.ok(Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z) < 0.01 && Math.abs(Math.cos(a.h - b.h) + 1) < 1e-6 && Math.abs(a.k + b.k) < 1e-9 && Math.abs(a.wl - b.wr) + Math.abs(a.gr - b.gl) + Math.abs(a.bl - b.br) < 1e-9, `${p.id} at ${s}`); } });
  for (let s = 3; s < M.LAP_LENGTH; s += 31) { const l = T.lineAt(M.LAP_LENGTH - s); T.useMap(id); assert.ok(Math.abs(T.lineAt(s) + l) < 0.02); T.useMap(id, true); }
  M.ways.forEach((w, i) => { const r = R.ways[i]; assert.equal(r.side, -w.side); if (r.s0 === r.s0) { T.place(R.main, r.s0, r.o0, a); T.sample(r.path, 0, b); assert.ok(Math.hypot(a.x - b.x, a.z - b.z) < 0.3, `${w.id} leaves somewhere else`); } }); T.useMap(id); assert.ok(!T.flipped);
});
if (T.SCENE?.tower) check('the landmarks have their ground: no road through the Tower, the railway crosses only where it says it does, streets stay dry', () => {
  const { tower, train, bridge, canal, lot, ring, decks } = T.SCENE, seg = (x, z, [ax, az], [bx, bz]) => { const dx = bx - ax, dz = bz - az, t = clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz), 0, 1); return Math.hypot(x - ax - dx * t, z - az - dz * t); };
  let feet = 999; T.allPaths.forEach((p, pi) => { for (let i = 0; i <= p.n; i += 3) { const x = p.X[i], z = p.Z[i], w = Math.max(p.WL[i], p.WR[i]), s = i * p.ds;
    feet = Math.min(feet, Math.hypot(x - tower.x, z - tower.z) - w);
    for (let k = 1; k < train.path.length; k++) if (seg(x, z, train.path[k - 1], train.path[k]) < w + train.half + 1) assert.ok(train.over.some((o) => o.p === pi && Math.abs(o.s - s) < 30) || p.Y[i] > train.y + 6 || p.Y[i] < -7, /* deep in the tunnel */ `the railway runs into ${pi}:${s.toFixed(0)}`);
    if (p.Y[i] < (pi > T.branches.length ? 3 : 6) && p.Y[i] > -3 && !['port', 'link'].includes(p.closed && p.pieces.find((q) => q.s1 >= s).id)) for (const o of [-p.WL[i], p.WR[i]]) assert.ok(!T.inWater(x + Math.cos(p.H[i]) * o, z + Math.sin(p.H[i]) * o), `${pi}:${s.toFixed(0)} is in the water`); } });
  say('the nearest road passes', feet.toFixed(0), 'm from the middle of the Tower'); assert.ok(feet > tower.base + 6, `${feet}`);
  for (const t of bridge.towers) assert.ok(T.inWater(t.x, t.z), 'the bridge towers stand in the bay'); assert.ok(lot.bays.length > 800); assert.ok(T.inWater(canal.water.x, canal.water.z)); assert.ok(ring.over.under > 9, 'the ring clears the avenue'); assert.ok(decks.upper.top.y - decks.lower.low.y > 15);
});
if (id === 'tokyo') check('Tokyo is the right way round: every district lies in its true direction, and traffic keeps left', () => {
  const at = (p, f = 0.5) => T.sample(T.main, T.map.at[p].s0 + (T.map.at[p].s1 - T.map.at[p].s0) * f, {}), go = (a, b) => (Math.atan2(b.x - a.x, a.z - b.z) / Math.PI * 180 + 360) % 360, P = { shibuya: T.SCENE.crossing, omote: at('trees'), shinjuku: at('hairpin'), tower: T.SCENE.tower, ginza: at('ginza'), akiba: at('akiba2'), bridge: at('bridge'), daikoku: at('lotrow') };
  // compass bearings between the real places, worked out from their coordinates
  for (const [a, b, real, room] of [['tower', 'shibuya', 271, 10], ['tower', 'shinjuku', 316, 15], ['tower', 'ginza', 51, 10], ['tower', 'akiba', 28, 10], ['tower', 'daikoku', 195, 15], ['tower', 'bridge', 147, 45], ['shibuya', 'omote', 35, 25], ['shibuya', 'shinjuku', 2, 30], ['ginza', 'akiba', 11, 20]]) { const q = go(P[a], P[b]), e = ((q - real + 540) % 360) - 180; assert.ok(Math.abs(e) <= room, `${b} lies at ${q.toFixed(0)} from ${a}, really at ${real}`); }
  const h = (q) => ((q.h / Math.PI * 180) % 360 + 360) % 360; assert.ok(Math.abs(h(at('avenue')) - 90) < 1 && Math.abs(T.SCENE.tower.z - at('avenue').z) < 2, 'the avenue points at the Tower'); assert.ok(T.inWater(P.tower.x, P.tower.z + 330) && !T.inWater(P.shinjuku.x, P.shinjuku.z - 200), 'the sea lies south');
  const ring = T.SCENE.lot.spirals[0]; assert.ok(['lot1', 'lotrow'].every((k) => Math.hypot(at(k).x - ring.x, at(k).z - ring.z) < ring.r), 'the parking area lies inside its ring of ramps'); assert.ok(T.branches.filter((b) => b.side < 0 && !b.back).length === 4 && T.links.every((l) => l.out.o < 0 && l.in.o < 0), 'the ways out are on the left');
  let seen = 0; const r = play({ config: { mode: 'race' }, max: 60, each: (S) => { for (const c of S.cars) if (!c.hit && T.DISTRICTS[T.districtAt(T.main, c.d)].slow) { seen++; assert.ok(c.x < 0.6, `a ${c.kind} at ${c.x.toFixed(1)} in the street`); } } }); assert.ok(r && seen > 100, `${seen}`);
});
check('the autopilot behind the home page has the road to itself', () => {
  const sim = createSim({ mode: 'attract', config: {} }); let most = 0, off = -99;
  for (let t = 0; t < 120; t += STEP) { sim.step(STEP); most = Math.max(most, sim.S.cars.length); const q = T.sample(T.main, sim.S.d, {}); off = Math.max(off, Math.abs(sim.S.x) - q.wl); }
  assert.equal(most, 0); assert.ok(off < -1, `and keeps its whole body on it, ${off.toFixed(2)}`);
});

const lap = trial(EXPERT);

check('a clean lap takes as long as the map says it should, and skill is worth having', () => {
  const keys = trial(KEYS), slow = trial(NOVICE); say('laps', [lap, keys, slow].map((r) => r.end.time.toFixed(1)).join(' / '));
  assert.equal(lap.end.reason, 'finish'); assert.ok(lap.end.time > want.lap[0] && lap.end.time < want.lap[1], `${lap.end.time}`); assert.ok(keys.end.time > lap.end.time + 5 && slow.end.time > keys.end.time + 10);
  assert.equal(lap.ev.split, 4); const s = lap.end.splits[0]; assert.equal(s.length, 4); assert.ok(s[0] < s[1] && s[1] < s[2] && Math.abs(s[3] - lap.end.time) < 0.05); assert.ok(lap.end.rec.length > 200, 'ghost recorded');
});
check('novice, keyboard and expert hands all get every vehicle round with no help, in that order', () => {
  for (const car of ['yoru', 'bike']) { const t = [EXPERT, KEYS, NOVICE].map((o) => trial(o, { car })); say(car, t.map((r) => `${r.end?.time.toFixed(1)} s, ${r.S.hits} hard knocks`).join(' / ')); t.forEach((r) => assert.equal(r.end?.reason, 'finish')); /* keys at least 2 s behind the expert, was 4: a slide let go of now ends by itself, and the coupe on keys went from 135 to 125 s round Suzuka while the expert stayed at 122 */ assert.ok(t[1].end.time > t[0].end.time + 2 && t[2].end.time > t[1].end.time + 8 && t[2].end.time < want.lap[1] * 1.47); assert.ok(t[0].S.hits <= 2); }
  // on normal, with the police about. These hands never look at them, so now and then a race is spoiled; the car alone must then be good enough
  const spoiled = [], race = (car, seed, police) => { const r = play({ config: { mode: 'race', difficulty: 'street', car, police }, hands: driver(KEYS), seed, max: 800 }), off = r.end?.reason === 'finish' ? r.end.time - r.end.standings[0].home : Infinity; say('race on keys', car, police ? '' : 'no police', r.end?.reason, `P${r.end?.pos}`, r.end?.time.toFixed(0), `${off.toFixed(1)} s off the front`); return { r, off }; };
  for (const car of Object.keys(CARS)) for (const seed of [2, 5]) { let { r, off } = race(car, seed, true); if (r.ev.boxed && off > 20) { spoiled.push(car); ({ r, off } = race(car, seed, false)); } assert.equal(r.end?.reason, 'finish'); assert.ok(off < 20, `${car} ${seed}: out of the race`); }
  assert.ok(spoiled.length <= 3, `the police spoil too many normal races: ${spoiled}`);
  const novice = play({ config: { mode: 'race', difficulty: 'chill' }, hands: driver(NOVICE), seed: 2, max: 900 }).end; say('novice on easy', `P${novice.pos}`, novice.standings.map((r) => `${r.name} ${r.home.toFixed(0)}`).join('  ')); assert.equal(novice.reason, 'finish'); assert.ok(novice.time - novice.standings[0].home < 15, 'a novice on easy is still in the race');
});
check('same seed, same hands, same lap', () => { const r = trial(EXPERT); assert.equal(r.end.time, lap.end.time); assert.equal(r.S.x, lap.S.x); });
check('your ghost drives your lap again', () => {
  const sim = createSim({ mode: 'play', seed: 1, config: { mode: 'trial' }, onEvent() {} }); sim.setGhost(lap.end.rec); assert.ok(sim.hasGhost());
  const at = (t) => { const p = sim.ghostPose(t, {}); return p && T.wrap(p.pi ? T.branches[p.pi - 1].s0 + p.s : p.s); }; const a = at(20), b = at(40), c = at(80); assert.ok(a > 300 && b > a && c > b && c < T.LAP_LENGTH, `${a} ${b} ${c}`);
});
check('a two lap race runs to the flag on every difficulty, and normal is a race', () => {
  const at = {}; for (const difficulty of Object.keys(DIFFICULTY)) { const r = play({ config: { mode: 'race', difficulty }, hands: driver(EXPERT), seed: 2 }); at[difficulty] = r; assert.ok(r.end, `${difficulty} never ended`); say(difficulty, r.end.reason, `P${r.end.pos}`, r.end.time.toFixed(0), `files ${r.end.files}`, `car ${r.S.hp.toFixed(2)}`); }
  if (want.circuit) for (const [k, r] of Object.entries(at)) { assert.equal(r.end.reason, 'finish', k); assert.equal(r.end.standings.length, 4); assert.ok(r.end.standings.every((q) => q.home > 200 && q.home < 400), `${k}: somebody never came home`); say(k, r.end.standings.map((q) => `${q.name} ${q.home.toFixed(0)}`).join('  ')); }
  const e = at.chill.end; assert.equal(e.reason, 'finish'); assert.equal(e.pos, 1); assert.equal(e.laps.length, 2); assert.equal(e.splits.length, 2); assert.equal(e.standings.length, 4); assert.ok(e.standings[0].you);
  const gap = Math.max(...at.street.S.rivals.map((r) => r.d)) - at.street.S.d; assert.ok(gap > -1200, `rivals ${gap} behind on normal`);
  const keys = play({ config: { mode: 'race', difficulty: 'street' }, hands: driver(KEYS), seed: 1 }); assert.equal(keys.end.reason, 'finish', 'an ordinary driver should reach the flag on normal');
});
check('files open once each, and stay found', () => {
  const seen = []; const r = play({ config: { mode: 'race', difficulty: 'chill' }, hands: driver({ cut: !want.circuit, pace: 0.9 }) }); for (const e of r.all) if (e.type === 'casefile') { assert.ok(!seen.includes(e.idx)); seen.push(e.idx); } assert.ok(seen.length >= 1); assert.deepEqual([...r.end.found].sort(), [...seen].sort());
  const sim = createSim({ mode: 'play', seed: 3, config: { mode: 'free' }, onEvent: (e) => { if (e.type === 'complete') sim.done = e; } }); for (let i = 0; i < 800; i++) sim.step(STEP);
  T.FILE_SPOTS.forEach((f, i) => { if (f.p) { const b = T.branches[f.p - 1]; sim.S.pi = f.p; sim.S.bs = f.s - 1; sim.S.d = b.s0 + 5; } else { sim.S.pi = 0; sim.S.d = f.s - 1; } sim.S.x = f.x; sim.S.B.V = 30; for (let q = 0; q < 12; q++) sim.step(STEP); assert.ok(sim.S.found.includes(i), `file ${i} cannot be picked up`); });
  assert.equal(sim.done?.reason, 'files');
});
check('the walls hold: nobody leaves the road, and hitting one never stops you dead', () => {
  let s = 11; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647); let i = 0, out = 0;
  play({ config: { mode: 'free' }, max: 150, hands: (inp) => { if (i++ % 40 === 0) { inp.left = r() > 0.6; inp.right = r() > 0.6; inp.up = r() > 0.15; inp.hand = r() > 0.8; inp.boost = r() > 0.6; } }, each: (S) => { const w = T.sample(T.paths[S.pi], S.pi ? S.bs : S.d, {}); if (S.x > w.wr + (w.gr || 0) + 1.2 || S.x < -w.wl - (w.gl || 0) - 1.2) out++; for (const v of [S.d, S.x, S.B.V, S.B.phi]) assert.ok(Number.isFinite(v)); } }); assert.equal(out, 0);
});
check('wrecked, busted and parked are all real endings', () => {
  const hurt = play({ config: { mode: 'race', difficulty: 'redline', police: false }, max: 300, hands: (inp, S) => { inp.up = true; if (S.count <= 0) S.hp = Math.min(S.hp, 0.004); } }); assert.equal(hurt.end?.reason, 'wreck'); assert.equal(hurt.end.type, 'over');
  if (want.circuit) { const calm = play({ config: { mode: 'race' }, max: 200, seed: 4 }); assert.ok(!calm.ev.police && !calm.S.cops.length && !calm.S.cars.length, 'police or traffic on a race track'); } else {
  let sat = false; const caught = play({ config: { mode: 'race' }, max: 300, seed: 4, hands: (inp, S, sim) => { if (S.cops.length) sat = true; if (sat) { inp.up = false; inp.down = S.B.V > 1; inp.left = inp.right = false; inp.axis = inp.throttle = inp.brake = 0; inp.boost = false; } else driver()(inp, S, sim); }, each: (S) => { const [from, to] = want.trap || [700, 990]; if (!sat && S.d > from && S.d < to) S.B.V = Math.max(S.B.V, 58); } });
  assert.ok(caught.ev.police >= 1, 'no police'); assert.equal(caught.end?.reason, 'busted');
  }
  const p = play({ config: { mode: 'free' }, max: 12, hands: (inp, S, sim) => { inp.up = true; if (S.raceT > 4) sim.park(); } }); assert.equal(p.end.reason, 'park');
});
check('zen drives itself if you only hold the throttle, and neither zen nor a free run ever punishes', () => {
  for (const car of Object.keys(CARS)) { const r = play({ config: { mode: 'zen', car }, max: 420, hands: (inp) => { inp.up = true; } }); say('zen', car, r.end?.time.toFixed(0), JSON.stringify(r.ev)); assert.equal(r.end?.reason, 'finish'); assert.equal(r.S.hp, 1); assert.ok((r.ev.wall || 0) <= 2, `${r.ev.wall} walls`); assert.equal(r.S.rivals.length, 0); }
  const r = play({ config: { mode: 'free' }, max: 60, hands: driver(KEYS) }); assert.equal(r.S.hp, 1); assert.ok(!r.ev.over); assert.equal(r.S.rivals.length, 0);
});
check('light steering help lets a thumb get round: the assist never drives for you, and never fights you', () => {
  // an unskilled thumb: brakes late, steers roughly towards the middle of the road, a quarter of a second behind
  const thumb = () => { const h = driver({ delay: 0.25, pace: 0.8 }); return (inp, S, sim) => { h(inp, S, sim); inp.axis = Math.round(inp.axis * 3) / 3; }; };
  const on = play({ config: { mode: 'trial', assist: true }, hands: thumb(), max: 300 }), off = play({ config: { mode: 'trial', assist: false }, hands: thumb(), max: 300 }); say('thumb', `help on ${on.end?.time.toFixed(1)} s, ${on.ev.wall || 0} walls; off ${off.end?.time.toFixed(1)} s, ${off.ev.wall || 0} walls`);
  assert.equal(on.end?.reason, 'finish'); assert.ok((on.ev.wall || 0) <= (off.ev.wall || 0)); let onWall = 0, gone = 0, far = 0; play({ config: { mode: 'trial' }, hands: driver(KEYS), max: 40, each: (S) => { far = S.d; } }); play({ config: { mode: 'trial', assist: true }, hands: (i) => { i.up = true; }, max: 40, each: (S) => { if (S.B.rub > 0.25) onWall += STEP; gone = S.d; } }); say('hands off, on the walls for', onWall.toFixed(0), 's of 40,', gone.toFixed(0), 'm against', far.toFixed(0)); assert.ok(onWall > 6 || gone < far * 0.87, 'light help must not be an autopilot'); // a wall takes your speed now, so how far you get says it too
});
check('the street layer: slides chain into points, a clean finish banks them, a hit loses them', () => {
  const slide = (crash) => { const all = []; const sim = createSim({ mode: 'play', seed: 1, config: { mode: 'trial', car: 'yoru' }, onEvent: (e) => all.push(e) }), S = sim.S; S.boost = 0; let t = 0; for (; t < 5; t += STEP) { const b = S.B; S.d = 60; S.x = 0; if (t < 2.4) { sim.input.hand = t < 0.25; sim.input.up = true; sim.input.axis = t < 0.25 ? 1 : clamp((0.75 - b.beta) * 3, -1, 1); b.V = Math.max(b.V, 26); b.phi = clamp(b.phi, -0.3, 0.3); } else { sim.input.axis = -clamp(b.beta * 2.4, -1, 1); if (crash && t < 2.5) { const w = T.sample(T.main, 60, {}); S.x = w.wr + w.gr + 1; b.phi = 0.6; } } sim.step(STEP); } return { S, all, of: (k) => all.filter((e) => e.type === k) }; };
  const good = slide(false), bad = slide(true); const e = good.of('chain')[0]; say('chain', JSON.stringify(e), 'tank', good.S.boost.toFixed(2)); assert.ok(e && e.pts >= 300 && e.mult >= 2 && good.S.score === e.pts); assert.ok(good.S.boost > 0.15, 'sliding fills the tank'); assert.equal(bad.of('chain-lost').length, 1); assert.equal(bad.S.score, 0);
});
check('sitting in a slipstream pulls you along', () => { const run = (draft) => { const b = rolling(CARS.wedge, 62); for (let t = 0; t < 4; t += STEP) stepBody(b, press({ throttle: 1 }), env({ draft }), STEP, {}); return b.V; }; say('slipstream, 4 s', `+${((run(1) - run(0)) * 3.6).toFixed(0)} km/h`); assert.ok(run(1) > run(0) + 1.5); });
check('a well timed start beats a held throttle', () => {
  const go = (f) => { const r = play({ config: { mode: 'race' }, max: 6, hands: f }); return [r.S.d, r.all.find((e) => e.type === 'go'), r.S.launch]; };
  const [held] = go((i) => { i.up = true; }); let best = [-1e9]; for (let w = 0.05; w < 1; w += 0.05) { const a = go((i, S) => { i.up = S.count < w; }); if (a[0] > best[0]) best = a; } say('start', held.toFixed(1), best[0].toFixed(1), best[1].launch); assert.ok(best[1].launch); assert.ok(best[0] > held + 2 && best[0] < held + 12);
  // the hint says 'as the lights turn green', so a press just after green has to pay too, and holding on from before must not
  const late = go((i, S) => { i.up = S.count <= 0 && S.raceT >= 0.08; }), slow = go((i, S) => { i.up = S.raceT >= 0.6; }); say('late', late[0].toFixed(1), late[2], slow[0].toFixed(1), slow[2]); assert.equal(late[2], 'perfect'); assert.ok(late[0] > held + 2); assert.equal(slow[2], ''); assert.equal(go((i) => { i.up = true; })[2], '');
  // and so does one a moment before it: nobody's thumb is exact to a frame, and green must not be a trap between 'perfect' and 'good'
  for (const w of [0.02, 0.05, 0.08, 0.11, 0.14]) { const e = go((i, S) => { i.up = S.count < w; }); assert.equal(e[2], 'perfect', `${w * 1000} ms early`); assert.equal(e[1].fault, ''); assert.ok(e[0] > held + 2); }
  const soft = go((i, S) => { i.throttle = S.count < 1 ? 0.55 : 0; }), let_go = go((i, S) => { i.up = S.count > 0.5 && S.count < 0.8 || S.count < 0.004; }); say('half a pedal', soft[1].fault || soft[2], '| let go', let_go[1].fault || let_go[2]);
});
check('a time trial starts rolling: the clock waits for the line, and nobody meets a wall on the way', () => {
  for (const hands of [(i) => { i.up = true; }, () => {}, driver(EXPERT), driver(KEYS)]) { let at = -1, t = 0; const r = play({ config: { mode: 'trial' }, max: 4, hands, each: (S) => { t += STEP; if (S.roll) { assert.equal(S.raceT, 0); assert.equal(S.rec.length, 0); } else if (at < 0) at = t; } }); say('rolling', at.toFixed(2), 's to the line'); assert.ok(at > 1.2 && at < 2.6, `${at}`); assert.ok(!r.all.some((e) => e.type === 'wall' && r.S.raceT < 0.1)); assert.equal(r.ev.go, 1); }
  const tap = play({ config: { mode: 'trial' }, max: 4, hands: (i, S) => { i.up = S.raceT > 0.05; } }); assert.ok(!tap.ev.launch, 'no standing start, no launch bonus');
});
check('the table gives everyone a time, in order, and a race lap leaves a ghost', () => {
  const { end } = play({ config: { mode: 'race', difficulty: 'chill' }, hands: driver(EXPERT), seed: 2 }), t = end.standings; say('table', t.map((r) => `${r.name} ${r.home.toFixed(1)}`).join('  '));
  assert.ok(t.every((r) => r.home > 0), 'a rival has no time'); for (let i = 1; i < t.length; i++) assert.ok(t[i].home >= t[i - 1].home); assert.ok(end.rec.length > 200); const sim = createSim({ mode: 'play', seed: 1, config: { mode: 'trial' } }); sim.setGhost(end.rec); const p = sim.ghostPose(10, {}); assert.ok(p.s > 200 && p.s < 900, `${p.s}`);
});
check('a ghost is saved under the same name it is looked for, and lasts exactly one lap', () => {
  const shell = readFileSync(new URL('../src/game/Shell.jsx', import.meta.url), 'utf8'), keys = shell.match(/key(?:Of|For)\('ghost[^']*'/g); assert.ok(keys.length >= 2 && new Set(keys).size === 1, `${keys}`); assert.ok(!/['`]rl:(lap|ghost|race)\b/.test(shell), 'a save that does not know its map');
  const k = keyOf('ghost2', { map: id, car: 'wedge' }); assert.equal(k, id === 'kite' ? 'rl:ghost2@2:wedge' : `rl:ghost2@2:${id}:wedge`, 'every map its own, and none of them a save from before the real figures');
  const sim = createSim({ mode: 'play', seed: 1, config: { mode: 'race' } }); sim.setGhost(lap.end.rec); assert.ok(sim.ghostPose(lap.end.time - 0.5, {})); assert.equal(sim.ghostPose(lap.end.time + 0.5, {}), null);
});
if (want.cuts) check('each shortcut is worth taking on its own', () => { for (const pace of [0.8, 0.9, 0.95]) { const plain = play({ hands: driver({ pace }), config: { mode: 'trial' } }).end.time; for (const b of T.branches) if (!b.back) { const r = play({ hands: driver({ pace, cut: b.id }), config: { mode: 'trial' } }); say(b.name, pace, (plain - r.end.time).toFixed(2)); const next = T.branches.some((o) => o.side === b.side && o.s0 > b.s1 && o.s0 - b.s1 < 250); /* CAT STREET lets you out on the side where the next alley begins, two hundred metres on: some hands are still over there */ assert.ok(r.ev.fork === 1 || (next && r.ev.fork === 2), `${b.name}: ${r.ev.fork}`); assert.ok(r.end.time < plain - 0.6, `${b.name} at ${pace} saves ${plain - r.end.time}`); } } });
if (want.cuts) check('the shortcuts can all be driven end to end, and knowing them pays', () => { const r = play({ hands: driver({ cut: true, pace: 0.9 }), config: { mode: 'trial' } }), plain = play({ hands: driver({ pace: 0.9 }), config: { mode: 'trial' } }); assert.ok(r.ev.fork >= want.cuts - 1 && r.ev.rejoin === r.ev.fork, JSON.stringify(r.ev)); assert.equal(r.end?.reason, 'finish'); say('lap with shortcuts', r.end.time.toFixed(1), 'without', plain.end.time.toFixed(1)); assert.ok(r.end.time < plain.end.time - 0.6); });
if (id === 'suzuka') {
  check('Suzuka is a figure of eight, every bend in its place and turning the right way', () => {
    // side: R or L. radius and angle as published or measured off the outline, with room for how a bend is cut in two
    const bends = [['Turn 1', 1], ['Turn 2', 1], ['S curves', -1], ['S curves, second', 1], ['S curves, third', -1], ['S curves, last', 1], ['Turn 7, the climb', -1], ['Degner 1', 1], ['Degner 2', 1], ['Turn 10', 1], ['Hairpin', -1], ['The long right', 1], ['Spoon', -1], ['Spoon, second half', -1], ['130R', -1], ['Last chicane', 1], ['Last chicane, left', -1], ['Last corner', 1]];
    assert.deepEqual(T.corners.map((c) => [c.name, c.dir]), bends); for (let i = 1; i < T.corners.length; i++) assert.ok(T.corners[i].s > T.corners[i - 1].s);
    let turn = 0; for (let s = 0; s < T.LAP_LENGTH; s += 1) turn += T.curvature(T.main, s); assert.ok(Math.abs(turn) < 0.05, `a figure of eight turns by nothing in all, this by ${turn}`);
    const X = T.SCENE.cross, y = (s) => T.sample(T.main, s, {}).y, at = Object.fromEntries(T.corners.map((c) => [c.name, c])); assert.ok(X.y1 - X.y0 > 6, `${X.y1 - X.y0} m under the bridge`);
    assert.ok(X.under > at['Degner 2'].end && X.under < at['Turn 10'].s, 'under it after the second Degner'); assert.ok(X.over > at['Spoon, second half'].end && X.over < at['130R'].s, 'over it before 130R');
    assert.ok(y(T.LAP_LENGTH - 60) - y(560) > 8, 'downhill past the pits'); assert.ok(y(at['Turn 7, the climb'].end) - y(at['Turn 2'].end) > 18, 'uphill through the S curves'); const all = Array.from(T.main.Y); assert.ok(Math.max(...all) - Math.min(...all) > 38 && Math.max(...all) - Math.min(...all) < 43);
  });
  check('grass slows you, gravel more, and neither ever keeps you', () => {
    const run = (s, x, V = 50, t = 1) => { const sim = createSim({ mode: 'play', seed: 1, config: { mode: 'free' } }); while (sim.S.count > 0) sim.step(STEP); const S = sim.S; S.d = s; S.x = x; S.B.V = V; S.B.phi = 0; sim.input.up = true; for (let q = 0; q < t; q += STEP) { S.d = s; S.x = x; S.B.phi = 0; sim.step(STEP); } return S; };
    const o = T.sample(T.main, 300, {}), road = run(300, 0), grass = run(300, -(o.wl + o.gl * 0.7)); assert.equal(road.off, 0); assert.equal(grass.off, 1); assert.ok(!grass.sand);
    const i = T.main.SL.findIndex((v, q) => v > 0.5 && T.main.GL[q] > 5), g = T.sample(T.main, i * T.main.ds, {}), sand = run(i * T.main.ds, -(g.wl + g.gl * 0.7)); assert.ok(sand.sand); say('after a second from 180 km/h', [road, grass, sand].map((S) => (S.B.V * 3.6).toFixed(0)).join(' / '));
    assert.ok(grass.B.V < road.B.V - 4, `${grass.B.V}`); assert.ok(sand.B.V < grass.B.V - 6, `${sand.B.V}`); assert.ok(run(i * T.main.ds, -(g.wl + g.gl * 0.7), 1, 6).B.V > 5, 'stuck in the gravel');
  });
}
check('the demo driver behind the home page never stops or hits a wall', () => { const r = play({ mode: 'attract', max: 130, hands() {} }); assert.ok(r.S.d > (want.demo || 3900)); assert.ok(!r.ev.wall && !r.ev.over && !r.ev.hit, JSON.stringify(r.ev)); });
check('rain is slower', () => { const wet = trial(EXPERT, { weather: 'rain' }); say('rain', wet.end.time.toFixed(1)); assert.ok(wet.end.time > lap.end.time + 1); });
}

// ---------------------------------------------------------------- words
check('every line is short, finished, and free of dashes', () => {
  const words = [...Object.values(STORY).flat(), ...Object.values(ENDS).flatMap((e) => Object.values(e).flat()), ...Object.values(GOAL), ...ROUTES.flatMap((r) => [r.name, r.line]), ...HOW.flatMap((h) => [h.text, h.touch]), ...Object.values(CARS).flatMap((c) => [c.name, c.kind, c.blurb]), ...Object.values(MODES).map((m) => m.blurb), ...LIVERIES.map((l) => l.name), ...[TIMES, WEATHER].flatMap((o) => Object.values(o).map((x) => x.name))];
  for (const w of words) { assert.equal(typeof w, 'string'); assert.ok(!/[\u2013\u2014]/.test(w), w); assert.ok(w.length < 110, w); assert.ok(!/undefined|TODO/.test(w)); }
  for (const f of ['Shell.jsx', 'Races.jsx', 'Roam.jsx', 'story.js', 'config.js']) assert.ok(!/[\u2013\u2014]/.test(readFileSync(new URL(`../src/game/${f}`, import.meta.url), 'utf8')), `a long dash in ${f}`);
  assert.equal(HOW.length, 4);
});
console.log(`\nREDLINE: ${n} checks passed${failed ? `, ${failed} FAILED` : ''}`); if (failed) process.exit(1);
