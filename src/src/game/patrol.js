// REDLINE, STREET FIGHT: police on motorbikes. The cars stay away from a fight; these ride in it. They are riders like the others: the same machine under them, the same driver
// code (stepDriver in sim.js), the same fists (brawl.js), and a baton. Each goes for whoever is the nearest ahead of him, and that can be you or one of the six.
// Knocked off, he comes back once. After the second time he stays where he is.
//
// They come in waves (WAVES), and never unannounced: SIREN.lead seconds before they are there S.siren tells the picture, the sound and the screen how far behind you they still are (police-audio.js,
// render/world.js, FightHud.jsx). On the two harder levels they come in pairs and work together (pair.js).
//
// And they arrest you: one of them beside you while you lie, run or stand, for ARREST.hold seconds. The meter (S.bust, 0..1) fills where you can see it. Whoever runs straight to his
// bike is always away in time: until the moment a quick man would be riding again (FOOT.fair) the meter stops short of the end. Whoever takes his time does not get away.
//
// S.patrol = [] riders with the shape of a rival (id 'unit-1', name 'UNIT 1', cop: true, brawl with a baton). They are not in S.rivals and not in the standings.
import { CARS, WEAPONS } from './config.js';
import * as TRACK from './track/circuit.js';
import { createPair } from './pair.js';

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), wrapA = (a) => a - 2 * Math.PI * Math.round(a / (2 * Math.PI)), Q = {};
/** hold = seconds beside you until it is an arrest · near = metres · slow = m/s: faster than that he is riding by · warn = as far as the meter goes while you are still quick · grace = seconds you may be later than the quickest, on the three levels of difficulty · least = m/s: slower than that you stand · reach = metres: your time is up and he is this near: the meter waits for him, it does not run back */
export const ARREST = { hold: 1.1, near: 3.5, slow: 4.5, warn: 0.62, grace: { chill: 1.6, street: 0.55, redline: 0.4 }, least: 2.5, stand: 0.6, reach: 8 };
/** behind = metres: where one joins, out of the reach of your mirror · left = no use any more this close to the end · falls = how often he can be knocked off · room = metres he leaves you while you are quick · turn, back = how far ahead of you he turns round, and from how far behind he comes */
export const UNIT = { behind: 105, left: 700, falls: 2, room: 2.2, turn: 80, back: 150 };

/** the waves of a race: at = seconds after the start, from and how much later at the most (the second one counts from the first) · n = how many ride in it. late and mild on EASY, pairs on NORMAL, two pairs on HARD */
export const WAVES = { easy: [{ at: [48, 14], n: 1 }], one: [{ at: [26, 10], n: 1 }], two: [{ at: [26, 10], n: 2 }], all: [{ at: [22, 8], n: 2 }, { at: [36, 10], n: 2 }] };
/** lead = seconds from the first far siren until they are there · far = metres behind you at first · most = riders about at once */
export const SIREN = { lead: 9, far: 520, most: 2 };

/** what they are made of on the three levels: hp = what they can take, blow = how much heavier the baton lands on you than on the others. learns = for so many seconds he takes the same thing on his arm (brawl.js), 0 = never. Mild on EASY; above that you want to parry it, or take it off them */
export const LAW = { chill: { hp: 1.2, blow: 1, learns: 0 }, street: { hp: 3.1, blow: 1.45, learns: 4 }, redline: { hp: 3.2, blow: 1.35, learns: 5 } };

