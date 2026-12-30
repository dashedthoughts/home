// REDLINE, STREET FIGHT: off the bike. Rider and machine part company, each slides to a stop on its own way, he gets up, runs back to it, picks it up and rides on.
// Time is the price of a fall, not a new start. One set of functions for you and for everybody else; only what the bike does on its way is not the same: yours has the
// whole physics of the road under it (sim.js), theirs slides by slip() below.
//
//   fly    through the air with the speed and the direction of the blow   ·   slide   along the road, against the barrier if there is one   ·   up   on his feet again
//   run    back to the bike: you steer and hurry him, he goes by himself when nobody asks him anything   ·   mount   the bike up, a leg over, and off
//
// FOOT = { phase, t, x, d, y, V, h, side, bx, bd, bh, left } is what everybody else reads (PLAN of the mode). d counts like the d of the bike: d - bd is how many metres he is
// ahead of it on the same road, on the lap and in a side road alike. side = the one he came off to and the bike lies on, from first to last: from there he picks it up. Only for this file: s = metres along that road, pi = which road, n = how often traffic has bowled him over
import * as TRACK from './track/circuit.js';

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), wrapA = (a) => a - 2 * Math.PI * Math.round(a / (2 * Math.PI)), smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
/** up, mount = seconds of it · jog, run, dash = m/s: nobody asks him anything yet, by himself, with the throttle open · idle = seconds before he goes by himself
 *  late, last = seconds after the fall by which he should have reached the bike, and when he is on it wherever he stands · lost = metres behind you: out of your sight · near = metres: his hand is on the bar · off = m/s he rides off with, least and most · least = no fall costs less than about this */
export const ON_FOOT = { least: 3.6, up: 0.7, mount: 0.7, jog: 3.4, run: 6.6, dash: 8, idle: 1, late: 8.1, last: 9.1, near: 0.95, off: [4, 6], lost: 88, gap: [5, 0.22, 17], bowls: 2, cost: [0.055, 0.0012, 0.07, 0.14] };
const BODY = 0.35, G = 9.8, Q = {}, LIE = 1.38, LONG = 0.95, STAND = [[1, 0], [1, 0.6], [1, -0.6], [-1, 0]]; // metres: half of him across · how far over a bike lies, radians · half of it along · where he may stand beside it: side (1 = the one it lies on), metres to the front

