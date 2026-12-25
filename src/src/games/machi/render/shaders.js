// GLSL for MACHI. Voxel surfaces get their texture from procedural patterns keyed by block type,
// lighting from baked flood-fill light (sky + coloured block light) and vertex AO.
import { ID } from '../core/blocks.js';
export const COMMON = /* glsl */`
float hash3(vec3 p){ p = fract(p * 0.3183099 + vec3(0.71, 0.113, 0.419)); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float hash2(vec2 p){ vec3 q = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973)); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
uniform sampler2D tNoise; // soft noise painted once on a sheet: one look instead of four sums
float vnoise(vec2 p){ return texture2D(tNoise, p * 0.015625).r; }
// the sun's own picture of the street: how much of it reaches here. Softer the further the thing that throws the shadow
// from light to screen. Below High three square roots stand in for the power: the eye cannot tell them apart
#ifndef HIGH
vec3 film(vec3 c){ vec3 a = sqrt(max(c, 0.0)), b = sqrt(a); return clamp(0.585122 * a + 0.78314 * b - 0.368263 * sqrt(b), 0.0, 1.0); }
#else
vec3 film(vec3 c){ return pow(c, vec3(1.0 / 2.2)); }
#endif
vec3 aces(vec3 x){ return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0); }
`;

export const SUNMAP = /* glsl */`
uniform sampler2D tSun; uniform mat4 uSunMat; uniform float uSunMap; uniform float uSunTex;
float unpackD(vec4 c){ return dot(c, vec4(1.0, 1.0 / 255.0, 1.0 / 65025.0, 1.0 / 16581375.0)); }
float sunTap(vec2 p, float z){ vec2 g = p / uSunTex - 0.5, i = floor(g), f = g - i; i = (i + 0.5) * uSunTex;
  float a = step(z, unpackD(texture2D(tSun, i))), b = step(z, unpackD(texture2D(tSun, i + vec2(uSunTex, 0.0)))), c = step(z, unpackD(texture2D(tSun, i + vec2(0.0, uSunTex)))), d = step(z, unpackD(texture2D(tSun, i + vec2(uSunTex))));
  return mix(mix(a, b, f.x), mix(c, d, f.x), f.y); }
float sunSeen(vec3 w, vec3 n, vec3 sd){
  if (uSunMap < 0.5) return 1.0;
  float off = uSunTex > 0.0008 ? 2.4 : 1.7; // a coarse map needs more air between a surface and its own shadow
  vec4 q = uSunMat * vec4(w + (n * 0.16 + sd * 0.12) * off, 1.0); vec3 p = q.xyz * 0.5 + 0.5; vec2 e = abs(p.xy - 0.5);
  if (uSunTex > 0.0008) return mix(step(p.z, unpackD(texture2D(tSun, p.xy))), 1.0, smoothstep(0.47, 0.495, max(e.x, e.y))); // a small card: one look
  float s = 0.0;
#ifdef HIGH
  s = 0.5 * sunTap(p.xy + vec2(0.35, 0.8) * uSunTex, p.z) + 0.5 * sunTap(p.xy + vec2(-0.8, -0.35) * uSunTex, p.z);
#else
  s = sunTap(p.xy, p.z);
#endif
  return mix(s, 1.0, smoothstep(0.47, 0.495, max(e.x, e.y)));
}
`;
// the street as the sun sees it: depth only
export const DEPTH_VERT = /* glsl */`
attribute vec4 aNor; attribute vec4 aDat; varying vec2 vC; varying float vK; varying float vZ;
void main(){ float k = aNor.w; vC = k < 0.5 ? vec2(0.0) : k < 1.5 ? vec2(-1.0, -1.0) : k < 2.5 ? vec2(1.0, -1.0) : k < 3.5 ? vec2(1.0, 1.0) : vec2(-1.0, 1.0); vK = mod(aDat.w, 16.0); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); vZ = gl_Position.z * 0.5 + 0.5; }
`;
export const DEPTH_FRAG = /* glsl */`
varying vec2 vC; varying float vK; varying float vZ;
void main(){ if (vK > 3.5 && vK < 4.5 && dot(vC, vC) > 0.62) discard; vec4 e = fract(vec4(1.0, 255.0, 65025.0, 16581375.0) * clamp(vZ, 0.0, 0.99999)); e -= e.yzww * vec4(vec3(1.0 / 255.0), 0.0); gl_FragColor = e; }
`;
export const VOXEL_VERT = /* glsl */`
attribute vec4 aDat;
attribute vec4 aLit;
attribute vec4 aNor;
uniform float uTime;
uniform float uSway;
varying vec3 vN;
varying vec2 vC;
varying vec3 vPos;
varying vec4 vLit;
varying float vAo;
varying float vId;
varying float vFace;
varying float vFlags;
varying float vDist;
varying vec3 vW;
#ifdef ENTITY
uniform vec4 uEntLit;
#endif
void main(){
  vec3 lp0 = position; float kind = mod(aDat.w, 16.0), k = aNor.w;
  vC = k < 0.5 ? vec2(0.0) : k < 1.5 ? vec2(-1.0, -1.0) : k < 2.5 ? vec2(1.0, -1.0) : k < 3.5 ? vec2(1.0, 1.0) : vec2(-1.0, 1.0);
#ifndef ENTITY
  if (kind > 1.5 && kind < 2.5) { // cloth on its rail: a slow swing with a ripple running down it
    float hang = 1.0 - fract(position.y - 0.0001), g = uTime * 1.3 + position.x * 0.55 + position.z * 0.55; g = (sin(g) + 0.5 * sin(g * 2.3 + 1.0)) * 0.07 + 0.05 * sin(uTime * 2.6 - hang * 3.0 + position.x * 5.0 + position.z * 5.0);
    lp0 += (aDat.y < 1.5 ? vec3(1.0, 0.0, 0.0) : vec3(0.0, 0.0, 1.0)) * g * hang * hang * uSway;
  } else if (kind > 3.5 && kind < 4.5) { float g = sin(uTime * 0.9 + position.x * 0.31 + position.z * 0.23) + 0.5 * sin(uTime * 2.1 + position.x); lp0 += vec3(0.03, 0.012, 0.022) * g * uSway * (0.6 + 0.4 * vC.y); }
#endif
  vec4 wp = modelMatrix * vec4(lp0, 1.0);
  vPos = lp0;
  vN = normalize((modelMatrix * vec4(aNor.xyz, 0.0)).xyz);
  vW = wp.xyz;
  vId = aDat.x; vFace = aDat.y; vAo = aDat.z; vFlags = aDat.w;
#ifdef ENTITY
  vLit = uEntLit;
#else
  vLit = aLit;
#endif
  vec4 mv = viewMatrix * wp;
  vDist = length(mv.xyz);
  gl_Position = projectionMatrix * mv;
}
`;

