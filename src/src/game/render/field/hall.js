// The hall: fifty-two pointed ribs one behind the other, a ridge of light over them, light that falls between them like water, and twenty-four pillars of light on the road.
//   const h = hall({ part, M, low });  h.group · h.cut(i) you have passed close by pillar i (0..23, in the order of the road): a white pulse runs up it · h.cut(-1) all of them stand again
//   h.hit(i, V, side) you have ridden into it at V m/s (hard.js, PILLAR): it breaks like a rod of glass, what you hit goes with you, what hung above it comes down
//   h.update(dt, S)  S.d = where the rider is: the ribs grow brighter ahead of him and go to sleep behind him, slowly enough for the eye · h.dispose()
// Reads: stuff.js.
import * as THREE from 'three';
import { COMMON, U } from '../lib.js';
import { bodies, solidStuff, lineMesh, glow, measure, DOT, rnd, free, kindOf, KIND } from './stuff.js';
import { sample } from '../../track/build.js';
import { THREADS } from '../../light.js';

const N = 24, STEP = 12, GREEN = '#63ffb0', WHITE = '#f4faff', add = (a, b, k = 1) => a.map((v, i) => v + b[i] * k), sub = (a, b) => a.map((v, i) => v - b[i]);

/** a pillar: r = its half thickness, high = metres of it that are solid · seg = its pieces are about so long */
export const ROD = { r: 0.09, high: 9, seg: 0.4, chips: 60 };
/** all of them in one draw, and once more upside down in the road (as the walls do it: fx.js, createWall). Each is built of pieces that fit without a seam, cut slantwise like broken glass; a few dozen chips wait for whichever breaks */
function rods(at, low, own) {
  const g = new THREE.InstancedBufferGeometry(), P = [], I = [], m = low ? 6 : 12, A = [], B = []; for (const y of [0, 1]) for (let k = 0; k < m; k++) { const a = (k / m) * 2 * Math.PI; P.push(Math.cos(a), y, Math.sin(a)); } for (let k = 0; k < m; k++) { const q = (k + 1) % m; I.push(k, k + m, q, q, k + m, q + m); if (k > 1) I.push(0, k - 1, k, m, m + k, m + k - 1); }
  at.forEach(([x, y, z], i) => { let h = 0, k = 0, cut = 0; while (h < ROD.high - 0.01) { const l = Math.min(ROD.high - h, (low ? 2.2 : 1) * ROD.seg * (0.55 + 0.9 * rnd(i * 31 + k))), next = ROD.high - h - l < 0.02 ? 0 : 1 + 98 * rnd(i * 17 + k + 0.4); A.push(x, y, z, i); B.push(h, l, cut, next); h += l; cut = next; k++; } }); if (!low) for (let k = 0; k < ROD.chips; k++) { A.push(0, 0, 0, -1); B.push(0.3 + 1.5 * rnd(k + 0.2), 0.05 + 0.2 * rnd(k + 700) ** 2, 1 + 98 * rnd(k + 90), 1 + 98 * rnd(k + 190)); }
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.setAttribute('aA', new THREE.InstancedBufferAttribute(new Float32Array(A), 4)); g.setAttribute('aB', new THREE.InstancedBufferAttribute(new Float32Array(B), 4)); g.instanceCount = A.length / 4; g.computeBoundingBox = () => { g.boundingBox = new THREE.Box3().setFromPoints(at.map(([x, y, z]) => new THREE.Vector3(x, y, z))); }; // its points are one piece: where they stand, only this knows (index.js leaves places out by it)
  const stuff = (image) => new THREE.ShaderMaterial({ defines: image ? { IMAGE: 1 } : {}, uniforms: { ...U, ...own, uDot: DOT }, side: THREE.DoubleSide, ...(image ? { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 } : {}),
    vertexShader: /* glsl */ `attribute vec4 aA, aB; uniform float uCut[${N}], uPulse[${N}], uWide, uDot; uniform vec2 uGo[${N}]; uniform vec4 uFly, uLast; varying vec3 vP; varying vec4 vR, vQ; // vR: height on the rod, how broken, how much of it a point of the picture is, pulse. vQ: across and along the piece, end face
      float hh(float a, float b){ return fract(sin(a * 91.345 + b * 47.853) * 43758.5453); }
      float slant(float n, vec2 q){ return n < .5 ? 0. : (q.x * cos(n * 2.7) + q.y * sin(n * 2.7)) * ${ROD.r} * .75; }
      void main(){
        float chip = step(aA.w, -.5); int i = int((chip > .5 ? max(uLast.w, 0.) : aA.w) + .5); float t = uCut[i], seed = aB.x * 7.31 + aB.y * 53.1 + aA.w * 3.7 + 9.; vec3 foot = chip > .5 ? uLast.xyz : aA.xyz; foot.xz += uGo[i] * uWide;
        vec3 mid = foot + vec3(0., aB.x + aB.y * .5, 0.); float D = distance(mid.xz, cameraPosition.xz), px = 2. * D / projectionMatrix[1][1] * uDot, r = max(${ROD.r}, px * .75), thin = ${ROD.r} / r, h1 = hh(seed, 1.), h2 = hh(seed, 2.), h3 = hh(seed, 3.), h4 = hh(seed, 4.);
        r *= t < 0. ? smoothstep(.4, 1.6, D) : 1.; if (chip > .5) r *= .10 + .28 * h4; // only the lens itself goes through it, long after the machine has
        vec3 q = position, l = vec3(q.x * r, (q.y - .5) * aB.y + slant(q.y > .5 ? aB.w : aB.z, q.xz), q.z * r); float stub = step(aB.x, .01) * (1. - chip), late = abs(aB.x + aB.y * .5 - .7) / 14., a = max(0., t - late) * (1. - stub), gone = 0.;
        if (t >= 0. && a > 0.) { // what he rode into goes on with him, the rest comes down where it hung
          float low_ = max(chip, smoothstep(2.1, .9, aB.x)), side = uFly.w * (h1 > .25 ? 1. : -1.); vec3 on = uFly.xyz, across = normalize(vec3(-on.z, 0., on.x)); vec3 v = on * (.25 + .5 * h2) * low_ + across * side * (.4 + 3.4 * h3) * mix(.3, 1., low_); float vy = low_ * (.5 + 3.6 * h4 * h4), r0 = max(r, .012), H = max(r0, aB.x + aB.y * .5), tl = (vy + sqrt(vy * vy + 19.62 * max(0., H - r0))) / 9.81, a1 = min(a, tl), up = H + vy * a1 - 4.905 * a1 * a1, w = (h1 - .5) * (low_ * 26. + 5.) * a1; vec3 go = v * a1;
          if (a > tl) { float vb = .3 * (9.81 * tl - vy), tb = vb / 4.905, a2 = a - tl, ab = min(a2, tb), sp = length(v) * .6 + 1e-4, a3 = clamp(a2 - tb, 0., sp / 9.); go += v * .6 * ab + v * .6 / sp * (sp * a3 - 4.5 * a3 * a3); up = r0 + vb * ab - 4.905 * ab * ab; w += (h1 - .5) * 9. * ab; }
          vec3 ax = normalize(vec3(h2 - .5, .15, h3 - .5)); float lie = clamp(a / max(tl, .05), 0., 1.); w = mix(w, sign(h1 - .5) * 1.5708 + floor(w / 3.1416 + .5) * 3.1416, lie * lie * lie); ax = normalize(mix(ax, vec3(ax.x, 0., ax.z), lie)); l = l * cos(w) + cross(ax, l) * sin(w) + ax * dot(ax, l) * (1. - cos(w)); mid += go; mid.y = foot.y + max(up, r0); gone = smoothstep(.0, 1.1, a); l *= 1. - smoothstep(1.3, 2.4, a); }
        else if (chip > .5) l = vec3(0.);
        vec3 W = mid + l; vP = W; float up_ = W.y - foot.y, pulse = uPulse[i]; vR = vec4(up_, t >= 0. ? .3 + .7 * gone : 0., thin, pulse < 0. ? 0. : exp(-abs(aB.x - pulse * 14.) * 1.1) * smoothstep(1.2, .5, pulse)); vQ = vec4(q.xz, q.y, stub); vec3 p = W; float k = 1.;
        #ifdef IMAGE
        { vec3 M = vec3(W.x, foot.y - up_, W.z), d = M - cameraPosition; float y = foot.y - .015; k = clamp((y - cameraPosition.y) / min(d.y, -.02), .001, 1.); p = cameraPosition + d * k; }
        #endif
        gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.); gl_Position /= k; }`,
    fragmentShader: /* glsl */ `${COMMON} varying vec3 vP; varying vec4 vR, vQ;
      void main(){ vec3 n = cross(dFdx(vP), dFdy(vP)), V = cameraPosition - vP; float D = length(V), l = length(n); n = l > 1e-12 ? n / l : vec3(0., 1., 0.); float f = abs(dot(n, V / max(D, .01)));
        float across = abs(vQ.x * V.z - vQ.y * V.x) / max(length(V.xz), .01), core = smoothstep(.80, .42, across), y = max(0., vR.x), hang = mix(1., .16, smoothstep(2.4, ${ROD.high.toFixed(1)}, y)); // across it: 0 in the middle, 1 at its edge
        vec3 whole = mix(vec3(.30, .92, .62) * .62, vec3(1.55), max(core, 1. - smoothstep(.5, .9, vR.z))) * hang + vec3(1.2) * exp(-y / .10) + vec3(1.5) * vR.w;
        vec3 bits = mix(vec3(.05, .16, .12) + vec3(.7, 1., .86) * f * f * .35, vec3(1.7), (1. - smoothstep(.3, .9, vR.y)) * (.35 + .65 * core)); float e = smoothstep(.86, 1., length(vQ.xy)) * max(smoothstep(.06, .0, vQ.z), smoothstep(.94, 1., vQ.z)); bits += vec3(.9, 1., .95) * e * .8;
        vec3 c = vR.y > 0. && vQ.w < .5 ? bits : whole; c *= mix(1., vR.z, .8) * mix(.4, 1., smoothstep(300., 130., D)) * smoothstep(640., 420., D);
        #ifdef IMAGE
        if (vR.y <= 0. && fwidth(vQ.z) < 1e-6) discard; // no faces between piece and piece, they would lie there as dots
        c *= .55 * exp(-y / 3.4) * (1. - .55 * smoothstep(.35, .9, normalize(V).y));
        #endif
        float g = 1. - exp(-sq(uFogD * D) - uFogD * D * .35); gl_FragColor = vec4(c * (1. - g * .3), 1.); }` });
  const mesh = new THREE.Mesh(g, stuff(false)), image = new THREE.Mesh(g, stuff(true)); mesh.name = 'rods'; image.name = 'image'; mesh.frustumCulled = image.frustumCulled = false; mesh.onBeforeRender = image.onBeforeRender = measure; image.renderOrder = 1; return { mesh, image };
}

