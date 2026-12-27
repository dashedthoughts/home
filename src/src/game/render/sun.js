// THE SUN: one warm light, low over the horizon, and the shadows it throws. SUN is part of COMMON (lib.js), so every shader has it, also the vertex shaders of the
// rain: whatever may only stand in a fragment shader (gl_FragCoord, dFdx) goes behind #ifndef VERTEX.
//   float seen = sunSeen(wp, n);          1 = the sun reaches this point, 0 = something stands in between. n: which way the surface looks, without its bumps
//   light += sunFall(wp, n, seen);        the sun's own light on a surface: comes on top of the light that is there, and is multiplied by the colour of the surface with it
//   float s = sunSeenFast(wp);            one look, hard edged, no surface: for a ray through the air. 1 where no map reaches
// Both of the first are called on lines of their own in the road, the walls, the ground, the mountain, the cars and the things in the street. What sunOn() and the streaks
// draw is multiplied by seen there. uFxSun: 0..1, the rung 'shadow' of the ladder. 0 = no shadow map is drawn and none is read, and the picture is lit as it was before there were any.
// uPass: 0 the picture itself, 1 the wet road's mirror, 2 the driving mirrors, 3 the shadow map: in 1 and 2 the cheapest look there is.
//
// HOW IT WORKS. The place is drawn from the sun, without perspective, into one picture of depths (tSun) that holds two squares side by side: left what is near the lens, fine,
// right what is far, coarse. What stands still is drawn only when the lens has moved on (STILL), one square a picture at most, and always on the same raster in the world, so
// an edge never crawls. Cars get a small one of their own (tSunCar), drawn every time. An edge is sharp where the thing stands and soft where its shadow ends: tSunNear
// keeps for every 4 x 4 points the one nearest to the sun, a few looks at that say how far away the thing is, and so how wide the eight looks at the real map are spread.
import * as THREE from 'three';
import { FullScreenQuad } from 'three/examples/jsm/postprocessing/Pass.js';
import { stretches } from './bundle.js';

// W: metres across. H: metres up and down in the sun's own view, where the ground is foreshortened to a quarter. UP: how far the middle lies above the ground. AHEAD: metres in
// front of the lens. STILL: how far that point may wander before it is drawn again. The two squares, and the one for the cars
const NEAR = { W: 144, H: 76, UP: 15, AHEAD: 46, STILL: 13 }, FAR = { W: 640, H: 230, UP: 34, AHEAD: 215, STILL: 52 }, CARS = { W: 92, H: 27, UP: 2.6, AHEAD: 31 };
/** which way the sun stands over a map, a heading in the world (0 north, clockwise). Chosen by hand, so that the first seconds of a drive, the bridges and the straights
 *  have it: nearly along a street between high walls, or none of it would reach the ground, and across where the land is open. Measured, not guessed: for a dozen headings
 *  the share of the road that lies in the light was counted, stretch by stretch (lit() below). A second time of day may have a side of its own, a morning is no evening */
export const STANDS = { tokyo: { outrun: 1.7, dusk: 4.8, dawn: 1.7 }, kite: { outrun: 1.6, dusk: 4.69, dawn: 1.6 }, suzuka: { outrun: 2.95, dusk: 2.95, dawn: 2.65 }, pass: { outrun: 1.9, dusk: 1.9, dawn: 1.54 } };
export const standOf = (id, time) => (STANDS[id] || STANDS.tokyo)[time] ?? 1.7;
const DEEP = [760, 420]; // metres towards the sun and away from it: a tower throws its shadow four times as far as it is high
const CAR_DEEP = [60, 60];

// a shader that knows a map of depths wants to be given one, also when there is none: this one is a single point. Without it the card would refuse to draw the thing at all
const NONE = new THREE.DepthTexture(1, 1, THREE.UnsignedIntType); NONE.compareFunction = THREE.LessEqualCompare; NONE.minFilter = NONE.magFilter = THREE.LinearFilter;
const lend = (renderer) => { NONE.isRenderTargetTexture = false; NONE.needsUpdate = true; renderer.initTexture(NONE); NONE.isRenderTargetTexture = true; }; // true: dock.js need not wait for it
/** all of it lies in U (lib.js). tSun: what stands still, tSunCar: what moves, tSunNear: the thrower nearest to the sun. uSunM, uSunF, uSunCarM: from the world into the near square, the
 *  far one and the cars' (0..1 each way, z = depth). uSunBox: metres in one point of the near square, across and up, and of the far one. uSunL: the colour of the light that falls */
