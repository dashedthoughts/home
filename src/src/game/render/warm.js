// Shaders are built by the graphics card in its own time, and on Windows that is long. So: every shader is handed over early, many at once, and
// a thing is not drawn before its shader and all of its points are there (dock.js). Nobody ever waits for one, not at the start and not in a drive.
// The gate is the object's layer mask: 0 = not yet. visible stays what the world says it is, and the children of a hidden thing are still drawn.
// What a drive wants first is said with wish(list): its shaders and its points go before everything else. After that, near things go before far ones.
// If a shader is late all the same, something plain in the same colours stands in for the thing (plain.js), so that a street never has a hole in it.
import * as THREE from 'three';
import { dockOf, matsOf, texturesOf, soon } from './dock.js';
import { plainFor } from './plain.js';

const only = (o) => ({ traverse: (f) => f(o), traverseVisible() {} }); // three.js wants a scene: this is one with a single thing on it
/** the same shaders again and again: ask for those of a city while it is still being laid. Call it with whatever stands so far */
export function sendEarly(renderer) {
  const seen = new Set(), stage = new THREE.Scene(), lens = new THREE.PerspectiveCamera();
  return (root) => root.traverse((o) => { for (const m of matsOf(o)) if (!seen.has(m)) { seen.add(m); renderer.compile(only(o), lens, stage); } });
}

const shown = (o) => { for (let p = o; p; p = p.parent) if (!p.visible) return false; return true; };
const drawn = (o) => o.isMesh || o.isPoints || o.isLine || o.isSprite;
const NEAR = 170; // metres. Nearer than this nothing may be missing: it goes before everything else. At speed it reaches further, see at()

