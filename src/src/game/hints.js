// The few words of the race of light (LineRace.jsx). Each is there when it is of use, for a moment, and then never again: on nobody's fourth ride, and not once he has done it himself.
import { HARD } from './hard.js';
/** at = the place it is about, or null: a corner counts from 1.8 seconds before it · stays = seconds it is there, times = at so many different places in one ride · rides = in so many rides at most: then it is known, whether he did it or not */
export const HINTS = [
  { id: 'burn', word: 'Burn', keys: 'Shift', pad: 'A', stays: 4, times: 2, rides: 1, at: (S) => (S.raceT > 1 && (S.boost ?? 0) > 0.1 ? (S.d - (S.from || 0) < (S.end - (S.from || 0)) * 0.4 ? 'start' : 'half') : null), done: (S, t) => t.nosOn },
  { id: 'snap', word: 'Snap', keys: 'Space', pad: 'X', stays: 1.5, times: 2, rides: 3, at: (S) => { const L = S.light, c = L.slab; return c && !L.turn && c.far / Math.max(12, Math.abs(S.B.V)) < 1.8 ? c.n : null; }, done: (S) => !!S.light.slab?.due || (!!S.light.turn && S.light.turn.how !== 'caught') },
  { id: 'gate', word: 'Take the open side', keys: '', pad: '', stays: 2.2, times: 2, rides: 1, at: (S) => { const F = S.light.fire; return F && F.ahead != null && F.ahead > 0 && F.ahead / Math.max(12, Math.abs(S.B.V)) < 2.2 ? S.lap : null; }, done: () => false, first: true, ends: (S) => !S.light.fire || S.light.fire.ahead > Math.max(12, Math.abs(S.B.V)) * 4 }, // the burning half breaks you: there is no key for it, only the side
  { id: 'holds', word: 'Trails are solid', keys: '', pad: '', stays: 2.6, times: 1, rides: 2, at: (S) => (S.light.glitch && S.raceT > HARD.peace ? 'start' : null), done: () => false }, // Glitch: from now on they are solid
]; // ends = the place is behind him: the word goes at once · first = it goes before the others
/** known = { burn: 1 } from other races, learn(id) = it is known from now on. step: once in a while, with the seconds since; gives the hint that is to be seen, or null */
export function createHints(known, learn) {
  const k = { ...known }, on = {}; const over = (h) => { k[h.id] = 1; learn(h.id); }, rode = Object.fromEntries(HINTS.map((h) => [h.id, h.rides > 1 ? Array.from({ length: h.rides }, (_, i) => k[`${h.id}.${i + 1}`]).filter(Boolean).length : 0])); // known: { snap: 1 } it is known, { 'snap.1': 1 } it has been there in one ride
  return { step(S, t, dt) {
    if (S.done || S.down) return null; let show = null;
    for (const h of HINTS) {
      if (k[h.id]) continue; if (h.done(S, t) || rode[h.id] >= h.rides) { over(h); continue; } const q = (on[h.id] ||= { places: [], left: 0 }), p = h.at(S);
      if (p !== null && !q.places.includes(p) && q.places.length < h.times) { if (!q.places.length && h.rides > 1) learn(`${h.id}.${rode[h.id] + 1}`); q.places.push(p); q.left = h.stays; }
      if (q.left > 0 && h.ends?.(S)) q.left = 0; if (q.left > 0) { q.left -= dt; if (!show || h.first) show = h; } else if (q.places.length >= h.times && rode[h.id] + 1 >= h.rides) over(h);
    }
    return show;
  } };
}
