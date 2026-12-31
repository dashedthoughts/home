// The police on the road: their cars, the sweeping lamps, road blocks, spikes, flares and the helicopter.
// world.js hands over its helpers (seat a car on the road, light it, ground it) and calls update() once a frame. Logic is in ../police.js.
import { pitchAt, heaveAt } from './stance.js';
import * as THREE from 'three';
import { paths, main, sample, wrap } from '../track/circuit.js';
import { U, LEAN } from './lib.js';
import { createVehicle, vehicleMaterial, dress, SLOT, carForm, made } from './vehicles.js';
import { createGlows, createSkids } from './fx.js';
import { DRAWN } from '../police.js';
import { LAMP_PACE } from '../busted.js';

const { PAINT, STRIPE, TRIM, RUBBER, METAL, HEAD, TAIL, RED, BLUE, LENS } = SLOT;
const col = (h) => new THREE.Color(h), clamp = (v, a, b) => (v < a ? a : v > b ? b : v), PI = Math.PI;
const CR = col('#ff1424'), CB = col('#2448ff'), WHITE = col('#dfeaff'), AMBER = col('#ff8a1c'), FLARE = col('#ff3a22'), FIRE = col('#ff7a2a'), GREENL = col('#36ff8c');
// Four cars that really are used for this, drawn by us (cops/): the black and white saloon, the fast coupe beside it, the tall off-roader with a rack of
// spotlights, and the captain's black one with nothing on its roof. The word on them is the game's own; no crest, no real force. bar = where its lamps shine from: [_, y, z, half their distance],
// top = how high the light over the street hangs, red = both its lamps are red, nose = where it smokes from
const LOOK = {
  patrol: { kind: 'copPatrol', police: true, red: true, paint: { body: '#dfe2e6', stripe: '#08080b', trim: '#0e0e12', flake: 0 }, plate: '#d3121e', bar: [0, 1.6, 0.16, 0.42], top: 1.58, tall: 1.45, roof: [1.457, 0.66, 0], nose: -1.55 },
  swift: { kind: 'copSwift', police: true, red: true, paint: { body: '#dfe2e6', stripe: '#08080b', trim: '#0e0e12', flake: 0 }, plate: '#d3121e', bar: [0, 1.475, 0.28, 0.42], top: 1.46, tall: 1.37, roof: [1.366, 0.54, 0.09], nose: -1.45 },
  heavy: { kind: 'copHeavy', police: true, red: true, paint: { body: '#dfe2e6', stripe: '#08080b', trim: '#0e0e12', flake: 0 }, plate: '#d3121e', bar: [0, 2.02, 0.4, 0.42], top: 1.98, tall: 1.84, roof: [1.9, 1.0, 0], spots: [0.285, 1.96, 0], nose: -1.6 },
  elite: { kind: 'copElite', police: true, red: true, paint: { body: '#08080b', stripe: '#050507', trim: '#0b0b0e', flake: 0.45 }, bar: [0, 0.51, -2.36, 0.27], back: [1.1, 1.5, 0.2], top: 0.8, tall: 1.34, nose: -1.5, hidden: true },
};

/** the shapes these cars are made of, for whoever builds them ahead of time (shapes in vehicles.js) */
const NEAR = 0.5, FAR = 0.3, AWAY = LEAN ? 14 : 38; // far off a car is a simpler drawing of itself: half the work, and nobody can see it
export const COP_SHAPES = [NEAR, FAR].flatMap((q) => Object.values(LOOK).map((l) => [l.kind, q, !!l.police]));

/** boxes, balls and rods with a paint slot, joined into one shape the vehicle shader can draw */
export function joined(list) {
  const p = [], n = [], s = [], ix = []; let c = 0;
  for (const [g, slot, ...m] of list) { if (m.length) g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(m[0], m[1], m[2]), new THREE.Quaternion().setFromEuler(new THREE.Euler(m[3] || 0, m[4] || 0, m[5] || 0)), new THREE.Vector3(1, 1, 1))); const P = g.attributes.position, N = g.attributes.normal; for (let i = 0; i < P.count; i++) { p.push(P.getX(i), P.getY(i), P.getZ(i)); n.push(N.getX(i), N.getY(i), N.getZ(i)); s.push(slot); } const I = g.index; if (I) for (let i = 0; i < I.count; i++) ix.push(c + I.getX(i)); else for (let i = 0; i < P.count; i++) ix.push(c + i); c += P.count; }
  const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); o.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); o.setAttribute('aS', new THREE.Float32BufferAttribute(s, 1)); o.setIndex(ix); return o;
}
const Bx = (w, h, d) => new THREE.BoxGeometry(w, h, d), Cy = (r0, r1, l, seg = 10) => new THREE.CylinderGeometry(r0, r1, l, seg), Ball = (x, y, z, a = 18, b = 12) => { const g = new THREE.SphereGeometry(1, a, b).scale(x, y, z); g.computeVertexNormals(); return g; };

