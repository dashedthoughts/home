// The entrances of VEKTOR and KURENAI in the picture. entry.js says where everything is at t; this file moves the bike there, bends its rider, and draws what is made of light:
// the wire of a machine that is not there yet, the streaks of its tail lamps, the current at its hubs, and the edge behind which its black glass closes.
// world.js puts the bike on its mark in every picture as it always does, and only then asks for this. So nothing here has to be put back but what world.js does not
// set itself: the points of the rider and the materials of the parts. stop() does both, whenever it is called
import * as THREE from 'three';
import { fresh } from './fx.js';
import { BURSTS, LONG, RINGS, enters, ride, drawn, body, lens, BONES, clamp, mix, ease, span } from '../entry.js';

const V3 = THREE.Vector3, { sin, cos, abs, min, max, hypot, atan2, asin, exp, PI } = Math, WAIT = 1300, BEAM = [[1.5, 0.7, 0.55], [2.5, 1.1, 0.5], [3.8, 1.7, 0.42], [5.6, 2.4, 0.3]]; // WAIT: longer nobody looks at an empty stand, milliseconds. BEAM: the wedge of light before a lamp, [metres ahead, how wide, how bright]

/** lines of light in the air, n of them. Each has two ends, the moment the light reaches each of them, how long it burns (0 = for good), a width and a colour */
export function createStrokes(n) {
  const geo = new THREE.InstancedBufferGeometry(), D = new Float32Array(n * 16), L = new THREE.InstancedInterleavedBuffer(D, 16, 1).setUsage(THREE.DynamicDrawUsage); geo.setAttribute('position', new THREE.Float32BufferAttribute([0, -1, 0, 1, -1, 0, 0, 1, 0, 1, 1, 0], 3)); geo.setIndex([0, 1, 2, 2, 1, 3]);
  ['aA', 'aB', 'aC', 'aD'].forEach((k, i) => geo.setAttribute(k, new THREE.InterleavedBufferAttribute(L, 4, i * 4))); geo.instanceCount = 0;
  const u = { uT: { value: 0 }, uK: { value: 1 }, uFront: { value: new THREE.Vector4(0, 0, 0, -1) } }, mesh = new THREE.Mesh(geo, new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    vertexShader: `attribute vec4 aA, aB, aC, aD; uniform float uT, uK; uniform vec4 uFront; varying vec2 vQ; varying vec3 vC; varying float vH; void main(){ // aA, aB: an end, and when the light is there. aC: colour, width in metres. aD: how long it burns, how bright the tip is, 1 = cut off square, for a line that others carry on
      float w = max(aB.w - aA.w, 1e-4), head = clamp((uT - aA.w) / w, 0., 1.); if (uT <= aA.w) { gl_Position = vec4(2., 2., 2., 1.); return; }
      vec3 p0 = aA.xyz, p1 = mix(aA.xyz, aB.xyz, head), p = mix(p0, p1, position.x); mat4 M = projectionMatrix * modelViewMatrix; vec4 a = M * vec4(p0, 1.), b = M * vec4(p1, 1.); if (a.w < .1 || b.w < .1) { gl_Position = vec4(2., 2., 2., 1.); return; }
      float asp = projectionMatrix[1][1] / projectionMatrix[0][0], birth = mix(aA.w, mix(aA.w, aB.w, head), position.x), age = uT - birth; vec2 d = (b.xy / b.w - a.xy / a.w) * vec2(asp, 1.); float l = length(d); d = l > 1e-5 ? d / l : vec2(1., 0.); vec4 c = mix(a, b, position.x);
      float real = aC.w * projectionMatrix[1][1] / c.w, wide = max(real, .0042), left = aD.x > 0. ? max(0., 1. - age / aD.x) : 1.; vH = min(1., .35 + .65 * real / wide) * (left * left) * uK * (1. + aD.y * exp(-age * 16.)); // a thin line far away gets no thinner than the picture can show, only fainter
      if (uFront.w >= 0.) vH *= smoothstep(-.02, .16, abs(p.z - uFront.x) - uFront.w); vC = aC.rgb; vQ = vec2(position.x, position.y); c.xy += (vec2(-d.y, d.x) * position.y + d * (position.x - .5) * .5 * (1. - aD.z)) * wide / vec2(asp, 1.) * c.w; gl_Position = c; }`,
    fragmentShader: 'varying vec2 vQ; varying vec3 vC; varying float vH; void main(){ float r = 1. - abs(vQ.y), core = smoothstep(.5, .85, r), halo = r * r * .32; gl_FragColor = vec4((vC * (halo + core) + vec3(.55) * core * dot(vC, vec3(.34))) * vH, 1.); }' }));
  mesh.frustumCulled = false; mesh.renderOrder = 8; mesh.visible = false; mesh.matrixAutoUpdate = false; let k = 0;
  return { mesh, u, begin() { k = 0; }, get n() { return k; },
    add(ax, ay, az, ta, bx, by, bz, tb, r, g, b, w, life = 0, tip = 0, butt = 0) { if (k >= n) return; const i = k++ * 16; D[i] = ax; D[i + 1] = ay; D[i + 2] = az; D[i + 3] = ta; D[i + 4] = bx; D[i + 5] = by; D[i + 6] = bz; D[i + 7] = tb; D[i + 8] = r; D[i + 9] = g; D[i + 10] = b; D[i + 11] = w; D[i + 12] = life; D[i + 13] = tip; D[i + 14] = butt; },
    end() { geo.instanceCount = k; if (k) { L.clearUpdateRanges(); L.addUpdateRange(0, k * 16); L.needsUpdate = true; } } };
}

