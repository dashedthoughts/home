// The walls of light, where they would be in the way. They are solid, so nothing of them mixes; their images in the road do lie over each other, and there the nearest one is whole and the next ones are thinner the further out they stand (the shader: fx.js, createWall, uNear).
import { HARD } from '../../hard.js';
/** full: so many metres behind his machine a wall has its whole height, gone: so far back only low (a share of it) is left, a line on the road. The second number: on the black floor, metres of the lap in floor, where all six are to cross; ease = metres until one becomes the other */
export const FAR = { full: [40, 70], gone: [90, 130], low: 0.174, floor: [3830, 4400], ease: 80 };
/** the race of solid light: a wall stands at its full height exactly as far as it cuts (hard.js, HARD.to), and beyond that it is only a line on the road */
export const CUTS = { full: HARD.to, gone: HARD.to + 12, low: 0.1 };
const up = (x) => Math.min(1, Math.max(0, x));
/** 0 .. 1: is he on the black floor? s = metres of the lap */
export const onFloor = (s) => up((s - FAR.floor[0] + FAR.ease) / FAR.ease) * up((FAR.floor[1] + FAR.ease - s) / FAR.ease);
/** how much of your own wall you see: along = as you look straight along it, all of it from the side (the sine of the angle) */
export const MINE = { along: 0.2, from: 0.3, side: 0.75 };
/** share: what is left of the first, second, third.. wall on a side, near the lens · reach: metres from the lens to a wall that counts · ease: how fast it changes, 1/s */
export const THIN = { share: [1, 0.42, 0.18, 0.1], reach: 16, ease: 7, from: 14, to: 55 };
/** is any of it so near the lens that it melts there? Then its veil is drawn (fx.js) */
const near = (row, c) => { for (const r of row) { if (r.t >= 1) return false; if (Math.hypot(r.p[0] - c.x, r.p[1] - c.y, r.p[2] - c.z) < 22) return true; } return false; };
/** which place each wall has on its side: rows = for every wall its pieces ({ t, k, p }, fx.js) · cam = { x, z }, fx fz = the way the lens looks. Gives a rank per wall, 0 = the nearest of its side or not beside you at all */
export function ranks(rows, x, z, fx, fz) {
  const at = rows.map((row) => { let best = THIN.reach ** 2, q = null; for (const r of row) { if (r.t >= 1) break; if (r.k < 0.05) continue; const dx = r.p[0] - x, dz = r.p[2] - z, d = dx * dx + dz * dz; if (d < best) { best = d; q = dz * fx - dx * fz; } } return q; });
  return at.map((a, i) => (a === null ? 0 : at.reduce((n, b, j) => n + (b !== null && j !== i && b > 0 === a > 0 && (Math.abs(b) < Math.abs(a) || (Math.abs(b) === Math.abs(a) && j < i)) ? 1 : 0), 0)));
}
export function thin(walls, camera, dt) {
  for (const w of walls) { const U = w.uniforms, h = U.uHead.value, dx = h.x - camera.position.x, dz = h.z - camera.position.z; if (U.uMine.value < 0.5) { w.mesh.renderOrder = 8 + 1 / (1.2 + 0.05 * Math.hypot(dx, dz)); w.image.renderOrder = w.mesh.renderOrder - 1; w.veil.renderOrder = 8.84 + (w.mesh.renderOrder - 8) * 0.15; w.veil.visible = near(w.row, camera.position); continue; } /* the nearest last */
    const q = w.row.find((r) => r.t < 1 && Math.hypot(r.p[0] - h.x, r.p[2] - h.z) > 1.5); if (!q) continue; const ax = h.x - q.p[0], az = h.z - q.p[2], s = Math.abs(ax * dz - az * dx) / Math.max(1e-6, Math.hypot(ax, az) * Math.hypot(dx, dz)), k = up((s - MINE.from) / (MINE.side - MINE.from)); U.uAlong.value = MINE.along + (1 - MINE.along) * k * k * (3 - 2 * k); }
  walls = walls.filter((w) => w.uniforms.uMine.value < 0.5); if (!walls.length) return; const e = camera.matrixWorld.elements, R = ranks(walls.map((w) => w.row), e[12], e[14], -e[8], -e[10]), k = 1 - Math.exp(-dt * THIN.ease);
  walls.forEach((w, i) => { const u = w.uniforms.uNear, to = THIN.share[Math.min(R[i], THIN.share.length - 1)]; u.value += (to - u.value) * k; });
}
