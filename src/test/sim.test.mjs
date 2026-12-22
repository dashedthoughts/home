// REDLINE, checked without a screen: how the cars drive, the shape of the track, and every way a run can end.
//   node test/sim.test.mjs            VERBOSE=1 prints the measurements
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createSim, STEP } from '../src/game/sim.js';
import { freshBody, stepBody, gripAt } from '../src/game/physics.js';
import { CARS, DIFFICULTY, MODES, LIVERIES, TIMES, WEATHER } from '../src/game/config.js';
import { STORY, ENDS, HOW } from '../src/game/story.js';
import * as T from '../src/game/track/circuit.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), DEG = 180 / Math.PI;
const env = (o = {}) => ({ grip: 1, brake: 1, k: 0, x: 0, draft: 0, boost: 0, canBoost: true, assist: false, aim: 0, top: 1, locked: false, ...o });
const press = (o = {}) => ({ steer: 0, throttle: 0, brake: 0, hand: false, boost: false, ...o });
const say = (...a) => process.env.VERBOSE && console.log('   ', ...a);
let n = 0; const check = (name, f) => { f(); n++; console.log(`ok ${name}`); };

// ---------------------------------------------------------------- telemetry
function measure(id) {
  const car = CARS[id], B = freshBody(car), ev = {}, m = { shifts: 0 };
  for (let t = 0; t < 40; t += STEP) { stepBody(B, press({ throttle: 1 }), env(), STEP, ev); if (ev.shift) { m.shifts++; ev.shift = 0; } if (!m.t100 && B.V > 27.78) m.t100 = t; if (!m.t200 && B.V > 55.56) m.t200 = t; }
  m.top = B.V * 3.6; B.V = 55.56; m.stop = 0; while (B.V > 0.5) { m.stop += B.V * STEP; stepBody(B, press({ brake: 1 }), env(), STEP, ev); }
  m.grip = {}; m.slide = {};
  for (const v of [20, 30, 40, 50, 60, 70]) {
    let b = freshBody(car); b.V = v; for (let t = 0; t < 1; t += STEP) { stepBody(b, press({ steer: 1, throttle: 0.5 }), env(), STEP, ev); b.V = v; b.phi = 0; } m.grip[v] = (v * v) / b.lat;
    b = freshBody(car); b.V = v; for (let t = 0; t < 1.6; t += STEP) { stepBody(b, press({ steer: 1, throttle: 1, hand: t < 0.1 }), env(), STEP, ev); b.V = v; b.phi = 0; } m.slide[v] = (v * v) / b.lat; if (v === 40) m.angle = b.beta * DEG;
  }
  return m;
}
const M = Object.fromEntries(Object.keys(CARS).map((k) => [k, measure(k)]));

check('the body moves the way weight does: squat under power, dive on the brakes, roll out of the bend', () => {
  const run = (o) => { const b = freshBody(CARS.wedge); b.V = 30; for (let t = 0; t < 0.6; t += STEP) stepBody(b, press(o), env(), STEP, {}); return b; };
  assert.ok(run({ throttle: 1 }).pitch > 0.003, 'nose lifts under power'); assert.ok(run({ brake: 1 }).pitch < -0.01, 'nose dips under braking');
  const r = run({ steer: 0.7, throttle: 0.5 }), l = run({ steer: -0.7, throttle: 0.5 });
  assert.ok(r.lat > 5 && r.roll < -0.01, 'turning right, the left side goes down'); assert.ok(l.lat < -5 && l.roll > 0.01, 'and the other way round');
});

check('the autopilot behind the home page has the road to itself', () => {
  const sim = createSim({ mode: 'attract', config: {} }); let most = 0, off = -99;
  for (let t = 0; t < 120; t += STEP) { sim.step(STEP); most = Math.max(most, sim.S.cars.length); const q = T.sample(T.main, sim.S.d, {}); off = Math.max(off, Math.abs(sim.S.x) - q.wl); }
  assert.equal(most, 0); assert.ok(off < -1, `and keeps its whole body on it, ${off.toFixed(2)}`);
});

