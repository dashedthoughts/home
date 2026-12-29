// REDLINE frames: the game runs in fixed steps of 1/120 s and the screen in its own time. A picture taken between two steps shows everything that
// moves between where it was and where it is, so 60, 75, 100, 144 and 240 Hz are all as smooth as each other. The game itself never sees it:
// show() lends the blended numbers to the renderer and back() returns the real ones, to the last bit.
// On foot (foot.js) d, x, y and h are the man, bd, bx and bh his bike.
// This runs for everybody on the road, several times a picture: nothing here makes anything new once everybody has been met.
const PI = Math.PI, OWN = ['d', 'bs', 'x', 'tipR', 'tipP', 'y', 'h', 'bd', 'bx', 'bh'], BODY = ['phi', 'beta', 'lean', 'pitch', 'roll', 'heave', 'bump', 'wheelie', 'delta', 'steer'], CAR = ['yaw', 'beta', 'vx', 'roll', 'outT'];
const NO = OWN.length, NB = BODY.length, NC = CAR.length, N = 1 + NO + NB + NC, JUMP = 2.5; // metres in one step: nothing drives that fast, so it was put there
const TURNS = ['pi', ...OWN, ...BODY, ...CAR].map((k) => k === 'phi' || k === 'beta' || k === 'yaw' || k === 'h' || k === 'bh');

const num = (v) => (v == null ? NaN : v);
function read(o, B, car, out) {
  out[0] = o.pi || 0; let k = 1; for (let i = 0; i < NO; i++) out[k++] = num(o[OWN[i]]);
  for (let i = 0; i < NB; i++) out[k++] = B ? num(B[BODY[i]]) : NaN; for (let i = 0; i < NC; i++) out[k++] = car ? num(o[CAR[i]]) : NaN;
}
function write(o, B, car, v) {
  let k = 1; for (let i = 0; i < NO; i++, k++) if (v[k] === v[k]) o[OWN[i]] = v[k];
  if (B) for (let i = 0; i < NB; i++) if (v[k + i] === v[k + i]) B[BODY[i]] = v[k + i]; k += NB;
  if (car) for (let i = 0; i < NC; i++) if (v[k + i] === v[k + i]) o[CAR[i]] = v[k + i];
}

export function createPace(STEP) {
  let acc = 0, was = new WeakMap(), lapWas = 0, lapIs = 0, a = 0, n = 0; const tmp = new Float64Array(N), pool = [], who = []; // n = how many have been lent other numbers. who[i] = whose real ones lie in pool[i]
  function each(S, f) {
    f(S, S.B, false); for (let k = 0; k < 6; k++) { const l = k === 0 ? S.rivals : k === 1 ? S.cars : k === 2 ? S.through : k === 3 ? S.cops : k === 4 ? S.posts : S.patrol; if (l) for (let i = 0; i < l.length; i++) f(l[i], l[i].B || null, true); }
    if (S.foot) f(S.foot, null, false); if (S.brawl) for (let k = 0; k < 2; k++) { const l = k ? S.patrol : S.rivals; if (l) for (let i = 0; i < l.length; i++) { const w = l[i].brawl?.foot; if (w) f(w, null, false); } } // whoever is on foot, and the bike he left lying
  }
  function note(o, B, car) { let v = was.get(o); if (!v) was.set(o, (v = new Float64Array(N))); read(o, B, car, v); }
  function lend(o, B, car) {
    const p = was.get(o); if (!p) return; // new on the road: it is drawn where it is
    const now = pool[n] || (pool[n] = new Float64Array(N)); read(o, B, car, now); who[n++] = o;
    if (p[0] !== now[0] || Math.abs(p[1] - now[1]) > JUMP || Math.abs(p[2] - now[2]) > JUMP || Math.abs(p[3] - now[3]) > JUMP) return; // onto another road, turned round, or put back on it
    for (let k = 1; k < N; k++) { let d = now[k] - p[k]; if (TURNS[k]) { d -= Math.round(d / (2 * PI)) * 2 * PI; if (Math.abs(d) > 1) d = 0; tmp[k] = now[k] - d * (1 - a); } else tmp[k] = p[k] + d * a; if (tmp[k] !== tmp[k]) tmp[k] = now[k]; }
    write(o, B, car, tmp);
  }
  return {
    /** how far the picture is through the step, 0..1 */
    get part() { return Math.max(0, Math.min(1, acc / STEP)); },
    clear() { acc = 0; was = new WeakMap(); },
    /** stand still: the clock stops, and what is on the screen stays */
    hold() { acc = 0; },
    /** let dt seconds go by. rate(S) = how fast time runs */
    run(sim, dt, rate) { acc += rate ? dt * rate(sim.S) : dt; while (acc >= STEP) { if (acc < 2 * STEP) { lapWas = sim.S.lapT; each(sim.S, note); } sim.step(STEP); acc -= STEP; } },
    /** everything where it is at this very moment */
    show(S) {
      a = Math.max(0, Math.min(1, acc / STEP)); n = 0; lapIs = S.lapT;
      if (S.lapT > lapWas && S.lapT - lapWas < 0.05) S.lapT = lapWas + (S.lapT - lapWas) * a;
      each(S, lend);
    },
    back(S) { for (let i = 0; i < n; i++) { const o = who[i]; write(o, o === S ? S.B : o.B || null, o !== S, pool[i]); who[i] = null; } n = 0; S.lapT = lapIs; },
  };
}
