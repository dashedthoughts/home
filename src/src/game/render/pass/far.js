// MOUNTAINS ON THE SKYLINE. A few hundred triangles that stand where the mountains are, whichever map you are on, so that you can tell which way
// you are looking: from Tokyo they are north-west, and the thread of lamps on them is Foxfire Pass. They follow the lens like the sky does, so
// they cost one draw call and never come nearer. Any map: add(buildRange(RANGES.tokyo)) once, kept out of the wet road's mirror or not.
import * as THREE from 'three';
import { U, COMMON } from '../lib.js';

const D = Math.PI / 180;
/** where the range stands, seen from each map: mid (the bearing of the pass), half (how far it reaches to either side), high (rise over distance), lamps (the road on it) */
export const RANGES = {
  tokyo: { mid: 305, half: 58, high: 0.115, lamps: true },
  suzuka: { mid: 285, half: 70, high: 0.13, lamps: true },
  kite: { mid: 292, half: 44, high: 0.085, lamps: false },
  pass: { mid: 305, half: 128, high: 0.17, lamps: false }, // its own neighbours: everywhere but over the plain
};
const h1 = (n) => { const s = Math.sin(n * 91.7) * 43758.5453; return s - Math.floor(s); }, noise = (x) => { const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f); return h1(i) * (1 - u) + h1(i + 1) * u; };
export function buildRange({ mid, half, high, lamps = false }) {
  const P = [], K = [], I = [], ranks = [[1, 0.0, 5.1], [0.72, 0.45, 9.7], [0.44, 0.85, 17.3]]; // the far ridge first, then two nearer and darker ones
  for (const [k, near, sd] of ranks) {
    const n = Math.ceil((half * 2) / 2.2), b = P.length / 3;
    for (let i = 0; i <= n; i++) {
      const a = -half + (i / n) * 2 * half, env = Math.pow(Math.max(0, Math.cos((a / half) * 1.5708)), 0.6), y = high * k * env * (0.45 + 0.62 * noise(a / 17 + sd) + 0.3 * noise(a / 5.3 + sd * 3) - 0.16 * Math.abs(noise(a / 2.1 + sd) - 0.5)), h = (mid + a) * D;
      P.push(Math.sin(h) * 10, -0.45 * Math.min(1, (half - Math.abs(a)) / 14) - 0.02, -Math.cos(h) * 10, Math.sin(h) * 10, Math.max(0.006 * env, y) * 10, -Math.cos(h) * 10); K.push(near, 0, 0, near, 1, 0); if (i) { const q = b + i * 2; I.push(q - 2, q, q - 1, q - 1, q, q + 1); }
    }
  }
  if (lamps) for (let i = 0; i < 9; i++) { const a = [-3.4, -2.1, -0.4, 1.2, 0.3, -1.1, 0.2, 1.6, 2.2][i] * 1.35, y = high * (0.1 + 0.052 * i), h = (mid + a) * D, w = 0.0022 * 10, b = P.length / 3; for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { P.push(Math.sin(h) * 9.9 + Math.cos(h) * w * u, y * 10 + v * w, -Math.cos(h) * 9.9 + Math.sin(h) * w * u); K.push(2 + (i === 8 ? 1 : 0), u, v); } I.push(b, b + 1, b + 2, b, b + 2, b + 3); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('aK', new THREE.Float32BufferAttribute(K, 3)); g.setIndex(I);
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ side: THREE.DoubleSide, depthWrite: false, depthTest: false, uniforms: U,
    vertexShader: 'attribute vec3 aK; varying vec3 vK, vD; void main(){ vK = aK; vD = position; vec4 p = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.); gl_Position = p.xyww; }',
    fragmentShader: `${COMMON} varying vec3 vK, vD; void main(){ if (vK.x > 1.5) { float a = max(0., 1. - length(vK.yz)); gl_FragColor = vec4(mix(vec3(1., .72, .38), vec3(1., .12, .06), step(2.5, vK.x)) * (.5 + a) + uFogTop, 1.); if (a <= 0.) discard; return; }
      vec3 d = normalize(vD); float y = max(0., d.y); vec3 c = mix(uFogTop * .5, uFog * .32, vK.x) * (.86 + .28 * vn(vec2(atan(d.x, -d.z) * 60., y * 90.))); c = mix(c, uFog + uFogTop * .25, exp(-y * 34.) * (.75 - .5 * vK.x)); c += uSunC * .05;
      c = mix(c, uFog + uAirC * .8, uFxFog * .6 * exp(-y * 26.)); // AIR: the mist of the valley at their feet
      gl_FragColor = vec4(c, 1.); }` }));
  m.frustumCulled = false; m.renderOrder = -9; m.matrixAutoUpdate = false; m.name = 'range'; return m;
}
