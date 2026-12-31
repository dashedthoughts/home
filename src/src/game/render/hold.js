// A shader goes with the last material that wears it. Whoever rides from Tokyo into the other world and home again had all of Tokyo's built twice, the second time under his wheels:
// each of them held the picture up for as long as the card needed for it, up to three tenths of a second. So while he is over there one material of each is not thrown away. What is laid later finds its shader standing.
let gl = null; const mats = new Set(), there = new Set();
/** from now on nobody's last shader is thrown away */
export const hold = (renderer) => { gl = renderer; };
/** asked for every material that is to go (place.js, free). True: it stays, for it is the last one with this shader */
export function spared(k) { if (mats.has(k)) return true; /* many things wear the same one */ const all = gl?.properties.get(k).programs; if (!all?.size || [...all.values()].every((p) => there.has(p))) return false; for (const p of all.values()) there.add(p); mats.add(k); return true; }
/** a city comes into view: what it wears is its own again. Much of Tokyo has the same materials every time it is laid */
export const worn = (root, matsOf) => { if (mats.size) root.traverse((o) => { for (const k of matsOf(o)) mats.delete(k); }); };
/** home again, and everything stands: the rest may go */
export function letGo() { gl = null; there.clear(); for (const k of mats) k.dispose(); mats.clear(); }
