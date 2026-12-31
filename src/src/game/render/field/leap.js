// The leap over the hole in the bridge, as far as the bridge does not show it by itself (rules: deeds.js): whoever is too slow to fly gets a deck, plate by plate, laid under his wheels, and it goes out behind him. The white line of the landing is the bridge's own (bridge.js, land).
import * as THREE from 'three';
import { GAP, main, sample, wrap } from '../../track/circuit.js';

const N = 20, WIDE = 7.2;
export function createDeck(ctx) {
  let mesh = null, lit = null, of = null; const o = {}, m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(0, 0, 0, 'YXZ'), p = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1);
  function build() {
    if (!GAP || of === main) return; drop(); of = main; const step = (GAP.to - GAP.from) / N, own = { aLit: new THREE.InstancedBufferAttribute((lit = new Float32Array(N)), 1).setUsage(THREE.DynamicDrawUsage) }, g = new THREE.PlaneGeometry(WIDE * 2, step - 0.5).rotateX(-Math.PI / 2); g.setAttribute('aLit', own.aLit);
    mesh = new THREE.InstancedMesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { uSize: { value: new THREE.Vector2(WIDE, step / 2 - 0.25) } }, vertexShader: 'attribute float aLit; varying vec2 vQ; varying float vL; void main(){ vQ = position.xz; vL = aLit; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.); }',
      fragmentShader: 'uniform vec2 uSize; varying vec2 vQ; varying float vL; void main(){ vec2 d = uSize - abs(vQ); float e = min(d.x, d.y), w = max(.06, fwidth(e)); float k = smoothstep(w * 2., w * .5, e) * 1.6 + .10 * exp(-e * 1.5); gl_FragColor = vec4(vec3(.75, .90, 1.) * k + vec3(.006, .009, .013), min(1., vL * 1.4) * .96) * vec4(vec3(vL * (1. + 2. * (1. - vL))), 1.); }' }), N);
    for (let i = 0; i < N; i++) { sample(main, GAP.from + (i + 0.5) * step, o); e.set(Math.atan(o.g || 0), -o.h, 0); mesh.setMatrixAt(i, m.compose(p.set(o.x, o.y + 0.01, o.z), q.setFromEuler(e), one)); } mesh.frustumCulled = false; mesh.visible = false; ctx.add(mesh, { mirror: false });
  }
  const drop = () => { if (mesh) { mesh.removeFromParent(); mesh.geometry.dispose(); mesh.material.dispose(); mesh = null; } of = null; };
  return {
    enter() { if (GAP) build(); else drop(); },
    step(S, dt) {
      if (!mesh) return; const T = S.light?.leap, s = wrap(S.d), step = (GAP.to - GAP.from) / N; let any = false, moves = false;
      for (let i = 0; i < N; i++) { const g = GAP.from + i * step - s, on = T?.slow && g < 16 && g > -step - 8 ? 1 : 0, was = lit[i]; lit[i] = was + Math.max(-dt * 2.5, Math.min(dt * 7, on - was)); moves ||= lit[i] !== was; any ||= lit[i] > 0; }
      mesh.visible = any; if (moves) mesh.geometry.attributes.aLit.needsUpdate = true;
    },
    leave() { if (mesh) { lit.fill(0); mesh.visible = false; } }, dispose: drop,
  };
}
