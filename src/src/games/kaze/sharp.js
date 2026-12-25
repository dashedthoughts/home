// KAZE: how many points the canvas may have for one point of the page, the sharpest first. No DOM, so test.mjs reads it too.
// A laptop of 1707 x 1067 at 1.5 is shown point for point; a machine that cannot keep up goes to EASY first (../govern.js).
export const SHARP = 4.2e6, EASY = 2.75e6;
export function ratios(w, h, dpr) {
  const cap = (n) => Math.min(2, dpr || 1, Math.max(1, Math.sqrt(n / Math.max(1, w * h))));
  return [cap(SHARP), cap(EASY), 1.5, 1];
}
