// THE BOOST OF A MACHINE OF LIGHT, as one gesture: everything draws in for a moment, then the cell in its tail lets go. Plain numbers of the time since the press, so that a test can hold them (test/burn.test.mjs):
// light-view.js moves the lens by them and gives the rest to the paint of the machine (vehicles.js, uCell, uFlare). Nothing here knows the ride, it only looks at it.
export const CELLS = 5;
/** seconds: draw = it holds its breath, in = the lens goes to the machine, back = and falls away again · again = a press sooner than this after the last one burns without the gesture
 *  near, low = how far the lens dips towards it, a share of its distance and metres: hardly at all, it only breathes in · tight, wide = degrees at the draw and while it burns · away = metres it hangs back while it burns
 *  heart = the middle of the cell's drive, metres along the machine: from there the light runs both ways, at run metres a second, and again every beat as long as it burns */
export const BURN = { draw: 0.075, in: 0.33, back: 0.6, again: 1.3, near: 0.07, low: 0.04, tight: 1.6, wide: 9, away: 1.15, heart: -0.2, run: 4.2, beat: 0.5, dies: 0.55 };
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), soft = (u) => { const t = clamp(u, 0, 1); return t * t * t * (t * (t * 6 - 15) + 10); };
/** 0..1: the breath before it, t seconds after the press */
export const drawn = (t) => (t < 0 ? 0 : t < BURN.draw ? soft(t / BURN.draw) : 1 - soft((t - BURN.draw) / 0.09));
/** 0..1: how near the lens is to the machine */
export const pushed = (t) => (t < BURN.draw ? 0 : t < BURN.draw + BURN.in ? soft((t - BURN.draw) / BURN.in) : 1 - soft((t - BURN.draw - BURN.in) / BURN.back));
/** 0..1: the last cell, t seconds after it ran dry: out, once more, and gone */
export const dying = (t) => (t < 0 || t >= BURN.dies ? 0 : t < 0.09 ? 1 - t / 0.09 : t < 0.2 ? 0 : t < 0.26 ? (t - 0.2) / 0.06 : (1 - soft((t - 0.26) / (BURN.dies - 0.26))) * 0.9);

/** out: cells 0..CELLS that glow · flare = how hot they are, 1 = as they always are · lines = how bright the lines are, 1 = as always · front, pulse = where the light is that runs through them, metres from the heart, and how strong · draw, push, wide = the lens, 0..1 each · surge = the light behind it, 0..1 · fired = now it lets go, in this picture */
export function createBurn() {
  const out = { cells: CELLS, flare: 1, lines: 1, front: 9, pulse: 0, draw: 0, push: 0, wide: 0, surge: 0, fired: false }; let t = 9, of = null, was = false, big = false, off = 9, seen = 0, ok = 1, ease = 0;
  return { out, step(S, dt, full, still = false) {
    const on = !!S.B.boosting && !S.down, n = clamp(S.boost || 0, 0, 1) * CELLS;
    if (of !== S) { of = S; t = off = 9; was = on; big = false; seen = n; out.wide = out.surge = ease = 0; }
    if (on && !was) { if (t > BURN.again) { big = true; ok = still ? 0 : 1; } else big = false; t = 0; off = 9; } if (!on && was && n < 0.15 && !S.down) off = 0; was = on;
    const t0 = t; t = Math.min(9, t + dt); off = Math.min(9, off + dt); out.fired = big && full && t0 <= BURN.draw && t > BURN.draw;
    if (still) ok = Math.max(0, ok - dt * 6); // a right angle has the lens to itself
    seen += clamp(n - seen, -6 * dt, 9 * dt); out.cells = off < BURN.dies ? Math.max(seen, 0.35 * dying(off)) : on ? Math.max(seen, 0.35) : seen; // the last one glows as long as it is asked for
    const d = big && full ? drawn(t) : 0, after = t - BURN.draw, hot = on ? 1 : 0;
    out.draw = d * ok; out.push = big && full ? pushed(t) * ok : 0; { const q = 1 - Math.exp(-dt * (hot ? 7 : 3.4)); ease += ((hot && after > 0 ? 1 : 0) - ease) * q; out.wide += (ease - out.wide) * q; } // eased twice: it neither starts nor stops with a jerk
    out.surge += ((hot && after > 0 ? 1 : 0) - out.surge) * (1 - Math.exp(-dt * (hot ? 14 : 4))); const first = Math.max(0, 1 - Math.max(0, after) / 0.55);
    out.flare = 1 + 0.9 * d + out.surge * (full ? 0.35 + 0.6 * first * first : 0.3); out.lines = (1 - 0.62 * d) * (1 + 0.35 * out.surge);
    if (!full || after < 0 || (!on && after > 0.4)) { out.front = 9; out.pulse = 0; } else { const k = Math.floor(after / BURN.beat); out.front = (after - k * BURN.beat) * BURN.run; out.pulse = k === 0 && big ? 3 : 0.9; }
    return out;
  } };
}
