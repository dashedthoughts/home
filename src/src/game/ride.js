// How a rider moves on his machine: numbers only, no drawing (render/saddle.js puts a body on them). test/ride.test.mjs runs all of it.
// His hips, chest and head hang one behind the other on springs and dampers. What the road does pushes them, and his muscles draw them to where he wants to be.
// Nothing here jumps: a new wish only moves the place a spring draws to. It runs in steps of its own, so 30 and 144 pictures a second see the same man.
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), mix = (a, b, t) => a + (b - a) * t, ss = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

/** one step of his own clock, seconds */
export const STEP = 1 / 240;
/** the lean (radians) at which he hangs off as far as he goes */
export const FULL = 0.85;

/** what moves, how fast it follows (radians a second) and how well it is damped (1 = no overshoot at all). The hips lead, the chest is heavier and later, the head is quick */
const PARTS = {
  hipX: [14, 0.95], hipY: [13, 0.8], hipZ: [7.5, 0.95], hipRoll: [12, 0.95], hipYaw: [11, 0.95],
  chestX: [9.5, 0.88], pitch: [8.5, 0.82], chestRoll: [8, 0.9], chestYaw: [8, 0.9],
  headX: [10, 0.9], nod: [13, 0.9], level: [15, 0.95], look: [11, 0.95],
  stand: [6.5, 1], ease: [5, 1], kneeL: [9, 0.9], kneeR: [9, 0.9], footL: [7.5, 1], footR: [7.5, 1], elbow: [9, 0.9], crane: [10, 0.95], curl: [8.5, 0.95],
};
export const NAMES = Object.keys(PARTS);

/**
 * The lean you see has a weight: from one side right over to the other takes 0.6 s and it never swings past. The rules lean the machine as fast as they like, the way it steers and what it can do is theirs alone.
 * o = whose lean (it is kept on o.heavy_), to = the lean of the rules, radians
 * gain, most, soft: how eagerly it follows, radians a second at the most, and how softly it sets off. The race of light goes over like a blade (LIGHT_WEIGHT)
 */
export function heavy(o, to, dt, gain = 11, most = 3.3, soft = HEAVY) {
  const h = (o.heavy_ ||= { x: to, v: 0, to, left: 0 }); h.to = to; if (!(dt > 0)) return h.x; h.left += Math.min(dt, 0.1);
  while (h.left >= STEP) { h.left -= STEP; h.v += (clamp((to - h.x) * gain, -most, most) - h.v) * soft; h.x += h.v * STEP; } return h.x + h.v * h.left;
}
const HEAVY = 1 - Math.exp(-STEP * 46);
export const LIGHT_WEIGHT = [22, 8, 1 - Math.exp(-STEP * 90)];

/**
 * What he wants, all of it blended by weights that change without a step.
 * i: V m/s · throttle, brake 0..1 · lean radians, right + · rate = how fast it changes · up = the front wheel off the road, radians · side = the foot he puts down (-1 left) · ease 1 = he waits for nothing: a hand on his thigh
 * to = the lean he is asking the machine for, when it is not there yet
 * All places are shares or radians, measured from how he sits when he just rides: hipX, chestX, headX 1 = as far off as this machine lets him.
 */
