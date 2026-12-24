// ITO effects: the grapple line (a bright ribbon with a whip), anchor and zip reticles, checkpoint rings and beacon,
// paper cranes, onomatopoeia stickers, speed streaks, the blob shadow.
import * as THREE from 'three';
import { flatMaterial, additive, overlay, shared, GLSL_COMMON, hex } from './materials.js';
import { stickerTexture } from './textures.js';
import { propBuilder } from './build.js';
import { propMaterial } from './materials.js';

export function createFx(scene, sim, opts = {}) {
  const disposables = [];
  const keep = (o) => { disposables.push(o); return o; };
  const group = new THREE.Group();
  scene.add(group);
  const reduced = !!opts.reduced;

  // ---------- grapple line: camera-facing ribbon, N segments, updated per frame ----------
  const N = 24;
  const lPos = new Float32Array(N * 2 * 3), lUv = new Float32Array(N * 2 * 2);
  const lIdx = [];
  for (let k = 0; k < N - 1; k++) { const a = k * 2; lIdx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  for (let k = 0; k < N; k++) { lUv[k * 4] = k / (N - 1); lUv[k * 4 + 1] = 0; lUv[k * 4 + 2] = k / (N - 1); lUv[k * 4 + 3] = 1; }
  const lGeo = keep(new THREE.BufferGeometry());
  lGeo.setAttribute('position', new THREE.BufferAttribute(lPos, 3));
  lGeo.setAttribute('uv', new THREE.BufferAttribute(lUv, 2));
  lGeo.setIndex(lIdx);
  const lMat = keep(new THREE.ShaderMaterial({
    uniforms: { ...shared, uA: { value: 1 }, uCue: { value: 0 } },
    side: THREE.DoubleSide,
    vertexShader: /* glsl */ `varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0); }`,
    fragmentShader: /* glsl */ `
      uniform float uA; uniform float uCue; varying vec2 vUv;
      void main() {
        float core = 1.0 - smoothstep(0.18, 0.42, abs(vUv.y - 0.5));
        // in the perfect-release window the line burns yellow: let go now
        vec3 edge = mix(vec3(0.93, 0.16, 0.26), vec3(1.0, 0.8, 0.1), uCue);
        vec3 c = mix(edge, mix(vec3(1.0, 0.5, 0.5), vec3(1.0), uCue), core);
        gl_FragColor = vec4(c, 251.0 / 255.0);
      }`,
  }));
  const line = new THREE.Mesh(lGeo, lMat);
  line.frustumCulled = false; line.visible = false;
  group.add(line);
  const lineState = { t: 0, on: false, ax: 0, ay: 0, az: 0, fade: 0, hx: 0, hy: 0, hz: 0, zip: false };
  const camRight = new THREE.Vector3(), tmp = new THREE.Vector3(), hand = new THREE.Vector3(), dir = new THREE.Vector3(), perp = new THREE.Vector3(), view = new THREE.Vector3();

  function updateLine(camera, handPos, dt) {
    const on = lineState.on;
    if (!on && lineState.fade <= 0) { line.visible = false; return; }
    line.visible = true;
    lineState.t += dt;
    if (!on) lineState.fade -= dt * 7;
    const ax = lineState.ax, ay = lineState.ay, az = lineState.az;
    hand.copy(handPos);
    dir.set(ax - hand.x, ay - hand.y, az - hand.z);
    const len = dir.length();
    dir.multiplyScalar(1 / Math.max(len, 1e-4));
    // whip: the tip flies out in ~0.12 s with a wave that dies away
    const ext = Math.min(1, lineState.t / 0.12);
    const tipLen = len * (on ? 1 - Math.pow(1 - ext, 3) : Math.max(0, lineState.fade));
    const waveAmp = (on ? Math.max(0, 1 - lineState.t / 0.35) : 0.6) * Math.min(2.2, len * 0.05);
    view.copy(camera.position).sub(hand).normalize();
    perp.crossVectors(dir, view).normalize();
    const w0 = 0.034 + len * 0.0004;
    for (let k = 0; k < N; k++) {
      const u = k / (N - 1);
      const s = u * tipLen;
      const wave = Math.sin(u * 9 - lineState.t * 40) * waveAmp * Math.sin(u * Math.PI);
      // a little sag while it flies out
      const sag = (1 - ext) * Math.sin(u * Math.PI) * len * 0.08;
      tmp.copy(hand).addScaledVector(dir, s).addScaledVector(perp, wave);
      tmp.y -= sag;
      const dist = tmp.distanceTo(camera.position);
      const w = Math.max(w0, dist * 0.0019) * (1.0 - 0.3 * u);
      lPos[k * 6] = tmp.x - perp.x * w; lPos[k * 6 + 1] = tmp.y - perp.y * w; lPos[k * 6 + 2] = tmp.z - perp.z * w;
      lPos[k * 6 + 3] = tmp.x + perp.x * w; lPos[k * 6 + 4] = tmp.y + perp.y * w; lPos[k * 6 + 5] = tmp.z + perp.z * w;
    }
    lGeo.attributes.position.needsUpdate = true;
    void camRight;
  }

  // ---------- reticles: anchor (cyan ring) and zip perch (yellow diamond), constant screen size ----------
  const retTex = keep(makeReticleTex());
  const mkSprite = (map, color, size) => {
    const m = keep(new THREE.SpriteMaterial({ map, color, sizeAttenuation: false, depthTest: false, depthWrite: false, transparent: true }));
    m.blending = THREE.CustomBlending; m.blendSrc = THREE.SrcAlphaFactor; m.blendDst = THREE.OneMinusSrcAlphaFactor; m.blendSrcAlpha = THREE.ZeroFactor; m.blendDstAlpha = THREE.OneFactor;
    const s = new THREE.Sprite(m); s.scale.set(size, size, 1); s.renderOrder = 10; s.visible = false; group.add(s); return s;
  };
  const anchorRet = mkSprite(retTex.ring, 0xffffff, 0.045);
  const zipRet = mkSprite(retTex.diamond, 0xffffff, 0.05);

  // ---------- the route: a red thread through the city, tied in a bow at every knot, a light where someone waits ----------
  const TN = 96, tPos = new Float32Array(TN * 6), tU = new Float32Array(TN * 4), tIdx = [];
  for (let k = 0; k < TN - 1; k++) { const a = k * 2; tIdx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  const tGeo = keep(new THREE.BufferGeometry()); tGeo.setAttribute('position', new THREE.BufferAttribute(tPos, 3)); tGeo.setAttribute('aU', new THREE.BufferAttribute(tU, 2)); tGeo.setIndex(tIdx);
  const thread = new THREE.Mesh(tGeo, keep(new THREE.ShaderMaterial({ uniforms: { ...shared }, side: THREE.DoubleSide, ...overlay({ side: THREE.DoubleSide }),
    vertexShader: 'attribute vec2 aU; varying vec2 vU; void main() { vU = aU; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0); }',
    fragmentShader: /* glsl */ `uniform float uTime; varying vec2 vU; void main() { float e = abs(vU.y - 0.5) * 2.0; float run = smoothstep(0.8, 1.0, sin(vU.x * 0.22 - uTime * 7.0)); vec3 c = mix(vec3(1.0, 0.2, 0.3), vec3(1.0, 0.86, 0.6), run * 0.8); c = mix(c, vec3(0.3, 0.03, 0.14), smoothstep(0.84, 0.95, e)); gl_FragColor = vec4(c, (1.0 - smoothstep(0.9, 1.0, e)) * smoothstep(5.0, 22.0, vU.x) * 0.92); }` })));
  thread.frustumCulled = false; thread.visible = false; group.add(thread);
  // a bow tied in thick cord: two uneven loops, a wrapped knot, two loose ends
  const cord = (B0, pts, r, c, em, id, shut) => { const cv = new THREE.CatmullRomCurve3(pts.map((q) => new THREE.Vector3(...q)), shut), g0 = new THREE.TubeGeometry(cv, shut ? 40 : 18, r, 7, shut); B0.add(g0, c, { em, id }); g0.dispose(); };
  const tie = (B0, c, c2, id) => {
    cord(B0, [[0, 0, 0], [0.8, 0.75, 0.16], [2.05, 1.32, 0.05], [2.85, 0.72, -0.1], [2.3, -0.02, -0.16], [1.05, -0.12, -0.05]], 0.17, c, 0.8, id, true); cord(B0, [[0, 0, 0], [-0.75, 0.85, 0.12], [-1.85, 1.62, 0.02], [-2.7, 1.12, -0.12], [-2.25, 0.2, -0.15], [-1.0, -0.08, -0.04]], 0.17, c, 0.8, id, true);
    cord(B0, [[0.05, 0, 0.1], [0.35, -0.7, 0.18], [0.95, -1.5, 0.05], [0.9, -2.5, 0.12]], 0.15, c, 0.8, id); cord(B0, [[-0.05, 0, 0.1], [-0.3, -0.8, 0.2], [-0.55, -1.7, 0.02], [-1.15, -2.9, 0.1]], 0.15, c, 0.8, id);
    for (const k of [-0.2, 0, 0.2]) cord(B0, [[k, 0.34, 0], [k * 0.9, 0, 0.36], [k * 1.1, -0.32, 0], [k, 0, -0.3]], 0.13, k ? c : c2, k ? 0.8 : 1, id + 1, true);
  };
  const bow = propBuilder(); tie(bow, '#f0283c', '#ff8a70', 226);
  const bowGeo = keep(bow.geometry()), bowMat = keep(propMaterial());
  const bows = [0, 1, 2, 3].map(() => { const m = new THREE.Mesh(bowGeo, bowMat); m.visible = false; group.add(m); return m; });
  const haloMat = keep(new THREE.ShaderMaterial({ uniforms: { ...shared, uK: { value: 0 } }, ...overlay({ side: THREE.DoubleSide }), vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: /* glsl */ `uniform float uTime; varying vec2 vUv; void main() { vec2 q = vUv - 0.5; float r = length(q) * 2.0, a = atan(q.y, q.x); float ring = smoothstep(0.945, 0.958, r) * (1.0 - smoothstep(0.978, 0.99, r)) + 0.35 * smoothstep(0.86, 0.87, r) * (1.0 - smoothstep(0.876, 0.886, r)); float gap = step(0.25, fract(a * 1.9099 + uTime * 0.12)); gl_FragColor = vec4(1.0, 0.93, 0.78, ring * gap * 0.85); }` }));
  const halo = new THREE.Mesh(keep(new THREE.PlaneGeometry(13, 13)), haloMat); halo.visible = false; group.add(halo);
  const beaconGeo = keep(new THREE.CylinderGeometry(1, 1, 1, 18, 1, true)); beaconGeo.translate(0, 0.5, 0);
  const beacon = new THREE.Mesh(beaconGeo, keep(new THREE.ShaderMaterial({ uniforms: { ...shared }, ...overlay({ side: THREE.DoubleSide }), vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: /* glsl */ `uniform float uTime; varying vec2 vUv; void main() { float a = pow(1.0 - vUv.y, 1.6); float b = 0.8 + 0.2 * step(0.5, fract(vUv.y * 14.0 - uTime * 0.6)); gl_FragColor = vec4(1.0, 0.86, 0.45, a * b * 0.55); }` })));
  beacon.visible = false; group.add(beacon);
  const ctl = Array.from({ length: 7 }, () => new THREE.Vector3()), cA = new THREE.Vector3(), cB = new THREE.Vector3();
  let knotKey = null, knotT = 0;
  function route(o) { // o.route: up to 4 upcoming points, o.h*: the courier
    const R = o.route; const n = R ? R.length : 0; const cam = o.camera.position;
    thread.visible = n > 0 && !R[0].loose; halo.visible = false; beacon.visible = false;
    bows.forEach((b, k) => { b.visible = k < n && !R[k].person && !R[k].dynamic; });
    if (!n) return;
    if (R[0] !== knotKey) { knotKey = R[0]; knotT = 0; } knotT += o.dt;
    for (let k = 0; k < n; k++) { const q = R[k], b = bows[k]; if (b.visible) { b.position.set(q.x, q.y + (reduced ? 0 : Math.sin(o.t * 2 + k) * 0.25), q.z); b.rotation.set(0, Math.atan2(cam.x - q.x, cam.z - q.z), reduced ? 0 : Math.sin(o.t * 2.4 + k) * 0.08); b.scale.setScalar(k === 0 ? 1.05 + (reduced ? 0 : 0.35 * Math.max(0, 1 - knotT * 3)) : 0.8); } }
    const q0 = R[0], dq = Math.hypot(q0.x - o.hx, q0.y - o.hy, q0.z - o.hz);
    if (!q0.person && !q0.dynamic) { halo.visible = true; halo.position.set(q0.x, q0.y, q0.z); halo.lookAt(cam); }
    if (q0.person || q0.dynamic || q0.found !== undefined) { beacon.visible = true; const y = q0.person ? q0.y - 1.4 : q0.y - 1; beacon.position.set(q0.x, y, q0.z); beacon.scale.set(q0.dynamic === 'board' ? 2.2 : 2.6, 34, q0.dynamic === 'board' ? 2.2 : 2.6); }
    if (!thread.visible) return;
    // the thread hangs from the courier's side of the next knot through the ones after it
    ctl[0].set(o.hx + pl0.x * 0.4, o.hy - 1.6, o.hz + pl0.z * 0.4); let m = 1; for (let k = 0; k < n; k++) ctl[m++].set(R[k].x, R[k].y - (R[k].person ? 0.9 : 0), R[k].z);
    let u = 0; const segs = m - 1;
    for (let k = 0; k < TN; k++) {
      const f = (k / (TN - 1)) * segs, i = Math.min(segs - 1, Math.floor(f)), w = f - i, a = ctl[Math.max(0, i - 1)], b = ctl[i], c = ctl[i + 1], d = ctl[Math.min(m - 1, i + 2)];
      const cr = (e) => 0.5 * (2 * b[e] + (c[e] - a[e]) * w + (2 * a[e] - 5 * b[e] + 4 * c[e] - d[e]) * w * w + (3 * b[e] - a[e] - 3 * c[e] + d[e]) * w * w * w);
      cB.set(cr('x'), cr('y') - Math.sin(w * Math.PI) * Math.min(4, b.distanceTo(c) * 0.06), cr('z'));
      if (k === 0) cA.copy(cB).addScaledVector(tmp.set(0, 0, 1), 0.01);
      dir.subVectors(cB, cA); const L = dir.length(); u += k ? L : 0; view.subVectors(cam, cB); const dist = view.length(); perp.crossVectors(dir, view).normalize(); const wd = 0.1 + dist * 0.0022;
      tPos[k * 6] = cB.x - perp.x * wd; tPos[k * 6 + 1] = cB.y - perp.y * wd; tPos[k * 6 + 2] = cB.z - perp.z * wd; tPos[k * 6 + 3] = cB.x + perp.x * wd; tPos[k * 6 + 4] = cB.y + perp.y * wd; tPos[k * 6 + 5] = cB.z + perp.z * wd;
      tU[k * 4] = u; tU[k * 4 + 1] = 0; tU[k * 4 + 2] = u; tU[k * 4 + 3] = 1; cA.copy(cB);
    }
    tGeo.attributes.position.needsUpdate = true; tGeo.attributes.aU.needsUpdate = true; void dq;
  }
  const pl0 = { x: 0, z: 0 };

  // ---------- paper bits: bursts at knots, landings, finishes ----------
  const PN = 220, pp = new Float32Array(PN * 3), pc = new Float32Array(PN * 4), pv0 = Array.from({ length: PN }, () => ({ x: 0, y: 0, z: 0, l: 0, m: 1, g: 9, d: 2 }));
  const pGeo = keep(new THREE.BufferGeometry()); pGeo.setAttribute('position', new THREE.BufferAttribute(pp, 3)); pGeo.setAttribute('aC', new THREE.BufferAttribute(pc, 4));
  const bits = new THREE.Points(pGeo, keep(new THREE.ShaderMaterial({ uniforms: { ...shared }, ...overlay(), vertexShader: 'uniform vec2 uRes; attribute vec4 aC; varying vec4 vC; varying float vA; void main() { vC = aC; vA = float(gl_VertexID) * 1.7 + (1.0 - aC.a) * 5.0; vec4 mv = viewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mv; gl_PointSize = aC.a <= 0.0 ? 0.0 : clamp(0.15 * uRes.y / -mv.z, 1.5, 11.0) * (0.4 + 0.6 * aC.a); }', fragmentShader: 'varying vec4 vC; varying float vA; void main() { vec2 q = gl_PointCoord - 0.5; float s = sin(vA), c = cos(vA); q = vec2(c * q.x - s * q.y, s * q.x + c * q.y); if (abs(q.x) > 0.42 || abs(q.y) > 0.06 + 0.16 * abs(sin(vA * 2.3))) discard; gl_FragColor = vec4(vC.rgb, min(1.0, vC.a * 3.0)); }' })));
  bits.frustumCulled = false; group.add(bits);
  let bi = 0;
  const HUES = { knot: ['#ff3a4e', '#ff8a5c', '#f4e6d0'], dust: ['#efe6f2', '#cfc4da'], win: ['#e8304a', '#e9c27a', '#efe6d6', '#c2404f', '#f0d9b0'], crack: ['#bdf3ff', '#ffffff'], soup: ['#ffb14a', '#ff8f5a'] };
  for (const k in HUES) HUES[k] = HUES[k].map(hex);
  function burst(kind, x, y, z, n, sp, vx = 0, vy = 0, vz = 0) {
    const H = HUES[kind]; if (reduced) n = Math.ceil(n / 3);
    for (let k = 0; k < n; k++) { const i = bi++ % PN, q = pv0[i], a = Math.random() * 6.283, e = kind === 'dust' ? 0.15 + Math.random() * 0.3 : Math.random() * 2 - 1, c = Math.sqrt(1 - e * e), s = sp * (0.4 + Math.random() * 0.6); q.x = Math.cos(a) * c * s + vx; q.y = e * s + vy; q.z = Math.sin(a) * c * s + vz; q.m = kind === 'win' ? 2.6 : kind === 'dust' ? 0.5 : 0.9; q.l = q.m * (0.6 + Math.random() * 0.4); q.g = kind === 'win' ? 5 : kind === 'dust' ? 1 : 8; q.d = kind === 'win' ? 1.6 : 3; pp[i * 3] = x; pp[i * 3 + 1] = y; pp[i * 3 + 2] = z; const h = H[Math.floor(Math.random() * H.length)]; pc[i * 4] = h.x; pc[i * 4 + 1] = h.y; pc[i * 4 + 2] = h.z; }
  }
  // ---------- rain and petals: a box of drops that wraps around the camera ----------
  const RN = opts.lean ? 420 : 900, rp = new Float32Array(RN * 6), re = new Float32Array(RN * 2);
  for (let k = 0; k < RN; k++) { const a = Math.random() * 60, b = Math.random() * 40, c = Math.random() * 60; rp.set([a, b, c, a, b, c], k * 6); re[k * 2 + 1] = 1; }
  const rGeo = keep(new THREE.BufferGeometry()); rGeo.setAttribute('position', new THREE.BufferAttribute(rp, 3)); rGeo.setAttribute('aE', new THREE.BufferAttribute(re, 1));
  const rMat = keep(new THREE.ShaderMaterial({ uniforms: { ...shared, uA: { value: 0 }, uW: { value: 0 } }, ...overlay(), vertexShader: 'uniform float uTime; uniform vec3 uCamPos; uniform float uW; attribute float aE; varying float vA; void main() { vec3 p = position; p.y -= uTime * 46.0; p.x += uTime * uW * 10.0; p = mod(p - uCamPos, vec3(60.0, 40.0, 60.0)) - vec3(30.0, 20.0, 30.0) + uCamPos; p += aE * vec3(-uW * 0.35, 1.5, 0.0); vA = 1.0 - smoothstep(14.0, 30.0, length(p - uCamPos)); gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0); }', fragmentShader: 'uniform float uA; varying float vA; void main() { gl_FragColor = vec4(0.82, 0.9, 1.0, vA * uA * 0.6); }' }));
  const rain = new THREE.LineSegments(rGeo, rMat); rain.frustumCulled = false; rain.visible = false; group.add(rain);

  // ---------- paper cranes (instanced) ----------
  const craneGeo = keep(makeCraneGeometry());
  const craneMat = keep(flatMaterial('#fff6e0', 160, { side: THREE.DoubleSide, glow: 0.15 }));
  const cranes = new THREE.InstancedMesh(craneGeo, craneMat, sim.cranes.length);
  cranes.frustumCulled = false;
  group.add(cranes);
  const craneGlowGeo = keep(new THREE.BufferGeometry());
  craneGlowGeo.setAttribute('position', new THREE.Float32BufferAttribute(sim.cranes.flatMap((c) => [c.x, c.y, c.z]), 3));
  const craneGlow = new THREE.Points(craneGlowGeo, keep(new THREE.ShaderMaterial({
    uniforms: { ...shared, uHide: { value: new Float32Array(32) } },
    ...additive(),
    vertexShader: /* glsl */ `uniform vec2 uRes; uniform float uTime; varying float vA; void main() { vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mv; vA = 0.6 + 0.4 * sin(uTime * 3.0 + position.x); gl_PointSize = clamp(9.0 * uRes.y * 0.5 / -mv.z, 3.0, 90.0); }`,
    fragmentShader: /* glsl */ `varying float vA; void main() { float r = length(gl_PointCoord - 0.5) * 2.0; float a = 1.0 - smoothstep(0.0, 1.0, r); gl_FragColor = vec4(vec3(1.0, 0.85, 0.4), a * a * vA * 0.5); }`,
  })));
  craneGlow.frustumCulled = false;
  group.add(craneGlow);
  // ---------- a thousand paper birds: one draw call. They leave the tower deck and spiral out into the sunrise; at rest they
  // hang on forty strings from the spire. All the motion is in the vertex shader, so it costs the same whether they fly or not. ----------
  const BN = 1000, bs = new Float32Array(BN * 4), LM = sim.city.landmark;
  for (let k = 0; k < BN; k++) bs.set([(k % 40) / 40, (Math.floor(k / 40) + 0.5) / 25, (k * 0.618034) % 1, (k * 0.754878 + 0.31) % 1], k * 4);
  const birdGeo = keep(new THREE.InstancedBufferGeometry()); birdGeo.setAttribute('position', craneGeo.attributes.position); birdGeo.setAttribute('normal', craneGeo.attributes.normal); birdGeo.setAttribute('iS', new THREE.InstancedBufferAttribute(bs, 4)); birdGeo.instanceCount = BN;
  const birdMat = keep(new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { ...shared, uAge: { value: 0 }, uStill: { value: 0 }, uBig: { value: 1 }, uAt: { value: new THREE.Vector3(LM.x, 0, LM.z) } },
    vertexShader: /* glsl */ `
      attribute vec4 iS; uniform float uAge; uniform float uStill; uniform float uBig; uniform float uTime; uniform vec3 uAt; varying vec3 vN; varying vec3 vC; varying vec3 vW;
      vec3 path(float age) {
        float a = max(0.0, age - iS.z * 2.4), o = 1.0 - exp(-a * 0.5), th = iS.x * 6.2832 + a * (0.75 - iS.w * 0.4) + iS.y * 3.0;
        float r = 3.0 + (7.0 + 62.0 * iS.w * iS.w + 9.0 * iS.y) * o;
        return uAt + vec3(cos(th) * r, 184.0 + (iS.y * 118.0 - 62.0) * o + sin(a * 1.2 + iS.w * 40.0) * 2.2 * o, sin(th) * r);
      }
      void main() {
        vec3 p = position * (0.42 + 0.2 * iS.w) * uBig, c, f;
        if (uStill > 0.5) {
          float th = iS.x * 6.2832, k = 0.16 + 0.84 * iS.y; c = uAt + vec3(cos(th) * 12.5 * k, mix(221.0, 185.5, k), sin(th) * 12.5 * k);
          float w = th * 3.0 + iS.y * 9.0; f = vec3(cos(w), 0.0, sin(w)); p *= 0.85;
        } else {
          c = path(uAge); f = path(uAge + 0.06) - c; f = length(f) > 1e-4 ? normalize(f) : vec3(0.0, 0.0, 1.0); p.y += abs(p.x) * sin(uAge * (8.0 + 4.0 * iS.w) + iS.z * 60.0) * 0.55;
          p *= smoothstep(iS.z * 2.4, iS.z * 2.4 + 0.25, uAge);
        }
        vec3 s = normalize(cross(vec3(0.0, 1.0, 0.0), f)), u = cross(f, s); mat3 M = mat3(s, u, f);
        vN = M * normal; vec3 w = c + M * p; vW = w;
        float h = fract(iS.w * 7.0 + iS.x * 3.0); vC = h < 0.52 ? vec3(1.0, 0.97, 0.9) : h < 0.68 ? vec3(0.95, 0.24, 0.3) : h < 0.82 ? vec3(1.0, 0.78, 0.25) : h < 0.92 ? vec3(0.98, 0.6, 0.7) : vec3(0.22, 0.6, 0.62);
        gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.0);
      }`,
    fragmentShader: /* glsl */ `${GLSL_COMMON}
      varying vec3 vN; varying vec3 vC; varying vec3 vW;
      void main() { vec3 n = normalize(vN); if (!gl_FrontFacing) n = -n; float b = cel(dot(n, uSun)); vec3 c = vC * (b > 0.9 ? 1.04 : b > 0.5 ? 0.86 : 0.66); gl_FragColor = vec4(fogIt(c, length(vW - uCamPos) * 0.4), 161.0 / 255.0); }` }));
  const birds = new THREE.Mesh(birdGeo, birdMat); birds.frustumCulled = false; birds.visible = false; group.add(birds);
  const strPos = []; for (let k = 0; k < 40; k++) { const th = (k / 40) * Math.PI * 2; strPos.push(LM.x, 221, LM.z, LM.x + Math.cos(th) * 12.5, 185, LM.z + Math.sin(th) * 12.5); }
  const strGeo = keep(new THREE.BufferGeometry()); strGeo.setAttribute('position', new THREE.Float32BufferAttribute(strPos, 3));
  const strings = new THREE.LineSegments(strGeo, keep(new THREE.ShaderMaterial({ ...overlay(), vertexShader: 'void main() { gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0); }', fragmentShader: 'void main() { gl_FragColor = vec4(0.91, 0.15, 0.25, 0.75); }' }))); strings.visible = false; group.add(strings);

  // the gold knot over the roofs in the race
  const gb = propBuilder(); tie(gb, '#e8b440', '#fff0c8', 228);
  const gold = new THREE.Mesh(keep(gb.geometry()), bowMat); gold.visible = false; group.add(gold);
  const goldHalo = new THREE.Mesh(halo.geometry, haloMat); goldHalo.visible = false; goldHalo.scale.setScalar(2.1); group.add(goldHalo);

  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3(), pv = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);

  // ---------- onomatopoeia stickers (pooled sprites) ----------
  const WORDS = {
    shu: ['シュッ', '#ffe14a', '#ff2bd6'], don: ['ドン!', '#f4ecdc', '#8d1c30'], byun: ['ビュン', '#18e7ff', '#ff2bd6'],
    zaza: ['ズザッ', '#ffe14a', '#18e7ff'], suta: ['スタッ', '#fff6e0', '#18e7ff'], hyu: ['ヒュオッ', '#18e7ff', '#3b1d78'],
    perfect: ['いい!', '#ffe14a', '#e8263f'], crane: ['折り鶴', '#fff6e0', '#ff2bd6'], snap: ['パシャ', '#fff6e0', '#18e7ff'], ding: ['チリン', '#ffe14a', '#18e7ff'],
  };
  const texCache = {};
  const tex = (k) => texCache[k] || (texCache[k] = keep(stickerTexture(...WORDS[k].slice(0, 3), !!WORDS[k][3])));
  const pool = [];
  for (let k = 0; k < 6; k++) {
    const m = keep(new THREE.SpriteMaterial({ transparent: true, depthTest: false, depthWrite: false }));
    m.blending = THREE.CustomBlending; m.blendSrc = THREE.SrcAlphaFactor; m.blendDst = THREE.OneMinusSrcAlphaFactor; m.blendSrcAlpha = THREE.ZeroFactor; m.blendDstAlpha = THREE.OneFactor;
    const s = new THREE.Sprite(m); s.visible = false; s.renderOrder = 20; group.add(s);
    pool.push({ s, t: 0, life: 0, base: 1, rot: 0 });
  }
  let pi = 0;
  let side = 1;
  function sticker(word, x, y, z, size = 1) {
    const p = pool[pi++ % pool.length];
    p.s.material.map = tex(word); p.s.material.needsUpdate = true;
    side = -side;
    p.x = x; p.y = y; p.z = z; p.side = side;
    p.t = 0; p.life = 0.7; p.base = size; p.s.visible = true;
    p.rot = side * (0.08 + Math.random() * 0.12); p.s.material.rotation = p.rot;
  }
  const camR = new THREE.Vector3(), camU = new THREE.Vector3();

  // ---------- speed streaks: thin quads around the hero along velocity ----------
  const SK = 36;
  const skGeo = keep(new THREE.BufferGeometry());
  const skPos = new Float32Array(SK * 4 * 3), skA = new Float32Array(SK * 4);
  const skIdx = [];
  for (let k = 0; k < SK; k++) { const a = k * 4; skIdx.push(a, a + 1, a + 2, a, a + 2, a + 3); }
  skGeo.setAttribute('position', new THREE.BufferAttribute(skPos, 3));
  skGeo.setAttribute('aA', new THREE.BufferAttribute(skA, 1));
  skGeo.setIndex(skIdx);
  const skMat = keep(new THREE.ShaderMaterial({
    ...overlay({ side: THREE.DoubleSide }),
    vertexShader: /* glsl */ `attribute float aA; varying float vA; void main() { vA = aA; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0); }`,
    fragmentShader: /* glsl */ `varying float vA; void main() { gl_FragColor = vec4(1.0, 0.98, 0.92, vA); }`,
  }));
  const streaks = new THREE.Mesh(skGeo, skMat);
  streaks.frustumCulled = false;
  group.add(streaks);
  const sk = Array.from({ length: SK }, () => ({ x: 0, y: 0, z: 0, life: 0, len: 0 }));
  let skI = 0, skAcc = 0;

  // ---------- blob shadow ----------
  const shGeo = keep(new THREE.CircleGeometry(0.95, 20));
  shGeo.rotateX(-Math.PI / 2);
  const shMat = keep(new THREE.ShaderMaterial({ ...overlay(), uniforms: { uA: { value: 0.5 } }, vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`, fragmentShader: `uniform float uA; varying vec2 vUv; void main(){ float r = length(vUv - 0.5) * 2.0; gl_FragColor = vec4(0.05, 0.02, 0.1, (1.0 - smoothstep(0.5, 1.0, r)) * uA); }` }));
  const shadow = new THREE.Mesh(shGeo, shMat);
  group.add(shadow);

  return {
    group, line,
    attach(x, y, z) { lineState.on = true; lineState.t = 0; lineState.ax = x; lineState.ay = y; lineState.az = z; lineState.fade = 1; },
    detach() { if (lineState.on) { lineState.on = false; lineState.fade = 1; } },
    sticker, burst, clear() { for (const p of pool) { p.life = 0.01; p.s.visible = false; } },
    update(o) {
      const { camera, dt, t, pl, handPos, aimPos, zipPos, cranesHidden, roofY, speed } = o;
      if (lineState.on && o.lineAnchor) { lineState.ax = o.lineAnchor.x; lineState.ay = o.lineAnchor.y; lineState.az = o.lineAnchor.z; }
      lMat.uniforms.uCue.value = o.cue ? (0.75 + 0.25 * Math.sin(t * 40)) : o.cueStatic ? 1 : 0;
      updateLine(camera, handPos, dt);
      // reticles
      if (aimPos) { anchorRet.visible = true; anchorRet.position.copy(aimPos); anchorRet.material.rotation = t * 0.8; } else anchorRet.visible = false;
      if (zipPos) { zipRet.visible = true; zipRet.position.copy(zipPos); const s = 0.05 + Math.sin(t * 6) * 0.004; zipRet.scale.set(s, s, 1); } else zipRet.visible = false;
      pl0.x = pl.vx; pl0.z = pl.vz; route(o);
      for (let i = 0; i < PN; i++) { const q = pv0[i]; if (q.l <= 0) { if (pc[i * 4 + 3] !== 0) pc[i * 4 + 3] = 0; continue; } q.l -= dt; const k = Math.exp(-q.d * dt); q.x *= k; q.y = q.y * k - q.g * dt; q.z *= k; pp[i * 3] += q.x * dt; pp[i * 3 + 1] += q.y * dt; pp[i * 3 + 2] += q.z * dt; pc[i * 4 + 3] = Math.max(0, q.l / q.m); }
      pGeo.attributes.position.needsUpdate = true; pGeo.attributes.aC.needsUpdate = true;
      rain.visible = (o.rain || 0) > 0.02; rMat.uniforms.uA.value = o.rain || 0; rMat.uniforms.uW.value = o.wind || 0;
      // cranes: spin and bob; hidden when collected or outside free roam
      for (let k = 0; k < sim.cranes.length; k++) {
        const c = sim.cranes[k];
        const hide = cranesHidden === true || (cranesHidden && cranesHidden[k]);
        q.setFromAxisAngle(up, t * 1.3 + k);
        pv.set(c.x, c.y + Math.sin(t * 2 + k) * 0.3, c.z);
        sc.setScalar(hide ? 0 : 1.4);
        m4.compose(pv, q, sc); cranes.setMatrixAt(k, m4);
      }
      cranes.instanceMatrix.needsUpdate = true;
      craneGlow.visible = cranesHidden !== true;
      const B = o.birds; birds.visible = !!B; strings.visible = !!(B && B.still);
      if (B) { birdMat.uniforms.uAge.value = B.age; birdMat.uniforms.uStill.value = B.still ? 1 : 0; birdMat.uniforms.uBig.value = B.big || 1; }
      gold.visible = goldHalo.visible = !!o.gold;
      if (o.gold) { gold.position.set(o.gold.x, o.gold.y + (reduced ? 0 : Math.sin(t * 2) * 0.4), o.gold.z); gold.rotation.y = Math.atan2(camera.position.x - o.gold.x, camera.position.z - o.gold.z); gold.scale.setScalar(2.3); goldHalo.position.copy(o.gold); goldHalo.lookAt(camera.position); }
      // stickers: pop, hold, fade
      // stickers sit beside the courier (never on top of them), sized to the screen, pop, hold, fade
      camR.setFromMatrixColumn(camera.matrixWorld, 0); camU.setFromMatrixColumn(camera.matrixWorld, 1);
      for (const p of pool) {
        if (!p.s.visible) continue;
        p.t += dt;
        const k = p.t / p.life;
        if (k >= 1) { p.s.visible = false; continue; }
        const pop = reduced ? 1 : k < 0.12 ? 0.4 + (k / 0.12) * 0.8 : k < 0.2 ? 1.2 - ((k - 0.12) / 0.08) * 0.2 : 1;
        tmp.set(p.x, p.y, p.z);
        const dist = Math.max(3, tmp.distanceTo(camera.position));
        const h = dist * 0.075 * p.base * pop;
        p.s.position.copy(tmp).addScaledVector(camR, p.side * (h * 1.25 + dist * 0.04)).addScaledVector(camU, h * 0.55 + (reduced ? 0 : k * dist * 0.02));
        p.s.scale.set(h * 2, h, 1);
        p.s.material.opacity = k > 0.7 ? 1 - (k - 0.7) / 0.3 : 1;
      }
      // speed streaks
      const sp = speed || 0;
      skAcc += dt * Math.max(0, sp - 26) * 1.6;
      const vx = pl.vx, vy = pl.vy, vz = pl.vz, vl = Math.hypot(vx, vy, vz) || 1;
      while (skAcc > 1 && !reduced) {
        skAcc -= 1;
        const s = sk[skI++ % SK];
        const a = Math.random() * Math.PI * 2, r = 1.4 + Math.random() * 3.5;
        // a random point on a ring around the travel axis, a little ahead
        perp.set(-vz, 0, vx).normalize(); if (perp.lengthSq() < 0.5) perp.set(1, 0, 0);
        view.crossVectors(perp, tmp.set(vx / vl, vy / vl, vz / vl)).normalize();
        s.x = o.hx + (perp.x * Math.cos(a) + view.x * Math.sin(a)) * r + (vx / vl) * 6;
        s.y = o.hy + (perp.y * Math.cos(a) + view.y * Math.sin(a)) * r + (vy / vl) * 6;
        s.z = o.hz + (perp.z * Math.cos(a) + view.z * Math.sin(a)) * r + (vz / vl) * 6;
        s.life = 0.28; s.len = 2 + sp * 0.06;
      }
      view.copy(camera.position);
      for (let k = 0; k < SK; k++) {
        const s = sk[k];
        s.life -= dt;
        const a = s.life > 0 ? Math.min(1, s.life / 0.12) * 0.55 : 0;
        const ex = s.x - (vx / vl) * s.len, ey = s.y - (vy / vl) * s.len, ez = s.z - (vz / vl) * s.len;
        tmp.set(s.x - view.x, s.y - view.y, s.z - view.z);
        perp.set(vx / vl, vy / vl, vz / vl).cross(tmp).normalize().multiplyScalar(0.025 + tmp.length() * 0.0012);
        const b = k * 12;
        skPos[b] = s.x - perp.x; skPos[b + 1] = s.y - perp.y; skPos[b + 2] = s.z - perp.z;
        skPos[b + 3] = s.x + perp.x; skPos[b + 4] = s.y + perp.y; skPos[b + 5] = s.z + perp.z;
        skPos[b + 6] = ex + perp.x; skPos[b + 7] = ey + perp.y; skPos[b + 8] = ez + perp.z;
        skPos[b + 9] = ex - perp.x; skPos[b + 10] = ey - perp.y; skPos[b + 11] = ez - perp.z;
        skA[k * 4] = skA[k * 4 + 1] = a; skA[k * 4 + 2] = skA[k * 4 + 3] = 0;
      }
      skGeo.attributes.position.needsUpdate = true; skGeo.attributes.aA.needsUpdate = true;
      // shadow on whatever is below
      const h = Math.max(0, o.hy - roofY);
      shadow.position.set(o.hx, roofY + 0.06, o.hz);
      const ss = 1 + h * 0.03;
      shadow.scale.set(ss, 1, ss);
      shMat.uniforms.uA.value = Math.max(0, 0.55 - h * 0.012);
    },
    dispose() { scene.remove(group); for (const d of disposables) d.dispose?.(); },
  };
}

function makeReticleTex() {
  const ring = document.createElement('canvas'); ring.width = ring.height = 128;
  let g = ring.getContext('2d');
  g.lineWidth = 12; g.strokeStyle = '#140a2a'; g.beginPath(); g.arc(64, 64, 44, 0, 7); g.stroke();
  g.lineWidth = 6; g.strokeStyle = '#18e7ff';
  for (let k = 0; k < 4; k++) { g.beginPath(); g.arc(64, 64, 44, k * Math.PI / 2 + 0.25, k * Math.PI / 2 + Math.PI / 2 - 0.25); g.stroke(); }
  g.fillStyle = '#140a2a'; g.beginPath(); g.arc(64, 64, 11, 0, 7); g.fill();
  g.fillStyle = '#ffffff'; g.beginPath(); g.arc(64, 64, 6, 0, 7); g.fill();
  const diamond = document.createElement('canvas'); diamond.width = diamond.height = 128;
  g = diamond.getContext('2d');
  g.translate(64, 64); g.rotate(Math.PI / 4);
  g.lineWidth = 14; g.strokeStyle = '#140a2a'; g.strokeRect(-34, -34, 68, 68);
  g.lineWidth = 7; g.strokeStyle = '#ffe14a'; g.strokeRect(-34, -34, 68, 68);
  g.fillStyle = '#ffe14a'; g.fillRect(-10, -10, 20, 20);
  const a = new THREE.CanvasTexture(ring), b = new THREE.CanvasTexture(diamond);
  a.colorSpace = b.colorSpace = THREE.NoColorSpace;
  return { ring: a, diamond: b, dispose() { a.dispose(); b.dispose(); } };
}

// an origami crane from flat triangles: body, two wings, neck, tail, head
function makeCraneGeometry() {
  const tris = [
    // body (diamond, two halves folded)
    [0, 0, 0.8, 0.25, 0.2, 0, 0, 0, -0.8], [0, 0, 0.8, -0.25, 0.2, 0, 0, 0, -0.8],
    // wings, raised in a V
    [0.15, 0.15, 0.35, 1.5, 0.8, -0.1, 0.15, 0.15, -0.35], [-0.15, 0.15, 0.35, -1.5, 0.8, -0.1, -0.15, 0.15, -0.35],
    // neck and head
    [-0.1, 0.04, 0.5, 0.12, 0.12, 0.5, 0, 0.95, 1.2], [0, 0.9, 1.2, 0, 0.75, 1.5, 0.05, 0.85, 1.25],
    // tail
    [-0.1, 0.04, -0.5, 0.12, 0.12, -0.5, 0, 0.95, -1.2],
  ];
  const P = [];
  for (const t of tris) P.push(...t);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.computeVertexNormals();
  g.scale(1.3, 1.3, 1.3);
  return g;
}
void hex; void GLSL_COMMON;
