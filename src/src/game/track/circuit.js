// The road under everything: import track data from here. Three maps, one at a time. The names below are live bindings:
// useMap(id) swaps them all, and whoever reads them at call time gets the new road. Never copy one into a module-level
// constant; derive it per map instead (keyed by mapId), or take the map object itself from getMap(id).
//
// The maths is in build.js, each lap in its own file: tokyo.js (the default), kitebay.js and suzuka.js.
import { mapSteps, inPoly, reverseMap, loopMap, sample as along } from './build.js';
import tokyo from './tokyo.js';
import kite from './kitebay.js';
import suzuka from './suzuka.js';
import pass from './pass.js';
import field from './field.js';

const DEFS = { tokyo, kite, suzuka, pass, field };
/* global __ROADS__ */ // { tokyo: { lens, line } ... } from tools/roads.mjs: the build has done the searching. Without it (the tests) every map searches for itself, and finds the same
const KNOWN = typeof __ROADS__ === 'string' ? JSON.parse(__ROADS__) : {};
const known = (id) => { const k = KNOWN[id]; if (!k) return null; const b = atob(k.line), u = new Uint8Array(b.length); for (let i = 0; i < u.length; i++) u[i] = b.charCodeAt(i); return { lens: k.lens, line: new Float64Array(u.buffer) }; };
export const DEFAULT_MAP = 'tokyo';
export const MAPS = {
  tokyo: { name: 'Tokyo Night Loop', jp: '東京夜環', blurb: 'Shibuya, Shinjuku, two ways round the Tower, Ginza, Akihabara, Daikoku and home under the harbour.' },
  suzuka: { rivals: 0.95, name: 'Suzuka', jp: '鈴鹿', blurb: 'The real circuit under floodlights: the S curves, the hairpin, 130R, and a bridge over your own lap.' },
  kite: { name: 'Kite Bay Loop', jp: '凧湾環状', blurb: 'The old lap. Skyway, lantern market, river tunnel, docks and the Coil.' },
  // rivals: the others back off a little here. Hairpins on eight metres of road cost keys and slow cars more than they cost drivers who never miss a line,
  //         and a circuit where one missed braking point is four seconds in the sand forgives you less than a street does
  // tight: how much more of its lap a bike loses here than on the other maps
  pass: { rivals: 0.97, tight: 1.8, name: 'Foxfire Pass', jp: '狐火峠', blurb: 'A mountain road, two cars wide. Six stacked hairpins, a blind summit, a wood with no lamps, and the city far below.' },
};
/** a place no menu, sheet or season knows of: only a race that names it gets there. Its roads are worked out when it is asked for, never in idle time */
export const HIDDEN = { field: { name: 'VEKTOR FIELD', jp: '' } };
export const mapOf = (id) => (DEFS[id] ? id : DEFAULT_MAP);

const built = {}, turned = {}, loops = {}, drafts = {};
export let linksOpen = false;
export let route = null; // the race route the roads are set for (routes.js): only the shortcuts it names are open, everything else is shut. null = a full lap, or free drive
let shutFor = null; // free drive: the head to head whose stretch of road has every way off it shut (closeRoads)
export let allPaths, allWays; // paths and ways, with the link roads even when they are shut
/** a map's whole data, built the first time somebody asks. Does not change which one is in use */
export function getMap(id) { id = mapOf(id); while (!built[id]) step(id); return built[id]; }
/** the next few milliseconds of working out a map's roads */
function step(id) { const r = (drafts[id] ||= mapSteps(DEFS[id], known(id))).next(); if (!r.done) return; built[id] = r.value; delete drafts[id]; shape(built[id]); }
/** the roads of the other maps, worked out before anybody drives there: ms milliseconds of it. first = the one that is wanted soonest. True when all of them, or that one with only, are there */
export function sketch(ms, first = null, only = false) {
  const t0 = performance.now(), left = first && !built[first] ? first : only ? null : Object.keys(MAPS).find((k) => !built[k]); if (!left) return true;
  while (!built[left]) { if (performance.now() - t0 >= ms) return false; step(left); } return sketch(ms - (performance.now() - t0), first, only);
}

