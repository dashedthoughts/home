// The sound of the police, made on the spot: three sirens that bend as they pass you, a helicopter, and a radio that clicks, mumbles and hisses.
// audio.bus() gives { ac, out, noise } once the player has touched something; until then every call here does nothing.
import { passing } from './safehouse.js';
const C = 343, clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
// how each kind of car sings: how low, how high, sweeps a second, and whether it slides or steps
const SONG = { patrol: [620, 1180, 0.32, 'slide'], swift: [700, 1420, 2.6, 'slide'], heavy: [340, 470, 0.9, 'step'], elite: [880, 1175, 1.5, 'step'], rider: [690, 1360, 0.42, 'slide'] };

export function createPoliceAudio(bus) {
  let N = null;
  function init() {
    const b = bus(); if (!b) return null; if (N && N.ac === b.ac) return N; const { ac, out, noise } = b, G = (v, to) => { const g = ac.createGain(); g.gain.value = v; g.connect(to); return g; };
    const pan = (to) => { if (!ac.createStereoPanner) return { node: to, set() {} }; const p = ac.createStereoPanner(); p.connect(to); return { node: p, set: (v) => p.pan.setTargetAtTime(v, ac.currentTime, 0.05) }; };
    const loop = (rate, to) => { const n = ac.createBufferSource(); n.buffer = noise; n.loop = true; n.playbackRate.value = rate; n.connect(to); n.start(); return n; };
    const filt = (type, f, q, to) => { const n = ac.createBiquadFilter(); n.type = type; n.frequency.value = f; n.Q.value = q; n.connect(to); return n; };
    const horns = [0, 1, 2].map(() => { const p = pan(out), g = G(0, p.node), lp = filt('lowpass', 2400, 0.5, g), hp = filt('peaking', 1300, 1.2, lp); hp.gain.value = 7; const o = ac.createOscillator(), o2 = ac.createOscillator(); o.type = 'sawtooth'; o2.type = 'square'; o.connect(G(0.5, hp)); o2.connect(G(0.22, hp)); o.start(); o2.start(); return { p, g, lp, o, o2, ph: Math.random(), id: 0 }; });
    // rotor: noise and a low note, both chopped by the blades
    const hp = pan(out), hg = G(0, hp.node), chop = G(0.5, hg), lfo = ac.createOscillator(); lfo.type = 'sawtooth'; lfo.frequency.value = 11.4; lfo.connect(G(0.5, chop.gain)); lfo.start(); loop(0.32, filt('lowpass', 420, 0.8, chop)); const low = ac.createOscillator(); low.type = 'triangle'; low.frequency.value = 46; low.connect(G(0.8, chop)); low.start();
    return (N = { ac, out, noise, horns, heli: { p: hp, g: hg }, radio: G(0.5, out) });
  }
  /** units: nearest first, [{ id, role, dist, rate (m/s, + = getting closer), side -1..1 }]; heli { dist, side } or null */
  function update(units, heli, dt, tunnel) {
    if (!N && !units.length && !heli) return; const n = init(); if (!n) return; const t = n.ac.currentTime, set = (p, v, k = 0.05) => p.setTargetAtTime(v, t, k);
    n.horns.forEach((h, i) => {
      const u = units[i]; if (!u) { set(h.g.gain, 0, 0.15); return; } const [lo, hi, rate, how] = SONG[u.role] || SONG.patrol; if (h.id !== u.id) { h.id = u.id; h.ph = (u.id * 0.37) % 1; }
      h.ph = (h.ph + dt * rate) % 1; const w = how === 'step' ? (h.ph < 0.5 ? 0 : 1) : h.ph < 0.62 ? h.ph / 0.62 : 1 - (h.ph - 0.62) / 0.38, f = lo + (hi - lo) * w, bend = C / (C - clamp(u.rate, -90, 90)); // Doppler: a car coming at you sings sharp, and drops as it goes by
      set(h.o.frequency, f * bend, 0.02); set(h.o2.frequency, f * bend * 1.006, 0.02); set(h.g.gain, 0.16 * (u.loud ?? 1) * (i ? 0.7 : 1) / (1 + (u.dist / 34) ** 1.4) * (tunnel ? 1.35 : 1), 0.06); set(h.lp.frequency, clamp(5200 - u.dist * 26, 650, 5200)); h.p.set(clamp(u.side, -0.85, 0.85));
    });
    if (heli) { set(n.heli.g.gain, 0.34 / (1 + (heli.dist / 60) ** 2) * (tunnel ? 0.25 : 1), 0.2); n.heli.p.set(clamp(heli.side, -0.7, 0.7)); } else set(n.heli.g.gain, 0, 0.4);
  }
  /** a line on the radio: key click, a voice too far away to make out, and the tail of hiss as the key is let go */
  function radio(text, dur, who) {
    const n = init(); if (!n) return; const { ac, noise } = n, t0 = ac.currentTime + 0.02, len = Math.min(dur - 0.5, 0.35 + text.length * 0.03);
    const hiss = (at, d, v, f = 1900) => { const s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noise; b.type = 'bandpass'; b.frequency.value = f; b.Q.value = 0.9; g.gain.setValueAtTime(0.0001, at); g.gain.linearRampToValueAtTime(v, at + 0.008); g.gain.setValueAtTime(v, at + d - 0.02); g.gain.linearRampToValueAtTime(0.0001, at + d); s.connect(b); b.connect(g); g.connect(n.radio); s.start(at, Math.random() * 0.4); s.stop(at + d + 0.02); };
    const pip = (at, f, d, v) => { const o = ac.createOscillator(), g = ac.createGain(); o.frequency.value = f; g.gain.setValueAtTime(v, at); g.gain.exponentialRampToValueAtTime(0.0001, at + d); o.connect(g); g.connect(n.radio); o.start(at); o.stop(at + d + 0.02); };
    hiss(t0, 0.07, 0.5); pip(t0 + 0.05, 1480, 0.05, 0.1); hiss(t0 + 0.08, len, 0.035, 2600);
    // the voice: a buzz through two moving throats, one syllable per few letters, pitched by who is talking
    const o = ac.createOscillator(), g = ac.createGain(), a = ac.createBiquadFilter(), b = ac.createBiquadFilter(); o.type = 'sawtooth'; a.type = b.type = 'bandpass'; a.Q.value = 5; b.Q.value = 7; g.gain.value = 0.0001; o.connect(a); o.connect(b); a.connect(g); b.connect(g); g.connect(n.radio); let h = 0; for (const c of who) h = (h * 31 + c.charCodeAt(0)) % 997; const base = 96 + h % 90; o.start(t0); o.stop(t0 + len + 0.2);
    let at = t0 + 0.12, i = 0; while (at < t0 + len) { const c = text.charCodeAt(i % text.length) || 60, d = 0.07 + (c % 5) * 0.016; i += 3; if (c === 32 || c === 46) { at += c === 46 ? 0.16 : 0.05; continue; } o.frequency.setTargetAtTime(base * (0.9 + (c % 7) * 0.04) * (1 - 0.12 * ((at - t0) / len)), at, 0.02); a.frequency.setTargetAtTime(420 + (c % 9) * 70, at, 0.02); b.frequency.setTargetAtTime(1200 + (c % 11) * 110, at, 0.02); g.gain.setTargetAtTime(0.34, at, 0.012); g.gain.setTargetAtTime(0.02, at + d * 0.7, 0.016); at += d; }
    g.gain.setTargetAtTime(0.0001, t0 + len, 0.02); pip(t0 + len + 0.03, 1120, 0.05, 0.08); hiss(t0 + len + 0.04, 0.17, 0.3);
  }
  function cue(name) {
    const n = init(); if (!n) return; const { ac } = n, t = ac.currentTime, tone = (type, f0, f1, d, v, at = 0) => { const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t + at); o.frequency.exponentialRampToValueAtTime(f1, t + at + d); g.gain.setValueAtTime(v, t + at); g.gain.exponentialRampToValueAtTime(0.0001, t + at + d); o.connect(g); g.connect(n.out); o.start(t + at); o.stop(t + at + d + 0.02); };
    if (name === 'heat') { tone('sawtooth', 110, 110, 0.7, 0.16); tone('sawtooth', 165, 164, 0.7, 0.1, 0.08); tone('square', 660, 660, 0.09, 0.06, 0.02); tone('square', 660, 660, 0.09, 0.06, 0.18); }
    else if (name === 'takedown') { tone('sine', 120, 26, 1.1, 0.5); tone('triangle', 880, 220, 0.8, 0.07, 0.05); }
    else if (name === 'spiked') for (let i = 0; i < 4; i++) tone('square', 300 - i * 30, 60, 0.12, 0.18, i * 0.045);
    else if (name === 'unseen') { tone('triangle', 520, 390, 0.5, 0.08); tone('triangle', 390, 260, 0.7, 0.07, 0.22); }
    else if (name === 'safe-in' || name === 'safe-open' || name === 'safe-shut') { // a roller shutter: a run of slats over a drum, and the bar landing on the floor. Shut: only the rattle of a knock on it
      const down = name === 'safe-in', m = name === 'safe-shut' ? 5 : 26, len = name === 'safe-shut' ? 0.22 : 0.85; for (let i = 0; i < m; i++) { const at = (i / m) * len, s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = n.noise; b.type = 'bandpass'; b.frequency.value = 1500 + (i % 3) * 420 + (down ? -i : i) * 22; b.Q.value = 3; g.gain.setValueAtTime(0.2 * (0.6 + (i % 2) * 0.4), t + at); g.gain.exponentialRampToValueAtTime(0.0008, t + at + 0.05); s.connect(b); b.connect(g); g.connect(n.out); s.start(t + at, (i * 0.11) % 1, 0.07); }
      if (down) { tone('sine', 92, 38, 0.4, 0.42, len + 0.05); tone('square', 190, 90, 0.09, 0.09, len + 0.05); }
    } else if (name === 'bust-in') { for (const [f, at] of [[98, 0], [147, 0.02], [174.6, 0.05], [196, 0.09]]) tone('sawtooth', f, f * 0.985, 2.6, 0.055, at); tone('sine', 84, 30, 1.3, 0.5); } // one low chord, let go of slowly
    else if (name === 'bust-off') { tone('square', 1900, 700, 0.03, 0.16); tone('sine', 150, 60, 0.07, 0.35); tone('sawtooth', 74, 22, 0.75, 0.13, 0.05); tone('square', 1500, 600, 0.025, 0.1, 0.24); } // the relay, the engine running down, the lamps
    else if (name === 'bust-walk') for (let i = 0; i < 4; i++) { const at = 0.08 + i * 0.66, s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = n.noise; b.type = 'bandpass'; b.frequency.value = i % 2 ? 1250 : 1050; b.Q.value = 1.2; g.gain.setValueAtTime(0.2, t + at); g.gain.exponentialRampToValueAtTime(0.0008, t + at + 0.09); s.connect(b); b.connect(g); g.connect(n.out); s.start(t + at, 0.2 + i * 0.13, 0.1); tone('sine', 105, 52, 0.09, 0.2, at); } // boots on wet road
    else if (name === 'bust-stamp') { tone('sine', 130, 32, 0.6, 0.6); tone('square', 210, 60, 0.07, 0.2); tone('triangle', 2100, 1300, 0.12, 0.05, 0.01); }
    else if (name === 'found') { tone('square', 700, 1050, 0.12, 0.09); tone('square', 700, 1050, 0.12, 0.09, 0.15); }
  }
  function quiet() { if (!N) return; const t = N.ac.currentTime; for (const h of N.horns) h.g.gain.setTargetAtTime(0, t, 0.12); N.heli.g.gain.setTargetAtTime(0, t, 0.15); }
  return { update, radio, cue, quiet };
}
/** who you can hear, from the sim and the camera: distance, how fast it is closing, and which ear */
const near = [], P = { x: 0, z: 0 }, NONE = { phi: 0, beta: 0, V: 0 };
export function listen(S, camera, place) {
  near.length = 0; const m = camera.matrixWorld.elements, ear = (x, z, d) => ((x - camera.position.x) * m[0] + (z - camera.position.z) * m[2]) / Math.max(6, d);
  for (const u of S.cops) { if (!u.lights || u.out) { u.wasD = null; continue; } place(u, P); const d = Math.hypot(P.x - camera.position.x, P.z - camera.position.z); if (d > 420) continue; const rate = u.wasD == null || S.time - u.wasT > 0.3 ? 0 : (u.wasD - d) / Math.max(0.001, S.time - u.wasT); if (u.wasD == null || S.time > u.wasT) { u.rate = (u.rate || 0) + (rate - (u.rate || 0)) * 0.2; u.wasD = d; u.wasT = S.time; } near.push({ id: u.id, role: u.role, dist: d, rate: u.rate || 0, side: ear(P.x, P.z, d) }); }
  const K = S.house, by = K && K.phase === 'held' && K.chase ? passing(K.t) : null; if (by !== null) near.push({ id: 0, role: 'patrol', dist: 16 + Math.hypot(by, 9), rate: -Math.sign(by) * 20, side: Math.max(-1, Math.min(1, by / 14)) }); // going by outside the shutter
  // the riders of a street fight (patrol.js). Those on their way are heard from far behind, and grow. Once one has been beside you for a while his siren steps back: you know that he is there
  if (S.brawl) {
    const q = S.siren; if (q) for (let i = 0; i < q.n; i++) near.push({ id: 90 + i, role: 'rider', dist: 58 + 190 * Math.max(0, (q.far - 105) / 415) + i * 14, rate: 26, side: i ? 0.5 : -0.35, loud: 1.25 });
    (S.patrol || []).forEach((R, i) => { if (R.brawl.down || R.near) { R.wasD = null; return; } place({ pi: 0, d: R.d, x: R.x, B: NONE }, P); const d = Math.hypot(P.x - camera.position.x, P.z - camera.position.z); if (d > 420) { R.wasD = null; return; } const gone = S.time - (R.wasT ?? S.time), rate = R.wasD == null || gone > 0.3 ? 0 : (R.wasD - d) / Math.max(0.001, gone); if (R.wasD == null || gone > 0) { R.rate = (R.rate || 0) + (rate - (R.rate || 0)) * 0.2; R.wasD = d; R.wasT = S.time; if (d < 26) R.known = Math.min(1, (R.known || 0) + gone / 6); else if (d > 60) R.known = Math.max(0, (R.known || 0) - gone / 6); } near.push({ id: 90 + i, role: 'rider', dist: d, rate: R.rate || 0, side: ear(P.x, P.z, d), loud: 1.25 - 0.8 * (R.known || 0) }); });
  }
  near.sort((a, b) => a.dist - b.dist); const h = S.heli, hd = h ? Math.hypot(h.x - camera.position.x, h.y - camera.position.y, h.z - camera.position.z) : 0;
  return { units: near.slice(0, 3), heli: h ? { dist: hd, side: ear(h.x, h.z, hd) } : null };
}
