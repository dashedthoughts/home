// Tilt to steer, on made-up phones: every way the page can stand, every grip, a shaking hand, and permission given, refused or missing.
import assert from 'node:assert/strict'; import { upFrom, upFromPull, leanOf, axisOf, createWheel, createTilt, DEAD, FULL } from '../src/lib/tilt.js';
const MOST = 30, R = Math.PI / 180, /* degrees: no grip may ask for more than MOST */ near = (a, b, e, m) => assert.ok(Math.abs(a - b) <= e, `${m}: ${a.toFixed(3)}, not ${b}`), sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// ---- a real phone in the hand. World: x to the player's right, y up, z towards the player. Its own axes are turned with the hand, and the three angles are read off as a browser gives them
const mul = (A, B) => A.map((r) => B[0].map((_, j) => r.reduce((s, v, k) => s + v * B[k][j], 0)));
const rx = (d) => { const c = Math.cos(d * R), s = Math.sin(d * R); return [[1, 0, 0], [0, c, -s], [0, s, c]]; }, rz = (d) => { const c = Math.cos(d * R), s = Math.sin(d * R); return [[c, -s, 0], [s, c, 0], [0, 0, 1]]; };
/** angle: how the page stands (90: the phone's top points left). back: 0 the glass upright before you, 90 flat on its back. wheel: turned clockwise like a steering wheel. dip: right side down like a tray */
const phone = ({ angle = 0, back = 0, wheel = 0, dip = 0 }) => mul(rz(-dip), mul(rx(-back), mul(rz(-wheel), rz(angle))));
/** up (world y) along the phone's own x, y, z */
const upOf = (M) => [M[1][0], M[1][1], M[1][2]];
/** beta -180..180 and gamma -90..90, which is where the angles jump */
const angles = ([x, y, z]) => { let g = Math.atan2(-x, z) / R, b = Math.asin(Math.max(-1, Math.min(1, y))) / R; if (g >= 90 || g < -90) { g += g >= 90 ? -180 : 180; b = (b >= 0 ? 180 : -180) - b; } return [b, g]; };
const lean = (o) => { const [b, g] = angles(upOf(phone(o))); return leanOf(upFrom(b, g), o.angle || 0); };

// ---- signs, all four ways round, every grip
for (const angle of [0, 90, 180, 270]) for (const back of [0, 20, 45, 60, 89.9, 90, 110, -20]) {
  const at = `page at ${angle}, leaning back ${back}`;
  near(lean({ angle, back }), 0, 1e-6, `${at}: level is straight`);
  assert.ok(lean({ angle, back, dip: 20 }) > 14, `${at}: right side down goes right`); assert.ok(lean({ angle, back, dip: -20 }) < -14, `${at}: left side down goes left`);
  if (Math.abs(back) <= 60) { assert.ok(lean({ angle, back, wheel: 20 }) > 9, `${at}: turned clockwise goes right`); near(lean({ angle, back, wheel: 20 }), -lean({ angle, back, wheel: -20 }), 1e-6, 'both sides alike'); }
}
near(lean({ angle: 90, wheel: 25 }), 25, 1e-6, 'upright it is the turn of the wheel');
for (const angle of [0, 90, 270]) for (const back of [0, 15, 30, 45]) assert.equal(axisOf(lean({ angle, back, wheel: MOST })) > 0.99, true, `full lock within ${MOST} degrees leaning back ${back}`);
for (const back of [0, 30, 60, 90]) assert.ok(axisOf(lean({ angle: 90, back, dip: MOST })) === 1 && axisOf(lean({ angle: 90, back, dip: 12 })) < 0.7, `as a tray, leaning back ${back}`);

