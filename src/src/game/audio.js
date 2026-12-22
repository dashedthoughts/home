// REDLINE audio · everything is synthesized with WebAudio (no files, no licensing).
// Created lazily on the first user gesture (browsers block audio before that).

const NOTE = (n) => 440 * Math.pow(2, (n - 69) / 12);

// A short original synth loop in A minor: bass on 8ths, a sparse arp on 16ths.
const BPM = 112;
const BASS = [45, 45, 57, 45, 43, 43, 55, 43, 41, 41, 53, 41, 43, 43, 55, 47];
const ARP = [69, 72, 76, 72, 67, 71, 74, 71, 65, 69, 72, 69, 67, 71, 74, 79];

export function createAudio() {
  let ac = null;
  let master, sfxBus, musicBus, noiseBuf, echoSend, inTunnel = false, E = null;
  let cfg = { sound: true, music: true, volume: 0.7 };
  let musicOn = false, nextNote = 0, step = 0, timer = 0;

  function init() {
    if (ac) return true;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    ac = new AC();
    master = ac.createGain();
    master.connect(ac.destination);
    const comp = ac.createDynamicsCompressor();
    comp.threshold.value = -14;
    comp.ratio.value = 4;
    comp.connect(master);
    sfxBus = ac.createGain();
    sfxBus.connect(comp);
    // tunnel echo: a short slap-back with feedback, opened only between the walls
    echoSend = ac.createGain();
    echoSend.gain.value = 0;
    const delay = ac.createDelay(0.5);
    delay.delayTime.value = 0.095;
    const fb = ac.createGain();
    fb.gain.value = 0.42;
    const tone = ac.createBiquadFilter();
    tone.type = 'lowpass';
    tone.frequency.value = 1800;
    sfxBus.connect(echoSend); echoSend.connect(delay); delay.connect(tone); tone.connect(fb); fb.connect(delay); tone.connect(comp);
    musicBus = ac.createGain();
    musicBus.gain.value = 0.32;
    musicBus.connect(comp);

    noiseBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    buildCar();
    apply();
    return true;
  }

  // the car: three oscillators through a soft clipper (the pitch is the revs, the edge is the load), and four loops of
  // noise shaped into tyre, wind, boost and wall. Everything is continuous, so nothing clicks or repeats
  function buildCar() {
    const G = (v, to) => { const g = ac.createGain(); g.gain.value = v; if (to) g.connect(to); return g; };
    const F = (type, f, q, to) => { const n = ac.createBiquadFilter(); n.type = type; n.frequency.value = f; n.Q.value = q; n.connect(to); return n; };
    E = {}; E.out = G(0, sfxBus); E.lp = F('lowpass', 500, 1.2, E.out);
    const clip = ac.createWaveShaper(), c = new Float32Array(257); for (let i = 0; i < 257; i++) c[i] = Math.tanh((i / 128 - 1) * 2.4); clip.curve = c; clip.connect(E.lp);
    E.mix = G(0.5, clip);
    E.osc = [['sawtooth', 1, 0.5, 0], ['square', 0.5, 0.42, 5], ['sawtooth', 1.5, 0.2, -7], ['triangle', 0.25, 0.5, 0]].map(([type, k, v, d]) => { const o = ac.createOscillator(); o.type = type; o.detune.value = d; o.connect(G(v, E.mix)); o.start(); return { o, k }; });
    const loop = (rate = 1) => { const n = ac.createBufferSource(); n.buffer = noiseBuf; n.loop = true; n.playbackRate.value = rate; n.start(); return n; };
    E.tyre = G(0, sfxBus); E.tyreF = F('bandpass', 1050, 7, E.tyre); E.tyreF2 = F('bandpass', 1580, 9, E.tyre); { const n = loop(); n.connect(E.tyreF); n.connect(E.tyreF2); }
    E.wind = G(0, sfxBus); E.windF = F('lowpass', 500, 0.4, E.wind); loop(0.7).connect(E.windF);
    E.jet = G(0, sfxBus); loop(1.3).connect(F('bandpass', 2300, 0.8, E.jet));
    E.wall = G(0, sfxBus); loop(0.9).connect(F('bandpass', 2900, 1.6, E.wall));
    E.siren = G(0, sfxBus); E.sirenO = ac.createOscillator(); E.sirenO.type = 'triangle'; E.sirenO.connect(E.siren); E.sirenO.start();
  }

  function apply() {
    if (!ac) return;
    master.gain.setTargetAtTime(cfg.sound ? cfg.volume * 1.6 : 0, ac.currentTime, 0.05);
    musicBus.gain.setTargetAtTime(cfg.music ? 0.32 : 0, ac.currentTime, 0.1);
  }

  function env(g, t, a, peak, dcy) {
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + a);
    g.gain.exponentialRampToValueAtTime(0.0001, t + a + dcy);
  }

  function tone(type, f0, f1, dur, peak = 0.25, when = 0, bus = sfxBus) {
    const t = ac.currentTime + when;
    const o = ac.createOscillator();
    const g = ac.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f0, t);
    if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    env(g, t, 0.005, peak, dur);
    o.connect(g);
    g.connect(bus);
    o.start(t);
    o.stop(t + dur + 0.05);
  }

  function noise(dur, peak, f0, f1, type = 'bandpass', when = 0) {
    const t = ac.currentTime + when;
    const s = ac.createBufferSource();
    s.buffer = noiseBuf;
    const f = ac.createBiquadFilter();
    f.type = type;
    f.frequency.setValueAtTime(f0, t);
    f.frequency.exponentialRampToValueAtTime(Math.max(40, f1), t + dur);
    f.Q.value = 1.2;
    const g = ac.createGain();
    env(g, t, 0.01, peak, dur);
    s.connect(f);
    f.connect(g);
    g.connect(sfxBus);
    s.start(t, Math.random() * 0.5);
    s.stop(t + dur + 0.05);
  }

  // ---- music scheduler (lookahead) ----
  function schedule() {
    if (!musicOn || !ac) return;
    const spb = 60 / BPM / 4; // 16th note
    while (nextNote < ac.currentTime + 0.15) {
      const i = step % 16;
      const bar = Math.floor(step / 16) % 4;
      if (i % 2 === 0) {
        const n = BASS[(bar * 4 + i / 2) % 16];
        const o = ac.createOscillator();
        const f = ac.createBiquadFilter();
        const g = ac.createGain();
        o.type = 'sawtooth';
        o.frequency.value = NOTE(n - 12);
        f.type = 'lowpass';
        f.frequency.setValueAtTime(900, nextNote);
        f.frequency.exponentialRampToValueAtTime(160, nextNote + spb * 1.8);
        env(g, nextNote, 0.005, 0.35, spb * 1.8);
        o.connect(f); f.connect(g); g.connect(musicBus);
        o.start(nextNote); o.stop(nextNote + spb * 2);
      }
      if (i % 4 === 0) {
        // kick
        const o = ac.createOscillator();
        const g = ac.createGain();
        o.frequency.setValueAtTime(140, nextNote);
        o.frequency.exponentialRampToValueAtTime(42, nextNote + 0.12);
        env(g, nextNote, 0.002, 0.6, 0.16);
        o.connect(g); g.connect(musicBus);
        o.start(nextNote); o.stop(nextNote + 0.2);
      }
      if (i === 4 || i === 12) {
        // snare: noise burst
        const s = ac.createBufferSource();
        s.buffer = noiseBuf;
        const f = ac.createBiquadFilter();
        f.type = 'highpass';
        f.frequency.value = 1800;
        const g = ac.createGain();
        env(g, nextNote, 0.002, 0.22, 0.12);
        s.connect(f); f.connect(g); g.connect(musicBus);
        s.start(nextNote, Math.random() * 0.5); s.stop(nextNote + 0.15);
      }
      if (bar >= 2 || i % 2 === 1) {
        const o = ac.createOscillator();
        const g = ac.createGain();
        o.type = 'square';
        o.frequency.value = NOTE(ARP[(i + bar * 3) % 16]);
        env(g, nextNote, 0.003, 0.05, spb * 0.9);
        o.connect(g); g.connect(musicBus);
        o.start(nextNote); o.stop(nextNote + spb);
      }
      nextNote += spb;
      step++;
    }
  }

  return {
    unlock() {
      if (!init()) return;
      if (ac.state === 'suspended') ac.resume();
    },
    configure(c) {
      cfg = { ...cfg, ...c };
      apply();
    },
    musicStart() {
      if (!ac || musicOn) return;
      musicOn = true;
      nextNote = ac.currentTime + 0.05;
      step = 0;
      timer = setInterval(schedule, 40);
    },
    musicStop() {
      musicOn = false;
      clearInterval(timer);
    },
    tunnel(on) {
      if (!ac || on === inTunnel) return;
      inTunnel = on;
      echoSend.gain.setTargetAtTime(on ? 0.5 : 0, ac.currentTime, 0.12);
    },
    /** every frame: revs 0..1, load 0..1, speed m/s, slide 0..1, and what else is going on */
    drive(d) {
      if (!ac || !E) return;
      const t = ac.currentTime, set = (p, v, k = 0.04) => p.setTargetAtTime(v, t, k);
      const f = (d.bike ? 78 : 44) + d.rpm * (d.bike ? 330 : 205);
      for (const { o, k } of E.osc) set(o.frequency, f * k, 0.022);
      set(E.lp.frequency, 260 + d.rpm * 900 + d.load * 1900 + (d.boost ? 900 : 0));
      set(E.out.gain, (0.045 + 0.05 * d.load + 0.03 * d.rpm) * (d.shift ? 0.45 : 1), 0.03);
      set(E.tyre.gain, Math.min(0.2, d.slide * 0.26)); set(E.tyreF.frequency, 900 + d.V * 5 + d.slide * 160); 
      set(E.wind.gain, Math.min(0.17, (d.V / 80) ** 2 * 0.15), 0.1); set(E.windF.frequency, 300 + d.V * 16, 0.1);
      set(E.jet.gain, d.boost ? 0.085 : 0, 0.06); set(E.wall.gain, d.wall ? 0.13 : 0, 0.03);
      set(E.siren.gain, d.siren * 0.075, 0.1); set(E.sirenO.frequency, 760 + 330 * Math.sin(t * 2.6 * Math.PI * 0.5), 0.03);
    },
    quiet() { if (!ac || !E) return; for (const k of ['out', 'tyre', 'wind', 'jet', 'wall', 'siren']) E[k].gain.setTargetAtTime(0, ac.currentTime, 0.12); },
    sfx(name, p = 0) {
      if (!ac || !cfg.sound) return;
      switch (name) {
        case 'file':
          [0, 4, 7, 12].forEach((s, i) => tone('square', 523 * Math.pow(2, s / 12), 523 * Math.pow(2, s / 12), 0.14, 0.09, i * 0.07));
          break;
        case 'nearmiss':
          noise(0.35, 0.3, 300, 3200, 'bandpass');
          break;
        case 'slip':
          tone('sawtooth', 220, 880, 0.5, 0.08);
          noise(0.5, 0.15, 800, 5000, 'highpass');
          break;
        case 'hit':
          tone('sine', 140, 38, 0.35, 0.6);
          noise(0.3, 0.45, 2400, 200, 'lowpass');
          break;
        case 'crash': { // weight scales with the hit: a thud, a crunch of noise, and glass on the big ones
          const k = Math.max(0.25, Math.min(1, p || 0.5));
          tone('sine', 150, 34, 0.3 + 0.25 * k, 0.45 + 0.3 * k);
          noise(0.25 + 0.3 * k, 0.3 + 0.3 * k, 2600, 180, 'lowpass');
          if (k > 0.55) { noise(0.35, 0.16, 5200, 7600, 'highpass', 0.06); tone('square', 90, 40, 0.18, 0.2, 0.03); }
          break;
        }
        case 'scrape':
          noise(0.12, 0.12, 3500, 2500, 'bandpass');
          break;
        case 'glitch':
          for (let i = 0; i < 6; i++) tone('square', 200 + Math.random() * 1600, 80 + Math.random() * 400, 0.06, 0.08, i * 0.05);
          break;
        case 'count':
          tone('square', 440, 440, 0.12, 0.12);
          break;
        case 'go':
          tone('square', 880, 880, 0.3, 0.14);
          break;
        case 'over':
          tone('sawtooth', 330, 55, 1.1, 0.2);
          break;
        case 'shift':
          noise(0.07, 0.12, 900, 300, 'lowpass'); tone('square', 120, 60, 0.06, 0.09);
          break;
        case 'pop':
          noise(0.05, 0.14, 500, 160, 'lowpass'); noise(0.04, 0.1, 700, 200, 'lowpass', 0.07);
          break;
        case 'split':
          tone('triangle', 880, 880, 0.08, 0.1); tone('triangle', 1175, 1175, 0.12, 0.1, 0.08);
          break;
        case 'win':
          [0, 4, 7, 12, 16].forEach((n, i) => tone('triangle', 392 * 2 ** (n / 12), 392 * 2 ** (n / 12), 0.5, 0.1, i * 0.11));
          break;
        case 'wood':
          noise(0.18, 0.4, 1400, 260, 'lowpass'); tone('square', 210, 90, 0.09, 0.14); noise(0.12, 0.2, 2600, 700, 'bandpass', 0.05);
          break;
        case 'ui':
          tone('triangle', 1200, 1200, 0.04, 0.06);
          break;
        default:
      }
    },
    suspend() {
      if (ac && ac.state === 'running') ac.suspend();
    },
    resume() {
      if (ac && ac.state === 'suspended') ac.resume();
    },
    destroy() {
      musicOn = false;
      clearInterval(timer);
      if (ac) ac.close();
      ac = null;
    },
  };
}
