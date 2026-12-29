// Things that move for a moment: glows, light pools, tyre smoke, sparks, skid marks (rain has its own file). All pooled, nothing allocated per frame.
import * as THREE from 'three';
import { U, glowMaterial, poolMaterial, shadeMaterial } from './lib.js';
import { woven } from './woven.js';

const PI = Math.PI, M = new THREE.Matrix4(), V = new THREE.Vector3(), C = new THREE.Color(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), E = new THREE.Euler();

/** the road as a plane, at the place something breaks (o = a track sample): what falls remembers it, lands on it and lies on it */
export const ground = { x: 0, y: 0, z: 0, gx: 0, gz: 0, set(o) { const c = Math.cos(o.h), s = Math.sin(o.h), k = Math.tan(o.cam || 0), g = o.g || 0; this.x = o.x; this.y = o.y; this.z = o.z; this.gx = g * s - k * c; this.gz = -g * c - k * s; } };
/** of an array that is written afresh for every picture, only the part in use goes to the card */
export const fresh = (a, n) => { a.clearUpdateRanges(); a.addUpdateRange(0, n * a.itemSize); a.needsUpdate = true; };
const drop = (o) => { const G = ground; o.fx = o.x; o.fz = o.z; o.f = G.y + (o.x - G.x) * G.gx + (o.z - G.z) * G.gz; o.gx = G.gx; o.gz = G.gz; }, floorOf = (o) => o.f + (o.x - o.fx) * o.gx + (o.z - o.fz) * o.gz;

/** instanced soft lights, refilled every frame */
export function createGlows(n, { gain = 1, flat = false, shade = false } = {}) {
  const geo = new THREE.PlaneGeometry(1, 1); if (flat) geo.rotateX(-Math.PI / 2);
  const m = new THREE.InstancedMesh(geo, shade ? shadeMaterial() : flat ? poolMaterial({ gain }) : glowMaterial({ gain }), n);
  m.setColorAt(0, C); m.frustumCulled = false; m.count = 0; m.renderOrder = shade ? 4 : flat ? 3 : 8; /* the shade under a car lies over the pools of light: the glow under a sill shines out beside the car, and under it is dark, or the car would float on it */ m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.instanceColor.setUsage(THREE.DynamicDrawUsage);
  let k = 0;
  return {
    mesh: m, begin() { k = 0; },
    add(x, y, z, s, col, a = 1, sz = s, h = 0, pitch = 0, roll = 0) { if (k >= n) return; if (flat) M.compose(V.set(x, y, z), Q.setFromEuler(E.set(pitch, -h, roll, 'YXZ')), S.set(s, 1, sz)); else M.makeScale(s, s, s).setPosition(x, y, z); m.setMatrixAt(k, M); C.copy(col).multiplyScalar(a); m.setColorAt(k, C); k++; },
    end() { m.count = k; m.visible = k > 0; if (k) { fresh(m.instanceMatrix, k); fresh(m.instanceColor, k); } },
  };
}

