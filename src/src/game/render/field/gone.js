// Somebody met a barrier square on: machine and rider break into thousands of clear glass pieces and are built again where they were (rules: light-race.js, shatter and broken; how a part is made: render/light-view.js).
//   0 to .45 s   a front runs through the machine from the contact back at 6.3 m/s. Before it the skin cracks into tiles, behind it stands dense crystal, and that lets go and streams on down the road
//   .27 to .7    the same through the rider, from his chest, at 3 m/s
//   .8 to 1.8    a flat front from nose to tail: the pieces come home, stand packed for half a metre, and the skin shuts over them behind one white line
// Three draws: the pieces (one instanced list, every place worked out by the card from the time alone), the arcs the light rings break into, the ring in the floor. The skin is cut by a copy of the machine's own paint
// that throws away what the front has passed. The points are taken from its surface once, in slices, while the race is being made ready; at the moment of the hit only the rider's are read again, because he moves.
// The pieces' glass, the ring and the cut are used by chop.js too. Reads: light.js (times), the road (track/circuit.js), lib.js.
import * as THREE from 'three';
import { RIDE } from '../../light.js';
import { main, sample } from '../../track/circuit.js';
import { COMMON, U } from '../lib.js';

/** how many pieces: a strong card, LOW, a phone */
export const PIECES = { high: 32000, low: 2500, phone: 900 };
/** seconds since the blow: v and m = when the front starts in machine and man and how fast it goes, home = the way back begins, body = it is all there */
const NEVER = 99; // seconds: after his last life they do not come home
export const GONE = { machine: [0, 6.3], man: [0.27, 3], home: 0.8, body: RIDE.build };
const LIT = new Set([5, 6, 8, 14]), NOSE = -1.33, LONG = 2.72, PARTS = 4, hash = (n) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };

// how far the front still has to go to a place q, in the metres of the machine at rest, and the raggedness of it
const FRONT = /* glsl */ `
  float rag(vec3 q){ return sin(q.x * 17. + q.y * 11. + q.z * 5.) * .022 + sin(q.y * 23. - q.z * 19. + 1.7) * .016 + sin(q.x * 31. + q.z * 37. + .6) * .010; }
  float wayTo(vec3 q, float man){ return distance(q, man > .5 ? vec3(0., .80, -.10) : vec3(0., .42, -1.27)) + rag(q); }`;

