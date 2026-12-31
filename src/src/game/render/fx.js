// Things that move for a moment: glows, light pools, tyre smoke, sparks, skid marks (rain has its own file). All pooled, nothing allocated per frame.
import * as THREE from 'three';
import { THIN, FAR, CUTS, tail, sinks } from './field/thin.js';
import { U, glowMaterial, poolMaterial, shadeMaterial } from './lib.js';
import { woven } from './woven.js';

const PI = Math.PI, M = new THREE.Matrix4(), V = new THREE.Vector3(), C = new THREE.Color(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), E = new THREE.Euler();

/** the road as a plane, at the place something breaks (o = a track sample): what falls remembers it, lands on it and lies on it */
export const ground = { x: 0, y: 0, z: 0, gx: 0, gz: 0, set(o) { const c = Math.cos(o.h), s = Math.sin(o.h), k = Math.tan(o.cam || 0), g = o.g || 0; this.x = o.x; this.y = o.y; this.z = o.z; this.gx = g * s - k * c; this.gz = -g * c - k * s; } };
/** of an array that is written afresh for every picture, only the part in use goes to the card */
export const fresh = (a, n) => { a.clearUpdateRanges(); a.addUpdateRange(0, n * a.itemSize); a.needsUpdate = true; };
const drop = (o) => { const G = ground; o.fx = o.x; o.fz = o.z; o.f = G.y + (o.x - G.x) * G.gx + (o.z - G.z) * G.gz; o.gx = G.gx; o.gz = G.gz; }, floorOf = (o) => o.f + (o.x - o.fx) * o.gx + (o.z - o.fz) * o.gz;

/** instanced soft lights, refilled every frame */
export function createGlows(n, { gain = 1, flat = false, shade = false } = {}) {
  const geo = new THREE.PlaneGeometry(1, 1); if (flat) geo.rotateX(-Math.PI / 2);
  const m = new THREE.InstancedMesh(geo, shade ? shadeMaterial() : flat ? poolMaterial({ gain }) : glowMaterial({ gain }), n);
  m.setColorAt(0, C); m.frustumCulled = false; m.count = 0; m.renderOrder = shade ? 4 : flat ? 3 : 8; /* the shade under a car lies over the pools of light: the glow under a sill shines out beside the car, and under it is dark, or the car would float on it */ m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.instanceColor.setUsage(THREE.DynamicDrawUsage);
  let k = 0;
  return {
    mesh: m, begin() { k = 0; },
    add(x, y, z, s, col, a = 1, sz = s, h = 0, pitch = 0, roll = 0) { if (k >= n) return; if (flat) M.compose(V.set(x, y, z), Q.setFromEuler(E.set(pitch, -h, roll, 'YXZ')), S.set(s, 1, sz)); else M.makeScale(s, s, s).setPosition(x, y, z); m.setMatrixAt(k, M); C.copy(col).multiplyScalar(a); m.setColorAt(k, C); k++; },
    end() { m.count = k; m.visible = k > 0; if (k) { fresh(m.instanceMatrix, k); fresh(m.instanceColor, k); } },
  };
}

