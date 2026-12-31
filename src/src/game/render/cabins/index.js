// Which cabin sits in which car. Each file draws one car's inside (see kit.js for what it is built from). A car without a file of its own gets
// the classic cabin, a bike the saddle. Only the car somebody drives is ever built.
import vanta from './vanta.js';
import yoru from './yoru.js';
import vespera from './vespera.js';
import tenrai from './tenrai.js';
import ryusei from './ryusei.js';
import skadi from './skadi.js';
import aliseo from './aliseo.js';
import sturm from './sturm.js';
import colosse from './colosse.js';
import falce from './falce.js';
import veleno from './veleno.js';
import diva from './diva.js';
import vektor from './vektor.js';
import kurenai from './kurenai.js';
import classic from './classic.js';
import saddle from './saddle.js';

const CABINS = { wedge: vanta, yoru, vespera, tenrai, ryusei, skadi, aliseo, sturm, colosse, bike: falce, veleno, diva, vektor, kurenai, white: vektor };
/** each file builds in steps, one part of the car after the other: steps() for whoever has time, build() for whoever wants it now */
const whole = (C) => ({ ...C, steps: C.build, build(D, kind) { const g = C.build(D, kind); for (;;) { const s = g.next(); if (s.done) return s.value; } } }), READY = new Map();
export const cabinOf = (kind, seat) => { const C = CABINS[kind] || (seat.bike ? saddle : classic); if (!READY.has(C)) READY.set(C, whole(C)); return READY.get(C); };