export function hall({ part, M, low = false }) {
  const own = { uTide: { value: 0 }, uAt: { value: -1e4 }, uCut: { value: new Float32Array(N).fill(-1) }, uPulse: { value: new Float32Array(N).fill(-1) }, uFly: { value: new THREE.Vector4(0, 0, -60, 1) }, uLast: { value: new THREE.Vector4(0, -999, 0, -1) }, uWide: { value: 0 }, uGo: { value: (M.SCENE?.threads || Array.from({ length: N }, () => ({ s: 0, x: 0 }))).map((q) => { const p = sample(M.main, q.s, {}) || {}, by = q.x * (THREADS.wide - 1); return new THREE.Vector2(Math.cos(p.h) * by, Math.sin(p.h) * by); }) } /* they hang further out in the second lap */ }, group = new THREE.Group(), L = [], S = bodies({ solids: part.solids, quads: part.quads.filter((q) => q.kind !== 'rib') }); group.name = 'hall';
  // the ribs. Four faces to a piece, eight pieces to a side, in the order the plan wrote them: the inner one, the outer one, and the two that look along the road
  const ribs = part.quads.filter((q) => q.kind === 'rib'), n = ribs.length / 64, LAMP = [0.85, 0.03, [0.62, 0.62, 0.02, 0.02], [0.02, 0.02, 0.62, 0.62]]; ribs.forEach((q, i) => S.face(q.p, { kind: kindOf(q.c), seed: rnd((i >> 6) + 0.2), foot: q.p[0][1] - 40, lamp: (i >> 6) % 4 ? 0.05 : LAMP[i % 4], along: (i >> 2) % 8 * 5 }));
  const outer = (rib, side, piece) => ribs[rib * 64 + side * 32 + piece * 4 + 1].p, inner = (rib, side, piece) => ribs[rib * 64 + side * 32 + piece * 4].p, mid = (P) => P.reduce((a, v) => add(a, v, 1 / P.length), [0, 0, 0]);
  // what ties them together: a beam over the ridge, three along each side. Under the ridge one long line of light
  const beam = (a, b, up, out, h, w, lamp) => { const q = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([u, v]) => [u, v]); for (let k = 0; k < 4; k++) { const [u0, v0] = q[k], [u1, v1] = q[(k + 1) % 4], P = (e, u, v) => add(add(e, out, (u * w) / 2), up, (v * h) / 2); S.face([P(a, u0, v0), P(b, u0, v0), P(b, u1, v1), P(a, u1, v1)], { kind: KIND.glass, seed: 0.4, foot: a[1] - 40, lamp: k === 0 ? lamp : 0.02 }); } };
  for (let i = 0; i + 1 < n; i++) { const top = (r) => mid([inner(r, 0, 7)[1], inner(r, 1, 7)[1]].map((v) => [v[0], Math.max(...inner(r, 0, 7).map((q) => q[1])), v[2]])), a = top(i), b = top(i + 1), len = Math.hypot(b[0] - a[0], b[2] - a[2]), across = [-(b[2] - a[2]) / len, 0, (b[0] - a[0]) / len], up = [0, 1, 0]; beam(add(a, up, 0.8), add(b, up, 0.8), up, across, 1.6, 1.1, 0.7); L.push([add(a, up, -0.35), add(b, up, -0.35), 0.2, '#b8ffdc', 0.95, 1e6]);
    if (!low) for (const side of [0, 1]) for (const piece of [2, 4, 6]) { const p = mid(outer(i, side, piece)), q = mid(outer(i + 1, side, piece)), v = outer(i, side, piece), t = sub(v[1], v[0]), l = Math.hypot(...t), T = t.map((x) => x / l), O = [T[1] * across[2], 0, 0]; void O; beam(p, q, T, [across[0] * T[1], -(across[0] * T[0] + across[2] * T[2]), across[2] * T[1]], 1.1, 0.5, 0.05); } }
  const dark = new THREE.Mesh(S.geometry(), solidStuff({ lit: GREEN, haze: 0.85, mist: [0.016, 16, 260] })); dark.name = 'dark'; group.add(dark);

  // the lines of the plan: each rib knows where it stands (its tag), the threads are made anew
  const beads = part.lines.filter((l) => Math.abs(l[2] - 0.16) < 1e-6), rib0 = part.lines.filter((l) => Math.abs(l[2] - 0.26) < 1e-6), o = {}; let s0 = 0, best = 1e9; for (let s = 4500; s < 4900; s += 1) { sample(M.main, s, o); const m = mid(inner(0, 0, 7).concat(inner(0, 1, 7))), d = (o.x - m[0]) ** 2 + (o.z - m[2]) ** 2; if (d < best) { best = d; s0 = s; } }
  rib0.forEach((l, i) => { if (!((i >> 4) % 4)) L.push([l[0], l[1], 0.16, l[3], 1.1, s0 + (i >> 4) * STEP]); }); /* only every fourth is lit, the three between stand black before its light */ for (const l of part.lines) if (!beads.includes(l) && !rib0.includes(l) && Math.abs(l[2] - 0.08) > 1e-6) /* no light on the columns: they are dark bodies */ L.push([...l, 1e6]);
  const lines = lineMesh(L, { haze: 0.5, uniforms: own, head: 'uniform float uAt;', paint: 'if (vTag < 9e5) { float a = vTag - uAt; c *= .13 + 1.05 * smoothstep(170., 50., a) * smoothstep(-30., 10., a); }' }); group.add(lines);

  // light that falls: rain at the far end, never over the road and never closer than forty metres. A drop has a bright head and a long tail over it, five metres a second
  const D = []; for (let i = 0; i + 1 < n; i++) for (let j = 0; j < 2; j++) { const s = s0 + i * STEP + 2 + 8 * rnd(i * 13 + j), side = j ? 1 : -1, t = i / (n - 1), half = 52 + 14 * Math.sin(Math.PI * t); sample(M.main, s, o); const x = side * (o.wr + 13 + (half - o.wr - 21) * rnd(i * 17 + j + 3) ** 1.3), top = Math.min(42, (46 + 10 * Math.sin(Math.PI * t)) * (1 - (Math.abs(x) / half) ** 1.35) ** 0.62 - 1), X = o.x + Math.cos(o.h) * x, Z = o.z + Math.sin(o.h) * x; D.push([[X, o.y + top, Z], [X, o.y - 0.5, Z], 0.07 + 0.05 * rnd(i + j * 7), rnd(i * 5 + j) < 0.2 ? '#d8fff0' : GREEN, 1.1, rnd(i * 29 + j * 3)]); }
  const drops = lineMesh(D, { haze: 0.6, far: [320, 520], uniforms: own, head: 'uniform float uTide;', paint: 'float e = fract(uTide * .125 + vTag * 7.) , d = fract(e - vT + vTag * 3.); c *= .05 + 1.5 * exp(-d * 7.) * smoothstep(0., .012, d) + 2. * exp(-d * 90.); c *= smoothstep(40., 85., length(cameraPosition - vP));' }); group.add(drops);

  // the pillars: each a solid rod on the road, and from its top a hair of light up to the ridge
  const at = beads.slice(0, N).map(([a], i) => { const r = Math.min(n - 1, Math.max(0, Math.round((4716 + (564 * i) / 23 - s0) / STEP))); return [a[0], a[1] - 0.5, a[2], Math.max(...inner(r, 0, 7).map((v) => v[1])) - 1]; });
  const threads = lineMesh(at.map(([x, y, z, top], i) => [[x, y + ROD.high - 0.1, z], [x, top, z], 0.03, '#c8ffe6', 0.4, i]), { haze: 0.3, far: [420, 640], uniforms: own, head: `uniform vec2 uGo[${N}]; uniform float uWide;`, warp: 'p.xz += uGo[int(aW.w + .5)] * uWide;' }); group.add(threads);
  const R = rods(at, low, own), o2 = {}; group.add(R.mesh, R.image);
  // where it ends: a pale opening, brightest at the road. It is gone long before anybody is there
  { const r = n - 1, X = []; for (const side of [0, 1]) for (let p = 0; p < 8; p++) { const q = inner(r, side, p), ys = q.map((v) => v[1]), lo = q[ys.indexOf(Math.min(...ys))], hi = q[ys.indexOf(Math.max(...ys))], m = mid(q), a = [m[0], lo[1], m[2]], b = [m[0], hi[1], m[2]], c = mid([...inner(r, 0, p), ...inner(r, 1, p)]); X.push(...lo, ...hi, c[0], b[1], c[2], ...lo, c[0], b[1], c[2], c[0], a[1], c[2]); }
    sample(M.main, s0 + r * STEP, o); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(X, 3)); const pale = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: { uFoot: { value: o.y } }, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, vertexShader: 'varying vec3 vP; void main(){ vec4 w = modelMatrix * vec4(position, 1.); vP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }', fragmentShader: 'varying vec3 vP; uniform float uFoot; void main(){ float D = length(cameraPosition - vP); gl_FragColor = vec4(vec3(.20, .36, .32) * (.25 + .75 * exp(-max(0., vP.y - uFoot) / 14.)) * smoothstep(90., 260., D) * smoothstep(900., 640., D), 1.); }' })); pale.name = 'pale'; group.add(pale); }
  sample(M.main, s0 + 306, o); const G = glow({ x: o.x, z: o.z, r: [560, 560], y: -40, high: 330, colour: '#2fff9c', k: 0.045 }); G.name = 'glow'; group.add(G);
  return {
    group, cut(i) { if (i < 0) { own.uCut.value.fill(-1); own.uPulse.value.fill(-1); } else if (i < N && own.uPulse.value[i] < 0) own.uPulse.value[i] = 0; },
    hit(i, V = 60, side = 1) { if (!(i >= 0 && i < N) || own.uCut.value[i] >= 0) return; own.uCut.value[i] = 0; sample(M.main, M.SCENE?.threads?.[i]?.s ?? 4716 + (564 * i) / 23, o2); const c = Math.cos(o2.h), d = Math.sin(o2.h); own.uFly.value.set(d * V, 0, -c * V, Math.sign(side) || 1); own.uLast.value.set(at[i][0], at[i][1], at[i][2], i); },
    update(dt, S) { own.uTide.value = (own.uTide.value + dt) % 3600; if (S) { own.uAt.value = S.d % M.LAP_LENGTH; own.uWide.value = S.light && S.d > M.LAP_LENGTH ? 1 : 0; } /* S.d counts on in the second lap */ for (const q of [own.uCut.value, own.uPulse.value]) for (let i = 0; i < N; i++) if (q[i] >= 0 && q[i] < 9) q[i] += dt; }, dispose() { free(group); },
  };
}
