// What a crash does to a car. The body itself is never touched: a car knows how badly it is hurt in eight places (the nose, four corners, two sides, the tail),
// and one function of those numbers, bend(), says where every point of the metal has gone. The vertex shader asks it for the points and the fragment shader asks it for
// the way the panel looks, dot by dot, so a fold is a straight sharp line whatever the points under it, and every layer of a panel goes with the others.
// No car is copied and nothing is worked out again for a blow: a blow is a few numbers.
//   everybody        folded metal, scratches down to the primer and the bare metal, dark lamps
//   the car you drive  also a second form of its body, cut along its seams: a bumper that hangs and comes off, a bonnet that springs up, mirrors, a wing, and what is behind them
//   phones           scratches and dark lamps
// Paint, scratches and folds are all counted in the car's own metres: forward is -z, right is +x.
import * as THREE from 'three';
import { order, patiently, waited } from './shop.js';

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), ease = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

// ---------------------------------------------------------------- the folding, in words both the graphics card and node understand (test/damage.test.mjs reads it as JavaScript)
// uDf, uDr = how deep the nose and the tail are pushed in on the left, in the middle and on the right, metres. uDs = how deep a door is, and where (left, then right)
// uDz = where the nose ends, from there to the front wheel's opening, and the same behind. uDw = where the corners are, and half the length of a dented side
export const BEND = /* glsl */ `
  float x = p.x, y = p.y, z = p.z, ux = 0., uy = 0., uz = 0., e = z < 0. ? -1. : 1.;
  vec4 C = z < 0. ? uDf : uDr;
  float room = z < 0. ? uDz.y : uDz.w, d = ((z < 0. ? uDz.x : uDz.z) - z) * e;
  if (d < room * 1.3 && C.x + C.y + C.z > 0.) {
    float X = x / uDw.x + .09 * tw(y * 1.7 + .2), c = X < 0. ? mix(C.y, C.x, min(-X, 1.)) : mix(C.y, C.z, min(X, 1.));
    float f = clamp(1. - d / room, 0., 1.), top = clamp((y - .4) / .16, 0., 1.), g = min(1., f * 1.7) * c * clamp((1.2 - y) * 5., 0., 1.); // a wing up there bends with its feet, it does not crumple
    uz = -e * c * f * clamp(1.2 - abs(y - .42) * .95, .45, 1.);
    ux = -sign(x) * max(0., abs(X) - .45) * c * f * .5;
    float a = room * (.42 + .2 * abs(X)), r = clamp(d < a ? d / a : (room * 1.3 - d) / (room * 1.3 - a), 0., 1.);
    uy = c * r * top * (z < 0. ? .5 : .3) + g * top * .13 * tw(d * 4.1 + .5 * tw(x * 1.5 + .3));
    uz += g * .12 * tw(x * 2.3 + .45 * tw(y * 2.6));
    ux += g * .12 * tw(y * 2.9 + z * 2.2);
  }
  float D = x < 0. ? uDs.x : uDs.z;
  if (D > 0. && abs(x) > .5) {
    float q = (z - (x < 0. ? uDs.y : uDs.w)) / uDw.y, v = y - .5, k = x < 0. ? 1. : -1., q2 = q * k; // a door struck once is a hollow with flat sides that meet in sharp lines at the spot, and a smaller one beside it on each side
    float t = min(min(min(1. - q2 * 1.05, 1. + q2 * 1.12 - v * .5), min(1. - v * 2.5, 1. + v * 2.75)), min(min(1.04 - q2 * .8 - v * 1.7, 1.02 + q2 * .55 + v * 2.1), min(1.05 + q2 * .9 - v * 1.5, 1.03 - q2 * .5 + v * 2.2)));
    float r = q2 - .3, w = v - .1, t2 = min(min(1. - r * 2.6 - w * .9, 1. + r * 2.2 + w * 1.6), min(1. - w * 4.6 + r * .6, 1. + w * 4.1 - r * 1.1)); r = q2 + .36; w = v + .11; t2 = max(t2, .85 * min(min(1. - r * 2.3 + w * 1.4, 1. + r * 2.7 - w * .8), min(1. - w * 4.4 - r * .9, 1. + w * 4.9 + r * .7)));
    ux -= sign(x) * D * clamp((abs(x) - .5) / .2, 0., 1.) * (.78 * clamp(t, 0., 1.) + .4 * clamp(t2, 0., 1.) * clamp(t * 4., 0., 1.));
  }`;
/** the same in JavaScript: u = the numbers by name, each { x, y, z, w }. For the tests, and nothing else */
export const bendIn = () => new Function('p', 'u', `const { abs, min, max, sign, floor } = Math, clamp = (v, a, b) => min(b, max(a, v)), mix = (a, b, t) => a + (b - a) * t, tw = (v) => 1 - 4 * abs(v - floor(v) - .5), { uDf, uDr, uDs, uDz, uDw } = u; ${BEND.replace(/\b(float|vec4) /g, 'let ')} return [ux, uy, uz];`);

/** what both shaders have to know */
export const DAMAGE_DECL = /* glsl */ `
  uniform float uHurt; uniform vec4 uDf, uDr, uDs, uDz, uDw, uOut; // uHurt: 0 = whole, 1 = scratches and lamps, 2 = folded too. uOut = how dark a lamp is: front left, front right, rear left, rear right
  float tw(float v){ return 1. - 4. * abs(fract(v) - .5); }
  vec3 bend(vec3 p){ ${BEND}
    return vec3(ux, uy, uz); }
  float lampOut(vec3 p){ return step(1.1, abs(p.z)) * smoothstep(.02, .16, abs(p.x)) * (p.z < 0. ? (p.x < 0. ? uOut.x : uOut.y) : (p.x < 0. ? uOut.z : uOut.w)); }`;
/** the vertex side: slot = aS without the piece it belongs to, which is counted in sixteens */
export const DAMAGE_VERT = /* glsl */ `
  uniform mat4 uPart[4]; uniform float uShow[10];`;
export const DAMAGE_MOVE = /* glsl */ `
  if (uHurt > 0. && dot(position, position) > .3) { // a wheel is drawn round its own middle, and no part of it is as far out as this
    if (uHurt > 1.5) pos += bend(position);
    if (piece > .5) { int j = int(piece + .5); if (uShow[j] < .5) pos = vec3(0., .4, 0.); else if (j < 5) { mat4 q = uPart[j - 1]; pos = (q * vec4(pos, 1.)).xyz; nrm = mat3(q) * nrm; } }
    if (vM.w > .001) { float o = lampOut(position); vM.w *= 1. - o; if (o > .5) { vM.w = -1.; vC = vC * .05 + .012; } } // no light behind a broken lamp
  }`;
