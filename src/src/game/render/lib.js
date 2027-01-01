// Shared uniforms, light maths and materials for the REDLINE world. Real geometry, no bent space: the road is where it looks.
// The city is lit without real-time lights: street lamps repeat at a known spacing, so any surface that knows its
// place on the road (s, x) can work out how much lamplight falls on it, and the wet road can work out its reflection.
import * as THREE from 'three';
import { isPhone } from '../config.js';
import { SUN, SUN_U } from './sun.js';
import { AIR, AIR_U } from './air.js';
import { RELIEF, RELIEF_U } from './relief.js';
import { COAT_U } from './coat.js';
import { NIGHT, NIGHT_U } from './night.js';
import { ENV_U } from './env.js';
import { GAS_U, SKY } from './light-air.js';

export const U = {
  uTime: { value: 0 },
  uFog: { value: new THREE.Color('#0a0d1e') },
  uFogTop: { value: new THREE.Color('#141c40') },
  uFogD: { value: 0.0016 },
  uAmb: { value: new THREE.Color('#1a2040') },
  uGlowC: { value: new THREE.Color('#ff7a4a') },
  uHeadP: { value: new THREE.Vector3() },
  uHeadD: { value: new THREE.Vector3(0, 0, -1) },
  uHeadI: { value: 1 }, uHigh: { value: 0 }, // uHigh: main beam, for a road without lamps
  uWet: { value: 0.55 },
  // police: the four nearest light bars (xyz, strength) with where the red and the blue lamp point (xz, xz), and the helicopter's lamp
  uCopP: { value: [0, 1, 2, 3].map(() => new THREE.Vector4()) },
  uCopD: { value: [0, 1, 2, 3].map(() => new THREE.Vector4(1, 0, -1, 0)) },
  uHeliP: { value: new THREE.Vector3() }, uHeliD: { value: new THREE.Vector3(0, -1, 0) }, uHeliI: { value: 0 },
  uRain: { value: 0 },          // how hard it is raining on the road (rings in the puddles)
  uDay: { value: 0 },           // 0 night .. 1 sunrise
  uDark: { value: new THREE.Vector4() }, // the race of light puts out the lamps of the city (dress.js): x, z of the middle, radius, how much. Dark inside the radius; below zero: lit inside it and dark beyond. how much 0 = the city as it is, to the dot
  uRows: { value: new THREE.Vector3(0, 0, 1e9) }, // and those of the garage: x, z, radius. Whatever lies farther out is black. 1e9 = nothing is
  uMastL: { value: 1e6 },       // a circuit's lap length: its floodlight masts are counted from the line, see MASTS
  uDeep: { value: 1 },          // how much of the city's light the sky holds: 1 downtown, less out at the circuit and over the bay
  uCity: { value: 1 },          // how tall the painted skyline stands: 1 downtown, 0.3 a country town
  uWin: { value: [new THREE.Color(), new THREE.Color(), new THREE.Color(), new THREE.Color()] },
  uSunD: { value: new THREE.Vector3(0, 0.15, -1) },   // where the low sun stands, and its light: black except in the Outrun sky
  uSunC: { value: new THREE.Color(0, 0, 0) },
  tAir: { value: null }, uAirBox: { value: new THREE.Vector4(1e7, 1e7, 1, 1) }, uAir: { value: 0 },   // coloured light hanging in the haze, see Air below
  ...SUN_U, ...AIR_U, ...RELIEF_U, ...COAT_U, ...NIGHT_U, ...ENV_U, ...GAS_U, // the effects of the ladder, each with a file of its own. uFx*: how much of it is there, 0..1. engine.js sets them once a picture (ladder.js)
};
/**
 * THE AIR. Every bright sign, lamp or landmark leaves its colour in the haze round it and on the walls and the road near it. While a map
 * is being built, say where the light is; it is boiled down to one small picture of the map from above, which fogged() and airAt() read:
 *   air.add(x, y, z, radius, colour, k)   y: height of the light. radius in metres (20 a shop sign, 60 a big screen, 150 the Tower).
 *                                         colour: hex or [r, g, b]. k: 1 = a street full of signs, 0.2 = one sign
 *   air.bake()                            once, when everything is placed. tokyo/index.js does it
 * In a shader of your own that includes COMMON: fogged() already has it; `light += airAt(worldPosition)` puts it on a surface.
 */
export class Air {
  constructor([x, z, w, d], cell = 10) { this.box = [x, z, w, d]; this.W = Math.ceil(w / cell); this.H = Math.ceil(d / cell); this.a = new Float32Array(this.W * this.H * 4); this.c = new THREE.Color(); }
  add(x, y, z, radius, colour, k = 1) {
    const { box, W, H, a, c } = this, sx = box[2] / W, sz = box[3] / H, cx = (x - box[0]) / sx, cz = (z - box[1]) / sz, r = Math.max(radius, sx * 1.2) * 1.8; if (Array.isArray(colour)) c.setRGB(...colour); else c.set(colour);
    for (let j = Math.max(0, Math.floor(cz - r / sz)); j <= Math.min(H - 1, cz + r / sz); j++) for (let i = Math.max(0, Math.floor(cx - r / sx)); i <= Math.min(W - 1, cx + r / sx); i++) {
      const u = (i + 0.5 - cx) * sx, v = (j + 0.5 - cz) * sz, q = (u * u + v * v) / (r * r); if (q >= 1) continue; const e = k * (1 - q) * (1 - q) * (1 - q), n = (j * W + i) * 4, l = e * (c.r + c.g + c.b);
      a[n] += c.r * e; a[n + 1] += c.g * e; a[n + 2] += c.b * e; a[n + 3] += l * y;
    }
  }
  /** was: what it gave before, when a town comes in two parts. Gives back a function that puts the light into that drawing */
  bake(was) { const g = this.baking(was); let r; do r = g.next(); while (!r.done); return r.value; }
  /** the same a few rows at a time, for a map that is built while somebody drives */
  *baking(was) {
    const { a, W, H, box } = this, o = new Uint16Array(a.length), half = THREE.DataUtils.toHalfFloat;
    for (let n = 0; n < a.length; n += 4) { if (n % 65536 === 65532) yield; if (!a[n] && !a[n + 1] && !a[n + 2]) continue; /* dark: nothing to work out */ const l = a[n] + a[n + 1] + a[n + 2], soft = 1 / (1 + l * 0.34), g = l / 3, rich = 1 + 0.45 * (1 - 1 / (1 + l * 0.5)); for (let k = 0; k < 3; k++) o[n + k] = half(Math.max(0, g + (a[n + k] - g) * rich) * soft); o[n + 3] = half(l > 1e-5 ? a[n + 3] / l : 0); } // many signs in one place get richer, not white
    if (was) return () => { was.tex.image.data.set(o); was.tex.needsUpdate = true; };
    const t = new THREE.DataTexture(o, W, H, THREE.RGBAFormat, THREE.HalfFloatType); t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true;
    return { tex: t, box };
  }
}
/** the haze of the place you are in: what bake() gave, or nothing */
export const setAir = (a) => { U.tAir.value = a?.tex || null; U.uAirBox.value.set(...(a?.box || [1e7, 1e7, 1, 1])); };
export const LAMP_H = 8.4, TUBE_H = 5.3;

