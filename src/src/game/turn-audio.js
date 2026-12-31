// WHAT THE CHANGE OF THE LOBBY SOUNDS LIKE (render/field/switch.js draws it, engine.js counts the time). In: a breath of air that rises while the lines draw themselves and stops short, and at 2000 ms, with the light, one deep soft hit.
// Back: the air goes out again. Nothing else. As in light-audio.js: T wave, from Hz, to Hz, at ms, attack, decay, dB · N filter, from, to, at, attack, decay, dB, Q
import { T as OUT } from './render/field/reveal.js';

const HIT = [['T', 'sine', 62, 38, 0, 28, 1150, -21], ['N', 'lowpass', 360, 50, 0, 24, 900, -4.5, 0.6]];
/** [ms, sounds] */
export const TURN = {
  in: [[1100, [['N', 'lowpass', 260, 1100, 0, 720, 120, -15, 0.5]]], [2000, HIT]],
  /** the first machine comes out (render/field/reveal.js): one low breath while the lines run, silence, and the hit with the light */
  out: [[OUT.run[0], [['N', 'lowpass', 160, 620, 0, 1400, 500, -17, 0.5]]], [OUT.full, HIT]],
  back: [[1200, [['N', 'lowpass', 900, 160, 0, 90, 700, -16, 0.5]]]],
};
/** what a tap says in that lobby: START is one very soft low thud, and nothing else says anything */
export const TAPS = { pick: () => [], start: () => [['T', 'sine', 66, 44, 0, 10, 320, -19], ['N', 'lowpass', 300, 80, 0, 8, 180, -8, 0.6]] };
/** the hit alone, softer: for whoever wants less movement */
export const HIT_ALONE = { type: 'turn', list: HIT.map((q) => [...q.slice(0, 7), q[7] - 6, ...q.slice(8)]) };
/** late by more than this and a sound is left out, never two of them in a bunch; only the last one a slow picture has jumped over is still made, so that the hit is never missing */
export const LATE = 150;
/** the clock of the picture goes in, once a picture, and the sounds that are due come out. awake = the page may make sound already */
export function createTurn(way) {
  const L = way === 2 ? TURN.out : way > 0 ? TURN.in : TURN.back; let i = 0, was = -1;
  return { step(t, awake) { const due = []; while (i < L.length && L[i][0] <= t) { const [ms, list, how] = L[i]; if (t - ms > LATE && !(ms > was && !(L[i + 1]?.[0] <= t))) { i++; continue; } if (!awake) break; due.push({ type: `turn${i}`, list, ...how }); i++; } was = t; return due; } };
}
