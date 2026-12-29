// A crowd. makePeople(opts) fills a polygon (or takes a list) with up to several hundred people in two draw calls: the ones
// near the lens with faces, hands and folds, everyone else on a tenth of the triangles. They breathe, shift their weight, look about and
// thumb their phones; walkers put one foot in front of the other without sliding.
//
//   const crowd = makePeople({ polygon: [[x, z], ...], count: 400, facing: [x, z], rain: 1, walk: 0.15, quality: 'high' });
//   scene.add(crowd.group); crowd.update(t, dt, camera);
//
// opts: polygon | people [{ x, z, y?, h, kind?, top?, bottom?, accent? }]   where they are (h = rotation about y; 0 faces +z)
//       count, gap (metres between people), facing: angle | [x, z] | (x, z) => angle, spread (radians of disagreement)
//       rain 0..1 (how many umbrellas; left out, the crowd follows the weather: none in the dry, most of them up in the rain), walk 0..1 (how many are on the move), lanes [[[x, z], ...], ...] (where walkers go; else to and fro across the polygon)
//       y: number | (x, z) => height, near (metres of full detail), seed, quality 'high' | 'mid' | 'low', bright (0..2)
import * as THREE from 'three';
import { U } from '../../lib.js';
import { finish } from '../../batch.js';
import { woven } from '../../woven.js';
import { ask, order } from '../../shop.js';
import { LIFE, STREET, dice, clamp, count as tally } from './life-lib.js';
import { THIN } from '../../env.js';
import { CAST, FRAMES, LAYOUT, STRIDE, figure, bicycle, sample, hidden } from './figures.js';

const NAMES = Object.keys(CAST), IDX = Object.fromEntries(NAMES.map((n, i) => [n, i]));
export const KINDS = NAMES;

// ---------------------------------------------------------------- figures into textures, once per level
const baked = {};
const bake = (level) => (baked[level] ||= sheets(finish(poses(level)))), both = (quality) => [quality === 'high' ? 'near' : 'mid', 'far'];
/** pose everybody once, a few poses at a time: for a map that is built while somebody drives */
export function* posePeople({ quality = 'high' } = {}) { for (const level of both(quality)) if (!baked[level]) { const r = yield* order('people', [level], () => poses(level)); baked[level] ||= sheets(r); } }
/** they will be wanted: the workshop can begin (shop.js) */
export const askPeople = ({ quality = 'high' } = {}) => { for (const level of both(quality)) if (!baked[level]) ask('people', level); };
/** everybody at one level, as plain numbers */
export function* poses(level) {
  const L = LAYOUT[level], order = ['C', 'A', 'B', 'H'], start = {}, slots = []; let verts = 0; const index = [], aV = [], uv = [];
  for (const c of order) { start[c] = slots.length; const [R, S] = L.g[c]; for (let k = 0; k < L.n[c]; k++) { const s0 = verts, id = slots.length; slots.push([c, s0]); for (let i = 0; i < R; i++) for (let j = 0; j < S; j++) { aV.push(verts++, id, 0); uv.push(i / (R - 1), j / (S - 1)); } for (let i = 0; i < R - 1; i++) for (let j = 0; j < S - 1; j++) { const q = s0 + i * S + j; index.push(q, q + S, q + S + 1, q, q + S + 1, q + 1); } } }
  const NK = NAMES.length, H = NK * FRAMES, pos = new Uint16Array(verts * H * 4), nor = new Uint8Array(verts * H * 4), W = slots.length + 1, inf = new Float32Array(W * NK * 4), half = THREE.DataUtils.toHalfFloat;
  const P = new Float32Array(verts * 3), N = new Float32Array(verts * 3);
  for (const [k, name] of NAMES.entries()) {
    const c = CAST[name]; let bike = null;
    for (let f = 0; f < FRAMES; f++) {
      yield;
      if (c.bike && f) { const w = verts * 4; pos.copyWithin((k * FRAMES + f) * w, k * FRAMES * w, (k * FRAMES + 1) * w); nor.copyWithin((k * FRAMES + f) * w, k * FRAMES * w, (k * FRAMES + 1) * w); continue; }
      const parts = c.bike ? (bike ||= bicycle()) : figure(c.s, c.p(f / FRAMES)), used = { C: 0, A: 0, B: 0, H: 0 }; P.fill(0); N.fill(0);
      for (const p of parts) {
        if (used[p.cls] >= L.n[p.cls]) { used[p.cls]++; continue; }
        const id = start[p.cls] + used[p.cls]++, [cl, s0] = slots[id], [R, S] = L.g[cl]; sample(p, R, S, P, N, s0); if (id % 6 === 5) yield;
        if (!f) { const o = (k * W + id) * 4; inf[o] = p.slot; inf[o + 1] = p.kind; inf[o + 2] = 1; }
      }
      if (!f && parts.phone) inf.set(parts.phone, (k * W + W - 1) * 4);
      const o0 = (k * FRAMES + f) * verts * 4; for (let v = 0; v < verts; v++) { if (v % 600 === 599) yield; const o = o0 + v * 4, q = v * 3; pos[o] = half(P[q]); pos[o + 1] = half(P[q + 1]); pos[o + 2] = half(P[q + 2]); nor[o] = N[q] * 127 + 128; nor[o + 1] = N[q + 1] * 127 + 128; nor[o + 2] = N[q + 2] * 127 + 128; nor[o + 3] = f % 2 ? nor[o + 3 - verts * 4] : parts.bones ? hidden(parts.bones, P[q], P[q + 1], P[q + 2], N[q], N[q + 1], N[q + 2]) * 255 : 255; }
    }
  }
  return { verts, index: new Uint16Array(index), aV: new Float32Array(aV), uv: new Float32Array(uv), pos, nor, inf, H, W, NK };
}
/** and as pictures the card can read */
function sheets({ verts, index, aV, uv, pos, nor, inf, H, W, NK }) {
  const tex = (d, w, h, type) => { const t = new THREE.DataTexture(d, w, h, THREE.RGBAFormat, type); t.minFilter = t.magFilter = THREE.NearestFilter; t.generateMipmaps = false; t.needsUpdate = true; return t; };
  return { verts, tris: index.length / 3, index: new THREE.BufferAttribute(index, 1), aV: new THREE.BufferAttribute(aV, 3), uv: new THREE.BufferAttribute(uv, 2), tPos: tex(pos, verts, H, THREE.HalfFloatType), tNor: tex(nor, verts, H, THREE.UnsignedByteType), tInf: tex(inf, W, NK, THREE.FloatType), W };
}

