// STREET FIGHT: what a takedown looks like. Nearly always the camera stays behind you and the bike stays in your hands: the clock sags for a third of a second (sag) and he is thrown out beside you.
// Once in a race at the most there is a scene of its own, and only for the one that means something (meant): it puts you in front, it was the last of them on his wheels, or it was the one you are out for.
// Pure numbers, no picture and no page: engine.js runs the clock and the keys by it, render/world.js puts the lens there, test/takedown.test.mjs checks it.
//
//   hold   a tenth of a second in your own view: the blow   ·   cut   another camera, slow motion   ·   left   a hard cut back behind you, the bike is yours, and the clock picks up. It never swings round
//
// Meanwhile the ride is held for you (S.scene, sim.js): the line and the speed you had, and nobody can touch you.
import * as TRACK from './track/circuit.js';

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), lerp = (a, b, t) => a + (b - a) * t, smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
/** seconds of your own time: hold = until the cut, end = the cut back, back = until the clock runs as ever and somebody can touch you again, deaf = the tail of the blow itself is no wish to be off
 *  last = metres before the line that belong to the race · ahead = for so many seconds nobody and nothing may be coming, near = metres that count as there, beside = and to the side for a car, bend = m/s2, more than that is a bend · least = m/s, slower than that nobody comes off far enough to be looked at · fast = m/s, a fall at that speed is worth a look by itself · tough = who takes that much is a hard man · slow, late = how fast the clock runs at first and at the end */
export const TAKE = { hold: 0.13, end: 1.28, back: 0.3, deaf: 0.3, last: 700, ahead: 3, near: 12, beside: 2.8, bend: 13, least: 18, fast: 54, tough: 1.4, slow: 0.32, late: 0.62 };
const ARMS = { bat: 1, chain: 1, baton: 1 };

/** why this one deserves a scene, or '' if it does not. e = the event 'floored' (brawl.js), R = who fell */
export function solid(e, R = {}) {
  if (!e || e.by !== 'YOU' || e.who === 'YOU' || Math.abs(e.V || 0) < TAKE.least) return ''; if (e.into) return e.into; if (R.cop) return 'cop'; if (ARMS[e.kind]) return e.kind; if ((R.brawl?.hpMax || 1) >= TAKE.tough) return 'tough'; return Math.abs(e.V || 0) >= TAKE.fast ? 'fast' : '';
}
/** does this one mean something? 'first' = it puts you in front · 'named' = the one the season remembers best: nobody has a worse grudge against you (cfg.fight.grudges) · 'last' = nobody of them is left on his wheels · '' = one of many */
export function meant(S, R, cfg = {}) {
  if (!R || R.cop) return ''; if (R.d > S.d && S.pos === 2) return 'first'; const G = cfg.fight?.grudges || {}, g = G[R.id] || 0; if (g <= -0.5 && Object.values(G).every((v) => v >= g)) return 'named';
  return (S.rivals || []).length > 1 && S.rivals.every((o) => o === R || o.id === R.id || o.brawl?.down) ? 'last' : '';
}
/** is the road yours for the next seconds? No other rider, no police, no car in your way and no bend */
export function clear(S, R) {
  const V = Math.max(8, S.B?.V || 0), far = V * TAKE.ahead; for (let s = 0; s <= far; s += 4) { TRACK.sample(TRACK.main, TRACK.wrap(S.d + s), Q); if (V * V * Math.abs(Q.k) > TAKE.bend) return false; }
  const meets = (o, near) => { const g = o.d - S.d, h = g + ((o.V || 0) - V) * TAKE.ahead; return Math.min(g, h) < near && Math.max(g, h) > -near; };
  for (const o of [...(S.rivals || []), ...(S.patrol || [])]) if (o !== R && o.id !== R?.id && !o.brawl?.down && meets(o, TAKE.near)) return false; if (S.siren || (S.patrol || []).some((o) => o !== R && !o.brawl?.down && Math.abs(o.d - S.d) < 60)) return false;
  return !(S.cars || []).some((c) => Math.abs(c.x - S.x) < TAKE.beside && meets(c, TAKE.near));
}
/** may there be one at all? wreck = the fall that ends your race: nothing comes after it, so nothing can be in the way of it */
export function allowed(S, cfg = {}, wreck = false) {
  if (!S.brawl || cfg.scenes === false || cfg.effects === 'reduced' || S.pi || S.count > 0 || S.done || S.house) return false; if (wreck) return true;
  return !S.over && !S.down && !S.foot && !S.shown && !(S.end && S.end - S.d < TAKE.last);
}
/** every other one: how fast time runs t seconds after it. Never still, and soon over */
export const SAG = { low: 0.42, at: 0.2, end: 0.38 };
export const sag = (t) => (t < 0 || t >= SAG.end ? 1 : lerp(SAG.low, 1, smooth(SAG.at, SAG.end, t)));
/** how fast time runs, t seconds after the blow */
export const clock = (t) => (t < TAKE.hold ? 0.05 : t < TAKE.end ? lerp(TAKE.slow, TAKE.late, smooth(0.7, TAKE.end, t)) : lerp(TAKE.late, 1, smooth(0, TAKE.back, t - TAKE.end)));

