// The woman who can ride instead of the man of afoot.js: the same bones and the same places of the joints, so whatever moves him moves her. Her body is fetched only when somebody picks her; until it is there he rides.
// She wears a close black suit and always a helmet: there is no head under it. The shell is a size smaller than his and sits lower, in a high collar.
import { REST } from './afoot.js';

let body = null, asked = null; const read = {};
/** is her body here? */
export const herHere = () => !!body;
/** fetch it. Resolves to true when she can ride, to false when it did not come: then the next time asks again */
export const fetchHer = () => (asked ||= import('./her-body.js').then((m) => { body = m; return true; }, () => { asked = null; return false; }));

/** her helmet: how big against his, and where its middle is when she stands */
export const HERS = { size: 0.93, x: 0, y: REST.head[1] - 0.042, z: REST.head[2] + 0.004 };

function numbers(far) {
  const k = far ? 'far' : 'near'; if (read[k]) return read[k]; const s = atob(body[k]), u = new Uint8Array(s.length); for (let i = 0; i < u.length; i++) u[i] = s.charCodeAt(i); const D = new DataView(u.buffer), n = D.getUint16(0, true), t = D.getUint16(2, true) * 3;
  const o = { n, P: new Float32Array(n * 3), N: new Float32Array(n * 3), slot: new Uint8Array(n), bones: new Uint8Array(n * 2), share: new Float32Array(n), I: new Uint16Array(t) }, a = 4 + n * 6, b = a + n * 3, c = b + n * 4;
  for (let i = 0; i < n * 3; i++) { o.P[i] = D.getInt16(4 + i * 2, true) / 16000; o.N[i] = D.getInt8(a + i) / 127; } for (let i = 0; i < n; i++) { o.slot[i] = u[b + i * 4]; o.bones[i * 2] = u[b + i * 4 + 1]; o.bones[i * 2 + 1] = u[b + i * 4 + 2]; o.share[i] = u[b + i * 4 + 3] / 255; } for (let i = 0; i < t; i++) o.I[i] = D.getUint16(c + i * 2, true); return (read[k] = o);
}
/** she as she stands, dressed: { geo, bones, share } like buildMan of afoot.js. K = kitOf(...) with the helmet that is picked (lid) */
export function buildHer(K) {
  const { Mesh, SLOT, helmet, hi, lin } = K, B = numbers(!hi), m = new Mesh(), WEAR = [SLOT.CLOTH, SLOT.TRIM, SLOT.RUBBER, SLOT.STRIPE + 0.12 /* the piping in the second colour of the machine, satin */];
  for (let i = 0; i < B.n * 3; i++) { m.p.push(B.P[i]); m.n.push(B.N[i]); } for (let i = 0; i < B.n; i++) m.s.push(WEAR[B.slot[i]]); for (const i of B.I) m.i.push(i); m.c = B.n;
  // the collar: up under the rim of the helmet, lower at the throat than at the nape, its edge turned over
  const c0 = m.c, C = [[1.478, 0.079, 0.074], [1.5, 0.07, 0.07], [1.525, 0.066, 0.067], [1.546, 0.065, 0.066], [1.55, 0.062, 0.063], [1.545, 0.056, 0.057]]; m.surf((t, a) => { const k = Math.max(0, Math.min(C.length - 2, Math.floor(t))), [y, w, d] = C[k].map((v, e) => v + (C[k + 1][e] - v) * (t - k)), s = Math.sin(a); return [Math.cos(a) * w, y + 0.009 * s, 0.012 + s * d - (y - 1.478) * 0.12]; }, C.map((_, i) => i), lin(0, Math.PI * 2, hi ? 26 : 12), SLOT.TRIM);
  const h0 = m.c; helmet(m, HERS, K.lid || 'bike', Math.min(K.q, 0.85)); const geo = m.build(), n = m.c, P = geo.attributes.position.array, bones = new Uint8Array(n * 2), share = new Float32Array(n); bones.set(B.bones); share.set(B.share);
  for (let i = c0; i < h0; i++) { const u = Math.max(0, Math.min(1, (P[i * 3 + 1] - 1.47) / 0.09)); bones[i * 2] = 2; bones[i * 2 + 1] = 3; share[i] = u; } bones.fill(4, h0 * 2); return { geo, bones, share };
}
