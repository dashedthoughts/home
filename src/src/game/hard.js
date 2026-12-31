// HARD LIGHT: the race of light in which light is solid (light-race.js asks; settings: hard: true). Rules only, no drawing in here.
// Behind every machine its wall is a blade as far as it stands high: whoever rides through it there is broken apart, you by theirs and they by yours. Farther back it has sunk to a line on the road and lets everybody over.
// Everybody has the same three lives. Each time you break one is gone; with the last the race is over for you. The others are built again as you are, and whoever has no life left stays away.
// In both kinds of race the pillars of the hall are in the way (PILLAR) and the burning half of the gate is shut (light-race.js).
//
// S.light.hunter = who is on his way across to you, or -1 (read-only)
// S.light.hard = { lives, cuts } or null · R.gone = seconds since rival R broke, 0 = he rides · R.lives · R.out = he has none left
import { sample, main, wrap, SCENE, LAP_LENGTH } from './track/circuit.js';
import { THREADS } from './light.js';

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
/** lives: what everybody begins with · from, to = metres behind a machine between which its wall cuts (it is drawn high as far as that: render/field/thin.js) · back = seconds until a rival rides again, out = m/s he comes back with, safe = seconds nothing cuts him then
 *  room = how much of the road the others use, so that beside every wall there is a way by · near = how far from a wall they keep · look = seconds they look ahead · peace = seconds after the start in which nothing cuts: six stand on a few metres there */
export const HARD = { lives: 3, from: 2.6, to: 58, back: 1.8, out: 30, safe: 1.6, room: 0.66, near: 1.1, look: 0.3, peace: 6 };
/** a pillar of light in the hall: hit = metres from its middle in which you ride into it, near = in which it pays to have been so close, cost = share of your speed */
export const PILLAR = { hit: 0.6, near: 2.3, cost: 0.22 };
/** they go for you. reach = metres ahead of you from which he does it · on, off = seconds it lasts and rests, by difficulty · lag = seconds he is behind what you do */
export const HUNT = { reach: [7, 42], chill: [1.1, 4.5], street: [1.5, 2.6], redline: [2, 1.5], lag: 0.35 };

