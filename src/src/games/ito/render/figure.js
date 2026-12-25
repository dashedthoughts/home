// A sculpted figure (baked by tools/review/art/ito/bake) as one skinned mesh: up to three bones a point, a shade baked into every hollow,
// and how loosely each point hangs, for hair and hems in the wind. Two film tones and a deep one, a crisp edge, light from the scene behind.
import * as THREE from 'three';
import { shared, GLSL_COMMON, additive } from './materials.js';
import { BIND, B, NB } from './rig.js';

const bytes = (s) => { const t = atob(s), a = new Uint8Array(t.length); for (let i = 0; i < t.length; i++) a[i] = t.charCodeAt(i); return a.buffer; };
export function figureGeometry(d) {
  const g = new THREE.BufferGeometry(), P = new Uint16Array(bytes(d.p)), F = new Float32Array(P.length);
  for (let i = 0; i < P.length; i++) F[i] = P[i] * d.s + d.o[i % 3];
  g.setAttribute('position', new THREE.BufferAttribute(F, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(new Int8Array(bytes(d.q)), 3, true));
  g.setAttribute('aA', new THREE.BufferAttribute(new Uint8Array(bytes(d.a)), 4)); // bone, bone, bone, part
  g.setAttribute('aW', new THREE.BufferAttribute(new Uint8Array(bytes(d.w)), 4, true)); // weight, weight, shade, looseness
  g.setIndex(new THREE.BufferAttribute(new Uint16Array(bytes(d.i)), 1));
  return g;
}
// inverse bind matrices, by bone index
const ORDER = Object.keys(B), m = new THREE.Matrix4(), e = new THREE.Euler(), q = new THREE.Quaternion(), one = new THREE.Vector3(1, 1, 1);
export const BIND_M = ORDER.map((k) => new THREE.Matrix4().compose(new THREE.Vector3(...BIND[k].o), q.setFromEuler(e.set(BIND[k].r[0], BIND[k].r[1], BIND[k].r[2], 'YXZ')), one));
export const BIND_INV = BIND_M.map((a) => a.clone().invert());
void m;

// parts: 0 skin 1 hair 2 jacket 3 trousers 4 shoe 5 sole 6 parcel 7 red cloth 8 glove 9 sleeve 10 sleeve 11 trousers 12 rib 13 strap 14 scarf tails 15 label
export const LOOK = {
  lit: ['#e9b48e', '#33303f', '#c98f35', '#39405c', '#4a4550', '#d9d0bd', '#b98a56', '#d8202e', '#2b2833', '#c98f35', '#c98f35', '#39405c', '#6e4a2c', '#3a3440', '#d8202e', '#ece2cc'],
  shade: ['#a8685f', '#17162a', '#75503a', '#1f2440', '#262338', '#8a8296', '#6d4c48', '#8d1030', '#15132a', '#75503a', '#75503a', '#1f2440', '#38263a', '#1d1a30', '#8d1030', '#8f8794'],
};
const col = (l) => l.map((h) => { const n = parseInt(h.slice(1), 16); return new THREE.Vector3((n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255); });

const VERT = /* glsl */ `
  attribute vec4 aA; attribute vec4 aW;
  uniform mat4 uB[${NB}]; uniform vec3 uLit[16]; uniform vec3 uShd[16]; uniform vec3 uFlow; uniform float uT; uniform float uBase; uniform vec2 uHang;
  varying vec3 vN; varying vec3 vW; varying vec3 vR; varying float vAo; flat varying vec3 vC; flat varying vec3 vD; flat varying float vI;
  void main() {
    float w2 = max(0.0, 1.0 - aW.x - aW.y);
    mat4 b = uB[int(aA.x + 0.5)] * aW.x + uB[int(aA.y + 0.5)] * aW.y + uB[int(aA.z + 0.5)] * w2;
    vec3 q = position;
    #if FINE == 1
    if (aA.x > 2.5 && aA.x < 4.5) q.y += -0.003 * smoothstep(1.5, 1.5475, q.y) + 0.01 * smoothstep(1.55, 1.64, q.y) - 0.016 * smoothstep(1.665, 1.79, q.y);
    #endif
    vec4 w = b * vec4(q, 1.0);
    // an arm that hangs lets its shoulder down with it
    float sd = position.x > 0.0 ? 1.0 : -1.0, cap = (1.0 - smoothstep(0.02, 0.1, length(position.xy - vec2(sd * 0.198, 1.452)))) * (sd > 0.0 ? uHang.x : uHang.y) * step(1.5, aA.w); w.xyz += mat3(uB[2]) * vec3(-sd * 0.016, -0.034, 0.0) * cap;
    float l = aW.w; vec3 wind = uFlow * l;
    wind *= 1.0 + 0.22 * sin(uT * 13.0 + position.y * 26.0 + position.x * 31.0);
    w.xyz += wind + vec3(0.0, length(uFlow) * 0.02, 0.0) * sin(uT * 17.0 + position.x * 40.0) * l;
    vN = normalize(mat3(b) * normal); vW = w.xyz; vR = position; vAo = aW.z;
    int p = int(aA.w + 0.5); vC = uLit[p]; vD = uShd[p]; vI = uBase + aA.w;
    gl_Position = projectionMatrix * viewMatrix * vec4(w.xyz, 1.0);
  }`;
// light on people. uSelf: how much of the low sun reaches them (the game asks the shadow map); the rest is the open sky and the street.
export const FILM = /* glsl */ `
  uniform float uSelf; uniform vec3 uFace; uniform vec3 uHor; uniform vec3 uGlowC;
  vec3 film(vec3 lit, vec3 shade, vec3 n, vec3 w, float ao, float lift) {
    vec3 v = normalize(uCamPos - w);
    vec3 sky = normalize(vec3(uFace.x, 0.75, uFace.z));
    float ks = dot(n, uSun), kf = dot(n, sky);
    float k = mix(kf, ks, uSelf * 0.8) + (ao - 0.8) * 0.8 + lift;
    float aa = fwidth(k) * 0.75 + 0.012;
    float a = smoothstep(0.16 - aa, 0.16 + aa, k), deep = smoothstep(-0.52 - aa, -0.52 + aa, k + (ao - 1.0) * 0.55);
    vec3 warm = mix(vec3(0.86, 0.9, 1.02), vec3(1.0) * (0.5 + 0.62 * uKey), uSelf), cool = 0.6 + 0.6 * uAmb;
    vec3 c = mix(shade * cool, lit * warm, a);
    c = mix(c * vec3(0.62, 0.6, 0.74), c, deep);
    // the burning sky behind: a hard edge of it on whatever turns toward it
    vec3 back = normalize(vec3(uSun.x, 0.25, uSun.z)); float f = 1.0 - max(dot(n, v), 0.0);
    float rim = smoothstep(0.62, 0.7, f + 0.22 * dot(n, back)) * smoothstep(0.0, 0.25, dot(n, back) + 0.1) * smoothstep(0.76, 0.86, ao);
    c = mix(c, uGlowC * 1.02, rim * (0.42 + 0.5 * uSelf + 0.25 * max(0.0, -dot(v, back))));
    // and a little of the street from below
    c += vec3(1.0, 0.56, 0.3) * 0.12 * uNeon * smoothstep(0.35, 0.8, -n.y) * exp(-max(w.y, 0.0) / 24.0);
    return c;
  }`;

// one figure out of several files: a body, a head, a head of hair
export function joinFigure(list) {
  const gs = list.map(figureGeometry), g = new THREE.BufferGeometry(); let n = 0; const ix = [];
  for (const q of gs) { for (const i of q.index.array) ix.push(n + i); n += q.attributes.position.count; }
  for (const [k, T, m, norm] of [['position', Float32Array, 3, false], ['normal', Int8Array, 3, true], ['aA', Uint8Array, 4, false], ['aW', Uint8Array, 4, true]]) { const a = new T(n * m); let o = 0; for (const q of gs) { a.set(q.attributes[k].array, o); o += q.attributes[k].array.length; } g.setAttribute(k, new THREE.BufferAttribute(a, m, norm)); }
  g.setIndex(ix); for (const q of gs) q.dispose(); return g;
}
export const HEAD_SIZE = 1.05; // the sculpted heads on the grown-ups' bodies: about seven and a half to the figure
export const ARM = 0.93; // grown-ups' arms, so that the wrist hangs at the hip
// where the face sits in the head: eyes half way, a little more chin, a lower crown (the same sum is in VERT)
const sst = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
export const headWarp = (y) => y - 0.003 * sst(1.5, 1.5475, y) + 0.01 * sst(1.55, 1.64, y) - 0.016 * sst(1.665, 1.79, y);
// men broader across the shoulders, women narrower there and at the waist; only what hangs on the trunk, the arms go with their bones
export function buildOf(p, a, w, n, top, waist) {
  for (let k = 0; k < n; k++) { const part = a[k * 4 + 3]; if (part < 2 || part === 7 || a[k * 4] === 21) continue; const y = p[k * 3 + 1], W = [w[k * 4] / 255, w[k * 4 + 1] / 255]; W.push(Math.max(0, 1 - W[0] - W[1])); let t = 0; for (let i = 0; i < 3; i++) if (a[k * 4 + i] <= 2) t += W[i];
    const m = Math.exp(-(((y - 1.12) / 0.09) ** 2)), u = Math.min(1, Math.max(0, (y - 1.2) / 0.2)); p[k * 3] *= 1 + t * (waist * m + top * u); p[k * 3 + 2] *= 1 + t * waist * 0.66 * m; }
}

export function figureMaterials(uB, look = LOOK, face = null, fine = false) { // fine: cleaner shade on the face and one ring of light on the hair
  const u = { ...shared, uB, uLit: { value: col(look.lit) }, uShd: { value: col(look.shade) }, uFlow: { value: new THREE.Vector3() }, uT: { value: 0 }, uHang: { value: new THREE.Vector2() }, uBase: { value: 232 }, uSelf: { value: 0 }, uFace: { value: new THREE.Vector3(-0.5, 0, 0.6) }, uTape: { value: 1 }, uFaceT: { value: face }, uBlink: { value: 0 } };
  const body = new THREE.ShaderMaterial({ uniforms: u, defines: { FINE: fine ? 1 : 0 }, vertexShader: VERT, fragmentShader: /* glsl */ `${GLSL_COMMON}${FILM}
    uniform sampler2D uFaceT; uniform float uBlink; uniform float uTape;
    varying vec3 vN; varying vec3 vW; varying vec3 vR; varying float vAo; flat varying vec3 vC; flat varying vec3 vD; flat varying float vI;
    void main() {
      vec3 n = normalize(vN); float part = floor(vI - 232.0 + 0.5);
      vec3 lit = vC, shd = vD; float lift = 0.0;
      vec2 fu = vec2(vR.x / 0.17 + 0.5, (vR.y - 1.552) / 0.17); fu.x = clamp(fu.x, 0.01, 0.99); float px = max(fwidth(vR.y), fwidth(vR.x)), small = smoothstep(0.0015, 0.003, px); // how much of the face one pixel covers
      vec4 f = mix(texture2D(uFaceT, vec2((fu.x + uBlink) * 0.25, fu.y)), texture2D(uFaceT, vec2((fu.x + uBlink + 2.0) * 0.25, fu.y)), small);
      float onFace = step(part, 0.5) * step(0.035, vR.z) * step(1.55, vR.y) * f.a;
      // seams, a zip, pockets and a pale band that catches headlamps: drawn on the cloth, by where it is on the pattern
      float coat = step(1.5, part) * step(part, 2.5), arm = step(8.5, part) * step(part, 10.5), ax = abs(vR.x), pw = fwidth(vR.y) + fwidth(vR.x), ln = 0.0016 + pw * 0.6, seam = 0.0, tape = 0.0;
      seam = max(seam, coat * step(0.0, vR.z) * (1.0 - smoothstep(ln, ln + pw, ax)));
      { vec2 pk = abs(vec2(ax - 0.088, vR.y - 1.085)) - vec2(0.038, 0.036); float bd = abs(max(pk.x, pk.y)); seam = max(seam, coat * step(0.0, vR.z) * (1.0 - smoothstep(ln, ln + pw, bd)) * step(vR.y, 1.121 + ln)); }
      seam = max(seam, coat * (1.0 - smoothstep(ln, ln + pw, abs(vR.y - 1.352 + ax * 0.12))));
      { float along = (ax - 0.178) * 0.6594 - (vR.y - 1.405) * 0.7518; tape = uTape * max(arm * step(abs(along - 0.165), 0.014), coat * step(abs(vR.y - 1.262), 0.0145)); }
      lit = mix(lit, vec3(0.93, 0.9, 0.8), tape); shd = mix(shd, vec3(0.5, 0.47, 0.56), tape);
      #if FINE == 1
      float fr = step(part, 0.5) * smoothstep(1.55, 1.565, vR.y) * smoothstep(0.02, 0.045, vR.z), ao = mix(mix(vAo, 0.84, step(part, 0.5) * step(1.45, vR.y)), max(vAo, 0.66), step(0.5, part) * step(part, 1.5));
      vec3 c = film(lit, shd, n, vW, ao, lift + 0.06 * fr);
      { // what the fringe throws on the brow
        float fy = 1.683 + 0.12 * vR.x + 0.003 * sin(vR.x * 130.0), brow = smoothstep(fy - px, fy + px, vR.y);
        c = mix(c, min(c, mix(vD, vC, 0.12) * (0.56 + 0.5 * uAmb)), step(part, 0.5) * step(0.0, vR.z) * brow * 0.9); }
      #else
      vec3 c = film(lit, shd, n, vW, vAo, lift);
      #endif
      float jaw = vR.y - (FINE == 1 ? 1.5505 + max(0.0, 0.056 - vR.z) * 0.62 : 1.553 + (0.05 - vR.z) * 0.8), under = step(part, 0.5) * step(1.45, vR.y) * (1.0 - smoothstep(-0.002 - pw, 0.002 + pw, jaw)); // the shadow the jaw throws on the neck
      c = mix(c, vD * vec3(0.62, 0.52, 0.66) * (0.6 + 0.6 * uAmb), under * 0.85);
      #if FINE == 1
      c *= 1.0 + 0.24 * step(part, 0.5) * (1.0 - under);
      #else
      c *= 1.0 + 0.16 * step(part, 0.5) * (1.0 - under);
      #endif
      { // the west on one cheek
        vec3 vv = normalize(uCamPos - vW), bw = normalize(normalize(vec3(uSun.x, 0.1, uSun.z)) + vv * 0.75); float kw = dot(n, bw), aw = fwidth(kw) + 0.02, cheek = step(part, 0.5) * smoothstep(0.018, 0.026, abs(vR.x)) * smoothstep(0.6 - aw, 0.6 + aw, kw) * smoothstep(0.5, 0.65, vAo) * (1.0 - smoothstep(0.2, 0.7, dot(vv, normalize(vec3(uSun.x, 0.1, uSun.z))))); // wrapped round to the side we see
        c = mix(c, vC * mix(vec3(1.0), uGlowC, 0.45) * 1.02, cheek * (FINE == 1 ? 0.0 : 0.85) * (1.0 - under)); }
      #if FINE == 1
      { // against the light: the low sun takes the side of the face that is turned to it, with one edge
        vec3 ws = normalize(vec3(uSun.x, 0.1, uSun.z)), vv = normalize(uCamPos - vW); float kw = dot(n, ws), aw = fwidth(kw) + 0.015, on2 = step(part, 0.5) * smoothstep(0.06 - aw, 0.06 + aw, kw) * (1.0 - smoothstep(-0.1, 0.3, dot(vv, ws))) * (1.0 - under);
        c = mix(c, vC * mix(vec3(1.0), uGlowC, 0.4) * 1.04, on2 * 0.92); }
      #endif
      c = mix(c, f.rgb * (0.45 + 0.4 * uAmb + 0.3 * uSelf), onFace);
      c = mix(c, c * vec3(0.42, 0.36, 0.44), seam * 0.8);
      // hair: one cut band of light, broken like brush strokes
      vec3 v = normalize(uCamPos - vW), hs = normalize((vR - vec3(0.0, 1.69, -0.012)) * vec3(12.1, 11.2, 10.0)); float ha = atan(hs.x, hs.z);
      float on = step(0.5, part) * step(part, 1.5);
      c = mix(c, c * vec3(0.4, 0.42, 0.55), on * (1.0 - smoothstep(FINE == 1 ? 0.3 : 0.5, FINE == 1 ? 0.5 : 0.62, vAo)) * (FINE == 1 ? 0.75 : 1.0));
      #if FINE == 1
      // one ring of light round the crown, its lower edge torn into points of unequal length, broken where a lock turns away
      float hc = ha * 3.4 + 0.7 * sin(ha * 2.0), hi = floor(hc), hf = abs(fract(hc) - 0.5) * 2.0, r1 = hash11(hi + 3.0), r2 = hash11(hi * 1.7 + 9.0), hw = fwidth(hs.y) + 0.01;
      float top2 = 0.735 + 0.02 * r2, low = 0.67 - (0.01 + 0.17 * r1 * r1) * (1.0 - hf), st = smoothstep(low - hw, low + hw, hs.y) * (1.0 - smoothstep(top2 - hw, top2 + hw, hs.y)), look = smoothstep(0.3, 0.75, dot(n, normalize(v + vec3(uFace.x, 0.9, uFace.z) * 0.6)));
      #else
      // short strokes of unequal length, tapered at both ends, a gap wherever one lock stops
      float hc = ha * 4.6 + 0.6 * sin(ha * 3.0), hi = floor(hc), hf = fract(hc) - 0.5, r1 = hash11(hi + 3.0), r2 = hash11(hi * 1.7 + 9.0), len = (0.06 + 0.1 * r1) * step(0.24, r2);
      float st = 1.0 - smoothstep(0.75, 1.0, length(vec2(hf / (0.2 + 0.26 * r2), (hs.y - 0.7 - 0.09 * (r1 - 0.5)) / max(len, 0.001)))), look = smoothstep(0.3, 0.75, dot(n, normalize(v + vec3(uFace.x, 0.9, uFace.z) * 0.6)));
      #endif
      c = mix(c, vec3(0.36, 0.38, 0.52) * (0.5 + 0.7 * uAmb), on * st * look * (0.8 - 0.35 * small));
      // the west behind it: the edge of the hair burns
      vec3 bk = normalize(vec3(uSun.x, 0.2, uSun.z)); float edge = 1.0 - max(dot(n, v), 0.0);
      c = mix(c, uGlowC * 0.95, on * smoothstep(0.6, 0.72, edge + 0.3 * dot(n, bk)) * smoothstep(0.1, 0.4, dot(n, bk)) * 0.75 * smoothstep(0.45, 0.6, vAo));
      gl_FragColor = vec4(c, vI / 255.0);
    }` });
  const cloth = new THREE.ShaderMaterial({ uniforms: u, side: THREE.DoubleSide, vertexShader: 'varying vec3 vN; varying vec3 vW; attribute vec2 aS; varying vec2 vS; void main() { vN = normal; vW = position; vS = aS; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0); }', fragmentShader: /* glsl */ `${GLSL_COMMON}${FILM} uniform vec3 uLit[16]; uniform vec3 uShd[16]; varying vec3 vN; varying vec3 vW; varying vec2 vS;
    void main() { vec3 n = normalize(vN); if (!gl_FrontFacing) n = -n; float fold = 0.35 * sin(vS.x * 9.0 + vS.y * 2.6) * smoothstep(0.0, 0.3, vS.x);
      vec3 c = film(uLit[14], uShd[14], n, vW, 0.74, 0.32 + fold); float thru = uSelf * smoothstep(-0.2, 0.7, -dot(normalize(uCamPos - vW), uSun)); c = mix(c, vec3(1.0, 0.2, 0.13), 0.55 * thru) * vec3(1.0, 0.82, 0.86); c = mix(c, c * 0.8, step(0.86, abs(vS.y)));
      gl_FragColor = vec4(c, 246.0 / 255.0); }` });
  return { body, cloth, uniforms: u };
}
export function ghostMaterials(uB) {
  const u = { ...shared, uB, uLit: { value: col(LOOK.lit) }, uShd: { value: col(LOOK.shade) }, uFlow: { value: new THREE.Vector3() }, uT: { value: 0 }, uHang: { value: new THREE.Vector2() }, uBase: { value: 232 } };
  return { uniforms: u, body: new THREE.ShaderMaterial({ uniforms: u, ...additive({}), vertexShader: VERT, fragmentShader: /* glsl */ `${GLSL_COMMON} varying vec3 vN; varying vec3 vW; void main() { float r = 1.0 - max(dot(normalize(vN), normalize(uCamPos - vW)), 0.0); gl_FragColor = vec4(vec3(0.45, 0.85, 1.0), 0.1 + 0.55 * r * r); }` }) };
}

// the face, drawn like a cel: brow, upper lid, iris with a light in it, one stroke of nose, the mouth. Left half open eyes, right half shut.
// o: fine (for the sculpted heads), age, smile, lip (0 none .. 1 painted, with longer lashes), iris, eye (how open), brow (how heavy), glasses, beard, moustache
export function faceTexture(o = {}, size = 512) {
  const S = 512, c = document.createElement('canvas'), z = size / S; c.width = size * 4; c.height = size; const g = c.getContext('2d'); g.scale(z, z);
  const X = (x) => (x / 0.17 + 0.5) * S, Y = (y) => (1 - (y - 1.552) / 0.17) * S, INK = '#2a1722';
  const stroke = (pts, w, col2 = INK) => { // a tapered line through points
    const n = 26, q = (t) => { const u = 1 - t, [a, b, d, e2] = pts; return [u * u * u * a[0] + 3 * u * u * t * b[0] + 3 * u * t * t * d[0] + t * t * t * e2[0], u * u * u * a[1] + 3 * u * u * t * b[1] + 3 * u * t * t * d[1] + t * t * t * e2[1]]; };
    g.fillStyle = col2; const L = [], R = []; for (let i = 0; i <= n; i++) { const t = i / n, p = q(t), r = q(Math.min(1, t + 0.02)), o = q(Math.max(0, t - 0.02)), dx = r[0] - o[0], dy = r[1] - o[1], l = Math.hypot(dx, dy) || 1, k = (w * Math.pow(Math.sin(Math.PI * Math.min(1, 0.12 + t * 0.86)), 0.8)) / 2; L.push([p[0] - (dy / l) * k, p[1] + (dx / l) * k]); R.unshift([p[0] + (dy / l) * k, p[1] - (dx / l) * k]); }
    g.beginPath(); [...L, ...R].forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); g.closePath(); g.fill();
  };
  (o.fine ? fineFace : plainFace)(g, S, X, Y, stroke, o);
  // no dark fringe where the drawing ends
  const d = g.getImageData(0, 0, size * 4, size), a = d.data; for (let i = 0; i < a.length; i += 4) if (a[i + 3] === 0) { a[i] = 60; a[i + 1] = 30; a[i + 2] = 40; } g.putImageData(d, 0, 0);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.NoColorSpace; t.premultiplyAlpha = false; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = 4; return t;
}

function plainFace(g, S, X, Y, stroke, o) {
  const open = o.eye ?? 1, brow = o.brow ?? 1, age = o.age || 0, smile = o.smile || 0;
  for (const shut of [0, 1]) {
    g.save(); g.translate(shut * S, 0);
    for (const s of [-1, 1]) {
      const P = (x, y) => [X(s * x), Y(y > 1.665 ? y : 1.648 + (y - 1.648) * open - (o.eye ? smile * 0.0015 : 0))];
      if (!shut) {
        g.beginPath(); g.moveTo(...P(0.0165, 1.6445)); g.bezierCurveTo(...P(0.021, 1.656), ...P(0.037, 1.659), ...P(0.0465, 1.648)); g.bezierCurveTo(...P(0.043, 1.639), ...P(0.026, 1.6365), ...P(0.0165, 1.6445)); g.closePath(); g.save(); g.clip();
        g.fillStyle = '#a08d98'; g.fillRect(0, 0, S, S); g.fillStyle = '#6d5566'; g.fillRect(X(s * 0.03) - 60, Y(1.666), 120, Y(1.6525) - Y(1.666));
        const ix = X(s * 0.031), iy = Y(1.6478); g.fillStyle = '#1f121c'; g.beginPath(); g.ellipse(ix, iy, 29, 36, 0, 0, 7); g.fill(); g.fillStyle = '#5b3428'; g.beginPath(); g.ellipse(ix, iy + 14, 19, 17, 0, 0, 7); g.fill(); g.fillStyle = '#140a12'; g.beginPath(); g.ellipse(ix, iy - 1, 13, 17, 0, 0, 7); g.fill(); g.fillStyle = 'rgba(16,8,16,.6)'; g.fillRect(ix - 36, iy - 42, 72, 24);
        g.fillStyle = '#fff3e4'; g.beginPath(); g.ellipse(ix + 11, iy - 9, 7, 9, 0.3, 0, 7); g.fill(); g.restore();
        stroke([P(0.0125, 1.6435), P(0.019, 1.6605), P(0.039, 1.6645), P(0.054, 1.6455)], 19); stroke([P(0.027, 1.6365), P(0.034, 1.635), P(0.042, 1.6365), P(0.0475, 1.643)], 5); stroke([P(0.02, 1.6635), P(0.028, 1.6685), P(0.038, 1.6685), P(0.046, 1.6625)], 3.5, '#8a4a48');
      } else { stroke([P(0.0155, 1.6435), P(0.024, 1.6375), P(0.038, 1.6375), P(0.049, 1.6445)], 9); }
      stroke([P(0.011, 1.6705), P(0.022, 1.6785), P(0.039, 1.683), P(0.056, 1.672)], 16 * brow, age > 0.7 ? '#6f6468' : '#2c1b26');
      if (age) { const L = 'rgba(110,52,48,.55)'; stroke([P(0.053, 1.6495), P(0.058, 1.651), P(0.061, 1.653), P(0.064, 1.656)], 3 * age, L); stroke([P(0.053, 1.6445), P(0.058, 1.643), P(0.062, 1.6425), P(0.065, 1.641)], 3 * age, L); stroke([[X(s * 0.014), Y(1.617)], [X(s * 0.021), Y(1.611)], [X(s * 0.026), Y(1.602)], [X(s * 0.0265), Y(1.592)]], 5 * age, L); stroke([[X(s * 0.02), Y(1.634)], [X(s * 0.027), Y(1.6305)], [X(s * 0.036), Y(1.6305)], [X(s * 0.043), Y(1.634)]], 3.5 * age, L); }
      if (smile > 0.6) { g.fillStyle = 'rgba(214,96,80,.16)'; g.beginPath(); g.ellipse(X(s * 0.041), Y(1.622), 34, 22, 0, 0, 7); g.fill(); }
      if (o.glasses) { g.lineWidth = 6; g.strokeStyle = '#2a2230'; g.beginPath(); g.ellipse(X(s * 0.033), Y(1.6475), 62, 50, 0, 0, 7); g.stroke(); g.fillStyle = 'rgba(210,225,240,.13)'; g.fill(); g.beginPath(); g.moveTo(X(s * 0.0125), Y(1.65)); g.lineTo(X(0), Y(1.653)); g.stroke(); }
    }
    g.fillStyle = 'rgba(122,62,62,.8)'; g.beginPath(); g.moveTo(X(-0.0075), Y(1.6185)); g.lineTo(X(0.0065), Y(1.6185)); g.lineTo(X(0.0005), Y(1.6125)); g.closePath(); g.fill(); // the nose is only the shadow under it
    { const u = smile * 0.0045, d = smile * 0.003; if (o.beard) { g.fillStyle = 'rgba(58,44,50,.5)'; g.beginPath(); g.ellipse(X(0), Y(1.572), 92, 62, 0, 0, 7); g.fill(); } stroke([[X(-0.0165 - smile * 0.004), Y(1.592 + u)], [X(-0.006), Y(1.5945 - d)], [X(0.006), Y(1.5925 - d)], [X(0.0165 + smile * 0.004), Y(1.5945 + u)]], 5.5, '#5e2430'); if (o.moustache || o.beard) { stroke([[X(-0.024), Y(1.597)], [X(-0.012), Y(1.608)], [X(0.012), Y(1.608)], [X(0.024), Y(1.597)]], 22, o.beard ? '#3c3036' : '#77707a'); } } stroke([[X(-0.006), Y(1.5835)], [X(-0.002), Y(1.582)], [X(0.002), Y(1.582)], [X(0.006), Y(1.5835)]], 4, '#a8685f');
    g.restore();
  }
  // the same face from across a roof: fewer strokes, heavier, nothing pale
  for (const shut of [0, 1]) {
    g.save(); g.translate((2 + shut) * S, 0); const D = '#1a0d16';
    for (const s of [-1, 1]) {
      const P = (x, y) => [X(s * x), Y(y)], k = 0.55 + 0.45 * open;
      if (!shut) { g.fillStyle = D; g.beginPath(); g.ellipse(X(s * 0.0325), Y(1.6495), 40, 42 * k, 0, 0, 7); g.fill(); g.fillStyle = '#8f7f8a'; g.beginPath(); g.ellipse(X(s * 0.0325) - s * 40, Y(1.646), 8, 15 * k, 0, 0, 7); g.fill(); stroke([P(0.009, 1.6455), P(0.017, 1.665), P(0.042, 1.67), P(0.06, 1.6465)], 34, D); g.fillStyle = '#ffe9d2'; g.beginPath(); g.ellipse(X(s * 0.0325) + 12, Y(1.6545), 8, 9 * k, 0, 0, 7); g.fill(); }
      else stroke([P(0.01, 1.646), P(0.024, 1.6375), P(0.04, 1.6375), P(0.055, 1.6465)], 24, D);
      stroke([P(0.009, 1.6755), P(0.022, 1.685), P(0.04, 1.69), P(0.06, 1.676)], 30 * brow, age > 0.7 ? '#6f6468' : D); if (o.glasses) { g.lineWidth = 12; g.strokeStyle = '#2a2230'; g.beginPath(); g.ellipse(X(s * 0.033), Y(1.6475), 66, 56, 0, 0, 7); g.stroke(); }
    }
    g.fillStyle = 'rgba(96,44,52,.85)'; g.beginPath(); g.moveTo(X(-0.012), Y(1.6215)); g.lineTo(X(0.01), Y(1.6215)); g.lineTo(X(0), Y(1.6085)); g.closePath(); g.fill();
    if (o.beard) { g.fillStyle = 'rgba(58,44,50,.6)'; g.beginPath(); g.ellipse(X(0), Y(1.572), 92, 62, 0, 0, 7); g.fill(); } if (o.moustache || o.beard) stroke([[X(-0.024), Y(1.597)], [X(-0.012), Y(1.608)], [X(0.012), Y(1.608)], [X(0.024), Y(1.597)]], 24, o.beard ? '#3c3036' : '#77707a');
    stroke([[X(-0.019 - smile * 0.004), Y(1.592 + smile * 0.005)], [X(-0.007), Y(1.592)], [X(0.007), Y(1.591)], [X(0.019 + smile * 0.004), Y(1.594 + smile * 0.005)]], 14, '#4a1a28'); g.restore();
  }
}

// The drawing on the sculpted heads. The eye is long and calm: a heavy upper lid that thickens outward, its shadow on the white, a deep iris the lid cuts into, two lights.
function fineFace(g, S, X, Y, stroke, o) {
  const open = o.eye ?? 1, brow = o.brow ?? 1, age = o.age || 0, smile = o.smile || 0, lip = o.lip || 0, lash = lip ? 1 : 0, iris = o.iris || '#7b5233', old = age > 0.6, INK = '#1d1019', HAIR = o.browCol || (old ? '#7d7480' : '#2a1b24');
  const blob = (x, y, a, b, f, rot = 0) => { g.fillStyle = f; g.beginPath(); g.ellipse(x, y, a, b, rot, 0, 7); g.fill(); };
  const line = (pts, wd, c) => { // a line through points [x, y, width], smooth, as wide as each point says
    const n = pts.length, at = (t) => { const f = Math.min(n - 1.0001, t * (n - 1)), k = Math.floor(f), u = f - k, q = (a) => { const p0 = pts[Math.max(0, k - 1)][a], p1 = pts[k][a], p2 = pts[Math.min(n - 1, k + 1)][a], p3 = pts[Math.min(n - 1, k + 2)][a]; return 0.5 * (2 * p1 + (p2 - p0) * u + (2 * p0 - 5 * p1 + 4 * p2 - p3) * u * u + (3 * p1 - p0 - 3 * p2 + p3) * u * u * u); }; return [q(0), q(1), Math.max(0, q(2))]; };
    const L = [], Q = [], N = 40; for (let i = 0; i <= N; i++) { const a = at(Math.max(0, i / N - 0.01)), b = at(Math.min(1, i / N + 0.01)), p = at(i / N), dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, k = (p[2] * wd) / 2; L.push([p[0] - (dy / l) * k, p[1] + (dx / l) * k]); Q.unshift([p[0] + (dy / l) * k, p[1] - (dx / l) * k]); }
    g.fillStyle = c; g.beginPath(); [...L, ...Q].forEach((p, i) => (i ? g.lineTo(...p) : g.moveTo(...p))); g.closePath(); g.fill();
  };
  const M = (s, l) => l.map(([x, y, w = 1]) => [X(s * x), Y(y), w]), skinLine = 'rgba(128,62,56,.6)';
  const lidY = (y) => 1.6455 + (y - 1.6455) * open; // how far the upper lid is raised
  const UP = [[0.0158, 1.6424], [0.0198, 1.6514], [0.0272, 1.6566], [0.0358, 1.6567], [0.0438, 1.653], [0.0494, 1.6478]], LOW = [[0.0494, 1.6478], [0.0456, 1.6415], [0.0368, 1.6378], [0.0272, 1.638], [0.0196, 1.6402], [0.0158, 1.6424]];
  const trace = (s, l) => { const p = l.map(([x, y]) => [X(s * x), Y(y)]); for (let i = 0; i < p.length - 1; i++) { const a = p[Math.max(0, i - 1)], b = p[i], c = p[i + 1], d = p[Math.min(p.length - 1, i + 2)]; g.bezierCurveTo(b[0] + (c[0] - a[0]) / 6, b[1] + (c[1] - a[1]) / 6, c[0] - (d[0] - b[0]) / 6, c[1] - (d[1] - b[1]) / 6, c[0], c[1]); } };
  const wrinkles = (s) => { const L = 'rgba(128,66,58,.5)';
    if (age) { line(M(s, [[0.0165, 1.6125, 0.2], [0.0225, 1.606, 1], [0.0262, 1.599, 1], [0.0272, 1.592, 0]]), 4.5 * age, L); line(M(s, [[0.0525, 1.6475, 1], [0.0565, 1.6495, 0.8], [0.0605, 1.652, 0]]), 4 * age, L); line(M(s, [[0.0525, 1.6435, 1], [0.057, 1.643, 0.8], [0.0615, 1.6425, 0]]), 4 * age, L); }
    if (old) { line(M(s, [[0.0515, 1.6395, 1], [0.0555, 1.6375, 0.8], [0.0595, 1.6355, 0]]), 3.5, L); line(M(s, [[0.0205, 1.6335, 0], [0.028, 1.6305, 1], [0.0365, 1.6305, 1], [0.0435, 1.634, 0]]), 4, L); line(M(s, [[0.0305, 1.604, 0], [0.0338, 1.5985, 1], [0.0345, 1.592, 0]]), 3.5, L); line(M(s, [[0.0185, 1.5865, 0], [0.0205, 1.581, 1], [0.0195, 1.576, 0]]), 3, L); } };
  const brows = (s, k, c) => { const y = (lash ? 0.0015 : 0) + (old ? -0.0008 : 0), th = lash ? 0.62 : 1; line(M(s, [[0.0138, 1.6682 + y, 0.55], [0.0215, 1.6705 + y, 1], [0.0335, 1.6738 + y * 1.4, 0.95], [0.0445, 1.6728 + y, 0.6], [0.0555, 1.6678 + y, 0]]), 11 * brow * th * k, c); };
  const mouth = (k, c) => { const u = smile * 0.0032, w = 0.0142 + smile * 0.0028; line([[X(-w), Y(1.5905 + u), 0.35], [X(-w * 0.72), Y(1.5903 + u * 0.35), 0.9], [X(-0.003), Y(1.5908 - u * 0.35), 0.8], [X(0), Y(1.5901 - u * 0.4), 1], [X(0.003), Y(1.5908 - u * 0.35), 0.8], [X(w * 0.72), Y(1.5903 + u * 0.35), 0.9], [X(w), Y(1.5907 + u), 0.35]], 6 * k, c); };
  for (const shut of [0, 1]) {
    g.save(); g.translate(shut * S, 0);
    for (const s of [-1, 1]) {
      const U = UP.map(([x, y]) => [x, lidY(y)]);
      if (!shut) {
        g.beginPath(); g.moveTo(X(s * U[0][0]), Y(U[0][1])); trace(s, U); trace(s, LOW); g.closePath(); g.save(); g.clip();
        g.fillStyle = '#ece0df'; g.fillRect(0, 0, S, S); const ix = X(s * 0.0316), iy = Y(1.6474), rx = 26, ry = 29.5;
        blob(ix, iy, rx, ry, '#170d14'); g.save(); g.beginPath(); g.ellipse(ix, iy, rx - 2.6, ry - 2.6, 0, 0, 7); g.clip(); const G = g.createLinearGradient(0, iy - ry, 0, iy + ry); G.addColorStop(0.12, '#24141a'); G.addColorStop(0.55, iris); G.addColorStop(1, o.irisLow || '#d9a56c'); g.fillStyle = G; g.fillRect(ix - 30, iy - 34, 60, 68); g.restore(); blob(ix, iy - 1, 9.5, 11, '#120910');
        g.save(); g.translate(0, (Y(U[2][1] - 0.0043) - Y(U[2][1])) * 1); g.beginPath(); g.moveTo(X(s * 0.012), Y(1.67)); g.lineTo(X(s * U[0][0]), Y(U[0][1])); trace(s, U); g.lineTo(X(s * 0.056), Y(1.67)); g.closePath(); g.fillStyle = 'rgba(70,40,66,.52)'; g.fill(); g.restore(); // what the lid throws on it
        blob(ix - 8, iy - 8.5, 6.2, 7.2, '#fffaf2', -0.25); blob(ix + 9, iy + 11, 3.2, 3.8, 'rgba(255,240,222,.9)'); g.restore();
        const w = [0.35, 0.85, 1.05, 1.15, 1.4, 1.25]; line([...U.map(([x, y], i) => [X(s * x), Y(y + 0.0005 * w[i]), w[i]]), [X(s * (0.0524 + 0.0012 * lash)), Y(lidY(1.6468) + 0.0022 * lash), 0]], 8.2 + 1.4 * lash, INK); if (lash) line(M(s, [[0.0435, lidY(1.6528), 1], [0.0482, lidY(1.6512), 0.7], [0.0528, lidY(1.6518), 0]]), 6, INK);
        line(M(s, [[0.0488, 1.6466, 0.9], [0.0456, 1.6414, 1], [0.0388, 1.6381, 0.7], [0.031, 1.6374, 0]]), 3.6, '#5e333a'); // the lower lid, only its outer half
      } else line(M(s, [[0.017, 1.6435, 0.3], [0.024, 1.6402, 0.9], [0.0335, 1.6388, 1.1], [0.0425, 1.6408, 1.25], [0.0495, 1.6445, 0]]), 8.5, INK);
      const cy = shut ? -0.0035 : 0; line(M(s, [[0.0192, lidY(1.6572) + cy, 0], [0.027, lidY(1.6616) + cy, 1], [0.0368, lidY(1.6617) + cy, 0.9], [0.0462, lidY(1.657) + cy, 0]]), 3.4, skinLine);
      brows(s, 1, HAIR); wrinkles(s); if (lip) blob(X(s * 0.0435), Y(1.621), 34, 15, 'rgba(216,92,80,.1)');
      if (o.glasses) { g.lineWidth = 4.5; g.strokeStyle = '#2a2230'; g.beginPath(); g.ellipse(X(s * 0.033), Y(1.6455), 60, 45, 0, 0, 7); g.stroke(); g.fillStyle = 'rgba(210,225,240,.07)'; g.fill(); g.beginPath(); g.moveTo(X(s * 0.0132), Y(1.648)); g.quadraticCurveTo(X(s * 0.007), Y(1.6515), X(0), Y(1.6512)); g.stroke(); }
    }
    // the nose: one side of its tip, no more; the mouth: a line, the shade under the lower lip
    line([[X(-0.0052), Y(1.6148), 0.2], [X(-0.0022), Y(1.6132), 1], [X(0.0022), Y(1.6132), 1], [X(0.0052), Y(1.6148), 0.2]], 4, 'rgba(128,62,58,.8)');
    if (o.beard) { g.fillStyle = 'rgba(58,44,50,.5)'; g.beginPath(); g.moveTo(X(-0.0165), Y(1.581)); g.quadraticCurveTo(X(0), Y(1.5765), X(0.0165), Y(1.581)); g.quadraticCurveTo(X(0.0185), Y(1.562), X(0), Y(1.5515)); g.quadraticCurveTo(X(-0.0185), Y(1.562), X(-0.0165), Y(1.581)); g.fill(); }
    { const w = 0.0132 + smile * 0.002, u = smile * 0.0026, c = lip ? `rgba(176,58,66,${0.3 + 0.35 * lip})` : 'rgba(170,84,76,.2)'; g.fillStyle = c; g.beginPath(); g.moveTo(X(-w), Y(1.5907 + u)); g.quadraticCurveTo(X(-0.006), Y(1.5953), X(-0.0025), Y(1.5956)); g.lineTo(X(0), Y(1.5946)); g.lineTo(X(0.0025), Y(1.5956)); g.quadraticCurveTo(X(0.006), Y(1.5953), X(w), Y(1.5907 + u)); g.quadraticCurveTo(X(0.0095), Y(1.5832), X(0), Y(1.5828)); g.quadraticCurveTo(X(-0.0095), Y(1.5832), X(-w), Y(1.5907 + u)); g.fill(); if (lip) blob(X(0.002), Y(1.5866), 9, 2.4, 'rgba(255,220,204,.5)'); }
    mouth(1, '#5a2630'); line([[X(-0.0062), Y(1.5812), 0], [X(0), Y(1.5802), 1], [X(0.0062), Y(1.5812), 0]], 3.4, 'rgba(128,62,58,.55)');
    if (o.moustache || o.beard) for (const s of [-1, 1]) line(M(s, [[0.0003, 1.6012, 0.8], [0.007, 1.6012, 1.15], [0.0145, 1.5975, 0.95], [0.0215, 1.5955, 0]]), 13, o.beard ? '#3c3036' : '#6b636f');
    g.restore();
  }
  // from across a roof: fewer strokes, heavier
  for (const shut of [0, 1]) {
    g.save(); g.translate((2 + shut) * S, 0); const U = UP.map(([x, y]) => [x, lidY(y) + 0.0012]);
    for (const s of [-1, 1]) {
      if (!shut) { g.beginPath(); g.moveTo(X(s * U[0][0]), Y(U[0][1])); trace(s, U); trace(s, LOW.map(([x, y]) => [x, y - 0.001])); g.closePath(); g.save(); g.clip(); g.fillStyle = '#c9b8bd'; g.fillRect(0, 0, S, S); const ix = X(s * 0.0316), iy = Y(1.6472); blob(ix, iy, 29, 32, '#1d1019'); blob(ix, iy + 13, 17, 11, iris); g.restore(); blob(ix - 9, iy - 8, 7, 8, '#fff3e2'); line([...U.map(([x, y], i) => [X(s * x), Y(y + 0.001), 0.6 + i * 0.13]), [X(s * 0.052), Y(lidY(1.646)), 0]], 15, INK); }
      else line(M(s, [[0.016, 1.6435, 0.4], [0.024, 1.64, 1], [0.0335, 1.6385, 1.1], [0.0425, 1.6405, 1.2], [0.051, 1.6445, 0]]), 15, INK);
      brows(s, 1.45, HAIR); if (old) wrinkles(s); if (o.glasses) { g.lineWidth = 8; g.strokeStyle = '#2a2230'; g.beginPath(); g.ellipse(X(s * 0.033), Y(1.6455), 62, 48, 0, 0, 7); g.stroke(); }
    }
    line([[X(-0.0065), Y(1.615), 0.2], [X(0), Y(1.6128), 1], [X(0.0065), Y(1.615), 0.2]], 8, 'rgba(118,54,54,.7)');
    if (o.beard) blob(X(0), Y(1.568), 46, 44, 'rgba(58,44,50,.5)'); if (o.moustache || o.beard) for (const s of [-1, 1]) line(M(s, [[0, 1.6012, 0.9], [0.0085, 1.6008, 1.1], [0.022, 1.5955, 0]]), 16, o.beard ? '#3c3036' : '#6b636f');
    if (lip) blob(X(0), Y(1.5895), 38, 13, `rgba(176,58,70,${0.3 + 0.35 * lip})`); mouth(1.8, '#4a1a28'); g.restore();
  }
}