export const VOXEL_FRAG = /* glsl */`
uniform vec4 uPal[96];
uniform float uEm[96];
uniform float uTime; uniform float uNight; uniform float uBlockGain; uniform float uEmGain; uniform float uWet; uniform float uSnow;
uniform float uFogDensity; uniform float uExposure; uniform float uFlicker;
uniform vec3 uSkyAmb; uniform vec3 uSunDir; uniform vec3 uSunCol; uniform vec3 uFogCol; uniform vec3 uZenith; uniform vec3 uHorizon;
uniform vec3 uTrainA; uniform vec3 uTrainB; uniform vec3 uTrainCol; uniform vec2 uWorldC; uniform vec2 uFade;
uniform sampler2D tLeaf; uniform sampler2D tRefl; uniform float uReflOn; uniform vec2 uScreen;
varying vec3 vPos; varying vec4 vLit; varying float vAo; varying float vId; varying float vFace; varying float vFlags; varying float vDist; varying vec3 vW; varying vec3 vN; varying vec2 vC;
${COMMON}
${SUNMAP}
vec3 faceN(int f){
  if (f == 0) return vec3(1.0, 0.0, 0.0); if (f == 1) return vec3(-1.0, 0.0, 0.0);
  if (f == 2) return vec3(0.0, 1.0, 0.0); if (f == 3) return vec3(0.0, -1.0, 0.0);
  if (f == 4) return vec3(0.0, 0.0, 1.0); return vec3(0.0, 0.0, -1.0);
}
vec3 skyColor(vec3 d){ float e = clamp(d.y, 0.0, 1.0); return mix(uHorizon, uZenith, pow(e, 0.55)); }
// a joint line that keeps its weight up close and melts into a tone far away
float joint(float x, float w, float px){ float d = min(x, 1.0 - x); return (1.0 - smoothstep(w, w + px, d)) * min(1.0, w * 3.0 / max(px, 0.0001)); }
void main(){
  int id = int(vId + 0.5);
  vec4 pal = uPal[id];
  int pat = int(pal.w + 0.5), f = int(vFace + 0.5), fl = int(vFlags + 0.5), kind = fl - (fl / 16) * 16, edges = fl / 16;
  vec3 fn = faceN(f), n = normalize(vN);
  vec3 cell = floor(vPos - fn * 0.002), lp = vPos - cell;
  vec2 uv = (f < 2) ? lp.zy : (f < 4) ? lp.xz : lp.xy;
  vec2 wuv = (f < 2) ? vPos.zy : (f < 4) ? vPos.xz : vPos.xy;
  bool side = f != 2 && f != 3;
  float h = hash3(cell), px = clamp(vDist * 0.0016, 0.002, 0.5), near = 1.0 - smoothstep(18.0, 70.0, vDist);
  // the painter's hand: broad patches a little warmer or cooler, and a finer drag of the brush
  float broad = vnoise(wuv * 0.42 + float(f) * 3.7) - 0.5, drag = 0.0;
#ifndef LOW
  drag = (vnoise(wuv * (side ? vec2(7.0, 1.3) : vec2(3.0, 5.0))) - 0.5) * (0.35 + 0.65 * near);
#endif
 
  vec3 base = mix(vec3(dot(pal.rgb, vec3(0.3, 0.55, 0.15))), pal.rgb, 0.84), col = base * (1.0 + 0.2 * broad + 0.1 * drag); col *= mix(vec3(0.95, 0.98, 1.07), vec3(1.06, 1.0, 0.92), clamp(broad + 0.5, 0.0, 1.0));
  float em = uEm[id], gloss = 0.0, wear = 0.0, grime = 0.0, thin = 0.0;
  // ---- surfaces ----
  if (pat == 0 || pat == 23) { // smooth: cast concrete, sheet metal
    grime = pat == 0 ? 0.8 : 0.35; wear = pat == 0 ? 0.7 : 0.9; gloss = pat == 23 ? 0.1 : 0.0;
    if (pat == 23 && side && em <= 0.0 && kind == 0) col *= 1.0 - 0.3 * joint(fract(wuv.y * 0.5), 0.008, px);
    if (pat == 23 && em > 0.0 && edges == 15) { float fr = max(joint(uv.x, 0.07, px), joint(uv.y, 0.07, px)); col = mix(col * vec3(1.0, 0.86, 0.66), vec3(0.04, 0.035, 0.04), fr); em *= (1.0 - fr) * mix(0.3, 0.85, uNight) * (0.7 + 0.5 * exp(-dot(uv - 0.5, uv - 0.5) * 7.0)); wear = 0.0; } // a lamp in its frame
    else if (em > 0.0) { col = mix(vec3(dot(col, vec3(0.33))), col, 0.75) * vec3(1.0, 0.92, 0.78) * (0.8 + 0.25 * vnoise(wuv * vec2(2.6, 0.5))); if (side) { float tb = abs(fract(wuv.y) - 0.5) * 2.0; em *= 0.62 + 0.38 * (1.0 - tb * tb); col *= 1.0 - 0.5 * joint(fract((f < 2 ? vPos.z : vPos.x) * 0.25), 0.012, px * 0.25); } em *= mix(0.2, 0.36, uNight); } // tubes behind yellowed sheets, a seam every two metres
  } else if (pat == 1) { // facade tiles
    vec2 t = wuv * vec2(2.0, 4.0); t.x += 0.5 * mod(floor(t.y), 2.0); vec2 ft = fract(t); float line = max(joint(ft.x, 0.035, px * 2.0), joint(ft.y, 0.06, px * 4.0));
    col *= mix(1.0, (0.9 + 0.2 * hash2(floor(t))) * mix(1.0, 0.7, line), 0.3 + 0.7 * near); gloss = 0.12; grime = 0.7; wear = 0.4;
  } else if (pat == 2) { // brick
    vec2 t = vec2(wuv.x * 2.0, wuv.y * 4.0); if (!side) t = wuv * vec2(2.0, 4.0);
    t.x += 0.5 * mod(floor(t.y), 2.0); vec2 ft = fract(t); float mortar = max(joint(ft.x, 0.03, px * 2.0), joint(ft.y, 0.06, px * 4.0)), b = hash2(floor(t));
    col *= mix(1.0, 0.8 + 0.38 * b, 0.35 + 0.65 * near); col = mix(col, col * vec3(0.7, 0.62, 0.72), step(0.86, b) * near); col = mix(col, vec3(0.2, 0.17, 0.165), mortar * 0.62); grime = 0.6; wear = 0.4;
  } else if (pat == 3) { // boards, or a turned and planed post
    float along = side ? wuv.y : wuv.x, across = side ? wuv.x : wuv.y; if (kind == 5) across = atan(n.x, n.z) * 0.4;
    float board = floor(across * 2.0), bh = hash2(vec2(board, floor(along * 0.25 + board * 0.37))), grain = vnoise(vec2(along * 1.4 + board * 5.0, across * 26.0)) - 0.5;
    col *= (0.88 + 0.24 * bh) * (1.0 + 0.3 * grain * (0.25 + 0.75 * near)); if (kind == 0) col *= 1.0 - 0.45 * joint(fract(across * 2.0), 0.016, px * 2.0);
    if (side) col = mix(col, vec3(dot(col, vec3(0.4))) * vec3(1.0, 0.96, 0.9), 0.25 * vnoise(wuv * vec2(1.4, 0.5))); wear = 1.0; grime = 0.4;
  } else if (pat == 4) { // fired roof tiles: round ridges down the slope, each row lapping the next
    vec2 dn = abs(n.x) > abs(n.z) ? vec2(sign(n.x), 0.0) : vec2(0.0, sign(n.z)); if (abs(n.x) + abs(n.z) < 0.06 || f > 3 || f < 2) dn = f < 2 ? vec2(1.0, 0.0) : vec2(0.0, 1.0);
    float a = dn.x != 0.0 ? vPos.z : vPos.x, d = f == 2 ? dot(vPos.xz, dn) : -vPos.y, u2 = fract(a * 2.0) - 0.5, ridge = 1.0 - smoothstep(0.17, 0.2, abs(u2)), row = fract(d * 1.6 - (1.0 - ridge) * 0.12), ro = sin(clamp(u2 / 0.2, -1.0, 1.0) * 1.35);
    vec3 cr = dn.x != 0.0 ? vec3(0.0, 0.0, 1.0) : vec3(1.0, 0.0, 0.0); float amt = near * 0.75 + 0.12; n = normalize(n + cr * (ridge > 0.5 ? ro : u2 * -0.5) * amt * 0.9);
    col *= (0.84 + 0.3 * hash2(floor(vec2(a * 2.0 + 0.5, d * 1.6)))) * mix(1.0, 0.5, (1.0 - smoothstep(0.0, 0.16, row)) * (0.4 + 0.6 * near)) * mix(0.72, 1.06, ridge); col = mix(col, vec3(0.2, 0.23, 0.15), smoothstep(0.62, 0.9, vnoise(vPos.xz * 0.8)) * 0.35); gloss = 0.22;
  } else if (pat == 5 && edges == 15 && side && kind == 0) { // one by itself on a wall: the outside half of an air conditioner
    vec2 q = uv - vec2(0.42, 0.5); float r = length(q), a = atan(q.y, q.x) - uTime * 2.2 * uFlicker, disc = 1.0 - smoothstep(0.335, 0.335 + px, r); col = vec3(0.62, 0.6, 0.55) * (0.94 + 0.14 * broad);
    float blade = smoothstep(0.15, 0.4, abs(fract(a * 0.6366 + r * 0.7) - 0.5) * 2.0), wire = joint(fract(r * 13.0), 0.1, px * 13.0); vec3 fan = mix(vec3(0.05), vec3(0.17), blade * step(0.09, r)); fan = mix(fan, vec3(0.42, 0.41, 0.39), wire * 0.75); col = mix(col, fan, disc); col *= 1.0 - 0.5 * joint(clamp((uv.x - 0.83) * 5.0, 0.0, 1.0), 0.04, px * 5.0) * step(0.8, uv.x) * step(uv.x, 0.99); col = mix(col, vec3(0.3, 0.17, 0.1), smoothstep(0.6, 0.9, vnoise(wuv * vec2(5.0, 1.6))) * smoothstep(0.35, 0.0, uv.y) * 0.8); wear = 0.6;
  } else if (pat == 5) { // corrugated sheet
    float u2 = side ? (f < 2 ? vPos.z : vPos.x) : vPos.x, w = sin(u2 * 25.13); vec3 cr = f < 2 ? vec3(0.0, 0.0, 1.0) : vec3(1.0, 0.0, 0.0); n = normalize(n + cr * cos(u2 * 25.13) * 0.7 * near); col *= 0.9 + 0.12 * w * near;
    col = mix(col, vec3(0.27, 0.14, 0.08) * (0.8 + 0.5 * vnoise(wuv * 8.0)), smoothstep(0.55, 0.86, vnoise(wuv * vec2(2.4, 0.9)) + (edges > 0 ? 0.08 : 0.0)) * 0.7); grime = 0.6; wear = 0.5; gloss = 0.08;
  } else if (pat == 6) { // paving: big worn slabs
    vec2 t = wuv * vec2(1.0, 1.0); t.x += 0.5 * mod(floor(t.y), 2.0); vec2 ft = fract(t); float line = max(joint(ft.x, 0.014, px), joint(ft.y, 0.014, px)), b = hash2(floor(t));
    col *= (0.87 + 0.24 * b) * (0.94 + 0.12 * vnoise(wuv * 9.0)); col = mix(col, col * vec3(1.05, 1.0, 0.9), step(0.7, b)); col *= 1.0 - 0.42 * line; float stain = smoothstep(0.6, 0.85, vnoise(wuv * 0.55 + 9.0)); col *= 1.0 - 0.2 * stain; if (side) grime = 0.6;
    col = mix(col, vec3(0.16, 0.2, 0.1), line * smoothstep(0.55, 0.8, vnoise(wuv * 0.9 + 4.0)) * 0.6);
  } else if (pat == 7) { // grass and moss
    float tuft = vnoise(wuv * vec2(11.0, side ? 4.0 : 11.0)); col *= 0.7 + 0.55 * tuft; col = mix(col, col * vec3(1.35, 1.18, 0.65), vnoise(wuv * 1.1) * 0.6);
    if (side) col = mix(vec3(0.17, 0.125, 0.09) * (0.8 + 0.4 * vnoise(wuv * 6.0)), col, step(0.62 + 0.3 * (vnoise(vec2(wuv.x * 9.0, 2.0)) - 0.5), lp.y));
  } else if (pat == 8) { // leaves: a soft mass with sprays drawn over it
    thin = 1.0; em *= uNight * 0.5; bool pink = pal.r > pal.b && pal.b > pal.g;
    if (kind == 4) {
      vec2 q = vC * 0.5 + 0.5; bool plant = f != 2; vec4 t = texture2D(tLeaf, vec2((q.x * 0.96 + 0.02 + (plant ? (pink ? 2.0 : 3.0) : (pink ? 0.0 : 1.0))) * 0.25, q.y * 0.96 + 0.02));
      if (t.a < 0.42) discard; vec3 tint = pink ? mix(vec3(0.62, 0.34, 0.44), vec3(1.06, 0.92, 0.95), t.r) : mix(vec3(0.05, 0.1, 0.045), vec3(0.36, 0.46, 0.17), t.r);
      if (plant) { tint = mix(vec3(0.05, 0.1, 0.045), vec3(0.3, 0.42, 0.15), t.r); if (pink) tint = mix(tint, mix(base, vec3(0.95, 0.86, 0.8), t.r * 0.35) * (0.6 + 0.6 * t.r), smoothstep(0.4, 0.6, t.b)); n = normalize(n + vec3(0.0, 0.6, 0.0)); }
      col = tint * (0.94 + 0.12 * h);
    } else { float k = vnoise(wuv * 3.1 + float(f) * 7.0), k2 = vnoise(vPos.xz * 1.7 + vPos.y); col = pink ? mix(vec3(0.62, 0.36, 0.46), vec3(0.93, 0.72, 0.79), smoothstep(0.1, 0.9, k * 0.6 + k2 * 0.4)) : mix(vec3(0.05, 0.1, 0.045), vec3(0.17, 0.25, 0.095), smoothstep(0.1, 0.9, k * 0.6 + k2 * 0.4)); }
  } else if (pat == 10) { // neon tube
    col = mix(vec3(dot(pal.rgb, vec3(0.33))), pal.rgb, 0.86); em *= (0.92 + 0.08 * sin(uTime * 3.0 + h * 40.0) * uFlicker) * mix(0.26, 0.5, uNight);
    if (kind == 0 && edges != 15 && side) { // the acrylic box round a sign: tubes behind it, hot in the middle of each run, a painted steel frame
      float run = abs(fract(wuv.y * 0.5) - 0.5) * 2.0, d2 = 9.0, u1 = f == 0 || f == 5 ? 1.0 : 0.0; int e1 = edges; vec2 q = u1 > 0.5 ? (f == 0 ? lp.yz : lp.yx) : f == 1 ? lp.zy : lp.xy;
      if (e1 >= 8) { e1 -= 8; d2 = min(d2, 1.0 - q.y); } if (e1 >= 4) { e1 -= 4; d2 = min(d2, q.y); } if (e1 >= 2) { e1 -= 2; d2 = min(d2, 1.0 - q.x); } if (e1 >= 1) d2 = min(d2, q.x);
      float fr = 1.0 - smoothstep(0.1, 0.1 + px, d2), dirt = vnoise(wuv * vec2(3.0, 0.5)); em *= (0.5 + 0.5 * (1.0 - run * run)) * (0.7 + 0.35 * dirt) * (1.0 - fr); col = mix(vec3(dot(pal.rgb, vec3(0.33))), pal.rgb, 0.36) * vec3(0.42, 0.36, 0.3); em *= 0.75; col *= 0.72 + 0.28 * dirt; // old acrylic: the colour has gone out of it in the sun
      col = mix(col, vec3(0.07, 0.06, 0.075), fr); }
  } else if (pat == 11) { // vending machine: rows of lit cans
    vec2 t = vec2((f < 2 ? vPos.z : vPos.x) * 4.0, lp.y * 1.0), ft = vec2(fract(t.x), fract(lp.y * 2.0)); float slot = hash2(vec2(floor(t.x), cell.y * 2.0 + floor(lp.y * 2.0)));
    vec3 can = 0.42 + 0.4 * cos(6.2831 * (slot + vec3(0.0, 0.33, 0.67))); float in1 = smoothstep(0.2, 0.26, ft.x) * smoothstep(0.8, 0.74, ft.x) * smoothstep(0.16, 0.2, ft.y) * smoothstep(0.86, 0.8, ft.y);
    can *= 0.65 + 0.6 * smoothstep(0.25, 0.45, ft.x) * smoothstep(0.8, 0.5, ft.x); col = mix(pal.rgb * 0.8, can, in1); col *= 1.0 - 0.6 * (1.0 - smoothstep(0.06, 0.12, ft.y));
  } else if (pat == 12) { // hanging cloth: slits, folds, a pale mark in the middle
    float u2 = (f < 2) ? vPos.z : vPos.x; if (abs(fract(u2) - 0.5) > 0.482 && lp.y < 0.84) discard;
    col *= 0.86 + 0.22 * vnoise(vec2(u2 * 7.0, lp.y * 1.5)); vec2 m = vec2(fract(u2 * 0.5) - 0.5, lp.y - 0.45) * vec2(2.0, 1.0); float rg = abs(length(m) - 0.2); col = mix(col, vec3(0.74, 0.68, 0.58), smoothstep(0.045, 0.03, rg) * 0.85);
    if (lp.y > 0.9) col *= 0.5; thin = 0.6;
  } else if (pat == 13) { // gravel and soil
    float s = vnoise(wuv * 13.0), s2 = hash2(floor(wuv * 14.0 + s)); col *= 0.74 + 0.4 * s + 0.18 * (s2 - 0.5) * near; if (!side) { float rake = sin((wuv.y + 0.3 * vnoise(wuv * 0.4)) * 18.0); col *= 1.0 + 0.05 * rake * near; }
  } else if (pat == 14) { // asphalt: patched, cracked, a lighter wheel track
    col *= 0.86 + 0.16 * vnoise(wuv * 16.0) * near + 0.24 * vnoise(wuv * 0.45); float cr = abs(vnoise(wuv * 0.9 + vnoise(wuv * 3.0) * 0.35) - 0.5); col *= 1.0 - 0.35 * (1.0 - smoothstep(0.004, 0.014 + px * 0.5, cr)) * near; col *= 1.0 + 0.12 * step(0.72, hash2(floor(wuv * 0.21))); gloss = 0.08;
  } else if (pat == 15) { // paper lantern on hoops, black rims, hottest where the candle sits
    float cap = max(step(lp.y, 0.105), step(id == ${ID.lantern} ? 0.895 : 0.835, lp.y)); if (id != ${ID.lantern}) cap = max(cap, step(lp.y, 0.165)); vec3 V0 = normalize(cameraPosition - vW); float face = max(dot(n, V0), 0.0), rib = abs(fract(lp.y * 11.0) - 0.5);
    col = base * (0.86 + 0.14 * smoothstep(0.02, 0.12, rib)) * (0.94 + 0.12 * vnoise(vec2(atan(n.x, n.z) * 3.0, lp.y * 5.0)));
    float heart = 0.35 + 0.95 * pow(face, 1.6) * (1.0 - 1.5 * abs(lp.y - 0.46)); em *= (1.0 - cap) * heart * (0.95 + 0.05 * sin(uTime * 5.0 + h * 50.0) * uFlicker) * (0.82 + 0.18 * smoothstep(0.02, 0.12, rib)); if (em > 0.0) col = mix(col, col * vec3(1.0, 1.15, 0.9) + vec3(0.12, 0.09, 0.03), smoothstep(0.55, 1.0, face)); col = mix(col, vec3(0.022, 0.018, 0.02), cap); thin = 0.4;
  } else if (pat == 16) { // window: a frame, and a room behind the glass
    float fr = max(joint(uv.x, 0.035, px), joint(uv.y, 0.035, px)); vec3 dir = normalize(vW - cameraPosition), tx = f < 2 ? vec3(0.0, 0.0, 1.0) : vec3(1.0, 0.0, 0.0); float dz = max(-dot(dir, fn), 0.05); vec2 dv = vec2(dot(dir, tx), dir.y) / dz;
    float rh = hash3(cell + 17.0), rw = hash3(vec3(floor(cell.x / 3.0), floor(cell.y / 2.0), floor(cell.z / 3.0)) + 3.0);
    vec3 r0 = reflect(dir, fn); float fres = pow(1.0 - dz, 3.0); vec3 sk = skyColor(r0);
    if (em > 0.0) {
      vec2 q = uv + dv * 0.9; float wall = smoothstep(0.0, 0.25, q.y + 0.35); vec3 room = pal.rgb * mix(vec3(0.62, 0.5, 0.42), vec3(1.1, 1.0, 0.88), clamp(q.y * 0.55 + 0.35, 0.0, 1.0)) * (0.5 + 0.5 * wall);
      vec2 lampq = q - vec2(0.5 + (rw - 0.5) * 0.7, 0.92); room += vec3(1.0, 0.8, 0.5) * 0.9 * exp(-dot(lampq, lampq) * 14.0); float shelf = step(abs(q.y - 0.18 - rw * 0.2), 0.03) + step(abs(q.x - rh), 0.13) * step(q.y, 0.42 + rh * 0.3); room *= 1.0 - 0.5 * min(1.0, shelf);
      float cu = step(0.45, rw) * smoothstep(0.3, 0.22, min(uv.x, 1.0 - uv.x) * 1.6); room = mix(room, pal.rgb * (0.7 + 0.16 * sin(uv.x * 60.0)) * vec3(0.95, 0.8, 0.66), cu); col = room * (0.75 + 0.5 * rw) * mix(0.5, 1.0, smoothstep(0.0, 0.5, uNight)); col = mix(col, sk * 0.5, 0.5 * fres); em *= mix(0.22, 0.95, uNight) * (0.55 + 0.6 * rw);
    } else { col = mix(pal.rgb * (0.6 + 0.5 * h), sk * 0.42, 0.12 + 0.45 * fres); col = mix(col, base * 1.7 + 0.05, step(0.6, rw) * 0.5 * smoothstep(0.26, 0.2, min(uv.x, 1.0 - uv.x) * 1.5)); }
    gloss = 0.1; col = mix(col, vec3(0.05, 0.048, 0.055), fr); em *= 1.0 - fr;
  } else if (pat == 17) { // placeholder
    col = mod(floor(wuv.x * 4.0) + floor(wuv.y * 4.0), 2.0) < 1.0 ? vec3(1.0, 0.0, 1.0) : vec3(0.02);
  } else if (pat == 19) { // dressed stone, lichen in the damp
    vec2 t = wuv * vec2(0.75, 1.0); t.x += 0.5 * mod(floor(t.y), 2.0); vec2 ft = fract(t); float line = max(joint(ft.x, 0.012, px), joint(ft.y, 0.016, px));
    col *= (0.84 + 0.28 * hash2(floor(t))) * (0.82 + 0.36 * vnoise(wuv * 4.0)); col *= 1.0 - 0.45 * line; float li = smoothstep(0.58, 0.82, vnoise(wuv * 1.6 + 5.0)); col = mix(col, mix(vec3(0.2, 0.24, 0.13), vec3(0.42, 0.43, 0.34), h), li * 0.5); wear = 0.9; grime = 0.5;
  } else if (pat == 20) { // plaster: hairline cracks, damp at the foot, rain marks under the eaves
    grime = 1.0; wear = 0.5; float cr = abs(vnoise(wuv * 0.7 + vnoise(wuv * 2.2) * 0.4 + 30.0) - 0.5); col *= 1.0 - 0.16 * (1.0 - smoothstep(0.002, 0.01 + px * 0.4, cr)) * near * step(0.62, vnoise(wuv * 0.25 + 70.0));
  } else if (pat == 21) { // shoji: warm paper on a fine lattice, and now and then somebody crossing the room
    vec2 g = vec2(fract(uv.x * 2.0), fract(uv.y * 2.0)); float lat = max(max(joint(g.x, 0.035, px * 2.0), joint(g.y, 0.035, px * 2.0)), max(joint(uv.x, 0.03, px), joint(uv.y, 0.03, px))); if (!side) lat = 1.0;
    float a = f < 2 ? vPos.z : vPos.x, room = floor(a / 7.0), rh = hash2(vec2(room, float(f) + floor(vPos.y / 6.0))), who = (fract(a / 7.0) - 0.5 - 0.34 * sin(uTime * (0.05 + 0.06 * rh) + rh * 40.0)) * 7.0, foot = floor(vPos.y / 6.0) * 6.0, y = vPos.y - (foot < 4.5 ? 4.0 : foot);
    float hd = length(vec2(who, (y - 3.0) * 0.85)) - 0.3, bd = max(abs(who) - (0.62 - 0.18 * smoothstep(1.6, 2.6, y)), y - 2.55), sh = 1.0 - smoothstep(-0.05, 0.22, min(hd, bd)); sh *= step(0.45, rh) * (em > 0.0 ? 1.0 : 0.0);
    col = pal.rgb * (0.86 + 0.2 * vnoise(wuv * 2.5)) * (0.72 + 0.42 * exp(-pow((fract(a / 7.0) - 0.5) * 3.0, 2.0))); col *= 1.0 - 0.62 * sh; em *= (1.0 - lat) * mix(0.2, 1.0, uNight) * (1.0 - 0.72 * sh); col = mix(col, vec3(0.085, 0.05, 0.035), lat);
  } else if (pat == 22) { // rail bed: ballast, sleepers, rails
    col *= 0.7 + 0.55 * vnoise(wuv * 9.0);
    if (f == 2) { if (fract(vPos.z * 1.5) < 0.3) col = vec3(0.13, 0.1, 0.085) * (0.8 + 0.4 * vnoise(wuv * 5.0)); if (abs(vPos.x - (uTrainA.x - 1.05)) < 0.09 || abs(vPos.x - (uTrainA.x + 1.05)) < 0.09) { col = vec3(0.42, 0.4, 0.4); gloss = 0.8; } }
  } else if (pat == 24) { // books on shelves
    float t = (f < 2 ? vPos.z : vPos.x) * 7.0, b = hash2(vec2(floor(t), floor(wuv.y * 2.0))), sy = fract(wuv.y * 2.0); vec3 spine = mix(vec3(0.36, 0.16, 0.12), mix(vec3(0.14, 0.22, 0.24), vec3(0.6, 0.48, 0.28), step(0.66, b)), step(0.33, b)) * (0.8 + 0.4 * hash2(vec2(floor(t), 4.0)));
    spine *= 0.7 + 0.4 * smoothstep(0.0, 0.4, fract(t)) * smoothstep(1.0, 0.7, fract(t)); col = sy < 0.12 ? vec3(0.13, 0.08, 0.055) : sy > 0.66 + 0.26 * b ? vec3(0.05, 0.035, 0.035) : spine; if (!side) col = base;
  } else if (pat == 25) { // crate: slats, a frame and one diagonal
    vec2 q = side ? uv : fract(wuv); float e = min(min(q.x, 1.0 - q.x), min(q.y, 1.0 - q.y)), dg = abs(q.x - q.y), slat = joint(fract(q.y * 4.0), 0.05, px * 4.0), grain = vnoise(vec2(q.x * 3.0 + h * 9.0, q.y * 30.0)) - 0.5;
    col *= (0.8 + 0.2 * hash2(vec2(floor(q.y * 4.0), h * 9.0))) * (1.0 + 0.3 * grain) * (1.0 - 0.6 * slat); if (e < 0.13 || dg < 0.08) col = base * (1.05 + 0.25 * grain); col *= 1.0 - 0.5 * max(1.0 - smoothstep(0.008, 0.02 + px, abs(e - 0.13)), (1.0 - smoothstep(0.008, 0.02 + px, abs(dg - 0.08))) * step(0.13, e)); wear = 0.8;
  } else if (pat == 26) { // roller shutter: ribs, sun fade, rust at the foot
    float rib = fract(wuv.y * 4.0); n = normalize(n + vec3(0.0, cos(rib * 6.283) * 0.5 * near, 0.0)); col *= (0.86 + 0.16 * rib) * (1.0 - 0.25 * joint(rib, 0.04, px * 4.0)); col = mix(col, vec3(0.25, 0.13, 0.08), smoothstep(0.6, 0.92, vnoise(wuv * vec2(2.3, 0.8))) * 0.5); gloss = 0.1; grime = 0.6;
  }
#ifndef ENTITY
  float outside = max(abs(vPos.x - uWorldC.x) - uWorldC.x, abs(vPos.z - uWorldC.y) - uWorldC.y);
  if (outside > 6.0 && side && vPos.y > 5.0) { // the rest of the town: only what the eye would keep of it
    vec2 g = wuv * vec2(0.42, 0.36), ig = floor(g), fg = fract(g); float b = hash2(vec2(floor(wuv.x * 0.07), float(f))), w1 = step(0.24, fg.x) * step(fg.x, 0.78) * step(0.3, fg.y) * step(fg.y, 0.74), on = step(0.62 - 0.1 * b, hash2(ig + float(f) * 7.0)); col = base * (0.7 + 0.35 * b) * (1.0 + 0.2 * broad);
    col = mix(col, vec3(0.12, 0.14, 0.19), w1 * 0.75); col = mix(col, vec3(1.0, 0.7, 0.36), w1 * on * step(0.02, uNight)); em = w1 * on * 0.5 * smoothstep(0.05, 0.6, uNight); wear = 0.0; grime = 0.3; col *= 1.0 - 0.3 * step(0.93, fg.y);
  }
#endif
  // ---- age: edges that hands and carts have rubbed, rain marks, dirt at the foot of a wall ----
#ifndef GHOST
  float edgeFar = 100000.0;
#ifdef LOW
  edgeFar = 38.0; // beyond this a worn edge is about one point wide
#endif
  if (kind == 0 && edges > 0 && vDist < edgeFar && pat != 8 && pat != 4) {
    vec2 e2 = f == 0 ? lp.yz : f == 1 ? lp.zy : f == 2 ? lp.zx : f == 3 ? lp.xz : f == 4 ? lp.xy : lp.yx; int eb = edges; float d = 9.0; vec3 to = vec3(0.0);
    vec3 fu = f == 0 ? vec3(0.0, 1.0, 0.0) : f == 1 ? vec3(0.0, 0.0, 1.0) : f == 2 ? vec3(0.0, 0.0, 1.0) : f == 3 ? vec3(1.0, 0.0, 0.0) : f == 4 ? vec3(1.0, 0.0, 0.0) : vec3(0.0, 1.0, 0.0), fv = f == 0 ? vec3(0.0, 0.0, 1.0) : f == 1 ? vec3(0.0, 1.0, 0.0) : f == 2 ? vec3(1.0, 0.0, 0.0) : f == 3 ? vec3(0.0, 0.0, 1.0) : f == 4 ? vec3(0.0, 1.0, 0.0) : vec3(1.0, 0.0, 0.0);
    if (eb >= 8) { eb -= 8; float q = 1.0 - e2.y; if (q < d) { d = q; to = fv; } } if (eb >= 4) { eb -= 4; if (e2.y < d) { d = e2.y; to = -fv; } } if (eb >= 2) { eb -= 2; float q = 1.0 - e2.x; if (q < d) { d = q; to = fu; } } if (eb >= 1) { if (e2.x < d) { d = e2.x; to = -fu; } }
#ifdef LOW
    float rim = 1.0 - smoothstep(0.022, 0.065, d); n = normalize(n + to * rim * 0.9); col = mix(col, vec3(dot(col, vec3(0.34))) * vec3(1.15, 1.05, 0.95) + 0.05, rim * 0.24 * wear);
#else
    float wob = 0.05 + 0.03 * vnoise(wuv * 3.0), rim = 1.0 - smoothstep(wob * 0.35, wob, d); n = normalize(n + to * rim * 0.9); // the edge is rounded over and takes the light
    float chip = smoothstep(0.6, 0.72, vnoise(wuv * 5.0 + 11.0)) * (1.0 - smoothstep(0.04, 0.14, d)); col = mix(col, mix(vec3(dot(col, vec3(0.34))) * vec3(1.15, 1.05, 0.95) + 0.05, col, 0.4), (rim * 0.4 + chip * 0.5) * wear);
#endif
  }
  if (grime > 0.0 && side) {
    float run = smoothstep(0.5, 0.9, vnoise(vec2(wuv.x * 3.3 + 5.0, wuv.y * 0.22))) * 0.72;
#ifndef LOW
    run *= (0.62 + 0.76 * vnoise(wuv * vec2(9.0, 0.7)));
#endif
    col *= 1.0 - 0.34 * run * grime;
#ifndef ENTITY
    float foot = (1.0 - smoothstep(4.0, 5.3 + 0.8 * vnoise(vec2(wuv.x * 1.2, 1.0)), vPos.y)); col = mix(col, col * vec3(0.6, 0.6, 0.55), foot * grime * 0.75);
#endif
  }
#endif
  // ---- snow settles on anything open to the sky ----
  if (uSnow > 0.0 && vLit.x > 0.75) {
    float up = kind == 4 ? smoothstep(0.35, 0.8, n.y) * 0.7 : f == 2 ? 1.0 : (side && fract(floor(float(edges) / (f == 0 || f == 5 ? 2.0 : 8.0)) * 0.5) > 0.25 ? smoothstep(0.86, 0.98, lp.y + (vnoise(vPos.xz * 5.0 + vPos.y) - 0.5) * 0.16) * 0.9 : 0.0);
    float cover = up * smoothstep(1.0 - uSnow * 1.15, 1.12 - uSnow * 1.15, 0.45 + 0.55 * vnoise(vW.xz * 0.9)) * smoothstep(0.75, 0.95, vLit.x);
    if (em > 0.0 && kind != 5) cover = 0.0;
    col = mix(col, vec3(0.82, 0.86, 0.95) * (0.94 + 0.06 * vnoise(wuv * 5.0)), cover); gloss *= 1.0 - cover;
  }
  // ---- wet ground: dark, and still water in the hollows ----
  vec3 V = normalize(vW - cameraPosition); float pool = 0.0;
  if (uWet > 0.01 && f == 2 && kind == 0 && pat != 8 && pat != 7 && vPos.y < 5.0) { float lie = vnoise(vW.xz * 0.33 + 2.0) * 0.75 + vnoise(vW.xz * 1.3) * 0.25; pool = smoothstep(0.83 - 0.33 * uWet, 0.85 - 0.25 * uWet, lie) * (pat == 4 ? 0.0 : 1.0) * smoothstep(0.8, 1.0, vLit.x) * (1.0 - uSnow) * (pat == 14 || pat == 6 ? 1.0 : uWet); }
  if (f == 2 && uWet > 0.0) { col *= mix(1.0, 0.56, uWet * smoothstep(0.5, 1.0, vLit.x)); gloss = max(gloss, 0.42 * uWet); }
  col *= 1.0 - 0.45 * pool * (0.25 + 0.75 * min(uWet * 3.0, 1.0));
#ifndef LOW
  if (f == 2 && vPos.y < 5.0 && pat != 7 && pat != 8 && uSnow < 0.5) col *= 1.0 - 0.22 * smoothstep(0.7, 0.84, vnoise(vW.xz * 0.33 + 2.0) * 0.75 + vnoise(vW.xz * 1.3) * 0.25) * (1.0 - pool); // damp around it
#endif
  // ---- lighting: a clear light side and a clear shadow side, as a painter would block it in ----
  float ao = clamp(vAo / 3.0, 0.0, 1.0), aoF = mix(0.42, 1.0, ao); if (pat == 8) aoF = mix(aoF, 1.0, 0.45);
  float sky = vLit.x; vec3 bl = vLit.yzw, blk = vec3(0.0);
#ifndef HIGH
  blk = bl * bl * (0.72 + 0.28 * bl) * uBlockGain;
#else
  blk = pow(bl, vec3(2.35)) * uBlockGain;
#endif
  blk = mix(blk, vec3(dot(blk, vec3(0.38, 0.45, 0.17))) * vec3(1.12, 0.98, 0.82), 0.42); // tubes tint a wall, they do not dye it
  float hemi = 0.62 + 0.38 * n.y + (n.y < -0.5 ? -0.2 : 0.0); float open17 = 0.0;
#ifndef HIGH
  open17 = sky * sky * (1.3 - 0.3 * sky);
#else
  open17 = pow(sky, 1.7);
#endif
  vec3 amb = uSkyAmb * open17 * hemi * vec3(0.94, 0.95, 1.1);
  float open = smoothstep(0.5, 0.9, sky), nl = dot(n, uSunDir), seen = 0.0; if (thin > 0.0) nl = mix(nl, abs(nl) * 0.6 + 0.2, thin * (nl < 0.0 ? 0.55 : 0.0));
#ifdef ENTITY
  open = smoothstep(0.82, 1.0, sky); seen = open * smoothstep(0.0, 0.14, nl);
#else
  if (nl > 0.0 && open > 0.0) seen = sunSeen(vW, fn * (kind == 4 ? 0.0 : 1.0), uSunDir) * open * smoothstep(0.0, 0.14, nl);
#endif
  vec3 sun = uSunCol * seen * (0.42 + 0.72 * max(nl, 0.0)); vec3 bounce = uSunCol * open * 0.075 * (1.0 - 0.7 * seen) * vec3(1.1, 0.85, 0.75) * (0.8 - 0.5 * n.y);
  vec3 tr = vec3(0.0); // moving light from the train windows
  if (uTrainCol.r > 0.0) { vec3 ab = uTrainB - uTrainA; float t = clamp(dot(vW - uTrainA, ab) / dot(ab, ab), 0.0, 1.0); vec3 dv = uTrainA + ab * t - vW; float d2 = dot(dv, dv); tr = uTrainCol * max(dot(n, normalize(dv)) * 0.7 + 0.3, 0.0) / (1.0 + d2 * 0.09); }
  vec3 light = (amb + blk + tr + bounce) * mix(vec3(aoF) * vec3(0.96, 0.92, 1.03), vec3(1.0), ao) + sun * mix(aoF, 1.0, 0.6);
  // blossom keeps its pink: warm lantern and sunset light only brighten it, they do not turn it orange
  if (pat == 8 && pal.r > pal.b && pal.b > pal.g) light = mix(light, vec3(dot(light, vec3(0.3, 0.5, 0.2))) * vec3(1.05, 0.98, 1.0), 0.6);
  vec3 c = col * light;
#ifdef LOW
  if (gloss > 0.15 || pool > 0.0) {
#else
  if (gloss > 0.0 || pool > 0.0) {
#endif
    vec3 gn = pool > 0.5 ? normalize(vec3((vnoise(vW.xz * 2.0 + uTime * 0.3) - 0.5) * 0.05, 1.0, (vnoise(vW.zx * 2.0 - uTime * 0.25) - 0.5) * 0.05)) : n; vec3 r = reflect(V, gn);
    float fres = pow(1.0 - max(dot(-V, gn), 0.0), 4.0), sp = pow(max(dot(r, uSunDir), 0.0), 60.0) * seen; vec3 refl = skyColor(r) * (0.25 + 0.75 * sky) + blk * 0.5 + uSunCol * sp * 2.0;
    c = mix(c, refl, clamp(gloss * (0.15 + fres) + pool * (0.3 + 0.65 * fres) * (uReflOn > 1.5 ? 0.25 : 0.7 * min(uWet * 3.0, 1.0)), 0.0, 0.92));
  }
  if (em > 0.0) c += col * em * uEmGain;
  // ---- the air: haze that takes the colour of the sun when you look toward it ----
  float fd = vDist * uFogDensity, fog = 1.0 - exp(-fd * fd), ts = max(dot(V, uSunDir), 0.0), toSun = ts * ts * ts * ts * ts * ts * (1.0 - uNight); fog = max(fog, 1.0 - exp(-vDist * uFogDensity * 0.55 * exp(-max(vW.y - 5.0, 0.0) * 0.07)));
  fog = max(fog, smoothstep(uFade.x, uFade.y, length(vW.xz - uWorldC)));
  c = mix(c, uFogCol + uSunCol * toSun * 0.3, fog);
  vec3 shown = film(aces(c * uExposure));
#ifndef ENTITY
  // the wet street holds the lamps upside down: sharp in the pools, drawn out long on the stones between
  if (uReflOn > 1.5 && f == 2 && vPos.y > 3.9 && vPos.y < 4.1 && kind == 0 && pat != 7 && pat != 8) {
    vec2 rip = vec2(0.0); for (int k = 0; k < 2; k++) { vec2 g = vW.xz * 1.7 + float(k) * 7.3, ig = floor(g); float r1 = hash2(ig), r2 = hash2(ig + 9.0), age = fract(uTime * 1.1 + r1); vec2 o = fract(g) - 0.3 - 0.4 * vec2(r1, r2); float dl = length(o); rip += o / max(dl, 0.05) * smoothstep(0.05, 0.0, abs(dl - age * 0.42)) * (1.0 - age) * near; }
    vec2 suv = gl_FragCoord.xy / uScreen; suv.x = 1.0 - suv.x; suv += (vec2(vnoise(vW.xz * 2.2 + uTime * 0.4), vnoise(vW.zx * 2.2 - uTime * 0.3)) - 0.5) * mix(0.02, 0.006, pool) + rip * 0.012 * uWet; float smear = mix(0.045, 0.006, pool), jt = hash2(gl_FragCoord.xy); vec3 rc = vec3(0.0);
    
#ifdef HIGH
    for (int k = 0; k < 5; k++) rc += texture2D(tRefl, clamp(suv + vec2(0.0, (float(k) + jt - 2.5) * smear * 0.5), 0.002, 0.998)).rgb; rc *= 0.2;
#else
    for (int k = 0; k < 3; k++) rc += texture2D(tRefl, clamp(suv + vec2(0.0, (float(k) + jt - 1.5) * smear * 0.83), 0.002, 0.998)).rgb; rc *= 0.3333;
#endif
   
    float fr2 = pow(1.0 - max(-V.y, 0.0), 3.0), m = uWet * smoothstep(0.7, 1.0, vLit.x) * (1.0 - fog) * mix(0.24 + 0.4 * fr2, 0.5 + 0.42 * fr2, pool); shown = mix(shown, rc * vec3(0.86, 0.9, 1.0) + shown * 0.25, m) + length(rip) * 0.1 * uWet * (0.3 + dot(rc, vec3(0.5)));
  }
#endif
  gl_FragColor = vec4(shown, 1.0);
#ifdef GHOST
  gl_FragColor.a = 0.55;
#endif
}
`;

