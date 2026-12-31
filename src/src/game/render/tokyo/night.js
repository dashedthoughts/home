// THE DARK CITY HAS ITS PLACES (the race of light in Tokyo; render/light-view.js says how a part is made). Where the lamps are out and nothing else is left to see, one thing of light stands, and never two of them at once:
//   posts    the elevated road between the towers: tall posts with a bent head on both sides, in pairs
//   wire     down the ramp to the wide avenue: one line over the middle of the road, as far as the great crossing
//   beat     the yard under the ring: low posts close together, they tick past
//   strokes  the bay: 24 short upright strokes stand in the road, one after the other on the line you ride. You take them, and each goes out
//   edges    a gantry over the road and a barrier in a bend: one thin line each (edges.js)
//   rings    the tunnel: a ring on every joint of it, faint, and one bright one that runs ahead of you in your own colour
// One draw for all that stands, one for the strokes. The lines are those of the other world (field/stuff.js).
import * as THREE from 'three';
import { main, sample, wrap, lineAt, mapId, TUNNELS } from '../../track/circuit.js';
import { lineMesh, free } from '../field/stuff.js';
import { EDGES } from './edges.js';

/** metres along the lap: from, to, every · out: beside the edge of the road, high, head: how far the bent end reaches over the road, wide: how thick, k: how bright */
export const NIGHT = {
  posts: { at: [[1960, 2480], [2700, 2860]], every: 40, out: 1.6, down: 2, high: 15, head: 3.4, wide: 0.13, k: 0.8 }, wire: { at: [4100, 4500], every: 8, high: 8.5, wide: 0.1, k: 0.95 }, beat: { at: [7270, 7780], every: 15, out: 1.1, high: 3.2, wide: 0.1, k: 0.75 },
  strokes: { at: 7862, n: 24, every: 33, foot: 0.12, high: 2.3, wide: 0.16, k: 1.3, near: 2.6, off: 0.45, flare: 1.8, sway: 3.4 }, rings: { every: 24, out: 0.35, foot: 0.9, high: 5, wide: 0.1, k: 1.7, rest: 0.035, ahead: 80, reach: 15, still: 0.28 }, edge: { wide: 0.05, k: 0.6 }, hue: [0.75, 0.93, 1],
};
/** how bright a stroke is, t = seconds since he took it, below zero: not yet */
export const spent = (t) => (t < 0 ? 1 : t >= NIGHT.strokes.off ? 0 : (1 + (NIGHT.strokes.flare - 1) * Math.min(1, t / 0.06)) * (1 - t / NIGHT.strokes.off));
/** where the strokes stand: metres along the lap, metres right of the middle. They sway a little round the line, so that you see the next ones past your own shoulder and lean from one to the other (sway, metres) */
export const strokes = () => Array.from({ length: NIGHT.strokes.n }, (_, i) => { const s = NIGHT.strokes.at + i * NIGHT.strokes.every; return { s, x: lineAt(s) + NIGHT.strokes.sway * Math.sin((i * Math.PI) / 4) }; });

