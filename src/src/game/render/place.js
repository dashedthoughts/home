// A place: everything of one map that does not move by itself. The world (world.js) holds one of them and lends it the cars, the weather and
// the camera. A place can be built at once (the menu) or in slices while you drive towards it (free drive), and is given back a little at a time.
import * as THREE from 'three';
import { main, HOME, sample, paths, DISTRICTS, GROUND, SCENE, LOOKOUT, BLOCKS, mapId, flipped, linksOpen, route, useMap, sketch, openLinks } from '../track/circuit.js';
import { isPhone } from '../config.js';
import { waterMaterial, groundMaterial, structMaterial, facadeMaterial, signMaterial, glowMaterial, stageMaterial, setAir } from './lib.js';
import { structBatch, facadeBatch, signBatch, box, mat as boxMat, named, only } from './batch.js';
import { buildTrack, trackLight, waterGeometry, groundMask } from './track3d.js';
import { atlasSteps, buildCity } from './city.js';
import { askStreets } from './tokyo/index.js';
import { buildLinks } from './links.js';
import { drain } from './grow.js';
import { bundle, tie, lookAll } from './bundle.js';
import { dockOf, matsOf, texturesOf } from './dock.js';
import { patiently, waited } from './shop.js';
import { makesOf } from './rich.js';
import { spared, worn } from './hold.js';

const col = (h) => new THREE.Color(h), RED = col('#ff1420'), WARM = col('#fff0d8');

/** room for one more thread beside the page, the workshop and the card? Then the streets of Tokyo are laid from the first moment. Without it the garage would open later for it, so they wait until it stands */
const MANY = (globalThis.navigator?.hardwareConcurrency || 4) >= 12;

/** run something with another map in use, then put the old one back. This is how the next city is built while you are still in this one */
export function within(id, open, fn) {
  const was = [mapId, flipped, linksOpen, route]; useMap(id); openLinks(open);
  try { return fn(); } finally { openLinks(was[2]); useMap(was[0], was[1], was[3]); }
}

/** what can be seen from the home page's stretch of road: near it all round, further off only ahead of the car */
function homeScope() {
  const at = [], o = {}, known = new Map(); for (let s = HOME.s - 30; s < HOME.to + 30; s += 24) { sample(main, s, o); at.push([o.x, o.z, Math.sin(o.h), -Math.cos(o.h)]); }
  return (x, z) => { const k = Math.floor(x / 24) * 4096 + Math.floor(z / 24); if (!known.has(k)) known.set(k, at.some(([a, b, c, d]) => { const u = x - a, v = z - b, n = Math.hypot(u, v); return n < 280 || (n < 820 && u * c + v * d > n * 0.6); })); return known.get(k); };
}

