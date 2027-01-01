// THE OTHER RIDER: the one warm and still place of this world. On both shores of the black floor stand fine brass rods, row behind row, a small bead every hand's breadth. You ride in from one end; your shadow rides towards you from the other.
// His metre is the mirror of yours: s' = 2 * middle - s. He faces you and leans as a mirror leans. Far off he is a few faint points, where you meet he is tall and bright; there one soft swell of light runs out through the rods, and he goes on to where you came from. Nothing else moves.
// He himself is drawn in twin.js: your own machine, woven of light. Here are only the beads that catch it: single points loose around him.
//   const v = selves({ M, low });  v.group · v.update(dt, S, calm) · v.dispose()          SELVES, rods(M, low), mirror(s), swell(s), inside(u, v, w): numbers, for the tests
// Two draws: the rods (one quad each, with their image in the glass; the dull beads are painted on), and the stars (only the rods around him, copied into one small list). All of it follows from S.d. low: a third of the rods, beads farther apart, no image of the stars.
import * as THREE from 'three';
import { COMMON, U } from '../lib.js';
import { rnd, free, DOT, measure } from './stuff.js';
import { LAKE } from './plan.js';
import { sample } from '../../track/build.js';

/** from, to: metres of the lap · off: metres from the edge of the road to the first row, deep: how far the rods go back, in: how far he rides behind the first row · along, rows: metres from rod to rod · high: of a rod, step: from bead to bead · big: how much larger than life · view: he is turned until you see him at least this far from the front (radians), turn: and never more than this · lean: he bends at most so far, or one no longer sees what he is · reach: metres of rods copied before and behind him · run, fast: how long the swell lives and how fast it runs, in metres of yours */
export const SELVES = { from: 3925, to: 4545, off: 2.4, deep: 12.5, in: 4.4, along: 0.8, rows: 0.9, high: 13.2, step: 0.36, big: 7.5, view: 1.02, turn: 0.95, lean: 0.38, reach: 11.6, run: 84, fast: 3.1 };
const MID = (SELVES.from + SELVES.to) / 2, soft = (v) => { v = Math.max(0, Math.min(1, v)); return v * v * (3 - 2 * v); };
/** where he is when you are at s */
export const mirror = (s) => 2 * MID - s;
/** the one swell: [metres it has run, strength] */
export const swell = (s) => { const x = s - MID; return x <= 0 || x >= SELVES.run ? [0, 0] : [14 + x * SELVES.fast, soft(x / 9) * soft((SELVES.run - x) / (SELVES.run * 0.8))]; };

// his body: soft rods of flesh [u, v, w, u, v, w, radius, thinner by]. u forward, v up, w to the side (the same on both sides), metres of a living man. No wheels, no face: a long low weight, and somebody bent over it
const BODY = [[-0.56, 0.98, 0, -0.1, 1.24, 0, 0.14, 0], [-0.1, 1.24, 0, 0.24, 1.3, 0, 0.13, 0], [0.18, 1.28, 0, 0.22, 1.22, 0.22, 0.09, 0], [0.6, 1.5, 0, 0.62, 1.48, 0, 0.125, 0], [0.22, 1.22, 0.24, 0.5, 0.86, 0.26, 0.055, 0], [0.5, 0.86, 0.26, 0.78, 0.8, 0.2, 0.05, 0], [-0.54, 0.9, 0.1, 0.02, 0.76, 0.2, 0.08, 0], [0.02, 0.76, 0.2, -0.42, 0.42, 0.18, 0.045, 0.02], [-0.5, 0.56, 0, 0.5, 0.5, 0, 0.11, 0.035], [-1.1, 0.6, 0, -0.5, 0.54, 0, 0.05, 0.06], [0.5, 0.5, 0, 1.1, 0.42, 0, 0.07, 0.07]];
const EDGE = [0.1, -0.05], LOOSE = [0.36, 0.04]; // where his body ends, and how far a single bead may still shine
/** how much of a place is his: 1 in the middle, 0 outside */
export function inside(u, v, w) { let m = 9; for (const [a, b, c, d, e, g, r, t] of BODY) { const x = u - a, y = v - b, z = Math.abs(w) - c, p = d - a, q = e - b, o = g - c, k = Math.max(0, Math.min(1, (x * p + y * q + z * o) / (p * p + q * q + o * o))); m = Math.min(m, Math.hypot(x - p * k, y - q * k, z - o * k) - r + t); } return soft((EDGE[0] - m) / (EDGE[0] - EDGE[1])); }

