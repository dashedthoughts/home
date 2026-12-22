// The road and everything bolted to it: asphalt, kerbs, walls, tunnel, lamps, bridge, corner boards, water, city floor.
import * as THREE from 'three';
import { paths, main, branches, corners, sample, lookup, wrap, LAP_LENGTH, WALL, TUNNELS, DISTRICTS, waterPoly } from '../track/circuit.js';
import { roadMaterial, glowMaterial, LAMP_H, TUBE_H } from './lib.js';
import { quad, box, mat, beam, cyl, rgb, panel, shade } from './batch.js';

const LAMP = { skyway: '#ffc98f', lantern: '#ffb07a', tunnel: '#ffb35c', docks: '#d5efe4', bridge: '#dfe8ff', coil: '#e3dcff' };
export const lampGap = (path) => (path.closed ? path.L / Math.round(path.L / 38) : 15);
const col = (h) => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; };
const LAMPC = Object.fromEntries(Object.entries(LAMP).map(([k, v]) => [k, col(v)]));
const WHITER = Object.fromEntries(Object.entries(LAMPC).map(([k, c]) => { const m = (c[0] + c[1] + c[2]) / 3; return [k, c.map((v) => v * 0.38 + m * 0.62)]; })); // what concrete does with that light

/** baked lamplight at (x, height) for a wall point */
export function lampAt(path, s, x, y, wl, wr) {
  const G = lampGap(path), h = LAMP_H - y; let e = 0;
  if (!path.closed) { const ds = ((s + G / 2) % G + G) % G - G / 2, q = (4.6 * 4.6) / (Math.max(1, 4.6 - y) ** 2 + ds * ds + x * x + 4); return Math.min(1, q * q) * 0.9; }
  for (const sd of [-1, 1]) {
    const lx = sd < 0 ? -(wl - 1.5) : wr - 1.5, off = sd < 0 ? 0 : G / 2, ds = ((s - off + G / 2) % G + G) % G - G / 2;
    for (const d of [ds, Math.abs(ds) - G]) { const q = (LAMP_H * LAMP_H) / (Math.max(2, h) ** 2 + d * d + (x - lx) ** 2); e += Math.min(1.4, q * q); }
  }
  return e * 0.55;
}

// ---------------------------------------------------------------- asphalt
function buildRoads(add) {
  const roadMat = roadMaterial();
  const kerbL = new Float32Array(main.n + 1), kerbR = new Float32Array(main.n + 1);
  for (const c of corners) { // inside of the bend through it, outside on the way out
    const p = main.pieces.find((q) => q.s0 <= c.mid && q.s1 >= c.mid);
    for (let i = 0; i <= main.n; i++) {
      const s = i * main.ds, f = Math.min(1, Math.max(0, Math.min(s - (p.s0 - 4), p.s1 + 4 - s) / 10));
      const o = Math.min(1, Math.max(0, Math.min(s - (c.mid + 6), p.s1 + 46 - s) / 12));
      const e = Math.min(1, Math.max(0, Math.min(s - (p.s0 - 46), p.s0 + 12 - s) / 12));
      const [a, b] = c.dir > 0 ? [kerbR, kerbL] : [kerbL, kerbR];
      a[i] = Math.max(a[i], f); b[i] = Math.max(b[i], o, e);
    }
  }
  paths.forEach((path, pi) => {
    const G = lampGap(path), chunk = 80;
    for (let c = 0; c < path.n; c += chunk) {
      const P = [], N = [], A = [], W = [], Lt = [], T = [], D = [], I = [];
      const end = Math.min(path.n, c + chunk);
      for (let i = c; i <= end; i++) {
        const h = path.H[i], ch = Math.cos(h), sh = Math.sin(h), cam = path.CAM[i], g = path.G[i];
        const wl = path.WL[i], wr = path.WR[i], wb = path.WB ? path.WB[i] : path.WR[i];
        const n = new THREE.Vector3(sh * -g + ch * Math.sin(cam), 1, -ch * -g + sh * Math.sin(cam)).normalize();
        const s = i * path.ds, tun = path.closed && TUNNELS.some((t) => s > t[0] && s < t[1]) ? 1 : 0;
        const tc = LAMPC[path.D[Math.min(i, path.n)]];
        for (const x of [-wl - 0.6, -wl * 0.5, 0, wr * 0.5, wr + 0.6]) {
          P.push(path.X[i] + ch * x, path.Y[i] - Math.sin(cam) * x, path.Z[i] + sh * x);
          N.push(n.x, n.y, n.z); A.push(x, s); W.push(wl, wr, wb, G);
          Lt.push(tun, pi ? 1 : 0, pi ? 0 : kerbL[i], pi || wr > wb + 0.3 ? 0 : kerbR[i]); T.push(...tc); D.push(sh, -ch);
        }
        if (i < end) for (let k = 0; k < 4; k++) { const a = (i - c) * 5 + k, b = a + 5; I.push(a, a + 1, b + 1, a, b + 1, b); }
      }
      const geo = new THREE.BufferGeometry();
      const f = (k, a, n) => geo.setAttribute(k, new THREE.Float32BufferAttribute(a, n));
      f('position', P, 3); f('normal', N, 3); f('aP', A, 2); f('aW', W, 4); f('aL', Lt, 4); f('aT', T, 3); f('aD', D, 2);
      geo.setIndex(I); geo.computeBoundingSphere();
      const m = new THREE.Mesh(geo, roadMat); m.matrixAutoUpdate = false; m.userData.road = true;
      add(m);
    }
  });
  return roadMat;
}

