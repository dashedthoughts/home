// Shared by people.js, parked.js and clutter.js: street light as a night street really has it (two big coloured sources whose
// side and colour drift from place to place, cold sky from above, warm shops low down), and a small mesher for hard props.
// No real lights: everything reads the same uniforms, so whoever dresses a street can tint it once with setStreet().
import * as THREE from 'three';
import { U, COMMON } from '../../lib.js';
import { Grow, ball, corners } from '../../grow.js';

export const LIFE = {
  ...U,
  uNeonA: { value: new THREE.Color('#ff3d78') }, // the pink side of the street
  uNeonB: { value: new THREE.Color('#38c8ff') }, // the blue side
  uShop: { value: new THREE.Color('#ffd3a0') },  // shop windows and lamps
  uStreet: { value: 1 },                         // how brightly all of it falls on people and things
};
/** tint the light that falls on every kit part. All optional: { a, b, shop, gain } */
export function setStreet({ a, b, shop, gain } = {}) { if (a) LIFE.uNeonA.value.set(a); if (b) LIFE.uNeonB.value.set(b); if (shop) LIFE.uShop.value.set(shop); if (gain != null) LIFE.uStreet.value = gain; }

export const STREET = /* glsl */ `
${COMMON}
uniform vec3 uNeonA, uNeonB, uShop; uniform float uStreet;
struct Str { vec3 dA, dB, cA, cB; };
Str street(vec3 p){
  Str s; float w = vn(p.xz * .043 + 3.), q = vn(p.xz * .031 + 41.) * 2. - .5;
  s.cA = mix(uNeonA, mix(uShop, vec3(1.), .3), smoothstep(.3, .75, w)) * (.75 + .6 * vn(p.xz * .11 + 9.));
  s.cB = mix(uNeonB, uNeonA * vec3(.75, .6, 1.3), smoothstep(.62, .8, vn(p.xz * .037 + 17.)));
  s.cA = mix(s.cA, vec3(dot(s.cA, vec3(.34))), .38); s.cB = mix(s.cB, vec3(dot(s.cB, vec3(.34))), .42); // air and wet walls mix the colours before they land
  float a = q * 6.28; s.dA = normalize(vec3(cos(a), .42, sin(a))); a += 2.5; s.dB = normalize(vec3(cos(a), .3, sin(a)));
  return s;
}
// light arriving at a rough surface; wrap softens it for skin and cloth
vec3 lit(Str s, vec3 n, float y, float wrap){
  float a = max(0., (dot(n, s.dA) + wrap) / (1. + wrap)), b = max(0., (dot(n, s.dB) + wrap) / (1. + wrap)), up = n.y * .5 + .5;
  vec3 l = s.cA * a * .62 + s.cB * b * .42 + uShop * (.07 + .2 * up * up) + uAmb * (.5 + up) + uShop * .1 * (1. - up) * exp(-max(y, 0.) * .9);
  return l * uStreet * (1. - .6 * uDay) + vec3(1., .66, .45) * uDay * (.3 + .7 * up);
}
// and what a wet or polished one throws back
vec3 sheen(Str s, vec3 n, vec3 v, float gloss){
  vec3 r = reflect(-v, n); float f = .04 + .96 * spow(1. - max(0., dot(n, v)), 5.), e = mix(4., 90., gloss);
  vec3 c = s.cA * spow(max(0., dot(r, s.dA)), e) + s.cB * spow(max(0., dot(r, s.dB)), e) + uShop * spow(max(0., r.y), e * .8) * .7;
  return (c * (.5 + 2. * gloss) + mix(uFog, uFogTop, .5 + .5 * r.y) * .8 + (s.cA + s.cB) * .05) * (f + .02) * uStreet * (.25 + gloss);
}
`;

export const lin = (a, b, n) => Array.from({ length: n }, (_, i) => a + ((b - a) * i) / (n - 1));
export const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
export const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
/** small repeatable dice */
export function dice(seed = 1) { let a = (seed * 2654435761) >>> 0 || 7; const r = () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; r.pick = (l) => l[Math.floor(r() * l.length)]; r.in = (x, y) => x + (y - x) * r(); return r; }

