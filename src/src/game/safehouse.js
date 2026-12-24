// REDLINE safe houses: a door beside the road that you drive in at while nobody is looking. Pure logic, no rendering.
//
// The road here is a line: how far along it you are, and how far to the side. For as long as this file drives your car it uses the same two
// numbers, only that "to the side" goes on past the rail, over the apron and in at the door. Around every house the road is straight, so the
// two numbers are a flat plan of the place: a = metres along the road from the middle of the door, u = metres from the middle of the road
// towards the house. t = which way the car points in that plan: 0 along the road, a quarter turn = into the house.
//
// A house opens for a chase only when nobody can see you. If they see you at the press, the shutter stays shut; if somebody comes round the corner
// while you are turning in, it comes down in front of you and you back out into the road the way you came. Inside, the chase is over once and for all, the car is mended and the bounty is yours. Then that door stays shut for three minutes.
//
// Read by the page and the renderer: S.den = the nearest door ahead, for the sign and the pointer { i, id, name, kind, side, s, dist, open, why },
// S.house = you are being driven { i, phase: 'in' | 'back' | 'held' | 'out', t, a, u, th, shut (1 = shutter down), turn, heat, bounty, chase, floor (0 road .. 1 house floor) }.
import * as TRACK from './track/circuit.js';

const { sample, gap, wrap } = TRACK, H90 = Math.PI / 2;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), ease = (t) => t * t * (3 - 2 * t);
/** the plan every house shares, in metres. face = from the edge of the road to the door, stand = where the car stops behind it */
export const PLAN = { face: 5, stand: 6.4, door: 2.35, doorH: 3.1, half: 5.6, deep: 11.6, bay: 3.9, open: 6.2 };
/** the floor inside lies a hand above the road, which slopes past the door */
export const LIFT = 0.16;
/** two cars going by outside while the shutter is down: how far along the road the nearest one is (or null), t seconds into the wait */
export const PASSES = [[0.3, 1], [1.85, -1]];
export function passing(t) { for (const [t0, dir] of PASSES) { const u = (t - t0) / 1.9; if (u >= 0 && u <= 1) return (u * 2 - 1) * 26 * dir; } return null; }
export const RULES = { again: 180, ask: 110, V: 17, hold: 5, calm: 3, pointer: 1500 };
export const WHY = { open: 'open', seen: 'seen', used: 'used' };

const frames = new WeakMap();
/** every house of the map you are on: the road at its door, and where its walls are. Counted the way you are facing */
export function houses(list = TRACK.HOUSES, road = TRACK.main) {
  let F = frames.get(list); if (F) return F;
  F = list.map((h, i) => { const o = sample(road, h.s, {}), w = h.side < 0 ? o.wl : o.wr; return { ...h, i, o, w, door: w + PLAN.face, stand: w + PLAN.face + PLAN.stand, lane: -h.side * o.bl * 0.5 }; }); // lane = the middle of the lane that is yours, on the plan
  frames.set(list, F); return F;
}
/** a place on the plan of a house, out in the world */
export function planAt(h, a, u, out) { const { x, z, h: q } = h.o, r = u * h.side; out.x = x + Math.sin(q) * a + Math.cos(q) * r; out.z = z - Math.cos(q) * a + Math.sin(q) * r; return out; }