/** the fragment side. n is turned with the metal; crack = where a fold is so sharp that the paint has jumped off it */
export const DAMAGE_FRAG = /* glsl */ `
  uniform vec4 uWearL, uWearR, uWearF, uWearB, uCrack[3]; uniform vec3 uRubC; uniform float uSoot; uniform mat4 modelMatrix;
  vec3 folded(vec3 p, vec3 n, out float crack){ crack = 0.;
    float e = max(.005, .7 * length(fwidth(p))); vec3 u = bend(p);
    if (dot(u, u) < 1e-9) return n; mat3 M = mat3(modelMatrix); vec3 m = n * M, g = vec3(0.), k = vec3(0.);
    // five looks round the point in one loop: the text of bend() is long, and Windows writes it out again for every place it is called from
    for (int i = 0, z = uHurt > 1.5 ? 5 : 0; i < z; i++) { vec3 o = i == 0 ? vec3(1., 0., 0.) : i == 1 ? vec3(0., 1., 0.) : i == 2 ? vec3(0., 0., 1.) : vec3(i == 3 ? -.8 : .8), v = bend(p + o * e) - u; if (i < 3) g += o * (dot(v, m) / e); else k += v; }
    crack = -dot(k, m) / e; // straight on both sides of a fold, so this is nothing anywhere else: more than 0 on a ridge, less in a valley
    return normalize(n - M * g); }
  // how worn the skin is here: along the flank by where it rubbed, on the ends by where it struck. The band at the height of a rail, and what stands out furthest goes first
  float wornAt(vec3 p, vec3 m){ float s = clamp((p.z / uDz.z + 1.) * 1.5, 0., 3.), X = clamp(p.x / uDw.x, -1., 1.) + 1.; vec4 W = p.x < 0. ? uWearL : uWearR;
    float side = s < 1. ? mix(W.x, W.y, s) : s < 2. ? mix(W.y, W.z, s - 1.) : mix(W.z, W.w, s - 2.); vec4 E = p.z < 0. ? uWearF : uWearB; float end = X < 1. ? mix(E.x, E.y, X) : mix(E.y, E.z, X - 1.);
    side *= smoothstep(.3, .65, abs(m.x)) * step(.5, abs(p.x)) * (.8 + .4 * smoothstep(uDw.z - .13, uDw.z - .02, abs(p.x))); end *= smoothstep(.3, .65, abs(m.z)) * smoothstep(1.4, 1.75, abs(p.z));
    float w = max(side, end); return w * smoothstep(.17 + .2 * w, .03 + .1 * w, abs(p.y - .47)); }`;
/** in main(), once the paint and its shine are known: what is left of them. body = 1 where this is a painted panel */
export const DAMAGE_PAINT = /* glsl */ `
  float worn = 0., bareK = 0.;
  if (uHurt > 0. && dot(vL, vL) > .3) { vec3 m = n * mat3(modelMatrix); float crack = 0.; if (uHurt > 1.5) n = folded(vL, n, crack);
    if (mt.y < .7) { float w = wornAt(vL, m), fy = fwidth(vL.y), al = abs(m.x) > abs(m.z) ? vL.z : vL.x, sd = vL.x < 0. ? 3.7 : 0.;
      if (w > .01) { // long strokes the way it slid: first the lacquer goes dull, then the primer shows, then the metal, and what it slid along leaves some of itself behind
        float y = vL.y + .02 * al * sin(sd + .6), a = vn(vec2(al * 1.3 + sd, y * 58.)), b = vn(vec2(al * 2.1 + sd + 5., y * 150. + 3.)), c = vn(vec2(al * 3.4 + sd, y * 13.)), dd = vn(vec2(al * 1.1 + 9., y * 290. + sd)); a = mix(a, .5, smoothstep(.3, .9, fy * 58.)); b = mix(b, .5, smoothstep(.3, .9, fy * 150.)); dd = mix(dd, .5, smoothstep(.3, .9, fy * 290.));
        float h = .02 + fy * 8., gate = w * (.55 + .9 * c), deepL = a * .5 + b * .5, hair = b * .45 + dd * .55; // gate: it comes in patches, not evenly. Gouges as wide as a finger, and hairlines beside them
        worn = smoothstep(.16, .5, gate) * (.55 + .45 * a); float prim = smoothstep(0., h, deepL - (.82 - .5 * gate)), hairs = smoothstep(0., h * 1.4, hair - (.86 - .42 * gate)), rub = smoothstep(0., .2, vn(vec2(al * 1.9 + 11. + sd, y * 37.)) * .6 + c * .4 - (.8 - .3 * w)); bareK = max(smoothstep(0., h, deepL - (.9 - .48 * gate)), hairs * smoothstep(.35, .75, gate) * .8);
        alb = mix(alb, alb * .62 + .035, worn * .7 * vK); alb = mix(alb, uRubC, rub * .6); alb = mix(alb, vec3(.075, .072, .07), max(prim, hairs * .7)); worn = max(worn * .8, max(prim, rub)); }
      float chip = vK * smoothstep(.12, .35, crack) * smoothstep(.55, .7, vn(vL.xy * 23. + vL.z * 19.)); bareK = max(bareK, chip);
      alb = mix(alb, vec3(.46, .47, .49) * (.65 + .7 * vn(vec2(al * 7., vL.y * 120.))), bareK);
      alb *= 1. - .45 * smoothstep(.04, .3, -crack); // the bottom of a fold is in its own shade
      mt.z *= 1. - max(worn, bareK); mt.y = mix(mt.y, .62, worn * (1. - bareK)); mt.y = mix(mt.y, .3, bareK); mt.x = mix(mt.x, .45, bareK * .8); }
    if (vL.z < -1.1 && uSoot > 0.) { float s = uSoot * smoothstep(.3, .85, m.y + .25 * vn(vL.xz * 7.)) * smoothstep(-1.2, -1.9, vL.z) * smoothstep(.25, .8, vn(vL.xz * vec2(5., 2.4)) * .7 + .45 * uSoot); alb *= 1. - .85 * s; mt.y = mix(mt.y, .7, s); }
    if (vM.w < -.5 || (mt.y < .03 && vK < .5 && lampOut(vL) > .5)) { vec2 q = vL.xy * 26. + vL.z * 13., i = floor(q), f = fract(q); float d1 = 9., d2 = 9.; for (int j = -1; j < 2; j++) for (int k = -1; k < 2; k++) { vec2 o = vec2(float(j), float(k)); vec2 r = o + vec2(h21(i + o), h21(i + o + 31.)) - f; float d = dot(r, r); if (d < d1) { d2 = d1; d1 = d; } else d2 = min(d2, d); } float w = smoothstep(.1, .02, sqrt(d2) - sqrt(d1)); alb = mix(alb, vec3(.3, .32, .34), w * .8); mt.y = mix(mt.y, .4, w); } // broken glass
  }`;
