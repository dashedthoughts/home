// THE PLAN the far things were drawn on. The shore across the bay, the wheel, the cranes, the boats and the park stand on no road, so the
// track cannot say where they go. Their numbers were set by eye against four anchors of SCENE; this carries them along when those anchors move
// (the map redrawn, turned the right way round, or shifted), so nobody has to place them again:
//   const P = plan();   P.at(x, z) -> [x, z] on the live map    P.h(heading) -> heading on the live map    P.moved: false while nothing has changed
//   P.stand(x, z)       a Matrix4 for a group modelled in drawn coordinates round (x, z): puts it on its live place, turned with the map, same size
import * as THREE from 'three';
import { SCENE, LOOKOUT } from '../../track/circuit.js';

const DRAWN = [[1030, 0], [1191.9, -473.85], [783.2, -725.9], [464, 16]]; // the Tower, the middle of the bridge, the lookout at Daikoku, the square
const anchors = () => { const [a, b] = SCENE.bridge.towers; return [[SCENE.tower.x, SCENE.tower.z], [(a.x + b.x) / 2, (a.z + b.z) / 2], [LOOKOUT.x, LOOKOUT.z], [SCENE.crossing.x, SCENE.crossing.z]]; };

export function plan(to = anchors()) {
  if (!to.some(([x, z], i) => Math.hypot(x - DRAWN[i][0], z - DRAWN[i][1]) > 3)) return { moved: false, at: (x, z) => [x, z], h: (h) => h, stand: () => new THREE.Matrix4() };
  // the best turn, scale and, if need be, mirror that takes the drawn anchors to the live ones. No shear: a shore stays a shore
  const n = to.length, mean = (L, k) => L.reduce((s, p) => s + p[k] / n, 0), a = [mean(DRAWN, 0), mean(DRAWN, 1)], b = [mean(to, 0), mean(to, 1)];
  const fit = (m) => {
    let c = 0, s = 0, q = 0; DRAWN.forEach(([x, z], i) => { const u = x - a[0], v = (z - a[1]) * m, X = to[i][0] - b[0], Z = to[i][1] - b[1]; c += u * X + v * Z; s += u * Z - v * X; q += u * u + v * v; }); c /= q; s /= q;
    const dir = (x, z) => [c * x - s * z * m, s * x + c * z * m], at = (x, z) => { const [X, Z] = dir(x - a[0], z - a[1]); return [b[0] + X, b[1] + Z]; };
    return { at, dir, off: DRAWN.reduce((e, [x, z], i) => { const [X, Z] = at(x, z); return e + Math.hypot(X - to[i][0], Z - to[i][1]); }, 0) };
  };
  const A = fit(1), B = fit(-1), F = A.off <= B.off ? A : B, size = Math.hypot(...F.dir(1, 0));
  return {
    moved: true, off: F.off / n, mirrored: F === B, at: F.at, h: (h) => { const [x, z] = F.dir(Math.sin(h), -Math.cos(h)); return Math.atan2(x, -z); },
    stand(x, z) { const [X, Z] = F.at(x, z), u = F.dir(1 / size, 0), v = F.dir(0, 1 / size); return new THREE.Matrix4().set(u[0], 0, v[0], X - u[0] * x - v[0] * z, 0, 1, 0, 0, u[1], 0, v[1], Z - u[1] * x - v[1] * z, 0, 0, 0, 1); },
  };
}