export function createFoot(ctx) {
  const { S, emit, rnd } = ctx, me = { you: true }, walkers = [];
  /** the bike he came off, the same few numbers for yours and for theirs */
  function bikeOf(R) {
    const b = R ? (R.bike_ ||= { R }) : me; if (R) { b.pi = 0; b.s = b.d = R.d; b.x = R.x; b.V = Math.abs(R.V); b.vs = R.V; b.h = wrapA((R.beta || 0) + (R.yaw || 0)); b.w = R.w; } else { b.pi = S.pi; b.d = S.d; b.s = S.pi ? S.bs : S.d; b.x = S.x; b.V = Math.abs(S.B.V); b.vs = S.B.V * Math.cos(S.B.phi); b.h = wrapA(S.B.phi + S.B.beta); b.w = S.car.w; } return b;
  }
  const road = (pi, s) => TRACK.sample(TRACK.paths[pi], s, Q); // a closed path takes any s
  /** how far to that side there is road (or grass) to stand on. The mouth of a side road is not part of it */
  const edge = (side) => (side > 0 ? Q.br + Q.gr : Q.bl + Q.gl);
  const across = (f) => f.V * Math.sin(f.h), along = (f) => f.V * Math.cos(f.h), go = (f, s, x) => { f.V = Math.hypot(s, x); if (f.V > 1e-3) f.h = Math.atan2(x, s); };

  /** somebody comes off. was = how fast he was, side = which way he goes down, on = which way along the road he was going, 1 or -1. Whatever the bike does then, thrown back by a car for one: he goes on, over the front of it */
  function fall(R, side, was, on = 1) {
    const b = bikeOf(R), vs = R ? R.V : S.B.V * Math.cos(S.B.phi), vx = R ? R.vx || 0 : S.B.V * Math.sin(S.B.phi), dead = vs * on < was * 0.5; // dead = the bike stopped at something and he did not
    const f = { phase: 'fly', t: 0, x: b.x, d: b.d, y: 0.8, V: 0, h: 0, side, bx: b.x, bd: b.d, bh: b.h, left: 0, s: b.s, pi: b.pi, n: 0, idle: 0, tf: 0, a: 0, all: 0, from: 0, wait: 0, hurry: false, was };
    const v = dead ? Math.min(20, was * 0.6) : Math.abs(vs) * (R?.brawl.thrown ? 1.06 : 0.86) /* put there by you he flies on beside you, where you see him */; go(f, Math.max(3.5, v) * on, vx * 0.8 + side * ((dead ? 1.6 : 3.4) + 1.4 * rnd())); /* knocked out of the saddle he is off to the side and left behind at once: nobody slides along inside his own machine */ throwUp(f, 0.45 + 0.004 * Math.min(80, Math.abs(v)) + (dead ? 0.16 : 0)); if (R) R.brawl.foot = f; else S.foot = f; return f;
  }
  /** so many seconds in the air, from the height he is at */
  function throwUp(f, tf) { f.phase = 'fly'; f.t = 0; f.tf = tf; f.y0 = Math.max(0.05, f.y); f.vy = G / 2 * tf - f.y0 / tf; f.a = Math.max(13, f.V / (1.1 + f.V / 60)); }
  const next = (f, phase) => { f.phase = phase; f.t = 0; };
  const name = (R) => ({ who: R ? R.name : 'YOU', id: R ? R.id : 'you' });

  /** where he will be lying when he has stopped sliding, metres along the road */
  const rest = (f) => { const c = Math.cos(f.h), V = f.V; return f.phase === 'fly' ? f.s + c * (V * Math.max(0, f.tf - f.t) + (V * V) / (2 * f.a)) : f.phase === 'slide' ? f.s + (c * V * V) / (2 * f.a) : f.s; };
  /** how far beyond the place where the bike comes to rest he would come to rest, metres in the way he goes */
  const over = (f, b) => { const n = Math.sign(Math.cos(f.h)) || 1; return (rest(f) - (b.s + b.vs * b.V / (2 * (f.ab || 9)))) * n; };
  /** how hard the road brakes the bike, m/s²: it is to end up a short run away from him, on ahead if it can */
  function drag(f, b, v) {
    if (f.phase !== 'run' && f.phase !== 'mount') { const to = rest(f) + clamp(ON_FOOT.gap[0] + ON_FOOT.gap[1] * Math.abs(v), ON_FOOT.gap[0], ON_FOOT.gap[2]) * Math.sign(v || 1), room = (to - b.s) * Math.sign(v || 1); f.ab = clamp((v * v) / (2 * Math.max(1, room)), 6.5, 45); }
    if (b.pi) { const L = TRACK.paths[b.pi].L, room = v < 0 ? b.s - 1.5 : L - 2 - b.s; return Math.max(f.ab, Math.min(70, (v * v) / (2 * Math.max(0.5, room)))); } // a side road is a place to be lying in, not to be slid out of at its end
    return f.ab;
  }

  /** the barrier: he slides along it, he does not go over it. Put back on the road by somebody else's hand he is moved, not set down */
  function fence(f, b, dt) {
    if (f.pi) f.s = clamp(f.s, 0.5, TRACK.paths[f.pi].L - 1); road(f.pi, f.s); const by = (side) => Math.max(edge(side) - 0.4, b.x * side + (Math.abs(b.s - f.s) < 6 ? 0.5 : -99)), r = by(1), l = by(-1), out = f.x > r ? f.x - r : f.x < -l ? f.x + l : 0; if (!out) return 0;
    f.x -= Math.sign(out) * Math.min(Math.abs(out), Math.abs(out) > 0.15 ? 7 * dt : 9); return Math.sign(out);
  }
  /** everything with wheels that he can meet on his road. cb(where he is seen from it: u along it and v across it, its speed along the road, half its length and width with him added, which way it stands: cos and sin, the car) */
  function meets(f, cb) {
    for (const c of f.pi ? S.through : S.cars) { if (f.pi && c.pi !== f.pi) continue; const ds = f.s - (f.pi ? c.bs : c.d); if (Math.abs(ds) > 14) continue; const n = Math.cos(c.yaw || 0), q = Math.sin(c.yaw || 0), dx = f.x - c.x; if (cb(ds * n + dx * q, dx * n - ds * q, c.V, c.l / 2 + BODY, c.w / 2 + BODY, n, q, c)) return true; }
    if (f.pi) for (const k of S.blocks) if (k.p === f.pi && !k.gone && !k.soft && Math.abs(k.s - f.s) < 14 && cb(f.s - k.s, f.x - k.x, 0, k.l / 2 + BODY, k.w / 2 + BODY, 1, 0, k)) return true;
    return false;
  }
  /** in a car that stands, or one that cannot throw him any more: out by the side that is nearer, if there is room on it */
  function aside(f, b, dt) {
    meets(f, (u, v, V, hl, hw, n, q) => {
      if (Math.abs(u) >= hl || Math.abs(v) >= hw) return false; let m = v >= 0 ? 1 : -1; road(f.pi, f.s); const room = (k) => { const x = f.x + (k * hw - v) * n; return x < edge(1) - 0.4 && x > 0.4 - edge(-1); }; if (!room(m) && room(-m)) m = -m;
      const out = Math.min(Math.abs(m * hw - v) + 0.02, 7.5 * dt) * m; f.s -= out * q; f.x += out * n; const g = along(f); if (f.phase !== 'run') { if ((g - V) * u * n < 0) go(f, V + (g - V) * Math.exp(-dt * 9), across(f)); } else if (g * u * n < 0) f.s -= g * 0.8 * dt; return false;
    });
  }
  /** a car that does not stop for him while he runs: over he goes, a little further each time, twice at the most and only while there is time for it */
  function bowled(f, R) {
    if (f.n >= ON_FOOT.bowls || f.all + 2.6 + (f.left + 5) / ON_FOOT.dash > ON_FOOT.last) return false;
    return meets(f, (u, v, V, hl, hw, q, z, c) => {
      const close = V - along(f); if (Math.abs(V) < 6 || Math.abs(close) < 5 || Math.abs(u) >= hl || Math.abs(v) >= hw) return false; f.n++; const n = v * q > 0.25 ? 1 : v * q < -0.25 ? -1 : f.x > 0 ? -1 : 1;
      f.y = 0.5; go(f, Math.sign(V) * Math.min(8, 3 + 0.14 * Math.abs(V)), n * 2.8); throwUp(f, 0.48 + 0.1 * f.n); f.a = 15; f.hurry = false; emit({ type: 'bowled', ...name(R), n: f.n, by: c.kind || '' }); return true;
    });
  }

  /** does the line from a place (seen from the middle of a box) over ds, dx go through the box? */
  function cuts(s, x, ds, dx, hl, hw) {
    let lo = 0, hi = 1; for (const [p, d, h] of [[s, ds, hl], [x, dx, hw]]) { if (Math.abs(d) < 1e-6) { if (Math.abs(p) >= h) return false; continue; } const a = (-h - p) / d, b = (h - p) / d; lo = Math.max(lo, Math.min(a, b)); hi = Math.min(hi, Math.max(a, b)); } return hi - lo > 1e-3;
  }
  /** does somebody stand on that side of the bike? */
  const spot = { s: 0, x: 0, pi: 0 }, taken = (f, s, x) => { spot.s = s; spot.x = x; spot.pi = f.pi; return meets(spot, (u, v, V, hl, hw) => Math.abs(u) < hl && Math.abs(v) < hw); };
  /** on his feet. c = { steer -1..1, gas 0..1, brake 0..1 } from you, null = somebody who looks after himself */
  function run(f, b, dt, c, R) {
    const C = Math.cos(b.h), Z = Math.sin(b.h), lies = f.side < 0 ? -1 : 1; let n = lies, ts = 0, tx = 0; road(f.pi, f.s); const er = Math.max(edge(1) - 0.35, b.x + 0.5), el = Math.max(edge(-1) - 0.35, 0.5 - b.x), room = (x) => x < er && x > -el; for (const [m, l] of STAND) { n = m * lies; ts = b.s - n * 0.55 * Z + l * C; tx = b.x + n * 0.55 * C + l * Z; if (room(tx) && !taken(f, ts, tx)) break; if (m < 0) { n = lies; ts = b.s - n * 0.55 * Z; tx = b.x + n * 0.55 * C; } } // where he stands to lift it: on the side it lies on, a step to the front or the back if a car or the barrier is in the way
    const ds = ts - f.s, dx = tx - f.x, bu = (f.s - b.s) * C + (f.x - b.x) * Z, bv = (f.x - b.x) * C - (f.s - b.s) * Z, there = bv * n > 0.2, far = Math.hypot(ds, dx); f.left = Math.hypot(ds, b.x - f.x);
    const asks = c && (Math.abs(c.steer) > 0.05 || c.gas > 0.2 || c.brake > 0.2); f.idle = !c ? 9 : asks ? 0 : f.idle + dt; const own = f.idle >= ON_FOOT.idle; f.hurry = !!c && c.gas > 0.2;
    let V = !c ? 7.4 : c.brake > 0.2 ? 2 : c.gas > 0.2 ? ON_FOOT.dash : own ? ON_FOOT.run : asks ? ON_FOOT.run : ON_FOOT.jog;
    if (own && !f.hurry && f.wait < 1.1 && far > 2.5) { // nobody at the wheel of him: he looks before he crosses, and lets one go by
      const vs = (ds / far) * V, vx = (dx / far) * V; if (meets(f, (u, v, cv, hl, hw, q) => { if (Math.abs(cv) < 6 || (Math.abs(u) < hl + 0.6 && Math.abs(v) < hw + 0.2)) return false; for (let t = 0.1; t < 0.9; t += 0.2) if (Math.abs(u + (vs - cv) * q * t) < hl + 0.6 && Math.abs(v + vx * q * t) < hw + 0.3) return true; return false; })) { f.wait += dt; V = 0; }
    }
    const need = far / Math.max(0.3, ON_FOOT.late - f.all); if (need > V && f.all > 5) V = Math.min(12, need); // nobody runs after his bike for ever
    let us = ds / (far || 1), ux = dx / (far || 1);
    if (far > 1.4 && f.all < ON_FOOT.late) meets(f, (u, v, cv, hl, hw, n, q, o) => { // a car stands between him and it: by the corner that makes the shortest way round
      const du = ds * n + dx * q, dv = dx * n - ds * q; if (Math.abs(cv) > 5 || !cuts(u, v, du, dv, hl, hw)) return false; let best = 1e9, gu = 0, gv = 0, k = 0; road(f.pi, f.s); const ox = f.x - (u * q + v * n);
      for (const i of [-1, 1]) for (const m of [-1, 1]) { const cu = i * (hl + 0.25), cv = m * (hw + 0.25), a = Math.hypot(cu - u, cv - v), x = ox + cu * q + cv * n; if (a < 0.2 || x > edge(1) - 0.35 || x < 0.35 - edge(-1) || cuts(u, v, cu - u, cv - v, hl - 0.05, hw - 0.05)) continue; const l = a + Math.hypot(u + du - cu, v + dv - cv) + (f.way === i * 2 + m ? -0.6 : 0); if (l < best) { best = l; gu = cu - u; gv = cv - v; k = i * 2 + m; } }
      if (best > 1e8) return false; f.way = k; const g = Math.hypot(gu, gv); us = (gu * n - gv * q) / g; ux = (gu * q + gv * n) / g; return true;
    });
    { const tu = (ts - b.s) * C + (tx - b.x) * Z, tv = (tx - b.x) * C - (ts - b.s) * Z; if (!there && f.all < ON_FOOT.last && !(Math.abs(bu) < LONG && bv * n > -0.15) && cuts(bu, bv, tu - bu, tv - bv, LONG, 0.4)) { // it lies between him and where he has to stand: round the end of it that is nearer, and not through it
      let best = 1e9, k = 0; for (const i of [-1, 1]) { const u = i * (LONG + 0.3), l = Math.hypot(u - bu, -bv) + Math.hypot(tu - u, tv) + (f.end === i ? -0.4 : 0) + (room(b.x + u * Z - 0.5 * n * C + 0.4 * Math.sign(b.x)) ? 0 : 6); if (l < best) { best = l; k = i; } } f.end = k; const u = k * (LONG + 0.3) - bu, v = (Math.abs(bu) > LONG + 0.1 ? 0.3 * n : -0.65 * n) - bv, g = Math.hypot(u, v) || 1; us = (u * C - v * Z) / g; ux = (u * Z + v * C) / g; } }
    if (c && !own && far > 1.6) { ux += c.steer * (f.all > 5 ? 0.5 : 1.1); const q = Math.hypot(us, ux) || 1; us /= q; ux /= q; } // to the bike, and to the side you ask for
    const k = Math.min(1, dt * 9), v = Math.min(V, far / dt); go(f, along(f) + (us * v - along(f)) * k, across(f) + (ux * v - across(f)) * k); if (f.V < 0.05) f.h = wrapA(f.h + wrapA(Math.atan2(dx, ds) - f.h) * k);
    f.y = 0; move(f, dt); if (bowled(f, R)) return; if (f.all < ON_FOOT.late) aside(f, b, dt); /* the last word: nobody is kept from his bike by a parked van */ fence(f, b, dt);
    f.at_ = f.left < 1.7 ? (f.at_ || 0) + dt : 0; if (((there ? far < ON_FOOT.near || f.left < ON_FOOT.near : f.at_ > 0.9 /* there is no way round it: he takes it from where he is */) && b.V < 1.5) || f.all > ON_FOOT.last) { next(f, 'mount'); f.x0 = f.x - b.x; f.s0 = f.s - b.s; f.h0 = f.h; f.y = 0; emit({ type: 'mount', ...name(R) }); }
  }
  function move(f, dt) { road(f.pi, f.s); const u = Math.max(0.4, 1 - f.x * Q.k); f.s += (along(f) / u) * dt; f.x += across(f) * dt; if (f.phase === 'fly' || f.phase === 'slide') f.h -= (Q.k * along(f) / u) * dt; } // whoever flies goes straight on, whatever the road does

  /** one step of him. True in the step in which he is riding again. stay = he gets up and that is all: his evening is over */
  function step(R, dt, c = null, stay = false) {
    const f = R ? R.brawl.foot : S.foot, b = bikeOf(R); f.t += dt; f.all += dt; let done = false;
    if (f.pi !== b.pi) { f.pi = b.pi; f.s = b.s; f.x = b.x; } // cannot happen (sim.js keeps a lying bike on its road), and if it does he is with his bike
    if (f.phase === 'fly') { f.y = Math.max(0, f.y0 + f.vy * f.t - (G / 2) * f.t * f.t); f.V *= Math.exp(-dt * (0.12 + clamp((over(f, b) - 15) * 0.16, 0, 2.4))); /* the bike has stopped at something: he does not fly on for ever */ move(f, dt); const w = fence(f, b, dt); if (w && across(f) * w > 0) go(f, along(f) * 0.85, -across(f) * 0.25); aside(f, b, dt); if (f.t >= f.tf) { f.y = 0; next(f, 'slide'); } }
    else if (f.phase === 'slide') {
      const far = over(f, b); if (far > 15) f.a = clamp((f.V * f.V) / (2 * Math.max(1.5, (f.V * f.V) / (2 * f.a) - far + 15)), f.a, 42);
      f.V = Math.max(0, f.V - f.a * dt); move(f, dt); const w = fence(f, b, dt); if (w && across(f) * w > 0) go(f, along(f) * Math.exp(-dt * 1.5), 0); /* along the barrier */ aside(f, b, dt); if (f.V < 0.5) { f.V = 0; next(f, 'up'); }
    } else if (f.phase === 'up') {
      f.V = 0; f.h = wrapA(f.h + wrapA(Math.atan2(b.x - f.x, b.s - f.s) - f.h) * Math.min(1, dt * 4) * smooth(0.2, 0.6, f.t)); aside(f, b, dt); fence(f, b, dt);
      if (f.t >= (f.n ? 0.5 : ON_FOOT.up) && (f.t > 1.7 || f.all + f.left / 8 + ON_FOOT.mount > (R ? 3 : ON_FOOT.least)) /* a slow fall costs a little time too */ && !stay && !(S.over && !R)) { next(f, 'run'); f.idle = 0; f.wait = 0; f.left = Math.hypot(b.s - f.s, b.x - f.x); f.fair = f.all + (f.left + (((f.x - b.x) * Math.cos(b.h) - (f.s - b.s) * Math.sin(b.h)) * f.side < 0.2 ? 1.8 : 0)) / 7.6 + 0.2 + ON_FOOT.mount; /* when a quick man would be riding again: patrol.js */ emit({ type: 'afoot', ...name(R) }); }
    } else if (f.phase === 'run') run(f, b, dt, c, R);
    else { const k = 1 - smooth(0, 0.3, f.t); f.x = b.x + f.x0 * k; f.s = b.s + f.s0 * k; f.h = wrapA(f.h0 * k); f.V = 0; f.y = 0.8 * smooth(0.3, 0.6, f.t); if (f.t >= ON_FOOT.mount) done = true; }
    f.left = Math.hypot(b.s - f.s, b.x - f.x); f.bx = b.x; f.bd = b.d; f.bh = b.h; f.d = b.d + f.s - b.s; return done;
  }

  /** while it is being picked up it is wheeled out from behind whatever stands there: so far to the side in this step */
  const wheel = (f, d, x, dt) => { if (f.out === undefined) f.out = ctx.gap?.(d, x, f.pi) || 0; const M = ON_FOOT.mount; return f.out * (smooth(0, M, f.t) - smooth(0, M, f.t - dt)); };
  /** somebody else's bike, lying down: along its own way to the edge of the road, and there it stays */
  function slip(R, f, dt) {
    const w = R.brawl, b = bikeOf(R), v0 = Math.abs(R.V), sg = Math.sign(R.V || 1); road(0, R.d); const u = Math.max(0.5, 1 - R.x * Q.k), side = f.side0 || (f.side0 = w.to || w.side || 1);
    R.brake = false; R.V = sg * Math.max(0, v0 - drag(f, b, R.V) * dt); const lim = edge(side) - 0.75; R.vx = v0 > 0.3 ? clamp(side * lim - R.x, -3.4, 3.4) * Math.min(1, v0 / 9) - Q.k * R.V * Math.abs(R.V) * 0.12 : 0; R.x += R.vx * dt; R.d += (R.V / u) * dt;
    for (const n of [1, -1]) { const m = edge(n) - 0.6; if (R.x * n > m) { const over = R.x * n - m; R.x -= n * Math.min(over, 6 * dt); /* he may have ridden nearer to the wall than a bike lies: it slides in from there, it is not put there */ if (R.vx * n > 0) { R.V *= Math.exp(-dt * 6); R.vx = 0; } } }
    if (f.phase === 'mount') { const k = Math.exp(-dt * 7); R.V = R.vx = R.yawR = 0; R.x += wheel(f, R.d, R.x, dt); R.beta *= k; R.yaw = wrapA(R.yaw) * k; } else { if (f.spin === undefined) f.spin = -side * (0.9 + 0.8 * rnd()); f.spin *= Math.exp(-dt * 1.3); R.yaw += f.spin * dt * Math.min(1, v0 / 4); R.yawR = 0; R.beta *= Math.exp(-dt * 3); }
    for (const c of S.cars) if (f.by !== c && Math.abs(c.V) > 5 && Math.abs(c.d - R.d) < c.l / 2 + 0.9 && Math.abs(c.x - R.x) < c.w / 2 + 0.6 && f.phase !== 'mount') { f.by = c; R.V = Math.sign(c.V) * Math.max(v0, Math.min(8, Math.abs(c.V) * 0.4)); f.ab = 11; f.aside = R.x > c.x ? 1 : -1; f.asideT = 0.35; } // run into, it is thrown along a little and out of the way, by each car once
    if (f.asideT > 0) { f.asideT -= dt; R.x += f.aside * 4 * dt; }
    R.roll *= Math.exp(-dt * 5); R.nose = 0; R.tx = R.x; R.think = R.loose = R.hit = 0;
  }
  /** a rival who is down, from the blow to the moment he rides again. Once a step instead of stepDriver */
  function rival(R, dt, stay) {
    const w = R.brawl; if (!w.foot) { fall(R, w.to || w.side || 1, Math.abs(R.V)); R.plan = R.aim = null; R.boost = R.defend = 0; }
    const f = w.foot; w.down += dt; slip(R, f, dt); const back = step(R, dt, null, stay); if (!back && (stay || w.down < 2 || S.d - R.d < ON_FOOT.lost)) return false; /* so far behind you that nobody sees how he gets back on: he is on */
    w.foot = null; w.down = w.t = w.stun = 0; w.hp = w.hpMax ?? 1; w.cd = 3; w.slot = -10; w.back = S.time; w.backV = clamp(Math.max(f.was * 0.8, S.B.V), 24, 50); R.V = back ? clamp(f.was * 0.15, ...ON_FOOT.off) : clamp(S.B.V, 20, 45); R.vx = R.yaw = R.yawR = R.beta = 0; R.x = clamp(R.x, -(Q.bl - 0.9), Q.br - 0.9); R.tx = R.x; return true;
  }
  /** what traffic has to look out for besides everybody who rides: the bikes on the ground and whoever lies, stands or has been run over often enough. Who runs is looked for by nobody */
  function lying() {
    walkers.length = 0; const add = (f, R) => { if (R) walkers.push(R); if (f && f.pi === 0 && (f.phase !== 'run' || f.n >= ON_FOOT.bowls || f.all > 6)) { const o = (f.o ||= { w: 0.7, l: 0.7, yaw: 0, walker: true }); o.d = f.s; o.x = f.x; o.V = along(f); walkers.push(o); } };
    if (S.foot) add(S.foot, null); for (const R of ctx.fighters()) if (R.brawl?.down) add(R.brawl.foot, R); return walkers;
  }
  /** what a fall costs the bike, a share of all it can take */
  const price = (was) => { const [a, k, lo, hi] = ON_FOOT.cost; return clamp(a + k * was, lo, hi); };
  /** the last word of a step, when the road and everybody on it have moved your bike: where it lies now */
  function sync() { const f = S.foot, b = bikeOf(null); f.bx = b.x; f.bd = b.d; f.bh = b.h; f.d = b.d + f.s - b.s; f.left = Math.hypot(b.s - f.s, b.x - f.x); }
  return { fall, step, sync, aside: wheel, rival, drag, lying, price, LIE };
}
