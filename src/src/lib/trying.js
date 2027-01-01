import { LIVERIES, WRAPS, STREETS } from '../game/config.js';
import { LIGHTS } from '../game/light.js';
import { WON } from '../game/line.js';

// #/play?open=all: the game with everything in it already earned, for trying it out. Nothing on the page leads there. What you have really won, your times and your settings are
// read as they are and never written over: whatever changes lives as long as the page (store.js).
// The season is written out here (season.js, fresh): its file brings the roads along, and every light page of the site reads this one. test/trying.test.mjs holds the two together.

/** does the address ask for it? */
export const trying = (address = globalThis.location?.hash || '') => new URLSearchParams(address.split('?')[1] || '').get('open') === 'all';

/** what the store holds then, by the names it is kept under */
export function allOpen() {
  const locks = [...LIVERIES, ...WRAPS].map((p) => p.lock).filter(Boolean), places = {}; for (const r of STREETS) for (let l = 0; l < 3; l++) places[`${r.id}-${l}`] = 1;
  return new Map([
    ['best:rl:unlocks', Object.fromEntries(locks.map((k) => [k, 1]))], // paints, liveries, parts, the helmets that have to be earned
    [`best:${WON}`, { ...Object.fromEntries(LIGHTS.map((r) => [r.id, 1])), seen: 1 }], // both races of light, and so the white bike
    ['best:rl:season', { v: 1, cash: 9999999, places, kit: { weapon: null, armour: 0, tune: 0 }, grudges: {}, races: 0, seasons: 1 }], // all three levels of the street fight, a full wallet, the last rider
  ]);
}
