// NEON KUMITE · light on real materials. Opens the figure files (tools/review/art/kumite/v4/SPEC.md), bends them with four bones a point, and lights them:
// one key light with soft cast shadows, a street at night to reflect, a rim on both edges, and a way of its own for cloth, skin, hair, eyes, metal and glass.
// One hidden WebGL2 canvas serves every fighter and every portrait; what it paints is stamped into the 2D picture (figure.js).
import { inflate } from './pack.js';
import { NBONE } from './skel.js';
import { paintPhoto, photoReady } from './photo.js';

export const STAT = { draws: 0, tris: 0 }; // of the last figure painted
const ROOT = 'media/kumite/', VER = '?v=4';
export const MORPHS = ['blink', 'wide', 'browDown', 'browUp', 'smile', 'open', 'grit', 'sad'];
const FREE = NBONE, STRIDE = 28, MATS = { cloth: 0, skin: 1, hair: 2, eye: 3, leather: 4, metal: 5, glass: 6, lash: 7 }; // bone FREE stands still: loose cloth is built in place
const small = () => { try { return Math.min(screen.width, screen.height) < 820 && matchMedia('(pointer: coarse)').matches || (navigator.deviceMemory || 8) <= 3; } catch (e) { return false; } };
let phone = null; export const isPhone = () => (phone == null ? (phone = small()) : phone); export const setPhone = (v) => { phone = v; };

