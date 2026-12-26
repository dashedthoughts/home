// How KOLBEN 12's parts are made: skins and solids with crisp edges, flat plates with holes in them, rods and screws. Metres; forward is -z, right is +x, the road is y = 0.
export function formOf(K) {
  const { THREE, hi, mix, curve } = K, sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

  /** points and triangles -> a surface whose edges stay sharp where two faces meet at more than `angle` degrees, and is round elsewhere */
  function crisp(m, P, I, slot, angle = 30) {
    const lim = Math.cos((angle * Math.PI) / 180), F = [], at = P.map(() => []);
    for (let i = 0; i < I.length; i += 3) { const [a, b, c] = [I[i], I[i + 1], I[i + 2]], n = cross(sub(P[b], P[a]), sub(P[c], P[a])), l = Math.hypot(...n); if (l < 1e-12) continue; const f = { v: [a, b, c], n, u: [n[0] / l, n[1] / l, n[2] / l] }; F.push(f); at[a].push(f); at[b].push(f); at[c].push(f); }
    const pos = [], nor = [], idx = [], seen = P.map(() => []);
    for (const f of F) for (const v of f.v) {
      const n = [0, 0, 0]; for (const g of at[v]) if (dot(f.u, g.u) > lim) { n[0] += g.n[0]; n[1] += g.n[1]; n[2] += g.n[2]; }
      const l = Math.hypot(...n) || 1, u = [n[0] / l, n[1] / l, n[2] / l]; let k = seen[v].find((s) => dot(s.u, u) > 0.999); if (!k) { k = { u, i: pos.length / 3 }; seen[v].push(k); pos.push(...P[v]); nor.push(...u); } idx.push(k.i);
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setIndex(idx); return m.geo(g, slot);
  }
  /** more rows between the given ones, on a smooth line through them. n = how many steps from one to the next */
  function finer(rows, n) {
    if (n < 2 || rows.length < 3) return rows; const c = rows[0].map((_, j) => [0, 1, 2].map((k) => curve(rows.map((r, i) => [i, r[j][k]])))), out = [];
    for (let i = 0; i < (rows.length - 1) * n + 1; i++) out.push(c.map((f) => f.map((g) => g(i / n)))); return out;
  }
  /** a corner cut off twice, so that a sharp ring gets a small round edge */
  const soften = (ring, r) => ring.flatMap((p, i) => { const a = ring[(i + ring.length - 1) % ring.length], b = ring[(i + 1) % ring.length], go = (q) => { const l = Math.hypot(...sub(q, p)), t = Math.min(0.45, r / (l || 1)); return [0, 1, 2].map((k) => mix(p[k], q[k], t)); }, s = go(a), e = go(b); return [s, [0, 1, 2].map((k) => 0.25 * s[k] + 0.5 * p[k] + 0.25 * e[k]), e]; });
  /** every k-th of a list, and always its last one: for the field, where nobody comes close */
  const fewer = (l, k) => l.filter((_, i) => i % k === 0 || i === l.length - 1);
  /** a solid through rings of points (every ring as many, going round the same way), closed at both ends. steps = finer along it · r = rounded corners */
  function solid(m, rings, slot, { steps = 1, r = 0, angle = 30, open = false } = {}) {
    if (r && hi) rings = rings.map((q) => soften(q, r)); rings = finer(rings, hi ? steps : 1); if (!hi) { if (rings[0].length > 9) rings = rings.map((q) => fewer(q, rings[0].length > 17 ? 3 : 2)); if (rings.length > 6) rings = fewer(rings, 2); } const n = rings[0].length, P = rings.flat(), I = [];
    for (let i = 0; i < rings.length - 1; i++) for (let j = 0; j < n; j++) { const a = i * n + j, b = i * n + ((j + 1) % n); I.push(a, a + n, b + n, a, b + n, b); }
    if (!open) for (const [o, e] of [[0, 1], [(rings.length - 1) * n, 0]]) { const c = P.length; P.push([0, 1, 2].map((k) => { let s = 0; for (let j = 0; j < n; j++) s += P[o + j][k]; return s / n; })); for (let j = 0; j < n; j++) e ? I.push(c, o + j, o + ((j + 1) % n)) : I.push(c, o + ((j + 1) % n), o + j); }
    let v = 0; for (let i = 0; i < I.length; i += 3) v += dot(P[I[i]], cross(P[I[i + 1]], P[I[i + 2]])); if (v < 0) for (let i = 0; i < I.length; i += 3) [I[i + 1], I[i + 2]] = [I[i + 2], I[i + 1]]; return crisp(m, P, I, slot, angle);
  }
  /** a panel with real thickness: cols = its outer face, column after column from the front to the back, each from the top down; it is th thick towards the middle of the bike (or along `into`) */
  function panel(m, cols, slot, { steps = 1, th = 0.006, angle = 26, into = [-1, 0, 0] } = {}) {
    cols = finer(cols, hi ? steps : 1); if (!hi && cols.length > 5) cols = fewer(cols, 2); const back = (p) => [Math.max(0, p[0] + into[0] * th), p[1] + into[1] * th, p[2] + into[2] * th], k = cols[0].length, rows = [cols[0].map(back), ...cols, cols[cols.length - 1].map(back)].map((c, i, l) => (i && i < l.length - 1 ? [back(c[0]), ...c, back(c[k - 1])] : [c[0], ...c, c[k - 1]])), P = rows.flat(), I = [], w = k + 2;
    for (let i = 0; i < rows.length - 1; i++) for (let j = 0; j < w - 1; j++) { const a = i * w + j; I.push(a, a + w, a + w + 1, a, a + w + 1, a + 1); }
    let v = 0; for (let i = 0; i < I.length; i += 3) v -= dot(cross(sub(P[I[i + 1]], P[I[i]]), sub(P[I[i + 2]], P[I[i]])), into); if (v < 0) for (let i = 0; i < I.length; i += 3) [I[i + 1], I[i + 2]] = [I[i + 2], I[i + 1]]; return crisp(m, P, I, slot, angle); // its outside and the lips turned in all round; the inside is never seen
  }
  /** one skin out of several patches of points (each a list of columns, every column from the top down) that meet in common points: round where they run on, sharp where they fold. lip = how far its lower edge is turned in */
  function skin(m, { front, back, pad, rib }, slot, { steps = 3, angle = 24, lip = 0 } = {}) {
    const P = [], I = [], at = new Map(), id = (p) => { const k = p.map((v) => Math.round(v * 1e5)).join(); if (!at.has(k)) { at.set(k, P.length); P.push(p); } return at.get(k); };
    const tri = (a, b, c) => { if (a === b || b === c || a === c) return; const n = cross(sub(P[b], P[a]), sub(P[c], P[a])); n[0] + n[1] * 0.6 < 0 ? I.push(a, c, b) : I.push(a, b, c); };
    const patch = (cols, n = steps, k = 2) => { const c = hi ? cols.map((l) => finer(l.map((p) => [p]), k).map((p) => p[0])) : cols, g = finer(c, hi ? n : 1).map((l) => (hi ? l : fewer(l, 2)).map(id)); for (let i = 0; i < g.length - 1; i++) for (let j = 0; j < g[i].length - 1; j++) { tri(g[i][j], g[i + 1][j], g[i + 1][j + 1]); tri(g[i][j], g[i + 1][j + 1], g[i][j + 1]); } };
    for (const cols of [front.map((c) => c.slice(0, 5)), front.map((c) => c.slice(4)), back, rib]) patch(cols); patch(pad, steps, 1); crisp(m, P, I, slot, angle);
    if (lip) { const e = finer([...front, ...rib.slice(1)].map((c) => [c[c.length - 1]]), hi ? steps : 1).map((c) => c[0]), Q = [], J = []; e.forEach((p, i) => { Q.push(p, [p[0] - lip, p[1] + 0.003, p[2]]); if (i) { const k = i * 2; J.push(k - 2, k, k + 1, k - 2, k + 1, k - 1); } }); let v = 0; for (let i = 0; i < J.length; i += 3) v += cross(sub(Q[J[i + 1]], Q[J[i]]), sub(Q[J[i + 2]], Q[J[i]]))[1]; if (v > 0) for (let i = 0; i < J.length; i += 3) [J[i + 1], J[i + 2]] = [J[i + 2], J[i + 1]]; crisp(m, Q, J, slot, angle); }
  }
  /** a flat plate standing at x: its outline and its holes as [y, z] points, th thick, with a bevel */
  function cut(m, x, out, holes, th, slot, bevel = 0.0012) {
    const v = (l) => l.map(([y, z]) => new THREE.Vector2(z, y)), s = new THREE.Shape(v(out)); if (hi) for (const h of holes) s.holes.push(new THREE.Path(v(h)));
    const g = new THREE.ExtrudeGeometry(s, { depth: th - (hi ? 2 * bevel : 0), bevelEnabled: hi, bevelThickness: bevel, bevelSize: bevel, bevelOffset: -bevel, bevelSegments: 1, curveSegments: 6 }); return m.geo(g.applyMatrix4(new THREE.Matrix4().set(0, 0, 1, x - th / 2 + (hi ? bevel : 0), 0, 1, 0, 0, 1, 0, 0, 0, 0, 0, 0, 1)), slot);
  }
  /** a straight round bar from a to b, r0 thick at a and r1 at b, with clean ends */
  function rod(m, a, b, r0, slot, r1 = r0, seg = hi ? 10 : 4, open = !hi || Math.max(r0, r1) < 0.0125) {
    const A = new THREE.Vector3(...a), D = new THREE.Vector3(...b).sub(A), l = D.length(), g = new THREE.CylinderGeometry(r1, r0, l, seg, 1, open).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), D.divideScalar(l))).translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2); return m.geo(g, slot);
  }
  /** a pipe that is bent: points [x, y, z], r thick */
  const pipe = (m, pts, r, slot, seg = 10, ring = 8) => m.geo(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)), false, 'centripetal'), hi ? Math.round(seg * 1.25) : Math.max(3, Math.round(seg * 0.45)), r, hi ? ring : 4), slot);
  /** the head of a screw that looks out along d, with its hexagon */
