// The deck, what is heard (components/Deck.jsx): our own beat, the crackle of the needle and a scratch, all worked out here and
// nothing fetched. A song of YouTube's cannot be reached by a page: over that one only the scratch is ours, and the song is turned down for as long.
import { TAU, glide } from './deck.js';

export const BPM = 100, BARS = 8, /* three beats to one turn of the record */ RATE = 32000, LOOP = (BARS * 4 * 60) / BPM;

const LEVEL = 0.56; // as loud as the game's own tracks, so nothing jumps when the garage takes over

/** The three sounds, mono, at the rate asked for. It leans on nothing outside itself, because it is sent to a worker as text */
export function renderDeck(rate) {
  const bpm = 100, bars = 8, N = Math.round(((bars * 4 * 60) / bpm) * rate), beat = new Float32Array(N), step = 60 / bpm / 4, TWO = Math.PI * 2;
  let seed = 7; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }, hz = (m) => 440 * 2 ** ((m - 69) / 12);
  const at = (bar, s) => (bar * 16 + s + (s % 2 ? 0.2 : 0)) * step; // the sixteenths in between come a little late: that is the sway of it
  const put = (t, len, f) => { const a = Math.round(t * rate), n = Math.round(len * rate); for (let i = 0; i < n; i++) beat[(a + i) % N] += f(i / rate, i); }; // what rings on over the end is there at the start
  // drums, a little worn
  const kicks = [[0, 7, 10], [0, 3, 10], [0, 7, 10], [0, 6, 10, 13], [0, 7, 10], [0, 3, 10, 15], [0, 7, 10], [0, 6, 9]], pump = new Float32Array(N);
  kicks.forEach((l, b) => l.forEach((s, i) => { let ph = 0; const v = i ? 0.72 : 0.92, t = at(b, s); put(t, 0.34, (x) => { ph += (TWO * (46 + 88 * Math.exp(-x * 34))) / rate; return v * Math.sin(ph) * Math.exp(-x * 9) * Math.min(1, x * 900); }); const a = Math.round(t * rate); for (let k = 0; k < rate * 0.3; k++) { const q = (a + k) % N; pump[q] = Math.max(pump[q], Math.exp((-k / rate) * 11)); } }));
  for (let b = 0; b < bars; b++) {
    for (const [s, v] of [[4, 0.5], [12, 0.54], [15, 0.1], ...(b === 7 ? [[10, 0.12], [13, 0.2], [14, 0.3]] : [])]) { let lp = 0, was = 0; put(at(b, s) + 0.012, 0.24, (x) => { const w = rnd() * 2 - 1; lp += (w - lp) * 0.34; const hp = lp - was; was += (lp - was) * 0.09; return v * (hp * 1.5 * Math.exp(-x * 17) + 0.42 * Math.sin(TWO * 182 * x) * Math.exp(-x * 24)); }); }
    for (let s = 0; s < 16; s++) { const v = s % 4 === 2 ? 0.13 : s % 2 ? 0.035 + 0.03 * rnd() : 0.08; let was = 0; put(at(b, s), s % 16 === 14 ? 0.16 : 0.05, (x) => { const w = rnd() * 2 - 1, h = w - was; was = w; return v * h * Math.exp(-x * (s % 16 === 14 ? 20 : 70)); }); }
  }
  // soft keys: two sines, one bending the other, and a slow tremble
  const chords = [[51, 55, 58, 62], [56, 60, 63, 70], [55, 58, 62, 65], [53, 58, 60, 65]], keys = new Float32Array(N);
  const key = (t, m, len, v, bend) => { const f = hz(m) * (1 + (rnd() - 0.5) * 0.0022), a = Math.round(t * rate), n = Math.round(len * rate); for (let i = 0; i < n; i++) { const x = i / rate, e = Math.min(1, x * 130) * Math.exp(-x * 1.5) * Math.min(1, (len - x) * 9); keys[(a + i) % N] += v * e * (1 + 0.14 * Math.sin(TWO * 4.6 * x)) * Math.sin(TWO * f * x + bend * Math.exp(-x * 5) * Math.sin(TWO * f * 2 * x)); } };
  for (let b = 0; b < bars; b++) { const c = chords[b % 4]; c.forEach((m, i) => { key(at(b, 0) + i * 0.013, m, 1.75, 0.115, 0.8); key(at(b, 11) + i * 0.007, m, 0.62, 0.075, 1.1); }); }
  for (const [b, s, m, v] of [[0, 6, 74, 0.09], [0, 8, 70, 0.1], [0, 13, 67, 0.07], [1, 6, 72, 0.08], [2, 4, 74, 0.07], [2, 6, 77, 0.1], [2, 9, 74, 0.08], [3, 6, 72, 0.09], [3, 10, 70, 0.08], /* the answer, lower and with more air */ [4, 10, 67, 0.09], [4, 13, 70, 0.08], [5, 4, 68, 0.09], [5, 9, 72, 0.07], [6, 6, 70, 0.09], [6, 8, 65, 0.1], [6, 14, 67, 0.08], [7, 4, 77, 0.08], [7, 7, 74, 0.08]]) key(at(b, s), m, 0.9, v, 1.9);
  // the bass: round, and a shade behind the beat
  [[[0, 36, 5], [7, 36, 2], [10, 43, 3], [14, 34, 2]], [[0, 32, 5], [7, 32, 2], [10, 39, 4]], [[0, 31, 4], [6, 31, 2], [10, 38, 3], [14, 33, 2]], [[0, 34, 5], [7, 34, 2], [10, 41, 2], [13, 35, 3]]].forEach((l, b) => [b, b + 4].forEach((q) => l.forEach(([s, m, d]) => { const f = hz(m), len = d * step; put(at(q, s) + 0.008, len + 0.06, (x) => { const e = Math.min(1, x * 160) * Math.min(1, Math.max(0, (len + 0.06 - x) * 18)), p = TWO * f * x; return 0.44 * e * (Math.sin(p) + 0.3 * Math.sin(2 * p) * Math.exp(-x * 5) + 0.1 * Math.sin(3 * p) * Math.exp(-x * 9)); }); })));
  let top = 0; for (let i = 0; i < N; i++) { beat[i] = Math.tanh((beat[i] + keys[i] * 1.5) * (1 - 0.3 * pump[i] * (keys[i] ? 1 : 0)) * 1.15); top = Math.max(top, Math.abs(beat[i])); }
  for (let i = 0; i < N; i++) beat[i] *= 0.86 / top;
  // dust in the groove: a breath of noise, and small clicks of every size
  const dust = new Float32Array(Math.round(rate * 3)); let lp = 0; for (let i = 0; i < dust.length; i++) { lp += ((rnd() * 2 - 1) - lp) * 0.2; dust[i] = lp * 0.03; }
  for (let n = 0; n < 74; n++) { const a = Math.floor(rnd() * dust.length), v = 0.06 + 0.5 * rnd() ** 5, w = 5 + rnd() * 22; for (let i = 0; i < w * 5; i++) dust[(a + i) % dust.length] += v * (rnd() * 2 - 1) * Math.exp(-i / w); }
  // the scratch: half a turn long, a voice like a horn that opens and shuts, and a rasp
  const S = Math.round(rate * 0.9), scratch = new Float32Array(S); let b1 = 0, b2 = 0; for (let i = 0; i < S; i++) { const x = i / rate, u = (i / S) * 2 % 1, e = Math.sin(Math.PI * u) ** 0.7, saw = ((x * 233.08) % 1) * 2 - 1 + ((x * 349.23) % 1) - 0.5, w = 0.1 + 0.32 * Math.sin(Math.PI * u) ** 2; b1 += (saw + (rnd() * 2 - 1) * 0.5 - b1 - b2 * 0.7) * w; b2 += b1 * w; scratch[i] = Math.tanh(b2 * 0.8) * e * 0.6; }
  return { beat, dust, scratch };
}

