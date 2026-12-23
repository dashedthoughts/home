// WHO HAS THE SHOP: one name is never met twice in one look. createNames() keeps where each has been given out.
//   const N = createNames(); N.shop('ramen', x, z)  a key of FASCIA    N.sign({ shape: 'h' }, x, z, r)  a board
import { namesOf } from './fronts.js';
import { findSign } from './signs.js';

export function createNames(apart = 85) {
  const at = new Map(); let n = 0;
  const free = (k, x, z) => { let d = 1e9; for (const [a, b] of at.get(k) || []) d = Math.min(d, Math.hypot(a - x, b - z)); return d; }, take = (k, x, z) => { at.has(k) ? at.get(k).push([x, z]) : at.set(k, [[x, z]]); return k; };
  return {
    shop(kind, x, z) { const all = namesOf(kind); let best = all[0], d = -1; for (let i = 0; i < all.length; i++) { const k = all[(i + n) % all.length], e = Math.min(apart * 2, free(k, x, z)); if (e > d + 0.01) { best = k; d = e; } } n += 3; return take(best, x, z); },
    sign(want, x, z, r) { let best = null, d = -1; for (let i = 0; i < 14; i++) { const s = findSign(null, { ...want, rnd: r }), e = free('#' + s.i, x, z); if (e > d) { best = s; d = e; } if (d > apart) break; } take('#' + best.i, x, z); return best; },
  };
}
