// The long bridge: two thin lines into black, a dim sea of cloud far below, a hundred metres that are not there, and now and then one bolt that shows them.
//   const b = bridge({ part, M, low, calm });  b.group · b.bolt(i) strikes at once (0..7; 7 stands behind the hole) · b.land(s) the white line that runs through the deck to both sides from where a wheel came down
//   b.update(dt, S)  strikes by itself while S.d is on the bridge, never twice in three seconds, and always once when the hole is 420 m away · calm: no bolts, a steady pale light instead · b.dispose()
// Far off, ahead, a great dark hull crosses the line of the road from left to right while you ride towards it; every bolt shows it. It is never over you.
// Reads: stuff.js, hull.js.
import * as THREE from 'three';
import { COMMON, U } from '../lib.js';
import { bodies, solidStuff, lineMesh, rnd, free } from './stuff.js';
import { sample } from '../../track/build.js';
import { hull } from './hull.js';
import { BESIDE, flown } from './passby.js';

const FLOOR = -60, SKY = 760, BOLTS = 8;

export function bridge({ part, M, low = false, calm = false }) {
  const at = M.at, o = sample(M.main, (at.bridge.s0 + at.land.s1) / 2, {}), f = [Math.sin(o.h), -Math.cos(o.h)], r = [Math.cos(o.h), Math.sin(o.h)], mid = (at.bridge.s0 + at.land.s1) / 2, P = (s, x) => [o.x + f[0] * (s - mid) + r[0] * x, o.z + f[1] * (s - mid) + r[1] * x], hole = (M.GAP.from + M.GAP.to) / 2; // the bridge is one straight line
  const own = { uWhich: { value: -1 }, uBolt: { value: 0 }, uFlash: { value: calm ? 0.12 : 0 }, uFoot: { value: new THREE.Vector2(o.x, o.z) }, uTide: { value: 0 }, uHit: { value: new THREE.Vector4(0, 0, 0, 9) }, uWay: { value: new THREE.Vector2(...f) } }, group = new THREE.Group(); group.name = 'bridge';
  const dark = new THREE.Mesh(bodies(part).geometry(), solidStuff({ lit: '#8fb4d0', haze: 0.8, mist: [0, 1, 300], uniforms: own })); dark.name = 'dark'; group.add(dark);

  // the bolts: one jagged line from the sky into the cloud, forking twice
  const feet = Array.from({ length: BOLTS }, (_, i) => (i === 7 ? P(hole + 330, 74) : P(at.bridge.s0 + 260 + 170 * i, (i % 2 ? 1 : -1) * (230 + 330 * rnd(i + 3))))), L = [];
  feet.forEach(([x, z], i) => { const n = low ? 26 : 74, walk = (p, from, to, k, wide, strong, seed) => { let q = p; const steps = Math.max(3, Math.round(n * k)); for (let j = 1; j <= steps; j++) { const y = from + ((to - from) * j) / steps, w = low ? 9 : 5.5, side = Math.sin(j * 0.37 + seed) * 3.4 + Math.sin(j * 0.13 + seed * 2) * 4.2, e = [q[0] + (rnd(seed + j * 3) - 0.5) * 2 * w + (k < 1 ? (seed % 2 ? 5 : -5) : side * 0.6), y, q[2] + (rnd(seed + j * 5 + 1) - 0.5) * 2 * w]; L.push([q, e, wide * (k < 1 ? 1 - (0.7 * j) / steps : 1), '#e8f3ff', strong * Math.min(1, (SKY - y) / 260 + 0.05) * (k < 1 ? 1 - (0.6 * j) / steps : 1), i]); if (k === 1 && (j === Math.round(steps * 0.35) || j === Math.round(steps * 0.6))) walk(e, y, y - 110 - 60 * rnd(seed + j), 0.3, 0.34, 0.9, seed * 7 + j); q = e; } }; walk([x + 60 * (rnd(i + 20) - 0.5), SKY, z], SKY, FLOOR, 1, 1.1, 1.9, i * 100 + 11); });
  const bolts = lineMesh(L, { haze: 0.12, far: [2600, 3600], uniforms: own, head: 'uniform float uWhich, uBolt;', paint: 'c *= step(abs(vTag - uWhich), .5) * uBolt;' }); bolts.name = 'bolts'; bolts.frustumCulled = false; group.add(bolts);

  // the sea of cloud, a hundred and twenty metres down, and the bank of it all round. Only a flash shows how deep it is
  const CLOUD = `${COMMON} varying vec3 vP; uniform vec2 uFoot; uniform float uFlash, uTide; float heap(vec2 p){ return .5 * vn(p) + .3 * vn(p * 2.3 + 7.) + .2 * vn(p * 5.1 + 3.); }`, cloud = (frag) => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { ...U, ...own }, vertexShader: 'varying vec3 vP; void main(){ vec4 w = modelMatrix * vec4(position, 1.); vP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }', fragmentShader: `${CLOUD} void main(){ ${frag} }` });
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(2600, 2200).rotateX(-Math.PI / 2).translate(o.x, FLOOR, o.z), cloud(`vec2 q = vP.xz * .0055 + vec2(uTide * .006, 0.); float h = heap(q), lee = h - heap(q + normalize(uFoot - vP.xz + .01) * .16), d = length(vP.xz - uFoot), e = length((vP.xz - vec2(${o.x.toFixed(1)}, ${o.z.toFixed(1)})) / vec2(1300., 1100.)); gl_FragColor = vec4((vec3(.020, .034, .046) * sq(h) * 1.4 + vec3(.62, .80, 1.) * uFlash * exp(-d / 330.) * clamp(.35 * h + 2.4 * lee, 0., 1.)) * smoothstep(1., .55, e), 1.);`)); sea.name = 'sea'; sea.renderOrder = -1; group.add(sea);
  const bank = new THREE.Mesh(new THREE.CylinderGeometry(1150, 1150, 520, 48, 1, true).translate(o.x, 200, o.z), cloud(`vec2 v = vP.xz - vec2(${o.x.toFixed(1)}, ${o.z.toFixed(1)}); float a = atan(v.x, v.y), y = (vP.y + 60.) / 520., h = heap(vec2(a * 5.5 + uTide * .002, y * 2.4)), edge = smoothstep(.95, .2, y + .55 * (1. - h)), in_ = smoothstep(660., 520., length(cameraPosition.xz - vec2(${o.x.toFixed(1)}, ${o.z.toFixed(1)}))), d = length(vP.xz - uFoot); gl_FragColor = vec4((vec3(.012, .021, .029) * h * h + vec3(.55, .74, 1.) * uFlash * .55 * h * h * exp(-d / 700.)) * edge * smoothstep(0., .06, y) * in_, 1.);`)); bank.name = 'bank'; bank.renderOrder = -2; group.add(bank);

  // the lines, and with them the white line of a landing: it runs away over the deck to both sides, and the rails flare as it passes
  const y0 = M.GAP ? sample(M.main, M.GAP.to + 40, {}).y : 62, H = [-1, 1].map((k) => [[o.x + r[0] * -8.4, y0 + 0.05, o.z + r[1] * -8.4], [o.x + r[0] * 8.4, y0 + 0.05, o.z + r[1] * 8.4], 0.22, '#f4faff', 1.8, 10 + k]);
  const lines = lineMesh([...part.lines.map((l) => (l[2] > 0.115 && l[2] < 0.125 ? [l[0], l[1], 0.07, l[3], l[4] * 0.45, 0] : [...l, 0])) /* the strokes that draw the ramp together lead to its edge and do not outshine it */, ...H], { haze: 0.45, far: [1500, 2000], uniforms: own, head: 'uniform vec4 uHit; uniform vec2 uWay;', warp: `if (aW.w > 5.) p.xz += uWay * (uHit.x + (aW.w - 10.) * (uHit.w * 190.));`, paint: 'float gone = exp(-uHit.w * 2.6); if (vTag > 5.) c *= gone * step(uHit.w, 3.); else c *= 1. + 1.6 * gone * smoothstep(26., 0., abs(abs(dot(vP.xz - uHit.yz, uWay)) - uHit.w * 190.));' }); lines.frustumCulled = false; group.add(lines);
  // the hull: eight hundred and sixty metres beyond the end of the bridge, where the road has turned away from it. It starts anew when nobody can see it, and goes its way at thirty-four metres a second
  const ship = hull({ long: 760, warm: '#2a0803', far: [1900, 2250], low, uniforms: { uFlash: own.uFlash } }), W = P(at.land.s1 + 860, 0), drift = 34; ship.group.rotation.y = -Math.atan2(r[1] - f[1] * 0.42, r[0] - f[0] * 0.42); let way = 0; const steer = () => ship.group.position.set(W[0] + r[0] * (way - 150), 225, W[1] + r[1] * (way - 150)); steer(); group.add(ship.group);
  let clock = 9, wait = 0, next = 0, shown = false, lit = false, quiet = calm; const strike = (i) => { if (quiet) return; own.uWhich.value = i; own.uFoot.value.set(...feet[i]); clock = 0; wait = 0; };
  return {
    group, bolt(i) { strike(((i % BOLTS) + BOLTS) % BOLTS); }, land(s) { const q = P(s, 0); own.uHit.value.set(s - mid, q[0], q[1], 0); },
    update(dt, S, less = false) { quiet = calm || !!less; /* less: the switch in the game itself, at any time */ own.uTide.value = (own.uTide.value + dt) % 3600; own.uHit.value.w = Math.min(9, own.uHit.value.w + dt); clock += dt; wait += dt; bolts.visible = !quiet; if (quiet) { own.uBolt.value = 0; own.uFlash.value = 0.12; } else { own.uBolt.value = clock < 0.05 ? 1 : clock < 0.075 ? 0.25 : clock < 0.13 ? 0.85 : 0; own.uFlash.value = clock < 0.13 ? 0.75 : 0.75 * Math.exp(-(clock - 0.13) * 5); }
      const s = S ? S.d % M.LAP_LENGTH : 0; /* S.d counts on in the second lap */ if (S) { if (s < at.bridge.s0 - 480 || s > at.f1.s0) way = 0; else way += dt * drift * (quiet ? 0.4 : 1); steer(); ship.show(1 - THREE.MathUtils.smoothstep(s, at.land.s1 - 130, at.land.s1 + 20)); /* the fire has the stage to itself */ }
      if (S && !quiet) { const f = flown(S); if (f < 0) lit = false; else if (f > BESIDE.bolt && !lit) { lit = true; strike(BESIDE.which); } }
      if (!S || quiet) return; const d = s - (at.bridge.s0 - 60); if (d < 0 || s > at.land.s1) { shown = false; return; } if (!shown && hole - 50 - s < 420 && hole > s && wait > 3) { shown = true; strike(7); } else if (wait > 3.4 + 2.2 * rnd(next + 50) && (shown || hole - 50 - s > 420 + 3.2 * 110)) strike(next++ % 7); },
    dispose() { free(group); },
  };
}
