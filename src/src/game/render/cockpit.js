// The view from the seat. One cabin per car, modelled in code and drawn AFTER the world into the same picture with its own
// depth, so nothing outside can poke through it and the near plane can sit at two centimetres. What makes it sit in the
// scene: the real street lamps ahead throw their light through the glass, and the roof's shadow slides back over the dash as
// each one passes. The dials are a small canvas, the mirrors a small render of the road behind, the rain lives on the glass.
// Car space: forward is -z, right is +x, metres. The driver sits on the right.
// This file is what all cabins share: the light, the glass and the rain, the mirrors, the arms, the driver's head. What each car looks like inside is
// in cabins/<car>.js, built from cabins/kit.js.
import * as THREE from 'three';
import { U } from './lib.js';
import { COCKPITS } from './marques.js';
import { BIKE_SEATS } from './bikes/index.js';
import { cabinOf as cabinIn } from './cabins/index.js';
import inside from './cabins/vektor-white.js';
import { race } from './cabins/vektor.js';
import { S, SLOTS as NS, Parts } from './cabins/kit.js';
import { createDials } from './cabins/dials.js';
import { ENAMEL } from './cabins/emblems.js';
import { createWipers, rollOut, marks, motor, UP } from './wipers.js';
import { hide } from '../white.js';

/** a machine that closes over whoever rides it (closed, bikes/vektor-white.js) has a cabin of its own, whatever name it goes by */
const closedOf = { ...inside, steps: inside.build }, raceOf = { ...race, steps: race.build }, cabinOf = (k, seat) => (seat.closed ? closedOf : seat.lit ? raceOf : cabinIn(k, seat));
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const { SOFT, SUEDE, GLOSS, METAL, CARBON, BODY, STITCH, GLOVE, ARMOUR, SLEEVE, LED, KNOB, LINING, RUBBER, HOT, SKIN, SEAT, CARPET, ACCENT, DARK, A, B: B2 } = S;

// eye = the driver's eyes. base/head = bottom and top edge of the windscreen (y, z). sit = how the lens tips down
export const SEATS = {
  wedge: { eye: [0.36, 0.975, 0.355], tip: 0.115, base: [0.735, -0.95], head: [1.1, 0.0], wb: 0.76, wt: 0.6, wheel: [0.36, 0.614, -0.142], tilt: 0.42, rim: 0.174, dy: 0, style: 'gt', cut: -0.95, roof: 1 },
  yoru: { eye: [0.36, 1.085, 0.35], tip: 0.135, base: [0.872, -0.72], head: [1.225, -0.02], wb: 0.73, wt: 0.62, wheel: [0.36, 0.732, -0.13], tilt: 0.36, rim: 0.176, dy: 0.108, style: 'box', cut: -0.7, roof: 1 },
  ...BIKE_SEATS, // the bikes in bikes/. clear = all of the body ahead of the cut is drawn as it is, but for its own bars (userData.bars)
  bike: { ...BIKE_SEATS.bike, eye: [0, 1.36, 0.15], tip: 0.24 }, // FALCE V4: sat up a little, so that the lock on its yoke does not stand in front of the clocks and both hands are seen
  diva: { ...BIKE_SEATS.diva, eye: [0, 1.325, 0.11], tip: 0.325 }, // DIVA 4: its mirrors, clocks and bars lie low, so you look further down on them
  ...COCKPITS, // the four from marques.js measure their own
};
hide(SEATS, BIKE_SEATS.white);
const LIT = 'vektor in light'; Object.defineProperty(SEATS, LIT, { value: { ...BIKE_SEATS.vektor, lit: true } }); // VEKTOR in the race of light: another cabin on the same seat. Whoever wears a coat of that race (light.js, coatOf) sits in it