/** a phone's card gets the short form of every shader: whatever stands behind #ifndef LEAN is not even in it */
export const LEAN = isPhone();
/** in front of COMMON in a vertex shader (rain.js), where gl_FragCoord and dFdx do not exist */
export const VERTEX = '\n#define VERTEX\n';
export const COMMON = /* glsl */ `${LEAN ? '\n#define LEAN' : ''}
uniform vec3 uFog, uFogTop, uAmb, uGlowC, uHeadP, uHeadD, uRows; uniform vec4 uDark;
uniform float uTime, uFogD, uHeadI, uHigh, uWet, uDay, uAir, uRain, uAirMost; uniform sampler2D tAir; uniform vec4 uAirBox; uniform vec3 uSunD, uSunC;
float spow(float a, float b){ return pow(max(a, 1e-6), b); }
vec3 spow(vec3 a, vec3 b){ return pow(max(a, vec3(1e-6)), b); }
float sq(float a){ return a * a; }
float h11(float p){ p = fract(p * .1031); p *= p + 33.33; p *= p + p; return fract(p); }
float h21(vec2 p){ vec3 p3 = fract(vec3(p.xyx) * .1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h21(i), h21(i+vec2(1,0)), f.x), mix(h21(i+vec2(0,1)), h21(i+vec2(1,1)), f.x), f.y); }
float agg(vec2 p, float px){ return .5 + (vn(p * 30.) - .5) * .9 * (1. - smoothstep(.3, .9, px * 30.)) + (vn(p * 78. + 7.) - .5) * .8 * (1. - smoothstep(.3, .9, px * 78.)); } // the stones in asphalt, round and no smaller than a dot of the picture (px metres). It was squares of four centimetres, and looked like a small picture blown up
/* the same noise on a band that closes: n cells round the sky, so no seam where south meets itself */
float vw(vec2 p, float n){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); float a = mod(i.x, n), b = mod(i.x + 1., n); return mix(mix(h21(vec2(a, i.y)), h21(vec2(b, i.y)), f.x), mix(h21(vec2(a, i.y + 1.)), h21(vec2(b, i.y + 1.)), f.x), f.y); }
// how much of its light a lamp at p still gives (uDark, dress.js), 0..1
float lampOn(vec3 p){ return 1. - uDark.w * abs(smoothstep(-30., 0., length(p.xz - uDark.xy) - abs(uDark.z)) - step(0., uDark.z)); }
// the coloured light that signs and lamps leave in the air at a place
vec3 airAt(vec3 p){
  vec2 m = (p.xz - uAirBox.xy) / uAirBox.zw; if (uAir < .5 || m.x < 0. || m.y < 0. || m.x > 1. || m.y > 1.) return vec3(0.);
  vec4 a = textureLod(tAir, m, 0.); float h = p.y - a.a; return a.rgb * exp(-sq(h / (h > 0. ? 26. : 15.))) * lampOn(p);
}
// the same light where it lands on a wall: only a wall that looks at the light gets it, and it is gone a few floors up
vec3 airOn(vec3 p, vec3 n){
  vec2 m = (p.xz + n.xz * 9. - uAirBox.xy) / uAirBox.zw; if (uAir < .5 || m.x < 0. || m.y < 0. || m.x > 1. || m.y > 1.) return vec3(0.);
  vec4 a = textureLod(tAir, m, 0.); float h = p.y - a.a; return mix(vec3(dot(a.rgb, vec3(.33))), a.rgb, .6) * exp(-sq(h / (h > 0. ? 13. : 15.))) * lampOn(p);
}
// what of it lies between the lens and here
vec3 airGlow(vec3 wp){
  if (uAir < .5) return vec3(0.);
  vec3 v = wp - cameraPosition; float d = length(v), L = min(d, 420.); v /= max(d, .01); vec3 s;
  if (uAir < 1.5) s = airAt(cameraPosition + v * L * .6);
  else { s = airAt(cameraPosition + v * L * .3) * .42 + airAt(cameraPosition + v * L * .75) * .58; if (uAir > 2.5) s = s * .6 + airAt(cameraPosition + v * L * .95) * .2 + airAt(cameraPosition + v * L * .5) * .2; }
  return s * max(0., L - 14.) * uFogD * .5;
}
// a low sun on an edge: bright round the outline of whatever stands against it
vec3 sunOn(vec3 n, vec3 V){ float e = 1. - abs(dot(n, V)); return uSunC * (.55 * max(0., dot(n, uSunD)) + 1.5 * e * e * e * smoothstep(-.35, .5, dot(n, uSunD)) * (.3 + .7 * max(0., dot(-V, uSunD)))); }
// rings where drops land in standing water: which way the surface tips (xy) and how sharply (z)
vec3 rings(vec2 p){ vec3 o = vec3(0.); for (int i = 0; i < 3; i++) { float fi = float(i); vec2 q = p * (1.15 + .5 * fi) + fi * 7.3, c = floor(q); float s = h21(c + fi * 13.), t = uTime * (1.05 + .5 * s) + s * 9., k = floor(t), f = t - k;
  vec2 d = fract(q) - .5 - (vec2(h21(c + k * 1.7), h21(c + k * 2.9 + 4.)) - .5) * .5; float r = length(d), e = r - f * .46; float w = sin(clamp(e * 62., -6.283, 3.1416)) * smoothstep(.11, .0, abs(e)) * (1. - f) * smoothstep(.0, .06, f); o += vec3(d / max(r, .02) * w, abs(w)); } return o; }
${SUN}${AIR}
vec3 fogged(vec3 col, vec3 wp){
  vec3 v = wp - cameraPosition; float d = length(v), k = uFogD * d;
  k *= airThick(wp, v, d);                                          // AIR
  float f = 1. - exp(-k*k - k*.35); f *= 1. - uAirMost * f * f;      // uAirMost: in the world of light the farthest outline still stands there (light-air.js). Nought everywhere else
  vec3 fc = mix(uFog, uFogTop, clamp(v.y / max(d, 1.) * 3.2 + .1, 0., 1.));
  fc += uSunC * .34 * spow(max(0., dot(v / max(d, 1.), uSunD)), 5.);
  fc = airTint(fc, v / max(d, .01), d);                             // AIR
  col = mix(col, fc, f) + airGlow(wp) * airLit(); if (uRows.z < 1e8) col *= smoothstep(uRows.z, uRows.z - 6., length(wp.xz - uRows.xy)); return col;
}
// what may stand out of the haze from a kilometre off (haze: how much of it it takes) still has its feet in the mist
vec3 landmark(vec3 col, vec3 wp, float haze){ vec3 f = fogged(col, wp); return mix(col, f, max(haze, min(.92, gMist * 1.3))); } // AIR
// the player's headlights on any surface: two lamps on dipped beam. uHeadP is between them, uHeadD level with the car. A flat cut-off at lamp
// height, a wide spread at the kerbs, and a hot stretch from 20 to 60 m, where it shows past the car from behind
float headlight(vec3 wp, vec3 n){
  vec3 v = wp - uHeadP; float z = dot(v, uHeadD); if (uHeadI <= 0. || z < .4 || z > 130. + 70. * uHigh) return 0.;
  vec3 r = normalize(vec3(-uHeadD.z, 0., uHeadD.x)), u = cross(r, uHeadD); float x = dot(v, r), e = dot(v, u) / z;
  float w = .8 + z * .075, a = (x - .62) / w, b = (x + .62) / w, hot = .5 * (exp(-a * a) + exp(-b * b));
  float wide = exp(-sq(x / (1.7 + z * .5)));
  float beam = hot * .62 * smoothstep(2., 24., z) * smoothstep(130. + 70. * uHigh, 34. + 26. * uHigh, z) + wide * (.8 + .5 * uHigh) * smoothstep(.2, 3., z) / (1. + z * z * .009);
  float cut = smoothstep(.008 + .03 * uHigh, -.004, e);
  beam = beam * cut + wide * (1. - cut) * (.07 + .1 * uHigh) * smoothstep(.55, .0, e) * smoothstep(110., 20., z); // what leaks over the top finds signs, and rock on the mountain (uHigh: main beam, where no lamp helps)
  return uHeadI * beam * (.35 + .65 * max(0., dot(-v, n)) / length(v));
}
// a mountain has almost no lamps: a cold moon on whatever faces it, faint under the cedars, and a little of your own light on what is beside the car
vec3 moonOn(vec3 wp, vec3 n){
  vec3 q = wp - uHeadP + uHeadD * 1.2; float wood = smoothstep(260., 170., length(wp.xz - vec2(-390., 950.)));
  return vec3(.5, .64, 1.) * (.13 * max(0., dot(n, uSunD)) + .035) * (1. - .7 * wood) * (1. - uDay) * (1. - min(1., uSunC.r)) + vec3(1., .93, .82) * uHeadI * .16 * exp(-dot(q, q) / 90.); }
// police lamps turning past, and the light from above. Multiply by the colour of whatever it falls on
uniform vec4 uCopP[4], uCopD[4]; uniform vec3 uHeliP, uHeliD; uniform float uHeliI;
vec3 beacons(vec3 wp, vec3 n){
  vec3 c = vec3(0.);
  for (int i = 0; i < 4; i++) {
    vec4 p = uCopP[i], q = uCopD[i]; vec3 v = wp - p.xyz; float d2 = dot(v, v); if (p.w > 0. && d2 <= 4900.) {
    float d = sqrt(d2); vec2 h = v.xz / max(length(v.xz), .05);
    float a = max(0., dot(h, q.xy)), b = max(0., dot(h, q.zw)); a *= a; a *= a * a; b *= b; b *= b * b;
    c += p.w * (.3 + .7 * max(0., dot(-v, n) / max(d, .1))) * smoothstep(70., 15., d) * 60. / (60. + d2) * (vec3(1., .035, .05) * (a + .05) + vec3(.05, .16, 1.) * (b * 1.3 + .05)); }
  }
  if (uHeliI > 0.) { vec3 v = wp - uHeliP; float d = length(v); v /= max(d, .1); float k = dot(v, uHeliD); c += vec3(.84, .92, 1.) * uHeliI * (smoothstep(.9972, .9982, k) * .3 + smoothstep(.985, .9985, k) * .035) * (.35 + .65 * max(0., dot(-v, n))); }
  return c;
}
`;

/** The floodlights of a circuit: a mast every 60 m, left and right in turn, the first on the left at the line (suzuka/trackside.js puts them up). Each
 *  lays one pool, so the light rises and falls along the lap. masts(s, u): 0 in the dark between .. 1 under one; u = -1 left edge .. 1 right edge,
 *  further out on the grass. The same pattern falls on the asphalt, the kerbs, the verges and, through mastAt, the cars */
export const MASTS = /* glsl */ `
uniform float uMastL;
float masts(float s, float u){
  float e = 0., k = floor(s / 60.); for (int i = 0; i < 2; i++) { float m = k + float(i), at = m * 60.; if (at > uMastL - 20.) { at = uMastL; m = 0.; } // past the last one comes the first again
    float side = mod(m, 2.) * 2. - 1.; e += exp(-sq((s - at) / 13.)) * (1. + .2 * clamp(side * u, -1.6, 1.6)); if (m < 1. && i == 0 && at > 1.) break; }
  return min(e, 1.3); }`;
export const mastAt = (s, u, L) => { let e = 0; for (const k of [Math.floor(s / 60), Math.floor(s / 60) + 1]) { const last = k * 60 > L - 20, side = last || k % 2 === 0 ? -1 : 1, d = (s - (last ? L : k * 60)) / 13; e = Math.max(e, Math.exp(-d * d) * (1 + 0.2 * Math.max(-1.6, Math.min(1.6, side * u)))); } return e; };
/** what the ground gets of it: never dark between two masts, well lit under one */
export const FLOOD = [0.45, 0.86];

/** how much of the haze a landmark takes: a number, not a word in the shader, or every one of them would be a shader of its own. The same number is the same object (bundle.js) */
const hazes = new Map(), hazeOf = (v) => { if (!hazes.has(v)) hazes.set(v, { value: v }); return hazes.get(v); };
const base = (o) => new THREE.ShaderMaterial({ ...o, uniforms: { ...U, ...(o.uniforms || {}) } });