// transparent pass: glass and water
export const TRANS_FRAG = /* glsl */`
uniform vec4 uPal[96];
uniform float uTime;
uniform float uNight;
uniform float uBlockGain;
uniform float uFogDensity;
uniform float uExposure;
uniform vec3 uSkyAmb;
uniform vec3 uSunDir;
uniform vec3 uSunCol;
uniform vec3 uFogCol;
uniform vec3 uZenith;
uniform vec3 uHorizon;
uniform vec3 uMoonDir;
uniform float uWet;
uniform vec2 uWorldC;
uniform vec2 uFade;
uniform sampler2D tRefl;
uniform float uReflOn;
uniform vec2 uScreen;
varying vec3 vPos;
varying vec4 vLit;
varying float vAo;
varying float vId;
varying float vFace;
varying float vFlags;
varying float vDist;
varying vec3 vW;
${COMMON}
vec3 skyColor(vec3 d){ float e = clamp(d.y, 0.0, 1.0); return mix(uHorizon, uZenith, pow(e, 0.55)); }
void main(){
  int id = int(vId + 0.5);
  vec4 pal = uPal[id];
  int pat = int(pal.w + 0.5);
  int f = int(vFace + 0.5);
  vec3 n = f == 0 ? vec3(1,0,0) : f == 1 ? vec3(-1,0,0) : f == 2 ? vec3(0,1,0) : f == 3 ? vec3(0,-1,0) : f == 4 ? vec3(0,0,1) : vec3(0,0,-1);
  vec3 V = normalize(vPos - cameraPosition);
  float sky = vLit.x;
  vec3 blk = pow(vLit.yzw, vec3(2.0)) * uBlockGain;
  vec3 c; float a; float mirror = 0.0; vec2 distort = vec2(0.0);
  if (pat == 18) { // water: animated normal, fresnel sky, rippled reflections of nearby lights
    vec2 p = vPos.xz;
    float t = uTime;
    vec2 g = vec2(sin(p.x * 1.7 + t * 1.1) + sin(p.x * 0.6 - p.y * 1.3 + t * 0.7) * 0.6, cos(p.y * 1.9 + t * 0.9) + sin(p.y * 0.8 + p.x * 0.5 - t * 0.6) * 0.6);
    g += vec2(vnoise(p * 3.0 + t * 0.5), vnoise(p * 3.0 - t * 0.4)) - 0.5;
    if (uWet > 0.0) g += (vec2(vnoise(p * 9.0 + t * 4.0), vnoise(p * 9.0 - t * 4.0)) - 0.5) * 2.0 * uWet;
    vec3 wn = f == 2 ? normalize(vec3(g.x * 0.09, 1.0, g.y * 0.09)) : n;
    vec3 r = reflect(V, wn);
    float fres = 0.04 + 0.96 * pow(1.0 - max(dot(-V, wn), 0.0), 5.0);
    vec3 refl = skyColor(r);
    // streaky reflections of the lights that reach the water
    float streak = 0.55 + 0.45 * sin(p.y * 0.0 + (p.x * 0.3 + g.x * 2.0) * 3.0 + t * 0.8);
    vec3 lightRefl = blk * (1.4 + 1.2 * streak);
    vec3 body = pal.rgb * (uSkyAmb * (0.3 + 0.7 * sky) + blk * 0.5);
    float spec = pow(max(dot(r, uMoonDir), 0.0), 220.0) * (0.6 + uNight);
    c = mix(body, refl, fres * 0.9) + lightRefl * (0.35 + fres) + uSunCol * spec;
    a = mix(0.78, 0.95, fres);
    if (f == 2 && uReflOn > 0.5) { mirror = mix(0.45, 0.85, fres); distort = wn.xz * 0.35; c = mix(c, body + lightRefl * 0.25, mirror * 0.8); a = mix(a, 0.97, mirror); }
  } else { // glass: tinted, fresnel reflection, picks up light
    float fres = 0.08 + 0.92 * pow(1.0 - max(dot(-V, n), 0.0), 4.0);
    vec3 r = reflect(V, n);
    c = pal.rgb * (uSkyAmb * 0.6 + blk * 0.6) + skyColor(r) * fres * 0.8;
    a = 0.22 + 0.5 * fres;
  }
  float fd = vDist * uFogDensity;
  float fog = 1.0 - exp(-fd * fd);
  fog = max(fog, smoothstep(uFade.x, uFade.y, length(vPos.xz - uWorldC)));
  c = mix(c, uFogCol, fog);
  c = aces(c * uExposure);
  vec3 outc = pow(c, vec3(1.0 / 2.2));
  if (mirror > 0.0) {
    vec2 suv = gl_FragCoord.xy / uScreen + distort * 0.06;
    vec3 rc = texture2D(tRefl, vec2(1.0 - suv.x, suv.y)).rgb; // lookAt frame of the mirrored camera flips x
    outc = mix(outc, rc * vec3(0.78, 0.84, 0.92) + outc * 0.15, mirror * (1.0 - fog));
  }
  gl_FragColor = vec4(outc, a);
}
`;

