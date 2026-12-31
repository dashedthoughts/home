// Big video screens, flat or wrapped round a street corner. The pictures are small shaders of our own: waves, koi, a dancer,
// a countdown, scrolling type, flowers opening. Up close you see the diodes; far off, a clean picture.
//   makeScreen({ w, h, y, shape: 'flat' | 'corner', shows: ['koi', 'dancer', ...], seed, quality })
//     -> { group, pools, glow, update(t), dispose, stats }
// `glow` is live: { color: [r, g, b] (linear), strength }, changed in place by update(t) every frame, and the pools point at the
// same colour, so whatever reads them (the road, the crowd, the fog) moves with the picture.
// flat: origin on the ground under the middle, front +z. corner: the nose of the curve is at the origin, facing +z, and the two
// wings run back at `sweep / 2` to either side (90 degrees by default: it fits a square corner turned 45 degrees).
import * as THREE from 'three';
import { U, COMMON } from '../../lib.js';
import { Kit, kitUniforms } from './signbase.js';
import { letter } from './lettering.js';

export const SHOWS = ['waves', 'koi', 'dancer', 'count', 'type', 'bloom'];
const LINES = [['夜は、まだ長い。', 'よるは まだながい'], ['雨の日も、走る。', 'あめのひも はしる'], ['つぎの角まで', 'つぎの かどまで'], ['KEEP THE LIGHTS ON', 'KEEP THE LIGHTS ON']]; // "the night is long yet", "we run in the rain too", "as far as the next corner"
const HEX = (h) => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; };
// ground, main, second, and how much of the picture each one fills (for the glow)
const LOOK = {
  waves: { p: [['#0a1a8c', '#12c8ff', '#ff4fa0'], ['#5a0a50', '#ff3c78', '#ffc04a'], ['#023c50', '#1effb4', '#f4ff8c']], m: [0.4, 0.4, 0.2] },
  koi: { p: [['#03485c', '#ff4a12', '#fff4e4'], ['#0a1440', '#ff2a3c', '#ffe9c8']], m: [0.8, 0.12, 0.12] },
  dancer: { p: [['#ff2864', '#1a0418', '#ffd23c'], ['#14c8ff', '#04101e', '#ff5ab4'], ['#ff9a14', '#1c0804', '#fff0c8']], m: [0.72, 0.04, 0.14] },
  count: { p: [['#e8101c', '#fff2dc', '#1a0408'], ['#ffd414', '#14100c', '#e8101c']], m: [0.72, 0.26, 0] },
  type: { p: [['#0a0c14', '#fff2dc', '#ff2a3c'], ['#f0e8d8', '#e0142c', '#0f3cc0'], ['#08102e', '#46e2ff', '#ff5fb0']], m: [0.6, 0.25, 0.12] },
  bloom: { p: [['#12062e', '#ff4a9a', '#ffe06a'], ['#031c2a', '#fff4f0', '#ff6a8c']], m: [0.6, 0.3, 0.1] },
};
let type = null;
function typeSheet() { // ten figures and four lines, white on black, as a mask
  if (type) return type; const c = document.createElement('canvas'); c.width = 1024; c.height = 512; const g = c.getContext('2d', { willReadFrequently: true }); g.fillStyle = '#000'; g.fillRect(0, 0, 1024, 512);
  for (let i = 0; i < 10; i++) letter(g, String(i), String(i), i * 102.4 + 8, 6, 86, 146, { style: 'fat', color: '#fff' });
  LINES.forEach(([s, y], i) => letter(g, s, y, 12, 164 + i * 87, 1000, 78, { style: i % 2 ? 'min' : 'fat', color: '#fff' }));
  type = new THREE.CanvasTexture(c); type.wrapS = THREE.RepeatWrapping; type.anisotropy = 4; return type;
}
const material = (u) => new THREE.ShaderMaterial({
  uniforms: { ...U, uNeon: kitUniforms.uNeon, uCalm: kitUniforms.uCalm, ...u },
  vertexShader: 'varying vec2 vUv; varying vec3 vWp; varying vec3 vNn; void main(){ vUv = uv; vec4 w = modelMatrix * vec4(position, 1.); vWp = w.xyz; vNn = mat3(modelMatrix) * normal; gl_Position = projectionMatrix * viewMatrix * w; }',
  fragmentShader: /* glsl */ `
    ${COMMON}
    uniform float uT, uMix, uNeon, uPitch, uShowA, uShowB, uSeed, uCheap; uniform vec2 uSize; uniform vec3 uA[3], uB[3]; uniform sampler2D tType;
    varying vec2 vUv; varying vec3 vWp; varying vec3 vNn;
    float seg(vec2 p, vec2 a, vec2 b, float ra, float rb){ vec2 q = p - a, d = b - a; float t = clamp(dot(q, d) / dot(d, d), 0., 1.); return length(q - d * t) - mix(ra, rb, t); }
    vec2 dir(float a){ return vec2(sin(a), -cos(a)); }
    // somebody dancing: two bones to a limb, weight passing from foot to foot. y up, feet near -.46, about .95 tall
    float dancer(vec2 p, float t){
      float b = t * 2.6, sw = sin(b), s2 = sin(b * .5), c2 = cos(b * .5);
      vec2 hip = vec2(.055 * sw, -.03 - .018 * cos(b * 2.)), neck = hip + vec2(-.05 * sw + .03 * s2, .235), head = neck + vec2(.02 * sw + .02 * s2, .075);
      vec2 kl = hip + dir(-.28 - .22 * sw) * .2, kr = hip + dir(.3 - .24 * sw) * .2, fl = kl + dir(.02 - .34 * max(sw, 0.)) * .22, fr = kr + dir(-.04 + .4 * max(-sw, 0.)) * .22;
      float a1 = 2.2 + .7 * s2 + .25 * sw, a2 = -1.7 - .8 * c2 + .2 * sw; vec2 sh = neck + vec2(0., -.03);
      vec2 el = sh + dir(a1) * .135, er = sh + dir(a2) * .135, hl = el + dir(a1 + .9 + .6 * c2) * .14, hr = er + dir(a2 - .7 - .7 * s2) * .14;
      float d = length((p - head) * vec2(1.12, 1.)) - .046; d = min(d, seg(p, neck, head, .018, .02));
      vec2 tail = head + vec2(-.1 * sin(b - .9) - .02, -.07 - .03 * cos(b)); d = min(d, seg(p, head + vec2(0., .02), tail, .034, .006));  // hair, half a beat behind
      d = min(d, seg(p, sh, hip + vec2(0., .06), .052, .036)); d = min(d, seg(p, hip + vec2(0., .05), hip, .038, .058));
      float sk = mix(0., 1., clamp((hip.y + .03 - p.y) / .16, 0., 1.)); float cx = hip.x - .05 * sin(b - .6) * sk; d = min(d, max(abs(p.x - cx) - .055 - .085 * sk - .012 * sin(p.x * 60. + b) * sk, max(p.y - hip.y - .03, hip.y - .13 - p.y)));  // skirt
      d = min(d, min(seg(p, hip + vec2(-.03, 0.), kl, .044, .028), seg(p, kl, fl, .027, .014))); d = min(d, min(seg(p, hip + vec2(.03, 0.), kr, .044, .028), seg(p, kr, fr, .027, .014)));
      d = min(d, min(seg(p, fl, fl + vec2(-.04, -.012), .014, .008), seg(p, fr, fr + vec2(.04, -.012), .014, .008)));
      d = min(d, min(seg(p, sh, el, .028, .021), seg(p, el, hl, .02, .012))); d = min(d, min(seg(p, sh, er, .028, .021), seg(p, er, hr, .02, .012)));
      return d;
    }
    // a carp from above: x along the body, nose at -1
    vec4 koi(vec2 p, float t, float s){
      float wag = (p.x + 1.) * .5; p.y += .17 * wag * wag * sin(p.x * 2.6 - t * 5. + s) + .03 * sin(-t * 5. + s);
      float x = clamp((p.x + 1.) / 1.62, 0., 1.), w = .25 * pow(max(sin(3.14159 * pow(max(x, 0.), .62)), 0.), .72) + .012;
      float d = max(abs(p.y) - w, max(-1. - p.x, p.x - .62));
      float tl = clamp((p.x - .5) / .55, 0., 1.), td = max(abs(p.y) - .03 - .26 * tl * tl, max(.5 - p.x, p.x - 1.05 - .14 * abs(p.y) / .3 + .1)); 
      vec2 f = vec2(p.x + .42, abs(p.y) - .2); float fin = length((mat2(.8, -.6, .6, .8) * f - vec2(.1, .05)) * vec2(1., 2.4)) - .15;
      float soft = min(td, fin); float a = smoothstep(.02, -.02, d), b = smoothstep(.03, -.03, soft) * (.45 + .25 * sin(p.y * 90.) * step(.5, p.x));
      float spot = smoothstep(.5, .56, vn(p * vec2(2.3, 3.4) + s * 7.)) * step(-.96, p.x), back = 1. - .45 * smoothstep(.0, w, abs(p.y));
      float eye = smoothstep(.035, .02, length(vec2(p.x + .84, abs(p.y) - .095)));
      return vec4(spot, back * (1. - eye), a, b);
    }
    vec3 show(float m, vec2 uv, vec3 A, vec3 B, vec3 C){
      float ar = uSize.x / uSize.y, t = uT; vec2 p = vec2((uv.x - .5) * ar, uv.y - .5); float px = 1.5 * max(uPitch / uSize.y, 1e-3);
      if (m < .5) {                                                          // waves: seven ribbons sliding over one another
        vec3 c = A * (.35 + .5 * uv.y);
        for (int i = 0; i < 7; i++) { float f = float(i), y = .42 - f * .145 + .085 * sin(p.x * (1.7 + f * .23) + t * (.5 + .13 * f) + f * 1.9) + .035 * sin(p.x * 5.3 - t * .9 + f); float d = y - p.y, on = smoothstep(-px, px, d); vec3 k = mix(mix(A, B, f / 5.), C, smoothstep(3.5, 7., f)); c = mix(c, k * (.38 + .75 * exp(-d * 9.)), on); c += mix(B, vec3(1.), .5) * exp(-abs(d) / (px * 1.6)) * .55; }
        return c;
      }
      if (m < 1.5) {                                                         // koi in black-green water
        vec2 q = p + .012 * vec2(sin(p.y * 21. + t * 1.6), cos(p.x * 17. - t * 1.3)); vec3 c = A * (.22 + .5 * vn(q * 2.4 + t * .12) + .22 * smoothstep(.62, .8, vn(q * vec2(7., 9.) + vec2(t * .3, -t * .22))));
        for (int i = 0; i < 4; i++) { float f = float(i), life = fract(t * .23 + f * .27), id = floor(t * .23 + f * .27); vec2 o = vec2((h11(id * 3.1 + f) - .5) * ar, h11(id * 7.7 + f) - .5); float r = length(p - o); c += mix(A, vec3(1.), .4) * .5 * exp(-abs(r - life * .5) * 60.) * (1. - life); }
        for (int i = 0; i < 4; i++) {
          float f = float(i), sp = .16 + .05 * f, ph = f * 1.7 + uSeed, a = t * sp + ph; vec2 R = vec2(ar * (.30 + .07 * f), .27 - .03 * f), o = vec2(cos(a) * R.x, sin(a * 1.0) * R.y) + vec2((f - 1.5) * ar * .1, 0.), v = normalize(vec2(-sin(a) * R.x, cos(a) * R.y));
          float sc = .30 - .03 * f; vec2 l = p - o; vec2 k = vec2(-dot(l, v), dot(l, vec2(-v.y, v.x))) / sc;
          vec4 sh = koi(k + vec2(.12, -.16), t, f * 2.1), z = koi(k, t, f * 2.1); c *= 1. - .55 * sh.z; vec3 body = mix(C, f == 2. ? vec3(.02) : B, z.x) * z.y; c = mix(c, mix(C, B, .4), z.w * .75); c = mix(c, body, z.z);
        }
        return c * 1.05;
      }
      if (m < 2.5) {                                                         // the dancer against a disc
        float beat = fract(t * 2.6 / 3.14159), pl = exp(-beat * 4.); vec2 q = p; float n = max(1., floor(ar / .95)), w = ar / n, id = floor((p.x + ar * .5) / w); q.x = mod(p.x + ar * .5, w) - w * .5;
        vec3 c = A * (.72 + .3 * uv.y); float r = length(q - vec2(0., .02)); c = mix(c, C, smoothstep(px, -px, r - .36 - .03 * pl)); c = mix(c, A * 1.1, smoothstep(px * 1.5, 0., abs(r - .43 - .12 * beat)) * (1. - beat));
        float tt = t + id * 1.208; float e2 = dancer(q + vec2(.05, 0.), tt - .34), e1 = dancer(q + vec2(.025, 0.), tt - .17), d = dancer(q, tt);
        c = mix(c, mix(A, B, .35), smoothstep(px, -px, e2 - .006) * .85); c = mix(c, mix(A, B, .7), smoothstep(px, -px, e1 - .003) * .9); return mix(c, B, smoothstep(px, -px, d));
      }
      if (m < 3.5) {                                                         // the count
        float n = mod(9. - floor(t), 10.), f = fract(t); vec2 q = p; float r = length(q), a = atan(q.x, q.y) / 6.28318 + .5; vec3 bg = mix(A, A * .55, step(a, f)); vec3 c = bg; c = mix(c, B, smoothstep(px, -px, abs(r - .43) - .012)); c = mix(c, B, smoothstep(px, -px, min(abs(q.x), abs(q.y)) - .004) * .55);
        float z = 1. + .25 * exp(-f * 9.); vec2 g = q / z / vec2(.44, .62) + .5; if (g.x > 0. && g.x < 1. && g.y > 0. && g.y < 1.) { float k = texture2D(tType, vec2((n + .06 + g.x * .88) / 10., 1. - (152. - g.y * 146.) / 512.)).r; c = mix(c, C, smoothstep(.35, .65, texture2D(tType, vec2((n + .06 + clamp(g.x - .03, 0., 1.) * .88) / 10., 1. - (152. - clamp(g.y + .02, 0., 1.) * 146.) / 512.)).r)); c = mix(c, B, smoothstep(.35, .65, k)); }
        float bars = step(.5, fract(p.x * 6. - t * .5)); float out1 = step(ar * .36, abs(p.x)); return mix(c, mix(A * .8, B * .9, bars * .8), out1 * step(.8, ar) * step(ar * .5 - .16, abs(p.x)));
      }
      if (m < 4.5) {                                                         // type, line over line, running both ways
        float rows = ar > 2.4 ? 2. : ar > 1.1 ? 3. : 5., r = floor(uv.y * rows), fy = fract(uv.y * rows), big = mod(r + floor(t / 7.), 4.), dirn = mod(r, 2.) < .5 ? 1. : -1.; float inv = step(.5, mod(r + floor(t / 3.5), 3.) / 2.);
        float len = 11.8 / rows, x = fract((p.x + dirn * t * (.16 + .05 * r)) / len); float yy = (fy - .5) / .86 + .5; float k = yy > 0. && yy < 1. ? texture2D(tType, vec2(x, 1. - (163. + big * 87. + (1. - yy) * 80.) / 512.)).r : 0.; k = smoothstep(.35, .65, k);
        vec3 c = mix(A, r == 1. ? C : A, step(.5, inv)); vec3 ink = distance(c, C) < .05 ? A : B; return mix(c, ink, k);
      }
      vec3 c = A * (.3 + .6 * vn(p * 2. + t * .1));                          // flowers opening one after another
      for (int i = 0; i < 6; i++) { float f = float(i), ph = t * .22 + f / 6., id = floor(ph), l = fract(ph); vec2 o = vec2((h11(id * 5.3 + f * 1.7) - .5) * ar * .9, (h11(id * 2.9 + f * 4.1) - .5) * .8); vec2 q = p - o; float r = length(q), a = atan(q.y, q.x) + l * 1.2 + f, R = .34 * smoothstep(0., .55, l) * (.7 + .5 * h11(f + id)), n = 5. + floor(3. * h11(id + f * 3.)); float pet = R * (.55 + .45 * pow(abs(cos(a * n * .5)), .6)); float on = smoothstep(px, -px, r - pet) * smoothstep(1., .8, l); vec3 k = mix(mix(B, C, r / max(R, .01)), B * .6, .5 * smoothstep(.2, .0, abs(fract(a * n / 6.28318) - .5))); c = mix(c, k, on); c = mix(c, C, smoothstep(px, -px, r - R * .16) * smoothstep(1., .8, l)); }
      return c;
    }
    vec3 picture(vec2 uv){
      vec3 a = show(uShowA, uv, uA[0], uA[1], uA[2]); if (uMix <= 0.) return a;
      float k = uMix * 1.3 - (uv.x * .7 + .3 * h21(floor(uv * vec2(uSize.x / uSize.y, 1.) * 9.))); return k > 0. ? show(uShowB, uv, uB[0], uB[1], uB[2]) : a; // tiles flip across
    }
    void main(){
      vec2 cells = floor(uSize / uPitch), q = vUv * cells, id = floor(q), f = fract(q) - .5; float fw = max(fwidth(q.x), fwidth(q.y)), near = smoothstep(.62, .2, fw) * (1. - uCheap);
      vec3 V = normalize(cameraPosition - vWp), n = normalize(vNn); float face = max(dot(V, n), 0.);
      vec3 c = picture(mix(vUv, (id + .5) / cells, near));
      // three diodes to a cell, sitting in a black mask
      vec3 dx = vec3(f.x + .27, f.x, f.x - .27), led = exp(-(dx * dx * 60. + f.y * f.y * 16.)) * 3.6; c = mix(c, c * led, near);
      vec2 mod1 = abs(fract(q / 32.) - .5) * 32.; float seam = smoothstep(15.2, 15.9, max(mod1.x, mod1.y)); vec2 mi = floor(q / 32.); c *= (1. - .3 * seam * smoothstep(1.2, .3, fw)) * (.94 + .1 * h21(mi + uSeed)); // cabinets never quite match
      c *= 1. - near * step(.99985, h21(id + uSeed * 3.));
      c = max(vec3(0.), mix(vec3(dot(c, vec3(.33))), c, 1.2)) * 1.3 * (.55 + .45 * smoothstep(0., .5, face)) * 1.12 * uNeon + vec3(.006, .007, .009) + mix(uFog, uFogTop, .5) * .2 * spow(1. - face, 4.);
      c *= mix(.08, 1., lampOn(vWp)); gl_FragColor = vec4(fogged(c, vWp), 1.);
    }`,
});
const halo = (u) => new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { ...U, uNeon: kitUniforms.uNeon, ...u },
  vertexShader: 'varying vec2 vUv; varying float vD; void main(){ vUv = uv; vec4 m = modelViewMatrix * vec4(position, 1.); vD = -m.z; gl_Position = projectionMatrix * m; }',
  fragmentShader: 'uniform vec3 uGlow; uniform float uNeon, uFogD, uWet; uniform vec4 uDark; varying vec2 vUv; varying float vD; void main(){ float a = 1. - clamp(vUv.x, 0., 1.); a *= a * a; float k = uFogD * vD; gl_FragColor = vec4(uGlow * a * .16 * uNeon * (1. - uDark.w) * (.75 + .5 * uWet) * exp(-k * k * .8 - k * .2), 1.); }',
});
/** the line the screen follows, seen from above: [x, z, nx, nz, distance along] */
function track(shape, w, radius, sweep, n) {
  if (shape !== 'corner') return [[-w / 2, 0, 0, 1, 0], [w / 2, 0, 0, 1, w]];
  const arc = radius * sweep, wing = Math.max(0, (w - arc) / 2), out = [], h = sweep / 2, P = (a) => [Math.sin(a) * radius, Math.cos(a) * radius - radius, Math.sin(a), Math.cos(a)];
  const L = P(-h), R = P(h), tl = [-Math.cos(h), -Math.sin(h)], tr = [Math.cos(h), -Math.sin(h)]; if (wing) out.push([L[0] + tl[0] * wing, L[1] + tl[1] * wing, L[2], L[3], 0]);
  for (let i = 0; i <= n; i++) out.push([...P(-h + (sweep * i) / n), wing + (arc * i) / n]); if (wing) out.push([R[0] + tr[0] * wing, R[1] + tr[1] * wing, R[2], R[3], w]); return out;
}
function strip(path, w, y0, y1, out = 0) { const P = [], N = [], T = [], I = []; path.forEach(([x, z, nx, nz, d], i) => { for (const [y, v] of [[y0, 0], [y1, 1]]) { P.push(x + nx * out, y, z + nz * out); N.push(nx, 0, nz); T.push(d / w, v); } if (i) { const a = i * 2 - 2; I.push(a, a + 2, a + 3, a, a + 3, a + 1); } }); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(T, 2)); g.setIndex(I); return g; }
/** a soft skirt of light round the picture's edge: uv.x runs 0 at the edge to 1 outside */
function skirt(path, y0, y1, r) { const P = [], T = [], I = []; const q = (a, b, c, d) => { const i = P.length / 3; for (const v of [a, b, c, d]) { P.push(v[0], v[1], v[2]); T.push(v[3], 0); } I.push(i, i + 1, i + 2, i, i + 2, i + 3); };
  for (let i = 1; i < path.length; i++) { const a = path[i - 1], b = path[i]; q([a[0], y1, a[1], 0], [b[0], y1, b[1], 0], [b[0] + b[2], y1 + r, b[1] + b[3], 1], [a[0] + a[2], y1 + r, a[1] + a[3], 1]); q([a[0], y0, a[1], 0], [b[0], y0, b[1], 0], [b[0] + b[2], y0 - r, b[1] + b[3], 1], [a[0] + a[2], y0 - r, a[1] + a[3], 1]); }
  const e = (p, s) => { const tx = p[3] * s, tz = -p[2] * s, m = 6, X = p[0], Z = p[1]; q([X, y0, Z, 0], [X, y1, Z, 0], [X + tx * r, y1, Z + tz * r, 1], [X + tx * r, y0, Z + tz * r, 1]); for (let k = 0; k < m; k++) for (const [yy, d] of [[y1, 1], [y0, -1]]) { const a = (k / m) * Math.PI / 2, b = ((k + 1) / m) * Math.PI / 2, v = (g) => [X + tx * Math.cos(g) * r + p[2] * Math.sin(g), yy + d * Math.sin(g) * r, Z + tz * Math.cos(g) * r + p[3] * Math.sin(g), 1] /* leaning out as the long edges do */; q([X, yy, Z, 0], v(a), v(b), [X, yy, Z, 0]); } }; e(path[0], -1); e(path[path.length - 1], 1);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(T, 2)); g.setIndex(I); return g; }

