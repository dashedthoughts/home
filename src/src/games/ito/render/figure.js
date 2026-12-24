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
    vec4 w = b * vec4(position, 1.0);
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

export function figureMaterials(uB, look = LOOK, face = null) {
  const u = { ...shared, uB, uLit: { value: col(look.lit) }, uShd: { value: col(look.shade) }, uFlow: { value: new THREE.Vector3() }, uT: { value: 0 }, uHang: { value: new THREE.Vector2() }, uBase: { value: 232 }, uSelf: { value: 0 }, uFace: { value: new THREE.Vector3(-0.5, 0, 0.6) }, uTape: { value: 1 }, uFaceT: { value: face }, uBlink: { value: 0 } };
  const body = new THREE.ShaderMaterial({ uniforms: u, vertexShader: VERT, fragmentShader: /* glsl */ `${GLSL_COMMON}${FILM}
    uniform sampler2D uFaceT; uniform float uBlink; uniform float uTape;
    varying vec3 vN; varying vec3 vW; varying vec3 vR; varying float vAo; flat varying vec3 vC; flat varying vec3 vD; flat varying float vI;
    void main() {
      vec3 n = normalize(vN); float part = floor(vI - 232.0 + 0.5);
      vec3 lit = vC, shd = vD; float lift = 0.0;
      vec2 fu = vec2(vR.x / 0.17 + 0.5, (vR.y - 1.552) / 0.17); vec4 f = texture2D(uFaceT, vec2(fu.x * 0.5 + 0.5 * uBlink, fu.y));
      float onFace = step(part, 0.5) * step(0.035, vR.z) * step(1.55, vR.y) * f.a;
      // seams, a zip, pockets and a pale band that catches headlamps: drawn on the cloth, by where it is on the pattern
      float coat = step(1.5, part) * step(part, 2.5), arm = step(8.5, part) * step(part, 10.5), ax = abs(vR.x), pw = fwidth(vR.y) + fwidth(vR.x), ln = 0.0016 + pw * 0.6, seam = 0.0, tape = 0.0;
      seam = max(seam, coat * step(0.0, vR.z) * (1.0 - smoothstep(ln, ln + pw, ax)));
      { vec2 pk = abs(vec2(ax - 0.088, vR.y - 1.085)) - vec2(0.038, 0.036); float bd = abs(max(pk.x, pk.y)); seam = max(seam, coat * step(0.0, vR.z) * (1.0 - smoothstep(ln, ln + pw, bd)) * step(vR.y, 1.121 + ln)); }
      seam = max(seam, coat * (1.0 - smoothstep(ln, ln + pw, abs(vR.y - 1.352 + ax * 0.12))));
      { float along = (ax - 0.178) * 0.6594 - (vR.y - 1.405) * 0.7518; tape = uTape * max(arm * step(abs(along - 0.165), 0.014), coat * step(abs(vR.y - 1.262), 0.0145)); }
      lit = mix(lit, vec3(0.93, 0.9, 0.8), tape); shd = mix(shd, vec3(0.5, 0.47, 0.56), tape);
      vec3 c = film(lit, shd, n, vW, vAo, lift);
      c = mix(c, f.rgb * (0.55 + 0.4 * uAmb + 0.25 * uSelf), onFace);
      c = mix(c, c * vec3(0.42, 0.36, 0.44), seam * 0.8);
      // hair: one cut band of light, broken like brush strokes
      vec3 v = normalize(uCamPos - vW), hs = normalize((vR - vec3(0.0, 1.69, -0.012)) * vec3(12.1, 11.2, 10.0)); float ha = atan(hs.x, hs.z);
      float zig = 0.5 + 0.3 * sin(ha * 11.0 + sin(ha * 5.0) * 1.7) + 0.2 * sin(ha * 27.0), on = step(0.5, part) * step(part, 1.5);
      c = mix(c, c * vec3(0.4, 0.42, 0.55), on * (1.0 - smoothstep(0.5, 0.62, vAo)));
      float ring = abs(hs.y - 0.66 + zig * 0.13), wide = 0.075 * smoothstep(0.25, 0.95, dot(n, normalize(v + vec3(uFace.x, 0.9, uFace.z) * 0.6)));
      c = mix(c, vec3(0.45, 0.48, 0.66) * (0.5 + 0.7 * uAmb), on * (1.0 - smoothstep(wide - 0.006, wide + 0.006, ring + 0.004)) * 0.85);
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
// o: age, smile, eye (how open), brow (how heavy), glasses, beard, moustache
export function faceTexture(o = {}, size = 512) {
  const S = 512, c = document.createElement('canvas'), z = size / S; c.width = size * 2; c.height = size; const g = c.getContext('2d'); g.scale(z, z); const open = o.eye ?? 1, brow = o.brow ?? 1, age = o.age || 0, smile = o.smile || 0;
  const X = (x) => (x / 0.17 + 0.5) * S, Y = (y) => (1 - (y - 1.552) / 0.17) * S, INK = '#2a1722';
  const stroke = (pts, w, col2 = INK) => { // a tapered line through points
    const n = 26, q = (t) => { const u = 1 - t, [a, b, d, e2] = pts; return [u * u * u * a[0] + 3 * u * u * t * b[0] + 3 * u * t * t * d[0] + t * t * t * e2[0], u * u * u * a[1] + 3 * u * u * t * b[1] + 3 * u * t * t * d[1] + t * t * t * e2[1]]; };
    g.fillStyle = col2; const L = [], R = []; for (let i = 0; i <= n; i++) { const t = i / n, p = q(t), r = q(Math.min(1, t + 0.02)), o = q(Math.max(0, t - 0.02)), dx = r[0] - o[0], dy = r[1] - o[1], l = Math.hypot(dx, dy) || 1, k = (w * Math.pow(Math.sin(Math.PI * Math.min(1, 0.12 + t * 0.86)), 0.8)) / 2; L.push([p[0] - (dy / l) * k, p[1] + (dx / l) * k]); R.unshift([p[0] + (dy / l) * k, p[1] - (dx / l) * k]); }
    g.beginPath(); [...L, ...R].forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); g.closePath(); g.fill();
  };
  for (const shut of [0, 1]) {
    g.save(); g.translate(shut * S, 0);
    for (const s of [-1, 1]) {
      const P = (x, y) => [X(s * x), Y(y > 1.665 ? y : 1.648 + (y - 1.648) * open - (o.eye ? smile * 0.0015 : 0))];
      if (!shut) {
        g.beginPath(); g.moveTo(...P(0.0165, 1.6445)); g.bezierCurveTo(...P(0.021, 1.656), ...P(0.037, 1.659), ...P(0.0465, 1.648)); g.bezierCurveTo(...P(0.043, 1.639), ...P(0.026, 1.6365), ...P(0.0165, 1.6445)); g.closePath(); g.save(); g.clip();
        g.fillStyle = '#e6dcd8'; g.fillRect(0, 0, S, S); g.fillStyle = '#a893a5'; g.fillRect(X(s * 0.03) - 60, Y(1.664), 120, Y(1.6515) - Y(1.664));
        const ix = X(s * 0.0315), iy = Y(1.6476); g.fillStyle = '#4a2c2a'; g.beginPath(); g.ellipse(ix, iy, 19.5, 26, 0, 0, 7); g.fill(); g.fillStyle = '#9a5f3c'; g.beginPath(); g.ellipse(ix, iy + 9, 13, 14, 0, 0, 7); g.fill(); g.fillStyle = '#1c0f18'; g.beginPath(); g.ellipse(ix, iy, 8.5, 12, 0, 0, 7); g.fill(); g.fillStyle = 'rgba(28,14,26,.55)'; g.fillRect(ix - 30, iy - 32, 60, 17);
        g.fillStyle = '#fff'; g.beginPath(); g.ellipse(ix + 8, iy - 9, 5, 7, 0.3, 0, 7); g.fill(); g.restore();
        stroke([P(0.0145, 1.6435), P(0.02, 1.6585), P(0.038, 1.6615), P(0.0505, 1.6465)], 11); stroke([P(0.028, 1.6375), P(0.034, 1.636), P(0.041, 1.6375), P(0.0465, 1.643)], 3.5); stroke([P(0.02, 1.6605), P(0.028, 1.6655), P(0.038, 1.6655), P(0.045, 1.6605)], 3, '#8a4a48');
      } else { stroke([P(0.0155, 1.6435), P(0.024, 1.6375), P(0.038, 1.6375), P(0.049, 1.6445)], 9); }
      stroke([P(0.0125, 1.669), P(0.022, 1.677), P(0.038, 1.68), P(0.053, 1.6705)], 12 * brow, age > 0.7 ? '#6f6468' : '#2c1b26');
      if (age) { const L = 'rgba(110,52,48,.55)'; stroke([P(0.053, 1.6495), P(0.058, 1.651), P(0.061, 1.653), P(0.064, 1.656)], 3 * age, L); stroke([P(0.053, 1.6445), P(0.058, 1.643), P(0.062, 1.6425), P(0.065, 1.641)], 3 * age, L); stroke([[X(s * 0.014), Y(1.617)], [X(s * 0.021), Y(1.611)], [X(s * 0.026), Y(1.602)], [X(s * 0.0265), Y(1.592)]], 5 * age, L); stroke([[X(s * 0.02), Y(1.634)], [X(s * 0.027), Y(1.6305)], [X(s * 0.036), Y(1.6305)], [X(s * 0.043), Y(1.634)]], 3.5 * age, L); }
      if (smile > 0.6) { g.fillStyle = 'rgba(214,96,80,.16)'; g.beginPath(); g.ellipse(X(s * 0.041), Y(1.622), 34, 22, 0, 0, 7); g.fill(); }
      if (o.glasses) { g.lineWidth = 6; g.strokeStyle = '#2a2230'; g.beginPath(); g.ellipse(X(s * 0.033), Y(1.6475), 62, 50, 0, 0, 7); g.stroke(); g.fillStyle = 'rgba(210,225,240,.13)'; g.fill(); g.beginPath(); g.moveTo(X(s * 0.0125), Y(1.65)); g.lineTo(X(0), Y(1.653)); g.stroke(); }
    }
    stroke([[X(0.001), Y(1.62)], [X(-0.004), Y(1.6165)], [X(-0.008), Y(1.6165)], [X(-0.0085), Y(1.62)]], 5, '#8f4a45'); { const u = smile * 0.0045, d = smile * 0.003; if (o.beard) { g.fillStyle = 'rgba(58,44,50,.5)'; g.beginPath(); g.ellipse(X(0), Y(1.572), 92, 62, 0, 0, 7); g.fill(); } stroke([[X(-0.0165 - smile * 0.004), Y(1.592 + u)], [X(-0.006), Y(1.5945 - d)], [X(0.006), Y(1.5925 - d)], [X(0.0165 + smile * 0.004), Y(1.5945 + u)]], 5.5, '#5e2430'); if (o.moustache || o.beard) { stroke([[X(-0.024), Y(1.597)], [X(-0.012), Y(1.608)], [X(0.012), Y(1.608)], [X(0.024), Y(1.597)]], 22, o.beard ? '#3c3036' : '#77707a'); } } stroke([[X(-0.006), Y(1.5835)], [X(-0.002), Y(1.582)], [X(0.002), Y(1.582)], [X(0.006), Y(1.5835)]], 4, '#a8685f');
    g.restore();
  }
  // no dark fringe where the drawing ends
  const d = g.getImageData(0, 0, size * 2, size), a = d.data; for (let i = 0; i < a.length; i += 4) if (a[i + 3] === 0) { a[i] = 60; a[i + 1] = 30; a[i + 2] = 40; } g.putImageData(d, 0, 0);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.NoColorSpace; t.premultiplyAlpha = false; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = 4; return t;
}
