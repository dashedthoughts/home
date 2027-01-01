// The road and everything bolted to it, on either map: asphalt, kerbs, walls, tunnel, lamps, corner boards, water, city floor.
// Everything here reads the map in use when it is called. What a district looks like is in its row of DISTRICTS (lamp, wall, open, bare).
import { edge } from './tokyo/edges.js';
import * as THREE from 'three';
import { paths, main, branches, corners, sample, wrap, districtAt, LAP_LENGTH, WALL, TUNNELS, DISTRICTS, GROUND, GANTRIES, SCENE, ISLANDS, waterPoly, mapId, HOUSES } from '../track/circuit.js';
import { kerbs } from '../track/kerbs.js';
import { fieldRoad } from './field/road.js';
import { U, roadMaterial, roadUniforms, structMaterial, signMaterial, glowMaterial, coneMaterial, mastAt, LAMP_H, TUBE_H } from './lib.js';
import { quad, box, mat, beam, cyl, rgb, panel, shade, structBatch, signBatch } from './batch.js';
import { putPost } from './posts.js';
import { pier } from './tokyo/highroad.js';
import { onSideRoad } from './kit.js';
import { lightAt } from './pass/lamps.js';

const dark = (path) => !!SCENE?.pass && !path.tube; // the pass: no lamps at regular steps, only the few in SCENE.lamps
export const lampGap = (path) => (dark(path) ? 1e5 : path.closed ? path.L / Math.round(path.L / 38) : path.TUN ? 30 : 15); // a link road's lamps repeat with its tunnel (BEAT in build.js)
const col = (h) => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; };
let LAMPC = {}, WHITER = {}; // lamp colours of the map in use, and what concrete does with that light
export function tint() {
  LAMPC = Object.fromEntries(Object.entries(DISTRICTS).map(([k, d]) => [k, col(d.lamp)]));
  WHITER = Object.fromEntries(Object.entries(LAMPC).map(([k, c]) => { const m = (c[0] + c[1] + c[2]) / 3; return [k, c.map((v) => v * 0.38 + m * 0.62)]; }));
}

/** baked lamplight at (x, height) for a wall point */
export function lampAt(path, s, x, y, wl, wr) {
  if (path.twin) { s = path.L - s; x = -x; [wl, wr] = [wr, wl]; path = path.twin; } // driven the other way, the lamps stay where they are
  if (SCENE?.circuit && !path.TUN) return 0.4 + 0.42 * mastAt(s, x < 0 ? x / wl : x / wr, path.L); // floodlit: brighter under a mast, like the road
  if (dark(path)) { sample(path, path.closed ? wrap(s) : s, Q); return 0.55 * lightAt(Q.x + Math.cos(Q.h) * x, Q.y + y, Q.z + Math.sin(Q.h) * x).e; }
  const G = lampGap(path), h = LAMP_H - y; let e = 0;
  if (!path.closed && !path.TUN) { const ds = ((s + G / 2) % G + G) % G - G / 2, q = (4.6 * 4.6) / (Math.max(1, 4.6 - y) ** 2 + ds * ds + x * x + 4); return Math.min(1, q * q) * 0.9; }
  for (const sd of [-1, 1]) {
    const lx = sd < 0 ? -(wl - 1.5) : wr - 1.5, off = sd < 0 ? 0 : G / 2, ds = ((s - off + G / 2) % G + G) % G - G / 2;
    for (const d of [ds, Math.abs(ds) - G]) { const q = (LAMP_H * LAMP_H) / (Math.max(2, h) ** 2 + d * d + (x - lx) ** 2); e += Math.min(1.4, q * q); }
  }
  return e * 0.55;
}

