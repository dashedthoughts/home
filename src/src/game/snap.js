// THE SNAP: a right angle, taken at full speed. It is there in the race of light alone, and only at the corners a map names for it (track/field.js: LESSON, which stands alone and teaches it, and SNAPS, one behind the other).
// Outside each of these corners stands a slab as wide as the road. White: tap (Space, the hand brake) and the machine goes round onto the straight behind it in TURN.time, at the speed you have, with a shove at the end of it.
// Dark: you are too fast. A tap answers all the same: the machine goes round where it has to, wide and sliding, which takes the speed above TURN.dark off it, and there is no shove. NOBODY BRAKES FOR YOU: before the corner the speed is yours, and whoever never taps rides on into the barrier.
// With steering help (a thumb on a phone) it is armed from TURN.arm seconds before, brakes itself to white, and whoever never taps is caught.
// Each turn is one motion in three parts that run into each other: it lies down (TURN.ahead before the nose moves), the nose goes round and the way with it, on a small arc, and it stands up again. Nothing in it jumps: heading, place, lean and lens all begin and end at rest (test/snap-ride.mjs measures it).
// Rules only, no drawing in here. light-race.js owns it, sim.js asks step() before and moved() after a step, blade.js does what the handed back { phi, lean, beta } says.
//
// How a corner is reckoned: two lines, the middle of the straight before it and of the one behind it, and the point where they cross. t = metres past that point along the first line, e = metres outside that line. After the turn t is what e was: how far outside the second line you ride.
import { main, sample, wrap, LAP_LENGTH, SNAPS, LESSON } from './track/circuit.js';

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), gap = (a) => Math.atan2(Math.sin(a), Math.cos(a)), soft = (u) => u * u * (3 - 2 * u), KMH = 3.6;
/** time: seconds the nose takes to come round · ahead: seconds before that in which it lies down and the lens sets off · up: seconds after it until it stands · lean: radians it lies over · lens: seconds the lens takes, in one arc (render/light-view.js)
 *  white: km/h at which a slab turns white, holds: and stays so up to · dark: what is left of more than that when you went round too fast · arm: seconds before the zone from which a tap answers, early: from which it is a hit if the slab is white · late: seconds after the last place to turn at which a tap is still taken: the turn that catches him is the same one so far, and only then costs him anything
 *  brake: m/s², the least and the most it brakes itself with
 *  room: metres left to the barrier · push: seconds of the shove behind it (RIDE.kick) · ease: seconds until the road is yours again · must: km/h above which somebody who has not tapped is caught at the end of the zone, out: km/h he is left with, in: seconds that takes
 *  lead: metres before the zone over which whoever is too far outside is led in */
export const TURN = { time: 0.28, ahead: 0.14, up: 0.17, lean: 0.85, lens: 0.6, white: 245, holds: 270, dark: 285, arm: 2.7, early: 0.35, late: 0.12, brake: [28, 70], room: 1, push: 0.4, ease: 0.48, must: 150, out: 110, in: 0.35, lead: 70 };
/** how far on, as a share of the way ridden, a right angle carries you along the line you come from */
const ON = (() => { let m = 0; for (let i = 0; i < 64; i++) m += Math.cos((Math.PI / 2) * soft((i + 0.5) / 64)); return m / 64; })();

