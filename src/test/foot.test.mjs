// Off the bike in a street fight (foot.js): falls at many places on all four maps, yours and those of the six others, every one of which has to end with him riding.   node test/foot.test.mjs   (VERBOSE=1 for the numbers, MAPS=kite,pass for some of them)
import assert from 'node:assert/strict';
import { createSim, STEP } from '../src/game/sim.js';
import { ON_FOOT } from '../src/game/foot.js';
import * as T from '../src/game/track/circuit.js';

let n = 0, failed = 0; const say = (...a) => process.env.VERBOSE && console.log('   ', ...a), check = (name, f) => { try { f(); n++; console.log('ok', name); } catch (e) { failed++; console.log('FAILED', name, '\n   ', (e.stack || e.message).split('\n').slice(0, 4).join('\n    ')); } };
const RACE = [1.142, 17, 14.896, 0.968]; // seconds down, m/s after it, metres, what is left of the machine: as they were before there was a foot.js. (The metres were 14.694 with the bike that stood here before FALCE V4; with its papers put back they still are)
const SPEEDS = [8, 22, 38, 52, 78], Q = {}, all = (process.env.MAPS || 'tokyo,suzuka,kite,pass').split(',');
function start(map, o = {}) { T.useMap(map); const ev = [], out = { ev, end: null }; const sim = createSim({ mode: 'play', seed: o.seed || 3, config: { mode: o.mode || 'brawl', map, car: o.car || 'bike', difficulty: o.difficulty || 'street', police: false, raced: 9 }, onEvent: (e) => { ev.push(e); if (e.type === 'over' || e.type === 'complete') out.end = e; } }); for (let i = 0; i < 500; i++) sim.step(STEP); return Object.assign(out, { sim, S: sim.S }); }
/** put there, riding: d metres from the line, x across, V m/s */
function put(S, d, x, V) { S.d = d; S.pi = 0; S.bs = 0; S.x = x; S.hp = 1; S.safe = S.again = 0; Object.assign(S.B, { V, phi: 0, beta: 0, r: 0, lean: 0, leanR: 0, wob: 0, wheelie: 0 }); S.cars = S.cars.filter((c) => Math.abs(c.d - d) > 16); }
/** until he rides again: how long it took, and whether anything in it was wrong. ctl(k) = [steer, gas, brake] */
function through(sim, ctl, also) {
  const S = sim.S, r = { time: 0, jump: 0, out: 0, seen: new Set(), gap: 0 }; let d = S.foot.d, x = S.foot.x, bx = S.x, bd = S.d; const pi = S.foot.pi;
  for (let k = 0; k < 13 / STEP; k++) {
    const c = ctl ? ctl(k) : [0, 0, 0]; sim.input.axis = c[0]; sim.input.throttle = c[1]; sim.input.brake = c[2]; sim.step(STEP); also?.(); const f = S.foot; if (!f) break;
    r.time = S.down; r.seen.add(f.phase); r.gap = Math.max(r.gap, f.left); for (const v of [f.x, f.d, f.y, f.V, f.h, f.bx, f.bd, f.bh, f.left, S.x, S.d, S.B.V, S.B.phi]) assert.ok(Number.isFinite(v), `${f.phase}: not a number`);
    assert.ok(S.down > 0); assert.equal(f.bx, S.x); assert.equal(f.bd, S.d); assert.equal(f.pi, pi, 'another road'); assert.ok(['fly', 'slide', 'up', 'run', 'mount'].includes(f.phase)); assert.ok(f.y >= 0 && f.y < 4, `${f.y} m up`);
    const bike = Math.hypot(S.x - bx, S.d - bd); r.jump = Math.max(r.jump, Math.hypot(f.d - d, f.x - x) - f.V * STEP - (f.phase === 'mount' ? bike : 0)); d = f.d; x = f.x; bx = S.x; bd = S.d;
    T.sample(T.paths[f.pi], f.s, Q); r.out = Math.max(r.out, f.x - Q.wr - Q.gr, -f.x - Q.wl - Q.gl);
  } sim.input.axis = sim.input.throttle = sim.input.brake = 0; r.riding = !S.down && !S.foot; return r;
}
const mid = (a, q = 0.5) => [...a].sort((x, y) => x - y)[Math.min(a.length - 1, Math.floor(a.length * q))];

