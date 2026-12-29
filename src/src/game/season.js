// REDLINE, the season of street fights: five roads, three levels, one wallet. Only the rules of it, no page and no drawing (Season.jsx has those); the figures are in config.js (STREETS, STAKES, SHOP).
//
//   level    the first is always open. The next one opens when you have been in the first three on all five roads of the one before
//   settle   after every race: purse by place + a little for everybody you put on the road, then the fine, then the repairs. Whoever gets home keeps half of what the race paid, however the bike looks. You pay what you have: nobody owes anything, and the first level never closes
//   shop     a weapon is for the next race, whatever is left of it afterwards. Armour and engine work are bolted on and stay
//
// Kept as one record: { v, cash, places: { 'high-0': best place }, kit: { weapon, armour, tune }, races, seasons }. What is not in there is worked out. A record that makes no sense is a fresh season, never an error.
import { STREETS, STAKES, SHOP, DIFFICULTY } from './config.js';
import { FIGHTS, fightOf } from './track/routes.js';

export const KEY = 'rl:season', LEVELS = 3, FIELD = STAKES.purse.length;
const RIVALRY = Object.keys(DIFFICULTY); // how hard they ride and hit at each level
const whole = (v, lo, hi) => Number.isInteger(v) && v >= lo && v <= hi, top = (name) => SHOP[name].price.length;
export const fresh = () => ({ v: 1, cash: STAKES.start, places: {}, kit: { weapon: null, armour: 0, tune: 0 }, grudges: {}, races: 0, seasons: 0 });
// what the others think of you, -1 hates you .. 1 likes you. It is kept from race to race and fades by a third each time; what makes no sense is left out
const minds = (g, k = 1) => (g && typeof g === 'object' && !Array.isArray(g) ? Object.fromEntries(Object.entries(g).filter(([, v]) => Number.isFinite(v) && Math.abs(v) <= 1 && Math.abs(v * k) >= 0.05).slice(0, 12).map(([i, v]) => [i, +(v * k).toFixed(2)])) : {});
/** what was kept, if it is a season; a new one if it is anything else */
export function sound(q) {
  if (!q || typeof q !== 'object' || q.v !== 1 || !whole(q.cash, 0, 1e12) || !whole(q.races, 0, 1e9) || !whole(q.seasons, 0, 1e9) || !q.kit || !q.places || typeof q.places !== 'object' || Array.isArray(q.places)) return fresh();
  const { weapon, armour, tune } = q.kit; if (!(weapon === null || (typeof weapon === 'string' && Object.hasOwn(SHOP, weapon) && SHOP[weapon].weapon)) || !whole(armour, 0, top('armour')) || !whole(tune, 0, top('tune'))) return fresh();
  const places = {}; for (const [k, p] of Object.entries(q.places)) { if (!whole(p, 1, FIELD)) return fresh(); if (FIGHTS.some((r) => r.id === k)) places[k] = p; } // a road that is not there any more is forgotten
  return { v: 1, cash: q.cash, places, kit: { weapon, armour, tune }, grudges: minds(q.grudges), races: q.races, seasons: q.seasons };
}