// ---- no jump where the three angles jump: through upright, through flat, slowly, at every way round
for (const angle of [0, 90, 180, 270]) for (const turn of [-24, -3, 0, 3, 24]) { let was = null; for (let back = -30; back <= 120; back += 0.25) { const l = lean({ angle, back, dip: turn }); if (was !== null) assert.ok(Math.abs(l - was) < 0.4, `page at ${angle}, dip ${turn}: jumps at ${back}`); was = l; } }
{ let was = null; for (let w = -60; w <= 60; w += 0.5) { const l = lean({ angle: 0, wheel: w }); if (was !== null) assert.ok(l > was && l - was < 0.6, `the wheel goes round evenly at ${w}`); was = l; } }
// Safari's angles tremble when the phone stands upright (beta 90): gamma means nothing there
near(leanOf(upFrom(90, 70), 0), 0, 0.01, 'upright, gamma astray'); near(leanOf(upFrom(89.8, -80), 0), 0, 0.3, 'nearly upright, gamma astray');
// gravity alone, both ways of counting
{ const u = upOf(phone({ angle: 270, back: 40, wheel: 15 })), g = u.map((v) => v * 9.81); near(leanOf(upFromPull(...g), 270), leanOf(u, 270), 1e-6, 'from the movement sensor'); near(leanOf(upFromPull(...g.map((v) => -v), true), 270), leanOf(u, 270), 1e-6, 'the same on an iPhone'); assert.equal(upFromPull(0.1, 0.2, 0.1), null, 'falling: no up'); }

// ---- the curve
assert.equal(axisOf(DEAD), 0); assert.equal(axisOf(-DEAD * 0.9), 0); assert.equal(axisOf(FULL), 1); assert.equal(axisOf(-FULL), -1); assert.equal(axisOf(80), 1);
{ let was = 0; for (let d = 0; d <= 40; d += 0.1) { const v = axisOf(d); assert.ok(v >= was && v - was < 0.01, 'no step in it'); near(axisOf(-d), -v, 1e-12, 'odd'); was = v; } assert.ok(axisOf(6) < 0.13 && axisOf(13) > 0.3 && axisOf(13) < 0.5, 'gentle round the middle'); }

// ---- over time: grip, noise, delay, turning the page
const run = (W, o, ms, t0 = 0, shake = 0) => { let v = 0, all = []; for (let t = t0; t < t0 + ms; t += 1000 / 60) { const u = upOf(phone(o)); v = W.read(u.map((x) => x + shake * Math.sin(t * 1.7) * Math.cos(t * 0.61)), o.angle || 0, t); all.push(v); } return { v, all }; };
{ const W = createWheel(); assert.equal(run(W, { angle: 90, back: 35, wheel: 8 }, 500).v, 0, 'the first grip is straight ahead'); assert.ok(run(W, { angle: 90, back: 35, wheel: 20 }, 300, 500).v > 0.2, 'and right of it is right'); assert.ok(run(W, { angle: 90, back: 35, wheel: -4 }, 300, 800).v < -0.2); W.straight(); assert.equal(run(W, { angle: 90, back: 35, wheel: -4 }, 100, 1100).v, 0, 'set straight'); }
{ const W = createWheel(); const r = run(W, { angle: 90, back: 30 }, 2000, 0, 0.012); assert.ok(r.all.every((v) => v === 0), 'a shaking hand drives straight on'); }
{ const W = createWheel(); run(W, { angle: 90 }, 300); const r = run(W, { angle: 90, wheel: 12 }, 400, 300), n = r.all.findIndex((v) => v > r.v * 0.63); assert.ok((n + 1) * (1000 / 60) <= 50, 'it answers within 50 ms'); }
{ const W = createWheel(); run(W, { angle: 90 }, 300); const r = run(W, { angle: 0, wheel: 48 }, 290, 300); assert.ok(r.all.every((v) => v === 0), 'the page turns round: nobody steers for 300 ms'); assert.equal(run(W, { angle: 0 }, 500, 600).v, 0, 'and level is straight'); assert.ok(run(W, { angle: 0, wheel: 15 }, 300, 1100).v > 0.3); }
{ // a phone upright, turned too far in a right-hand corner: the page flips to landscape, where the same grip leans 35 degrees to the left
  const W = createWheel(), far = { angle: 270, back: 20, wheel: -35 }; run(W, { back: 20 }, 300); assert.equal(run(W, { back: 20, wheel: 50 }, 300, 300).v, 1); assert.ok(lean(far) < -FULL);
  assert.ok(run(W, far, 1500, 600).all.every((v) => v === 0), 'it never throws the wheel the other way'); assert.equal(run(W, { ...far, wheel: 0 }, 400, 2100).v, 0); assert.equal(run(W, { ...far, wheel: 30 }, 300, 2500).v, 1, 'near level it steers again');
}

