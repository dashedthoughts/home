// THE YARD: many buildings from few models. Every building in Tokyo's streets is one of about thirty, built once near and once
// far, and set down again and again as instances. Before each picture is drawn (the view, then the wet road's mirror of it) the
// yard walks its list once and hands the graphics card only what that lens can see: near ones in full, the rest plain.
//   const yard = createYard(add);
//   const k = yard.kind(near, far, { w, d, h })     near, far: kit parts (kit/fronts.js, houses.js). Face at z = 0, body behind
//                                                 a fourth argument leaves the soft light out of the far one: a draw call saved
//   yard.put(k, x, y, z, face, sx)                  face: the heading its front looks along; sx stretches its width to fit the lot
//   yard.thing(object, { x, z, r, far, mfar })      anything else: seen within `far` metres, in puddles within `mfar` (0 never)
//   yard.open()                                     once, when everything is placed
import * as THREE from 'three';
import { roadUniforms } from '../lib.js';
import { paths } from '../../track/circuit.js';
import { soon } from '../dock.js';

/** which picture is being taken. rear: the one behind the car, for the mirrors, a hand high on the glass: plain walls, no people, nothing small, nothing far */
export const pass = { rear: false };
export function createYard(add, { near = 35, far = 400, puddle = 150 } = {}) {
  const kinds = [], things = [], eye = new THREE.Vector3(), main = new THREE.Vector3(0, -1e5, 0), F = new THREE.Frustum(), M = new THREE.Matrix4(), ball = new THREE.Sphere(), mid = new THREE.Vector3(1e9, 0, 0), NEAREST = near, REACH = Math.max(far, 200, puddle), STEP = 40; let n = 0, close = [];
  const seen = () => { for (let i = 0; i < 4; i++) if (F.planes[i].distanceToPoint(ball.center) < -ball.radius) return false; return true; };
  const yard = {
    eye: main,      // where the lens was last time
    kind(hi, lo, { w, d, h }, bareFar = false) { const k = { hi, lo, bareFar, w, d, h, r: Math.hypot(w / 2 + 2.4, d / 2, h / 2 + 2), at: [], im: [] }; kinds.push(k); return k; },
    put(k, x, y, z, face, sx = 1) { n++; const m = new THREE.Matrix4().makeRotationY(Math.PI - face); if (sx !== 1) m.scale(new THREE.Vector3(sx, 1, 1)); k.at.push({ m: m.setPosition(x, y, z), x: x - Math.sin(face) * k.d / 2, y: y + k.h / 2, z: z + Math.cos(face) * k.d / 2, fx: Math.sin(face), fz: -Math.cos(face), g: y }); },
    thing(o, { x, z, r = 20, far: f = 400, mfar = 90, mirror = true } = {}) { if (!o.parent) add(o, { mirror }); things.push({ o, x, z, r, far: f, mfar }); return o; },
    get count() { return n; }, kinds,
    open() {
      for (const k of kinds) {
        if (!k.at.length) continue; const N = k.at.length, due = (e) => { let d = 1e9; for (const p of k.at) d = Math.min(d, soon(p.x, p.z, k.r, e)); return d; }, dueNear = (e) => Math.max(0, due(e) - NEAREST); // how many metres until one of them is wanted (warm.js)
        for (const near of [true, false]) { let share = null; for (const m of (near ? k.hi : k.lo).group.children) { if (!near && k.bareFar && m.renderOrder > 0) continue; const im = new THREE.InstancedMesh(m.geometry, m.material, N); if (share) im.instanceMatrix = share; else share = im.instanceMatrix.setUsage(THREE.DynamicDrawUsage); im.frustumCulled = false; im.count = 0; im.visible = false; im.matrixAutoUpdate = false; im.renderOrder = m.renderOrder; im.userData.due = near ? dueNear : due; k.im.push({ im, near, halo: m.renderOrder > 0 }); add(im); } }
        k.A = k.im.find((q) => q.near)?.im.instanceMatrix; k.B = k.im.find((q) => !q.near)?.im.instanceMatrix; k.about = [];
      }
      return sort; // to be called before every picture that is drawn
    },
  };
  /** the whole town is only gone through every forty metres: what cannot come into sight before then is left out until then */
  function roundUp() {
    mid.copy(eye); close = []; for (const t of things) { if (Math.hypot(t.x - eye.x, t.z - eye.z) - t.r < Math.max(t.far, t.mfar) + STEP) close.push(t); else t.o.visible = false; }
    for (const k of kinds) if (k.about) { k.about.length = 0; for (const p of k.at) if (Math.hypot(p.x - eye.x, p.z - eye.z) - k.r < REACH + STEP) k.about.push(p); }
  }
  function sort(gl, cam) {
    const wet = roadUniforms.uMirror.value > 0.5, rt = gl.getRenderTarget(), pud = wet && !!rt && rt.texture === roadUniforms.tMirror.value;
    const back = pass.rear && !pud, N = pud || back ? 0 : wet ? near : near * 0.45, R = pud ? puddle : back ? 200 : wet ? far : far * 0.62;
    eye.setFromMatrixPosition(cam.matrixWorld); if (!pud) main.copy(eye); F.setFromProjectionMatrix(M.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
    if (Math.hypot(eye.x - mid.x, eye.z - mid.z) > STEP) roundUp();
    for (const t of close) { const q = Math.hypot(t.x - eye.x, t.z - eye.z) - t.r; t.o.visible = pud ? t.mfar > 0 && q < t.mfar : back ? (t.mfar >= 100 || t.floor) && q < Math.min(200, t.far * 0.62) : q < (wet ? t.far : t.far * 0.62); }
    for (const k of kinds) {
      if (!k.im.length) continue; let a = 0, b = 0; const { A, B } = k; ball.radius = k.r;
      for (const p of k.about) { const q = Math.hypot(p.x - eye.x, p.z - eye.z) - k.r; if (q > R) continue; if (q > 40 && eye.y < p.g + 6 && (eye.x - p.x) * p.fx + (eye.z - p.z) * p.fz < -k.d) continue; /* from the pavement you never see the back of the next street */ ball.center.set(p.x, p.y, p.z); if (!seen()) continue; if (q < N && A) A.array.set(p.m.elements, 16 * a++); else B.array.set(p.m.elements, 16 * b++); }
      if (A && a) { A.clearUpdateRanges(); A.addUpdateRange(0, a * 16); A.needsUpdate = true; } if (b) { B.clearUpdateRanges(); B.addUpdateRange(0, b * 16); B.needsUpdate = true; }
      for (const q of k.im) { q.im.count = q.near ? a : b; q.im.visible = q.im.count > 0 && !((pud || back) && q.halo); }
    }
  }
  return yard;
}

// ---------------------------------------------------------------- what the lights do to the ground
const grid = (n, f) => { const g = new THREE.InstancedBufferGeometry(), q = new THREE.PlaneGeometry(1, 1); g.index = q.index; g.setAttribute('position', q.attributes.position); g.setAttribute('uv', q.attributes.uv); for (const [k, s] of f) g.setAttribute(k, new THREE.InstancedBufferAttribute(new Float32Array(n * s), s)); g.instanceCount = n; g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e5); return g; };
/** Which way the road lies from here and how far off its edge is: finds [nx, nz, metres], or no edge at all if there is none within 30 m (or this stands on it) */
function kerbs(by) {
  const at = new Map(), C = 32, key = (i, j) => i * 8192 + j; for (const p of paths) { const st = Math.max(1, Math.round(6 / p.ds)); for (let i = 0; i < p.n; i += st) { const k = key(Math.floor(p.X[i] / C), Math.floor(p.Z[i] / C)); if (!at.has(k)) at.set(k, []); at.get(k).push(p, i); } }
  return (x, y, z) => { let best = 30, nx = 0, nz = 0, off = -99, whose = null; const a = Math.floor(x / C), b = Math.floor(z / C);
    for (let i = a - 1; i <= a + 1; i++) for (let j = b - 1; j <= b + 1; j++) { const l = at.get(key(i, j)); if (l) for (let q = 0; q < l.length; q += 2) { const p = l[q], n = l[q + 1], dx = x - p.X[n], dz = z - p.Z[n]; if (Math.abs(y - p.Y[n]) > 2.5) continue; const c = Math.cos(p.H[n]), s = Math.sin(p.H[n]), u = dx * c + dz * s; if (Math.abs(dz * c - dx * s) > 7) continue; const e = Math.abs(u) - (u < 0 ? p.WL[n] : p.WR[n]); if (e < best) { best = e; const g = u < 0 ? 1 : -1; nx = c * g; nz = s * g; off = e; whose = p; } } }
    if (by && whose !== by) return null; return off > 0 ? [nx, nz, off] : [0, 0, -99]; };
}
/** Pools of colour on the wet ground, and, where the machine has no mirror to spare, the long streaks a lamp draws towards you.
 *  pools: [{ x, y, z, h, w, d, c: [r, g, b], live }]   lamps: [{ x, y, z, lo, hi, w, c, live }]. live: { color, strength } read every frame */