const N = 48;
/** a smooth bend from one place and heading to another, then straight on for `on` metres. Filled once, before the car sets off */
export function bend(P, a0, u0, t0, a1, u1, t1, on) {
  const k = Math.hypot(a1 - a0, u1 - u0) * 0.42, ax = a0 + Math.cos(t0) * k, ay = u0 + Math.sin(t0) * k, bx = a1 - Math.cos(t1) * k, by = u1 - Math.sin(t1) * k;
  for (let i = 0; i <= N; i++) {
    const t = i / N, q = 1 - t, A = q * q * q, B = 3 * q * q * t, C = 3 * q * t * t, D = t * t * t, j = i * 4;
    P[j] = A * a0 + B * ax + C * bx + D * a1; P[j + 1] = A * u0 + B * ay + C * by + D * u1;
    P[j + 2] = Math.atan2(q * q * (ay - u0) + 2 * q * t * (by - ay) + t * t * (u1 - by), q * q * (ax - a0) + 2 * q * t * (bx - ax) + t * t * (a1 - bx));
    P[j + 3] = i ? P[j - 1] + Math.hypot(P[j] - P[j - 4], P[j + 1] - P[j - 3]) : 0;
  }
  const e = (N + 1) * 4, j = N * 4; P[e] = a1 + Math.cos(t1) * on; P[e + 1] = u1 + Math.sin(t1) * on; P[e + 2] = P[j + 2]; P[e + 3] = P[j + 3] + on;
}
export const roadFor = () => new Float32Array((N + 2) * 4);
export const lengthOf = (P) => P[(N + 1) * 4 + 3];
export function along(P, q, o) {
  let i = 0; while (i < N && P[(i + 1) * 4 + 3] < q) i++;
  const j = i * 4, k = j + 4, f = clamp((q - P[j + 3]) / Math.max(1e-6, P[k + 3] - P[j + 3]), 0, 1); o.a = P[j] + (P[k] - P[j]) * f; o.u = P[j + 1] + (P[k + 1] - P[j + 1]) * f; o.th = P[j + 2] + (P[k + 2] - P[j + 2]) * f; return o;
}
/** where the turn in begins, metres before the door, for a car this far over */
export const swing = (h, u0) => clamp(h.w + 2.4 - u0, 6.6, 11);

