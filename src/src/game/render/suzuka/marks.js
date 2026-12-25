// What you steer by at the circuit: the start gantry and the pits, the bridge over your own lap, the big wheel, the lights in the sky, the far shore.
import * as THREE from 'three';
import { main, map, SCENE, LAP_LENGTH, LOOKOUT, inWater, sample } from '../../track/circuit.js';
import { U } from '../lib.js';
import { quad, beam, box, cyl, mat, panel, rgb } from '../batch.js';
import { frame, strip } from './trackside.js';
import { makeWheel } from '../tokyo/kit/wheel.js';

const CONC = [0.13, 0.133, 0.145], DARK = [0.028, 0.029, 0.036], STEEL = [0.17, 0.175, 0.19], PAINT = [0.5, 0.5, 0.48], LIT = rgb('#ffe7c4', 0.75), COOL = rgb('#dfeaff', 0.8);
export function* buildMarks(ctx) { for (const f of [grid, pits, bridge, invitations, wheel, sky, shore]) { const work = f(ctx); if (work) yield* work; yield; } } // the long ones are steps themselves

/** paint on the road, and the gantry the race starts from */
function grid({ S, signs }) {
  const flat = (f, x0, x1, f0, f1, c) => quad(S.at(f.x, f.z), f.at(x0, 0.022, f0), f.at(x1, 0.022, f0), f.at(x1, 0.022, f1), f.at(x0, 0.022, f1), c, 0, false);
  const f = frame(0), w = f.wl; for (let i = 0; i < Math.floor((w * 2) / 0.7); i++) for (const j of [0, 1]) if ((i + j) % 2) flat(f, -w + i * 0.7, -w + i * 0.7 + 0.7, j * 0.7, j * 0.7 + 0.7, PAINT);
  for (let k = 0; k < 10; k++) { const q = frame(-12 - k * 9 + 2.9), x = k % 2 ? 2.6 : -2.6; flat(q, x - 1.35, x + 1.35, 0, 0.16, PAINT); for (const u of [-1.35, 1.25]) flat(q, x + u, x + u + 0.1, -1.4, 0, PAINT); }
  const g = frame(1), L = g.edge(-1) - 1, R = g.edge(1) + 0.8, b = S.at(g.x, g.z), red = rgb('#ff2f4e', 0.9);
  for (const x of [L, R]) { for (const d of [-0.7, 0.7]) beam(b, ...g.at(x, -1, d), ...g.at(x, 8.8, d), 0.3, STEEL); for (let y = 0; y < 8; y += 1.6) beam(b, ...g.at(x, y, -0.7), ...g.at(x, y + 1.6, 0.7), 0.14, STEEL); }
  for (const [y, d] of [[7.1, -0.7], [7.1, 0.7], [8.8, -0.7], [8.8, 0.7]]) beam(b, ...g.at(L, y, d), ...g.at(R, y, d), 0.24, STEEL);
  for (let x = L; x < R - 1; x += 1.7) beam(b, ...g.at(x, 7.1, -0.7), ...g.at(x + 1.7, 8.8, -0.7), 0.1, STEEL);
  panel(signs.G.at(g.x, g.z), signs.uv.title, ...g.at(0, 8.05, -0.95), 13.5, 1.55, g.h, 1.2); panel(signs.G.at(g.x, g.z), signs.uv.title, ...g.at(0, 8.05, 0.95), 13.5, 1.55, g.h + Math.PI, 1.2);
  for (const d of [-0.84, 0.84]) for (const y of [7.1, 9]) box(b, mat(...g.at((L + R) / 2, y, d), R - L, 0.09, 0.07, g.h), red, 0.5);
  const lamp = frame(-0.4); for (let k = 0; k < 3; k++) { box(b, mat(...lamp.at((k - 1) * 1.7, 6.35, 0.4), 0.95, 1.25, 0.5, g.h), DARK); beam(b, ...lamp.at((k - 1) * 1.7, 6.9, 0.4), ...lamp.at((k - 1) * 1.7, 7.2, 0.4), 0.12, STEEL); }
}

