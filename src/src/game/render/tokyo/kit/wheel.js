// Two things for the skyline. The big wheel by the bay: a hundred metres of rim, sixty cabins, and light that sweeps round it.
// The pale broadcast tower: 634 m of white lattice, three-cornered at the foot and round by the time it reaches its decks.
import * as THREE from 'three';
import { Beams, Solids, Lamps, part, rgb, ring, smooth, ramp, mix, clamp } from './marks-lib.js';
import { finish } from '../../batch.js';

// the light pattern. vK.x = angle (0..1 turns), vK.y = radius (0 hub .. 1 rim). Four scenes, each a few seconds, one melting into the next
const SHOW = /* glsl */ `
vec3 hue(float h){ return clamp(abs(fract(h + vec3(0., .667, .333)) * 6. - 3.) - 1., 0., 1.); }
vec3 show(float a, float r, float t){
  float sc = floor(t / 7.), f = fract(t / 7.), k = smoothstep(.88, 1., f); vec3 o = vec3(0.);
  for (int i = 0; i < 2; i++) { float n = mod(sc + float(i), 4.); vec3 c;
    if (n < .5) { float w = fract(a - t * .11); c = mix(uA, uB, r) * (.1 + 1.25 * spow(w, 3.)); }                         // a bright arm swings round and trails off
    else if (n < 1.5) { float w = fract(r * 1.4 - t * .5); c = mix(uB, uC, smoothstep(.2, .8, r)) * (.12 + 1.1 * smoothstep(.0, .25, w) * smoothstep(.75, .25, w)); } // rings run outward
    else if (n < 2.5) { float w = fract(a * 6. + r * .55 - t * .22); c = (w < .5 ? uA : uC) * (.15 + .95 * smoothstep(0., .1, w) * smoothstep(.5, .4, mod(w, .5))); } // a pinwheel
    else { c = hue(a + r * .25 - t * .06) * vec3(1., .8, 1.) * (.45 + .4 * sin(r * 14. - t * 3.)); }                     // the whole colour circle
    o += c * (i == 0 ? 1. - k : k); }
  return o;
}`;

/**
 * radius of the rim, hub height, number of cabins. The wheel's face looks to +z. turn: seconds for one round (a real one takes sixteen minutes).
 * colors: three for the light show. Call update(t).
 */