export const SKY_VERT = /* glsl */`
varying vec3 vDir;
void main(){ vDir = normalize(position); vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.0); gl_Position = p.xyww; }
`;
export const SKY_FRAG = /* glsl */`
uniform vec3 uZenith; uniform vec3 uHorizon; uniform vec3 uGlow; uniform vec3 uSunDir; uniform vec3 uMoonDir; uniform vec3 uSunCol;
uniform float uStars; uniform float uNight; uniform float uExposure; uniform float uTime; uniform vec3 uFogCol; uniform float uSunVis;
varying vec3 vDir;
${COMMON}
void main(){
  vec3 d = normalize(vDir);
  float e = d.y;
  float k = pow(clamp(e, 0.0, 1.0), 0.55); vec3 c = mix(uHorizon, uZenith, k);
  c = mix(c, mix(uHorizon, uZenith, 0.5) * vec3(1.06, 0.94, 1.04), exp(-pow((k - 0.45) * 4.0, 2.0)) * 0.35); // the rose band between the two
  float sd = max(dot(d, uSunDir), 0.0), low = exp(-max(e, 0.0) * 5.0);
  c += uGlow * exp(-max(e, 0.0) * 9.0);
  // painted clouds: long flat strokes low down, heaped ones above, in three tones with a lit rim toward the sun
  if (e > 0.0) {
#ifdef LOW
    vec2 q = d.xz / (e + 0.14) * 1.15 + vec2(uTime * 0.0035, 0.0), to = normalize(uSunDir.xz + 0.0001) * 0.16; q += 0.42 * sin(q.yx * vec2(2.1, 1.3) + vec2(1.0, 4.0)) + 0.17 * sin(q.yx * 4.7 + 2.0); float a = vnoise(q * vec2(0.55, 1.15) + 1.0), b = vnoise(q * vec2(1.7, 3.1) + a * 2.0), m = a * 0.64 + b * 0.36, m2 = vnoise((q + to) * vec2(0.55, 1.15) + 1.0) * 0.64 + b * 0.36;
#else
    vec2 q = d.xz / (e + 0.14) * 1.15 + vec2(uTime * 0.0035, 0.0); float w = vnoise(q * 0.7 + 3.0), a = vnoise(q * vec2(0.55, 1.15) + w * 1.3), b = vnoise(q * vec2(1.7, 3.1) + w * 2.0), g = vnoise(q * vec2(5.3, 8.7) + b); float m = a * 0.58 + b * 0.29 + g * 0.13;
    vec2 to = normalize(uSunDir.xz + 0.0001) * 0.16; float m2 = vnoise((q + to) * vec2(0.55, 1.15) + w * 1.3) * 0.58 + vnoise((q + to) * vec2(1.7, 3.1) + w * 2.0) * 0.29 + g * 0.13;
#endif
    float body = smoothstep(0.52, 0.565, m) * smoothstep(0.0, 0.1, e) * (1.0 - 0.5 * smoothstep(0.5, 1.0, e)), core = smoothstep(0.585, 0.62, m), lit = smoothstep(0.0, 0.05, m - m2) * (0.4 + 0.6 * uSunVis);
    vec3 dark = mix(c, uFogCol * 0.8 + uZenith * 0.25, 0.7), mid = mix(c, uHorizon * vec3(1.0, 0.9, 0.95), 0.55) * 0.98, hi = uHorizon * 0.75 + uSunCol * (0.24 + 0.5 * pow(sd, 3.0)) * uSunVis + vec3(0.02);
    c = mix(c, mix(mix(mid, dark, core), hi, lit * (1.0 - 0.3 * uNight)), body * mix(0.88, 0.5, uNight));
  }
  c += uSunCol * (smoothstep(0.9993, 0.9996, sd) * 5.0 + pow(sd, 90.0) * 0.7 + pow(sd, 10.0) * 0.28) * uSunVis;
  // moon with a soft halo
  float md = max(dot(d, uMoonDir), 0.0);
  float disc = smoothstep(0.99955, 0.9997, md);
  vec3 moonC = vec3(1.0, 0.96, 0.86) * disc * (0.9 + 0.2 * vnoise(d.xy * 400.0)) * uNight * 1.6;
  c += moonC + vec3(0.55, 0.6, 0.8) * pow(md, 60.0) * 0.25 * uNight;
  // stars, fading toward the light-polluted horizon
  vec3 sp = d * 220.0; vec3 cell = floor(sp);
  float st = hash3(cell);
  if (st > 0.985 && e > 0.05) {
    vec3 cp = cell + 0.5 + (vec3(hash3(cell + 1.0), hash3(cell + 2.0), hash3(cell + 3.0)) - 0.5) * 0.6;
    float dd = length(sp - cp);
    float tw = 0.7 + 0.3 * sin(uTime * 2.0 + st * 100.0);
    c += vec3(0.9, 0.92, 1.0) * smoothstep(0.35, 0.0, dd) * uStars * tw * smoothstep(0.05, 0.4, e) * (st - 0.985) * 66.0;
  }
  // distant skyline silhouette with a few lit windows
  float az = atan(d.z, d.x);
  float bx = floor(az * 60.0);
  float bh = 0.015 + 0.06 * pow(hash2(vec2(bx, 3.0)), 2.0) + 0.03 * vnoise(vec2(az * 8.0, 1.0));
  if (e < bh && e > -0.2) {
    vec3 sil = mix(uFogCol, mix(uFogCol, uZenith, 0.35) * 0.8, smoothstep(0.0, 0.05, e));
    vec2 wc = vec2(az * 520.0, e * 520.0);
    float win = step(0.86, hash2(floor(wc))) * step(0.3, fract(wc.x)) * step(0.3, fract(wc.y)) * smoothstep(0.35, 0.85, uNight) * smoothstep(0.0, 0.02, e);
    sil += vec3(1.0, 0.75, 0.45) * win * 0.5;
    c = mix(c, sil, 0.9);
  }
  if (e < 0.0) c = mix(c, uFogCol, smoothstep(0.0, -0.05, e));
  c = aces(c * uExposure);
  gl_FragColor = vec4(pow(c, vec3(1.0 / 2.2)), 1.0);
}
`;

