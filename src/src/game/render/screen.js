// WHAT IS LAID OVER THE FINISHED PICTURE OF THE WORLD: dark corners (AO), the rays of the air (air.js, createRays) and the smear of motion.
// Everything here reads the picture's own depth. It is worked out small and laid on in a shader that touches every point anyway, so it never costs a pass of its own:
//   nobody in the seat: in the last pass (post.js, Final).   in the seat: in the pass that puts the world behind the cabin (seats.js, CockpitPass), so the cabin stays clean.
//   photo mode: in the three shaders there that look at the raw picture (photo.js), without the smear.
//   c = screen(uv, c);     uv: 0..1, c: what the picture shows there. Whoever includes SCREEN has first said #define WORLD <the sampler with the picture>
// uFxAo, uFxRays, uFxBlur 0..1: the rungs. 0 = skip it. #define BARE: this machine never has any of them (a phone, LOW), and its shader does not carry them; with AIR (LOW on a computer) it has the light in the air of the light world, which is only arithmetic. #define STILL: nothing ever moves in this picture (photo mode), so it is spared the smear. What burns (brighter than about 1) is not darkened. The car you drive and what stands still are never smeared.
import * as THREE from 'three';
import { RAYS } from './air.js';
import { BEAM } from './beam.js';
import { GAS, GAS_U } from './light-air.js'; // the air of the world of light: nought everywhere else

const none = (v) => { const t = new THREE.DataTexture(new Uint8Array(v), 1, 1); t.needsUpdate = true; return t; }, m4 = (n) => Array.from({ length: n }, () => new THREE.Matrix4());
export const MOVERS = 12; // so many cars have a movement of their own

/** the uniforms all of it shares. post.js fills them for every picture */
export const EYE_U = {
  ...GAS_U,
  uFxAo: { value: 0 }, uFxRays: { value: 0 }, uFxBlur: { value: 0 }, uFxBeam: { value: 0 },
  uLaid: { value: 1 },                                 // 0 = this shader is not to lay anything on: somebody before it has
  tAo: { value: none([255, 255, 255, 255]) }, tRays: { value: none([0, 0, 0, 0]) }, tBeam: { value: none([0, 0, 0, 0]) },
  tDepth: { value: null },                             // the depth of the world, 0..1 as the card keeps it, one sample a point. Read it with texelFetch or textureLod
  uDots: { value: new THREE.Vector4(1, 1, 1, 1) },       // 1 / width, 1 / height, width, height of the whole picture
  uNearFar: { value: new THREE.Vector2(0.12, 4200) },
  uInvP: { value: new THREE.Matrix4() },               // from the screen (-1..1) to the eye's own space: metres right, up, minus ahead
  uCamW: { value: new THREE.Matrix4() },               // from there into the world
  uBack: { value: new THREE.Matrix4() },               // from the eye's space now to where that point stood on the screen in the last picture, for whatever stands still. The turning of the lens is left out (smear)
  uCut: { value: 1 },                                  // 1 = the last picture was of something else: nothing may smear
  uShut: { value: 0 },                                 // how much of the way between two pictures the shutter was open (opened)
  uTick: { value: 0 },                                 // counts the pictures, 0..63: turns the noise
  uMoverN: { value: 0 }, uMoverIn: { value: m4(MOVERS) }, // from the eye's space into the box of car i: inside when all three lie within -1..1
  uMoverBack: { value: m4(MOVERS) },                   // like uBack, for a point that rides on car i
  uMoverAt: { value: Array.from({ length: MOVERS }, () => new THREE.Vector4()) }, // where that box lies on the screen: left, low, right, high, 0..1
};

/** helpers, for every pass that reads the depth: metres(uv) ahead of the lens, eyeAt(uv) = the point in the eye's space */
export const DEPTH = /* glsl */ `
uniform highp sampler2D tDepth; uniform vec4 uDots; uniform vec2 uNearFar; uniform mat4 uInvP, uCamW; uniform float uTick;
float deep(vec2 uv){ return textureLod(tDepth, uv, 0.).x; }
float metres(vec2 uv){ return uNearFar.x * uNearFar.y / (uNearFar.y - deep(uv) * (uNearFar.y - uNearFar.x)); }
vec3 eyeAt(vec2 uv){ vec4 p = uInvP * vec4(vec3(uv, deep(uv)) * 2. - 1., 1.); return p.xyz / p.w; }
`;

