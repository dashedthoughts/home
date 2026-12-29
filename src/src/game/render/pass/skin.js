// What the mountain is made of: three materials and the light they all share. Every vertex of the pass carries the lamplight that falls on it
// (aL, worked out in lamps.js when it is built), so a slope is dark until a lamp, a headlamp or the moon finds it.
import * as THREE from 'three';
import { U, COMMON } from '../lib.js';
import { THIN } from '../env.js';
import { RELIEF } from '../relief.js';
import { lightAt } from './lamps.js';

const make = (o) => new THREE.ShaderMaterial({ ...o, uniforms: { ...U, ...(o.uniforms || {}) } });
const LIGHT = /* glsl */ `
  // moon and sky from above, lamps, the car, the police, the glow of signs in the haze. A little light comes round every corner of a headlamp beam
  float gSeen = 1.; vec3 gN = vec3(0., 1., 0.); // which way the ground itself looks, without its stones: a light that comes in so flat would make a zebra of them.  gSeen: does the sun reach this point: asked once, in main, because lit() is called twice
  vec3 lit(vec3 wp, vec3 n, vec3 lamp){
    float up = .5 + .5 * n.y;
    return uAmb * (.6 + 1.15 * up) + lamp * 2.1 * (1. - uDay * .6) + vec3(1., .62, .42) * uDay * (.3 + .5 * up)
      + vec3(1., .95, .85) * headlight(wp, n) * 5. + airAt(wp) * 1.3 + beacons(wp, n) * 6. + moonOn(wp, n) * 1.5 + uSunC * .8 * max(0., dot(n, uSunD)) * gSeen
      + sunFall(wp, normalize(n + gN * 1.6), gSeen); }                                      // SUN
  // the night air between the trees: thin moonlit mist, more of it low between the trunks and in drifts, so that each row of trees stands in front of the next instead of one black mass
  vec3 depth(vec3 c, vec3 wp, float foot){ vec3 v = wp - cameraPosition; float d = length(v), drift = .65 + .7 * vn(wp.xz * .011 + uTime * .006);
    float k = (1. - exp(-max(0., d - 28.) / 210.)) * drift * (.5 + .5 * foot) * (1. - uDay) * (1. - min(1., uSunC.r)) * smoothstep(1500., 700., d);
    return mix(c, vec3(.021, .03, .049) + uFogTop * .35, min(.72, k)); }`;