export function createSmoke(n) {
  const geo = new THREE.InstancedBufferGeometry(), q = new THREE.PlaneGeometry(1, 1);
  geo.index = q.index; geo.setAttribute('position', q.attributes.position); geo.setAttribute('uv', q.attributes.uv);
  const L = woven(geo, ['aP', 'aA', 'aT'], n), P = L.data; geo.instanceCount = n;
  const thin = { value: 1 }, mat = new THREE.ShaderMaterial({
    uniforms: { ...U, uThin: thin }, transparent: true, depthWrite: false,
    vertexShader: `attribute vec4 aP; attribute vec4 aA; attribute vec4 aT; varying vec2 vUv; varying vec4 vA; varying vec3 vT; void main(){ vUv = uv; vA = aA; vT = vec3(aT.w, 0., 0.);
      if (aT.w > .5) { float a = aT.x, b = aT.y, e = aT.z, near = smoothstep(1.2, 5., distance(cameraPosition, aP.xyz)); /* none of it ever fills the picture */ vec3 X = vec3(cos(a) * cos(b), sin(b), sin(a) * cos(b)), Z = normalize(vec3(-sin(a), 0., cos(a))); vec3 Y = Z * cos(e) + cross(Z, X) * sin(e), N = normalize(cross(X, Y)), w = aP.xyz + (X * position.x + Y * position.y * (aT.w > 1.5 ? .8 : .5)) * aP.w * near; vec3 e3 = normalize(cameraPosition - w); vT.y = abs(dot(N, vec3(.36, .8, .48))); vT.z = pow(abs(dot(N, normalize(e3 + vec3(.3, .9, .3)))), 26.); gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.); if (aA.a <= 0.) gl_Position = vec4(2., 2., 2., 1.); return; }
      vT.yz = aT.xy * 4.3; float vR = aT.z; float c = cos(vR), s = sin(vR); vec4 mv = viewMatrix * vec4(aP.xyz, 1.); mv.xy += mat2(c, s, -s, c) * position.xy * aP.w; gl_Position = projectionMatrix * mv; float ln = length(mv.xyz); vA.a *= smoothstep(.5, 3.2, ln); /* what you drive through does not veil the lens */ vec4 nq = projectionMatrix * vec4(mv.xyz * (1. - min(aP.w * 1.2, ln * .6) / ln), 1.); gl_Position.z = nq.z / nq.w * gl_Position.w; if (aA.a <= 0.) gl_Position = vec4(2., 2., 2., 1.); }`,
    fragmentShader: `uniform float uThin; varying vec2 vUv; varying vec4 vA; varying vec3 vT; float h(vec2 p){ return fract(sin(dot(p, vec2(12.9, 78.2))) * 43758.5); } float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h(i), h(i+vec2(1,0)), f.x), mix(h(i+vec2(0,1)), h(i+vec2(1,1)), f.x), f.y); }
      void main(){ if (vT.x > .5) { vec2 q = vUv - .5; float k = fract(vT.x * 7.31); if (dot(q, vec2(.8, .6 - k)) > .3 || dot(q, vec2(-.9, .5 * k + .2)) > .34 || dot(q, vec2(k - .3, -1.)) > .36 - .2 * k) discard; // a torn corner, not a card
        gl_FragColor = vT.x > 1.5 ? vec4(vA.rgb * (.25 + .6 * vT.y) + vec3(.9, 1., 1.05) * vT.z * 2.2, vA.a * (.55 + .45 * vT.z)) : vec4(vA.rgb * (.1 + .75 * vT.y) + vT.z * .5, vA.a); return; }
      float d = length(vUv - .5) * 2., n = vn(vUv * 3.2 + vT.yz) * .62 + vn(vUv * 7.9 - vT.zy) * .38, a = smoothstep(1., .0, d + (n - .5) * .75) * smoothstep(1., .72, d); gl_FragColor = vec4(vA.rgb * (.8 + .4 * n), a * a * (3. - 2. * a) * vA.a * uThin); }`,
  });
  const mesh = new THREE.Mesh(geo, mat); mesh.frustumCulled = false; mesh.renderOrder = 7;
  const p = Array.from({ length: n }, () => ({ t: 1, life: 1, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, s: 1, g: 1, a: 0, r: 0, gg: 0, b: 0, k: 0, u: 0, v: 0, w: 0, wu: 0, wv: 0, ww: 0, f: 0, fx: 0, fz: 0, gx: 0, gz: 0 })); let k = 0;
  return {
    mesh, thin, // thin: how much of it this picture shows
    carry(f) { p.forEach(f); }, // to another map (world.js, prepare)
    emit(x, y, z, vx, vy, vz, size, grow, a, life, r, g, b) { const o = p[k = (k + 1) % n]; o.t = 0; o.life = life; o.x = x; o.y = y; o.z = z; o.vx = vx; o.vy = vy; o.vz = vz; o.s = size; o.g = grow; o.a = a; o.r = r; o.gg = g; o.b = b; o.k = 0; o.u = Math.random() * 9; o.v = Math.random() * 9; o.w = Math.random() * 6; o.ww = (Math.random() - 0.5) * 0.9; },
    /** a torn piece of panel (kind 1) or a splinter of glass (kind 2): it tumbles, bounces, skids a little and lies there for a while. Same pool, same draw as the smoke */
    shard(kind, x, y, z, vx, vy, vz, size, life, r, g, b) { this.emit(x, y, z, vx, vy, vz, size, 0, 1, life, r, g, b); const o = p[k], q = () => Math.random() - 0.5; drop(o); o.k = kind + Math.random() * 0.45; o.u = q() * 6; o.v = q() * 3; o.w = q() * 6; o.wu = q() * 16; o.wv = q() * 22; o.ww = q() * 22; },
    update(dt) {
      let i = 0; // the living ones close together, in their order
      for (let q = 0; q < n; q++) { const o = p[q]; if (o.t >= o.life) continue; o.t += dt; const j = i++ * 12; P[j + 11] = o.k;
        if (o.k) { const G = floorOf(o) + 0.025; o.vy -= 9.8 * dt; o.x += o.vx * dt; o.y += o.vy * dt; o.z += o.vz * dt; o.u += o.wu * dt; o.v += o.wv * dt; o.w += o.ww * dt;
          if (o.y < G) { o.y = G; const up = o.vy < -1.2; o.vy *= up ? -0.32 : 0; const f = up ? 0.72 : Math.exp(-dt * 5); o.vx *= f; o.vz *= f; o.wu *= f; o.wv *= up ? -0.5 : 0; o.ww *= up ? 0.5 : 0; if (!up) { const q = Math.exp(-dt * 18); o.v *= q; o.w = Math.round(o.w / PI) * PI + (o.w - Math.round(o.w / PI) * PI) * q; } }
          P[j] = o.x; P[j + 1] = o.y; P[j + 2] = o.z; P[j + 3] = o.s; P[j + 8] = o.u; P[j + 9] = o.v; P[j + 10] = o.w; P[j + 4] = o.r; P[j + 5] = o.gg; P[j + 6] = o.b; P[j + 7] = Math.min(1, (o.life - o.t) * 2); continue; }
        o.w += o.ww * dt; P[j + 8] = o.u; P[j + 9] = o.v; P[j + 10] = o.w; const f = Math.exp(-dt * 1.6); o.vx *= f; o.vz *= f; o.x += o.vx * dt; o.y += o.vy * dt; o.z += o.vz * dt; const u = Math.min(1, o.t / o.life); P[j] = o.x; P[j + 1] = o.y; P[j + 2] = o.z; P[j + 3] = o.s + o.g * Math.sqrt(u); P[j + 4] = o.r; P[j + 5] = o.gg; P[j + 6] = o.b; P[j + 7] = o.a * Math.min(1, u * 10) * (1 - u) ** 1.3; }
      mesh.visible = i > 0; geo.instanceCount = i; if (i) L.send(i);
    },
    clear() { for (const o of p) o.t = o.life; },
  };
}

/** a band of light that stays standing where somebody drove. One draw, `n` cross sections of four points each (lower and upper end of two lights), no memory taken after the start. Every cross section
 *  keeps how strong the light was when it was laid, so a band begins and ends softly along the road. streak 0: a wall of light with a hard bright edge, whole for a while and then gone. 1: what two
 *  lamps leave in the air, soft all round, thinner and thinner */
