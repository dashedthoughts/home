// THE FIVE AROUND YOU in the race of light: how hard each of them rides, so that the race is told the way the script tells it (field/direction, sections 3 to 5). They never touch your machine: only their own throttle is kept here,
// and they stay inside what the machine can do (HOLD: least and most, as a share of the best there is at that place). racers.js still decides when somebody brakes too late or shuts the door.
//
//   PLAN   metres each of the five is ahead of you (below zero: behind) at a place of the race, as they are at 290 km/h; slower, everything draws together. First the plan for whoever rides well, then the one for whoever is new to it.
//          The five are in the order of the grid: the strongest first. What is measured of you (level) lies between the two.
//          The last third is a duel: he is in front, loses it, has it back. Slightly ahead and in danger is where a race is best (papers of 31 December, tools/review/together)
//   lanes  whoever is next ahead of you rides on the other side of the road, so that you see their wall as a sheet of light and not as a line
import { main, sample, wrap, LAP_LENGTH, SCENE } from './track/circuit.js';

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), mix = (a, b, u) => a + (b - a) * u, soft = (u) => u * u * (3 - 2 * u);
/** [place in laps of the race, the five]. floor = the place where all six belong together (black glass, both laps) */
export const PLAN = {
  good: [[0, 24, 19, 14, 9, 5], [0.05, 46, 37, 28, 19, 10], [0.08, 46, 36, 26, 15, 7], [0.105, 40, 30, 20, 9, -7], [0.21, 38, 28, 19, 9, -7], [0.33, 42, 31, 20, 8, -8], [0.4, 40, 28, 16, -7, -15], [0.48, 52, 38, 22, -8, -18], [0.56, 52, 38, 22, -8, -18], [0.63, 48, 34, 18, -9, -19], [0.7, 46, 32, 16, -9, -19], [0.8, 46, 28, 10, -10, -20], [0.88, 44, 20, -7, -15, -24], [0.95, 36, 18, -8, -17, -27], [1.02, 34, 15, -9, -18, -28], [1.09, 8, -4, -13, -21, -30], [1.17, -5, -12, -19, -26, -33], [1.21, 6, -5, -13, -21, -30], [1.3, 28, 14, -10, -20, -30], [1.4, 34, 15, -10, -20, -30], [1.46, 46, 24, -8, -20, -31], [1.5, 46, 26, -6, -18, -30], [1.528, 48, 32, -4, -17, -30], [1.556, 52, 41, -2, -16, -30], [1.587, 34, 24, -8, -20, -32], [1.605, 30, 18, -13, -24, -34], [1.625, 27, 7, -15, -25, -34], [1.65, 12, -7, -17, -26, -35], [1.69, -6, -12, -19, -26, -34], [1.725, 11, -5, -14, -23, -32], [1.76, -7, -13, -19, -26, -34], [1.8, 13, 5, -7, -16, -25], [1.823, 6, -5, -12, -19, -27], [1.852, -7, -13, -19, -25, -32], [1.878, 9, -5, -14, -22, -30], [1.905, -6, -12, -18, -25, -34], [1.96, 5, -7, -16, -25, -34], [2, -14, -22, -30, -39, -48]],
  fresh: [[0, 24, 19, 14, 9, 5], [0.05, 46, 37, 28, 19, 11], [0.4, 48, 38, 28, 19, 11], [0.48, 62, 50, 39, 28, 16], [0.56, 62, 50, 39, 28, 16], [0.63, 50, 40, 30, 20, 11], [0.7, 50, 40, 30, 20, 11], [0.92, 52, 40, 28, 13, -8], [1.02, 52, 40, 27, 12, -10], [1.11, 28, 18, 9, -6, -14], [1.21, 28, 18, 9, -6, -14], [1.32, 48, 37, 25, 12, -10], [1.4, 52, 40, 27, 12, -10], [1.48, 66, 50, 36, 20, -6], [1.56, 66, 50, 36, 20, -6], [1.63, 52, 40, 26, 12, -10], [1.7, 52, 40, 26, 12, -10], [1.8, 60, 42, 18, -8, -20], [1.93, 90, 56, 14, -12, -30], [2, 130, 80, 12, -16, -40]],
};
/** least, most = how hard anybody rides, 1 = the best there is · far = metres over the plan after which he waits for nobody any more, alone = and what he rides then · pull = metres out of place that are worth his whole reach · reach = how much slower or faster than you that is
 *  calm = metres round you in which nobody is helped or held any more than so much of it (keep), and from where on in full: beside you a rival is what he is · honest = over this last share of the race all help and all waiting shrinks to that, so that the end is ridden and not given ·
 *  wave = everybody has a weak moment now and then, by turns: how much of his pace, and seconds from one to the next · burst = at the start they give all they have for so many seconds, then so many to settle, and how much more that is
 *  shove = m/s² more on the way up · top = never more than so much over the machine's own top · grip = and how much more it holds in a bend then · last = metres before the line from which on nobody is waited for or helped · close = from here on (laps) it is wheel against wheel, and they keep to it more exactly, the strongest so many metres (elbow) beside you · late = and from here on (laps) the three strongest burn out of every corner as you do */
