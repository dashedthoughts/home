// The edges of the glass for a game that draws on a canvas: the same --sl --sr --st --sb the menus use (tokens.css), in px.
// A hidden box carries them, so whoever watches el with a ResizeObserver (its border box: the edges are padding) also hears when only the edges change.
export function makeEdges(root) {
  const el = document.createElement('i'); el.setAttribute('aria-hidden', 'true');
  el.style.cssText = 'position:absolute;left:0;top:0;visibility:hidden;pointer-events:none;padding:var(--st) var(--sr) var(--sb) var(--sl)'; root.appendChild(el);
  return { el, read: () => { const s = getComputedStyle(el), n = (v) => parseFloat(v) || 14; return { l: n(s.paddingLeft), r: n(s.paddingRight), t: n(s.paddingTop), b: n(s.paddingBottom) }; }, remove: () => el.remove() };
}