export function createRibbon(n = 96) {
  const P = new Float32Array(n * 12), A = new Float32Array(n * 8), F = new Float32Array(n * 4), I = [], at = { P: new THREE.BufferAttribute(P, 3), A: new THREE.BufferAttribute(A, 2), F: new THREE.BufferAttribute(F, 1) }, geo = new THREE.BufferGeometry(); geo.setAttribute('position', at.P); geo.setAttribute('aAge', at.A); geo.setAttribute('aAcross', at.F);
  for (let i = 0; i < n; i++) for (let k = 0; k < 4; k++) { F[i * 4 + k] = k; if (i < n - 1 && k < 3) { const a = i * 4 + k; I.push(a, a + 4, a + 5, a, a + 5, a + 1); } } geo.setIndex(I); for (const a of [at.P, at.A]) a.setUsage(THREE.DynamicDrawUsage); geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e6);
  const mat = new THREE.ShaderMaterial({ uniforms: { uLine: { value: new THREE.Color() }, uStreak: { value: 0 } }, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.NormalBlending, premultipliedAlpha: true, // it adds its light and covers a little of what is behind it: so it is there by day too
    vertexShader: 'attribute vec2 aAge; attribute float aAcross; varying vec2 vA; varying float vK, vN; void main(){ vA = aAge; vK = aAcross; vec4 q = modelViewMatrix * vec4(position, 1.); vN = -q.z; gl_Position = projectionMatrix * q; }',
    fragmentShader: `uniform vec3 uLine; uniform float uStreak; varying vec2 vA; varying float vK, vN; void main(){ float age = clamp(vA.x, 0., 1.), e = clamp(min(vK, 3. - vK), 0., 1.), mid = step(1., vK) * step(vK, 2.), near = smoothstep(.7, 2.4, vN), u = min(vK - 1., 2. - vK), core = smoothstep(.0, .42, u), lamp = exp(-(u - .16) * (u - .16) * 110.);
      float top = max(smoothstep(.86, 1., e) * (1. - mid), mid), foot = smoothstep(.07, .0, e), wall = mix(.34, .62, e * e); // the wall: its upper edge is the brightest, a thin line runs along the road, between them it is a sheet you can just see through
      float a = 4. * e * (1. - e), soft = mix(a * a, lamp * .95 + .07, mid), left = mix(1. - smoothstep(.4, 1., age), (1. - age) * sqrt(1. - age), uStreak) * vA.y * near;
      vec3 c = mix(uLine * (wall + foot * .9) + (uLine * 1.6 + vec3(.5) * mix(.6, core, mid)) * top, uLine * soft * 2.3 + vec3(.5, .22, .12) * soft * soft * (1. - age), uStreak); gl_FragColor = vec4(c * left, clamp(mix(.3 + .45 * top, .3 * soft, uStreak) * left, 0., 1.)); }` }), mesh = new THREE.Mesh(geo, mat); mesh.frustumCulled = false; mesh.renderOrder = 8; mesh.visible = false;
  const v = new THREE.Vector3(), row = []; let since = 0; for (let i = 0; i < n; i++) row.push({ t: 9, k: 0, p: new Float32Array(12) }); // row[0] is where he is now
  return { mesh, row, uniforms: mat.uniforms, /** M: where the machine stands, null = nobody lays it any more. k: how strong, 0..1. life: seconds */ update(M, ends, col, dt, k = 1, life = 1.7, streak = 0) {
    for (const r of row) r.t += dt / life; mat.uniforms.uLine.value.copy(col); mat.uniforms.uStreak.value = streak;
    if (M) { let r = row[0]; const [x, y0, y1, z] = ends, fill = () => { [[-x, y0], [-x, y1], [x, y1], [x, y0]].forEach(([a, b], k) => { v.set(a, b, z).applyMatrix4(M); r.p[k * 3] = v.x; r.p[k * 3 + 1] = v.y; r.p[k * 3 + 2] = v.z; }); r.t = 0; r.k = k; }; v.set(-x, y0, z).applyMatrix4(M); if (row[1].t < 1 && Math.hypot(v.x - row[1].p[0], v.z - row[1].p[2]) > 30) for (const q of row) q.t = 9; // he was put somewhere else
      if ((since += dt) >= life / (n - 4)) { since = Math.min(since - life / (n - 4), dt); row.unshift(r = row.pop()); } fill(); }
    let c = 0, seen = false; for (const r of row) { if (r.t >= 1) break; P.set(r.p, c * 12); for (let i = 0; i < 4; i++) { A[(c * 4 + i) * 2] = r.t; A[(c * 4 + i) * 2 + 1] = r.k; } seen ||= r.k > 0.004; c++; } mesh.visible = seen && c > 1; geo.setDrawRange(0, Math.max(0, c - 1) * 18); if (mesh.visible) { fresh(at.P, c * 4); fresh(at.A, c * 4); } } };
}

/** THE WALL OF LIGHT behind each of the six in the race of light. Everything about its look belongs in here; how long it is and how it sinks stands in field/thin.js (FAR, tail).
 *  Called like a ribbon: world.js (trail) lays it with update(M, ends = [half thickness, foot, top, how far back], colour, dt, k = 0..1 how strong, life = seconds). ripple(x, y, z): somebody has just gone through it there. all(k): the whole of it at once, 0 = out. row = the places it was laid at, the newest first: world.js takes from it where the road beside it glows.
 *  It is a pane of dark glass between two lines of light: a broad one along the road, a fine one along the top. It comes out of the tyre of the hind wheel, leaning as the machine leans, and stands up straight behind it. Far back the glass goes first, then the upper line comes down to the lower one, and that grows thinner and dimmer until there is nothing: it has no end one can point at.
 *  It is laid by the metre, not by the second. Every few metres its place is kept, farther back only as many of them as the bend needs, so a long wall takes no more drawing than a short one.
 *  Your own (mine) is a blade: low where it leaves the wheel, so that it never stands before the rider, a hair of light along the top, and glass only where you see it from the side */