export function createSmoke(n) {
  const geo = new THREE.InstancedBufferGeometry(), q = new THREE.PlaneGeometry(1, 1);
  geo.index = q.index; geo.setAttribute('position', q.attributes.position); geo.setAttribute('uv', q.attributes.uv);
  const L = woven(geo, ['aP', 'aA', 'aT'], n), P = L.data; geo.instanceCount = n;
  const thin = { value: 1 }, mat = new THREE.ShaderMaterial({
    uniforms: { ...U, uThin: thin }, transparent: true, depthWrite: false,
    vertexShader: `attribute vec4 aP; attribute vec4 aA; attribute vec4 aT; varying vec2 vUv; varying vec4 vA; varying vec3 vT; void main(){ vUv = uv; vA = aA; vT = vec3(aT.w, 0., 0.);
      if (aT.w > .5) { float a = aT.x, b = aT.y, e = aT.z, near = smoothstep(1.2, 5., distance(cameraPosition, aP.xyz)); /* none of it ever fills the picture */ vec3 X = vec3(cos(a) * cos(b), sin(b), sin(a) * cos(b)), Z = normalize(vec3(-sin(a), 0., cos(a))); vec3 Y = Z * cos(e) + cross(Z, X) * sin(e), N = normalize(cross(X, Y)), w = aP.xyz + (X * position.x + Y * position.y * (aT.w > 1.5 ? .8 : .5)) * aP.w * near; vec3 e3 = normalize(cameraPosition - w); vT.y = abs(dot(N, vec3(.36, .8, .48))); vT.z = pow(abs(dot(N, normalize(e3 + vec3(.3, .9, .3)))), 26.); gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.); if (aA.a <= 0.) gl_Position = vec4(2., 2., 2., 1.); return; }
      vT.yz = aT.xy * 4.3; float vR = aT.z; float c = cos(vR), s = sin(vR); vec4 mv = viewMatrix * vec4(aP.xyz, 1.); mv.xy += mat2(c, s, -s, c) * position.xy * aP.w; gl_Position = projectionMatrix * mv; float ln = length(mv.xyz); vA.a *= smoothstep(.5, 3.2, ln); /* what you drive through does not veil the lens */ vec4 nq = projectionMatrix * vec4(mv.xyz * (1. - min(aP.w * 1.2, ln * .6) / ln), 1.); gl_Position.z = nq.z / nq.w * gl_Position.w; if (aA.a <= 0.) gl_Position = vec4(2., 2., 2., 1.); }`,
    fragmentShader: `uniform float uThin; varying vec2 vUv; varying vec4 vA; varying vec3 vT; float h(vec2 p){ return fract(sin(dot(p, vec2(12.9, 78.2))) * 43758.5); } float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h(i), h(i+vec2(1,0)), f.x), mix(h(i+vec2(0,1)), h(i+vec2(1,1)), f.x), f.y); }
      void main(){ if (vT.x > .5) { vec2 q = vUv - .5; float k = fract(vT.x * 7.31); if (dot(q, vec2(.8, .6 - k)) > .3 || dot(q, vec2(-.9, .5 * k + .2)) > .34 || dot(q, vec2(k - .3, -1.)) > .36 - .2 * k) discard; // a torn corner, not a card
        gl_FragColor = vT.x > 1.5 ? vec4(vA.rgb * (.25 + .6 * vT.y) + vec3(.9, 1., 1.05) * vT.z * 2.2, vA.a * (.55 + .45 * vT.z)) : vec4(vA.rgb * (.1 + .75 * vT.y) + vT.z * .5, vA.a); return; }
      float d = length(vUv - .5) * 2., n = vn(vUv * 3.2 + vT.yz) * .62 + vn(vUv * 7.9 - vT.zy) * .38, a = smoothstep(1., .0, d + (n - .5) * .75) * smoothstep(1., .72, d); gl_FragColor = vec4(vA.rgb * (.8 + .4 * n), a * a * (3. - 2. * a) * vA.a * uThin); }`,
  });
  const mesh = new THREE.Mesh(geo, mat); mesh.frustumCulled = false; mesh.renderOrder = 7;
  const p = Array.from({ length: n }, () => ({ t: 1, life: 1, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, s: 1, g: 1, a: 0, r: 0, gg: 0, b: 0, k: 0, u: 0, v: 0, w: 0, wu: 0, wv: 0, ww: 0, f: 0, fx: 0, fz: 0, gx: 0, gz: 0 })); let k = 0;
  return {
    mesh, thin, // thin: how much of it this picture shows
    carry(f) { p.forEach(f); }, // to another map (world.js, prepare)
    emit(x, y, z, vx, vy, vz, size, grow, a, life, r, g, b) { const o = p[k = (k + 1) % n]; o.t = 0; o.life = life; o.x = x; o.y = y; o.z = z; o.vx = vx; o.vy = vy; o.vz = vz; o.s = size; o.g = grow; o.a = a; o.r = r; o.gg = g; o.b = b; o.k = 0; o.u = Math.random() * 9; o.v = Math.random() * 9; o.w = Math.random() * 6; o.ww = (Math.random() - 0.5) * 0.9; },
    /** a torn piece of panel (kind 1) or a splinter of glass (kind 2): it tumbles, bounces, skids a little and lies there for a while. Same pool, same draw as the smoke */
    shard(kind, x, y, z, vx, vy, vz, size, life, r, g, b) { this.emit(x, y, z, vx, vy, vz, size, 0, 1, life, r, g, b); const o = p[k], q = () => Math.random() - 0.5; drop(o); o.k = kind + Math.random() * 0.45; o.u = q() * 6; o.v = q() * 3; o.w = q() * 6; o.wu = q() * 16; o.wv = q() * 22; o.ww = q() * 22; },
    update(dt) {
      let i = 0; // the living ones close together, in their order
      for (let q = 0; q < n; q++) { const o = p[q]; if (o.t >= o.life) continue; o.t += dt; const j = i++ * 12; P[j + 11] = o.k;
        if (o.k) { const G = floorOf(o) + 0.025; o.vy -= 9.8 * dt; o.x += o.vx * dt; o.y += o.vy * dt; o.z += o.vz * dt; o.u += o.wu * dt; o.v += o.wv * dt; o.w += o.ww * dt;
          if (o.y < G) { o.y = G; const up = o.vy < -1.2; o.vy *= up ? -0.32 : 0; const f = up ? 0.72 : Math.exp(-dt * 5); o.vx *= f; o.vz *= f; o.wu *= f; o.wv *= up ? -0.5 : 0; o.ww *= up ? 0.5 : 0; if (!up) { const q = Math.exp(-dt * 18); o.v *= q; o.w = Math.round(o.w / PI) * PI + (o.w - Math.round(o.w / PI) * PI) * q; } }
          P[j] = o.x; P[j + 1] = o.y; P[j + 2] = o.z; P[j + 3] = o.s; P[j + 8] = o.u; P[j + 9] = o.v; P[j + 10] = o.w; P[j + 4] = o.r; P[j + 5] = o.gg; P[j + 6] = o.b; P[j + 7] = Math.min(1, (o.life - o.t) * 2); continue; }
        o.w += o.ww * dt; P[j + 8] = o.u; P[j + 9] = o.v; P[j + 10] = o.w; const f = Math.exp(-dt * 1.6); o.vx *= f; o.vz *= f; o.x += o.vx * dt; o.y += o.vy * dt; o.z += o.vz * dt; const u = Math.min(1, o.t / o.life); P[j] = o.x; P[j + 1] = o.y; P[j + 2] = o.z; P[j + 3] = o.s + o.g * Math.sqrt(u); P[j + 4] = o.r; P[j + 5] = o.gg; P[j + 6] = o.b; P[j + 7] = o.a * Math.min(1, u * 10) * (1 - u) ** 1.3; }
      mesh.visible = i > 0; geo.instanceCount = i; if (i) L.send(i);
    },
    clear() { for (const o of p) o.t = o.life; },
  };
}