/** pit wall, pit lane, a building of open garages with glass above, race control at its end */
function* pits({ S, G, signs, atlas, taken, land, stat }) {
  const { from, to } = SCENE.pit, W = 13, n = Math.round((to - from) / 11); const F = []; for (let i = 0; i <= n; i++) F.push(frame(from + ((to - from) * i) / n));
  const wall = (f) => f.edge(1), team = ['#ff4d6d', '#ffd21a', '#3fe0d0', '#f4f2ff', '#ff8a3c', '#8fdc8a', '#5fbcff', '#c7a6ff'];
  for (let i = 0; i < n; i++) {
    if (i % 2) yield; const a = F[i], c = F[i + 1], b = S.at(a.x, a.z), xa = wall(a), xc = wall(c), face = (d0, y0, d1, y1, k, g = 0, sh = true) => quad(b, c.at(xc + d0, y0), a.at(xa + d0, y0), a.at(xa + d1, y1), c.at(xc + d1, y1), k, g, sh);
    face(0, -0.1, 0, 1.05, CONC); face(0, 1.05, 0.5, 1.05, CONC); face(-0.01, 0.8, -0.01, 0.9, rgb('#ff2f4e', 0.8), 0.45); face(0.5, 0, 0.5, 1.05, CONC);
    strip(signs.G.at(a.x, a.z), signs.uv[`ad${i % 12}`], [[c, a, 0.2], [c, a, 0.8]].map(([p, q, u]) => { const e = p.at(xc - 0.06, 0), k = q.at(xa - 0.06, 0); return e.map((v, n) => v + (k[n] - v) * u); }), 0.17, 0.6, 0.6);
    face(0.5, 0.02, W, 0.02, [0.036, 0.037, 0.043], 0, false); for (const d of [4.2, 8.4]) face(d, 0.035, d + 0.12, 0.035, PAINT, 0, false); // the lane
    if (i < 3 || i > n - 4) { face(W, 0.02, W + 20, -0.6, [0.03, 0.05, 0.022], 0, false); continue; }
    // garages: a lit box behind each door
    const col = rgb(team[(i >> 1) % 8], 0.8), D = W + 9; face(W, 0, W, 0.05, CONC); face(W + 0.01, 3.9, W, 4.7, [0.05, 0.051, 0.06]); face(W - 0.05, 4.35, W - 0.05, 4.55, col, 0.55);
    face(W, 0.03, D, 0.03, [0.16, 0.162, 0.17], 0, false); face(D, 0, D, 3.9, [0.3, 0.29, 0.28]); face(W + 0.2, 3.88, D, 3.86, COOL, 0.12); face(D - 0.05, 1.1, D - 0.05, 2.6, col, 0.04);
    { const p = [a.at(xa + W, 0), a.at(xa + D, 0), a.at(xa + D, 3.9), a.at(xa + W, 3.9)]; quad(b, ...p, [0.17, 0.17, 0.175]); box(b, mat(...a.at(xa + W, 2, 0), 0.5, 4, 0.5, a.h), CONC); }
    if (i % 2) { box(b, mat(...a.at(xa + W + 4.4, 0.62, 5), 4.4, 0.8, 1.8, a.h), col.map((v) => v * 0.35)); box(b, mat(...a.at(xa + W + 4.8, 1.1, 5), 2, 0.45, 1.5, a.h), DARK); } else box(b, mat(...a.at(xa + W + 7.8, 0.6, 4), 1, 1.2, 3, a.h), [0.3, 0.03, 0.03]);
    // two floors of glass over them, lit in places, a deck and a roof
    for (let k = 0; k < 2; k++) { const y = 4.7 + k * 3.5, on = (i * 7 + k * 5) % 5; face(W + 1.6 - k * 0.2, y, W + 1.6 - k * 0.2, y + 0.9, [0.07, 0.072, 0.082]); face(W + 1.7, y + 0.9, W + 1.7, y + 3.1, on < 3 ? LIT.map((v) => v * (0.34 + 0.16 * on)) : [0.02, 0.026, 0.04], on < 3 ? 0.05 : 0); face(W + 1.6, y + 3.1, W, y + 3.5, [0.12, 0.122, 0.134]); face(W, y, W + 1.7, y, [0.08, 0.08, 0.09], 0, false); }
    face(W - 1.5, 11.7, W + 16, 12.4, [0.15, 0.152, 0.166], 0, false); face(W - 1.5, 11.4, W - 1.5, 11.7, rgb('#ff2f4e', 1), 0.5); quad(b, a.at(xa + W + 15, -3), c.at(xc + W + 15, -3), c.at(xc + W + 15, 12.3), a.at(xa + W + 15, 12.3), [0.045, 0.046, 0.056]);
    if (i % 2 === 0) { const p = a.at(xa + W + 6, 0); taken.push([p[0], p[2], 24]); }
  }
  for (const [i, k] of [[3, 1], [n - 3, -1]]) { const a = F[i], x = wall(a); box(S.at(a.x, a.z), mat(...a.at(x + W + 8.2, 4.8, 0.2 * k), 13.6, 15.4, 0.5, a.h), [0.1, 0.102, 0.116]); }
  // round the car you choose in the menu: tyres in their blankets, a jack, a trolley and the board they hold out over the wall
  { const L = LOOKOUT.stage, b = S.at(L.x, L.z), c = Math.cos(L.h), s = Math.sin(L.h), at = (u, y, f) => [L.x + c * u + s * f, L.y + y + (L.g || 0) * f, L.z + s * u - c * f], put = (u, y, f, w, h, d, k, g = 0, t = 0) => box(b, mat(...at(u, y, f), w, h, d, L.h + t), k, g), RUB = [0.03, 0.03, 0.033], BAND = ['#ff2f4e', '#ffd21a', '#f4f2ff'];
    for (const [u, f, n] of [[5.2, 9.5, 4], [5.2, 10.35, 3], [5.15, 15, 4], [5.2, -9.5, 4], [5.1, -10.4, 4], [5.2, 21, 3]]) for (let t = 0; t < n; t++) { const p = at(u, t * 0.33, f); cyl(b, p[0], p[1] + 0.02, p[2], 0.31, 0.345, 0.05, 20, RUB); cyl(b, p[0], p[1] + 0.07, p[2], 0.345, 0.345, 0.2, 20, RUB); cyl(b, p[0], p[1] + 0.27, p[2], 0.345, 0.31, 0.05, 20, RUB); cyl(b, p[0], p[1] + 0.3, p[2], 0.25, 0.25, 0.025, 20, rgb(BAND[t % 3 === 2 ? 0 : 2], 0.5)); cyl(b, p[0], p[1] + 0.3, p[2], 0.2, 0.2, 0.032, 20, [0.13, 0.135, 0.15]); }
    for (const [u, f] of [[5, 12.6], [5.1, -13]]) { put(u, 0.62, f, 0.62, 0.86, 1.15, rgb('#ff2f4e', 0.42)); for (let i = 0; i < 4; i++) put(u - 0.32, 0.36 + i * 0.2, f, 0.02, 0.025, 1.0, [0.35, 0.36, 0.38]); put(u, 1.08, f, 0.68, 0.05, 1.22, [0.2, 0.205, 0.22]); for (const x of [-0.24, 0.24]) for (const z of [-0.45, 0.45]) put(u + x, 0.1, f + z, 0.1, 0.2, 0.18, RUB); }
    for (const f of [8, 17]) { put(-6.0, 1.75, f, 0.1, 0.1, 2.6, STEEL); for (const z of [-1.2, 1.2]) put(-6.0, 1.4, f + z, 0.08, 0.7, 0.08, STEEL); put(-6.0, 2.25, f, 0.09, 0.9, 1.5, DARK); put(-5.94, 2.25, f, 0.02, 0.7, 1.3, rgb('#ffd21a', 0.8), 0.2); }
  }
  // race control: a drum of glass on a stalk, and the figure tower everybody can read
  { const f = frame(-52), x = wall(f) + W + 9, p = f.at(x, 0), b = stat.at(p[0], p[2]); box(b, mat(...f.at(x, 11), 9, 26, 9, f.h), [0.1, 0.103, 0.117]); for (let k = 0; k < 3; k++) { cyl(b, p[0], p[1] + 17 + k * 3.4, p[2], 9.4, 9.8, 2.2, 22, LIT.map((v) => v * (0.5 + 0.2 * k)), 0.07); cyl(b, p[0], p[1] + 19.2 + k * 3.4, p[2], 10.6, 10.6, 1.2, 22, [0.13, 0.133, 0.147]); } cyl(b, p[0], p[1] + 27.3, p[2], 10.9, 10.9, 0.3, 22, rgb('#3fe0d0', 1), 0.5); beam(b, p[0], p[1] + 27, p[2], p[0], p[1] + 41, p[2], 0.4, STEEL); }
  { const f = frame(64), x = wall(f) + W + 5, p = f.at(x, 0), b = stat.at(p[0], p[2]); box(b, mat(...f.at(x, 21), 9.4, 44, 3, f.h), DARK); for (const [y, u, slot] of [[37, -2.1, 5], [37, 2.1, 1], [28.6, -2.1, 2], [28.6, 2.1, 3]]) signs.screen(...f.at(x + u, y, -1.6), 4.1, f.h, slot, 7.6); signs.screen(...f.at(x, 20.6, -1.6), 8.6, f.h, 4, 4.84); for (const u of [-4.8, 4.8]) box(b, mat(...f.at(x + u, 21, -1.4), 0.16, 43, 0.2, f.h), rgb('#ff2f4e', 1), 0.55); }
  void G; void atlas; void land;
}