check('three vehicles, each quick, each stoppable', () => {
  assert.ok(Object.keys(CARS).length >= 3);
  for (const [k, m] of Object.entries(M)) {
    say(k, `0-100 ${m.t100.toFixed(2)}s  0-200 ${m.t200.toFixed(2)}s  top ${m.top.toFixed(0)}  200-0 ${m.stop.toFixed(0)}m  radius@40 grip ${m.grip[40].toFixed(0)} slide ${m.slide[40].toFixed(0)}  angle ${m.angle.toFixed(0)}`);
    assert.ok(m.t200 > 3 && m.t200 < 6.5, `${k} 0-200 in ${m.t200}`); assert.ok(m.top > 265 && m.top < 330, `${k} top ${m.top}`); assert.ok(m.stop > 35 && m.stop < 60, `${k} stops in ${m.stop}`); assert.ok(m.shifts >= 4);
  }
  assert.ok(M.bike.t200 < M.wedge.t200 - 0.8, 'the bike launches hardest'); assert.ok(Math.abs(M.yoru.angle) > Math.abs(M.wedge.angle) + 4, 'the coupe slides widest');
});
check('cornering radius grows with speed, and a slide always turns tighter than grip', () => {
  for (const [k, m] of Object.entries(M)) { let was = 0; for (const v of [20, 30, 40, 50, 60, 70]) { assert.ok(m.grip[v] > was, `${k} at ${v}`); was = m.grip[v]; if (v >= 30) assert.ok(m.slide[v] < m.grip[v] * 0.93, `${k} slide ${m.slide[v]} vs ${m.grip[v]} at ${v}`); } }
});
check('steering answers on the first tick and is fully there within a sixth of a second', () => {
  for (const k of Object.keys(CARS)) {
    const b = freshBody(CARS[k]); b.V = 45; stepBody(b, press({ steer: 1, throttle: 1 }), env(), STEP, {}); assert.ok(b.steer > 0, `${k} ignores the first tick`);
    let i = 1; while (b.steer < 0.9 && i < 100) { stepBody(b, press({ steer: 1, throttle: 1 }), env(), STEP, {}); i++; } say(k, `90% steer in ${i} ticks (${((i * STEP) * 1000).toFixed(0)} ms)`); assert.ok(i * STEP < 0.17, `${k} takes ${i} ticks`);
    const flip = freshBody(CARS[k]); flip.V = 45; for (let q = 0; q < 60; q++) stepBody(flip, press({ steer: 1 }), env(), STEP, {}); let j = 0; while (flip.steer > 0 && j < 100) { stepBody(flip, press({ steer: -1 }), env(), STEP, {}); j++; } assert.ok(j * STEP < 0.12, `${k} takes ${j} ticks to come back`);
  }
});
check('a slide is easy to start, holds itself, and lets go cleanly', () => {
  for (const k of Object.keys(CARS)) {
    const b = freshBody(CARS[k]), e = env(); b.V = 42; let peak = 0;
    for (let t = 0; t < 1.2; t += STEP) { stepBody(b, press({ steer: 1, throttle: 1, hand: t < 0.12 }), e, STEP, {}); b.phi = 0; peak = Math.max(peak, Math.abs(b.beta)); }
    assert.ok(b.drift, `${k} would not hold a slide`); assert.ok(peak < 1.1, `${k} spun to ${peak * DEG}`);
    let t = 0; while ((b.drift || Math.abs(b.beta) > 0.05) && t < 3) { stepBody(b, press({ throttle: 1 }), e, STEP, {}); b.phi *= 0.98; t += STEP; } say(k, `slide gone ${t.toFixed(2)}s after letting go`); assert.ok(t < 1.1, `${k} still sideways after ${t}`); assert.ok(b.V > 25, `${k} lost everything`);
  }
});
check('nothing in the car ever becomes NaN, whatever the hands do', () => {
  let s = 7; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  for (const k of Object.keys(CARS)) { const b = freshBody(CARS[k]); let i = press(); for (let q = 0; q < 24000; q++) { if (q % 14 === 0) i = press({ steer: r() * 2 - 1, throttle: r(), brake: r() > 0.7 ? 1 : 0, hand: r() > 0.7, boost: r() > 0.6 }); stepBody(b, i, env({ grip: 0.6 + r() * 0.5, k: (r() - 0.5) * 0.06, boost: r() }), STEP, {}); b.phi = clamp(b.phi, -1, 1); for (const v of [b.V, b.phi, b.beta, b.lat, b.steer, b.rpm]) assert.ok(Number.isFinite(v)); assert.ok(b.V < 100 && b.V > -12); } }
});

