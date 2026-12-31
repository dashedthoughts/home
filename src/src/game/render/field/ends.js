// Won and lost in the race of light through Tokyo (rules: light-race.js, after; how a part is made: render/light-view.js). The other world has its tower for this (field/index.js).
// One door across the street, DOOR.on metres past the place where whoever has lost comes to rest. From far it is a dark mass with one white hair down the middle. It opens for the first one home, whoever that is, and behind it the city is lit.
// Won: you ride through it, and from there the light runs on into the whole city (render/dress.js, which asks doorOf for the place). Lost: its halves come together, rest while you see the lit street between them, and are shut SHUT seconds before you stand.
import * as THREE from 'three';
import { main, sample, wrap, mapId } from '../../track/circuit.js';
import { COMMON, U } from '../lib.js';
import { REST } from '../../light.js';

/** on = metres beyond the place of rest · wide, high, deep = one half · open = half the way through when it is open, rest = where the halves wait · from = metres before the flag it is first seen · opens = seconds · lit = how far the city behind it is lit, metres */
export const DOOR = { on: 30, wide: 30, high: 46, deep: 2.4, open: 12, rest: 4.5, from: 700, opens: 1.6, lit: 170, line: 0.06, thin: 0.0011 };
/** lost, in seconds before you stand: the halves start, have come to where they rest, start again, are shut */
export const SHUT = [2.9, 2.1, 1.2, 0.3];
export const doorAt = (S) => S.end + REST.at + DOOR.on;
const ease = (u) => (u <= 0 ? 0 : u >= 1 ? 1 : u * u * (3 - 2 * u));
/** half the way through, metres, for whoever has lost and stands in u seconds. Slow into its rest, then slow and fast */
export const shutting = (u) => { const [a, b, c, d] = SHUT; return u >= a ? DOOR.open : u > b ? DOOR.open + (DOOR.rest - DOOR.open) * ease((a - u) / (a - b)) : u > c ? DOOR.rest : u > d ? DOOR.rest * (1 - ((c - u) / (c - d)) ** 2) : 0; };
/** seconds until you stand, for whoever has lost: a straight brake of about REST.stop */
export const until = (S) => { const left = S.end + REST.at - S.d, V = Math.abs(S.B.V), slow = (V * V) / (2 * REST.stop); return left > slow ? (left - slow) / Math.max(1, V) + V / REST.stop : (2 * Math.max(0, left)) / Math.max(1, V); };

/** the same for the door: whoever only rolls any more has as good as come to rest, a few centimetres short or not */
export const soon = (S) => (S.done && Math.abs(S.B.V) < 3 ? 0 : until(S));
const leaf = () => new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { ...U, uTint: { value: new THREE.Color('#ffffff') } },
  vertexShader: 'varying vec2 vL; varying vec3 vWp; varying float vIn; void main(){ vL = position.xy; vIn = abs(normal.x); vec4 w = modelMatrix * vec4(position, 1.); vWp = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }', // vL.x = metres from the edge where the halves meet
  fragmentShader: `${COMMON} uniform vec3 uTint; varying vec2 vL; varying vec3 vWp; varying float vIn;
    void main(){ float far = distance(vWp, cameraPosition), h = max(${DOOR.line.toFixed(3)}, far * ${DOOR.thin.toFixed(5)}), x = abs(vL.x) + vIn * .02, w = fwidth(vL.x) + .001, core = smoothstep(h + w, h - w, x) * (${DOOR.line.toFixed(3)} / h * .6 + .4), e = max(0., 1. - x / 5.), y = fwidth(vL.y) + .001, s = abs(mod(vL.y, 15.) - 7.5), seam = smoothstep(.05 + y, .05, s) * .05 / (.05 + y);
      vec3 c = vec3(.0016, .0028, .0036) + uTint * (.05 * e * e * e + .012 * seam) + mix(uTint, vec3(1.), .8) * core * 1.7; // dark glass, white in the edge
      float k = uFogD * far; gl_FragColor = vec4(mix(c, c * exp(-k * k * .5 - k * .2), .7), 1.); }` });

export function createEnds(ctx) {
  let g = null, mat = null, halves = null, half = 0, first = -1; const at = {}, half1 = (side) => { const q = new THREE.BoxGeometry(DOOR.wide, DOOR.high, DOOR.deep); q.translate(side * DOOR.wide / 2, DOOR.high / 2 - 1, 0); const m = new THREE.Mesh(q, mat); m.name = 'door'; return m; };
  const make = () => { mat = leaf(); halves = [half1(-1), half1(1)]; g = new THREE.Group(); g.add(...halves); g.visible = false; ctx.scene.add(g); };
  return {
    enter() { first = -1; half = 0; if (g) g.visible = false; },
    step(S, dt, see) {
      if (mapId !== 'tokyo' || !S.end || S.d < S.end - DOOR.from) { if (g) g.visible = false; return; } if (!g) make();
      if (!g.visible) { sample(main, wrap(doorAt(S)), at); g.position.set(at.x, at.y, at.z); g.rotation.y = -at.h; g.visible = true; }
      let lead = S.d, who = S.light.me; S.rivals.forEach((r, i) => { if (r.d > lead) { lead = r.d; who = S.light.others[i] || who; } }); if (first < 0 && lead >= S.end) { first = 0; mat.uniforms.uTint.value.set(who.line); } else if (first >= 0) first += dt; // it wears the colour of the one it opens for
      let to = first < 0 ? 0 : DOOR.open * (see.full ? ease(first / DOOR.opens) : 1); if (S.done && !S.light.won) { const u = soon(S); to = Math.min(to, see.full ? shutting(u) : u > SHUT[3] ? DOOR.rest : 0); if (first > DOOR.opens) to = Math.min(to, half); } // once it closes it never opens again
      half = to; halves[0].position.x = -half; halves[1].position.x = half;
    },
    leave() { if (g) g.visible = false; },
    dispose() { if (!g) return; g.removeFromParent(); for (const m of halves) m.geometry.dispose(); mat.dispose(); },
  };
}