/** glass: a web drawn round where it was struck, straight strands and the threads between them. gives web, 0..1 */
export const DAMAGE_GLASS = /* glsl */ `
  float web = 0.; if (uHurt > 1.5) { float ck; n = folded(vL, n, ck); for (int i = 0; i < 3; i++) { vec4 q = uCrack[i]; if (q.w <= 0.) continue; vec3 d = vL - q.xyz; vec2 c = i == 1 ? d.zy : vec2(d.x, (d.y < 0. ? -1. : 1.) * length(d.yz)); float r = length(c); if (r > q.w || dot(d, d) > q.w * q.w * 2.) continue;
    float px = fwidth(r) + .0004, s = (atan(c.y, c.x) / 6.28318 + .5) * 15., id = floor(s), fs = fract(s), h = h21(vec2(id, q.x * 9.)), bent = .5 + .36 * (h - .5) + .05 * tw(r * 9. + h);
    float far = q.w * (.4 + .6 * h21(vec2(id + 7., q.y * 5.))), wd = .0011 + .0016 * (1. - r / q.w); web = max(web, step(r, far) * smoothstep(wd + px, wd, abs(fs - bent) * r * .42)); // the strands
    float side = fs < bent ? id - 1. : id, k = log(max(r, .02) / .03) / .52, kk = floor(k), rr = .03 * exp((kk + .5 + .5 * (h21(vec2(side, kk)) - .5)) * .52) * (1. + .1 * (fs - .5)); web = max(web, .75 * step(.32, h21(vec2(side + 3., kk + 5.))) * step(r, q.w * .72) * smoothstep(wd + px, wd * .6, abs(r - rr))); // and the threads
    web = max(web, .55 * smoothstep(.05, .015, r)); } }`;

const IN = 16, FB = 1, RB = 2, HOOD = 3, WING = 4, ML = 5, MR = 6, UNDER = 7, INF = 8, INR = 9; // the pieces, in the order the shader counts them
export function damageUniforms() {
  const V = (...a) => ({ value: new THREE.Vector4(...a) });
  return { uHurt: { value: 0 }, uDf: V(0, 0, 0, 0), uDr: V(0, 0, 0, 0), uDs: V(0, 0, 0, 0), uDz: V(-2.3, 0.5, 2.3, 0.5), uDw: V(0.72, 0.8, 0.95, 0), uOut: V(0, 0, 0, 0), uWearL: V(0, 0, 0, 0), uWearR: V(0, 0, 0, 0), uWearF: V(0, 0, 0, 0), uWearB: V(0, 0, 0, 0),
    uCrack: { value: [0, 1, 2].map(() => new THREE.Vector4(0, 0, 0, 0)) }, uRubC: { value: new THREE.Color('#8d8f93') }, uSoot: { value: 0 }, uPart: { value: [0, 1, 2, 3].map(() => new THREE.Matrix4()) }, uShow: { value: [1, 1, 1, 1, 1, 1, 1, 0, 0, 0] } };
}