// ---------------------------------------------------------------- walls: a profile pulled along each edge
const CONC = [0.105, 0.107, 0.12], DARK = [0.03, 0.031, 0.04], STEEL = [0.16, 0.17, 0.19];
function wallProfile(d) { // [out from the asphalt edge, height, colour, glow] points; a segment uses the colour of its END point
  const led = rgb(DISTRICTS[d].color, 0.5);
  if (d === 'tunnel') return [[0.45, 0], [0.6, 0.9, DARK], [0.62, 1.0, rgb('#ffb35c', 0.3), 0.5], [0.72, 1.05, STEEL], [0.8, 1.5, [0.13, 0.13, 0.12], -1], [0.8, 1.75, [0.16, 0.025, 0.015], -1], [0.8, 3.5, [0.15, 0.148, 0.135], -1], [0.75, 3.65, DARK], [0.1, 5.2, [0.05, 0.048, 0.045]], [-1.2, 5.9, [0.03, 0.03, 0.032]]];
  if (d === 'docks') return [[0.42, 0], [0.58, 0.28, CONC], [0.72, 0.86, CONC], [0.74, 0.92, led, 0.3], [1.02, 0.92, CONC], [1.1, 0, CONC]];
  if (d === 'lantern') return [[0.45, 0], [0.47, 0.34, [0.09, 0.085, 0.085]], [0.5, 0.4, led, 0.28], [0.9, 0.4, [0.1, 0.095, 0.09]], [0.92, 0.18, DARK], [3.4, 0.2, [0.03, 0.031, 0.037]], [3.42, -0.4, DARK]];
  return [[0.45, 0], [0.55, 0.78, CONC], [0.56, 0.84, led, 0.34], [0.62, 0.98, CONC], [0.98, 0.98, CONC], [1.05, -1.5, CONC], [-1.4, -2.3, DARK]];
}
function buildWalls(S) {
  const steps = (path) => Math.max(1, Math.round(4 / path.ds));
  const o0 = {}, o1 = {};
  paths.forEach((path) => {
    const st = steps(path);
    for (let i = 0; i < path.n; i += st) {
      const j = Math.min(path.n, i + st), s0 = i * path.ds, s1 = j * path.ds;
      sample(path, s0, o0); sample(path, Math.min(s1, path.closed ? path.L - 0.001 : path.L), o1);
      if (path.closed && j === path.n) sample(path, 0, o1);
      let d = path.D[Math.min(i + 1, path.n)];
      const inTun = path.closed && TUNNELS.some((t) => s0 + 1 > t[0] && s0 < t[1]);
      if (d === 'tunnel' && !inTun) d = 'docks';
      if (!path.closed && d === 'lantern') d = 'lantern';
      const prof = wallProfile(d);
      const b = S.at((o0.x + o1.x) / 2, (o0.z + o1.z) / 2);
      for (const side of [-1, 1]) {
        const pt = (o, out, y) => { const x = side * ((side < 0 ? o.wl : o.wr) + out); return [o.x + Math.cos(o.h) * x, o.y - Math.sin(o.cam) * x + y, o.z + Math.sin(o.h) * x, x]; };
        // the far side of a fork's mouth: no wall across it
        for (let k = 1; k < prof.length; k++) {
          const [a, ya] = prof[k - 1], [q, yq, c, glow = 0] = prof[k];
          const p0 = pt(o0, a, ya), p1 = pt(o1, a, ya), p2 = pt(o1, q, yq), p3 = pt(o0, q, yq);
          const lc = inTun ? LAMPC[d] : WHITER[d] || [1, 1, 1], litAt = (s, o, x) => { if (glow > 0) return c; const l = inTun ? 1.25 : 0.5 + 2.6 * lampAt(path, s, x, (ya + yq) / 2, o.wl, o.wr); return [c[0] * l * lc[0], c[1] * l * lc[1], c[2] * l * lc[2]]; };
          const c0 = litAt(s0, o0, (p0[3] + p3[3]) / 2), c1 = litAt(s1, o1, (p1[3] + p2[3]) / 2); // light at both ends, so it flows along the wall instead of stepping
          if (side < 0) quad(b, p0, p1, p2, p3, c0, glow, true, c1); else quad(b, p1, p0, p3, p2, c1, glow, true, c0);
        }
        // reflector posts: a tick every 20 m that streams past
        if (!inTun && i % (st * 5) === 0) {
          const t = pt(o0, 0.42, 0.55);
          box(b, mat(t[0], t[1], t[2], 0.06, 0.16, 0.34, o0.h), side < 0 ? [0.9, 0.42, 0.1] : [0.75, 0.8, 0.9], 0.12);
        }
      }
      if (d !== 'lantern' && d !== 'docks' && d !== 'tunnel') { // the belly of the viaduct
        const L0 = -(o0.wl - 1.4), R0 = o0.wr - 1.4, L1w = -(o1.wl - 1.4), R1 = o1.wr - 1.4;
        const q = (o, x) => [o.x + Math.cos(o.h) * x, o.y - 2.3, o.z + Math.sin(o.h) * x];
        quad(b, q(o0, R0), q(o0, L0), q(o1, L1w), q(o1, R1), DARK);
      }
      if (inTun) { // ceiling and its two rows of tubes
        const q = (o, x, y = 5.9) => [o.x + Math.cos(o.h) * x, o.y + y, o.z + Math.sin(o.h) * x];
        quad(b, q(o0, o0.wr - 1.2), q(o0, -o0.wl + 1.2), q(o1, -o1.wl + 1.2), q(o1, o1.wr - 1.2), [0.03, 0.03, 0.032]);
        if (i % (st * 2) === 0) for (const x of [-2.7, 2.7]) quad(b, q(o0, x + 0.2, TUBE_H), q(o0, x - 0.2, TUBE_H), q(o1, x - 0.2, TUBE_H), q(o1, x + 0.2, TUBE_H), rgb('#ffbe72', 0.8), 0.45);
      }
    }
  });
}

