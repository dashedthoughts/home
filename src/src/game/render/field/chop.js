// The race of solid light (hard.js): a rival who rides through a wall breaks into glass, and is built again when he rides on. The same language as gone.js, only cheaper: at most two of them at once, one draw of pieces and one ring each.
//   the blow     within three hundredths of a second he is pieces of his own glass, still in his shape. They let go and go on down the road at a good part of his speed, bounce once and slide, so that whoever rides behind him rides through them
//   his wall     is put out from the machine backwards in WAY.out seconds (fx.js, createWall, uGone)
//   he rides on  WAY.back seconds: first only his lines, nose to tail, then the body behind one white line. The skin is a copy of his own paint with the cut in it (gone.js, cutOf)
//   const c = createChop(ctx);  the parts of render/light-view.js, and  c.rival(i, v, r, dt)  once a picture for every rival after he has been seated: it says whether he is drawn · c.away(v, r) true while there is nothing of him
// The points are taken once from the machine of one of them, in slices, before the start; all five have the same. Reads: gone.js, light.js, the road (track/circuit.js), lib.js.
import * as THREE from 'three';
import { main, sample } from '../../track/circuit.js';
import { shineOf } from '../../light.js';
import { COMMON, U } from '../lib.js';
import { PIECE_F, RING_F, cutOf } from './gone.js';

/** how many pieces: a strong card, LOW or a phone · skin = seconds he is still drawn after the blow · out = seconds until his wall is out · back = seconds it takes to build him again, line = of them until the body follows the lines · last = seconds until nothing lies there any more */
export const SHARDS = { high: 6000, low: 900 }, WAY = { skin: 0.03, out: 0.25, back: 0.6, line: 0.2, last: 1.9 };
/** how far from his machine his wall is out, metres, t seconds after the blow */
export const burnt = (t) => 130 * Math.min(1, Math.max(0, t) / WAY.out) ** 1.4;
const LIT = new Set([5, 6, 8, 14]), hash = (n) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
const swap = (t, ...pairs) => { for (const [a, b] of pairs) { if (!t.includes(a)) throw new Error(`chop.js: gone.js has changed, "${a}" is not there`); t = t.replaceAll(a, b); } return t; };