// ---------------------------------------------------------------- what the inside is made of
const LIGHTS = 5;
function cabinMaterial() {
  return new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    uniforms: {
      uTime: U.uTime, uAmb: U.uAmb, uDay: U.uDay,
      uCol: { value: Array.from({ length: NS }, () => new THREE.Color()) }, uMt: { value: Array.from({ length: NS }, () => new THREE.Vector4(0.04, 0.6, 0, 0)) }, // shine, roughness, surface, glow
      uCarP: { value: new THREE.Vector3() }, uCarR: { value: new THREE.Matrix3() }, uEye: { value: new THREE.Vector3() },
      uL: { value: Array.from({ length: LIGHTS }, () => new THREE.Vector4()) }, uLc: { value: new THREE.Color('#ffd9a8') },
      uSideL: { value: new THREE.Color() }, uSideR: { value: new THREE.Color() }, uRoof: { value: new THREE.Vector4(1, -0.05, 0.62, 1.1) }, // on, front edge z, half width, height
      uDash: { value: new THREE.Vector4(0.36, 0.78, -0.4, 1) }, uDashC: { value: new THREE.Color('#bcd4ff') }, uFlash: { value: 0 }, uThread: { value: new THREE.Color() },
      uMood: { value: new THREE.Color(0, 0, 0) }, uMoodP: { value: new THREE.Vector2(0.7, -0.4) }, // a line of light from door to door: its colour, and where it runs (y, z)
    },
    vertexShader: /* glsl */ `
      attribute float aS; attribute vec3 aX; uniform vec3 uCol[${NS}]; uniform vec4 uMt[${NS}]; uniform vec3 uCarP; uniform mat3 uCarR;
      varying vec3 vN, vP, vC, vX; varying vec4 vM;
      void main(){ int k = int(aS + .5); vC = uCol[k]; vM = uMt[k]; vX = aX;
        vP = (modelMatrix * vec4(position, 1.)).xyz - uCarP; vP = uCarR * vP; mat3 mm = mat3(modelMatrix); vN = uCarR * (mm * (normal / vec3(dot(mm[0], mm[0]), dot(mm[1], mm[1]), dot(mm[2], mm[2])))); // the arms are stretched to fit, and a stretched normal leans the other way
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
    fragmentShader: /* glsl */ `
      uniform vec3 uAmb, uEye, uLc, uSideL, uSideR, uDashC, uThread, uMood; uniform vec2 uMoodP; uniform vec4 uL[${LIGHTS}], uRoof, uDash; uniform float uDay, uTime, uFlash;
      varying vec3 vN, vP, vC, vX; varying vec4 vM;
      float h2(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
      float n2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h2(i), h2(i+vec2(1,0)), f.x), mix(h2(i+vec2(0,1)), h2(i+vec2(1,1)), f.x), f.y); }
      float n3(vec3 p){ return .5 * (n2(p.xy + p.z * 1.7) + n2(p.zy - p.x * 1.3)); }
      // how much of a light gets in: it has to come through the glass, not the roof
      float through(vec3 l){ if (uRoof.x < .5) return 1.; if (l.y < .02) return smoothstep(-.1, .02, l.y) * .5; vec3 h = vP + l * (uRoof.w - vP.y) / l.y;
        float shade = smoothstep(uRoof.y - .12, uRoof.y + .1, h.z) * smoothstep(uRoof.z + .1, uRoof.z - .1, abs(h.x)); return 1. - shade * .985; }
      // the two directions of a pattern on this skin, so that it can tilt the light
      vec3 lean(vec3 n, vec3 px, vec3 py, vec2 a, vec2 b, vec2 k){ vec3 q = cross(py, n), r = cross(n, px), T = q * a.x + r * b.x, W = q * a.y + r * b.y; float m = max(max(dot(T, T), dot(W, W)), 1e-20); return normalize(n + (T * k.x + W * k.y) * inversesqrt(m)); }
      void main(){
        vec3 V = normalize(uEye - vP), n = normalize(vN); if (dot(n, V) < 0.) n = -n;
        if (vM.w > .001) { float f = pow(clamp(dot(n, V), .02, 1.), .5); gl_FragColor = vec4(vC * vM.w * (.5 + .6 * f), 1.); return; }
        vec3 alb = vC, g0 = n; float shine = vM.x, rough = vM.y, dist = length(uEye - vP), near = smoothstep(1.3, .35, dist), kind = vM.z, fuzz = 0., open = 1. - clamp(vX.x, 0., 1.);
        vec3 aw = abs(n); vec2 q = aw.y > max(aw.x, aw.z) ? vP.xz : aw.x > aw.z ? vP.zy : vP.xy; vec3 dx = dFdx(vP), dy = dFdy(vP), ex3 = dFdx(vX), ey3 = dFdy(vX); float px = max(length(dx), length(dy)); // slopes are taken here, before any branch. A flat pattern lies on whichever side the skin faces
        if (kind > .5 && kind < 1.5) { float fine = near * smoothstep(.0016, .0006, px), a = n2(q * 430.), b = n2(q.yx * 390. + 7.7), c = n2(q * 170. + 3.1); n = normalize(n + (vec3(a, b, .5 * (a + c)) - .5) * .24 * fine + (vec3(n3(vP * 26.), n3(vP * 26. + 5.), .5) - .5) * .02); alb *= .88 + .24 * mix(.5, a, fine); }      // grained leather, pulled over something soft
        else if (kind > 1.5 && kind < 2.5) { alb *= .72 + .3 * n3(vP * 520.) * near + .2 * n3(vP * 26.) + .1; fuzz = 1.; }                                                                                       // suede: brushed this way and that
        else if (kind > 2.5 && kind < 3.5) { // carbon: a two by two twill, each tow a small round of its own that catches the light one way
          vec2 u = vec2(q.x + q.y, q.x - q.y) * 235., id = floor(u), f = fract(u) - .5; float over = step(mod(id.x + id.y, 4.), 1.5), k = smoothstep(.0032, .0012, px); vec3 d1 = normalize(aw.y > max(aw.x, aw.z) ? vec3(1, 0, 1) : aw.x > aw.z ? vec3(0, 1, 1) : vec3(1, 1, 0)), d2 = normalize(cross(n, d1)); d1 = cross(d2, n);
          float along = dot(over > .5 ? d2 : d1, V), e = over > .5 ? f.x : f.y; alb *= mix(1., (.5 + 1.2 * smoothstep(.75, .05, along * along)) * (1.15 - 1.8 * e * e), k); } // under a clear coat that stays smooth
        else if (kind > 3.5 && kind < 4.5) { float a = n2(vec2(q.x * 34., q.y * 1500.)), k = smoothstep(.0011, .0004, px); alb *= 1. + .2 * (a - .5) * k; n = normalize(n + vec3(0., a - .5, 0.) * .12 * k); } // brushed metal, the lines run across the car
        else if (kind > 4.5 && kind < 5.5) { vec2 u = vX.yz * 620.; vec2 r = vec2(u.x + u.y, u.x - u.y), f = abs(fract(r) - .5); float k = smoothstep(.0026, .0007, px); n = lean(n, dx, dy, ex3.yz, ey3.yz, vec2((f.x - .25) + (f.y - .25), (f.x - .25) - (f.y - .25)) * 2.6 * k); alb *= mix(.8, .5 + 1.3 * min(f.x, f.y) * 2., k); } // knurled: rows of small diamonds
        else if (kind > 5.5 && kind < 6.5) { vec2 u = q * 210.; u.x += .5 * step(1., mod(u.y, 2.)); vec2 f = fract(u) - .5; float k = smoothstep(.0026, .0009, px); alb *= 1. - .72 * smoothstep(.3, .2, length(f)) * k - .18 * (1. - k); } // leather with holes punched in it
        else if (kind > 6.5) { alb *= .55 + .9 * n3(vP * 330.) * near; fuzz = .6; } // carpet
        if (vX.z > 2.) { // a seam: the fold, and thread lying beside it. vX.y runs along in metres, vX.z = 4 or 8 (two rows, one row) plus -1..1 across
          float two = step(vX.z, 6.), v = vX.z - (two > .5 ? 4. : 8.), at = two > .5 ? abs(abs(v) - .52) : abs(v), wd = (abs(ex3.z) + abs(ey3.z)) * .75, u = vX.y * 165. + v * .35, f = abs(fract(u) - .5), wu = (abs(ex3.y) + abs(ey3.y)) * 165. + wd * .4;
          float fold = two > .5 ? smoothstep(.14 + wd, .0, abs(v)) : 0., t = smoothstep(.2 + wd, .2 - wd, at) * mix(smoothstep(.36 + wu, .36 - wu, f), .7, smoothstep(.35, .9, wu)), pit = smoothstep(.42, .16, at);
          alb = mix(alb * (1. - .72 * fold) * (1. - .35 * pit), uThread * (.75 + .5 * smoothstep(.2, 0., at)), t); shine *= 1. - .7 * max(fold, t); fuzz *= 1. - t; }
        float deep = uRoof.x < .5 ? 1. : smoothstep(.12, .8, vP.y) * (.45 + .55 * smoothstep(.5, -.5, vP.z)) + .06; deep *= open;
        vec3 light = uAmb * (.34 + .5 * max(0., n.y)) * deep + vec3(1., .62, .42) * uDay * .3 * deep, spec = vec3(0.);
        float ex = mix(90., 6., rough), sun = .35 + .65 * open;
        for (int i = 0; i < ${LIGHTS}; i++) { vec3 d = uL[i].xyz - vP; float D = length(d); vec3 l = d / D; float s = through(l) * uL[i].w * 58. / (20. + D * D) * sun; if (s < .003) continue;
          light += uLc * s * max(0., dot(n, l)); vec3 H = normalize(l + V); spec += uLc * s * pow(max(0., dot(n, H)), ex) * (ex + 8.) * .014; }
        // the signs going by, through the side windows and the screen
        float lx = max(0., dot(n, normalize(vec3(-1., .25, -.45)))), rx = max(0., dot(n, normalize(vec3(1., .25, -.45)))), up = max(0., n.y) * .35;
        light += (uSideL * (lx * .9 + up) + uSideR * (rx * .9 + up)) * deep;
        float fr = pow(1. - clamp(dot(n, V), 0., 1.), 4.); spec += (uSideL * (lx + .2) + uSideR * (rx + .2)) * (fr * .9 + .12) * (.3 + .7 * open) + uAmb * fr * .8 * deep;
        light += (uAmb + (uSideL + uSideR) * .5) * fuzz * fr * .3 * deep; // the nap of suede stands up and glows at its edge
        // something polished shows the street through the glass, and the dark cabin everywhere else
        if (rough < .5) { vec3 R = reflect(-V, n); float w = through(normalize(R + vec3(0., .12, 0.))) * smoothstep(-.1, .12, R.y) * open; spec += (mix(uSideL, uSideR, smoothstep(-.6, .6, R.x)) * (.5 + .5 * smoothstep(.75, .1, R.y)) + uAmb * .9) * w * (1. - rough * 1.8) * (.22 + .78 * fr) * 1.3; }
        // the dials light the hands and the back of the rim, the line in the dash washes what lies under it
        vec3 g = uDash.xyz - vP; float gd = dot(g, g); light += uDashC * uDash.w * (.3 + .7 * max(0., dot(n, normalize(g)))) * .017 / (gd + .014) * open;
        vec3 m = vec3(0., uMoodP - vP.yz); float md = dot(m, m); light += uMood * max(0., dot(g0, m) / sqrt(md + 1e-5) * .7 + .3) * .02 / (md + .02) * open;
        light += vec3(.25, .5, 1.) * uFlash * max(0., -n.z + .4) * .25;
        gl_FragColor = vec4(alb * light + spec * shine * (fuzz > .5 ? .3 : 1.), 1.);
      }`,
  });
}
/** paints the slots. A cabin's look(paint, seat) = { slots: { [slot]: [colour, shine, roughness, feel, glow] }, dash: colour of the dials' light, mood: [colour, how much, y, z], thread } */
function dressCabin(m, paint, own, mark) {
  const c = m.uniforms.uCol.value, t = m.uniforms.uMt.value, line = paint.line || '#8ff2ff', dim = (col, k) => new THREE.Color(col).multiplyScalar(k);
  const set = (i, col, a, b, k, g = 0) => { c[i].set(col); t[i].set(a, b, k, g); };
  set(SOFT, '#26272e', 0.3, 0.72, 1); set(SUEDE, '#232329', 0.12, 0.95, 2); set(GLOSS, '#0a0a0d', 0.5, 0.12, 0); set(METAL, '#5d6168', 0.9, 0.34, 0); set(CARBON, '#1d1f24', 0.6, 0.2, 3);
  set(BODY, dim(paint.body, 0.6), 0.5, 0.16, 0); set(STITCH, dim(line, 0.55), 0.1, 0.8, 0); set(GLOVE, '#2c2d34', 0.3, 0.62, 1); set(ARMOUR, dim(line, 0.5), 0.4, 0.4, 0); set(SLEEVE, '#23242c', 0.12, 0.95, 2);
  set(LED, line, 0, 1, 0, 0.62); set(KNOB, '#e8efff', 0, 1, 0, 0.7); set(LINING, '#1b1b20', 0.06, 1, 2); set(RUBBER, '#131316', 0.2, 0.7, 1); set(HOT, '#ff2a30', 0, 1, 0, 0.9);
  set(SKIN, '#2b2b31', 0.3, 0.72, 1); set(SEAT, '#232329', 0.2, 0.8, 1); set(CARPET, '#18181c', 0.05, 1, 7); set(ACCENT, dim(line, 0.4), 0.3, 0.6, 1); set(DARK, '#1c1d21', 0.55, 0.42, 0); set(A, '#26272e', 0.3, 0.6, 0); set(B2, '#26272e', 0.3, 0.6, 0);
  for (const [k, v] of Object.entries({ ...own?.slots, ...mark })) set(+k, ...v);
  if (paint.seat) { const feel = (i) => t[i].z; for (const i of [SEAT, SKIN]) set(i, paint.seat, 0.12, 0.66, feel(i)); } // the leather you picked
  m.uniforms.uThread.value.set(own?.thread || dim(line, 0.55)); m.uniforms.uDashC.value.set(own?.dash || '#c4d8ff'); const q = own?.mood || ['#000', 0, 0.7, -0.4]; m.uniforms.uMood.value.set(q[0]).multiplyScalar(q[1]); m.uniforms.uMoodP.value.set(q[2], q[3]);
}

// ---------------------------------------------------------------- the glass: drops that gather and run back with the wind, and where the wipers have been. The wipers themselves are a drawing of their own (wipers.js)
const DROPS = /* glsl */ `
  float gh(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
  // beads that sit: xy = slope of the water, z = how much of the pixel is water
  vec3 beads(vec2 p, float cell, float since, float seed, float wet){ vec2 g = p / cell, i = floor(g), f = fract(g); float a = gh(i + seed), b = gh(i * 1.7 + seed + 3.1), c = gh(i * 2.3 + seed + 9.7);
    float grow = smoothstep(a * 2.6, a * 2.6 + .5, since) * step(c, wet); vec2 o = vec2(.3 + .4 * a, .3 + .4 * b); vec2 d = f - o; d.y *= .86; d.x += .06 * sin(d.y * 14. + a * 9.); float r = (.1 + .2 * b * b) * grow; float l = length(d); float m = smoothstep(r, r * .72, l) * step(.02, r); return vec3(d / max(r, .02) * m, m); }
  // beads that run: a head with a tail of small ones behind it, wandering a little as it goes
  vec3 runner(vec2 p, vec2 size, float flow, float seed, float dir, float wet, float len){ float col = floor(p.x / size.x), a = gh(vec2(col, seed)), b = gh(vec2(col, seed + 5.)); 
    float y = p.y - flow * (.55 + .7 * a) + b * 7.; float row = floor(y / size.y), f = fract(y / size.y); float e = gh(vec2(col * 3.1 + row, seed + 2.)); if (e > wet) return vec3(0.); if (dir < 0.) f = 1. - f;
    float wob = (sin(p.y * 31. + col * 2.) * .5 + sin(p.y * 67. + col) * .28) * .16; float x = fract(p.x / size.x) - .5 - (e - .5) * .4 - wob;
    vec2 d = vec2(x * size.x, (f - .84) * size.y); float r = size.x * (.13 + .1 * a); d.y *= d.y < 0. ? .55 : 1.; float l = length(d), m = smoothstep(r, r * .7, l); vec2 n = d / r * m; n.y *= dir;
    float tail = smoothstep(.84 - len, .84, f) * step(f, .84); float w = r * (.25 + .5 * tail), tm = smoothstep(w, w * .5, abs(d.x)) * tail; float br = gh(vec2(col, floor(p.y / (r * 1.7)))); tm *= mix(1., step(.42, br), smoothstep(.95, .3, tail)); // the tail breaks into beads
    n += vec2(d.x / max(w, .001), 0.) * tm * (1. - m) * .8; return vec3(n, max(m, tm * .85)); }`;
function glassMaterial({ side = false } = {}) {
  return new THREE.ShaderMaterial({
    side: THREE.DoubleSide, transparent: true, depthWrite: false, premultipliedAlpha: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendEquation: THREE.AddEquation, defines: side ? { SIDE: 1 } : {},
    uniforms: { tWorld: { value: null }, uRes: { value: new THREE.Vector2(1, 1) }, uRain: { value: 0 }, uFlow: { value: 0 }, uDir: { value: -1 }, uWipe: { value: new THREE.Vector4(0, 0, 1, 0) }, uW: { value: [new THREE.Vector4(), new THREE.Vector4()] }, uWk: { value: [new THREE.Vector4(0, 1, 0, 0), new THREE.Vector4(0, 1, 0, 0)] }, uTint: { value: new THREE.Color() }, uGlare: { value: new THREE.Vector4() }, uSq: { value: 1 }, uSmoke: { value: 0 }, uLc: { value: new THREE.Color() }, uStreak: { value: 0 } },
    vertexShader: 'attribute vec2 aG; varying vec2 vG, vUv; void main(){ vG = aG; vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: /* glsl */ `
      uniform sampler2D tWorld; uniform vec2 uRes; uniform float uRain, uFlow, uDir, uStreak, uSq, uSmoke; uniform vec4 uWipe, uW[2], uWk[2], uGlare; uniform vec3 uTint, uLc; varying vec2 vG, vUv;
      ${DROPS}
      // The glass knows where each lip has been (wipers.js: a line that turns about a pivot). uWipe: how far through a turn 0..1, on, seconds a turn takes.
      // uW: pivot, the two ends of the lip as distances from it. uWk: the angles it turns between, how far its line runs past the pivot, there or not.
      // Gives the seconds since the lip was here (9 = never). e: how wet the ridge it leaves is, which way it slopes
      float since(vec4 w, vec4 k, inout vec2 e, inout float R){ vec2 d = vG - w.xy; float r = length(d); if (k.w < .5 || r < w.z - .02 || r > w.w + .02) return 9.;
        float a = atan(d.y, -d.x) - asin(clamp(k.z / r, -1., 1.)), u = (a - k.x) / (k.y - k.x), x = (u - 1.) * (k.y - k.x) * r, out_ = max(r - w.w, w.z - r); if (a < k.x - .4) return 9.;
        float drip = gh(vec2(floor(r * 95.), 4.)), old = fract(uWipe.x - ${UP.toFixed(2)}) * uWipe.z, wob = .0035 * sin(r * 61.) + .0025 * sin(r * 143.); // where it turned round it let go of all it had pushed: a ridge that breaks up and runs
        float m = smoothstep(.0, .003, x) * smoothstep(.013 + wob, .008 + wob, x) * step(out_, 0.) * step(drip, 1.15 - .8 * old); if (m > e.x) e = vec2(m, (x - .006) / .006);
        float over = smoothstep(.0, .002, out_) * smoothstep(.008, .004, out_) * step(0., u) * step(u, 1.) * step(.45, gh(vec2(floor(a * 70.), 8.))); if (over > e.x) e = vec2(over * .9, (out_ - .004) / .004);
        if (out_ > 0. || u < 0. || u > 1.) return 9.; R = r;
        float t = acos(1. - 2. * u) / 3.14159 * ${UP.toFixed(2)}, dn = ${(UP * 2).toFixed(2)} - t, p = uWipe.x; return uWipe.z * (p > dn ? p - dn : p > t ? p - t : p + 1. - dn); }
      void main(){
        vec2 P = vec2(vG.x, vG.y * uSq), fw = fwidth(P); float px = max(fw.x, fw.y); vec3 w = vec3(0.); vec3 add = vec3(0.); float cover = 0.;
        float sn = 9., R = 0.; vec2 ed = vec2(0.);
        #ifndef SIDE
          if (uWipe.y > .5) { sn = since(uW[0], uWk[0], ed, R); float q = since(uW[1], uWk[1], ed, R); sn = min(sn, q); }
        #endif
        if (uRain > .01) { float s = sn * (.75 + .5 * uRain), rich = uRain;
          vec3 a = beads(P, .026, s, 1., .62 * rich), b = beads(P + 3.7, .012, s * 1.3, 7., .8 * rich) , c = runner(P, vec2(.052, .3), uFlow * uSq, 3., uDir, .5 * rich * smoothstep(.1, .7, sn), .45), d = runner(P + vec2(.021, .3), vec2(.034, .22), uFlow * 1.25 * uSq, 11., uDir, .42 * rich * smoothstep(.1, .7, sn), .32);
          b *= smoothstep(.0042, .0016, px); a *= smoothstep(.009, .004, px); w = a; w = mix(w, b, step(w.z, b.z) * (1. - a.z)); w = mix(w, d, d.z); w = mix(w, c, c.z);
          if (sn > fract(uWipe.x - ${UP.toFixed(2)}) * uWipe.z) w = mix(w, vec3(ed.y * .8, -.3, 1.), ed.x * smoothstep(.1, .5, uRain)); // the ridge, till the other blade comes by
          // the last film of water right behind the lip: thin lines that are gone in a moment
          float film = smoothstep(.1, .0, sn); add += (uTint * .5 + uLc * .05) * film * (.35 + .65 * gh(vec2(floor(R * 220.), 1.))) * .14; }
        vec3 col = vec3(0.); float al = 0.;
        if (w.z > .01) { vec2 q = gl_FragCoord.xy / uRes; float bow = dot(w.xy, w.xy); vec2 o = -w.xy * vec2(.045, .075) * (.6 + bow); vec3 t = texture2D(tWorld, clamp(q + o, .002, .998)).rgb; t = min(t, vec3(6.));
          float rim = smoothstep(.55, 1.25, bow); col = t * (1.12 - .72 * rim) + uTint * (.05 + .22 * max(0., w.y)) ; col += uLc * smoothstep(.12, .02, length(w.xy - vec2(-.35, .45))) * .16; al = w.z * .94; }
        // light smeared by a hundred wipes: rings round the pivot that catch the lamp you are driving towards
        vec2 gd = vG - uGlare.xy; float gl = exp(-dot(gd, gd) * 9.) * uGlare.z; float ring = uGlare.w * gh(vec2(floor(length(vG - uW[0].xy) * 420.), 5.)); add += uLc * gl * (.018 + .05 * ring * ring) * (1. + uRain);
        // the lit dash, faint in the bottom of the screen
        add += uTint * .05 * smoothstep(.5, .0, vUv.y) * (1. - .5 * al);
        float edge = smoothstep(.5, .485, abs(vUv.x - .5)) * smoothstep(0., .03, vUv.y) * smoothstep(1., .985, vUv.y); // the painted border of the glass
        float frit = 1. - edge;
        vec3 c = col * al + add; al = max(al, frit * .92); c = mix(c, vec3(.004), frit * .92);
        if (uSmoke > 0.) { // a motorcycle's screen: smoked towards its foot, and a second bubble whose shoulder catches the light
          float k = uSmoke * (.3 + .7 * smoothstep(.85, .1, vUv.y)); c = c * (1. - k) + vec3(.006, .007, .01) * k; al = 1. - (1. - al) * (1. - k);
          float a = abs(vUv.x - .5) * 2., g = pow(a / .56, 4.) + pow(max(0., (.8 - vUv.y) / .52), 4.), d = abs(g - 1.) / max(fwidth(g), 1e-4), inn = smoothstep(1.25, .75, g); vec3 sky = uTint * .55 + uLc * .07;
          c += sky * (smoothstep(1.8, .2, d) * .42 + inn * smoothstep(.55, 1., vUv.y) * .1 + (1. - inn) * smoothstep(.6, 1., a) * .1) * smoothstep(.2, .6, vUv.y); }
        gl_FragColor = vec4(c, al);
      }`,
  });
}

// ---------------------------------------------------------------- everything together
// The street behind, drawn from nothing but the distance driven: what the mirrors show at the quality step that takes no second picture of
// the city. The road closing to a point, lamps and lit walls running away into it, a pair of headlights a long way back.
// uWay = metres driven, half the road, in a tunnel, how lit the walls are
const BEHIND = /* glsl */ `
  vec3 behind(vec2 u){
    vec3 r = vec3((u.x - .5) * 1.48, (u.y - .5) * .352 - .045, 1.), c = mix(uFogTop * .7, uFog * .4, smoothstep(.0, .16, r.y)); float w = uWay.y + 1.5, ax = abs(r.x), tw = w / max(ax, .012), tr = r.y < 0. ? 1.15 / -r.y : 1e4, far;
    if (tr < tw) { far = exp(-tr * .02); float x = r.x * tr, s = tr - uWay.x; // the road, its dashes and the light under the lamps
      c = mix(uFog * .5, uLampC * (.035 + .05 * exp(-(mod(s, 38.) / 38. - .5) * (mod(s, 38.) / 38. - .5) * 26.)), far); float e = clamp(tr * .02, .06, 1.); c += uLampC * .16 * far * (smoothstep(.12 + e, .0, abs(abs(x) - uWay.y + .4)) + smoothstep(.1 + e, 0., abs(abs(x) - uWay.y * .33)) * step(4., mod(s, 12.))); }
    else { float y = 1.15 + r.y * tw, z = tw - uWay.x; far = exp(-tw * .012); float top = uWay.z > .5 ? 99. : 9. + 22. * h(vec2(floor(z / 14.), r.x > 0. ? 3. : 9.)); if (y < top) {
      vec2 q = vec2(z / 3.2, y / 3.1), id = floor(q), f = abs(fract(q) - .5); float near = smoothstep(150., 40., tw), lit = step(.64, h(id + (r.x > 0. ? 7. : 31.))) * smoothstep(.36, .3, f.x) * smoothstep(.3, .24, f.y);
      vec3 col = mix(vec3(1., .72, .42), vec3(.75, .88, 1.), step(.62, h(id * 1.9 + 2.))); float shop = smoothstep(4.2, 3.4, y) * step(.4, y) * (.35 + .65 * h(vec2(floor(z / 7.), 5.)));
      if (uWay.z > .5) c = uLampC * (.05 + .5 * smoothstep(.5, .2, abs(y - 4.4)) * step(4.5, mod(z, 9.))) * far; else c = mix(c, uFog * .4 + col * (mix(.2, lit, near) * .5 + shop * .42 * (.45 + .55 * step(.14, fract(z / 1.7)) * step(.09, fract(y / 1.3 + .2)))) * uWay.w, far); } }
    for (int i = 0; i < 6; i++) { float z = float(i) * 19. + 6. + mod(uWay.x, 19.), sd = mod(float(i) + floor(uWay.x / 19.), 2.) < .5 ? -1. : 1.; vec2 p = (r.xy - vec2(sd * (uWay.y - 1.), uWay.z > .5 ? 4. : 6.4) / z) * z; c += uLampC * exp(-dot(p, p) * 6.) * 2.2 * exp(-z * .012); }
    for (int i = -1; i < 2; i += 2) { vec2 p = (r.xy - vec2(1.7 + float(i) * .7, -.45) / 62.) * 62.; c += vec3(1., .95, .85) * (exp(-dot(p, p) * 7.) * 2.4 + exp(-dot(p, p) * .5) * .16); }
    return c * .85;
  }`;
export function createCockpit(renderer) {
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(60, 1.7, 0.02, 14), root = new THREE.Group(); scene.add(root); root.matrixAutoUpdate = false; scene.matrixWorldAutoUpdate = true;
  const mat = cabinMaterial(), M = mat.uniforms, dials = createDials(), rear = { rt: null, cam: new THREE.PerspectiveCamera(20, 4.2, 0.2, 700), k: 0, n: 0, get on() { return D.lit ? 0 : this.k; } /* no mirrors in the race of light, so no picture for them either */ };
  const dialM = new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { map: { value: dials.tex }, uK: { value: 1.05 } }, vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'uniform sampler2D map; uniform float uK; varying vec2 vUv; void main(){ vec3 c = texture2D(map, vUv).rgb; gl_FragColor = vec4(c * uK + c * c * .35 + .0025, 1.); }' });
  const beamM = dialM.clone(); beamM.uniforms.map = dialM.uniforms.map; beamM.fragmentShader = dialM.fragmentShader.replace('+ .0025', ''); beamM.transparent = true; beamM.depthWrite = false; beamM.blending = THREE.AdditiveBlending; // the same picture as light in the air: its black is nothing
  const mirM = new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { map: { value: null }, uOn: { value: 0 }, uWay: { value: new THREE.Vector4() }, uLampC: { value: new THREE.Color() }, uFog: U.uFog, uFogTop: U.uFogTop }, vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: `uniform sampler2D map; uniform float uOn; uniform vec4 uWay; uniform vec3 uFog, uFogTop, uLampC; varying vec2 vUv;
    float h(vec2 p){ p = fract(p * vec2(.1031, .1130)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); } ${BEHIND}
    void main(){ vec3 c = uOn > .5 ? texture2D(map, vec2(1. - vUv.x, vUv.y)).rgb * .92 + vec3(.004, .005, .008) : behind(vec2(1. - vUv.x, vUv.y)); if (!(c.r + c.g + c.b < 1e3)) c = vec3(0.); gl_FragColor = vec4(c, 1.); }` });
  const gM = glassMaterial(), gS = glassMaterial({ side: true });
  const armG = (() => { const a = new Parts(); a.tube([[0, 0, 0, 0.78, 0.78], [0, 0, 0.15, 0.98, 0.98], [0, 0, 0.5, 1.12, 1.1], [0, 0, 1, 1.5, 1.45]], SLEEVE, 10, 14); return a.build(); })();
  const charmG = (() => { const a = new Parts(); a.tube([[0, 0, 0, 0.0012, 0.0012], [0, -0.055, 0, 0.0012, 0.0012]], STITCH, 2, 5); a.box(0, -0.078, 0, 0.026, 0.044, 0.007, BODY); a.box(0, -0.066, 0.0005, 0.027, 0.004, 0.0075, STITCH); a.box(0, -0.084, 0.0042, 0.012, 0.02, 0.001, LINING); a.tube([[0, -0.1, 0, 0.002, 0.002], [0, -0.13, 0, 0.005, 0.005]], STITCH, 3, 7); return a.build(); })();
  const mesh = (g, m, p = root) => { const o = new THREE.Mesh(g, m); o.frustumCulled = false; p.add(o); return o; };
  let cab = null, own = null, D = SEATS.wedge, kind = '', paint = null, dressed = ''; const made = {}, wheel = new THREE.Group(), arms = [0, 1].map(() => mesh(armG, mat)), charm = mesh(charmG, mat); root.add(wheel);
  const shell = mesh(armG, mat), wheelM = mesh(armG, mat, wheel), scr = mesh(armG, dialM), mir = mesh(armG, mirM), glass = mesh(armG, gM), glassS = mesh(armG, gS), bonnet = mesh(armG, mat), blades = mesh(armG, mat), worksM = mesh(armG, mat); glass.renderOrder = 5; glassS.renderOrder = 4; bonnet.renderOrder = blades.renderOrder = -5; blades.visible = false; const own_ = motor();
  glass.onAfterRender = (r, s, cam) => { if (blades.visible) r.renderBufferDirect(cam, s, blades.geometry, blades.material, blades, null); }; // and once more over the glass, or the drops between you and an arm break it into bits. The same shader, eight hundred triangles
  /** in steps, for whoever has time (ready), or at once */
  let begun = null; // { k, G, g }: a cabin half built. Whoever wants another one, or the same in another body, begins again
  function build(k, G, ms = Infinity) {
    if (made[k]) return made[k]; if (begun?.k !== k || begun.G !== G) begun = { k, G, g: steps(k, G) };
    for (const t = performance.now(); ;) { const s = begun.g.next(); if (s.done) { begun = null; return s.value; } if (performance.now() - t >= ms) return null; }
  }
  function* steps(k, G) {
    const seat = SEATS[k], c = yield* cabinOf(k, seat).steps(seat, k); yield;
    // the bonnet is the car's own: every triangle ahead of the screen
    const P = G.attributes.position, I = G.index.array, keep = [], [b0, b1] = (seat.clear && G.userData.bars) || [0, 0]; for (let i = 0; i < I.length; i += 3) { let ok = true; for (let j = 0; j < 3; j++) { const q = I[i + j], x = Math.abs(P.getX(q)), y = P.getY(q), z = P.getZ(q); if (z > seat.cut || (q >= b0 && q < b1) || (seat.shy && ((z > -1.27 && y > 0.73 && x < 0.725 && [2, 3, 7].includes(G.attributes.aS.getX(q))) || (z > -1.0 && x < 0.74))) /* its wipers and the dark trough they lie in belong to the screen, and behind the bonnet only the tops of its wings are in sight */ || (z > seat.dark && x > 0.13 && G.attributes.aS.getX(q) >= 14) /* lights so close under you that you would only see them on edge */ || (seat.bike && !seat.clear && ((x > 0.2 && y > 0.8 && z > -0.62) || (seat.bike && G.attributes.aS.getX(q) === 3 && z < -0.25 && y > 0.8)))) { ok = false; break; } } if (ok) keep.push(I[i], I[i + 1], I[i + 2]); }
    const b = new THREE.BufferGeometry(); for (const n of ['position', 'normal', 'aS']) b.setAttribute(n, G.attributes[n]); if (seat.closed || seat.lit) { const s = b.attributes.aS.clone(); for (let i = 0; i < s.count; i++) { const k = Math.floor(s.getX(i)); s.setX(i, k < 1 ? BODY : k === 14 ? LED : DARK); } b.setAttribute('aS', s); /* seen from inside its nose is lit like the hands beside it: the paint is made for the eye outside and burns out white this close under a lamp */ } if (seat.shy) { const s = b.attributes.aS.clone(); for (let i = 0; i < s.count; i++) if (s.getX(i) === 5 || s.getX(i) === 8) s.setX(i, 9); b.setAttribute('aS', s); /* its lamps lie so far up the wings that you would look into them: from the seat they are glass and no more */
      // the light on the wings is smoothed for the eye outside (marques/aliseo.js, calm); on their crests, seen from here, no point may look away from you, or the edge against the road breaks into dashes
      const N = b.attributes.normal.clone(), [ex, ey, ez] = seat.eye; for (const i of new Set(keep)) { let x = ex - P.getX(i), y = ey - P.getY(i), z = ez - P.getZ(i); const l = Math.hypot(x, y, z); x /= l; y /= l; z /= l; const d = 0.05 - (N.getX(i) * x + N.getY(i) * y + N.getZ(i) * z); if (d > 0 && d < 0.4) { const p = N.getX(i) + x * d, q = N.getY(i) + y * d, r = N.getZ(i) + z * d, k = Math.hypot(p, q, r); N.setXYZ(i, p / k, q / k, r / k); } } b.setAttribute('normal', N); } b.setIndex(keep); c.bonnet = b; if (!seat.bike) { c.sheet = rollOut(c.glass[0]); c.blades = createWipers(k, c.sheet); c.marks = marks(k); } return (made[k] = c);
  }
  /** the shade in the corners (kit.js, bake): worked out a few milliseconds at a time while the page has nothing better to do */
  let resting = false; const spare = globalThis.requestIdleCallback || ((f) => setTimeout(f, 30));
  function shade() { if (resting || !cab) return; const g = [cab.shell, cab.wheel, cab.works?.geometry].find((q) => q?.userData.bake); if (!g) return; resting = true; spare(() => { resting = false; const t = performance.now(), b = g.userData.bake; if (b) while (performance.now() - t < 5) if (b.next().done) break; shade(); }, { timeout: 60 }); }
  const head = { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, look: 0, roll: 0 }, v = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3(), q = new THREE.Quaternion(), q2 = new THREE.Quaternion(), e = new THREE.Euler(0, 0, 0, 'YXZ'), m4 = new THREE.Matrix4(), inv = new THREE.Matrix4(), Z = new THREE.Vector3(0, 0, 1), data = { nos: 0, tyre: 0.5, load: 0, gear: 1, speed: 0, rpm: 0, unit: 'km/h', shift: 0, nosOn: false, t: 0, line: '#fff', track: '', levels: null };
  const sway = { a: 0, v: 0, b: 0, w: 0 }; let flow = 0, wet = 0, frame = 0, turn = 0, flash = 0;

  return {
    scene, camera, root, rear, SEATS,
    /** which seat, whose paint */
    fit(me, k, p) { if (k === 'vektor' && p.rider) k = LIT; D = SEATS[k] || SEATS.wedge; if (kind !== k) { kind = k; own = cabinOf(k, D); cab = build(k, me.whole); shell.geometry = cab.shell; arms.forEach((o, i) => { o.geometry = cab.sleeves?.[i] || cab.sleeve || armG; }); wheelM.geometry = cab.wheel; scr.geometry = cab.screens; scr.material = cab.beam ? beamM : dialM; charm.scale.set(1, 1, 1); mir.geometry = cab.mirrors; bonnet.geometry = cab.bonnet; if ((worksM.visible = !!cab.works)) worksM.geometry = cab.works.geometry; arms[1].visible = !cab.works; shade(); glass.geometry = cab.glass[0]; glassS.visible = !!cab.glass[1]; if (cab.glass[1]) glassS.geometry = cab.glass[1]; charm.visible = !!cab.charm; charm.geometry = cab.loose || charmG; gM.uniforms.uSq.value = D.sq ?? (k === 'wedge' ? 0.42 : k === 'yoru' ? 0.6 : 0.8); gM.uniforms.uSmoke.value = cab.smoke || 0; blades.visible = !!cab.blades; if (cab.blades) blades.geometry = cab.blades.geometry; { const q = cab.marks || [0, 1].map(() => [new THREE.Vector4(), new THREE.Vector4(0, 1, 0, 0)]); gM.uniforms.uW.value = q.map((p) => p[0]); gM.uniforms.uWk.value = q.map((p) => p[1]); } gM.uniforms.uGlare.value.w = cab.clear || cab.smoke ? 0 : 1; M.uRoof.value.set(D.roof, D.head[1] - 0.02, D.wt, D.head[0]); M.uDash.value.set(...cab.dash, 1); }
      if (cab.lid != null) { shell.geometry.setDrawRange(0, me.closed ? Infinity : cab.lid); glassS.visible = me.closed; M.uRoof.value.x = me.closed ? 1 : 0; } // an open car: sky above and the windows down, until the roof is on
      { const a = bonnet.geometry?.attributes, m = me.metal.attributes; if (a?.position && a.position !== m.position) for (const k of ['position', 'normal']) bonnet.geometry.setAttribute(k, m[k]); } // what a crash did to it is seen from the seat too
      blades.material = me.mat; bonnet.material = D.closed || D.lit ? mat : me.mat; paint = p; const look = k + p.body + p.line + (p.seat || ''); if (dressed !== look) { dressed = look; dressCabin(mat, p, own.look(p, D), ENAMEL[k]); } },
    /** the lens in the driver's head: writes the world camera. look = where the road goes, in radians */
    look(cam, me, B, look, dt, { full = true, shake = 0, buzz = 0, first = false, t = 0 } = {}) {
      const k = first ? 1 : 1 - Math.exp(-dt * 5), lat = clamp(B.lat / 12, -1.3, 1.3), lon = clamp(B.long / 13, -1.2, 0.8), bike = !!D.bike; if (bike) look = 0.17 * Math.tanh(look / 0.17); // a rider looks through the bend with the eyes: both hands and the display stay in the picture
      const tx = full ? -lat * (bike ? 0.02 : 0.05) : 0, tz = full ? (lon < 0 ? lon * 0.075 : lon * 0.05) : 0, ty = full ? (lon < 0 ? lon * 0.018 : 0) - Math.abs(lat) * 0.008 + B.heave * 0.6 : 0;
      if (first) { head.x = tx; head.y = ty; head.z = tz; head.vx = head.vy = head.vz = 0; head.look = look; head.roll = 0; } else for (let n = 0, h = Math.min(dt, 0.05) / 2; n < 2; n++) { head.vx += (95 * (tx - head.x) - 13 * head.vx) * h; head.vy += (140 * (ty - head.y) - 15 * head.vy) * h; head.vz += (95 * (tz - head.z) - 13 * head.vz) * h; head.x += head.vx * h; head.y += head.vy * h; head.z += head.vz * h; }
      head.look += (look - head.look) * k; head.roll += ((full ? lat * 0.03 : 0) - head.roll) * k;
      const jx = (Math.sin(t * 61) + Math.sin(t * 37.3)) * (shake * 0.02 + buzz * 0.12), jy = (Math.sin(t * 53.7) + Math.sin(t * 83)) * (shake * 0.024 + buzz * 0.12);
      me.root.updateMatrixWorld(); v.set(D.eye[0] + head.x + jx, D.eye[1] + head.y + jy, D.eye[2] + head.z).applyMatrix4(me.body.matrixWorld); cam.position.copy(v);
      me.root.getWorldQuaternion(q); me.body.getWorldQuaternion(q2); q.slerp(q2, 0.45); q.multiply(q2.setFromEuler(e.set(-D.tip - (lon < 0 ? lon * 0.03 : lon * 0.012), -head.look, (bike ? (me.leanNow || 0) * 0.5 : 0) - head.roll, 'YXZ'))); cam.quaternion.copy(q);
    },
    /** the arm (or the leg) of that side is busy with somebody: it is drawn out there, in the world, so the sleeve, the glove on the bar or the knee at the tank go away meanwhile. 0 = both are back */
    hand(side = 0, leg = false) {
      if (!cab?.wrists?.[0]?.glove) return; const key = side ? (leg ? 'k' : 'h') + side : ''; if (cab.gone !== key) { for (const [g, r, was] of cab.away || []) { g.index.array.set(was, r[0]); g.index.needsUpdate = true; } cab.away = []; cab.gone = key; if (side) { const g = leg ? cab.shell : cab.wheel, r = leg ? cab.knees?.[side] : cab.wrists[side > 0 ? 0 : 1].glove; if (r) { const I = g.index.array; cab.away.push([g, r, I.slice(...r)]); I.fill(I[r[0]], ...r); g.index.needsUpdate = true; } } }
      for (let i = 0; i < 2; i++) arms[i].visible = !(side && !leg && i === (side > 0 ? 0 : 1)); },
    /** every frame while you sit in it. info: { B, S, steer, dt, unit, rain, tunnel, lamps: [[x,y,z,k]] world, lampC, neon 0..1, s, radio } */
    update(me, cam, info) {
      const { B, S, dt } = info, bike = !!D.bike; frame++; root.matrix.copy(me.body.matrixWorld); root.matrixWorldNeedsUpdate = true; inv.copy(me.body.matrixWorld).invert();
      M.uCarP.value.setFromMatrixPosition(me.body.matrixWorld); M.uCarR.value.setFromMatrix4(inv); M.uEye.value.copy(cam.position).applyMatrix4(inv);
      // hands and wheel
      const want = clamp(info.steer, -1, 1) * (bike ? 0.16 : 0.6); turn += (want - turn) * (dt ? 1 - Math.exp(-dt * 16) : 1);
      if (bike) { wheel.position.set(...cab.pivot); wheel.rotation.set(cab.rake ?? -0.42, 0, 0); wheel.rotateY(-turn); } else { wheel.position.set(...D.wheel); wheel.rotation.set(-D.tilt, 0, 0); wheel.rotateZ(-turn); }
      wheel.updateMatrix(); for (let i = 0; i < 2; i++) { a.copy(cab.wrists[i]).applyMatrix4(wheel.matrix); b.copy(cab.elbows[i]); if (!bike) { b.x += clamp(a.x - b.x, -0.25, 0.25) * 0.35; b.y += (a.y - cab.elbows[i].y) * 0.3; } b.sub(a); const l = b.length(); arms[i].position.copy(a); arms[i].quaternion.setFromUnitVectors(Z, b.divideScalar(l)); arms[i].scale.set(cab.arm, cab.arm, l); }
      if (cab.works) cab.works.step(wheel.matrix, { gear: B.V < -0.3 ? 'R' : B.gear, hand: S.hand, eager: B.gear < 6 && B.throttle > 0.5 && B.rpm > 0.93 && !B.drift && Math.abs(info.steer) < 0.5 }, dt); // a hand on the levers, and on them already when the revs run out
      if (cab.move) cab.move(charm, B, dt, cam, root, me.leanNow || 0); else if (cab.charm) { const h = Math.min(dt, 0.05); for (let n = 0; n < 2; n++) { sway.v += (-60 * sway.a - 1.6 * sway.v + B.lat * 3) * h * 0.5; sway.a += sway.v * h * 0.5; sway.w += (-60 * sway.b - 1.6 * sway.w - B.long * 2.6) * h * 0.5; sway.b += sway.w * h * 0.5; } charm.position.set(...cab.charm); charm.rotation.set(clamp(sway.b, -1, 1), 0.35, clamp(-sway.a, -1.1, 1.1)); }
      // light: the lamps ahead in car space, and the signs on either side
      const L = M.uL.value; for (let i = 0; i < LIGHTS; i++) { const p = info.lamps[i]; if (!p) { L[i].set(0, 50, 0, 0); continue; } v.set(p[0], p[1], p[2]).applyMatrix4(inv); L[i].set(v.x, v.y, v.z, p[3]); } M.uLc.value.copy(info.lampC);
      if (!rear.on) { mirM.uniforms.uWay.value.set(info.s % 7980, info.half || 7, info.tunnel ? 1 : 0, clamp(info.neon, 0.2, 1.2)); mirM.uniforms.uLampC.value.copy(info.lampC); }
      M.uSideL.value.copy(info.neonL); M.uSideR.value.copy(info.neonR); if (D.lit) for (const q of [M.uSideL.value, M.uSideR.value, M.uLc.value]) { const l = 0.3 * q.r + 0.5 * q.g + 0.2 * q.b, w = clamp((q.r - q.b) / Math.max(q.r, q.g, q.b, 1e-4) / 0.3, 0, 1); q.r += (l * 0.86 - q.r) * w; q.g += (l * 0.97 - q.g) * w; q.b += (l * 1.14 - q.b) * w; } // his machine is black: under a red light black would be brown (satin.js does the same outside)
      flash += ((B.boosting || B.nosOn ? 1 : 0) - flash) * (1 - Math.exp(-dt * 8)); M.uFlash.value = flash;
      // rain on the glass
      wet += ((info.rain && !info.tunnel ? 1 : 0) - wet) * (1 - Math.exp(-dt * (info.tunnel ? 0.7 : 1.6))); const V = Math.abs(B.V), wind = clamp((V - 9) / 26, -0.35, 1.5); flow += wind * dt * 0.55; if (flow > 400) flow -= 400;
      const T = info.wipers || own_.step(dt, info.rain && !info.tunnel ? 1 : 0, V); if (cab.blades) cab.blades.set(T.swing); // one motor turns the pair outside and this one (world.js)
      for (const g of [gM.uniforms, gS.uniforms]) { g.uRain.value = wet; g.uDir.value = wind < 0 ? -1 : 1; g.uTint.value.copy(M.uSideL.value).add(M.uSideR.value).multiplyScalar(0.5).add(U.uAmb.value); g.uLc.value.copy(info.lampC); } gM.uniforms.uFlow.value = flow; gS.uniforms.uFlow.value = flow * 1.4; gM.uniforms.uWipe.value.set(T.at, T.on && !bike ? 1 : 0, T.beat, 0);
      { const p = L[0], ey = M.uEye.value, G = gM.uniforms.uGlare.value; v.set(p.x - ey.x, p.y - ey.y, p.z - ey.z); const nz = D.head[0] - D.base[0], ny = -(D.head[1] - D.base[1]), dn = v.y * -ny + v.z * nz * -1; void dn; const den = v.y * (D.head[1] - D.base[1]) - v.z * (D.head[0] - D.base[0]), num = (D.base[0] - ey.y) * (D.head[1] - D.base[1]) - (D.base[1] - ey.z) * (D.head[0] - D.base[0]), t = Math.abs(den) > 1e-4 ? num / den : -1; if (t > 0 && p.w > 0) { const y = ey.y + v.y * t; G.set(ey.x + v.x * t, ((y - D.base[0]) / (D.head[0] - D.base[0])) * cab.slope, 1.4 * p.w * clamp(1 - Math.abs(v.z) / 70, 0, 1), G.w); } else G.z *= 0.9; }
      // dials, thirty times a second at most
      if (frame % (info.lite ? 3 : 2) === 0 || dt === 0 || frame < 3) { const d = data; d.rpm = clamp(B.rpm, 0, 1.02); d.gear = B.V < -0.3 ? 'R' : B.gear; if (cab.works) d.gear = cab.works.state.shown(d.gear); d.speed = Math.round(Math.abs(B.V) * (info.unit === 'mph' ? 2.23694 : 3.6)); d.unit = info.unit === 'mph' ? 'mph' : 'km/h'; d.nos = B.nos ?? S.boost ?? 0; d.nosOn = !!(B.nosOn ?? B.boosting); d.shift = B.shiftWin ?? 0; d.tyre = B.tyre ?? 0.55; d.load += (clamp(B.throttle * (0.35 + 0.65 * B.rpm), 0, 1) - d.load) * 0.3; d.t = U.uTime.value; d.line = paint.line || '#fff'; d.track = info.radio?.name || ''; d.radio = info.radio?.state || 'off'; d.levels = info.radio?.levels || null; d.lat = B.lat || 0; d.lean = me.leanNow || 0; d.long = B.long || 0; d.throttle = B.throttle || 0; d.brake = B.brake || 0; dials.draw((ui, q) => own.face(ui, q, D), d); }
      camera.position.copy(cam.position); camera.quaternion.copy(cam.quaternion);
    },
    /** same lens as the world camera, but it may look at things two centimetres away */
    sync(cam) { camera.fov = cam.fov; camera.aspect = cam.aspect; camera.updateProjectionMatrix(); camera.updateMatrixWorld(); },
    sizeRear(k) { rear.k = k; mirM.uniforms.uOn.value = k ? 1 : 0; if (!k) { rear.rt?.dispose(); rear.rt = null; return; } const w = k > 0.4 ? 768 : 480, h = Math.round(w / 4.2); if (!rear.rt) rear.rt = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, samples: k > 0.4 ? 4 : 0 }); else rear.rt.setSize(w, h); mirM.uniforms.map.value = rear.rt.texture; },
    /** aims the lens that looks back */
    aimRear(me) { const c = rear.cam; v.set(0, D.bike ? 1.3 : D.eye[1] + 0.1, 0.9).applyMatrix4(me.root.matrixWorld); c.position.copy(v); me.root.getWorldQuaternion(q); c.quaternion.copy(q).multiply(q2.setFromEuler(e.set(-0.045, Math.PI, 0))); if (D.bike) c.quaternion.multiply(q2.setFromEuler(e.set(0, 0, -(me.leanNow || 0) * 0.6))); c.updateMatrixWorld(); return c; },
    draw(target, world) { const u = [gM.uniforms, gS.uniforms]; for (const g of u) { g.tWorld.value = world.texture; g.uRes.value.set(world.width, world.height); } renderer.setRenderTarget(target); renderer.clearDepth(); renderer.render(scene, camera); },
    /** builds a cabin before anybody asks for it, so many milliseconds at a time. True when it is there */
    ready: (me, k, ms) => !!build(k, me.whole, ms),
    precompile(me, k, p) { this.fit(me, k, p); return renderer.compile(scene, camera); },
    dispose() { for (const c of Object.values(made)) { c.shell.dispose(); c.wheel.dispose(); c.screens.dispose(); c.mirrors.dispose(); c.bonnet.dispose(); c.glass.forEach((g) => g.dispose()); c.blades?.geometry.dispose(); c.loose?.dispose(); c.works?.geometry.dispose(); } armG.dispose(); charmG.dispose(); mat.dispose(); dialM.dispose(); beamM.dispose(); mirM.dispose(); gM.dispose(); gS.dispose(); dials.dispose(); rear.rt?.dispose(); },
  };
}
