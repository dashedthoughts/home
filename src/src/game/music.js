// The car radio: three original tracks, written as notes and played by a small synthesizer. Nothing is recorded or downloaded.
//   createMusic(ac, out) works on any audio context, so a test can render a track to a file and look at it.
// Every track is a form (a list of sections) over chords, a bass line, drums, an arpeggio and a tune. The mix listens to the
// drive: speed opens the filters and brings in the busy top of the kit, nitrous pushes everything forward for as long as it burns.

const HZ = (n) => 440 * Math.pow(2, (n - 69) / 12);

// ---------------------------------------------------------------- the notes
// chords: 8 bars, each [bass, [voices]] · tunes: 8 bars of [step, note, length in 16ths]
const SUNSET = {
  id: 'sunset', name: 'Last Exit, Sunset', mood: 'Night drive', bpm: 104, kit: 'synth', gain: 0.92,
  a: [[34, [58, 62, 65, 69]], [36, [60, 64, 67, 72]], [38, [57, 62, 65, 72]], [33, [57, 60, 64, 67]], [34, [58, 62, 65, 69]], [36, [60, 64, 67, 72]], [38, [57, 62, 65, 69]], [33, [57, 61, 64, 69]]],
  b: [[31, [58, 62, 65, 67]], [33, [57, 60, 64, 67]], [34, [58, 62, 65, 69]], [36, [60, 64, 67, 72]], [31, [58, 62, 65, 67]], [33, [57, 60, 64, 67]], [34, [58, 62, 65, 69]], [33, [57, 61, 64, 67]]],
  tuneA: [[[0, 74, 6], [6, 77, 4], [10, 76, 6]], [[0, 72, 8], [10, 74, 2], [12, 76, 4]], [[0, 77, 6], [6, 76, 2], [8, 74, 8]], [[0, 72, 4], [4, 69, 12]], [[0, 74, 6], [6, 77, 4], [10, 79, 6]], [[0, 81, 8], [8, 79, 4], [12, 76, 4]], [[0, 77, 10], [12, 76, 2], [14, 74, 2]], [[0, 76, 8], [8, 73, 8]]],
  tuneB: [[[0, 81, 3], [3, 79, 3], [6, 77, 6], [12, 74, 4]], [[0, 76, 3], [3, 79, 3], [6, 84, 6], [12, 79, 4]], [[0, 81, 12], [12, 79, 2], [14, 77, 2]], [[0, 76, 6], [6, 72, 4], [10, 76, 6]], [[0, 77, 3], [3, 79, 3], [6, 81, 6], [12, 82, 4]], [[0, 84, 6], [6, 82, 2], [8, 81, 4], [12, 79, 4]], [[0, 81, 8], [8, 86, 8]], [[0, 85, 8], [8, 81, 8]]],
  form: [[4, { pad: 1, arp: 0.8, dim: 1 }], [8, { pad: 1, arp: 0.8, bass: 1, drums: 1 }], [16, { pad: 0.8, arp: 0.7, bass: 1, drums: 2, tune: 'A', soft: 1 }], [16, { pad: 1, arp: 1, bass: 1, drums: 3, tune: 'B' }], [8, { ch: 'b', pad: 1, arp: 0.6, bass: 0.9, drums: 1 }], [8, { ch: 'b', pad: 1.1, arp: 1, dim: 1, rise: 1 }], [16, { pad: 1, arp: 1, bass: 1, drums: 3, tune: 'B' }], [8, { pad: 1, arp: 0.7, bass: 0.8, drums: 1, tune: 'A', soft: 1 }]],
};
const TEETH = {
  id: 'teeth', name: 'Concrete Teeth', mood: 'Street', bpm: 140, kit: 'hard', gain: 0.82,
  a: [28, 28, 28, 28, 28, 28, 28, 28].map((n) => [n, [52, 55, 59, 64]]), b: [[28, [55, 59, 64, 66]], [24, [52, 55, 60, 64]], [26, [54, 57, 62, 66]], [29, [53, 57, 60, 65]], [28, [55, 59, 64, 66]], [24, [52, 55, 60, 64]], [33, [52, 57, 60, 64]], [35, [54, 57, 59, 63]]],
  riff: [[[0, 0, 3], [4, 0, 1], [6, 3, 2], [8, 1, 4], [12, 0, 2], [14, -2, 2]], [[0, 0, 3], [4, 0, 1], [6, 6, 2], [8, 5, 4], [12, 3, 2], [14, 1, 2]]],
  acid: [0, 0, 12, 0, 3, 0, 1, 12, 0, 0, 15, 12, 1, 0, 3, 6], acc: '1001001100101001', slide: '0010000100110001',
  tuneB: [[[0, 64, 2], [3, 64, 2], [6, 67, 3], [10, 65, 5]], [[0, 64, 6], [8, 62, 2], [10, 59, 6]], [[0, 64, 2], [3, 64, 2], [6, 67, 3], [10, 70, 5]], [[0, 69, 4], [4, 67, 4], [8, 65, 4], [12, 62, 4]], [[0, 64, 2], [3, 64, 2], [6, 67, 3], [10, 65, 5]], [[0, 64, 6], [8, 67, 2], [10, 71, 6]], [[0, 76, 6], [6, 74, 4], [10, 70, 6]], [[0, 71, 8], [8, 65, 8]]],
  form: [[4, { arp: 0.9, drums: 1, dim: 1 }], [8, { arp: 1, bass: 0.8, drums: 1, rise: 1 }], [16, { arp: 0.7, bass: 1, drums: 3, stab: 1, tune: 'B' }], [16, { arp: 1, bass: 1, drums: 2 }], [8, { ch: 'b', pad: 1, stab: 0.6, dim: 1 }], [8, { ch: 'b', pad: 1, arp: 1, drums: 1, rise: 1 }], [16, { arp: 0.8, bass: 1, drums: 3, stab: 1, tune: 'B', up: 2 }], [8, { arp: 1, bass: 0.8, drums: 2 }]],
};
const GLOW = {
  id: 'glow', name: 'Vending Machine Glow', mood: 'Slow neon', bpm: 84, kit: 'soft', gain: 1.05, swing: 0.2,
  a: [[39, [55, 58, 62, 65]], [38, [54, 60, 65, 70]], [31, [58, 62, 65, 69]], [36, [58, 62, 64, 67]], [39, [55, 58, 62, 65]], [38, [54, 60, 65, 70]], [31, [58, 62, 65, 69]], [31, [58, 62, 65, 67]]],
  b: [[36, [58, 62, 63, 67]], [29, [57, 62, 63, 67]], [34, [57, 60, 62, 65]], [39, [55, 58, 62, 65]], [36, [58, 62, 63, 67]], [29, [57, 62, 63, 67]], [34, [57, 60, 62, 65]], [38, [54, 60, 65, 70]]],
  tuneA: [[[4, 74, 4], [8, 77, 3], [11, 79, 5]], [[0, 77, 6], [8, 72, 4], [12, 70, 4]], [[0, 69, 8], [10, 70, 2], [12, 74, 4]], [[0, 72, 10]], [[4, 75, 4], [8, 79, 3], [11, 82, 5]], [[0, 81, 6], [6, 79, 2], [8, 77, 8]], [[0, 74, 6], [6, 77, 2], [8, 79, 8]], [[0, 74, 8]]],
  tuneB: [[[0, 79, 6], [7, 77, 2], [9, 75, 6]], [[0, 74, 10], [12, 72, 4]], [[0, 74, 4], [4, 77, 4], [8, 81, 8]], [[0, 79, 8], [10, 77, 2], [12, 74, 4]], [[0, 79, 6], [7, 82, 2], [9, 84, 6]], [[0, 81, 8], [8, 79, 4], [12, 77, 4]], [[0, 77, 12]], [[0, 78, 8], [8, 74, 8]]],
  form: [[4, { keys: 1, dim: 1 }], [8, { keys: 1, bass: 1, drums: 1 }], [16, { keys: 1, bass: 1, drums: 2, tune: 'A', pad: 0.4 }], [8, { ch: 'b', keys: 1, bass: 1, drums: 2, tune: 'B', pad: 0.8, arp: 0.5 }], [8, { keys: 0.8, arp: 1, pad: 1, dim: 1 }], [16, { keys: 1, bass: 1, drums: 3, tune: 'A', pad: 0.6, arp: 0.5 }], [8, { ch: 'b', keys: 1, bass: 1, drums: 3, tune: 'B', pad: 1, arp: 0.6 }], [4, { keys: 1, pad: 0.6 }]],
};
export const TRACKS = [SUNSET, TEETH, GLOW];
export const barsOf = (t) => t.form.reduce((n, s) => n + s[0], 0);

