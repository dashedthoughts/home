// THE START of a race of light: one glide of the lens along a row of dark machines, 2.2 s, and then the lights (script: whoever stands in front burns alone and fills half the picture, the other four go on one after the other as the lens passes them, you come last, and it settles behind you).
// Pure numbers. engine.js keeps the time (opening), world.js asks startShot where the lens is and dims the machines with burning().
import { LOW } from '../lens.js';

/** seconds: first = the one in front comes on, from, to · rest = when the second one does, step = between two of them, on = how long each takes · you, from, to · all = and behind you */
export const ROW = { first: [0.18, 0.62], rest: 0.9, step: 0.1, on: 0.14, you: [1.42, 1.86], glide: [0.8, 1.55], round: [1.45, 2.2], all: 2.2 };
const clamp = (v) => (v < 0 ? 0 : v > 1 ? 1 : v), ease = (v) => { const u = clamp(v); return u * u * u * (u * (u * 6 - 15) + 10); }, mix = (a, b, u) => a + (b - a) * u, span = (t, [a, b]) => (t - a) / (b - a), D = Math.PI / 180;
/** a tube that strikes: a flash, dark again, half, and then it burns */
const strike = (u) => (u <= 0 ? 0 : u >= 1 ? 1 : u < 0.12 ? 0.75 : u < 0.3 ? 0.04 : u < 0.4 ? 0.5 : u < 0.5 ? 0.12 : 0.2 + 0.8 * ((u - 0.5) / 0.5) ** 0.7);
/** how strongly machine i of the row burns at t: 0 the one in front, 1.. the others from front to back, -1 you */
export const burning = (t, i) => (i < 0 ? strike(span(t, ROW.you)) : i === 0 ? strike(span(t, ROW.first)) : clamp((t - ROW.rest - (i - 1) * ROW.step) / ROW.on));
/** who comes on between a and b: the numbers as above */
export const comesOn = (a, b, n) => { const out = []; for (let i = -1; i < n; i++) { const at = i < 0 ? ROW.you[0] : i ? ROW.rest + (i - 1) * ROW.step : ROW.first[0]; if (at > a && at <= b) out.push(i); } return out; };
/** the lens at t, as opening.js, shot(): foes from the front, each { d, x }, you { d, x } → { d, x, y, td, tx, ty, fov } */
export function startShot(t, foes, you, out = {}) {
  const A = foes[0], a = { d: A.d + mix(3.4, 3, clamp(t / 0.9)), x: A.x + 1.5, y: 0.45, td: A.d - 3, tx: A.x + 1.25, ty: 0.72, fov: 52 }; // before the front wheel of the one in front, looking back: he fills the right half
  const g = ease(span(t, ROW.glide)), b = { d: you.d + 3.6, x: you.x - 1.5, y: 0.8, td: you.d, tx: you.x - 0.2, ty: 0.75, fov: 50 }; // down the middle of the row, to you
  for (const k in a) out[k] = mix(a[k], b[k], g); const mid = Math.sin(Math.PI * g); out.x = mix(a.x, b.x, g) * (1 - mid * 0.6); out.td -= mid * 4; if (t < ROW.round[0]) return out;
  const r = ease(span(t, ROW.round)), from = Math.atan2(b.x - you.x, b.d - you.d), turn = mix(from, -Math.PI, r), R = mix(Math.hypot(b.x - you.x, b.d - you.d), LOW.back, r); // round your left side to where the drive begins
  const ahead = mix(0, 20 - LOW.back, r * r); return Object.assign(out, { d: you.d + Math.cos(turn) * R, x: you.x + Math.sin(turn) * R, y: mix(b.y, LOW.h, r), td: you.d + ahead, tx: mix(b.tx, you.x, r), ty: mix(b.ty, LOW.h + Math.tan(LOW.up * D) * 20, r), fov: mix(b.fov, LOW.from, r) });
}