export function wish(i, at = null, o = {}) {
  const V = Math.max(0, i.V || 0), lean = i.lean || 0, rate = i.rate || 0, side = i.side || -1;
  const stand = 1 - ss(0.4, 3.4, V), ahead = clamp((i.to ?? lean + rate * 0.2) / FULL, -1, 1) /* where he is going with it */, k = clamp(lean / FULL, -1, 1), off = Math.abs(ahead), moving = 1 - stand;
  const wheel = ss(0.2, 0.7, i.up || 0), slow = clamp(i.brake || 0, 0, 1) * moving, tuck = ss(34, 58, V) * ss(0.35, 0.9, i.throttle || 0) * (1 - ss(0.12, 0.45, Math.abs(lean))) * (1 - slow) * (1 - wheel);
  const cross = ss(0.7, 2.6, Math.abs(rate)) * (1 - ss(0.3, 0.75, Math.abs(lean))) * moving; // from one side to the other he stands on the pegs for a moment
  // each link looks at where the one before it is by now, not at where it is going: so they go one after the other
  const hip = at ? at.hipX : ahead, chest = at ? at.chestX : ahead;
  o.hipX = ahead * moving; o.hipY = 0.05 * cross + 0.02 * wheel; o.hipZ = 0.1 * tuck - 0.03 * wheel + 0.09 * slow * (1 - off) - 0.2 * stand; /* lying down and on the brakes he pushes himself back in the seat, waiting he slides up to the tank */
  o.hipRoll = -0.1 * ahead * moving; o.hipYaw = 0.16 * ahead * moving;
  o.chestX = mix(hip, ahead, 0.35) * moving; o.ease = stand * (i.ease || 0); o.stand = stand; /* 1 = upright on the seat, whatever the machine asks of him when it moves */ o.pitch = 0.25 * slow * (1 - 0.55 * off) + 0.14 * cross - 0.14 * wheel - 0.33 * tuck + 0.19 * off; o.curl = 0.24 * tuck + 0.2 * off + 0.16 * wheel + 0.06 * slow; /* his back is round: the hips lie over less than the chest */
  o.chestRoll = 0.2 * hip * moving; o.chestYaw = 0.2 * hip * moving;
  o.headX = mix(chest, ahead, 0.4) * moving; o.level = 0.72 * Math.tanh((lean * 0.78) / 0.72); o.look = 0.62 * ahead * moving + 0.2 * o.ease * side; o.nod = -0.75 * o.pitch * (1 - wheel) - 0.85 * wheel * (i.up || 0) - 0.05 * off + 0.1 * tuck;
  // the knee on the inside opens, the one outside stays on the tank. Hard on the brakes and about to turn he lets the inside foot go for a moment
  const dangle = slow * ss(0.1, 0.3, off) * (1 - ss(0.45, 0.8, Math.abs(k)));
  o.kneeR = Math.max(0, ahead) * moving; o.kneeL = Math.max(0, -ahead) * moving; o.footR = side > 0 ? stand : 0; o.footL = side < 0 ? stand : 0; if (ahead > 0) o.footR = Math.max(o.footR, 0.3 * dangle); else o.footL = Math.max(o.footL, 0.3 * dangle);
  o.elbow = 0.35 * slow + 0.3 * off - 0.6 * tuck; o.crane = tuck - 0.5 * stand - 0.3 * slow; return o;
}

/** at ease nobody is a statue: he breathes, looks about, and every now and then shifts his weight. s = where he waits, t = seconds he has been there. The same t gives the same man */
export function alive(s, t, o = {}) {
  Object.assign(o, s); const e = s.ease || 0, w = (a, b) => Math.sin(t * a + b), breath = w(1.55, 0), n = Math.floor(t / 9), u = t / 9 - n, to = (k) => (k < 1 ? 0 : [1, -0.7, 0.4, -1, 0.6][k % 5]), look = (k) => [0, 0.34, 0.1, -0.42, 0.2, -0.12][k % 6], g = t / 5.2, k = Math.floor(g);
  o.pitch += 0.011 * breath * e; o.nod += (-0.03 * breath + 0.05 * w(0.37, 1)) * e; o.sway = mix(to(n), to(n + 1), ss(0.72, 0.9, u)) * e; o.pitch += 0.03 * Math.sin(Math.PI * ss(0.7, 0.94, u)) * e;
  o.look += (mix(look(k), look(k + 1), ss(0.8, 0.96, g - k)) + 0.03 * w(0.53, 2)) * e; o.level += 0.03 * w(0.29, 0.5) * e; o.elbow += 0.04 * breath * e; return o;
}

