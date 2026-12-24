// Two levers beside the wheel and the hand that works them. The left hand lives on the wheel. It opens, comes away from the rim, takes the gear lever,
// throws it and goes back; or it takes the handbrake, hauls it in and holds it there. The other hand never leaves the wheel.
// Levers, rods, hand and sleeve lie in one mesh, so they cost the one draw the sleeve cost before. Their points are moved here, a few thousand at most.
// Car space: forward is -z, right is +x, metres. A lever's own space: its pivot is the origin, y runs up it, z towards the driver.
import { THREE, Parts, S, mat4, clamp, mix } from './kit.js';
import { hand } from './hands.js';

const WRIST = [[0, 0.9, 0.935], [0.034, 0.867, 0.958]]; // for the gear lever and for the handbrake: over which part of the way the wrist turns, how wide the hand opens
const V = (a) => new THREE.Vector3(...a), ONE = V([1, 1, 1]), X1 = V([1, 0, 0]), Z1 = V([0, 0, 1]);
const REACH = { 10: 0.13, 20: 0.16, 21: 0.13, 12: 0.13, 1: 0.16, 2: 0.2 }; // seconds from a to b: key = b * 10 + a. 0 wheel, 1 gear lever, 2 handbrake
const THROW = 0.062, REST = 0.018, OPEN = [0, 0.3, 0.6, 0.9]; // how open the drawn hands are
const ease = (t) => t * t * (3 - 2 * t), OP = 0.21, LAG = 0.043; // the hand opens and closes in the first and last fifth of its way, and stands still for the very start and end of that

/** lever, brake = { parts, at: pivot, lean, swing: radians, hold: height of the hand, pin: height of the rod's pin, rod: Parts from the pin along -z, to: where the rod runs }.
 *  R, r, grip = the wheel as hands() had it */
