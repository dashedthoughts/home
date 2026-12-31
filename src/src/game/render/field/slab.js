// The slab outside each right angle of the race of light (rules: snap.js; how a part is made: render/light-view.js). It stands dead ahead of you beyond the corner, as wide as the road. Dark with a white rim: too fast. White all over: tap.
// Plain, but of the final kind: one draw for each, one number says how white it is. The surface is still to be made.
import * as THREE from 'three';
import { corners } from '../../snap.js';
import { SLAB } from './plan.js';
import { main, sample, wrap, SNAPS } from '../../track/circuit.js';

export function createSlabs({ scene, place }) {
  let of = null, all = [];
  const look = () => new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { uOn: { value: 0 }, uSize: { value: new THREE.Vector2(1, 1) } }, vertexShader: 'varying vec2 vP; uniform vec2 uSize; void main(){ vP = uv * uSize; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `uniform float uOn; uniform vec2 uSize; varying vec2 vP; void main(){ vec2 q = min(vP, uSize - vP); float d = min(q.x, q.y), w = fwidth(d), e = smoothstep(max(${SLAB.rim.toFixed(2)}, w * 1.6) + w, max(${SLAB.rim.toFixed(2)}, w * 1.6), d); gl_FragColor = vec4(vec3(mix(${SLAB.dark.toFixed(3)}, ${SLAB.white.toFixed(2)}, max(e, uOn))), 1.); }` });
  const own = (c) => (place?.().city?.places?.old ? SNAPS.findIndex((q) => Math.abs(q.s - c.s) < 1) : -1); // the old plain has slabs of its own (old.js): they are told, and none is put before them
  const clear = () => { for (const q of all) { if (!q.m) continue; scene.remove(q.m); q.m.geometry.dispose(); q.mat.dispose(); } all = []; of = null; };
  const build = () => { clear(); of = main; all = corners().map((c) => { const far = own(c); if (far >= 0) return { c, m: null, on: { value: 0 }, far, was: -1 }; const o = sample(main, wrap(c.s), {}), wide = 2 * (c.w + 1), m = new THREE.Mesh(new THREE.PlaneGeometry(wide, SLAB.high), look()), t = c.w + 1 + SLAB.behind; m.material.uniforms.uSize.value.set(wide, SLAB.high); m.position.set(c.P[0] + c.fa[0] * t, o.y + SLAB.high / 2, c.P[1] + c.fa[1] * t); m.rotation.y = -c.ha; m.name = `slab ${c.id}`; scene.add(m); return { c, m, mat: m.material, on: m.material.uniforms.uOn }; }); }; // its own number at hand: until its shader is there it wears another one (warm.js)
  return {
    enter() { if (of !== main) build(); for (const q of all) { if (q.m) q.m.visible = true; q.on.value = 0; q.was = -1; } },
    step(S, dt) { const K = S.light.slab, T = S.light.turn; for (const q of all) { const { c, on: u } = q; const to = (K?.n === c.n && K.white) || (T?.n === c.n && T.how !== 'caught') ? 1 : 0; u.value += Math.max(-dt / SLAB.on, Math.min(dt / SLAB.on, to - u.value)); if (!q.m && u.value !== q.was) place().city.call('old', 'slab', q.far, (q.was = u.value)); } },
    leave() { for (const q of all) if (q.m) q.m.visible = false; }, // kept: thrown away, their shader would be made anew at every START
    dispose: clear,
  };
}
