// THE CHANGE in the garage from the street to the race of light and back: 2000 ms from the tap to the hit, 1200 ms back. engine.js counts the time (lobby()), says { type: 'lobby', way, hit: true } at HIT and calls step() once a picture before it draws.
// Here stands what happens when. In: the city goes out in four rows and the room is dark (0 to 500), one white line crosses the floor (500 to 700), two sheets of light part from the rider and draw the machine (700 to 1420), its covers shut from the rider outwards (1340 to 1880), and at 2000 everything is full in one picture.
// Back: the machine runs in on itself (0 to 500), one black picture, and the city comes up again row by row (500 to 1000).
// What it is drawn with is in room.js. The same room is the lobby of that world, for as long as you stay in it.
import { createRoom, smooth, clamp } from './room.js';
import { reveal, T } from './reveal.js';

export const HIT = 2000, BLACK = 500, BACK = 1200;
/** how long the clock runs, by way: into that world, out of it, and 2 = in there the first machine comes out (reveal.js) */
export const wayEnds = (way) => (way === 2 ? T.end : way > 0 ? HIT : BACK);
const ROWS = [90, 60, 36, 18, 0], LIGHT = [1, 0.8, 0.55, 0.3, 0.12], WAY = [[700, 0], [850, 0.41], [950, 0.6], [1250, 1.1], [1300, 1.17], [1420, 1.42]];
const along = (P, t) => { if (t <= P[0][0]) return P[0][1]; for (let i = 1; i < P.length; i++) if (t < P[i][0]) { const [a, x] = P[i - 1], [b, y] = P[i]; return x + ((y - x) * (t - a)) / (b - a); } return P.at(-1)[1]; };
/** where the tip of the line on the floor is, metres to the right of the machine's middle */
export const tipAt = (t) => { const k = clamp((t - 500) / 200, 0, 1); return -5.2 + 10.6 * (k * k * (2.2 - 1.2 * k)); };
/** the city at t: how far from you there is still light, metres (null: all of it), and how bright the picture is */
export function city(t, way) {
  const k = way > 0 ? Math.floor(clamp(t, 0, 499) / 125) : 4 - Math.floor(clamp(t - BLACK, 0, 500) / 125); // four rows, one every 125 ms
  if (k <= 0 && way < 0) return { far: null, light: 1 }; const s = way > 0 ? smooth(0, 90, clamp(t, 0, 499) % 125) : 1, i = way > 0 ? k : k - 1;
  return { far: ROWS[i], light: way > 0 ? LIGHT[i] + (LIGHT[i + 1] - LIGHT[i]) * s : LIGHT[i] };
}
/** the room at t: what room.js shows of it */
export function room(t, way) {
  const o = { draw: null, tip: [0, 0], haze: 1, seam: 1, ring: 1, glass: 1, wave: [-1, 0], motes: 1, cover: 1, empty: false, sparks: null };
  if (way < 0) { const k = 1 - smooth(250, 500, t); Object.assign(o, { motes: 0, haze: k, seam: k, ring: k, cover: k > 0.5 ? 1 : 0 }); if (t > 200) o.draw = { x: 1.42 * (1 - smooth(230, 490, t)), shut: 1 - smooth(200, 330, t), lamps: 0.62, sheet: 0, cut: 0.8, strokes: 0.5 * k }; return o; }
  if (t >= HIT) { const a = (t - HIT) / 1000; if (a < 0.7) { const d = a < 0.3 ? a * 40 : 12 + (a - 0.3) * 6; o.wave = [d, a < 0.3 ? 1 : 0.4 * (1 - smooth(0.3, 0.7, a))]; } return o; }
  const come = smooth(640, 1010, t), x = along(WAY, t), half = 1 - 0.5 * smooth(880, 1000, t) /* where it meets the tyres it would burn out */, sheet = t < 700 ? 0 : smooth(700, 760, t) * half * (1 - 0.3 * smooth(1000, 1300, t)) * (1 - smooth(1330, 1440, t));
  Object.assign(o, { haze: 0.08 + 0.5 * come, seam: 0.6 * come, ring: 0.45 * smooth(1300, 1800, t), motes: 0, cover: 0, glass: 1, sparks: t / 1000, tip: [tipAt(t), t < 500 ? 0 : t < 700 ? 1 : 0.16 + 0.84 * Math.exp(-(t - 700) / 90) - 0.16 * smooth(1200, 1500, t)] });
  o.empty = t < 660; o.draw = { x, shut: clamp((t - 1340) / 540, 0, 1), lamps: 0.62, sheet, cut: t < 700 ? 0 : half * (1 - smooth(1360, 1440, t)), strokes: smooth(700, 860, t) * (1 - 0.6 * smooth(1500, 1900, t)) }; return o;
}

export function createSwitch(ctx) {
  let R = null, at = null, struck = false, t0 = 0, quiet = 90; /* pictures of the garage before the room is made: nobody waits for it at the door (test/open.test.mjs) */ const rows = ctx.U.uRows.value, all = () => rows.set(0, 0, 1e9);
  const made = () => (R ||= createRoom(ctx));
  return {
    /** t = milliseconds since the tap, it runs on past HIT until the race starts, null = put everything back. way = 1 in, -1 out, 2 = the first machine comes out. full = false: less movement asked for, t is HIT at once. Rows of light: ctx.U.uRows */
    step(t, way, full) { if (t === null) { at = null; all(); return; } if (!at || at.way !== way || t < at.t) { struck = false; t0 = 0; } at = { t, way, full }; },
    /** is it the room that is to be drawn, and not the garage? lit = the settings are those of the race of light */
    inside(lit) { const now = at ? (at.way === 2 ? true : at.way > 0 ? at.t >= BLACK : at.t < BLACK) : lit; if (!now) R?.leave(); return now; },
    /** how bright the picture is */
    get light() { if (at?.way === 2) return 1; if (at && at.way < 0 && at.t >= BLACK && at.t < BLACK + 60) return 0; return at && !(at.way > 0 ? at.t >= BLACK : at.t < BLACK) ? (at.t >= HIT ? 1 : city(at.t, at.way).light) : at && at.way > 0 && at.t < BLACK + 16 ? 0 : 1; },
    /** the garage, while it goes out or comes back */
    street(me) { if (!R && !at && quiet-- > 0) return; const m = made(); m.ready(me); if (!at || at.t >= HIT) { all(); m.dark(null, null); return; } const c = city(at.t, at.way); if (c.far == null) all(); else rows.set(me.root.position.x, me.root.position.z, c.far + 6); m.dark(me.root.position, c.far == null ? null : c.far + 8); },
    /** the room, one picture. K: see room.js */
    show(me, K, clock) { const m = made(); all(); m.dark(null, null); if (!at && (quiet-- <= 0 || m.staged)) m.ready(me); /* whoever opens the game in here never came past the garage: what cuts the machine open has to be there before it is asked for */ if (at && at.way === 1 && !struck && at.t < HIT) { struck = true; m.strike(0.5, 0.7, (s) => tipAt(s * 1000)); } m.show(me, at?.way === 2 && at.t < T.end ? reveal(at.t) : at && at.way !== 2 ? room(at.t, at.way) : room(1e6, 1), K, clock); },
    /** a drive begins: nothing of it stays */
    away() { if (R) R.leave(); if (rows.z < 1e8) all(); },
    /** behind the picture: what the room will want. True when there is nothing left */
    lay(ms, both) { return made().lay(ms, both); }, get room() { return R; }, dispose() { R?.dispose(); },
  };
}
