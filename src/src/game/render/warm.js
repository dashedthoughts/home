// Shaders are built by the graphics card in its own time, and on Windows that is long. So: every shader is handed over early, many at once, and
// a thing is not drawn before its shader and all of its points are there (dock.js). Nobody ever waits for one, not at the start and not in a drive.
// The gate is the object's layer mask: 0 = not yet. visible stays what the world says it is, and the children of a hidden thing are still drawn.
// What a drive wants first is said with wish(list): its shaders and its points go before everything else. After that, near things go before far ones.
// Every heavy shader has two makes (rich.js): all that is said here is about the plain one. lift() fetches the rich ones afterwards, one or two at a time, and changes them over when they are ready.
// If a shader is late all the same, something plain in the same colours stands in for the thing (plain.js), so that a street never has a hole in it.
import * as THREE from 'three';
import { dockOf, matsOf, texturesOf, soon } from './dock.js';
import { plainFor } from './plain.js';
import { makesOf } from './rich.js';

const only = (o) => ({ traverse: (f) => f(o), traverseVisible() {} }); // three.js wants a scene: this is one with a single thing on it
/** the same shaders again and again: ask for those of a city while it is still being laid. Call it with whatever stands so far. For the home page, which looks out on all of it: the garage only wants what it shows (palette.js, first) */
export function sendEarly(renderer) {
  const seen = new Set(), stage = new THREE.Scene(), lens = new THREE.PerspectiveCamera(), makes = makesOf(renderer);
  return (root) => root.traverse((o) => { for (const m of matsOf(o)) if (!seen.has(m)) { seen.add(m); makes.dress(m); renderer.compile(only(o), lens, stage); } });
}

const shown = (o) => { for (let p = o; p; p = p.parent) if (!p.visible) return false; return true; };
const drawn = (o) => o.isMesh || o.isPoints || o.isLine || o.isSprite;
const NEAR = 170; // metres. Nearer than this nothing may be missing: it goes before everything else. At speed it reaches further, see at()