const SHARD_V = /* glsl */ `
  ${COMMON}
  attribute vec4 aP, aN; uniform mat4 uM; uniform float uT, uGap, uV, uLens, uCalm; uniform vec3 uGo, uOut, uO; uniform vec2 uSlope;
  varying vec3 vP, vC; varying vec4 vS, vH; // as in gone.js
  float hh(float a, float b){ return fract(sin(a * 91.345 + b * 47.853) * 43758.5453); }
  mat3 turn(vec3 a, float w){ float c = cos(w), s = sin(w), q = 1. - c; return mat3(c + a.x * a.x * q, a.x * a.y * q + a.z * s, a.x * a.z * q - a.y * s, a.x * a.y * q - a.z * s, c + a.y * a.y * q, a.y * a.z * q + a.x * s, a.x * a.z * q + a.y * s, a.y * a.z * q - a.x * s, c + a.z * a.z * q); }
  void main(){
    float seed = aP.w * 97. + 3., line = step(100., aN.w), h1 = hh(seed, 1.), h2 = hh(seed, 2.), h3 = hh(seed, 3.), h4 = hh(seed, 4.), h5 = hh(seed, 5.), h6 = hh(seed, 6.), h7 = hh(seed, 7.); vec3 r3 = vec3(h1, h2, h3) - .5;
    float way = distance(aP.xyz, vec3(0., .42, -1.27)) / 80., age = uT - way, hold = .02 + .05 * h6 * h6, a = max(0., age - hold), ride = min(max(uT, 0.), way + hold), open = clamp(age / .08, 0., 1.); // until it lets go it rides on as fast as he did
    float s = .013 + .034 * spow(h4, 2.2); if (h5 < .03) s = .045 + .025 * h6; vec3 box = h7 < .45 ? vec3(1. + .7 * h1, .26 + .2 * h2, 1. + .3 * h3) : .8 + .3 * vec3(h1, h2, h3);
    vec3 N = normalize(mat3(uM) * aN.xyz + 1e-5), A = normalize(cross(N, abs(N.y) < .9 ? vec3(0., 1., 0.) : vec3(1., 0., 0.))), P = (uM * vec4(aP.xyz, 1.)).xyz + uGo * uV * ride + N * open * .03 * (h2 - .2) + r3 * (.004 + .02 * open);
    // free: most of it on down the road, in a stream as wide as he was, a few high up. One bounce, then it slides till it lies
    vec3 v = uGo * uV * (.30 + .62 * h3) + uOut * ((h1 - .5) * 2.6 + (h7 - .5) * 9. * spow(h2, 5.)) + N * 1.2 * h5; float vy = .3 + 1.9 * h4 + 5.4 * spow(h6, 7.), r = s * box.y * .5 + .002;
    float H = max(r, P.y - uO.y - dot(P.xz - uO.xz, uSlope)), tl = (vy + sqrt(max(0., vy * vy + 19.62 * (H - r)))) / 9.81, a1 = min(a, tl), drag = (1. - exp(-.5 * a1)) / .5, up = H + vy * a1 - 4.905 * a1 * a1, w = (5. + 26. * h2) * a1, lie = 0.; vec3 go = v * drag, now = v * exp(-.5 * a1); now.y = vy - 9.81 * a1;
    if (a > tl) { float vb = .34 * max(0., 9.81 * tl - vy), tb = vb / 4.905, a2 = a - tl, ab = min(a2, tb); vec3 vh = v * exp(-.5 * tl) * .7; float sp = length(vh) + 1e-5, a3 = clamp(a2 - tb, 0., sp / 11.);
      go += vh * ab + vh / sp * (sp * a3 - 5.5 * a3 * a3); up = r + vb * ab - 4.905 * ab * ab; w += (2.5 + 13. * h2) * ab; lie = smoothstep(0., .07, a2 - tb); now = vh * max(0., 1. - 11. * a3 / sp); now.y = (vb - 9.81 * ab) * step(a2, tb); }
    vec3 F = P + go; F.y = uO.y + dot(F.xz - uO.xz, uSlope) + max(r, up); now = mix(uGo * uV, now, step(1e-5, a));
    float size = age < 0. ? 0. : (1. - smoothstep(.45, 1., a / (.22 + 1.5 * h6))) * (1. - smoothstep(${(WAY.last - 0.4).toFixed(2)}, ${WAY.last.toFixed(2)}, uT)), held = mix(max(1., uGap * 1.18 / s), 1., smoothstep(0., .05, a)); if (uCalm > .5) { F = P; size = 1. - smoothstep(.08, .35, age); }
    mat3 B = mat3(A, N, cross(A, N)); B = turn(normalize(r3 + vec3(1e-4, 2e-4, 3e-4)), w + open * .9 * (h7 - .5)) * B; if (lie > 0.) { mat3 L = turn(vec3(0., 1., 0.), h1 * 6.283); B = mat3(normalize(mix(B[0], L[0], lie)), normalize(mix(B[1], L[1], lie) + 1e-4), normalize(mix(B[2], L[2], lie))); }
    size *= smoothstep(.5, 2.2, distance(F, cameraPosition)); // what flies past the lens itself is no pane before it
    float c0 = hh(seed, dot(position, vec3(3., 7., 13.)) + 20.); vec3 c = B * (position * box * (1. - .16 * c0 + .05 * h1) * s * held) * size, rel = (now - uGo * uLens) / 170.; if (dot(c, rel) < 0.) c -= rel * size; // its own trail, as the lens that rides along would have it
    vP = F + c; vC = position; vS = vec4(seed, h1 < .24 ? 1. : 0., age * 6.3, line); vH = vec4((1.4 * exp(-a / .10) + step(h5, .45) * 1.5 * exp(-a / .9)) * exp(1.9 * (h2 + h7 - 1.)), smoothstep(.3, .9, a), h6, 0.);
    gl_Position = size < .002 ? vec4(2., 2., 2., 1.) : projectionMatrix * viewMatrix * vec4(vP, 1.);
  }`;