// ---------------------------------------------------------------- asphalt
/** a real street of the city: grey kerbs and town paint, never a racing circuit's red and white */
const inTown = (d) => mapId === 'tokyo' && DISTRICTS[d]?.wall === 'street';
/** a car park is not a circuit either: no painted kerbs, and three arrows to a bend */
const inLot = (d) => mapId === 'tokyo' && d === 'lot';
function* buildRoads(add) {
  const roadMat = SCENE?.field ? fieldRoad() : roadMaterial();
  const { L: kerbL, R: kerbR } = kerbs(); // where they are painted is the road's own business, for the tyres feel them too. -1 = town paint, see roadMaterial
  for (const [pi, path] of paths.entries()) {
    const G = lampGap(path), own = dark(path), link = !!path.tube, chunk = link ? 80 : 130, s0 = link ? path.tube[0] : 0; // both drawings of a link tunnel count from where it starts, so changing one for the other shows nothing
    for (let c = 0; c < path.n; c += chunk) {
      const P = [], N = [], A = [], W = [], Lt = [], T = [], D = [], I = [];
      const end = Math.min(path.n, c + chunk); let rows = 0;
      for (let at = c; at <= end;) {
        // in a tight bend two metres of road turn too far for one straight piece: the painted line had corners. There it is cut finer, and bent
        const i = Math.floor(at + 1e-6), t = at - i > 1e-6 ? at - i : 0, j = t ? i + 1 : i, mix = (A) => (t ? A[i] + (A[j] - A[i]) * t : A[i]), turn = i < end ? path.H[i + 1] - path.H[i] : 0, cut = Math.min(4, Math.max(1, Math.ceil(Math.abs(turn) / 0.035))), last = at > end - 1e-6; at = t + 1 / cut > 1 - 1e-6 ? i + 1 : at + 1 / cut;
        const h = mix(path.H), ch = Math.cos(h), sh = Math.sin(h), cam = mix(path.CAM), g = mix(path.G), bow = (-turn * path.ds * t * (1 - t)) / 2, X = mix(path.X) + ch * bow, Y = mix(path.Y), Z = mix(path.Z) + sh * bow;
        const wl = mix(path.WL), wr = mix(path.WR), wa = path.WA ? mix(path.WA) : wl, wb = path.WB ? mix(path.WB) : wr, kl = mix(kerbL), kr = mix(kerbR);
        const n = new THREE.Vector3(sh * -g + ch * Math.sin(cam), 1, -ch * -g + sh * Math.sin(cam)).normalize();
        const s = (i + t) * path.ds, tun = (path.closed ? TUNNELS : path.TUN || []).some((t) => s > t[0] && s < t[1]) ? 1 : 0;
        const tc = LAMPC[path.D[Math.min(i, path.n)]];
        for (const x of [-wl - 0.6, -wl * 0.5, 0, wr * 0.5, wr + 0.6]) {
          P.push(X + ch * x, Y - Math.sin(cam) * x, Z + sh * x); const lit = own ? lightAt(X + ch * x, Y, Z + sh * x) : null;
          N.push(n.x, n.y, n.z); A.push(x, s - s0); W.push(wl, wr, wb, lit ? -1 - lit.e : G); // below zero: how much lamplight there is, worked out here
          Lt.push(tun, link ? -1 : pi ? 1 : 0, pi || (wl > wa + 0.3 && kl > 0) ? 0 : kl, pi || (wr > wb + 0.3 && kr > 0) ? 0 : kr); T.push(...(lit ? lit.c : tc)); D.push(sh, -ch);
        }
        if (!last) for (let k = 0; k < 4; k++) { const a = rows * 5 + k, b = a + 5; I.push(a, a + 1, b + 1, a, b + 1, b); } rows++;
      }
      const geo = new THREE.BufferGeometry();
      const f = (k, a, n) => geo.setAttribute(k, new THREE.Float32BufferAttribute(a, n));
      f('position', P, 3); f('normal', N, 3); f('aP', A, 2); f('aW', W, 4); f('aL', Lt, 4); f('aT', T, 3); f('aD', D, 2);
      geo.setIndex(I); geo.computeBoundingSphere();
      const m = new THREE.Mesh(geo, roadMat); m.matrixAutoUpdate = false; m.userData.road = true; if (SCENE?.field) m.renderOrder = 1; /* the black glass is the dearest thing there: last of all that is solid, so nothing that stands on it is painted over */
      add(m); yield;
    }
  }
  return roadMat;
}

