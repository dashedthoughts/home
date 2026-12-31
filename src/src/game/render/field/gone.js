// Somebody met a barrier square on: he breaks into points of light, and is built again where he was (rules: light-race.js, shatter and broken; how a part is made: render/light-view.js).
// Still empty but for hiding the machine while it is in pieces, so that the race can be ridden.
import { RIDE } from '../../light.js';

/** seconds since the blow: until burst the pieces fly, until fall they come down, from lines on the outline is drawn again, at RIDE.build the body is there */
export const GONE = { burst: 0.15, fall: 0.6, lines: 1.2, body: RIDE.build };
export function createGone(ctx) {
  return {
    /** S.down = seconds since the blow, 0 = he rides. world.js has placed the machine already when this is called for the lens, so hiding it here holds for the whole picture */
    step(S) { const v = ctx.me(); if (S.down > 0 && S.down < GONE.lines) v.root.visible = false; },
    /** e.type 'shatter': { side, V, d, x, phi, lean } where he broke and how he lay · 'rebuild': he rides again */
    on() {},
  };
}
