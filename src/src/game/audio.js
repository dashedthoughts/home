// REDLINE audio · everything is synthesized with WebAudio (no files, no licensing).
// Created lazily on the first user gesture (browsers block audio before that).

import { createMusic, TRACKS } from './music.js';
import { VOICES, STEPS, LAPS, cycleHz, pulses, cracks } from './voices.js';
import { MOTORS, motorFor } from './motor/specs.js';
import { isPhone } from './config.js';
import { wind, roar } from './render/lens.js';
import { createTones } from './light-audio.js';
import { waking } from './motor/growl.js';
/* global __REDLINE_MOTOR__ */ // the engine's own file beside this one, named by the build (tools/workers.mjs)
const BY = { lamp: [0.36, 1150, 520, 1.2, 5], car: [0.8, 760, 300, 3.4, 13], mouth: [0.5, 260, 120, 3, 18], joint: [0.42, 170, 90, 0.5, 2.5] }; // how loud at most, what it sounds like coming and going (Hz), and metres of it before and after
const LOUD = 0.24, FEW = 2; // the model beside the music and everything else, and how many of the others are heard at once

export function createAudio() {
  let ac = null;
  let woken = null; let master, sfxBus, ride /* hum, wind, road and whoever is near: what light-audio.js makes holes in */, hole, musicBus, noiseBuf, echoSend, inTunnel = false, E = null, crashAt = -9, crashK = 0;
  let cfg = { sound: true, music: true, volume: 0.7 }, tones = null, clean = false /* the world of light: none of the sounds of the ordinary game */;
  let mu = null, musicOn = false, timer = 0, want = 0, muffled = 0, feelV = 0.4, feelN = false; const heard = new Set();
  const told = () => heard.forEach((f) => f());

  function init() {
    if (ac) return true;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    ac = new AC(); ac.onstatechange = told;
    master = ac.createGain();
    // the last thing before the speakers: untouched up to two thirds, then it bends and stays a decibel and a half below the top (0.841). No crash can crackle in a small speaker
    const soft = ac.createWaveShaper(), sc = new Float32Array(2049); for (let i = 0; i < 2049; i++) { const x = (i / 1024 - 1) * 4, a = Math.abs(x); sc[i] = Math.sign(x) * (a < 0.66 ? a : 0.66 + 0.181 * Math.tanh((a - 0.66) / 0.181)); } soft.curve = sc;
    const quarter = ac.createGain(); quarter.gain.value = 0.25; master.connect(quarter); quarter.connect(soft); soft.connect(ac.destination);
    const comp = ac.createDynamicsCompressor();
    comp.threshold.value = -14;
    comp.ratio.value = 4;
    comp.connect(master);
    sfxBus = ac.createGain();
    sfxBus.connect(comp); ride = ac.createGain(); ride.connect(sfxBus);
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
    sfxBus.connect(echoSend); { const near = ac.createDelay(0.1), back = ac.createGain(); near.delayTime.value = 0.037; back.gain.value = -0.45; echoSend.connect(near); near.connect(back); back.connect(near); near.connect(tone); } /* the near wall, before the far one: two of them blur, one alone only beats */ echoSend.connect(delay); delay.connect(tone); tone.connect(fb); fb.connect(delay); tone.connect(comp);
    musicBus = ac.createGain();
    musicBus.gain.value = 0.42;
    hole = ac.createGain(); hole.connect(master); musicBus.connect(hole); // it has its own compressor

    noiseBuf = ac.createBuffer(1, ac.sampleRate * 3, ac.sampleRate); // three seconds: one was short enough to hear it come round again
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    buildCar(); hire();
    apply();
    return true;
  }

  // the car: two loops of its engine (voices.js), foot down and foot off, played as fast as the crank turns and mixed by the pedal; a soft clipper that bites with the
  // load; two pipes that do not move; and over it a turbo and a motor or a gear train. Then tyre, wind, boost and wall out of noise. Everything is continuous, so nothing clicks
  function buildCar() {
    const G = (v, to) => { const g = ac.createGain(); g.gain.value = v; if (to) g.connect(to); return g; };
    const F = (type, f, q, to) => { const n = ac.createBiquadFilter(); n.type = type; n.frequency.value = f; n.Q.value = q; n.connect(to); return n; };
    E = { spool: 0, load: 0, was: 0, lifted: 0, shift: false, at: -9, due: 0 }; E.out = G(0, ride); E.lp = F('lowpass', 500, 0.8, E.out); const pipe = F('peaking', 400, 1, E.lp); E.pipe = [pipe, F('peaking', 400, 1, pipe)];
    const clip = ac.createWaveShaper(), c = new Float32Array(513); for (let i = 0; i < 513; i++) c[i] = Math.tanh((i / 256 - 1) * 2.4 + 0.12) - Math.tanh(0.12); clip.curve = c; clip.connect(E.pipe[1]); // a little lopsided, as a pipe is: it adds the even harmonics too
    E.mix = G(0.5, clip);
    // no engine holds its revs to the hair: a slow, small, aimless wander, much of it at rest and little at the top. Without it a steady pull is an organ note
    E.hunt = G(0.004); { const n = ac.createBufferSource(); n.buffer = noiseBuf; n.loop = true; n.playbackRate.value = 26 / ac.sampleRate; n.connect(E.hunt); n.start(); }
    const sing = (type) => { const o = ac.createOscillator(), g = G(0, ride); o.type = type; o.connect(g); o.start(); return { o, g }; }; E.turbo = sing('sine'); E.whine = sing('triangle');
    const loop = (rate = 1) => { const n = ac.createBufferSource(); n.buffer = noiseBuf; n.loop = true; n.playbackRate.value = rate; n.start(0, Math.random() * 2); return n; };
    E.pops = G(0, ride); { const b = ac.createBuffer(1, ac.sampleRate * 4, ac.sampleRate); b.getChannelData(0).set(cracks(ac.sampleRate)); const n = ac.createBufferSource(); n.buffer = b; n.loop = true; n.connect(E.pops); n.start(); E.popN = n; }
    E.tyre = G(0, ride); E.tyreF = F('bandpass', 1050, 9, E.tyre); E.tyreF2 = F('bandpass', 1580, 9, E.tyre); { const n = loop(); n.connect(E.tyreF); n.connect(E.tyreF2); }
    E.wind = G(0, ride); E.windF = F('lowpass', 500, 0.4, E.wind); loop(0.7).connect(E.windF);
    E.roar = G(0, ride); E.roarF = F('lowpass', 300, 0.5, E.roar); E.roarH = F('bandpass', 900, 0.6, G(0.35, E.roar)); { const n = loop(0.8); n.connect(E.roarF); n.connect(E.roarH); } // the tyres on the road: a low drone, and the hiss of the tread over it
    const pan = () => { const p = ac.createStereoPanner?.(); if (p) p.connect(ride); return p; }; { const p = pan(); E.hush = G(0, p || ride); E.hushP = p; E.hushF = F('bandpass', 800, 0.5, E.hush); loop(0.9).connect(E.hushF); } // your own noise, back from the wall beside you
    E.by = [0.7, 0.85, 1, 1.15].map((rate) => { const p = pan(), g = G(0, p || ride), f = F('bandpass', 700, 0.7, g); loop(rate).connect(f); return { p, g, f, till: 0 }; }); // four for whatever goes by, one after another: nothing is made while you drive
    E.jet = G(0, ride); { const n = loop(1.3); n.connect(F('bandpass', 2300, 0.8, E.jet)); n.connect(F('lowpass', 210, 0.7, G(1.6, E.jet))); }
    E.wall = G(0, ride); E.wallF = F('bandpass', 2900, 1.6, E.wall); E.wallL = F('bandpass', 420, 2.2, E.wall); { const n = loop(0.9); n.connect(E.wallF); n.connect(E.wallL); }
  }
  // ---- the engine proper is a model on the audio thread (motor/). The loops below are what is left where that cannot run
  // way: 'wait' = its file is on the way, 'live' = it runs, 'loops' = it will not
  let way = 'loops', live = null, others = [], asked = 0;
  function hire() {
    const f = typeof __REDLINE_MOTOR__ === 'string' ? __REDLINE_MOTOR__ : './motor/motor.worklet.js', mine = ac, no = () => { if (ac === mine && way !== 'live') { way = 'loops'; later(warm); } };
    if (!ac.audioWorklet || typeof AudioWorkletNode !== 'function') { later(warm); return; } way = 'wait'; asked = ac.currentTime;
    let light = false; try { light = isPhone(); } catch { /* no window to ask */ }
    try {
      ac.audioWorklet.addModule(new URL(f, import.meta.url)).then(() => {
        if (ac !== mine) return; const n = new AudioWorkletNode(ac, 'redline-motor', { numberOfInputs: 0, numberOfOutputs: 2, outputChannelCount: [1, 1], processorOptions: { light } }), out = ac.createGain(), back = ac.createGain(), seat = ac.createGain();
        out.gain.value = LOUD; back.gain.value = 1; seat.gain.value = 0; n.connect(back, 0); n.connect(seat, 1); back.connect(out); seat.connect(out); out.connect(ride); live = { n, out, back, seat, id: '', sent: {}, on: false, light, every: 1 / 60 };
        n.onprocessorerror = () => { if (!live || live.n !== n) return; out.disconnect(); live = null; way = 'loops'; for (const o of others) { o.n.port.postMessage({ end: 1 }); o.g.disconnect(); } others = []; later(warm); }; way = 'live'; if (E.run) unseat();
      }).catch(no);
    } catch { no(); }
  }
  const unseat = () => { const t = ac.currentTime; for (const { n, g } of E.run) { g.gain.setTargetAtTime(0, t, 0.02); n.stop(t + 0.15); } E.run = null; E.id = ''; for (const g of [E.out, E.pops, E.turbo.g, E.whine.g]) { g.gain.cancelScheduledValues(t); g.gain.setTargetAtTime(0, t, 0.02); g.gain.last = 0; } };
  /** a machine without cylinders (its box is a 'snap') that nobody has written a sheet for has no engine to work out: it keeps its loops */
  const burns = (id) => !!MOTORS[id] || VOICES[id].box !== 'snap', rest = () => { live.on = false; live.sent.on = 0; live.n.port.postMessage({ on: 0 }); };
  const near = (a, b) => a === b || (typeof a === 'number' && typeof b === 'number' && Math.abs(a - b) <= Math.abs(a) * 0.002);
  /** one message a picture, and only what has changed. Standing still there is none. every = how far apart the pictures are, so that the revs glide from one to the next */
  const beat = (o, t) => { const d = t - (o.at ?? t); o.at = t; if (d > 0 && d < 1) o.every += (d - o.every) * 0.2; return o.every; };
  function tell(node, sent, x, every) { let m = null; for (const k in x) if (!near(x[k], sent[k])) { sent[k] = x[k]; (m ||= {})[k] = x[k]; } if (m) { m.every = every; node.port.postMessage(m); } return !!m; }
  function run(d, id, set) {
    const s = live.sent; if (live.id !== id) { live.id = id; live.n.port.postMessage({ id, spec: MOTORS[id] ? undefined : motorFor(id, VOICES[id]) }); } if (!live.on) { live.on = true; s.on = 0; }
    tell(live.n, s, { on: 1, rpm: d.rpm, load: Math.min(1, d.foot ?? d.load), V: d.V, spool: d.spool ?? -1, gear: d.gear || 1, limit: d.limit ? 1 : 0, deep: d.deep || 0, boost: d.boost ? 1 : 0, brake: d.brake > 0.2 ? 1 : 0 }, beat(live, ac.currentTime));
    const hum = d.hum ?? 1, roof = d.seat ? (d.open ? 0.3 : 0) : hum; set(live.back.gain, roof, 0.03); set(live.seat.gain, d.seat ? (d.open ? 0.85 : 1) * hum : 0, 0.03);
  }

  // the loops are made one at a time while nothing is going on, from the first touch in the garage on, and kept: at the lights they are there
  const loops = new Map(), later = (f) => (window.requestIdleCallback ? window.requestIdleCallback(f, { timeout: 600 }) : setTimeout(f, 60));
  function loopOf(id, soft) { const k = id + soft; if (!loops.has(k)) { const b = ac.createBuffer(1, STEPS * LAPS, ac.sampleRate); b.getChannelData(0).set(pulses(VOICES[id], soft)); loops.set(k, b); } return loops.get(k); }
  function warm() { if (!ac || way !== 'loops') return; if (ac.currentTime - E.at < 2) { setTimeout(warm, 4000); return; } /* never while you drive */ for (const id in VOICES) for (const soft of [false, true]) if (!loops.has(id + soft)) { loopOf(id, soft); later(warm); return; } }
  // another car: its two loops take the place of the old ones, which fade out first
  function seat(id) {
    const v = VOICES[id], t = ac.currentTime;
    for (const { n, g } of E.run || []) { g.gain.setTargetAtTime(0, t, 0.01); n.stop(t + 0.08); }
    E.run = [false, true].map((soft) => { const n = ac.createBufferSource(), g = ac.createGain(); n.buffer = loopOf(id, soft); n.loop = true; g.gain.value = 0; n.connect(g); g.connect(E.mix); E.hunt.connect(n.playbackRate); n.playbackRate.value = (cycleHz(v, 0.15) * STEPS) / ac.sampleRate; n.start(t); return { n, g }; });
    v.pipe.forEach(([f, q, db], i) => { const p = E.pipe[i]; p.frequency.setTargetAtTime(f, t, 0.01); p.Q.setTargetAtTime(q, t, 0.01); p.gain.setTargetAtTime(db, t, 0.01); });
    E.popN.playbackRate.setTargetAtTime(v.box === 'quick' ? 1.5 : id === 'wedge' ? 0.8 : 1, t, 0.01); E.v = v; E.id = id; E.spool = 0;
  }
  // the foot comes off, and stays off for a moment: at the green light the pedal is read from nought again, and that is no lift
  const lift = (v, rpm, t) => { E.due = t; };
  /** the pipe goes off for a second, and a turbo breathes out */
  function letGo(v, rpm, t) {
    if (t - E.lifted < 0.5) return; E.lifted = t; const g = E.pops.gain, k = 0.5 * v.crackle * Math.max(0, rpm - 0.4) / 0.6; g.cancelScheduledValues(t); if (k > 0.004) { g.setTargetAtTime(k, t + 0.05, 0.02); g.setTargetAtTime(0, t + 0.45, 0.32); }
    breathe(v);
  }
  function breathe(v, half = 1) { const k = E.spool * half; if (!v.dump || E.spool < 0.45) return; E.spool = 0.1; if (v.dump === 1) noise(0.24, 0.11 * k, 5200, 1500, 'bandpass', 0.02); else for (let i = 0; i < 6; i++) noise(0.035, 0.2 * k * (1 - i * 0.13), 3000 - i * 260, 1300, 'bandpass', 0.02 + i * (0.036 + i * 0.0025)); }

  function apply() {
    if (!ac) return;
    master.gain.setTargetAtTime(cfg.sound ? cfg.volume * 1.6 : 0, ac.currentTime, 0.05);
    musicBus.gain.setTargetAtTime(cfg.music ? 0.42 : 0, ac.currentTime, 0.1);
  }

  function env(g, t, a, peak, dcy) {
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + a);
    g.gain.exponentialRampToValueAtTime(0.0001, t + a + dcy);
  }

  function tone(type, f0, f1, dur, peak = 0.25, when = 0, bus = sfxBus, rise = 0.005) {
    const t = ac.currentTime + when;
    const o = ac.createOscillator();
    const g = ac.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f0, t);
    if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    env(g, t, rise, peak, dur);
    o.connect(g);
    g.connect(bus);
    o.start(t);
    o.stop(t + rise + dur + 0.045);
  }

  /** a machine of the race of light waking up: one short piece worked out once (motor/growl.js), played a little faster or slower for each of them */
  const wake = () => { if (ac && !woken) { const x = waking(ac.sampleRate, MOTORS.light); woken = ac.createBuffer(1, x.length, ac.sampleRate); woken.getChannelData(0).set(x); } return woken; };
  function growl(rate, peak, when = 0, bus = sfxBus) { const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = wake(); s.playbackRate.value = rate; g.gain.value = peak; s.connect(g); g.connect(bus); s.start(ac.currentTime + when); }
  function noise(dur, peak, f0, f1, type = 'bandpass', when = 0, bus = sfxBus, rise = 0.01, sharp = 1.2) {
    const t = ac.currentTime + when;
    const s = ac.createBufferSource();
    s.buffer = noiseBuf;
    const f = ac.createBiquadFilter();
    f.type = type;
    f.frequency.setValueAtTime(f0, t);
    f.frequency.exponentialRampToValueAtTime(Math.max(40, f1), t + dur);
    f.Q.value = sharp;
    const g = ac.createGain();
    env(g, t, rise, peak, dur);
    s.connect(f);
    f.connect(g);
    g.connect(bus);
    s.start(t, Math.random() * 0.5);
    s.stop(t + rise + dur + 0.04);
  }

  // a change of gear, by the kind of box: two clutches crack once, straight teeth bang, a gate clacks twice, a quickshifter ticks
  function change(box) {
    if (box === 'dog') { noise(0.05, 0.2, 2600, 500, 'bandpass'); tone('triangle', 230, 70, 0.07, 0.15); tone('triangle', 1240, 1180, 0.05, 0.03); }
    else if (box === 'gate') { noise(0.035, 0.1, 2300, 1200, 'bandpass'); noise(0.04, 0.13, 1500, 500, 'bandpass', 0.11); tone('triangle', 150, 62, 0.07, 0.12, 0.11); }
    else if (box === 'quick') { noise(0.03, 0.13, 3400, 1300, 'bandpass'); tone('triangle', 300, 130, 0.035, 0.07); }
    else { noise(0.06, 0.15, 1500, 260, 'lowpass'); tone('triangle', 135, 56, 0.08, 0.13); }
  }

  // ---- the radio: music.js writes a quarter of a second ahead; this keeps it fed
  function pumpMusic() { if (musicOn && mu && ac.state === 'running' && mu.run(ac.currentTime + 0.28)) { want = mu.index(); told(); } }
  function play(i, bar = 0) { want = ((i % TRACKS.length) + TRACKS.length) % TRACKS.length; if (musicOn && mu) mu.start(want, bar); told(); }
  // nobody wants a radio playing in a tab they cannot see
  let hid = false; document.addEventListener('visibilitychange', () => { if (!ac) return; if (document.hidden) { if (ac.state === 'running') { hid = true; ac.suspend(); } } else if (hid) { hid = false; ac.resume(); } });

  return {
    unlock() {
      if (!init()) return;
      if (ac.state === 'suspended') ac.resume();
    },
    configure(c) {
      cfg = { ...cfg, ...c };
      apply();
    },
    /** for the police sounds: the context, where effects go, and a second of noise. Null until the page is allowed to make sound */
    bus: () => (ac && ac.state === 'running' && cfg.sound ? { ac, out: sfxBus, noise: noiseBuf } : null),
    musicStart() { if (!ac || musicOn) return; mu ||= createMusic(ac, musicBus); musicOn = true; mu.start(want); mu.feel(feelV, feelN, muffled); clearInterval(timer); timer = setInterval(pumpMusic, 60); pumpMusic(); told(); },
    musicStop() { if (!musicOn) return; musicOn = false; clearInterval(timer); mu?.stop(); told(); },
    /** the radio, for the panel and the dashboard */
    radio: {
      tracks: TRACKS.map(({ id, name, mood, bpm }) => ({ id, name, mood, bpm })), index: () => want, playing: () => musicOn && !!ac && ac.state === 'running', progress: () => (musicOn && mu ? mu.progress() : 0),
      next: () => play(want + 1), prev: () => play(want - 1), set: (id) => { const i = TRACKS.findIndex((t) => t.id === id); if (i >= 0 && i !== want) play(i); },
      levels(out) { if (musicOn && mu) return mu.levels(out); out.fill(0); return out; }, on(f) { heard.add(f); return () => heard.delete(f); },
    },
    /** how the drive feels to the music: speed 0..1, nitrous, and whether it should sound far off (paused) */
    feel(v, nos, paused) { feelV = v; feelN = nos; muffled = paused ? 2 : inTunnel ? 1 : 0; mu?.feel(v, nos, muffled); },
    tunnel(on) {
      if (!ac || on === inTunnel) return;
      inTunnel = on;
      echoSend.gain.setTargetAtTime(on ? 0.4 : 0, ac.currentTime, 0.12);
    },
    /** every frame: revs 0..1, load 0..1, speed m/s, slide 0..1, which car (voices.js), and what else is going on */
    drive(d) {
      if (!ac || !E) return;
      const t = ac.currentTime, set = (p, v, k = 0.04) => { if (Math.abs(v - (p.last ?? 1e9)) <= Math.abs(v) * 0.002) return; p.last = v; p.setTargetAtTime(v, t, k); }; // told only what has changed: a still engine costs nothing
      { const r = d.ride ?? 1, k = r < (ride.gain.last ?? 1) ? 0.02 : 0.08; set(ride.gain, r, k); set(hole.gain, 0.15 + 0.85 * r, k); }
      const id = VOICES[d.voice] ? d.voice : d.bike ? 'bike' : 'wedge'; const model = way === 'live' && burns(id), wait = way === 'wait' && t - asked < 4 && burns(id); if (wait && t - asked > 2 && E.soon !== id) { E.soon = id; for (const soft of [false, true]) later(() => ac && loopOf(id, soft)); } /* a slow line: the loops are ready when the wait is over */ if (model) { if (E.run) unseat(); if (cfg.sound) run(d, id, set); else if (live.on) rest(); } else if (!wait) { if (live?.on) rest(); if (E.id !== id) seat(id); } const v = E.v, dt = Math.min(0.1, t - E.at), cut = d.shift && d.load > 0.3; E.at = t;
      if (!model && !wait) { const load = cut ? 0 : Math.min(1, d.load + (d.boost ? 0.15 : 0)), hz = cycleHz(v, d.rpm) * (1 - 0.42 * (d.deep || 0)); /* in slow time everything drops */ for (const { n } of E.run) set(n.playbackRate, (hz * STEPS) / ac.sampleRate, 0.018);
      set(E.run[0].g.gain, Math.sqrt(load), cut ? 0.008 : 0.03); set(E.run[1].g.gain, Math.sqrt(1 - load) * 0.8, cut ? 0.008 : 0.03); set(E.mix.gain, 0.42 + 0.5 * load);
      set(E.lp.frequency, v.open[0] + d.rpm * v.open[1] + load * v.open[2] + (d.boost ? 900 : 0));
      set(E.out.gain, v.gain * (0.08 + 0.022 * d.load + 0.015 * d.rpm + (d.boost ? 0.012 : 0)) * (cut ? 0.62 : 1), cut ? 0.012 : 0.03);
      if (d.load < 0.15 && E.was > 0.5) lift(v, d.rpm, t); else if (d.load > 0.5 && E.was <= 0.5) { E.pops.gain.cancelScheduledValues(t); E.pops.gain.setTargetAtTime(0, t, 0.03); } if (d.load < 0.15 || d.load > 0.5) E.was = d.load;
      if (E.due && t - E.due > 0.03) { E.due = 0; if (d.load < 0.15) letGo(v, d.rpm, t); } if (cut && !E.shift && v.box !== 'snap') breathe(v, 0.5); E.shift = d.shift;
      if (v.turbo) { const to = d.load * Math.max(0, Math.min(1, (d.rpm - 0.2) / 0.4)); E.spool += (to - E.spool) * (1 - Math.exp(-dt / (to > E.spool ? 0.4 : 0.16))); set(E.turbo.o.frequency, v.turbo[0] + v.turbo[1] * E.spool * (0.55 + 0.45 * d.rpm), 0.05); set(E.turbo.g.gain, 0.005 * v.turbo[2] * E.spool ** 2); } else set(E.turbo.g.gain, 0);
      if (v.whine) { const [k, lv, by] = v.whine; set(E.whine.o.frequency, by === 'road' ? 40 + k * (d.V < 75 ? d.V : 75 + (d.V - 75) * 0.55) /* a gear train at 400 km/h would be a dog whistle: past 270 it climbs half as fast */ : hz * 2 * k, 0.03); set(E.whine.g.gain, 0.012 * lv * (0.25 + 0.75 * d.load) * Math.min(1, by === 'road' ? d.V / 25 : d.rpm * 1.4)); } else set(E.whine.g.gain, 0); }
      set(E.tyre.gain, Math.min(0.2, d.slide * 0.26)); if (d.slide) { const f = (820 + d.V * 5 + d.slide * 170) * (1 + 0.05 * Math.sin(t * 9.1) + 0.035 * Math.sin(t * 23.7)); set(E.tyreF.frequency, f, 0.03); set(E.tyreF2.frequency, f * 1.52, 0.03); } // rubber catches and lets go: the cry wanders, and its overtone goes with it
      const air = d.open || 0; // no roof: the wind is there from a brisk walk on, and it tears at the top of the screen
      if (!(E.beat = ((E.beat || 0) + 1) % 5)) { // air and road change slowly: every fifth picture is enough for them, and each glides to the next
        set(E.wind.gain, (d.air ?? 1) * Math.min(0.3 + 0.1 * air, wind(d.V) * (d.roof ? 1.25 : 1) + air * (d.V / 80) ** 1.35 * 0.17 * (1 + 0.16 * Math.sin(t * 5.3) * Math.sin(t * 1.9))), 0.1); set(E.windF.frequency, 300 + d.V * (16 + 11 * air), 0.1);
        const wet = d.wet || 0, tone = d.tone || 1; set(E.roar.gain, (d.air ?? 1) * Math.min(0.2, roar(d.V, d.loud ?? 1)) * (d.seat ? 1.15 : 1), 0.06); set(E.roarF.frequency, (150 + d.V * 3.4) * tone, 0.08); set(E.roarH.frequency, (620 + d.V * 9) * tone * (1 + 0.9 * wet), 0.08); set(E.hush.gain, 0.11 * (d.hush || 0), 0.05); set(E.hushF.frequency, 520 + d.V * 7, 0.08); if (E.hushP) set(E.hushP.pan, d.side || 0, 0.08); }
      set(E.jet.gain, d.boost ? (clean ? 0.014 : 0.125) : 0, 0.05); { const k = d.rub || 0, stone = d.mat === 'stone', car = d.mat === 'car'; set(E.wall.gain, k ? (0.05 + 0.15 * k) * (0.75 + 0.5 * Math.random()) : 0, 0.02); if (k) { set(E.wallF.frequency, (stone ? 1500 : car ? 2100 : 2700) + 1300 * k + 500 * Math.random(), 0.03); set(E.wallL.frequency, (stone ? 260 : 420) + 260 * k, 0.05); } } // a rub is never steady
    },
    /** something has just gone by (passing.js). what: 'lamp', 'car', 'mouth' of a tunnel, 'joint' in the road. side -1..1, k = how loud, v = how fast, m/s: the faster, the shorter */
    by(what, side, k, v) {
      if (!ac || !E || !cfg.sound || k < 0.02) return; const t = ac.currentTime; let q = E.by[0]; for (const w of E.by) if (w.till < q.till) q = w; if (q.till > t && what === 'joint') return;
      const [top, f0, f1, near, long] = BY[what], up = Math.max(0.012, Math.min(0.09, near / v)), down = Math.max(0.05, Math.min(0.4, long / v)), g = q.g.gain, f = q.f.frequency; q.till = t + up + down * 2; q.p?.pan.setTargetAtTime(side * 0.8, t, 0.004);
      f.cancelScheduledValues(t); f.setTargetAtTime(f0 * (0.8 + v / 200), t, 0.004); f.setTargetAtTime(f1 * (0.8 + v / 200), t + up * 0.7, down * 0.4); g.cancelScheduledValues(t); g.setTargetAtTime(top * k, t, up * 0.5); g.setTargetAtTime(0, t + up, down * 0.45);
    },
    quiet() { if (!ac || !E) return; hole.gain.setTargetAtTime(1, ac.currentTime, 0.1); hole.gain.last = 1; for (const g of [E.out, E.tyre, E.wind, E.roar, E.hush, E.jet, E.wall, E.pops, E.turbo.g, E.whine.g, ...E.by.map((q) => q.g)]) { g.gain.cancelScheduledValues(ac.currentTime); g.gain.setTargetAtTime(0, ac.currentTime, 0.12); g.gain.last = 0; } E.was = 0; if (live?.on) { live.on = false; live.n.port.postMessage({ quiet: 0.1 }); } this.others([]); },
    /** a change of gear: { up, grade, was, now = revs before and after, cut, usual = seconds without drive, load }, and how fast time runs */
    shift(e, pace = 1, tick = false) { if (live?.on) { live.n.port.postMessage({ shift: { up: e.up, was: e.was, now: e.now, cut: e.cut, usual: e.usual, load: e.load, pace } }); if (tick && cfg.sound && !clean) tone('triangle', 1568, 1568, 0.07, 0.07, 0.02); } else if (way !== 'live' || E.run) this.sfx(e.up ? (tick ? 'perfect' : 'shift') : 'pop'); },
    /** whoever is driving near you, nearest first: { key, voice, rpm, load, V, dist, side, tail }. Two of them are heard, with the way through the air (motor/other.js) */
    others(list) {
      if (!live) return; const t = ac.currentTime, few = !cfg.sound ? 0 : live.light ? 1 : FEW; list = list.filter((q) => VOICES[q.voice] && burns(q.voice));
      for (const o of others) if (o.key != null && !list.some((q, i) => i < few && q.key === o.key)) { o.key = null; o.sent = {}; o.n.port.postMessage({ on: 0 }); }
      for (let i = 0; i < Math.min(few, list.length); i++) {
        const q = list[i]; let o = others.find((x) => x.key === q.key) || others.find((x) => x.key == null && x.voice === q.voice) || others.find((x) => x.key == null);
        if (!o) { if (others.length >= few) continue; const n = new AudioWorkletNode(ac, 'redline-motor', { numberOfInputs: 0, numberOfOutputs: 1, outputChannelCount: [2], processorOptions: { other: true } }), g = ac.createGain(); n.onprocessorerror = () => { g.disconnect(); others = others.filter((x) => x.n !== n); }; g.gain.value = LOUD * 0.9; n.connect(g); g.connect(ride); others.push(o = { n, g, key: null, voice: '', sent: {}, every: 1 / 30 }); }
        if (o.voice !== q.voice) { o.voice = q.voice; o.g.gain.value = LOUD * (q.voice === 'light' ? 0.22 : 0.9); o.n.port.postMessage({ id: q.voice, spec: MOTORS[q.voice] ? undefined : motorFor(q.voice, VOICES[q.voice]) }); } if (o.key == null) { o.key = q.key; o.sent = {}; }
        if (q.shift) o.n.port.postMessage({ shift: q.shift }); tell(o.n, o.sent, { on: 1, rpm: q.rpm, load: q.load, V: q.V, spool: q.load, gear: q.gear, dist: q.dist, side: q.side, tail: q.tail, deep: q.deep || 0 }, beat(o, t));
      }
    },
    /** for whoever checks: how the engine is made just now */
    get engine() { return { way, on: !!live?.on, id: live?.id || E?.id || '', others: others.filter((o) => o.key != null).length }; },
    /** something has happened in a race of light (light-audio.js) */
    light(e) { if (!ac || !cfg.sound) return; if (!woken) later(wake); (tones ||= createTones({ now: () => ac.currentTime, tone, noise, growl, bus: (side, e, hit) => { const to = hit ? sfxBus : ride, p = side && ac.createStereoPanner?.(); if (!p) return to; p.pan.value = 0.8 * side; p.connect(to); return p; } }))(e); },
    clean(v) { clean = v; },
    sfx(name, p = 0, what = 'car') {
      if (!ac || !cfg.sound || (clean && name !== 'crash')) return; if (clean) { this.light({ type: 'touch', k: p }); return; } // in the race of light only a wall is heard, and it breaks its own way (light-audio.js)
      switch (name) {
        case 'file':
          [0, 4, 7, 12].forEach((s, i) => tone('square', 523 * Math.pow(2, s / 12), 523 * Math.pow(2, s / 12), 0.14, 0.09, i * 0.07));
          break;
        case 'chirp': // the front tyre as the road takes it again
          tone('sawtooth', 1250, 620, 0.09, 0.05);
          noise(0.13, 0.3, 2600, 900, 'bandpass');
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
        case 'crash': { // p = how hard, 0..1 and over; what = 'rail', 'stone', 'car' or 'heavy' (a lorry, a bus). A small knock is a clack. A big one is a boom, metal folding in several goes, and then what falls off
          const k = Math.max(0.05, Math.min(1.1, p || 0.05)), now = ac.currentTime; if (now - crashAt < 0.07 && k < crashK * 1.4) break; crashAt = now; crashK = k;
          const low = what === 'heavy' ? 0.68 : 1, huge = Math.max(0, Math.min(1, ((p || 0) - 0.62) / 0.67)), near = (f, by = 0.12) => f * low * (1 - by + Math.random() * by * 2), loud = 0.16 + 0.62 * k ** 0.7;
          tone('sine', near(what === 'stone' ? 118 : 150), what === 'stone' ? 30 : 36, 0.12 + 0.42 * k, loud * 0.8); noise(0.05 + 0.05 * k, loud * 1.6, near(3400), 700, 'lowpass'); // the blow itself, and its edge
          tone('triangle', near(what === 'stone' ? 330 : 410), near(105), 0.07 + 0.1 * k, loud * 0.55); // the hollow of the body: what a small speaker has instead of the boom
          const folds = Math.round(1 + 6 * k); for (let i = 0; i < folds; i++) noise(0.05 + 0.09 * Math.random() + 0.06 * k, loud * (2.9 - 1.9 * (i / folds)), near(what === 'stone' ? 620 : 1150, 0.45), near(what === 'stone' ? 190 : 380, 0.3), 'bandpass', i * (0.018 + 0.03 * Math.random())); // sheet metal gives way fold by fold
          if (what === 'rail') { const f = near(214, 0.1); [1, 2.32, 4.25, 6.63].forEach((m, i) => tone(i ? 'sine' : 'triangle', f * m, f * m * 0.985, (0.5 + 0.6 * k) / (1 + i * 0.55), loud * [0.2, 0.17, 0.11, 0.06][i], 0.004)); } // a long beam rings, and not in tune
          if (what === 'stone') noise(0.3 + 0.5 * k, 0.05 + 0.13 * k, 2600, 900, 'highpass', 0.05); // grit
          if (k > 0.32) { noise(0.16, 0.13 * k, 5200, 8200, 'highpass', 0.03); const bits = Math.round(4 + 12 * k); for (let i = 0; i < bits; i++) { const f = 2600 + Math.random() * 4600; tone('sine', f, f * 0.99, 0.03 + Math.random() * 0.09, 0.035 * k * (1 - i / bits) + 0.008, 0.06 + (i / bits) ** 1.5 * (0.35 + 0.5 * k) + Math.random() * 0.04); } } // glass, and then the last pieces of it on the road
          if (huge > 0) { // the weight of it: a push of air under everything, a breath later the second crunch, where the car behind the bumper has caught up with it, and the long groan of what is bent
            tone('sine', 62 * low, 21, 0.55 + 0.5 * huge, 0.34 + 0.4 * huge, 0.012); noise(0.45 + 0.35 * huge, 0.5 * huge, 210, 60, 'lowpass', 0.01);
            for (let i = 0; i < 3; i++) noise(0.1 + 0.08 * Math.random(), (0.9 - 0.22 * i) * huge, near(760, 0.3), near(210, 0.3), 'bandpass', 0.085 + i * 0.045); tone('triangle', near(260), 74 * low, 0.24, 0.26 * huge, 0.09);
            tone('sawtooth', near(168, 0.2), 92 * low, 0.5, 0.035 * huge, 0.2); }
          if (k > 0.5) for (let i = 0; i < 2; i++) { const t = 0.42 + i * 0.26 + Math.random() * 0.12; tone('triangle', near(480, 0.3), 210, 0.07, 0.05, t); noise(0.05, 0.08, 1800, 700, 'bandpass', t); } // something came off and is still going
          break;
        }
        // ---- the street fight (engine.js, KNOCK). p = how hard, and how near. All of them are dry: a blow has a front, a body and no tail, and nothing on a rider rings but the chain
        case 'blow': case 'fist': case 'backhand': case 'boot': case 'bat': case 'chain': case 'baton': {
          const k = Math.max(0.05, Math.min(1, p || 0.6)), v = k ** 0.8, f = 0.94 + Math.random() * 0.12, hit = name === 'blow' ? 'fist' : name, body = (hz, len, lv) => { tone('sine', hz * f, hz * 0.32, len, lv * v, 0.002); tone('triangle', hz * 1.85 * f, hz * 0.72, len * 0.45, lv * 0.34 * v, 0.002); };
          if (hit === 'fist') { body(128, 0.15, 0.7); noise(0.035, 0.75 * v, 1500 * f, 420, 'lowpass'); noise(0.1, 0.3 * v, 420 * f, 130, 'lowpass', 0.008); noise(0.05, 0.05 * v, 2600, 1200, 'bandpass', 0.05); } // a glove on leather over ribs: a push, a dull slap on top
          else if (hit === 'backhand') { body(158, 0.09, 0.46); noise(0.02, 1.05 * v, 3600 * f, 1500); noise(0.05, 0.9 * v, 1700 * f, 620, 'bandpass', 0.004); noise(0.07, 0.24 * v, 520, 200, 'lowpass', 0.012); } // the flat of the hand: all slap, hardly any weight
          else if (hit === 'boot') { body(92, 0.24, 0.82); noise(0.05, 0.85 * v, 820 * f, 240, 'lowpass'); noise(0.16, 0.5 * v, 300, 90, 'lowpass', 0.012); noise(0.03, 0.22 * v, 2100, 900, 'bandpass', 0.022); } // a sole, and the whole leg behind it: lower and longer
          else if (hit === 'bat') { // ash on a helmet: two notes of the wood, close together and dead at once, and the hollow of the shell under them
            body(116, 0.13, 0.56); for (const [hz, len, lv] of [[392, 0.085, 0.42], [655, 0.055, 0.26], [1130, 0.03, 0.13]]) tone('triangle', hz * f, hz * f * 0.965, len, lv * v, 0.001); noise(0.022, 0.8 * v, 1900 * f, 760, 'lowpass'); noise(0.11, 0.95 * v, 560 * f, 430, 'bandpass', 0.006);
          } else if (hit === 'chain') { // it lands link by link, and slides off again
            body(134, 0.11, 0.4); noise(0.03, 0.7 * v, 2300 * f, 700, 'lowpass'); for (let i = 0; i < 11; i++) { const at = i < 6 ? i * 0.011 : 0.075 + (i - 6) * 0.032 + Math.random() * 0.012, hz = 2300 + Math.random() * 2600, lv = (i < 6 ? 0.1 : 0.05) * v; tone('square', hz, hz * 0.985, 0.018 + Math.random() * 0.03, lv * 0.32, at); tone('sine', hz * 1.47, hz * 1.46, 0.05, lv, at); noise(0.014, lv * 3, 5200, 3400, 'bandpass', at); }
          } else { body(142, 0.1, 0.5); noise(0.014, 0.8 * v, 4200 * f, 1900); tone('triangle', 742 * f, 690 * f, 0.042, 0.3 * v, 0.001); tone('triangle', 1390 * f, 1320 * f, 0.022, 0.14 * v, 0.001); noise(0.07, 0.4 * v, 640, 260, 'lowpass', 0.006); } // hard plastic: a crack, and over
          break;
        }
        case 'whoosh': { // an arm through the air, or what is in the hand: up, past, and gone
          const low = what === 'bat' ? 0.62 : what === 'chain' ? 0.8 : what === 'kick' ? 0.74 : 1, v = (what === 'bat' ? 1.1 : what === 'kick' ? 0.8 : 0.66) * Math.min(1, p || 0.8) /* the heavier it is the deeper it goes, and deep down the engine is loudest */; noise(0.085, v * 0.75, 420 * low, 1500 * low); noise(0.15, v, 1650 * low, 380 * low, 'bandpass', 0.07); if (what === 'chain') for (let i = 0; i < 6; i++) tone('sine', 3200 + Math.random() * 2400, 3000, 0.03, 0.03 * v, 0.03 + i * 0.024); break;
        }
        case 'snatch': { // his hand lets go, yours closes
          const v = Math.min(1, p || 1); noise(0.06, 0.34 * v, 2600, 900); noise(0.05, 0.62 * v, 1250, 380, 'lowpass', 0.075); tone('sine', 150, 62, 0.09, 0.4 * v, 0.075); tone('triangle', 520, 500, 0.05, 0.16 * v, 0.078); noise(0.09, 0.16 * v, 700, 1900, 'bandpass', 0.15); break;
        }
        case 'broke': // the weapon has done its last: wood goes in three cracks and splinters, a chain parts and drops, a baton snaps
          if (what === 'chain') { noise(0.02, 1, 4600, 2200); tone('triangle', 900, 420, 0.05, 0.3); for (let i = 0; i < 14; i++) { const hz = 2100 + Math.random() * 3000; tone('sine', hz, hz * 0.98, 0.05, 0.13 * (1 - i / 16), 0.03 + i * 0.03 + Math.random() * 0.02); noise(0.012, 0.3 * (1 - i / 16), 4800, 3000, 'bandpass', 0.03 + i * 0.03); } }
          else { const m = what === 'baton' ? 1.5 : 1; [0, 0.028, 0.07].forEach((at, i) => { noise(0.026, 1.1 - 0.25 * i, 2700 * m, 900, 'bandpass', at); tone('triangle', (470 - 90 * i) * m, (300 - 60 * i) * m, 0.045, 0.32 - 0.07 * i, at); }); noise(0.09, 0.4, 900, 260, 'lowpass', 0.004); for (let i = 0; i < 5; i++) { const hz = (700 + Math.random() * 700) * m; tone('triangle', hz, hz * 0.9, 0.03, 0.07, 0.2 + i * 0.07 + Math.random() * 0.04); } }
          break;
        case 'fall': { // somebody comes off: leather and bone on the road, the machine a breath later, and it does not land in one piece of noise
          const far = Math.min(1, p || 1), v = far ** 0.8, air = 0.4 + 0.6 * far /* a long way off it is dull as well as soft */, wall = what === 'wall' || what === 'post'; tone('sine', 88, 30, 0.26, 0.62 * v); noise(0.07, 0.8 * v, 720 * air, 180, 'lowpass'); noise(0.14, 0.42 * v, 260, 80, 'lowpass', 0.09); if (wall) { tone('triangle', 214, 209, 0.5, 0.16 * v, 0.004); tone('sine', 497, 489, 0.34, 0.12 * v, 0.004); noise(0.05, 0.7 * v, 1500 * air, 500 * air, 'bandpass'); }
          for (let i = 0; i < 4; i++) noise(0.07 + 0.05 * Math.random(), (0.95 - 0.17 * i) * v, (1300 - 170 * i) * air, 420 * air, 'bandpass', 0.11 + i * 0.05 + Math.random() * 0.02); for (let i = 0; i < 5; i++) { const hz = 1500 + Math.random() * 2600; tone('sine', hz, hz * 0.985, 0.07, 0.04 * v * far, 0.16 + i * 0.075 + Math.random() * 0.04); } break; // a lever, a mirror, a footrest
        }
        case 'takedown': { // a solid one: the air goes out of the picture, one very low blow under everything, and a long breath back in
          const v = Math.min(1, p || 1); tone('sine', 74, 24, 1.15, 0.85 * v, 0.02); tone('sine', 148, 41, 0.5, 0.42 * v, 0.02); tone('triangle', 222, 58, 0.16, 0.3 * v, 0.018); noise(0.5, 0.55 * v, 190, 48, 'lowpass', 0.02); noise(0.07, 0.6 * v, 980, 240, 'lowpass', 0.016);
          if (v > 0.8) { noise(0.9, 0.12 * v, 240, 520, 'bandpass', 0.3); tone('sine', 47, 43, 1.1, 0.2 * v, 0.55); noise(0.42, 0.26 * v, 380, 2100, 'bandpass', 1.42); } break;
        }
        case 'slide': { // leather on asphalt, and somewhere behind it the bike. It catches and lets go, and it slows. p = how fast, what = how near (1 beside you)
          const k = Math.min(1, p || 0.6), near = typeof what === 'number' ? Math.min(1, what) : 1, air = 0.4 + 0.6 * near, n = Math.round(6 + 12 * k); for (let i = 0; i < n; i++) { const q = 1 - i / n, at = i * 0.075, lv = near * (0.22 + 0.42 * k) * (0.35 + 0.65 * q) * (0.7 + Math.random() * 0.6); noise(0.13, lv, (640 + 620 * q) * (0.85 + Math.random() * 0.3) * air, (420 + 260 * q) * air, 'bandpass', at); noise(0.12, lv * 0.42 * near, 2900 + 1500 * q, 2100, 'bandpass', at); if (i % 3 === 1) noise(0.09, lv * 0.7, 190, 110, 'lowpass', at); } break;
        }
        case 'step': { // a heavy boot, running: the heel, then the ball of the foot. what = left or right, and no two are the same
          const v = Math.min(1, p || 0.7) * (0.85 + Math.random() * 0.3), f = what ? 1 : 0.92; tone('sine', 104 * f, 46, 0.05, 0.32 * v); noise(0.026, 0.52 * v, 1050 * f, 380, 'lowpass'); noise(0.04, 0.15 * v, 2300 * f, 1300, 'bandpass', 0.034 + 0.012 * Math.random()); break;
        }
        case 'fixed': // a ratchet, quick, and the panel goes home
          for (let i = 0; i < 5; i++) noise(0.03, 0.22, 3400 + i * 260, 2600, 'bandpass', i * 0.045); tone('sine', 190, 90, 0.16, 0.3, 0.26); tone('triangle', 1046, 1046, 0.2, 0.1, 0.32);
          break;
        case 'mount': // the bike comes up off its side: weight on the springs, the stand, a hand on the clutch
          noise(0.12, 0.22, 900, 1500, 'bandpass'); tone('sine', 78, 36, 0.2, 0.26, 0.13); noise(0.07, 0.36, 480, 170, 'lowpass', 0.13); noise(0.035, 0.34, 2300, 1000, 'bandpass', 0.17); tone('triangle', 640, 600, 0.05, 0.09, 0.172); noise(0.03, 0.26, 1500, 700, 'bandpass', 0.31); tone('triangle', 150, 64, 0.06, 0.16, 0.31);
          break;
        case 'siren': // a police rider: two short whoops, not a wail. He is close enough
          for (const at of [0, 0.3]) { tone('triangle', 640, 1420, 0.17, 0.26, at); tone('triangle', 1420, 860, 0.11, 0.23, at + 0.16); tone('sawtooth', 643, 1426, 0.17, 0.028, at); tone('sawtooth', 1426, 864, 0.11, 0.024, at + 0.16); } break;
        case 'thump': // down on its wheels again
          tone('sine', 82, 34, 0.2, 0.42); noise(0.09, 0.2, 500, 160, 'lowpass'); noise(0.08, 0.08, 1500, 700, 'bandpass', 0.05);
          break;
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
          change(E?.v?.box);
          break;
        case 'perfect': // the change, and a bright tick for getting it right
          change(E?.v?.box); tone('triangle', 1568, 1568, 0.07, 0.07, 0.02);
          break;
        case 'purge': // the lines are bled before the shove
          noise(0.34, 0.2, 6400, 2600, 'highpass');
          break;
        case 'stage': // the nitrous lights: a low swell under a rush of air
          tone('sawtooth', 46, 122, 0.55, 0.15); tone('sine', 70, 38, 0.4, 0.34); noise(0.7, 0.2, 500, 4200, 'bandpass'); tone('sine', 96, 30, 0.3, 0.3); noise(0.16, 0.22, 260, 90, 'lowpass');
          break;
        case 'spent': // and the tank is dry
          noise(0.05, 0.16, 900, 300, 'lowpass'); noise(0.05, 0.11, 700, 240, 'lowpass', 0.09); noise(0.22, 0.06, 5200, 2400, 'highpass', 0.02);
          break;
        case 'slow-on':
          tone('sine', 210, 48, 0.5, 0.26); noise(0.45, 0.12, 2600, 240, 'lowpass');
          break;
        case 'slow-off':
          tone('sine', 60, 190, 0.28, 0.16); noise(0.25, 0.08, 300, 2600, 'bandpass');
          break;
        case 'clutch':
          noise(0.06, 0.16, 700, 220, 'lowpass'); tone('sawtooth', 190, 420, 0.16, 0.06, 0.02);
          break;
        case 'chain-up':
          tone('triangle', 520 * 2 ** (Math.min(8, p) / 12), 780 * 2 ** (Math.min(8, p) / 12), 0.09, 0.08);
          break;
        case 'chain-lost':
          tone('triangle', 330, 150, 0.22, 0.09);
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
      clearInterval(timer); mu = null; for (const o of [live, ...others]) o?.n.port.postMessage({ end: 1 }); live = null; others = []; way = 'loops';
      if (ac) ac.close();
      ac = null;
    },
  };
}