// ---------------------------------------------------------------- the cameras. All in metres along the road (d) and to the right of its middle (x), y = over the road, from where he is (h) and to which side he goes (s)
// u = 0 at the cut, 1 when the camera lets go. a = where he was at the cut, V = how fast he was, g = seconds of the race since then
export const SHOTS = {
  /** before him on the road, low, and he comes at the glass. Between him and you: you go by under it, not through it */
  meet: (o, u, h, s) => { o.d = h.d + lerp(7.6, 9.4, u); o.x = h.x - s * lerp(0.6, 1.15, u); o.y = lerp(0.55, 2.1, u * u); o.td = h.d; o.tx = h.x - s * lerp(0.35, 0, u); o.ty = 0.62; o.fov = lerp(42, 33, u); },
  /** from the open side of the road, a little behind: him, and what he goes into */
  flank: (o, u, h, s) => { o.d = h.d - lerp(4.2, 3, u); o.x = h.x - s * lerp(4.6, 5.2, u); o.y = lerp(0.75, 1.15, u); o.td = h.d + lerp(0.6, 0.2, u); o.tx = h.x; o.ty = 0.68; o.fov = 50; },
  /** from over the road ahead, looking down on it */
  crane: (o, u, h, s) => { o.d = h.d + lerp(6.4, 4.6, u); o.x = h.x - s * lerp(2.2, 3, u); o.y = lerp(4.4, 3.1, u); o.td = h.d - 0.2; o.tx = h.x; o.ty = 0.4; o.fov = 48; },
  /** a man with a long lens at the roadside: it stands still and turns after him as he goes by */
  stand: (o, u, h, s, a, V) => { o.d = a.d + V * 0.36; o.x = a.x - s * 4.4; o.y = 1.05; o.td = h.d; o.tx = h.x; o.ty = 0.62; o.fov = clamp((2 * Math.atan(1.75 / Math.max(2, Math.hypot(o.d - h.d, o.x - h.x))) * 180) / Math.PI, 13, 52); },
};
/** which of them suits what happened, the best first */
const SUITS = { wall: ['flank', 'meet', 'crane', 'stand'], post: ['flank', 'crane', 'meet', 'stand'], traffic: ['crane', 'flank', 'stand', 'meet'], fast: ['stand', 'meet', 'crane', 'flank'], cop: ['meet', 'crane', 'stand', 'flank'], wreck: ['crane', 'meet', 'flank', 'stand'] }, OTHER = ['meet', 'stand', 'flank', 'crane'];
const Q = {}, L = {}, ROOM = 0.55;
/** nowhere behind a barrier: at the openings of the side roads the houses stand far behind it */
export function kept(o) { TRACK.sample(TRACK.main, TRACK.wrap(o.d), Q); o.x = clamp(o.x, ROOM - Math.min(Q.wl, Q.bl), Math.min(Q.wr, Q.br) - ROOM); return o; }
/** where the camera stands, kept between the barriers and under the roof */
export function place(o, shot, u, h, side, a, V, roof = false) {
  SHOTS[shot](o, clamp(u, 0, 1), h, side, a, V); kept(o); if (roof) o.y = Math.min(o.y, 3.6); return o;
}
/** does the box of a car stand on the line from the lens to him, or on the lens itself? */
function hides(c, cd, o) { const w = (c.w || 1.9) / 2 + 0.25, l = (c.l || 4.4) / 2 + 0.35; for (let k = 0; k < 0.72; k += 0.12) if (Math.abs(lerp(o.d, o.td, k) - cd) < l && Math.abs(lerp(o.x, o.tx, k) - c.x) < w && lerp(o.y, o.ty, k) < (c.kind === 'truck' || c.kind === 'van' ? 3 : 1.6)) return true; return false; }
/** a camera for it: the best that has him in full view all the way, and never the same twice in a row. h = where he is, V = his speed along the road */
export function pick(S, why, h, side, V, last = '') {
  const order = (SUITS[why] || OTHER).filter((k) => k !== last); let best = order[0], least = 1e9, him = { d: 0, x: 0 };
  for (const shot of order) { let bad = 0; for (const u of [0, 0.3, 0.6, 1]) { const g = u * 0.72; TRACK.sample(TRACK.main, TRACK.wrap(h.d), Q); him.d = h.d + V * 0.86 * g; him.x = clamp(h.x + side * 3.8 * g, 0.5 - Q.wl, Q.wr - 0.5); place(L, shot, u, him, side, h, V); for (const c of S.cars || []) if (Math.abs(c.d - S.d) < 60 && hides(c, c.d + (c.V || 0) * g, L)) bad++; } if (bad < least) { least = bad; best = shot; } if (!bad) break; }
  return best;
}