/** where the road is beside a place in the world: { d, x, k, h }, looked for from d on */
const o = {}; function beside(X, Z, d, out = {}) { for (let i = 0; i < 6; i++) { sample(main, wrap(d), o); const a = X - o.x, b = Z - o.z, on = a * Math.sin(o.h) - b * Math.cos(o.h), off = a * Math.cos(o.h) + b * Math.sin(o.h); d += clamp(on / Math.max(0.3, 1 - off * o.k), -12, 12); out.x = off; } out.d = d; out.wl = o.wl; out.wr = o.wr; return out; }
let of = null, list = [];
/** the corners of the map that is loaded, each with what is needed to turn in it. most(e) = how far past the crossing somebody may turn who rides e metres outside, stay = how far to the side there is road behind it, u = how much farther it is to the crossing than along the road to s */
export function corners() {
  if (of === main) return list; of = main; const q = {};
  list = (LESSON ? [LESSON, ...SNAPS] : SNAPS).map((c, n) => {
    const A = sample(main, wrap(c.s - 40), {}), B = sample(main, wrap(c.s + 40), {}), fa = [Math.sin(A.h), -Math.cos(A.h)], fb = [Math.sin(B.h), -Math.cos(B.h)], det = fa[0] * fb[1] - fa[1] * fb[0], u = ((B.x - A.x) * fb[1] - (B.z - A.z) * fb[0]) / det;
    const P = [A.x + fa[0] * u, A.z + fa[1] * u], out = [Math.cos(A.h) * -c.side, Math.sin(A.h) * -c.side], w = Math.min(A.wl, A.wr, B.wl, B.wr) - TURN.room, table = [];
    for (let e = -10; e <= 10; e += 0.5) { let t = -w; for (; t < 12; t += 0.1) { beside(P[0] + fa[0] * t + out[0] * e, P[1] + fa[1] * t + out[1] * e, c.s, q); if (-c.side * q.x > (c.side > 0 ? q.wl : q.wr) - TURN.room) break; } table.push(t - 0.1); }
    const most = (e) => { const i = clamp((e + 10) * 2, 0, table.length - 1.001), j = Math.floor(i); return table[j] + (table[j + 1] - table[j]) * (i - j); }; let edge = 10; while (edge > -9 && most(edge) < -w + 2.4) edge -= 0.1;
    return { id: c.id, n, s: c.s, side: c.side, P, fa, out, stay: sample(main, wrap(c.s + 85), {}).wr - TURN.room, u: u - 40, ha: A.h, hb: A.h + gap(B.h - A.h), w, most, edge, chain: c !== LESSON };
  });
  return list;
}

/** how far outside the second line it is best to come out for whoever comes in e metres outside the first: nearer the middle than he was, and never so far that the barrier is there */
const aimOf = (c, e) => clamp(Math.min(e / 2, c.most(e) - 0.2), -c.stay, c.stay);

