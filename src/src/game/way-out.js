// Home first in the other world (S.light.out, deeds.js): he rides through the open gate into white and comes out of it in the real Tokyo, in the rain, without a cut to black, a loading picture or a word.
// Tokyo is laid beside this world while the last half lap is ridden (a phone: from the flag on, it has less room). In the white there is only the rider and the last of his wall. Then a lens in the street ahead of him, looking back at the cut he comes out of, and after one cut his own lens again. From there on it is a free drive, and the hands are his.
import * as THREE from 'three';
import { OUT } from './light.js';
import { main, sample, wrap, SCENE } from './track/circuit.js';
import { until } from './render/field/ends.js';
import { SHUT } from './render/field/gate.js';

/** lay = the share of the last lap in which Tokyo is laid, place = for whoever is at least so far in front: for all six, for the lead is only won in the last plain, and a quarter of a minute is what it takes to lay it unseen · front = seconds of the lens ahead of him, from, to = metres it stands away, low = how high, fov
 *  round = in the white the road under him goes round, nobody sees it: from so far past the flag, so many metres back (after that it bends) · patience = seconds the white waits for the street at most · clear = metres without traffic
 *  close = seconds in which the cut behind him shuts after that, word = seconds after that cut before anything is written · wide, high = the cut, metres */
export const RIDE_OUT = { lay: 0.5, place: 6, front: 1.2, from: 12, to: 7, low: 0.45, fov: 40, close: 0.9, word: 2, wide: 3.4, high: 7.5, round: [578, 28], patience: 5, clear: 190,
  within: { back: [6.6, 3.6], time: 3.2, high: 0.95, look: 0.62, fov: 50, ease: 0.7 } }; // the lens in the white: metres behind him, from, to, in what time, how high, where it looks, seconds in which it comes there
/** not first: two cuts. A lens that stands still, at metres past the flag, on the door as it closes, from before = seconds ahead of its first move; then, as it is shut, one low beside him: back, side, look = metres. left = he stands in the right half, the words are on the left */
export const TOO_LATE = { at: 306 /* in front of all six and of him, wherever they come to rest (stopsBy, REST, light.js) */, low: 0.45, up: 17, fov: 8, before: 0.1, back: 4.6, side: 1.5, over: 2.3, left: 3.1, near: 40 };
/** the same on a phone that is held upright: more round the door, and he stands in the middle, above the words */
const UPRIGHT = { ...TOO_LATE, up: 12, fov: 17, back: 6.2, over: 1.35, left: 1, near: 50 }, late1 = (c) => (c.aspect > 1 ? TOO_LATE : UPRIGHT);
/** which of the two it is, u = seconds until he stands: 0 his own, 1 the door, 2 beside him */
export const lateLens = (u) => (u > SHUT[0] + TOO_LATE.before ? 0 : u > SHUT[3] - 0.05 ? 1 : 2);
export const ARRIVES = { mode: 'roam', map: OUT.to.map, route: null, time: 'tokyo', weather: 'rain', car: 'vektor', bike: 'vektor', police: false, start: { map: OUT.to.map, s: OUT.to.s } };
/** should the other city be laid now? */
export const begins = (S, small) => !!S.light && !S.over && (S.done ? S.light.won : !small && S.lap === S.laps && S.end - S.d < S.len * RIDE_OUT.lay && S.pos <= RIDE_OUT.place);

