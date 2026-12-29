// NIGHT SHADOWS. By day the sun has its maps (sun.js). At night the light comes from lamps by the road and from your own headlights, and there a car is two soft boxes, one on the other: no map,
// no pass, no look at a picture, only sums, on the road alone and only within a few metres of a car (lamps) or behind one (headlights).
//   vec2 s = lampsSeen(wp, l1, l2)     how much of two lamps a point of the road sees. l1, l2: from the point to the lamp, in metres
//   float s = beamSeen(wp)             the same for your headlights: whoever drives ahead throws a long shadow away from you, one from each of the two, and they run into one another
// Both are one factor on the light they belong to and on nothing else: what the sky, the signs and the other lamps give stays, so nothing goes black and nothing is darkened twice.
// uFxNight 0..1: the rung 'night' of the ladder. Not in a phone's shaders (LEAN), nor in what the game opens with (EARLY). The road shader asks for it behind the same two words
import * as THREE from 'three';

const MANY = 6, four = () => Array.from({ length: MANY }, () => new THREE.Vector4());
/** uNiA: x, z, sine and cosine of the heading. uNiB: half width, half length, height, the ground under it. uNiK: how much of it is there, so that the seventh car does not pop */
export const NIGHT_U = { uFxNight: { value: 0 }, uNiA: { value: four() }, uNiB: { value: four() }, uNiK: { value: new Float32Array(MANY) } };
export const NIGHT = /* glsl */ `
#if defined(LEAN) || defined(EARLY)
#else
uniform float uFxNight, uNiK[${MANY}]; uniform vec4 uNiA[${MANY}], uNiB[${MANY}];
// how much of a lamp's disc one car hides. Three slices through it, the top one short and narrow like a cabin; each is wider by what the light moves on until the next, and they melt into one another, so they never fall apart into bars or steps
float niHide(vec2 q, vec3 l, vec4 a, vec4 b, float y){
  vec2 X = vec2(a.w, a.z), Z = vec2(a.z, -a.w), m = vec2(dot(l.xz, X), dot(l.xz, Z)) / l.y, p = vec2(dot(q, X), dot(q, Z)); float far = length(l) / l.y, D = 9., W = .05;
  for (int i = 0; i < 3; i++) { float f = float(i), h = (.2 + .38 * f) * b.z, up = max(h + y, .02), top = step(1.5, f);
    vec2 half2 = b.xy * mix(vec2(.97, .96), vec2(.74, .46), top) + abs(m) * b.z * .13, d = abs(p + m * up + vec2(0., top * b.y * .12)) - half2 + .4; // where the light on its way to this point goes through the slice
    float o = length(max(d, 0.)) + min(max(d.x, d.y), 0.) - .4, g = clamp(.5 + .5 * (D - o) / .7, 0., 1.); D = mix(D, o, g) - .7 * g * (1. - g); W = mix(W, .05 + .4 * up * far, g); }
  return 1. - smoothstep(-W, W, D + .06);
}
vec2 lampsSeen(vec3 wp, vec3 l1, vec3 l2){
  vec2 s = vec2(1.);
  for (int i = 0; i < ${MANY}; i++) { vec4 a = uNiA[i], b = uNiB[i]; vec2 q = wp.xz - a.xy; float r = b.y + b.z * 3.2, k = uNiK[i] * smoothstep(r, r * .8, length(q));
    if (k > 0.) { s.x *= 1. - k * niHide(q, l1, a, b, b.w - wp.y); s.y *= 1. - k * niHide(q, l2, a, b, b.w - wp.y); } }
  return s;
}
float beamSeen(vec3 wp){
  float s = 1.; vec2 P = wp.xz - uHeadP.xz; float D = max(length(P), .1); vec2 u = P / D;
  for (int i = 0; i < ${MANY}; i++) { vec4 a = uNiA[i], b = uNiB[i]; vec2 c = a.xy - uHeadP.xz, t = abs(vec2(dot(u, vec2(a.w, a.z)), dot(u, vec2(a.z, -a.w)))); float m = dot(c, u), off = c.x * u.y - c.y * u.x;
    float w = b.x * t.y + b.y * t.x * .9, past = D - m - (b.x * t.x + b.y * t.y) * .8, g = clamp((D - m) / D, 0., 1.), e = .05 + .5 * g; // the two lamps stand 1.2 m apart, and what lies far behind the car sees more of them past its flanks
    vec2 o = abs(vec2(off - .62 * g, off + .62 * g)) - w; o = 1. - smoothstep(vec2(-e), vec2(e), o);
    s *= 1. - uNiK[i] * step(1.5, m) * smoothstep(0., 1.2, past) * (o.x + o.y) * .47; }
  return s;
}
#endif
`;

/** made by world.js. begin() at the start of a picture, add() for everything that drives, end() when all are there */
export function createNight(U) {
  const list = Array.from({ length: 48 }, () => ({ x: 0, z: 0, y: 0, h: 0, w: 0, l: 0, up: 0, d: 0 })), by = (a, b) => a.d - b.d; let n = 0;
  return {
    begin() { n = 0; },
    /** root: where it stands. w: half its width, l: its length, up: its height */
    add(root, w, l, up) { if (!(U.uFxNight.value > 0) || n >= list.length) return; const q = list[n++], r = root.position; q.x = r.x; q.y = r.y; q.z = r.z; q.h = -root.rotation.y; q.w = w; q.l = l / 2; q.up = up; },
    /** the nearest to a point fourteen metres ahead of you: h is your heading */
    end(p, h) {
      if (!(U.uFxNight.value > 0)) return; const x = p.x + Math.sin(h) * 14, z = p.z - Math.cos(h) * 14, A = U.uNiA.value, B = U.uNiB.value, K = U.uNiK.value;
      for (let i = 0; i < list.length; i++) list[i].d = i < n ? Math.hypot(list[i].x - x, list[i].z - z) : 1e9;
      list.sort(by); const next = Math.min(list[MANY].d, 100);
      for (let i = 0; i < MANY; i++) { const q = list[i]; K[i] = q.d < next ? Math.min(1, (next - q.d) / 6) : 0; if (K[i]) { A[i].set(q.x, q.z, Math.sin(q.h), Math.cos(q.h)); B[i].set(q.w, q.l, q.up, q.y); } }
    },
  };
}
