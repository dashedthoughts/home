// ITO, the place: a painted blue hour you can fly through.
// One idea of light for the whole city: a burning band low in the sky at the end of the street. Everything else is cool and in shadow,
// and the only warm pools are the rooms, the signs and the lamps of the cars. This file holds the paint: the sky, the walls with rooms
// behind the glass, the wet street, the cars, the wires. Distance is eaten in clear steps, one flat layer of haze per building,
// the way a background painter stacks cut layers.
import * as THREE from 'three';
import { shared, GLSL_COMMON, HOURS, additive, overlay } from './materials.js';

export const ID_PLACE = 252; // the post pass gives ids above 251 a soft line in the colour under it, and none far away

// ---------- the grade: every hour repainted around the band at the horizon ----------
const GRADE = {
  night: { zen: [0.02, 0.075, 0.14], mid: [0.25, 0.13, 0.38], hor: [0.84, 0.2, 0.22], glow: [1, 0.58, 0.2], fog: [0.12, 0.16, 0.3], fogD: 0.0022, amb: [0.2, 0.27, 0.43], key: [0.78, 0.36, 0.26], sun: [-0.96, 0.13, -0.2], win: 1, neon: 1, stars: 1, discR: 1.1, wet: 0.75, cloud: 0.55 },
  dusk: { zen: [0.05, 0.13, 0.27], mid: [0.36, 0.22, 0.5], hor: [0.95, 0.36, 0.3], glow: [1, 0.72, 0.34], fog: [0.2, 0.22, 0.4], fogD: 0.002, amb: [0.27, 0.32, 0.5], key: [0.95, 0.5, 0.34], sun: [-0.93, 0.17, 0.3], win: 0.95, neon: 0.9, stars: 0.5, discR: 1.1, wet: 0.3, cloud: 0.6 },
  sunset: { zen: [0.12, 0.2, 0.42], mid: [0.62, 0.32, 0.46], hor: [1, 0.5, 0.26], glow: [1, 0.86, 0.5], fog: [0.46, 0.3, 0.4], fogD: 0.0017, amb: [0.4, 0.36, 0.5], key: [1.2, 0.7, 0.4], sun: [-0.92, 0.22, -0.28], win: 0.7, neon: 0.65, stars: 0, discR: 0.9955, wet: 0.2, cloud: 0.7 },
  late: { zen: [0.012, 0.03, 0.07], mid: [0.03, 0.1, 0.16], hor: [0.1, 0.34, 0.3], glow: [0.5, 0.8, 0.46], fog: [0.04, 0.1, 0.15], fogD: 0.0023, amb: [0.14, 0.22, 0.34], key: [0.3, 0.55, 0.5], sun: [0.5, 0.16, 0.84], win: 0.7, neon: 1, stars: 1, discR: 1.1, wet: 0.55, cloud: 0.35 },
  storm: { zen: [0.05, 0.07, 0.11], mid: [0.11, 0.15, 0.21], hor: [0.24, 0.3, 0.36], glow: [0.4, 0.45, 0.47], fog: [0.15, 0.2, 0.27], fogD: 0.0042, amb: [0.26, 0.31, 0.42], key: [0.3, 0.34, 0.4], sun: [-0.5, 0.3, 0.8], win: 1, neon: 1, stars: 0, discR: 1.1, wet: 1, cloud: 1 },
  dawn: { zen: [0.2, 0.34, 0.6], mid: [0.72, 0.5, 0.62], hor: [1, 0.66, 0.46], glow: [1, 0.92, 0.7], fog: [0.62, 0.5, 0.58], fogD: 0.0014, amb: [0.5, 0.46, 0.62], key: [1.2, 0.86, 0.6], sun: [0.9, 0.2, 0.25], win: 0.4, neon: 0.35, stars: 0, discR: 0.991, wet: 0.5, cloud: 0.75 },
};
for (const k in GRADE) if (HOURS[k]) Object.assign(HOURS[k], GRADE[k], { sun: new THREE.Vector3(...GRADE[k].sun).normalize() });

// uniforms that only the place reads; followLight() keeps them in step with the hour
export const placeU = { uBurn: { value: new THREE.Vector2(-1, 0) }, uBurnY: { value: 0.1 } };
export function followLight() {
  const s = shared.uSun.value, l = Math.hypot(s.x, s.z) || 1;
  placeU.uBurn.value.set(s.x / l, s.z / l); placeU.uBurnY.value = s.y;
}

// sky gradient, haze in steps, soft noise: shared by every material of the place
export const PLACE_GLSL = /* glsl */ `
uniform vec3 uZen; uniform vec3 uMid; uniform vec3 uHor; uniform vec3 uGlowC; uniform vec2 uBurn; uniform float uBurnY;
float vnoise(vec2 p) { vec2 i = floor(p); vec2 f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hash21(i), hash21(i + vec2(1.0, 0.0)), f.x), mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), f.x), f.y); }
// how far round toward the burning quarter a direction looks: 0 away, 1 straight at it
float toBurn(vec3 d) { float w = 0.5 + 0.5 * dot(normalize(d.xz + vec2(0.00013, 0.00017)), uBurn); return w * w * w; }
vec3 skyGrad(vec3 d) {
  float w = toBurn(d);
  float h = max(d.y, 0.0);
  vec3 low = mix(mix(uMid, uHor, 0.3), uGlowC, w);
  vec3 c = mix(low, mix(uMid, uHor, 0.2 + 0.8 * w), smoothstep(0.0, 0.035 + 0.075 * w, h));
  c = mix(c, uMid, smoothstep(0.045, 0.17 + 0.15 * w, h));
  c = mix(c, uZen, smoothstep(0.13, 0.58, h));
  return c;
}
// distance in four clear steps, like stacked cut layers
float hazeAmt(float d) {
  float k = uFogD / 0.0022;
  float a = 0.2 * smoothstep(75.0, 105.0, d) + 0.22 * smoothstep(185.0, 225.0, d) + 0.22 * smoothstep(330.0, 390.0, d) + 0.2 * smoothstep(540.0, 660.0, d) + 0.08 * smoothstep(800.0, 1100.0, d);
  return clamp(a * k, 0.0, 0.95);
}
vec3 hazeCol(vec3 V) {
  float w = toBurn(V);
  float low = 1.0 - smoothstep(-0.05, 0.3, V.y);
  return mix(uFogC, mix(uHor, uGlowC, 0.35) * 0.82, w * (0.35 + 0.5 * low));
}
vec3 hazeIt(vec3 c, float d, vec3 V) { return mix(c, hazeCol(V), hazeAmt(d)); }
`;

const U = () => ({ ...shared, ...placeU });

