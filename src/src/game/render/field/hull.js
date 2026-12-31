// What moves in the empty sky of the light world: a great dark hull, slow and far off, and thin bars of cloud that are hardly lit.
//   const h = hull({ long, colour, warm, far: [from, to], low, uniforms })  h.group: put it where it is to hang, its nose is +x · uFlash in uniforms: a bolt that shows it for a moment
//   h.show(0..1) lets it sink into the haze
//   bars({ x, z, r, y, colour, k })  four thin bars of cloud on the inside of a wide drum
// Its shape is our own: a blade that hangs with its edge down. Its edge carries the light, and that climbs a little way up its sides; besides that a few small windows, so that the eye can tell how large it is. Nothing on it blinks.
// Its meshes are called 'glow', because index.js leaves whatever has that name out when it measures how large a place is: this is sky, not ground.
// Reads: stuff.js.
import * as THREE from 'three';
import { COMMON, U } from '../lib.js';
import { lineMesh } from './stuff.js';

// [along -1 .. 1, half the width, height of the lower edge, of the deck], for a hull one long. Two bodies on one spine, with a gap you can see through the light of; the rear one carries three terraces, the front one runs out into an upright bow
const RIBS = [[-1, 0.020, 0.052, 0.096], [-0.93, 0.046, 0.020, 0.112], [-0.80, 0.056, 0.004, 0.114], [-0.795, 0.056, 0.004, 0.136], [-0.56, 0.060, 0, 0.138], [-0.555, 0.060, 0, 0.112], [-0.36, 0.060, 0, 0.108], [-0.355, 0.060, 0, 0.088], [-0.20, 0.058, 0, 0.086], [-0.195, 0.010, 0.030, 0.062], [-0.155, 0.010, 0.030, 0.062], [-0.15, 0.056, 0, 0.080], [0.30, 0.048, 0, 0.070], [0.305, 0.048, 0, 0.060], [0.78, 0.028, 0.002, 0.050], [0.96, 0.012, 0.007, 0.046], [1, 0.004, 0.018, 0.040]];

