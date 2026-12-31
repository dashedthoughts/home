// The axis: black blocks against pale haze, on the left exactly what stands on the right, and the tower dead ahead. The light follows one edge of each block and stops.
//   const a = axis({ part, M, low });  a.group · a.wake(0..1) the lights come on pair by pair, from the start towards the tower · a.sink(0..1) every line of the place goes down to four tenths (before the end) · a.update(dt, S) · a.dispose()
// Blocks closer than 150 m rise four metres as you come. ring({ part, M, low }) is the same for the rings of blocks round the tower. Reads: stuff.js.
import * as THREE from 'three';
import { building, solidStuff, lineMesh, rnd, free, kindOf, KIND } from './stuff.js';

const area = (P) => Math.abs(P.reduce((s, v, i) => s + v[0] * P[(i + 1) % P.length][1] - P[(i + 1) % P.length][0] * v[1], 0)) / 2, mid = (P) => P.reduce((a, v) => [a[0] + v[0] / P.length, a[1] + v[1] / P.length], [0, 0]), grow = (P, k) => { const c = mid(P); return P.map((v) => [c[0] + (v[0] - c[0]) * k, c[1] + (v[1] - c[1]) * k]); }, mix = (a, b, t) => a + (b - a) * t;
/** the rising: the owner's number of a block or a line is where it stands on the axis */
const RISE = 'uniform float uRise; float sunk(float z){ return uRise * 4. * smoothstep(55., 150., abs(cameraPosition.z - z)); }';

/** one great block out of the plan: a foot, a body with one or two shadow gaps round it, a roof that steps back. Everything it throws dice for hangs on how far it stands from the middle, so both sides are the same */
function block(S, q, low, same, foot) {
  const c = mid(q.poly), id = Math.round(same ? Math.abs(c[0]) : c[0] * 1.7) * 3.1 + Math.round(c[1]) * 7.7, r = (k) => rnd(id + k), H = q.y1 - q.y0, kind = kindOf(q.c), o = { kind, seed: r(0), foot };
  if (low || H < 16) { S.prism({ poly: q.poly, up: q.up, y0: q.y0, y1: q.y1, ...o }); return; }
  const gaps = kind === KIND.concrete ? 1 : 1 + Math.floor(2 * r(1)), g = 1.1 + 0.7 * r(2); let y = q.y0; for (let k = 0; k < gaps; k++) { const to = mix(q.y0, q.y1, (k + 0.62 + 0.3 * r(3 + k)) / (gaps + 0.62)); S.prism({ poly: q.poly, y0: y, y1: to, ...o, seed: r(5 + k) }); S.prism({ poly: grow(q.poly, 0.93), y0: to, y1: to + g, ...o, lid: false, shade: 0.4 }); y = to + g; }
  S.prism({ poly: q.poly, y0: y, y1: q.y1, ...o, seed: r(9), base: true }); const roof = grow(q.poly, 0.8); S.prism({ poly: roof, y0: q.y1, y1: q.y1 + 1.6, ...o, seed: r(10) });
  if (r(11) < 0.4) S.prism({ poly: grow(q.poly, 0.1), y0: q.y1 + 1.6, y1: q.y1 + 8 + 12 * r(12), ...o, seed: 0.5 });
  // upright blades on the two sides that look at the road and along it: every one casts an edge against the haze
  const P = q.poly, n = P.length, m = 2 + Math.floor(3 * r(13)); let long = []; for (let i = 0; i < n; i++) { const a = P[i], b = P[(i + 1) % n]; long.push([Math.hypot(b[0] - a[0], b[1] - a[1]), a, b]); } long = long.sort((a, b) => b[0] - a[0]).slice(0, 4); for (const [l, a, b] of long) { const u = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], out = [(a[0] + b[0]) / 2 - c[0], (a[1] + b[1]) / 2 - c[1]], N = Math.hypot(...out), d = [out[0] / N, out[1] / N]; for (let k = 0; k < m; k++) { const t = l / 2 + (k - (m - 1) / 2) * 3.4, e = [a[0] + u[0] * t, a[1] + u[1] * t], w = 0.45; S.prism({ poly: [[e[0] - u[0] * w, e[1] - u[1] * w], [e[0] + u[0] * w, e[1] + u[1] * w], [e[0] + u[0] * w + d[0] * 1.1, e[1] + u[1] * w + d[1] * 1.1], [e[0] - u[0] * w + d[0] * 1.1, e[1] - u[1] * w + d[1] * 1.1]], y0: q.y0, y1: mix(q.y0, q.y1, 0.42 + 0.2 * r(14)), ...o, seed: 0.3 }); } }
}