function* build(P, lite, quality) {
  const { root, statics, hideInMirror } = P, waiting = [];
  let on = root; const add = (o, { mirror = true } = {}) => { on.add(o); if (o.userData.stump) P.posts.push(o); if (!mirror) hideInMirror.push(o); return o; };
  const addStatic = (o) => { if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere(); statics.push(o); return add(o); };
  const addBatch = (b, m) => { waiting.push([b, m]); }; // turned into meshes at the end, a tile at a time
  // lamp colours by district. Cars stand in the same whitened light as the road
  for (const k in DISTRICTS) { const c = P.LAMPC[k] = col(DISTRICTS[k].lamp), m = (c.r + c.g + c.b) / 3; if (k !== 'tunnel' && k !== 'linktube') c.lerp(new THREE.Color(m, m, m), 0.55); }
  P.districts = DISTRICTS; P.paths = paths.slice(); P.lookout = LOOKOUT; P.circuit = !!SCENE?.circuit; yield;

  const atlas = yield* named('signs', atlasSteps(lite, mapId)); P.textures.push(atlas.tex);
  const S = structBatch(), F = facadeBatch(), G = signBatch();
  yield* named('road', buildTrack(S, G, atlas, (m) => { add(m); if (m.userData.cone) { P.cones = m; hideInMirror.push(m); } if (m.userData.road) { hideInMirror.push(m); statics.push(m); } if (m.userData.race) P.race = m; }));
  const roads = root.children.filter((m) => m.userData.road);
  const together = function* (list, to = root) { P.bundles.push(...(yield* bundle(list, (m) => { to.add(m); }))); }, tilesOf = (g) => { const l = []; g.traverse((m) => { if (m.userData.static || m.userData.tiled) l.push(m); }); return l; };
  const city = yield* named('city', buildCity({ S, F, G, atlas, add, addStatic, addBatch, detail: 1, lite, phone: isPhone(), quality, acts: !lite && !P.one })); P.tick = city.tick; P.city = city; if (city.air) P.textures.push(city.air.tex);
  if (city.yard && !city.done) yield* named('bundles', together(roads));
  const signs = () => { if (!city.signs) return; P.signsAt = new Map(); for (const q of city.signs) { const k = Math.floor(q.x / 32) * 8192 + Math.floor(q.z / 32); if (!P.signsAt.has(k)) P.signsAt.set(k, []); P.signsAt.get(k).push(q); } }; if (!city.more) { signs(); yield 'signs'; } // what a passing car can see itself lit by
  if (linksOpen) P.shut = yield* named('links', buildLinks({ S, add, addBatch, ground: city.ground || (() => GROUND.y) }));
  const water = add(new THREE.Mesh(waterGeometry(), waterMaterial(city.glints))); water.frustumCulled = false; hideInMirror.push(water); yield 'water';
  const mask = groundMask(); yield 'mask';
  const ground = add(new THREE.Mesh(new THREE.PlaneGeometry(9000, 9000).rotateX(-Math.PI / 2).translate(600, GROUND.y, 500), groundMaterial(mask, GROUND.box, GROUND.sea))); ground.frustumCulled = false; hideInMirror.push(ground);
  P.stageM = stageMaterial();
  for (const [at, w, l] of [!P.circuit && !city.yard && [LOOKOUT, 44, 40], LOOKOUT.stage?.floor && [LOOKOUT.stage, ...LOOKOUT.stage.floor]].filter(Boolean)) { const floor = add(new THREE.Mesh(new THREE.PlaneGeometry(w, l).rotateX(-Math.PI / 2), P.stageM)); floor.position.set(at.x, at.y, at.z); floor.rotation.set(Math.atan(at.g || 0), -at.h, 0, 'YXZ'); hideInMirror.push(floor); } // on a circuit the car is shown on the grid itself; Daikoku has laid its own yard
  // beacons on the towers
  const beaconM = glowMaterial({ gain: 1.4 }), beacons = () => { const im = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), beaconM, city.lights.length), m = new THREE.Matrix4(), c = [null, RED, WARM, RED, WARM], s = [0, 7, 9, 16, 4]; city.lights.forEach(([x, y, z, k], i) => { m.makeScale(s[k], s[k], s[k]).setPosition(x, y, z); im.setMatrixAt(i, m); im.setColorAt(i, c[k]); }); im.frustumCulled = false; return add(im); }; P.beacons = beacons();
  // crates and stalls in the shortcuts
  const soft = BLOCKS.map((b, i) => ({ ...b, i })).filter((b) => b.soft);
  const stallG = (() => { const b = structBatch(), B = b.at(0, 0); box(B, boxMat(0, 0.45, 0, 1.4, 0.9, 1.9), [0.2, 0.12, 0.06]); box(B, boxMat(0, 1.75, 0, 1.7, 0.1, 2.2, 0, 0, 0.12), [0.45, 0.05, 0.04]); for (const x of [-0.65, 0.65]) for (const z of [-0.9, 0.9]) box(B, boxMat(x, 1.1, z, 0.06, 1.4, 0.06), [0.1, 0.08, 0.06]); box(B, boxMat(0, 1.02, 0, 1.2, 0.22, 1.6), [0.5, 0.25, 0.05]); box(B, boxMat(0, 1.5, 0.9, 0.24, 0.3, 0.24), [1, 0.6, 0.3], 0.4); return b.meshes(null)[0].geometry; })();
  const crateG = (() => { const b = structBatch(), B = b.at(0, 0); for (const [x, y, z, s] of [[-0.35, 0.35, 0.3, 0.68], [0.4, 0.32, 0.25, 0.62], [0, 0.35, -0.42, 0.7], [0.02, 0.98, 0.05, 0.6]]) { box(B, boxMat(x, y, z, s, s, s, x), [0.26, 0.17, 0.09]); box(B, boxMat(x, y, z, s + 0.02, 0.07, s + 0.02, x), [0.12, 0.08, 0.05]); } return b.meshes(null)[0].geometry; })();
  const propM = structMaterial({ side: THREE.DoubleSide }); propM.vertexShader = propM.vertexShader.replace('vWp = position;', 'vec4 wp = modelMatrix * vec4(position, 1.); vWp = wp.xyz;').replace('vec4(position, 1.); }', 'wp; }').replace('vNn = normal;', 'vNn = mat3(modelMatrix) * normal;');
  P.props = soft.map((b) => { const m = new THREE.Mesh(b.kind === 'stall' ? stallG : crateG, propM); add(m); return { m, b }; }); yield 'props';
  waiting.unshift([S, structMaterial({ side: THREE.DoubleSide })], [F, facadeMaterial()], [G, signMaterial(atlas.tex)]);
  if (!city.more) for (const [b, m] of waiting) yield* named('tiles', b.steps(m, addStatic));
  else { // a town in two parts. What the garage looks out on stands now. The streets are laid while somebody chooses a car, and come into view all at once with the drive
    const away = (m) => { P.old.add(m); }; for (const [b, m] of waiting) yield* named('tiles', b.sofar(m, addStatic, away)); if (city.yard) yield* named('bundles', together(tilesOf(root).filter((m) => !m.userData.tile))); P.half = true; if (!P.one && P.id === 'tokyo') askStreets(isPhone(), quality); yield 'half';
    on = P.rest; root.add(P.rest, P.old); yield* city.more(); for (const [b, m] of waiting) { yield* named('tiles', b.sofar(m, addStatic, away)); b.cells.clear(); } away(P.beacons); P.beacons = beacons(); yield; signs(); yield; P.glow = city.glow(); yield; P.rest.updateMatrixWorld(true);
  }
  if (city.done) yield* named('done', city.done(P)); // a map that has something to do once everything stands. Before its tiles share their arrays: the pass still takes some of them apart (pass/tubes.js)
  for (const [l, G] of city.sets || []) { P.bundles.push(tie(l, G, (m) => { P.rest.add(m); })); yield 'bundles'; }
  if (city.yard) yield* named('bundles', together((city.more ? tilesOf(P.rest) : [...(city.done ? root.children.filter((m) => m.userData.road && !m.userData.static && !m.userData.tiled) : []), ...tilesOf(root)]).filter((m) => !m.userData.tile && m.userData.tube === undefined), city.more ? P.rest : root)); // those of the streets come and go with the streets
}