const PIECE_V = /* glsl */ `
  ${COMMON}
  ${FRONT}
  attribute vec4 aP, aN; uniform mat4 uPart[${PARTS}], uHome[${PARTS}]; uniform float uT, uGap, uCalm, uBack; uniform vec3 uGo, uOut, uO; uniform vec2 uSlope;
  varying vec3 vP, vC; varying vec4 vS, vH; // vS: seed, which kind of glass, metres behind the front, light line. vH: how hot, how dark by now, seed of the facets, how near the last white line
  float hh(float a, float b){ return fract(sin(a * 91.345 + b * 47.853) * 43758.5453); }
  mat3 turn(vec3 a, float w){ float c = cos(w), s = sin(w), q = 1. - c; return mat3(c + a.x * a.x * q, a.x * a.y * q + a.z * s, a.x * a.z * q - a.y * s, a.x * a.y * q - a.z * s, c + a.y * a.y * q, a.y * a.z * q + a.x * s, a.x * a.z * q + a.y * s, a.y * a.z * q - a.x * s, c + a.z * a.z * q); }
  void main(){
    float part = floor(aP.w), seed = fract(aP.w) * 97. + 3., man = step(2.5, part), line = step(100., aN.w), way = aN.w - 100. * line; int k = int(part + .5);
    float h1 = hh(seed, 1.), h2 = hh(seed, 2.), h3 = hh(seed, 3.), h4 = hh(seed, 4.), h5 = hh(seed, 5.), h6 = hh(seed, 6.), h7 = hh(seed, 7.); vec3 r3 = vec3(h1, h2, h3) - .5;
    float pace = man > .5 ? ${GONE.man[1].toFixed(1)} : ${GONE.machine[1].toFixed(1)}, age = uT - (man > .5 ? ${GONE.man[0]} : 0.) - way / pace, d = age * pace;
    // its shape: a grain or a slab, a few big ones. While it is held it is as large as the gaps between the points, or one would look through the crystal
    float s = .0085 + .0185 * spow(h4, 1.9); if (h5 < .012) s = .023 + .012 * h6; bool slab = h7 < .38; vec3 box = slab ? vec3(1. + .5 * h1, .30 + .2 * h2, 1. + .2 * h3) : .8 + .3 * vec3(h1, h2, h3);
    vec3 W = (uPart[k] * vec4(aP.xyz, 1.)).xyz, N = normalize(mat3(uPart[k]) * aN.xyz + 1e-5), A = normalize(cross(N, abs(N.y) < .9 ? vec3(0., 1., 0.) : vec3(1., 0., 0.)));
    float hold = man > .5 ? .10 + .06 * h6 : .040 + .035 * h6 * h6, a = max(0., age - hold) * (1. - uCalm), open = clamp(d / .4, 0., 1.);
    vec3 P = W + N * open * .020 * (h2 - .2) + r3 * (.004 + .014 * open);
    // free: on down the road, a little up, a little aside, off the wall
    float fast = (2. + 11. * spow(h3, 1.35)) * (man > .5 ? .42 : 1.), k1 = man > .5 ? .5 : 1.; vec3 v = uGo * fast + (uOut * (.3 + (h1 + h5 - 1.) * .8 + .9 * spow(h2, 6.)) + cross(uGo, uOut) * 0.) * k1; float vy = (.35 + (h4 + h6 - 1.) * 1.5) * k1, r = s * box.y * .5 + .001;
    // one in six bursts up and out instead: whoever rides behind him sees nothing of the stream, but this crown stands round him
    float cr = step(.84, hh(seed, 8.)) * (1. - man) * step(way, 1.5); v = mix(v, uGo * (1. + 3. * h3) + uOut * (h1 - .32) * 11., cr); vy = mix(vy, 2.4 + 5.6 * h2, cr);
    vec2 g0 = P.xz - uO.xz; float H = max(r, P.y - uO.y - dot(g0, uSlope)), tl = (vy + sqrt(max(0., vy * vy + 19.62 * (H - r)))) / 9.81, a1 = min(a, tl), drag = (1. - exp(-.7 * a1)) / .7;
    vec3 go = v * drag; float up = H + vy * a1 - 4.905 * a1 * a1, spin = (4. + 22. * h2) * (man > .5 ? .4 : 1.), w = spin * a1, flat_ = 0.; vec3 now = v * exp(-.7 * a1); now.y = vy - 9.81 * a1;
    if (a > tl) { float vb = .32 * max(0., 9.81 * tl - vy), tb = vb / 4.905, a2 = a - tl, ab = min(a2, tb); vec3 vh = v * exp(-.7 * tl) * .62; float sp = length(vh) + 1e-5, a3 = clamp(a2 - tb, 0., sp / 4.2); // one bounce, then it slides till it lies
      go += vh * ab + vh / sp * (sp * a3 - 2.1 * a3 * a3); up = r + vb * ab - 4.905 * ab * ab; w += spin * .5 * ab; flat_ = smoothstep(0., .07, a2 - tb); now = vh * max(0., 1. - 4.2 * a3 / sp); now.y = (vb - 9.81 * ab) * step(a2, tb); }
    vec3 F = P + go; F.y = uO.y + dot(F.xz - uO.xz, uSlope) + max(r, up); now *= step(1e-5, a);
    // nine in ten are gone soon
    float stay = max(step(h5 * .9 + .1 * h2, .13 + .25 * line), cr * step(h6, .6)), size = mix(1., mix(1. - smoothstep(.3, 1., a / (.05 + .42 * h6 * h6)), 1., stay), step(1e-5, a)), held = mix(max(1., uGap * 1.18 / s), 1., smoothstep(0., .05, a)); if (uCalm > .5) size = 1. - smoothstep(.08, .35, age);
    mat3 B = mat3(A, N, cross(A, N)); vec3 ax = normalize(r3 + vec3(1e-4, 2e-4, 3e-4)); B = turn(ax, w + open * .9 * (h7 - .5)) * B; if (flat_ > 0.) { mat3 L = turn(vec3(0., 1., 0.), h1 * 6.283); B = mat3(normalize(mix(B[0], L[0], flat_)), normalize(mix(B[1], L[1], flat_) + 1e-4), normalize(mix(B[2], L[2], flat_))); }
    float near = 0., back = step(uBack, uT);
    if (back > .5) { // home: how far the white line is still away from its place (z runs from nose to tail)
      vec3 T = (uHome[k] * vec4(aP.xyz, 1.)).xyz, M = normalize(mat3(uHome[k]) * aN.xyz + 1e-5); float z = aN.z * 0. + (inverse(uHome[0]) * vec4(T, 1.)).z, dd = z - (${NOSE} + (uT - ${GONE.home}) / ${(GONE.body - GONE.home).toFixed(2)} * ${LONG}) + rag(aP.xyz) * .12; float loose = clamp((dd - .52 - .16 * h6) / .75, 0., 1.), e = loose * loose * (3. - 2. * loose);
      T += M * .004 * h2 + r3 * .008; vec3 mid = mix(T, F, e); mid.y += sin(e * 3.1416) * .22 * h4; now = vec3(0.); size = dd < .02 ? 0. : mix(1., size, smoothstep(.75, 1., loose)); held = mix(max(1., uGap * 1.18 / s), 1., smoothstep(0., .4, loose)); F = mid; near = exp(-max(0., dd) / .10);
      vec3 A2 = normalize(cross(M, abs(M.y) < .9 ? vec3(0., 1., 0.) : vec3(1., 0., 0.))); mat3 C = turn(ax, e * 5.) * mat3(A2, M, cross(A2, M)); B = mat3(normalize(mix(C[0], B[0], e) + 1e-4), normalize(mix(C[1], B[1], e) + 1e-4), normalize(mix(C[2], B[2], e) + 1e-4)); d = max(0., dd); }
    else if (age < 0.) size = 0.;
    float c0 = hh(seed, dot(position, vec3(3., 7., 13.)) + 20.); vec3 c = B * (position * box * (1. - .16 * c0 + .05 * h1) * s * held) * size; if (dot(c, now) < 0.) c -= now / 280. * size; // its own trail, as a film would have it
    vP = F + c; vC = position; vS = vec4(seed, h1 < (man > .5 ? .5 : .24) ? 1. : 0., d, line); vH = vec4((back > .5 ? .8 * exp(-d / .5) + .9 * near : .62 * exp(-d / .30) + 1.5 * exp(-d / .07)) * mix(exp(-a / .05), 1., back) * exp(1.9 * (h2 + h7 - 1.)) + step(h5, .1) * step(1e-5, a) * .8 * exp(-a / .9), smoothstep(.1, .45, a) * (1. - back * exp(-d / .6)), h6, near) * vec4(man > .5 && back < .5 ? .5 : 1., 1., 1., 1.);
    gl_Position = size < .002 ? vec4(2., 2., 2., 1.) : projectionMatrix * viewMatrix * vec4(vP, 1.);
  }`;
