// Tokyo from the mountain: lights lying on the plain round a dark bay, drawn small so that it all stays inside the picture. The Tower stands on
// the far shore with its light in the water, and a lit bridge crosses in front of it. Two meshes, no textures; and the plain, out to the horizon.
import * as THREE from 'three';
import { SCENE } from '../../track/circuit.js';
import { U, COMMON } from '../lib.js';

const BAY = [120, -560, 860, 500], TOWER = [250, 10]; // the water: middle, half width, half depth, all in metres across the view and away from you
const FAR_Z = 'gl_Position.z = min(gl_Position.z, gl_Position.w * .99995);'; // whatever lies beyond the far plane is drawn on it
export function* buildFarCity({ add, phone }) {
  let seed = 4211; const r = () => ((seed = (seed * 16807) % 2147483647) / 2147483647), C = SCENE.city, X = C.x, Z = C.z, c = Math.cos(C.h), s = Math.sin(C.h), at = (u, v) => [X + c * u + s * v, Z + s * u - c * v]; // u across the view, v away from you
  const P = [], K = [], put = (u, v, y, col, size, tw = 0) => { const [x, z] = at(u, v); P.push(x, C.y + y, z); K.push(...col, size); void tw; };
  const warm = [1, 0.62, 0.3], pale = [1, 0.86, 0.66], cool = [0.62, 0.82, 1], red = [1, 0.1, 0.06], pink = [1, 0.3, 0.45], n = phone ? 2300 : 5600;
  const bay = (u, v) => ((u - BAY[0]) / BAY[2]) ** 2 + ((v - BAY[1]) / BAY[3]) ** 2 + 0.16 * Math.sin(u / 95) * Math.cos(v / 60); // under 1 = water
  const heart = [[-330, 130, 1], [330, 210, 0.85], [-900, 60, 0.7], [860, 60, 0.6], [60, 420, 0.6]]; // where the towers crowd
  const dens = (u, v) => (bay(u, v) < 1.06 ? 0 : Math.exp(-((u / 1500) ** 2) - ((v / 640) ** 2)) * 0.6 + heart.reduce((a, [p, q, k]) => a + k * Math.exp(-((u - p) ** 2 + (v - q) ** 2) / 52000), 0));
  for (let i = 0, t = 0; i < n && t < n * 30; t++) { if (t % 1500 === 1499) yield; const u = (r() - 0.5) * 4600, v = (r() - 0.6) * 2700; if (r() > dens(u, v)) continue; i++; const q = r(), grid = r() < 0.55; put(grid ? Math.round(u / 74) * 74 : u, grid && r() < 0.5 ? Math.round(v / 58) * 58 : v, r() * 9, q < 0.55 ? warm : q < 0.85 ? pale : q < 0.95 ? cool : pink, 0.6 + r() * 1.1); }
  for (const [p, q, k] of heart) for (let i = 0; i < (phone ? 24 : 40) * k; i++) { const u = p + (r() - 0.5) * 420, v = q + (r() - 0.5) * 220, h = 30 + r() ** 2 * 130 * k; if (bay(u, v) < 1.1) continue; const w = 6 + r() * 5; for (let y = 6; y < h; y += phone ? 9 : 6.5) for (const e of [-1, 0, 1]) if (r() < 0.6) put(u + e * w, v, y, r() < 0.6 ? pale : cool, 0.7 + r() * 0.6); if (r() < 0.6) put(u, v, h + 3, red, 1.8); }
  yield;
  // roads out of it, as strings of lamps; a string all round the water; the bridge across it
  for (const [u0, v0, u1, v1] of [[-420, 60, -2300, -500], [900, 0, 2200, -620], [-600, 160, -2400, 420], [420, 200, 2500, 260], [-260, 260, -700, 1300], [300, 300, 900, 1400]]) for (let t = 0; t < 1; t += 0.009) put(u0 + (u1 - u0) * t + Math.sin(t * 7) * 60, v0 + (v1 - v0) * t, 2, warm, 1.1);
  for (let a = 0; a < 6.283; a += 0.02) { let k = 1; while (bay(BAY[0] + Math.cos(a) * BAY[2] * k, BAY[1] + Math.sin(a) * BAY[3] * k) < 1.04) k += 0.02; while (bay(BAY[0] + Math.cos(a) * BAY[2] * k, BAY[1] + Math.sin(a) * BAY[3] * k) > 1.04) k -= 0.02; put(BAY[0] + Math.cos(a) * BAY[2] * k, BAY[1] + Math.sin(a) * BAY[3] * k, 3, a > 3.3 && a < 6.1 ? warm : pale, 1.2); }
  { const u0 = -610, u1 = 330, v0 = -330, dv = -150, N = 74; for (let i = 0; i <= N; i++) { const t = i / N, u = u0 + (u1 - u0) * t, v = v0 + dv * t; put(u, v, 26, pale, 1.2); const q = Math.min(1, Math.max(0, (t - 0.14) / 0.72)); if (i % 2 === 0) put(u, v, 34 + 46 * (t < 0.14 || t > 0.86 ? Math.max(0, 1 - Math.min(Math.abs(t - 0.14), Math.abs(t - 0.86)) / 0.14) : (2 * q - 1) ** 2), cool, 0.8); } for (const t of [0.14, 0.86]) { for (let y = 8; y < 84; y += 6) put(u0 + (u1 - u0) * t, v0 + dv * t, y, cool, 1.1); put(u0 + (u1 - u0) * t, v0 + dv * t, 88, red, 2.4); } }
  const T = 236, [tu, tv] = TOWER; for (let y = 0; y <= T; y += 3) { const w = 30 * (1 - y / T) ** 1.8 + 1.2; for (const e of [-1, 1]) put(tu + e * w, tv, y, y % 72 < 7 ? [1, 0.9, 0.8] : [1, 0.33, 0.07], y > 160 ? 1.5 : 2.2); if (y % 30 === 0) for (let e = -1; e <= 1; e += 0.34) put(tu + e * w, tv, y, [1, 0.4, 0.1], 1.6); } put(tu, tv, T + 6, red, 3.4);
  yield; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('aK', new THREE.Float32BufferAttribute(K, 4));
  const size = new THREE.Vector2();
  const lights = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { ...U, uPx: { value: 1 } },
    vertexShader: `attribute vec4 aK; uniform float uTime, uPx, uFogD, uDay; varying vec3 vC; void main(){ vec4 p = viewMatrix * vec4(position, 1.); gl_Position = projectionMatrix * p; ${FAR_Z} float tw = .8 + .2 * sin(uTime * (1. + fract(position.x) * 2.) + position.x); gl_PointSize = max(1., aK.w * 1.5 * uPx); vC = aK.rgb * tw * min(1., aK.w * 1.5 * uPx) * clamp(1.7 - uFogD * 450., .15, 1.) * (1. - uDay * .5); }`,
    fragmentShader: 'varying vec3 vC; void main(){ float d = length(gl_PointCoord - .5) * 2.; gl_FragColor = vec4(vC * smoothstep(1.1, .2, d) * 1.15, 1.); }' }));
  lights.frustumCulled = false; lights.onBeforeRender = (gl) => { gl.getDrawingBufferSize(size); lights.material.uniforms.uPx.value = size.y / 720; }; add(lights, { mirror: false });
  // the plain, and the glow that hangs over the middle of it. Neither is lost in the haze: that is the point of a clear night
  const [gx, gz] = at(0, 0), plain = new THREE.Mesh(new THREE.RingGeometry(1, 5200, 40, 10).rotateX(-Math.PI / 2).translate(gx * 0.5, C.y - 14, gz * 0.5), new THREE.ShaderMaterial({ uniforms: { ...U, uMid: { value: new THREE.Vector2(gx, gz) }, uTurn: { value: new THREE.Vector2(c, s) } }, side: THREE.DoubleSide,
    vertexShader: `varying vec3 vWp; void main(){ vWp = position; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); ${FAR_Z} }`,
    fragmentShader: `${COMMON} uniform vec2 uMid, uTurn; varying vec3 vWp; void main(){ vec2 q = vWp.xz - uMid; float d = length(q), n = vn(vWp.xz * .006) * .6 + vn(vWp.xz * .021) * .4; vec3 c = uFog * (.45 + .3 * n) + vec3(1., .5, .22) * (exp(-d / 420.) * .2 + exp(-d / 1100.) * .05) * (.5 + n) * clamp(1.7 - uFogD * 450., .15, 1.); vec2 w = vec2(dot(q, uTurn), dot(q, vec2(uTurn.y, -uTurn.x))); float sea = 1. - smoothstep(.94, 1.04, sq((w.x - ${BAY[0]}.) / ${BAY[2]}.) + sq((w.y + ${-BAY[1]}.) / ${BAY[3]}.) + .16 * sin(w.x / 95.) * cos(w.y / 60.));
      if (sea > 0.) { float up = smoothstep(-${-BAY[1] + BAY[3]}., -40., w.y), st = vn(vec2(w.x * .045, w.y * .006 + uTime * .03)), rip = .55 + .45 * vn(vec2(w.x * .09, w.y * .11 - uTime * .25)); // the lights of the far shore stand in the water as long broken streaks
        vec3 m = uFogTop * .3 + (vec3(1., .6, .3) * st * st * (.25 + .5 * up) + vec3(1., .22, .05) * exp(-sq((w.x - ${TOWER[0]}.) / 17.)) * .9 * (.3 + .7 * up)) * rip * (.12 + .6 * up) * clamp(1.7 - uFogD * 450., .15, 1.); c = mix(c, m, sea); }
      float far = smoothstep(900., 3600., length(vWp - cameraPosition)); c = mix(c, uFog + vec3(.12, .06, .035) * exp(-d / 900.), far * .5);
      c = mix(c, uFog + uAirC * .8, uFxFog * .5 * smoothstep(700., 2200., d)); // AIR: mist on the dark land round the city, none on its lights
      gl_FragColor = vec4(c, 1.); }` }));
  plain.frustumCulled = false; plain.renderOrder = -4; add(plain, { mirror: false });
  const dome = new THREE.Mesh(new THREE.PlaneGeometry(6400, 900), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: U,
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(position, 1.); ${FAR_Z} }`,
    fragmentShader: 'uniform float uFogD; varying vec2 vUv; void main(){ vec2 p = vec2((vUv.x - .5) * 2., (vUv.y - .32) * 2.4); p.y *= p.y > 0. ? 1. : 3.; float a = max(0., 1. - length(p)); gl_FragColor = vec4(vec3(1., .47, .2) * a * a * .22 * clamp(1.8 - uFogD * 420., .2, 1.), 1.); }' }));
  dome.position.set(...((q) => [q[0], C.y + 170, q[1]])(at(60, 200))); dome.rotation.y = -C.h; dome.frustumCulled = false; dome.renderOrder = -3; add(dome, { mirror: false });
}
