// Where a finished body (read.js) lies on the machine it gives way, as anybody does who lies on something hard: what would be inside the machine goes out to its skin, upwards or to the side, whichever is nearer, and stays a few
// millimetres under it, where nobody sees it. Worked out once for each machine, lying down; the more he sits up the less of it is left (saddle.js, wear).
const CELL = 0.02, KEEP = 0.004;
/** the skin of a machine: skin(y, z, side) = how far out it reaches there, lid(x, z) = how high. rise(lean) = how far it comes up on its edge. slots = what counts as skin, broad = that edge (vehicles.js, edgeOf) */
export function hullOf(geo, slots, broad = [0, 0]) {
  const P = geo.attributes.position.array, A = geo.attributes.aS.array, I = geo.index.array, [b0, b1] = geo.userData.bars || [0, 0], flank = new Map(), roof = new Map(), put = (m, k, t) => { const l = m.get(k); if (l) l.push(t); else m.set(k, [t]); };
  for (let t = 0; t < I.length; t += 3) {
    const a = I[t] * 3, b = I[t + 1] * 3, c = I[t + 2] * 3; if ((I[t] >= b0 && I[t] < b1) || !slots.includes(Math.floor(A[I[t]] + 0.001))) continue; const lo = (e) => Math.floor(Math.min(P[a + e], P[b + e], P[c + e]) / CELL), up = (e) => Math.floor(Math.max(P[a + e], P[b + e], P[c + e]) / CELL);
    for (let z = lo(2); z <= up(2); z++) { for (let y = lo(1); y <= up(1); y++) put(flank, y * 4096 + z, t); if (Math.max(P[a + 1], P[b + 1], P[c + 1]) > 0.5) for (let x = lo(0); x <= up(0); x++) put(roof, x * 4096 + z, t); }
  }
  /** the triangles of one box, looked at along e: how far they reach at (u, w) */
  const reach = (list, e, i, j, u, w, s) => { let r = 0; if (list) for (const t of list) { const a = I[t] * 3, b = I[t + 1] * 3, c = I[t + 2] * 3, d = (P[b + i] - P[a + i]) * (P[c + j] - P[a + j]) - (P[c + i] - P[a + i]) * (P[b + j] - P[a + j]); if (Math.abs(d) < 1e-12) continue; const k = ((u - P[a + i]) * (P[c + j] - P[a + j]) - (P[c + i] - P[a + i]) * (w - P[a + j])) / d, l = ((P[b + i] - P[a + i]) * (w - P[a + j]) - (u - P[a + i]) * (P[b + j] - P[a + j])) / d; if (k >= -1e-6 && l >= -1e-6 && k + l <= 1 + 1e-6) r = Math.max(r, s * (P[a + e] + k * (P[b + e] - P[a + e]) + l * (P[c + e] - P[a + e]))); } return r; };
  return { rise: (l) => Math.max(0, broad[0] * Math.sin(Math.abs(l)) - broad[1] * Math.cos(l)), skin: (y, z, s) => reach(flank.get(Math.floor(y / CELL) * 4096 + Math.floor(z / CELL)), 0, 1, 2, y, z, s), lid: (x, z) => reach(roof.get(Math.floor(x / CELL) * 4096 + Math.floor(z / CELL)), 1, 0, 2, x, z, 1) };
}
/** a way d of a point as he lies there, told as he stands, added to what it goes already */
export function back(M, man, i, d, D) {
  const a = man.bones[i * 2] * 16, b = man.bones[i * 2 + 1] * 16, k = man.share[i], c = (r, e) => M[a + e * 4 + r] * (1 - k) + M[b + e * 4 + r] * k, X = [0, 1, 2].map((r) => c(r, 0)), Y = [0, 1, 2].map((r) => c(r, 1)), Z = [0, 1, 2].map((r) => c(r, 2)); // between two bones that stand at an angle a body gets thinner: so it is a real way back, not a turn
  const x = (p, q) => [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]], by = (p, q) => p[0] * q[0] + p[1] * q[1] + p[2] * q[2], yz = x(Y, Z), v = by(X, yz); if (v < 0.15) return; const o = D.get(i) || [0, 0, 0]; o[0] += by(d, yz) / v; o[1] += by(d, x(Z, X)) / v; o[2] += by(d, x(X, Y)) / v; D.set(i, o);
}
/** press(H, P, M, man, D): the points P of him lying there with the bones M. What has to give way goes into D: point -> how far, as he stands. most = never further than this */
export function press(H, P, M, man, D, most = 0.16) {
  const n = man.share.length;
  for (let i = 0; i < n; i++) {
    const h = man.bones[i * 2]; if ((h > 6 && h < 11) || (h > 15 && h < 20)) continue; // his shins and boots lie free, in their hollows and on their rests
    const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2], s = x < 0 ? -1 : 1, w = Math.abs(x); if (w > 0.24 || y < 0.2 || y > 1) continue; const out = H.skin(y, z, s) - w; if (out < KEEP) continue; const top = H.lid(x, z) - y; if (top < 0.0015) continue;
    const up = top < most && (top <= out || w < 0.13) /* in the middle always upwards, or what goes left and what goes right pulls a sheet through the machine */, far = (up ? top : out) - (h === 4 ? 0.0015 : KEEP); if (far > most) continue; const d = up ? [0, far, 0] : [far * s, 0, 0], o = D.get(i) || [0, 0, 0], a = man.bones[i * 2] * 16, b = man.bones[i * 2 + 1] * 16, k = man.share[i];
    back(M, man, i, d, D);
  }
}
/** and where his cloth is drawn out too far as he lies there (an armpit), it runs evenly: what is stretched to more than twice its length, and what is next to it, goes to the middle of its neighbours, a little at a time. Goes into D as well */
export function* easing(P, M, man, D, part, rounds = 14) {
  const g = man.geo, I = g.index.array, R = g.attributes.position.array, n = man.share.length, at = new Map(), links = [], of = new Int32Array(n); // one place, however many points lie on it (a seam of the maps)
  for (let i = 0; i < n; i++) { const k = `${Math.round(R[i * 3] * 4000)},${Math.round(R[i * 3 + 1] * 4000)},${Math.round(R[i * 3 + 2] * 4000)}`; let j = at.get(k); if (j === undefined) { at.set(k, (j = links.length)); links.push(new Set()); } of[i] = j; if (!(i % 4096)) yield; } yield;
  const long = new Float32Array(links.length), S = new Float32Array(links.length * 3); for (let i = 0; i < n; i++) for (let e = 0; e < 3; e++) S[of[i] * 3 + e] = P[i * 3 + e];
  for (let t = 0; t < I.length; t += 3) { if (!(t % 12288)) yield; for (const [a, b] of [[0, 1], [1, 2], [2, 0]]) { const p = I[t + a], q = I[t + b]; if (!part(p) || !part(q)) continue; links[of[p]].add(of[q]); links[of[q]].add(of[p]); const l = (A) => Math.hypot(A[p * 3] - A[q * 3], A[p * 3 + 1] - A[q * 3 + 1], A[p * 3 + 2] - A[q * 3 + 2]), k = l(P) > 0.02 ? Math.min(1, Math.max(0, l(P) / Math.max(0.004, l(R)) - 1.8)) : 0; long[of[p]] = Math.max(long[of[p]], k); long[of[q]] = Math.max(long[of[q]], k); } }
  for (let r = 0; r < 3; r++) { const was = long.slice(); links.forEach((l, i) => { let m = 0; for (const j of l) m = Math.max(m, was[j]); long[i] = Math.max(was[i], 0.75 * m); }); yield; }
  const S0 = S.slice(); for (let r = 0; r < rounds; r++) { const was = S.slice(); links.forEach((l, i) => { if (long[i] < 0.02 || !l.size) return; for (let e = 0; e < 3; e++) { let m = 0; for (const j of l) m += was[j * 3 + e]; S[i * 3 + e] = was[i * 3 + e] + 0.5 * long[i] * (m / l.size - was[i * 3 + e]); } }); if (r % 4 === 3) yield; }
  for (let i = 0; i < n; i++) { const j = of[i] * 3, d = [S[j] - S0[j], S[j + 1] - S0[j + 1], S[j + 2] - S0[j + 2]]; if (Math.hypot(...d) < 1e-4) continue; back(M, man, i, d, D); }
}
/** where the cloth has been evened out (eased) a strip that lies on it would stand beside its own place: it goes where the cloth goes and dives under it, and the cloth, which shines under every strip (cloth.js), shows it alone. on(i) = is it cloth, strip(i) = is it a strip */
export function dive(man, D, on, strip, far = 0.002, near = 0.02, deep = 0.016) {
  const g = man.geo, R = g.attributes.position.array, N = g.attributes.normal.array, cell = new Map(), key = (x, y, z) => (Math.floor(x / near) + 128) * 65536 + (Math.floor(y / near) + 8) * 256 + Math.floor(z / near) + 128;
  for (const [i, d] of D) { if (!on(i) || Math.hypot(d[0], d[1], d[2]) < far) continue; const k = key(R[i * 3], R[i * 3 + 1], R[i * 3 + 2]), l = cell.get(k); if (l) l.push(i); else cell.set(k, [i]); }
  if (cell.size) for (let i = 0; i < man.share.length; i++) { if (!strip(i)) continue; const x = R[i * 3], y = R[i * 3 + 1], z = R[i * 3 + 2]; let hit = -1, best = near * near; for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) for (let c = -1; c < 2; c++) for (const j of cell.get(key(x + a * near, y + b * near, z + c * near)) || []) { const q = (R[j * 3] - x) ** 2 + (R[j * 3 + 1] - y) ** 2 + (R[j * 3 + 2] - z) ** 2; if (q < best) { best = q; hit = j; } }
    if (hit >= 0) { const d = D.get(hit); D.set(i, [d[0] - N[i * 3] * deep, d[1] - N[i * 3 + 1] * deep, d[2] - N[i * 3 + 2] * deep]); } }
}
