// Rain that belongs to the street. Four layers, one draw each: near streaks, far curtains, splashes on the road, and the sheets
// of water the tyres throw up. Every drop lives in the world, in a box that travels with the lens and wraps, so nothing is
// made or thrown away. A streak points along the drop's own speed minus yours, which is what makes it lean as you go
// faster, and it is only as bright as the lamp, the headlight or the sign it happens to be falling past.
import * as THREE from 'three';
import { U, COMMON } from './lib.js';
import { fresh } from './fx.js';
import { sample } from '../track/circuit.js';

const NL = 8, NF = 10, STEP = 4, BACK = 6; // lamps, road frames, metres between frames, how far behind the car they start
const LIGHT = /* glsl */ `
  uniform vec4 uLm[${NL}]; uniform vec3 uLmC, uNeL, uNeR; uniform vec4 uRoad, uTa, uTb, uTl; uniform vec3 uTr; uniform float uOn;
  // light reaching a drop. The nearer it is to the line between you and the lamp, the harder it glints
  vec3 rainLight(vec3 p, float back){ vec3 v = normalize(p - cameraPosition), c = uAmb * .55; float k = 0.;
    for (int i = 0; i < ${NL}; i++) { vec3 d = uLm[i].xyz - p; float q = dot(d, d); vec3 l = d / sqrt(q); float f = .35 + back * pow(max(0., dot(v, l)), 5.) * 2.4; k += uLm[i].w * f * (26. / (9. + q)) * smoothstep(-.35, .5, l.y); }
    c += uLmC * k; vec3 h = p - uHeadP; float hd = length(h), a = dot(h / hd, uHeadD); c += vec3(.95, .97, 1.) * uHeadI * (smoothstep(.93, .992, a) + .22 * smoothstep(.75, .96, a)) * 24. / (16. + hd * hd * .5) * smoothstep(55., 20., hd);
    float side = dot(p.xz - uRoad.xy, vec2(-uRoad.w, uRoad.z)); c += uNeL * smoothstep(3., -9., side) + uNeR * smoothstep(-3., 9., side); return c; }
  // 1 = under a roof: past the nearer mouth and not yet out of the further one. From outside only what lies behind the mouth itself is dry, not the sky beside it
  float dry(vec3 p){ vec2 l = p.xz - uTl.xy; float off = max(abs(uTr.z * dot(l, l) * .5 + l.x * uTl.w - l.y * uTl.z) - uTr.x, p.y - uTr.y); return smoothstep(-.5, 1.5, dot(p.xz - uTa.xy, uTa.zw)) * smoothstep(-.5, 1.5, dot(p.xz - uTb.xy, uTb.zw)) * (1. - smoothstep(0., 2., off)); }`;
const FAR = [-1e5, 0, 1, 0]; // a mouth too far off to matter: everything is inside it

const quad = (extra, n) => { const g = new THREE.InstancedBufferGeometry(), q = new THREE.PlaneGeometry(1, 1); g.index = q.index; g.setAttribute('position', q.attributes.position); const A = new Float32Array(n * 4); for (let i = 0; i < A.length; i++) A[i] = extra(); g.setAttribute('aR', new THREE.InstancedBufferAttribute(A, 4)); g.instanceCount = n; return g; };
const lit = { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendEquation: THREE.AddEquation, premultipliedAlpha: true };

