// The cars that have a file of their own in marques/, all our own: a rounded nineties coupe with a skin of its own (marques/yoru.js), an eighties twelve with blades down its sides, a hybrid with the air running through
// it, a nineties twin turbo on a tuner's diet, and a northern one with a visor for a windscreen (marques/skadi.js). An era each, never a maker.
//
// Each spec is the same curves as the others in vehicles.js plus:  cut(z, H, y) = how deep the flank is cut in there, metres
// rake(z, y) = how far a point near the nose or the tail leans back or forward
// dip(z, a) = how far the deck drops, a = 0 on the centre line to 1 at the edge · zs = extra stations where the shape turns fast
// wrR, twR, archR = the rear axle's own sizes · poke, camber = how the wheels sit, front and rear · sz, seatUp = where the seats are
// own(c) = a body of its own (marques/shell.js): the shared skin, glass and people stay away, and it makes all of them, a step at a time
// visor = no painted pillars, rails or roof panel from the shared builder: faces(c) lays the roof and the engine cover round the glass itself
// faces(c) = everything laid on the body. Forward is -z, right is +x, metres. seat = what the cabin in cockpit.js needs.
import { ss, mix, tag } from './marques/tools.js';
import { yoru, dish } from './marques/yoru.js';
import { vespera } from './marques/vespera.js';
import { starWheel } from './marques/vespera-side.js';
import { tenrai, twin } from './marques/tenrai.js';
import { ryusei } from './marques/ryusei.js';
import { star } from './marques/ryusei-kit-side.js';
import { skadi, fork } from './marques/skadi.js';
import { aliseo, twin as twist } from './marques/aliseo.js';
import { sturm, loop } from './marques/sturm.js';
import { colosse, tulip } from './marques/colosse.js';
import { vanta } from './marques/vanta.js';
import { split } from './marques/vanta-side.js';
import { COP_WHEELS } from './cops/kit.js';
import { ROAD_WHEELS } from './road/kit.js';
export { tag };

export const MARQUES = { wedge: vanta, yoru, vespera, tenrai, ryusei, skadi, aliseo, sturm, colosse };

/** what the cabin builder needs to seat the driver in each: the same shape as SEATS in cockpit.js */
export const COCKPITS = Object.fromEntries(Object.entries(MARQUES).filter(([, s]) => s.seat).map(([k, s]) => [k, s.seat]));

// ---------------------------------------------------------------- wheels: x = across, the outside face at +h
const TAU = Math.PI * 2;
export const WHEELS = {
  five: starWheel, // VESPERA 12, beside its side
  star, // RYUSEI TT, beside its side
  twin, // TENRAI HX, beside its drawing
  fork, // SKADI V8, beside its drawing
  dish, // YORU 90, beside its drawing
  twist, // ALISEO V6, beside its drawing
  tulip, // COLOSSE W16, beside its drawing
  loop, // STURM V8, beside its drawing
  split, // VANTA GT, beside its flank
  ...COP_WHEELS, // the police: cops/kit.js
  ...ROAD_WHEELS, // the cars on the road: road/kit.js
};
