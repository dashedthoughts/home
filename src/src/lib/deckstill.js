// The first picture of #/play, painted by the page itself while everything else is still on its way (build.mjs puts this into index.html): the record, already turning.
// The real deck (components/Deck.jsx) lays itself over it line by line, so all of this is drawn by what the deck is drawn with. Keep it small: every page carries it.
import { TURN, layout, notch, vinyl } from './deck.js';
import { deck } from './deckart.js';
import { opened, choiceOf } from '../game/tunes.js';

/** artists: those of game/songs.js, from build.mjs. The songs themselves are not needed here */
export function show(artists) {
  let c = {}; try { c = JSON.parse(localStorage.getItem('nc2:redline')) || {}; } catch { /* no storage, or nonsense in it */ } if (c.line?.on) return; // the other world of the lobby opens without the record
  const L = layout(innerWidth, innerHeight, notch()), e = document.createElement('div'), phone = navigator.maxTouchPoints > 0 && matchMedia('(pointer: coarse)').matches; e.id = 'still'; e.className = 'dk-home'; e.setAttribute('aria-hidden', 'true');
  e.innerHTML = deck(L, { artists, choice: choiceOf(opened(c), artists[0].id), phone }); document.body.append(e);
  // the record runs by the page's own clock, here and in the deck: whoever takes over finds it where it stands
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) { const a = e.querySelector('.dk-turn').animate?.([{ transform: 'rotate(0deg)' }, { transform: 'rotate(360deg)' }], { duration: TURN, iterations: Infinity }); if (a) a.startTime = 0; }
  e.onclick = (q) => { const b = q.target.closest('.dk-sleeve, .dk-skip, .dk-grab'); if (b) e.dataset.tap = b.dataset.id || (b.className === 'dk-skip' ? 'skip' : 'disc'); }; // a hand quicker than the line is not forgotten: the deck does it when it comes
  vinyl(e.querySelector('canvas'), L.R, Math.min(devicePixelRatio || 1, 2.5));
}
