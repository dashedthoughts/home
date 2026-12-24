// Everything that makes a street look lived in: ledges, wall units, pipes, stairs down the alleys, poles and their wires, leaves, and
// the light that signs and shop windows throw on the wall and the pavement. None of it is solid, so what stands on a wall you can run on
// stays within a hand's depth of it; the deep things go into alleys too narrow to fly.
import * as THREE from 'three';
import { K, ST, D, HALF, insideAny } from '../sim/city.js';
import { shared, additive, overlay, leafMaterial, GLSL_COMMON } from './materials.js';
import { leafTexture } from './paint.js';
import { facadeBuilder, mul } from './build.js';
import { swarm } from './traffic.js';

const IRON = [0.21, 0.2, 0.26], PIPE = [0.42, 0.42, 0.46], UNIT = [0.68, 0.67, 0.66];
// small things live in small chunks that are only drawn when the camera is near
export function fineChunks(range) {
  const N = 7, S = (2 * HALF) / N, b = Array.from({ length: N * N }, () => facadeBuilder()), list = [];
  const cell = (v) => Math.max(0, Math.min(N - 1, Math.floor((v + HALF) / S)));
  return {
    at: (x, z) => b[cell(x) * N + cell(z)],
    // a piece is only put together when somebody comes near it: all of them that are close when the game opens, then one a frame, the next street before you turn into it
    meshes(mat, keep) { const none = keep(new THREE.BufferGeometry()); b.forEach((c, k) => { if (!c.count) return; const m = new THREE.Mesh(none, mat); m.matrixAutoUpdate = false; m.visible = false; list.push({ m, c, keep, x: -HALF + (Math.floor(k / N) + 0.5) * S, z: -HALF + ((k % N) + 0.5) * S }); }); return list.map((q) => q.m); },
    update() {
      const c = shared.uCamPos.value, R = range + S * 0.5; let next = null, nd = 1e9, left = 1;
      for (const q of list) { const d = Math.max(Math.abs(q.x - c.x), Math.abs(q.z - c.z)); if (q.c) { if (d < R * 0.6) { q.m.geometry = q.keep(q.c.geometry()); q.c = null; left = 0; } else if (d < nd) { nd = d; next = q; } } q.m.visible = d < R && !q.c; }
      if (left && next) { next.m.geometry = next.keep(next.c.geometry()); next.c = null; next.m.visible = nd < R; }
    },
  };
}

