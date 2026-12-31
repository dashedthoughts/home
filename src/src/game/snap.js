// THE SNAP: a right angle, taken at full speed. It is there in the race of light alone, and only at the corners a map names for it (track/field.js: LESSON, which stands alone and teaches it, and SNAPS, one behind the other).
// Outside each of these corners stands a slab as wide as the road. Dark: you are too fast. White: tap (Space, the hand brake) and nose and way turn onto the straight behind it within TURN.time, at the speed you have.
// Rules only, no drawing in here. light-race.js owns it, sim.js asks step() before and moved() after a step, blade.js does what the handed back { phi, lean, beta } says.
//
// How a corner is reckoned: two lines, the middle of the straight before it and of the one behind it, and the point where they cross. t = metres past that point along the first line, e = metres outside that line. After the turn t is what e was: how far outside the second line you ride.
import { main, sample, wrap, LAP_LENGTH, SNAPS, LESSON } from './track/circuit.js';

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), gap = (a) => Math.atan2(Math.sin(a), Math.cos(a)), soft = (u) => u * u * (3 - 2 * u), KMH = 3.6;
/** white: km/h at which a slab turns white, holds: and stays so up to · early: seconds before the zone a tap still counts in full, late: and still turns, without the push · room: metres left to the barrier · push: seconds of the shove behind it (RIDE.kick)
 *  must: km/h above which somebody who has not tapped is caught at the end of the zone, out: km/h he is left with · lead: metres before the zone over which whoever is too far outside is led in · deaf: seconds before the zone in which the hand brake is only the tap */
export const TURN = { time: 0.1, white: 220, holds: 228, early: 0.3, late: 0.6, room: 1, push: 0.4, must: 150, out: 110, lead: 40, deaf: 1.2, near: 60, ease: 0.45, lens: 0.35 };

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