export const HOLD = { least: 0.7, most: 1.4, far: [170, 320], alone: 0.9, pull: 45, reach: [0.2, 0.3], shove: 12, grip: 1, top: 1.1, last: 120, honest: 0.2, calm: [18, 45], keep: 0.6, wave: [0.012, 60], burst: [8, 5, 0.03], close: 1.85, late: 1.6, elbow: 3 };
/** what a boost wins you is yours: by = metres a second the plan moves back for each second you burn, most = and never more than that, holds = seconds until they have half of it back, and over the last quarter of the race it counts only half. They do not hear you coming either: while you burn nobody rides any harder for it */
export const WON = { by: 14, most: 20, holds: 5 };
/** where on the road the riders ahead of you are, the nearest first, as a share of its half width: + is the side you are not on. Whenever one passes another, two walls cross */
const LANES = [0.62, -0.4, 0.3, -0.62, 0], SNAKE = { who: 3, wide: 0.24, every: 1.6 }; // and one of them never rides straight
/** once in the race the two strongest change sides, close ahead of you, on the black floor of lap two: their walls cross in front of you. From, to, and from where on it is as before, laps */
export const CROSS = [1.584, 1.602, 1.66];
export const crossed = (u) => (!SCENE?.field || u < CROSS[0] || u > CROSS[2] ? 1 : 1 - 2 * soft(clamp((u - CROSS[0]) / (CROSS[1] - CROSS[0]), 0, 1)));
/** what is measured of you, lately (seconds), and between which two values the plans lie, by difficulty */
export const LEVEL = { lately: 3, long: 40, chill: [0.72, 0.84], street: [0.79, 0.88], redline: [0.86, 0.94] };
const at = (P, u, i) => { let k = 1; while (k < P.length - 1 && P[k][0] < u) k++; const a = P[k - 1], b = P[k]; return mix(a[i + 1], b[i + 1], soft(clamp((u - a[0]) / (b[0] - a[0]), 0, 1))); };
/** metres rival i should be ahead of you at u (0..2, the whole race) for whoever is as good as q, 0..1 */
export const place = (u, i, q) => mix(at(PLAN.fresh, u, i), at(PLAN.good, u, i), q);

/** metres of straight road from d on, up to 400 */
let of = null, open_ = null; const STEP = 4;
function straight(d) { if (of !== main) { of = main; const n = Math.ceil(LAP_LENGTH / STEP), q = {}; open_ = new Float32Array(n); for (let i = 2 * n - 1; i >= 0; i--) open_[i % n] = Math.abs(sample(main, wrap(i * STEP), q).k) > 0.0095 ? 0 : Math.min(400, open_[(i + 1) % n] + STEP); } return open_[Math.floor(wrap(d) / STEP) % open_.length]; }