export function groundLight({ pools, lamps: all, uniforms, COMMON, sum = 16, dry = 1, by = null }) { // sum: how much light ninety metres of street may lay down in all. dry: how much of a streak is left when it does not rain. by: only lamps that stand beside this road
  // a street of six hundred signs must not add up to a white road: only the strongest few of every thirty metres lay a streak, fainter where they stand thick
  const near = new Map(), cell = (x, z) => Math.floor(x / 30) * 4096 + Math.floor(z / 30), power = (p) => Math.max(...p.c) * p.w, kerb = kerbs(by); for (const p of all) { if (by && !kerb(p.x, p.y, p.z)) continue; const k = cell(p.x, p.z); if (!near.has(k)) near.set(k, []); near.get(k).push(p); }
  for (const l of near.values()) { l.sort((a, b) => power(b) - power(a)); l.length = Math.min(l.length, 6); l.sum = l.reduce((n, p) => n + power(p), 0); }
  const lamps = [...near.values()].flat(), thin = lamps.map((p) => { let n = 0; for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) n += near.get(cell(p.x + i * 30, p.z + j * 30))?.sum || 0; return Math.min(1, sum / Math.max(n, 0.01)); });
  const out = [], P = grid(pools.length, [['iP', 4], ['iS', 2], ['iC', 3]]), L = grid(lamps.length, [['iP', 4], ['iS', 2], ['iC', 3], ['iK', 3]]);
  pools.forEach((p, i) => { P.attributes.iP.setXYZW(i, p.x, p.y, p.z, p.h || 0); P.attributes.iS.setXY(i, p.w, p.d); P.attributes.iC.setXYZ(i, ...p.c); });
  lamps.forEach((p, i) => { L.attributes.iP.setXYZW(i, p.x, p.y, p.z, p.lo); L.attributes.iS.setXY(i, p.hi, p.w); L.attributes.iC.setXYZ(i, ...p.c.map((v) => v * thin[i])); L.attributes.iK.setXYZ(i, ...kerb(p.x, p.y, p.z)); });
  const base = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8, uniforms };
  const a = new THREE.Mesh(P, new THREE.ShaderMaterial({ ...base,
    vertexShader: /* glsl */ `attribute vec4 iP; attribute vec2 iS; attribute vec3 iC; varying vec3 vC; varying vec2 vUv; varying vec3 vWp;
      void main(){ float c = cos(iP.w), s = sin(iP.w); vec2 q = position.xy * iS * 2.; vWp = iP.xyz + vec3(c * q.x + s * q.y, 0., s * q.x - c * q.y); vC = iC; vUv = position.xy * 2.; if (distance(iP.xyz, cameraPosition) > 340.) vWp = vec3(0., -900., 0.); gl_Position = projectionMatrix * viewMatrix * vec4(vWp, 1.); }`,
    fragmentShader: /* glsl */ `${COMMON} uniform float uNeon; varying vec3 vC; varying vec2 vUv; varying vec3 vWp;
      void main(){ float a = max(0., 1. - length(vUv)); if (a <= 0.) discard; a = a * a * (3. - 2. * a); float d = distance(vWp, cameraPosition), k = uFogD * d, g = mix(1., .55 + .9 * vn(vWp.xz * .55), smoothstep(90., 10., d)); vec3 c = max(vec3(0.), mix(vec3(dot(vC, vec3(.33))), vC, 1.3)); gl_FragColor = vec4(c * a * g * uNeon * (.8 + .5 * uWet) * exp(-k * k - k * .35), 1.); }` }));
  const b = new THREE.Mesh(L, new THREE.ShaderMaterial({ ...base,
    vertexShader: /* glsl */ `attribute vec4 iP; attribute vec2 iS; attribute vec3 iC, iK; uniform float uMirror; varying vec3 vC; varying vec2 vUv; varying vec3 vWp, vK;
      void main(){ vec2 to = cameraPosition.xz - iP.xz; float D = length(to), hc = max(.3, cameraPosition.y - iP.y); to /= max(D, .1); float t0 = D * iP.w / (hc + iP.w), t1 = D * iS.x / (hc + iS.x), y = position.y + .5;
        vec2 q = iP.xz + to * mix(t0 * .92, min(t1 * 1.08, D - 1.), y) + vec2(-to.y, to.x) * position.x * iS.y * mix(1.4, 1., y) * mix(.6, 1., uMirror); vWp = vec3(q.x, iP.y, q.y);
        float g = smoothstep(4., 14., D) * smoothstep(330., 240., D) * mix(1., smoothstep(130., 200., D) * .035, uMirror); float gm = (iC.r + iC.g + iC.b) / 3.; vC = mix(max(vec3(0.), mix(vec3(gm), iC, 2.)) * 1., iC, uMirror) * g; vC *= mix(mix(.2, 1., smoothstep(1.35, 2., hc)), 1., uMirror); vUv = vec2(position.x * 2., y); vK = vec3(dot(q - iP.xz, iK.xy) - iK.z, length(q - iP.xz), fract(iP.x * .137 + iP.z * .291)); if (g < .01 || cameraPosition.y > iP.y + 14.) vWp.y = -900.; gl_Position = projectionMatrix * viewMatrix * vec4(vWp, 1.); }`,
    fragmentShader: /* glsl */ `${COMMON} uniform float uNeon; varying vec3 vC; varying vec2 vUv; varying vec3 vWp, vK; // past the kerb, metres from the lamp, which one
      void main(){ vec3 v = vWp - cameraPosition; float d = length(v), k = uFogD * d, fr = .1 + .6 * spow(1. - clamp(-v.y / d, 0., 1.), 4.) * smoothstep(130., 25., d), rip = mix(.5, vn(vec2(vK.y * .55, vK.z * 97.)), .6 * smoothstep(60., 12., d)); // broken along its own length only. Anything that changes across the view draws dark lines towards the eye
        float a = exp(-sq(vUv.x * 1.5)) * (1. - sq(vUv.x)) * smoothstep(0., .12, vUv.y) * smoothstep(1., .55, vUv.y) * smoothstep(.05, .85, rip + .16) * smoothstep(-.1, .8, vK.x); gl_FragColor = vec4(vC * a * fr * uNeon * (.25 + .9 * uWet) * (1. + .7 * uRain) * mix(${dry.toFixed(2)}, 1., uRain) * exp(-k * k - k * .35), 1.); }` }));
  a.renderOrder = 2; b.renderOrder = 3; for (const m of [a, b]) { m.frustumCulled = false; m.matrixAutoUpdate = false; if (m.geometry.instanceCount) out.push(m); }
  const live = []; pools.forEach((p, i) => { if (p.live) live.push([P.attributes.iC, i, p]); }); lamps.forEach((p, i) => { if (p.live) live.push([L.attributes.iC, i, { live: p.live, k: p.k * thin[i] }]); });
  return { meshes: out, update() { for (const [at, i, p] of live) { const c = p.live.color; at.setXYZ(i, c[0] * p.k, c[1] * p.k, c[2] * p.k); at.needsUpdate = true; } } };
}