/** the back straight goes over the road to the hairpin */
export function bridge({ S, signs, stat }) {
  const X = SCENE.cross, o = frame(X.over), u = frame(X.under), b = stat.at(X.x, X.z), wide = o.wl + 1.05, L = X.half + 7, steps = 10;
  for (let i = 0; i < steps; i++) { const p = frame(X.over - L + (2 * L * i) / steps), q = frame(X.over - L + (2 * L * (i + 1)) / steps); quad(b, p.at(wide, -0.95), p.at(-wide, -0.95), q.at(-wide, -0.95), q.at(wide, -0.95), [0.1, 0.102, 0.115], 0); for (const k of [-1, 1]) { const f = [p.at(k * wide, -0.95), q.at(k * wide, -0.95), q.at(k * wide, 0.95), p.at(k * wide, 0.95)]; quad(b, ...(k > 0 ? f : [f[1], f[0], f[3], f[2]]), CONC); } }
  // the walls that hold it up, run along the road below
  for (const k of [-1, 1]) { const x = u.edge(k) + k * 5.1; box(b, mat(...u.at(x, (X.y1 - X.y0) / 2 - 1.2, 0), 10, X.y1 - X.y0 + 1.1, 26, u.h), [0.115, 0.117, 0.13]); for (const d of [-13.05, 13.05]) box(b, mat(...u.at(u.edge(k) + k * 0.25, 2.6, d), 0.3, 5.4, 0.12, u.h), rgb('#3fe0d0', 1), 0.55); box(b, mat(...u.at(u.edge(k) - k * 0.02, 4.7, 0), 0.08, 0.14, 25, u.h), rgb('#3fe0d0', 0.9), 0.5); }
  for (const d of [-1, 1]) { // what you read as you go under: flat on the side of the bridge, not square to the road below, or its ends would come up through the deck
    const f = u.at(0, X.y1 - X.y0 + 0.08, (d * (wide + 0.2)) / Math.abs(Math.sin(o.h - u.h))), q = o.h + Math.PI / 2, h = Math.cos(q - u.h) * -d > 0 ? q : q + Math.PI; panel(signs.G.at(f[0], f[2]), signs.uv.title, ...f, 14.5, 1.65, h, 1.2); }
}

