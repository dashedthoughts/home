// The workshop next door: the long shapes (your car, the parked ones, the people, the form a crash folds) are made on a thread of their own
// (shop.worker.js) while the page lays the city, and the streets of Tokyo on another (tokyo/away.js). The same functions make them, so the points are the same either way.
//
//   ask('car', 'wedge', 1, false)                      it will be wanted: order it now
//   const G = yield* order('car', [...], () => steps)  in a builder that comes in steps. Yields while it is still being made next door
//
// Nobody ever has to wait: a builder only does so while whoever drives it has said that it can (patiently). Asked for at once, or with no such
// room (an old browser, a file that did not come, a worker who says nothing), steps() makes the thing here, as it always did.
import { unpack } from './crate.js';

const LATE = 20000; // ms without a word while somebody waits
const nameOf = (what, args) => [what, ...args].join(), now = () => performance.now();
let calm = false, waits = false;

/** a room with one man in it. brief: he makes one large thing and is sent home as soon as it has come, for he keeps half the game in his head */
function open(brief = false) {
  const jobs = new Map(); // name -> null while it is being made, then what came
  let man = null, alone = false, heard = 0, idle = 0;
  /** the room is given back. What was still being made there is made here when somebody wants it */
  function shut() { clearTimeout(idle); man?.terminate(); man = null; jobs.clear(); }
  function room() {
    if (man || alone) return man; const f = typeof window !== 'undefined' && window.__ahead?._shop?.[0]; if (!f || typeof Worker !== 'function') { alone = true; return null; }
    try { man = new Worker(new URL(`./assets/${f}`, document.baseURI), { type: 'module' }); } catch { alone = true; return null; }
    heard = now(); const lost = (e) => { e?.preventDefault?.(); alone = true; shut(); }; man.onerror = man.onmessageerror = lost;
    man.onmessage = ({ data: m }) => { heard = now(); if (jobs.get(m.name) !== null) return; if (m.no) jobs.delete(m.name); else jobs.set(m.name, { crate: m.crate }); if (brief) { man.terminate(); man = null; } rest(); };
    return man;
  }
  /** nothing left to make: he keeps his copies for a while, then the room is given back, with whatever nobody has fetched */
  function rest(ms = 90000) { clearTimeout(idle); idle = setTimeout(() => { for (const v of jobs.values()) if (v === null) return; shut(); }, ms); }
  function ask(what, ...args) { const name = nameOf(what, args); if (jobs.has(name)) return; if (brief && jobs.size) shut(); /* another town is wanted now: the one before it is dropped, for one man makes one */ if (!room()) return; heard = now(); jobs.set(name, null); man.postMessage({ name, what, args }); }
  function* order(what, args, steps) {
    const name = nameOf(what, args); if (calm) { ask(what, ...args); if (jobs.get(name) === null) man.postMessage({ name, first: true }); }
    while (calm && jobs.get(name) === null) { if (now() - heard > LATE) { alone = true; shut(); break; } waits = true; yield; }
    const r = jobs.get(name); if (r) { jobs.delete(name); return unpack(r.crate); }
    if (r === null) { jobs.delete(name); if (brief) shut(); else man?.postMessage({ name, drop: true }); } // it is wanted now
    return yield* steps();
  }
  return { ask, order, shut, leave() { if (brief) shut(); else if (man) rest(4000); } };
}
const shapes = open(), streets = open(true), who = (what) => (what === 'streets' ? streets : shapes);

/** both rooms are given back */
export function shut() { shapes.shut(); streets.shut(); }
/** the game is left: unless the next one orders something within a moment, he goes home */
export function leave() { shapes.leave(); streets.leave(); }
export const ask = (what, ...args) => who(what).ask(what, ...args), order = (what, args, steps) => who(what).order(what, args, steps);
/** run f, and let the builders in it wait for the workshop */
export function patiently(f) { const was = calm; calm = true; try { return f(); } finally { calm = was; } }
/** did a builder wait just now? Then there is no sense in calling it again at once. Asked once, forgotten */
export const waited = () => { const w = waits; waits = false; return w; };

/** a builder in steps, as a function that takes milliseconds and says true when all is made. With Infinity it waits for nobody. When it is false, waited() knows why */
export const slices = (work) => (ms) => { const t0 = performance.now(), step = () => work.next().done; if (ms === Infinity) { while (!step()); return true; } waits = false; do if (patiently(step)) return true; while (!waits && performance.now() - t0 < ms); return false; };
