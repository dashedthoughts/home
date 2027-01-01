// The race of solid light (hard.js, 'graze'): you lean on a wall and slide along it. The wall answers where you touch it: a sheet of its own light is drawn out along its face, white at your shoulder, and runs back past you in long even threads until it has gone into the wall again. It swells and it dies away, it never blinks.
// With it go a few hairs of light, as thin as a hair, that stay near the wall. Two draws. HAIRS = how many at the most, each worked out by the card from where and when it was born. How a part is made: render/light-view.js
import * as THREE from 'three';
import { main, sample } from '../../track/circuit.js';
import { shineOf } from '../../light.js';
import { COMMON, U } from '../lib.js';
import { airTo } from '../../hard.js';

export const HAIRS = 90, TIME = { run: 0.42, life: 0.34, every: 1 / 210 /* seconds from one to the next */, up: 14, down: 5 /* 1/s: how the sheet comes and goes */ }, SHEET = { n: 26, step: 0.34, front: 1.3, high: 1.04 };
const V = /* glsl */ `
  attribute vec4 aO, aV; uniform float uNow, uDot; uniform vec3 uLens; uniform vec4 uRoad; varying vec2 vQ; varying float vK; // aO: where, when · aV: how fast, how long it lives · uRoad: a height, and how the road slopes there
  void main(){ float t = uNow - aO.w, u = t / aV.w; vQ = position.xy; if (t < 0. || u >= 1.) { gl_Position = vec4(2., 2., 2., 1.); vK = 0.; return; }
    vec3 p = aO.xyz + aV.xyz * t; p.y -= 4.9 * t * t; vec3 now = aV.xyz; now.y -= 9.8 * t; if (p.y < uRoad.x + .01) { p.y = uRoad.x + .01; now.y = 0.; }
    vec3 rel = now - uLens; vec3 q = p - rel * min(t, .045); mat4 M = projectionMatrix * viewMatrix; vec4 a = M * vec4(q, 1.), b = M * vec4(p, 1.); if (a.w < .3 || b.w < .3) { gl_Position = vec4(2., 2., 2., 1.); vK = 0.; return; } // its streak: what the lens that rides along sees of it in a twentieth of a second
    float asp = projectionMatrix[1][1] / projectionMatrix[0][0]; vec2 d = (b.xy / b.w - a.xy / a.w) * vec2(asp, 1.); float l = length(d); d = l > 1e-5 ? d / l : vec2(1., 0.); vec4 c = mix(a, b, position.x); float real = .0022 * projectionMatrix[1][1] / c.w, w = clamp(real, uDot * .9, uDot * 2.4);
    c.xy += vec2(-d.y, d.x) * position.y * w / vec2(asp, 1.) * c.w; gl_Position = c; vK = (1. - u) * (1. - u) * min(1., u * 9.) * smoothstep(.5, 2.6, min(a.w, b.w)) * .8; }`;
const SV = 'attribute vec2 aU; varying vec2 vU; varying vec3 vP; void main(){ vU = aU; vP = position; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }';
const SF = /* glsl */ `${COMMON} uniform vec3 uLine; uniform float uK, uRun; varying vec2 vU; varying vec3 vP;
  void main(){ float b = vU.x, y = vU.y, a = max(b, 0.), fore = smoothstep(-1.2, .1, b), px = max(fwidth(y), .002), mid = .5 + .05 * a; // b: metres behind your shoulder, y: 0 the road, 1 the top of the wall
    float n1 = vn(vec2(y * 26., b * .42 - uRun * .42)), n2 = vn(vec2(y * 61., b * .8 - uRun * .8)), fine = smoothstep(.016, .004, px), thread = mix(.34, sq(n1) * (.45 + .9 * n2), fine);
    float fan = exp(-sq((y - mid) / (.10 + .085 * a))), heart = exp(-sq(b * (b < 0. ? 2.4 : .85))) * exp(-sq((y - .5) / .2)), line = exp(-sq((y - .5) / max(.012 + .004 * a, px))) * min(1., .02 / px) * exp(-a * .55), ends = smoothstep(0., .1, y) * smoothstep(1., .9, y);
    float k = uK * fore * ends * (exp(-a / 2.5) * fan * (.16 + 1.5 * thread) + .55 * heart + 1.1 * line) * smoothstep(.6, 2.4, distance(cameraPosition, vP)); gl_FragColor = vec4(mix(uLine, vec3(1.), clamp(heart * .85 + line * .6, 0., .9)) * k * 1.25, 1.); }`;
