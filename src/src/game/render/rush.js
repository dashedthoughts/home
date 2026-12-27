// What rushes by: dust over the road, a leaf or a scrap of paper along the kerb, a thread of damp air. One draw, and nothing is made or thrown away: every grain has its own place in the
// WORLD, in a box that travels with the lens and wraps (as the rain does), so it really comes at you, passes and is gone, and it stands still when you stand still.
// A grain is as long as the way the lens goes while the shutter is open, never a line for its own sake: thin, short, only as bright as the lamp, the headlight or the sign it goes by.
// How many are seen, by speed: lens.js, drift. Nothing of it with less motion, in a photograph, or indoors.
import * as THREE from 'three';
import { U, COMMON, VERTEX } from './lib.js';

const BOX = [30, 46]; // metres across and along
export function createRush(n) {
  let seed = 11; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }, R = new Float32Array(n * 4); for (let i = 0; i < R.length; i++) R[i] = rnd();
  const geo = new THREE.InstancedBufferGeometry(), q = new THREE.PlaneGeometry(1, 1); geo.index = q.index; geo.setAttribute('position', q.attributes.position); geo.setAttribute('aR', new THREE.InstancedBufferAttribute(R, 4)); geo.instanceCount = 0;
  const own = { uAt: { value: new THREE.Vector3() }, uUp: { value: new THREE.Vector3(0, 1, 0) }, uGo: { value: new THREE.Vector3(0, 0, -1) }, uWay: { value: new THREE.Vector3() }, uSeen: { value: 0 }, uOpen: { value: 0.012 }, uPix: { value: 0.001 }, uLitter: { value: 0.1 }, uLeaf: { value: new THREE.Color() }, uLight: { value: new THREE.Color() }, uEdge: { value: new THREE.Vector4(0, 1, 6, 6) } };
  const mat = new THREE.ShaderMaterial({ uniforms: { ...U, ...own }, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendEquation: THREE.AddEquation, premultipliedAlpha: true,
    vertexShader: /* glsl */ `
      attribute vec4 aR; ${VERTEX}${COMMON}
      uniform vec3 uAt, uUp, uGo, uWay, uLeaf, uLight; uniform vec4 uEdge; uniform float uSeen, uOpen, uPix, uLitter; varying vec2 vQ; varying vec4 vC; varying float vK;
      void main(){ vQ = position.xy * 2.; vK = 0.; gl_Position = vec4(2., 2., 2., 1.);
        float k = fract(aR.w * 7.31), shown = smoothstep(0., .12, uSeen - fract(aR.w * 3.17) * .95); if (shown <= 0.) return;
        bool leaf = k < uLitter; vec2 B = vec2(${BOX[0].toFixed(1)}, ${BOX[1].toFixed(1)}); float m = max(B.x, B.y);
        vec2 c = cameraPosition.xz + uGo.xz * m * .36 - m * .5, air = vec2(sin(aR.w * 40.), cos(aR.w * 31.)) * (.25 + .5 * aR.z) * uTime, w = c + mod(aR.xy * m + air - c, m), e = (w - c) / m, at = w - uAt.xz;
        float across = dot(at, vec2(-uGo.z, uGo.x)), side = across < uEdge.x ? -1. : 1.;
        float h = leaf ? .04 + .5 * aR.z * aR.z : .03 + (aR.z < .9 ? .7 * aR.z * aR.z : 1. + 1.6 * fract(aR.z * 91.)); // most of it lies low, where the road goes by fastest
        if (leaf) { if ((across > -uEdge.y + 1.3 && across < uEdge.z - 1.3) || across < -uEdge.y - 1.2 || across > uEdge.z + 1.2) return; h += .12 * sin(uTime * 5. + aR.x * 60.); } // the wheels have swept the lanes: litter lies along the kerbs
        else if (aR.z >= .9 && across > -uEdge.y && across < uEdge.z) return; // nothing at the height of your eyes over the road itself
        vec3 p = vec3(w.x, uAt.y - (uUp.x * at.x + uUp.z * at.y) / uUp.y + h, w.y), v = p - cameraPosition; float D = length(v), V = length(uWay);
        float len = max(leaf ? .08 : .02, V * uOpen * (.75 + .5 * aR.x)); vec3 dir = V > .1 ? uWay / V : uGo; p += dir * len * position.y;
        float want = leaf ? .024 + .02 * aR.x : .0035 + .003 * aR.x, least = uPix * D * .9, wide = max(want, least); vec3 s = normalize(cross(dir, v) + 1e-5); p += s * position.x * 2. * wide;
        vec4 mv = viewMatrix * vec4(p, 1.);
        float a = shown * smoothstep(0., .1, e.x) * smoothstep(1., .9, e.x) * smoothstep(0., .1, e.y) * smoothstep(1., .9, e.y) * smoothstep(1.4, 3.4, D) * smoothstep(26., 12., D) * min(1., want / least + (leaf ? 0. : .25)); // none of it ever hits you in the eye
        if (a < .01 || mv.z > -.3) return;
        vec3 col = uAmb * 1.1 + uLight + max(vec3(0.), airAt(p)) * .55 + vec3(1., .95, .86) * headlight(p, normalize(-v)) * 1.5 + uSunC * .25;
        vK = leaf ? 1. : 0.; vC = vec4(col * (leaf ? uLeaf * (.6 + .7 * aR.y) : vec3(.75)), a * (leaf ? .85 : aR.z < .9 ? .3 : .2)); gl_Position = projectionMatrix * mv; }`,
    fragmentShader: 'varying vec2 vQ; varying vec4 vC; varying float vK; void main(){ float x = 1. - vQ.x * vQ.x, y = 1. - vQ.y * vQ.y; float a = vC.a * max(0., x) * smoothstep(0., .6, y); if (a < .003) discard; vec3 c = min(vC.rgb, vec3(1.4)); gl_FragColor = vec4(c * a, a * mix(.25, .8, vK)); }' });
  const mesh = new THREE.Mesh(geo, mat); mesh.frustumCulled = false; mesh.renderOrder = 7; mesh.visible = false; mesh.name = 'rush';
  return { mesh, own,
    /** seen 0..1. at: a point of the road, up: how it lies there, go: which way it runs, way: where the lens goes, m/s. left, right: metres to the edges. open: seconds the shutter is open. light: what the lamps give. H: lines of the picture, fov: of the lens. litter: what part of it are leaves, leaf: their colour */
    update(seen, at, up, go, way, left, right, open, light, k, H, fov, litter, leaf) {
      mesh.visible = seen > 0.01; if (!mesh.visible) return; geo.instanceCount = n; // the shader sorts out who is seen: the same ones stay when you slow down
      own.uSeen.value = seen; own.uAt.value.copy(at); own.uUp.value.copy(up); own.uGo.value.copy(go); own.uWay.value.copy(way); own.uEdge.value.set(0, left, right, 0); own.uOpen.value = open; own.uLight.value.copy(light).multiplyScalar(k); own.uPix.value = (2 * Math.tan((fov * Math.PI) / 360)) / Math.max(200, H); own.uLitter.value = litter; own.uLeaf.value.copy(leaf);
    },
    dispose() { geo.dispose(); mat.dispose(); } };
}