export let mapId, map;
export let main, paths, branches, corners, LAP_LENGTH, TURN_TOTAL, LINE, LINE_K, LINE_N, LINE_STEP;
export let DISTRICTS, TUNNELS, BURIED, SECTORS, FILE_SPOTS, BLOCKS, POLICE_POSTS, ATTRACT, HOME;
export let waterPoly, ISLANDS, LOOKOUT, GROUND, GANTRIES, KEEP, SCENE;
export let links, EXITS, TURNS; // the slip roads to the other maps, and the places to turn round
export let isOpen = [];        // isOpen[i] = may you turn into ways[i] now
export let ways, flipped;       // ways[pi - 1] is what paths[pi] belongs to: a shortcut or a link road. flipped = the map is being driven backwards
export let HOUSES; // safe houses: { id, kind, name, jp, s, side }
export let SNAPS, GAP, LESSON = null; // LESSON: the first of the right angles, which stands alone (snap.js). VEKTOR FIELD: the right angles, [{ s, side, from, to, h }], and the piece of the bridge that is not there, { from, to } or null
export let ZONES, CAMERAS, STOPS; // free drive: drift spots, speed cameras, places to stop
/** flip: the same map with every distance counted from the other end, for a car that goes against the lap (reverseMap in build.js) */
export function useMap(id, flip = false, way = null) {
  let m = getMap(id); route = way && way.map === m.id ? way : null;
  if (route?.loop) m = loops[route.id] ||= loopMap(m, route); else if (flip) m = turned[m.id] ||= reverseMap(m);
  if (m === map) { shape(m); joined(); return m; }
  map = m; mapId = m.id; flipped = !!m.flip; shape(m);
  ({ main, branches, corners, LAP_LENGTH, TURN_TOTAL, LINE, LINE_K, LINE_N, LINE_STEP } = m);
  ({ DISTRICTS, TUNNELS, BURIED, SECTORS, FILE_SPOTS, BLOCKS, POLICE_POSTS, ATTRACT, HOME, waterPoly, ISLANDS, LOOKOUT, GROUND, GANTRIES, KEEP = [], SCENE = null, links = [], EXITS = [], TURNS = [], ZONES = [], CAMERAS = [], STOPS = [], HOUSES = [], SNAPS = [], GAP = null, LESSON = null } = m); if (flipped) { SNAPS = []; GAP = null; } // nobody rides that lap backwards
  joined();
  return m;
}
useMap(DEFAULT_MAP);
/** the slip roads to the other maps are shut off by a barrier in every mode but free drive. Both ways round and every map at once */
export function openLinks(on) {
  linksOpen = !!on; shutFor = null; if (on) route = null; for (const M of [...Object.values(built), ...Object.values(turned)]) shape(M);
  joined();
}
/** free drive, for as long as a head to head lasts: every turning along its route is shut, all the others stay open. null = everything open again */
export function closeRoads(r) { if (shutFor === r) return; shutFor = r; for (const M of [built[mapId], turned[mapId]]) if (M) shape(M); joined(); }
/** the head to head whose turnings are shut now, or null */
export const shutNow = () => (shutFor?.map === mapId ? shutFor : null);
/** the stretch of lap that shuts for a route, the usual way round: { a, b, L: its edges on the left, R: and on the right }. It begins and ends where no turning is half open */
export function shutStretch(id, r) {
  const M = getMap(id), m = M.main, all = (M.duels ||= {}); if (all[r.id]) return all[r.id]; const [A, B] = M.widths([]), L = Float64Array.from(m.openL), R = Float64Array.from(m.openR), n = m.n, at = (i) => ((i % n) + n) % n;
  const same = (i) => Math.abs(m.openL[at(i)] - A[at(i)]) + Math.abs(m.openR[at(i)] - B[at(i)]) < 0.02; let i0 = Math.round(((r.back ? r.to : r.from) - (r.back ? 60 : 20)) / m.ds), i1 = Math.round(((r.back ? r.from : r.to) + (r.back ? 20 : 60)) / m.ds); if (i1 < i0) i1 += n;
  while (!same(i0) && i0 < i1) i0 += r.back ? -1 : 1; while (!same(i1) && i1 > i0) i1 += r.back ? -1 : 1;
  for (let i = i0; i <= i1; i++) { const k = at(i); L[k] = A[k]; R[k] = B[k]; if (k === 0) { L[n] = A[0]; R[n] = B[0]; } }
  return (all[r.id] = { a: i0 * m.ds, b: i1 * m.ds, L, R, back: null });
}
/** may you turn into ways[i] now? In free drive everything is open. In a race: the shortcuts its route names, or on a full lap all of them. A road that only goes round again is for its own race */
function joined() { allPaths = map.paths; allWays = map.ways; const n = map.branches.length; paths = linksOpen ? allPaths : allPaths.slice(0, n + 1); ways = linksOpen ? allWays : allWays.slice(0, n); isOpen = ways.map((b) => (linksOpen ? !shutHere(b.s0) : route ? !!route.ways?.includes(b.id) : !b.back)); }
function shutHere(s) { if (shutFor?.map !== mapId || !(s === s)) return false; const Z = shutStretch(mapId, shutFor), q = flipped ? LAP_LENGTH - s : s; return [q - LAP_LENGTH, q, q + LAP_LENGTH].some((k) => k > Z.a && k < Z.b); }
/** the lap's edges as they are now: wide where a road that is open leaves it or joins it. A route's are worked out once, both ways round */
function shape(M) {
  const m = M.main; if (M.round) return; let W = null;
  if (route && route.map === M.id && !linksOpen) { const all = (built[M.id].routes ||= {}); W = (all[route.id] ||= built[M.id].widths(route.ways || [])); if (M.flip) W = all[`${route.id}-back`] ||= [Float64Array.from(W[1]).reverse(), Float64Array.from(W[0]).reverse()]; }
  if (linksOpen && shutFor?.map === M.id) { const Z = shutStretch(M.id, shutFor); W = M.flip ? Z.back ||= [Float64Array.from(Z.R).reverse(), Float64Array.from(Z.L).reverse()] : [Z.L, Z.R]; }
  const k = linksOpen ? 'open' : 'shut'; m.WL = W ? W[0] : m[`${k}L`] || m.WL; m.WR = W ? W[1] : m[`${k}R`] || m.WR;
}
/** where you are on the ordinary lap, counted the usual way round, whichever road this race runs on: for whatever was built along that lap */
export function lapOf(d) { const F = main.FROM; if (F) { const f = wrap(d) / main.ds; return F[Math.min(main.n, Math.round(f))]; } const s = wrap(d); return flipped ? LAP_LENGTH - s : s; }