/** along the back straight: a row of screens that flick over together, and a white gate across the road */
function invitations({ S, stat, signs, land, taken }) {
  const { at } = map, X = SCENE.cross;
  const s0 = at.back.s0, L = at.back.s1 - s0; // six tall screens down one side, the same card on all of them
  for (let i = 0; i < 6; i++) { const f = frame(s0 + 26 + i * 44), side = i % 2 ? 1 : -1, x = f.edge(side) + side * 5, p = f.at(x, 6.4); if (land.out(p[0], p[2]) < 2 || Math.abs(f.s - X.over) < 60) continue; const h = f.h + side * 0.32, b = stat.at(p[0], p[2]); taken.push([p[0], p[2], 8]); signs.screen(p[0], p[1], p[2], 10, h); box(b, mat(p[0] + Math.sin(h) * 0.25, p[1], p[2] - Math.cos(h) * 0.25, 10.4, 6, 0.34, h), DARK); beam(b, p[0] + Math.sin(h) * 0.3, p[1] - 9, p[2] - Math.cos(h) * 0.3, p[0] + Math.sin(h) * 0.3, p[1] - 3, p[2] - Math.cos(h) * 0.3, 0.8, STEEL); }
  { // the gate: three frames of white light, one behind the other, and a number that only ever goes down
    const white = [0.95, 0.97, 1]; for (let k = 0; k < 3; k++) { const f = frame(s0 + L * 0.62 + k * 9), l = f.edge(-1) - 0.9, r = f.edge(1) + 0.9, b = S.at(f.x, f.z), H = 9.2; if (Math.abs(f.s - X.over) < 40) continue;
      for (const x of [l, r]) { box(b, mat(...f.at(x, H / 2 - 1), 0.62, H + 2, 0.5, f.h), DARK); box(b, mat(...f.at(x, H / 2, -0.27), 0.24, H, 0.08, f.h), white, 0.62); } box(b, mat(...f.at((l + r) / 2, H), r - l + 0.6, 0.62, 0.5, f.h), DARK); box(b, mat(...f.at((l + r) / 2, H, -0.27), r - l, 0.24, 0.08, f.h), white, 0.62);
      if (!k) { box(b, mat(...f.at(0, H - 1.95, 0), 6, 3.3, 0.3, f.h), DARK); for (const [u, slot] of [[-1.95, 1], [0.2, 2], [1.9, 3]]) signs.screen(...f.at(u, H - 1.95, -0.2), 1.6, f.h, slot, 2.95); } }
  }
}

