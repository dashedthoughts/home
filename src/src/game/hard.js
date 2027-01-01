// HARD LIGHT: the race of light in which light is solid (light-race.js asks; settings: hard: true). Rules only, no drawing in here.
// Behind every machine its wall is a blade as far as it stands high: whoever rides through it there is broken apart, you by theirs and they by yours. Farther back it has sunk to a line on the road and lets everybody over.
// Everybody has the same three lives. Each time you break one is gone; with the last the race is over for you; cut somebody down and you have one back, three at most. The others are built again as you are, and whoever has no life left stays away.
// GLITCH (settings: hard: 'glitch') is the way in between, and the one you begin with: over the very same stretch the wall neither cuts nor lets through, it holds. You scrape along it on your own side. Caught with a wall on one side and a wall or the barrier on the other, and less room than your machine is wide: you are blown out and built again, and it costs no life, for nobody has any.
// In all three kinds of race the pillars of the hall are in the way (PILLAR) and the burning half of the gate is shut (light-race.js).
//
// S.light.hunter = who is on his way across to you, or -1 (read-only)
// S.light.hard = { lives, cuts } or null · S.light.glitch = { tight } or null, tight = 0..1, how little room is left to you (1: none) · R.gone = seconds since rival R broke, 0 = he rides · R.lives · R.out = he has none left
import { sample, main, wrap, SCENE, LAP_LENGTH } from './track/circuit.js';
import { THREADS } from './light.js';

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
/** lives: what everybody begins with · stays = until this share of the race is done the last life of the others holds, so that there is a race: from there on whoever breaks with his last is out · from, to = metres behind a machine between which its wall cuts (it is drawn high as far as that: render/field/thin.js) · back = seconds until a rival rides again, runs = what there is of him runs on along the road as light meanwhile, at this share of his speed, so that a blow costs him places and not the race · out = m/s he comes back with at least, comes = and this share of what he had, safe = seconds nothing cuts him then
 *  room = how much of the road the others use, so that beside every wall there is a way by · near = how far from a wall they keep · look = seconds they look ahead · fair = metres behind a rival in which he does not draw across anybody, unless he is after you, gap = and so far beside you his wall stands then · slow = seconds until they have seen what you have just drawn: cut across close in front of one of them and he rides into it · peace = seconds after the start in which nothing cuts: six stand on a few metres there
 *  graze = [m/s, s]: whoever only leans on a wall, slower across than so much, scrapes along it for as long as this and stays on his side. Longer, or harder, and he is through */
export const HARD = { lives: 3, stays: 0.7, from: 2.6, to: 28, back: 1.8, runs: 0.72, out: 30, comes: 0.72, safe: 1.6, room: 0.66, near: 1.15, look: 0.9, fair: 45, gap: 1.9, slow: 0.3, peace: 9, graze: [3.4, 0.7] };
/** the wall that holds. near, room, fair, gap: as above, with a little less caution · last = and how far out whoever comes across to you may go: nearly to the barrier · push = m/s whoever stands half in a wall is set out of it · knock = share of your speed for each m/s you go into it with, most of it, drag = m/s² while you lean on it: nothing, only the blow costs, stand = 1/s his lean goes back to what the road asks for while he does · again = seconds from one scrape told to the next
 *  air = metres between your machine and the wall it leans on: you ride beside it, not in it
 *  blown = seconds without room until you break, feel = metres of room to spare from which it is told ('squeeze', k = 0..1), every = seconds from one telling to the next */
export const GLITCH = { near: 0.85, room: 0.82, last: 1.06, fair: 26, gap: 1.5, push: 5, knock: 0.004, most: 0.03, drag: 0, stand: 14, again: 0.3, lasts: 0.9, air: 0.22, blown: 0.25, feel: 1.1, every: 0.12 };
/** metres between you and the wall on side s (1 = right): more while you lie over towards it, for your head is out there */
export const airTo = (lean, s) => GLITCH.air + 0.8 * Math.max(0, Math.sin(lean * s));
/** a pillar of light in the hall: hit = metres from its middle in which you ride into it, near = in which it pays to have been so close, cost = share of your speed */
export const PILLAR = { hit: 0.6, near: 2.3, cost: 0.22 };
/** they go for you. reach = metres ahead of you from which he does it · on, off = seconds it lasts and rests, by difficulty, solid = and the rest where light cuts, held = where it holds · lag = seconds he is behind what you do · last = metres before the line: there it is wheel against wheel */
export const HUNT = { reach: [7, 42], solid: { from: 15, chill: 11, street: 7.5, redline: 4.5 }, held: { from: 12, chill: 8, street: 5, redline: 3 }, chill: [1.1, 4.5], street: [1.5, 2.6], redline: [2, 1.5], lag: 0.35, last: 900 };

