// THE ROOM of the race of light: the lobby you choose your colour in, and the stage on which the machine is drawn when the switch in the garage is thrown (switch.js says where everything is at t).
// Black glass, haze, one long line of light far behind, a ring in the floor. The lens looks at the machine exactly from the side. It stands far away from every map, so nothing of a city is ever in it.
import * as THREE from 'three';
import { roadUniforms } from '../lib.js';
import { createStrokes } from '../entrance.js';
import { wire } from '../bikes/vektor.js';
import { cover as clothOf, sew } from './cover.js';
import { slices } from '../shop.js';
import { createSix, lensAt, outline } from './reveal.js';

/** seconds the cloth takes to fall. It has its own beginning and end (cover.js) */
export const FALL = 1.6;
export const AT = [0, 400, 0], HEAD = Math.PI / 2; // where it stands: high over every map, which is put away meanwhile, and near enough to its middle that a point still falls to a tenth of a millimetre (6 km out it was half of one, and thin seams broke up), and which way the machine looks: to the right of the picture
const LONG = 2.56, AWAY = 6, EYE = 0.6, SIDE = 0.78, clamp = (v, a, b) => (v < a ? a : v > b ? b : v), smooth = (a, b, v) => { v = clamp((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); };

/** how the picture is cut: bw = how long the machine is in it, cx = where its middle stands, wy = where its wheels touch the glass. Shares of the width and the height; a = width / height */
export function cut(a) {
  if (a < 0.9) return { bw: Math.min(0.84, 0.34 / a), cx: 0.5, wy: 0.452 }; const short = a > 1.95; // a phone upright; a phone on its side
  return { bw: Math.min(0.445, 1.06 / a), cx: short ? 0.675 : 0.637, wy: short ? 0.66 : 0.68 };
}
/** the lens for it: degrees, and how far the picture is moved aside */
export function lensOf(a) { const c = cut(a), s = (c.bw * a) / LONG, f = s * AWAY; return { fov: (2 * Math.atan(0.5 / f) * 180) / Math.PI, x: c.cx - 0.5, y: 0.5 - (c.wy - EYE * s) }; }

/** where the covered thing stands: whole and small between the front wheel and the edge of the picture, on the glass far behind. Upright there is no room beside the machine: there it stands on a black block over the rear wheel. x, z in metres from the machine, y = how high the block is */
export function farOf(a) {
  const c = cut(a), m = (c.bw * AWAY) / LONG; if (a < 0.9) { const D = 28; return { x: ((-0.33 * c.bw) * D) / m - 0.3, y: EYE + (0.25 * D) / AWAY, z: AWAY - D }; } // m: a metre at one metre from the lens, in widths of the picture
  const edge = c.cx + c.bw / 2, gap = 1 - edge, D = clamp((3.6 * m) / (gap * 0.78), 28, 52); return { x: (((edge + 1) / 2 - c.cx) * D) / m - 0.22, y: 0, z: AWAY - D };
}

const NOISE = `float h1(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
  float vn2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h1(i), h1(i + vec2(1., 0.)), f.x), mix(h1(i + vec2(0., 1.)), h1(i + vec2(1., 1.)), f.x), f.y); }
  float band(float d, float w){ float p = max(fwidth(d), 1e-5), h = max(w, p * .75); return (1. - smoothstep(h - p * .5, h + p, abs(d))) * min(1., w / h); }`; // band: a line w to each side of d = 0, never thinner than the picture can show, only fainter
const VERT = 'varying vec3 vL; void main(){ vL = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }';

export function createRoom(ctx) {
  const root = new THREE.Group(); root.position.set(...AT); root.visible = false; root.matrixAutoUpdate = true; root.name = 'room';
  const u = { uLine: { value: new THREE.Color('#8ff2ff') }, uT: { value: 0 }, uHaze: { value: 1 }, uSeam: { value: 1 }, uRing: { value: 1 }, uGlass: { value: 1 }, uTip: { value: new THREE.Vector3(0, 0, 0) }, uSheet: { value: new THREE.Vector2(0, 0) }, uWave: { value: new THREE.Vector2(-1, 0) }, uRays: { value: ctx.phone ? 0 : 1 }, uAR: { value: 1 }, uLeft: { value: 0 }, tMirror: roadUniforms.tMirror, uMirror: roadUniforms.uMirror, uMirrorM: roadUniforms.uMirrorM, uWins: { value: new THREE.Vector2(0, 0) }, uMarks: { value: 1 }, uHem: { value: 1 }, uEye: { value: new THREE.Vector3(0, EYE, AWAY) } };
  const mesh = (geo, frag, o = {}) => { const m = new THREE.Mesh(geo, new THREE.ShaderMaterial({ uniforms: u, vertexShader: o.vert || VERT, fragmentShader: `precision highp float; varying vec3 vL; uniform vec3 uLine; uniform float uT; ${NOISE} ${frag}`, side: THREE.DoubleSide, ...o.mat })); m.frustumCulled = false; m.userData.now = true; m.renderOrder = o.order || 0; root.add(m); return m; };
  const quad = (ax, ay, az, bx, by, bz, cx, cy, cz) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([ax, ay, az, bx, by, bz, cx, cy, cz, bx + cx - ax, by + cy - ay, bz + cz - az], 3)); g.setIndex([0, 1, 2, 2, 1, 3]); return g; };
  // ---- far behind: the haze over the edge of the world, its long line, and a lamp every four metres
  mesh(quad(-190, -0.02, -44, 190, -0.02, -44, -190, 90, -44), `uniform float uHaze, uLeft;
    void main(){ vec2 p = vL.xy; float up = max(0., p.y - 1.1), n = vn2(vec2(p.x * .045 + uT * .006, up * .34)) * .55 + vn2(vec2(p.x * .11 - uT * .009, up * .9 + 7.)) * .3 + vn2(vec2(p.x * .02, up * .16 + 3.)) * .45;
      float veil = exp(-up * .1) * (.25 + .75 * smoothstep(.38, .95, n)) + .5 * exp(-up * .7), side = exp(-(p.x - 5.) * (p.x - 5.) / 900.);
      vec3 c = vec3(.0011, .0019, .0026) + (vec3(.011, .050, .068) * veil + vec3(.0022, .0085, .0125) * exp(-up * .03)) * (.28 + .72 * side) * step(1.1, p.y); // the air is always lighter than what stands in it
      c += mix(vec3(.55, .8, 1.), uLine, .35) * (1.1 * band(p.y - 1.13, .022) + .10 * exp(-abs(p.y - 1.13) * 7.)) * (.35 + .65 * side);
      float x = mod(p.x + 2., 4.) - 2.; vec2 q = vec2(x, p.y - 1.62), e = max(fwidth(q), vec2(1e-4)); float lamp = (1. - smoothstep(.22, .22 + e.x, abs(q.x))) * (1. - smoothstep(.055, .055 + e.y, abs(q.y))); float no = floor((p.x + 2.) / 4.); if (no < uLeft || abs(no) < 2.5) lamp = 0.; // none behind the words, none behind the machine
      c += vec3(.8, .95, 1.) * 1.5 * lamp; gl_FragColor = vec4(c * uHaze + (h1(gl_FragCoord.xy) - .5) * .0016, 1.); }`);
  // ---- the glass
  const floor = mesh(quad(-190, 0, 50, 190, 0, 50, -190, 0, -44), `uniform sampler2D tMirror; uniform vec3 uEye; uniform mat4 uMirrorM; uniform float uMirror, uSeam, uRing, uGlass, uAR; uniform vec3 uTip; uniform vec2 uSheet, uWave;
    varying vec4 vS;
    void main(){ vec2 p = vL.xz; float far = length(vec3(p.x, 0., p.y) - uEye); vec3 c = vec3(.0012, .002, .0026), white = vec3(.93, .99, 1.);
      vec2 g = abs(fract((p + vec2(2., .6)) / 4. + .5) - .5) * 4.; vec2 w = max(fwidth(p), vec2(1e-5)); float s1 = (1. - smoothstep(.006, .006 + w.x, g.x)) * min(1., .012 / w.x + .12), s2 = (1. - smoothstep(.006, .006 + w.y, g.y)) * min(1., .012 / w.y + .12), seam = max(s1, s2) * exp(-far * .035);
      float ring = 0.; vec2 a = abs(p); float o = max(max(a.x, a.y), (a.x + a.y) * .70711) - 1.62, wave = 0.; ring = band(o, .009); // the ring of eight sides
      float at = atan(p.y, p.x) / 6.28318, run = fract(at - uT / 12.), head = exp(-min(run, 1. - run) * 26.);
      if (uMirror > .5) { vec4 mp = uMirrorM * vec4(vS.xyz, 1.); vec2 m = mp.xy / mp.w; vec3 r = vec3(0.); for (int i = 0; i < 5; i++) { float f = float(i) - 2.; vec3 q = textureLod(tMirror, m + vec2(0., f * .0011 * (.4 + far * .12)), 0.).rgb; if (q.r + q.g + q.b < 1e3) r += min(q, vec3(9.)) * (i == 2 ? .34 : i == 1 || i == 3 ? .22 : .11); } float fr = .45 * mix(1., .22, smoothstep(9., 17., far)); c += r * fr * uGlass; } // the machine once more at 45 of 100; the long line far behind hardly, or there were two of them
      c += uLine * (seam * .10 * uSeam + ring * (.5 + 1.8 * head) * uRing + .012 * exp(-abs(o) * 5.) * uRing);
      if (uWave.x >= 0.) { float d = length(p), b = uWave.x - d; wave = b > 0. ? exp(-b / 3.) * uWave.y : 0.; c += mix(uLine, white, .35) * (seam * (wave * 3. + exp(-b * b / .0156 * .25) * 16. * uWave.y) + ring * wave); }
      if (uTip.z > 0.) { float x = min(p.x, uTip.x), lit = exp(-(uTip.x - x) / .55), dz = abs(p.y - ${SIDE}), dx = max(0., p.x - uTip.x), d = sqrt(dz * dz + dx * dx); c += mix(uLine, white, .3) * uTip.z * (.05 + .10 * lit) / (1. + d * 9.) * smoothstep(2.4, .2, d) * smoothstep(-14., -4., p.x - uTip.x + 6.); }
      if (uSheet.y > 0.) { float x = abs(abs(p.x) - uSheet.x), z = max(max(-.8 - p.y, p.y - ${SIDE}), 0.), d = sqrt(x * x + z * z); c += uLine * uSheet.y * (.62 * exp(-d / .035) + .11 / (1. + d * 7.) * smoothstep(2., 0., d)); }
      gl_FragColor = vec4(c + (h1(gl_FragCoord.xy) - .5) * .0014, 1.); }`, { vert: 'varying vec3 vL; varying vec4 vS; void main(){ vL = position; vS = modelMatrix * vec4(position, 1.); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }' });
  const ADD = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending };
  // ---- the line that crosses the floor: a rod of light six millimetres thick, brightest at its tip
  const rod = mesh(quad(-9, -0.25, SIDE, 9, -0.25, SIDE, -9, 0.25, SIDE), `uniform vec3 uTip; void main(){ if (vL.x > uTip.x + .12) discard; float back = max(0., uTip.x - vL.x), k = (4. + 20. * exp(-back / .55)) * uTip.z * (1. - smoothstep(uTip.x - .004, uTip.x + .012, vL.x)), y = vL.y - .004, w = max(.003, fwidth(vL.y) * .8);
    vec2 t = vec2(vL.x - uTip.x, y); float glow = .02 * exp(-abs(y) / .05) * k + .5 * uTip.z * exp(-length(t) / .03) * step(.001, uTip.y); gl_FragColor = vec4(mix(uLine, vec3(1.), .72) * k * exp(-(y * y) / (w * w)) + uLine * glow, 1.); }`, { mat: ADD, order: 6 });
  // ---- the two sheets of light
  const sheet = mesh((() => { const g = quad(0, 0, -0.8, 0, 0, SIDE, 0, 1.22, -0.8), b = new THREE.InstancedBufferGeometry(); b.setAttribute('position', g.attributes.position); b.setIndex(g.index); b.setAttribute('aSide', new THREE.InstancedBufferAttribute(new Float32Array([-1, 1]), 1)); b.instanceCount = 2; return b; })(), `uniform vec2 uSheet, uWave; uniform float uRays;
    void main(){ float y = vL.y, z = vL.z, t = 1. - y / 1.22, n = uRays > .5 ? smoothstep(.35, .9, vn2(vec2(z * 26., uT * 1.4)) * .6 + vn2(vec2(z * 71., 4. - uT * 2.)) * .4) : .4, e = min(z + .8, ${SIDE} - z), w = max(.00125, fwidth(z) * .7);
      float b = 5. * exp(-y / .035) + .8 * exp(-y / .22) + (.15 + .42 * n) * t * t + 3. * exp(-(e * e) / (w * w)) * t * t; gl_FragColor = vec4(mix(uLine, vec3(1.), min(.7, b * .12)) * b * uSheet.y, 1.); }`, { mat: ADD, order: 7, vert: `attribute float aSide; uniform vec2 uSheet; varying vec3 vL; void main(){ vL = position; vL.y *= min(1., uSheet.x / .16); vec3 p = vL; p.x = aSide * uSheet.x; gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.); }` });
  // ---- very little in the air: a few motes that catch the light. None before the rider, none behind the words
  const motes = (() => { const n = ctx.phone ? 14 : 34, a = new Float32Array(n * 3); let s = 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647; for (let i = 0; i < n; i++) { const x = r() * 7 - 2.4; a.set([x, 0.15 + r() * 1.9, Math.abs(x) < 1.7 ? -1.2 - r() * 3 : 1.6 - r() * 4], i * 3); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(a, 3)); const m = new THREE.Points(g, new THREE.ShaderMaterial({ uniforms: u, ...ADD, vertexShader: 'uniform float uT; varying float vK; void main(){ vec3 p = position; p += vec3(sin(uT * .11 + p.y * 9.), sin(uT * .17 + p.x * 5.) * .6, 0.) * .16; vK = .5 + .5 * sin(uT * .5 + p.x * 11.); vec4 v = modelViewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * v; gl_PointSize = 1.6; }', fragmentShader: 'uniform vec3 uLine; varying float vK; void main(){ gl_FragColor = vec4(uLine * .22 * vK, 1.); }' })); m.frustumCulled = false; m.userData.now = true; root.add(m); return m; })();
  // ---- far back on the glass: something under a cloth. Light shows under its hem, and beside it stand two short lines, one for each race. The one that is won is white
  const cover = new THREE.Group(); cover.name = 'covered'; cover.visible = false; root.add(cover); let cloth = null, white = null, dawn = 0; // the cloth is cut while nobody waits (cover.js, sew): until then nothing stands there
  const marks = mesh(quad(-1.75, -0.03, 0, 2.1, -0.03, 0, -1.75, 0.5, 0), `uniform vec2 uWins; uniform float uMarks, uHem; void main(){ vec2 q = vL.xy; float a = band(q.x - 1.72, .016) * step(.05, q.y) * step(q.y, .42), b = band(q.x - 1.92, .016) * step(.05, q.y) * step(q.y, .42);
    gl_FragColor = vec4(a * mix(vec3(.05, .09, .11), vec3(1.7, 1.8, 1.9), uWins.x) + b * mix(vec3(.05, .09, .11), vec3(1.7, 1.8, 1.9), uWins.y), 1.); gl_FragColor.rgb *= uMarks; gl_FragColor.rgb += vec3(.85, .93, 1.) * uHem * (band(q.y - .012, .009) * 1.3 + .035 * exp(-abs(q.y - .012) * 14.)) * smoothstep(1.5, 1.1, abs(q.x + .02)); }`, { mat: ADD, order: 5 }); marks.position.z = 0.6; cover.add(marks); root.remove(marks);
  const block = mesh(quad(-1.7, -1.6, 0.5, 2.3, -1.6, 0.5, -1.7, 0, 0.5), 'void main(){ gl_FragColor = vec4(vec3(.0012, .002, .0026) + uLine * .16 * band(vL.y + .02, .012), 1.); }'); cover.add(block); root.remove(block);
  ctx.add(root); root.remove(floor); floor.position.set(...AT); floor.visible = false; ctx.add(floor, { mirror: false }); // the glass does not see itself: it is put away while its mirror is drawn

  // ---- the machine, drawn: long clean strokes of its real form ahead of the light, its lamps behind it, and then its covers, which shut one after the other from the rider outwards
  const strokes = createStrokes(900), sparks = createStrokes(60); strokes.mesh.userData.now = sparks.mesh.userData.now = true; ctx.add(strokes.mesh); root.add(sparks.mesh); const six = createSix(!!ctx.phone); root.add(six.mesh);
  const line = (p, col, w) => { for (let i = 0; i < p.length - 1; i++) strokes.add(...p[i], -1, ...p[i + 1], -0.99, col[0], col[1], col[2], w, 0, 0, 1); };
  const soft = (P, n = 8) => { const o = []; for (let i = 0; i < P.length - 1; i++) { const a = P[Math.max(0, i - 1)], b = P[i], c = P[i + 1], d = P[Math.min(P.length - 1, i + 2)]; for (let k = 0; k < n; k++) { const t = k / n; o.push(b.map((_, j) => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t * t * t))); } } o.push(P.at(-1)); return o; };
  /** the few lines that say what it is: the rims, the edge of the two cowls, the back, the belly, three hoops, and the outline of who lies on it. Only the side you look at */
  function sketch(me) {
    strokes.begin(); if (me.kind === 'white') { outline(me, (p, w) => line(soft(p, 2), [0.5, 0.53, 0.55], w)); strokes.end(); strokes.u.uT.value = 1; return; } const L = u.uLine.value, m = Math.max(L.r, L.g, L.b, 0.01), k = 0.62, C = [(L.r / m) * k, (L.g / m) * k, (L.b / m) * k], near = (p) => p.reduce((s, q) => s + q[0], 0) >= -1e-6; let hoops = 0;
    for (const { p, w } of wire()) { if (!near(p)) continue; if (w >= 0.8) line(p, C, 0.006); else if (w === 0.42 && p.length === 6 && Math.abs(p[0][2] - p[5][2]) < 1e-6 && [1, 5, 9].includes(hoops++)) line(p, C, 0.005); }
    const M = me.man; if (M?.geo) { const a = M.geo.attributes.position.array, N = 34, top = new Array(N).fill(-9), z0 = -0.62, z1 = 0.42; for (const [name, from, to] of M.parts) if (name === 'back' || name === 'head') for (let i = from; i < to; i++) { const j = Math.floor(((a[i * 3 + 2] - z0) / (z1 - z0)) * N); if (j >= 0 && j < N && Math.abs(a[i * 3]) < 0.12) top[j] = Math.max(top[j], a[i * 3 + 1]); }
      let run = []; const back = () => { if (run.length > 3) line(soft(run.filter((_, i) => i % 2 === 0 || i === run.length - 1), 4), C, 0.006); run = []; }; for (let j = 0; j < N; j++) if (top[j] > 0) run.push([0.02, top[j] + 0.004, z0 + ((j + 0.5) / N) * (z1 - z0)]); else back(); back();
      const J = M.J, out = (q, d) => [Math.abs(q[0]) + d, q[1], q[2]]; if (J?.shoulder && J.elbow && J.hand) line(soft([out(J.shoulder, 0.05), out(J.elbow, 0.05), out(J.hand, 0.04)], 10), C, 0.006); if (J?.knee && J.ankle && J.hip) line(soft([[J.hips ? J.hips + 0.07 : 0.16, ...J.hip], out(J.knee, 0.07), out(J.ankle, 0.05), ...(J.toe ? [out(J.toe, 0.03)] : [])], 10), C, 0.006); }
    strokes.end(); strokes.u.uT.value = 1;
  }
  /** what jumps off the tip of the line while it crosses the floor: seventeen short falling curves. from, to: seconds */
  function strike(from, to, x) { let s = 11; const r = () => (s = (s * 16807) % 2147483647) / 2147483647, n = ctx.phone ? 8 : 17; sparks.begin(); for (let i = 0; i < n; i++) { const t = from + (to - from) * r(), X = x(t), vx = 1.2 + 2.2 * r(), vy = 0.7 + 1.5 * r(), vz = r() * 0.9 - 0.2, life = 0.09 + 0.12 * r(), at = (q) => [X + vx * q, 0.01 + vy * q - 4.9 * q * q, SIDE + vz * q]; for (let j = 0; j < 3; j++) { const a = (life * j) / 3, b = (life * (j + 1)) / 3; sparks.add(...at(a), t + a, ...at(b), t + b, 2.6, 2.7, 2.6, 0.0016, 0.045, 2, 1); } } sparks.end(); }

  // the paint of the machine with the light round it: ahead of the sheet nothing of it is there, behind it only its lamps, and then its covers
  const own = { uInv: { value: new THREE.Matrix4() }, uDraw: { value: new THREE.Vector4(0, 0, 1, 1) }, uUnlit: { value: 0 }, uEdge: u.uLine }; // uDraw: metres from the rider to the light, how far the covers have shut (0..1), how bright its lamps are, how bright the sheet is
  const SHUT = 'uniform mat4 uInv; uniform vec4 uDraw; uniform float uCover; float late(vec3 q){ float a = abs(q.z); return uCover >= 0. ? uCover : q.y > .69 && a < .42 ? .16 : a < .5 ? .05 : q.z < 0. ? .40 : .50; } float shutOf(vec3 q){ float k = clamp((uDraw.y - late(q)) / .3, 0., 1.); return k * k * (3. - 2. * k); }';
  function opened(m, part, clear) { const c = new THREE.ShaderMaterial({ uniforms: { ...m.uniforms, ...own, uCover: { value: part } }, defines: { ...m.defines }, side: m.side, transparent: m.transparent, depthWrite: m.depthWrite,
    vertexShader: m.vertexShader.replace('void main(){', `${SHUT}\n void main(){`).replace('vec4 w = m * vec4(pos, 1.);', 'vec4 w = m * vec4(pos, 1.); { float k = shutOf((uInv * w).xyz); if (k > 0. && k < 1. && vM.w < .001) w.xyz += normalize(mat3(m) * nrm) * .03 * (1. - k); }'),
    fragmentShader: m.fragmentShader.replace('void main(){', 'void skinMain(){') + `${SHUT} uniform vec3 uEdge; uniform float uUnlit;
      void main(){ vec3 q = (uInv * vec4(vP, 1.)).xyz; float D = uDraw.x - abs(q.z), w = max(.003, 1.1 * min(fwidth(q.z), .01)), cut = uDraw.w * exp(-(D * D) / (w * w)), k = shutOf(q); bool lamp = vM.w > .001; if (cut < .02 && (D < 0. || (!lamp && k <= 0.))) { if (uUnlit < .5) discard; ${clear ? 'discard;' : `float e = 1. - abs(dot(normalize(vN), normalize(cameraPosition - vP))); gl_FragColor = vec4(uEdge * .05 * e * e * e * e * e * uUnlit, 1.); return;`} }
        float across = normalize(mat3(uInv) * normalize(vN)).z; /* where a surface lies flat in the sheet it would burn out */ skinMain(); ${clear ? 'gl_FragColor.a *= k;' : ''} if (lamp) gl_FragColor.rgb *= uDraw.z * step(0., D) * (1. + 1.2 * uDraw.w * exp(-max(D, 0.) * 14.)); else { vec3 N = normalize(vN), V = normalize(cameraPosition - vP); float r = 1. - abs(dot(N, V)); gl_FragColor.rgb *= k; gl_FragColor.rgb += uEdge * step(1e-4, k) * (1. - k) * (.006 + .34 * r * r * r * r); }
        gl_FragColor.rgb += (uEdge * .5 + .5) * cut * 4. * (1. - across * across); }` }); return c; }
  let taken = null; const same = (me) => taken && taken.me === me && taken.geo === me.body.children[0].geometry;
  function take(me) { if (same(me)) return; give(); taken = { me, geo: me.body.children[0].geometry, parts: [], mats: [] }; const put = (o, part, clear) => { if (!o) return; const w = o.userData.real || o.material /* its own, not what stands in for it (warm.js): that one cannot be cut open */, m = opened(w, part, clear); taken.parts.push([o, w]); taken.mats.push(m); o.material = m; }; put(me.body.children[0], -1); me.wheels.forEach((w, i) => put(w.spin.children[0], i ? 0.45 : 0.36)); put(me.body.children[2], -1, true); put(me.rider?.children[0], 0); sketch(me); }
  // the last set stays until there is a next one: thrown away while the card still makes its shader, that held the picture up for as long as it took (0.5 s, on a small chip 1.2), and the same one was made a second time
  let last = []; const drop = () => { for (const m of last) m.dispose(); last = []; };
  function give() { if (!taken) return; for (const [o, m] of taken.parts) o.material = m; drop(); last = taken.mats; taken = null; }

  /** a hidden triangle wears the paint, so that its shader is made while nobody waits */
  const lent = []; let hurry = false, asked = 0; // hurry: what is lent is wanted soon (warm.js, now). asked: since when, pictures
  const lend = (of, list) => { const g = new THREE.BufferGeometry(), b = of.geometry.attributes; for (const k in b) g.setAttribute(k, new THREE.BufferAttribute(b[k].array.slice(0, 3 * b[k].itemSize), b[k].itemSize)); const h = new THREE.Group(); h.visible = false; for (const [m, part, clear] of list) if (m) { const o = new THREE.Mesh(g, opened(m, part, clear)); o.userData.now = hurry; lent.push(o); h.add(o); } asked = 0; ctx.add(h); return h; };

  // the end of the light in the garage: everything farther from the car than this is black, whatever it is made of
  const night = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 12), new THREE.MeshBasicMaterial({ color: 0x000000, side: THREE.BackSide })); night.frustumCulled = false; night.visible = false; night.userData.now = true; ctx.add(night);

  const tidy = { root: null, wipe: null, h: 0 };
  return {
    root, u, strike, lines: strokes, cover, floor, sketch,
    /** what stands at the back, prepared so many milliseconds at a time: the cloth, and with both = true (both races are won) the white machine under it. True when it is there */
    lay: (() => { let work = null, done = false, under = null; return (ms, both) => {
      if (!done) { let sewn = null; work ||= slices((function* () { sewn = yield* sew(!!ctx.phone); cloth = clothOf({ low: !!ctx.phone, sewn }); cloth.group.rotation.y = -HEAD; cloth.group.traverse((o) => { o.userData.now = true; }); cover.add(cloth.group); })()); if (!work(ms)) return false; done = true; return !both; }
      if (both && !white) { under ||= ctx.white(); if (!under.ready(ms)) return false; white = under.make(); white.root.rotation.set(0, -HEAD, 0); white.root.traverse((o) => { o.userData.now = true; }); cover.add(white.root); hurry = true; lend(white.body.children[0], [[white.mat, -1, false], [white.glass, -1, true]]); /* cut open it is another shader: nothing may be made for the first time while it comes out */ } return true; }; })(),
    /** is there a cloth, and something under it? Before that the moment cannot begin (reveal.js) */
    get staged() { return !!cloth && !!white; },
    /** and are the shaders there that cut the two of them open? A thing whose shader is late is not drawn or wears a stand-in (warm.js, gate) */
    get primed() { return !!tidy.held && asked > 4 && lent.every((o) => o.layers.mask !== 0 && !o.userData.real); },
    /** its shaders are asked for while nobody waits: the first machine that stands in the garage lends its paint for it */
    ready(me) { if (!me?.mat) return;
      tidy.held ||= lend(me.body.children[0], [[me.mat, -1, false], [me.glass, -1, true]]); const r = me.rider?.children[0], w = r && (r.userData.real || r.material); if (!w?.uniforms || w === tidy.suit) return; /* and whoever sits on it: every suit once */ tidy.suit = w; const k = w.vertexShader.length + '|' + w.fragmentShader.length + JSON.stringify(w.defines ?? 0); if ((tidy.suits ||= new Set()).has(k)) return; tidy.suits.add(k); lend(r, [[w, 0]]); },
    /** one picture of it. me = the machine, k = { draw: null or { x, shut, lamps, sheet }, tip: [x, how bright], haze, seam, ring, glass, wave: [metres, how bright], strokes }; K = what world.js lends: { shift, mp, mn, wipe, wins }. wins: Tokyo is won, the field is won, what is under the cloth has come out, and it is the one that stands in front */
    show(vektor, k, K, clock) {
      const M = k.moment || null, near = !!M?.near, first = vektor.kind === 'white', front = !first && !!white && (near || !!K.wins?.[3]), me = front ? white : vektor; if (front) vektor.root.visible = false; // the one under the cloth and the one you ride are the same machine: only one of them is ever seen
      asked++; root.visible = floor.visible = true; if (tidy.root !== ctx.place().root) { if (tidy.root) tidy.root.visible = true; tidy.root = ctx.place().root; } tidy.root.visible = false; if (K.wipe) { const w = K.wipe.uniforms.h; if (w.value !== tidy.set) { tidy.h = w.value; tidy.wipe = w; w.value = tidy.set = tidy.h * 0.12; } }
      const L = lensOf(ctx.camera.aspect), c = ctx.camera; u.uT.value = clock; u.uHaze.value = k.haze; u.uSeam.value = k.seam; u.uRing.value = k.ring; u.uGlass.value = k.glass; u.uTip.value.set(k.tip[0], 0.01, k.tip[1]); rod.visible = k.tip[1] > 0; u.uSheet.value.set(k.draw ? k.draw.x : 0, k.draw ? k.draw.sheet : 0); sheet.visible = u.uSheet.value.y > 0.001; u.uWave.value.set(...k.wave); motes.visible = k.motes > 0; u.uLeft.value = c.aspect < 0.9 ? -60 : -3;
      u.uLine.value.copy(me.mat.uniforms.uCol.value[14]); { const v = u.uLine.value, m = Math.max(v.r, v.g, v.b, 0.01); if (near || front || first) v.setRGB(0.9, 0.96, 1); else v.multiplyScalar(1 / m); } u.uWins.value.set(K.wins?.[0] ? 1 : 0, K.wins?.[1] ? 1 : 0); cover.visible = k.cover > 0 && !!cloth; u.uMarks.value = M ? M.marks : K.wins?.[2] ? 0 : 1; u.uHem.value = M ? M.thin : K.wins?.[2] ? 0 : dawn; const out = !!K.wins?.[2] && !M; // out: it has come out, there is no cloth any more
      if (cloth) { const dt = clamp(clock - (tidy.clock ?? clock), 0, 0.1), [skin, hem] = cloth.group.children; skin.visible = !out && !(near && M.t > 5500); hem.visible = !out || !front; cloth.fall(out ? 1 : near ? Math.max(0, M.fall) : 0); cloth.line(near ? M.hem : out ? 0.5 : 0.1 * (dawn = Math.min(1, dawn + dt * 2))); cloth.update(dt); } tidy.clock = clock;
      { const f = farOf(c.aspect), here = near || front; cover.position.set(here ? 0 : f.x, here ? 0 : f.y, here ? 0 : f.z); block.visible = !here && f.y > 0; if (white) { white.root.visible = (near ? !k.empty : out) && !(first && (out || near)); /* under the cloth it is not drawn: far off its white would come through */ if (!front && white.root.parent !== cover) cover.add(white.root); } }
      // the machine on its mark
      me.root.visible = !k.empty; if (front && me.root.parent !== cover) cover.add(me.root); me.root.position.set(...(front ? [0, 0, 0] : AT)); me.root.rotation.set(0, -HEAD, 0, 'YXZ'); me.root.userData.roll = 0; for (const v of [vektor, white]) { const m = v?.mat?.uniforms; if (!m) continue; m.uRp.value.set(...AT); m.uRd.value.set(1, 0); m.uRc.value.set(0.35, 0.75, 0.85); m.uEnv.value.set(0.25, 9, 0, 1); m.uLamp.value = 0.22; m.uRs.value.set(0, 0, 7, 38); } me.root.updateMatrixWorld();
      me.pose(0, 0, 0, 0, 0); me.brake(0); me.leanNow = 0; me.ride(0, 0, null, 0); me.root.updateMatrixWorld();
      if (k.draw) { take(me); own.uInv.value.copy(me.root.matrixWorld).invert(); own.uUnlit.value = M ? M.dark : 0; own.uDraw.value.set(k.draw.x, k.draw.shut, k.draw.lamps, k.draw.cut); strokes.mesh.matrix.copy(me.root.matrixWorld); strokes.mesh.matrixWorldNeedsUpdate = true; strokes.u.uFront.value.set(0, 0, 0, k.draw.x); strokes.u.uK.value = k.draw.strokes; strokes.mesh.visible = k.draw.strokes > 0.003 && !k.empty; } else { give(); strokes.mesh.visible = false; } sparks.u.uT.value = k.sparks ?? -9; sparks.mesh.visible = k.sparks != null;
      // the lens: level, square to the machine. The picture is moved, never the eye
      const V = M && near ? lensAt(M.t, farOf(c.aspect), { p: [0, EYE, AWAY], fov: L.fov }, c.aspect < 0.9 ? 1.25 : 1) : null, p = V ? V.p : [0, EYE, AWAY], q = V ? V.look : [0, EYE, 0]; c.position.set(AT[0] + p[0], AT[1] + p[1], AT[2] + p[2]); c.up.set(0, 1, 0); c.lookAt(AT[0] + q[0], AT[1] + q[1], AT[2] + q[2]); c.fov = V ? V.fov : L.fov; K.shift.x = L.x * (V ? V.shift : 1); K.shift.y = L.y * (V ? V.shift : 1); u.uEye.value.set(...p); if (V) { night.visible = true; night.position.set(...AT); night.scale.setScalar(205); } /* going round it the lens looks past the end of the haze: nothing of a sky there */ six.show(M, V ? lensAt(0, farOf(c.aspect), { p: [0, EYE, AWAY], fov: L.fov }, 1).p : null, c.aspect < 0.9); K.mp.set(...AT); K.mn.set(0, 1, 0);
    },
    /** how far from p there is still light, metres; null = everywhere */
    dark(p, far) { night.visible = far != null; if (far != null) { night.position.copy(p); night.scale.setScalar(Math.max(far, 0.01)); } },
    /** everything as it was before */
    leave() { night.visible = false; if (!root.visible && !tidy.root) return; give(); root.visible = floor.visible = strokes.mesh.visible = false; if (tidy.root) tidy.root.visible = true; tidy.root = null; if (tidy.wipe && tidy.wipe.value === tidy.set) tidy.wipe.value = tidy.h; tidy.set = undefined; },
    dispose() { give(); drop(); six.dispose(); cloth?.dispose(); white?.dispose(); },
  };
}
export { smooth, clamp };
