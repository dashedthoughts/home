// The picture: builds Kite Bay once, then every frame puts the vehicles, lights, effects and camera where the sim says.
import * as THREE from 'three';
import { paths, main, sample, wrap, branches, inTunnel, districtAt, LAP_LENGTH, LOOKOUT, FILE_SPOTS, BLOCKS, POLICE_POSTS } from '../track/circuit.js';
import { CARS, LIVERIES, GLOWS, TIMES, WEATHER, RIVALS } from '../config.js';
import { U, skyMaterial, waterMaterial, groundMaterial, structMaterial, facadeMaterial, signMaterial, roadUniforms, glowMaterial, stageMaterial, LAMP_H } from './lib.js';
import { structBatch, facadeBatch, signBatch, box, mat as boxMat } from './batch.js';
import { buildTrack, lampAt, lampGap, waterGeometry, groundMask, GROUND_BOX } from './track3d.js';
import { createAtlas, buildCity } from './city.js';
import { createVehicle, vehicleMaterial, dress, buildTraffic, buildTow, SLOT } from './vehicles.js';
import { createGlows, createSmoke, createSparks, createSkids, createRain } from './fx.js';

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), lerp = (a, b, t) => a + (b - a) * t;
const ease = (r, dt) => 1 - Math.exp(-r * dt);
const col = (h) => new THREE.Color(h);
const LAMPC = { skyway: col('#ffc98f'), lantern: col('#ffb07a'), tunnel: col('#ffb35c'), docks: col('#d5efe4'), bridge: col('#dfe8ff'), coil: col('#e3dcff') };
for (const k in LAMPC) if (k !== 'tunnel') { const c = LAMPC[k], m = (c.r + c.g + c.b) / 3; c.lerp(new THREE.Color(m, m, m), 0.55); } // cars stand in the same whitened light as the road
const ENV = { skyway: [0.9, 15], lantern: [1.6, 9], tunnel: [0.6, 7], docks: [0.4, 16], bridge: [0.12, 40], coil: [0.6, 20] }; // lit walls, how far
const TCOL = ['#b9bec6', '#14161c', '#5b1118', '#1c3357', '#c9a227', '#3b4a42'];
const KINDS = ['sedan', 'hatch', 'van', 'truck'], NT = 20;
const RED = col('#ff1420'), WARM = col('#fff0d8'), AMBER = col('#ff9a1f'), BLUEF = col('#3d8dff'), HOT = col('#dcecff'), CR = col('#ff1a28'), CB = col('#2a5bff'), YEL = col('#ffd21a');

