// THE START LIGHTS of the field: five thin rings of light standing over the axis, one behind the other, instead of lamps on a gantry. One comes on with the first beat, two with the second, two with the third. At the start all of them flare,
// and each goes out as you ride through it.   const c = count({ M });  c.group · c.update(S, calm) · c.dispose()
import * as THREE from 'three';
import { lineMesh, free } from './stuff.js';
import { sample } from '../../track/circuit.js';

/** at = metres past the line, r = radius, y = height of the middle, beat = what is left on the clock when it comes on, on, off = seconds, flare = how much brighter at the start and for how long */
export const RINGS = { at: [18, 42, 66, 90, 114], r: 8.2, y: 4.6, beat: [3, 2, 1.88, 1, 0.88], on: 0.12, off: 0.3, flare: [1.6, 0.5], colour: [0.75, 0.93, 1], wide: 0.09 };
const clamp = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
/** how bright ring i is: count = seconds to the start (below zero: since), past = seconds since you went through it, below zero: not yet */
export function bright(i, count, past = -1) { const up = clamp((RINGS.beat[i] - count) / RINGS.on); if (past >= 0) return clamp(1 - past / RINGS.off) * 1.4; return up * (count > 0 ? 1 : 1 + (RINGS.flare[0] - 1) * clamp(1 + count / RINGS.flare[1])); }
export function count({ M }) {
  const lines = [], o = {}, n = 56; RINGS.at.forEach((s, i) => { sample(M.main, s, o); const c = Math.cos(o.h), d = Math.sin(o.h), p = (k) => { const a = (k / n) * 2 * Math.PI, x = Math.cos(a) * RINGS.r; return [o.x + c * x, o.y + RINGS.y + Math.sin(a) * RINGS.r, o.z + d * x]; }; for (let k = 0; k < n; k++) { const a = p(k), b = p(k + 1); if (Math.max(a[1], b[1]) > o.y) lines.push([a, b, RINGS.wide, RINGS.colour, 1.5, i]); } });
  const on = { value: [0, 0, 0, 0, 0] }, mesh = lineMesh(lines, { haze: 0.4, uniforms: { uRing: on }, head: 'uniform float uRing[5];', paint: 'int i = int(vTag + .5); c *= i == 0 ? uRing[0] : i == 1 ? uRing[1] : i == 2 ? uRing[2] : i == 3 ? uRing[3] : uRing[4];' }), group = new THREE.Group(), gone = [-1, -1, -1, -1, -1]; group.name = 'count'; group.add(mesh);
  return { group, update(S, calm) {
    const here = !!S.light && !S.done && S.d < 160; group.visible = here; if (!here) return; const left = S.count > 0 ? S.count : -S.raceT;
    for (let i = 0; i < 5; i++) { if (S.d < RINGS.at[i]) gone[i] = -1; else if (gone[i] < 0) gone[i] = S.time; on.value[i] = bright(i, calm && left < 0 ? Math.min(left, -9) : left, gone[i] < 0 ? -1 : S.time - gone[i]); }
  }, dispose() { free(group); } };
}