const UP = new THREE.Vector3(0, 1, 0), P = new THREE.Vector3();
const WHITE = /* glsl */ `uniform float uK; void main(){ gl_FragColor = vec4(.93, .98, 1., uK); }`, SEEN = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }';
/** the floor of the white: height(q) = the road q metres ahead of him. A straight floor through both ends of the room, lifted until no part of the road looks out of it (a hand's width at most, or his wheels are gone) */
export const floorOf = (height, far) => { const y = height(0), slope = (height(far) - height(-far)) / (2 * far); let lift = 0; for (let i = -4; i <= 4; i++) { const q = (far * i) / 4; lift = Math.max(lift, height(q) - y - slope * q); } return { slope, lift: Math.min(0.14, lift + 0.03) }; };
/** h: scene, camera, player() = his machine, lay(cfg), ready(), drop(), cross(cfg), there() = the street can be drawn, hold() = the old picture stands until the new one is there, lens(f or null), said() = the page may write now */
export function createWayOut(h) {
  let room = null, cut = null, t = -1, waits = -1, late = 0; const at = {}, here = (S) => { // from the road, not from the machine: that one is moved only after this, and the road may just have gone back under him
    const c = h.camera.position; sample(main, wrap(S.d), at); room.position.set(at.x + Math.cos(at.h) * S.x, at.y, at.z + Math.sin(at.h) * S.x);
    const far = Math.max(36, c.distanceTo(room.position) + 6), turn = -at.h, f = floorOf((q) => { sample(main, wrap(S.d + q), at); return at.y; }, far); sample(main, wrap(S.d), at);
    room.position.y += f.lift; room.rotation.set(Math.atan(f.slope), turn, 0, 'YXZ'); room.scale.z = 2 * far; }; // the lens is always inside, where it was and where it will be
  const upright = (B, dt, all) => { const k = all ? 0 : Math.exp(-14 * dt); B.lean *= k; B.leanR *= k; B.phi *= k; B.r *= k; B.beta *= k; }; // nothing to lean on in the white, and none of the road's bends may be seen in him
  const make = () => {
    const g = new THREE.BoxGeometry(1, 1, 1); g.translate(0, 0.5, 0); room = new THREE.Mesh(g, new THREE.ShaderMaterial({ side: THREE.BackSide, transparent: true, depthWrite: false, uniforms: { uK: { value: 0 } }, vertexShader: SEEN, fragmentShader: WHITE })); room.scale.set(11, 11, 44); room.frustumCulled = false; room.name = 'white'; room.renderOrder = -5; // drawn before everything else that can be seen through, so his wall still shows
    cut = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).translate(0, 0.5, 0), new THREE.ShaderMaterial({ side: THREE.DoubleSide, transparent: true, depthWrite: false, uniforms: { uK: { value: 1 } }, vertexShader: SEEN, // white in the middle, a line of cold light round it
      fragmentShader: 'uniform float uK; varying vec2 vUv; void main(){ float e = min(min(vUv.x, 1. - vUv.x), (1. - vUv.y) * 2.2), a = smoothstep(0., .04, e); gl_FragColor = vec4(mix(vec3(.35, 1.5, 1.8), vec3(1.5, 1.65, 1.7), smoothstep(.03, .12, e)), a * uK); }' })); cut.visible = false; cut.name = 'cut'; h.scene.add(room, cut); room.visible = false;
  };
  const stop = () => { t = waits = -1; late = 0; seen.on = false; if (room) room.visible = cut.visible = false; h.lens(null); };
  /** in the white: from wherever the lens was when it had become white, one slow way nearer to him that never stops, on both sides of the change of worlds. It hangs on his machine, so nothing sways */
  const near = new THREE.Vector3(), aim = new THREE.Vector3(), seen = { t: 0, fov: 60, on: false }, from = (c) => { const R = h.player().root; seen.on = true; seen.fov = c.fov; near.copy(c.position).sub(R.position); aim.set(0, 0, -near.length()).applyQuaternion(c.quaternion).add(near).applyAxisAngle(UP, -R.rotation.y); near.applyAxisAngle(UP, -R.rotation.y); seen.t = 0; }, // both as they were in the last picture: before the road goes back under him, or the lens would come through him from the front
    within = (c) => { const R = h.player().root, W = RIDE_OUT.within; if (!seen.on) from(c);
    const k = 1 - Math.exp(-seen.t / W.ease), z = W.back[1] + (W.back[0] - W.back[1]) * Math.exp(-seen.t / W.time); P.set(near.x * (1 - k), near.y + (W.high - near.y) * k, near.z + (z - near.z) * k).applyAxisAngle(UP, R.rotation.y); c.position.copy(R.position).add(P); c.up.set(0, 1, 0); P.set(aim.x * (1 - k), aim.y + (W.look - aim.y) * k, aim.z * (1 - k)).applyAxisAngle(UP, R.rotation.y).add(R.position); c.lookAt(P); c.fov = seen.fov + (W.fov - seen.fov) * k; c.updateProjectionMatrix(); };
  const lens = (c) => { const p = h.player().root.position, k = Math.min(1, Math.max(0, t) / RIDE_OUT.front), d = RIDE_OUT.from + (RIDE_OUT.to - RIDE_OUT.from) * k * k * (3 - 2 * k), n = Math.sin(at.h), q = Math.cos(at.h); c.position.set(p.x + n * d + q * 0.9, p.y + RIDE_OUT.low, p.z - q * d + n * 0.9); c.up.set(0, 1, 0); c.lookAt(p.x, p.y + 1.15, p.z); c.fov = RIDE_OUT.fov; c.updateProjectionMatrix(); };
  const turn = new THREE.Quaternion(), rel = { p: new THREE.Vector3(), q: new THREE.Quaternion(), fov: 50 }, face = (s) => turn.setFromAxisAngle(UP, s * h.player().root.rotation.y);
  const keep = () => { const c = h.camera; rel.p.copy(c.position).sub(h.player().root.position).applyQuaternion(face(-1)); rel.q.copy(turn).multiply(c.quaternion); rel.fov = c.fov; if (rel.p.length() > 16) rel.p.setLength(16); };
  const same = (c) => { const p = h.player().root.position; c.position.copy(rel.p).applyQuaternion(face(1)).add(p); c.quaternion.copy(turn).multiply(rel.q); c.fov = rel.fov; c.updateProjectionMatrix(); }; // in the white over there: he may not jump in the picture
  const still = (c) => { const L = late1(c); sample(main, wrap(c0), at); const n = Math.sin(at.h), q = Math.cos(at.h); c.position.set(at.x, at.y + L.low, at.z); c.up.set(0, 1, 0); c.lookAt(at.x + n * 330, at.y + L.up, at.z - q * 330); c.fov = L.fov; c.updateProjectionMatrix(); }; let c0 = 0;
  const beside = (c) => { const p = h.player().root.position, n = Math.sin(at.h), q = Math.cos(at.h), L = late1(c); c.position.set(p.x - n * L.back + q * L.side, p.y + L.low, p.z + q * L.back + n * L.side); c.up.set(0, 1, 0); c.lookAt(p.x + n * 5 - q * L.left, p.y + L.over, p.z - q * 5 - n * L.left); c.fov = L.near; c.updateProjectionMatrix(); };
  return {
    stop, get t() { return t; }, /** seconds since he came out into the city, -1 = still in the white over there, null = neither */ get city() { return waits >= 0 ? -1 : t >= 0 ? t : null; },
    /** once a picture */
    step(S, dt, small, calm) {
      if (seen.on) seen.t += Math.min(dt, 0.05);
      if (t >= 0) { // through
        const was = t; t += dt; if (t < RIDE_OUT.front) upright(S.B, dt, true); const shut = Math.min(1, Math.max(0, t - RIDE_OUT.front) / RIDE_OUT.close); if (was < RIDE_OUT.front && t >= RIDE_OUT.front) h.lens(null);
        cut.visible = shut < 1; cut.scale.x = RIDE_OUT.wide * (1 - shut * shut); if (was < RIDE_OUT.front + RIDE_OUT.word && t >= RIDE_OUT.front + RIDE_OUT.word) h.said(); return;
      }
      if (waits >= 0) { // over there already, and still in the white, until the street stands
        waits += dt; S.d = OUT.to.s; S.B.V = OUT.to.V; S.cars = []; S.nextT = S.d + RIDE_OUT.clear; room.visible = true; room.scale.x = 4.4; /* the kerb is near */ here(S); upright(S.B, dt, true); if (waits < 0.15 || (!h.there() && waits < RIDE_OUT.patience)) return;
        waits = -1; t = 0; room.visible = false; sample(main, wrap(OUT.to.s), at); cut.position.set(at.x + Math.cos(at.h) * S.x, at.y, at.z + Math.sin(at.h) * S.x); cut.rotation.y = -at.h; cut.scale.set(RIDE_OUT.wide, RIDE_OUT.high, 1); cut.visible = true; h.lens(lens); h.hold(); return;
      }
      if (!S.light || !SCENE?.field) { if (room?.visible) room.visible = false; return; }
      if (begins(S, small)) h.lay(ARRIVES); else if (S.done && !S.light.won && S.doneT > 0.05 /* in the picture in which he crosses the line nobody has said yet who has won: the city was thrown away there and laid again in the white */) { h.drop(); if (!calm) { const k = Math.max(late, lateLens(Math.abs(S.B.V) < 3 ? 0 : until(S))); if (k !== late) { late = k; c0 = S.end + TOO_LATE.at; h.lens(k === 1 ? still : beside); } } }
      const O = S.light.out; if (!O) { if (room) room.visible = false; return; } if (!room) make();
      room.visible = true; room.scale.x = 11; room.material.uniforms.uK.value = O.white; room.material.depthWrite = O.white >= 1; /* full white: nothing beyond it is drawn over it */ if (O.white >= 1) upright(S.B, dt, O.since > 0.3); if (O.white >= 1 && !calm && !seen.on) from(h.camera); if (O.white >= 1 && O.past > RIDE_OUT.round[0]) S.d -= RIDE_OUT.round[1]; here(S); if (O.white >= 1 && !calm) h.lens(within);
      if (O.since < OUT.hold || !h.ready()) return;
      keep(); h.cross({ ...ARRIVES, light: S.light.me.id }); h.lens(calm ? same : within) /* the way nearer to him goes on over there */; waits = 0; sample(main, wrap(OUT.to.s), at); room.position.set(at.x + Math.cos(at.h) * S.x, at.y + 0.02, at.z + Math.sin(at.h) * S.x); room.rotation.y = -at.h; room.scale.x = 4.4; // the white is over there before he is
    },
    dispose() { if (!room) return; for (const m of [room, cut]) { m.removeFromParent(); m.geometry.dispose(); m.material.dispose(); } room = cut = null; },
  };
}