export const PIECE_F = /* glsl */ `
  ${COMMON}
  uniform vec3 uLine, uWallN, uWallC; uniform float uT; varying vec3 vP, vC; varying vec4 vS, vH;
  float slit(vec3 r, vec3 a, vec3 b, float w, float l){ vec3 c = cross(a, b); return smoothstep(w, w * .55, abs(dot(r, b))) * smoothstep(l, l * .8, abs(dot(r, c))) * step(0., dot(r, a)); }
  // a small room for the glass to look at: dark, a pale line where the sky begins, the wall he met on one side, and five narrow white windows. They make the glitter
  vec3 room(vec3 r){ float h = r.y; vec3 c = mix(uFog, uFogTop, smoothstep(-.05, .6, h)) * 1.6 + vec3(.010, .020, .030); c += (uLine * .5 + .5) * .13 * exp(-sq(h * 7.)); c = mix(c, c * .3, smoothstep(0., -.35, h));
    float w = max(0., dot(r, -uWallN)); c += uWallC * (.10 + .75 * exp(-sq((h + .02) * 4.))) * smoothstep(.05, .7, w);
    c += vec3(.92, .97, 1.) * 7. * (slit(r, vec3(.36, .80, .48), vec3(.80, 0., -.60), .10, .55) + slit(r, vec3(-.62, .62, -.48), vec3(.61, 0., -.79), .07, .5) + .7 * slit(r, vec3(.1, .34, -.93), vec3(0., .94, .34), .05, .6) + .6 * slit(r, vec3(.9, .2, -.38), vec3(.39, 0., .92), .06, .4) + .5 * slit(r, vec3(-.3, -.5, .8), vec3(.94, 0., .35), .07, .4)); return c; }
  void main(){
    vec3 V = normalize(cameraPosition - vP), n = cross(dFdx(vP), dFdy(vP)); n = n / max(length(n), 1e-9); if (dot(n, V) < 0.) n = -n;
    vec3 q = abs(vC); float f = q.x > q.y && q.x > q.z ? (vC.x > 0. ? 0. : 1.) : q.y > q.z ? (vC.y > 0. ? 2. : 3.) : (vC.z > 0. ? 4. : 5.); vec2 e = f < 1.5 ? vC.yz : f < 3.5 ? vC.xz : vC.xy; // which facet, and where on it
    float o = mod(f * (vH.z > .5 ? 1. : 5.) + floor(vS.x), 6.), hot = o < .5 ? 1. : o < 1.5 ? .34 : o < 2.5 ? .13 : o < 3.5 ? .06 : o < 4.5 ? .03 : .10;
    n = normalize(n + (vec3(sin(e.y * 9. + vS.x), sin(e.x * 8. + vS.x * 2.), sin((e.x - e.y) * 7. + vS.x * 3.))) * .07); // cut, not cast: no facet is quite flat
    float k = clamp(1. - dot(n, V), 0., 1.), F = .04 + .96 * k * k * k * k * k; vec3 I = -V, R = reflect(I, n), T = refract(I, n, .66); // what has gone through it leaves by another facet, and on its way in it is split by the edges behind: seven fields in every facet, each looks somewhere else. That is what makes it glass and not a tile
    float a0 = vS.x * 1.7 + f * 2.1; vec3 u = vec3(step(.13 * sin(vS.x * 3.1 + f), dot(e, vec2(cos(a0), sin(a0)))), step(.17 * sin(vS.x * 5.3 + f), dot(e, vec2(cos(a0 + 2.2), sin(a0 + 2.2)))), step(.16, dot(e, vec2(cos(a0 + 4.1), sin(a0 + 4.1))))); float id = dot(u, vec3(1., 2., 4.)) + f * 8., sub = fract(sin(id * 12.9 + vS.x * 7.7) * 437.58);
    vec3 S = normalize(vec3(sin(id * 3.1 + vS.x * 7.), sin(id * 5.7 + vS.x * 13.), sin(id * 2.3 + vS.x * 17.)) * .9 + T);
    vec3 tint = vS.y > .5 ? vec3(.24, .28, .31) : vec3(.86, .94, .98), c = room(S) * tint * .85 + room(R) * F * 1.3; c += airAt(vP) * .25 * tint;
    c *= .45 + 1.1 * sub; float across = clamp(.5 + .55 * sin(e.x * 5. + vS.x * 5.) * sin(e.y * 4. + vS.x * 3.) + .35 * (e.x + e.y), 0., 1.), h = min(vH.x, 5.) * (hot * .6 + .12) * (.04 + 3.4 * sub * sub * sub) * (.35 + across); if (fract(vS.x * 3.7) < .2) h = min(h, .015);
    vec3 deep = mix(uLine * .6, vec3(.13, .30, .44), .72); c += mix(deep, vec3(.88, .96, 1.), clamp((h - .25) * .8, 0., 1.)) * h * 2.1;
    if (vS.w > .5) c += uLine * (.6 + 2.6 * exp(-max(0., vS.z) / 2.)) * (.05 + 1.5 * sub * sub * sub) * (.3 + across) * (1. - .8 * smoothstep(1., 1.7, uT) * step(vH.w, .01));
    float edge = max(max(min(q.x, q.y), min(q.y, q.z)), min(q.x, q.z)); c += tint * vec3(.45, .62, .72) * smoothstep(.36, .5, edge) * .05; c *= 1. - .45 * vH.y;
    gl_FragColor = vec4(fogged(c, vP), 1.);
  }`;

