// WHO RIDES TOWARDS YOU on the black floor (selves.js has the rods and the swell, and says where he is). He is you: the very machine you ride and the rider on it as he sits at this moment, seven and a half times as large, woven of fine warm threads that stand upright like the rods. His lines burn, his edges glow, the rest of him is nearly black, so that one sees at once what he is.
// One on each shore, and on a strong machine his image in the glass. The points are those of your own machine: nothing is copied. How a part is made: render/light-view.js
import * as THREE from 'three';
import { mapId, map } from '../../track/circuit.js';
import { SELVES, stands } from './selves.js';
import { LAKE } from './plan.js';

const V = /* glsl */ `attribute float aS; varying vec3 vN, vL, vE; varying float vLine, vY; uniform float uLift;
  void main(){ float s = aS - floor((aS + .5) / 16.) * 16.; int k = int(s + .5); vLine = k == 14 || k == 5 || k == 6 || k == 8 ? 1. : 0.; vec4 w = modelMatrix * vec4(position, 1.); vN = mat3(modelMatrix) * normal; vE = cameraPosition - w.xyz; vL = position; vL.y += uLift; vY = abs(w.y - ${LAKE.y.toFixed(3)}); gl_Position = projectionMatrix * viewMatrix * w; }`;
// a thread every four centimetres of a living man; where they are finer than the picture they become an even light
const F = /* glsl */ `varying vec3 vN, vL, vE; varying float vLine, vY; uniform float uK, uGlass;
  void main(){ vec3 n = normalize(vN), e = normalize(vE); float f = 1. - abs(dot(n, e)), q = (vL.z + .7 * abs(vL.x)) / .04, px = max(fwidth(q), 1e-4), t = abs(fract(q) - .5) * 2., thread = mix(smoothstep(.72 - px, .72 + px, t) * 2.6, .73, smoothstep(.35, 1., px));
    vec3 warm = vec3(1., .56, .2), c = warm * (.05 + .17 * thread + .9 * f * f * f * (.4 + .6 * thread)) * (.75 + .25 * smoothstep(0., 9., vY)) + mix(warm, vec3(1., .9, .72), .75) * vLine * 2.1;
    float k = uK * (uGlass > .5 ? .26 * exp(-vY / 4.) : 1.); gl_FragColor = vec4(c * k, (uGlass > .5 ? .3 : .93) * min(1., uK * 1.4) * (uGlass > .5 ? exp(-vY / 4.) : 1.)); }`;

export function createTwin(ctx) {
  const at = [new THREE.Vector4(), new THREE.Vector4()], how = new THREE.Vector3(), M = new THREE.Matrix4(), L = new THREE.Matrix4(), X = new THREE.Vector3(), Y = new THREE.Vector3(), Z = new THREE.Vector3(), P = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
  const mat = (glass) => new THREE.ShaderMaterial({ uniforms: { uK: { value: 0 }, uGlass: { value: glass ? 1 : 0 }, uLift: { value: 0 } }, vertexShader: V, fragmentShader: F, transparent: true, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor });
  const group = new THREE.Group(), m = [mat(false), mat(true)]; group.name = 'twin'; group.visible = false; ctx.add(group, { mirror: false }); let sets = null, of = null, here = 1;
  const parts = (v) => [{ g: () => v.whole, o: null }, ...v.wheels.filter((w) => w.disc).map((w) => ({ g: () => w.disc.geometry, o: w })), { g: () => v.man?.geo || v.rider?.geometry, o: null }];
  function make(v) { for (const s of sets || []) for (const p of s.meshes) p.removeFromParent(); of = v; const list = parts(v); sets = []; for (let side = 0; side < 2; side++) for (let glass = 0; glass < (ctx.low?.() || ctx.phone ? 1 : 2); glass++) sets.push({ side, glass, list, meshes: list.map((p) => { const q = new THREE.Mesh(p.g(), m[glass]); q.matrixAutoUpdate = q.frustumCulled = false; q.renderOrder = glass ? 3 : 4; group.add(q); return q; }) }); }
  const rest = () => { group.visible = false; here = 1; };
  return { group, enter: rest, leave: rest,
    step(S, dt) {
      const v = ctx.me(); if (mapId !== 'field' || !v?.bike) { group.visible = false; return; } here += ((S.down ? 0.15 : 1) - here) * (1 - Math.exp(-dt * 6)); stands(map, S, here, at, how); if (how.z < 0.004) { group.visible = false; return; }
      group.visible = true; if (of !== v || !sets) make(v); m[0].uniforms.uK.value = m[1].uniforms.uK.value = how.z;
      for (const s of sets) { const q = at[s.side], B = SELVES.big; Z.set(-q.z, 0, -q.w); X.crossVectors(up, Z).normalize(); Y.copy(up).multiplyScalar(how.y).addScaledVector(X, -how.x); X.multiplyScalar(how.y).addScaledVector(up, how.x); // the way he looks is the nose of the machine; he leans as the mirror of you
        M.makeBasis(X.multiplyScalar(B), Y.multiplyScalar(B), Z.multiplyScalar(B)).setPosition(P.set(q.x, LAKE.y, q.y)); if (s.glass) { L.makeScale(1, -1, 1); L.elements[13] = 2 * LAKE.y; M.premultiply(L); }
        s.list.forEach((p, i) => { const o = s.meshes[i], g = p.g(); if (o.geometry !== g) o.geometry = g; o.matrix.copy(M); if (p.o) { L.makeTranslation(0, p.o.y, p.o.hub.position.z); o.matrix.multiply(L); } o.matrixWorldNeedsUpdate = true; }); }
    },
    dispose() { for (const q of m) q.dispose(); group.removeFromParent(); } };
}
