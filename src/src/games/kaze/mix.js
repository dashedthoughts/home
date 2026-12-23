// KAZE: what can be mixed ahead of time, by name. A name and a few numbers go in, a sheet of ink comes out as plain numbers, always the same
// for the same seed. It is read twice: by the painter in the next room (mix.worker.js), and by the game itself when there is nobody there (mixer.js).
import { dip, shiftSpecs, wipeSpec, shieldSpec } from './strokes.js';
import { inkJob } from './bristle.js';
import { maskJob } from './brush.js';

const JOB = {
  mask: (m) => maskJob(m), // the eight bare brushes every sword cut is laid with
  kill: (id, V, seed, pose) => inkJob(dip(id, V, seed, pose)), red: (id, V, seed, pose) => inkJob(dip(id, V, seed, pose).red), // a finishing stroke, and the thread on him
  shift: (boss, V, k) => inkJob(shiftSpecs(boss, V)[k]), wipe: (w, h) => inkJob(wipeSpec(w, h)), shield: (i) => inkJob(shieldSpec(i)),
};
export const job = (kind, args) => JOB[kind](...args); // a generator: every step is short, the last one gives the sheet