export function createWorld(renderer, cfg0, { lite = false } = {}) {
  let cfg = cfg0;
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(60, 1.7, 0.12, 4200);
  scene.matrixWorldAutoUpdate = true;
  const hideInMirror = [], statics = [];
  const add = (o) => { scene.add(o); return o; };

  // ---- the place
  const skyMat = skyMaterial(), sky = add(new THREE.Mesh(new THREE.SphereGeometry(10, 32, 20), skyMat)); sky.frustumCulled = false; sky.renderOrder = -10;
  const atlas = createAtlas(lite);
  const S3 = structBatch(), F3 = facadeBatch(), G3 = signBatch();
  buildTrack(S3, G3, atlas, (m) => { add(m); if (m.userData.road) { hideInMirror.push(m); statics.push(m); } });
  const city = buildCity(S3, F3, G3, atlas, add);
  const structM = structMaterial({ side: THREE.DoubleSide }), faceM = facadeMaterial(), signM = signMaterial(atlas.tex);
  for (const [b, m] of [[S3, structM], [F3, faceM], [G3, signM]]) for (const o of b.meshes(m)) { add(o); statics.push(o); }
  const water = add(new THREE.Mesh(waterGeometry(), waterMaterial())); water.frustumCulled = false; hideInMirror.push(water);
  const ground = add(new THREE.Mesh(new THREE.PlaneGeometry(9000, 9000).rotateX(-Math.PI / 2).translate(600, -0.35, 500), groundMaterial(groundMask(), GROUND_BOX))); ground.frustumCulled = false; hideInMirror.push(ground);
  const stageM = stageMaterial(), stage = add(new THREE.Mesh(new THREE.PlaneGeometry(44, 40).rotateX(-Math.PI / 2), stageM)); stage.position.set(LOOKOUT.x, LOOKOUT.y, LOOKOUT.z); stage.rotation.y = -LOOKOUT.h; hideInMirror.push(stage);
  // beacons on the towers
  const beacons = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), glowMaterial({ gain: 1.4 }), city.lights.length);
  { const m = new THREE.Matrix4(), c = [null, RED, WARM, RED, WARM], s = [0, 7, 9, 16, 4]; city.lights.forEach(([x, y, z, k], i) => { m.makeScale(s[k], s[k], s[k]).setPosition(x, y, z); beacons.setMatrixAt(i, m); beacons.setColorAt(i, c[k]); }); beacons.frustumCulled = false; add(beacons); }

  // ---- moving things
  const glows = createGlows(260, { gain: 1 }), pools = createGlows(60, { gain: 1, flat: true }), smoke = createSmoke(lite ? 24 : 110), sparks = createSparks(90), skids = createSkids(420), rain = createRain(), shades = createGlows(140, { flat: true, shade: true });
  for (const o of [glows, pools, shades, smoke, sparks, skids, rain]) add(o.mesh);
  hideInMirror.push(shades.mesh, pools.mesh, smoke.mesh, skids.mesh, rain.mesh, sparks.mesh);
  const paintOf = () => LIVERIES[cfg.livery] || LIVERIES[0];
  let me = null;
  function makePlayer() { if (me) { scene.remove(me.root); me.dispose(); } me = createVehicle(CARS[cfg.car] ? cfg.car : 'wedge', paintOf(), { q: 1 }); add(me.root); }
  makePlayer();
  const rivals = lite ? [] : RIVALS.map((r) => { const v = createVehicle(r.car, { body: r.body, stripe: r.stripe, trim: '#111', flake: 0.5 }, { q: 0.5 }); v.root.visible = false; add(v.root); return v; });
  const COP = { body: '#0c0e14', stripe: '#e6e8ee', trim: '#111', flake: 0 };
  const cops = lite ? [] : [0, 1].map(() => { const v = createVehicle('sedan', COP, { q: 0.45, police: true }); v.root.visible = false; add(v.root); return v; });
  let ghost = null, tow = null;
  const fleet = {};
  for (const k of KINDS) {
    const g = buildTraffic(k), geo = g.body.clone(), aI = new THREE.InstancedBufferAttribute(new Float32Array(NT * 4), 4).setUsage(THREE.DynamicDrawUsage);
    geo.setAttribute('aI', aI);
    const m = dress(vehicleMaterial({ instanced: true }), { body: '#888', stripe: '#2b3550', trim: '#111', flake: 0.2 }, { rim: '#4a4d55' });
    m.uniforms.uMt.value[SLOT.HEAD].w = 2; m.uniforms.uMt.value[SLOT.TAIL].w = 1.1;
    const im = new THREE.InstancedMesh(geo, m, NT); im.count = 0; im.frustumCulled = false; add(im); fleet[k] = { im, aI, m, g, n: 0 };
  }
  // the ten case files: a yellow folder you can read from a long way off
  const fileG = (() => { const b = structBatch(), B = b.at(0, 0); box(B, boxMat(0, 0, 0, 1.15, 0.8, 0.07), [1, 0.72, 0.03], 0.12); box(B, boxMat(-0.32, 0.46, 0, 0.45, 0.14, 0.07), [1, 0.72, 0.03], 0.12); box(B, boxMat(0, 0.02, 0.045, 0.7, 0.08, 0.01), [0.02, 0.02, 0.02]); box(B, boxMat(0, 0.02, -0.045, 0.7, 0.08, 0.01), [0.02, 0.02, 0.02]); return b.meshes(null)[0].geometry; })();
  const fileM = new THREE.MeshBasicMaterial({ vertexColors: false, color: '#ffc21a' }); fileM.color.multiplyScalar(1.5);
  const files = new THREE.InstancedMesh(fileG, fileM, FILE_SPOTS.length); files.frustumCulled = false; add(files);
  // crates and stalls in the shortcuts
  const soft = BLOCKS.map((b, i) => ({ ...b, i })).filter((b) => b.soft);
  const stallG = (() => { const b = structBatch(), B = b.at(0, 0); box(B, boxMat(0, 0.45, 0, 1.4, 0.9, 1.9), [0.2, 0.12, 0.06]); box(B, boxMat(0, 1.75, 0, 1.7, 0.1, 2.2, 0, 0, 0.12), [0.45, 0.05, 0.04]); for (const x of [-0.65, 0.65]) for (const z of [-0.9, 0.9]) box(B, boxMat(x, 1.1, z, 0.06, 1.4, 0.06), [0.1, 0.08, 0.06]); box(B, boxMat(0, 1.02, 0, 1.2, 0.22, 1.6), [0.5, 0.25, 0.05]); box(B, boxMat(0, 1.5, 0.9, 0.24, 0.3, 0.24), [1, 0.6, 0.3], 0.4); return b.meshes(null)[0].geometry; })();
  const crateG = (() => { const b = structBatch(), B = b.at(0, 0); for (const [x, y, z, s] of [[-0.35, 0.35, 0.3, 0.68], [0.4, 0.32, 0.25, 0.62], [0, 0.35, -0.42, 0.7], [0.02, 0.98, 0.05, 0.6]]) { box(B, boxMat(x, y, z, s, s, s, x), [0.26, 0.17, 0.09]); box(B, boxMat(x, y, z, s + 0.02, 0.07, s + 0.02, x), [0.12, 0.08, 0.05]); } return b.meshes(null)[0].geometry; })();
  const propM = structMaterial({ side: THREE.DoubleSide }); propM.vertexShader = propM.vertexShader.replace('vWp = position;', 'vec4 wp = modelMatrix * vec4(position, 1.); vWp = wp.xyz;').replace('vec4(position, 1.); }', 'wp; }').replace('vNn = normal;', 'vNn = mat3(modelMatrix) * normal;');
  const props = soft.map((b) => { const m = new THREE.Mesh(b.kind === 'stall' ? stallG : crateG, propM); add(m); return { m, b }; });

  // ---- light and weather
  const lampK = { c: new THREE.Color(), env: new THREE.Vector4(1, 12, 0, 0) };
  let look = null;
  function setTime(name, clearing = false) { // clearing: the rain stops for whoever gets to see the sun come up
    const T = TIMES[name] || TIMES.tokyo, k = skyMat.uniforms, rainy = cfg.weather === 'rain' && !clearing; look = T;
    U.uFog.value.set(T.fog); U.uFogTop.value.set(T.fogTop); U.uAmb.value.set(T.amb); U.uGlowC.value.set(T.glow); U.uDay.value = T.day; U.uFogD.value = T.haze * (rainy ? 1.7 : 1);
    T.win.forEach((h, i) => U.uWin.value[i].set(h));
    k.uZen.value.set(T.zenith); k.uHor.value.set(T.horizon); k.uBand.value.set(T.glow); k.uStars.value = rainy ? 0 : T.stars; k.uBody.value.set(...T.body); k.uBodyC.value.set(T.bodyColor).multiplyScalar(rainy ? 0.12 : 1); k.uSun.value = T.sun ? 1 : 0;
  }
  function applyConfig(next) {
    const p = cfg; cfg = next;
    if (next.car !== p.car) makePlayer(); else if (next.livery !== p.livery) me.paint(paintOf());
    setTime(next.time); const W = WEATHER[next.weather] || WEATHER.clear; U.uWet.value = W.wet; rain.mesh.visible = !!W.rain;
  }
  applyConfig(cfg);

  // ---- mirror for the wet road
  let mirror = null, reach = 900; const mCam = new THREE.PerspectiveCamera(); mCam.matrixAutoUpdate = true;
  const mp = new THREE.Vector3(), mn = new THREE.Vector3(0, 1, 0), v1 = new THREE.Vector3(), v2 = new THREE.Vector3(), v3 = new THREE.Vector3(), plane = new THREE.Plane(), clip = new THREE.Vector4(), qv = new THREE.Vector4(), rot = new THREE.Matrix4();
  const bias = new THREE.Matrix4().set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1);
  let mk = 0;
  function applyQuality(q) {
    reach = q.reach; mk = q.mirror; roadUniforms.uMirror.value = mk ? 1 : 0;
    if (!mk && mirror) { mirror.dispose(); mirror = null; }
  }
  function sizeMirror(w, h) { if (!mk) return; const W = Math.max(64, Math.round(w * mk)), H = Math.max(64, Math.round(h * mk)); if (!mirror) mirror = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType }); else mirror.setSize(W, H); roadUniforms.tMirror.value = mirror.texture; }
  function renderMirror() {
    if (!mk || !mirror) return;
    // reflect the camera in the road under the car
    v1.copy(camera.position).sub(mp); const d = v1.dot(mn); if (d < 0.05) return;
    mCam.position.copy(camera.position).addScaledVector(mn, -2 * d);
    rot.extractRotation(camera.matrixWorld);
    v2.set(0, 0, -1).applyMatrix4(rot); v2.reflect(mn).add(mCam.position); v3.set(0, 1, 0).applyMatrix4(rot).reflect(mn); mCam.up.copy(v3); mCam.lookAt(v2);
    mCam.near = camera.near; mCam.far = camera.far; mCam.updateMatrixWorld(); mCam.projectionMatrix.copy(camera.projectionMatrix);
    roadUniforms.uMirrorM.value.copy(bias).multiply(mCam.projectionMatrix).multiply(mCam.matrixWorldInverse);
    // cut away everything under the road
    plane.setFromNormalAndCoplanarPoint(mn, mp).applyMatrix4(mCam.matrixWorldInverse); clip.set(plane.normal.x, plane.normal.y, plane.normal.z, plane.constant);
    const pm = mCam.projectionMatrix, e = pm.elements; qv.set((Math.sign(clip.x) + e[8]) / e[0], (Math.sign(clip.y) + e[9]) / e[5], -1, (1 + e[10]) / e[14]); clip.multiplyScalar(2 / clip.dot(qv)); e[2] = clip.x; e[6] = clip.y; e[10] = clip.z + 1 - 0.003; e[14] = clip.w;
    const cut = statics.map((o) => o.visible); cull(mCam.position, Math.min(reach, 420));
    const was = hideInMirror.map((o) => o.visible); hideInMirror.forEach((o) => (o.visible = false));
    const rt = renderer.getRenderTarget(); renderer.setRenderTarget(mirror); renderer.clear(); renderer.render(scene, mCam); renderer.setRenderTarget(rt);
    hideInMirror.forEach((o, i) => (o.visible = was[i])); statics.forEach((o, i) => (o.visible = cut[i]));
  }
  function cull(p, R) { for (const o of statics) { const s = o.geometry.boundingSphere; o.visible = Math.hypot(s.center.x - p.x, s.center.z - p.z) - s.radius < R; } }

  // ---- placing
  const o = {}, o2 = {}, e = new THREE.Euler(0, 0, 0, 'YXZ'), W3 = new THREE.Vector3(), mI = new THREE.Matrix4(), qI = new THREE.Quaternion(), one = new THREE.Vector3(1, 1, 1), tc = new THREE.Color();
  function seat(root, path, s, x, rel, lean = 0, lift = 0) {
    sample(path, s, o); const h = o.h + rel;
    root.position.set(o.x + Math.cos(o.h) * x, o.y - Math.sin(o.cam) * x + lift, o.z + Math.sin(o.h) * x);
    root.rotation.set(Math.atan(o.g) * Math.cos(rel), -h, -o.cam * Math.cos(rel) - lean, 'YXZ');
    return o;
  }
  function light(v, path, s, x, S, studio = 0) {
    const m = v.mat ? v.mat.uniforms : v.uniforms; sample(path, s, o2);
    m.uRp.value.set(o2.x, o2.y, o2.z); m.uRd.value.set(Math.sin(o2.h), -Math.cos(o2.h)); m.uRs.value.set(s, 0, o2.wl, lampGap(path)); m.uRc.value.copy(lampK.c); m.uEnv.value.copy(lampK.env); m.uEnv.value.w = studio;
    m.uLamp.value = lampK.env.z > 0.5 ? 0.85 : 0.16 + 1.25 * lampAt(path, s, x, 0.8, o2.wl, o2.wr);
  }
  const BLACK = col('#ffffff'), shadow = (r, w, l, a = 0.86) => shades.add(r.position.x, r.position.y + 0.012, r.position.z, w, BLACK, a, l, -r.rotation.y, r.rotation.x);
  // What puts a car on the road: a faint wide shade, a dark one no wider than the car, and nearly black under each tyre where it touches.
  function plant(v) {
    const R = v.root, w = v.bike ? 0.75 : v.W * 2; R.updateMatrixWorld();
    if (v.bike) { const x = Math.sin(-R.rotation.z) * 0.55, c = Math.cos(R.rotation.y), n = -Math.sin(R.rotation.y); shades.add(R.position.x + c * x, R.position.y + 0.012, R.position.z + n * x, 0.95 + Math.abs(x) * 1.6, BLACK, 0.62, v.L * 1.2, -R.rotation.y, R.rotation.x); }
    else { shadow(R, w * 1.5, v.L * 1.24, 0.55); shadow(R, w * 1.2, v.L * 1.06, 0.95); shadow(R, w * 1.08, v.L * 1.02, 0.9); }
    for (const q of v.wheels) { W3.set(q.hub.position.x, 0.014, q.hub.position.z).applyMatrix4(R.matrixWorld); shades.add(W3.x, W3.y, W3.z, v.bike ? 0.46 : v.tw * 2.3, BLACK, v.bike ? 0.9 : 1, v.wr * (v.bike ? 2.6 : 2.1), -R.rotation.y, R.rotation.x); }
  }
  function tails(v, k, near) { // tail lamps and head lamps as soft light
    plant(v);
    for (const p of v.lamps.tail) for (const s of v.bike ? [1] : [-1, 1]) { W3.set(p[0] * s, p[1], p[2] + 0.05).applyMatrix4(v.body.matrixWorld); glows.add(W3.x, W3.y, W3.z, 0.7 + 1.5 * k, RED, 0.2 + 0.5 * k); }
    if (near) { W3.set(0, 0.03, v.L / 2 + 0.55).applyMatrix4(v.root.matrixWorld); pools.add(W3.x, W3.y, W3.z, v.W * 2.9, RED, 0.01 + 0.15 * k, 2.6, -v.root.rotation.y, v.root.rotation.x); }
    for (const p of v.lamps.head) for (const s of v.bike ? [1] : [-1, 1]) { W3.set(p[0] * s, p[1], p[2] - 0.08).applyMatrix4(v.body.matrixWorld); glows.add(W3.x, W3.y, W3.z, 1.5, WARM, 0.3); }
  }

  /** the exhaust on boost: a spike out of each pipe, white at the root, blue to a point, and its light on the road */
  function flame(v, k, live) {
    v.root.updateMatrixWorld(); const len = k * (live ? 0.8 + 0.4 * Math.random() : 1);
    for (const p of v.lamps.pipe) for (let i = 0; i < 9; i++) { const u = i / 8; W3.set(p[0], p[1], p[2] + 0.02 + u * 1.15 * len).applyMatrix4(v.body.matrixWorld); glows.add(W3.x, W3.y, W3.z, 0.17 * (1 - u) + 0.07, i < 2 ? HOT : BLUEF, i < 2 ? 0.45 : 0.75 - 0.35 * u); }
    if (live) { W3.set(0, 0.03, v.L / 2 + 1.5).applyMatrix4(v.root.matrixWorld); pools.add(W3.x, W3.y, W3.z, 3, BLUEF, 0.11 * len, 4.6, -v.root.rotation.y, v.root.rotation.x); }
  }

  // ---- camera state
  const cam = { yaw: 0, pitch: 0, fov: 60, dist: 6.4, look: 0, first: true, roll: 0, shake: 0, h: 2, was: false, kickT: -9 };
  const trav = { d: 0 }; let aspect = 1.7, clock = 0, flash = 0;
  const fovFor = (f) => (aspect < 1 ? clamp(2 * Math.atan(Math.tan((f * Math.PI) / 360) * Math.min(1.75, 1.15 / Math.pow(aspect, 0.72))) * (180 / Math.PI), f, 98) : aspect > 2 ? f * 0.94 : f);

  function chase(S, dt, fx) {
    const B = S.B, path = paths[S.pi], s = S.pi ? S.bs : S.d, mode = fx.cam, V = Math.abs(B.V);
    sample(path, path.closed ? s : clamp(s, 0, path.L), o);
    const hx = o.h, ahead = path.closed ? sample(path, s + 8 + V * 0.55, o2).h : sample(path, Math.min(path.L, s + 8 + V * 0.4), o2).h;
    const into = clamp(Math.atan2(Math.sin(ahead - hx), Math.cos(ahead - hx)), -0.7, 0.7);
    sample(path, s, o);
    const px = me.root.position.x, py = me.root.position.y, pz = me.root.position.z;
    if (cam.first) { cam.yaw = hx; cam.pitch = Math.atan(o.g); cam.look = 0; }
    const want = hx + B.phi * 0.8 + B.beta * 0.28;
    cam.yaw += Math.atan2(Math.sin(want - cam.yaw), Math.cos(want - cam.yaw)) * (cam.first ? 1 : ease(9, dt));
    cam.pitch += (Math.atan(o.g) - cam.pitch) * (cam.first ? 1 : ease(5, dt));
    cam.look += (into * 0.36 - cam.look) * ease(3.2, dt);
    const bike = me.bike, far = mode === 'far' ? 1.38 : 1, sp = clamp(V / 80, 0, 1.15);
    const distW = ((bike ? 4.9 : 6.1) + 1.1 * sp + clamp(B.long / 30, -0.4, 0.5) * 1.1 + (B.boosting ? 0.5 : 0)) * far;
    cam.dist += (distW - cam.dist) * (cam.first ? 1 : ease(5, dt));
    const fovW = (fx.full ? 56 + 19 * Math.pow(sp, 1.4) + (B.boosting ? 5 : 0) : 60 + 6 * sp) + (mode === 'bumper' ? 6 : 0);
    if (B.boosting && !cam.was && fx.full && clock - cam.kickT > 1.5) { cam.fov += 3; cam.kickT = clock; } cam.was = B.boosting; // one small punch as it lights
    cam.fov += (fovW - cam.fov) * (cam.first ? 1 : ease(4, dt));
    const hW = bike ? 2.15 - 0.35 * sp : 2.05 - 0.45 * sp; cam.h += (hW - cam.h) * (cam.first ? 1 : ease(4, dt)); // the lens sinks as you go faster, and the road rushes up
    cam.roll += (clamp(-B.lat / 26, -1, 1) * 0.022 - cam.roll) * ease(5, dt);
    cam.shake = fx.full ? S.shake : 0;
    const buzz = fx.full ? (S.kerb && V > 12 ? 0.012 : 0) + Math.max(0, sp - 0.75) * 0.012 : 0, t = clock;
    const jx = (Math.sin(t * 61) + Math.sin(t * 37.3)) * (cam.shake * 0.1 + buzz * 0.6), jy = (Math.sin(t * 53.7) + Math.sin(t * 83)) * (cam.shake * 0.09 + buzz * 0.5);
    const y = cam.yaw, sy = Math.sin(y), cy = -Math.cos(y), tp = Math.tan(cam.pitch);
    if (mode === 'bumper') {
      const l = bike ? 0.3 : 0.9, h = bike ? 1.35 : 1.02; const hh = hx + B.phi + B.beta * 0.6;
      camera.position.set(px + Math.sin(hh) * l, py + h + jy * 0.4 + B.heave, pz - Math.cos(hh) * l);
      camera.up.set(0, 1, 0); const ya = hh + cam.look * 0.8; camera.lookAt(px + Math.sin(ya) * 30, py + h - 0.9 + tp * 30, pz - Math.cos(ya) * 30); camera.rotateZ(cam.roll * 2.2 - (bike ? me.leanNow * 0.55 : 0));
    } else {
      const D = cam.dist, h = cam.h * (far > 1 ? 1.35 : 1);
      let cy0 = py + h - tp * D * 0.8 + jy; if (inTunnel(S.pi, S.d)) cy0 = Math.min(cy0, py + 4.4);
      camera.position.set(px - sy * D + jx * -cy, cy0, pz - cy * D + jx * sy);
      const ya = y + cam.look, L = 14; camera.up.set(0, 1, 0); camera.lookAt(px + Math.sin(ya) * L * 1.0 - sy * 2, py + 1.1 + tp * L + jy * 0.5, pz - Math.cos(ya) * L - cy * 2); camera.rotateZ(cam.roll);
    }
    cam.first = false; camera.fov = fovFor(cam.fov); if (lite && fx.frame) { camera.fov /= fx.frame.zoom; shift.x = fx.frame.x; shift.y = fx.frame.y; } else if (lite && aspect > 1.1) { shift.x = 0.21; shift.y = 0.02; } // the home page keeps its words on the left, so the car drives on the right (tall screens send their own frame)
  }
  /** a camera that looks at a point: used by the showroom and the closing shots */
  function orbitCam(p, az, el, dist, ty, fov, sx = 0, sy = 0) {
    camera.position.set(p.x + Math.sin(az) * Math.cos(el) * dist, p.y + ty + Math.sin(el) * dist, p.z - Math.cos(az) * Math.cos(el) * dist); camera.up.set(0, 1, 0); camera.lookAt(p.x, p.y + ty, p.z);
    camera.fov = fovFor(fov); shift.x = sx; shift.y = sy; // a shifted lens puts the car beside the panels without moving the camera
  }

  // ---------------------------------------------------------------- per frame
  const shift = { x: 0, y: 0 };
  let park = null; // the showroom or a closing shot: { at, kind, t }
  function district(S, dt) {
    const d = S.tunnel ? 'tunnel' : S.district === 'tunnel' ? 'docks' : S.district, k = dt > 0 ? ease(2.5, dt) : 1, E = ENV[d];
    lampK.c.lerp(LAMPC[d], k); lampK.env.x += (E[0] - lampK.env.x) * k; lampK.env.y += (E[1] - lampK.env.y) * k; lampK.env.z = S.tunnel ? 1 : 0;
  }
  const beaconsOn = (v, t) => { v.beacon(t); const y = 1.52, a = Math.sin(t * 14) > 0; W3.set(a ? -0.35 : 0.35, y, 0.45).applyMatrix4(v.body.matrixWorld); glows.add(W3.x, W3.y, W3.z, 5.5, a ? CR : CB, 1.1); pools.add(v.root.position.x, v.root.position.y + 0.04, v.root.position.z, 15, a ? CR : CB, 0.32, 15); };

  function update(sim, dt, fx) {
    const S = sim.S; clock += dt; U.uTime.value += dt; city.wheel.userData.spin.rotation.z += dt * 0.08; beacons.material.uniforms.uGain.value = 1 + 0.5 * Math.sin(clock * 2.2);
    glows.begin(); pools.begin(); shades.begin();
    if (fx.view === 'showroom') { showroom(dt, fx); finish(dt); return; }
    if (park) { closing(sim, dt, fx); finish(dt); return; }
    district(S, dt);
    const B = S.B, path = paths[S.pi], s = S.pi ? S.bs : S.d, play = sim.mode === 'play';
    // the hero car
    me.root.visible = fx.cam !== 'bumper' || !play;
    const lean = me.bike ? clamp(Math.atan(B.lat / 9.8 * 0.62), -0.95, 0.95) : 0; me.leanNow = (me.leanNow || 0) + (lean - (me.leanNow || 0)) * (dt ? ease(9, dt) : 1);
    seat(me.root, path, s, S.x, B.phi + B.beta, me.bike ? me.leanNow : 0);
    const steer = clamp(B.steer * 0.42 / (1 + Math.abs(B.V) * 0.012) - (B.drift ? B.beta * 0.9 : 0), -0.6, 0.6);
    me.pose(B.pitch * 1.25 + (me.bike && B.throttle > 0.8 && B.gear <= 2 && B.V > 4 ? 0.06 : 0), B.roll * 1.35, B.heave + (S.kerb && B.V > 8 ? Math.sin(clock * 70) * 0.008 : 0), steer, B.V * dt);
    me.ride(me.leanNow);
    light(me, path, s, S.x, S); me.brake(S.brakeLight ? 1 : 0); tails(me, S.brakeLight ? 1 : 0.12, true);
    // its headlights
    const R = me.root; W3.set(0, 0.62, -me.L / 2).applyMatrix4(R.matrixWorld); U.uHeadP.value.copy(W3); v1.set(0, -0.035, -1).transformDirection(R.matrixWorld); U.uHeadD.value.copy(v1); U.uHeadI.value = 1 - U.uDay.value * 0.7;
    const gl = GLOWS[cfg.glow]; if (gl && gl.color) pools.add(R.position.x, R.position.y + 0.05, R.position.z, me.W * 4.4, tc.set(gl.color), 0.5, me.L * 1.5, -R.rotation.y, R.rotation.x);
    if (B.boosting || B.kick > 0.02) flame(me, B.boosting ? 1 : 0.6, fx.full);
    // tyres: marks, smoke, spray
    const slide = clamp((B.drift ? 0.55 : 0) + B.under * 0.35 + (B.brake > 0.7 && B.V > 12 ? 0.3 : 0) + (S.count > 0 && (sim.input.up || sim.input.throttle > 0.6) ? 0.45 : 0), 0, 1), grid = S.count > 0;
    for (let k = 0; k < 2; k++) { W3.set((k ? 1 : -1) * (me.bike ? 0.02 : me.W - 0.12), 0.02, me.bike ? 0.7 : me.wheels[2].hub.position.z).applyMatrix4(R.matrixWorld); const h = o.h + B.phi; skids.lay(k, W3.x, W3.y, W3.z, Math.cos(h) * 0.12, Math.sin(h) * 0.12, dt > 0 && B.V > 3 ? slide * 0.6 : 0);
      if (grid) { if (dt > 0 && slide > 0.32 && Math.random() < dt * 14) { const g = (k ? 1 : -1) * (2 + Math.random() * 0.8), rx = Math.cos(o.h), rz = Math.sin(o.h); smoke.emit(W3.x + rx * (k ? 0.2 : -0.2), W3.y + 0.12, W3.z + rz * (k ? 0.2 : -0.2), rx * g, 0.35, rz * g, 0.4, 1.5, 0.52 * slide * 0.35 * 1.6, 1.0, 0.2, 0.2, 0.215); } } // standing still: a curl out to each side, never over the car
      else if (dt > 0 && slide > 0.32 && Math.random() < dt * 55) { const l = 0.06 + 0.14 * lampAt(path, s, S.x, 0.8, 7, 7) * 3; smoke.emit(W3.x, W3.y + 0.15, W3.z, (Math.random() - 0.5) * 1.6 + v1.x * B.V * 0.22, 0.7 + Math.random() * 0.6, (Math.random() - 0.5) * 1.6 + v1.z * B.V * 0.22, 0.6, 3.4, 0.52 * slide, 1.0 + Math.random() * 0.6, l * 1.5 + 0.05, l * 1.5 + 0.052, l * 1.5 + 0.062); }
      if (dt > 0 && B.V > 18 && !S.tunnel && Math.random() < dt * (S.wet ? 60 : 12)) smoke.emit(W3.x, W3.y + 0.1, W3.z, v1.x * B.V * 0.35, 0.9, v1.z * B.V * 0.35, 0.3, 1.9, S.wet ? 0.13 : 0.05, 0.5, 0.12, 0.13, 0.16); }
    if (S.wall && B.V > 8 && dt > 0 && Math.random() < dt * 90) spray(S.wall * me.W, 0.5, 2, B.V);
    if (play && S.hp < 0.35 && !lite && Math.random() < dt * 20) { W3.set(0, 0.85, -1.3).applyMatrix4(R.matrixWorld); smoke.emit(W3.x, W3.y, W3.z, v1.x * B.V * 0.4, 1.4, v1.z * B.V * 0.4, 0.3, 2.2, 0.3, 1, 0.07, 0.07, 0.08); }

    // the others
    for (let i = 0; i < rivals.length; i++) { const r = S.rivals[i], v = rivals[i]; v.root.visible = !!r && Math.abs(r.d - S.d) < 420; if (v.root.visible) { seat(v.root, main, r.d, r.x, Math.atan2(r.vx, Math.max(8, r.V)) + r.beta + r.yaw); v.pose(r.brake ? -0.02 : 0.008, r.roll * 1.3, 0, 0.1, r.V * dt); light(v, main, r.d, r.x, S); v.brake(r.brake ? 1 : 0); tails(v, r.brake ? 1 : 0.12, Math.abs(r.d - S.d) < 60); if (r.boost > 0) flame(v, 0.9, fx.full); } }
    for (let i = 0; i < cops.length; i++) {
      const c = S.cops[i], v = cops[i]; let st = null;
      if (!c && play && cfg.police !== false && !S.cops.length) { const ps = POLICE_POSTS.filter((p) => { const g = wrap(p.s - S.d); return g < 300 || g > LAP_LENGTH - 60; })[i]; if (ps) { sample(main, ps.s, o); st = { d: ps.s, x: ps.x * (o.wl - 1.35), V: 0, vx: 0, beta: 0, yaw: 0, roll: 0, parked: true }; } }
      const q = c || st; v.root.visible = !!q && !S.pi;
      if (v.root.visible) { seat(v.root, main, q.d, q.x, q.parked ? 0 : Math.atan2(q.vx, Math.max(8, q.V)) + q.beta + q.yaw); v.pose(0, q.roll, 0, 0, q.V * dt); light(v, main, q.d, q.x, S); v.brake(q.brake ? 1 : 0); tails(v, 0.1, false); if (c) beaconsOn(v, clock + i); else v.beacon(0); }
    }
    for (const k of KINDS) fleet[k].n = 0;
    for (const c of S.cars) {
      const f = fleet[c.kind]; const gap = c.d - S.d; if (f.n >= NT || gap > reach || gap < -70) continue;
      seat(ROOT, main, c.d, c.x, c.yaw); ROOT.updateMatrix(); f.im.setMatrixAt(f.n, ROOT.matrix); tc.set(TCOL[c.paint]); f.aI.setXYZW(f.n, tc.r, tc.g, tc.b, c.brake || (c.hit && Math.sin(clock * 9) > 0) ? 1 : 0); f.n++;
      ROOT.matrixWorld.copy(ROOT.matrix); if (gap < 130) shadow(ROOT, (c.kind === 'truck' ? 1.16 : 0.92) * 2.7, f.g.L * 1.2);
      for (const p of f.g.lamps.tail) for (const sg of p[0] < 0 || c.kind === 'van' || c.kind === 'truck' ? [1] : [-1, 1]) { W3.set(p[0] * sg, p[1], p[2] + 0.06).applyMatrix4(ROOT.matrix); glows.add(W3.x, W3.y, W3.z, 0.9 + (c.brake ? 0.9 : 0) + gap * 0.004, RED, 0.45 + (c.brake ? 0.6 : 0)); }
      if (gap > 0 && gap < 90) { W3.set(0, 0.03, f.g.L / 2 + 1.2).applyMatrix4(ROOT.matrix); pools.add(W3.x, W3.y, W3.z, 3.2, RED, c.brake ? 0.3 : 0.12, 3.4, -ROOT.rotation.y, ROOT.rotation.x); }
      W3.set(0, 0.05, -f.g.L / 2 - 6).applyMatrix4(ROOT.matrix); if (gap < 160) pools.add(W3.x, W3.y, W3.z, 6, WARM, 0.12, 13, -ROOT.rotation.y, ROOT.rotation.x);
    }
    for (const k of KINDS) { const f = fleet[k]; f.im.count = f.n; f.im.visible = f.n > 0; if (f.n) { f.im.instanceMatrix.needsUpdate = true; f.aI.needsUpdate = true; light(f.m, main, S.d + 14, 0, S); } }

    // your ghost: the same car, made of light
    const gp = play && sim.hasGhost() && !S.roll && S.count <= 0 && !S.done ? sim.ghostPose(S.lapT, GP) : null; // one lap long, so it sets off again every time you cross the line
    if (gp && !ghost) ghost = makeGhost();
    if (ghost) { ghost.visible = !!gp; if (gp) { seat(ghost, paths[gp.pi], gp.s, gp.x, gp.h); ghost.material.uniforms.uA.value = clamp(Math.hypot(ghost.position.x - R.position.x, ghost.position.z - R.position.z) / 12 - 0.3, 0, 1); } }

    // files and props
    let nf = 0;
    if (play || !lite) FILE_SPOTS.forEach((f, i) => {
      if (S.found.includes(i) || (sim.config.mode === 'trial' && play) || !play) return;
      sample(paths[f.p], f.s, o); const x = o.x + Math.cos(o.h) * f.x, z = o.z + Math.sin(o.h) * f.x, y = o.y - Math.sin(o.cam) * f.x; if (Math.hypot(x - R.position.x, z - R.position.z) > 420) return;
      mI.compose(v1.set(x, y + 1.25 + Math.sin(clock * 2.4 + i) * 0.12, z), qI.setFromEuler(e.set(0, clock * 1.8 + i, 0)), v2.set(1.15, 1.15, 1.15)); files.setMatrixAt(nf++, mI);
      glows.add(x, y + 1.3, z, 4.2, YEL, 0.42); pools.add(x, y + 0.04, z, 6, YEL, 0.5, 6); for (let k = 0; k < 5; k++) glows.add(x, y + 3 + k * 1.7, z, 1.6, YEL, 0.16 * (1 - k / 5));
    });
    files.count = nf; files.visible = nf > 0; if (nf) files.instanceMatrix.needsUpdate = true;
    for (const p of props) { const b = S.blocks[p.b.i]; sample(paths[b.p], b.s, o); const g = b.gone; p.m.visible = g < 1.6; if (!p.m.visible) continue; const fw = g * b.vs * 0.85, up = g * 7 - g * g * 9; p.m.position.set(o.x + Math.cos(o.h) * (b.x + b.vx * g * 3) + Math.sin(o.h) * fw, o.y + Math.max(0, up), o.z + Math.sin(o.h) * (b.x + b.vx * g * 3) - Math.cos(o.h) * fw); p.m.rotation.set(-g * 6, -o.h, b.vx * g * 3, 'YXZ'); }

    // the start lights
    if (play && S.count > -1 && wrap(S.d + 60) < 90) { sample(main, 0, o); const n = S.count > 0 ? Math.min(3, 4 - Math.ceil(S.count)) : 3, c = S.count > 0 ? RED : GREEN; for (let k = 0; k < n; k++) for (const w of [0]) glows.add(o.x + Math.cos(o.h) * (k - 1) * 1.7 - Math.sin(o.h) * 1.3, o.y + 6.35 + w, o.z + Math.sin(o.h) * (k - 1) * 1.7 + Math.cos(o.h) * 1.3, 3.2, c, 1.6); }

    chase(S, dt, fx);
    rain.vel.set(Math.sin(cam.yaw) * B.V, 0, -Math.cos(cam.yaw) * B.V); rain.mesh.visible = S.wetNow && !S.tunnel;
    finish(dt, path, s);
  }
  const ROOT = new THREE.Object3D(), GP = {}, GREEN = col('#2aff7a');
  function finish(dt, path, s) {
    camera.near = 0.12; if (shift.x || shift.y) camera.setViewOffset(1000 * aspect, 1000, -shift.x * 1000 * aspect, shift.y * 1000, 1000 * aspect, 1000); else if (camera.view) camera.clearViewOffset(); shift.x = shift.y = 0; camera.updateProjectionMatrix(); camera.updateMatrixWorld(); sky.position.copy(camera.position); sky.scale.setScalar(1);
    glows.end(); pools.end(); shades.end(); smoke.update(dt); sparks.update(dt);
    if (path) { sample(path, s, o); mp.set(o.x, o.y, o.z); const c = Math.cos(o.h), n = Math.sin(o.h); mn.set(n * -o.g + c * Math.sin(o.cam), 1, c * o.g + n * Math.sin(o.cam)).normalize(); }
    cull(camera.position, park || !path ? 2600 : reach);
  }
  const ghostMat = () => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uA: { value: 1 } }, vertexShader: 'varying vec3 vN, vP; void main(){ vec4 w = modelMatrix * vec4(position, 1.); vP = w.xyz; vN = mat3(modelMatrix) * normal; gl_Position = projectionMatrix * viewMatrix * w; }', fragmentShader: 'uniform float uA; varying vec3 vN, vP; void main(){ float f = pow(1. - abs(dot(normalize(vN), normalize(cameraPosition - vP))), 2.2); gl_FragColor = vec4(vec3(.25, .75, 1.) * (f * .9 + .05) * uA, 1.); }' });
  function makeGhost() { const m = new THREE.Mesh(me.root.children[0].children[0].geometry, ghostMat()); add(m); hideInMirror.push(m); return m; }
  function spray(x, y, n, V) { const R = me.root; v3.set(0, 0, -1).transformDirection(R.matrixWorld); for (let i = 0; i < n; i++) { W3.set(x, y * (0.4 + Math.random()), (Math.random() - 0.3) * 2).applyMatrix4(R.matrixWorld); sparks.emit(W3.x, W3.y, W3.z, v3.x * V * (0.35 + Math.random() * 0.4) + (Math.random() - 0.5) * 6, 1 + Math.random() * 4.5, v3.z * V * (0.35 + Math.random() * 0.4) + (Math.random() - 0.5) * 6, 0.25 + Math.random() * 0.45, R.position.y + 0.03); } }

  // ---------------------------------------------------------------- the showroom: the car on the lookout, the whole bay behind it
  const L0 = LOOKOUT, at = (u, f) => [L0.x + Math.cos(L0.h) * u + Math.sin(L0.h) * f, L0.y, L0.z + Math.sin(L0.h) * u - Math.cos(L0.h) * f];
  function standAt(v, x, y, z, h, S = null) { if (v === me) stageM.uniforms.uCar.value.set(x, y, z); v.root.visible = true; v.root.position.set(x, y, z); v.root.rotation.set(0, -h, v.bike ? 0.12 : 0, 'YXZ'); const m = v.mat.uniforms; m.uRp.value.set(x, y, z); m.uRd.value.set(Math.sin(h), -Math.cos(h)); m.uRc.value.copy(LAMPC.skyway); m.uEnv.value.set(0.6, 18, 0, S ? 0 : 1); m.uLamp.value = 0.75; m.uRs.value.set(0, 0, 7, 38); v.root.updateMatrixWorld(); }
  const hideOthers = () => { for (const v of [...rivals, ...cops]) v.root.visible = false; for (const k of KINDS) fleet[k].im.visible = false; files.visible = false; if (ghost) ghost.visible = false; if (tow) tow.root.visible = false; rain.mesh.visible = cfg.weather === 'rain'; };
  function showroom(dt, fx) {
    hideOthers(); U.uHeadI.value = 0; const p = at(0, 6); const h = L0.h + 2.55;
    standAt(me, p[0], p[1], p[2], h); me.pose(0, 0, 0, 0.32, 0); me.brake(0); tails(me, 0.05, false); me.leanNow = 0; me.ride(0);
    const az = fx.orbit != null ? fx.orbit : 0.55 + 0.42 * Math.sin(clock * 0.16 + 0.4), v = fx.frame || VF;
    orbitCam(me.root.position, h + az, me.bike ? 0.07 : 0.1, (me.bike ? 4.6 : 7.6) * (v.zoom || 1), me.bike ? 0.72 : 0.52, 34, v.x, v.y);
    mp.set(p[0], p[1], p[2]); mn.set(0, 1, 0);
  }
  const VF = { x: 0, y: 0, zoom: 1 };
  // ---------------------------------------------------------------- closing shots: where the car ended up
  function setOutro(kind) { park = kind ? { kind, t: 0, set: false } : null; if (!kind) { setTime(cfg.time); if (tow) tow.root.visible = false; cam.first = true; me.root.rotation.z = 0; } }
  function closing(sim, dt, fx) {
    const S = sim.S, K = park, first = !K.set; K.t += dt; hideOthers(); K.set = true; const f = fx.frame || VF; U.uHeadI.value = 0;
    me.root.visible = true; me.brake(0); me.ride(0); me.leanNow = 0;
    if (K.kind === 'win' || K.kind === 'lose' || K.kind === 'dawn') {
      if (first) setTime(K.kind === 'lose' ? 'midnight' : 'dawn', K.kind !== 'lose'); if (K.kind !== 'lose') rain.mesh.visible = false; lampK.env.set(0.4, 30, 0, 0); // the sunrise belongs to whoever got there first
      const p = at(-1.2, 9), h = L0.h - 0.5; standAt(me, p[0], p[1], p[2], h, S); me.pose(0, 0, 0, -0.3, 0); tails(me, 0.1, false);
      if (K.kind !== 'dawn') rivals.forEach((v, i) => { const lead = K.kind === 'lose' && i === 0, q = lead ? at(-7.4, 14.5) : K.kind === 'win' && i === 0 ? at(-6.2, 11.5) : at(5.6 + i * 3.4, 3.4 - i * 2.6); standAt(v, q[0], q[1], q[2], L0.h - 0.5 + i * 0.05, S); v.pose(0, 0, 0, 0, 0); v.brake(0); tails(v, 0.06, false); });
      const T = Math.min(1, K.t / 9), z = 1 - (1 - T) ** 3;
      orbitCam(me.root.position, h + Math.PI + 0.75 - 0.4 * z, 0.09 + 0.05 * z, (me.bike ? 6.4 : 8.8) * (f.zoom || 1) - 0.8 * z, 0.95, 42, f.x, f.y);
      mp.set(p[0], p[1], p[2]); mn.set(0, 1, 0);
    } else {
      const path = paths[S.pi], s = S.pi ? S.bs : S.d, x = S.x; district(S, 0);
      const wreck = K.kind === 'wreck';
      if (wreck) {
        if (!tow) { const m = dress(vehicleMaterial(), { body: '#d9d3c4', stripe: '#ffb000', trim: '#111', flake: 0 }); m.uniforms.uCol.value[SLOT.RED].set('#ff8a00'); m.uniforms.uMt.value[SLOT.HEAD].w = 1.4; tow = { root: new THREE.Group(), mat: m, uniforms: m.uniforms }; tow.root.add(new THREE.Mesh(buildTow(), m)); add(tow.root); }
        const tx = clamp(x, -2.4, 2.4); seat(me.root, path, s, tx, 0.0); me.pose(0.2, 0.02, 0.3, 0.2, 0); light(me, path, s, tx, S); me.root.updateMatrixWorld(); tails(me, 0.3 + 0.7 * (Math.sin(clock * 6) > 0), true);
        tow.root.visible = true; seat(tow.root, path, s + 7.4, tx, 0); tow.root.updateMatrixWorld(); light(tow, path, s + 7, tx, S); const a = Math.sin(clock * 7); tow.mat.uniforms.uMt.value[SLOT.RED].w = 0.8 + 3 * Math.max(0, a);
        W3.set(a > 0 ? -0.4 : 0.4, 2.7, -2.7).applyMatrix4(tow.root.matrixWorld); glows.add(W3.x, W3.y, W3.z, 6, AMBER, 0.5 + 0.7 * Math.abs(a)); pools.add(tow.root.position.x, tow.root.position.y + 0.05, tow.root.position.z, 18, AMBER, 0.35 * Math.abs(a), 18);
        if (Math.random() < dt * 16) { W3.set(0, 1.0, -1.4).applyMatrix4(me.root.matrixWorld); smoke.emit(W3.x, W3.y, W3.z, (Math.random() - 0.5) * 0.6, 1.2, (Math.random() - 0.5) * 0.6, 0.35, 2.4, 0.3, 1.9, 0.12, 0.115, 0.12); }
      } else {
        const tx = clamp(x, 0.8, 2); seat(me.root, path, s, tx, 0.22); me.pose(-0.01, 0, 0, 0.5, 0); light(me, path, s, tx, S); tails(me, 0.3, true);
        [[3.1, -3.7, 0.62], [-5.4, -2.7, 0.2]].forEach(([ds, ox, rel], i) => { const v = cops[i]; if (!v) return; v.root.visible = true; seat(v.root, path, path.closed ? s + ds : clamp(s + ds, 0, path.L), tx + ox, rel); v.pose(0, 0, 0, 0.3, 0); light(v, path, s, tx, S); v.root.updateMatrixWorld(); tails(v, 0.1, false); beaconsOn(v, clock + i * 0.8); });
      }
      sample(path, s, o); const T = Math.min(1, K.t / 10), z = 1 - (1 - T) ** 3;
      orbitCam(me.root.position, o.h + (wreck ? Math.PI + 0.95 - 0.25 * z : 0.75 + 0.3 * z), 0.1 + 0.03 * z, (me.bike ? 7.4 : 9.4) * (f.zoom || 1), 1.0, 44, f.x, f.y);
      if (inTunnel(S.pi, S.d)) camera.position.y = Math.min(camera.position.y, o.y + 4.5);
      camera.updateMatrixWorld(); mp.set(o.x, o.y, o.z); mn.set(0, 1, 0);
    }
  }

  function burst(type, x, ev = {}) {
    const S = ev.S; const V = S ? S.B.V : 20;
    if (type === 'hit') spray(clamp((ev.x ?? 0) - (S ? S.x : 0), -1, 1), 0.6, Math.round(6 + 26 * (ev.sev || 0.3)), V);
    else if (type === 'wall') spray(ev.side * me.W, 0.6, Math.round(5 + 26 * (ev.sev || 0.3)), V);
    else if (type === 'smash') { const R = me.root.position; for (let i = 0; i < 10; i++) smoke.emit(R.x, R.y + 0.8, R.z, (Math.random() - 0.5) * 6 + V * 0.3 * Math.sin(cam.yaw), Math.random() * 2, (Math.random() - 0.5) * 6 - V * 0.3 * Math.cos(cam.yaw), 0.4, 2, 0.3, 0.8, 0.2, 0.14, 0.09); }
    else if (type === 'file') { const R = me.root.position; for (let i = 0; i < 24; i++) sparks.emit(R.x, R.y + 1, R.z, (Math.random() - 0.5) * 8 + V * Math.sin(cam.yaw), 2 + Math.random() * 5, (Math.random() - 0.5) * 8 - V * Math.cos(cam.yaw), 0.5 + Math.random() * 0.3, R.y); }
  }

  return {
    scene, camera, update, applyConfig, applyQuality, burst, renderMirror, setOutro, outro: () => park && park.kind,
    snap() { cam.first = true; skids.clear(); smoke.clear(); },
    time: () => look, sizeMirror,
    resize(w, h) { aspect = w / h; camera.aspect = aspect; camera.updateProjectionMatrix(); },
    precompile() { for (const v of [...rivals, ...cops]) v.root.visible = true; for (const p of props) p.m.visible = true; renderer.compile(scene, camera); for (const v of [...rivals, ...cops]) v.root.visible = false; },
    dispose() { scene.traverse((m) => { m.geometry?.dispose?.(); const a = m.material; if (a) (Array.isArray(a) ? a : [a]).forEach((k) => k.dispose()); }); atlas.tex.dispose(); mirror?.dispose(); },
  };
}
export { lerp };
