// Things that move for a moment: glows, light pools, tyre smoke, sparks, debris, skid marks, rain. All pooled, nothing allocated per frame.
import * as THREE from 'three';
import { U, glowMaterial, poolMaterial, shadeMaterial } from './lib.js';

const M = new THREE.Matrix4(), V = new THREE.Vector3(), C = new THREE.Color(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), E = new THREE.Euler();

/** instanced soft lights, refilled every frame */
export function createGlows(n, { gain = 1, flat = false, shade = false } = {}) {
  const geo = new THREE.PlaneGeometry(1, 1); if (flat) geo.rotateX(-Math.PI / 2);
  const m = new THREE.InstancedMesh(geo, shade ? shadeMaterial() : flat ? poolMaterial({ gain }) : glowMaterial({ gain }), n);
  m.setColorAt(0, C); m.frustumCulled = false; m.count = 0; m.renderOrder = shade ? 1 : flat ? 3 : 8; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.instanceColor.setUsage(THREE.DynamicDrawUsage);
  let k = 0;
  return {
    mesh: m, begin() { k = 0; },
    add(x, y, z, s, col, a = 1, sz = s, h = 0, pitch = 0) { if (k >= n) return; if (flat) M.compose(V.set(x, y, z), Q.setFromEuler(E.set(pitch, -h, 0, 'YXZ')), S.set(s, 1, sz)); else M.makeScale(s, s, s).setPosition(x, y, z); m.setMatrixAt(k, M); C.copy(col).multiplyScalar(a); m.setColorAt(k, C); k++; },
    end() { m.count = k; m.instanceMatrix.needsUpdate = true; m.instanceColor.needsUpdate = true; },
  };
}

export function createSmoke(n) {
  const geo = new THREE.InstancedBufferGeometry(), q = new THREE.PlaneGeometry(1, 1);
  geo.index = q.index; geo.setAttribute('position', q.attributes.position); geo.setAttribute('uv', q.attributes.uv);
  const P = new Float32Array(n * 4), A = new Float32Array(n * 4);
  const pa = new THREE.InstancedBufferAttribute(P, 4).setUsage(THREE.DynamicDrawUsage), aa = new THREE.InstancedBufferAttribute(A, 4).setUsage(THREE.DynamicDrawUsage);
  geo.setAttribute('aP', pa); geo.setAttribute('aA', aa); geo.instanceCount = n;
  const mat = new THREE.ShaderMaterial({
    uniforms: U, transparent: true, depthWrite: false,
    vertexShader: 'attribute vec4 aP; attribute vec4 aA; varying vec2 vUv; varying vec4 vA; varying float vR; void main(){ vUv = uv; vA = aA; vR = aP.x * 3.1; float c = cos(vR), s = sin(vR); vec4 mv = viewMatrix * vec4(aP.xyz, 1.); mv.xy += mat2(c, s, -s, c) * position.xy * aP.w; gl_Position = projectionMatrix * mv; float ln = length(mv.xyz); vec4 nq = projectionMatrix * vec4(mv.xyz * (1. - min(aP.w * 1.2, ln * .6) / ln), 1.); gl_Position.z = nq.z / nq.w * gl_Position.w; if (aA.a <= 0.) gl_Position = vec4(2., 2., 2., 1.); }',
    fragmentShader: `varying vec2 vUv; varying vec4 vA; float h(vec2 p){ return fract(sin(dot(p, vec2(12.9, 78.2))) * 43758.5); } float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h(i), h(i+vec2(1,0)), f.x), mix(h(i+vec2(0,1)), h(i+vec2(1,1)), f.x), f.y); }
      void main(){ float d = length(vUv - .5) * 2.; float a = smoothstep(1., .1, d) * (.45 + .75 * vn(vUv * 4.)); gl_FragColor = vec4(vA.rgb, a * vA.a); }`,
  });
  const mesh = new THREE.Mesh(geo, mat); mesh.frustumCulled = false; mesh.renderOrder = 7;
  const p = Array.from({ length: n }, () => ({ t: 1, life: 1, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, s: 1, g: 1, a: 0, r: 0, gg: 0, b: 0 })); let k = 0;
  return {
    mesh,
    emit(x, y, z, vx, vy, vz, size, grow, a, life, r, g, b) { const o = p[k = (k + 1) % n]; o.t = 0; o.life = life; o.x = x; o.y = y; o.z = z; o.vx = vx; o.vy = vy; o.vz = vz; o.s = size; o.g = grow; o.a = a; o.r = r; o.gg = g; o.b = b; },
    update(dt) {
      let live = false;
      for (let i = 0; i < n; i++) { const o = p[i]; if (o.t >= o.life) { A[i * 4 + 3] = 0; continue; } live = true; o.t += dt; const f = Math.exp(-dt * 1.6); o.vx *= f; o.vz *= f; o.x += o.vx * dt; o.y += o.vy * dt; o.z += o.vz * dt; const u = Math.min(1, o.t / o.life); P[i * 4] = o.x; P[i * 4 + 1] = o.y; P[i * 4 + 2] = o.z; P[i * 4 + 3] = o.s + o.g * Math.sqrt(u); A[i * 4] = o.r; A[i * 4 + 1] = o.gg; A[i * 4 + 2] = o.b; A[i * 4 + 3] = o.a * Math.min(1, u * 10) * (1 - u) ** 1.3; }
      mesh.visible = live; pa.needsUpdate = true; aa.needsUpdate = true;
    },
    clear() { for (const o of p) o.t = o.life; },
  };
}

