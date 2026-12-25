// NIGHT SHIFT: what the clock says and does, and when the weather is asked for. node test/shift.test.mjs
import assert from 'node:assert/strict';
import { press, word, state } from '../src/lib/shift.js';

const T = { on: false, left: 600, total: 600 };
assert.equal(word(T), 'START'); assert.equal(state(T), 'READY'); assert.deepEqual(press(T), { on: true, left: 600 });
assert.equal(word({ ...T, on: true }), 'PAUSE'); assert.deepEqual(press({ ...T, on: true, left: 90 }), { on: false, left: 90 });
assert.equal(word({ ...T, left: 90 }), 'RESUME'); assert.equal(state({ ...T, left: 90 }), 'PAUSED'); assert.deepEqual(press({ ...T, left: 90 }), { on: true, left: 90 }, 'a pause goes on where it stopped');
assert.equal(word({ ...T, left: 0 }), 'AGAIN'); assert.equal(state({ ...T, left: 0 }), 'TIME IS UP'); assert.deepEqual(press({ ...T, left: 0 }), { on: true, left: 600 }, 'a clock that ran out starts over');
console.log('ALL NIGHT SHIFT CHECKS PASSED');