function* build({ part, low, same, light, skip = () => false }) {
  const own = { uRise: { value: same ? 1 : 0 }, uWake: { value: 1 }, uSink: { value: 0 }, uTide: { value: 0 } }, group = new THREE.Group(), at = [];
  const S = yield* building({ solids: part.solids.filter((q) => !skip(q)), quads: part.quads }, (q, i, S) => { if (q.kind !== 'block') return false; const c = mid(q.poly), under = at.find((e) => Math.hypot(e[0][0] - c[0], e[0][1] - c[1]) < 2); /* a second storey: it stands on this one */ at.push([c, Math.sqrt(area(q.poly)) * 0.75, q.y0, q.y1]); S.own = c[1] || 0.01; block(S, q, low, same, under ? under[2] : q.y0); S.own = 1e6; return true; }); S.o = S.o.map((v) => v || 1e6);
  yield; const dark = new THREE.Mesh(S.geometry(), solidStuff({ lit: '#8fcbe0', haze: 0.9, mist: [0.028, 40, 250], uniforms: own, head: RISE, warp: 'if (aO < 9e5) p.y -= sunk(aO);' })); dark.material.vertexShader = 'attribute float aO; ' + dark.material.vertexShader; dark.name = 'dark'; group.add(dark);
  // on the axis the left side is the right one in the mirror, line for line: only so nobody can find a difference
  const flip = (l) => [[-l[0][0], l[0][1], l[0][2]], [-l[1][0], l[1][1], l[1][2]], ...l.slice(2)], all = same ? part.lines.flatMap((l) => (l[0][0] > 0.01 && l[1][0] > 0.01 ? [l, flip(l)] : l[0][0] < -0.01 && l[1][0] < -0.01 ? [] : [l])) : part.lines;
  const L = all.filter((l) => !skip(null, l)).map((l) => { let tag = 1e6; if (l[2] > 0.12) for (const [c, w, y0, y1] of at) if (Math.abs(l[0][0] - c[0]) < w && Math.abs(l[0][2] - c[1]) < w && l[0][1] > y0 && l[0][1] <= y1 + 60) { tag = c[1] || 0.01; } return [...l.slice(0, 5), tag]; });
  yield; const lines = lineMesh(L, { haze: 0.5, far: [1300, 1900], uniforms: own, head: RISE + ' uniform float uWake, uSink, uTide;', warp: 'if (aW.w < 9e5) p.y -= sunk(aW.w);',
    paint: `float on = smoothstep(0., .04, uWake * 1.05 - clamp((vTag > 9e5 ? 345. - vP.z : 345. - vTag) / 965., 0., 1.)); c *= mix(1., on, step(uWake, .999)) * (1. - .6 * uSink); if (vTag > 9e5 && vC.b < 1.45) { float a = cameraPosition.z - vP.z; c *= .8 + .75 * smoothstep(.55, 1., sin(a * .105 - uTide * 2.2)) * smoothstep(-5., 25., a) * smoothstep(420., 120., a); }` }); // the light on the rail runs ahead of you, faster than you are
  group.add(lines);
  return { group, wake(k) { own.uWake.value = k; }, sink(k) { own.uSink.value = k; }, update(dt) { own.uTide.value = (own.uTide.value + dt) % 3600; }, dispose() { free(group); } };
}
/** beside the road the blocks stay low: over them one sees how far this world goes on. Only the first pairs, at the start, stand like a gate */
const flat = (z, y) => (y > FOOT + 6 ? FOOT + 6 + (y - FOOT - 6) * (z > -70 ? 0.8 : z > -330 ? 0.34 : 0.26) : y), opened = (part) => ({ ...part, solids: part.solids.map((q) => (q.kind === 'block' ? { ...q, y0: flat(mid(q.poly)[1], q.y0), y1: flat(mid(q.poly)[1], q.y1) } : q)), lines: part.lines.map((l) => [...l.slice(0, 2).map((p) => [p[0], flat(p[2], p[1]), p[2]]), ...l.slice(2)]) });
function* slowAxis({ part: all, low = false }) { const part = opened(all); yield; const a = yield* build({ part, low, same: true, light: '#bfe6ff' }); a.group.name = 'axis'; return a; }
/** the tower itself stands in tower.js, so its plain stand-in and its lines are left out here */
/** the two belts of blocks between the road and the tower are kept low, so that from the bank you see the tower down to its foot, and the road that lies round it: [from, to, how much of their height] metres from the tower */
const BELTS = [[45, 90, 0.4], [90, 130, 0.22]], TOWER_Z = -883, FOOT = 39, sunk = (x, z, y) => { const d = Math.hypot(x, z - TOWER_Z), b = BELTS.find((q) => d > q[0] && d < q[1]); return b && y > FOOT ? FOOT + (y - FOOT) * b[2] : y; };
const lowered = (part) => ({ ...part, solids: part.solids.map((q) => { if (q.kind !== 'block') return q; const [x, z] = mid(q.poly); return { ...q, y0: sunk(x, z, q.y0), y1: sunk(x, z, q.y1) }; }), lines: part.lines.map((l) => (Math.max(l[0][1], l[1][1]) > 200 ? l : [...l.slice(0, 2).map((p) => [p[0], sunk(p[0], p[2], p[1]), p[2]]), ...l.slice(2)])) });
function* slowRing({ part: all, low = false }) { const part = lowered(all); yield; const a = yield* build({ part, low, same: false, light: '#e6f5ff', skip: (q, l) => (q ? q.kind === 'spire' : l[1][1] > 200 || l[0][1] > 200) }); a.group.name = 'ring'; return a; }
// slow = the same in small pieces (index.js), for whoever has a picture to draw in between
const whole = (slow) => Object.assign((o) => { const g = slow(o); let r; do r = g.next(); while (!r.done); return r.value; }, { slow });
export const axis = whole(slowAxis), ring = whole(slowRing);
