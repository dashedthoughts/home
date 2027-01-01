// REDLINE, the other three drivers: how each of them thinks. What a car can do is the same for everybody (stepDriver in sim.js runs on the tyres, engine, brakes
// and air of physics.js). This file only decides how hard they drive, where they want to be, and when they go for it. Races, duels and free drive all use it.
//
//   form    how close to the best this car could do here somebody is driving, measured over the last half minute: 1 = the perfect lap. Yours is measured the same
//           way as theirs. They are racers of about your level, a little better than a poor drive and a little worse than a very good one, so a clean lap wins and a
//           sloppy one does not. It moves by a fraction of a percent a second, never more than the tyres allow, and not at all on the last stretch.
//   plan    a pass is planned before it is made: where, on which side, and it is given up if it does not come off
//
// Three ways of driving, and a player can put a name to each:
//   OTTO      the gentleman. Brakes early, leaves you room, never blocks. He waits for you to make the mistake, and hears you coming when you are behind him
//   MIRA      the shadow. Sits in your slipstream and comes past on the straight with all her nitrous at once
//   KUROGANE  the late braker. Goes down the inside of bends you thought were yours, and shuts the door on you, once
import * as TRACK from './track/circuit.js';

const { wrap } = TRACK;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

/**
 *   extra   how much better, or worse, than the level of the race · solo = the same, one against one
 *   late    seconds he brakes after the others do (before them: less than 0) · exit = what he gets back by being on the power sooner
 *   how     the pass he looks for: 'wait' for a slip of yours, 'tow' out of your wake, 'dive' down the inside
 *   guard   how likely he is to cover the inside, once, before a bend you could take from him · rest = seconds before he does it again
 *   nerve   seconds with your lights in his mirror before he may brake too late · slip = how likely at each bend after that · err = and with nobody about
 *   shot    seconds of nitrous he uses at a time · keep = what he leaves in the tank until the last straight
 */
export const MANNERS = {
  otto: { extra: -0.012, solo: -0.012, late: -0.16, exit: 0.02, how: 'wait', guard: 0, rest: 99, nerve: 2.2, slip: 0.42, err: 0.03, shot: 1.1, keep: 0 },
  mira: { extra: -0.004, solo: -0.004, late: 0, exit: 0, how: 'tow', guard: 0.3, rest: 18, nerve: 3.4, slip: 0.3, err: 0.05, shot: 2.4, keep: 0.3 },
  kurogane: { extra: 0.004, solo: 0.004, late: 0.13, exit: -0.01, how: 'dive', guard: 0.85, rest: 12, nerve: 4.5, slip: 0.22, err: 0.035, shot: 1.5, keep: 0.4 },
};
/** the race of light (light.js), by colour: RED dives, AMBER sits in your light, and the three behind them are there for the picture of six */
const LIT = { red: { ...MANNERS.kurogane, extra: 0.004 }, amber: { ...MANNERS.mira, extra: 0 }, rose: { ...MANNERS.mira, extra: -0.01 }, green: { ...MANNERS.kurogane, extra: -0.015 }, blue: { ...MANNERS.otto, extra: -0.02 } };
const mannerOf = (S, R) => (S.light && LIT[R.manner]) || MANNERS[R.manner || R.id];
/** and there everybody is given half as much road again before he is held back or helped on. burn = metres ahead of you at which nobody burns any more, last = the end of the race that is nobody's but yours */
const WIDER = { near: 45, ahead: 270, behind: 300, burn: 60, last: 500 };
/** the level of a race: even = the form you tie with · floor, roof = as badly and as well as they ever drive · start = what they expect of you before they have seen you drive
 *  chase = how much of a move on they get when you are out of their sight: on Easy hardly any, a lead somebody new has earned is his to keep
 *  keep = how much of what you are better or worse than that they are too: on Hard they drive their own race
 *  gift = what they leave you on top of that, as long as you do the driving and not the wall */