/** a band of light that stays standing where somebody drove, and fades within `life` seconds. One draw, 70 cross sections of four points each (lower and upper end of two lights), no memory taken after the start */
export function createRibbon(n = 70, life = 1.7) {
  const P = new Float32Array(n * 12), A = new Float32Array(n * 4), F = new Float32Array(n * 4), I = [], at = { P: new THREE.BufferAttribute(P, 3), A: new THREE.BufferAttribute(A, 1), F: new THREE.BufferAttribute(F, 1) }, geo = new THREE.BufferGeometry(); geo.setAttribute('position', at.P); geo.setAttribute('aAge', at.A); geo.setAttribute('aAcross', at.F);
  for (let i = 0; i < n; i++) for (let k = 0; k < 4; k++) { F[i * 4 + k] = k; if (i < n - 1 && k < 3) { const a = i * 4 + k; I.push(a, a + 4, a + 5, a, a + 5, a + 1); } } geo.setIndex(I); for (const a of [at.P, at.A]) a.setUsage(THREE.DynamicDrawUsage); geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e6);
  const mat = new THREE.ShaderMaterial({ uniforms: { uLine: { value: new THREE.Color() } }, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
    vertexShader: 'attribute float aAge; attribute float aAcross; varying float vA, vK, vN; void main(){ vA = aAge; vK = aAcross; vec4 q = modelViewMatrix * vec4(position, 1.); vN = -q.z; gl_Position = projectionMatrix * q; }',
    fragmentShader: `uniform vec3 uLine; varying float vA, vK, vN; void main(){ float age = clamp(vA, 0., 1.), left = (1. - age) * (1. - age), e = min(vK, 3. - vK), top = smoothstep(.12, .0, abs(e - 1.)), foot = smoothstep(.1, .0, e), wall = step(e, 1.) * mix(.05, .2, e); // the upper edge is the brightest, a thin one runs along the road, the walls are only a breath
      float k = (top * 1.5 + foot * .5 + wall + .05) * left; gl_FragColor = vec4((uLine + vec3(.35) * top * left) * k * smoothstep(1.2, 6., vN), 1.); }` }), mesh = new THREE.Mesh(geo, mat); mesh.frustumCulled = false; mesh.renderOrder = 8; mesh.visible = false;
  const v = new THREE.Vector3(), row = []; let since = 0; for (let i = 0; i < n; i++) row.push({ t: 9, p: new Float32Array(12) }); // row[0] is where he is now
  return { mesh, update(M, ends, col, dt) {
    for (const r of row) r.t += dt / life; mat.uniforms.uLine.value.copy(col);
    if (M) { let r = row[0]; const [x, y0, y1, z] = ends, fill = () => { [[-x, y0], [-x, y1], [x, y1], [x, y0]].forEach(([a, b], k) => { v.set(a, b, z).applyMatrix4(M); r.p[k * 3] = v.x; r.p[k * 3 + 1] = v.y; r.p[k * 3 + 2] = v.z; }); r.t = 0; }; v.set(-x, y0, z).applyMatrix4(M); if (row[1].t < 1 && Math.hypot(v.x - row[1].p[0], v.z - row[1].p[2]) > 30) for (const q of row) q.t = 9; // he was put somewhere else
      if ((since += dt) >= life / (n - 4)) { since = 0; row.unshift(r = row.pop()); } fill(); }
    let c = 0; for (const r of row) { if (r.t >= 1) break; P.set(r.p, c * 12); A.fill(r.t, c * 4, c * 4 + 4); c++; } mesh.visible = c > 1; geo.setDrawRange(0, Math.max(0, c - 1) * 18); if (c) { fresh(at.P, c * 4); fresh(at.A, c * 4); } } };
}