/** best(R, d) = the best speed there is for R at d, R = null: for you */
export function createPack({ S, best, level }) {
  const Q = {}; let now = 0.9, long = 0.9, q = 0.5, side = 0, sideT = 0, won = 0;
  const start = () => { const [a, b] = LEVEL[level()] || LEVEL.street; now = long = (a + b) / 2; q = 0.5; won = 0; side = 1; sideT = 0; };
  /** once a step: how you ride */
  function watch(dt) {
    if (S.count > 0 || S.done) return; const V = Math.max(0, S.B.V * Math.cos(S.B.phi)), r = clamp(V / Math.max(20, best(null, S.d)), 0, 1.3); if (S.raceT > 4 && !(S.B.boosting && r > now)) { now += (r - now) * Math.min(1, dt / LEVEL.lately); long += (r - long) * Math.min(1, dt / LEVEL.long); }
    won = S.B.boosting && !S.light.turn && S.raceT > 4 ? Math.min(WON.most, won + WON.by * dt) : won * 0.5 ** (dt / WON.holds);
    const [a, b] = LEVEL[level()] || LEVEL.street; q += (clamp((long - a) / (b - a), 0, 1) - q) * Math.min(1, dt / 6);
    sideT -= dt; if (sideT <= 0) { const to = Math.abs(S.x) > 1 ? -Math.sign(S.x) : side; if (to !== side) { side = to; sideT = 8; } }
  }
  /** how hard rival i rides in this step. Sets R.shove (m/s² more), R.lit (where on the road he wants to be, -1..1, or null: on the line) */
  function ride(R, i, dt) {
    const left = S.end - R.d, g = R.d - S.d, u = (2 * S.d) / S.end, V = S.B.V, quick = clamp((V + R.V) / 160, 0.6, 1.35), to = place(u, i, q) * quick - won * (1 - 0.5 * soft(clamp((u - 1.5) / 0.2, 0, 1))), e = to - g, H = HOLD; R.boost = 0; R.wide = Math.min(R.wide, 0.6); R.plan = null; R.late = i ? 0 : 0.05; if (R.defend > 0) { if (i || R.shut) R.defend = 0; else if (R.defend < 0.1) R.shut = true; } // the strongest shuts the door, once a race
    let pace; if (left < H.last && R.level) pace = R.level; else {
      const near = H.keep + (1 - H.keep) * soft(clamp((Math.abs(g) - H.calm[0]) / (H.calm[1] - H.calm[0]), 0, 1)), end = 1 - (1 - H.keep) * soft(clamp((u / 2 - 1 + H.honest) / H.honest, 0, 1)), k = clamp(e / (u > H.close ? 18 : H.pull), -1, 1) * Math.min(near, end); pace = clamp(now * (1 + k * H.reach[k > 0 ? 1 : 0] - H.wave[0] * (1 + Math.sin((S.raceT / H.wave[1] + i / 5) * 2 * Math.PI)) + H.burst[2] * clamp(1 - (S.raceT - H.burst[0]) / H.burst[1], 0, 1)), H.least, H.most); if (e < -H.far[0]) pace = mix(pace, Math.max(pace, H.alone), clamp((-e - H.far[0]) / (H.far[1] - H.far[0]), 0, 1));
      R.level = (R.level || pace) + clamp(pace - (R.level || pace), -0.35 * dt, 0.35 * dt); pace = R.level;
    }
    const late = u > H.late && i < 3; R.shove = left < H.last ? 0 : clamp(e / (late ? 4 : 12), 0, 1) * H.shove * (late ? 2.4 : 1); R.holds = 1 + H.grip * clamp(e / 25, 0, 1); if (e > (late ? 2 : 14) && R.V > 45) R.boost = 0.1; // he burns while he makes up ground, and you see it
    let n = 0; for (const r of S.rivals) if (r !== R && r.d - S.d > 6 && r.d < R.d) n++; const turn = !i || i === 1 ? crossed(u) : 1, wheel = !i && u > H.close && Math.abs(g) < 12; /* the strongest, beside you to the flag */ R.lit = wheel && straight(R.d) > 60 ? clamp((S.x + side * HOLD.elbow) / (sample(main, wrap(R.d), Q).br - 1), -0.9, 0.9) : (g > 4 || wheel) && g < 90 && straight(R.d) > R.V * (R.lit == null ? 1.5 : 1.1) ? turn * side * LANES[wheel ? 0 : n] + (i === SNAKE.who ? SNAKE.wide * Math.sin((S.time / SNAKE.every) * 2 * Math.PI) : 0) : null; if (SCENE?.bank && R.lit === null && g > 2 && g < 60 && n < 2) { const [a, b, up] = SCENE.bank, s = wrap(R.d); if (s > a + 20 && s < b - 60) R.lit = up * (n ? 0.1 : 0.8); } // round the tower the nearest one rides high on the wall, over your head
    return pace;
  }
  return { start, watch, ride, get q() { return q; }, get now() { return now; }, get long() { return long; }, get won() { return won; } };
}
