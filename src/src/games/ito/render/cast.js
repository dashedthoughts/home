// Everyone and everything that is not the courier: Hana, the people waiting on roofs, five kittens, the carp balloon,
// the company drone, and the knots of the red thread. All one-mesh props with a little motion in the vertex shader.
import * as THREE from 'three';
import { propMaterial } from './materials.js';
import { propBuilder } from './build.js';
import { createPerson } from './people.js';

function kittenGeometry() {
  const p = propBuilder(), c = '#ffffff';
  p.add('ball', c, { s: [0.26, 0.25, 0.4], p: [0, 0.34, 0], id: 1 }).add('ball', c, { s: [0.27, 0.24, 0.24], p: [0, 0.66, 0.36], id: 1, b: 3 });
  for (const s of [-1, 1]) { p.add('cone', c, { s: [0.1, 0.2, 0.08], p: [s * 0.15, 0.92, 0.34], r: [0, 0, -s * 0.2], id: 1, b: 3 }).add('ball', '#2a1a3a', { s: [0.035, 0.055, 0.02], p: [s * 0.1, 0.68, 0.585], id: 2, b: 3 }); for (const z of [-0.2, 0.22]) p.add('cap', c, { s: [0.07, 0.1, 0.08], p: [s * 0.14, 0.12, z], id: 1 }); }
  p.add('ball', '#ff8fa0', { s: [0.03, 0.02, 0.02], p: [0, 0.61, 0.6], id: 3, b: 3 }).add('cyl', '#e8263f', { s: [0.2, 0.05, 0.2], p: [0, 0.5, 0.27], r: [0.7, 0, 0], id: 4 }).add('ball', '#c9a650', { s: [0.06, 0.06, 0.06], p: [0, 0.43, 0.46], id: 5 });
  for (let k = 0; k < 5; k++) p.add('lowball', c, { s: [0.065, 0.1, 0.065], p: [0, 0.42 + k * 0.13, -0.38 - Math.sin(k * 0.6) * 0.1], id: 1, b: 2 });
  return p.geometry(true);
}
function carpGeometry() {
  const p = propBuilder();
  const body = (v) => { const u = (v.z + 1) / 2; const k = 0.42 + 0.58 * Math.sin(Math.PI * Math.min(1, 0.1 + u * 0.68)); v.x *= k; v.y *= k; };
  p.add('ball', '#3d5a78', { s: [1.25, 1.5, 3.4], f: body, id: 1 }).add('ball', '#fff6e0', { s: [1.2, 1.35, 3.2], p: [0, -0.28, 0.1], f: body, id: 2 });
  for (let k = 0; k < 4; k++) p.add('torus', k % 2 ? '#c9a650' : '#c6a25c', { s: [1.02 - k * 0.12, 1.24 - k * 0.14, 0.5], p: [0, 0, 1.1 - k * 0.95], id: 3 + k });
  p.add('torus', '#fff6e0', { s: [0.72, 0.8, 0.8], p: [0, 0, 3.05], id: 8 });
  for (const s of [-1, 1]) { p.add('ball', '#ffffff', { s: [0.3, 0.42, 0.42], p: [s * 0.98, 0.5, 1.95], id: 9 }).add('ball', '#2a1a3a', { s: [0.16, 0.24, 0.24], p: [s * 1.2, 0.5, 2.02], id: 10 }); p.add('box', '#c9a650', { s: [1.4, 0.08, 0.8], p: [s * 1.5, -0.3, 0.7], r: [0, s * 0.5, s * -0.5], id: 11, b: 2 }); p.add('box', '#3d5a78', { s: [0.1, 1.5, 1.3], p: [0, s * 0.62, -3.6], r: [s * 0.6, 0, 0], id: 12, b: 2 }); }
  p.add('box', '#c9a650', { s: [0.08, 0.8, 1.7], p: [0, 1.5, 0], r: [-0.25, 0, 0], id: 11 });
  p.add('cyl', '#e8263f', { s: [0.035, 5, 0.035], p: [0, -3.8, 0.4], id: 13, b: 2 }).add('ball', '#e8263f', { s: [0.22, 0.22, 0.22], p: [0, -6.3, 0.4], id: 14, b: 2 });
  return p.geometry(true);
}
function droneGeometry() {
  const p = propBuilder();
  p.add('ball', '#aab0b8', { s: [0.8, 0.42, 1], id: 1 }).add('box', '#8a93a8', { s: [3.4, 0.14, 0.2], r: [0, 0.78, 0], id: 2 }).add('box', '#8a93a8', { s: [3.4, 0.14, 0.2], r: [0, -0.78, 0], id: 2 });
  p.add('ball', '#2b3444', { s: [0.42, 0.26, 0.3], p: [0, 0, 0.8], id: 3 }).add('ball', '#7fffd0', { s: [0.13, 0.13, 0.1], p: [0, 0, 1.06], em: 1, id: 4 }).add('box', '#8a7258', { s: [0.8, 0.6, 0.8], p: [0, -0.7, 0], id: 5 }).add('box', '#2b3444', { s: [0.82, 0.14, 0.82], p: [0, -0.7, 0], id: 6 });
  for (const x of [-1.2, 1.2]) for (const z of [-1.2, 1.2]) p.add('cyl', '#2b3444', { s: [0.13, 0.4, 0.13], p: [x, 0.12, z], id: 7 }).add('cyl', '#7f8894', { s: [0.72, 0.03, 0.72], p: [x, 0.36, z], id: 8 }).add('ball', x < 0 ? '#ff4a3c' : '#7fffd0', { s: [0.1, 0.1, 0.1], p: [x, -0.1, z], em: 1, id: 9 });
  return p.geometry(true);
}

