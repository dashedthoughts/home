// The old plain: squares, right angles, nothing else. Flat blue bodies in three steps of brightness, thick pale lines along every edge, a fine still grain as on an old tube.
//   const o = old({ part, M, low });  o.group · o.slab(i, 0..1) the slab outside right angle i (0, 1, 2 in the order of the road): 0 = only its outline, 1 = all of it white · o.sink(0..1) all lines down to four tenths · o.update(dt) · o.dispose()
// Reads: stuff.js.
import * as THREE from 'three';
import { COMMON, U } from '../lib.js';
import { bodies, lineMesh, solidStuff, Solid, glow, rnd, free, KIND } from './stuff.js';

const LINE = '#5f93ff', WHITE = '#f4faff', box4 = (a, b, c, d) => [[a, d], [b, d], [b, c], [a, c]];

export function old({ part, low = false }) {
  const own = { uSink: { value: 0 }, uTide: { value: 0 } }, group = new THREE.Group(), L = [], slabs = part.solids.filter((q) => q.kind === 'rush' && q.poly.some((v, i) => { const w = q.poly[(i + 1) % 4]; return Math.hypot(v[0] - w[0], v[1] - w[1]) > 20; })), cubes = part.solids.filter((q) => q.kind === 'block'), y = Math.min(...cubes.map((q) => q.y0)) + 0.3; group.name = 'old';
  /** a box with all twelve edges lit, but for those that lie inside another one. e: which of them (top, foot, uprights) */
  const cube = (S, a, b, c, d, lo, hi, e = 'tu') => { const P = box4(a, b, c, d); S.prism({ poly: P, y0: lo, y1: hi, kind: KIND.blue, foot: y, seed: 0.5, base: lo > y + 1 }); for (let i = 0; i < 4; i++) { const p = P[i], q = P[(i + 1) % 4]; if (e.includes('t')) L.push([[p[0], hi + 0.05, p[1]], [q[0], hi + 0.05, q[1]], 0.42, LINE, 1.2]); if (e.includes('b')) L.push([[p[0], lo - 0.05, p[1]], [q[0], lo - 0.05, q[1]], 0.42, LINE, 1.2]); if (e.includes('u')) L.push([[p[0], lo, p[1]], [p[0], hi, p[1]], 0.42, LINE, 1.2]); } };
  const S = bodies(part, (q, i, S) => {
    if (slabs.includes(q)) return true; if (q.kind !== 'block') return false; const xs = q.poly.map((v) => v[0]), zs = q.poly.map((v) => v[1]), a = Math.min(...xs), b = Math.max(...xs), c = Math.min(...zs), d = Math.max(...zs), h = q.y1 - y, m = (a + b) / 2, n = (c + d) / 2, k = Math.floor(rnd(i * 3.3 + 1) * 5.999), g = 8;
    if (h < 12 || low) cube(S, a, b, c, d, q.y0, q.y1);                                                                                                                     // plain
    else if (k < 2) { cube(S, a, b, c, d, q.y0, y + h * 0.4); cube(S, a + g, b - g, c + g, d - g, y + h * 0.4, y + h * 0.75); cube(S, a + 2 * g, b - 2 * g, c + 2 * g, d - 2 * g, y + h * 0.75, y + h * 1.1); } // steps
    else if (k === 2) { cube(S, a, a + 12, c, d, q.y0, q.y1, 'u'); cube(S, b - 12, b, c, d, q.y0, q.y1, 'u'); cube(S, a, b, c, d, q.y1 - 0.01, q.y1 + 6, 'tbu'); }              // two walls and a lid: a square gate
    else if (k === 3) { cube(S, a, m, c, n, q.y0, y + h * 1.25); cube(S, m, b, c, n, q.y0, y + h * 0.6); cube(S, a, m, n, d, q.y0, y + h * 0.85); cube(S, m, b, n, d, q.y0, y + h * 0.3); }     // four quarters, four heights
    else if (k === 4) { cube(S, a, b, c, d, q.y0, y + h * 0.55); cube(S, a + 4, a + 16, c + 4, c + 16, y + h * 0.55, y + h * 1.3); }                                              // flat, with a tower on one corner
    else cube(S, a, b, c, d, q.y0, q.y1);
    return true; });
  for (const q of part.solids) if (q.kind === 'rush' && !slabs.includes(q)) for (const v of q.poly) L.push([[v[0], q.y1 - 1.6, v[1]], [v[0], q.y1 + 0.05, v[1]], 0.09, LINE, 0.8]); // the cubes at the road
  for (const l of part.lines) if (l[2] < 0.35 || l[2] > 0.45) L.push(l); // the thick edges are drawn anew, on the shapes that stand there now
  const M = solidStuff({ lit: '#3f7dff', haze: 0.7, mist: [0.05, 26, 420] }); M.fragmentShader = M.fragmentShader.replace('gl_FragColor = vec4(landmark(', 'vec2 cell_ = floor(gl_FragCoord.xy / 2.); col *= .9 + .2 * h21(cell_); gl_FragColor = vec4(landmark('); const dark = new THREE.Mesh(S.geometry(), M); dark.name = 'dark'; group.add(dark);
  const white = slabs.map((q, i) => { const P = q.poly, T = q.y1 + 0.05, tag = i + 1; for (let k = 0; k < 4; k++) { const p = P[k], v = P[(k + 1) % 4]; L.push([[p[0], T, p[1]], [v[0], T, v[1]], 0.42, WHITE, 1.4, tag], [[p[0], y, p[1]], [p[0], T, p[1]], 0.42, WHITE, 1.4, tag]); }
    const s = new Solid(); s.prism({ poly: P, y0: q.y0, y1: q.y1, kind: KIND.blue, seed: 0.5 }); const m = new THREE.Mesh(s.geometry(), new THREE.ShaderMaterial({ uniforms: { ...U, uK: { value: 0 } }, vertexShader: 'attribute vec4 aK; varying vec3 vP; varying vec4 vK; void main(){ vK = aK; vec4 w = modelMatrix * vec4(position, 1.); vP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
      fragmentShader: `${COMMON} varying vec3 vP; varying vec4 vK; uniform float uK; void main(){ float up = smoothstep(uK * 1.3 - .06, uK * 1.3 - .3, clamp(vK.y / 9.3, 0., 1.)) * step(.001, uK), edge = exp(-sq((clamp(vK.y / 9.3, 0., 1.) - uK * 1.3) * 9.)) * step(.001, uK) * step(uK, .999); vec3 c = mix(vec3(.0025, .010, .05) * (.9 + .2 * h21(floor(gl_FragCoord.xy / 2.))), vec3(.93, .97, 1.) * 1.02, max(up, step(.999, uK))) + vec3(.6, .8, 1.) * edge; gl_FragColor = vec4(landmark(c, vP, .35), 1.); }` })); m.name = 'dark'; group.add(m); return m.material.uniforms.uK; }); // it fills from the foot up
  const lines = lineMesh(L, { haze: 0.5, far: [900, 1300], uniforms: own, head: 'uniform float uSink, uTide;', paint: 'c *= (1. - .6 * uSink) * (1. - .04 * step(.5, fract(uTide * 8.)) * step(vTag, .5));' }); group.add(lines); // a breath of four in a hundred, as on an old tube
  const G = glow({ x: 0, z: 620, r: [680, 440], y: -20, high: 260, colour: '#2f5cff', k: 0.085 }); G.name = 'glow'; group.add(G);
  return { group, slab(i, k) { if (white[i]) white[i].value = k; }, sink(k) { own.uSink.value = k; }, update(dt) { own.uTide.value = (own.uTide.value + dt) % 3600; }, dispose() { free(group); } };
}
