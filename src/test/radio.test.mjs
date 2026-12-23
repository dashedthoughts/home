// The three tracks as data: every bar is there, every note is playable, and the tunes sit on their chords.
// Then the scheduler itself, run against a stand-in audio context: a whole track, start to finish, with nothing left out.
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const { outputFiles: [f] } = await build({ entryPoints: [path.join(here, '../src/game/music.js')], bundle: true, format: 'esm', write: false });
const { TRACKS, barsOf, createMusic } = await import('data:text/javascript;base64,' + Buffer.from(f.text).toString('base64'));
let n = 0; const ok = (name, fn) => { fn(); n++; console.log('ok', name); };

ok('three tracks, each two to four minutes', () => { assert.equal(TRACKS.length, 3); for (const t of TRACKS) { const s = barsOf(t) * 240 / t.bpm; assert.ok(s > 120 && s < 250, `${t.name} ${s}`); } });
ok('eight bars of chords, notes in range, tunes inside the bar', () => {
  for (const t of TRACKS) { for (const c of [t.a, t.b]) { assert.equal(c.length, 8); for (const [b, v] of c) { assert.ok(b >= 23 && b <= 41); assert.equal(v.length, 4); v.forEach((q) => assert.ok(q >= 50 && q <= 76)); } }
    for (const k of ['tuneA', 'tuneB']) if (t[k]) { assert.equal(t[k].length, 8); for (const bar of t[k]) { let end = 0; for (const [s, q, d] of bar) { assert.ok(s >= end && s + d <= 16, `${t.name} ${k}`); assert.ok(q >= 57 && q <= 90); end = s + d; } } } }
});
ok('every section asks only for parts that exist', () => { for (const t of TRACKS) for (const [len, L] of t.form) { assert.ok(len % 4 === 0); if (L.tune) assert.ok(t[`tune${L.tune}`]); if (L.ch) assert.ok(t[L.ch]); } });
ok('held notes of a tune are never a semitone above a chord note', () => {
  const T = TRACKS[0]; let held = 0, sour = 0; for (const [k, ch] of [['tuneA', 'a'], ['tuneB', 'a']]) T[k].forEach((bar, i) => bar.forEach(([, q, d]) => { if (d < 6) return; held++; if (T[ch][i][1].some((c) => (((q - c) % 12) + 12) % 12 === 1)) sour++; })); assert.ok(held > 15); assert.equal(sour, 0);
});
ok('a whole track is written out, on time and in order', () => {
  // a context that only counts: enough of the Web Audio surface for the music to run on
  let now = 0, started = 0, stopped = 0, last = 0; const P = () => ({ value: 0, setValueAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime(v) { assert.ok(v > 0, 'an exponential ramp to zero'); }, setTargetAtTime() {}, cancelScheduledValues() {} });
  const N = () => ({ connect: (x) => x, gain: P(), frequency: P(), Q: P(), detune: P(), pan: P(), delayTime: P(), playbackRate: P(), threshold: P(), knee: P(), ratio: P(), attack: P(), release: P(), fftSize: 2048, frequencyBinCount: 1024, getByteFrequencyData() {}, start(t) { assert.ok(t >= now - 0.001 && Number.isFinite(t)); last = Math.max(last, t); started++; }, stop() { stopped++; } });
  const ac = { sampleRate: 8000, destination: {}, get currentTime() { return now; }, createBuffer: (c, l) => ({ getChannelData: () => new Float32Array(l), length: l }) }; for (const k of ['Gain', 'BiquadFilter', 'Oscillator', 'BufferSource', 'Analyser', 'DynamicsCompressor', 'Convolver', 'Delay', 'ChannelMerger', 'WaveShaper', 'StereoPanner']) ac[`create${k}`] = N;
  const m = createMusic(ac, {}); TRACKS.forEach((t, i) => { now = 0; started = 0; last = 0; m.start(i); const len = barsOf(t) * 240 / t.bpm; let turned = 0; for (; now < len + 1; now += 0.06) if (m.run(now + 0.28)) { turned = now; break; } assert.ok(Math.abs(turned - len) < 1.5, `${t.name} ran ${turned.toFixed(1)} of ${len.toFixed(1)} s`); assert.ok(started > 2500, `${t.name} ${started} voices`); assert.equal(m.index(), (i + 1) % 3); });
});
console.log(`${n} checks passed`);
