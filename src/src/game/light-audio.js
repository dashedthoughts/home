// THE SOUNDS OF THE RACE OF LIGHT. The song leads; what is here is felt under it and is never a note. A few things only, and all of them things: the machine and its boost (motor/growl.js), somebody going by, the air and the landing of a leap,
// one crush at a wall, the rain of the real city, the row waking up at the start, and the change of the lobby (turn-audio.js). No tone above 160 Hz anywhere: whatever is higher is noise. audio.js lends its instruments, engine.js says when.
import { GAP, wrap } from './track/circuit.js';
import { LEAP } from './deeds.js';

/** the machine in such a race, and wind and road, against the ordinary game */
export const HUM = 0.6, AIR = 0.3;
const AGAIN = 0.2, OFTEN = { lit: 0.05, pass: 0.35 }; // one of a kind at most five times a second

// T wave, from Hz, to Hz, at ms, attack ms, decay ms, dB   ·   N filter, from Hz, to Hz, at ms, attack ms, decay ms, dB, Q   ·   G the machine waking up, how fast, how fast, at ms, attack ms, decay ms, dB
/** a wall: one blow, and dark glass that gives way in five goes, all of it over in half a second. k = how hard, 0..1 */
const crush = (k) => { const q = -14 * (1 - Math.max(0, Math.min(1, k))); return [['T', 'sine', 84, 36, 0, 4, 420, -20 + q], ['N', 'lowpass', 1900, 160, 0, 3, 300, -11 + q, 0.6], ...[0, 38, 85, 150, 240].map((at, i) => ['N', 'bandpass', 2300 - 260 * i, 1200 - 160 * i, at, 2, 70 + 12 * i, -13 - 3 * i + q, 0.8])]; };
/** what is heard when e happens: a list of the above, or null for everything that has no sound of its own */
export function recipe(e) {
  switch (e.type) {
    case 'pass': return [['N', 'lowpass', 1300, 190, 0, 150, 620, -14, 0.6], ['N', 'lowpass', 260, 80, 0, 170, 800, -5, 0.7]]; // somebody goes by, on his side: the weight of the air; his own growl and the sinking of it are his machine's (motor/other.js)
    case 'leap': return e.slow ? null : [['N', 'lowpass', 1500, 200, 0, 50, 480, -13, 0.5]]; // off the lip: the air goes out, and then there is nothing
    case 'leapt': return e.slow ? null : [['T', 'sine', 74, 37, 0, 6, 760, -22], ['N', 'lowpass', 420, 60, 0, 5, 560, -5, 0.7], ['N', 'lowpass', 1200, 260, 0, 3, 150, -16, 0.6]];
    case 'touch': return crush(0.75 * (e.k ?? 1));
    case 'clash': { const q = -12 * (1 - Math.max(0, Math.min(1, e.k ?? 1))); return [['T', 'sine', 118, 52, 0, 2, 190, -16 + q], ['N', 'lowpass', 2600, 300, 0, 2, 130, -12 + q, 0.7], ['N', 'bandpass', 3400, 2100, 12, 2, 210, -25 + q, 5]]; } // machine against machine: a hard short knock with a ring of glass on it, and nothing breaks
    case 'graze': return [['N', 'bandpass', 2600, 1500, 0, 12, 170, -24, 0.7], ['N', 'lowpass', 700, 260, 0, 10, 150, -18, 0.6]]; // along a wall that holds: a dry hiss with a little weight under it
    case 'squeeze': { const q = -12 * (1 - Math.max(0, Math.min(1, e.k ?? 1))); return [['T', 'sine', 62, 44, 0, 40, 160, -18 + q], ['N', 'bandpass', 1300, 2300, 0, 60, 120, -19 + q, 0.8]]; } // no room left: glass under load, louder the less there is
    case 'shatter': return crush(1);
    case 'boost': return [['N', 'bandpass', 160, 620, 0, 70, 60, -15, 0.8], ['T', 'sine', 78, 31, 75, 14, 620, -11], ['N', 'lowpass', 420, 70, 75, 10, 560, -6, 0.7], ['N', 'lowpass', 1500, 240, 75, 40, 420, -20, 0.6]]; // the boost: the cell draws in, and lets go. One deep push that sinks as it comes, under the song and not in it. What hums on after it is the machine (motor/growl.js)
    case 'dry': return [['T', 'sine', 72, 27, 0, 30, 820, -19], ['N', 'lowpass', 520, 60, 0, 20, 760, -12, 0.7], ['N', 'bandpass', 900, 300, 200, 4, 60, -22, 0.8]]; // and the cell is empty: it sinks, catches once more and is gone
    case 'lit': { const by = e.first ? 0.92 : 1.02 + 0.05 * ((e.i ?? 0) % 4); return [['G', '', by, by, 0, 20, 1300, e.first ? -21.5 : -26]]; } // at the start: a machine of the row wakes up
    case 'city': return [...Array.from({ length: 5 }, (_, i) => [['N', 'highpass', 2200, 2200, 800 * i, 700, 1100, -32 - i, 0.7], ['N', 'bandpass', 900, 900, 800 * i, 700, 1100, -26 - i, 0.7]]).flat(), ['N', 'lowpass', 220, 220, 0, 1200, 1200, -16, 0.7]]; // the real one: rain, and far away the city
    default: return null;
  }
}
/** heard in a hole, too. Everything else goes out with the ride (audio.js) */
export const HITS = new Set(['leap', 'leapt', 'touch', 'shatter', 'city', 'lit']);
export function createTones({ now, tone, noise, growl, bus }) {
  const last = {};
  return (e) => {
    const t = now(); if (t - (last[e.type] ?? -9) < (OFTEN[e.type] ?? AGAIN)) return; const R = e.list || recipe(e); if (!R?.length) return; last[e.type] = t; const at = bus(e.side || 0, e, !!e.list || HITS.has(e.type));
    for (const [kind, type, f0, f1, ms, a, d, dB, q] of R) { const peak = 10 ** (dB / 20); if (kind === 'T') tone(type, f0, f1, d / 1000, peak, ms / 1000, at, a / 1000); else if (kind === 'G') growl?.(f0, peak, ms / 1000, at); else noise(d / 1000, peak, f0, f1, type, ms / 1000, at, a / 1000, q); }
  };
}
/** who goes by: read off the race once a picture, and said a moment before he is level with you, so that the air is loudest when he is */
export function createLightCues() {
  let of = null; const ahead = [], told = [], EARLY = 0.15;
  return (S) => {
    const said = []; if (!S.light) { of = null; return said; } if (of !== S.light) { of = S.light; S.rivals.forEach((r, i) => { ahead[i] = r.d > S.d; told[i] = false; }); return said; }
    S.rivals.forEach((r, i) => {
      const gap = r.d - S.d, a = gap > 0, by = r.x - S.x, soon = gap + (r.V - S.B.V) * EARLY > 0 !== a && Math.abs(gap) < 8;
      if ((soon || a !== ahead[i]) && !told[i] && Math.abs(gap) < 12 && Math.abs(by) < 14 && !S.done && !S.down) { told[i] = true; said.push({ type: 'pass', side: Math.sign(by) }); } else if (Math.abs(gap) > 6 && !soon) told[i] = false; ahead[i] = a;
    });
    return said;
  };
}
/** how loud your own machine is now: nothing in the air, nothing while you are in pieces, and it dies when you stand before the gate or ride into the white */
export const humOf = (S) => { const L = S.light; return !L ? 1 : S.down || (L.leap && !L.leap.slow) || L.out?.white ? 0 : S.done && !L.won ? HUM * Math.min(1, Math.abs(S.B.V) / 12) : HUM; };
/** so many seconds before the lip of the bridge nothing of the ride is heard any more, only the song */
export const HOLE = { lip: 0.35 };
/** how much of the ride itself is let through, 0..1: machine, wind, road, the others. Nothing in the air, in pieces and in the white */
export function rideOf(S) {
  const L = S.light; if (!L) return 1; if (S.down || (L.leap && !L.leap.slow) || L.out?.white) return 0; const V = Math.max(1, Math.abs(S.B.V)), left = GAP ? GAP.from - wrap(S.d) : -1;
  return V >= LEAP.from && left > 0 && left < V * HOLE.lip ? 0 : 1;
}
/** out of the white into the real city, t seconds ago (below 0: still in it): it comes up, stays six decibels lower, and is itself after some sixteen seconds */
export const cityOf = (t) => (t < 0 ? 0 : 0.48 * Math.min(1, t / 0.6) + 0.52 * Math.min(1, Math.max(0, (t - 4) / 12)));