// ---------------------------------------------------------------- the drum machine: each hit is worked out once and kept
function drums(ac) {
  const R = ac.sampleRate; let seed = 9; const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed / 2147483647) * 2 - 1; };
  const make = (sec, f) => { const b = ac.createBuffer(1, Math.ceil(sec * R), R), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = f(i / R, i) * Math.min(1, (d.length - i) / 200); return b; };
  const hp = (hz) => { let x1 = 0, y = 0; const a = Math.exp((-2 * Math.PI * hz) / R); return (x) => { y = a * (y + x - x1); x1 = x; return y; }; }, lp = (hz) => { let y = 0; const a = 1 - Math.exp((-2 * Math.PI * hz) / R); return (x) => (y += (x - y) * a); };
  const kick = (sec, lo, hi, drop, hold, drive, click) => { let ph = 0; return make(sec, (t) => { ph += (2 * Math.PI * (lo + (hi - lo) * Math.exp(-t * drop))) / R; return Math.tanh(Math.sin(ph) * Math.exp(-t * hold) * drive) * 0.9 + rnd() * Math.exp(-t * 420) * click; }); };
  const snare = (sec, f, body, tone, dec, gate, cut) => { const h = hp(cut), h2 = hp(cut), l = lp(9500); let p = 0; return make(sec, (t) => { p += (2 * Math.PI * (f + f * 0.7 * Math.exp(-t * 60))) / R; const n = l(h2(h(rnd()))), g = gate ? (t < gate ? 0.34 + 0.66 * Math.exp(-t * 26) : 0.34 * Math.exp(-(t - gate) * 90)) : Math.exp(-t * dec); return Math.tanh((n * g * body + Math.sin(p) * Math.exp(-t * 24) * tone) * 1.5) * 0.8; }); };
  const metal = (sec, dec, cut) => { const h = hp(cut), h2 = hp(cut), F = [2.0, 3.01, 4.17, 5.43, 6.79, 8.21].map((k) => k * 540); return make(sec, (t) => { let s = 0; for (const f of F) s += (t * f) % 1 < 0.5 ? 1 : -1; return h2(h(s * 0.1 + rnd() * 0.62)) * Math.exp(-t * dec); }); };
  const clap = make(0.3, (() => { const h = hp(900), l = lp(6000); return (t) => { let g = 0; for (const o of [0, 0.011, 0.023]) if (t >= o) g = Math.max(g, Math.exp(-(t - o) * 130)); if (t > 0.032) g = Math.max(g, 0.62 * Math.exp(-(t - 0.032) * 19)); return l(h(rnd())) * g * 1.25; }; })());
  const kit = { hat: metal(0.09, 62, 6500), open: metal(0.42, 10, 5600), crash: metal(2.2, 2.3, 3600), clap, tom: kick(0.5, 82, 190, 16, 7, 1.5, 0.05), rim: make(0.09, (t) => (Math.sin(t * 2 * Math.PI * 1720) + Math.sin(t * 2 * Math.PI * 2410) * 0.6) * Math.exp(-t * 95) * 0.5 + rnd() * Math.exp(-t * 300) * 0.25), shake: make(0.12, (() => { const h = hp(5200); return (t) => h(rnd()) * Math.sin(Math.min(1, t / 0.085) * Math.PI) * 0.7; })()) };
  kit.synth = { k: kick(0.42, 47, 185, 40, 8.5, 1.7, 0.16), s: snare(0.36, 182, 1.25, 0.75, 0, 0.2, 620) }; kit.hard = { k: kick(0.4, 45, 240, 46, 8, 3.2, 0.3), s: snare(0.3, 205, 1.35, 0.9, 19, 0, 900) }; kit.soft = { k: kick(0.5, 44, 120, 34, 7.5, 1.15, 0.05), s: snare(0.24, 176, 0.7, 0.35, 24, 0, 1400) };
  kit.air = make(2, (() => { const h = hp(2600), l = lp(7200); return () => l(h(rnd())); })()); // used for risers, breath and rain on a window
  return kit;
}