// ---------------------------------------------------------------- queries on the map in use (no allocation)
export { WALL, lookup, curvature, rise, sample, place } from './build.js';
export const wrap = (s) => { const L = LAP_LENGTH; s %= L; return s < 0 ? s + L : s; };
/** signed distance a -> b along the lap, in (-L/2, L/2] */
export const gap = (a, b) => { let d = (b - a) % LAP_LENGTH; if (d > LAP_LENGTH / 2) d -= LAP_LENGTH; else if (d <= -LAP_LENGTH / 2) d += LAP_LENGTH; return d; };
export const districtAt = (path, s) => { if (path.closed) s = wrap(s); return path.D[Math.max(0, Math.min(path.n, Math.round(s / path.ds)))]; };
/** distance along the main lap for a point on any path (a shortcut maps onto the stretch it replaces) */
export function mainS(pi, s) {
  if (!pi) return s;
  const b = allWays[pi - 1];
  if (!(b.s1 === b.s1)) return b.s0 + s; if (!(b.s0 === b.s0)) return b.s1 - b.path.L + s; // a link road leads away: it counts on from where it left
  return b.s0 + (Math.max(0, Math.min(b.path.L, s)) / b.path.L) * (b.s1 - b.s0);
}
export const inTunnel = (pi, s) => { if (pi) { const t = allPaths[pi].TUN; return !!t && s > t[0][0] && s < t[0][1]; } s = wrap(s); for (const t of TUNNELS) if (s > t[0] && s < t[1]) return true; return false; };
/** The roof you are under, or the one just ahead or just behind on this road, whichever way you are going: { inside, a, b = its mouths [x, z, and the way in] (null = too
 * far off to matter), line = a line down the middle of it, bend = how much that line curves, reach = metres either side of that line that are dry, top = up to what height }. null = open sky */