export const SUN_U = {
  uFxSun: { value: 0 }, uPass: { value: 0 }, uSunL: { value: new THREE.Color(0, 0, 0) },
  tSun: { value: NONE }, tSunNear: { value: null }, uSunM: { value: new THREE.Matrix4() }, uSunF: { value: new THREE.Matrix4() }, uSunBox: { value: new THREE.Vector4(1, 1, 1, 1) },
  tSunCar: { value: NONE }, uSunCarM: { value: new THREE.Matrix4() },
};

// Windows only: everybody else keeps the way that has been seen to work on a phone
const WINDOWS = typeof navigator !== 'undefined' && /Windows/.test(navigator.userAgent || ''), LOOK = WINDOWS ? 'textureGrad' : 'textureLod', NONE_OF = WINDOWS ? 'vec2(0.), vec2(0.)' : '0.';
export const SUN = /* glsl */ `
uniform float uFxSun, uPass; uniform vec3 uSunL;
#if defined(LEAN) || defined(EARLY) || defined(VERTEX)
float sunSeenFast(vec3 wp){ return 1.; }
float sunSeen(vec3 wp, vec3 n){ return 1.; }
#else
uniform highp sampler2DShadow tSun, tSunCar; uniform highp sampler2D tSunNear; uniform highp mat4 uSunM, uSunF, uSunCarM; uniform vec4 uSunBox;
// WINDOWS writes every loop out in full. It refuses one that is left by a break on a number known only while it runs, and then says nothing: the thing is simply not drawn. So the bound
// stands in the condition. And there a look at these two maps is asked with slopes of nought, not with a level (LOOK): the same point of the picture, but a level costs it several times as long to build
float sunIn(vec2 q, float m){ q = abs(q - .5); return max(q.x, q.y) < .5 - m ? 1. : 0.; }
float sunSeenFast(vec3 wp){
  vec3 q = (uSunM * vec4(wp, 1.)).xyz; float x = 0., s = 1.; if (sunIn(q.xy, .004) < .5) { q = (uSunF * vec4(wp, 1.)).xyz; x = .5; }
  if (uFxSun > 0. && sunIn(q.xy, .004) > .5) s = ${LOOK}(tSun, vec3(q.x * .5 + x, q.y, q.z), ${NONE_OF}); // one way out: it is asked in the middle of a loop (air.js), and Windows takes long over a loop that can be left
  return s;
}
// n1: the surface as the sun sees it (across, up, towards it). Every look beside the point is held against the surface itself, tilted as it is, so a road that lies almost along the light needs no thick margin
// c: the same point in the far square. Where an edge is wide, the outer looks are taken there: one of them covers half a metre of ground and not a hand's breadth, or the light through a tree lies on the paint as grains of sand
float sunMap(vec3 q, float x, vec2 t, vec3 n1, float turn, vec3 c){
  vec2 size = t * 2048., k = -n1.xy / max(n1.z, .1); k *= min(1., 9. / max(length(k), .001)); const float D = 1. / ${(DEEP[0] + DEEP[1]).toFixed(1)};
  float edge = (dot(abs(k), t) * 1.15 + .03) * D, far = 0., many = 0.;
  vec2 lo = vec2(x + .002, .002), hi = vec2(x + .498, .998); float wide = x > 0. ? 2.2 : 1.1;
  for (int i = 0; i < 5; i++) { // who stands in the way, and how far off?
    vec2 o = i == 0 ? vec2(0.) : (i == 1 ? vec2(1., 0.) : i == 2 ? vec2(0., .8) : i == 3 ? vec2(-.6, 0.) : vec2(0., -.4)) * wide;
    float z = textureLod(tSunNear, clamp(vec2((q.x + o.x / size.x) * .5 + x, q.y + o.y / size.y), lo, hi), 0.).r, gap = q.z - dot(o, k) * D - z - edge * 5.;
    if (gap > 0.) { far += gap; many += 1.; } }
  float R = clamp(far / max(many, 1.) / D * .011, max(t.x, t.y) * .75, wide), s = 0., N = many > 0. ? 8. : 3.; // metres. Nothing far off in the way: only what touches the ground here can throw a shadow, its edge is hard, and three looks are plenty
  turn *= 1. - smoothstep(.12, .4, R); // only a narrow edge is worn away with grain. A wide one lies the same way at every point: the looks are soft enough by themselves to run into each other
  float sharp = x > 0. || max(abs(c.x - .5), abs(c.y - .5)) > .49 ? 9. : 8. - 8. * smoothstep(.12, .4, R), edge2 = (dot(abs(k), uSunBox.zw) * 1.15 + .03) * D; vec2 size2 = uSunBox.zw * 2048.;
  for (int i = 0; float(i) < N; i++) { float fi = float(i), r = sqrt((fi + .5) / N) * R, a = fi * 2.39996 + turn; vec2 o = vec2(cos(a), sin(a)) * r; bool wide2 = fi >= sharp;
    vec3 at = wide2 ? vec3(clamp(vec2((c.x + o.x / size2.x) * .5 + .5, c.y + o.y / size2.y), vec2(.502, .002), vec2(.998)), c.z - dot(o, k) * D - edge2) : vec3(clamp(vec2((q.x + o.x / size.x) * .5 + x, q.y + o.y / size.y), lo, hi), q.z - dot(o, k) * D - edge);
    s += ${LOOK}(tSun, at, ${NONE_OF}); }
  return s / N;
}
float sunSeen(vec3 wp, vec3 n){
  if (uFxSun <= 0.) return 1.;
  if (dot(uSunL, vec3(1.)) + dot(uSunC, vec3(1.)) < .003) return 1.;
  float nd = dot(n, uSunD);
  if (uPass > .5 || nd < .015) return mix(1., sunSeenFast(wp + (uPass > .5 ? n * .15 + uSunD * .6 : n * .2 + uSunD * .7)) * (uPass > .5 ? 1. : 1. - smoothstep(.015, -.25, nd) * .8), uFxSun); // it looks away: no light falls on it, and only a little creeps round the edge
  vec3 Rt = normalize(vec3(uSunD.z, 0., -uSunD.x)), Up = cross(uSunD, Rt), n1 = vec3(dot(n, Rt), dot(n, Up), nd); float s = 1.;
  float turn = (fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))) - .5) * .5; // every look stays in its own field and only fills the gap to the next: turned all the way round, an edge falls apart into dots
  vec3 a = (uSunM * vec4(wp, 1.)).xyz, b = (uSunF * vec4(wp, 1.)).xyz; vec2 e = abs(a.xy - .5); float in1 = smoothstep(.492, .44, max(e.x, e.y));
  // near field or far field, never both: the function stands in every shader once, and that is half the time a Windows machine needs to build them. Over the few metres where one takes over from the other, every point throws a die
  bool by = in1 > turn * 2. + .5 || in1 >= 1.; e = abs(b.xy - .5); float in2 = by ? 1. : smoothstep(.496, .4, max(e.x, e.y));
  if (in2 > 0.) s = mix(1., sunMap(by ? a : b, by ? 0. : .5, by ? uSunBox.xy : uSunBox.zw, n1, turn, b), in2);
  vec3 c = (uSunCarM * vec4(wp, 1.)).xyz; e = abs(c.xy - .5);
  if (s > .01 && max(e.x, e.y) < .49) { // the cars: a shadow no longer than theirs has nearly the same edge all along
    vec2 k = -n1.xy / max(nd, .1), size = vec2(${CARS.W.toFixed(1)}, ${CARS.H.toFixed(1)}); k *= min(1., 8. / max(length(k), .001)); float g = 0.; const float D = 1. / ${(CAR_DEEP[0] + CAR_DEEP[1]).toFixed(1)};
    for (int i = 0; i < 6; i++) { float fi = float(i), r = sqrt((fi + .5) / 6.) * .055, w = fi * 2.39996 + turn; vec2 o = vec2(cos(w), sin(w)) * r; g += ${LOOK}(tSunCar, vec3(c.xy + o / size, c.z - (dot(o, k) + dot(abs(k), vec2(.045, .027)) + .05) * D), ${NONE_OF}); }
    s = min(s, mix(1., g / 6., smoothstep(.49, .44, max(e.x, e.y)))); }
  return mix(1., s, uFxSun);
}
#endif
// a road lies almost along a light that stands so low and would get next to nothing of it, while a wall that faces it burns: an eye that is used to the evening sees them closer together
vec3 sunFall(vec3 wp, vec3 n, float seen){ float d = max(0., dot(n, uSunD)); return uSunL * (d / (d + .3) * 1.3 * seen * uFxSun); }
`;