// ---------------------------------------------------------------- a mesher for hard things
// Every vertex: place, normal, uv (into the atlas; untextured things point at a white texel), colour + glow, and
// aM = (gloss 0..1, sway 0..1, what drives its light, phase). One material draws the lot.
const V = new THREE.Vector3(), N = new THREE.Vector3(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), E = new THREE.Euler();
const spare = [], turned = new THREE.Matrix4(), tint = new Map();
export const rgb = (h) => { if (Array.isArray(h)) return h; let c = tint.get(h); if (!c) { const k = new THREE.Color(h); tint.set(h, (c = [k.r, k.g, k.b])); } return c; };

export class Prop {
  constructor(white = [0.5, 0.5]) { this.white = white; this.p = new Grow(); this.n = new Grow(); this.t = new Grow(); this.c = new Grow(); this.m = new Grow(); this.i = new Grow('u32'); this.v = 0; this.M = new THREE.Matrix4(); this.stack = []; this.ink = { col: [0.5, 0.5, 0.5], glow: 0, gloss: 0.3, sway: 0, sig: 0, ph: 0 }; }
  /** set the pen: colour, glow, gloss, sway, sig, ph stay until changed */
  pen(col, o = {}) { Object.assign(this.ink, { glow: 0, gloss: 0.3, sway: 0, sig: 0, ph: 0 }, o); this.ink.col = rgb(col); return this; }
  /** run fn inside a moved, turned frame */
  at(x, y, z, ry, fn, rx = 0, rz = 0, s = 1) { const was = spare.pop() || new THREE.Matrix4(); was.copy(this.M); this.M.multiply(turned.compose(V.set(x, y, z), Q.setFromEuler(E.set(rx, ry, rz, 'YXZ')), S.setScalar(s))); fn(this); this.M.copy(was); spare.push(was); return this; }
  vert(x, y, z, nx, ny, nz, u = this.white[0], w = this.white[1]) {
    V.set(x, y, z).applyMatrix4(this.M); N.set(nx, ny, nz).transformDirection(this.M); const k = this.ink;
    this.p.push(V.x, V.y, V.z); this.n.push(N.x, N.y, N.z); this.t.push(u, w); this.c.push(k.col[0], k.col[1], k.col[2], k.glow); this.m.push(k.gloss, k.sway, k.sig, k.ph); return this.v++;
  }
  face(a, b, c, d, uv = null) { // counter-clockwise from outside
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = d[0] - a[0], vy = d[1] - a[1], vz = d[2] - a[2]; let x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx; const l = Math.hypot(x, y, z) || 1; x /= l; y /= l; z /= l;
    const T = uv ? [[uv[0], uv[1]], [uv[2], uv[1]], [uv[2], uv[3]], [uv[0], uv[3]]] : null, k = this.v;
    [a, b, c, d].forEach((q, i) => (T ? this.vert(q[0], q[1], q[2], x, y, z, T[i][0], T[i][1]) : this.vert(q[0], q[1], q[2], x, y, z)));
    this.i.push(k, k + 1, k + 2, k, k + 2, k + 3); return this;
  }
  /** an upright picture facing +z */
  panel(x, y, z, w, h, uv = null) { w /= 2; h /= 2; return this.face([x - w, y - h, z], [x + w, y - h, z], [x + w, y + h, z], [x - w, y + h, z], uv); }
  /** a box with its edges broken: r is the chamfer. Centred at x,y,z */
  box(x, y, z, w, h, d, r = 0) {
    const a = w / 2, b = h / 2, c = d / 2; r = Math.min(r, a * 0.9, b * 0.9, c * 0.9);
    const P = (sx, sy, sz, k) => [x + sx * (k === 0 ? a : a - r), y + sy * (k === 1 ? b : b - r), z + sz * (k === 2 ? c : c - r)];
    const f = (k, s) => { const o = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([p, q]) => (k === 0 ? P(s, q, -p * s, 0) : k === 1 ? P(p, s, -q * s, 1) : P(p * s, q, s, 2))); this.face(...o); };
    for (let k = 0; k < 3; k++) { f(k, 1); f(k, -1); }
    if (r > 0.0005) {
      for (const s of [-1, 1]) for (const t of [-1, 1]) {
        const e = (A, B, C, D, flip) => (flip ? this.face(D, C, B, A) : this.face(A, B, C, D));
        e(P(s, -1, t, 0), P(s, -1, t, 2), P(s, 1, t, 2), P(s, 1, t, 0), s * t > 0 ? false : true);   // uprights
        e(P(-1, s, t, 1), P(-1, s, t, 2), P(1, s, t, 2), P(1, s, t, 1), s * t < 0 ? true : false);   // along x
        e(P(s, t, -1, 0), P(s, t, -1, 1), P(s, t, 1, 1), P(s, t, 1, 0), s * t > 0 ? true : false);   // along z
      }
      for (const s of [-1, 1]) for (const t of [-1, 1]) for (const u of [-1, 1]) { const A = P(s, t, u, 0), B = P(s, t, u, 1), C = P(s, t, u, 2); if (s * t * u > 0) this.face(A, B, C, C); else this.face(C, B, A, A); }
    }
    return this;
  }
  /** a turned shape: rows [radius, height] from the bottom up, round the y axis. smooth: rounded, else faceted rows */
  lathe(x, y, z, rows, seg = 12, { cap = true, arc = Math.PI * 2, uv = null, a0 = 0, flat = false } = {}) {
    const k = rows.length, put = (r, h, nr, ny, j, v) => { const a = a0 + (arc * j) / seg, c = Math.sin(a), s = Math.cos(a); return uv ? this.vert(x + c * r, y + h, z + s * r, c * nr, ny, s * nr, uv[0] + ((uv[2] - uv[0]) * j) / seg, uv[1] + (uv[3] - uv[1]) * v) : this.vert(x + c * r, y + h, z + s * r, c * nr, ny, s * nr); };
    const nor = (i, j) => { const dr = rows[j][0] - rows[i][0], dh = rows[j][1] - rows[i][1], l = Math.hypot(dr, dh) || 1; return [dh / l, -dr / l]; };
    if (flat) for (let i = 0; i < k - 1; i++) { const nn = nor(i, i + 1), s0 = this.v; for (let j = 0; j <= seg; j++) { put(rows[i][0], rows[i][1], nn[0], nn[1], j, i / (k - 1)); put(rows[i + 1][0], rows[i + 1][1], nn[0], nn[1], j, (i + 1) / (k - 1)); } for (let j = 0; j < seg; j++) { const q = s0 + j * 2; this.i.push(q, q + 2, q + 3, q, q + 3, q + 1); } }
    else { const s0 = this.v; for (let i = 0; i < k; i++) { const nn = nor(Math.max(0, i - 1), Math.min(k - 1, i + 1)); for (let j = 0; j <= seg; j++) put(rows[i][0], rows[i][1], nn[0], nn[1], j, i / (k - 1)); } for (let i = 0; i < k - 1; i++) for (let j = 0; j < seg; j++) { const q = s0 + i * (seg + 1) + j; this.i.push(q, q + 1, q + seg + 2, q, q + seg + 2, q + seg + 1); } }
    if (cap) for (const [row, s] of [[rows[0], -1], [rows[k - 1], 1]]) { if (row[0] < 0.002) continue; const m = this.vert(x, y + row[1], z, 0, s, 0), s1 = this.v; for (let j = 0; j <= seg; j++) { const a = a0 + (arc * j) / seg; this.vert(x + Math.sin(a) * row[0], y + row[1], z + Math.cos(a) * row[0], 0, s, 0); } for (let j = 0; j < seg; j++) s > 0 ? this.i.push(m, s1 + j, s1 + j + 1) : this.i.push(m, s1 + j + 1, s1 + j); }
    return this;
  }
  cyl(x, y, z, r0, r1, h, seg = 10, cap = true) { return this.lathe(x, y, z, [[r0, 0], [r1, h]], seg, { cap }); }
  /** a round bar between or along points [[x,y,z],...]; r a number or one per point */
  bar(pts, r, seg = 6, cap = false) {
    const n = pts.length, T = new THREE.Vector3(), R = new THREE.Vector3(), W = new THREE.Vector3(), O = new THREE.Vector3(), rad = (i) => (Array.isArray(r) ? r[i] : r), s0 = this.v;
    for (let i = 0; i < n; i++) {
      const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)]; T.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize();
      if (!i) R.set(Math.abs(T.y) > 0.9 ? 1 : 0, Math.abs(T.y) > 0.9 ? 0 : 1, 0); R.addScaledVector(T, -R.dot(T)).normalize(); W.crossVectors(T, R);
      for (let j = 0; j <= seg; j++) { const g = (j / seg) * Math.PI * 2; O.copy(R).multiplyScalar(Math.cos(g)).addScaledVector(W, Math.sin(g)); this.vert(pts[i][0] + O.x * rad(i), pts[i][1] + O.y * rad(i), pts[i][2] + O.z * rad(i), O.x, O.y, O.z); }
    }
    for (let i = 0; i < n - 1; i++) for (let j = 0; j < seg; j++) { const q = s0 + i * (seg + 1) + j; this.i.push(q, q + 1, q + seg + 2, q, q + seg + 2, q + seg + 1); }
    if (cap) for (const [i, s] of [[0, -1], [n - 1, 1]]) { const a = pts[Math.max(0, i - (s > 0 ? 1 : 0))], b = pts[i ? i : 1]; T.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize().multiplyScalar(s); const m = this.vert(...pts[i], T.x, T.y, T.z), q = s0 + i * (seg + 1); for (let j = 0; j < seg; j++) s > 0 ? this.i.push(m, q + j, q + j + 1) : this.i.push(m, q + j + 1, q + j); }
    return this;
  }
  ring(x, y, z, R, r, axis = 'z', seg = 20, sec = 6, arc = Math.PI * 2, a0 = 0) { const pts = []; for (let i = 0; i <= seg; i++) { const a = a0 + (arc * i) / seg, c = Math.cos(a) * R, s = Math.sin(a) * R; pts.push(axis === 'z' ? [x + c, y + s, z] : axis === 'x' ? [x, y + s, z + c] : [x + c, y, z + s]); } return this.bar(pts, r, sec); }
  geometry() {
    const g = new THREE.BufferGeometry(); for (const [k, a, s] of [['position', this.p, 3], ['normal', this.n, 3], ['uv', this.t, 2], ['aC', this.c, 4], ['aM', this.m, 4]]) g.setAttribute(k, new THREE.BufferAttribute(a.done(), s));
    g.setIndex(new THREE.BufferAttribute(corners(this.i, this.v), 1)); ball(g); for (const l of [this.p, this.n, this.t, this.c, this.m, this.i]) l.give(); this.v = 0; return g;
  }
}

