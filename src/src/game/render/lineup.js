// The small pictures of every car there is, for whoever picks one from a list (Rivals.jsx): each in its own paint, in the light of the livery buttons (portrait.js), taken with the game's
// own graphics card, one after the other, whenever the page has a moment. A car is made in its light form, as the rivals drive it, stands model once, and goes.
import { createVehicle, shapes } from './vehicles.js';
import { ask, slices } from './shop.js';
import { portrait, forget } from './portrait.js';
import { paintFor } from '../config.js';

export const W = 264, H = 156, shelf = new Map(); // car -> its picture. Kept for as long as the page is open: 160 KB each
let lists = 0; // how many lists are open: the little studio stays up between two of them
/** booth() = { renderer } or null (engine.js), ids = the cars, the most wanted first (or { key, car, paint } for one in a paint of its own), put(id, picture). Hands back what stops it */
export function takeAll(booth, ids, put) {
  let gone = false, t = 0; const todo = []; for (const q of ids) { const k = q.key || q; if (shelf.has(k)) put(k, shelf.get(k)); else todo.push(q); } const later = (ms) => { t = setTimeout(next, ms); };
  let id = '', key = '', own = null, step = null;
  async function next() {
    if (gone) return; if (!step) { const q = todo.shift(); if (!q) return; key = q.key || q; id = q.car || q; own = q.paint || null; ask('car', id, 0.5, false); step = slices(shapes(id, 0.5)); }
    if (!booth()) { later(200); return; } if (!step(6)) { later(16); return; } step = null;
    const paint = own || paintFor({ car: id, livery: 0, painted: false, wrap: '' }), v = createVehicle(id, paint, { q: 0.5 }), pic = document.createElement('canvas'); pic.width = W; pic.height = H;
    try { await portrait(booth().renderer, v, paint, pic); shelf.set(key, pic); if (!gone) put(key, pic); } catch { /* the name is there without it */ } finally { v.dispose(); }
    later(30);
  }
  lists++; if (todo.length) later(60); return () => { if (gone) return; gone = true; lists--; clearTimeout(t); setTimeout(() => { if (!lists) forget(); }, 600); };
}