/** the big wheel in the park behind the stand. Its light runs round, breathes out, turns like a fan */
function wheel({ add, land, ticks, taken, lite, phone }) {
  const { x, z, r } = SCENE.wheel, w = makeWheel({ radius: r, hub: r + 8, cabins: 32, turn: 200, colors: ['#ff2f4e', '#ffb52e', '#2fd3ff'], quality: lite || phone ? 'low' : 'mid', haze: 0.5 }); taken.push([x, z, 30]);
  w.group.position.set(x, land.at(x, z) - 0.4, z); w.group.rotation.y = -main.H[0] + 0.12; w.group.traverse((o) => (o.frustumCulled = false)); add(w.group); ticks.push((dt, clock) => w.update(clock, dt));
}

/** beams that stand over the stands, white and cold, and lean about slowly */
function sky({ add, ticks, stands }) {
  const g = new THREE.CylinderGeometry(7, 0.7, 260, 12, 1, true).translate(0, 130, 0), M = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { ...U }, vertexShader: 'varying vec3 vN, vV; varying float vY; varying vec3 vC; void main(){ vec4 w = modelMatrix * instanceMatrix * vec4(position, 1.); vN = normalize(mat3(modelMatrix * instanceMatrix) * normal); vV = normalize(cameraPosition - w.xyz); vY = position.y / 260.; vC = instanceColor; gl_Position = projectionMatrix * viewMatrix * w; }', fragmentShader: 'varying vec3 vN, vV, vC; varying float vY; void main(){ float f = pow(abs(dot(normalize(vN), normalize(vV))), 2.5); gl_FragColor = vec4(vC * f * pow(max(0., 1. - vY), 1.7) * smoothstep(0., .01, vY) * .3, 1.); }' });
  const src = stands.filter((q) => q.beams).flatMap((q) => [q.first, q.last].map((f) => f.p(q.D, q.top))), im = new THREE.InstancedMesh(g, M, src.length), m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1), c = new THREE.Color();
  src.forEach((_, i) => im.setColorAt(i, c.set(i % 2 ? '#ff1c30' : '#dfe8ff'))); im.frustumCulled = false; add(im, { mirror: false });
  ticks.push((dt, clock) => { src.forEach((p, i) => im.setMatrixAt(i, m.compose(v.set(...p), q.setFromEuler(e.set(Math.sin(clock * 0.13 + i * 1.7) * 0.22, 0, Math.cos(clock * 0.11 + i * 2.3) * 0.22)), one))); im.instanceMatrix.needsUpdate = true; });
}