/** the paint of a bike, cut open: only what lies this side of the edge is there, and the edge burns. The same shader with a few lines round it, the same colours and lights by reference */
const CUT = `uniform mat4 uInv; uniform vec4 uCut, uLit, uRod; uniform vec3 uEdge;
  void main(){ vec3 q = (uInv * vec4(vP, 1.)).xyz; skinMain(); float d = abs(q.z - uCut.x) + (.3 * (.45 - q.y) + .012 * floor(fract(q.y * 7.3 + .3) * 3.)) * uCut.w, e = uCut.y - d; if (e < 0.) discard; // uCut: where it begins, how far from there the edge is, how strongly it burns, 1 while it moves
    if (vM.w > .001) { float f = length(q.yz - vec2(.378, -.902)), r = length(q.yz - vec2(.358, .9)), k = r < .335 ? uLit.x : f < .335 ? uLit.y : uLit.z; gl_FragColor.rgb *= k; } else gl_FragColor.rgb *= uLit.w; // the lamps: the ring behind, the ring in front, everything else. uLit.w: how much light there is on the rest
    gl_FragColor.rgb += uEdge * uCut.z * (exp(-e * 42.) + .05 * exp(-e * 9.));
    if (uRod.w > 0.) { vec3 l = uRod.xyz - vP, N = normalize(vN), V = normalize(cameraPosition - vP); if (dot(N, V) < 0.) N = -N; float o = dot(l, l) + 1e-4; gl_FragColor.rgb += uEdge * uRod.w * max(0., dot(N, l) / sqrt(o)) * (.004 + .16 * pow(max(0., 1. - max(0., dot(N, V))), 4.)) / (.05 + o * 6.); } }`; // uRod: where the rod is, how bright. It draws the edge of his jaw and his chest against the night;
function cutOpen(m, u) { const c = new THREE.ShaderMaterial({ uniforms: { ...m.uniforms, ...u }, vertexShader: m.vertexShader, fragmentShader: m.fragmentShader.replace('void main(){', 'void skinMain(){') + CUT, defines: { ...m.defines }, side: m.side, transparent: m.transparent, depthWrite: m.depthWrite }); return c; }

