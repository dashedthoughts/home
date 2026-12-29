// DIVA 4's tools: FALCE's (falce-form.js: panels cut straight from their outline, corner to corner) and a few more for a skin that is stretched between measured lines. Millimetres, [x, y, z].
export * from './falce-form.js';
import { loft, mix } from './falce-form.js';

/** a point moved by k */
export const lo = (p, k) => p.map((v, e) => v + k[e]);
/** the point between two, t of the way */
export const half = (p, q, t = 0.5) => p.map((v, e) => mix(v, q[e], t));
/** two rows of points mixed */
export const rowOf = (A, B, t) => A.map((p, i) => half(p, B[i], t));
/** rows with one more close to either side of row i: there the edge turns a corner and the skin must not swing wide */
export const corner = (rows, i, a = 0.86, b = 0.14) => [...rows.slice(0, i), ...(i ? [rowOf(rows[i - 1], rows[i], a)] : []), rows[i], ...(i < rows.length - 1 ? [rowOf(rows[i], rows[i + 1], b)] : []), ...rows.slice(i + 1)];
/** a strip that closes the edge of a skin: the line P and the same line moved by k */
export const lip = (m, P, k, slot, b = 2) => loft(m, [P, P.map((p) => lo(p, k))], slot, { a: 1, b });
/** a hoop of points round c: r = [half as wide, half as high], shape(t) = [across, up] of its outline at t 0..1, z(x, y) = how deep it lies */
export const hoop = (c, pts, k, z) => pts.map(([x, y]) => { const a = c[0] + (x - c[0]) * k, b = c[1] + (y - c[1]) * k; return [a, b, z(a, b, k)]; });