export function dressWalls(city, fine, rnd, put) {
  const R = (a, b) => a + (b - a) * rnd();
  for (const b of city.boxes) {
    if (!(b.kind === K.TOWER || b.kind === K.PODIUM || b.kind === K.CROWN) || b.shape || b.st === ST.LATTICE || b.bal) continue;
    const h = b.y1 - b.y0, w = b.x1 - b.x0, d = b.z1 - b.z0; if (h < 3 || w < 5 || d < 5) continue;
    const pale = mul(b.tone, 1.3), dark = mul(b.tone, 0.7), glass = b.st === ST.GLASS || b.st === ST.FINS, id = b.i * 5 + 9000, foot = b.y0 < 0.5;
    const ring = (y0, y1, o, col, k) => put(b.x0 - o, y0, b.z0 - o, b.x1 + o, y1, b.z1 + o, col, { id: id + k, flat: true, bottom: true });
    if (h > 9) { ring(b.y1 - 0.75, b.y1 - 0.12, 0.3, pale, 0); ring(b.y1 - 1.15, b.y1 - 0.75, 0.14, dark, 1); }
    if (foot && h > 9) { ring(4.55, 5.05, 0.32, dark, 2); ring(5.05, 5.2, 0.2, pale, 0); }
    if (!glass && h > 26) for (let y = b.y0 + 4.7 + 3.4 * 5; y < b.y1 - 9; y += 3.4 * (b.dis === D.TOWERS ? 9 : 6)) ring(y, y + 0.32, 0.18, pale, 3);
    if (!glass && b.dis !== D.TOWERS && h > 9) for (const [sx, sz] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { const x = sx ? b.x1 : b.x0, z = sz ? b.z1 : b.z0; put(x - (sx ? 0.55 : 0.14), b.y0, z - (sz ? 0.55 : 0.14), x + (sx ? 0.14 : 0.55), b.y1 - 1.1, z + (sz ? 0.14 : 0.55), mul(b.tone, 0.88), { id: id + 4, flat: true }); }
    if (b.dis === D.TOWERS || glass) continue;
    for (let f = 0; f < 4; f++) {
      const ax = f < 2, a = ax ? b.x0 : b.z0, e = ax ? b.x1 : b.z1, p = f === 0 ? b.z0 : f === 1 ? b.z1 : f === 2 ? b.x0 : b.x1, sg = f % 2 ? 1 : -1, len = e - a, mid = (a + e) / 2;
      const on = (u0, u1, y0, y1, o0, o1, col, o) => { const q0 = p + sg * o0, q1 = p + sg * o1, lo = Math.min(q0, q1), hi = Math.max(q0, q1); if (ax) put(u0, y0, lo, u1, y1, hi, col, o); else put(lo, y0, u0, hi, y1, u1, col, o); };
      const out = (u, o) => (ax ? insideAny(city, u, 9, p + sg * o, 0.2) : insideAny(city, p + sg * o, 9, u, 0.2)), alley = b.y0 < 1 && (out(mid, 3.2) || out(mid, 5.5));
      const top = Math.min(b.y1 - 2, b.y0 + 46), base = b.y0 + (foot ? 6 : 2); if (top - base < 4) continue;
      for (let k = 0, n = 1 + Math.floor(len / 14); k < n; k++) { const u = R(a + 0.8, e - 0.8), g = R(0.1, 0.16); on(u, u + g, b.y0 + (foot ? 0 : 0.2), b.y1 - 0.6, 0, g + 0.05, rnd() < 0.5 ? PIPE : mul(b.tone, 0.62), { id: id + 5 }); if (rnd() < 0.5) on(u + 0.3, u + 0.3 + g * 0.7, base, R(base + 4, top), 0, g, PIPE, { id: id + 5 }); }
      for (let k = 0, n = Math.floor(len / (b.dis === D.OLD || b.dis === D.NEON ? 4 : 7)); k < n; k++) { // cooling units on brackets, some still dripping
        const u = R(a + 1, e - 2), y = base + Math.floor(rnd() * ((top - base) / 3.4)) * 3.4 + 0.1; on(u, u + 0.95, y, y + 0.68, 0.02, 0.34, UNIT, { id: id + 6, bottom: true }); on(u + 0.12, u + 0.62, y + 0.1, y + 0.58, 0.34, 0.355, IRON, { id: id + 7 }); on(u + 0.4, u + 0.47, y - R(1, 4), y, 0, 0.09, PIPE, { id: id + 5 }); }
      if (alley && len > 9 && rnd() < 0.8) { // the stairs nobody uses, floor by floor
        const u0 = R(a + 1.5, e - 6.5), g = ax ? fine.at(mid, p) : fine.at(p, mid);
        for (let y = 5.4, k = 0; y < Math.min(b.y1 - 2, 42); y += 3.4, k++) {
          on(u0, u0 + 5, y, y + 0.12, 0, 1.15, IRON, { id: id + 8, bottom: true }); on(u0, u0 + 5, y + 0.95, y + 1.02, 1.08, 1.15, IRON, { id: id + 8 }); for (let q = 0; q <= 5; q++) on(u0 + q - 0.025, u0 + q + 0.025, y, y + 1, 1.09, 1.14, IRON, { id: id + 8 });
          if (y + 3.4 < b.y1 - 2) { const s0 = k % 2 ? u0 + 4.4 : u0 + 0.6, s1 = k % 2 ? u0 + 0.6 : u0 + 4.4, P = (u, yy, o) => (ax ? [u, yy, p + sg * o] : [p + sg * o, yy, u]); g.set({ col: IRON, id: id + 8 }); for (const o of [0.35, 1]) { g.quad(P(s0, y, o), P(s1, y + 3.4, o), P(s1, y + 3.62, o), P(s0, y + 0.22, o)); g.quad(P(s0, y + 0.22, o), P(s1, y + 3.62, o), P(s1, y + 3.4, o), P(s0, y, o)); } g.quad(P(s0, y + 0.1, 0.35), P(s1, y + 3.5, 0.35), P(s1, y + 3.5, 1), P(s0, y + 0.1, 1)); g.quad(P(s0, y + 0.1, 1), P(s1, y + 3.5, 1), P(s1, y + 3.5, 0.35), P(s0, y + 0.1, 0.35)); }
        }
      }
    }
  }
}

// poles, crossarms, cans, and the wires that cut the evening up
export function poles(city, fine, rnd, put, keep, more = []) {
  const L = [], near = (x, z) => { let b = null, m = 1e9; for (const t of city.towers) { const q = Math.hypot((t.x0 + t.x1) / 2 - x, (t.z0 + t.z1) / 2 - z); if (q < m) { m = q; b = t; } } return b; };
  const wire = (a, b, sag) => { const n = 9; for (let k = 0; k < n; k++) for (const u of [k / n, (k + 1) / n]) L.push(a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u - sag * 4 * u * (1 - u), a[2] + (b[2] - a[2]) * u); };
  for (const q of more) wire(...q);
  const line = (ax, c, half, others, ow, side) => {
    let last = null;
    for (let u = -HALF + 26; u < HALF - 20; u += 27) {
      const v = c + side * (half - 1.5), x = ax ? u : v, z = ax ? v : u, t = near(x, z), block = others.some((o, k) => Math.abs(o - u) < ow[k] / 2);
      if (!t || t.dis === D.TOWERS || insideAny(city, x, 3, z, 0.6)) { last = null; continue; }
      if (block) continue;
      const h = 10.4 + rnd() * 0.8, g = fine.at(x, z); g.set({ col: [0.46, 0.44, 0.44], id: 7000 + (u | 0) }).prism(x, z, 0, h, 0.19, 0.12, 6);
      for (const [y, w] of [[h - 0.6, 1.1], [h - 1.5, 0.9]]) put(x - (ax ? 0.05 : w), y, z - (ax ? w : 0.05), x + (ax ? 0.05 : w), y + 0.1, z + (ax ? w : 0.05), IRON);
      if (rnd() < 0.55) { g.set({ col: [0.56, 0.56, 0.58], id: 7100 + (u | 0) }).prism(x + (ax ? 0.45 : 0), z + (ax ? 0 : 0.45), h - 3.2, h - 2.1, 0.3, 0.3, 8); }
      const pts = [-0.95, -0.35, 0.35, 0.95].map((o) => [x + (ax ? 0 : o), h - 0.45, z + (ax ? o : 0)]).concat([[x, h - 2.4, z], [x + (ax ? 0 : 0.2), h - 2.75, z + (ax ? 0.2 : 0)]]);
      if (last && u - last.u < 60) pts.forEach((q, k) => wire(last.pts[k], q, (u - last.u) * (0.018 + 0.006 * k)));
      for (let k = 0; k < 2; k++) { const s = k ? -side : side, reach = s === side ? 1.5 + 3 : half * 2 + 2; if (rnd() < 0.7) wire(pts[4], ax ? [x + (rnd() - 0.5) * 16, 8 + rnd() * 5, z + s * reach] : [x + s * reach, 8 + rnd() * 5, z + (rnd() - 0.5) * 16], 0.5 + rnd() * 0.5); }
      last = { u, pts };
    }
  };
  city.sx.forEach((c, i) => { if (i !== 5) line(false, c, city.wx[i] / 2, city.sz, city.wz, i % 2 ? 1 : -1); }); city.sz.forEach((c, j) => line(true, c, city.wz[j] / 2, city.sx, city.wx, j % 2 ? -1 : 1));
  const g = keep(new THREE.BufferGeometry()); g.setAttribute('position', new THREE.Float32BufferAttribute(L, 3));
  const m = new THREE.LineSegments(g, keep(new THREE.ShaderMaterial({ uniforms: { ...shared }, ...overlay(), vertexShader: 'uniform vec3 uCamPos; varying float vF; void main() { vF = length(position - uCamPos); gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0); }', fragmentShader: 'uniform vec3 uFogC; varying float vF; void main() { gl_FragColor = vec4(uFogC * 0.16, 0.85 * smoothstep(170.0, 25.0, vF)); }' }))); m.matrixAutoUpdate = false; return m;
}

// leaves: every crown is a few round clumps of painted sprays
export function leaves(keep, lean) {
  const at = [], tint = [], n = lean ? 11 : 18;
  const clump = (x, y, z, s, sy, c) => { at.push(x, y, z, s); tint.push(c[0], c[1], c[2], sy); };
  return {
    clump,
    // flat pads at different heights, leaning out to one side, with sky between them: never one round ball
    crown(x, y, z, r, h, c, rnd) { const a0 = rnd() * 6.28, n = lean ? 3 : 4; clump(x + Math.cos(a0) * r * 0.12, y + h * 0.55, z + Math.sin(a0) * r * 0.12, r * 0.74, 0.62, mul(c, 1.12));
      for (let k = 0; k < n; k++) { const a = a0 + k * 2.4 + rnd() * 0.5, q = r * (0.42 + 0.34 * rnd()) * (k ? 1 : 1.3), s = r * (0.46 + 0.24 * rnd()); clump(x + Math.cos(a) * q, y + h * (0.32 - 0.24 * k + 0.24 * rnd()), z + Math.sin(a) * q, s, 0.56 + 0.18 * rnd(), mul(c, 0.8 + rnd() * 0.35)); } },
    build() {
      const card = (n, size) => {
        const P = [], UV = [], C = [], IX = [], v = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), q = new THREE.Vector3(), w = new THREE.Vector3();
        for (let k = 0; k < n; k++) { const y = 1 - (2 * (k + 0.5)) / n, r = Math.sqrt(1 - y * y), f = k * 2.39996; v.set(Math.cos(f) * r, y, Math.sin(f) * r); q.copy(v).multiplyScalar(0.62); b.set(Math.cos(k * 5.1), 0.4, Math.sin(k * 5.1)).multiplyScalar(0.8).add(v).normalize(); a.crossVectors(up, b).normalize(); w.crossVectors(b, a); const s = size * (1 + ((k * 0.77) % 1) * 0.2), base = P.length / 3, cu = (k % 2) * 0.5, cv = ((k >> 1) % 2) * 0.5;
          for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { P.push(q.x + (a.x * i + w.x * j) * s, q.y + (a.y * i + w.y * j) * s, q.z + (a.z * i + w.z * j) * s); UV.push(cu + (i + 1) * 0.25, cv + (j + 1) * 0.25); C.push(v.x, v.y + 0.25, v.z); } IX.push(base, base + 1, base + 2, base, base + 2, base + 3); }
        const g = keep(new THREE.BufferGeometry()); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(UV, 2)); g.setAttribute('aC', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(IX); return g;
      };
      return swarm(keep, at.length / 4, { aAt: [at, 4], aTint: [tint, 4] }, (k, t, o) => { o.x = at[k * 4]; o.z = at[k * 4 + 2]; }, card(n, 0.62), card(7, 0.95), keep(leafMaterial(keep(leafTexture()))), lean ? 45 : 75, lean ? 210 : 320);
    },
  };
}

