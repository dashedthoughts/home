// The walls of light, where they would be in the way. They are glass, drawn from the farthest to the nearest; their images in the road do lie over each other, and there the nearest one is whole and the next ones are thinner the further out they stand (the shader: fx.js, createWall, uNear).
import { HARD } from '../../hard.js';
/** How a wall runs out behind a machine, metres. full: as far as that it has its whole height, flat: there it has sunk to the line on the road (the second number: on the black floor, metres of the lap in floor, where all six are to cross; ease = metres until one becomes the other) · glass: between these two the pane between its lines goes
 *  long: there the line has gone out, thinner and dimmer all the way, and nothing is left · old: it also sinks where nobody rides on, and is gone after so many times its life (light.js, WALLS), from the share still of that on */
export const FAR = { full: [130, 130], flat: [250, 270], glass: [70, 170], long: 430, old: 2.2, still: [0.25, 0.5], floor: [3830, 4400], ease: 80 };
/** the race of solid light: a wall stands at its full height exactly as far as it cuts (hard.js, HARD.to), and beyond that it is only a line on the road */
export const CUTS = { full: HARD.to, gone: HARD.to + 12, low: 0.1 };
const up = (x) => Math.min(1, Math.max(0, x));
const soft = (x) => { x = up(x); return x * x * (3 - 2 * x); };
/** where in its whole length a place of it lies, metres: 0 = at the wheel, FAR.long = gone. back = metres behind the machine, laid = metres he has laid in all: while that is less than the whole length, the end is drawn together, so that a short one runs out just as softly. t = how old it is, 1 = gone */
export function tail(back, laid, t, cuts) {
  const L = FAR.long, T = Math.min(L, laid), a = Math.min(cuts ? CUTS.gone : 20, T * 0.35), still = FAR.still[+!!cuts];
  return Math.max(T >= L || back <= a ? back : a + ((back - a) * (L - a)) / Math.max(1e-3, T - a), (L * (t - still)) / (1 - still));
}
/** how much of its height is left there, 1 .. 0 */
export function sinks(d, cuts, wide = 0) {
  if (cuts) return d < CUTS.gone ? 1 - (1 - CUTS.low) * soft((d - CUTS.full) / (CUTS.gone - CUTS.full)) : CUTS.low * (1 - soft((d - CUTS.gone) / (FAR.flat[0] - CUTS.gone)));
  const from = FAR.full[0] + (FAR.full[1] - FAR.full[0]) * wide, to = FAR.flat[0] + (FAR.flat[1] - FAR.flat[0]) * wide; return 1 - soft((d - from) / (to - from));
}
/** 0 .. 1: is he on the black floor? s = metres of the lap */
export const onFloor = (s) => up((s - FAR.floor[0] + FAR.ease) / FAR.ease) * up((FAR.floor[1] + FAR.ease - s) / FAR.ease);
/** share: what is left of the first, second, third.. wall on a side, near the lens · reach: metres from the lens to a wall that counts · ease: how fast it changes, 1/s */
export const THIN = { share: [1, 0.42, 0.18, 0.1], reach: 16, ease: 7, from: 14, to: 55 };
/** only the wall of whoever leads and the one nearest to the lens have their whole colour, the others are mixed into the haze (fx.js, uFull). ease: 1/s */
export const FULL = { ease: 2.5 };
/** is any of it so near the lens that it melts there? Then its veil is drawn (fx.js) */
const near = (row, c) => { for (const r of row) { if (r.t >= 1) return false; if (Math.hypot(r.p[0] - c.x, r.p[1] - c.y, r.p[2] - c.z) < 22) return true; } return false; };
/** which place each wall has on its side: rows = for every wall its pieces ({ t, k, p }, fx.js) · cam = { x, z }, fx fz = the way the lens looks. Gives a rank per wall, 0 = the nearest of its side or not beside you at all */
export function ranks(rows, x, z, fx, fz) {
  const at = rows.map((row) => { let best = THIN.reach ** 2, q = null; for (const r of row) { if (r.t >= 1) break; if (r.k < 0.05) continue; const dx = r.p[0] - x, dz = r.p[2] - z, d = dx * dx + dz * dz; if (d < best) { best = d; q = dz * fx - dx * fz; } } return q; });
  return at.map((a, i) => (a === null ? 0 : at.reduce((n, b, j) => n + (b !== null && j !== i && b > 0 === a > 0 && (Math.abs(b) < Math.abs(a) || (Math.abs(b) === Math.abs(a) && j < i)) ? 1 : 0), 0)));
}
/** metres from the lens to the nearest place of a wall */
const apart = (row, c) => { let best = 1e9; for (const r of row) { if (r.t >= 1) break; if (r.k > 0.05) best = Math.min(best, Math.hypot((r.p[0] + r.p[9]) / 2 - c.x, r.p[1] - c.y, (r.p[2] + r.p[11]) / 2 - c.z)); } return best; };
/** what happens between them. Two of them cross: whoever has just been drawn through another one, the seam burns on both · you go close by one: it gives way once. near, again: metres to the side at which it does, and at which it may do so again */
export const MEET = { near: 1.8, again: 2.6, fresh: 0.35, apart: 4 };
const tell = (w, x, y, z) => { const q = w.uniforms.uRing.value; if (q.w > MEET.fresh || Math.hypot(q.x - x, q.z - z) > MEET.apart) w.ripple(x, y, z); };
function meet(walls) {
  for (const w of walls) { const a = w.row[0], b = w.row[2]; if (!a || !b || b.t >= 1 || a.k < 0.3) continue; const ax = a.p[0], az = a.p[2], dx = b.p[0] - ax, dz = b.p[2] - az;
    for (const o of walls) { if (o === w) continue; for (let i = 1; i < o.row.length - 1; i++) { const p = o.row[i], q = o.row[i + 1]; if (q.t >= 1) break; if (Math.abs(p.p[0] - ax) + Math.abs(p.p[2] - az) > 30 || Math.abs(p.p[1] - a.p[1]) > 2) continue; const ex = q.p[0] - p.p[0], ez = q.p[2] - p.p[2], n = dx * ez - dz * ex; if (Math.abs(n) < 1e-6) continue; const fx = p.p[0] - ax, fz = p.p[2] - az, s = (fx * ez - fz * ex) / n, t = (fx * dz - fz * dx) / n; if (s < 0 || s > 1 || t < 0 || t > 1) continue; const x = ax + dx * s, z = az + dz * s, y = a.p[1] + (b.p[1] - a.p[1]) * s; tell(w, x, y, z); tell(o, x, y, z); break; } } }
}
function pass(w, h) {
  let best = MEET.again, r = null; for (const q of w.row) { if (q.t >= 1) break; const d = Math.hypot(q.p[0] - h.x, q.p[2] - h.z); if (d < best) { best = d; r = q; } }
  if (!r) { w.close = 0; return; } if (w.close || best > MEET.near || best < 0.05 || Math.abs(r.p[1] - h.y) > 1.5) return; w.close = 1; w.push(r.p[0], r.p[1], r.p[2], (r.p[0] - h.x) / best, (r.p[2] - h.z) / best);
}
export function thin(walls, camera, dt, full = true) {
  if (full) { meet(walls); const me = walls.find((w) => w.uniforms.uMine.value > 0.5); if (me) for (const w of walls) if (w !== me) pass(w, me.uniforms.uHead.value); }
  const c = camera.position; let clear = 7; for (const w of walls) if (w.uniforms.uMine.value > 0.5) clear = Math.min(10, Math.max(3, w.uniforms.uHead.value.distanceTo(c) + 0.6)); walls = walls.filter((w) => w.uniforms.uMine.value < 0.5); if (!walls.length) return;
  let first = null, least = 1e9; for (const w of walls) { const U = w.uniforms, far = U.uHead.value.distanceTo(c), d = apart(w.row, c) * (U.uFull.value > 0.5 ? 0.8 : 1); if (d < least) { least = d; first = w; } U.uClear.value = clear; w.mesh.renderOrder = 8 + 1 / (1.2 + 0.05 * far); w.image.renderOrder = w.mesh.renderOrder - 1; w.veil.renderOrder = 8.84 + (w.mesh.renderOrder - 8) * 0.15; w.veil.visible = near(w.row, c); } /* the nearest last */
  const e = camera.matrixWorld.elements, R = ranks(walls.map((w) => w.row), e[12], e[14], -e[8], -e[10]), k = 1 - Math.exp(-dt * THIN.ease), f = 1 - Math.exp(-dt * FULL.ease);
  walls.forEach((w, i) => { const u = w.uniforms.uNear, to = THIN.share[Math.min(R[i], THIN.share.length - 1)], q = w.uniforms.uFull; u.value += (to - u.value) * k; q.value += ((w === first || w.leads ? 1 : 0) - q.value) * f; });
}
