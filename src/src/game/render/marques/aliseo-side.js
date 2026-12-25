// ALISEO V6: the side. The black sill, which begins as a line at the front wheel and climbs a little before the rear one, and the mouth in the shoulder of the haunch.
/** the upper edge of the black, by z: level under the door, then up to the rear arch */
const EDGE = [[-0.79, 0.166], [-0.4, 0.17], [0.1, 0.182], [0.5, 0.206], [0.75, 0.226], [0.9, 0.236], [1.1, 0.232]];
export const SILL = EDGE.slice(1).map((b, i) => [[EDGE[i][0], 0.09], EDGE[i], b, [b[0], 0.09]]); // [z, y], cut into the skin a piece at a time
/** the mouth, seen from above [x, z, corner]: low and forward at the outside, high and back where the haunch meets the sail, so from the side its edge is one slanting stroke */
export const EAR = [[0.79, 0.605, 0.035], [0.884, 0.612, 0.03], [0.912, 0.68, 0.045], [0.888, 0.768, 0.06], [0.8, 0.81, 0.045], [0.756, 0.73, 0.05]];

/** the blade that stands out from the foot of the sill: a hand's thickness at the door, a little broader ahead of the rear wheel */
export function sill(m, { side, lin, far, ss, z0, z1, slot }) {
  const at = (z, k) => { const p = side(z, 0.2), w = 0.006 + 0.012 * ss(0.1, 0.85, z) * (1 - 0.7 * ss(0.92, z1, z)) , y = 0.15 + 0.03 * ss(0.3, z1, z), x = p[0]; return [[x - 0.006, y + 0.012, z], [x + w, y - 0.004, z], [x + w, y - 0.014, z], [x - 0.03, 0.137, z], [0.6, 0.134, z]][k]; };
  m.surf((z, k) => at(z, Math.round(k)), lin(z0, z1, far(24, 8)), [0, 1, 2, 3, 4], slot);
}
