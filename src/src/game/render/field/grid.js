// THE GRID THAT DEVELOPS: on the long bridge and on the way down to the gate the nothing below is worked out while you ride into it. First one line in the deck, then lines that shoot ahead and sideways out of the road, then the cells between them close to black glass, one after the other, until a level net stands to the horizon.
// And it does not stay flat: at every great crossing a hair of light climbs out of the net, and high over the bridge they are joined, so that you ride through cells two hundred metres wide.
//   const g = grid({ M, low });  g.group: one great square and the lines that stand on it, two draw calls, there only between FROM and TO · low: nothing is joined overhead, and only what stands near the bridge · g.update(dt, S, calm) · g.dispose()
//   grown(s, lap)    numbers only, so the test can look at them: how far the net has come when the rider is at metre s (.net metres, .deck the metre its head has reached in the road)
//   GROW, GROWN      the same as GLSL for the road, which draws its own fine net into its glass (road.js)
// Everything hangs on the metre the rider is at, never on chance or on the clock. Whoever stops sees it finished in a few seconds. Calm: it stands there whole. On every second lap it comes from the other side, out of the fire and towards you.
// Height: Y lies under the plate of the spire (39.5) and over the lake and the floor of the town (3.9), so the net ends where those begin: at the cliff, at the curtain of fire, and short of the shore.
import * as THREE from 'three';
import { COMMON, U } from '../lib.js';
import { sample } from '../../track/build.js';
import { AIR } from './vast.js';
import { lineMesh } from './stuff.js';

/** metres along the lap in which it is there · the height of the net · metres of a small and of a great cell (the houses on the plain stand in squares of forty as well) */
export const FROM = 1580, TO = 2775, Y = 30, CELL = [40, 200], HIGH = 200;
// how far the net has come (metres from where the bridge begins) for so many metres ridden: slow while you can follow it, then faster than anything
const WAY = [[0, 0], [60, 190], [120, 420], [320, 900], [520, 1450], [720, 2500], [920, 5200], [1040, 9000]], ALL = 12000;
export function grown(s, lap = 0) {
  if (s < FROM || s > TO) return { net: 0, deck: 0 }; const t = s - FROM; let i = 1; while (i < WAY.length - 1 && t > WAY[i][0]) i++; const [a, b] = [WAY[i - 1], WAY[i]], net = b[1] + ((t - b[0]) / (b[0] - a[0])) * (b[1] - a[1]);
  return { net: lap % 2 ? net * 1.5 + 200 : net, deck: FROM + 12 + t * 3.4 };
}

/** x: how much of it there is, 0 or 1 · y: how far its head has run · z: 1 when it comes from the other side · w: how bright the front is, nothing in calm */
export const GROW = { value: new THREE.Vector4(0, 0, 0, 1) };
/** the net in the deck. x across, s along (metres of the lap), aa and as = a point of the picture in metres, far = metres from the lens. One line in the middle runs first, the others after it, and each bar opens from there to both sides */
export const GROWN = /* glsl */ `
uniform vec4 uGrow;
vec3 deckNet(float x, float s, float aa, float as, float far){
  float u = mix(s, ${(FROM + TO).toFixed(1)} - s, uGrow.z), id = floor(s / 6. + .5), n = floor(x / 3. + .5), e = abs(s - id * 6.), c = abs(x - n * 3.), side = abs(x), first = step(abs(n), .5);
  float run = uGrow.y - u, lead = run - (1. - first) * (70. + 34. * h11(n + 17.)), open = (run - 110. - 60. * h11(id)) * .16 - side; // lead: metres behind the tip of this long line · open: the same for a bar
  float wx = max(.014, aa * .7), wy = max(.016, as * .7), a = smoothstep(wx + aa * .5, max(0., wx - aa * .5), c) * min(1., .020 / wx) * smoothstep(0., 3., lead), b = smoothstep(wy + as * .5, max(0., wy - as * .5), e) * min(1., .026 / wy) * smoothstep(0., .6, open) * smoothstep(.9, .35, as / 3.);
  float tip = (exp(-max(lead, 0.) / 26.) * a * (1.6 + 2.6 * first) + exp(-max(open, 0.) / 2.2) * b * 2.) * uGrow.w, k = a * (.72 + .5 * first * (1. - smoothstep(60., 260., run))) + b * .62 + tip;
  k += smoothstep(0., 3., open) * (.010 + .030 * h21(vec2(floor(x / 3.), floor(s / 6.)) + 5.) + .30 * exp(-max(open, 0.) / 3.) * uGrow.w) * smoothstep(140., 40., far); // the cells: lit once as they close, and each holds a breath of it, none as much as the next
  #ifndef LEAN
    k += (exp(-c / .10) * step(0., lead) + exp(-e / .14) * step(0., open)) * .035 * smoothstep(60., 8., far); // the glass holds a little of it beside the line
  #endif
  return mix(vec3(.36, .62, .82), vec3(1., .42, .15), smoothstep(2380., 2690., s)) * k * smoothstep(300., 30., far) * smoothstep(${FROM.toFixed(1)}, ${(FROM + 24).toFixed(1)}, s) * smoothstep(${(TO - 20).toFixed(1)}, ${(TO - 75).toFixed(1)}, s); }
`;