export function createSnap({ S, emit }) {
  let L = null, was = false; const at = {};
  const start = (light) => { L = light; was = false; L.turn = null; L.slab = null; L.chain = 0; L.snaps = 0; };
  /** where you are, seen from corner c */
  function seen(c) { sample(main, wrap(S.d), at); const X = at.x + Math.cos(at.h) * S.x - c.P[0], Z = at.z + Math.sin(at.h) * S.x - c.P[1]; return { t: X * c.fa[0] + Z * c.fa[1], e: X * c.out[0] + Z * c.out[1], h: at.h + S.B.phi }; }
  /** how far on you come during a turn that starts now with heading h: along the first line */
  function reach(c, h, V) { const by = gap(c.hb - h), a = h - c.ha; let m = 0; for (let i = 0; i < 6; i++) m += Math.cos(a + by * soft((i + 0.5) / 6)); return (m / 6) * V * TURN.time; }
  const lapOf = (d) => gap(((d % LAP_LENGTH) / LAP_LENGTH) * 2 * Math.PI) / (2 * Math.PI) * LAP_LENGTH; // the short way round the lap, + ahead
  function begin(c, p, V, how) { const e = Math.min(p.e, c.edge), to = clamp(Math.min(e, c.most(e) - 0.2), -c.stay, c.stay); L.turn = { n: c.n, c, how, from: p.h, by: gap(c.hb - p.h), t: 0, V, to, moved: false }; L.slab = null; if (how === 'caught') L.chain = 0; else { L.snaps++; if (c.chain) L.chain = c.n === list.length - 1 ? 0 : L.chain + 1; } emit({ type: 'snap', how, n: c.n, side: c.side, V, chain: L.chain, d: S.d, x: S.x }); }
  /** before the machine moves: takes the tap, brakes down to white for whoever rides with a thumb or with steering help, and hands back what blade.js must do, or null */
  function step(inp, dt, racing, help) {
    const tap = !!inp.hand && !was; was = !!inp.hand; const all = corners(); if (!all.length) return null; const B = S.B, V = Math.abs(B.V);
    if (L.turn) {
      const T = L.turn, c = T.c, u = clamp((T.t += dt) / TURN.time, 0, 1); inp.hand = false; sample(main, wrap(S.d), at); sample(main, wrap(S.d + (B.V * Math.cos(B.phi) * dt) / Math.max(0.35, 1 - S.x * at.k)), at); // the road where he will be at the end of this step
      if (u < 1 || (T.t < TURN.ease + 0.4 && (T.t < (T.how === 'caught' ? 0.5 : TURN.ease) || Math.abs(at.k) > 0.002))) return { phi: gap(T.from + T.by * soft(u) - at.h), lean: c.side * 0.7 * Math.sin(Math.PI * Math.min(1, T.t / (TURN.time * 2.4))), beta: T.how === 'caught' ? c.side * 0.95 * Math.sin(Math.PI * Math.min(1, T.t / 0.5)) : 0 };
      L.turn = null; B.lat = 0;
    }
    let c = null, far = 1e9; for (const q of all) { const g = lapOf(q.s - S.d); if (g > -12 && g < far) { far = g; c = q; } } if (!c || far > 420 || !racing || S.down) { L.slab = null; return null; }
    if (L.slab?.n !== c.n) L.slab = { n: c.n, white: false, due: null }; const K = L.slab, free = c.chain && L.chain > 0; K.white = free || V * KMH <= (K.white ? TURN.holds : TURN.white); K.far = far;
    if (help && !K.white && V > 55 && (V * V - 59 * 59) / (2 * 30) > far - 45) { inp.brake = 1; inp.throttle = 0; inp.boost = false; }
    if (far > V * (TURN.deaf + 0.4) + TURN.lead + 20) return null;
    const p = seen(c), on = reach(c, p.h, V), front = -c.w - on - p.t, wait = front / Math.max(1, V); // front: metres to where the zone opens
    if (wait < TURN.deaf) inp.hand = false; if (Math.abs(gap(p.h - c.ha)) > 1.2) return null; // round it already, on his own
    if (V * KMH > TURN.must && front < TURN.lead && p.e > c.edge) { const by = Math.min(p.e - c.edge, ((p.e - c.edge) * V * dt) / Math.max(V * dt, front + 1)); S.x += c.side * by; }
    if (tap && K.white && V > 8) { if (wait <= TURN.early) K.due = K.due || 'hit'; else if (wait <= TURN.late) K.due = K.due || 'early'; }
    const end = c.most(Math.min(p.e, c.edge)) - on - p.t; if (K.due && front <= 0) begin(c, p, V, K.due); else if (end <= V * dt * 1.01 && V * KMH > TURN.must) begin(c, p, V, 'caught'); else return null;
    inp.hand = false; return step(inp, dt, racing, help);
  }
  /** after it has moved: speed as it was, the last metres to the lane you come out in, and never past a barrier */
  function moved(dt) {
    const T = L.turn; if (!T) return; const B = S.B, c = T.c; if (T.how === 'caught') B.V = Math.max(Math.min(B.V, T.V + (TURN.out / KMH - T.V) * soft(clamp(T.t / 0.35, 0, 1))), Math.min(T.V, TURN.out / KMH)); else if (T.t < TURN.ease) B.V = Math.max(B.V, T.V);
    if (T.t >= TURN.time) {
      if (!T.moved) { T.moved = true; const p = seen(c); T.off = T.to - p.t; T.done = 0; if (T.how === 'hit') { B.kt = TURN.push; T.V = B.V; } }
      const k = soft(clamp((T.t - TURN.time) / (TURN.ease - TURN.time), 0, 1)), by = T.off * (k - T.done); T.done = k; sample(main, wrap(S.d), at); const a = at.h - c.hb, r = -c.side * by; S.d += (r * Math.sin(a)) / Math.max(0.35, 1 - S.x * at.k); S.x += r * Math.cos(a); // towards the side that lies outside the second straight
    }
    sample(main, wrap(S.d), at); S.x = clamp(S.x, -(at.wl - 0.6), at.wr - 0.6);
  }

  // ---------------------------------------------------------------- the others. Who takes which corner as a right angle: RED all of them (on EASY he misses the second of the chain), AMBER three, the rest two. The others they take broadside, slower and without the push (SLIDE)
  const takes = (R, c, easy) => (R.manner === 'red' ? !(easy && c.n === 2) : c.n < (R.manner === 'amber' ? 3 : 2));
  const SLIDE = { V: 84, amber: 104, time: 0.32, over: 0.7 }, speeds = new Map(); // m/s, seconds the nose takes to come round, radians the machine lies across the road
  /** how fast a rider may be at every place: the line's own limit prof, but up to the speed of the snap through those he takes, and before them later on the brakes */
  function limits(R, prof, easy) {
    const all = corners(); if (!all.length) return prof; const key = `${R.manner === 'red' ? (easy ? 'e' : 'r') : R.manner === 'amber' ? 'a' : 'o'}`; let kept = speeds.get(prof); if (!kept) speeds.set(prof, (kept = {})); if (kept[key]) return kept[key];
    const out = Float32Array.from(prof), n = out.length, step = LAP_LENGTH / n, ix = (i) => ((i % n) + n) % n; let run = 0;
    for (const c of all) { const snaps = takes(R, c, easy), V = !snaps ? SLIDE[R.manner] || SLIDE.V : c.chain && run > 0 ? 130 : TURN.white / KMH; run = !snaps ? 0 : c.chain ? run + 1 : run; const a = Math.floor((c.s - 34) / step), b = Math.ceil((c.s + 34) / step); for (let i = a; i <= b; i++) out[ix(i)] = V;
      let was = prof[ix(a)]; for (let i = a - 1; i > a - 400 / step; i--) { const p = prof[ix(i)]; if (p < was - 0.01) break; was = p; out[ix(i)] = Math.max(p, Math.min(130, Math.sqrt(V * V + 2 * 30 * (a - i) * step))); } }
    return (kept[key] = out);
  }
  const Q = {};
  /** one of them in one of these corners: he rides two straight lines and nothing between them. True while this moves him, sim.js leaves him alone then */
  function rival(R, dt, easy) {
    const all = corners(); if (!all.length || R.V < 20) { R.turn = null; return false; }
    R.square = all.some((q) => { const g = lapOf(q.s - R.d); return g > -40 && g < (q.chain ? 170 : 105); }); // the bend of the road is no bend to him
    if (!R.turn) { const c = all.find((q) => { const g = lapOf(R.d - q.s + 33); return g >= 0 && g < Math.max(3, R.V * dt * 2); }); if (!c || c.n === R.snapped) return false; const e = -c.side * R.x, to = Math.min(e, c.edge); R.turn = { c, d0: R.d, e, in: to, out: clamp(Math.min(to, c.most(to) - 0.2), -c.stay, c.stay), t: -1, snaps: takes(R, c, easy) }; R.snapped = c.n; }
    const T = R.turn, c = T.c, on = R.d - T.d0, r = sample(main, wrap(R.d), Q), nx = Math.cos(r.h), nz = Math.sin(r.h), px = r.x - c.P[0], pz = r.z - c.P[1], e = T.e + (T.in - T.e) * soft(clamp(on / 18, 0, 1));
    const outB = [-c.fa[0] * -1, -c.fa[1] * -1], a = -c.side * (e - px * c.out[0] - pz * c.out[1]) / Math.max(0.2, Math.abs(nx * c.out[0] + nz * c.out[1])) * 1, b = -c.side * (T.out - px * outB[0] - pz * outB[1]) / Math.max(0.2, Math.abs(nx * outB[0] + nz * outB[1])); // where the road's own cross line meets the first line, and the second
    const second = -c.side * b < -c.side * a; if (second && T.t < 0) { T.t = 0; if (T.snaps) emit({ type: 'snapped', idx: S.rivals.indexOf(R), n: c.n, V: R.V }); } if (T.t >= 0) { T.t += dt; if (T.snaps && T.t < TURN.push) R.V += 18 * dt; } const slow = T.snaps ? TURN.time : SLIDE.time;
    const face = gap((second ? c.hb : c.ha) - r.h), seen_ = gap(c.ha + (c.hb - c.ha) * soft(clamp(T.t / slow, 0, 1)) - r.h); R.x = clamp(second ? b : a, -(r.wl - 0.6), r.wr - 0.6); R.vx = R.V * Math.tan(clamp(seen_, -1, 1)); R.d += (R.V * Math.cos(face) * dt) / Math.max(0.4, 1 - R.x * r.k); R.yaw = R.yawR = R.nose = 0; R.beta = T.snaps || T.t < 0 ? 0 : c.side * SLIDE.over * Math.sin(Math.PI * clamp(T.t / 0.7, 0, 1)); R.tx = R.x; R.brake = false;
    if (on > 67) { R.turn = null; R.vx = 0; } return true;
  }
  return { start, step, moved, limits, rival };
}
