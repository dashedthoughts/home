// REDLINE, STREET FIGHT: seven motorbikes, one lap, and everybody has fists. This file holds the rules of it: who comes alongside and when, who strikes whom and what it does.
// How a bike rides is the business of sim.js (stepDriver) as in every other race; here a rider is only told where to be (R.aim) and how fast to go at the most.
//
//   far    in the bunch, a few lengths before or behind you   ·   close   on his way to your elbow   ·   hold   beside you, arm back: the sign before he strikes
//   blow   his arm is out: he cannot follow you any more, so lean away or brake now               ·   then he drops back or pulls away, and it is somebody else's turn
//
// What the screen and the sound read: S.brawl and R.brawl (below), and the events blow, floored, alongside.
import * as TRACK from './track/circuit.js';

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), Q = {};
/** crowd = how many may come for you at once · rest = seconds between two of them · hold = how long he shows his arm · hurt = what a punch takes from you */
export const FIGHT = {
  chill: { crowd: 1, rest: 1.6, hold: 1.25, hurt: 0.16 },
  street: { crowd: 2, rest: 1.6, hold: 0.9, hurt: 0.22 },
  redline: { crowd: 2, rest: 0.9, hold: 0.65, hurt: 0.28 },
};
/** dur = seconds of the swing · land = when in it the blow lands · side, along = how far it reaches, metres between the two bikes · hurt = share of a rider's strength · cd = before the next */
export const BLOWS = { punch: { dur: 0.36, land: 0.11, side: 1.95, along: 1.9, hurt: 0.36, cd: 0.42 }, kick: { dur: 0.5, land: 0.17, side: 2.7, along: 2.1, hurt: 0.44, cd: 0.75 } };
const BESIDE = 1.5, SLOTS = [13, -9, 20, -14, 9, -19], RUN = 420; // metres: at your elbow · places in the bunch, + is before you · the last stretch, where everybody only rides