/** one after the other, for the whole race. begin() says yes or no, step() once a picture with the seconds that went by */
export function createTakes() {
  let on = null, shot = '', was = {};
  /** the hands of the player: what is pressed now that was not pressed before. What he was holding when it began may stay held */
  const pressed = (I, deaf = false) => { let hit = false; for (const k of ['left', 'right', 'down', 'hand', 'punchL', 'punchR']) { if (I[k] && !was[k]) hit = true; if (!deaf || !I[k]) was[k] = !!I[k]; } for (const k of ['axis', 'brake']) { const v = I[k] || 0; if (Math.abs(v - (was[k] || 0)) > 0.35 && Math.abs(v) > 0.3) { hit = true; if (!deaf) was[k] = v; } if (Math.abs(v) < Math.abs(was[k] || 0)) was[k] = v; } return hit; };
  return {
    get on() { return on; },
    /** nothing of it is left. That there has been one is kept with the race (S.shown) */
    reset() { on = null; },
    /** he has come off. Is it worth it? e = the event, R = who, F = his FOOT, I = what is pressed. Returns the scene or null */
    begin(S, cfg, e, R, F, I = {}) {
      const wreck = e.type === 'wreck', why = wreck ? 'wreck' : solid(e, R) || 'fast', what = wreck ? 'wreck' : e.by === 'YOU' && e.who !== 'YOU' && Math.abs(e.V || 0) >= TAKE.least ? meant(S, R, cfg) : ''; if (on || !what || !F || !allowed(S, cfg, wreck) || (!wreck && !clear(S, R))) return null; if (!wreck) S.shown = true;
      const side = (e.side || F.side) < 0 ? -1 : 1, V = Math.max(0, (F.V || 0) * Math.cos(F.h || 0)); shot = pick(S, why, F, side, V, shot); was = {}; pressed(I);
      return (on = { t: 0, why, what, shot, side, V, wreck, id: wreck ? 'YOU' : e.id, at: { d: F.d, x: F.x }, g: 0, cut: false, left: false, skip: false, free: false });
    },
    /** the seconds go by. Returns 'cut' when the other camera takes over, 'left' when it lets go, 'end' when it is over. T.free = the player wants his bike back. With the cut back it is his in any case, and he can see */
    step(dt, I = null) {
      if (!on) return ''; const T = on; T.g += dt * clock(T.t); T.t += dt; if (I) { const deaf = T.t <= TAKE.deaf; /* a key that goes down in the tail of the blow counts if it is still down after it */ if (pressed(I, deaf) && !deaf) { T.free = true; if (!T.left) return this.skip(); } }
      if (!T.cut && T.t >= TAKE.hold) { T.cut = true; return 'cut'; } if (!T.left && T.t >= TAKE.end) { T.left = true; return 'left'; } if (T.t >= TAKE.end + TAKE.back) { on = null; return 'end'; } return '';
    },
    /** a key or a tap: at once back to your own view */
    skip() { if (!on || on.left) return ''; const T = on; T.skip = T.free = true; T.left = true; T.t = Math.max(T.t, TAKE.end); if (!T.cut) { on = null; return 'end'; } return 'left'; },
    /** how fast the clock runs now */
    rate: () => (on ? clock(on.t) : 1),
    /** is the lens behind you again? A cut, on the picture in which it lets go of him */
    back: () => (on && !on.left ? 0 : 1),
    /** 0 at the cut, 1 when it lets go */
    part: () => (on ? clamp((on.t - TAKE.hold) / (TAKE.end - TAKE.hold), 0, 1) : 0),
  };
}
