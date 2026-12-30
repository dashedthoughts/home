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
  hipX: [9.5, 0.95], hipY: [13, 0.8], hipZ: [7.5, 0.95], hipRoll: [9, 0.95], hipYaw: [8.5, 0.95],
  chestX: [8, 0.88], pitch: [8.5, 0.82], chestRoll: [8, 0.9], chestYaw: [8, 0.9],
  headX: [10, 0.9], nod: [13, 0.9], level: [15, 0.95], look: [11, 0.95],
  kneeL: [9, 0.9], kneeR: [9, 0.9], footL: [7.5, 1], footR: [7.5, 1], elbow: [9, 0.9], crane: [10, 0.95],
};
export const NAMES = Object.keys(PARTS);

/**
 * What he wants, all of it blended by weights that change without a step.
 * i: V m/s · throttle, brake 0..1 · lean radians, right + · rate = how fast it changes · up = the front wheel off the road, radians · side = the foot he puts down (-1 left)
 * All places are shares or radians, measured from how he sits when he just rides: hipX, chestX, headX 1 = as far off as this machine lets him.
 */
export function wish(i, at = null, o = {}) {
  const V = Math.max(0, i.V || 0), lean = i.lean || 0, rate = i.rate || 0, side = i.side || -1;
  const stand = 1 - ss(0.4, 3.4, V), ahead = clamp((lean + rate * 0.2) / FULL, -1, 1), k = clamp(lean / FULL, -1, 1), off = Math.abs(ahead), moving = 1 - stand;
  const wheel = ss(0.2, 0.7, i.up || 0), slow = clamp(i.brake || 0, 0, 1) * moving, tuck = ss(34, 58, V) * ss(0.35, 0.9, i.throttle || 0) * (1 - ss(0.12, 0.45, Math.abs(lean))) * (1 - slow) * (1 - wheel);
  const cross = ss(0.7, 2.6, Math.abs(rate)) * (1 - ss(0.3, 0.75, Math.abs(lean))) * moving; // from one side to the other he stands on the pegs for a moment
  // each link looks at where the one before it is by now, not at where it is going: so they go one after the other
  const hip = at ? at.hipX : ahead, chest = at ? at.chestX : ahead;
  o.hipX = ahead * moving; o.hipY = 0.05 * cross + 0.02 * wheel; o.hipZ = 0.07 * tuck + 0.02 * wheel - 0.03 * slow - 0.1 * stand; /* waiting he slides up to the tank */
  o.hipRoll = -0.1 * ahead * moving; o.hipYaw = 0.16 * ahead * moving;
  o.chestX = mix(hip, ahead, 0.35) * moving; o.pitch = 0.62 * stand + 0.34 * slow * (1 - 0.55 * off) + 0.14 * cross + 0.24 * wheel - 0.24 * tuck - 0.05 * off;
  o.chestRoll = 0.2 * hip * moving; o.chestYaw = 0.2 * hip * moving;
  o.headX = mix(chest, ahead, 0.4) * moving; o.level = 0.72 * Math.tanh((lean * 0.78) / 0.72); o.look = 0.62 * ahead * moving; o.nod = -0.75 * o.pitch * (1 - wheel) - 0.62 * wheel * (i.up || 0) - 0.05 * off + 0.1 * tuck;
  // the knee on the inside opens, the one outside stays on the tank. Hard on the brakes and about to turn he lets the inside foot go for a moment
  const dangle = slow * ss(0.1, 0.3, off) * (1 - ss(0.45, 0.8, Math.abs(k)));
  o.kneeR = Math.max(0, ahead) * moving; o.kneeL = Math.max(0, -ahead) * moving; o.footR = side > 0 ? stand : 0; o.footL = side < 0 ? stand : 0; if (ahead > 0) o.footR = Math.max(o.footR, 0.3 * dangle); else o.footL = Math.max(o.footL, 0.3 * dangle);
  o.elbow = 0.35 * slow + 0.3 * off - 0.6 * tuck; o.crane = tuck - 0.5 * stand - 0.3 * slow; return o;
}

/** a rider. step(input, dt) moves him on and hands back where he is; rest(input) puts him there at once */
export function createRide() {
  const now = {}, was = {}, v = {}, out = {}, want = {}, last = { V: 0, throttle: 0, brake: 0, lean: 0, up: 0, bump: 0, rate: 0 }, cur = { ...last, side: -1 }; let left = 0, clock = 0, fresh = true;
  for (const n of NAMES) now[n] = was[n] = v[n] = out[n] = 0;
  const KEYS = ['V', 'throttle', 'brake', 'lean', 'up', 'bump'];
  function rest(i = {}) { for (const k of KEYS) last[k] = i[k] || 0; last.rate = 0; left = 0; fresh = false; const w = wish({ ...last, side: i.side }, null, want); for (const n of NAMES) { now[n] = was[n] = out[n] = w[n]; v[n] = 0; } return out; }
  function step(i, dt) {
    if (fresh) rest(i); if (!(dt > 0)) return out; dt = Math.min(dt, 0.1); const from = { ...last }, rate = (((i.lean || 0) - from.lean) / dt), long = clamp(((i.V || 0) - from.V) / dt, -14, 12); left += dt; const all = left; cur.side = i.side || -1;
    while (left >= STEP) {
      left -= STEP; clock += STEP; const t = clamp(1 - left / Math.max(dt, STEP), 0, 1); for (const k of KEYS) cur[k] = mix(from[k], i[k] || 0, t);
      const r0 = last.rate; last.rate += (rate - last.rate) * (1 - Math.exp(-STEP * 14)); cur.rate = last.rate; const turn = clamp((last.rate - r0) / STEP, -14, 14), w = wish(cur, now, want), calm = i.calm ? 0 : 1, wind = Math.min(1, (cur.V / 70) ** 2);
      for (const n of NAMES) {
        const [f, z] = PARTS[n]; let push = 0;
        if (n === 'pitch') push = long * 0.55 * calm + wind * 2.2 * (now.pitch + 0.15); // on the brakes his chest wants to go forward and down, under power back and up; the wind lifts it
        else if (n === 'chestX') push = -turn * 0.32 * calm; else if (n === 'headX') push = -turn * 0.2 * calm; else if (n === 'nod') push = -long * 0.35 * calm; else if (n === 'hipY') push = cur.bump * 1.6 * calm; else if (n === 'hipZ') push = -long * 0.1 * calm;
        was[n] = now[n]; v[n] += (f * f * (w[n] - now[n]) - 2 * z * f * v[n] + push) * STEP; now[n] += v[n] * STEP;
      }
    }
    void all; for (const k of KEYS) last[k] = i[k] || 0; const t = left / STEP; for (const n of NAMES) out[n] = mix(was[n], now[n], t); return out;
  }
  return { step, rest, get state() { return out; }, get clock() { return clock; }, forget() { fresh = true; } };
}