export function createNight({ scene }) {
  let group = null, edges = 0, stands = null, bay = null, S24 = [], gone = []; const o = {}, uAt = { value: 0 }, uRing = { value: new THREE.Vector2(0, 0) }, uMine = { value: new THREE.Color() };
  const p = (s, x, y) => { sample(main, wrap(s), o); return [o.x + Math.cos(o.h) * x, o.y - Math.sin(o.cam || 0) * x + y, o.z + Math.sin(o.h) * x]; }, side = (s, d) => { sample(main, wrap(s), o); return d < 0 ? -o.wl : o.wr; };
  function build() {
    const N = NIGHT, L = []; for (const [a, b] of N.posts.at) for (let s = a; s <= b; s += N.posts.every) for (const d of [-1, 1]) { const x = side(s, d) + d * N.posts.out, top = p(s, x, N.posts.high); L.push([p(s, x, -N.posts.down), top, N.posts.wide, N.hue, N.posts.k], [top, p(s, x - d * N.posts.head, N.posts.high + 0.9), N.posts.wide, N.hue, N.posts.k]); }
    for (let s = N.wire.at[0]; s < N.wire.at[1]; s += N.wire.every) L.push([p(s, 0, N.wire.high), p(s + N.wire.every, 0, N.wire.high), N.wire.wide, N.hue, N.wire.k]);
    for (let s = N.beat.at[0]; s <= N.beat.at[1]; s += N.beat.every) for (const d of [-1, 1]) { const x = side(s, d) + d * N.beat.out; L.push([p(s, x, 0), p(s, x, N.beat.high), N.beat.wide, N.hue, N.beat.k]); }
    for (const [a, b] of TUNNELS) for (let s = a + 6; s < b - 4; s += N.rings.every) { const R = N.rings, l = side(s, -1) - R.out, r = side(s, 1) + R.out, q = [p(s, l, R.foot), p(s, l, R.high - 0.9), p(s, l + 0.9, R.high), p(s, r - 0.9, R.high), p(s, r, R.high - 0.9), p(s, r, R.foot)]; for (let i = 0; i < 5; i++) L.push([q[i], q[i + 1], R.wide, [1, 1, 1], R.k, s]); } // tag = where it stands: only rings have one
    for (const [a, b] of EDGES.values()) L.push([a, b, N.edge.wide, N.hue, N.edge.k]); edges = EDGES.size;
    stands = lineMesh(L, { haze: 0.5, far: [520, 640], uniforms: { uAt, uRing, uMine }, head: 'uniform float uAt; uniform vec2 uRing; uniform vec3 uMine;', paint: `if (vTag > 1.) { float g = (vTag - uAt) / ${N.rings.reach.toFixed(1)}; c *= uMine * (uRing.x + uRing.y * exp(-g * g)); }` });
    S24 = strokes(); bay = lineMesh(S24.map(({ s, x }) => [p(s, x, N.strokes.foot), p(s, x, N.strokes.high), N.strokes.wide, N.hue, N.strokes.k]), { haze: 0.5, far: [520, 640], uniforms: { uAt, uRing, uMine }, head: 'uniform float uAt; uniform vec2 uRing; uniform vec3 uMine;', paint: `if (vTag > 1.) { float g = (vTag - uAt) / ${N.rings.reach.toFixed(1)}; c *= uMine * (uRing.x + uRing.y * exp(-g * g)); }` }); // the same words, so it is the same shader
    group = new THREE.Group(); group.name = 'night'; group.add(stands, bay); scene.add(group);
  }
  const shine = (i, k) => { const c = bay.geometry.attributes.color, a = NIGHT.hue; for (let j = 0; j < 4; j++) c.setXYZ(i * 4 + j, a[0] * NIGHT.strokes.k * k, a[1] * NIGHT.strokes.k * k, a[2] * NIGHT.strokes.k * k); c.needsUpdate = true; };
  return {
    enter(S) { if (mapId !== 'tokyo') { if (group) group.visible = false; return; } if (group && edges !== EDGES.size) { group.removeFromParent(); free(group); group = null; } if (!group) build(); group.visible = true; gone = S24.map((_, i) => { shine(i, 1); return -1; }); uMine.value.set(S.light.me.line); stands.material.uniforms.uPower.value = bay.material.uniforms.uPower.value = 1; },
    step(S, dt, see) {
      if (!group?.visible) return; const s = wrap(S.d), R = NIGHT.rings; stands.material.uniforms.uPower.value = bay.material.uniforms.uPower.value = S.done ? Math.max(0, 1 - (S.doneT || 0) / 0.8) : 1; // when it is won the city has its own light again
      uAt.value = s + R.ahead; uRing.value.set(see.full ? R.rest : R.still, see.full ? 2.6 : 0);
      for (let i = 0; i < gone.length; i++) { if (gone[i] < 0) { const by = s - S24[i].s; if (by < 0 || by > 12 || Math.abs(S.x - S24[i].x) > NIGHT.strokes.near) continue; gone[i] = 0; } else if (gone[i] >= NIGHT.strokes.off) continue; gone[i] += dt; shine(i, spent(gone[i])); }
    },
    leave() { if (group) group.visible = false; },
    dispose() { if (!group) return; group.removeFromParent(); free(group); group = null; },
  };
}
