// The black floor: a lake of glass under one dark sky, a lit rim, round lamps along it all the same distance apart, and a low ring of white light that wanders over it. Nothing else: the riders are the picture.
//   const f = floor({ part, M, low });  f.group · f.ring = { x, z, r } where the ring stands now (whoever rides through it fills his tank) · f.take() somebody was in it: it flares and sinks for a moment · f.update(dt) · f.dispose()
// Reads: stuff.js. The net in the glass belongs to the road (road.js).
import * as THREE from 'three';
import { COMMON, U } from '../lib.js';
import { bodies, solidStuff, lineMesh, glow, free, KIND } from './stuff.js';
import { LAKE } from './plan.js';
import { sample } from '../../track/circuit.js';
import { bars, hull } from './hull.js';

const RING = 7, HIGH = 12;
/** round lamps: [x, y, z]. A disc that always looks at you, white to its edge, with a wide soft light round it. Never smaller than a point of the picture, only paler */
function lamps(P, wide) {
  const p = [], b = [], ix = []; P.forEach((v, i) => { const o = i * 4; for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { p.push(v[0], v[1], v[2]); b.push(x, y); } ix.push(o, o + 1, o + 2, o, o + 2, o + 3); });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('aB', new THREE.Float32BufferAttribute(b, 2)); g.setIndex(ix);
  return new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { ...U, uW: { value: wide } },
    vertexShader: 'attribute vec2 aB; uniform float uW; varying vec2 vB; varying vec3 vP; varying float vR, vK; void main(){ vec4 v = viewMatrix * modelMatrix * vec4(position, 1.); vP = (modelMatrix * vec4(position, 1.)).xyz; float D = max(-v.z, .1), core = max(uW, D * .0013), all_ = core * 2. + uW * 5.; vK = uW * uW / (core * core); vR = all_ / core; vB = aB * vR; v.xyz += vec3(aB * all_, min(.4, D * .1)); gl_Position = projectionMatrix * v; }',
    fragmentShader: `${COMMON} varying vec2 vB; varying vec3 vP; varying float vR, vK; void main(){ float r = length(vB), px = fwidth(r), D = length(cameraPosition - vP); vec3 c = vec3(.95, .98, 1.) * (1.5 * smoothstep(1. + px * .5, 1. - px * .5, r) * vK + .13 * sq(max(0., 1. - r / vR)) * sqrt(vK)); gl_FragColor = vec4(c * smoothstep(1900., 700., D), 1.); }` }));
}