// ---- post: bright pass, blur chain, composite (bloom-lite, tilt-shift, vignette) ----
export const POST_VERT = /* glsl */`
varying vec2 vUv;
void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }
`;
export const BRIGHT_FRAG = /* glsl */`
uniform sampler2D tSrc; uniform vec2 uTexel; uniform float uThreshold;
varying vec2 vUv;
void main(){
  vec3 c = vec3(0.0);
  c += texture2D(tSrc, vUv + uTexel * vec2(-1.0, -1.0)).rgb; c += texture2D(tSrc, vUv + uTexel * vec2(1.0, -1.0)).rgb;
  c += texture2D(tSrc, vUv + uTexel * vec2(-1.0, 1.0)).rgb; c += texture2D(tSrc, vUv + uTexel * vec2(1.0, 1.0)).rgb;
  c *= 0.25;
  float l = max(c.r, max(c.g, c.b));
  float k = smoothstep(uThreshold, uThreshold + 0.25, l);
  gl_FragColor = vec4(c * k, 1.0);
}
`;
export const DOWN_FRAG = /* glsl */`
uniform sampler2D tSrc; uniform vec2 uTexel;
varying vec2 vUv;
void main(){
  vec3 c = texture2D(tSrc, vUv).rgb * 4.0;
  c += texture2D(tSrc, vUv + uTexel * vec2(-1.0, -1.0)).rgb; c += texture2D(tSrc, vUv + uTexel * vec2(1.0, -1.0)).rgb;
  c += texture2D(tSrc, vUv + uTexel * vec2(-1.0, 1.0)).rgb; c += texture2D(tSrc, vUv + uTexel * vec2(1.0, 1.0)).rgb;
  gl_FragColor = vec4(c / 8.0, 1.0);
}
`;
export const UP_FRAG = /* glsl */`
uniform sampler2D tSrc; uniform sampler2D tAdd; uniform vec2 uTexel;
varying vec2 vUv;
void main(){
  vec3 c = vec3(0.0);
  c += texture2D(tSrc, vUv + uTexel * vec2(-1.0, 0.0)).rgb * 2.0; c += texture2D(tSrc, vUv + uTexel * vec2(1.0, 0.0)).rgb * 2.0;
  c += texture2D(tSrc, vUv + uTexel * vec2(0.0, -1.0)).rgb * 2.0; c += texture2D(tSrc, vUv + uTexel * vec2(0.0, 1.0)).rgb * 2.0;
  c += texture2D(tSrc, vUv + uTexel * vec2(-1.0, -1.0)).rgb; c += texture2D(tSrc, vUv + uTexel * vec2(1.0, -1.0)).rgb;
  c += texture2D(tSrc, vUv + uTexel * vec2(-1.0, 1.0)).rgb; c += texture2D(tSrc, vUv + uTexel * vec2(1.0, 1.0)).rgb;
  gl_FragColor = vec4(c / 12.0 + texture2D(tAdd, vUv).rgb, 1.0);
}
`;
// shafts: the bright sky smeared away from the sun, at an eighth of the picture's size
export const SHAFT_FRAG = /* glsl */`
uniform sampler2D tWide; uniform vec4 uShaft; uniform float uAspect; uniform vec3 uShaftCol; varying vec2 vUv;
void main(){
  vec2 st = (uShaft.xy - vUv) / 14.0, p = vUv + st * 0.5, dd = (uShaft.xy - vUv) * vec2(uAspect, 1.0); vec3 s = vec3(0.0); float w = 1.0;
  for (int i = 0; i < 12; i++) { s += texture2D(tWide, clamp(p, 0.002, 0.998)).rgb * w; p += st; w *= 0.94; }
  gl_FragColor = vec4(s * 0.085 * uShaftCol * uShaft.z * exp(-dot(dd, dd) * 0.9), 1.0);
}
`;
export const COMP_FRAG = /* glsl */`
uniform sampler2D tScene; uniform sampler2D tBloom; uniform sampler2D tBlur; uniform sampler2D tWide;
uniform float uBloom; uniform float uTilt; uniform float uFocus; uniform float uVignette; uniform vec2 uTexel; uniform float uGrain; uniform float uFrame; uniform sampler2D tShaft;
varying vec2 vUv;
float gh(vec2 p){ vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
void main(){
  vec3 c = texture2D(tScene, vUv).rgb;
  if (uTilt > 0.0) {
    float k = clamp(abs(vUv.y - uFocus) * 2.6 - 0.25, 0.0, 1.0) * uTilt;
    if (k > 0.0) {
      vec3 b = vec3(0.0);
      for (int i = 0; i < 8; i++) { float a = float(i) * 0.785398; b += texture2D(tBlur, vUv + vec2(cos(a), sin(a)) * uTexel * 3.0 * k).rgb; }
      c = mix(c, b / 8.0, smoothstep(0.0, 0.6, k));
    }
  }
  // lamps bloom, and bleed a little red into the film round their edges
  vec3 bl = texture2D(tBloom, vUv).rgb * 0.25, wd = texture2D(tWide, vUv).rgb; bl += wd * vec3(0.3, 0.14, 0.09);
  bl += texture2D(tShaft, vUv).rgb; // shafts of sun, painted small
  c = 1.0 - (1.0 - c) * (1.0 - min(bl * uBloom, vec3(0.95)));
  // the print: shadows lean to violet, lights to straw, the blacks never quite close
  float l = dot(c, vec3(0.3, 0.59, 0.11)); c = mix(vec3(l), c, 0.93); c += vec3(0.012, 0.004, 0.022) * (1.0 - smoothstep(0.0, 0.45, l)); c *= mix(vec3(1.0), vec3(1.025, 1.0, 0.95), smoothstep(0.4, 1.0, l));
  vec2 q = vUv - 0.5; c *= 1.0 - uVignette * dot(q, q) * 1.6;
  float gr = gh(gl_FragCoord.xy + uFrame * 7.31) + gh(gl_FragCoord.yx + 41.0 + uFrame * 3.17) - 1.0; c += gr * uGrain * (0.35 + 0.65 * (1.0 - abs(l * 2.0 - 0.9)));
  gl_FragColor = vec4(c, 1.0);
}
`;
