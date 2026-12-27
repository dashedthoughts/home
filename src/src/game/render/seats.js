// What the world has to know of the seat when nobody sits in it. The cabins themselves (cockpit.js and cabins/) are a fifth of the game's code, and the
// home page and CHILL never look out of a car: they are fetched by whoever drives, while the city is being laid.
import * as THREE from 'three';
import { SCREEN, EYE_U } from './screen.js';
import { FullScreenQuad, Pass } from 'three/examples/jsm/postprocessing/Pass.js';

let here = null, asked = null, since = -1e9;
/** fetch the cabins. A promise that is always kept. One that did not come is asked for again, but not in every picture */
export function seats() {
  if (here || (asked && performance.now() - since < 5000)) return asked; since = performance.now();
  return (asked = import('./cockpit.js').then((m) => { here = m; }, () => {}));
}
/** the seat for this picture, or null while its file is on the way */
export const cockpitOf = (renderer) => (here ? here.createCockpit(renderer) : null);

const NEON = ['#ff2f7a', '#28d7ff', '#ff8a2a', '#b45cff', '#ff4a3a', '#35ffc0'].map((h) => new THREE.Color(h));
const hash = (n) => { const s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s); };
/** the colour of the signs beside the road at s: a slow run of tubes, one after another. o = which side */
export function neonAt(s, o, u) { const f = s / 17 + o, i = Math.floor(f), t = f - i, n = t * t * (3 - 2 * t), A = hash(i + o), C = hash(i + 1 + o); u.copy(NEON[Math.floor(hash(i * 1.7 + o) * 5.99)]).multiplyScalar(Math.max(0, A * 1.5 - 0.5) * (1 - n)); tmp.copy(NEON[Math.floor(hash((i + 1) * 1.7 + o) * 5.99)]).multiplyScalar(Math.max(0, C * 1.5 - 0.5) * n); return u.add(tmp).multiplyScalar(0.42); }
const tmp = new THREE.Color();

/** the step in the picture chain that lays the cabin over the world */
export class CockpitPass extends Pass {
  constructor(get) { super(); this.get = get; this.enabled = false; this.needsSwap = true; this.q = new FullScreenQuad(new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { ...EYE_U, t: { value: null } }, vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader: `#define WORLD t
    uniform sampler2D t; varying vec2 vUv;
    ${SCREEN}
    void main(){ gl_FragColor = vec4(screen(vUv, texture2D(t, vUv).rgb), 1.); }` })); } // the world behind the cabin, with everything that is laid over it (screen.js): the cabin itself stays clean
  render(r, write, read) { const was = r.autoClear; r.autoClear = false; r.setRenderTarget(write); r.clear(); this.q.material.uniforms.t.value = read.texture; this.q.render(r); this.get()?.draw(write, read); r.autoClear = was; }
  dispose() { this.q.material.dispose(); this.q.dispose(); }
}
