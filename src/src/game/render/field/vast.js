// How far this world goes on. Vast, wet and quiet: every mass is darker than the air behind it, and the farther off, the nearer it comes to that air.
//   far     one picture behind everything: a black plain, a level horizon that is a line because of the light behind it, one city low on it, two still bands in the sky, and lighter air round the tower. Before it two towers 700 to 900 m high
//   middle  420 to 1500 m: a few stepped blocks on the plain, one line of light on some of them. Between the road and them there is nothing: that gap makes the depth
//   great   one very great house beyond the tower, to the left of the axis: three terraces, two cuts right through it, light along three edges. From the start it is a third of the picture wide, from the bank you go past its foot
//   const v = vast({ M, low });  v.group · v.update(dt, S, calm) · v.dispose()       low: the far things alone
// The colour of the air belongs to the place you are in (TONE) and goes over into the next one; whatever takes haze anywhere in the field takes this one.
// AIR.uFlash, AIR.uFoot: a bolt and where it goes down (bridge.js); the plain shows it.
import { GAS_U, LIGHT_AIR } from '../light-air.js'; // the air itself, its colours and how it goes up: one sum for the haze, the painted sky and this dome
import * as THREE from 'three';
import { COMMON, U } from '../lib.js';
import { rnd } from './stuff.js';
import { sample } from '../../track/build.js';
import { SPIRE, LAKE } from './plan.js';

export const PLAIN = -60, HAZE = 0.0006;
const lin = (c) => c.map((v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; });
/** the air at the horizon of every place, as the finished picture shows it (0 to 255) */
export const TONE = Object.fromEntries(Object.entries({ axis: [24, 56, 68], ring: [24, 56, 68], bridge: [22, 52, 66], gate: [52, 32, 28], red: [62, 20, 14], floor: [26, 56, 66], hall: [16, 54, 54], old: [20, 50, 70] }).map(([k, v]) => [k, lin(v)]));
export const AIR = { uTone: { value: new THREE.Vector3(...TONE.axis) }, uFlash: { value: 0 }, uFoot: { value: new THREE.Vector2() } };
/** what the air looks like in a direction that stands e over the horizon (sine): lightest right over it, a third of that at 25 degrees, a sixth overhead */
const HAZY = LIGHT_AIR + 'vec3 airAt(float e, vec3 T){ if (uAirZ.w > .5) return lightAir(e); return T * (.30 + .42 * exp(-max(e, 0.) / .34) + .68 * exp(-max(e, 0.) / .09)); }';