export const LEVELS = {
  chill: { even: 0.815, floor: 0.6, roof: 0.93, start: 0.77, chase: 0.25, keep: 0.7, gift: 0.05 },
  street: { even: 0.92, floor: 0.72, roof: 0.99, start: 0.895, chase: 0.7, keep: 0.7, gift: 0.01 },
  redline: { even: 0.98, floor: 0.8, roof: 1, start: 0.96, chase: 1, keep: 0.5, gift: 0.012 },
};
/** what keys make of the road and of the machine, so that a race is as close everywhere: in the streets ordinary cars hold the three up more than you, on a circuit nobody is in their way, and on two wheels, or in the one that slides,
 *  a person on keys gets less out of it than they do. A share of the pace, raced with scripted hands (0 on the mountain, and one against one) */
const EVEN = { street: 0.012, circuit: -0.01, two: -0.01, slide: -0.006 }, evened = (car, lit) => (lit ? 0.008 /* six of the same machine */ : car.bike ? EVEN.two : car.hang ? EVEN.slide : TRACK.SCENE?.pass ? 0 : TRACK.SCENE?.circuit ? EVEN.circuit : EVEN.street);
/** HOW A RACE IS TOLD, in seconds each of them is ahead of you (below 0: behind) at a place of it, 0..1 of the way, strongest first: good = for whoever drives well, fresh = for whoever does not yet. Your own driving, measured, lies between the two.
 *  Somebody is always in reach, in front or in the mirror, the lead is lost and won again, and it is decided on the last stretch, where nobody is helped or held. duel = the one you meet alone */
export const STORY = {
  good: [[0, 0.5, 0.35, 0.2], [0.1, 1.2, 0.8, 0.35], [0.28, 0.9, 0.35, -0.4], [0.42, 0.45, -0.35, -0.8], [0.54, -0.45, 0.35, -0.7], [0.68, 0.45, -0.35, -0.9], [0.82, 0.35, -0.5, -0.8], [0.93, -0.25, -0.6, -0.9], [1, -0.3, -0.6, -0.9]],
  fresh: [[0, 0.6, 0.45, 0.3], [0.1, 1.3, 0.9, 0.45], [0.35, 1.4, 0.8, -0.3], [0.5, 1.2, 0.35, -0.35], [0.65, 1.1, -0.3, 0.4], [0.8, 1, 0.4, -0.3], [0.93, 0.8, 0.45, 0.1], [1, 0.8, 0.45, 0.15]],
  duel: { good: [[0, 0.2], [0.14, 0.5], [0.3, -0.35], [0.46, 0.4], [0.62, -0.35], [0.78, 0.35], [0.9, -0.2], [1, -0.25]], fresh: [[0, 0.3], [0.2, 0.6], [0.42, -0.25], [0.62, 0.55], [0.8, 0.3], [0.9, 0.45], [1, 0.45]] },
};
/** how far they go to keep to it, by difficulty: up, down = the most he drives harder or easier than you do, a share of the pace · ends = and the last third is told so many seconds kinder · far = how much of `more` there is, if not as much as they chase · gap = seconds out of place that are worth all of it · sight, more = from so many metres behind you, in full at so many, he finds so much more: never where you can see it · cap, trim = the hardest he drives beside you, and how much of it is there to make up for what traffic costs him · rate, duel = how fast that may change, a share a second: you feel a rival and no hand · wide = how much better than `even` somebody has to drive for the whole of the first story, or worse for the whole of the second */
export const HOLD = { chill: { up: 0.03, down: 0.15, ends: -1, far: 0.7 }, street: { up: 0.08, down: 0.14, ends: -0.35 }, redline: { up: 0.09, down: 0.1, ends: 0 }, gap: 1, sight: [18, 75], more: 0.11, cap: 1.055, trim: 0.085, rate: 0.01, duel: 0.01, wide: [0.06, 0.05] };
const told = (P, u, i) => { let k = 1; while (k < P.length - 1 && P[k][0] < u) k++; const a = P[k - 1], b = P[k], t = clamp((u - a[0]) / (b[0] - a[0]), 0, 1); return a[i + 1] + (b[i + 1] - a[i + 1]) * t * t * (3 - 2 * t); };
const TANK = { start: 0.35, burn: 0.34, fill: 0.02, tow: 0.06 }; // the same bottle as yours