/** the flames out of the pipes. Each is two cards in one draw: a jet laid along the pipe and turned to the lens, and a round one in the mouth of it for whoever looks straight in, as the
 *  chase view does. The heart is several times brighter than white, so it is the one thing on a car that blooms; round it blue, and orange where it tears off.
 *  add(root xyz, direction xyz, length, width, how blue: 1 nitrous .. 0 unburnt fuel at a gear change, how strong) */
export function createFlames(n) {
  const geo = new THREE.InstancedBufferGeometry(), P = new Float32Array(n * 8), D = new Float32Array(n * 8), q = [], I = []; for (const k of [0, 1]) { const b = k * 4; for (const [x, y] of [[0, -1], [1, -1], [0, 1], [1, 1]]) q.push(x, y, k); I.push(b, b + 1, b + 2, b + 2, b + 1, b + 3); }
  geo.setAttribute('position', new THREE.Float32BufferAttribute(q, 3)); geo.setIndex(I); const L = [P, D].map((a, i) => { const t = new THREE.InstancedInterleavedBuffer(a, 8, 1).setUsage(THREE.DynamicDrawUsage); geo.setAttribute(i ? 'aD' : 'aP', new THREE.InterleavedBufferAttribute(t, 4, 0)); geo.setAttribute(i ? 'aC' : 'aS', new THREE.InterleavedBufferAttribute(t, 4, 4)); return t; });
  geo.instanceCount = 0; let k = 0;
  const mesh = new THREE.Mesh(geo, new THREE.ShaderMaterial({ uniforms: { uTime: U.uTime }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    vertexShader: `attribute vec4 aP, aD, aS, aC; varying vec3 vQ; varying vec4 vF; void main(){ // aP: the mouth of the pipe, length. aD: which way it blows, width. aS: how blue, how strong, a number of its own
      vec3 d = aD.xyz, e = cameraPosition - aP.xyz; float l = length(e); e /= max(l, .01); float along = abs(dot(d, e)); vec3 w; vQ = vec3(position.x, position.y, position.z); vF = vec4(aS.xyz, 0.);
      if (position.z < .5) { vec3 s = cross(d, e); s /= max(length(s), .02); w = aP.xyz + d * (position.x * aP.w - .02) + s * position.y * aD.w; vF.w = smoothstep(.999, .9, along); }
      else { vec3 s = normalize(cross(e, vec3(0., 1., .001))), u = cross(s, e); w = aP.xyz + d * .05 + (s * (position.x * 2. - 1.) + u * position.y) * aD.w * 1.5; vF.w = smoothstep(.2, .9, dot(d, e)); }
      vF.w *= smoothstep(.4, 1.6, l); gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.); }`,
    fragmentShader: `uniform float uTime; varying vec3 vQ; varying vec4 vF; float h(vec2 p){ return fract(sin(dot(p, vec2(12.9, 78.2))) * 43758.5); } float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h(i), h(i+vec2(1,0)), f.x), mix(h(i+vec2(0,1)), h(i+vec2(1,1)), f.x), f.y); }
      void main(){ vec3 c; float blue = vF.x, seed = vF.z * 17.; if (vF.w <= 0.) discard;
        if (vQ.z < .5) { float u = vQ.x, t = uTime * 21. + seed, n = vn(vec2(u * 5. - t, vQ.y * 2.2 + seed)) - .5, n2 = vn(vec2(u * 13. - t * 1.7, vQ.y * 5. - seed)) - .5;
          float y = abs(vQ.y + (n * .4 + n2 * .22) * u), r = mix(.45, .66, smoothstep(0., .14, u)) * sqrt(max(0., 1. - u * u)) * (1. - .45 * u) * (1. + .5 * n) + .02, q = y / r; // it swells out of the pipe and runs to a point that never holds still
          float body = max(0., 1. - q * q), core = max(0., 1. - sq2(q / .52)) * smoothstep(.8, .15, u), ring = .55 + .45 * cos(u * 34. - 1.2) * smoothstep(.75, .1, u); // knots of light one behind the other, as in every fast jet
          vec3 tail = mix(vec3(1.3, .42, .07), mix(vec3(.12, .42, 1.6), vec3(.5, .2, 1.2), u * u), blue); c = tail * body * (1.6 + n2 * 1.8) * smoothstep(1., .35, u) + mix(vec3(1., .74, .4), vec3(.86, .94, 1.), blue) * core * core * ring * 7.5; }
        else { float d = length(vec2(vQ.x * 2. - 1., vQ.y)), n = vn(vQ.xy * 4. + uTime * 13. + seed); float a = max(0., 1. - d); c = mix(vec3(1., .78, .46), vec3(.88, .95, 1.), blue) * smoothstep(.34, .12, d + n * .08) * 6. + mix(vec3(1., .36, .06), vec3(.14, .42, 1.3), blue) * a * a * (1. + n); }
        gl_FragColor = vec4(c * vF.y * vF.w, 1.); }`.replace('float h(vec2 p)', 'float sq2(float a){ return a * a; } float h(vec2 p)') }));
  mesh.frustumCulled = false; mesh.renderOrder = 8; mesh.visible = false;
  return { mesh, begin() { k = 0; },
    add(x, y, z, dx, dy, dz, len, wide, blue, a, seed) { if (k >= n) return; const i = k++ * 8; P[i] = x; P[i + 1] = y; P[i + 2] = z; P[i + 3] = len; P[i + 4] = blue; P[i + 5] = a; P[i + 6] = seed; D[i] = dx; D[i + 1] = dy; D[i + 2] = dz; D[i + 3] = wide; },
    end() { mesh.visible = k > 0; geo.instanceCount = k; if (k) for (const t of L) { t.clearUpdateRanges(); t.addUpdateRange(0, k * 8); t.needsUpdate = true; } } };
}

