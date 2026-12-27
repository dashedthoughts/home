// REDLINE, what is heard as VEKTOR and KURENAI come in (entry.js has the times). Everything is made here from oscillators and noise and laid down in one go, on a tap of its own, so that it can be shut at once.
import { BURSTS, LONG, RINGS, STEPS, sounds } from './entry.js';

/** bus: { ac, out, noise } of audio.js, null while the page may not make sound. → stop(), or null */
export function arrive(bus, kind) {
  if (!bus) return null; const { ac, out, noise } = bus, t0 = ac.currentTime + 0.02, tap = ac.createGain(), long = LONG[kind] + 0.9, made = []; tap.gain.value = 0.9; tap.connect(out);
  const gain = (to = tap) => { const g = ac.createGain(); g.gain.value = 0; g.connect(to); return g; }, filter = (type, f, q, to) => { const n = ac.createBiquadFilter(); n.type = type; n.frequency.value = f; n.Q.value = q; n.connect(to); return n; }, osc = (type, f, to) => { const o = ac.createOscillator(); o.type = type; o.frequency.value = f; o.connect(to); o.start(t0); o.stop(t0 + long); made.push(o); return o; }, hiss = (to, at = 0) => { const s = ac.createBufferSource(); s.buffer = noise; s.loop = true; s.connect(to); s.start(t0, at); s.stop(t0 + long); made.push(s); return s; };
  /** a line of [seconds, value] for a knob. exp: for pitches */
  const line = (p, K, exp) => { p.setValueAtTime(K[0][1], t0 + K[0][0]); for (const [t, v] of K.slice(1)) exp ? p.exponentialRampToValueAtTime(Math.max(1e-4, v), t0 + t) : p.linearRampToValueAtTime(v, t0 + t); };
  if (kind === 'vektor') {
    // his feet as they come down and the push of the last one, the rod that comes alight, a note that climbs while the lines are drawn and locks in as the rings do, and a wave under it
    for (const [t, k] of [[STEPS[1][1], 0.8], [STEPS[2][1], 0.8], [0.55, 1]]) { const g = gain(), f = filter('lowpass', 900, 0.7, g); hiss(f, t); line(g.gain, [[0, 0], [t, 0], [t + 0.006, 0.16 * k], [t + 0.07, 0]]); }
    const low = filter('lowpass', 700, 3, tap); line(low.frequency, [[0, 700], [0.6, 900], [1.3, 3800], [1.95, 5200], [2.4, 900], [long, 500]], true); const g = gain(low); line(g.gain, [[0, 0.012], [0.58, 0.018], [0.64, 0.085], [1.28, 0.075], [1.86, 0.1], [2.1, 0.075], [2.6, 0.03], [long, 0]]);
    for (const [type, k] of [['sawtooth', 1], ['sawtooth', 1.008], ['square', 0.5]]) line(osc(type, 110, g).frequency, [[0, 92 * k], [0.58, 98 * k], [0.66, 147 * k], [1.24, 392 * k], [1.3, 294 * k], [RINGS[0], 440 * k], [RINGS[1], 440 * k], [long, 440 * k]], true);
    for (const [t, f] of [[RINGS[0], 880], [RINGS[1], 1320]]) { const h = gain(); osc('sine', f, h); osc('sine', f * 1.5, h); line(h.gain, [[0, 0], [t, 0], [t + 0.008, 0.075], [t + 0.12, 0.03], [t + 0.75, 0]]); const b = gain(); line(osc('sine', 120, b).frequency, [[0, 120], [t, 120], [t + 0.2, 46]], true); line(b.gain, [[0, 0], [t, 0], [t + 0.01, 0.26], [t + 0.3, 0]]); }
    { const h = gain(), f = filter('bandpass', 2600, 1.6, h); hiss(f, 1.1); line(f.frequency, [[0, 2600], [1.24, 900], [1.9, 6200], [2.6, 700]], true); line(h.gain, [[0, 0], [0.6, 0], [0.64, 0.1], [0.8, 0.02], [1.24, 0.03], [1.85, 0.09], [2.05, 0.13], [2.7, 0]]); } // the glass as it closes, and the wave over the road
    { const h = gain(); line(osc('sine', 90, h).frequency, [[0, 90], [1.24, 90], [1.45, 42]], true); line(h.gain, [[0, 0], [1.235, 0], [1.25, 0.34], [1.5, 0]]); } // he lands
  } else {
    const n = 40, K = Array.from({ length: n + 1 }, (_, i) => { const t = (i / n) * LONG.kurenai; return [t, sounds(t)]; }), body = filter('lowpass', 500, 1.2, tap), g = gain(body); line(body.frequency, K.map(([t, s]) => [t, 300 + 3000 * s.rpm * (0.5 + 0.5 * Math.min(1, t / 0.7))]), true); line(g.gain, [...K.map(([t, s]) => [t, (0.03 + 0.08 * s.rpm + 0.05 * s.load) * Math.min(1, 0.12 + (t / 0.72) ** 2)]), [long, 0]]);
    for (const [type, k, v] of [['sawtooth', 1, 1], ['sawtooth', 1.506, 0.5], ['triangle', 0.5, 1.3], ['sine', 6.2, 0.22]]) { const h = ac.createGain(); h.gain.value = v; h.connect(g); line(osc(type, 60, h).frequency, K.map(([t, s]) => [t, k * (58 + 250 * s.rpm) * (t < 0.74 ? 1.05 : 1)]), true); } // it comes nearer, so it sounds higher till it is there
    const cry = gain(); line(cry.gain, [[0, 0], ...K.map(([t, s]) => [t + 1e-3, 0.17 * s.slide]), [long, 0]]); for (const [f, q, v] of [[930, 9, 1], [1420, 11, 0.6], [2350, 5, 0.25]]) { const h = ac.createGain(); h.gain.value = v * 2.4; h.connect(cry); const b = filter('bandpass', f, q, h); hiss(b, f / 1000); line(b.frequency, K.map(([t, s]) => [t, f * (0.78 + 0.26 * Math.min(1, s.V / 30)) * (1 + 0.04 * Math.sin(t * 31) + 0.03 * Math.sin(t * 57))])); }
    for (const t of BURSTS) { const h = gain(), f = filter('highpass', 2600, 0.8, h); hiss(f, t); line(h.gain, [[0, 0], [t, 0], [t + 0.004, 0.1], [t + 0.02, 0.01], [t + 0.03, 0.07], [t + 0.075, 0]]); } // current
    { const h = gain(); line(osc('sine', 80, h).frequency, [[0, 80], [1.84, 80], [2.05, 44]], true); line(h.gain, [[0, 0], [1.82, 0], [1.84, 0.2], [2.12, 0]]); } // it sits down on its springs
  }
  const end = setTimeout(() => tap.disconnect(), (long + 0.3) * 1000);
  return () => { clearTimeout(end); tap.gain.cancelScheduledValues(ac.currentTime); tap.gain.setTargetAtTime(0, ac.currentTime, 0.03); setTimeout(() => { for (const o of made) try { o.stop(); } catch { /* over */ } tap.disconnect(); }, 200); };
}