export function createSparks(n) {
  const geo = new THREE.BufferGeometry(), P = new Float32Array(n * 6), K = new Float32Array(n * 6);
  geo.setAttribute('position', new THREE.BufferAttribute(P, 3).setUsage(THREE.DynamicDrawUsage)); geo.setAttribute('color', new THREE.BufferAttribute(K, 3).setUsage(THREE.DynamicDrawUsage));
  const mesh = new THREE.LineSegments(geo, new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, toneMapped: false })); mesh.frustumCulled = false; mesh.renderOrder = 9;
  const p = Array.from({ length: n }, () => ({ t: 1, life: 1, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, f: 0 })); let k = 0;
  return {
    mesh,
    emit(x, y, z, vx, vy, vz, life, floor) { const o = p[k = (k + 1) % n]; o.t = 0; o.life = life; o.x = x; o.y = y; o.z = z; o.vx = vx; o.vy = vy; o.vz = vz; o.f = floor; },
    update(dt) {
      let live = false;
      for (let i = 0; i < n; i++) { const o = p[i], j = i * 6; if (o.t >= o.life) { for (let q = 0; q < 6; q++) K[j + q] = 0; continue; } live = true; o.t += dt; o.vy -= 14 * dt; o.x += o.vx * dt; o.y += o.vy * dt; o.z += o.vz * dt; if (o.y < o.f) { o.y = o.f; o.vy *= -0.4; } const a = 3 * (1 - o.t / o.life); P[j] = o.x; P[j + 1] = o.y; P[j + 2] = o.z; P[j + 3] = o.x - o.vx * 0.022; P[j + 4] = o.y - o.vy * 0.022; P[j + 5] = o.z - o.vz * 0.022; K[j] = a; K[j + 1] = a * 0.62; K[j + 2] = a * 0.24; K[j + 3] = a * 0.4; K[j + 4] = a * 0.12; K[j + 5] = 0; }
      mesh.visible = live; geo.attributes.position.needsUpdate = true; geo.attributes.color.needsUpdate = true;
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
      if (L && Math.hypot(L[0] - x, L[2] - z) < 6) { const j = k * 12; P.set([L[0] - L[3], L[1], L[2] - L[4], L[0] + L[3], L[1], L[2] + L[4], x - px, y, z - pz, x + px, y, z + pz], j); A[k * 4] = A[k * 4 + 1] = L[5]; A[k * 4 + 2] = A[k * 4 + 3] = a; k = (k + 1) % n; geo.attributes.position.needsUpdate = true; geo.attributes.aA.needsUpdate = true; }
      last[w] = [x, y, z, px, pz, a];
    },
    clear() { A.fill(0); last[0] = last[1] = null; geo.attributes.aA.needsUpdate = true; },
  };
}

export function createRain(n = 700) {
  const geo = new THREE.BufferGeometry(), P = new Float32Array(n * 6), E2 = new Float32Array(n * 2);
  for (let i = 0; i < n; i++) { const x = Math.random(), y = Math.random(), z = Math.random(); P.set([x, y, z, x, y, z], i * 6); E2[i * 2 + 1] = 1; }
  geo.setAttribute('position', new THREE.BufferAttribute(P, 3)); geo.setAttribute('aE', new THREE.BufferAttribute(E2, 1));
  const mat = new THREE.ShaderMaterial({ uniforms: { uTime: U.uTime, uVel: { value: new THREE.Vector3() } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: 'attribute float aE; uniform float uTime; uniform vec3 uVel; varying float vA; void main(){ vec3 B = vec3(26., 14., 26.); vec3 w = position * B; w.y -= uTime * 19.; w = cameraPosition - B * .5 + mod(w - cameraPosition, B); vec3 v = vec3(0., -19., 0.) - uVel; w += v * aE * .022; vA = 1. - aE * .8; gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.); }',
    fragmentShader: 'varying float vA; void main(){ gl_FragColor = vec4(vec3(.42, .5, .62) * vA * .42, 1.); }' });
  const mesh = new THREE.LineSegments(geo, mat); mesh.frustumCulled = false; mesh.visible = false; mesh.renderOrder = 9;
  return { mesh, vel: mat.uniforms.uVel.value };
}
