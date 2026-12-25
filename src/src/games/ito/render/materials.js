// ITO materials. One light over everything: the last low sun, sharp shadows out of a shadow map, the open sky filling the rest, and the
// street lighting itself from below. Every surface is laid in flat, painterly steps; the post pass adds the thin drawn line, the wet
// street, the glow and the grain. Every material writes an object/face ID into alpha (k/255): a line is drawn wherever the ID changes.
import * as THREE from 'three';
import { noiseTexture, moduleTexture, shopTexture, MODULE, STYLES, VARIANTS, FRONTS } from './paint.js';

export const hex = (h) => { const n = parseInt(h.replace('#', ''), 16); return new THREE.Vector3(((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255); };
const V3 = (x = 0, y = 0, z = 0) => ({ value: new THREE.Vector3(x, y, z) });

export const shared = {
  uTime: { value: 0 },
  uDot: { value: 6 },
  uRes: { value: new THREE.Vector2(1, 1) },
  uFogC: V3(), uFogD: { value: 0.0024 },
  uSun: V3(0, 1, 0), uKey: V3(1, 1, 1), uAmb: V3(0.5, 0.5, 0.5),
  uZen: V3(), uMid: V3(), uHor: V3(), uGlowC: V3(),
  uWin: { value: 1 }, uNeon: { value: 1 }, uStars: { value: 1 }, uDisc: V3(1, 0.94, 0.78), uDiscR: { value: 0.9975 }, uWet: { value: 0 }, uCloud: { value: 0.3 },
  uFlicker: { value: 1 }, // 0 when reduced motion
  uCamPos: V3(), uLean: { value: 0 }, // 1 on Low: one shadow read, a painted sheen in place of the mirror
  uBolt: { value: new THREE.Vector4(1, 0, 0, 0) }, // lightning: where it stands (x, z), how bright, how much of the fork is still there
  uNz: { value: null }, uCl: { value: null }, uClIn: { value: 0 }, uShT: { value: null }, uShM: { value: new THREE.Matrix4() }, uShOn: { value: 0 },
};
// the painted textures, made once for each engine and let go with it
export function paintTextures(lean, phone) {
  const t = { nz: noiseTexture(256), mod: moduleTexture(lean ? 128 : 256), shop: shopTexture(lean ? 256 : 512) };
  if (lean) t.mod.minFilter = t.shop.minFilter = THREE.LinearMipmapNearestFilter;
  if (lean || phone) t.mod.anisotropy = t.shop.anisotropy = lean ? 1 : 2;
  shared.uNz.value = t.nz;
  return { ...t, finish: t.shop.finish, dispose() { for (const k of ['nz', 'mod', 'shop']) t[k].dispose(); if (shared.uNz.value === t.nz) shared.uNz.value = null; } };
}

// ---------- the hour: every delivery has its own light ----------
// zen, mid, hor: the sky from above to the edge of the city. glow: the sky where the light is. key: what the sun (or moon) puts on a wall. amb: the open sky in the shade.
const v3 = (a) => new THREE.Vector3(...a);
const H = (o) => ({ ...o, sun: v3(o.sun).normalize() });
export const HOURS = {
  dusk: H({ zen: [0.05, 0.095, 0.23], mid: [0.23, 0.225, 0.42], hor: [0.62, 0.36, 0.42], glow: [1, 0.5, 0.2], fog: [0.23, 0.215, 0.37], fogD: 0.0021, amb: [0.42, 0.5, 0.84], key: [1.55, 0.78, 0.36], sun: [-0.94, 0.19, 0.3], win: 1, neon: 1, stars: 0.35, disc: [1, 0.72, 0.4], discR: 0.9991, wet: 0.75, cloud: 0.62 }),
  night: H({ zen: [0.022, 0.035, 0.1], mid: [0.065, 0.085, 0.2], hor: [0.2, 0.17, 0.3], glow: [0.52, 0.3, 0.32], fog: [0.09, 0.095, 0.19], fogD: 0.0023, amb: [0.2, 0.245, 0.43], key: [0.2, 0.27, 0.42], sun: [-0.62, 0.42, -0.66], win: 1, neon: 1.1, stars: 1, disc: [0.96, 0.94, 0.86], discR: 0.99935, wet: 0.85, cloud: 0.4 }),
  sunset: H({ zen: [0.16, 0.2, 0.4], mid: [0.56, 0.35, 0.42], hor: [0.94, 0.5, 0.33], glow: [1, 0.72, 0.36], fog: [0.6, 0.38, 0.4], fogD: 0.0018, amb: [0.42, 0.4, 0.6], key: [1.3, 0.78, 0.42], sun: [-0.92, 0.3, -0.28], win: 0.8, neon: 0.7, stars: 0, disc: [1, 0.86, 0.58], discR: 0.9988, wet: 0.35, cloud: 0.78 }),
  late: H({ zen: [0.012, 0.03, 0.085], mid: [0.03, 0.075, 0.16], hor: [0.11, 0.27, 0.36], glow: [0.24, 0.47, 0.5], fog: [0.06, 0.135, 0.22], fogD: 0.0024, amb: [0.15, 0.235, 0.4], key: [0.26, 0.38, 0.5], sun: [0.45, 0.6, 0.6], win: 0.72, neon: 1, stars: 1, disc: [0.86, 0.95, 1], discR: 0.99945, wet: 0.7, cloud: 0.35 }),
  storm: H({ zen: [0.05, 0.07, 0.115], mid: [0.105, 0.145, 0.21], hor: [0.29, 0.37, 0.45], glow: [0.42, 0.5, 0.55], fog: [0.17, 0.23, 0.31], fogD: 0.0046, amb: [0.29, 0.36, 0.49], key: [0.13, 0.15, 0.18], sun: [-0.3, 0.85, 0.4], win: 1, neon: 1, stars: 0, disc: [0.27, 0.35, 0.44], discR: 1.1, wet: 1, cloud: 1 }),
  dawn: H({ zen: [0.25, 0.39, 0.62], mid: [0.62, 0.58, 0.66], hor: [0.98, 0.7, 0.5], glow: [1, 0.86, 0.58], fog: [0.7, 0.6, 0.6], fogD: 0.0015, amb: [0.5, 0.52, 0.7], key: [1.25, 0.86, 0.56], sun: [0.9, 0.2, 0.25], win: 0.5, neon: 0.35, stars: 0, disc: [1, 0.95, 0.76], discR: 0.9988, wet: 0.6, cloud: 0.72 }),
};
const SLOTS = [['zen', 'uZen'], ['mid', 'uMid'], ['hor', 'uHor'], ['glow', 'uGlowC'], ['fog', 'uFogC'], ['amb', 'uAmb'], ['key', 'uKey'], ['disc', 'uDisc']];
const NUMS = [['fogD', 'uFogD'], ['win', 'uWin'], ['neon', 'uNeon'], ['stars', 'uStars'], ['discR', 'uDiscR'], ['wet', 'uWet'], ['cloud', 'uCloud']];
// set the light to `a`, k of the way toward `b`
export function setHour(a, b = a, k = 0) {
  const A = HOURS[a], B = HOURS[b];
  for (const [s, u] of SLOTS) shared[u].value.set(A[s][0] + (B[s][0] - A[s][0]) * k, A[s][1] + (B[s][1] - A[s][1]) * k, A[s][2] + (B[s][2] - A[s][2]) * k);
  for (const [s, u] of NUMS) shared[u].value = A[s] + (B[s] - A[s]) * k;
  shared.uSun.value.copy(A.sun).lerp(B.sun, k).normalize();
}

export const GLSL_COMMON = /* glsl */ `
uniform float uTime; uniform float uDot; uniform vec2 uRes; uniform vec3 uFogC; uniform float uFogD; uniform vec3 uSun; uniform vec3 uKey; uniform vec3 uAmb; uniform float uWin; uniform float uNeon; uniform float uWet; uniform float uFlicker; uniform vec3 uCamPos; uniform vec4 uBolt; uniform float uLean;
float hash11(float p) { p = fract(p * .1031); p *= p + 33.33; p *= p + p; return fract(p); }
float hash21(vec2 p) { vec3 p3 = fract(vec3(p.xyx) * .1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
float halftone(vec2 fc, float cov, float cell) {
  vec2 p = mat2(0.7071, -0.7071, 0.7071, 0.7071) * fc / cell; float d = length(fract(p) - 0.5), r = sqrt(clamp(cov, 0.0, 1.0)) * 0.66, aa = 0.75 / cell;
  return 1.0 - smoothstep(r - aa, r + aa, d);
}
float cel(float ndl) { return ndl > 0.34 ? 1.0 : ndl > -0.12 ? 0.6 : 0.3; }
vec3 light(vec3 base, float band) { return base * (uAmb + uKey * band * 0.6); }
vec3 fogIt(vec3 c, float dist) { float f = 1.0 - exp(-dist * uFogD); return mix(c, uFogC, clamp(f, 0.0, 0.92)); }
`;
// the light on every solid thing in the city (needs GLSL_COMMON and GLSL 3 textures)
export const GLSL_LIGHT = /* glsl */ `
uniform vec3 uZen; uniform vec3 uMid; uniform vec3 uHor; uniform vec3 uGlowC; uniform sampler2D uNz; uniform highp sampler2DShadow uShT; uniform mat4 uShM; uniform float uShOn;
// the sky without its clouds, in any direction
vec3 skyCol(vec3 d) {
  float h = max(d.y, 0.0), to = 0.5 + 0.5 * dot(normalize(d.xz + vec2(1e-4)), normalize(uSun.xz + vec2(1e-4))), w = to * to * to;
  vec3 low = mix(mix(uHor, uMid, 0.5 * (1.0 - to)), uGlowC, w * 0.92);
  vec3 c = mix(low, uMid, smoothstep(0.0, 0.17 + 0.16 * w, h));
  return mix(c, uZen, smoothstep(0.1, 0.72, h));
}
// air between here and there: blue, and burning toward the light
vec3 air(vec3 c, vec3 w, float k) {
  vec3 d = w - uCamPos; float dist = length(d), f = 1.0 - exp(-dist * uFogD * k * (0.75 + 0.6 * exp(-max(w.y, 0.0) / 40.0)));
  float to = 0.5 + 0.5 * dot(normalize(d.xz + vec2(1e-4)), normalize(uSun.xz + vec2(1e-4)));
  vec3 a = mix(uFogC, mix(uHor, uGlowC, 0.5), pow(to, 5.0) * 0.62);
  float b = max(0.0, dot(normalize(d.xz + vec2(1e-4)), uBolt.xy)); b = uBolt.z * pow(b, 5.0); a += vec3(0.5, 0.61, 0.78) * b * smoothstep(110.0, 420.0, dist); c *= 1.0 - 0.5 * b * smoothstep(420.0, 90.0, dist); // the haze lights up behind the towers, the towers do not
  return mix(c, a, clamp(f * (1.0 - 0.45 * b * smoothstep(300.0, 90.0, dist)), 0.0, 0.94));
}
float sunAt(vec3 w, vec3 n) {
  float face = smoothstep(0.02, 0.1, dot(n, uSun)), v = 1.0;
  vec3 q = (uShM * vec4(w + n * 0.45, 1.0)).xyz; float z = q.z - 0.0012; vec3 far = w - uCamPos;
  if (face < 0.004) v = 0.0; // turned away: nothing to look up
  else if (uLean > 0.5 || dot(far, far) > 16000.0) v = textureLod(uShT, vec3(q.xy, z), 0.0);
  else v = 0.25 * (textureLod(uShT, vec3(q.xy + vec2(0.00098, 0.00038), z), 0.0) + textureLod(uShT, vec3(q.xy + vec2(-0.00038, 0.00098), z), 0.0) + textureLod(uShT, vec3(q.xy - vec2(0.00098, 0.00038), z), 0.0) + textureLod(uShT, vec3(q.xy + vec2(0.00038, -0.00098), z), 0.0));
  vec2 b = step(vec2(0.002), q.xy) * step(q.xy, vec2(0.998)); v = mix(1.0, smoothstep(0.12, 0.88, v), b.x * b.y * uShOn);
  return v * face;
}
vec3 shade(vec3 base, vec3 n, vec3 w, float ao, float s) {
  vec2 sd = normalize(uSun.xz + vec2(1e-4));
  vec3 l = uAmb * (0.8 + 0.42 * max(n.y, 0.0)) + uGlowC * 0.15 * max(0.0, dot(n.xz, sd));
  l *= mix(0.58, 1.0, smoothstep(0.0, 42.0, w.y)) * ao; // the bottom of the canyon sees little sky
  l += uKey * s * (0.3 + 0.7 * smoothstep(0.0, 0.75, dot(n, uSun)));
  l += vec3(1.0, 0.6, 0.34) * uNeon * 0.3 * exp(-max(w.y, 0.0) / 6.5) * (0.75 - 0.25 * n.y);
  vec3 r = base * l; float top = max(r.r, max(r.g, r.b)); // a wall in the sun goes pale, never white
  return r * (min(top, 0.56) + 0.3 * (1.0 - exp(-max(top - 0.56, 0.0) / 0.3))) / max(top, 1e-3);
}
`;

// ---------- buildings: painted bays and floors, rooms with depth behind the glass, shops at the foot ----------
// `lean`: a flat glow behind the glass instead of a room with depth
// The wall on Low: three texture reads at most (the painted bay or the shop, one stain, one shadow), no room behind the glass, no mirrored sky
const LEAN_WALL = /* glsl */ `
      precision highp sampler2DArray;
      ${GLSL_COMMON}${GLSL_LIGHT}
      uniform sampler2DArray uMod; uniform sampler2DArray uShop;
      varying vec3 vW; varying vec3 vN; varying float vU; varying vec3 vCol; flat varying float vId; flat varying float vSeed; flat varying float vLit; flat varying float vStyle; flat varying vec4 vGrid; flat varying float vRow; flat varying float vFoot; flat varying float vWide;
      void main() {
        vec3 n = vN, V = vW - uCamPos; bool vertical = abs(n.y) < 0.5, face = vLit > 0.0 && vertical, glow = vStyle > 29.5;
        vec2 cell = vec2(vU / vGrid.x, (vW.y - vGrid.z) / vGrid.y), id = floor(cell), f = cell - id, dx = dFdx(cell), dy = dFdy(cell), sc = vec2(vU / 5.4, vW.y / 4.7), sdx = dFdx(sc), sdy = dFdy(sc);
        vec2 sp = vertical ? vec2((abs(n.x) > 0.5 ? vW.z : vW.x) / 40.0 + vSeed, vW.y / 90.0) : vW.xz / 40.0; vec4 nz = textureLod(uNz, sp, floor(clamp(log2(dot(V, V)) * 0.5 - 4.1, 0.0, 6.0)));
        vec3 base = mix(vec3(dot(vCol, vec3(0.3, 0.55, 0.15))), vCol, 0.86), col = vCol * (0.82 + 0.3 * uWin);
        if (!glow) {
          float s = sunAt(vW, n);
          if (!face) {
            vec3 b = base * (0.74 + 0.42 * (vertical ? nz.r : nz.g)); if (!vertical && vLit > 0.0) b = mix(vec3(0.3, 0.3, 0.35), b, 0.35) * (0.8 + 0.3 * step(0.52, nz.g));
            col = shade(b, n, vW, 1.0, s);
          } else if (vFoot > 1.0 && vW.y < 4.7) {
            vec4 shop = textureGrad(uShop, vec3(fract(sc.x), sc.y, floor(hash21(vec2(floor(sc.x) * 1.7 + 0.3, vSeed * 31.0 + n.x * 3.0 + n.z)) * ${FRONTS}.0 * 0.999)), sdx, sdy);
            col = mix(shade(shop.rgb, n, vW, 0.95, s), shop.rgb * (0.7 + 0.5 * uWin), shop.a);
          } else {
            vec2 g2 = vRow > 0.5 && vRow < 2.5 || vRow > 3.5 && vRow < 4.5 ? vec2(floor(id.x / 3.0), id.y) : id;
            float who = hash21(g2 + vSeed * 13.1 + n.xz * 5.0), own = hash21(id * 1.31 + vSeed * 17.0), row = hash21(vec2(id.y, vSeed)), more = fract(own * 37.0);
            float svc = step(hash21(vec2(id.x * 1.7 + 3.0, floor(vSeed * 41.0))), 0.13);
            vec3 t = textureGrad(uMod, vec3(f, vRow * ${VARIANTS}.0 + (svc > 0.5 ? 3.0 : floor(own * 2.99))), dx, dy).rgb;
            float band = step(abs(id.y - vGrid.w), 1.5) * (1.0 - smoothstep(0.5, 0.9, uKey.r)), rate = clamp(vLit * (0.2 + 0.9 * row * row) * uWin, 0.0, 0.9), lit = step(who, mix(rate, 1.0, band)), kind = fract(who * 23.0);
            vec3 lamp = kind < 0.6 || band > 0.5 ? vec3(1.0, 0.74, 0.4) : kind < 0.82 ? vec3(0.98, 0.9, 0.7) : kind < 0.94 ? vec3(0.78, 0.93, 0.9) : vec3(0.55, 0.7, 1.0);
            float pane = smoothstep(0.6, 0.9, t.g), cloth = smoothstep(0.24, 0.42, t.g) * (1.0 - pane);
            vec3 wall = base * (0.8 + 0.34 * nz.r) * (1.0 - 0.24 * smoothstep(0.5, 0.86, nz.a)) * t.r * 1.6;
            wall = mix(wall, vec3(0.13, 0.125, 0.17) * (0.5 + t.r), smoothstep(0.42, 0.14, t.b)); wall = mix(wall, mix(base, vec3(0.86, 0.81, 0.74), 0.62) * t.r * 1.25, smoothstep(0.58, 0.88, t.b));
            if (vStyle > 9.5) { vec2 b2 = fract(vec2(vU / max(vWide, 1.0) * max(1.0, floor(vWide / 24.0 + 0.5)), vW.y / 26.0)); float m = min(abs(b2.x - b2.y), abs(b2.x + b2.y - 1.0)), beam = step(m, 0.03); wall = mix(wall, vec3(0.7, 0.68, 0.7), beam); pane *= 1.0 - beam; cloth *= 1.0 - beam; }
            wall = shade(wall, n, vW, 0.92, s);
            // painted panes: a lamp behind it, brighter under the ceiling; the dark ones keep a little of the sky, some a blind let half down
            float blind = more < 0.42 ? step(1.0 - 0.2 - more * 1.4, f.y) : 0.0;
            vec3 dark = mix(vec3(0.035, 0.045, 0.085), mix(uAmb * 0.16, uMid, 0.55), smoothstep(4.0, 60.0, vW.y) * (0.3 + 0.35 * own)) * (0.62 + 0.62 * more);
            vec3 glass = mix(mix(dark, uAmb * 0.26, blind), lamp * (0.62 + 0.4 * uWin) * mix(0.46 + 0.32 * f.y, 0.44, blind), lit);
            float shelf = step(f.y, 0.2 + 0.34 * fract(floor(f.x * 4.0) * 0.37 + who * 61.0)) * lit * (1.0 - blind) * (1.0 - smoothstep(30.0, 70.0, length(V))); glass *= 1.0 - 0.46 * shelf; // somebody's shelves against the light
            vec3 drape = mix(uAmb * vec3(0.42, 0.38, 0.38) * (0.4 + t.r), lamp * vec3(0.98, 0.8, 0.66) * (0.42 + t.r * 0.6), lit);
            col = mix(mix(wall, drape, cloth), glass, pane);
          }
        }
        gl_FragColor = vec4(air(col, vW, glow ? 0.6 : 1.0), vId);
      }`;
export function buildingMaterial(tex, lean = false) {
  return new THREE.ShaderMaterial({
    uniforms: { ...shared, uMod: { value: tex.mod }, uShop: { value: tex.shop } },
    vertexShader: /* glsl */ `
      attribute vec3 aCol; attribute float aId; attribute float aStyle; attribute float aSeed; attribute float aLit; attribute float aU; attribute vec3 aWall;
      invariant gl_Position;
      varying vec3 vW; varying vec3 vN; varying float vU; varying vec3 vCol; flat varying float vId; flat varying float vSeed; flat varying float vLit; flat varying float vStyle; flat varying vec4 vGrid; flat varying float vRow; flat varying float vFoot; flat varying float vWide;
      float hv(float p) { p = fract(p * .1031); p *= p + 33.33; p *= p + p; return fract(p); }
      void main() {
        vW = position; vN = normal; vId = aId; vCol = aCol; vSeed = aSeed; vLit = aLit; vStyle = aStyle; vU = aU; vWide = aWall.x;
        // whole bays and whole floors: no window is ever cut by a corner
        int row = aStyle > 9.5 ? 0 : aStyle > 8.5 ? 7 : int(aStyle + 0.5); vec2 m = ${MODULE.map((m, k) => (k < MODULE.length - 1 ? `row == ${k} ? ` : '') + `vec2(${m.map((v) => v.toFixed(4))})`).join(' : ')}; vRow = float(row);
        vFoot = aWall.y < 0.5 ? 4.7 : 0.0; float y0 = aWall.y + vFoot, hh = max(aWall.z - y0, 0.5);
        vGrid = vec4(max(aWall.x, 0.5) / max(1.0, floor(aWall.x / m.x + 0.4)), hh / max(1.0, floor(hh / m.y + 0.35)), y0, hv(aSeed * 7.3 + 2.0) > 0.8 ? 5.0 + floor(hv(aSeed * 3.1 + 6.0) * 7.0) : -99.0);
        gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: lean ? LEAN_WALL : /* glsl */ `
      precision highp sampler2DArray;
      ${GLSL_COMMON}${GLSL_LIGHT}
      uniform sampler2DArray uMod; uniform sampler2DArray uShop;
      varying vec3 vW; varying vec3 vN; varying float vU; varying vec3 vCol; flat varying float vId; flat varying float vSeed; flat varying float vLit; flat varying float vStyle; flat varying vec4 vGrid; flat varying float vRow; flat varying float vFoot; flat varying float vWide;
      void main() {
        vec3 n = normalize(vN), V = vW - uCamPos, vd = normalize(V); float dist = length(V);
        bool vertical = abs(n.y) < 0.5, face = vLit > 0.0 && vertical, glow = vStyle > 29.5;
        float along = abs(n.x) > 0.5 ? vW.z : vW.x;
        // everything that needs neighbouring pixels is worked out first, for every pixel
        vec2 cell = vec2(vU / vGrid.x, (vW.y - vGrid.z) / vGrid.y), id = floor(cell), f = cell - id, dx = dFdx(cell), dy = dFdy(cell);
        float px = max(length(dx), length(dy));
        vec2 sc = vec2(vU / 5.4, vW.y / 4.7), sdx = dFdx(sc), sdy = dFdy(sc);
        // the big stains are read at a size worked out by hand, so that a wall never pays for a roof, or a roof for a wall
        float foot = log2(max(length(dFdx(vW)), length(dFdy(vW))) * float(textureSize(uNz, 0).x) + 1e-4), stain = 0.5, streak = 0.5, flat2 = 0.5, fine = 0.5;
        if (vertical) { stain = textureLod(uNz, vec2(along + vW.y * 0.2, vW.y + along * 0.13) / 57.0 + vSeed * 0.37, foot - 5.83).r; streak = textureLod(uNz, vec2(along / 15.0 + vSeed, vW.y / 90.0), foot - 4.6).a; }
        else { stain = textureLod(uNz, vec2(along + vW.y * 0.2, vW.y + along * 0.13) / 57.0 + vSeed * 0.37, foot - 5.83).r; flat2 = textureLod(uNz, vW.xz / 23.0, foot - 4.52).g; fine = textureLod(uNz, vW.xz / 5.0, foot - 2.32).r; }
        float svc = step(hash21(vec2(id.x * 1.7 + 3.0, floor(vSeed * 41.0) + n.x * 3.0 + n.z * 7.0)), 0.13), rv = hash21(id * 1.31 + vSeed * 17.0 + n.xz * 5.0), v4 = svc > 0.5 ? 3.0 : floor(rv * 2.99);
        vec3 t = vec3(0.6, 0.0, 0.5); if (face) t = textureGrad(uMod, vec3(f, vRow * ${VARIANTS}.0 + v4), dx, dy).rgb;
        float sid = floor(sc.x), sh = hash21(vec2(sid * 1.7 + 0.3, vSeed * 31.0 + n.x * 3.0 + n.z));
        bool front = face && vFoot > 1.0 && vW.y < 4.7; vec4 shop = vec4(0.0); if (front) shop = textureGrad(uShop, vec3(fract(sc.x), sc.y, floor(sh * ${FRONTS}.0 * 0.999)), sdx, sdy);
        float s = sunAt(vW, n);
        vec3 base = mix(vec3(dot(vCol, vec3(0.3, 0.55, 0.15))), vCol, 0.86);
        vec3 col = vec3(0.0);
        if (glow) col = vCol * (0.82 + 0.3 * uWin);
        else if (front) col = mix(shade(shop.rgb, n, vW, 0.95, s), shop.rgb * (0.7 + 0.5 * uWin), shop.a);
        else if (face) {
          float hy = clamp((vW.y - vGrid.z) / 60.0, 0.0, 1.0);
          vec3 wall = base * (0.8 + 0.34 * stain) * (1.0 - 0.34 * smoothstep(0.52, 0.86, streak) * (0.6 + 0.4 * hy));
          wall *= t.r * 1.6;
          wall = mix(wall, vec3(0.13, 0.125, 0.17) * (0.5 + t.r), smoothstep(0.42, 0.14, t.b));
          wall = mix(wall, mix(base, vec3(0.86, 0.81, 0.74), 0.62) * t.r * 1.25, smoothstep(0.58, 0.88, t.b));
          if (vStyle > 9.5) { vec2 b2 = fract(vec2(vU / max(vWide, 1.0) * max(1.0, floor(vWide / 24.0 + 0.5)), vW.y / 26.0)); float m = min(abs(b2.x - b2.y), abs(b2.x + b2.y - 1.0)); wall = mix(wall, vec3(0.7, 0.68, 0.7), step(m, 0.03)); t.g *= step(0.03, m); }
          wall = shade(wall, n, vW, 0.92, s);
          // ---- behind the glass ----
          float pane = smoothstep(0.6, 0.9, t.g), cloth = smoothstep(0.24, 0.42, t.g) * (1.0 - pane);
          col = wall;
          if (pane + cloth > 0.004) {
          vec2 g2 = vRow > 0.5 && vRow < 2.5 || vRow > 3.5 && vRow < 4.5 ? vec2(floor(id.x / 3.0), id.y) : id;
          float row = hash21(vec2(id.y, vSeed)), rate = clamp(vLit * (0.2 + 0.9 * row * row) * uWin, 0.0, 0.9), band = step(abs(id.y - vGrid.w), 1.5) * (1.0 - smoothstep(0.5, 0.9, uKey.r)), who = hash21(g2 + vSeed * 13.1), lit = step(who, mix(rate, 1.0, band)), kind = band > 0.5 ? 0.3 : hash21(g2.yx * 1.9 + vSeed); rate = mix(rate, 1.0, band);
          vec3 lamp = kind < 0.6 ? vec3(1.0, 0.74, 0.4) : kind < 0.82 ? vec3(0.98, 0.9, 0.7) : kind < 0.94 ? vec3(0.78, 0.93, 0.9) : vec3(0.55, 0.7, 1.0);
          float fark = smoothstep(0.18, 0.5, px); vec3 room = lamp * 0.62;
          if (lit > 0.5 && pane > 0.01 && fark < 0.99) { // a room with depth
          vec3 q = vec3((abs(n.x) > 0.5 ? V.z : V.x) * (n.x > 0.5 || n.z < -0.5 ? -1.0 : 1.0), V.y, max(-dot(V, n), 0.02)); vec3 bx = vec3(vGrid.x, vGrid.y, 3.6), p0 = vec3(f * bx.xy, 0.0);
          vec3 far = (step(0.0, q) * bx - p0) / (abs(q) + 1e-4) * sign(q + 1e-6); float tx = abs(far.x), ty = abs(far.y), tz = bx.z / q.z, tt = min(tx, min(ty, tz));
          vec3 hit = p0 + q * tt; vec3 hu = hit / bx;
          float back = step(tz, min(tx, ty)), flr = (1.0 - back) * step(ty, tx), up = step(0.0, q.y);
          room = lamp * (back > 0.5 ? 0.78 : flr > 0.5 ? (up > 0.5 ? 1.05 : 0.42) : 0.6);
          room *= 1.0 - 0.3 * hu.z * (1.0 - back);
          float shelf = back * step(hu.y, 0.3 + 0.4 * hash21(vec2(floor(hu.x * 5.0), id.x + id.y * 7.0 + vSeed))); room = mix(room, room * vec3(0.42, 0.34, 0.4), shelf * 0.85);
          room = mix(room, vec3(1.15, 1.08, 0.92), flr * up * step(abs(hu.x - 0.5), 0.3) * step(abs(hu.z - 0.4), 0.12));
          }
          vec3 rd = reflect(vd, normalize(n + vec3(0.0, (rv - 0.5) * 0.05, 0.0) + (hash21(id + 3.7) - 0.5) * 0.05)); rd.y = abs(rd.y);
          float fres = 0.2 + 0.8 * pow(1.0 - clamp(-dot(vd, n), 0.0, 1.0), 3.0), open = smoothstep(6.0, 48.0, vW.y + rd.y * 60.0);
          vec3 refl = mix(uAmb * 0.16, skyCol(rd), open) , dark = mix(vec3(0.035, 0.045, 0.085), refl, clamp(fres * 1.15, 0.0, 0.92));
          vec3 glass = mix(dark, room * (0.62 + 0.4 * uWin) + refl * fres * 0.22, lit);
          vec3 drape = mix(shade(vec3(0.6, 0.55, 0.55) * (0.4 + t.r), n, vW, 0.8, s * 0.5), lamp * vec3(0.98, 0.8, 0.66) * (0.42 + t.r * 0.6), lit);
          // a long way off the rooms run together into an even glimmer
          vec3 avg = mix(dark, lamp * 0.62, clamp(rate * 1.0, 0.0, 1.0));
          glass = mix(glass, avg, fark); drape = mix(drape, avg, fark);
          // no two shut windows alike: a blind let down to its own height, slatted or plain, some glass nearly black, some still holding a little of a lamp further in
          float h1 = hash21(id * 2.3 + vSeed * 5.0 + n.xz), h2 = hash21(id.yx * 1.7 + vSeed * 9.0 + n.zx), drop = h1 < 0.42 ? 0.22 + 1.5 * h1 * (0.4 + h2) : 0.0;
          float blind = smoothstep(1.0 - drop - 0.015, 1.0 - drop + 0.015, f.y) * step(0.01, drop) * (1.0 - fark), slat = h2 > 0.5 ? 0.86 + 0.14 * step(0.5, fract(f.y * 22.0)) : 1.0;
          glass *= mix(0.62 + 0.62 * h2, 1.0, lit); glass += lamp * vec3(0.16, 0.12, 0.1) * step(0.86, h2) * (1.0 - lit) * uWin;
          glass = mix(glass, mix(shade(vec3(0.42, 0.41, 0.44) * (0.7 + 0.5 * h2), n, vW, 0.85, s * 0.6), lamp * vec3(0.8, 0.62, 0.48) * 0.8, lit) * slat, blind);
          col = mix(mix(wall, drape, cloth), glass, pane);
          }
        } else {
          float flatTop = step(0.5, n.y);
          vec3 b = base * mix(0.84 + 0.3 * stain, 0.66 + 0.36 * flat2 + 0.16 * fine, flatTop);
          if (flatTop > 0.5 && vLit > 0.0) { b = mix(vec3(0.3, 0.3, 0.35), b, 0.35) * (0.8 + 0.3 * step(0.52, flat2)); vec2 g = abs(fract(vW.xz / 4.2) - 0.5); b *= 1.0 - 0.22 * step(0.487, max(g.x, g.y)) * (1.0 - smoothstep(30.0, 90.0, dist)); }
          if (vStyle > 8.5 && vStyle < 9.5 && vertical) { // lattice steel: members over dark gaps
            vec2 lq = vec2(along, vW.y) / 2.6, lf = fract(lq); float ed = min(min(lf.y, 1.0 - lf.y), min(lf.x, 1.0 - lf.x)), m = max(step(min(abs(lf.x - lf.y), abs(lf.x + lf.y - 1.0)), 0.08), step(ed, 0.08));
            b *= mix(mix(0.16, 1.0, m), 0.5, smoothstep(0.1, 0.4, px * vGrid.x / 2.6));
          }
          col = shade(b, n, vW, 1.0, s);
        }
        gl_FragColor = vec4(air(col, vW, glow ? 0.6 : 1.0), vId);
      }`,
  });
}

// ---------- flat emissive (signs, screens): texture or colour, flicker, writes an ID ----------
export function signMaterial(map) {
  return new THREE.ShaderMaterial({
    uniforms: { ...shared, uMap: { value: map } },
    side: THREE.DoubleSide,
    vertexShader: /* glsl */ `
      attribute float aId; attribute vec4 aUv; attribute float aSeed;
      varying vec2 vUv; varying vec4 vCell; varying float vId; varying float vSeed; varying vec3 vW;
      void main() {
        vUv = uv; vCell = aUv; vId = aId; vSeed = aSeed;
        vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz;
        gl_Position = projectionMatrix * viewMatrix * w;
      }`,
    fragmentShader: /* glsl */ `
      ${GLSL_COMMON}
      uniform sampler2D uMap;
      varying vec2 vUv; varying vec4 vCell; varying float vId; varying float vSeed; varying vec3 vW;
      void main() {
        // both faces of a blade sign read the right way round
        vec2 u = vec2(gl_FrontFacing ? vUv.x : 1.0 - vUv.x, vUv.y);
        vec4 t = texture2D(uMap, vCell.xy + u * vCell.zw);
        // the odd tube buzzes (steps, not strobes: never a flash)
        float fl = 1.0 - uFlicker * 0.35 * step(0.985, hash11(floor(uTime * 9.0) + vSeed * 31.0)) * step(0.7, hash11(vSeed));
        // tubes behind the sheet: brighter in the middle, dirt toward the frame
        float tube = 0.78 + 0.3 * (1.0 - smoothstep(0.1, 0.5, abs(u.x - 0.5))) - 0.16 * smoothstep(0.86, 1.0, abs(u.y - 0.5) * 2.0);
        vec3 c = t.rgb * fl * tube * (0.55 + 0.52 * uNeon);
        c = fogIt(c, length(vW - uCamPos) * 0.6);
        gl_FragColor = vec4(c, vId);
      }`,
  });
}

// animated billboard screens: an atlas of panels that cut between each other, with a scan wipe
export function screenMaterial(map) {
  return new THREE.ShaderMaterial({
    uniforms: { ...shared, uMap: { value: map } },
    vertexShader: /* glsl */ `
      attribute float aId; attribute float aSeed;
      varying vec2 vUv; varying float vId; varying float vSeed; varying vec3 vW;
      void main() { vUv = uv; vId = aId; vSeed = aSeed; vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: /* glsl */ `
      ${GLSL_COMMON}
      uniform sampler2D uMap;
      varying vec2 vUv; varying float vId; varying float vSeed; varying vec3 vW;
      void main() {
        float t = uTime * 0.13 + vSeed * 7.0;
        float k = floor(t), f = fract(t);
        float a = mod(k * 5.0 + floor(vSeed * 16.0), 16.0), b = mod(a + 5.0, 16.0);
        vec2 cellA = vec2(mod(a, 4.0), floor(a / 4.0)) * 0.25;
        vec2 cellB = vec2(mod(b, 4.0), floor(b / 4.0)) * 0.25;
        float wipe = smoothstep(0.86, 1.0, f);
        float useB = step(vUv.x, wipe);
        vec2 uv = vec2(vUv.x, 1.0 - vUv.y) * 0.25;
        vec3 c = mix(texture2D(uMap, cellA + uv).rgb, texture2D(uMap, cellB + uv).rgb, useB);
        // a printed sheet under its own lamps, a little faded
        c = mix(vec3(dot(c, vec3(0.3, 0.55, 0.15))), c, 0.42) * vec3(0.92, 0.82, 0.72) * (0.56 + 0.42 * smoothstep(0.0, 0.7, vUv.y) - 0.1 * abs(fract(vUv.x * 3.0) - 0.5));
        c = fogIt(c * (0.52 + 0.42 * uNeon), length(vW - uCamPos) * 0.7);
        gl_FragColor = vec4(c, vId);
      }`,
  });
}

// ---------- the ground: old asphalt, worn paint, paving; how wet it is goes out in the ID (252..255) for the post pass to mirror ----------
export function groundMaterial(city) {
  const sx = city.sx.slice(), sz = city.sz.slice(), wx = city.wx.slice(), wz = city.wz.slice();
  return new THREE.ShaderMaterial({
    uniforms: { ...shared, uSX: { value: sx }, uSZ: { value: sz }, uWX: { value: wx }, uWZ: { value: wz }, uPark: { value: new THREE.Vector4(city.park.x0, city.park.z0, city.park.x1, city.park.z1) } },
    vertexShader: /* glsl */ `varying vec3 vW; void main() { vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: /* glsl */ `
      ${GLSL_COMMON}${GLSL_LIGHT}
      uniform float uSX[7]; uniform float uSZ[7]; uniform float uWX[7]; uniform float uWZ[7]; uniform vec4 uPark;
      varying vec3 vW;
      void main() {
        vec2 p = vW.xz; float dist = length(vW - uCamPos);
        vec4 n1 = texture2D(uNz, p / 61.0), n2 = texture2D(uNz, p / 13.0 + 0.3), n3 = texture2D(uNz, p / 3.1);
        // the nearest street each way is all a point needs to know about
        float bx = 1e9, bz = 1e9, wx = 8.0, wz = 8.0;
        for (int i = 0; i < 7; i++) { float ax = abs(p.x - uSX[i]), az = abs(p.y - uSZ[i]); if (ax < bx) { bx = ax; wx = uWX[i]; } if (az < bz) { bz = az; wz = uWZ[i]; } }
        float hx = wx * 0.5 - 3.0, hz = wz * 0.5 - 3.0, rx = step(bx, hx), rz = step(bz, hz), onRoad = max(rx, rz);
        float kerb = max(1.0 - step(0.16, abs(bx - hx - 0.1)), 1.0 - step(0.16, abs(bz - hz - 0.1)));
        float gutter = max(rx * smoothstep(hx - 1.5, hx, bx), rz * smoothstep(hz - 1.5, hz, bz)), amber = max(rx * step(abs(bx - 0.28), 0.07), rz * step(abs(bz - 0.28), 0.07));
        float mark = max(max(rx * step(abs(bx - hx * 0.5), 0.075) * step(0.55, fract(p.y / 9.0)), rz * step(abs(bz - hz * 0.5), 0.075) * step(0.55, fract(p.x / 9.0))), max(rx * step(abs(bx - hx + 0.55), 0.075), rz * step(abs(bz - hz + 0.55), 0.075)));
        float rut = max(rx * (1.0 - smoothstep(0.1, 0.55, abs(abs(fract(bx / (hx * 0.5)) - 0.5) * hx * 0.5 - 0.8))), rz * (1.0 - smoothstep(0.1, 0.55, abs(abs(fract(bz / (hz * 0.5)) - 0.5) * hz * 0.5 - 0.8))));
        // crossings at the edges of the nearest intersection
        float zx = step(bx, hx) * step(hz + 0.6, bz) * step(bz, hz + 4.6), zz = step(bz, hz) * step(hx + 0.6, bx) * step(bx, hx + 4.6), boxed = step(bx, hx + 5.0) * step(bz, hz + 5.0);
        mark = mix(mark, max(zx * step(0.5, fract(p.x / 1.1)), zz * step(0.5, fract(p.y / 1.1))), boxed); amber *= 1.0 - boxed; kerb *= 1.0 - step(bx, hx) * step(bz, hz);
        float nearK = 1.0 - smoothstep(20.0, 80.0, dist), wear = smoothstep(0.3, 0.62, n2.g * 0.6 + n3.b * 0.4);
        // asphalt: patches laid in different years, tar seams, tracks polished by tyres
        vec2 pc = floor(p / vec2(7.0, 11.0)); float patch1 = hash21(pc); vec2 pf = abs(fract(p / vec2(7.0, 11.0)) - 0.5);
        vec3 asph = vec3(0.2, 0.2, 0.245) * (0.72 + 0.5 * n1.g + 0.22 * (n3.b - 0.5) * nearK) * (0.88 + 0.2 * step(0.72, patch1)); asph *= 1.0 - 0.25 * step(0.72, patch1) * step(0.49, max(pf.x, pf.y)); asph *= 1.0 - 0.14 * rut;
        vec2 tl = p / vec2(0.62, 0.62), tf = abs(fract(tl) - 0.5); float th = hash21(floor(tl));
        vec3 pave = mix(vec3(0.42, 0.4, 0.42), vec3(0.47, 0.42, 0.4), step(0.8, th)) * (0.72 + 0.4 * n1.r + 0.12 * th * nearK) * (1.0 - 0.3 * step(0.46, max(tf.x, tf.y)) * nearK);
        vec3 col = mix(pave, asph, onRoad);
        float park = step(uPark.x, p.x) * step(p.x, uPark.z) * step(uPark.y, p.y) * step(p.y, uPark.w), path = step(abs(p.x - (uPark.x + uPark.z) * 0.5), 3.0);
        col = mix(col, mix(vec3(0.2, 0.27, 0.17) * (0.6 + 0.8 * n2.g), vec3(0.46, 0.42, 0.38) * (0.7 + 0.5 * n2.r), path), park);
        float far = smoothstep(80.0, 260.0, dist), paint = (1.0 - park) * (0.35 + 0.65 * wear);
        col = mix(col, vec3(0.6, 0.59, 0.6), kerb * 0.8 * (1.0 - smoothstep(40.0, 160.0, dist)) * (1.0 - park));
        col = mix(col, vec3(0.74, 0.72, 0.7), mark * paint * mix(0.85, 0.3, far) * onRoad); col = mix(col, vec3(0.72, 0.5, 0.2), amber * paint * mix(0.8, 0.25, far));
        // lamps along the kerbs
        vec2 ld = vec2(abs(bx - wx * 0.5 + 3.7), abs(bz - wz * 0.5 + 3.7)); float pool = max(1.0 - smoothstep(0.0, 7.5, length(vec2(ld.x, mod(p.y, 24.0) - 12.0))), 1.0 - smoothstep(0.0, 7.5, length(vec2(ld.y, mod(p.x, 24.0) - 12.0))));
        float s = sunAt(vW, vec3(0.0, 1.0, 0.0));
        float pud = smoothstep(0.62 - uWet * 0.34, 0.78 - uWet * 0.3, n1.g * 0.62 + n2.g * 0.24 + gutter * 0.3 + rut * 0.1 + 0.05) * (1.0 - park);
        float wet = clamp(uWet * (0.28 + 0.25 * onRoad) + pud * uWet, 0.0, 1.0) * (1.0 - park * 0.8);
        col *= 1.0 - 0.42 * wet;
        vec3 lit = shade(col, vec3(0.0, 1.0, 0.0), vW, 0.9, s) + col * vec3(1.35, 0.86, 0.46) * pool * pool * uWin * (0.35 + 0.65 * uNeon);
        if (uLean > 0.5) { // no mirror on Low: the sheen is painted. Sky far down the street, shop light in long strokes along the kerb
          vec3 d = (vW - uCamPos) / max(dist, 0.1); float fr = 0.1 + 0.9 * pow(1.0 - clamp(-d.y, 0.0, 1.0), 4.0), shops = onRoad * (rx * smoothstep(hx * 0.35, hx, bx) + rz * (1.0 - rx) * smoothstep(hz * 0.35, hz, bz));
          float broken = 0.55 + 0.9 * (n2.g * 0.5 + n3.b * 0.5 - 0.25), room = smoothstep(0.35, 0.75, n1.r * 0.6 + 0.4 * hash21(floor(vec2(rx > 0.5 ? p.y : p.x, rx) / 5.4)));
          lit += (mix(uMid, uGlowC, 0.35) * 0.34 + vec3(1.0, 0.66, 0.34) * shops * room * 0.6 * uWin) * fr * wet * broken * (1.0 - smoothstep(180.0, 420.0, dist));
        }
        gl_FragColor = vec4(air(lit, vW, 1.0), (252.0 + floor(wet * 3.0 + 0.5)) / 255.0);
      }`,
  });
}

// ---------- sky: one burning edge, everything above it going blue; long clouds lit from underneath ----------
const CLOUDS = /* glsl */ `
  float h3(vec3 p) { p = fract(p * vec3(.1031, .1030, .0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
  float n3(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(mix(h3(i), h3(i + vec3(1, 0, 0)), f.x), mix(h3(i + vec3(0, 1, 0)), h3(i + vec3(1, 1, 0)), f.x), f.y), mix(mix(h3(i + vec3(0, 0, 1)), h3(i + vec3(1, 0, 1)), f.x), mix(h3(i + vec3(0, 1, 1)), h3(i + vec3(1, 1, 1)), f.x), f.y), f.z); }
  float fbm(vec3 p) { float a = 0.5, s = 0.0; for (int k = 0; k < 6; k++) { s += a * n3(p); p = p * 2.03 + 7.1; a *= 0.5; } return s; }`;
// the shapes of the clouds, painted once into a strip round the horizon. r streaks high up, g the banks, b their lit edge
export function bakeClouds(renderer, lean) {
  const rt = new THREE.WebGLRenderTarget(lean ? 1024 : 2048, lean ? 256 : 512, { depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, wrapS: THREE.RepeatWrapping });
  const mat = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }', fragmentShader: /* glsl */ `varying vec2 vUv; ${CLOUDS}
    float bank(float az, float h) { // piled up along the edge of the world, flat below, torn above
      vec3 q = vec3(cos(az), sin(az), 0.0); float top = 0.05 + 0.2 * pow(n3(q * 1.7 + 4.0), 1.6) + 0.05 * n3(q * 5.0 + 2.0);
      float body = fbm(vec3(q.xy * 6.5, h * 21.0) + 3.0), base = 0.035 + 0.03 * n3(q * 3.0 + 11.0);
      float a = (top - h) * 5.0 + (body - 0.5) * 1.9; return a * smoothstep(base - 0.006, base + 0.02 + 0.02 * body, h); }
    float sheet(vec3 d) { vec2 p = d.xz / (d.y + 0.13); vec3 q = vec3(p.x * 0.55 + p.y * 0.22, p.y * 1.5 - p.x * 0.5, 0.0); q.xy += 0.7 * vec2(fbm(q * 0.6 + 9.0), fbm(q * 0.6 + 2.0)); return fbm(q * 1.15) * 0.62 + fbm(vec3(p * 2.7, 4.0)) * 0.38; }
    void main() {
      float az = (vUv.x - 0.5) * 6.28318, h = vUv.y * vUv.y * 0.98 + 0.001, r = sqrt(1.0 - h * h); vec3 d = vec3(cos(az) * r, h, sin(az) * r);
      float b = bank(az, h), b2 = bank(az, max(0.0, h - 0.014)), s1 = sheet(d), s2 = sheet(normalize(d - vec3(0.0, 0.05, 0.0)));
      float edge = clamp((b - b2) * 1.3 + 0.35, 0.0, 1.0);
      gl_FragColor = vec4(clamp((s1 - 0.25) * 1.9, 0.0, 1.0), smoothstep(0.1, 0.34, b), edge, clamp((s1 - s2) * 5.0 + 0.45, 0.0, 1.0)); }` });
  const q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat); q.frustumCulled = false; const sc = new THREE.Scene(); sc.add(q); const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  // first a small one at once, then the fine one a strip a frame: the opening never waits for the sky
  const few = new THREE.WebGLRenderTarget(512, 128, { depthBuffer: false, wrapS: THREE.RepeatWrapping }), N = lean ? 8 : 16, blank = new THREE.DataTexture(new Uint8Array([0, 0, 128, 115]), 1, 1); let step = -40; blank.needsUpdate = true; shared.uCl.value = blank; shared.uClIn.value = 0;
  const paint = (t) => { const w = renderer.getRenderTarget(); renderer.setRenderTarget(t); renderer.render(sc, cam); renderer.setRenderTarget(w); };
  return {
    job: [sc, cam, rt],
    draw() {
      if (step > -20) shared.uClIn.value = Math.min(1, shared.uClIn.value + 0.03); // a clear sky first, then they drift in
      if (step >= N) return; if (step < 0) { if (++step === -20) { paint(few); shared.uCl.value = few.texture; } return; }
      const h = rt.height / N; rt.scissorTest = true; rt.scissor.set(0, step * h, rt.width, h); rt.texture.generateMipmaps = step === N - 1; paint(rt);
      if (++step === N) { shared.uCl.value = rt.texture; few.dispose(); }
    },
    dispose() { rt.dispose(); few.dispose(); blank.dispose(); mat.dispose(); q.geometry.dispose(); if ([rt.texture, few.texture, blank].includes(shared.uCl.value)) shared.uCl.value = null; },
  };
}
export function skyMaterial() {
  return new THREE.ShaderMaterial({
    uniforms: { ...shared },
    side: THREE.BackSide, depthWrite: false,
    vertexShader: /* glsl */ `varying vec3 vD; void main() { vD = normalize(position); vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.0); gl_Position = p.xyww; }`,
    fragmentShader: /* glsl */ `
      ${GLSL_COMMON}
      uniform vec3 uZen; uniform vec3 uMid; uniform vec3 uHor; uniform vec3 uGlowC; uniform sampler2D uCl; uniform float uClIn;
      uniform vec3 uDisc; uniform float uDiscR; uniform float uStars; uniform float uCloud;
      varying vec3 vD;
      vec3 skyCol(vec3 d) {
        float h = max(d.y, 0.0), to = 0.5 + 0.5 * dot(normalize(d.xz + vec2(1e-4)), normalize(uSun.xz + vec2(1e-4))), w = to * to * to;
        vec3 low = mix(mix(uHor, uMid, 0.5 * (1.0 - to)), uGlowC, w * 0.92);
        vec3 c = mix(low, uMid, smoothstep(0.0, 0.17 + 0.16 * w, h));
        return mix(c, uZen, smoothstep(0.1, 0.72, h));
      }
      float vn(float x, float s) { float i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f); return mix(hash11(i + s), hash11(i + 1.0 + s), f); }
      void main() {
        vec3 d = normalize(vD); float h = d.y, az = atan(d.z, d.x), m = dot(d, uSun);
        float to = 0.5 + 0.5 * dot(normalize(d.xz + vec2(1e-4)), normalize(uSun.xz + vec2(1e-4)));
        vec3 c = skyCol(d);
        // stars: small, uneven, only where the blue is deep
        vec3 a3 = abs(d); vec2 sp = (a3.y > max(a3.x, a3.z) ? d.xz / a3.y : a3.x > a3.z ? d.zy / a3.x : d.xy / a3.z) * 90.0; vec2 si = floor(sp), sf = fract(sp) - 0.5 - 0.35 * (vec2(hash21(si), hash21(si + 9.0)) * 2.0 - 1.0);
        float sh = hash21(si + 3.0); c += vec3(0.9, 0.92, 1.0) * step(0.93, sh) * (1.0 - smoothstep(0.02, 0.07 + 0.05 * step(0.99, sh), length(sf))) * smoothstep(0.12, 0.5, h) * uStars * 0.8;
        // the light itself
        float r = sqrt(max(0.0, 2.0 - 2.0 * m)), rr = sqrt(max(1e-5, 2.0 - 2.0 * uDiscR)), show = step(uDiscR, 1.0);
        c += uDisc * show * (0.32 * exp(-r * 9.0) + 0.2 * exp(-r * 34.0));
        c = mix(c, mix(uDisc, vec3(1.0, 0.97, 0.9), 0.45), show * (1.0 - smoothstep(rr * 0.96, rr * 1.02, r)));
        // clouds: high streaks, then the banks along the edge; dark bodies, burning undersides
        vec2 cu = vec2(az / 6.28318 + 0.5 + uTime * 0.00012, sqrt(clamp(h, 0.0, 0.98)));
        vec4 k = textureGrad(uCl, cu, vec2(length(dFdx(d)) / 6.28318, 0.0), vec2(0.0, length(dFdy(d)) * 0.6 / max(cu.y, 0.2))); k.rg *= uClIn;
        float up = step(0.0, h), hi = smoothstep(1.0 - uCloud * 0.85, 1.32 - uCloud * 0.7, k.r) * smoothstep(0.03, 0.2, h);
        vec3 fire = mix(mix(uHor, uGlowC, 0.35 + 0.65 * to * to), vec3(1.0, 0.9, 0.7), 0.12 * to), body = mix(mix(uMid, uZen, 0.3), uHor, 0.16 + 0.2 * to);
        float under = smoothstep(0.42, 0.72, k.a) * smoothstep(0.75, 0.15, h);
        c = mix(c, mix(body, fire, under * (0.35 + 0.65 * to)), hi * 0.86 * up);
        float bk = k.g * smoothstep(0.1, 0.5, uCloud) * up, lip = smoothstep(0.5, 0.74, k.b);
        c = mix(c, mix(mix(body, mix(uFogC, uHor, 0.3), 0.35), fire, lip * (0.18 + 0.82 * to * to)), bk * 0.93);
        // lightning inside the bank: one side of the sky opens, and everything in front of it is a cut-out
        if (uBolt.z > 0.004) {
          float side = max(0.0, dot(normalize(d.xz + vec2(1e-4)), uBolt.xy)), core = pow(side, 14.0) * exp(-h * 3.2), wide = pow(side, 3.0) * exp(-h * 1.6);
          float mass = clamp(0.35 + 1.1 * (k.b * 0.6 + k.r * 0.6) - 0.35 * k.g, 0.2, 1.4);
          c += vec3(0.6, 0.72, 0.9) * uBolt.z * (core * 1.25 + wide * 0.5) * mass * up;
          float x = dot(d.xz, vec2(-uBolt.y, uBolt.x)), bend = (vn(h * 26.0, 3.0) - 0.5) * 0.09 + (vn(h * 90.0, 5.0) - 0.5) * 0.028, lineW = 0.0016 + 0.0026 * h;
          float fork = smoothstep(lineW * 2.0, lineW * 0.6, abs(x - bend)) + 0.6 * smoothstep(lineW * 1.6, lineW * 0.4, abs(x - bend - (0.3 - h) * 0.42 - (vn(h * 60.0, 8.0) - 0.5) * 0.04)) * step(h, 0.3) * step(0.13, h);
          c += vec3(0.95, 0.97, 1.0) * min(fork, 1.0) * uBolt.w * step(0.5, side) * smoothstep(0.55, 0.36, h) * up;
        }
        // a mountain a long way off, straight west, and the hills before it
        float mw = abs(atan(d.z, -d.x)), slope = 0.118 - 0.21 * mw + 0.1 * mw * mw, peak = min(slope, 0.101 + 0.0035 * sin(mw * 160.0) * step(mw, 0.09));
        float px = fwidth(h) + 1e-5; vec3 low = mix(mix(uHor, uGlowC, to * to * 0.8), uFogC, 0.0), mt = mix(mix(uMid, uFogC, 0.6), low, 0.28 + 0.3 * smoothstep(0.1, 0.0, h));
        float snow = step(0.074 + 0.013 * vn(mw * 70.0 + d.z * 9.0, 1.0), h); mt = mix(mt, mix(uMid, uGlowC, 0.45), snow * 0.55);
        c = mix(c, mt, (1.0 - smoothstep(peak - px, peak + px, h)) * step(mw, 0.9));
        float ridge = 0.012 + 0.016 * vn(az * 6.0, 4.0) + 0.006 * vn(az * 19.0, 2.0) + 0.002 * vn(az * 90.0, 2.0); c = mix(c, mix(uFogC, mix(uMid, low, 0.3), 0.45), 1.0 - smoothstep(ridge - px, ridge + px, h));
        gl_FragColor = vec4(c, 0.0);
      }`,
  });
}

// ---------- vertex-coloured props (cars, trains, folk, boxes): colour, glow and ID per vertex; instancing optional ----------
export function propMaterial(opts = {}) {
  return new THREE.ShaderMaterial({
    uniforms: { ...shared, uIdAdd: { value: 0 }, ...(opts.uniforms || {}) },
    side: opts.side || THREE.FrontSide,
    vertexShader: /* glsl */ `
      attribute vec3 aCol; attribute float aEm; attribute float aId;
      uniform float uTime; uniform vec3 uCamPos; uniform float uIdAdd; uniform float uWet;
      ${opts.head || ''}
      varying vec3 vN; varying vec3 vW; varying vec3 vC; varying float vE; varying float vI;
      void main() {
        vC = aCol; vE = aEm; vI = aId + uIdAdd;
        vec3 p = position; vec3 n = normal;
        ${opts.vert || ''}
        #ifdef USE_INSTANCING
        vec4 w = modelMatrix * instanceMatrix * vec4(p, 1.0); vN = mat3(modelMatrix) * mat3(instanceMatrix) * n;
        #else
        vec4 w = modelMatrix * vec4(p, 1.0); vN = mat3(modelMatrix) * n;
        #endif
        ${opts.world || ''}
        vW = w.xyz;
        gl_Position = projectionMatrix * viewMatrix * w;
      }`,
    fragmentShader: /* glsl */ `
      ${GLSL_COMMON}${GLSL_LIGHT}
      varying vec3 vN; varying vec3 vW; varying vec3 vC; varying float vE; varying float vI;
      void main() {
        vec3 n = normalize(vN), v = normalize(uCamPos - vW); if (!gl_FrontFacing) n = -n;
        float s = sunAt(vW, n), k = dot(n, normalize(vec3(uSun.x * 0.4, 0.9, uSun.z * 0.4))), two = smoothstep(-0.12, -0.02, k);
        vec3 c = shade(vC * (0.7 + 0.3 * two), n, vW, 0.6 + 0.4 * two, s);
        ${opts.gloss ? `vec3 rd = reflect(-v, n); float fr = 0.08 + 0.6 * pow(1.0 - max(dot(n, v), 0.0), 3.0); c = mix(c, skyCol(vec3(rd.x, abs(rd.y), rd.z)), clamp(fr * ${opts.gloss.toFixed(2)}, 0.0, 0.85) * step(vE, 0.5) * smoothstep(-0.2, 0.3, rd.y));` : ''}
        c = mix(c, vC * (0.8 + 0.4 * uWin), vE);
        gl_FragColor = vec4(air(c, vW, 1.0 - vE * 0.5), (mod(vI, 229.0) + 1.0) / 255.0);
      }`,
  });
}

// leaves: cards round a branch, lit as one round mass, cut out of a painted spray
export function leafMaterial(map) {
  return new THREE.ShaderMaterial({
    uniforms: { ...shared, uMap: { value: map } }, side: THREE.DoubleSide,
    vertexShader: /* glsl */ `attribute vec3 aC; attribute vec4 aAt; attribute vec4 aTint; uniform float uTime; varying vec2 vUv; varying vec3 vN; varying vec3 vW; varying vec3 vT; flat varying float vI;
      void main() { float a = aAt.x * 1.7 + aAt.z * 2.3, c = cos(a), s = sin(a); mat3 r = mat3(c, 0.0, -s, 0.0, 1.0, 0.0, s, 0.0, c);
        vec3 p = r * position * vec3(1.0, aTint.w, 1.0) * aAt.w; p.x += sin(uTime * 1.3 + aAt.x + position.y * 3.0) * 0.04; vW = p + aAt.xyz; vN = r * aC; vUv = uv; vT = aTint.rgb; vI = 20.0 + mod(floor(aAt.x * 3.1 + aAt.z * 1.7), 60.0); gl_Position = projectionMatrix * viewMatrix * vec4(vW, 1.0); }`,
    fragmentShader: /* glsl */ `${GLSL_COMMON}${GLSL_LIGHT} uniform sampler2D uMap; varying vec2 vUv; varying vec3 vN; varying vec3 vW; varying vec3 vT; flat varying float vI;
      void main() { vec4 t = texture2D(uMap, vUv); vec3 n = normalize(vN); float s = sunAt(vW, n), two = smoothstep(-0.1, 0.1, dot(n, normalize(vec3(uSun.x, 0.8, uSun.z))) + (t.r - 0.6) * 0.9); if (t.a < 0.42) discard;
        // three tones: the tops take the sky, the middle is leaf, the undersides are dark except where a street lamp stands below
        float top = step(0.62, n.y * 0.62 + t.r * 0.62), lamp = exp(-max(vW.y - 3.0, 0.0) / 2.6) * uNeon * max(0.0, 0.35 - n.y);
        vec3 c = shade(vT * mix(0.34, 0.8, two) * (0.75 + 0.4 * t.r), n, vW, 0.6 + 0.4 * two, s * smoothstep(0.35, 0.6, t.r + 0.1)); c += (vT * 0.5 + 0.06) * uAmb * top * 0.55 + vT * vec3(1.5, 0.85, 0.4) * lamp * 0.8; gl_FragColor = vec4(air(c, vW, 1.0), vI / 255.0); }`,
  });
}

// additive glow (traffic lights, beacons, sparkles) that leaves the ID channel alone
export function additive(extra = {}) {
  return {
    transparent: true, depthWrite: false,
    blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneFactor,
    blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
    ...extra,
  };
}
// alpha-blended overlay that leaves the ID channel alone
export function overlay(extra = {}) {
  return {
    transparent: true, depthWrite: false,
    blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
    ...extra,
  };
}

// a plain solid in one colour (rings, cranes, boxes)
export function flatMaterial(color, id, opts = {}) {
  return new THREE.ShaderMaterial({
    uniforms: { ...shared, uColor: { value: hex(color) }, uId: { value: id / 255 }, uGlow: { value: opts.glow || 0 } },
    side: opts.side || THREE.FrontSide,
    vertexShader: /* glsl */ `
      varying vec3 vN; varying vec3 vW; varying float vInst;
      void main() {
        vInst = 0.0; vec3 p = position;
        #ifdef USE_INSTANCING
        vInst = float(gl_InstanceID); vec4 w = modelMatrix * instanceMatrix * vec4(p, 1.0); vN = normalize(mat3(modelMatrix) * mat3(instanceMatrix) * normal);
        #else
        vec4 w = modelMatrix * vec4(p, 1.0); vN = normalize(mat3(modelMatrix) * normal);
        #endif
        vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w;
      }`,
    fragmentShader: /* glsl */ `
      ${GLSL_COMMON}${GLSL_LIGHT}
      uniform vec3 uColor; uniform float uId; uniform float uGlow;
      varying vec3 vN; varying vec3 vW; varying float vInst;
      void main() {
        vec3 n = normalize(vN); if (!gl_FrontFacing) n = -n; float s = sunAt(vW, n);
        vec3 c = mix(shade(uColor, n, vW, 1.0, s), uColor * 1.2, uGlow);
        // instances get their own ID so neighbours are drawn apart
        gl_FragColor = vec4(air(c, vW, 1.0 - uGlow * 0.7), uId + mod(floor(vInst + 0.5), 13.0) / 255.0);
      }`,
  });
}