// ---------------------------------------------------------------- shaders
const HEAD = `#version 300 es
precision highp float; precision highp int; precision highp sampler2DShadow;
layout(std140) uniform Bones { vec4 uB[${(NBONE + 1) * 3}]; };
layout(std140) uniform Frame { vec4 uView, uKey, uKeyC, uS0, uS1, uS2, uShadow, uRimA, uRimAC, uRimB, uRimBC, uSky, uGround, uWarm, uCool, uMode, uEyeR, uEyeL, uGaze, uSkin; };
`;
// uView: scale and place in the picture · uS0-2: a point's place in the shadow map · uShadow: on, step, push along the normal, softness · uMode: detail, pixels a unit, warm side, tone · uSkin: key, fill and front lamp on skin, front lamp on everything else · the front lamp stands in the free places: its direction in uSky.w uGround.w uWarm.w, the middle between it and the eye in uRimA.w uRimAC.w uRimB.w
const VS = `${HEAD}
layout(location=0) in vec3 aP; layout(location=1) in vec3 aN; layout(location=2) in vec2 aUV; layout(location=3) in uvec4 aB; layout(location=4) in vec4 aW; layout(location=5) in vec4 aX;
out vec3 vP; out vec3 vN; out vec2 vUV; out float vAO; out vec3 vR; out vec3 vT;
void main(){
  ivec4 b = ivec4(aB) * 3; vec4 h = vec4(aP / 128.0, 1.0);
  vec4 r0 = uB[b.x] * aW.x + uB[b.y] * aW.y + uB[b.z] * aW.z + uB[b.w] * aW.w, r1 = uB[b.x + 1] * aW.x + uB[b.y + 1] * aW.y + uB[b.z + 1] * aW.z + uB[b.w + 1] * aW.w, r2 = uB[b.x + 2] * aW.x + uB[b.y + 2] * aW.y + uB[b.z + 2] * aW.z + uB[b.w + 2] * aW.w;
  vec3 p = vec3(dot(r0, h), dot(r1, h), dot(r2, h)), t = aX.yzw * 2.0 - 1.0; vP = p; vR = h.xyz; vN = vec3(dot(r0.xyz, aN), dot(r1.xyz, aN), dot(r2.xyz, aN)); vT = vec3(dot(r0.xyz, t), dot(r1.xyz, t), dot(r2.xyz, t)); vUV = aUV; vAO = aX.x;
#ifdef SHADOW
  vec4 q = vec4(p, 1.0); gl_Position = vec4(dot(q, uS0), dot(q, uS1), dot(q, uS2), 1.0);
#else
  float z = p.z; vec2 s = vec2(p.x, p.y - z * 0.17); s += (s - vec2(0.0, 96.0)) * z * 0.0021; // a long lens: things that come at you grow a little
  gl_Position = vec4(s.x * uView.x + uView.z, s.y * uView.y + uView.w, -z / 400.0, 1.0);
#endif
}`;
const FS_SHADOW = `#version 300 es
precision highp float; uniform sampler2D uTex; in vec2 vUV;
void main(){
#ifdef CUT
  if (texture(uTex, vUV).a < 0.42) discard;
#endif
}`;
const FS = `${HEAD}
in vec3 vP; in vec3 vN; in vec2 vUV; in float vAO; in vec3 vR; in vec3 vT;
layout(location=0) out vec4 oGlow; layout(location=1) out vec4 oCol; // cover for the edge samples is read from the first, so the picture keeps a full alpha in every sample it owns
uniform sampler2D uC, uN, uM; uniform sampler2DShadow uSh; uniform vec4 uTint, uTip, uPaint, uMat; uniform vec4 uFrom[4], uTo[4]; uniform vec3 uIris, uIris2;
// uTint: hair or lash colour · uTip: second hair colour and where it begins · uPaint: a flat colour instead of the picture · uMat: sheen (on skin: how much edge light), glow, glass cover, swaps in use
const float PI = 3.14159;
float sat(float x){ return clamp(x, 0.0, 1.0); }
float band(float x, float a, float b, float w){ return smoothstep(a - w, a + w, x) * (1.0 - smoothstep(b - w, b + w, x)); }
float tube(float x, float a, float w, float b){ float q = (x - a) / (w + b); return exp(-q * q) * w / (w + b); }
// the street a shiny thing sees: a shop window on the warm side, neon tubes on the other, wet ground, one big soft lamp above the viewer
vec3 street(vec3 d, float r){
  float b = 0.03 + r * 0.6, s = d.x * uMode.z; vec3 c = mix(uGround.rgb, uSky.rgb, smoothstep(-b, b + 0.12, d.y));
  c += uWarm.rgb * band(d.y, -0.12, 0.36, b) * smoothstep(0.2 - b, 0.72 + b * 0.5, s) * (uMode.x > 0.5 ? 1.0 - 0.5 * band(fract(d.y * 7.0), 0.0, 0.16, 0.04 + b) : 1.0);
  if (uMode.x > 0.5) { c += uCool.rgb * (tube(d.y, 0.2, 0.05, b) + 0.8 * tube(d.y, 0.44, 0.03, b) + 0.55 * tube(d.y, -0.3, 0.03, b)) * smoothstep(-0.1 - b, 0.55, -s) * 2.2; }
  else c += uCool.rgb * band(d.y, 0.05, 0.5, b) * smoothstep(0.1, 0.8, -s) * 0.4;
  c += uKeyC.rgb * band(d.y, 0.5, 0.86, b) * band(s, -0.5, 0.42, b) * smoothstep(-0.3, 0.3, d.z) * 0.62; return c; }
vec3 around(vec3 n){ float s = n.x * uMode.z; return mix(uGround.rgb * 1.3, uSky.rgb, sat(0.5 + 0.5 * n.y)) + uWarm.rgb * (0.02 + 0.2 * sat(s)) + uCool.rgb * (0.02 + 0.16 * sat(-s)) + uKeyC.rgb * 0.055 * sat(n.z * 0.7 + 0.3); }
float shadow(vec3 n, float nl){
  if (uShadow.x < 0.5) return 1.0; 
#ifdef SKIN
  const float off = 0.6; // a fringe lies close to the brow and still has to darken it
#else
  const float off = 1.0;
#endif
  vec4 q = vec4(vP + n * uShadow.z * off * (1.6 - sat(nl)), 1.0); vec3 s = vec3(dot(q, uS0), dot(q, uS1), dot(q, uS2)) * 0.5 + 0.5; s.xy = clamp(s.xy, 0.0, 1.0) * uKey.w; s.z -= 0.0004; float e = uShadow.y * uShadow.w, a = 0.0;
  if (uShadow.x < 1.5) { a = texture(uSh, s + vec3(-e, -e * 0.4, 0.0)) + texture(uSh, s + vec3(e * 0.4, -e, 0.0)) + texture(uSh, s + vec3(e, e * 0.4, 0.0)) + texture(uSh, s + vec3(-e * 0.4, e, 0.0)); return a * 0.25; }
#ifdef SKIN
  for (int i = 0; i < 4; i++) for (int j = 0; j < 4; j++) a += texture(uSh, s + vec3(float(i) - 1.5, float(j) - 1.5, 0.0) * vec3(e * 1.5, e * 1.5, 1.0)) * (i == 0 || i == 3 ? 1.0 : 2.0) * (j == 0 || j == 3 ? 1.0 : 2.0); return a / 36.0; }
#else
  for (int i = -1; i <= 1; i++) for (int j = -1; j <= 1; j++) a += texture(uSh, s + vec3(float(i) * e * 1.3, float(j) * e * 1.3, 0.0)) * (i == 0 ? 2.0 : 1.0) * (j == 0 ? 2.0 : 1.0); return a / 16.0; }
#endif
vec3 toSrgb(vec3 c){ c = clamp(c, 0.0, 1.0); return mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c)); }
// a film curve that leaves the costume its colours: only what is brighter than paper bends over, and only the very brightest turns white
vec3 film(vec3 c){ c *= uMode.w; c = max(c, 0.0); float l = dot(c, vec3(0.2126, 0.7152, 0.0722)); c = max(mix(vec3(l), c, 0.86), 0.0); c *= (1.0 + 0.30 * l) / (1.0 + 0.16 * (1.0 - min(l, 1.0))); float p = max(c.r, max(c.g, c.b)); if (p > 0.72) { float d = 0.28, n = 1.0 - d * d / (p + d - 0.72); c *= n / p; float g = 1.0 - 1.0 / (0.16 * (p - n) + 1.0); c = mix(c, vec3(n), g); } return toSrgb(c); }
vec3 swap(vec3 c){ int k = int(uMat.w + 0.5); if (k == 0) return c; float m = max(c.r, max(c.g, c.b)) + 0.004, l = dot(c, vec3(0.3, 0.6, 0.1)); vec3 h = c / m; vec3 o = c; for (int i = 0; i < 4; i++) { if (i >= k) break; vec3 f = uFrom[i].rgb; float fm = max(f.r, max(f.g, f.b)) + 0.004, fl = dot(f, vec3(0.3, 0.6, 0.1)); float d = length(h - f / fm) + abs(log2((l + 0.01) / (fl + 0.01))) * 0.09; float w = 1.0 - smoothstep(uFrom[i].a * 0.6, uFrom[i].a, d); o = mix(o, uTo[i].rgb * (l + 0.002) / (fl + 0.002), w); } return o; }
float dith(){ return fract(52.9829189 * fract(dot(floor(gl_FragCoord.xy), vec2(0.06711056, 0.00583715)))); }
vec3 eyeward(){ return normalize(vec3(-vP.x * 0.0021, 0.17 + (96.0 - vP.y) * 0.0021, 1.0)); }
float ggx(float nh, float a){ float a2 = a * a, d = nh * nh * (a2 - 1.0) + 1.0; return a2 / (PI * d * d); }
float vis(float nl, float nv, float a){ return 0.5 / max(mix(2.0 * nl * nv, nl + nv, a), 0.02); }
vec2 dfg(float r, float nv){ vec4 q = r * vec4(-1.0, -0.0275, -0.572, 0.022) + vec4(1.0, 0.0425, 1.04, -0.04); float a = min(q.x * q.x, exp2(-9.28 * nv)) * q.x + q.y; return vec2(-1.04, 1.04) * a + q.zw; }
// the lamps behind the figure: one the colour of the scene, one of the other side; they catch the edge only
vec3 rims(vec3 n, vec3 v, float ao, float w){ float e = 1.0 - sat(dot(n, v)); e = smoothstep(0.56 - w * 0.12, 0.97, e); e *= e * (3.0 - 2.0 * e); float a = sat(dot(n, uRimA.xyz) * 1.5 + 0.12), b = sat(dot(n, uRimB.xyz) * 1.5 + 0.05); return (uRimAC.rgb * a + uRimBC.rgb * b) * e * (0.25 + 0.75 * ao); }
void main(){
  vec3 V = eyeward(), G = normalize(vN); if (!gl_FrontFacing) G = -G; vec3 L = uKey.xyz; float cover = 1.0; vec3 glow = vec3(0.0), c;
#if defined(HAIR) || defined(LASH)
  vec4 q = texture(uC, vUV); cover = q.a; if (cover < 0.06) discard; if (uMode.x < -0.5 && cover < 0.4 + 0.3 * dith()) discard; cover = sat(cover + (dith() - 0.5) * 0.24);
#endif
#ifdef HAIR
  float root = vUV.y, m = smoothstep(uTip.a, uTip.a + 0.45, root), ao = vAO, deep = mix(0.27, 1.0, q.g * (0.45 + 0.55 * q.g)) * mix(0.5, 1.0, smoothstep(0.0, 0.26, root)); vec3 tint = mix(uTint.rgb, uTip.rgb, uTip.a > 0.99 ? 0.0 : m);
  float top = max(tint.r, max(tint.g, tint.b)) + 0.02, pale = 1.0 / (1.0 + 1.6 * top * top); vec3 hue = tint / top; tint *= (0.68 + 0.64 * q.b) * mix(hue, vec3(1.0), sat(deep * ao * 1.15)) * mix(0.8, 1.0, pale); // each lock a tone of its own; where hair lies deep its colour is fuller, not greyer
  vec3 T = normalize(vT + G * 0.0001 - G * dot(vT, G)); float sh = shadow(G, dot(G, L)), jit = (q.r - 0.5) * 0.9 + (q.b - 0.5) * 0.5;
  vec3 base = tint * (0.45 + 1.1 * q.r) * deep; float nl = dot(G, L), tl = dot(T, L), wrap = sat(nl * 0.62 + 0.38); float kd = mix(wrap, sqrt(sat(1.0 - tl * tl)) * wrap, 0.5) * mix(0.3, 1.0, sh);
  c = base * uKeyC.rgb * kd * mix(0.5, 1.1, ao) + base * around(G) * ao * 1.25;
  vec3 T1 = normalize(T - G * (0.06 + jit * 0.34)), T2 = normalize(T + G * (0.16 - jit * 0.4)); vec3 H = normalize(L + V); float h1 = dot(T1, H), h2 = dot(T2, H); float s1 = pow(sqrt(sat(1.0 - h1 * h1)), 190.0), s2 = pow(sqrt(sat(1.0 - h2 * h2)), 44.0), gap = smoothstep(0.3, 0.75, q.r * 0.55 + q.b * 0.6); float lit = sat(nl * 1.4 + 0.35) * sh * deep;
  vec3 shine = mix(vec3(1.0), hue, 0.45); c += uKeyC.rgb * lit * ao * pale * (shine * s1 * 0.5 * gap + (tint * 2.4 + 0.03 * shine) * s2 * 0.8);
  vec3 H2 = normalize(normalize(vec3(-uMode.z * 0.35, 0.62, 0.7)) + V); h1 = dot(T1, H2); h2 = dot(T2, H2); c += (uSky.rgb * 1.5 + uCool.rgb * 0.16) * ao * deep * pale * (shine * pow(sqrt(sat(1.0 - h1 * h1)), 120.0) * 0.3 * gap + tint * pow(sqrt(sat(1.0 - h2 * h2)), 26.0) * 0.6 * q.r * q.r * 2.0);
  c += rims(G, V, ao, 0.3) * (base * 1.5 + 0.022 * shine) * (0.2 + 1.4 * q.r * q.r + 0.3 * q.b) * 0.9 * pale;
#elif defined(LASH)
  float ao = vAO, sh = shadow(G, dot(G, L)); c = uTint.rgb * (0.5 + q.r) * (uKeyC.rgb * (0.35 + 0.4 * sat(dot(G, L)) * sh) + around(G)) * mix(0.7, 1.0, ao) + uKeyC.rgb * pow(sat(dot(G, vec3(uRimA.w, uRimAC.w, uRimB.w))), 20.0) * q.r * 0.10; // a slight gloss
#elif defined(EYE)
  // the eye is a drawing on a ball: found from the resting place of the point, so it needs no picture
  vec4 E = vR.x < 0.0 ? uEyeR : uEyeL; vec3 p = (vR - E.xyz) / E.w; vec3 hx = vec3(uB[12].x, uB[13].x, uB[14].x), hy = vec3(uB[12].y, uB[13].y, uB[14].y), hz = vec3(uB[12].z, uB[13].z, uB[14].z); vec3 v = vec3(dot(V, hx), dot(V, hy), dot(V, hz)), l = vec3(dot(L, hx), dot(L, hy), dot(L, hz)); vec3 n0 = normalize(p);
  float cy = cos(uGaze.x), sy = sin(uGaze.x), cp = cos(uGaze.y), sp = sin(uGaze.y); vec3 fz = vec3(sy * cp, sp, cy * cp), fx = normalize(vec3(cy, 0.0, -sy)), fy = cross(fz, fx); vec3 g = vec3(dot(n0, fx), dot(n0, fy), dot(n0, fz)), gv = vec3(dot(v, fx), dot(v, fy), dot(v, fz));
  float R = uGaze.z; vec2 d = g.xy; float rr = length(d) / R; vec2 par = gv.xy / max(gv.z, 0.35) * 0.16 * R * sat(1.15 - rr); vec2 e = (d - par) / R; if (g.z < 0.0) e = vec2(9.0); float r = length(e), w = max(fwidth(r), 0.004); float an = atan(e.y, e.x);
  float ray = 0.5 + 0.5 * sin(an * 23.0 + 2.0 * sin(an * 5.0)); ray = mix(ray, 0.5 + 0.5 * sin(an * 41.0 + 1.3), 0.4); float up = smoothstep(-0.75, 0.6, e.y); vec3 iris = mix(uIris2, uIris, sat(smoothstep(0.42, 0.98, r + (ray - 0.5) * 0.2) * 0.75 + up * 0.55)); iris *= 0.7 + 0.6 * ray * smoothstep(0.35, 0.6, r); iris *= mix(1.75, 0.42, up); // dark under the lid, and light that has gone through gathers below
  iris += uIris2 * uIris2 * 0.9 * smoothstep(0.42, 0.7, r) * (1.0 - smoothstep(0.72, 0.95, r)) * sat(-e.y * 1.5 - 0.25); iris *= 1.0 - 0.72 * smoothstep(0.74, 1.0, r); float pr = 0.41; iris = mix(iris, vec3(0.004), 1.0 - smoothstep(pr - w - 0.02, pr + w + 0.05, r));
  float in_ = 1.0 - smoothstep(1.0 - w - 0.05, 1.0 + w + 0.03, r); vec3 white = vec3(0.70, 0.655, 0.645) * mix(vec3(1.0), vec3(0.90, 0.58, 0.52), smoothstep(0.3, 0.95, abs(p.x)) * 0.55); vec3 alb = mix(white, iris, in_);
  float lid = smoothstep(0.40, 0.02, n0.y) * 0.68 + 0.32; lid *= 1.0 - 0.42 * smoothstep(0.45, 0.95, abs(p.x)); float sh = mix(0.55, 1.0, shadow(G, dot(G, L))); float ao = mix(0.6, 1.0, vAO); float nl = dot(normalize(mix(n0, vec3(0.0, 0.0, 1.0), 0.45)), l);
  c = alb * (uKeyC.rgb * (min(uSkin.x, 0.55) * sat(nl * 0.7 + 0.3) * sh + min(uSkin.z, 0.4) * (0.55 + 0.45 * n0.z)) + around(G) * 0.9) * mix(vec3(lid), vec3(1.0), vec3(0.10, 0.0, 0.0) * (1.0 - in_)) * ao;
  // wet: the street in small, and one crisp window toward the key light
  vec3 k = normalize(mix(n0, fz, 0.35 * in_)); vec3 rf = reflect(-v, k); vec3 rw = hx * rf.x + hy * rf.y + hz * rf.z; float fr = 0.03 + 0.5 * pow(1.0 - sat(dot(k, v)), 5.0); c += street(rw, 0.12) * fr * lid * 1.4;
  vec2 co = (d - gv.xy * 0.5 * R) / R, cl = co - vec2(sign(uKey.x) * 0.31, 0.27), c2 = co + vec2(sign(uKey.x) * 0.36, 0.40); float cw = max(fwidth(cl.x), 0.02) + 0.02, seen = step(0.0, g.z) * smoothstep(4.0, 6.0, 2.0 * R * E.w * uMode.y); float hot = 1.0 - smoothstep(0.19 - cw, 0.19 + cw, length(cl * vec2(1.0, 0.86))), h2 = 1.0 - smoothstep(0.09 - cw, 0.09 + cw, length(c2)); // one clear light an eye and its small echo, and none when the iris is only a few pixels
  c += (hot * vec3(1.0, 0.98, 0.95) * mix(0.7, 1.0, sh) * 1.25 + h2 * (uIris2 * 0.5 + 0.22)) * seen;
#else
  vec4 tn = texture(uN, vUV), tm = texture(uM, vUV); vec3 base = texture(uC, vUV).rgb; if (uPaint.a > 0.5) { base = uPaint.rgb; tn = vec4(0.5, 0.5, 0.0, 1.0); tm = vec4(1.0, 0.72, 0.0, 1.0); } 
#ifdef SKIN
  float side = step(0.0, vR.x); vec4 E = mix(uEyeR, uEyeL, side); float head = smoothstep(E.y - 31.0, E.y - 19.0, vR.y); vec3 pe = vR - E.xyz; if (uMat.w > 0.5) base = mix(base, swap(base), max(smoothstep(3.0, 3.9, pe.y), smoothstep(5.0, 3.0, vR.z))); // the painted scalp takes the second hair colour, the brows do not
#else
  base = swap(base);
#endif
  vec2 nn = tn.xy * 2.0 - 1.0; vec3 d1 = dFdx(vP), d2 = dFdy(vP); vec2 u1 = dFdx(vUV), u2 = dFdy(vUV); vec3 p2 = cross(d2, G), p1 = cross(G, d1), T = p2 * u1.x + p1 * u2.x, B = p2 * u1.y + p1 * u2.y; float im = inversesqrt(max(max(dot(T, T), dot(B, B)), 1e-20)); vec3 n = normalize(T * im * nn.x - B * im * nn.y + G * sqrt(sat(1.0 - dot(nn, nn))));
  float nv = max(dot(n, V), 0.02), ao = vAO * tm.r, r = clamp(tm.g, 0.05, 1.0), metal = tm.b; { vec3 a = dFdx(n), b = dFdy(n); r = sqrt(sqrt(min(1.0, r * r * r * r + min((dot(a, a) + dot(b, b)) * 0.35, 0.22)))); } // a bump smaller than a pixel makes a surface rougher, not sparkle
  vec3 H = normalize(L + V); float nl = dot(n, L), gl = dot(G, L), nh = sat(dot(n, H)), vh = sat(dot(V, H)); float s0 = gl < -0.35 ? 0.0 : shadow(G, gl), sh = s0 * smoothstep(-0.02, 0.12, gl + 0.04); float a = r * r;
#if defined(SKIN)
  // two lamps: the one of the place, soft where it ends and red just there, and a broad pale one beside the viewer's eye that every portrait has, so that no face is ever half black
  float q = length(pe) / E.w, near = head * (1.0 - smoothstep(1.1, 2.6, q)), wet = near * (1.0 - smoothstep(1.0, 1.13, q)) * smoothstep(0.1, -0.3, pe.y);
  float ear = head * smoothstep(7.0, 7.9, abs(vR.x)) * (1.0 - smoothstep(2.0, 4.5, vR.z)), ax = ao + (1.0 - ao) * (0.42 * head + 0.36 * near); vec2 wg = vec2(abs(vR.x) - 1.55, pe.y + 3.8); ear += head * 0.45 * exp(-dot(wg * vec2(2.6, 1.0), wg * vec2(2.6, 1.0))) * smoothstep(10.0, 11.2, vR.z); vec3 occ = pow(vec3(max(ax, 0.02)), vec3(0.6, 0.86, 0.82));
  vec3 egg = vR - vec3(0.0, E.y - 3.2, E.z - 8.6); egg = normalize(egg / vec3(48.0, 118.0, 88.0)); egg = normalize(vec3(uB[12].x, uB[13].x, uB[14].x) * egg.x + vec3(uB[12].y, uB[13].y, uB[14].y) * egg.y + vec3(uB[12].z, uB[13].z, uB[14].z) * egg.z); float smooth_ = head * 0.5 * smoothstep(1.0, 5.0, vR.z - E.z + 8.0) * smoothstep(-14.0, -10.0, pe.y); // a face is lit as one round form: half of its own normal, half of an egg's
  G = normalize(mix(G, egg, smooth_)); vec3 nr = normalize(mix(n, G, 0.8)), ng = normalize(mix(n, G, 0.62)), K = uKeyC.rgb * uSkin.x, F = vec3(uSky.w, uGround.w, uWarm.w); vec3 wl = vec3(dot(nr, L), dot(ng, L), mix(nl, dot(ng, L), 0.75)), wr = vec3(0.5, 0.23, mix(0.17, 0.24, head)); vec3 df = clamp((wl + wr) / (1.0 + wr), 0.0, 1.0); df *= df * 0.5 + 0.5;
  vec3 ss = mix(vec3(pow(s0, 0.4), pow(s0, 1.0), pow(s0, 0.86)), vec3(1.0), 0.42 * head + 0.22 * near); float fd = sat(dot(ng, F) * 0.86 + 0.14); vec3 warm = mix(vec3(1.0, 0.80, 0.76), vec3(1.0), smoothstep(0.15, 0.85, fd)); fd = mix(fd * (fd * 0.45 + 0.55), 0.95, near * 0.4); vec3 P = uKeyC.rgb * vec3(1.05, 0.96, 1.04) * uSkin.z; K *= vec3(1.0, 0.985, 1.06); fd *= 1.0 - head * (0.2 * smoothstep(2.6, 7.0, pe.y) + 0.12 * smoothstep(5.6, 8.0, abs(vR.x)));
  vec3 na = normalize(mix(n, G, 0.4)), air = around(na) - uWarm.rgb * 0.17 * sat(na.x * uMode.z) - uCool.rgb * 0.09 * sat(-na.x * uMode.z); air = mix(air, vec3(dot(air, vec3(0.3, 0.55, 0.15))) * vec3(1.05, 0.955, 1.04), head * 0.3 + near * 0.4); c = base * (K * df * ss + (P * fd * warm + air * vec3(1.24, 1.0, 0.98) * uSkin.y) * occ);
  float edge = (wl.x + 0.02) * 3.4; c += base * vec3(1.0, 0.22, 0.12) * K * exp(-edge * edge) * 0.16 * mix(0.35, 1.0, s0) * occ; // under the skin the light turns red just where it ends
  float f = 0.028 + 0.972 * pow(1.0 - vh, 5.0), a2 = sat(a * 1.9), nf = sat(dot(n, F)), hf = sat(dot(n, normalize(F + V))); c += K * sat(nl) * sh * f * (ggx(nh, a) * vis(sat(nl), nv, a) * 0.6 + ggx(nh, a2) * vis(sat(nl), nv, a2) * 0.4) * 3.0 * ao;
  c += P * nf * (0.052 + 0.3 * wet) * (ggx(hf, a) * vis(nf, nv, a) * 0.55 + ggx(hf, a2) * vis(nf, nv, a2) * 0.45) * 2.2 * ao; // the broad sheen of that second lamp: forehead, bridge of the nose, lips, and the wet rim of the lower lid
  vec2 ab = dfg(r, nv); c += street(reflect(-V, n), r) * (0.028 * ab.x + ab.y * mix(0.6, 0.3, head)) * ao * ao * 0.75; c += rims(normalize(mix(n, G, 0.6)), V, ao, 0.6 - 2.3 * head) * smoothstep(0.35, 0.85, ao) * (base * 0.9 + vec3(0.10, 0.05, 0.04)) * mix(0.5, mix(0.07, 0.34, smoothstep(3.0, 8.0, vR.z)), head) * mix(1.0, 0.5, head);
  float back = pow(sat(dot(V, -uRimA.xyz) * 0.5 + 0.5), 3.0) * sat(1.0 - nv * 1.6) * 0.12; c += base * vec3(1.0, 0.24, 0.12) * (back + ear * 0.34 * (0.4 + 0.6 * sat(-dot(G, L) + 0.4))) * ao;  c *= vec3(1.0 - uGaze.w, 1.0, 1.0 + uGaze.w * 1.5); // ears and the wings of the nose let the light through
#else
  // nothing worn outshines the face: bright cloth is held back, and what is white stays white under a coloured lamp
  float lb = dot(base, vec3(0.3, 0.6, 0.1)), hb = max(base.r, max(base.g, base.b)), wh = smoothstep(0.24, 0.6, lb) * (1.0 - smoothstep(0.1, 0.34, 1.0 - min(base.r, min(base.g, base.b)) / (hb + 0.01))) * (1.0 - metal); base = mix(base, vec3(lb), wh * 0.7) * (1.0 - (0.55 + 0.12 * wh) * smoothstep(0.2, 0.85, lb)); vec3 K = mix(uKeyC.rgb, vec3(dot(uKeyC.rgb, vec3(0.33))), wh * 0.85), am = around(n); am = mix(am, vec3(dot(am, vec3(0.3, 0.6, 0.1))), wh * 0.75);
  vec3 f0 = mix(vec3(0.04), base, metal), dc = base * (1.0 - metal); vec3 F = f0 + (1.0 - f0) * pow(1.0 - vh, 5.0); float s = ggx(nh, a) * vis(sat(nl), nv, a);
  vec3 occ = vec3(ao) + (dc * 0.6) * ao * (1.0 - ao); float so = sat(pow(nv + ao, 0.35 + 1.2 * r) - 1.0 + ao); vec2 ab = dfg(r, nv); vec3 rf = reflect(-V, n);
#ifdef GLASS
  float fr = 0.06 + 0.94 * pow(1.0 - nv, 4.0); vec3 rl = street(rf, 0.04) * 1.6 + uKeyC.rgb * s * sat(nl) * sh * 0.8 + rims(n, V, 1.0, 0.4) * 0.35; float alpha = sat(uMat.z + fr * 0.5); rl *= mix(min(uMat.z, 0.35), 1.0, fr); c = base * (uKeyC.rgb * 0.35 + around(n)) * alpha + rl; glow = base * uMat.y * tn.b; c += glow; cover = sat(alpha + dot(rl, vec3(0.3)) * 0.3);
  oGlow = vec4(film(glow * 0.6) * cover, cover); oCol = vec4(film(c), 1.0) * cover; return;
#endif
  float w = metal > 0.5 ? 0.0 : uMat.x * 0.28; float df = sat((nl + w) / (1.0 + w)); c = dc * (K * df * mix(1.0, sh, step(0.0, gl + w)) + am * occ) + K * F * s * sat(nl) * sh * 1.05;
  c += street(rf, r) * (f0 * ab.x + ab.y) * so * mix(0.55, 1.0, metal) + uKeyC.rgb * f0 * ggx(sat(dot(n, vec3(uRimA.w, uRimAC.w, uRimB.w))), max(a, 0.07)) * uSkin.w * so; // the lamp beside the viewer: a broad satin gleam on leather, plate and wet cloth
  if (uMat.x > 0.0) { float fz = pow(1.0 - nv, 3.0) * (1.0 - metal); vec3 sc = mix(vec3(dot(dc, vec3(0.33))), dc, 0.7) + 0.02; c += sc * fz * uMat.x * (K * sat(nl * 0.6 + 0.4) * mix(0.4, 1.0, sh) * 0.7 + am) * ao; } // the soft down of cloth
  float leg = 1.0 - smoothstep(45.0, 100.0, vP.y); // dark legs on a dark street are held by their edge
  c += rims(normalize(mix(n, G, 0.55)), V, ao, uMat.x * 0.6 + leg * 0.35 - 0.7) * smoothstep(0.36, 0.8, vAO) * (mix(dc, base, metal) * 1.1 + mix(0.045 + 0.03 * leg, 0.16, metal)) * (1.25 - 0.5 * r) * (1.0 - 0.5 * wh) * (1.0 + 0.35 * leg); glow = base * uMat.y * tn.b; c = c * (1.0 - 0.6 * tn.b) + glow;
#endif
#endif
  oGlow = vec4(film(glow * 0.6), cover); oCol = vec4(film(c * (0.48 + 0.52 * smoothstep(-6.0, 104.0, vP.y))), 1.0); // the lamps hang high: darker towards the street, as in photo.js
}`;
const VQ = `#version 300 es
precision highp float; uniform vec4 uR; out vec2 vU; void main(){ vec2 q = vec2(gl_VertexID & 1, gl_VertexID >> 1); vU = q * uR.xy + uR.zw; gl_Position = vec4(q * 2.0 - 1.0, 0.0, 1.0); }`;
const FQ_BLUR = `#version 300 es
precision highp float; in vec2 vU; out vec4 o; uniform sampler2D uT; uniform vec4 uD; // step, lower and upper end of what may be read
vec3 t(float k){ return texture(uT, clamp(vU + uD.xy * k, vec2(0.0), uD.zw)).rgb; }
void main(){ vec3 c = t(0.0) * 0.146; for (int i = 1; i < 6; i++) { float x = float(i) * 0.62; c += (t(x) + t(-x)) * 0.146 * exp(-x * x * 0.36); } o = vec4(c, 1.0); }`;
const FQ_END = `#version 300 es
precision highp float; in vec2 vU; out vec4 o; uniform sampler2D uT, uG; uniform vec4 uD, uR; // one pixel, glow, edge
vec4 at(vec2 u){ vec2 e = uD.xy * 0.5; return texture(uT, clamp(u, uR.zw + e, uR.zw + uR.xy - e)); } // never past the part that was painted
void main(){ vec4 c = texture(uT, vU); if (uD.w > 0.0) { float a = max(max(at(vU + vec2(uD.x, 0.0)).a, at(vU - vec2(uD.x, 0.0)).a), max(at(vU + vec2(0.0, uD.y)).a, at(vU - vec2(0.0, uD.y)).a)); a = max(a - c.a, 0.0) * uD.w * (1.0 - c.a); c = vec4(c.rgb + vec3(0.02, 0.015, 0.03) * a, c.a + a); }
  if (uD.z > 0.0) { vec3 g = texture(uG, vU).rgb * uD.z; c.rgb = c.rgb + g * (1.0 - c.rgb); c.a = max(c.a, max(c.r, max(c.g, c.b))); } o = c; }`;