/** rock, soil, moss and, from far off, the tops of a forest. aK: kind (0 land, 1 beside a road, 2 a cutting held by a concrete grid), metres along, metres out */
export const landMaterial = () => make({
  side: THREE.DoubleSide,
  vertexShader: /* glsl */ `attribute vec3 aL, aK; varying vec3 vL, vK, vWp, vNn; void main(){ vL = aL; vK = aK; vWp = position; vNn = normal; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }`,
  fragmentShader: /* glsl */ `
    ${COMMON}
    ${LIGHT}
    ${RELIEF}
    varying vec3 vL, vK, vWp, vNn;
    void main(){
      gN = normalize(vNn); gSeen = sunSeen(vWp, gN);                            // SUN
      vec3 n = normalize(vNn), p = vWp; float d = length(p - cameraPosition), near = smoothstep(70., 12., d);
      vec2 side = abs(n.x) > abs(n.z) ? p.zy : p.xy;                                     // rock is drawn on the wall it is on
      float big = vn(p.xz * .06), a = vn(p.xz * .9 + p.y * .4), b = vn(side * vec2(.55, 1.5) + big * 5.), fine = near > 0. ? vn(grain(side, a)) : .5;
      float steep = smoothstep(.8, .52, n.y + (a - .5) * .16);
      if (near > 0. && steep < 1.) fine = mix(vn(p.xz * 3.7 + 3.), fine, steep); // on a gentle slope it is seen from above: drawn on a wall it ran into long smears
      float bed = side.y * .62 + big * 1.7 + a * .3, crack = smoothstep(.1, .0, abs(fract(bed) - .5)) * smoothstep(.2, .45, fine) * (.35 + .65 * near) + .6 * smoothstep(.05, .0, abs(fract(side.x * .21 + floor(bed + .5) * .37 + a * .12) - .5)) * near; // beds, and the joints across them
      vec3 rock = mix(vec3(.062, .058, .053), vec3(.105, .094, .08), b) * (.62 + .76 * fine) * (1. - .55 * crack * (1. - .5 * uFxRelief));
      rock = mix(rock, vec3(.03, .046, .022), smoothstep(.58, .8, a * .6 + big * .55) * .8);   // moss
      vec3 soil = mix(vec3(.05, .036, .022), vec3(.034, .044, .02), smoothstep(.35, .65, big * .6 + a * .4)) * (.6 + .8 * fine);
      if (near > 0. && n.y > .5) { vec2 lp = p.xz * 6.5, li = floor(lp); float r1 = h21(li), r2 = h21(li + 7.3), t = r2 * 6.283; vec2 q = fract(lp) - .5 - (vec2(fract(r1 * 17.), fract(r2 * 31.)) - .5) * .4; q = vec2(cos(t) * q.x + sin(t) * q.y, cos(t) * q.y - sin(t) * q.x); float e = abs(q.x) * 1.1 + q.y * q.y * 9. - abs(q.y) * .4;
        soil = mix(soil, mix(vec3(.12, .055, .018), vec3(.1, .026, .012), r2), step(.7, r1) * (1. - smoothstep(.2, .24 + fwidth(e), e)) * smoothstep(34., 14., d) * smoothstep(.5, .72, n.y)); } // fallen leaves, each with its own turn
      vec3 alb = mix(soil, rock, steep);
      if (vK.x > 1.5) {                                                                        // a cutting held up by a grid of concrete beams, planted between them
        vec2 q = vec2(vK.y, vK.z * 1.25) / 2.4, f = abs(fract(q) - .5), w = fwidth(q); float beam = max(smoothstep(.36 - w.x, .36 + w.x, f.x), smoothstep(.36 - w.y, .36 + w.y, f.y));
        float in1 = smoothstep(.9, 1.6, vK.z) * smoothstep(11.5, 10., vK.z); alb = mix(alb, mix(vec3(.035, .045, .02) * (.6 + .8 * fine), vec3(.17, .165, .15) * (.7 + .5 * a), beam), in1); }
      float wood = (1. - step(.5, vK.x)) * smoothstep(60., 210., d);                            // from here on the trees are one dark coat with a rough edge
      float top = vn(p.xz * .13) * .6 + vn(p.xz * .31 + 7.) * .4; alb = mix(alb, vec3(.018, .032, .022) * (.35 + 1.7 * top * top), wood);
      n = normalize(n + (vec3(fine, a, b) - .5) * vec3(.9, .5, .9) * (1. - wood) * (1. - .75 * uFxRelief * smoothstep(90., 30., d)) + vec3(top - .5, 0., .5 - top) * wood * 1.3);
      float cav = 1.; n = rockRelief(p, n, d * .0016, cav);            // RELIEF
      alb *= cav;                                                      // RELIEF
      vec3 n0 = normalize(vNn), L = lit(p, n, vL * mix(1., clamp(rake(n, n0, normalize(vec3(n0.x * .8, .7, n0.z * .8))), .5, 1.6), .7 * uFxRelief)); L *= mix(1., rake(n, n0, normalize(vec3(n0.x * .5, .6, n0.z * .5) + uSunD * .5)), .45 * uFxRelief * (1. - wood)); // RELIEF: the lamps stand over the road, so they rake down the rock from in front; and the open sky is brighter on one side
      vec3 c = alb * L; float wet = uWet * near * (1. - steep * .4);
      c += wet * .06 * L * spow(1. - max(0., dot(n, normalize(cameraPosition - p))), 4.);
      gl_FragColor = vec4(fogged(depth(c, p, .55), p), 1.);
    }`,
});

