// The games on the screen, fetched while nobody does anything, so that a click on one never waits for the line.
// Whoever comes into the hall and looks around for a second or two has the games in front of him on his machine before he picks one. Fetched only,
// not unpacked: that takes the page a moment and belongs after the click (App.jsx, warm). A hand on a cabinet still goes first (main.jsx).
// Only on a computer: on a phone it was measured to gain nothing, for a megabyte and a half of somebody's data. Never for somebody who saves data or sits on a slow line, never while the page is being scrolled, and a click stops it at once.
import { gameById } from '../games/registry.js';
import { stillFor } from '../game/still.js';
import { getRaceConfig } from './store.js';

/* global __FIRST__ */ // what a game asks for as soon as it runs, beside its code: { kumite: ['media/kumite/ganji.fig?v=4', ...] } from build.mjs
const FIRST = typeof __FIRST__ === 'undefined' ? {} : __FIRST__;
const QUIET = 1100, AT_ONCE = 3;
/** is this a line one may fetch ahead on? */
export const free = (c = typeof navigator === 'undefined' ? null : navigator.connection) => !c || (!c.saveData && !/2g|3g/.test(c.effectiveType || '') && !(c.downlink < 3));
/** the picture REDLINE opens with: which one depends on the road somebody drove last and on the window */
export const opening = () => /url\((.*?)\)/.exec(stillFor(getRaceConfig().map).backgroundImage)[1];
/** everything a game needs before its first picture, the light things first. ahead: the lists in the head of the page */
export const needs = (id, ahead = {}) => { const g = gameById(id), key = g?.route ? g.route.slice(1) : id; return g ? [...(ahead[key] || []).map((f) => `./assets/${f}`), ...(id === 'redline' && typeof window !== 'undefined' ? [opening()] : []), ...(FIRST[id] || [])] : []; };

const had = new Set(), near = new Map(), flying = new Map(); // near: games in view, in the order they stand
let touched = 0, clock = 0, on = false;
const next = () => { for (const [, list] of near) for (const u of list) if (!had.has(u) && !flying.has(u)) return u; return null; };
const calm = () => performance.now() - touched > QUIET && !document.hidden && document.readyState === 'complete';
function go() {
  clearTimeout(clock); if (!near.size) return;
  if (!calm()) { clock = setTimeout(go, 400); return; }
  while (flying.size < AT_ONCE) {
    const u = next(); if (!u) return; const stop = new AbortController(); flying.set(u, stop);
    fetch(u, { priority: 'low', signal: stop.signal }).then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(r.status))).then(() => had.add(u), () => { if (!stop.signal.aborted) had.add(u); /* it is not there: not asked again */ }).then(() => { flying.delete(u); go(); });
  }
}
/** somebody is going somewhere: the line is theirs. What the game he goes to needs anyway comes to its end. If he stays after all, it goes on in a moment */
export function clearTheLine(path = '') {
  touched = performance.now(); const id = path.startsWith('/play') ? 'redline' : path === '/records' ? 'records' : /^\/arcade\/(\w+)/.exec(path)?.[1], keep = new Set(near.get(id)); for (const [u, stop] of flying) if (!keep.has(u)) stop.abort();
}
/** el: a row of cabinets, each with data-game. → stop */
export function stock(el) {
  if (!el || typeof IntersectionObserver === 'undefined' || !free() || !window.matchMedia('(hover: hover) and (min-width: 1000px)').matches) return () => {};
  if (!on) { on = true; const hand = () => { touched = performance.now(); }, o = { passive: true, capture: true }; for (const k of ['scroll', 'wheel', 'pointerdown', 'touchmove', 'keydown']) window.addEventListener(k, hand, o); }
  touched = performance.now(); const order = [...el.children];
  const io = new IntersectionObserver((l) => { // the ones that stand there with at least half of them, in their order
    for (const e of l) if (e.isIntersecting) near.set(e.target.dataset.game, needs(e.target.dataset.game, window.__ahead)); else near.delete(e.target.dataset.game);
    const now = order.map((c) => c.dataset.game).filter((id) => near.has(id)).map((id) => [id, near.get(id)]); near.clear(); for (const [id, list] of now) near.set(id, list);
    go();
  }, { threshold: 0.5 });
  for (const c of order) if (c.dataset.game) io.observe(c);
  return () => { io.disconnect(); clearTheLine(window.location.hash.slice(1)); near.clear(); };
}