// ---------------------------------------------------------------- the one context
let X = null; const KIND = ['STD', 'SKIN', 'HAIR', 'EYE', 'STD', 'STD', 'GLASS', 'LASH']; // which program a material uses
const U = ['uC', 'uN', 'uM', 'uSh', 'uTint', 'uTip', 'uPaint', 'uMat', 'uFrom', 'uTo', 'uIris', 'uIris2', 'uTex', 'uT', 'uG', 'uD', 'uR'];
export function gpu() {
  if (X) return X.dead ? null : X; const c = document.createElement('canvas'); let gl = null; try { gl = c.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false, powerPreference: 'high-performance' }); } catch (e) { gl = null; } if (!gl) { X = { dead: true }; return null; }
  X = { c, gl, lost: false }; c.addEventListener('webglcontextlost', (e) => { e.preventDefault(); X.lost = true; }); c.addEventListener('webglcontextrestored', () => { const had = [...X.pics.keys()]; start(); X.lost = false; had.forEach(again); }); start(); return X;
}
function start() {
  const gl = X.gl; X.meshes = new Map(); X.pics = new Map(); X.t = null; X.hair = null; X.wait = new Set(); X.P = {}; X.age = 0;
  const make = (vs, fs) => { const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) { const q = gl.createShader(t); gl.shaderSource(q, s); gl.compileShader(q); gl.attachShader(p, q); p[t] = q; } gl.linkProgram(p); return p; }; const def = (s, d) => s.replace('#version 300 es\n', `#version 300 es\n${d.split(' ').filter(Boolean).map((q) => `#define ${q} 1\n`).join('')}`);
  for (const k of ['STD', 'SKIN', 'HAIR', 'EYE', 'GLASS', 'LASH']) X.P[k] = make(VS, def(FS, k)); X.P.shadow = make(def(VS, 'SHADOW'), FS_SHADOW); X.P.cut = make(def(VS, 'SHADOW'), def(FS_SHADOW, 'CUT')); X.P.blur = make(VQ, FQ_BLUR); X.P.end = make(VQ, FQ_END);
  X.ubB = gl.createBuffer(); X.ubF = gl.createBuffer(); gl.bindBuffer(gl.UNIFORM_BUFFER, X.ubB); gl.bufferData(gl.UNIFORM_BUFFER, (NBONE + 1) * 48, gl.DYNAMIC_DRAW); gl.bindBuffer(gl.UNIFORM_BUFFER, X.ubF); gl.bufferData(gl.UNIFORM_BUFFER, 20 * 16, gl.DYNAMIC_DRAW); X.bones = new Float32Array((NBONE + 1) * 12); X.bones[NBONE * 12] = X.bones[NBONE * 12 + 5] = X.bones[NBONE * 12 + 10] = 1; X.frame = new Float32Array(80);
  X.sh = gl.createTexture(); X.shN = 0; X.shF = gl.createFramebuffer(); X.none = gl.createVertexArray(); X.white = pixel([255, 255, 255, 255]); X.aniso = gl.getExtension('EXT_texture_filter_anisotropic'); X.anisoN = X.aniso ? Math.min(8, gl.getParameter(X.aniso.MAX_TEXTURE_MAX_ANISOTROPY_EXT)) : 0; X.maxS = Math.min(4, gl.getParameter(gl.MAX_SAMPLES)); X.maxT = gl.getParameter(gl.MAX_RENDERBUFFER_SIZE); X.dyn = []; X.dynI = 0; X.ready = false;
}
// waits, without holding anything up, until the programs are built (the browser compiles them at the side when it can)
export async function warm() { if (!gpu()) return; const e = X.gl.getExtension('KHR_parallel_shader_compile'), t0 = performance.now(); if (e) while (performance.now() - t0 < 6000 && !X.lost && Object.values(X.P).some((p) => !X.gl.getProgramParameter(p, e.COMPLETION_STATUS_KHR))) await new Promise((ok) => setTimeout(ok, 30)); if (!X.lost) settle(); }
function settle() { // the programs were all sent to the compiler at once; ask for the results only when the first figure is painted
  if (X.ready) return; const gl = X.gl; for (const k in X.P) { const p = X.P[k]; if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost()) console.warn('kumite shader', k, gl.getProgramInfoLog(p), gl.getShaderInfoLog(p[gl.VERTEX_SHADER]), gl.getShaderInfoLog(p[gl.FRAGMENT_SHADER])); p.u = {}; for (const n of U) p.u[n] = gl.getUniformLocation(p, n); for (const [n, i] of [['Bones', 0], ['Frame', 1]]) { const q = gl.getUniformBlockIndex(p, n); if (q !== gl.INVALID_INDEX) gl.uniformBlockBinding(p, q, i); } gl.useProgram(p); for (const [n, i] of [['uC', 0], ['uN', 1], ['uM', 2], ['uSh', 3], ['uTex', 0], ['uT', 0], ['uG', 1]]) if (p.u[n]) gl.uniform1i(p.u[n], i); } X.ready = true;
}
function pixel(rgba, srgb) { const gl = X.gl, t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, srgb ? gl.SRGB8_ALPHA8 : gl.RGBA8, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(rgba)); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); return t; }
function layout(gl, vb, ib) { const va = gl.createVertexArray(); gl.bindVertexArray(va); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); for (let i = 0; i < 6; i++) gl.enableVertexAttribArray(i); gl.vertexAttribPointer(0, 3, gl.SHORT, false, STRIDE, 0); gl.vertexAttribPointer(1, 3, gl.BYTE, true, STRIDE, 8); gl.vertexAttribPointer(2, 2, gl.UNSIGNED_SHORT, true, STRIDE, 12); gl.vertexAttribIPointer(3, 4, gl.UNSIGNED_BYTE, STRIDE, 16); gl.vertexAttribPointer(4, 4, gl.UNSIGNED_BYTE, true, STRIDE, 20); gl.vertexAttribPointer(5, 4, gl.UNSIGNED_BYTE, true, STRIDE, 24); gl.bindVertexArray(null); return va; }

