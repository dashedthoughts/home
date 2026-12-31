// Who of the six wears what: a drawing, a body and a helmet as one name (read.js, look). You wear what you have picked in the lobby (settings: look), or what belongs to your colour. Nobody rides beside his own double:
// whoever of the others has the drawing that you took wears the full one, which was yours.
import { mineOf } from '../../light.js';
import { offer } from '../../line.js';
import { WEARS, look, nameOf } from './read.js';
import { LIDS } from './lid.js';

/** the names of the row in the lobby (line.js, LOOKS) */
export const SUITS = { full: 'ice', blade: 'red', line: 'amber', shadow: 'blue' };
offer('suit', Object.keys(SUITS)); offer('helmet', LIDS); offer('rider', ['man', 'woman']); // only what is here is shown in the lobby
/** what you wear with these settings */
export const mineWears = (c) => { const l = c.look, W = WEARS[mineOf(c).id] || WEARS.ice; return nameOf({ draw: SUITS[l?.suit] || W[1], body: l?.rider || W[0], lid: l?.helmet || W[2] }); };
/** and one of the five others. manner = whose place he has (light.js, othersOf): whoever stands in for you in RED's place is still RED in his ways */
export const theirWears = (c, r) => { const L = look(`six-${r.manner || r.id}`); return nameOf({ ...L, draw: L.draw === look(mineWears(c)).draw ? 'ice' : L.draw }); };