/** the rods in the order of the lap: R = [x, z, height, dice] in a row, col = the number of the first rod of every column, da = metres from column to column */
export function rods(M, low) {
  const q = SELVES, k = low ? 1.72 : 1, da = q.along * k, dr = q.rows * k, o = {}, a = [], col = [], n = Math.round(q.deep / dr) + 1; let c = 0;
  for (let s = q.from; s < q.to; s += da) { col.push(a.length / 4); sample(M.main, s, o); const in_ = Math.min(1, (s - q.from + 12) / 50, (q.to + 12 - s) / 50);
    for (const side of [-1, 1]) for (let i = 0; i < n; i++) { const r = rnd(++c * 0.37 + 2.1); if (r > 0.1 + in_ * 1.1) continue; const t = ((i * 0.618) % 1) * da, x = side * ((side < 0 ? o.wl : o.wr) + q.off + i * dr), C = Math.cos(o.h + o.k * t), N = Math.sin(o.h + o.k * t); // a strict lattice, every row a little farther along than the one before it, so that they never stand all behind one another; thinner towards both ends, so it has no edge
      a.push(o.x + N * t + C * x, o.z - C * t + N * x, q.high + 0.95 * Math.sin(s * 0.023 + side * 0.7) + 0.5 * Math.sin(i * 0.42 + s * 0.031), r); } }
  col.push(a.length / 4); return { R: new Float32Array(a), col, da, n };
}

const f = (v) => v.toFixed(4), B = SELVES.big;
// uSelf: x, z, and the way he looks, one for each shore · uHow: lean (sine, cosine), strength · uSwell: x, z, metres, strength
const HEAD = 'attribute vec4 aR; uniform float uDot, uPass; uniform vec4 uSelf[2]; uniform vec3 uHow; uniform vec4 uSwell; float sq(float a){ return a * a; } float melt(float D){ return smoothstep(760., 120., D) * smoothstep(1.5, 7., D); }';
const SHAPE = `float rod(vec3 p, vec3 a, vec3 b, float r){ vec3 d = b - a, e = p - a; return length(e - d * clamp(dot(e, d) / dot(d, d), 0., 1.)) - r; }
  float his(vec3 p, vec4 S){ vec2 d = p.xz - S.xy; float w = d.y * S.z - d.x * S.w, y = p.y - ${f(LAKE.y)}; vec3 q = vec3(dot(d, S.zw), y * uHow.y + w * uHow.x, abs(w * uHow.y - y * uHow.x)) / ${f(B)}; float m = 9.;
    ${BODY.map(([a, b, c, d, e, g, r, t]) => `m = min(m, rod(q, vec3(${f(a)}, ${f(b)}, ${f(c)}), vec3(${f(d)}, ${f(e)}, ${f(g)}), ${f(r - t)}));`).join(' ')} return m; }`;
const over = { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, side: THREE.DoubleSide };

/** where the two of them stand and how they look, into at[0], at[1] (x, z, and the way they look) and how (lean: sine, cosine; strength). here = how much of you there is */
const A_ = {}, B_ = {};
export function stands(M, S, here, at, how) {
  const q = SELVES, L = M.main.L, d = ((S.d % L) + L) % L, s = mirror(d); how.set(0, 1, d > q.from - 900 && d < q.to + 160 ? here * soft((d - q.from + 60) / 60) * soft((q.to + 20 - d) / 60) : 0); if (how.z <= 0) return d;
  const t = Math.max(-q.lean, Math.min(q.lean, (S.B?.lean || 0) * 0.6)); how.x = -Math.sin(t); how.y = Math.cos(t); const me = sample(M.main, d, A_), o = sample(M.main, Math.max(q.from, Math.min(q.to, s)), B_), C = Math.cos(o.h), N = Math.sin(o.h);
  for (let i = 0; i < 2; i++) { const e = i ? 1 : -1, x = e * ((i ? o.wr : o.wl) + q.off + q.in), px = o.x + C * x, pz = o.z + N * x, vx = me.x - px, vz = me.z - pz, seen = Math.atan2(-e * (vx * C + vz * N), -(vx * N - vz * C)), h = o.h + Math.PI - e * Math.max(0, Math.min(q.turn, q.view - seen)); at[i].set(px, pz, Math.sin(h), -Math.cos(h)); } // he looks at you, a little past you, so that one sees him bend
  return d;
}