// ---------------------------------------------------------------- figure files
async function unzip(buf) { if (typeof DecompressionStream !== 'undefined') { try { return new Uint8Array(await new Response(new Blob([buf]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer()); } catch (e) { /* the plain way below */ } } return inflate(new Uint8Array(buf), 1 << 24); }
const ORDER = [0, 4, 5, 1, 3, 2, 7, 6]; // solid things first, then what lets light through its gaps, glass last
export async function openFig(buf) {
  const u8 = await unzip(buf), dv = new DataView(u8.buffer, u8.byteOffset, u8.byteLength); if (dv.getUint32(0, true) !== 0x3447464b) throw new Error('not a figure'); const len = dv.getUint32(4, true), J = JSON.parse(new TextDecoder().decode(u8.subarray(8, 8 + len))); let o = 8 + len;
  const verts = u8.slice(o, o + J.n * STRIDE); o += J.n * STRIDE; const raw = u8.slice(o, o + J.t * (J.i32 ? 4 : 2)); o += (raw.length + 3) & ~3; const src = J.i32 ? new Uint32Array(raw.buffer) : new Uint16Array(raw.buffer); const at = o, md = J.morphs || []; const D = { J, id: J.id, H: J.H, n: J.n, verts, eyes: J.eyes || [], rects: J.rects || {}, lists: [], hands: { R: {}, L: {} } };
  // the triangles are laid out again so that everything of one material is one call
  const key = (p) => `${ORDER.indexOf(p.mat)}${p.tex || 'b'}${p.two ? 1 : 0}`, G = new Map(); const idx = new (J.i32 ? Uint32Array : Uint16Array)(J.t); let t = 0; const put = (p) => { idx.set(src.subarray(p.at, p.at + p.n), t); t += p.n; };
  const loose = J.parts.filter((p) => !p.hand), hands = J.parts.filter((p) => p.hand); for (const p of [...loose].sort((a, b) => (key(a) < key(b) ? -1 : key(a) > key(b) ? 1 : 0))) { const k = key(p); let g = G.get(k); if (!g) G.set(k, (g = { mat: p.mat, tex: p.tex || 'b', two: !!p.two, at: t, n: 0 })); g.n += p.n; put(p); } D.lists = [...G.values()]; for (const p of hands) { const g = { mat: p.mat, tex: p.tex || 'b', two: !!p.two, at: t, n: p.n }; put(p); (D.hands[p.side || 'R'][p.hand] = D.hands[p.side || 'R'][p.hand] || []).push(g); }
  D.idx = idx; D.solid = D.lists.filter((g) => ORDER.indexOf(g.mat) < 5).reduce((a, g) => a + g.n, 0); // the shadow is thrown by one call
  const i16 = new Int16Array(verts.buffer), u16 = new Uint16Array(verts.buffer), i8 = new Int8Array(verts.buffer);
  // hair needs to know which way its strands run: along v, kept in the three spare bytes
  { const T = new Float32Array(J.n * 3), used = new Uint8Array(J.n); for (const g of [...D.lists]) if (g.mat === MATS.hair || g.mat === MATS.lash) for (let q = g.at; q < g.at + g.n; q += 3) { const a = idx[q], b = idx[q + 1], c = idx[q + 2], uv = (v, k) => u16[v * 14 + 6 + k] / 65535, P = (v, k) => i16[v * 14 + k]; const du1 = uv(b, 0) - uv(a, 0), dv1 = uv(b, 1) - uv(a, 1), du2 = uv(c, 0) - uv(a, 0), dv2 = uv(c, 1) - uv(a, 1), det = du1 * dv2 - du2 * dv1; if (Math.abs(det) < 1e-12) continue; let x = [0, 0, 0]; for (let k = 0; k < 3; k++) x[k] = (-(P(b, k) - P(a, k)) * du2 + (P(c, k) - P(a, k)) * du1) / det; const l = Math.hypot(...x) || 1; for (const v of [a, b, c]) { used[v] = 1; for (let k = 0; k < 3; k++) T[v * 3 + k] += x[k] / l; } } for (let v = 0; v < J.n; v++) if (used[v]) { const l = Math.hypot(T[v * 3], T[v * 3 + 1], T[v * 3 + 2]) || 1; for (let k = 0; k < 3; k++) verts[v * STRIDE + 25 + k] = Math.round((T[v * 3 + k] / l) * 127.5 + 127.5); } }
  // expressions: which points move and by how much, gathered so that one pass over them makes a face
  const recs = md.reduce((a, m) => a + m.n, 0); if (recs) { const slot = new Int32Array(J.n).fill(-1), ids = []; const M = []; const rd = new DataView(u8.buffer, u8.byteOffset + at, recs * 12);
    for (const m of md) { const k = MORPHS.indexOf(m.name); if (k < 0) continue; const v = new Uint32Array(m.n), d = new Float32Array(m.n * 6); let given = false; for (let i = 0; i < m.n; i++) { const q = (m.at + i) * 12; v[i] = rd.getUint32(q, true); if (slot[v[i]] < 0) { slot[v[i]] = ids.length; ids.push(v[i]); } for (let e = 0; e < 3; e++) d[i * 6 + e] = rd.getInt16(q + 4 + e * 2, true) / 4; d[i * 6 + 3] = rd.getInt8(q + 10); d[i * 6 + 4] = rd.getInt8(q + 11); if (d[i * 6 + 3] || d[i * 6 + 4]) given = true; } M.push({ k, v, d, given }); }
    // normals of the moved face are worked out here when the file does not bring them
    const face = []; for (let q = 0; q < idx.length; q += 3) if (slot[idx[q]] >= 0 || slot[idx[q + 1]] >= 0 || slot[idx[q + 2]] >= 0) face.push(q); const weld = new Map(), wid = new Int32Array(J.n).fill(-1); for (const q of face) for (let e = 0; e < 3; e++) { const v = idx[q + e]; if (wid[v] >= 0) continue; const s = `${i16[v * 14]},${i16[v * 14 + 1]},${i16[v * 14 + 2]}`; let w = weld.get(s); if (w === undefined) weld.set(s, (w = weld.size)); wid[v] = w; }
    const nor = (mv) => { const N = new Float32Array(weld.size * 3), p = [0, 0, 0].map(() => [0, 0, 0]); for (const q of face) { for (let e = 0; e < 3; e++) { const v = idx[q + e], s = mv && slot[v] >= 0 ? slot[v] * 3 : -1; for (let k = 0; k < 3; k++) p[e][k] = i16[v * 14 + k] + (s >= 0 ? mv[s + k] : 0); } const [a, b, c] = p, x1 = b[0] - a[0], y1 = b[1] - a[1], z1 = b[2] - a[2], x2 = c[0] - a[0], y2 = c[1] - a[1], z2 = c[2] - a[2], n = [y1 * z2 - z1 * y2, z1 * x2 - x1 * z2, x1 * y2 - y1 * x2]; for (let e = 0; e < 3; e++) { const w = wid[idx[q + e]] * 3; N[w] += n[0]; N[w + 1] += n[1]; N[w + 2] += n[2]; } } for (let i = 0; i < N.length; i += 3) { const l = Math.hypot(N[i], N[i + 1], N[i + 2]) || 1; N[i] /= l; N[i + 1] /= l; N[i + 2] /= l; } return N; };
    if (M.some((m) => !m.given)) { const N0 = nor(null); for (const m of M) if (!m.given) { const mv = new Float32Array(ids.length * 3); for (let i = 0; i < m.v.length; i++) { const s = slot[m.v[i]] * 3; mv[s] = m.d[i * 6]; mv[s + 1] = m.d[i * 6 + 1]; mv[s + 2] = m.d[i * 6 + 2]; } const N1 = nor(mv); for (let i = 0; i < m.v.length; i++) { const w = wid[m.v[i]] * 3; if (w >= 0) for (let e = 0; e < 3; e++) m.d[i * 6 + 3 + e] = (N1[w + e] - N0[w + e]) * 127; } } }
    for (const m of M) { m.s = new Uint32Array(m.v.length); for (let i = 0; i < m.v.length; i++) m.s[i] = slot[m.v[i]]; } const lo = ids.reduce((a, v) => Math.min(a, v), J.n), hi = ids.reduce((a, v) => Math.max(a, v), 0) + 1; D.face = { M, ids: Uint32Array.from(ids), acc: new Float32Array(ids.length * 6), lo, hi, buf: verts.slice(lo * STRIDE, hi * STRIDE) }; D.face.i16 = new Int16Array(D.face.buf.buffer); D.face.i8 = new Int8Array(D.face.buf.buffer); void i8; }
  return D;
}
// a mesh on the card. Every place that draws a fighter has a copy of its own (two at most of each are kept), since each wears another expression
function meshOf(D, owner) {
  const gl = X.gl; let L = X.meshes.get(D.id); if (!L) { L = { ib: gl.createBuffer(), copies: [], D }; gl.bindVertexArray(null); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, L.ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, D.idx, gl.STATIC_DRAW); X.meshes.set(D.id, L); }
  let m = L.copies.find((q) => q.owner === owner); if (!m) { if (L.copies.length < (D.face ? 3 : 1)) { m = { vb: gl.createBuffer(), key: '' }; gl.bindBuffer(gl.ARRAY_BUFFER, m.vb); gl.bufferData(gl.ARRAY_BUFFER, D.verts, D.face ? gl.DYNAMIC_DRAW : gl.STATIC_DRAW); m.va = layout(gl, m.vb, L.ib); m.w = new Float32Array(8); L.copies.push(m); } else { m = L.copies[0]; for (const q of L.copies) if (q.age < m.age) m = q; } m.owner = owner; } m.age = ++X.age; return m;
}
function setFace(D, m, W) { // W: eight numbers in the order of MORPHS
  const F = D.face; if (!F || !W) return; let same = true; for (let i = 0; i < 8; i++) if (Math.abs(W[i] - m.w[i]) > 0.004) same = false; if (same) return; m.w.set(W); const A = F.acc; A.fill(0);
  for (const q of F.M) { const w = W[q.k]; if (Math.abs(w) < 0.004) continue; const { s, d } = q; for (let i = 0, n = s.length; i < n; i++) { const a = s[i] * 6, b = i * 6; A[a] += d[b] * w; A[a + 1] += d[b + 1] * w; A[a + 2] += d[b + 2] * w; A[a + 3] += d[b + 3] * w; A[a + 4] += d[b + 4] * w; A[a + 5] += d[b + 5] * w; } }
  const src16 = D.v16 || (D.v16 = new Int16Array(D.verts.buffer)), src8 = D.v8 || (D.v8 = new Int8Array(D.verts.buffer)); for (let j = 0, n = F.ids.length; j < n; j++) { const v = F.ids[j], o = v * 14, p = (v - F.lo) * 14, a = j * 6; F.i16[p] = src16[o] + A[a]; F.i16[p + 1] = src16[o + 1] + A[a + 1]; F.i16[p + 2] = src16[o + 2] + A[a + 2]; const e = v * STRIDE + 8, f = (v - F.lo) * STRIDE + 8; const x = src8[e] + A[a + 3], y = src8[e + 1] + A[a + 4], z = src8[e + 2] + A[a + 5], l = 127 / (Math.sqrt(x * x + y * y + z * z) || 1); F.i8[f] = x * l; F.i8[f + 1] = y * l; F.i8[f + 2] = z * l; }
  const gl = X.gl; gl.bindBuffer(gl.ARRAY_BUFFER, m.vb); gl.bufferSubData(gl.ARRAY_BUFFER, F.lo * STRIDE, F.buf);
}

// ---------------------------------------------------------------- pictures. The small ones come first and are kept; the large ones follow for whoever fights or stands close, and only a few sets stay
const FULL = 3; const sets = new Map();
async function picture(url) { const r = await fetch(url); if (!r.ok) throw new Error(r.status); const b = await r.blob(); if (typeof createImageBitmap === 'function') { try { return await createImageBitmap(b, { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }); } catch (e) { /* an older browser: below */ } } const im = new Image(), u = URL.createObjectURL(b); try { await new Promise((ok, no) => { im.onload = ok; im.onerror = no; im.src = u; }); } finally { setTimeout(() => URL.revokeObjectURL(u), 5000); } return im; }
const NAMES = ['c', 'n', 'm', 'h-c', 'h-n', 'h-m'];
export async function loadPics(id) { // the first set to arrive; without small copies the large ones serve. Each picture goes to the card as soon as there is a quiet moment, and is let go
  let S = sets.get(id); if (S && S.first) return S.first; S = { id, only: false, first: null }; sets.set(id, S);
  S.first = (async () => { if (!gpu()) throw new Error('no gpu'); let sfx = '-s', c0; try { c0 = await picture(`${ROOT}${id}-c-s.webp${VER}`); } catch (e) { sfx = ''; S.only = true; c0 = await picture(`${ROOT}${id}-c.webp${VER}`); } const rest = await Promise.all(NAMES.slice(1).map((n) => picture(`${ROOT}${id}-${n}${sfx}.webp${VER}`).catch((e) => { if (!sfx) throw e; return picture(`${ROOT}${id}-${n}.webp${VER}`); }))); const X0 = X.P, T = []; for (const b of [c0, ...rest]) { await new Promise((ok) => later(ok)); if (X.lost || X.P !== X0) throw new Error('card lost'); T.push(upload(b, T.length % 3 === 0)); if (b.close) b.close(); } X.pics.set(id, { small: T, full: null, busy: false, age: 0 }); S.done = true; return S; })(); S.first.catch(() => { if (sets.get(id) === S) sets.delete(id); }); return S.first;
}
// a strand narrower than a pixel fades away in the smaller sizes of a picture: each of the eight strips, root to tip, gets back size by size the cover it has at full size. Once, on a quarter of the points
let hairM = null; export function thick(img) {
  let w = (img.width || img.naturalWidth) >> 1, h = (img.height || img.naturalHeight) >> 1; const out = []; if (w < 8 || w !== h || w & (w - 1)) return out; const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(img, 0, 0, w, h); let d = g.getImageData(0, 0, w, h).data; const H = new Uint32Array(256);
  for (; ; ) { const o = new Uint8Array(d), q = w >> 3, m = Math.min(8, h >> 2), r = m && h / m, K = new Float32Array(10); if (q && m) for (let s = 0; s < 8; s++) {
      for (let j = 0; j < m; j++) { H.fill(0); let sum = 0, n = 0, t = 255; for (let y = j * r; y < (j + 1) * r; y++) for (let i = (y * w + s * q) * 4 + 3, e = i + q * 4; i < e; i += 4) { H[d[i]]++; sum += d[i]; } const want = sum / 255; while (t > 1 && (n += H[t]) < want) t--; K[j + 1] = Math.max(1, Math.min(3, 127 / t)); } K[0] = K[1]; K[m + 1] = K[m];
      for (let y = 0; y < h; y++) { const f = (y + 0.5) / r + 0.5, j = f | 0, k = K[j] + (K[j + 1] - K[j]) * (f - j); if (k > 1.001) for (let i = (y * w + s * q) * 4 + 3, e = i + q * 4; i < e; i += 4) o[i] = Math.min(255, d[i] * k); } }
    out.push([w, h, o]); if (w === 1) return out; const W = w >> 1, N = new Uint8ClampedArray(W * W * 4); for (let y = 0; y < W; y++) for (let x = 0; x < W; x++) { const a = (y * 2 * w + x * 2) * 4, b = a + 4, e = a + w * 4, f = e + 4, i = (y * W + x) * 4, A = d[a + 3], B = d[b + 3], C = d[e + 3], D = d[f + 3], S = A + B + C + D, z = S || 1; for (let j = 0; j < 3; j++) N[i + j] = (d[a + j] * A + d[b + j] * B + d[e + j] * C + d[f + j] * D) / z; N[i + 3] = S / 4; } d = N; w = h = W; }
}
let hairP = null, hairB = null; export const loadHair = () => hairP || (hairP = picture(`${ROOT}hair.webp${VER}`).then((b) => { hairM = thick(b); return (hairB = b); }).catch((e) => { hairP = null; throw e; }));
function upload(img, srgb) { const gl = X.gl, t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); const w = img.width || img.naturalWidth, h = img.height || img.naturalHeight; gl.texStorage2D(gl.TEXTURE_2D, Math.floor(Math.log2(Math.max(w, h))) + 1, srgb ? gl.SRGB8_ALPHA8 : gl.RGBA8, w, h); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, gl.RGBA, gl.UNSIGNED_BYTE, img); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); if (X.anisoN > 1) gl.texParameterf(gl.TEXTURE_2D, X.aniso.TEXTURE_MAX_ANISOTROPY_EXT, isPhone() ? 2 : X.anisoN); return t; }
const later = (f) => (typeof requestIdleCallback === 'function' ? requestIdleCallback(f, { timeout: 400 }) : setTimeout(f, 30));
let onFull = null; export const whenSharper = (f) => { onFull = f; };
function again(id) { // the card was lost and came back: one new fetch for each figure, and one more some seconds later should that fail
  if (X.wait.has(id)) return; X.wait.add(id); sets.delete(id); const W = X.wait; loadPics(id).then(() => { W.delete(id); if (onFull) onFull(id); }, () => setTimeout(() => { W.delete(id); }, 4000));
}
function picsOf(id, near) { // six textures, the best there are now; asking for a near one sends for the large set
  const S = sets.get(id), P = X.pics.get(id); if (!P) { if (!S || S.done) again(id); return null; } P.age = ++X.age;
  if (near && !P.full && !P.busy && S && !S.only && !isPhone()) { P.busy = true; const ctx = X.gl; (async () => { const T = []; for (let i = 0; i < 6; i++) { const b = await picture(`${ROOT}${id}-${NAMES[i]}.webp${VER}`); await new Promise((ok) => later(ok)); if (X.lost || X.pics.get(id) !== P) return; T.push(upload(b, i % 3 === 0)); if (b.close) b.close(); } const full = [...X.pics.values()].filter((q) => q.full).sort((a, b) => a.age - b.age); while (full.length >= FULL) { const q = full.shift(); for (const t of q.full) ctx.deleteTexture(t); q.full = null; } P.full = T; P.busy = false; if (onFull) onFull(id); })().catch(() => { setTimeout(() => { P.busy = false; }, 8000); }); }
  return P.full || P.small;
}