const SHADER = {
  vertexShader: 'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }',
  fragmentShader: /* glsl */ `${COMMON}
    varying vec3 vP; uniform vec4 uGrow, uWall; uniform vec2 uFrom; uniform float uNet, uFlash; uniform vec2 uFoot;
    // the lines of one size: across and along. px = a point of the picture in metres. x, y: the two lines · z, w: how much of the small ones is still drawn; they go before they are closer than a few points, and leave their mean light behind, so there is no moire
    vec4 net(vec2 p, float size, float w, vec2 px){ vec2 g = abs(fract(p / size + .5) - .5) * size, k = max(vec2(w), px * .62), f = smoothstep(vec2(2.6), vec2(8.), size / px); return vec4((1. - smoothstep(max(vec2(0.), k - px * .5), k + px * .5, g)) * min(vec2(1.), w / k) * f, f); }
    void main(){
      vec2 p = vP.xz; float over = dot(p - uWall.xy, uWall.zw), along = dot(p - uWall.xy, vec2(-uWall.w, uWall.z)); // metres past the curtain of fire, and along it
      if ((p.x > -300. && p.y > -1480.) || (p.x > -620. && p.y > -620.) || (over > -1. && p.y > -832. && p.x > -2030.) || p.y > 20.) discard;
      vec2 dx = dFdx(p), dy = dFdy(p), px = max(sqrt(dx * dx + dy * dy), vec2(.01)), q = vec2(uFrom.x - p.x, abs(p.y - uFrom.y)), id = floor(p / ${CELL[0].toFixed(1)} + .5), cell = floor(p / ${CELL[0].toFixed(1)}), mid = (cell + .5) * ${CELL[0].toFixed(1)};
      // how far a place is from where it begins: a wedge, longer ahead than to the side. Every line has a lead of its own, every cell closes when its turn comes
      q.x = mix(max(q.x, 0.), abs(1180. - q.x), uGrow.z); float way = q.x * .62 + q.y; vec2 m = vec2(uFrom.x - mid.x, abs(mid.y - uFrom.y)); m.x = mix(max(m.x, 0.), abs(1180. - m.x), uGrow.z);
      float d0 = uNet - way, r = h21(cell + 60.), shut = uNet * (.94 - .30 * r) - 30. - (m.x * .62 + m.y); vec2 d = uNet * (1. + .34 * vec2(h11(id.x + 91.), h11(id.y + 41.))) - way, here = smoothstep(vec2(0.), vec2(14.), d);
      float glass = smoothstep(0., 18. + uNet * .02, shut);
      vec4 a = net(p, ${CELL[0].toFixed(1)}, .36, px), b = net(p, ${CELL[1].toFixed(1)}, .8, px); vec2 soft = exp(-max(d, vec2(0.)) / (26. + uNet * .05)) * uGrow.w, line = (a.xy * .62 + b.xy * 1.5) * here * (1. + 2.4 * soft);
      float k = max(line.x, line.y), edge = exp(-max(d0, 0.) / (30. + uNet * .05)) * step(0., d0) * uGrow.w;
      k += ((1. - a.z) * b.z + (1. - a.w) * b.w) * .5 * .022 * smoothstep(0., 60., d0) * (1. + 3. * edge);          // what the small lines were worth, where they are too small to be drawn
      float cover = max(glass, smoothstep(.03, .16, k)); if (cover < .5 && k < .05) discard;
      vec3 v = vP - cameraPosition; float D = length(v), flat_ = 1. - abs(v.y) / D, hot = smoothstep(620., 90., -over) * smoothstep(620., 260., abs(along)), close_ = exp(-max(shut, 0.) / (22. + uNet * .03)) * glass * uGrow.w;
      vec3 ice = mix(vec3(.34, .60, .80), vec3(1., .36, .10), hot), col = mix(uFog, vec3(.0012, .0034, .0046) + uFog * (.05 + .30 * spow(flat_, 9.)), glass);      // black glass: it gives back the air, and more the flatter you look along it
      col += ice * (close_ * .09 + glass * .012 * (.3 + 1.4 * r));                                                         // a cell is lit once, as it closes, and then holds next to nothing
      col += vec3(.95, .17, .03) * glass * .10 * exp(-max(-over, 0.) / 130.) * smoothstep(400., 250., abs(along)) * (.5 + .5 * vn(vec2(along * .05, 3.)));       // the fire lies in it, in long streaks
      col += vec3(.55, .74, 1.) * uFlash * glass * .06 * exp(-length(p - uFoot) / 300.);                                   // and a bolt
      col += ice * k * 1.15; gThin = .8; gl_FragColor = vec4(mix(fogged(col, vP), uFog, smoothstep(2600., 3900., D)), 1.); }`,
};

