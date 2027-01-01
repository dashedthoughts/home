// THE YARD: many buildings from few models. Every building in Tokyo's streets is one of about thirty, built once near and once
// far, and set down again and again as instances. Before each picture is drawn (the view, then the wet road's mirror of it) the
// yard walks its list once and hands the graphics card only what that lens can see: near ones in full, the rest plain.
//   const yard = createYard(add);
//   const k = yard.kind(near, far, { w, d, h })     near, far: kit parts (kit/fronts.js, houses.js). Face at z = 0, body behind
//                                                 a fourth argument leaves the soft light out of the far one: a draw call saved
//   yard.put(k, x, y, z, face, sx)                  face: the heading its front looks along; sx stretches its width to fit the lot
//   yard.thing(object, { x, z, r, far, mfar })      anything else: seen within `far` metres, in puddles within `mfar` (0 never)
//   yield* yard.open()                              once, when everything is placed
import * as THREE from 'three';
import { roadUniforms } from '../lib.js';
import { paths } from '../../track/circuit.js';
import { soon } from '../dock.js';
import { stretches } from '../bundle.js';
import { fresh } from '../fx.js';

/** which picture is being taken. rear: the one behind the car, for the mirrors, a hand high on the glass: plain walls, no people, nothing small, nothing far */
export const pass = { rear: false };
const flat = (x, z) => Math.sqrt(x * x + z * z); // Math.hypot leaves something behind to be swept up, every time: too much for what is asked thousands of times a picture
export function createYard(add, { near = 35, far = 400, puddle = 150, joined = false } = {}) {
  const kinds = [], far_ = [], halos = [], things = [], eye = new THREE.Vector3(), main = new THREE.Vector3(0, -1e5, 0), F = new THREE.Frustum(), M = new THREE.Matrix4(), ball = new THREE.Sphere(), mid = new THREE.Vector3(1e9, 0, 0), NEAREST = near, REACH = Math.max(far, 200, puddle), STEP = 40; let n = 0, close = [];
  const seen = () => { for (let i = 0; i < 4; i++) if (F.planes[i].distanceToPoint(ball.center) < -ball.radius) return false; return true; };
  const yard = {
    eye: main,      // where the lens was last time
    kind(hi, lo, { w, d, h }, bareFar = false) { const k = { hi, lo, bareFar, w, d, h, r: Math.hypot(w / 2 + 2.4, d / 2, h / 2 + 2), at: [], im: [] }; kinds.push(k); return k; },
    put(k, x, y, z, face, sx = 1) { n++; const m = new THREE.Matrix4().makeRotationY(Math.PI - face); if (sx !== 1) m.scale(new THREE.Vector3(sx, 1, 1)); k.at.push({ m: m.setPosition(x, y, z), x: x - Math.sin(face) * k.d / 2, y: y + k.h / 2, z: z + Math.cos(face) * k.d / 2, fx: Math.sin(face), fz: -Math.cos(face), g: y }); },
    thing(o, { x, z, r = 20, far: f = 400, mfar = 90, mirror = true } = {}) { if (!o.parent) add(o, { mirror }); things.push({ o, x, z, r, far: f, mfar }); return o; },
    get count() { return n; }, kinds,
    /** the far forms joined to a few meshes: only their numbers, so it can be done anywhere */ *join() { return joined ? yield* join() : null; },
    *open(shells = null) {
      if (joined) for (const s of shells || (yield* join())) { shell(s); yield; } let since = 0;
      for (const k of kinds) {
        if (!k.at.length) continue; if (since++ % 6 === 5) yield; const N = k.at.length, due = (e) => { let d = 1e9; for (const p of k.at) d = Math.min(d, soon(p.x, p.z, k.r, e)); return d; }, dueNear = (e) => Math.max(0, due(e) - NEAREST); // how many metres until one of them is wanted (warm.js)
        for (const near of [true, false]) { let share = null; for (const m of (near ? k.hi : k.lo).group.children) { if (!near && k.bareFar && m.renderOrder > 0) continue; const im = new THREE.InstancedMesh(m.geometry, m.material, N); if (share) im.instanceMatrix = share; else share = im.instanceMatrix.setUsage(THREE.DynamicDrawUsage); im.frustumCulled = false; im.count = 0; im.visible = false; im.matrixAutoUpdate = false; im.renderOrder = m.renderOrder; im.userData.due = near ? dueNear : due; im.userData.kind = k; /* where they all stand, for the sun (sun.js) */ k.im.push({ im, near, halo: m.renderOrder > 0 }); add(im); } }
        k.A = k.im.find((q) => q.near)?.im.instanceMatrix; k.B = k.im.find((q) => !q.near)?.im.instanceMatrix; k.about = []; k.glows = k.im.some((q) => !q.near && q.halo);
      }
      return sort; // to be called before every picture that is drawn
    },
  };
  /** The far form of a building is a plain box with a picture of a front on it. Thirty of them down a street, each set down as often as it stands there, were
   *  twenty draw calls. So all far forms of one part of town lie in a few meshes, corners at their addresses, and the ones in sight are drawn together (bundle.js). Each house
   *  is still drawn the old way until its mesh is across (warm.js: mask 0), so nothing is ever missing and nobody waits for them: they are handed over last. A mesh is at most
   *  MOST bytes, for one that is under way holds up whatever comes next. Not for small cards: it costs them forty megabytes */
  function* join() {
    const out = [], MOST = 4e6, parts = new Map(), P = new THREE.Vector3(), R = new THREE.Matrix3();
    for (const [ki, k] of kinds.entries()) { const m = k.lo.group.children.filter((q) => !(q.renderOrder > 0)); if (m.length !== 1 || !m[0].geometry.index || m[0].geometry.attributes.aK?.itemSize !== 4 || m[0].matrixAutoUpdate && !m[0].matrix.equals(m[0].matrixWorld)) continue; for (const [pi, p] of k.at.entries()) { const c = m[0].material.uuid; if (!parts.has(c)) parts.set(c, []); parts.get(c).push([k, p, m[0], ki, pi]); } }
    /** halves, across the longer side, until each is small enough: neighbours stay together */
    const heavy = (l) => l.reduce((n, [, , { geometry: g }]) => { n += g.index.count * 4; for (const k in g.attributes) n += g.attributes[k].array.byteLength; return n; }, 0);
    const split = (l) => { if (l.length < 2 || heavy(l) <= MOST) return [l]; const span = (k) => Math.max(...l.map((q) => q[1][k])) - Math.min(...l.map((q) => q[1][k])), k = span('x') > span('z') ? 'x' : 'z'; l.sort((a, b) => a[1][k] - b[1][k]); const h = l.length >> 1; return [...split(l.slice(0, h)), ...split(l.slice(h))]; };
    for (const list of [...parts.values()].flatMap(split)) {
      list.sort((a, b) => a[1].x + a[1].z - b[1].x - b[1].z); let points = 0, corners = 0; for (const [, , m] of list) { points += m.geometry.attributes.position.count; corners += m.geometry.index.count; }
      const g = new THREE.BufferGeometry(), first = list[0][2].geometry.attributes, J = new Uint32Array(corners), who = new Int32Array(list.length * 4); let v = 0, i = 0, n = 0, reach = 0; const mid = new THREE.Vector3(); yield;
      for (const k in first) g.setAttribute(k, new THREE.BufferAttribute(new first[k].array.constructor(points * first[k].itemSize), first[k].itemSize, first[k].normalized)); g.setIndex(new THREE.BufferAttribute(J, 1)); const A = g.attributes, X = A.position.array, Y = A.normal.array, Z = A.aK.array, w = A.normal.itemSize;
      for (const [, p, m, ki, pi] of list) {
        const G = m.geometry, c = G.attributes.position.count, I = G.index.array, e = p.m.elements, own = Math.floor(e[12] * 3.1 + e[14] * 7.7); for (const k in first) A[k].array.set(G.attributes[k].array, v * first[k].itemSize); R.setFromMatrix4(p.m);
        for (let q = v; q < v + c; q++) { P.fromArray(X, q * 3).applyMatrix4(p.m).toArray(X, q * 3); P.set(Y[q * w], Y[q * w + 1], Y[q * w + 2]).applyMatrix3(R).normalize(); Y[q * w] = P.x * 127; Y[q * w + 1] = P.y * 127; Y[q * w + 2] = P.z * 127; if (Z[q * 4] === 5) { Z[q * 4] = 15; Z[q * 4 + 1] = (((Z[q * 4 + 1] + own) % 251) + 251) % 251; } }
        for (let q = 0; q < I.length; q++) J[i + q] = I[q] + v; who.set([ki, pi, i, I.length], n * 4); v += c; i += I.length; if (!(++n % 12)) yield;
      }
      for (const [k, p] of list) mid.add(P.set(p.x, p.y, p.z).divideScalar(list.length)), void k; for (const [k, p] of list) reach = Math.max(reach, mid.distanceTo(P.set(p.x, p.y, p.z)) + k.r); g.boundingSphere = new THREE.Sphere(mid, reach); out.push({ g, who }); yield;
    }
    return out;
  }
  function shell({ g, who }) {
      const mesh = new THREE.Mesh(g, kinds[who[0]].lo.group.children.find((q) => !(q.renderOrder > 0)).material), list = [], S = stretches(mesh, who.length / 4); for (let q = 0; q < who.length; q += 4) { const k = kinds[who[q]], p = k.at[who[q + 1]]; p.shell = S; p.at = mesh; p.i = who[q + 2]; p.n = who[q + 3]; list.push([k, p]); }
      mesh.name = 'shells'; mesh.frustumCulled = false; mesh.visible = false; mesh.layers.mask = 0; /* until warm.js has met it and handed it over */ mesh.matrixAutoUpdate = false; mesh.userData.due = (e) => { let d = 1e9; for (const [k, p] of list) d = Math.min(d, soon(p.x, p.z, k.r, e)); return d + 600; }; far_.push(S); add(mesh);
  }
  /** the whole town is only gone through every forty metres: what cannot come into sight before then is left out until then */
  function roundUp() {
    mid.copy(eye); close = []; for (const t of things) { if (flat(t.x - eye.x, t.z - eye.z) - t.r < Math.max(t.far, t.mfar) + STEP) close.push(t); else t.o.visible = false; }
    for (const k of kinds) if (k.about) { k.about.length = 0; for (const p of k.at) if (flat(p.x - eye.x, p.z - eye.z) - k.r < REACH + STEP) k.about.push(p); }
  }
  function sort(gl, cam) {
    const wet = roadUniforms.uMirror.value > 0.5, rt = gl.getRenderTarget(), pud = wet && !!rt && rt.texture === roadUniforms.tMirror.value;
    const back = pass.rear && !pud, N = pud || back ? 0 : wet ? near : near * 0.45, R = pud ? puddle : back ? 200 : wet ? far : far * 0.62;
    eye.setFromMatrixPosition(cam.matrixWorld); if (!pud) main.copy(eye); if (!pud && !back) { const E = cam.matrixWorld.elements, l = Math.hypot(E[8], E[10]) || 1; main.fx = -E[8] / l; main.fz = -E[10] / l; } F.setFromProjectionMatrix(M.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
    if (Math.hypot(eye.x - mid.x, eye.z - mid.z) > STEP) roundUp();
    for (const t of close) { const q = flat(t.x - eye.x, t.z - eye.z) - t.r; t.o.visible = pud ? t.mfar > 0 && q < t.mfar : back ? (t.mfar >= 100 || t.floor) && q < Math.min(200, t.far * 0.62) : q < (wet ? t.far : t.far * 0.62); }
    for (const s of far_) s.begin();
    for (const k of kinds) {
      if (!k.about) continue; let a = 0, b = 0; const { A, B } = k; ball.radius = k.r; halos.length = 0;
      for (const p of k.about) { const dx = p.x - eye.x, dz = p.z - eye.z, D = dx * dx + dz * dz; if (D > (R + k.r) * (R + k.r)) continue; const q = Math.sqrt(D) - k.r; if (q > 40 && eye.y < p.g + 6 && (eye.x - p.x) * p.fx + (eye.z - p.z) * p.fz < -k.d) continue; /* from the pavement you never see the back of the next street */ ball.center.set(p.x, p.y, p.z); if (!seen()) continue; if (q < N && A) A.array.set(p.m.elements, 16 * a++); else { const joint = p.at && p.at.layers.mask !== 0; if (joint) p.shell.put(p.i, p.n); if (!joint) B.array.set(p.m.elements, 16 * b++); else if (k.glows) halos.push(p); } }
      const walls = b; for (const p of halos) B.array.set(p.m.elements, 16 * b++); // those whose walls are drawn together still have their soft light
      if (A && a) { A.clearUpdateRanges(); A.addUpdateRange(0, a * 16); A.needsUpdate = true; } if (b) { B.clearUpdateRanges(); B.addUpdateRange(0, b * 16); B.needsUpdate = true; }
      for (const q of k.im) { q.im.count = q.near ? a : q.halo ? b : walls; q.im.visible = q.im.count > 0 && !((pud || back) && q.halo); }
    } for (const s of far_) s.end();
  }
  return yard;
}

// ---------------------------------------------------------------- what the lights do to the ground
const grid = (n, f) => { const g = new THREE.InstancedBufferGeometry(), q = new THREE.PlaneGeometry(1, 1); g.index = q.index; g.setAttribute('position', q.attributes.position); g.setAttribute('uv', q.attributes.uv); for (const [k, s] of f) g.setAttribute(k, new THREE.InstancedBufferAttribute(new Float32Array(n * s), s)); g.instanceCount = n; g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e5); return g; };
/** Which way the road lies from here and how far off its edge is: finds [nx, nz, metres], or no edge at all if there is none within 30 m (or this stands on it) */
function* kerbs(by) {
  const at = new Map(), C = 32, key = (i, j) => i * 8192 + j; for (const p of paths) { const st = Math.max(1, Math.round(6 / p.ds)); yield; for (let i = 0; i < p.n; i += st) { if (i % (st * 400) === 0) yield; const k = key(Math.floor(p.X[i] / C), Math.floor(p.Z[i] / C)); if (!at.has(k)) at.set(k, []); at.get(k).push(p, i); } }
  return (x, y, z) => { let best = 30, nx = 0, nz = 0, off = -99, whose = null; const a = Math.floor(x / C), b = Math.floor(z / C);
    for (let i = a - 1; i <= a + 1; i++) for (let j = b - 1; j <= b + 1; j++) { const l = at.get(key(i, j)); if (l) for (let q = 0; q < l.length; q += 2) { const p = l[q], n = l[q + 1], dx = x - p.X[n], dz = z - p.Z[n]; if (Math.abs(y - p.Y[n]) > 2.5) continue; const c = Math.cos(p.H[n]), s = Math.sin(p.H[n]), u = dx * c + dz * s; if (Math.abs(dz * c - dx * s) > 7) continue; const e = Math.abs(u) - (u < 0 ? p.WL[n] : p.WR[n]); if (e < best) { best = e; const g = u < 0 ? 1 : -1; nx = c * g; nz = s * g; off = e; whose = p; } } }
    if (by && whose !== by) return null; return off > 0 ? [nx, nz, off] : [0, 0, -99]; };
}
/** Pools of colour on the wet ground, and, where the machine has no mirror to spare, the long streaks a lamp draws towards you.
 *  pools: [{ x, y, z, h, w, d, c: [r, g, b], live }]   lamps: [{ x, y, z, lo, hi, w, c, live }]. live: { color, strength } read every frame */