export function floor({ part, M, low = false }) {
  const Q = M?.SCENE?.ring, here = Q ? sample(M.main, Q.s, {}) : null; // where it sways over the road while they race (deeds.js)
  const group = new THREE.Group(), own = { uAt: { value: new THREE.Vector2(LAKE.x, LAKE.z) }, uTide: { value: 0 }, uLow: { value: 0 }, uFlare: { value: 0 } }, S = bodies(part), Y = LAKE.y; group.name = 'floor';
  for (const l of part.lamps) S.box(l[0] - 0.09, l[0] + 0.09, Y - 0.2, l[1] - 0.3, l[2] - 0.09, l[2] + 0.09, { kind: KIND.dead, seed: 0.4, foot: Y - 60 }); // each on a thin black post
  const dark = new THREE.Mesh(S.geometry(), solidStuff({ lit: '#dfeeff', haze: 0.7, mist: [0.006, 6, 300] })); dark.name = 'dark'; group.add(dark);
  const lines = lineMesh(part.lines, { haze: 0.35, far: [1500, 2100] }); group.add(lines); const L = lamps(part.lamps, 0.5); L.name = 'lamps'; L.renderOrder = 2; group.add(L);
  // the ring: a closed curtain, white where it touches the glass, most of it gone at the height of a knee, and a veil over it up to twelve metres, so that it is seen from the far shore. Inside it a pale pool
  const wall = new THREE.CylinderGeometry(RING, RING, HIGH, low ? 28 : 64, 1, true).translate(0, HIGH / 2, 0).toNonIndexed(), pool = new THREE.CircleGeometry(RING, low ? 28 : 64).rotateX(-Math.PI / 2).translate(0, 0.03, 0).toNonIndexed(), g = new THREE.BufferGeometry(), a = new Float32Array(wall.attributes.position.count * 3 + pool.attributes.position.count * 3); a.set(wall.attributes.position.array); a.set(pool.attributes.position.array, wall.attributes.position.array.length); g.setAttribute('position', new THREE.BufferAttribute(a, 3)); g.setIndex([...Array(a.length / 3).keys()]); wall.dispose(); pool.dispose(); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(LAKE.x, Y, LAKE.z), 420);
  const ringMesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { ...U, ...own }, vertexShader: `uniform vec2 uAt; uniform float uLow; varying vec3 vP, vL; void main(){ vL = position; vec4 w = modelMatrix * vec4(position.x + uAt.x, position.y * (1. - uLow) + ${Y.toFixed(3)} + .02, position.z + uAt.y, 1.); vP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `${COMMON} varying vec3 vP, vL; uniform float uTide, uFlare, uLow; void main(){ float y = vL.y / ${HIGH.toFixed(1)}, r = length(vL.xz), wall_ = step(${(RING * 0.985).toFixed(3)}, r) , px = max(fwidth(vL.y), .004), a = atan(vL.x, vL.z), D = length(cameraPosition - vP);
      float ray = .55 + .45 * vn(vec2(a * 14., y * 1.6 - uTide * .8)), k = ((.42 * exp(-vL.y / .75) + .055 * sq(1. - y)) * ray + 1.6 * exp(-vL.y / max(.06, px)) * min(1., .16 / px)) * wall_ + (1. - wall_) * (.035 + .10 * spow(r / ${RING.toFixed(1)}, 6.)); gl_FragColor = vec4(vec3(.93, .97, 1.) * k * (1. + 1.6 * uFlare) * (1. - .85 * uLow) * smoothstep(1100., 600., D) * mix(.25, 1., smoothstep(1., 7., D)), 1.); }` })); ringMesh.name = 'ring'; ringMesh.renderOrder = 2; group.add(ringMesh);
  const G = glow({ x: LAKE.x, z: LAKE.z, r: [640, 560], y: -20, high: 170, colour: '#bcd9ec', k: 0.05 }); G.name = 'glow'; group.add(G);
  // over it, so that the sky is not empty: four thin bars of cloud, and beyond the far shore a dark hull that hardly moves
  group.add(bars({ x: LAKE.x, z: LAKE.z, y: Y })); const ship = hull({ long: 430, far: [1000, 1270], low }), steer = () => ship.group.position.set(LAKE.x + 330 - ((t * 9) % 260), 172, LAKE.z + 820); ship.group.rotation.y = Math.PI - 0.1; group.add(ship.group);
  const ring = { x: LAKE.x, z: LAKE.z, r: RING }; let t = 0, since = 9;
  return { group, ring, take() { since = 0; }, update(dt, S) { t += dt; steer(); since += dt; own.uTide.value = t % 3600; const at = here && S?.light?.ring; if (at) { ring.x = here.x + Math.cos(here.h) * at.x; ring.z = here.z + Math.sin(here.h) * at.x; } else { ring.x = LAKE.x + 300 * Math.sin(t * 0.021 + 0.4); ring.z = LAKE.z + 215 * Math.sin(t * 0.029 + 1.1); } own.uAt.value.set(ring.x, ring.z); own.uFlare.value = Math.exp(-since * 7); own.uLow.value = since < 0.15 ? 0 : Math.max(0, 1 - Math.max(0, since - 1.4) / 0.8) * Math.min(1, (since - 0.15) / 0.3); }, dispose() { free(group); } };
}
