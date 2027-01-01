// The page in front of the game (pages/Play.jsx): the record (components/Deck.jsx) and the songs' player stand there from the first picture on, the game itself (Shell.jsx)
// comes a second or three later. This is the one thing both of them hold: what the settings say, how far the game is, and who plays. The game takes the settings over when it comes.
import { createSongs, ARTISTS } from './songs.js';
import { parseYT, opened, listOf } from './tunes.js';
import { getRaceConfig, setRaceConfig } from '../lib/store.js';
import { lined, merge } from './line.js';

export const coarse = () => typeof window !== 'undefined' && (navigator.maxTouchPoints > 0) && !!window.matchMedia?.('(pointer: coarse)').matches;

/** plain: the record player on a page of its own. It belongs to the ordinary choice, whichever lobby was left on */
export function createFront({ make = createSongs, read = getRaceConfig, keep = setRaceConfig, plain = false } = {}) {
  const heard = (c) => (plain ? c : lined(c));
  // ready: the garage can be driven. off: there is no picture and none is coming. wait: the record still stands before everything. side: it is there to stay at, over the garage. here: the game has come
  const first = opened(read()); let was = null; // was: what was playing when the other world of the lobby was switched on
  let at = { cfg: first, songs: null, ready: false, off: false, wait: !first.line?.on /* that world has no record in front of it */, side: false, here: false }, asked = '', step = 0, there = !plain && /[?&]light=/.test(globalThis.window?.location?.hash || '') /* straight into a race of light by its address: its songs, until somebody picks others */; const subs = new Set();
  const set = (p) => { if (Object.keys(p).every((k) => p[k] === at[k])) return; at = { ...at, ...p }; subs.forEach((f) => f()); };
  const own = { update: (p) => { const cfg = plain ? { ...at.cfg, ...p } : merge(at.cfg, p); keep(cfg); set({ cfg }); }, gone: () => {}, picked: () => {}, records: () => {} }; let game = own;
  const front = {
    get: () => at, set, on: (f) => { subs.add(f); return () => subs.delete(f); },
    came: null, deck: { current: null }, gone: 0, // gone: when YouTube last did not answer
    /** how far the loading is, 0 to 1 */ step(v) { step = v; front.deck.current?.step(v); }, far: () => step,
    /** the player, there from the first moment, so that a tap long before the game is one the song may start from */
    open() {
      const songs = make({ onRefused: () => game.update({ radio: 'songs' }), onRoll: (artist) => game.update({ artist }), onGone: () => { front.gone = performance.now(); game.gone(); } }); asked = ''; set({ songs }); songs.shuffle(!!heard(at.cfg).shuffle); front.use(heard(at.cfg)); songs.volume(at.cfg.volume);
      return () => { songs.destroy(); set({ songs: null }); };
    },
    /** a word for the settings, whoever keeps them now */ update: (p) => game.update(p),
    /** just playing records: the deck comes over the garage, or goes again. last: what was playing then, 'song', 'beat' or nothing */
    records(on, last) { if (on === at.side || (on && !at.songs)) return; front.came = null; set({ side: on }); game.records(on, last); },
    /** the same out of the loading: whoever wants to stay with the record does not have to go through the garage. came: what was on */
    stay(came) { front.came = came; set({ wait: false, side: true }); game.records(true); },
    /** the game is here: { update, gone, picked, records }. It keeps the settings from now on and says so with set({ cfg }) */
    join(g) { game = { ...own, ...g }; set({ here: true }); return () => { game = own; set({ here: false }); }; },
    /** the list the settings ask for. The same again is nothing new: a list YouTube has refused is not put on twice */
    use(c, v) { if (there && c.artist !== 'line') c = { ...c, ...lined({ ...c, line: { ...c.line, on: true } }), volume: c.volume }; const k = [c.radio, c.radioLink, c.artist].join('|'); if (k === asked) return false; asked = k; return at.songs?.use(c.radio === 'link' ? parseYT(c.radioLink || '') : null, listOf(c, ARTISTS[0].id), v); },
    /** the switch in the garage: that world has a list of its own, and what played before comes back as it was, the song, the second and the silence. c = the settings as they are from now on */
    line(on, c) {
      const s = at.songs; if (!s) return; if (on) { was = { v: s.song().v, t: s.song().list ? 0 : s.time?.().t || 0 /* a playlist begins anew: a second of one song is none of another */, play: s.wanted() }; s.shuffle(false); front.use(lined(c)); if (lined(c).music && !s.wanted()) s.play(); return; }
      const w = was, ours = c.music && ['songs', 'link'].includes(c.radio), goes = ours && (w?.play || s.wanted()) /* music was on, here or over there: it goes on */; was = null; if (!goes) s.pause(); s.shuffle(!!c.shuffle); front.use(c, w?.v); if (goes && !s.wanted()) s.play(); /* it was put on hold over there, not here */ if (w?.play && w.t > 5) { let off = null; off = s.on(() => { if (s.state() === 'playing') { off?.(); off = null; if (s.song().v === w.v) s.seek(w.t); } }); }
    },
    /** any YouTube link, a video or a playlist. Nothing at all = back to our list. False if it is not a link */
    tune(url) {
      there = false; const L = url ? parseYT(url) : null; if (url && !L) return false; const p = url ? { music: true, radio: 'link', radioLink: url } : { music: true, radio: 'songs' };
      asked = ''; const on = front.use({ ...at.cfg, ...p }); game.update(p); if (!on) at.songs?.play(); return true;
    },
    /** the songs in an order of their own, or as they are written; kept like every other choice */
    shuffle(on) { at.songs?.shuffle(on); game.update({ shuffle: on }); },
    /** a sleeve out of the crate: one artist's songs or one playlist (v = this one of them), our own beat ('house': the game then plays its own tracks) or a link */
    pick(id, url, v) {
      front.gone = 0; there = false; game.picked(); if (id === 'link') return front.tune(url || at.cfg.radioLink || '-'); if (id === 'house') { if (at.songs?.wanted()) at.songs.pause(); game.update({ music: true, radio: 'synth' }); return true; }
      const p = { music: true, radio: 'songs', artist: id }; asked = ''; const on = front.use({ ...at.cfg, ...p }, v); game.update(p); if (v) { if (!on) at.songs?.at(v); } else if (at.songs && at.songs.state() !== 'playing') at.songs.play(); return true;
    },
  };
  return front;
}