// ---------------------------------------------------------------- the road
export const roadUniforms = { tMirror: { value: null }, uMirror: { value: 0 }, uMirrorM: { value: new THREE.Matrix4() }, uMirrorY: { value: 0 }, uFlood: { value: 0 }, uRace: { value: 1 }, uRush: { value: 0 } }; // uFlood 1 = a racing circuit: even white light from tall masts, and only the paint a circuit has
export function roadMaterial() {
  return base({
    uniforms: roadUniforms,
    vertexShader: /* glsl */ `
      attribute vec2 aP;    // x across, s along
      attribute vec4 aW;    // left edge, right edge, lane half width, lamp spacing
      attribute vec4 aL;    // tunnel, alley (-1 = link road), kerb left, kerb right
      attribute vec3 aT;    // lamp colour
      varying vec2 vP; varying vec4 vW; varying vec4 vL; varying vec3 vT; varying vec3 vWp; varying vec3 vNn; attribute vec2 aD; varying vec2 vD;
      void main(){ vD = aD; vP = aP; vW = aW; vL = aL; vT = aT; vNn = normal; vWp = position; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }`,
    fragmentShader: /* glsl */ `
      ${COMMON}
      ${RELIEF}
      ${NIGHT}
      ${MASTS}
      uniform sampler2D tMirror; uniform float uMirror, uFlood, uRace, uRush; uniform mat4 uMirrorM;
      varying vec2 vP; varying vec4 vW; varying vec4 vL; varying vec3 vT; varying vec3 vWp; varying vec3 vNn; varying vec2 vD;
      float line(float x, float w, float aa){ return 1. - smoothstep(w - aa, w + aa, abs(x)); }
      float lampE(vec2 d, float h){ float q = h*h / (h*h + dot(d, d)); return q*q; }
      void main(){
        float x = vP.x, s = vP.y, wl = vW.x, wr = vW.y, wb = vW.z, G = vW.w;
        float alley = max(vL.y, 0.), flood = uFlood * step(-.5, vL.y), tubeG = vL.y < -.5 ? 10. : 9.; // alley -1 = a link road between two maps: its own lamps wherever it is
        float aa = max(fwidth(x), .004), as = max(fwidth(s), .004);
        vec3 V = normalize(cameraPosition - vWp), N = normalize(vNn), Ng = N; // Ng: the road without its stones, what a shadow is asked with
        float dist = length(cameraPosition - vWp);
        // asphalt: fine grain up close, long polished wheel tracks, patches, joints
        float grain = mix(agg(vP, aa), .5 + (vn(vP * vec2(34., .9)) - .5) * .6 * (1. - smoothstep(.3, .9, aa * 34.)) + (vn(vP * vec2(83., 1.6) + 5.) - .5) * .5 * (1. - smoothstep(.3, .9, aa * 83.)), uRush); // at speed the stones run into lines, as they do for an eye or a film
        float blot = vn(vP * vec2(.55, .13)), blot2 = vn(vP * vec2(.22, .03) + 9.);
        float track = 0.; for (int i = 0; i < 4; i++) { float c = (float(i) - 1.5) * wb * .5; track += exp(-sq((abs(x - c) - .8) * 2.4)); }
        vec3 alb = vec3(.036, .037, .044) * (.72 + .36 * blot + .24 * grain) * (1. - .28 * track);
        if (flood > .5) { float turn = max(vL.z, vL.w); alb *= 1. - .3 * exp(-sq((x - mix(wb * .3 * sin(s * .009), (vL.w - vL.z) * wb * .5, turn)) / 2.3)) * (.7 + .3 * turn); } // where the tyres go the rubber lies dark: across the straight, tight to the kerb in a corner
        float joint = vL.x < .5 && G > -.5 && flood < .5 ? line(mod(s + 9., 18.) - 9., .05, as) * smoothstep(120., 30., dist) : 0.;
        // The ground that goes by. Whatever runs along the road looks the same however fast you go, so the eye takes its speed from what lies across it: mended places as wide as a lane, each a shade darker or
        // paler than the road, with a seam of tar round it and an end you cross, and soft blotches of two metres. A shade and no more: twice as dark, a mend is a rug, or a hole. In the wet they break the mirror too
        float nigh = smoothstep(75., 25., dist), blotch = vn(vP * vec2(.9, .47) + 31.), mend = 0., tone = 0., seam = 0.; { vec2 z = vec2(3.4, 13.), q = vP / z + vec2(.5, 0.); q.y += h11(floor(q.x) + 7.) * 9.; vec2 id = floor(q); float r = h21(id + 3.1), r2 = h21(id + 8.7);
          if (r > .55) { vec2 d = abs((fract(q) - .5) * z) - vec2(1.05 + .5 * r2, .9 + 4.6 * fract(r2 * 7.7)) + (vn(vP * 2.3 + 5.) - .5) * .07; mend = smoothstep(aa + .04, -aa - .04, d.x) * smoothstep(as + .04, -as - .04, d.y); tone = r2 > .45 ? -.2 : .2; seam = max(line(d.x, .018, aa) * step(d.y, 0.), line(d.y, .018, as) * step(d.x, 0.)); } }
        mend *= smoothstep(140., 60., dist) * (1. - .6 * flood); seam *= smoothstep(45., 15., dist) * (1. - .7 * flood); float worn = (blotch - .5) * nigh * (1. - .5 * flood);
        alb *= (1. - .5 * joint) * (1. - .3 * seam) * (1. + tone * mend) * (1. + .8 * worn);
        // paint: solid edges, dashed lanes. Kept bright: this is what you steer by
        float dash = smoothstep(-as, as, abs(mod(s, 12.) - 6.) - 3.8);
        float far = smoothstep(500., 120., dist);
        // where a side road comes in, the lap is eight metres wider from one step to the next: no line slantwise across the join
        vec2 gs = vec2(dFdx(s), dFdy(s)), gl = vec2(dFdx(wl), dFdy(wl)), gr = vec2(dFdx(wr), dFdy(wr)); float steep = 4. * dot(gs, gs);
        float edge = line(x + wl - .32, .085, aa) * step(dot(gl, gl), steep) + line(x - wr + .32, .085, aa) * step(dot(gr, gr), steep);
        float lanes = (line(x, .06, aa) + line(x - wb * .5, .06, aa) + line(x + wb * .5, .06, aa)) * dash * far;
        float open = smoothstep(14.5, 17., wb);                      // a square (the wide bend in Ginza is still a street): no lanes, no edge, flooded with light from the screens round it
        float pass = step(G, -.5);                                    // the mountain road: one yellow line down the middle, and light that was worked out beforehand
        lanes = mix(lanes, line(x, .075, aa) * smoothstep(420., 90., dist), pass); edge *= 1. - .35 * pass * smoothstep(.35, .7, blot);
        lanes *= (1. - alley) * (1. - open) * (1. - flood); edge *= 1. - open;
        float town = step(vL.z, -.5) * step(vL.w, -.5) * (1. - open); vec3 inkC = vec3(.62, .61, .57); // kerb -1 = a street in town
        if (town > .5) { // a hatched island in the middle where there is room, a lane each way, a bus lane, and blue arrows for bicycles along the kerb
          float ax = abs(x), hb = clamp((wb - 6.6) * .35, 0., 1.), strip = clamp((wb - 5.5) * .32, .35, 1.3), l1 = hb + (wb - hb - strip) * .5, l2 = wb - strip, own = smoothstep(500., 120., dist), wear = .55 + .45 * smoothstep(.2, .6, vn(vP * vec2(1.7, .8)) + .25 * blot);
          float mid = hb > .2 ? line(ax - hb, .07, aa) + step(ax, hb) * smoothstep(.13 + as + aa, .13, abs(mod(s + x * 1.1, 1.5) - .75)) * .8 * smoothstep(130., 40., dist) : line(ax - .13, .055, aa);
          lanes = line(ax - l1, .07, aa) * dash * far + line(ax - l2, .075, aa) * own * step(.36, strip); float city = lampOn(vWp); inkC = mix(inkC, mix(vec3(.17, .18, .19), vec3(.44, .27, .04), city), step(ax, hb + .3)); // no yellow, red or blue on the ground of the race of light (uDark)
          float bus = step(6.9, wb) * smoothstep(l1 + .12, l1 + .2, ax) * smoothstep(l2 - .12, l2 - .2, ax) * smoothstep(.4, .6, vn(vec2(floor(s / 90.) * 7.3, 2.)) + .1) * smoothstep(0., .4, mod(s, 90.) - 6.);
          alb = mix(alb, vec3(.115, .034, .024) * (.75 + .5 * blot), bus * .62 * wear * city);
          float cx = (ax - (wb - max(strip * .5, .55))) / .38, cy = mod(x < 0. ? s : -s, 14.), ch = step(abs(cx), 1.) * step(cy, 3.6) * step(mod(cy - abs(cx) * -.55, 1.2), .72) * smoothstep(90., 30., dist);
          alb = mix(alb, vec3(.02, .1, .36), ch * .85 * wear * city); lanes += mid * mix(.4, 1., city); lanes *= wear;
        }
        float paint = clamp(edge + lanes, 0., 1.) * (.72 + .28 * vn(vP * 3.));
        alb = mix(alb, mix(inkC, vec3(.62, .36, .05), pass * step(abs(x), 1.)), paint);
        // studs of glass, a hand wide, one every eight metres beside the line: grey by themselves, they only burn in your own headlights, and ahead of you: right under the lens glass sends no light back, and two bright tiles lay there
        float ex = mix(min(x + wl, wr - x) - .56, abs(abs(x) - .2), max(pass, town)), stud = line(ex, .045, aa) * line(mod(s, 8.) - 4., .06, as) * smoothstep(110., 45., dist) * (1. - alley) * (1. - open) * (1. - flood) * (1. - vL.x);
        // kerbs on the corners that matter
        float kl = smoothstep(aa, -aa, x + wl - .9) * smoothstep(-aa, aa, x + wl + .05) * max(vL.z, 0.) * uRace;
        float kr = smoothstep(aa, -aa, -x + wr - .9) * smoothstep(-aa, aa, -x + wr + .05) * max(vL.w, 0.) * uRace;
        float kb = clamp(kl + kr, 0., 1.);
        float st = smoothstep(-as, as, abs(mod(s, 4.) - 2.) - 1.);
        alb = mix(alb, mix(mix(vec3(.1), vec3(.42, .025, .03), lampOn(vWp)), vec3(.6, .58, .54), st) * (.06 + .94 * lampOn(vWp)), kb * .95);

        // lamplight: the four nearest heads
        float e = 0., spec = 0., low = max(uRain, smoothstep(.3, .55, uWet) * .6 * (1. - flood)) * (1. - uMirror); vec3 shops = vec3(0.); // low: rain where there is no mirror to spare. The lamps and the shopfronts are laid on the road by hand
        alb *= 1. - .3 * low;
        float wet = clamp(uWet * (1. - vL.x * .7), 0., 1.);
        float pud = smoothstep(.62 - .34 * wet, .8, blot * .62 + blot2 * .5) * wet;   // puddles
        float rough = mix(mix(mix(.85, .2, smoothstep(.1, 1., wet)), .02, pud), .4, paint * .7 * (1. - pud)); // how dull it is: dry stones .85, soaked .2, standing water next to nothing. Everything it mirrors is as wide as this says
        float hid = 0.;                                              // NIGHT: the part of the lamplight that cars keep from this place
        float cav = 1.;                                              // how open the surface is here: less in a crack
        gRoad = vec4(vD, uRush * .72, flood > .5 ? 0. : pass > .5 ? 1.15 : mix(.95, .5, vL.x)); // RELIEF
        N = roadRelief(vP, N, max(aa, as), max(pud, wet * .45), rough, cav); cav = mix(cav, 1., paint * .6); alb *= 1. - .7 * gTar * (1. - paint); // RELIEF
        vec3 dN = N - Ng, lampL = vec3(0., .001, 0.);               // RELIEF: how far the ground tips here, and where the light of the lamps comes from (across, up, along)
        vec3 R = reflect(-V, N);
        if (pass > .5) e = -G - 1.;
        else if (vL.x < .5) {
          float lh = mix(${LAMP_H.toFixed(1)}, 4.6, alley);
          // where the mirrored ray crosses the height of the lamps, in road space
          float t = R.y > .02 ? lh / R.y : 1e4;
          vec2 rr = vec2(dot(R.xz, vec2(-vD.y, vD.x)), dot(R.xz, vD)), hit = vec2(x, s) + rr * t; rr /= max(length(rr), .001); // which way the eye looks along the ground: a reflection is drawn out towards it, not along the road
          for (int i = 0; i < 2; i++) {
            float sd = i == 0 ? -1. : 1.;
            float lx = vL.y > .5 ? 0. : (sd < 0. ? -(wl - 1.5) : (wr - 1.5));
            float off = (sd < 0. || vL.y > .5) ? 0. : G * .5;
            float ds = mod(s - off + G * .5, G) - G * .5;
            float e1 = lampE(vec2(x - lx, ds), lh), e2 = lampE(vec2(x - lx, abs(ds) - G), lh); e += e1 + e2;
            lampL += e1 * vec3(lx - x, lh, -ds) + e2 * vec3(lx - x, lh, sign(ds) * G - ds); // RELIEF
            float hs = mod(hit.y - off + G * .5, G) - G * .5;
            vec2 hd = vec2(hit.x - lx, hs);
            if (low < .01) spec += exp(-sq((hd.x * rr.y - hd.y * rr.x) / (.45 + rough * 2.2))) * exp(-sq(dot(hd, rr) / ((1.2 + rough * 9.) * 2.6))) * step(t, 90.) * mix(1.35, .75, rough); // the duller, the wider and the weaker
            else for (int j = 0; j < 2; j++) { spec += exp(-sq((hd.x * rr.y - hd.y * rr.x) / 1.)) * exp(-sq(dot(hd, rr) / 19.)) * smoothstep(240., 90., t); hd.y = hs - sign(hs) * G; } // one long streak a lamp
            if (vL.y > .5) break;
          }
          if (low > .01) spec *= 1. - open; // a square has no rows of lamps to draw
          e = e * .95 + open * .34;
#if defined(LEAN) || defined(EARLY)
#else
          float was = e; if (uFxNight > 0. && flood < .5) for (int i = 0; i < 2; i++) { // NIGHT: a car takes from the ground what it hides of each lamp, and only that
            float lx = vL.y > .5 ? 0. : (i == 0 ? -(wl - 1.5) : (wr - 1.5)), ds = mod(s - (i == 0 || vL.y > .5 ? 0. : G * .5) + G * .5, G) - G * .5, d2 = ds - (ds < 0. ? -G : G);
            vec3 X = vec3(-vD.y, 0., vD.x) * (lx - x) + vec3(0., lh, 0.), T = vec3(vD.x, 0., vD.y); vec2 see = 1. - lampsSeen(vWp, X - T * ds, X - T * d2);
            e -= dot(see, vec2(lampE(vec2(x - lx, ds), lh), lampE(vec2(x - lx, d2), lh))) * .92 * uFxNight * (vL.y > .5 ? .5 : 1.); }
          hid = 1. - e / max(was, .001);
#endif
          if (low > .01) { // a broad soft band of each front's own light, on the lane beside it: where the mirrored ray meets the wall, and what the signs there give off
            float rx = dot(R.xz, vec2(-vD.y, vD.x)), sd = rx < 0. ? -1. : 1., tw = ((sd < 0. ? wl : wr) + 3.6 - sd * x) / max(abs(rx), .02), hy = R.y * tw, hs = s + dot(R.xz, vD) * tw;
            shops = airAt(vec3(vWp.x + R.x * tw, vWp.y + 4., vWp.z + R.z * tw)); shops = mix(vec3(dot(shops, vec3(.33))), shops, .6) * exp(-sq(hy / 5.)) * exp(-tw * .012) * (.1 + 1.9 * sq(vn(vec2(hs * .2, sd * 7.)))) * (1. - open); }
          if (flood > .5) {
            vec2 hf = vec2(x + dot(R.xz, vec2(-vD.y, vD.x)) * 22. / max(R.y, .02), s + dot(R.xz, vD) * 22. / max(R.y, .02));
            e = ${FLOOD[0].toFixed(2)} + ${FLOOD[1].toFixed(2)} * masts(s, x < 0. ? x / wl : x / wr);
            spec = 0.; for (int i = 0; i < 2; i++) { float sd = i == 0 ? -1. : 1., hs = mod(hf.y + (i == 0 ? 0. : 60.) + 60., 120.) - 60.; spec += mix(.55, 1.1, low) * exp(-sq((hf.x - sd * 20.) / (2.5 + rough * 9.))) * exp(-sq(hs / mix(4. + rough * 26., 32., low))); }
          }
        } else {
          float ds = mod(s + tubeG * .5, tubeG) - tubeG * .5;
          e = .5 * (lampE(vec2(x - 2.7, ds * .6), 5.) + lampE(vec2(x + 2.7, ds * .6), 5.)) + .16;
        }
        vec3 lampW = mix(vT, vec3(dot(vT, vec3(.33))), .62 * (1. - vL.x)); // the lamp's colour belongs in the wet streaks, not in the asphalt. The tunnel stays amber
        float beam = headlight(vWp, N), raked = rake(N, Ng, normalize(uHeadP - vWp)); // RELIEF: a headlamp lies almost flat on the road, so it finds every stone and crack in it
#if defined(LEAN) || defined(EARLY)
#else
        if (uFxNight > 0. && beam > .001) beam *= mix(1., beamSeen(vWp), uFxNight); // NIGHT
#endif
        if (pass < .5) e *= rake(N, Ng, normalize(vec3(-vD.y, 0., vD.x) * lampL.x + vec3(vD.x, 0., vD.y) * lampL.z + vec3(0., lampL.y, 0.))); // RELIEF
        vec3 light = uAmb * (.42 + .9 * pass) * (1. - .45 * hid) + lampW * e * 1.75 * (1. - uDay * .7) * lampOn(vWp) + vec3(1., .62, .42) * uDay * .35;
        vec3 near = airAt(vWp); near = max(vec3(0.), mix(vec3(dot(near, vec3(.33))), near, 1.5)) * (1. - .75 * hid); /* the signs hang over the same kerbs as the lamps: a car that hides one hides a good part of the other */
        light += vec3(1., .96, .88) * beam * raked * 6.2 + near * (.7 + .5 * town + 2.6 * open) + beacons(vWp, N) * 8.;
        if (pass > .5) light += moonOn(vWp, N) * 3.4;
        float seen = sunSeen(vWp, Ng);                               // SUN
        light += sunFall(vWp, N, seen) * (1. - .45 * paint);         // SUN
        light *= cav;                                                // RELIEF
        vec3 col = alb * light + stud * (vec3(1., .74, .34) * beam * 5. * smoothstep(3., 15., dist) + light * .06);

        // reflections: a real mirror of the city, pulled long and broken up by the surface
        float fres = .03 + .97 * spow(1. - max(0., dot(N, V)), 5.);
        vec3 sky = mix(uFogTop, uFog, .35) * .8 + uGlowC * uDay * .25;
        vec3 refl = sky + (vT * lampOn(vWp) * min(spec, 1.4) * mix(1.5 * smoothstep(3., 16., dist), 2.1 * smoothstep(2., 9., dist), low) * (1. - uMirror) + shops * .7 * low) * (1. - uDay);
        if (low > .01) refl *= mix(1., .45 + 1.1 * vn(vP * vec2(1.6, 5.) + 11.), low * smoothstep(50., 12., dist));
        if (uMirror > .5) {
          vec4 mp = uMirrorM * vec4(vWp, 1.);
          vec2 m = mp.xy / mp.w;
          vec2 gq = mat2(.79, .61, -.61, .79) * vP, gw = fwidth(gq); gq += .5 * vn(gq * 1.7 + 3.); // the grain, turned off the line of the road and bent: a straight lattice drew a ladder of ticks through long thin lights
          float gr = smoothstep(.3, .08, max(gw.x, gw.y)), bump = ((vn(gq * vec2(9., 7.)) - .5) * gr * mix(.006, .002, pud) + (h21(gl_FragCoord.xy + 7.) - .5) * mix(.003, .0005, pud)) * smoothstep(60., 4., dist);
          { vec2 tip = vec2(dot(dN, vec3(viewMatrix[0].x, viewMatrix[1].x, viewMatrix[2].x)), dot(dN, V)) * .21; m += clamp(tip, -.015, .015) * smoothstep(60., 20., dist) * smoothstep(.5, 3., dist); } // RELIEF: a mirror that is not level
          m.x += bump * .7; if (uRain > .01 && dist < 26.) { vec3 rg = rings(vP) * uRain * (.25 + .75 * pud) * smoothstep(26., 5., dist) * (1. - vL.x); m += rg.xy * .035; col += (light * .02 + vT * e * .035) * max(0., rg.z - .25); }
          float str = mix(.02, .21, rough) * smoothstep(1., 22., dist);
          vec3 a = vec3(0.); float wsum = 0.;
          float jit = (h21(gl_FragCoord.xy) - .5) * .3;
          for (int i = 0; i < 8; i++) { float t = (float(i) + jit) / 7.; float w = 1. - .75 * abs(t - .4); vec3 q = textureLod(tMirror, m + vec2(bump * .3 * t, (t - .4) * str * 2.), 0.).rgb; if (q.r + q.g + q.b < 1e3) a += q * w; wsum += w; }
          a = max(vec3(0.), mix(vec3(dot(a, vec3(.33))), a, 1.25)); refl = a / wsum * mix(1., .55 + .9 * vn(gq * vec2(2.9, 5.3) + 11.), (1. - pud) * gr * smoothstep(45., 10., dist)); // the grain of the asphalt breaks a streak across, it does not bend it
        }
        float k = mix(.22, 1., pud) * mix(.55, 1.15, wet) * (1. - .75 * paint) * (1. - .6 * kb) * mix(1., mix(.4, 1., smoothstep(.55, 1., wet)), flood); // a racing surface drains: a mirror only in the rain
        k *= (1. - .5 * joint) * (1. - .3 * seam) * max(.12, (1. + tone * 1.5 * mend) * (1. + 1.7 * worn));
        k *= 1. - .45 * hid * (1. - pud);                            // NIGHT: damp stones scatter the lamp as well, only standing water mirrors and nothing else
        k *= mix(cav * cav, 1., pud) * (1. + .5 * gTar);             // RELIEF: a crack mirrors nothing, tar a little more than the stones
        vec3 sheen = refl * (fres * .8 + .07) * k * mix(1.5, 2.3, uMirror * smoothstep(6., 15., dist)) * (1. - .6 * (1. - uMirror) * smoothstep(2., 1.4, cameraPosition.y - vWp.y)); float sm = max(sheen.r, max(sheen.g, sheen.b)), cap = mix(mix(.26, .6, pud), .5, low);
        col += sheen / (1. + sm / cap * smoothstep(8., 40., dist)); // seen from low down wet asphalt is not a sheet of glass: it stays darker than the paint on it
        if (beam > .001) col += vec3(1., .95, .84) * beam * wet * (.02 + .1 * pud) * (.25 + 1.5 * sq(vn(vP * vec2(5., .22) + 3.))) * (1. - paint); // the beam lies on wet road in long streaks
        if (uSunC.r > .01) { // the low sun on the road: a narrow streak under it, broken by the grain of the asphalt, and only where the mirror shows open sky and not a building
          vec2 az = normalize(R.xz + 1e-5), sn = normalize(uSunD.xz); float off = az.x * sn.y - az.y * sn.x, up = R.y - uSunD.y;
          float g = step(0., dot(az, sn)) * exp(-sq(off / mix(.055, .035, pud))) * exp(-sq(up / (up > 0. ? mix(.1, .05, pud) : .09)));
          g *= smoothstep(.35, .8, vn(vP * vec2(3.1, .55)) * .6 + vn(vP * vec2(7., 2.3) + 4.) * .4 + .3 * pud) * mix(.4, smoothstep(.45, .95, refl.r), uMirror);
          g *= seen;                                                 // SUN
          col += uSunC * g * 1.1 * (.4 + wet) * (1. - vL.x) * (1. - .6 * paint); }
        gThin = .18;                                                 // AIR
        gl_FragColor = vec4(fogged(col, vWp), 1.);
      }`,
  });
}

