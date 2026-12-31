// The race of light changes nobody else: every other ride is, step by step and to the last bit, what it was before that race came (light-kept.mjs).
import assert from 'node:assert/strict';
import { RUNS, nameOf, ride, kept, maths } from './light-kept.mjs';
const was = kept(), same = was.maths === maths(), part = process.argv[2] ? process.argv[2].split('/').map(Number) : [1, 1], bad = []; let n = 0; // 1/4 = the first quarter of them
RUNS.forEach((r, i) => { if (i % part[1] !== part[0] - 1) return; const a = was.runs[nameOf(r)], b = ride(r); n++; assert.ok(a, `${nameOf(r)} was never written down`); if (same ? a[0] !== b[0] : Math.abs(a[1] - b[1]) > 0.5) bad.push(`${nameOf(r)}: at eight seconds ${a[1]} m, now ${b[1]}; after a minute ${a[2]}, now ${b[2]}`); });
assert.equal(bad.length, 0, `${bad.length} of ${n} rides are not what they were:\n${bad.join('\n')}`);
console.log(same ? `ok  ${n} other rides, a minute each, to the last bit as before` : `ok  ${n} other rides start as before. This machine's own maths differs from the one it was written down on, so only the first eight seconds were compared, to half a metre`);
