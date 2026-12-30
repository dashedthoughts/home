// THE AIR IN FRONT OF THE LAMPS: two soft cones of lit rain, mist and dust from the player's own headlights. The rung 'beam' (ladder.js). lib.js, headlight(), lights what the lamps fall on; this is what they pass on the way.
// One small picture, half the width and height, laid on in screen.js. It reads the depth of the picture once a point and nothing else, so whatever stands in front cuts the light off.
//   airBeams(uv, c)   in SCREEN: the picture with the light laid over it. Only ever adds
//   beamAir           how much there is in the air to be lit (air.js says it once a picture), and how far the lamps sit from the middle (a bike has one)
import * as THREE from 'three';

export const beamAir = { k: 0, wide: 0.62 };

const TRUE = new THREE.Vector3();
/** Where a car's or a bike's light starts and which way it goes, just as the body stands now: on its back wheel, leaned over, nose down, on its side. P: the middle of the lamps, D: ahead.
 *  Of what the springs do only a part turns the light: the lamps of a car level themselves, and a road that goes dark at every touch of the brakes helps nobody. Up on one wheel it is the whole machine, and all of it counts.
 *  Gives back how far the lamps sit from the middle */
export function headOf(v, P, D) {
  const L = v.lamps.head, B = v.body; B.updateWorldMatrix(true, false); let x = 0, w = 0, y = 0, z = 0; for (const p of L) { x += p[0]; w += Math.abs(p[0]); y += p[1]; z += p[2]; } const n = L.length || 1;
  P.set(v.bike ? x / n : 0, y / n, z / n).applyMatrix4(B.matrixWorld); D.set(0, 0, -1).transformDirection(B.parent.matrixWorld); TRUE.set(0, 0, -1).transformDirection(B.matrixWorld); D.lerp(TRUE, v.bike ? 0.5 : 0.35).normalize(); return w / n;
}