const SKY = {
  vertexShader: 'varying vec3 vD; void main(){ vD = position; vec4 p = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.); gl_Position = p.xyww; }',
  fragmentShader: /* glsl */ `${COMMON}
    varying vec3 vD; uniform vec3 uTone, uGasTc; uniform float uFlash; uniform vec2 uFoot; ${HAZY}
    vec2 rows(vec2 p, float step_, float w, vec2 px){ vec2 g = abs(fract(p / step_ + .5) - .5) * step_, k = max(vec2(w), px * .7); return smoothstep(k + px * .5, k - px * .5, g) * min(vec2(1.), w / k * 1.6) * smoothstep(vec2(3.), vec2(12.), step_ / px); }
    // the city: x its light, y how much of a house stands there. One of them, in the west; far fewer lights in the south-east
    vec2 city(vec2 az, float e, float pa, float pe){ float a = az.x * 57.2958, much = max(smoothstep(-128., -96., a) * smoothstep(-46., -72., a), .55 * smoothstep(108., 126., a) * smoothstep(158., 140., a)); if (much <= 0. || e > .07) return vec2(0.);
      float u = a * 2.6, id = floor(u), r = h21(vec2(id, 3.)), g = vn(vec2(a * .19, 7.)), high = much * (.004 + .040 * r * r * r * smoothstep(.2, .8, g) + .008 * g), in_ = smoothstep(high + pe, high - pe, e); vec2 q = vec2(a * 19., e * 620.), c = floor(q), f = fract(q) - .5; float w = max(.16, pa * 57.2958 * 19. * .6), h = max(.2, pe * 620. * .6);
      float on = step(1. - (.05 + .30 * step(.55, h21(vec2(id, 21.)))) * smoothstep(.2, .75, g), h21(c + 11.)); return vec2(on * smoothstep(w, w * .4, abs(f.x)) * smoothstep(h, h * .4, abs(f.y)) * min(1., .5 / max(w, h)) * (.35 + .65 * h21(c + 5.)), 1.) * in_; }
    void main(){
      vec3 d = normalize(vD), T = uTone, c; float e = d.y, pe = max(fwidth(e), 1e-5), flat_ = max(length(d.xz), 1e-4), pa = length(fwidth(d.xz)) + 1e-5; vec2 az = vec2(atan(d.x, -d.z), 0.);
      if (e < 0.) { // the plain: a black mirror. What stands over the horizon lies in it again, drawn long and broken
        float t = (cameraPosition.y + ${(-PLAIN).toFixed(1)}) / max(-e, 1e-5); vec2 p = cameraPosition.xz + d.xz * t, dx = dFdx(p), dy = dFdy(p), px = max(sqrt(dx * dx + dy * dy), vec2(.01)); float D = t * flat_, rip = .7 + .6 * vn(vec2(az.x * 90., D * .004));
        vec2 f = rows(p, 12., .10, px), b = rows(p, 120., .5, px); float F = spow(1. + e, 6.); vec2 ci = city(az, -e * .28 * rip, pa, pe * .28);
        c = T * .07 + airAt(-e * .4, T) * F * (.10 + .30 * exp(e / .03)) + T * (max(f.x, f.y) * .30 * smoothstep(400., 150., D) + max(b.x, b.y) * .55 * smoothstep(1500., 500., D)) + vec3(.75, .88, .95) * ci.x * .32;
        c += vec3(.55, .74, 1.) * uFlash * exp(-length(p - uFoot) / 260.) * (.05 + .10 * vn(p * .012));
      } else {
        c = airAt(e, T);
        c += T * .42 * exp(-e / .13) * sq(max(0., cos(az.x + 1.518))); // one far bank of light, low and very wide, where the city lies
        // two flat still bands, 8 and 14 degrees up. They do not go all the way round
        float a = az.x, b1 = smoothstep(.013, .010, abs(e - .139)) * smoothstep(-.35, .5, sin(a * 1.5 + .7)), b2 = smoothstep(.013, .010, abs(e - .242)) * smoothstep(-.2, .6, sin(a * 1.5 + 2.6)); c += T * .055 * (b1 + b2 * .8);
        vec2 ci = city(az, e, pa, pe); c = mix(c, T * .46, ci.y * .9) + vec3(.80, .92, 1.) * ci.x * .8;
      }
      // the lighter air round the tower
      vec2 to = vec2(${SPIRE.x.toFixed(1)}, ${SPIRE.z.toFixed(1)}) - cameraPosition.xz; float D2 = length(to); to /= max(D2, 1.); float off = acos(clamp(dot(to, d.xz / flat_), -1., 1.)) * 57.2958 * flat_, tall = clamp((400. - cameraPosition.y) / max(D2, 60.), 0., 2.); c += (uAirZ.w > .5 ? uGasTc * .9 /* in the colour of whoever leads, as the tower itself */ : T * .55) * sq(max(0., 1. - off / 18.)) * step(0., e) * smoothstep(tall + .55, 0., e / flat_) * smoothstep(2600., 1700., D2);
      gl_FragColor = vec4(c + (h21(gl_FragCoord.xy) - .5) / 900., 1.); }`,
};

