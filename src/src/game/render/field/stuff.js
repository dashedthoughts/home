// What the places of the light world are made of. Two materials, the same for all of them, so the card learns two shaders and no more:
//   new Solid()           collects blocks, slabs and single faces.  .prism({ poly, y0, y1, up, foot, kind, seed })  .box(...)  .face([4 points], { ... })  .geometry()
//   solidStuff(o)         dark matter: 0 black glass · 1 washed concrete · 2 brushed red steel · 3 the blue board of the old plain · 4 dead black. o.lit = the light of the place, that lies on whatever stands low
//   ribbons(lines) + lineStuff(o)   lines of light, [p, q, width in metres, colour, strength]: white in the core, never thinner than a point of the picture, only paler
// Metres, y up. With every line switched off all of it still stands there, dark against the haze.
import * as THREE from 'three';
import { COMMON, U } from '../lib.js';

const frac = (x) => x - Math.floor(x); export const rnd = (n) => frac(Math.sin(n * 127.1 + 3.7) * 43758.5453);
export const KIND = { glass: 0, concrete: 1, red: 2, blue: 3, dead: 4 };

export class Solid {
  p = []; n = []; k = []; m = []; i = []; own = 0; o = []; // own: a number of the block that is being built (aO), for whoever moves blocks
  /** four points, counter-clockwise seen from outside. foot: the height it is measured from · lamp: how much light of a line close by lies on it, one number or one for every corner · along: metres already behind it on the wall */
  face(q, { kind = 0, seed = 0.5, foot = q[0][1], lamp = 0, along = 0, shade = 1 } = {}) {
    const [A, B, C, D] = q, u = [C[0] - A[0], C[1] - A[1], C[2] - A[2]], v = [D[0] - B[0], D[1] - B[1], D[2] - B[2]], n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...n) || 1, w = Math.hypot(B[0] - A[0], B[1] - A[1], B[2] - A[2]), o = this.p.length / 3, flat = Math.abs(n[1]) > l * 0.8;
    for (const [j, c] of q.entries()) { this.p.push(c[0], c[1], c[2]); this.n.push(n[0] / l, n[1] / l, n[2] / l); this.k.push(along + (j === 1 || j === 2 ? w : 0), c[1] - foot, flat ? -1 : w, kind + Math.min(0.98, seed * 0.98)); this.m.push(Array.isArray(lamp) ? lamp[j] : lamp, shade); this.o.push(this.own); }
    this.i.push(o, o + 1, o + 2, o, o + 2, o + 3); return this;
  }
  /** an upright body over an outline [[x, z]..], the way plan.js writes it. up: another outline at its top. y1: one height, or one for every corner */
  prism({ poly, y0, y1, up = poly, foot = y0, kind = 0, seed = 0.5, lamp = 0, lid = true, base = false }) {
    let a = 0; const n = poly.length, Y = (i) => (Array.isArray(y1) ? y1[turn ? n - 1 - i : i] : y1), area = poly.reduce((s, v, i) => s + v[0] * poly[(i + 1) % n][1] - poly[(i + 1) % n][0] * v[1], 0), turn = area > 0, P = turn ? [...poly].reverse() : poly, T = turn ? [...up].reverse() : up;
    for (let i = 0; i < n; i++) { const j = (i + 1) % n, l = Math.hypot(P[j][0] - P[i][0], P[j][1] - P[i][1]); this.face([[P[i][0], y0, P[i][1]], [P[j][0], y0, P[j][1]], [T[j][0], Y(j), T[j][1]], [T[i][0], Y(i), T[i][1]]], { kind, seed: frac(seed + (kind === 2 ? 0 : 0.07 * i)), foot, lamp, along: a }); a += l; }
    const cap = (Q, down) => { for (let i = 1; i + 1 < n; i += 2) { const q = [0, i, i + 1, Math.min(i + 2, n - 1)].map((v) => [Q[v][0], down ? y0 : Y(v), Q[v][1]]); this.face(down ? q.reverse() : q, { kind, seed, foot, lamp }); } }; if (lid) cap(T, false); if (base) cap(P, true); return this;
  }
  box(x0, x1, y0, y1, z0, z1, o = {}) { return this.prism({ poly: [[x0, z1], [x1, z1], [x1, z0], [x0, z0]], y0, y1, base: true, ...o }); }
  geometry() { const g = new THREE.BufferGeometry(); for (const [k, a, s] of [['position', this.p, 3], ['normal', this.n, 3], ['aK', this.k, 4], ['aM', this.m, 2], ...(this.o.some((v) => v) ? [['aO', this.o, 1]] : [])]) g.setAttribute(k, new THREE.Float32BufferAttribute(a, s)); g.setIndex(this.i); return g; }
}