const HANDS = [['throttle', () => [0, 1, 0]], ['nothing', null], ['any key', (k) => [Math.sin(k / 45), k % 300 < 150 ? 1 : 0, 0]]];
for (const map of all) check(`${map}: every fall ends with him riding, yours and theirs, wherever it is`, () => {
  const { sim, S } = start(map), you = [], easy = [], them = [], N = 16, phases = new Set();
  for (let i = 0; i < N; i++) {
    const V = SPEEDS[i % 5], d = S.from + 60 + (i / N) * (S.end - S.from - 520); T.sample(T.main, T.wrap(d), Q); put(S, d, (((i * 0.37) % 1) * 2 - 1) * (Q.bl - 1), V);
    S.rivals.forEach((R, k) => { R.d = d + (k - 2.5) * 12; R.x = Math.sin(i + k) * (Q.bl - 1); R.V = SPEEDS[(i + k) % 5]; R.vx = R.loose = 0; }); sim.step(STEP); if (S.down) continue; sim.tumble(i % 2 ? 1 : -1); S.rivals.forEach((R, k) => { R.brawl.down = 1e-4; R.brawl.to = R.brawl.side = k % 2 ? 1 : -1; });
    const t = S.rivals.map(() => 0), rose = S.rivals.map(() => 0), look = () => S.rivals.forEach((R, k) => { if (!rose[k]) { if (R.brawl.down) t[k] = R.brawl.down; else if (t[k]) rose[k] = R.brawl.hp / R.brawl.hpMax; } /* what comes after that is the next fight */ const f = R.brawl.foot; assert.ok(Number.isFinite(R.x + R.d + R.V + R.yaw + (f ? f.x + f.d + f.V + f.y + f.h + f.left : 0))); assert.equal(!!f, R.brawl.down > 1e-3); T.sample(T.main, T.wrap(R.d), Q); assert.ok(Math.abs(R.x) < Math.max(Q.wl + Q.gl, Q.wr + Q.gr) + 0.3, `${R.name} at ${R.x}`); });
    const [who, ctl] = HANDS[i % 3], r = through(sim, ctl, look), where = `at ${T.wrap(d).toFixed(0)} m with ${V} m/s, ${who}`; for (let k = 0; k < 6 / STEP && rose.some((v) => !v); k++) { sim.step(STEP); look(); }
    assert.ok(r.riding, `still down ${where}`); assert.ok(r.time <= 10, `${r.time.toFixed(1)} s ${where}`); assert.ok(r.time > 3, `${r.time.toFixed(1)} s ${where}`); assert.ok(r.jump < 0.35, `he jumps ${r.jump.toFixed(2)} m ${where}`); assert.ok(r.out < 0.35, `${r.out.toFixed(2)} m into the wall ${where}`);
    S.rivals.forEach((R, k) => { assert.ok(rose[k], `${R.name} stays down ${where}`); assert.ok(t[k] <= 10, `${R.name} ${t[k].toFixed(1)} s ${where}`); assert.ok(R.brawl.hpMax >= 1 && rose[k] >= 0.8 && rose[k] <= 1, `${R.name} rides on with ${rose[k]}`); }); you.push(r.time); if (V < 60) easy.push(r.time); them.push(...t); for (const p of r.seen) phases.add(p); if (S.down) for (let k = 0; k < 11 / STEP && S.down; k++) sim.step(STEP);
  }
  say(map, 'you', [0, 0.25, 0.5, 0.75, 0.99].map((q) => mid(you, q).toFixed(1)).join(' '), 'them', [0, 0.5, 0.9, 0.99].map((q) => mid(them, q).toFixed(1)).join(' ')); assert.ok(you.length >= N - 3); assert.equal(phases.size, 5); assert.ok(mid(easy, 0.8) <= 7 && mid(easy) >= 3.5, `an ordinary fall: ${mid(easy).toFixed(1)} s, four in five within ${mid(easy, 0.8).toFixed(1)} s`);
});
check('in the side roads, right up to both ends of them', () => { for (const map of ['kite', 'tokyo']) { const { sim, S } = start(map); T.ways.forEach((w, i) => { if (!T.isOpen[i] || w.link) return; const L = w.path.L; for (const s of [2, 15, L * 0.5, L - 40, L - 4]) { put(S, T.mainS(i + 1, s), 0, 26); S.pi = i + 1; S.bs = s; S.x = 0; S.d = T.mainS(i + 1, s); sim.step(STEP); if (S.down || !S.pi) continue; sim.tumble(1); const r = through(sim, HANDS[0][1]); say(map, w.id, s.toFixed(0), r.time.toFixed(1)); assert.ok(r.riding && r.time <= 10, `${w.id} ${s}: ${r.time.toFixed(1)}`); assert.ok(r.jump < 0.35, `${w.id} ${s} jumps ${r.jump}`); } }); } });
check('at a fork: the bike stays on the lap, and so does he', () => { for (const map of ['kite', 'tokyo']) { const { sim, S } = start(map); T.ways.forEach((w, i) => { if (!T.isOpen[i] || !(w.s0 > 0)) return; for (const [back, V] of [[4, 20], [25, 30], [60, 50]]) { put(S, w.s0 - back + (w.s0 - back < S.from ? T.LAP_LENGTH : 0), 0, V); T.sample(T.main, T.wrap(S.d), Q); S.x = w.side * (w.side > 0 ? Q.br : Q.bl) + w.side * Math.min(1.6, Math.max(0, (w.side > 0 ? Q.wr - Q.br : Q.wl - Q.bl) - 1)); sim.step(STEP); if (S.down || S.pi) continue; sim.tumble(w.side); const r = through(sim, HANDS[0][1]); say(map, w.id, back, r.time.toFixed(1), 'jump', r.jump.toFixed(2)); assert.equal(S.pi, 0); assert.ok(r.riding && r.time <= 10); assert.ok(r.jump < 0.35, `${w.id} ${back} jumps ${r.jump}`); } }); } });
check('across the start, and across the finish: the race is over, he still gets up and rides out', () => {
  const a = start('kite'); for (const m of [-20, -4, 1]) { put(a.S, a.S.from + m, 0, 24); a.sim.tumble(1); const r = through(a.sim, HANDS[0][1]); assert.ok(r.riding && r.time < 8, `${r.time}`); }
  const b = start('kite', { seed: 4 }); b.sim.step(STEP); b.S.lap = 1; b.S.sector = b.S.sectors.length - 1; put(b.S, b.S.end - 12, 0, 40); b.sim.tumble(1); const r = through(b.sim, null); assert.equal(b.end?.reason, 'finish'); assert.ok(r.riding && r.time < 10, `${r.time}`); for (let i = 0; i < 400; i++) b.sim.step(STEP); assert.ok(b.S.B.V > 5);
});
check('you steer him and you hurry him, and left alone he goes by himself', () => {
  const time = (ctl) => { const { sim, S } = start('suzuka'); put(S, S.from + 500, 0, 40); S.cars = []; S.nextT = 1e9; S.rivals.forEach((R) => { R.d += 900; }); sim.tumble(1); let side = 0; const r = through(sim, ctl, () => { const f = S.foot; if (f?.phase === 'run') side += f.V * Math.sin(f.h) * STEP; }); r.side = side; return r; };
  const gas = time(() => [0, 1, 0]), own = time(null), left = time(() => [-1, 1, 0]), right = time(() => [1, 1, 0]), slow = time(() => [0, 0, 1]); say('throttle', gas.time, 'nothing', own.time, 'brake', slow.time, 'left', left.side, 'right', right.side); assert.ok(gas.time < own.time - 0.3); assert.ok(own.time < slow.time - 0.3); assert.ok(right.side > left.side + 1); assert.ok(gas.time >= 3.5 && gas.time < 6);
});
check('traffic bowls him over twice at the most, a little further each time, and he still gets there', () => {
  const { sim, S, ev } = start('suzuka'); put(S, S.from + 500, 0, 45); S.cars = []; S.nextT = 1e9; S.rivals.forEach((R) => { R.d += 900; }); sim.tumble(1); const car = (d, x) => ({ id: S.uid++, d, f: 0, x, V: 24, cruise: 24, vx: 0, yaw: 0, yawR: 0, kind: 'sedan', paint: 0, hit: 0, brake: false, passed: false, w: 1.9, l: 4.9, mass: 1.1 }), far = []; let was = null, from = 0, sent = 0;
  const r = through(sim, () => [0, 0.5, 0], () => { const f = S.foot; if (!f) return; if (f.phase === 'run' && was !== 'run' && sent < 5) { S.cars = [car(f.d - 7, f.x)]; sent++; } if (f.phase === 'fly' && was === 'run') from = f.tf; if (f.phase === 'slide' && was === 'fly' && f.n) far.push(from); was = f.phase; }); const hits = ev.filter((e) => e.type === 'bowled'); say('bowled', hits.length, 'time', r.time.toFixed(1), 'in the air', far.map((v) => v.toFixed(2)).join(' ')); assert.ok(hits.length >= 1 && hits.length <= ON_FOOT.bowls, `${hits.length}`); assert.ok(r.riding && r.time <= 10); if (far.length > 1) assert.ok(far[1] > far[0]);
});
check('a fall costs the bike a share, more at speed; at nothing it is a wreck', () => {
  const cost = (V) => { const { sim, S, ev } = start('suzuka'); put(S, S.from + 500, 0, V); sim.tumble(1); return ev.find((e) => e.type === 'down').cost; }; const a = cost(8), b = cost(70); say('cost', a, b); assert.ok(a > 0.09 && a < b && b <= 0.3); const { sim, S } = start('suzuka', { difficulty: 'redline' }); let falls = 0; const q = {}; const s = start('kite', { difficulty: 'redline' }); for (; falls < 9 && !s.end; falls++) { const hp = s.S.hp; put(s.S, s.S.from + 400 + falls * 150, 0, 60); s.S.hp = hp; s.sim.tumble(1); through(s.sim, HANDS[0][1]); } assert.equal(s.end?.reason, 'wreck'); assert.ok(falls >= 4 && falls <= 6, `${falls} falls`); assert.ok(s.S.over);
});
check('an ordinary race knows nothing of it: the fall there has the numbers it always had', () => {
  const { sim, S, ev } = start('kite', { mode: 'race' }); put(S, S.from + 900, 0, 40); S.cars = []; S.nextT = 1e9; S.rivals.forEach((R) => { R.d += 1500; }); S.B.phi = 0.8; sim.tumble(1); assert.equal(S.down, 0, 'nobody is thrown off by hand in a race'); let from = 0, t = 0, most = 0; const d0 = S.d; for (let i = 0; i < 400; i++) { sim.step(STEP); assert.equal(S.foot, null); assert.equal(S.patrol.length, 0); if (S.down) { from ||= S.time; most = Math.max(most, S.down); t = S.time; } else if (from) break; }
  const got = [most, S.B.V, S.d - d0, S.hp].map((v) => +v.toFixed(3)); say('race', JSON.stringify(got)); assert.ok(!ev.some((e) => ['afoot', 'mount', 'bowled'].includes(e.type))); assert.deepEqual(got, RACE);
});
console.log(failed ? `foot: ${failed} FAILED, ${n} ok` : `foot: ${n} checks ok`); process.exit(failed ? 1 : 0);