// glass: how bright the pane is, in parts of his colour, and over: how much of what is behind it it hides [the others, your own, where it cuts] · top, foot: half the width of the two lines in metres [as a rule, where it cuts, your own] · melt: metres beyond his machine in which the glass comes in: nearer to the lens there is none, only the two lines
// hub: where the hind wheel turns, as the machine has it (up, back), and how much of the tyre it comes out of · low: how high it leaves the wheel, metres · grow: metres until it has its whole height [the others, your own] · stands: metres until it stands up straight · burn: seconds in which it goes out from the machine backwards · step, bend: metres and radians after which its place is kept again
const WALL = { glass: ['.055', '.030', '.075'], over: ['.42', '.34', '.65'], top: ['.015', '.030'], foot: ['.045', '.012', '.022'], melt: [1.5, 8], hub: [0.358, 0.9, 0.33], low: 0.6, grow: [4, 34], stands: 16, burn: 0.25, step: 1.5, bend: 0.07, ring: 14, wave: 0.9, gone: 0.7, image: ['.45', '.6'] };
export function createWall(n = 112) {
  const F = new Float32Array(n * 12), D = new Float32Array(n * 12), E = new Float32Array(n * 12), N = new Float32Array(n * 12), A = new Float32Array(n * 16), K = new Float32Array(n * 4), I = [], at = { F: new THREE.BufferAttribute(F, 3), D: new THREE.BufferAttribute(D, 3), E: new THREE.BufferAttribute(E, 3), N: new THREE.BufferAttribute(N, 3), A: new THREE.BufferAttribute(A, 4) }, geo = new THREE.BufferGeometry();
  geo.setAttribute('position', at.F); geo.setAttribute('aUp', at.D); geo.setAttribute('aSide', at.E); geo.setAttribute('aRoad', at.N); geo.setAttribute('aTail', at.A); geo.setAttribute('aAcross', new THREE.BufferAttribute(K, 1)); for (const a of Object.values(at)) a.setUsage(THREE.DynamicDrawUsage); geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e6);
  for (let i = 0; i < n; i++) for (let k = 0; k < 4; k++) { K[i * 4 + k] = k; if (i < n - 1 && k < 3) { const a = i * 4 + k; I.push(a, a + 4, a + 5, a, a + 5, a + 1); } } geo.setIndex(I);
  const uniforms = { uLine: { value: new THREE.Color() }, uStreak: { value: 0 }, uRing: { value: new THREE.Vector4(0, 0, 0, 9) }, uAll: { value: 1 }, uNear: { value: 1 } /* what is left of its image beside the lens: field/thin.js */, uFull: { value: 1 } /* 1 = his whole colour, 0 = most of it is the colour of the haze: field/thin.js */, uMine: { value: 0 }, uHead: { value: new THREE.Vector3() }, uHub: { value: new THREE.Vector4(0, -1e4, 0, 0) }, uClear: { value: 7 } /* metres from the lens to your machine: in front of it and across it there is no glass */,
    uCuts: { value: 0 } /* 1 = the race of solid light: it cuts as far as it stands high */, uBold: { value: 0 } /* he is about to come across your bows */, uGone: { value: 0 } /* so many metres behind him it is out already: he is in pieces */, uFog: U.uFog, uFogD: U.uFogD };
  // image: the same pane once more, upside down in the road. Its points are laid on the road where the lens sees them, so whatever stands on the road stands before it, and it needs no mirror
  // veil: the part of it near the lens. The whole part goes into the depth of the picture; what is half gone may not, or black road is seen in its place. So it is drawn by itself, after all that is whole, and only as light
  // Only the side that faces the lens is drawn: through the glass one would see the other side of the same wall, and it would count twice
  const paint = (image, veil = false) => new THREE.ShaderMaterial({ uniforms, defines: image ? { IMAGE: 1 } : veil ? { VEIL: 1 } : {}, transparent: true, depthWrite: !image && !veil, side: image ? THREE.FrontSide : THREE.BackSide, blending: THREE.NormalBlending, premultipliedAlpha: true, polygonOffset: image, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
    vertexShader: `attribute vec3 aUp, aSide, aRoad; attribute vec4 aTail; attribute float aAcross; uniform float uCuts; varying vec4 vA; varying vec2 vY; varying float vK, vN; varying vec3 vWp;
      void main(){ float px = distance(position, cameraPosition) / (projectionMatrix[1][1] * 450.), tall = length(aUp), h = max(tall, 1.5 * px), top = step(.5, aAcross) * step(aAcross, 2.5); // px: how large one point of the picture is there. No line is ever thinner than the picture can show, only fainter
        float thick = max(min(mix(${WALL.top[0]}, ${WALL.top[1]}, uCuts), 3.5 * px), .9 * px); vec3 up = aUp / max(tall, 1e-4) * h * top; vWp = position + up + aSide * ((aAcross < 1.5 ? -1. : 1.) * thick); vA = aTail; vK = aAcross; vY = vec2(h * top, h); vec3 P = vWp; float on = 1.;
        #ifdef IMAGE
        { vec3 r = vWp - 2. * dot(up, aRoad) * aRoad - cameraPosition; on = clamp((dot(position - cameraPosition, aRoad) - .02) / min(dot(r, aRoad), -.02), .001, 1.); P = cameraPosition + r * on; } // aRoad: which way the road looks there, it may lean
        #endif
        vec4 q = viewMatrix * vec4(P, 1.); vN = length(q.xyz); gl_Position = projectionMatrix * q; gl_Position /= on; // the image: the same spot in the picture, but its shades run as deep as it seems, as they do in the pane above
      }`,
    fragmentShader: `uniform float uAll, uNear, uFull, uMine, uCuts, uBold, uGone, uClear, uFogD; uniform vec3 uLine, uFog, uHead; uniform vec4 uRing, uHub; varying vec4 vA; varying vec2 vY; varying float vK, vN; varying vec3 vWp;
      float bell(float a){ return exp(-a * a); } float line(float d, float w, float p){ float r = max(w, p * .75), a = d / r; return exp(-a * a * mix(1., a * a, step(p * 1.5, w))) * sqrt(w / r); } // line: w = half its width in metres, p = how large a point of the picture is there
      void main(){ if (distance(vWp, uHub.xyz) < uHub.w) discard; // it begins in the rubber of the tyre, wherever that leans
        // vA: how far along its whole length 0..1, how strong it was laid, is there road under it, metres behind the machine · y: metres over the road, down: metres below its top
        float y = vY.x, down = vY.y - vY.x, p = fwidth(vY.x), away = distance(vWp, cameraPosition), v = clamp(y / max(vY.y, .01), 0., 1.), q = clamp(vA.x, 0., 1.), cap = step(1., vK) * step(vK, 2.);
        vec3 n = cross(dFdx(vWp), dFdy(vWp)); float flat_ = abs(dot(n, normalize(cameraPosition - vWp))) / max(length(n), 1e-9), most = max(uLine.r, max(uLine.g, uLine.b)), cut = uCuts * (1. - smoothstep(${CUTS.full.toFixed(1)}, ${CUTS.gone.toFixed(1)}, vA.w));
        float left = vA.y * uAll * (1. - smoothstep(.45, 1., q)) * smoothstep(.7, 2.2, away), glass = (1. - cap) * (1. - max(smoothstep(${FAR.glass[0].toFixed(1)}, ${FAR.glass[1].toFixed(1)}, vA.w), uCuts * smoothstep(${CUTS.full.toFixed(1)}, ${CUTS.gone.toFixed(1)}, vA.w)));
        glass *= mix(smoothstep(uClear + ${WALL.melt[0].toFixed(1)}, uClear + ${WALL.melt[1].toFixed(1)}, away), smoothstep(.02, .28, flat_), uMine); float shade = .55 + 1.25 * (v - .4) * (v - .4) / .36; // the darkest at four tenths of its height
        float fire = 0.; if (uGone > 0.) { float g = vA.w - uGone; left *= smoothstep(0., 1.5, g); fire = exp(-max(0., g) / 2.5); }
        float r = (distance(vWp, uRing.xyz) - uRing.w * ${WALL.ring.toFixed(1)}) / ${(WALL.wave / 2).toFixed(2)}, lit = 1. + 1.2 * bell(r) * max(0., 1. - uRing.w / ${WALL.gone.toFixed(1)}), bold = 1. + 1.1 * uBold * exp(-vA.w / 9.);
        float wt = mix(${WALL.top[0]}, ${WALL.top[1]}, cut), wf = min(mix(mix(${WALL.foot[0]}, ${WALL.foot[2]}, uMine), ${WALL.foot[1]}, cut), 5. * p) * mix(1., .3, q); vec3 white = vec3(most);
        #ifdef IMAGE
        // in the wet road: no sharp copy, a long soft one, broken by the plates of the floor and a little unquiet
        float wave = .82 + .18 * sin(vWp.x * 2.3 + vWp.z * 1.7 + y * 9.), far = mix(uNear, 1., smoothstep(${THIN.from.toFixed(1)}, ${THIN.to.toFixed(1)}, vN)); left *= mix(${WALL.image[0]}, ${WALL.image[1]}, uMine) * smoothstep(.3, 4., vA.w) * vA.z * wave * far * mix(smoothstep(3., 10., away), 1., uMine);
        float sheen = exp(-y / .20) * .34 + line(down, .10, p) * .16; vec3 c = uLine * (glass * shade * mix(${WALL.glass[0]}, ${WALL.glass[1]}, uMine) + sheen) * mix(.6, 1., max(uFull, uMine)) + white * line(down, .05, p) * .22 * cut; float over = .25 * glass;
        #else
        #ifdef VEIL
        if (uMine > .5 || away >= uClear + ${WALL.melt[1].toFixed(1)}) discard;
        #else
        if (uMine < .5 && away < uClear + ${WALL.melt[1].toFixed(1)}) discard;
        #endif
        float edge = max(line(down, wt, p), cap), foot = line(y, wf, p) * (1. - cap), full = max(uFull, uMine), face = mix(.75, 1.25, smoothstep(.02, .4, flat_));
        vec3 pane = uLine * mix(mix(${WALL.glass[0]}, ${WALL.glass[1]}, uMine), ${WALL.glass[2]}, cut) * shade * face; pane = mix(mix(pane, uFog * .8, .6), pane, full);
        vec3 c = pane * glass + (uLine * 1.05 + white * mix(.14, .30, uMine)) * edge * mix(.5, 1., full) * mix(.9, .55, uMine) + (uLine * 1.30 + white * .06) * foot * mix(.7, 1., full) * mix(1., .6, uMine);
        c += (white * 1.7 + uLine * .7) * edge * cut + white * 1.3 * foot * cut; // where it cuts: white-hot along the top, a hair of white on the road
        float over = max(glass * mix(mix(${WALL.over[0]}, ${WALL.over[1]}, uMine), ${WALL.over[2]}, cut), clamp(edge + foot, 0., 1.) * .8), k = uFogD * away, fog = 1. - exp(-k * k - k * .35); c = mix(c, uFog * over, fog * .7);
        #endif
        c = c * lit * bold + (uLine + white) * fire * .5; if (left < .004 || max(c.r, max(c.g, c.b)) * left < .0015) discard; gl_FragColor = vec4(c * left, over * left); }` });
  const mesh = new THREE.Mesh(geo, paint(false)), image = new THREE.Mesh(geo, paint(true)), veil = new THREE.Mesh(geo, paint(false, true)), mat = mesh.material; mesh.frustumCulled = image.frustumCulled = veil.frustumCulled = false; veil.renderOrder = 8.9; mesh.add(veil); mesh.renderOrder = 8; image.renderOrder = 7; mesh.visible = false; mesh.add(image);
  const v = new THREE.Vector3(), w = new THREE.Vector3(), row = [], X = uniforms, y4 = [0, 0, 0, 0], tilt = new THREE.Vector3(0, 1, 0); let o = 0, out = 0, lay = 0; for (let i = 0; i < n; i++) row.push({ t: 9, k: 0, on: 1, o: 0, p: new Float32Array(12), u: new Float32Array(3), n: new Float32Array(3) }); // row[0] is where he is now. t: 1 = so old that it is gone, o: metres he had laid when he was there, p: its foot, the left side in 0..2, the right one in 9..11, u: which way the machine stood, n: which way the road looks
  const wipe = () => { for (const q of row) q.t = 9; o = out = lay = 0; }, turned = (a, b, c) => { const x = a.p[0] - b.p[0], z = a.p[2] - b.p[2], X_ = b.p[0] - c.p[0], Z = b.p[2] - c.p[2], l = Math.hypot(x, z) * Math.hypot(X_, Z); return l > 1e-6 ? Math.abs(x * Z - z * X_) / l : 0; };
  /** the older it gets, the fewer places it needs: one that lies as good as on the line between its neighbours is given back */
  const sift = () => { for (let i = 2; i < n - 1 && row[i + 1].t < 1; i++) { const a = row[i - 1], r = row[i], b = row[i + 1], far = o - r.o, gap = a.o - b.o; if (far < 30 || gap > Math.max(3.2, far * 0.05) || a.on !== b.on || a.on !== r.on) continue; const s = (a.o - r.o) / Math.max(1e-6, gap); let e = Math.abs(a.k + (b.k - a.k) * s - r.k) * 0.4; for (let j = 0; j < 3; j++) e = Math.max(e, Math.abs(a.p[j] + (b.p[j] - a.p[j]) * s - r.p[j])); if (e > 0.012 + far * 0.0004) continue; r.t = 9; for (let j = i; j < n - 1; j++) row[j] = row[j + 1]; row[n - 1] = r; } };
  return { mesh, image, veil, row, leads: false /* he is the first of the five: field/thin.js */, tilt /* which way the road looks under him: the wall stands on it at a right angle, and its image lies in it */, uniforms /* ask these, not the mesh: while a shader is still being built it wears a plain stand-in that has none (warm.js) */, ripple(x, y, z) { X.uRing.value.set(x, y, z, 0); }, /** all of it at once, 1 = as it is, 0 = out */ all(k) { X.uAll.value = k; }, /** the race of solid light: does it cut · how bold, 0..1 · metres behind him that are out already */ cuts(on, bold = 0, gone = 0) { X.uCuts.value = +on; X.uBold.value = bold; X.uGone.value = gone; },
    /** M: where the machine stands. null = there is none any more: it goes out from there backwards */
    update(M, ends, col, dt, k = 1, life = 5, on = 1 /* 0 = no road under him, so no image in it */, wide = 0 /* 1 = on the black floor, where they are to cross: FAR */, mine = X.uMine.value > 0.5) {
      const cuts = X.uCuts.value > 0.5; for (const r of row) r.t += dt / (life * FAR.old); X.uLine.value.copy(col); X.uRing.value.w = Math.min(9, X.uRing.value.w + dt); if (X.uMine.value !== +mine) { X.uMine.value = +mine; mat.depthWrite = !mine; if (mine) mesh.renderOrder = 9; }
      if (row[0].t >= 1 && row[1].t >= 1) wipe();
      if (M) { if (out > 0) wipe(); X.uGone.value = 0; const [x, y0, y1] = ends, z = WALL.hub[1], r1 = row[1], e = M.elements; let r = row[0]; X.uHub.value.set(0, 0, 0, WALL.hub[2]); w.set(0, WALL.hub[0], z).applyMatrix4(M); X.uHub.value.x = w.x; X.uHub.value.y = w.y; X.uHub.value.z = w.z;
        v.set(-x, y0, z).applyMatrix4(M); w.set(x, y0, z).applyMatrix4(M); if (r1.t < 1 && Math.hypot(v.x - r1.p[0], v.z - r1.p[2]) > 30) wipe(); // he was put somewhere else
        const moved = r1.t < 1 ? Math.hypot((v.x + w.x - r1.p[0] - r1.p[9]) / 2, (v.y + w.y - r1.p[1] - r1.p[10]) / 2, (v.z + w.z - r1.p[2] - r1.p[11]) / 2) : 9, fill = () => { r.p[0] = v.x; r.p[1] = v.y; r.p[2] = v.z; r.p[9] = w.x; r.p[10] = w.y; r.p[11] = w.z; r.u[0] = e[4]; r.u[1] = e[5]; r.u[2] = e[6]; r.t = 0; r.k = k; r.on = on; r.o = o; r.n[0] = tilt.x; r.n[1] = tilt.y; r.n[2] = tilt.z; lay = y1 - y0; };
        if (row[0].t >= 1) fill(); else { o = (r1.t < 1 ? r1.o + moved : row[0].o); fill(); if (r1.t >= 1 || moved >= WALL.step || (moved > 0.3 && row[2].t < 1 && turned(r, r1, row[2]) > WALL.bend)) { row.unshift(r = row.pop()); fill(); sift(); } } }
      else if (row[0].t < 1) { const l = Math.min(o, FAR.long) + 4; out = X.uGone.value > out ? X.uGone.value : out + (dt / WALL.burn) * l; X.uGone.value = out; if (out > l) wipe(); } // whoever says himself how much is out already (cuts) is asked first
      let c = 0, seen = false; const long = FAR.long, grow = WALL.grow[+mine], low = WALL.low / Math.max(0.1, lay);
      for (const r of row) { if (r.t >= 1) break; const back = o - r.o; if (!c) X.uHead.value.set((r.p[0] + r.p[9]) / 2, r.p[1], (r.p[2] + r.p[11]) / 2); const d = tail(back, o, r.t, cuts), q = d / long; if (q >= 1 && c && back > 1) { if (c * 4 + 4 <= n * 4) put(r, c++, 1, 0, back, 0); break; }
        const g = Math.min(1, back / grow), h = lay * sinks(d, cuts, wide) * (low + (1 - low) * g * g * (3 - 2 * g)); put(r, c++, q, h, d, r.k); seen ||= r.k > 0.004; }
      mesh.visible = seen && c > 1; geo.setDrawRange(0, Math.max(0, c - 1) * 18); if (mesh.visible) for (const a of Object.values(at)) fresh(a, c * 4); } };
  /** one place of it, into the four corners it is drawn with: foot and top, left and right */
  function put(r, c, q, h, d, k) {
    const s = Math.min(1, (o - r.o) / WALL.stands), e = s * s * (3 - 2 * s); let a = r.u[0] * (1 - e) + r.n[0] * e, b = r.u[1] * (1 - e) + r.n[1] * e, g = r.u[2] * (1 - e) + r.n[2] * e, l = h / (Math.hypot(a, b, g) || 1); a *= l; b *= l; g *= l; let sx = r.p[9] - r.p[0], sy = r.p[10] - r.p[1], sz = r.p[11] - r.p[2]; l = 1 / (Math.hypot(sx, sy, sz) || 1); sx *= l; sy *= l; sz *= l;
    y4[0] = q; y4[1] = k; y4[2] = r.on; y4[3] = d; for (let i = 0; i < 4; i++) { const j = (c * 4 + i) * 3; for (let m = 0; m < 3; m++) F[j + m] = (r.p[m] + r.p[9 + m]) / 2; D[j] = a; D[j + 1] = b; D[j + 2] = g; E[j] = sx; E[j + 1] = sy; E[j + 2] = sz; N[j] = r.n[0]; N[j + 1] = r.n[1]; N[j + 2] = r.n[2]; A.set(y4, (c * 4 + i) * 4); }
  }
}