/** which kind of dark a colour of plan.js means */
export const kindOf = (c) => (c[2] > 0.045 && c[2] > c[0] * 3 ? KIND.blue : c[0] > 0.045 && c[0] > c[1] * 4 ? KIND.red : c[0] > 0.03 ? KIND.concrete : c[2] < 0.006 ? KIND.dead : KIND.glass);
/** the bodies and sheets of one place as plan.js wrote them down. take(solid, i, S) may build one itself and return true */
export const bodies = (part, take) => { const g = building(part, take); let r; do r = g.next(); while (!r.done); return r.value; };
/** the same in small pieces, for whoever has a picture to draw in between */
export function* building(part, take = () => false) {
  const S = new Solid(); for (let i = 0; i < part.solids.length; i++) { const q = part.solids[i]; if (i % 24 === 23) yield; if (!take(q, i, S)) S.prism({ poly: q.poly, y0: q.y0, y1: q.y1, up: q.up || q.poly, kind: kindOf(q.c), seed: rnd(i + 0.5), base: q.kind === 'over' || q.kind === 'rush' }); }
  for (let i = 0; i < part.quads.length; i++) { const q = part.quads[i]; if (i % 200 === 199) yield; if (q.kind === 'sheet') continue; const ys = q.p.map((v) => v[1]), lo = Math.min(...ys), hi = Math.max(...ys), rail = hi - lo < 2.2; // a rail has its light lying on it: bright along the upper edge, gone below
    S.face(q.p, { kind: kindOf(q.c), seed: rnd(Math.floor(i / 6) + 0.3), foot: rail ? lo - 60 : lo, lamp: rail && hi - lo > 0.3 ? ys.map((y) => (y > lo + (hi - lo) * 0.6 ? 0.9 : 0)) : 0 }); } return S;
}

