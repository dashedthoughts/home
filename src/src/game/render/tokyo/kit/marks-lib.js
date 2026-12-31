// What the big Tokyo landmarks are built from. Three kinds of thing, each one draw call per part:
//   Beams   instanced steel members and light tubes. A member never gets thinner than a pixel: past that it fades instead,
//           so a lattice a mile away stays a lattice and does not shimmer.
//   Solids  merged surfaces (decks, cars, piers) with lit windows drawn in the shader.
//   Lamps   round soft lights with a least size on screen, so a warning lamp still reads from across the bay.
// Every part can be moved and turned freely. Metres, y up, front faces +z, origin on the ground.
import * as THREE from 'three';
import { U, COMMON } from '../../lib.js';

export const rgb = (hex, k = 1) => { const c = new THREE.Color(hex); return [c.r * k, c.g * k, c.b * k]; };
export const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
export const mix = (a, b, t) => a + (b - a) * t;
export const mix3 = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];
/** straight lines through [x, y] points */
export const ramp = (P) => (x) => { let i = 0; while (i < P.length - 2 && x > P[i + 1][0]) i++; const [a, b] = [P[i], P[i + 1]]; return mix(a[1], b[1], clamp((x - a[0]) / (b[0] - a[0]), 0, 1)); };
/** a smooth curve through [x, y] points that never overshoots */
export function smooth(p) {
  const n = p.length, d = [], m = [];
  for (let i = 0; i < n - 1; i++) d.push((p[i + 1][1] - p[i][1]) / (p[i + 1][0] - p[i][0]));
  m.push(d[0]); for (let i = 1; i < n - 1; i++) m.push(d[i - 1] * d[i] <= 0 ? 0 : (2 * d[i - 1] * d[i]) / (d[i - 1] + d[i])); m.push(d[n - 2]);
  return (x) => {
    if (x <= p[0][0]) return p[0][1]; if (x >= p[n - 1][0]) return p[n - 1][1];
    let i = 0; while (x > p[i + 1][0]) i++;
    const h = p[i + 1][0] - p[i][0], t = (x - p[i][0]) / h, t2 = t * t, t3 = t2 * t;
    return (2 * t3 - 3 * t2 + 1) * p[i][1] + (t3 - 2 * t2 + t) * h * m[i] + (-2 * t3 + 3 * t2) * p[i + 1][1] + (t3 - t2) * h * m[i + 1];
  };
}

// ---------------------------------------------------------------- shared shader text
const uRes = { value: 720 }, vp = new THREE.Vector4();
/** the height of whatever we are drawing into: the least width of a member is measured in its pixels */
function sizeHook(renderer, scene, camera, geometry, material) { renderer.getCurrentViewport(vp); if (Math.abs(uRes.value - vp.w) > 0.5) { uRes.value = vp.w; } material.uniformsNeedUpdate = true; }

const HAZE = /* glsl */ `
uniform float uHaze, uRes; uniform vec3 uFlood, uFloodD;
vec3 hazeC(vec3 v, float d){ vec3 c = mix(uFog, uFogTop, clamp(v.y / max(d, 1.) * 3.2 + .1, 0., 1.));
  c = airTint(c, v / max(d, .01), d);                                 // AIR
  return c; }
vec3 hazed(vec3 col, vec3 wp){ vec3 v = wp - cameraPosition; float d = length(v), k = uFogD * uHaze * d;
  k *= airThick(wp, v, d);                                            // AIR
  return mix(col, hazeC(v, d), 1. - exp(-k*k - k*.35)) + airGlow(wp) * airLit() * uHaze; }
// steel and concrete at night: sky, the part's own floodlight, a little from the street, the player's lamps
vec3 lit(vec3 alb, vec3 n, vec3 wp, float flood){
  float f = .32 + .46 * max(0., dot(n, uFloodD)) + .27 * abs(n.x) + .1 * n.z;
  vec3 l = uAmb * (.75 + .45 * n.y + .18 * n.x) + uFlood * flood * f + vec3(1., .72, .5) * uDay * (.5 + .4 * n.y) + vec3(1., .95, .85) * headlight(wp, n) * 2.6;
  float seen = sunSeen(wp, n);                                        // SUN
  l += airAt(wp) * .9 + sunOn(n, normalize(cameraPosition - wp)) * 2. * seen;
  l += sunFall(wp, n, seen) * .4;                                          // SUN
  return alb * l;
}`;
const BASE = ({ haze = 1, flood = [0, 0, 0], floodDir = [0, -1, 0], uniforms = {}, key, ...o }) => new THREE.ShaderMaterial({ ...o, uniforms: { ...U, uRes, uHaze: { value: haze }, uFlood: { value: new THREE.Color(...flood) }, uFloodD: { value: new THREE.Vector3(...floodDir).normalize() }, ...uniforms } });

