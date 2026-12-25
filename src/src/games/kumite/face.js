// NEON KUMITE · faces. Drawn flat, straight from the front, in units of the head's radius; the sculpted head carries the drawing round into any angle.
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), lerp = (a, b, t) => a + (b - a) * t;
export const FACES = {
  idle: { brow: 0.22, eye: 0.98, mouth: 0, curve: 0.3, teeth: 0 }, focus: { brow: 0.62, eye: 0.9, mouth: 0, curve: 0, teeth: 0 }, smirk: { brow: 0.3, eye: 0.88, mouth: 0, curve: 1, teeth: 0 },
  atk: { brow: 0.8, eye: 0.93, mouth: 0.84, curve: 0.28, teeth: 0 }, hit: { brow: 0.55, eye: 0.08, mouth: 0.12, curve: -0.5, teeth: 2 }, block: { brow: 0.75, eye: 0.86, mouth: 0.12, curve: 0, teeth: 2 },
  win: { brow: 0.02, eye: 0.96, mouth: 0.38, curve: 1, teeth: 1 }, lose: { brow: -0.8, eye: 0.5, mouth: 0, curve: -0.8, teeth: 0 }, ko: { brow: -0.4, eye: 0, mouth: 0.3, curve: -0.4, teeth: 0 }, held: { brow: -0.9, eye: 1.1, mouth: 0.45, curve: -0.4, teeth: 1 }, calm: { brow: 0, eye: 0.74, mouth: 0, curve: 0.4, teeth: 0 },
};
