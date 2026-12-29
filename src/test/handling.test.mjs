// How the cars feel, in numbers: the slide grows with the throttle, YORU 90 is the drift car, nobody else holds the wheel, and keys, pad and thumb are
// the same car. The hands here see a tenth of a second late and touch only what a player can. Run: node test/handling.test.mjs (VERBOSE=1 for the numbers)
import assert from 'node:assert/strict';
import { freshBody, stepBody, gearTop, gearsOf, DT } from '../src/game/physics.js';
import { CARS } from '../src/game/config.js';

const DEG = 180 / Math.PI, FOUR = Object.keys(CARS).filter((k) => !CARS[k].bike), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), kmh = (v) => v / 3.6;
let n = 0, failed = 0; const say = (...a) => process.env.VERBOSE && console.log('   ', ...a);
const check = (name, f) => { try { f(); n++; console.log('ok', name); } catch (e) { failed++; console.log('FAILED', name, '\n   ', e.message); } };
const env = (o = {}) => ({ grip: 1, brake: 1, k: 0, x: 0, cam: 0, slope: 0, draft: 0, boost: 0, canBoost: true, assist: 0, help: 0, top: 1, locked: false, ...o });
const press = (o) => ({ steer: 0, throttle: 0, brake: 0, hand: false, boost: false, ...o });
const roll = (car, V) => { const b = freshBody(car); b.V = V; b.throttle = 0.5; b.temp = 0.7; while (b.gear < gearsOf(car) && V > gearTop(car, b.gear) * 0.95) b.gear++; return b; };
const run = (b, secs, hands, each) => { for (let t = 0; t < secs; t += DT) { stepBody(b, press(hands(t, b)), env(), DT, {}); each?.(b, t); } return b; };
/** arrow keys and gas, one decision every 58 ms on what was to be seen 120 ms ago: keep the tail between lo and hi degrees for ten seconds */
function hold(car, v, lo, hi) {
  const b = roll(car, v), past = []; let st = 1, gas = false, i = 0, sum = 0, in_ = 0, m = 0, spun = false;
  for (let t = 0; t < 10; t += DT, i++) {
    past.push([b.beta, b.r - b.lat / Math.max(8, b.V), b.V]); const [be, turn, V] = past[Math.max(0, past.length - 15)], p = (be + turn * 0.16) * DEG;
    if (i % 7 === 0) { st = t < 0.4 ? 1 : p < lo ? 1 : p > hi ? -1 : 0; gas = t > 0.4 && p < hi + 16 && V < v * 1.12; }
    stepBody(b, press({ steer: st, throttle: gas ? 1 : 0, hand: t < 0.35 }), env(), DT, {}); if (Math.abs(b.beta) > 1.5) spun = true;
    if (t > 2) { const q = b.beta * DEG; m++; sum += q; if (q > 25 && q < 60) in_++; }
  }
  return { avg: sum / m, share: in_ / m, spun };
}

