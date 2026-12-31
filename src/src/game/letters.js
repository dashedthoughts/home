// The line letters of the race of light: our own drawing. Grid: 8 high, letters 10 wide (M W 12, I 0), figures 8 wide. Only 0, 45 and 90 degrees.
// Outer corners are cut by 2. The inner bar of A B E F P R starts 3 to the right of the stem: that is the gap. 2.5 between letters.
export const GLYPHS = {
  A: [10, 'M0 8V2L2 0H8L10 2V8M3 5H10'], B: [10, 'M0 0V8H8L10 6L8 4L9 3V1L8 0H0M3 4H8'], C: [10, 'M10 0H2L0 2V6L2 8H10'], D: [10, 'M0 0H8L10 2V6L8 8H0V0'],
  E: [10, 'M10 0H2L0 2V6L2 8H10M3 4H9'], F: [10, 'M10 0H2L0 2V8M3 4H9'], G: [10, 'M10 0H2L0 2V6L2 8H10V4H6'], H: [10, 'M0 0V8M10 0V8M0 4H10'], I: [0, 'M0 0V8'],
  J: [10, 'M10 0V6L8 8H2L0 6'], K: [10, 'M0 0V8M10 0L6 4H0M6 4L10 8'], L: [9, 'M0 0V6L2 8H9'], M: [12, 'M0 8V2L2 0H10L12 2V8M6 0V6'], N: [10, 'M0 8V0H1L9 8H10V0'],
  O: [10, 'M2 0H8L10 2V6L8 8H2L0 6V2Z'], P: [10, 'M0 8V0H8L10 2V3L8 5H3'], Q: [10, 'M2 0H8L10 2V6L8 8H2L0 6V2ZM7 5L10 8'], R: [10, 'M0 8V0H8L10 2V3L8 5H3M7 5L10 8'],
  S: [10, 'M10 0H2L0 2L2 4H8L10 6L8 8H0'], T: [10, 'M0 0H10M5 0V8'], U: [10, 'M0 0V6L2 8H8L10 6V0'], V: [10, 'M0 0V3L5 8L10 3V0'], W: [12, 'M0 0V6L2 8H10L12 6V0M6 2V8'],
  X: [8, 'M0 0L8 8M8 0L0 8'], Y: [8, 'M0 0L4 4L8 0M4 4V8'], Z: [9, 'M0 0H9L1 8H9'],
  0: [8, 'M2 0H6L8 2V6L6 8H2L0 6V2Z'], 1: [8, 'M2 2L4 0V8'], 2: [8, 'M0 0H6L8 2L6 4H2L0 6V8H8'], 3: [8, 'M0 0H6L8 2L6 4H3M6 4L8 6L6 8H0'], 4: [8, 'M0 0V3L2 5H8M6 2V8'],
  5: [8, 'M8 0H0V4H6L8 6L6 8H0'], 6: [8, 'M8 0H2L0 2V6L2 8H6L8 6L6 4H0'], 7: [8, 'M0 0H8L4 4V8'], 8: [8, 'M2 0H6L8 2L6 4L8 6L6 8H2L0 6L2 4L0 2ZM2 4H6'], 9: [8, 'M0 8H6L8 6V2L6 0H2L0 2L2 4H8'],
  ':': [0, 'M0 2V3M0 5.5V6.5'], '.': [0, 'M0 7V8'], '+': [5, 'M0 4H5M2.5 1.5V6.5'], '/': [5, 'M0 8L5 1'], ' ': [3, ''],
};
/** a word as strokes, each of them moved to its place: { w: how wide, in units of the grid, paths }. A sign that is not in the table is left out */
export function line(text) {
  const paths = []; let x = 0, n = 0; const s = String(text).toUpperCase(), lone = !/[:.]|\d\d/.test(s);
  for (const q of s) { const g = q === '1' && lone ? [4, 'M0 2L2 0V8'] : GLYPHS[q]; if (!g) continue; n++; for (const d of g[1].split(/(?=M)/)) if (d) paths.push({ d, x }); x += g[0] + 2.5; }
  return { w: Math.max(0, x - (n ? 2.5 : 0)), paths };
}
/** a frame with two cut corners, upper right and lower left, in a box w by h */
export const frame = (w, h, cut = 12, i = 1) => `M${i} ${i}H${w - cut - i}L${w - i} ${cut + i}V${h - i}H${cut + i}L${i} ${h - cut - i}Z`;