const KEYS = ['V', 'throttle', 'brake', 'lean', 'up', 'bump', 'to'], FREQ = NAMES.map((n) => PARTS[n][0]), DAMP = NAMES.map((n) => PARTS[n][1]), EASE = 1 - Math.exp(-STEP * 14), [HIPX, HIPY, HIPZ, CHESTX, PITCH, HEADX, NOD] = ['hipX', 'hipY', 'hipZ', 'chestX', 'pitch', 'headX', 'nod'].map((n) => NAMES.indexOf(n));
const read = (i, k) => (k === 6 ? i.to ?? i.lean ?? 0 : i[KEYS[k]] || 0);
/** a rider. step(input, dt) moves him on and hands back where he is; rest(input) puts him there at once */
export function createRide() {
  const M = NAMES.length, now = new Float64Array(M), was = new Float64Array(M), v = new Float64Array(M), out = {}, want = {}, seen = { hipX: 0, chestX: 0 }, last = new Float64Array(KEYS.length), from = new Float64Array(KEYS.length), cur = { V: 0, throttle: 0, brake: 0, lean: 0, up: 0, bump: 0, to: 0, rate: 0, side: -1, ease: 0 }; let turning = 0, left = 0, clock = 0, fresh = true;
  for (const n of NAMES) out[n] = want[n] = 0;
  function rest(i = {}) { for (let k = 0; k < KEYS.length; k++) last[k] = cur[KEYS[k]] = read(i, k); cur.rate = turning = 0; cur.side = i.side || -1; cur.ease = i.ease || 0; left = 0; fresh = false; wish(cur, null, want); for (let n = 0; n < M; n++) { out[NAMES[n]] = now[n] = was[n] = want[NAMES[n]]; v[n] = 0; } return out; }
  function step(i, dt) {
    if (fresh) rest(i); if (!(dt > 0)) return out; dt = Math.min(dt, 0.1); from.set(last); const rate = ((i.lean || 0) - from[3]) / dt, long = clamp(((i.V || 0) - from[0]) / dt, -14, 12), calm = i.calm ? 0 : 1; left += dt; cur.side = i.side || -1; cur.ease = i.ease || 0;
    while (left >= STEP) {
      left -= STEP; clock += STEP; const t = clamp(1 - left / Math.max(dt, STEP), 0, 1); for (let k = 0; k < KEYS.length; k++) cur[KEYS[k]] = mix(from[k], read(i, k), t); if (i.to === undefined) cur.to = undefined;
      const r0 = turning; turning += (rate - turning) * EASE; cur.rate = turning; const turn = clamp((turning - r0) / STEP, -14, 14), wind = Math.min(1, (cur.V / 70) ** 2); seen.hipX = now[HIPX]; seen.chestX = now[CHESTX]; wish(cur, seen, want);
      for (let n = 0; n < M; n++) { const f = FREQ[n], p = now[n]; was[n] = p; v[n] += (f * f * (want[NAMES[n]] - p) - 2 * DAMP[n] * f * v[n]) * STEP; }
      // on the brakes his chest wants to go forward and down, under power back and up; the wind lifts it; the road comes up through the seat
      v[PITCH] += (long * 0.55 * calm + wind * 2.2 * (now[PITCH] + 0.15)) * STEP; v[CHESTX] -= turn * 0.32 * calm * STEP; v[HEADX] -= turn * 0.2 * calm * STEP; v[NOD] -= long * 0.35 * calm * STEP; v[HIPY] += cur.bump * 1.6 * calm * STEP; v[HIPZ] -= long * 0.1 * calm * STEP;
      for (let n = 0; n < M; n++) now[n] += v[n] * STEP;
    }
    for (let k = 0; k < KEYS.length; k++) last[k] = read(i, k); const t = left / STEP; for (let n = 0; n < M; n++) out[NAMES[n]] = mix(was[n], now[n], t); return out;
  }
  return { step, rest, get state() { return out; }, get clock() { return clock; }, forget() { fresh = true; } };
}