const mats = {};
function crowdMaterial(level) {
  if (mats[level]) return mats[level];
  const B = bake(level);
  return (mats[level] = new THREE.ShaderMaterial({
    uniforms: { ...LIFE, tPos: { value: B.tPos }, tNor: { value: B.tNor }, tInf: { value: B.tInf } }, side: THREE.DoubleSide, transparent: true, depthWrite: true,
    defines: { FR: FRAMES, LAST: B.W - 1, ...(level === 'far' ? { FAR: 1 } : {}) },
    vertexShader: /* glsl */ `
      precision highp sampler2D; uniform sampler2D tPos, tNor, tInf; uniform float uTime;
      attribute vec4 iA, iB, iC; // x y z heading | who, phase, loops a second, height | top, bottom, accent, seed
      varying vec3 vN, vP, vC, vL; varying vec2 vUv; varying float vO; flat varying float vK; flat varying vec4 vPh; flat varying float vS; flat varying vec3 vAc;
      vec3 unpack(float f){ return pow(vec3(floor(f / 65536.), mod(floor(f / 256.), 256.), mod(f, 256.)) / 255., vec3(2.2)); }
      float hh(float p){ return fract(sin(p * 91.7) * 4375.85); }
      void main(){
        int who = int(iB.x + .5), id = int(position.x + .5), pt = int(position.y + .5);
        float ph = fract(iB.y + uTime * iB.z) * float(FR); int f0 = int(ph) % FR, f1 = (f0 + 1) % FR; float m = fract(ph);
        ivec2 a = ivec2(id, who * FR + f0), b = ivec2(id, who * FR + f1);
        vec4 inf = texelFetch(tInf, ivec2(pt, who), 0);
        if (inf.z < .5) { gl_Position = vec4(2., 2., 2., 1.); return; }
        vec3 p = mix(texelFetch(tPos, a, 0).xyz, texelFetch(tPos, b, 0).xyz, m), n = mix(texelFetch(tNor, a, 0).xyz, texelFetch(tNor, b, 0).xyz, m) * 255. / 127. - 128. / 127.;
        float sd = iC.w, g = .95 + .14 * hh(sd + 3.); vL = p; p *= vec3(iB.w * g, iB.w, iB.w * g);
        float c = cos(iA.w), s = sin(iA.w); mat3 R = mat3(c, 0., -s, 0., 1., 0., s, 0., c);
        vO = texelFetch(tNor, a, 0).a; vP = iA.xyz + R * p; vN = R * n; vUv = uv; vK = inf.y; vS = sd;
        vec3 top = unpack(iC.x), bot = unpack(iC.y), acc = unpack(iC.z); vAc = acc; int k = int(inf.x + .5);
        vec3 skin = mix(vec3(.62, .39, .27), vec3(.47, .27, .17), hh(sd)), hair = hh(sd + 7.) > .84 ? vec3(.12, .055, .025) : vec3(.014, .012, .013);
        vC = k == 0 ? skin : k == 1 ? hair : k == 2 ? top * .8 : k == 3 ? bot : k == 4 ? acc : k == 5 ? (hh(sd + 5.) > .72 ? vec3(.55) : vec3(.022, .018, .017)) : k == 6 ? vec3(.62) : k == 7 ? vec3(.016) : k == 8 ? vec3(.3) : mix(vec3(.03, .025, .025), hh(sd + 11.) > .6 ? vec3(.16, .085, .04) : bot, .7);
        vec4 q = texelFetch(tInf, ivec2(LAST, who), 0); vPh = vec4(iA.xyz + R * (q.xyz * iB.w), q.w * (.7 + .5 * hh(sd + 2.)));
        gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.); }`,
    fragmentShader: /* glsl */ `
      ${STREET}
      ${THIN}
      varying vec3 vN, vP, vC, vL; varying vec2 vUv; varying float vO; flat varying float vK; flat varying vec4 vPh; flat varying float vS; flat varying vec3 vAc;
      float seg(float x, float a, float w){ float e = fwidth(x) + .0015; return smoothstep(w + e, w - e * .5, abs(x - a)); }
      float g2(float a, float w){ a /= w; return exp(-a * a); }
      vec4 gOut; bool gBare = false; void shade(){ // the haze is laid over it at one place, in main() (vehicles.js)
        int k = int(vK + .5); vec3 V = normalize(cameraPosition - vP), n = normalize(vN); float d = length(cameraPosition - vP), A = 1.;
        if (k == 16) { float a = 1. - vUv.x; gOut = vec4(uFog * .1, .62 * a * a * (3. - 2. * a)); gBare = true; if (gOut.a < .01) discard; return; }
        if (k == 6) { // a phone: bright glass on the owner's side, a dark back
          bool face = dot(n, normalize(vPh.xyz - vP + 1e-4)) > 0. ; vec3 c = vUv.x > .1 && vUv.x < .6 ? vec3(.7, .85, 1.) * (.9 + .7 * vn(vL.xy * 60. + floor(uTime * .4 + vS * 7.))) : vec3(.02); gOut = vec4(c, 1.); return; }
        if (k == 17) { gOut = vec4(vec3(1., .95, .85) * 2.2, 1.); return; }
        if (k == 18) { gOut = vec4(vec3(1., .03, .04) * 1.6, 1.); return; }
        if (k == 4 || k == 5 || k == 11 || !gl_FrontFacing && k == 0) if (dot(n, V) < 0.) n = -n;
        Str s = street(vP); vec3 alb = vC; float gloss = .25, sh = .5, wrap = .25, fx = vUv.y - .5, u = vUv.x;
        #ifndef FAR
        float near = smoothstep(26., 7., d);
        if (k == 0 || k == 20 || k > 7 && k < 16) { // cloth hangs in folds, tighter where it bends
          vec2 q = vec2(vL.x * 9. + vL.z * 7. + vS * 9., vL.y * (k == 12 ? 3.4 : 5.) + vL.x * 5.); float e = .22, f0 = vn(q), fa = vn(q + vec2(e, 0.)) - f0, fb = vn(q + vec2(0., e)) - f0;
          n = normalize(n + (cross(vec3(0., 1., 0.), n) * fa * 2.1 + vec3(0., 1., 0.) * fb * 1.6) * near * (k == 8 ? .3 : 1.)); alb *= .74 + .5 * f0;
        }
        if (k == 20) { float q = vn(vec2(vUv.y * 17. + vS * 5., u * 1.3)), q2 = vn(vec2(vUv.y * 17. + vS * 5. + .3, u * 1.3)); n = normalize(n + cross(vec3(0., 1., 0.), n) * (q2 - q) * 2.6 * smoothstep(0., .6, u) * near); alb *= 1. - .3 * smoothstep(.45, .1, q) * u; }
        if (k == 19) { alb *= 1. - .4 * step(.45, u) * smoothstep(.3, .05, abs(fract(vUv.y * 8. + .5) - .5)) * near; k = 1; }
        if (k == 1 || k == 2) { wrap = .55; gloss = .3; sh = .35; }
        if (k == 2) { // a face, painted small: it only has to read as a person
          float w = abs(fx * 2.), el = u * 12.; // el: the rows of the skull. 7 is eye height
          float shade = g2(w - .2, .1) * g2(el - 7.15, .7); alb *= 1. - .26 * shade;
          float open = smoothstep(.0, .1, abs(fract(uTime * .21 + vS * 7.) - .5) * 2. - .02); // blink
          float eye = g2(w - .205, .055) * g2(el - 7.02, .2 * open + .05), iris = g2(w - .2, .032) * g2(el - 7.02, .22 * open + .04);
          alb = mix(alb, vec3(.5, .47, .45), eye * .3 * near); alb = mix(alb, vec3(.012), iris * near); alb = mix(alb, vec3(.02), g2(w - .21, .075) * g2(el - 7.42, .1) * near * .9); // eye, lash line
          alb = mix(alb, vec3(.03, .022, .02), g2(w - .23, .09) * g2(el - 8.25 + w * .6, .16) * .75 * near);
          alb = mix(alb, vC * vec3(.78, .36, .36), g2(w, .11) * g2(el - 3.75, .3) * .85); alb *= 1. - .45 * g2(w, .1) * g2(el - 3.72, .07) * near; // mouth
          alb *= 1. - .3 * g2(w - .035, .03) * g2(el - 4.75, .16) * near; alb = mix(alb, alb * vec3(1.08, .82, .8), g2(w - .36, .13) * g2(el - 5.2, 1.1) * .5); // nostrils, cheeks
          alb *= mix(.5, 1., smoothstep(0., 2.2, el));
        }
        if (k == 3) { float st = vn(vec2(vUv.y * 90. + vS * 9., u * 3.)); alb *= .6 + .8 * st; gloss = .42; sh = .5 + 1.1 * st * g2(u - .38, .16); n = normalize(n + (st - .5) * .35 * cross(n, vec3(0., 1., 0.))); }
        if (k == 9) { float q = fract(u * (vUv.x > 0. ? 6. : 6.)); n = normalize(n + vec3(0., 1., 0.) * (q - .5) * -.9); alb *= .7 + .5 * smoothstep(0., .2, q) * smoothstep(1., .8, q); gloss = .5; sh = .8; }
        if (k == 10) { // a jacket: shirt and tie in the opening, lapels, buttons
          float open = (u - .55) * .2, x = abs(fx), v = smoothstep(open + .004, open - .004, x) * step(.55, u), lap = smoothstep(open + .05, open + .042, x) * step(.55, u) * (1. - v);
          alb = mix(alb * (1. - .5 * seg(x, open + .045, .003) * step(.55, u)), vec3(.6), v); alb = mix(alb, vAc * .8 + .01, v * smoothstep(.017, .012, x - (u > .93 ? .008 : 0.)) * step(fract(vS * 5.3), .72)); alb *= 1. + .25 * lap;
          alb *= 1. - .6 * seg(fx, .006, .0022) * step(u, .55); alb = mix(alb, vec3(.01), step(length(vec2((fx - .018) * 3., u - .47)), .012) + step(length(vec2((fx - .018) * 3., u - .33)), .012));
        }
        if (k == 14) { alb *= 1. - .6 * seg(fx, .035, .0025) - .25 * seg(abs(fx), .09 - (u - .7) * .12, .004) * step(.7, u); float b = min(length(vec2((abs(fx - .005) - .04) * 3., mod(u - .1, .17) - .085)), 1.); alb = mix(alb, vec3(.03, .02, .015), step(b, .012) * step(u, .75)); float belt = seg(u, .33, .035); alb *= 1. - .45 * belt; }
        if (k == 15) { alb *= 1. - .5 * seg(abs(fx), .11 - .06 * smoothstep(.1, .4, u), .003) * step(u, .4) * step(.06, u); alb = mix(alb, vec3(.5), seg(abs(fx), .022, .0035) * step(.68, u) * step(u, .9)); alb *= 1. - .35 * seg(u, .05, .006); }
        if (k == 11) { float q = fract(vUv.y * 22.); alb *= .5 + .75 * q; n = normalize(n + cross(vec3(0., 1., 0.), n) * (q - .5) * .9); }
        if (k == 12) { alb *= 1. - .22 * seg(abs(fx), 0., .01); }
        if (k == 13) { if (u > .6) { alb = mix(vec3(.02, .022, .035), vec3(.5), step(.5, fract(vS * 3.7))); wrap = .25; } else { wrap = .5; gloss = .3; sh = .35; } }
        #else
        if (k == 2) { alb *= 1. - .5 * g2(abs(fx * 2.) - .2, .1) * g2(u - .58, .06); wrap = .5; }
        if (k == 10) alb = mix(alb, vec3(.5), step(abs(fx), (u - .55) * .2));
        #endif
        if (k == 7) { gloss = .7; sh = 1.; } if (k == 8) { gloss = .55; sh = .8; }
        vec3 L = lit(s, n, vP.y, wrap) * mix(vO, 1., k == 4 || k == 5 ? 1. : 0.);
        if (k == 1 || k == 2) L = mix(L, vec3(dot(L, vec3(.34))), .4); // faces keep some of their own colour under neon
        vec3 col;
        if (k == 4 || k == 5) { // umbrellas: light comes through the cloth, water stands on it
          float rib = abs(fract(vUv.y * 8.) - .5) * 2., rb = smoothstep(.9, .985, rib), drops = step(.86, h21(floor(vec2(vUv.y * 260. * (.2 + u), u * 46.)))) * smoothstep(14., 4., d);
          vec3 through = lit(s, -n, vP.y, .5); float edge = smoothstep(.955, .975, u);
          if (k == 4) { col = alb * (L * .8 + through * .75) * (1. - .35 * rb) + sheen(s, n, V, .65) * (1.1 + drops); col *= 1. - .4 * edge; }
          else { float f = spow(1. - abs(dot(n, V)), 2.5); A = clamp(.1 + .4 * f + .4 * rb * .8 + edge * .6 + drops * .22, 0., .92); col = vec3(.5) * (L + through) * (.16 + .5 * edge + .3 * rb + .25 * f) / A * .55 + sheen(s, n, V, .85) * (1.5 + 3. * drops) / max(A, .3); }
        } else {
          col = alb * L + sheen(s, n, V, gloss) * sh * vO;
          float rim = spow(1. - max(0., dot(n, V)), 3.); col += (s.cA * max(0., dot(-V, s.dA)) + s.cB * max(0., dot(-V, s.dB))) * rim * vO * (.12 + alb * .8) * uStreet; // lit from behind, edges burn
          col += vec3(1., .95, .85) * alb * headlight(vP, n) * 3.;
          col += alb * sunFall(vP, n, sunSeen(vP, n));               // SUN
          #if defined(LEAN) || defined(EARLY)
          #else
            if (uFxSkin > 0. && (k == 1 || k == 2 || k == 13)) { float bend = min(14., length(fwidth(n)) / max(length(fwidth(vP)), 1e-4)), o = vO * uFxSkin * smoothstep(30., 12., d); // skin: light goes in, wanders and comes out red a little way into the shadow
              col += alb * o * uStreet * (1. - .6 * uDay) * (s.cA * .62 * fleshed(dot(n, s.dA), bend) + s.cB * .42 * fleshed(dot(n, s.dB), bend)) * vec3(1., .55, .45);
              col += alb * o * uSunC * .5 * fleshed(dot(n, uSunD), bend) + alb * o * vec3(1., .3, .16) * headlight(vP, -n) * .5; }
          #endif
          if (vPh.w > 0.) { vec3 q = vPh.xyz - vP; float r2 = dot(q, q); col += vec3(.5, .72, 1.) * (alb + .01) * (max(0., dot(n, normalize(q))) * .75 + .25) * .085 / (r2 + .035) * vPh.w; } // the screen lights the face over it
          col *= mix(.45, 1., smoothstep(0., .5, vL.y));
        }
        gOut = vec4(col, A);
      }
      void main(){ shade(); if (!gBare) gOut.rgb = fogged(gOut.rgb, vP); gl_FragColor = gOut; }`,
  }));
}