const AO_R = '1.1', AO_FAR = '70.'; // metres: how far a corner reaches, and where there is none any more

export const SCREEN = /* glsl */ `
#ifdef BARE
#define uFxBlur 0.
#ifdef AIR
${DEPTH}${GAS}
uniform float uLaid; vec3 screen(vec2 uv, vec3 c){ return gas(uv, c); }
#else
#define uLaid 0.
vec3 screen(vec2 uv, vec3 c){ return c; }
#endif
#else
${DEPTH}
uniform float uFxAo, uFxRays, uFxBlur, uFxBeam, uLaid, uCut, uShut; uniform highp sampler2D tAo; uniform sampler2D tRays, tBeam; uniform mat4 uBack;
${RAYS}${BEAM}${GAS}
// The corners are half the size. Each point takes from the four round it only what lies as deep as itself: the edge of a car never gets the shade of the wall behind it
float corners(vec2 uv){ float d = deep(uv); if (d >= 1.) return 1.; float z = uNearFar.x * uNearFar.y / (uNearFar.y - d * (uNearFar.y - uNearFar.x)); if (z > ${AO_FAR}) return 1.;
  vec2 q = (uv * uDots.zw - .5) * .5, f = fract(q); ivec2 i = ivec2(floor(q)), m = textureSize(tAo, 0) - 1; float s = 0., n = 0.;
  for (int k = 0; k < 4; k++) { ivec2 o = ivec2(k & 1, k >> 1); vec2 a = texelFetch(tAo, clamp(i + o, ivec2(0), m), 0).xy; float w = ((o.x == 1 ? f.x : 1. - f.x) * (o.y == 1 ? f.y : 1. - f.y) + .02) / (.004 + abs(a.y - z) / z); s += a.x * w; n += w; }
  return s / n; }
// THE SMEAR OF MOTION. What this point did while the shutter was open, and the picture gathered along it: sixteen looks at most, in steps of two and a half points at the most on a screen of 720 lines.
// The world smears by the way the lens has gone, never by the way it has turned: what lies far ahead stays as sharp as it was, and a bend or a knock does not wipe the picture.
// A car rides in a box of its own and has its own way. Nothing is ever gathered from one box into another, or from what stands in front: a car leaves no trail on the road and the road none on the car
#ifdef STILL
vec3 smear(vec2 uv, vec3 c){ return c; }
#else
uniform float uMoverN; uniform mat4 uMoverIn[${MOVERS}], uMoverBack[${MOVERS}]; uniform vec4 uMoverAt[${MOVERS}];
// The three nearest cars whose place on the screen lies within reach of this point. Asked once, so that the looks below ask three boxes at most and most points none at all: every car for every look was
// a loop inside a loop, which Windows takes seconds to translate and the card pays for at every point of the road
ivec3 crowd(vec2 lo, vec2 hi){ ivec3 c = ivec3(-1); int n = int(uMoverN + .5); for (int i = 0; i < ${MOVERS}; i++) { vec4 r = uMoverAt[i]; if (i < n && c.z < 0 && lo.x < r.z && lo.y < r.w && hi.x > r.x && hi.y > r.y) { if (c.x < 0) c.x = i; else if (c.y < 0) c.y = i; else c.z = i; } } return c; }
bool rides(int i, vec3 p){ if (i < 0) return false; vec3 q = abs((uMoverIn[i] * vec4(p, 1.)).xyz); return max(q.x, max(q.y, q.z)) < 1.; }
int rider(ivec3 c, vec3 p){ return rides(c.x, p) ? c.x : rides(c.y, p) ? c.y : rides(c.z, p) ? c.z : -1; }
float sane(float x){ uint u = floatBitsToUint(x) & 0x7fffffffu; return u > 0x7f800000u ? 0. : clamp(x, 0., 16.); } // see ok3 in post.js: one bad point must not become sixteen
vec3 lies(vec2 q, float z){ return vec3((q.x * 2. - 1.) * uInvP[0][0] + uInvP[3][0], (q.y * 2. - 1.) * uInvP[1][1] + uInvP[3][1], -1.) * z; } // eyeAt, when the metres are known
vec3 smear(vec2 uv, vec3 c){
  float d = deep(uv); if (d >= 1.) return c;
  vec3 p = eyeAt(uv); vec2 most = 22. * uDots.w / 720. * uDots.xy; ivec3 who = crowd(uv - most, uv + most); int k = rider(who, p); vec4 b = (k < 0 ? uBack : uMoverBack[k]) * vec4(p, 1.); if (b.w < .1) return c;
  vec2 v = (uv - (b.xy / b.w * .5 + .5)) * uShut * uDots.zw; float l = length(v), unit = uDots.w / 720., len = min(max(l - 1.5 * unit, 0.), 40. * unit) * uFxBlur * mix(.35, 1., smoothstep(.1, .42, length((uv - vec2(.5, .54)) * vec2(1.15, 1.)))); // the road you are looking for lies in the middle of the picture, and it stays sharp. And up to a point and a bit nothing happens at all: it comes in from there without a step
  if (len < .3) return c;
  bool rim = false; if (who.x >= 0) for (int i = 0; i < 4; i++) { vec2 q = uv + vec2(i < 2 ? float(i * 2 - 1) : 0., i > 1 ? float(i * 2 - 5) : 0.) * uDots.xy; if (rider(who, lies(q, metres(q))) != k) rim = true; } if (rim) return c; // the outline itself: this point is half car and half road, and has the depth of only one of them. It stays, or the car would get teeth
  v *= len / l; float n = 2. * clamp(ceil(len / (4.8 * unit)), 2., 8.), z = -p.z, near = z - .5 - .02 * z, w = 1.;
  float w0 = 1. / (1. + max(c.r, max(c.g, c.b))); vec3 s = c * w0; w = w0; // a tube many times brighter than white would draw its every look as a step of its own: the brighter, the less it weighs, and the streak runs out evenly. So no noise is needed, and there is none
  for (int j = 0; j < 16; j++) { float i = float(j); vec2 q = uv + v * ((i + .5) / n - .5) * uDots.xy; if (i < n && q.x >= 0. && q.y >= 0. && q.x <= 1. && q.y <= 1.) { // nothing leaves the loop early: Windows writes it out in full, and every way out makes that longer
    float zq = metres(q); if (zq >= near && (who.x < 0 || rider(who, lies(q, zq)) == k)) {
    vec3 a = textureLod(WORLD, q, 0.).rgb; a = vec3(sane(a.r), sane(a.g), sane(a.b)); float wa = 1. / (1. + max(a.r, max(a.g, a.b))); s += a * wa; w += wa; } } }
  return s / w; }
#endif
vec3 screen(vec2 uv, vec3 c){
  if (uFxBlur > 0. && uCut < .5) c = smear(uv, c);
  if (uFxAo > 0.) { float hot = max(c.r, max(c.g, c.b)); if (hot < 1.) { float a = corners(uv); c *= mix(1., a * (.5 + .5 * a), uFxAo * .92 * (1. - smoothstep(.35, 1., hot))); } } // a tube, a lamp or a flame has no dark corners
  c = gas(uv, c);
  c = airRays(uv, c); // the light in the air lies over everything, the dark corners too
#ifndef LATER
  c = airBeams(uv, c); // and that of your own lamps (beam.js). LATER: the photo mode lays it on behind its lens
#endif
  return c; }
#endif
`;

