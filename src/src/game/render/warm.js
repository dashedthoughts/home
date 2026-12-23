// Shaders are built by the graphics card in its own time, and on Windows that is long. So: every shader is handed over early, many at once, and
// a thing is not drawn before its shader is there. Nobody ever waits for one, not at the start and not in the middle of a drive.
// The gate is the object's layer mask: 0 = not yet. visible stays what the world says it is, and the children of a hidden thing are still drawn.
import * as THREE from 'three';
import { upload, matsOf, texturesOf } from './place.js';

const only = (o) => ({ traverse: (f) => f(o), traverseVisible() {} }); // three.js wants a scene: this is one with a single thing on it
/** the same shaders again and again: ask for those of a city while it is still being laid. Call it with whatever stands so far */
export function sendEarly(renderer) {
  const seen = new Set(), stage = new THREE.Scene(), lens = new THREE.PerspectiveCamera();
  return (root) => root.traverse((o) => { for (const m of matsOf(o)) if (!seen.has(m)) { seen.add(m); renderer.compile(only(o), lens, stage); } });
}

const shown = (o) => { for (let p = o; p; p = p.parent) if (!p.visible) return false; return true; };
const drawn = (o) => o.isMesh || o.isPoints || o.isLine || o.isSprite;

export function createWarm(renderer, scene, camera) {
  const kinds = new Map(), of = new WeakMap(), props = renderer.properties, stage = new THREE.Scene(), lens = camera.clone(), frustum = new THREE.Frustum(), pv = new THREE.Matrix4(); stage.matrixWorldAutoUpdate = false;
  let eager = false, rt = null, waiting = [], touching = null; const touched = new WeakSet(), fetched = new WeakSet();
  const NAME = (o, m) => `${m.id}|${o.isInstancedMesh ? (o.instanceColor ? 2 : 1) : 0}|${o.isPoints ? 1 : 0}`; // what makes the same material need another shader
  function meet(o) {
    const m = o.material; if (of.get(o) === m) return; of.set(o, m); let ok = true;
    for (const x of matsOf(o)) { const n = NAME(o, x); let k = kinds.get(n); if (!k) { kinds.set(n, (k = { m: x, o, state: 0, prog: null, held: [] })); if (eager || o.userData.now) send([k]); } if (k.state < 2) { ok = false; k.held.push(o); } }
    o.layers.mask = ok ? 1 : 0;
  }
  const meetAll = () => scene.traverse((o) => { if (drawn(o)) meet(o); });
  /** hand these to the card. No waiting: three.js would only ask how it went, and that is what costs */
  function send(list) {
    for (const k of list) { if (k.state) continue; k.state = 1; const one = k.o.material; k.o.material = k.m; renderer.compile(only(k.o), camera, k.o.userData.post ? stage : scene); k.o.material = one; k.prog = props.get(k.m).currentProgram; waiting.push(k); }
    settle();
  }
  function settle() {
    if (!waiting.length) return true;
    waiting = waiting.filter((k) => { if (k.prog.program) { if (!k.prog.isReady()) return true; k.prog.getUniforms(); k.prog.getAttributes(); } /* without a program: its car was changed for another before the card was done */ k.state = 2; for (const o of k.held) if (matsOf(o).every((m) => (kinds.get(NAME(o, m))?.state ?? 0) === 2)) o.layers.mask = 1; k.held = []; k.o = k.m = null; return false; });
    return !waiting.length;
  }
  const rest = () => { const l = []; for (const k of kinds.values()) if (!k.state) l.push(k); return l; };
  /** what the lens sees as things stand */
  function inView(wide) { scene.updateMatrixWorld(); scene.onBeforeRender(renderer, scene, camera); /* the city hides what is far as the picture begins (blocks.js) */
    pv.copy(camera.projectionMatrix); pv.elements[0] *= wide; pv.elements[5] *= wide; frustum.setFromProjectionMatrix(pv.multiply(camera.matrixWorldInverse)); const l = []; // wide < 1: a wider lens than the real one, for the page may still move the car aside
    scene.traverse((o) => { if (drawn(o) && shown(o) && (!o.frustumCulled || frustum.intersectsObject(o))) l.push(o); }); return l;
  }
  /** one triangle of a thing is drawn where nobody sees it: all its points and its drawing reach the card, and the driver finishes its own part of the shader */
  const here = (o) => { while (o.parent) o = o.parent; return o === scene; }; // a map that is left behind takes its things along
  function touch(o) {
    if (touched.has(o) || !o.geometry || !here(o)) return false; touched.add(o); const was = [o.children, o.visible, o.frustumCulled, o.layers.mask], t = renderer.getRenderTarget(), r = o.geometry.drawRange, part = [r.start, r.count], many = o.count; rt ||= new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType });
    o.children = []; o.visible = true; o.frustumCulled = false; o.layers.mask = 1; stage.children = [o]; o.geometry.setDrawRange(0, 3); if (o.isInstancedMesh) o.count = Math.min(1, many); renderer.setRenderTarget(rt); try { renderer.render(stage, lens); } finally { renderer.setRenderTarget(t); stage.children = []; o.geometry.setDrawRange(...part); if (o.isInstancedMesh) o.count = many; [o.children, o.visible, o.frustumCulled, o.layers.mask] = was; } return true;
  }
  const open = (o) => matsOf(o).every((m) => kinds.get(NAME(o, m))?.state === 2);
  /** first the drawings, in strips, then everything that has its shader, one after another. Says true when all of it is there */
  function* hand(list) {
    for (const o of list) if (here(o)) for (const m of matsOf(o)) for (const t of texturesOf(m)) if (!fetched.has(t) && t.image && t.version > 0) { fetched.add(t); yield* upload(renderer, t); yield; }
    yield 'things';
    for (const o of list) if (open(o) && touch(o)) yield;
  }
  const pictures = (g, ms) => { const t0 = performance.now(); while (performance.now() - t0 < ms) { const r = g.next(); if (r.done || r.value === 'things') return true; } return false; };
  const spare = (g, ms) => { const t0 = performance.now(); while (performance.now() - t0 < ms) if (g.next().done) return true; return false; };
  /** materials that hang on no object: the passes of post.js */
  const passes = (list) => list.map((m) => { const o = new THREE.Mesh(quad, m), n = NAME(o, m); o.userData.post = true; if (!kinds.has(n)) kinds.set(n, { m, o, state: 0, prog: null, held: [] }); return kinds.get(n); }), quad = new THREE.PlaneGeometry(2, 2);
  return {
    /** the shaders of the first picture. extra = passes */
    first(extra = []) { meetAll(); const see = inView(0.62), want = new Set(passes(extra)); for (const o of see) for (const m of matsOf(o)) want.add(kinds.get(NAME(o, m))); send([...want]); return inView(0.9); },
    settle, hand, spare, pictures, left: () => rest().length + waiting.length,
    /** everything else, a few at a time and only when the last few are done. all = no more patience */
    more(all) { if (settle() || all) { const r = rest(); if (r.length) send(all ? r : r.slice(0, 4)); else if (!waiting.length) eager = true; } return eager; },
    /** before every picture: whoever is new on the scene */
    look() { meetAll(); settle(); },
    /** what is not on the card yet, handed over a little at a time while there is time */
    idle(ms) { if (!touching) { const l = []; scene.traverse((o) => { if (drawn(o) && !touched.has(o)) l.push(o); }); touching = hand(l); } const done = spare(touching, ms); if (done) touching = null; return done; },
    counts: () => ({ kinds: kinds.size, waiting: waiting.length, rest: rest().length }),
    dispose() { rt?.dispose(); quad.dispose(); kinds.clear(); },
  };
}
