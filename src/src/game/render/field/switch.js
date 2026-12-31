// The change in the garage from the street to the race of light and back: 2000 ms from the tap to the hit. Still empty. engine.js counts the time (lobby()), says { type: 'lobby', way, hit: true } at HIT and calls this once a picture before it draws.
export const HIT = 2000;
export function createSwitch(ctx) { // eslint-disable-line no-unused-vars
  return {
    /** t = milliseconds since the tap, it runs on past HIT until the race starts, null = put everything back. way = 1 in, -1 out. full = false: less movement asked for, t is HIT at once. Rows of light: ctx.U.uRows */
    step(t, way, full) {}, // eslint-disable-line no-unused-vars
  };
}
