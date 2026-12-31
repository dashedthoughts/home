// THE AIR between the lens and the world: how the haze thickens towards the ground, how the sun and the city tint it, and the rays that stand in it.
// AIR is part of COMMON (lib.js) and is what fogged() asks. fogged() works out k = uFogD * metres; airThick() says how much more or less of it lies along this very line of sight.
//   k *= airThick(wp, v, d);       v = wp - cameraPosition, not normalised, d = its length. 1 = the even haze there always was
//   fc = airTint(fc, v / d, d);    the colour of the haze in this direction
// uAirY: how high the ground is under the car (the pass climbs, so never measure from nought). uFxFog 0..1: the rung 'fog'. Vertex shaders have this too, see sun.js.
import * as THREE from 'three';
import { beamAir } from './beam.js';

const mix = (a, b, t) => a + (b - a) * t;
export const AIR_U = {
  uAirS: { value: 0 }, // 1 = a road along a mountain: the slope stands right beside it
  uFxFog: { value: 0 }, uAirY: { value: 0 },
  uAirK: { value: new THREE.Vector4(0, 8, 1, 0) },     // the mist on the ground: how high its upper edge lies (world), how soft that edge is (metres), how much of the even haze is left, how much thicker the mist is than that haze
  uAirC: { value: new THREE.Color(0, 0, 0) },          // the light it holds of its own: lamps and sky, seen through it
};

export const AIR = /* glsl */ `
uniform float uFxFog, uAirY; uniform vec4 uAirK; uniform vec3 uAirC;
float gThin = 1.;  // a shader that says less than 1 before fogged() stays clearer than what stands round it: the road, which has to be read
float gMist = 0.; // how much of the mist lies between the lens and here, 0..1: airThick works it out, airTint and airLit use it
float airEdge(float h){ return log(1. + exp(clamp((uAirK.x - h) / uAirK.y, -30., 30.))); } // the mist above a height, in units of its softness: full underneath, thinning upwards. The sum of 1 / (1 + e^h), so the way through it is exact and needs no steps
float airThick(vec3 wp, vec3 v, float d){
  if (uFxFog <= 0.) return 1.;
  float a = cameraPosition.y, b = wp.y, few = gThin; if (uPass > .5 && uPass < 1.5) { a = 2. * uAirY - a; few *= .3; }   // the lens of the wet road's mirror hangs under the road: what it sees went through the air above it. A third of it there, or wet asphalt turns to milk
  float e = (b - a) / uAirK.y; if (abs(e) < .02) { e = .02; b = a + e * uAirK.y; }
  float m = (airEdge(a) - airEdge(b)) / e;                          // the mean along the line of sight, 0..1
  float D = d + 1.2 * max(0., uAirY - 4. - b); D *= D; m *= D / (D + 12000.) * few;   // it clears towards the car: what is near you stays as sharp as it was. Not down in a valley or on the water beside the road, that is where it lies
  #ifndef LEAN
    m *= .62 + .76 * vn(wp.xz * .011 + uTime * vec2(.021, .013));  // it lies in banks
  #endif
  gMist = clamp(m, 0., 1.);
  return mix(1., uAirK.z + uAirK.w * gMist, uFxFog);
}
// the haze takes the light of what stands in it: the mist that of the lamps and the sky, and all of it the sun when you look towards it
vec3 airTint(vec3 fc, vec3 dir, float d){
  if (uFxFog <= 0.) return fc;
  float s = max(0., dot(dir, uSunD));
  return fc + uFxFog * gMist * (uAirC + uSunC * (.1 * s + .3 * s * s * s * s));
}
/** how strongly the coloured light of the signs hangs in it: more in the mist, a little less above it */
float airLit(){ return mix(1., .8 + 3. * gMist, uFxFog); }
/** the painted sky has no metres. d: the way you look. The mist lies at its foot, so that the far roofs stand out of it as the near ones do */
vec3 airSky(vec3 c, vec3 d){
  if (uFxFog <= 0. || uAirK.w <= 0.) return c;
  bool wet = uPass > .5 && uPass < 1.5;                              // in the wet road: from above it, and a third, as in airThick
  float k = (uFogD * uAirK.w * .8 * min(airEdge(wet ? 2. * uAirY - cameraPosition.y : cameraPosition.y) * uAirK.y / max(d.y, .004), 2500.) + 3. * smoothstep(0., -.03, d.y)) * (wet ? .3 : 1.), s = max(0., dot(d, uSunD));
  return mix(c, uFog + uAirC + uSunC * (.1 * s + .3 * s * s * s * s), (1. - exp(-k * k - k * .35)) * uFxFog);
}
`;