// warning yellow has no colour in the race of light (uDark)
const WARNED = 'vec3 warned(vec3 c, vec3 p){ return uDark.w <= 0. || c.r < .3 || c.g < c.r * .5 || c.b > c.r * .2 ? c : mix(vec3(c.r * .25), c, lampOn(p)); }\n';

/** instanced members. pattern: GLSL that may change `vec3 glowC` for tubes, given vK (two numbers per member) and vT (0..1 along it) */
function beamMaterial({ ribbon = false, soft = false, pattern = '', head = '', least = 1.05, uniforms = {}, ...o }) {
  const m = BASE({
    ...o, uniforms: { uLeast: { value: least }, ...uniforms }, alphaToCoverage: !soft, side: THREE.DoubleSide,
    vertexShader: /* glsl */ `
      attribute vec4 iA, iB, iC; attribute vec2 iK;
      uniform float uRes, uLeast;
      varying vec4 vC; varying vec3 vWp, vNn; varying float vCov, vT; varying vec2 vK;
      void main(){
        float sc = length(modelMatrix[0].xyz);
        vec3 a = (modelMatrix * vec4(iA.xyz, 1.)).xyz, b = (modelMatrix * vec4(iB.xyz, 1.)).xyz;
        vec3 ax = normalize(b - a), c = mix(a, b, position.y);
        #ifdef RIBBON
          vec3 sd = normalize(cross(ax, cameraPosition - c) + 1e-5), up = normalize(cross(sd, ax)); if (dot(up, cameraPosition - c) < 0.) up = -up;
        #else
          vec3 rf = abs(ax.y) < .5 ? vec3(0., 1., 0.) : normalize(modelMatrix[0].xyz);
          vec3 sd = normalize(cross(ax, rf)), up = cross(sd, ax);
        #endif
        float dz = max(.1, -(viewMatrix * vec4(c, 1.)).z), px = 2. * dz / (projectionMatrix[1][1] * uRes) * uLeast;
        float w = iA.w * sc, d = iB.w * sc;
        vCov = clamp(max(w, d) / px, 0., 1.);
        w = max(w, px); d = max(d, px);
        #ifdef RIBBON
          vec3 p = c + sd * position.x * max(w, d); vNn = normalize(up * .8 + vec3(0., -.3, 0.));
        #else
          vec3 p = c + sd * position.x * w + up * position.z * d; vNn = sd * normal.x + up * normal.z;
        #endif
        vC = iC; vK = iK; vT = position.y; vWp = p;
        gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.);
      }`,
    fragmentShader: /* glsl */ `
      ${COMMON}${HAZE}${WARNED}
      varying vec4 vC; varying vec3 vWp, vNn; varying float vCov, vT; varying vec2 vK;
      ${head}
      void main(){
        vec3 n = normalize(vNn); vec3 col;
        if (vC.a < 0.) { vec3 glowC = vC.rgb * -vC.a; ${pattern} col = glowC; }
        else { float d = length(vWp - cameraPosition); float g = 1. + (vn(vWp.xz * 1.7 + vWp.y * 2.3) - .5) * .14 * smoothstep(120., 20., d); col = lit(warned(vC.rgb, vWp) * g, n, vWp, vC.a); }
        vec3 v = vWp - cameraPosition; col = hazed(col, vWp);
        ${soft ? 'col = mix(hazeC(v, length(v)), col, .25 + .75 * vCov);' : ''}
        gl_FragColor = vec4(col, max(vCov, .3));
      }`,
  });
  if (ribbon) m.defines = { RIBBON: 1 };
  return m;
}