export function createPlace(id, lite, quality = 'high') {
  const P = { id, root: new THREE.Group(), statics: [], hideInMirror: [], LAMPC: {}, props: [], posts: [], shut: [], bundles: [], textures: [], city: {}, tick() {}, files: 0, made: false, half: false, one: false /* all of it in one go: nobody is looking on */, rest: new THREE.Group(), old: new THREE.Group() }; P.rest.visible = false;
  const steps = build(P, lite, quality); let made = false, gone = null, kept = null, scope = null, first = id === 'tokyo' && !lite && MANY;
  let what = '', road = false; const step = () => { if (first) { first = false; if (!P.one) askStreets(isPhone(), quality); } return next(); }, next = () => !road ? (what = 'roads', (road = sketch(1.5, id, true)), false) : within(id, !lite, () => { if (lite && HOME.to) only(scope ||= homeScope()); try { const r = steps.next(); what = r.value || what; if (r.done) drain(); return (P.made = r.done); } finally { only(null); } });
  const rest = () => { waited(); made = patiently(step); P.idle = waited(); return made; }; // a step for whoever comes back later
  function* gpu(renderer, camera, stage) {
    const M = new Map(); P.root.traverse((o) => { for (const k of matsOf(o)) if (!M.has(k)) M.set(k, o); }); yield;
    for (const [k, o] of M) { makesOf(renderer).dress(k); const c = o.children; o.children = []; renderer.compile(o, camera, stage); o.children = c; yield `shader ${o.material.name || o.geometry.type}`; }
  }
  Object.assign(P, {
    /** the last slice ended early: what comes next is still being made next door (shop.js) */ idle: false,
    /** all of it, now */
    now() { P.one = true; while (!made) made = step(); return P; },
    /** as much of it as fits in so many milliseconds. True when all of it stands, or with half: as much of it as the garage looks out on */
    some(ms, half = false) { const enough = () => made || (half && P.half), t0 = performance.now(); P.idle = false; while (!enough() && !P.idle && performance.now() - t0 < ms) rest(); return enough(); },
    /** the second part of a town comes into view, or stays out of it. The first time for good (keep) the tiles it replaces are thrown away */
    whole(on, keep) {
      if (P.kept || (on === P.rest.visible && !(on && keep))) return; if (on) P.now(); P.rest.visible = on; P.old.visible = !on; if (!on || !keep) return;
      P.kept = true; const off = new Set(P.old.children); P.statics = P.statics.filter((o) => !off.has(o)); P.old.removeFromParent(); for (const m of off) { if (m.userData.tile) continue; /* its points lie among those of others */ m.geometry.dispose(); if (m.isInstancedMesh) m.dispose(); } P.old.clear(); P.glow?.();
    },
    /**
     * The same while somebody drives: call it every frame with how many milliseconds it may take, and how many bytes it may hand over. First the
     * work, then the shaders, then one thing after another goes to the graphics card (dock.js). Says true when it can come into view without a hitch.
     * log(ms, what) hears how long every slice took
     */
    spread: (renderer, camera, half = false, more = null) => { P.one = !half; // more(P): steps that add to it what else stands on this map (world.js)
      let phase = 0, extra = null, list = null, i = 0, ready = false, now = null; const stage = new THREE.Scene(), dock = dockOf(renderer);
      return (budget, log, bytes = 9e5) => {
        const t0 = performance.now(), b0 = dock.sent; let t = t0;
        while (phase < 4 && performance.now() - t0 < budget && dock.sent - b0 < bytes) {
          const k = phase;
          if (phase === 0) { if (made || (half && P.half) || rest() || (half && P.half)) { extra ??= more ? more(P) : null; const r = extra?.next(); what = 'extras'; if (!r || r.done) phase = 1; } else if (P.idle) break; }
          else if (phase === 1) { list ||= gpu(renderer, camera, stage); const r = list.next(); what = r.value || ''; if (r.done) { phase = 2; renderer.compileAsync(P.root, camera, stage).then(() => { ready = true; }, () => { ready = true; }); } }
          else if (phase === 2) { if (!ready) break; phase = 3; list = []; P.root.traverse((o) => { if (o.isMesh || o.isPoints) list.push(o); }); P.root.updateMatrixWorld(); }
          else if (!now && i >= list.length) phase = 4;
          else { now ||= dock.load(list[i++], list[i - 1].material, () => !gone); if (now.next().done) now = null; }
          const n = performance.now(); log?.(n - t, k, k === 3 ? (list[i - 1] ? list[i - 1].geometry.attributes.position.count + ' points' : '') : what); t = n;
        }
        return phase === 4;
      };
    },
    /** it comes into view */
    enter(scene) { worn(P.root, matsOf); scene.add(P.root); trackLight(); setAir(P.city.air); const f = P.city.before || []; scene.onBeforeRender = (gl, _s, cam) => { for (const g of f) g(gl, cam); lookAll(P.bundles, cam); }; },
    /** give it back to the graphics card: all of it at once, or with a number, that many things and true when there is nothing left. now = the place in use, also = one that is kept: what they share stays */
    free(some = Infinity, now = null, also = null) {
      if (!gone) { P.root.removeFromParent(); gone = []; P.root.traverse((o) => { if (o.geometry) gone.push(o); }); P.root.clear(); kept = new Set(); for (const q of [now, also]) q?.root.traverse((o) => { if (o.geometry) kept.add(o.geometry); for (const k of matsOf(o)) { kept.add(k); texturesOf(k).forEach((t) => kept.add(t)); } }); P.statics.length = P.hideInMirror.length = P.props.length = P.posts.length = P.shut.length = P.bundles.length = 0; P.tick = () => {}; P.signsAt = P.cones = null; }
      for (let n = 0; n < some && gone.length; n++) { const m = gone.pop(); if (!kept.has(m.geometry)) m.geometry.dispose(); if (m.isInstancedMesh) m.dispose(); for (const k of matsOf(m)) if (!kept.has(k)) { for (const t of texturesOf(k)) if (!kept.has(t)) t.dispose(); if (!spared(k)) k.dispose(); } }
      if (gone.length) return false; for (const x of P.textures) x.dispose(); P.textures.length = 0; P.city.forget?.(); P.city = {}; return true;
    },
  });
  return P;
}