// ---------- the sky ----------
export function placeSky() {
  return new THREE.ShaderMaterial({
    uniforms: U(), side: THREE.BackSide, depthWrite: false,
    vertexShader: /* glsl */ `varying vec3 vD; void main() { vD = normalize(position); vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.0); gl_Position = p.xyww; }`,
    fragmentShader: /* glsl */ `
      ${GLSL_COMMON}
      ${PLACE_GLSL}
      uniform vec3 uDisc; uniform float uDiscR; uniform float uStars; uniform float uCloud;
      varying vec3 vD;
      float fbm(vec2 p) { return vnoise(p) * 0.55 + vnoise(p * 2.3 + 7.1) * 0.3 + vnoise(p * 5.1 + 3.3) * 0.15; }
      void main() {
        vec3 d = normalize(vD);
        float h = d.y;
        float w = toBurn(d);
        vec3 c = skyGrad(d);
        vec3 b3 = normalize(vec3(uBurn.x, max(uBurnY, 0.0) * 0.6, uBurn.y));
        float m = max(dot(d, b3), 0.0);
        // the furnace itself: a wide soft bloom where the sun went
        c += uGlowC * pow(m, 10.0) * 0.32 * (1.0 - smoothstep(0.0, 0.3, h));
        // a few stars, high up, some brighter than the rest
        float az = atan(d.z, d.x);
        vec2 sp = vec2(az * 70.0, h * 70.0); vec2 si = floor(sp); vec2 sf = fract(sp) - 0.5;
        float sh = hash21(si);
        float star = (1.0 - smoothstep(0.0, 0.16 + 0.2 * fract(sh * 91.0), length(sf))) * step(0.972, sh);
        c += vec3(0.82, 0.9, 1.0) * star * smoothstep(0.2, 0.5, h) * uStars * (0.35 + 0.65 * fract(sh * 37.0));
        // a thin moon, away from the fire
        vec3 md = normalize(vec3(-uBurn.x * 0.6 + uBurn.y * 0.5, 0.58, -uBurn.y * 0.6 - uBurn.x * 0.5));
        float mm = dot(d, md);
        vec3 mt = normalize(cross(md, vec3(0.0, 1.0, 0.0)));
        vec3 off = d - md * mm;
        float mr = length(off) / 0.022;
        float cut = length(off - (mt * 0.011 + vec3(0.0, 0.004, 0.0))) / 0.022;
        float moon = (1.0 - smoothstep(0.9, 1.0, mr)) * smoothstep(0.86, 0.98, cut) * step(0.0, mm);
        c = mix(c, vec3(0.97, 0.95, 0.84), moon * uStars);
        c += vec3(0.5, 0.6, 0.75) * 0.1 * uStars * (1.0 - smoothstep(0.0, 6.0, mr)) * step(0.0, mm);
        // the sun, when it is up
        float disc = smoothstep(uDiscR - 0.0004, uDiscR + 0.0004, dot(d, uSun));
        c = mix(c, uDisc, disc * step(uDiscR, 0.9999));
        // long flat clouds on a high plane, lit from below by the fire
        float hc = max(h, 0.0) + 0.06;
        vec2 pl = d.xz / hc;
        vec2 q = vec2(dot(pl, vec2(-uBurn.y, uBurn.x)) * 0.11, dot(pl, uBurn) * 0.52) + vec2(uTime * 0.004, 0.0);
        float n = fbm(q);
        float th = 1.0 - uCloud * 0.62;
        float cl = smoothstep(th, th + 0.16, n);
        float n2 = fbm(q + vec2(0.0, 0.09));
        float under = clamp((n - n2) * 9.0 + 0.45, 0.0, 1.0); // thinner toward the light: this edge burns
        float lowK = 1.0 - smoothstep(0.03, 0.42, h);
        vec3 body = mix(uZen, uMid, 0.42) * 0.82 + uHor * 0.06;
        vec3 fire = mix(mix(uMid, uHor, 0.55), mix(uHor, uGlowC, 0.75), w);
        vec3 cc = mix(body, fire, under * (0.2 + 0.8 * lowK) * (0.35 + 0.65 * w));
        cc = mix(cc, fire * 1.08, smoothstep(th + 0.1, th, n) * lowK * w * 0.7);
        float fadeUp = 1.0 - smoothstep(0.45, 0.85, h);
        c = mix(c, cc, cl * fadeUp * smoothstep(-0.02, 0.03, h) * 0.93);
        // far ridges and one great mountain where the light is, as flat layers
        float mw = abs(atan(d.z, -d.x));
        float peak = max(0.0, 0.118 - pow(mw, 0.82) * 0.16); peak = min(peak, 0.1 + 0.004 * sin(mw * 300.0));
        float ridge = 0.02 + 0.022 * vnoise(vec2(az * 9.0, 4.0)) + 0.008 * vnoise(vec2(az * 31.0, 2.0));
        vec3 hz = hazeCol(d);
        float snow = step(0.074 + 0.012 * vnoise(vec2(mw * 60.0, 1.0)), h);
        vec3 mtn = mix(mix(uMid, uZen, 0.45), hz, 0.55);
        mtn = mix(mtn, mix(mtn, uGlowC, 0.45), snow * 0.7);
        c = mix(c, mtn, step(h, peak) * step(-0.02, h));
        c = mix(c, mix(uZen * 0.9 + uMid * 0.25, hz, 0.62), step(h, ridge));
        // below the horizon there is only haze
        c = mix(c, hz, smoothstep(0.004, -0.03, h));
        gl_FragColor = vec4(c, 0.0);
      }`,
  });
}

