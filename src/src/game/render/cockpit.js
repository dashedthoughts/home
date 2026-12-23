// The view from the seat. One cabin per car, modelled in code and drawn AFTER the world into the same picture with its own
// depth, so nothing outside can poke through it and the near plane can sit at two centimetres. What makes it sit in the
// scene: the real street lamps ahead throw their light through the glass, and the roof's shadow slides back over the dash as
// each one passes. The dials are a small canvas, the mirrors a small render of the road behind, the rain lives on the glass.
// Car space: forward is -z, right is +x, metres. The driver sits on the right.
import * as THREE from 'three';
import { FullScreenQuad, Pass } from 'three/examples/jsm/postprocessing/Pass.js';
import { U } from './lib.js';
import { Mesh, curve, lin } from './vehicles.js';
import { COCKPITS } from './marques.js';

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), ss = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const SOFT = 0, SUEDE = 1, GLOSS = 2, METAL = 3, CARBON = 4, BODY = 5, STITCH = 6, GLOVE = 7, ARMOUR = 8, SLEEVE = 9, LED = 10, KNOB = 11, LINING = 12, RUBBER = 13, HOT = 14, NS = 15;

// eye = the driver's eyes. base/head = bottom and top edge of the windscreen (y, z). sit = how the lens tips down
export const SEATS = {
  wedge: { eye: [0.36, 0.975, 0.33], tip: 0.115, base: [0.735, -0.95], head: [1.092, 0.0], wb: 0.76, wt: 0.6, wheel: [0.36, 0.632, -0.14], tilt: 0.42, rim: 0.176, dy: 0, style: 'gt', cut: -0.93, roof: 1 },
  yoru: { eye: [0.36, 1.085, 0.35], tip: 0.12, base: [0.872, -0.72], head: [1.225, -0.02], wb: 0.73, wt: 0.62, wheel: [0.36, 0.735, -0.13], tilt: 0.38, rim: 0.186, dy: 0.108, style: 'box', cut: -0.7, roof: 1 },
  bike: { eye: [0, 1.37, 0.2], tip: 0.2, base: [0.985, -0.8], head: [1.185, -0.44], wb: 0.13, wt: 0.15, style: 'bike', cut: 0.3, roof: 0, bike: true },
  ...COCKPITS, // the four from marques.js measure their own
};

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
      uDash: { value: new THREE.Vector4(0.36, 0.78, -0.4, 1) }, uDashC: { value: new THREE.Color('#bcd4ff') }, uFlash: { value: 0 },
    },
    vertexShader: /* glsl */ `
      attribute float aS; uniform vec3 uCol[${NS}]; uniform vec4 uMt[${NS}]; uniform vec3 uCarP; uniform mat3 uCarR;
      varying vec3 vN, vP, vC; varying vec4 vM;
      void main(){ int k = int(aS + .5); vC = uCol[k]; vM = uMt[k];
        vP = (modelMatrix * vec4(position, 1.)).xyz - uCarP; vP = uCarR * vP; vN = uCarR * (mat3(modelMatrix) * normal);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
    fragmentShader: /* glsl */ `
      uniform vec3 uAmb, uEye, uLc, uSideL, uSideR, uDashC; uniform vec4 uL[${LIGHTS}], uRoof, uDash; uniform float uDay, uTime, uFlash;
      varying vec3 vN, vP, vC; varying vec4 vM;
      float h2(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
      float n3(vec3 p){ vec2 a = p.xy + p.z * 1.7, b = p.zy - p.x * 1.3; vec2 i = floor(a), f = fract(a); f = f*f*(3.-2.*f); float u = mix(mix(h2(i), h2(i+vec2(1,0)), f.x), mix(h2(i+vec2(0,1)), h2(i+vec2(1,1)), f.x), f.y);
        i = floor(b); f = fract(b); f = f*f*(3.-2.*f); return .5 * (u + mix(mix(h2(i), h2(i+vec2(1,0)), f.x), mix(h2(i+vec2(0,1)), h2(i+vec2(1,1)), f.x), f.y)); }
      // how much of a light gets in: it has to come through the glass, not the roof
      float through(vec3 l){ if (uRoof.x < .5) return 1.; if (l.y < .02) return smoothstep(-.1, .02, l.y) * .5; vec3 h = vP + l * (uRoof.w - vP.y) / l.y;
        float shade = smoothstep(uRoof.y - .12, uRoof.y + .1, h.z) * smoothstep(uRoof.z + .1, uRoof.z - .1, abs(h.x)); return 1. - shade * .985; }
      void main(){
        vec3 V = normalize(uEye - vP), n = normalize(vN); if (dot(n, V) < 0.) n = -n;
        if (vM.w > .001) { float f = pow(clamp(dot(n, V), .02, 1.), .5); gl_FragColor = vec4(vC * vM.w * (.5 + .6 * f), 1.); return; }
        vec3 alb = vC; float shine = vM.x, rough = vM.y, dist = length(uEye - vP), near = smoothstep(1.3, .35, dist);
        if (vM.z > .5 && vM.z < 1.5) { float a = n3(vP * 420.), b = n3(vP * 420. + 7.7), c = n3(vP * 160.); n = normalize(n + (vec3(a, b, c) - .5) * .28 * near); alb *= .86 + .28 * a; }      // grained leather
        else if (vM.z > 1.5 && vM.z < 2.5) { alb *= .75 + .5 * n3(vP * 520.) * near + .1; }                                                                                       // suede
        else if (vM.z > 2.5) { vec2 w = vec2(vP.x * .7 + vP.z, vP.y - vP.x * .7) * 190.; float t = step(.5, fract(floor(w.x) * .5 + floor(w.y) * .25)); alb *= .55 + .9 * t * near + .3 * (1. - near); n = normalize(n + vec3(t - .5, .5 - t, 0.) * .16 * near); } // carbon weave
        float deep = uRoof.x < .5 ? 1. : smoothstep(.12, .8, vP.y) * (.45 + .55 * smoothstep(.5, -.5, vP.z)) + .06;
        vec3 light = uAmb * (.34 + .5 * max(0., n.y)) * deep + vec3(1., .62, .42) * uDay * .3 * deep, spec = vec3(0.);
        float ex = mix(90., 6., rough);
        for (int i = 0; i < ${LIGHTS}; i++) { vec3 d = uL[i].xyz - vP; float D = length(d); vec3 l = d / D; float s = through(l) * uL[i].w * 58. / (20. + D * D); if (s < .003) continue;
          light += uLc * s * max(0., dot(n, l)); vec3 H = normalize(l + V); spec += uLc * s * pow(max(0., dot(n, H)), ex) * (ex + 8.) * .014; }
        // the signs going by, through the side windows and the screen
        float lx = max(0., dot(n, normalize(vec3(-1., .25, -.45)))), rx = max(0., dot(n, normalize(vec3(1., .25, -.45)))), up = max(0., n.y) * .35;
        light += (uSideL * (lx * .9 + up) + uSideR * (rx * .9 + up)) * deep;
        float fr = pow(1. - clamp(dot(n, V), 0., 1.), 4.); spec += (uSideL * (lx + .2) + uSideR * (rx + .2)) * (fr * .9 + .12) + uAmb * fr * .8 * deep;
        // the dials light the hands and the back of the rim
        vec3 g = uDash.xyz - vP; float gd = dot(g, g); light += uDashC * uDash.w * (.3 + .7 * max(0., dot(n, normalize(g)))) * .017 / (gd + .014);
        light += vec3(.25, .5, 1.) * uFlash * max(0., -n.z + .4) * .25;
        gl_FragColor = vec4(alb * light + spec * shine * (vM.z > 1.5 && vM.z < 2.5 ? .35 : 1.), 1.);
      }`,
  });
}
function dressCabin(m, paint, style) {
  const c = m.uniforms.uCol.value, t = m.uniforms.uMt.value, line = paint.line || '#8ff2ff';
  const set = (i, col, a, b, k, g = 0) => { c[i].set(col); t[i].set(a, b, k, g); };
  set(SOFT, style === 'box' ? '#2a2b31' : '#26272e', 0.3, 0.72, 1); set(SUEDE, '#232329', 0.12, 0.95, 2); set(GLOSS, '#0a0a0d', 0.5, 0.12, 0); set(METAL, '#5d6168', 0.9, 0.34, 0); set(CARBON, '#1d1f24', 0.6, 0.2, 3);
  set(BODY, new THREE.Color(paint.body).multiplyScalar(0.6), 0.5, 0.16, 0); set(STITCH, new THREE.Color(line).multiplyScalar(0.55), 0.1, 0.8, 0); set(GLOVE, '#2c2d34', 0.3, 0.62, 1); set(ARMOUR, new THREE.Color(line).multiplyScalar(0.5), 0.4, 0.4, 0); set(SLEEVE, '#23242c', 0.12, 0.95, 2);
  set(LED, line, 0, 1, 0, 0.62); set(KNOB, style === 'box' ? '#ff9a3c' : '#e8efff', 0, 1, 0, 0.7); set(LINING, '#1b1b20', 0.06, 1, 2); set(RUBBER, '#131316', 0.2, 0.7, 1); set(HOT, '#ff2a30', 0, 1, 0, 0.9);
}

// ---------------------------------------------------------------- the glass: drops that gather, run back with the wind, and a wiper that keeps up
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
    uniforms: { tWorld: { value: null }, uRes: { value: new THREE.Vector2(1, 1) }, uRain: { value: 0 }, uFlow: { value: 0 }, uDir: { value: -1 }, uWipe: { value: new THREE.Vector4(9, 0, 1, 2) }, uW: { value: [new THREE.Vector4(), new THREE.Vector4()] }, uAng: { value: 0 }, uTint: { value: new THREE.Color() }, uGlare: { value: new THREE.Vector4() }, uSq: { value: 1 }, uLc: { value: new THREE.Color() }, uStreak: { value: 0 } },
    vertexShader: 'attribute vec2 aG; varying vec2 vG, vUv; void main(){ vG = aG; vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: /* glsl */ `
      uniform sampler2D tWorld; uniform vec2 uRes; uniform float uRain, uFlow, uDir, uAng, uStreak, uSq; uniform vec4 uWipe, uW[2], uGlare; uniform vec3 uTint, uLc; varying vec2 vG, vUv;
      ${DROPS}
      // uWipe: seconds into the sweep, on, time for one way, whole cycle. uW: pivot x, y, blade length, how far in it starts
      float since(vec4 w, out float blade){ vec2 d = vG - w.xy; float r = length(d), a = atan(d.y, -d.x) ; blade = 0.; if (r < w.w || r > w.z || a < -.05 || a > 2.05) return 9.;
        float t = clamp(a / 1.95, 0., 1.); t = acos(1. - 2. * t) / 3.14159; float up = t * uWipe.z, dn = (2. - t) * uWipe.z, p = uWipe.x; return p > dn ? p - dn : p > up ? p - up : p + uWipe.w - dn; }
      void main(){
        vec2 P = vec2(vG.x, vG.y * uSq), fw = fwidth(P); float px = max(fw.x, fw.y); vec3 w = vec3(0.); vec3 add = vec3(0.); float cover = 0.;
        float sn = 9., b0, b1;
        #ifndef SIDE
          if (uWipe.y > .5) sn = min(since(uW[0], b0), since(uW[1], b1));
        #endif
        if (uRain > .01) { float s = sn * (.75 + .5 * uRain), rich = uRain;
          vec3 a = beads(P, .026, s, 1., .62 * rich), b = beads(P + 3.7, .012, s * 1.3, 7., .8 * rich) , c = runner(P, vec2(.052, .3), uFlow * uSq, 3., uDir, .5 * rich * smoothstep(.1, .7, sn), .45), d = runner(P + vec2(.021, .3), vec2(.034, .22), uFlow * 1.25 * uSq, 11., uDir, .42 * rich * smoothstep(.1, .7, sn), .32);
          b *= smoothstep(.0042, .0016, px); a *= smoothstep(.009, .004, px); w = a; w = mix(w, b, step(w.z, b.z) * (1. - a.z)); w = mix(w, d, d.z); w = mix(w, c, c.z);
          // the sheet of water the blade pushes, thinnest right behind it
          float film = smoothstep(.16, .0, sn) * step(sn, 8.); add += (uTint * .5 + uLc * .05) * film * (.35 + .65 * gh(floor(vec2(length(vG - uW[0].xy) * 220., 1.)))) * .35; }
        vec3 col = vec3(0.); float al = 0.;
        if (w.z > .01) { vec2 q = gl_FragCoord.xy / uRes; float bow = dot(w.xy, w.xy); vec2 o = -w.xy * vec2(.045, .075) * (.6 + bow); vec3 t = texture2D(tWorld, clamp(q + o, .002, .998)).rgb; t = min(t, vec3(6.));
          float rim = smoothstep(.55, 1.25, bow); col = t * (1.12 - .72 * rim) + uTint * (.05 + .22 * max(0., w.y)) ; col += uLc * smoothstep(.12, .02, length(w.xy - vec2(-.35, .45))) * .16; al = w.z * .94; }
        // light smeared by a hundred wipes: rings round the pivot that catch the lamp you are driving towards
        vec2 gd = vG - uGlare.xy; float gl = exp(-dot(gd, gd) * 9.) * uGlare.z; float ring = gh(vec2(floor(length(vG - uW[0].xy) * 420.), 5.)); add += uLc * gl * (.018 + .05 * ring * ring) * (1. + uRain);
        // the lit dash, faint in the bottom of the screen
        add += uTint * .05 * smoothstep(.5, .0, vUv.y) * (1. - .5 * al);
        float edge = smoothstep(.5, .485, abs(vUv.x - .5)) * smoothstep(0., .03, vUv.y) * smoothstep(1., .985, vUv.y); // the painted border of the glass
        float frit = 1. - edge;
        vec3 c = col * al + add; al = max(al, frit * .92); c = mix(c, vec3(.004), frit * .92);
        #ifndef SIDE
          for (int i = 0; i < 2; i++) { vec4 W = uW[i]; if (W.z < .01) continue; float A = uAng * 1.95; vec2 e = vec2(-cos(A), sin(A)), r = vG - W.xy; float t = dot(r, e), y = abs(dot(r, vec2(-e.y, e.x)));
            float arm = smoothstep(.009 - t * .006, .006 - t * .005, y) * step(0., t) * step(t, W.z * .62), bl = smoothstep(.0055, .0035, y) * step(W.w, t) * step(t, W.z), nut = smoothstep(.022, .018, length(r)); float k = max(max(arm, bl), nut);
            c = mix(c, vec3(.006, .006, .008) + uLc * .012 * smoothstep(.004, .0, y), k); al = max(al, k); }
        #endif
        gl_FragColor = vec4(c, al);
      }`,
  });
}

// ---------------------------------------------------------------- hands
/** a gloved right hand round a bar. The bar runs along y through the origin, +x is outside, +z faces the driver */
function hand(m, M) {
  const h = new Mesh(), ball = (x, y, z, r, sl = GLOVE, ry = r, rz = r) => h.ball(x, y, z, r, ry, rz, sl, 12, 9);
  // palm and back: a slab from the wrist to the knuckles, lying on the outside of the bar
  h.tube([[0.07, -0.088, 0.078, 0.021, 0.026], [0.06, -0.058, 0.056, 0.021, 0.031], [0.047, -0.024, 0.034, 0.02, 0.037], [0.038, 0.001, 0.016, 0.017, 0.0405], [0.034, 0.005, 0.004, 0.0135, 0.0385], [0.032, 0.005, -0.002, 0.006, 0.034]], GLOVE, 16, 20, 0.8);
  ball(0.028, -0.012, 0.03, 0.02, GLOVE, 0.028, 0.018); // the heel of the thumb
  for (let k = 0; k < 4; k++) { // fingers: out over the bar, round the far side, tips tucked in
    const y = 0.036 - k * 0.0212, r = [0.0102, 0.0108, 0.0104, 0.009][k], out = [0, 0.002, 0.001, -0.003][k];
    h.tube([[0.034 + out, y, 0.008, r * 1.12, r * 1.12], [0.032 + out, y + 0.001, -0.012, r * 1.08, r * 1.05], [0.016, y + 0.002, -0.0285, r, r], [-0.005, y + 0.001, -0.0285, r * 0.96, r * 0.96], [-0.0205, y, -0.016, r * 0.86, r * 0.86], [-0.0238, y, -0.007, r * 0.8, r * 0.8], [-0.0242, y, -0.0015, r * 0.5, r * 0.5], [-0.0243, y, 0.0004, 0.0004, 0.0004]], GLOVE, 24, 11);
    ball(0.041 + out, y, 0.003, 0.0075, ARMOUR, 0.0075, 0.0115);
  }
  // the thumb lies along the near side of the bar and hooks over it
  h.tube([[0.036, -0.03, 0.042, 0.0165, 0.0145], [0.027, -0.004, 0.036, 0.0142, 0.013], [0.012, 0.022, 0.0275, 0.0118, 0.011], [-0.003, 0.042, 0.0225, 0.0104, 0.0092], [-0.011, 0.054, 0.018, 0.0088, 0.0078], [-0.0155, 0.0605, 0.0148, 0.0055, 0.005], [-0.017, 0.0625, 0.0138, 0.0004, 0.0004]], GLOVE, 16, 12); ball(0.0145, 0.02, 0.033, 0.0075, ARMOUR, 0.0135, 0.0065);
  // cuff and strap
  h.tube([[0.064, -0.074, 0.068, 0.0305, 0.0255], [0.07, -0.088, 0.078, 0.0315, 0.0265], [0.078, -0.104, 0.091, 0.034, 0.029]], RUBBER, 6, 18, 0.85); h.tube([[0.0675, -0.084, 0.0745, 0.0325, 0.0275], [0.069, -0.088, 0.0775, 0.033, 0.028]], STITCH, 3, 18, 0.85);
  m.geo(h.build().applyMatrix4(M), 0); const n = h.s.length; m.s.splice(m.s.length - n, n, ...h.s); return m;
}
const mat4 = (x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')), new THREE.Vector3(sx, sy, sz));
/** a flat panel with its own piece of the dial canvas */
function panel(out, M, w, h, uv, bow = 0) {
  const nx = 9, ny = 3, v = new THREE.Vector3(), st = out.p.length / 3;
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const a = i / (nx - 1), b = j / (ny - 1); v.set((a - 0.5) * w, (b - 0.5) * h, bow * (2 * a - 1) ** 2).applyMatrix4(M); out.p.push(v.x, v.y, v.z); out.u.push(uv[0] + (uv[2] - uv[0]) * a, uv[1] + (uv[3] - uv[1]) * b); }
  for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) { const k = st + j * nx + i; out.i.push(k, k + 1, k + nx + 1, k, k + nx + 1, k + nx); }
}
const panels = () => ({ p: [], u: [], i: [] });
const panelGeo = (o) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(o.p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(o.u, 2)); g.setIndex(o.i); return g; };
/** a pane: f(u 0..1, v 0..1) -> [x,y,z], g(u,v) -> metres on the glass */
function pane(f, g, nu = 17, nv = 9) {
  const P = [], T = [], G = [], I = []; for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const u = i / (nu - 1), v = j / (nv - 1); P.push(...f(u, v)); T.push(u, v); G.push(...g(u, v)); }
  for (let j = 0; j < nv - 1; j++) for (let i = 0; i < nu - 1; i++) { const k = j * nu + i; I.push(k, k + 1, k + nu + 1, k, k + nu + 1, k + nu); }
  const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); o.setAttribute('uv', new THREE.Float32BufferAttribute(T, 2)); o.setAttribute('aG', new THREE.Float32BufferAttribute(G, 2)); o.setIndex(I); return o;
}

// where each picture sits on the dial canvas (1024 x 256): the cluster, then the middle screen
const CW = 1024, CH = 256, SPLIT = 640, UV_DIAL = [0, 0, SPLIT / CW, 1], UV_MID = [SPLIT / CW, 0, 1, 1];

// ---------------------------------------------------------------- a car's cabin
// boxy: square door mirrors, for the car that wears them outside (VESPERA 12)
function buildCabin(D, boxy = false) {
  const m = new Mesh(), w = new Mesh(), scr = panels(), mir = panels(), gt = D.style === 'gt', dy = D.dy, [by, bz] = D.base, [hy, hz] = D.head, X = 0.36; m.fine = true;
  // the dash: one profile from the bottom of the screen over the lip and down to the knees
  const zp = curve((gt ? [bz, -0.72, -0.47, -0.375, -0.352, -0.366, -0.42, -0.43, -0.37, -0.4] : [bz, -0.6, -0.46, -0.37, -0.352, -0.352, -0.372, -0.385, -0.37, -0.4]).map((v, i) => [i, v]));
  const yp = curve((gt ? [0.728, 0.757, 0.781, 0.777, 0.757, 0.722, 0.675, 0.6, 0.52, 0.22] : [0.76, 0.772, 0.782, 0.78, 0.765, 0.7, 0.64, 0.58, 0.5, 0.22]).map((v, i) => [i, v + dy]));
  const dash = (x, t) => { const e = ss(0.45, 0.77, Math.abs(x)), pit = ss(0.172, 0.158, Math.abs(x - X)) * ss(1.25, 1.75, t), y = yp(t) + 0.012 * e; return [x, y + (Math.min(y, 0.694 + dy) - y) * pit, zp(t) + (gt ? 0.1 : 0.05) * e * ss(0.6, 3, t)]; }; // it dips where the dials sit
  m.surf(dash, [...lin(-0.79, 0.17, 24), 0.184, 0.192, 0.202, 0.215, 0.29, 0.36, 0.43, 0.505, 0.518, 0.528, 0.536, 0.55, 0.62, 0.68, 0.73, 0.76, 0.79], [0, 0.5, 1, 1.5, 2, 2.4, 2.8, 3.1, 3.4, 3.7, 4, 4.3, 4.7, 5, 5.5, 6, 6.5, 7, 8, 9], SOFT);
  const up = new THREE.Vector3(0, 0.5, 1);
  m.patch(dash, [[-0.76, 4.45], [0.12, 4.45], [0.12, 5.65], [-0.76, 5.65]], gt ? CARBON : BODY, 0.004, 24, 5, up); m.patch(dash, [[0.6, 4.45], [0.77, 4.45], [0.77, 5.65], [0.6, 5.65]], gt ? CARBON : BODY, 0.004, 8, 5, up);
  for (const [a, b] of [[-0.775, 0.13], [0.585, 0.775]]) m.patch(dash, [[a, 4.27], [b, 4.27], [b, 4.31], [a, 4.31]], LED, 0.011, 30, 2, up); // one line of light, door to door
  m.patch(dash, [[-0.76, 3.15], [0.14, 3.15], [0.14, 3.2], [-0.76, 3.2]], STITCH, 0.0016, 26, 2, up);
  for (const s of gt ? [-0.62, 0.7] : [-0.66, 0.71]) { const p = dash(s, 5.1); m.box(p[0], p[1], p[2] + 0.008, 0.1, 0.045, 0.02, GLOSS, { rx: 0.2 }); for (let k = 0; k < 4; k++) m.box(p[0], p[1] - 0.015 + k * 0.01, p[2] + 0.02, 0.088, 0.0022, 0.008, METAL, { rx: 0.4 }); }
  // the hood over the dials
  const cy = 0.768 + dy, cz = gt ? -0.45 : -0.44, cw = gt ? 0.3 : 0.31, ch = gt ? 0.12 : 0.124, ct = -0.2;
  const hoodW = gt ? 0.176 : 0.178, sq = gt ? 0.5 : 0.24, hood = (a, t, k = 1) => { const c = Math.cos(a), s = Math.max(0, Math.sin(a)); return [X + Math.sign(c) * Math.abs(c) ** sq * hoodW * k, cy - 0.075 + (gt ? 0.148 : 0.15) * s ** sq * k, cz - 0.05 + t * (0.092 + 0.02 * s)]; };
  m.surf((a, t) => hood(a, t), lin(0, Math.PI, 30), lin(0, 1, 5), SOFT); m.surf((a, t) => hood(a, t, 0.955), lin(0, Math.PI, 30), lin(0.1, 1, 4), RUBBER); m.surf((a, t) => hood(a, 1, 0.955 + 0.045 * t), lin(0, Math.PI, 30), [0, 0.5, 1], gt ? SUEDE : SOFT);
  m.box(X, cy - 0.004, cz - 0.012, cw + 0.016, ch + 0.006, 0.012, GLOSS, { rx: ct }); panel(scr, mat4(X, cy, cz, ct), cw, ch, UV_DIAL);
  // the middle: a screen turned to the driver, vents, a row of keys
  if (gt) { const M = [0.02, 0.7, -0.318, -0.16, 0.36]; m.box(M[0], M[1], M[2] - 0.012, 0.226, 0.15, 0.02, GLOSS, { rx: M[3], ry: M[4] }); panel(scr, mat4(...M), 0.206, 0.132, UV_MID); }
  else { // three round gauges on the dash top, a cassette deck under them
    for (let k = 0; k < 3; k++) { const x = -0.1 + k * 0.088, y = 0.822 + dy, z = -0.43; const g = new THREE.CylinderGeometry(0.041, 0.041, 0.06, 26, 1, true).rotateX(Math.PI / 2).applyMatrix4(mat4(x, y, z, -0.12, 0.42)); m.geo(g, GLOSS); m.geo(new THREE.TorusGeometry(0.041, 0.0035, 6, 26).applyMatrix4(mat4(x + 0.012, y + 0.003, z + 0.028, -0.12, 0.42)), METAL); panel(scr, mat4(x + 0.006, y + 0.001, z + 0.014, -0.12, 0.42), 0.078, 0.078, [(SPLIT + 128 * k) / CW, 0.5, (SPLIT + 128 * (k + 1)) / CW, 1]); }
    m.box(0.02, 0.675 + dy, -0.352, 0.21, 0.058, 0.02, GLOSS); panel(scr, mat4(0.02, 0.675 + dy, -0.3405), 0.196, 0.049, [SPLIT / CW, 0, 1, 0.4]); for (let k = 0; k < 6; k++) m.box(-0.06 + k * 0.032, 0.626 + dy, -0.35, 0.022, 0.012, 0.016, METAL); for (const x of [-0.05, 0.09]) m.cyl(x, 0.585 + dy, -0.355, 0.017, 0.019, 0.026, METAL, 'z', 18);
  }
  for (let k = 0; k < 5; k++) { const p = dash(-0.06 + k * 0.04, 6.35); m.box(p[0], p[1], p[2] + 0.008, 0.026, 0.013, 0.012, k === 2 ? HOT : KNOB, { rx: 0.5 }); }
  // console, lever, floor, firewall
  m.surf((x, t) => [x * 0.115, (0.5 + dy) - 0.1 * t + 0.012 * (1 - x * x), -0.4 + 1.1 * t], lin(-1, 1, 7), lin(0, 1, 8), SOFT); for (const s of [-1, 1]) { m.surf((y, t) => [s * 0.115, 0.2 + (0.3 + dy - 0.1 * t) * y, -0.4 + 1.1 * t], [0, 1], lin(0, 1, 5), SOFT); m.tube([[s * 0.115, 0.503 + dy, -0.39, 0.0035, 0.0035], [s * 0.115, 0.405 + dy, 0.68, 0.0035, 0.0035]], STITCH, 3, 6); }
  m.tube([[0.02, 0.46 + dy, 0.0, 0.026, 0.026], [0.018, 0.5 + dy, -0.004, 0.01, 0.01], [0.014, 0.6 + dy, -0.02, 0.008, 0.008]], RUBBER, 8, 12); m.ball(0.014, 0.62 + dy, -0.022, 0.024, 0.028, 0.024, gt ? METAL : BODY, 18, 12);
  m.surf((x, z) => [x, 0.2, z], [-0.8, 0.8], [-0.5, 1.2], LINING); m.surf((x, y) => [x, y, -0.47], [-0.8, 0.8], [0.2, 0.75 + dy], LINING);
  // knees under the wheel, the seats either side of the view
  for (const x of [X - 0.15, X + 0.15]) m.tube([[x, 0.42 + dy, 0.42, 0.085, 0.08], [x, 0.47 + dy, 0.1, 0.072, 0.07], [x * 1.0, 0.49 + dy, -0.08, 0.06, 0.06], [x, 0.36 + dy, -0.24, 0.05, 0.05], [x, 0.22, -0.32, 0.045, 0.045]], SLEEVE, 14, 12);
  m.tube([[-X, 0.4 + dy, 0.1, 0.23, 0.05], [-X, 0.4 + dy, 0.4, 0.24, 0.07], [-X, 0.62 + dy, 0.58, 0.23, 0.08], [-X, 0.95 + dy, 0.7, 0.17, 0.07]], SUEDE, 12, 14, 0.7); for (const s of [-1, 1]) m.tube([[-X + s * 0.2, 0.43 + dy, 0.12, 0.045, 0.05], [-X + s * 0.21, 0.5 + dy, 0.42, 0.05, 0.06], [-X + s * 0.2, 0.75 + dy, 0.6, 0.045, 0.06]], SOFT, 8, 10);
  // doors: a card with an armrest, a light line, the belt under the glass
  const wx = (z) => 0.785 + 0.012 * Math.cos(z * 1.6), belt = by + 0.045;
  for (const s of [-1, 1]) {
    const door = (z, h) => [s * (wx(z) - 0.02 * Math.sin(Math.PI * h) + 0.035 * ss(0.8, 0.5, h) * ss(0.25, 0.5, h) * -1.2), 0.2 + (belt - 0.2) * h, z];
    m.surf(door, lin(-0.6, 1.1, 14), lin(0, 1, 10), SOFT); m.patch(door, [[-0.4, 0.62], [0.9, 0.62], [0.9, 0.8], [-0.4, 0.8]], gt ? SUEDE : BODY, 0.004, 14, 4, new THREE.Vector3(-s, 0, 0)); m.patch(door, [[-0.4, 0.845], [1, 0.845], [1, 0.851], [-0.4, 0.851]], LED, 0.005, 16, 2, new THREE.Vector3(-s, 0, 0));
    m.tube([[s * 0.79, belt, bz + 0.1, 0.02, 0.014], [s * 0.79, belt + 0.004, -0.4, 0.026, 0.016], [s * 0.79, belt, 0.4, 0.028, 0.016], [s * 0.79, belt - 0.01, 1.1, 0.028, 0.016]], SOFT, 12, 8);
    // the pillar and the roof rail in one piece
    const pr = gt ? 0.025 : 0.021; m.tube([[s * (D.wb + 0.02), by - 0.03, bz + 0.05, pr * 1.3, pr], [s * (D.wb * 0.55 + D.wt * 0.45 + 0.02), by + (hy - by) * 0.5, bz + (hz - bz) * 0.47, pr * 1.15, pr], [s * (D.wt + 0.012), hy + 0.004, hz + 0.02, pr * 1.2, pr * 1.1], [s * (D.wt + 0.02), hy + 0.035, hz + 0.32, pr * 1.2, pr * 1.2], [s * (D.wt + 0.02), hy + 0.02, hz + 1.2, pr * 1.2, pr * 1.2]], SUEDE, 24, 10, 0.75);
    if (!gt) { m.tube([[s * (D.wb - 0.035), by - 0.05, bz + 0.1, 0.011, 0.011], [s * (D.wt - 0.03), hy - 0.02, hz + 0.05, 0.011, 0.011], [s * (D.wt - 0.03), hy - 0.005, hz + 0.5, 0.011, 0.011]], RUBBER, 14, 10); } // the cage
    // the mirrors: on the doors, or out on the wings the old way
    const mx = gt ? 0.985 : 0.8, my = gt ? 0.862 : by + 0.085, mz = gt ? -0.52 : -1.16, W = gt ? 0.17 : 0.135, H = gt ? 0.092 : 0.082, ry = -s * (gt ? 0.28 : 0.12);
    m.geo((boxy ? new THREE.BoxGeometry(W * 1.14, H * 1.2, 0.09) : new THREE.SphereGeometry(1, 20, 12).scale(W * 0.6, H * 0.66, 0.05)).translate(0, 0, -0.052).applyMatrix4(mat4(s * mx, my, mz, 0, ry)), BODY); m.geo(new THREE.BoxGeometry(W * 1.06, H * 1.1, 0.014).applyMatrix4(mat4(s * mx, my, mz + 0.004, 0, ry)), RUBBER); panel(mir, mat4(s * mx, my, mz + 0.0125, 0, ry), W, H, s > 0 ? [0.64, 0.1, 0.96, 0.9] : [0.04, 0.1, 0.36, 0.9]);
    if (gt) m.tube([[s * 0.8, belt + 0.01, -0.5, 0.012, 0.03], [s * 0.93, my - 0.03, mz - 0.02, 0.01, 0.026]], RUBBER, 4, 8); else m.tube([[s * 0.78, by - 0.07, mz - 0.02, 0.012, 0.016], [s * 0.8, my - 0.03, mz - 0.02, 0.009, 0.012]], RUBBER, 4, 8);
  }
  // header, lining, visors, the middle mirror
  m.surf((x, t) => [x * (D.wt + 0.03), hy + 0.016 * (1 - x * x) + 0.05 * Math.min(1, t * 3) - 0.02 * (t < 0.02), hz - 0.02 + t * 1.3], lin(-1, 1, 13), [0, 0.02, 0.08, 0.2, 0.5, 1], LINING); m.tube([[-D.wt, hy, hz, 0.016, 0.018], [0, hy + 0.014, hz - 0.012, 0.016, 0.018], [D.wt, hy, hz, 0.016, 0.018]], SUEDE, 14, 8);
  for (const x of [-0.34, X]) m.box(x, hy + 0.004, hz + 0.075, 0.3, 0.012, 0.13, SOFT, { rx: 0.16 });
  { const c = [gt ? 0.05 : 0.04, hy - (gt ? 0.046 : 0.05), hz - (gt ? 0.14 : 0.1)], M = mat4(c[0], c[1], c[2], 0.1, 0.42); m.geo(new THREE.BoxGeometry(0.182, 0.056, 0.02, 1, 1, 1).applyMatrix4(mat4(c[0], c[1], c[2], 0.1, 0.42)), GLOSS); panel(mir, M.clone().multiply(new THREE.Matrix4().makeTranslation(0, 0, 0.0108)), 0.172, 0.046, [0.27, 0.12, 0.73, 0.88]); m.tube([[c[0] - 0.01, c[1] + 0.02, c[2] - 0.02, 0.008, 0.008], [c[0] - 0.02, hy, hz - 0.045, 0.01, 0.01]], RUBBER, 4, 8); }
  // the black edge the wipers park on
  m.surf((x, t) => [x * D.wb, by - 0.03 + 0.03 * t, bz - 0.05 + 0.09 * t], lin(-1, 1, 9), [0, 1], RUBBER);

  // ---- the wheel, with the hands on it. Local: z faces the driver, y is up the wheel
  const R = D.rim, T = Math.PI * 2;
  w.surf((a, b) => { const k = gt ? 1 - 0.13 * ss(-0.55, -1, Math.sin(a)) : 1, r = gt ? 0.0158 * (1 + 0.14 * Math.max(0, Math.cos(2 * a))) : 0.0145, c = Math.cos(a), s = Math.sin(a) * k; return [c * (R + r * Math.cos(b)), s * (R + r * Math.cos(b)), r * 1.12 * Math.sin(b)]; }, lin(0, T, 64), lin(0, T, 13), SUEDE);
  w.surf((a, b) => { const r = 0.0168, A = Math.PI / 2 + a; return [Math.cos(A) * (R + r * Math.cos(b)), Math.sin(A) * (R + r * Math.cos(b)), r * 1.12 * Math.sin(b)]; }, lin(-0.05, 0.05, 4), lin(0, T, 13), HOT); // straight ahead
  if (gt) {
    w.surf((x, y) => [x * 0.066 * (1 - 0.25 * y * y), y * 0.05, -0.012 + 0.014 * (1 - 0.5 * (x * x + y * y))], lin(-1, 1, 11), lin(-1, 1, 9), SOFT); w.box(0, 0, -0.03, 0.13, 0.09, 0.03, GLOSS); w.ball(0, 0.004, 0.0035, 0.014, 0.014, 0.003, METAL, 16, 8);
    for (const s of [-1, 1]) { w.tube([[s * 0.05, 0.006, -0.012, 0.012, 0.03], [s * 0.1, 0.012, -0.012, 0.01, 0.022], [s * (R - 0.004), 0.02, 0, 0.009, 0.026]], CARBON, 10, 10, 0.6); w.box(s * 0.09, 0.012, 0.0035, 0.03, 0.024, 0.006, GLOSS); w.box(s * 0.083, 0.017, 0.0075, 0.008, 0.005, 0.002, KNOB); w.box(s * 0.097, 0.017, 0.0075, 0.008, 0.005, 0.002, s > 0 ? LED : HOT); w.surf((t, y) => [s * (0.088 + 0.052 * t), y * (0.018 + 0.03 * t) + 0.012, -0.038 - 0.008 * t], lin(0, 1, 4), lin(-1, 1, 5), METAL); }
    w.tube([[0, -0.04, -0.014, 0.024, 0.01], [0, -0.1, -0.012, 0.016, 0.008], [0, -R * 0.85, 0, 0.022, 0.008]], CARBON, 8, 10, 0.6);
  } else {
    w.cyl(0, 0, -0.045, 0.036, 0.042, 0.03, METAL, 'z', 26); w.cyl(0, 0, -0.028, 0.026, 0.028, 0.014, BODY, 'z', 26); w.cyl(0, 0, -0.07, 0.03, 0.045, 0.03, RUBBER, 'z', 20);
    for (const a of [0.05, Math.PI - 0.05, -Math.PI / 2]) { const c = Math.cos(a), s = Math.sin(a); w.surf((t, u) => { const wd = 0.017 * (1 - 0.35 * Math.sin(Math.PI * t)), r = 0.036 + (R - 0.04) * t; return [c * r - s * u * wd, s * r + c * u * wd, -0.045 + 0.047 * Math.max(0, t) ** 1.4 + 0.0015 * (1 - u * u)]; }, lin(0, 1, 9), lin(-1, 1, 5), METAL); for (const t of [0.36, 0.56, 0.74]) w.ball(c * (0.036 + (R - 0.04) * t), s * (0.036 + (R - 0.04) * t), -0.041 + 0.047 * t ** 1.4, 0.0055, 0.0055, 0.002, RUBBER, 10, 6); }
  }
  const grip = 0.3; hand(w, mat4(Math.cos(grip) * R, Math.sin(grip) * R, 0, 0, 0, grip)); hand(w, mat4(-Math.cos(grip) * R, Math.sin(grip) * R, 0, 0, 0, -grip, -1, 1, 1));
  const wrists = [1, -1].map((s) => new THREE.Vector3(0.08, -0.106, 0.094).applyMatrix4(mat4(s * Math.cos(grip) * R, Math.sin(grip) * R, 0, 0, 0, s * grip, s, 1, 1)));
  const elbows = [1, -1].map((s) => new THREE.Vector3(X + s * 0.31, 0.5 + dy, 0.3));

  // ---- the glass
  const slope = Math.hypot(hy - by, hz - bz), W0 = D.wb, W1 = D.wt;
  const screen = pane((u, v) => { const x = u * 2 - 1; return [x * (W0 + (W1 - W0) * v), by + (hy - by) * v + 0.035 + 0.022 * Math.sin(Math.PI * v), bz + (hz - bz) * v + 0.045 * x * x * (1 - v * 0.4) - 0.045]; }, (u, v) => [(u * 2 - 1) * (W0 + (W1 - W0) * v), v * slope]);
  const sideG = pane((u, v) => [0.792 - (0.792 - D.wt - 0.03) * v, belt + (hy + 0.03 - belt) * v, -0.62 + u * 1.5 + v * 0.45 * (1 - u)], (u, v) => [v * 0.4, u * 1.5]);
  const reach = Math.min(0.62, slope * 0.74); // both blades stay on the glass
  return { shell: m.build(), wheel: w.build(), screens: panelGeo(scr), mirrors: panelGeo(mir), wrists, elbows, glass: [screen, sideG], wipers: [new THREE.Vector4(0.6, 0.02, reach, 0.12), new THREE.Vector4(-0.02, 0.02, reach * 0.94, 0.12)], dash: [X, cy, cz + 0.03], arm: 0.047, slope, charm: gt ? null : [0.05, hy - 0.072, hz - 0.095] };
}

// ---------------------------------------------------------------- the bike: bars, a small screen, the tank between your knees
function buildSaddle(D) {
  const m = new Mesh(), w = new Mesh(), scr = panels(), mir = panels(); m.fine = true;
  const piv = [0, 1.0, -0.42];
  // what turns with the bars (local to the stem): clamp, clip-ons, levers, hands, cables
  w.surf((x, a) => [x * 0.118, 0.012 * Math.sin(a), 0.034 * Math.cos(a) * (1 - 0.3 * x * x) - 0.004], lin(-1, 1, 11), lin(0, Math.PI * 2, 12), METAL); w.cyl(0, 0.015, 0, 0.017, 0.019, 0.014, RUBBER, 'y', 6); w.cyl(0, 0.024, 0, 0.009, 0.009, 0.006, METAL, 'y', 16);
  const wrists = [], elbows = [];
  for (const s of [1, -1]) {
    w.cyl(s * 0.098, 0.018, 0, 0.0215, 0.0215, 0.034, METAL, 'y', 20); w.cyl(s * 0.098, 0.037, 0, 0.012, 0.012, 0.006, s > 0 ? HOT : LED, 'y', 14);
    w.tube([[s * 0.098, -0.012, 0, 0.018, 0.014], [s * 0.15, -0.02, 0.018, 0.0125, 0.0125], [s * 0.36, -0.045, 0.1, 0.0125, 0.0125]], METAL, 8, 10); w.tube([[s * 0.225, -0.029, 0.047, 0.0175, 0.0175], [s * 0.352, -0.044, 0.097, 0.0175, 0.0175]], RUBBER, 5, 12); w.ball(s * 0.362, -0.0455, 0.101, 0.016, 0.016, 0.012, METAL, 12, 8);
    w.box(s * 0.196, -0.018, 0.034, 0.05, 0.034, 0.04, GLOSS, { ry: -s * 0.37 }); w.box(s * 0.2, 0.0, 0.05, 0.012, 0.004, 0.01, s > 0 ? HOT : KNOB, { ry: -s * 0.37 });
    w.tube([[s * 0.18, -0.02, 0.002, 0.007, 0.005], [s * 0.26, -0.03, 0.0, 0.008, 0.004], [s * 0.345, -0.042, 0.052, 0.006, 0.004]], METAL, 9, 8); // lever
    w.cyl(s * 0.17, 0.022, -0.006, 0.02, 0.018, 0.03, s > 0 ? GLOSS : METAL, 'y', 16); w.tube([[s * 0.17, 0.0, -0.01, 0.0035, 0.0035], [s * 0.13, 0.03, -0.09, 0.0035, 0.0035], [s * 0.05, -0.02, -0.15, 0.0035, 0.0035]], RUBBER, 10, 6);
    // the hand: the bar runs out to the side, so the hand is turned to lie along it
    const M = mat4(s * 0.288, -0.0365, 0.072, 0, 0, 0).multiply(new THREE.Matrix4().makeBasis(new THREE.Vector3(s * 0.06, 0.93, 0.36).normalize(), new THREE.Vector3(-s * 0.925, 0.1, -0.36).normalize(), new THREE.Vector3(0, 0, 0).crossVectors(new THREE.Vector3(s * 0.06, 0.93, 0.36).normalize(), new THREE.Vector3(-s * 0.925, 0.1, -0.36).normalize()).multiplyScalar(s > 0 ? 1 : -1)));
    hand(w, M); wrists.push(new THREE.Vector3(0.08, -0.106, 0.094).applyMatrix4(M)); elbows.push(new THREE.Vector3(s * 0.46, 1.0, 0.18));
    // mirrors on stalks from the nose
    m.tube([[s * 0.17, 1.0, -0.68, 0.009, 0.012], [s * 0.27, 1.075, -0.63, 0.007, 0.01], [s * 0.345, 1.115, -0.6, 0.007, 0.009]], RUBBER, 8, 8); const Mm = mat4(s * 0.4, 1.13, -0.58, -0.05, -s * 0.18, s * 0.08); m.geo(new THREE.SphereGeometry(1, 20, 12).scale(0.082, 0.042, 0.03).translate(0, 0, -0.032).applyMatrix4(Mm), BODY); m.geo(new THREE.BoxGeometry(0.142, 0.066, 0.01).applyMatrix4(Mm), RUBBER); panel(mir, Mm.clone().multiply(new THREE.Matrix4().makeTranslation(0, 0, 0.0065)), 0.13, 0.056, s > 0 ? [0.56, 0.1, 0.96, 0.9] : [0.04, 0.1, 0.44, 0.9]);
    m.tube([[s * 0.13, 0.955, -0.78, 0.012, 0.01], [s * 0.165, 0.99, -0.62, 0.014, 0.012], [s * 0.17, 1.0, -0.46, 0.012, 0.01], [s * 0.15, 0.97, -0.36, 0.008, 0.008]], SOFT, 12, 8);
  }
  // the dash pod and what holds it
  const M = [0, 1.075, -0.585, -0.62]; m.box(M[0], M[1] - 0.006, M[2] - 0.012, 0.208, 0.118, 0.022, GLOSS, { rx: M[3] }); panel(scr, mat4(...M), 0.19, 0.0985, UV_DIAL); m.box(0, 1.0, -0.62, 0.05, 0.1, 0.03, RUBBER, { rx: -0.3 });
  m.surf((x, t) => [x * (0.15 - 0.02 * t), 0.955 + 0.045 * (1 - t) * (1 - x * x) * 0.3 + 0.02 * t, -0.82 + 0.42 * t], lin(-1, 1, 9), lin(0, 1, 6), RUBBER);
  // tank: the real one, plus a filler cap, a strap of light, and the knees that hold it
  m.surf((r, a) => [Math.cos(a) * 0.036 * r, 1.079 + 0.003 * (r < 0.99) - 0.0, -0.06 + Math.sin(a) * 0.036 * r], [0.02, 0.6, 0.98, 1], lin(0, Math.PI * 2, 26), METAL); for (let k = 0; k < 6; k++) m.ball(Math.cos(k * 1.047) * 0.028, 1.083, -0.06 + Math.sin(k * 1.047) * 0.028, 0.003, 0.002, 0.003, RUBBER, 8, 5);
  for (const s of [-1, 1]) m.tube([[s * 0.13, 0.95, 0.52, 0.1, 0.1], [s * 0.25, 0.93, 0.2, 0.088, 0.09], [s * 0.265, 0.86, -0.02, 0.07, 0.075], [s * 0.26, 0.7, 0.04, 0.06, 0.06]], SLEEVE, 14, 12);
  const screen = pane((u, v) => { const a = (u * 2 - 1) * 1.45, r = 0.115 + 0.055 * v; return [Math.sin(a) * r, 0.985 + 0.2 * v * (0.45 + 0.55 * Math.cos(a)) + 0.012 * Math.cos(a), -0.72 + v * 0.27 - 0.1 * Math.cos(a) * (1 - 0.45 * v)]; }, (u, v) => [(u * 2 - 1) * 0.2, v * 0.3], 21, 9);
  return { shell: m.build(), wheel: w.build(), screens: panelGeo(scr), mirrors: panelGeo(mir), wrists, elbows, glass: [screen], wipers: null, dash: [0, 1.09, -0.56], pivot: piv, arm: 0.046, slope: 0.3 };
}

// ---------------------------------------------------------------- the dials
const F = 'Rajdhani, "Chakra Petch", "Arial Narrow", sans-serif';
function createDials() {
  const c = document.createElement('canvas'); c.width = CW; c.height = CH; const g = c.getContext('2d'), tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4; tex.generateMipmaps = true; tex.minFilter = THREE.LinearMipmapLinearFilter;
  const T = (s, x, y, size, col, a = 'center', w = 700) => { g.font = `${w} ${size}px ${F}`; g.textAlign = a; g.textBaseline = 'middle'; g.fillStyle = col; g.fillText(s, x, y); };
  const arc = (x, y, r, a, b, w, col) => { g.beginPath(); g.arc(x, y, r, a, b); g.lineWidth = w; g.strokeStyle = col; g.stroke(); };
  function needle(x, y, r, a, col, w = 5, back = 14) { const co = Math.cos(a), si = Math.sin(a); g.strokeStyle = col; g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); g.moveTo(x - co * back, y - si * back); g.lineTo(x + co * r, y + si * r); g.stroke(); g.lineCap = 'butt'; }
  function gauge(x, y, r, v, n, red, ink, lab, needleC) { // a round dial: 0..1 over 250 degrees
    const a0 = Math.PI * 0.78, sp = Math.PI * 1.44; g.fillStyle = '#060608'; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); arc(x, y, r - 3, 0, 7, 2, 'rgba(255,255,255,.18)'); if (red < 1) arc(x, y, r - 10, a0 + sp * red, a0 + sp, 6, '#ff2a30');
    for (let i = 0; i <= n * 2; i++) { const a = a0 + (sp * i) / (n * 2), big = i % 2 === 0, k = big ? 0.2 : 0.1; g.strokeStyle = i / (n * 2) >= red ? '#ff4a48' : ink; g.lineWidth = big ? 3 : 1.6; g.beginPath(); g.moveTo(x + Math.cos(a) * (r - 7), y + Math.sin(a) * (r - 7)); g.lineTo(x + Math.cos(a) * (r - 7 - r * k), y + Math.sin(a) * (r - 7 - r * k)); g.stroke(); if (big && lab) T(String(lab * (i / 2)), x + Math.cos(a) * r * 0.62, y + Math.sin(a) * r * 0.62, r * 0.17, ink, 'center', 600); }
    needle(x, y, r * 0.84, a0 + sp * clamp(v, -0.02, 1.03), needleC, r * 0.05, r * 0.16); g.fillStyle = '#18181c'; g.beginPath(); g.arc(x, y, r * 0.12, 0, 7); g.fill();
  }
  const bar = (x, y, w, h, v, col, n = 12) => { for (let i = 0; i < n; i++) { g.fillStyle = i / n < v ? col : 'rgba(255,255,255,.1)'; g.fillRect(x + (i * w) / n, y, w / n - 3, h); } };
  const shiftCol = (d) => (d.shift > 0.01 && Math.sin(d.t * 40) > -0.2 ? '#5fd0ff' : d.rpm > 0.93 ? '#ff2a30' : null);
  const paint = {
    gt(d) { // one big arc of revs, the gear in the middle, speed to the right, the tank to the left
      const x = 320, y = 150, r = 118, a0 = Math.PI * 0.86, sp = Math.PI * 1.28, v = clamp(d.rpm, 0, 1), hot = shiftCol(d); g.fillStyle = hot ? '#1a0508' : '#05060a'; g.fillRect(0, 0, SPLIT, CH); 
      const gr = g.createRadialGradient(x, y, 20, x, y, 260); gr.addColorStop(0, 'rgba(70,90,140,.3)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, SPLIT, CH);
      arc(x, y, r, a0, a0 + sp, 22, 'rgba(255,255,255,.09)'); arc(x, y, r, a0 + sp * 0.86, a0 + sp, 22, 'rgba(255,42,48,.4)'); arc(x, y, r, a0, a0 + sp * v, 22, hot || d.line); for (let i = 0; i <= 8; i++) { const a = a0 + (sp * i) / 8; g.strokeStyle = '#05060a'; g.lineWidth = 3; g.beginPath(); g.moveTo(x + Math.cos(a) * 104, y + Math.sin(a) * 104); g.lineTo(x + Math.cos(a) * 132, y + Math.sin(a) * 132); g.stroke(); T(String(i), x + Math.cos(a) * 86, y + Math.sin(a) * 86, 20, i > 6 ? '#ff5a58' : '#c9d2e6', 'center', 600); }
      needle(x + Math.cos(a0 + sp * v) * 60, y + Math.sin(a0 + sp * v) * 60, 74, a0 + sp * v, '#fff', 5, 0); T(String(d.gear), x, y - 4, 92, hot || '#fff'); T('GEAR', x, y + 52, 18, '#8e98b0', 'center', 600);
      T(String(d.speed), 628, 122, 104, '#fff', 'right'); T(d.unit, 626, 186, 26, '#8e98b0', 'right', 600);
      T('NITROUS', 18, 84, 22, d.nosOn ? '#fff' : '#8fd8ff', 'left', 600); bar(18, 102, 156, 24, d.nos, d.nosOn ? '#fff' : '#37b6ff', 10); T('TYRES', 18, 156, 22, '#8e98b0', 'left', 600); bar(18, 174, 156, 14, d.tyre, d.tyre > 0.85 ? '#ff4a48' : d.tyre < 0.3 ? '#6fb6ff' : '#a6f08a', 10);
    },
    box(d) { // two honest dials and a warning lamp
      g.fillStyle = '#08080a'; g.fillRect(0, 0, SPLIT, CH); const ink = '#ffb25a', hot = shiftCol(d); gauge(186, 134, 116, d.rpm * 0.93, 9, 0.84, ink, 1, '#ff5a1f'); gauge(456, 134, 116, d.speed / (d.unit === 'mph' ? 200 : 320), 8, 1, ink, d.unit === 'mph' ? 25 : 40, '#ff5a1f'); T('x1000', 186, 204, 17, ink, 'center', 600); T(d.unit, 456, 204, 18, ink, 'center', 600);
      g.fillStyle = '#1d1206'; g.fillRect(292, 60, 58, 74); T(String(d.gear), 321, 100, 70, hot || '#ffcf8a'); g.fillStyle = hot || '#2a0d0a'; g.beginPath(); g.arc(321, 26, 14, 0, 7); g.fill(); g.fillStyle = '#1d1206'; g.fillRect(416, 158, 80, 26); T(String(d.speed), 456, 172, 28, '#ffcf8a');
      T('NOS', 321, 164, 20, ink, 'center', 600); for (let i = 0; i < 8; i++) { g.fillStyle = i / 8 < d.nos ? (d.nosOn ? '#fff' : '#5fc4ff') : '#1c1c20'; g.fillRect(299, 236 - i * 8, 44, 6); }
    },
    bike(d) { // a long bar of revs over a very large number
      const hot = shiftCol(d); g.fillStyle = hot ? '#240609' : '#05070a'; g.fillRect(0, 0, SPLIT, CH); const n = 30; for (let i = 0; i < n; i++) { const k = i / n, h = 34 + 44 * k * k; g.fillStyle = k < d.rpm ? (k > 0.84 ? '#ff2a30' : hot || '#f3f1ea') : k > 0.84 ? 'rgba(255,42,48,.28)' : 'rgba(255,255,255,.12)'; g.fillRect(22 + i * 20, 100 - h, 15, h); }
      T(String(d.speed), 398, 180, 150, '#fff', 'right'); T(d.unit, 412, 222, 30, '#8e98b0', 'left', 600); g.strokeStyle = hot || d.line; g.lineWidth = 6; g.strokeRect(520, 122, 96, 112); T(String(d.gear), 568, 184, 100, hot || '#fff');
      T('NOS', 24, 138, 26, '#8fd8ff', 'left', 600); g.fillStyle = 'rgba(255,255,255,.12)'; g.fillRect(24, 158, 112, 20); g.fillStyle = d.nosOn ? '#fff' : '#37b6ff'; g.fillRect(24, 158, 112 * clamp(d.nos, 0, 1), 20); T('TYRE', 24, 200, 22, '#8e98b0', 'left', 600); g.fillStyle = 'rgba(255,255,255,.12)'; g.fillRect(24, 216, 112, 12); g.fillStyle = d.tyre > 0.85 ? '#ff4a48' : '#a6f08a'; g.fillRect(24, 216, 112 * clamp(d.tyre, 0, 1), 12);
    },
    mid(d) { // the radio, with whatever is really playing
      const x = SPLIT, w = CW - SPLIT; g.fillStyle = '#07080d'; g.fillRect(x, 0, w, CH); const L = d.levels, n = 20; for (let i = 0; i < n; i++) { const v = L ? L[Math.floor((i / n) * L.length)] : 0, k = Math.max(1, Math.round(v * 11)); for (let j = 0; j < 11; j++) { g.fillStyle = j < k ? (j > 8 ? '#ff4a48' : d.line) : 'rgba(255,255,255,.06)'; g.fillRect(x + 22 + i * 17, 158 - j * 12, 13, 8); } }
      T(d.track || 'Radio', x + 22, 194, 34, '#fff', 'left'); T(SAY[d.radio] || SAY.off, x + 22, 226, 22, '#8e98b0', 'left', 600);
    },
    pods(d) { g.fillStyle = '#050506'; g.fillRect(SPLIT, 0, CW - SPLIT, CH); const ink = '#ffb25a'; gauge(SPLIT + 64, 64, 60, d.nos, 4, 1, ink, 0, '#ff5a1f'); gauge(SPLIT + 192, 64, 60, d.tyre, 4, 0.85, ink, 0, '#ff5a1f'); gauge(SPLIT + 320, 64, 60, d.load, 4, 0.9, ink, 0, '#ff5a1f'); T('NOS', SPLIT + 64, 104, 18, ink); T('TYRE', SPLIT + 192, 104, 18, ink); T('TURBO', SPLIT + 320, 104, 18, ink);
      g.fillStyle = '#1d1206'; g.fillRect(SPLIT + 8, 164, 368, 84); T(d.radio === 'waiting' ? SAY.waiting : d.radio === 'playing' ? d.track : SAY.off, SPLIT + 20, 192, 32, '#ffcf8a', 'left'); const L = d.levels; for (let i = 0; i < 24; i++) { const v = L ? L[Math.floor((i / 24) * L.length)] : 0.03; g.fillStyle = '#ff8a3c'; g.fillRect(SPLIT + 20 + i * 14.6, 242 - v * 28, 11, v * 28 + 2); } },
  };
  const SAY = { playing: 'now playing', waiting: 'Press N to play', off: 'Music off. N to play' }; // the same words as the strip on the screen, Radio.jsx
  return { tex, draw(style, d) { if (style === 'gt') { paint.gt(d); paint.mid(d); } else if (style === 'box') { paint.box(d); paint.pods(d); } else paint.bike(d); tex.needsUpdate = true; }, dispose() { tex.dispose(); } };
}

// ---------------------------------------------------------------- everything together
const NEON = ['#ff2f7a', '#28d7ff', '#ff8a2a', '#b45cff', '#ff4a3a', '#35ffc0'].map((h) => new THREE.Color(h));
const hash = (n) => { const s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s); };
/** the colour of the signs beside the road at s: a slow run of tubes, one after another. o = which side */
export function neonAt(s, o, u) { const f = s / 17 + o, i = Math.floor(f), t = f - i, n = t * t * (3 - 2 * t), A = hash(i + o), C = hash(i + 1 + o); u.copy(NEON[Math.floor(hash(i * 1.7 + o) * 5.99)]).multiplyScalar(Math.max(0, A * 1.5 - 0.5) * (1 - n)); tmp.copy(NEON[Math.floor(hash((i + 1) * 1.7 + o) * 5.99)]).multiplyScalar(Math.max(0, C * 1.5 - 0.5) * n); return u.add(tmp).multiplyScalar(0.42); }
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
  const mat = cabinMaterial(), M = mat.uniforms, dials = createDials(), rear = { rt: null, cam: new THREE.PerspectiveCamera(20, 4.2, 0.2, 700), on: 0, n: 0 };
  const dialM = new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { map: { value: dials.tex }, uK: { value: 1.05 } }, vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'uniform sampler2D map; uniform float uK; varying vec2 vUv; void main(){ vec3 c = texture2D(map, vUv).rgb; gl_FragColor = vec4(c * uK + c * c * .35 + .0025, 1.); }' });
  const mirM = new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { map: { value: null }, uOn: { value: 0 }, uWay: { value: new THREE.Vector4() }, uLampC: { value: new THREE.Color() }, uFog: U.uFog, uFogTop: U.uFogTop }, vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: `uniform sampler2D map; uniform float uOn; uniform vec4 uWay; uniform vec3 uFog, uFogTop, uLampC; varying vec2 vUv;
    float h(vec2 p){ p = fract(p * vec2(.1031, .1130)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); } ${BEHIND}
    void main(){ vec3 c = uOn > .5 ? texture2D(map, vec2(1. - vUv.x, vUv.y)).rgb * .92 + vec3(.004, .005, .008) : behind(vec2(1. - vUv.x, vUv.y)); if (!(c.r + c.g + c.b < 1e3)) c = vec3(0.); gl_FragColor = vec4(c, 1.); }` });
  const gM = glassMaterial(), gS = glassMaterial({ side: true });
  const armG = (() => { const a = new Mesh(); a.tube([[0, 0, 0, 0.78, 0.78], [0, 0, 0.15, 0.98, 0.98], [0, 0, 0.5, 1.12, 1.1], [0, 0, 1, 1.5, 1.45]], SLEEVE, 10, 14); return a.build(); })();
  const charmG = (() => { const a = new Mesh(); a.tube([[0, 0, 0, 0.0012, 0.0012], [0, -0.055, 0, 0.0012, 0.0012]], STITCH, 2, 5); a.box(0, -0.078, 0, 0.026, 0.044, 0.007, BODY); a.box(0, -0.066, 0.0005, 0.027, 0.004, 0.0075, STITCH); a.box(0, -0.084, 0.0042, 0.012, 0.02, 0.001, LINING); a.tube([[0, -0.1, 0, 0.002, 0.002], [0, -0.13, 0, 0.005, 0.005]], STITCH, 3, 7); return a.build(); })();
  const mesh = (g, m, p = root) => { const o = new THREE.Mesh(g, m); o.frustumCulled = false; p.add(o); return o; };
  let cab = null, D = SEATS.wedge, kind = '', bonnetMat = null, paint = null; const made = {}, wheel = new THREE.Group(), arms = [0, 1].map(() => mesh(armG, mat)), charm = mesh(charmG, mat); root.add(wheel);
  const shell = mesh(armG, mat), wheelM = mesh(armG, mat, wheel), scr = mesh(armG, dialM), mir = mesh(armG, mirM), glass = mesh(armG, gM), glassS = mesh(armG, gS), bonnet = mesh(armG, mat); glass.renderOrder = 5; glassS.renderOrder = 4; bonnet.renderOrder = -5;
  function build(k, G) {
    if (made[k]) return made[k]; const S = SEATS[k], c = S.bike ? buildSaddle(S) : buildCabin(S, k === 'vespera');
    // the bonnet is the car's own: every triangle ahead of the screen
    const P = G.attributes.position, I = G.index.array, keep = []; for (let i = 0; i < I.length; i += 3) { let ok = true; for (let j = 0; j < 3; j++) { const q = I[i + j], x = Math.abs(P.getX(q)), y = P.getY(q), z = P.getZ(q); if (z > S.cut || (S.bike && ((x > 0.2 && y > 0.8 && z > -0.62) || (S.bike && G.attributes.aS.getX(q) === 3 && z < -0.25 && y > 0.8)))) { ok = false; break; } } if (ok) keep.push(I[i], I[i + 1], I[i + 2]); }
    const b = new THREE.BufferGeometry(); for (const n of ['position', 'normal', 'aS']) b.setAttribute(n, G.attributes[n]); b.setIndex(keep); c.bonnet = b; return (made[k] = c);
  }
  const head = { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, look: 0, roll: 0 }, v = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3(), q = new THREE.Quaternion(), q2 = new THREE.Quaternion(), e = new THREE.Euler(0, 0, 0, 'YXZ'), m4 = new THREE.Matrix4(), inv = new THREE.Matrix4(), Z = new THREE.Vector3(0, 0, 1), data = { nos: 0, tyre: 0.5, load: 0, gear: 1, speed: 0, rpm: 0, unit: 'km/h', shift: 0, nosOn: false, t: 0, line: '#fff', track: '', levels: null };
  const sway = { a: 0, v: 0, b: 0, w: 0 }; let flow = 0, wipeT = 9, wet = 0, frame = 0, turn = 0, flash = 0;

  return {
    scene, camera, root, rear, SEATS,
    /** which seat, whose paint */
    fit(me, k, p) { D = SEATS[k] || SEATS.wedge; if (kind !== k) { kind = k; cab = build(k, me.body.children[0].geometry); shell.geometry = cab.shell; wheelM.geometry = cab.wheel; scr.geometry = cab.screens; mir.geometry = cab.mirrors; bonnet.geometry = cab.bonnet; glass.geometry = cab.glass[0]; glassS.visible = !!cab.glass[1]; if (cab.glass[1]) glassS.geometry = cab.glass[1]; charm.visible = !!cab.charm; gM.uniforms.uSq.value = D.sq ?? (k === 'wedge' ? 0.42 : k === 'yoru' ? 0.6 : 0.8); gM.uniforms.uW.value = cab.wipers || [new THREE.Vector4(), new THREE.Vector4()]; M.uRoof.value.set(D.roof, D.head[1] - 0.02, D.wt, D.head[0]); M.uDash.value.set(...cab.dash, 1); }
      bonnet.material = bonnetMat = me.mat; if (paint !== p) { paint = p; dressCabin(mat, p, D.style); } else dressCabin(mat, p, D.style); M.uDashC.value.set(D.style === 'box' ? '#ffb469' : '#c4d8ff'); },
    /** the lens in the driver's head: writes the world camera. look = where the road goes, in radians */
    look(cam, me, B, look, dt, { full = true, shake = 0, buzz = 0, first = false, t = 0 } = {}) {
      const k = first ? 1 : 1 - Math.exp(-dt * 5), lat = clamp(B.lat / 26, -1.3, 1.3), lon = clamp(B.long / 30, -1.2, 0.7), bike = !!D.bike;
      const tx = full ? -lat * (bike ? 0.02 : 0.05) : 0, tz = full ? (lon < 0 ? lon * 0.075 : lon * 0.05) : 0, ty = full ? (lon < 0 ? lon * 0.018 : 0) - Math.abs(lat) * 0.008 + B.heave * 0.6 : 0;
      if (first) { head.x = tx; head.y = ty; head.z = tz; head.vx = head.vy = head.vz = 0; head.look = look; head.roll = 0; } else for (let n = 0, h = Math.min(dt, 0.05) / 2; n < 2; n++) { head.vx += (95 * (tx - head.x) - 13 * head.vx) * h; head.vy += (140 * (ty - head.y) - 15 * head.vy) * h; head.vz += (95 * (tz - head.z) - 13 * head.vz) * h; head.x += head.vx * h; head.y += head.vy * h; head.z += head.vz * h; }
      head.look += (look - head.look) * k; head.roll += ((full ? lat * 0.03 : 0) - head.roll) * k;
      const jx = (Math.sin(t * 61) + Math.sin(t * 37.3)) * (shake * 0.02 + buzz * 0.12), jy = (Math.sin(t * 53.7) + Math.sin(t * 83)) * (shake * 0.024 + buzz * 0.12);
      me.root.updateMatrixWorld(); v.set(D.eye[0] + head.x + jx, D.eye[1] + head.y + jy, D.eye[2] + head.z).applyMatrix4(me.body.matrixWorld); cam.position.copy(v);
      me.root.getWorldQuaternion(q); me.body.getWorldQuaternion(q2); q.slerp(q2, 0.45); q.multiply(q2.setFromEuler(e.set(-D.tip - (lon < 0 ? lon * 0.03 : lon * 0.012), -head.look, (bike ? (me.leanNow || 0) * 0.5 : 0) - head.roll, 'YXZ'))); cam.quaternion.copy(q);
    },
    /** every frame while you sit in it. info: { B, S, steer, dt, unit, rain, tunnel, lamps: [[x,y,z,k]] world, lampC, neon 0..1, s, radio } */
    update(me, cam, info) {
      const { B, S, dt } = info, bike = !!D.bike; frame++; root.matrix.copy(me.body.matrixWorld); root.matrixWorldNeedsUpdate = true; inv.copy(me.body.matrixWorld).invert();
      M.uCarP.value.setFromMatrixPosition(me.body.matrixWorld); M.uCarR.value.setFromMatrix4(inv); M.uEye.value.copy(cam.position).applyMatrix4(inv);
      // hands and wheel
      const want = clamp(info.steer, -1, 1) * (bike ? 0.16 : 0.6); turn += (want - turn) * (dt ? 1 - Math.exp(-dt * 16) : 1);
      if (bike) { wheel.position.set(...cab.pivot); wheel.rotation.set(-0.42, 0, 0); wheel.rotateY(-turn); } else { wheel.position.set(...D.wheel); wheel.rotation.set(-D.tilt, 0, 0); wheel.rotateZ(-turn); }
      wheel.updateMatrix(); for (let i = 0; i < 2; i++) { a.copy(cab.wrists[i]).applyMatrix4(wheel.matrix); b.copy(cab.elbows[i]); if (!bike) { b.x += clamp(a.x - b.x, -0.25, 0.25) * 0.35; b.y += (a.y - cab.elbows[i].y) * 0.3; } b.sub(a); const l = b.length(); arms[i].position.copy(a); arms[i].quaternion.setFromUnitVectors(Z, b.divideScalar(l)); arms[i].scale.set(cab.arm, cab.arm, l); }
      if (cab.charm) { const h = Math.min(dt, 0.05); for (let n = 0; n < 2; n++) { sway.v += (-60 * sway.a - 1.6 * sway.v + B.lat * 1.5) * h * 0.5; sway.a += sway.v * h * 0.5; sway.w += (-60 * sway.b - 1.6 * sway.w - B.long * 1.2) * h * 0.5; sway.b += sway.w * h * 0.5; } charm.position.set(...cab.charm); charm.rotation.set(clamp(sway.b, -1, 1), 0.35, clamp(-sway.a, -1.1, 1.1)); }
      // light: the lamps ahead in car space, and the signs on either side
      const L = M.uL.value; for (let i = 0; i < LIGHTS; i++) { const p = info.lamps[i]; if (!p) { L[i].set(0, 50, 0, 0); continue; } v.set(p[0], p[1], p[2]).applyMatrix4(inv); L[i].set(v.x, v.y, v.z, p[3]); } M.uLc.value.copy(info.lampC);
      if (!rear.on) { mirM.uniforms.uWay.value.set(info.s % 7980, info.half || 7, info.tunnel ? 1 : 0, clamp(info.neon, 0.2, 1.2)); mirM.uniforms.uLampC.value.copy(info.lampC); }
      M.uSideL.value.copy(info.neonL); M.uSideR.value.copy(info.neonR);
      flash += ((B.boosting || B.nosOn ? 1 : 0) - flash) * (1 - Math.exp(-dt * 8)); M.uFlash.value = flash;
      // rain on the glass
      wet += ((info.rain && !info.tunnel ? 1 : 0) - wet) * (1 - Math.exp(-dt * (info.tunnel ? 0.7 : 1.6))); const V = Math.abs(B.V), wind = clamp((V - 9) / 26, -0.35, 1.5); flow += wind * dt * 0.55; if (flow > 400) flow -= 400;
      const way = 0.52 - 0.12 * clamp(V / 70, 0, 1), cyc = info.rain && wet > 0.12 ? way * 2 + 0.35 : 0; wipeT += dt; if (cyc ? wipeT > cyc : wipeT > way * 2) wipeT = cyc ? 0 : way * 2; const ph = clamp(wipeT / way, 0, 2), tr = ph > 1 ? 2 - ph : ph;
      for (const g of [gM.uniforms, gS.uniforms]) { g.uRain.value = wet; g.uDir.value = wind < 0 ? -1 : 1; g.uTint.value.copy(M.uSideL.value).add(M.uSideR.value).multiplyScalar(0.5).add(U.uAmb.value); g.uLc.value.copy(info.lampC); } gM.uniforms.uFlow.value = flow; gS.uniforms.uFlow.value = flow * 1.4; gM.uniforms.uWipe.value.set(wipeT, cyc && !bike ? 1 : 0, way, cyc || 2); gM.uniforms.uAng.value = 0.5 - 0.5 * Math.cos(tr * Math.PI);
      { const p = L[0], ey = M.uEye.value, G = gM.uniforms.uGlare.value; v.set(p.x - ey.x, p.y - ey.y, p.z - ey.z); const nz = D.head[0] - D.base[0], ny = -(D.head[1] - D.base[1]), dn = v.y * -ny + v.z * nz * -1; void dn; const den = v.y * (D.head[1] - D.base[1]) - v.z * (D.head[0] - D.base[0]), num = (D.base[0] - ey.y) * (D.head[1] - D.base[1]) - (D.base[1] - ey.z) * (D.head[0] - D.base[0]), t = Math.abs(den) > 1e-4 ? num / den : -1; if (t > 0 && p.w > 0) { const y = ey.y + v.y * t; G.set(ey.x + v.x * t, ((y - D.base[0]) / (D.head[0] - D.base[0])) * cab.slope, 1.4 * p.w * clamp(1 - Math.abs(v.z) / 70, 0, 1), 0); } else G.z *= 0.9; }
      // dials, thirty times a second at most
      if (frame % (info.lite ? 3 : 2) === 0 || dt === 0 || frame < 3) { const d = data; d.rpm = clamp(B.rpm, 0, 1.02); d.gear = B.V < -0.3 ? 'R' : B.gear; d.speed = Math.round(Math.abs(B.V) * (info.unit === 'mph' ? 2.23694 : 3.6)); d.unit = info.unit === 'mph' ? 'mph' : 'km/h'; d.nos = B.nos ?? S.boost ?? 0; d.nosOn = !!(B.nosOn ?? B.boosting); d.shift = B.shiftWin ?? 0; d.tyre = B.tyre ?? 0.55; d.load += (clamp(B.throttle * (0.35 + 0.65 * B.rpm), 0, 1) - d.load) * 0.3; d.t = U.uTime.value; d.line = paint.line || '#fff'; d.track = info.radio?.name || ''; d.radio = info.radio?.state || 'off'; d.levels = info.radio?.levels || null; dials.draw(D.style, d); }
      camera.position.copy(cam.position); camera.quaternion.copy(cam.quaternion);
    },
    /** same lens as the world camera, but it may look at things two centimetres away */
    sync(cam) { camera.fov = cam.fov; camera.aspect = cam.aspect; camera.updateProjectionMatrix(); camera.updateMatrixWorld(); },
    sizeRear(k) { rear.on = k; mirM.uniforms.uOn.value = k ? 1 : 0; if (!k) { rear.rt?.dispose(); rear.rt = null; return; } const w = k > 0.4 ? 768 : 480, h = Math.round(w / 4.2); if (!rear.rt) rear.rt = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, samples: k > 0.4 ? 4 : 0 }); else rear.rt.setSize(w, h); mirM.uniforms.map.value = rear.rt.texture; },
    /** aims the lens that looks back */
    aimRear(me) { const c = rear.cam; v.set(0, D.bike ? 1.3 : D.eye[1] + 0.1, 0.9).applyMatrix4(me.root.matrixWorld); c.position.copy(v); me.root.getWorldQuaternion(q); c.quaternion.copy(q).multiply(q2.setFromEuler(e.set(-0.045, Math.PI, 0))); if (D.bike) c.quaternion.multiply(q2.setFromEuler(e.set(0, 0, -(me.leanNow || 0) * 0.6))); c.updateMatrixWorld(); return c; },
    draw(target, world) { const u = [gM.uniforms, gS.uniforms]; for (const g of u) { g.tWorld.value = world.texture; g.uRes.value.set(world.width, world.height); } renderer.setRenderTarget(target); renderer.clearDepth(); renderer.render(scene, camera); },
    precompile(me, k, p) { this.fit(me, k, p); return renderer.compile(scene, camera); },
    dispose() { for (const c of Object.values(made)) { c.shell.dispose(); c.wheel.dispose(); c.screens.dispose(); c.mirrors.dispose(); c.bonnet.dispose(); c.glass.forEach((g) => g.dispose()); } armG.dispose(); charmG.dispose(); mat.dispose(); dialM.dispose(); mirM.dispose(); gM.dispose(); gS.dispose(); dials.dispose(); rear.rt?.dispose(); },
  };
}
const tmp = new THREE.Color();

/** the step in the picture chain that lays the cabin over the world */
export class CockpitPass extends Pass {
  constructor(get) { super(); this.get = get; this.enabled = false; this.needsSwap = true; this.q = new FullScreenQuad(new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { t: { value: null } }, vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader: 'uniform sampler2D t; varying vec2 vUv; void main(){ gl_FragColor = texture2D(t, vUv); }' })); }
  render(r, write, read) { const was = r.autoClear; r.autoClear = false; r.setRenderTarget(write); r.clear(); this.q.material.uniforms.t.value = read.texture; this.q.render(r); this.get()?.draw(write, read); r.autoClear = was; }
  dispose() { this.q.material.dispose(); this.q.dispose(); }
}