// ---------------------------------------------------------------- its material
// aM.z, what drives the light: 0 steady, 1 a tired tube, 2 green 3 amber 4 red (road signals), 5 walk 6 wait (people signals), 7 flasher.
// Add 10 for the crossing street, which runs half a turn behind.
export const SIG = { STEADY: 0, TIRED: 1, GREEN: 2, AMBER: 3, RED: 4, WALK: 5, WAIT: 6, FLASH: 7 };
export const signal = { uSig: { value: new THREE.Vector2(0, 0) } }; // x: 0 runs by itself, 1 road green, 2 road amber, 3 road red. y: clock offset
export const SIGNAL = /* glsl */ `uniform vec2 uSig;
float hs(float p){ return fract(sin(p * 127.1) * 43758.5453); }
      float sigOn(float k, float ph){
        if (k < .5) return 1.;
        if (k < 1.5) { float t = floor(uTime * 14.) + ph * 91.; return step(.2, hs(t)) * (hs(floor(uTime * .6) + ph * 37.) > .7 ? 1. : .0) + (hs(floor(uTime * .6) + ph * 37.) > .7 ? 0. : 1.); }
        if (k > 6.5 && k < 9.) return step(.5, fract(uTime * 1.1 + ph));
        bool far = k > 9.; if (far) k -= 10.;
        float c = mod(uTime + uSig.y + (far ? 22. : 0.), 44.), road = c < 17. ? 1. : c < 20. ? 2. : 3.;
        if (uSig.x > .5 && uSig.x < 1.5) { road = far ? 3. : 1.; c = far ? 30. : 5.; } else if (uSig.x > 1.5 && uSig.x < 2.5) road = far ? 3. : 2.; else if (uSig.x > 2.5) { road = far ? 1. : 3.; c = far ? 5. : 30.; }
        if (k < 2.5) return step(abs(road - 1.), .1); if (k < 3.5) return step(abs(road - 2.), .1); if (k < 4.5) return step(abs(road - 3.), .1);
        float walk = c > 22. && c < 40. ? (c > 35. ? step(.5, fract(uTime * 2.)) : 1.) : 0.; float wait = c > 22. && c < 40. ? 0. : 1.;
        return k < 5.5 ? walk : wait;
      }
`;
export function propMaterial(map) {
  return new THREE.ShaderMaterial({
    uniforms: { ...LIFE, ...signal, map: { value: map } }, side: THREE.DoubleSide,
    vertexShader: /* glsl */ `
      attribute vec4 aC, aM; uniform float uTime;
      varying vec4 vC; varying vec3 vN, vP; varying vec2 vUv; varying float vG;
      ${SIGNAL}
      void main(){
        vec4 p = vec4(position, 1.); vec3 n = normal;
        #ifdef USE_INSTANCING
          p = instanceMatrix * p; n = mat3(instanceMatrix) * n;
        #endif
        p = modelMatrix * p; vN = mat3(modelMatrix) * n;
        if (aM.y > 0.) { float a = uTime * 1.3 + aM.w * 6.28 + p.x * .3; p.xz += vec2(sin(a) + .4 * sin(a * 2.3), cos(a * .8 + 1.) * .8) * aM.y * .06; p.y += aM.y * .01 * sin(a * 1.7); }
        vP = p.xyz; vUv = uv; vC = aC; vG = aM.x;
        if (aC.a > 0.) { float on = sigOn(aM.z, aM.w); vC.a *= on; vC.rgb *= mix(.12, 1., on); }
        gl_Position = projectionMatrix * viewMatrix * p; }`,
    fragmentShader: /* glsl */ `
      ${STREET}
      uniform sampler2D map; varying vec4 vC; varying vec3 vN, vP; varying vec2 vUv; varying float vG;
      void main(){
        vec4 t = texture2D(map, vUv); if (t.a < .45) discard;
        vec3 V = normalize(cameraPosition - vP), n = normalize(vN); if (dot(n, V) < 0.) n = -n;
        vec3 alb = vC.rgb * t.rgb; Str s = street(vP);
        float d = length(cameraPosition - vP), grime = 1. - .35 * vn(vP.xz * 2.3 + vP.y * 3.1) * smoothstep(40., 6., d);
        vec3 col = alb * grime * lit(s, n, vP.y, .15) + sheen(s, n, V, vG) * vG * 1.6 + alb * vec3(1., .95, .85) * headlight(vP, n) * 3.;
        col += alb * sunFall(vP, n, sunSeen(vP, n));                 // SUN
        float on = lampOn(vP); col = col * mix(.38, 1., on) + alb * vC.a * mix(.05, 1., on);
        gl_FragColor = vec4(fogged(col, vP), 1.);
      }`,
  });
}
/** triangles and draw calls of a group, for the notes */
export function count(group) { let draws = 0, tris = 0; group.traverse((o) => { if (!o.isMesh || !o.visible) return; draws++; const g = o.geometry, n = (g.index ? g.index.count : g.attributes.position.count) / 3; tris += n * (o.isInstancedMesh ? o.count : g.isInstancedBufferGeometry ? g.instanceCount : 1); }); return { draws, tris: Math.round(tris) }; }
export { THREE, COMMON };
