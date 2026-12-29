// The bikes that have a file of their own. Each one exports the same thing:
//   build(q, K, police)   its shape. q 0..1 = how fine, K = the tools (kit.js), police = the patrol's. Returns K.whole({ ... })
//   force         true: it has a form for the patrol
//   seat          the view from the saddle (cockpit.js, SEATS)
//   measure       what a livery's brush needs to know (vehicles.js, measure)
//   opts          its own colours for the slots (vehicles.js, dress), if any
//   tint          its own second colour under a paint, by the paint's name, if any
import falce from './falce.js';
import veleno from './veleno.js';
import kolben from './kolben.js';
import vektor from './vektor.js';
import kurenai from './kurenai.js';

export { wire } from './vektor.js'; // the lines of VEKTOR, for its entrance
export const BIKES = { bike: falce, veleno, kolben, vektor, kurenai };
export const isBike = (kind) => Object.hasOwn(BIKES, kind);
export const BIKE_SEATS = Object.fromEntries(Object.entries(BIKES).map(([k, b]) => [k, b.seat]));
