// NEON KUMITE · mercy for a weak phone. When pictures keep coming slower than 24 ms, give up one thing at a time, the least missed first.
export const SLOW = 24, STEPS = ['canvas at 80%', 'canvas at 65%', 'no mirror in the wet street', 'the crowd stands still', 'plain figures and a coarser street'];
export function makeEase() {
  const Z = { n: 0, gap: 16, late: 0, fine: 1, dry: false, calm: false, lite: false };
  // dt: seconds since the last picture. true when something was just given up
  Z.tick = (dt) => {
    if (dt <= 0) return false; // the caller caps dt at 0.1, so one long stop (a load, a pause) counts as a single late picture
    Z.gap += (dt * 1000 - Z.gap) * 0.08; if (Z.gap <= SLOW || Z.n >= STEPS.length) { Z.late = 0; return false; }
    Z.late += dt; if (Z.late < 2) return false; Z.late = 0; Z.gap = 16; Z.n++; Z.fine = Z.n > 1 ? 0.65 : 0.8; Z.dry = Z.n > 2; Z.calm = Z.n > 3; Z.lite = Z.n > 4; return true;
  };
  return Z;
}