/** store = { get(key), set(key, value) }. Without one it lives as long as the page */
export function createSeason(store) {
  let S; try { S = sound(store?.get(KEY)); } catch { S = fresh(); }
  let at = null; // the race you are in: { road, level }
  const keep = () => { try { store?.set(KEY, S); } catch { /* no room: it goes on without */ } };
  const place = (road, level) => S.places[`${road}-${level}`] || 0, through = (road, level) => { const p = place(road, level); return p > 0 && p <= STAKES.through; };
  const cleared = (level) => STREETS.every((r) => through(r.id, level)), open = (level) => { for (let l = 0; l < level; l++) if (!cleared(l)) return false; return level >= 0 && level < LEVELS; };
  const index = (i) => (typeof i === 'string' ? STREETS.findIndex((r) => r.id === i) : i), last = () => { let l = 0; while (open(l + 1)) l++; return l; };
  /** one road of a level, by number or by name: { id, name, line, map, level, route (track/routes.js), place: your best, 0 = none, through } */
  function road(i, level = last()) { const r = STREETS[index(i)]; return r ? { id: r.id, name: r.name, line: r.line, map: r.map, level, route: fightOf(r.id, level), place: place(r.id, level), through: through(r.id, level) } : null; }
  const kit = () => ({ ...S.kit });
  /** the settings of a race: what the engine is to be told, beside the bike and the rest of the garage. Null where you may not go yet */
  function start(i, level = last()) {
    const r = road(i, level); if (!r || !open(level)) return null; at = { road: r.id, level };
    return { mode: 'brawl', map: r.map, route: r.route.id, difficulty: RIVALRY[level], time: r.route.sky, weather: r.route.rain ? 'rain' : 'clear', fight: { road: r.id, level, kit: kit(), grudges: { ...S.grudges } } };
  }
  /** where to go from here: the next road of the level you have not come through, the first of a level that has just opened, or none when it is all done */
  function next(from, level = last()) { const i0 = Math.max(0, index(from)), l = open(level) ? level : last(); for (const q of [l, last()]) for (let k = 1; k <= STREETS.length; k++) { const r = road((i0 + k) % STREETS.length, q); if (!r.through) return r; } return null; }
  /** after the flag, the wreck or the arrest. end = what the race says at its end (sim.js): reason, pos, downs, hp and, if it counted it, cash. Hands back what it all came to, in yen, and what was billed but could not be paid */
  function settle(end) {
    const ran = FIGHTS.find((r) => r.id === end?.route), now = ran ? { road: ran.road, level: ran.level } : at; if (!now || !end) return null; at = null; // the race itself knows best which road it was
    const { road: id, level: l } = now, home = end.reason === 'finish' && whole(end.pos, 1, FIELD), won = home ? end.pos : 0, before = last(), done = cleared(LEVELS - 1), was = S.cash;
    const purse = won ? Math.round(STAKES.purse[won - 1] * STAKES.times[l]) : 0, downs = Math.min(STAKES.most, Math.max(0, Math.floor(+end.downs || 0))), bonus = Number.isFinite(end.cash) ? Math.min(STAKES.most * STAKES.knock[l], Math.max(0, Math.round(end.cash))) : downs * STAKES.knock[l];
    const hurt = end.reason === 'wreck' ? 1 : Number.isFinite(end.hp) ? 1 - Math.min(1, Math.max(0, end.hp)) : 0, all = STAKES.repair[l] * hurt, bill = Math.round((home ? Math.min(all, (purse + bonus) * STAKES.share) : all) / 100) * 100, ticket = end.reason === 'busted' ? STAKES.fine[l] : 0;
    let cash = was + purse + bonus; const fine = Math.min(ticket, cash); cash -= fine; const repair = Math.min(bill, cash); cash -= repair;
    if (won && (!place(id, l) || won < place(id, l))) S.places[`${id}-${l}`] = won; S.cash = cash; S.races++; if (end.grudges) S.grudges = minds(end.grudges, 0.67); S.kit.weapon = null; if (cleared(LEVELS - 1) && !done && open(LEVELS - 1)) S.seasons++; keep(); const after = last();
    return { road: id, level: l, place: won, purse, fine, repair, bonus, downs, was, total: cash, short: ticket + bill - fine - repair, passed: won > 0 && won <= STAKES.through, opened: after > before ? after : null, finished: !done && cleared(LEVELS - 1) };
  }
  /** what something costs now, 0 = you have it all */
  const price = (item) => { const q = SHOP[item]; return !q ? 0 : q.weapon ? (S.kit.weapon === item ? 0 : q.price[0]) : q.price[S.kit[item]] || 0; };
  /** true if it is yours now */
  function buy(item) { const cost = price(item); if (!cost || cost > S.cash || (SHOP[item].weapon && S.kit.weapon)) return false; S.cash -= cost; if (SHOP[item].weapon) S.kit.weapon = item; else S.kit[item]++; keep(); return true; }
  /** the next season: the roads begin again, the money and what is on the bike stay yours */
  function anew() { S.places = {}; S.grudges = {}; at = null; keep(); }
  return { get state() { return S; }, roads: STREETS, road, start, settle, buy, price, kit, open, last, next, cleared, anew, get finished() { return open(LEVELS - 1) && cleared(LEVELS - 1); } };
}