// ---------------------------------------------------------------- static structures: light baked into the vertices
/** haze: how much of the night's fog it takes (1 = all). Landmarks take less, so they stand out from a kilometre off */
export function structMaterial({ side = THREE.FrontSide, haze = 1, moving = false } = {}) { // moving: the mesh has a transform of its own
  return base({
    side, uniforms: { uHaze: hazeOf(haze) },
    vertexShader: /* glsl */ `
      attribute vec4 aC;   // baked colour, a = glow (adds unlit light of its own)
      varying vec4 vC; varying vec3 vWp; varying vec3 vNn;
      void main(){ vC = aC; ${moving ? 'vec4 w = modelMatrix * vec4(position, 1.); vNn = mat3(modelMatrix) * normal; vWp = w.xyz;' : 'vNn = normal; vWp = position;'} gl_Position = projectionMatrix * viewMatrix * vec4(vWp, 1.); }`,
    fragmentShader: /* glsl */ `
      ${COMMON}
      ${RELIEF}
      varying vec4 vC; varying vec3 vWp; varying vec3 vNn; uniform float uHaze;
      void main(){
        vec3 n = normalize(vNn);
        float seen = sunSeen(vWp, gl_FrontFacing ? n : -n), cav = 1.;  // SUN
        vec3 n0 = n; float px = length(fwidth(vWp)) * .7;            // RELIEF
        n = wallRelief(vWp, n, px, vC.a < -.5 ? 1. : 0., cav);       // RELIEF
        float g = .9 + .2 * vn(vWp.xz * .7 + vWp.y * 1.3), glaze = 0.;
        if (vC.a < -.5) { // glazed tiles: grout, a sheen from the tubes, a grimy skirting
          vec2 t = vec2(dot(vWp.xz, normalize(vec2(-n0.z, n0.x) + 1e-4)), vWp.y * 1.02) / vec2(.62, .31); vec2 f = abs(fract(t) - .5), fw = fwidth(t); float a = smoothstep(.6, .15, max(fw.x, fw.y));
          vec2 gw = max(vec2(.025), fw * .8), gl = smoothstep(.465 - gw, .465 + gw, f) * min(vec2(1.), .09 / gw); float grout = max(gl.x, gl.y); // never narrower than a dot of the picture: down the tunnel the thin lines flickered as you drove
          g = mix(1., 1. - .45 * grout, a) * (.9 + .16 * h21(floor(t)) * a);
          vec3 V = normalize(cameraPosition - vWp); g *= .62 + 1.1 * spow(1. - abs(dot(V, n)), 3.);
          // RELIEF: the row of tubes over the road, standing in the glaze as one long light that every tile bends a little its own way. It hangs about five metres out from the wall and 4.6 over your lamps
          vec3 r = reflect(-V, n); float o = dot(r, gl_FrontFacing ? n0 : -n0), up = vWp.y + r.y / max(o, .05) * 5. - uHeadP.y - 4.65;
          glaze = uFxRelief * step(.02, o) * (exp(-sq(up / .34)) + .34 * exp(-sq(up / 1.3))) * (.05 + .95 * spow(1. - max(0., o), 5.)) * smoothstep(170., 60., length(vWp - uHeadP)) * (1. - .8 * grout * a); }
        float on = lampOn(vWp); vec3 pt = mix(vec3(min(dot(vC.rgb, vec3(.33)), vC.a < -.5 ? .4 : .06)), vC.rgb, on);
        vec3 col = vC.a > .02 ? vC.rgb * (1. + vC.a * 5.) * on : pt * g * mix(.25, 1., on) * (1. + uDay * vec3(1.3, .8, .6)) + pt * (vec3(1., .95, .85) * headlight(vWp, n) * 4. + airOn(vWp, n) * 1.7 + sunOn(gl_FrontFacing ? n : -n, normalize(cameraPosition - vWp)) * 2.2 * seen) + (pt + .012) * beacons(vWp, n) * 5.5;
        if (vC.a <= .02) col += pt * g * sunFall(vWp, gl_FrontFacing ? n : -n, seen) * .8; // SUN
        if (vC.a <= .02) col *= cav;                                 // RELIEF
        col += pt * glaze * 9.;                                  // RELIEF
        gl_FragColor = vec4(landmark(col, vWp, uHaze), 1.);
      }`,
  });
}