export function createBrawl(ctx) {
  const { S, emit, rnd, fill } = ctx; let next = 0, lonely = 0, grace = 0, last = null;
  const level = () => FIGHT[ctx.difficulty()] || FIGHT.street, V = () => S.B.V * Math.cos(S.B.phi);
  function reset(on) {
    S.brawl = on ? { t: 0, dur: 0.36, side: 1, kind: 'punch', hit: 0, cd: 0, hp: 1, downs: 0, falls: 0, combo: 0, lands: 0, press: -9, was: 0 } : null; if (!on) return; next = 3; grace = lonely = 0; last = null;
    S.rivals.forEach((R, i) => { R.brawl = { t: 0, dur: 0.4, side: 1, kind: 'punch', hp: 1, stun: 0, down: 0, phase: 'far', wait: 0, cd: i * 1.5, slot: SLOTS[i % SLOTS.length], hit: 0, foul: 0, to: 0 }; R.aim = null; });
  }
  /** is there road for somebody to be moved to, and nobody on it? Nobody is ever knocked into a car or a wall */
  function clear(d, x, to, but) {
    TRACK.sample(TRACK.main, TRACK.wrap(d), Q); if (to > Q.br - 0.7 || to < -Q.bl + 0.7) return false; const a = Math.min(x, to) - 1.5, b = Math.max(x, to) + 1.5;
    return !ctx.others().some((o) => o !== but && !o.me && o.d - d > -9 && o.d - d < 45 && o.x > a - 0.4 && o.x < b + 0.4 && (o.d - d < 9 || o.kind !== 'rival'));
  }
  const free = (R, dx) => { if (clear(R.d, R.x, R.x + dx, R)) R.vx += dx * 1.8; };
  function leave(R) { const w = R.brawl; w.phase = 'far'; w.cd = 3.5 + rnd() * 2.5; w.slot = (rnd() < 0.5 ? -1 : 1) * (9 + rnd() * 11); R.aim = null; next = Math.max(next, level().rest * (0.7 + rnd() * 0.6)); }
  function floor(R, side) {
    const w = R.brawl, f = S.brawl; leave(R); w.t = w.stun = 0; w.down = 1e-4; w.side = side; w.hp = 0; w.to = side; R.plan = null; R.boost = R.defend = 0; f.downs++; fill(0.4); emit({ type: 'floored', who: R.name, by: 'YOU', id: R.id, side, n: f.downs });
  }
  /** down on his side and sliding towards the edge of the road, then up again and after you */
  function slide(R, dt) {
    const w = R.brawl; w.down += dt; TRACK.sample(TRACK.main, TRACK.wrap(R.d), Q); R.V = Math.max(0, R.V - (w.down < 1.2 ? 8.5 : 15) * dt); R.brake = false; R.beta *= Math.exp(-dt * 3); R.yaw *= Math.exp(-dt * 3); R.yawR = 0;
    const edge = Q.bl - 0.9, k = Math.min(1, R.V / 10); R.vx = clamp(w.to * edge - R.x, -3.2, 3.2) * k; R.x += R.vx * dt; R.d += R.V / Math.max(0.5, 1 - R.x * Q.k) * dt; R.tx = R.x; R.think = R.loose = R.hit = 0;
    if (w.down > 2.2 && R.V < 17) { w.down = 0; w.hp = 1; w.cd = 4; w.slot = -10; w.back = S.time; R.vx = 0; }
  }
  /** you strike: whoever is nearest on that side, if he is within reach when the arm is out */
  const reach = (side) => { let best = null, far = 3.4; for (const R of S.rivals) { const dx = (R.x - S.x) * side; if (!R.brawl.down && dx > 0.2 && dx < far && Math.abs(R.d - S.d) < 2.4) { far = dx; best = R; } } return best; };
  function swing(side) {
    const f = S.brawl, o = reach(side), twice = f.was === side && S.time - f.press < 0.7, kind = (o && Math.abs(o.x - S.x) > 1.7) || twice ? 'kick' : 'punch', K = BLOWS[kind]; f.press = S.time; f.was = twice ? 0 : side;
    f.t = f.dur = K.dur; f.side = side; f.kind = kind; f.hit = 0; f.cd = K.cd; f.open = true;
  }
  function mine(dt, racing, input) {
    const f = S.brawl, l = input.punchL, r = input.punchR; f.cd -= dt; if ((l || r) && f.cd <= 0.12) { if (racing && !S.down && !S.pi && f.cd <= 0) { swing(l ? -1 : 1); input.punchL = input.punchR = false; } } else input.punchL = input.punchR = false; // pressed a breath too early it still counts
    if (f.t <= 0) return; f.t = Math.max(0, f.t - dt); const K = BLOWS[f.kind]; if (!f.open || f.dur - f.t < K.land) return; f.open = false;
    const R = reach(f.side); if (!R || Math.abs(R.x - S.x) > K.side || Math.abs(R.d - S.d) > K.along) { f.combo = 0; return; }
    const w = R.brawl, early = w.phase === 'hold' || w.t > 0, hard = f.kind === 'kick' || early || f.combo > 1; f.hit = 1; f.lands++; f.combo++; w.hp -= K.hurt * (early ? 1.2 : 1); w.stun = 0.75; w.t = 0; w.foul++; w.wait = 0; if (w.phase === 'hold') w.phase = 'close'; S.shake = Math.max(S.shake, hard ? 0.2 : 0.12);
    emit({ type: 'blow', by: 'YOU', on: R.name, id: R.id, side: f.side, kind: f.kind, hard }); free(R, f.side * (hard ? 1.1 : 0.7)); if (w.hp <= 0.02) floor(R, f.side);
  }
  /** his blow lands on you */
  function struck(R) {
    const w = R.brawl, f = S.brawl, B = S.B, K = BLOWS[w.kind], hard = w.kind === 'kick'; if (S.down || S.safe > 0 || Math.abs(R.x - S.x) > K.side || Math.abs(R.d - S.d) > K.along || (S.x - R.x) * w.side < 0) return;
    w.hit = 1; f.combo = 0; f.hp = Math.max(0, f.hp - level().hurt * (hard ? 1.25 : 1)); B.V *= 0.95; S.shake = Math.max(S.shake, 0.3); B.wob = Math.max(B.wob || 0, 0.4 + 0.3 * (1 - f.hp)); emit({ type: 'blow', by: R.name, on: 'YOU', id: R.id, side: w.side, kind: w.kind, hard });
    if (clear(S.d, S.x, S.x + w.side * 1.3, R)) ctx.push(w.side * (hard ? 2.4 : 1.7)); if (f.hp <= 0) { f.falls++; grace = 3.5; ctx.fall(w.side); emit({ type: 'floored', who: 'YOU', by: R.name, side: w.side }); }
  }
  /** once a step, before anybody moves */
  function step(dt, racing, input) {
    const f = S.brawl, L = level(), left = S.end - S.d; mine(dt, racing, input); if (S.down) { grace = Math.max(grace, 2); if (f.hp <= 0) f.hp = 0.7; } else { grace -= dt; f.hp = Math.min(1, f.hp + dt * 0.025); }
    if (racing && !S.pi && S.d - S.from > 200 && left > RUN + 200) S.rivals.forEach((R, i) => { // lost in the dark behind you: the next one out of it is nearer. Never closer than your mirror shows
      const to = S.d - 88 - i * 7; if (R.d < S.d - 125 && !R.brawl.down && !ctx.others().some((o) => o !== R && Math.abs(o.d - to) < 9)) { R.d = to; R.x = R.tx = clamp(TRACK.lineAt(to), -3, 3); R.vx = R.think = R.loose = R.hit = R.yaw = R.yawR = 0; R.V = Math.max(R.V, Math.min(V(), 45)); }
    });
    const quiet = !racing || S.pi || S.down || grace > 0 || left < RUN; next -= dt; let busy = 0, by = false;
    for (const R of S.rivals) {
      const w = R.brawl; w.cd -= dt * (lonely > 3 ? 3 : 1); if (w.down) continue; if (Math.abs(R.d - S.d) < 2.5 && Math.abs(R.x - S.x) < 2.8) by = true; w.hp = Math.min(1, w.hp + dt * 0.02); const was = w.t; w.t = Math.max(0, w.t - dt); const K = BLOWS[w.kind]; if (was > 0 && w.dur - was < K.land + 0.06 && w.dur - w.t >= K.land + 0.06) struck(R);
      if (w.phase === 'far') continue; busy++; if (quiet || R.loose > 0) { leave(R); continue; }
      const g = R.d - S.d; if (w.phase === 'close' && Math.abs(g) > 4 && (R.x - S.x) * w.on < -0.8 && Math.abs(S.x - w.on * BESIDE) < TRACK.sample(TRACK.main, TRACK.wrap(R.d), Q).bl - 0.9 && !S.rivals.some((o) => o !== R && o.brawl.phase !== 'far' && o.brawl.on === -w.on)) w.on = -w.on; /* he comes on the side he is on */ const side = w.on; w.wait += dt;
      if (w.stun > 0) { w.stun -= dt; if (w.stun <= 0 && w.foul > 1 && rnd() < 0.4) { leave(R); continue; } }
      if (w.phase === 'blow') { if (w.t <= 0) leave(R); continue; }
      R.aim ||= { x: 0, v: 0 }; R.aim.x = S.x + side * BESIDE; R.aim.v = S.B.V * Math.sin(S.B.phi); const out = (R.x - S.x) * side, near = Math.abs(g) < 1.8 && out > 0.85 && out < 2.6;
      if (w.phase === 'close') { if (near && w.stun <= 0) { w.phase = 'hold'; w.wait = 0; w.side = -side; w.kind = out > 1.85 || rnd() < 0.2 ? 'kick' : 'punch'; emit({ type: 'alongside', who: R.name, id: R.id, side }); } else if (w.wait > 6.5) leave(R); }
      else if (Math.abs(g) > 3.5 || Math.abs(R.x - S.x) > 3.4) { w.phase = 'close'; w.wait = 3; } // you shook him off: he tries once more
      else if (w.wait > L.hold) { w.phase = 'blow'; w.t = w.dur = BLOWS[w.kind].dur; w.hit = 0; }
    }
    lonely = by || quiet ? 0 : lonely + dt; if (lonely > 3) next = Math.min(next, 0.2); // nobody at your elbow for a while: the next one does not wait his turn
    if (quiet || next > 0 || busy >= L.crowd) return;
    let pick = null, best = 1e9; for (const R of S.rivals) { const w = R.brawl, g = Math.abs(R.d - S.d); if (w.down || w.phase !== 'far' || w.cd > 0 || g > 50 || R.loose > 0) continue; const c = g + (R === last ? 40 : 0); if (c < best) { best = c; pick = R; } }
    if (!pick) return; TRACK.sample(TRACK.main, TRACK.wrap(S.d), Q); const taken = (s) => S.rivals.some((o) => o.brawl.phase !== 'far' && o.brawl.on === s), room = (s) => !taken(s) && Math.abs(S.x + s * BESIDE) < Q.bl - 0.9, his = pick.x > S.x ? 1 : -1, side = room(his) ? his : room(-his) ? -his : 0; if (!side) return;
    Object.assign(pick.brawl, { phase: 'close', on: side, wait: 0, foul: 0 }); pick.plan = null; pick.defend = 0; last = pick; next = L.rest;
  }
  /** the most he may do now: in the bunch he keeps his place near you, at your elbow he keeps your pace, on the last stretch he rides for himself */
  function cap(R) {
    const w = R.brawl, g = R.d - S.d, v = V(); if (S.end - S.d < RUN || S.done || S.over) { R.chase = false; return 999; } R.chase = R.chase ? g < -16 : g < -30; /* left behind: he comes after you with all he has */ if (w.phase === 'blow') return Math.max(8, v - g);
    if (w.phase !== 'far') return Math.max(8, v + clamp(-g * 0.9, -13, 16)); return Math.max(12, v + clamp((w.slot - g) * 0.25, -12, 18));
  }
  /** how hard he rides: to stay with you he may use all the bike has, and a breath more when he is out of your sight */
  const pace = (R, own) => (S.end - S.d < RUN ? own : R.d - S.d < -90 ? 1.1 : 1.02);
  return { reset, step, slide, cap, pace, clear };
}