/** sparks: each a streak with some width to it, white hot in front and red behind, all of them one draw */
export function createSparks(n) {
  const geo = new THREE.InstancedBufferGeometry(), q = new THREE.PlaneGeometry(1, 1).translate(0.5, 0, 0), P = new Float32Array(n * 4), T = new Float32Array(n * 3);
  geo.index = q.index; geo.setAttribute('position', q.attributes.position); const pa = new THREE.InstancedBufferAttribute(P, 4).setUsage(THREE.DynamicDrawUsage), ta = new THREE.InstancedBufferAttribute(T, 3).setUsage(THREE.DynamicDrawUsage); geo.setAttribute('aP', pa); geo.setAttribute('aT', ta); geo.instanceCount = 0;
  const mesh = new THREE.Mesh(geo, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false,
    vertexShader: `attribute vec4 aP; attribute vec3 aT; varying vec2 vUv; varying float vH; void main(){ vUv = vec2(position.x, position.y * 2.); vH = aP.w; mat4 M = projectionMatrix * viewMatrix; vec4 a = M * vec4(aT, 1.), b = M * vec4(aP.xyz, 1.); if (a.w < .15 || b.w < .15) { gl_Position = vec4(2., 2., 2., 1.); return; }
      float asp = projectionMatrix[1][1] / projectionMatrix[0][0]; vec2 d = (b.xy / b.w - a.xy / a.w) * vec2(asp, 1.); float l = length(d); d = l > 1e-5 ? d / l : vec2(1., 0.); vec4 c = mix(a, b, position.x); float w = clamp(.0034 * projectionMatrix[1][1] / c.w, .0015, .0036) * (.4 + .6 * position.x); vH *= smoothstep(.9, 3.2, c.w); /* a hair of light, never a rod, and none of them in your eye */
      c.xy += (vec2(-d.y, d.x) * position.y * w * 2. + d * (position.x - .5) * w) / vec2(asp, 1.) * c.w; gl_Position = c; }`,
    fragmentShader: 'varying vec2 vUv; varying float vH; void main(){ float c = 1. - vUv.y * vUv.y, u = vUv.x; vec3 k = mix(vec3(1., .16, .02), mix(vec3(1., .5, .12), vec3(1., .86, .6), smoothstep(.55, 1., u * vH)), smoothstep(0., .6, u * vH)); gl_FragColor = vec4(k * (max(0., c) * clamp(u, 0., 1.) * vH * 9.), 1.); }' }));
  mesh.frustumCulled = false; mesh.renderOrder = 9;
  const p = Array.from({ length: n }, () => ({ t: 1, life: 1, l: 1, h: 1, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, f: 0, fx: 0, fz: 0, gx: 0, gz: 0 })); let k = 0;
  return {
    mesh,
    carry(f) { p.forEach(f); },
    emit(x, y, z, vx, vy, vz, life, floor) { const o = p[k = (k + 1) % n]; o.t = 0; o.life = life; o.l = 0.35 + 0.65 * Math.random(); o.h = 0.35 + 0.65 * Math.random(); o.x = x; o.y = y; o.z = z; o.vx = vx; o.vy = vy; o.vz = vz; drop(o); if (floor != null) { o.f = floor; o.gx = o.gz = 0; } },
    update(dt) {
      let m = 0;
      for (let i = 0; i < n; i++) { const o = p[i]; if (o.t >= o.life) continue; o.t += dt; if (o.t >= o.life) continue; const a = Math.exp(-dt * 0.9); o.vx *= a; o.vz *= a; o.vy -= 14 * dt; o.x += o.vx * dt; o.y += o.vy * dt; o.z += o.vz * dt; const G = floorOf(o); if (o.y < G) { o.y = G; o.vy *= -0.4; o.vx *= 0.85; o.vz *= 0.85; }
        const b = Math.min(0.05 * o.l, o.t + 0.006), j = m * 4, q = m * 3; P[j] = o.x; P[j + 1] = o.y; P[j + 2] = o.z; P[j + 3] = (1 - o.t / o.life) * o.h; T[q] = o.x - o.vx * b; T[q + 1] = o.y - o.vy * b; T[q + 2] = o.z - o.vz * b; m++; }
      mesh.visible = m > 0; geo.instanceCount = m; if (m) { fresh(pa, m); fresh(ta, m); }
    },
  };
}