/** the same on a thread of its own, so the loading does not wait for it. Where that is not allowed: here, after a pause */
function apart(rate, asks) {
  return new Promise((ok) => {
    const here = () => { asks.t = setTimeout(() => ok(renderDeck(rate)), 60); };
    try {
      const url = URL.createObjectURL(new Blob([`onmessage=(e)=>{const r=(${renderDeck})(e.data);postMessage(r,[r.beat.buffer,r.dust.buffer,r.scratch.buffer])}`], { type: 'text/javascript' })), w = new Worker(url);
      asks.end = () => { w.terminate(); URL.revokeObjectURL(url); };
      w.onmessage = (e) => { asks.end(); asks.end = null; ok(e.data); }; w.onerror = () => { asks.end?.(); asks.end = null; here(); }; w.postMessage(rate);
    } catch { here(); }
  });
}

/** one sound as it lies under the needle: it runs forwards and backwards at the speed of the hand, and once let go it finds back to its own speed.
    A browser plays no buffer backwards, so there is a second one, turned round */
function groove(ac, data, out) {
  const buf = ac.createBuffer(1, data.length, RATE), len = data.length / RATE, speed = ac.createGain(); buf.getChannelData(0).set(data); speed.gain.value = 0; speed.connect(out);
  let back = null, src = null, next = null, sign = 0, p0 = 0, v0 = 0, t0 = 0, free = false, goal = 1;
  const wrap = (p) => ((p % len) + len) % len, pos = (t = ac.currentTime) => wrap(p0 + (free ? glide(0, v0, t - t0, goal) : v0 * (t - t0)));
  const turned = () => { if (!back) { back = ac.createBuffer(1, data.length, RATE); const d = back.getChannelData(0); for (let i = 0, n = data.length; i < n; i++) d[i] = data[n - 1 - i]; } return back; };
  const run = (s, when, p, rate) => { const n = ac.createBufferSource(); n.buffer = s > 0 ? buf : turned(); n.loop = true; n.playbackRate.setValueAtTime(rate, when); n.connect(speed); n.start(when, s > 0 ? wrap(p) : wrap(len - p)); return n; };
  const drop = (n) => { try { n?.stop(); n?.disconnect(); } catch { /* it had not begun */ } }, loud = (v, t, k = 0.01) => { speed.gain.cancelScheduledValues(t); speed.gain.setTargetAtTime(Math.min(1, Math.abs(v) * 2.2), t, k); };
  const g = {
    pos,
    /** at the speed of the hand: 1 = as it was made, below nought = backwards */
    hand(v) { const t = ac.currentTime, p = pos(t), s = v < 0 ? -1 : 1; drop(next); next = null; if (s !== sign || !src) { drop(src); src = run(s, t, p, Math.abs(v)); sign = s; } else { src.playbackRate.cancelScheduledValues(t); src.playbackRate.setTargetAtTime(Math.abs(v), t, 0.012); } p0 = p; v0 = v; t0 = t; free = false; loud(v, t); },
    /** let go at speed v */
    free(v = 1) {
      const t = ac.currentTime, p = pos(t); drop(next); next = null; const over = v < 0 ? TAU * Math.log(1 - v) : 0; // when it stands still on its way back
      if (v < 0) { if (sign >= 0 || !src) { drop(src); src = run(-1, t, p, -v); } else src.playbackRate.cancelScheduledValues(t); src.playbackRate.setValueAtTime(-v, t); src.playbackRate.setTargetAtTime(0, t, TAU / 2.2); src.stop(t + over); next = run(1, t + over, p + glide(0, v, over), 0.001); next.playbackRate.setTargetAtTime(1, t + over, TAU); src = next; next = null; sign = 1; } else { if (sign <= 0 || !src) { drop(src); src = run(1, t, p, v); sign = 1; } src.playbackRate.cancelScheduledValues(t); src.playbackRate.setTargetAtTime(1, t, TAU); }
      p0 = p; v0 = v; t0 = t; free = true; goal = 1; loud(1, t, 0.06);
    },
    /** switched off, the sound sinks with the record until both stand still; switched on again it comes back up from there */
    halt(on) { const t = ac.currentTime, p = pos(t); drop(next); next = null; if (!src || sign <= 0) { drop(src); src = run(1, t, p, on ? 1 : 0.001); sign = 1; } src.playbackRate.cancelScheduledValues(t); src.playbackRate.setTargetAtTime(on ? 0 : 1, t, TAU); p0 = p; v0 = on ? 1 : 0; t0 = t; free = true; goal = on ? 0 : 1; loud(on ? 0 : 1, on ? t + TAU * 1.4 : t, on ? 0.2 : 0.06); },
    /** the needle is put down somewhere else */
    seek(s) { const t = ac.currentTime; drop(next); next = null; drop(src); p0 = wrap(s); src = run(1, t, p0, 1); sign = 1; v0 = 1; t0 = t; free = true; goal = 1; loud(1, t); },
    /** the same sixteenth over and over, while the record runs on underneath */
    stutter(on) { if (!src || sign < 0) return; if (!free) { if (!on) src.loopStart = src.loopEnd = 0; /* under a hand: only let the whole of it run again */ return; } const p = pos(); if (on) { const k = 60 / BPM / 4, a = Math.floor(p / k) * k; src.loopStart = a; src.loopEnd = Math.min(len, a + k); } else { drop(src); src = run(1, ac.currentTime, p, 1); } },
    stop() { drop(src); drop(next); src = next = null; sign = 0; speed.disconnect(); },
  };
  return g;
}

