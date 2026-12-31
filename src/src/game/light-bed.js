// WHAT IS LEFT WHEN NOTHING SOUNDS IN THE OTHER LOBBY: the machine breathes and two low notes stand under it, about 45 decibels down. It lies beneath the song and goes with the sound (audio.js).
/** [Hz, how loud] of the two notes, A and E as everywhere in that world; the breath: a band of noise that swells and sinks every so many seconds */
export const BED = { notes: [[110, 0.0052], [164.8, 0.0034]], breath: { hz: 260, loud: 0.02, every: 7.5, swing: 0.45 }, rise: 1.2, fall: 0.25 };
/** ac = the sound card, out = the bus, noise = the noise everybody shares. Nothing is built before it is wanted, and nothing runs on when it is over */
export function createBed(ac, out, noise) {
  let all = null, on = false, g = null;
  function build() { g = ac.createGain(); g.gain.value = 0; g.connect(out); all = BED.notes.map(([hz, k]) => { const o = ac.createOscillator(), v = ac.createGain(); o.frequency.value = hz; v.gain.value = k; o.connect(v); v.connect(g); return o; });
    const n = ac.createBufferSource(), f = ac.createBiquadFilter(), v = ac.createGain(), slow = ac.createOscillator(), deep = ac.createGain(), B = BED.breath; n.buffer = noise; n.loop = true; f.type = 'lowpass'; f.frequency.value = B.hz; v.gain.value = B.loud; slow.frequency.value = 1 / B.every; deep.gain.value = B.loud * B.swing; slow.connect(deep); deep.connect(v.gain); n.connect(f); f.connect(v); v.connect(g); all.push(n, slow); for (const s of all) s.start(); }
  return { set(want) { if (want === on) return; on = want; if (on && !all) build(); const t = ac.currentTime; g.gain.cancelScheduledValues(t); g.gain.setTargetAtTime(on ? 1 : 0, t, on ? BED.rise : BED.fall);
    if (!on) { const old = all, was = g; all = null; for (const s of old) s.stop(t + 2); setTimeout(() => was.disconnect(), 2500); } } };
}
