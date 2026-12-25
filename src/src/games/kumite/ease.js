// NEON KUMITE · mercy for a weak phone. When pictures keep coming slower than 24 ms, give up one thing at a time, the least missed first.
// What was given up comes back: one thing for every seven seconds of good pace, and all of it when giving it up made nothing quicker
// (a phone that saves its battery shows thirty pictures a second and no more). What had to go twice stays away.
export const SLOW = 24, GOOD = 18, STEPS = ['canvas at 80%', 'canvas at 65%', 'no mirror in the wet street', 'the crowd stands still', 'plain figures and a coarser street'];
export function makeEase() {
  const Z = { n: 0, gap: 16, late: 0, good: 0, first: 0, deaf: 0, fine: 1, dry: false, calm: false, lite: false }, fell = STEPS.map(() => 0);
  const to = (n) => { Z.n = n; Z.late = Z.good = 0; Z.gap = 16; Z.fine = n > 1 ? 0.65 : n ? 0.8 : 1; Z.dry = n > 2; Z.calm = n > 3; Z.lite = n > 4; return true; };
  // dt: seconds since the last picture. up: is this a moment at which the picture may change for the better (not in the middle of a round). true when something changed
  Z.tick = (dt, up = true) => {
    if (dt <= 0) return false; // the caller caps dt at 0.1, so one long stop (a load, a pause) counts as a single late picture
    Z.gap += (dt * 1000 - Z.gap) * 0.08; Z.deaf = Math.max(0, Z.deaf - dt);
    if (Z.gap <= SLOW) {
      Z.late = 0; Z.good = Z.gap < GOOD ? Z.good + dt : 0;
      return Z.n > 0 && up && Z.good >= 7 && fell[Z.n - 1] < 2 ? to(Z.n - 1) : false;
    }
    Z.good = 0; if (Z.deaf) return false;
    Z.late += dt; if (Z.late < 2) return false;
    if (Z.n >= STEPS.length) { if (!up || Z.gap < Z.first * 0.88) return false; Z.deaf = 300; return to(0); }
    if (!Z.n) Z.first = Z.gap;
    fell[Z.n]++; return to(Z.n + 1);
  };
  return Z;
}
