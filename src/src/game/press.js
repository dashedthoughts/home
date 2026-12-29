// A tap while another finger is down. With a thumb on the wheel a phone makes no click out of the other thumb's tap, so Pause, Photo and every button
// of a menu did nothing until the glass was let go. Here such a tap presses what it lies on. A tap of one finger alone is left to the browser.
export const SLIP = 14; // how far a finger may slide and still have tapped, in pixels
const WHAT = 'button, a[href], label, summary';
export function crowd(el) {
  const down = new Map(); // finger -> where it came down, and whether it was ever in company
  const start = (e) => { for (const t of e.changedTouches) down.set(t.identifier, { x: t.clientX, y: t.clientY, on: false }); if (e.touches.length > 1) for (const t of e.touches) { const f = down.get(t.identifier); if (f) f.on = true; } };
  const end = (e) => {
    for (const t of e.changedTouches) {
      const f = down.get(t.identifier); down.delete(t.identifier); if (!f || !f.on || Math.hypot(t.clientX - f.x, t.clientY - f.y) > SLIP) continue;
      const b = t.target?.closest?.(WHAT); if (!b || !el.contains(b) || b.disabled) continue;
      if (e.cancelable) e.preventDefault(); /* or a browser that does make a click of it presses twice */ b.click();
    }
    if (!e.touches.length) down.clear();
  };
  const gone = (e) => { for (const t of e.changedTouches) down.delete(t.identifier); };
  el.addEventListener('touchstart', start, { passive: true }); el.addEventListener('touchend', end, { passive: false }); el.addEventListener('touchcancel', gone);
  return () => { el.removeEventListener('touchstart', start); el.removeEventListener('touchend', end); el.removeEventListener('touchcancel', gone); };
}

const HOLD = new Set(['left', 'right', 'up', 'down', 'hand', 'boost', 'slow', 'wheel']);
/** which keys are down, whatever is open. A pause lets go of all of them; whoever never took the finger off the gas is still on it afterwards. keys: code -> what it does */
export function fingers(keys) {
  const on = new Set();
  return {
    down(e) { if (keys[e.code] && !e.metaKey) on.add(e.code); }, up(e) { on.delete(e.code); }, /** the window lost the keyboard: nobody will say when they come up */ clear() { on.clear(); },
    grip(input) { if (input) for (const c of on) if (HOLD.has(keys[c])) input[keys[c]] = true; },
  };
}

export const AGAIN = 900; // milliseconds R has to be held before a race starts afresh
/** one key, two meanings: a tap, and something bigger that has to be meant. ring(true) = it is being held, show it; ring(false) = it is over, one way or the other. Pausing or leaving lets go of it (drop) */
export function held({ tap, full, ring, ms = AGAIN, on = setTimeout, off = clearTimeout }) {
  let t = 0; const end = () => { off(t); t = 0; ring(false); };
  return { down() { if (t) return; ring(true); t = on(() => { end(); full(); }, ms); }, up() { if (!t) return; end(); tap(); }, drop() { if (t) end(); }, get on() { return !!t; } };
}