// ---------------------------------------------------------------- walls: a profile pulled along each edge
const CONC = [0.105, 0.107, 0.12], DARK = [0.03, 0.031, 0.04], STEEL = [0.16, 0.17, 0.19], PAVE = [0.05, 0.051, 0.058], RAIL = [0.3, 0.3, 0.3];
function wallProfile(d) { // [out from the asphalt edge, height, colour, glow] points; a segment uses the colour of its END point
  const led = mapId === 'tokyo' ? rgb(DISTRICTS[d].lamp, 0.3) : rgb(DISTRICTS[d].color, 0.5); // on real roads the line of light is a row of plain lamps
  const k = DISTRICTS[d].wall;
  if (k === 'tunnel') return [[0.45, 0], [0.6, 0.9, DARK], [0.62, 1.0, rgb('#ffb35c', 0.3), 0.5], [0.72, 1.05, STEEL], [0.8, 1.5, [0.21, 0.206, 0.19], -1], [0.8, 1.75, [0.2, 0.03, 0.018], -1], [0.8, 3.5, [0.24, 0.235, 0.215], -1], [0.75, 3.65, DARK], [0.1, 5.2, [0.05, 0.048, 0.045]], [-1.2, 5.9, [0.03, 0.03, 0.032]]];
  if (k === 'quay') return [[0.42, 0], [0.58, 0.28, CONC], [0.72, 0.86, CONC], [0.74, 0.92, led, 0.3], [1.02, 0.92, CONC], [1.1, 0, CONC]];
  // a town street: a low kerb, four metres of pavement, a white guard rail you slide along. null = nothing between these two points
  if (k === 'street' && mapId !== 'kite') return [[0.42, 0], [0.46, 0.14, CONC], [0.6, 0.15, CONC], [4.6, 0.17, PAVE], [4.62, -0.45, DARK], [0.62, 0.42, null], [0.6, 0.5, RAIL], [0.62, 0.68, null], [0.6, 0.8, RAIL], [0.74, 0.8, RAIL]];
  if (k === 'plaza') return [[0.45, 0], [0.5, 0.05, CONC], [0.75, 0.06, CONC], [9, 0.08, PAVE], [9.02, -0.45, DARK]];
  if (k === 'lot') return [[0.42, 0], [0.48, 0.42, CONC], [0.5, 0.5, [0.5, 0.42, 0.06]], [0.72, 0.5, CONC], [0.78, -0.45, CONC]];
  if (k === 'street') return [[0.45, 0], [0.47, 0.34, [0.09, 0.085, 0.085]], [0.5, 0.4, led, 0.28], [0.9, 0.4, [0.1, 0.095, 0.09]], [0.92, 0.18, DARK], [3.4, 0.2, [0.03, 0.031, 0.037]], [3.42, -0.4, DARK]];
  return [[0.45, 0], [0.55, 0.78, CONC], [0.56, 0.84, led, 0.34], [0.62, 0.98, CONC], [0.98, 0.98, CONC], [1.05, -1.5, CONC], [-1.4, -2.3, DARK]];
}
/** a steel pipe bent through these points, all in one upright plane: r = its radius, out = the level direction square to that plane, col(i) = its colour at point i */
function pipe(b, pts, r, out, col, glow = 0) {
  const rings = pts.map((p, i) => {
    const a = pts[Math.max(0, i - 1)], c = pts[Math.min(pts.length - 1, i + 1)], u = (q, w) => { const d = [w[0] - q[0], w[1] - q[1], w[2] - q[2]], l = Math.hypot(...d) || 1; return d.map((v) => v / l); }, t0 = i ? u(a, p) : u(p, c), t1 = i < pts.length - 1 ? u(p, c) : t0;
    const t = u([0, 0, 0], [t0[0] + t1[0], t0[1] + t1[1], t0[2] + t1[2]]), k = 1 / Math.max(0.5, t[0] * t0[0] + t[1] * t0[1] + t[2] * t0[2]), n = [out[1] * t[2] - out[2] * t[1], out[2] * t[0] - out[0] * t[2], out[0] * t[1] - out[1] * t[0]]; // mitred, so a bend has no gap in it
    return Array.from({ length: 6 }, (_, q) => { const A = (q / 6) * Math.PI * 2, x = Math.cos(A) * r, y = Math.sin(A) * r * k; return [p[0] + out[0] * x + n[0] * y, p[1] + out[1] * x + n[1] * y, p[2] + out[2] * x + n[2] * y]; });
  });
  for (let i = 1; i < rings.length; i++) for (let q = 0; q < 6; q++) { const w = (q + 1) % 6; quad(b, rings[i - 1][w], rings[i][w], rings[i][q], rings[i - 1][q], col(i - 1), glow, true, col(i)); }
}
/** where people have pulled in there is no rail to slide along, but the edge of the road is as solid there as anywhere: hoops of steel pipe stand on the kerb, close enough together that no car gets between them */
function* hoops(S, path, step, side_) {
  const o = {}, HOOP = 1.62, GAP = 1.1, R = 0.042;
  for (const B of SCENE?.bays || []) {
    yield; const from = (Math.floor(B.s0 / step - 0.5) + 1) * step + 0.35, to = Math.ceil(B.s1 / step - 0.5) * step - 0.35, n = Math.max(1, Math.round((to - from + GAP) / (HOOP + GAP))), pitch = (to - from + GAP) / n, long = pitch - GAP; // from the end of one rail to the start of the next
    for (let i = 0; i < n; i++) {
      const s = from + i * pitch, at = (g, y) => { sample(path, wrap(s + g), o); const x = B.side * ((B.side < 0 ? o.wl : o.wr) + 0.555); return [o.x + Math.cos(o.h) * x, o.y - Math.sin(o.cam) * x + y, o.z + Math.sin(o.h) * x]; }, mid = at(long / 2, 0); if (side_(...mid)) continue;
      const out = [Math.cos(o.h), 0, Math.sin(o.h)], b = S.at(mid[0], mid[2]), lc = WHITER[districtAt(path, s)] || [1, 1, 1], l = 0.28 + 2.9 * lampAt(path, s + long / 2, B.side * (o.wr + 0.5), 0.7, o.wl, o.wr), C = (c) => () => c.map((v, k) => v * l * lc[k]), steel = C([0.42, 0.42, 0.41]), low = C([0.3, 0.3, 0.3]);
      pipe(b, [at(0, 0.1), at(0, 0.7), at(0.05, 0.79), at(0.14, 0.83), at(long - 0.14, 0.83), at(long - 0.05, 0.79), at(long, 0.7), at(long, 0.1)], R, out, steel);
      pipe(b, [at(R, 0.45), at(long - R, 0.45)], R * 0.7, out, low);
      for (const g of [0, long]) pipe(b, [at(g, 0.56), at(g, 0.66)], R + 0.008, out, () => [0.95, 0.3, 0.03], 0.1); // a reflecting band on each leg
    }
  }
}
export function* buildWalls(S, list) {
  const steps = (path) => Math.max(1, Math.round(4 / path.ds));
  const o0 = {}, o1 = {}, om = {};
  // where a shortcut leaves the main road and comes back to it, nothing that belongs to the one may stand in the other
  const NEAR = 120, meets = branches.filter((b) => b.path && b.s0 !== undefined);
  /** the stretch of the OTHER road that runs beside this bit of this one: [road, from, to] */
  const beside = (path, s) => {
    const out = [];
    for (const b of meets) {
      if (path === b.path) { if (s < NEAR) out.push([main, b.s0 - 40, b.s0 + NEAR + 40]); if (path.L - s < NEAR) out.push([main, b.s1 - NEAR - 40, b.s1 + 40]); }
      else if (path === main) { if (Math.abs(wrap(s - b.s0 + 40)) < NEAR + 80) out.push([b.path, 0, NEAR + 40]); if (Math.abs(wrap(s - b.s1 + NEAR + 40)) < NEAR + 80) out.push([b.path, b.path.L - NEAR - 40, b.path.L]); }
    }
    return out;
  };
  /** a point every six metres along a stretch of road, worked out once: thousands of points ask how far off it is */
  const known = new Map(), marks = (road, a, b) => { let m = known.get(road); if (!m) known.set(road, (m = new Map())); const k = a * 1e4 + b; let L = m.get(k); if (!L) { L = []; for (let q = a; q <= b; q += 6) { sample(road, road.closed ? wrap(q) : Math.min(Math.max(q, 0), road.L), om); L.push(om.x, om.z); } m.set(k, L); } return L; };
  /** is this point over that road's asphalt, clear of its edge line? */
  const over = (p, [road, a, b]) => {
    const at = (s) => sample(road, road.closed ? wrap(s) : Math.min(Math.max(s, 0), road.L), om); let best = 1e9, s = a;
    const L = marks(road, a, b); for (let i = 0; i < L.length; i += 2) { const d = (p[0] - L[i]) ** 2 + (p[2] - L[i + 1]) ** 2; if (d < best) { best = d; s = a + (i / 2) * 6; } }
    if (best > 900) return false; for (let k = 0; k < 2; k++) { at(s); s += (p[0] - om.x) * Math.sin(om.h) - (p[2] - om.z) * Math.cos(om.h); } if (!road.closed && (s < -0.5 || s > road.L + 0.5)) return false;
    at(s); const x = (p[0] - om.x) * Math.cos(om.h) + (p[2] - om.z) * Math.sin(om.h); return Math.abs(p[1] - om.y) < 2 && x > -om.wl + 0.3 && x < om.wr - 0.3;
  };
  const mid = (a, b, t = 0.5) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  const blocks = (near, p0, p1, p2, p3) => near.length > 0 && [p0, p1, p2, p3, mid(p0, p1), mid(p2, p3), mid(p0, p3), mid(p1, p2), mid(p0, p2)].some((p) => near.some((r) => over(p, r)));
  const side_ = onSideRoad(), bay = (s, side) => (SCENE?.bays || []).some((b) => b.side === side && s > b.s0 && s < b.s1);
  for (const path of list) {
    const st = steps(path), roofs = path.closed ? TUNNELS : path.TUN || [], door = (s, side) => path === main && HOUSES.some((h) => h.side === side && Math.abs(s - h.s) < 6.2); // no wall before the door of a safe house: it lays its own ramp (safehouses.js)
    for (let i = 0; i < path.n; i += st) {
      if (i % (st * 4) === 0) yield;
      const j = Math.min(path.n, i + st), s0 = i * path.ds, s1 = j * path.ds;
      sample(path, s0, o0); sample(path, Math.min(s1, path.closed ? path.L - 0.001 : path.L), o1);
      if (path.closed && j === path.n) sample(path, 0, o1);
      let d = path.D[Math.min(i + 1, path.n)];
      const inTun = roofs.some((t) => s0 + 1 > t[0] && s0 < t[1]);
      if (DISTRICTS[d].bare && !inTun) d = DISTRICTS[d].bare;
      const prof = wallProfile(d);
      const b = S.at((o0.x + o1.x) / 2, (o0.z + o1.z) / 2);
      const near = beside(path, s0), cast = [1.22, 0.7][(i / st >> 1) & 1]; // the parapet is cast in pieces of eight metres, no two poured alike: one long even wall does not move for the eye
      for (const side of [-1, 1]) {
        const pt = (o, out, y) => { const x = side * ((side < 0 ? o.wl : o.wr) + out); return [o.x + Math.cos(o.h) * x, o.y - Math.sin(o.cam) * x + y, o.z + Math.sin(o.h) * x, x]; };
        if (door((s0 + s1) / 2, side) || (path === main && Math.abs(side < 0 ? o0.wl - o1.wl : o0.wr - o1.wr) > 2)) continue; // no wall across the mouth of a fork
        const wide = prof[3]?.[0] > 2 ? prof[3][0] : 0, bare = wide && blocks(near, pt(o0, 1.2, 0), pt(o1, 1.2, 0), pt(o1, wide, 0), pt(o0, wide, 0)), cross = path === main && wide && !inTun && [o0, o1].some((o) => [0.9, 2.6, wide - 0.2].some((u) => side_(...pt(o, u, 0).slice(0, 3))));
        for (let k = 1; k < prof.length; k++) {
          const [a, ya] = prof[k - 1], [q, yq, c, glow = 0] = prof[k]; if (!c || ((bare || cross) && q > 1) || (c === RAIL && path === main && bay((s0 + s1) / 2, side))) continue;
          const p0 = pt(o0, a, ya), p1 = pt(o1, a, ya), p2 = pt(o1, q, yq), p3 = pt(o0, q, yq); if (blocks(near, p0, p1, p2, p3)) continue;
          const lc = inTun ? LAMPC[d] : WHITER[d] || [1, 1, 1], litAt = (s, o, x) => { if (glow > 0) return c; const l = inTun ? 1.25 : 0.2 + 2.9 * lampAt(path, s, x, (ya + yq) / 2, o.wl, o.wr); return [0, 1, 2].map((k) => c[k] * l * lc[k] * (yq < 1.3 ? cast : 1)); };
          const c0 = litAt(s0, o0, (p0[3] + p3[3]) / 2), c1 = litAt(s1, o1, (p1[3] + p2[3]) / 2); // light at both ends, so it flows along the wall instead of stepping
          if (side < 0) quad(b, p0, p1, p2, p3, c0, glow, true, c1); else quad(b, p1, p0, p3, p2, c1, glow, true, c0);
        }
        // reflector posts: a tick every 12 m that streams past
        if (!inTun && i % (st * 3) === 0 && !DISTRICTS[d].open) {
          const t = pt(o0, 0.42, 0.55); if (!near.some((r) => over(pt(o0, 0.1, 0.55), r) || over(pt(o0, 0.6, 0.55), r)))
          box(b, mat(t[0], t[1], t[2], 0.06, 0.16, 0.34, o0.h), side < 0 ? [0.9, 0.42, 0.1] : [0.75, 0.8, 0.9], 0.12);
        }
      }
      if (DISTRICTS[d].wall === 'rail') { // the belly of the viaduct
        const L0 = -(o0.wl - 1.4), R0 = o0.wr - 1.4, L1w = -(o1.wl - 1.4), R1 = o1.wr - 1.4;
        const q = (o, x) => [o.x + Math.cos(o.h) * x, o.y - 2.3, o.z + Math.sin(o.h) * x];
        quad(b, q(o0, R0), q(o0, L0), q(o1, L1w), q(o1, R1), DARK);
      }
      if (inTun) { // ceiling and its two rows of tubes
        const q = (o, x, y = 5.9) => [o.x + Math.cos(o.h) * x, o.y + y, o.z + Math.sin(o.h) * x];
        quad(b, q(o0, o0.wr - 0.7, 5.88), q(o0, -o0.wl + 0.7, 5.88), q(o1, -o1.wl + 0.7, 5.88), q(o1, o1.wr - 0.7, 5.88), [0.03, 0.03, 0.032]); // a little wider than the walls lean, so no bend can open a slit
        if (i % (st * 2) === 0) for (const x of [-2.7, 2.7]) quad(b, q(o0, x + 0.2, TUBE_H), q(o0, x - 0.2, TUBE_H), q(o1, x - 0.2, TUBE_H), q(o1, x + 0.2, TUBE_H), rgb('#ffbe72', 0.8), 0.45);
      }
    }
    if (path === main) yield* hoops(S, path, st * path.ds, side_);
  }
}