/** THE CORNERS, a small picture. E: see createRays in air.js
 *  Half the size. Every point looks along two lines on the screen, four steps each way, how high the things beside it stand over its own ground (its horizon), and how much of the open
 *  sky that leaves. The lines are turned from point to point in a square of four by four, and the two sweeps after it are exactly four points wide: the turning cancels out to nothing,
 *  so there is no grain, and it is the same in every picture, so nothing crawls. x = how open it is, y = how many metres ahead */
const AO_VERT = 'void main(){ gl_Position = vec4(position.xy, 0., 1.); }';
export function createAo(E) {
  const { u, draw } = E, make = () => new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, format: THREE.RGFormat, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthBuffer: false }), a = make(), b = make();
  const pass = (uniforms, fragmentShader) => new THREE.ShaderMaterial({ uniforms, vertexShader: AO_VERT, fragmentShader, depthTest: false, depthWrite: false, blending: THREE.NoBlending });
  const look = pass({ tDepth: u.tDepth, uDots: u.uDots, uNearFar: u.uNearFar, uInvP: u.uInvP, uCamW: u.uCamW, uTick: u.uTick }, /* glsl */ `precision highp float; precision highp int;
    ${DEPTH}
    const float R = ${AO_R}, PI = 3.14159265;
    vec3 at(ivec2 p){ p = clamp(p, ivec2(0), ivec2(uDots.zw) - 1); float d = texelFetch(tDepth, p, 0).x; vec4 q = uInvP * vec4((vec3((vec2(p) + .5) * uDots.xy, d)) * 2. - 1., 1.); return q.xyz / q.w; }
    float bow(float x){ x = clamp(x, -1., 1.); float a = abs(x), r = (1.5707288 + a * (-.2121144 + a * (.074261 - a * .0187293))) * sqrt(1. - a); return x < 0. ? PI - r : r; } // acos, and never out of its range
    float raw(ivec2 p){ return texelFetch(tDepth, clamp(p, ivec2(0), ivec2(uDots.zw) - 1), 0).x; } // on a flat wall this number runs in a straight line over the screen, metres do not
    float off(ivec2 c, ivec2 o){ return abs(raw(c) - 2. * raw(c + o) + raw(c + o * 2)); }
    void main(){
      ivec2 c = ivec2(gl_FragCoord.xy) * 2; vec3 p = at(c); float z = -p.z; if (z > ${AO_FAR}) { gl_FragColor = vec4(1., min(z, 6e4), 0., 1.); return; }
      // which way the ground faces: from the neighbours on the side where the slope goes on as it is. Not simply from the nearer one: paint on the road lies a little nearer in the depth than it is, and would bend it
      vec3 l = p - at(c - ivec2(1, 0)), r = at(c + ivec2(1, 0)) - p, d = p - at(c - ivec2(0, 1)), t = at(c + ivec2(0, 1)) - p; ivec2 e = ivec2(uDots.zw) - 3;
      bool lf = c.x > 1 && (c.x > e.x || off(c, ivec2(-1, 0)) < off(c, ivec2(1, 0))), dn = c.y > 1 && (c.y > e.y || off(c, ivec2(0, -1)) < off(c, ivec2(0, 1)));
      vec3 n = cross(lf ? l : r, dn ? d : t); float nl = dot(n, n); n = nl > 0. ? n * inversesqrt(nl) : vec3(0., 0., 1.);
      vec3 V = normalize(-p); float far = R / z * uDots.w * .5 / uInvP[1][1], reach = min(far, uDots.w * .17), rad = R * reach / far; // rad: up close the wide shade would need more steps than there are, so it is drawn in
      ivec2 cell = ivec2(gl_FragCoord.xy) & 3; int k = ((cell.x + cell.y) & 3) * 4 + cell.x; float turn = (float(k) + .5) / 16., slip = fract(float((cell.y - cell.x) & 3) * .25 + .125 + float(cell.x) * .0625); float open = 0., low = .02 + z * .002;
      if (reach > 1.5) {
        for (int i = 0; i < 2; i++) {
          float f = (float(i) + turn) * PI * .5; vec2 w = vec2(cos(f), sin(f)); vec3 dir = vec3(w, 0.), ort = dir - V * dot(dir, V), ax = normalize(cross(ort, V)), pn = n - ax * dot(n, ax); float pl = max(length(pn), 1e-4), cn = clamp(dot(pn, V) / pl, 0., 1.), na = (dot(ort, pn) < 0. ? -1. : 1.) * bow(cn);
          float lo0 = cos(na + PI * .5), lo1 = cos(na - PI * .5), h0 = lo0, h1 = lo1;
          for (int j = 0; j < 4; j++) { float s = (float(j) + slip) * .25; s = s * s * reach + 1.4; ivec2 o = ivec2(round(w * s));
            vec3 q0 = at(c + o) - p, q1 = at(c - o) - p; float d0 = max(length(q0), 1e-4), d1 = max(length(q1), 1e-4);
            // what stands far in front of this point is no wall beside it: it lets go before the end of the reach, and sooner towards the lens
            float g0 = clamp(2.2 - 2.2 * length(vec3(q0.xy, q0.z * 1.7)) / rad, 0., 1.), g1 = clamp(2.2 - 2.2 * length(vec3(q1.xy, q1.z * 1.7)) / rad, 0., 1.);
            g0 *= clamp((dot(q0, n) - low) * 16., 0., 1.); g1 *= clamp((dot(q1, n) - low) * 16., 0., 1.); // and what hardly stands up from the ground, a strip of paint or a patch in the road, is no wall at all
            h0 = max(h0, mix(lo0, dot(q0, V) / d0, g0)); h1 = max(h1, mix(lo1, dot(q1, V) / d1, g1)); }
          float a0 = -bow(h1), a1 = bow(h0), sn = sin(na); open += pl * (cn + 2. * a0 * sn - cos(2. * a0 - na) + cn + 2. * a1 * sn - cos(2. * a1 - na)) * .25;
        }
        open = clamp(open * .5, 0., 1.);
      } else open = 1.;
      gl_FragColor = vec4(mix(open, 1., smoothstep(${AO_FAR} * .45, ${AO_FAR}, z)), z, 0., 1.);
    }`);
  const sweep = pass({ t: { value: null }, uWay: { value: new THREE.Vector2(1, 0) } }, /* glsl */ `precision highp float; precision highp int; uniform highp sampler2D t; uniform vec2 uWay;
    void main(){ ivec2 c = ivec2(gl_FragCoord.xy), m = textureSize(t, 0) - 1, w = ivec2(uWay); vec2 o = texelFetch(t, c, 0).xy; float s = o.x * 2., n = 2.;
      for (int i = -2; i <= 2; i++) { if (i == 0) continue; vec2 q = texelFetch(t, clamp(c + w * i, ivec2(0), m), 0).xy; float k = (abs(i) == 2 ? 1. : 2.) * clamp(2. - abs(q.y - o.y) / (.03 * o.y + .02), 0., 1.); s += q.x * k; n += k; }
      gl_FragColor = vec4(s / n, o.y, 0., 1.); }`);
  return {
    get texture() { return a.texture; }, materials: () => [look, sweep],
    setSize(W, H) { const w = Math.max(1, Math.ceil(W / 2)), h = Math.max(1, Math.ceil(H / 2)); a.setSize(w, h); b.setSize(w, h); },
    render() { draw(look, a); sweep.uniforms.t.value = a.texture; sweep.uniforms.uWay.value.set(1, 0); draw(sweep, b); sweep.uniforms.t.value = b.texture; sweep.uniforms.uWay.value.set(0, 1); draw(sweep, a); },
    dispose() { a.dispose(); b.dispose(); look.dispose(); sweep.dispose(); },
  };
}

