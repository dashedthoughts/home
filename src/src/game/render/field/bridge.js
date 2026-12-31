// The long bridge: two thin lines into black, the plain far below, a hundred metres that are not there, and now and then one bolt that shows them.
//   const b = bridge({ part, M, low, calm });  b.group · b.bolt(i) strikes at once (0..7; 7 stands behind the hole) · b.land(s) the white line that runs through the deck to both sides from where a wheel came down
//   b.update(dt, S)  strikes by itself while S.d is on the bridge, never twice in three seconds, and always once when the hole is 420 m away · calm: no bolts, a steady pale light instead · b.dispose()
// Reads: stuff.js, vast.js.
import * as THREE from 'three';
import { COMMON, U } from '../lib.js';
import { bodies, solidStuff, lineMesh, rnd, free } from './stuff.js';
import { sample } from '../../track/build.js';
import { AIR, PLAIN } from './vast.js';
import { BESIDE, flown } from './passby.js';

const FLOOR = PLAIN, SKY = 760, BOLTS = 8;

export function bridge({ part, M, low = false, calm = false }) {
  const at = M.at, o = sample(M.main, (at.bridge.s0 + at.land.s1) / 2, {}), f = [Math.sin(o.h), -Math.cos(o.h)], r = [Math.cos(o.h), Math.sin(o.h)], mid = (at.bridge.s0 + at.land.s1) / 2, P = (s, x) => [o.x + f[0] * (s - mid) + r[0] * x, o.z + f[1] * (s - mid) + r[1] * x], hole = (M.GAP.from + M.GAP.to) / 2; // the bridge is one straight line
  const own = { uWhich: { value: -1 }, uBolt: { value: 0 }, uFlash: AIR.uFlash, uFoot: AIR.uFoot /* the plain far below shows it: vast.js */, uTide: { value: 0 }, uHit: { value: new THREE.Vector4(0, 0, 0, 9) }, uWay: { value: new THREE.Vector2(...f) } }, group = new THREE.Group(); group.name = 'bridge';
  const dark = new THREE.Mesh(bodies(part).geometry(), solidStuff({ lit: '#8fb4d0', haze: 0.8, mist: [0, 1, 300], uniforms: own })); dark.name = 'dark'; group.add(dark);

  // the bolts: one jagged line from the sky into the cloud, forking twice
  const feet = Array.from({ length: BOLTS }, (_, i) => (i === 7 ? P(hole + 330, 74) : P(at.bridge.s0 + 260 + 170 * i, (i % 2 ? 1 : -1) * (230 + 330 * rnd(i + 3))))), L = [];
  feet.forEach(([x, z], i) => { const n = low ? 26 : 74, walk = (p, from, to, k, wide, strong, seed) => { let q = p; const steps = Math.max(3, Math.round(n * k)); for (let j = 1; j <= steps; j++) { const y = from + ((to - from) * j) / steps, w = low ? 9 : 5.5, side = Math.sin(j * 0.37 + seed) * 3.4 + Math.sin(j * 0.13 + seed * 2) * 4.2, e = [q[0] + (rnd(seed + j * 3) - 0.5) * 2 * w + (k < 1 ? (seed % 2 ? 5 : -5) : side * 0.6), y, q[2] + (rnd(seed + j * 5 + 1) - 0.5) * 2 * w]; L.push([q, e, wide * (k < 1 ? 1 - (0.7 * j) / steps : 1), '#e8f3ff', strong * Math.min(1, (SKY - y) / 260 + 0.05) * (k < 1 ? 1 - (0.6 * j) / steps : 1), i]); if (k === 1 && (j === Math.round(steps * 0.35) || j === Math.round(steps * 0.6))) walk(e, y, y - 110 - 60 * rnd(seed + j), 0.3, 0.34, 0.9, seed * 7 + j); q = e; } }; walk([x + 60 * (rnd(i + 20) - 0.5), SKY, z], SKY, FLOOR, 1, 1.1, 1.9, i * 100 + 11); });
  const bolts = lineMesh(L, { haze: 0.12, far: [2600, 3600], uniforms: own, head: 'uniform float uWhich, uBolt;', paint: 'c *= step(abs(vTag - uWhich), .5) * uBolt;' }); bolts.name = 'bolts'; bolts.frustumCulled = false; group.add(bolts);


  // the lines, and with them the white line of a landing: it runs away over the deck to both sides, and the rails flare as it passes
  const y0 = M.GAP ? sample(M.main, M.GAP.to + 40, {}).y : 62, H = [-1, 1].map((k) => [[o.x + r[0] * -8.4, y0 + 0.05, o.z + r[1] * -8.4], [o.x + r[0] * 8.4, y0 + 0.05, o.z + r[1] * 8.4], 0.22, '#f4faff', 1.8, 10 + k]);
  const lines = lineMesh([...part.lines.map((l) => (l[2] > 0.115 && l[2] < 0.125 ? [l[0], l[1], 0.07, l[3], l[4] * 0.45, 0] : [...l, 0])) /* the strokes that draw the ramp together lead to its edge and do not outshine it */, ...H], { haze: 0.45, far: [1500, 2000], uniforms: own, head: 'uniform vec4 uHit; uniform vec2 uWay;', warp: `if (aW.w > 5.) p.xz += uWay * (uHit.x + (aW.w - 10.) * (uHit.w * 190.));`, paint: 'float gone = exp(-uHit.w * 2.6); if (vTag > 5.) c *= gone * step(uHit.w, 3.); else c *= 1. + 1.6 * gone * smoothstep(26., 0., abs(abs(dot(vP.xz - uHit.yz, uWay)) - uHit.w * 190.));' }); lines.frustumCulled = false; group.add(lines);
  own.uFlash.value = calm ? 0.12 : 0; own.uFoot.value.set(o.x, o.z); let clock = 9, wait = 0, next = 0, shown = false, lit = false, quiet = calm; const strike = (i) => { if (quiet) return; own.uWhich.value = i; own.uFoot.value.set(...feet[i]); clock = 0; wait = 0; };
  return {
    group, bolt(i) { strike(((i % BOLTS) + BOLTS) % BOLTS); }, land(s) { const q = P(s, 0); own.uHit.value.set(s - mid, q[0], q[1], 0); },
    update(dt, S, less = false) { quiet = calm || !!less; /* less: the switch in the game itself, at any time */ own.uTide.value = (own.uTide.value + dt) % 3600; own.uHit.value.w = Math.min(9, own.uHit.value.w + dt); clock += dt; wait += dt; bolts.visible = !quiet; if (quiet) { own.uBolt.value = 0; own.uFlash.value = 0.12; } else { own.uBolt.value = clock < 0.05 ? 1 : clock < 0.075 ? 0.25 : clock < 0.13 ? 0.85 : 0; own.uFlash.value = clock < 0.13 ? 0.75 : 0.75 * Math.exp(-(clock - 0.13) * 5); }
      const s = S ? S.d % M.LAP_LENGTH : 0; /* S.d counts on in the second lap */ 
      if (S && !quiet) { const f = flown(S); if (f < 0) lit = false; else if (f > BESIDE.bolt && !lit) { lit = true; strike(BESIDE.which); } }
      if (!S || quiet) return; const d = s - (at.bridge.s0 - 60); if (d < 0 || s > at.land.s1) { shown = false; return; } if (!shown && hole - 50 - s < 420 && hole > s && wait > 3) { shown = true; strike(7); } else if (wait > 3.4 + 2.2 * rnd(next + 50) && (shown || hole - 50 - s > 420 + 3.2 * 110)) strike(next++ % 7); },
    dispose() { free(group); },
  };
}
