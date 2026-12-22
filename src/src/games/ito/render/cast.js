// Everyone and everything that is not the courier: Hana, the people waiting on roofs, five kittens, the carp balloon,
// the company drone, and the knots of the red thread. All one-mesh props with a little motion in the vertex shader.
import * as THREE from 'three';
import { propMaterial } from './materials.js';
import { propBuilder } from './build.js';

// aBone: 1 = waving arm, 2 = tail / propeller, 3 = head
const FOLK_HEAD = 'attribute float aBone; uniform float uWave; uniform float uSeed;';
const FOLK_VERT = `
  if (aBone > 0.5 && aBone < 1.5) { float a = -2.5 * uWave + sin(uTime * 7.0 + uSeed) * 0.4 * uWave - 0.15; vec2 q = p.xy - vec2(-0.3, 1.32); float c = cos(a), s = sin(a); p.xy = vec2(q.x * c - q.y * s, q.x * s + q.y * c) + vec2(-0.3, 1.32); n.xy = vec2(n.x * c - n.y * s, n.x * s + n.y * c); }
  if (aBone > 2.5) p.x += (p.y - 1.45) * sin(uTime * 1.4 + uSeed) * 0.12;
  p.y += (0.5 + 0.5 * sin(uTime * 2.0 + uSeed)) * 0.03 * p.y + abs(sin(uTime * 7.0 + uSeed)) * 0.06 * uWave;`;

export const FOLK = {
  hana: { top: '#2f8f83', skin: '#e8b48c', hair: '#8d8794', bun: 1, apron: '#fff6e0', kerchief: '#e5484d', short: 0.94 },
  student: { top: '#3a62c4', skin: '#f0c49c', hair: '#2a1a3a', trousers: '#2f2b45' }, // the pink hat is what you bring her
  night: { top: '#ff8f5a', skin: '#d9a07a', hair: '#1f1630', helmet: '#ffd25a', trousers: '#4a5a86' },
  gran: { top: '#9b6fc0', skin: '#edc4a0', hair: '#e8e4ee', bun: 1, short: 0.86, skirt: 1 },
  kid: { top: '#ffd25a', skin: '#f3c79f', hair: '#3b2430', short: 0.68, trousers: '#e5484d' },
  writer: { top: '#5b4a78', skin: '#e6b890', hair: '#4a3038', beard: 1, trousers: '#33304a' },
  driver: { top: '#23318f', skin: '#dba883', hair: '#7d7888', cap: '#23318f', trousers: '#23318f' },
  keeper: { top: '#e58fb0', skin: '#efc6a2', hair: '#2a1a3a', bun: 1, apron: '#8fd18a' },
  all: { top: '#e5484d', skin: '#f0c49c', hair: '#2a1a3a' },
};
export function folkGeometry(o) {
  const p = propBuilder(), t = o.trousers || o.top, h = 1.05;
  if (o.skirt) p.add('cyl', o.top, { s: [0.34, 0.75, 0.28], p: [0, 0.45, 0], id: 1 }); else for (const s of [-1, 1]) { p.add('cap', t, { s: [0.12, 0.22, 0.12], p: [s * 0.14, 0.4, 0], id: 2 + (s > 0) }); p.add('ball', '#2a1a3a', { s: [0.12, 0.09, 0.2], p: [s * 0.14, 0.08, 0.05], id: 4 }); }
  p.add('cap', o.top, { s: [0.29, 0.26, 0.23], p: [0, h, 0], id: 1 });
  if (o.apron) p.add('box', o.apron, { s: [0.42, 0.62, 0.06], p: [0, 0.85, 0.21], id: 5 });
  p.add('cap', o.top, { s: [0.095, 0.2, 0.095], p: [0.33, h, 0.05], r: [-0.3, 0, 0.2], id: 6 }).add('ball', o.skin, { s: [0.09, 0.09, 0.09], p: [0.38, 0.72, 0.13], id: 7 });
  p.add('cap', o.top, { s: [0.095, 0.2, 0.095], p: [-0.33, h, 0], id: 8, b: 1 }).add('ball', o.skin, { s: [0.095, 0.095, 0.095], p: [-0.34, 0.68, 0], id: 7, b: 1 });
  p.add('ball', o.skin, { s: [0.25, 0.26, 0.24], p: [0, 1.72, 0.02], id: 7, b: 3 });
  p.add('ball', o.hair, { s: [0.275, 0.25, 0.265], p: [0, 1.81, -0.05], id: 9, b: 3 });
  if (o.bun) p.add('ball', o.hair, { s: [0.13, 0.13, 0.13], p: [0, 2.07, -0.12], id: 10, b: 3 });
  if (o.beard) p.add('ball', o.hair, { s: [0.17, 0.12, 0.1], p: [0, 1.58, 0.18], id: 9, b: 3 });
  if (o.kerchief) p.add('hemi', o.kerchief, { s: [0.29, 0.25, 0.28], p: [0, 1.83, -0.03], r: [-0.15, 0, 0], id: 11, b: 3 });
  if (o.helmet) p.add('hemi', o.helmet, { s: [0.32, 0.28, 0.32], p: [0, 1.8, 0], id: 11, b: 3 });
  if (o.cap) p.add('cyl', o.cap, { s: [0.29, 0.14, 0.29], p: [0, 1.98, 0], id: 11, b: 3 }).add('box', '#1a1230', { s: [0.36, 0.03, 0.2], p: [0, 1.92, 0.26], id: 12, b: 3 });
  for (const s of [-1, 1]) p.add('ball', '#2a1a3a', { s: [0.032, 0.05, 0.02], p: [s * 0.09, 1.71, 0.25], id: 13, b: 3 }).add('ball', '#ff9a8a', { s: [0.045, 0.024, 0.014], p: [s * 0.15, 1.65, 0.225], id: 7, b: 3 });
  p.add('hemi', '#8f2f38', { s: [0.075, 0.075, 0.02], p: [0, 1.632, 0.247], r: [Math.PI, 0, 0], id: 14, b: 3 }); // pleased to see you
  return p.geometry(true);
}

