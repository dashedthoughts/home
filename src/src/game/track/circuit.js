// The road under everything: import track data from here. Three maps, one at a time. The names below are live bindings:
// useMap(id) swaps them all, and whoever reads them at call time gets the new road. Never copy one into a module-level
// constant; derive it per map instead (keyed by mapId), or take the map object itself from getMap(id).
//
// The maths is in build.js, each lap in its own file: tokyo.js (the default), kitebay.js and suzuka.js.
import { buildMap, inPoly, reverseMap, loopMap } from './build.js';
import tokyo from './tokyo.js';
import kite from './kitebay.js';
import suzuka from './suzuka.js';
import pass from './pass.js';

const DEFS = { tokyo, kite, suzuka, pass };
export const DEFAULT_MAP = 'tokyo';
export const MAPS = {
  tokyo: { name: 'Tokyo Night Loop', jp: '東京夜環', blurb: 'Shibuya, Shinjuku, two ways round the Tower, Ginza, Akihabara, Daikoku and home under the harbour.' },
  suzuka: { name: 'Suzuka', jp: '鈴鹿', blurb: 'The real circuit under floodlights: the S curves, the hairpin, 130R, and a bridge over your own lap.' },
  kite: { name: 'Kite Bay Loop', jp: '凧湾環状', blurb: 'The old lap. Skyway, lantern market, river tunnel, docks and the Coil.' },
  // rivals: the others back off a little here. Hairpins on eight metres of road cost keys and slow cars more than they cost drivers who never miss a line
  // tight: how much more of its lap a bike loses here than on the other maps
  pass: { rivals: 0.97, tight: 1.8, name: 'Foxfire Pass', jp: '狐火峠', blurb: 'A mountain road, two cars wide. Six stacked hairpins, a blind summit, a wood with no lamps, and the city far below.' },
};
export const mapOf = (id) => (DEFS[id] ? id : DEFAULT_MAP);

const built = {}, turned = {}, loops = {};
export let linksOpen = false;
export let route = null; // the race route the roads are set for (routes.js): only the shortcuts it names are open, everything else is shut. null = a full lap, or free drive
export let allPaths, allWays; // paths and ways, with the link roads even when they are shut
/** a map's whole data, built the first time somebody asks. Does not change which one is in use */
export function getMap(id) { id = mapOf(id); if (!built[id]) { built[id] = buildMap(DEFS[id]); shape(built[id]); } return built[id]; }

export let mapId, map;
export let main, paths, branches, corners, LAP_LENGTH, TURN_TOTAL, LINE, LINE_K, LINE_N, LINE_STEP;
export let DISTRICTS, TUNNELS, BURIED, SECTORS, FILE_SPOTS, BLOCKS, POLICE_POSTS, ATTRACT, HOME;
export let waterPoly, ISLANDS, LOOKOUT, GROUND, GANTRIES, KEEP, SCENE;
export let links, EXITS, TURNS; // the slip roads to the other maps, and the places to turn round
export let isOpen = [];        // isOpen[i] = may you turn into ways[i] now
export let ways, flipped;       // ways[pi - 1] is what paths[pi] belongs to: a shortcut or a link road. flipped = the map is being driven backwards
export let ZONES, CAMERAS, STOPS; // free drive: drift spots, speed cameras, places to stop
/** flip: the same map with every distance counted from the other end, for a car that goes against the lap (reverseMap in build.js) */
export function useMap(id, flip = false, way = null) {
  let m = getMap(id); route = way && way.map === m.id ? way : null;
  if (route?.loop) m = loops[route.id] ||= loopMap(m, route); else if (flip) m = turned[m.id] ||= reverseMap(m);
  if (m === map) { shape(m); joined(); return m; }
  map = m; mapId = m.id; flipped = !!m.flip; shape(m);
  ({ main, branches, corners, LAP_LENGTH, TURN_TOTAL, LINE, LINE_K, LINE_N, LINE_STEP } = m);
  ({ DISTRICTS, TUNNELS, BURIED, SECTORS, FILE_SPOTS, BLOCKS, POLICE_POSTS, ATTRACT, HOME, waterPoly, ISLANDS, LOOKOUT, GROUND, GANTRIES, KEEP = [], SCENE = null, links = [], EXITS = [], TURNS = [], ZONES = [], CAMERAS = [], STOPS = [] } = m);
  joined();
  return m;
}
useMap(DEFAULT_MAP);
/** the slip roads to the other maps are shut off by a barrier in every mode but free drive. Both ways round and every map at once */
export function openLinks(on) {
  linksOpen = !!on; if (on) route = null; for (const M of [...Object.values(built), ...Object.values(turned)]) shape(M);
  joined();
}
/** may you turn into ways[i] now? In free drive everything is open. In a race: the shortcuts its route names, or on a full lap all of them. A road that only goes round again is for its own race */
function joined() { allPaths = map.paths; allWays = map.ways; const n = map.branches.length; paths = linksOpen ? allPaths : allPaths.slice(0, n + 1); ways = linksOpen ? allWays : allWays.slice(0, n); isOpen = ways.map((b) => linksOpen || (route ? !!route.ways?.includes(b.id) : !b.back)); }
/** the lap's edges as they are now: wide where a road that is open leaves it or joins it. A route's are worked out once, both ways round */
function shape(M) {
  const m = M.main; if (M.round) return; let W = null;
  if (route && route.map === M.id && !linksOpen) { const all = (built[M.id].routes ||= {}); W = (all[route.id] ||= built[M.id].widths(route.ways || [])); if (M.flip) W = all[`${route.id}-back`] ||= [Float64Array.from(W[1]).reverse(), Float64Array.from(W[0]).reverse()]; }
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
export const inWater = (x, z) => inPoly(waterPoly, x, z) && !ISLANDS.some((p) => inPoly(p, x, z));

export function lineAt(s, A = LINE) { const f = wrap(s) / LINE_STEP, i = (f | 0) % LINE_N, t = f - (f | 0); return A[i] + (A[(i + 1) % LINE_N] - A[i]) * t; }
/** the fastest speed at every point of the line for a car that corners at `lat`, brakes at `brake`, tops out at `top` */
export function speedProfile({ lat, brake, accel, top }) {
  const N = LINE_N, V = new Float64Array(N);
  for (let i = 0; i < N; i++) V[i] = Math.min(top, Math.sqrt(lat / Math.max(1e-5, Math.abs(LINE_K[i]))));
  for (let pass = 0; pass < 2; pass++) for (let i = N - 1; i >= 0; i--) { const n = V[(i + 1) % N]; V[i] = Math.min(V[i], Math.sqrt(n * n + 2 * brake * LINE_STEP)); }
  for (let pass = 0; pass < 2; pass++) for (let i = 0; i < N; i++) { const n = V[(i + N - 1) % N], a = accel * Math.max(0.04, 1 - (n / top) ** 2); V[i] = Math.min(V[i], Math.sqrt(n * n + 2 * a * LINE_STEP)); }
  return V;
}
export function lapTime(V) { let t = 0; for (let i = 0; i < LINE_N; i++) t += LINE_STEP / V[i]; return t; }