const SHARD_F = swap(PIECE_F, ['c += vec3(.92, .97, 1.) * 7. *', 'c += mix(vec3(.92, .97, 1.), uLine, .62) * 7. *'], ['mix(uLine * .6, vec3(.13, .30, .44), .72)', 'uLine * .8'], ['smoothstep(1., 1.7, uT)', 'smoothstep(1.2, 1.8, uT)']); // hot it is of his colour, for you see him from behind and want to know who it was
const WAVE_F = swap(RING_F, ['R = 16. * uT', 'R = 46. * uT'], ['mix(uLine, vec3(1.), .55) * k * 5.', 'mix(uLine, vec3(1.), .14) * k * 3.6'], ['w = max(.010 + .006 * R, px)', 'w = max(.012 + .0025 * R, px)'], ['(.010 + .006 * R) / px', '(.012 + .0025 * R) / px'], ['exp((r - R) * 5.)', 'exp((r - R) * 1.6)'], ['exp(-R * .55)', 'exp(-R * .19)']);

export function createChop(ctx) {
  const geo = new THREE.InstancedBufferGeometry(), low = () => ctx.phone || ctx.low?.(), A = new THREE.Vector3(), B = new THREE.Vector3(), o1 = {}, white = new THREE.Color('#eaf8ff'); let work = null, gap = 0.05, ready = false, of = null, hard = false, full = true, lens = 0;
  { const P = [], I = []; for (let i = 0; i < 8; i++) P.push((i & 1) - 0.5, ((i >> 1) & 1) - 0.5, ((i >> 2) & 1) - 0.5); for (const [a, b, c, d] of [[0, 2, 3, 1], [4, 5, 7, 6], [0, 1, 5, 4], [2, 6, 7, 3], [0, 4, 6, 2], [1, 3, 7, 5]]) I.push(a, b, c, a, c, d); geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); geo.setIndex(I); }
  geo.setAttribute('aP', new THREE.InstancedBufferAttribute(new Float32Array(4), 4)); geo.setAttribute('aN', new THREE.InstancedBufferAttribute(new Float32Array(4), 4)); geo.instanceCount = 0; const flat = new THREE.PlaneGeometry(44, 44).rotateX(-Math.PI / 2);
  const group = new THREE.Group(); group.name = 'chop'; ctx.add(group);
  const sets = [0, 1].map(() => {
    const u = { ...U, uT: { value: 0 }, uLine: { value: new THREE.Color() }, uM: { value: new THREE.Matrix4() }, uGap: { value: 0.05 }, uV: { value: 0 }, uLens: { value: 0 }, uCalm: { value: 0 }, uGo: { value: new THREE.Vector3(0, 0, -1) }, uOut: { value: new THREE.Vector3(1, 0, 0) }, uO: { value: new THREE.Vector3() }, uSlope: { value: new THREE.Vector2() }, uWallN: { value: new THREE.Vector3(1, 0, 0) }, uWallC: { value: new THREE.Color(0, 0, 0) } };
    const pieces = new THREE.Mesh(geo, new THREE.ShaderMaterial({ uniforms: u, vertexShader: SHARD_V, fragmentShader: SHARD_F, side: THREE.DoubleSide })), ring = new THREE.Mesh(flat, new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -16, vertexShader: 'varying vec2 vQ; varying vec3 vP; void main(){ vQ = position.xz; vec4 w = modelMatrix * vec4(position, 1.); vP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }', fragmentShader: WAVE_F }));
    for (const o of [pieces, ring]) { o.frustumCulled = o.visible = false; group.add(o); } ring.renderOrder = 3; return { u, pieces, ring, r: null, t: 9 };
  });
  const partsOf = (v) => [{ g: v.whole, m: v.body, k: 0, at: [0, 0] }, ...v.wheels.map((w) => ({ g: w.disc.geometry, m: w.disc, k: w.front ? 1 : 2, at: [w.y, w.hub.position.z] })), { g: v.man.geo, m: v.rider, k: 3, at: [0, 0] }];
  /** points of his skin as evenly spread as they can be had cheaply: one to a little cube. A millisecond or two at a time */
  function* take(v) {
    const want = low() ? SHARDS.low : SHARDS.high, W = [], P = partsOf(v); let all = 0, n = 0;
    for (const p of P) { const a = p.g.attributes, x = a.position.array, I = p.g.index.array, sum = new Float32Array(I.length / 3); let s = 0; for (let t = 0; t < sum.length; t++) { const i = I[t * 3] * 3, j = I[t * 3 + 1] * 3, k = I[t * 3 + 2] * 3, ax = x[j] - x[i], ay = x[j + 1] - x[i + 1], az = x[j + 2] - x[i + 2], bx = x[k] - x[i], by = x[k + 1] - x[i + 1], bz = x[k + 2] - x[i + 2]; s += 0.5 * Math.hypot(ay * bz - az * by, az * bx - ax * bz, ax * by - ay * bx); sum[t] = s; } Object.assign(p, { a, I, sum, s }); all += s; yield; }
    for (const p of P) { const m = Math.round((want * 4 * p.s) / all), x = p.a.position.array, y = p.a.normal.array; let t = 0; for (let i = 0; i < m; i++) { const q = ((i + hash(++n)) / m) * p.s; while (t < p.sum.length - 1 && p.sum[t] < q) t++; let r1 = hash(n + 0.31), r2 = hash(n + 0.77); if (r1 + r2 > 1) { r1 = 1 - r1; r2 = 1 - r2; } const r0 = 1 - r1 - r2, [a, b, c] = [p.I[t * 3], p.I[t * 3 + 1], p.I[t * 3 + 2]], f = (z, k) => z[a * 3 + k] * r0 + z[b * 3 + k] * r1 + z[c * 3 + k] * r2, l = Math.hypot(f(y, 0), f(y, 1), f(y, 2)) || 1; W.push([f(x, 0), f(x, 1) + p.at[0], f(x, 2) + p.at[1], f(y, 0) / l, f(y, 1) / l, f(y, 2) / l, LIT.has(Math.floor(p.a.aS.getX(a))) ? 100 : 0, hash(n + 0.9)]); if (n % 1200 === 0) yield; } }
    let lo = 0.01, hi = 0.3, keep = null; for (let turn = 0; turn < 9; turn++) { const g = (lo + hi) / 2, seen = new Set(), l = []; for (const q of W) { const k = (Math.floor(q[0] / g) + 512) * 1048576 + (Math.floor(q[1] / g) + 512) * 1024 + Math.floor(q[2] / g) + 512; if (!seen.has(k)) { seen.add(k); l.push(q); } } if (l.length > want) lo = g; else { hi = g; keep = l; } yield; }
    const p = new Float32Array(keep.length * 4), q = new Float32Array(keep.length * 4); keep.forEach((c, i) => { p.set([c[0], c[1], c[2], c[7]], i * 4); q.set([c[3], c[4], c[5], c[6]], i * 4); }); geo.setAttribute('aP', new THREE.InstancedBufferAttribute(p, 4)); geo.setAttribute('aN', new THREE.InstancedBufferAttribute(q, 4)); geo.instanceCount = keep.length; gap = hi;
  }
  // his skin with the cut in it: his lines are LONG ahead of the rest
  const skins = new Map();
  function skinOf(v) {
    let q = skins.get(v); if (q && q.mat === v.mat && q.suit === v.suit) return q; if (q) shed(v); const own = { uT: { value: 0.8 }, uBack: { value: -9 } /* it only ever comes back */, uInv: { value: new THREE.Matrix4() }, uLine: { value: new THREE.Color() } };
    q = { mat: v.mat, suit: v.suit, own, parts: partsOf(v).map((p) => { const m = cutOf((p.k === 3 && v.suit) || v.mat, p.k, own); m.fragmentShader = swap(m.fragmentShader, ['if (D + (hh', 'if (vM.w > .3) D += 1.7; if (D + (hh']); const o = new THREE.Mesh(p.g, m); o.frustumCulled = o.visible = o.matrixAutoUpdate = false; group.add(o); return { o, m, of: p.m }; }) }; skins.set(v, q); return q;
  }
  const shed = (v) => { for (const p of skins.get(v)?.parts || []) { p.m.dispose(); p.o.removeFromParent(); } skins.delete(v); }, bare = (v) => { for (const p of skins.get(v)?.parts || []) p.o.visible = false; };
  function blow(i, v, r, S) {
    if (!ready) return; const s = sets.find((q) => q.t >= WAY.last) || (sets[0].t > sets[1].t ? sets[0] : sets[1]), u = s.u; s.t = r.gone; s.r = r; u.uM.value.copy(v.body.matrixWorld); u.uLine.value.set(S.light.others[i].line).multiplyScalar(shineOf(S.light.others[i])); u.uV.value = Math.max(8, r.v0 || r.V); u.uGap.value = gap; u.uWallC.value.copy(u.uLine.value).multiplyScalar(0.6);
    sample(main, r.d % S.len, o1); const n = Math.sin(o1.h), c = Math.cos(o1.h), k = Math.tan(o1.cam || 0), g = o1.g || 0; u.uGo.value.set(n, 0, -c); u.uOut.value.set(c, 0, n); u.uWallN.value.copy(u.uOut.value); u.uSlope.value.set(g * n - k * c, -g * c - k * n); u.uO.value.set(v.root.position.x, o1.y + (v.root.position.x - o1.x) * u.uSlope.value.x + (v.root.position.z - o1.z) * u.uSlope.value.y, v.root.position.z);
    s.ring.position.copy(u.uO.value); s.ring.position.y += 0.012; s.ring.quaternion.setFromUnitVectors(B.set(0, 1, 0), A.set(-u.uSlope.value.x, 1, -u.uSlope.value.y).normalize()); s.at = [v.root.position.x, v.root.position.y + 0.6, v.root.position.z];
  }
  return {
    group, count: () => geo.instanceCount, ready: () => ready,
    enter(S) { hard = !!(S.light?.hard || S.light?.glitch); for (const s of sets) { s.t = 9; s.pieces.visible = s.ring.visible = false; } for (const v of ctx.rivals()) { v.apart = v.built = 0; bare(v); } },
    step(S, dt, see) {
      hard = !!(S.light.hard || S.light.glitch); full = see.full; lens = S.down ? 0 : S.B.V; if (!hard) return;
      if (!ready) { const v = ctx.rivals().find((q) => q.man && q.whole); if (v && of !== v && !work) { of = v; work = take(v); } if (work) { const t = performance.now(); let r; do r = work.next(); while (!r.done && performance.now() - t < (S.count > 0 ? 5 : 2)); if (r.done) { work = null; ready = true; } } }
      else if (S.count > 0 || S.raceT < 5) { const v = ctx.rivals().find((q) => q.man && q.whole && !(skins.get(q)?.mat === q.mat && skins.get(q)?.suit === q.suit)); if (v) skinOf(v); } // one of them a picture: they hang there unseen, so their shader is asked for early (warm.js)
      for (const s of sets) { if (s.t < WAY.last) s.t += dt; const on = s.t < WAY.last; s.pieces.visible = on; s.ring.visible = on && full && s.t < 0.5; s.u.uT.value = s.t; s.u.uLens.value = lens; s.u.uCalm.value = full ? 0 : 1; if (on && full && s.t < 0.14) { const f = Math.exp(-s.t / 0.03); ctx.glows.add(s.at[0], s.at[1], s.at[2], 1.2 + 6 * s.t, white, 4 * f); } }
    },
    /** nothing of him is there: he has been taken apart, and he is not back */
    away: (v, r) => hard && !!r && r.gone > 0 && v.apart > 0,
    /** he has been seated for this picture. Takes him apart, and builds him again */
    rival(i, v, r, S, dt) {
      if (!hard || !v.man || !v.whole) { if (hard && r.gone > WAY.skin) v.root.visible = false; return; }
      if (r.gone > 0) { if (!v.apart) { v.apart = 1; v.built = 0; bare(v); v.root.updateMatrixWorld(true); if (r.gone < 0.3) blow(i, v, r, S); } if (r.gone > WAY.skin || S.light.others[i] === undefined) v.root.visible = false; return; }
      if (v.apart) { v.apart = 0; v.built = 1e-4; } if (!v.built) return; v.built += dt; if (v.built >= WAY.back) { v.built = 0; bare(v); return; }
      const q = skinOf(v); v.root.updateMatrixWorld(true); q.own.uT.value = 0.8 + (v.built - WAY.line) / (WAY.back - WAY.line); q.own.uLine.value.set(S.light.others[i].line); q.own.uInv.value.copy(v.body.matrixWorld).invert(); for (const p of q.parts) { p.o.matrix.copy(p.of.matrixWorld); p.o.matrixWorldNeedsUpdate = true; p.o.visible = true; } v.root.visible = false;
    },
    leave() { hard = false; for (const s of sets) { s.t = 9; s.pieces.visible = s.ring.visible = false; } for (const v of ctx.rivals()) { v.apart = v.built = 0; bare(v); } },
    dispose() { for (const v of [...skins.keys()]) shed(v); geo.dispose(); flat.dispose(); for (const s of sets) { s.pieces.material.dispose(); s.ring.material.dispose(); } group.removeFromParent(); },
  };
}
