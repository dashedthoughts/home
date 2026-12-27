// The bikes that have a file of their own. Each one exports the same thing:
//   build(q, K)   its shape. q 0..1 = how fine, K = the tools (kit.js). Returns K.whole({ ... })
//   seat          the view from the saddle (cockpit.js, SEATS)
//   measure       what a livery's brush needs to know (vehicles.js, measure)
//   opts          its own colours for the slots (vehicles.js, dress), if any
// TSUBAME came first and is still drawn in vehicles.js: buildBike.
import veleno from './veleno.js';
import kolben from './kolben.js';
import vektor from './vektor.js';
import kurenai from './kurenai.js';

export { wire } from './vektor.js'; // the lines of VEKTOR, for its entrance
export const BIKES = { veleno, kolben, vektor, kurenai };
export const isBike = (kind) => kind === 'bike' || Object.hasOwn(BIKES, kind);
export const BIKE_SEATS = Object.fromEntries(Object.entries(BIKES).map(([k, b]) => [k, b.seat]));
