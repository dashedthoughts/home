// REDLINE, STREET FIGHT: off the bike. Rider and machine part company, each slides to a stop on its own way, he gets up, runs back to it, picks it up and rides on.
// Time is the price of a fall, not a new start. One set of functions for you and for everybody else; only what the bike does on its way is not the same: yours has the
// whole physics of the road under it (sim.js), theirs slides by slip() below.
//
//   fly    through the air with the speed and the direction of the blow   ·   slide   along the road, against the barrier if there is one   ·   up   on his feet again
//   run    back to the bike: you steer and hurry him, he goes by himself when nobody asks him anything   ·   mount   the bike up, a leg over, and off
//
// FOOT = { phase, t, x, d, y, V, h, side, bx, bd, bh, left } is what everybody else reads (PLAN of the mode). d counts like the d of the bike: d - bd is how many metres he is
// ahead of it on the same road, on the lap and in a side road alike. Only for this file: s = metres along that road, pi = which road, n = how often traffic has bowled him over
import * as TRACK from './track/circuit.js';

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), wrapA = (a) => a - 2 * Math.PI * Math.round(a / (2 * Math.PI)), smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
/** up, mount = seconds of it · jog, run, dash = m/s: nobody asks him anything yet, by himself, with the throttle open · idle = seconds before he goes by himself
 *  late, last = seconds after the fall by which he should have reached the bike, and when he is on it wherever he stands · near = metres: his hand is on the bar · least = no fall costs less than about this */
export const ON_FOOT = { least: 3.6, up: 0.7, mount: 0.7, jog: 3.4, run: 6.6, dash: 8, idle: 1, late: 8.1, last: 9.1, near: 0.95, gap: [5, 0.22, 17], bowls: 2, cost: [0.1, 0.0037, 0.12, 0.3] };
const BODY = 0.35, G = 9.8, Q = {}, LIE = 1.38; // metres: half of him across · how far over a bike lies, radians