const F = 'uniform vec3 uLine; varying vec2 vQ; varying float vK; void main(){ float c = max(0., 1. - vQ.y * vQ.y), u = vQ.x; vec3 k = mix(uLine, vec3(1.), .25 + .4 * u); gl_FragColor = vec4(k * (c * u * (1. - u * u) * 2.2 * vK * 1.6), 1.); }';

export function createGraze(ctx) {
  const n = ctx.phone ? 24 : HAIRS, O = new Float32Array(n * 4).fill(-99), W = new Float32Array(n * 4).fill(1), geo = new THREE.InstancedBufferGeometry(), a = new THREE.InstancedBufferAttribute(O, 4).setUsage(THREE.DynamicDrawUsage), b = new THREE.InstancedBufferAttribute(W, 4).setUsage(THREE.DynamicDrawUsage), P = new THREE.Vector3(), o = {}, size = new THREE.Vector2();
  geo.setAttribute('position', new THREE.Float32BufferAttribute([0, -1, 0, 1, -1, 0, 1, 1, 0, 0, 1, 0], 3)); geo.setIndex([0, 1, 2, 0, 2, 3]); geo.setAttribute('aO', a); geo.setAttribute('aV', b);
  const u = { uNow: { value: 0 }, uDot: { value: 1 / 1080 }, uLens: { value: new THREE.Vector3() }, uRoad: { value: new THREE.Vector4() }, uLine: { value: new THREE.Color() } }, mesh = new THREE.Mesh(geo, new THREE.ShaderMaterial({ uniforms: u, vertexShader: V, fragmentShader: F, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending }));
  mesh.name = 'graze'; mesh.frustumCulled = mesh.visible = false; mesh.renderOrder = 9; mesh.onBeforeRender = (r) => { const t = r.getRenderTarget(); u.uDot.value = 1 / (t ? t.height : r.getDrawingBufferSize(size).y); }; ctx.add(mesh, { mirror: false }); const N = SHEET.n, SP = new Float32Array(N * 6), SU = new Float32Array(N * 4), SI = [], sg = new THREE.BufferGeometry(), sp = new THREE.BufferAttribute(SP, 3).setUsage(THREE.DynamicDrawUsage); for (let i = 0; i < N; i++) { const back = i * SHEET.step - SHEET.front; SU.set([back, 0, back, 1], i * 4); if (i) SI.push(i * 2 - 2, i * 2 - 1, i * 2, i * 2, i * 2 - 1, i * 2 + 1); } sg.setAttribute('position', sp); sg.setAttribute('aU', new THREE.BufferAttribute(SU, 2)); sg.setIndex(SI);
  const su = { uK: { value: 0 }, uRun: { value: 0 }, uLine: u.uLine }, sheet = new THREE.Mesh(sg, new THREE.ShaderMaterial({ uniforms: { ...U, ...su }, vertexShader: SV, fragmentShader: SF, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending })); sheet.name = 'graze sheet'; sheet.frustumCulled = sheet.visible = false; sheet.renderOrder = 8; ctx.add(sheet, { mirror: false });
  const MEM = 48, mem = new Float32Array(MEM), memD = new Float64Array(MEM).fill(-1e9); let was = null; // where the wall stood beside you, a place every 40 cm of the way
  function lay(S) { const half = (S.car?.w || 0.7) / 2 + (S.light?.glitch ? airTo(S.B.lean || 0, side) - 0.03 : 0.1), now_ = S.x + side * half, d0 = S.d, k0 = Math.floor(d0 / 0.4); if (was === null || k0 - was > MEM || k0 < was) was = k0 - 1; for (let j = was + 1; j <= k0; j++) { mem[j % MEM] = now_; memD[j % MEM] = j; } was = k0; // the sheet lies on the face of the wall: beside you, and behind you where you were
    for (let i = 0; i < N; i++) { const back = i * SHEET.step - SHEET.front, d = d0 - back, j = Math.floor(d / 0.4), f = d / 0.4 - j, m = ((j % MEM) + MEM) % MEM, m1 = (m + 1) % MEM, x0 = back <= 0 || memD[m] !== j ? now_ : mem[m], x1 = back <= 0 || memD[m1] !== j + 1 ? now_ : mem[m1], x = x0 + (x1 - x0) * f; sample(main, ((d % S.len) + S.len) % S.len, o); const c = Math.cos(o.h), s = Math.sin(o.h), k = Math.tan(o.cam || 0), y = o.y - x * k, h = SHEET.high, z = x + h * k; SP.set([o.x + c * x, y + 0.03, o.z + s * x, o.x + c * z, y + h, o.z + s * z], i * 6); } sp.needsUpdate = true; }
  let left = 0, owed = 0, k = 0, side = 1, last = -9, now = 0;
  return {
    enter() { left = 0; last = -9; su.uK.value = 0; was = null; memD.fill(-1e9); mesh.visible = sheet.visible = false; },
    step(S, dt, see) {
      now += dt; u.uNow.value = now; if (S.down) left = 0; else if (left > 0 && S.time - (S.light.glitch?.at ?? -9) < 0.1) left = Math.max(left, TIME.run * 0.5); const on_ = left > 0 && see.full; su.uK.value += ((on_ ? 1 : 0) - su.uK.value) * (1 - Math.exp(-dt * (S.down ? 30 : on_ ? TIME.up : TIME.down))); if (!on_ && su.uK.value < 0.01) { su.uK.value = 0; was = null; } sheet.visible = su.uK.value > 0; if (sheet.visible) { su.uRun.value = (su.uRun.value + S.B.V * dt * 0.6) % 4096; lay(S); }
      if (left > 0 && see.full && dt > 0) { left -= dt; const me = ctx.me(); sample(main, S.d % S.len, o); const s = Math.sin(o.h), c = Math.cos(o.h); u.uRoad.value.x = me.root.position.y; u.uLens.value.set(s * S.B.V, 0, -c * S.B.V); me.root.updateMatrixWorld();
        for (owed += dt / TIME.every; owed >= 1; owed--) { const r = Math.random(), q = Math.random(), h = Math.random(); P.set(side * 0.4, 0.28 + 0.34 * q, 0.5 - 0.5 * r).applyMatrix4(me.root.matrixWorld); const i = k * 4, on = S.B.V * (0.45 + 0.42 * h), off = -side * (0.15 + 1.1 * r * r); O[i] = P.x; O[i + 1] = P.y; O[i + 2] = P.z; O[i + 3] = now - Math.random() * dt; W[i] = s * on + c * off; W[i + 1] = 0.5 + 1.7 * q * q; W[i + 2] = -c * on + s * off; W[i + 3] = TIME.life * (0.35 + 0.65 * h); k = (k + 1) % n; last = now; }
        a.needsUpdate = b.needsUpdate = true; }
      mesh.visible = now - last < TIME.life;
    },
    /** 'graze': { idx, side, V }. idx = whose wall, side = on which side of you it stands, 1 = right */
    on(e, S) { if (e.type !== 'graze') return; left = TIME.run; { const to = Math.sign(e.side) || 1; if (to !== side) { side = to; was = null; memD.fill(-1e9); } } const L = S.light.others[e.idx]; if (L) u.uLine.value.set(L.line).multiplyScalar(shineOf(L)); },
    leave() { left = 0; su.uK.value = 0; mesh.visible = sheet.visible = false; }, dispose() { for (const m of [mesh, sheet]) { m.geometry.dispose(); m.material.dispose(); m.removeFromParent(); } },
  };
}