// how the mist lies in each place: over: its upper edge above the ground it lies on (metres). soft: metres. The mountain has it under the road, in the valley, the circuit on the grass, and it climbs with both;
// the two towns are flat, so there it stays down on the streets and the water, and the high roads run over it
export const LIES = { field: { over: 2, soft: 10 }, tokyo: { at: 0, over: 6, soft: 6 }, kite: { at: 0, over: 8, soft: 6 }, suzuka: { over: 2.5, soft: 4 }, pass: { over: -13, soft: 9 } };
// and at each hour. even: what is left of the haze there always was, higher up. more: how much thicker the mist is. light: its colour, and how strong
export const HOURS = {
  tokyo: { even: 0.8, more: 5.5, light: '#606888', k: 0.19 }, midnight: { even: 0.8, more: 5.5, light: '#4a78b8', k: 0.28 }, dusk: { even: 0.8, more: 5, light: '#c07a78', k: 0.22 },
  dawn: { even: 0.78, more: 7, light: '#f0a878', k: 0.36 }, outrun: { even: 0.8, more: 5.5, light: '#e0507a', k: 0.22 },
};
Object.defineProperty(HOURS, 'lines', { value: { even: 1, more: 2, light: '#2c5a66', k: 0.05, lamp: 0.42 } }); // the race of light
let open = 1, shot = -1;
/** once a picture (world.js): where the mist lies now. y: the height of the road under the car, cut: counts up when the lens jumps, and then the mist is there at once. park: the garage looks over kilometres of low town and water, a third of the mist is plenty there */
export function airLies({ map, time, y, tunnel = false, rain = false, park = false, dt = 0, cut = 0 }) {
  const L = LIES[map] || LIES.tokyo, H = HOURS[time] || HOURS.tokyo, K = AIR_U.uAirK.value;
  open += ((tunnel ? 0 : 1) - open) * (cut === shot ? Math.min(1, dt * 3) : 1); shot = cut;   // a tunnel keeps its own even haze
  beamAir.k = park ? 0 : Math.max(1 - open, rain ? 1 : map === 'pass' ? 0.36 : map === 'suzuka' ? 0.22 : H.lamp ?? 0.16); /* how much hangs in the air for a headlight to find: rain and a tunnel most, a clear street almost nothing */ AIR_U.uAirY.value = y; AIR_U.uAirS.value = map === 'pass' ? 1 : 0; K.set((L.at ?? y) + L.over, L.soft, mix(1, H.even, open), H.more * open * (rain ? 0.5 : 1) * (park ? 0.35 : 1)); AIR_U.uAirC.value.set(H.light).multiplyScalar(H.k * open);
}

/** THE RAYS: the sun between houses, trees and gantries. Walked along every line of sight through the shadow map of the sun, at a quarter of the width and height; then the grain is
 *  smoothed out and it is laid on in screen.js, where the picture's own depth decides which of the four nearest dots a point belongs to, so no edge gets a halo.
 *  fogged() has already lit the haze as if the sun got everywhere. So this one also takes away where it does not: beams, not one more veil. */