// ---------------------------------------------------------------- lamps
function buildLamps(S, add) {
  const heads = [], o = {};
  paths.forEach((path) => {
    const G = lampGap(path), n = Math.round(path.L / G);
    for (let k = 0; k < n; k++) for (const side of [-1, 1]) {
      const s = k * G + (side > 0 ? G / 2 : 0);
      if (path.closed && TUNNELS.some((t) => s > t[0] - 4 && s < t[1] + 4)) continue;
      sample(path, s, o);
      const d = path.D[Math.min(path.n, Math.round(s / path.ds) % (path.n + 1))], lc = LAMPC[d];
      const at = (x, y) => [o.x + Math.cos(o.h) * x, o.y - Math.sin(o.cam) * x + y, o.z + Math.sin(o.h) * x];
      const b = S.at(o.x, o.z);
      if (!path.closed) { // Needle Alley and the Container Cut: bulbs on a wire
        if (side > 0) continue;
        const a = at(-o.wl - 1.2, 5.4), c = at(o.wr + 1.2, 5.4), m = at(0, 4.7);
        beam(b, ...a, ...m, 0.03, DARK); beam(b, ...m, ...c, 0.03, DARK);
        box(b, mat(m[0], m[1] - 0.18, m[2], 0.5, 0.42, 0.5, o.h), lc, 0.35);
        heads.push([m[0], m[1] - 0.2, m[2], lc, 2.6]);
        continue;
      }
      const e = side < 0 ? -o.wl : o.wr, base = at(e + side * 0.8, 0.6), top = at(e + side * 0.8, LAMP_H - 0.2), tip = at(e - side * 1.7, LAMP_H + 0.1);
      const steel = [0.05, 0.052, 0.06];
      beam(b, ...base, ...top, 0.17, steel); beam(b, ...top, ...tip, 0.11, steel);
      const hd = at(e - side * 1.5, LAMP_H);
      box(b, mat(hd[0], hd[1] + 0.06, hd[2], 1.1, 0.1, 0.34, o.h), steel);
      box(b, mat(hd[0], hd[1] - 0.02, hd[2], 0.95, 0.05, 0.26, o.h), lc, 0.75);
      heads.push([hd[0], hd[1] - 0.05, hd[2], lc, 3.4]);
    }
  });
  const im = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), glowMaterial({ gain: 0.55 }), heads.length), m = new THREE.Matrix4(), c = new THREE.Color();
  heads.forEach(([x, y, z, lc, r], i) => { m.makeScale(r, r, r).setPosition(x, y, z); im.setMatrixAt(i, m); im.setColorAt(i, c.setRGB(...lc)); });
  im.frustumCulled = false; im.userData.glow = true; add(im);
  return heads;
}