// ---------------------------------------------------------------- loose things (cloth.js) are written here for each drawing: no garbage, the same vertex as in the file
export function makeLoose(nv = 9000, nt = 48000) {
  const buf = new ArrayBuffer(nv * STRIDE), i16 = new Int16Array(buf), u16 = new Uint16Array(buf), i8 = new Int8Array(buf), u8 = new Uint8Array(buf), ib = new Uint16Array(nt); const S = { u8, ib, n: 0, t: 0, g: Array.from({ length: 16 }, () => ({ mat: 0, tex: 'b', two: false, at: 0, n: 0, paint: null, tail: 0, tint: null })), m: 0 };
  for (let v = 0; v < nv; v++) { u8[v * STRIDE + 16] = FREE; u8[v * STRIDE + 20] = 255; }
  S.clear = () => { S.n = S.t = S.m = 0; };
  S.group = (mat, tex, two, paint = null, tail = 0, tint = null) => { const g = S.g[S.m++]; g.mat = mat; g.tex = tex; g.two = two; g.paint = paint; g.tail = tail; g.tint = tint; g.at = S.t; g.n = 0; return g; };
  S.pt = (x, y, z, nx, ny, nz, u, v, ao, tx, ty, tz) => { if (S.n >= nv) return S.n - 1; const k = S.n, o = k * 14, b = k * STRIDE; i16[o] = x * 128; i16[o + 1] = y * 128; i16[o + 2] = z * 128; const l = 127 / (Math.sqrt(nx * nx + ny * ny + nz * nz) || 1); i8[b + 8] = nx * l; i8[b + 9] = ny * l; i8[b + 10] = nz * l; u16[o + 6] = u * 65535; u16[o + 7] = v * 65535; u8[b + 24] = ao * 255; u8[b + 25] = tx * 127.5 + 127.5; u8[b + 26] = ty * 127.5 + 127.5; u8[b + 27] = tz * 127.5 + 127.5; return S.n++; };
  S.tri = (a, b, c) => { if (S.t + 3 > nt) return; ib[S.t] = a; ib[S.t + 1] = b; ib[S.t + 2] = c; S.t += 3; S.g[S.m - 1].n += 3; };
  return S;
}