/** the flames out of the pipes. Each is two pieces in one draw: a short jet laid along the pipe and turned to the lens, and a round one in the mouth of it for whoever looks straight in, as the
 *  chase view does. Blue where it leaves the pipe, orange where it tears off, and never the same length twice. Knots of light one behind the other only on full boost. The wind takes it along: it leaves
 *  the pipe the way the pipe points and ends the way the air goes, so on the back wheel it does not run down into the road.
 *  add(mouth xyz, direction xyz, length, width, how blue: 1 nitrous .. 0 unburnt fuel at a gear change, how strong, a number of its own, wind xyz: where the air goes, and how much it bends) */
const JET = 4;
export function createFlames(n) {
  const geo = new THREE.InstancedBufferGeometry(), P = new Float32Array(n * 8), D = new Float32Array(n * 8), q = [], I = []; for (let i = 0; i <= JET; i++) q.push(i / JET, -1, 0, i / JET, 1, 0); q.push(0, -1, 1, 1, -1, 1, 0, 1, 1, 1, 1, 1); for (let b = 0; b < q.length / 3 - 2; b += 2) if (b !== JET * 2) I.push(b, b + 1, b + 2, b + 2, b + 1, b + 3);
  geo.setAttribute('position', new THREE.Float32BufferAttribute(q, 3)); geo.setIndex(I); const L = [P, D].map((a, i) => { const t = new THREE.InstancedInterleavedBuffer(a, 8, 1).setUsage(THREE.DynamicDrawUsage); geo.setAttribute(i ? 'aD' : 'aP', new THREE.InterleavedBufferAttribute(t, 4, 0)); geo.setAttribute(i ? 'aC' : 'aS', new THREE.InterleavedBufferAttribute(t, 4, 4)); return t; });
  geo.instanceCount = 0; let k = 0;
  const mesh = new THREE.Mesh(geo, new THREE.ShaderMaterial({ uniforms: { uTime: U.uTime, uKept: { value: 0 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    vertexShader: `attribute vec4 aP, aD, aS, aC; varying vec3 vQ; varying vec4 vF; void main(){ // aP: the mouth of the pipe, length. aD: which way it blows, width. aS: how blue, how strong, a number of its own. aC: the wind
      vec3 d = aD.xyz, e = cameraPosition - aP.xyz; float l = length(e); e /= max(l, .01); vec3 w; vQ = position; vF = vec4(aS.xyz, 0.);
      if (position.z < .5) { float u = position.x; vec3 t = normalize(d + aC.xyz * (2. * u)), s = cross(t, e); vF.w = smoothstep(.999, .9, abs(dot(t, e))); s /= max(length(s), .02); w = aP.xyz + (d * u + aC.xyz * (u * u)) * aP.w - d * .01 + s * position.y * aD.w; }
      else { vec3 s = normalize(cross(e, vec3(0., 1., .001))), u = cross(s, e); w = aP.xyz + d * .03 + (s * (position.x * 2. - 1.) + u * position.y) * aD.w * 2.2; vF.w = smoothstep(.2, .9, dot(d, e)); }
      vF.w *= smoothstep(.4, 1.6, l); gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.); }`,
    fragmentShader: `uniform float uTime, uKept; varying vec3 vQ; varying vec4 vF; float sq2(float a){ return a * a; } float h(vec2 p){ return fract(sin(dot(p, vec2(12.9, 78.2))) * 43758.5); } float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h(i), h(i+vec2(1,0)), f.x), mix(h(i+vec2(0,1)), h(i+vec2(1,1)), f.x), f.y); }
      void main(){ vec3 c; float blue = vF.x, seed = vF.z * 17.; if (vF.w <= 0.) discard;
        if (vQ.z < .5) { float t = uTime * 19. + seed, u = vQ.x / (.7 + .3 * vn(vec2(t * 1.3, seed))), n = vn(vec2(u * 3.4 - t, vQ.y * 1.6 + seed)) - .5, n2 = vn(vec2(u * 9. - t * 1.7, vQ.y * 4. - seed)) - .5; if (u >= 1.) discard; // the tip never holds still
          float y = abs(vQ.y + (n * .7 + n2 * .35) * u), r = mix(.5, .74, smoothstep(0., .25, u)) * sqrt(1. - u) * (1. + .6 * n) + .02, q = y / r;
          float body = sq2(max(0., 1. - q * q)), core = sq2(max(0., 1. - sq2(q / .5))) * smoothstep(.62, .05, u), knots = mix(1., .3 + 1.1 * sq2(.5 + .5 * cos(u * 26. - 1.)), smoothstep(.6, 1., blue));
          vec3 root = mix(vec3(.5, .42, .9), vec3(.1, .38, 1.5), blue), tip = vec3(1.35, .42, .06), hue = mix(root, mix(vec3(1.3, .75, .32), vec3(.62, .5, 1.05), blue), smoothstep(.12, .45, u)); hue = mix(hue, tip, smoothstep(.4, .78, u + n * .3));
          c = (hue * body * (1.5 + 1.6 * n2) * (1. - .55 * u) + mix(vec3(1., .78, .5), vec3(.7, .86, 1.), blue) * core * knots * 2.6) * smoothstep(1., .55, u); }
        else { vec2 p = vec2(vQ.x * 2. - 1., vQ.y); float d = length(p), t = uTime * 15. + seed, n = vn(p * 3. + vec2(t, -t * .7)), a = max(0., 1. - d * (.85 + .5 * n)); c = mix(vec3(1., .72, .42), vec3(.7, .86, 1.), blue) * smoothstep(.26, .02, d + n * .12) * 2.2 + mix(vec3(1.2, .4, .06), mix(vec3(1.1, .42, .1), vec3(.12, .4, 1.4), smoothstep(.75, .3, d + n * .2)), blue) * a * a * (1. + 1.6 * n); }
        c *= vF.y * vF.w; if (max(c.r, c.b) < uKept) discard; gl_FragColor = vec4(c, 1.); }` }));
  mesh.frustumCulled = false; mesh.renderOrder = 8; mesh.visible = false;
  return { mesh, begin(kept = false) { k = 0; mesh.material.depthWrite = kept; mesh.material.uniforms.uKept.value = kept ? 0.22 : -1; }, // kept: for a photograph. It says how near it is, or the lens would blur it with whatever stands far behind
    add(x, y, z, dx, dy, dz, len, wide, blue, a, seed, wx = 0, wy = 0, wz = 0) { if (k >= n) return; const i = k++ * 8; P[i] = x; P[i + 1] = y; P[i + 2] = z; P[i + 3] = len; P[i + 4] = blue; P[i + 5] = a; P[i + 6] = seed; D[i] = dx; D[i + 1] = dy; D[i + 2] = dz; D[i + 3] = wide; D[i + 4] = wx; D[i + 5] = wy; D[i + 6] = wz; },
    end() { mesh.visible = k > 0; geo.instanceCount = k; if (k) for (const t of L) { t.clearUpdateRanges(); t.addUpdateRange(0, k * 8); t.needsUpdate = true; } } };
}

/** sparks: each a streak with some width to it, white hot in front and red behind, all of them one draw */
export function createSparks(n) {
  const geo = new THREE.InstancedBufferGeometry(), q = new THREE.PlaneGeometry(1, 1).translate(0.5, 0, 0), P = new Float32Array(n * 4), T = new Float32Array(n * 3);
  geo.index = q.index; geo.setAttribute('position', q.attributes.position); const pa = new THREE.InstancedBufferAttribute(P, 4).setUsage(THREE.DynamicDrawUsage), ta = new THREE.InstancedBufferAttribute(T, 3).setUsage(THREE.DynamicDrawUsage); geo.setAttribute('aP', pa); geo.setAttribute('aT', ta); geo.instanceCount = 0;
  const mesh = new THREE.Mesh(geo, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false,
    vertexShader: `attribute vec4 aP; attribute vec3 aT; varying vec2 vUv; varying float vH; void main(){ vUv = vec2(position.x, position.y * 2.); vH = aP.w; mat4 M = projectionMatrix * viewMatrix; vec4 a = M * vec4(aT, 1.), b = M * vec4(aP.xyz, 1.); if (a.w < .15 || b.w < .15) { gl_Position = vec4(2., 2., 2., 1.); return; }
      float asp = projectionMatrix[1][1] / projectionMatrix[0][0]; vec2 d = (b.xy / b.w - a.xy / a.w) * vec2(asp, 1.); float l = length(d); d = l > 1e-5 ? d / l : vec2(1., 0.); vec4 c = mix(a, b, position.x); float w = clamp(.0034 * projectionMatrix[1][1] / c.w, .0015, .0036) * (.4 + .6 * position.x); vH *= smoothstep(.9, 3.2, c.w); /* a hair of light, never a rod, and none of them in your eye */
      c.xy += (vec2(-d.y, d.x) * position.y * w * 2. + d * (position.x - .5) * w) / vec2(asp, 1.) * c.w; gl_Position = c; }`,
    fragmentShader: 'varying vec2 vUv; varying float vH; void main(){ float c = 1. - vUv.y * vUv.y, u = vUv.x; vec3 k = mix(vec3(1., .16, .02), mix(vec3(1., .5, .12), vec3(1., .86, .6), smoothstep(.55, 1., u * vH)), smoothstep(0., .6, u * vH)); gl_FragColor = vec4(k * (max(0., c) * clamp(u, 0., 1.) * vH * 9.), 1.); }' }));
  mesh.frustumCulled = false; mesh.renderOrder = 9;
  const p = Array.from({ length: n }, () => ({ t: 1, life: 1, l: 1, h: 1, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, f: 0, fx: 0, fz: 0, gx: 0, gz: 0 })); let k = 0;
  return {
    mesh,
    carry(f) { p.forEach(f); },
    emit(x, y, z, vx, vy, vz, life, floor) { const o = p[k = (k + 1) % n]; o.t = 0; o.life = life; o.l = 0.35 + 0.65 * Math.random(); o.h = 0.35 + 0.65 * Math.random(); o.x = x; o.y = y; o.z = z; o.vx = vx; o.vy = vy; o.vz = vz; drop(o); if (floor != null) { o.f = floor; o.gx = o.gz = 0; } },
    update(dt) {
      let m = 0;
      for (let i = 0; i < n; i++) { const o = p[i]; if (o.t >= o.life) continue; o.t += dt; if (o.t >= o.life) continue; const a = Math.exp(-dt * 0.9); o.vx *= a; o.vz *= a; o.vy -= 14 * dt; o.x += o.vx * dt; o.y += o.vy * dt; o.z += o.vz * dt; const G = floorOf(o); if (o.y < G) { o.y = G; o.vy *= -0.4; o.vx *= 0.85; o.vz *= 0.85; }
        const b = Math.min(0.05 * o.l, o.t + 0.006), j = m * 4, q = m * 3; P[j] = o.x; P[j + 1] = o.y; P[j + 2] = o.z; P[j + 3] = (1 - o.t / o.life) * o.h; T[q] = o.x - o.vx * b; T[q + 1] = o.y - o.vy * b; T[q + 2] = o.z - o.vz * b; m++; }
      mesh.visible = m > 0; geo.instanceCount = m; if (m) { fresh(pa, m); fresh(ta, m); }
    },
  };
}

