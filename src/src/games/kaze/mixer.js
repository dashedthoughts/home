// KAZE: who mixes the ink. A Pot is one sheet that will be wanted later. It is sent to the painter in the next room (mix.worker.js) and the
// game never waits for it; when there is no such room (an old browser, a file that did not come, a painter who fell asleep) the same pot is
// mixed here, a few milliseconds a picture. The ink is the same either way.
import { job } from './mix.js';
/* global __KAZE_MIX__ */ // the painter's file beside this one, named by the build (tools/workers.mjs)

export const clock = () => (typeof performance !== 'undefined' ? performance.now() : 0);
export const bare = (V) => ({ hw: V.hw, hh: V.hh, u: V.u, port: V.port, small: V.small }); // what can be posted, and all that a stroke asks of the page
const LATE = 8000; // ms without a word from him while somebody waits
let man = null, alone = false, n = 0, heard = 0; const sent = new Map();
function leave() { if (man) man.terminate(); man = null; for (const p of sent.values()) p.id = 0; sent.clear(); } // what he had not finished is mixed here
function painter() {
  if (man || alone) return man; const f = typeof __KAZE_MIX__ === 'string' ? __KAZE_MIX__ : ''; if (!f || typeof Worker !== 'function') { alone = true; return null; }
  try { man = new Worker(new URL(f, import.meta.url)); } catch { alone = true; return null; }
  man.onmessage = ({ data: m }) => { heard = clock(); const p = sent.get(m.id); if (!p) return; sent.delete(m.id); p.id = 0; if (m.K) p.K = m.K; }; man.onerror = man.onmessageerror = (e) => { if (e && e.preventDefault) e.preventDefault(); alone = true; leave(); };
  return man;
}
export const goodbye = () => { leave(); alone = false; }; // he leaves the game: the room is given back
export class Pot {
  constructor(kind, args) { this.kind = kind; this.args = args; this.K = null; this.job = null; this.id = 0; this.at = clock(); const w = painter(); if (w) { this.id = ++n; sent.set(this.id, this); w.postMessage({ id: this.id, kind, args }); } }
  get far() { if (this.id && clock() - Math.max(this.at, heard) > LATE) { alone = true; leave(); } return this.id > 0; } // still with the painter
  // the sheet, or null when it is not done. ms: how long this picture can spare
  work(ms = 3) { if (this.K || this.far) return this.K; const t = clock(); do { const r = (this.job || (this.job = job(this.kind, this.args))).next(); if (r.done) { this.job = null; return (this.K = r.value); } } while (clock() - t < ms); return null; }
  force() { if (!this.K) { this.drop(); while (!this.work(1e9)); } return this.K; } // it is wanted now
  drop() { if (this.id) { sent.delete(this.id); if (man) man.postMessage({ id: this.id, drop: 1 }); this.id = 0; } }
}