function screw(m, p, d, r = 0.0065, slot = K.METAL) { if (!hi) return; const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(...d).normalize()), put = (g, t, s) => m.geo(g.applyQuaternion(q).translate(p[0] + d[0] * t, p[1] + d[1] * t, p[2] + d[2] * t), s), up = (g) => g.rotateX(-Math.PI / 2); put(new THREE.CylinderGeometry(r * 0.88, r, 0.0055, 7, 1, true), 0.0008, slot); put(up(new THREE.CircleGeometry(r * 0.88, 7)), 0.00355, slot); put(up(new THREE.CircleGeometry(r * 0.5, 5)), 0.0041, K.LENS); }
  /** a round eye in the frame: a ring of tube with a dark bore, looking out along x */
function eye(m, x, y, z, r, slot, l = 0.03, bore = 0.72) { const s = Math.sign(x) || 1, n = hi ? 18 : 6, disc = (q, k, t, sl) => m.geo(new THREE.CircleGeometry(q, k).rotateY((s * Math.PI) / 2).translate(x + s * (l / 2 + t), y, z), sl); m.cyl(x, y, z, r, r, l, slot, 'x', n); disc(r * bore, n, 0.0008, K.LENS); if (hi) { m.geo(new THREE.CylinderGeometry(r * 0.42, r * 0.42, 0.004, 10, 1, true).rotateZ(Math.PI / 2).translate(x + s * (l / 2 + 0.001), y, z), K.TRIM); disc(r * 0.42, 10, 0.003, K.TRIM); disc(r * 0.2, 6, 0.0036, K.LENS); } }
  /** a mesh whose bosses (short round things that look out along x) have no back: it lies against the machine */
  function outward(m) { const all = m.cyl; m.cyl = function (x, y, z, r0, r1, l, slot, axis, seg, open) { if (axis !== 'x' || Math.abs(x) < 0.07 || open) return all.call(this, x, y, z, r0, r1, l, slot, axis, seg, open); const s = Math.sign(x); if (l > 0.0025) all.call(this, x, y, z, r0, r1, l, slot, axis, seg, true); return this.geo(new THREE.CircleGeometry(s > 0 ? r1 : r0, seg).rotateY((s * Math.PI) / 2).translate(x + (s * l) / 2, y, z), slot); }; return m; }
  return { outward, crisp, finer, solid, panel, skin, cut, rod, pipe, screw, eye };
}