// ---------------------------------------------------------------- the second form of a body: the same car, cut along its seams
// front, back = the top edge of the bumper at its middle and where it meets the wheel's opening, under the lamps. hood = [front edge, hinge, half its width at either, how low it reaches at either]
const SEAMS = {
  wedge: { front: [0.335, 0.45], back: 0.62, hood: [-2.22, -1.03, 0.52, 0.64, 0.49, 0.66] },
  yoru: { front: [0.5, 0.5], back: 0.6, hood: [-2.03, -0.76, 0.45, 0.62, 0.61, 0.83] },
  vespera: { front: [0.465, 0.47], back: 0.525, hood: [-2.12, -0.92, 0.735, 0.74, 0.5, 0.7] },
  tenrai: { front: [0.4, 0.48], back: 0.6, hood: [-2.02, -1.27, 0.46, 0.5, 0.43, 0.57] },
  ryusei: { front: [0.385, 0.4], back: 0.64, hood: [-2.12, -0.86, 0.55, 0.64, 0.59, 0.79] },
  skadi: { front: [0.41, 0.44], back: 0.58, hood: [-1.86, -0.93, 0.55, 0.64, 0.47, 0.64] },
  aliseo: { front: [0.41, 0.45], back: 0.6, hood: [-2.06, -1.29, 0.46, 0.58, 0.5, 0.68] },
  sturm: { front: [0.43, 0.5], back: 0.6, hood: [-2.14, -1.12, 0.44, 0.69, 0.5, 0.74] },
  colosse: { front: [0.4, 0.46], back: 0.6, hood: [-2.18, -1.53, 0.3, 0.72, 0.57, 0.8] },
};
/** how long and how wide this body really is, and where its wheels stand. Once for each kind */
export function sizeOf(G, S) {
  if (G.sizes) return G.sizes; const P = G.body.attributes.position.array; let z0 = 9, z1 = -9; for (let i = 0; i < P.length; i += 3) { if (Math.abs(P[i]) > 0.5 || P[i + 1] > 0.8 || P[i + 1] < 0.3) continue; z0 = Math.min(z0, P[i + 2]); z1 = Math.max(z1, P[i + 2]); }
  const a = S.zf - S.arch, b = S.zr + (S.archR || S.arch), gap = (S.zr - (S.archR || S.arch) - S.zf - S.arch) / 2, mid = (S.zr - (S.archR || S.arch) + S.zf + S.arch) / 2;
  return (G.sizes = { z0, z1, a, b, gap, mid, W: G.W, half: Math.min(0.72, gap - 0.06) });
}
/** cuts the body, a slice of work at a time. Gives { geo, pieces: { [piece]: { geo, c: its middle, h: half its size, low: its lowest points } } } */
export function* wreckSteps(G, S, kind, slot) {
  const Q = SEAMS[kind]; if (!Q || !G.body.attributes) return null; const Z = sizeOf(G, S), A = G.body.attributes, n0 = A.position.count, I = G.body.index.array, zA = Z.a - 0.03, zB = Z.b + 0.03; let now = performance.now(); const late = () => performance.now() - now > 0.5, on = () => { now = performance.now(); };
  let c0 = n0, most = n0 * 2 + 4096, P = new Float64Array(most * 3), N = new Float64Array(most * 3), T = new Float64Array(most); P.set(A.position.array.subarray(0, n0 * 3)); N.set(A.normal.array.subarray(0, n0 * 3)); T.set(A.aS.array.subarray(0, n0)); if (late()) { yield; on(); } // c0: how many corners there are so far
  /** one corner more. Gives back its number */
  const corner = (x, y, z, nx, ny, nz, t) => { if (c0 === most) { const more = (a) => { const b = new Float64Array(a.length * 2); b.set(a); return b; }; most *= 2; P = more(P); N = more(N); T = more(T); } const i = c0 * 3; P[i] = x; P[i + 1] = y; P[i + 2] = z; N[i] = nx; N[i + 1] = ny; N[i + 2] = nz; T[c0] = t; return c0++; };
  // ---- things that are a piece by themselves: they hang together by their corners
  const root = new Int32Array(n0); for (let i = 0; i < n0; i++) root[i] = i; const find = (i) => { while (root[i] !== i) i = root[i] = root[root[i]]; return i; }; for (let i = 0; i < I.length; i += 3) { const a = find(I[i]); root[find(I[i + 1])] = a; root[find(I[i + 2])] = a; if (!(i % 300) && late()) { yield; on(); } }
  const box = new Map(); for (let i = 0; i < n0; i++) { const r = find(i); let b = box.get(r); if (!b) box.set(r, (b = [9, 9, 9, -9, -9, -9])); for (let d = 0; d < 3; d++) { const v = P[i * 3 + d]; if (v < b[d]) b[d] = v; if (v > b[d + 3]) b[d + 3] = v; } if (!(i % 300) && late()) { yield; on(); } } yield; on();
  const own = new Map(); for (const [r, [x0, y0, z0, x1, y1, z1]] of box) { const s = x0 > 0 ? 1 : x1 < 0 ? -1 : 0, in_ = s > 0 ? x0 : -x1, out = s > 0 ? x1 : -x0; if (s && out > 0.84 && in_ > 0.72 && y0 > 0.68 && z0 > -0.72 && z1 < -0.2 && out - in_ < 0.3) own.set(r, s < 0 ? ML : MR); else if (z0 > 1.5 && y1 > 1.2 && y0 > 0.85) own.set(r, WING); else if (z1 < S.zf && z0 < Z.a && (y0 + y1) / 2 < Math.min(...Q.front)) own.set(r, FB); else if (z0 > S.zr && z1 > Z.b && y1 < Q.back) own.set(r, RB); } // the last two: what is set into a bumper as a whole
  const lid = (i) => G.lids?.some((L) => i >= L.from && i < L.to);
  // ---- the knife. A corner made on an edge belongs to both its sides
  const cuts = {}, mid = (a, b, t, key) => { if (a > b) { const o = a; a = b; b = o; t = 1 - t; } const cut = (cuts[key] ||= new Map()), k = a * 4194304 + b; let c = cut.get(k); if (c !== undefined) return c; let x = N[a * 3] + (N[b * 3] - N[a * 3]) * t, y = N[a * 3 + 1] + (N[b * 3 + 1] - N[a * 3 + 1]) * t, z = N[a * 3 + 2] + (N[b * 3 + 2] - N[a * 3 + 2]) * t; const l = Math.hypot(x, y, z) || 1; a *= 3; b *= 3; c = corner(P[a] + (P[b] - P[a]) * t, P[a + 1] + (P[b + 1] - P[a + 1]) * t, P[a + 2] + (P[b + 2] - P[a + 2]) * t, x / l, y / l, z / l, T[a / 3]); cut.set(k, c); return c; };
  const lerp = (a, b, z, u, v) => a + ((b - a) * clamp(z - u, u - v, v - u)) / (v - u), [h0, h1, w0, w1, l0, l1] = Q.hood, y0 = Q.front[0], y1 = Q.front[1], hubY = G.wheels[0][1];
  const SIDES = { [FB]: [(x, y, z) => S.zf - 0.1 - z, (x, y, z) => Math.hypot(z - S.zf, y - hubY) - S.arch - 0.014, /* up to the edge of the wheel's opening, or a thin strip of it would stay behind */ (x, y, z) => lerp(y0, y1, z, Z.z0, zA) - y], [RB]: [(x, y, z) => z - S.zr - 0.1, (x, y, z) => Math.hypot(z - S.zr, y - hubY) - (S.archR || S.arch) - 0.014, (x, y) => Q.back - y], [HOOD]: [(x, y, z) => z - h0 - 0.12 * Math.abs(x) , (x, y, z) => h1 - z, (x, y, z) => lerp(w0, w1, z, h0, h1) - x, (x, y, z) => lerp(w0, w1, z, h0, h1) + x, (x, y, z) => y - lerp(l0, l1, z, h0, h1)] };
  const split = (tris, f, key, inside, outside) => { for (const t of tris) { const i = t[0], j = t[1], l = t[2], v0 = f(P[i * 3], P[i * 3 + 1], P[i * 3 + 2]), v1 = f(P[j * 3], P[j * 3 + 1], P[j * 3 + 2]), v2 = f(P[l * 3], P[l * 3 + 1], P[l * 3 + 2]), k0 = v0 > 1e-5, k1 = v1 > 1e-5, k2 = v2 > 1e-5, n = k0 + k1 + k2; if (n === 3) { inside.push(t); continue; } if (!n) { outside.push(t); continue; }
    const one = n === 1, o = k0 === one ? 0 : k1 === one ? 1 : 2, a = t[o], b = t[(o + 1) % 3], c = t[(o + 2) % 3], va = o === 0 ? v0 : o === 1 ? v1 : v2, vb = o === 0 ? v1 : o === 1 ? v2 : v0, vc = o === 0 ? v2 : o === 1 ? v0 : v1, ab = mid(a, b, va / (va - vb), key), ac = mid(a, c, va / (va - vc), key); (one ? inside : outside).push([a, ab, ac]); (one ? outside : inside).push([ab, b, c], [ab, c, ac]); } };
  const ENDS3 = [FB, RB, HOOD], out = [], put = (a, b, c, piece) => out.push([a, b, c, piece]), shutAt = G.shut?.body ?? Infinity; let openEnd = Infinity;
  const LONG = 0.09 ** 2, near = (i) => { const x = Math.abs(P[i * 3]), y = P[i * 3 + 1], z = P[i * 3 + 2]; return z < Z.a + 0.3 || z > Z.b - 0.3 || (x > 0.6 && y > 0.1 && y < 0.95); }, far2 = (a, b) => (P[a * 3] - P[b * 3]) ** 2 + (P[a * 3 + 1] - P[b * 3 + 1]) ** 2 + (P[a * 3 + 2] - P[b * 3 + 2]) ** 2;
  /** where the metal folds it needs corners to fold at: long edges are halved until none is longer than a hand is wide */
  const fine = (a, b, c, piece, deep = 0) => { const na = near(a), nb = near(b), nc = near(c), e0 = na && nb && far2(a, b) > LONG, e1 = nb && nc && far2(b, c) > LONG, e2 = nc && na && far2(c, a) > LONG, n = e0 + e1 + e2; if (!n || deep > 5) return put(a, b, c, piece); deep++;
    if (n === 3) { const x = mid(a, b, 0.5, 'h'), y = mid(b, c, 0.5, 'h'), z = mid(c, a, 0.5, 'h'); fine(a, x, z, piece, deep); fine(x, b, y, piece, deep); fine(z, y, c, piece, deep); fine(x, y, z, piece, deep); return; }
    const o = n === 1 ? (e0 ? 0 : e1 ? 1 : 2) : !e0 ? 1 : !e1 ? 2 : 0, p = o === 0 ? a : o === 1 ? b : c, q = o === 0 ? b : o === 1 ? c : a, r = o === 0 ? c : o === 1 ? a : b, x = mid(p, q, 0.5, 'h'); if (n === 1) { fine(p, x, r, piece, deep); fine(x, q, r, piece, deep); } else { const y = mid(q, r, 0.5, 'h'); fine(p, x, r, piece, deep); fine(x, y, r, piece, deep); fine(x, q, y, piece, deep); } };
  for (let i = 0; i < I.length; i += 3) {
    if (i >= shutAt && openEnd === Infinity) openEnd = out.length; if (!(i % 9) && late()) { yield; on(); }
    const a = I[i], b = I[i + 1], c = I[i + 2], id = own.get(find(a)); if (id) { if (id < 3) fine(a, b, c, id); else put(a, b, c, id); continue; } const za = P[a * 3 + 2], zb = P[b * 3 + 2], zc = P[c * 3 + 2], lo = Math.min(za, zb, zc), hi = Math.max(za, zb, zc);
    if (lid(a)) { put(a, b, c, HOOD); continue; }
    let rest = [[a, b, c]]; for (const k of ENDS3) { if (k === FB ? lo >= S.zf - 0.1 : k === RB ? hi <= S.zr + 0.1 : hi <= h0 || lo >= h1) continue; let in_ = rest; rest = []; SIDES[k].forEach((f, j) => { const next = []; split(in_, f, `${k}${j}`, next, rest); in_ = next; }); for (const q of in_) fine(q[0], q[1], q[2], k); }
    for (const q of rest) fine(q[0], q[1], q[2], 0);
  }
  // ---- what is behind: a dark skin under the bonnet and inside the bumpers, and the beam, the cooler and the box that were never meant to be seen
  const { PAINT, RUBBER, METAL, TRIM, RIM } = slot, shell = [], copy = (t, f, s, piece) => { const q = [0, 1, 2].map((k) => { const i = t[k] * 3, [x, y, z] = f(P[i], P[i + 1], P[i + 2]); return corner(x, y, z, N[i], N[i + 1], N[i + 2], s); }); shell.push([...q, piece]); };
  let seen = 0; for (const t of out) { if (!(++seen % 24) && late()) { yield; on(); } const s = Math.round(T[t[0]]); if (s !== PAINT || !t[3]) continue; const ny = N[t[0] * 3 + 1]; if (t[3] === HOOD && ny > 0.3) copy(t, (x, y, z) => [x * 0.985, y - 0.034, z], RUBBER + 0.25, UNDER); if (t[3] === FB) copy(t, (x, y, z) => [x * 0.93, y * 0.94 + 0.03, z + 0.075], RUBBER + 0.25, INF); if (t[3] === RB) copy(t, (x, y, z) => [x * 0.93, y * 0.94 + 0.04, z - 0.075], RUBBER + 0.25, INR); }
  const block = (x, y, z, w, h, d, s, piece) => { const g = new THREE.BoxGeometry(w, h, d), c = c0; for (let i = 0; i < 24; i++) corner(g.attributes.position.getX(i) + x, g.attributes.position.getY(i) + y, g.attributes.position.getZ(i) + z, g.attributes.normal.getX(i), g.attributes.normal.getY(i), g.attributes.normal.getZ(i), s); for (let i = 0; i < 36; i += 3) shell.push([c + g.index.getX(i), c + g.index.getX(i + 1), c + g.index.getX(i + 2), piece]); };
  { const y = y0 - 0.1, z = Z.z0 + 0.25, w = 0.86; block(0, y, z, w, 0.075, 0.045, METAL, INF); block(0, y - 0.13, z + 0.02, w * 0.8, 0.03, 0.03, METAL + 0.2, INF); for (const s of [-1, 1]) { block(s * 0.34, y, z + 0.11, 0.075, 0.065, 0.2, METAL + 0.25, INF); block(s * w * 0.52, y - 0.05, z + 0.07, 0.03, 0.2, 0.03, TRIM, INF); }
    for (let i = 0; i < 6; i++) block(0, y - 0.115 + i * 0.03, z + 0.1, 0.72, 0.012, 0.02, METAL + 0.28, INF); }
  if (kind !== 'yoru') { /* he shows his own */ const y = Q.back - 0.16, z = Z.z1 - 0.24; block(0, y, z, 0.96, 0.08, 0.045, METAL, INR); for (const s of [-1, 1]) block(s * 0.44, y, z - 0.1, 0.075, 0.07, 0.18, METAL + 0.25, INR); block(0, y - 0.14, z - 0.12, 0.72, 0.13, 0.2, METAL + 0.22, INR); }
  yield; on();
  // ---- one list of corners, each belonging to one piece. What a hard roof covers stays at the end of the list
  const list = [...out.slice(0, openEnd), ...shell, ...(openEnd < Infinity ? out.slice(openEnd) : [])], to = new Int32Array(c0 * 10), idx = new Uint32Array(list.length * 3), by = {}, lids = []; let k = 0, m = 0, p = new Float64Array(list.length * 9), n = new Float32Array(list.length * 9), s = new Float64Array(list.length * 3); // to: corner and piece -> its number here, plus one
  for (const t of list) { const g = t[3]; for (let j = 0; j < 3; j++) { const key = t[j] * 10 + g; let c = to[key] - 1; if (c < 0) { c = m++; to[key] = m; const i = t[j] * 3, o = c * 3; p[o] = P[i]; p[o + 1] = P[i + 1]; p[o + 2] = P[i + 2]; n[o] = N[i]; n[o + 1] = N[i + 1]; n[o + 2] = N[i + 2]; s[c] = T[t[j]] + g * IN; if (t[j] < n0 && lid(t[j])) lids.push(c, t[j]); } idx[k++] = c; if (g) (by[g] ||= []).push(c); } if (!(k % 90) && late()) { yield; on(); } }
  p = p.subarray(0, m * 3); s = s.subarray(0, m);
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(p), 3)); geo.setAttribute('normal', new THREE.BufferAttribute(n.slice(0, m * 3), 3)); geo.setAttribute('aS', new THREE.BufferAttribute(new Float32Array(s), 1)); geo.setIndex(new THREE.BufferAttribute(idx, 1)); geo.boundingSphere = G.body.boundingSphere ? G.body.boundingSphere.clone() : new THREE.Sphere(new THREE.Vector3(0, 0.5, 0), 3); geo.boundingSphere.radius += 0.2; yield; on();
  const alone = new THREE.BufferAttribute(new Float32Array(s.length), 1); for (let i = 0; i < s.length; i++) { alone.array[i] = s[i] % IN; if (!(i % 500) && late()) { yield; on(); } } // a piece that has come off belongs to nothing
  const pieces = {}; for (const g of [FB, RB, ML, MR, WING]) { if (!by[g]) continue; const o = new THREE.BufferGeometry(); for (const a of ['position', 'normal']) o.setAttribute(a, geo.attributes[a]); o.setAttribute('aS', alone); o.setIndex(new THREE.BufferAttribute(new Uint32Array(by[g]), 1)); const b = [9, 9, 9, -9, -9, -9], low = new Map();
    let seen = 0; for (const i of by[g]) { if (!(++seen % 24) && late()) { yield; on(); } for (let d = 0; d < 3; d++) { b[d] = Math.min(b[d], p[i * 3 + d]); b[d + 3] = Math.max(b[d + 3], p[i * 3 + d]); } const q = Math.round(p[i * 3] / 0.3), was = low.get(q); if (was == null || p[i * 3 + 1] < p[was * 3 + 1]) low.set(q, i); }
    const c = new THREE.Vector3((b[0] + b[3]) / 2, (b[1] + b[4]) / 2, (b[2] + b[5]) / 2), h = new THREE.Vector3((b[3] - b[0]) / 2, (b[4] - b[1]) / 2, (b[5] - b[2]) / 2); o.boundingSphere = new THREE.Sphere(c.clone(), h.length() + 0.2); pieces[g] = { geo: o, c, h, low: Float32Array.from([...low.values()].flatMap((i) => [p[i * 3], p[i * 3 + 1], p[i * 3 + 2]])) }; }
  return { geo, pieces, lids, shut: openEnd === Infinity ? Infinity : (openEnd + shell.length) * 3 };
}
const finish = (g) => { let r = g.next(); while (!r.done) r = g.next(); return r.value; };

