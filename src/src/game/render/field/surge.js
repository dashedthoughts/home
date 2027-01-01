// THE BOOST IN THE ROAD AND IN THE AIR (burn.js says how strong): a wake of light lies behind the machine as long as it burns, and hairs of light in the air come towards you and pass on both sides, never before the road.
// All of it comes and goes by one eased number, nothing is thrown about. Two draws, nothing of it with calm effects. How a part is made: render/light-view.js
import * as THREE from 'three';
import { main, sample } from '../../track/circuit.js';
import { shineOf } from '../../light.js';
import { COMMON, U } from '../lib.js';

/** hairs = how many: a strong machine, LOW or a phone · ahead, span = metres before you where they begin and how long the way is they go round on · reach = metres of road behind the machine that are drawn */
export const SURGE = { hairs: 84, few: 34, ahead: 62, span: 70, reach: 22 };
const HV = /* glsl */ `attribute vec4 aQ; uniform vec3 uAt; uniform vec2 uGo; uniform vec3 uWay; uniform float uRun, uK, uDot; varying vec2 vQ; varying float vK; // uWay: how the road bends, climbs and lies over
  vec3 on(vec2 r, float z, float x, float y){ float e = x + .5 * uWay.x * z * z; return uAt + vec3(uGo.x * z + r.x * e, y + uWay.y * z + uWay.z * x, uGo.y * z + r.y * e); }
  void main(){ float z = ${SURGE.ahead.toFixed(1)} - mod(aQ.x * ${SURGE.span.toFixed(1)} + uRun, ${SURGE.span.toFixed(1)}), len = (2. + 9. * aQ.w * aQ.w) * (.35 + .65 * uK), side = aQ.y < .5 ? -1. : 1., q = abs(aQ.y * 2. - 1.); vec2 r = vec2(-uGo.y, uGo.x); // uGo: the way you ride, over the ground
    float x = side * (1.9 + 5.2 * q), y = .06 + 1.5 * aQ.z * aQ.z * aQ.z; vec3 a = on(r, z, x, y), b = on(r, z + len, x, y); mat4 M = projectionMatrix * viewMatrix; vec4 A = M * vec4(a, 1.), B = M * vec4(b, 1.); vQ = position.xy;
    if (A.w < .4 || uK < .004) { gl_Position = vec4(2., 2., 2., 1.); vK = 0.; return; }
    float asp = projectionMatrix[1][1] / projectionMatrix[0][0]; vec2 d = (B.xy / B.w - A.xy / A.w) * vec2(asp, 1.); d /= max(length(d), 1e-5); vec4 c = mix(A, B, position.x); float real = .009 * projectionMatrix[1][1] / c.w, w = max(real, uDot * 1.15);
    c.xy += vec2(-d.y, d.x) * position.y * w / vec2(asp, 1.) * c.w; gl_Position = c; vK = uK * min(1., .25 + real / w) * smoothstep(.4, 5., A.w) * smoothstep(${SURGE.ahead.toFixed(1)}, ${(SURGE.ahead * 0.55).toFixed(1)}, z) * (.35 + .65 * aQ.w); }`;
const HF = 'uniform vec3 uLine; varying vec2 vQ; varying float vK; void main(){ float c = max(0., 1. - vQ.y * vQ.y), u = vQ.x, e = smoothstep(0., .12, u) * (1. - u) * (1. - u); gl_FragColor = vec4(mix(uLine, vec3(1.), .35) * (c * e * vK * 1.5), 1.); }';
const RF = /* glsl */ `${COMMON} uniform vec3 uLine; uniform vec2 uGo; uniform float uK, uRun; varying vec2 vQ;
  void main(){ float r = length(vQ), back = -dot(vQ, uGo), x = abs(dot(vQ, vec2(-uGo.y, uGo.x)));
    float b = max(back - .95, 0.), wide = .26 + .085 * b, pw = max(fwidth(x), .002), edge = exp(-sq((x - wide) / max(.022 + .007 * b, pw))) * min(1., .03 / pw), grain = vn(vec2(x * 15., b * .55 - uRun * .5)), sheet = smoothstep(wide, wide * .35, x) * (.10 + .5 * grain * grain);
    float wake = (edge * .9 + sheet * .55) * step(.95, back) * smoothstep(.95, 1.5, back) * exp(-b / 6.5) * uK; gl_FragColor = vec4(mix(uLine, vec3(1.), edge * .35) * wake * smoothstep(${SURGE.reach.toFixed(1)}, ${(SURGE.reach * 0.7).toFixed(1)}, r), 1.); }`;

