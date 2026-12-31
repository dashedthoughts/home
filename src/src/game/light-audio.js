// THE SOUNDS OF THE RACE OF LIGHT: our own, made of a few tones and some filtered noise, and all of them under the song. audio.js lends its instruments and plays none of this in the ordinary game; engine.js says when.
// Only A, D, E and G, no third: whatever song is on, nothing here is a wrong note. Every rider is a note, his wall an octave lower. Filling climbs one scale, burning falls an octave, and only what pushes you surges.
import { until } from './render/field/ends.js';
import { LAP_LENGTH, GAP, wrap } from './track/circuit.js';
import { LEAP } from './deeds.js';

/** the hum of the machine in such a race, and wind and road, against the ordinary game */
export const HUM = 0.6;
export const NOTE = { ice: 440, red: 587.3, amber: 659.3, blue: 784, green: 880, rose: 1174.7 };
const SCALE = [220, 293.7, 329.6, 392, 440, 587.3, 659.3, 784, 880, 1174.7], CHAIN = [880, 880, 1174.7, 1318.5], TUNE = [880, 659.3, 880, 1174.7, 1318.5, 1174.7, 880, 784, 880, 659.3, 880, 1174.7, 1318.5, 1568, 1318.5, 1174.7, 1318.5, 1760, 1568, 1318.5, 1174.7, 1318.5, 1568, 1760];
/** what the ordinary game says with its arcade tones: not in this world */
export const SILENT = new Set(['win', 'split', 'file', 'chain-up', 'count', 'go', 'stage', 'spent', 'slip', 'nearmiss', 'purge']);
const AGAIN = 0.2, OFTEN = { lit: 0.05, thread: 0.1, fill: 0.16, nearmiss: 0.4, pass: 0.35, burn: 0.5 }; // one of a kind at most five times a second