export function selves({ M, low = false }) {
  const group = new THREE.Group(), q = SELVES, { R, col, da, n } = rods(M, low), step = low ? 0.58 : q.step, half = Math.floor((q.high + 1.6) / step), wide = low ? 1.5 : 1, count = R.length / 4; group.name = 'selves';
  const own = { uSelf: { value: [new THREE.Vector4(0, 0, 1, 0), new THREE.Vector4(0, 0, 1, 0)] }, uHow: { value: new THREE.Vector3(0, 1, 0) }, uSwell: { value: new THREE.Vector4() } }, mine = { ...U, ...own, uDot: DOT };
  // the rods: a strip that always looks at you, soft across, never thinner than a point of the picture, only paler
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); const back = new Float32Array(R.length); for (let i = 0; i < count; i++) for (let j = 0; j < 4; j++) back[(count - 1 - i) * 4 + j] = R[i * 4 + j]; g.setAttribute('aR', new THREE.InstancedBufferAttribute(back, 4)); /* the far ones first: a near rod is dark before the light of those behind it */ g.instanceCount = count;
  const stand = new THREE.Mesh(g, new THREE.ShaderMaterial({ ...over, uniforms: mine,
    vertexShader: `${HEAD} varying vec3 vP; varying vec4 vW; varying vec2 vG; void main(){ vec3 p = vec3(aR.x, ${f(LAKE.y)} + (position.y > 0. ? aR.z : uPass > .5 ? 0. : -aR.z * .8), aR.y), V = cameraPosition - p; float D = length(V.xz), px = 2. * D / projectionMatrix[1][1] * uDot, w = max(${f(0.022 * wide)}, px * 1.25);
      vec2 a = p.xz - uSelf[0].xy, b = p.xz - uSelf[1].xy; vG = vec2(uHow.z * (exp(-dot(a, a) / 90.) + exp(-dot(b, b) / 90.)), uSwell.w * exp(-sq((length(p.xz - uSwell.xy) - uSwell.z) / (11. + .07 * uSwell.z))));
      p.xz += vec2(V.z, -V.x) / max(D, .1) * position.x * w; vP = p; vW = vec4(melt(D) * min(1., ${f(0.03 * wide)} / w), aR.w, position.x, px); gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.); }`,
    fragmentShader: `${COMMON} varying vec3 vP; varying vec4 vW; varying vec2 vG; void main(){ float y = vP.y - ${f(LAKE.y)}, a = vW.x, under = step(y, 0.); if (under > .5) { float t = vn(vec2(vP.y * 5.5, vW.y * 90.)); y *= .92 + .16 * t; a *= exp(y / 3.) * (.08 + .7 * smoothstep(.25, .7, t)) * .6; } // its image in the glass, torn
      y = abs(y); float rb = max(.03, vW.w * .8), bead = smoothstep(rb, rb * .25, abs(fract(y / ${f(step)}) - .5) * ${f(step)}) * min(1., .034 / rb), warm = vG.x * exp(-sq((y - 5.) / 6.5)), h = y / ${f(q.high)};
      float sheen = .045 + .10 * sq(vn(vec2(vW.y * 60., y * .28))) + .05 * h * h; vec3 c = vec3(1., .52, .165) * sheen * (.27 + .3 * vW.y) * (1. + 7. * warm + 7. * vG.y) + vec3(1., .62, .24) * bead * (.045 + .34 * warm + .4 * vG.y);
      float A = clamp(a * mix(1. - abs(vW.z), 1. - sq(vW.z), bead), 0., 1.); gl_FragColor = vec4(c * A, min(.94, A * 1.7)); }` })); // it takes more from behind than it gives: black between the rods
  stand.name = 'glow'; stand.frustumCulled = false; stand.renderOrder = 2; stand.onBeforeRender = measure; group.add(stand);
  // the stars: the beads around him, a sharp point and four fine rays. On high each has its image in the glass
  const pg = new THREE.InstancedBufferGeometry(), row = [], near = new THREE.InstancedBufferAttribute(new Float32Array((Math.ceil((2 * q.reach) / da) + 2) * n * 2 * 4), 4).setUsage(THREE.DynamicDrawUsage); for (let i = 0; i < half; i++) { row.push(0, i + 0.5, 0); if (!low) row.push(0, -i - 0.5, 0); } pg.setAttribute('position', new THREE.Float32BufferAttribute(row, 3)); pg.setAttribute('aR', near); pg.instanceCount = 0;
  const pts = new THREE.Points(pg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: mine,
    vertexShader: `${HEAD} ${SHAPE} varying vec3 vC; varying float vS; void main(){ float y = abs(position.y) * ${f(step)}, under = step(position.y, 0.), dice = fract(aR.w * 31. + y * 5.317); vec3 p = vec3(aR.x, ${f(LAKE.y)} + y, aR.y);
      float m = min(his(p, uSelf[0]), his(p, uSelf[1]))${low ? ' - .035' : ''}, k = 1. - smoothstep(${f(EDGE[1])}, ${f(EDGE[0])}, m), on = step(y, aR.z) * uHow.z * max(k * .18 * step(.55, dice), .42 * smoothstep(240., 90., distance(p.xz, cameraPosition.xz)) * (1. - smoothstep(${f(LOOSE[1])}, ${f(LOOSE[0])}, m)) * smoothstep(.86, .9, dice)); // at his edge one here and there, and far off none: there he must be a clean shape
      if (under > .5) { p.y = ${f(LAKE.y)} - y; on *= .3 * exp(-y / 4.5); } vec3 V = cameraPosition - p; float D = length(V), px = 2. * D / projectionMatrix[1][1] * uDot, r = ${f(0.088 * wide)} * (.55 + .45 * on) * (.8 + .4 * fract(dice * 13.)), c = max(r / px, .8), w = min(c * 4., 20.); vS = clamp((c - .8) * .9, 0., 1.);
      float lit = min(1., r / px); vC = mix(vec3(1., .62, .24), vec3(1., .88, .66), on) * on * lit * (.05 + .95 * lit) * 2.4 * smoothstep(2., 8., D) * (1. + 2.5 * smoothstep(200., 560., D)); gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.); gl_PointSize = w * 2.; if (on < .01 || (uPass > .5 && under > .5)) { gl_Position = vec4(2., 2., 2., 1.); gl_PointSize = 1.; } }`,
    fragmentShader: `varying vec3 vC; varying float vS; void main(){ vec2 p = gl_PointCoord * 2. - 1.; float r = length(p), b = clamp(1. - r, 0., 1.), s = smoothstep(.36, .1, r) + .05 * b * b + vS * b * b * (exp(-abs(p.x) * 22.) + exp(-abs(p.y) * 22.)) * .5; gl_FragColor = vec4(vC * s, 1.); }` }));
  pts.name = 'points'; pts.frustumCulled = false; pts.renderOrder = 3; pts.onBeforeRender = measure; group.add(pts);
  const L = M.main.L, mid = sample(M.main, MID, {}), last = col.length - 1; let here = 1;
  return {
    group, count, his: own,
    update(dt, S, calm) {
      const d = ((S.d % L) + L) % L; group.visible = d > q.from - 900 && d < q.to + 160; if (!group.visible) return; here += ((S.down ? 0.15 : 1) - here) * (1 - Math.exp(-dt * 6));
      const s = mirror(d); stands(M, S, here, own.uSelf.value, own.uHow.value); pts.visible = own.uHow.value.z > 0.001; const [far, k] = swell(d); own.uSwell.value.set(mid.x, mid.z, far, calm ? 0 : k); if (!pts.visible) return;
      const a = col[Math.max(0, Math.min(last, Math.floor((s - q.reach - q.from) / da)))], b = col[Math.max(0, Math.min(last, Math.ceil((s + q.reach - q.from) / da)))], to = near.array; for (let i = a * 4, j = 0; i < b * 4 && j < to.length; i++, j++) to[j] = R[i]; near.needsUpdate = true; pg.instanceCount = Math.min(b - a, near.count); if (!pg.instanceCount) pts.visible = false;
    },
    dispose() { free(group); },
  };
}