export function createFoot(ctx) {
  const { S, emit, rnd } = ctx, me = { you: true }, walkers = [];
  /** the bike he came off, the same few numbers for yours and for theirs */
  function bikeOf(R) {
    const b = R ? (R.bike_ ||= { R }) : me; if (R) { b.pi = 0; b.s = b.d = R.d; b.x = R.x; b.V = Math.abs(R.V); b.h = wrapA((R.beta || 0) + (R.yaw || 0)); b.w = R.w; } else { b.pi = S.pi; b.d = S.d; b.s = S.pi ? S.bs : S.d; b.x = S.x; b.V = Math.abs(S.B.V); b.h = wrapA(S.B.phi + S.B.beta); b.w = S.car.w; } return b;
  }
  const road = (pi, s) => TRACK.sample(TRACK.paths[pi], s, Q); // a closed path takes any s
  /** how far to that side there is road (or grass) to stand on. The mouth of a side road is not part of it */
  const edge = (side) => (side > 0 ? Q.br + Q.gr : Q.bl + Q.gl);
  const across = (f) => f.V * Math.sin(f.h), along = (f) => f.V * Math.cos(f.h), go = (f, s, x) => { f.V = Math.hypot(s, x); if (f.V > 1e-3) f.h = Math.atan2(x, s); };

  /** somebody comes off. was = how fast he was, side = which way he goes down */
  function fall(R, side, was) {
    const b = bikeOf(R), vs = R ? R.V : S.B.V * Math.cos(S.B.phi), vx = R ? R.vx || 0 : S.B.V * Math.sin(S.B.phi), dead = Math.abs(vs) < was * 0.5; // dead = the bike stopped at something and he did not
    const f = { phase: 'fly', t: 0, x: b.x, d: b.d, y: 0.8, V: 0, h: 0, side, bx: b.x, bd: b.d, bh: b.h, left: 0, s: b.s, pi: b.pi, n: 0, idle: 0, tf: 0, a: 0, all: 0, from: 0, wait: 0, hurry: false };
    const v = dead ? Math.min(20, was * 0.6) : Math.abs(vs) * 0.94; go(f, Math.max(3.5, v) * (vs < -1 ? -1 : 1), vx * 0.8 + side * (1.6 + 1.4 * rnd())); throwUp(f, 0.45 + 0.004 * Math.min(80, Math.abs(v)) + (dead ? 0.16 : 0)); if (R) R.brawl.foot = f; else S.foot = f; return f;
  }
  /** so many seconds in the air, from the height he is at */
  function throwUp(f, tf) { f.phase = 'fly'; f.t = 0; f.tf = tf; f.y0 = Math.max(0.05, f.y); f.vy = G / 2 * tf - f.y0 / tf; f.a = Math.max(13, f.V / (1.1 + f.V / 60)); }
  const next = (f, phase) => { f.phase = phase; f.t = 0; };
  const name = (R) => ({ who: R ? R.name : 'YOU', id: R ? R.id : 'you' });

  /** where he will be lying when he has stopped sliding, metres along the road */
  const rest = (f) => { const c = Math.cos(f.h), V = f.V; return f.phase === 'fly' ? f.s + c * (V * Math.max(0, f.tf - f.t) + (V * V) / (2 * f.a)) : f.phase === 'slide' ? f.s + (c * V * V) / (2 * f.a) : f.s; };
  /** how hard the road brakes the bike, m/s²: it is to end up a short run away from him, on ahead if it can */
  function drag(f, b, v) {
    if (f.phase === 'fly' || f.phase === 'slide') { const to = rest(f) + clamp(ON_FOOT.gap[0] + ON_FOOT.gap[1] * Math.abs(v), ON_FOOT.gap[0], ON_FOOT.gap[2]) * Math.sign(v || 1), room = (to - b.s) * Math.sign(v || 1); f.ab = clamp((v * v) / (2 * Math.max(1, room)), 6.5, 45); }
    if (b.pi) { const L = TRACK.paths[b.pi].L, room = v < 0 ? b.s - 1.5 : L - 2 - b.s; return Math.max(f.ab, Math.min(70, (v * v) / (2 * Math.max(0.5, room)))); } // a side road is a place to be lying in, not to be slid out of at its end
    return f.ab;
  }

  /** the barrier: he slides along it, he does not go over it. Put back on the road by somebody else's hand he is moved, not set down */
  function fence(f, b, dt) {
    if (f.pi) f.s = clamp(f.s, 0.5, TRACK.paths[f.pi].L - 1); road(f.pi, f.s); const by = (side) => Math.max(edge(side) - 0.4, b.x * side + (Math.abs(b.s - f.s) < 6 ? 0.5 : -99)), r = by(1), l = by(-1), out = f.x > r ? f.x - r : f.x < -l ? f.x + l : 0; if (!out) return 0;
    f.x -= Math.sign(out) * Math.min(Math.abs(out), Math.abs(out) > 0.15 ? 7 * dt : 9); return Math.sign(out);
  }
  /** everything with wheels that he can meet on his road. cb(car, its speed along the road, half its length and width with him added) */
  function meets(f, cb) {
    for (const c of f.pi ? S.through : S.cars) { if (f.pi && c.pi !== f.pi) continue; const s = f.pi ? c.bs : c.d; if (Math.abs(s - f.s) > 14) continue; const a = Math.abs(Math.cos(c.yaw || 0)), n = Math.abs(Math.sin(c.yaw || 0)); if (cb(s, c.x, c.V, (c.l * a + c.w * n) / 2 + BODY, (c.w * a + c.l * n) / 2 + BODY, c)) return true; }
    if (f.pi) for (const k of S.blocks) if (k.p === f.pi && !k.gone && !k.soft && Math.abs(k.s - f.s) < 14 && cb(k.s, k.x, 0, k.l / 2 + BODY, k.w / 2 + BODY, k)) return true;
    return false;
  }
  /** in a car that stands, or one that cannot throw him any more: out by the side that is nearer, if there is room on it */
  function aside(f, b, dt) {
    meets(f, (s, x, V, hl, hw) => {
      if (Math.abs(f.s - s) >= hl || Math.abs(f.x - x) >= hw) return false; let n = f.x >= x ? 1 : -1; road(f.pi, f.s); if (x * n + hw > edge(n) - 0.4) n = -n;
      f.x += n * Math.min(hw - Math.abs(f.x - x) * (n === Math.sign(f.x - x) ? 1 : -1) + 0.02, 7.5 * dt); const v = along(f); if (f.phase !== 'run') { if ((v - V) * (s - f.s) > 0) go(f, V + (v - V) * Math.exp(-dt * 9), across(f)); } else if (v * (s - f.s) > 0) f.s -= v * 0.8 * dt; return false;
    });
  }
  /** a car that does not stop for him while he runs: over he goes, a little further each time, twice at the most and only while there is time for it */
  function bowled(f, R) {
    if (f.n >= ON_FOOT.bowls || f.all + 3.3 + (f.left + 8) / ON_FOOT.dash > ON_FOOT.last) return false;
    return meets(f, (s, x, V, hl, hw, c) => {
      const close = V - along(f); if (Math.abs(V) < 6 || Math.abs(close) < 5 || Math.abs(f.s - s) >= hl || Math.abs(f.x - x) >= hw) return false; f.n++; road(f.pi, f.s); const n = f.x > x + 0.25 ? 1 : f.x < x - 0.25 ? -1 : f.x > 0 ? -1 : 1;
      f.y = 0.5; go(f, Math.sign(V) * Math.min(10, 4 + 0.16 * Math.abs(V)), n * 3.2); throwUp(f, 0.48 + 0.1 * f.n); f.a = 15; f.side = n; f.hurry = false; emit({ type: 'bowled', ...name(R), n: f.n, by: c.kind || '' }); return true;
    });
  }

  /** on his feet. c = { steer -1..1, gas 0..1, brake 0..1 } from you, null = somebody who looks after himself */
  function run(f, b, dt, c, R) {
    const n = f.x >= b.x ? 1 : -1, tx = b.x + n * 0.55, ds = b.s - f.s, dx = tx - f.x, far = Math.hypot(ds, dx); f.left = Math.hypot(ds, b.x - f.x);
    const asks = c && (Math.abs(c.steer) > 0.05 || c.gas > 0.2 || c.brake > 0.2); f.idle = !c ? 9 : asks ? 0 : f.idle + dt; const own = f.idle >= ON_FOOT.idle; f.hurry = !!c && c.gas > 0.2;
    let V = !c ? 7.4 : c.brake > 0.2 ? 2 : c.gas > 0.2 ? ON_FOOT.dash : own ? ON_FOOT.run : asks ? 6 : ON_FOOT.jog;
    if (own && !f.hurry && f.wait < 1.1 && far > 2.5) { // nobody at the wheel of him: he looks before he crosses, and lets one go by
      const vs = (ds / far) * V, vx = (dx / far) * V; if (meets(f, (s, x, cv, hl, hw) => { if (Math.abs(cv) < 6) return false; for (let t = 0.1; t < 0.9; t += 0.2) if (Math.abs(f.s + vs * t - s - cv * t) < hl + 0.6 && Math.abs(f.x + vx * t - x) < hw + 0.3 && !(Math.abs(f.s - s) < hl + 0.6 && Math.abs(f.x - x) < hw + 0.2)) return true; return false; })) { f.wait += dt; V = 0; }
    }
    const need = far / Math.max(0.3, ON_FOOT.late - f.all); if (need > V && f.all > 5) V = Math.min(12, need); // nobody runs after his bike for ever
    let us = ds / (far || 1), ux = dx / (far || 1);
    if (far > 2) meets(f, (s, x, cv, hl, hw) => { // a car stands between him and it: round the end of it, by the side that is nearer to him and has room
      const g = (s - f.s) * Math.sign(ds); if (Math.abs(cv) > 5 || g < -hl || g > hl + 5 || g - hl > Math.abs(ds) || Math.abs(f.x - x) > hw + 0.12) return false; road(f.pi, f.s); let n = f.x >= x ? 1 : -1; if (x * n + hw + 0.2 > edge(n) - 0.4) n = -n;
      const px = x + n * (hw + 0.25) - f.x, ps = Math.max(0, g - hl - 0.15) * Math.sign(ds), q = Math.hypot(ps, px) || 1; us = ps / q; ux = px / q; return true;
    });
    if (c && !own && far > 1.6) { ux += c.steer * 1.1; const q = Math.hypot(us, ux) || 1; us /= q; ux /= q; } // to the bike, and to the side you ask for
    const k = Math.min(1, dt * 9), v = Math.min(V, far / dt); go(f, along(f) + (us * v - along(f)) * k, across(f) + (ux * v - across(f)) * k); if (f.V < 0.05) f.h = wrapA(f.h + wrapA(Math.atan2(dx, ds) - f.h) * k);
    f.y = 0; move(f, dt); if (bowled(f, R)) return; aside(f, b, dt); fence(f, b, dt);
    if (((far < ON_FOOT.near || f.left < ON_FOOT.near) && b.V < 1.5) || f.all > ON_FOOT.last) { next(f, 'mount'); f.x0 = f.x - b.x; f.s0 = f.s - b.s; f.h0 = f.h; f.y = 0; emit({ type: 'mount', ...name(R) }); }
  }
  function move(f, dt) { road(f.pi, f.s); const u = Math.max(0.4, 1 - f.x * Q.k); f.s += (along(f) / u) * dt; f.x += across(f) * dt; if (f.phase === 'fly' || f.phase === 'slide') f.h -= (Q.k * along(f) / u) * dt; } // whoever flies goes straight on, whatever the road does

  /** one step of him. True in the step in which he is riding again. stay = he gets up and that is all: his evening is over */
  function step(R, dt, c = null, stay = false) {
    const f = R ? R.brawl.foot : S.foot, b = bikeOf(R); f.t += dt; f.all += dt; let done = false;
    if (f.pi !== b.pi) { f.pi = b.pi; f.s = b.s; f.x = b.x; } // cannot happen (sim.js keeps a lying bike on its road), and if it does he is with his bike
    if (f.phase === 'fly') { f.y = Math.max(0, f.y0 + f.vy * f.t - (G / 2) * f.t * f.t); f.V *= Math.exp(-dt * 0.12); move(f, dt); const w = fence(f, b, dt); if (w && across(f) * w > 0) go(f, along(f) * 0.85, -across(f) * 0.25); aside(f, b, dt); if (f.t >= f.tf) { f.y = 0; next(f, 'slide'); } }
    else if (f.phase === 'slide') {
      const far = (rest(f) - (b.s + (b.V * b.V) / (2 * (f.ab || 9)) * Math.sign(Math.cos(f.h)))) * Math.sign(Math.cos(f.h)); if (far > 15) f.a = clamp((f.V * f.V) / (2 * Math.max(1.5, (f.V * f.V) / (2 * f.a) - far + 15)), f.a, 42); // the bike has stopped at something: he does not slide on for ever
      f.V = Math.max(0, f.V - f.a * dt); move(f, dt); const w = fence(f, b, dt); if (w && across(f) * w > 0) go(f, along(f) * 0.9, 0); aside(f, b, dt); if (f.V < 0.5) { f.V = 0; next(f, 'up'); }
    } else if (f.phase === 'up') {
      f.V = 0; f.h = wrapA(f.h + wrapA(Math.atan2(b.x - f.x, b.s - f.s) - f.h) * Math.min(1, dt * 4) * smooth(0.2, 0.6, f.t)); aside(f, b, dt); fence(f, b, dt);
      if (f.t >= ON_FOOT.up && (f.t > 1.7 || f.all + f.left / 8 + ON_FOOT.mount > ON_FOOT.least) /* a slow fall costs a little time too */ && !stay && !(S.over && !R)) { next(f, 'run'); f.idle = 0; f.wait = 0; f.left = Math.hypot(b.s - f.s, b.x - f.x); f.fair = f.all + f.left / 7 + ON_FOOT.mount + 1.3; emit({ type: 'afoot', ...name(R) }); }
    } else if (f.phase === 'run') run(f, b, dt, c, R);
    else { const k = 1 - smooth(0, 0.3, f.t); f.x = b.x + f.x0 * k; f.s = b.s + f.s0 * k; f.h = wrapA(f.h0 * k); f.V = 0; f.y = 0.8 * smooth(0.3, 0.6, f.t); if (f.t >= ON_FOOT.mount) done = true; }
    f.left = Math.hypot(b.s - f.s, b.x - f.x); f.bx = b.x; f.bd = b.d; f.bh = b.h; f.d = b.d + f.s - b.s; return done;
  }

  /** somebody else's bike, lying down: along its own way to the edge of the road, and there it stays */
  function slip(R, f, dt) {
    const w = R.brawl, b = bikeOf(R), v0 = Math.abs(R.V), sg = Math.sign(R.V || 1); road(0, R.d); const u = Math.max(0.5, 1 - R.x * Q.k), side = f.side0 || (f.side0 = w.to || w.side || 1);
    R.brake = false; R.V = sg * Math.max(0, v0 - drag(f, b, R.V) * dt); const lim = edge(side) - 0.75; R.vx = v0 > 0.3 ? clamp(side * lim - R.x, -3.4, 3.4) * Math.min(1, v0 / 9) - Q.k * R.V * Math.abs(R.V) * 0.12 : 0; R.x += R.vx * dt; R.d += (R.V / u) * dt;
    for (const n of [1, -1]) { const m = edge(n) - 0.6; if (R.x * n > m) { const over = R.x * n - m; R.x -= n * (over > 0.5 ? Math.min(over, 6 * dt) : over); if (R.vx * n > 0) { R.V *= Math.exp(-dt * 6); R.vx = 0; } } }
    if (f.phase === 'mount') { const k = Math.exp(-dt * 7); R.V = R.vx = R.yawR = 0; R.beta *= k; R.yaw = wrapA(R.yaw) * k; } else { if (f.spin === undefined) f.spin = -side * (0.9 + 0.8 * rnd()); f.spin *= Math.exp(-dt * 1.3); R.yaw += f.spin * dt * Math.min(1, v0 / 4); R.yawR = 0; R.beta *= Math.exp(-dt * 3); }
    for (const c of S.cars) if (Math.abs(c.V) > 5 && Math.abs(c.d - R.d) < c.l / 2 + 0.9 && Math.abs(c.x - R.x) < c.w / 2 + 0.6 && f.phase !== 'mount') { R.V = Math.sign(c.V) * Math.max(v0, Math.min(9, Math.abs(c.V) * 0.45)); R.x += (R.x > c.x ? 1 : -1) * 5 * dt; f.ab = 12; } // run over, it is swept along a little
    R.roll *= Math.exp(-dt * 5); R.nose = 0; R.tx = R.x; R.think = R.loose = R.hit = 0;
  }
  /** a rival who is down, from the blow to the moment he rides again. Once a step instead of stepDriver */
  function rival(R, dt, stay) {
    const w = R.brawl; if (!w.foot) { fall(R, w.to || w.side || 1, Math.max(Math.abs(R.V), w.was || 0)); R.plan = R.aim = null; R.boost = R.defend = 0; }
    const f = w.foot; w.down += dt; slip(R, f, dt); if (!step(R, dt, null, stay)) return false;
    w.foot = null; w.down = w.t = w.stun = 0; w.hp = w.hpMax ?? 1; w.cd = 4; w.slot = -10; w.back = S.time; R.V = 13; R.vx = R.yaw = R.yawR = R.beta = 0; R.x = clamp(R.x, -(Q.bl - 0.9), Q.br - 0.9); R.tx = R.x; return true;
  }
  /** what traffic has to look out for besides everybody who rides: the bikes on the ground and whoever lies, stands or has been run over often enough. Who runs is looked for by nobody */
  function lying() {
    walkers.length = 0; const add = (f, R) => { if (R) walkers.push(R); if (f && f.pi === 0 && (f.phase !== 'run' || f.n >= ON_FOOT.bowls || f.all > 6)) { const o = (f.o ||= { w: 0.7, l: 0.7, yaw: 0, walker: true }); o.d = f.s; o.x = f.x; o.V = along(f); walkers.push(o); } };
    if (S.foot) add(S.foot, null); for (const R of ctx.fighters()) if (R.brawl?.down) add(R.brawl.foot, R); return walkers;
  }
  /** what a fall costs the bike, a share of all it can take */
  const price = (was) => { const [a, k, lo, hi] = ON_FOOT.cost; return clamp(a + k * was, lo, hi); };
  return { fall, step, rival, drag, lying, price, LIE };
}