export function* groundLight({ uniforms, COMMON, dry = 1, ...o }) { return lightMeshes(yield* lightGrids(o), { uniforms, COMMON, dry }); }
export function* lightGrids({ pools: every, lamps: all, sum = 16, by = null }) { // sum: how much light ninety metres of street may lay down in all. dry: how much of a streak is left when it does not rain. by: only lamps that stand beside this road
  // a street of six hundred signs must not add up to a white road: only the strongest few of every thirty metres lay a streak, fainter where they stand thick
  const near = new Map(), cell = (x, z) => Math.floor(x / 30) * 4096 + Math.floor(z / 30), power = (p) => Math.max(...p.c) * p.w, kerb = yield* kerbs(by); let turn = 0; const now = () => ++turn % 60 === 0; for (const p of all) { if (now()) yield; if (by && !kerb(p.x, p.y, p.z)) continue; const k = cell(p.x, p.z); if (!near.has(k)) near.set(k, []); near.get(k).push(p); }
  for (const l of near.values()) { if (now()) yield; l.sort((a, b) => power(b) - power(a)); l.length = Math.min(l.length, 6); l.sum = l.reduce((n, p) => n + power(p), 0); }
  const first = (l) => [...l.filter((p) => p.live), ...l.filter((p) => !p.live)], pools = first(every); yield; // what changes its colour stands in front, so that of thousands only those few are sent again
  const lamps = first([...near.values()].flat()), thin = []; for (const p of lamps) { if (now()) yield; let n = 0; for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) n += near.get(cell(p.x + i * 30, p.z + j * 30))?.sum || 0; thin.push(Math.min(1, sum / Math.max(n, 0.01))); } yield;
  const P = grid(pools.length, [['iP', 4], ['iS', 2], ['iC', 3]]), L = grid(lamps.length, [['iP', 4], ['iS', 2], ['iC', 3], ['iK', 3]]);
  for (const [i, p] of pools.entries()) { if (now()) yield; P.attributes.iP.setXYZW(i, p.x, p.y, p.z, p.h || 0); P.attributes.iS.setXY(i, p.w, p.d); P.attributes.iC.setXYZ(i, ...p.c); }
  for (const [i, p] of lamps.entries()) { if (now()) yield; L.attributes.iP.setXYZW(i, p.x, p.y, p.z, p.lo); L.attributes.iS.setXY(i, p.hi, p.w); L.attributes.iC.setXYZ(i, ...p.c.map((v) => v * thin[i])); L.attributes.iK.setXYZ(i, ...kerb(p.x, p.y, p.z)); } yield;
  return { P, L, a: pools.filter((p) => p.live).map(({ live, k }) => ({ live, k })), b: lamps.filter((p) => p.live).map((p, i) => ({ live: p.live, k: p.k * thin[i] })) };
}
/** and the two meshes that show it. a, b: whose colour changes, in the order they lie in the grids */
export function lightMeshes({ P, L, a: liveP, b: liveL }, { uniforms, COMMON, dry = 1 }) {
  const out = [];
  const base = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -1.5, polygonOffsetUnits: -8, uniforms };
  const a = new THREE.Mesh(P, new THREE.ShaderMaterial({ ...base,
    vertexShader: /* glsl */ `attribute vec4 iP; attribute vec2 iS; attribute vec3 iC; varying vec3 vC; varying vec2 vUv; varying vec3 vWp;
      void main(){ float c = cos(iP.w), s = sin(iP.w); vec2 q = position.xy * iS * 2.; vWp = iP.xyz + vec3(c * q.x + s * q.y, 0., s * q.x - c * q.y); vC = iC; vUv = position.xy * 2.; if (distance(iP.xyz, cameraPosition) > 340.) vWp = vec3(0., -900., 0.); gl_Position = projectionMatrix * viewMatrix * vec4(vWp, 1.); }`,
    fragmentShader: /* glsl */ `${COMMON} uniform float uNeon; varying vec3 vC; varying vec2 vUv; varying vec3 vWp;
      void main(){ float a = max(0., 1. - length(vUv)); if (a <= 0.) discard; a = a * a * (3. - 2. * a); float d = distance(vWp, cameraPosition), k = uFogD * d, g = mix(1., .55 + .9 * vn(vWp.xz * .55), smoothstep(90., 10., d)); vec3 c = max(vec3(0.), mix(vec3(dot(vC, vec3(.33))), vC, 1.3)); gl_FragColor = vec4(c * a * g * uNeon * lampOn(vWp) * (.8 + .5 * uWet) * exp(-k * k - k * .35), 1.); }` }));
  const b = new THREE.Mesh(L, new THREE.ShaderMaterial({ ...base,
    vertexShader: /* glsl */ `attribute vec4 iP; attribute vec2 iS; attribute vec3 iC, iK; uniform float uMirror; varying vec3 vC; varying vec2 vUv; varying vec3 vWp, vK;
      void main(){ vec2 to = cameraPosition.xz - iP.xz; float D = length(to), hc = max(.3, cameraPosition.y - iP.y); to /= max(D, .1); float t0 = D * iP.w / (hc + iP.w), t1 = D * iS.x / (hc + iS.x), y = position.y + .5;
        vec2 q = iP.xz + to * mix(t0 * .92, min(t1 * 1.08, D - 1.), y) + vec2(-to.y, to.x) * position.x * iS.y * mix(1.4, 1., y) * mix(.6, 1., uMirror); vWp = vec3(q.x, iP.y, q.y);
        float g = smoothstep(4., 14., D) * smoothstep(330., 240., D) * mix(1., smoothstep(130., 200., D) * .035, uMirror); float gm = (iC.r + iC.g + iC.b) / 3.; vC = mix(max(vec3(0.), mix(vec3(gm), iC, 2.)) * 1., iC, uMirror) * g; vC *= mix(mix(.2, 1., smoothstep(1.35, 2., hc)), 1., uMirror); vUv = vec2(position.x * 2., y); vK = vec3(dot(q - iP.xz, iK.xy) - iK.z, length(q - iP.xz), fract(iP.x * .137 + iP.z * .291)); if (g < .01 || cameraPosition.y > iP.y + 14.) vWp.y = -900.; gl_Position = projectionMatrix * viewMatrix * vec4(vWp, 1.); }`,
    fragmentShader: /* glsl */ `${COMMON} uniform float uNeon; varying vec3 vC; varying vec2 vUv; varying vec3 vWp, vK; // past the kerb, metres from the lamp, which one
      void main(){ vec3 v = vWp - cameraPosition; float d = length(v), k = uFogD * d, fr = .1 + .6 * spow(1. - clamp(-v.y / d, 0., 1.), 4.) * smoothstep(130., 25., d), rip = mix(.5, vn(vec2(vK.y * .55, vK.z * 97.)), .6 * smoothstep(60., 12., d)); // broken along its own length only. Anything that changes across the view draws dark lines towards the eye
        float a = exp(-sq(vUv.x * 1.5)) * (1. - sq(vUv.x)) * smoothstep(0., .12, vUv.y) * smoothstep(1., .55, vUv.y) * smoothstep(.05, .85, rip + .16) * smoothstep(-.1, .8, vK.x); gl_FragColor = vec4(vC * a * fr * uNeon * lampOn(vWp) * (.25 + .9 * uWet) * (1. + .7 * uRain) * mix(${dry.toFixed(2)}, 1., uRain) * exp(-k * k - k * .35), 1.); }` }));
  a.renderOrder = 2; b.renderOrder = 3; for (const m of [a, b]) { m.frustumCulled = false; m.matrixAutoUpdate = false; if (m.geometry.instanceCount) out.push(m); }
  const live = [[P.attributes.iC, liveP], [L.attributes.iC, liveL]];
  return { meshes: out, update() { for (const [at, l] of live) { const A = at.array; let other = false; for (let i = 0; i < l.length; i++) { const { live: { color: c }, k } = l[i]; for (let q = 0; q < 3; q++) { const v = Math.fround(c[q] * k); if (A[i * 3 + q] !== v) { A[i * 3 + q] = v; other = true; } } } if (other) fresh(at, l.length); } } };
}