/** merged surfaces. aC = colour and floodlight (negative: gives off its own light), aU = u, v, mode, seed. look: GLSL branches for modes of a part's own */
function solidMaterial({ look = '', head = '', vert = '', instanced = false, grime = 0, uniforms = {}, ...o }) {
  return BASE({
    ...o, uniforms: { uGrime: { value: grime }, ...uniforms }, side: o.side ?? THREE.FrontSide,
    vertexShader: /* glsl */ `
      attribute vec4 aC, aU; varying vec4 vC, vU; varying vec3 vWp, vNn, vLp, vLc; flat varying float vI;
      #ifdef USE_INSTANCING
        attribute float aI;
      #endif
      void main(){
        mat4 M = modelMatrix; vI = 0.;
        #ifdef USE_INSTANCING
          M = modelMatrix * instanceMatrix; vI = aI;
        #endif
        vC = aC; vU = aU; vLp = position; vec4 w = M * vec4(position, 1.); vWp = w.xyz; vNn = mat3(M) * normal;
        vLc = (cameraPosition - M[3].xyz) * mat3(M); ${vert}
        gl_Position = projectionMatrix * viewMatrix * w;
      }`,
    fragmentShader: /* glsl */ `
      ${COMMON}${HAZE}${WARNED}
      uniform vec3 uWin[4]; uniform float uGrime;
      varying vec4 vC, vU; varying vec3 vWp, vNn, vLp, vLc; flat varying float vI; // flat: a number fed to a hash must be exactly the same in every pixel
      float bar(float f, float w, float a){ a = max(a, 1e-4); return smoothstep(w + a, w - a, abs(f)); }
      ${head}
      void main(){
        vec3 n = normalize(vNn), V = normalize(cameraPosition - vWp); vec3 col; float mode = floor(vU.z + .5);
        if (vC.a < 0.) col = vC.rgb * -vC.a;
        else { float d = length(vWp - cameraPosition); float g = .92 + .16 * vn(vWp.xz * .8 + vWp.y * 1.1) + (vn(vWp.xz * 5. + vWp.y * 6.) - .5) * .12 * smoothstep(60., 10., d); g *= 1. - uGrime * smoothstep(.5, .85, vn(vec2(dot(vWp.xz, vec2(-n.z, n.x)) * 2.6, vWp.y * .22)) * .75 + .3 * vn(vWp.xz * .3 + 7.)) * (1. - abs(n.y)) * smoothstep(160., 40., d); col = lit(warned(vC.rgb, vWp) * g, n, vWp, vC.a); }
        if (mode > .5 && mode < 1.5) { // a band of glass: u in metres, v 0..1 up the storey, ceiling lights inside, people at the rail
          vec2 fw = fwidth(vU.xy); float a = clamp(max(fw.x / 1.5, fw.y * 1.4) * 1.5 - .2, 0., 1.);
          float sd = floor(vU.w + .5), mull = bar(fract(vU.x / 1.5) - .5, .46, fw.x / 1.5) * step(.07, vU.y) * step(vU.y, .93), id = floor(vU.x / 1.5);
          float room = .5 + .7 * smoothstep(.1, 1., vU.y), dots = bar(fract(vU.x / 3.) - .5, .3, fw.x / 3.) * smoothstep(.72, .76, vU.y) * smoothstep(.9, .86, vU.y);
          float who = h21(vec2(id, sd)), man = step(.72, who) * bar(fract(vU.x / 1.5) - .5, .17, fw.x / 1.5) * step(vU.y, .3 + .2 * who);
          vec3 inside = vC.rgb * (.55 * room * (.8 + .4 * h21(vec2(floor(id / 4.), sd + 3.))) + 1.1 * dots) * (1. - .8 * man);
          inside = mix(inside * mix(.1, 1., mull), vC.rgb * .62, a);
          col = inside * abs(vC.a) + mix(uFog, uFogTop, .6) * .8 * spow(1. - max(0., dot(n, V)), 4.);
        }
        ${look}
        gl_FragColor = vec4(hazed(col, vWp), 1.);
      }`,
  });
}

