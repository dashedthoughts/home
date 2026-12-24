// REDLINE head to head: one against one, from a line across the road to a gate across the road. Pure logic, no rendering.
//
// Two ways into the same race. From the race menu it is set up like any other race (sim.js) and S.duel is filled in here. In free drive nothing is set up
// again: a courier waits a little before the start line of one of the routes in track/routes.js (DUELS), you say yes, you roll up side by side and the race is on.
//
// Read by the page (S.duel, null when there is none):
//   phase   'offer' = one of them is waiting for you · 'line' = you said yes, rolling up to the start line · 'race' · 'done' = somebody has won
//   route, id, who, rid     the route (routes.js), its id, the rival's name and id
//   start   metres to the start line · left = metres to the finish · len = the whole of it
//   gap     how far you lead, metres (behind: less than 0) · me, him = how far along you are, 0 to 1
//   count   3 2 1 before the line · t = seconds since it · home = the rival is through the gate and you are not · late = you never got there in time
//   result  { won, who, by (metres), secs, time, his, best, old, wins, next } when it is over
import * as TRACK from './track/circuit.js';
import { duelsOf, planOf, FOES } from './track/routes.js';
import { RIVALS, CARS } from './config.js';

const { sample, wrap, gap } = TRACK;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
/** how long you have after the other one is home, seconds */
export const LATE = 14;
/** where he waits, metres before the start line, and the last moment to say yes */
const WAIT = 190, LAST = 110;

/**
 * How each of them drives, on top of how fast (pace, config.js). They all follow a real racing line on the tyres you have (stepDriver, sim.js).
 *   pace    one against one he drives a shade harder, or easier, than in a field of four
 *   lead    where he likes to be, metres in front of you · near, far = how hard a hand nobody sees holds him there, as a share of his pace: near when he is behind, far when he is in front
 *   nerve   seconds with your lights in his mirror before he may brake too late · slip = how likely, at each bend after that
 *   guard   how likely he is to cover the inside, once, before a bend you could take from him · rest = seconds before he does it again
 *   nos     seconds between two shots of nitrous · dash = he keeps one for the last straight
 */
export const MANNERS = {
  otto: { pace: 1.038, lead: -2, near: 0.09, far: 0.3, nerve: 2, slip: 0.5, guard: 0, rest: 99, nos: 17, dash: false }, // tidy, polite, and he hears you coming
  mira: { pace: 1.018, lead: 1, near: 0.11, far: 0.22, nerve: 3.2, slip: 0.34, guard: 0.35, rest: 16, nos: 9, dash: true }, // sits in your wake and goes past on the straight
  kurogane: { pace: 0.977, lead: 4, near: 0.14, far: 0.18, nerve: 4.5, slip: 0.22, guard: 0.85, rest: 11, nos: 12, dash: true }, // shuts the door once, and means it
};