const PLAIN = 'void main(){ vec4 p = vec4(position, 1.);\n#ifdef USE_INSTANCING\np = instanceMatrix * p;\n#endif\ngl_Position = projectionMatrix * viewMatrix * modelMatrix * p; }';
const make = (vertexShader, fragmentShader = 'void main(){ gl_FragColor = vec4(1.); }') => new THREE.ShaderMaterial({ side: THREE.DoubleSide, colorWrite: false, vertexShader, fragmentShader });

/** made by world.js, once. h = { renderer, scene, camera, U, place: () => the map in use, me: () => your car } */
export function createSun(h) {
  const { renderer, camera, U } = h, SIZE = 2048, stage = new THREE.Scene(), stageCar = new THREE.Scene(); stage.matrixWorldAutoUpdate = stageCar.matrixWorldAutoUpdate = false;
  lend(renderer);
  // what the throwers wear. Leaves and needles are cut to their outline, or a tree throws the shadow of a playing card
  const plain = make(PLAIN);
  const plant = make(/* glsl */ `attribute vec3 aU; attribute vec4 iT, iS; varying vec3 vU; void main(){ vU = aU; float c = cos(iS.w), s = sin(iS.w); vec3 p = vec3(position.x * iS.y, position.y, position.z * iS.y) * iT.w; p.xz = mat2(c, s, -s, c) * p.xz; gl_Position = aU.z > 2.5 ? vec4(2., 2., 2., 1.) : projectionMatrix * viewMatrix * vec4(iT.xyz + p, 1.); }`,
    /* glsl */ `varying vec3 vU; void main(){ float part = floor(vU.z + .5); if (part > .5 && part < 1.5) { float t = fract(vU.y * 7.5), w = .5 * (1.03 - vU.y) * (.62 + .42 * (1. - t)); if (abs(vU.x) > w) discard; } else if (part > 1.5) { vec2 q = vU.xy - vec2(0., .5); if (length(q) + .06 * sin(q.x * 40.) * sin(q.y * 33.) > .42) discard; } gl_FragColor = vec4(1.); }`);
  const card = make(/* glsl */ `attribute vec2 aU; attribute vec4 aV; varying vec2 vU; varying float vP; void main(){ vU = aU; vP = aV.y; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }`,
    /* glsl */ `varying vec2 vU; varying float vP; void main(){ float x = abs(vU.x - .5) * 2.; bool on = x < .06 || (vP > .5 ? x < (1. - vU.y) * 1.05 && vU.y > .12 : length(vec2(x, (vU.y - .62) * 2.6)) + .07 * sin(vU.x * 41.) * sin(vU.y * 37.) < .93); if (!on) discard; gl_FragColor = vec4(1.); }`);
  const beam = make(/* glsl */ `attribute vec4 iA, iB; void main(){ float sc = length(modelMatrix[0].xyz); vec3 a = (modelMatrix * vec4(iA.xyz, 1.)).xyz, b = (modelMatrix * vec4(iB.xyz, 1.)).xyz, ax = normalize(b - a), c = mix(a, b, position.y), rf = abs(ax.y) < .5 ? vec3(0., 1., 0.) : normalize(modelMatrix[0].xyz), sd = normalize(cross(ax, rf)), up = cross(sd, ax);
    vec3 p = c + sd * position.x * max(iA.w * sc, .05) + up * position.z * max(iB.w * sc, .05); gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.); }`);
  const least = new FullScreenQuad(new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { t: { value: null }, at: { value: new THREE.Vector2() } }, vertexShader: 'void main(){ gl_Position = vec4(position.xy, 0., 1.); }',
    fragmentShader: /* glsl */ `precision highp sampler2D; uniform sampler2D t; void main(){ ivec2 p = ivec2(gl_FragCoord.xy) * 4; float z = 1.; for (int y = 0; y < 4; y++) for (int x = 0; x < 4; x++) z = min(z, texelFetch(t, p + ivec2(x, y), 0).r); gl_FragColor = vec4(z, 0., 0., 1.); }` }));

  let still = null, small = null, cars = null; // the pictures. They are made when they are first needed, and given back by rest()
  const depthOf = (w, k) => { const d = new THREE.DepthTexture(w, k, THREE.UnsignedIntType); d.format = THREE.DepthFormat; d.compareFunction = THREE.LessEqualCompare; d.minFilter = d.magFilter = THREE.LinearFilter; return d; };
  const target = (w, k) => new THREE.WebGLRenderTarget(w, k, { format: THREE.RedFormat, type: THREE.UnsignedByteType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthTexture: depthOf(w, k) });
  function open() {
    if (still) return; still = target(SIZE * 2, SIZE); cars = target(SIZE, SIZE >> 1);
    const sharp = renderer.extensions.has('EXT_color_buffer_float'); small = new THREE.WebGLRenderTarget(SIZE >> 1, SIZE >> 2, { format: THREE.RedFormat, type: sharp ? THREE.FloatType : THREE.HalfFloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthBuffer: false });
    for (const t of [still, cars, small]) { renderer.initRenderTarget(t); if (t.depthTexture) t.depthTexture.isRenderTargetTexture = true; } // so that dock.js waits for none of them. Only now: three.js makes no room for one that says so before
    U.tSun.value = still.depthTexture; U.tSunCar.value = cars.depthTexture; U.tSunNear.value = small.texture; lit.set(0, 0, 0);
  }
  function shut() { U.tSun.value = U.tSunCar.value = NONE; U.tSunNear.value = null; for (const t of [still, small, cars]) if (t) { t.depthTexture?.dispose(); t.dispose(); } still = small = cars = null; }

  // ---- the throwers of the place: every solid thing in it once more, in plain clothes, sharing its points and its place in the world
  const lit = new THREE.Vector3(); let things = [], groups = [], known = null, count = -1;
  const share = (g, also = []) => { const G = new THREE.BufferGeometry(); for (const k of ['position', ...also]) G.setAttribute(k, g.attributes[k]); G.setIndex(g.index); return G; };
  function forget() { for (const t of things) if (t.box) t.box.dispose(); else if (t.own) { t.mesh.geometry.attributes = {}; t.mesh.geometry.index = null; t.mesh.geometry.dispose(); } /* the points belong to somebody else: only let go of the way they were laid out */ things = []; groups = []; stage.clear(); }
  const read = new WeakMap(); // what a look at the text of a shader has told: the texts are long, and hundreds of things wear the same
  function wears(o) {
    const m = Array.isArray(o.material) ? o.material[0] : o.material, a = o.geometry.attributes; let f = read.get(m); if (!f) read.set(m, f = { sky: /xyww|\.99995/.test(m.vertexShader || ''), holes: (m.fragmentShader || '').includes('discard') }); if (!a.position || !o.isMesh || m.isMeshBasicMaterial || m.depthWrite === false || m.blending === THREE.AdditiveBlending) return null;
    if (a.iT && a.iS && a.aU) return plant; if (a.iA && a.iB && a.iC && a.iK) return beam; if (o.geometry.isInstancedBufferGeometry) return null; if (a.aU && a.aV) return card;
    if (a.position.itemSize !== 3 || f.sky) return null; if (f.holes && a.aC && Object.keys(a).length === 2) return null; // a wire fence is no wall
    if (o.isInstancedMesh && o.instanceMatrix.usage === THREE.DynamicDrawUsage) return null; // set down anew for every lens (blocks.js): the far form of the same house stands still
    return plain;
  }
  const BOX = new THREE.BoxGeometry(1, 1, 1);
  function gather(P) {
    forget(); known = P; const towns = new Set(), out = new Set(P.hideInMirror), at = (o) => { const r = P.root; for (let p = o; p && p !== r; p = p.parent) if (p === P.old && P.rest.visible || p === P.rest && !P.rest.visible || (out.has(p) && !p.userData.road)) return false; return true; };
    P.root.traverse((o) => { if (o.userData.kind && at(o)) towns.add(o.userData.kind);
      if (!o.isMesh || o.name === 'shells' || o.userData.kind || o.userData.tile || o.userData.tube !== undefined || !at(o)) return; const w = o.userData.bundle ? wears(o.userData.bundle[0]) : wears(o); if (!w || o.matrixWorld.determinant() < 0) return; // upside down: its own picture in the water
      let mesh; const t = { o, own: false };
      if (o.userData.bundle) { mesh = new THREE.Mesh(share(o.geometry), w); t.own = true; t.tiles = o.userData.bundle; t.L = stretches(mesh, t.tiles.length); mesh.frustumCulled = false; }
      else if (o.isInstancedMesh) { mesh = new THREE.InstancedMesh(o.geometry, w, 0); mesh.instanceMatrix = o.instanceMatrix; mesh.count = o.count; }
      else mesh = new THREE.Mesh(o.geometry, w);
      mesh.matrixAutoUpdate = false; mesh.matrixWorld = o.matrixWorld; if (!mesh.geometry.boundingSphere && w !== plain) mesh.frustumCulled = false; t.mesh = mesh; things.push(t); stage.add(mesh);
    });
    // the houses of a street are set down anew for every lens (blocks.js), near ones in full and far ones plain. For the sun each of them is a box, all in one call, a hand smaller than the house so that its front stands in the light
    const all = [...towns].flatMap((k) => k.at.map((p) => [k, p])); if (all.length) { const im = new THREE.InstancedMesh(BOX, plain, all.length), m = new THREE.Matrix4(), e = m.elements; all.forEach(([k, p], i) => { const wide = Math.hypot(p.m.elements[0], p.m.elements[2]) * k.w - 0.3, deep = k.d - 0.9; m.identity(); e[0] = -p.fz * wide; e[2] = p.fx * wide; e[5] = k.h; e[8] = p.fx * deep; e[10] = p.fz * deep; m.setPosition(p.x, p.y, p.z); im.setMatrixAt(i, m); }); im.matrixAutoUpdate = false; im.frustumCulled = false; things.push({ mesh: im, box: im }); stage.add(im); }
  }
  const F = new THREE.Frustum(), M = new THREE.Matrix4();
  /** has the place itself changed (a town got its second half), and how much of it has come across to the card? The first means a new round of throwers, the second only a new picture, and not one for every piece */
  const parts = (P) => (P.rest.visible ? 1e6 : 0) + P.root.children.length + P.rest.children.length; let across = -1, soon = 0;
  function census(P) { let n = 0; const l = P.statics; for (let i = 0; i < l.length; i++) if (l[i].layers.mask) n++; return n; }

  // ---- the sun's own lens
  const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); cam.matrixAutoUpdate = false; cam.matrixWorldAutoUpdate = false;
  const D = new THREE.Vector3(), R = new THREE.Vector3(), Up = new THREE.Vector3(), c = new THREE.Vector3(), eye = new THREE.Vector3(), HALF = new THREE.Matrix4().set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1);
  const where = [new THREE.Vector3(1e9, 0, 0), new THREE.Vector3(1e9, 0, 0)], want = new THREE.Vector3();
  /** turn it to a point: B the box, px, py how many points it has. On a raster that lies still in the world. Leaves the way from the world into the box (0..1) in out */
  function aim(at, B, px, py, [to, from], out) {
    let r = at.dot(R), u = at.dot(Up) + B.UP; const tr = B.W / px, tu = B.H / py; r = Math.round(r / tr) * tr; u = Math.round(u / tu) * tu; const d = Math.round(at.dot(D));
    c.set(0, 0, 0).addScaledVector(R, r).addScaledVector(Up, u).addScaledVector(D, d + to); cam.matrixWorld.makeBasis(R, Up, D).setPosition(c); cam.matrixWorldInverse.copy(cam.matrixWorld).invert();
    cam.left = -B.W / 2; cam.right = B.W / 2; cam.top = B.H / 2; cam.bottom = -B.H / 2; cam.near = 0; cam.far = to + from; cam.updateProjectionMatrix(); out.multiplyMatrices(HALF, M.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
  }
  function shoot(to, scene, x, w, k) { to.viewport.set(x, 0, w, k); to.scissor.set(x, 0, w, k); to.scissorTest = true; renderer.setRenderTarget(to); renderer.clear(true, true, false); renderer.render(scene, cam); }
  /** the map of depths is made for comparing: for one pass it may be read as numbers */
  function reads(as) { const gl = renderer.getContext(), T = gl.TEXTURE_2D; renderer.state.bindTexture(T, renderer.properties.get(still.depthTexture).__webglTexture); gl.texParameteri(T, gl.TEXTURE_COMPARE_MODE, as ? gl.NONE : gl.COMPARE_REF_TO_TEXTURE); const f = as ? gl.NEAREST : gl.LINEAR; gl.texParameteri(T, gl.TEXTURE_MIN_FILTER, f); gl.texParameteri(T, gl.TEXTURE_MAG_FILTER, f); renderer.state.unbindTexture(); }
  function square(i) {
    const B = i ? FAR : NEAR; where[i].copy(want); aim(want, B, SIZE, SIZE, DEEP, (i ? U.uSunF : U.uSunM).value); F.setFromProjectionMatrix(M.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
    for (const t of things) { const { mesh, o } = t; if (t.box) continue; if (t.L) { t.L.begin(); for (const q of t.tiles) if (q.layers.mask === 2 && q.parent && F.intersectsSphere(q.geometry.boundingSphere)) t.L.put(q.geometry.userData.part.i, q.geometry.userData.part.m); t.L.end(); } else { mesh.visible = !!o.layers.mask && !!o.parent; if (o.isInstancedMesh) mesh.count = o.count; } }
    shoot(still, stage, i * SIZE, SIZE, SIZE); reads(true); small.viewport.set(i * SIZE >> 2, 0, SIZE >> 2, SIZE >> 2); least.material.uniforms.t.value = still.depthTexture; renderer.setRenderTarget(small); least.render(renderer); reads(false);
  }

  // ---- what moves
  const worn = new WeakMap(), moving = [];
  function wheels(o) { if (!o.visible) return; if (o.isMesh && o.layers.mask && o.geometry.attributes.aS && !o.material.transparent && !o.userData.bundle && !o.userData.bare) { let m = worn.get(o); if (!m) { m = o.isInstancedMesh ? new THREE.InstancedMesh(o.geometry, plain, 0) : new THREE.Mesh(o.geometry, plain); m.matrixAutoUpdate = false; m.frustumCulled = !o.isInstancedMesh; worn.set(o, m); } m.geometry = o.geometry; m.matrixWorld = o.matrixWorld; if (o.isInstancedMesh) { m.instanceMatrix = o.instanceMatrix; m.count = o.count; } if (!o.isInstancedMesh || o.count) moving.push(m); } for (const q of o.children) wheels(q); }

  let was = 0, idle = 0;
  return { stands: STANDS,
    /** the materials it draws with, for warm.js: a material, or [material, true] for one that is worn by many copies at once (instanced) */
    materials: () => [plain, [plain, true], plant, card, beam, least.material],
    /** before every picture (engine.js, photo.js), after everything has its place and before the mirrors. on: 0..1, the rung. may: could the rung ever stand here? Draw the still map only when the car has moved on */
    render(on, may = true) {
      if (!renderer.properties.get(NONE).__webglTexture) lend(renderer); // after a lost card the old game is put away when the new one already stands, and takes the point along: without it nothing that knows the sun is drawn
      const night = Math.max(U.uSunL.value.r, U.uSunC.value.r) < 0.002 || U.uSunD.value.y < 0.03; if (on <= 0 || night) { was = 0; U.uFxSun.value = 0; if (!may) { if (still) this.rest(); } else if (!night) { idle = 0; open(); } else if (still && ++idle > 1800) this.rest(); return; } idle = 0; // no sun, no shadow: night costs nothing, and after half a minute of it the maps are given back. By day there is room for them also while the rung is away: it may come back in the middle of a bend
      const P = h.place(), fresh = !still, target0 = renderer.getRenderTarget(), clear0 = renderer.autoClear; open();
      D.copy(U.uSunD.value).normalize(); const turned = D.distanceToSquared(lit) > 1e-8; if (turned) { lit.copy(D); R.set(D.z, 0, -D.x).normalize(); Up.crossVectors(D, R); U.uSunBox.value.set(NEAR.W / SIZE, NEAR.H / SIZE, FAR.W / SIZE, FAR.H / SIZE); }
      const n = parts(P), m = census(P), grown = n !== count || P !== known; if (grown) { count = n; gather(P); } if (m !== across) { across = m; if (!soon) soon = 24; } let both = turned || grown || fresh || !was; was = on; const calm = both && on < 0.3; // it only just fades in: then nobody sees yet what is missing, and the work is spread over three pictures
      if (soon && !--soon) where[0].x = where[1].x = 1e9; if (both) { where[0].x = where[1].x = 1e9; soon = 0; } if (calm) both = false;
      const e = camera.matrixWorld.elements, l = Math.hypot(e[8], e[10]) || 1, fx = -e[8] / l, fz = -e[10] / l, y = h.me()?.root.position.y ?? e[13]; eye.set(e[12], Math.abs(y - e[13]) < 60 ? y : e[13], e[14]); renderer.autoClear = false; U.uPass.value = 3;
      for (let i = calm ? 2 : 0; i < 2; i++) { const B = i ? FAR : NEAR; want.set(eye.x + fx * B.AHEAD, eye.y, eye.z + fz * B.AHEAD); if (where[i].distanceToSquared(want) > B.STILL ** 2) { square(i); if (!both) break; } } // one of them in one picture is enough
      U.uFxSun.value = on; moving.length = 0; wheels(h.scene); stageCar.children = moving; want.set(eye.x + fx * CARS.AHEAD, eye.y, eye.z + fz * CARS.AHEAD); aim(want, CARS, SIZE, SIZE >> 1, CAR_DEEP, U.uSunCarM.value); shoot(cars, stageCar, 0, SIZE, SIZE >> 1);
      renderer.setRenderTarget(target0); renderer.autoClear = clear0; U.uPass.value = 0;
    },
    /** for tests and for choosing where it stands: does the light reach these points [x, y, z]? Read from the maps as they lie. 1, 0, or -1 where neither reaches */
    lit(points) { if (!small) return null; const W = SIZE >> 1, px = new Float32Array(W * (SIZE >> 2)); renderer.readRenderTargetPixels(small, 0, 0, W, SIZE >> 2, px); return points.map(([x, y, z]) => { for (const [m, at] of [[U.uSunM.value, 0], [U.uSunF.value, 1]]) { c.set(x, y, z).applyMatrix4(m); if (Math.min(c.x, c.y, 1 - c.x, 1 - c.y) < 0.004) continue; const i = Math.floor(c.x * W / 2) + at * W / 2, j = Math.floor(c.y * (SIZE >> 2)); return px[j * W + i] < c.z - 0.003 ? 0 : 1; } return -1; }); },
    /** another map, another time of day, another quality: what was drawn no longer holds */
    stale() { where[0].x = where[1].x = 1e9; count = -1; },
    /** nobody needs it for now (LOW, a small card): give the maps back */
    rest() { forget(); known = null; count = -1; shut(); },
    dispose() { this.rest(); for (const m of [plain, plant, card, beam, least.material]) m.dispose(); BOX.dispose(); least.dispose(); },
  };
}