export function makeScreen({ w = 12, h = 7, y = 8, shape = 'flat', radius = 3.5, sweep = Math.PI / 2, shows = SHOWS, seed = 1, hold = 11, pitch, quality = 'high', frame = true } = {}) {
  const low = quality === 'low', n = low ? 5 : quality === 'mid' ? 9 : 16, path = track(shape, w, radius, sweep, n), k = new Kit(quality), group = new THREE.Group();
  const glow = { color: [0, 0, 0], strength: w * h * 0.16 }, arr = () => [0, 1, 2].map(() => new THREE.Vector3()), uG = { value: new THREE.Vector3() };
  const u = { uT: { value: 0 }, uMix: { value: 0 }, uPitch: { value: pitch || Math.min(0.07, Math.max(0.035, h / 170)) }, uShowA: { value: 0 }, uShowB: { value: 0 }, uSeed: { value: seed % 97 }, uCheap: { value: low ? 1 : 0 }, uSize: { value: new THREE.Vector2(w, h) }, uA: { value: arr() }, uB: { value: arr() }, tType: { value: typeSheet() } };
  const pic = new THREE.Mesh(strip(path, w, y, y + h, 0.34), material(u)), air = new THREE.Mesh(skirt(path.map((p) => [p[0] + p[2] * 0.3, p[1] + p[3] * 0.3, ...p.slice(2)]), y, y + h, Math.min(4, h * 0.45)), halo({ uGlow: uG })); air.renderOrder = 5; pic.userData.screen = true;
  // the cabinet: rim, back, a service walk under it and brackets
  const C = [0.045, 0.047, 0.055], S = [0.14, 0.145, 0.16];
  if (frame) for (let i = 1; i < path.length; i++) { const a = path[i - 1], b = path[i], at = (p, o, yy) => [p[0] + p[2] * o, yy, p[1] + p[3] * o], F = 0.4, t = 0.16;
    k.quad(at(a, F, y + h), at(b, F, y + h), at(b, F, y + h + t), at(a, F, y + h + t), C); k.quad(at(a, F, y - t), at(b, F, y - t), at(b, F, y), at(a, F, y), C); k.quad(at(a, F, y + h + t), at(b, F, y + h + t), at(b, 0, y + h + t), at(a, 0, y + h + t), C); k.quad(at(a, 0, y - t), at(b, 0, y - t), at(b, F, y - t), at(a, F, y - t), C); k.quad(at(b, F, y), at(a, F, y), at(a, 0.3, y), at(b, 0.3, y), C);
    if (!low) { k.quad(at(a, 0.95, y - 0.5), at(b, 0.95, y - 0.5), at(b, 0, y - 0.5), at(a, 0, y - 0.5), S); k.quad(at(a, 0, y - 0.56), at(b, 0, y - 0.56), at(b, 0.95, y - 0.56), at(a, 0.95, y - 0.56), S); k.quad(at(a, 0.95, y - 0.56), at(b, 0.95, y - 0.56), at(b, 0.95, y - 0.5), at(a, 0.95, y - 0.5), S); if (quality === 'high') { const L = b[4] - a[4], m = Math.max(1, Math.round(L / 1.2)); for (let j = 0; j < m; j++) { const p = a.map((v, q) => v + ((b[q] - v) * (j + 0.5)) / m); k.bar(at(p, 0.9, y - 0.5), at(p, 0.9, y - 0.02), 0.03, S); } k.bar(at(a, 0.9, y - 0.04), at(b, 0.9, y - 0.04), 0.035, S); } } }
  if (frame) for (const [p, s] of [[path[0], -1], [path[path.length - 1], 1]]) { const tx = p[3] * s, tz = -p[2] * s, q = (o, yy, e) => [p[0] + p[2] * o + tx * e, yy, p[1] + p[3] * o + tz * e], f = [q(0, y - 0.16, 0.14), q(0.4, y - 0.16, 0.14), q(0.4, y + h + 0.16, 0.14), q(0, y + h + 0.16, 0.14)], g = [q(0.4, y - 0.16, 0), q(0.4, y - 0.16, 0.14), q(0.4, y + h + 0.16, 0.14), q(0.4, y + h + 0.16, 0)]; if (s < 0) { k.quad(...f, C); k.quad(g[1], g[0], g[3], g[2], C); } else { k.quad(f[1], f[0], f[3], f[2], C); k.quad(...g, C); } }
  const body = k.done(); group.add(...body.group.children, air, pic);
  const N = shape === 'corner' ? 3 : Math.max(1, Math.round(w / 7)), pools = Array.from({ length: N }, (_, i) => { const d = ((i + 0.5) / N) * w; let j = 1; while (j < path.length - 1 && path[j][4] < d) j++; const a = path[j - 1], b = path[j], f = (d - a[4]) / (b[4] - a[4] || 1); return { x: a[0] + (b[0] - a[0]) * f + b[2] * 1.2, y: y + h / 2, z: a[1] + (b[1] - a[1]) * f + b[3] * 1.2, color: glow.color, strength: glow.strength / N, radius: 4 + h * 0.8, w: w / N, h, mode: 0, seed: 0, live: true }; });
  const pal = shows.map((s, i) => { const L = LOOK[s], p = L.p[(seed + i) % L.p.length].map(HEX); return { id: SHOWS.indexOf(s), p, m: L.m, name: s }; }), avg = (q, t) => { const c = [0, 0, 0]; q.m.forEach((m, i) => { for (let j = 0; j < 3; j++) c[j] += q.p[i][j] * m; }); const e = q.name === 'dancer' ? 0.85 + 0.25 * Math.exp(-((t * 2.6 / Math.PI) % 1) * 4) : q.name === 'count' ? 0.75 + 0.35 * Math.exp(-(t % 1) * 5) : 0.95 + 0.1 * Math.sin(t * 0.9); return c.map((v) => v * e); };
  const start = seed * 3.7;
  function update(t) {
    const tt = kitUniforms.uCalm.value ? start + 4 : t + start, i = Math.floor(tt / hold), f = tt / hold - i, a = pal[i % pal.length], b = pal[(i + 1) % pal.length], mix = pal.length > 1 ? Math.max(0, (f - 0.93) / 0.07) : 0;
    u.uT.value = tt; u.uMix.value = mix; u.uShowA.value = a.id; u.uShowB.value = b.id; for (let j = 0; j < 3; j++) { u.uA.value[j].set(...a.p[j]); u.uB.value[j].set(...b.p[j]); }
    const ca = avg(a, tt), cb = avg(b, tt); for (let j = 0; j < 3; j++) glow.color[j] = ca[j] + (cb[j] - ca[j]) * mix; uG.value.set(...glow.color);
  }
  update(0);
  return { group, pools, glow, update, stats: { draws: 2 + body.stats.draws, tris: body.stats.tris + (pic.geometry.index.count + air.geometry.index.count) / 3 }, dispose() { body.dispose(); pic.geometry.dispose(); air.geometry.dispose(); pic.material.dispose(); air.material.dispose(); } };
}