export const SHUTTER = 0.25 / 60; // seconds it stays open: a quarter of a picture at sixty. The same at every rate, so 144 pictures a second do not look sharper or softer than 60
/** how much of the way between two pictures that is. On a quick screen it is more than all of it: at 300 km/h the shutter stays open for 9 thousandths and 144 pictures a second lie 7 apart, so the way is drawn on beyond them. Held at one, a quick laptop lost half of the speed */
export const opened = (open, dt) => (dt > 0 ? Math.min(4, (SHUTTER * open) / dt) : 0);

/** Who moves, and where he was in the last picture. world.js tells it while it puts the cars in their places; a car is known by any object that is his alone */
export function createMovers(most = 40) {
  const all = Array.from({ length: most }, () => ({ key: null, now: new THREE.Matrix4(), was: new THREE.Matrix4(), mine: false, W: 1, H: 1, L: 1, d: 0, on: false, old: false })), near = []; let n = 0;
  const inv = new THREE.Matrix4(), box = new THREE.Matrix4(), way = new THREE.Matrix4(), rel = new THREE.Matrix4(), c0 = new THREE.Vector3(), c1 = new THREE.Vector3(), c2 = new THREE.Vector3(), lies = new THREE.Matrix4(), nearer = (a, b) => a.d - b.d;
  return {
    /** before the cars are put in their places */
    begin() { for (const e of all) e.on = false; },
    /** key: his own object. m: where he stands (matrixWorld). W, L: half his width and length, H: his height. mine: the one you sit in, which is always sharp */
    add(key, m, W, H, L, mine = false) {
      let e = null, free = null; for (const q of all) { if (q.key === key) { e = q; break; } if (!free && !q.key) free = q; /* not one whose own car has only not been named yet */ } if (!e) { if (!free) return; e = free; e.key = key; e.old = false; }
      e.now.copy(m); e.W = W; e.H = H; e.L = L; e.mine = mine; e.on = true;
    },
    /** the nearest of them into the uniforms. last: { eye, turned }: from the world into the eye of the last picture, once as it really was, once from its place but looking the way we look now. dt: seconds between the two
     *  Only those near enough to smear, or to have the road beside them smear: the rest cost nothing */
    fill(u, camera, last, dt) {
      near.length = 0; const c = camera.matrixWorldInverse; for (const e of all) if (e.on) { c0.setFromMatrixPosition(e.now).applyMatrix4(c); e.d = c0.length(); if (e.d < 60 && c0.z < e.L + 1) near.push(e); } near.sort(nearer); n = Math.min(MOVERS, near.length); u.uMoverN.value = n;
      for (let i = 0; i < n; i++) {
        const e = near[i]; box.makeScale(e.W + 0.12, e.H / 2 + 0.04, e.L + 0.15); box.elements[13] = e.H / 2 + 0.08; box.premultiply(e.now); // the box, a hand wider than the car. Its floor is just over the road, which does not ride with it
        u.uMoverIn.value[i].copy(box).invert().multiply(camera.matrixWorld);
        lies.multiplyMatrices(c, box); const at = u.uMoverAt.value[i].set(9, 9, -9, -9); for (let q = 0; q < 8; q++) { c0.set(q & 1 ? 1 : -1, q & 2 ? 1 : -1, q & 4 ? 1 : -1).applyMatrix4(lies); if (c0.z > -0.2) { at.set(-9, -9, 9, 9); break; } /* it reaches past the lens: anywhere */ c0.applyMatrix4(camera.projectionMatrix); const x = c0.x * 0.5 + 0.5, y = c0.y * 0.5 + 0.5; at.set(Math.min(at.x, x), Math.min(at.y, y), Math.max(at.z, x), Math.max(at.w, y)); }
        // How it moved beside us. In a bend it turns with you, after a knock the lens turns alone: whichever of the two ways of looking moves it less is the true one.
        c0.setFromMatrixPosition(e.now).applyMatrix4(c); c1.setFromMatrixPosition(e.old ? e.was : e.now); c2.copy(c1).applyMatrix4(last.eye); c1.applyMatrix4(last.turned); const a = c0.distanceTo(c1), b = c0.distanceTo(c2), v = Math.min(a, b) / Math.max(dt, 1e-3);
        const k = e.mine || !e.old ? 0 : Math.min(1, Math.max(0, (v - 6) / 10)); way.copy(camera.projectionMatrix); // and one that keeps up with you to within twenty kilometres an hour is sharp, to the point: that is the one you are looking at
        if (k > 0) { rel.copy(camera.projectionMatrix).multiply(a < b ? last.turned : last.eye).multiply(e.was).multiply(inv.copy(e.now).invert()).multiply(camera.matrixWorld); for (let q = 0; q < 16; q++) way.elements[q] += (rel.elements[q] - way.elements[q]) * k; }
        u.uMoverBack.value[i].copy(way);
      }
    },
    /** the picture is made: this is now the last one */
    turn() { for (const e of all) if (e.on) { e.was.copy(e.now); e.old = true; } else { e.old = false; e.key = null; } },
    clear() { for (const e of all) { e.key = null; e.on = e.old = false; } }, get count() { return n; },
  };
}