/** the lines that stand on the net: [from, to, width, colour, strength, dice], in squares of two hundred metres, none within sixty metres of the road, none over the plate, the town or the shore */
export function standing(M, low = false) {
  const L = [], C = CELL[1], w = sample(M.main, M.at.gate.s0 + 4, {}), far = low ? 700 : 1300, way = (x, z) => { let m = 1e9; for (let s = 1560; s < TO; s += 20) { const o = sample(M.main, s, {}); m = Math.min(m, Math.hypot(o.x - x, o.z - z)); } return m; };
  const ok = (x, z) => x < -380 && z < 0 && !(x > -620 && z > -620) && !((x - w.x) * Math.sin(w.h) - (z - w.z) * Math.cos(w.h) > -40 && z > -860 && x > -2060) && Math.abs(z + 884) < far && way(x, z) > 60, ice = '#9cc8e6', dice = (x, z) => Math.abs(Math.sin(x * 0.0131 + z * 0.0217) * 437.5) % 1;
  for (let x = -2600; x <= -400; x += C) for (let z = -2200; z <= 0; z += C) { if (!ok(x, z)) continue; const d = dice(x, z), top = Y + HIGH; L.push([[x, Y, z], [x, top, z], 0.34, ice, 0.9, d]); if (low) continue;
    if (ok(x - C, z)) L.push([[x, top, z], [x - C, top, z], 0.3, ice, 0.5, d]); if (ok(x, z - C) || Math.abs(z + 884 - C / 2) < C / 2) L.push([[x, top, z], [x, top, z - C], 0.3, ice, 0.5, d]); }
  return L;
}

export function grid({ M, low = false }) {
  const at = sample(M.main, 1600, {}), w = sample(M.main, M.at.gate.s0 + 4, {}), g = new THREE.BufferGeometry(), x = [-5200, 600], z = [-4700, 20]; g.setAttribute('position', new THREE.Float32BufferAttribute([x[0], Y, z[1], x[1], Y, z[1], x[1], Y, z[0], x[0], Y, z[0]], 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
  const own = { uGrow: GROW, uNet: { value: 0 }, uFrom: { value: new THREE.Vector2(at.x, at.z) }, uWall: { value: new THREE.Vector4(w.x, w.z, Math.sin(w.h), -Math.cos(w.h)) }, uFlash: AIR.uFlash, uFoot: AIR.uFoot };
  const mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ ...SHADER, uniforms: { ...U, ...own } })), group = new THREE.Group(); mesh.name = 'net'; mesh.frustumCulled = false; mesh.renderOrder = 7; group.name = 'grid'; group.add(mesh);
  const up = lineMesh(standing(M, low), { haze: 0.9, far: [1100, 2100], uniforms: own, head: 'uniform vec4 uGrow, uWall; uniform vec2 uFrom; uniform float uNet;', // they climb when the net has come to their foot, and are joined when they have arrived
    paint: `vec2 q = vec2(uFrom.x - vP.x, abs(vP.z - uFrom.y)); q.x = mix(max(q.x, 0.), abs(1180. - q.x), uGrow.z); float high = (vP.y - ${Y.toFixed(1)}) / ${HIGH.toFixed(1)}, d = uNet * (.9 + .1 * vTag) - 60. - q.x * .62 - q.y - high * (160. + uNet * .12); c = mix(c, vec3(1., .36, .10) * .6, smoothstep(520., 60., -dot(vP.xz - uWall.xy, uWall.zw))) * smoothstep(0., 10., d) * mix(1., .42, high) * (1. + 2.5 * uGrow.w * exp(-max(d, 0.) / (16. + uNet * .02)));` }); up.name = 'up'; up.frustumCulled = false; up.renderOrder = 10; group.add(up);
  group.visible = false; GROW.value.set(0, 0, 0, 1); let rest = 0;
  return {
    group,
    update(dt, S, calm) {
      const L = M.LAP_LENGTH, lap = Math.floor(S.d / L), s = S.d - lap * L, on = s > FROM && s < TO; group.visible = on; if (!on) { rest = 0; GROW.value.x = 0; return; }
      if (Math.abs(S.B?.V ?? 99) < 4) rest = Math.min(ALL, rest + dt * (300 + rest * 0.9)); const o = grown(s, lap); own.uNet.value = calm ? ALL : Math.min(ALL, o.net + rest); GROW.value.set(1, calm ? ALL : o.deck + rest, lap % 2, calm ? 0 : 1);
    },
    dispose() { GROW.value.x = 0; g.dispose(); mesh.material.dispose(); up.geometry.dispose(); up.material.dispose(); },
  };
}
