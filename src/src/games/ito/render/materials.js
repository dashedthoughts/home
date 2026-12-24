// ITO materials: printed-comic shading done cheaply in each material (cel bands + screen-space Ben-Day dots),
// while the post pass adds ink lines, plate misregistration, paper grain and hatching.
// Every material writes an object/face ID into alpha (k/255): the post pass inks a line wherever the ID changes.
import * as THREE from 'three';

export const hex = (h) => { const n = parseInt(h.replace('#', ''), 16); return new THREE.Vector3(((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255); };

// palette (display-referred: no colour management, these go straight to the screen)
export const PAL = {
  ink: '#140a2a', paper: '#f4ecd8', night: '#1a1038', fog: '#3a1d5c', fogFar: '#5a2470',
  magenta: '#ff2bd6', cyan: '#18e7ff', yellow: '#ffe14a', orange: '#ff7a3d', red: '#ff3355',
  sun: new THREE.Vector3(-0.45, 0.72, 0.53).normalize(), // the moon: upper left, behind the camera at the start
};

export const ID_SKY = 0;
export const ID_HERO0 = 232; // hero parts use 232..250: the post pass draws them with a thicker line

export const shared = {
  uTime: { value: 0 },
  uDot: { value: 6 }, // halftone cell, in device pixels
  uRes: { value: new THREE.Vector2(1, 1) },
  uFogC: { value: hex(PAL.fog) },
  uFogD: { value: 0.0024 },
  uSun: { value: PAL.sun.clone() }, // direction the key light comes from
  uKey: { value: new THREE.Vector3(1, 1, 1) }, uAmb: { value: new THREE.Vector3(0.5, 0.5, 0.5) },
  uZen: { value: new THREE.Vector3() }, uMid: { value: new THREE.Vector3() }, uHor: { value: new THREE.Vector3() }, uGlowC: { value: new THREE.Vector3() },
  uWin: { value: 1 }, uNeon: { value: 1 }, uStars: { value: 1 }, uDisc: { value: new THREE.Vector3(1, 0.94, 0.78) }, uDiscR: { value: 0.9975 }, uWet: { value: 0 }, uCloud: { value: 0.3 },
  uFlicker: { value: 1 }, // 0 when reduced motion
  uCamPos: { value: new THREE.Vector3() },
};

// ---------- the hour: every delivery has its own light ----------
const v3 = (a) => new THREE.Vector3(...a);
const H = (o) => ({ ...o, sun: v3(o.sun).normalize() });
export const HOURS = {
  night: H({ zen: [0.07, 0.04, 0.19], mid: [0.24, 0.08, 0.42], hor: [0.8, 0.18, 0.52], glow: [1, 0.48, 0.45], fog: [0.27, 0.11, 0.4], fogD: 0.0022, amb: [0.36, 0.32, 0.62], key: [0.62, 0.5, 0.72], sun: [-0.5, 0.42, -0.76], win: 1, neon: 1, stars: 1, disc: [1, 0.94, 0.78], discR: 0.9972, wet: 0.35, cloud: 0.25 }),
  dusk: H({ zen: [0.07, 0.13, 0.36], mid: [0.28, 0.27, 0.62], hor: [0.98, 0.5, 0.56], glow: [1, 0.76, 0.52], fog: [0.36, 0.27, 0.54], fogD: 0.002, amb: [0.4, 0.42, 0.7], key: [0.85, 0.62, 0.72], sun: [-0.86, 0.2, 0.3], win: 0.95, neon: 0.85, stars: 0.4, disc: [1, 0.8, 0.62], discR: 0.9965, wet: 0, cloud: 0.5 }),
  sunset: H({ zen: [0.3, 0.22, 0.52], mid: [0.9, 0.38, 0.42], hor: [1, 0.62, 0.32], glow: [1, 0.88, 0.52], fog: [0.86, 0.47, 0.42], fogD: 0.0017, amb: [0.5, 0.36, 0.58], key: [1.2, 0.82, 0.55], sun: [-0.92, 0.26, -0.28], win: 0.6, neon: 0.55, stars: 0, disc: [1, 0.95, 0.72], discR: 0.994, wet: 0, cloud: 0.75 }),
  late: H({ zen: [0.02, 0.04, 0.14], mid: [0.05, 0.13, 0.32], hor: [0.1, 0.36, 0.5], glow: [0.24, 0.66, 0.68], fog: [0.06, 0.17, 0.32], fogD: 0.0023, amb: [0.24, 0.34, 0.6], key: [0.5, 0.64, 0.85], sun: [0.45, 0.6, 0.6], win: 0.75, neon: 1, stars: 1, disc: [0.86, 0.96, 1], discR: 0.9978, wet: 0.2, cloud: 0.2 }),
  storm: H({ zen: [0.06, 0.08, 0.14], mid: [0.12, 0.17, 0.26], hor: [0.27, 0.35, 0.44], glow: [0.4, 0.46, 0.5], fog: [0.18, 0.25, 0.34], fogD: 0.0042, amb: [0.32, 0.38, 0.52], key: [0.46, 0.52, 0.62], sun: [-0.3, 0.85, 0.4], win: 1, neon: 1, stars: 0, disc: [0.27, 0.35, 0.44], discR: 1.1, wet: 1, cloud: 1 }),
  dawn: H({ zen: [0.34, 0.47, 0.78], mid: [0.95, 0.66, 0.68], hor: [1, 0.8, 0.54], glow: [1, 0.96, 0.76], fog: [0.96, 0.72, 0.62], fogD: 0.0014, amb: [0.6, 0.52, 0.7], key: [1.25, 0.95, 0.7], sun: [0.9, 0.2, 0.25], win: 0.4, neon: 0.35, stars: 0, disc: [1, 0.98, 0.84], discR: 0.991, wet: 0.5, cloud: 0.8 }),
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
uniform float uTime; uniform float uDot; uniform vec2 uRes; uniform vec3 uFogC; uniform float uFogD; uniform vec3 uSun; uniform vec3 uKey; uniform vec3 uAmb; uniform float uWin; uniform float uNeon; uniform float uWet; uniform float uFlicker; uniform vec3 uCamPos;
float hash11(float p) { p = fract(p * .1031); p *= p + 33.33; p *= p + p; return fract(p); }
float hash21(vec2 p) { vec3 p3 = fract(vec3(p.xyx) * .1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
// Ben-Day dots: screen-space grid at 45 degrees; coverage 0..1
float halftone(vec2 fc, float cov, float cell) {
  vec2 p = mat2(0.7071, -0.7071, 0.7071, 0.7071) * fc / cell;
  vec2 f = fract(p) - 0.5;
  float d = length(f);
  float r = sqrt(clamp(cov, 0.0, 1.0)) * 0.66;
  float aa = 0.75 / cell;
  return 1.0 - smoothstep(r - aa, r + aa, d);
}
// three cel bands for a light term
float cel(float ndl) { return ndl > 0.34 ? 1.0 : ndl > -0.12 ? 0.6 : 0.3; }
vec3 light(vec3 base, float band) { return base * (uAmb + uKey * band); }
vec3 fogIt(vec3 c, float dist) { float f = 1.0 - exp(-dist * uFogD); return mix(c, uFogC, clamp(f, 0.0, 0.92)); }
`;

// ---------- buildings: cel bands, dots in shadow, eleven procedural facades, shop fronts, neon spill ----------
export function buildingMaterial() {
  return new THREE.ShaderMaterial({
    uniforms: { ...shared },
    vertexShader: /* glsl */ `
      attribute vec3 aCol; attribute float aId; attribute float aStyle; attribute float aSeed; attribute float aLit;
      varying vec3 vW; varying vec3 vN; flat varying float vId; varying vec3 vCol; flat varying float vSeed; flat varying float vLit; flat varying float vStyle;
      void main() {
        vW = position; vN = normal; vId = aId; vCol = aCol; vSeed = aSeed; vLit = aLit; vStyle = aStyle;
        gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: /* glsl */ `
      ${GLSL_COMMON}
      uniform vec3 uHor; uniform vec3 uMid;
      varying vec3 vW; varying vec3 vN; flat varying float vId; varying vec3 vCol; flat varying float vSeed; flat varying float vLit; flat varying float vStyle;
      vec3 shopHue(float h) { return h < 0.2 ? vec3(1.0, 0.2, 0.5) : h < 0.4 ? vec3(1.0, 0.72, 0.2) : h < 0.6 ? vec3(0.15, 0.85, 0.95) : h < 0.78 ? vec3(1.0, 0.36, 0.2) : vec3(0.5, 0.9, 0.35); }
      void main() {
        vec3 n = normalize(vN);
        float st = floor(vStyle + 0.5);
        float band = cel(dot(n, uSun));
        vec3 base = vCol;
        float dist = length(vW - uCamPos);
        bool vertical = abs(n.y) < 0.5;
        if (st > 29.5) { // self-lit paint (lamps, vending machines, lanterns)
          vec3 c = mix(base, vec3(1.0), 0.15) * (0.75 + 0.4 * uWin);
          gl_FragColor = vec4(fogIt(c, dist * 0.6), vId); return;
        }
        float u = abs(n.x) > 0.5 ? vW.z : vW.x;
        // far away the pattern averages out instead of shimmering
        vec3 col = light(base, band);
        if (vertical) {
          float side = hash11(vSeed * 7.0 + n.x * 3.0 + n.z * 5.0);
          vec3 neon = side < 0.4 ? vec3(1.0, 0.17, 0.6) : side < 0.7 ? vec3(0.1, 0.8, 1.0) : vec3(1.0, 0.55, 0.2);
          col += neon * 0.3 * uNeon * exp(-vW.y / 11.0) * (0.6 + 0.4 * band) * step(0.01, vLit);
        } else if (n.y > 0.5) {
          col = light(base * 0.86 + vec3(0.03), 0.8) * (st > 5.5 || st < 0.5 ? 0.92 : 0.82);
          vec2 g = abs(fract(vW.xz / 3.0) - 0.5);
          col *= 1.0 - 0.13 * step(0.46, max(g.x, g.y)) * (1.0 - smoothstep(30.0, 80.0, dist)) * step(0.01, vLit);
        }
        float cov = !vertical ? 0.0 : band > 0.9 ? 0.0 : band > 0.5 ? 0.18 : 0.42;
        if (st > 8.5 && st < 9.5) { // lattice steel: bright members over dark gaps
          vec2 q = vec2(vertical ? u : vW.x + vW.z, vertical ? vW.y : vW.x - vW.z) / 2.6, f = fract(q);
          float px = max(fwidth(q.x), fwidth(q.y));
          float x1 = abs(f.x - f.y), x2 = abs(f.x + f.y - 1.0), ed = min(min(f.y, 1.0 - f.y), min(f.x, 1.0 - f.x));
          float m = max(step(min(x1, x2), 0.1), step(ed, 0.09));
          vec3 gap = mix(uMid, uHor, 0.3) * 0.35;
          col = mix(mix(gap, col, m), mix(gap, col, 0.55), smoothstep(0.15, 0.4, px));
        }
        if (cov > 0.0) col = mix(col, col * 0.5, halftone(gl_FragCoord.xy, cov, uDot));
        if (vertical && vLit > 0.0) {
          vec2 sz = vec2(3.0, 3.8); vec4 w = vec4(0.18, 0.82, 0.3, 0.82); float grp = 1.0, refl = 0.0;
          if (st < 0.5) {}
          else if (st < 1.5) { sz = vec2(2.6, 4.0); w = vec4(0.03, 0.97, 0.34, 0.82); grp = 3.0; }
          else if (st < 2.5) { sz = vec2(1.9, 4.2); w = vec4(0.3, 0.74, 0.05, 0.95); grp = 2.0; }
          else if (st < 3.5) { sz = vec2(5.2, 4.5); }
          else if (st < 4.5) { sz = vec2(3.4, 4.4); w = vec4(0.035, 0.965, 0.05, 0.95); refl = 1.0; grp = 2.0; }
          else if (st < 5.5) { sz = vec2(4.4, 3.6); w = vec4(0.12, 0.88, 0.02, 0.86); }
          else if (st < 6.5) { sz = vec2(3.6, 4.1); w = vec4(0.3, 0.7, 0.28, 0.8); }
          else if (st < 7.5) { sz = vec2(4.0, 4.0); w = vec4(2.0, 2.0, 2.0, 2.0); }
          else if (st < 8.5) { sz = vec2(3.0, 9.0); w = vec4(0.06, 0.94, 0.66, 0.86); }
          else { sz = vec2(3.2, 4.0); w = vec4(0.04, 0.96, 0.3, 0.86); grp = 2.0; }
          vec2 cell = vec2(u, vW.y) / sz, id = floor(cell), f = fract(cell);
          float px = max(fwidth(cell.x), fwidth(cell.y));
          float closeK = 1.0 - smoothstep(0.012, 0.06, px);
          vec2 gid = vec2(floor(id.x / grp), id.y);
          float row = hash21(vec2(id.y, vSeed)), rate = vLit * (0.25 + 0.75 * row * row) * uWin;
          float lit = step(hash21(gid + vSeed * 13.1), rate);
          float pick = hash21(gid.yx + vSeed);
          vec3 wc = pick < 0.66 ? vec3(1.0, 0.82, 0.5) : pick < 0.86 ? vec3(1.0, 0.68, 0.36) : pick < 0.96 ? vec3(0.76, 0.93, 1.0) : vec3(1.0, 0.5, 0.75);
          float win;
          if (st > 2.5 && st < 3.5) { vec2 q = (f - vec2(0.5, 0.52)) * vec2(sz.x / sz.y, 1.0); win = step(length(q), 0.29); }
          else win = step(w.x, f.x) * step(f.x, w.y) * step(w.z, f.y) * step(f.y, w.w);
          // unlit glass carries the sky
          vec3 sky = mix(uHor, uMid, clamp(vW.y / 130.0 + 0.15, 0.0, 1.0));
          vec3 glass = mix(col * 0.42 + vec3(0.02, 0.03, 0.08), sky * 0.62, refl * 0.75 + 0.18);
          if (refl > 0.5) glass += sky * 0.3 * step(0.62, fract((u + vW.y * 0.8) / 26.0 + vSeed)) ;
          vec3 wall = col;
          if (st > 5.5 && st < 6.5) { vec2 bk = vec2(u / 0.9 + floor(vW.y / 0.32) * 0.5, vW.y / 0.32); vec2 bf = fract(bk); wall *= 1.0 - 0.2 * closeK * max(step(0.93, bf.x), step(0.84, bf.y)); wall *= 0.94 + 0.12 * hash21(floor(bk)) * closeK; }
          else if (st > 7.5 && st < 8.5) wall *= 0.86 + 0.2 * step(0.5, fract(u / 0.7)) * (1.0 - smoothstep(0.1, 0.4, fwidth(u / 0.7)));
          else if (st > 6.5 && st < 7.5) { vec2 p = abs(f - 0.5); wall *= 1.0 - 0.18 * closeK * step(0.475, max(p.x, p.y)); }
          else wall *= 1.0 - 0.16 * closeK * (step(0.93, f.y) + step(f.y, 0.05));
          if (st > 2.5 && st < 3.5) { vec2 p = abs(f - 0.5); wall *= 1.0 - 0.55 * step(0.465, max(p.x, p.y)); }
          // a room: ceiling glow, blinds, the odd person at the window
          float blinds = step(0.55, fract(f.y * 13.0)) * step(0.55, hash21(id * 1.7 + vSeed));
          vec3 room = wc * (0.8 + 0.34 * smoothstep(0.3, 0.85, f.y)) * (1.0 - 0.2 * blinds * closeK);
          float ph = hash21(id * 3.1 + vSeed); vec2 hp = f - vec2(0.3 + 0.4 * ph, w.z + 0.18);
          if (closeK > 0.3 && ph > 0.72 && st < 6.5) room = mix(room, vec3(0.2, 0.1, 0.25), step(length(hp * vec2(sz.x / sz.y, 1.0)), 0.055) + step(abs(hp.x) * sz.x, 0.32) * step(hp.y, -0.04) * step(-0.3, hp.y));
          float frame = win * (st > 2.5 && st < 3.5 ? 0.0 : 1.0 - step(w.x + 0.025, f.x) * step(f.x, w.y - 0.025) * step(w.z + 0.02, f.y) * step(f.y, w.w - 0.02));
          vec3 near = mix(wall, mix(glass, room, lit), win);
          near = mix(near, wall * 0.4, frame * closeK);
          float area = st > 6.5 && st < 7.5 ? 0.0 : st > 2.5 && st < 3.5 ? 0.24 : clamp((w.y - w.x) * (w.w - w.z), 0.0, 1.0);
          vec3 avg = mix(wall, mix(glass, wc, rate * 0.75), area);
          col = mix(near, avg, smoothstep(0.1, 0.3, px));
          if (st > 9.5) { // one big X across the face
            vec2 b2 = fract(vec2(u, vW.y) / 26.0); float m = min(abs(b2.x - b2.y), abs(b2.x + b2.y - 1.0));
            col = mix(col, light(vec3(0.92, 0.9, 0.95), band), step(m, 0.032));
          }
          // the ground floor is all shops: lit glass, a coloured fascia, a doorway
          if (vW.y < 4.7 && st != 9.0) {
            float s = u / 5.4, sid = floor(s), sf = fract(s);
            vec3 hue = shopHue(hash21(vec2(sid, vSeed * 31.0)));
            float shut = step(0.86, hash21(vec2(sid * 1.3, vSeed)));
            vec3 front = mix(vec3(1.0, 0.86, 0.6), hue, 0.18) * (0.62 + 0.45 * uWin) * (0.72 + 0.4 * smoothstep(0.0, 3.4, vW.y));
            float shelf = step(0.5, hash21(vec2(floor(sf * 16.0), floor(vW.y * 2.6) + sid))) * step(vW.y, 2.4) * step(0.5, vW.y);
            front = mix(front, front * vec3(0.55, 0.45, 0.5), shelf * 0.7 * closeK);
            front = mix(front, vec3(0.13, 0.08, 0.2), step(abs(sf - 0.76), 0.085) * step(vW.y, 2.6));
            front = mix(front, col * 0.6 * (0.8 + 0.2 * step(0.5, fract(vW.y * 4.0))), shut);
            vec3 fas = hue * (0.55 + 0.5 * uNeon * (1.0 - shut * 0.7));
            fas = mix(fas, vec3(1.0, 0.97, 0.9), step(0.5, hash21(vec2(floor(sf * 22.0), sid))) * step(0.12, sf) * step(sf, 0.7) * step(3.75, vW.y) * step(vW.y, 4.35) * closeK);
            vec3 sh = vW.y < 3.5 ? front : fas;
            sh = mix(sh, vec3(0.1, 0.06, 0.16), max(step(sf, 0.035), step(abs(vW.y - 3.5), 0.07)));
            col = mix(sh, mix(front, fas, 0.3) * 0.75, smoothstep(0.1, 0.3, px));
          }
        }
        col = fogIt(col, dist);
        gl_FragColor = vec4(col, vId);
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
        vec3 c = t.rgb * fl * (0.7 + 0.4 * uNeon);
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
        c *= 0.86 + 0.14 * step(0.5, fract(vUv.y * 60.0)); // scanlines
        c = fogIt(c * (0.72 + 0.36 * uNeon), length(vW - uCamPos) * 0.6);
        gl_FragColor = vec4(c, vId);
      }`,
  });
}

// ---------- the ground: asphalt, lane lines, zebra crossings, sidewalks; streets passed as uniforms ----------
export function groundMaterial(city) {
  const sx = city.sx.slice(), sz = city.sz.slice(), wx = city.wx.slice(), wz = city.wz.slice();
  return new THREE.ShaderMaterial({
    uniforms: { ...shared, uSX: { value: sx }, uSZ: { value: sz }, uWX: { value: wx }, uWZ: { value: wz }, uPark: { value: new THREE.Vector4(city.park.x0, city.park.z0, city.park.x1, city.park.z1) } },
    vertexShader: /* glsl */ `varying vec3 vW; void main() { vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: /* glsl */ `
      ${GLSL_COMMON}
      uniform vec3 uHor; uniform float uSX[7]; uniform float uSZ[7]; uniform float uWX[7]; uniform float uWZ[7]; uniform vec4 uPark;
      varying vec3 vW;
      void main() {
        vec2 p = vW.xz;
        float dist = length(vW - uCamPos);
        vec3 side = vec3(0.52, 0.47, 0.55); // pavement / plaza
        vec3 asphalt = vec3(0.24, 0.23, 0.31);
        vec3 col = side;
        float onRoad = 0.0;
        vec3 mark = vec3(0.0);
        float kerb = 0.0;
        for (int i = 0; i < 7; i++) {
          float dx = abs(p.x - uSX[i]), dz = abs(p.y - uSZ[i]);
          float hx = uWX[i] * 0.5 - 3.0, hz = uWZ[i] * 0.5 - 3.0;
          kerb = max(kerb, (1.0 - step(0.35, abs(dx - hx))) + (1.0 - step(0.35, abs(dz - hz))));
          if (dx < hx) {
            onRoad = 1.0;
            // centre double line + lane dashes
            float cl = step(abs(dx - 0.35), 0.12);
            float lane = step(abs(dx - hx * 0.5), 0.1) * step(0.5, fract(p.y / 9.0));
            mark = max(mark, vec3(1.0, 0.82, 0.3) * cl + vec3(0.8) * lane);
          }
          if (dz < hz) {
            onRoad = 1.0;
            float cl = step(abs(dz - 0.35), 0.12);
            float lane = step(abs(dz - hz * 0.5), 0.1) * step(0.5, fract(p.x / 9.0));
            mark = max(mark, vec3(1.0, 0.82, 0.3) * cl + vec3(0.8) * lane);
          }
        }
        // zebra crossings at the edges of the nearest intersection
        int bi = 0, bj = 0; float bx = 1e9, bz = 1e9;
        for (int i = 0; i < 7; i++) { float dx = abs(p.x - uSX[i]); if (dx < bx) { bx = dx; bi = i; } float dz = abs(p.y - uSZ[i]); if (dz < bz) { bz = dz; bj = i; } }
        float hx = 0.0, hz = 0.0;
        for (int i = 0; i < 7; i++) { if (i == bi) hx = uWX[i] * 0.5 - 3.0; if (i == bj) hz = uWZ[i] * 0.5 - 3.0; }
        if (bx < hx && bz > hz && bz < hz + 4.0) mark = max(mark, vec3(0.85) * step(0.5, fract(p.x / 1.6)));
        if (bz < hz && bx > hx && bx < hx + 4.0) mark = max(mark, vec3(0.85) * step(0.5, fract(p.y / 1.6)));
        if (bx < hx && bz < hz) mark = vec3(0.0); // the box itself stays clear
        // close up the street has a surface: asphalt grain, paving joints on the pavement, a kerb line
        float nearK = 1.0 - smoothstep(25.0, 90.0, dist);
        float grain = hash21(floor(p * 3.0)) * 0.5 + hash21(floor(p * 0.7)) * 0.5;
        vec3 asph = asphalt * (0.8 + 0.45 * grain * nearK) + vec3(0.05, 0.05, 0.07) * step(0.93, hash21(floor(p * 0.5))) * nearK;
        vec2 tile = abs(fract(p / 1.5) - 0.5);
        vec3 pave = side * (1.0 - 0.22 * step(0.45, max(tile.x, tile.y)) * nearK) * (0.92 + 0.16 * grain * nearK);
        col = mix(pave, asph, onRoad);
        // park
        if (p.x > uPark.x && p.x < uPark.z && p.y > uPark.y && p.y < uPark.w) {
          col = vec3(0.3, 0.5, 0.3) * (0.86 + 0.28 * step(0.5, hash21(floor(p * 0.9))));
          float path = step(abs(p.x - (uPark.x + uPark.z) * 0.5), 3.0);
          col = mix(col, vec3(0.75, 0.66, 0.52), path);
        }
        // street-lamp pools along the kerbs
        float pool = 0.0;
        for (int i = 0; i < 7; i++) {
          float dx = abs(abs(p.x - uSX[i]) - (uWX[i] * 0.5 - 2.0));
          float dz = abs(abs(p.y - uSZ[i]) - (uWZ[i] * 0.5 - 2.0));
          pool = max(pool, (1.0 - smoothstep(0.0, 6.0, length(vec2(dx, mod(p.y, 24.0) - 12.0)))));
          pool = max(pool, (1.0 - smoothstep(0.0, 6.0, length(vec2(dz, mod(p.x, 24.0) - 12.0)))));
        }
        float far = smoothstep(80.0, 260.0, dist);
        col = mix(col, vec3(0.8, 0.76, 0.82), clamp(kerb, 0.0, 1.0) * 0.5 * (1.0 - smoothstep(40.0, 160.0, dist)));
        col = mix(col, vec3(1.0, 0.94, 0.8), clamp(max(mark.x, mark.y), 0.0, 1.0) * mix(0.8, 0.25, far));
        col = light(col, 0.75);
        col += vec3(1.0, 0.6, 0.3) * pool * 0.34 * uWin * (0.4 + uNeon * 0.6);
        // wet streets hold the sky and the signs
        if (uWet > 0.02) {
          float pud = smoothstep(0.42, 0.62, 0.6 * hash21(floor(p * 0.23)) + 0.4 * sin(p.x * 0.19) * sin(p.y * 0.23) + 0.3 * uWet);
          vec3 V = normalize(vW - uCamPos);
          float fres = pow(1.0 - clamp(-V.y, 0.0, 1.0), 3.0);
          float streak = hash21(floor(vec2(p.x * 0.35, p.y * 0.35) + 0.5));
          vec3 neon = streak < 0.35 ? vec3(1.0, 0.2, 0.6) : streak < 0.6 ? vec3(0.1, 0.8, 1.0) : streak < 0.75 ? vec3(1.0, 0.7, 0.2) : vec3(0.0);
          col = mix(col, uHor * 0.9 + neon * 0.35 * uNeon, clamp(pud * (0.25 + fres) * uWet, 0.0, 0.7));
        }
        col = mix(col, col * 0.62, halftone(gl_FragCoord.xy, 0.24 * (1.0 - pool), uDot));
        col = fogIt(col, dist);
        gl_FragColor = vec4(col, 1.0 / 255.0);
      }`,
  });
}

// ---------- sky: bold gradient printed in dots, a disc with an ink rim, flat cut-out clouds, mountains to the west ----------
export function skyMaterial() {
  return new THREE.ShaderMaterial({
    uniforms: { ...shared },
    side: THREE.BackSide, depthWrite: false,
    vertexShader: /* glsl */ `varying vec3 vD; void main() { vD = normalize(position); vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.0); gl_Position = p.xyww; }`,
    fragmentShader: /* glsl */ `
      ${GLSL_COMMON}
      uniform vec3 uZen; uniform vec3 uMid; uniform vec3 uHor; uniform vec3 uGlowC; uniform vec3 uDisc; uniform float uDiscR; uniform float uStars; uniform float uCloud;
      varying vec3 vD;
      float vn(float x, float s) { float i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f); return mix(hash11(i + s), hash11(i + 1.0 + s), f); }
      void main() {
        vec3 d = normalize(vD);
        float h = d.y;
        vec3 c = mix(uHor, uMid, smoothstep(0.02, 0.28, h));
        c = mix(c, uZen, smoothstep(0.22, 0.75, h));
        c = mix(uGlowC, c, smoothstep(-0.04, 0.07, h));
        float cov = smoothstep(0.05, 0.6, h) * 0.4;
        c = mix(c, mix(c, uZen, 0.6), halftone(gl_FragCoord.xy, cov, uDot * 1.3));
        float az = atan(d.z, d.x);
        vec2 sp = vec2(az * 120.0, h * 120.0);
        c += vec3(0.9, 0.85, 1.0) * step(0.996, hash21(floor(sp))) * smoothstep(0.15, 0.4, h) * 0.7 * uStars;
        // the disc: moon or sun, half in shadow dots by night
        float m = dot(d, uSun);
        c += uDisc * smoothstep(1.0 - (1.0 - uDiscR) * 9.0, uDiscR, m) * 0.2;
        if (m > uDiscR - 0.0006) {
          vec3 tt = normalize(cross(uSun, vec3(0.0, 1.0, 0.0)));
          float side = dot(d - uSun * m, tt) / sqrt(2.0 * (1.0 - uDiscR));
          vec3 mc = mix(uDisc, uDisc * 0.72, halftone(gl_FragCoord.xy, smoothstep(-0.1, 1.2, side) * 0.6 * step(uDiscR, 0.996), uDot * 0.8));
          c = m > uDiscR ? mc : mix(c, uZen * 0.6, 0.8);
        }
        // clouds: long flat cut-outs in three layers, lit along the bottom
        if (uCloud > 0.0 && h > 0.0 && h < 0.62) for (int k = 0; k < 3; k++) {
          float fk = float(k), y0 = 0.10 + fk * 0.12, x = az * (5.0 + fk * 1.7) + uTime * 0.012 * (1.0 + fk);
          float top = vn(x, fk * 9.0) * 0.6 + vn(x * 3.1, fk * 5.0) * 0.28 + vn(x * 7.0, 3.0) * 0.12;
          float a = top - (1.0 - uCloud * 0.52);
          if (a > 0.0) {
            float hi = y0 + a * 0.24, lo = y0 - a * 0.03;
            if (h > lo && h < hi) { float u = (h - lo) / (hi - lo); vec3 cc = mix(mix(uGlowC, uHor, 0.35), mix(uMid, uHor, 0.35), step(0.28, u)); cc = mix(cc, cc * 1.14, step(0.86, u)); c = mix(c, cc, 0.94); }
          }
        }
        // a mountain a long way off, straight west
        float mw = abs(atan(d.z, -d.x)); float peak = max(0.0, 0.125 - pow(mw, 0.82) * 0.17) ; peak = min(peak, 0.108 + 0.004 * sin(mw * 300.0));
        float ridge = 0.022 + 0.02 * vn(az * 6.0, 4.0) + 0.01 * vn(az * 17.0, 2.0);
        if (h < peak && h > -0.02) c = mix(mix(uMid, uFogC, 0.45), mix(uGlowC, vec3(1.0), 0.4), step(0.078 + 0.012 * vn(mw * 60.0, 1.0), h) * 0.75);
        if (h < ridge && h > -0.05) c = mix(uFogC, uMid, 0.3);
        gl_FragColor = vec4(c, 0.0);
      }`,
  });
}

// ---------- vertex-coloured props (trains, the whale, balloons, boxes): colour, glow and ID per vertex; instancing optional ----------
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
      ${GLSL_COMMON}
      varying vec3 vN; varying vec3 vW; varying vec3 vC; varying float vE; varying float vI;
      void main() {
        float band = cel(dot(normalize(vN), uSun));
        vec3 c = light(vC, band);
        c = mix(c, c * 0.55, halftone(gl_FragCoord.xy, band > 0.9 ? 0.0 : band > 0.5 ? 0.18 : 0.4, uDot));
        c = mix(c, vC * (0.8 + 0.35 * uWin), vE);
        c = fogIt(c, length(vW - uCamPos) * (1.0 - vE * 0.5));
        gl_FragColor = vec4(c, (mod(vI, 229.0) + 1.0) / 255.0);
      }`,
  });
}

// ---------- the hero: flat colour, three bands from a camera-relative key light, dots in shadow ----------
export function heroMaterial(color, id, emissive = 0) {
  return new THREE.ShaderMaterial({
    uniforms: { ...shared, uColor: { value: hex(color) }, uId: { value: id / 255 }, uEm: { value: emissive }, uGhost: { value: 0 } },
    vertexShader: /* glsl */ `varying vec3 vN; varying vec3 vV; void main() { vN = normalize(normalMatrix * normal); vec4 mv = modelViewMatrix * vec4(position, 1.0); vV = -mv.xyz; gl_Position = projectionMatrix * mv; }`,
    fragmentShader: /* glsl */ `
      ${GLSL_COMMON}
      uniform vec3 uColor; uniform float uId; uniform float uEm;
      varying vec3 vN; varying vec3 vV;
      void main() {
        vec3 n = normalize(vN);
        vec3 L = normalize(vec3(-0.55, 0.65, 0.5)); // view space: from upper left of the camera
        float band = cel(dot(n, L));
        vec3 c = uColor * (0.5 + 0.6 * band);
        // rim: a hard magenta kicker from the city behind
        float rim = 1.0 - max(dot(n, normalize(vV)), 0.0);
        c = mix(c, vec3(1.0, 0.35, 0.85), step(0.66, rim) * 0.45 * (1.0 - uEm));
        // a thin cream rim on the silhouette keeps the courier readable against dark walls
        c = mix(c, vec3(1.0, 0.96, 0.86), step(0.86, rim) * 0.8 * (1.0 - uEm));
        float cov = band > 0.9 ? 0.0 : band > 0.5 ? 0.2 : 0.45;
        c = mix(c, c * 0.45, halftone(gl_FragCoord.xy, cov, uDot * 0.8) * (1.0 - uEm));
        c = mix(c, uColor * 1.15, uEm);
        gl_FragColor = vec4(c, uId);
      }`,
  });
}

// ghost of the best run: flat translucent cyan, no ID (never inked)
export function ghostMaterial() {
  return new THREE.ShaderMaterial({
    uniforms: { ...shared },
    transparent: true, depthWrite: false,
    blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
    vertexShader: /* glsl */ `varying vec3 vN; void main() { vN = normalize(normalMatrix * normal); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: /* glsl */ `
      ${GLSL_COMMON}
      varying vec3 vN;
      void main() {
        float f = 0.25 + 0.35 * pow(1.0 - abs(normalize(vN).z), 2.0);
        float dots = halftone(gl_FragCoord.xy, 0.6, uDot * 0.7);
        gl_FragColor = vec4(vec3(0.5, 0.95, 1.0), f * (0.35 + 0.65 * dots));
      }`,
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

// ink-coloured flat ID material (rings, cranes, props): flat colour with bands from the moon
export function flatMaterial(color, id, opts = {}) {
  return new THREE.ShaderMaterial({
    uniforms: { ...shared, uColor: { value: hex(color) }, uId: { value: id / 255 }, uGlow: { value: opts.glow || 0 } },
    side: opts.side || THREE.FrontSide,
    vertexShader: /* glsl */ `
      varying vec3 vN; varying vec3 vW; varying float vInst;
      void main() {
        vInst = 0.0;
        #ifdef USE_INSTANCING
        vInst = float(gl_InstanceID);
        #endif
        vec3 p = position;
        #ifdef USE_INSTANCING
        vec4 w = modelMatrix * instanceMatrix * vec4(p, 1.0);
        vN = normalize(mat3(modelMatrix) * mat3(instanceMatrix) * normal);
        #else
        vec4 w = modelMatrix * vec4(p, 1.0);
        vN = normalize(mat3(modelMatrix) * normal);
        #endif
        vW = w.xyz;
        gl_Position = projectionMatrix * viewMatrix * w;
      }`,
    fragmentShader: /* glsl */ `
      ${GLSL_COMMON}
      uniform vec3 uColor; uniform float uId; uniform float uGlow;
      varying vec3 vN; varying vec3 vW; varying float vInst;
      void main() {
        float band = cel(dot(normalize(vN), uSun));
        vec3 c = light(uColor, band);
        float cov = band > 0.9 ? 0.0 : band > 0.5 ? 0.2 : 0.45;
        c = mix(c, c * 0.45, halftone(gl_FragCoord.xy, cov, uDot) * (1.0 - uGlow));
        c = mix(c, uColor * 1.2, uGlow);
        c = fogIt(c, length(vW - uCamPos) * (1.0 - uGlow * 0.7));
        // instances get their own ID so neighbours are inked apart
        gl_FragColor = vec4(c, uId + mod(floor(vInst + 0.5), 13.0) / 255.0);
      }`,
  });
}