export function hull({ long = 760, colour = '#dcecff', warm = '#000000', far = [1700, 2100], low = false, uniforms = {} } = {}) {
  const p = [], n = [], k = [], ix = [], tri = (a, b, c) => { const u = b.map((v, i) => v - a[i]), v = c.map((q, i) => q - a[i]), m = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...m); if (l < 1e-6) return; for (const q of [a, b, c]) { ix.push(p.length / 3); p.push(q[0], q[1], q[2]); n.push(m[0] / l, m[1] / l, m[2] / l); k.push(q[3]); } }, quad = (a, b, c, d) => { tri(a, b, c); tri(a, c, d); };
  // half a section, from the edge up to the middle of the deck; the fourth number is the height over the edge
  const L = long / 2, section = ([u, w, y0, y1], s) => { const h = y1 - y0; return [[0, 0], [0.42, 0.2], [1, 0.58], [0.82, 0.84], [0.5, 1], [0, 1]].map(([x, y]) => [u * L, (y0 + y * h) * long, s * x * w * long, y * h * long]); };
  for (const s of [-1, 1]) { const Q = RIBS.map((r) => section(r, s)); for (let i = 0; i + 1 < Q.length; i++) for (let j = 0; j < 5; j++) { const a = Q[i][j], b = Q[i + 1][j], c = Q[i + 1][j + 1], d = Q[i][j + 1]; if (s > 0) quad(a, b, c, d); else quad(b, a, d, c); } for (const [S, e] of [[Q[0], -1], [Q.at(-1), 1]]) for (let j = 1; j < 5; j++) { if (s * e > 0) tri(S[0], S[j + 1], S[j]); else tri(S[0], S[j], S[j + 1]); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('aK', new THREE.Float32BufferAttribute(k, 1)); g.setIndex(ix);
  const body = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, uniforms: { ...U, uLit: { value: new THREE.Color(colour) }, uWarm: { value: new THREE.Color(warm) }, uFar: { value: new THREE.Vector2(...far) }, uLong: { value: long }, uShow: { value: 1 }, uFlash: { value: 0 }, ...uniforms },
    vertexShader: 'attribute float aK; varying float vK; varying vec3 vP, vN, vL; void main(){ vK = aK; vL = position; vN = mat3(modelMatrix) * normal; vec4 w = modelMatrix * vec4(position, 1.); vP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `${COMMON} varying float vK; varying vec3 vP, vN, vL; uniform vec3 uLit, uWarm; uniform vec2 uFar; uniform float uLong, uFlash, uShow;
      void main(){ vec3 n = normalize(vN), V = normalize(cameraPosition - vP); float D = length(cameraPosition - vP), h = vK / uLong, px = max(fwidth(vL.x), .01), a = abs(fract(vL.x / 38. + .5) - .5) * 38., seam = smoothstep(.9 + px, .9, a) * min(1., .9 / px);
        float py = max(fwidth(vK), .01), deck = smoothstep(.8 + py, .8, abs(fract(vK / 13. + .5) - .5) * 13.) * min(1., .8 / py), front = 1. - step(.35, abs(n.x)); seam = max(seam, deck * .7 * front);
        vec2 cell = vec2(floor(vL.x / 9.), floor(vK / 13.)), q = vec2(fract(vL.x / 9.) - .5, fract(vK / 13.) - .55) * vec2(9., 13.); float on = step(.86, h21(cell + 3.)) * step(.35, vn(cell * vec2(.09, .6) + 5.)) * front * step(13., vK) * step(500., uLong), pw = max(px, py), lamp = on * smoothstep(.6 + pw, .6, max(abs(q.x) * .4, abs(q.y))) * min(1., .9 / pw); // only on the great one: windows a metre high, one in ten, in groups
        float under = .25 + .75 * max(0., -n.y), side = .55 + .45 * abs(n.z);
        vec3 c = mix(uFog, uFogTop, .5) * (.34 + .30 * n.y) + vec3(.0012, .0019, .0024) * side;
        c += uLit * .20 * exp(-h * 95.) * side + uLit * .020 * exp(-h * 26.) * side; c += uWarm * under * exp(-h * 9.);
        c += uLit * .007 * spow(1. - abs(dot(n, V)), 3.);                    // its outline, against a sky that is as dark as it is
        c *= 1. - .5 * seam; float gap = vL.x / uLong * 2. + .175; c += uLit * .22 * smoothstep(.021, .017, abs(gap)); c += vec3(.75, .88, 1.) * lamp * .5; c += vec3(.62, .80, 1.) * uFlash * .085 * (.35 + .65 * max(0., n.y * .5 + .5 * abs(n.z)));
        gl_FragColor = vec4(c, smoothstep(uFar.y, uFar.x, D) * uShow); }` }));
  const E = []; for (let i = 0; i + 1 < RIBS.length; i++) if (RIBS[i + 1][0] - RIBS[i][0] > 0.05) E.push([[RIBS[i][0] * L, RIBS[i][2] * long, 0], [RIBS[i + 1][0] * L, RIBS[i + 1][2] * long, 0], long * 0.0056, colour, i < 2 || i > 13 ? 0.7 : 1.5]); // brightest along the straight part
  const edge = lineMesh(E, { haze: 0.35, far: [far[0], far[1]] }), group = new THREE.Group(); body.name = edge.name = 'glow'; body.renderOrder = low ? 0 : -0.5; group.add(body, edge); const a = body.material.uniforms, b = edge.material.uniforms; /* kept: as long as its shader is not there a mesh wears a stand-in (warm.js) */ return { group, show(k) { a.uShow.value = b.uPower.value = k; group.visible = k > 0.002; } };
}

export function bars({ x, z, r = 1000, y = 0, colour = '#bcd9ec', k = 0.02 }) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 520, 40, 1, true).translate(x, y + 260, z), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.BackSide, blending: THREE.AdditiveBlending, uniforms: { ...U, uC: { value: new THREE.Color(colour).multiplyScalar(k) }, uO: { value: new THREE.Vector4(x, z, r, y) } },
    vertexShader: 'varying vec3 vP; void main(){ vec4 w = modelMatrix * vec4(position, 1.); vP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `${COMMON} varying vec3 vP; uniform vec3 uC; uniform vec4 uO; void main(){ vec3 v = vP - cameraPosition; float e = v.y / length(v.xz), a = atan(v.x, v.z), in_ = smoothstep(.85, .5, length(cameraPosition.xz - uO.xy) / uO.z), sum = 0.; // by the angle over the horizon, so that they hang as far off as a sky
      for (int i = 0; i < 4; i++) { float f = float(i), at = .085 + .062 * f + .010 * sin(a * (1.3 + f * .4) + f * 2.1), w = .0065 + .0035 * f, n = vn(vec2(a * (2.1 + f * .5) + f * 17. + uTime * .002, f * 3.)), d = (e - at) / (w * (.5 + n)); sum += exp(-d * d * (d > 0. ? 1. : 5.)) * smoothstep(.38, .78, n) * (.62 + .38 * vn(vec2(a * 34. + f * 9., e * 260.))) * (1. - .16 * f); }
      gl_FragColor = vec4(uC * sum * in_ + (h21(gl_FragCoord.xy) - .5) / 600., 1.); }` })); m.name = 'glow'; m.renderOrder = -2; return m;
}