export function roofAt(pi, s, far = 110) {
  const path = pi ? allPaths[pi] : main, all = pi ? path.TUN : TUNNELS; if (!all || !all.length) return null;
  let t = null, off = far; for (const q of all) { let d; if (pi) d = Math.max(q[0] - s, s - q[1], 0); else d = wrap(s) > q[0] && wrap(s) < q[1] ? 0 : Math.min(wrap(q[0] - s), wrap(s - q[1])); if (d < off) { off = d; t = q; } } if (!t) return null;
  const here = along(path, s, {}), inside = off === 0, mouth = (m, way) => {
    const d = pi ? m - s : gap(wrap(s), m); if (Math.abs(d) > far || (pi && (m < 1 || m > path.L - 1))) return null; // at the end of a link road the tunnel simply goes on, on the next map
    const o = along(path, m, {}); return Math.cos(o.h - here.h) < 0.35 ? null : [o.x, o.z, Math.sin(o.h) * way, -Math.cos(o.h) * way, o.y, o.h, Math.max(o.wl, o.wr)]; };
  const a = mouth(t[0], 1), b = mouth(t[1], -1), near = inside ? null : a && b ? ((pi ? Math.abs(s - t[0]) : Math.abs(gap(wrap(s), t[0]))) < (pi ? Math.abs(s - t[1]) : Math.abs(gap(wrap(s), t[1]))) ? a : b) : a || b; if (!inside && !near) return null;
  const open = !pi && !!SCENE?.gallery && Math.abs((flipped ? LAP_LENGTH - t[1] : t[0]) - SCENE.gallery[0]) < 1.5, [x, z, y, h, w] = near ? [near[0], near[1], near[4], near[5], near[6]] : [here.x, here.z, here.y, here.h, Math.max(here.wl, here.wr)];
  let bend = 0; if (open) { let n = 0; for (const q of [-60, 60]) { const p = wrap((near ? (near === a ? t[0] : t[1]) : s) + q); if (p < t[0] || p > t[1]) continue; const o = along(path, p, {}), dx = o.x - x, dz = o.z - z; bend += (2 * (dx * Math.cos(h) + dz * Math.sin(h))) / (dx * dx + dz * dz); n++; } if (n) bend /= n; } // fitted to where the road really goes: bends ease in
  return { inside, a: a && a.slice(0, 4), b: b && b.slice(0, 4), line: [x, z, Math.sin(h), -Math.cos(h)], bend, reach: open ? w + 2 : inside ? 1e4 : w + 9, top: y + (open || !inside ? 16 : 1e4) };
}
export const inWater = (x, z) => inPoly(waterPoly, x, z) && !ISLANDS.some((p) => inPoly(p, x, z));

export function lineAt(s, A = LINE) { const f = wrap(s) / LINE_STEP, i = (f | 0) % LINE_N, t = f - (f | 0); return A[i] + (A[(i + 1) % LINE_N] - A[i]) * t; }
/** the fastest speed at every point of the line for a car that corners at `lat`, brakes at `brake`, tops out at `top` */
/** aero = what the air adds to the grip, per (m/s)². brake and pull are what the car can do at a speed, m/s² */
export function speedProfile(car) { const w = profileSteps(car); for (;;) { const r = w.next(); if (r.done) return r.value; } }
/** the same in slices: once round the lap, eight thousand roots, is more than a picture can wait for */
export function* profileSteps({ lat, aero = 0, brake, pull, top }) {
  const N = LINE_N, V = new Float64Array(N);
  for (let i = 0; i < N; i++) { const k = Math.max(1e-5, Math.abs(LINE_K[i])) - aero; V[i] = k > 1e-6 ? Math.min(top, Math.sqrt(lat / k)) : top; }
  yield; // a tyre that is busy turning has less left to stop or to push with
  const left = (v, i) => { const g = lat + aero * v * v; return Math.sqrt(Math.max(0.06, 1 - Math.min(1, (v * v * Math.abs(LINE_K[i])) / g) ** 2)); };
  for (let pass = 0; pass < 2; pass++) for (let i = N - 1; i >= 0; i--) { if (!(i % 1500)) yield; const n = V[(i + 1) % N]; V[i] = Math.min(V[i], Math.sqrt(n * n + 2 * brake(n) * left(n, (i + 1) % N) * LINE_STEP)); }
  for (let pass = 0; pass < 2; pass++) for (let i = 0; i < N; i++) { if (!(i % 1500)) yield; const j = (i + N - 1) % N, n = V[j]; V[i] = Math.min(V[i], Math.sqrt(n * n + 2 * Math.max(0.15, pull(n)) * LINE_STEP)); }
  return V;
}
export function lapTime(V) { let t = 0; for (let i = 0; i < LINE_N; i++) t += LINE_STEP / V[i]; return t; }