// ---------------------------------------------------------------- facades: five ways to build a wall of windows
/** haze as in structMaterial. flip: the same buildings upside down under the water, for a reflection */
export function facadeMaterial({ haze = 1, flip = false } = {}) {
  return base({
    side: flip ? THREE.BackSide : THREE.FrontSide, uniforms: { uHaze: hazeOf(haze) },
    vertexShader: /* glsl */ `
      attribute vec4 aF;   // u along the face (m), height above its base (m), seed, style
      attribute vec2 aH;   // face height, base glow
      varying vec4 vF; varying vec2 vH; varying vec3 vWp; varying vec3 vNn;
      void main(){ vF = aF; vH = aH; vNn = normal; vWp = position; ${flip ? 'vWp.y = -2.4 - vWp.y * 1.12;' : ''} gl_Position = projectionMatrix * viewMatrix * vec4(vWp, 1.); }`,
    fragmentShader: /* glsl */ `
      ${COMMON}
      uniform vec3 uWin[4]; uniform float uHaze;
      varying vec4 vF; varying vec2 vH; varying vec3 vWp; varying vec3 vNn;
      void main(){
        float seed = floor(vF.z * 997. + .5) / 997., style = floor(vF.w + .5);
        vec3 n = normalize(vNn), V = normalize(cameraPosition - vWp);
        float wk = h11(seed * 71.); // four families: blue-black glass, pale concrete, green tile, brick
        vec3 wall = (wk < .4 ? vec3(.02, .023, .034) : wk < .7 ? vec3(.052, .054, .058) : wk < .87 ? vec3(.028, .043, .042) : vec3(.068, .036, .028)) * (.6 + .8 * h11(seed * 13.));
        vec3 col;
        float own = mix(.24, 1., uDay); // a wall has no light of its own: what it shows of itself without a lamp near is little
        if (n.y > .5) { col = wall * .5 * own; }
        else {
          vec2 uv = vF.xy;
          vec2 cell = style < .5 ? vec2(1.7, 3.7) : style < 1.5 ? vec2(3.3, 3.) : style < 2.5 ? vec2(2.6, 3.2) : style < 3.5 ? vec2(7., 5.) : vec2(1.35, 3.9);
          cell *= mix(vec2(.78, .9), vec2(1.5, 1.14), vec2(h11(seed * 19.), h11(seed * 83.))); // no two buildings share a grid
          vec2 q = uv / cell, id = floor(q), f = fract(q), fw = fwidth(q);
          vec4 m = style < .5 ? vec4(.04, .96, .24, .86) : style < 1.5 ? vec4(.2, .8, .22, .78) : style < 2.5 ? vec4(.14, .86, .2, .8) : style < 3.5 ? vec4(.1, .9, .72, .9) : vec4(.03, .97, .05, .95);
          float ax = max(fw.x, .02), ay = max(fw.y, .02);
          float win = smoothstep(m.x - ax, m.x + ax, f.x) * smoothstep(m.y + ax, m.y - ax, f.x) * smoothstep(m.z - ay, m.z + ay, f.y) * smoothstep(m.w + ay, m.w - ay, f.y);
          float cover = (m.y - m.x) * (m.w - m.z);
          // who is still up: whole floors in the offices, odd rooms in the flats
          float r = h21(id + seed * 57.), fl = h21(vec2(id.y * 1.31, seed * 91.));
          float grp = h21(vec2(floor(id.x / 4.), id.y) + seed * 23.);
          float on = style < .5 || style > 3.5 ? step(.74, fl) * step(.18, grp) + step(.93, grp) : step(style > 2.5 ? .55 : .77, r);
          on = clamp(on, 0., 1.) * step(.4, vF.y);
          float avg = style < .5 || style > 3.5 ? .27 : .23;
          float a = clamp(max(fw.x, fw.y) * 1.6 - .35, 0., 1.);
          float bay = 3. + floor(4. * h11(seed * 7.)), pier = step(mod(id.x, bay), .5) * step(.45, h11(seed * 41.)) * smoothstep(0., ax * 1.5, f.x) * smoothstep(1., 1. - ax * 1.5, f.x) * (1. - a); // blind columns, gone before they can shimmer
          win = mix(win, cover, a) * (1. - pier); on = mix(on, mix(on, avg, .85), a);
          vec3 warm = mix(uWin[0], uWin[1], step(.45, h11(seed * 31. + floor(id.y * .34) * .7)));
          if (style > .5 && style < 2.5) warm = mix(uWin[1], uWin[0], step(.7, r));
          vec3 tint = mix(warm, uWin[2 + int(step(.5, h11(seed * 5.)))], step(.965, h21(id * 1.7 + seed)));
          // inside: brighter towards the ceiling, a blind here and there, a dim back wall
          vec2 g = (f - m.xz) / (m.yw - m.xz);
          float room = .35 + .75 * smoothstep(.1, 1., g.y);
          float blind = step(1. - .55 * h21(id + 3.1 + seed), g.y) * step(.5, h21(id * 3.3 + seed));
          room *= 1. - .55 * blind;
          room *= mix(1., .75 + .25 * sin(g.x * 9. + r * 20.), 1. - a);
          room = mix(room, .7, a);
          float lum = .5 + .8 * h21(id * 7.7 + seed * 3.);
          col = wall * own * (1. + .3 * step(f.y, .06)) * (1. + .3 * pier);
          vec3 glass = mix(uFog, uFogTop, .5) * (.12 + .7 * spow(1. - max(0., dot(n, V)), 3.));
          col = mix(col, glass, win * .9);
          col += tint * win * on * room * lum * (style > 2.5 && style < 3.5 ? .5 : .92);
          // balconies
          if (style > .5 && style < 1.5) col *= 1. - .45 * smoothstep(.24, .2, f.y) * smoothstep(.02, .05, f.y);
          // street glow climbing the first floors
          col += mix(uGlowC, vec3(dot(uGlowC, vec3(.33))), .6) * wall * 7. * vH.y * exp(-max(vF.y, 0.) / 6.) + uAmb * wall * .55 * (1. + uDay); // never below its foot: on an edge seen side on that number runs away, and one pixel lit the whole frame
          // the crown
          float top = vH.x - vF.y;
          float crown = step(.6, h11(seed * 47.)) * step(26., vH.x) * smoothstep(.75, .55, abs(top - 1.6));
          col += mix(uWin[0], uWin[3], h11(seed * 3.)) * crown * .85;
        }
        col += (wall + .02) * beacons(vWp, n) * 5.;
        float seen = sunSeen(vWp, n);                                // SUN
        col += wall * sunFall(vWp, n, seen);                         // SUN
        col += wall * uDay * vec3(5., 3., 2.6) * (.4 + .6 * max(0., n.x * .25 + n.z * .7 + n.y * .5));
        col += wall * (airOn(vWp, n) * 2.2 + vec3(1., .95, .85) * headlight(vWp, n) * 4.) + (wall * 6. + .05) * sunOn(n, V) * seen + uSunC * .5 * seen * spow(max(0., dot(reflect(-V, n), uSunD)), 24.);
        gl_FragColor = vec4(landmark(col, vWp, uHaze), 1.);
      }`,
  });
}

// ---------------------------------------------------------------- lit signs (one atlas)
export function signMaterial(tex) {
  return base({
    side: THREE.DoubleSide, transparent: true, depthWrite: true,
    uniforms: { map: { value: tex } },
    vertexShader: /* glsl */ `
      attribute float aG; varying float vG; varying vec2 vUv; varying vec3 vWp;
      void main(){ vUv = uv; vG = aG; vWp = position; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }`,
    fragmentShader: /* glsl */ `
      ${COMMON}
      uniform sampler2D map; varying float vG; varying vec2 vUv; varying vec3 vWp;
      void main(){ vec4 t = texture2D(map, vUv); if (t.a < .4) discard; float g = abs(vG), on = lampOn(vWp); vec3 c = t.rgb * on; if (vG < 0.) c = mix(vec3(.9, 1.2, 1.3) * dot(t.rgb, vec3(.4)), t.rgb, on); /* an arrow at a bend: in the race of light every lamp of the town is out, and this one burns on, in white */ if (!gl_FrontFacing) c = vec3(.012, .013, .018) * on / max(g, .1); gl_FragColor = vec4(fogged(c * g, vWp), 1.); }`,
  });
}