/** mist: [how strong, how high in metres, from how far off], the shining haze between the rows · warp: GLSL that may move a point `p` (its owner's own numbers in aM) before it is drawn · fire: how strongly a curtain of light on the plane z = 0 shines on it · uniforms: what warp needs */
export function solidStuff({ lit = '#bfe6ff', haze = 0.75, mist = [0.02, 16, 260], warp = '', head = '', fire = false, uniforms = {} } = {}) {
  return new THREE.ShaderMaterial({ defines: fire ? { FIRE: 1 } : {}, uniforms: { ...U, uLit: { value: new THREE.Color(lit) }, uPower: { value: 1 }, uHaze: { value: haze }, uMist: { value: new THREE.Vector3(...mist) }, ...uniforms },
    vertexShader: /* glsl */ `attribute vec4 aK; attribute vec2 aM; varying vec4 vK; varying vec2 vM; varying vec3 vP, vN, vL; ${head}
      void main(){ vec3 p = position; ${warp} vK = aK; vM = aM; vL = p; vN = mat3(modelMatrix) * normal; vec4 w = modelMatrix * vec4(p, 1.); vP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: /* glsl */ `${COMMON}
      varying vec4 vK; varying vec2 vM; varying vec3 vP, vN, vL; uniform vec3 uLit, uGasTc; uniform float uPower, uHaze; uniform vec3 uMist; uniform vec4 uGasT, uAirZ; ${head}
      // a joint between two plates: a dark line that is gone before it is thinner than a point of the picture
      float joint(float x, float step_, float w, float px){ return smoothstep(w + px, w, abs(fract(x / step_ + .5) - .5) * step_) * min(1., w / max(px, .001)) ; }
      void main(){
        float kind = floor(vK.w + .001), seed = vK.w - kind, D = length(cameraPosition - vP); vec3 n = normalize(vN), V = (cameraPosition - vP) / max(D, .01); if (!gl_FrontFacing) n = -n;
        float nv = clamp(dot(n, V), 0., 1.), px = max(length(fwidth(vP)) * .7, .002), flat_ = step(vK.z, -.5), side = 1. - flat_; vec2 at = flat_ > .5 ? vP.xz : vec2(vK.x, vK.y);
        vec3 sky = mix(uFog, uFogTop, .5), key = vec3(-.62, .47, .63), base = vec3(.012, .017, .02), sheen = vec3(1.); float gloss = 1., jn = 0., line_ = 0.;
        if (kind < .5) { jn = max(joint(at.x + seed * 5., 7.3, .05, px), joint(at.y, 11.2, .06, px)); vec2 c = floor(vec2((at.x + seed * 5.) / 7.3 + .5, at.y / 11.2 + .5)); base *= .7 + .6 * h21(c + seed * 40.); gloss = .8 + .5 * h21(c * 1.7 + seed * 9.); }
        else if (kind < 1.5) { base = vec3(.045, .050, .052) * (.62 + .5 * vn(vec2(at.x * .45 + seed * 30., at.y * .05)) + .22 * vn(at * 1.9)); base *= 1. - .35 * side * smoothstep(9., 0., vK.y); jn = max(joint(at.x, 4.8, .035, px), joint(at.y, 3.6, .035, px)); gloss = .22; }
        else if (kind < 2.5) { base = vec3(.075, .0062, .0042) * (.75 + .5 * seed); gloss = .3; }
        else if (kind < 3.5) { float tone = flat_ > .5 ? 1. : abs(n.x) > abs(n.z) ? .42 : .68; base = vec3(.05, .21, 1.) * .1 * tone * (.94 + .12 * (h21(floor(gl_FragCoord.xy / 2.)) - .5) * 2.); gloss = .1; }
        else { base = vec3(.004); gloss = .5; }
        vec3 R = reflect(-V, n), up = mix(uFog, uFogTop, clamp(R.y * 1.6 + .2, 0., 1.)); float F = .05 + .95 * spow(1. - nv, 5.), gl = spow(max(0., dot(n, normalize(key + V))), 22.);
        vec3 col = base * (sky * (1.5 + 3. * max(0., n.y)) + uFogTop * 6. * max(0., dot(n, key))) + (up * F * .6 + uFogTop * gl * .3) * gloss; if (kind > 2.5 && kind < 3.5) col += base * .55;
        // black glass and lacquer: the lit air at the horizon lies in every upright wall at the height of the eye, and the light of the tower as one long soft streak, on whichever wall looks its way
        if (kind < .5 || kind > 3.5) { vec2 to = uGasT.xy - vP.xz; float td = max(length(to), 1.); col += (uFog * exp(-abs(R.y) * 4.5) * (.07 + .8 * F) + uGasTc * 5. * spow(max(0., dot(normalize(R.xz + 1e-5), to / td)), 60.) * exp(-abs(R.y) * 1.6) * (.12 + .88 * F) * uAirZ.w) * side * gloss; }
        col *= mix(.34, 1., smoothstep(520., 90., D)); // from afar one dark thing before the haze, from near it is made of parts
        if (kind > 1.5 && kind < 2.5) { // brushed steel in sheets of 6 by 4. Every sheet is brushed upright or across, so the light on it is a long streak that slides as you pass, and leaps by a right angle from one sheet to the next
          vec2 cell = floor(at / vec2(6., 12.)); float h = h21(cell + floor(seed * 60.)), main_ = step(.5, fract(seed * 7.3)), turn = abs(main_ - step(.8, h21(cell * 1.3 + seed * 17.))); vec3 across = flat_ > .5 ? vec3(1., 0., 0.) : normalize(vec3(n.z, 0., -n.x) + 1e-5), high = flat_ > .5 ? vec3(0., 0., 1.) : vec3(0., 1., 0.), T = turn > .5 ? across : high, B = turn > .5 ? high : across;
          float fine = vn(turn > .5 ? vec2(at.x * .5, at.y * 30.) : vec2(at.x * 30., at.y * .5)); fine = mix(.5, fine, smoothstep(.022, .008, px)); T = normalize(T + n * (h - .5) * .05 + B * (fine - .5) * .05);
          float worn = vn(turn > .5 ? vec2(at.x * .035 + seed * 50., at.y * .55) : vec2(at.x * .55 + seed * 50., at.y * .035)), cloud = vn(at * .045 + seed * 31.); // long pale runs along the grain, and patches the size of a house
          vec3 l1 = normalize(vec3(0., -.5, 0.) + n * .7), l2 = normalize(key); float a1 = sq(dot(T, normalize(l1 + V))), a2 = sq(dot(T, normalize(l2 + V))), s1 = spow(max(0., 1. - a1), 26.) * max(0., .25 + dot(n, l1)), s2 = spow(max(0., 1. - a2), 22.) * max(0., .1 + dot(n, l2));
          col += (vec3(.62, .066, .036) * s1 * exp(-max(0., vK.y) / 30.) * .34 * uPower + vec3(.34, .042, .028) * s2 * .15) * (.7 + .6 * fine) * (.88 + .24 * h) * (.35 + 1.3 * worn * worn) * smoothstep(.12, .75, cloud) * 1.5; jn = max(joint(at.x, 6., .03, px), joint(at.y, 12., .04, px)); }
        col *= 1. - .75 * jn;
        col += uLit * uPower * (base * 1.5 + .004) * exp(-max(0., vK.y) / 9.) * .5 * (side + .15);           // the light of the road, on whatever stands low
        col += uLit * uPower * (base * 1.7 + .002) * vM.x * vM.x * exp(-D / 140.) * 1.4;
        #ifdef FIRE
        float gone = abs(vL.z), front = max(0., -sign(vL.z) * n.z) * .8 + .2 * max(0., -n.y) + .12; col += vec3(1., .34, .08) * (base * 9. + .012) * front * uPower * 7. / (4. + gone) * exp(-max(0., vL.y - 6.) / 60.) * exp(-max(0., -vL.y) / 26.);
        #endif
        col = landmark(col * vM.y, vP, uHaze); gl_FragColor = vec4(mix(col, uFog, min(.7, uMist.x * 11. * uPower) * (1. - exp(-sq(D / uMist.z))) * exp(-max(0., vK.y) / uMist.y)), 1.); // the further off, the more a foot stands in the haze. In the haze and never in more light than it has: whatever stands there is darker than the air behind it
      }` });
}

/** lines: [p, q, width, colour [r, g, b] or anything THREE.Color takes, strength, tag]. tag is the owner's own number (aW.w) */
export function ribbons(lines) {
  const n = lines.length, p = new Float32Array(n * 12), d = new Float32Array(n * 12), w = new Float32Array(n * 16), c = new Float32Array(n * 12), ix = new Uint32Array(n * 6), col = new THREE.Color();
  lines.forEach(([a, b, wide, hue, k = 1, tag = 0], i) => { const h = Array.isArray(hue) ? hue : col.set(hue).toArray(); for (let j = 0; j < 4; j++) { const e = j > 1 ? b : a, o = i * 4 + j; p.set(e, o * 3); d.set([b[0] - a[0], b[1] - a[1], b[2] - a[2]], o * 3); w.set([j % 2 ? 1 : -1, wide / 2, j > 1 ? 1 : 0, tag], o * 4); c.set([h[0] * k, h[1] * k, h[2] * k], o * 3); } const o = i * 4; ix.set([o, o + 1, o + 3, o, o + 3, o + 2], i * 6); });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('aD', new THREE.BufferAttribute(d, 3)); g.setAttribute('aW', new THREE.BufferAttribute(w, 4)); g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.setIndex(new THREE.BufferAttribute(ix, 1)); return g;
}
const DOT = { value: 1 / 1080 }; // the height of a point of the picture
export const measure = (renderer) => { const t = renderer.getRenderTarget(); DOT.value = 1 / (t ? t.height : renderer.domElement.height); };
/** far: from where to where a line fades away (metres) · warp / head / uniforms as above · paint: GLSL that may change `c`, the light of a line, knowing vT (along it, 0..1) and vTag */
export function lineStuff({ haze = 0.6, far = [2600, 3400], warp = '', paint = '', head = '', uniforms = {} } = {}) {
  return new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { ...U, uDot: DOT, uPower: { value: 1 }, uHaze: { value: haze }, uFar: { value: new THREE.Vector2(...far) }, ...uniforms },
    vertexShader: /* glsl */ `attribute vec3 aD, color; attribute vec4 aW; uniform float uDot; varying vec3 vP, vC; varying vec4 vW; varying float vT, vTag; ${head}
      void main(){ vec3 p = position; ${warp} vec4 w = modelMatrix * vec4(p, 1.); vec3 d = normalize(mat3(modelMatrix) * aD), V = cameraPosition - w.xyz; float D = length(V), px = 2. * D / projectionMatrix[1][1] * uDot, core = max(aW.y, px * .55), all_ = core + min(aW.y * 5. + px, 1.1); // the halo round it
        vec3 s = cross(d, V); float l = length(s); s = l > 1e-4 ? s / l : vec3(0., 1., 0.); vP = w.xyz; vC = color; vT = aW.z; vTag = aW.w; vW = vec4(aW.x * all_, core, aW.y / core, all_); gl_Position = projectionMatrix * viewMatrix * vec4(w.xyz + s * aW.x * all_ + d * (aW.z * 2. - 1.) * min(core * .5, .1) + V / max(D, .01) * min(.05 + D * .002, D * .2), 1.); }`,
    fragmentShader: /* glsl */ `${COMMON}
      varying vec3 vP, vC; varying vec4 vW; varying float vT, vTag; uniform float uPower, uHaze; uniform vec2 uFar; ${head}
      void main(){ float a = abs(vW.x), px = max(fwidth(vW.x), 1e-4), k = smoothstep(vW.y + px * .5, vW.y - px * .5, a) * vW.z, in_ = sq(clamp(1. - a / vW.y, 0., 1.)); vec3 c = vC; ${paint}
        c = c * (1.05 + .4 * in_) * k + vec3(.40, .48, .5) * in_ * k * max(c.r, max(c.g, c.b)) + c * .16 * sq(clamp(1. - a / vW.w, 0., 1.)) * vW.z; float D = length(cameraPosition - vP), f = 1. - exp(-sq(uFogD * D) - uFogD * D * .35); c *= .5 + .5 * smoothstep(8., 70., D); // beside you half as strong: the rider is the brightest thing near the lens
        gl_FragColor = vec4(c * uPower * (1. - f * uHaze) * smoothstep(uFar.y, uFar.x, D), 1.); }` });
}
/** a mesh that is drawn as a line of light: it asks the card how big a point of the picture is */
export function lineMesh(lines, o) { const m = new THREE.Mesh(ribbons(lines), lineStuff(o)); m.onBeforeRender = measure; m.renderOrder = 1; return m; }
/** the glow of a place on its own horizon: the inside of a wide drum, strongest at its foot. Whatever stands in front of it stands there dark. r: half axes, y: foot, high, k: how strong */
export function glow({ x, z, r: [a, b], y, high, colour, k }) {
  const g = new THREE.CylinderGeometry(1, 1, 1, 40, 1, true).translate(0, 0.5, 0).scale(a, high, b).translate(x, y, z); const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.BackSide, blending: THREE.AdditiveBlending, uniforms: { ...U, uC: { value: new THREE.Color(colour).multiplyScalar(k * 0.4) }, uY: { value: new THREE.Vector2(y, high) }, uO: { value: new THREE.Vector4(x, z, a, b) } },
    vertexShader: 'varying vec3 vP; void main(){ vec4 w = modelMatrix * vec4(position, 1.); vP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `${COMMON} varying vec3 vP; uniform vec3 uC; uniform vec2 uY; uniform vec4 uO; void main(){ float in_ = smoothstep(.9, .55, length((cameraPosition.xz - uO.xy) / uO.zw)); // whoever is far outside does not see it
      vec3 v = vP - cameraPosition; float far_ = length(v), h = clamp(v.y / far_ * (uO.z + uO.w) * .5 / uY.y + .06, 0., 1.), a = atan(vP.x - cameraPosition.x, vP.z - cameraPosition.z); gl_FragColor = vec4(in_ * smoothstep(120., 640., far_) * smoothstep(-.06, -.005, v.y / far_) * uC * exp(-h * 2.6) * sq(1. - h) * (.55 + .9 * vn(vec2(a * 5., 2.))) + (h21(gl_FragCoord.xy) - .5) / 500., 1.); }` })); m.renderOrder = -1; return m;
}
export const free = (group) => group.traverse((o) => { if (o.isMesh || o.isPoints) { o.geometry.dispose(); o.material.dispose(); } });