export function createSnap({ S, emit }) {
  let L = null, spent = false, n = 0; const at = {};
  const start = (light) => { L = light; spent = false; L.turn = L.slab = L.swing = null; L.chain = 0; L.snaps = 0; };
  /** where you are, seen from corner c */
  function seen(c) { sample(main, wrap(S.d), at); const X = at.x + Math.cos(at.h) * S.x - c.P[0], Z = at.z + Math.sin(at.h) * S.x - c.P[1]; return { t: X * c.fa[0] + Z * c.fa[1], e: X * c.out[0] + Z * c.out[1], h: at.h + S.B.phi }; }
  /** the speed t seconds into a turn: as it was, or on its way down to T.to within T.over seconds */
  const pace = (T, t) => T.V + (T.to - T.V) * soft(clamp((t - T.at) / T.over, 0, 1));
  const slowing = (V, how, free, cap = TURN.holds) => (how === 'caught' ? { V, to: Math.min(V, TURN.out / KMH), over: TURN.in, at: TURN.late } : { V, to: free ? V : Math.min(V, cap / KMH), over: TURN.ease, at: 0 });
  /** how far on you come during a turn that starts now with heading h: along the first line */
  function reach(c, h, T) { const by = gap(c.hb - h), a = h - c.ha; let m = 0; for (let i = 0; i < 10; i++) { const u = (i + 0.5) / 10; m += Math.cos(a + by * soft(u)) * pace(T, u * TURN.time); } return (m / 10) * TURN.time; }
  const lapOf = (d) => gap(((d % LAP_LENGTH) / LAP_LENGTH) * 2 * Math.PI) / (2 * Math.PI) * LAP_LENGTH; // the short way round the lap, + ahead
  const swing = (c) => { if (L.swing?.c !== c || L.swing.t >= TURN.lens) L.swing = { c, t: 0, on: -1, lean: S.B.lean }; L.swing.n = n; }; // the lean and the lens go by one clock. on = seconds since the nose moves, -1 = not yet
  function begin(c, p, V, how, free, cap) { L.turn = { n: c.n, c, how, from: p.h, by: gap(c.hb - p.h), t: 0, ...slowing(V, how, free, cap), off: null, done: 0 }; swing(c); L.turn.free = free; L.turn.cap = cap; L.slab = null; if (how !== 'caught') say(L.turn, V); }
  /** what it has come to: said once, and for whoever is caught only when it is too late to tap */
  function say(T, V) { const c = T.c; T.said = true; if (T.how === 'caught') L.chain = 0; else { L.snaps++; if (c.chain) L.chain = c.n === list.length - 1 ? 0 : L.chain + 1; } emit({ type: 'snap', how: T.how, n: c.n, side: c.side, V, chain: L.chain, d: S.d, x: S.x }); }
  /** how far it lies over: down before the nose moves, up again behind it */
  function lie(c, dt) { const W = L.swing; W.n = n; const r = soft(clamp((W.t += dt) / 0.16, 0, 1)), f = L.turn ? soft(clamp((L.turn.t - TURN.time * 0.55) / (TURN.time * 0.45 + TURN.up), 0, 1)) : 0; return (W.lean * (1 - r) + c.side * TURN.lean * r) * (1 - f); }
  const road = (dt) => { const B = S.B; sample(main, wrap(S.d), at); return sample(main, wrap(S.d + (B.V * Math.cos(B.phi) * dt) / Math.max(0.35, 1 - S.x * at.k)), at); }; // where he will be at the end of this step
  /** before the machine moves: takes the tap, brakes down to white for whoever has tapped, or rides with a thumb or with steering help, and hands back what blade.js must do, or null */
  function step(inp, dt, racing, help) {
    if (!inp.hand) spent = false; const tap = !!inp.hand && !spent, all = corners(); if (!all.length) return null; const B = S.B, V = Math.abs(B.V); n++; if (S.down || (L.swing?.on < 0 && L.swing.n < n - 1)) L.swing = null; // spent: one press answers once, and one that began a little too soon counts from the moment it can
    if (L.turn) {
      const T = L.turn, c = T.c, t = (T.t += dt); if (!T.said) { if (tap && t <= TURN.late) Object.assign(T, slowing(V, 'late', T.free, T.cap), { how: T.white ? 'hit' : 'early', at: t }); if (T.how !== 'caught' || t >= TURN.late) say(T, V); }
      const over = T.how === 'caught' ? 0.5 + TURN.late : TURN.ease; L.swing.on = t; spent ||= tap; inp.hand = false; road(dt); const lean = lie(c, dt);
      if (t < over || (T.off && t < TURN.time + 0.5) || (t < over + 0.4 && Math.abs(at.k) > 0.002)) return { phi: gap(T.from + T.by * soft(clamp(t / TURN.time, 0, 1)) - at.h), lean, beta: T.how === 'caught' ? c.side * 0.95 * Math.sin(Math.PI * clamp((t - TURN.late) / 0.5, 0, 1)) ** 2 : 0 };
      L.turn = null; B.lat = 0;
    } else if (L.swing?.on >= 0 && (L.swing.t += dt) >= TURN.lens) L.swing = null;
    let c = null, far = 1e9; for (const q of all) { const g = lapOf(q.s - S.d); if (g > -12 && g < far) { far = g; c = q; } } if (!c || far > 420 || !racing || S.down) { L.slab = null; return null; }
    if (L.slab?.n !== c.n) L.slab = { n: c.n, white: false, due: null, a: 0 }; const K = L.slab, free = c.chain && L.chain > 0; K.white = free || V * KMH <= (K.white ? TURN.holds : TURN.white); K.far = far; K.slow = false;
    if (help && !K.white && V > 55 && (V * V - 66 * 66) / (2 * 30) > far - 50) { inp.brake = 1; inp.throttle = 0; inp.boost = false; }
    if (far > V * (TURN.arm + 0.2) + TURN.lead + 20) return null;
    const p = seen(c); if (Math.abs(gap(p.h - c.ha)) > 1.2) { K.due = null; return null; } // round it already, on his own
    const e = Math.min(p.e, c.edge), on = p.t + reach(c, p.h, slowing(V, K.due, free, K.cap)), front = -c.w - on, wait = front / Math.max(1, V); // on: how far along the first line he is when he is round, front: metres to where the zone opens
    if (!help && !K.due && p.t + reach(c, p.h, slowing(V, 'hit', true)) > c.most(e) + V * TURN.late) return null; // a hair too late still counts, more is too late: the barrier is his
    if (wait < TURN.arm) inp.hand = false; // from here the hand brake is only the tap
    if (tap && V > 8 && wait <= TURN.arm) { spent = true; if (!K.due) emit({ type: 'armed', n: c.n, side: c.side, white: K.white, V }); if (K.white && wait <= TURN.early) K.due = 'hit'; else K.due ||= 'early'; K.cap = K.white ? TURN.holds : help ? TURN.white : TURN.dark; } // tapped too soon he may tap again when it is white, and that one counts
    if ((K.due || (help && V * KMH > TURN.must)) && front < TURN.lead && p.e > c.edge) { const w = p.e - c.edge; S.x += c.side * Math.min(w, 9 * dt, ((w * V * dt) / (Math.max(0, front) + 4)) * clamp((TURN.lead - front) / 25, 0, 1)); }
    if (!K.due) { if (!help || V * KMH <= TURN.must || p.t + reach(c, p.h, slowing(V, 'hit', true)) < c.most(e) - V * dt * 1.01) return null; begin(c, p, V, 'caught', free, K.white ? TURN.holds : TURN.white); L.turn.white = K.white; return step(inp, dt, racing, help); }
    const left = aimOf(c, e) - on, soon = left / Math.max(1, V), cap = K.cap / KMH; // left: metres until the nose has to move
    if (!free && help) { K.slow = true; K.was = V; if (V > cap + 0.2) { K.a = Math.min(K.a + 900 * dt, clamp((V * V - cap * cap) / (2 * Math.max(1, left)), ...TURN.brake)); inp.brake = 1; inp.throttle = 0; } inp.boost = false; } // hard and evenly, and there it stays
    if (left <= V * dt * 0.5) { begin(c, p, V, K.due, free, K.cap); return step(inp, dt, racing, help); }
    if (soon > TURN.ahead && Math.abs(at.k) < 0.002) return null; // the road is still his
    const h = p.h - gap(p.h - c.ha) * (1 - Math.exp(-dt * 9)); if (soon <= TURN.ahead) swing(c); road(dt); return { phi: gap(h - at.h), lean: soon <= TURN.ahead ? lie(c, dt) : B.lean * Math.exp(-dt * 14), beta: B.beta * Math.exp(-dt * 14) }; // straight on over the beginning of the bend, and down
  }
  /** after it has moved: speed as it is to be, and never past a barrier */
  function moved(dt) {
    const T = L.turn, K = L.slab, B = S.B; if (!T) { if (K?.slow) B.V = Math.min(B.V, Math.max(K.cap / KMH, K.was - K.a * dt)); return; }
    const c = T.c, v = pace(T, T.t); if (T.t < TURN.time) B.V = v; else if (T.to < T.V) B.V = Math.max(Math.min(B.V, v), T.to); else if (T.t < TURN.ease) B.V = Math.max(B.V, v);
    if (T.t >= TURN.time) {
      if (T.off === null) { const p = seen(c); T.off = clamp(p.t, -c.stay, c.stay) - p.t; if (Math.abs(T.off) < 0.02) T.off = 0; if (T.how === 'hit') B.kt = TURN.push; }
      if (T.off) { const k = soft(clamp((T.t - TURN.time) / 0.5, 0, 1)), by = T.off * (k - T.done); T.done = k; sample(main, wrap(S.d), at); const a = at.h - c.hb, r = -c.side * by; S.d += (r * Math.sin(a)) / Math.max(0.35, 1 - S.x * at.k); S.x += r * Math.cos(a); } // the straight behind it is narrower than the corner: whoever came out beyond its edge is brought in
    }
    sample(main, wrap(S.d), at); S.x = clamp(S.x, -(at.wl - 0.6), at.wr - 0.6);
  }

  // ---------------------------------------------------------------- the others. Who takes which corner as a right angle: RED all of them (on EASY he misses the second of the chain), AMBER three, the rest two. The others they take broadside, slower and without the push (SLIDE)
  const takes = (R, c, easy) => (R.manner === 'red' ? !(easy && c.n === 2) : c.n < (R.manner === 'amber' ? 3 : 2));
  const SLIDE = { V: 84, amber: 104, time: 0.36, over: 0.7 }, speeds = new Map(); // m/s, seconds the nose takes to come round, radians the machine lies across the road
  /** how fast a rider may be at every place: the line's own limit prof, but up to the speed of the snap through those he takes, and before them later on the brakes */
  function limits(R, prof, easy) {
    const all = corners(); if (!all.length) return prof; const key = `${R.manner === 'red' ? (easy ? 'e' : 'r') : R.manner === 'amber' ? 'a' : 'o'}`; let kept = speeds.get(prof); if (!kept) speeds.set(prof, (kept = {})); if (kept[key]) return kept[key];
    const out = Float32Array.from(prof), n = out.length, step = LAP_LENGTH / n, ix = (i) => ((i % n) + n) % n; let run = 0;
    for (const c of all) { const snaps = takes(R, c, easy), V = !snaps ? SLIDE[R.manner] || SLIDE.V : c.chain && run > 0 ? 130 : TURN.white / KMH; run = !snaps ? 0 : c.chain ? run + 1 : run; const a = Math.floor((c.s - 40) / step), b = Math.ceil((c.s + 34) / step); for (let i = a; i <= b; i++) out[ix(i)] = V;
      let was = prof[ix(a)]; for (let i = a - 1; i > a - 400 / step; i--) { const p = prof[ix(i)]; if (p < was - 0.01) break; was = p; out[ix(i)] = Math.max(p, Math.min(130, Math.sqrt(V * V + 2 * 30 * (a - i) * step))); } }
    return (kept[key] = out);
  }
  const Q = {}, IN = 50, OUT = 36; // metres before the middle of the bend at which he leaves the road's own line, and behind it at which he has it again
  /** one of them in one of these corners: a straight line, the same small arc as yours, a straight line. He is moved in the world, and the road is looked up under him. True while this moves him, sim.js leaves him alone then */
  function rival(R, dt, easy) {
    const all = corners(); if (!all.length || R.V < 20) { R.turn = null; return false; }
    R.square = all.some((q) => { const g = lapOf(q.s - R.d); return g > -40 && g < (q.chain ? 170 : 105); }); // the bend of the road is no bend to him
    if (!R.turn) {
      const c = all.find((q) => { const g = lapOf(R.d - q.s + IN); return g >= 0 && g < Math.max(3, R.V * dt * 2); }); if (!c || c.n === R.snapped) return false; const r = sample(main, wrap(R.d), Q), X = r.x + Math.cos(r.h) * R.x - c.P[0], Z = r.z + Math.sin(r.h) * R.x - c.P[1], e = X * c.out[0] + Z * c.out[1], to = Math.min(e, c.edge);
      const t = X * c.fa[0] + Z * c.fa[1], out = aimOf(c, to), snaps = takes(R, c, easy); R.turn = { c, d0: R.d, t, e, by: to - e, on: 0, far: Math.max(12, out - R.V * (snaps ? TURN.time : SLIDE.time) * ON - t), a: -1, out, snaps, skew: Math.atan2(R.vx || 0, Math.max(8, R.V)) + (R.yaw || 0) + (R.nose || 0) }; R.snapped = c.n; // skew: what his nose still pointed aside when he came, let go softly
    }
    const T = R.turn, c = T.c, go = R.V * dt, time = T.snaps ? TURN.time : SLIDE.time, all_ = Math.abs(gap(c.hb - c.ha));
    if (T.a < 0 && T.t + R.V * time * ON >= T.out) { T.a = 0; if (T.snaps) emit({ type: 'snapped', idx: S.rivals.indexOf(R), n: c.n, V: R.V }); }
    const turnAt = (a) => (a < 0 ? 0 : all_ * soft(clamp(a / time, 0, 1))), mid = turnAt(T.a < 0 ? -1 : T.a + dt / 2); T.t += go * Math.cos(mid); T.e -= go * Math.sin(mid); if (T.a >= 0) { T.a += dt; if (T.snaps && T.a > time && T.a < time + TURN.push) R.V += 18 * dt; }
    { const was = soft(clamp(T.on / T.far, 0, 1)); T.on += go; T.e += T.by * (soft(clamp(T.on / T.far, 0, 1)) - was); } T.skew *= Math.exp(-dt * 10);
    const q = beside(c.P[0] + c.fa[0] * T.t + c.out[0] * T.e, c.P[1] + c.fa[1] * T.t + c.out[1] * T.e, R.d, Q); R.d = q.d; R.x = clamp(q.x, -(q.wl - 0.6), q.wr - 0.6); sample(main, wrap(R.d), o);
    R.vx = R.V * Math.tan(clamp(gap(c.ha + c.side * turnAt(T.a) - o.h) + T.skew, -1.2, 1.2)); R.yaw = R.yawR = R.nose = 0; R.beta = T.snaps || T.a < 0 ? 0 : c.side * SLIDE.over * Math.sin(Math.PI * clamp(T.a / 0.7, 0, 1)) ** 2; R.tx = R.x; R.brake = false;
    if (R.d - T.d0 > IN + OUT && T.a > time) R.turn = null; return true;
  }
  return { start, step, moved, limits, rival };
}