export function createSurge(ctx) {
  const n = ctx.phone || ctx.low?.() ? SURGE.few : SURGE.hairs, Q = new Float32Array(n * 4), rnd = (i) => { const s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); }; for (let i = 0; i < n; i++) { Q[i * 4] = (i + 0.7 * rnd(i)) / n; Q[i * 4 + 1] = rnd(i + 300); Q[i * 4 + 2] = rnd(i + 600); Q[i * 4 + 3] = rnd(i + 900); }
  const geo = new THREE.InstancedBufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute([0, -1, 0, 1, -1, 0, 1, 1, 0, 0, 1, 0], 3)); geo.setIndex([0, 1, 2, 0, 2, 3]); geo.setAttribute('aQ', new THREE.InstancedBufferAttribute(Q, 4)); geo.instanceCount = n; const flat = new THREE.PlaneGeometry(2 * SURGE.reach, 2 * SURGE.reach).rotateX(-Math.PI / 2);
  const u = { uAt: { value: new THREE.Vector3() }, uGo: { value: new THREE.Vector2(0, -1) }, uWay: { value: new THREE.Vector3() }, uRun: { value: 0 }, uK: { value: 0 }, uDot: { value: 1 / 1080 }, uLine: { value: new THREE.Color() } }, add = { transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending };
  const hairs = new THREE.Mesh(geo, new THREE.ShaderMaterial({ ...add, uniforms: u, vertexShader: HV, fragmentShader: HF })), road = new THREE.Mesh(flat, new THREE.ShaderMaterial({ ...add, uniforms: { ...U, ...u }, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -16, vertexShader: 'varying vec2 vQ; void main(){ vec4 w = modelMatrix * vec4(position, 1.); vQ = w.xz - modelMatrix[3].xz; gl_Position = projectionMatrix * viewMatrix * w; }', fragmentShader: RF }));
  const size = new THREE.Vector2(), up = new THREE.Vector3(0, 1, 0), N = new THREE.Vector3(), o = {}; hairs.onBeforeRender = (r) => { const t = r.getRenderTarget(); u.uDot.value = 1 / (t ? t.height : r.getDrawingBufferSize(size).y); }; for (const [m, k, name] of [[hairs, 9, 'surge'], [road, 4, 'surge road']]) { m.name = name; m.frustumCulled = m.visible = false; m.renderOrder = k; ctx.add(m, { mirror: false }); }
  const rest = () => { u.uK.value = 0; hairs.visible = road.visible = false; };
  return { enter: rest, leave: rest,
    step(S, dt, see) {
      const c = see.cell, me = ctx.me(); if (!see.full || !c || !me || !S.light?.me) { rest(); return; } const k = S.down ? 0 : c.wide; u.uK.value = k; hairs.visible = k > 0.01 && see.mode !== 'photo'; road.visible = k > 0.01; if (!road.visible) return;
      const p = me.root.position; sample(main, S.d % S.len, o); const s = Math.sin(o.h), q = Math.cos(o.h), t = Math.tan(o.cam || 0), g = o.g || 0; u.uRun.value = (u.uRun.value + S.B.V * dt) % (SURGE.span * 40); u.uAt.value.set(p.x, p.y, p.z); u.uGo.value.set(s, -q); u.uWay.value.set(o.k || 0, g, -t); u.uLine.value.set(S.light.me.line).multiplyScalar(shineOf(S.light.me, true));
      road.position.set(p.x, p.y + 0.014, p.z); road.quaternion.setFromUnitVectors(up, N.set(-(g * s - t * q), 1, g * q + t * s).normalize());
    },
    dispose() { for (const m of [hairs, road]) { m.geometry.dispose(); m.material.dispose(); m.removeFromParent(); } } };
}
