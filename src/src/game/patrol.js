// REDLINE, STREET FIGHT: police on motorbikes. The cars stay away from a fight; these ride in it. They are riders like the others: the same machine under them, the same driver
// code (stepDriver in sim.js), the same fists (brawl.js), and a baton. Each goes for whoever is the nearest ahead of him, and that can be you or one of the six.
// Knocked off, he comes back once. After the second time he stays where he is.
//
// And they arrest you: one of them beside you while you lie, run or stand, for ARREST.hold seconds. The meter (S.bust, 0..1) fills where you can see it. Whoever runs straight to his
// bike is always away in time: until the moment a quick man would be riding again (FOOT.fair) they keep a few metres off and the meter stops short of the end.
//
// S.patrol = [] riders with the shape of a rival (id 'unit-1', name 'UNIT 1', cop: true, brawl with a baton). They are not in S.rivals and not in the standings.
import { CARS, WEAPONS } from './config.js';
import * as TRACK from './track/circuit.js';

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), wrapA = (a) => a - 2 * Math.PI * Math.round(a / (2 * Math.PI)), Q = {};
/** hold = seconds beside you until it is an arrest · near = metres · slow = m/s: faster than that he is riding by · warn = as far as the meter goes while you are still quick · least = m/s: slower than that you stand */
export const ARREST = { hold: 1.1, near: 3.5, slow: 4.5, warn: 0.6, least: 2.5, stand: 0.6 };
/** first, then = seconds after the start, and between two of them · behind = metres: where one joins, out of the reach of your mirror · left = no use any more this close to the end · falls = how often he can be knocked off */
export const UNIT = { first: [24, 12], then: 32, behind: 105, left: 700, falls: 2, room: 7, back: 150 };