export function createDen(ctx) {
  const { S, input, emit, police } = ctx, P = roadFor(), at = {}, D = {}, H = {}; let shut = {}, was = false;
  const key = (h) => `${TRACK.mapId}:${h.id}`;
  function reset() { shut = {}; S.den = S.house = null; was = false; }
  /** may you come in? Only a chase that has lost you gets the shutter up */
  function why(h) { return (shut[key(h)] || 0) > S.time ? WHY.used : watched() ? WHY.seen : WHY.open; }
  /** is anybody looking: a car with you in sight, or the lamp from above */
  const watched = () => S.heat > 0 && !!(S.seen || S.heli?.sees), ahead = (h) => gap(wrap(S.d), h.s);

  /** every step on a free drive: the nearest door ahead, the prompt, and saying yes to it */
  function look(press) {
    S.den = null; if (S.pi || S.nick > 0 || S.down || !TRACK.HOUSES.length) return;
    let best = null, bd = RULES.pointer; for (const h of houses()) { const g = ahead(h); if (g > 2 && g < bd) { bd = g; best = h; } } if (!best) return;
    const w = why(best); Object.assign(D, { i: best.i, id: best.id, name: best.name, jp: best.jp, kind: best.kind, side: best.side, s: best.s, dist: bd, why: w, open: w === WHY.open, wait: Math.max(0, (shut[key(best)] || 0) - S.time) }); S.den = D;
    const V = Math.abs(S.B.V), need = swing(best, S.x * best.side) + 2 + Math.max(0, V * V - 40) / 17; if (bd > RULES.ask || bd < need || S.prompt || S.sprint || Math.cos(S.B.phi) < 0.8) return;
    S.prompt = { kind: 'safe', text: best.name, slow: w === WHY.open && V > RULES.V, state: w, heat: S.heat > 0 };
    if (!press || (w === WHY.open && V > RULES.V)) return;
    if (w === WHY.open) turnIn(best); else refuse(best, w);
  }
  function refuse(h, w) { if (S.time - (H.said ?? -9) < 3) return; H.said = S.time; if (w === WHY.seen) police.word('safeSeen'); emit({ type: 'safe-shut', id: h.id, name: h.name, why: w }); }
  function turnIn(h) {
    H.h = h; H.q = 0; H.V = Math.abs(S.B.V); H.set = false; H.phi = S.B.phi; ctx.bank(); S.prompt = S.meet = S.den = null;
    S.house = { i: h.i, id: h.id, name: h.name, kind: h.kind, side: h.side, phase: 'in', t: 0, a: -ahead(h), u: S.x * h.side, th: S.B.phi * h.side, shut: 1, turn: 0, heat: S.heat, bounty: 0, chase: false, floor: 0, mended: 1 - S.hp > 0.02 || S.flat > 0 };
    emit({ type: 'safe-in', id: h.id, name: h.name });
  }
  /** ordinary people wait while you cross the road */
  function wait(h, on) { for (const c of S.cars) { const far = (h.s - wrap(c.d)) * (c.dir || 1); if (on && !c.halt && far > 16 && far < 95) c.halt = c.den = 2; else if (!on && c.den) c.halt = c.den = 0; } }
  /** somebody too close to stop is let past first */
  function coming(h) { for (const c of S.cars) { const far = (h.s - wrap(c.d)) * (c.dir || 1); if ((c.dir || 1) < 0 && far > -7 && far < 19 && Math.abs(c.V) > 1) return true; } return false; }
  /** put the car where the plan says */
  function put(h, K, V) {
    const B = S.B; if (S.down) S.down = S.tipR = S.tipP = 0; S.d = ctx.near(h.s) + K.a; S.x = K.u * h.side; ctx.still(V); B.phi = K.th * h.side; B.rpm = 0.15 + Math.abs(V) * 0.045; B.throttle = 0.12 + Math.abs(V) * 0.03; S.brakeLight = K.phase === 'in' && V < H.V - 1e-4 || K.phase === 'back' && V > H.V; H.V = V; S.wall = 0; S.kerb = false; S.off = 0; S.draft = 0; B.rubF = B.rubR = B.slip = B.drift = B.kick = 0; B.boosting = false; S.wrong = S.stuck = 0;
    const out = (K.u - h.w - 0.2) / (PLAN.face - 1); K.floor = ease(clamp(out, 0, 1));
  }
  function step(dt) {
    const K = S.house, h = H.h, press = !!input.act || !!input.hand; K.t += dt; const hit = press && !was; was = press;
    if (K.phase === 'in') {
      if (!H.set) { // still on the road, slowing down
        const T = swing(h, K.u), to = -T - K.a, stop = coming(h) && to < 3; if (watched()) { K.phase = 'no'; S.house = null; wait(h, false); H.said = -9; refuse(h, WHY.seen); return false; }
        const V = Math.max(stop ? 0 : 1.5, Math.min(H.V + 3 * dt, Math.max(H.V - 9 * dt, stop ? Math.sqrt(Math.max(0, to) * 12) : Math.sqrt(33 + Math.max(0, to) * 15)))), want = Math.min(K.u, h.w - 3.2);
        H.phi *= Math.exp(-dt * 5); K.u += clamp(want - K.u, -1.6 * dt, 1.6 * dt) + V * Math.sin(H.phi) * dt * h.side; K.th = H.phi * h.side; K.a += V * dt; wait(h, true);
        if (K.a >= -T && !stop) { H.set = true; H.q = 0; bend(P, K.a, K.u, K.th, 0, h.w + 2.4, H90, h.stand - h.w - 2.4); }
        put(h, K, V); K.shut = clamp(K.shut - dt * (to < 26 ? 0.9 : 0), 0, 1); return true;
      }
      const left = lengthOf(P) - H.q, V = Math.min(H.V + 3 * dt, 5.8, Math.sqrt(left * 7) + 0.25); H.q += V * dt; along(P, H.q, K); put(h, K, V);
      const inside = K.u - h.door > 3; if (!inside && watched()) { K.phase = 'back'; K.t = 0; H.V = 0; H.said = -9; refuse(h, WHY.seen); return true; } K.shut = clamp(K.shut + dt * (inside ? 1.15 : -1.4), 0, 1);
      if (left < 0.06 && K.shut >= 1) held(K, h);
      return true;
    }
    if (K.phase === 'back') { // seen half way in: down comes the shutter, and you go out backwards along the way you came
      const V = Math.max(H.V - 5 * dt, -5.5, -Math.sqrt(H.q * 7) - 0.25); H.q = Math.max(0, H.q + V * dt); along(P, H.q, K); put(h, K, V); K.shut = clamp(K.shut + dt * (h.door - K.u > 2.7 ? 1.6 : 0), 0, 1); wait(h, true);
      if (H.q > 0) return true; wait(h, false); S.house = null; K.floor = 0; ctx.still(0); was = true; return true;
    }
    if (K.phase === 'held') {
      K.turn = ease(clamp((K.t - (K.chase ? 2.3 : 0.2)) / 2.5, 0, 1)); // it waits in the dark until they have gone
      K.th = H90 + Math.PI * K.turn; put(h, K, 0);
      if (K.t > (K.chase ? RULES.hold : RULES.calm) || (hit && K.t > 0.4) || (H.skip && K.t > 0.4)) out(K, h);
      return true;
    }
    // out: the shutter goes up, and you roll into your own lane
    const L = lengthOf(P), go = K.shut < 0.12; K.shut = clamp(K.shut - dt * 1.1, 0, 1); const V = go || H.q > 0 ? Math.min(H.V + 4.2 * dt, H.q < h.stand - h.w ? 5.5 : 7.5) : 0; H.q += V * dt; along(P, Math.min(H.q, L), K); put(h, K, V); wait(h, true);
    if (H.q < L) return true;
    wait(h, false); S.house = null; K.floor = 0; S.B.phi = 0; H.V = V; S.safe = 1.5; emit({ type: 'safe-out', id: h.id, name: h.name }); was = true; return true;
  }
  /** the shutter is down behind you */
  function held(K, h) {
    K.phase = 'held'; K.t = 0; K.turn = 0; H.skip = false; K.mended = S.hp < 0.98 || S.flat > 0; S.hp = 1; S.flat = 0; ctx.fill(0.5);
    const r = police.safe(h.name); K.chase = !!r; K.heat = r ? r.heat : 0; K.bounty = r ? Math.round(r.bounty) : 0; if (r) shut[key(h)] = S.time + RULES.again;
    emit({ type: 'safe', id: h.id, name: h.name, chase: K.chase, bounty: K.bounty, heat: K.heat, mended: K.mended });
  }
  /** nobody is looking: the piece of road outside is empty when you come out */
  function out(K, h) {
    const near = (c) => { const g = gap(wrap(c.d), h.s); return !c.pi && g > -45 && g < 45; }; S.cars = S.cars.filter((c) => !near(c)); S.cops = S.cops.filter((c) => !near(c));
    K.phase = 'out'; K.t = 0; K.turn = 1; K.shut = 1; K.a = 0; K.u = h.stand; K.th = -H90; H.q = 0; H.V = 0; const T = clamp(h.w + 2.4 - h.lane, 7.5, 13); bendOut(h, T); emit({ type: 'safe-open', id: h.id, name: h.name });
  }
  /** the way in, read backwards, bends into your lane: straight out first, then round */
  function bendOut(h, T) {
    const u1 = h.w + 2.2, run = h.stand - u1; bend(P, 0, u1, -H90, T, h.lane, 0, 0);
    for (let i = N + 1; i > 0; i--) { const j = i * 4, k = j - 4; P[j] = P[k]; P[j + 1] = P[k + 1]; P[j + 2] = P[k + 2]; P[j + 3] = P[k + 3] + run; } // one place further on in the list, to make room for the straight
    P[0] = 0; P[1] = h.stand; P[2] = -H90; P[3] = 0;
  }
  return {
    reset, look, step, why: (h) => why(h),
    /** any key, any tap: enough of the quiet */
    skip() { if (S.house?.phase === 'held') H.skip = true; },
    /** test and photo hook: how long that door is still shut */
    closed: (h) => Math.max(0, (shut[key(h)] || 0) - S.time), at: (i) => houses()[i], turnIn: (i) => turnIn(houses()[i]),
  };
}