/** rubber on the road: a ring of quads, oldest overwritten */
export function createSkids(n) {
  const geo = new THREE.BufferGeometry(), P = new Float32Array(n * 12), A = new Float32Array(n * 4), I = [];
  for (let i = 0; i < n; i++) I.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4 + 2, i * 4 + 1, i * 4 + 3);
  geo.setAttribute('position', new THREE.BufferAttribute(P, 3).setUsage(THREE.DynamicDrawUsage)); geo.setAttribute('aA', new THREE.BufferAttribute(A, 1).setUsage(THREE.DynamicDrawUsage)); geo.setIndex(I);
  const mesh = new THREE.Mesh(geo, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, vertexShader: 'attribute float aA; varying float vA; void main(){ vA = aA; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }', fragmentShader: 'varying float vA; void main(){ gl_FragColor = vec4(.003, .003, .004, vA); }' }));
  mesh.frustumCulled = false; mesh.renderOrder = 2; let k = 0; const last = [null, null];
  return {
    mesh,
    lay(w, x, y, z, px, pz, a) { // wheel, position, half-width direction, darkness
      const L = last[w];
      if (a <= 0.02) { last[w] = null; return; }
      if (L && Math.hypot(L[0] - x, L[2] - z) < 0.35) return;
      if (L && Math.hypot(L[0] - x, L[2] - z) < 6) { const j = k * 12; P.set([L[0] - L[3], L[1], L[2] - L[4], L[0] + L[3], L[1], L[2] + L[4], x - px, y, z - pz, x + px, y, z + pz], j); A[k * 4] = A[k * 4 + 1] = L[5]; A[k * 4 + 2] = A[k * 4 + 3] = a; const { position: a1, aA: a2 } = geo.attributes; a1.addUpdateRange(j, 12); a2.addUpdateRange(k * 4, 4); a1.needsUpdate = a2.needsUpdate = true; k = (k + 1) % n; }
      last[w] = [x, y, z, px, pz, a];
    },
    clear() { A.fill(0); for (const w in last) last[w] = null; fresh(geo.attributes.aA, n * 4); },
  };
}
