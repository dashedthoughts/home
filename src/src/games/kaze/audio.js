// KAZE audio: WebAudio synthesis only. A wind bed that follows the wind field, a breathy flute (sine + filtered
// breath noise with pitch bends) playing sparse phrases on the in scale, Karplus-Strong koto plucks, taiko,
// inharmonic sword rings, footsteps per ground. Quiet by design; near silence in standoffs.
import { storyOf, CHAPTERS } from './data.js';
import { SCORE, TEMPO, INSTR, freq, loopBars } from './score.js';
const SCALE = [293.66, 311.13, 392.0, 440.0, 466.16, 587.33, 622.25, 783.99]; // D Eb G A Bb D Eb G (in scale)
// air: [delay, start Hz, seconds, gain, end Hz] of each rush; cut: [Hz, seconds, drum gain, drum pitch]
const ARM_SOUND = {
  sword: { q: 1.2, air: [[0, 900, 0.16, 0.09, 3000]], cut: [1100, 0.12, 0.12, 1.4] },
  split: { q: 0.8, drum: 0.16, air: [[0, 420, 0.3, 0.13, 1300]], cut: [620, 0.2, 0.3, 0.9] },
  spear: { q: 2, air: [[0, 1500, 0.1, 0.09, 4200]], cut: [1700, 0.08, 0.08, 1.7] },
  fans: { q: 2.4, twice: 1, air: [[0, 2600, 0.05, 0.08, 3800], [0.04, 2600, 0.05, 0.08, 3800]], cut: [2100, 0.05, 0.05, 1.9] },
};
export class Audio {
  constructor() { this.ctx = null; this.on = false; this.vol = { volume: 0.7, music: 0.8, sfx: 0.9, muted: false }; this.nextPhrase = 4; this.drumT = 0; this.ks = new Map(); this.duck = 1; this.t = 0; }
  start(given) {
    if (this.ctx) { if (this.ctx.state !== 'running' && !this.paused) this.ctx.resume().catch(() => {}); return; }
    const AC = typeof window !== 'undefined' && (window.AudioContext || window.webkitAudioContext); if (!AC && !given) return;
    try { this.ctx = given || new AC(); } catch (e) { return; }
    const c = this.ctx;
    this.master = c.createGain(); this.comp = c.createDynamicsCompressor(); this.comp.threshold.value = -18; this.comp.ratio.value = 3;
    this.master.connect(this.comp); this.comp.connect(c.destination);
    this.music = c.createGain(); this.sfx = c.createGain(); this.amb = c.createGain(); this.mlp = c.createBiquadFilter(); this.mlp.type = 'lowpass'; this.mlp.frequency.value = 9000; this.duckG = c.createGain(); this.music.connect(this.mlp); this.mlp.connect(this.duckG); this.duckG.connect(this.master); this.sfx.connect(this.master); this.amb.connect(this.master);
    // a little room: a feedback delay with damping stands in for reverb
    this.verb = c.createDelay(1); this.verb.delayTime.value = 0.23; const fb = c.createGain(); fb.gain.value = 0.38; const damp = c.createBiquadFilter(); damp.type = 'lowpass'; damp.frequency.value = 1800;
    this.verb.connect(damp); damp.connect(fb); fb.connect(this.verb); this.verbOut = c.createGain(); this.verbOut.gain.value = 0.5; damp.connect(this.verbOut); this.verbOut.connect(this.master);
    this.noise = c.createBuffer(1, c.sampleRate * 2, c.sampleRate); const d = this.noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    // wind bed: two filtered noise layers
    const mk = (type, f, q) => { const s = c.createBufferSource(); s.buffer = this.noise; s.loop = true; const b = c.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; const gn = c.createGain(); gn.gain.value = 0; s.connect(b); b.connect(gn); gn.connect(this.amb); s.start(); return { s, b, gn }; };
    this.w1 = mk('bandpass', 420, 0.7); this.w2 = mk('bandpass', 1900, 6); this.fire = mk('lowpass', 420, 0.4);
    this.on = true; this.setVolume(this.vol);
  }
  setVolume(v) { Object.assign(this.vol, { volume: v.volume, music: v.music, sfx: v.sfx, muted: v.muted }); if (!this.ctx) return; const t = this.ctx.currentTime; this.master.gain.setTargetAtTime(this.vol.muted ? 0 : this.vol.volume * 0.9, t, 0.05); this.music.gain.setTargetAtTime(this.vol.music * 0.8, t, 0.05); this.sfx.gain.setTargetAtTime(this.vol.sfx, t, 0.05); this.amb.gain.setTargetAtTime(this.vol.sfx * 0.9, t, 0.05); }
  suspend() { this.paused = true; if (this.ctx && this.ctx.state === 'running') this.ctx.suspend().catch(() => {}); }
  resume() { this.paused = false; if (this.ctx && this.ctx.state !== 'running') this.ctx.resume().catch(() => {}); } // an iPhone calls it 'interrupted' after a phone call
  dispose() { if (this.ctx) { try { this.ctx.close(); } catch (e) { /* ignore */ } } this.ctx = null; this.on = false; }
  env(g, t, a, peak, dur, rel) { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + a); g.gain.setValueAtTime(peak, t + Math.max(a, dur - rel)); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); }
  // ---------- the score: stems on one bar clock ----------
  swell(f, when, dur, amp, type = 'sine', det = 0) {
    if (f > 16000) return; const c = this.ctx, o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.value = f; if (det) o.detune.value = det;
    g.gain.setValueAtTime(0.0001, when); g.gain.linearRampToValueAtTime(amp, when + Math.min(0.5, dur * 0.3)); g.gain.setValueAtTime(amp, when + dur * 0.7); g.gain.linearRampToValueAtTime(0.0001, when + dur);
    o.connect(g); g.connect(this.music); o.start(when); o.stop(when + dur + 0.05);
  }
  playEvent(stem, n, when, dur) {
    const f = freq(n), A = INSTR[stem];
    switch (stem) {
      case 'flute': this.flute(f, when, Math.max(0.3, dur), A); break;
      case 'pluck': this.pluck(f, when, A); break;
      case 'bass': this.pluck(f, when, A); break;
      case 'drone': this.swell(f, when, dur, A, 'triangle'); break;
      case 'pad': this.swell(f, when, dur, A, 'sine', 5); this.swell(f * 1.5, when, dur, A * 0.5, 'sine', -6); break;
      case 'glass': this.swell(f, when, dur, A, 'sine', 3); this.swell(f * 2.01, when, dur, A * 0.4, 'sine'); break;
      case 'taiko': this.taikoM(when, A); break;
      case 'heart': this.taikoM(when, A, 0.55); break;
      case 'click': this.noiseHit(when, 3200, 0.03, A, 'bandpass', 4); break;
      case 'bell': this.ringM(when, f, A); break;
    }
  }
  taikoM(when, amp, low = 1) { const c = this.ctx, o = c.createOscillator(); o.frequency.setValueAtTime(95 * low, when); o.frequency.exponentialRampToValueAtTime(46 * low, when + 0.35); const g = c.createGain(); this.env(g, when, 0.006, amp, 0.6, 0.5); o.connect(g); g.connect(this.music); o.start(when); o.stop(when + 0.65); }
  ringM(when, f, amp) { const c = this.ctx; for (const [r, d, a] of [[1, 2.6, 1], [2.76, 1.4, 0.4], [5.4, 0.7, 0.2]]) { if (f * r > 16000) continue; const o = c.createOscillator(); o.frequency.value = f * r; const g = c.createGain(); g.gain.setValueAtTime(amp * a, when); g.gain.exponentialRampToValueAtTime(0.0001, when + d); o.connect(g); g.connect(this.music); o.start(when); o.stop(when + d + 0.02); } }
  // schedule whole bars ahead of the audio clock; a state change waits for the next bar line
  // the present notes fade in `fade` seconds and are let go; the next music starts clean on a new clock
  hardCut(state, fade = 0.3, wait = 0.35) {
    const c = this.ctx, t = c.currentTime, old = this.music, nw = c.createGain(); nw.gain.value = this.vol.music * 0.8; nw.connect(this.mlp); this.music = nw;
    old.gain.cancelScheduledValues(t); old.gain.setValueAtTime(old.gain.value, t); old.gain.linearRampToValueAtTime(0, t + fade); setTimeout(() => { try { old.disconnect(); } catch (e) { /* gone */ } }, fade * 1000 + 200);
    this.mState = state; this.pending = null; this.barIdx = 0; this.barT = t + wait; this.nightN = 0;
  }
  scoreTick(key, want, horizon) {
    const c = this.ctx; if (!SCORE[key]) return;
    const quick = (x) => x === 'silent' || x === 'night' || x === 'standoff';
    if (want !== this.mState && this.mState && (quick(want) || quick(this.mState))) this.hardCut(want, want === 'silent' ? 0.12 : 0.5, want === 'silent' ? 0 : 0.6);
    if (want === 'silent') { this.mKey = key; return; }
    if (key !== this.mKey) { this.mKey = key; this.pending = want; this.mlp.frequency.setTargetAtTime(key === 'snow' ? 1500 : 9000, c.currentTime, 0.5); }
    const beat = 60 / TEMPO[key], bar = beat * 4;
    if (this.barT == null || this.barT < c.currentTime - bar) { this.barT = c.currentTime + 0.1; this.barIdx = 0; this.mState = want; this.pending = null; }
    if (want !== this.mState && want !== this.pending) this.pending = want;
    while (this.barT < c.currentTime + horizon) {
      if (this.pending) { this.mState = this.pending; this.pending = null; this.barIdx = 0; this.lastSwitch = this.barT; }
      const st = SCORE[key][this.mState], L = loopBars(this.mState), b = this.barIdx % L;
      for (const stem in st) for (const [t, n, d] of st[stem][b]) if (this.mState !== 'night' || stem !== 'flute' || this.nightN++ < this.nightMax) this.playEvent(stem, n, this.barT + t * beat, d * beat);
      this.barT += bar; this.barIdx++;
      // victory resolves its phrase once, then the calm arrangement returns
      if (this.mState === 'victory' && this.barIdx >= L) this.pending = 'calm';
      if (this.mState === 'ending' && this.barIdx >= L) this.pending = 'calm';
    }
  }
  musicState(s) {
    if (this.scene === 'fall' || this.scene === 'kill' || this.scene === 'ran' || s.lesson || s.bossIntro > 0) return 'silent'; // words, and the last cut, are heard in the wind alone
    if (s.phase === 'narr' || s.phase === 'ending') {
      const S = storyOf(s), now = S.scenes.find((q) => s.pt >= q[1] && s.pt < q[2]), id = now ? now[0] : ''; this.nightMax = s.phase === 'ending' ? 6 : s.prologue ? 0 : s.ch + 1;
      if (s.phase === 'ending' && s.pt < S.from) return this.mState === 'silent' ? 'silent' : 'victory';
      if (id.startsWith('night') || id === 'prologue_ferry') return s.phase === 'narr' && !s.prologue && s.pt > S.lines[1][2] ? 'silent' : 'night'; // the next road begins in silence
    }
    if (s.phase === 'ending' || s.phase === 'credits' || s.phase === 'fin') return 'ending';
    if (s.phase === 'standoff' && s.so) return 'standoff';
    if (s.arena && s.arena.boss) { const b = s.foes.find((f) => f.boss); if (!b || b.st === 'dead') return 'victory'; return b.phase === 2 ? 'boss2' : 'boss'; }
    if (s.arena) return s.foes.some((f) => f.st !== 'dead') ? 'fight' : 'victory';
    return this.mState === 'victory' ? 'victory' : 'calm';
  }
  // render a stretch of one chapter's score offline (for the headless checks): returns peak, rms and melody-band share
  async renderCheck(key, state, sec = 8) {
    const OAC = window.OfflineAudioContext || window.webkitOfflineAudioContext, sr = 22050, ctx = new OAC(1, sr * sec, sr);
    const a = new Audio(); a.start(ctx); a.setVolume({ volume: 1, music: 1, sfx: 0, muted: false }); a.w1.gn.gain.value = 0; a.w2.gn.gain.value = 0;
    a.mState = state; a.mKey = key; a.barT = 0.05; a.barIdx = 0; a.scoreTick(key, state, sec);
    const buf = await ctx.startRendering(), d = buf.getChannelData(0);
    let peak = 0, sum = 0, lo = 0, hi = 0, band = 0; const a1 = Math.exp(-2 * Math.PI * 1400 / sr), a2 = Math.exp(-2 * Math.PI * 280 / sr);
    for (let i = 0; i < d.length; i++) { const x = d[i]; peak = Math.max(peak, Math.abs(x)); sum += x * x; lo = a1 * lo + (1 - a1) * x; hi = a2 * hi + (1 - a2) * x; const bp = lo - hi; band += bp * bp; }
    return { peak, rms: Math.sqrt(sum / d.length), melodyShare: band / Math.max(1e-12, sum) };
  }
  // breathy end-blown flute
  flute(freq, when, dur, amp = 0.05) {
    const c = this.ctx, t = when;
    const o = c.createOscillator(); o.type = 'sine'; const o2 = c.createOscillator(); o2.type = 'triangle';
    o.frequency.setValueAtTime(freq * 0.94, t); o.frequency.exponentialRampToValueAtTime(freq, t + 0.22); o2.frequency.setValueAtTime(freq * 2 * 0.94, t); o2.frequency.exponentialRampToValueAtTime(freq * 2, t + 0.22);
    const lfo = c.createOscillator(); lfo.frequency.value = 5.2; const lg = c.createGain(); lg.gain.setValueAtTime(0, t); lg.gain.linearRampToValueAtTime(freq * 0.012, t + dur * 0.8); lfo.connect(lg); lg.connect(o.frequency);
    if (dur > 1.4) { o.frequency.setValueAtTime(freq, t + dur - 0.35); o.frequency.exponentialRampToValueAtTime(freq * 0.97, t + dur); }
    const g = c.createGain(), g2 = c.createGain(); g2.gain.value = 0.12; this.env(g, t, 0.18, amp, dur, 0.35);
    const n = c.createBufferSource(); n.buffer = this.noise; const bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = freq * 2.2; bp.Q.value = 1.4; const ng = c.createGain(); this.env(ng, t, 0.06, amp * 0.55, dur, 0.4);
    n.connect(bp); bp.connect(ng); o.connect(g); o2.connect(g2); g2.connect(g); g.connect(this.music); ng.connect(this.music); g.connect(this.verb); ng.connect(this.verb);
    o.start(t); o2.start(t); lfo.start(t); n.start(t, Math.random()); o.stop(t + dur + 0.05); o2.stop(t + dur + 0.05); lfo.stop(t + dur + 0.05); n.stop(t + dur + 0.05);
  }
  // Karplus-Strong koto pluck (buffers cached per pitch)
  // a plucked string is worked out sample by sample, once a note
  string(freq) {
    const c = this.ctx, key = Math.round(freq);
    let buf = this.ks.get(key);
    if (!buf) {
      const sr = c.sampleRate, len = Math.floor(sr * 2.2), N = Math.max(2, Math.round(sr / freq)); buf = c.createBuffer(1, len, sr); const d = buf.getChannelData(0), ring = new Float32Array(N);
      for (let i = 0; i < N; i++) ring[i] = (Math.random() * 2 - 1) * (i < N * 0.5 ? 1 : 0.6);
      let idx = 0; for (let i = 0; i < len; i++) { const a = ring[idx], b = ring[(idx + 1) % N]; const v = 0.4985 * (a + b); ring[idx] = v; d[i] = a; idx = (idx + 1) % N; }
      this.ks.set(key, buf);
    }
    return buf;
  }
  // every string of this chapter's score is made ready on the walk, one at a time, so none is worked out in the middle of a fight
  tune(key, dt) {
    if (this.tuneFor !== key) { this.tuneFor = key; const F = new Set(); for (const st of Object.values(SCORE[key] || {})) for (const k of ['pluck', 'bass']) for (const bar of st[k] || []) for (const e of bar) F.add(freq(e[1])); this.strings = [...F].filter((f) => !this.ks.has(Math.round(f))); this.tuneT = 0.5; }
    if (this.strings.length && (this.tuneT -= dt) <= 0) { this.tuneT = 0.12; this.string(this.strings.pop()); }
  }
  pluck(freq, when, amp = 0.16, bus) {
    const c = this.ctx, buf = this.string(freq);
    const s = c.createBufferSource(); s.buffer = buf; const g = c.createGain(); g.gain.value = amp; const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 3200;
    s.connect(f); f.connect(g); g.connect(bus || this.music); g.connect(this.verb); s.start(when);
  }
  taiko(when, amp = 0.5, low = 1) {
    const c = this.ctx, t = when;
    const o = c.createOscillator(); o.type = 'sine'; o.frequency.setValueAtTime(95 * low, t); o.frequency.exponentialRampToValueAtTime(46 * low, t + 0.35);
    const g = c.createGain(); this.env(g, t, 0.006, amp, 0.7, 0.6); o.connect(g); g.connect(this.sfx); g.connect(this.verb); o.start(t); o.stop(t + 0.75);
    const n = c.createBufferSource(); n.buffer = this.noise; const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 600; const ng = c.createGain(); this.env(ng, t, 0.002, amp * 0.5, 0.12, 0.1);
    n.connect(lp); lp.connect(ng); ng.connect(this.sfx); n.start(t, Math.random()); n.stop(t + 0.15);
  }
  ring(when, base, amp = 0.07, long = 1) {
    const c = this.ctx, t = when;
    for (const [r, d, a] of [[1, 1.4, 1], [2.76, 0.9, 0.55], [5.4, 0.55, 0.35], [8.93, 0.3, 0.2]]) { if (base * r > 16000) continue;
      const o = c.createOscillator(); o.frequency.value = base * r * (1 + (Math.random() - 0.5) * 0.004); const g = c.createGain(); g.gain.setValueAtTime(amp * a, t); g.gain.exponentialRampToValueAtTime(0.0001, t + d * long);
      o.connect(g); g.connect(this.sfx); g.connect(this.verb); o.start(t); o.stop(t + d * long + 0.02);
    }
    this.noiseHit(t, 4000, 0.03, amp * 1.6, 'highpass');
  }
  noiseHit(t, f, dur, amp, type = 'bandpass', q = 1, sweep) {
    const c = this.ctx, n = c.createBufferSource(); n.buffer = this.noise; const b = c.createBiquadFilter(); b.type = type; b.frequency.setValueAtTime(f, t); b.Q.value = q; if (sweep) b.frequency.exponentialRampToValueAtTime(sweep, t + dur);
    const g = c.createGain(); this.env(g, t, Math.min(0.01, dur * 0.3), amp, dur, dur * 0.7); n.connect(b); b.connect(g); g.connect(this.sfx); n.start(t, Math.random() * 1.5); n.stop(t + dur + 0.02);
  }
  step(t, ground, run) {
    const a = run ? 0.06 : 0.04;
    if (ground === 'snow') { for (let i = 0; i < 3; i++) this.noiseHit(t + i * 0.012, 1400 + Math.random() * 600, 0.03, a * 0.8, 'bandpass', 1.5); }
    else if (ground === 'stone') { this.noiseHit(t, 2600, 0.025, a * 0.9, 'bandpass', 3); this.noiseHit(t, 400, 0.04, a * 0.6, 'lowpass'); }
    else if (ground === 'wood') { this.noiseHit(t, 520, 0.07, a * 1.2, 'bandpass', 7); }
    else if (ground === 'earth') { this.noiseHit(t, 320, 0.06, a, 'bandpass', 1.2); }
    else { this.noiseHit(t, 700, 0.05, a * 0.9, 'lowpass'); this.noiseHit(t, 3000, 0.03, a * 0.3, 'highpass'); }
  }
  cue(c, s) {
    if (!this.on || !this.ctx || this.paused) return;
    const t = this.ctx.currentTime + 0.01, C = CHAPTERS[s.ch];
    switch (c.k) {
      // each thing he carries has its own voice in the air and in the wound; a heavy cut is lower and longer
      case 'swing': { const A = ARM_SOUND[c.arm] || ARM_SOUND.sword, big = c.kind === 'slash' ? 1 : 1.55; for (const o of A.air) this.noiseHit(t + o[0], o[1] / (big > 1 ? 1.4 : 1), o[2] * big, o[3], 'bandpass', A.q, o[4]); if (A.drum) this.taiko(t + 0.04, A.drum * big, 0.8); break; }
      case 'cut': { const A = ARM_SOUND[c.kind === 'arrow' ? 'sword' : s.p.arm] || ARM_SOUND.sword; this.noiseHit(t, A.cut[0], A.cut[1], 0.14, 'bandpass', 0.8, A.cut[0] * 0.27); if (A.twice) this.noiseHit(t + 0.045, A.cut[0] * 1.15, A.cut[1], 0.1, 'bandpass', 0.9, A.cut[0] * 0.3); this.taiko(t, A.cut[2], A.cut[3]); break; }
      // the other side: a body winding up, the blow itself, and how it feels to have it go past
      case 'windup': if (c.how === 'wind') this.noiseHit(t, 1500, 0.55, 0.035, 'bandpass', 9, 700); else this.noiseHit(t, 420, 0.16, 0.018, 'bandpass', 0.8, 260); break;
      case 'foeswing': { const m = c.m || 1; this.noiseHit(t, 900 / m, 0.14 + 0.08 * m, 0.05 + 0.04 * m, 'bandpass', 1, 2300 / m); if (c.atk === 'overhead' || c.atk === 'bash') this.taiko(t + 0.03, 0.12 + 0.06 * m, 0.75); break; }
      case 'evade': if (s.cues.some((q) => q.k === 'slip')) break; this.noiseHit(t, 1800, 0.06, 0.09, 'bandpass', 0.9, 900); break;
      case 'vault': this.noiseHit(t, 1800, 0.07, 0.08, 'bandpass', 0.9, 800); break;
      case 'winded': this.noiseHit(t, 760, 0.2, 0.05, 'bandpass', 1.6, 380); break;
      case 'pivot': this.step(t, 'earth', true); break;
      case 'riposte': this.duckT = 0.4; this.ring(t, 1500, 0.06, 1.2); this.noiseHit(t + 0.02, 900, 0.2, 0.2, 'bandpass', 0.7, 200); this.taiko(t, 0.35); break;
      case 'parry': case 'reflect': this.duckT = 0.4; this.ring(t, 1240 + Math.random() * 120, 0.09, 1.6); break;
      case 'deflect': case 'clash': this.ring(t, 900 + Math.random() * 200, 0.05, 0.6); break;
      case 'guardbreak': this.taiko(t, 0.4, 0.8); this.noiseHit(t, 300, 0.25, 0.2, 'lowpass'); break;
      case 'hurt': this.taiko(t, 0.3, 0.7); this.noiseHit(t, 600, 0.15, 0.12, 'bandpass', 1, 200); break;
      // the glint, by its answer: a low bell for the sweep, a drum for the club, the string for the arrow, a clear edge for steel
      case 'tell':
        if (c.how === 'jump') this.ring(t, 330, 0.07, 0.5);
        else if (c.how === 'dodge') this.taiko(t, 0.42, 0.6);
        else if (c.how === 'wind') this.pluck(196, t, 0.1, this.sfx);
        else { this.ring(t, 2900, 0.022, 0.3); this.noiseHit(t, 5000, 0.05, 0.04, 'highpass'); }
        break;
      case 'lesson': this.ring(t, 1500, 0.08, 3); break;
      case 'kill': if (!c.boss) this.pluck(SCALE[(Math.random() * 3) | 0] / 2, t + 0.2, 0.1); break;
      case 'step': this.step(t, C.key === 'snow' ? 'snow' : C.key === 'torii' ? 'stone' : C.key === 'castle' && s.p.x > C.bridge[0] ? 'wood' : C.key === 'terraces' ? 'earth' : 'grass', c.run); break;
      case 'land': this.step(t, 'earth', true); break;
      case 'dodge': this.noiseHit(t, 500, 0.25, 0.06, 'bandpass', 0.8, 1400); break;
      case 'gust': this.noiseHit(t, 300, 2.2, 0.06, 'bandpass', 0.6, 1600); for (let i = 0; i < 3; i++) this.pluck(SCALE[4 + i] || SCALE[5], t + 0.3 + i * 0.22, 0.07); break;
      case 'squall': this.noiseHit(t, 240, 0.7, 0.2, 'bandpass', 0.7, 1900); this.noiseHit(t + 0.05, 900, 0.5, 0.07, 'bandpass', 0.8, 3200); this.pluck(SCALE[4] || SCALE[3], t + 0.06, 0.07); break;
      case 'turned': this.duckT = 0.3; this.noiseHit(t, 2600, 0.16, 0.12, 'bandpass', 1.4, 700); this.ring(t, 1450, 0.05, 0.9); break;
      case 'scattered': case 'knocked': this.noiseHit(t, 1500, 0.07, 0.12, 'bandpass', 3, 500); break;
      case 'slip': this.noiseHit(t, 700, 0.3, 0.1, 'bandpass', 0.9, 2600); this.pluck(SCALE[5], t, 0.05); break;
      case 'crushed': this.taiko(t, 0.45, 0.6); this.noiseHit(t, 420, 0.22, 0.2, 'lowpass'); break;
      case 'domino': this.taiko(t, 0.22, 0.9); break;
      case 'pierced': this.noiseHit(t, 3000, 0.06, 0.1, 'bandpass', 2, 900); break;
      case 'swap': this.noiseHit(t, 1300, 0.09, 0.07, 'bandpass', 2, 2600); this.ring(t + 0.03, { sword: 1700, split: 620, spear: 1050, fans: 2300 }[c.arm] || 1500, 0.03, 0.35); break;
      case 'gift': [0, 3, 5].forEach((k, i) => this.pluck(SCALE[k], t + 0.4 + i * 0.26, 0.12)); break;
      case 'bowstart': this.pluck(SCALE[2], t, 0.1); break;
      case 'blessing': this.pluck(SCALE[0], t, 0.12); this.pluck(SCALE[3], t + 0.3, 0.1); break;
      case 'secret': case 'charm': case 'foxcharm': [0, 2, 3, 5].forEach((k, i) => this.pluck(SCALE[k], t + i * 0.18, 0.1)); break;
      case 'checkpoint': this.pluck(SCALE[5], t, 0.06); break;
      case 'pluck': this.pluck(SCALE[[0, 3, 5][(c.step - 1) % 3]], t, 0.14); break;
      case 'haiku': [5, 3, 2, 0].forEach((k, i) => this.pluck(SCALE[k], t + 0.4 + i * 0.3, 0.12)); break;
      case 'boss': this.taiko(t, 0.3, 0.7); break;
      case 'duel': this.taiko(t, 0.5); this.taiko(t + 0.6, 0.35); this.taiko(t + 1.0, 0.55, 0.85); this.drumT = 2.4; break;
      case 'cine': { const b = c.b; // the grand scenes
        if (b === 'slam') { this.duckT = 1; this.taiko(t, 0.75, 0.55); this.taiko(t + 0.09, 0.4, 0.5); this.noiseHit(t, 240, 0.7, 0.22, 'lowpass'); }
        else if (b === 'stroke') this.noiseHit(t, 700, 0.55, 0.13, 'bandpass', 0.7, 3200);
        else if (b === 'clash') { this.taiko(t, 0.5, 0.9); this.ring(t + 0.02, 1100 + Math.random() * 500, 0.09, 1.3); this.noiseHit(t, 1800, 0.2, 0.14, 'bandpass', 0.7, 400); }
        else if (b === 'grand') { for (let i = 0; i < 7; i++) this.taiko(t + i * 0.15, 0.22 + i * 0.05, 0.7); this.noiseHit(t, 300, 2.2, 0.16, 'bandpass', 0.6, 1500); }
        else if (b === 'gale') { this.taiko(t, 0.8, 0.6); this.noiseHit(t, 500, 1.5, 0.24, 'bandpass', 0.5, 2600); this.ring(t, 520, 0.06, 2.4); }
        else if (b === 'hush') { /* silence is a state of the score now (musicState) */ }
        else if (b === 'rush') { this.duckT = 1.6; this.noiseHit(t, 900, 0.34, 0.2, 'bandpass', 0.6, 4200); this.noiseHit(t + 0.02, 260, 0.3, 0.12, 'lowpass'); } // the loaded brush going over paper
        else if (b === 'bite') { const w = c.arm || 'sword'; this.ring(t, { sword: 1750, split: 560, spear: 1180, fans: 2500 }[w] || 1750, 0.1, w === 'split' ? 2 : 1.4); if (w === 'split') this.taiko(t, 0.7, 0.6); else this.taiko(t, 0.28, 0.9); }
        else if (b === 'body') { this.taiko(t, 0.34, 0.55); this.noiseHit(t, 220, 0.3, 0.12, 'lowpass'); }
        else if (b === 'rushbig') { this.duckT = 4; this.noiseHit(t, 520, 0.6, 0.26, 'bandpass', 0.5, 3600); this.noiseHit(t, 180, 0.55, 0.2, 'lowpass'); }
        else if (b === 'bitebig') { this.taiko(t, 0.85, 0.5); this.ring(t + 0.02, 1500, 0.13, 3.2); this.ring(t + 0.05, 742, 0.06, 3.6); }
        else if (b === 'bodybig') { this.taiko(t, 0.7, 0.42); this.noiseHit(t, 170, 0.8, 0.22, 'lowpass'); this.pluck(SCALE[0] / 2, t + 0.55, 0.12); }
        else if (b === 'wipe') { this.noiseHit(t, 620, 0.42, 0.16, 'bandpass', 0.6, 3000); }
        else if (b === 'still') this.duckT = 1; // the breath before the cut
        else if (b === 'drum') { this.taiko(t, 0.5, 0.6); }
        else if (b === 'cut') { this.duckT = 2; this.ring(t, 1900, 0.14, 2.6); this.noiseHit(t, 5200, 0.22, 0.2, 'bandpass', 0.6, 700); }
        else if (b === 'break') { this.taiko(t, 0.8, 0.5); this.noiseHit(t, 260, 0.9, 0.2, 'lowpass'); this.pluck(SCALE[0], t + 0.7, 0.14); this.pluck(SCALE[2], t + 1.1, 0.12); }
        else if (b === 'sheathe') { this.noiseHit(t - 0, 2400, 0.3, 0.06, 'bandpass', 2, 3600); this.ring(t + 0.42, 2300, 0.05, 0.5); this.taiko(t + 0.44, 0.25, 1.2); }
        break; }
      case 'phase2': this.taiko(t, 0.6, 0.75); this.ring(t + 0.1, 700, 0.05, 1.5); break;
      case 'standoff': this.taiko(t, 0.3, 0.8); break;
      case 'sodraw': this.ring(t, 1800, 0.06, 0.8); break;
      case 'socut': this.duckT = 0.6; this.ring(t, 1350, 0.12, 2.2); this.noiseHit(t, 2000, 0.3, 0.12, 'bandpass', 0.6, 300); break;
      case 'sofail': this.taiko(t, 0.35, 0.7); break;
      case 'sowon': this.pluck(SCALE[0], t + 0.4, 0.12); this.pluck(SCALE[2], t + 0.6, 0.1); break;
      case 'death': this.taiko(t, 0.5, 0.6); this.pluck(SCALE[1], t + 0.3, 0.12); this.pluck(SCALE[0] / 2, t + 0.5, 0.12); break;
      case 'chapter': this.pending = 'calm'; this.mState = 'restart'; break;
      case 'shoot': this.noiseHit(t, 2400, 0.08, 0.05, 'bandpass', 2, 800); break;
      case 'heal': this.pluck(SCALE[3], t, 0.09); this.pluck(SCALE[5], t + 0.15, 0.08); break;
      case 'counter': this.ring(t, 1700, 0.07, 1.0); break;
    }
  }
  update(s, dt, screen) {
    if (!this.on || !this.ctx || this.paused) return;
    const c = this.ctx, t = c.currentTime; this.t += dt;
    const standoff = s.phase === 'standoff' && s.so && s.so.st !== 'walk';
    const quiet = standoff ? 0.08 : s.phase === 'haiku' ? 0.6 : s.phase === 'dead' ? 0.3 : this.scene === 'fall' || this.scene === 'kill' || this.scene === 'ran' ? 0.25 : 1;
    this.duck += (quiet - this.duck) * Math.min(1, dt * (standoff ? 3 : 1));
    const w = Math.abs(s.wind.w), gust = Math.max(s.wind.gust || 0, (this.extGust || 0) * 0.8); // the wind sound swells with each visible gust
    this.w1.gn.gain.setTargetAtTime((0.025 + w * 0.06 + gust * 0.05) * this.duck, t, 0.3); this.w1.b.frequency.setTargetAtTime(320 + w * 500 + gust * 400, t, 0.4);
    this.w2.gn.gain.setTargetAtTime((0.004 + gust * 0.018 + Math.max(0, w - 0.6) * 0.012) * this.duck, t, 0.3); this.w2.b.frequency.setTargetAtTime(1500 + w * 900 + Math.sin(this.t * 0.7) * 200, t, 0.5);
    this.music.gain.setTargetAtTime(this.vol.music * 0.8, t, 0.3);
    // the score: one theme, the chapter's arrangement, the state of the game; ducked under narration
    this.tune(CHAPTERS[s.ch].key, dt); this.scoreTick(CHAPTERS[s.ch].key, screen === 'title' ? 'calm' : this.musicState(s), 0.3);
    const duck = this.duckT > 0 ? (this.scene || s.phase === 'narr' || s.phase === 'ending' ? 0.3 : 0.65) : 1; if (this.duckT > 0) this.duckT -= dt;
    this.duckG.gain.setTargetAtTime(duck, t, 0.08);
    // that night has a sound of its own: the roof burning, near or far, and the odd beam letting go
    const S = s.phase === 'narr' || s.phase === 'ending' ? storyOf(s) : null, now = S && S.scenes.find((q) => s.pt >= q[1] && s.pt < q[2]), heat = !now || screen !== 'play' || (!s.prologue && s.phase === 'narr' && s.pt > S.lines[1][2]) ? 0 : { prologue_ferry: 0.35, night1: 1, night2: 0.7, night3: 0.3, night5: 0.9 }[now[0]] || 0;
    this.fire.gn.gain.setTargetAtTime(heat * 0.09, t, 0.4); if (heat && Math.random() < dt * 9 * heat) this.noiseHit(t, 1500 + Math.random() * 2600, 0.02 + Math.random() * 0.03, 0.05 * heat * Math.random(), 'bandpass', 2); if (heat > 0.6 && Math.random() < dt * 0.25) this.taiko(t, 0.12, 0.6);
  }
}