/** anything built: posts, rails, beams, walls, roofs. aC as everywhere (colour, and how much it shines by itself), aL lamplight */
export const solidMaterial = () => make({
  side: THREE.DoubleSide,
  vertexShader: /* glsl */ `attribute vec4 aC; attribute vec3 aL; varying vec4 vC; varying vec3 vL, vWp, vNn; void main(){ vC = aC; vL = aL; vWp = position; vNn = normal; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }`,
  fragmentShader: /* glsl */ `
    ${COMMON}
    ${LIGHT}
    ${RELIEF}
    varying vec4 vC; varying vec3 vL, vWp, vNn;
    void main(){
      gN = normalize(vNn); gSeen = sunSeen(vWp, gN);                            // SUN
      vec3 n = normalize(vNn); float g = .74 + .4 * vn(vWp.xz * 1.7 + vWp.y * 2.3) + .14 * vn(vWp.xz * .3 + vWp.y);
      vec3 n0 = n; float cav = 1.; n = wallRelief(vWp, n, length(fwidth(vWp)) * .7, 0., cav); // RELIEF
      vec3 c = vC.a > .02 ? vC.rgb * (1. + vC.a * 5.) : vC.rgb * g * cav * lit(vWp, n, vL * rake(n, n0, normalize(n0 * .6 + vec3(0., .8, 0.))));
      if (vC.a < -.5) c = vC.rgb * (.12 + lit(vWp, n, vL) + 9. * headlight(vWp, n)); // a reflector: gives your own light back
      gl_FragColor = vec4(fogged(c, vWp), 1.); }`,
});

/** trees, bushes and grass, all instanced. aU: across, up, what part of the plant (0 trunk, 1 needles, 2 leaves, 3 grass). iT: x y z height, iS: seed, width, tint, turn */
export const plantMaterial = () => make({
  side: THREE.DoubleSide,
  vertexShader: /* glsl */ `
    attribute vec3 aU; attribute vec4 iT, iS; attribute vec3 iL; uniform float uTime;
    varying vec3 vU, vL, vWp, vNn; varying vec2 vS;
    void main(){
      float c = cos(iS.w), s = sin(iS.w); vec3 p = vec3(position.x * iS.y, position.y, position.z * iS.y) * iT.w; p.xz = mat2(c, s, -s, c) * p.xz;
      p.x += sin(uTime * .9 + iS.x * 40. + iT.x) * .012 * p.y * smoothstep(.3, 1., position.y);
      vU = aU; vS = vec2(iS.x, iS.z); vL = iL; vWp = iT.xyz + p; vNn = normal; vNn.xz = mat2(c, s, -s, c) * normal.xz; gl_Position = projectionMatrix * viewMatrix * vec4(vWp, 1.); }`,
  fragmentShader: /* glsl */ `
    ${COMMON}
    ${LIGHT}
    ${THIN}
    varying vec3 vU, vL, vWp, vNn; varying vec2 vS;
    void main(){
      float part = floor(vU.z + .5), n = vn(vU.xy * vec2(9., 11.) + vS.x * 91.), f = vn(mat2(.8, .6, -.6, .8) * vU.xy * 31. + vS.x * 17.), h = vn(mat2(.6, -.8, .8, .6) * vU.xy * 83. + vS.x * 5.), a = 1.; vec3 alb, nn = normalize(vNn);
      if (part < .5) alb = vec3(.075, .05, .035) * (.55 + .9 * vn(vec2(vU.x * 26., vWp.y * .7) + vS.x * 9.));
      else if (part < 1.5) { float t = fract(vU.y * 7.5 + vS.x * 3.), w = .5 * (1.03 - vU.y) * (.62 + .42 * (1. - t)); a = w - abs(vU.x) + (n * .45 + f * .35 + h * .2 - .5) * .22; alb = mix(vec3(.016, .034, .02), vec3(.04, .066, .03), f) * (.45 + .75 * (1. - t)); }
      else if (part < 2.5) { vec2 q = vU.xy - vec2(0., .5); float r = length(q), g = vn(vU.xy * 5.5 + vS.x * 43.), t = vn(mat2(.8, -.6, .6, .8) * vU.xy * 47. + vS.x * 29.); a = .44 + (g - .5) * .34 - r + (n * .4 + f * .35 + h * .25 - .5) * .62 - .8 * smoothstep(.34, .52, r) - .5 * smoothstep(.45, .25, g) * smoothstep(.62, .3, t); /* boughs with gaps between them */ /* the leaves end before their card does, or a bush is cut off square */ alb = mix(vec3(.05, .055, .018), vec3(.3, .055, .018), vS.y) * (.25 + .6 * f + .9 * t) * (.45 + 1.1 * smoothstep(.25, .8, g)) * (.6 + .6 * vU.y); } // light on top of each bough, dark under it
      else { a = -1.; for (float k = 0.; k < 2.; k++) { // blades that fan out from a narrow foot, each as tall and as bent as it likes: straight up the card they showed its square
          float w = vU.x / (.34 + .66 * vU.y) + (k - .5) * .05, q = floor(w * (9. + k * 4.)), e = h21(vec2(q + k * 40., floor(vS.x * 97.))), b = abs(fract((w + (e - .5) * .11 * vU.y * vU.y) * (9. + k * 4.)) - .5), l = (.5 + .5 * e) * (1. - 2.2 * w * w);
          a = max(a, min(.44 * (1. - vU.y / l) - b * .8 + .05, (.47 - abs(w)) * .6)); }
        alb = mix(vec3(.05, .055, .024), vec3(.17, .13, .07), vU.y * vS.y) * (.6 + .6 * f); }
      if (a < .012) discard;
      if (part > 1.5) { nn = normalize(cameraPosition - vWp); nn = normalize(vec3(nn.x, .35, nn.z)); } // a bush is round: its crossed cards take the light alike, or it looks like a box
      gSeen = sunSeen(vWp, vec3(0., 1., 0.));                          // SUN
      vec3 c = alb * lit(vWp, normalize(vec3(nn.x, nn.y * .4 + .5, nn.z)), vL);
        #if defined(LEAN) || defined(EARLY)
        #else
          if (uFxSkin > 0.) c += step(.5, part) * alb * vec3(1.5, 1.2, .55) * (uSunC * 1.8 * gSeen + vec3(.5, .64, 1.) * .4 * (1. - uDay) + vec3(1., .95, .85) * headlight(vWp, normalize(vWp - uHeadP)) * .5) * through(normalize(cameraPosition - vWp), uSunD) * (.3 + .7 * smoothstep(.4, .05, a)) * uFxSkin; // light behind a leaf comes through it, yellower than it went in
        #endif
      if (part > .5 && part < 1.5) c += (alb + .008) * vec3(.5, .64, 1.) * 1.1 * smoothstep(.25, .8, f) * smoothstep(.02, .1, a) * smoothstep(.55, .0, fract(vU.y * 7.5 + vS.x * 3.)) * (.4 + .6 * vU.y) * (1. - uDay) * (1. - min(1., uSunC.r)); // the moon on the upper side of every branch
      gl_FragColor = vec4(fogged(part < 2.5 ? depth(c, vWp, 1. - vU.y) : c, vWp), 1.); }`,
});

