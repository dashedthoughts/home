// WHAT THE CHANGE OF THE LOBBY SOUNDS LIKE (render/field/switch.js draws it, engine.js counts the time). In: the city goes out in four rows, each a deeper thud; the white line comes with a low boom and a rising tone from left to right;
// four small ticks while the words draw themselves; then half a second of nothing, and at 2000 ms the hit. Back: the four rows from below, and one tick. The same notes as in the race (light-audio.js): T wave, from Hz, to Hz, at ms, attack, decay, dB · N filter, from, to, at, attack, decay, dB, Q
import { NOTE } from './light-audio.js';
import { COLOURS } from './line.js';
import { T as OUT } from './render/field/reveal.js';

const row = (f) => [['T', 'sine', f, 0.75 * f, 0, 3, 300, f < 120 ? -7 : -10], ['T', 'triangle', 2 * f, 1.5 * f, 0, 3, 160, -24], ['N', 'lowpass', 1400, 300, 0, 2, 60, -14, 0.7]], tick = (f) => [['T', 'triangle', f, f, 0, 2, 110, -15]];
const HITS = [['T', 'sine', 110, 55, 0, 3, 900, -5], ['N', 'highpass', 5000, 5000, 0, 2, 240, -22, 0.7], ['T', 'sine', 440, 440, 0, 4, 1100, -19], ['T', 'sine', 659.3, 659.3, 0, 4, 1100, -21], ['T', 'sine', 880, 880, 0, 4, 1100, -25]], SAW = [['T', 'sawtooth', 55, 55, 0, 4, 700, -20]];
/** [ms, sounds, and what else: over = from the left to the right in so many seconds, under = only what is below so many Hz] */
export const TURN = {
  in: [[0, [...tick(880), ...row(220)]], [125, row(165)], [250, row(110)], [375, row(82)],
    [500, [['T', 'sine', 55, 41, 0, 6, 700, -7], ['N', 'lowpass', 400, 60, 0, 10, 500, -10, 0.7]]], [500, [['T', 'sine', 220, 880, 0, 180, 40, -20]], { over: 0.22 }],
    [1000, tick(440)], [1125, tick(587.3)], [1250, tick(659.3)], [1375, tick(784)], [2000, HITS], [2000, SAW, { under: 900 }]],
  /** the first machine comes out (render/field/reveal.js): the lines run and one tone rises with them; the cloth falls in silence; the light draws, one tone; half a second of nothing, and the hit */
  out: [[OUT.run[0], [['T', 'sine', 110, 220, 0, 1500, 500, -17], ['T', 'triangle', 220, 440, 0, 1600, 300, -28]]], [OUT.draw[0], [['T', 'sine', 220, 440, 0, 500, 350, -18]], { over: 0.8 }], [OUT.full, HITS], [OUT.full, SAW, { under: 900 }]],
  back: [[500, row(82)], [625, row(110)], [750, row(165)], [875, row(220)], [1200, tick(440)]],
};
const press = (f, at = 0, k = 0) => [['T', 'triangle', f, f, at, 4, 360, -12 + k], ['T', 'sine', 2 * f, 2 * f, at, 4, 180, -18 + k]];
/** what a tap says in that lobby: a colour is the note of its rider, a place two notes, a piece of clothing one short tick, and START falls and pushes. taken = what of the line has just been chosen */
export const TAPS = {
  pick: (taken = {}) => (taken.colour !== undefined ? press(NOTE[COLOURS[taken.colour]?.id] || 440, 0, -2) : taken.place ? [...press(220), ...press(329.6, 90)] : [...tick(880), ...tick(440)]),
  start: () => [...press(440), ...press(220, 90), ['T', 'sine', 110, 55, 90, 4, 420, -9], ['N', 'bandpass', 400, 3800, 90, 60, 420, -14, 0.9]],
};
/** the hit alone, softer: for whoever wants less movement */
export const HIT_ALONE = { type: 'turn', list: HITS.map((q) => [...q.slice(0, 7), q[7] - 6, ...q.slice(8)]) };
/** late by more than this and a sound is left out: never two of them in a bunch */
export const LATE = 150;
/** the clock of the picture goes in, once a picture, and the sounds that are due come out. awake = the page may make sound already */
export function createTurn(way) {
  const L = way === 2 ? TURN.out : way > 0 ? TURN.in : TURN.back; let i = 0;
  return { step(t, awake) { const due = []; while (i < L.length && L[i][0] <= t) { const [ms, list, how] = L[i]; if (t - ms > LATE) { i++; continue; } if (!awake) break; due.push({ type: `turn${i}`, list, ...how }); i++; } return due; } };
}
