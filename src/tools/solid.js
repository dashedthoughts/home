// For the measuring tools, inside the page: every solid thing near a place as a cloud of points off its real triangles, and how far a box is from the nearest.
/** all that stands within r metres of c, one point every 0.3 m; car = left out, skip = names left out */
window.solidNear = (scene, c, r, car, skip) => {
  scene.updateMatrixWorld(true); const mine = new Set(), out = [], names = [], who = []; car?.traverse((o) => mine.add(o)); let M = scene.matrixWorld.clone(); const v = scene.position.clone(), vis = (o) => { for (let q = o; q; q = q.parent) if (!q.visible) return false; return true; };
  scene.traverse((o) => {
    if (!o.isMesh || mine.has(o) || !vis(o) || !o.geometry.attributes.position || o.userData.post || o.geometry.isInstancedBufferGeometry) return; const m = [].concat(o.material)[0]; if (m.transparent || m.blending === 2 || m.depthWrite === false || skip?.test(o.name)) return;
    let name = ''; for (let q = o; q && !name; q = q.parent) name = q.name || q.userData.kit || ''; const id = names.push(name || m.name || `${o.geometry.type}/${Object.keys(o.geometry.attributes).join('+')}`) - 1, P = o.geometry.attributes.position, I = o.geometry.index, n = I ? I.count : P.count, k = o.isInstancedMesh ? o.count : 1;
    for (let j = 0; j < k; j++) {
      if (o.isInstancedMesh) { o.getMatrixAt(j, M); M.premultiply(o.matrixWorld); if (Math.hypot(M.elements[12] - c[0], M.elements[14] - c[2]) > r + 30) continue; } else M.copy(o.matrixWorld);
      for (let i = 0; i < n; i += 3) {
        const t = []; for (let q = 0; q < 3; q++) { v.fromBufferAttribute(P, I ? I.getX(i + q) : i + q).applyMatrix4(M); t.push([v.x, v.y, v.z]); }
        const x0 = Math.min(t[0][0], t[1][0], t[2][0]), x1 = Math.max(t[0][0], t[1][0], t[2][0]), z0 = Math.min(t[0][2], t[1][2], t[2][2]), z1 = Math.max(t[0][2], t[1][2], t[2][2]); if (x0 > c[0] + r || x1 < c[0] - r || z0 > c[2] + r || z1 < c[2] - r) continue;
        const e = (a, b) => Math.hypot(t[a][0] - t[b][0], t[a][1] - t[b][1], t[a][2] - t[b][2]), N = Math.min(220, Math.ceil(Math.max(e(0, 1), e(1, 2), e(0, 2)) / 0.3));
        for (let a = 0; a <= N; a++) for (let b = 0; b <= N - a; b++) { const u = N ? a / N : 0, w = N ? b / N : 0, s = 1 - u - w, x = t[0][0] * s + t[1][0] * u + t[2][0] * w, z = t[0][2] * s + t[1][2] * u + t[2][2] * w; if (Math.hypot(x - c[0], z - c[2]) < r) { out.push(x, t[0][1] * s + t[1][1] * u + t[2][1] * w, z); who.push(id); } }
      }
    }
  });
  return { p: new Float32Array(out), who, names, n: who.length };
};
/** metres from a box to the nearest of those points; for a thing with a height, only what stands level with it counts, not the ground. at = its foot, h = heading, half width, half length, from y0 to y1 above its foot */
window.boxTo = (P, at, h, hw, hl, y0, y1) => { let m = 99, k = -1; const c = Math.cos(h), s = Math.sin(h), p = P.p; for (let i = 0; i < p.length; i += 3) { const x = p[i] - at.x, z = p[i + 2] - at.z; if (Math.abs(x) > 6 || Math.abs(z) > 6) continue; const y = p[i + 1] - at.y, u = Math.max(0, Math.abs(x * c + z * s) - hw), f = Math.max(0, Math.abs(x * s - z * c) - hl), g = Math.max(0, y0 - y, y - y1); if (g && y1 - y0 > 0.2) continue; const d = u * u + f * f + g * g; if (d < m) { m = d; k = i / 3; } } return [m > 90 ? 9 : Math.sqrt(m), k < 0 ? '' : P.names[P.who[k]]]; };