// ---------------------------------------------------------------- what they wear
const LOOKS = {
  suit: { top: ['#15171d', '#1b2233', '#24262c', '#2b2f38', '#11131a', '#33302e'], bot: null, acc: ['#7a1420', '#1d3a78', '#3f4650', '#20563f', '#9a7a30'] },
  coat: { top: ['#17181c', '#8f6a42', '#2a3042', '#6d6558', '#3a3a3e', '#b8ab98', '#59202a', '#22262c', '#7c7f86', '#c9c2b6', '#2f4038', '#a34a3a'], bot: ['#101116', '#1c2130', '#2c2a2a'], acc: ['#a01c2a', '#c08a2a', '#2a5a8a', '#c9c2b6', '#36506a', '#8a3a5a'] },
  school: { top: ['#141a2c', '#1a1b22', '#232a3e'], bot: ['#2a3350', '#3c4250', '#4a2a34', '#2b2d33'], acc: ['#7a1420', '#1d3a78', '#a08a3a'] },
  casual: { top: ['#1a1b1f', '#c8c4bc', '#3c4636', '#5b2a34', '#28405e', '#8c8a86', '#9a7434', '#2c2f38', '#bdb9b1', '#7c3026', '#24484c', '#453f58', '#a88e88', '#33383f', '#17181c', '#22262e'], bot: ['#1a2030', '#26344e', '#17181b', '#4c4a42', '#6e6658', '#39424e', '#101114'], acc: ['#17181c', '#b8a888', '#c23a2e', '#2f6f8f', '#d8b23a', '#4a5a3a'] },
  elder: { top: ['#4a4a42', '#5a4a3a', '#3a4250', '#6a665c'], bot: ['#2a2a2c', '#3a3630', '#22262e'], acc: ['#4a4038', '#2c2f36', '#6a5a48'] },
  bike: { top: ['#111'], bot: ['#111'], acc: ['#b8bcc0', '#7a1f24', '#1f4a68', '#2c2f33', '#c7b48a', '#3a5a48'] },
};
const UMBS = ['#16181e', '#1b2440', '#b01c2c', '#d6a01e', '#176a78', '#7b2352', '#c8466a', '#2f6b3f', '#5a5e66', '#d9d2c4', '#3a3f9a'];
const pack = (h) => { const n = parseInt(h.slice(1).padEnd(6, '1'), 16); return n; };