/** blocks far larger than a house. aE: metres along the face, up from its foot, its width, its height · aL: light on its left, right, upper edge, and dice + how wide the lines are */
class Mass {
  p = []; n = []; e = []; l = []; i = [];
  face(q, N, lit = [0, 0, 0], tag = 0) { const [A, B, , D] = q, w = Math.hypot(B[0] - A[0], B[2] - A[2]), h = Math.hypot(D[0] - A[0], D[1] - A[1], D[2] - A[2]), o = this.p.length / 3; q.forEach((v, j) => { this.p.push(...v); this.n.push(...N); this.e.push(j === 1 || j === 2 ? w : 0, j > 1 ? h : 0, w, h); this.l.push(...lit, tag); }); this.i.push(o, o + 1, o + 2, o, o + 2, o + 3); }
  /** x0..x1, z0..z1. lit: { s | n | e | w: [left, right, top] } the faces towards +z, -z, +x, -x · under: the light along the edges of what one sees from below */
  box(x0, x1, y0, y1, z0, z1, { lit = {}, tag = 0.5, under = null, t = 0 } = {}) {
    const X = (x) => (x0 + x1) / 2 + (x - (x0 + x1) / 2) * (1 - t), Z = (z) => (z0 + z1) / 2 + (z - (z0 + z1) / 2) * (1 - t);
    this.face([[x0, y0, z1], [x1, y0, z1], [X(x1), y1, Z(z1)], [X(x0), y1, Z(z1)]], [0, 0, 1], lit.s, tag); this.face([[x1, y0, z0], [x0, y0, z0], [X(x0), y1, Z(z0)], [X(x1), y1, Z(z0)]], [0, 0, -1], lit.n, tag);
    this.face([[x1, y0, z1], [x1, y0, z0], [X(x1), y1, Z(z0)], [X(x1), y1, Z(z1)]], [1, 0, 0], lit.e, tag); this.face([[x0, y0, z0], [x0, y0, z1], [X(x0), y1, Z(z1)], [X(x0), y1, Z(z0)]], [-1, 0, 0], lit.w, tag);
    this.face([[X(x0), y1, Z(z1)], [X(x1), y1, Z(z1)], [X(x1), y1, Z(z0)], [X(x0), y1, Z(z0)]], [0, 1, 0], [0, 0, 0], tag); if (under) this.face([[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]], [0, -1, 0], under, tag);
  }
  geometry() { const g = new THREE.BufferGeometry(); for (const [k, a, s] of [['position', this.p, 3], ['normal', this.n, 3], ['aE', this.e, 4], ['aL', this.l, 4]]) g.setAttribute(k, new THREE.Float32BufferAttribute(a, s)); g.setIndex(this.i); return g; }
}
const MASS = {
  vertexShader: 'attribute vec4 aE, aL; varying vec4 vE, vL; varying vec3 vP, vN; void main(){ vE = aE; vL = aL; vN = normal; vP = position; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); gl_Position.z = min(gl_Position.z, gl_Position.w * .99999); }', // the last of them may stand where the lens ends
  fragmentShader: /* glsl */ `${COMMON}
    varying vec4 vE, vL; varying vec3 vP, vN; uniform vec3 uTone; uniform float uFlash; uniform vec2 uFoot; ${HAZY}
    void main(){ vec3 V = cameraPosition - vP, T = uTone; float D = length(V); V /= D; float px = max(fwidth(vE.x), .002), py = max(fwidth(vE.y), .002), up = vP.y + ${(-PLAIN).toFixed(1)}, side = 1. - abs(vN.y);
      float tone = vN.y > .5 ? 1.25 : abs(vN.x) > .5 ? .72 : 1., seed = fract(vL.w), kind = floor(vL.w), far_ = 1. - exp(-sq(D / 2300.));
      vec3 c = T * (.075 + .03 * seed) * tone;
      // courses of stone, one every 24 m, and every third of them a deep joint
      float s3 = abs(fract(vE.y / 72. + .5) - .5) * 72.; c *= 1. - side * .45 * smoothstep(2.4 + py, 2.4, s3) * min(1., 3. / py);
      vec3 behind = airAt(-V.y, T); c = mix(c, behind * .56, far_);                                                              // air lies before it, and it is always darker than what is behind it
      c = mix(c, behind * .66, .75 * exp(-up / 70.) * smoothstep(300., 1100., D));                                               // its foot stands deeper in that air than its head
      // windows: broken rows, a point of the picture each. A wall of five hundred metres has no size without them
      vec2 at = vE.xy / vec2(5., 9.), id = floor(at), f = abs(fract(at) - .5); float some = step(.80, h21(floor(id / vec2(17., 1.)) + seed * 90.)) * step(.52, vn(id * vec2(.05, .22) + seed * 30.)), on = step(.55, h21(id + seed * 50.)) * some * side * step(1., kind), w1 = max(.13, px / 5. * .55), w2 = max(.08, py / 9. * .55);
      c += vec3(.72, .88, .95) * on * smoothstep(w1 * 1.5, w1 * .6, f.x) * smoothstep(w2 * 1.5, w2 * .6, f.y) * .34 * min(1., .55 / max(w1, w2 * 1.4)) * mix(1., .5, far_);
      vec3 d3 = vec3(vE.x, vE.z - vE.x, vE.w - vE.y), p3 = vec3(px, px, py), w = max(vec3(1.1), p3 * .6), k = smoothstep(w + p3 * .5, w - p3 * .5, d3) * vL.xyz, h3 = vL.xyz * exp(-d3 / 9.); // light along an edge
      c += vec3(.80, .93, 1.) * (max(k.x, max(k.y, k.z)) * .85 * min(1., 1.6 / max(px, 1.)) + max(h3.x, max(h3.y, h3.z)) * .02);
      c += vec3(.55, .74, 1.) * uFlash * .05 * tone * exp(-length(vP.xz - uFoot) / 500.);
      gl_FragColor = vec4(c, 1.); }`,
};