export function createCast(scene, sim) {
  const keepers = [], keep = (o) => { keepers.push(o); return o; };
  const group = new THREE.Group(); scene.add(group);
  const folk = {}, all = [], mkFolk = (key) => { const m = createPerson(scene, key); keep(m); all.push(m); return m; };
  // Hana behind her counter, a few regulars on the stools at dawn
  const S = sim.city.stall, hana = mkFolk('hana'); hana.visible = true;
  const regulars = ['student', 'night', 'gran', 'driver', 'writer'].map(mkFolk);
  // the last morning: everyone you met tonight, out on a roof to look
  const extras = ['keeper', 'kid'].map(mkFolk), crowd = [...regulars, ...extras];
  const who = ['student', 'night', 'gran', null, 'writer', 'driver', 'keeper', null];
  sim.runs.forEach((r, i) => { const q = r.rings[r.rings.length - 1]; if (!q || !q.person || !who[i]) return; const m = mkFolk(who[i]); m.position.set(q.x, q.y - 1.4, q.z); folk[i] = m; });
  let gather = null, lastT = 0; const hv = new THREE.Vector3();
  const stools = () => { hana.position.set(S.x + 0.6, 0, S.z - 0.35); hana.rotation.y = 0; hana.cook = true; regulars.forEach((m, i) => { m.position.set(S.x - 2.5 + i * 1.25, 0, S.z + 1.7); m.rotation.y = Math.PI; m.sit = true; m.wave = 0; }); };
  const COAT = ['#b9793f', '#f4ecd8', '#4a4258', '#a37a52', '#9fa6b8'];
  const kg = keep(kittenGeometry());
  const kittens = COAT.map((c, i) => { const mat = keep(propMaterial({ head: 'attribute float aBone; uniform vec3 uCoat; uniform float uSeed;', uniforms: { uCoat: { value: new THREE.Color(c) }, uSeed: { value: i * 2.1 } }, vert: 'if (aCol.r > 0.99 && aCol.b > 0.99) vC = uCoat; if (aBone > 1.5 && aBone < 2.5) p.x += sin(uTime * 3.0 + uSeed + p.y * 2.0) * (p.y - 0.35) * 0.4; if (aBone > 2.5) { p.x += sin(uTime * 1.3 + uSeed) * 0.05; p.y += sin(uTime * 2.2 + uSeed) * 0.015; }' })); const m = new THREE.Mesh(kg, mat); m.scale.setScalar(1.7); m.visible = false; group.add(m); return m; });
  const carp = new THREE.Mesh(keep(carpGeometry()), keep(propMaterial({ side: THREE.DoubleSide, head: 'attribute float aBone;', vert: 'p.x += sin(uTime * 5.0 - p.z * 0.9) * 0.16 * (3.2 - p.z) * 0.4; if (aBone > 1.5) p.x += sin(uTime * 6.0 + p.y) * 0.12 * abs(p.y);' }))); carp.visible = false; carp.rotation.order = 'YXZ'; group.add(carp);
  const pb = propBuilder(); pb.add('box', '#b98a5c', { s: [0.62, 0.5, 0.5], id: 1, em: 0.3 }).add('box', '#e8263f', { s: [0.09, 0.52, 0.52], id: 2, em: 0.5 }).add('box', '#e8263f', { s: [0.64, 0.52, 0.09], id: 2, em: 0.5 });
  for (const q of [-1, 1]) pb.add('torus', '#e8263f', { s: [0.13, 0.09, 0.1], p: [q * 0.12, 0.33, 0], r: [0, 0, q * 0.5], id: 3 });
  const parcel = new THREE.Mesh(keep(pb.geometry(false)), keep(propMaterial())); parcel.visible = false; group.add(parcel);
  const drone = new THREE.Mesh(keep(droneGeometry()), keep(propMaterial())); drone.visible = false; drone.rotation.order = 'YXZ'; group.add(drone);

  return {
    group, hana, folk,
    dawn(on) { // back on their stools
      gather = null; for (const m of extras) m.visible = false; stools(); regulars[0].wearHat(true);
      for (const m of regulars) m.visible = on;
    },
    // everyone in a row at { x, y, z } looking along (dx, dz), a gap in the middle for what they are looking at
    gather(g) {
      gather = g; const rx = -g.dz, rz = g.dx, put = (m, u, back, k) => { m.visible = true; m.sit = m.cook = false; m.position.set(g.x + rx * u - g.dx * back, g.y, g.z + rz * u - g.dz * back); m.rotation.y = Math.atan2(g.dx, g.dz) - u * 0.05; if (k) m.scale.setScalar(k); };
      [[-1.5, 0.2], [2.9, 0.15], [-3.7, 0.1], [5.3, 0.3], [4.1, 0.9], [-4.9, 0.7], [-2.5, -0.25]].forEach(([u, b], i) => put(crowd[i], u, b));
      put(hana, 1.6, -0.1);
      kittens.forEach((m, i) => put(m, [0.75, 2.3, -0.7, -3.1, 3.5][i], [-0.9, -0.8, -0.95, -0.8, -0.85][i], 1.35));
    },
    update(o) { // { run, r, t, x, y, z (courier) }
      const { run, x, y, z, t } = o;
      const face = (m) => { m.rotation.y = Math.atan2(x - m.position.x, z - m.position.z); };
      const dt = Math.max(0.001, Math.min(0.1, t - lastT)); lastT = t;
      if (gather) { // arms go up one after another
        [...crowd, hana].forEach((m, i) => { m.wave += ((o.wave > 0.25 + (i * 5 % 8) * 0.16 ? 1 : 0) - m.wave) * 0.12; });
      } else { hana.wave += ((Math.hypot(x - S.x, z - S.z) < 45 ? 1 : 0) - hana.wave) * 0.06; hana.visible = Math.hypot(x - S.x, z - S.z) < 260; }
      const host = run && run.done ? folk[run.idx] : null; parcel.visible = !!host && o.given && !(run.idx === 0 && o.wear);
      for (const k in folk) { const m = folk[k], on = run && run.idx === +k, d = Math.hypot(x - m.position.x, y - m.position.y, z - m.position.z); m.visible = !!on && d < 420; if (on) { face(m); m.wave += ((run.done || d > 120 ? 0 : 1) - m.wave) * 0.08; m.hold += ((run.done && d < 9 && !(run.idx === 0 && o.wear) ? 1 : 0) - m.hold) * 0.09; if (+k === 0) m.wearHat(!!(run.done && o.wear)); } }
      for (const m of all) m.update(t, dt);
      if (parcel.visible) { const a = host.rotation.y; host.hands(hv); parcel.position.set(hv.x + Math.sin(a) * 0.12, hv.y + 0.16, hv.z + Math.cos(a) * 0.12); parcel.rotation.y = a; parcel.scale.setScalar(0.72); }
      const seek = run && run.found;
      if (!gather) kittens.forEach((m, i) => { m.visible = !!seek; if (!seek) return; const h = o.r.hides[i]; m.position.set(h.x, h.y - 0.9, h.z); face(m); if (run.found[i]) m.position.y += Math.abs(Math.sin(t * 6 + i)) * 0.5; });
      carp.visible = !!(run && run.carp); if (carp.visible) { const c = run.carp; const dx = c.x - carp.position.x, dz = c.z - carp.position.z, dy = c.y - carp.position.y; if (dx * dx + dz * dz > 1e-5) { const a = Math.atan2(dx, dz); let e = a - carp.rotation.y; while (e > Math.PI) e -= 6.2832; while (e < -Math.PI) e += 6.2832; carp.rotation.y += e * 0.12; carp.rotation.x = -Math.atan2(dy, Math.hypot(dx, dz)) * 0.7; } carp.position.set(c.x, c.y + 4, c.z); carp.scale.setScalar(run.done ? 1 : 1.15); }
      drone.visible = !!(run && run.rival); if (drone.visible) { const v = run.rival; const a = Math.atan2(v.fx, v.fz); let e = a - drone.rotation.y; while (e > Math.PI) e -= 6.2832; while (e < -Math.PI) e += 6.2832; drone.rotation.y += e * 0.1; drone.rotation.z = -e * 0.5; drone.rotation.x = run.started && !v.done ? 0.28 : 0; drone.position.x += (v.x - drone.position.x) * 0.25; drone.position.y += (v.y + Math.sin(t * 3) * 0.3 - drone.position.y) * 0.25; drone.position.z += (v.z - drone.position.z) * 0.25; if (Math.hypot(v.x - drone.position.x, v.z - drone.position.z) > 30) drone.position.set(v.x, v.y, v.z); drone.scale.setScalar(1.3); }
    },
    dispose() { scene.remove(group); for (const k of keepers) k.dispose(); },
  };
}