function hatGeometry() { // on its own, because for most of the first night it is in your bag
  const p = propBuilder();
  p.add('hemi', '#ff6f91', { s: [0.31, 0.32, 0.31], p: [0, 1.82, -0.02], id: 11, b: 3 }).add('torus', '#fff6e0', { s: [0.27, 0.27, 0.34], p: [0, 1.84, -0.02], r: [Math.PI / 2, 0, 0], id: 12, b: 3 }).add('ball', '#fff6e0', { s: [0.1, 0.1, 0.1], p: [0, 2.18, -0.02], id: 12, b: 3 });
  return p.geometry(true);
}
function kittenGeometry() {
  const p = propBuilder(), c = '#ffffff';
  p.add('ball', c, { s: [0.26, 0.25, 0.4], p: [0, 0.34, 0], id: 1 }).add('ball', c, { s: [0.27, 0.24, 0.24], p: [0, 0.66, 0.36], id: 1, b: 3 });
  for (const s of [-1, 1]) { p.add('cone', c, { s: [0.1, 0.2, 0.08], p: [s * 0.15, 0.92, 0.34], r: [0, 0, -s * 0.2], id: 1, b: 3 }).add('ball', '#2a1a3a', { s: [0.035, 0.055, 0.02], p: [s * 0.1, 0.68, 0.585], id: 2, b: 3 }); for (const z of [-0.2, 0.22]) p.add('cap', c, { s: [0.07, 0.1, 0.08], p: [s * 0.14, 0.12, z], id: 1 }); }
  p.add('ball', '#ff8fa0', { s: [0.03, 0.02, 0.02], p: [0, 0.61, 0.6], id: 3, b: 3 }).add('cyl', '#e8263f', { s: [0.2, 0.05, 0.2], p: [0, 0.5, 0.27], r: [0.7, 0, 0], id: 4 }).add('ball', '#ffd93a', { s: [0.06, 0.06, 0.06], p: [0, 0.43, 0.46], id: 5 });
  for (let k = 0; k < 5; k++) p.add('lowball', c, { s: [0.065, 0.1, 0.065], p: [0, 0.42 + k * 0.13, -0.38 - Math.sin(k * 0.6) * 0.1], id: 1, b: 2 });
  return p.geometry(true);
}
function carpGeometry() {
  const p = propBuilder();
  const body = (v) => { const u = (v.z + 1) / 2; const k = 0.42 + 0.58 * Math.sin(Math.PI * Math.min(1, 0.1 + u * 0.68)); v.x *= k; v.y *= k; };
  p.add('ball', '#ff5a4a', { s: [1.25, 1.5, 3.4], f: body, id: 1 }).add('ball', '#fff6e0', { s: [1.2, 1.35, 3.2], p: [0, -0.28, 0.1], f: body, id: 2 });
  for (let k = 0; k < 4; k++) p.add('torus', k % 2 ? '#ffd93a' : '#ff8f5a', { s: [1.02 - k * 0.12, 1.24 - k * 0.14, 0.5], p: [0, 0, 1.1 - k * 0.95], id: 3 + k });
  p.add('torus', '#fff6e0', { s: [0.72, 0.8, 0.8], p: [0, 0, 3.05], id: 8 });
  for (const s of [-1, 1]) { p.add('ball', '#ffffff', { s: [0.3, 0.42, 0.42], p: [s * 0.98, 0.5, 1.95], id: 9 }).add('ball', '#2a1a3a', { s: [0.16, 0.24, 0.24], p: [s * 1.2, 0.5, 2.02], id: 10 }); p.add('box', '#ffd93a', { s: [1.4, 0.08, 0.8], p: [s * 1.5, -0.3, 0.7], r: [0, s * 0.5, s * -0.5], id: 11, b: 2 }); p.add('box', '#ff5a4a', { s: [0.1, 1.5, 1.3], p: [0, s * 0.62, -3.6], r: [s * 0.6, 0, 0], id: 12, b: 2 }); }
  p.add('box', '#ffd93a', { s: [0.08, 0.8, 1.7], p: [0, 1.5, 0], r: [-0.25, 0, 0], id: 11 });
  p.add('cyl', '#e8263f', { s: [0.035, 5, 0.035], p: [0, -3.8, 0.4], id: 13, b: 2 }).add('ball', '#e8263f', { s: [0.22, 0.22, 0.22], p: [0, -6.3, 0.4], id: 14, b: 2 });
  return p.geometry(true);
}
function droneGeometry() {
  const p = propBuilder();
  p.add('ball', '#e9edf5', { s: [0.8, 0.42, 1], id: 1 }).add('box', '#8a93a8', { s: [3.4, 0.14, 0.2], r: [0, 0.78, 0], id: 2 }).add('box', '#8a93a8', { s: [3.4, 0.14, 0.2], r: [0, -0.78, 0], id: 2 });
  p.add('ball', '#23318f', { s: [0.42, 0.26, 0.3], p: [0, 0, 0.8], id: 3 }).add('ball', '#7fffd0', { s: [0.13, 0.13, 0.1], p: [0, 0, 1.06], em: 1, id: 4 }).add('box', '#b9c2d6', { s: [0.8, 0.6, 0.8], p: [0, -0.7, 0], id: 5 }).add('box', '#23318f', { s: [0.82, 0.14, 0.82], p: [0, -0.7, 0], id: 6 });
  for (const x of [-1.2, 1.2]) for (const z of [-1.2, 1.2]) p.add('cyl', '#23318f', { s: [0.13, 0.4, 0.13], p: [x, 0.12, z], id: 7 }).add('cyl', '#cfd9ee', { s: [0.72, 0.03, 0.72], p: [x, 0.36, z], id: 8 }).add('ball', x < 0 ? '#ff4a3c' : '#7fffd0', { s: [0.1, 0.1, 0.1], p: [x, -0.1, z], em: 1, id: 9 });
  return p.geometry(true);
}