/** the two towers at the edge of the world. One stands beyond the end of the bridge, the other behind the axis to its right */
function towers(S) {
  for (const [x, z, h, w, face] of [[-3950, -1500, 900, 210, 'e'], [1150, -3550, 720, 170, 's']]) { let y = PLAIN, a = w; const N = 4;
    for (let i = 0; i < N; i++) { const to = PLAIN + h * [0.22, 0.56, 0.84, 1][i], b = a / 2, g = i < 3 ? a * 0.06 : 0, o = { tag: 1.3 + 0.1 * i, t: 0.05 }, L = i === 1 ? 1 : 0; // two blades with a slit between them
      if (face === 's') { S.box(x - b, x - g, y, to, z - b * 0.7, z + b * 0.7, { ...o, lit: { s: [0, L, 0] } }); S.box(x + g, x + b, y, to, z - b * 0.7, z + b * 0.7, o); } else { S.box(x - b * 0.7, x + b * 0.7, y, to, z - b, z - g, { ...o, lit: { e: [L, 0, 0] } }); S.box(x - b * 0.7, x + b * 0.7, y, to, z + g, z + b, o); }
      y = to; a *= 0.72; } }
}
/** stepped blocks on the plain, in whole squares of forty metres, none of them nearer to a road than 420 m, nor to the lake than 1200 */
function middle(S, M) {
  const R = []; for (let s = 0; s < M.main.L; s += 30) { const v = sample(M.main, s, {}); R.push([v.x, v.z]); } const room = (x, z) => R.reduce((m, v) => Math.min(m, Math.hypot(v[0] - x, v[1] - z)), 1e9), set = []; let n = 0;
  for (let i = 0; i < 260 && n < 22; i++) { const x = -600 + 40 * Math.round((rnd(i + 0.3) - 0.5) * 100), z = -200 + 40 * Math.round((rnd(i + 70.7) - 0.5) * 90), r = room(x, z), a = 40 * (2 + Math.floor(3 * rnd(i + 11))), b = 40 * (2 + Math.floor(3 * rnd(i + 31))), half = Math.max(a, b) / 2;
    if (r < 420 + half * 1.4 || r > 1500 || Math.abs(x) < 620 + half && z > -1500 && z < 400 || Math.abs(x - HOUSE.x) < 1000 && z < -1300 || Math.hypot(x - LAKE.x, z - LAKE.z) < 1200 + half || set.some((q) => Math.hypot(q[0] - x, q[1] - z) < q[2] + half + 60)) continue; set.push([x, z, half]); n++;
    const h = (r < 420 ? 70 : 90 + 0.09 * r) * (0.7 + 0.9 * rnd(i + 51) ** 2), lit = rnd(i + 91) < 0.4 ? 0.7 : 0, m = 2 + Math.floor(2.99 * rnd(i + 17)), wx = rnd(i + 5) < 0.5 ? -1 : 1, wz = rnd(i + 6) < 0.5 ? -1 : 1, top = m - 1; let y = PLAIN;
    for (let k = 0; k < m; k++) { const to = PLAIN + h * ((k + 1) / m) ** 1.25, u = (a / 2) * (1 - k / (m + 0.6)), v = (b / 2) * (1 - k / (m + 0.6)), cx = x + wx * (a / 2 - u) * 0.8, cz = z + wz * (b / 2 - v) * 0.8, L = k === top ? lit : 0; S.box(cx - u, cx + u, y, to, cz - v, cz + v, { tag: 1 + rnd(i * 7 + k) * 0.9, lit: { s: [0, L, 0], e: [L, 0, 0] } }); y = to; } }
}
/** the great house, seen from the start: x = metres to the right of its middle. Its shape is the one thing about it that has to be known with every light off: a stair of three, two slits of air right through it, and one beam across the wider slit */
export const HOUSE = { x: -600, z: -2050, deep: 320 };
function house(S) {
  const { x, z, deep } = HOUSE, B = (a, b, y0, y1, d0 = 0, d1 = deep, o = {}) => S.box(x + a, x + b, PLAIN + y0, PLAIN + y1, z - d1, z - d0, { tag: 1.5, ...o }), ribs = (a, b, n, h, d0) => { for (let i = 1; i < n; i++) { const c = a + ((b - a) * i) / n; B(c - 7, c + 7, 40, h, d0 - 12, d0, { tag: 0.35 }); } };
  B(170, 400, 0, 690, 0, 240, { tag: 1.62, lit: { s: [1, 0, 0] }, t: 0.03 }); B(225, 400, 690, 820, 34, 240, { tag: 1.3 }); ribs(170, 400, 3, 600, 0);   // the highest, and the crown on it, set back
  B(-130, 70, 0, 560, 30, 200, { tag: 1.41, lit: { s: [0, 0, 1] } }); ribs(-130, 70, 2, 440, 30);                                                          // the middle one
  B(-430, -215, 0, 370, 60, 200, { tag: 1.23, lit: { s: [1, 0, 0] } }); ribs(-430, -215, 2, 250, 60);                                                       // the lowest
  B(60, 180, 452, 560, 36, 190, { tag: 0.8 }); B(-225, -120, 268, 370, 66, 190, { tag: 0.8 });                                                               // what lies across the two cuts and makes one house of the three; under them the light air stands from one side to the other
  B(-620, 560, 0, 74, -70, 240, { tag: 0.52 }); B(-700, -430, 0, 160, 90, 200, { tag: 1.15 }); B(400, 560, 0, 300, 50, 240, { tag: 1.2 });                    // the foot, one for all, and a shoulder on each side
}

