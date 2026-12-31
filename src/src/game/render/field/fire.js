// The wall of fire: a curtain of upright blades of light, square across the road, 330 m to each side. It rises out of a long black trough at the height of the road and
// has no upper edge, only less and less of it. Where the road goes through stand two black pillars under a slab, 28 m apart, and between them the curtain has two halves:
//   const f = fire({ low });  f.group: the crossing at the origin (the height of the road there), the road along z, metres
//   f.side(-1 | 1)  which half is the free one: a dark opening in a clean white frame. The other is shut by a dense sheet of fire down to the road: whoever rides into that is broken apart (light-race.js). It comes down like one blade, in FALL seconds
//   f.open(0..1)    how far the free half is lifted       f.update(dt)    f.dispose()
// Close to the lens a blade fades, so that nobody rides into a white picture. Reads: stuff.js.
import * as THREE from 'three';
import { COMMON, U } from '../lib.js';
import { Solid, solidStuff, lineMesh, rnd, free } from './stuff.js';

const FALL = 0.25, HALF = 14, HIGH = 16, WIDE = 330, TOP = 150, LOW = -60;
/** how far a half is lifted (-1 or 1). It lets go slowly and comes down faster and faster, all of its fourteen blades at once; the other one shoots up and comes to rest */
const LIFT = /* glsl */ `uniform float uSide, uOpen, uTide; float lifted(float half_){ float shut = half_ < 0. ? uSide : 1. - uSide; return uOpen * (1. - shut * shut); }`;