const inside = (P, x, z) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [ax, az] = P[i], [bx, bz] = P[j]; if (az > z !== bz > z && x < ((bx - ax) * (z - az)) / (bz - az) + ax) c = !c; } return c; };
const turn = (a) => Math.atan2(Math.sin(a), Math.cos(a));

export function makePeople(opts = {}) {
  const { quality = 'high', seed = 1, spread = 0.5, gap = 0.62 } = opts, r = dice(seed * 7 + 3), list = [], live = opts.rain == null, rain = opts.rain ?? 1; let wet = null;
  const lvl = quality === 'high' ? 'near' : 'mid', NEAR = opts.near ?? (quality === 'high' ? 24 : quality === 'mid' ? 18 : 11), CAPN = quality === 'high' ? 110 : quality === 'mid' ? 60 : 24;
  const yAt = typeof opts.y === 'function' ? opts.y : () => opts.y || 0;
  const face = typeof opts.facing === 'function' ? opts.facing : Array.isArray(opts.facing) ? (x, z) => Math.atan2(opts.facing[0] - x, opts.facing[1] - z) : () => opts.facing || 0;
  const pool = (walk, rain) => { const o = []; for (const n of NAMES) { const c = CAST[n], w = !rain && c.s?.umb ? 0 : c.dry * (1 - rain) + c.wet * rain; if (w > 0 && !!c.walk === walk) for (let i = 0; i < Math.round(w * 10); i++) o.push(n); } return o; };
  const STAND = pool(false, rain), WALK = pool(true, rain), DRY = live && { false: pool(false, 0), true: pool(true, 0) };
  const addOne = (kind, x, z, h, o = {}) => {
    const c = CAST[kind] || CAST.phone, L = LOOKS[c.look], sd = r(), top = o.top || r.pick(L.top), p = { kind, k: IDX[kind] ?? IDX.phone, x, z, y: o.y ?? yAt(x, z), h, ph: r(), rate: c.walk ? 0 : 1 / (c.rate * r.in(0.85, 1.2)), sc: (c.s?.fem ? r.in(0.89, 0.985) : r.in(0.955, 1.055)) * (c.look === 'elder' ? 0.95 : 1), top: pack(top), bot: pack(o.bottom || (L.bot ? r.pick(L.bot) : top)), acc: pack(o.accent || (c.umb === 1 ? r.pick(UMBS) : r.pick(L.acc))), sd };
    if (c.bike) p.sc = 1; list.push(p);
    // whoever holds an umbrella in the rain is somebody else, standing in the same place, when it is dry
    if (DRY && c.s?.umb && !o.top && !o.dry) { list.pop(); const pool = DRY[!!c.walk], q = addOne(kind === 'pairA' ? 'talk' : pool[Math.floor(sd * pool.length)], x, z, h, { ...o, dry: 1 }); q.wear = [pick(q), pick(p)]; return q; }
    return p;
  };
  const pick = ({ kind, k, rate, sc, top, bot, acc }) => ({ kind, k, rate, sc, top, bot, acc });
  /** umbrellas up, or down */
  function weather() { const w = U.uWet.value > 0.9; if (!DRY || w === wet) return false; wet = w; for (const p of list) if (p.wear) Object.assign(p, p.wear[+w]); return true; }
  if (opts.people) for (const q of opts.people) { addOne(q.kind || r.pick(STAND), q.x, q.z, q.h ?? face(q.x, q.z), q); if (q.kind === 'cyclist') addOne('bicycle', q.x, q.z, q.h ?? 0, q); }
  const P = opts.polygon, want = opts.count ?? (P ? 200 : 0), walkers = [];
  if (P && want) {
    let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const [x, z] of P) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); }
    const grid = new Map(), key = (x, z) => `${Math.floor(x)},${Math.floor(z)}`, free = (x, z, g) => { for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const q of grid.get(key(x + i, z + j)) || []) if (Math.hypot(q[0] - x, q[1] - z) < g) return false; return true; }, mark = (x, z) => { const k = key(x, z); if (!grid.has(k)) grid.set(k, []); grid.get(k).push([x, z]); };
    const nWalk = Math.round(want * (opts.walk || 0)), nStand = want - nWalk;
    for (let tries = 0, n = 0; n < nStand && tries < want * 40; tries++) {
      const x = r.in(x0, x1), z = r.in(z0, z1), g = gap * (tries > want * 20 ? 0.8 : 1); if (!inside(P, x, z) || !free(x, z, g)) continue;
      const h = face(x, z) + (r() + r() - 1) * spread * 1.4, roll = r();
      if (roll < 0.03 + 0.09 * rain && nStand - n > 1) { const c = Math.cos(h), s = Math.sin(h), bx = x + c * 0.44, bz = z - s * 0.44; if (inside(P, bx, bz) && free(bx, bz, 0.34)) { addOne('pairA', x, z, h); addOne('pairB', bx, bz, h); mark(x, z); mark(bx, bz); n += 2; continue; } }
      if (roll > 0.985) { addOne('cyclist', x, z, h); addOne('bicycle', x, z, h).ph = 0; mark(x, z); mark(x + Math.sin(h) * 0.5, z + Math.cos(h) * 0.5); n++; continue; }
      if (roll > 0.9 && nStand - n > 1) { const a = r() * 6.28, bx = x + Math.sin(a) * 0.85, bz = z + Math.cos(a) * 0.85; if (inside(P, bx, bz) && free(bx, bz, gap * 0.9)) { addOne(rain > 0.5 ? r.pick(STAND) : 'talk', x, z, a + r.in(-0.3, 0.3)); addOne(r.pick(STAND), bx, bz, a + Math.PI + r.in(-0.4, 0.4)); mark(x, z); mark(bx, bz); n += 2; continue; } }
      addOne(r.pick(STAND), x, z, h); mark(x, z); n++;
    }
    // walkers go along given lanes, or to and fro across the polygon the long way, keeping left
    const lanes = opts.lanes || (() => { const out = [], long = x1 - x0 > z1 - z0; for (let i = 0; i < 26; i++) { const c = long ? z0 + ((i + 0.5) / 26) * (z1 - z0) : x0 + ((i + 0.5) / 26) * (x1 - x0), hit = []; let was = false; for (let j = 0; j <= 80; j++) { const q = (j / 80) * (long ? x1 - x0 : z1 - z0) + (long ? x0 : z0), pt = long ? [q, c] : [c, q], is = inside(P, pt[0], pt[1]); if (is !== was) hit.push(pt); was = is; } if (hit.length > 1 && Math.hypot(hit[1][0] - hit[0][0], hit[1][1] - hit[0][1]) > 3) out.push(i % 2 ? [hit[0], hit[1]] : [hit[1], hit[0]]); } return out; })();
    if (lanes.length) for (let i = 0; i < nWalk; i++) walkOn(r.pick(lanes));
  } else if (opts.lanes) for (let i = 0; i < want; i++) walkOn(r.pick(opts.lanes));
  function walkOn(lane) { const L = [0]; for (let i = 1; i < lane.length; i++) L.push(L[i - 1] + Math.hypot(lane[i][0] - lane[i - 1][0], lane[i][1] - lane[i - 1][1])); const p = addOne(r.pick(WALK), 0, 0, 0); p.w = { lane, L, len: L[L.length - 1], s: r() * L[L.length - 1], v: r.in(1.05, 1.55) * (CAST[p.kind].walk || 1), off: r.in(-0.45, 0.45) + 0.2, back: r() < (opts.lanes ? 0.5 : 0.15) }; p.dist = r() * STRIDE; step(p, 0); p.h = p.goal; walkers.push(p); }
  function step(p, dt) {
    const w = p.w; w.s += w.v * dt * (w.back ? -1 : 1); if (w.s > w.len) { w.s = w.len; w.back = true; } else if (w.s < 0) { w.s = 0; w.back = false; }
    let i = 0; while (i < w.L.length - 2 && w.s > w.L[i + 1]) i++; const a = w.lane[i], b = w.lane[i + 1], l = w.L[i + 1] - w.L[i] || 1, t = (w.s - w.L[i]) / l, dx = (b[0] - a[0]) / l, dz = (b[1] - a[1]) / l, g = w.back ? -1 : 1;
    const tx = a[0] + (b[0] - a[0]) * t + dz * w.off * g, tz = a[1] + (b[1] - a[1]) * t - dx * w.off * g; p.goal = Math.atan2(dx * g, dz * g);
    if (dt) { p.x += (tx - p.x) * Math.min(1, dt * 2.5) ; p.z += (tz - p.z) * Math.min(1, dt * 2.5); p.h += turn(p.goal - p.h) * Math.min(1, dt * 3.5); } else { p.x = tx; p.z = tz; }
    p.y = yAt(p.x, p.z); p.dist += w.v * dt; p.ph = (p.dist / (STRIDE * p.sc)) % 1;
  }

  const N = list.length, group = new THREE.Group(); group.name = 'people';
  const layer = (level) => {
    const B = bake(level), g = new THREE.InstancedBufferGeometry(); g.setIndex(B.index); g.setAttribute('position', B.aV); g.setAttribute('uv', B.uv);
    const at = woven(g, ['iA', 'iB', 'iC'], N); g.instanceCount = 0;
    const m = new THREE.Mesh(g, crowdMaterial(level)); m.frustumCulled = true; m.visible = false; group.add(m); return { m, g, at, n: 0 };
  };
  const near = layer(lvl), far = layer('far'); far.m.renderOrder = 4; near.m.renderOrder = 5; // after the ground's light pools, before the glows
  const ball = new THREE.Sphere(); { const b = new THREE.Box3(); for (const p of list) b.expandByPoint(new THREE.Vector3(p.x, p.y + 1, p.z)); if (N) b.getBoundingSphere(ball); ball.radius += walkers.length ? 3 : 1.6; near.g.boundingSphere = ball; far.g.boundingSphere = ball; }
  const eye = new THREE.Vector3(1e6, 0, 0), last = new THREE.Vector3(1e9, 0, 0), inv = new THREE.Matrix4(); let given = false, big = lvl; void big;
  far.m.onBeforeRender = near.m.onBeforeRender = (_r, _s, cam) => { if (!given && cam.isPerspectiveCamera) eye.setFromMatrixPosition(cam.matrixWorld).applyMatrix4(inv.copy(group.matrixWorld).invert()); }; // no camera handed in: remember who looked last
  const byDist = (a, b) => b.d - a.d;
  let lay = -1; // who stands where in the list the card has: as long as nobody changes places it can keep it
  function sort(fresh = false) { // far to near, so clear umbrellas show the people behind them
    const jump = last.distanceToSquared(eye) > 64; last.copy(eye); for (let i = 0; i < N; i++) { const p = list[i], x = p.x - eye.x, z = p.z - eye.z; p.d = Math.sqrt(x * x + z * z) + (p.kind === 'bicycle' ? 0.02 : 0); }
    if (jump) { list.sort(byDist); fresh = true; } else for (let i = 1; i < N; i++) { const p = list[i], d = p.d; let j = i - 1; if (list[j].d >= d) continue; fresh = true; for (; j >= 0 && list[j].d < d; j--) list[j + 1] = list[j]; list[j + 1] = p; } // from one picture to the next hardly anybody changes places: put right where they stand, without a new list
    let cut = N; while (cut > 0 && list[cut - 1].d < NEAR && N - cut < CAPN) cut--;
    if (!fresh && cut === lay) return; lay = cut; fill(far, 0, cut); fill(near, cut, N);
  }
  function fill(l, a, b) {
    l.n = b - a; l.g.instanceCount = l.n; l.m.visible = l.n > 0; if (!l.n) return; const D = l.at.data;
    for (let i = a, o = 0; i < b; i++, o += 12) { const p = list[i]; D[o] = p.x; D[o + 1] = p.y; D[o + 2] = p.z; D[o + 3] = p.h; D[o + 4] = p.k; D[o + 5] = p.ph; D[o + 6] = p.rate; D[o + 7] = p.sc; D[o + 8] = p.top; D[o + 9] = p.bot; D[o + 10] = p.acc; D[o + 11] = p.sd; }
    l.at.send(l.n);
  }
  weather(); sort(true);
  return {
    group, people: list,
    /** t seconds, dt seconds, eye: the camera (or its position). Without it the last camera that drew the crowd is used */
    update(t, dt = 0, cam = null) {
      if (cam) { given = true; const p = cam.isCamera ? cam.position : cam; eye.copy(p).applyMatrix4(inv.copy(group.matrixWorld).invert()); }
      if (walkers.length && dt > 0) for (const p of walkers) step(p, Math.min(dt, 0.1));
      const other = weather(), walked = walkers.length > 0 && dt > 0; if (other || walked || last.distanceToSquared(eye) > 0.25) sort(other || walked);
    },
    dispose() { near.g.dispose(); far.g.dispose(); group.removeFromParent(); },
    get stats() { return { people: N, near: near.n, far: far.n, ...tally(group), trisNear: bake(lvl).tris, trisFar: bake('far').tris }; },
  };
}