export function createDuel(ctx) {
  const { S, emit, rnd, input } = ctx, W = {};
  let H = {};
  const on = () => S.duel && (S.duel.phase === 'line' || S.duel.phase === 'race');

  function reset() { H = { wait: 25, last: -1, sweep: 0 }; S.duel = null; TRACK.closeRoads(null); }
  /** the numbers the page shows, for a duel of either kind */
  const fresh = (r, R, from, len, phase) => ({ phase, route: r, id: r.id, who: R.name, rid: R.id, idx: R.idx, from, to: from + len, len, start: from - S.d, left: len, gap: S.d - R.d, me: 0, him: 0, count: 0, t: 0, home: false, late: false, result: null, idle: 0 });
  /** a duel from the race menu */
  function menu(r) { S.duel = fresh(r, S.rivals[0], S.from, S.len, 'race'); }
  function measure(D, R) { D.start = D.from - S.d; D.left = Math.max(0, D.to - S.d); D.gap = S.d - R.d; D.me = clamp((S.d - D.from) / D.len, 0, 1); D.him = clamp((R.d - D.from) / D.len, 0, 1); }

  // ---------------------------------------------------------------- how he races
  /** the pace of this moment: his own, and a small hand that keeps two cars in sight of each other. What he does with it is up to him (MANNERS) */
  function brain(R, dt, pace) {
    const M = MANNERS[R.id], g = R.d - S.d, V = Math.max(20, R.V), left = S.duel.to - R.d, c = nextBend(R.d), cd = c ? wrap(c.s - wrap(R.d)) : 1e9, behind = g > 3 && g < 26 && !S.pi;
    const off = g - M.lead, d = Math.abs(off), k = clamp((d - 6) / 60, 0, 1), out = clamp((d - 70) / 160, 0, 1), want = left < 260 ? R.ease || 0 : off > 0 ? -M.far * k - 0.13 * out : (M.near * k + 0.1 * out) * ctx.keen(), rate = d > 30 ? 0.09 : 0.03; // the last stretch is nobody's but yours
    R.ease = (R.ease || 0) + clamp(want - (R.ease || 0), -rate * dt, rate * dt); // it leans on him slowly: he never leaps and never parks
    pace *= M.pace * (1 + R.ease);
    // your lights in his mirror: sooner or later he brakes too late, runs wide, and the inside is yours
    R.press = behind && S.B.V > V * 0.8 ? R.press + dt : Math.max(0, R.press - dt * 0.5);
    if (c && R.press > M.nerve && cd < 25 && R.wide <= 0 && R.cornerSeen !== c) { R.cornerSeen = c; if (rnd() < M.slip) { R.wide = 1.7; R.defend = 1.4; R.side = -c.dir; R.press = -4; emit({ type: 'mistake', who: R.name }); } }
    // one move to the inside, held until he is through the bend, and then not again for a while
    R.guarded = Math.max(0, (R.guarded || 0) - dt);
    if (c && behind && M.guard && R.guarded <= 0 && R.wide <= 0 && R.defend <= 0 && S.B.V > R.V - 1 && cd < 150 && cd > 40 && R.defCorner !== c) { R.defCorner = c; if (rnd() < M.guard) { R.side = c.dir; R.defend = Math.min(3.4, cd / V + 0.5); R.guarded = M.rest; } }
    R.boostCd -= dt; const clear = cd > 190 || (c && c.level < 2 && cd > 90);
    if (R.boostCd <= 0 && clear && S.duel.t > 4 && (g < -5 || behind || (M.dash && left < 420))) { R.boost = 1.6; R.boostCd = M.nos * (0.8 + rnd() * 0.5) * (g < -45 ? 0.55 : 1); }
    return pace;
  }
  const nextBend = (d) => { const s = wrap(d); let best = null, bd = 1e9; for (const c of TRACK.corners) { const g = wrap(c.s - s); if (g < bd) { bd = g; best = c; } } return best; };

  // ---------------------------------------------------------------- free drive: he waits, you say yes
  /** the head to head whose start line is coming up, or null. Where two start close together they take turns */
  function ahead() {
    const a = duelsOf(TRACK.mapId, TRACK.flipped).map((r) => ({ r, from: S.d + wrap(planOf(r).from - S.d) })).filter((q) => q.from - S.d > 330 && q.from - S.d < 860 && (!H.only || q.r.id === H.only)).sort((p, q) => p.from - q.from);
    const [p, q] = a; return !p || p.from - S.d > (H.only ? 860 : 660) ? null : q && p.r.id === H.gave && q.from - p.from < 200 ? q : p;
  }
  /** who waits there: the first of the three you have not beaten on this route, but never the same one twice running if somebody else will do */
  function foe(id) { const n = S.marks.duels[id]?.beat || 0, left = FOES.filter((_, k) => !(n & (1 << k))), list = left.length ? left : FOES; return list.find((i) => i !== H.last) ?? list[0]; }
  function put(r, from, idx, d, V) {
    const o = RIVALS[idx], c = CARS[o.car]; H.last = idx; sample(TRACK.main, wrap(d), W);
    const R = ctx.driver({ ...o, idx, d, x: -W.bl * 0.5, tx: -W.bl * 0.5, V, spec: c, w: c.w, l: c.l, mass: c.mass, dir: 1, flash: 0, boostCd: 5 + rnd() * 4 }); S.rivals = [R]; return R;
  }
  function call() { // is it time for somebody to be waiting?
    if (S.heat || S.pi || S.B.V < 8 || S.next || S.duel) return; const a = ahead(); if (!a) return;
    const R = put(a.r, a.from, foe(a.r.id), a.from - WAIT, 0), at = a.from - WAIT; S.cars = S.cars.filter((c) => Math.abs(c.d - at) > 16);
    S.duel = fresh(a.r, R, a.from, planOf(a.r).len, 'offer'); H.gave = a.r.id; H.only = null; emit({ type: 'duel-offer', id: a.r.id, who: R.name, rid: R.id });
  }
  function off(why, wait = 45 + rnd() * 30) { const D = S.duel; if (!D) return; const live = on(); S.duel = null; H.wait = wait; TRACK.closeRoads(null); for (const R of S.rivals) R.gone = true; for (const c of S.cars) c.aside = 0; emit({ type: 'duel-off', why, live, who: D.who }); }
  function accept() { const D = S.duel; D.phase = 'line'; D.idle = 0; S.zone = null; S.prompt = null; H.sweep = 0; TRACK.closeRoads(D.route); emit({ type: 'duel-on', id: D.id, who: D.who }); }
  /** how fast you roll up to the line: the pace of a street in town, of a slip road elsewhere */
  const roll = (D) => clamp(ctx.laneSpeed(D.from) * 0.42, 12, 22);
  /** the most you may do on the way to the line: free until you are near him, then at his pace. The pedals only: nothing touches the wheel */
  function limit() { const D = S.duel; if (!D || D.phase !== 'line') return 999; const v = roll(D), far = D.from - WAIT - 30 - S.d, R = S.rivals[0]; return far > 0 ? Math.sqrt(v * v + 2 * 7 * far) : D.gap > 1.5 ? Math.max(3, Math.min(v, R.V - Math.min(6, D.gap - 1))) : v; }

  /** rolling up: he pulls away as you come, takes the other half of the road, and is beside you before the line */
  function escort(R, dt) {
    if (R.loose > 0 && ctx.spun(R, dt)) return;
    const g = R.d - S.d, V = Math.max(0, S.B.V); sample(TRACK.main, wrap(R.d), W); let want = 0;
    if (!R.pick && g < 6 + (V * V) / 18) R.pick = S.x > 0.2 ? -1 : 1; // he sets off so that he is up to your speed just as you come level
    if (R.pick) want = Math.max(0, V - clamp(g * 0.9, -9, 6));
    if (R.pick && g > 3 && Math.abs(S.x) > 0.6) R.pick = S.x > 0 ? -1 : 1; // not beside you yet: he takes whichever half you leave him
    R.V += clamp(want - R.V, -11 * dt, 9 * dt); R.brake = want < R.V - 0.6; R.tx = (R.pick || -1) * (R.pick > 0 ? W.br : W.bl) * 0.5;
    const s = clamp((R.tx - R.x) * 0.9, -3.4, 3.4) * Math.min(1, R.V / 8); R.vx += (s - R.vx) * (1 - Math.exp(-dt * 4)); R.x += R.vx * dt; R.beta *= Math.exp(-dt * 3); R.roll *= Math.exp(-dt * 5); R.yaw += R.yawR * dt; R.yawR += (-26 * R.yaw - 8 * R.yawR) * dt; if (R.hit > 0) R.hit -= dt; R.d += R.V * dt;
  }
  /** the road belongs to the two of you: whoever is on it keeps to the edge and stops, and is gone as soon as he is out of sight */
  function sweep(dt) {
    if ((H.sweep -= dt) > 0) return; H.sweep = 0.2; const D = S.duel, yes = D.phase !== 'offer', a = yes ? S.d - 80 : D.from - 60, b = D.to + 240, see = D.phase === 'race' ? 330 : 230;
    const stay = (c) => { const g = c.d - S.d; if (c.d < a || c.d > b) return true; if (yes) c.aside = 1; return Math.abs(g) < 60 || (g > 0 && g < see && !ctx.hidden(c.d)); };
    S.cars = S.cars.filter(stay); if (S.posts.length) S.posts = S.posts.filter(stay);
  }
  /** may a new car be put there? */
  const free = (d) => { const D = S.duel; return !D || D.phase === 'done' || d < (D.phase === 'offer' ? D.from - 60 : S.d - 80) || d > D.to + 240; };

  function finish() {
    const D = S.duel, R = S.rivals[0], M = S.marks, won = !D.home && !D.late, speed = (v) => Math.max(14, v), secs = won ? Math.max(0.01, (D.to - R.d) / speed(R.V)) : D.late ? null : Math.max(0.01, D.t - D.his), rec = (M.duels[D.id] ||= { beat: 0, t: 0 }), k = FOES.indexOf(D.idx);
    const old = rec.t, best = !D.late && (!old || D.t < old); M.duels[D.id] = rec; if (best) rec.t = Math.round(D.t * 100) / 100;
    if (won) { rec.beat |= 1 << k; M.wins[D.rid] = (M.wins[D.rid] || 0) + 1; ctx.fill(0.5); } const left = FOES.filter((_, i) => !(rec.beat & (1 << i))), up = won ? left[0] ?? FOES[(k + 1) % 3] : D.idx;
    D.phase = 'done'; D.idle = 0; D.result = { won, who: D.who, by: Math.abs(D.gap), secs, time: D.late ? 0 : D.t, his: won ? D.t + secs : D.his, best, old, wins: M.wins[D.rid] || 0, beaten: 3 - left.length, next: up, nextName: RIVALS[up].name };
    R.gone = true; H.wait = 40 + rnd() * 30; S.chaseCd = Math.max(S.chaseCd, 25); emit({ type: 'duel-end', id: D.id, late: D.late, ...D.result });
  }
  /** the same road again, straight after: a blink, and you are both rolling up to the line */
  function again(idx) {
    const D = S.duel, r = D.route, from = D.from, V = roll(D), R = put(r, from, idx, from - WAIT + 30, V); R.pick = 1; R.x = W.br * 0.5; ctx.place(from - WAIT + 30, -W.bl * 0.5, V);
    S.cars = S.cars.filter((c) => c.d > from + 800); S.duel = fresh(r, R, from, D.len, 'line'); accept(); emit({ type: 'duel-again' });
  }

  // ---------------------------------------------------------------- once a step, in free drive
  function roam(dt, act, cruise) {
    const D = S.duel, R = S.rivals[0];
    if (!D) { if (R) { cruise(R, dt); if (Math.abs(R.d - S.d) > 300 || S.pi) S.rivals = []; } else if ((H.wait -= dt) <= 0) call(); return; }
    if (!R || S.pi || S.nick > 0) { off(S.pi ? 'away' : 'police', S.pi ? 12 : 45); return; }
    R.flash = 0;
    if (D.phase === 'offer') {
      sweep(dt); measure(D, R); R.flash = 1; if (S.heat) { off('police'); return; }
      if (act && !act.used && D.start > LAST) { act.used = true; accept(); return; }
      if (D.start < LAST || D.start > 900 || (D.idle += dt) > 45) off('passed', D.start > 900 ? 15 : 30);
      return;
    }
    if (D.phase === 'line') {
      sweep(dt); escort(R, dt); measure(D, R); D.count = D.start < roll(D) * 3 ? Math.min(3, Math.ceil(D.start / Math.max(6, S.B.V))) : 0; if (D.count && D.count !== D.said && D.count < (D.said || 4)) { D.said = D.count; emit({ type: 'count', n: D.count }); }
      if ((D.idle = S.B.V < 3 ? D.idle + dt : 0) > 20 || D.start > 1000) { off('left'); return; }
      if (D.start <= 0) { D.phase = 'race'; D.count = 0; D.t = 0; R.V = Math.max(R.V, S.B.V); R.think = R.defend = R.press = R.ease = 0; emit({ type: 'go', launch: '', duel: true }); }
      return;
    }
    if (D.phase === 'race') {
      sweep(dt); D.t += dt; ctx.stepDriver(R, dt, brain(R, dt, ctx.pace(R)), 999); measure(D, R);
      if (R.d >= D.to && !D.home && S.d < D.to) { D.home = true; D.his = D.t - (R.d - D.to) / Math.max(5, R.V); emit({ type: 'duel-home', who: D.who }); }
      if (S.d >= D.to) { D.t -= (S.d - D.to) / Math.max(5, S.B.V); finish(); } else if (D.home && D.t - D.his > LATE) { D.late = true; finish(); }
      return;
    }
    // it is over: he drives on, and the turnings open again behind you
    cruise(R, dt); D.idle += dt; if (S.d > D.to + 90 || D.late) TRACK.closeRoads(null);
    if (act && !act.used && !D.used) { act.used = true; again(D.result.next); return; }
    if (D.idle > 14 || S.d < D.from - 300) { S.duel = null; TRACK.closeRoads(null); emit({ type: 'duel-off', why: 'done', live: false, who: D.who }); }
  }
  /** a duel from the race menu: what the page shows. True when you have been waited for long enough */
  function watch() { const D = S.duel, R = S.rivals[0]; measure(D, R); if (S.count > 0) return false; D.t = S.raceT; if (R.home && !D.home && S.d < D.to) { D.home = true; D.his = R.home; emit({ type: 'duel-home', who: D.who }); } return (D.late = D.home && S.raceT - R.home > LATE); }

  return {
    reset, menu, roam, brain, watch, limit, free, on, off, again: () => { if (S.duel?.phase === 'done') again(S.duel.result.next); },
    /** no thanks: he goes home, and somebody else turns up later. Or: I have read who won */
    decline() { const p = S.duel?.phase; if (p === 'offer') off('no', 40); else if (p === 'done' && S.roam) S.duel.idle = 99; },
    /** you turned round: an offer is off, a race goes on (sim.js does not turn the map during one) */
    turn() { if (S.duel) off('turned', 20); },
    leave() { S.duel = null; S.rivals = []; H.wait = Math.max(H.wait, 20); TRACK.closeRoads(null); },
    /** test hook: somebody is waiting at the next line you come to, or at this route's */
    soon(id) { H.wait = 0; H.only = id || null; },
  };
}
