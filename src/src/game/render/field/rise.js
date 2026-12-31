// Three heaps of cubes that build themselves out of the floor as you come: one beside the axis, two on the old plain. Cubes of 8 m, then 4, then 2, each out of the top of the last. They begin so that they are finished a hundred and fifty metres before you pass, take 1.2 seconds, and then stand still.
//   const r = rise({ M, plan });  r.group · r.update(dt, S, calm) · r.dispose()        calm: they simply stand there
// The card does all of it: every cube knows its turn, only three numbers change.
import * as THREE from 'three';
import { COMMON, U } from '../lib.js';
import { rnd } from './stuff.js';
import { sample } from '../../track/build.js';

/** where: metres along the lap, side, metres past the edge of the road · seconds, done = metres before you pass */
export const RISE = { at: [{ s: 455, side: 1, out: 30 }, { s: 5705, side: -1, out: 34 }, { s: 6085, side: 1, out: 34 }], seconds: 1.2, done: 150, cell: 8 };
const inside = (P, x, z, grow) => { let xs = P.map((v) => v[0]), zs = P.map((v) => v[1]); return x > Math.min(...xs) - grow && x < Math.max(...xs) + grow && z > Math.min(...zs) - grow && z < Math.max(...zs) + grow; };

export function rise({ M, plan }) {
  const { cell, at } = RISE, p = [], n = [], q = [], e = [], ix = [], road = [], solids = ['axis', 'old'].flatMap((id) => plan.parts[id].solids); for (let s = 0; s < M.main.L; s += 6) { const v = sample(M.main, s, {}); road.push([v.x, v.z, v.wr]); }
  const free = (x, z) => road.every((v) => Math.hypot(v[0] - x, v[1] - z) > v[2] + 13) && !solids.some((b) => inside(b.poly, x, z, cell / 2 + 1.5));
  const cube = (g, x, y, z, a, turn, lit) => { const h = a / 2 - 0.06; for (const [N, c] of [[[0, 0, 1], [[-1, 0, 1], [1, 0, 1], [1, 1, 1], [-1, 1, 1]]], [[0, 0, -1], [[1, 0, -1], [-1, 0, -1], [-1, 1, -1], [1, 1, -1]]], [[1, 0, 0], [[1, 0, 1], [1, 0, -1], [1, 1, -1], [1, 1, 1]]], [[-1, 0, 0], [[-1, 0, -1], [-1, 0, 1], [-1, 1, 1], [-1, 1, -1]]], [[0, 1, 0], [[-1, 1, 1], [1, 1, 1], [1, 1, -1], [-1, 1, -1]]]]) { const o = p.length / 3; c.forEach((v, j) => { p.push(x + v[0] * h, y + v[1] * a, z + v[2] * h); n.push(...N); q.push(g, turn, y, a); e.push(j === 1 || j === 2 ? 1 : 0, j > 1 ? 1 : 0, lit); }); ix.push(o, o + 1, o + 2, o, o + 2, o + 3); } };
  at.forEach((w, g) => { const o = sample(M.main, w.s, {}), x0 = o.x + Math.cos(o.h) * w.side * (o.wr + w.out), z0 = o.z + Math.sin(o.h) * w.side * (o.wr + w.out), y0 = plan.ground(x0, z0), set = [];
    for (let i = -3; i <= 3; i++) for (let j = -3; j <= 3; j++) { const r = Math.max(Math.abs(i), Math.abs(j)) + 0.6 * rnd(g * 91 + i * 7 + j * 13); if (r > 3.2) continue; const x = x0 + i * cell, z = z0 + j * cell; if (!free(x, z)) continue; set.push([x, z, Math.max(1, Math.round(3.6 - r * 1.15)), r]); }
    for (const [x, z, high, r] of set) { let y = y0; for (let k = 0; k < high; k++) { cube(g, x, y, z, cell, 0.13 * r + 0.17 * k, k === high - 1 && r < 1.7 ? 1 : 0); y += cell; } const d = rnd(x * 1.3 + z * 0.7), s = 0.17 * high + 0.13 * r; if (d < 0.45) { for (const [a, b] of [[-2, -2], [2, -2], [2, 2]].slice(0, 1 + Math.floor(d * 6.6))) cube(g, x + a, y, z + b, 4, s, 0); } if (d < 0.2) for (const [a, b] of [[-3, -1], [-1, -3], [-1, -1]]) cube(g, x + a, y + 4, z + b, 2, s + 0.12, 0); } });
  const geo = new THREE.BufferGeometry(); for (const [k, a, s] of [['position', p, 3], ['normal', n, 3], ['aQ', q, 4], ['aF', e, 3]]) geo.setAttribute(k, new THREE.Float32BufferAttribute(a, s)); geo.setIndex(ix); const own = { uUp: { value: new THREE.Vector3() } }, group = new THREE.Group(); group.name = 'rise';
  const m = new THREE.Mesh(geo, new THREE.ShaderMaterial({ uniforms: { ...U, ...own }, vertexShader: /* glsl */ `attribute vec4 aQ; attribute vec3 aF; uniform vec3 uUp; varying vec3 vP, vN, vF; varying float vA, vNew;
      void main(){ float u = aQ.x < .5 ? uUp.x : aQ.x < 1.5 ? uUp.y : uUp.z, t = clamp((u * 1.18 - aQ.y) / .16, 0., 1.); t = 1. - (1. - t) * (1. - t); vec3 p = position; p.y = aQ.z + (p.y - aQ.z) * t; if (t <= 0.) p.y = aQ.z - 40.; vP = p; vN = normal; vF = aF; vA = aQ.w; vNew = exp(-max(0., u * 1.18 - aQ.y - .16) * 7.); gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.); if (t <= 0.) gl_Position = vec4(2., 2., 2., 1.); }`,
    fragmentShader: /* glsl */ `${COMMON} varying vec3 vP, vN, vF; varying float vA, vNew;
      void main(){ vec3 V = normalize(cameraPosition - vP); float F = .04 + .96 * spow(1. - abs(dot(vN, V)), 5.), px = max(fwidth(vF.x), fwidth(vF.y)) * vA; vec2 g = min(vF.xy, 1. - vF.xy) * vA; float edge = min(g.x, g.y), w = max(.05, px * .6), k = smoothstep(w + px * .5, w - px * .5, edge) * min(1., .16 / w), top = smoothstep(w + px * .5, w - px * .5, (1. - vF.y) * vA) * step(abs(vN.y), .5) * min(1., .16 / w);
        vec3 c = uFog * (.07 + .06 * vN.y + .05 * abs(vN.x)) + uFog * F * .5 + vec3(.72, .90, 1.) * (k * (.06 + 1.1 * vNew) + top * vF.z * .8 + .025 * vNew); gl_FragColor = vec4(landmark(c, vP, .8), 1.); }` })); m.name = 'rise'; m.frustumCulled = false; group.add(m);
  const go = [0, 0, 0], L = M.main.L; // 1 = the last one is up, 2 = its light has gone out too
  return { group, update(dt, S, calm) { const s = S.d % L, V = Math.max(20, S.B?.V || 60); let any = false; at.forEach((w, g) => { let d = w.s - s; if (d < -L / 2) d += L; const on = calm || (d < RISE.done + V * RISE.seconds + 30 && d > -120); go[g] = calm ? (Math.abs(d) < 900 ? 2 : 0) : on ? Math.min(2, go[g] + dt / RISE.seconds) : 0; any ||= go[g] > 0; }); own.uUp.value.set(...go); m.visible = any; }, dispose() { geo.dispose(); m.material.dispose(); } };
}