export function createCast(scene, sim) {
  const keepers = [], keep = (o) => { keepers.push(o); return o; };
  const group = new THREE.Group(); scene.add(group);
  const folk = {};
  const mkFolk = (key, seed = 0) => { const m = new THREE.Mesh(keep(folkGeometry(FOLK[key])), keep(propMaterial({ head: FOLK_HEAD, vert: FOLK_VERT, uniforms: { uWave: { value: 0 }, uSeed: { value: seed } } }))); m.material.uniforms.uIdAdd.value = 60 + seed * 20; const s = 1.25 * (FOLK[key].short || 1); m.scale.setScalar(s); group.add(m); return m; };
  // Hana behind her counter, a few regulars on the stools at dawn
  const S = sim.city.stall, hana = mkFolk('hana', 1); hana.position.set(S.x + 0.6, 0, S.z - 0.9); hana.scale.setScalar(1.12);
  const hatGeo = keep(hatGeometry()), hatOn = (m) => { const h = new THREE.Mesh(hatGeo, m.material); m.add(h); return h; };
  const regulars = ['student', 'night', 'gran', 'driver', 'writer'].map((k, i) => { const m = mkFolk(k, 2 + i); m.position.set(S.x - 2.6 + i * 1.3, 0.12, S.z + 1.75); m.rotation.y = Math.PI; m.scale.multiplyScalar(0.78); m.visible = false; if (k === 'student') hatOn(m); return m; });
  // the last morning: everyone you met tonight, out on a roof to look
  const extras = ['keeper', 'kid'].map((k, i) => { const m = mkFolk(k, 21 + i); m.visible = false; return m; }), crowd = [...regulars, ...extras];
  const who = ['student', 'night', 'gran', null, 'writer', 'driver', 'keeper', null];
  sim.runs.forEach((r, i) => { const q = r.rings[r.rings.length - 1]; if (!q || !q.person || !who[i]) return; const m = mkFolk(who[i], 8 + i); m.position.set(q.x, q.y - 1.4, q.z); folk[i] = m; });
  const hat = folk[0] ? hatOn(folk[0]) : null; let hatK = 0, gather = null;
  const COAT = ['#ff9a3c', '#f4ecd8', '#4a4258', '#c98f5a', '#9fa6b8'];
  const kg = keep(kittenGeometry());
  const kittens = COAT.map((c, i) => { const mat = keep(propMaterial({ head: 'attribute float aBone; uniform vec3 uCoat; uniform float uSeed;', uniforms: { uCoat: { value: new THREE.Color(c) }, uSeed: { value: i * 2.1 } }, vert: 'if (aCol.r > 0.99 && aCol.b > 0.99) vC = uCoat; if (aBone > 1.5 && aBone < 2.5) p.x += sin(uTime * 3.0 + uSeed + p.y * 2.0) * (p.y - 0.35) * 0.4; if (aBone > 2.5) { p.x += sin(uTime * 1.3 + uSeed) * 0.05; p.y += sin(uTime * 2.2 + uSeed) * 0.015; }' })); const m = new THREE.Mesh(kg, mat); m.scale.setScalar(1.7); m.visible = false; group.add(m); return m; });
  const carp = new THREE.Mesh(keep(carpGeometry()), keep(propMaterial({ side: THREE.DoubleSide, head: 'attribute float aBone;', vert: 'p.x += sin(uTime * 5.0 - p.z * 0.9) * 0.16 * (3.2 - p.z) * 0.4; if (aBone > 1.5) p.x += sin(uTime * 6.0 + p.y) * 0.12 * abs(p.y);' }))); carp.visible = false; carp.rotation.order = 'YXZ'; group.add(carp);
  const pb = propBuilder(); pb.add('box', '#c98f5a', { s: [0.62, 0.5, 0.5], id: 1 }).add('box', '#e8263f', { s: [0.09, 0.52, 0.52], id: 2 }).add('box', '#e8263f', { s: [0.64, 0.52, 0.09], id: 2 });
  for (const q of [-1, 1]) pb.add('torus', '#e8263f', { s: [0.13, 0.09, 0.1], p: [q * 0.12, 0.33, 0], r: [0, 0, q * 0.5], id: 3 });
  const parcel = new THREE.Mesh(keep(pb.geometry(false)), keep(propMaterial())); parcel.visible = false; group.add(parcel);
  const drone = new THREE.Mesh(keep(droneGeometry()), keep(propMaterial())); drone.visible = false; drone.rotation.order = 'YXZ'; group.add(drone);

  return {
    group, hana, folk,
    dawn(on) { // back on their stools
      gather = null; for (const m of extras) m.visible = false;
      hana.position.set(S.x + 0.6, 0, S.z - 0.9); hana.rotation.y = 0; hana.scale.setScalar(1.12);
      regulars.forEach((m, i) => { m.visible = on; m.position.set(S.x - 2.6 + i * 1.3, 0.12, S.z + 1.75); m.rotation.y = Math.PI; m.scale.setScalar(1.25 * 0.78 * (FOLK[['student', 'night', 'gran', 'driver', 'writer'][i]].short || 1)); m.material.uniforms.uWave.value = 0; });
    },
    // everyone in a row at { x, y, z } looking along (dx, dz), a gap in the middle for what they are looking at
    gather(g) {
      gather = g; const rx = -g.dz, rz = g.dx, put = (m, u, back, k) => { m.visible = true; m.position.set(g.x + rx * u - g.dx * back, g.y, g.z + rz * u - g.dz * back); m.rotation.y = Math.atan2(g.dx, g.dz) - u * 0.05; m.scale.setScalar(k); };
      [[-1.5, 0.2], [2.9, 0.15], [-3.7, 0.1], [5.3, 0.3], [4.1, 0.9], [-4.9, 0.7], [-2.5, -0.25]].forEach(([u, b], i) => put(crowd[i], u, b, 1.25 * (FOLK[['student', 'night', 'gran', 'driver', 'writer', 'keeper', 'kid'][i]].short || 1)));
      put(hana, 1.6, -0.1, 1.25 * FOLK.hana.short);
      kittens.forEach((m, i) => put(m, [0.75, 2.3, -0.7, -3.1, 3.5][i], [-0.9, -0.8, -0.95, -0.8, -0.85][i], 1.35));
    },
    update(o) { // { run, r, t, x, y, z (courier) }
      const { run, x, y, z, t } = o;
      const face = (m) => { m.rotation.y = Math.atan2(x - m.position.x, z - m.position.z); };
      if (gather) { // arms go up one after another
        [...crowd, hana].forEach((m, i) => { const w = m.material.uniforms.uWave; w.value += ((o.wave > 0.25 + (i * 5 % 8) * 0.16 ? 1 : 0) - w.value) * 0.12; });
      } else hana.material.uniforms.uWave.value += ((Math.hypot(x - S.x, z - S.z) < 45 ? 1 : 0) - hana.material.uniforms.uWave.value) * 0.06;
      for (const k in folk) { const m = folk[k], on = run && run.idx === +k; m.visible = !!on; if (on) { face(m); const d = Math.hypot(x - m.position.x, y - m.position.y, z - m.position.z); m.material.uniforms.uWave.value = run.done ? 0 : d < 120 ? 1 : 0; } }
      const host = run && run.done ? folk[run.idx] : null; parcel.visible = !!host && o.given && !(run.idx === 0 && o.wear);
      if (hat) { hat.visible = !!(run && run.idx === 0 && run.done && o.wear); hatK = hat.visible ? Math.min(1, hatK + 0.09) : 0; hat.position.y = (1 - hatK) * (1 - hatK) * 0.7; }
      if (parcel.visible) { const a = host.rotation.y; parcel.position.set(host.position.x + Math.sin(a) * 0.62, host.position.y + 1.12 + Math.sin(t * 5) * 0.03, host.position.z + Math.cos(a) * 0.62); parcel.rotation.y = a; }
      const seek = run && run.found;
      if (!gather) kittens.forEach((m, i) => { m.visible = !!seek; if (!seek) return; const h = o.r.hides[i]; m.position.set(h.x, h.y - 0.9, h.z); face(m); if (run.found[i]) m.position.y += Math.abs(Math.sin(t * 6 + i)) * 0.5; });
      carp.visible = !!(run && run.carp); if (carp.visible) { const c = run.carp; const dx = c.x - carp.position.x, dz = c.z - carp.position.z, dy = c.y - carp.position.y; if (dx * dx + dz * dz > 1e-5) { const a = Math.atan2(dx, dz); let e = a - carp.rotation.y; while (e > Math.PI) e -= 6.2832; while (e < -Math.PI) e += 6.2832; carp.rotation.y += e * 0.12; carp.rotation.x = -Math.atan2(dy, Math.hypot(dx, dz)) * 0.7; } carp.position.set(c.x, c.y + 4, c.z); carp.scale.setScalar(run.done ? 1 : 1.15); }
      drone.visible = !!(run && run.rival); if (drone.visible) { const v = run.rival; const a = Math.atan2(v.fx, v.fz); let e = a - drone.rotation.y; while (e > Math.PI) e -= 6.2832; while (e < -Math.PI) e += 6.2832; drone.rotation.y += e * 0.1; drone.rotation.z = -e * 0.5; drone.rotation.x = run.started && !v.done ? 0.28 : 0; drone.position.x += (v.x - drone.position.x) * 0.25; drone.position.y += (v.y + Math.sin(t * 3) * 0.3 - drone.position.y) * 0.25; drone.position.z += (v.z - drone.position.z) * 0.25; if (Math.hypot(v.x - drone.position.x, v.z - drone.position.z) > 30) drone.position.set(v.x, v.y, v.z); drone.scale.setScalar(1.3); }
    },
    dispose() { scene.remove(group); for (const k of keepers) k.dispose(); },
  };
}