/** Everything that sounds on the deck. Nothing is made before unlock(), which has to come straight from a tap or a key.
    set({ sound, music, volume }): what the game's settings say. sound = effects, music = the beat */
export function createDeckSound({ open = () => { const AC = window.AudioContext || window.webkitAudioContext; return AC ? new AC() : null; }, render = apart } = {}) {
  let ac = null, made = null, n = null, beat = null, dust = null, scratch = null, dead = false, want = false, over = false, dusty = 0, end = 0, cfg = { sound: true, music: true, volume: 0.7 }, hid = false, up = false; const asks = {};
  const to = (p, v, k = 0.03) => { if (ac) { p.cancelScheduledValues(ac.currentTime); p.setTargetAtTime(v, ac.currentTime, k); } };
  const level = () => { if (!n) return; to(n.beat.gain, want && cfg.music && !up ? LEVEL : 0, want ? 0.03 : 0.018); to(n.dust.gain, cfg.sound && !up ? dusty : 0, 0.08); to(n.all.gain, Math.max(0, Math.min(1, cfg.volume)), 0.03); };
  const see = () => { if (!ac) return; if (document.hidden) { if (ac.state === 'running') { hid = true; ac.suspend(); } } else if (hid) { hid = false; ac.resume(); } };
  const fill = () => { if (dead || !made || !ac) return; if (!dust) { dust = groove(ac, made.dust, n.dust); dust.free(1); } if (want && cfg.music && !beat) { beat = groove(ac, made.beat, n.beat); beat.free(1); } level(); };
  const close = () => { clearTimeout(end); document.removeEventListener('visibilitychange', see); clearTimeout(asks.t); clearTimeout(asks.b); asks.end?.(); asks.end = null; for (const g of [beat, dust, scratch]) g?.stop(); beat = dust = scratch = null; if (ac) ac.close()?.catch?.(() => {}); ac = null; n = null; made = null; dead = true; };
  return {
    unlock() {
      if (dead) return; if (ac) { if (ac.state !== 'running' && !document.hidden) ac.resume()?.catch?.(() => {}); return; }
      ac = open(); if (!ac) return; ac.resume?.()?.catch?.(() => {}); const G = (v, out) => { const g = ac.createGain(); g.gain.value = v; g.connect(out); return g; }, F = (type, f, out) => { const q = ac.createBiquadFilter(); q.type = type; q.frequency.value = f; q.connect(out); return q; };
      const lid = ac.createDynamicsCompressor(); lid.threshold.value = -10; lid.ratio.value = 6; { const soft = ac.createWaveShaper(), c = new Float32Array(2049); for (let i = 0; i < 2049; i++) { const x = (i / 1024 - 1) * 4, a = Math.abs(x); c[i] = Math.sign(x) * (a < 0.6 ? a : 0.6 + 0.35 * Math.tanh((a - 0.6) / 0.35)); } soft.curve = c; soft.connect(ac.destination); lid.connect(G(0.25, soft)); } /* bends before it breaks, like the game's own (game/audio.js) */ const all = G(0, lid), low = F('lowshelf', 130, all), cut = F('lowpass', 19000, low); n = { all, low, cut, beat: G(0, cut), dust: G(0, all), scratch: G(0, all) };
      document.addEventListener('visibilitychange', see); level(); render(RATE, asks).then((m) => { made = m; fill(); });
    },
    set(c) { cfg = { ...cfg, ...c }; if (!cfg.music) { beat?.stop(); beat = null; } fill(); level(); },
    /** the needle comes down: a soft knock, then the crackle, as loud as v */
    knock() { if (!ac || !cfg.sound) return; const t = ac.currentTime, o = ac.createOscillator(), g = ac.createGain(); o.frequency.setValueAtTime(96, t); o.frequency.exponentialRampToValueAtTime(42, t + 0.09); g.gain.setValueAtTime(0.42, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.13); o.connect(g); g.connect(n.all); o.start(t); o.stop(t + 0.15); },
    dust(v) { dusty = v; level(); },
    /** the needle is in somebody's hand: the record turns on without a sound */
    lift(on) { up = on; level(); },
    /** the deck is switched off under our beat, and on again */
    halt(on) { beat?.halt(on); },
    seek(s) { beat?.seek(s); },
    /** our own beat, from its first bar. slow: it runs down like a deck that is switched off */
    play(on, slow = false) { if (on === want) return; want = on; if (!on && beat && slow && ac) { const b = beat; beat = null; b.halt(true); clearTimeout(asks.b); asks.b = setTimeout(() => { b.stop(); level(); }, 900); return; } if (!on && beat) { const b = beat; beat = null; if (ac) { level(); asks.b = setTimeout(() => b.stop(), 90); } else b.stop(); return; } fill(); },
    playing: () => want && !!beat && cfg.music, pos: () => (beat ? beat.pos() : 0),
    hand(v) { if (!ac || over) return; if (beat) { beat.hand(v); return; } if (!made || !cfg.sound) return; scratch ||= groove(ac, made.scratch, n.scratch); scratch.hand(v); to(n.scratch.gain, 0.62, 0.01); },
    free(v) { if (!ac) return; if (beat) beat.free(v); if (scratch) { to(n.scratch.gain, 0, 0.05); scratch.hand(Math.max(-2, Math.min(2, v)) * 0.4); } },
    pad(k, on) { if (!n || !beat) return; if (k === 'filter') to(n.cut.frequency, on ? 420 : 19000, on ? 0.09 : 0.05); if (k === 'bass') to(n.low.gain, on ? 7 : 0, 0.03); if (k === 'stutter') beat.stutter(on); },
    /** the game takes over: everything runs out over so many seconds, and the audio of the deck is closed. done() afterwards */
    leave(s, done) { if (dead || over) return; over = true; if (!ac) { close(); done?.(); return; } const t = ac.currentTime, g = n.all.gain; g.cancelScheduledValues(t); g.setValueAtTime(g.value, t); g.linearRampToValueAtTime(0, t + s); clearTimeout(end); end = setTimeout(() => { close(); done?.(); }, s * 1000 + 60); },
    /** the same at once: the game's own music has begun */
    cut() { if (!ac || dead) return; to(n.all.gain, 0, 0.012); clearTimeout(end); end = setTimeout(close, 60); },
    destroy: close, dead: () => dead,
  };
}