function lampMaterial({ gain = 1, mist = false, ...o }) { // mist: no bright heart, for steam and flame
  return BASE({
    ...o, uniforms: { uGain: { value: gain } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: /* glsl */ `
      attribute vec4 iA, iC; uniform float uRes, uHaze, uFogD, uTime; varying vec2 vUv; varying vec3 vCol;
      void main(){
        vec4 mv = viewMatrix * modelMatrix * vec4(iA.xyz, 1.); float s = iA.w * length(modelMatrix[0].xyz), d = max(.1, -mv.z);
        float px = 2. * d / (projectionMatrix[1][1] * uRes), S = max(s, px * 5.);
        float b = iC.a > 0. ? .12 + .88 * smoothstep(-.15, .75, sin(uTime * 2.6 + iC.a * 6.2832)) : 1.;
        mv.xy += position.xy * S; mv.xyz *= 1. - min(min(s * .3, 1.5) / length(mv.xyz), .5);
        float k = uFogD * uHaze * d; vCol = iC.rgb * b * exp(-k*k*.6 - k*.2) * pow(s / S, .7) * smoothstep(s * .08, s * .85, d); // gone before the lens is in it: the wide light round a bridge tower lay over the whole picture as a grey veil, and vanished in one step
        vUv = position.xy; gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: /* glsl */ `uniform float uGain; varying vec2 vUv; varying vec3 vCol; void main(){ float a = max(0., 1. - length(vUv) * 2.); a = ${mist ? 'a * a * (3. - 2. * a) * .5' : 'pow(a, 2.6) * .5 + pow(a, 9.) * 1.1'}; gl_FragColor = vec4(vCol * a * uGain, 1.); }`,
  });
}

// ---------------------------------------------------------------- materials are shared between parts that look alike, and freed with the last of them
const pool = new Map();
function take(kind, make, o) {
  const key = kind + JSON.stringify({ ...o, uniforms: o.uniforms ? Object.keys(o.uniforms) : 0, own: o.uniforms ? o.key ?? Math.random() : 0 });
  let e = pool.get(key); if (!e) pool.set(key, (e = { m: make(o), n: 0, key })); e.n++; return e;
}
const give = (e) => { if (--e.n <= 0) { e.m.dispose(); pool.delete(e.key); } };

// ---------------------------------------------------------------- the three builders
const BOXG = (() => { // four long sides, no ends
  const p = [], n = [], i = []; let k = 0;
  for (const [nx, nz] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) { const tx = -nz, tz = nx; for (const [s, y] of [[1, 0], [-1, 0], [-1, 1], [1, 1]]) { p.push(nx * 0.5 + tx * s * 0.5, y, nz * 0.5 + tz * s * 0.5); n.push(nx, 0, nz); } i.push(k, k + 1, k + 2, k, k + 2, k + 3); k += 4; }
  return { p, n, i };
})();
const RIBG = { p: [-0.5, 0, 0, 0.5, 0, 0, 0.5, 1, 0, -0.5, 1, 0], n: [0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1], i: [0, 1, 2, 0, 2, 3] };

export class Beams {
  constructor() { this.a = []; this.b = []; this.c = []; this.k = []; this.n = 0; this.box = new THREE.Box3(); this.v = new THREE.Vector3(); }
  /** a member from p to q, w wide and d deep. flood: how much of the part's floodlight reaches it. glow > 0: a light tube */
  add(p, q, w, c, { d = w, flood = 0, glow = 0, k = 0, s = 0 } = {}) {
    this.a.push(p[0], p[1], p[2], w); this.b.push(q[0], q[1], q[2], d); this.c.push(c[0], c[1], c[2], glow > 0 ? -glow : Math.max(0, flood)); this.k.push(k, s); this.n++;
    this.box.expandByPoint(this.v.set(...p)); this.box.expandByPoint(this.v.set(...q)); return this;
  }
  /** copy another set in, moved by a matrix */
  append(o, M) { const p = new THREE.Vector3(), r = new THREE.Vector3(); for (let i = 0; i < o.n; i++) { p.fromArray(o.a, i * 4).applyMatrix4(M); r.fromArray(o.b, i * 4).applyMatrix4(M); this.a.push(p.x, p.y, p.z, o.a[i * 4 + 3]); this.b.push(r.x, r.y, r.z, o.b[i * 4 + 3]); this.box.expandByPoint(p); this.box.expandByPoint(r); } this.c.push(...o.c); this.k.push(...o.k); this.n += o.n; return this; }
  mesh(o = {}) {
    const g = new THREE.InstancedBufferGeometry(), B = o.ribbon ? RIBG : BOXG;
    g.setAttribute('position', new THREE.Float32BufferAttribute(B.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(B.n, 3)); g.setIndex(B.i);
    for (const [n, a, k] of [['iA', this.a, 4], ['iB', this.b, 4], ['iC', this.c, 4], ['iK', this.k, 2]]) g.setAttribute(n, new THREE.InstancedBufferAttribute(new Float32Array(a), k));
    g.instanceCount = this.n; g.boundingBox = this.box; g.boundingSphere = this.box.getBoundingSphere(new THREE.Sphere()); g.boundingSphere.radius += 2;
    const e = take('beam', beamMaterial, o), m = new THREE.Mesh(g, e.m); m.onBeforeRender = sizeHook; m.userData.tris = this.n * (B.i.length / 3); m.userData.free = () => { g.dispose(); give(e); }; return m;
  }
}

const e1 = new THREE.Vector3(), e2 = new THREE.Vector3(), nn = new THREE.Vector3();
export class Solids {
  constructor() { this.p = []; this.q = []; this.c = []; this.u = []; this.i = []; this.n = 0; }
  /** four corners, counter-clockwise from outside. a: floodlight share, or below 0 its own light. uv: [[u, v] x4] for windows */
  quad(p0, p1, p2, p3, c, a = 0, { uv = null, mode = 0, seed = 0, n = null } = {}) {
    e1.set(p1[0] - p0[0], p1[1] - p0[1], p1[2] - p0[2]); e2.set(p3[0] - p0[0], p3[1] - p0[1], p3[2] - p0[2]); if (e2.lengthSq() < 1e-9) e2.set(p2[0] - p0[0], p2[1] - p0[1], p2[2] - p0[2]);
    nn.crossVectors(e1, e2).normalize(); const s = this.n, C = Array.isArray(c[0]) ? c : [c, c, c, c], A = Array.isArray(a) ? a : [a, a, a, a];
    for (let k = 0; k < 4; k++) { const p = k === 0 ? p0 : k === 1 ? p1 : k === 2 ? p2 : p3, m = n && n[k], c = C[k]; this.p.push(p[0], p[1], p[2]); if (m) this.q.push(m[0], m[1], m[2]); else this.q.push(nn.x, nn.y, nn.z); this.c.push(c[0], c[1], c[2], A[k]); this.u.push(uv ? uv[k][0] : 0, uv ? uv[k][1] : 0, mode, seed); }
    this.i.push(s, s + 1, s + 2, s, s + 2, s + 3); this.n += 4; return this;
  }
  /** a box: centre, size, turned by ry (counter-clockwise from above). skip: faces to leave out, any of 'b' bottom 't' top 'x' ends */
  box(x, y, z, w, h, d, c, a = 0, { ry = 0, rx = 0, rz = 0, skip = '' } = {}) {
    const m = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(w, h, d)), v = new THREE.Vector3();
    const P = [[-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1], [-1, -1, -1], [1, -1, -1], [1, 1, -1], [-1, 1, -1]].map((q) => { v.set(q[0] / 2, q[1] / 2, q[2] / 2).applyMatrix4(m); return [v.x, v.y, v.z]; });
    const f = (i, j, k, l) => this.quad(P[i], P[j], P[k], P[l], c, a);
    f(0, 1, 2, 3); f(5, 4, 7, 6); if (!skip.includes('x')) { f(1, 5, 6, 2); f(4, 0, 3, 7); } if (!skip.includes('t')) f(3, 2, 6, 7); if (!skip.includes('b')) f(4, 5, 1, 0); return this;
  }
  /** a wall between two outlines (lists of [x, z], clockwise seen from below) at heights y0 and y1 */
  wall(A, y0, B, y1, c, a = 0, o = {}) {
    let u = 0; for (let k = 0; k < A.length; k++) { const j = (k + 1) % A.length, L = Math.hypot(A[j][0] - A[k][0], A[j][1] - A[k][1]); if (!o.only || o.only(k)) this.quad([A[k][0], y0, A[k][1]], [A[j][0], y0, A[j][1]], [B[j][0], y1, B[j][1]], [B[k][0], y1, B[k][1]], c, a, { uv: [[u, 0], [u + L, 0], [u + L, 1], [u, 1]], mode: o.mode || 0, seed: (o.seed || 0) + k }); u += L; }
    return this;
  }
  /** close an outline: up = roof, otherwise underside */
  cap(A, y, c, a = 0, up = true) { let x = 0, z = 0; for (const p of A) { x += p[0] / A.length; z += p[1] / A.length; } for (let k = 0; k < A.length; k++) { const j = (k + 1) % A.length, p = [A[k][0], y, A[k][1]], q = [A[j][0], y, A[j][1]], m = [x, y, z]; if (up) this.quad(m, p, q, m, c, a); else this.quad(m, q, p, m, c, a); } return this; }
  append(o, M) { const v = new THREE.Vector3(), N = new THREE.Matrix3().getNormalMatrix(M); for (let i = 0; i < o.n; i++) { v.fromArray(o.p, i * 3).applyMatrix4(M); this.p.push(v.x, v.y, v.z); v.fromArray(o.q, i * 3).applyMatrix3(N).normalize(); this.q.push(v.x, v.y, v.z); } this.c.push(...o.c); this.u.push(...o.u); for (const i of o.i) this.i.push(i + this.n); this.n += o.n; return this; }
  geometry() {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.q, 3)); g.setAttribute('aC', new THREE.Float32BufferAttribute(this.c, 4)); g.setAttribute('aU', new THREE.Float32BufferAttribute(this.u, 4)); g.setIndex(this.i); g.computeBoundingSphere(); return g;
  }
  mesh(o = {}) { const g = this.geometry(), e = take('solid', solidMaterial, o), m = new THREE.Mesh(g, e.m); m.onBeforeRender = sizeHook; m.userData.tris = this.i.length / 3; m.userData.free = () => { g.dispose(); give(e); }; return m; }
  /** many of the same: move them with setMatrixAt */
  instanced(count, o = {}) { const g = this.geometry(); g.setAttribute('aI', new THREE.InstancedBufferAttribute(Float32Array.from({ length: count }, (_, i) => i), 1)); const e = take('solidI', solidMaterial, { ...o, instanced: true }), m = new THREE.InstancedMesh(g, e.m, count); m.onBeforeRender = sizeHook; m.frustumCulled = false; m.userData.tris = (this.i.length / 3) * count; m.userData.free = () => { g.dispose(); m.dispose(); give(e); }; return m; }
}
/** a regular outline with n corners (n = 4: a square with half width r), turned so a flat side faces +z. cut: bevelled corners for squares */
export const ring = (n, r, { cut = 0, x = 0, z = 0 } = {}) => {
  if (n === 4) { const c = r - cut, P = cut ? [[-c, r], [c, r], [r, c], [r, -c], [c, -r], [-c, -r], [-r, -c], [-r, c]] : [[-r, r], [r, r], [r, -r], [-r, -r]]; return P.map((p) => [p[0] + x, p[1] + z]); }
  const R = r / Math.cos(Math.PI / n); return Array.from({ length: n }, (_, k) => { const a = Math.PI / 2 + Math.PI / n - (k / n) * Math.PI * 2; return [x + Math.cos(a) * R, z + Math.sin(a) * R]; });
};
export const rect = (w, d, x = 0, z = 0) => [[x - w / 2, z + d / 2], [x + w / 2, z + d / 2], [x + w / 2, z - d / 2], [x - w / 2, z - d / 2]];

export class Lamps {
  constructor() { this.a = []; this.c = []; this.n = 0; this.box = new THREE.Box3(); this.v = new THREE.Vector3(); }
  /** size in metres across the whole glow. blink: 0 steady, else a phase from 0 to 1 for a slow warning pulse */
  add(x, y, z, size, c, blink = 0) { this.a.push(x, y, z, size); this.c.push(c[0], c[1], c[2], blink); this.box.expandByPoint(this.v.set(x, y, z)); this.n++; return this; }
  append(o, M) { const v = new THREE.Vector3(); for (let i = 0; i < o.n; i++) { v.fromArray(o.a, i * 4).applyMatrix4(M); this.a.push(v.x, v.y, v.z, o.a[i * 4 + 3]); this.box.expandByPoint(v); } this.c.push(...o.c); this.n += o.n; return this; }
  mesh(o = {}) {
    const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-0.5, -0.5, 0, 0.5, -0.5, 0, 0.5, 0.5, 0, -0.5, 0.5, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
    g.setAttribute('iA', new THREE.InstancedBufferAttribute(new Float32Array(this.a), 4)); g.setAttribute('iC', new THREE.InstancedBufferAttribute(new Float32Array(this.c), 4)); g.instanceCount = this.n;
    let big = 0; for (let i = 3; i < this.a.length; i += 4) big = Math.max(big, this.a[i]); g.boundingSphere = this.box.getBoundingSphere(new THREE.Sphere()); g.boundingSphere.radius += big;
    const e = take('lamp', lampMaterial, o), m = new THREE.Mesh(g, e.m); m.onBeforeRender = sizeHook; m.renderOrder = 5; m.userData.tris = this.n * 2; m.userData.free = () => { g.dispose(); give(e); }; return m;
  }
}

/** put meshes together as a kit part. levels: [[distance, [meshes]], ...] swaps detail by itself as the camera moves */
export function part(name, meshes, { levels = null, update = null, extra = null } = {}) {
  const group = new THREE.Group(); group.name = name; let all = meshes.filter(Boolean); for (const m of all) group.add(m);
  const count = (L) => ({ draws: L.length, tris: L.reduce((n, m) => n + (m.userData.tris || 0), 0) }), own = count(all), stats = { ...own };
  if (levels) {
    const lod = new THREE.LOD(); stats.levels = [];
    for (const [d, L] of levels) { const g = new THREE.Group(); const M = L.filter(Boolean); M.forEach((m) => g.add(m)); all = all.concat(M); lod.addLevel(g, d, 0.04); const c = count(M); stats.levels.push({ from: d, draws: c.draws + own.draws, tris: c.tris + own.tris }); }
    const turn = lod.update; let on = -1; lod.update = function (camera) { // the level that is seen stays until all of the next one is on the card (mask 0: not yet, warm.js), or the Tower is gone for a moment
      turn.call(this, camera); const L = this.levels, to = this.getCurrentLevel(); if (to !== on && on >= 0 && L[on].object.children.every((m) => m.layers.mask) && !L[to].object.children.every((m) => m.layers.mask)) { L[to].object.visible = false; L[on].object.visible = true; this._currentLevel = on; } else on = to;
    };
    group.add(lod); stats.draws = stats.levels[0].draws; stats.tris = stats.levels[0].tris;
  }
  return { group, stats, ...(update ? { update } : {}), ...(extra || {}), dispose() { group.removeFromParent(); for (const m of all) m.userData.free?.(); } };
}
/** where a train or a deck runs: a list of points, a curve, or nothing at all for a straight line along x */
export function line(src, length = 200) {
  let C = src; if (!C) C = new THREE.LineCurve3(new THREE.Vector3(-length / 2, 0, 0), new THREE.Vector3(length / 2, 0, 0));
  else if (Array.isArray(C)) { const P = C.map((p) => (Array.isArray(p) ? new THREE.Vector3(...p) : new THREE.Vector3(p.x, p.y, p.z))); C = P.length < 3 ? new THREE.LineCurve3(P[0], P[1]) : new THREE.CatmullRomCurve3(P, false, 'centripetal'); }
  C.arcLengthDivisions = Math.max(200, Math.ceil(C.getLength() / 2)); C.updateArcLengths(); const L = C.getLength(), t = new THREE.Vector3();
  // a bend is a long sum, and ten bogies ask for it in every picture: each half metre of the line is worked out once and kept, and between two of them it runs straight
  const CELL = 0.5, n = Math.ceil(L / CELL) + 1, kept = new Float64Array(n * 6), known = new Uint8Array(n), bent = !C.isLineCurve3;
  const post = (i) => { const j = i * 6; if (!known[i]) { const q = Math.min(1, (i * CELL) / L); C.getPointAt(q, t); t.toArray(kept, j); C.getTangentAt(q, t); t.toArray(kept, j + 3); known[i] = 1; } return j; };
  return {
    length: L, curve: C,
    /** metres along to a point; past either end it carries on straight */
    at(s, o = {}) { const q = clamp(s / L, 0, 1); if (bent) { const e = q * L, i = Math.min(n - 2, Math.floor(e / CELL)), a = post(i), b = post(i + 1), k = Math.min(1, (e - i * CELL) / (Math.min(L, (i + 1) * CELL) - i * CELL || 1)), m = (c) => kept[a + c] + (kept[b + c] - kept[a + c]) * k; (o.p ||= new THREE.Vector3()).set(m(0), m(1), m(2)); t.set(m(3), m(4), m(5)).normalize(); } else { o.p = C.getPointAt(q, o.p); C.getTangentAt(q, t); } const over = s - q * L; o.p.addScaledVector(t, over); o.tx = t.x; o.ty = t.y; o.tz = t.z; o.ry = Math.atan2(-t.z, t.x); return o; },
    /** metres along, metres up, metres to the +z side (right hand side when looking along) */
    off(s, y, z) { const o = this.at(s, off), k = Math.hypot(o.tx, o.tz) || 1; return [o.p.x - (o.tz / k) * z, o.p.y + y, o.p.z + (o.tx / k) * z]; },
  };
}
const off = {};
