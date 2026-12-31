// ONE TAKE, FROM THE FLAG INTO THE REAL CITY. Whoever is home first in the field rides at the open gate, through white, and is in Tokyo at night in the rain: no page, no black, no loading picture (rules: S.light.out, deeds.js; where to: OUT.to, light.js).
// The city is built in small slices while he rides the second lap, with the same tools as the next map of the free drive (render/world.js, prepare). It is ready long before the flag; if not, he rides on in the white until it is, at most OUT.wait seconds.
// White is a thing in the world and no lid on the picture: whatever is further than a few metres from him goes white, so the black rider and his wall are always there, and nothing of the change is seen behind it.
import * as THREE from 'three';
import { OUT } from './light.js';
import { useMap, sample, main, mapId, LAP_LENGTH, wrap } from './track/circuit.js';

/** clear: metres from him that stay clear of it, soft: metres over which it closes · bright: how white · opens: seconds in which the city comes out of it */
export const WHITE = { clear: 5.5, soft: 9, bright: 1.35, opens: 0.45, wide: 4.4 };
/** the first look at the city, from the front: seconds, how far ahead of him the lens goes (from, to), how high, and its angle · cut: the white cut in the street he came out of: metres behind him, wide, high, seconds until it is shut and until its edges are cold */
export const RAIN = { t: 1.2, veil: [0.35, 4], ahead: [12, 7], high: 0.45, side: 1.5, fov: 46, cut: { back: 2.5, w: 9, h: 6.5, shut: 0.9, cold: 2 } };
export function createWhite({ scene, camera }) {
  const own = { uK: { value: 0 }, uAt: { value: new THREE.Vector3() }, uFar: { value: WHITE.clear } };
  const look = (floor) => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: true, side: THREE.DoubleSide, uniforms: own, vertexShader: `varying vec3 vWp; void main(){ vec4 w = modelMatrix * vec4(position, 1.); vWp = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `uniform float uK, uFar; uniform vec3 uAt; varying vec3 vWp; void main(){ float d = distance(vWp.xz, uAt.xz), a = ${floor ? `smoothstep(uFar * .35, uFar + ${WHITE.soft.toFixed(1)}, d)` : '1.'}; gl_FragColor = vec4(vec3(.95, .98, 1.) * ${WHITE.bright.toFixed(2)}, a * uK); }` });
  const dome = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 12), look(false)), floor = new THREE.Mesh(new THREE.CircleGeometry(1, 40).rotateX(-Math.PI / 2), look(true)), g = new THREE.Group(); for (const m of [dome, floor]) { m.frustumCulled = false; m.renderOrder = 6; m.userData.now = true; g.add(m); } g.name = 'white'; g.scale.setScalar(1e-4); scene.add(g); let used = false;
  return {
    group: g,
    /** k: 0..1 how white · p: where he is, tilt: the road under him (rise a metre) and h: the way it goes */
    set(k, p, rise = 0, h = 0) { used ||= k > 0.002; g.visible = k > 0.002 || !used; g.scale.setScalar(k > 0.002 ? 1 : 1e-4); own.uK.value = Math.min(1, k); if (!p || k <= 0.002) return; own.uAt.value.copy(p); const c = camera.position, dx = c.x - p.x, dz = c.z - p.z, D = Math.hypot(dx, dz), R = D + 6; /* an egg just round the two of them, him and the lens: every kerb is outside of it */ dome.position.set(p.x + dx / 2, p.y, p.z + dz / 2); dome.rotation.y = Math.atan2(dx, dz); dome.scale.set(WHITE.wide, Math.max(WHITE.wide, c.y - p.y + 3), D / 2 + 2.6); floor.position.set(p.x, p.y + 0.03, p.z); floor.scale.set(R, 1, R); floor.rotation.set(Math.atan(rise), -h, 0, 'YXZ'); },
    dispose() { g.removeFromParent(); for (const m of [dome, floor]) { m.geometry.dispose(); m.material.dispose(); } },
  };
}

/** the cut he came out of: an upright sheet of white across the lane, its edges in his colour. It shuts from both sides and the edges cool */
function createCut(scene) {
  const K = RAIN.cut, u = { uW: { value: 1 }, uHot: { value: 1 }, uC: { value: new THREE.Color() } }, m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: u, vertexShader: 'varying vec2 vP; void main(){ vP = uv * 2. - 1.; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `uniform float uW, uHot; uniform vec3 uC; varying vec2 vP; void main(){ vec2 q = abs(vP) * vec2(${(K.w / 2 + 1.5).toFixed(2)}, ${(K.h / 2 + 1.5).toFixed(2)}), b = vec2(${(K.w / 2).toFixed(2)} * uW, ${(K.h / 2).toFixed(2)}), e = q - b; float d = length(max(e, 0.)) + min(max(e.x, e.y), 0.), inside = smoothstep(.03, -.03, d) * step(.004, uW), edge = exp(-abs(d) * 14.) * 2.4 + exp(-abs(d) * 2.6) * .35 * smoothstep(1.5, .6, d); gl_FragColor = vec4(vec3(.95, .98, 1.) * 1.5 * inside + mix(uC, vec3(1.), .35) * edge * uHot, 1.); }` }));
  m.frustumCulled = false; m.renderOrder = 5; m.scale.set(K.w + 3, K.h + 3, 1); const g = new THREE.Group(); g.add(m); g.name = 'cut'; m.userData.now = true; g.scale.setScalar(1e-4); /* it is there from the second lap on, no bigger than a dot: a thing nobody sees is not met by render/warm.js, and its shader would be made when it is wanted */ scene.add(g); let t = 0;
  return { stand(p, colour) { t = 0; g.visible = true; g.scale.setScalar(1); u.uC.value.set(colour); m.position.set(p.x, p.y + K.h / 2 - 0.2, p.z); m.rotation.y = -p.h; }, step(dt) { t += dt; const k = Math.min(1, t / K.shut); u.uW.value = 1 - k * k * (3 - 2 * k); u.uHot.value = Math.max(0, 1 - t / K.cold) ** 1.4; return (g.visible = t < K.cold); }, dispose() { g.removeFromParent(); m.geometry.dispose(); m.material.dispose(); } };
}

/** may it be built now? From the second lap on, and not for whoever has lost */
export const wanted = (S) => !!(S.light && S.end && mapId === 'field' && S.d > S.end - LAP_LENGTH - 40 && !(S.done && !S.light.won && S.doneT > 0.5)); // the rule that knows who has won speaks a moment after the flag
/** the settings he comes out with: the same machine in his own colour, on the open road */
export const outside = (cfg, S) => ({ ...cfg, mode: 'roam', map: OUT.to.map, route: null, light: S.light?.me.id || cfg.light, car: 'vektor', time: 'tokyo', weather: 'rain', start: { map: OUT.to.map, s: OUT.to.s } });
/** engine: { sim, world, warm, cfg(), set(cfg), landed(), emit } */
export function createWayOut({ sim, world, warm, cfg, set, landed, emit, full, fx, colour, there }) {
  let work = null, ready = false, white = null, open = 0, inside = false, cut = null, look = 9, veil = 0, edge = ''; const o = {}, P = new THREE.Vector3(), roadAt = () => sample(main, wrap(sim.S.d), o), me = () => { world.player()?.root.getWorldPosition(P); return P; };
  const slow = { n: 0, ms: 0, worst: 0, at: '', phase: 0, long: [] }, log = (ms, k, what) => { slow.n++; slow.ms += ms; slow.phase = k; if (ms > 20 && slow.long.length < 40) slow.long.push([Math.round(ms), `${k} ${what}`]); if (ms > slow.worst) { slow.worst = ms; slow.at = `${k} ${what}`; } }; // how long the slices took, for the tests
  const drop = () => { work?.drop(); work = null; ready = false; };
  function cross() {
    const S0 = sim.S, a = roadAt(), from = { x: a.x + Math.cos(a.h) * S0.x, y: a.y, z: a.z + Math.sin(a.h) * S0.x, h: a.h }, next = outside(cfg(), S0), line = colour(S0), w = work; work = null; ready = false;
    useMap(OUT.to.map); sim.configure(next); sim.reset(); const S = sim.S; S.x = 0; S.B.V = OUT.to.V; S.nextT = S.d + 150; S.chaseCd = Math.max(S.chaseCd, 90); set(next); const b = roadAt(); w.into(from, { x: b.x, y: b.y, z: b.z, h: b.h }); world.applyConfig(next); landed(); inside = true; open = 1; gates(false); veil = 0.001; edge = line; emit({ type: 'home', map: OUT.to.map });
  }
  const gates = (on) => { const R = world.place.kits?.races; if (R) R.group.visible = on; }; // the gates of the races on this street: nothing of a game stands in the first look at the city. They are back with the settings of another drive
  /** he is in the city already and still in the white: it opens when every street round him stands, and not before (RAIN.veil: seconds, at least and at most) */
  function unveil(dt) { veil += dt; if (veil < RAIN.veil[0] || (!there() && veil < RAIN.veil[1])) return; veil = 0; cut.stand(sample(main, wrap(sim.S.d - RAIN.cut.back), {}), edge); look = 0; if (full()) fx.photo = front; }
  /** the lens that rides ahead of him and looks back at the cut */
  const Q = new THREE.Vector3(), E = {}, end = () => { if (fx.photo === front) { fx.photo = null; world.snap(true); } };
  function front(cam) { const S = sim.S, k = Math.min(1, look / RAIN.t), far = RAIN.ahead[0] + (RAIN.ahead[1] - RAIN.ahead[0]) * k, a = sample(main, wrap(S.d + far), E), x = S.x + RAIN.side; me(); cam.position.set(a.x + Math.cos(a.h) * x, a.y + RAIN.high, a.z + Math.sin(a.h) * x); const j = Math.exp(-look * 2) * 0.05; cam.position.y += Math.sin(look * 71) * j; Q.set(P.x, P.y + 0.95 + Math.sin(look * 93) * j, P.z); cam.up.set(0, 1, 0); cam.lookAt(Q); cam.fov = RAIN.fov; cam.updateProjectionMatrix(); cam.updateMatrixWorld(); }
  return {
    /** once a picture */
    step(dt) {
      const S = sim.S, L = S.light; if (L) { inside = false; if (wanted(S)) { if (!white) { white = createWhite(world); cut = createCut(world.scene); } work ||= world.prepare(OUT.to.map); if (!ready) { warm.pieces(131072); ready = !!work(L.out?.white ? 14 : S.done ? 7 : 4, log, L.out?.white ? 1.4e6 : 7e5); } } else if (work) drop(); }
      const k = L?.out ? L.out.white : veil ? 1 : inside && open > 0 ? (open = Math.max(0, open - dt / (full() ? WHITE.opens : 0.4))) ** 1.5 : 0; if (white) { const r = k > 0.002 ? roadAt() : o; white.set(k, me(), r.g || 0, r.h || 0); }
      if (inside && veil) unveil(dt); else if (inside && look < RAIN.cut.cold) { look += dt; if (look >= RAIN.t) end(); cut.step(dt); }
      if (L?.out?.white >= 1 && L.out.since >= OUT.hold && ready) cross();
    },
    /** he has come out: true until another race or the garage */
    get outside() { return inside; }, get ready() { return ready; }, slow, home() { end(); look = 9; veil = 0; if (cut) cut.step(9); inside = false; open = 0; white?.set(0); drop(); },
    dispose() { end(); drop(); cut?.dispose(); white?.dispose(); },
  };
}
