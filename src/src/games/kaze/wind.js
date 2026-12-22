// KAZE wind: ONE field, in space and time, that everything on the page reads: bamboo, grass, leaves, blossom, snow, mist,
// smoke, banners, lamps, hat cords and the scarf. at(x, y) is how hard the air pushes at a place in the world, signed
// (+ to the right). About 0.15 is a lull, 0.6 a breeze, 1 and over a gust. Gusts are fronts: they rise at one side of the
// sheet, cross it at a walking pace and leave it still behind them, so two reeds never bow together unless they stand
// together. The road itself blows into his face (his cloth streams behind him); the wind he calls goes where he is going.
// Pure: no canvas, no sim writes, the same numbers for the same steps.
import { noise1, clamp } from './brush.js';

export const GUST_V = 250; // units a second a front travels
const ease = (a, b, dt, k) => a + (b - a) * (1 - Math.exp(-dt * k));
const DIR = -1; // the way the air goes when nobody is calling it

export function makeWind(seed = 3) { return { t: 0, ph: 0, seed, base: 0.4, k: 0, dir: DIR, call: null, burst: 0, lvl: 0, still: 1 }; }

// mood: how much of the chapter's wind is abroad. It gets up before a duel, dies as the hands go to the hilts, comes back after
export function moodOf(s) {
  if (s.phase === 'standoff' && s.so) return s.so.st === 'walk' ? 2.1 : /^(ready|hold|strike)$/.test(s.so.st) ? 0.06 : 0.9;
  if (s.phase === 'speech' || s.phase === 'intro') return 1.9;
  if (s.arena) return s.arena.boss ? 0.95 : 0.7;
  let near = 1e9; for (const e of s.ev || []) if (!e.done && (e.t === 'standoff' || e.t === 'boss') && e.x > s.p.x - 40) near = Math.min(near, e.x - s.p.x);
  return 1 + 0.95 * clamp((900 - near) / 650, 0, 1); // the air knows first
}
export function stepWind(W, s, dt, chapterWind = 0.4) {
  W.t += dt; W.ph += dt * GUST_V; const m = moodOf(s); W.still = m;
  W.base = ease(W.base, 0.42 + chapterWind * 0.75, dt, 2); W.k = ease(W.k, m, dt, m < W.k ? 3 : 0.9);
  if (W.call) { const C = W.call; C.t += dt; C.x += C.dir * C.v * dt; if (C.t > C.life) W.call = null; }
  W.burst = ease(W.burst, 0, dt, 0.8); W.lvl = Math.abs(windAt(W, s.p.x)); return W;
}
// a gust somebody made: it leaves from x and runs one way
export function callGust(W, x, dir, str = 1.5, v = 430, life = 3.4) { W.call = { x, dir, str, v, life, t: 0 }; }

export function windAt(W, x, y = 60) {
  // the travelling part: value noise read upwind, squared up so there are gaps between the gusts
  const u = (x - W.dir * W.ph) / 760, a = noise1(u, W.seed), b = noise1(u * 2.7 + 9, W.seed + 5), g = clamp((a * 0.74 + b * 0.26 - 0.34) * 2.3, 0, 1);
  const lull = 0.35 + 0.65 * clamp((noise1(W.t / 7.5, W.seed + 11) - 0.2) * 1.9, 0, 1); // some minutes are quieter than others
  const riffle = (noise1((x - W.dir * W.ph * 1.35) / 120, W.seed + 21) - 0.5) * 0.34; // and the small shivers inside a gust
  const h = 0.72 + 0.28 * clamp(y / 160, 0, 1.6); // slower along the ground
  let w = W.dir * W.base * W.k * (0.14 + 1.42 * g * g * (3 - 2 * g) * lull) * (1 + riffle) * h;
  const C = W.call; if (C) { const d = (C.x - x) * C.dir, k = Math.min(1, C.t / 0.25) * Math.min(1, (C.life - C.t) / 0.9); if (d > -140) { const q = d < 0 ? 1 + d / 140 : Math.exp(-d / 520); w = w * (1 - q * k) + C.dir * C.str * q * k * h; } }
  return w;
}