export function createRain({ lite = false } = {}) {
  let seed = 7; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const group = new THREE.Group(); group.visible = false;
  const shared = { ...U, uLm: { value: Array.from({ length: NL }, () => new THREE.Vector4(0, 99, 0, 0)) }, uLmC: { value: new THREE.Color() }, uNeL: { value: new THREE.Color() }, uNeR: { value: new THREE.Color() }, uRoad: { value: new THREE.Vector4(0, 0, 0, 1) }, uTa: { value: new THREE.Vector4() }, uTb: { value: new THREE.Vector4() }, uTl: { value: new THREE.Vector4() }, uTr: { value: new THREE.Vector3(-1e6, 0, 0) }, uOn: { value: 0 },
    uCamV: { value: new THREE.Vector3() }, uWind: { value: new THREE.Vector3() }, uFwd: { value: new THREE.Vector3(0, 0, -1) }, uPx: { value: 0.001 }, uCut: { value: 0.7 }, uF: { value: Array.from({ length: NF }, () => new THREE.Vector4()) }, uG: { value: Array.from({ length: NF }, () => new THREE.Vector4()) }, uS: { value: 0 } };

  // ---- streaks. size = the box, lo..hi = how long a streak may get, wide = metres across
  const some = [];
  function streaks(n, size, wide, lo, hi, open, gain, soft) {
    const m = new THREE.Mesh(quad(rnd, n), new THREE.ShaderMaterial({ ...lit, uniforms: shared,
      vertexShader: /* glsl */ `
        attribute vec4 aR; ${COMMON} ${LIGHT} uniform vec3 uCamV, uWind, uFwd; uniform float uPx, uCut; varying vec2 vQ; varying vec4 vC;
        void main(){
          vec3 B = vec3(${size.map((v) => v.toFixed(1)).join(', ')}); float vf = 8.2 + 3.4 * aR.w; vec3 fall = vec3(uWind.x, -vf, uWind.z) * (.8 + .4 * aR.w);
          vec3 c = cameraPosition + uFwd * B.x * .34 - B * .5, w = c + mod(aR.xyz * B + fall * uTime - c, B), q = (w - c) / B; // wrapped round the lens
          vec3 rel = fall - uCamV; float sp = length(rel); vec3 dir = rel / sp; float len = clamp(sp * ${open.toFixed(3)}, ${lo.toFixed(2)}, ${hi.toFixed(2)}) * (.7 + .6 * aR.w);
          vec3 p = w - dir * len * (position.y + .5), v = p - cameraPosition; float D = length(w - cameraPosition), d = length(v); vec3 sd = normalize(cross(dir, v) + 1e-5);
          float want = ${wide.toFixed(4)} * (.7 + .6 * aR.x), least = uPx * d * 1.25, wd = max(want, least);
          p += sd * position.x * wd * 2.;
          vec3 e = smoothstep(vec3(0.), vec3(.16), q) * smoothstep(vec3(1.), vec3(.84), q); float a = e.x * e.y * e.z * smoothstep(uCut, uCut + 1.6, D) * min(1., want / least) * uOn * (1. - dry(w));
          vec4 mv = viewMatrix * vec4(p, 1.); a *= smoothstep(.15, .5, -mv.z);
          vC = vec4(rainLight(w, 1.) * ${gain.toFixed(3)}, a); vC.a *= exp(-pow(uFogD * D * 1.4, 2.)); vQ = vec2(position.x * 2., position.y + .5); gl_Position = a < .003 ? vec4(2., 2., 2., 1.) : projectionMatrix * mv; }`,
      fragmentShader: `varying vec2 vQ; varying vec4 vC; void main(){ float x = exp(-vQ.x * vQ.x * ${soft.toFixed(1)}), y = smoothstep(0., .1, vQ.y) * pow(max(0., 1. - vQ.y), .8); float a = x * y * vC.a; gl_FragColor = vec4(vC.rgb * a, a * .1); }` }));
    m.frustumCulled = false; m.renderOrder = 9; group.add(m); some.push([m.geometry, n]);
  }
  streaks(lite ? 280 : 1000, [26, 15, 26], 0.006, 0.4, 1.9, 0.027, 2.3, 2.2);
  streaks(lite ? 340 : 2200, [96, 34, 96], 0.024, 1.8, 6.5, 0.085, 2.0, 2.2);

  // ---- where each drop lands: a ring flat on the road and a little crown of beads, on the real surface, bends and all
  const splash = new THREE.Mesh(quad(rnd, lite ? 90 : 420), new THREE.ShaderMaterial({ ...lit, uniforms: shared,
    vertexShader: /* glsl */ `
      attribute vec4 aR; ${COMMON} ${LIGHT} uniform vec4 uF[${NF}], uG[${NF}]; uniform float uS; varying vec2 vQ; varying vec4 vC; varying float vT, vK;
      void main(){ float life = .26 + .16 * aR.w, u = uTime / life + aR.z * 17., k = floor(u); vT = fract(u); vK = h11(k * .37 + aR.x * 91.); float r2 = h11(k * .73 + aR.y * 57.), LEN = ${((NF - 1) * STEP).toFixed(1)};
        float al = mod((aR.x + vK) * LEN - uS, LEN); al *= 1.; float fi = min(al / ${STEP.toFixed(1)}, ${(NF - 1.01).toFixed(2)}); int i = int(fi); float f = fract(fi); vec4 a = mix(uF[i], uF[i + 1], f), g = mix(uG[i], uG[i + 1], f);
        float x = mix(-g.y, g.z, r2); vec3 p = a.xyz + vec3(cos(a.w) * x, -sin(g.x) * x + .012, sin(a.w) * x); vec3 v = p - cameraPosition; float D = length(v), s = .055 + .075 * aR.w; vec3 R = normalize(cross(v, vec3(0., 1., 0.)));
        vec3 q = p + R * position.x * s * 2.2 + vec3(0., 1., 0.) * (position.y + .42) * s * 1.7; vQ = position.xy * 2.; float fade = smoothstep(34., 12., D) * (.35 + .65 * smoothstep(2.5, 6., D)) * smoothstep(0., 3., al) * smoothstep(LEN, LEN - 4., al) * uOn * (1. - dry(p));
        vC = vec4(rainLight(p, .5) * .85 + uAmb * .3, fade); gl_Position = fade < .01 ? vec4(2., 2., 2., 1.) : projectionMatrix * viewMatrix * vec4(q, 1.); }`,
    fragmentShader: /* glsl */ `
      varying vec2 vQ; varying vec4 vC; varying float vT, vK; float h(float n){ return fract(sin(n * 91.7) * 4371.3); }
      void main(){ float t = vT, a = 0.; vec2 b = vec2(vQ.x, (vQ.y + .8) * 3.4); float r = .15 + .75 * sqrt(t), l = length(b); a += smoothstep(.16, .0, abs(l - r)) * .35 * (1. - t);
        for (int i = 0; i < 4; i++) { float fi = float(i), n = h(vK * 7. + fi), up = .35 + 1.25 * h(vK * 3. + fi * 5.); vec2 c = vec2((n - .5) * 1.9 * (.35 + t), -.8 + up * 3.6 * t * (1. - t)); a += smoothstep(.13, .02, length((vQ - c) * vec2(1., .7))) * (1. - t * t) * .9; }
        a = min(a, 1.) * vC.a; if (a < .004) discard; gl_FragColor = vec4(vC.rgb * a, a * .25); }` }));
  some.push([splash.geometry, splash.geometry.instanceCount]); splash.frustumCulled = false; splash.renderOrder = 6; group.add(splash);

  // ---- the water off the tyres: a fan lying back from each wheel and a fin standing up in the middle of it
  const NC = lite ? 4 : 15, PER = 4, N = NC * PER, sg = new THREE.InstancedBufferGeometry(), grid = new THREE.PlaneGeometry(1, 1, 3, 9); sg.index = grid.index; sg.setAttribute('position', grid.attributes.position);
  const sA = new Float32Array(N * 4), sB = new Float32Array(N * 4), sC = new Float32Array(N * 4), aA = new THREE.InstancedBufferAttribute(sA, 4).setUsage(THREE.DynamicDrawUsage), aB = new THREE.InstancedBufferAttribute(sB, 4).setUsage(THREE.DynamicDrawUsage), aC = new THREE.InstancedBufferAttribute(sC, 4).setUsage(THREE.DynamicDrawUsage);
  sg.setAttribute('aA', aA); sg.setAttribute('aB', aB); sg.setAttribute('aC', aC);
  const spray = new THREE.Mesh(sg, new THREE.ShaderMaterial({ ...lit, side: THREE.DoubleSide, uniforms: shared,
    vertexShader: /* glsl */ `
      attribute vec4 aA, aB, aC; ${COMMON} ${LIGHT} varying vec2 vQ; varying vec3 vC; varying vec4 vD; // aA place and heading, aB speed 0..1, side offset, fin, strength, aC red, seed, pitch
      void main(){ float t = position.y + .5, u = position.x * 2., k = aB.x, x, y, z = .05 + t * (1.1 + 4.6 * k); float rise = (.16 + .95 * k) * (1. - pow(max(0., 1. - t), 1.7));
        if (aB.z < .5) { x = aB.y + u * (.12 + sqrt(t) * (.3 + .55 * k)) + sign(aB.y) * t * (.1 + .3 * k) + .07 * t * sin(t * 6. - uTime * 11. + aC.y * 3.); y = .04 + rise * (.72 - .5 * u * u * t); } else { x = aB.y + sin(t * 5. + uTime * 9. + aC.y) * .05 * t; y = .03 + (u * .5 + .5) * (rise * 1.35 + .1); }
        float c = cos(aA.w), s = sin(aA.w); vec3 p = aA.xyz + vec3(c * x - s * z, y - z * aC.z, s * x + c * z); vC = rainLight(p + vec3(0., .4, 0.), .6) * .5 + uAmb * .45 + vec3(1., .05, .06) * aC.x * exp(-t * 6.) * .4; vQ = vec2(u, t); vD = vec4(k, aB.w, aC.y, aB.z);
        vec4 mv = viewMatrix * vec4(p, 1.); vD.y *= smoothstep(.6, 2.4, -mv.z); gl_Position = projectionMatrix * mv; }`,
    fragmentShader: /* glsl */ `
      ${COMMON} varying vec2 vQ; varying vec3 vC; varying vec4 vD;
      void main(){ float t = vQ.y, u = vQ.x, ru = uTime * (7. + 9. * vD.x); float n = vn(vec2(u * (2.2 + t * 2.) + vD.z * 7., t * 7. - ru)) * .55 + vn(vec2(u * 6. - vD.z * 3. + t * 2., t * 15. - ru * 1.8)) * .45, fine = vn(vec2(u * 30. + vD.z, t * 44. - ru * 3.));
        float top = vD.w > .5 ? smoothstep(1., -.2, u) : 1. - u * u; float a = smoothstep(.0, .07, t) * pow(max(0., 1. - t), 1.7) * top * (vD.w > .5 ? 1. : 1. - .5 * u * u) * smoothstep(.2, .75, n + .18 * fine) * (.55 + .45 * fine) * vD.y; if (a < .004) discard; gl_FragColor = vec4(vC * a, a * .42); }` }));
  spray.frustumCulled = false; spray.renderOrder = 7; let ns = 0;

  // ---- light, wind and road, once a frame
  const o = {}, sc = shared, fw = new THREE.Vector3(); let on = 0;
  return {
    group, spray, shared,
    /** a phone gets half the drops */
    density(k) { for (const [g, n] of some) g.instanceCount = Math.ceil(n * k); },
    /** the shape of the road round the car. path null = flat ground at p, heading h */
    road(path, s, p, h) {
      for (let i = 0; i < NF; i++) { const a = i * STEP - BACK; if (path) { sample(path, path.closed ? s + a : Math.max(0, Math.min(path.L, s + a)), o); sc.uF.value[i].set(o.x, o.y, o.z, o.h); sc.uG.value[i].set(o.cam, o.wl, o.wr, 0); } else { sc.uF.value[i].set(p.x + Math.sin(h) * a, p.y, p.z - Math.cos(h) * a, h); sc.uG.value[i].set(0, 8, 8, 0); } }
      if (path) sample(path, s, o); else { o.x = p.x; o.z = p.z; o.h = h; } sc.uRoad.value.set(o.x, o.z, Math.sin(o.h), -Math.cos(o.h)); sc.uS.value = path ? s - BACK : 0;
    },
    /** lamps [[x, y, z, strength]...], roof = roofAt() of circuit.js (or null), vel = the lens through the air */
    update(dt, camera, vel, lamps, lampC, neonL, neonR, roof, cut = 0.7) {
      const raining = this.mesh.visible; on += ((raining ? 1 : 0) - on) * (dt ? 1 - Math.exp(-dt * 3) : 1); if (raining && on > 0.99) on = 1; sc.uOn.value = on; group.visible = on > 0.01; U.uRain.value = on;
      for (let i = 0; i < NL; i++) { const p = lamps[i]; if (p) sc.uLm.value[i].set(p[0], p[1], p[2], p[3]); else sc.uLm.value[i].w = 0; } sc.uLmC.value.copy(lampC); sc.uNeL.value.copy(neonL).multiplyScalar(0.55); sc.uNeR.value.copy(neonR).multiplyScalar(0.55);
      sc.uTa.value.set(...(roof?.a || FAR)); sc.uTb.value.set(...(roof?.b || FAR)); if (roof) { sc.uTl.value.set(...roof.line); sc.uTr.value.set(roof.reach, roof.top, roof.bend); } else sc.uTr.value.set(-1e6, 0, 0); sc.uCamV.value.copy(vel); const t = U.uTime.value; sc.uWind.value.set(1.4 + 2.1 * Math.sin(t * 0.21), 0, 1.7 * Math.cos(t * 0.17)); camera.getWorldDirection(fw); fw.y *= 0.3; sc.uFwd.value.copy(fw); sc.uPx.value = (2 * Math.tan((camera.fov * Math.PI) / 360)) / Math.max(300, this.h || 720); sc.uCut.value = cut;
    },
    h: 720,
    mesh: { visible: false }, // is it raining? The layers fade towards the answer
    /** water off one car: place, heading, m/s, half width, metres back to the axle, 0..1 how red its lamps are, 0..1 how much water */
    fan(p, h, V, w, back, red, k, pitch = 0) {
      const v = Math.min(1, Math.max(0, (V - 7) / 62)); if (v <= 0.02 || k <= 0.02) return; const x0 = p.x - Math.sin(h) * back, z0 = p.z + Math.cos(h) * back, y0 = p.y - Math.sin(pitch) * back;
      for (let i = 0; i < PER; i++) { if (ns >= N) return; const j = ns * 4, sd = w < 0.4 ? 0.001 * (i % 2 ? 1 : -1) : (i % 2 ? 1 : -1) * (w - 0.14); sA[j] = x0; sA[j + 1] = y0; sA[j + 2] = z0; sA[j + 3] = h; sB[j] = v; sB[j + 1] = sd; sB[j + 2] = i > 1 ? 1 : 0; sB[j + 3] = k * (0.25 + 0.75 * v) * (w < 0.4 && i % 2 ? 0 : 1); sC[j] = red; sC[j + 1] = i * 1.7 + w * 9; sC[j + 2] = Math.sin(pitch); ns++; }
    },
    end() { sg.instanceCount = ns; spray.visible = ns > 0; if (ns) { fresh(aA, ns); fresh(aB, ns); fresh(aC, ns); } ns = 0; },
  };
}
