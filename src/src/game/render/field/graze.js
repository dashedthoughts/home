// The race of solid light (hard.js, 'graze'): you lean on a wall and scrape along it. Fine hairs of light in the colour of that wall, from the very line where your machine touches it, for as long as TIME.run seconds. They stream back past you, fall, and are gone.
// One draw, HAIRS of them at the most, each worked out by the card from where and when it was born. How a part is made: render/light-view.js
import * as THREE from 'three';
import { main, sample } from '../../track/circuit.js';
import { shineOf } from '../../light.js';

export const HAIRS = 110, TIME = { run: 0.28, life: 0.42, every: 1 / 260 /* seconds from one to the next */ };
const V = /* glsl */ `
  attribute vec4 aO, aV; uniform float uNow, uDot; uniform vec3 uLens; uniform vec4 uRoad; varying vec2 vQ; varying float vK; // aO: where, when · aV: how fast, how long it lives · uRoad: a height, and how the road slopes there
  void main(){ float t = uNow - aO.w, u = t / aV.w; vQ = position.xy; if (t < 0. || u >= 1.) { gl_Position = vec4(2., 2., 2., 1.); vK = 0.; return; }
    vec3 p = aO.xyz + aV.xyz * t; p.y -= 4.9 * t * t; vec3 now = aV.xyz; now.y -= 9.8 * t; if (p.y < uRoad.x + .01) { p.y = uRoad.x + .01; now.y = 0.; }
    vec3 rel = now - uLens; vec3 q = p - rel * min(t, .019); mat4 M = projectionMatrix * viewMatrix; vec4 a = M * vec4(q, 1.), b = M * vec4(p, 1.); if (a.w < .3 || b.w < .3) { gl_Position = vec4(2., 2., 2., 1.); vK = 0.; return; } // its streak: what the lens that rides along sees of it in a hundredth of a second
    float asp = projectionMatrix[1][1] / projectionMatrix[0][0]; vec2 d = (b.xy / b.w - a.xy / a.w) * vec2(asp, 1.); float l = length(d); d = l > 1e-5 ? d / l : vec2(1., 0.); vec4 c = mix(a, b, position.x); float real = .007 * projectionMatrix[1][1] / c.w, w = max(real, uDot * 1.3);
    c.xy += vec2(-d.y, d.x) * position.y * w / vec2(asp, 1.) * c.w; gl_Position = c; vK = (1. - u * u) * min(1., .35 + real / w); }`;
const F = 'uniform vec3 uLine; varying vec2 vQ; varying float vK; void main(){ float c = max(0., 1. - vQ.y * vQ.y), u = vQ.x; vec3 k = mix(uLine, vec3(1.), smoothstep(.72, 1., u) * .85); gl_FragColor = vec4(k * (c * u * u * vK * 3.2), 1.); }';

export function createGraze(ctx) {
  const n = ctx.phone ? 24 : HAIRS, O = new Float32Array(n * 4).fill(-99), W = new Float32Array(n * 4).fill(1), geo = new THREE.InstancedBufferGeometry(), a = new THREE.InstancedBufferAttribute(O, 4).setUsage(THREE.DynamicDrawUsage), b = new THREE.InstancedBufferAttribute(W, 4).setUsage(THREE.DynamicDrawUsage), P = new THREE.Vector3(), o = {}, size = new THREE.Vector2();
  geo.setAttribute('position', new THREE.Float32BufferAttribute([0, -1, 0, 1, -1, 0, 1, 1, 0, 0, 1, 0], 3)); geo.setIndex([0, 1, 2, 0, 2, 3]); geo.setAttribute('aO', a); geo.setAttribute('aV', b);
  const u = { uNow: { value: 0 }, uDot: { value: 1 / 1080 }, uLens: { value: new THREE.Vector3() }, uRoad: { value: new THREE.Vector4() }, uLine: { value: new THREE.Color() } }, mesh = new THREE.Mesh(geo, new THREE.ShaderMaterial({ uniforms: u, vertexShader: V, fragmentShader: F, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending }));
  mesh.name = 'graze'; mesh.frustumCulled = mesh.visible = false; mesh.renderOrder = 9; mesh.onBeforeRender = (r) => { const t = r.getRenderTarget(); u.uDot.value = 1 / (t ? t.height : r.getDrawingBufferSize(size).y); }; ctx.add(mesh, { mirror: false }); let left = 0, owed = 0, k = 0, side = 1, last = -9, now = 0;
  return {
    enter() { left = 0; last = -9; mesh.visible = false; },
    step(S, dt, see) {
      now += dt; u.uNow.value = now; if (S.down) left = 0;
      if (left > 0 && see.full && dt > 0) { left -= dt; const me = ctx.me(); sample(main, S.d % S.len, o); const s = Math.sin(o.h), c = Math.cos(o.h); u.uRoad.value.x = me.root.position.y; u.uLens.value.set(s * S.B.V, 0, -c * S.B.V); me.root.updateMatrixWorld();
        for (owed += dt / TIME.every; owed >= 1; owed--) { const r = Math.random(), q = Math.random(), h = Math.random(); P.set(side * 0.2, 0.22 + 0.5 * q * q, 1.0 - 0.5 * r).applyMatrix4(me.root.matrixWorld); const i = k * 4, on = S.B.V * (0.45 + 0.42 * h), off = -side * (0.4 + 3.4 * r * r); O[i] = P.x; O[i + 1] = P.y; O[i + 2] = P.z; O[i + 3] = now - Math.random() * dt; W[i] = s * on + c * off; W[i + 1] = 0.4 + 3.4 * q; W[i + 2] = -c * on + s * off; W[i + 3] = TIME.life * (0.35 + 0.65 * h); k = (k + 1) % n; last = now; }
        a.needsUpdate = b.needsUpdate = true; }
      mesh.visible = now - last < TIME.life;
    },
    /** 'graze': { idx, side, V }. idx = whose wall, side = on which side of you it stands, 1 = right */
    on(e, S) { if (e.type !== 'graze') return; left = TIME.run; side = Math.sign(e.side) || 1; const L = S.light.others[e.idx]; if (L) u.uLine.value.set(L.line).multiplyScalar(shineOf(L)); },
    leave() { left = 0; mesh.visible = false; }, dispose() { geo.dispose(); mesh.material.dispose(); mesh.removeFromParent(); },
  };
}
