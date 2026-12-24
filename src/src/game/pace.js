// REDLINE frames: the game runs in fixed steps of 1/120 s and the screen in its own time. A picture taken between two steps shows everything that
// moves between where it was and where it is, so 60, 75, 100, 144 and 240 Hz are all as smooth as each other. The game itself never sees it:
// show() lends the blended numbers to the renderer and back() returns the real ones, to the last bit.
const PI = Math.PI, OWN = ['d', 'bs', 'x', 'tipR', 'tipP'], BODY = ['phi', 'beta', 'lean', 'pitch', 'roll', 'heave', 'bump', 'wheelie', 'delta', 'steer'], CAR = ['yaw', 'beta', 'vx', 'roll', 'outT'];
const N = 1 + OWN.length + BODY.length + CAR.length, JUMP = 2.5; // metres in one step: nothing drives that fast, so it was put there
const turns = { phi: 1, beta: 1, yaw: 1 };

export function createPace(STEP) {
  let acc = 0, was = new WeakMap(), lent = [], lapWas = 0, lapIs = 0;
  const everybody = (S, f) => { f(S, S.B, false); for (const list of [S.rivals, S.cars, S.through, S.cops, S.posts]) if (list) for (const o of list) f(o, o.B || null, true); };
  const read = (o, B, car, out) => { let k = 0; out[k++] = o.pi || 0; for (const f of OWN) out[k++] = o[f] ?? NaN; if (B) for (const f of BODY) out[k++] = B[f] ?? NaN; else k += BODY.length; if (car) for (const f of CAR) out[k++] = o[f] ?? NaN; return out; };
  const write = (o, B, car, v) => { let k = 1; for (const f of OWN) { if (v[k] === v[k]) o[f] = v[k]; k++; } if (B) for (const f of BODY) { if (v[k] === v[k]) B[f] = v[k]; k++; } else k += BODY.length; if (car) for (const f of CAR) { if (v[k] === v[k]) o[f] = v[k]; k++; } };
  const keep = (S) => { lapWas = S.lapT; everybody(S, (o, B, car) => { let v = was.get(o); if (!v) was.set(o, (v = new Float64Array(N))); v.fill(NaN); read(o, B, car, v); }); };
  const NAMES = ['pi', ...OWN, ...BODY, ...CAR], tmp = new Float64Array(N), pool = [];
  return {
    /** how far the picture is through the step, 0..1 */
    get part() { return Math.max(0, Math.min(1, acc / STEP)); },
    clear() { acc = 0; was = new WeakMap(); },
    /** stand still: the clock stops, and what is on the screen stays */
    hold() { acc = 0; },
    /** let dt seconds go by. rate(S) = how fast time runs */
    run(sim, dt, rate) { acc += rate ? dt * rate(sim.S) : dt; while (acc >= STEP) { if (acc < 2 * STEP) keep(sim.S); sim.step(STEP); acc -= STEP; } },
    /** everything where it is at this very moment */
    show(S) {
      const a = Math.max(0, Math.min(1, acc / STEP)); let n = 0; lent.length = 0; lapIs = S.lapT;
      if (S.lapT > lapWas && S.lapT - lapWas < 0.05) S.lapT = lapWas + (S.lapT - lapWas) * a;
      everybody(S, (o, B, car) => {
        const p = was.get(o); if (!p) return; // new on the road: it is drawn where it is
        const now = pool[n] || (pool[n] = new Float64Array(N)); n++; now.fill(NaN); read(o, B, car, now); lent.push([o, B, car, now]);
        if (p[0] !== now[0] || Math.abs(p[1] - now[1]) > JUMP || Math.abs(p[2] - now[2]) > JUMP || Math.abs(p[3] - now[3]) > JUMP) return; // onto another road, turned round, or put back on it
        for (let k = 1; k < N; k++) { let d = now[k] - p[k]; if (turns[NAMES[k]]) { d -= Math.round(d / (2 * PI)) * 2 * PI; if (Math.abs(d) > 1) d = 0; tmp[k] = now[k] - d * (1 - a); } else tmp[k] = p[k] + d * a; if (tmp[k] !== tmp[k]) tmp[k] = now[k]; }
        write(o, B, car, tmp);
      });
    },
    back(S) { for (const [o, B, car, v] of lent) write(o, B, car, v); lent.length = 0; S.lapT = lapIs; },
  };
}