// ---------------------------------------------------------------- piers, bridge, tunnel mouths, corner boards, gantries
function buildFurniture(S, G, atlas) {
  const o = {}, conc = [0.05, 0.052, 0.062];
  // viaduct piers
  for (let s = 0; s < LAP_LENGTH; s += 32) {
    sample(main, s, o);
    const d = main.D[Math.round(s / main.ds)];
    if (o.y < 6 || (d === 'bridge' && s > 4420 && s < 4990)) continue;
    // not through the road below
    let clear = true;
    for (let t = 0; t < main.n; t += 3) if (main.Y[t] < o.y - 5 && Math.hypot(main.X[t] - o.x, main.Z[t] - o.z) < main.WL[t] + 4) { clear = false; break; }
    if (!clear) continue;
    const b = S.at(o.x, o.z);
    box(b, mat(o.x, o.y - 2.9, o.z, o.wl * 1.75, 1.3, 2.2, o.h), conc);
    box(b, mat(o.x, (o.y - 3.4) / 2 - 1, o.z, 3, o.y - 1.4, 2, o.h), conc);
  }
  // KITE BRIDGE: two kite-shaped towers, fanned stays, a thin line of light up each edge
  const white = [0.2, 0.215, 0.25], led = rgb('#9fcaff', 0.8);
  for (const s of [4540, 4850]) {
    sample(main, s, o); const b = S.at(o.x, o.z), c = Math.cos(o.h), sn = Math.sin(o.h), y = o.y;
    const at = (x, yy, f = 0) => [o.x + c * x + sn * f, y + yy, o.z + sn * x - c * f];
    const w = o.wl + 2.6;
    for (const k of [-1, 1]) {
      beam(b, ...at(k * w * 0.55, -y - 2), ...at(k * w, 6), 2.3, white); beam(b, ...at(k * w, 6), ...at(k * 0.9, 58), 1.9, white);
      beam(b, ...at(k * (w + 0.2), 6, 1.1), ...at(k * 1.2, 58, 1.1), 0.14, led, 0.5); beam(b, ...at(k * (w + 0.2), 6, -1.1), ...at(k * 1.2, 58, -1.1), 0.14, led, 0.5);
    }
    beam(b, ...at(0, 57), ...at(0, 74), 1.5, white); box(b, mat(...at(0, 75), 0.7, 0.7, 0.7), [1, 0.08, 0.06], 0.6);
    beam(b, ...at(-w * 0.63, 26), ...at(w * 0.63, 26), 1.2, white);
    for (let i = 1; i <= 11; i++) for (const dir of [-1, 1]) for (const k of [-1, 1]) {
      const sd = s + dir * i * 13.5; sample(main, sd, Q);
      const x = k * (Q.wl + 0.9);
      beam(b, ...at(k * 0.7, 56 - i * 1.6), Q.x + Math.cos(Q.h) * x, Q.y + 0.6, Q.z + Math.sin(Q.h) * x, 0.1, [0.16, 0.175, 0.21]);
    }
  }
  // tunnel mouths: a lit portal
  for (const [s, dir] of [[TUNNELS[0][0], 1], [TUNNELS[0][1], -1]]) {
    sample(main, s, o); const b = S.at(o.x, o.z), c = Math.cos(o.h), sn = Math.sin(o.h);
    const at = (x, yy, f = 0) => [o.x + c * x + sn * f, o.y + yy, o.z + sn * x - c * f];
    const W = o.wl + 0.8;
    for (const k of [-1, 1]) box(b, mat(...at(k * (W + 5), 3.4), 10, 8.4, 3, o.h), [0.075, 0.07, 0.07]);
    box(b, mat(...at(0, 7.7), W * 2 + 20, 3.4, 3, o.h), [0.075, 0.07, 0.07]);
    box(b, mat(...at(0, 5.95, dir * -1.6), W * 2 + 0.6, 0.18, 0.2, o.h), rgb('#ffb35c', 0.9), 0.5);
    for (const k of [-1, 1]) box(b, mat(...at(k * (W + 0.25), 3, dir * -1.6), 0.18, 5.9, 0.2, o.h), rgb('#ffb35c', 0.9), 0.5);
    if (dir > 0) panel(G.at(o.x, o.z), atlas.uv.underline, ...at(0, 7.7, -1.65), 13, 1.9, o.h, 1.2);
  }
  // chevrons on the outside of every corner that needs a brake
  for (const c of corners) {
    const p = main.pieces.find((q) => q.s0 <= c.mid && q.s1 >= c.mid), step = c.R < 50 ? 7 : 11;
    for (let s = p.s0 + 2; s < Math.min(p.s1, p.s0 + 180); s += step) {
      sample(main, s, o); const side = -c.dir, x = side * ((side < 0 ? o.wl : o.wr) + 0.8);
      if (side > 0 && o.wr > lookup(main, main.WB, s) + 0.4) continue;
      const face = o.h + c.dir * -0.5, yy = o.y - Math.sin(o.cam) * x + 1.75;
      const px = o.x + Math.cos(o.h) * x, pz = o.z + Math.sin(o.h) * x;
      panel(G.at(px, pz), c.dir > 0 ? atlas.uv.chevR : atlas.uv.chevL, px, yy, pz, 1.9, 1.5, face, 1.5);
      beam(S.at(px, pz), px, yy - 1.6, pz, px, yy - 0.7, pz, 0.1, DARK);
    }
  }
  // forks: a nose of chevrons and a gantry with both names
  for (const br of branches) {
    sample(main, br.s0, o);
    const mid = lookup(main, main.WB, br.s0) + 0.6 + 0.3;
    const at = (x, yy, f = 0) => [o.x + Math.cos(o.h) * x + Math.sin(o.h) * f, o.y + yy, o.z + Math.sin(o.h) * x - Math.cos(o.h) * f];
    const b = S.at(o.x, o.z);
    cyl(b, ...at(mid, 0, 1.2), 0.62, 0.62, 1.15, 10, [0.75, 0.6, 0.05], 0.1);
    panel(G.at(o.x, o.z), atlas.uv.split, ...at(mid, 2, 1), 1.5, 1.6, o.h, 1.6);
    gantry(S, G, br.s0 - 62, [[atlas.uv[br.id === 'alley' ? 'signAlleyL' : 'signCutL'], -0.42, 7.2], [atlas.uv[br.id === 'alley' ? 'signAlleyR' : 'signCutR'], 0.62, 7.2]], br.o0 + br.w);
  }
  gantry(S, G, 900, [[atlas.uv.signLantern, 0, 9]]);
  gantry(S, G, 3170 + 160, []);
  gantry(S, G, 4060, [[atlas.uv.signBridge, 0, 9]]);
  gantry(S, G, 5150, [[atlas.uv.signCoil, 0, 9]]);
  // start line: a proper arch with the lights in it
  {
    sample(main, 0, o); const b = S.at(o.x + 1, o.z), at = (x, yy, f = 0) => [o.x + Math.cos(o.h) * x + Math.sin(o.h) * f, o.y + yy, o.z + Math.sin(o.h) * x - Math.cos(o.h) * f];
    const w = o.wl + 1.3;
    for (const k of [-1, 1]) { box(b, mat(...at(k * w, 3.2), 1.1, 7.8, 1.6, o.h), [0.05, 0.05, 0.06]); box(b, mat(...at(k * (w - 0.6), 3.4, -0.3), 0.08, 6.4, 0.16, o.h), rgb('#fcee0a', 0.8), 0.45); }
    box(b, mat(...at(0, 7.7), w * 2 + 1.1, 1.7, 1.6, o.h), [0.05, 0.05, 0.06]);
    panel(G.at(o.x, o.z), atlas.uv.start, ...at(0, 7.7, -0.85), w * 1.7, 1.5, o.h, 1.5);
    panel(G.at(o.x, o.z), atlas.uv.start, ...at(0, 7.7, 0.85), w * 1.7, 1.5, o.h + Math.PI, 1.5);
  }
  // sector lines overhead: small amber number boards
  const Q0 = {};
  for (const s of [1474, 3313, 4332]) { sample(main, s, Q0); }
}
const Q = {};
function gantry(S, G, s, signs, right = 0) {
  const o = sample(main, s, {}), b = S.at(o.x, o.z), at = (x, yy, f = 0) => [o.x + Math.cos(o.h) * x + Math.sin(o.h) * f, o.y + yy, o.z + Math.sin(o.h) * x - Math.cos(o.h) * f];
  const L = -o.wl - 1, R = Math.max(o.wr, right) + 1, st = [0.07, 0.072, 0.08];
  if (!signs.length) return;
  beam(b, ...at(L, 0), ...at(L, 7.4), 0.36, st); beam(b, ...at(R, 0), ...at(R, 7.4), 0.36, st);
  for (const [y, f] of [[7.3, 0], [6.5, 0], [7.3, 0.6]]) beam(b, ...at(L, y, f), ...at(R, y, f), 0.16, st);
  const c = (L + R) / 2, w = (R - L) / 2;
  for (const [uv, x, ww] of signs) panel(G.at(o.x, o.z), uv, ...at(c + x * w, 6.7, -0.35), ww, ww * 0.34, o.h, 0.95);
}