// ---------------------------------------------------------------- soft light: camera-facing glows (instanced)
export function glowMaterial({ gain = 1, fog = true } = {}) {
  return base({
    uniforms: { uGain: { value: gain }, uFogOn: { value: fog ? 1 : 0 } },
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: /* glsl */ `
      uniform float uFogOn; uniform float uFogD;
      varying vec2 vUv; varying vec3 vCol;
      void main(){
        vec4 c = modelMatrix * instanceMatrix * vec4(0., 0., 0., 1.);
        float s = length(instanceMatrix[0].xyz);
        vec4 mv = viewMatrix * c; mv.xy += position.xy * s; mv.xyz *= 1. - min(min(s * .08, .4) / length(mv.xyz), .5); // a little nearer along the line of sight, so it stays on its lamp and does not lie over what is beside it
        vUv = uv;
        vCol = vec3(1.);
        #ifdef USE_INSTANCING_COLOR
          vCol = instanceColor;
        #endif
        float k = uFogD * -mv.z; vCol *= mix(1., exp(-k*k*.6), uFogOn) * smoothstep(s * .2, s * 1.1, -mv.z); // gone before the lens is in it: a big one would lie over the whole picture and then vanish in one step
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: /* glsl */ `
      uniform float uGain; varying vec2 vUv; varying vec3 vCol;
      void main(){ float d = length(vUv - .5) * 2.; float a = max(0., 1. - d); a = a * a * a * .42 + pow(a, 9.) * .98; gl_FragColor = vec4(vCol * a * uGain, 1.); }`,
  });
}

/** a lamp in the rain: the drops falling through its light, a faint skirt under the head. One upright quad each, turned to the lens */
export function coneMaterial() {
  return base({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    vertexShader: /* glsl */ `uniform float uFogD; varying vec2 vUv; varying vec3 vCol;
      void main(){ vec4 c = instanceMatrix * vec4(0., 0., 0., 1.); vec2 to = cameraPosition.xz - c.xz; float D = length(to); to /= max(D, .1); vUv = uv; float k = uFogD * D; vCol = instanceColor * exp(-k * k * .6) * smoothstep(3., 12., D);
        vec3 w = c.xyz + vec3(-to.y, 0., to.x) * position.x * 7.6 + vec3(0., (position.y - .5) * 7.4, 0.); gl_Position = D > 170. ? vec4(2., 2., 2., 1.) : projectionMatrix * viewMatrix * vec4(w, 1.); }`,
    fragmentShader: /* glsl */ `varying vec2 vUv; varying vec3 vCol; void main(){ float y = 1. - vUv.y, w = .05 + .95 * y, x = abs(vUv.x - .5) * 2. / w; float a = pow(max(0., 1. - x * x), 2.) * pow(max(0., 1. - y), 1.6) * .5 / (.35 + y * 2.6); gl_FragColor = vec4(vCol * a, 1.); }`,
  });
}

// where a car stands: the dark patch that seats it on the road
export function shadeMaterial() {
  return base({
    transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1.5, polygonOffsetUnits: -8,
    vertexShader: /* glsl */ `varying vec2 vUv; varying float vA; void main(){ vUv = uv; vA = instanceColor.r; gl_Position = projectionMatrix * viewMatrix * instanceMatrix * vec4(position, 1.); }`,
    fragmentShader: /* glsl */ `varying vec2 vUv; varying float vA; void main(){ vec2 p = abs(vUv - .5) * 2.; vec2 q = max(p - vec2(.22, .5), 0.) / vec2(.78, .5); float a = 1. - smoothstep(0., 1., length(q)); gl_FragColor = vec4(0., 0., 0., a * vA); }`,
  });
}
const uCar = { value: new THREE.Vector3() }; // where the car on show stands
// the lookout deck: wet concrete with the bay in it, one warm pool of light, painted bays
export function stageMaterial() {
  return base({
    uniforms: { ...roadUniforms, uCar, uAx: { value: new THREE.Vector2(0, 1) } },
    vertexShader: /* glsl */ `varying vec3 vWp; varying vec2 vP; void main(){ vP = position.xz; vec4 w = modelMatrix * vec4(position, 1.); vWp = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: /* glsl */ `
      ${COMMON}
      ${RELIEF}
      uniform sampler2D tMirror; uniform float uMirror; uniform mat4 uMirrorM; uniform vec3 uCar; varying vec3 vWp; varying vec2 vP;
      float ln(float x, float w){ float a = max(fwidth(x), .004); return 1. - smoothstep(w - a, w + a, abs(x)); }
      void main(){
        vec3 V = normalize(cameraPosition - vWp); float dist = length(cameraPosition - vWp), r = length(vWp.xz - uCar.xz);
        float blot = vn(vP * .55) * .6 + vn(vP * 1.7 + 4.) * .4, grain = agg(vP, max(fwidth(vP.x), fwidth(vP.y)));
        vec3 alb = vec3(.034, .035, .041) * (.7 + .4 * blot + .2 * grain);
        vec2 jt = abs(fract(vP / 5. + .5) - .5) * 5.; alb *= 1. - .4 * max(ln(jt.x, .02), ln(jt.y, .02));
        float bay = ln(mod(vP.x + 2.4, 4.8) - 2.4, .06) * step(abs(vP.y + 1.), 5.2) * step(6., abs(vP.x)); float ring = 0.;
        float paint = bay * (.6 + .4 * vn(vP * 4.)); alb = mix(alb, vec3(.5, .49, .46), paint);
        vec3 N = vec3(0., 1., 0.), Ng = N; float cav = 1., rough = .5; gRoad.w = 0.; // RELIEF
        N = roadRelief(vec2(-vWp.x, vWp.z), N, max(fwidth(vP.x), fwidth(vP.y)), smoothstep(.42, .62, blot), rough, cav); // RELIEF
        vec3 light = uAmb * .9 + vec3(1., .82, .62) * (2.1 * exp(-r * r / 34.) + .12) * (1. - uDay * .5) * rake(N, Ng, normalize(vec3(uCar.x - vWp.x, 5., uCar.z - vWp.z))) + vec3(1., .6, .4) * uDay * .5;
        light *= cav;                                                // RELIEF
        light += sunFall(vWp, N, sunSeen(vWp, vec3(0., 1., 0.))); // SUN
        vec3 col = alb * light; float pud = smoothstep(.42, .62, blot);
        float fres = .04 + .96 * spow(1. - max(0., V.y), 5.); vec3 refl = mix(uFogTop, uFog, .5) * .7;
        if (uMirror > .5) {
          vec4 mp = uMirrorM * vec4(vWp, 1.); vec2 m = mp.xy / mp.w; float jit = h21(gl_FragCoord.xy) - .5;
          { vec3 dN = N - Ng; m += clamp(vec2(dot(dN, vec3(viewMatrix[0].x, viewMatrix[1].x, viewMatrix[2].x)), dot(dN, V)) * .21, -.015, .015); } // RELIEF
          float str = mix(.05, .008, pud) * smoothstep(0., 9., dist); vec3 a = vec3(0.); float ws = 0.;
          for (int i = 0; i < 8; i++) { float t = (float(i) + jit) / 7., w = 1. - .7 * abs(t - .4); vec3 q = textureLod(tMirror, m + vec2((h21(gl_FragCoord.xy + float(i)) - .5) * str * .25, (t - .4) * str * 2.), 0.).rgb; if (q.r + q.g + q.b < 1e3) a += q * w; ws += w; }
          refl = a / ws;
        }
        col += refl * (fres * .95 + .1) * mix(.5, 1., pud) * (1. - .7 * paint);
        gl_FragColor = vec4(fogged(col, vWp), 1.);
      }`,
  });
}

/** a whole parking area: wet asphalt that carries the city upside down, lit by whatever air.add() put over it. Shares the garage's pool of light */
export function yardMaterial(gravel = null) { // gravel: the raked yard of a shrine, dry and grey, with flagstones through it. [x, z, heading, how far right the stones run, from, to]
  const G = gravel || [0, 0, 0, 0, 0, 0];
  return base({
    uniforms: { ...roadUniforms, uCar, uGravel: { value: gravel ? 1 : 0 }, uPath: { value: new THREE.Vector4(G[0], G[1], Math.cos(G[2]), Math.sin(G[2])) }, uRun: { value: new THREE.Vector3(G[3], G[4], G[5]) } },
    vertexShader: /* glsl */ `varying vec3 vWp; void main(){ vWp = position; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }`,
    fragmentShader: /* glsl */ `
      ${COMMON}
      ${RELIEF}
      uniform sampler2D tMirror; uniform float uMirror; uniform mat4 uMirrorM; uniform vec3 uCar, uRun; uniform vec4 uPath; uniform float uGravel; varying vec3 vWp;
      float slab(vec2 q, vec2 h){ vec2 d = abs(q) - h + .05; return length(max(d, 0.)) + min(max(d.x, d.y), 0.) - .05; }
      void main(){
        vec2 p = vWp.xz; vec3 V = normalize(cameraPosition - vWp); float dist = length(cameraPosition - vWp), r = length(p - uCar.xz);
        float blot = vn(p * .19) * .6 + vn(p * .83 + 4.) * .4, grain = agg(vec2(-p.x, p.y), max(fwidth(p.x), fwidth(p.y))), oil = smoothstep(.62, .8, vn(p * vec2(.36, .2) + 31.));
        vec3 alb = vec3(.04, .041, .047) * (.62 + .5 * blot + .24 * grain) * (1. - .45 * oil);
        vec2 jt = abs(fract(p / 11. + .5) - .5) * 11., fw = max(fwidth(p), .004); alb *= 1. - .4 * max(1. - smoothstep(.03, .03 + fw.x, jt.x), 1. - smoothstep(.03, .03 + fw.y, jt.y));
        if (uGravel > .5) { float a = max(fw.x, fw.y), s1 = smoothstep(.026, .005, a), s2 = smoothstep(.09, .025, a), tone = .5, gap = .5, rake = .5 + .5 * sin(r * 21.);
          if (s1 > 0.) { vec2 g = p * 34. + vn(p * 9.) * .6, gi = floor(g), gf = fract(g); float d1 = 9., d2 = 9.; for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 c = vec2(float(x), float(y)), k = gi + c, o = c + vec2(h21(k), h21(k + 19.7)) - gf; float dd = dot(o, o); if (dd < d1) { d2 = d1; d1 = dd; tone = h21(k + 3.1); } else if (dd < d2) d2 = dd; } gap = smoothstep(.0, .4, sqrt(d2) - sqrt(d1)) * (1.12 - .8 * d1); } // stones the size of a thumb nail, each its own grey
          float stone = mix(.62, (.56 + .7 * tone * tone) * (.5 + .7 * gap), s1) * (.8 + .4 * mix(.5, vn(p.yx * 12. + 3.), s2));
          alb = mix(vec3(.112, .13, .15), vec3(.15, .15, .148), tone) * stone * 1.25 * (.82 + .36 * blot) * (1. - .26 * (1. - rake) * smoothstep(.14, .04, a) * smoothstep(3.4, 4.4, r)); // the rake went round the car
          vec2 q = p - uPath.xy, l = vec2(dot(q, uPath.zw) - uRun.x, dot(q, vec2(uPath.w, -uPath.z)) - uRun.y); // flagstones: two in a row, then three
          if (abs(l.x) < 1.5 && l.y > -.3 && l.y < uRun.z - uRun.y + .3) { float n = clamp(floor(l.y / 1.2), 0., floor((uRun.z - uRun.y) / 1.2) - 1.), odd = mod(n, 2.), sx = l.x < 0. ? -1. : 1., mid = odd > .5 ? .63 * sx : abs(l.x) < .735 ? 0. : .995 * sx, hw = odd > .5 ? .605 : abs(l.x) < .735 ? .71 : .24, id = h21(vec2(n, mid * 3. + 8.)), e = slab(vec2(l.x - mid, l.y - (n + .5) * 1.2), vec2(hw, .575)), on = 1. - smoothstep(-.5 * a, .5 * a + .004, e);
            vec3 flag = vec3(.13, .143, .155) * (.74 + .4 * id) * (.8 + .4 * vn(p * 2.3 + id * 40.)) * mix(1., .78 + .44 * h21(floor(p * 150.)), smoothstep(.012, .004, a)) * (1. - .4 * smoothstep(-.035, 0., e)) * (1. - .25 * smoothstep(.55, .8, vn(p * 5. + id * 9.)));
            alb = mix(alb * (1. - .55 * smoothstep(.07, 0., e)), flag, on); } }
        vec3 N = vec3(0., 1., 0.), Ng = N; float cav = 1., rough = .5; gRoad.w = .35; // RELIEF
        if (uGravel < .5) { N = roadRelief(vec2(-p.x, p.y), N, max(fwidth(p.x), fwidth(p.y)), smoothstep(.5 - .2 * uWet, .68, blot) * uWet, rough, cav); alb *= 1. - .6 * gTar; } // RELIEF
        vec3 light = uAmb * 1.1 + airAt(vWp) * 5.5 * rake(N, Ng, normalize(vec3(.6, 1., .3))) + vec3(1., .9, .76) * 1.7 * exp(-r * r / 40.) * rake(N, Ng, normalize(vec3(uCar.x - p.x, 5., uCar.z - p.y))) + vec3(1., .95, .84) * headlight(vWp, N) * 4. * rake(N, Ng, normalize(uHeadP - vWp));
        float seen = sunSeen(vWp, vec3(0., 1., 0.));                 // SUN
        light += sunFall(vWp, N, seen);                              // SUN
        light *= cav;                                                // RELIEF
        vec3 col = alb * light; float pud = smoothstep(.5 - .2 * uWet, .68, blot) * uWet * 1.4, fres = .035 + .965 * spow(1. - max(0., V.y), 5.);
        vec3 refl = mix(uFogTop, uFog, .5) * .7;
        if (uMirror > .5) {
          vec4 mp = uMirrorM * vec4(vWp, 1.); vec2 m = mp.xy / mp.w; float jit = h21(gl_FragCoord.xy) - .5, str = mix(.09, .012, min(pud, 1.)) * smoothstep(0., 14., dist), ws = 0.; vec3 a = vec3(0.);
          m.x += (vn(p * vec2(5., 5.)) - .5) * .006;
          { vec3 dN = N - Ng; m += clamp(vec2(dot(dN, vec3(viewMatrix[0].x, viewMatrix[1].x, viewMatrix[2].x)), dot(dN, V)) * .21, -.015, .015) * smoothstep(60., 20., dist); } // RELIEF
          for (int i = 0; i < 8; i++) { float t = (float(i) + jit) / 7., w = 1. - .7 * abs(t - .4); vec3 q = textureLod(tMirror, m + vec2((h21(gl_FragCoord.xy + float(i)) - .5) * str * .25, (t - .4) * str * 2.), 0.).rgb; if (q.r + q.g + q.b < 1e3) a += q * w; ws += w; }
          refl = a / ws;
        }
        col += refl * (min(fres, mix(.3, .85, min(pud, 1.))) * .9 + .05) * mix(.5, 1.05, min(pud, 1.)) * (1. - .93 * uGravel); // damp asphalt keeps its own colour: only the puddles are mirrors
        col += uSunC * spow(max(0., dot(reflect(-V, vec3(0., 1., 0.)), uSunD)), 30.) * .5 * seen;
        gl_FragColor = vec4(fogged(col, vWp), 1.);
      }`,
  });
}

// flat pools of light lying on the road (tail lamps, underglow, beams, files)
export function poolMaterial({ gain = 1 } = {}) {
  return base({
    uniforms: { uGain: { value: gain } },
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -1.5, polygonOffsetUnits: -12,
    vertexShader: /* glsl */ `
      varying vec2 vUv; varying vec3 vCol;
      void main(){ vUv = uv; vCol = vec3(1.);
        #ifdef USE_INSTANCING_COLOR
          vCol = instanceColor;
        #endif
        vec4 p = vec4(position, 1.);
        #ifdef USE_INSTANCING
          p = instanceMatrix * p;
        #endif
        gl_Position = projectionMatrix * modelViewMatrix * p; }`,
    fragmentShader: /* glsl */ `
      uniform float uGain; varying vec2 vUv; varying vec3 vCol;
      void main(){ float d = length(vUv - .5) * 2.; float a = max(0., 1. - d); a *= a; gl_FragColor = vec4(vCol * a * uGain, 1.); }`,
  });
}

// ---------------------------------------------------------------- the sky: gradient, city-lit cloud, moon or sun, the far skyline
export function skyMaterial() {
  return new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, depthTest: false, fog: false,
    uniforms: { ...U, uZen: { value: new THREE.Color() }, uHor: { value: new THREE.Color() }, uBand: { value: new THREE.Color() }, uStars: { value: 0 }, uBody: { value: new THREE.Vector4(0, .2, -1, .03) }, uBodyC: { value: new THREE.Color() }, uSun: { value: 0 }, uLow: { value: 0 }, uCl: { value: new THREE.Vector4(0, 0, 0, 0) } }, // uCl: the colour of cloud at night, a = 1 where a time of day has one of its own
    vertexShader: /* glsl */ `varying vec3 vD; void main(){ vD = position; vec4 p = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.); gl_Position = p.xyww; }`,
    fragmentShader: /* glsl */ `
      ${COMMON}
      uniform vec3 uZen, uHor, uBand, uBodyC; uniform float uStars, uSun, uLow, uCity, uDeep; uniform vec4 uBody, uCl; uniform vec3 uWin[4];
      varying vec3 vD;${SKY}
      float fbm(vec2 p){ float a = .5, s = 0.; for (int i = 0; i < 5; i++) { if (i < 3 || uAir >= 1.5) s += a * vn(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p + 7.7; a *= .5; } return s; }
      void main(){
        vec3 d = normalize(vD); float y = d.y, az = atan(d.x, -d.z) / 6.28318 + .5, px = max(fwidth(d.y), .0004) + .0002;
        vec3 body = normalize(uBody.xyz); float near = spow(max(0., dot(normalize(d.xz + 1e-5), normalize(body.xz + 1e-5))), 3.) * uSun;
        float away = uSun * (1. - smoothstep(.0, .5, near)); // the half of the evening the sun has left: violet, not more pink
        vec3 hor = mix(mix(uHor, vec3(.3, .085, .34), away * .8), vec3(1.25, .42, .13), near * .85), col = mix(hor, uZen, spow(clamp(y * mix(1.15, 1.5, uSun), 0., 1.), .5));
        col += mix(uBand, vec3(1., .3, .12), near) * exp(-max(y, 0.) * mix(11., 19., uCl.a)) * mix(.5, .4 * uDeep, uCl.a); col *= mix(1., .45 + .3 * uDeep, uCl.a * smoothstep(.0, .12, y));
        // low cloud on a plane overhead, lit from underneath by the city: brightest near the horizon, where most of the city is
        vec2 cp = d.xz / max(y + .09, .05) + uTime * vec2(.006, .003);
        float warp = fbm(cp * .32 + 3.), base = fbm(cp * vec2(.5, .62) + warp * 1.7), fine = fbm(cp * 1.9 - warp * 2.);
        float cl = smoothstep(.4, .74, base + (fine - .5) * .22) * smoothstep(.0, .1, y) * smoothstep(1.1, .3, y), low = exp(-max(y, 0.) * 4.2);
        vec3 lit = mix(uHor * .55 + uBand * .1, uBand * .78 + uHor * .35, low) * (.3 + 1.15 * fine);
        lit = mix(lit, (uCl.rgb * (.55 + .75 * low) + uBand * .16 * exp(-max(y, 0.) * 15.)) * uDeep * (.2 + 1.2 * fine), uCl.a); // over a city at midnight cloud is dull blue-grey, warm only where it touches the roofs
        lit = mix(lit, mix(vec3(.62, .1, .36), vec3(1.3, .42, .2), near * low) * (.35 + .9 * fine), uSun * .85);
        // stars only in the gaps
        if (away > .01) { // long thin bars of cloud lie over the violet, their undersides still rose
          float bar = vw(vec2(az * 26. + 3., y * 46. + vw(vec2(az * 9., 2.), 9.) * 5.), 26.) * .62 + vw(vec2(az * 70., y * 120.), 70.) * .38, edge = vw(vec2(az * 26. + 3., (y - .012) * 46. + vw(vec2(az * 9., 2.), 9.) * 5.), 26.) * .62 + vw(vec2(az * 70., (y - .012) * 120.), 70.) * .38;
          float k = smoothstep(.5, .66, bar) * smoothstep(.03, .1, y) * smoothstep(.52, .22, y) * away; col = mix(col, mix(vec3(.2, .06, .27), vec3(1.05, .3, .42), clamp((bar - edge) * 5. + .35, 0., 1.) * exp(-max(y, 0.) * 3.2)), k * .85); cl *= 1. - away * .7; }
        vec2 g = vec2(az * 420., y * 200.); float s = h21(floor(g));
        col += vec3(.9, .95, 1.) * step(.9925, s) * smoothstep(.2, 0., length(fract(g) - .5)) * max(uStars, away * .75) * fract(s * 917.) * smoothstep(.12, .4, y) * (.6 + .4 * sin(uTime * (1. + s * 3.) + s * 40.)) * (1. - cl);
        // moon, or the banded sun: yellow at the top, hot pink where it meets the haze, the bars wider the lower they are
        float r = acos(clamp(dot(d, body), -1., 1.)) / uBody.w, e = px / uBody.w, disc = smoothstep(1. + e, 1. - e, r), yy = (y - body.y) / uBody.w;
        if (uSun > .5) {
          float q = (.42 - yy) * 5.4, f = fract(q), w = clamp(.1 + (.42 - yy) * .4, 0., .7), all = disc; disc *= yy < .42 ? smoothstep(w - e * 6., w + e * 6., f) : 1.;
          vec3 sc = mix(vec3(1.35, .1, .34), mix(vec3(1.5, .4, .1), vec3(1.55, .95, .22), smoothstep(.0, .95, yy)), smoothstep(-.7, .3, yy)); col = mix(col, vec3(.5, .07, .2), (all - disc) * .8);
          col = mix(col, lit, cl * .7); col = mix(col, sc, disc * (1. - .55 * cl * smoothstep(.2, -.6, yy))); col += vec3(1., .34, .2) * exp(-max(r - 1., 0.) * 1.9) * mix(.5, .16, all);
        } else if (uLow > .5) { // the sun of an ordinary evening or morning: small, white hot in a warm haze that lies along the horizon under it
          float side = spow(max(0., dot(normalize(d.xz + 1e-5), normalize(body.xz + 1e-5))), 6.), rim = max(r - 1., 0.);
          col += uBodyC * side * exp(-max(y, 0.) * 5.) * .4; lit += uBodyC * side * low * fine * .8; col = mix(col, lit, cl * .75);
          col += uBodyC * (exp(-rim * .9) * .8 + exp(-rim * .16) * .28) * (1. - disc) * (1. - .5 * cl); col = mix(col, uBodyC * 1.3 + vec3(.9, .75, .5), disc * (1. - .5 * cl));
        } else { // the moon: soft at the rim, faint seas, and a halo in the damp air: a close bright one inside a wide dim one
          vec2 mq = vec2(dot(d, normalize(vec3(-body.z, 0., body.x))), y - body.y) / uBody.w; float sea = smoothstep(.36, .7, vn(mq * 1.5 + 7.3) * .62 + vn(mq * 3.7 + 2.1) * .38), out_ = max(r - .92, 0.); disc = smoothstep(1.03 + e, .9 - e, r);
          col += uBodyC * (disc * (1.02 - .2 * r * r - .34 * sea) + exp(-out_ * 2.2) * .2 * (1. - disc) + exp(-out_ * .42) * .075) * (1. - .8 * cl); col = mix(col, lit, cl * .8); }
        if (uAirZ.w > .5) col = lightSky(d, az);                      // the world of light has neither cloud nor moon
        // the far city: three ranks of towers, each nearer, darker, taller; crowded in places, thin in others
        for (int L = 0; L < 3; L++) {
          float fl = float(L), n = 300. - fl * 85., q = az * n, id = floor(q), f = fract(q), k1 = h11(id + fl * 17.3), k2 = h11(id * 3.7 + fl * 5.1);
          float crowd = .3 + 1.5 * smoothstep(.35, .8, vn(vec2(id * (.045 + .02 * fl), fl * 9.)));
          float h = .009 + fl * .003 + (.03 + fl * .024) * k1 * k1 * crowd, side = abs(f - .5) / (.36 + .16 * k2);
          h *= side > .62 && k2 > .5 ? .8 : 1.; if (side > 1.) h = .007 + .004 * k2; h *= uCity;
          float m = smoothstep(px, -px, y - h);
          if (m > 0. && y > -.02 && uCity > .02) {
            float lift = exp(-max(y, 0.) * 60.); // the street's own light in the haze at its feet
            vec3 b = mix(mix(uFog, uFogTop, .8) + uBand * .10, uFog * .5, fl / 2.4) + uBand * lift * (.2 - .05 * fl);
            vec2 cell = vec2(.0024, .0030) * (1. + fl * .35), w = vec2((f - .5) * 6.28318 / n, y) / cell, wi = floor(w), wf = fract(w); float a = clamp(px / cell.y * 1.5 - .5, 0., 1.);
            float floorLit = step(.7, h21(vec2(wi.y, id + fl * 31.))) * .7, on = step(.74 - floorLit, h21(wi + id * 7.1)), pane = step(.2, wf.x) * step(.34, wf.y);
            float tone = h11(id * 1.7 + fl); vec3 wc = tone < .5 ? uWin[0] : tone < .8 ? uWin[1] : uWin[3]; if (uAirZ.w > .5) wc = vec3(1.6, 1.36, 1.02) * step(.93, h21(wi * 1.7 + id * 3.3)) * step(.3, fract(k2 * 7.)); // in the world of light: few, tiny and warm, for the size of it
            b += wc * mix(on * pane, .24, a) * step(side, .94) * (.24 + .13 * fl) * (.4 + .9 * k2) * (1. - uDay * .6);
            if (k2 > .78 && h > .03 && uAirZ.w < .5) b += mix(uWin[3], vec3(1., .25, .5), step(.9, k2)) * smoothstep(px * 1.5, 0., abs(y - h + px * 2.)) * .5; // a lit crown
            b += uSunC * near * .12; col = mix(col, b, m);
          }
          if (k1 > .62 && uCity > .1 && uAirZ.w < .5) { float bc = smoothstep(px * 2.2 + .0008, 0., length(vec2((f - .5) / n * 6.28, y - h - .0015))) * (.35 + .65 * smoothstep(.3, .9, sin(uTime * 1.9 + id * 1.3))); col += vec3(1., .07, .05) * bc * 1.3; }
        }
        col = mix(col, uFog + uBand * .05 * (1. - uAirZ.w) + uSunC * near * .2, smoothstep(.006, -.03, y));
        col = airSky(col, d);                                         // AIR
        gl_FragColor = vec4(col, 1.);
      }`,
  });
}