// ---------------------------------------------------------------- lamps
function* buildLamps(S, add, list) {
  const heads = [], o = {};
  for (const path of list) {
    const G = lampGap(path), n = Math.round(path.L / G);
    for (let k = 0; k < n; k++) for (const side of [-1, 1]) {
      const s = k * G + (side > 0 ? G / 2 : 0); if (side < 0 && k % 24 === 23) yield;
      if ((path.closed ? TUNNELS : path.TUN || []).some((t) => s > t[0] - 4 && s < t[1] + 4)) continue;
      sample(path, s, o);
      const d = path.D[Math.min(path.n, Math.round(s / path.ds) % (path.n + 1))], lc = LAMPC[d];
      if (DISTRICTS[d].roof) continue; // a deck overhead carries its own lamps
      const at = (x, y) => [o.x + Math.cos(o.h) * x, o.y - Math.sin(o.cam) * x + y, o.z + Math.sin(o.h) * x];
      const b = S.at(o.x, o.z);
      if (!path.closed && !path.TUN) { // the shortcuts: bulbs on a wire
        if (side > 0) continue;
        const a = at(-o.wl - 1.2, 5.4), c = at(o.wr + 1.2, 5.4), m = at(0, 4.7);
        beam(b, ...a, ...m, 0.03, DARK); beam(b, ...m, ...c, 0.03, DARK);
        if (mapId === 'tokyo') { cyl(b, m[0], m[1] - 0.3, m[2], 0.05, 0.17, 0.12, 8, DARK); cyl(b, m[0], m[1] - 0.42, m[2], 0.1, 0.13, 0.12, 8, lc.map((v) => v * 0.7), 0.3); } // a shaded bulb
        else box(b, mat(m[0], m[1] - 0.18, m[2], 0.5, 0.42, 0.5, o.h), lc, 0.35);
        heads.push([m[0], m[1] - 0.35, m[2], lc, mapId === 'tokyo' ? 1 : 1.5]);
        continue;
      }
      const e = side < 0 ? -o.wl : o.wr, base = at(e + side * 0.8, 0.6), top = at(e + side * 0.8, LAMP_H - 0.2), tip = at(e - side * 1.7, LAMP_H + 0.1);
      const steel = [0.05, 0.052, 0.06];
      beam(b, ...base, ...top, 0.17, steel); beam(b, ...top, ...tip, 0.11, steel);
      const hd = at(e - side * 1.5, LAMP_H);
      box(b, mat(hd[0], hd[1] + 0.06, hd[2], 1.1, 0.1, 0.34, o.h), steel);
      box(b, mat(hd[0], hd[1] - 0.02, hd[2], 0.95, 0.05, 0.26, o.h), lc, 0.75);
      heads.push([hd[0], hd[1] - 0.05, hd[2], lc, 1.5]);
    }
  }
  yield;
  if (!heads.length) return heads; // a road without a single lamp
  const im = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), glowMaterial({ gain: 0.9 }), heads.length), m = new THREE.Matrix4(), c = new THREE.Color();
  heads.forEach(([x, y, z, lc, r], i) => { m.makeScale(r, r, r).setPosition(x, y, z); im.setMatrixAt(i, m); im.setColorAt(i, c.setRGB(...lc)); });
  im.frustumCulled = false; im.userData.glow = true; add(im);
  const rain = new THREE.InstancedMesh(im.geometry, coneMaterial(), heads.length); heads.forEach(([x, y, z, lc], i) => { rain.setMatrixAt(i, m.makeTranslation(x, y, z)); rain.setColorAt(i, c.setRGB(...lc).multiplyScalar(0.3)); });
  rain.frustumCulled = false; rain.visible = false; rain.renderOrder = 7; rain.userData.cone = true; add(rain);
  return heads;
}