/** rubber on the road: a ring of quads, oldest overwritten */
export function createSkids(n) {
  const geo = new THREE.BufferGeometry(), P = new Float32Array(n * 12), A = new Float32Array(n * 4), I = [];
  for (let i = 0; i < n; i++) I.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4 + 2, i * 4 + 1, i * 4 + 3);
  geo.setAttribute('position', new THREE.BufferAttribute(P, 3).setUsage(THREE.DynamicDrawUsage)); geo.setAttribute('aA', new THREE.BufferAttribute(A, 1).setUsage(THREE.DynamicDrawUsage)); geo.setIndex(I);
  const mesh = new THREE.Mesh(geo, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, vertexShader: 'attribute float aA; varying float vA; void main(){ vA = aA; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }', fragmentShader: 'varying float vA; void main(){ gl_FragColor = vec4(.003, .003, .004, vA); }' }));
  mesh.frustumCulled = false; mesh.renderOrder = 2; let k = 0; const last = [null, null];
  return {
    mesh,
    lay(w, x, y, z, px, pz, a) { // wheel, position, half-width direction, darkness
      const L = last[w];
      if (a <= 0.02) { last[w] = null; return; }
      if (L && Math.hypot(L[0] - x, L[2] - z) < 0.35) return;
      if (L && Math.hypot(L[0] - x, L[2] - z) < 6) { const j = k * 12; P.set([L[0] - L[3], L[1], L[2] - L[4], L[0] + L[3], L[1], L[2] + L[4], x - px, y, z - pz, x + px, y, z + pz], j); A[k * 4] = A[k * 4 + 1] = L[5]; A[k * 4 + 2] = A[k * 4 + 3] = a; const { position: a1, aA: a2 } = geo.attributes; a1.addUpdateRange(j, 12); a2.addUpdateRange(k * 4, 4); a1.needsUpdate = a2.needsUpdate = true; k = (k + 1) % n; }
      last[w] = [x, y, z, px, pz, a];
    },
    clear() { A.fill(0); for (const w in last) last[w] = null; fresh(geo.attributes.aA, n * 4); },
  };
}