export function vast({ M, low = false }) {
  const group = new THREE.Group(), S = new Mass(), own = { ...U, ...AIR }; group.name = 'vast'; towers(S); if (!low) { middle(S, M); house(S); }
  const sky = new THREE.Mesh(new THREE.SphereGeometry(10, 24, 16), new THREE.ShaderMaterial({ ...SKY, uniforms: own, side: THREE.BackSide, depthWrite: false })); sky.name = 'glow'; sky.frustumCulled = false; sky.renderOrder = 9; // the last of all that is not glass: only what nobody stands in front of is worked out
  const mass = new THREE.Mesh(S.geometry(), new THREE.ShaderMaterial({ ...MASS, uniforms: own })); mass.name = 'glow'; mass.frustumCulled = false; mass.renderOrder = 8; group.add(mass, sky);
  const T = AIR.uTone.value, to = new THREE.Vector3(), was = [U.uFog.value.clone(), U.uFogTop.value.clone(), U.uFogD.value], D = M.main.D, zone = (s) => D[Math.min(M.main.n, Math.max(0, Math.round((((s % M.main.L) + M.main.L) % M.main.L) / M.main.ds)))]; let first = true, last = 0;
  return {
    group,
    update(dt, S, calm) { if (GAS_U.uAirZ.value.w > 0) { const f = U.uFog.value; T.set(f.r / 0.8, f.g / 0.8, f.b / 0.8); first = true; return; } /* the air is laid by field/air.js; only without it does this file lay its own */ to.set(...(TONE[zone(S.d + 50)] || TONE.axis)); T.lerp(to, first || calm || Math.abs(S.d - last) > 60 ? 1 : 1 - Math.exp(-dt * 1.1)); first = false; last = S.d; U.uFog.value.setRGB(T.x * 0.80, T.y * 0.80, T.z * 0.80); U.uFogTop.value.setRGB(T.x * 0.36, T.y * 0.36, T.z * 0.36); U.uFogD.value = HAZE; },
    dispose() { if (!(GAS_U.uAirZ.value.w > 0)) { U.uFog.value.copy(was[0]); U.uFogTop.value.copy(was[1]); U.uFogD.value = was[2]; } for (const m of [sky, mass]) { m.geometry.dispose(); m.material.dispose(); } },
  };
}
