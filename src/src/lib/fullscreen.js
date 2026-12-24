// The whole page on the whole screen, from a button or with Alt+Enter. It is the page that goes, not one game, so it
// lasts from a menu into the game and on to the next page. iPhones do not offer it: can() is false there, show no button.
import { useSyncExternalStore } from 'react';

const d = typeof document === 'undefined' ? null : document;
export const can = () => !!(d && (d.fullscreenEnabled || d.webkitFullscreenEnabled));
export const on = () => !!(d && (d.fullscreenElement || d.webkitFullscreenElement));
/** f() after every change, also when the visitor leaves with Esc. → stop listening */
export function subscribe(f) {
  for (const e of ['fullscreenchange', 'webkitfullscreenchange']) d.addEventListener(e, f);
  return () => { for (const e of ['fullscreenchange', 'webkitfullscreenchange']) d.removeEventListener(e, f); };
}
/** call it straight from a press or a key: browsers refuse it otherwise */
export async function toggle() {
  const el = d.documentElement;
  try {
    if (on()) await (d.exitFullscreen || d.webkitExitFullscreen).call(d);
    else if (can()) { await (el.requestFullscreen || el.webkitRequestFullscreen).call(el, { navigationUI: 'hide' }); keys(); }
  } catch { /* refused: the page stays as it is */ }
}
export const useFullscreen = () => useSyncExternalStore(subscribe, on, () => false);

// Inside a game Esc means pause. Chrome and Edge can lend it the key: a short press pauses, a long one leaves full screen.
let games = 0;
const keys = () => { try { if (games && on()) navigator.keyboard?.lock?.(['Escape'])?.catch(() => {}); else navigator.keyboard?.unlock?.(); } catch { /* the browser keeps the key */ } };
/** a game is on the screen. → it is gone */
export function lendEsc() { games += 1; keys(); return () => { games -= 1; keys(); }; }

// Alt+Enter is taken here, before any game sees an Enter
if (d) {
  let held = false;
  const eat = (e) => { e.preventDefault(); e.stopImmediatePropagation(); };
  window.addEventListener('keydown', (e) => { if (e.key !== 'Enter' || !(e.altKey || held)) return; eat(e); if (!held) toggle(); held = true; }, true);
  window.addEventListener('keyup', (e) => { if (e.key !== 'Enter' || !held) return; held = false; eat(e); }, true);
  window.addEventListener('blur', () => { held = false; });
}