export const RAYS = /* glsl */ `
vec3 airRays(vec2 uv, vec3 c){
  if (uFxRays <= 0.) return c;
  vec2 n = vec2(textureSize(tRays, 0)), p = uv * n - .5, b = floor(p), f = p - b; float z = metres(uv), sum = 0.; vec3 a = vec3(0.);
  for (int i = 0; i < 4; i++) { vec2 o = vec2(i & 1, i >> 1); vec4 q = texelFetch(tRays, ivec2(clamp(b + o, vec2(0.), n - 1.)), 0); vec2 e = mix(1. - f, f, o); float w = (e.x * e.y + .003) / (.02 + abs(q.a - z) / z); a += q.rgb * w; sum += w; }
  a /= sum; float less = min(0., dot(a, vec3(.33)));                // what is taken away is taken from all colours alike: grey stays grey
  return c * max(.6, 1. + less * 1.7) + max(a, vec3(0.));
}
`;
const PAINT = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }', STEPS = 16, REACH = 220;
// 16 dots of a square of four by four each start at another place on the way: together 256 looks at the shadow map, and the square is averaged afterwards. It always lies the same way, so nothing crawls
const WALK = /* glsl */ `
varying vec2 vUv;
float bay(vec2 p){ vec2 a = mod(p, 2.), b = mod(floor(p * .5), 2.); return ((mod(a.x * 2. + a.y * 3., 4.)) * 4. + mod(b.x * 2. + b.y * 3., 4.) + .5) / 16.; }
void main(){
  float z = metres(vUv); vec3 e = eyeAt(vUv), at = uCamW[3].xyz, way = mat3(uCamW) * e; float d = length(way); way /= max(d, .01);
  float s = max(0., dot(way, uSunD)), L = min(d, ${REACH}.), j = bay(floor(gl_FragCoord.xy)), lit = 0., all = 0.;
  for (int i = 0; i < ${STEPS}; i++) {
    float a = (float(i) + j) / ${STEPS}.; vec3 p = at + way * (L * a * (.35 + .65 * a)); float ds = (.35 + 1.3 * a) * smoothstep(2., 14., L * a);  // closer steps near the lens, where a beam is wide
    float r = ds * (.55 + .9 / (1. + exp(clamp((p.y - uAirK.x) / (uAirK.y * 2.), -20., 20.))));                    // more of it down in the mist
    lit += r * sunSeenFast(p); all += r;
  }
  // and the shafts that fan out from the sun, between trees and houses and under gantries: how much open sky lies on the way from here to it in the picture
  vec3 q = uSunD * mat3(uCamW); float open = 0., of = .001, near = 0.;
  if (q.z < -.05) {
    vec2 to = (q.xy / -q.z - uInvP[3].xy) / vec2(uInvP[0][0], uInvP[1][1]) * .5 + .5 - vUv; float far = length(to * vec2(uDots.z / uDots.w, 1.)); to *= min(1., .5 / max(far, .001)); near = exp(-far * far * 2.2) * smoothstep(.05, .4, -q.z);
    for (int i = 0; i < 10; i++) { float a = (float(i) + j) * .1, g = 1. - .6 * a; vec2 u = vUv + to * a; if (abs(u.x - .5) < .5 && abs(u.y - .5) < .5) { open += g * step(2500., metres(u)); of += g; } }
  }
  float share = lit / max(all, .001), k = 1. - exp(-uFogD * L * 5. * all / ${STEPS}.), s4 = s * s * s * s;
  gl_FragColor = vec4(share, k * (.12 + 1.1 * s4 + s4 * s4 * s4) * (.35 + .65 * smoothstep(-.09, .015, way.y)), open / of * near, z);   // less of it over the ground in front of you, that is the road, and SMOOTH leaves next to none of the shafts there
}`;
// the square averaged, and then what makes it a beam: how much more light there is than in the air round it. A place that lies open to the sun gets nothing, one in the shade of a house loses a little
const SMOOTH = /* glsl */ `
uniform highp sampler2D t; uniform vec3 uSunC; uniform float uFxRays, uAirS; uniform mat4 uInvP, uCamW;
void main(){ ivec2 p = ivec2(gl_FragCoord.xy), top = textureSize(t, 0) - 1; vec4 me = texelFetch(t, p, 0); float z = me.a, sum = 0., R = float(top.x) * .1; vec3 a = vec3(0.); vec2 wide = vec2(0.);
  for (int y = -2; y < 2; y++) for (int x = -2; x < 2; x++) { vec4 q = texelFetch(t, clamp(p + ivec2(x, y), ivec2(0), top), 0); float w = 1. / (.08 + abs(q.a - z) / z); a.xy += q.rg * w; sum += w; a.z += q.b / 16.; }
  a.xy /= sum;                                                     // the shafts lie across the picture, near and far alike: all sixteen count the same, or their grain shows on a slope
  for (int i = 0; i < 16; i++) { float f = float(i), g = f * 2.39996; vec2 o = vec2(cos(g), sin(g)) * sqrt((f + .5) / 16.) * R; wide += texelFetch(t, clamp(p + ivec2(floor(o / 4.)) * 4 + ivec2(i & 3, i >> 2), ivec2(0), top), 0).rb; } // one of each of the sixteen starts, so this is smooth too
  wide /= 16.; vec2 n = (vec2(p) + .5) / vec2(top + 1) * 2. - 1.; float up = normalize(mat3(uCamW) * vec3(n * vec2(uInvP[0][0], uInvP[1][1]) + uInvP[3].xy, -1.)).y;
  // in front of a slope or a tree beside the road there are only a few metres of air, and a shaft on it stood there like smoke over a fire
  float cut = 2.4 * (a.r - wide.x) + .4 * (a.r - .85); if (cut > 0.) cut *= mix(1., smoothstep(50., 320., z), uAirS);   // along the mountain the sun that comes through a gap lay on the slope as a warm stripe
  float beam = (a.g * cut + 1.15 * (a.b - wide.y) * (.05 + .95 * smoothstep(-.03, .04, up)) * smoothstep(50., 320., z)) * (z > 1500. ? .6 : 1.); beam /= 1. + 1.6 * max(beam, 0.); // never so much that what stands behind it is gone, and less of it on the bare sky
  gl_FragColor = vec4(uSunC * uFxRays * beam, z); }`;