export function createWarm(renderer, scene, camera) {
  const kinds = new Map(), KEY = Symbol('warm'), recs = { get: (o) => o[KEY], has: (o) => !!o[KEY], set: (o, r) => { o[KEY] = r; } }, /* on the thing itself: every thing on the scene is asked in every picture */ props = renderer.properties, stage = new THREE.Scene(), frustum = new THREE.Frustum(), pv = new THREE.Matrix4(), ball = new THREE.Sphere(), dock = dockOf(renderer), makes = makesOf(renderer); stage.matrixWorldAutoUpdate = false;
  let fresh = false, eager = false, waiting = [], stand = false, turn = 0;
  const sore = new Set(); // of those in late, the ones that are drawn at once (userData.now): worn() asks in every picture
  const late = new Set(), wishes = new Map(), eye = { x: 0, z: 0, dx: 0, dz: 0, lens: false, near: NEAR }; // late: not across yet. eye: where the drive is, or will be. lens: it is where the camera is, so what it sees counts as near
  const NAME = (o, m) => `${m.id}|${o.isInstancedMesh ? (o.instanceColor ? 2 : 1) : 0}|${o.isPoints ? 1 : 0}`; // what makes the same material need another shader
  const poor = new Map(), rising = new Map(), behind = []; // poor: material -> [kind, a thing that wears it], for those that wear the plain make and have a rich one. rising: asked for. behind: the passes of the effects, which nobody has asked for yet
  const kindOf = (o, m) => { const n = NAME(o, m); let k = kinds.get(n); if (!k) { kinds.set(n, (k = { m, o, state: 0, prog: null, held: [], put: false })); if (makes.dress(m)) { if (!poor.has(m)) { poor.set(m, []); m.addEventListener('dispose', () => { poor.delete(m); rising.delete(m); }); } poor.get(m).push([k, o]); rising.delete(m); /* a second kind of the same: both have to be there */ } } return k; };
  const plain = plainFor((m, o) => { const k = kindOf(o, m); if (!k.state) send([k]); return k.state === 2; }); // the plain ones are shaders too, small ones
  /** may it be drawn, and with what? */
  function gate(o, r = recs.get(o)) {
    if (o.material !== r.m && o.material !== r.p) return o.layers.mask; // it wears something else by now, and the next walk meets it: a late shader does not put back on what was taken off
    const ok = r.k.every((k) => k.state === 2), here = r.on || o.userData.now, p = !ok && here && stand ? plain(o, r.m) : null;
    if (r.p !== p) { r.p = p; o.userData.real = p ? r.m : undefined; o.material = p || r.m; } o.layers.mask = here && (ok || p) ? (o.userData.tile && !p ? 2 : 1) : 0; /* a tile of a bundle is not drawn by itself: 2 = the bundle may (bundle.js) */ return o.layers.mask;
  }
  function meet(o) {
    const was = recs.get(o), m = was?.p && was.p === o.material ? was.m : o.material, r = { m, g: o.geometry, k: matsOf(o).map((x) => kindOf(o, x)), p: null, on: false }; if (o.userData.real) { o.userData.real = undefined; o.material = m; } recs.set(o, r); r.on = dock.has(o); if (!r.on) { late.add(o); fresh = true; if (o.userData.now || o.geometry.userData.worn) sore.add(o); }
    for (const k of r.k) if (k.state < 2) { k.held.push(o); if (!k.state && (eager || o.userData.now)) send([k]); }
    gate(o, r);
  }
  let round = 0, art = null;
  function walk(o, all) { if (!all && !o.visible) return; if (o.isMesh || o.isPoints || o.isLine || o.isSprite) { const r = recs.get(o); if (!r || r.g !== o.geometry || (r.m !== o.material && r.p !== o.material)) meet(o); else if (!r.on && !late.has(o)) { late.add(o); fresh = true; } /* it had left while its points were on the way, and is back */ } const c = o.children; for (let i = 0; i < c.length; i++) walk(c[i], all); }
  const meetAll = () => walk(scene, true);
  // What stands in the picture is drawn material by material. Many materials share one shader, and between two of them came others: the same shader was taken up again and again, and each time
  // three.js tells it anew where the lens is. So the materials of one shader follow each other, in the place of the first of them, and nearest first within each as ever
  const first = new WeakMap(), kin = (m, prog) => { if (!prog) return; if (!first.has(prog)) first.set(prog, m.id); m.kin = first.get(prog); };
  renderer.setOpaqueSort((a, b) => { const m = a.material, n = b.material; return a.groupOrder - b.groupOrder || a.renderOrder - b.renderOrder || (m === n ? 0 : (m.kin ?? m.id) - (n.kin ?? n.id) || m.id - n.id) || a.z - b.z || a.id - b.id; });
  /** hand these to the card. No waiting: three.js would only ask how it went, and that is what costs */
  const ask = (o, m) => { const one = o.material; o.material = m; renderer.compile(only(o), camera, o.userData.post ? stage : scene); o.material = one; return props.get(m).currentProgram; };
  const gone = () => !!renderer.getContext().isContextLost?.(); // the card has let go: until the page hears of it every shader says it is ready, and has nothing to tell
  function send(list) {
    for (const k of list) { if (k.state) continue; k.state = 1; k.prog = ask(k.o, k.m); kin(k.m, k.prog); waiting.push(k); }
  }
  /** which of them are ready? ms: asking a new shader what it wants to be told takes a moment each, so in a drive only a few are opened in one frame */
  function settle(ms = Infinity) {
    if (!waiting.length) return true; if (gone()) return false; const t0 = performance.now(); let some = false; // one at least, or a card that gives no answer without a wait would never come to an end
    waiting = waiting.filter((k) => { if (k.prog.program) { if ((some && performance.now() - t0 > ms) || !k.prog.isReady()) return true; some = true; k.prog.getUniforms(); k.prog.getAttributes(); } /* without a program: its car was changed for another before the card was done */ k.state = 2; const l = k.held; k.held = []; k.o = k.m = null; for (const o of l) if (recs.get(o)) gate(o); return false; });
    if (some && stand) for (const k of kinds.values()) if (k.state < 2) for (const o of k.held) if (recs.get(o)) gate(o); // it may have been a plain one that somebody waits for
    return !waiting.length;
  }
  /** THE RICH ONES, behind the picture. most: how many the card may have in hand. passes: only the last ones of all, nothing that stands in the world. A material changes over when every kind of it is ready, and nobody sees it, for the
   *  effects stand at nought until all are there (engine.js, rise). 0 = more to come, 1 = the passes have theirs, 2 = nothing left. No time limit (ms = Infinity) waits for the card: for tests and for whoever takes a picture by hand */
  let brisk = 999; const tried = new WeakSet(), refused = new Set(), pass = (m) => !!m.userData.pass, richly = () => (behind.length || waiting.length || [...poor.keys()].some(pass) ? 0 : poor.size ? 1 : 2);
  function change(m, progs) {
    const l = poor.get(m), gl = renderer.getContext(); if (progs.some((p) => p.program && gl.getProgramParameter?.(p.program, gl.LINK_STATUS) === false)) { refused.add(m); poor.delete(m); makes.wear(m, false); for (const [, o] of l) ask(o, m); return; } // the card would not have the rich one: the plain one, which draws, stays
    poor.delete(m); makes.wear(m, true); makes.done(m);
    l.forEach(([k, o], i) => { ask(o, m); const p = progs[i]; if (p.program) { p.getUniforms(); p.getAttributes(); } if (k.state === 2) { k.prog = p; kin(m, p); } if (!tried.has(p) && !o.userData.post && dock.has(o) && here(o)) { tried.add(p); dock.put(o, m); } }); // put: the driver finishes a shader with the first thing it draws. Not in the picture
  }
  function lift(most = 2, ms = 3, passes = false) {
    const t0 = performance.now(), wait = ms === Infinity, over = () => performance.now() - t0 > ms, there = (l) => wait || l.every((p) => !p.program || p.isReady());
    if (gone()) return richly();
    for (const [m, r] of rising) { if (!there(r.progs)) continue; rising.delete(m); brisk = performance.now() - r.t; change(m, r.progs); if (over()) return richly(); }
    if (waiting.length && !wait) return richly(); // the plain ones first
    const hand = new Set(); for (const r of rising.values()) for (const p of r.progs) if (!there([p])) hand.add(p);
    while (!passes && behind.length && hand.size + waiting.length < most && !over()) { const e = behind.shift(); makes.only(Array.isArray(e) ? e[0] : e); send(passes_([e])); } if (wait) settle();
    for (const m of [...poor.keys()].sort((a, b) => pass(b) - pass(a))) {
      if (over() || hand.size + waiting.length >= most) break; if (rising.has(m) || (passes && !pass(m))) continue; const l = poor.get(m); if (l.some(([k]) => k.state < 2) && !wait) continue;
      makes.wear(m, true); const progs = l.map(([, o]) => ask(o, m)); makes.wear(m, false); for (const [, o] of l) ask(o, m); // both are kept by the material: the plain one goes on drawing
      if (there(progs)) change(m, progs); else { rising.set(m, { progs, t: performance.now() }); for (const p of progs) if (!there([p])) hand.add(p); }
    } return richly();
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
  const across = (o, r) => { if (recs.get(o) !== r) return; /* it has another form by now, and that one still waits */ late.delete(o); r.on = true; if (r.k.some((k) => !k.put)) owed.push([o, r]); gate(o, r); };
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
  /** your own car, and the dented form a blow puts on it: they are drawn from the first picture on, across or not, and with only half of their points on the card the body is gone and the wheels drive on alone. So all of what is still missing goes now, whatever it costs */
  function worn() {
    for (const o of sore) { if (!late.has(o)) { sore.delete(o); continue; } if (!shown(o) || !here(o)) continue;
      while (cur) piece(); const r = recs.get(o), m = r && late.has(o) && vessel(o, r); if (!m) continue; cur = { o, r, now: true, g: dock.load(o, m, here) }; if (m === r.m) for (const k of r.k) k.put = true; while (cur) piece(); }
  }
  /** materials that hang on no object: the passes of post.js, and what the shadows are drawn with (sun.js). [material, true]: worn by many copies at once, which is another shader */
  const passes_ = (list) => list.map((e) => { const [m, many] = Array.isArray(e) ? e : [e], o = many ? new THREE.InstancedMesh(quad, m, 1) : new THREE.Mesh(quad, m); o.userData.post = true; return kindOf(o, m); }), quad = new THREE.PlaneGeometry(2, 2);
  const kindsOf = (list) => { const l = new Set(); for (const o of list) { if (!recs.has(o)) meet(o); for (const k of recs.get(o).k) l.add(k); } return [...l]; }, want = (list) => send(kindsOf(list));
  let core = [], lots = [], seen = []; const built = (k) => k.state === 2;
  return {
    /** the shaders of the first picture. extra = passes. What it sees is wished for. main(thing): it does not open without this one. Those are handed over at once, the others when the card has room (some) */
    first(extra = [], main = () => true) {
      meetAll(); const p = passes_(extra); seen = inView(0.62); core = [...new Set([...p, ...kindsOf(seen.filter(main))])]; send(core); lots = kindsOf(seen).filter((k) => !core.includes(k));
      wishes.clear(); for (const o of inView(0.97)) wishes.set(o, wishes.size); lined = -1e9; core.passes = p;
    },
    /** the next of them, until the card has so many in hand */
    some(many = 8) { for (const k of lots) { if (waiting.length >= many) return; if (!k.state && here(k.o)) send([k]); } },
    /** plain stand-ins for whatever is late: asked for only when something is */
    standins() { for (const o of seen) { const r = recs.get(o); if (r && !r.k.every(built)) plain(o, r.m); } },
    /** the passes, and everything the first picture does not open without. how much of all it shows is there, 0..1 */
    passes: () => core.passes.every(built), core: () => core.every(built), part: () => { const n = core.length + lots.length; return n ? (core.filter(built).length + lots.filter(built).length) / n : 1; },
    /** the passes of the effects: they are fetched with the rich shaders. also: a pass for later that is as plain as the rest */
    effects(list) { behind.length = 0; behind.push(...list); }, also(list) { passes_(list); }, lift, richly, get brisk() { return brisk; },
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
    keep(list) { send(passes_(list)); },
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
    counts() { return { kinds: kinds.size, waiting: waiting.length, rest: rest().length, late: late.size, poor: poor.size, refused: refused.size, first: this.part() }; }, // first: how much of the first picture is there, 0..1
    dispose() { quad.dispose(); dock.dispose(); kinds.clear(); poor.clear(); rising.clear(); late.clear(); sore.clear(); wishes.clear(); },
  };
}
