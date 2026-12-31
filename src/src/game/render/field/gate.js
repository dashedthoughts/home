// How far the gate in the tower stands open, 0..1 (tower.js moves it; rules: light-race.js, after). It opens for whoever leads, NEAR metres before the flag. Home first: it stays open and you ride at it. Not first: a hand too late.
// All of it hangs on the moment you stand, not on a clock: the halves come together to REST_, wait there, and are shut SHUT[3] seconds before you have come to rest, however fast you crossed the line.
import { until } from './ends.js';

export const NEAR = 420, OPENS = 1.6, SHUT = [2.1, 1.6, 0.8, 0.3], RESTS = 20 / 34;
const ease = (u) => (u <= 0 ? 0 : u >= 1 ? 1 : u * u * (3 - 2 * u));
/** for whoever has lost and stands in u seconds */
export const shuts = (u) => { const [a, b, c, d] = SHUT; return u >= a ? 1 : u > b ? 1 + (RESTS - 1) * ease((a - u) / (a - b)) : u > c ? RESTS : u > d ? RESTS * (1 - ((c - u) / (c - d)) ** 2) : 0; };
/** was: how far it is open now, dt: seconds since then. calm: no movement, only open or shut */
export function gateOf(S, was, dt, calm) {
  const L = S.light; if (!L || !S.end || S.end - S.d > NEAR) return calm ? 0 : Math.max(0, was - dt / OPENS); const open = calm ? 1 : Math.min(1, was + dt / OPENS);
  if (!S.done || L.won) return open; const u = Math.abs(S.B.V) < 3 ? 0 : until(S); return calm ? (u > SHUT[3] ? 1 : 0) : Math.min(open, shuts(u)); // whoever only rolls any more has as good as come to rest
}
