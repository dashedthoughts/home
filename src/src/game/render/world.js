// The picture: builds the map in use once, then every frame puts the vehicles, lights, effects and camera where the sim says.
import { pass } from './tokyo/blocks.js';
import { flyPost } from './posts.js';
import * as THREE from 'three';
import { paths, main, sample, wrap, roofAt, LAP_LENGTH, LOOKOUT, FILE_SPOTS, BLOCKS, SCENE, mapId, flipped, linksOpen } from '../track/circuit.js';
import { ridesOf, coatsOf } from '../field.js';
import { foesOf } from '../last.js';
import { heavy } from '../ride.js';
import { COLOURS } from '../line.js';
import { createLightView, lightOf, othersOf, mineOf, coatOf as coatFor, LIGHT_WEIGHT, SEEN } from './light-view.js'; // the race of light
import { dulled } from './dress.js';
import { CARS, TRAIL, paintFor, GLOWS, TIMES, WEATHER, RIVALS, BRAWLERS, MODES, isPhone } from '../config.js';
import { helmetOf } from '../custom.js'; import { fetchHer, herHere } from './her.js'; import { fetchSuit, filed, spare, WHITE_SUIT } from './suit/read.js'; import { mineWears, theirWears } from './suit/who.js';
import { U, skyMaterial, roadUniforms, LAMP_H } from './lib.js';
import { airLies } from './air.js';
import { structBatch, box, mat as boxMat } from './batch.js';
import { lampAt, lampGap } from './track3d.js';
import { lampsNear } from './pass/lamps.js';
import { stand, tilt } from './stand.js';
import { BLOWS, LATE } from '../brawl.js';
import { shareOf, apart, over, meet, BACK } from './fight.js';
import { createPlace } from './place.js';
import { createVehicle, dressedAs, vehicleMaterial, dress, buildTow, shapes, machine, made, manOf, PATROL, SLOT } from './vehicles.js';
import { TIMES as SPELL, liftOf } from './afoot.js';
const FAR_Q = 0.5; // the far form: the one the rivals wear
import { cockpitOf, neonAt, seats } from './seats.js';
import { createGlows, createSmoke, createSparks, createSkids, createFlames, ground, fresh, createRibbon, createWall } from './fx.js';
import { createInk } from './ink.js';
import { createRain } from './rain.js';
import { createSun, standOf } from './sun.js';
import { beamAir, headOf } from './beam.js';
import { createNight } from './night.js';
import { createEnv } from './env.js';
import { createMovers } from './screen.js';
import { createPoliceView, COP_SHAPES } from './police.js';
import { createRaces } from './races.js';
import { startShot, burning } from './field/row.js'; // the start of a race of light
import { createHouses } from './safehouses.js';
import { createBusted } from './busted.js'; import { sendEarly } from './warm.js';
import { roomFor } from './shots.js';
import { shot } from '../opening.js';
import { place as stands, kept as inside_ } from '../takedown.js';
import { enters, placeOf } from '../entry.js';
import { squat } from './squat.js';
import { FLAT, JOINT, atHome, behind, seatFov, sight, FOLLOW, GLANCE, shiver, thrown, tremble, knock, dip, drift, lines, shutter, surface } from './lens.js';
import { createRush } from './rush.js';
import { pitchAt, heaveAt } from './stance.js';
import { ask, slices } from './shop.js';
import { createFleet, coatOf } from './road/fleet.js';
import { createEntrance } from './entrance.js';
import { wire } from './bikes/index.js';
import { motor } from './wipers.js';
import { FullScreenQuad } from 'three/examples/jsm/postprocessing/Pass.js';

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), lerp = (a, b, t) => a + (b - a) * t;
const ease = (r, dt) => 1 - Math.exp(-r * dt);
const col = (h) => new THREE.Color(h);
const NT = 20;
const RED = col('#ff1420'), WARM = col('#fff0d8'), AMBER = col('#ff9a1f'), BLUEF = col('#3d8dff'), HOT = col('#dcecff'), YEL = col('#ffd21a');