// the light rings of the wheels, broken into arcs of half a radian that fly on lit
const ARC_V = /* glsl */ `
  attribute vec4 aA; uniform mat4 uPart[${PARTS}]; uniform float uT; uniform vec3 uGo, uOut, uO; uniform vec2 uSlope; varying float vK; ${FRONT}
  void main(){ float s = aA.w, h = fract(sin(s * 91.7) * 4375.5), g = fract(sin(s * 37.3 + 2.) * 4375.5); int k = int(s + .001) < 24 ? 1 : 2; vec3 m = aA.xyz, W = (uPart[k] * vec4(m, 1.)).xyz, c = mat3(uPart[k]) * (position - m); float way = distance(m + vec3(0., k == 1 ? .378 : .358, k == 1 ? -.902 : .9), vec3(0., .42, -1.27)), age = uT - way / 6.3, a = max(0., age - .05);
    vec3 v = uGo * (3. + 7. * h) + uOut * (.2 + 1.1 * g); float vy = .4 + 1.6 * g - 1.2 * h, H = max(.02, W.y - uO.y - dot(W.xz - uO.xz, uSlope)), tl = (vy + sqrt(max(0., vy * vy + 19.62 * H))) / 9.81, a1 = min(a, tl), a2 = min(a - a1, .5); vec3 F = W + v * (a1 + .55 * (a2 - a2 * a2)); F.y = uO.y + dot(F.xz - uO.xz, uSlope) + max(.015, H + vy * a1 - 4.905 * a1 * a1);
    float w = (3. + 9. * g) * a1; vec3 x = normalize(vec3(h - .5, g - .3, .4 - h)); c = c * cos(w) + cross(x, c) * sin(w) + x * dot(x, c) * (1. - cos(w)); if (a2 > 0.) c.y *= 1. - smoothstep(0., .1, a2); float e = smoothstep(.35, 1.05, a); c *= 1. - .0 * e; vK = age < 0. ? 0. : (1. - e) * (.45 + 1.6 * exp(-age / .10));
    gl_Position = vK <= 0. ? vec4(2., 2., 2., 1.) : projectionMatrix * viewMatrix * vec4(F + c, 1.); }`;
export const RING_F = /* glsl */ `
  ${COMMON} varying vec2 vQ; uniform float uT; uniform vec3 uLine; varying vec3 vP;
  void main(){ float r = length(vQ), R = 16. * uT, px = fwidth(r) + 1e-4, w = max(.010 + .006 * R, px), k = exp(-sq((r - R) / w)) * min(1., (.010 + .006 * R) / px) , trail = exp((r - R) * 5.) * step(r, R); vec2 g = abs(fract(vQ / .125) - .5) * .125, gw = fwidth(vQ) + 1e-4; float seam = (smoothstep(gw.x * 1.2, 0., g.x) * min(1., .002 / gw.x) + smoothstep(gw.y * 1.2, 0., g.y) * min(1., .002 / gw.y));
    float die = exp(-R * .55); vec3 c = (mix(uLine, vec3(1.), .55) * k * 5. + uLine * trail * (.05 + .5 * seam)) * die; gl_FragColor = vec4(c, 1.); }`;