/** falling water: white threads that run down it, seen by the moon and by your lamps. aK: across -1..1, metres fallen */
export const fallMaterial = () => make({
  side: THREE.DoubleSide, transparent: true, depthWrite: false,
  vertexShader: 'attribute vec2 aK; varying vec2 vK; varying vec3 vWp; void main(){ vK = aK; vWp = position; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }',
  fragmentShader: `${COMMON} varying vec2 vK; varying vec3 vWp; void main(){ float t = uTime * 7., a = vn(vec2(vK.x * 5., vK.y * .55 + t)) * .6 + vn(vec2(vK.x * 13., vK.y * 1.3 + t * 1.6)) * .4; float k = smoothstep(.28, .7, a) * smoothstep(1., .45, abs(vK.x) + (a - .5) * .5); vec3 n = normalize(cameraPosition - vWp), c = vec3(.6, .67, .72) * (uAmb * 2.5 + moonOn(vWp, vec3(0., 1., 0.)) * 3. + vec3(1., .95, .85) * headlight(vWp, n) * 3.5 + beacons(vWp, n) * 3.); gl_FragColor = vec4(fogged(c, vWp), k * .85); }`,
});

/** give the vertices of a mesh the lamplight they stand in */
export function shine(geo, k = 1) {
  const p = geo.attributes.position, n = geo.attributes.normal, a = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) { const l = lightAt(p.getX(i) + n.getX(i) * 0.6, p.getY(i), p.getZ(i) + n.getZ(i) * 0.6), e = l.e * k * (0.7 + 0.3 * Math.abs(n.getY(i))); a[i * 3] = l.c[0] * e; a[i * 3 + 1] = l.c[1] * e; a[i * 3 + 2] = l.c[2] * e; }
  geo.setAttribute('aL', new THREE.BufferAttribute(a, 3)); return geo;
}