// ---------------------------------------------------------------- painting
function targets(w, h, lowFx) {
  const gl = X.gl; let t = X.t; const want = lowFx ? Math.min(2, X.maxS) : X.maxS; if (t && t.w >= w && t.h >= h && t.s === want && !(t.w * t.h > 3e6 && w * h * 3 < t.w * t.h && ++t.idle > 300)) { if (w * h * 3 > t.w * t.h) t.idle = 0; return t; }
  const W = Math.min(X.maxT, Math.max(w, t && t.idle <= 300 ? t.w : 0)), H = Math.min(X.maxT, Math.max(h, t && t.idle <= 300 ? t.h : 0)); if (t) { for (const q of [t.c, t.g, t.b1, t.b2]) gl.deleteTexture(q); for (const q of [t.rc, t.rg, t.rd]) gl.deleteRenderbuffer(q); for (const q of [t.f, t.fc, t.fg, t.f1, t.f2]) gl.deleteFramebuffer(q); }
  const s = W * H > 6e6 ? Math.min(2, want) : want; const rb = (f) => { const r = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, r); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, s, f, W, H); return r; }; const tx = (a, b) => { const q = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, q); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, a, b); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); return q; }; const fb = (q) => { const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, q, 0); return f; };
  t = X.t = { w: W, h: H, s: want, idle: 0, rc: rb(gl.RGBA8), rg: rb(gl.RGBA8), rd: rb(gl.DEPTH_COMPONENT24), c: tx(W, H), g: tx(W, H), bw: (W + 3) >> 2, bh: (H + 3) >> 2 }; t.b1 = tx(t.bw, t.bh); t.b2 = tx(t.bw, t.bh); t.fc = fb(t.c); t.fg = fb(t.g); t.f1 = fb(t.b1); t.f2 = fb(t.b2); t.f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, t.f); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, t.rg); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT1, gl.RENDERBUFFER, t.rc); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, t.rd); gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1]); return t;
}
function shadowMap(n) { const gl = X.gl; if (X.shN === n) return; if (X.shN) { gl.deleteTexture(X.sh); X.sh = gl.createTexture(); } X.shN = n; gl.bindTexture(gl.TEXTURE_2D, X.sh); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, n, n); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE], [gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL]]) gl.texParameteri(gl.TEXTURE_2D, k, v); gl.bindFramebuffer(gl.FRAMEBUFFER, X.shF); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, X.sh, 0); gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE); }
function looseMesh(S) { const gl = X.gl; if (!X.dyn.length) for (let i = 0; i < 4; i++) { const vb = gl.createBuffer(), ib = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, S.u8.byteLength, gl.DYNAMIC_DRAW); gl.bindVertexArray(null); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, S.ib.byteLength, gl.DYNAMIC_DRAW); X.dyn.push({ vb, ib, va: layout(gl, vb, ib) }); } const d = X.dyn[(X.dynI = (X.dynI + 1) & 3)]; gl.bindVertexArray(null); gl.bindBuffer(gl.ARRAY_BUFFER, d.vb); gl.bufferSubData(gl.ARRAY_BUFFER, 0, S.u8, 0, S.n * STRIDE); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, d.ib); gl.bufferSubData(gl.ELEMENT_ARRAY_BUFFER, 0, S.ib, 0, S.t); return d; }
const lin = (v) => (v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4)); const HEX = new Map(); export const hex = (h) => { let v = HEX.get(h); if (!v) { const n = parseInt(h.slice(1), 16); HEX.set(h, (v = [lin(((n >> 16) & 255) / 255), lin(((n >> 8) & 255) / 255), lin((n & 255) / 255)])); } return v; };
const Lk = new Float32Array(3), Sx = new Float32Array(3), Sy = new Float32Array(3), ONE = [1, 1, 1], BLK = [0, 0, 0, 0], TIP = new Float32Array(4), TINT = new Float32Array(4), MAT = new Float32Array(4), PAINT = new Float32Array(4);

