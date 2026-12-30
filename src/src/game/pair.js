// STREET FIGHT: how two police riders work together (patrol.js). They agree on one rider: the one in front, the wildest, or whoever is nearest, and that is not always you.
// Then one of them goes to his elbow with the baton (brawl.js) and the other one rides past, sits down before his wheel and takes the speed out of him.
//
//   go    past him, on the side his partner leaves free   ·   sit   in front of him, a little slower every second   ·   rest   back among the others: next time it may be the other way round
//
// Fair: the one in front covers one lane and moves across slowly, so there is always a way round him. He never brakes hard, and he never lets you run into him: come nearer than PAIR.least and he rides on.
import * as TRACK from './track/circuit.js';

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), Q = {};
/** hold = seconds they stay with one man before they look round again · sit, rest = seconds in front of him, and until the next time · gap, least = metres before his wheel: where he sits, and nearer than that he never lets anybody come · slow = the share of your speed he takes away · across = m/s sideways while he does it
 *  reach = metres: how far up the road they go for somebody · lead, wild, own = what it counts for to be in front, for every man put on the road (at the most), and for being the last one they were after */
export const PAIR = { hold: 11, sit: 5, rest: 7, gap: 11, least: 6.5, slow: 0.15, across: 1.7, reach: 170, lead: 13, wild: [5, 20], own: -9 };

export function createPair(ctx) {
  const { S, rnd } = ctx; let T = '', till = 0, man = null, part = 'rest', t = 0, x = 0, v0 = 0, side = 1; const you = { id: 'YOU', d: 0, x: 0, V: 0, you: true };
  const him = (id) => { if (id !== 'YOU') return S.rivals.find((o) => o.id === id && !o.brawl.down) || null; if (S.foot || S.down || S.pi) return null; you.d = S.d; you.x = S.x; you.V = S.B.V * Math.cos(S.B.phi); return you; };
  const fit = (R) => !R.brawl.down && !R.near && !(R.loose > 0);
  function reset() { T = ''; till = 0; free(); part = 'rest'; t = 0; }
  function free() { if (man) { man.front = false; if (man.brawl.phase === 'far') man.aim = null; } man = null; }
  /** who has earned it: the front man, the one with the most falls on his account, the nearest */
  function choose(R) {
    let best = '', most = -1e9, first = -1e9; const all = ['YOU', ...S.rivals.map((o) => o.id)].map(him).filter(Boolean); for (const o of all) first = Math.max(first, o.d);
    for (const o of all) { const g = o.d - R.d; if (g < -30 || g > PAIR.reach) continue; const put = o.you ? S.brawl.downs : o.brawl.put || 0, c = -Math.abs(g) / 6 + (o.d === first ? PAIR.lead : 0) + Math.min(PAIR.wild[1], put * PAIR.wild[0]) + (o.id === T ? PAIR.own : 0) + rnd() * 12; if (c > most) { most = c; best = o.id; } } return best;
  }
  const room = (o, s) => { TRACK.sample(TRACK.main, TRACK.wrap(o.d), Q); return Math.abs(o.x + s * 2) < Q.bl - 0.9; };
  /** once a step, before they move */
  function look(dt, on) {
    const both = on ? S.patrol.filter(fit) : []; if (!both.length) { free(); T = ''; till = 0; for (const R of S.patrol) R.after = ''; return; }
    till -= dt; if (till <= 0 || !him(T)) { const was = T; T = choose(both[0]); till = PAIR.hold * (0.8 + 0.4 * rnd()); if (T !== was) { free(); part = 'rest'; t = Math.min(t, 1.5); } }
    for (const R of both) R.after = T; const o = him(T); if (both.length < 2 || !o) { free(); return; }
    t -= dt; if (part === 'rest') { if (t > 0) return; const R = both.filter((q) => q.brawl.phase === 'far' && Math.abs(q.d - o.d) < 45).sort((a, b) => b.d - a.d)[0]; if (!R) return; const mate = both.find((q) => q !== R); man = R; man.front = true; part = 'go'; t = 6; side = mate.brawl.phase !== 'far' && mate.brawl.mark === T ? -mate.brawl.on : R.x > o.x ? 1 : -1; if (!room(o, side)) side = -side; return; }
    const g = man ? man.d - o.d : 0; if (!man || !both.includes(man) || man.brawl.phase !== 'far' || t <= 0 || g < (part === 'sit' ? -1.5 : -60) || g > 45) { free(); part = 'rest'; t = PAIR.rest * (0.8 + 0.4 * rnd()); return; }
    if (part === 'go' && g > PAIR.least + 1.5) { part = 'sit'; t = PAIR.sit; x = man.x; v0 = Math.max(14, o.V); }
  }
  /** how fast this one may be now, or null: as brawl.js says. Where he has to be is in R.aim */
  function lead(R, dt) {
    const w = R.brawl, o = him(R.after || ''); if (!o || w.phase !== 'far') return null; const g = R.d - o.d;
    if (R !== man) { if (o.you) return null; R.chase = false; if (Math.abs(g) < 26 && w.cd <= 0) ctx.fight().send(R, o); return Math.max(12, o.V + clamp((-3 - g) * 0.5, -9, 14)); } // to a rival's elbow, however far up the road he is
    R.chase = false; w.cd = Math.max(w.cd, 0.8); R.aim ||= { x: R.x, v: 0 }; R.aim.v = 0; TRACK.sample(TRACK.main, TRACK.wrap(R.d), Q); const lim = Q.bl - 0.9;
    if (part === 'go') { if (g < -24) { R.aim = null; return Math.max(12, o.V + 14); } R.aim.x = clamp(o.x + side * 2, -lim, lim); return Math.max(12, o.V + clamp((PAIR.gap - g) * 0.8, 3, 13)); }
    x += clamp(o.x - x, -PAIR.across * dt, PAIR.across * dt); R.aim.x = clamp(x, -lim, lim); const k = clamp(1 - t / PAIR.sit, 0, 1) * 1.6, goal = v0 * (1 - PAIR.slow * Math.min(1, k)), cap = g < PAIR.least ? o.V + (PAIR.least - g) * 2.5 + 0.5 : g > PAIR.gap + 6 ? Math.min(goal, o.V) - 2 : goal;
    if (!o.you && Math.abs(o.x - R.x) < 1.4) o.pen = { v: Math.max(12, R.V), till: S.time + 0.2 }; return Math.max(12, cap);
  }
  return { reset, look, lead, get part() { return part; }, get man() { return man; }, get target() { return T; } };
}