export function createWorld(renderer, cfg0, { lite = false, watch = false, place: laid = null } = {}) { // watch: nobody will drive here, so no cabin, no rivals, no police and no barriers
  const bare = lite || watch;
  let cfg = cfg0;
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(60, 1.7, 0.12, 4200);
  scene.matrixWorldAutoUpdate = false; // the lens, the wet road and the rear window look at the same scene: engine.js has its places worked out once for all three
  const hideInMirror = [];
  const add = (o, { mirror = true } = {}) => { scene.add(o); if (!mirror) hideInMirror.push(o); return o; };
  // ---- the place
  const skyMat = skyMaterial(), sky = add(new THREE.Mesh(new THREE.SphereGeometry(10, 32, 20), skyMat)); sky.frustumCulled = false; sky.renderOrder = -10; const env = createEnv(renderer, skyMat, U); // and the picture of it that lies in the paint (env.js)
  let place = laid || createPlace(mapId, lite, cfg.quality).now(); place.enter(scene); // place.js: the map itself, everything that stands still
  const sun = createSun({ renderer, scene, camera, U, place: () => place, me: () => me }); // its shadows (sun.js)
  const night = createNight(U); // and those of the lamps (night.js)
  const movers = createMovers(), stirs = !lite && !isPhone(); let cuts = 0, now = null; // movers: who drives, and where he was in the last picture (screen.js). cuts: how often the lens has jumped. now: the sim's state of this picture
  const races = bare ? null : createRaces(scene); // barriers, start and finish, and the gates of free drive
  const leaving = []; // the maps behind you, given back bit by bit

  // ---- moving things
  const glows = createGlows(260, { gain: 1 }), pools = createGlows(60, { gain: 1, flat: true }), smoke = createSmoke(lite ? 24 : 300), sparks = createSparks(lite ? 60 : 420), skids = createSkids(420), flames = createFlames(24), rain = createRain({ lite }), rush = bare ? null : createRush(isPhone() ? 200 : 1500), shades = createGlows(140, { flat: true, shade: true });
  for (const o of [glows, pools, shades, smoke, sparks, skids, flames]) add(o.mesh); add(rain.group); add(rain.spray); if (rush) add(rush.mesh, { mirror: false });
  /** what else stands on a map: its safe houses, and where you may drive freely the frames of its races. Built in steps with it, and handed over with it */
  function* company(P, free) { P.kits = {}; const K = (P.kits.houses = yield* houses.pack(P.id)); P.root.add(K.group); if (free && races) { yield; const R = (P.kits.races = yield* races.pack(P.id)); P.root.add(R.group); } }
  const settle = (P) => { if (P.kits?.houses) houses.take(P.kits.houses); if (P.kits?.races) races.take(P.kits.races); P.kits = null; };
  const ink = bare ? null : createInk({ wait: cfg.inked !== true, /* most people never ask for them, so most never fetch them */ enter: (m) => add(m, { mirror: false }) }); // the drawn effects (ink.js). Away from a drive, from the seat, or switched off, they are not there and the old ones do it all
  const houses = createHouses(scene, { glows, pools }); // the safe houses: a door in the wall, and a room behind it
  hideInMirror.push(shades.mesh, pools.mesh, smoke.mesh, skids.mesh, rain.group, rain.spray, sparks.mesh);
  const lit6 = bare ? null : createLightView({ scene, add, U, road: roadUniforms, camera, glows, pools, sparks, smoke, me: () => me, rivals: () => rivals, place: () => place, low: () => !like.mirror, white: () => ({ ready: slices(shapes('white', 1)), make: () => createVehicle('white', CARS.white.works, { q: 1 }) }), ripple: (i) => { const b = bands.find((q) => q.six && q.v && q.v === (i < 0 ? me : rivals[i])), p = me.root.position; b?.r.ripple(p.x, p.y + 0.6, p.z); }, phone: isPhone() });
  const litOf = (c) => lightOf(c) || (c.light && c.car === 'vektor') /* its machine is there before the race is (the switch in the garage) */, paintOf = () => (litOf(cfg) ? coatFor(mineOf(cfg)) : paintFor(cfg));
  let me = null;
  /** the cabins may still be on their way (seats.js). Till they are here the seat is not ready, as it is while its shaders are being built */
  const fetched = () => { if (gone || !(cabin = cockpitOf(renderer))) { if (!gone) seats(); return false; } cabin.sizeRear(mk); return true; };
  let cabinM = null; const inside = (ms = Infinity) => { if (!cabin && (bare || !fetched())) return false; if (!cabinM && !(sharpen(ms) /* the cabin takes its bonnet from the body: the near one */ && cabin.ready(me, CARS[cfg.car] ? cfg.car : 'wedge', ms))) return false; if (!cabinM) cabinM = [...cabin.precompile(me, CARS[cfg.car] ? cfg.car : 'wedge', paintOf())]; if (cabinM.length && cabinM.every((m) => renderer.properties.get(m).currentProgram?.isReady() ?? true)) cabinM = []; return !cabinM.length; }; // the seat is taken when its shaders are there. A paint that has left with its car has none any more
  let asked = 0; const sit = () => { if (inside()) return true; if (!cabin) return false; asked ||= performance.now(); if (performance.now() - asked < 450) return false; cabinM = []; return true; }; // some cards say they are ready very late, or never: whoever asks for the seat has it in half a second
  // The car in the garage: its far form at once, so the first picture waits for no body. The near form is made in slices behind the picture (sharpen) and takes its place in one frame, where it stands
  let fine = null;
  const lidOf = (c = cfg) => (litOf(c) ? mineWears(c) : helmetOf(c, CARS[c.car]?.bike)); // the helmet you have picked for your rider
  spare(lite || isPhone()); const suited = new Set(), suitFor = (car, lid, near, then) => { const k = car + lid + near; if (!filed(car, lid) || suited.has(k)) return; suited.add(k); fetchSuit(car === 'white' ? WHITE_SUIT : lid, near).then((ok) => { suited.delete(k); if (!gone) then(ok); }); }; // the riders of the machines of light come as files (suit/read.js). then: he is dressed anew, when they are here or did not come
  let herWay = false; const wantsHer = (c) => c.rider === 'woman' && !!CARS[c.car]?.bike && c.car !== 'vektor' && c.car !== 'white' /* its rider belongs to the machine */, herOn = () => { if (!wantsHer(cfg)) return false; if (herHere()) return true; if (!herWay) { herWay = true; fetchHer().then((ok) => { herWay = false; if (ok && !gone && wantsHer(cfg)) makePlayer(); }); } return false; }; // the woman rides as soon as she is here, till then he does
  function seat1(q) { const old = me; me = createVehicle(CARS[cfg.car] ? cfg.car : 'wedge', paintOf(), { q, lid: lidOf(), her: herOn() }); me.root.traverse((o) => { o.userData.now = true; }); if (old) { me.root.position.copy(old.root.position); me.root.quaternion.copy(old.root.quaternion); me.root.visible = old.root.visible; scene.remove(old.root); old.dispose(); wipeBands(); } add(me.root); wardrobe(); } // now: its shader does not queue (warm.js). It is the one the last car had, so a car picked in the garage is there in the next picture
  /** what you will have on in the world of light, and: fetch it, it will be wanted */
  const clothesThere = () => { const l = cfg.line || {}; return mineWears({ light: COLOURS[l.colour || 0].id, look: { suit: l.suit, helmet: l.helmet, rider: l.rider } }); }, soon = () => { const lid = clothesThere(); if (!bare && !dressedAs('vektor', lid, 1)) fetchSuit(lid, true); };
  function makePlayer() { const kind = CARS[cfg.car] ? cfg.car : 'wedge', lid = lidOf(), her = herOn(); if (!dressedAs(kind, lid, 1)) suitFor(kind, lid, true, (ok) => { if (cfg.car === kind && lidOf() === lid && (ok || me.due)) makePlayer(); }); const near = made(kind, 1, false, lid, her), keep = !near && me?.kind === kind && !!me.look; /* he only changes his clothes: until they are made he keeps the old ones on */ if (keep) me.paint(paintOf()); else seat1(near ? 1 : FAR_Q); if (near || (keep && !dressedAs(kind, lid, 1))) { fine = null; return; } const work = slices(shapes(kind, 1, false, lid, her)), car = cfg.car; fine = (ms) => { if (work(ms)) { if (car === cfg.car && lid === lidOf() && her === herOn()) { seat1(1); me.roof(!!(WEATHER[cfg.weather] || WEATHER.clear).rain); } return true; } return false; }; }
  /** the near form of the car you sit in, so many milliseconds at a time. True when it stands */
  const wardrobe = () => { if (!bare && litOf(cfg) && !me.due) fetchSuit('six-red.man'), fetchSuit('six-rose.woman', true); }; // what one can choose from, and what the others wear: on its way while he stands in the lobby
  const sharpen = (ms) => { if (!fine) return true; const f = fine; if (!f(ms)) return false; if (fine === f) fine = null; return true; };
  makePlayer();
  // ---- the seat: a cabin of its own, drawn over the world (cockpit.js)
  const sweep = motor(); // turns the wipers of your car, seen from the seat or from outside
  let cabin = bare ? null : cockpitOf(renderer), gone = false, came = 0; let seated = false, unit = 'kmh', radio = null;
  // The menu shows one car. All the others are made a little at a time behind it (stock, below), and whoever drives off sooner gets the rest at once: update
  // never draws a street with one of them missing. Each entry is called with the milliseconds it may take, and says true when it is done
  const later = [], sliced = slices, all = (f) => () => { f(); return true; };
  /** the form of your car that a crash folds, cut while you stand in the garage. True when it is there */
  const wreck = (ms = Infinity) => { const d = !lite && !isPhone() && me?.damage; if (!d) return true; const t0 = performance.now(); while (!d.cut) { if (d.prepare(ms === Infinity) || performance.now() - t0 >= ms) break; } return d.cut; };
  const makeLater = (ms = Infinity) => { const t0 = performance.now(); while (later.length) { if (!later[0](ms)) break; later.shift(); if (performance.now() - t0 >= ms) break; } return !later.length; };
  // the three of them, each in the car that belongs beside yours (racers.js). A car of another class picked in the garage changes theirs, a little at a time
  const rivals = []; let swap = false;
  const units = []; const field = (c = cfg) => (MODES[c.mode]?.brawl ? foesOf(c) : lightOf(c) ? othersOf(c) : RIVALS), rides = (r, c = cfg) => (MODES[c.mode]?.brawl ? r.car || '' : lightOf(c) ? (othersOf(c).includes(r) ? r.car : '') : ridesOf(c)[RIVALS.indexOf(r)] /* field.js: their own, or what you picked for them */); // a street fight has a field of its own, six of them, each on his bike. The last three are only built for it
  const wears = (r, c = cfg) => (lightOf(c) ? coatFor(r) : { ...(MODES[c.mode]?.brawl ? { body: r.body, stripe: r.stripe } : coatsOf(c)[RIVALS.indexOf(r)] /* another colour beside the same car in nearly the same one */), trim: '#111', flake: 0.5 }), ofSix = (c) => !!lightOf(c); // of the six in the race of light only the line is another
  const hire = (r, i) => { const car = rides(r), lid = lightOf(cfg) ? theirWears(cfg, r) : ''; if (car && !dressedAs(car, lid, 0.5)) suitFor(car, lid, false, () => { if (car === rides(r) && rivals[i]?.kind === car && lid === (lightOf(cfg) ? theirWears(cfg, r) : '')) hire(r, i); }); if (rivals[i]?.kind !== car) ask('car', car, 0.5, false); later.push(sliced(shapes(car, 0.5, false, lid)), all(() => { if (car !== rides(r) || (rivals[i]?.kind === car && rivals[i].lid === lid && !rivals[i].due && rivals[i].look === dressedAs(car, lid, 0.5))) return; const v = createVehicle(car, wears(r), { q: 0.5, lid }), old = rivals[i]; if (old) { scene.remove(old.root); old.dispose(); } v.root.visible = false; add(v.root); rivals[i] = v; })); };
  /** the patrol's riders (S.patrol): their machines are made with the field of a street fight, as many as come */
  const unit_ = (i) => { while (units.length <= i) { const v = createVehicle('bike', PATROL, { q: 0.5, police: true }); v.root.visible = false; add(v.root); units.push(v); } return units[i]; }, enlist = () => { if (!MODES[cfg.mode]?.brawl) return; later.push(sliced(shapes('bike', 0.5, true)), all(() => unit_(1)), all(() => manOf(0.5)), all(() => manOf(0.5, true)), all(() => manOf(1)), all(() => { if (me.bike) { me.lies(1); me.lies(-1); me.afoot(); } }), ...Array.from({ length: 8 }, (_, i) => all(() => { const v = i < 6 ? rivals[i] : units[i - 6]; if (v?.bike) { v.lies(1); v.lies(-1); } }))); }; /* how each of them lies on the road is worked out here, and not in the picture in which it falls */
  if (!bare) { field().forEach(hire); enlist(); }
  let ghost = null, tow = null;
  const road = createFleet({ many: NT, add, later, sliced }), fleet = road.all; // everybody else (road/fleet.js)
  // the ten case files: a yellow folder you can read from a long way off
  const fileG = (() => { // two covers standing a little open, a thick sheaf between them that shows on three sides, the tab, a label and an elastic band
    const b = structBatch(), B = b.at(0, 0), Y = [1, 0.56, 0.035], D = [0.62, 0.3, 0.012], W = [0.95, 0.92, 0.84], G = [0.5, 0.48, 0.44], K = [0.05, 0.045, 0.04], R = [0.85, 0.05, 0.03]; box(B, boxMat(0, -0.02, -0.12, 1.16, 0.84, 0.035), D); box(B, boxMat(-0.3, 0.46, -0.12, 0.46, 0.15, 0.035), Y); box(B, boxMat(0, -0.05, 0.12, 1.16, 0.78, 0.035), Y); box(B, boxMat(0, -0.425, 0, 1.16, 0.04, 0.27), D);
    for (let i = 0; i < 6; i++) box(B, boxMat(0.015 * (i % 3), 0.01 + 0.022 * ((i * 5) % 3), -0.085 + i * 0.034, 1.08, 0.8, 0.026), i % 2 ? G : W);
    for (const z of [0.142, -0.142]) { box(B, boxMat(-0.12, 0.08, z, 0.62, 0.3, 0.008), W); for (const y of [0.15, 0.08, 0.01]) box(B, boxMat(-0.14, y, z * 1.04, y > 0.1 ? 0.46 : 0.34, 0.03, 0.006), K); box(B, boxMat(0.4, -0.05, z, 0.05, 0.79, 0.012), R); } const g = b.meshes(null)[0].geometry, a = g.attributes.aC, n = g.attributes.normal, c = new Float32Array(a.count * 3); for (let i = 0; i < a.count; i++) { const l = 0.62 + 0.38 * Math.abs(n.getZ(i)) + 0.25 * Math.max(0, n.getY(i)); c.set([a.getX(i) * l, a.getY(i) * l, a.getZ(i) * l], i * 3); } g.setAttribute('color', new THREE.BufferAttribute(c, 3)); return g; })();
  const fileM = new THREE.MeshBasicMaterial({ vertexColors: true }); fileM.color.multiplyScalar(0.8); // read by its shape, not by glare: under the signs, over the road
  const files = new THREE.InstancedMesh(fileG, fileM, 16); files.frustumCulled = false; files.name = 'case file'; add(files);
  // ---- light and weather
  const lampK = { c: new THREE.Color(), env: new THREE.Vector4(1, 12, 0, 0) };
  let look = null, lookName = ''; const tc0 = new THREE.Color();
  function setTime(name, clearing = false) { // clearing: the rain stops for whoever gets to see the sun come up
    const T = TIMES[name] || TIMES.tokyo, k = skyMat.uniforms, rainy = cfg.weather === 'rain' && !clearing; look = T; lookName = name;
    sun.stale(); U.uFog.value.set(T.fog); U.uFogTop.value.set(T.fogTop); U.uAmb.value.set(T.amb); U.uGlowC.value.set(T.glow); U.uDay.value = T.day; U.uFogD.value = T.haze * (rainy ? 1.7 : 1);
    sunMax = T.light && !rainy ? 1 : 0; U.uSunC.value.setScalar(0); U.uSunL.value.setScalar(0); U.uSunD.value.set(...T.body).normalize(); sunAz = null; k.uLow.value = sunMax && !T.sun ? 1 : 0;
    T.win.forEach((h, i) => U.uWin.value[i].set(h));
    k.uZen.value.set(T.zenith); k.uHor.value.set(T.horizon); k.uBand.value.set(T.glow); k.uStars.value = rainy ? 0 : T.stars; k.uBody.value.set(...T.body); k.uBodyC.value.set(T.bodyColor).multiplyScalar(rainy ? 0.12 : 1); k.uSun.value = T.sun ? 1 : 0; if (T.cloud) { tc0.set(T.cloud); k.uCl.value.set(tc0.r, tc0.g, tc0.b, 1); } else k.uCl.value.w = 0;
  }
  // A low sun stands where the map wants it (sun.js) and stays there: if it went round, every shadow in town would go round with it. Only the garage and the last picture have a sky of their own
  let sunAz = null, sunUp = 1, sunMax = 0;
  function aimSun(S, dt, view) {
    if (!sunMax || !look?.light) return; const T = look.light;
    sunAz = view === 'showroom' && place.city.sunAt ? place.city.sunAt(S, view) : park && !look.sun ? Math.atan2(look.body[0], -look.body[2]) : standOf(place.id, lookName);
    const under = view !== 'showroom' && S.tunnel, snap = view === 'showroom' || cam.first; sunUp += ((under ? 0 : 1) - sunUp) * (snap ? 1 : Math.min(1, dt * 5)); // no sun in the tunnel
    U.uSunC.value.set(T.glint).multiplyScalar(T.shine * sunUp); U.uSunL.value.set(T.falls).multiplyScalar(T.power * (place.id === 'pass' ? Math.max(sunUp, U.uFxSun.value) : sunUp)); /* the galleries of the pass are open to one side: there the shadows themselves say where it gets in */
    const up = Math.tan(T.up * Math.PI / 180), k = skyMat.uniforms.uBody.value; k.set(Math.sin(sunAz), up, -Math.cos(sunAz), look.body[3]); U.uSunD.value.set(k.x, k.y, k.z).normalize(); // the disc, the glint and the shadows: one direction
  }
  function applyConfig(next) {
    const p = cfg, was = paintOf(); cfg = next; if (cfg.inked === true) ink?.fetch();
    if (!bare && (!!MODES[next.mode]?.brawl !== !!MODES[p.mode]?.brawl || field(next)[0] !== field(p)[0] || field().some((r) => rides(r, next) !== rides(r, p)) || (lightOf(next) && lightOf(p) && field(next).some((r) => theirWears(next, r) !== theirWears(p, r))))) { field().forEach(hire); enlist(); swap = later.length > 0; }
    if (!bare) field().forEach((r, i) => { const w = wears(r); if (rivals[i] && rivals[i].kind === rides(r) && (w.body !== (ofSix(p) && !ofSix(cfg) ? '' : wears(r, p).body) || (ofSix(cfg) && (!ofSix(p) || w.line !== wears(r, p).line)))) rivals[i].paint(w); });
    if (next.car !== p.car || lidOf(next) !== lidOf(p) || wantsHer(next) !== wantsHer(p) || (litOf(next) && mineOf(next).id) !== (litOf(p) && mineOf(p).id)) makePlayer(); else if (paintOf() !== was) me.paint(paintOf());
    setTime(next.time); const W = WEATHER[next.weather] || WEATHER.clear; unit = next.units || 'kmh'; U.uWet.value = W.wet; rain.mesh.visible = !!W.rain; me.roof(!!W.rain); // the open car puts its hard roof on
  }
  applyConfig(cfg);

  // ---- mirror for the wet road
  let mirror = null, soft = null, reach = 900; // soft: the mirror drawn long, as wet asphalt draws it: one pass up and down, so the road can read it smoothly
  const wipe = new FullScreenQuad(new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { t: { value: null }, h: { value: 0 } }, vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }',
    fragmentShader: 'uniform sampler2D t; uniform float h; varying vec2 vUv; void main(){ vec3 a = vec3(0.); float s = 0.; for (int i = -6; i < 7; i++) { float f = float(i), w = exp(-f * f * .07); vec3 q = textureLod(t, vUv + vec2(0., f * h), 0.).rgb; if (q.r + q.g + q.b >= 0.) a += min(q, vec3(6.)) * w; s += w; } gl_FragColor = vec4(a / s, 1.); }' })); const mCam = new THREE.PerspectiveCamera(); mCam.matrixAutoUpdate = true;
  const mp = new THREE.Vector3(), mn = new THREE.Vector3(0, 1, 0), v1 = new THREE.Vector3(), v2 = new THREE.Vector3(), v3 = new THREE.Vector3(), plane = new THREE.Plane(), clip = new THREE.Vector4(), qv = new THREE.Vector4(), rot = new THREE.Matrix4();
  const bias = new THREE.Matrix4().set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1);
  let mk = 0, lent = null; // lent: what the mirror was before the black glass of the other garage asked for a finer one
  let like = {}, dull = null, dullOf = null; const glass = () => like.mirror || (SCENE?.field && like.glass) || 0, holds = (k) => (k ? (k < 0.3 ? 0.75 : 1) : 0); // LOW has no mirror, but the floor of the light world is black glass and nothing without it: there it gets a small one, and the road looks into it fewer times (field/road.js)
  const DULL = new Set(['dark', 'rods', 'image', 'body', 'squares', 'cloud', 'sparks', 'clear', 'bolts', 'chips']), dulls = () => { if (dullOf !== place) { dullOf = place; dull = []; place.root.traverse((o) => { if (o.isMesh && DULL.has(o.name)) dull.push(o); }); } return dull; }; // in the small one only what shines: black masses in black glass are work for nothing
  function applyQuality(q) {
    sun.stale(); reach = q.reach; like = q; mk = glass(); lent = null; roadUniforms.uMirror.value = holds(mk); cabin?.sizeRear(q.mirror); rain.density(q.mirror ? 1 : 0.5); U.uAir.value = q.reach > 1000 ? 3 : q.mirror ? 2 : 1;
    if (!mk && mirror) { mirror.dispose(); soft.dispose(); mirror = soft = null; }
  }
  function sizeMirror(w, h) { if (!mk) return; const W = Math.max(64, Math.round(w * mk)), H = Math.max(64, Math.round(h * mk)); if (!mirror) { mirror = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: 4, resolveDepthBuffer: false }); /* a thin slanted light without it is a row of dashes, and the road draws each dash long */ soft = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, depthBuffer: false }); } else { mirror.setSize(W, H); soft.setSize(W, H); } wipe.material.uniforms.t.value = mirror.texture; wipe.material.uniforms.h.value = 2.6 / H; roadUniforms.tMirror.value = soft.texture; }
  const lend = (on) => { if (on === (lent !== null) && (on || mk === glass())) return; const w = on ? (mk >= 0.5 ? 0.7 : Math.max(mk, 0.35)) : glass(); lent = on ? mk : null; if (w === mk) return; mk = w; renderer.getDrawingBufferSize(size2); if (mk) sizeMirror(size2.x, size2.y); else { mirror?.dispose(); soft?.dispose(); mirror = soft = null; } roadUniforms.uMirror.value = holds(mk); }, size2 = new THREE.Vector2(); // the black glass of the other garage is a mirror on every machine
  const unseen = [];
  function renderMirror() {
    if (!mk || !mirror) return;
    // reflect the camera in the road under the car
    v1.copy(camera.position).sub(mp); const d = v1.dot(mn); if (d < 0.05) return;
    mCam.position.copy(camera.position).addScaledVector(mn, -2 * d);
    rot.extractRotation(camera.matrixWorld);
    v2.set(0, 0, -1).applyMatrix4(rot); v2.reflect(mn).add(mCam.position); v3.set(0, 1, 0).applyMatrix4(rot).reflect(mn); mCam.up.copy(v3); mCam.lookAt(v2);
    mCam.near = camera.near; mCam.far = camera.far; mCam.updateMatrixWorld(); mCam.projectionMatrix.copy(camera.projectionMatrix); mCam.projectionMatrix.elements[8] *= -1; // a mirror swaps left and right: a lens moved aside (the garage) is moved to the other side
    roadUniforms.uMirrorM.value.copy(bias).multiply(mCam.projectionMatrix).multiply(mCam.matrixWorldInverse);
    // cut away everything under the road
    plane.setFromNormalAndCoplanarPoint(mn, mp).applyMatrix4(mCam.matrixWorldInverse); clip.set(plane.normal.x, plane.normal.y, plane.normal.z, plane.constant);
    const pm = mCam.projectionMatrix, e = pm.elements; qv.set((Math.sign(clip.x) + e[8]) / e[0], (Math.sign(clip.y) + e[9]) / e[5], -1, (1 + e[10]) / e[14]); clip.multiplyScalar(2 / clip.dot(qv)); e[2] = clip.x; e[6] = clip.y; e[10] = clip.z + 1 - 0.003; e[14] = clip.w;
    const statics = place.statics; note(statics, was1); cull(mCam.position, Math.min(reach, 420));
    place.city.mirror?.(true, mCam.position); unseen.length = 0; for (const l of [hideInMirror, place.hideInMirror]) for (let i = 0; i < l.length; i++) unseen.push(l[i]); if (mk < 0.3) { const l = dulls(); for (let i = 0; i < l.length; i++) unseen.push(l[i]); for (const v of rivals) if (v.rare > 1) unseen.push(v.root); } note(unseen, was2); for (let i = 0; i < unseen.length; i++) unseen[i].visible = false;
    const rt = renderer.getRenderTarget(); roadUniforms.tMirror.value = mirror.texture; U.uPass.value = 1; renderer.setRenderTarget(mirror); renderer.clear(); renderer.render(scene, mCam); U.uPass.value = 0; // the yard knows the mirror's picture by this texture
    renderer.setRenderTarget(soft); wipe.render(renderer); roadUniforms.tMirror.value = soft.texture; renderer.setRenderTarget(rt);
    again(unseen, was2); unseen.length = 0; place.city.mirror?.(false); again(statics, was1);
  }
  function cull(p, R) { const l = place.statics; for (let i = 0; i < l.length; i++) { const s = l[i].geometry.boundingSphere, x = s.center.x - p.x, z = s.center.z - p.z, q = R + s.radius; l[i].visible = q > 0 && x * x + z * z < q * q; } }
  /** what is hidden for one picture and shown again after it, without a new list every time */
  const was1 = [], was2 = [], note = (l, w) => { for (let i = 0; i < l.length; i++) w[i] = l[i].visible; }, again = (l, w) => { for (let i = 0; i < l.length; i++) l[i].visible = w[i]; };

  // ---- placing
  const o = {}, o2 = {}, e = new THREE.Euler(0, 0, 0, 'YXZ'), W3 = new THREE.Vector3(), mI = new THREE.Matrix4(), qI = new THREE.Quaternion(), qF = new THREE.Quaternion(), one = new THREE.Vector3(1, 1, 1), tc = new THREE.Color();
  function seat(root, path, s, x, rel, lean = 0, lift = 0) {
    sample(path, s, o); return stand(root, o, x, rel, lean, lift);
  }
  const seam = { pi: 0, at: 0, x: 0 }; // where a side road meets the lap their slopes differ by a degree or two: the car tips over from one to the other, it does not snap
  /** knocked up onto two wheels or onto its nose (hits.js, jar): it turns about the wheels that stay down, so nothing sinks into the road */
  function tip(root, q, half, long, by = 1) { // by: from the seat you feel a third of it
    const r = (q.tipR || 0) * by, p = (q.tipP || 0) * by; if (!r && !p) return; root.rotation.z -= r; root.rotation.x += p; root.position.y += Math.sin(Math.abs(r)) * half + Math.max(Math.sin(Math.abs(p)) * long, Math.sin(Math.abs(p)) * long * 1.67 - 0.08); // the end that hangs out past the wheels stays above the road too
  }
  // The signs a car is really passing: the few strongest within 30 m, from the list the city was built with (place.city.signs). They colour the
  // paint, the inside of the car and the rain. Each fades in and out with distance, so none of them pops
  const near = Array.from({ length: 5 }, () => ({ p: null, e: 0 })), NONE = [];
  function signsBy(S, m, P, hd, sideL, sideR) {
    const at = place.signsAt; let all = 0; m.uSt.value = 0; for (const n of near) { n.p = null; n.e = 0; } if (!at) return false;
    const i = Math.floor(P.x / 32), j = Math.floor(P.z / 32), rx = Math.cos(hd), rz = Math.sin(hd); sideL?.setScalar(0); sideR?.setScalar(0);
    if (!S.tunnel) for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) for (const q of at.get((i + a) * 8192 + j + b) || NONE) {
      const dx = q.x - P.x, dz = q.z - P.z, dy = q.y - P.y; if (dy < -4 || dy > 9) continue; const D = dx * dx + dz * dz; if (D > 900) continue; all += Math.max(q.c[0], q.c[1], q.c[2]) * q.w * (1 - D / 900) ** 2;
      const e = Math.max(q.c[0], q.c[1], q.c[2]) * q.w * (1 - D / 900) / (1 + D / 60), u = dx * rx + dz * rz, side = u < 0 ? sideL : sideR; if (side) { side.r += q.c[0] * e; side.g += q.c[1] * e; side.b += q.c[2] * e; }
      const by = e * Math.exp(-((dx * rz - dz * rx) ** 2) / 160); let k = 4; if (by <= near[k].e) continue; const slot = near[4]; while (k > 0 && near[k - 1].e < by) { near[k] = near[k - 1]; k--; } near[k] = slot; slot.p = q; slot.e = by;
    }
    m.uSt.value = all / (all + 5);
    for (let k = 0; k < 4; k++) { const p = near[k].p, q = m.uSg.value[k], c = m.uSgC.value[k]; if (!p) { q.w = 0; c.setRGB(0, 0, 0); continue; } q.set(p.x, p.y + (p.lo + Math.min(p.hi, p.lo + 8)) / 2, p.z, Math.max(p.w, Math.min(6, p.hi - p.lo)) * 0.5); const cc = p.live ? p.live.color : p.c, g = p.live ? 0.6 : 1, D = Math.sqrt((p.x - P.x) ** 2 + (p.z - P.z) ** 2); c.setRGB(cc[0], cc[1], cc[2]).multiplyScalar(g * clamp((30 - D) / 12, 0, 1) * Math.min(1, (1 - near[4].e / near[k].e) * 2)); } // the fifth in line is about to take a place: whoever loses it has faded by then
    return true;
  }
  function light(v, path, s, x, S, studio = 0) {
    if (path.twin) { s = path.L - s; x = -x; path = path.twin; } // the lamps stand where they stand, whichever way you go
    const m = v.mat ? v.mat.uniforms : v.uniforms; sample(path, s, o2);
    m.uRp.value.set(o2.x, o2.y, o2.z); m.uRd.value.set(Math.sin(o2.h), -Math.cos(o2.h)); m.uRs.value.set(s, 0, o2.bl, lampGap(path)); m.uRc.value.copy(lampK.c); m.uEnv.value.copy(lampK.env); m.uEnv.value.w = studio || (mapId === 'field' ? 0.8 : 0); // on black glass under a dark sky nothing would lie in the paint: there long soft lights hang over whoever rides, as in the garage. 0.8 and not 1: vehicles.js, OUTLINE
    m.uLamp.value = lampK.env.z > 0.5 ? 0.85 : 0.16 + 1.25 * lampAt(path, s, x, 0.8, o2.wl, o2.wr); if (v.root && S) signsBy(S, m, v.root.position, -v.root.rotation.y, v === me ? NEL : null, v === me ? NER : null);
  }
  const BLACK = col('#ffffff'), shadow = (r, w, l, a = 0.86) => shades.add(r.position.x, r.position.y + 0.012, r.position.z, w, BLACK, a, l, -r.rotation.y, r.rotation.x, r.userData.roll || 0);
  // What puts a car on the road: a faint wide shade, a dark one no wider than the car, and nearly black under each tyre where it touches.
  function plant(v) {
    const R = v.root, w = v.bike ? 0.75 : v.W * 2; R.updateMatrixWorld(); night.add(R, v.bike ? 0.27 : v.W * 0.96, v.L, v.bike ? 1.45 : 1.16);
    if (v.bike) { const x = Math.sin((R.userData.roll || 0) - R.rotation.z) * 0.55, c = Math.cos(R.rotation.y), n = -Math.sin(R.rotation.y); shades.add(R.position.x + c * x, R.position.y + 0.012, R.position.z + n * x, 0.95 + Math.abs(x) * 1.6, BLACK, 0.62, v.L * 1.2, -R.rotation.y, R.rotation.x, R.userData.roll || 0); }
    else { shadow(R, w * 1.5, v.L * 1.24, 0.55); shadow(R, w * 1.2, v.L * 1.06, 0.95); shadow(R, w * 1.08, v.L * 1.02, 0.9); }
    for (const q of v.wheels) { W3.set(q.hub.position.x, 0.014, q.hub.position.z).applyMatrix4(R.matrixWorld); shades.add(W3.x, W3.y, W3.z, v.bike ? 0.46 : v.tw * 2.3, BLACK, (v.bike ? 0.9 : 1) * (v.tip ? clamp(1 - Math.abs(v.tip) * (q.front === v.tip > 0 ? 9 : 0), 0, 1) : 1), (v.bike ? q.r : v.wr) * (v.bike ? 2.6 : 2.1), -R.rotation.y, R.rotation.x, R.userData.roll || 0); }
  }
  let out = null; /** your own lamps, 1 = on .. 0 = out: nobody hides with the headlamps burning. Handed back as they were */
  function douse(k) {
    if (out && (k >= 1 || out.car !== me)) { out.m[SLOT.HEAD].w = out.head; out.m[SLOT.DRL].w = out.drl; out = null; } if (k >= 1) return;
    const m = me.mat.uniforms.uMt.value; out ||= { car: me, m, head: m[SLOT.HEAD].w, drl: m[SLOT.DRL].w }; m[SLOT.HEAD].w = Math.max(0.02, out.head * k); m[SLOT.DRL].w = Math.max(0.02, out.drl * k); m[SLOT.TAIL].w *= 0.05 + 0.95 * k;
  }
  const near22 = (p) => clamp(camera.position.distanceTo(p) / 22, 0.22, 1); // the glare of a lamp is in the eye, not on the car: from close by it stays round the lamp, and does not lie as milk over the whole wing
  function tails(v, k, near) { // tail lamps and head lamps as soft light
    if (v.mat.uniforms.uSee.value < 0.5) return; plant(v); if (v.dark) return; // it stands aside (below): no lamps in the air where it was, and no shadow
    { let a = 0, y = 0, z = 0; const T = v.lamps.tail; for (const p of T) { a += Math.abs(p[0]) / T.length; y += p[1] / T.length; z = Math.max(z, p[2]); } for (const s of v.bike ? [0] : [-1, 1]) { W3.set(a * s, y, z + 0.04).applyMatrix4(v.body.matrixWorld); glows.add(W3.x, W3.y, W3.z, 0.42 + 0.34 * k, v.hue_ || RED, 0.12 + 0.13 * k); } } // one small halo a side: the lamp itself burns, and the paint beside it keeps its colour
    if (near) { W3.set(0, 0.03, v.L / 2 + 0.55).applyMatrix4(v.root.matrixWorld); pools.add(W3.x, W3.y, W3.z, v.W * 2.9, v.hue_ || RED, 0.01 + 0.15 * k, 2.9, -v.root.rotation.y, v.root.rotation.x, v.root.userData.roll || 0); }
    if (v.lamps.halo !== 0) v1.set(0, 0, -1).transformDirection(v.body.matrixWorld); if (v.lamps.halo !== 0) for (const p of v.lamps.head) for (const s of v.bike ? [1] : [-1, 1]) { W3.set(p[0] * s, p[1], p[2]).applyMatrix4(v.body.matrixWorld); const see = clamp(0.12 + 1.6 * T3.copy(camera.position).sub(W3).normalize().dot(v1), 0, 1); W3.addScaledVector(T3, 0.1); /* in front of its glass as you see it, so it stays on the lens from every side */ if (see > 0) glows.add(W3.x, W3.y, W3.z, 1.5 * near22(W3), WARM, 0.3 * see * (v.lamps.halo ?? 1)); } // a lamp glares at whoever it shines at, not at whoever stands behind it
  }

  /** a courier wants a word: two quick flashes, white in front and amber behind, then a rest. With flashes turned off they just stay lit */
  function hail(v, still) { const t = clock % 1.6; if (!still && !(t < 0.22 || (t > 0.42 && t < 0.64))) return; for (const p of v.lamps.head) for (const s of v.bike ? [1] : [-1, 1]) { W3.set(p[0] * s, p[1], p[2] - 0.12).applyMatrix4(v.body.matrixWorld); glows.add(W3.x, W3.y, W3.z, 4.6, HOT, 0.9); } for (const p of v.lamps.tail) for (const s of v.bike ? [1] : [-1, 1]) { W3.set(p[0] * s, p[1], p[2] + 0.12).applyMatrix4(v.body.matrixWorld); glows.add(W3.x, W3.y, W3.z, 3.2, AMBER, 1.1); } W3.set(0, 0.05, -v.L / 2 - 7).applyMatrix4(v.root.matrixWorld); pools.add(W3.x, W3.y, W3.z, 7, WARM, 0.5, 16, -v.root.rotation.y, v.root.rotation.x, v.root.userData.roll || 0); }

  /** the exhaust on boost: a jet out of each pipe (fx.js, createFlames), a little of its light in the air, and on the road. blue: 1 nitrous, 0 fuel that burns late at a gear change */
  function flame(v, k, live, beads = true, blue = 1) {
    v.root.updateMatrixWorld(); const len = Math.min(1.6, k) * (live ? 0.9 + 0.2 * Math.sin(clock * 47 + v.L) * Math.sin(clock * 31) : 0.9), hue = blue > 0.5 ? BLUEF : AMBER;
    if (beads) { const way = v.lamps.blow; /* pipes that do not look straight back */ if (way) v1.set(way[0], way[1], way[2]); else v1.set(0, 0.03, 1); v1.transformDirection(v.body.matrixWorld); G3.set(0, 0, 1).transformDirection(v.root.matrixWorld).multiplyScalar(0.8 * clamp((v.speed_ ?? now.B.V) / 50, 0, 1)); let i = 0; for (const p of v.lamps.pipe) { W3.set(p[0], p[1], p[2] + 0.02).applyMatrix4(v.body.matrixWorld); const far = (v.bike ? 0.3 : 0.38) * len, high = W3.y - v.root.position.y - 0.06; flames.add(W3.x, W3.y, W3.z, v1.x, v1.y, v1.z, v1.y < -0.1 ? Math.max(0.1, Math.min(far, high / -v1.y)) : far, v.bike ? 0.05 : 0.07, blue, 1, ++i * 0.37 + v.L, G3.x, G3.y, G3.z); glows.add(W3.x + v1.x * 0.12, W3.y + v1.y * 0.12, W3.z + v1.z * 0.12, (v.bike ? 0.7 : 0.95) * len, hue, 0.45 / v.lamps.pipe.length); } }
    if (live) { W3.set(0, 0.03, v.L / 2 + 0.5).applyMatrix4(v.root.matrixWorld); pools.add(W3.x, W3.y, W3.z, 1.9, v.trail ? tc.set((v === me ? paintOf().line : '#8ff2ff') || '#ffffff') : hue, 0.1 * len, 2.7, -v.root.rotation.y, v.root.rotation.x, v.root.userData.roll || 0); }
  }

  /** how far a rival on two wheels leans: what the bend asks of him at his speed, and what he does to change sides */
  // ---- the fight (brawl.js has the rules, fight.js the pose): how a rider strikes, is thrown aside by a blow, and comes off
  const eased = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }, struckTurn = (v) => { const h = v.struck; if (!h) return 0; const e = clock - h.at; if (e > 0.62 || e < 0) { v.struck = null; return 0; } return h.side * h.k * eased(-0.03, 0.07, e) * (1 - eased(0.2, 0.62, e)); }; // it takes him at the moment it meets him
  const wobble = (v) => { const h = v.struck; if (!h) return 0; const e = clock - h.at; return h.side * h.k * (h.bike || 1) * (0.1 * eased(0, 0.1, e) + 0.11 * Math.sin(e * 21)) * (1 - eased(0.25, 0.62, e)); };
  /** how hard each kind throws the man (k) and shakes the machine under him (bike) · nudge: what the lens gets of it */
  const FORCE = { punch: { k: 0.8, bike: 0.7, nudge: 0.8 }, backhand: { k: 0.95, bike: 0.7, nudge: 0.95 }, kick: { k: 0.75, bike: 1.7, nudge: 1.2 }, bat: { k: 1.2, bike: 1, nudge: 1.4 }, chain: { k: 1, bike: 0.9, nudge: 1.15 }, baton: { k: 1, bike: 0.8, nudge: 1.1 } };
  /** How everybody on two wheels leans in this picture, before any of them is drawn: what the bend asks of each, and side by side never through one another. A blow brings the two shoulders to each other as well */
  let turnN = 0; const REACH = { side: 2.75, along: 1.9 }, yawOf = (r) => Math.atan2(r.vx, r.dir < 0 ? Math.min(-8, r.V) : Math.max(8, r.V)) + r.beta + r.yaw + (r.nose || 0);
  /** he has just been knocked out of the saddle: for the length of the contact picture he counts as still in it */
  const justOff = (b) => !!b?.foot && b.foot.phase === 'fly' && b.foot.t < 0.1;
  function sideBySide(S, dt) {
    turnN++; const B = S.B, rides = []; me.settled = turnN; if (!S.foot) me.leanWas = me.lean_; me.lean_ = me.bike ? (justOff({ foot: S.foot }) ? me.leanWas || 0 : S.light ? heavy(me, B.lean, dt, ...LIGHT_WEIGHT) : heavy(me, B.lean * (me.view.lean || 1), dt)) : 0; if (!me.bike) return; /* a long, wide one needs less of it for the same bend */
    if (S.brawl && !S.pi && ((!S.foot && !S.down) || justOff({ foot: S.foot }))) rides.push({ v: me, d: S.d, x: S.x, b: S.brawl });
    if (S.brawl) for (const o of fighters()) { if (!o.r || Math.abs(o.r.d - S.d) > 420) continue; o.v.settled = turnN; if (!o.b?.foot) o.v.leanWas = o.v.lean_; o.v.lean_ = justOff(o.b) ? o.v.leanWas || 0 : leanOf(o.v, o.r, dt); if ((justOff(o.b) || (!o.b?.foot && !(o.b?.down > 0))) && o.r.dir !== -1) rides.push({ v: o.v, d: o.r.d, x: o.r.x, b: o.b }); }
    if (S.light) { if (!S.down) rides.push({ v: me, d: S.d, x: S.x }); S.rivals.forEach((r, i) => { const v = rivals[i]; if (!v?.bike || r.gone || Math.abs(r.d - S.d) > 420) return; v.settled = turnN; v.lean_ = leanOf(v, r, dt); rides.push({ v, d: r.d, x: r.x }); }); }
    for (const o of rides) o.l = o.v.lean_; for (const o of rides) { const b = o.b; if (!(b?.t > 0)) continue; const K = BLOWS[b.kind] || BLOWS.punch, e = (b.dur || K.dur) - b.t, land = K.land + (o.v === me ? 0 : LATE), k = eased(0, land, e) * (1 - eased(land + 0.07, K.dur, e)); const T = k > 0 && foe(o.v, b), t = T && rides.find((q) => q.v === T.v); if (T) { o.v.lean_ = o.l += (b.side || 1) * over(b.kind) * k; if (t) { const [p, q] = meet(t.x - o.x, t.d - o.d, o.l, t.l, b.kind), gone = justOff(t.b); /* he is off already and leans as he leaned: the whole way is yours */ o.v.lean_ = o.l += (gone ? p - q : p) * k; if (!gone) t.v.lean_ = t.l += q * k; } } } for (let i = 0; i < rides.length; i++) for (let j = i + 1; j < rides.length; j++) { const p = rides[i], q = rides[j], along = Math.abs(p.d - q.d), dx = q.x - p.x; if (along > 2.4 || Math.abs(dx) > 2.6 || Math.abs(dx) < 0.05) continue; const w = 1 - eased(1.6, 2.4, along), [a, b] = apart(dx, p.l, q.l); p.v.lean_ += a * w; q.v.lean_ += b * w; }
  }
  /** where a rider's machine is in THIS picture, also when its turn to be drawn comes later: a matrix from the metres of the machine into the world */
  const GHOST = new THREE.Object3D(), GM = new THREE.Matrix4(); function placeNow(o) {
    if (o.v === me) { me.root.updateMatrixWorld(); return GM.copy(me.body.matrixWorld); } seat(GHOST, main, o.r.d, o.r.x, yawOf(o.r), (o.v.settled === turnN ? o.v.lean_ : o.v.leanNow || 0) + wobble(o.v)); GHOST.updateMatrix(); const f = o.v.body.parent; f.updateMatrix(); o.v.body.updateMatrix(); return GM.multiplyMatrices(GHOST.matrix, f.matrix).multiply(o.v.body.matrix);
  }
  /** The man a blow is meant for. The rules say who (at: 'YOU' or the rider, mark: his name); if they do not, it is the nearest on that side. Out of reach it is nobody, and the blow goes through the air */
  function foe(v, b) {
    const all = fighters(), own = all.find((o) => o.v === v); if (!own) return null; const D = (o) => (o.r ? o.r.d : now.d), X = (o) => (o.r ? o.r.x : now.x), side = b.side || 1, near = (o) => o && o.v !== v && (justOff(o.b) || (!o.b?.foot && !(o.b?.down > 0))) && !(o.v === me && (now.foot || now.down) && !justOff({ foot: now.foot })) && Math.abs(D(o) - D(own)) < REACH.along && Math.abs(X(o) - X(own)) < REACH.side && (X(o) - X(own)) * side > 0, named = b.at ?? b.mark;
    if (named) { const o = named === 'YOU' ? all[0] : all.find((q) => q.r && (q.r === named || q.r.id === (named.id ?? named))); return near(o) ? o : null; } let best = null, far = 9; for (const o of all) if (near(o)) { const g = Math.hypot(X(o) - X(own), D(o) - D(own)); if (g < far) { far = g; best = o; } } return best;
  }
  const AIMS = { punch: 'chest', backhand: 'head', kick: 'thigh', bat: 'chest', chain: 'chest', baton: 'chest' }, aimIn = (v, T, what, s, M) => { const m = T.v.mark(what, -s); W3.set(...m.p).applyMatrix4(M); v.body.worldToLocal(W3); return { p: [W3.x, W3.y, W3.z], r: m.r }; };
  /** what the fist, the boot or the thing in the hand is to reach on him, in the metres of the striker's own machine */
  function aimAt(v, b, f) {
    const T = (f.foe = foe(v, b)); if (!T) return null; v.root.updateMatrixWorld(); const M = placeNow(T), s = f.side, held = f.kind !== 'kick' && (T.v.struck?.guard || (T.b?.phase === 'hold' && !T.b.ripe && !(T.b.t > 0) && !b.hit)); if (held) { f.what = 'guard'; T.v.warded = clock; return aimIn(v, T, 'guard', s, M); }
    f.what = AIMS[f.kind] || 'chest'; let a = aimIn(v, T, f.what, s, M); if (f.what === 'head') { const m = v.mark('chest', s).p, g = Math.hypot(a.p[0] - m[0], a.p[1] - m[1], a.p[2] - m[2]); if (g > 0.9) { f.what = 'chest'; a = aimIn(v, T, 'chest', s, M); } } return a; // his helmet is too far away today: then the shoulder
  }
  /** how hard a bike is being slowed, 0..1: on the brakes its rider comes up from behind the screen. Bent over he stays down beside the tank. To be asked before v.speed_ is told the new speed */
  function slowing(v, V, dt) { if (dt > 0) { const to = V > 2 ? clamp((((v.speed_ ?? V) - V) / dt - 5) / 9, 0, 1) * (1 - 0.6 * Math.min(1, Math.abs(v.leanNow || 0))) : 0; v.slow_ = (v.slow_ || 0) + (to - (v.slow_ || 0)) * (1 - Math.exp(-dt * (to > (v.slow_ || 0) ? 8 : 4))); if (v.slow_ < 0.01) v.slow_ = 0; } return v.slow_ || 0; }
  /** he looks over his shoulder: once when he hears them, each a moment after the other, and again while they are on their way. Radians, 0 = down the road */
  function lookBack(v, b) { const q = now?.siren; if (!q || v === me || !b || b.phase !== 'far' || b.down) return 0; const own = (v.own_ ??= Math.random()), t = q.t - 0.5 - own * 1.6, side = own > 0.5 ? 1 : -1, u = t % (2.9 + own); return t < 0 ? 0 : side * 1.3 * eased(0, 0.3, u) * (1 - eased(0.95, 1.35, u)); }
  function pose(v, b, dt = 0, V = 0) {
    const look = lookBack(v, b);
    const sway = struckTurn(v), on = b && b.t > 0, cocked = !on && b?.phase === 'hold' && !(b.stun > 0), arm = (b && !b.down && !b.foot && !(v === me && (now?.foot || now?.down)) && b.weapon) || null; /* off the bike he has let go of it, whatever the rules still say */ if (b) armed(v, arm, b); else if (v.weapon) v.arm(null); if (arm) { if (on || cocked) v.hand = b.side || 1; else if (b.phase === 'close') v.hand = -(b.on || 1); } /* the hand on the side of the one he means */
    const show = arm && (b.phase === 'close' || b.phase === 'hold' || b.phase === 'blow') ? 1 : 0, ward = (v.ward = clamp((v.ward || 0) + (clock - (v.warded ?? -9) < 0.12 || (v.struck?.guard && clock - v.struck.at < 0.22) ? dt * 14 : -dt * 7), 0, 1)); v.show = dt > 0 ? (v.show || 0) + clamp(show - (v.show || 0), -dt * 4, dt * 4) : show; if (!on && !sway && !cocked && !ward && !look && !(arm && v.show > 0)) { const a = (v.air_ ||= {}); a.dt = dt; a.V = V; a.pull = 0; return null; }
    const f = (v.pose_ ||= {}); f.side = b?.side || 1; f.kind = b?.kind; f.look = look; const K = BLOWS[b?.kind] || BLOWS.punch, land = K.land + (v === me ? 0 : LATE), gone = on ? (b.dur || K.dur) - b.t : 0; f.u = cocked ? BACK * clamp(b.wait / 0.16, 0, 1) : on ? shareOf(b.kind, gone, land, b.dur || K.dur, b.phase === 'blow') : 1; /* he shows his arm before he strikes: brawl.js, hold. And when the rules say it lands, the fist is there */ if ((on || cocked) && arm && f.kind !== 'kick' && f.kind !== arm && f.kind !== 'backhand' && b.phase) f.kind = arm;
    f.sway = on && gone < land + 0.05 ? sway * 0.25 : sway; /* struck in the middle of his own blow he still brings it home */ f.dt = dt; f.V = V; f.hand = v.hand || 1; f.show = arm ? eased(0, 1, v.show) : 0; f.whirl = cocked && f.kind === 'chain' ? clock * 11 + 0.01 : 0; f.guard = eased(0, 1, ward);
    f.level = v === me ? me.leanNow : (v.lean_ || 0) + wobble(v); f.aim = on ? aimAt(v, b, f) : null; if (f.aim) f.last = f.aim; else if (on && b.hit && f.last) f.aim = f.last; if (!on) f.foe = f.last = null; /* the blow that puts him down meets him too: he is off his bike in the same instant */ f.hit = on && gone >= land + 0.012 ? (b.hit ? 1 : 0) : undefined;
    f.pull = f.whirl ? 0.7 : f.u > 0.27 && f.u < (f.hit ? 0.5 : 0.66) && f.kind === 'chain' ? (f.aim ? 2 + 4 * eased(0.29, 0.4, f.u) : 2) : 0; /* it cracks: at the end of the swing it is stretched out at him, whatever it was still catching up on */ f.man = f.kind === 'chain' && f.aim && f.u < 0.75 ? { p: f.aim.p, r: f.aim.r + 0.05 } : null; return f;
  }
  /** what he has in his hand has changed: he picked it up, took it from somebody, lost it in a fall, or it broke. Told by the state alone, so nobody has to tell the picture */
  const lost = [], loose = []; function armed(v, arm, b) {
    const was = v.weapon?.name || null; if (was === arm) return; if (cam.first) { v.arm(arm); return; } /* set down somewhere else: nothing falls out of his hand */ if (was) { v.weapon.updateWorldMatrix(true, false); lost.push({ v, name: was, at: clock, p: new THREE.Vector3().setFromMatrixPosition(v.weapon.matrixWorld), used: false }); }
    if (arm && !was) for (const o of fighters()) if (o.v !== v && o.v.weapon?.name === arm && o.b?.weapon !== arm && o.v.root.position.distanceTo(v.root.position) < 5) { o.v.weapon.updateMatrix(); v1.setFromMatrixPosition(mI.multiplyMatrices(placeNow(o), o.v.weapon.matrix)); v.arm(arm); v.hand = b.side || 1; v.take(v1, v.hand); o.v.arm(null); return; } // it is still in the other one's hand: his turn in this picture comes after
    if (arm) { v.arm(arm); const i = lost.findIndex((l) => l.name === arm && l.v !== v && clock - l.at < 0.3 && l.p.distanceTo(v.root.position) < 5); if (i >= 0) { v.hand = b.side || 1; v.take(lost[i].p, v.hand); lost.splice(i, 1); } else if (was) lost.pop(); return; } // out of another's hand into his
    for (const o of fighters()) if (o.v !== v && o.b?.weapon === was && o.v.weapon?.name !== was && o.v.root.position.distanceTo(v.root.position) < 5) { v.arm(null); return; } // somebody has it now: his turn comes in this same picture
    lost.pop(); letGo(v);
  }
  const fighters = () => [{ v: me, b: now?.brawl }, ...(now?.rivals || []).map((r, i) => ({ v: rivals[i], b: r.brawl, r })), ...(now?.patrol || []).map((r, i) => ({ v: units[i], b: r.brawl, r }))].filter((o) => o.v?.bike);
  /** it flies out of his hand, turns over, jumps once or twice and lies there for a while */
  function letGo(v) { const d = v.drop(); if (!d) return; add(d.mesh); if (loose.length > 7) { const m = loose.shift().mesh; m.removeFromParent(); if (m.name === 'chain') m.geometry.dispose(); } const V = Math.max(0, v.speed_ || 0); v1.set(0, 0, -1).transformDirection(v.root.matrixWorld); loose.push({ ...d, t: 0, vx: v1.x * V * 0.7 + rnd() * 3, vy: 1.8 + Math.random() * 1.6, vz: v1.z * V * 0.7 + rnd() * 3, y: v.root.position.y, ax: new THREE.Vector3(v1.z + rnd() * 0.5, rnd() * 0.4, -v1.x + rnd() * 0.5).normalize(), w: 9 + Math.random() * 7 }); }
  function falling(dt) {
    if (cam.first) for (const l of loose) l.t = 99;
    for (const l of loose) { l.t += dt; const m = l.mesh; m.visible = l.t < 9; if (!m.visible || !(dt > 0) || l.still) continue; const heap = l.name === 'chain'; l.vy -= 9.8 * dt; m.position.x += l.vx * dt; m.position.y += l.vy * dt; m.position.z += l.vz * dt; if (!heap) m.quaternion.premultiply(qI.setFromAxisAngle(l.ax, l.w * dt));
      v1.set(0, 1, 0).applyQuaternion(m.quaternion); const low = heap ? l.y : Math.min(m.position.y - 0.09 * v1.y, m.position.y + l.long * v1.y) - 0.03; if (low < l.y) { m.position.y += l.y - low; if (l.vy < 0) l.vy = l.vy < -1.6 ? -l.vy * 0.38 : 0; const k = Math.exp(-dt * (heap ? 9 : 3.2)); l.vx *= k; l.vz *= k; l.w *= Math.exp(-dt * 5); if (!heap) { qF.setFromUnitVectors(v1, v2.set(v1.x, 0, v1.z).normalize()); qI.identity().slerp(qF, 1 - Math.exp(-dt * 14)); m.quaternion.premultiply(qI); } if (Math.hypot(l.vx, l.vz) < 0.15 && l.t > 1) l.still = true; } }
    while (loose.length && loose[0].t > 9) { const m = loose.shift().mesh; m.removeFromParent(); if (m.name === 'chain') m.geometry.dispose(); } while (lost.length && clock - lost[0].at > 0.3) lost.shift();
  }
  /** off the bike (afoot.js): the machine lies where the rules say, the man is somewhere else on his own feet. F = the FOOT of the rules, u = how far into the lifting */
  /** how he and his machine stood in the last picture with him in the saddle */
  const lastSeen = (v) => { if (!v.bike || v.afoot_()?.on) return; const T = v.root; (v.seen_ ||= {}).l = clamp((T.userData.roll || 0) - T.rotation.z, -1.1, 1.1); v.seen_.y = -T.rotation.y; };
  function onFoot(v, F, path, dt, S, still, off = 0) { // off: on a side road the metres are counted from its own start
    const w = v.afoot(), side = F.side < 0 ? -1 : 1; if (!w.on) { w.on = true; w.l0 = v.seen_?.l || 0; w.y0 = v.seen_?.y; /* from where he was drawn last he and the machine go down */ w.yb = w.ym = undefined; w.k0 = clamp((w.l0 * side) / 1.38, -0.75, 0.9); w.reset(); w.spin = Math.max(4, F.V || 0); w.was = null; if (!w.root.parent) add(w.root); if (v.weapon) letGo(v); v.rider.visible = false; }
    const u = F.phase === 'mount' ? clamp(F.t / (F.dur || SPELL.mount), 0, 1) : 0, fly = F.phase === 'fly', k = fly ? w.k0 + (1 - w.k0) * eased(0, 0.34, F.t) : F.phase === 'mount' ? 1 - liftOf(u) : 1, hop = fly && !still ? 0.24 * Math.sin(Math.PI * clamp(F.t / 0.44, 0, 1)) + 0.09 * Math.sin(Math.PI * clamp((F.t - 0.44) / 0.24, 0, 1)) : 0;
    w.spin *= Math.exp(-dt * (fly ? 0.3 : 1.6)); v.pose(0, 0, 0, side * 0.42 * k, w.spin * dt); seat(v.root, path, F.bd + off, F.bx, F.bh || 0); const turn = (T, key, till) => { if (!fly || w.y0 == null) return; w[key] ??= (() => { const d = w.y0 + T.rotation.y, a = Math.atan2(Math.sin(d), Math.cos(d)); return Math.abs(a) < 1.2 ? a : 0; })(); T.rotation.y -= w[key] * (1 - eased(0.02, till, F.t)); }; turn(v.root, 'yb', 0.3); if (F.phase === 'mount') { w.root.position.copy(v.root.position); w.root.rotation.copy(v.root.rotation); w.root.userData.roll = v.root.userData.roll; } else seat(w.root, path, F.d + off, F.x, F.h || 0, fly ? w.l0 * (1 - eased(0.02, 0.32, F.t)) : 0); if (F.phase !== 'mount') turn(w.root, 'ym', 0.32);
    w.root.visible = true; v.lay(side, k, hop, fly && !still ? -0.3 * Math.sin(Math.PI * clamp(F.t / 0.4, 0, 1)) : 0); w.step(F, dt, side); w.root.updateMatrixWorld(); light(w, path, F.d + off, F.x, S);
    { const h = w.bones, a = h.root, c = Math.cos(w.root.rotation.y), n = -Math.sin(w.root.rotation.y), low = F.phase === 'slide' || F.phase === 'fly' || (F.phase === 'up' && a[1] < 0.4), x = w.root.position.x + c * a[0] - n * a[2], z = w.root.position.z + n * a[0] + c * a[2], up = clamp(1 - (F.y || 0) * 0.45, 0.25, 1); shades.add(x, w.root.position.y + 0.013, z, low ? 1.05 : 0.72, BLACK, (low ? 0.7 : 0.62) * up, low ? 1.7 : 0.72, -w.root.rotation.y, w.root.rotation.x, w.root.userData.roll || 0); if (F.phase === 'run') for (const L of h.leg) if (L.ball[1] < 0.12) { W3.set(L.ball[0], 0.014, L.ball[2] + 0.04).applyMatrix4(w.root.matrixWorld); shades.add(W3.x, W3.y, W3.z, 0.2, BLACK, 0.85 * (1 - L.ball[1] / 0.12), 0.42, -w.root.rotation.y, w.root.rotation.x, w.root.userData.roll || 0); } if (!lite && !isPhone()) night.add(w.root, 0.24, 0.5, low ? 0.4 : 1.75); }
    if (k > 0.3) { W3.set(side * 0.42 * k, 0, 0.02).applyMatrix4(mI.makeRotationY(v.root.rotation.y)); shades.add(v.root.position.x + W3.x, v.root.position.y - v.laid[2] + 0.012, v.root.position.z + W3.z, 1.0, BLACK, 0.8 * k * (hop > 0.02 ? 0.6 : 1), v.L * 0.98, -v.root.rotation.y, 0, v.root.userData.roll || 0); } // what lies flat shuts out the light under its whole length
    if (w.ph === 'fly' && F.phase === 'slide' && dt > 0) { W3.copy(w.root.position); const L = 0.1 + 0.42 * lampAt(path, F.d + off, F.x, 0.8, 7, 7), gx = Math.sin(o.h) * F.V, gz = -Math.cos(o.h) * F.V; for (let i = 0; i < 9; i++) smoke.emit(W3.x + rnd() * 0.7, W3.y + 0.12, W3.z + rnd() * 0.7, gx * 0.3 + rnd() * 2.6, 0.3 + Math.random() * 0.9, gz * 0.3 + rnd() * 2.6, 0.3, 1.9, 0.24, 0.6 + Math.random() * 0.5, L, L * 0.97, L * 0.92); if (tk.v === v) tk.hit = 1; } w.ph = F.phase; // he touches down
    // steel on the road: as long as it slides, from where it touches
    const at = v.root.position, go = w.was && dt > 0 ? Math.hypot(at.x - w.was.x, at.z - w.was.z) / dt : 0; if (go > 2 && go < 90 && k > 0.8 && hop < 0.05) { const n = Math.min(5, Math.ceil(go * dt * 14)), dx = (at.x - w.was.x) / dt, dz = (at.z - w.was.z) / dt; for (let i = 0; i < n; i++) { const p = Math.random() < 0.5 ? [side * 0.28, 0.86, -0.36] : [side * 0.24, 0.4, 0.1 + rnd() * 0.5]; W3.set(...v.onRoad(p)); W3.y = 0.03; v2.copy(W3); W3.set(v2.x, 0, v2.z); e.set(0, v.yaw_ = -(o.h + (F.bh || 0)), 0); W3.applyEuler(e).add(at); sparks.emit(W3.x, at.y + 0.04, W3.z, dx * (0.3 + 0.5 * Math.random()) + rnd() * 2.4, 0.5 + Math.random() * 2.6 * Math.min(1, go / 14), dz * (0.3 + 0.5 * Math.random()) + rnd() * 2.4, 0.2 + Math.random() * 0.4, at.y); } if (Math.random() < dt * 40) glows.add(W3.x, at.y + 0.08, W3.z, 0.9, sear(), 0.7); }
    w.was = (w.was || new THREE.Vector3()).copy(at);
  }
  const offFoot = (v) => { const w = v?.bike && v.afoot_?.(); if (!w?.on) return; w.on = false; w.root.visible = false; v.rider.visible = true; v.laid = null; };
  /** he is off: the machine lies on its side and slides ahead of him, and he slides after it on his side */
  function fall(v, r, dt) {
    const t = r.brawl?.down || 0; if (!(t > 0)) { if (v.off) { v.off = false; v.body.add(v.rider); v.rider.position.set(0, 0, 0); v.rider.rotation.set(0, 0, 0); } return; }
    const s = r.brawl.fell || r.brawl.side || 1, k = eased(0, 0.3, t); if (!v.off) { v.off = true; v.root.add(v.rider); }
    v.body.rotation.z = 0; v.root.rotateZ(-s * 1.38 * k); v.root.position.y += 0.1 * k; v.root.updateMatrixWorld();
    // where he lies, seen from the machine: undo its roll, go back along the road and lay him on his side
    const q = qI.setFromAxisAngle(v1.set(0, 0, 1), s * 1.38 * k); qF.setFromEuler(e.set(0, s * 1.5 * eased(0.1, 1.4, t), -s * 1.5 * k)); // on his side, turning slowly
    v2.set(0, 1 - 0.72 * k + 0.4 * Math.sin(Math.min(1, t / 0.42) * Math.PI), 0.1 + 0.6 * k + 5.2 * eased(0.05, 1.3, t)).sub(v1.set(0, 1, 0.1).applyQuaternion(qF)).applyQuaternion(q); v.rider.position.copy(v2); v.rider.quaternion.copy(q).multiply(qF);
    if (dt > 0 && r.V > 3) for (let i = 0; i < 3; i++) { v1.set(0, 0, -1).transformDirection(v.root.matrixWorld); W3.set(s * 0.45, 0.3, (Math.random() - 0.5) * 1.2).applyMatrix4(v.root.matrixWorld); sparks.emit(W3.x, v.root.position.y + 0.06, W3.z, v1.x * r.V * 0.6 + rnd() * 2, 0.8 + Math.random() * 2.4, v1.z * r.V * 0.6 + rnd() * 2, 0.25 + Math.random() * 0.4, v.root.position.y); }
  }
  /** The picture of a blow that landed, at the place where it met him: steel throws sparks and a short light, wood splinters, a fist and a boot knock the dust out of the leather. On a raised arm there is only a little dust */
  const hits = [], STEEL = { chain: 16, baton: 9 }; function contact(dt, still) {
    while (hits.length && clock - hits[0].at > 0.1) hits.shift(); for (const h of hits) {
      const v = h.v, e = clock - h.at; if (!v.root.visible && v !== me) continue; v.root.updateMatrixWorld(); const what = h.guard ? 'guard' : h.by?.pose_?.what || AIMS[h.kind] || 'chest', m = v.mark(what, -h.side); v2.set(h.side, 0, 0).transformDirection(v.body.matrixWorld); W3.set(...m.p).applyMatrix4(v.body.matrixWorld).addScaledVector(v2, -m.r);
      const steel = STEEL[h.kind] || 0, lit = 1 - e / 0.085; if (!still && !h.guard && lit > 0) { const k = lit * lit; v3.copy(camera.position).sub(W3).setLength(0.2).add(W3); /* a little before him, or his own shoulder hides it */ glows.add(v3.x, v3.y, v3.z, (steel ? 1.5 : h.kind === 'bat' ? 0.95 : 0.7) * (0.7 + 0.5 * (1 - lit)), steel ? sear() : WARM, (steel ? 1.7 : h.kind === 'bat' ? 1.3 : 1.05) * k); if (steel) glows.add(v3.x, v3.y, v3.z, 0.4, HOT, 1.4 * k); }
      if (!h.first || !(dt > 0)) continue; h.first = false; v1.set(0, 0, -1).transformDirection(v.root.matrixWorld); const V = (v.speed_ || 0) * 0.97, L = 0.2 + 0.55 * lampAt(main, now.d, now.x, 0.8, 7, 7), low = v.root.position.y, go = (a, b) => [v1.x * V - v2.x * a + rnd() * b, Math.random() * b * 0.7 + 0.25, v1.z * V - v2.z * a + rnd() * b];
      if (steel && !h.guard) for (let i = 0; i < steel; i++) { const q = go(1.5 * Math.random(), 6); sparks.emit(W3.x, W3.y, W3.z, q[0], q[1], q[2], 0.16 + Math.random() * 0.3, low); }
      if (h.kind === 'bat' && !h.guard) for (let i = 0; i < 7; i++) { const q = go(1.6 * Math.random(), 4); smoke.shard(1, W3.x, W3.y, W3.z, q[0], q[1] + 0.8, q[2], 0.05 + 0.05 * Math.random(), 0.7 + Math.random() * 0.5, 0.62, 0.42, 0.22); }
      const n = h.guard ? 2 : steel ? 3 : h.kind === 'kick' ? 7 : 5; for (let i = 0; i < n; i++) { const q = go(0.5, h.guard ? 0.9 : 1.9); smoke.emit(W3.x + rnd() * 0.05, W3.y + rnd() * 0.05, W3.z + rnd() * 0.05, q[0], q[1] * 0.8, q[2], h.guard ? 0.08 : 0.12, h.guard ? 0.6 : 1.05, h.guard ? 0.14 : 0.27, 0.24 + Math.random() * 0.2, L * 0.95, L * 0.9, L * 0.82); }
    } }
  /** a blow has landed: on = 'YOU' or the name of a rival, id = which of them it is about */
  function blow(ev, S) {
    const mine = ev.on === 'YOU', i = mine ? -1 : S.rivals.findIndex((r) => r.id === ev.id), v = mine ? me : i < 0 ? units[(S.patrol || NONE).findIndex((r) => r.id === ev.id)] : rivals[S.roam || S.duel ? S.rivals[i]?.idx : i], k = ev.hard ? 1 : 0.75; if (!v?.bike) return;
    const F = FORCE[ev.kind] || FORCE.punch, g = ev.guard ? 0.3 : 1; v.struck = { at: clock, side: ev.side || 1, k: k * F.k * g, bike: F.bike, guard: !!ev.guard }; hits.push({ v, side: ev.side || 1, kind: ev.kind, guard: !!ev.guard, at: clock, by: ev.by === 'YOU' ? me : rivals[S.rivals.findIndex((r) => r.name === ev.by)] || null, first: true });
    if (mine || ev.by === 'YOU') { cam.blowT = clock; cam.blow = (ev.side || 1) * k * F.nudge * g * (mine ? 1.1 : 0.75); }
  }
  /** the blue lamps of a patrol bike: left and right by turns, what they throw on the road, and in the air. With flashes turned off they burn steadily */
  function lampsOf(v, still) { const a = Math.floor(clock * 3.1) % 2, on = still || (clock * 12.4) % 1 < 0.6 ? 1 : 0.12, m = v.mat.uniforms.uMt.value, k = still ? 0.9 : 3.2; for (const s of [-1, 1]) { const lit = still ? 0.6 : (s < 0 ? a : 1 - a) * on; m[s < 0 ? SLOT.RED : SLOT.BLUE].w = 0.12 + k * lit; if (lit < 0.05) continue; for (const [x, y, z, r] of [[0.128, 1.392, 0.95, 1.5], [0.213, 0.955, -0.8, 1]]) { W3.set(x * s, y, z).applyMatrix4(v.body.matrixWorld); glows.add(W3.x, W3.y, W3.z, r, BLUEP, 0.55 * lit); } W3.set(s * 1.3, 0.03, 0.6).applyMatrix4(v.root.matrixWorld); if (!v.laid) pools.add(W3.x, v.root.position.y + 0.04, W3.z, 5, BLUEP, 0.22 * lit, 6, -v.root.rotation.y, v.root.rotation.x, v.root.userData.roll || 0); } }
  /** those who are still on their way (S.siren, patrol.js): nobody to be seen yet, only what their lamps throw past you on to the road and the walls, stronger as they come, and far back in the mirror a red and a blue spark */
  function coming(S, still) {
    const q = S.siren; if (!q || S.pi) return; const k = q.k, far = Math.max(15, 34 - 18 * k); sample(main, wrap(S.d - far), o2); const c = Math.cos(o2.h), n = Math.sin(o2.h);
    for (let i = 0; i < q.n; i++) { const x = (i ? 1 : -1) * 2.2; police?.guest({ d: 1 + i, x: o2.x + c * x, y: o2.y + 2.6, z: o2.z + n * x, k: (0.12 + 1.15 * k) * (q.n > 1 ? 0.7 : 1), turn: i * 2.6 }); }
    if (q.far > 330) return; sample(main, wrap(S.d - q.far), o2); const on = still ? 0.6 : (clock * 6.2) % 2 < 1 ? 1 : 0.1; for (const [s, C, a] of [[-1, REDP, on], [1, BLUEP, 1.1 - on]]) glows.add(o2.x + Math.cos(o2.h) * s * 0.9, o2.y + 1.3, o2.z + Math.sin(o2.h) * s * 0.9, 2 + q.far * 0.014, C, 0.8 * a * Math.min(1, (330 - q.far) / 80));
  }
  const REDP = col('#ff2030'), BLUEP = col('#2a5cff'); function leanOf(v, r, dt) { sample(main, wrap(r.d), o2); const V = Math.max(0, r.V); if (now?.light) { v.leanNow = lit6.lean(o2.k, V, r.vx || 0); return heavy(v, v.leanNow, dt, ...LIGHT_WEIGHT); } const to = r.dir < 0 ? 0 : clamp(Math.atan((o2.k * V * V) / 10) + clamp((r.vx || 0) * 0.07, -0.3, 0.3), -0.95, 0.95) * (v.view?.lean || 1); v.leanNow = (v.leanNow || 0) + (to - (v.leanNow || 0)) * (1 - Math.exp(-dt * 5)); return heavy(v, v.leanNow, dt); }
  /** THE LIGHT TRAILS (fx.js, createRibbon): above TRAIL.from the two electric machines draw their light out behind them, all of it from TRAIL.full on, and at once on nitrous. VEKTOR a standing wall that
   *  stays for three seconds, KURENAI the long red bands of its two tail lamps. Whoever rides one has it, the rivals too. Light only: nobody can touch it */
  const bands = []; const ribbonFor = (v) => { let b = bands.find((q) => q.v === v); const six = !!now?.light; if (b && b.six !== six) { b.v = null; b = null; } if (!b && (b = bands.find((q) => !q.v && !q.r.mesh.visible && q.six === six))) { b.v = v; b.k = 0; } if (!b) { bands.push((b = { v, k: 0, seen: false, six, r: six ? createWall(mk ? 112 : 84, !mk) : createRibbon() })); add(b.r.mesh); if (b.r.image) hideInMirror.push(b.r.image); } return b; };
  if (!bare) { ribbonFor(null); } // one is there from the start: its shader is ready before anybody is fast
  function trail(v, V, dt, full) {
    const arcs = v.trail === 'arcs', b = ribbonFor(v), to = now?.light ? (V > 2 ? 1 : 0) : full ? 1 : clamp((V - TRAIL.from) / (TRAIL.full - TRAIL.from), 0, 1); b.seen = true; b.k += clamp(to - b.k, -2.2 * dt, 3.5 * dt); if (b.k <= 0.002 && !b.r.mesh.visible) { b.r.update(null, null, tc.set(0), 99); return; }
    if (now?.light) { const i = rivals.indexOf(v); b.r.leads = lit6.leads(now, i); sample(main, wrap(i < 0 ? now.d : now.rivals[i].d), o2); b.r.tilt.set(Math.sin(o2.cam) * Math.cos(o2.h), Math.cos(o2.cam), Math.sin(o2.cam) * Math.sin(o2.h)); b.r.cuts(!!(now.light.hard || now.light.glitch)); if (v === me && now.down) { b.k = 0; lit6.colour(now, i, tc); b.r.update(null, null, tc, dt, 0, lit6.life(mk)); return; } } // his wall goes out with him, from where he was backwards
    const [x, y0, y1, z] = v.lamps.band; ends[0] = arcs ? x * 1.5 : 0.055; ends[1] = arcs ? y0 - 0.045 : 0.05; ends[2] = arcs ? y1 + 0.035 : y1 + 0.1; ends[3] = z; if (now?.light) { ends[1] = 0.03; ends[2] = lit6.wall.high; lit6.colour(now, rivals.indexOf(v), tc); b.r.all(lit6.left(now)); if (v !== me) lit6.blade(now, rivals.indexOf(v), b.r, v, dt); b.r.update(v.body.matrixWorld, ends, tc, dt, b.k, lit6.life(mk), lit6.grounded(now, rivals.indexOf(v)), lit6.wide(now, rivals.indexOf(v)), v === me); } else { tc.set(arcs ? '#ff1826' : (v === me ? paintOf().line : '#8ff2ff') || '#ffffff'); b.r.update(v.body.matrixWorld, ends, tc, dt, b.k, arcs ? 1.5 : 3.2, arcs ? 1 : 0); }
    if (b.r.mesh.visible && !now?.light /* a wall brings its own pool */) for (let i = 3, m = v === me ? 4 : 2; m > 0; i += 7, m--) { const p = b.r.row[i], q = b.r.row[i + 3]; if (q.t >= 1 || p.k < 0.05) break; const X = p.p[0] - q.p[0], Y = p.p[1] - q.p[1], Z = p.p[2] - q.p[2], l = Math.hypot(X, Z); if (l > 0.05) pools.add((p.p[0] + p.p[9]) / 2, (p.p[1] + p.p[10]) / 2 - ends[1] + 0.02, (p.p[2] + p.p[11]) / 2, arcs ? 2 : 3.4, tc, (arcs ? 0.16 : 0.3) * p.k * (1 - p.t), Math.max(3, l * 2.6), -Math.atan2(-X, -Z), Math.atan2(Y, l)); } // what it throws on the road
  }
  const ends = [0, 0, 0, 0];
  /** a rival in pieces: his wall goes out from where he was, backwards, and nothing new is laid */
  function put(v, r, i, dt) { const b = bands.find((q) => q.v === v); if (!b) return; b.seen = true; b.k = 0; if (r.gone > 0.3) { if (b.r.mesh.visible) b.r.update(null, null, tc.set(0), 99); return; } lit6.colour(now, i, tc); lit6.blade(now, i, b.r, v, dt); b.r.update(null, null, tc, dt, 0, lit6.life(mk), 1, lit6.wide(now, i)); }
  /** what hangs in the air fades whoever drives now, and its band is free again afterwards; a jump to another place takes all of it away at once */
  const fade = (dt) => { if (now?.light) lit6.thin(bands.filter((b) => b.six && b.v && b.r.mesh.visible).map((b) => b.r), dt); for (const b of bands) { if (!b.seen) { const m = b.r.uniforms; b.r.update(null, null, tc.copy(m.uLine.value), dt, 0, m.uStreak.value ? 1.5 : b.six ? lit6.life(mk) : 3.2, m.uStreak.value); b.v = null; } b.seen = false; } }, wipeBands = () => { for (const b of bands) { b.r.update(null, null, tc.set(0), 99); b.k = 0; } };
  let police = null, cops = [], arrest = null; /* the cut scene when they have you (busted.js) */ if (!bare) ask('car', ...COP_SHAPES[0]); if (!bare) later.push(...COP_SHAPES.slice(0, 1).map((a) => sliced(shapes(...a))), all(() => { police = createPoliceView({ add, hideInMirror, seat, light, tails, smoke, sparks, camera }); cops = police.duo; arrest = createBusted({ early: (o) => sendEarly(renderer)(o), low: cfg.quality === 'low', add, seat, light, plant, tails, offFoot, lampsOf, unit: (i) => (i < 0 ? null : unit_(i)), police, glows, pools, shades, camera, shift, fovFor, me: () => me, root: () => place.root }); }));

  // ---- camera state
  const cam = { yaw: 0, pitch: 0, fov: 60, dist: 6.4, look: 0, first: true, over: 0, want: 0, nose: 0, roll: 0, shake: 0, bob: 0, h: 2, nod: 0, joint: 0, jointT: 9, was: false, kickT: -9, side: 1 };
  { let first = true; Object.defineProperty(cam, 'first', { enumerable: true, get: () => first, set(v) { if (v && !first) cuts++; first = v; } }); } // a jump of the lens: the picture before it was of something else, and nothing may smear between the two
  let slowed = 1; const kick = { x: 0, y: 0, z: 0, r: 0, p: 0, vx: 0, vy: 0, vz: 0, vr: 0, vp: 0 }, fx_ = { full: true }; // a knock takes the lens with it for a moment: thrown the way the car was thrown, back on a spring
  let kept = null; const trav = { d: 0 }; let aspect = 1.7, clock = 0, flash = 0;
  const fovFor = (f) => (aspect < 1 ? clamp(2 * Math.atan(Math.tan((f * Math.PI) / 360) * Math.min(1.75, 1.15 / Math.pow(aspect, 0.72))) * (180 / Math.PI), f, 98) : aspect > 2 ? f * 0.94 : f);

  /** two of the bikes come in a way of their own (entrance.js, entry.js) */
  const enter = bare ? null : createEntrance({ add: (o) => add(o), renderer, scene, camera, U, glows, pools, shades, smoke, sparks, tails, plant, wire, small: isPhone(), fovFor: (f) => fovFor(f), zoom: () => zoomed });
  let zoomed = 1; if (enter && enters(cfg.car)) enter.prepare(me, true);

  /** the opening of a race: the lens goes over the grid (opening.js) */
  const LENS = {}, AT = new THREE.Vector3(), onRoad = (d, x, y, v) => { sample(main, wrap(d), o2); return v.set(o2.x + Math.cos(o2.h) * x, o2.y + y, o2.z + Math.sin(o2.h) * x); };
  /** THE SCENE OF A TAKEDOWN (takedown.js says where the lens stands): it is laid over your own view, which goes on under it, and it is a cut there and a cut back. T = the scene, takes = its clock */
  const tk = { of: null, v: null, hit: 0, him: { d: 0, x: 0 }, y: 0 }, TKL = {};
  const spotOver = (d, x, y, to) => { sample(main, wrap(d), o2); return to.set(o2.x + Math.cos(o2.h) * x, o2.y - Math.sin(o2.cam) * x + y, o2.z + Math.sin(o2.h) * x); };
  function takeShot(S, { T, takes }, dt) {
    const i = S.rivals.findIndex((r) => r.id === T.id), u = i < 0 ? (S.patrol || NONE).findIndex((r) => r.id === T.id) : -1, F = T.wreck ? S.foot : (S.rivals[i] || S.patrol?.[u])?.brawl.foot; if (!T.wreck && takes.back()) { if (tk.of) { tk.of = tk.v = null; cuts++; } return; } if (tk.of !== T) { tk.of = T; tk.v = T.wreck ? me : i >= 0 ? rivals[i] : units[u]; tk.hit = 0; cuts++; tk.him.d = T.at.d; tk.him.x = T.at.x; } if (F) { tk.him.d = F.d; tk.him.x = F.x; tk.y = F.phase === 'fly' ? (F.y || 0) : 0; }
    const L = stands(TKL, T.shot, takes.part(), tk.him, T.side, T.at, T.V, S.tunnel); if (aspect < 1) { L.d = tk.him.d + (L.d - tk.him.d) * 1.15; inside_(L); } // an upright phone sees less to the sides
    spotOver(L.d, L.x, L.y, camera.position); spotOver(L.td, L.tx, L.ty + tk.y * 0.45, AT); camera.up.set(0, 1, 0); camera.lookAt(AT); tk.hit *= Math.exp(-dt * 7); if (tk.hit > 0.01) { camera.rotateX(tk.hit * 0.02 * Math.sin(clock * 74)); camera.rotateZ(tk.hit * 0.016 * Math.sin(clock * 57)); }
    camera.fov = fovFor(L.fov); me.mat.uniforms.uFuzz.value = 0;
  }
  /** somebody comes off: sparks and pieces of his machine where it goes down, dust, and the lens leans over to him. k = how near, 1 beside you */
  function comesOff(ev, S, k) {
    const you = ev.who === 'YOU', i = S.rivals.findIndex((r) => r.id === ev.id), v = you ? me : rivals[i] || units[(S.patrol || NONE).findIndex((r) => r.id === ev.id)], R = you ? null : S.rivals[i] || S.patrol?.find((r) => r.id === ev.id); if (!v?.bike || (!you && (!v.root.visible || !R))) return;
    const path = you ? paths[S.pi] : main, s = you ? (S.pi ? S.bs : S.d) : R.d, x = you ? S.x : R.x, side = (ev.side || 1) < 0 ? -1 : 1, V = Math.max(4, Math.abs(ev.V ?? (R ? R.V : S.B.V))), hard = Math.min(1, V / 45) * k; spotAt(path, s, x + side * 0.35, 0.3, G3); ground.set(o); dirAt(0, side, N3); dirAt(1, 0, T3); U3.set(0, 0, 0);
    fan(Math.round((16 + 46 * hard) * (lite ? 0.4 : 1)), V * 0.9, 0.9 + 0.5 * hard, 0.55); if (fx_.full) { flash_.t = 0; flash_.k = 0.5 * hard; flash_.p.copy(G3); flash_.p.y += 0.2; }
    const L = 0.35 + 0.65 * lampAt(path, s, x, 0.8, 7, 7), C = v.mat.uniforms.uCol.value[SLOT.PAINT], bit = (kind, n, r, g, b, lo, hi) => { for (let j = 0; j < n; j++) { const f = V * (0.78 + 0.26 * Math.random()), a = side * (0.6 + 3.4 * Math.random()) + rnd() * 2.4; smoke.shard(kind, G3.x + rnd() * 0.5, G3.y + 0.1 + Math.random() * 0.5, G3.z + rnd() * 0.5, T3.x * f + N3.x * a * side, 1.4 + Math.random() * 3.2, T3.z * f + N3.z * a * side, lo + (hi - lo) * Math.random(), 1.6 + Math.random() * 1.8, r * L, g * L, b * L); } };
    bit(1, Math.round(3 + 5 * hard), C.r, C.g, C.b, 0.07, 0.24); bit(1, Math.round(2 + 4 * hard), 0.06, 0.06, 0.065, 0.06, 0.2); bit(1, 2, 0.4, 0.4, 0.42, 0.05, 0.1); bit(2, Math.round(4 + 10 * hard), 0.7, 0.82, 0.88, 0.03, 0.08); // his paint, black plastic, a lever, and the glass of a lamp
    for (let j = 0; j < 7; j++) smoke.emit(G3.x + rnd() * 0.8, G3.y - 0.1, G3.z + rnd() * 0.8, T3.x * V * 0.62 + rnd() * 1.6, 0.5 + Math.random(), T3.z * V * 0.62 + rnd() * 1.6, 0.4, 2.1, 0.32 * k, 0.7 + Math.random() * 0.5, 0.34 * L, 0.33 * L, 0.31 * L);
    if (fx_.full && (you || ev.by === 'YOU') && !tk.of?.cut) { cam.blowT = clock; cam.blow = side * (you ? 3.2 : 2.2); if (!you) { cam.offT = 0; cam.offS = side; } kick.vy -= you ? 1.5 : 0.7; kick.vp += you ? 0.35 : 0.15; const q = you ? 1.6 : 0.9; dirAt(0, side, N3); kick.vx += N3.x * q; kick.vz += N3.z * q; }
  }
  /** the start of a race of light: how strongly each of the row burns. All of it is given back when the lens is behind you */
  const DIMS = [SLOT.HEAD, SLOT.TAIL, SLOT.DRL, SLOT.LINE]; function dim(v, k) { if (!v) return; const m = v.mat.uniforms.uMt.value; if (k >= 1) { if (v.dimmed) { DIMS.forEach((q, i) => { m[q].w = v.dimmed[i]; }); v.dimmed = null; } v.dark = false; return; } v.dimmed ||= DIMS.map((q) => m[q].w); DIMS.forEach((q, i) => { m[q].w = v.dimmed[i] * Math.max(0.002, k); }); v.dark = k < 0.5; }
  let rowOn = false; function row(S, W) { if (!W?.light) { if (rowOn) { rowOn = false; dim(me, 1); rivals.forEach((v) => dim(v, 1)); } return; } rowOn = true; dim(me, burning(W.t, -1)); W.foes.forEach((r, i) => dim(rivals[S.rivals.indexOf(r)], burning(W.t, i))); }
  function gridShot(S, W) { (W.light ? startShot : shot)(W.t, W.foes, S, LENS); if (aspect < 1) { const L = LENS, k = L.wide ? 1 : 1.5; L.d = L.td + (L.d - L.td) * k; L.x = L.tx + (L.x - L.tx) * k; if (L.wide) L.tx = W.foes[0].x * 0.6; } /* an upright phone sees half as far to the sides: a step back */ onRoad(LENS.d, LENS.x, LENS.y, camera.position); onRoad(LENS.td, LENS.tx, LENS.ty, AT); camera.up.set(0, 1, 0); camera.lookAt(AT); camera.fov = fovFor(LENS.fov); cam.first = true; cam.shake = 0; me.mat.uniforms.uFuzz.value = 0; }

  /** THE LENS WHEN YOU ARE ON FOOT: it goes over from the bike to the man, stays behind him and a little above, and looks past him at the bike he has to get back to. Never through a barrier, and no roll in it */
  const Fp = new THREE.Vector3(), Fq = new THREE.Vector3(), Fo = {}, Fe = new THREE.Quaternion();
  function afterHim(S, dt, fx, path, s, road) {
    const F = S.foot, first = cam.first || !cam.fp, w = F ? me.afoot() : null, src = !F ? 'bike' : F.phase === 'mount' ? 'mount' : 'man', gap = (a) => Math.atan2(Math.sin(a), Math.cos(a)); if (first) { cam.fp = new THREE.Vector3(); cam.fo = new THREE.Vector3(); cam.walk = F ? 1 : 0; cam.fw = road; cam.fl = 0; cam.fs = src; } else if (F && !(cam.walk > 0)) { cam.fw = road; cam.fl = 0; cam.fs = src; cam.fo.set(0, 0, 0); } // a new fall knows nothing of the last one
    cam.walk = first ? cam.walk : clamp(cam.walk + (F ? dt / 0.7 : -dt / 0.65), 0, 1); const from = F && src === 'man' ? w.root.position : me.root.position; Fp.copy(from); if (src !== 'man') Fp.y -= me.laid?.[2] || 0;
    if (!first && cam.fs !== src) { cam.fo.add(cam.fp).sub(Fp); if (cam.fo.length() > 6) cam.fo.setLength(6); } cam.fs = src; cam.fp.copy(Fp); if (!first) cam.fo.multiplyScalar(Math.exp(-dt * 4.5)); Fp.add(cam.fo); // he is one point, the bike another: between the two it glides
    const bx = me.root.position.x - Fp.x, bz = me.root.position.z - Fp.z, left = Math.hypot(bx, bz), on = F && (F.phase === 'run' || F.phase === 'up'), near = F && (F.phase === 'mount' || (on && left < 3.6)), want = near ? road : on ? Math.atan2(bx, -bz) : F && F.phase !== 'mount' ? cam.fw + gap(road - cam.fw) : road;
    cam.fw += first ? gap(want - cam.fw) : clamp(gap(want - cam.fw) * ease(near ? 7 : on ? 3 : 2.2, dt), -dt * (near ? 4.4 : 2.6), dt * (near ? 4.4 : 2.6)); /* whichever way he came running: the last steps and the lifting are enough for the lens to come round behind the machine, and you ride off looking down the road */ cam.fl += ((on ? Math.min(left, 9) : 2) - cam.fl) * (first ? 1 : ease(2.5, dt));
    const D = 4.3, n = Math.sin(cam.fw), c = -Math.cos(cam.fw), out = 0.62; Fq.set(Fp.x - n * D - c * out, Fp.y + 1.95, Fp.z - c * D + n * out); // half a step to his right, so that he does not stand before his own bike
    sample(path, F ? F.d + s - S.d : s, Fo); const x = (Fq.x - Fo.x) * Math.cos(Fo.h) + (Fq.z - Fo.z) * Math.sin(Fo.h), X = clamp(x, -(Fo.wl - 0.7), Fo.wr - 0.7); Fq.x += (X - x) * Math.cos(Fo.h); Fq.z += (X - x) * Math.sin(Fo.h); if (S.tunnel) Fq.y = Math.min(Fq.y, Fp.y + 3.4);
    const k = eased(0, 1, cam.walk); Fe.copy(camera.quaternion); camera.up.set(0, 1, 0); v1.copy(camera.position); camera.position.copy(Fq); camera.lookAt(Fp.x + n * cam.fl * 0.55, Fp.y + 0.92, Fp.z + c * cam.fl * 0.55); camera.quaternion.slerpQuaternions(Fe, qF.copy(camera.quaternion), k); camera.position.lerpVectors(v1, Fq, k); cam.fov += (58 - cam.fov) * k * (first ? 1 : ease(4, dt));
  }
  /** From the seat and from over the tank a man beside you is out of the picture, and so is your own arm. So the rider looks at him: a little while he is there, right round for a blow, and he sits back for it. k = how far the lens has gone over to the eyes (the view over the tank) */
  function glance(S, dt, fx, seat = true) {
    const f = S.brawl; let want = 0; if (f && !S.pi && !S.foot && !S.down) { let far = 3.1; for (const o of fighters()) { if (!o.r || o.b?.foot || o.b?.down) continue; const dx = o.r.x - S.x, dd = o.r.d - S.d, g = Math.hypot(dx, dd * 0.8); if (Math.abs(dd) > 2.3 || g > far || Math.abs(dx) < 0.4) continue; far = g; const his = o.b?.mark === 'YOU' || o.b?.at === 'YOU'; want = Math.sign(dx) * (his && (o.b.phase === 'hold' || o.b.phase === 'blow') ? 0.42 : 0.26); } if (f.t > 0 && f.t / f.dur > 0.12) want = f.side * 0.45; }
    if (aspect < 1) want *= 1.25; const quick = f?.t > 0 || Math.abs(want) > 0.34; cam.peek = cam.first ? 0 : (cam.peek || 0) + (want - (cam.peek || 0)) * ease(quick ? 17 : 5, dt); const a = cam.peek; if (Math.abs(a) < 0.002) return; me.root.updateMatrixWorld(); v1.set(0, 0, 1).transformDirection(me.body.matrixWorld); v2.set(0, 1, 0).transformDirection(me.root.matrixWorld);
    if (seat) camera.position.addScaledVector(v1, 0.2 * Math.abs(a)); camera.quaternion.premultiply(qI.setFromAxisAngle(v2, -a));
  }
  /** and that arm, with what is in the hand: only it is drawn of you, out there beside the other man */
  function ownArm(S, on) {
    const f = me.pose_, b = S.brawl, busy = on && b?.t > 0 && f?.u < 1 && !S.down && !S.foot, leg = busy && f.kind === 'kick', o = me.self?.(busy ? f.side : 0, leg, camera.position); if (seated) cabin.hand(busy ? f.side : 0, leg); if (o && busy) for (const m of [o.limb, o.ware]) if (m.parent !== scene) add(m);
  }
  function chase(S, dt, fx) {
    const B = S.B, path = paths[S.pi], s = S.pi ? S.bs : S.d, mode = S.down || S.foot ? 'chase' : fx.cam, V = Math.abs(B.V);
    sample(path, path.closed ? s : clamp(s, 0, path.L), o);
    const hx = o.h, ahead = path.closed ? sample(path, s + sight(V), o2).h : sample(path, Math.min(path.L, s + sight(V)), o2).h;
    const into = clamp(Math.atan2(Math.sin(ahead - hx), Math.cos(ahead - hx)), -0.7, 0.7);
    sample(path, s, o);
    // a dip or a crest reaches the lens late and by half: that is what makes the car look as if it has springs
    cam.bob += ((fx.full ? (me.bike ? B.heave : heaveAt(B.heave, B.V)) * 0.5 : 0) - cam.bob) * (cam.first ? 1 : ease(5, dt));
    const px = me.root.position.x, py = me.root.position.y - (me.laid?.[2] || 0), pz = me.root.position.z;
    if (cam.first) { cam.yaw = hx; cam.pitch = Math.atan(o.g); cam.look = 0; }
    const gap = (a) => Math.atan2(Math.sin(a), Math.cos(a)), is = hx + B.phi * 0.8 + B.beta * 0.28, nose = hx + B.phi + B.beta;
    // Turned round in free drive: from this picture on the road is counted from its other end (sim.js, turnRound), and four fifths of the car's angle to it are another heading than they were a picture ago. By that much, 36 degrees, the lens
    // was flung round in the middle of the turn (the same when a car stands backwards and its angle goes from half a turn left to half a turn right). The car itself has not moved: so the lens stays where it stood too, and comes over. A car that was really set down another way takes the lens with it at once
    const leap = cam.first || Math.abs(gap(nose - cam.nose)) > 0.3 ? 0 : gap(is - cam.want); cam.over = cam.first ? 0 : (cam.over - (Math.abs(leap) > 0.5 ? leap : 0)) * Math.exp(-dt * 2.2); cam.want = is; cam.nose = nose; const want = is + cam.over;
    cam.yaw += gap(want - cam.yaw) * (cam.first ? 1 : ease(lite ? 9 : FOLLOW, dt)); // a little behind the car: its nose goes into the bend first, and a tap on a key turns the car and not the whole picture
    cam.pitch += (Math.atan(o.g) - cam.pitch) * (cam.first ? 1 : ease(5, dt));
    cam.look += (into * 0.36 - cam.look) * ease(3.2, dt);
    me.mat.uniforms.uFuzz.value = mode === 'bonnet' || mode === 'cockpit' ? 2 : me.spec?.calm ? 1 : 0; // close over your own paint a sharp grid of windows is noise, and so it is on a car of thin crests (calm)
    if (S.light && (mode === 'chase' || mode === 'far')) { if (fx.road) shift.y = fx.road; cam.shake = cam.bob = 0; lit6.lens(S, me, fx.back ? Object.assign(cam, { yaw: cam.yaw + Math.PI }) : cam, o, mode, dt, fx.full, fovFor); if (fx.back) cam.yaw -= Math.PI; cam.first = false; return; } // low, close and perfectly still
    if (B.boosting && !cam.was && fx.full && !S.light && !lite && clock - cam.kickT > 1.5) { cam.fov += 4; cam.kickT = clock; } cam.was = B.boosting; const since = clock - cam.kickT, push = fx.full && since < 1.6 ? (since / 0.17) * Math.exp(1 - since / 0.17) : 0; // the nitrous lights: one small punch, the car leaps away from the lens, and it catches up
    if (mode === 'cockpit' && seated) { // from the seat: the head leans away from the bend, looks into it, and into a slide
      const f = (fx.full ? seatFov(V) + (B.boosting ? 6 : 0) : 60) + (me.bike ? 4 : 0); cam.fov += (f - cam.fov) * (cam.first ? 1 : ease(4, dt)); if (fine) sharpen(Infinity); cabin.fit(me, CARS[cfg.car] ? cfg.car : 'wedge', paintOf());
      if (cam.first) { cam.slid = 0; cam.hitT = -9; } else if (clock - (cam.hitT ?? -9) > 0.4) cam.slid += clamp(clamp(B.beta, -0.8, 0.8) * 0.62 * Math.min(1, V / 12) - cam.slid, -dt * 2.2, dt * 2.2); // a driver looks into a slide; he does not spin his head round in a crash
      cabin.look(camera, me, B, cam.look * 0.9 - (cam.slid || 0), dt, { full: fx.full, shake: fx.full && !S.light ? S.shake : 0, buzz: fx.full && !S.light ? (S.kerb && V > 12 ? 0.012 : 0) + shiver(V, 0.35) : 0, first: cam.first, t: clock }); if (me.bike) glance(S, dt, fx);
      shaken(S, V, dt, fx, me.bike ? 0.8 : 0.6, push, true); cam.first = false; camera.fov = fovFor(cam.fov); knocked(dt, fx, 0.14); punched(fx, 0.5); return;
    }
    const bike = me.bike, far = mode === 'far' ? 1.38 : 1, lens = lite && !bike ? atHome(V) : behind(V, bike);
    cam.offT = cam.first ? 9 : (cam.offT ?? 9) + dt * Math.min(1, 0.4 + slowed); const off = fx.full && cam.offT < 1 && !fx.scene ? eased(0, 0.12, cam.offT) * (1 - eased(0.4, 1, cam.offT)) : 0; // somebody has just gone down beside you: the lens gives a little and comes back. It looks where you ride, always
    const distW = (lens.dist + (bike ? me.view.back : 0) + clamp(B.long / 17, -0.7, 0.8) * 1.1 + (B.boosting ? 0.35 : 0) + 2.7 * (S.tail || 0)) * far; // police right behind you: back and up, so you can see their roof lights
    cam.dist += (distW - cam.dist) * (cam.first ? 1 : ease(5, dt));
    const fovW = (fx.full ? lens.fov + (B.boosting ? thrown(lens.fov) : 0) : 60 + 8 * Math.min(1, V / FLAT)) + (mode === 'bonnet' ? 4 : 0) - (fx.full ? 7 * (S.deep || 0) : 0); // slow time: the lens closes in a little
    cam.fov += (fovW - cam.fov) * (cam.first ? 1 : ease(4, dt));
    const lifted = bike ? clamp((B.wheelie - 0.2) / 0.5, 0, 1) : 0, hW = (lens.h + (bike ? me.view.up : 0)) * (1 - 0.42 * lifted) + 0.75 * (S.tail || 0); /* on one wheel: from low down the road is seen under the front */ cam.h += (hW - cam.h) * (cam.first ? 1 : ease(4, dt)); // the lens sinks as you go faster, and the road rushes up
    cam.roll += (clamp(-B.lat / 17, -1, 1) * 0.038 - cam.roll) * ease(lite ? 5 : 3.2, dt);
    cam.shake = fx.full && !S.light ? S.shake : 0;
    const buzz = fx.full && !S.light ? (S.kerb && V > 12 ? 0.006 : 0) + shiver(V, lite ? 0.75 : 0.3) : 0, t = clock;
    const jx = (Math.sin(t * 61) + Math.sin(t * 37.3)) * (cam.shake * 0.1 + buzz * 0.6), jy = (Math.sin(t * 53.7) + Math.sin(t * 83)) * (cam.shake * 0.09 + buzz * 0.5);
    if (!fx.flag) cam.side = S.x > 0 ? 1 : -1; const to = cam.side, room = Math.min(0.85, Math.max(0, (to > 0 ? o.wl + S.x : o.wr - S.x) - 1.2) / 8), walk = (fx.flag || 0) * (2 - (fx.flag || 0)) * room * to; // over the finish line it walks round to the side of the road that was open as you crossed it
    const y = cam.yaw + (fx.back ? Math.PI : 0) + walk, sy = Math.sin(y), cy = -Math.cos(y), tp = Math.tan(cam.pitch);
    if (mode === 'bonnet') { // just ahead of the screen, over your own paint
      const l = bike ? me.view.hood[0] : me.kind === 'wedge' ? 1.2 : me.kind === 'vespera' ? 0.66 : 1.05, h = bike ? me.view.hood[1] : (me.kind === 'yoru' ? 1.1 : me.spec?.seat?.hood || 1.03) + 0.07; const hh = hx + B.phi + B.beta, up = l * Math.sin(me.root.rotation.x); // up: on a climb the bonnet rises ahead of the screen, and a lens that did not rise with it sank into the engine
      camera.position.set(px + Math.sin(hh) * l, py + up + h + jy * 0.4 + (fx.full ? (me.bike ? B.heave : heaveAt(B.heave, B.V)) + B.bump * 0.6 : 0), pz - Math.cos(hh) * l);
      camera.up.set(0, 1, 0); const ya = hh - B.beta * (bike ? 0 : 0.4) + cam.look * 0.8; /* the lens stands on the car and looks part of the way back to where it is going: in a slide the road stays in the picture */ camera.lookAt(px + Math.sin(ya) * 30, py + up + h - 0.9 + tp * 30, pz - Math.cos(ya) * 30); camera.rotateZ(cam.roll * 2.2 - (bike ? me.leanNow * 0.55 : 0)); if (bike) { const k = eased(0.27, 0.41, Math.abs(cam.peek || 0)); if (k > 0) { me.root.updateMatrixWorld(); v1.set(0, 1.42, 0.42).applyMatrix4(me.body.matrixWorld); camera.position.lerp(v1, k); } glance(S, dt, fx, false); }
    } else {
      const tall = lite && fx.frame, D = cam.dist + 0.9 * push * far + 1.3 * off, h = tall ? 1.35 : cam.h * (far > 1 ? 1.35 : 1); // on a phone the home page has a letterbox of sky to fill: low camera, the Tower over the roof
      let cy0 = py + h - tp * D * 0.8 + jy + cam.bob; if (S.tunnel) cy0 = Math.min(cy0, py + 4.4);
      cam.lift = cam.first ? lifted : (cam.lift || 0) + (lifted - (cam.lift || 0)) * ease(3, dt); const by = 1.5 * cam.lift * to; /* and a step to the side with more room: from straight behind the rider hides the wheel that is up */ camera.position.set(px - sy * D + (jx - by) * -cy, cy0, pz - cy * D + (jx - by) * sy);
      const ya = y + cam.look * (lite ? 1 : GLANCE), L = 14; camera.up.set(0, 1, 0); camera.lookAt(px + Math.sin(ya) * L * 1.0 - sy * 2 - by * 0.75 * cy, py + (tall ? 1.35 : 1.1) + tp * L + jy * 0.5 + cam.bob * 0.6, pz - Math.cos(ya) * L - cy * 2 + by * 0.75 * sy); camera.rotateZ(cam.roll - 0.012 * off * (cam.offS || 0)); if (S.foot || cam.walk > 0.001) afterHim(S, dt, fx, path, s, is); else cam.walk = 0;
    }
    if (!lite && fx.road && mode !== 'bonnet') shift.y = fx.road; shaken(S, V, dt, fx, bike ? 0.8 : 1, push); knocked(dt, fx, mode === 'bonnet' ? 0.3 : 1); punched(fx); cam.first = false; camera.fov = fovFor(cam.fov); if (lite && fx.frame) { camera.fov /= fx.frame.zoom; shift.x = fx.frame.x; shift.y = fx.frame.y; } else if (lite && aspect > 1.1) { shift.x = 0.21; shift.y = 0.02; } // the home page keeps its words on the left, so the car drives on the right (tall screens send their own frame)
  }
  /** the road in the lens (lens.js): a fine nod by speed and ground, a knock at every joint where the road has one, a dip under the brakes, and a shudder as the nitrous lights. It turns the lens by a line or two and
   *  moves it nowhere, and the smear knows nothing of turns, so the picture stays sharp. From the seat the head dips by itself (cockpit.js, look) */
  /** a blow, given or taken, kicks the lens over by a hand and lets it swing back */
  function punched(fx, k = 1) { const e = clock - (cam.blowT ?? -9); if (!fx.full || now?.light || e < 0 || e > 0.6) return; const a = cam.blow * k * Math.sin(e * 22) * Math.exp(-e * 9); camera.rotateZ(-a * 0.05); camera.rotateY(-a * 0.022); }
  function shaken(S, V, dt, fx, k, push, seat = false) {
    if (!fx.full || lite || fx.back || S.light) { cam.nod = 0; return; } const g = surface(S, SCENE), j = Math.floor((S.pi ? S.bs : S.d) / JOINT); if (j !== cam.joint) { cam.jointT = cam.first || Math.abs(j - cam.joint) > 1 ? 9 : 0; cam.joint = j; } else cam.jointT += dt;
    cam.nod = cam.first ? 0 : cam.nod + (dip(S.B.long) - cam.nod) * ease(8, dt); const t = clock, A = (tremble(V, g.rough) + 0.0014 * push) * k * (0.75 + 0.45 * Math.sin(t * 2.9) * Math.sin(t * 1.7));
    camera.rotateX(A * 0.75 * (Math.sin(t * 71) + Math.sin(t * 113 + 1)) + g.joints * k * knock(V, cam.jointT, g.rough) + (seat ? 0 : cam.nod)); camera.rotateZ(A * 0.4 * (Math.sin(t * 59) + Math.sin(t * 97)));
  }
  function knocked(dt, fx, k) {
    fx_.full = !!fx.full; if (!fx.full || cam.first || now?.light) { for (const q in kick) kick[q] = 0; return; } const n = Math.max(1, Math.ceil(dt * 120)), d = dt / n;
    for (let i = 0; i < n; i++) for (const q of ['x', 'y', 'z', 'r', 'p']) { const v = 'v' + q; kick[v] += (-95 * kick[q] - 13 * kick[v]) * d; kick[q] += kick[v] * d; }
    camera.position.x += kick.x * k; camera.position.y += Math.max(-0.25, kick.y) * k; camera.position.z += kick.z * k; camera.rotateZ(kick.r * Math.max(k, 0.4)); camera.rotateX(kick.p * Math.max(k, 0.4));
  }
  /** the same for the traffic. It stops behind a rider who lies in the road, and that is where the lens stands: he picked up his bike and looked at the inside of a van. Whatever of it is on the line from the lens to him steps aside. What runs beside him stays, however close: he can still hit it */
  const stepped = new WeakMap(), VISIBLE = (q) => q * q * (3 - 2 * q);
  function queue(dt, want) {
    const c = camera.position, to = cam.walk > 0 ? Fp : me.root.position, far = Math.hypot(to.x - c.x, to.z - c.z) || 1;
    for (const k in fleet) { const f = fleet[k]; if (!f?.n) continue; const M = f.im.instanceMatrix.array, W = f.g.W || 0.9, H = f.g.L / 2;
      for (let i = 0; i < f.n; i++) { const e = i * 16, ax = c.x - M[e + 12], az = c.z - M[e + 14], was = stepped.get(f.of[i]) ?? 1; if (was === 1 && (!want || ax * ax + az * az > 400)) continue; let near = 9;
        if (want && Math.abs(M[e + 13] - to.y) < 2.5) for (let j = 0; j < 7; j++) { const t = (j / 6) * Math.max(0, far - 1.5) / far, x = ax + (to.x - c.x) * t, z = az + (to.z - c.z) * t; near = Math.min(near, Math.hypot(Math.max(0, Math.abs(x * M[e] + z * M[e + 2]) - W), Math.max(0, Math.abs(x * M[e + 8] + z * M[e + 10]) - H))); }
        const goal = VISIBLE(clamp((near - 0.05) / 0.3, 0, 1)), now = want && dt > 0 && !cam.first ? was + clamp(goal - was, -dt * 7, dt * 4) : goal; stepped.set(f.of[i], now); const A = f.aI.array, a = i * 4 + 3; A[a] = (A[a] % 64) + 64 * Math.round((1 - now) * 15); } }
  }
  /** a car on your bumper, the police above all, stands between the lens and yours and hides both it and the road. It steps out of the picture while it does; its light on the road, its mark on the bottom edge and the mirrors still tell of it */
  function aside(dt, want) {
    const dx = me.root.position.x - camera.position.x, dz = me.root.position.z - camera.position.z, L = Math.hypot(dx, dz) || 1, fx = dx / L, fz = dz / L;
    const one = (v) => { const u = v.mat.uniforms.uSee; if (!v.root.visible) { u.value = 1; return; } let to = 1;
      if (want) { const x = v.root.position.x - camera.position.x, z = v.root.position.z - camera.position.z, along = x * fx + z * fz, side = Math.abs(x * fz - z * fx); if (along > -v.L / 2 && along < L - 1.5 && Math.abs(v.root.position.y - me.root.position.y) < 2.5) { const q = clamp((side - v.W - me.W * Math.max(0, along) / L + 0.1) / 0.65, 0, 1); to = now?.light ? +(q > 0.5) /* half a machine of light is a screen of dots: it is there or it is not */ : q * q * (3 - 2 * q); } }
      u.value = want && dt > 0 && !cam.first ? u.value + clamp(to - u.value, -dt * 7, dt * 4) : to; if (v.signs) for (const s of v.signs) s.visible = u.value > 0.5; };
    for (const v of rivals) if (v) one(v); for (const v of units) one(v); if (police) for (const v of police.all()) one(v);
    queue(dt, want);
  }
  /** a camera that looks at a point: used by the showroom and the closing shots */
  function orbitCam(p, az, el, dist, ty, fov, sx = 0, sy = 0) {
    camera.position.set(p.x + Math.sin(az) * Math.cos(el) * dist, p.y + ty + Math.sin(el) * dist, p.z - Math.cos(az) * Math.cos(el) * dist); camera.up.set(0, 1, 0); camera.lookAt(p.x, p.y + ty, p.z);
    camera.fov = fovFor(fov); shift.x = sx; shift.y = sy; // a shifted lens puts the car beside the panels without moving the camera
  }

  // ---------------------------------------------------------------- per frame
  const shift = { x: 0, y: 0 };
  let park = null; // the showroom or a closing shot: { at, kind, t }
  function district(S, dt) {
    const D = place.districts, d = S.tunnel ? (S.pi ? S.district : 'tunnel') : D[S.district].bare || S.district, k = dt > 0 ? ease(2.5, dt) : 1, E = D[d].env;
    lampK.c.lerp(U.uDark.value.w > 0 ? dulled(tc.copy(place.LAMPC[d]), U.uDark.value.w) : place.LAMPC[d], k); lampK.env.x += (E[0] - lampK.env.x) * k; lampK.env.y += (E[1] - lampK.env.y) * k; lampK.env.z = S.tunnel ? 1 : 0;
  }

  function update(sim, dt, fx) {
    RUSH.on = !!fx.full && !fx.photo && !fx.sweep && !fx.peek && sim.mode === 'play'; RUSH.blur = cfg.blur !== false;
    if (fine) sharpen(fx.view === 'showroom' ? (me.look ? Math.min(40, dt * 400) /* somebody has just picked his clothes and looks at him */ : 0) : 3); // on a page with no garage behind it nobody else asks for the near form
    const S = (now = sim.S); movers.begin(); place.whole(fx.view !== 'showroom', !fx.peek); clock += dt; U.uTime.value += dt; slowed = fx.pace ?? 1; aimSun(S, dt, fx.view); if (place.cones) place.cones.visible = !!S.wetNow; place.tick(dt, clock, S, !fx.full, camera, park || fx.view === 'showroom' ? 2600 : reach, fx.view === 'showroom'); place.beacons.material.uniforms.uGain.value = 1 + 0.5 * Math.sin(clock * 2.2);
    if (leaving.length && leaving[0].free(5, place)) leaving.shift();
    if (place.shut.length && place.shut[0].visible === linksOpen) for (const m of place.shut) m.visible = !linksOpen; // the barriers across the slip roads
    races?.update(S, sim.mode === 'play');
    glows.begin(); flames.begin(!!kept); pools.begin(); shades.begin(); night.begin(); houses.update(S, sim.mode === 'play' && S.roam ? sim.den : null, clock, camera, !fx.full);
    if (later.length && fx.view !== 'showroom' && !fx.peek) makeLater(); else if (swap) swap = !makeLater(4); // peek: only a look at where the drive will start (engine.js)
    if (fx.view === 'showroom') { row(null, null); /* whoever left in the opening of a race of light gets his lamps back */ lit6?.stop(); seated = false; me.wipe(0); aside(0, false); showroom(dt, fx); finish(dt); return; }
    if (park) { seated = false; aside(0, false); closing(sim, dt, fx); finish(dt); return; }
    roadUniforms.uRush.value = lines(S.B.V, fx.smears || 0);
    district(S, dt); { const race = !place.race || (sim.mode === 'play' && !S.roam && !S.route?.back); roadUniforms.uRace.value = race ? 1 : 0; if (place.race) place.race.visible = race; } // kerbs and arrows come out for a race; an ordinary night has neither
    const B = S.B, path = paths[S.pi], s = S.pi ? S.bs : S.d, play = sim.mode === 'play', comes = !!enter?.on && !fx.peek; if (enter && !fx.peek) enter.after(dt, Math.abs(B.V));
    // the hero car
    { const was = seated; seated = play && !comes && !fx.photo && fx.cam === 'cockpit' && !fx.sweep && !S.down && !S.foot && S.house?.phase !== 'held' && sit(); /* off the bike there is no seat to look from */ if (!seated && fx.cam !== 'cockpit') asked = 0; if (was !== seated) cam.first = true; } me.root.visible = !!fx.photo || (!seated && !(play && me.bike && fx.cam === 'bonnet' && !fx.sweep && !S.down && !S.foot)); { const hood = play && me.bike && !seated && fx.cam === 'bonnet' && !fx.photo && !fx.sweep && !S.down && !S.foot; if (me.bike && !S.foot) me.rider.visible = !hood; if (hood && Math.abs(cam.peek || 0) > 0.36) me.root.visible = true; } // the lens goes back to the eyes for a blow: then your own machine is there too, and of you the arm (ownArm)
    sideBySide(S, dt); me.leanNow = me.bike ? me.lean_ + wobble(me) : 0; // the sim leans the bike: the lean leads the turn
    if (S.foot) lastSeen(me); seat(me.root, path, comes ? s - enter.behind() : s, S.x, B.phi + B.beta, me.bike ? me.leanNow : 0, S.light ? lit6.lift(S) : 0); const pit = me.root.rotation.x; seam.x = seam.pi === S.pi ? seam.x * Math.exp(-dt * 12) : clamp(seam.at + seam.x - pit, -0.05, 0.05); seam.pi = S.pi; seam.at = pit; me.root.rotation.x += seam.x; if (S.house) houses.level(me.root, S); else if ((fx.full || S.down) && !S.foot) tip(me.root, S, me.W * 0.8, me.L * 0.3, seated ? 0.3 : 1);
    const most = Math.max(0.62, B.car?.lock || 0), steer = clamp(B.delta * (me.bike ? 1 : 1.1), -most, most); // the real angle of the front wheels, slides and all
    const rise = me.bike ? B.heave : heaveAt(B.heave, B.V); me.pose(me.bike ? B.pitch * 0.8 : pitchAt(B.pitch * 1.25, B.V), B.roll * 1.35, rise + (fx.full ? B.bump : 0), steer, B.wf * dt * slowed, B.wr * dt * slowed, B.wheelie); me.air(Math.abs(B.V), B.brake || 0, dt); sweep.step(dt * slowed, S.wetNow && !S.tunnel ? 1 : 0, B.V); if (!seated) me.wipe(sweep.swing); // the glass is wiped by the clock of the sim
    const slow = me.bike ? slowing(me, B.V, dt) : 0; me.speed_ = B.V; if (!me.bike || !S.foot) me.ride(me.leanNow, B.up || S.looped ? B.wheelie : 0, me.bike ? pose(me, S.brawl, dt, B.V) : null, slow, me.bike ? me.sit({ V: S.light && S.down ? Math.max(B.V, 40) : B.V, /* he keeps his seat while he breaks */ throttle: B.throttle, brake: Math.max(slow, B.V > 2 ? B.brake * 0.6 : 0), lean: me.leanNow, to: me.heavy_?.to, up: B.up || S.looped ? B.wheelie : 0, bump: B.bump, burn: S.light ? S.light.burn : +!!B.boosting, lift: S.light ? lit6.lift(S) : 0, calm: !fx.full }, dt) : null); if (me.bike) { if (S.foot) onFoot(me, S.foot, path, dt * slowed, S, !fx.full, s - S.d); else offFoot(me); }
    row(S, fx.sweep); lend(false); lit6?.step(S, dt, fx, S.down ? 'chase' : fx.cam, clock); // the race of light: the city goes dark, somebody is in pieces, the door shuts
    light(me, path, s, S.x, S); if (S.house) houses.light(me.mat.uniforms, S); me.brake(S.brakeLight ? 1 : 0); const lit = S.house ? houses.lamps(S) : 1; if (lit < 1 || out) douse(lit); if (comes && enter.step(dt, me, !fine, -me.root.rotation.y)); /* it is on its way in, and shows its own lamps */ else if (!me.root.visible) me.root.updateMatrixWorld(); else if (lit > 0.5) tails(me, S.brakeLight ? 1 : 0.12, true); else plant(me);
    // its headlights
    const R = me.root; beamAir.wide = headOf(me, U.uHeadP.value, U.uHeadD.value); U.uHeadI.value = (1 - U.uDay.value * 0.7) * lit * (comes ? enter.lamp : 1);
    const gl = GLOWS[cfg.glow]; if (gl && gl.color && !(comes && enter.lamp < 1)) pools.add(R.position.x, R.position.y + 0.008, R.position.z, me.W * 4.4, tc.set((me.trail && paintOf().line) || gl.color) /* a machine with lines of light throws their colour on the road and no other */, 0.5, me.L * 1.5, -R.rotation.y, R.rotation.x, R.userData.roll || 0);
    if (me.root.visible && (B.boosting || B.kick > 0.02)) flame(me, B.boosting ? 1 + (fx.full ? 0.8 * Math.max(0, 1 - (clock - cam.kickT) / 0.55) : 0) : 0.6, fx.full, !me.trail && !(ink?.on && B.boosting), B.boosting ? 1 : 0.15);
    fade(dt); if (me.trail && (fx.full || S.light) && me.root.visible && !S.foot && !(comes && enter.lamp < 1)) trail(me, B.V, dt, B.boosting || (enter?.rush > 0 && B.V > 1.5)); // no band behind a machine that is not there yet
    // tyres: marks, smoke, spray
    // what each axle leaves on the road is what its tyres are rubbing off (physics.js, wheels): locked, spinning, or dragged sideways
    ink?.stage(play && cfg.inked === true && !S.light && !seated && fx.cam !== 'bonnet' && !fx.sweep && !comes && !fx.peek && !S.house && !S.down, !fx.full, isPhone() || mk === 0);
    const grid = S.count > 0, rev = grid && !S.light && (sim.input.up || sim.input.throttle > 0.6) ? 0.45 : 0, RW = me.wheels.length;
    const drawn = !!ink?.drive(me, S, o, o.h + B.phi, dt * slowed, { spin: rev, light: lampAt(path, s, S.x, 0.8, 7, 7), look: paintOf(), gl: cfg.glow });
    for (let k = 0; k < 4; k++) { const front = k > 1, slide = grid ? (front ? 0 : rev) : front ? B.rubF : B.rubR, hub = me.wheels[me.bike ? (front ? 0 : RW - 1) : front ? k - 2 : k + 2].hub.position; if (me.bike && k % 2) continue;
      W3.set(hub.x, 0.02, hub.z).applyMatrix4(R.matrixWorld); const h = o.h + B.phi; skids.lay(k, W3.x, W3.y, W3.z, Math.cos(h) * 0.12, Math.sin(h) * 0.12, dt > 0 && Math.abs(B.V) > 3 ? slide * 0.6 : 0); if ((front && !(slide > 0.45)) || (drawn && (front || grid || ink.small))) continue; // under the drawn smoke there is only a breath of the soft one, and on a small machine none
      if (grid) { if (dt > 0 && slide > 0.32 && Math.random() < dt * 14) { const g = (k ? 1 : -1) * (2 + Math.random() * 0.8), rx = Math.cos(o.h), rz = Math.sin(o.h); smoke.emit(W3.x + rx * (k ? 0.2 : -0.2), W3.y + 0.12, W3.z + rz * (k ? 0.2 : -0.2), rx * g, 0.35, rz * g, 0.4, 1.5, 0.52 * slide * 0.35 * 1.6, 1.0, 0.2, 0.2, 0.215); } } // standing still: a curl out to each side, never over the car
      else if (dt > 0 && slide > 0.32) { // a trail along the way this tyre has gone, a puff every so many metres, wherever between two pictures that falls
        const v = Math.hypot(B.V, 4 * slide), gap = Math.max(0.3, v * 0.02) * (drawn ? 1.6 : 1), l = 0.06 + 0.42 * lampAt(path, s, S.x, 0.8, 7, 7); puffed[k] += (v * dt) / gap; const n = Math.min(4, Math.floor(puffed[k])); puffed[k] %= 1;
        for (let i = 0; i < n; i++) { const back = v * dt * ((i + Math.random()) / n); smoke.emit(W3.x - v1.x * back, W3.y + 0.12, W3.z - v1.z * back, rnd() * 0.9 + v1.x * B.V * 0.06, 0.35 + Math.random() * 0.5, rnd() * 0.9 + v1.z * B.V * 0.06, 0.45, drawn ? 2.3 : 3.1, (0.1 + 0.16 * Math.min(1, Math.abs(B.V) / 26)) * slide * (drawn ? 0.9 : 1 + 1.1 * clamp((slide - 0.4) / 0.4, 0, 1)), (drawn ? 0.8 : 1) + Math.random() * 0.7, l * 0.75 + 0.035, l * 0.75 + 0.037, l * 0.75 + 0.045); } } // a long slide stands in a white cloud, a short one only smokes
      if (dt > 0 && B.V > 18 && S.wet && !seated && !drawn && Math.random() < dt * 34 && !front) smoke.emit(W3.x, W3.y + 0.2, W3.z, v1.x * B.V * 0.45, 1.1, v1.z * B.V * 0.45, 0.4, 2.6, 0.1, 0.6, 0.12, 0.13, 0.16); }
    if (S.off > 0.3 && B.V > 7 && dt > 0 && Math.random() < dt * (S.sand ? 90 : 34)) { W3.set((Math.random() - 0.5) * me.W * 2, 0.15, 1.6).applyMatrix4(R.matrixWorld); smoke.emit(W3.x, W3.y, W3.z, v1.x * B.V * 0.25, 1.2 + Math.random(), v1.z * B.V * 0.25, 0.7, 3.2, S.sand ? 0.42 : 0.2, 1.1, S.sand ? 0.34 : 0.12, S.sand ? 0.3 : 0.15, S.sand ? 0.24 : 0.09); } // off the road: dust
    if (dt > 0) grind(S, dt);
    if (S.house?.phase === 'held' && (me.dents.length || steam > 0)) clean(); // beaten out again behind the shutter of a safe house
    if (play && !lite) { // under the bonnet of a badly hurt car: steam for some seconds after a blow that burst the radiator, then smoke, the thicker and blacker the less of it is left
      const bad = clamp((0.5 - S.hp) / 0.4, 0, 1), dim = seated ? 0.45 : 1; if (steam > 0) steam -= dt; if (S.hp >= 0.5 && steam <= 0) owed = 0; else owed += dt * (S.hp < 0.5 ? 9 + 22 * bad : 0) + dt * (steam > 0 ? 24 * Math.min(1, steam) : 0);
      for (; owed >= 1; owed--) { const wet = steam > 0 && Math.random() < 0.75, c = wet ? 0.05 + 0.3 * (0.2 + lampAt(path, s, S.x, 0.8, 7, 7)) : 0.02 + (0.27 - 0.09 * bad) * (0.45 + lampAt(path, s, S.x, 0.8, 7, 7)), f = 0.55 + 0.25 * Math.random(); W3.set(steamX + rnd() * 0.7, 0.8, -me.L / 2 + 0.55 + Math.random() * 0.5).applyMatrix4(R.matrixWorld);
        smoke.emit(W3.x, W3.y, W3.z, v1.x * B.V * f + rnd() * 0.5, (wet ? 1.9 : 1.3) + Math.random() * 0.8, v1.z * B.V * f + rnd() * 0.5, 0.28, wet ? 1.7 : 2.3, (wet ? 0.3 : 0.26 + 0.34 * bad) * dim, wet ? 0.8 : 1 + 0.5 * bad, c, c, c * 1.05); } }

    sprayK = S.tunnel ? 0 : S.wetNow ? 1 : 0.22 * U.uWet.value; if (!seated) rain.fan(R.position, -R.rotation.y, B.V, me.bike ? 0.1 : me.W, me.bike ? 0.75 : 1.4, 0.5 + 0.5 * !!S.brakeLight, sprayK * 0.8, R.rotation.x);
    // the others
    const other = (v, r, i) => { if (S.light && r && lit6.away(v, r)) { v.root.visible = false; if (v.bike) offFoot(v); put(v, r, i, dt); return; } const foot = r?.brawl?.foot || null; v.root.visible = !!r && Math.abs((foot ? foot.bd : r.d) - S.d) < 420; if (!v.root.visible) { if (v.bike) offFoot(v); return; } if (v.bike && v.settled !== turnN) v.lean_ = leanOf(v, r, dt); if (foot) lastSeen(v); seat(v.root, main, r.d, r.x, yawOf(r), v.bike ? v.lean_ + wobble(v) : 0, S.light ? lit6.lift(S, r) : 0); if (v.bike) { const slow = slowing(v, r.V, dt); v.speed_ = r.V; if (S.light) { const far = Math.abs(r.d - S.d), weak = !like.mirror; v.rare = far > (weak ? 45 : 90) ? 3 : far > (weak ? 14 : 60) ? 2 : 1; } else v.rare = 1; if (!foot) v.ride(v.lean_, 0, pose(v, r.brawl, dt, r.V), slow, v.sit({ V: r.V, throttle: r.brake ? 0 : 0.8, brake: slow, lean: v.lean_, heads: v.heavy_?.to, lift: S.light ? lit6.lift(S, r) : 0, calm: !fx.full }, dt)); if (!foot) { offFoot(v); fall(v, r, dt); } } if (foot) onFoot(v, foot, main, dt * slowed, S, !fx.full); else tip(v.root, r, v.W * 0.8, v.L * 0.3); if (!foot) v.pose(v.bike ? squat(v, r.V, dt) : pitchAt(squat(v, r.V, dt), r.V), r.roll * 1.3, v.bike ? 0 : heaveAt(0, r.V), v.bike ? v.lean_ * 0.06 : 0.1, r.V * dt); v.air(r.V, r.brake ? 1 : 0, dt); light(v, main, r.d, r.x, S); v.brake(r.brake ? 1 : 0); tails(v, r.brake ? 1 : 0.12, Math.abs(r.d - S.d) < 60); if (r.boost > 0) flame(v, 0.9, fx.full, !v.trail); if (v.trail && (fx.full || S.light) && !foot && Math.abs(r.d - S.d) < (S.light ? SEEN : 260)) trail(v, r.V, dt, r.boost > 0); if (r.flash) hail(v, !fx.full); if (Math.abs(r.d - S.d) < 110) rain.fan(v.root.position, -v.root.rotation.y, r.V, v.bike ? 0.1 : v.W, v.bike ? 0.75 : 1.4, r.brake ? 1 : 0.5, sprayK, v.root.rotation.x); if (S.light) lit6.rival(i, v, r, S, dt); };
    for (let i = 0; i < rivals.length; i++) other(rivals[i], S.roam || S.duel ? S.rivals.find((q) => q.idx === i) : S.rivals[i], i);
    { const P = play && S.patrol?.length ? S.patrol : NONE; for (let i = 0; i < Math.max(P.length, units.length); i++) { const v = P[i] ? unit_(i) : units[i]; other(v, P[i]); if (v.root.visible) { lampsOf(v, !fx.full); if (!v.laid && !P[i].brawl.down) { W3.set(0, 1.5, 0.9).applyMatrix4(v.root.matrixWorld); police?.guest({ d: Math.abs(P[i].d - S.d), x: W3.x, y: W3.y, z: W3.z, k: 0.85, turn: i * 2.3 }); } } } if (play) coming(S, !fx.full); falling(dt); contact(dt, !fx.full); }
    if (play && (S.cops?.length || S.patrol?.length)) arrest?.chased(); // they are after you: what the two of the cut scene wear is fetched now
    if (S.house) police?.guest(houses.passing(S)); police?.update(S, dt, { play, still: !fx.full, on: cfg.police !== false && sim.config.mode !== 'trial' && sim.config.mode !== 'zen' });
    if (!fx.peek) for (const k in fleet) fleet[k].n = 0;
    for (const c of fx.peek ? [] : S.through.length ? [...S.cars, ...S.through] : S.cars) {
      const gap = c.pi && c.pi === S.pi ? c.bs - S.bs : c.d - S.d, f = road.of(c, gap); if (!f || f.n >= NT || gap > reach || gap < (S.roam ? -240 : -70)) continue; const on = c.dir < 0;
      seat(ROOT, paths[c.pi || 0], c.pi ? c.bs : c.d, c.x, c.yaw + (on ? Math.PI : 0)); tip(ROOT, c, 0.8, f.g.L * 0.3); ROOT.updateMatrix(); if (c.hit && dt > 0 && gap < 160) rub(c, dt, f.g.L); f.im.setMatrixAt(f.n, ROOT.matrix); f.of[f.n] = c; if (stirs && gap < 160) movers.add(c, ROOT.matrix, f.g.W || 0.9, f.g.H, f.g.L / 2); tc.set(coatOf(c)); f.aI.setXYZW(f.n, tc.r, tc.g, tc.b, (c.brake || (c.hit && Math.sin(clock * 9) > 0) ? 1 : 0) + (c.dent ? 2 * (Math.max(1, Math.round(Math.abs(c.dent) * 8)) + (c.dent < 0 ? 8 : 0)) : 0)); f.n++;
      ROOT.matrixWorld.copy(ROOT.matrix); if (gap < 95 && gap > -12) rain.fan(ROOT.position, -ROOT.rotation.y, c.V, c.kind === 'truck' ? 1.15 : 0.88, f.g.L / 2 - 0.9, c.brake ? 1 : 0.45, sprayK * (c.kind === 'truck' ? 1.3 : 1), ROOT.rotation.x); if (gap < 110) night.add(ROOT, c.kind === 'truck' ? 1.16 : 0.88, f.g.L, f.g.H); if (gap < 130) shadow(ROOT, (c.kind === 'truck' ? 1.16 : 0.92) * 2.7, f.g.L * 1.2);
      for (const p of f.g.lamps.tail) for (const sg of p[0] < 0 || f.g.both ? [1] : [-1, 1]) { W3.set(p[0] * sg, p[1], p[2] + 0.06).applyMatrix4(ROOT.matrix); glows.add(W3.x, W3.y, W3.z, 0.5 + (c.brake ? 0.3 : 0) + gap * 0.005, RED, 0.4 + (c.brake ? 0.35 : 0)); }
      if (on && gap > -8) for (const p of f.g.lamps.head) for (const sg of p[0] < 0 || f.g.both ? [1] : [-1, 1]) { W3.set(p[0] * sg, p[1], p[2] - 0.1).applyMatrix4(ROOT.matrix); glows.add(W3.x, W3.y, W3.z, (1.5 + Math.min(gap, 260) * 0.007) * (fx.photo ? near22(W3) : 1), WARM, 0.75); }
      if (gap > 0 && gap < 90) { W3.set(0, 0.03, f.g.L / 2 + 1.2).applyMatrix4(ROOT.matrix); pools.add(W3.x, W3.y, W3.z, 3.2, RED, c.brake ? 0.3 : 0.12, 3.4, -ROOT.rotation.y, ROOT.rotation.x, ROOT.userData.roll || 0); }
      W3.set(0, 0.05, -f.g.L / 2 - 6).applyMatrix4(ROOT.matrix); if (gap < 160) pools.add(W3.x, W3.y, W3.z, 6, WARM, 0.12, 13, -ROOT.rotation.y, ROOT.rotation.x, ROOT.userData.roll || 0);
    }
    if (!fx.peek) for (const k in fleet) { const f = fleet[k]; f.im.count = f.n; f.im.visible = f.n > 0; if (f.n) { fresh(f.im.instanceMatrix, f.n); fresh(f.aI, f.n); light(f.m, main, S.d + 14, 0, S); } }

    // your ghost: the same car, made of light
    const gp = play && sim.hasGhost() && !S.roll && S.count <= 0 && !S.done ? sim.ghostPose(S.lapT, GP) : null; // one lap long, so it sets off again every time you cross the line
    if (gp && !ghost) ghost = makeGhost();
    if (ghost) { ghost.visible = !!gp; if (gp) { seat(ghost, paths[gp.pi], gp.s, gp.x, gp.h); ghost.material.uniforms.uA.value = clamp(Math.hypot(ghost.position.x - R.position.x, ghost.position.z - R.position.z) / 12 - 0.3, 0, 1); } }

    // files and props
    let nf = 0;
    if (play || !lite) FILE_SPOTS.forEach((f, i) => {
      if (S.found.includes(i) || (sim.config.mode === 'trial' && play) || !play || S.light) return;
      sample(paths[f.p], f.s, o); const x = o.x + Math.cos(o.h) * f.x, z = o.z + Math.sin(o.h) * f.x, y = o.y - Math.sin(o.cam) * f.x; if (Math.hypot(x - R.position.x, z - R.position.z) > 420) return;
      mI.compose(v1.set(x, y + 1.25 + Math.sin(clock * 2.4 + i) * 0.12, z), qI.setFromEuler(e.set(0, clock * 1.8 + i, 0)), v2.set(1.15, 1.15, 1.15)); files.setMatrixAt(nf++, mI);
      glows.add(x, y + 1.3, z, 3.6, YEL, 0.2); pools.add(x, y + 0.04, z, 5, YEL, 0.32, 5); for (let k = 0; k < 5; k++) glows.add(x, y + 3 + k * 1.7, z, 1.6, YEL, 0.16 * (1 - k / 5));
    });
    files.count = nf; files.visible = nf > 0; if (nf) fresh(files.instanceMatrix, nf);
    for (const m of place.posts) { const at = m.userData.stump.s, q = S.snapped?.length && S.snapped.find((q) => Math.abs(q.at - at) < 2); if (q || m.userData.stump.was || !m.visible) flyPost(m, q || null, S.time); } // the yellow posts at the splits
    for (const p of place.props) { const b = S.blocks[p.b.i]; if (!b) continue; sample(paths[b.p], b.s, o); const g = b.gone; p.m.visible = g < 1.6; if (!p.m.visible) continue; const fw = g * b.vs * 0.85, up = g * 7 - g * g * 9; p.m.position.set(o.x + Math.cos(o.h) * (b.x + b.vx * g * 3) + Math.sin(o.h) * fw, o.y + Math.max(0, up), o.z + Math.sin(o.h) * (b.x + b.vx * g * 3) - Math.cos(o.h) * fw); p.m.rotation.set(-g * 6, -o.h, b.vx * g * 3, 'YXZ'); }

    // the start lights
    const D = S.roam ? S.duel : null, T0 = D ? D.from : S.route && !S.route.loop ? S.from : 0, cnt = D ? (D.phase === 'line' ? D.count || -9 : D.phase === 'race' ? -D.t : -9) : S.roam ? -9 : S.count; // over whichever line this race starts from
    if (play && cnt > -1 && !(S.light && (mapId === 'field' || S.raceT > 5)) /* rings of light: field/count.js */ && wrap(S.d - T0 + 60) < 90) { sample(main, wrap(T0), o); const n = cnt > 0 ? Math.min(3, 4 - Math.ceil(cnt)) : 3, c = cnt > 0 ? RED : GREEN; for (let k = 0; k < n; k++) for (const w of [0]) glows.add(o.x + Math.cos(o.h) * (k - 1) * 1.7 - Math.sin(o.h) * 1.3, o.y + 6.35 + w, o.z + Math.sin(o.h) * (k - 1) * 1.7 + Math.cos(o.h) * 1.3, 3.2, c, 1.6); }

    // the gate of a head to head, lit well before you can read it
    if (S.duel && play && S.duel.phase !== 'done') { const g = S.duel.to - S.d; if (g > 25 && g < 620) { sample(main, wrap(S.duel.to), o); const c = Math.cos(o.h), n = Math.sin(o.h); for (const x of [-o.wl - 1.15, o.wr + 1.15]) for (const y of [7, 16]) glows.add(o.x + c * x, o.y + y, o.z + n * x, 2.4 + g * 0.026, YEL, 1.3); } }

    if (fx.photo) { me.mat.uniforms.uFuzz.value = 0; fx.photo(camera); } else if (S.house && !seated && houses.lens(camera, S, dt, clock, fovFor)) cam.first = true; else if (fx.sweep && S.rivals.length) gridShot(S, fx.sweep); else { chase(S, dt, fx); if (fx.scene) takeShot(S, fx.scene, dt); else tk.of = tk.v = null; if (fx.after && (play ? fx.after(camera, dt) : true)) fx.after = null; /* another lens hands over to this one (way-out.js) */ } if (comes) enter.look();
    if (me.bike) ownArm(S, play && !comes && !fx.photo && !fx.sweep && (seated || fx.cam === 'bonnet'));
    aside(dt, play && !comes && !fx.photo && !fx.sweep && !fx.scene && !S.house && !seated && fx.cam !== 'bonnet');
    weather(S, dt, path, s); if (S.house && houses.roofed(camera.position, S)) rain.mesh.visible = rain.group.visible = false;
    finish(dt, path, s);
    if (seated) { cabin.update(me, camera, { neonL: NEL, neonR: NER, B, S, dt, steer: clamp(B.steer - (B.drift ? B.beta * 1.5 : 0), -1, 1), unit, rain: S.wetNow, tunnel: S.tunnel, wipers: sweep, lamps: LP, lampC: lampK.c, neon: S.tunnel ? 0 : clamp(lampK.env.x, 0.15, 1.6), s, half: (o.wl + o.wr) / 2, radio, lite: mk < 0.3 }); cabin.sync(camera); }
  }
  // what the weather needs to know: which lamps are near, what the signs are lit with, how fast the lens is going, and where the next roof is
  let sprayK = 0; const NEL = new THREE.Color(), NER = new THREE.Color(), WV = new THREE.Vector3();
  function weather(S, dt, path, s) {
    lampsBy(path, s, S.tunnel); const k = S.tunnel ? 0 : clamp(lampK.env.x, 0.15, 1.6); if (!place.signsAt) { neonAt(s, 0, NEL).multiplyScalar(k); neonAt(s, 50, NER).multiplyScalar(k); } else for (const c of [NEL, NER]) c.multiplyScalar(0.42 / (1 + Math.max(c.r, c.g, c.b) * 0.6)); // the real ones, where the map knows them
    const roof = S.wetNow || rain.group.visible ? roofAt(S.pi, s) : null; // on the road you are really on, link roads and shortcuts too
    sample(path, s, o); const h = o.h + S.B.phi, V = kept ? 0 : S.B.V; /* a photograph is taken standing still: the drops hang straight */ WV.set(Math.sin(h) * V, o.g * V, -Math.cos(h) * V); rain.mesh.visible = S.wetNow; rain.road(path, s); rain.update(dt, camera, WV, LP, lampK.c, NEL, NER, roof, seated ? 1.9 : 0.7);
  }
  const still = (x, y, z, h, dt) => { LP.forEach((p, i) => { p[0] = x + (i - 3) * 7; p[1] = y + 8; p[2] = z + 6; p[3] = i === 3 ? 1 : 0; }); NEL.setScalar(0); WV.set(0, 0, 0); rain.road(null, 0, v1.set(x, y, z), h); rain.update(dt, camera, WV, LP, lampK.c, NEL, NEL, null); seated = false; }; // standing still, out of the seat
  // the street lamps that matter: one just behind, the rest ahead
  const LP = Array.from({ length: 8 }, () => [0, 0, 0, 0]);
  function lampsBy(path, s, tun) {
    if (SCENE?.pass && !path.tube) { sample(path, s, o2); return lampsNear(o2.x, o2.z, LP, 1 - U.uDay.value * 0.6); }
    const G = tun ? 9 : lampGap(path) / (path.closed ? 2 : 1), k0 = Math.floor(s / G);
    for (let i = 0; i < 8; i++) { const k = k0 + i, sL = tun ? k * 9 + 4.5 : k * G; sample(path, sL, o2); const sg = ((k % 2) + 2) % 2 ? 1 : -1, x = tun ? 2.7 * sg : path.closed ? (sg > 0 ? o2.wr - 1.5 : 1.5 - o2.wl) : 0, p = LP[i]; p[0] = o2.x + Math.cos(o2.h) * x; p[1] = o2.y - Math.sin(o2.cam) * x + (tun ? 5.3 : path.closed ? LAMP_H : 4.6); p[2] = o2.z + Math.sin(o2.h) * x; p[3] = tun ? 0.42 : 1 - U.uDay.value * 0.6; }
    return LP;
  }
  /** the road behind, for the mirrors: a small picture, taken with the wet-road mirror and the falling rain switched off */
  let rearN = 0;
  function renderRear() {
    if (!seated || !cabin.rear.on || (cabin.rear.on < 0.4 && rearN++ % 2)) return;
    const c = cabin.aimRear(me), statics = place.statics, wasM = roadUniforms.uMirror.value, wasR = rain.group.visible, wasW = U.uWet.value; note(statics, was1); U.uWet.value = Math.min(wasW, 0.5); /* no true reflection in this small picture, and a guessed one on soaked road is a pale sheet */ cull(c.position, Math.min(reach, 260)); roadUniforms.uMirror.value = 0; rain.group.visible = false; smoke.thin.value = 0.2; /* your own tyre smoke hangs right at the glass: at full strength the mirrors are a blank plate */ pass.rear = true; place.city?.mirror?.(true, c.position);
    const sk = v3.copy(sky.position); sky.position.copy(c.position); sky.updateMatrixWorld(); const rt = renderer.getRenderTarget(); U.uPass.value = 2; renderer.setRenderTarget(cabin.rear.rt); renderer.clear(); renderer.render(scene, c); U.uPass.value = 0; renderer.setRenderTarget(rt); sky.position.copy(sk); roadUniforms.uMirror.value = wasM; rain.group.visible = wasR; smoke.thin.value = 1; U.uWet.value = wasW; pass.rear = false; place.city?.mirror?.(false); again(statics, was1);
  }
  const ROOT = new THREE.Object3D(), GP = {}, GREEN = col('#2aff7a');
  const RUSH = { on: false, blur: true }, GRIT = { tokyo: { share: 0.06, leaf: col('#b9b4a6') }, kite: { share: 0.06, leaf: col('#b9b4a6') }, suzuka: { share: 0.05, leaf: col('#5e6b3a') }, pass: { share: 0.34, leaf: col('#a65a2a') } }; // what lies along the kerbs: paper in town, leaves on the mountain
  function finish(dt, path, s) {
    camera.near = 0.12; if (shift.x || shift.y) camera.setViewOffset(1000 * aspect, 1000, -shift.x * 1000 * aspect, shift.y * 1000, 1000 * aspect, 1000); else if (camera.view) camera.clearViewOffset(); shift.x = shift.y = 0; camera.updateProjectionMatrix(); camera.updateMatrixWorld(); sky.position.copy(camera.position); sky.scale.setScalar(1);
    glows.end(); flames.end(); pools.end(); shades.end(); if (path) night.end(me.root.position, -me.root.rotation.y); { const d = dt * slowed; smoke.update(d); sparks.update(d); ink?.draw(d, camera); }
    rain.end(); if (path) { sample(path, s, o); mp.set(o.x, o.y, o.z); const c = Math.cos(o.h), n = Math.sin(o.h); mn.set(n * -o.g + c * Math.sin(o.cam), 1, c * o.g + n * Math.sin(o.cam)).normalize(); }
    if (rush) { const V = Math.abs(now?.B?.V || 0), G = GRIT[mapId] || GRIT.tokyo, seen = path && RUSH.on && !kept && !now.house && !SCENE?.field /* no grit lies on black glass: there the joints run through the long images */ ? drift(V) * (1 - 0.5 * U.uRain.value) * (now.wetNow ? 0.6 : 1) : 0;
      if (seen > 0.01) { v1.set(Math.sin(o.h), o.g, -Math.cos(o.h)); rush.update(seen, mp, mn, v1, WV, o.wl, o.wr, RUSH.blur ? 0.0075 * shutter(V) : 0.0022, lampK.c, now.tunnel ? 0.4 : SCENE?.pass ? 0.12 : 0.22 * (1 - U.uDay.value * 0.6), rain.h || 900, camera.fov, now.tunnel || now.wetNow ? 0 : G.share, G.leaf); } else rush.mesh.visible = false; }
    cull(camera.position, park || !path ? 2600 : SCENE?.field ? Math.max(reach, 3600) : reach); /* thin haze: what goes too soon is seen to go */
    airLies({ map: mapId, time: cfg.time, y: path ? mp.y : me.root.position.y, tunnel: !!path && !!now?.tunnel, rain: cfg.weather === 'rain', park: park || !path, dt, cut: cuts });
  }
  const ghostMat = () => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uA: { value: 1 } }, vertexShader: 'varying vec3 vN, vP; void main(){ vec4 w = modelMatrix * vec4(position, 1.); vP = w.xyz; vN = mat3(modelMatrix) * normal; gl_Position = projectionMatrix * viewMatrix * w; }', fragmentShader: 'uniform float uA; varying vec3 vN, vP; void main(){ float f = pow(max(0., 1. - abs(dot(normalize(vN), normalize(cameraPosition - vP)))), 2.2); gl_FragColor = vec4(vec3(.25, .75, 1.) * (f * .9 + .05) * uA, 1.); }' });
  function makeGhost() { const m = new THREE.Mesh(me.whole, ghostMat()); add(m); hideInMirror.push(m); return m; }
  // ---------------------------------------------------------------- knocks (hits.js says where the skins met and which way it threw them)
  const N3 = new THREE.Vector3(), T3 = new THREE.Vector3(), G3 = new THREE.Vector3(), HOT = new THREE.Color('#ffb45c'), OWN = new THREE.Color(), sear = () => (now?.light ? OWN.set(now.light.me.line) : HOT), flash_ = { t: 1, p: new THREE.Vector3(), k: 0 }, rnd = () => Math.random() - 0.5; let owe = 0;
  /** a spot on a road, h metres above it; o is the road there afterwards */
  const spotAt = (path, s, x, h, to) => { sample(path, path.closed ? s : clamp(s, 0, path.L), o); return to.set(o.x + Math.cos(o.h) * x, o.y - Math.sin(o.cam) * x + h, o.z + Math.sin(o.h) * x); };
  /** a direction on the road (along, across) in the world */
  const dirAt = (s, x, to) => to.set(Math.sin(o.h) * s + Math.cos(o.h) * x, 0, -Math.cos(o.h) * s + Math.sin(o.h) * x);
  /** the car keeps what happened to it (damage.js) until it is a new one again. A phone, and the car on the home page, keep the scratches and the dark lamps of it */
  const puffed = [0, 0, 0, 0]; let scarS = 0, steam = 0, steamX = 0, owed = 0; const DP = { x: 0, y: 0, z: 0 }, DA = { x: 0, y: 0, z: 0 }, L3 = new THREE.Vector3(), U3 = new THREE.Vector3(), clean = () => { steam = owed = 0; for (const v of [me, ...rivals]) v?.heal(); };
  const RUBBED = { rail: '#a3a6aa', stone: '#99958c', road: '#5c5b58' }, full = () => !lite && !isPhone(), paintedAs = (ev, S) => { const v = whoIs(ev); if (v) return v.mat.uniforms.uCol.value[SLOT.PAINT]; const c = ev.of != null && S.cars.find((q) => q.id === ev.of); return c ? tc.set(coatOf(c)) : RUBBED[ev.mat] || RUBBED.stone; }; // what stays on the paint of whoever slid along it
  const whoIs = (ev) => (ev.cop ? police?.car(ev.of) : ev.idx != null ? rivals[ev.idx] : null);
  /** it slides along something at G3 */
  function scratch(k) { const d = me.damage; if (!d) return; me.root.updateMatrixWorld(); me.root.worldToLocal(L3.copy(G3)); d.plain(!full()); d.rub(L3, k); }
  const RAIL = { sparks: 1, dust: 0 }, STONE = { sparks: 0.7, dust: 1 }, CAR = { sparks: 0.6, dust: 0.25 }, ROAD = { sparks: 1, dust: 0.1 }, matOf = (m) => (m === 'rail' ? RAIL : m === 'car' ? CAR : m === 'road' ? ROAD : STONE);
  /** metal on something: a fan of sparks thrown along the slide (T3) and off the surface (N3), from the whole width that touched. Most are gone at once and stay by the line, a few fly */
  function fan(n, V, hot, wide = 0.2) {
    if (now?.light) return; // nothing of steel in the race of light: there is only the glow, in his own colour (sear)
    const flat = 1 - Math.min(1, Math.hypot(T3.x, T3.z)); // 1 = square on: there is no slide to go along, so it goes out to both sides
    for (let i = 0; i < n; i++) {
      const w = rnd() * wide, far = Math.random() ** 3, side = w * 3.5 + rnd() * (1 + 7 * far) * Math.min(1, wide * 2) + (w < 0 ? -1 : 1) * flat * (1.5 + 12 * far), k = 0.2 + 0.75 * Math.random(), off = (0.4 + Math.random() * (1 + 6 * far + V * 0.05)) * (1 - 0.8 * flat);
      sparks.emit(G3.x - N3.z * w, G3.y + rnd() * 0.22, G3.z + N3.x * w, T3.x * V * k + U3.x * k + N3.x * off - N3.z * side + rnd(), 0.2 + Math.random() * (1.4 + (3.4 + V * 0.05) * far) * hot, T3.z * V * k + U3.z * k + N3.z * off + N3.x * side + rnd(), 0.07 + 0.16 * Math.random() + 0.6 * far * hot, null);
    }
  }
  /** one blow: sparks, torn panel, glass, dust, each by how hard it was and what it was. All of it is there in the first picture */
  function impact(ev, S) {
    const path = paths[ev.pi || 0]; if (!path || ev.ds == null || (S.light && S.down)) return; /* made of light: he breaks by himself (field/gone.js) */ const m = matOf(ev.mat), dv = ev.dv ?? ev.sev * 26, k = clamp(dv / 22, 0.04, 1), big = clamp((dv - 7) / 6, 0, 1), B = S.B, mine = ev.type === 'hit' || ev.type === 'wall', huge = clamp((dv - 15) / 16, 0, 1); // huge: the kind that ends races. Nothing below 50 km/h of lost speed has any of it
    spotAt(path, ev.s + ev.ds, ev.x, 0.4 + 0.16 * Math.random(), G3); ground.set(o); dirAt(-ev.ns || 0, -ev.nx || 0, N3); const h = o.h + B.phi; if (mine) T3.set(Math.sin(h), 0, -Math.cos(h)); else dirAt(1, 0, T3);
    U3.copy(T3); { const q = N3.x * N3.x + N3.z * N3.z > 0.1 ? Math.min(0, T3.x * N3.x + T3.z * N3.z) : 0; T3.x -= N3.x * q; T3.z -= N3.z * q; } // nothing is thrown into the thing it was torn off by: what was going in goes along it
    const V = mine ? Math.max(2, Math.abs(B.V)) : 14, slip = Math.min(1, Math.abs(ev.slip || 0) / 22), lit = 0.1 + 0.9 * lampAt(path, ev.s, ev.x, 0.8, o.wl, o.wr), Q = lite ? 0.4 : 1, wide = 0.35 + 0.75 * big; // wide = half the width of what was struck
    U3.multiplyScalar(mine ? Math.abs(B.V) * (1 - Math.min(1, Math.hypot(T3.x, T3.z))) : 0); // what is torn off goes on with the car it came from, also when it hit square on
    fan(Math.round((6 + 62 * k + 50 * slip + 34 * big + 110 * huge) * m.sparks ** 0.6 * Q), Math.max(V, 5 + 10 * k), 0.8 + 0.8 * k, wide);
    if (dv > 5 && fx_.full) { flash_.t = 0; flash_.k = k * (0.4 + 0.6 * m.sparks) + 0.5 * huge; const r = 0.5 + 0.6 * flash_.k; flash_.p.copy(G3).addScaledVector(N3, r * 0.5).addScaledVector(W3.copy(camera.position).sub(G3).normalize(), r * 0.5); flash_.p.y += 0.25; } // out from the wall and towards the lens by its own size, or the wall cuts it off in a straight line
    const L = 0.4 + 0.6 * lit, body = me.mat.uniforms.uCol.value[SLOT.PAINT], at3 = (w, out) => { W3.set(G3.x - N3.z * w + N3.x * out, G3.y, G3.z + N3.x * w + N3.z * out); };
    const flat = 1 - Math.min(1, Math.hypot(T3.x, T3.z)); // square on, the car itself is in the way of what flies back: it goes up, out to both sides, and a third of it on over the rail
    const throwOut = (kind, n, r, g, b, lo, hi) => { if (S.light) return; for (let i = 0; i < Math.round(n * Q); i++) { const w = rnd() * 2 * wide, over = Math.random() < 0.34 * flat, e = (over ? -1 : 1) * (1 + Math.random() * (1.5 + 6 * k)) * (1 - 0.55 * flat), f = V * (0.2 + 0.38 * huge + Math.random() * 0.5), a = w * (1 + 3 * k) + rnd() * (2 + 6 * k) + (w < 0 ? -1 : 1) * flat * (1.5 + 7 * k * Math.random()); at3(w, 0.1 + 0.25 * Math.random()); const go = 0.45 + 0.6 * Math.random(); smoke.shard(kind, W3.x, W3.y - 0.1 + Math.random() * (0.5 + 0.3 * flat), W3.z, T3.x * f + U3.x * go + N3.x * e - N3.z * a, 1.2 + Math.random() * (2 + 4.4 * k + 0.5 * huge) + 2.2 * flat * k, T3.z * f + U3.z * go + N3.z * e + N3.x * a, lo + (hi - lo) * Math.random(), 2.6 + Math.random() * 2.6, r, g, b); } };
    if (dv > 4.5) { const n = 1 + 3 * k + 7 * big, s1 = 0.12 + 0.06 * big, s2 = 0.22 + 0.25 * big; throwOut(1, n * 0.9, body.r * L, body.g * L, body.b * L, s1, s2); throwOut(1, n * 0.5, 0.07 * L, 0.07 * L, 0.078 * L, s1, s2); throwOut(1, n * 0.25, 0.42 * L, 0.42 * L, 0.43 * L, s1 * 0.7, s2 * 0.6); } // skin, plastic, and the metal under them
    if (huge > 0) { throwOut(1, 1 + 6 * huge, body.r * L, body.g * L, body.b * L, 0.42, 0.62 + 0.4 * huge); throwOut(1, 1 + 5 * huge, 0.06 * L, 0.06 * L, 0.066 * L, 0.4, 0.95); } // whole pieces: a corner of the bumper, a strip of the bonnet, the lip under them
    if (dv > 7) throwOut(2, 12 + 44 * big + 40 * huge, 0.7 * L, 0.84 * L, 0.88 * L, 0.05, 0.13 + 0.05 * huge);
    const him = ev.of != null && ev.idx == null && !ev.cop && dv > 4 ? S.cars.find((c) => c.id === ev.of) : null; if (him) { const q = tc.set(coatOf(him)); throwOut(1, 1 + 4 * big + 4 * huge, q.r * L, q.g * L, q.b * L, 0.16, 0.34 + 0.3 * huge); throwOut(2, 4 + 14 * big, 0.6 * L, 0.03 * L, 0.02 * L, 0.05, 0.12); } // and some of it is his: his paint, his lamps
    const puffs = S.light ? 0 /* nothing burns or crumbles in there */ : Math.round((m.dust * (2 + 3 * k) + (4 + 2 * flat) * big + 4 * huge) * Q * (mine && ink?.on ? 0.45 : 1)); for (let i = 0; i < puffs; i++) { const w = puffs > 3 ? ((i + 0.5) / puffs * 2 - 1) * (wide + 0.45) + rnd() * 0.3 : rnd() * wide, c = (m.dust === 1 ? 0.62 : 0.46) * (0.2 + 0.8 * lit) * (0.75 + 0.5 * Math.random()), up = Math.random(); at3(w, 0.2 + 0.4 * Math.random()); smoke.emit(W3.x, W3.y - 0.25 + up * 0.8, W3.z, T3.x * V * (0.16 + 0.36 * huge) + U3.x * (0.74 + 0.22 * up) + N3.x * (0.6 + 3 * k * Math.random()) * (1 - 0.6 * flat) - N3.z * w * (2.4 + 2 * flat) + rnd(), 0.4 + up * (1 + 1.8 * big) + 1.3 * flat * big, T3.z * V * (0.16 + 0.36 * huge) + U3.z * (0.74 + 0.22 * up) + N3.z * (0.6 + 3 * k * Math.random()) * (1 - 0.6 * flat) + N3.x * w * (2.4 + 2 * flat) + rnd(), 0.7 + 0.3 * big * Math.random(), 1.2 + 1.1 * k, 0.26 + 0.26 * big, 0.9 + Math.random() * 1, c, c * 0.97, c * 0.92); }
    if (mine) ink?.hit(G3, dv);
    if (mine && dv > 5) cam.hitT = clock;
    if (mine) fold(ev, dv, S); if (mine && dv > 24) { steam = Math.max(steam, 1 + 2 * huge); }
    if (mine && fx_.full) { // the lens. A knock takes it along with the car; in a real crash the car stops and the lens, which weighs something too, goes on into it, and swings back
      dirAt(ev.dvs || 0, ev.dvx || 0, N3); const q = Math.min(2.6, dv * 0.12), l = N3.length() || 1; if (q > 0.3) {
        const room = ev.type === 'wall' ? Math.max(0, (camera.position.x - G3.x) * N3.x / l + (camera.position.z - G3.z) * N3.z / l - 1) : 9, on = Math.min(1, huge * 3) * Math.min(1, room), n = (q * (1 - 2 * on) - 7 * huge * Math.min(1, room)) / l; // room = how far the lens itself is from that wall
        kick.vx += N3.x * n; kick.vz += N3.z * n; kick.vy += q * 0.16 - 2.4 * huge * on; kick.vr += clamp(-(ev.dvx || 0) * 0.02, -0.28, 0.28) * (1 + 2.4 * huge); kick.vp += clamp((ev.dvs || 0) * Math.cos(cam.yaw - o.h) * 0.03, -1, 1) * huge * on; } }
  }
  /** the blow in the metal: where on the car, which way, how hard. Your own car, and the rival or the patrol car it ran into */
  const pressIn = (v, cs, cx, ns, nx, h, dv) => { if (!v.damage) return; const c = Math.cos(h), n = Math.sin(h); DP.x = clamp(cx * c - cs * n, -v.W, v.W); DP.y = 0.52; DP.z = clamp(-(cs * c + cx * n), -v.L / 2, v.L / 2); DA.x = -(nx * c - ns * n); DA.z = ns * c + nx * n; v.damage.plain(!full() || v.trail === 'ribbon' /* glass and light, not tin: its lines lie a hair over the skin and would break up in every fold */); v.damage.hit(DP, DA, dv); };
  function fold(ev, dv, S) {
    if (ev.h == null) return; { const c = Math.cos(ev.h), n = Math.sin(ev.h); steamX = clamp((ev.cx * c - ev.cs * n) * 0.6, -0.5, 0.5); } if (dv < 4) return;
    if (me.damage) { me.damage.colour(paintedAs(ev, S)); me.damage.vel.set(0, 0, -S.B.V).applyQuaternion(me.root.quaternion); pressIn(me, ev.cs, ev.cx, ev.ns, ev.nx, ev.h, dv); }
    const v = ev.bs == null || dv < 8 ? null : whoIs(ev); if (v?.root.visible) { v.damage?.colour(me.mat.uniforms.uCol.value[SLOT.PAINT]); pressIn(v, ev.bs, ev.bx, -ev.ns, -ev.nx, ev.bh, ev.u * 0.8 / Math.sqrt(Math.max(1, (ev.m || 1) / 1.7))); } // a heavy one gives less
  }
  /** steel along a wall or along somebody's flank: for as long as it rubs, right where it rubs */
  function grind(S, dt) {
    if (flash_.t < 0.14) { flash_.t += dt; const a = (1 - flash_.t / 0.14) * flash_.k; if (a > 0) { glows.add(flash_.p.x, flash_.p.y, flash_.p.z, 1 + 1.2 * flash_.k, sear(), 0.8 * a); pools.add(flash_.p.x, flash_.p.y - 0.65, flash_.p.z, 5, sear(), 0.4 * a, 5); } }
    if (me.damage && full()) { me.damage.wanted(); me.damage.fly(dt); }
    if (me.damage?.list.length) { const O = me.mat.uniforms.uOut.value, l = me.lamps.made; // a car with one eye: the light round the one that still burns
      if (O.x + O.y === 1 && l.halo !== 0) for (const p of l.head) { W3.set(p[0] * (O.x ? 1 : -1), p[1], p[2] - 0.08).applyMatrix4(me.body.matrixWorld); glows.add(W3.x, W3.y, W3.z, 1.5 * near22(W3), WARM, 0.3 * (l.halo ?? 1)); }
      if (O.z + O.w === 1) for (const p of l.tail) { W3.set(Math.abs(p[0]) * (O.z ? 1 : -1), p[1], p[2] + 0.04).applyMatrix4(me.body.matrixWorld); glows.add(W3.x, W3.y, W3.z, 0.42, RED, 0.2 / l.tail.length); } }
    U3.set(0, 0, 0); const R = S.rubs, B = S.B; if (!R || S.time - R.t > 0.05 || R.v < 4 || S.foot) { owe = 0; return; } // a bike without its man throws its own sparks, and only where it touches (onFoot)
    const path = paths[S.pi], m = matOf(R.mat), a = Math.min(1, (R.v - 4) / 24); spotAt(path, (S.pi ? S.bs : S.d) + R.ds, S.x + R.x, 0.42, G3); if (R.mat === 'road') G3.y -= 0.36; ground.set(o); dirAt(0, -Math.sign(R.x) || 0, N3); const h = o.h + B.phi; T3.set(Math.sin(h), 0, -Math.cos(h));
    ink?.rub(G3, N3.x, N3.z); scarS += dt * a; if (scarS > 0.25) { scarS = 0; if (R.mat !== 'road') { if (R.mat !== 'car') me.damage?.colour(RUBBED[R.mat] || RUBBED.stone); scratch(0.07); } }
    owe += dt * (50 + 480 * a) * m.sparks * (lite ? 0.4 : 1); const n = Math.floor(owe); owe -= n; fan(n, B.V, 0.55 + 0.3 * a); const w = (0.35 + 0.65 * Math.random()) * a * m.sparks; glows.add(G3.x, G3.y, G3.z, 0.5 + 0.7 * w, sear(), 0.9 * w); pools.add(G3.x + N3.x * 0.5, o.y + 0.04, G3.z + N3.z * 0.5, 2.6, sear(), 0.35 * w, 3.4);
    if (!S.light && Math.random() < dt * (6 + 22 * m.dust) * a) { const c = (m.dust === 1 ? 0.17 : 0.08) * (0.25 + lampAt(path, S.pi ? S.bs : S.d, S.x, 0.8, o.wl, o.wr)); smoke.emit(G3.x, G3.y, G3.z, T3.x * B.V * 0.4 + N3.x * 1.5, 0.6, T3.z * B.V * 0.4 + N3.z * 1.5, 0.35, 2.2, 0.2 * a, 0.7, c, c * 0.96, c * 0.9); }
  }
  /** somebody thrown sideways: his tyres write it on the road */
  function rub(c, dt, L) {
    const V = Math.hypot(c.V, c.vx), way = Math.atan2(c.vx, c.V), slide = V < 1.5 ? 0 : Math.min(1, Math.abs(Math.sin(way - c.yaw)) * Math.min(1, V / 6) * 1.3), W = c.w / 2 - 0.2, dx = Math.cos(ROOT.rotation.y - 0) * 0.1, dz = -Math.sin(ROOT.rotation.y) * 0.1; ROOT.matrixWorld.copy(ROOT.matrix);
    for (let i = 0; i < 4; i++) { W3.set(i & 1 ? W : -W, 0.02, i & 2 ? L * 0.3 : -L * 0.3).applyMatrix4(ROOT.matrix); skids.lay(`${c.id}:${i}`, W3.x, W3.y, W3.z, dx, dz, slide * 0.6); if (slide > 0.3 && Math.random() < dt * 26) { const q = 0.05 + 0.4 * lampAt(paths[c.pi || 0], c.pi ? c.bs : c.d, c.x, 0.8, 7, 7) * 0.5; smoke.emit(W3.x, W3.y + 0.15, W3.z, rnd() * 1.5, 0.7, rnd() * 1.5, 0.6, 3, 0.22 * slide, 1 + Math.random() * 0.5, q * 0.7, q * 0.7, q * 0.77); } }
  }
  function spray(x, y, n, V) { const R = me.root; v3.set(0, 0, -1).transformDirection(R.matrixWorld); for (let i = 0; i < n; i++) { W3.set(x, y * (0.4 + Math.random()), (Math.random() - 0.3) * 2).applyMatrix4(R.matrixWorld); sparks.emit(W3.x, W3.y, W3.z, v3.x * V * (0.35 + Math.random() * 0.4) + (Math.random() - 0.5) * 6, 1 + Math.random() * 4.5, v3.z * V * (0.35 + Math.random() * 0.4) + (Math.random() - 0.5) * 6, 0.25 + Math.random() * 0.45, R.position.y + 0.03); } }

  // ---------------------------------------------------------------- the showroom: the car on the lookout, the whole bay behind it
  const at = (u, f, L0 = LOOKOUT) => [L0.x + Math.cos(L0.h) * u + Math.sin(L0.h) * f, L0.y + (L0.g || 0) * f, L0.z + Math.sin(L0.h) * u - Math.cos(L0.h) * f];
  const TL = {};
  function standAt(v, x, y, z, h, S = null, L0 = LOOKOUT) { const LAMPC = place.LAMPC; if (v === me) place.stageM.uniforms.uCar.value.set(x, y, z); v.root.visible = true; v.root.position.set(x, y, z); tilt(L0.g || 0, 0, h - L0.h, TL); v.root.rotation.set(TL.pitch, -h, (v.bike ? 0.12 : 0) + TL.roll, 'YXZ'); v.root.userData.roll = TL.roll; const m = v.mat.uniforms; m.uRp.value.set(x, y, z); m.uRd.value.set(Math.sin(h), -Math.cos(h)); m.uRc.value.copy(LAMPC.skyway || LAMPC.lot || LAMPC.grid || LAMPC.crest || LAMPC.axis); m.uEnv.value.set(0.6, 18, 0, S ? 0 : 1); m.uLamp.value = 0.75; m.uRs.value.set(0, 0, 7, 38); v.root.updateMatrixWorld(); }
  const hideOthers = () => { for (const v of [...rivals, ...units]) if (v) { v.root.visible = false; offFoot(v); v.arm?.(null); } if (!park?.man) offFoot(me); me?.arm?.(null); for (const l of loose) l.t = 99; falling(0); /* one of them may still be in the making */ police?.hide(); for (const k in fleet) fleet[k].im.visible = false; files.visible = false; if (ghost) ghost.visible = false; if (tow) tow.root.visible = false; rain.mesh.visible = cfg.weather === 'rain'; };
  let round = 0.55; function showroom(dt, fx) {
    hideOthers(); U.uHeadI.value = 0; if (lit6) { if (lit6.inside(!!litOf(cfg))) { lend(true); lit6.room(me, { shift, mp, mn, wipe: wipe.material, wins: fx.wins }, clock); still(mp.x, mp.y, mp.z, 0, dt); return; } lend(false); lit6.street(me); } const L0 = LOOKOUT.stage || LOOKOUT, st = L0.stand || [0, 6], p = at(st[0], st[1], L0), h = L0.h + 2.55 + (st[2] || 0), g = L0.g || 0; // stage: where the car stands in the menu, set up for it on every map. stand: metres right, metres ahead, turned by
    standAt(me, p[0], p[1], p[2], h, null, L0); me.pose(0, 0, 0, 0.32, 0); me.brake(0); me.leanNow = 0; me.ride(enter?.on ? 0 : -0.12 /* it stands that far over (standAt) */, 0, null, 0, enter?.on ? null : me.wait(cfg.effects === 'reduced' ? 0 : dt)); if (enter) enter.after(dt, 0); if (!(enter?.on && enter.step(dt, me, !fine, h))) tails(me, 0.05, false);
    const v = fx.frame || VF, to = v.az ?? 0.55, az = fx.orbit != null ? fx.orbit : (round += (to - round) * (fx.full && dt > 0 ? Math.min(1, dt * 4) : 1)) + (v.az != null ? 0.1 : 0.42) * Math.sin(clock * 0.16 + 0.4); // az: Customise looks at the side it is about
    orbitCam(me.root.position, h + az, (me.bike ? 0.06 : 0.075) + (LOOKOUT.stage ? 0 : 0.02), (me.bike ? me.view.show : 7.6) * (v.zoom || 1), me.bike ? me.view.aim : 0.52, 34, v.x, v.y); zoomed = v.zoom || 1; if (enter?.on) enter.look(); if (fx.photo) { shift.x = shift.y = 0; fx.photo(camera); }
    mp.set(p[0], p[1], p[2]); mn.set(-g * Math.sin(L0.h), 1, g * Math.cos(L0.h)).normalize(); still(p[0], p[1], p[2], h, dt); // the mirror lies on the ground the car stands on, a slope too
  }
  const VF = { x: 0, y: 0, zoom: 1 }, FINISH = { me: [-1.2, 9], second: [-6.2, 11.5], first: [-7.4, 14.5], rest: [[5.6, 3.4], [9, 0.8], [12.4, -1.8]] }; // where the cars stand at the end, metres right and ahead of the lookout; a map without the room says its own

  // ---------------------------------------------------------------- closing shots: where the car ended up
  function setOutro(kind) { enter?.stop(); if (out) douse(1); arrest?.end(); park = kind ? { kind, t: 0, set: false } : null; if (!kind) { setTime(cfg.time); if (tow) tow.root.visible = false; cam.first = true; me.root.rotation.z = 0; } }
  function closing(sim, dt, fx) {
    if (park.kind === 'busted' && arrest) { const S = sim.S, path = paths[S.pi], s = S.pi ? S.bs : S.d; park.t += dt; if (!park.set) { park.set = true; hideOthers(); } else { rain.mesh.visible = cfg.weather === 'rain'; for (const k in fleet) fleet[k].im.visible = false; } district(S, 0); park.black = arrest.draw(S, park.t, dt, !fx.full, fx.frame || VF); sample(path, s, o); mp.set(o.x, o.y, o.z); mn.set(0, 1, 0); rain.mesh.visible = S.wetNow && !S.tunnel; camera.updateMatrixWorld(); still(o.x, o.y, o.z, o.h, dt); return; }
    const L0 = LOOKOUT, S = sim.S, K = park, first = !K.set; K.t += dt; hideOthers(); K.set = true; const f = fx.frame || VF; U.uHeadI.value = 0;
    me.root.visible = true; me.brake(0); if (!K.man) me.ride(0); me.leanNow = 0;
    if (K.kind === 'win' || K.kind === 'lose' || K.kind === 'dawn') {
      if (first) setTime(K.kind === 'lose' ? 'midnight' : 'dawn', K.kind !== 'lose'); if (K.kind !== 'lose') rain.mesh.visible = false; lampK.env.set(0.4, 30, 0, 0); // the sunrise belongs to whoever got there first
      const F = L0.finish || FINISH, p = at(...F.me), h = L0.h - 0.5; standAt(me, p[0], p[1], p[2], h, S); me.pose(0, 0, 0, -0.3, 0); tails(me, 0.1, false);
      const foe = S.duel ? S.rivals[0]?.idx : -1; if (K.kind !== 'dawn') rivals.forEach((v, n) => { if (S.duel && n !== foe) return; const i = S.duel ? 0 : n, lead = K.kind === 'lose' && i === 0, w = lead ? F.first : K.kind === 'win' && i === 0 ? F.second : F.rest[i]; if (!w) return; const q = at(...w); standAt(v, q[0], q[1], q[2], L0.h - 0.5 + i * 0.05, S); v.pose(0, 0, 0, 0, 0); v.brake(0); tails(v, 0.06, false); });
      const T = Math.min(1, K.t / 9), z = 1 - (1 - T) ** 3;
      orbitCam(me.root.position, h + Math.PI + 0.75 - 0.4 * z, 0.09 + 0.05 * z, (me.bike ? me.view.end : 8.8) * (f.zoom || 1) - 0.8 * z, 0.95, 42, f.x, f.y);
      mp.set(p[0], p[1], p[2]); mn.set(0, 1, 0); still(p[0], p[1], p[2], h, dt);
    } else {
      const path = paths[S.pi], s = S.pi ? S.bs : S.d, x = S.x; district(S, 0);
      const wreck = K.kind === 'wreck';
      if (wreck) {
        if (!tow) { const m = dress(vehicleMaterial(), { body: '#d9d3c4', stripe: '#ffb000', trim: '#111', flake: 0 }); m.uniforms.uCol.value[SLOT.RED].set('#ff8a00'); m.uniforms.uMt.value[SLOT.HEAD].w = 1.4; tow = { root: new THREE.Group(), mat: m, uniforms: m.uniforms }; tow.root.add(new THREE.Mesh(buildTow(), m)); add(tow.root); }
        const tx = clamp(x, -2.4, 2.4), sd = tx > 0 ? -1 : 1; if (S.foot && me.bike) { const F = (K.man ||= { phase: 'up', t: 0, V: 0, y: 0, h: 0, side: sd, x: tx + sd * 1.5, d: S.d + 0.9, bx: tx, bd: S.d, bh: 0 }); F.t += dt; onFoot(me, F, path, dt, S, true, s - S.d); } // his machine lies where it is, and he gets up beside it
        else { seat(me.root, path, s, tx, 0.0); me.pose(0.2, 0.02, 0.3, 0.2, 0); } light(me, path, s, tx, S); me.root.updateMatrixWorld(); tails(me, 0.3 + 0.7 * (Math.sin(clock * 6) > 0), true);
        tow.root.visible = true; seat(tow.root, path, s + 7.4, tx, 0); tow.root.updateMatrixWorld(); light(tow, path, s + 7, tx, S); const a = Math.sin(clock * 7); tow.mat.uniforms.uMt.value[SLOT.RED].w = 0.8 + 3 * Math.max(0, a);
        W3.set(a > 0 ? -0.4 : 0.4, 2.7, -2.7).applyMatrix4(tow.root.matrixWorld); glows.add(W3.x, W3.y, W3.z, 6, AMBER, 0.5 + 0.7 * Math.abs(a)); pools.add(tow.root.position.x, tow.root.position.y + 0.05, tow.root.position.z, 18, AMBER, 0.35 * Math.abs(a), 18);
        if (Math.random() < dt * 16) { W3.set(0, 1.0, -1.4).applyMatrix4(me.root.matrixWorld); smoke.emit(W3.x, W3.y, W3.z, (Math.random() - 0.5) * 0.6, 1.2, (Math.random() - 0.5) * 0.6, 0.35, 2.4, 0.3, 1.9, 0.12, 0.115, 0.12); }
      } else {
        police?.frame.begin(); const tx = clamp(x, 0.8, 2); seat(me.root, path, s, tx, 0.22); me.pose(-0.01, 0, 0, 0.5, 0); light(me, path, s, tx, S); tails(me, 0.3, true);
        [[3.1, -3.7, 0.62], [-5.4, -2.7, 0.2]].forEach(([ds, ox, rel], i) => { const v = cops[i]; if (!v) return; v.root.visible = true; seat(v.root, path, path.closed ? s + ds : clamp(s + ds, 0, path.L), tx + ox, rel); v.pose(0, 0, 0, 0.3, 0); light(v, path, s, tx, S); v.root.updateMatrixWorld(); tails(v, 0.1, false); police.beacon(v, clock + i * 0.8); });
      }
      if (!wreck) police?.frame.end();
      sample(path, s, o); const T = Math.min(1, K.t / 10), z = 1 - (1 - T) ** 3;
      const far = (me.bike ? me.view.wreck : 9.4) * (f.zoom || 1); if (first || K.far !== far) { K.far = far; K.az = roomFor(path, s, me.root.position, o.h, far, !wreck); }
      orbitCam(me.root.position, o.h + (wreck ? Math.PI + K.az * (1 - 0.26 * z) : K.az * (0.74 + 0.26 * z)), 0.1 + 0.03 * z, far, 1.0, 44, f.x, f.y);
      if (S.tunnel) camera.position.y = Math.min(camera.position.y, o.y + 4.5);
      camera.updateMatrixWorld(); mp.set(o.x, o.y, o.z); mn.set(0, 1, 0); rain.mesh.visible = S.wetNow && !S.tunnel; still(o.x, o.y, o.z, o.h, dt);
    }
  }

  function burst(type, x, ev = {}) {
    if (type === 'blow') { blow(ev, ev.S || now); return; } if (type === 'fall') { comesOff(ev, ev.S, x); return; }
    const S = ev.S; const V = S ? S.B.V : 20;
    if (type === 'hit' || type === 'wall' || type === 'clash') impact(ev, S);
    else if (type === 'police') { if (ev.ds != null) impact(ev, S); if (ev.ds == null || ev.type === 'takedown') police?.burst(ev, S); }
    else if (type === 'near') ink?.pass(x);
    else if (type === 'smash') { const R = me.root.position; for (let i = 0; i < 10; i++) smoke.emit(R.x, R.y + 0.8, R.z, (Math.random() - 0.5) * 6 + V * 0.3 * Math.sin(cam.yaw), Math.random() * 2, (Math.random() - 0.5) * 6 - V * 0.3 * Math.cos(cam.yaw), 0.4, 2, 0.3, 0.8, 0.2, 0.14, 0.09); }
    else if (type === 'chirp') { const f = me.wheels[0].hub.position; W3.set(f.x, 0.1, f.z).applyMatrix4(me.root.matrixWorld); for (let i = 0; i < 9; i++) smoke.emit(W3.x + (Math.random() - 0.5) * 0.3, W3.y, W3.z + (Math.random() - 0.5) * 0.3, (Math.random() - 0.5) * 2.4 + V * 0.35 * Math.sin(cam.yaw), 0.4 + Math.random() * 0.6, (Math.random() - 0.5) * 2.4 - V * 0.35 * Math.cos(cam.yaw), 0.3, 1.5, 0.3 * (ev.hard || 0.5), 0.7, 0.2, 0.2, 0.215); }
    else if (type === 'file') { const R = me.root.position; for (let i = 0; i < 24; i++) sparks.emit(R.x, R.y + 1, R.z, (Math.random() - 0.5) * 8 + V * Math.sin(cam.yaw), 2 + Math.random() * 5, (Math.random() - 0.5) * 8 - V * Math.cos(cam.yaw), 0.5 + Math.random() * 0.3, R.y); }
  }

  return {
    scene, camera, update, applyConfig, applyQuality, burst, renderMirror, renderRear, get cabin() { return cabin; }, seated: () => seated, setRadio(r) { radio = r; }, setOutro, outro: () => park && park.kind, outroTime: () => (park ? park.t : 0), skipOutro(t) { if (park) park.t = Math.max(park.t, t); }, outroBlack: () => park?.black || 0, get arrest() { return arrest; },
    /** somebody as he is drawn, by his name in the rules: for whoever wants to measure the picture (test/figures-fall.test.mjs) */
    figure: (id) => (id === 'YOU' ? me : rivals[now.rivals.findIndex((r) => r.id === id)] || null),
    /** the bike comes in: 'garage' or 'drive'. False when it has no entrance, or there is no room for one. leave: at once, and everything is where it would have been */
    enter(where, S = now) { if (!enter || !enters(me.kind)) return false; if (where === 'drive' && (S.house || S.pi || S.cars.some((c) => !c.pi && c.d > S.d - 24 && c.d < S.d + 7 && Math.abs(c.x - S.x) < 3.2))) return false; cam.first = true; return enter.begin(me, where, { V0: where === 'drive' ? S.B.V : 0, place: placeOf(me.kind, where, place.id) }); },
    leave() { if (!enter?.on) return false; enter.stop(); cam.first = true; return true; }, entering: () => !!enter?.on, coming: () => !!enter?.going, entered: () => enter?.over(), waited(ms) { if (enter?.on) { enter.E.begun += ms; enter.E.wait += ms; } }, get entrance() { return enter; },
    recut() { cam.first = true; }, // a new lens, the same night
    /** the race of light: what engine.js tells it (light-view.js) */ get light() { return lit6; },
    /** the sun's shadows, before the mirrors and the picture. on: 0..1, the rung. may: could it ever stand here (ladder.top)? */
    /** a sky without a sun: the lamps are the light here */ get dark() { return !sunMax; },
    sun, renderSun(on, may) { sun.render(on, may); }, env, renderSky(on) { env.render(on, me.root.position); }, cuts: () => cuts,
    /** who has a movement of his own. Asked when everything stands where it will be drawn (engine.js, after settlePlaces) */
    movers, stir() { if (!stirs) return; for (const v of [me, ...rivals, ...units]) if (v?.root.visible) { movers.add(v.root, v.root.matrixWorld, v.W, v.bike ? 1.5 : 1.35, v.L / 2, v === me); const w = v.afoot_?.(); if (w?.on) movers.add(w.root, w.root.matrixWorld, 0.4, 1.9, 0.4); } police?.each((v) => movers.add(v.root, v.root.matrixWorld, v.W, 1.7, v.L / 2)); },
    /** photo mode: the lens, the sun and the seat are put away as they are, and come back as they were */
    hold(on) { if (on) { enter?.stop(); } if (on) kept = { cam: { ...cam }, seated, sunAz, sunUp }; else if (kept) { Object.assign(cam, kept.cam); ({ seated, sunAz, sunUp } = kept); kept = null; } }, player: () => me,
    /** your car as it left the shop, wherever it stands. dented: is there anything to beat out */
    mend() { steam = owed = 0; me.heal(); }, get dented() { return me.dents.length > 0 || steam > 0; },
    snap(keep) { enter?.stop(); if (!keep) clean(); for (const v of [me, ...rivals, ...units]) v?.afresh(); cam.first = true; skids.clear(); smoke.clear(); wipeBands(); ink?.clear(); police?.clear(); },
    time: () => look, sizeMirror,
    resize(w, h) { rain.h = h; aspect = w / h; camera.aspect = aspect; camera.updateProjectionMatrix(); },
    /** the other cars, the police, the seat: things a drive will want that are not on the scene when it opens (warm.js builds what they need). The seat first: its shaders take longest.
     *  Call the first with the milliseconds it may take until it says true, then the next */
    all: () => makeLater(), wreck,
    stock: () => [sharpen, bare ? all(inside) : (ms) => { const t = performance.now(); came ||= t; return inside(ms) || !!cabinM || ms === Infinity || t - came > 3000; }, makeLater, wreck, all(() => { if (lite || isPhone() || me.bike || me.dents.length) return; me.dent({ x: 0, y: 0.52, z: -me.L / 2 }, { x: 0, y: 0, z: 1 }, 0.1); me.heal(); }), /* one blow behind the cover: the copy it is folded on is there, and the first real one costs a third */ ...(bare ? [] : COP_SHAPES.map((a) => sliced(shapes(...a)))), all(() => { police?.warm(); police?.hide(); }), all(() => enter?.prepare(me))],
    /** when all that is done: the shapes of the cars you have not picked, so that picking one is only a change of paint. True when there are no more */
    sharpen,
    /** what the switch in the garage wants, made before anybody throws it: the machine in the colour that is picked there, its rider, and what stands under the cloth. True when it is there. Asked again after another colour or a race that is won */
    other: (() => { let work = null, of = '', done = false; return (ms, both) => { if (bare) return true; const lid = clothesThere(), here = !!dressedAs('vektor', lid, 1), key = `${lid}${here}${!!both}`; if (!here && cfg.line?.used) soon(); /* who has been in there before gets his clothes ahead of time, anybody else when he throws the switch */ if (key !== of) { of = key; done = false; work = slices(here ? shapes('vektor', 1, false, lid) : machine('vektor', 1)); } if (done) return true; if (!work(ms)) return false; return (done = lit6.lay(ms, both)); }; })(),
    soon,
    spare: ((rest) => (ms) => sharpen(ms) && rest(ms))(sliced((function* () { for (const k of Object.keys(CARS)) if (k !== cfg.car) yield* shapes(k, 1); })())), wipe: wipe.material,
    /** another map at once, from the menu. circuit.js already has it in use */
    move(laid, keep = false, also = null) { /* keep: the old one is not given back, it is returned. also: another one that is kept */ enter?.stop(); const old = place; place = laid || createPlace(mapId, lite, cfg.quality).now(); scene.remove(old.root); if (!keep) old.free(Infinity, place, also); place.enter(scene); settle(place); if (cfg.weather) applyConfig(cfg); sun.stale(); cam.first = true; skids.clear(); smoke.clear(); police?.clear(); return keep ? old : null; },
    /** the same beside the one you look at, from the menu */
    beside: (P, all = false) => P.spread(renderer, camera, !all, (Q) => company(Q, all)),
    /** the next map, to be built while you drive: a function to call every frame (place.js, spread), with .into(from, to) for when it is ready */
    prepare(id) {
      const next = createPlace(id, lite), work = next.spread(renderer, camera, false, (P) => company(P, true));
      return Object.assign((ms, log, bytes) => work(ms, log, bytes), {
        id, drop: () => { leaving.push(next); },
        /** put it in the place of this one. from and to are the same spot in both, so that the camera is carried across with you */
        into(from, to) { scene.remove(place.root); leaving.push(place); place = next; place.enter(scene); settle(place); const c = Math.cos(to.h - from.h), n = Math.sin(to.h - from.h); cam.yaw += to.h - from.h; cam.want += to.h - from.h; cam.nose += to.h - from.h; cuts++; sun.stale(); movers.clear(); skids.clear(); police?.clear(); for (const q of [smoke, sparks]) q.carry((o) => { const x = o.x - from.x, z = o.z - from.z, vx = o.vx; o.x = to.x + x * c - z * n; o.y += to.y - from.y; o.z = to.z + x * n + z * c; o.vx = vx * c - o.vz * n; o.vz = vx * n + o.vz * c; if (o.f != null) { o.f += (x - (o.fx - from.x)) * o.gx + (z - (o.fz - from.z)) * o.gz + to.y - from.y; o.fx = o.x; o.fz = o.z; o.gx = o.gz = 0; } }); },
      });
    },
    get houses() { return houses; }, get races() { return races; }, get place() { return place; }, leaving: () => leaving.length,
    /** gives everything back to the graphics card, so another map can be built with the same renderer */
    /** where on the screen the head of a rider is who is drawing back to strike you, shares of its width and height */
    marks(S) { let k = null; S.rivals.forEach((r, i) => { const b = r.brawl, v = rivals[S.roam || S.duel ? r.idx : i]; if (k || !b || b.phase !== 'hold' || (b.mark && b.mark !== 'YOU') || b.down > 0 || b.stun > 0 || !v?.root.visible) return; W3.copy(v.root.position); W3.y += 1.95; W3.project(camera); if (W3.z < 1 && Math.abs(W3.x) < 1 && Math.abs(W3.y) < 1) k = [(W3.x + 1) / 2, (1 - W3.y) / 2]; }); return k; },
    get ink() { return ink; }, sweep, dispose() { gone = true; sun.dispose(); env.dispose(); lit6?.dispose(); ink?.dispose(); me?.dispose(); races?.dispose(); houses.dispose(); roadUniforms.tMirror.value = null; roadUniforms.uMirror.value = 0; scene.traverse((m) => { m.geometry?.dispose?.(); if (m.isInstancedMesh) m.dispose(); const a = m.material; if (a) (Array.isArray(a) ? a : [a]).forEach((k) => { for (const u in k.uniforms || {}) k.uniforms[u].value?.isTexture && k.uniforms[u].value.dispose(); k.dispose(); }); }); for (const p of [place, ...leaving]) p.free(); mirror?.dispose(); soft?.dispose(); wipe.material.dispose(); wipe.dispose(); cabin?.dispose(); mirror = soft = null; scene.clear(); },
  };
}
export { lerp };