export function createMusic(ac, out) {
  const G = (v, ...to) => { const g = ac.createGain(); g.gain.value = v; to.forEach((n) => g.connect(n)); return g; };
  const F = (type, f, q, to) => { const n = ac.createBiquadFilter(); n.type = type; n.frequency.value = f; n.Q.value = q; n.connect(to); return n; };
  const kit = drums(ac), lite = ac.sampleRate > 0 && typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0 && navigator.hardwareConcurrency < 6;
  // ---- the desk
  const meter = ac.createAnalyser(); meter.fftSize = 2048; meter.smoothingTimeConstant = 0.72; meter.connect(out);
  const glue = ac.createDynamicsCompressor(); glue.threshold.value = -15; glue.knee.value = 8; glue.ratio.value = 3; glue.attack.value = 0.008; glue.release.value = 0.16; glue.connect(meter);
  const fade = G(1, glue), room = F('lowpass', 19000, 0.3, fade); // room closes when the game is paused or the car is in a tunnel
  const pump = G(1, room), low = G(0.6, room), kitBus = G(0.86, room), hats = G(0.9, room), tuneBus = G(1.5, pump), bright = F('lowpass', 5200, 0.5, pump), arpBus = G(1.9, bright);
  const ir = ac.createBuffer(2, Math.ceil(ac.sampleRate * (lite ? 1 : 2.1)), ac.sampleRate); { let s = 31; const n = ir.length; for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); let y = 0; for (let i = 0; i < n; i++) { s = (s * 16807) % 2147483647; const t = i / n; y += ((s / 2147483647) * 2 - 1 - y) * (0.75 - 0.6 * t); d[i] = y * Math.pow(1 - t, 2.6) * (i < 400 ? i / 400 : 1); } } }
  const hall = ac.createConvolver(); hall.buffer = ir; const hallIn = G(1, F('highpass', 260, 0.5, hall)); hall.connect(G(0.5, room));
  const dl = ac.createDelay(1.2), dr = ac.createDelay(1.2), echoIn = G(1, dl), fb = G(0.4, dl), merge = ac.createChannelMerger(2), dark = F('lowpass', 3400, 0.4, fb); dl.connect(dr); dr.connect(dark); dl.connect(merge, 0, 0); dr.connect(merge, 0, 1); merge.connect(G(0.6, pump)); merge.connect(G(0.14, hallIn));
  tuneBus.connect(G(0.42, echoIn)); tuneBus.connect(G(0.4, hallIn)); arpBus.connect(G(0.34, echoIn)); arpBus.connect(G(0.2, hallIn));
  const shape = ac.createWaveShaper(), c = new Float32Array(513); for (let i = 0; i < 513; i++) c[i] = Math.tanh((i / 256 - 1) * 3.2) * 0.9; shape.curve = c; const grit = G(1, shape); shape.connect(F('lowpass', 4200, 0.4, F('highpass', 70, 0.5, G(0.42, low))));
  const wide = ac.createStereoPanner ? [-0.85, 0.85].map((p) => { const n = ac.createStereoPanner(); n.pan.value = p; n.connect(pump); return n; }) : [pump, pump];

  // ---- the voices. Each note is a few oscillators that stop themselves
  const env = (g, t, a, peak, hold, rel) => { g.setValueAtTime(0, t); g.linearRampToValueAtTime(peak, t + a); g.setValueAtTime(peak, t + Math.max(a, hold)); g.exponentialRampToValueAtTime(peak * 0.001 + 1e-5, t + Math.max(a, hold) + rel); };
  const osc = (type, hz, t, end, to, det = 0) => { const o = ac.createOscillator(); o.type = type; o.frequency.setValueAtTime(hz, t); if (det) o.detune.value = det; o.connect(to); o.start(t); o.stop(end); return o; };
  const hit = (buf, t, v, to, rate = 1) => { const s = ac.createBufferSource(); s.buffer = buf; s.playbackRate.value = rate; s.connect(G(v, to)); s.start(t); return s; };
  function bass(n, t, d, v, kind, cut) {
    const hz = HZ(n), end = t + d + 0.12, g = G(0, kind === 'reese' ? grit : low), f = F('lowpass', 200, kind === 'reese' ? 2 : 4, g);
    if (kind === 'sub') { env(g.gain, t, 0.012, v, d * 0.8, 0.12); f.frequency.setValueAtTime(700, t); f.frequency.exponentialRampToValueAtTime(260, t + 0.2); osc('triangle', hz, t, end, f); osc('sine', hz, t, end, G(0.5, f)); osc('sine', hz * 2, t, end, G(0.45, g)); osc('sine', hz * 3, t, end, G(0.2, g)); return; } // the overtones carry the line on small speakers
    env(g.gain, t, 0.004, v, d * 0.72, 0.07); f.frequency.setValueAtTime(cut, t); f.frequency.exponentialRampToValueAtTime(Math.max(130, cut * (kind === 'reese' ? 0.5 : 0.2)), t + d);
    if (kind === 'reese') { osc('sawtooth', hz, t, end, f, -17); osc('sawtooth', hz, t, end, f, 15); osc('square', hz / 1, t, end, G(0.5, f)); osc('sine', hz, t, end, G(v * 0.3, low)); } else { osc('sawtooth', hz, t, end, f, -5); osc('sawtooth', hz, t, end, f, 6); osc('square', hz / 2 < 30 ? hz : hz / 2, t, end, G(0.45, f)); }
  }
  function pad(notes, t, d, v, cut, slow = 0.35) {
    notes.forEach((n, i) => { for (const s of [0, 1]) { const g = G(0, wide[s]), f = F('lowpass', cut, 0.7, g); g.connect(i % 2 === s ? hallPad : nil); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v * 0.105, t + slow); g.gain.setValueAtTime(v * 0.105, t + d - 0.05); g.gain.linearRampToValueAtTime(0, t + d + 0.5); f.frequency.setValueAtTime(cut * 0.55, t); f.frequency.linearRampToValueAtTime(cut, t + d * 0.6); osc('sawtooth', HZ(n), t, t + d + 0.55, f, s ? 9 : -8); } });
  }
  const nil = G(0, ac.destination), hallPad = G(0.5, hallIn);
  function pluck(n, t, v, side, kind) { const hz = HZ(n), g = G(0, side && ac.createStereoPanner ? sides[side > 0 ? 1 : 0] : arpBus), end = t + 0.3; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + 0.003); g.gain.exponentialRampToValueAtTime(0.0004, t + (kind === 'bell' ? 0.9 : 0.24)); if (kind === 'bell') { osc('sine', hz, t, t + 1, g); osc('sine', hz * 3.01, t, t + 0.3, G(0.24, g)); return; } const f = F('lowpass', 5200, 1.5, g); f.frequency.setValueAtTime(Math.min(9000, hz * 9), t); f.frequency.exponentialRampToValueAtTime(hz * 1.6, t + 0.2); osc('square', hz, t, end, f, side * 5); osc('sawtooth', hz, t, end, G(0.5, f), -side * 6); }
  function acid(n, t, d, v, acc, to, cut) { const g = G(0, acidBus), f = F('lowpass', cut, acc ? 15 : 10, g), hz = HZ(n), e = t + d + 0.03; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v * (acc ? 1.25 : 0.85), t + 0.004); g.gain.setValueAtTime(v * 0.8, t + d * 0.8); g.gain.linearRampToValueAtTime(0, e); f.frequency.setValueAtTime(cut * (acc ? 3.4 : 1.9), t); f.frequency.exponentialRampToValueAtTime(cut * 0.55, t + d); const o = osc('sawtooth', hz, t, e + 0.01, f); if (to) o.frequency.exponentialRampToValueAtTime(HZ(to), t + d); }
  const acidBus = G(1, arpBus); // through the same filter the speed opens
  function stab(notes, t, v) { const g = G(0, pump); g.connect(G(0.6, hallIn)); g.connect(G(0.3, echoIn)); const f = F('bandpass', 1500, 0.6, g); f.frequency.setValueAtTime(2600, t); f.frequency.exponentialRampToValueAtTime(700, t + 0.22); env(g.gain, t, 0.003, v, 0.05, 0.2); for (const n of notes) { osc('sawtooth', HZ(n), t, t + 0.35, f, 8); osc('square', HZ(n + 12), t, t + 0.35, G(0.4, f), -8); } }
  const sides = ac.createStereoPanner ? [-0.6, 0.6].map((p) => { const n = ac.createStereoPanner(); n.pan.value = p; n.connect(arpBus); return n; }) : [arpBus, arpBus];
  let lastNote = 0;
  function lead(n, t, d, v, kind) {
    const hz = HZ(n), end = t + d + 0.25, g = G(0, tuneBus), warm = kind === 'glow', f = F('lowpass', warm ? 3000 : kind === 'teeth' ? 3000 : 3600, warm ? 0.4 : 1.4, g), from = lastNote && Math.abs(lastNote - n) < 9 ? HZ(lastNote) : hz; lastNote = n;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + (warm ? 0.05 : 0.012)); g.gain.setTargetAtTime(v * 0.72, t + 0.08, 0.25); g.gain.setTargetAtTime(0, t + d * 0.94, warm ? 0.09 : 0.045);
    const vib = ac.createOscillator(), vg = G(0); vib.frequency.value = warm ? 4.8 : 5.6; vib.connect(vg); vg.gain.setValueAtTime(0, t); vg.gain.linearRampToValueAtTime(0, t + 0.18); vg.gain.linearRampToValueAtTime(hz * (warm ? 0.007 : 0.009), t + 0.5); vib.start(t); vib.stop(end);
    const parts = warm ? [['triangle', 1, 0, 1], ['sine', 2, 0, 0.18], ['sawtooth', 1, 4, 0.16]] : kind === 'teeth' ? [['sawtooth', 1, -14, 0.6], ['sawtooth', 1, 14, 0.6], ['square', 0.5, 0, 0.5]] : [['sawtooth', 1, -7, 0.62], ['sawtooth', 1, 7, 0.62], ['square', 0.5, 0, 0.3]];
    for (const [type, k, det, amt] of parts) { const o = osc(type, from * k, t, end, G(amt, f), det); o.frequency.exponentialRampToValueAtTime(hz * k, t + 0.045); vg.connect(o.frequency); }
  }
  function keys(notes, t, d, v) { notes.forEach((n, i) => { const hz = HZ(n), tt = t + i * 0.009, g = G(0, wide[i % 2]), end = tt + d + 0.5; g.connect(hallPad); g.gain.setValueAtTime(0, tt); g.gain.linearRampToValueAtTime(v, tt + 0.006); g.gain.setTargetAtTime(v * 0.35, tt + 0.01, 0.5); g.gain.setTargetAtTime(0, tt + d, 0.12); const o = osc('sine', hz, tt, end, g), m = G(0, o.frequency); m.gain.setValueAtTime(hz * 1.5, tt); m.gain.exponentialRampToValueAtTime(hz * 0.16, tt + 0.5); osc('sine', hz * 2, tt, end, m); const tine = G(0, g); tine.gain.setValueAtTime(0.16, tt); tine.gain.exponentialRampToValueAtTime(0.001, tt + 0.12); osc('sine', hz * 7.02, tt, tt + 0.14, tine); }); }
  function rise(t, d, v) { const s = ac.createBufferSource(); s.buffer = kit.air; s.loop = true; const g = G(0, pump), f = F('bandpass', 700, 1.6, g); g.connect(G(0.4, hallIn)); s.connect(f); f.frequency.setValueAtTime(500, t); f.frequency.exponentialRampToValueAtTime(7000, t + d); g.gain.setValueAtTime(0.0002, t); g.gain.exponentialRampToValueAtTime(v, t + d); g.gain.linearRampToValueAtTime(0, t + d + 0.04); s.start(t); s.stop(t + d + 0.06); }

  // ---- the band
  let idx = 0, step = 0, next = 0, on = false, energy = 0.4, push = 0, closed = 0;
  const T = () => TRACKS[idx];
  function duck(t, k, len) { pump.gain.cancelScheduledValues(t); pump.gain.setValueAtTime(1 - k, t); pump.gain.linearRampToValueAtTime(1, t + len); }
  function where(bar) { let b = bar; for (const s of T().form) { if (b < s[0]) return [s[1], b, s[0]]; b -= s[0]; } return null; }
  /** one sixteenth of a bar */
  function play(t, st, bar, L, b, len) {
    const K = T(), s16 = 15 / K.bpm, k = kit[K.kit], up = L.up || 0, chd = (L.ch === 'b' ? K.b : K.a)[b % 8], root = chd[0] + up, voices = chd[1].map((n) => n + up), D = L.drums || 0, last = b === len - 1, half = b % 8 === 3, e = energy, fast = push > 0 || e > 0.62, dim = L.dim ? 0.35 + 0.65 * (b + st / 16) / len : 1;
    if (st === 0 && b === 0 && D > 1) { hit(kit.crash, t, 0.3, kitBus); }
    if (L.rise && st === 0 && b === len - 4) rise(t, s16 * 64, 0.3);
    if (st === 0 && L.pad) pad(voices, t, s16 * 16, L.pad, (K.kit === 'soft' ? 900 : 1500) * dim * (0.8 + 0.7 * e), b === 0 ? 0.5 : 0.14);
    const roll = last && D > 0; // the last bar of a section is a fill
    if (K === SUNSET) {
      if (D) { const four = D > 2 || st % 8 === 0; if (st % 4 === 0 && four && !(roll && st > 11)) { hit(k.k, t, 0.68, kitBus); duck(t, 0.52, s16 * 3.4); } if (D > 1 && (st === 4 || st === 12) && !(roll && st === 12)) { hit(k.s, t, 0.72, kitBus); hit(kit.clap, t, 0.3, kitBus); hit(k.s, t, 0.12, hallIn); }
        if (st % 2 === 0) hit(st % 4 === 2 && D > 2 ? kit.open : kit.hat, t, st % 4 === 2 ? 0.27 : 0.36, hats); if ((fast || D > 2) && st % 2 === 1) hit(kit.hat, t, 0.17, hats, 1.06); if (roll && st > 7) { const q = st - 8; if (q % 2 === 0 || q > 4) { hit(kit.tom, t, 0.55, kitBus, [1.5, 1.5, 1.25, 1.25, 1, 1, 0.82, 0.82][q]); } } }
      if (L.bass) { const o = [0, null, 0, 12, 0, null, 0, 0, 0, null, 12, 0, 0, null, 0, 12][st]; if (o != null) bass(root + o, t, s16 * 0.92, 0.4 * L.bass, 'saw', 620 + 900 * e + 500 * push); }
      if (L.arp) { const q = [0, 2, 1, 3, 2, 0, 3, 1, 0, 2, 3, 1, 2, 3, 0, 2][st], o = st % 8 > 4 ? 12 : 0; pluck(voices[q] + 12 + o, t, 0.062 * L.arp * (st % 4 === 0 ? 1.3 : 0.9) * dim, st % 2 ? 1 : -1); if (push > 0 && st % 2 === 0) pluck(voices[q] + 24, t, 0.03, 0); }
    } else if (K === TEETH) {
      if (D) { const br = b % 2, kk = br ? [0, 3, 10] : [0, 7, 10]; if (kk.includes(st) && !(roll && st > 7)) { hit(k.k, t, 0.66, kitBus); duck(t, 0.42, s16 * 3); } if (D > 1 && (st === 4 || st === 12) && !(roll && st === 12)) { hit(k.s, t, 0.82, kitBus); hit(k.s, t, 0.12, hallIn); } if (D > 1 && [7, 9, 15].includes(st) && (st !== 15 || br)) hit(k.s, t, 0.13, kitBus, 1.12);
        if (st % 2 === 0) hit(st === 14 && D > 1 ? kit.open : kit.hat, t, st % 4 ? 0.24 : 0.36, hats, 1.04); else if (fast || D > 2) hit(kit.hat, t, 0.16, hats, 1.15); if (D > 2 && st % 4 === 2) hit(kit.open, t, 0.15, hats, 1.25); if (roll && st > 7 && (L.rise || st % 2 === 0 || st > 12)) hit(k.s, t, 0.2 + 0.035 * (st - 8), kitBus, 1 + (st - 8) * 0.025); }
      if (L.bass) for (const [q, o, d] of K.riff[b % 2]) if (q === st) bass((L.ch === 'b' ? root : 28 + up) + o + 12, t, d * s16 * 0.92, 0.3 * L.bass, 'reese', 520 + 900 * e + 700 * push);
      if (L.arp) { const n = 40 + up + K.acid[st], sl = K.slide[st] === '1' ? 40 + up + K.acid[(st + 1) % 16] : 0; if (!(st === 5 && b % 4 !== 3)) acid(n, t, s16 * (sl ? 1 : 0.62), 0.13 * L.arp, K.acc[st] === '1', sl, (260 + 640 * dim + 700 * e + 700 * push) * (1 + 0.3 * Math.sin((b + st / 16) * 0.785))); }
      if (L.stab && (st === 3 || (st === 10 && half) || (st === 6 && b % 2))) stab(voices, t, 0.42 * L.stab);
    } else {
      if (D) { const kk = b % 2 ? [0, 6, 10] : [0, 10]; if (kk.includes(st)) { hit(k.k, t, st ? 0.6 : 0.78, kitBus); duck(t, 0.22, s16 * 3); } if (st === 4 || st === 12) { hit(D > 1 ? k.s : kit.rim, t, D > 1 ? 0.62 : 0.55, kitBus); if (D > 1) hit(kit.rim, t, 0.18, kitBus); hit(k.s, t, 0.09, hallIn); } if (st === 15 && b % 4 === 3) hit(k.s, t, 0.14, kitBus, 1.1); if (st % 2 === 0) hit(kit.hat, t, st % 4 ? 0.36 : 0.52, hats, 0.94); if (D > 1 && st % 4 === 2 && b % 2) hit(kit.open, t, 0.16, hats, 0.9); if (st % 2 === 1 && (fast || D > 2)) hit(kit.shake, t, 0.5, hats); if (roll && st > 11) hit(kit.tom, t, 0.32, kitBus, [1.3, 1.3, 1.05, 0.85][st - 12]); }
      if (L.keys) { if (st === 0) keys(voices, t, s16 * (b % 2 ? 6 : 9), 0.175 * L.keys); if (st === (b % 2 ? 7 : 11)) keys(voices.slice(1), t, s16 * 4, 0.125 * L.keys); }
      if (L.bass) { const nx = (L.ch === 'b' ? K.b : K.a)[(b + 1) % 8][0]; if (st === 0) bass(root, t, s16 * 6, 0.2 * L.bass, 'sub'); if (st === 7) bass(root + 12, t, s16 * 1.6, 0.14 * L.bass, 'sub'); if (st === 10) bass(root, t, s16 * 3.6, 0.18 * L.bass, 'sub'); if (st === 14) bass(nx + (nx > root ? -1 : 1), t, s16 * 1.8, 0.15 * L.bass, 'sub'); }
      if (L.arp && (st % 4 === 2 || (push > 0 && st % 2 === 0))) pluck(voices[(st / 2 + b) & 3] + 24, t, 0.055 * L.arp, st & 2 ? 1 : -1, 'bell');
      if (st === 0 && b % 4 === 0) { const s = ac.createBufferSource(); s.buffer = kit.air; s.loop = true; const g = G(0, room), d = s16 * 64; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.018, t + 0.6); g.gain.setValueAtTime(0.018, t + d - 0.1); g.gain.linearRampToValueAtTime(0, t + d + 0.6); s.connect(g); s.start(t); s.stop(t + d + 0.7); } // rain on the window
    }
    const line = L.tune && K[`tune${L.tune}`]; if (line && !(K === GLOW && len === 16 && b < 8 && bar < 20) && !(L.soft && b < 8 && len > 8)) for (const [q, n, d] of line[b % 8]) if (q === st) lead(n + up + (K === TEETH ? 0 : 0), t, d * s16, K === GLOW ? 0.155 : K === TEETH ? 0.12 : L.soft ? 0.1 : 0.135, K.id);
  }
  function tempo() { const s = 15 / T().bpm; dl.delayTime.value = Math.min(1.1, s * 3); dr.delayTime.value = Math.min(1.1, s * 3); fade.gain.cancelScheduledValues(ac.currentTime); fade.gain.setValueAtTime(0.0001, ac.currentTime); fade.gain.linearRampToValueAtTime(T().gain, ac.currentTime + 0.12); lastNote = 0; }
  /** write out everything that sounds before `until` (seconds on the context's clock). At the end of a track the next one starts */
  function run(until, loop = true) {
    let changed = false;
    while (on && next < until) {
      const bar = Math.floor(step / 16), at = where(bar), K = T(), s16 = 15 / K.bpm;
      if (!at) { if (!loop) { on = false; break; } next += 1.2; idx = (idx + 1) % TRACKS.length; step = 0; changed = true; const t = next - 0.05, s = 15 / T().bpm; dl.delayTime.setValueAtTime(s * 3, t); dr.delayTime.setValueAtTime(s * 3, t); fade.gain.setValueAtTime(T().gain, t); continue; }
      const st = step % 16; play(next + (st % 2 ? (K.swing || 0) * s16 : 0), st, bar, at[0], at[1], at[2]); next += s16; step++;
    }
    return changed;
  }
  const bars = new Uint8Array(meter.frequencyBinCount);
  const mix = (k = 0.25) => { const t = ac.currentTime; bright.frequency.setTargetAtTime(2100 + 6800 * energy * energy + 6000 * push, t, k); hats.gain.setTargetAtTime(0.8 + 0.4 * energy + 0.15 * push, t, k); room.frequency.setTargetAtTime(closed ? (closed > 1 ? 620 : 5200) : 19000, t, 0.12); };
  mix(0.01);
  return {
    run,
    start(i = idx, bar = 0) { idx = ((i % TRACKS.length) + TRACKS.length) % TRACKS.length; step = bar * 16; next = ac.currentTime + 0.1; on = true; tempo(); },
    stop() { on = false; fade.gain.cancelScheduledValues(ac.currentTime); fade.gain.setTargetAtTime(0, ac.currentTime, 0.05); },
    /** speed 0..1, nitrous on or off, muffled: 0 open, 1 in a tunnel, 2 paused */
    feel(speed, nos, muffled = 0) { const p = nos ? 1 : 0; if (Math.abs(speed - energy) < 0.02 && p === push && muffled === closed) return; energy = speed; push = p; closed = muffled; mix(); },
    playing: () => on, index: () => idx, track: T, progress: () => step / 16 / barsOf(T()),
    /** n bars, 0..1, low notes first */
    levels(out) { meter.getByteFrequencyData(bars); const n = out.length, hz = ac.sampleRate / meter.fftSize; for (let i = 0; i < n; i++) { const a = Math.max(1, Math.floor((45 * Math.pow(210, i / n)) / hz)), b = Math.max(a + 1, Math.floor((45 * Math.pow(210, (i + 1) / n)) / hz)); let m = 0; for (let q = a; q < b && q < bars.length; q++) m = Math.max(m, bars[q]); out[i] = Math.pow(Math.max(0, (m / 255 - 0.28) / 0.72), 1.35) * (0.82 + 0.5 * (i / n)); } return out; },
    meter,
  };
}
