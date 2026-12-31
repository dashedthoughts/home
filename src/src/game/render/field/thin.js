// Several walls on one side of you must stay several walls. Beside and behind the lens the nearest one is whole, the next ones are thinner the further out they stand; far ahead, where they lie apart, nothing changes (the shader: fx.js, createWall, uNear).
/** share: what is left of the first, second, third.. wall on a side, near the lens · reach: metres from the lens to a wall that counts · ease: how fast it changes, 1/s */
export const THIN = { share: [1, 0.42, 0.18, 0.1], reach: 16, ease: 7, from: 14, to: 55 };
/** which place each wall has on its side: rows = for every wall its pieces ({ t, k, p }, fx.js) · cam = { x, z }, fx fz = the way the lens looks. Gives a rank per wall, 0 = the nearest of its side or not beside you at all */
export function ranks(rows, x, z, fx, fz) {
  const at = rows.map((row) => { let best = THIN.reach ** 2, q = null; for (const r of row) { if (r.t >= 1) break; if (r.k < 0.05) continue; const dx = r.p[0] - x, dz = r.p[2] - z, d = dx * dx + dz * dz; if (d < best) { best = d; q = dz * fx - dx * fz; } } return q; });
  return at.map((a, i) => (a === null ? 0 : at.reduce((n, b, j) => n + (b !== null && j !== i && b > 0 === a > 0 && (Math.abs(b) < Math.abs(a) || (Math.abs(b) === Math.abs(a) && j < i)) ? 1 : 0), 0)));
}
export function thin(walls, camera, dt) {
  if (!walls.length) return; const e = camera.matrixWorld.elements, R = ranks(walls.map((w) => w.row), e[12], e[14], -e[8], -e[10]), k = 1 - Math.exp(-dt * THIN.ease);
  walls.forEach((w, i) => { const u = w.mesh.material.uniforms.uNear, to = THIN.share[Math.min(R[i], THIN.share.length - 1)]; u.value += (to - u.value) * k; });
}