// ---- the browser's part, with a made-up window
function world({ orientation = true, motion = true, ask = null, angle = 0 } = {}) {
  const w = new EventTarget(), d = new EventTarget(), G = globalThis, kind = () => { const k = class {}; if (ask) k.requestPermission = () => { G.asked = (G.asked || 0) + 1; return ask(); }; return k; }; d.hidden = false; G.asked = 0;
  for (const n of ['addEventListener', 'removeEventListener', 'dispatchEvent']) G[n] = w[n].bind(w);
  G.document = d; G.screen = { orientation: { angle } }; G.DeviceOrientationEvent = orientation ? kind() : undefined; G.DeviceMotionEvent = motion ? kind() : undefined;
  const got = [], states = []; return {
    d, got, states, T: createTilt({ onAxis: (v) => got.push(v), onState: (s) => states.push(s) }), get v() { return got.at(-1) ?? 0; }, turn: (a) => { G.screen.orientation.angle = a; },
    hold: async (o, ms = 200) => { for (let t = 0; t < ms; t += 16) { const [beta, gamma] = angles(upOf(phone(o))), e = new Event('deviceorientation'); G.dispatchEvent(Object.assign(e, { alpha: 0, beta, gamma })); await sleep(16); } },
    pull: async (o, ms, k = 9.81) => { for (let t = 0; t < ms; t += 16) { const [x, y, z] = upOf(phone(o)).map((v) => v * k); G.dispatchEvent(Object.assign(new Event('devicemotion'), { accelerationIncludingGravity: { x, y, z } })); await sleep(16); } },
  };
}
{ // Android: nothing to ask
  const P = world({ angle: 90 }), on = P.T.start(); assert.deepEqual(P.states, ['asking']); await P.hold({ angle: 90, back: 30 }); assert.equal(await on, 'on'); assert.deepEqual(P.states, ['asking', 'on']); assert.equal(P.v, 0);
  await P.hold({ angle: 90, back: 30, wheel: 20 }); assert.ok(P.v > 0.4, 'steers right'); await sleep(200); assert.ok(P.v > 0.4, 'a phone held quite still keeps its turn'); await P.hold({ angle: 90, back: 30, wheel: -30 }); assert.ok(P.v < -0.9, 'steers left');
  P.d.hidden = true; P.d.dispatchEvent(new Event('visibilitychange')); assert.equal(P.v, 0, 'page away: straight'); await P.hold({ angle: 90, wheel: 25 }, 60); assert.equal(P.v, 0); P.d.hidden = false; await P.hold({ angle: 90, back: 30, wheel: 20 }); assert.ok(P.v > 0.4, 'and back');
  P.turn(0); await P.hold({ angle: 0, wheel: 50 }, 150); assert.equal(P.v, 0, 'the page turned round'); await P.hold({ angle: 0, wheel: 20 }, 350); assert.ok(P.v > 0.4);
  P.T.stop(); assert.equal(P.v, 0); assert.equal(P.states.at(-1), 'off'); const n = P.got.length; await P.hold({ wheel: 20 }, 60); assert.equal(P.got.length, n, 'stopped is stopped');
  const again = P.T.start(); await P.hold({ angle: 0 }, 60); assert.equal(await again, 'on'); P.T.stop();
}
{ // iPhone, allowed: asked once, in the tap itself
  let yes; const P = world({ ask: () => new Promise((r) => { yes = r; }) }), a = P.T.start(); assert.equal(globalThis.asked, 1, 'asked before anything is waited for'); assert.equal(P.T.start(), a, 'a second tap does not ask twice'); await sleep(1200); assert.deepEqual(P.states, ['asking'], 'reading the question takes as long as it takes');
  yes('granted'); await sleep(5); await P.hold({ wheel: 5 }, 60); assert.equal(await a, 'on'); P.T.stop();
}
for (const [n, ask] of [['no', () => Promise.resolve('denied')], ['not from a tap', () => Promise.reject(new Error('NotAllowedError'))], ['throws', () => { throw new Error('x'); }]]) { const P = world({ ask }); assert.equal(await P.T.start(), 'refused', n); assert.deepEqual(P.states, ['asking', 'refused']); await P.hold({ wheel: 20 }, 40); assert.equal(P.got.length, 0); }
{ const P = world({ orientation: false, motion: false }); assert.equal(await P.T.start(), 'missing', 'no such thing'); }
{ const P = world(), t = performance.now(), on = P.T.start(); globalThis.dispatchEvent(Object.assign(new Event('deviceorientation'), { alpha: null, beta: null, gamma: null })); assert.equal(await on, 'missing', 'a laptop answers with nothing in it'); near(performance.now() - t, 1000, 200, 'within about a second'); assert.deepEqual(P.states, ['asking', 'missing']); }
{ // the road is being laid and the page hears nothing for longer than a second: the sensor is not to blame
  const P = world({ angle: 90 }), on = P.T.start(); await sleep(5); const t = performance.now(); while (performance.now() - t < 1300); await sleep(150); await P.hold({ angle: 90 }, 60); assert.equal(await on, 'on', 'a busy page'); P.T.stop();
}
{ // set straight while the phone lies quite still and sends nothing: that grip counts, not the next one
  const P = world({ angle: 90 }), on = P.T.start(); await P.hold({ angle: 90, back: 30 }); await on; await P.hold({ angle: 90, back: 30, wheel: 12 }); assert.ok(P.v > 0.1); await sleep(700); P.T.straight(); assert.equal(P.v, 0, 'straight at once'); await P.hold({ angle: 90, back: 30, wheel: 32 }); assert.ok(P.v > 0.4, 'and the turn after it counts from there'); P.T.stop();
}
{ const P = world(), on = P.T.start(); P.T.stop(); assert.equal(await on, 'off', 'stopped while it waited'); assert.deepEqual(P.states, ['asking', 'off']); await sleep(1100); assert.deepEqual(P.states, ['asking', 'off']); }
{ let yes; const P = world({ ask: () => new Promise((r) => { yes = r; }) }), on = P.T.start(); P.T.stop(); yes('granted'); assert.equal(await on, 'off', 'stopped while it asked'); await P.hold({ wheel: 20 }, 40); assert.equal(P.got.length, 0); }
{ const P = world({ angle: 270 }), on = P.T.start(); await P.pull({ angle: 270, back: 30 }, 600); assert.equal(await on, 'on', 'gravity alone will do'); await P.pull({ angle: 270, back: 30, wheel: 20 }, 200); assert.ok(P.v > 0.4); P.T.stop(); }
{ Object.defineProperty(globalThis, 'navigator', { value: { vendor: 'Apple Computer, Inc.' }, configurable: true }); const P = world({ angle: 90, ask: async () => 'granted' }), on = P.T.start(); await P.pull({ angle: 90, back: 30 }, 600, -9.81); assert.equal(await on, 'on'); await P.pull({ angle: 90, back: 30, wheel: 20 }, 200, -9.81); assert.ok(P.v > 0.4, 'an iPhone counts gravity the other way round'); P.T.stop(); }
console.log('ok: turning the phone clockwise steers right, however it is held');