/** Who plays: the song that was asked for, or our own beat when there is none, and never both. songs = the game's one player (game/songs.js), sound = the above.
    ask(id, link) puts the choice to the game and starts the song there; false if it could not */
export function createDJ({ songs, sound, ask, tell = () => {}, patience = 6000, line = () => navigator.onLine !== false }) {
  let at = 'none', was = '', t = 0, off = null, ducked = false, vol = 0.7; // none | wait (a song is on its way) | fill (our beat, until it comes) | song | beat | hush
  const go = (s) => { if (s !== at) { if (s === 'hush') was = at; at = s; tell(s); } }; // was: what a pause has stopped, so that it can go on
  const hear = () => { if (!songs) return; const s = songs.state(); if (at === 'hush' && was === 'song' && s === 'playing') { go('song'); return; } if (!/wait|fill|song/.test(at)) return; if (songs.seen?.() === 'advert') { clearTimeout(t); if (at === 'fill') { sound.play(false); go('wait'); } return; } /* somebody else is speaking: our beat stays out of it */ if (s === 'playing') { clearTimeout(t); sound.play(false); sound.dust(0); go('song'); } else if (s === 'idle' && !songs.wanted()) { clearTimeout(t); sound.dust(0.12); sound.play(true); go('beat'); } else if (s === 'paused' && at === 'song') go('hush'); };
  const duck = (on, to = 0.22) => { if (on === ducked || (on && at !== 'song')) return; ducked = on; songs?.volume(on ? vol * to : vol); };
  return {
    state: () => at,
    /** drop the needle on this one. Straight from a tap or a key. v = one song of that artist's */
    play(id, link, music = true, v) {
      const on = [at, was]; clearTimeout(t); off ||= songs?.on(hear) || null; sound.unlock(); at = 'none'; was = '';
      if (!music) { sound.play(false); sound.dust(0.3); go('hush'); return true; }
      if (id === 'house' || !songs || !line()) { if (id === 'house') ask(id); sound.dust(0.12); sound.play(true); go('beat'); return true; }
      const late = () => { t = setTimeout(() => { if (at === 'wait') { sound.dust(0.12); sound.play(true); go('fill'); } }, typeof patience === 'function' ? patience() : patience); };
      if (ask(id, link, v) === false) { [at, was] = on; if (at === 'wait') late(); return false; } /* no link at all: what was on stays on */ sound.play(false); sound.dust(0.5); go('wait'); late(); hear(); return true;
    },
    /** the deck is opened over a song that plays already, or has been stopped halfway: nothing changes, it is only looked after from now on */
    adopt() { const s = songs?.state(); if (!/playing|loading|paused/.test(s)) return false; off ||= songs.on(hear); if (s === 'paused') { at = 'song'; go('hush'); } else go(s === 'playing' ? 'song' : 'wait'); return true; },
    /** the needle up: a song stops where it is, our beat runs down */
    pause() { clearTimeout(t); if (at === 'beat') { sound.halt(true); sound.dust(0); go('hush'); } else if (/wait|fill|song/.test(at)) { at = 'song'; go('hush'); sound.play(false); sound.dust(0); songs.pause(); } },
    /** and down again in the same place. False if nothing was playing */
    resume() { if (at !== 'hush' || !was) return false; sound.unlock(); if (was === 'beat') { sound.halt(false); sound.dust(0.12); go('beat'); } else { go('song'); songs.play(); } return true; },
    /** the arm goes home */
    stop() { clearTimeout(t); if (at === 'none') return; sound.play(false, true); sound.dust(0); if (was === 'song' || /wait|fill|song/.test(at)) songs?.stop?.(); at = 'none'; was = ''; tell('none'); },
    volume(v) { vol = v; },
    /** a hand on the record: a song of YouTube's is turned down under our scratch */
    duck,
    /** into the game: the song plays on, our beat goes. A song that starts meanwhile, or the first press in the game, ends it at once */
    leave() {
      clearTimeout(t); duck(false); if (at !== 'beat' && at !== 'fill') { off?.(); off = null; sound.leave(0.15); return; }
      off?.(); off = null; let mine = null; const stop = () => { mine?.(); window.removeEventListener('pointerdown', cut, true); window.removeEventListener('keydown', cut, true); }, cut = () => { stop(); sound.cut(); }; mine = songs?.on(() => { if (songs.state() === 'playing') cut(); });
      window.addEventListener('pointerdown', cut, true); window.addEventListener('keydown', cut, true); sound.leave(1, stop); go('hush');
    },
    destroy() { clearTimeout(t); duck(false); off?.(); off = null; },
  };
}