// ---------- walls, roofs, props: paint, rooms behind the glass, shop fronts ----------
export function placeBuilding() {
  return new THREE.ShaderMaterial({
    uniforms: U(),
    vertexShader: /* glsl */ `
      attribute vec3 aCol; attribute float aId; attribute float aStyle; attribute float aSeed; attribute float aLit; attribute vec2 aCen;
      varying vec3 vW; varying vec3 vN; flat varying float vId; varying vec3 vCol; flat varying float vSeed; flat varying float vLit; flat varying float vStyle; varying vec2 vCen;
      void main() {
        vW = position; vN = normal; vId = aId; vCol = aCol; vSeed = aSeed; vLit = aLit; vStyle = aStyle; vCen = aCen;
        gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: /* glsl */ `
      ${GLSL_COMMON}
      ${PLACE_GLSL}
      varying vec3 vW; varying vec3 vN; flat varying float vId; varying vec3 vCol; flat varying float vSeed; flat varying float vLit; flat varying float vStyle; varying vec2 vCen;
      vec3 shopHue(float h) {
        vec3 c = vec3(1.0, 0.3, 0.42);
        if (h > 0.2) c = vec3(1.0, 0.7, 0.3);
        if (h > 0.45) c = vec3(0.3, 0.85, 0.9);
        if (h > 0.62) c = vec3(1.0, 0.45, 0.22);
        if (h > 0.8) c = vec3(0.62, 0.9, 0.5);
        return c;
      }
      vec3 roomHue(float h) {
        vec3 c = vec3(1.0, 0.7, 0.38);
        if (h > 0.5) c = vec3(1.0, 0.82, 0.55);
        if (h > 0.74) c = vec3(0.8, 0.94, 0.86);
        if (h > 0.9) c = vec3(0.4, 0.6, 1.0);
        if (h > 0.965) c = vec3(1.0, 0.4, 0.46);
        return c;
      }
      float inBox(vec2 p, vec4 r) { return step(r.x, p.x) * step(p.x, r.y) * step(r.z, p.y) * step(p.y, r.w); }
      // a room seen through its window: o is where the eye's ray meets the glass (metres in the bay), dir the ray; returns paint and how deep it went
      vec3 room(vec3 o, vec3 dir, vec2 sz, float rd, vec3 L, float hs, float office, float closeK) {
        float tx = (dir.x > 0.0 ? sz.x - o.x : o.x) / (abs(dir.x) + 0.0001);
        float ty = (dir.y > 0.0 ? sz.y - o.y : o.y) / (abs(dir.y) + 0.0001);
        float tz = rd / max(dir.z, 0.02);
        float t = min(tz, min(tx, ty));
        vec3 hp = o + dir * t;
        vec2 uv = clamp(hp.xy / sz, 0.0, 1.0);
        float dep = clamp(hp.z / rd, 0.0, 1.0);
        float isBack = tz < min(tx, ty) ? 1.0 : 0.0;
        float isSide = tx < ty ? 1.0 : 0.0;
        float up = dir.y > 0.0 ? 1.0 : 0.0;
        // the back wall: a lamp, something tall, something low, now and then somebody
        float lx = 0.22 + 0.56 * fract(hs * 13.0);
        vec2 ld = (uv - vec2(lx, 0.66)) * vec2(sz.x / sz.y, 1.0);
        float lamp = exp(-dot(ld, ld) * 5.0);
        float bw = 0.5 + 0.75 * lamp;
        float fx = fract(hs * 29.0);
        float low = step(uv.y, 0.3 + 0.08 * fract(hs * 5.0)) * step(abs(uv.x - (0.2 + 0.6 * fx)), 0.24);
        float tall = step(uv.y, 0.74) * step(abs(uv.x - fract(fx + 0.47)), 0.1) * step(0.35, fract(hs * 3.0));
        float pic = inBox(uv, vec4(fract(fx + 0.2) * 0.7 + 0.08, fract(fx + 0.2) * 0.7 + 0.22, 0.52, 0.7));
        vec2 pp = (uv - vec2(0.3 + 0.4 * fract(hs * 17.0), 0.5)) * vec2(sz.x / sz.y, 1.0);
        float man = (step(length(pp), 0.045) + step(abs(pp.x), 0.075) * step(pp.y, -0.06)) * step(0.74, fract(hs * 7.0));
        float dark = clamp(low + tall + man, 0.0, 1.0);
        bw = mix(bw, bw * 1.25, pic * (1.0 - dark) * closeK);
        bw = mix(bw, 0.13, dark * mix(0.5, 1.0, closeK));
        float shelf = step(0.5, fract(uv.y * 5.0)) * step(0.3, uv.y) * office;
        bw *= 1.0 - 0.25 * shelf * closeK;
        // ceiling with its light, floor, side walls
        float tube = step(abs(fract(hp.z / rd * 2.0 + 0.5) - 0.5), 0.09) * office;
        float cei = 0.72 + 1.0 * tube + 0.5 * exp(-abs(uv.x - lx) * 3.0) * (1.0 - office);
        float flo = 0.3 + 0.2 * lamp;
        float sid = 0.44 + 0.2 * uv.y;
        float sh = mix(mix(mix(flo, cei, up), sid, isSide), bw, isBack);
        sh *= mix(1.08, 0.66, dep);
        return L * sh;
      }
      void main() {
        vec3 n = normalize(vN);
        float st = floor(vStyle + 0.5);
        vec3 dv = vW - uCamPos;
        float dist = length(dv);
        vec3 V = dv / max(dist, 0.001);
        float hd = length(vCen - uCamPos.xz);
        float vert = step(abs(n.y), 0.5);
        float ax = step(0.5, abs(n.x));
        float u = mix(vW.x, vW.z, ax);
        float vu = mix(V.x, V.z, ax);
        float vn = max(-dot(V, n), 0.0);
        // muted film colour: the inks of the sim pulled toward worn concrete and tile
        float lum = dot(vCol, vec3(0.3, 0.5, 0.2));
        vec3 base = mix(vec3(lum) * vec3(0.96, 0.98, 1.06), vCol, 0.42) * 0.92 + 0.03;
        float emis = 0.0;
        vec3 col = vec3(0.0);
        // light: cool sky from above that fades into the street, the last fire on whatever faces it and stands tall enough
        float gy = clamp(vW.y / 80.0, 0.0, 1.0);
        float shadeY = 10.0 + 26.0 * hash11(vSeed * 3.1 + 0.7);
        float face = max(dot(n.xz, uBurn), 0.0);
        float key = face * smoothstep(-4.0, 26.0, vW.y - shadeY) * vert;
        vec3 amb = uAmb * (0.6 + 0.62 * gy) * (0.84 + 0.16 * n.y);
        // big soft blotches and runs: a wall is never one colour
        float blot = vnoise(vec2(u, vW.y) * 0.045 + vSeed) * 0.6 + vnoise(vec2(u * 0.33, vW.y * 0.11) + vSeed * 2.0) * 0.4;
        float px0 = max(fwidth(u), fwidth(vW.y));
        float nearK = 1.0 - smoothstep(0.03, 0.25, px0);
        float run = vnoise(vec2(u * 1.7, vW.y * 0.09 + vSeed * 5.0));
        if (st > 29.5) { // paint that makes its own light (lamps, lanterns, machines)
          col = mix(vCol, vec3(1.0), 0.18) * (0.8 + 0.4 * uWin);
          emis = 1.0;
        } else if (st > 19.5 && st < 20.5) { // leaves, in three dabs of paint
          float d1 = vnoise(vW.xz * 1.9 + vW.y * 1.3) * 0.6 + vnoise(vec2(vW.x + vW.z, vW.y) * 4.3) * 0.4;
          float lk = n.y * 0.5 + 0.2 * dot(n.xz, uBurn) + (d1 - 0.5) * 1.5;
          float t1 = smoothstep(-0.2, -0.12, lk), t2 = smoothstep(0.42, 0.5, lk);
          vec3 lo = vCol * uAmb * 0.62 * vec3(0.8, 0.95, 1.2);
          vec3 mi = vCol * uAmb * 1.15;
          vec3 hi = vCol * (uAmb * 1.5 + uKey * (0.25 + 0.5 * max(dot(n.xz, uBurn), 0.0))) + vec3(0.03, 0.035, 0.02);
          col = mix(mix(lo, mi, t1), hi, t2);
          // lamps and signs from below
          col += vCol * vec3(1.0, 0.72, 0.4) * 0.3 * uNeon * smoothstep(0.2, -0.7, n.y) * (1.0 - smoothstep(4.0, 11.0, vW.y));
        } else if (st > 20.5 && st < 21.5) { // bark
          float bk = vnoise(vec2((vW.x + vW.z) * 6.0, vW.y * 0.9));
          col = vCol * (0.78 + 0.4 * bk) * (amb + uKey * face * 0.5) + vCol * vec3(1.0, 0.7, 0.42) * 0.25 * uNeon * (1.0 - smoothstep(0.5, 5.0, vW.y));
        } else if (vert < 0.5) {
          // roofs and tops: they hold the sky, with a little of the fire; undersides hold the street
          float topK = step(0.0, n.y);
          vec3 rb = base * (0.74 + 0.3 * blot);
          vec2 g = abs(fract(vW.xz / 3.0) - 0.5);
          rb *= 1.0 - 0.1 * step(0.47, max(g.x, g.y)) * nearK * step(0.01, vLit);
          vec3 top = rb * (uAmb * 1.25 + uKey * (0.1 + 0.14 * uBurnY) + skyGrad(vec3(V.x, 0.4, V.z)) * 0.08);
          vec3 und = base * (uAmb * 0.42 + vec3(1.0, 0.66, 0.36) * 0.2 * uNeon * (1.0 - smoothstep(3.0, 9.0, vW.y)));
          col = mix(und, top, topK);
        } else {
          vec3 wall = base * (0.8 + 0.34 * blot);
          wall *= 1.0 - 0.16 * smoothstep(0.45, 0.8, run) * nearK;
          vec3 lightW = amb + uKey * key;
          // the glow of the shops climbs the first floors
          float bay = floor(u / 5.4);
          float sh1 = hash21(vec2(bay, 3.0 + ax * 7.0));
          float shut = step(0.84, hash21(vec2(bay * 1.3, 9.0 + ax)));
          vec3 hue = shopHue(sh1);
          float ground = step(0.01, vLit) * (1.0 - step(8.5, st) * step(st, 9.5));
          lightW += mix(vec3(1.0, 0.8, 0.56), hue, 0.6) * 0.5 * uNeon * (1.0 - shut * 0.8) * exp(-max(vW.y - 4.4, 0.0) / 5.5) * ground;
          col = wall * lightW;
          if (st > 8.5 && st < 9.5) { // lattice steel: bright members over dark gaps
            vec2 q = vec2(u, vW.y) / 2.6; vec2 f = fract(q);
            float pxl = max(fwidth(q.x), fwidth(q.y));
            float x1 = abs(f.x - f.y), x2 = abs(f.x + f.y - 1.0), ed = min(min(f.y, 1.0 - f.y), min(f.x, 1.0 - f.x));
            float mm = max(step(min(x1, x2), 0.1), step(ed, 0.09));
            vec3 gap = hazeCol(V) * 0.5 + uZen * 0.2;
            col = mix(mix(gap, col, mm), mix(gap, col, 0.55), smoothstep(0.15, 0.4, pxl));
          }
          if (vLit > 0.0) {
            vec2 sz = vec2(3.0, 3.8); vec4 w = vec4(0.2, 0.8, 0.26, 0.8); float grp = 1.0; float glassy = 0.0; float panes = 2.0; float circ = 0.0; float none = 0.0; float ledge = 1.0; float fin = 0.0;
            if (st > 0.5 && st < 1.5) { sz = vec2(2.6, 4.0); w = vec4(0.0, 1.0, 0.3, 0.8); grp = 3.0; panes = 1.0; }
            if (st > 1.5 && st < 2.5) { sz = vec2(1.9, 4.2); w = vec4(0.3, 0.76, 0.06, 0.94); grp = 2.0; panes = 1.0; fin = 1.0; ledge = 0.0; }
            if (st > 2.5 && st < 3.5) { sz = vec2(5.2, 4.5); w = vec4(0.26, 0.74, 0.22, 0.8); circ = 1.0; panes = 1.0; ledge = 0.0; }
            if (st > 3.5 && st < 4.5) { sz = vec2(3.4, 4.4); w = vec4(0.02, 0.98, 0.04, 0.96); glassy = 1.0; grp = 2.0; panes = 1.0; ledge = 0.0; }
            if (st > 4.5 && st < 5.5) { sz = vec2(4.4, 3.6); w = vec4(0.12, 0.88, 0.05, 0.84); }
            if (st > 5.5 && st < 6.5) { sz = vec2(3.6, 4.1); w = vec4(0.28, 0.72, 0.26, 0.78); }
            if (st > 6.5 && st < 7.5) { sz = vec2(4.0, 4.0); none = 1.0; }
            if (st > 7.5 && st < 8.5) { sz = vec2(3.0, 9.0); w = vec4(0.08, 0.92, 0.68, 0.86); panes = 3.0; ledge = 0.0; }
            if (st > 8.5) { sz = vec2(3.2, 4.0); w = vec4(0.05, 0.95, 0.28, 0.84); grp = 2.0; panes = 1.0; }
            float yy = vW.y - 4.7;
            vec2 cell = vec2(u, yy) / sz; vec2 id = floor(cell); vec2 f = fract(cell);
            float px = max(fwidth(u) / sz.x, fwidth(vW.y) / sz.y);
            float closeK = 1.0 - smoothstep(0.02, 0.09, px);
            float lod = smoothstep(0.1, 0.32, px);
            vec2 gid = vec2(floor(id.x / grp), id.y);
            float row = hash21(vec2(id.y, vSeed));
            float rate = vLit * (0.22 + 0.78 * row * row) * uWin;
            float lit = step(hash21(gid + vSeed * 13.1), rate);
            float hs = hash21(id * 1.31 + vSeed * 3.7);
            float hk = hash21(gid.yx * 0.77 + vSeed);
            float office = step(0.5, glassy + step(0.5, st) * step(st, 1.5) + step(8.5, st));
            vec3 L = roomHue(mix(hk, 0.5 + hk * 0.4, office));
            float tv = step(0.9, hk) * step(hk, 0.965) * (1.0 - office);
            L *= 1.0 - tv * 0.3 * uFlicker * step(0.5, hash11(floor(uTime * 2.5) + hs * 77.0));
            L *= 0.8 + 0.3 * fract(hs * 3.3);
            // the wall itself: a ledge at every floor that catches the sky and throws a line of shadow, runs of dirt under each sill
            float sill = smoothstep(w.z, w.z - 0.2, f.y) * step(w.x, f.x) * step(f.x, w.y) * (1.0 - none) * (1.0 - glassy);
            vec3 wc = col * (1.0 - 0.22 * sill * smoothstep(0.3, 0.75, vnoise(vec2(u * 6.0, vSeed))) * closeK);
            float lg = step(0.93, f.y) * ledge;
            wc = mix(wc, base * (uAmb * 1.35 + uKey * key * 1.2) * 1.05, lg * closeK * 0.85);
            wc *= 1.0 - 0.3 * closeK * ledge * smoothstep(0.83, 0.93, f.y) * (1.0 - lg);
            if (st > 5.5 && st < 6.5) { vec2 bk = vec2(u / 0.9 + floor(vW.y / 0.32) * 0.5, vW.y / 0.32); vec2 bf = fract(bk); float bK = 1.0 - smoothstep(0.1, 0.35, fwidth(bk.y)); wc *= 1.0 - 0.2 * bK * max(step(0.93, bf.x), step(0.84, bf.y)); wc *= 0.9 + 0.2 * hash21(floor(bk)) * bK; }
            if (fin > 0.5) wc *= 0.8 + 0.3 * smoothstep(0.0, 0.12, f.x) * smoothstep(0.3, 0.2, f.x);
            if (none > 0.5) { vec2 pj = abs(fract(vec2(u, vW.y) / vec2(4.0, 2.0)) - 0.5); wc *= 1.0 - 0.14 * closeK * step(0.485, max(pj.x, pj.y)); }
            // drain pipes and the odd air unit, painted on
            float pipeK = step(0.72, hash21(vec2(id.x, vSeed * 5.0))) * (1.0 - glassy) * closeK;
            float pd = abs(f.x - 0.045) * sz.x;
            wc = mix(wc, wc * 0.5, pipeK * step(pd, 0.07));
            wc = mix(wc, wc * 1.5 + 0.02, pipeK * step(abs(pd - 0.02), 0.014));
            float acK = step(0.66, hash21(id * 2.3 + vSeed)) * step(0.5, step(4.5, st) * step(st, 6.5) + step(st, 0.5)) * closeK;
            vec2 ap = (f - vec2(w.y - 0.02, w.z - 0.03)) * sz;
            float acB = step(-0.85, ap.x) * step(ap.x, 0.0) * step(-0.6, ap.y) * step(ap.y, 0.0);
            vec3 acC = vec3(0.56, 0.58, 0.6) * (amb * 1.3 + uKey * key) * (1.0 - 0.6 * step(length(ap - vec2(-0.5, -0.3)), 0.22));
            wc = mix(wc, acC, acB * acK);
            wc *= 1.0 - 0.3 * acK * step(-0.85, ap.x) * step(ap.x, 0.0) * step(-0.75, ap.y) * step(ap.y, -0.6);
            // the hole in the wall has thickness: where the ray would pass the glass plane outside the hole, we see the reveal
            float ivn = 1.0 / max(vn, 0.1);
            vec2 slope = vec2(vu, V.y) * ivn;
            float rec = mix(0.24, 0.08, glassy);
            vec2 fg = f + slope * rec / sz;
            float hole = inBox(f, w), glassIn = inBox(fg, w);
            if (circ > 0.5) { vec2 qh = (f - vec2(0.5, 0.52)) * vec2(sz.x / sz.y, 1.0); vec2 qg = (fg - vec2(0.5, 0.52)) * vec2(sz.x / sz.y, 1.0); hole = step(length(qh), 0.3); glassIn = step(length(qg), 0.3); }
            hole *= 1.0 - none;
            float lintel = step(w.w, fg.y), sillTop = step(fg.y, w.z);
            vec3 reveal = wc * mix(mix(0.62, 0.36, lintel), 1.25, sillTop);
            // glass: frame, mullions, then whatever the room behind is doing
            vec2 gp = (fg - w.xz) / (w.yw - w.xz);
            vec2 fw = vec2(0.07, 0.07) / (sz * (w.yw - w.xz));
            float frame = 1.0 - step(fw.x, gp.x) * step(gp.x, 1.0 - fw.x) * step(fw.y, gp.y) * step(gp.y, 1.0 - fw.y);
            float mul2 = step(abs(fract(gp.x * panes) - 0.5), 0.5 - fw.x * panes * 0.5);
            frame = max(frame, (1.0 - mul2) * step(1.5, panes));
            frame = max(frame, step(abs(gp.y - 0.62), fw.y * 0.45) * glassy);
            frame *= 1.0 - circ;
            vec3 dir = vec3(vu, V.y, max(vn, 0.02));
            vec3 o = vec3(fg * sz, 0.0);
            vec3 rm = room(o, dir, sz, mix(4.4, 7.0, office), L, hs, office, closeK);
            vec3 darkRm = (rm * 0.035 + vec3(0.012, 0.016, 0.03)) * (0.6 + uWin * 0.4);
            vec3 inside = mix(darkRm, rm * (0.92 + 0.3 * uWin), lit);
            // blinds half drawn, or curtains at the sides
            float hb = hash21(id * 1.7 + vSeed + 5.0);
            float drop = step(0.28, hb) * mix(0.2 + 0.5 * fract(hb * 7.0), 1.0, step(0.6, hb)) * (1.0 - step(0.78, hb));
            drop *= 1.0 - glassy * 0.6;
            float blind = step(1.0 - drop, gp.y);
            float slat = 0.8 + 0.2 * step(0.5, fract(gp.y * (w.w - w.z) * sz.y * 9.0)) * closeK;
            vec3 blindC = mix(vec3(0.1, 0.11, 0.15) * (amb * 2.0 + 0.2), L * 0.6, lit) * slat;
            float cw = 0.14 + 0.14 * fract(hb * 13.0);
            float curt = step(0.78, hb) * step(0.5 - cw, abs(gp.x - 0.5)) * (1.0 - glassy);
            vec3 curtC = mix(vec3(0.09, 0.09, 0.13) * (amb * 2.0 + 0.2), L * mix(vec3(0.55, 0.42, 0.36), vec3(0.4, 0.5, 0.52), step(0.5, fract(hb * 5.0))), lit) * (0.82 + 0.18 * sin(gp.x * 70.0) * closeK);
            inside = mix(inside, blindC, blind);
            inside = mix(inside, curtC, curt * (1.0 - blind));
            // the glass holds the sky: every pane leans a little differently
            vec3 R = V + 2.0 * vn * n;
            R.y = abs(R.y) + (hash21(id + vSeed * 2.0) - 0.5) * 0.14 + 0.03;
            float fres = 0.1 + 0.55 * pow(1.0 - vn, 3.0);
            vec3 sky = skyGrad(normalize(R));
            vec3 glass = inside * (1.0 - fres * 0.5) + sky * fres * mix(1.0, 0.55, lit) * (0.75 + 0.5 * glassy);
            vec3 frameC = mix(wc * 0.4, vec3(0.2, 0.22, 0.26) * (amb * 1.6 + uKey * key), 0.5);
            glass = mix(glass, frameC, frame * closeK);
            vec3 near = mix(wc, mix(reveal, glass, glassIn), hole);
            float litN = hole * glassIn * lit * (1.0 - frame * closeK);
            // far away the pattern averages out instead of shimmering
            float area = clamp((w.y - w.x) * (w.w - w.z), 0.0, 1.0) * (1.0 - none);
            if (circ > 0.5) area = 0.22;
            vec3 avgG = mix(vec3(0.014, 0.02, 0.035) + sky * fres * 0.8, L * 0.6, rate * 0.72);
            vec3 avg = mix(wc, avgG, area);
            col = mix(near, avg, lod);
            emis = mix(litN, rate * area * 0.7, lod);
            if (st > 9.5) { // one great brace across the face
              vec2 b2 = fract(vec2(u, vW.y) / 26.0); float mb = min(abs(b2.x - b2.y), abs(b2.x + b2.y - 1.0));
              col = mix(col, vec3(0.8, 0.8, 0.84) * (amb * 1.2 + uKey * key), step(mb, 0.032));
              emis *= 1.0 - step(mb, 0.032);
            }
            // the ground floor is all shops
            if (yy < 0.0 && st < 8.5) {
              float s = u / 5.4; float sf = fract(s);
              float spx = fwidth(u) / 5.4;
              float sClose = 1.0 - smoothstep(0.01, 0.05, spx);
              vec2 sg = vec2(sf, vW.y / 3.4) + slope * 0.18 / vec2(5.4, 3.4);
              vec3 Ls = mix(vec3(1.0, 0.84, 0.6), hue, 0.22) * (0.7 + 0.5 * uWin);
              vec3 so = vec3(sg * vec2(5.4, 3.4), 0.0);
              vec3 srm = room(so, dir, vec2(5.4, 3.4), 5.5, Ls, sh1 * 7.0 + bay * 0.37, 1.0, sClose);
              // goods on shelves near the glass
              float shelfY = step(0.14, sg.y) * step(sg.y, 0.6);
              float goods = step(0.45, hash21(vec2(floor(sg.x * 18.0), floor(sg.y * 9.0) + bay))) * shelfY * step(0.1, sg.x) * step(sg.x, 0.62);
              srm = mix(srm, srm * mix(vec3(0.5, 0.36, 0.34), hue * 0.8, hash21(vec2(floor(sg.x * 18.0), bay))), goods * 0.75 * sClose);
              // door, posts, plinth
              float door = step(abs(sg.x - 0.78), 0.1) * step(sg.y, 0.74);
              float doorF = door * (1.0 - step(abs(sg.x - 0.78), 0.085) * step(sg.y, 0.71)) + step(abs(sg.x - 0.78), 0.006) * step(sg.y, 0.71);
              vec3 front = srm;
              front = mix(front, vec3(0.07, 0.07, 0.1), clamp(doorF, 0.0, 1.0) * sClose);
              vec3 sR = V + 2.0 * vn * n; sR.y = abs(sR.y) + 0.04;
              front += skyGrad(normalize(sR)) * (0.06 + 0.3 * pow(1.0 - vn, 3.0));
              float shutY = fract(vW.y * 5.0);
              vec3 shutC = base * 0.7 * (0.75 + 0.3 * smoothstep(0.0, 0.5, shutY)) * (lightW + vec3(0.05));
              front = mix(front, shutC, shut);
              float post = max(step(sf, 0.05), step(0.95, sf));
              float plinth = step(vW.y, 0.32);
              front = mix(front, wall * (amb + vec3(1.0, 0.75, 0.5) * 0.12 * uNeon) * 0.8, max(post, plinth));
              // the fascia: a light box with the shop's marks on it
              float fy = (vW.y - 3.55) / 0.85;
              float inF = step(0.0, fy) * step(fy, 1.0) * step(0.03, sf) * step(sf, 0.97);
              float gx = sf * 9.0; vec2 gl = vec2(fract(gx), fy);
              float gi = floor(gx);
              float on = step(1.0, gi) * step(gi, 1.0 + floor(2.0 + 4.0 * fract(sh1 * 9.0)));
              vec2 gc = floor(vec2(gl.x * 4.0, (gl.y - 0.2) * 5.0));
              float mark = step(0.42, hash21(gc + vec2(gi * 7.0, bay))) * step(0.12, gl.x) * step(gl.x, 0.88) * step(0.2, gl.y) * step(gl.y, 0.8) * on;
              float darkBox = step(0.5, fract(sh1 * 5.0));
              vec3 boxC = mix(hue * (0.75 + 0.35 * (1.0 - abs(fy - 0.5) * 2.0)), vec3(0.06, 0.05, 0.09), darkBox);
              vec3 markC = mix(vec3(0.08, 0.05, 0.1), mix(hue, vec3(1.0), 0.45) * 1.15, darkBox);
              vec3 fas = mix(boxC, markC, mark * sClose) * (0.5 + 0.6 * uNeon) * (1.0 - shut * 0.75);
              fas = mix(fas, mix(boxC, markC, 0.3 * on) * (0.5 + 0.6 * uNeon) * (1.0 - shut * 0.75), 1.0 - sClose);
              vec3 band = wall * (amb + mix(vec3(1.0, 0.8, 0.56), hue, 0.6) * 0.45 * uNeon * (1.0 - shut * 0.8));
              vec3 sh = mix(mix(front, band, step(3.4, vW.y)), fas, inF);
              float sEm = mix((1.0 - shut) * (1.0 - max(post, plinth)) * step(vW.y, 3.4), (1.0 - shut * 0.75) * (1.0 - darkBox * (1.0 - mark)), inF);
              vec3 shFar = mix(mix(Ls * 0.62, shutC, shut), boxC * (0.5 + 0.6 * uNeon) * (1.0 - shut * 0.75), step(3.4, vW.y));
              col = mix(sh, shFar, smoothstep(0.08, 0.25, spx));
              emis = mix(sEm, 0.7 * (1.0 - shut), smoothstep(0.08, 0.25, spx));
            }
          }
        }
        // lights carry through the haze further than walls do
        float hz = hazeAmt(hd) * (1.0 - 0.5 * clamp(emis, 0.0, 1.0));
        col = mix(col, hazeCol(V), hz);
        gl_FragColor = vec4(col, vId);
      }`,
  });
}

// ---------- the street: wet asphalt that holds the sky, the signs and the lamps ----------
export function placeGround(city) {
  const sx = city.sx.slice(), sz = city.sz.slice(), wx = city.wx.slice(), wz = city.wz.slice();
  return new THREE.ShaderMaterial({
    uniforms: { ...U(), uSX: { value: sx }, uSZ: { value: sz }, uWX: { value: wx }, uWZ: { value: wz }, uPark: { value: new THREE.Vector4(city.park.x0, city.park.z0, city.park.x1, city.park.z1) } },
    vertexShader: /* glsl */ `varying vec3 vW; void main() { vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: /* glsl */ `
      ${GLSL_COMMON}
      ${PLACE_GLSL}
      uniform float uSX[7]; uniform float uSZ[7]; uniform float uWX[7]; uniform float uWZ[7]; uniform vec4 uPark;
      varying vec3 vW;
      vec3 shopHue(float h) {
        vec3 c = vec3(1.0, 0.3, 0.42);
        if (h > 0.2) c = vec3(1.0, 0.7, 0.3);
        if (h > 0.45) c = vec3(0.3, 0.85, 0.9);
        if (h > 0.62) c = vec3(1.0, 0.45, 0.22);
        if (h > 0.8) c = vec3(0.62, 0.9, 0.5);
        return c;
      }
      // light of the shop row on one side of a street: u runs along the street, ax says which way the wall faces
      vec3 shopLight(float u, float ax) {
        float bay = floor(u / 5.4);
        float sh1 = hash21(vec2(bay, 3.0 + ax * 7.0));
        float shut = step(0.84, hash21(vec2(bay * 1.3, 9.0 + ax)));
        float sf = fract(u / 5.4);
        return mix(vec3(1.0, 0.82, 0.58), shopHue(sh1), 0.55) * (1.0 - shut * 0.9) * smoothstep(0.0, 0.12, sf) * smoothstep(1.0, 0.88, sf);
      }
      void main() {
        vec2 p = vW.xz;
        vec3 dv = vW - uCamPos;
        float dist = length(dv);
        vec3 V = dv / max(dist, 0.001);
        float onX = 0.0, onZ = 0.0;      // on a road that runs along z / along x
        float cX = 0.0, cZ = 0.0, hX = 11.0, hZ = 11.0; // centre and half width of that road
        vec3 mark = vec3(0.0);
        float kerb = 0.0;
        float nX = 1000.0, nZ = 1000.0, ncX = 0.0, ncZ = 0.0, nhX = 11.0, nhZ = 11.0; // nearest street each way, for the pavements
        for (int i = 0; i < 7; i++) {
          float dx = abs(p.x - uSX[i]), dz = abs(p.y - uSZ[i]);
          float hx = uWX[i] * 0.5 - 3.0, hz = uWZ[i] * 0.5 - 3.0;
          kerb = max(kerb, (1.0 - step(0.3, abs(dx - hx))) + (1.0 - step(0.3, abs(dz - hz))));
          if (dx < hx) { onX = 1.0; cX = uSX[i]; hX = hx; float cl = step(abs(dx - 0.35), 0.11); float lane = step(abs(dx - hx * 0.5), 0.09) * step(0.5, fract(p.y / 9.0)); mark = max(mark, vec3(1.0, 0.8, 0.36) * cl + vec3(0.78) * lane); }
          if (dz < hz) { onZ = 1.0; cZ = uSZ[i]; hZ = hz; float cl = step(abs(dz - 0.35), 0.11); float lane = step(abs(dz - hz * 0.5), 0.09) * step(0.5, fract(p.x / 9.0)); mark = max(mark, vec3(1.0, 0.8, 0.36) * cl + vec3(0.78) * lane); }
          if (dx < nX) { nX = dx; ncX = uSX[i]; nhX = hx; }
          if (dz < nZ) { nZ = dz; ncZ = uSZ[i]; nhZ = hz; }
        }
        float onRoad = max(onX, onZ);
        // zebra crossings at the mouths of the nearest crossing; the box itself stays clear
        if (nX < nhX && nZ > nhZ && nZ < nhZ + 4.0) mark = max(mark, vec3(0.82) * step(0.5, fract(p.x / 1.6)));
        if (nZ < nhZ && nX > nhX && nX < nhX + 4.0) mark = max(mark, vec3(0.82) * step(0.5, fract(p.y / 1.6)));
        if (nX < nhX && nZ < nhZ) mark = vec3(0.0);
        float nearK = 1.0 - smoothstep(25.0, 110.0, dist);
        float grain = hash21(floor(p * 3.0)) * 0.5 + hash21(floor(p * 0.7)) * 0.5;
        float blot = vnoise(p * 0.11) * 0.6 + vnoise(p * 0.37 + 9.0) * 0.4;
        vec3 asph = vec3(0.085, 0.09, 0.115) * (0.72 + 0.5 * blot + 0.22 * grain * nearK);
        vec2 tile = abs(fract(p / 1.5) - 0.5);
        vec3 pave = vec3(0.26, 0.255, 0.29) * (1.0 - 0.3 * step(0.46, max(tile.x, tile.y)) * nearK) * (0.78 + 0.36 * blot + 0.1 * grain * nearK);
        vec3 col = mix(pave, asph, onRoad);
        float inPark = step(uPark.x, p.x) * step(p.x, uPark.z) * step(uPark.y, p.y) * step(p.y, uPark.w);
        vec3 grass = vec3(0.14, 0.24, 0.15) * (0.7 + 0.6 * vnoise(p * 0.5) + 0.2 * grain * nearK);
        grass = mix(grass, vec3(0.42, 0.37, 0.3) * (0.8 + 0.3 * blot), step(abs(p.x - (uPark.x + uPark.z) * 0.5), 3.0));
        col = mix(col, grass, inPark);
        float far = smoothstep(80.0, 260.0, dist);
        col = mix(col, vec3(0.4, 0.4, 0.45), clamp(kerb, 0.0, 1.0) * 0.6 * (1.0 - smoothstep(40.0, 160.0, dist)) * (1.0 - inPark));
        float wear = 0.55 + 0.45 * smoothstep(0.25, 0.6, vnoise(p * 1.3));
        col = mix(col, vec3(0.74, 0.72, 0.66), clamp(max(mark.x, mark.y), 0.0, 1.0) * mix(0.7, 0.3, far) * wear * (1.0 - inPark));
        if (mark.x > mark.z + 0.1) col *= vec3(1.0, 0.86, 0.5);
        // light: the sky from above, cold pools under the street lamps, warm spill out of the shops onto the pavement
        vec3 lightG = uAmb * 1.25 + uKey * (0.08 + uBurnY * 0.5);
        float pool = 0.0;
        for (int i = 0; i < 7; i++) {
          float dx = abs(abs(p.x - uSX[i]) - (uWX[i] * 0.5 - 3.5));
          float dz = abs(abs(p.y - uSZ[i]) - (uWZ[i] * 0.5 - 3.5));
          pool = max(pool, 1.0 - smoothstep(0.0, 7.0, length(vec2(dx, mod(p.y - 6.0, 24.0) - 12.0))));
          pool = max(pool, 1.0 - smoothstep(0.0, 7.0, length(vec2(dz, mod(p.x - 6.0, 24.0) - 12.0))));
        }
        pool *= pool;
        vec3 lampC = vec3(0.78, 0.95, 0.86);
        lightG += lampC * pool * 0.7 * uWin * (0.4 + uNeon * 0.6);
        // which wall is this piece of ground nearest to, and what is the shop there doing
        float sideX = sign(p.x - ncX), sideZ = sign(p.y - ncZ);
        float wallDX = nhX + 3.0 - nX, wallDZ = nhZ + 3.0 - nZ; // metres to the building line each way (negative: under a building)
        float useX = step(abs(wallDX), abs(wallDZ));
        float wallD = mix(wallDZ, wallDX, useX);
        vec3 shopL = mix(shopLight(p.x, 0.0), shopLight(p.y, 1.0), useX);
        float spill = exp(-max(wallD, 0.0) / 3.2) * step(-8.0, wallD) * (1.0 - onRoad * 0.4) * (1.0 - inPark);
        lightG += shopL * spill * 0.85 * uNeon;
        col *= lightG;
        // wet: the street is a dark mirror. It holds the sky, and each lit shop hangs a long streak under itself
        float wet = uWet * (1.0 - inPark);
        if (wet > 0.02) {
          float pud = smoothstep(0.3, 0.7, vnoise(p * 0.16) * 0.65 + vnoise(p * 0.53 + 4.0) * 0.35 + 0.25 * wet);
          float gloss = wet * mix(0.45, 1.0, pud) * mix(0.55, 1.0, onRoad);
          vec3 R = vec3(V.x, -V.y, V.z);
          float rip = vnoise(p * 2.3) - 0.5;
          R.xz += rip * 0.05 * (1.0 - pud * 0.7);
          R.y = max(R.y, 0.004);
          float fres = 0.04 + 0.96 * pow(1.0 - R.y, 5.0);
          vec3 refl = skyGrad(normalize(R));
          // the wall this ray would reach: only when it leaves along a street, and not across a side street
          float tX = (ncX + sign(R.x) * (nhX + 3.0) - p.x) / (abs(R.x) * sign(R.x) + 0.00001);
          float tZ = (ncZ + sign(R.z) * (nhZ + 3.0) - p.y) / (abs(R.z) * sign(R.z) + 0.00001);
          float roadX = step(nX, nhX + 3.0), roadZ = step(nZ, nhZ + 3.0);
          float t = mix(mix(60.0, tZ, roadZ), tX, roadX * (1.0 - roadZ * step(tZ, tX)));
          float byX = roadX * (1.0 - roadZ * step(tZ, tX));
          float hy = R.y * t;
          float hu = mix(p.x + R.x * t, p.y + R.z * t, byX);
          // is that spot on the wall, or in the mouth of a side street
          float gap = 0.0;
          for (int i = 0; i < 7; i++) { gap = max(gap, mix(step(abs(hu - uSX[i]), uWX[i] * 0.5), step(abs(hu - uSZ[i]), uWZ[i] * 0.5), byX)); }
          float wallK = (1.0 - gap) * max(roadX, roadZ) * step(0.0, t);
          vec3 sL = shopLight(hu, byX);
          float streak = exp(-max(hy - 3.6, 0.0) / (5.0 + 16.0 * (1.0 - pud))) * smoothstep(0.0, 0.5, hy);
          float winK = step(0.62, hash21(floor(vec2(hu / 3.0, hy / 3.9)))) * step(4.7, hy) * (1.0 - smoothstep(20.0, 70.0, hy));
          vec3 wallRefl = mix(uFogC * 0.5 + uZen * 0.3, vec3(0.0), 0.3) * (1.0 - smoothstep(10.0, 90.0, hy)) + sL * streak * 1.25 * uNeon + vec3(1.0, 0.78, 0.5) * winK * 0.3 * uWin;
          refl = mix(refl, wallRefl, wallK * (1.0 - smoothstep(30.0, 110.0, hy)));
          col = mix(col, refl, clamp(fres * gloss, 0.0, 0.92));
          col += lampC * pool * pud * 0.1 * wet * uWin;
        }
        col = hazeIt(col, dist, V);
        gl_FragColor = vec4(col, ${ID_PLACE}.0 / 255.0);
      }`,
  });
}

// ---------- cars: paint that holds the sky, glass, lamps ----------
// aId is the part: 0 paint (takes the car's own colour), 1 glass, 2 tyre and trim, 3 lamp, 4 pale trim
export function placeCar(opts = {}) {
  return new THREE.ShaderMaterial({
    uniforms: U(),
    vertexShader: /* glsl */ `
      attribute vec3 aCol; attribute float aEm; attribute float aId;
      uniform float uTime; uniform vec3 uCamPos;
      ${opts.head || ''}
      varying vec3 vN; varying vec3 vW; varying vec3 vC; varying float vE; varying float vP; varying float vY;
      void main() {
        vC = aCol; vE = aEm; vP = aId; vY = position.y;
        vec3 p = position; vec3 n = normal;
        ${opts.vert || ''}
        vec4 w = modelMatrix * vec4(p, 1.0); vN = mat3(modelMatrix) * n;
        vW = w.xyz;
        gl_Position = projectionMatrix * viewMatrix * w;
      }`,
    fragmentShader: /* glsl */ `
      ${GLSL_COMMON}
      ${PLACE_GLSL}
      varying vec3 vN; varying vec3 vW; varying vec3 vC; varying float vE; varying float vP; varying float vY;
      void main() {
        vec3 n = normalize(vN);
        vec3 dv = vW - uCamPos; float dist = length(dv); vec3 V = dv / max(dist, 0.001);
        float part = floor(vP + 0.5);
        float vn = max(-dot(V, n), 0.0);
        vec3 R = V + 2.0 * vn * n; R.y = abs(R.y) + 0.02;
        vec3 sky = skyGrad(normalize(R));
        float fres = 0.06 + 0.6 * pow(1.0 - vn, 3.0);
        float up = max(n.y, 0.0);
        vec3 light = uAmb * (0.7 + 0.6 * up) + uKey * max(dot(n.xz, uBurn), 0.0) * 0.5 + vec3(1.0, 0.74, 0.46) * 0.2 * uNeon * (1.0 - up);
        vec3 c = vC * light * (0.72 + 0.28 * smoothstep(0.3, 1.1, vY));
        c += sky * fres * (0.35 + 0.4 * up);
        if (part > 0.5 && part < 1.5) c = vec3(0.015, 0.02, 0.03) + vC * light * 0.2 + sky * (0.2 + fres * 0.9);
        if (part > 1.5 && part < 2.5) c = vC * light * 0.8;
        if (part > 3.5) c = vC * light + sky * fres * 0.5;
        c = mix(c, vC * (0.85 + 0.35 * uWin), vE);
        c = mix(c, hazeCol(V), hazeAmt(dist) * (1.0 - vE * 0.5));
        gl_FragColor = vec4(c, ${ID_PLACE + 1}.0 / 255.0);
      }`,
  });
}

// ---------- wires and steel lattice: ribbons that never go thinner than a pixel, so they stay drawn against the sky ----------
export function placeLines() {
  return new THREE.ShaderMaterial({
    uniforms: U(), ...overlay(), side: THREE.DoubleSide,
    vertexShader: /* glsl */ `
      attribute vec3 aOther; attribute vec2 aSide; // x: which side of the line, y: width in metres
      uniform vec2 uRes; uniform vec3 uCamPos;
      varying float vA; varying vec3 vW;
      void main() {
        vec4 a = projectionMatrix * viewMatrix * vec4(position, 1.0);
        vec4 b = projectionMatrix * viewMatrix * vec4(aOther, 1.0);
        vec2 sa = a.xy / max(a.w, 0.001), sb = b.xy / max(b.w, 0.001);
        vec2 d = (sb - sa) * uRes; float l = length(d); d = l > 0.0001 ? d / l : vec2(1.0, 0.0);
        vec2 nrm = vec2(-d.y, d.x);
        float wpx = aSide.y * projectionMatrix[1][1] * uRes.y * 0.5 / max(a.w, 0.3);
        float px = max(wpx, 1.15);
        vA = clamp(wpx / 1.15, 0.0, 1.0);
        a.xy += nrm * aSide.x * px / uRes * a.w;
        vW = position;
        if (a.w < 0.05 || b.w < 0.05) a = vec4(2.0, 2.0, 2.0, 1.0);
        gl_Position = a;
      }`,
    fragmentShader: /* glsl */ `
      ${GLSL_COMMON}
      ${PLACE_GLSL}
      varying float vA; varying vec3 vW;
      void main() {
        vec3 dv = vW - uCamPos; float dist = length(dv); vec3 V = dv / max(dist, 0.001);
        vec3 c = vec3(0.035, 0.04, 0.06) + uAmb * 0.05;
        c = mix(c, hazeCol(V), hazeAmt(dist) * 0.8);
        gl_FragColor = vec4(c, mix(0.3, 0.95, vA));
      }`,
  });
}

// ---------- light that lies on things: the wall round a sign, the pool under it, the lamps of a car on wet road ----------
// plain quads with a soft falloff, added to what is there. aCol carries the colour, uv the falloff.
export function placeDecal(opts = {}) {
  return new THREE.ShaderMaterial({
    uniforms: U(), ...additive(), side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
    vertexShader: /* glsl */ `
      attribute vec3 aCol;
      uniform float uTime; uniform vec3 uCamPos;
      ${opts.head || ''}
      varying vec2 vUv; varying vec3 vC; varying vec3 vW;
      void main() {
        vUv = uv; vC = aCol; vec3 p = position;
        ${opts.vert || ''}
        vW = p;
        gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
      }`,
    fragmentShader: /* glsl */ `
      ${GLSL_COMMON}
      ${PLACE_GLSL}
      varying vec2 vUv; varying vec3 vC; varying vec3 vW;
      void main() {
        vec2 q = (vUv - 0.5) * 2.0;
        float a = 1.0 - smoothstep(0.0, 1.0, length(q));
        float dist = length(vW - uCamPos);
        float k = a * a * (0.25 + 0.75 * uNeon) * (1.0 - hazeAmt(dist) * 0.8) ${opts.wet ? '* (0.35 + 0.65 * uWet)' : ''};
        gl_FragColor = vec4(vC, k);
      }`,
  });
}

// ---------- halos: a soft round glow on every lamp ----------
export function placeHalo() {
  return new THREE.ShaderMaterial({
    uniforms: U(), ...additive(),
    vertexShader: /* glsl */ `uniform float uTime; uniform vec2 uRes; uniform float uNeon; uniform vec3 uCamPos; attribute vec3 aCol; attribute float aSize; attribute float aBlink; varying vec3 vCol;
      void main() { vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mv;
        float on = aBlink > 0.5 ? 0.35 + 0.65 * smoothstep(0.2, 0.5, abs(fract(uTime * 0.35 + position.x * 0.01) - 0.5) * 2.0) : 1.0;
        float d = length(position - uCamPos);
        vCol = aCol * on * (0.3 + 0.7 * uNeon) * (1.0 - 0.6 * smoothstep(250.0, 700.0, d));
        gl_PointSize = clamp(aSize * uRes.y * 0.9 / -mv.z, 3.0, 90.0); }`,
    fragmentShader: /* glsl */ `varying vec3 vCol; void main() { float r = length(gl_PointCoord - 0.5) * 2.0; float a = 1.0 - smoothstep(0.0, 1.0, r); float core = 1.0 - smoothstep(0.0, 0.22, r); gl_FragColor = vec4(vCol, a * a * 0.55 + core * 0.6); }`,
  });
}

// ---------- signs and screens: they make their own light and keep it through the haze ----------
export function placeSign(map) {
  return new THREE.ShaderMaterial({
    uniforms: { ...U(), uMap: { value: map } }, side: THREE.DoubleSide,
    vertexShader: /* glsl */ `
      attribute float aId; attribute vec4 aUv; attribute float aSeed;
      varying vec2 vUv; varying vec4 vCell; varying float vSeed; varying vec3 vW;
      void main() { vUv = uv; vCell = aUv; vSeed = aSeed; vW = position; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0); }`,
    fragmentShader: /* glsl */ `
      ${GLSL_COMMON}
      ${PLACE_GLSL}
      uniform sampler2D uMap;
      varying vec2 vUv; varying vec4 vCell; varying float vSeed; varying vec3 vW;
      void main() {
        vec2 u = vec2(gl_FrontFacing ? vUv.x : 1.0 - vUv.x, vUv.y); // both faces of a blade sign read the right way round
        vec4 t = texture2D(uMap, vCell.xy + u * vCell.zw);
        // the odd tube buzzes (steps, not strobes: never a flash)
        float fl = 1.0 - uFlicker * 0.35 * step(0.985, hash11(floor(uTime * 9.0) + vSeed * 31.0)) * step(0.7, hash11(vSeed));
        vec3 c = t.rgb * fl * (0.62 + 0.42 * uNeon);
        vec3 dv = vW - uCamPos; float dist = length(dv);
        c = mix(c, hazeCol(dv / max(dist, 0.001)), hazeAmt(dist) * 0.5);
        gl_FragColor = vec4(c, ${ID_PLACE + 2}.0 / 255.0);
      }`,
  });
}
export function placeScreen(map) {
  return new THREE.ShaderMaterial({
    uniforms: { ...U(), uMap: { value: map } },
    vertexShader: /* glsl */ `
      attribute float aSeed; varying vec2 vUv; varying float vSeed; varying vec3 vW;
      void main() { vUv = uv; vSeed = aSeed; vW = position; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0); }`,
    fragmentShader: /* glsl */ `
      ${GLSL_COMMON}
      ${PLACE_GLSL}
      uniform sampler2D uMap;
      varying vec2 vUv; varying float vSeed; varying vec3 vW;
      void main() {
        float t = uTime * 0.13 + vSeed * 7.0;
        float k = floor(t), f = fract(t);
        float a = mod(k * 5.0 + floor(vSeed * 16.0), 16.0), b = mod(a + 5.0, 16.0);
        vec2 cellA = vec2(mod(a, 4.0), floor(a / 4.0)) * 0.25;
        vec2 cellB = vec2(mod(b, 4.0), floor(b / 4.0)) * 0.25;
        float useB = step(vUv.x, smoothstep(0.86, 1.0, f));
        vec2 uv = vec2(vUv.x, 1.0 - vUv.y) * 0.25;
        vec3 ca = texture2D(uMap, cellA + uv).rgb; vec3 cb = texture2D(uMap, cellB + uv).rgb;
        vec3 c = mix(ca, cb, useB);
        c *= 0.88 + 0.12 * step(0.5, fract(vUv.y * 60.0)); // scanlines
        c *= 0.6 + 0.36 * uNeon;
        vec3 dv = vW - uCamPos; float dist = length(dv);
        c = mix(c, hazeCol(dv / max(dist, 0.001)), hazeAmt(dist) * 0.5);
        gl_FragColor = vec4(c, ${ID_PLACE + 2}.0 / 255.0);
      }`,
  });
}