/** the skin: the machine's own paint, cut. In front of the edge it cracks into tiles, behind the edge there is nothing. who: 0 body, 1 and 2 the wheels, 3 the rider */
export function cutOf(mat, who, own) {
  const m = new THREE.ShaderMaterial({ uniforms: { ...mat.uniforms, ...own, uWho: { value: who } }, side: mat.side, defines: { ...mat.defines }, vertexShader: mat.vertexShader, fragmentShader: mat.fragmentShader });
  m.fragmentShader = mat.fragmentShader.replace('vec3 V = normalize(cameraPosition - vP), n = normalize(vN);', 'vec3 V = normalize(cameraPosition - vP), n = normalize(vN + gTilt);').replace(/void main\(\)\{ shade\(\);/, /* glsl */ `
      ${FRONT}
      float two(float a, float b){ return fract(sin(a * 12.9898 + b * 78.233) * 437.5853); }
      float rim(vec2 f, float s){ f = min(f, 1. - f); return min(f.x, f.y) * s; } // metres to the nearest seam
      void main(){
        vec3 q = (uInv * vec4(vP, 1.)).xyz, qx = dFdx(vP), qy = dFdy(vP); float man = step(2.5, uWho), px = .5 * (length(qx) + length(qy)), D, back = step(uBack, uT);
        if (back > .5) D = ${NOSE} + (uT - ${GONE.home}) / ${(GONE.body - GONE.home).toFixed(2)} * ${LONG} - q.z - rag(q) * .12; else D = wayTo(q, man) - (man > .5 ? ${GONE.man[1].toFixed(1)} * (uT - ${GONE.man[0]}) : ${GONE.machine[1].toFixed(1)} * uT);
        float s = man > .5 ? .055 : .090; vec2 c; if (uWho > .5 && man < .5) { vec2 w = q.zy - (uWho < 1.5 ? vec2(-.902, .378) : vec2(.9, .358)); float r = length(w); c = vec2(atan(w.x, w.y) * .36, atan(q.x, r - .24) * .17); } else c = vec2(q.z - q.y * .35, atan(q.x, q.y - (man > .5 ? .62 : .42)) * (man > .5 ? .20 : .30)); // rows round the wheel, or round the spine
        c = c / s + 40.; c.x += sin(c.y * 1.3) * .16 + sin(c.y * .37 + 1.) * .3; c.y += sin(c.x * .9) * .13; c.x += two(floor(c.y), 7.);
        float h0 = two(floor(c.x), floor(c.y)), h1 = two(floor(c.x * 2.) + 3., floor(c.y * 2.)), h2 = two(floor(c.x * 4.), floor(c.y * 4.) + 5.), small = step(D, man > .5 ? .07 : .34 + (h0 - .5) * .34), tiny = small * step(D, man > .5 ? -1. : .13 + (h1 - .5) * .16);
        float e = min(rim(fract(c), s), min(rim(fract(c * 2.), s * .5) + 1. - small, rim(fract(c * 4.), s * .25) + 1. - tiny)), hh = mix(mix(h0, h1, small), h2, tiny); if (D + (hh - .5) * .07 * (1. - back) < 0.) discard;
        float P = max(D, 0.), w = .0006 + .0014 * exp(-P / .16) + .0022 * exp(-P / .05), W = max(w, px * .7), seam = smoothstep(W + px * .6, W - px * .4, e) * min(1., w / W * 1.4), far = clamp(1. - (P + (h0 - .5) * .25) / (man > .5 ? .17 : .46), 0., 1.); far = far * far * (3. - 2. * far) * (1. - back);
        float vary = two(floor(c.x) + 9., floor(c.y * 2.)); vary = (.03 + 1.6 * vary * vary * vary) * (uWho > .5 && man < .5 ? 1. : smoothstep(.02, .13, length(q.xy - vec2(0., man > .5 ? .62 : .42)))) * min(1., .004 / max(px, .0001)); float power = (9. * exp(-P / .10) + 1.5 * exp(-P / .32)) * far * vary * (man > .5 ? .24 : 1.), wash = hh * hh * exp(-P / .06) * (man > .5 ? .06 : .8) * (1. - back);
        gTilt = (fract(hh * vec3(7.31, 14.62, 21.93)) * 2. - 1.) * .20 * exp(-P / .28) * step(.001, far) * (1. - back);
        shade(); float E = (seam + .10 * exp(-e / .0045)) * power + wash; float white = back * exp(-sq(D / max(.010, px * 1.1))) * 9.; gOut.rgb *= 1. - .6 * seam * step(.001, far);
        gOut.rgb += mix(uLine, vec3(.86, .96, 1.), clamp((E - .5) * .28, 0., 1.)) * E + vec3(.95, .99, 1.) * white;`).replace('vec4 gOut; void shade(){', 'vec4 gOut; vec3 gTilt = vec3(0.); uniform mat4 uInv; uniform float uT, uWho, uBack; uniform vec3 uLine; void shade(){');
  return m;
}

export function createGone(ctx) {
  const own = { uT: { value: 0 }, uBack: { value: GONE.home }, uInv: { value: new THREE.Matrix4() }, uLine: { value: new THREE.Color('#8ff2ff') } };
  const fly = { ...U, ...own, uPart: { value: Array.from({ length: PARTS }, () => new THREE.Matrix4()) }, uHome: { value: Array.from({ length: PARTS }, () => new THREE.Matrix4()) }, uGap: { value: 0.02 }, uCalm: { value: 0 }, uGo: { value: new THREE.Vector3(0, 0, -1) }, uOut: { value: new THREE.Vector3(1, 0, 0) }, uO: { value: new THREE.Vector3() }, uSlope: { value: new THREE.Vector2() }, uWallN: { value: new THREE.Vector3(1, 0, 0) }, uWallC: { value: new THREE.Color(0, 0, 0) } };
  const box = new THREE.BoxGeometry(1, 1, 1), geo = new THREE.InstancedBufferGeometry(); { const key = new Map(), P = [], I = [], p = box.attributes.position; for (let i = 0; i < p.count; i++) { const k = `${p.getX(i)},${p.getY(i)},${p.getZ(i)}`; if (!key.has(k)) { key.set(k, P.length / 3); P.push(p.getX(i), p.getY(i), p.getZ(i)); } } for (const i of box.index.array) I.push(key.get(`${p.getX(i)},${p.getY(i)},${p.getZ(i)}`)); geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); geo.setIndex(I); box.dispose(); }
  const pieces = new THREE.Mesh(geo, new THREE.ShaderMaterial({ uniforms: fly, vertexShader: PIECE_V, fragmentShader: PIECE_F })), ringMat = new THREE.ShaderMaterial({ uniforms: { ...U, ...own }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -16, vertexShader: 'varying vec2 vQ; varying vec3 vP; void main(){ vQ = position.xz; vec4 w = modelMatrix * vec4(position, 1.); vP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }', fragmentShader: RING_F });
  const ring = new THREE.Mesh(new THREE.PlaneGeometry(16, 16).rotateX(-Math.PI / 2), ringMat), arcs = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.ShaderMaterial({ uniforms: fly, vertexShader: ARC_V, fragmentShader: 'varying float vK; uniform vec3 uLine; void main(){ gl_FragColor = vec4(mix(uLine, vec3(.9, .98, 1.), .35) * vK * 2.6, 1.); }' }));
  const group = new THREE.Group(); group.name = 'gone'; for (const o of [pieces, arcs, ring]) { o.frustumCulled = false; group.add(o); } ring.renderOrder = 3; group.visible = false; ctx.add(group);
  let from = null, work = null, ready = false, cut = null, N = 0, man = null, broke = null, fresh = false; const M = new THREE.Matrix4(), A = new THREE.Vector3(), B = new THREE.Vector3(), o1 = {}, white = new THREE.Color('#eaf8ff');

  const partsOf = (v) => [{ g: v.whole, m: v.body, k: 0, at: [0, 0, 0] }, ...v.wheels.map((w) => ({ g: w.disc.geometry, m: w.disc, k: w.front ? 1 : 2, at: [0, w.y, w.hub.position.z] })), { g: v.man.geo, m: v.rider, k: 3, at: [0, 0, 0] }];
  /** the points of its skin, one to a little cube, so that they lie as evenly as pieces of one crystal. A few milliseconds at a time */
  function* take(v) {
    const want = ctx.phone ? PIECES.phone : ctx.low?.() ? PIECES.low : PIECES.high, P = partsOf(v).map((p) => { const a = p.g.attributes, I = p.g.index.array, sum = new Float32Array(I.length / 3); let s = 0; for (let t = 0; t < sum.length; t++) { A.fromBufferAttribute(a.position, I[t * 3 + 1]).sub(B.fromBufferAttribute(a.position, I[t * 3])); const x = A.x, y = A.y, z = A.z; A.fromBufferAttribute(a.position, I[t * 3 + 2]).sub(B); s += 0.5 * Math.hypot(y * A.z - z * A.y, z * A.x - x * A.z, x * A.y - y * A.x) * (LIT.has(Math.floor(a.aS.getX(I[t * 3]))) ? 1.6 : 1); sum[t] = s; } return { ...p, a, I, sum, s }; }); yield;
    const all = P.reduce((s, p) => s + p.s, 0), many = want * 5, C = []; let n = 0;
    for (const p of P) { let t = 0; const m = Math.round((many * p.s) / all); for (let i = 0; i < m; i++) { const u = ((i + hash(++n)) / m) * p.s; while (t < p.sum.length - 1 && p.sum[t] < u) t++; let r1 = hash(n + 0.31), r2 = hash(n + 0.77); if (r1 + r2 > 1) { r1 = 1 - r1; r2 = 1 - r2; } C.push([p, t, r1, r2]); if (n % 1500 === 0) yield; } }
    const at = (c, W, Q) => { const [p, t, r1, r2] = c, i = p.I[t * 3], j = p.I[t * 3 + 1], k = p.I[t * 3 + 2], x = p.a.position.array, y = p.a.normal.array, r0 = 1 - r1 - r2; for (let q = 0; q < 3; q++) { W[q] = x[i * 3 + q] * r0 + x[j * 3 + q] * r1 + x[k * 3 + q] * r2; Q[q] = y[i * 3 + q] * r0 + y[j * 3 + q] * r1 + y[k * 3 + q] * r2; } }, W = [0, 0, 0], Q = [0, 0, 0];
    // the size of the cubes that leaves as many as we want: found by halving
    let lo = 0.004, hi = 0.14, keep = null; const X = new Float32Array(C.length * 3); for (let i = 0; i < C.length; i++) { at(C[i], W, Q); const p = C[i][0]; for (let q = 0; q < 3; q++) X[i * 3 + q] = W[q] + p.at[q]; if (i % 4000 === 0) yield; }
    for (let turn = 0; turn < 11; turn++) { const g = (lo + hi) / 2, seen = new Set(), l = []; for (let i = 0; i < C.length; i++) { const k = (Math.floor(X[i * 3] / g) + 512) * 1048576 + (Math.floor(X[i * 3 + 1] / g) + 512) * 1024 + Math.floor(X[i * 3 + 2] / g) + 512; if (!seen.has(k)) { seen.add(k); l.push(i); } } if (l.length > want) lo = g; else { hi = g; keep = l; } yield; }
    // the rider's come last, so that one piece of the list can be sent anew
    keep.sort((a, b) => (C[a][0].k === 3) - (C[b][0].k === 3) || hash(a) - hash(b)); const aP = new Float32Array(keep.length * 4), aN = new Float32Array(keep.length * 4), first = keep.findIndex((i) => C[i][0].k === 3);
    keep.forEach((i, n) => { const c = C[i], p = c[0]; at(c, W, Q); const lit = LIT.has(Math.floor(p.a.aS.getX(p.I[c[1] * 3]))), deep = lit ? 0 : hash(i + 0.5) ** 1.5 * 0.03, l = Math.hypot(...Q) || 1; for (let q = 0; q < 3; q++) { aP[n * 4 + q] = W[q] - (Q[q] / l) * deep; aN[n * 4 + q] = Q[q] / l; } aP[n * 4 + 3] = p.k + 0.02 + 0.96 * hash(i + 0.9); aN[n * 4 + 3] = way(X[i * 3], X[i * 3 + 1], X[i * 3 + 2], p.k === 3) + (lit ? 100 : 0); });
    geo.setAttribute('aP', new THREE.InstancedBufferAttribute(aP, 4)); geo.setAttribute('aN', new THREE.InstancedBufferAttribute(aN, 4)); geo.instanceCount = N = keep.length; fly.uGap.value = hi; man = { first, list: first < 0 ? [] : keep.slice(first).map((i) => C[i]), at }; yield;
    // the rings: where the lit points of each wheel lie
    { const V = [], S = [], I = []; for (let w = 0; w < 2; w++) for (const side of [-1, 1]) { const hub = v.wheels[w], R = [], E = []; for (let i = 0; i < keep.length; i++) { const j = keep[i]; if (aN[i * 4 + 3] < 99) continue; const x = X[j * 3], y = X[j * 3 + 1] - hub.y, z = X[j * 3 + 2] - hub.hub.position.z, r = Math.hypot(y, z); if (Math.sign(x) === side && r > 0.18 && r < 0.4) { R.push(r); E.push(Math.abs(x)); } } R.sort((a, b) => a - b); E.sort((a, b) => a - b); const r = R[R.length >> 1] || 0.29, x = side * (E[E.length >> 1] || 0.2);
      for (let k = 0; k < 12; k++) { const s = w * 24 + (side > 0 ? 12 : 0) + k, a0 = ((k + 0.12 * hash(s)) / 12) * 6.2832, len = 0.28 + 0.2 * hash(s + 9), m = [x, Math.cos(a0 + len / 2) * r, Math.sin(a0 + len / 2) * r]; for (let j = 0; j <= 6; j++) for (let c = 0; c < 4; c++) { const a = a0 + (len * j) / 6, t = 0.0034 * (j === 0 || j === 6 ? 0.3 : 1), rr = r + (c & 1 ? t : -t), n = V.length / 3; V.push(x + (c & 2 ? t : -t), Math.cos(a) * rr, Math.sin(a) * rr); S.push(...m, s + 0.01); if (j < 6) { const d = [1, 3, 0, 2][c]; I.push(n, n + 4, n - c + d, n - c + d, n + 4, n - c + d + 4); } } } }
      arcs.geometry.setAttribute('position', new THREE.Float32BufferAttribute(V, 3)); arcs.geometry.setAttribute('aA', new THREE.Float32BufferAttribute(S, 4)); arcs.geometry.setIndex(I); arcs.material.side = THREE.DoubleSide; }
  }
  const way = (x, y, z, he) => Math.hypot(x, y - (he ? 0.8 : 0.42), z - (he ? -0.1 : -1.27)) + Math.sin(x * 17 + y * 11 + z * 5) * 0.022 + Math.sin(y * 23 - z * 19 + 1.7) * 0.016 + Math.sin(x * 31 + z * 37 + 0.6) * 0.01;
  const drop = () => { for (const c of cut || []) { c.m.dispose(); if (c.k === 3) c.g.dispose(); c.o.removeFromParent(); } cut = null; }, poseOf = (g) => { const c = new THREE.BufferGeometry(); c.setIndex(g.index); c.setAttribute('aS', g.attributes.aS); if (g.attributes.aU) c.setAttribute('aU', g.attributes.aU); for (const n of ['position', 'normal']) c.setAttribute(n, g.attributes[n].clone()); return c; };
  /** get ready for this machine: its points, and its paint with the cut in it. Until all of it is there a hit only hides him */
  function prepare(v, ms) {
    if (from !== v) { from = v; ready = false; drop(); cut = null; work = take(v); }
    if (work) { const t = performance.now(); let r; do r = work.next(); while (!r.done && performance.now() - t < ms); if (r.done) work = null; }
    if (!work && !cut) { cut = partsOf(v).map((p) => { const m = cutOf((p.k === 3 && v.suit) || v.mat, p.k, own), g = p.k === 3 ? poseOf(p.g) : p.g, o = new THREE.Mesh(g, m); o.frustumCulled = o.visible = o.matrixAutoUpdate = false; group.add(o); return { k: p.k, m, o, g, live: p.g }; }); ready = true; } // they hang there unseen, so that the shader is asked for early (warm.js)
  }
  /** the parts as they are drawn while he is in pieces: copies with the cut in their paint, so that he stays as he was in the moment of the blow, whatever the rules do with him meanwhile */
  const show = (on) => { for (const c of cut || []) c.o.visible = on; }, stand = (at) => { for (const c of cut) { c.o.matrix.copy(at[c.k]); c.o.matrixWorldNeedsUpdate = true; } };
  const placeOf = (v, to) => { v.root.updateMatrixWorld(true); for (const p of partsOf(v)) to[p.k].copy(p.m.matrixWorld); };
  /** the picture in which it happens: where every part lies, how he sits, which way the road goes and where the wall is */
  function begin(v, S) {
    placeOf(v, fly.uPart.value); own.uInv.value.copy(fly.uPart.value[0]).invert(); sample(main, S.d, o1); const s = Math.sin(o1.h), c = Math.cos(o1.h); fly.uGo.value.set(s, 0, -c); fly.uO.value.copy(v.root.position); { const k = Math.tan(o1.cam || 0), g = o1.g || 0; fly.uSlope.value.set(g * s - k * c, -g * c - k * s); fly.uO.value.y = o1.y + (v.root.position.x - o1.x) * fly.uSlope.value.x + (v.root.position.z - o1.z) * fly.uSlope.value.y; }
    fly.uOut.value.set(c, 0, s).multiplyScalar(broke.side); /* side: which way is off the wall, 1 = to the right */ fly.uWallN.value.copy(fly.uOut.value); const W = [0, 0, 0], Q = [0, 0, 0], P = geo.attributes.aP, E = geo.attributes.aN;
    if (man?.first >= 0) { const f = man.first; man.list.forEach((q, i) => { man.at(q, W, Q); const n = (f + i) * 4, l = Math.hypot(...Q) || 1, lit = E.array[n + 3] > 99 ? 100 : 0; for (let a = 0; a < 3; a++) { P.array[n + a] = W[a]; E.array[n + a] = Q[a] / l; } E.array[n + 3] = way(...W, true) + lit; }); for (const a of [P, E]) { a.clearUpdateRanges(); a.addUpdateRange(f * 4, man.list.length * 4); a.needsUpdate = true; } }
    ring.position.copy(A.set(0, 0.42, -1.27).applyMatrix4(fly.uPart.value[0])); ring.position.y = fly.uO.value.y + (ring.position.x - fly.uO.value.x) * fly.uSlope.value.x + (ring.position.z - fly.uO.value.z) * fly.uSlope.value.y + 0.012; ring.quaternion.setFromUnitVectors(B.set(0, 1, 0), A.set(-fly.uSlope.value.x, 1, -fly.uSlope.value.y).normalize());
    { const c = cut.find((q) => q.k === 3), a = c.live.attributes, b = c.g.attributes; for (const n of ['position', 'normal']) { b[n].array.set(a[n].array); b[n].needsUpdate = true; } } // how he sits
    // the wall he met takes the colour of whoever drew the nearest light, or of the city
    fly.uWallC.value.copy(U.uGlowC.value).multiplyScalar(0.25);
  }
  return {
    pieces: () => N, ready: () => ready, group,
    enter(S) { show(false); group.visible = false; broke = null; own.uLine.value.set(S.light?.me?.line || '#8ff2ff'); },
    step(S, dt, see) {
      const v = ctx.me(); if (!v?.man || !v.whole) { if (S.down > 0 && S.down < 1.2) v.root.visible = false; return; } if (!S.down) { if (broke) { show(false); group.visible = false; broke = null; } prepare(v, S.count > 0 ? 6 : 2); return; }
      const last = !!S.light?.last, t = S.down; /* his last life: the pieces stay where they fell */ if (last) v.root.visible = false; own.uBack.value = last ? NEVER : GONE.home; if (!ready || from !== v || (t >= GONE.body && !last)) { show(false); group.visible = false; if (t < 1.2) v.root.visible = false; return; }
      if (!broke) { broke = { side: S.x > 0 ? -1 : 1 }; fresh = true; } if (fresh) { fresh = false; begin(v, S); }
      own.uT.value = t; fly.uCalm.value = see.full ? 0 : 1; v.root.visible = false; show(t < 0.72 || (t > GONE.home && !last)); group.visible = true; ring.visible = see.full && t < 0.5; arcs.visible = see.full && t < (last ? GONE.home : 1.4); pieces.visible = true;
      placeOf(v, fly.uHome.value); if (t < GONE.home || last) stand(fly.uPart.value); else { stand(fly.uHome.value); own.uInv.value.copy(fly.uHome.value[0]).invert(); }
      if (t < 0.1) ctx.smoke.clear(); // no dust and no splinters of tin: he is made of light
      if (see.full && t < 0.25) { const f = Math.exp(-t / 0.022), g = Math.exp(-t / 0.09); A.set(0, 0.42, -1.27).applyMatrix4(fly.uPart.value[0]); B.copy(ctx.camera.position).sub(A).normalize(); ctx.glows.add(A.x + B.x * 0.3, A.y + B.y * 0.3, A.z + B.z * 0.3, 1.1 + 5 * t, white, 7 * f); ctx.glows.add(A.x + B.x * 0.3, A.y + B.y * 0.3, A.z + B.z * 0.3, 3.4, own.uLine.value, 0.9 * g); ctx.glows.add(A.x, A.y + 0.35, A.z, 2.4 + 8 * t, white, 3.4 * Math.exp(-t / 0.045)); /* it spills round him, for the one who rides behind */ ctx.pools.add(A.x, ring.position.y + 0.03, A.z, 4.6, own.uLine.value, 0.8 * g); }
    },
    /** e.type 'shatter': { side, V, d, x, phi, lean } where he broke and how he lay · 'rebuild': he rides again */
    on(e) { if (e.type === 'shatter') { broke = { side: e.side || 1 }; fresh = true; } },
    leave() { show(false); group.visible = false; broke = null; },
    dispose() { drop(); for (const o of [pieces, arcs, ring]) { o.geometry.dispose(); o.material.dispose(); } group.removeFromParent(); },
  };
}