// ---------------------------------------------------------------- the track
check('the loop closes, never kinks, and both shortcuts meet the road', () => {
  const L = T.LAP_LENGTH, a = T.sample(T.main, 0, {}), b = T.sample(T.main, L - 0.01, {});
  assert.ok(L > 5000 && L < 7000); assert.ok(Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z) < 0.2);
  let p = T.sample(T.main, 0, {}); for (let s = 5; s < L; s += 5) { const q = T.sample(T.main, s, {}), d = Math.hypot(q.x - p.x, q.z - p.z); assert.ok(d > 4 && d < 5.4, `gap ${d} at ${s}`); assert.ok(Math.abs(Math.atan2(Math.sin(q.h - p.h), Math.cos(q.h - p.h))) < 0.35, `kink at ${s}`); p = q; }
  assert.equal(T.branches.length, 2);
  for (const br of T.branches) for (const [bs, s] of [[0, br.s0], [br.path.L, br.s1]]) { const q = T.sample(br.path, bs, {}), m = T.sample(T.main, s, {}); assert.ok(Math.hypot(q.x - m.x, q.z - m.z) < 14, `${br.name} misses the road by ${Math.hypot(q.x - m.x, q.z - m.z)}`); }
  assert.ok(new Set(Array.from(T.main.D)).size >= 5, 'districts'); assert.equal(T.SECTORS.length, 4); assert.equal(T.FILE_SPOTS.length, 10);
});

// ---------------------------------------------------------------- a driver for the full game
function driver({ digital = false, delay = 0, pace = 1, cut = false } = {}) {
  const q = []; let st = 0;
  return (inp, S, sim) => {
    const B = S.B, V = B.V, prof = sim.profile(S.car), at = (d) => prof[Math.floor((T.wrap(d) / T.LAP_LENGTH) * prof.length) % prof.length]; let tx, k, aim;
    if (S.pi) {
      const p = T.paths[S.pi]; tx = 0; for (const b of S.blocks) if (b.p === S.pi && !b.gone && b.s > S.bs - 3 && b.s - S.bs < 45) { tx = b.x > 0 ? -1.6 : 1.6; break; }
      let vm = 99; for (let g = 0; g < 90; g += 6) { const c = Math.sqrt(34 / Math.max(Math.abs(T.curvature(p, S.bs + g)), 1e-4)); vm = Math.min(vm, Math.sqrt(c * c + 48 * g)); } aim = vm * pace; k = T.curvature(p, S.bs + V * 0.12);
    } else {
      tx = T.lineAt(S.d + V * 0.35); const s = T.wrap(S.d), turning = cut && T.branches.find((b) => (cut === true || b.id === cut) && b.s0 - s > 0 && b.s0 - s < 75); if (turning) tx = turning.o0;
      if (!turning && !S.fork?.in) { let best = tx, bc = 1e9; for (const c of [tx, -5.6, -3.6, -1.8, 0, 1.8, 3.6, 5.6]) { let v = Math.abs(c - tx) * 0.5 + Math.abs(c - S.x) * 0.15; for (const o of [...S.cars, ...S.rivals, ...S.cops]) { const g = o.d - S.d, look = 10 + Math.max(0, V - o.V) * 2.6; if (g > -5 && g < look && Math.abs(o.x - c) < (o.w + S.car.w) / 2 + 0.5) v += 24 - (20 * g) / look; } if (v < bc) { bc = v; best = c; } } tx = best; }
      aim = at(S.d + V * 0.05) * pace; k = T.curvature(T.main, S.d + V * 0.12);
    }
    const phi = clamp((tx - S.x) * (digital ? 0.04 : 0.05), -0.35, 0.35); q.push([clamp((k * V * V + (phi - B.phi) * V * (digital ? 2.6 : 5)) / gripAt(S.car, V, { grip: S.pi ? 1.5 : 1 }), -1, 1), V > aim + (digital ? 1.5 : 0.5)]); if (q.length > Math.round(delay / STEP) + 1) q.shift();
    const [a, br] = q[0]; inp.auto = false; inp.hand = false; inp.up = !br; inp.down = br;
    if (digital) { st = Math.abs(a) > (st ? 0.22 : 0.42) ? Math.sign(a) : 0; inp.left = st < 0; inp.right = st > 0; inp.axis = 0; } else inp.axis = a;
    inp.boost = S.boost > 0.25 && Math.abs(k) < 0.004 && V > 25 && aim > V + 3;
  };
}
function play({ hands = driver(), config = {}, seed = 1, max = 420, mode = 'play', each } = {}) {
  const ev = {}, all = []; let end = null, t = 0;
  const sim = createSim({ mode, seed, config, onEvent: (e) => { ev[e.type] = (ev[e.type] || 0) + 1; all.push(e); if (e.type === 'over' || e.type === 'complete') end = e; } });
  for (; t < max && !end; t += STEP) { hands(sim.input, sim.S, sim); sim.step(STEP); each?.(sim.S, sim); }
  return { ev, all, end, S: sim.S, sim, t };
}
const EXPERT = {}, KEYS = { digital: true, delay: 0.12, pace: 0.92 }, NOVICE = { digital: true, delay: 0.25, pace: 0.8 };
const trial = (o = {}, c = {}) => play({ hands: driver(o), config: { mode: 'trial', ...c } });
const lap = trial(EXPERT);

