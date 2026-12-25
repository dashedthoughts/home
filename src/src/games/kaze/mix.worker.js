// KAZE: the painter in the next room. The game says what it will need; it is mixed here, on another thread, and only the finished sheet is
// carried over (its buffers are handed across, not copied). In: { id, kind, args } or { id, drop }. Out: { id, K } or { id, no } when it went wrong.
import { job } from './mix.js';

const line = [], bell = new MessageChannel(); let on = null, rung = false;
const ring = () => { if (!rung) { rung = true; bell.port2.postMessage(0); } };
onmessage = ({ data: m }) => { if (m.drop) { const i = line.findIndex((q) => q.id === m.id); if (i >= 0) line.splice(i, 1); if (on && on.id === m.id) on = null; } else line.push(m); ring(); };
// a short while at a time, so that he hears it when something is no longer wanted
bell.port1.onmessage = () => {
  rung = false; if (!on) { on = line.shift(); if (!on) return; }
  try { if (!on.job) on.job = job(on.kind, on.args); const t = performance.now(); let r; do r = on.job.next(); while (!r.done && performance.now() - t < 20); if (r.done) { const K = r.value; postMessage({ id: on.id, K }, [K.a, K.t, K.c, K.from, K.area, K.list].filter(Boolean).map((b) => b.buffer)); on = null; } } catch { postMessage({ id: on.id, no: 1 }); on = null; }
  ring();
};