function blades(low) {
  const p = [], b = [], c = [], ix = []; let n = 0;
  const put = (x, w, z, seed, k, half, late, stair, y0) => { for (const [u, v] of [[-1, 0], [1, 0], [1, 1], [-1, 1]]) { p.push(x, v, z); b.push(u, w / 2, seed, k); c.push(half, late, stair, y0); } const o = n * 4; ix.push(o, o + 1, o + 2, o, o + 2, o + 3); n++; };
  // the long curtain: three sheets one behind the other, blades of all widths, some missing, so that you see the dark between them
  for (const [row, z] of (low ? [0] : [0, 6, -6]).entries()) for (const s of [-1, 1]) for (let x = 20.2, i = 0; x < WIDE; i++) { const id = i * 7 + row * 1009 + (s > 0 ? 501 : 0), w = 0.7 + (low ? 4 : 2.6) * rnd(id) ** 2, gap = 0.12 + (rnd(id + 3) < 0.14 ? 2.6 * rnd(id + 4) : 0.25 * rnd(id + 5)); put(s * (x + w / 2), w, z + (rnd(id + 6) - 0.5) * 1.6, rnd(id + 1), (row ? 0.5 : 1) * (0.55 + 0.6 * rnd(id + 2)) * Math.min(1, (WIDE - x) / 110 + 0.04), 0, 0, 0, -1.6); x += w + gap; }
  // over the slab, from pillar to pillar
  for (let i = 0; i < 30; i++) put(-14.5 + i, 0.93, (i % 2 ? 0.45 : -0.45) - 5.5, rnd(i + 40), 0.8 + 0.3 * rnd(i + 60), 0, 0, 0, HIGH + 5);
  // the two halves of the gate: fourteen blades each, half a metre in front of one another
  for (const s of [-1, 1]) for (let i = 0; i < 14; i++) { const x = i + 0.5, late = Math.abs(x - 7) / 7; put(s * x, 1.04, i % 2 ? 0.45 : 0, rnd(i + (s > 0 ? 90 : 120)), 1, s, late, 1, 0); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('aB', new THREE.Float32BufferAttribute(b, 4)); g.setAttribute('aG', new THREE.Float32BufferAttribute(c, 4)); g.setIndex(ix); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 40, 0), 360); return g;
}
const add = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide };
const HEAT = /* glsl */ `vec3 heat(float k){ return k < 1. ? mix(vec3(.80, .040, .008), vec3(1., .22, .030), k) * k : mix(vec3(1., .22, .030), vec3(1., .62, .24), min(1., k - 1.)) * (1. + .55 * min(1.6, k - 1.)); }`;
const BLADE = {
  vertexShader: /* glsl */ `attribute vec4 aB, aG; varying vec4 vB, vG; varying vec3 vP; varying float vU, vY, vUp, vX; ${LIFT}
    void main(){ vX = position.x; vB = aB; vG = aG; vU = aB.x; float up = aG.x == 0. ? 0. : lifted(aG.x) * ${HIGH.toFixed(1)} * aG.z, foot = aG.w + up, top = aG.x == 0. ? ${TOP.toFixed(1)} : ${HIGH.toFixed(1)}; vUp = up; vY = position.y * (top - foot); vec3 p = vec3(position.x + aB.x * aB.y, foot + vY, position.z); vec4 w = modelMatrix * vec4(p, 1.); vP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
  fragmentShader: /* glsl */ `${COMMON}
    varying vec4 vB, vG; varying vec3 vP; varying float vU, vY, vUp, vX; ${LIFT} ${HEAT}
    void main(){
      float D = length(cameraPosition - vP), gate = step(.5, abs(vG.x)), a = abs(vU), px = max(fwidth(vU), 1e-3);
      float edge = smoothstep(1., 1. - max(.18, px * 1.2), a), tall = mix(34. + 92. * vB.z * vB.z, 30., gate), y = max(0., vY);
      float ray = vn(vec2(vU * 1.5 + vB.z * 90., y * .026 - uTide * .105 - vB.z * 7.)), slow = vn(vec2(vB.z * 40., uTide * .138 + y * .012));  // it climbs at four metres a second in long streaks: it burns, it does not flicker
      float k = (.27 + .74 * ray * ray) * (.55 + .75 * slow) * sq(max(0., 1. - y / (tall * 1.5))) + 1.15 * exp(-y / 1.3) + .5 * exp(-y / 6.);
      k *= mix(1., .55, a * a) * vB.w * mix(.32, 1., smoothstep(85., 38., abs(vX))) * smoothstep(64., 22., y); // it burns at the gate. Further out only embers, and high up the night is dark
      if (vG.w > 5.) k *= mix(1.15, .05, lifted(vX)); // over the open half it is dark to the top: the road rises in front of the gate, and from half a kilometre this is all of it that you see
      k = mix(k, .74 + .30 * ray + .12 * slow + .42 * exp(-y / 1.1) - .12 * a * a, gate); // the half that is shut: dense, from the road to the slab, no gap and nothing to be seen through it
      float rim = gate * step(.05, vUp);
      vec3 c = heat(k * 1.05) * mix(vec3(1.), vec3(.92, .46, .55), gate); /* ember, deeper than the fire beside it */ c += rim * vec3(1., .93, .84) * 2.4 * (smoothstep(.40, .0, y) + .22 * exp(-y / .9));                           // the lower edge of the blade is white while it moves
      float near = smoothstep(1.5, 26., D); c *= mix(edge, mix(.62, 1., edge), gate) * mix(mix(.10, .42, gate), 1., near); float f = 1. - exp(-sq(uFogD * D) - uFogD * D * .35);
      gl_FragColor = vec4(c * (1. - .45 * f), 1.); }`,
};
/** the red air round it, and sparks */
const AIR = {
  vertexShader: 'varying vec3 vP; varying vec2 vU; void main(){ vU = position.xy; vec4 w = modelMatrix * vec4(position, 1.); vP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
  fragmentShader: /* glsl */ `${COMMON} varying vec3 vP; varying vec2 vU; ${LIFT}
    void main(){ float D = abs((cameraPosition - vP).z), y = vU.y, a = (.105 * exp(-max(y, 0.) / 16.) + .045 * exp(-max(y, 0.) / 60.)) * exp(-max(-y, 0.) / 9.) * mix(.35, 1., smoothstep(120., 40., abs(vU.x))) * smoothstep(300., 160., abs(vU.x)) * smoothstep(20., 160., length(cameraPosition - vP)); if (abs(vU.x) < ${HALF.toFixed(1)} && y < lifted(vU.x) * ${HIGH.toFixed(1)}) a *= .1; /* the opening is dark */ a *= .8 + .4 * vn(vec2(vU.x * .016 + uTide * .05, y * .03 - uTide * .1)); gl_FragColor = vec4(vec3(1., .19, .045) * a, 1.); }`,
};
const SPARK = {
  vertexShader: /* glsl */ `attribute vec4 aB; varying vec2 vU; varying float vK; uniform float uTide; void main(){ float t = fract(aB.x + uTide * (.055 + .05 * aB.z)); vec3 p = position + vec3(sin(uTide * (.6 + aB.z) + aB.x * 40.) * .7, t * (5. + 9. * aB.w), cos(uTide * .5 + aB.w * 40.) * .6); vec2 q = vec2(mod(aB.y, 2.) * 2. - 1., floor(aB.y / 2.) * 2. - 1.); vU = q; vec4 v = viewMatrix * modelMatrix * vec4(p, 1.); float D = max(-v.z, .1), r = max(.018 + .03 * aB.w, D * .0011); vK = smoothstep(0., .08, t) * smoothstep(1., .55, t) * min(1., (.018 + .03 * aB.w) / (D * .0011)) * smoothstep(90., 40., D); v.xy += q * r; gl_Position = projectionMatrix * v; }`,
  fragmentShader: 'varying vec2 vU; varying float vK; void main(){ float r = dot(vU, vU); gl_FragColor = vec4(vec3(1., .42, .12) * 2.2 * vK * smoothstep(1., .0, r), 1.); }',
};
function sparks(n) { const p = [], b = [], ix = []; for (let i = 0; i < n; i++) { const x = (i % 2 ? 1 : -1) * (15 + 24 * rnd(i)), z = (rnd(i + 200) - 0.5) * 22, o = i * 4; for (let k = 0; k < 4; k++) { p.push(x, 0.2 + 3 * rnd(i + 90), z); b.push(rnd(i + 400), k, rnd(i + 500), rnd(i + 600)); } ix.push(o, o + 1, o + 3, o, o + 3, o + 2); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('aB', new THREE.Float32BufferAttribute(b, 4)); g.setIndex(ix); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 8, 0), 50); return g; }

/** what stands there when the fire is out: the trough it burns in, posts along it like the pipes of an organ, and the gate */
function dark(low) {
  const m = new Solid(), dead = { kind: 0 };
  for (const s of [-1, 1]) {
    const X = (a, b) => (s > 0 ? [a, b] : [-b, -a]); m.box(...X(20, WIDE), -3.4, -1.7, -8.2, 8.2, { ...dead, seed: 0.3 }); m.box(...X(20, WIDE), -9, -3.4, -5, 5, { ...dead, seed: 0.1 }); for (const z of [-8.2, 7.4]) m.box(...X(20, WIDE), -1.7, -0.7, z, z + 0.8, { ...dead, seed: 0.6 }); // two lips, the fire stands between them
    for (let i = 0; i < (low ? 9 : 18); i++) { const x = 34 + i * (low ? 33 : 16.4) + 6 * rnd(i + (s > 0 ? 10 : 30)), h = 26 + 62 * rnd(i * 3 + (s > 0 ? 5 : 71)) ** 1.6, w = 1.3 + 1.6 * rnd(i + 50); for (const z of low ? [7.6] : [7.6, -7.6]) m.box(...X(x, x + w), LOW, h * (z > 0 ? 1 : 0.8), z - 1.3, z + 1.3, { ...dead, seed: rnd(i + 80) }); }
    // the pillars: a thick core, set back in steps, and a tall blade in front and behind
    const P = (a, b, z, y0, y1, c, seed) => { const [x0, x1] = X(a, b), q = [[x0 + c, z], [x1 - c, z], [x1, z - c], [x1, -z + c], [x1 - c, -z], [x0 + c, -z], [x0, -z + c], [x0, z - c]]; m.prism({ poly: q, y0, y1, kind: 0, seed }); };
    P(HALF, HALF + 6, 7, LOW, 44, 0.8, 0.4); P(HALF + 0.9, HALF + 5, 5, 44, 58, 0.7, 0.7); P(HALF + 6, HALF + 8.4, 5.4, LOW, 30, 0.5, 0.2); m.box(...X(HALF + 2.2, HALF + 3.6), LOW, 66, 7, 8.6, { ...dead, seed: 0.9 }); m.box(...X(HALF + 2.2, HALF + 3.6), LOW, 62, -8.6, -7, { ...dead, seed: 0.9 });
    for (let y = 4; y < 42 && !low; y += 5.4) for (const z of [7, -7.35]) m.box(...X(HALF + 0.9, HALF + 5.1), y, y + 0.5, z, z + 0.35, { ...dead, seed: 0.85 });
  }
  m.box(-HALF - 0.4, HALF + 0.4, HIGH, HIGH + 5, -5, 5, { ...dead, seed: 0.5 }); m.box(-HALF - 0.4, HALF + 0.4, HIGH + 1.4, HIGH + 3.4, 5, 5.8, { ...dead, seed: 0.8 }); m.box(-HALF - 0.4, HALF + 0.4, HIGH + 1.4, HIGH + 3.4, -5.8, -5, { ...dead, seed: 0.8 });
  return m.geometry();
}
/** the frame of the gate, in halves: tag -1 or 1 says whose */
function frame() {
  const L = [], c = '#f6f8ff'; for (const s of [-1, 1]) for (const z of [7.03, -7.03]) { const x = s * (HALF - 0.04), y = HIGH - 0.06, lip = z > 0 ? 5.04 : -5.04; const m = s * 0.35, w = 0.24, k = z > 0 ? 1.15 : 0.45; /* all four sides of it, so that it is one clean frame from half a kilometre off; the one behind it fainter. You come from z > 0 */ L.push([[x, 0, z], [x, y, z], w, c, k, s], [[m, 0, z], [m, y, z], w, c, k, s], [[m, y, z], [x, y, z], w, c, k, s], [[m, 0.05, z], [x, 0.05, z], 0.16, c, k * 0.7, s], [[x, y, z], [x, y, lip], 0.12, c, 0.5, s]); L.push([[s * (HALF + 6.05), 1, z * 0.97], [s * (HALF + 6.05), 43, z * 0.97], 0.16, '#ff5a1c', 0.8, 0]); }
  for (const z of [0]) L.push([[0, 0, z], [0, HIGH, z], 0.12, '#ff7a30', 0.9, 0]); for (const s of [-1, 1]) for (const z of [8.25, -8.25]) L.push([[s * 20, -0.66, z], [s * WIDE, -0.66, z], 0.22, '#ff8c46', 1.25, 0]); return L;
}

export function fire({ low = false } = {}) {
  const own = { uSide: { value: 1 }, uOpen: { value: 1 }, uTide: { value: 0 } }, group = new THREE.Group(); group.name = 'fire';
  const mesh = (g, m, name, order = 0) => { const o = new THREE.Mesh(g, m); o.name = name; o.renderOrder = order; group.add(o); return o; }, light = (src) => new THREE.ShaderMaterial({ ...src, ...add, uniforms: { ...U, ...own } });
  mesh(dark(low), solidStuff({ lit: '#ff5a1c', fire: true, haze: 0.7 }), 'dark'); mesh(new THREE.PlaneGeometry(840, 210).translate(0, 60, -9), light(AIR), 'air', 1); mesh(blades(low), light(BLADE), 'blades', 2);
  const F = lineMesh(frame(), { uniforms: own, head: LIFT, haze: 0.2, least: 1.1, paint: 'float mine = vTag == 0. ? 1. : lifted(vTag); c = mix(vec3(1., .20, .04) * .4, c * (1. + 4. * smoothstep(90., 420., length(cameraPosition - vP))), mine * mine);' }); F.name = 'frame'; F.renderOrder = 3; group.add(F); mesh(sparks(low ? 24 : 120), light(SPARK), 'sparks', 3);
  let to = 1; return {
    group, side(s) { to = s < 0 ? 0 : 1; }, open(k) { own.uOpen.value = Math.min(1, Math.max(0, k)); },
    update(dt) { own.uTide.value = (own.uTide.value + dt) % 3600; const d = to - own.uSide.value; own.uSide.value += Math.sign(d) * Math.min(Math.abs(d), dt / FALL); }, dispose() { free(group); },
  };
}