export function createHard({ S, emit, lineOf, wipe, shatter }) {
  const at = {}, ME = 5; let side = [];
  const start = (hard) => { side = Array.from({ length: 6 }, () => new Int8Array(6)); for (const r of S.rivals) { r.gone = 0; r.out = false; r.lives = HARD.lives; r.whole = 0; } return hard ? { lives: HARD.lives, cuts: 0 } : null; };
  const solid = (g) => g > HARD.from && g < HARD.to;
  /** has whoever is number a gone through the wall of number b in this step? off = where he is from it, metres */
  function through(a, b, off) { const n = Math.sign(off), was = side[a][b]; if (n) side[a][b] = n; return !!(n && was && n !== was); }
  function chop(R, by) {
    const i = S.rivals.indexOf(R); R.gone = 1e-4; R.lives--; R.out = R.lives <= 0; R.v0 = R.V; R.turn = null; wipe(i); side[i].fill(0); const mine = by === ME; if (mine) S.light.hard.cuts++;
    emit({ type: 'chop', idx: i, by: mine ? 'YOU' : S.rivals[by]?.name, d: R.d, x: R.x, V: R.V, out: R.out });
  }
  /** once a step, after everybody has moved and the lines are drawn */
  function cut(dt, racing) {
    const H = S.light.hard; if (!H || !racing || S.raceT < HARD.peace) return;
    for (let b = 0; b < 5; b++) { const o = S.rivals[b], g = o.d - S.d, x = o.gone || S.down || S.safe > 0 || S.light.turn || S.light.leap || !solid(g) ? null : lineOf(b, S.d); if (x === null) { side[ME][b] = 0; continue; } if (through(ME, b, S.x - x)) { lose('wall', b); return; } }
    S.rivals.forEach((R, a) => { if (R.gone || R.home) return; R.whole = Math.max(0, R.whole - dt); for (let b = 0; b < 6; b++) { if (b === a) continue; const o = b === ME ? S : S.rivals[b], x = R.whole > 0 || R.turn || (b === ME ? S.down : o.gone) || !solid(o.d - R.d) ? null : lineOf(b, R.d); if (x === null) { side[a][b] = 0; continue; } if (through(a, b, R.x - x)) { chop(R, b); return; } } });
  }
  /** you are broken apart. by = 'wall' and whose, 'pillar', 'gate', or 'edge' */
  function lose(why, who = -1) { if (S.down || S.done) return; emit({ type: 'cut', why, idx: who }); shatter(S.x > 0 ? 1 : -1, true); }
  /** a life less, in whatever way it was lost. True: that was the last */
  const paid = () => { const H = S.light.hard; if (!H) return false; H.lives = Math.max(0, H.lives - 1); side[ME]?.fill(0); return H.lives === 0; };
  /** a rival who is not there. True while this has him */
  function away(R, dt) { if (!R.gone) return false; R.gone += dt; R.V = R.v0 * Math.max(0, 1 - R.gone / 0.15); R.d += R.V * dt; R.vx = R.yaw = R.yawR = R.beta = 0; R.brake = false; if (R.gone < HARD.back || R.out) return true; R.gone = 0; R.V = HARD.out; R.whole = HARD.safe; R.tx = R.x; return false; }
  /** how dear it is for rival R to be at c metres from the middle a moment from now: walls that cut, pillars, the shut half of the gate */
  function dear(R, c) {
    const L = S.light, i = S.rivals.indexOf(R); let v = 0;
    if (L.hard) for (let b = 0; b < 6; b++) { if (b === i) continue; const o = b === ME ? S : S.rivals[b], g = o.d - R.d; if (!solid(g) || (b === ME ? S.down : o.gone)) continue; const now = lineOf(b, R.d), then = lineOf(b, Math.min(o.d - 1, R.d + R.V * HARD.look)); if (now === null || then === null) continue; const s = Math.sign(R.x - now) || 1; if ((c - then) * s < HARD.near) v += 70; }
    if (L.fire) { const g = wrap(SCENE.fire - R.d); if (g < 170 && c * L.fire.side < 1) v += 50; }
    for (const q of SCENE?.threads || []) { const g = wrap(q.s - R.d); if (g < 60 && Math.abs(c - q.x * wide(R.d)) < 1.3) v += 14; } return v;
  }
  const wide = (d) => (d > LAP_LENGTH ? THREADS.wide : 1);
  // ---------------------------------------------------------------- they go for you: whoever is next ahead comes across to where you are, a little late, and in the race of solid light his wall comes with him
  let hunter = null, t = 0, rest = 2, to = 0;
  const next = () => { let best = null; for (const r of S.rivals) { const g = r.d - S.d; if (!r.gone && !r.home && g > HUNT.reach[0] && g < HUNT.reach[1] && (!best || r.d < best.d)) best = r; } return best && Math.abs(sample(main, wrap(best.d + 60), at).k) < 0.006 ? best : null; };
  function hunt(dt, level) {
    const [on, off] = HUNT[level] || HUNT.street; to += (S.x - to) * Math.min(1, dt / HUNT.lag); if (S.done || S.down || S.count > 0) { hunter = null; return; }
    if (hunter) { t += dt; const g = hunter.d - S.d; if (t > on || hunter.gone || g < HUNT.reach[0] || g > HUNT.reach[1] * 1.3) { hunter = null; rest = off; } return; }
    rest -= dt; if (rest > 0) return; const best = next(); if (best) { hunter = best; t = 0; }
  }
  /** read-only, for the picture: S.light.hunter = who comes across to you, or will in the next 0.3 s, as an index into S.rivals, or -1 */
  const told = (dt, level) => { hunt(dt, level); const h = hunter || (rest < 0.3 && !S.done && !S.down && !(S.count > 0) ? next() : null); S.light.hunter = h ? S.rivals.indexOf(h) : -1; };
  /** where the hunter wants to be, metres from the middle, or null for everybody else: past you, so that his light crosses your bows */
  const after = (R) => (R === hunter ? to + (Math.sign(to - R.x) || 1) * (S.light.hard ? 1.2 : 0) : null);
  return { start, cut, chop, lose, paid, away, dear, hunt: told, after, get hunter() { return hunter; } };
}