export function createPatrol(ctx) {
  const { S, emit, rnd } = ctx; let next = 0, n = 0, wave = 0, shape = null, still = 0; const pair = createPair(ctx);
  /** what comes tonight. A single race on EASY gets one of them, late; on EASY there is never a pair, whatever the season says */
  const plan = () => { if (!ctx.on()) return []; const c = ctx.cfg(), f = c.fight, easy = c.difficulty === 'chill'; if (f) return (f.level || 0) < 1 || easy ? WAVES.one : f.level > 1 ? WAVES.all : WAVES.two; return easy ? WAVES.easy : c.difficulty === 'redline' ? WAVES.all : WAVES.two; };
  function reset() { S.patrol = []; S.siren = null; n = wave = 0; still = 0; pair.reset(); const w0 = plan()[0]; next = w0 ? w0.at[0] + rnd1() * w0.at[1] : 1e9; const w = S.rivals[0]?.brawl; shape = w ? { ...w } : null; if (S.brawl) S.bust = 0; }
  const rnd1 = () => (S.brawl ? rnd() : 0); // the other modes draw the same numbers as ever
  /** the fight as brawl.js keeps it, with everything it has given the others, and his own things over it */
  const law = () => LAW[ctx.cfg().difficulty] || LAW.street, armed = (falls) => ({ ...shape, t: 0, dur: 0.4, side: 1, kind: 'punch', hp: law().hp, hpMax: law().hp, stun: 0, down: 0, phase: 'far', wait: 0, cd: 2, slot: -11, hit: 0, foul: 0, to: 0, weapon: falls ? null : 'baton', uses: falls ? 0 : WEAPONS.baton.uses, grudge: 0, mark: null, at: null, foot: null });
  function join(told = false) {
    let d = S.d - UNIT.behind; while (ctx.others().some((o) => !o.me && Math.abs(o.d - d) < 9)) d -= 9; if (d < S.from + 5) return false; const i = ++n, c = CARS.bike;
    const x = clamp(TRACK.lineAt(d), -2.5, 2.5), R = ctx.driver({ id: `unit-${i}`, name: `UNIT ${i}`, car: 'bike', cop: true, manner: 'kurogane', body: '#e9edf2', stripe: '#1b3f8f', pace: 0.96, bold: 0.8, idx: 20 + i, d, x, tx: x, spec: ctx.spec(), w: c.w, l: c.l, mass: c.mass, V: Math.max(24, Math.min(50, S.B.V + 8)) });
    ctx.minds().greet(R); R.brawl = armed(0); R.aim = null; R.blow = law().blow; R.learns = law().learns; R.falls = 0; R.fell = false; R.near = null; R.wave = wave; S.patrol.push(R); if (!told) { wave++; const N = plan()[wave]; next = N ? S.raceT + N.at[0] : 1e9; } emit({ type: 'unit', id: R.id, name: R.name, told }); return true;
  }
  /** the next wave: first you hear it, then you see its light, then it is there. Whoever is on the ground, in a side road or nearly home is left out of it; what is on its way waits behind you until you ride again */
  function announce(dt) {
    const W = plan()[wave], q = S.siren, out = () => S.patrol.filter((R) => R.falls < UNIT.falls).length;
    if (!q) { if (!W || S.raceT < next - SIREN.lead || S.down || S.pi) return; if (S.end - S.d < UNIT.left + SIREN.lead * 45) { wave = 99; return; } if (out() + W.n > SIREN.most) { next = Math.max(next, S.raceT + SIREN.lead + 6); return; } S.siren = { t: 0, far: SIREN.far, k: 0, n: W.n, left: W.n }; emit({ type: 'sirens', n: W.n }); ctx.fight().alarm(); return; }
    q.t += dt; const u = Math.min(1, q.t / SIREN.lead); q.far = SIREN.far + (UNIT.behind - SIREN.far) * u; q.k = u * u * (3 - 2 * u); if (u < 1 || S.down || S.pi) return;
    if (S.end - S.d < UNIT.left) { S.siren = null; wave = 99; emit({ type: 'sirens-off' }); return; } if (join(true)) q.left--; if (q.left > 0) return;
    S.siren = null; wave++; const N = plan()[wave]; next = N ? S.raceT + N.at[0] + rnd1() * N.at[1] : 1e9;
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
  const slack = () => { const f = S.foot; return f ? (f.phase === 'run' || f.phase === 'mount') && f.all > (f.fair || 99) + (ARREST.grace[ctx.cfg().difficulty] ?? 0.9) : true; };
  /** he comes for you: hard on the brakes behind you, the last metres at walking pace, and to your side. Whoever is ahead of you turns round */
  function come(R, dt, pace) {
    const w = R.brawl, g = T.d - R.d; w.phase = 'far'; w.t = w.wait = 0; w.cd = Math.max(w.cd, 1.5); R.plan = null; R.boost = R.defend = 0; TRACK.sample(TRACK.main, TRACK.wrap(R.d), Q);
    const lim = Q.bl - 0.8, s = T.x > lim - 1.5 ? -1 : T.x < -lim + 1.5 ? 1 : R.by || (R.x > T.x ? 1 : -1), x = clamp(T.x + s * 1.4, -lim, lim), d = T.d - (slack() ? 0.3 : UNIT.room);
    R.by = s; if (R.near || (g > -UNIT.turn && g < 13 && (g < -1.5 || R.V < 9))) return ride(R, dt, d - R.d, x - R.x);
    (R.aim ||= { x: 0, v: 0 }).x = x; R.aim.v = 0; const gap = g - UNIT.room; ctx.stepDriver(R, dt, pace, g < 0 ? 6 : gap <= 0 ? 0 : Math.min(45, Math.sqrt(2 * 7 * gap) + 1));
  }
  /** a bike at close quarters: it goes where its nose points, and turns as tight as its wheels let it. ds, dx = metres to where he wants to stand; none = he only turns to face down the road again. R.near = { a: where the nose points, 0 = down the road, v } */
  function ride(R, dt, ds = null, dx = 0) {
    TRACK.sample(TRACK.main, TRACK.wrap(R.d), Q); const keen = ds !== null && slack(), n = (R.near ||= { a: Math.atan2(R.vx, Math.max(8, R.V)), v: Math.max(0, R.V) }), lim = Q.bl - 0.6, away = ds === null, far = away ? 9 : Math.hypot(ds, dx); let off = away ? wrapA(-n.a) : far > 0.8 ? wrapA(Math.atan2(dx, ds) - n.a) : 0;
    if (Math.abs(off) > 2.2 && n.v > 1) off = Math.abs(off) * (Math.abs(R.x) > 1.2 ? -Math.sign(R.x) * (Math.cos(n.a) < 0 ? -1 : 1) : n.turn || Math.sign(off)); n.turn = Math.sign(off); // right round: by the side with more road
    const wide = Math.abs(off), stop = S.cars.some((c) => { const g = (c.d - R.d) * Math.cos(n.a); return g > 0 && g < 9 + n.v && Math.abs(c.x - R.x) < 1.8 && Math.abs(c.d - R.d) < (far > 9 ? 99 : far + 2); }), want = stop && wide < 0.5 ? 0 : away ? 5 : far < 0.8 ? 0 : Math.min(wide > 0.5 ? Math.min(4.2, Math.max(1.6, far * 1.1)) : far > 30 ? 19 : keen ? 16 : 13, Math.sqrt(2 * (keen ? 8 : 5) * (far - 0.6)) + 0.3);
    n.v = Math.max(0, n.v + clamp(want - n.v, -(far > 30 ? 12 : 9.5) * dt, (far > 30 || keen ? 8 : 5) * dt)); if (n.v >= 7 && wide > 0.4) n.a -= clamp(n.a, -0.8 * dt, 0.8 * dt); else n.a = wrapA(n.a + Math.sign(off) * Math.min(wide, Math.min(2.7, 0.7 + n.v * 0.6) * (n.v > 0.2 ? 1 : 0) * dt));
    R.V = n.v * Math.cos(n.a); R.vx = n.v * Math.sin(n.a); if (R.x * Math.sign(R.vx || 1) > lim) R.vx = 0; R.d += (R.V / Math.max(0.5, 1 - R.x * Q.k)) * dt; R.x += R.vx * dt; if (Math.abs(R.x) > lim + 0.2) R.x -= Math.sign(R.x) * Math.min(Math.abs(R.x) - lim - 0.2, 3 * dt);
    R.dir = Math.cos(n.a) < 0 ? -1 : 1; R.yaw = wrapA(n.a - Math.atan2(R.vx, R.dir < 0 ? Math.min(-8, R.V) : Math.max(8, R.V))); // hits.js, heading: what his speed does not say is in his yaw
    R.yawR = R.beta = R.nose = R.loose = R.hit = 0; R.tx = R.x; R.brake = want < n.v - 0.3; R.roll *= Math.exp(-dt * 5); if (away && wide < 0.04) { R.near = null; R.dir = 1; R.yaw = 0; R.V = Math.max(R.V, 2); }
  }
  /** the meter. Beside you it fills, and it empties as soon as you are away from him */
  function meter(dt, racing) {
    const V = Math.abs(S.B.V); still = racing && !S.down && V < ARREST.least && S.raceT > 6 ? still + dt : 0; const caught = racing && !S.pi && (S.foot || still > ARREST.stand), was = S.bust; you();
    const by = caught ? S.patrol.find((R) => !R.brawl.down && beside(R)) : null, most = slack() ? 1 : ARREST.warn; if (by) S.bust = Math.min(Math.max(most, was), was + dt / ARREST.hold); else S.bust = Math.max(0, was - dt * (S.foot ? (caught && slack() && S.patrol.some((R) => !R.brawl.down && Math.hypot(T.d - R.d, T.x - R.x) < ARREST.reach) ? 0 : 0.9) : 1.6));
    if (by && was < 0.3 && S.bust >= 0.3) emit({ type: 'boxed', by: by.name }); // the word on the screen: get moving
    if (by && S.bust >= 1) { S.busts = (S.busts || 0) + 1; emit({ type: 'arrest', by: by.name, id: by.id }); ctx.end('busted'); }
  }

  /** once a step, after the others have moved */
  function step(dt, racing) {
    if (racing) announce(dt); else S.siren = null; if (!S.patrol.length && !S.bust) return;
    you(); const hunt = racing && !S.pi && ((S.foot && S.foot.all > 0.5) || still > ARREST.stand); // from the lap they do not follow you into a side road
    pair.look(dt, racing && !hunt && !S.down /* you on the ground: that is what they came for */); for (const R of S.patrol) {
      const w = R.brawl; if (w.down) { if (!R.fell) { R.fell = true; R.falls++; R.near = null; R.dir = 1; R.aim = null; } if (ctx.foot.rival(R, dt, R.falls >= UNIT.falls)) { R.fell = false; const back = { ...w, ...armed(R.falls), back: S.time }; Object.assign(w, back); } continue; }
      R.markT = (R.markT || 0) - dt; if (w.phase === 'far' && R.markT <= 0) { R.markT = 0.5; mark(R); if (R.after) w.mark = R.after; }
      const own = S.done || S.over ? 0.75 : ctx.minds().think(R, dt, S.end - R.d), pace = S.done || S.over ? own : ctx.fight().pace(R, own), g = T.d - R.d;
      if (hunt && g < UNIT.back && !(R.loose > 0)) { come(R, dt, pace); R.hunting = true; continue; }
      if (R.hunting) { R.hunting = false; R.by = 0; R.aim = null; w.phase = 'far'; w.cd = 1.5; } if (R.near) { ride(R, dt); continue; }
      if (racing && R.d < S.d - 170 && !S.down && (R.lost = (R.lost || 0) + dt) > 4) { const d = S.d - UNIT.behind; if (!ctx.others().some((o) => o !== R && Math.abs(o.d - d) < 9)) { R.lost = 0; R.d = d; R.x = R.tx = clamp(TRACK.lineAt(d), -2.5, 2.5); R.V = Math.max(R.V, Math.min(45, S.B.V)); R.vx = R.think = 0; } } else if (R.d > S.d - 170) R.lost = 0; // out of sight for a while: he knows a shorter way
      const at = racing ? pair.lead(R, dt) : null; ctx.stepDriver(R, dt, pace, S.done || S.over ? 999 : at ?? ctx.fight().cap(R));
    }
    if (S.patrol.some(gone)) S.patrol = S.patrol.filter((R) => !gone(R)); if (S.brawl) meter(dt, racing);
  }
  const gone = (R) => R.falls >= UNIT.falls && R.brawl.down > 3 && Math.abs(R.d - S.d) > 160;
  return { reset, step, join, pair };
}