export const BEAM = /* glsl */ `
vec3 airBeams(vec2 uv, vec3 c){
  if (uFxBeam <= 0.) return c;
  vec2 n = vec2(textureSize(tBeam, 0)), p = uv * n - .5, b = floor(p), f = p - b; float z = metres(uv), sum = 0.; vec3 a = vec3(0.);
  for (int i = 0; i < 4; i++) { vec2 o = vec2(i & 1, i >> 1); vec4 q = texelFetch(tBeam, ivec2(clamp(b + o, vec2(0.), n - 1.)), 0); vec2 e = mix(1. - f, f, o); float w = (e.x * e.y + .003) / (.02 + abs(q.a - z) / z); a += q.rgb * w; sum += w; } // of the four round it, those that lie as deep as this point
  a /= sum; return c + a / (1. + .8 * max(a.r, max(a.g, a.b))) * (1. - .55 * min(1., max(c.r, max(c.g, c.b)))); // what is bright already hides it
}
`;
const PAINT = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }', STEPS = 4;
// Each lamp by itself: the line of sight is cut to the piece that lies in front of it and between the outer edges of its light, then four looks along that piece, set by equal angles as seen from the lamp: close together near it, where
// the light is thin and strong, and wide apart far off. The looks of the two lamps lie between one another, so where their light has run together there are eight. It is smooth along the way, so there is no grain and no blur is needed
const LOOK = /* glsl */ `
uniform vec3 uHeadP, uHeadD; uniform float uHeadI, uHigh, uTime, uBeamK, uBeamW; varying vec2 vUv;
float sq(float x){ return x * x; }
float h31(vec3 p){ p = fract(p * .1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
float drift(vec3 p){ vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); vec4 a = vec4(h31(i), h31(i + vec3(1., 0., 0.)), h31(i + vec3(0., 1., 0.)), h31(i + vec3(1., 1., 0.))), b = vec4(h31(i + vec3(0., 0., 1.)), h31(i + vec3(1., 0., 1.)), h31(i + vec3(0., 1., 1.)), h31(i + vec3(1.)));
  a = mix(a, b, f.z); a.xy = mix(a.xy, a.zw, f.y); return mix(a.x, a.y, f.x); }
void cut(float a, float b, inout float lo, inout float hi){ if (abs(b) < 1e-5) { if (a < 0.) hi = -1.; } else if (b > 0.) lo = max(lo, -a / b); else hi = min(hi, -a / b); } // keep where a + b t is not below nought
// one lamp. x, y: how far beside and above it. A dipped beam: bright just under the line of the lamp, soft over it, longer below. At the glass it is a hand wide and brightest; it opens from there, and thins out until nothing is left of it
float lamp(float x, float y, float z){ float a = x / (z + .3), e = y / (z + .3) + .012 - .03 * uHigh, s = e > 0. ? .05 + .035 * uHigh : .11;
  return (exp(-a * a / .035) * exp(-e * e / (s * s)) + .16 * exp(-a * a / .16) * exp(-e * e / .022)) * sq(smoothstep(46., 2., z)) / (.16 + .34 * z + .055 * z * z); }
// what one of them lights along the way. o, w: the eye and the way as the lamp sees them. shift: where in its step each look lies
float along(vec3 o, vec3 w, vec3 at, vec3 way, float far, float shift){
  float lo = .05, hi = min(far, 60.); cut(o.z, w.z, lo, hi); cut(.16 + .62 * o.z - o.x, .62 * w.z - w.x, lo, hi); cut(.16 + .62 * o.z + o.x, .62 * w.z + w.x, lo, hi); cut(.12 + .26 * o.z - o.y, .26 * w.z - w.y, lo, hi); cut(.12 + .36 * o.z + o.y, .36 * w.z + w.y, lo, hi);
  if (hi <= lo) return 0.;
  float mid = -dot(o, w), D = max(length(o + w * mid), .1), a0 = atan((lo - mid) / D), a1 = atan((hi - mid) / D), sum = 0.;
  for (int i = 0; i < ${STEPS}; i++) { float t = D * tan(mix(a0, a1, (float(i) + shift) / ${STEPS}.)), s = mid + t; vec3 q = o + w * s, p = at + way * s;
    float n = drift(p * vec3(.42, .75, .42) + vec3(uTime * .16, -uTime * .1, uTime * .11)); n = .35 + 1.3 * n * n * (1.6 - .6 * n);
    sum += lamp(q.x, q.y, q.z) * n * exp(-s * .012) * (t * t + D * D) / D; }
  return sum * (a1 - a0) / ${STEPS}.;
}
void main(){
  float z = metres(vUv); vec3 at = uCamW[3].xyz, way = mat3(uCamW) * eyeAt(vUv); float far = length(way); way /= max(far, .01);
  vec3 r = normalize(vec3(-uHeadD.z, 0., uHeadD.x)), u = cross(r, uHeadD), v = at - uHeadP; vec3 o = vec3(dot(v, r), dot(v, u), dot(v, uHeadD)), w = vec3(dot(way, r), dot(way, u), dot(way, uHeadD)), b = vec3(uBeamW, 0., 0.);
  float lit = (along(o - b, w, at, way, far, .25) + along(o + b, w, at, way, far, .75)) * (1. - .74 * smoothstep(.93, .998, w.z)) * (1. - .93 * smoothstep(.1, .92, -w.z)); // whoever stands before the lamps and looks at the car (photo mode) looks through all of it: that laid milk over the whole front, and in the rain a white wall. A breath of it is left. Straight along the beam there would be thirty metres of it on top of each other, a white ball just where the driver looks
  gl_FragColor = vec4(vec3(1., .95, .86) * min(lit * .29 * uBeamK * uHeadI, 4.), z);
}`;
/** Made by post.js where the ladder has rungs. E: see createRays in air.js. head: DEPTH (screen.js) */
export function createBeam(E, head) {
  const a = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, format: THREE.RGBAFormat, depthBuffer: false, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }), { U, u } = E, k = { value: 0 }, wide = { value: 0.62 };
  const look = new THREE.ShaderMaterial({ vertexShader: PAINT, fragmentShader: head + LOOK, depthTest: false, depthWrite: false, blending: THREE.NoBlending,
    uniforms: { tDepth: u.tDepth, uDots: u.uDots, uNearFar: u.uNearFar, uInvP: u.uInvP, uCamW: u.uCamW, uTick: u.uTick, uHeadP: U.uHeadP, uHeadD: U.uHeadD, uHeadI: U.uHeadI, uHigh: U.uHigh, uTime: U.uTime, uBeamK: k, uBeamW: wide } });
  return {
    get texture() { return a.texture; }, materials: () => [look],
    setSize(W, H) { a.setSize(Math.max(1, Math.ceil(W / 2)), Math.max(1, Math.ceil(H / 2))); },
    /** on: 0..1, the rung. Lamps out, or nothing in the air: no picture, and nobody is asked to look for one */
    render(on, force = false) { k.value = on * beamAir.k; wide.value = beamAir.wide; if (!force && k.value * U.uHeadI.value < 0.004) { u.uFxBeam.value = 0; return; } E.draw(look, a); },
    dispose() { a.dispose(); look.dispose(); },
  };
}
