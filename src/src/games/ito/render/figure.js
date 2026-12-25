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
  #ifdef SIDE
  uniform vec3 uFace; varying float vSide;
  #endif
  void main() {
    float w2 = max(0.0, 1.0 - aW.x - aW.y);
    mat4 b = uB[int(aA.x + 0.5)] * aW.x + uB[int(aA.y + 0.5)] * aW.y + uB[int(aA.z + 0.5)] * w2;
    vec4 w = b * vec4(position, 1.0);
    // an arm that hangs lets its shoulder down with it
    float sd = position.x > 0.0 ? 1.0 : -1.0, cap = (1.0 - smoothstep(0.02, 0.1, length(position.xy - vec2(sd * 0.198, 1.452)))) * (sd > 0.0 ? uHang.x : uHang.y) * step(1.5, aA.w); w.xyz += mat3(uB[2]) * vec3(-sd * 0.016, -0.034, 0.0) * cap;
    float l = aW.w; vec3 wind = uFlow * l;
    wind *= 1.0 + 0.22 * sin(uT * 13.0 + position.y * 26.0 + position.x * 31.0);
    w.xyz += wind + vec3(0.0, length(uFlow) * 0.02, 0.0) * sin(uT * 17.0 + position.x * 40.0) * l;
    vN = normalize(mat3(b) * normal); vW = w.xyz; vR = position; vAo = aW.z;
    #ifdef SIDE
    vSide = dot(normalize(mat3(b) * vec3(1.0, 0.0, 0.0)), normalize(vec3(uFace.x, 0.001, uFace.z))); // which cheek is turned to the light
    #endif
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

export function figureMaterials(uB, look = LOOK, face = null, fine = false) { // fine: cleaner shade on the face and one ring of light on the hair
  const u = { ...shared, uB, uLit: { value: col(look.lit) }, uShd: { value: col(look.shade) }, uFlow: { value: new THREE.Vector3() }, uT: { value: 0 }, uHang: { value: new THREE.Vector2() }, uBase: { value: 232 }, uSelf: { value: 0 }, uFace: { value: new THREE.Vector3(-0.5, 0, 0.6) }, uTape: { value: 1 }, uFaceT: { value: face }, uBlink: { value: 0 } };
  const body = new THREE.ShaderMaterial({ uniforms: u, defines: fine ? { FINE: 1, SIDE: 1 } : { FINE: 0 }, vertexShader: VERT, fragmentShader: /* glsl */ `${GLSL_COMMON}${FILM}
    uniform sampler2D uFaceT; uniform float uBlink; uniform float uTape;
    #ifdef SIDE
    varying float vSide;
    #endif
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
      float fr = step(part, 0.5) * smoothstep(1.55, 1.565, vR.y) * smoothstep(0.02, 0.045, vR.z), ao = mix(vAo, max(vAo, 0.86), fr * 0.8);
      vec3 c = film(lit, shd, n, vW, ao, lift + 0.1 * fr);
      { // two drawn shadows: what the fringe throws on the brow, and the far cheek
        float fy = 1.665 + 0.013 * abs(fract(vR.x * 24.0 + 0.3) * 2.0 - 1.0), brow = smoothstep(fy - px, fy + px, vR.y), away = vSide > 0.0 ? -vR.x : vR.x, edge2 = 0.041 - 0.24 * (1.66 - vR.y);
        float far = smoothstep(edge2 - px, edge2 + px, away) * smoothstep(0.12, 0.3, abs(vSide)), dk = step(part, 0.5) * step(1.55, vR.y) * step(0.0, vR.z) * max(brow, far);
        c = mix(c, min(c, mix(vD, vC, 0.12) * (0.56 + 0.5 * uAmb)), dk * 0.9); }
      #else
      vec3 c = film(lit, shd, n, vW, vAo, lift);
      #endif
      float jaw = vR.y - (1.553 + (0.05 - vR.z) * 0.8), under = step(part, 0.5) * step(1.45, vR.y) * (1.0 - smoothstep(-0.002 - pw, 0.002 + pw, jaw)); // the shadow the jaw throws on the neck
      c = mix(c, vD * vec3(0.62, 0.52, 0.66) * (0.6 + 0.6 * uAmb), under * 0.85);
      #if FINE == 1
      c *= 1.0 + 0.24 * step(part, 0.5) * (1.0 - under);
      #else
      c *= 1.0 + 0.16 * step(part, 0.5) * (1.0 - under);
      #endif
      { // the west on one cheek
        vec3 vv = normalize(uCamPos - vW), bw = normalize(normalize(vec3(uSun.x, 0.1, uSun.z)) + vv * 0.75); float kw = dot(n, bw), aw = fwidth(kw) + 0.02, cheek = step(part, 0.5) * smoothstep(0.018, 0.026, abs(vR.x)) * smoothstep(0.6 - aw, 0.6 + aw, kw) * smoothstep(0.5, 0.65, vAo) * (1.0 - smoothstep(0.2, 0.7, dot(vv, normalize(vec3(uSun.x, 0.1, uSun.z))))); // wrapped round to the side we see
        c = mix(c, vC * mix(vec3(1.0), uGlowC, 0.45) * 1.02, cheek * (FINE == 1 ? 0.5 : 0.85) * (1.0 - under)); }
      c = mix(c, f.rgb * (0.45 + 0.4 * uAmb + 0.3 * uSelf), onFace);
      c = mix(c, c * vec3(0.42, 0.36, 0.44), seam * 0.8);
      // hair: one cut band of light, broken like brush strokes
      vec3 v = normalize(uCamPos - vW), hs = normalize((vR - vec3(0.0, 1.69, -0.012)) * vec3(12.1, 11.2, 10.0)); float ha = atan(hs.x, hs.z);
      float on = step(0.5, part) * step(part, 1.5);
      c = mix(c, c * vec3(0.4, 0.42, 0.55), on * (1.0 - smoothstep(FINE == 1 ? 0.3 : 0.5, FINE == 1 ? 0.42 : 0.62, vAo)));
      #if FINE == 1
      // one ring of light round the crown, its lower edge torn into points of unequal length, broken where a lock turns away
      float hc = ha * 3.1 + 0.5 * sin(ha * 2.0), hi = floor(hc), hf = abs(fract(hc) - 0.5) * 2.0, r1 = hash11(hi + 3.0), r2 = hash11(hi * 1.7 + 9.0), hw = fwidth(hs.y) + 0.01;
      float top2 = 0.7 - 0.02 * hf, low = 0.63 - (0.04 + 0.15 * r1) * (1.0 - hf), st = smoothstep(low - hw, low + hw, hs.y) * (1.0 - smoothstep(top2 - hw, top2 + hw, hs.y)) * step(0.16, r2), look = smoothstep(0.3, 0.75, dot(n, normalize(v + vec3(uFace.x, 0.9, uFace.z) * 0.6)));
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
// o: fine (the finer drawing), calm (fine, but only clean lines: no colour on lips or cheeks), age, smile, lip (0 none .. 1 painted, with longer lashes), iris, eye (how open), brow (how heavy), glasses, beard, moustache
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

// the finer drawing, for grown-ups only: deep irises, a heavy upper lid, two lips
function fineFace(g, S, X, Y, stroke, o) {
  const open = o.eye ?? 0.84, brow = o.brow ?? 1, age = o.age || 0, smile = o.smile || 0;
  const blob = (x, y, a, b, f, rot = 0) => { g.fillStyle = f; g.beginPath(); g.ellipse(x, y, a, b, rot, 0, 7); g.fill(); }, lash = o.lip ? 1 : 0, calm = !!o.calm, iris = o.iris || '#7a4a30', browC = age > 0.6 ? '#756a72' : '#2c1b26';
  const CX = 0.0332, CY = 1.6465, bend = (s, kx, ky) => (x, y) => [X(s * (CX + (x - CX) * kx)), Y(CY + (y - CY) * ky)];
  for (const shut of [0, 1]) {
    g.save(); g.translate(shut * S, 0);
    for (const s of [-1, 1]) {
      const P = bend(s, calm ? 1.04 : 1.1, 1.24 * open), Q = bend(s, 1.1, 1.2); // the eye; what stands round it
      if (!shut) {
        g.beginPath(); g.moveTo(...P(0.0175, 1.6435)); g.bezierCurveTo(...P(0.0205, 1.656), ...P(0.038, 1.6605), ...P(0.0475, 1.649)); g.bezierCurveTo(...P(0.0445, 1.6385), ...P(0.026, 1.6355), ...P(0.0175, 1.6435)); g.closePath(); g.save(); g.clip();
        g.fillStyle = '#d8c9cd'; g.fillRect(0, 0, S, S); g.fillStyle = '#8d7787'; g.fillRect(X(s * CX) - 80, P(0, 1.664)[1], 160, P(0, 1.6535)[1] - P(0, 1.664)[1]); // the lid's shadow on the white
        const ix = X(s * 0.0322), iy = P(0, 1.6495)[1], rx = 32, ry = 41 * Math.min(1, 0.35 + 0.65 * open);
        blob(ix, iy, rx, ry, '#1b1019'); g.save(); g.beginPath(); g.ellipse(ix, iy, rx - 4, ry - 4, 0, 0, 7); g.clip(); const G = g.createLinearGradient(0, iy - ry, 0, iy + ry); G.addColorStop(0.3, '#1f121c'); G.addColorStop(0.72, iris); G.addColorStop(1, '#c99a78'); g.fillStyle = G; g.fillRect(ix - 40, iy - 60, 80, 120); g.restore();
        blob(ix, iy - 1, 15, 21, '#120910'); blob(ix + 12, iy - 15, 9.5, 12, '#fffaf0', 0.3); blob(ix - 12, iy + 17, 5, 6, 'rgba(255,240,220,.75)'); g.restore();
        // the upper lid: one heavy tapered stroke, longer at the outer corner; the crease over it; a light one below
        stroke([P(0.0145, 1.6425), P(0.0185, 1.6605), P(0.0385, 1.6665), P(0.0525, 1.6475)], 21 + 3 * lash); stroke([P(0.0395, 1.6595), P(0.0465, 1.6555), P(0.0515, 1.651), P(0.0555 + 0.002 * lash, 1.6485 + 0.0025 * lash)], 13 + 5 * lash); if (lash) stroke([P(0.043, 1.6585), P(0.049, 1.6575), P(0.053, 1.6565), P(0.0565, 1.6565)], 8);
        stroke([P(0.029, 1.6362), P(0.036, 1.6352), P(0.043, 1.6372), P(0.048, 1.6445)], 5, '#5a3038'); stroke([Q(0.0205, 1.6655), Q(0.028, 1.6715), Q(0.04, 1.6718), Q(0.049, 1.6625)], 4, '#96574f');
      } else { stroke([P(0.0155, 1.6435), P(0.024, 1.6365), P(0.039, 1.6365), P(0.051, 1.6455)], 13); stroke([Q(0.0205, 1.6605), Q(0.028, 1.6655), Q(0.04, 1.6658), Q(0.049, 1.6585)], 4, '#96574f'); }
      const by = 0.004 - 0.0015 * lash; stroke([[X(s * 0.0125), Y(1.6735 + by * 0.5)], [X(s * 0.025), Y(1.681 + by)], [X(s * 0.042), Y(1.6865 + by)], [X(s * 0.0585), Y(1.6735 + by)]], (lash ? 11 : 16) * brow, browC);
      if (age > 0.7) { const L = 'rgba(112,54,50,.55)'; stroke([[X(s * 0.021), Y(1.633)], [X(s * 0.028), Y(1.6285)], [X(s * 0.037), Y(1.6285)], [X(s * 0.0455), Y(1.633)]], 4, L); stroke([[X(s * 0.057), Y(1.651)], [X(s * 0.0605), Y(1.6535)], [X(s * 0.063), Y(1.656)], [X(s * 0.065), Y(1.659)]], 4, L); stroke([[X(s * 0.0305), Y(1.603)], [X(s * 0.034), Y(1.5985)], [X(s * 0.0355), Y(1.593)], [X(s * 0.035), Y(1.5875)]], 3.5, L); }
      if (age) { const L = 'rgba(120,60,52,.42)'; stroke([P(0.0575, 1.647), P(0.061, 1.6475), P(0.0635, 1.6485), P(0.0655, 1.65)], 3.5 * age, L); stroke([P(0.057, 1.6435), P(0.0605, 1.6425), P(0.063, 1.642), P(0.0655, 1.6415)], 3.5 * age, L); stroke([[X(s * 0.0165), Y(1.612)], [X(s * 0.022), Y(1.607)], [X(s * 0.0255), Y(1.601)], [X(s * 0.0265), Y(1.594)]], 4.5 * age, L); }
      if (!calm) blob(X(s * 0.043), Y(1.6235), 34, 17, `rgba(222,96,84,${0.07 + 0.09 * lash + (smile > 0.6 ? 0.05 : 0)})`);
      if (o.glasses) { g.lineWidth = 6; g.strokeStyle = '#2a2230'; g.beginPath(); g.ellipse(X(s * 0.034), Y(1.6455), 70, 58, 0, 0, 7); g.stroke(); g.fillStyle = 'rgba(210,225,240,.1)'; g.fill(); g.beginPath(); g.moveTo(X(s * 0.0115), Y(1.65)); g.lineTo(X(0), Y(1.653)); g.stroke(); }
    }
    g.fillStyle = 'rgba(140,72,66,.7)'; g.beginPath(); g.moveTo(X(-0.0058), Y(1.6175)); g.lineTo(X(0.005), Y(1.6175)); g.lineTo(X(0.0004), Y(1.613)); g.closePath(); g.fill(); // the nose is only the shadow under it
    { const u = smile * 0.0042, wd = 0.0158 + smile * 0.0035, my = 1.5925, lip = o.lip || 0;
      if (o.beard) { g.save(); g.beginPath(); g.moveTo(X(-0.02), Y(1.584)); g.quadraticCurveTo(X(0), Y(1.5795), X(0.02), Y(1.584)); g.quadraticCurveTo(X(0.021), Y(1.562), X(0), Y(1.55)); g.quadraticCurveTo(X(-0.021), Y(1.562), X(-0.02), Y(1.584)); g.fillStyle = 'rgba(58,44,50,.55)'; g.fill(); g.restore(); }
      // two lips in a shade of the skin, the line between them, a touch of light on the lower
      const c1 = lip ? `rgba(178,62,72,${0.35 + 0.4 * lip})` : `rgba(168,84,76,${calm ? 0.16 : 0.32})`, c2 = lip ? `rgba(206,86,90,${0.3 + 0.4 * lip})` : `rgba(190,104,90,${calm ? 0.14 : 0.26})`, full = 0.0052 + 0.0018 * lip;
      g.fillStyle = c1; g.beginPath(); g.moveTo(X(-wd), Y(my + u)); g.quadraticCurveTo(X(-0.007), Y(my + full), X(-0.0028), Y(my + full * 0.92)); g.lineTo(X(0), Y(my + full * 0.66)); g.lineTo(X(0.0028), Y(my + full * 0.92)); g.quadraticCurveTo(X(0.007), Y(my + full), X(wd), Y(my + u)); g.quadraticCurveTo(X(0), Y(my - u * 1.1), X(-wd), Y(my + u)); g.fill();
      g.fillStyle = c2; g.beginPath(); g.moveTo(X(-wd * 0.82), Y(my + u * 0.5)); g.quadraticCurveTo(X(0), Y(my - u * 1.3), X(wd * 0.82), Y(my + u * 0.5)); g.quadraticCurveTo(X(0), Y(my - full * 2.4 - u), X(-wd * 0.82), Y(my + u * 0.5)); g.fill(); blob(X(0.0025), Y(my - full * 0.72 - u * 0.4), 9, 3, 'rgba(255,214,196,.5)');
      stroke([[X(-wd), Y(my + u)], [X(-0.006), Y(my - u * 0.45)], [X(0.006), Y(my - u * 0.45)], [X(wd), Y(my + u + 0.0008)]], 6.5, '#5e2430');
      if (o.moustache || o.beard) for (const s of [-1, 1]) stroke([[X(s * 0.0225), Y(1.5945)], [X(s * 0.016), Y(1.602)], [X(s * 0.008), Y(1.6055)], [X(s * 0.0005), Y(1.6035)]], 15, o.beard ? '#3c3036' : '#77707a'); }
    g.restore();
  }
  // the same face from across a roof: fewer strokes, heavier, nothing pale
  for (const shut of [0, 1]) {
    g.save(); g.translate((2 + shut) * S, 0); const D = '#1a0d16';
    for (const s of [-1, 1]) {
      const P = bend(s, 1.08, 1.25 * (0.4 + 0.6 * open)), ex = X(s * CX), ey = Y(1.6475);
      if (!shut) { blob(ex + s * 4, ey + 4, 54, 40 * (0.4 + 0.6 * open), '#b9a6ad'); blob(ex, ey, 34, 46 * (0.4 + 0.6 * open), D); blob(ex, ey + 22, 20, 14 * open, iris); stroke([P(0.0115, 1.6435), P(0.017, 1.664), P(0.041, 1.6705), P(0.0585, 1.648)], 34, D); blob(ex + 12, ey - 14, 10, 12 * open, '#fff3e2'); }
      else stroke([P(0.012, 1.645), P(0.024, 1.6365), P(0.04, 1.6365), P(0.055, 1.6465)], 24, D);
      stroke([[X(s * 0.011), Y(1.678)], [X(s * 0.024), Y(1.687)], [X(s * 0.042), Y(1.692)], [X(s * 0.06), Y(1.679)]], (lash ? 21 : 28) * brow, age > 0.6 ? '#756a72' : D); if (o.glasses) { g.lineWidth = 11; g.strokeStyle = '#2a2230'; g.beginPath(); g.ellipse(X(s * 0.034), Y(1.6455), 72, 62, 0, 0, 7); g.stroke(); }
    }
    g.fillStyle = 'rgba(110,52,56,.75)'; g.beginPath(); g.moveTo(X(-0.009), Y(1.62)); g.lineTo(X(0.0075), Y(1.62)); g.lineTo(X(0), Y(1.6105)); g.closePath(); g.fill();
    if (o.beard) blob(X(0), Y(1.568), 58, 52, 'rgba(58,44,50,.55)'); if (o.moustache || o.beard) stroke([[X(-0.0235), Y(1.596)], [X(-0.012), Y(1.607)], [X(0.012), Y(1.607)], [X(0.0235), Y(1.596)]], 22, o.beard ? '#3c3036' : '#77707a');
    if (o.lip) blob(X(0), Y(1.5915), 46, 17, `rgba(176,58,70,${0.35 + 0.4 * o.lip})`); stroke([[X(-0.018 - smile * 0.004), Y(1.592 + smile * 0.005)], [X(-0.007), Y(1.592 - smile * 0.002)], [X(0.007), Y(1.5915 - smile * 0.002)], [X(0.018 + smile * 0.004), Y(1.5935 + smile * 0.005)]], 12, '#4a1a28'); g.restore();
  }
}