check('a clean lap takes about a minute and three quarters, and skill is worth having', () => {
  const keys = trial(KEYS), slow = trial(NOVICE); say('laps', [lap, keys, slow].map((r) => r.end.time.toFixed(1)).join(' / '));
  assert.equal(lap.end.reason, 'finish'); assert.ok(lap.end.time > 85 && lap.end.time < 115, `${lap.end.time}`); assert.ok(keys.end.time > lap.end.time + 5 && slow.end.time > keys.end.time + 10);
  assert.equal(lap.ev.split, 4); const s = lap.end.splits[0]; assert.equal(s.length, 4); assert.ok(s[0] < s[1] && s[1] < s[2] && Math.abs(s[3] - lap.end.time) < 0.05); assert.ok(lap.end.rec.length > 200, 'ghost recorded');
});
check('same seed, same hands, same lap', () => { const r = trial(EXPERT); assert.equal(r.end.time, lap.end.time); assert.equal(r.S.x, lap.S.x); });
check('your ghost drives your lap again', () => {
  const sim = createSim({ mode: 'play', seed: 1, config: { mode: 'trial' }, onEvent() {} }); sim.setGhost(lap.end.rec); assert.ok(sim.hasGhost());
  const at = (t) => { const p = sim.ghostPose(t, {}); return p && T.wrap(p.pi ? T.branches[p.pi - 1].s0 + p.s : p.s); }; const a = at(20), b = at(40), c = at(80); assert.ok(a > 300 && b > a && c > b && c < T.LAP_LENGTH, `${a} ${b} ${c}`);
});
check('a two lap race runs to the flag on every difficulty, and normal is a race', () => {
  const at = {}; for (const difficulty of Object.keys(DIFFICULTY)) { const r = play({ config: { mode: 'race', difficulty }, hands: driver(EXPERT), seed: 2 }); at[difficulty] = r; assert.ok(r.end, `${difficulty} never ended`); say(difficulty, r.end.reason, `P${r.end.pos}`, r.end.time.toFixed(0), `files ${r.end.files}`, `car ${r.S.hp.toFixed(2)}`); }
  const e = at.chill.end; assert.equal(e.reason, 'finish'); assert.equal(e.pos, 1); assert.equal(e.laps.length, 2); assert.equal(e.splits.length, 2); assert.equal(e.standings.length, 4); assert.ok(e.standings[0].you);
  const gap = Math.max(...at.street.S.rivals.map((r) => r.d)) - at.street.S.d; assert.ok(gap > -1200, `rivals ${gap} behind on normal`);
  const keys = play({ config: { mode: 'race', difficulty: 'street' }, hands: driver(KEYS), seed: 1 }); assert.equal(keys.end.reason, 'finish', 'an ordinary driver should reach the flag on normal');
});
check('files open once each, and stay found', () => {
  const seen = []; const r = play({ config: { mode: 'race', difficulty: 'chill' } }); for (const e of r.all) if (e.type === 'casefile') { assert.ok(!seen.includes(e.idx)); seen.push(e.idx); } assert.ok(seen.length >= 1); assert.deepEqual([...r.end.found].sort(), [...seen].sort());
  const sim = createSim({ mode: 'play', seed: 3, config: { mode: 'free' }, onEvent: (e) => { if (e.type === 'complete') sim.done = e; } }); for (let i = 0; i < 800; i++) sim.step(STEP);
  T.FILE_SPOTS.forEach((f, i) => { if (f.p) { const b = T.branches[f.p - 1]; sim.S.pi = f.p; sim.S.bs = f.s - 1; sim.S.d = b.s0 + 5; } else { sim.S.pi = 0; sim.S.d = f.s - 1; } sim.S.x = f.x; sim.S.B.V = 30; for (let q = 0; q < 12; q++) sim.step(STEP); assert.ok(sim.S.found.includes(i), `file ${i} cannot be picked up`); });
  assert.equal(sim.done?.reason, 'files');
});
check('the walls hold: nobody leaves the road, and hitting one never stops you dead', () => {
  let s = 11; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647); let i = 0, out = 0;
  play({ config: { mode: 'free' }, max: 150, hands: (inp) => { if (i++ % 40 === 0) { inp.left = r() > 0.6; inp.right = r() > 0.6; inp.up = r() > 0.15; inp.hand = r() > 0.8; inp.boost = r() > 0.6; } }, each: (S) => { const w = T.sample(T.paths[S.pi], S.pi ? S.bs : S.d, {}); if (S.x > w.wr + 1.2 || S.x < -w.wl - 1.2) out++; for (const v of [S.d, S.x, S.B.V, S.B.phi]) assert.ok(Number.isFinite(v)); } }); assert.equal(out, 0);
});
check('wrecked, busted and parked are all real endings', () => {
  const hurt = play({ config: { mode: 'race', difficulty: 'redline' }, max: 300, hands: (inp, S) => { inp.up = true; if (S.count <= 0) S.hp = Math.min(S.hp, 0.05); } }); assert.equal(hurt.end.reason, 'wreck'); assert.equal(hurt.end.type, 'over');
  let sat = false; const caught = play({ config: { mode: 'race' }, max: 200, seed: 4, hands: (inp, S, sim) => { if (S.cops.length) sat = true; if (sat) { inp.up = false; inp.down = S.B.V > 1; inp.left = inp.right = false; inp.axis = 0; inp.boost = false; } else driver()(inp, S, sim); }, each: (S) => { if (!sat && S.d > 700 && S.d < 990) S.B.V = Math.max(S.B.V, 58); } });
  assert.ok(caught.ev.police >= 1, 'no police'); assert.equal(caught.end?.reason, 'busted');
  const p = play({ config: { mode: 'free' }, max: 12, hands: (inp, S, sim) => { inp.up = true; if (S.raceT > 4) sim.park(); } }); assert.equal(p.end.reason, 'park');
});
check('zen and free run never punish', () => { for (const mode of ['zen', 'free']) { const r = play({ config: { mode }, max: 60, hands: (inp) => { inp.up = true; } }); assert.equal(r.S.hp, 1); assert.ok(!r.ev.over); assert.equal(r.S.rivals.length, 0); } });
check('a well timed start beats a held throttle', () => {
  const go = (f) => { const r = play({ config: { mode: 'race' }, max: 6, hands: f }); return [r.S.d, r.all.find((e) => e.type === 'go'), r.S.launch]; };
  const [held] = go((i) => { i.up = true; }); let best = [0]; for (let w = 0.05; w < 1; w += 0.05) { const a = go((i, S) => { i.up = S.count < w; }); if (a[0] > best[0]) best = a; } say('start', held.toFixed(1), best[0].toFixed(1), best[1].launch); assert.ok(best[1].launch); assert.ok(best[0] > held + 4 && best[0] < held + 16);
  // the hint says 'as the lights turn green', so a press just after green has to pay too, and holding on from before must not
  const late = go((i, S) => { i.up = S.count <= 0 && S.raceT >= 0.08; }), slow = go((i, S) => { i.up = S.raceT >= 0.6; }); say('late', late[0].toFixed(1), late[2], slow[0].toFixed(1), slow[2]); assert.equal(late[2], 'perfect'); assert.ok(late[0] > held + 4); assert.equal(slow[2], ''); assert.equal(go((i) => { i.up = true; })[2], '');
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
  const shell = readFileSync(new URL('../src/game/Shell.jsx', import.meta.url), 'utf8'), keys = shell.match(/rl:ghost[^:`]*:/g); assert.ok(keys.length >= 3 && new Set(keys).size === 1, `${keys}`);
  const sim = createSim({ mode: 'play', seed: 1, config: { mode: 'race' } }); sim.setGhost(lap.end.rec); assert.ok(sim.ghostPose(lap.end.time - 0.5, {})); assert.equal(sim.ghostPose(lap.end.time + 0.5, {}), null);
});
check('each shortcut is worth taking on its own', () => { for (const pace of [0.8, 0.9, 1]) { const plain = play({ hands: driver({ pace }), config: { mode: 'trial' } }).end.time; for (const b of T.branches) { const r = play({ hands: driver({ pace, cut: b.id }), config: { mode: 'trial' } }); say(b.name, pace, (plain - r.end.time).toFixed(2)); assert.equal(r.ev.fork, 1); assert.ok(r.end.time < plain - 0.6, `${b.name} at ${pace} saves ${plain - r.end.time}`); } } });
check('both shortcuts can be driven end to end, and knowing them pays', () => { const r = play({ hands: driver({ cut: true, pace: 0.9 }), config: { mode: 'trial' } }), plain = play({ hands: driver({ pace: 0.9 }), config: { mode: 'trial' } }); assert.ok(r.ev.fork >= 1 && r.ev.rejoin >= 1, JSON.stringify(r.ev)); assert.equal(r.end?.reason, 'finish'); say('lap with shortcuts', r.end.time.toFixed(1), 'without', plain.end.time.toFixed(1)); assert.ok(r.end.time < plain.end.time - 0.6); });
check('the demo driver behind the home page never stops or hits a wall', () => { const r = play({ mode: 'attract', max: 130, hands() {} }); assert.ok(r.S.d > 5000); assert.ok(!r.ev.wall && !r.ev.over && !r.ev.hit, JSON.stringify(r.ev)); });
check('rain is slower', () => { const wet = trial(EXPERT, { weather: 'rain' }); say('rain', wet.end.time.toFixed(1)); assert.ok(wet.end.time > lap.end.time + 1); });

// ---------------------------------------------------------------- words
check('every line is short, finished, and free of dashes', () => {
  const words = [...Object.values(STORY).flat(), ...Object.values(ENDS).flatMap((e) => Object.values(e)), ...HOW.flatMap((h) => [h.text, h.touch]), ...Object.values(CARS).flatMap((c) => [c.name, c.kind, c.blurb]), ...Object.values(MODES).map((m) => m.blurb), ...LIVERIES.map((l) => l.name), ...[TIMES, WEATHER].flatMap((o) => Object.values(o).map((x) => x.name))];
  for (const w of words) { assert.equal(typeof w, 'string'); assert.ok(!/[\u2013\u2014]/.test(w), w); assert.ok(w.length < 110, w); assert.ok(!/undefined|TODO/.test(w)); }
  for (const f of ['Shell.jsx', 'story.js', 'config.js']) assert.ok(!/[\u2013\u2014]/.test(readFileSync(new URL(`../src/game/${f}`, import.meta.url), 'utf8')), `a long dash in ${f}`);
  assert.equal(HOW.length, 4);
});
console.log(`\nREDLINE: ${n} checks passed`);