/** races are run in one class. Each of them has a car for every class, and turns up in the one that belongs beside yours */
const CLASS = { tenrai: 'hyper', skadi: 'hyper', aliseo: 'hyper', sturm: 'hyper', colosse: 'hyper', vespera: 'classic', bike: 'two', veleno: 'two', diva: 'two', vektor: 'two', kurenai: 'two', white: 'two' };
const RIDES = { hyper: { kurogane: 'tenrai', mira: 'skadi', otto: 'wedge' }, sport: { kurogane: 'yoru', mira: 'ryusei', otto: 'vespera' }, classic: { kurogane: 'ryusei', mira: 'yoru', otto: 'vespera' }, two: { kurogane: 'veleno', mira: 'vektor', otto: 'diva' } }; // two wheels race two wheels
export const classOf = (car) => CLASS[car] || 'sport';
export const rideOf = (id, car) => RIDES[classOf(car)][id];

export function createRacers(ctx) {
  const { S, emit, rnd } = ctx; let F = {};
  /** the bend after this place, and how far it is */
  const bend = (d) => { const s = wrap(d); let best = null, bd = 1e9; for (const c of TRACK.corners) { const g = wrap(c.s - s); if (g < bd) { bd = g; best = c; } } return [best, bd]; };
  const level = () => LEVELS[ctx.difficulty()] || LEVELS.street;
  /** how well you drove last time is what they expect of you now */
  const known = (L) => { const f = F.form || ctx.known(); return f > 0.4 ? clamp(f, L.floor, L.roof) : L.start * ctx.soft(); };
  function reset(duel) { const L = level(); F = { L, duel, over: duel ? 10 : 26, v: 30, form: known(L), slow: 0, hits: 0, mist: 0, lean: 0, kind: clamp(ctx.kind(), 0, 1) * 0.02, soft: (1 - ctx.soft()) * 0.22 /* narrow roads cost you more than they cost them */ }; for (const R of S.rivals) greet(R); }
  function greet(R) { Object.assign(R, { form: F.form, trim: 0, ease: 0, tank: TANK.start, plan: null, planCd: 2 + rnd() * 3, guarded: 0, smell: 0, late: 0, press: 0, level: 0 }); }
  /** the best there is here, in this weather: in the rain nobody is slow because the road is wet */
  const possible = (car, d) => ctx.lineSpeed(ctx.limits(car, d), d);
  /** a measured driver: how much of the best possible time he has made good, lately */
  const learn = (was, d, V, dt, car, over) => { if (V < 0.5 && was < 0.5) return was; const best = possible(car, d); return was + (clamp(V / Math.max(8, best), 0, 1.15) - was) * Math.min(1, dt / over); };

  /** once a step, before any of them moves: what kind of a race are you driving? */
  function watch(dt) {
    if (S.count > 0) return; const V = Math.max(0, S.B.V * Math.cos(S.B.phi)), here = possible(S.car, S.d);
    F.v += (Math.max(15, V) - F.v) * dt / 3; F.lean += ((S.wall ? 1 : 0) - F.lean) * dt / 14; // how much of the last while you spent leaning on a wall
    if (!S.pi && (S.duel?.t ?? S.raceT) > 5) F.form = learn(F.form, S.d, V, dt, S.car, F.over); // a shortcut is yours to keep: it says nothing about how you drive
    const bad = !S.pi && V < here * 0.72 && V < 40; F.slow = bad ? F.slow + dt : 0; if (F.slow > 0.4 || S.hits > F.hits) F.mist = 2.6; F.hits = S.hits; F.mist = Math.max(0, F.mist - dt);
  }
  /** how hard he drives this moment, as a share of the best there is. Also sets what he is up to: R.plan, R.defend, R.wide, R.boost, R.late */
  function think(R, dt, left) {
    const M = mannerOf(S, R), lit = S.light ? WIDER : null, L = F.L, duel = F.duel, t = duel ? S.duel.t : S.raceT, g = R.d - S.d, V = Math.max(20, R.V), [c, cd] = bend(R.d), mine = !S.pi && t > 3, lean = clamp((F.lean - 0.06) / 0.1, 0, 1);
    // ---- the level
    const own = !(R.hit > 0) && !R.held; if (t > 6 && own) R.form = learn(R.form ?? F.form, R.d, R.V, dt, R.spec, F.over);
    const near = duel ? 22 : lit ? lit.near : 32, off = Math.max(0, Math.abs(g) - near), hand = g > 0 ? -(duel ? 0.075 : 0.065) * clamp(off / (duel ? 140 : lit ? lit.ahead : 180), 0, 1) : (L.chase + (1 - L.chase) * lean) * (duel ? 0.07 : 0.05) * clamp(off / (duel ? 90 : lit ? lit.behind : 200), 0, 1); // out of your sight he looks after himself, or gets a move on
    const mean = clamp(L.even + L.keep * (F.form - L.even) + (duel ? M.solo : M.extra) - F.kind - F.soft + (duel ? 0 : evened(S.car, lit)) - (L.gift || 0) * (1 - lean), L.floor, L.roof) + (S.light || S.brawl ? hand : 0);
    // a lead of four seconds is yours to keep. From there to eight it stops growing: they drive about as well as you do, and there is still somebody in the mirror on the last lap
    const want = Math.max(mean, mean + (Math.min(0.97, F.form - 0.012 - F.kind - F.soft) - mean) * clamp((-g - 250) / 250, 0, 1)), least = Math.max(L.floor - 0.03, 0.78 * lean); // somebody who only leans on the walls is waited for by nobody
    const plain = S.light || S.brawl; let goal = want, late = 0; if (!plain) { // the story: where he should be, and how far he goes for it
      const H = HOLD[ctx.difficulty()] || HOLD.street, n = S.rivals.indexOf(R), one = duel || S.rivals.length === 1, D = S.duel, u = clamp(D && duel ? D.me : 1 - (S.end - S.d) / Math.max(1, S.end - (S.from || 0)), 0, 1), q = clamp((F.form - L.even + HOLD.wide[1]) / (HOLD.wide[0] + HOLD.wide[1]), 0, 1), P = one ? STORY.duel : STORY, i = one ? 0 : clamp(n, 0, 2);
      const to = told(P.fresh, u, i) * (1 - q) + told(P.good, u, i) * q + H.ends * clamp((u - 0.62) / 0.25, 0, 1) + (one ? 30 * M.solo : 0), e = clamp(to - g / F.v, -HOLD.gap, HOLD.gap) / HOLD.gap; late = g < 0 ? e : 0; goal = clamp(F.form - F.kind - F.soft * 0.5, L.floor, L.roof) + e * (e > 0 ? H.up * (1 - 0.6 * (1 - L.chase) * (1 - lean)) : H.down);
    }
    const rate = S.light || S.brawl ? (duel ? 0.012 : 0.006) : duel ? HOLD.duel : HOLD.rate; if (left > (lit ? lit.last : 260)) { if (own) R.trim = clamp((R.trim || 0) + clamp(Math.max(least, goal) - R.form, -0.05, 0.05) * dt * (plain ? 0.05 : 0.09), -0.03, plain ? 0.06 : HOLD.trim); /* held up behind somebody he learns nothing: he would come out of it faster than he should be */ R.level = R.level ? R.level + clamp(Math.max(least, goal) - R.level, -rate * dt, rate * dt) : goal; } // the last stretch is nobody's but yours
    const back =  plain ? 0 : clamp((-g - HOLD.sight[0]) / (HOLD.sight[1] - HOLD.sight[0]), 0, 1) * clamp((left - 200) / 300, 0, 1), far = HOLD[ctx.difficulty()]?.far ?? L.chase; let pace = Math.min((plain ? 1.03 : HOLD.cap) + HOLD.more * back * far, R.level + R.trim + HOLD.more * back * far); R.far = back * far; // lost behind you he drives for his life. In your mirror he is what his car is
    // ---- who is in front of him, and who is behind
    const seen = mine && g > 3 && g < 26, lights = seen && S.B.V > V * 0.8; R.guarded = Math.max(0, R.guarded - dt); R.planCd -= dt; R.late = M.late;
    let prey = null, pg = 1e9; if (mine && g < -4 && g > -46) { prey = S.B; pg = -g; } for (const o of S.rivals) { const q = o.d - R.d; if (o !== R && q > 4 && q < 46 && q < pg) { prey = o; pg = q; } }
    // ---- a mistake: under pressure, and now and then with nobody to blame
    R.press = lights ? R.press + dt : Math.max(0, R.press - dt * 0.5);
    if (c && cd < 26 && R.seenBend !== c && R.wide <= 0) { R.seenBend = c; const odds = R.press > M.nerve ? M.slip : c.level > 1 && t > 12 && left > 300 ? M.err : 0; if (odds && rnd() < odds) { R.wide = R.press > M.nerve ? 1.6 : 1.1; R.defend = 1.3; R.side = -c.dir; R.press = -4; R.plan = null; if (g < 70 && g > -25) emit({ type: 'mistake', who: R.name }); } }
    // ---- one move to the inside, held until he is through the bend, and then not again for a while
    if (c && seen && (duel || t > 12) && M.guard && R.guarded <= 0 && R.wide <= 0 && R.defend <= 0 && S.B.V > R.V - 1 && cd < 160 && cd > 45 && R.defBend !== c) { R.defBend = c; if (rnd() < M.guard) { R.side = c.dir; R.defend = Math.min(3.4, cd / V + 0.5); R.guarded = M.rest; } }
    // ---- you slipped: he smells it
    if (prey === S.B && F.mist > 0 && pg < 40) R.smell = 2.2; if (R.smell > 0) { R.smell -= dt; pace += 0.025; }
    // ---- a plan to get by
    const P = R.plan; if (P) { P.t -= dt; const o = P.you ? S : P.of, q = o.d - R.d; if (P.t <= 0 || q < -7 || q > 60 || (P.you && S.pi)) { R.plan = null; R.planCd = q < -7 ? 3 : 7; } else { pace += P.how === 'dive' ? 0.02 : 0.015; if (P.how === 'dive') R.late = M.late + 0.12; } }
    else if (prey && R.planCd <= 0 && R.wide <= 0 && R.defend <= 0) {
      const you = prey === S.B, ox = you ? S.x : prey.x, ov = you ? S.B.V : prey.V, how = M.how === 'wait' ? (you ? F.mist > 0 : prey.wide > 0) && 'go' : M.how === 'tow' ? R.tow > 0.5 && cd > 170 && 'tow' : c && cd > 50 && cd < 130 && pg < 26 && 'dive';
      if (how && ov > 9 && R.V > ov - 6) { const side = how === 'dive' ? c.dir : ox > 0 ? -1 : 1; R.plan = { how, side, of: prey, you, t: how === 'dive' ? cd / V + 1.6 : 4 }; } else if (how !== false) R.planCd = 0.5;
    }
    // ---- nitrous, out of a bottle no bigger than yours
    const free = (cd > 170 || (c && c.level < 2 && cd > 90)) && !(lit && g > lit.burn), last = left < 520; R.tank = Math.min(1, R.tank + (TANK.fill * (1 + 3 * (R.far || 0)) + TANK.tow * R.tow) * dt);
    if (R.boost > 0) { R.tank -= TANK.burn * dt; if (R.tank <= 0) R.boost = 0; }
    else if (free && t > 4 && R.tank > (last || R.far > 0.4 || late > 0.35 ? 0.15 : 0.34 + M.keep) && (last || late > 0.35 || R.plan || R.smell > 0 || g < -14 || lights || R.tank > 0.95)) R.boost = Math.min(M.shot, R.tank / TANK.burn);
    return pace;
  }
  return { reset, greet, watch, think, bend, get form() { return F.form; } };
}