// ---------------------------------------------------------------- piers, bridge, tunnel mouths, corner boards, gantries
function* buildFurniture(S, G, atlas, add) {
  const o = {}, conc = [0.05, 0.052, 0.062];
  // viaduct piers. Not where a bridge hangs, not in the railway's way
  const B = SCENE ? SCENE.bridge : { towers: [{ s: 4540 }, { s: 4850 }], from: 4420, to: 4990 };
  for (const path of paths) for (let s = 0; s < path.L; s += 32) {
    sample(path, s, o); if (((s / 32) | 0) % 5 === 0) yield;
    if (o.y < 6 || (path === main && s > B.from && s < B.to)) continue;
    // not through the road below
    let clear = true;
    for (const p of paths) for (let t = 0; clear && t < p.n; t += 3) if (p.Y[t] < o.y - 5 && Math.hypot(p.X[t] - o.x, p.Z[t] - o.z) < Math.max(p.WL[t], p.WR[t]) + 4) clear = false;
    if (!clear || (SCENE && SCENE.train.path.some(([x, z], i, a) => i && toSegment(o.x, o.z, a[i - 1], [x, z]) < SCENE.train.half + 4))) continue;
    const b = S.at(o.x, o.z); if (mapId === 'tokyo') { pier(b, o); continue; }
    box(b, mat(o.x, o.y - 2.9, o.z, o.bl * 1.75, 1.3, 2.2, o.h), conc);
    box(b, mat(o.x, (o.y - 3.4) / 2 - 1, o.z, 3, o.y - 1.4, 2, o.h), conc);
  }
  if (mapId === 'kite') { // KITE BRIDGE: two kite-shaped towers, fanned stays, a thin line of light up each edge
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
  } }
  // tunnel mouths: a lit portal
  for (const [s, dir] of [[TUNNELS[0][0], 1], [TUNNELS[0][1], -1]]) {
    sample(main, s, o); const b = S.at(o.x, o.z), c = Math.cos(o.h), sn = Math.sin(o.h);
    const at = (x, yy, f = 0) => [o.x + c * x + sn * f, o.y + yy, o.z + sn * x - c * f];
    const W = o.wl + 0.8;
    for (const k of [-1, 1]) box(b, mat(...at(k * (W + (mapId === 'kite' ? 5.1 : 5)), 3.4), 10, 8.4, 3, o.h), [0.075, 0.07, 0.07]);
    box(b, mat(...at(0, 7.7), W * 2 + 20, 3.4, 3, o.h), [0.075, 0.07, 0.07]);
    box(b, mat(...at(0, 5.95, dir * -1.6), W * 2 + 0.6, 0.18, 0.2, o.h), rgb('#ffb35c', 0.9), 0.5);
    for (const k of [-1, 1]) box(b, mat(...at(k * (W + 0.25), 3, dir * -1.6), 0.18, 5.9, 0.2, o.h), rgb('#ffb35c', 0.9), 0.5);
    if (mapId === 'kite') { // the mouth is square and the lining is not: a collar shuts the corners between them, a hand narrower than the lining all round, or the sky shows there
      const f = dir > 0 ? 1.62 : 0.6, far = o.wl + 1.8, C = [0.075, 0.07, 0.07], face = (flip, p, q, r, t) => (flip ? quad(b, q, p, t, r, C) : quad(b, p, q, r, t, C));
      const rim = [[0.4, 0], [0.56, 1], [0.74, 1.5], [0.74, 3.5], [0.69, 3.6], [0.02, 5.06], [-1.2, 5.74]];
      for (const k of [-1, 1]) for (let i = 1; i < rim.length; i++) { const [x0, y0] = rim[i - 1], [x1, y1] = rim[i]; face(k * dir < 0, at(k * (o.wl + x0), y0, f), at(k * far, y0, f), at(k * far, y1, f), at(k * (o.wl + x1), y1, f)); }
      face(dir < 0, at(-far, 5.74, f), at(far, 5.74, f), at(far, 6.6, f), at(-far, 6.6, f));
    }
    if (dir > 0) panel(G.at(o.x, o.z), atlas.uv.underline, ...at(0, 7.7, -1.65), 13, 1.9, o.h, 1.2);
  }
  yield;
  // chevrons on the outside of every corner that needs a brake
  const aside = onSideRoad(), RS = structBatch(), RG = signBatch(); // the town's: its own drawing, put out for a race and taken in afterwards
  for (const c of corners) {
    if (DISTRICTS[districtAt(main, c.mid)].open) { // a square has no wall to read the bend from: tall lit arrows on the far kerb, over the heads of the crowd, turned to whoever comes down the street. They stand there every night
      const eye = {}, side = -c.dir, B = []; sample(main, c.s - 70, eye); for (let s = c.s + 7; s < c.end - 12; s += 9.5) { sample(main, s, o); const e = side < 0 ? o.wl : o.wr, at = (q) => [o.x + Math.cos(o.h) * side * (e + q), o.z + Math.sin(o.h) * side * (e + q)], [ax, az] = at(2), [px, pz] = at(1.25 + 1.8 * Math.abs(Math.sin(Math.atan2(ax - eye.x, -(az - eye.z)) - o.h))); /* however it is turned, no corner of it hangs over the road */ if ((side < 0 ? o.wl - o.bl : o.wr - o.br) > 0.4 || aside(px, o.y, pz, 0.8)) continue; B.push([px, pz, o.y]); }
      for (const [px, pz, y] of B) { const face = Math.atan2(px - eye.x, -(pz - eye.z)), cx = Math.cos(face), cz = Math.sin(face), b = S.at(px, pz); for (const k of [-0.9, 0.9]) beam(b, px + cx * k, y, pz + cz * k, px + cx * k, y + 4.8, pz + cz * k, 0.12, DARK); box(b, mat(px, y + 3.8, pz, 3.5, 2.4, 0.14, face), DARK); panel(G.at(px, pz), c.dir > 0 ? atlas.uv.chevR : atlas.uv.chevL, px - Math.sin(face) * 0.1, y + 3.8, pz + Math.cos(face) * 0.1, 3.3, 2.2, face, -2); }
      continue; }
    const p = main.pieces.find((q) => q.s0 <= c.mid && q.s1 >= c.mid), lot = inLot(districtAt(main, c.mid)), step = lot ? 13 : c.R < 50 ? 7 : 11, town = inTown(districtAt(main, c.mid)); if (town && c.R > 60) continue; // a street bend you can take flat needs no board
    for (let s = p.s0 + (town ? 8 : 2); s < Math.min(p.s1, p.s0 + (town ? 62 : lot ? 40 : 180)); s += town ? 9 : step) {
      const side = -c.dir, wall = !town && !lot && mapId === 'tokyo', tun = wall && TUNNELS.find((t) => s > t[0] && s < t[1]);
      let u = s; if (wall) { // a board stands before a lamp post, never behind it, and beside a door or a hose in the tunnel there is none. by: metres past the last one on this side
        const every = tun ? 48 : lampGap(main), first = tun ? tun[0] + (side < 0 ? 30 : 54) : side > 0 ? every / 2 : 0, by = ((s - first + 4 + every * 99) % every) - 4; if (tun ? by > -3.4 && by < 5 : by > -1.4 && by < 5) { if (tun) continue; u = s - by + (by < 1.8 ? -1.6 : 5); } }
      sample(main, u, o);
      const x = side * ((side < 0 ? o.wl : o.wr) + (town ? 1.62 : tun ? 0.27 : wall ? 0.36 : 0.8));
      if ((side < 0 ? o.wl - o.bl : o.wr - o.br) > 0.4) continue; // not across the mouth of a fork
      const face = o.h + c.dir * (wall ? (tun ? -1.15 : -1) : -0.5), yy = o.y - Math.sin(o.cam) * x + 1.75; // in Tokyo sound walls and tiles stand a hand's width behind the parapet: there a board lies along them, or half of it is inside
      const px = o.x + Math.cos(o.h) * x, pz = o.z + Math.sin(o.h) * x;
      if (aside(px, o.y, pz, 0.8)) continue; // nor hanging into a side road that runs along the bend
      if (town) { // a street event's barrier: a white and orange block of water with a lit arrow on it
        const b = RS.at(px, pz), g = yy - 1.6, w = [0.5, 0.5, 0.48], q = [0.62, 0.16, 0.02]; for (const [dy, hh, t, c1] of [[0.14, 0.28, 0.62, w], [0.46, 0.36, 0.46, q], [0.8, 0.32, 0.34, w]]) box(b, mat(px, g + dy, pz, 2.2, hh, t, face), c1); { const cx = Math.cos(face) * 1.1, cz = Math.sin(face) * 1.1; edge([px - cx, g + 0.99, pz - cz], [px + cx, g + 0.99, pz + cz]); }
        for (const k of [-0.8, 0.8]) beam(b, px + Math.cos(face) * k, g + 0.9, pz + Math.sin(face) * k, px + Math.cos(face) * k, g + 1.2, pz + Math.sin(face) * k, 0.06, DARK);
        box(b, mat(px, g + 1.5, pz, 1.42, 0.86, 0.1, face), DARK); panel(RG.at(px, pz), c.dir > 0 ? atlas.uv.chevR : atlas.uv.chevL, px - Math.sin(face) * 0.07, g + 1.5, pz + Math.cos(face) * 0.07, 1.3, 0.76, face, -1.2); continue;
      }
      panel(G.at(px, pz), c.dir > 0 ? atlas.uv.chevR : atlas.uv.chevL, px, yy, pz, 1.9, 1.5, face, -1.5); // less than nothing: a lamp that never goes out (signMaterial)
      if (wall) { const X = x + side * (tun ? 0.4 : 0.42), bx = o.x + Math.cos(o.h) * X, bz = o.z + Math.sin(o.h) * X; beam(S.at(px, pz), bx, yy - 0.9, bz, bx, yy - 0.2, bz, 0.08, DARK); beam(S.at(px, pz), bx, yy - 0.25, bz, px + (bx - px) * 0.1, yy - 0.25, pz + (bz - pz) * 0.1, 0.08, DARK); continue; } // a foot on the parapet and an arm to the board
      beam(S.at(px, pz), px, yy - 1.6, pz, px, yy - 0.7, pz, 0.1, DARK);
    }
  }
  // forks: a nose of chevrons and a gantry with both names. (Tokyo's gantries stand in tokyo/highroad.js)
  for (const br of branches) {
    sample(main, br.s0, o);
    const k = br.side, mid = k * ((k < 0 ? o.bl : o.br) + 0.9), i = branches.indexOf(br);
    const at = (x, yy, f = 0) => [o.x + Math.cos(o.h) * x + Math.sin(o.h) * f, o.y + yy, o.z + Math.sin(o.h) * x - Math.cos(o.h) * f];
    putPost(add, { s: br.s0, foot: at(mid, 0, 1.2), h: o.h, board: at(mid, 2, 1), uv: atlas.uv.split, tex: atlas.tex });
    if (mapId !== 'tokyo') gantry(S, G, br.s0 - 62, [[atlas.uv[`fork${i}L`], k < 0 ? -0.62 : -0.42, 7.2], [atlas.uv[`fork${i}R`], k < 0 ? 0.42 : 0.62, 7.2]], br.o0 + k * br.w);
  }
  if (mapId !== 'tokyo') for (const [s, sign] of GANTRIES) gantry(S, G, s, [[atlas.uv[sign], 0, 9]]);
  // start line: a proper arch with the lights in it
  {
    sample(main, 0, o); const b = S.at(o.x + 1, o.z), at = (x, yy, f = 0) => [o.x + Math.cos(o.h) * x + Math.sin(o.h) * f, o.y + yy, o.z + Math.sin(o.h) * x - Math.cos(o.h) * f];
    const w = o.wl + 1.3;
    for (const k of [-1, 1]) { box(b, mat(...at(k * w, 3.2), 1.1, 7.8, 1.6, o.h), [0.05, 0.05, 0.06]); box(b, mat(...at(k * (w - 0.6), 3.4, -0.3), 0.08, 6.4, 0.16, o.h), rgb('#fcee0a', 0.8), 0.45); }
    box(b, mat(...at(0, 7.7), w * 2 + 1.1, 1.7, 1.6, o.h), [0.05, 0.05, 0.06]);
    panel(G.at(o.x, o.z), atlas.uv.start, ...at(0, 7.7, -0.85), w * 1.7, 1.5, o.h, 1.5);
    panel(G.at(o.x, o.z), atlas.uv.start, ...at(0, 7.7, 0.85), w * 1.7, 1.5, o.h + Math.PI, 1.5);
  }
  return [RS, RG];
}
const toSegment = (x, z, [ax, az], [bx, bz]) => { const dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz))); return Math.hypot(x - ax - dx * t, z - az - dz * t); };
const Q = {};
/** signs: [uv, -1..1 across, width]. reach = how far out it must stand on one side, below zero on the left. back = read by whoever comes the other way */
export function gantry(S, G, s, signs, reach = 0, back = false) {
  const o = sample(main, s, {}), b = S.at(o.x, o.z), at = (x, yy, f = 0) => [o.x + Math.cos(o.h) * x + Math.sin(o.h) * f, o.y + yy, o.z + Math.sin(o.h) * x - Math.cos(o.h) * f];
  const L = Math.min(-o.wl, reach) - 1, R = Math.max(o.wr, reach) + 1, st = [0.07, 0.072, 0.08];
  if (!signs.length) return;
  beam(b, ...at(L, 0), ...at(L, 7.4), 0.36, st); beam(b, ...at(R, 0), ...at(R, 7.4), 0.36, st);
  for (const [y, f] of [[7.3, 0], [6.5, 0], [7.3, 0.6]]) beam(b, ...at(L, y, f), ...at(R, y, f), 0.16, st);
  const c = (L + R) / 2, w = (R - L) / 2;
  for (const [uv, x, ww] of signs) panel(G.at(o.x, o.z), uv, ...at(c + x * w, 6.7, back ? 0.95 : -0.35), ww, ww * 0.34, o.h + (back ? Math.PI : 0), 0.95);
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
/** what the ground must not cover: the water (but not its islands), and the road where it dips below street level. One pixel a metre */
export function groundMask() {
  const [X0, Z0, W, H] = GROUND.box, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d');
  const fill = (poly) => { g.beginPath(); poly.forEach(([x, z], i) => (i ? g.lineTo : g.moveTo).call(g, x - X0, z - Z0)); g.fill(); };
  g.fillStyle = '#000'; g.fillRect(0, 0, W, H); g.fillStyle = '#fff'; g.strokeStyle = '#fff'; fill(waterPoly);
  g.fillStyle = '#0f0'; ISLANDS.forEach(fill); (GROUND.plain || []).forEach(fill);
  for (const p of paths) for (let i = 0; i < p.n; i++) if (p.Y[i] < GROUND.cut && p.Y[i + 1] < GROUND.cut && !(p.TUN && p.Y[i] < GROUND.y - 7.4)) { g.lineWidth = (p.WL[i] + 1.4) * 2; g.lineCap = 'butt'; g.beginPath(); g.moveTo(p.X[i] - X0, p.Z[i] - Z0); g.lineTo(p.X[i + 1] - X0 + 0.5, p.Z[i + 1] - Z0); g.stroke(); }
  const t = new THREE.CanvasTexture(c); t.flipY = false; t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; t.colorSpace = THREE.NoColorSpace;
  return t;
}
/** the light that belongs to a map as a whole: call it when the map comes into view, not while it is being built */
export function trackLight() { const race = SCENE?.circuit; roadUniforms.uFlood.value = race ? 1 : 0; U.uCity.value = SCENE?.pass ? 0 : race ? 0.22 : 1; U.uDeep.value = race ? 0.45 : mapId === 'tokyo' ? 1 : 0.6; U.uHigh.value = SCENE?.pass ? 1 : 0; }
/** in steps, so that it can be spread over frames */
export function* buildTrack(S, G, atlas, add) {
  tint(); yield* buildRoads(add);
  const race = SCENE?.circuit || SCENE?.pass || SCENE?.field, list = race ? paths.filter((p) => p.tube) : paths; // a circuit brings its own verges, walls, masts and boards (render/suzuka), and so does the mountain (render/pass); only its link roads are built here
  yield* buildWalls(S, list); yield* buildLamps(S, add, list); yield;
  if (!race) { const [RS, RG] = yield* buildFurniture(S, G, atlas, add), out = new THREE.Group(), put = (m) => { m.matrixAutoUpdate = false; out.add(m); }; yield* RS.steps(structMaterial({ side: THREE.DoubleSide }), put); yield* RG.steps(signMaterial(atlas.tex), put); out.userData.race = true; out.visible = false; if (out.children.length) add(out); }
}
export { wrap, shade, WALL };
