// A pointer that rests on something, not one the page slides away under: while somebody scrolls, whatever passes beneath the mouse is left alone.
// Fetching and unpacking a game for every cabinet that went by was a visible jolt in the middle of the scroll.
let rolled = -1e9, moved = -1e9;
if (typeof window !== 'undefined') {
  const roll = () => { rolled = performance.now(); }, o = { passive: true, capture: true };
  window.addEventListener('scroll', roll, o); window.addEventListener('wheel', roll, o); // also a wheel that turns at the end of the page
  window.addEventListener('pointermove', (e) => { if (e.movementX || e.movementY) moved = performance.now(); }, o); // the browser makes up a move of its own when the page slides under a mouse that lies still
}
/** f once the pointer has been here for ms and the page stands still. meant: only if the hand has moved since the page last did, for what is dear to fetch. → call it off */
export function dwell(f, ms = 120, meant = false) {
  let t = 0, off = false; const quiet = () => performance.now() - rolled > 250 && (!meant || moved > rolled), again = () => { t = setTimeout(look, 120); };
  // asked twice, a frame apart: on a busy page the clock can run out before the page has even heard of the scroll
  const look = () => { if (!quiet()) again(); else requestAnimationFrame(() => { if (!off) t = setTimeout(() => { if (quiet()) f(); else again(); }, 0); }); };
  t = setTimeout(look, ms); return () => { off = true; clearTimeout(t); };
}