// light thrown on walls and pavements: soft shapes added over what is there
const NEON = [[0.9, 0.32, 0.56], [0.36, 0.76, 0.82], [1, 0.72, 0.34], [0.98, 0.5, 0.26], [0.6, 0.8, 0.52], [0.95, 0.9, 0.82]];
export function washes(city, keep) {
  const P = [], C = [], U = [], IX = []; let v = 0;
  const quad = (p, c, uv = [0, 0, 1, 0, 1, 1, 0, 1], kind = 0) => { p.forEach((q, k) => { P.push(...q); C.push(...c); U.push(uv[k * 2], uv[k * 2 + 1], kind); }); IX.push(v, v + 1, v + 2, v, v + 2, v + 3); v += 4; };
  for (const s of city.signs) {
    const c = NEON[(s.kind % 16) % 6], h = s.h * 0.72, w = 3.4 + s.h * 0.45, tx = Math.abs(s.nz), tz = Math.abs(s.nx), o = 0.42, x = s.x + s.nx * o, z = s.z + s.nz * o, y = s.y0 + s.h / 2, k = 0.5;
    quad([[x - tx * w, y - h, z - tz * w], [x + tx * w, y - h, z + tz * w], [x + tx * w, y + h, z + tz * w], [x - tx * w, y + h, z - tz * w]], [c[0] * k, c[1] * k, c[2] * k]);
    if (s.y0 < 16) { const r = 5.5, gx = s.x + s.nx * 3.4, gz = s.z + s.nz * 3.4, q = 0.2; quad([[gx - r, 0.05, gz + r], [gx + r, 0.05, gz + r], [gx + r, 0.05, gz - r], [gx - r, 0.05, gz - r]], [c[0] * q, c[1] * q, c[2] * q]); }
  }
  for (const b of city.boxes) { // shop fronts: a warm apron along the foot of the wall
    if (b.y0 > 0.1 || !(b.kind === K.TOWER || b.kind === K.PODIUM) || !b.lit) continue; const e = 5.4, c = [0.62, 0.4, 0.2], y = 0.04;
    quad([[b.x0, y, b.z1], [b.x0, y, b.z1 + e], [b.x1, y, b.z1 + e], [b.x1, y, b.z1]], c, [0, 0, 1, 0, 1, 1, 0, 1], 1); quad([[b.x1, y, b.z0], [b.x1, y, b.z0 - e], [b.x0, y, b.z0 - e], [b.x0, y, b.z0]], c, [0, 0, 1, 0, 1, 1, 0, 1], 1);
    quad([[b.x1, y, b.z1], [b.x1 + e, y, b.z1], [b.x1 + e, y, b.z0], [b.x1, y, b.z0]], c, [0, 0, 1, 0, 1, 1, 0, 1], 1); quad([[b.x0, y, b.z0], [b.x0 - e, y, b.z0], [b.x0 - e, y, b.z1], [b.x0, y, b.z1]], c, [0, 0, 1, 0, 1, 1, 0, 1], 1);
  }
  const g = keep(new THREE.BufferGeometry()); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('aCol', new THREE.Float32BufferAttribute(C, 3)); g.setAttribute('aUv', new THREE.Float32BufferAttribute(U, 3)); g.setIndex(IX);
  const m = new THREE.Mesh(g, keep(new THREE.ShaderMaterial({ uniforms: { ...shared }, side: THREE.DoubleSide, ...additive(), polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2,
    vertexShader: 'attribute vec3 aCol; attribute vec3 aUv; uniform vec3 uCamPos; varying vec3 vC; varying vec3 vU; varying vec3 vP; varying float vD; void main() { vC = aCol; vU = aUv; vP = position; vD = length(position - uCamPos); gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0); }',
    fragmentShader: `${GLSL_COMMON} varying vec3 vC; varying vec3 vU; varying vec3 vP; varying float vD; void main() { vec2 q = vU.xy * 2.0 - 1.0; float r = max(0.0, 1.0 - dot(q, q)), a = vU.z > 0.5 ? pow(1.0 - vU.x, 2.0) * smoothstep(0.0, 0.03, vU.y) * smoothstep(1.0, 0.97, vU.y) * (0.7 + 0.3 * hash21(floor(vP.xz / 5.4))) : r * r; gl_FragColor = vec4(vC * uNeon * exp(-vD * uFogD * 0.8), a); }` })));
  m.matrixAutoUpdate = false; m.frustumCulled = false; return m;
}