export function createPatrol(ctx) {
  const { S, emit, rnd } = ctx; let next = 0, n = 0, shape = null, still = 0;
  /** how many may be about: one, and two on the last level. A single race on EASY has none */
  const crowd = () => { if (!ctx.on()) return 0; const c = ctx.cfg(), f = c.fight; return f ? ((f.level || 0) > 1 ? 2 : 1) : c.difficulty === 'chill' ? 0 : c.difficulty === 'redline' ? 2 : 1; };
  function reset() { S.patrol = []; n = 0; still = 0; next = UNIT.first[0] + rnd1() * UNIT.first[1]; const w = S.rivals[0]?.brawl; shape = w ? { ...w } : null; if (S.brawl) S.bust = 0; }
  const rnd1 = () => (S.brawl ? rnd() : 0); // the other modes draw the same numbers as ever
  /** the fight as brawl.js keeps it, with everything it has given the others, and his own things over it */
  const armed = (falls) => ({ ...shape, t: 0, dur: 0.4, side: 1, kind: 'punch', hp: 1.2, hpMax: 1.2, stun: 0, down: 0, phase: 'far', wait: 0, cd: 2, slot: -11, hit: 0, foul: 0, to: 0, weapon: falls ? null : 'baton', uses: falls ? 0 : WEAPONS.baton.uses, grudge: 0, mark: null, foot: null });
  function join() {
    let d = S.d - UNIT.behind; while (ctx.others().some((o) => !o.me && Math.abs(o.d - d) < 9)) d -= 9; if (d < S.from + 5) return; const i = ++n, c = CARS.bike;
    const x = clamp(TRACK.lineAt(d), -2.5, 2.5), R = ctx.driver({ id: `unit-${i}`, name: `UNIT ${i}`, car: 'bike', cop: true, manner: 'kurogane', body: '#e9edf2', stripe: '#1b3f8f', pace: 0.96, bold: 0.8, idx: 20 + i, d, x, tx: x, spec: ctx.spec(), w: c.w, l: c.l, mass: c.mass, V: Math.max(24, Math.min(46, S.B.V + 6)) });
    ctx.minds().greet(R); R.brawl = armed(0); R.aim = null; R.falls = 0; R.fell = false; R.turn = null; S.patrol.push(R); emit({ type: 'unit', id: R.id, name: R.name });
  }
  /** whom he is after: the nearest one ahead of him. You are one of them. With nobody ahead he drops back to whoever is the nearest */
  function mark(R) {
    let best = 'YOU', far = S.foot || S.pi ? 90 : cost(S.d - R.d); for (const o of S.rivals) { if (o.brawl.down) continue; const c = cost(o.d - R.d); if (c < far) { far = c; best = o.id; } } R.brawl.mark = best;
  }
  const cost = (g) => (g > -3 ? Math.max(0, g) : 40 - g);

  // ---------------------------------------------------------------- you are off the bike, or you stand
  const T = { pi: 0, d: 0, x: 0 }, you = () => { const f = S.foot; T.d = f ? f.d : S.d; T.x = f ? f.x : S.x; return T; };
  const beside = (R) => Math.hypot(T.d - R.d, T.x - R.x) < ARREST.near && Math.abs(R.V) < ARREST.slow;
  /** has a quick man had his time? */
  const slack = () => { const f = S.foot; return f ? (f.phase === 'run' || f.phase === 'mount') && f.all > (f.fair || 99) : true; };
  /** he comes for you: up to a few metres at first, and then to your side. Out of a rider ahead of you comes one who turns round */
  function come(R, dt, pace) {
    const w = R.brawl, g = T.d - R.d; w.phase = 'far'; w.t = w.wait = 0; w.cd = Math.max(w.cd, 1.5); R.plan = null; R.boost = R.defend = 0; const hold = slack() ? 0.4 : UNIT.room; TRACK.sample(TRACK.main, TRACK.wrap(R.d), Q);
    const lim = Q.bl - 0.8, s = T.x > lim - 1.6 ? -1 : T.x < -lim + 1.6 ? 1 : R.x > T.x ? 1 : -1, x = clamp(T.x + s * 1.5, -lim, lim);
    if (R.turn || (g < -2.2 && g > -75)) return round(R, dt, g < -1 || (R.turn && R.turn.a > 2 && g < 3) ? Math.PI : 0, x, Math.max(0, -g - hold));
    (R.aim ||= { x: 0, v: 0 }).x = x; R.aim.v = 0; const gap = g - hold; ctx.stepDriver(R, dt, pace, g < -75 ? 5 : gap <= 0 ? 0 : Math.min(45, Math.sqrt(2 * 5.5 * gap) + 0.4)); if (gap <= 0) R.V = Math.max(0, R.V - 9 * dt);
  }
  /** a bike turning round on the road, riding a little way back, and turning round again. a = which way it points, 0 = down the road. to = where it is to point, room = metres it may ride once it does */
  function round(R, dt, to, x, room) {
    TRACK.sample(TRACK.main, TRACK.wrap(R.d), Q); const t = (R.turn ||= { a: 0, side: R.x > 0 ? -1 : 1, v: Math.max(0, R.V) }), lim = Q.bl - 0.7, off = Math.abs(to - t.a), turning = off > 0.03; if (t.a < 0.05 && turning && Math.abs(R.x) < 1) t.side = x > R.x ? -1 : 1;
    const blocked = to > 1 && !turning && S.cars.some((c) => c.d < R.d && R.d - c.d < 12 + Math.abs(c.V) * 0.3 && Math.abs(c.x - R.x) < 1.9), want = turning ? 4.2 : to > 1 && !blocked ? Math.min(12, Math.sqrt(2 * 5 * room)) : 0; t.v += clamp(want - t.v, -9 * dt, 6 * dt);
    if (turning && t.v < 6) t.a += Math.sign(to - t.a) * Math.min(off, 2.3 * dt);
    const c = Math.cos(t.a), sn = Math.sin(t.a) * t.side; let vx = t.v * sn; if (!turning) vx = clamp((x - R.x) * 0.9, -0.16 * t.v, 0.16 * t.v); if ((R.x > lim && vx > 0) || (R.x < -lim && vx < 0)) vx = 0;
    R.V = t.v * c; R.vx = vx; R.d += (R.V / Math.max(0.5, 1 - R.x * Q.k)) * dt; R.x += vx * dt; if (Math.abs(R.x) > lim + 0.3) R.x -= Math.sign(R.x) * Math.min(Math.abs(R.x) - lim - 0.3, 3 * dt); R.dir = c < 0 ? -1 : 1; R.yaw = wrapA(t.a * t.side - Math.atan2(vx, R.dir < 0 ? Math.min(-8, R.V) : Math.max(8, R.V))); // hits.js, heading: what is not in his speed is in his yaw
    R.yawR = R.beta = R.nose = R.loose = R.hit = 0; R.tx = R.x; R.brake = want < t.v; R.roll *= Math.exp(-dt * 5); if (to === 0 && t.a < 0.03) { R.turn = null; R.dir = 1; R.yaw = 0; R.V = Math.max(R.V, 2); }
  }
  /** the meter. Beside you it fills, and it empties as soon as you are away from him */
  function meter(dt, racing) {
    const V = Math.abs(S.B.V); still = racing && !S.down && V < ARREST.least && S.raceT > 6 ? still + dt : 0; const caught = racing && !S.pi && (S.foot || still > ARREST.stand), was = S.bust; you();
    const by = caught ? S.patrol.find((R) => !R.brawl.down && beside(R)) : null, most = slack() ? 1 : ARREST.warn; if (by) S.bust = Math.min(Math.max(most, was), was + dt / ARREST.hold); else S.bust = Math.max(0, was - dt * (S.foot ? 0.9 : 1.6));
    if (by && was < 0.3 && S.bust >= 0.3) emit({ type: 'boxed', by: by.name }); // the word on the screen: get moving
    if (by && S.bust >= 1) { S.busts = (S.busts || 0) + 1; emit({ type: 'arrest', by: by.name, id: by.id }); ctx.end('busted'); }
  }

  /** once a step, after the others have moved */
  function step(dt, racing) {
    const max = crowd(), out = S.patrol.filter((R) => R.falls < UNIT.falls).length; if (racing && max > n - 0 && n < max && S.raceT > next && !S.down && S.end - S.d > UNIT.left && out < max) { next = S.raceT + UNIT.then; join(); } if (!S.patrol.length && !S.bust) return;
    you(); const hunt = racing && !S.pi && ((S.foot && S.foot.all > 0.5) || still > ARREST.stand); // from the lap they do not follow you into a side road
    for (const R of S.patrol) {
      const w = R.brawl; if (w.down) { if (!R.fell) { R.fell = true; R.falls++; R.turn = null; R.dir = 1; R.aim = null; } if (ctx.foot.rival(R, dt, R.falls >= UNIT.falls)) { R.fell = false; const back = { ...w, ...armed(R.falls), back: S.time }; Object.assign(w, back); } continue; }
      R.markT = (R.markT || 0) - dt; if (w.phase === 'far' && R.markT <= 0) { R.markT = 0.5; mark(R); }
      const own = S.done || S.over ? 0.75 : ctx.minds().think(R, dt, S.end - R.d), pace = S.done || S.over ? own : ctx.fight().pace(R, own), g = T.d - R.d;
      if (hunt && g < UNIT.back && !(R.loose > 0)) { come(R, dt, pace); R.hunting = true; continue; }
      if (R.hunting) { R.hunting = false; R.aim = null; w.phase = 'far'; w.cd = 1.5; } if (R.turn) { round(R, dt, 0, R.x, 0); continue; }
      if (racing && R.d < S.d - 170 && !S.down && (R.lost = (R.lost || 0) + dt) > 4) { const d = S.d - UNIT.behind; if (!ctx.others().some((o) => o !== R && Math.abs(o.d - d) < 9)) { R.lost = 0; R.d = d; R.x = R.tx = clamp(TRACK.lineAt(d), -2.5, 2.5); R.V = Math.max(R.V, Math.min(45, S.B.V)); R.vx = R.think = 0; } } else if (R.d > S.d - 170) R.lost = 0; // out of sight for a while: he knows a shorter way
      ctx.stepDriver(R, dt, pace, S.done || S.over ? 999 : ctx.fight().cap(R));
    }
    if (S.patrol.some(gone)) S.patrol = S.patrol.filter((R) => !gone(R)); if (S.brawl) meter(dt, racing);
  }
  const gone = (R) => R.falls >= UNIT.falls && R.brawl.down > 3 && Math.abs(R.d - S.d) > 160;
  return { reset, step, join };
}