// ---------------------------------------------------------------- water: the skyline, broken up
/** glints: up to 12 far-seen lights that stand by the water, [x, z, height, width, colour, strength]: each lays its own broken streak across the bay */
export function waterMaterial(glints = []) {
  const N = 12, P = Array.from({ length: N }, (_, i) => new THREE.Vector4(...(glints[i] || [0, 0, 0, 0]).slice(0, 4))), C = Array.from({ length: N }, (_, i) => (glints[i] ? new THREE.Color(glints[i][4]).multiplyScalar(glints[i][5] ?? 1) : new THREE.Color(0, 0, 0)));
  return base({
    transparent: true, depthWrite: true, // a fifth of what hangs upside down beneath it comes through: see mirrored() in tokyo/index.js
    uniforms: { uGl: { value: P }, uGc: { value: C } },
    vertexShader: /* glsl */ `varying vec3 vWp; void main(){ vWp = position; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }`,
    fragmentShader: /* glsl */ `
      ${COMMON}
      uniform vec3 uWin[4]; uniform vec4 uGl[${N}]; uniform vec3 uGc[${N}]; varying vec3 vWp;
      void main(){
        vec3 v = vWp - cameraPosition; float d = length(v); v /= d;
        vec2 p = vWp.xz, al = normalize(v.xz + 1e-5); // ripples lie in the water, not in the lens: low down they draw themselves out across the view
        float fd = smoothstep(900., 60., d) * .9 + .1;
        float a = vn(p * vec2(.35, .35) + uTime * .5) + vn(p * vec2(.9, .8) - uTime * .4) * .5 + vn(p * .06 + uTime * .1) * .6 - 1.05; a *= fd;
        float rip = vn(p * vec2(.31, .37) + uTime * .35) * .6 + vn(p * vec2(1.02, .9) - uTime * .5) * .4; rip = mix(.5, rip, smoothstep(320., 25., d) * .8); // the fine ones melt together a little way off
        float az = atan(v.x, -v.z) + a * .009, n = 300.;
        float cell = az * n / 6.28318, id = floor(cell), lx = (cell - id - .5 - (h11(id * 5.3) - .5) * .3) / (.1 + .16 * h11(id * 2.9)); // each light a thread with soft edges, not a painted stripe
        float col1 = step(.42, h11(id * 1.37)) * (.3 + .9 * h11(id * 3.1)) * exp(-lx * lx);
        float len = smoothstep(.34, .01, -v.y + a * .05), fr = spow(1. - abs(v.y), 5.);
        vec3 c = mix(uFog * .55, uFogTop * .85 + uGlowC * .05, fr * .85) * (.75 + .5 * rip);
        c += uWin[int(h11(id * 7.7) * 3.99)] * col1 * len * smoothstep(.3, .72, rip) * .34;
        float up = max(-v.y, .002) / max(length(v.xz), .01);
        for (int i = 0; i < ${N}; i++) {
          vec4 g = uGl[i]; if (g.w <= 0.) continue;
          vec2 to = g.xy - p; float D = length(to), off = al.x * to.y - al.y * to.x + (rip - .5) * D * .035 + a * 1.5, hit = dot(al, to) > 0. ? up * D : -1.; // how high up the light the mirrored ray lands
          float k = exp(-sq(off / (g.w * (.6 + .5 * rip) + D * .008))) * smoothstep(-.02, .02, hit) * smoothstep(1.7, .55, hit / max(g.z, 1.)) * smoothstep(.2, .75, rip);
          c += min(uGc[i] * k * (.2 + .8 * fr), vec3(.55)); // never brighter than the lamp itself
        }
        { vec3 q = normalize(vec3(v.x + a * .05, -v.y, v.z + (rip - .5) * .1)); float s = max(0., dot(normalize(q.xz), normalize(uSunD.xz))); c += uSunC * (spow(s, 240.) * smoothstep(.42, .62, rip) * 1.6 + spow(s, 18.) * .2 * (.5 + rip)) * (.25 + .75 * fr); }
        gThin = .5;                                                   // AIR: the lights on the water still show through
        gl_FragColor = vec4(fogged(c, vWp), mix(.78, .9, fr));
      }`,
  });
}

