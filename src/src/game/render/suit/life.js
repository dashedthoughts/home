// What makes a man of him who lies on the machine: he breathes, his head goes into a bend before he does and his weight comes after, he lies down flat when he burns, he comes up over a leap and takes the landing in arms and legs.
// Numbers only, laid over what ride.js says (bikes/vektor.js, mood). All of it small and slow, and nothing swings past: every part follows on a damper that is as strong as it has to be. The same steps give the same man.
const STEP = 1 / 240, clamp = (v, a, b) => (v < a ? a : v > b ? b : v), TAU = Math.PI * 2;
/** how fast each part follows, radians a second. head before body: that is all the lead there is */
const PACE = { head: 13, body: 4.2, flat: 6.5, rise: 8, give: 5.5, work: 0.5 }, NAMES = Object.keys(PACE);
/** a lean at which his weight has gone over as far as it goes, radians */
const FAR = 0.8;
/** seed: where in his breath he begins, so that six of them do not breathe as one */
export function createLife(seed = 0) {
  const x = {}, v = {}, want = {}, out = { breath: 0, lead: 0, weight: 0, flat: 0, rise: 0, give: 0 }; for (const n of NAMES) x[n] = v[n] = want[n] = 0; let left = 0, phase = seed * TAU, high = 0, was = 0;
  /** i: V m/s, lean, and to or heads = where the lean is going, radians, right + · burn 0..1 · lift = metres over the road · calm: somebody wants less movement, then there is none of this */
  function step(i, dt) {
    if (i.calm) { for (const n in out) out[n] = 0; for (const n of NAMES) x[n] = v[n] = 0; return out; } if (!(dt > 0)) return out;
    const V = Math.max(0, i.V || 0), going = clamp((i.heads ?? i.to ?? i.lean ?? 0) / FAR, -1, 1), lift = Math.max(0, i.lift || 0);
    want.head = going; want.body = clamp((i.lean || 0) / FAR, -1, 1); want.flat = clamp(i.burn || 0, 0, 1); want.rise = lift > 0.05 ? 1 : 0; want.work = clamp(0.35 * (V / 80) + 0.65 * Math.max(want.flat, Math.abs(going) * 0.7), 0, 1);
    if (lift > 0.05) high = Math.max(high, lift); else if (was > 0.05) { v.give += Math.E * PACE.give * Math.min(1, Math.sqrt(high / 3)); high = 0; } was = lift; // down again: the higher he was the deeper he goes into it
    left += Math.min(dt, 0.1); while (left >= STEP) { left -= STEP; for (const n of NAMES) { const f = n === 'rise' && !want.rise ? 15 : PACE[n]; /* the road pushes him together faster than he comes up */ v[n] += (f * f * (want[n] - x[n]) - 2 * f * v[n]) * STEP; x[n] += v[n] * STEP; } phase += TAU * (0.23 + 0.2 * x.work) * STEP; } if (phase > TAU) phase -= TAU;
    out.breath = Math.sin(phase + 0.35 * Math.sin(phase)) /* in quicker than out */ * (1 - 0.5 * x.flat) /* flat out he holds it */; out.lead = clamp(x.head - x.body, -1, 1); out.weight = x.body; out.flat = x.flat; out.rise = x.rise; out.give = x.give; return out;
  }
  return { step, get state() { return out; } };
}