// ---------------------------------------------------------------- water, ground
export function waterGeometry() {
  const sh = new THREE.Shape(waterPoly.map(([x, z]) => new THREE.Vector2(x, z))), g = new THREE.ShapeGeometry(sh), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) p.setXYZ(i, p.getX(i), -1.2, p.getY(i));
  const ix = g.index.array; for (let i = 0; i < ix.length; i += 3) { const t = ix[i]; ix[i] = ix[i + 1]; ix[i + 1] = t; }
  // face up whichever way the outline was wound
  const a = new THREE.Vector3().fromBufferAttribute(p, ix[0]), b = new THREE.Vector3().fromBufferAttribute(p, ix[1]), c = new THREE.Vector3().fromBufferAttribute(p, ix[2]);
  if (b.sub(a).cross(c.sub(a)).y < 0) for (let i = 0; i < ix.length; i += 3) { const t = ix[i]; ix[i] = ix[i + 1]; ix[i + 1] = t; }
  g.computeBoundingSphere();
  return g;
}
export const inWater = (x, z) => {
  let r = false;
  for (let i = 0, j = waterPoly.length - 1; i < waterPoly.length; j = i++) { const [a, b] = waterPoly[i], [c, d] = waterPoly[j]; if ((b > z) !== (d > z) && x < ((c - a) * (z - b)) / (d - b) + a) r = !r; }
  return r;
};
/** what the ground must not cover: the water, and the road where it dips below street level */
export const GROUND_BOX = [-700, -500, 2600, 2100];
export function groundMask() {
  const c = document.createElement('canvas'); c.width = 2600; c.height = 2100; const g = c.getContext('2d');
  g.fillStyle = '#000'; g.fillRect(0, 0, c.width, c.height); g.fillStyle = '#fff'; g.strokeStyle = '#fff';
  g.beginPath(); waterPoly.forEach(([x, z], i) => (i ? g.lineTo : g.moveTo).call(g, x + 700, z + 500)); g.fill();
  for (let i = 0; i < main.n; i++) if (main.Y[i] < 1.2 && main.Y[i + 1] < 1.2) { g.lineWidth = (main.WL[i] + 1.4) * 2; g.lineCap = 'butt'; g.beginPath(); g.moveTo(main.X[i] + 700, main.Z[i] + 500); g.lineTo(main.X[i + 1] + 700.5, main.Z[i + 1] + 500); g.stroke(); }
  const t = new THREE.CanvasTexture(c); t.flipY = false; t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; t.colorSpace = THREE.NoColorSpace;
  return t;
}
export function buildTrack(S, G, atlas, add) {
  const roadMat = buildRoads(add);
  buildWalls(S);
  const heads = buildLamps(S, add);
  buildFurniture(S, G, atlas);
  return { roadMat, heads };
}
export { wrap, shade, WALL };