export function createWarm(renderer, scene, camera) {
  const kinds = new Map(), KEY = Symbol('warm'), recs = { get: (o) => o[KEY], has: (o) => !!o[KEY], set: (o, r) => { o[KEY] = r; } }, /* on the thing itself: every thing on the scene is asked in every picture */ props = renderer.properties, stage = new THREE.Scene(), frustum = new THREE.Frustum(), pv = new THREE.Matrix4(), ball = new THREE.Sphere(), dock = dockOf(renderer); stage.matrixWorldAutoUpdate = false;
  let fresh = false, eager = false, waiting = [], stand = false, turn = 0;
  const sore = new Set(); // of those in late, the ones that wear a dented form: worn() asks in every picture
  const late = new Set(), wishes = new Map(), eye = { x: 0, z: 0, dx: 0, dz: 0, lens: false, near: NEAR }; // late: not across yet. eye: where the drive is, or will be. lens: it is where the camera is, so what it sees counts as near
  const NAME = (o, m) => `${m.id}|${o.isInstancedMesh ? (o.instanceColor ? 2 : 1) : 0}|${o.isPoints ? 1 : 0}`; // what makes the same material need another shader
  const kindOf = (o, m) => { const n = NAME(o, m); let k = kinds.get(n); if (!k) kinds.set(n, (k = { m, o, state: 0, prog: null, held: [], put: false })); return k; };
  const plain = plainFor((m, o) => { const k = kindOf(o, m); if (!k.state) send([k]); return k.state === 2; }); // the plain ones are shaders too, small ones
  /** may it be drawn, and with what? */
  function gate(o, r = recs.get(o)) {
    const ok = r.k.every((k) => k.state === 2), here = r.on || o.userData.now, p = !ok && here && stand ? plain(o, r.m) : null;
    if (r.p !== p) { r.p = p; o.userData.real = p ? r.m : undefined; o.material = p || r.m; } o.layers.mask = here && (ok || p) ? (o.userData.tile && !p ? 2 : 1) : 0; /* a tile of a bundle is not drawn by itself: 2 = the bundle may (bundle.js) */ return o.layers.mask;
  }
  function meet(o) {
    const was = recs.get(o), m = was?.p && was.p === o.material ? was.m : o.material, r = { m, g: o.geometry, k: matsOf(o).map((x) => kindOf(o, x)), p: null, on: false }; if (o.userData.real) { o.userData.real = undefined; o.material = m; } recs.set(o, r); r.on = dock.has(o); if (!r.on) { late.add(o); fresh = true; if (o.geometry.userData.worn) sore.add(o); }
    for (const k of r.k) if (k.state < 2) { k.held.push(o); if (!k.state && (eager || o.userData.now)) send([k]); }
    gate(o, r);
  }
  let round = 0, art = null;
  function walk(o, all) { if (!all && !o.visible) return; if (o.isMesh || o.isPoints || o.isLine || o.isSprite) { const r = recs.get(o); if (!r || r.g !== o.geometry || (r.m !== o.material && r.p !== o.material)) meet(o); } const c = o.children; for (let i = 0; i < c.length; i++) walk(c[i], all); }
  const meetAll = () => walk(scene, true);
  // What stands in the picture is drawn material by material. Many materials share one shader, and between two of them came others: the same shader was taken up again and again, and each time
  // three.js tells it anew where the lens is. So the materials of one shader follow each other, in the place of the first of them, and nearest first within each as ever
  const first = new WeakMap(), kin = (m, prog) => { if (!prog) return; if (!first.has(prog)) first.set(prog, m.id); m.kin = first.get(prog); };
  renderer.setOpaqueSort((a, b) => { const m = a.material, n = b.material; return a.groupOrder - b.groupOrder || a.renderOrder - b.renderOrder || (m === n ? 0 : (m.kin ?? m.id) - (n.kin ?? n.id) || m.id - n.id) || a.z - b.z || a.id - b.id; });
  /** hand these to the card. No waiting: three.js would only ask how it went, and that is what costs */
  function send(list) {
    for (const k of list) { if (k.state) continue; k.state = 1; const one = k.o.material; k.o.material = k.m; renderer.compile(only(k.o), camera, k.o.userData.post ? stage : scene); k.o.material = one; k.prog = props.get(k.m).currentProgram; kin(k.m, k.prog); waiting.push(k); }
  }
  /** which of them are ready? ms: asking a new shader what it wants to be told takes a moment each, so in a drive only a few are opened in one frame */
  function settle(ms = Infinity) {
    if (!waiting.length) return true; const t0 = performance.now();
    waiting = waiting.filter((k) => { if (k.prog.program) { if (performance.now() - t0 > ms || !k.prog.isReady()) return true; k.prog.getUniforms(); k.prog.getAttributes(); } /* without a program: its car was changed for another before the card was done */ k.state = 2; const l = k.held; k.held = []; k.o = k.m = null; for (const o of l) if (recs.get(o)) gate(o); return false; });
    return !waiting.length;
  }
  let sheets = null; const sheeted = new WeakSet(); let plains = null; /* the plain ones are built after the start of the drive and before everything else */
  const rest = () => { if (!plains) { plains = true; for (const [m, many] of plain.all()) { const o = many ? new THREE.InstancedMesh(quad, m, 1) : new THREE.Mesh(quad, m); kindOf(o, m); } } const l = []; for (const k of kinds.values()) if (!k.state) l.push(k); return l; };
  /** what the lens sees as things stand */
  function inView(wide) { scene.updateMatrixWorld(); scene.onBeforeRender(renderer, scene, camera); /* the city hides what is far as the picture begins (blocks.js) */
    lookFrom(wide); const l = [];
    scene.traverse((o) => { if (drawn(o) && !(o.isInstancedMesh && !o.count) && shown(o) && (!o.frustumCulled || frustum.intersectsObject(o))) l.push(o); }); return l;
  }
  const lookFrom = (wide) => { pv.copy(camera.projectionMatrix); pv.elements[0] *= wide; pv.elements[5] *= wide; frustum.setFromProjectionMatrix(pv.multiply(camera.matrixWorldInverse)); }; // wide < 1: a wider lens than the real one, for the page may still move the car aside
  const here = (o) => { while (o.parent) o = o.parent; return o === scene; }; // a map that is left behind takes its things along

  // ---- handing over
  let line = [], lined = -1e9, cur = null; const owed = []; // owed: across in a plain one's hands. Its own shader still wants its first, unseen triangle
  /** where it is in the world: many of one kind stand somewhere else than the one they are copies of */
  const around = (o) => { const G = o.geometry; if (o.boundingSphere === null && o.count) o.computeBoundingSphere(); if (!o.boundingSphere && !G.boundingSphere) G.computeBoundingSphere(); return ball.copy(o.boundingSphere || G.boundingSphere).applyMatrix4(o.matrixWorld); };
  const far = (o) => { if (o.userData.due) return o.userData.due(eye); /* it knows best when it is wanted (blocks.js) */ if (!o.frustumCulled) return 45; around(o); return soon(ball.center.x, ball.center.z, ball.radius, eye); }, big = (o) => (o.frustumCulled ? 1 + ball.radius / 150 : 1); // a whole block of towers is missed from further away than a lamp post
  /** a material this thing can be handed over with: its own, or the plain one while that is still being built */
  const vessel = (o, r) => (r.k.every((k) => k.state === 2) ? r.m : plain(o, r.m, true));
  /** who stands in line. The first time, and after a wish, at once. After that twice a second and half a millisecond at a time: a thousand things are asked, and some look at every house of their kind to know. The old line serves until then */
  let asked = null;
  function lineUp(now) {
    const all = !line.length || now - lined > 1e6; if (all) asked = null; else if (!asked && now - lined <= 500) return;
    asked ||= { left: [...late], next: [] }; if (eye.lens) lookFrom(0.85); const { left, next } = asked;
    for (let n = 1; left.length; n++) { const o = left.pop(); if (late.has(o)) next.push([wishes.has(o) ? wishes.get(o) - 1e6 : (far(o) / big(o)) * (eye.lens && o.frustumCulled && frustum.intersectsObject(o) && shown(o) ? 0.2 : 1), o]); if (!all && !(n % 8) && performance.now() - now > 0.5) return; }
    asked = null; lined = now; line = next.sort((a, b) => b[0] - a[0]);
  }
  function pick(wished) {
    lineUp(performance.now());
    for (let i = line.length - 1; i >= 0; i--) { const [d, o] = line[i], r = recs.get(o); if (!late.has(o) || !r) { line.splice(i, 1); continue; } if (!here(o)) { late.delete(o); line.splice(i, 1); continue; } if (wished && d > -1e5) return null; const m = vessel(o, r); if (!m) continue; line.splice(i, 1); return [o, r, m]; }
    return null;
  }
  const across = (o, r) => { late.delete(o); if (recs.get(o) !== r) return; r.on = true; if (r.k.some((k) => !k.put)) owed.push([o, r]); gate(o, r); };
  /** next piece of the thing in hand, or of the next one in line. False when there is nothing to do */
  function piece(wished) {
    for (let i = 0; !cur && i < owed.length; i++) { const [o, r] = owed[i], done = r.k.every((k) => k.put); if (!done && !r.k.every((k) => k.state === 2)) continue; owed.splice(i--, 1); if (done || !here(o)) continue; dock.put(o, r.m); for (const k of r.k) k.put = true; return true; }
    if (!cur) { const p = pick(wished); if (!p) return false; const [o, r, m] = p; if (dock.has(o) && r.k.every((k) => k.put || k.state < 2)) { across(o, r); return true; } cur = { o, r, g: dock.load(o, m, here) }; if (m === r.m) for (const k of r.k) k.put = true; }
    if (cur.g.next().done) { const { o, r } = cur; cur = null; if (here(o)) across(o, r); else late.delete(o); } return true;
  }
  /** what the lens sees near by and is not across goes before everything else, the nearest first, as far as this frame's bytes reach */
  let from = 0; const rush = [];
  function urgent(bytes) {
    from = dock.sent; if (!late.size || (!cur?.now && !fresh && turn++ % 2)) return; fresh = false; lookFrom(1); const p = camera.position; rush.length = 0;
    for (const o of late) { if (o.isInstancedMesh && !o.count) continue; if (!o.visible || (o.frustumCulled && !frustum.intersectsObject(o)) || !shown(o)) continue; let d = 0; if (o.frustumCulled) { around(o); d = ball.center.distanceTo(p) - ball.radius; if (d > eye.near) continue; } if (here(o)) rush.push([d, o]); }
    if (!rush.length) return; rush.sort((a, b) => b[0] - a[0]);
    while (dock.sent - from < bytes) { if (cur) { piece(); continue; } const o = rush.pop()?.[1]; if (!o) break; const r = recs.get(o), m = r && late.has(o) && vessel(o, r); if (!m) continue; if (dock.has(o) && r.k.every((k) => k.put || k.state < 2)) { across(o, r); continue; } cur = { o, r, now: true, g: dock.load(o, m, here) }; if (m === r.m) for (const k of r.k) k.put = true; }
  }
  /** the dented form of your car, put on by a blow before it was across, or with half of it on its way: all of it goes now, whatever it costs, or the car is gone from the picture until the rest has come */
  function worn() {
    let o = null; for (const q of sore) { if (!late.has(q)) sore.delete(q); else if (q.geometry.userData.worn && q.visible) { o = q; break; } } if (!o) return;
    while (cur) piece(); const r = recs.get(o), m = r && late.has(o) && vessel(o, r); if (!m) return; cur = { o, r, now: true, g: dock.load(o, m, here) }; if (m === r.m) for (const k of r.k) k.put = true; while (cur) piece();
  }
  /** materials that hang on no object: the passes of post.js, and what the shadows are drawn with (sun.js). [material, true]: worn by many copies at once, which is another shader */
  const passes = (list) => list.map((e) => { const [m, many] = Array.isArray(e) ? e : [e], o = many ? new THREE.InstancedMesh(quad, m, 1) : new THREE.Mesh(quad, m); o.userData.post = true; return kindOf(o, m); }), quad = new THREE.PlaneGeometry(2, 2);
  const want = (list) => { const l = new Set(); for (const o of list) { if (!recs.has(o)) meet(o); for (const k of recs.get(o).k) l.add(k); } send([...l]); };
  return {
    /** the shaders of the first picture. extra = passes. What it sees is wished for */
    first(extra = []) { meetAll(); send(passes(extra)); const see = inView(0.62); want(see); this.wish(inView(0.97)); },
    /** a part that is still being laid and not to be seen yet: its shaders are asked for already, a few milliseconds' worth */
    early(root, ms) { const t0 = performance.now(); root.traverse((o) => { if (!drawn(o) || waiting.length > 23 || performance.now() - t0 > ms) return; for (const m of matsOf(o)) { const k = kindOf(o, m); if (!k.state) send([k]); } }); },
    /** and its drawings go over while the walls they hang on are still being built: they are most of what a town weighs. True when there is none left to hand over just now */
    pictures(roots, bytes, ms) {
      const t0 = performance.now(), b = dock.sent; if (!sheets) { const l = new Set(); for (const root of roots) root.traverse((o) => { if (drawn(o)) for (const m of matsOf(o)) if (!sheeted.has(m)) { let wet = false; for (const t of texturesOf(m)) { if (t.userData.wet) wet = true; else if (t.version > 0 && t.image && !dock.painted(t)) l.add(t); } if (!wet) sheeted.add(m); } }); if (!l.size) return true; sheets = (function* () { for (const t of l) yield* dock.picture(t); })(); }
      while (dock.sent - b < bytes && performance.now() - t0 < ms) if (sheets.next().done) { sheets = null; return true; } return false;
    },
    settle, left: () => rest().length + waiting.length,
    /** what the lens sees from here, for a wish. wide: see inView */
    view(wide = 0.75) { meetAll(); return inView(wide); },
    /** these before all others, in this order. more: after what was wished for before */
    wish(list, more = false) { if (!more) wishes.clear(); for (const o of list) if (!wishes.has(o)) wishes.set(o, wishes.size); want(list); lined = -1e9; },
    /** is everything wished for there? plainly: a plain thing in its place will do */
    have(plainly = stand) { for (const o of wishes.keys()) { const r = recs.get(o); if (!r || (!r.on && late.has(o)) || (!plainly && r.k.some((k) => k.state < 2))) return false; } return true; },
    /** plain things may stand in from now on */
    standIn(on) { if (stand === on) return; stand = on; for (const k of kinds.values()) for (const o of k.held) if (recs.get(o)) gate(o); },
    at(x, z, dx = 0, dz = 0, lens = true, near = NEAR) { eye.x = x; eye.z = z; eye.dx = dx; eye.dz = dz; eye.lens = lens; eye.near = Math.max(NEAR, near); }, // near: metres within which nothing may be missing. Whoever drives faster looks further ahead
    /** has anything come onto the scene that is not across yet? The other cars, the police, the houses of the next map come long after the city is there */
    owes: () => late.size > 0,
    /** new passes take over the shaders of the old ones. To be called before those are thrown away: a shader nobody holds is gone, and building it again stops the picture */
    keep(list) { send(passes(list)); },
    sent: () => dock.sent, pieces: (n) => dock.size(n),
    /** is everything across that stands nearer than so many metres? */
    round(metres) { for (const o of late) if (here(o) && far(o) < metres) return false; return true; },
    /** hand things over until so many bytes or milliseconds are gone. wished: only what was wished for. since: what look() has handed over in this frame counts too. True when there is nothing left to hand over */
    ship(bytes, ms, wished = false, since = false) { const t0 = performance.now(), b = since ? from : dock.sent; if (dock.sent - b >= bytes) return false; while (dock.sent - b < bytes && performance.now() - t0 < ms) if (!piece(wished)) return wished || !late.size; return false; },
    /** the way of the very first picture, which nobody sees being made: only the drawings go over beforehand, big ones first of all. The points go with the picture itself, that is quickest. True when it can be made */
    drawings(ms) { const t0 = performance.now(); art ||= (function* () { for (const o of wishes.keys()) for (const m of matsOf(o)) for (const t of texturesOf(m)) yield* dock.picture(t); })(); while (performance.now() - t0 < ms) if (art.next().done) { for (const o of wishes.keys()) { const r = recs.get(o); dock.trust(o); for (const k of r.k) if (k.state === 2) k.put = true; across(o, r); } return true; } return false; },
    /** the shaders of everything else, a few milliseconds at a time, never more than some in the card's hands. all = no more patience. True when all of them are built */
    more(all, ms = 3) { settle(all ? Infinity : ms); const r = rest(); if (r.length) { const t0 = performance.now(); while (r.length && (all || (waiting.length < 24 && performance.now() - t0 < ms))) send(r.splice(0, 1)); } else if (!waiting.length) eager = true; return eager; },
    /** before every picture: whoever is new on the scene, and whoever has come near before his turn */
    look(ms, bytes = Infinity) { walk(scene, ms === Infinity || round++ % 20 === 0); /* the hidden ones can wait a little */ settle(ms); worn(); urgent(bytes); },
    counts: () => ({ kinds: kinds.size, waiting: waiting.length, rest: rest().length, late: late.size }),
    dispose() { quad.dispose(); dock.dispose(); kinds.clear(); late.clear(); sore.clear(); wishes.clear(); },
  };
}