// ---------------------------------------------------------------- the city floor, seen from the skyway: streets, blocks, moving lights
/** mask: red = no ground here (water, sunken road), green = plain paving, no street grid. sea: the edge of the mask carries on outwards */
export function groundMaterial(mask, box, sea = false) {
  return base({
    uniforms: { tMask: { value: mask }, uBox: { value: new THREE.Vector4(...box) } },
    vertexShader: /* glsl */ `varying vec3 vWp; void main(){ vWp = position; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }`,
    fragmentShader: /* glsl */ `
      ${COMMON}
      uniform sampler2D tMask; uniform vec4 uBox; varying vec3 vWp;
      void main(){
        vec2 m = (vWp.xz - uBox.xy) / uBox.zw;
        vec4 mk = ${sea ? 'texture2D(tMask, m)' : 'm.x > 0. && m.x < 1. && m.y > 0. && m.y < 1. ? texture2D(tMask, m) : vec4(0.)'};
        if (mk.r > .5) discard;
        vec2 p = vWp.xz; float d = length(vWp - cameraPosition);
        vec2 q = abs(fract(p / vec2(74., 58.)) - .5) * vec2(74., 58.);
        float street = max(smoothstep(31.5, 32.5, q.x), smoothstep(23.5, 24.5, q.y));
        vec3 c = vec3(.012, .013, .02) * (.7 + .6 * vn(p * .11));
        float lamps = exp(-sq(length(vec2(q.x - 37., mod(p.y, 19.) - 9.5)) / 6.)) + exp(-sq(length(vec2(q.y - 29., mod(p.x, 19.) - 9.5)) / 6.));
        c = mix(c, vec3(.02, .021, .026) * (.75 + .5 * vn(p * .35)), mk.g);
        c += (1. - mk.g) * street * (vec3(.03, .028, .03) + vec3(1., .66, .38) * lamps * .2 * lampOn(vWp));
        c += uAmb * .06 + vec3(1., .95, .85) * headlight(vWp, vec3(0., 1., 0.)) * .1;
        c += c * sunFall(vWp, vec3(0., 1., 0.), sunSeen(vWp, vec3(0., 1., 0.))); // SUN
        gl_FragColor = vec4(fogged(c, vWp), 1.);
      }`,
  });
}