/** Made by post.js, and only where the ladder has rungs (never on LOW, a phone or the home page).
 *  E = { renderer, U, u, draw(material, target) }: u are the uniforms every pass over the finished picture shares (screen.js, EYE_U), draw paints one over a target. head: COMMON (lib.js) and DEPTH (screen.js), handed in because both of them read this file */
export function createRays(E, head) {
  const pic = () => new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, format: THREE.RGBAFormat, depthBuffer: false, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
  const a = pic(), b = pic(), flat = { vertexShader: PAINT, depthTest: false, depthWrite: false }; let there = false;
  const walk = new THREE.ShaderMaterial({ ...flat, uniforms: { ...E.U, ...E.u }, fragmentShader: head + WALK }), smooth = new THREE.ShaderMaterial({ ...flat, uniforms: { t: { value: a.texture }, uSunC: E.U.uSunC, uFxRays: E.u.uFxRays, uAirS: AIR_U.uAirS, uInvP: E.u.uInvP, uCamW: E.u.uCamW }, fragmentShader: SMOOTH });
  return {
    /** the picture as a texture, or null while there is none */
    get texture() { return there ? b.texture : null; },
    materials: () => [walk, smooth],
    /** W, H: the size of the whole picture in points */
    setSize(W, H) { const w = Math.max(1, Math.ceil(W / 4)), h = Math.max(1, Math.ceil(H / 4)); a.setSize(w, h); b.setSize(w, h); there = false; },
    /** after the scene, before it is laid on. on: 0..1, the rung. No sun, or no map of its shadows: no rays, and nobody is asked to look for them */
    render(on, force = false) {
      const c = E.U.uSunC.value; there = E.U.uFxSun.value > 0 && Math.max(c.r, c.g, c.b) > 0.01;
      if (!there && !force) { E.u.uFxRays.value = 0; return; }
      E.draw(walk, a); E.draw(smooth, b);
    },
    dispose() { for (const o of [a, b, walk, smooth]) o.dispose(); },
  };
}
