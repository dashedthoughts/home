// THE LAST RIDER: who waits when all fifteen roads of the season are through. One road by night, he and you, nobody else, and he hits back. The rules of it and nothing more: no page, no drawing
// (LastRider.jsx has those). It stands outside the season (season.js): whoever has finished one, also long ago, finds him there at once, may try as often as he likes, and keeps what he has won for good.
import { BRAWLERS } from './config.js';

/** blow = what a thing in his hand does, times that of the six · learns = seconds in which he shields himself against the same blow again (brawl.js reads both) */
export const LAST = { id: 'kage', name: 'KAGE', car: 'diva', body: '#070709', stripe: '#1a1b20', pace: 1.08, bold: 1, manner: 'kurogane', blow: 1.25, learns: 4 };
/** his road, shaped like those of the season (track/routes.js, FIGHTS) */
export const ROAD = { id: 'last', road: 'last', level: 2, map: 'tokyo', name: 'The Last Rider', line: 'Up from the river, over the bridge and out along the bay. Only you and him.', kind: 'sprint', from: 5200, to: 10250, ways: [], sky: 'midnight', traffic: 0.45, police: false };
const KEY = 'rl:last';
/** what he is made of */
export const HOW = { level: 2, difficulty: 'redline', armour: 2.1, weapon: 'bat', uses: 9 };

/** is this the race against him? */
export const isLast = (c) => c.mode === 'brawl' && c.street === null && c.route === ROAD.id && c.map === ROAD.map;
/** the settings for it */
export const lastPatch = () => ({ street: null, map: ROAD.map, route: ROAD.id, start: null });
/** a sky or weather you picked yourself stands over the one a road of the street fight brings; picking another road takes that road's again (Season.jsx, streetPatch) */
export const skyTold = (c) => (c.ownSky ? { time: c.time, weather: c.weather } : null);
/** what the engine is told on top of them. kit = what is bolted on your bike */
export const lastTold = (c, kit) => (isLast(c) ? { difficulty: HOW.difficulty, time: ROAD.sky, weather: 'clear', police: false, fight: { road: ROAD.id, level: HOW.level, last: true, kit, grudges: { [LAST.id]: -0.4 } } } : null);
const ALONE = [LAST];
/** who rides in a street fight */
export const foesOf = (c) => (c.fight?.last ? ALONE : BRAWLERS);
/** he is made of harder stuff than the six, and he has brought something */
export function steel(R) { const w = R?.id === LAST.id && R.brawl; if (w) Object.assign(w, { hp: HOW.armour, hpMax: HOW.armour, weapon: HOW.weapon, uses: HOW.uses }); }

const whole = (v) => (Number.isInteger(v) && v >= 0 && v < 1e9 ? v : 0);
/** store = { get, set }, season = () => season.js's. What is kept: how often you tried and how often you beat him */
export function createLast(store, season) {
  const read = () => { let q; try { q = store.get(KEY); } catch { /* nothing kept */ } return { tried: whole(q?.tried), beat: whole(q?.beat) }; };
  return {
    get state() { return read(); },
    /** he is there: a season has been finished, this one or any before it */
    get open() { const Z = season(); return Z.finished || Z.state.seasons > 0 || read().beat > 0; },
    get beaten() { return read().beat > 0; },
    /** after a race. Null if it was not against him, else { won, first: the first time } */
    settle(e) { if (e?.route !== ROAD.id) return null; const q = read(), won = e.reason === 'finish' && e.pos === 1, first = won && !q.beat; try { store.set(KEY, { tried: q.tried + 1, beat: q.beat + (won ? 1 : 0) }); } catch { /* no room */ } return { won, first }; },
  };
}
