// The yellow post at every split, with the board on top of it. It snaps off at the foot when somebody drives into it (sim.js, noses), so it is a thing of its own and not
// part of the tiles round it. Its points are where it stands: it wears the materials of everything else, and only while it flies are they moved.
import * as THREE from 'three';
import { structMaterial, signMaterial } from './lib.js';
import { cyl, panel, structBatch, signBatch } from './batch.js';

/** s = metres along the lap, foot and board = where they stand, h = the way the road goes there. uv = null: a post without a board */
export function putPost(add, { s, foot, h, board, uv, tex }) {
  const b = structBatch(), g = signBatch(); cyl(b.at(foot[0], foot[2]), ...foot, 0.62, 0.62, 1.15, 10, [0.75, 0.6, 0.05], 0.1); if (uv) panel(g.at(foot[0], foot[2]), uv, ...board, 1.5, 1.6, h, 0.8);
  for (const m of [...b.meshes(structMaterial({ side: THREE.DoubleSide })), ...(uv ? g.meshes(signMaterial(tex)) : [])]) { m.userData = { stump: { s, foot, h, was: null } }; add(m); }
}
const M = new THREE.Matrix4(), R = new THREE.Matrix4(), E = new THREE.Euler(), GONE = 1.7;
/** q = what the sim says about it (S.snapped), null = it stands. now = the clock of the drive */
export function flyPost(m, q, now) {
  const P = m.userData.stump, at = m.geometry.attributes.position, t = q ? Math.max(0, now - q.t) : -1; m.visible = t < GONE; if (t < 0 ? !P.was : !m.visible) return;
  P.was ||= at.array.slice(); if (t < 0) { at.array.set(P.was); P.was = null; at.needsUpdate = true; return; }
  if (P.r === undefined) { P.r = m.geometry.boundingSphere.radius; } m.geometry.boundingSphere.radius = P.r + 140; // it flies ahead of the car, tumbles, and is out of the picture before it lies still
  const c = Math.cos(P.h), n = Math.sin(P.h), on = q.V * t * (1.12 - 0.22 * t), out = q.n * 2.2 * t, up = Math.max(0, 5.4 * t - 5.2 * t * t), [x, y, z] = P.foot;
  R.makeRotationFromEuler(E.set(-t * 7 * Math.sign(q.V || 1), -P.h, -q.n * t * 2.4, 'YXZ')); M.makeRotationY(P.h); R.multiply(M); M.makeTranslation(x + n * on + c * out, y + up + 0.35 * Math.min(1, t * 6), z - c * on + n * out).multiply(R).multiply(R.makeTranslation(-x, -y, -z));
  const e = M.elements, w = P.was, a = at.array; for (let i = 0; i < w.length; i += 3) for (let k = 0; k < 3; k++) a[i + k] = e[k] * w[i] + e[4 + k] * w[i + 1] + e[8 + k] * w[i + 2] + e[12 + k]; at.needsUpdate = true;
}