export function makeWheel({ radius = 50, hub = 62, cabins = 60, turn = 480, colors = ['#ff3d6e', '#ffc24a', '#2fd3ff'], light = 1, quality = 'high', haze = 0.42 } = {}) {
  const q = quality === 'high' ? 3 : quality === 'mid' ? 2 : 1, R = radius, white = [0.62, 0.64, 0.66], N = q === 1 ? 30 : 60, uSpin = { value: 0 };
  const B = new Beams(), L = new Lamps(), P = (a, r, z) => [Math.sin(a) * r, Math.cos(a) * r, z], T = Math.PI * 2;
  // in the wheel's own frame, hub at the origin: spokes with a tube of light on both faces, a boxed rim
  const lamp = (a0, r0, a1, r1, z, w, g, n = 1) => { for (let i = 0; i < n; i++) { const u = i / n, v = (i + 1) / n, ra = mix(r0, r1, u), rb = mix(r0, r1, v), aa = mix(a0, a1, u), ab = mix(a0, a1, v); B.add(P(aa, ra, z), P(ab, rb, z), w, [1, 1, 1], { glow: g, k: (aa + ab) / 2 / T, s: (ra + rb) / 2 / R }); } };
  for (let i = 0; i < N; i++) {
    const a = (i / N) * T, b = ((i + 1) / N) * T, m = (a + b) / 2;
    for (const z of q === 1 ? [0] : [-1.7, 1.7]) {
      B.add(P(a, R, z), P(b, R, z), 0.42, white, { flood: 0.5 }); B.add(P(a, R - 4.2, z), P(b, R - 4.2, z), 0.36, white, { flood: 0.5 });
      if (q > 1) { B.add(P(a, R - 4.2, z), P(m, R, z), 0.16, white, { flood: 0.45 }); B.add(P(m, R, z), P(b, R - 4.2, z), 0.16, white, { flood: 0.45 }); }
      lamp(a, R + 0.1, b, R + 0.1, z * 1.12, 0.34, 2.2 * light, q === 3 ? 2 : 1); lamp(a, R - 4.3, b, R - 4.3, z * 1.12, 0.24, 1.8 * light);
    }
    if (q > 1) { B.add(P(a, R, -1.7), P(a, R, 1.7), 0.2, white, { flood: 0.4 }); B.add(P(a, R - 4.2, -1.7), P(b, R - 4.2, 1.7), 0.14, white, { flood: 0.4 }); }
    if (i % (q === 1 ? 1 : 2) === 0) for (const z of q === 1 ? [0] : [-1, 1]) { // spokes lean in to the ends of the hub
      B.add(P(a, 2.4, z * 5.2), P(a, R - 4.2, z * 1.7), 0.12, white, { flood: 0.4 });
      const n = q === 1 ? 5 : 11; for (let k = 0; k < n; k++) { const u = (k + 0.08) / n, v = (k + 0.92) / n, r0 = mix(5, R - 5, u), r1 = mix(5, R - 5, v), zz = (r) => mix(5.2, 1.7, r / (R - 4.2)) * z * 1.03; B.add(P(a, r0, zz(r0)), P(a, r1, zz(r1)), 0.3, [1, 1, 1], { glow: 2 * light, k: a / T, s: (r0 + r1) / 2 / R }); }
    }
    if (q > 1 && i % 2 === 0) for (const rr of [0.36, 0.64]) lamp(a, R * rr, a + (2 / N) * T, R * rr, mix(5.2, 1.7, rr) , 0.14, 1.2 * light);
  }
  const uni = { uA: { value: new THREE.Color(colors[0]) }, uB: { value: new THREE.Color(colors[1]) }, uC: { value: new THREE.Color(colors[2]) }, uSpin };
  const m = { haze, flood: [0.8 * light, 0.84 * light, 0.95 * light], floodDir: [0.2, -0.8, 0.5] }, soft = q === 1;
  const wheel = B.mesh({ ...m, soft, ribbon: q === 1, head: 'uniform vec3 uA, uB, uC; uniform float uSpin;' + SHOW, pattern: 'glowC = show(fract(vK.x + uSpin / 6.28318), vK.y, uTime) * -vC.a;', uniforms: uni, key: 'wheel' + colors.join() });
  const turnG = new THREE.Group(); turnG.position.y = hub; turnG.add(wheel);

  // the legs, the hub, the station underneath
  const F = new Beams(), S = new Solids();
  for (const z of [-1, 1]) { for (const x of [-1, 1]) { F.add([x * R * 0.42, 0, z * 13], [x * 1.4, hub, z * 6.6], 2, white, { flood: 0.75 }); if (q > 1) lampLine(F, [x * R * 0.42, 6, z * 13 + z * 1.05], [x * 1.4, hub, z * 6.6 + z * 1.05], 10); } F.add([-R * 0.21, hub * 0.5, z * 9.8], [R * 0.21, hub * 0.5, z * 9.8], 0.9, white, { flood: 0.6 }); }
  function lampLine(b, p, r, n) { for (let i = 0; i < n; i++) { const at = (u) => [mix(p[0], r[0], u), mix(p[1], r[1], u), mix(p[2], r[2], u)]; b.add(at((i + 0.1) / n), at((i + 0.9) / n), 0.2, rgb('#9fd8ff'), { glow: 1.1 * light }); } }
  { const oc = ring(12, 2.6); for (let k = 0; k < 12; k++) { const a = oc[k], b = oc[(k + 1) % 12]; S.quad([a[0], hub + a[1], 8.2], [a[0], hub + a[1], -8.2], [b[0], hub + b[1], -8.2], [b[0], hub + b[1], 8.2], white, 0.7); for (const z of [-1, 1]) { const c = [0, hub, z * 8.2], p = [a[0], hub + a[1], z * 8.2], r = [b[0], hub + b[1], z * 8.2]; if (z > 0) S.quad(c, r, p, c, rgb('#ffd9a0'), -0.62); else S.quad(c, p, r, c, rgb('#ffd9a0'), -0.62); } } }
  const box = (x, y, z, w, h, d, o) => { const A = [[x - w / 2, z + d / 2], [x + w / 2, z + d / 2], [x + w / 2, z - d / 2], [x - w / 2, z - d / 2]]; S.wall(A, y, A, y + h, ...o); return A; };
  box(0, 0, 0, 44, 4.6, 24, [[1, 0.84, 0.6], -0.9, { mode: 1, seed: 5 }]); S.cap(box(0, 4.6, 0, 48, 1.1, 28, [[0.5, 0.5, 0.52], 0.8]), 5.7, [0.3, 0.3, 0.32], 0.5); S.cap([[-24, 14], [24, 14], [24, -14], [-24, -14]], 4.6, [0.5, 0.5, 0.52], 0.8, false);
  L.add(0, hub, 9, 16, [0.5, 0.42, 0.3]); L.add(0, hub, 0, R * 3, [0.05, 0.035, 0.05]); L.add(0, hub + R + 4, 0, 5, [2.4, 0.08, 0.05], 0.01);

  // the cabins hang level however far the wheel has turned
  const C = new Solids(), c0 = ring(8, 1.05), c1 = ring(8, 1.28), wall = [0.75, 0.76, 0.78];
  C.wall(c0, -3.3, c1, -2.6, wall, 0.8); C.wall(c1, -2.6, c1, -1.45, [1, 0.88, 0.68], -0.95, { mode: 4 }); C.wall(c1, -1.45, ring(8, 0.7), -0.95, wall, 0.6); C.cap(ring(8, 0.7), -0.95, wall, 0.5); C.cap(c0, -3.3, wall, 1, false); if (q > 1) C.box(0, -0.5, 0, 0.2, 1, 2.6, wall, 0.6);
  const TINT = ['#e8483c', '#f0a030', '#f0e0c0', '#38a0c8', '#6a58c0', '#40a870'].map((h) => rgb(h));
  const cab = C.instanced(cabins, { ...m, uniforms: { uTint: { value: TINT.map((t) => new THREE.Vector3(...t)) } }, key: 'cabin', head: 'uniform vec3 uTint[6];', look: `if (mode < .5) { int i = int(mod(vI, 6.)); vec3 t = uTint[0]; for (int k = 1; k < 6; k++) if (k == i) t = uTint[k]; col *= t * 1.3; } if (mode > 3.5) { float hs = h21(vec2(vI, floor(vU.w + .5))); col = vC.rgb * (.35 + .5 * vU.y) * step(hs, .8) + vec3(.03, .035, .05); if (hs < .3) col *= 1. - .8 * step(abs(fract(vU.x) - .5), .22) * step(vU.y, .6); }` });
  const M = new THREE.Matrix4();
  const update = (t) => { const s = (t / turn) * T; uSpin.value = s; turnG.rotation.z = -s; for (let i = 0; i < cabins; i++) { const a = (i / cabins) * T + s; M.makeTranslation(Math.sin(a) * (R + 0.9), hub + Math.cos(a) * (R + 0.9), 0); cab.setMatrixAt(i, M); } cab.instanceMatrix.needsUpdate = true; };
  const p = part('big-wheel', [F.mesh({ ...m, soft }), S.mesh(m), cab, L.mesh({ haze, gain: light })], { update, extra: { radius: R, height: hub + R } });
  p.group.add(turnG); p.stats.draws++; p.stats.tris += wheel.userData.tris; const free = p.dispose; p.dispose = () => { free(); wheel.userData.free(); }; update(0); return p;
}