export function createPoliceView(h) {
  const { add, hideInMirror, seat, light, tails, smoke, sparks, camera } = h;
  const glows = createGlows(150, { gain: 1 }), pools = createGlows(70, { gain: 1, flat: true }), skids = createSkids(360);
  add(glows.mesh); add(pools.mesh); add(skids.mesh); hideInMirror.push(pools.mesh, skids.mesh);
  const V = new THREE.Vector3(), V2 = new THREE.Vector3(), o = {}; let clock = 0, calm = false;

  // ---- numbers on the roof and doors, drawn once
  const numbers = {};
  function number(text, ink) {
    const k = text + ink; if (numbers[k]) return numbers[k]; const c = document.createElement('canvas'); c.width = 128; c.height = 64; const g = c.getContext('2d'); g.fillStyle = ink; g.font = '900 58px "Rajdhani", "Arial Narrow", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, 64, 35);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return (numbers[k] = new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, color: '#8c8c96', polygonOffset: true, polygonOffsetFactor: -2 }));
  }
  const plateG = new THREE.PlaneGeometry(1, 0.5);
  // the cars come from a pool that grows as they are needed, so a run that never meets the captain never builds her car
  const pool = { patrol: [], swift: [], heavy: [], elite: [] }, held = new Map(); let no = 11;
  function make(role) {
    const L = LOOK[role], v = createVehicle(L.kind, L.paint, { q: NEAR, police: true }); v.role = role; v.look = L; v.root.visible = false;
    if (L.red) for (const k of ['uCol', 'uMt']) v.mat.uniforms[k].value[BLUE].copy(v.mat.uniforms[k].value[RED]); // in the east every lamp on them is red
    if (L.plate) { no += 7; const d = new THREE.Mesh(plateG, number(String(no % 90 + 10), L.plate)); d.scale.set(0.62, 0.66, 1); d.position.set(0, L.roof[0], L.roof[1]); d.rotation.set(-PI / 2 + L.roof[2], 0, 0); d.renderOrder = 5; v.body.add(d); (v.signs ||= []).push(d); } // its number, on the roof, for the helicopter
    const [skin, glass] = v.body.children, own = [skin.geometry, glass.geometry, ...v.wheels.map((w) => w.spin.children[0].geometry)]; let far = false;
    /** m metres off: from AWAY on the simpler drawing of it, if that is made already, and back a little nearer than that, so nothing flickers */
    v.away = (m) => { const on = m > (far ? AWAY - 6 : AWAY); if (on === far || (on && !made(L.kind, FAR, true))) return; far = on; let g = own; if (on) { const { G, parts } = carForm(L.kind, FAR, true); g = [G.body, G.glass, ...v.wheels.map((w) => parts[`w${L.kind}${FAR}${w.r}${w.tw}`])]; } skin.geometry = g[0]; glass.geometry = g[1]; v.wheels.forEach((w, i) => { if (g[i + 2]) w.spin.children[0].geometry = g[i + 2]; }); };
    add(v.root); pool[role].push(v); v.id = 0; return v;
  }
  const duo = [make('patrol'), make('patrol')];
  // police.js never calls more cars than there are models. Should it ever happen, the nearest cars are the ones you see
  let cops = []; const furthest = (u) => { let q = null, far = u.gap; for (const c of cops) if (c.role === u.role && held.has(c.id) && c.gap > far) { far = c.gap; q = c; } if (!q) return null; const v = held.get(q.id); held.delete(q.id); return v; };
  const take = (u) => { let v = held.get(u.id); if (v && v.role === u.role) return v; if (v) { v.id = 0; v.root.visible = false; held.delete(u.id); } // a new run counts its cars from one again
     v = pool[u.role].find((q) => !q.id) || (pool[u.role].length < DRAWN[u.role] ? make(u.role) : furthest(u)); if (v) { v.id = u.id; v.heal(); held.set(u.id, v); } return v; };

  // ---- the lamps. Each car carries two that turn: red one way, blue the other. The nearest four light the street itself, in every shader (U.uCopP)
  const near = [], lie = [0, 0]; // lie: how the road slopes under the last car that was lit, for the torches
  function lamps(v, t, x, y, z, k, back = 0) {
    const g = v.mat.uniforms.uSee.value; k *= 0.45 + 0.55 * g; // a car that stands aside for the lens (world.js) lights the road less: nobody can see where so much light would come from
    const L = v.look, a = L.hidden && !calm ? (Math.floor(t * 9) % 4 < 2 ? 0 : PI) + (Math.floor(t * 18) % 2) * 0.3 : t * 6.6, face = v.root.rotation.y, m = v.mat.uniforms.uMt.value, ra = a - face, ba = PI - a * 1.07 - face;
    const rx = Math.sin(ra), C2 = L.red ? CR : CB, rz = -Math.cos(ra), bx = Math.sin(ba), bz = -Math.cos(ba), cx = camera.position.x - x, cz = camera.position.z - z, cd = Math.hypot(cx, cz) || 1, fr = Math.max(0, (rx * cx + rz * cz) / cd) ** 10, fb = Math.max(0, (bx * cx + bz * cz) / cd) ** 10;
    m[RED].w = (1.2 + 7 * fr) * k; m[BLUE].w = (L.red ? 1.2 + 7 * fb : 1.6 + 9 * fb) * k;
    const far = 1 + cd * 0.012;
    if (g > 0.05) for (const [sg, c, f] of [[-1, CR, fr], [1, C2, fb]]) { V.set(sg * L.bar[3], L.bar[1], L.bar[2]).applyMatrix4(v.body.matrixWorld); glows.add(V.x, V.y, V.z, (1.3 + 5.2 * f) * far, c, (0.35 + 1.0 * f) * k * g); if (f > 0.5) glows.add(V.x, V.y, V.z, (0.5 + 0.9 * f) * far, WHITE, 0.5 * f * k * g); }
    if (L.hidden && g > 0.05) for (const [sg, c, f] of [[-1, CR, fr], [1, C2, fb]]) { V.set(sg * L.back[2], L.back[0], L.back[1]).applyMatrix4(v.body.matrixWorld); glows.add(V.x, V.y, V.z, 1.7 + 3.2 * f, c, (0.45 + 0.7 * f) * k * g); } // nothing on its roof, and black: at night it is these you see
    // light on the road lies as the road does: on a climb a level patch would be cut off where it goes under the asphalt
    const e = v.root.matrixWorld.elements, flat = e[5] < 0.9 * Math.hypot(e[4], e[5], e[6]), nx = flat ? 0 : -e[4] / e[5], nz = flat ? 0 : -e[6] / e[5]; lie[0] = nx; lie[1] = nz;
    const cast = (ax, az, d, s, c, a, len) => { const pitch = Math.atan(nx * ax + nz * az); pools.add(x + ax * d, y - L.top + 0.22 + (nx * ax + nz * az) * d, z + az * d, s, c, a, len, Math.atan2(ax, -az), pitch, Math.atan((nz * ax - nx * az) * Math.cos(pitch))); };
    if (cd < 130) { cast(rx, rz, 5.5, 5.5, CR, 0.2 * k, 12); cast(bx, bz, 5.5, 5.5, C2, (L.red ? 0.12 : 0.26) * k, 12); }
    if (L.spots && g > 0.05) { const fx = -Math.sin(face), fz = -Math.cos(face), s = Math.max(0, (fx * cx + fz * cz) / cd); for (const sx of [-1, 1]) { V.set(sx * L.spots[0], L.spots[1], L.spots[2]).applyMatrix4(v.body.matrixWorld); glows.add(V.x, V.y, V.z, (0.6 + 2.6 * s ** 6) * far, WHITE, (0.12 + 0.75 * s ** 3) * g); } if (cd < 130) cast(fx, fz, 15, 5, WHITE, 0.16, 20); } // the rack of spotlights, down the road ahead of it
    // a car right behind you: its beams run on past yours, down the road in front, each time they come round
    if (back > 0) { const h = v.root.rotation.y, fx = Math.sin(-h), fz = -Math.cos(h); for (const [ax, az, c] of [[rx, rz, CR], [bx, bz, C2]]) { const f = ax * fx + az * fz; if (f > 0.35) cast(ax, az, 17, 7, c, 0.2 * back * (f - 0.35) * k, 34); } }
    near.push({ d: cd, x, y, z, rx, rz, bx: L.red ? 0 : bx, bz: L.red ? 0 : bz, k: k * (1 + 0.4 * back) * (L.red ? 0.65 : 1) });
  }
  /** used by the closing shot, where the sim has stopped */
  function beacon(v, t) { v.root.updateMatrixWorld(); lamps(v, t, v.root.position.x, v.root.position.y + v.look.top, v.root.position.z, 1); }

  // ---- things on the road
  const propM = dress(vehicleMaterial(), { body: '#e8e6df', stripe: '#d4141e', trim: '#0d0d10', flake: 0 }), P2 = { uniforms: propM.uniforms };
  const barrierG = joined([...[0, 1, 2, 3, 4].map((i) => [Bx(0.3, 0.34, 0.05), i % 2 ? STRIPE : PAINT, -0.6 + i * 0.3, 0.86, 0]), [Bx(0.06, 0.95, 0.06), TRIM, -0.6, 0.48, 0.05], [Bx(0.06, 0.95, 0.06), TRIM, 0.6, 0.48, 0.05], [Bx(0.08, 0.05, 0.7), TRIM, -0.6, 0.03, 0.05], [Bx(0.08, 0.05, 0.7), TRIM, 0.6, 0.03, 0.05], [Cy(0.07, 0.07, 0.12), TAIL, -0.6, 1.1, 0], [Cy(0.07, 0.07, 0.12), TAIL, 0.6, 1.1, 0]]);
  const spikeG = joined([[Bx(1.6, 0.05, 0.62), TRIM, 0, 0.03, 0], [Bx(1.6, 0.012, 0.05), PAINT, 0, 0.062, -0.29], [Bx(1.6, 0.012, 0.05), PAINT, 0, 0.062, 0.29], ...Array.from({ length: 24 }, (_, i) => [new THREE.ConeGeometry(0.022, 0.16, 5), METAL, -0.74 + (i % 8) * 0.21, 0.13, -0.18 + Math.floor(i / 8) * 0.18])]);
  const keep = (g, n) => Array.from({ length: n }, () => { const m = new THREE.Mesh(g, propM); m.visible = false; m.rotation.order = 'YXZ'; add(m); return m; });
  const barriers = keep(barrierG, 12), strips = keep(spikeG, 12);

  // ---- the helicopter
  const heliM = dress(vehicleMaterial(), { body: '#1c1f27', stripe: '#7a4dff', trim: '#08080b', flake: 0 }), heli = new THREE.Group(); heli.rotation.order = 'YXZ'; heli.visible = false; add(heli);
  heli.add(new THREE.Mesh(joined([[Ball(1.05, 1.05, 2.1), PAINT, 0, 0, -0.4], [Ball(0.9, 0.78, 1.2), LENS, 0, 0.1, -1.55], [Ball(0.6, 0.45, 1.3), PAINT, 0, 1.0, 0.1], [Cy(0.14, 0.42, 5.2, 12), PAINT, 0, 0.35, 3.9, PI / 2, 0, 0], [Bx(0.1, 1.5, 0.8), STRIPE, 0, 0.95, 6.4, 0.35, 0, 0], [Bx(1.9, 0.07, 0.5), PAINT, 0, 0.42, 5.6], [Bx(0.12, 0.34, 3), STRIPE, 1.03, -0.05, 0], [Bx(0.12, 0.34, 3), STRIPE, -1.03, -0.05, 0], [Cy(0.12, 0.12, 0.9), METAL, 0, 1.5, 0.1],
    ...[-1, 1].flatMap((s) => [[Cy(0.06, 0.06, 3.4), TRIM, s * 1.05, -1.45, -0.3, PI / 2, 0, 0], [Cy(0.045, 0.045, 0.9), TRIM, s * 0.85, -1.05, -1.0, 0, 0, s * 0.45], [Cy(0.045, 0.045, 0.9), TRIM, s * 0.85, -1.05, 0.5, 0, 0, s * 0.45]]), [Ball(0.3, 0.3, 0.34), TRIM, 0, -1.05, -1.5], [Cy(0.22, 0.22, 0.06, 16), HEAD, 0, -1.25, -1.66, 1.0, 0, 0]]), heliM));
  const rotor = new THREE.Group(); rotor.position.set(0, 1.98, 0.1); heli.add(rotor); { const m = new THREE.Mesh(joined([[Bx(10.4, 0.05, 0.3), TRIM], [Bx(0.3, 0.05, 10.4), TRIM]]), heliM); rotor.add(m); }
  const discM = new THREE.MeshBasicMaterial({ color: '#8fa0c4', transparent: true, opacity: 0.07, depthWrite: false, side: THREE.DoubleSide }), disc = new THREE.Mesh(new THREE.CircleGeometry(5.2, 40).rotateX(-PI / 2), discM); disc.position.set(0, 2.02, 0.1); heli.add(disc);
  // the beam: a cone of lit haze, brightest near the lamp, open at the end
  const beamM = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { uA: { value: 0 }, uTime: U.uTime },
    vertexShader: 'varying float vL; varying vec3 vN, vP; void main(){ vL = position.y; vec4 w = modelMatrix * vec4(position, 1.); vP = w.xyz; vN = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: 'uniform float uA, uTime; varying float vL; varying vec3 vN, vP; void main(){ float f = pow(abs(dot(normalize(vN), normalize(cameraPosition - vP))), 1.8); float haze = .75 + .25 * sin(vP.x * .21 + uTime * 1.3) * sin(vP.y * .17 - uTime * .7) ; gl_FragColor = vec4(vec3(.72, .84, 1.) * f * haze * uA * (.16 + .84 * pow(max(0., 1. - vL), 1.6)), 1.); }' });
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(1, 0.035, 1, 40, 1, true).translate(0, 0.5, 0), beamM); beam.frustumCulled = false; beam.renderOrder = 7; beam.visible = false; add(beam); hideInMirror.push(beam);
  const UP = new THREE.Vector3(0, 1, 0);
  function fly(S, dt) {
    const q = S.heli, on = !!q; heli.visible = on; beam.visible = on; U.uHeliI.value = 0; if (!on) return;
    heli.position.set(q.x, q.y, q.z); const sp = Math.hypot(q.vx, q.vz); heli.rotation.set(-Math.min(0.24, sp * 0.0032), -q.h, -q.bank); rotor.rotation.y += dt * 38; heliM.uniforms.uRp.value.set(q.x, q.y - 30, q.z); heliM.uniforms.uLamp.value = 0.25; heliM.uniforms.uMt.value[HEAD].w = 9;
    heli.updateMatrixWorld(); V.set(0, -1.25, -1.66).applyMatrix4(heli.matrixWorld); V2.set(q.lx, q.ly ?? 0, q.lz).sub(V); const len = V2.length(); V2.divideScalar(len);
    beam.position.copy(V); beam.quaternion.setFromUnitVectors(UP, V2); const R = len * 0.068; beam.scale.set(R, len, R); beamM.uniforms.uA.value = 0.16 * q.on;
    U.uHeliP.value.copy(V); U.uHeliD.value.copy(V2); U.uHeliI.value = q.on; const look = Math.max(0, -(V2.x * (V.x - camera.position.x) + V2.y * (V.y - camera.position.y) + V2.z * (V.z - camera.position.z)) / (V.distanceTo(camera.position) || 1));
    glows.add(V.x, V.y, V.z, 5 + 22 * look ** 6, WHITE, 0.9 * q.on); pools.add(q.lx, (q.ly ?? 0) + 0.05, q.lz, len * 0.12, WHITE, 0.07 * q.on, len * 0.12, 0, -Math.atan(lie[1]), Math.atan(lie[0]));
    const bl = Math.sin(clock * 7) > 0.6; V.set(-1.1, 0, 0).applyMatrix4(heli.matrixWorld); glows.add(V.x, V.y, V.z, 2.4, CR, 0.7); V.set(1.1, 0, 0).applyMatrix4(heli.matrixWorld); glows.add(V.x, V.y, V.z, 2.4, GREENL, 0.6); if (bl) { V.set(0, 1.6, 6.5).applyMatrix4(heli.matrixWorld); glows.add(V.x, V.y, V.z, 5, WHITE, 1); }
  }

  /** a lens inside the beam sees only its edges: the haze steps back round it. For the cut scene, whose lens stands beside your car */
  function cone(p) { if (!beam.visible) return; beam.updateMatrixWorld(); V.copy(p); beam.worldToLocal(V); beamM.uniforms.uA.value *= V.y > 1.3 ? 1 : clamp((Math.hypot(V.x, V.z) / Math.max(0.035, V.y) - 1.1) / 0.7, 0, 1); }

  // ---- per frame
  const guests = []; // lamps that belong to no car: a siren going by outside a shut door (safehouses.js), the riders of a street fight and those still on their way (world.js)
  function update(S, dt, { play, on, still = false, scene = false }) { // scene: the cut scene of an arrest. Nobody moves, and nobody's lamps strobe
    clock += dt * (still ? 0.4 : scene ? LAMP_PACE : 1); calm = still || scene; // with flashes turned off the lamps turn slowly and never strobe
    glows.begin(); pools.begin(); near.length = 0;
    const all = S.posts?.length ? S.cops.concat(S.posts) : S.cops;
    for (const [id, v] of held) if (!all.some((u) => u.id === id)) { v.id = 0; v.root.visible = false; v.root.rotation.z = 0; held.delete(id); for (let k = 0; k < 2; k++) skids.lay(id % 40 * 2 + k, 0, 0, 0, 0, 0, 0); }
    for (const k in pool) for (const v of pool[k]) if (!v.id) v.root.visible = false;
    cops = all; for (const u of cops) u.gap = Math.abs(u.d - S.d);
    for (const u of all) {
      const v = take(u); if (!v) continue; const g = u.d - S.d; v.root.visible = Math.abs(g) < 900; if (!v.root.visible) continue;
      const path = paths[u.pi], s = u.pi ? u.bs : u.d, B = u.B, sc = v.look.tall / 1.4; v.away(Math.abs(g)); let lift = 0, flip = 0;
      if (u.out === 2) { const t = clamp(u.outT / 1.35, 0, 1), a = (u.spin > 0 ? 1 : -1) * PI * (u.id % 2 ? 2 : 3) * (1 - (1 - t) ** 2.2); flip = a; lift = ((1 - Math.cos(a)) / 2) * 1.32 * sc + Math.abs(Math.sin(a)) * 0.55 * (1.4 - t); }
      seat(v.root, path, s, u.x, B.phi + B.beta, 0, lift); if (flip) v.root.rotation.z += flip; else if (u.tipR || u.tipP) { v.root.rotation.z -= u.tipR; v.root.rotation.x += u.tipP; v.root.position.y += Math.sin(Math.abs(u.tipR)) * v.W * 0.8 + Math.max(Math.sin(Math.abs(u.tipP)) * 1.4, Math.sin(Math.abs(u.tipP)) * 2.45 - 0.08); }
      const steer = clamp(B.steer * 0.42 / (1 + Math.abs(B.V) * 0.012), -0.6, 0.6); if (scene) v.pose(0, 0, 0, clamp(B.steer * 0.42, -0.5, 0.5), 0); else v.pose(pitchAt(B.pitch * 1.4, B.V), B.roll * 1.5, heaveAt(B.heave, B.V) + B.bump + (u.scrape && B.V > 5 ? Math.sin(clock * 60) * 0.006 : 0), steer, B.wf * dt, B.wr * dt);
      light(v, path, s, u.x, S); v.brake(u.out || u.job === 'parked' ? 0 : u.brake ? 1 : 0); v.root.updateMatrixWorld();
      if (flip) { v.mat.uniforms.uMt.value[TAIL].w = 0.2; } else tails(v, u.out ? 0.02 : u.job === 'parked' ? 0.04 : u.brake ? 1 : 0.12, Math.abs(g) < 70 && !u.out && u.job !== 'parked');
      const R = v.root.position;
      if (u.lights && !u.out) lamps(v, clock + u.id * 0.37, R.x, R.y + v.look.top, R.z, 1, u.pi === S.pi && g < -3 ? clamp(1.35 + g / 32, 0, 1) : 0); else { v.mat.uniforms.uMt.value[RED].w = 0.04; v.mat.uniforms.uMt.value[BLUE].w = 0.04; }
      if (u.job === 'parked' || Math.abs(g) > 160 || dt <= 0 || scene) continue;
      // rubber, smoke and sparks: the same signs your own car gives
      const sin = Math.sin(o2h(path, s) + B.phi), cos = -Math.cos(o.h + B.phi), slide = Math.abs(B.V) > 3 ? B.rubR : 0, slot = (u.id % 40) * 2;
      if (!flip) for (let k = 0; k < 2; k++) { V.set((k ? 1 : -1) * (v.W - 0.12), 0.02, v.wheels[2].hub.position.z).applyMatrix4(v.root.matrixWorld); skids.lay(slot + k, V.x, V.y, V.z, -cos * 0.12, sin * 0.12, slide * 0.55); if (slide > 0.35 && Math.random() < dt * 30) smoke.emit(V.x, V.y + 0.15, V.z, sin * B.V * 0.2 + (Math.random() - 0.5) * 1.6, 0.8, cos * B.V * 0.2 + (Math.random() - 0.5) * 1.6, 0.6, 3.2, 0.42 * slide, 1.1, 0.16, 0.16, 0.18); else if (B.V > 24 && !S.tunnel && Math.random() < dt * (S.wet ? 26 : 5)) smoke.emit(V.x, V.y + 0.1, V.z, sin * B.V * 0.35, 0.9, cos * B.V * 0.35, 0.3, 1.9, S.wet ? 0.14 : 0.06, 0.55, 0.13, 0.13, 0.16); }
      if (u.scrape && B.V > 8 && Math.random() < dt * 80) spray(v, u.scrape * v.W, 0.5, 2, B.V, sin, cos);
      if (u.out) { if (u.outT < 1.2 && B.V > 6 && Math.random() < dt * 90) spray(v, (Math.random() - 0.5) * 1.6, 0.2, 3, B.V, sin, cos); if (Math.random() < dt * 15) { V.set(0, 0.9, v.look.nose).applyMatrix4(v.root.matrixWorld); smoke.emit(V.x, V.y, V.z, sin * B.V * 0.3 + (Math.random() - 0.5) * 0.5, 1.5, cos * B.V * 0.3 + (Math.random() - 0.5) * 0.5, 0.5, 3, 0.34, 1.8, 0.07, 0.068, 0.072); } if (u.outT > 0.2 && u.outT < 6) { V.set(0, 0.7, v.look.nose).applyMatrix4(v.root.matrixWorld); glows.add(V.x, V.y, V.z, 1.6 + Math.random() * 0.8, FIRE, 0.5 * (1 - u.outT / 6)); } }
      else if (u.hp < u.car.hp * 0.45 && Math.random() < dt * 14) { V.set(0, 0.95, v.look.nose).applyMatrix4(v.root.matrixWorld); smoke.emit(V.x, V.y, V.z, sin * B.V * 0.45, 1.3, cos * B.V * 0.45, 0.35, 2.4, 0.24, 1.0, 0.08, 0.08, 0.09); }
    }
    road(S, dt); fly(S, dt); if (scene) { U.uHeliI.value *= 0.4; for (const q of near) q.k *= 0.34; } /* close up they would burn every white door pink */ for (const q of guests.splice(0)) { const a = clock * 6.6 + (q.turn || 0); near.push({ d: q.d || 0, x: q.x, y: q.y, z: q.z, rx: Math.sin(a), rz: -Math.cos(a), bx: Math.sin(PI - a), bz: -Math.cos(PI - a), k: q.k * 1.4 }); }
    near.sort((a, b) => a.d - b.d); for (let i = 0; i < 4; i++) { const q = near[i], p = U.uCopP.value[i], d = U.uCopD.value[i]; if (q && q.d < 150) { p.set(q.x, q.y, q.z, q.k); d.set(q.rx, q.rz, q.bx, q.bz); } else p.w = 0; }
    glows.end(); pools.end();
  }
  const o2h = (path, s) => sample(path, s, o).h;
  function spray(v, x, y, n, sp, sin, cos) { for (let i = 0; i < n; i++) { V.set(x, y * (0.4 + Math.random()), (Math.random() - 0.3) * 2).applyMatrix4(v.root.matrixWorld); const k = 0.35 + Math.random() * 0.45; sparks.emit(V.x, V.y, V.z, sin * sp * k + (Math.random() - 0.5) * 6, 1 + Math.random() * 4.5, cos * sp * k + (Math.random() - 0.5) * 6, 0.25 + Math.random() * 0.45, v.root.position.y + 0.03); } }
  function road(S, dt) {
    const C = S.closure; let nb = 0, ns = 0;
    if (C && Math.abs(C.d - S.d) < 700) {
      light(P2, main, C.d, 0, S); propM.uniforms.uMt.value[TAIL].w = Math.sin(clock * 9) > 0 ? 3.4 : 0.5;
      for (const b of C.barriers) { const m = barriers[nb]; if (!m || b.gone > 1.7) continue; nb++; const t = b.gone, up = t * 7 - t * t * 8; m.visible = true; seat(m, main, b.d + t * b.vs * 0.8, b.x + b.vx * t * 2.6, 0.02 * b.x, 0, Math.max(0, up)); if (t) { m.rotation.x -= t * 7; m.rotation.z += b.vx * t * 4; } else { V.set(-0.6, 1.1, 0).applyMatrix4(m.matrixWorld); if (propM.uniforms.uMt.value[TAIL].w > 1) glows.add(m.position.x, m.position.y + 1.1, m.position.z, 1.3, AMBER, 0.6); } }
      for (const t of S.strips) for (let x = -t.w / 2 + 0.8; x < t.w / 2 - 0.3; x += 1.6) { const m = strips[ns++]; if (!m) break; m.visible = true; seat(m, main, t.d, t.x + x, 0); }
      for (const f of C.flares) { sample(main, f.d, o); const x = o.x + Math.cos(o.h) * f.x, y = o.y - Math.sin(o.cam) * f.x, z = o.z + Math.sin(o.h) * f.x, k = 0.75 + 0.25 * Math.sin(clock * 31 + f.x * 9) * Math.sin(clock * 17 + f.d); if (Math.abs(f.d - S.d) > 420) continue; glows.add(x, y + 0.12, z, 2.1 * k + 0.4, FLARE, 0.85); glows.add(x, y + 0.12, z, 0.5, WHITE, 0.7 * k); pools.add(x, y + 0.03, z, 4.6, FLARE, 0.3 * k, 4.6); if (dt > 0 && Math.random() < dt * 2.2 && Math.abs(f.d - S.d) < 150) smoke.emit(x, y + 0.25, z, 0.5, 1.1, 0.3, 0.2, 1.9, 0.16, 1.7, 0.3, 0.1, 0.09); }
    }
    for (; nb < barriers.length; nb++) barriers[nb].visible = false; for (; ns < strips.length; ns++) strips[ns].visible = false;
  }
  function hide() { for (const k in pool) for (const v of pool[k]) v.root.visible = false; for (const m of [...barriers, ...strips]) m.visible = false; heli.visible = beam.visible = false; U.uHeliI.value = 0; for (const p of U.uCopP.value) p.w = 0; glows.begin(); glows.end(); pools.begin(); pools.end(); }
  /** a knock or a wreck near you: sparks where the metal met */
  function burst(e, S) {
    const u = S.cops.concat(S.posts || []).find((q) => q.id === e.id), v = u && held.get(u.id); if (!v || !v.root.visible) return; v.root.updateMatrixWorld(); const B = u.B; sample(paths[u.pi], u.pi ? u.bs : u.d, o); const sin = Math.sin(o.h + B.phi), cos = -Math.cos(o.h + B.phi), n = e.type === 'takedown' ? 34 : Math.round(5 + 18 * (e.sev || 0.3));
    spray(v, e.side ? e.side * v.W : (Math.random() - 0.5) * 2, 0.7, n, Math.max(8, Math.abs(B.V)), sin, cos);
    if (e.type === 'takedown') for (let i = 0; i < 12; i++) { V.set((Math.random() - 0.5) * 2, 0.7, (Math.random() - 0.5) * 4).applyMatrix4(v.root.matrixWorld); smoke.emit(V.x, V.y, V.z, sin * B.V * 0.4 + (Math.random() - 0.5) * 7, Math.random() * 3, cos * B.V * 0.4 + (Math.random() - 0.5) * 7, 0.7, 4, 0.4, 1.3, 0.13, 0.125, 0.13); }
  }
  /** the closing shot calls these itself */
  const frame = { begin() { glows.begin(); pools.begin(); near.length = 0; }, end() { near.sort((a, b) => a.d - b.d); for (let i = 0; i < 4; i++) { const q = near[i], p = U.uCopP.value[i]; if (q) { p.set(q.x, q.y, q.z, q.k); U.uCopD.value[i].set(q.rx, q.rz, q.bx, q.bz); } else p.w = 0; } glows.end(); pools.end(); } };
  return { car: (id) => held.get(id), each(f) { for (const v of held.values()) if (v.root.visible) f(v); }, duo, cone, guest(q) { if (q) guests.push(q); }, update, hide, burst, beacon, frame, clear() { skids.clear(); for (const v of held.values()) { v.id = 0; v.root.visible = false; } held.clear(); }, all: () => Object.values(pool).flat(), warm() { for (const k in LOOK) while (pool[k].length < (k === 'patrol' || k === 'swift' ? 2 : 1)) make(k); for (const m of [barriers[0], strips[0], heli, beam]) m.visible = true; for (const v of Object.values(pool).flat()) v.root.visible = true; } };
}