export function works({ eye, R, r, grip, lever, brake, elbow, arm, off = [0.004, -0.014, 0.12], offB = [-0.043, -0.015, 0.14] }) { // off, offB = how the hand comes away from the rim on its way to the one and to the other
  const all = new Parts(eye), bits = [], add = (list) => { const b = { from: all.c, n: list[0].c, src: list.map((o) => [Float32Array.from(o.p), Float32Array.from(o.n)]), M: new THREE.Matrix4(), dirty: true }; all.join(list[0], new THREE.Matrix4()); bits.push(b); return b; };
  const L = add([lever.parts]), LR = add([lever.rod]), H = add([brake.parts]), HR = add([brake.rod]);
  const flip = new THREE.Matrix4().makeScale(-1, 1, 1), G = add(OPEN.map((o) => new Parts().join(hand(new Parts(), new THREE.Matrix4(), r, o), flip)));
  const sl = new Parts(); sl.tube([[0, 0, 0, 0.78, 0.78], [0, 0, 0.15, 0.98, 0.98], [0, 0, 0.5, 1.12, 1.1], [0, 0, 1, 1.5, 1.45]], S.SLEEVE, 10, 14); const A = add([sl]);
  // where a hand can be: a place and a turn, and the way in and out of it, so that no finger goes through what it holds
  const spot = () => ({ p: new THREE.Vector3(), q: new THREE.Quaternion(), way: new THREE.Vector3() }), spots = [spot(), spot(), spot()], loose = spot(), now = spot();
  const onRim = mat4(-Math.cos(grip) * R, Math.sin(grip) * R, 0, 0, 0, -grip), m = new THREE.Matrix4(), s = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3(), e = new THREE.Euler(), far = new Float32Array(15);
  const st = { at: 0, from: 0, u: 1, open: 0, open0: 0, queue: [], age: 0, thr: null, lev: 0, levV: 0, pull: 0, pullV: 0, tug: 0, held: false, ready: 0, gear: null, wrist: new THREE.Vector3() };

  let top = 1; const swing = (o, x) => m.makeRotationFromEuler(e.set(o.lean + x * o.swing, 0, 0)).setPosition(...o.at).clone();
  const place = () => {
    L.next = swing(lever, st.lev); H.next = swing(brake, st.pull);
    for (const [o, bit, rod, sp] of [[lever, L, LR, spots[1]], [brake, H, HR, spots[2]]]) {
      a.set(0, o.pin, 0).applyMatrix4(bit.next); b.set(...o.to).sub(a).normalize().negate(); rod.next = new THREE.Matrix4().compose(a, new THREE.Quaternion().setFromUnitVectors(Z1, b), ONE);
      sp.p.set(0, o.hold, 0).applyMatrix4(bit.next); sp.q.setFromRotationMatrix(bit.next).multiply(new THREE.Quaternion().setFromAxisAngle(V([0, 1, 0]), o.yaw)); sp.way.set(...o.way).applyQuaternion(sp.q);
    }
  };
  const rim = (W) => { m.multiplyMatrices(W, onRim).decompose(spots[0].p, spots[0].q, s); spots[0].way.set(...(st.at === 2 || st.from === 2 ? offB : off)).applyQuaternion(spots[0].q); };
  const go = (to) => { if (to === st.at) return; if (st.u < 1) { loose.p.copy(now.p); loose.q.copy(now.q); loose.way.set(0, 0, 0); st.from = -1; } else st.from = st.at; st.open0 = st.open; st.T = REACH[to * 10 + st.at] || 0.12; st.at = to; st.u = 0; };

  /** W = the wheel as it stands. d = { gear, hand, eager } */
  st.shown = (g) => { const k = (g === 'R' ? 0 : g) - st.queue.reduce((a, b) => a + b, 0) - (st.thr && st.thr.t < THROW ? st.thr.k : 0); return st.gear == null || !(st.queue.length || st.thr) ? g : k < 1 ? 'R' : k; }; // what a dash may show: the gear the lever has reached, not the one it is on its way to
  function step(W, d, dt) {
    const h = Math.min(dt, 0.05), g = d.gear === 'R' ? 0 : d.gear;
    if (st.gear == null || Math.abs(g - st.gear) > 2) { st.gear = g; st.queue.length = 0; } // set down on the road in some other gear: nothing to do with a lever
    if (g !== st.gear) { st.queue.push(Math.sign(g - st.gear)); if (st.queue.length > 2) st.queue.shift(); st.age = 0; st.gear = g; }
    if (h > 0) {
      if (d.hand && !st.held) st.tug = 1; st.held = !!d.hand; if (st.tug && st.pull > 0.86) st.tug = 0; // even a tap of the key is one honest pull
      const haul = st.held || st.tug; st.age += h; if (st.age > 1.6) st.queue.length = 0;
      st.ready = d.eager ? st.ready + h : Math.max(0, Math.min(st.ready, 0.12) - h); if (st.ready > 1.4) st.ready = 1.4;
      const there = st.u >= 1;
      if (haul || (st.at === 2 && there && st.pull > 0.1)) { if (!st.thr) go(2); } else if (st.thr || st.queue.length || (st.ready > 0 && st.ready < 1.4)) go(1); else if (!(st.at === 1 && st.lev * st.lev > 0.8)) go(0);
      st.u = Math.min(1, st.u + h / (st.T || 1));
      // the gear lever: back is up, forward is down. It is thrown by the hand and comes home on its own spring
      if (st.at === 1 && st.u >= 1 && !st.thr && st.queue.length && Math.abs(st.lev) < 0.2) st.thr = { k: st.queue.shift(), t: 0, x: st.lev };
      if (st.thr) { const o = st.thr; o.t += h; st.lev = mix(o.x, o.k, ease(clamp(o.t / THROW, 0, 1))); st.levV = 0; if (o.t > THROW + REST) st.thr = null; }
      else for (let n = 0; n < 4; n++) { st.levV += (-2600 * st.lev - 58 * st.levV) * h * 0.25; st.lev += st.levV * h * 0.25; }
      const w = haul ? 30 : 24, to = haul && st.at === 2 && st.u >= 1 ? 1 : 0; for (let n = 0; n < 4; n++) { st.pullV += (w * w * (to - st.pull) - 1.7 * w * st.pullV) * h * 0.25; st.pull += st.pullV * h * 0.25; }
    }
    rim(W); place();
    // the hand: out along the way of the place it leaves, in along the way of the place it takes
    const to = spots[st.at], fr = st.from < 0 ? loose : spots[st.from], u = ease(clamp((st.u - LAG) / (1 - 2 * LAG), 0, 1));
    if (st.u >= 1) { now.p.copy(to.p); now.q.copy(to.q); st.open = 0; } else {
      // even along its way: the curve is walked by its length, so the hand swings over in one go and never whips
      a.copy(fr.p).add(fr.way); b.copy(to.p).add(to.way); const pt = (o, t) => { const w = 1 - t; return o.copy(fr.p).multiplyScalar(w * w * w).addScaledVector(a, 3 * w * w * t).addScaledVector(b, 3 * w * t * t).addScaledVector(to.p, t * t * t); };
      let L_ = 0; far[0] = 0; pt(s, 0); for (let i = 1; i < far.length; i++) { pt(now.p, i / (far.length - 1)); L_ += now.p.distanceTo(s); far[i] = L_; s.copy(now.p); } let i = 1; while (i < far.length - 1 && far[i] < u * L_) i++; pt(now.p, (i - 1 + (u * L_ - far[i - 1]) / (far[i] - far[i - 1] || 1)) / (far.length - 1));
      const tk = WRIST[st.at === 2 || st.from === 2 ? 1 : 0], back = st.at === 0, x = back ? 1 - u : u, y = ease(clamp((x - tk[0]) / (tk[1] - tk[0]), 0, 1)); now.q.copy(fr.q).slerp(to.q, back ? 1 - y : y); top = tk[2];
      const o = clamp(st.u / OP, 0, 1), c = clamp((st.u - 1 + OP) / OP, 0, 1); st.open = mix(mix(st.open0, top, ease(o)), 0, ease(c)); }
    G.next = new THREE.Matrix4().compose(now.p, now.q, ONE); G.open = st.open;
    // the sleeve, from the cuff to an elbow that gives a little
    a.set(-0.08, -0.106, 0.094).applyMatrix4(G.next); st.wrist.copy(a); b.copy(elbow); b.x += clamp(a.x - b.x, -0.25, 0.25) * 0.35; b.y += (a.y - elbow.y) * 0.3; b.sub(a); const l = b.length(); A.next = new THREE.Matrix4().compose(a, new THREE.Quaternion().setFromUnitVectors(Z1, b.divideScalar(l)), s.set(arm, arm, l));
    draw();
  }
  let geo = null, P, N;
  function draw() {
    let lo = Infinity; for (const o of bits) { const moved = o.dirty || !o.next.equals(o.M) || (o.src.length > 1 && o.open !== o.was); if (!moved) continue; o.dirty = false; o.M.copy(o.next); o.was = o.open; lo = Math.min(lo, o.from);
      let p = o.src[0], q = p, f = 0; if (o.src.length > 1) { const k = clamp(o.open || 0, 0, 1) * (o.src.length - 1), i = Math.min(o.src.length - 2, Math.floor(k)); f = k - i; p = o.src[i]; q = o.src[i + 1]; }
      const E = o.M.elements, sx = 1 / Math.hypot(E[0], E[1], E[2]), sy = 1 / Math.hypot(E[4], E[5], E[6]), sz = 1 / Math.hypot(E[8], E[9], E[10]), [p0, n0] = p, [p1, n1] = q, at = P.array, an = N.array;
      for (let i = 0, k = o.from * 3; i < o.n * 3; i += 3, k += 3) { let x = p0[i], y = p0[i + 1], z = p0[i + 2], c = n0[i], d = n0[i + 1], w = n0[i + 2]; if (f) { x += (p1[i] - x) * f; y += (p1[i + 1] - y) * f; z += (p1[i + 2] - z) * f; c += (n1[i] - c) * f; d += (n1[i + 1] - d) * f; w += (n1[i + 2] - w) * f; }
        at[k] = E[0] * x + E[4] * y + E[8] * z + E[12]; at[k + 1] = E[1] * x + E[5] * y + E[9] * z + E[13]; at[k + 2] = E[2] * x + E[6] * y + E[10] * z + E[14]; c *= sx; d *= sy; w *= sz; an[k] = E[0] * c + E[4] * d + E[8] * w; an[k + 1] = E[1] * c + E[5] * d + E[9] * w; an[k + 2] = E[2] * c + E[6] * d + E[10] * w; } }
    if (lo < Infinity) for (const o of [P, N]) { o.clearUpdateRanges(); o.addUpdateRange(lo * 3, o.array.length - lo * 3); o.needsUpdate = true; } // the levers come first: while they stand still only the hand is sent
  }
  // the shade in the creases is worked out once, with everything standing where it rests
  all.bake({ cell: 0.007, reach: 6, strength: 0.9 }); geo = all.build(); P = geo.attributes.position; N = geo.attributes.normal; P.setUsage(THREE.DynamicDrawUsage); N.setUsage(THREE.DynamicDrawUsage);
  const home = (W) => { step(W, { gear: null, hand: false }, 0); st.gear = null; all.p.length = 0; for (const x of P.array) all.p.push(x); all.n.length = 0; for (const x of N.array) all.n.push(x); };
  return { geometry: geo, step, home, state: st, bits: { lever: L, rod: LR, brake: H, push: HR, hand: G, sleeve: A }, spots };
}
