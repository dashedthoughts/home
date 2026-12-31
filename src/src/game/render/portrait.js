// The small pictures on the livery buttons: your own car, as it stands in the garage, wearing each of them. One picture at a time with the graphics card that draws the game,
// from the shapes that are on it already, a quarter of the sheet's size, in a plain light of its own. Nothing of it stays but the picture.
import * as THREE from 'three';
import { ATLAS } from './liveries.js';

const A = ATLAS, f = (v) => v.toFixed(3), PAL = 16;
const cloth = () => new THREE.ShaderMaterial({
  side: THREE.DoubleSide, uniforms: { uCol: { value: Array.from({ length: PAL }, () => new THREE.Color()) }, uMt: { value: Array.from({ length: PAL }, () => new THREE.Vector4()) }, tSheet: { value: null }, uFilm: { value: new THREE.Vector4() }, uGlass: { value: 0 } },
  vertexShader: `attribute float aS; uniform vec3 uCol[${PAL}]; uniform vec4 uMt[${PAL}]; uniform vec4 uFilm; varying vec3 vN, vL, vP, vC; varying vec4 vM, vW;
    void main(){ float s = mod(aS + .5, 16.) - .5; int k = int(s + .5); float r = s - float(k); bool panel = uFilm.y > .5 && abs(s - uFilm.z) < .0006;
      if (uFilm.x > .5 && (k <= 1 || panel)) { if (uFilm.y < .5 && ((r > .0002 && r < .0009) || (abs(position.x) < .62 && abs(position.z - .22) < .58 && position.y < .92))) k = 2; else k = 0; r = 0.; }
      vC = uCol[k]; if (r > .001) vC *= r < .32 ? 1. - 2.6 * r : 1. + 50. * (r - .32); vM = uMt[k]; vec3 way = normal; if (uFilm.w > .5 && way.y < 0.) way.y *= .4; vW = vec4(way, k == 0 && uFilm.x > .5 ? 1. : 0.); vL = position; vN = mat3(modelMatrix) * normal; vec4 p = modelMatrix * vec4(position, 1.); vP = p.xyz; gl_Position = projectionMatrix * viewMatrix * p; }`,
  fragmentShader: `varying vec3 vN, vL, vP, vC; varying vec4 vM, vW; uniform sampler2D tSheet; uniform float uGlass; const vec2 S = vec2(${f(A.W)}, ${f(A.H)});
    void main(){ vec3 a = abs(vW.xyz), p = vL, c = vC, V = normalize(cameraPosition - vP), n = normalize(vN); if (dot(n, V) < 0.) n = -n; float g = p.x < 0. ? -1. : 1., shine = 1. - vM.y;
      vec2 at = a.y > max(a.x, a.z) ? vec2((p.z + ${f(A.HL)}) * ${f(A.K)}, ${f(A.top)} + (${f(A.HW)} - p.x) * ${f(A.K)}) : a.x > a.z ? vec2((${f(A.HL)} - g * p.z) * ${f(A.K)}, (g > 0. ? ${f(A.right)} : ${f(A.left)}) + (${f(A.HS)} - p.y) * ${f(A.K)}) : p.z < 0. ? vec2((${f(A.HW)} - p.x) * ${f(A.KF)}, ${f(A.face)} + (${f(A.HF)} - p.y) * ${f(A.KF)}) : vec2(${f(A.rear)} + (${f(A.HW)} + p.x) * ${f(A.KB)}, ${f(A.face)} + (${f(A.HF)} - p.y) * ${f(A.KB)});
      vec4 q = texture2D(tSheet, at / S); if (vW.w > .9) { vec3 e = q.rgb / max(q.a, .004); e = e * (e * (e * .3053 + .6822) + .0125); float on = smoothstep(0., .7, q.a); c = mix(c, e, on); shine = mix(shine, .4 + .5 * smoothstep(.78, .97, q.a), on); }
      if (uGlass > .5) { c = vec3(.012, .014, .018); shine = 1.; }
      vec3 R = reflect(-V, n); float fr = .04 + .5 * pow(max(0., 1. - max(0., dot(n, V))), 4.), sky = smoothstep(-.05, .5, R.y), box = smoothstep(.72, .86, R.y) * .8 + smoothstep(.1, .16, R.y) * smoothstep(.34, .28, R.y) * .5;
      c = c * (.3 + .3 * n.y + .95 * max(0., dot(n, normalize(vec3(-.55, .75, -.5))))) + (vM.x > .3 ? c * 1.2 : vec3(1.)) * shine * fr * (.35 * sky + 1.6 * box) + vC * min(vM.w, 1.) * .5;
      c = c / (1. + .25 * c); gl_FragColor = vec4(mix(c * 12.92, 1.055 * pow(max(c, vec3(1e-5)), vec3(1. / 2.4)) - .055, step(.0031, c)), 1.); }`,
});
let kit = null; // { R, paint, glass, rt }: goes with the renderer it was made for
/** v = the vehicle as it stands in the garage, p = what it should wear (config.js, paintFor), cv = a 2D canvas */
/** from where: the whole of it, its tail, a front wheel, or only the plate. at(v) = [where the lens stands, where it looks, how wide the picture is in metres] */
const VIEWS = {
  rear: (v) => (v.bike ? [[-3.2, 1.5, 4.2], [0, 0.62, 0.5], 1.7] : [[-4.4, 2.1, 7.2], [0, 0.62, 1.2], 2.6]),
  lamps: (v) => (v.bike ? [[-1.7, 1.7, 4.6], [0, 0.95, 0.62], 1] : [[-2.3, 1.25, 6.4], [-0.35, 0.7, 1.9], 1.25]),
  wheel: (v) => { const w = v.wheels.find((q) => q.front && q.sg < 0) || v.wheels[0], q = w.hub.position; return [[-v.W - 3.6, 0.75, q.z - 1.5], [-v.W * 0.9, q.y, q.z], 1.3]; },
  head: () => [[-1.5, 0.35, -1.5], [0, 0, 0], 0.62],
  plate: (v) => [[-0.9, 0.95, 6.5], [0, 0.5, 2.1], 0.95],
};
export async function portrait(R, v, p, cv, how = '') {
  const w = cv.width, h = cv.height; if (kit?.R !== R) kit = { R, paint: cloth(), glass: cloth(), rim: cloth(), rt: new THREE.WebGLRenderTarget(4, 4, { samples: 4 }) }; const { paint, glass, rim, rt } = kit; rt.setSize(w, h); glass.uniforms.uGlass.value = 1;
  v.tone(paint, p); v.tone(rim, p, true); const look = p.wrap ? v.sheet(p, 0.25) : null, tex = look && new THREE.CanvasTexture(look.canvas); if (tex) { tex.flipY = false; tex.premultiplyAlpha = true; tex.colorSpace = THREE.NoColorSpace; tex.anisotropy = 4; }
  paint.uniforms.tSheet.value = tex; paint.uniforms.uFilm.value.set(tex ? 1 : 0, look?.panel ? 1 : 0, look?.panel || 0, v.bike ? 1 : 0);
  const once = [], S = new THREE.Scene(), back = new THREE.Matrix4().copy(v.root.matrixWorld).invert(), M = new THREE.Matrix4(); v.root.updateWorldMatrix(true, true);
  const disc = new Set(v.wheels.map((q) => q.disc)); v.root.traverse((o) => { if (!o.isMesh || (!o.visible && o.name !== 'band') || (o.name === 'band' && !tex) || o.name === 'rear' || o.name === 'plate' || !o.geometry.attributes.aS) return; const m = new THREE.Mesh(o.geometry, o.material === v.glass ? glass : disc.has(o) && !v.bike ? rim : paint); m.matrixAutoUpdate = false; m.frustumCulled = false; m.matrix.copy(M.multiplyMatrices(back, o.matrixWorld)); S.add(m); });
  for (const q of v.fit?.parts(p) || []) { const m = new THREE.Mesh(q.geo, paint); if (q.plate) { m.material = cloth(); v.tone(m.material, p); v.fit.coloured(m.material, q.plate); } m.frustumCulled = false; if (q.once) once.push(m); S.add(m); }
  if (how.startsWith('helmet:')) { const { helmetShape } = await import('./vehicles.js'); S.clear(); const m = new THREE.Mesh(helmetShape(v.kind, how.slice(7)), paint); m.frustumCulled = false; S.add(m); } // only what he wears on his head
  const c = new THREE.PerspectiveCamera(20, w / h, 0.5, 40), bike = v.bike, L = v.L; c.position.set(bike ? -4.6 : -7.2, bike ? 1.7 : 3.1, bike ? -3.3 : -6.9); c.lookAt(0, bike ? 0.62 : 0.5, bike ? 0 : 0.06); c.zoom = Math.min(1, w / h / 1.72) * (bike ? 1.32 : 1.21 * (4.6 / L)); const V = how.startsWith('helmet:') ? 'head' : how; if (VIEWS[V]) { const [a, b, m] = VIEWS[V](v); c.position.set(...a); c.lookAt(...b); c.zoom = 1; c.fov = 2 * Math.atan((m * h) / w / 2 / c.position.distanceTo(new THREE.Vector3(...b))) * 57.2958; } c.updateProjectionMatrix();
  const was = { rt: R.getRenderTarget(), a: R.getClearAlpha(), c: R.getClearColor(new THREE.Color()), auto: R.autoClear, info: R.info.autoReset, map: R.shadowMap.autoUpdate }; R.info.autoReset = false; R.shadowMap.autoUpdate = false; R.autoClear = true; R.setRenderTarget(rt); R.setClearColor(0, 0); R.clear(); R.render(S, c);
  R.setRenderTarget(was.rt); R.setClearColor(was.c, was.a); R.autoClear = was.auto; R.info.autoReset = was.info; R.shadowMap.autoUpdate = was.map; tex?.dispose(); paint.uniforms.tSheet.value = null; for (const m of once) { m.geometry.dispose(); m.material.dispose(); }
  const px = new Uint8Array(w * h * 4); await R.readRenderTargetPixelsAsync(rt, 0, 0, w, h, px); const im = new ImageData(w, h); for (let y = 0; y < h; y++) im.data.set(px.subarray((h - 1 - y) * w * 4, (h - y) * w * 4), y * w * 4);
  for (let i = 0; i < im.data.length; i += 4) { const a = im.data[i + 3]; if (a && a < 255) for (let k = 0; k < 3; k++) im.data[i + k] = Math.min(255, im.data[i + k] * 255 / a); } // the edge was mixed with nothing: give it back its colour
  const d = cv.getContext('2d'); d.putImageData(im, 0, 0); d.globalCompositeOperation = 'destination-over'; const s = d.createRadialGradient(0, 0, 0, 0, 0, 1); s.addColorStop(0, 'rgba(0,0,0,.6)'); s.addColorStop(0.7, 'rgba(0,0,0,.42)'); s.addColorStop(1, 'rgba(0,0,0,0)'); d.save(); d.translate(w * 0.5, h * 0.73); d.scale(w * 0.47, h * 0.17); d.fillStyle = s; d.fillRect(-1, -1, 2, 2); d.restore(); d.globalCompositeOperation = 'source-over'; return cv;
}
/** the garage shuts */
export const forget = () => { if (kit) { kit.paint.dispose(); kit.glass.dispose(); kit.rim.dispose(); kit.rt.dispose(); kit = null; } };
