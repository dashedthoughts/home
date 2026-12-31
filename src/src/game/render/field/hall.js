// The hall: fifty-two pointed ribs one behind the other, a ridge of light over them, light that falls between them like water, and twenty-four white threads over the road.
//   const h = hall({ part, M, low });  h.group · h.cut(i) a wheel has gone through thread i (0..23, in the order of the road): its lowest three metres fall as light · h.cut(-1) all of them hang again
//   h.update(dt, S)  S.d = where the rider is: the ribs grow brighter ahead of him and go to sleep behind him, slowly enough for the eye · h.dispose()
// Reads: stuff.js.
import * as THREE from 'three';
import { bodies, solidStuff, lineMesh, glow, rnd, free, kindOf, KIND } from './stuff.js';
import { sample } from '../../track/build.js';
import { THREADS } from '../../light.js';

const N = 24, STEP = 12, GREEN = '#63ffb0', WHITE = '#f4faff', add = (a, b, k = 1) => a.map((v, i) => v + b[i] * k), sub = (a, b) => a.map((v, i) => v - b[i]);

export function hall({ part, M, low = false }) {
  const own = { uTide: { value: 0 }, uAt: { value: -1e4 }, uCut: { value: new Float32Array(N).fill(-1) }, uWide: { value: 0 }, uGo: { value: (M.SCENE?.threads || Array.from({ length: N }, () => ({ s: 0, x: 0 }))).map((q) => { const p = sample(M.main, q.s, {}) || {}, by = q.x * (THREADS.wide - 1); return new THREE.Vector2(Math.cos(p.h) * by, Math.sin(p.h) * by); }) } /* they hang further out in the second lap */ }, group = new THREE.Group(), L = [], S = bodies({ solids: part.solids, quads: part.quads.filter((q) => q.kind !== 'rib') }); group.name = 'hall';
  // the ribs. Four faces to a piece, eight pieces to a side, in the order the plan wrote them: the inner one, the outer one, and the two that look along the road
  const ribs = part.quads.filter((q) => q.kind === 'rib'), n = ribs.length / 64, LAMP = [0.85, 0.03, [0.62, 0.62, 0.02, 0.02], [0.02, 0.02, 0.62, 0.62]]; ribs.forEach((q, i) => S.face(q.p, { kind: kindOf(q.c), seed: rnd((i >> 6) + 0.2), foot: q.p[0][1] - 40, lamp: LAMP[i % 4], along: (i >> 2) % 8 * 5 }));
  const outer = (rib, side, piece) => ribs[rib * 64 + side * 32 + piece * 4 + 1].p, inner = (rib, side, piece) => ribs[rib * 64 + side * 32 + piece * 4].p, mid = (P) => P.reduce((a, v) => add(a, v, 1 / P.length), [0, 0, 0]);
  // what ties them together: a beam over the ridge, three along each side. Under the ridge one long line of light
  const beam = (a, b, up, out, h, w, lamp) => { const q = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([u, v]) => [u, v]); for (let k = 0; k < 4; k++) { const [u0, v0] = q[k], [u1, v1] = q[(k + 1) % 4], P = (e, u, v) => add(add(e, out, (u * w) / 2), up, (v * h) / 2); S.face([P(a, u0, v0), P(b, u0, v0), P(b, u1, v1), P(a, u1, v1)], { kind: KIND.glass, seed: 0.4, foot: a[1] - 40, lamp: k === 0 ? lamp : 0.02 }); } };
  for (let i = 0; i + 1 < n; i++) { const top = (r) => mid([inner(r, 0, 7)[1], inner(r, 1, 7)[1]].map((v) => [v[0], Math.max(...inner(r, 0, 7).map((q) => q[1])), v[2]])), a = top(i), b = top(i + 1), len = Math.hypot(b[0] - a[0], b[2] - a[2]), across = [-(b[2] - a[2]) / len, 0, (b[0] - a[0]) / len], up = [0, 1, 0]; beam(add(a, up, 0.8), add(b, up, 0.8), up, across, 1.6, 1.1, 0.7); L.push([add(a, up, -0.35), add(b, up, -0.35), 0.2, '#b8ffdc', 0.95, 1e6]);
    if (!low) for (const side of [0, 1]) for (const piece of [2, 4, 6]) { const p = mid(outer(i, side, piece)), q = mid(outer(i + 1, side, piece)), v = outer(i, side, piece), t = sub(v[1], v[0]), l = Math.hypot(...t), T = t.map((x) => x / l), O = [T[1] * across[2], 0, 0]; void O; beam(p, q, T, [across[0] * T[1], -(across[0] * T[0] + across[2] * T[2]), across[2] * T[1]], 1.1, 0.5, 0.05); } }
  const dark = new THREE.Mesh(S.geometry(), solidStuff({ lit: GREEN, haze: 0.85, mist: [0.016, 16, 260] })); dark.name = 'dark'; group.add(dark);

  // the lines of the plan: each rib knows where it stands (its tag), the threads are made anew
  const beads = part.lines.filter((l) => Math.abs(l[2] - 0.16) < 1e-6), rib0 = part.lines.filter((l) => Math.abs(l[2] - 0.26) < 1e-6), o = {}; let s0 = 0, best = 1e9; for (let s = 4500; s < 4900; s += 1) { sample(M.main, s, o); const m = mid(inner(0, 0, 7).concat(inner(0, 1, 7))), d = (o.x - m[0]) ** 2 + (o.z - m[2]) ** 2; if (d < best) { best = d; s0 = s; } }
  rib0.forEach((l, i) => L.push([l[0], l[1], (i >> 4) % 4 ? 0.09 : 0.2, l[3], (i >> 4) % 4 ? 0.3 : 1.3, s0 + (i >> 4) * STEP])); for (const l of part.lines) if (!beads.includes(l) && !rib0.includes(l) && Math.abs(l[2] - 0.08) > 1e-6) /* no light on the columns: they are dark bodies */ L.push([...l, 1e6]);
  const lines = lineMesh(L, { haze: 0.5, uniforms: own, head: 'uniform float uAt;', paint: 'if (vTag < 9e5) { float a = vTag - uAt; c *= .13 + 1.05 * smoothstep(170., 50., a) * smoothstep(-30., 10., a); }' }); group.add(lines);

  // light that falls: rain at the far end, never over the road and never closer than forty metres. A drop has a bright head and a long tail over it, five metres a second
  const D = []; for (let i = 0; i + 1 < n; i++) for (let j = 0; j < 2; j++) { const s = s0 + i * STEP + 2 + 8 * rnd(i * 13 + j), side = j ? 1 : -1, t = i / (n - 1), half = 52 + 14 * Math.sin(Math.PI * t); sample(M.main, s, o); const x = side * (o.wr + 13 + (half - o.wr - 21) * rnd(i * 17 + j + 3) ** 1.3), top = Math.min(42, (46 + 10 * Math.sin(Math.PI * t)) * (1 - (Math.abs(x) / half) ** 1.35) ** 0.62 - 1), X = o.x + Math.cos(o.h) * x, Z = o.z + Math.sin(o.h) * x; D.push([[X, o.y + top, Z], [X, o.y - 0.5, Z], 0.07 + 0.05 * rnd(i + j * 7), rnd(i * 5 + j) < 0.2 ? '#d8fff0' : GREEN, 1.1, rnd(i * 29 + j * 3)]); }
  const drops = lineMesh(D, { haze: 0.6, far: [320, 520], uniforms: own, head: 'uniform float uTide;', paint: 'float e = fract(uTide * .125 + vTag * 7.) , d = fract(e - vT + vTag * 3.); c *= .05 + 1.5 * exp(-d * 7.) * smoothstep(0., .012, d) + 2. * exp(-d * 90.); c *= smoothstep(40., 85., length(cameraPosition - vP));' }); group.add(drops);

  // the threads: each hangs from the ridge, thin, and its last three metres burn white. Those are twelve grains of light that let go one after the other. Close to the lens a thread fades: it hangs where the lens goes through, and would cover the rider for one picture
  const W = []; beads.slice(0, N).forEach(([a, b], i) => { const x = a[0], z = a[2], y = a[1] + 0.1, r = Math.min(n - 1, Math.max(0, Math.round((4716 + (564 * i) / 23 - s0) / STEP))), top = Math.max(...inner(r, 0, 7).map((v) => v[1])) - 1; void b; W.push([[x, y + 3, z], [x, top, z], 0.03, '#c8ffe6', 0.4, i + 0.99]); for (let k = 0; k < 12; k++) W.push([[x, y + k * 0.25 + 0.012, z], [x, y + k * 0.25 + 0.238, z], 0.045, WHITE, 1.2, i + (k / 12) * 0.9]); });
  const threads = lineMesh(W, { haze: 0.3, far: [420, 640], uniforms: own, head: `uniform float uCut[${N}]; uniform vec2 uGo[${N}]; uniform float uWide; float since(float tag){ float t = uCut[int(tag)]; return t < 0. || fract(tag) > .95 ? 0. : max(0., t - fract(tag) * .5); }`,
    warp: 'float t_ = since(aW.w), k_ = fract(aW.w) * 12. / .9; float fall_ = min(4.9 * t_ * t_, k_ * .25 + .55); p.y -= fall_; p.xz += uGo[int(aW.w)] * uWide; p.xz += t_ > 0. ? vec2(sin(k_ * 7. + aW.w * 3.), cos(k_ * 11. + aW.w * 5.)) * min(t_, .7) * .9 : vec2(0.);', paint: 'float t_ = since(vTag); c *= smoothstep(1.1, .25, t_) * smoothstep(1.5, 6.5, length(cameraPosition - vP));' }); group.add(threads);
  sample(M.main, s0 + 306, o); const G = glow({ x: o.x, z: o.z, r: [560, 560], y: -40, high: 330, colour: '#2fff9c', k: 0.045 }); G.name = 'glow'; group.add(G);
  return {
    group, cut(i) { if (i < 0) own.uCut.value.fill(-1); else if (i < N && own.uCut.value[i] < 0) own.uCut.value[i] = 0; },
    update(dt, S) { own.uTide.value = (own.uTide.value + dt) % 3600; if (S) { own.uAt.value = S.d % M.LAP_LENGTH; own.uWide.value = S.light && S.d > M.LAP_LENGTH ? 1 : 0; } /* S.d counts on in the second lap */ for (let i = 0; i < N; i++) if (own.uCut.value[i] >= 0 && own.uCut.value[i] < 9) own.uCut.value[i] += dt; }, dispose() { free(group); },
  };
}
