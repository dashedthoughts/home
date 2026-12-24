// ITO audio: all WebAudio synthesis. Wind that rises with speed, the line's zip and creak, release whoosh, impacts,
// UI ticks, and an optional generative lo-fi loop with a city-pop lean (original chords, original melody fragments).
export function createAudio() {
  let ctx = null, master = null, sfxBus = null, musicBus = null, windGain = null, windFilter = null, creakGain = null, creakOsc = null, noiseBuf = null;
  let soundOn = true, musicOn = true, started = false, musicTimer = 0, nextBeat = 0, beat = 0;

  function init() {
    if (ctx) return true;
    const AC = typeof window !== 'undefined' && (window.AudioContext || window.webkitAudioContext);
    if (!AC) return false;
    try { ctx = new AC(); } catch { return false; }
    master = ctx.createGain(); master.gain.value = soundOn ? 0.8 : 0; master.connect(ctx.destination);
    const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 4; comp.connect(master);
    sfxBus = ctx.createGain(); sfxBus.gain.value = 0.9; sfxBus.connect(comp);
    musicBus = ctx.createGain(); musicBus.gain.value = musicOn ? 0.32 : 0; fade = ctx.createGain(); musicBus.connect(fade); fade.connect(comp);
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    // wind: looping noise through a bandpass whose frequency and gain follow speed
    const wn = ctx.createBufferSource(); wn.buffer = noiseBuf; wn.loop = true;
    windFilter = ctx.createBiquadFilter(); windFilter.type = 'bandpass'; windFilter.frequency.value = 400; windFilter.Q.value = 0.7;
    windGain = ctx.createGain(); windGain.gain.value = 0;
    wn.connect(windFilter); windFilter.connect(windGain); windGain.connect(sfxBus); wn.start();
    // line tension creak: a low detuned triangle, gated by tension
    creakOsc = ctx.createOscillator(); creakOsc.type = 'triangle'; creakOsc.frequency.value = 70;
    const cf = ctx.createBiquadFilter(); cf.type = 'lowpass'; cf.frequency.value = 500;
    creakGain = ctx.createGain(); creakGain.gain.value = 0;
    creakOsc.connect(cf); cf.connect(creakGain); creakGain.connect(sfxBus); creakOsc.start();
    // the last train: a low rumble. The company drone: two thin blades of sound, never quite in tune.
    const tn = ctx.createBufferSource(); tn.buffer = noiseBuf; tn.loop = true; tn.playbackRate.value = 0.5; const tf = ctx.createBiquadFilter(); tf.type = 'lowpass'; tf.frequency.value = 170;
    train = ctx.createGain(); train.gain.value = 0; tn.connect(tf); tf.connect(train); train.connect(sfxBus); tn.start();
    whine = ctx.createGain(); whine.gain.value = 0; const wf = ctx.createBiquadFilter(); wf.type = 'bandpass'; wf.frequency.value = 900; wf.Q.value = 0.8; wf.connect(whine); whine.connect(sfxBus);
    for (const f of [212, 319]) { const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f; const l = ctx.createOscillator(), lg = ctx.createGain(); l.frequency.value = f / 40; lg.gain.value = 5; l.connect(lg); lg.connect(o.frequency); o.connect(wf); o.start(); l.start(); }
    return true;
  }
  function noise(dur, f0, f1, gain, type = 'bandpass', q = 1, t0 = 0) {
    const t = ctx.currentTime + t0;
    const s = ctx.createBufferSource(); s.buffer = noiseBuf;
    const f = ctx.createBiquadFilter(); f.type = type; f.Q.value = q;
    f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    const g = ctx.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(gain, t + Math.min(0.02, dur * 0.2)); g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
    s.connect(f); f.connect(g); g.connect(sfxBus);
    s.start(t, Math.random() * 1.5); s.stop(t + dur + 0.05);
  }
  function tone(type, f0, f1, dur, gain, bus = sfxBus, t0 = 0) {
    const t = ctx.currentTime + t0;
    const o = ctx.createOscillator(); o.type = type;
    o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    const g = ctx.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(gain, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
    o.connect(g); g.connect(bus); o.start(t); o.stop(t + dur + 0.05);
  }

  // ---- music: a small band that knows what kind of night it is. Original progressions and fragments. ----
  const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);
  const PROG = {
    soft: [[41, 53, 57, 60, 64], [40, 52, 55, 59, 62], [38, 50, 53, 57, 60], [43, 55, 60, 62, 65], [46, 58, 62, 65, 69], [45, 57, 60, 64, 67], [43, 55, 58, 62, 65], [36, 48, 52, 55, 58]],
    warm: [[36, 55, 59, 64, 67], [43, 55, 59, 62, 66], [45, 57, 60, 64, 67], [41, 53, 57, 60, 67]],
    run: [[45, 57, 60, 64, 67], [45, 57, 60, 64, 69], [41, 53, 57, 60, 64], [43, 55, 59, 62, 67]],
    glass: [[38, 62, 66, 69, 76], [35, 59, 62, 66, 73], [43, 59, 62, 67, 74], [45, 61, 64, 69, 71]],
    storm: [[38, 50, 53, 57, 64], [34, 50, 53, 58, 62], [43, 50, 55, 58, 62], [33, 49, 52, 57, 61]],
  };
  // kit: soft | brush | drive | none. mel: how often the melody speaks. arp: plucked chord notes per beat
  const MOOD = {
    free: { bpm: 84, prog: 'soft', kit: 'soft', mel: 0.2 }, first: { bpm: 88, prog: 'soft', kit: 'soft', mel: 0.35 },
    noodles: { bpm: 100, prog: 'warm', kit: 'soft', mel: 0.3, arp: 2 }, glass: { bpm: 63, prog: 'glass', kit: 'none', mel: 0.45, arp: 1, up: 12 },
    balloon: { bpm: 108, prog: 'warm', kit: 'brush', mel: 0.5, arp: 2 }, drone: { bpm: 126, prog: 'run', kit: 'drive', mel: 0.15 },
    train: { bpm: 74, prog: 'soft', kit: 'brush', mel: 0.15, down: 5 }, seek: { bpm: 92, prog: 'glass', kit: 'brush', mel: 0.6, down: 12 },
    dawn: { bpm: 72, prog: 'storm', kit: 'none', mel: 0.12, pad: 1 }, morning: { bpm: 76, prog: 'warm', kit: 'brush', mel: 0.4, arp: 1 },
  };
  let md = MOOD.free, mdName = 'free', hushT = 0, fade = null, train = null, whine = null, railT = 0, still = 0;
  function keys(m, t, dur, g, soft = 0.02) { // electric-piano-ish: sine + quiet octave, soft attack
    for (const [mul, gg] of [[1, 1], [2, 0.18]]) {
      const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.value = mtof(m) * mul;
      const v = ctx.createGain(); v.gain.setValueAtTime(0, t); v.gain.linearRampToValueAtTime(g * gg, t + soft); v.gain.exponentialRampToValueAtTime(0.0008, t + dur);
      o.connect(v); v.connect(musicBus); o.start(t); o.stop(t + dur + 0.05);
    }
  }
  function drum(kind, t, k = 1) {
    if (kind === 'k') { const o = ctx.createOscillator(); o.frequency.setValueAtTime(120, t); o.frequency.exponentialRampToValueAtTime(45, t + 0.18); const g = ctx.createGain(); g.gain.setValueAtTime(0.5 * k, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.25); o.connect(g); g.connect(musicBus); o.start(t); o.stop(t + 0.3); }
    else {
      const s = ctx.createBufferSource(); s.buffer = noiseBuf;
      const f = ctx.createBiquadFilter(); f.type = kind === 's' ? 'bandpass' : 'highpass'; f.frequency.value = kind === 's' ? 1800 : 7000;
      const g = ctx.createGain(); const a = (kind === 's' ? 0.28 : 0.07) * k, d = kind === 's' ? 0.16 : 0.04;
      g.gain.setValueAtTime(a, t); g.gain.exponentialRampToValueAtTime(0.001, t + d);
      s.connect(f); f.connect(g); g.connect(musicBus); s.start(t, Math.random()); s.stop(t + d + 0.02);
    }
  }
  function scheduleMusic() {
    if (!ctx || !musicOn || hushT > 0) return;
    const ahead = ctx.currentTime + 0.25, SPB = 60 / md.bpm, CH = PROG[md.prog], sh = (md.up || 0) - (md.down || 0);
    if (nextBeat < ctx.currentTime) nextBeat = ctx.currentTime + 0.05;
    while (nextBeat < ahead) {
      const bar = Math.floor(beat / 4) % CH.length, b = beat % 4, t = nextBeat, C = CH[bar], bass = C[0] - 12 < 28 ? C[0] : C[0] - 12;
      if (b === 0) { for (let i = 1; i < C.length; i++) keys(C[i] + (md.down ? -md.down % 12 : 0), t + (i - 1) * (md.kit === 'none' ? 0.05 : 0.01), SPB * (md.pad ? 4.4 : 3.6), 0.05, md.pad ? 0.7 : 0.02); keys(bass, t, SPB * 1.8, 0.16); }
      if (md.kit === 'drive') { for (const h of [0, 0.5]) if (b || h) keys(bass + (h ? 12 : 0), t + SPB * h, SPB * 0.45, 0.13); drum('k', t, 0.9); if (b & 1) drum('s', t, 0.8); drum('h', t + SPB * 0.5, 1.5); drum('h', t + SPB * 0.25, 0.7); drum('h', t + SPB * 0.75, 0.7); }
      else if (b === 2) keys(bass + 7, t, SPB * 1.2, 0.1);
      if (md.kit === 'soft') { if (b === 0) drum('k', t); if (b === 2) drum('k', t + SPB * 0.5); if (b & 1) drum('s', t); drum('h', t); drum('h', t + SPB * 0.66); }
      if (md.kit === 'brush') { if (b === 0) drum('k', t, 0.5); drum('h', t, 0.8); drum('h', t + SPB * 0.66, 0.6); if (b === 3) drum('s', t, 0.35); }
      for (let i = 0; i < (md.arp || 0); i++) keys(C[1 + ((beat * (md.arp || 1) + i) % (C.length - 1))] + 12, t + (SPB * i) / md.arp, SPB * 0.7, 0.028);
      // a sparse melody fragment, the same one each time round
      if (((bar * 7 + b * 3 + 5) * 31 % 97) / 97 < md.mel) keys(C[1 + ((b * 2 + bar) % (C.length - 1))] + 12 + (sh > 0 ? sh : 0), t + SPB * 0.5, SPB * 1.4, 0.038);
      nextBeat += SPB; beat++;
    }
  }
  function musicTo(v, s) { if (fade) { fade.gain.cancelScheduledValues(ctx.currentTime); fade.gain.setTargetAtTime(v, ctx.currentTime, s / 3); } }

  return {
    // must be called from a user gesture
    start() { if (!init()) return; if (ctx.state !== 'running') ctx.resume().catch(() => {}); started = true; }, // an iPhone calls it 'interrupted' after a phone call
    get started() { return started; },
    setSound(on) { soundOn = on; if (master) master.gain.setTargetAtTime(on ? 0.8 : 0, ctx.currentTime, 0.05); },
    setMusic(on) { musicOn = on; if (musicBus) musicBus.gain.setTargetAtTime(on ? 0.32 : 0, ctx.currentTime, 0.2); },
    suspend() { if (ctx && ctx.state === 'running') ctx.suspend().catch(() => {}); },
    resume() { if (ctx && started && ctx.state !== 'running') ctx.resume().catch(() => {}); },
    // what the band plays (a delivery id, 'free' or 'morning')
    mood(name) { const m = MOOD[name] || MOOD.free; hushT = 0; still = 0; if (name !== mdName) { md = m; mdName = name; beat = 0; } if (ctx) { nextBeat = ctx.currentTime + 0.15; musicTo(1, 0.6); } },
    hush(sec) { if (ctx) musicTo(0, sec); hushT = 1e9; }, // up the tower there is only the wind, the rain and the line
    // the sun: one second of nothing at all, then a chord, then the morning
    sunrise() {
      if (!ctx || !started) return;
      musicTo(0, 0.1); still = 1; hushT = 5.2; md = MOOD.morning; mdName = 'morning'; beat = 0;
      if (soundOn) [48, 55, 60, 64, 67, 71, 74, 79].forEach((m, i) => { const f = mtof(m), t = ctx.currentTime + 1.05 + i * 0.035, o = ctx.createOscillator(), g = ctx.createGain(); o.type = i > 4 ? 'sine' : 'triangle'; o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.055, t + 0.03); g.gain.exponentialRampToValueAtTime(0.0006, t + 4.6); o.connect(g); g.connect(sfxBus); o.start(t); o.stop(t + 4.7); });
    },
    // metres to the nearest carriage and to the drone (null: not here)
    near(tr, dr) {
      if (!ctx || !started) return; const t = ctx.currentTime, a = tr == null ? 0 : Math.max(0, 1 - tr / 85), b = dr == null ? 0 : Math.max(0, 1 - dr / 70);
      train.gain.setTargetAtTime(a * a * 0.9, t, 0.15); whine.gain.setTargetAtTime(b * b * 0.075, t, 0.12);
      if (a > 0.12 && t > railT) { railT = t + 0.6; if (soundOn) for (const d of [0, 0.09]) noise(0.05, 2400, 900, 0.16 * a * a, 'bandpass', 4, d); }
    },
    // per frame: speed (m/s), line tension 0..1, playing flag
    update(speed, tension, playing, dt, rain = 0) {
      if (!ctx || !started) return;
      const t = ctx.currentTime;
      if (still > 0) { still -= dt; playing = false; rain = 0; }
      if (hushT > 0 && hushT < 1e8) { hushT -= dt; if (hushT <= 0) { nextBeat = t + 0.05; musicTo(1, 0.4); } }
      const w = playing ? Math.min(1, Math.max(0, (speed - 6) / 50)) : 0;
      windGain.gain.setTargetAtTime(w * w * 0.5 + rain * 0.09, t, 0.08);
      windFilter.frequency.setTargetAtTime(300 + w * 1700 + rain * 1500 * (1 - w), t, 0.1);
      creakGain.gain.setTargetAtTime(playing ? Math.min(0.06, tension * 0.06) : 0, t, 0.05);
      creakOsc.frequency.setTargetAtTime(60 + tension * 40, t, 0.1);
      musicTimer -= dt;
      if (musicTimer <= 0) { musicTimer = 0.1; scheduleMusic(); }
    },
    sfx(kind, v = 1) {
      if (!ctx || !started || !soundOn) return;
      switch (kind) {
        case 'fire': noise(0.12, 5200, 1400, 0.22, 'bandpass', 3); tone('square', 1500, 600, 0.05, 0.03); break; // line goes out
        case 'catch': tone('sine', 180, 90, 0.12, 0.18); noise(0.06, 900, 400, 0.08); break; // line bites
        case 'release': noise(0.32, 700, 2600, 0.22 * v, 'bandpass', 0.8); break; // whoosh up
        case 'perfect': noise(0.35, 900, 3200, 0.25, 'bandpass', 0.8); tone('triangle', 880, 1760, 0.18, 0.06); tone('triangle', 1320, 2640, 0.2, 0.04, sfxBus, 0.06); break;
        case 'dash': noise(0.3, 3000, 300, 0.3, 'bandpass', 1.2); tone('sawtooth', 220, 80, 0.2, 0.04); break;
        case 'zip': noise(0.5, 400, 3000, 0.18, 'bandpass', 2); break;
        case 'land': tone('sine', 140, 50, 0.18, 0.35 * v); noise(0.1, 1200, 300, 0.15 * v, 'lowpass'); break;
        case 'wall': noise(0.18, 2500, 900, 0.12, 'bandpass', 2); break;
        case 'kick': tone('sine', 200, 80, 0.12, 0.2); noise(0.15, 1500, 3000, 0.1); break;
        case 'ring': { const N = [523, 587, 698, 784, 880, 1047, 1175, 1397], f = N[Math.min(7, Math.floor(v / 2)) % 8] * (v % 2 ? 1.5 : 1); tone('triangle', f, f, 0.22, 0.09); tone('sine', f * 2, f * 2, 0.3, 0.04, sfxBus, 0.05); break; } // knots climb a scale
        case 'bell': tone('sine', 2100 + v * 900, 2100 + v * 900, 0.16, 0.03 + v * 0.06); tone('sine', 3150 + v * 900, 3150 + v * 900, 0.1, 0.02 + v * 0.03); break; // the tin
        case 'crack': [3200, 4100, 5300].forEach((f, i) => tone('triangle', f, f * 0.8, 0.12, 0.05, sfxBus, i * 0.03)); noise(0.14, 6000, 3000, 0.1, 'highpass'); break;
        case 'shutter': noise(0.03, 3000, 2000, 0.25); noise(0.05, 1800, 900, 0.2, 'bandpass', 1, 0.09); break;
        case 'finish': [659, 784, 988, 1319].forEach((f, i) => tone('triangle', f, f, 0.35, 0.07, sfxBus, i * 0.09)); break;
        case 'crane': tone('sine', 1568, 1568, 0.25, 0.07); tone('sine', 2093, 2093, 0.35, 0.05, sfxBus, 0.08); break;
        case 'close': noise(0.2, 1800, 600, 0.12, 'bandpass', 1.5); break;
        case 'radio': noise(0.08, 2600, 1800, 0.05, 'bandpass', 3); tone('square', 1320, 1320, 0.05, 0.025, sfxBus, 0.06); tone('square', 990, 990, 0.06, 0.025, sfxBus, 0.13); break; // a two-note radio chirp
        case 'ui': tone('square', 1200, 1200, 0.03, 0.03); break;
        case 'uiback': tone('square', 700, 700, 0.04, 0.03); break;
        case 'chain': tone('triangle', 660 + Math.min(12, v) * 40, 660 + Math.min(12, v) * 40, 0.08, 0.04); break;
        default:
      }
    },
    dispose() { try { ctx && ctx.close(); } catch { /* closed */ } ctx = null; },
  };
}