// o: { D (figure), w, h, k (pixels a unit), ox, oy (root, pixels from the left and top), bones, hands [L, R], loose, look (looks4.js), face (8 weights), owner, gaze [yaw, pitch],
//      key, rim, rim2, rimDir, amb, lit, bounce, tone, edge, low, box [x0, y0, x1, y1] (what the body covers, units) }
export function paint(o) {
  if (!gpu() || X.lost || X.gl.isContextLost()) return null; const { gl, c, frame: F } = X; settle(); const D = o.D, k = o.k, L = o.look, low = !!o.low, ph = isPhone(); const w = Math.ceil(o.w), h = Math.ceil(o.h); if (w < 1 || h < 1) return null; const P = D.photo ? photoReady(D) : picsOf(D.id, k > 1.6 && !low); if (!P) return null;
  if (hairB && !X.hair) { X.hair = upload(hairB, false); if (hairM) hairM.forEach(([a, b, d], i) => gl.texSubImage2D(gl.TEXTURE_2D, i + 1, 0, 0, a, b, gl.RGBA, gl.UNSIGNED_BYTE, d)); } const hair = X.hair || X.white; if (c.width < w || c.height < h) { c.width = Math.max(c.width, w); c.height = Math.max(c.height, h); } const t = targets(w, h, low), msaa = t.s > 1; if (c.width > t.w || c.height > t.h) { c.width = t.w; c.height = t.h; }
  // only the part of the stamp the body covers is worked on
  const b = o.box; const wx0 = Math.max(b[0], -o.ox / k), wx1 = Math.min(b[2], (w - o.ox) / k), wy0 = Math.max(b[1], (o.oy - h) / k), wy1 = Math.min(b[3], o.oy / k); const px0 = Math.max(0, Math.floor(o.ox + wx0 * k) - 2) & ~3, px1 = Math.min(w, Math.ceil(o.ox + wx1 * k) + 2), py0 = Math.max(0, Math.floor(h - o.oy + wy0 * k) - 2) & ~3, py1 = Math.min(h, Math.ceil(h - o.oy + wy1 * k) + 2); const pw = px1 - px0, qh = py1 - py0;
  const wipe = () => { gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.enable(gl.SCISSOR_TEST); gl.scissor(0, c.height - h, w, h); gl.clear(gl.COLOR_BUFFER_BIT); }; gl.clearColor(0, 0, 0, 0); if (pw < 1 || qh < 1) { wipe(); return c; }
  X.bones.set(o.bones); gl.bindBuffer(gl.UNIFORM_BUFFER, X.ubB); gl.bufferSubData(gl.UNIFORM_BUFFER, 0, X.bones);
  // light: the lamp hangs in front of whoever is drawn, well to the side, so that nose, cheek and jaw have a lit and a shaded side; the place says how far round and how high
  { const K = o.key || ONE, az = 0.72 + 0.34 * Math.min(1, Math.abs(K[0])), el = 0.36 + 0.26 * K[1], x = Math.sin(az), y = Math.tan(el), z = Math.cos(az), l = Math.hypot(x, y, z); Lk[0] = x / l; Lk[1] = y / l; Lk[2] = z / l; const m = Math.hypot(Lk[2], Lk[0]) || 1; Sx[0] = Lk[2] / m; Sx[1] = 0; Sx[2] = -Lk[0] / m; Sy[0] = Lk[1] * Sx[2]; Sy[1] = Lk[2] * Sx[0] - Lk[0] * Sx[2]; Sy[2] = -Lk[1] * Sx[0]; }
  const fx = Lk[0] * 0.55, fl = Math.hypot(fx, 0.59, 1), hx = fx / fl, hy = 0.59 / fl + 0.168, hz = 1 / fl + 0.986, hm = Math.hypot(hx, hy, hz); // the second lamp, beside the viewer, and the middle between it and the eye
  const lit = o.lit || ONE, amb = o.amb || ONE, bo = o.bounce || BLK, rc = hex(o.rim || '#ffb35c'), r2 = hex(o.rim2 || L.rim2 || '#6fd8ff'), rd = o.rimDir || [-0.8, 0.6], side = rd[0] < 0 ? -1 : 1; const set = (i, x, y, z, a) => { F[i * 4] = x; F[i * 4 + 1] = y; F[i * 4 + 2] = z; F[i * 4 + 3] = a; };
  // the shadow map: a small figure needs fewer points and uses a corner of the same map
  const cx = (wx0 + wx1) / 2, cy = (wy0 + wy1) / 2, R = Math.max((wx1 - wx0) / 2, (wy1 - wy0) / 2) + 12, full = ph ? 768 : 1024, sn = k < 2.6 ? full * 0.75 : full, q = 1 / R; const mx = cx * Sx[0] + cy * Sx[1], my = cx * Sy[0] + cy * Sy[1], mz = cx * Lk[0] + cy * Lk[1];
  set(0, (2 * k) / w, (2 * k) / h, (2 * o.ox) / w - 1, 1 - (2 * o.oy) / h); set(1, Lk[0], Lk[1], Lk[2], sn / full); const kp = 1.22; set(2, kp * 1.02 * lit[0], kp * 0.97 * lit[1], kp * 0.9 * lit[2], 0);
  set(3, Sx[0] * q, Sx[1] * q, Sx[2] * q, -mx * q); set(4, Sy[0] * q, Sy[1] * q, Sy[2] * q, -my * q); set(5, -Lk[0] / 220, -Lk[1] / 220, -Lk[2] / 220, mz / 220); set(6, low ? 0 : ph ? 1 : 2, 1 / full, (2.2 * R) / sn + 0.06, Math.max(0.9, Math.min(2.4, (0.34 * sn) / (2 * R)))); // about a third of a unit of softness, whatever the size
  { const y = 0.35 + 0.4 * Math.max(0, rd[1]), l = Math.hypot(1, y, 0.75); set(7, side / l, y / l, -0.75 / l, hx / hm); set(9, -side / Math.hypot(1, 0.4, 0.75), 0.4 / Math.hypot(1, 0.4, 0.75), -0.75 / Math.hypot(1, 0.4, 0.75), hz / hm); } const rk = o.rimK == null ? 1 : o.rimK; set(8, rc[0] * 7.5 * rk, rc[1] * 7.5 * rk, rc[2] * 7.5 * rk, hy / hm); set(10, r2[0] * 5 * rk, r2[1] * 5 * rk, r2[2] * 5 * rk, 0);
  set(11, 0.15 * amb[0], 0.17 * amb[1], 0.24 * amb[2], fx / fl); set(12, 0.055 * amb[0] + bo[0] * bo[3] * 0.3, 0.048 * amb[1] + bo[1] * bo[3] * 0.3, 0.072 * amb[2] + bo[2] * bo[3] * 0.3, 0.59 / fl); const mixW = (i) => rc[i] * 0.75 + [1, 0.52, 0.22][i] * 0.25; set(13, mixW(0) * 1.9, mixW(1) * 1.9, mixW(2) * 1.9, 1 / fl); set(14, r2[0] * 1.7, r2[1] * 1.7, r2[2] * 1.7, 0); set(15, low ? (msaa ? 0 : -1) : 1, k, side, L.expo || 1);
  { const E = D.eyes || NONE; for (let i = 0; i < 2; i++) { const e = E.find((v) => (v.c[0] < 0 ? 0 : 1) === i); if (e) set(16 + i, e.c[0], e.c[1], e.c[2], e.r); else set(16 + i, 0, 0, 0, 1); } } set(18, o.gaze ? o.gaze[0] : 0, o.gaze ? o.gaze[1] : 0, L.irisR || 0.495, L.skin[3]); set(19, L.skin[0], L.skin[1], L.skin[2], 0.05); gl.bindBuffer(gl.UNIFORM_BUFFER, X.ubF); gl.bufferSubData(gl.UNIFORM_BUFFER, 0, F); gl.bindBufferBase(gl.UNIFORM_BUFFER, 0, X.ubB); gl.bindBufferBase(gl.UNIFORM_BUFFER, 1, X.ubF);

  let draws = 0, tris = 0; if (D.photo) [draws, tris] = paintPhoto(KIT, o, { sn, full, low, msaa, px0, py0, pw, qh, w, h, t, near: k > 1.6 && !low }); else {
  const M = meshOf(D, o.owner); setFace(D, M, o.face); const S = o.loose && o.loose.t ? o.loose : null, dy = S ? looseMesh(S) : null; const IT = D.J.i32 ? gl.UNSIGNED_INT : gl.UNSIGNED_SHORT, IB = D.J.i32 ? 4 : 2; const hl = pick(D.hands.L, o.hands && o.hands[0]), hr = pick(D.hands.R, o.hands && o.hands[1]); const go = (g, own) => { gl.drawElements(gl.TRIANGLES, g.n, own ? IT : gl.UNSIGNED_SHORT, g.at * (own ? IB : 2)); draws++; tris += g.n / 3; };
  const run = (S, h) => { for (let i = 0; i < S.m; ) { const g = S.g[i]; if ((g.mat === 2) !== h || !g.n) { i++; continue; } SPAN.at = g.at; SPAN.n = 0; while (i < S.m && ((S.g[i].mat === 2) === h || !S.g[i].n)) SPAN.n += S.g[i++].n; go(SPAN, 0); } }; // neighbours in one call: a shadow has no colour
  gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.disable(gl.BLEND); gl.disable(gl.CULL_FACE);
  if (!low) { shadowMap(full); gl.bindFramebuffer(gl.FRAMEBUFFER, X.shF); gl.viewport(0, 0, sn, sn); gl.enable(gl.SCISSOR_TEST); gl.scissor(0, 0, sn, sn); gl.clear(gl.DEPTH_BUFFER_BIT); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1.2, 1.5); gl.useProgram(X.P.shadow); gl.bindVertexArray(M.va); if (D.solid) { gl.drawElements(gl.TRIANGLES, D.solid, IT, 0); draws++; tris += D.solid / 3; } for (const g of hl) if (g.mat !== 2) go(g, 1); for (const g of hr) if (g.mat !== 2) go(g, 1); if (S) { gl.bindVertexArray(dy.va); run(S, false); }
    gl.useProgram(X.P.cut); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, hair); gl.bindVertexArray(M.va); for (const g of D.lists) if (g.mat === 2) go(g, 1); if (S) { gl.bindVertexArray(dy.va); run(S, true); } gl.disable(gl.POLYGON_OFFSET_FILL); }
  gl.bindFramebuffer(gl.FRAMEBUFFER, t.f); gl.viewport(0, 0, w, h); gl.enable(gl.SCISSOR_TEST); gl.scissor(px0, py0, pw, qh); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, low ? null : X.sh);
  let prog = null, tex = '', a2c = false, cull = null; const use = (g, own) => {
    const kd = KIND[g.mat], p = X.P[kd]; if (prog !== p) { prog = p; gl.useProgram(p); } const u = p.u, cut = kd === 'HAIR' || kd === 'LASH'; const tk = cut ? 's' : g.tex; if (tk !== tex) { tex = tk; const at = tk === 'h' ? 3 : 0; for (let i = 0; i < 3; i++) { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, cut ? (i ? null : hair) : P[at + i]); } }
    if (cut !== a2c) { a2c = cut; if (cut && msaa) gl.enable(gl.SAMPLE_ALPHA_TO_COVERAGE); else gl.disable(gl.SAMPLE_ALPHA_TO_COVERAGE); } const cl = !g.two; if (cl !== cull) { cull = cl; if (cl) gl.enable(gl.CULL_FACE); else gl.disable(gl.CULL_FACE); }
    if (kd === 'HAIR') { const T = g.tint || L.hairL, Q = L.tipL; TINT.set(T); gl.uniform4fv(u.uTint, TINT); TIP[0] = Q[0]; TIP[1] = Q[1]; TIP[2] = Q[2]; TIP[3] = g.tail || L.tipFrom; gl.uniform4fv(u.uTip, TIP); } else if (kd === 'LASH') { TINT.set(L.browL); gl.uniform4fv(u.uTint, TINT); } else if (kd === 'EYE') { gl.uniform3fv(u.uIris, L.irisL); gl.uniform3fv(u.uIris2, L.iris2L); } else {
      const hs = kd === 'SKIN' && g.tex === 'h' && L.scalp, n = hs ? 1 : g.tex === 'b' && kd !== 'SKIN' ? L.swaps : 0; MAT[0] = g.mat === 0 ? L.sheen : g.mat === 1 ? (g.tex === 'h' ? 0.5 : 1) : 0; MAT[1] = L.glow; MAT[2] = L.glass; MAT[3] = n; if (u.uMat) gl.uniform4fv(u.uMat, MAT); if (n && u.uFrom) { gl.uniform4fv(u.uFrom, hs ? L.scalp[0] : L.from); gl.uniform4fv(u.uTo, hs ? L.scalp[1] : L.to); } if (u.uPaint) { if (g.paint) { PAINT.set(g.paint); PAINT[3] = 1; } else PAINT[3] = 0; gl.uniform4fv(u.uPaint, PAINT); } }
    go(g, own); };
  gl.cullFace(gl.BACK); gl.bindVertexArray(M.va); for (const g of D.lists) if (g.mat !== 2 && g.mat < 6) use(g, 1); for (const g of hl) use(g, 1); for (const g of hr) use(g, 1); if (S) { gl.bindVertexArray(dy.va); for (let i = 0; i < S.m; i++) if (S.g[i].mat !== 2 && S.g[i].n) use(S.g[i], 0); for (let i = 0; i < S.m; i++) if (S.g[i].mat === 2 && S.g[i].n) use(S.g[i], 0); gl.bindVertexArray(M.va); }
  for (const g of D.lists) if (g.mat === 2 || g.mat === 7) use(g, 1); for (const g of D.lists) if (g.mat === 6) { gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); use(g, 1); } gl.depthMask(true); gl.disable(gl.BLEND); gl.disable(gl.SAMPLE_ALPHA_TO_COVERAGE); gl.disable(gl.CULL_FACE); gl.disable(gl.DEPTH_TEST); gl.bindVertexArray(X.none); }
  // from samples to pixels, then the glow, then the hidden canvas
  const shine = !low && L.glow > 0; gl.bindFramebuffer(gl.READ_FRAMEBUFFER, t.f); gl.disable(gl.SCISSOR_TEST); gl.readBuffer(gl.COLOR_ATTACHMENT1); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, t.fc); gl.blitFramebuffer(px0, py0, px1, py1, px0, py0, px1, py1, gl.COLOR_BUFFER_BIT, gl.NEAREST); if (shine) { gl.readBuffer(gl.COLOR_ATTACHMENT0); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, t.fg); gl.blitFramebuffer(px0, py0, px1, py1, px0, py0, px1, py1, gl.COLOR_BUFFER_BIT, gl.NEAREST); } gl.invalidateFramebuffer(gl.READ_FRAMEBUFFER, ATT(gl)); gl.enable(gl.SCISSOR_TEST);
  const quad = (p, x0, y0, x1, y1, W, H, TW, TH, sc) => { gl.viewport(x0, y0, x1 - x0, y1 - y0); gl.scissor(x0, y0, x1 - x0, y1 - y0); gl.uniform4f(p.u.uR, ((x1 - x0) * sc) / TW, ((y1 - y0) * sc) / TH, (x0 * sc) / TW, (y0 * sc) / TH); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); draws++; }; gl.activeTexture(gl.TEXTURE0);
  if (shine) { const p = X.P.blur, x0 = px0 >> 2, y0 = py0 >> 2, x1 = Math.min(t.bw, (px1 + 3) >> 2), y1 = Math.min(t.bh, (py1 + 3) >> 2), e = Math.max(0.7, Math.min(2.2, k * 0.32)); gl.useProgram(p); gl.bindFramebuffer(gl.FRAMEBUFFER, t.f1); gl.bindTexture(gl.TEXTURE_2D, t.g); gl.uniform4f(p.u.uD, (4 * e) / t.w, 0, px1 / t.w, py1 / t.h); quad(p, x0, y0, x1, y1, 0, 0, t.w, t.h, 4); gl.bindFramebuffer(gl.FRAMEBUFFER, t.f2); gl.bindTexture(gl.TEXTURE_2D, t.b1); gl.uniform4f(p.u.uD, 0, e / t.bh, x1 / t.bw, y1 / t.bh); quad(p, x0, y0, x1, y1, 0, 0, t.bw, t.bh, 1); }
  { const p = X.P.end; wipe(); gl.useProgram(p); gl.bindTexture(gl.TEXTURE_2D, t.c); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, shine ? t.b2 : null); gl.uniform4f(p.u.uD, 1 / t.w, 1 / t.h, shine ? 1.5 : 0, o.edge == null ? 0.4 : o.edge); const y = c.height - h; gl.viewport(px0, y + py0, pw, qh); gl.scissor(px0, y + py0, pw, qh); gl.uniform4f(p.u.uR, pw / t.w, qh / t.h, px0 / t.w, py0 / t.h); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); draws++; }
  gl.bindTexture(gl.TEXTURE_2D, null); gl.activeTexture(gl.TEXTURE0); gl.bindVertexArray(null); STAT.draws = draws; STAT.tris = tris; return c;
}
const NONE = []; export const KIT = { X: () => (gpu() ? X : null), HEAD, VS, layout, upload, picture, isPhone, shadowMap, looseMesh };
const SPAN = { at: 0, n: 0 }, NOTHING = []; const pick = (H, name) => H[name] || H.open || H.fist || Object.values(H)[0] || NOTHING; let att = null; const ATT = (gl) => att || (att = [gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1, gl.DEPTH_ATTACHMENT]);
