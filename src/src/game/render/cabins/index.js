// Which cabin sits in which car. Each file draws one car's inside (see kit.js for what it is built from). A car without a file of its own gets
// the classic cabin, a bike the saddle. Only the car somebody drives is ever built.
import vanta from './vanta.js';
import yoru from './yoru.js';
import vespera from './vespera.js';
import tenrai from './tenrai.js';
import ryusei from './ryusei.js';
import skadi from './skadi.js';
import aliseo from './aliseo.js';
import tsubame from './tsubame.js';
import classic from './classic.js';
import saddle from './saddle.js';

const CABINS = { wedge: vanta, yoru, vespera, tenrai, ryusei, skadi, aliseo, bike: tsubame };
export const cabinOf = (kind, seat) => CABINS[kind] || (seat.bike ? saddle : classic);