check('YORU 90 is held sideways on the arrow keys from 57 to 144 km/h: between 25 and 60 degrees nine tenths of the time', () => {
  for (const v of [57, 72, 100, 144]) { const h = hold(CARS.yoru, kmh(v), 36, 48); say(v, `${h.avg.toFixed(0)} degrees, ${(h.share * 100).toFixed(0)}%`); assert.ok(!h.spun && h.share >= 0.9, `${v} km/h: ${(h.share * 100).toFixed(0)}%${h.spun ? ', spun' : ''}`); }
});
check('asked for more it gives 55 degrees and does not spin, and nobody else in the garage comes within 12 of it', () => {
  for (const v of [57, 72, 100]) { const all = Object.fromEntries(FOUR.map((k) => [k, hold(CARS[k], kmh(v), 60, 70)])), y = all.yoru; say(v, FOUR.map((k) => `${k} ${all[k].avg.toFixed(0)}${all[k].spun ? ' spun' : ''}`).join(', ')); assert.ok(!y.spun && y.avg >= 55, `${v}: ${y.avg}`); for (const k of FOUR) if (k !== 'yoru') assert.ok(all[k].spun || all[k].avg <= y.avg - 12, `${v}: ${k} ${all[k].avg}`); }
});
check('the slide is a dial, not a switch: more gas is more angle, a little at a time', () => {
  for (const v of [54, 79, 108]) {
    const at = []; for (let th = 0.4; th <= 1.001; th += 0.05) { const b = roll(CARS.yoru, kmh(v)); run(b, 2.5, (t, c) => ({ steer: 1, throttle: clamp(0.35 + (kmh(v) - c.V) * 0.4, 0, 1), analog: true })); let most = 0; run(b, 3, () => ({ steer: 1, throttle: th, analog: true }), (c) => { most = Math.max(most, Math.abs(c.beta) * DEG); }); at.push(most); }
    say(v, at.map((a) => a.toFixed(0)).join(' ')); at.forEach((a, i) => i && assert.ok(a - at[i - 1] < 15 && a > at[i - 1] - 2, `${v} km/h: ${at.map((q) => q.toFixed(0)).join(' ')}`)); assert.ok(at.filter((a) => a >= 12 && a <= 45).length >= 3, `${v}: ${at.map((q) => q.toFixed(0)).join(' ')}`);
  }
});
check('braking into a bend turns the coupe round its nose, and the default car a little', () => {
  const t = (k, v) => { let m = 0; run(roll(CARS[k], v), 1.5, (s) => ({ steer: 0.8, throttle: s < 0.5 ? 0.5 : 0, brake: s < 0.5 ? 0 : 1, analog: true }), (b) => { m = Math.max(m, Math.abs(b.beta) * DEG); }); return m; };
  say(['yoru', 'wedge'].map((k) => `${k} ${[20, 30, 40].map((v) => t(k, v).toFixed(0)).join(' ')}`).join(', ')); for (const v of [30, 40]) { const y = t('yoru', v); assert.ok(y > 12 && y < 45, `yoru at ${v}: ${y}`); assert.ok(t('wedge', v) > 2 && t('wedge', v) < 15); }
});
check('nobody drives it for you: let go of the wheel in a slide and it is over, one way or the other, in three seconds', () => {
  for (const k of FOUR) { const b = roll(CARS[k], 28); let most = 0; run(b, 0.4 + 3, (t) => (t < 0.4 ? { steer: 1, hand: true } : { throttle: 0.4 }), (c) => { most = Math.max(most, Math.abs(c.beta) * DEG); }); const left = Math.abs(b.beta) * DEG; say(k, `${most.toFixed(0)} at most, ${left.toFixed(1)} left`); assert.ok(left < 10 || most > 90, `${k} hangs on at ${left}`); assert.ok(most > 15, k); }
});
check('steady at 300: a knock at the tail dies out by itself', () => {
  for (const k of FOUR) { if (CARS[k].top < kmh(300)) continue; const b = roll(CARS[k], kmh(300)); b.r += 0.3; let m = 0; run(b, 3, () => ({ throttle: 1 }), (c) => { m = Math.max(m, Math.abs(c.beta) * DEG); }); say(k, m.toFixed(2)); assert.ok(m < 4 && Math.abs(b.beta) * DEG < 0.2 && Math.abs(b.r) < 0.01, `${k} ${m}`); }
});
check('let go of the wheel with the foot flat down and the slide ends by itself: within a second and a half, and the drift coupe hangs on for up to three', () => {
  for (const k of FOUR) for (const v of [60, 100, 150, 220]) { const b = roll(CARS[k], kmh(v)); let at = 9, most = 0; run(b, 5, (t) => ({ steer: t < 1.15 ? 1 : 0, throttle: 1, hand: t > 0.05 && t < 0.35 }), (c, t) => { most = Math.max(most, Math.abs(c.beta) * DEG); if (t > 1.15 && at === 9 && Math.abs(c.beta) < 0.08) at = t - 1.15; });
    say(k, v, `${most.toFixed(0)} degrees, over ${at.toFixed(2)} s after the key`); assert.ok(most > 30, `${k} at ${v}: never slid`); assert.ok(at < (k === 'yoru' ? 3.1 : 1.5), `${k} at ${v}: ${at}`); }
});
check('a big handbrake slide, caught on the keys, does not swing back the other way hard, and a key held over still throws it across', () => {
  for (const k of FOUR) for (const v of [80, 110, 150, 200]) for (const hold of [0.4, 0.8]) for (const over of [0, 2]) { // over = seconds the opposite key is held whatever the car does. 0: until it is nearly straight
    let most = 0, back = 0; run(roll(CARS[k], kmh(v)), hold + 4, (t, b) => (t < hold ? { steer: 1, throttle: 1, hand: true } : { steer: over ? (t < hold + over ? -1 : 0) : Math.abs(b.beta) > 0.12 ? -Math.sign(b.beta) : 0, throttle: 1 }), (b) => { most = Math.max(most, Math.abs(b.beta) * DEG); back = Math.max(back, (Math.abs(b.beta) > 1.6 ? 0 : -b.beta) * DEG); });
    say(k, v, hold, over || 'caught', `${most.toFixed(0)} degrees, then ${back.toFixed(0)} the other way`); if (!over) assert.ok(back < 16, `${k} at ${v}, ${hold} s: ${back.toFixed(0)} degrees the other way`); else if (k === 'yoru' && hold === 0.4) assert.ok(back > 15, `${v}: the drift coupe no longer goes from one side to the other (${back.toFixed(0)})`); }
});
check('a handbrake held too long at speed is a big slide and not a spin', () => {
  const turn = (k, v) => { let most = 0; run(roll(CARS[k], kmh(v)), 2.5, (t) => ({ steer: t < 1.2 ? 1 : 0, throttle: 1, hand: t < 0.7 }), (c) => { most = Math.max(most, Math.abs(c.beta) * DEG); }); return most; };
  for (const k of FOUR) for (const v of [100, 150, 220]) { const a = turn(k, v); say(k, v, a.toFixed(0)); assert.ok(a < 92, `${k} at ${v}: ${a.toFixed(0)} degrees`); }
});
check('a lift for a bend does not change up: the gear is still there when the foot goes back down', () => {
  for (const k of Object.keys(CARS)) { const c = CARS[k], b = roll(c, gearTop(c, 3) * 0.88); b.gear = 3; let n = 0; for (let t = 0; t < 1.6; t += DT) { const ev = {}; stepBody(b, press({ throttle: t > 0.2 && t < 0.7 ? 0 : 1, steer: 0.3 }), env(), DT, ev); if (t < 0.9 && ev.shift) n++; } assert.equal(n, 0, `${k} changed gear ${n} times`); }
});
check('keys, a pad and a thumb are the same car: as much grip, as soon', () => {
  // a pad and a thumb arrive as an axis (analog). A thumb takes about a tenth of a second to slide across
  const to = (k, v, hands) => { const a = []; run(roll(CARS[k], v), 1.6, hands, (b) => { a.push(Math.abs(b.lat)); b.V = v; }); const top = a.slice(-40).reduce((p, q) => p + q) / 40; return [top, a.findIndex((q) => q > top * 0.63) * DT]; };
  for (const k of FOUR) for (const v of [20, 30, 45]) { const th = 0.3, key = to(k, v, () => ({ steer: 1, throttle: th })), pad = to(k, v, () => ({ steer: 1, throttle: th, analog: true })), thumb = to(k, v, (t) => ({ steer: Math.min(1, t / 0.1), throttle: th, analog: true })); const g = [key, pad, thumb].map((q) => q[0]), s = [key, pad, thumb].map((q) => q[1]); say(k, v, g.map((q) => (q / 9.81).toFixed(2)).join(' '), 'g after', s.map((q) => q.toFixed(2)).join(' ')); assert.ok(Math.max(...g) < Math.min(...g) * 1.05, `${k} at ${v}: ${g}`); assert.ok(Math.max(...s) - Math.min(...s) < 0.15, `${k} at ${v}: ${s}`); }
});
console.log(`\nHANDLING: ${n} checks passed${failed ? `, ${failed} FAILED` : ''}`); process.exit(failed ? 1 : 0);
