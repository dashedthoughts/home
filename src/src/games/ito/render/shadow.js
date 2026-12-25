// The shadow of the whole city, drawn once for each hour from where the light stands. Nothing in it moves, so it costs one texture read.
import * as THREE from 'three';
import { shared } from './materials.js';
import { HALF } from '../sim/city.js';

export function createShadow(renderer, size = 2048) {
  const rt = new THREE.WebGLRenderTarget(size, size, { depthBuffer: true }), d = new THREE.DepthTexture(size, size);
  d.type = THREE.UnsignedIntType; d.compareFunction = THREE.LessEqualCompare; d.minFilter = d.magFilter = THREE.LinearFilter; rt.depthTexture = d; rt.texture.generateMipmaps = false; rt.texture.minFilter = THREE.NearestFilter;
  const mat = new THREE.ShaderMaterial({ side: THREE.DoubleSide, vertexShader: 'void main() { gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: 'void main() { gl_FragColor = vec4(1.0); }', colorWrite: false });
  const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 2000), scene = new THREE.Scene(), bias = new THREE.Matrix4().set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1), last = new THREE.Vector3(), v = new THREE.Vector3(), c = new THREE.Vector3();
  scene.overrideMaterial = mat; scene.matrixWorldAutoUpdate = false;
  shared.uShT.value = d;
  return {
    job: [scene, cam, rt],
    add(mesh) { const m = new THREE.Mesh(mesh.geometry, mat); m.frustumCulled = false; m.matrixAutoUpdate = false; scene.add(m); },
    // draw it again only when the light has really moved
    draw(force = false) {
      const s = shared.uSun.value; if (!force && s.dot(last) > 0.9999) return; last.copy(s);
      c.set(0, 60, 0); cam.position.copy(c).addScaledVector(s, 900); cam.up.set(0, 1, 0); cam.lookAt(c); cam.updateMatrixWorld();
      let l = 1e9, r = -1e9, b = 1e9, t = -1e9, n = 1e9, f = -1e9; for (let k = 0; k < 8; k++) { v.set(k & 1 ? HALF : -HALF, k & 2 ? 235 : 0, k & 4 ? HALF : -HALF).applyMatrix4(cam.matrixWorldInverse); l = Math.min(l, v.x); r = Math.max(r, v.x); b = Math.min(b, v.y); t = Math.max(t, v.y); n = Math.min(n, -v.z); f = Math.max(f, -v.z); }
      Object.assign(cam, { left: l, right: r, bottom: b, top: t, near: Math.max(1, n - 5), far: f + 5 }); cam.updateProjectionMatrix();
      const was = renderer.getRenderTarget(); renderer.setRenderTarget(rt); renderer.clear(); renderer.render(scene, cam); renderer.setRenderTarget(was);
      shared.uShM.value.copy(bias).multiply(cam.projectionMatrix).multiply(cam.matrixWorldInverse); shared.uShOn.value = 1;
    },
    dispose() { rt.dispose(); d.dispose(); mat.dispose(); shared.uShOn.value = 0; if (shared.uShT.value === d) shared.uShT.value = null; },
  };
}