// ---------------------------------------------------------------- one car's damage
/** where glass can be struck: the screen, a side window, the back window. A point on each, once for each kind */
function panes(G) {
  if (G.panes) return G.panes; const P = G.glass.attributes.position.array, N = G.glass.attributes.normal.array, I = G.glass.index.array, end = Math.min(I.length, G.shut?.glass ?? Infinity), best = [null, null, null], score = [1e9, 1e9, 1e9];
  for (let k = 0; k < end; k++) { const i = I[k] * 3, x = P[i], y = P[i + 1], z = P[i + 2], a = Math.abs(N[i]); if (y < 0.78) continue; const s = [a < 0.55 && z < 0.1 ? Math.abs(x - 0.3) + Math.abs(y - 0.98) : 1e9, a > 0.6 && x > 0 ? Math.abs(z - 0.05) + Math.abs(y - 0.97) : 1e9, a < 0.55 && z > 0.7 ? Math.abs(x - 0.25) + Math.abs(y - 0.98) : 1e9]; for (let j = 0; j < 3; j++) if (s[j] < score[j]) { score[j] = s[j]; best[j] = [x, y, z]; } }
  return (G.panes = best.map((b, j) => (score[j] < 0.7 ? b : null)));
}
/** what is worked out from the points of a car, once for each kind: ahead of time, in the workshop */
export const worked = (G, S) => { sizeOf(G, S); panes(G); };
const NOWHERE = [[0, -90, 0]], ENDS = [-1, 0, 1], q1 = new THREE.Quaternion(), e1 = new THREE.Euler(), m1 = new THREE.Matrix4(), m2 = new THREE.Matrix4(), v1 = new THREE.Vector3(), v2 = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0), ONE = new THREE.Vector3(1, 1, 1);
/** turn by (a, b, c) about the spot (x, y, z), then move by (dx, dy, dz) */
const hinge = (M, x, y, z, a, b, c, dx, dy, dz) => { M.makeRotationFromEuler(e1.set(a, b, c)); v1.set(-x, -y, -z).applyMatrix4(M); return M.setPosition(v1.x + x + dx, v1.y + y + dy, v1.z + z + dz); };