export function createEntrance(K) { // K: what world.js lends: { add, renderer, scene, camera, U, glows, pools, shades, smoke, sparks, fovFor, zoom(), tails, plant, wire(), small }
  const { U, camera } = K, uCut = { uInv: { value: new THREE.Matrix4() }, uCut: { value: new THREE.Vector4(0, 9, 0, 0) }, uLit: { value: new THREE.Vector4(1, 1, 1, 1) }, uRod: { value: new THREE.Vector4(0, 0, 0, 0) }, uEdge: { value: new THREE.Color(0.5, 1.6, 2.2) } }, uMan = { ...uCut, uCut: { value: new THREE.Vector4(0, 99, 0, 0) }, uLit: { value: new THREE.Vector4(1, 1, 1, 1) } };
  let air = null, quick = null, held = null, rig = null, cut = null; // air: lines laid down beforehand. quick: those that are new in every picture. held: keeps the cut shaders alive. rig: the rider of the bike in hand. cut: its open skin
  const E = { on: false, kind: '', where: '', place: '', jams: 0, last: 0, t: 0, T: 0, begun: 0, wait: 0, left: 0, rush: 0, boost: 0, me: null, base: null };
  const M = new THREE.Matrix4(), B = new THREE.Matrix4(), I = new THREE.Matrix4(), Q = new THREE.Quaternion(), Q2 = new THREE.Quaternion(), EU = new THREE.Euler(0, 0, 0, 'YXZ'), S = new V3(1, 1, 1), P = new V3(), W = new V3(), X = new V3(), T = new V3(), C = new THREE.Color(), at = {}, D = {}, L = {}, light = new THREE.Color(), BLUE = new THREE.Color('#5a9dff'), RED = new THREE.Color('#ff1420'), WARM = new THREE.Color('#fff0d8'), DARK = new THREE.Color('#ffffff');

  /** its shaders and its lines, made while nobody waits: once, behind the menu. The parts that hold the shaders hang hidden in the scene, where warm.js finds them */
  function prepare(me, now) {
    if (!air) { air = createStrokes(1500); quick = createStrokes(120); K.add(air.mesh); K.add(quick.mesh); }
    if (!held && me) { held = new THREE.Group(); held.visible = false; const tiny = (geo) => { const g = new THREE.BufferGeometry(); for (const k in geo.attributes) g.setAttribute(k, new THREE.BufferAttribute(geo.attributes[k].array.slice(0, 3 * geo.attributes[k].itemSize), geo.attributes[k].itemSize)); return g; }; for (const [m, g] of [[me.mat, me.body.children[0].geometry], [me.glass, me.body.children[0].geometry], ...(me.suit ? [[me.suit, me.man.geo]] : [])]) { const c = cutOpen(m, uCut); c.uniforms = { ...c.uniforms }; held.add(new THREE.Mesh(tiny(g), c)); } K.add(held); }
    if (now) for (const o of needs()) if (!o.userData.now) { o.userData.now = true; }
  }
  const needs = () => [...(held?.children || []), air.mesh, quick.mesh, ...[K.smoke, K.glows, K.pools, K.shades].map((o) => o.mesh).filter(Boolean)]; // all that has to be there before it begins
  const built = () => !!held && needs().every((o) => { const p = K.renderer.properties.get(o.material).currentProgram; if (!p) { K.renderer.compile({ traverse: (f) => f(o), traverseVisible() {} }, camera, K.scene); return false; } return p.isReady(); });

  /** which bones carry which point of the rider, and how much of it: two each. From his joints, once for every form of the bike */
  function bind(me) {
    const m = me.man, J = m.J, rest = m.rest.attributes, n = rest.position.count, a = rest.position.array, b = new Uint8Array(n * 2), w = new Float32Array(n), N = (k) => BONES.indexOf(k), sm = (v) => { v = clamp(v, 0, 1); return v * v * (3 - 2 * v); };
    const along = (p, q, x, y, z) => { const d = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], l = hypot(...d); return ((x - p[0]) * d[0] + (y - p[1]) * d[1] + (z - p[2]) * d[2]) / l; }, len = (p, q) => hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]);
    const hip = [0, ...J.hip], chest = [0, ...J.chest], neck = [0, ...J.neck], hj = [J.hips ?? 0.09, ...J.hip];
    for (const [name, from, to] of m.parts) for (let i = from; i < to; i++) {
      const x = a[i * 3], y = a[i * 3 + 1], z = a[i * 3 + 2], X1 = abs(x), side = x >= 0 ? 'R' : 'L'; let p = 'top', q = 'top', k = 0; // k: how much of the second one
      if (name === 'back') { p = 'low'; q = 'top'; k = sm((along(hip, chest, x, y, z) - len(hip, chest)) / 0.16 + 0.5); if (k > 0.99) { p = 'top'; q = 'head'; k = 0.55 * sm((along(chest, neck, x, y, z) - len(chest, neck)) / 0.09); } }
      else if (name === 'head') p = q = 'head';
      else if (name === 'arm') { const u = along(J.shoulder, J.elbow, X1, y, z), l = len(J.shoulder, J.elbow), f = along(J.elbow, J.hand, X1, y, z); if (u < l * 0.35) { p = `up${side}`; q = 'top'; k = 0.4 * sm(-u / 0.09 + 0.3); } else { p = `up${side}`; q = `fo${side}`; k = sm((f - (l - u)) / 0.12 + 0.5); } }
      else if (name === 'thigh') { p = `th${side}`; q = 'low'; k = 0.6 * sm(0.55 - along(hj, J.knee, X1, y, z) / 0.14); }
      else if (name === 'shin') { p = `sh${side}`; q = `th${side}`; k = sm(0.5 - along(J.knee, J.ankle, X1, y, z) / 0.13); }
      else { p = `ft${side}`; q = `sh${side}`; k = sm((y - J.ankle[1] - 0.01) / 0.06); }
      b[i * 2] = N(p); b[i * 2 + 1] = N(q); w[i] = k;
    }
    rig = { me, b, w, n, pos: a, nor: rest.normal.array, at: body(me.kind, J), J }; return rig;
  }
  const BM = new Float32Array(BONES.length * 12);
  /** bend him: every point goes with its bones */
  function bend(t, lean) {
    const R = rig.at(t, lean), g = rig.me.man.geo.attributes, o = g.position.array, m = g.normal.array, { b, w, n, pos, nor } = rig;
    BONES.forEach((k, j) => { const [r, p, h] = R.bones[k]; for (let i = 0; i < 3; i++) { const c = i * 3; BM[j * 12 + i * 4] = r[c]; BM[j * 12 + i * 4 + 1] = r[c + 1]; BM[j * 12 + i * 4 + 2] = r[c + 2]; BM[j * 12 + i * 4 + 3] = p[i] - r[c] * h[0] - r[c + 1] * h[1] - r[c + 2] * h[2]; } });
    for (let i = 0, q = 0; i < n; i++, q += 3) { const x = pos[q], y = pos[q + 1], z = pos[q + 2], u = nor[q], v = nor[q + 1], s = nor[q + 2], A = b[i * 2] * 12, F = b[i * 2 + 1] * 12, k = w[i], l = 1 - k;
      for (let c = 0; c < 3; c++) { const e = c * 4, a0 = BM[A + e] * l + BM[F + e] * k, a1 = BM[A + e + 1] * l + BM[F + e + 1] * k, a2 = BM[A + e + 2] * l + BM[F + e + 2] * k; o[q + c] = a0 * x + a1 * y + a2 * z + BM[A + e + 3] * l + BM[F + e + 3] * k; m[q + c] = a0 * u + a1 * v + a2 * s; } }
    g.position.needsUpdate = g.normal.needsUpdate = true; return R.joints;
  }
  /** his points as they were made */
  function straighten() { if (!rig) return; const g = rig.me.man.geo.attributes; g.position.array.set(rig.pos); g.normal.array.set(rig.nor); g.position.needsUpdate = g.normal.needsUpdate = true; rig = null; }
  function open(me) { cut = { me, parts: [] }; const paint = cutOpen(me.mat, uCut), glass = cutOpen(me.glass, uCut), man = E.kind === 'vektor' ? cutOpen(me.suit || me.mat, uMan) : paint; for (const [o, m] of [[me.body.children[0], paint], ...me.wheels.map((w) => [w.spin.children[0], paint]), [me.body.children[2], glass], [me.rider.children[0], man]]) { cut.parts.push([o, o.userData.real || o.material]); /* its own, not what stands in for it */ o.material = m; } cut.mats = [paint, glass, man]; }
  function close() { if (!cut) return; for (const [o, m] of cut.parts) { o.material = m; o.visible = true; o.userData.bare = false; o.userData.real = undefined; } for (const m of cut.mats) m.dispose(); cut = null; }

  /** the lines of VEKTOR: when the light gets to a point depends on how far it is from the rod, so they grow out of it both ways */
  function wire(me) {
    const J = me.man.J, [, hy, hz] = J.hand, far = 2.1, when = (x, y, z, j) => 0.64 + 0.66 * min(1, (hypot(z - hz, (y - hy) * 0.7) + 0.35 * abs(abs(x) - 0.15)) / far) ** 0.85 + j; air.begin(); light.copy(me.mat.uniforms.uCol.value[14]);
    const l = max(light.r, light.g, light.b, 0.01); light.multiplyScalar(1 / l); C.copy(light); let j = 0; for (const { p, w } of K.wire()) { j = (j * 7 + 3) % 11; for (let i = 0; i < p.length - 1; i++) { const a = p[i], b = p[i + 1]; let ta = when(...a, j * 0.004), tb = when(...b, j * 0.004); const s = ta <= tb; const [c, d] = s ? [a, b] : [b, a]; if (!s) [ta, tb] = [tb, ta]; air.add(c[0], c[1], c[2], ta, d[0], d[1], d[2], max(tb, ta + 0.012), C.r * w * 1.5, C.g * w * 1.5, C.b * w * 1.5, 0.0055 + 0.006 * (w > 1), 0, 6); } }
    air.end(); air.u.uK.value = 1;
  }
  /** what the tail lamps of KURENAI leave in the air: his way is known, so it is laid down beforehand, and the light runs along it */
  function streaks(me) {
    air.begin(); const n = 110, q = {}, e = {}, end = 1.62, one = (t, x, y, z, o) => { ride('kurenai', E.place, t, o); const c = cos(o.yaw), s = sin(o.yaw), r = o.lean, X1 = x * cos(r) + y * sin(r), Y1 = -x * sin(r) + y * cos(r); return [o.x + X1 * c - z * s, Y1 + rise(o.lean), o.z + X1 * s + z * c]; };
    for (const p of me.lamps.tail) for (const s of p[0] ? [-1, 1] : [1]) for (let i = 0; i < n; i++) { const a = (i / n) * end, b = ((i + 1) / n) * end, A1 = one(a, p[0] * s, p[1], p[2] + 0.03, q), B1 = one(b, p[0] * s, p[1], p[2] + 0.03, e), k = 1.25 * min(1, e.v / 7) * min(1, i / 5); if (k > 0.02) air.add(...A1, a, ...B1, b, k, 0.012 * k, 0.03 * k, 0.038, 1.7, 1.2, 1); }
    air.end(); air.u.uK.value = 1;
  }
  let high = null; const rise = (lean) => (high ? high(lean) : 0); // it rolls up on the edge of its tyres when it leans

  function begin(me, where, o = {}) {
    stop(); if (!me?.man || !enters(me.kind) || where === 'drive' && o.still) return false; prepare(me, true); Object.assign(E, { on: true, kind: me.kind, where, place: o.place || where, jams: 0, last: performance.now(), t: 0, begun: performance.now(), wait: performance.now(), V0: o.V0 || 0, T: LONG[me.kind] + (o.V0 > 3 ? 0.4 : 0), me: null, going: false, puff: 0, k: 0 }); return true;
  }
  function take(me) { // the bike in hand has changed: its near form is there, or this is the first picture
    straighten(); close(); E.me = me; high = E.kind === 'kurenai' ? me.rise : null; bind(me); prepare(me); open(me); if (E.kind === 'vektor') wire(me); else streaks(me);
  }
  /** ready to begin? The road is empty till then, but not for long */
  function waits(me, near) { if (E.going) return false; if (built() && (near || performance.now() - E.wait > WAIT)) { E.going = true; E.begun = E.last = performance.now(); return false; } if (performance.now() - E.wait > WAIT) { stop(); return false; } return true; }
  function stop(gone = true) { const was = E.on; if (was) E.me?.settle?.(); /* he sits up from where he is, he does not jump there */ straighten(); close(); E.on = false; E.me = null; E.left = 0; if (air && gone) { air.mesh.visible = false; air.begin(); air.end(); } if (quick) { quick.mesh.visible = false; } if (was && gone) K.smoke.clear(); return was; }

  /** the bike stands on its mark (root), h = the way it looks there. From there it is moved to where it is now. False when there is nothing to do */
  function step(dt, me, near, h) {
    if (!E.on) return false; if (me.kind !== E.kind) { stop(); return false; }
    if (waits(me, near)) { me.root.visible = false; return true; } if (!E.on) return false;
    if (E.me !== me) take(me); { const n = performance.now(), gap = n - E.last; E.last = n; if (gap > 400 && E.jams < 3) { E.jams++; E.begun += gap - dt * 1000; } } /* one long halt, as when the garage has only just opened, is no slow machine: he goes on from where he was. At most three times */ E.t = max(E.t + dt, (performance.now() - E.begun) / 1000 - 0.25); /* a picture that took long is made up for: the clock counts, not the pictures, and what is heard goes with what is seen */ if (E.t >= E.T) { finish(); return false; }
    const t = min(E.t, LONG[E.kind]), R = me.root, garage = E.where === 'garage', stand = garage ? 0.12 : 0; ride(E.kind, E.place, t, at); E.boost = 0;
    // ---- the ground at the mark, and the machine on it
    Q.setFromEuler(EU.set(R.rotation.x, -h, R.userData.roll || 0, 'YXZ')); P.copy(R.position); M.compose(P, Q, S); const lean = at.lean - stand * at.rest;
    X.set(at.x, rise(at.lean), at.z).applyMatrix4(M); Q2.setFromEuler(EU.set(0, -at.yaw, -lean, 'YXZ')); R.position.copy(X); R.quaternion.copy(Q).multiply(Q2); R.visible = true;
    const steer = clamp(at.steer + (garage ? 0.32 * at.rest : 0), -1.3, 1.3), fwd = at.v * cos(at.yaw - (at.way || 0)) * dt; me.leanNow = 0; me.pose(at.pitch, 0, at.heave, steer, fwd, E.kind === 'kurenai' && at.slip > 0.2 ? fwd * 0.3 : fwd, 0);
    const J = bend(t, lean); R.updateMatrixWorld(); B.copy(me.body.matrixWorld); quick.begin(); if (E.kind === 'vektor') leap(me, t, J, dt); else slide(me, t, J, dt, garage); quick.end(); quick.mesh.visible = quick.n > 0; quick.mesh.matrix.copy(B); quick.mesh.matrixWorld.copy(B);
    return true;
  }
  const foot = (p, k) => { X.set(p[0], 0.012, p[2]).applyMatrix4(B); W.set(p[0], p[1], p[2]).applyMatrix4(B); const up = max(0, p[1] - 0.09); K.shades.add(X.x, X.y - 0.002, X.z, 0.26 + up * 0.5, DARK, k * clamp(1 - up * 1.6, 0, 1), 0.4 + up * 0.5, -E.me.root.rotation.y); };
  /** VEKTOR: the rod, the wire, the glass that closes over it, the two rings and the wave of light over the road */
  function leap(me, t, J, dt) {
    drawn(t, D); const [rh, lh, , ] = [J.R.hand, J.L.hand], rest = rig.J.hand, c = light, up = max(0, (rh[1] + lh[1]) / 2 - rest[1]), back = (rh[2] + lh[2]) / 2 - rest[2], fall = 1 - span(t, 1.1, 1.23), nose = 0.1 * up * fall; quick.u.uT.value = 1;
    // the machine hangs in his hands till it stands on its wheels
    I.makeRotationX(nose); I.setPosition(0, up * fall - 0, back * fall + rest[1] * 0); X.set(0, rest[1], rest[2]).applyMatrix4(I); I.elements[13] += rest[1] + up * fall - X.y; I.elements[14] += rest[2] + back * fall - X.z; I.premultiply(B); air.mesh.matrix.copy(I); air.mesh.matrixWorld.copy(I); air.mesh.visible = t > 0.62 && D.skin < 1; air.u.uT.value = t;
    const edge = D.skin * 2.9, on = D.skin > 0.002; air.u.uFront.value.set(-1.4, 0, 0, on ? edge : -1); uCut.uInv.value.copy(B).invert(); uCut.uCut.value.set(-1.4, on ? edge : -1, on && D.skin < 1 ? 1.5 * (1 - 0.5 * D.skin) : 0, D.skin < 0.98 ? 1 : 0); uCut.uEdge.value.copy(c).multiplyScalar(1.6).addScalar(0.25); const dim = 0.18 + 0.82 * span(t, RINGS[0] + 0.03, RINGS[1] + 0.12); uCut.uLit.value.set(D.rear, D.front, dim, 1); for (const [o] of cut.parts) if (o !== me.rider.children[0]) { o.visible = on; o.userData.bare = D.skin < 0.5; } /* while it is mostly lines it throws no shadow of a whole machine (sun.js) */
    air.u.uK.value = 0.9 + 0.25 * max(0, 1 - abs(t - 1.28) / 0.12); // it flares a little as he lands
    // the rod: in his right hand as he runs, across both as he leaps, then its two halves draw apart into the grips
    { const s = min(0.96, D.split * 1.05), k = (1 - span(t, 1.14, 1.3)) * 2.6, two = span(t, 0.55, 0.65), mid = [0, 1, 2].map((i) => (rh[i] + lh[i]) / 2), f = exp(-(((t - 0.62) / 0.05) ** 2)), el = J.R.elbow, w = atan2(el[2] - rh[2], el[1] - rh[1]), v = w + clamp(1.4 - w, -0.55, 0.55), d = [0.1, -cos(v), -sin(v)], l = hypot(rh[0] - mid[0], rh[1] - mid[1], rh[2] - mid[2]) || 1; // w: which way his forearm points, from straight down. The rod lies near that line, and rather level than upright
      const ends = [rh, lh].map((q, n) => q.map((p, i) => mix(rh[i] + d[i] * (n ? 0.3 : -0.15), p + ((p - mid[i]) / l) * 0.13, two))), from = [rh, lh].map((q) => q.map((p, i) => mix(rh[i], mix(mid[i], p, s), two))), at = mid.map((p, i) => mix(rh[i] + d[i] * 0.08, p, two));
      if (k > 0.01) for (const n of [0, 1]) quick.add(...from[n], 0, ...ends[n], 0.01, c.r * k, c.g * k, c.b * k, 0.022 + 0.02 * f);
      W.set(...at).applyMatrix4(B); C.copy(c); K.glows.add(W.x, W.y, W.z, mix(0.55, 0.75, two) + 0.6 * f, C, 0.26 * min(1, k) + 0.4 * f); P.set(W.x, B.elements[13] + 0.03, W.z); K.pools.add(P.x, P.y, P.z, 2.6 + 2 * f, C, 0.14 * min(1, k) + 0.35 * f, 2.6 + 2 * f, 0); uCut.uRod.value.set(W.x, W.y, W.z, min(1, k) * (1 - span(t, 0.9, 1.2)) * (1 + f)); }
    // the wave: out from under the wheels as the second ring is there
    if (D.pulse > 0 && D.pulse < 1) { const u = 1 - (1 - D.pulse) ** 2, most = (1 - D.pulse) ** 2.6 * 1.1, r = 0.5 + 2.6 * u; for (let i = 0; i < 52; i++) { // no drawn ring: short lines that shoot outwards over the wet ground, each as long and as quick as it likes
      const h = sin(i * 12.9898 + 1) * 43758.5453, f = h - Math.floor(h), g = (f * 17.3) % 1, a = ((i + 0.7 * f) / 52) * PI * 2, q = r * (0.72 + 0.36 * g), l = min(q * 0.5, 0.12 + 0.22 * f), k = most * (0.4 + 0.8 * g); quick.add(sin(a) * (q - l), 0.02, -cos(a) * (q - l + 0.9), 0, sin(a) * q, 0.02, -cos(a) * (q + 0.9), 0.01, c.r * k, c.g * k, c.b * k, 0.012 + 0.012 * u, 0, 0, 0); } K.pools.add(me.root.position.x, me.root.position.y + 0.02, me.root.position.z, 3 + 6 * u, c, 0.5 * (1 - D.pulse) ** 2, 3 + 6 * u, 0); }
    for (const [k, z] of [[D.rear, 0.9], [D.front, -0.9]]) if (k > 1.02) { W.set(0, 0.36, z).applyMatrix4(B); K.glows.add(W.x, W.y, W.z, 2.4, c, 0.5 * (k - 1)); }
    { const k = clamp((t - 0.7) / 0.5, 0, 1) * (1 - D.skin * 0.7), y = B.elements[13]; W.set(0, 0, 0.1).applyMatrix4(B); K.pools.add(W.x, y + 0.03, W.z, 2.2, c, 0.16 * k, 3.4, -me.root.rotation.y); }
    if (D.skin > 0.3) K.plant(me); else { const k = 0.85 * (1 - span(t, 0.62, 0.8)); foot(J.R.ankle, k); foot(J.L.ankle, k); X.set(J.hip[0], 0.012, J.hip[2]).applyMatrix4(B); K.shades.add(X.x, X.y, X.z, 0.9, DARK, 0.4, 1.1, -me.root.rotation.y); }
    me.brake(0);
  }
  /** KURENAI: lamp and tail lamps, smoke off both tyres, current at the hubs */
  let seed = 1; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647 - 0.5;
  function slide(me, t, J, dt, garage) {
    const R = me.root, far = hypot(at.x, at.z), dark = clamp((far - 4.5) / 9, 0, 1); uCut.uInv.value.copy(B).invert(); uCut.uCut.value.set(0, 99, 0, 0); uCut.uLit.value.set(1, 1, 1, 1 - 0.93 * ease(dark)); /* out of the dark: only its lamps are there at first */ const lit = garage ? 1 - at.rest : 1;
    me.brake(t > 0.7 && t < 1.9 ? 1 : 0); K.tails(me, t > 0.7 && t < 1.9 ? 1 : 0.4, true); air.mesh.matrix.copy(M); air.mesh.matrixWorld.copy(M); air.mesh.visible = true; air.u.uT.value = t; air.u.uFront.value.w = -1; quick.u.uT.value = 1;
    { const p = me.lamps.head[0]; W.set(p[0], p[1], p[2] - 0.1).applyMatrix4(me.body.matrixWorld); X.set(0, 0, -1).transformDirection(R.matrixWorld); U.uHeadP.value.copy(W); U.uHeadD.value.copy(X); U.uHeadI.value = (garage ? 0.3 : max(U.uHeadI.value, 1)) * lit; /* in the garage it is pointed at the lens over a pale floor */ T.copy(camera.position).sub(W).normalize(); const f = max(0, X.dot(T)); K.glows.add(W.x, W.y, W.z, 0.7 + (garage ? 0.15 : 0.8) * f ** 3 + 1.5 * dark, WARM, (0.2 + (garage ? 0.12 : 0.5) * f ** 4 + 0.3 * dark) * lit); /* in the garage it looks past the lens with his face just behind it */ K.glows.add(W.x, W.y, W.z, 0.22, WARM, 1.6 * f ** 2 * lit); const up = asin(clamp(X.y, -1, 1)), pool = (d, w, a, l) => K.pools.add(W.x + X.x * d, R.position.y + X.y * d + 0.03, W.z + X.z * d, w, WARM, a, l, -R.rotation.y, up); pool(4, 3.4, 0.12 * lit, 8); const k = garage ? span(t, 0.7, 0.9) * (1 - span(t, 1.04, 1.24)) : 0; if (k > 0) for (const [d, w, a] of BEAM) pool(d, w, a * k, w * 1.5); /* as he throws it round, the lamp sweeps over the ground before the lens */ }
    // smoke, a puff every so many centimetres of the slide, from both tyres
    if (dt > 0 && at.slip > 0.12) { E.puff += dt * (10 + 90 * at.slip * min(1, at.v / 8)) * (K.small ? 0.45 : 0.8); const vx = sin(at.way), vz = -cos(at.way); T.set(vx, 0, vz).transformDirection(M).multiplyScalar(at.v); for (; E.puff >= 1; E.puff--) { const w = me.wheels[t > 1 || rnd() > -0.1 ? me.wheels.length - 1 : 0].hub.position, g = rnd() * dt; W.set(0, 0.08, w.z).applyMatrix4(R.matrixWorld); W.addScaledVector(T, -0.045); const go = 0.15 * (rnd() + 0.5), l = (garage ? 0.25 : 0.2) + 0.06 * rnd(); K.smoke.emit(W.x - T.x * g + rnd() * 0.25, W.y + 0.05, W.z - T.z * g + rnd() * 0.25, T.x * go + rnd() * 0.8, 0.25 + 0.45 * (rnd() + 0.5), T.z * go + rnd() * 0.8, 0.3, 2, 0.15 * min(1, 0.35 + at.slip), 0.9 + 0.9 * (rnd() + 0.5), l, l * 1.01, l * 1.06); } }
    // current: three short bursts that crawl over the lower half of the wheels and find the road, new ones thirty times a second
    const live = max(0, ...BURSTS.map((b) => (t > b && t < b + 0.15 ? 1 - (t - b) / 0.15 : 0))); uCut.uLit.value.w *= 1 + 0.35 * (1 - span(t, 1.7, 2.6)) + 0.4 * live; /* what the lamp throws back off the road, and the current: on a mountain without a street light it would be a black shape */
    if (live > 0) { seed = 1 + Math.floor(t * 30) * 7919; const k = 2.4 * live ** 0.6; for (const w of me.wheels) { const y = w.r, wz = w.hub.position.z; for (let n = 0; n < 4; n++) { const s = n % 2 ? 1 : -1, a0 = PI + rnd() * 1.2, by = (rnd() > 0 ? 1 : -1) * (0.08 + 0.06 * (rnd() + 0.5)); let x0, y0, z0; for (let i = 0; i <= 6; i++) { const a = a0 + by * i, r = w.r * (0.96 + 0.22 * rnd()), x1 = s * (0.11 + 0.05 * rnd()), y1 = max(0.015, y + cos(a) * r), z1 = wz + sin(a) * r, q = k * (1 - 0.1 * i); if (i) quick.add(x0, y0, z0, 0, x1, y1, z1, 0.01, 0.5 * q, 0.8 * q, 1.6 * q, 0.009, 0, 0, 1); x0 = x1; y0 = y1; z0 = z1; } } W.set(0, 0.1, wz).applyMatrix4(R.matrixWorld); K.glows.add(W.x, W.y, W.z, 0.8, BLUE, 0.25 * live); K.pools.add(W.x, R.position.y + 0.02, W.z, 1.2, BLUE, 0.35 * live, 1.2); } }
  }
  /** the lens, after the ordinary one has been set: at the end it is the ordinary one to the hair */
  function look() {
    if (!E.on || !E.going || !E.me) return; const t = min(E.t, LONG[E.kind]); lens(E.kind, E.place, t, at, L); if (L.k >= 1) return; const R = E.me.root.position, k = L.k;
    W.set(L.x, L.y, L.z).applyMatrix4(M); T.set(L.tx, L.ty, L.tz).applyMatrix4(M); const zoom = (camera.aspect < 1 ? 1.12 : 1) * (E.where === 'garage' ? mix(1, K.zoom(), 0.6) : 1); if (zoom !== 1) { X.set(L.tx, L.y, L.tz).applyMatrix4(M); W.sub(X).multiplyScalar(zoom).add(X); } /* further off, but no lower: on a slope the lens would go into the ground */ W.y = max(W.y, M.elements[13] + 0.14);
    if (k > 0) { const c = camera.position, a0 = atan2(W.x - R.x, W.z - R.z), r0 = hypot(W.x - R.x, W.z - R.z), a1 = atan2(c.x - R.x, c.z - R.z), r1 = hypot(c.x - R.x, c.z - R.z), da = atan2(sin(a1 - a0), cos(a1 - a0)), a = a0 + da * k, r = mix(r0, r1, k), y = mix(W.y, c.y, k); X.set(0, 0, -1).applyQuaternion(camera.quaternion).multiplyScalar(c.distanceTo(R)).add(c); T.lerp(X, k); W.set(R.x + sin(a) * r, y, R.z + cos(a) * r); }
    camera.position.copy(W); const f = mix(K.fovFor(L.fov), camera.fov, k); camera.up.set(0, 1, 0); camera.lookAt(T); camera.fov = f;
  }
  function finish() { const { kind, where } = E, left = kind === 'kurenai'; stop(!left); if (left) { E.left = 1.8; } E.done = { kind, where }; if (kind === 'vektor' && where === 'drive') E.rush = 2.6; }
  /** what goes on hanging in the air when it is over fades by itself */
  function after(dt, V) { if (E.on) return; if (E.left > 0) { E.left -= dt; air.u.uT.value += dt; air.mesh.visible = E.left > 0; } if (E.rush > 0 && V > 1.5) E.rush -= dt; }
  /** how far before its mark the machine is on a drive that begins at speed: metres. It stands, and then it goes off and is as fast as the drive wants it when its time is up */
  const behind = () => { if (!E.on || !(E.V0 > 3)) return 0; const n = 0.85, u = clamp((E.t - (E.T - n)) / n, 0, 1); return (E.V0 * n * (1 - u * u)) / 2; };
  return { E, begin, step, look, stop, after, behind, prepare, ready: built, get on() { return E.on; }, get going() { return E.on && E.going; }, /** its lamps, 0..1: a machine that is not there yet has none */ get lamp() { return !E.on ? 1 : !E.going ? 0 : E.kind === 'vektor' ? span(E.t, RINGS[1] - 0.06, RINGS[1] + 0.14) : 1; }, /** VEKTOR has just gone off: its ribbon stands behind it for a moment */ get rush() { return E.rush > 0; }, over() { const d = E.done; E.done = null; return d; }, dispose() { stop(); } };
}