/**
 * The tall pale tower for the far skyline. height scales everything. color: the light of the evening on its core, and accent on the ring round each deck.
 */
export const makeBroadcastTower = (o) => finish(broadcastSteps(o));
export function* broadcastSteps({ height = 634, color = '#9fc4ff', accent = '#e8f0ff', light = 1, quality = 'high', lod = true, haze = 0.26 } = {}) {
  const K = height / 634, Rf = smooth([[0, 29], [40, 26], [100, 22.6], [200, 18.2], [300, 14.6], [375, 12]]), pale = [0.62, 0.68, 0.74];
  const flood = ramp([[0, 1.3], [60, 0.95], [200, 0.62], [340, 0.75], [374, 0.9], [380, 0.4], [440, 0.7], [470, 0.45], [634, 0.3]]);
  /** the plan: a triangle with soft corners at the ground, a circle from 300 m up */
  const at = (u, y, k = 1) => { const a = u * Math.PI * 2, round = clamp(y / 300, 0, 1) ** 0.75, s = Math.PI / 3, w = ((((a + s) % (2 * s)) + 2 * s) % (2 * s)) - s, tri = Math.cos(s) / Math.cos(w), r = Rf(y) * k * mix(tri * 1.36, 1, Math.max(round, 0)); return [Math.sin(a) * r * K, y * K, Math.cos(a) * r * K]; };
  const lattice = function* (q) {
    const B = new Beams(), fat = q === 1 ? 1.7 : q === 2 ? 1.15 : 1, add = (p, r, w, f = 1) => B.add(p, r, w * K * fat, pale, { flood: flood((p[1] + r[1]) / 2 / K) * f });
    const n = q === 3 ? 24 : q === 2 ? 18 : 12, rows = q === 3 ? 34 : q === 2 ? 24 : 13, H = 345;
    const Y = (i) => H * (i / rows) ** 0.93;
    for (let i = 0; i < rows; i++) for (let k = 0; k < n; k++) { // crossed pipes, hoops between
      if (!k && i % 6 === 5) yield;
      const y0 = Y(i), y1 = Y(i + 1), a = k / n, b = (k + 1) / n;
      if ((i + k) % 2 === 0 || q === 1) add(at(a, y0), at(b, y1), 0.85); if ((i + k) % 2 || q === 1) add(at(b, y0), at(a, y1), 0.85);
      if (q === 3 || i % 2 === 0) add(at(a, y0), at(b, y0), 0.6, 0.9); if (q === 3 && k % 2 === 0) add(at(a, y0), at(a, y1), 0.7, 0.9);
    }
    for (let k = 0; k < 3; k++) for (let i = 0; i < 12; i++) for (const o of [-0.035, 0, 0.035]) add(at(k / 3 + 1 / 6 + o * (1 - i / 13), i * 12), at(k / 3 + 1 / 6 + o * (1 - (i + 1) / 13), i * 12 + 12), 1.8, 1.15); // the three great feet
    for (let i = 0; i < 24; i++) { const y0 = 375 + i * 3, y1 = y0 + 3; if (q === 1 && i % 2) continue; for (let k = 0; k < 10; k++) { const p = (kk, y) => { const a = (kk / 10) * Math.PI * 2, r = mix(7.6, 6.6, (y - 375) / 72); return [Math.sin(a) * r * K, y * K, Math.cos(a) * r * K]; }; add(p(k, y0), p(k + (i % 2 ? 1 : -1), q === 1 ? y1 + 3 : y1), 0.5); if (q === 3) add(p(k, y0), p(k + 1, y0), 0.3); } } // between the decks
    for (let y = 470; y < 497; y += 4.5) for (let k = 0; k < 8; k++) { const p = (kk, yy) => { const a = (kk / 8) * Math.PI * 2; return [Math.sin(a) * 4.6 * K, yy * K, Math.cos(a) * 4.6 * K]; }; add(p(k, y), p(k + 1, y + 4.5), 0.4); add(p(k + 1, y), p(k, y + 4.5), 0.4); }
    // rings of light round the decks, and the core lit through the mesh
    const hoop = (r, y, w, c, g) => { const m = 36; for (let k = 0; k < m; k++) { const p = (kk) => { const a = (kk / m) * Math.PI * 2; return [Math.sin(a) * r * K, y * K, Math.cos(a) * r * K]; }; B.add(p(k), p(k + 1), w * K, c, { glow: g * light, k: k / m }); } };
    hoop(20.6, 347.5, 0.9, rgb(accent), 1.7); hoop(17.6, 372.5, 0.7, rgb(accent), 1.5); hoop(12.4, 454.5, 0.8, rgb(accent), 1.7);
    for (let i = 0; i < 26; i++) B.add([0, (i * 13 + 4) * K, 0], [0, (i * 13 + 15) * K, 0], 7.4 * K, rgb(color), { glow: (0.8 - 0.45 * (i / 26)) * light });
    return B;
  };
  const solids = () => {
    const S = new Solids(), r = (n, v) => ring(n, v * K), n = 24, W = [0.6, 0.65, 0.7], g = [1, 0.93, 0.8], y = (v) => v * K;
    const deck = (P) => { for (let i = 0; i < P.length - 1; i++) { const [r0, y0, glass] = P[i], [r1, y1] = P[i + 1]; S.wall(r(n, r0), y(y0), r(n, r1), y(y1), glass ? g : W, glass ? -1.1 * light : 0.75, glass ? { mode: 1, seed: i } : {}); } S.cap(r(n, P[P.length - 1][0]), y(P[P.length - 1][1]), W, 0.4); };
    deck([[11.5, 336], [20, 348], [20.4, 349, 1], [20, 353], [19.6, 354.4, 1], [18.8, 359], [18.4, 360.5, 1], [17.4, 366], [17, 367], [17, 374], [8, 377]]);
    deck([[7, 440], [11.6, 446], [11.9, 447, 1], [12.2, 451.5], [12.2, 455], [6, 459]]); deck([[4.2, 459], [4.2, 497]]); deck([[2.6, 497], [2.4, 560]]); deck([[1.8, 560], [1.6, 612]]); deck([[2.8, 612], [2.8, 622], [0.7, 624], [0.6, 634]]);
    return S;
  };
  const lamps = () => { const L = new Lamps(), k = (h, s) => rgb(h).map((v) => v * s), red = [2.4, 0.08, 0.05]; L.add(0, 180 * K, 0, 330 * K, k(color, 0.03)); L.add(0, 356 * K, 0, 110 * K, k(accent, 0.07)); L.add(0, 450 * K, 0, 70 * K, k(accent, 0.06)); L.add(0, 30 * K, 0, 130 * K, k(color, 0.07)); for (const [y, r] of [[634, 0], [560, 2.6], [497, 4.6], [459, 9], [376, 17], [250, 18], [140, 23]]) for (const a of r ? [0.3, 2.4, 4.5] : [0]) L.add(Math.sin(a) * r * K, y * K, Math.cos(a) * r * K, 7 * K, red, y % 4 ? 0.5 : 0.01); return L; };
  const m = { haze, flood: rgb(color).map((v, i) => (v * 0.75 + 0.35) * 0.95 * light * [1, 1, 1][i]), floodDir: [0.15, -0.9, 0.4] }, top = quality === 'high' ? 3 : quality === 'mid' ? 2 : 1;
  const level = function* (q) { const B = yield* lattice(q); yield; const l = [B.mesh({ ...m, ribbon: q < 3, soft: quality === 'low' })]; yield; l.push(solids().mesh(m)); yield; l.push(lamps().mesh({ haze, gain: light })); yield; return l; }, levels = [];
  const L = [[0, 3], [900, 2], [2000, 1]].filter(([, q]) => q <= top).map(([d, q], i) => [i ? d * K : 0, q]);
  for (const [d, q] of lod ? L : L.slice(0, 1)) levels.push([d, yield* level(q)]);
  return part('broadcast-tower', [], { levels, extra: { height } });
}
