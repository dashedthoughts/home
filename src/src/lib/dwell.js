// A pointer that rests on something, not one the page slides away under: while somebody scrolls, whatever passes beneath the mouse is left alone.
// Fetching and unpacking a game for every cabinet that went by was a visible jolt in the middle of the scroll.
let rolled = -1e9;
if (typeof window !== 'undefined') window.addEventListener('scroll', () => { rolled = performance.now(); }, { passive: true, capture: true });
/** f once the pointer has been here for ms and the page stands still. → call it off */
export function dwell(f, ms = 120) {
  let t = 0, off = false; const quiet = () => performance.now() - rolled > 250, again = () => { t = setTimeout(look, 120); };
  // asked twice, a frame apart: on a busy page the clock can run out before the page has even heard of the scroll
  const look = () => { if (!quiet()) again(); else requestAnimationFrame(() => { if (!off) t = setTimeout(() => { if (quiet()) f(); else again(); }, 0); }); };
  t = setTimeout(look, ms); return () => { off = true; clearTimeout(t); };
}