export function createHard({ S, emit, lineOf, wipe, shatter, edge, grain }) {
  const at = {}, ME = 5; let side = [], leaning = 0, tight = new Float32Array(6), told1 = 0, scraped = -9, touched = -9; const walls = () => !!(S.light.hard || S.light.glitch), G = () => (S.light.glitch ? GLITCH : HARD);
  const start = (hard) => { tight.fill(0); told1 = 0; scraped = touched = -9; side = Array.from({ length: 6 }, () => new Int8Array(6)); for (const r of S.rivals) { r.gone = 0; r.out = false; r.lives = HARD.lives; r.whole = 0; } return hard ? { lives: HARD.lives, cuts: 0 } : null; };
  const solid = (g) => g > HARD.from && g < HARD.to;
  /** has whoever is number a gone through the wall of number b in this step? off = where he is from it, metres */
  function through(a, b, off) { const n = Math.sign(off), was = side[a][b]; if (n) side[a][b] = n; return !!(n && was && n !== was); }
  function chop(R, by) {
    const i = S.rivals.indexOf(R); R.gone = 1e-4; if (S.light.hard) R.lives = Math.max(R.d < HARD.stays * S.end ? 1 : 0, R.lives - 1); R.out = R.lives <= 0; R.v0 = R.V; R.turn = null; wipe(i); side[i].fill(0); const mine = by === ME; if (mine && S.light.hard) { const H = S.light.hard; H.cuts++; H.lives = Math.min(HARD.lives, H.lives + 1); }
    emit({ type: 'chop', idx: i, by: mine ? 'YOU' : S.rivals[by]?.name, d: R.d, x: R.x, V: R.V, out: R.out });
  }
  /** once a step, after everybody has moved and the lines are drawn */
  function cut(dt, racing) {
    if (S.light.glitch) { S.light.glitch.tight = 0; if (racing && S.raceT >= HARD.peace) for (let a = 5; a >= 0; a--) hold(a, dt); if (racing && !S.down) giveWay(); return; } const H = S.light.hard; if (!H || !racing || S.raceT < HARD.peace) return;
    for (let b = 0; b < 5; b++) { const o = S.rivals[b], g = o.d - S.d, x = o.gone || S.down || S.safe > 0 || S.light.turn || S.light.leap || !solid(g) ? null : lineOf(b, S.d); if (x === null) { side[ME][b] = 0; continue; } const was = side[ME][b]; if (!through(ME, b, S.x - x)) continue; const next = lineOf(b, Math.min(o.d - 1, S.d + 6)) ?? x, along = Math.atan2(next - x, 6), V = S.B.V, over = Math.abs(V * Math.sin(S.B.phi) - V * Math.sin(along)); if (over < HARD.graze[0] && S.rivals.some((r) => !r.gone && (r.x - S.x) * was > 0 && Math.abs(r.x - S.x) < (r.w + S.car.w) / 2 + 0.1 && Math.abs(r.d - S.d) < (r.l + S.car.l) / 2)) continue; /* somebody pressed you over it: that is no doing of yours, and he leaves you no room to go back */ if (over < HARD.graze[0] && leaning < HARD.graze[1]) { side[ME][b] = was; S.x = x + was * 0.12; S.B.phi = along + was * 0.012; if (!leaning) emit({ type: 'graze', idx: b, side: -was, V }); leaning += 0.09; continue; } lose('wall', b); return; }
    leaning = Math.max(0, leaning - dt * 0.5);
    S.rivals.forEach((R, a) => { if (R.gone || R.home) return; R.whole = Math.max(0, R.whole - dt); for (let b = 0; b < 6; b++) { if (b === a) continue; const o = b === ME ? S : S.rivals[b], x = R.whole > 0 || R.turn || (b === ME ? S.down : o.gone) || !solid(o.d - R.d) ? null : lineOf(b, R.d); if (x === null) { side[a][b] = 0; continue; } if (through(a, b, R.x - x)) { chop(R, b); return; } } }); if (racing && !S.down) giveWay();
  }
  // ---------------------------------------------------------------- Glitch: the walls hold
  /** where the line of number b crosses the road at d, between the two places it is kept at, so that whoever scrapes along it does not feel them */
  const line = (b, d) => { const x = lineOf(b, d); if (x === null) return null; const to = lineOf(b, d + grain); return to === null ? x : x + (to - x) * (d / grain - Math.floor(d / grain)); };
  /** a wall has set you against somebody: he makes room, as far as he has any */
  function giveWay() { for (let i = 0; i < 5; i++) { const r = S.rivals[i], dx = r.x - S.x, w = (r.w + S.car.w) / 2 + 0.02 - Math.abs(dx); if (r.gone || r.turn || w <= 0 || Math.abs(r.d - S.d) >= (r.l + S.car.l) / 2) continue; const n = dx < 0 ? -1 : 1, [l, h] = edge(r.d), to = clamp(way(i, r.x + n * w), l, h); if ((to - r.x) * n > 0) { r.x += n * Math.min(w, Math.abs(to - r.x)); r.tx = r.x; if (r.vx * n < 0) r.vx = 0; } } }
  /** number a stays on his side of every wall that stands beside him. Once a step */
  function hold(a, dt) {
    const me = a === ME, o = me ? S : S.rivals[a], mine = side[a]; if (me ? S.down || S.safe > 0 || S.light.turn || S.light.swing?.on < 0 /* he goes down for it already: the right angle has him */ || S.light.leap || S.done : o.gone || o.home || o.turn || (o.whole = Math.max(0, o.whole - dt)) > 0) { mine.fill(0); tight[a] = 0; if (!me) o.pinch = false; return; }
    const half = (me ? S.car.w : o.w) / 2, [l, r] = edge(o.d); let lo = l, hi = r, left = -1, right = -1; // lo, hi: between these his middle can be. left, right: whose walls they are, -1 = the barrier
    for (let b = 0; b < 6; b++) {
      if (b === a) continue; const q = b === ME ? S : S.rivals[b], x = (b === ME ? S.down : q.gone) || !solid(q.d - o.d) ? null : line(b, o.d); if (x === null) { mine[b] = 0; continue; } const s = (mine[b] ||= o.x < x ? -1 : 1);
      if (s > 0) { if (x + half > lo) { lo = x + half; left = b; } } else if (x - half < hi) { hi = x - half; right = b; }
    }
    const walled = left >= 0 || right >= 0; let a1 = lo, b1 = hi; if (walled) for (let b = 0; b < 6; b++) { if (b === a) continue; const q = b === ME ? S : S.rivals[b], w = b === ME ? S.car : q; if ((b === ME ? S.down : q.gone) || Math.abs(q.d - o.d) > (w.l + (me ? S.car.l : o.l)) / 2) continue; const out = half + w.w / 2 - 0.05; if (q.x < o.x) a1 = Math.max(a1, q.x + out); else b1 = Math.min(b1, q.x - out); } // somebody beside him takes room as well
    const room = walled ? Math.min(hi - lo, b1 - a1) : 99, k = clamp(1 - room / GLITCH.feel, 0, 1); tight[a] = room < 0 ? tight[a] + dt : Math.max(0, tight[a] - 2 * dt);
    if (!me) o.pinch = tight[a] > 0; if (me) { S.light.glitch.tight = k; if (k > 0.35 && S.time - told1 > GLITCH.every) { told1 = S.time; emit({ type: 'squeeze', k, idx: left >= 0 ? left : right }); } }
    if (tight[a] > GLITCH.blown) { tight[a] = 0; const by = left === ME || right === ME ? ME : left >= 0 ? left : right; if (me) lose('squeeze', by); else chop(o, by); return; }
    if (!walled) return; if (me) { const l0 = lo, h0 = hi; if (left >= 0) lo = Math.max(l0, Math.min(l0 + airTo(S.B.lean, -1), b1)); if (right >= 0) hi = Math.min(h0, Math.max(h0 - airTo(S.B.lean, 1), a1)); } /* never into the one on your other side */ else { if (o.x > hi) hi = Math.max(hi, Math.min(o.x, a1)); if (o.x < lo) lo = Math.min(lo, Math.max(o.x, b1)); } /* nor they into each other: pressed from both sides they stay where they are, and break */ const by = hi < lo ? (lo + hi) / 2 - o.x : o.x < lo ? lo - o.x : o.x > hi ? hi - o.x : 0; if (!by) return; const s = Math.sign(by), b = s > 0 ? left : right; if (b < 0) return; // the barrier sees to itself
    const deep = Math.abs(by), by1 = s * Math.min(deep, Math.max(GLITCH.push * dt, deep - half + 0.04)); o.x += by1; const q = b === ME ? S : S.rivals[b], to = Math.min(q.d - 1, o.d + 5), x0 = line(b, o.d), slope = to > o.d ? ((line(b, to) ?? x0) - x0) / (to - o.d) : 0; // never past the middle of it, and out of it softly
    if (!me) { o.tx = clamp(s > 0 ? Math.max(o.tx, lo) : Math.min(o.tx, hi), l, r); if ((slope * o.V - o.vx) * s > 0) o.vx = slope * o.V; return; }
    const along = Math.atan(slope), into = S.B.V * (Math.sin(along) - Math.sin(S.B.phi)) * s; if (into <= 0) return; S.B.phi = along; const B = S.B, V = B.V, bend = sample(main, wrap(S.d), at).k * V * V, ease = Math.min(1, GLITCH.stand * dt); if ((B.lat - bend) * s < 0) { B.lat += (bend - B.lat) * ease; const h = bend / S.car.grip; if ((B.h - h) * s < 0) B.h += (h - B.h) * ease; } /* the wall holds him up: he does not lie through it, and he is off it the moment he steers away */ const fresh = S.time - touched > GLITCH.again || S.time - scraped > GLITCH.lasts; touched = S.light.glitch.at = S.time; /* at: the light on the wall follows it (graze.js). one scrape is from the first touch until he is off it */ S.B.V = Math.max(0, S.B.V * (1 - (fresh ? Math.min(GLITCH.most, GLITCH.knock * into) : 0)) - GLITCH.drag * dt); if (fresh) { scraped = S.time; emit({ type: 'graze', idx: b, side: -s, V: S.B.V }); }
  }
  /** you are broken apart. by = 'wall' and whose, 'pillar', 'gate', 'edge', or 'squeeze' */
  function lose(why, who = -1) { if (S.down || S.done) return; emit({ type: 'cut', why, idx: who }); shatter(S.x > 0 ? 1 : -1, true); }
  /** a life less, in whatever way it was lost. True: that was the last */
  const paid = () => { const H = S.light.hard; if (!H) return false; H.lives = Math.max(0, H.lives - 1); side[ME]?.fill(0); return H.lives === 0; };
  /** a rival who is not there. True while this has him */
  function away(R, dt) { if (!R.gone) return false; R.gone += dt; R.V = R.v0 * Math.max(0, 1 - R.gone / 0.15); R.d += Math.max(R.V, S.light.hard && !R.out ? HARD.runs * R.v0 : 0) * dt; R.vx = R.yaw = R.yawR = R.beta = 0; R.brake = false; if (R.gone < HARD.back || R.out) return true; R.gone = 0; R.V = S.light.hard ? Math.max(HARD.out, HARD.comes * R.v0) : HARD.out; R.whole = HARD.safe; R.tx = R.x; return false; }
  /** where somebody (a = 0..4, or ME) who would like to be c metres from the middle can be without riding through a wall: beside each of them, on the side he is on. Squeezed between two: in the middle */
  function way(a, c) {
    const o = a === ME ? S : S.rivals[a], V = a === ME ? S.B.V : o.V; let lo = -99, hi = 99; if (!walls()) return c; const { near, fair, gap } = G();
    for (let b = 0; b < 6; b++) {
      if (b === a) continue; const q = b === ME ? S : S.rivals[b], g = q.d - o.d; if (!(g > 0) || g > HARD.to + 14 || (b === ME ? S.down : q.gone)) continue; const now = lineOf(b, o.d); if (now === null) continue;
      const right = o.x > now, end = q.d - 1 - (b === ME ? S.B.V * HARD.slow : 0); for (let t = 0; t <= HARD.look; t += 0.09) { const d = o.d + V * t; if (d > end && t > 0) break; const x = lineOf(b, Math.min(d, end)); if (x === null) continue; if (right) lo = Math.max(lo, x + near); else hi = Math.min(hi, x - near); }
    }
    if (a !== ME && o !== hunter) for (let b = 0; b < 6; b++) { if (b === a) continue; const q = b === ME ? S : S.rivals[b], g = o.d - q.d; if (!(g > 0) || g > fair || (b === ME ? S.down : q.gone)) continue; const by = b === ME ? gap : 1; if (o.x > q.x) lo = Math.max(lo, q.x + by); else hi = Math.min(hi, q.x - by); }
    return lo > hi ? (lo + hi) / 2 : clamp(c, lo, hi);
  }
  /** how dear it is for rival R to be at c metres from the middle a moment from now: walls that cut, pillars, the shut half of the gate */
  function dear(R, c) {
    const L = S.light, i = S.rivals.indexOf(R); let v = 0;
    if (walls()) for (let b = 0; b < 6; b++) { if (b === i) continue; const o = b === ME ? S : S.rivals[b], g = o.d - R.d; if (!solid(g) || (b === ME ? S.down : o.gone)) continue; const now = lineOf(b, R.d); if (now === null) continue; if ((c - now) * (Math.sign(R.x - now) || 1) < G().near) v += 70; }
    if (L.fire) { const g = wrap(SCENE.fire - R.d); if (g < 170 && c * L.fire.side < 1) v += 50; }
    for (const q of SCENE?.threads || []) { const g = wrap(q.s - R.d); if (g < 60 && Math.abs(c - q.x * wide(R.d)) < 1.3) v += 14; } return v;
  }
  const wide = (d) => (d > LAP_LENGTH ? THREADS.wide : 1);
  // ---------------------------------------------------------------- they go for you: whoever is next ahead comes across to where you are, a little late, and in the race of solid light his wall comes with him
  let hunter = null, t = 0, rest = 2, to = 0;
  const calm = () => (S.light.glitch ? HUNT.held : HUNT.solid), next = () => { let best = null; for (const r of S.rivals) { const g = r.d - S.d; if (!r.gone && !r.home && g > (walls() ? calm().from : HUNT.reach[0]) && g < HUNT.reach[1] && (!best || r.d < best.d)) best = r; } return best && Math.abs(sample(main, wrap(best.d + 60), at).k) < 0.006 ? best : null; };
  function hunt(dt, level) {
    const [on, off] = HUNT[level] || HUNT.street; to += (S.x - to) * Math.min(1, dt / HUNT.lag); if (S.done || S.down || S.count > 0 || S.end - S.d < HUNT.last) { hunter = null; return; }
    if (hunter) { t += dt; const g = hunter.d - S.d; if (t > on || hunter.gone || g < HUNT.reach[0] || g > HUNT.reach[1] * 1.3) { hunter = null; rest = walls() ? calm()[level] || calm().street : off; } return; }
    rest -= dt; if (rest > 0) return; const best = next(); if (best) { hunter = best; t = 0; }
  }
  /** read-only, for the picture: S.light.hunter = who comes across to you, or will in the next 0.3 s, as an index into S.rivals, or -1 */
  const told = (dt, level) => { hunt(dt, level); const h = hunter || (rest < 0.3 && !S.done && !S.down && !(S.count > 0) ? next() : null); S.light.hunter = h ? S.rivals.indexOf(h) : -1; };
  /** where the hunter wants to be, metres from the middle, or null for everybody else: past you, so that his light crosses your bows */
  const after = (R) => (R === hunter ? to + (Math.sign(to - R.x) || 1) * (walls() ? 1.2 : 0) : null);
  /** how much of the road rival R uses: whoever comes across to you, where walls hold, all of it */
  const room = (R) => (S.light.hard ? HARD.room : S.light.glitch ? (R === hunter ? GLITCH.last : GLITCH.room) : 1);
  return { start, cut, chop, lose, paid, away, dear, way, room, hunt: told, after, get hunter() { return hunter; } };
}
