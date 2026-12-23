// Keeps the screen from going dark while somebody plays: with tilt steering nobody touches it for minutes.
// The browser takes this back when the page is hidden, so it is asked for again on return. Missing or refused: nothing happens.
import { useEffect } from 'react';

let want = 0, lock = null, asking = false;
async function take() {
  if (asking || lock || !want || document.hidden || !navigator.wakeLock) return;
  asking = true;
  try {
    const l = await navigator.wakeLock.request('screen');
    if (want) { lock = l; l.addEventListener('release', () => { if (lock === l) lock = null; }); } else l.release().catch(() => {});
  } catch { /* low battery, or not allowed */ }
  asking = false;
}
if (typeof document !== 'undefined') document.addEventListener('visibilitychange', take);

/** keep it on. → let go of it */
export function stayAwake() {
  want += 1; take(); let mine = true;
  return () => { if (!mine) return; mine = false; want -= 1; if (!want && lock) { const l = lock; lock = null; l.release().catch(() => {}); } };
}
/** the same for a component: useAwake(playing && !paused) */
export function useAwake(on) { useEffect(() => (on ? stayAwake() : undefined), [on]); }