/**
 * u = the car's uniforms (damageUniforms), body = the group its body hangs in, skin = the mesh of its body, own = it is near and may have the second form, slot = SLOT of vehicles.js
 */
export function createDamage({ G, S, kind, u, root, body, skin, mat, own, slot }) {
  const Z = sizeOf(G, S), F = [0, 0, 0], R = [0, 0, 0], D = [0, 0], list = [], pieces = {}; let job = null, W = null, spare = null, hung = 0, side = 1, hungR = 0, sideR = 1, pop = 0, tilt = 0, moving = false, plain = false, want = false, roll = 0, soot = 0;
  u.uDz.value.set(Z.z0, Z.a - Z.z0, Z.z1, Z.z1 - Z.b); u.uDw.value.set(Z.W * 0.74, Z.half, Z.W, 0); const to = { uDf: new THREE.Vector4(), uDr: new THREE.Vector4(), uDs: new THREE.Vector4() }, lamps = Object.create(G.lamps, { tail: { value: G.lamps.tail, writable: true }, halo: { get: () => (u.uOut.value.x || u.uOut.value.y ? 0 : G.lamps.halo) }, made: { value: G.lamps } }); // the soft light round the lamps is drawn in pairs (world.js, tails): with one of a pair gone there is none, and the car you drive has the other one's from grind()
  const max3 = (a) => Math.max(a[0], a[1], a[2]), worst = (a) => (a[2] > a[0] ? 1 : a[0] > a[2] ? -1 : 1), wear = (v, i, k) => v.setComponent(i, clamp(v.getComponent(i) + k, 0, 1));
  const dress = () => { if (!W) return; skin.geometry = W.geo; W.geo.userData.worn = true; W.geo.setDrawRange(0, G.body.drawRange.count === Infinity ? Infinity : W.shut); };
  function ready(w) { W = G.wreck = w; job = null; if (!w || pieces[FB]) return; panes(G); { const o = new THREE.Mesh(w.geo, mat); o.visible = false; o.userData.now = true; root.add((spare = o)); } /* never seen: it is there so that its points go over to the card while there is time (warm.js), not with the blow */ for (const g in w.pieces) { const o = new THREE.Mesh(w.pieces[g].geo, mat); o.visible = false; o.userData.now = true; o.matrixAutoUpdate = false; root.add(o); pieces[g] = { o, p: new THREE.Vector3(), q: new THREE.Quaternion(), v: new THREE.Vector3(), w: new THREE.Vector3(), t: -1, y: 0, ...w.pieces[g] }; } if (list.length) settle(true); }
  /** the second form is cut while there is time: a slice in every picture until it is there. True when it is being cut next door and there is nothing to do here */
  const prepare = (all) => { if (!own || W || plain || G.wreck === null) return; if (G.wreck) return ready(G.wreck); job ||= (G.cutting ||= order('wreck', [kind], () => wreckSteps(G, S, kind, slot))); if (all) { ready(finish(job)); lidded(); return; } waited(); const r = patiently(() => job.next()); if (r.done) { G.cutting = null; ready(r.value ?? G.wreck ?? null); lidded(); /* its lamps may stand by now */ } return waited(); };
  /** lamps that lift stand as they do on the whole body */
  const lidded = () => { if (!W || !W.lids.length) return; for (const k of ['position', 'normal']) { const a = W.geo.attributes[k], b = G.body.attributes[k].array; for (let i = 0; i < W.lids.length; i += 2) { const p = W.lids[i] * 3, q = W.lids[i + 1] * 3; a.array[p] = b[q]; a.array[p + 1] = b[q + 1]; a.array[p + 2] = b[q + 2]; } a.needsUpdate = true; } };
  const loose = (g) => pieces[g]?.t >= 0;
  /** what the numbers mean: how deep, what hangs, what is dark, what has gone */
  function settle(throwOff) {
    const f = max3(F), r = max3(R), c = (v) => (plain ? 0 : 0.2 * v ** 1.15); list.length = 0; for (const v of [...F, ...R, ...D]) if (v > 0) list.push(v); for (const w of ['uWearL', 'uWearR', 'uWearF', 'uWearB']) if (u[w].value.lengthSq() > 0) list.push(w);
    u.uHurt.value = list.length ? (plain || !(f + r + D[0] + D[1]) ? 1 : 2) : 0; to.uDf.set(c(F[0]), c(F[1]), c(F[2]), 0); to.uDr.set(c(R[0]), c(R[1]), c(R[2]), 0); to.uDs.set(plain ? 0 : 0.115 * D[0], to.uDs.y, plain ? 0 : 0.115 * D[1], to.uDs.w); moving = true;
    // the lamp on the struck side goes first. The other one holds out a good deal longer, so a car keeps one eye for most of its life
    const O = u.uOut.value, dark = (a, i, j) => { const s = worst(a); O.setComponent(i, a[0] > (s < 0 ? 0.3 : 0.62) ? 1 : O.getComponent(i)); O.setComponent(j, a[2] > (s > 0 ? 0.3 : 0.62) ? 1 : O.getComponent(j)); }; dark(F, 0, 1); dark(R, 2, 3);
    if (O.z || O.w) lamps.tail = NOWHERE;
    if (plain) return; side = worst(F); sideR = worst(R); hung = ease(0.3, 0.7, f); hungR = ease(0.3, 0.7, r); pop = ease(0.28, 0.85, Math.max(F[1], 0.85 * f)); tilt = ease(0.3, 0.9, r); soot = ease(0.45, 1, f); u.uSoot.value = soot;
    const C = u.uCrack.value, K = panes(G); if (K[0] && f > 0.55) C[0].set(K[0][0] * side, K[0][1], K[0][2], 0.24 + 0.4 * (f - 0.55)); const d = D[1] > D[0] ? 1 : 0; if (K[1] && D[d] > 0.42) C[1].set(K[1][0] * (d ? 1 : -1), K[1][1], K[1][2], 0.22 + 0.25 * D[d]); if (K[2] && r > 0.55) C[2].set(K[2][0] * sideR, K[2][1], K[2][2], 0.24 + 0.4 * (r - 0.55));
    if (!W) return; dress();
    if (f > 0.84 || F[0] + F[1] + F[2] > 1.9) off(FB, throwOff); if (r > 0.84 || R[0] + R[1] + R[2] > 1.9) off(RB, throwOff); if (r > 0.93) off(WING, throwOff); if (D[0] > 0.34 || F[0] > 0.95) off(ML, throwOff); if (D[1] > 0.34 || F[2] > 0.95) off(MR, throwOff); show();
  }
  function show() { const s = u.uShow.value; if (!W) return; s[UNDER] = pop > 0 ? 1 : 0; s[INF] = hung > 0.4 ? 1 : 0; s[INR] = hungR > 0.4 ? 1 : 0; /* what is behind a bumper is nobody's business until it gapes */ if (loose(FB)) s[INF] = 1; if (loose(RB)) s[INR] = 1; place(0); }
  /** where the hanging parts are: h = how far down they may hang before they touch the road */
  function place(shake, h = 1, hR = 1) {
    const M = u.uPart.value, a = hung * h, b = hungR * hR, z = Z.a, zr = Z.b, Q = SEAMS[kind]; if (!Q) return; const [h0, h1, , w1, , l1] = Q.hood;
    hinge(M[FB - 1], -side * Z.W * 0.8, Q.front[0], z, 0.02 * a, side * 0.05 * hung, -side * (0.052 * a + shake * hung), side * 0.03 * hung, -0.012 * a, -0.035 * hung);
    hinge(M[RB - 1], -sideR * Z.W * 0.8, Q.back, zr, -0.02 * b, -sideR * 0.055 * hungR, -sideR * (0.056 * b + shake * hungR), sideR * 0.03 * hungR, -0.012 * b, 0.035 * hungR);
    hinge(M[HOOD - 1], -side * w1 * 0.5, l1 + 0.06, h1, 0.105 * pop / Math.max(0.8, h1 - h0) + shake * 0.12 * pop, side * 0.012 * pop, side * 0.028 * pop, 0, 0.004 * pop, 0.02 * pop);
    hinge(M[WING - 1], -sideR * 0.4, 1, 2, -0.05 * tilt, sideR * 0.05 * tilt, -sideR * 0.085 * tilt, 0, -0.01 * tilt, 0);
  }
  const vel = new THREE.Vector3();
  /** a piece comes off and flies: it is a thing of its own from here on */
  function off(g, fly) {
    const o = pieces[g]; if (!o || o.t >= 0) return; u.uShow.value[g] = 0; if (g === FB) u.uShow.value[INF] = 1; if (g === RB) u.uShow.value[INR] = 1; o.t = 0; if (!fly || !root.parent) { o.t = 99; return; }
    root.updateMatrixWorld(); m1.copy(body.matrixWorld); if (g < 5) m1.multiply(u.uPart.value[g - 1]); o.p.copy(o.c).applyMatrix4(m1); m1.decompose(v1, o.q, v2); o.y = root.position.y; o.o.visible = true; root.parent.add(o.o); const s = g === ML ? -1 : g === MR ? 1 : g === FB ? side : sideR;
    v2.set(s * (1.2 + Math.random() * 1.6), 0, g === FB ? -1 : 1.5).applyQuaternion(root.quaternion); o.v.copy(vel).multiplyScalar(g === FB ? 0.62 : 0.8).add(v2); o.v.y = 2 + Math.random() * 1.6; o.w.set((Math.random() - 0.5) * 7, (Math.random() - 0.5) * 5, -s * (2 + Math.random() * 4)); write(o);
  }
  const write = (o) => { m2.makeTranslation(-o.c.x, -o.c.y, -o.c.z); o.o.matrix.compose(o.p, o.q, ONE).multiply(m2); o.o.matrixWorldNeedsUpdate = true; };
  const back = () => { for (const g in pieces) { const o = pieces[g]; o.t = -1; o.o.visible = false; if (o.o.parent !== root) root.add(o.o); } };
  const api = {
    lamps, vel, plain(on) { plain = !!on; }, /** somebody is driving it: cut the second form, a little in every picture */ wanted() { want = true; },
    /** a blow at p, pushed the way a, that changed the car's speed by dv metres a second */
    hit(p, a, dv) {
      const X = p.x / (Z.W * 0.8), end = Math.abs(p.z) > (p.z < 0 ? -Z.a : Z.b) - 0.12 || Math.abs(a.z) > 0.75, front = p.z < 0, e = Math.min(0.78, 0.8 * clamp((dv - 8) / 24, 0, 1) ** 0.8), scrape = clamp(dv / 26, 0.1, 0.8);
      if (end) { const A = front ? F : R, flat = Math.max(0, 1 - Math.abs(X)) * ease(0.85, 1, Math.abs(a.z)), w = 1.05 + 1.3 * flat, V = (front ? u.uWearF : u.uWearB).value; for (let i = 0; i < 3; i++) { const k = Math.max(0, 1 - Math.abs(clamp(X, -1, 1) - ENDS[i]) / w); if (e > 0) A[i] = Math.min(1, A[i] + e * k * (1 - 0.3 * A[i])); wear(V, i, scrape * k); }
        if (Math.abs(X) > 0.45) wear((X < 0 ? u.uWearL : u.uWearR).value, front ? 0 : 3, scrape * 0.7); } else {
        const j = p.x < 0 ? 0 : 1, V = (j ? u.uWearR : u.uWearL).value, z = clamp(p.z, Z.mid - Z.gap + Z.half, Z.mid + Z.gap - Z.half); if (e > 0) { if (!D[j]) { if (j) to.uDs.w = u.uDs.value.w = z; else to.uDs.y = u.uDs.value.y = z; } D[j] = Math.min(1, D[j] + e * (1 - 0.3 * D[j])); } api.rub(p, scrape * 0.9, V); }
      settle(true); return e > 0;
    },
    /** steel along a wall or along somebody's flank: a little paint goes at a time, over the length of a door, and some of what it touched stays on it. to = its colour */
    rub(p, k, V = (p.x < 0 ? u.uWearL : u.uWearR).value) { const s = clamp((p.z / Z.z1 + 1) * 1.5, 0, 3); for (let i = 0; i < 4; i++) wear(V, i, k * Math.max(0, 1 - Math.abs(s - i) / 1.3)); if (!u.uHurt.value) settle(false); },
    colour(c) { u.uRubC.value.set(c); },
    /** every picture: the metal gives way in a moment, not at once, and what hangs shakes with the road. rolled = metres driven since, lowest(points, M) = how much room there is under them, hanging like that */
    frame(rolled, lowest) {
      if (want && !W) prepare(false); if (!moving && !hung && !hungR && !pop) return;
      if (moving) { let d = 0; for (const k in to) { const v = u[k].value; for (const c of ['x', 'y', 'z', 'w']) { const g = to[k][c] - v[c]; d = Math.max(d, Math.abs(g)); v[c] += g * 0.45; } } if (d < 5e-4) { for (const k in to) u[k].value.copy(to[k]); moving = false; } }
      if (!W) return; roll = (roll + rolled * 0.9) % 628; const shake = Math.min(1, Math.abs(rolled) * 2) * 0.006 * (Math.sin(roll * 2.1) + 0.6 * Math.sin(roll * 5.3 + 1)); place(shake); const a = hung && !loose(FB) ? lowest(pieces[FB].low, u.uPart.value[FB - 1]) : 1, b = hungR && !loose(RB) ? lowest(pieces[RB].low, u.uPart.value[RB - 1]) : 1; if (a >= 0 && b >= 0) return;
      place(shake, 0, 0); const a0 = lowest(pieces[FB].low, u.uPart.value[FB - 1]), b0 = lowest(pieces[RB].low, u.uPart.value[RB - 1]); place(shake, a < 0 ? clamp(a0 / Math.max(1e-4, a0 - a), 0, 1) : 1, b < 0 ? clamp(b0 / Math.max(1e-4, b0 - b), 0, 1) : 1); // it hangs on the road, not through it
    },
    get hanging() { return !!W && ((hung > 0.3 && !loose(FB)) || (hungR > 0.3 && !loose(RB))); },
    /** what has come off: it flies, tumbles, bounces and lies down. true while there is any */
    fly(dt) { let any = false; for (const g in pieces) { const o = pieces[g]; if (o.t < 0 || o.t >= 99) continue; any = true; o.t += dt; if (o.t > 14 || o.p.distanceToSquared(root.position) > 8100) { o.t = 99; o.o.visible = false; continue; } if (o.v.lengthSq() < 0.01 && o.t > 2) continue;
      o.v.y -= 9.8 * dt; o.p.addScaledVector(o.v, dt); const w = o.w.length(); if (w > 1e-4) o.q.premultiply(q1.setFromAxisAngle(v1.copy(o.w).divideScalar(w), w * dt)).normalize();
      const E = m1.makeRotationFromQuaternion(o.q).elements, low = Math.abs(E[1]) * o.h.x + Math.abs(E[5]) * o.h.y + Math.abs(E[9]) * o.h.z, under = o.y + 0.015 + low - o.p.y; if (under > 0) { o.p.y += under; if (o.v.y < 0) o.v.y *= Math.abs(o.v.y) > 1 ? -0.32 : 0; const k = Math.exp(-dt * 2.6); o.v.x *= k; o.v.z *= k; o.w.multiplyScalar(Math.exp(-dt * 5)); v2.set(E[4], E[5], E[6]).multiplyScalar(E[5] < 0 ? -1 : 1).cross(UP); o.w.addScaledVector(v2, dt * 46); }
      write(o); } return any; },
    /** as it left the works */
    heal() { const was = list.length > 0; F.fill(0); R.fill(0); D.fill(0); list.length = 0; hung = hungR = pop = tilt = soot = 0; moving = false; for (const k in to) { to[k].set(0, 0, 0, 0); u[k].value.set(0, 0, 0, 0); } for (const k of ['uWearL', 'uWearR', 'uWearF', 'uWearB', 'uOut']) u[k].value.set(0, 0, 0, 0); for (const c of u.uCrack.value) c.set(0, 0, 0, 0); u.uHurt.value = u.uSoot.value = 0; lamps.tail = G.lamps.tail; u.uShow.value.fill(1); u.uShow.value[UNDER] = u.uShow.value[INF] = u.uShow.value[INR] = 0; back(); if (skin.geometry !== G.body) skin.geometry = G.body; return was; },
    /** the second form is there, or this car has none */ get cut() { return !own || !!W || plain || G.wreck === null; },
    /** at once: for a picture, a test, or behind a cover */
    now() { prepare(true); if (W && list.length) settle(false); for (const k in to) u[k].value.copy(to[k]); moving = false; if (W) place(0); }, prepare, list, dress: () => { if (skin.geometry !== G.body) dress(); },
    /** lamps that lift out of the bonnet turn in the second form too */
    lidded,
    levels: () => ({ front: [...F], rear: [...R], sides: [...D] }), get pieces() { return pieces; },
    dispose() { spare?.removeFromParent(); for (const g in pieces) pieces[g].o.removeFromParent(); },
  };
  return api;
}