// T wave, from Hz, to Hz, at ms, attack ms, decay ms, dB   ·   N filter, from Hz, to Hz, at ms, attack ms, decay ms, dB, Q
const wall = (f, k = 0) => [['T', 'triangle', f, f, 0, 8, 520, -20 + k], ['T', 'sine', 2.007 * f, 2.007 * f, 0, 4, 300, -26 + k], ['N', 'bandpass', 900, 3600, 0, 15, 260, -22 + k, 1.6]];
const surge = (k) => [['T', 'sawtooth', 110, 220, 0, 30, 420, -20 + k], ['N', 'bandpass', 400, 3800, 0, 60, 420, -10 + k, 0.9], ['T', 'sine', 110, 55, 0, 6, 300, -10 + k]];
const low = [['N', 'highpass', 3000, 3000, 0, 1, 18, -16, 1], ['N', 'bandpass', 900, 5200, 0, 6, 120, -14, 2.2], ['T', 'sine', 165, 55, 0, 3, 220, -15]], boom = [['T', 'sine', 55, 41, 0, 6, 700, -7], ['N', 'lowpass', 400, 60, 0, 10, 500, -10, 0.7]];
const block = (k) => [['N', 'bandpass', 160, 110, 0, 120, 1100, -4 + k, 2.5], ['T', 'sawtooth', 55, 55, 0, 120, 1100, -18 + k]], tick = (f, at = 0) => ['T', 'triangle', f, f, at, 2, 110, -15];
const SHARDS = Array.from({ length: 14 }, (_, i) => [[1760, 2349, 2637, 3136][(i * 5) % 4], 100 + 500 * (1 - (1 - i / 13) ** 1.7), -20 - (12 * i) / 13]);
// the lobby turns over: rows of lamps go out one after the other, a line is drawn that climbs, half a second of nothing, and the hit (render/field/switch.js has the times)
const row = (f, at) => [['T', 'sine', f, 0.75 * f, at, 3, 300, f < 120 ? -7 : -10], ['N', 'lowpass', 1400, 300, at, 2, 60, -14, 0.7]];
const TURNS = [tick(880), ...[220, 165, 110, 82].flatMap((f, i) => row(f, 125 * i)), ['T', 'sine', 55, 41, 500, 6, 700, -7], ['N', 'lowpass', 400, 60, 500, 10, 500, -10, 0.7], ['T', 'sawtooth', 110, 440, 500, 900, 60, -28], ['N', 'bandpass', 900, 6200, 500, 900, 60, -16, 1.6], ...[440, 587.3, 659.3, 784].map((f, i) => tick(f, 1000 + 125 * i))];
const HIT = [['T', 'sine', 110, 55, 0, 3, 900, -5], ['T', 'sawtooth', 55, 55, 0, 4, 700, -24], ['N', 'highpass', 5000, 5000, 0, 2, 240, -22, 1], ...[[440, -19], [659.3, -21], [880, -25]].map(([f, d]) => ['T', 'sine', f, f, 0, 4, 1100, d])];
const BACK = [...[82, 110, 165, 220].flatMap((f, i) => row(f, 500 + 125 * i)), tick(440, 1200)];
const press = (f, at = 0, k = 0) => [['T', 'triangle', f, f, at, 4, 360, -12 + k], ['T', 'sine', 2 * f, 2 * f, at, 4, 180, -18 + k]];
/** what is heard when e happens: a list of the above, or null. chain = which right angle in a row */
export function recipe(e, chain = 0) {
  switch (e.type) {
    case 'cross': return wall((NOTE[e.who] || 440) / 2);
    case 'pass': return wall((NOTE[e.who] || 440) / 2, -3); // somebody and his wall go by, on his side
    case 'nearmiss': return [['N', 'bandpass', 500, 2400, 0, 60, 240, -4, 1.2]];
    case 'home': return [['T', 'sine', 110, 55, 0, 4, 700, e.won ? -8 : -12], ...(e.won ? surge(-8) : [])];
    case 'lobby': return e.hit ? (e.way > 0 ? HIT : null) : e.way > 0 ? TURNS : BACK;
    case 'pick': return e.colour ? press(NOTE[e.colour] || 440, 0, -2) : e.place ? [...press(220), ...press(329.6, 90)] : [tick(880), tick(440)];
    case 'start': return [...press(440), ...press(220, 90), ['T', 'sine', 110, 55, 90, 4, 420, -9], ['N', 'bandpass', 400, 3800, 90, 60, 420, -14, 0.9]];
    case 'city': return [...Array.from({ length: 5 }, (_, i) => [['N', 'highpass', 2200, 2200, 800 * i, 700, 1100, -30 - i, 0.7], ['N', 'bandpass', 900, 900, 800 * i, 700, 1100, -24 - i, 0.7]]).flat(), ['N', 'lowpass', 220, 220, 0, 1200, 1200, -14, 0.7]]; // the real one: rain, and far away the city
    case 'fill': return Array.from({ length: Math.min(3, e.many || 1) }, (_, i, m = Math.min(3, e.many || 1)) => SCALE[Math.max(0, Math.min(9, e.n - m + 1 + i))]).flatMap((f, i) => [['T', 'triangle', f, f, i * 70, 6, 300, -18], ['T', 'sine', 2 * f, 2 * f, i * 70, 4, 160, -27]]);
    case 'burn': return [['T', 'sawtooth', 220, 110, 0, 20, 360, -22], ['T', 'sine', 110, 55, 0, 6, 300, -12], ['N', 'bandpass', 400, 2400, 0, 40, 360, -13, 0.9]];
    case 'follow': return [['T', 'sine', 220, 329.6, 0, 40, 400, -29]];
    case 'lead': { const f = NOTE[e.who] || 440; return [['T', 'sine', f / 4, f / 4, 0, 30, 900, -17], ['T', 'triangle', f / 2, f / 2, 0, 30, 900, -26], ['T', 'triangle', f, f, 60, 20, 700, -35]]; }
    case 'snap': { if (e.how === 'caught') return [['T', 'triangle', 196, 98, 0, 3, 380, -18], ['N', 'bandpass', 2600, 700, 0, 6, 280, -18, 1.4]]; if (e.how !== 'hit') return low; const f = CHAIN[Math.max(0, Math.min(3, chain))]; return [...low, ['T', 'sine', f, f, 100, 4, 590, -18], ['T', 'sine', 1318.5, 1318.5, 100, 4, 560, -21], ...surge(-15)]; }
    case 'thread': { const f = TUNE[(e.i ?? 0) % 24]; return [['T', 'sine', f, f, 0, 1, 130, -20], ['N', 'bandpass', 5200, 3200, 0, 1, 40, -21, 2], ...(e.all ? [440, 659.3, 880].map((g, i) => ['T', 'sine', g, g, 0, 20, 600, -22 - 2 * i]) : [])]; }
    case 'fire': return e.bright ? [['T', 'sine', 880, 880, 0, 40, 500, -26], ['T', 'sine', 1318.5, 1318.5, 0, 40, 500, -31], ['N', 'lowpass', 420, 180, 0, 20, 350, -20, 0.7]] : [['N', 'bandpass', 160, 150, 0, 40, 400, -14, 1]]; // through the other half: a breath, no more
    case 'leapt': return e.slow ? null : [['T', 'sine', 110, 41, 0, 3, 420, -5], ['N', 'lowpass', 700, 120, 0, 3, 160, -6, 0.7], ['N', 'bandpass', 300, 2800, 40, 120, 900, -14, 1.2], ['T', 'triangle', 220, 220, 40, 60, 1000, -20], ['T', 'sine', 329.6, 329.6, 40, 60, 1000, -22], ...(e.burn ? surge(-12) : [])];
    case 'leap': return e.slow ? [440, 587.3, 659.3, 784].map((f, i) => tick(f, i * 260)) : null; // in the air nothing of ours, only the wind
    case 'block': return e.how === 'glide' ? block(-2) : e.how === 'stands' ? [['T', 'sine', 98, 49, 0, 3, 260, -12], ['T', 'triangle', 392, 388, 0, 2, 240, -22], ['N', 'lowpass', 1200, 300, 0, 2, 90, -14, 0.7]] : e.how === 'slides' ? [['T', 'triangle', 220, 110, 0, 2, 110, -12], ['N', 'bandpass', 1800, 900, 0, 2, 90, -8, 1.4]] : null;
    case 'shatter': return [['N', 'highpass', 2600, 2600, 0, 1, 90, -10, 1], ['T', 'sine', 165, 41, 0, 2, 360, -8], ['T', 'triangle', 440, 110, 0, 2, 140, -14], ...SHARDS.flatMap(([f, at, d]) => [['T', 'sine', f, f * 0.99, at, 1, 60, d], ['N', 'bandpass', 5200, 4200, at, 1, 20, d, 2]]), ...[440, 587.3, 659.3, 784, 880, 1174.7].map((f, i) => tick(f, 600 + i * 100)), ['T', 'sawtooth', 110, 220, 1200, 500, 60, -24], ['N', 'bandpass', 400, 4000, 1200, 500, 60, -14, 1.2]];
    case 'rebuild': return [['T', 'sine', 110, 55, 0, 4, 360, -9], ['T', 'sine', 440, 440, 0, 6, 590, -19], ['T', 'sine', 659.3, 659.3, 0, 6, 590, -21]];
    case 'count': return [['T', 'triangle', 440, 440, 0, 3, 170, -13], ['T', 'sine', 220, 220, 0, 3, 170, -13]];
    case 'go': return [['T', 'triangle', 880, 880, 0, 3, 480, -17], ['T', 'sine', 440, 440, 0, 3, 480, -17], ['T', 'sine', 110, 55, 0, 3, 420, -11]];
    case 'gate': return e.how === 'opens' ? [['N', 'bandpass', 500, 2600, 0, 220, 380, -6, 1.4], ['T', 'sine', 659.3, 659.3, 200, 8, 420, -18]] : e.how === 'runs' ? block(-3) : [['T', 'sine', 110, 55, 0, 4, 300, -10], ['T', 'triangle', 220, 196, 0, 3, 200, -18], ['N', 'lowpass', 500, 140, 0, 4, 180, -10, 0.7], ...boom];
    case 'lit': { const f = NOTE[e.who] || 440; return e.first ? [...boom.map((q) => [...q.slice(0, 7), q[7] - 4, ...q.slice(8)]), ['T', 'triangle', f / 2, f / 2, 0, 3, 700, -17], ['T', 'sine', f, f, 60, 4, 500, -24], ['N', 'highpass', 3000, 3000, 0, 1, 30, -16, 1]] : [['T', 'triangle', f / 2, f / 2, 0, 3, 300, -21], ['N', 'highpass', 3000, 3000, 0, 1, 18, -20, 1]]; } // at the start: a machine of the row comes on
    case 'wakes': return [['T', 'sine', 55, 41, 0, 6, 700, -9]]; // the line of the second lap: one deep hit, and the light stands over the tower
    case 'out': return [['T', 'sine', 110, 110, 0, 3000, 900, -26], ['T', 'sine', 164.8, 164.8, 0, 3000, 900, -28]];
    default: return null;
  }
}
/** the hits: heard in a hole, too. Everything else goes out with the ride (audio.js) */
export const HITS = new Set(['leapt', 'shatter', 'rebuild', 'wakes', 'home', 'gate', 'out', 'city', 'count', 'go', 'lit', 'lobby', 'pick', 'start']);
export function createTones({ now, tone, noise, bus, cut }) {
  const last = {}; let turn = null; // the change of the lobby, laid down ahead: a press goes straight to its end, and what is left of it is cut
  return (e, chain = 0) => {
    const t = now(), key = e.type + (e.type === 'gate' || e.type === 'block' ? e.how : ''); if (e.type === 'lobby') { turn?.(); turn = null; } else if (t - (last[key] ?? -9) < (OFTEN[e.type] ?? AGAIN)) return; const R = recipe(e, chain); if (!R) return; last[key] = t; let at; if (e.type === 'lobby' && !e.hit && cut) { const c = cut(); at = c.at; turn = c.stop; } else at = bus(e.side || 0, e.type === 'cross' ? 0.18 : 0, HITS.has(e.type)); // a wall you go through passes from one ear to the other
   
    for (const [kind, type, f0, f1, ms, a, d, dB, q] of R) { const peak = 10 ** (dB / 20); if (kind === 'T') tone(type, f0, f1, d / 1000, peak, ms / 1000, at, a / 1000); else noise(d / 1000, peak, f0, f1, type, ms / 1000, at, a / 1000, q); }
  };
}
/** what has no event of its own in the rules: read off the race once a picture. Gives a list of the same kind of events */
export function createLightCues() {
  let of = null, tank = 0, burns = false, first = -1, led = -9, gate = 0, out = false, lap = false, home = false; const ahead = [];
  return (S) => {
    const L = S.light, said = []; if (!L) { of = null; return said; } const tenth = Math.floor(S.boost * 10 + 1e-6); let lead = -1, d = S.d; S.rivals.forEach((r, i) => { if (r.d > d) { d = r.d; lead = i; } });
    if (of !== L) { of = L; tank = tenth; burns = false; first = lead; led = -9; gate = 0; out = false; home = !!S.done; lap = inTwo(S); S.rivals.forEach((r, i) => { ahead[i] = r.d > S.d; }); return said; }
    if (tenth > tank && !S.done) said.push({ type: 'fill', n: tenth - 1, many: tenth - tank }); tank = tenth; const b = !!S.B.boosting; if (b && !burns && !S.done) said.push({ type: 'burn' }); burns = b;
    if (lead !== first && S.raceT > 3 && S.raceT - led > 3 && !S.done) { first = lead; led = S.raceT; said.push({ type: 'lead', who: lead < 0 ? L.me.id : L.others[lead]?.id }); }
    S.rivals.forEach((r, i) => { const a = r.d > S.d, by = r.x - S.x; if (a !== ahead[i] && Math.abs(r.d - S.d) < 12 && Math.abs(by) < 14 && !S.done) said.push({ type: 'pass', who: L.others[i]?.id, side: Math.sign(by) }); ahead[i] = a; });
    if (S.done && !home) { home = true; if (!S.over) said.push({ type: 'home', won: !!L.won }); }
    if (inTwo(S) && !lap) { lap = true; said.push({ type: 'wakes' }); }
    if (S.end) { if (gate === 0 && S.end - d < 420) { gate = 1; said.push({ type: 'gate', how: 'opens' }); } if (S.done && !L.won) { const u = Math.abs(S.B.V) < 3 ? 0 : until(S); if (gate === 1 && u < 2.1) { gate = 2; said.push({ type: 'gate', how: 'runs' }); } if (gate === 2 && u <= 0.3) { gate = 3; said.push({ type: 'gate', how: 'shut' }); } } if (S.done && L.won && !out) { out = true; said.push({ type: 'out' }); } }
    return said;
  };
}
/** how loud the hum of your own machine is now: nothing in the air, nothing while you are in pieces, and it dies when you stand before the gate or ride into the white */
/** the second lap of a race with a field round it: the world is awake */
const inTwo = (S) => !!(S.light && S.end && S.d >= S.end - LAP_LENGTH);
export const secondOf = (S) => (inTwo(S) && !S.done ? 1 : 0);
export const humOf = (S) => { const L = S.light; return !L ? 1 : S.down || (L.leap && !L.leap.slow) || L.out?.white ? 0 : S.done && !L.won ? HUM * Math.min(1, Math.abs(S.B.V) / 12) : HUM; };
/** the holes: so many seconds before the lip of the bridge, the line and the door nothing of the ride is heard, only the song. What comes after a hole is a hit */
export const HOLE = { lip: 0.35, line: 0.5, door: 0.4 };
/** how much of the ride itself is let through, 0..1: hum, wind, road, the others. Nothing in the air, in pieces and in the white */
export function rideOf(S) {
  const L = S.light; if (!L) return 1; if (S.down || (L.leap && !L.leap.slow) || L.out?.white) return 0; const V = Math.max(1, Math.abs(S.B.V)), near = (left, sec) => left > 0 && left < V * sec;
  if (GAP && V >= LEAP.from && near(GAP.from - wrap(S.d), HOLE.lip)) return 0; if (!S.end || S.done || S.count > 0) return 1;
  let lead = S.d; for (const r of S.rivals) lead = Math.max(lead, r.d); return near(S.end - S.d, HOLE.line) || (S.laps > 1 && near(S.end - LAP_LENGTH - S.d, HOLE.line)) || near(S.end - 420 - lead, HOLE.door) ? 0.08 : 1;
}
/** out of the white into the real city, t seconds ago (below 0: still in it): it comes up, stays four decibels lower, and is itself after some ten seconds */
export const cityOf = (t) => (t < 0 ? 0 : 0.6 * Math.min(1, t / 0.6) + 0.4 * Math.min(1, Math.max(0, (t - 2) / 8)));