/** a small town on the flat, chimneys along the water, ridges to the west */
function* shore({ L, tower, r, lights, land, taken, lite }) {
  void taken; for (let k = 0, n = 0; k < 1500 && n < (lite ? 60 : 150); k++) { if (k % 40 === 39) yield; const x = 560 + r() * 760, z = -700 + r() * 1900; if (inWater(x, z) || inWater(x + 60, z) || land.out(x, z) < 210 || land.wild(x, z) > -1) continue; tower(x, z, 14 + r() * 22, 12 + r() * 14, 6 + r() * r() * 34, r() * 3, [1, 2, 3][(r() * 3) | 0], 0.7, { plain: true }); n++; }
  for (let i = 0; i < 9; i++) { yield; const x = 1330 - i * 22 + r() * 30, z = 40 + i * 62, h = 46 + r() * 56, b = L.at(x, z); cyl(b, x, -2, z, 2.6, 1.7, h, 10, [0.16, 0.16, 0.175]); for (let y = 12; y < h; y += 12) cyl(b, x, y, z, 2.6, 2.6, 0.5, 10, rgb('#ffd8a0', 0.8), 0.3); lights.push([x, h, z, i % 2 ? 1 : 3], [x + 14, 9, z + 9, 2], [x - 16, 6, z - 12, 4]); }
  for (const [d, hi, c, sd] of [[2500, 210, [0.02, 0.024, 0.04], 1], [3100, 330, [0.028, 0.034, 0.058], 5]]) { yield; let p = null; for (let a = 175; a <= 372; a += 2.2) { const t = (a * Math.PI) / 180, e = Math.sin(((a - 175) / 197) * Math.PI), y = hi * (0.25 + 0.75 * e) * (0.62 + 0.2 * Math.sin(a * 0.13 + sd) + 0.12 * Math.sin(a * 0.41 + sd * 2) + 0.06 * Math.sin(a * 1.1)), q = [-400 + Math.sin(t) * d, y * Math.min(1, e * 3), 100 - Math.cos(t) * d]; if (p) quad(L.at(0, 0), [p[0], -30, p[2]], [q[0], -30, q[2]], q, p, c, 0, false); p = q; } }
  void sample; void map; void LAP_LENGTH;
}
