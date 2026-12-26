// The other side of shop.js, on a thread of its own: one thing after another, those that somebody is waiting for first.
import { MAKES } from './makes.js';
import { pack } from './crate.js';

const list = []; let on = false;
async function work() {
  const j = list.shift(); if (!j) { on = false; return; }
  const moves = new Set(); try { const { shape, kept } = await MAKES[j.what](...j.args); postMessage({ name: j.name, crate: pack(shape, moves, kept) }, [...moves]); } catch { postMessage({ name: j.name, no: true }); }
  setTimeout(work); // and hear what has been said meanwhile
}
onmessage = ({ data: m }) => {
  if (m.what) list.push(m); else { const i = list.findIndex((j) => j.name === m.name); if (i >= 0) { const [j] = list.splice(i, 1); if (m.first) list.unshift(j); } }
  if (!on) { on = true; setTimeout(work); }
};
