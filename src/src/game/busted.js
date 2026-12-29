// Caught: what the cut scene shows, when, and from where. Pure numbers, so the checks can run it without a screen (test/busted.test.mjs).
//   0 .. 1.6   boxed in: your car from the front, the cars that caught you round it, their lamps on the wet road
//   1.6 .. 3.05 your brake lamps go out, and the headlamps with them
//   3.05 .. 4.6 somebody walks into the light with a torch
//   4.6 ..     from above; the stamp lands, the numbers follow, and the picture stays until you go on
// Everything in it stands where the chase left it. The lens is looked for: on the asphalt, clear of every car, with a free line to what it shows.
import { paths, sample } from './track/circuit.js';

export const CUTS = [0, 1.6, 3.05, 4.6], LAMPS = 2.15, STAMP = 5.1, END = 5.8, SKIP = 0.5;
export const CUES = [[0, 'bust-in'], [CUTS[1], 'hush'], [LAMPS, 'bust-off'], [CUTS[2], 'bust-walk'], [CUTS[2] + 0.1, 'line'], [STAMP, 'bust-stamp']];
/** how fast the lamps on their roofs go round here, against the 6.6 radians a second of a chase: a red and a blue flash each time round, never near three a second */
export const LAMP_PACE = 0.6;
/** half width, half length and height of what may stand there */
export const SIZE = { patrol: [0.94, 2.47, 1.7], swift: [0.97, 2.38, 1.56], heavy: [1.0, 2.64, 1.66], elite: [1.0, 2.34, 1.27], rider: [0.42, 1.12, 1.55] };
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), mix = (a, b, t) => a + (b - a) * t, ease = (t) => t * t * (3 - 2 * t), ROOM = 0.6, REACH = 26;

/** the road round a place, and what stands on it. boxes[0] = you */
export function stage(S, size = [1, 2.35, 1.2]) {
  const path = paths[S.pi], s = S.pi ? S.bs : S.d, o = {}, line = []; for (let a = -REACH; a <= REACH; a += 0.5) { sample(path, path.closed ? s + a : clamp(s + a, 0, path.L), o); line.push({ x: o.x, y: o.y, z: o.z, c: Math.cos(o.h), n: Math.sin(o.h), l: Math.min(o.wl, o.bl ?? o.wl), r: Math.min(o.wr, o.br ?? o.wr), cam: Math.sin(o.cam), g: o.g }); }
  const box = (ds, x, turn, [hw, hl, top], who) => { sample(path, path.closed ? s + ds : clamp(s + ds, 0, path.L), o); const h = o.h + turn; return { x: o.x + Math.cos(o.h) * x, z: o.z + Math.sin(o.h) * x, y: o.y - Math.sin(o.cam) * x, h, c: Math.cos(h), n: Math.sin(h), hw, hl, top, who, ds }; };
  const boxes = [box(0, S.x, S.B.phi + S.B.beta, size, null)];
  for (const u of S.cops) { if (u.out === 2 || u.pi !== S.pi) continue; const ds = S.pi ? u.bs - S.bs : u.d - S.d; if (Math.abs(ds) < REACH) boxes.push(box(ds, u.x, u.B.phi + u.B.beta, SIZE[u.role] || SIZE.patrol, u)); }
  if (!S.pi && S.closure) for (const b of S.closure.barriers || []) { const ds = b.d - S.d; if (!b.gone && Math.abs(ds) < REACH) boxes.push(box(ds, b.x, 0, [0.8, 0.3, 1.2], 'fence')); }
  for (const b of S.blocks || []) if (b.p === S.pi && !b.gone) { const ds = b.s - s; if (Math.abs(ds) < REACH) boxes.push(box(ds, b.x, 0, [1.4, 3.6, 3.4], 'lorry')); }
  for (const b of S.others || []) boxes.push(box(b.d - S.d, b.x, b.turn || 0, b.size, b.who)); // a man on his feet, a police bike (cast)
  sample(path, s, o); return { path, s, line, boxes, me: boxes[0], h: o.h, y: o.y, tunnel: !!S.tunnel };
}
/** Caught in a street fight: who is there. The bike as it lies (or stands, if you were only too slow), you on your own feet beside it, and the one who has you on his machine. All of them where the race left them, and only
 *  moved if one would stand in another. size = [half width, half length, height] of your bike upright. Hands back { S: what plan() reads, foot, man: { d, x, turn }, by, his: { d, x, turn }, size }. null: an arrest of the old kind */
export function cast(S, size) {
  const F = S.foot, D = F ? F.bd : S.d, X = F ? F.bx : S.x, by = (S.patrol || []).filter((R) => !R.brawl?.down && Math.abs(R.d - D) < 60).sort((a, b) => Math.abs(a.d - D) - Math.abs(b.d - D))[0] || null; if (!F && !by) return null;
  const o = sample(paths[S.pi], (S.pi ? S.bs : S.d) + D - S.d, {}), l = Math.min(o.wl, o.bl ?? o.wl) - 0.8, r = Math.min(o.wr, o.br ?? o.wr) - 0.8, inn = X > (r - l) / 2 ? -1 : 1, gap = (a, d, x) => Math.hypot(a.d - d, a.x - x), T = { pi: S.pi, bs: (S.bs || 0) + D - S.d, d: D, x: X, B: { phi: F ? F.bh || 0 : S.B.phi, beta: F ? 0 : S.B.beta }, cops: S.cops, closure: S.closure, blocks: S.blocks, tunnel: S.tunnel, others: [] };
  let man = null, his = null; if (F) { man = { d: F.d, x: clamp(F.x, -l, r), turn: 0 }; const g = gap(man, D, X); if (g < 1.3 || g > 3.4) man = { d: D + 0.1, x: X + inn * 1.45, turn: 0 }; }
  if (by) { his = { d: by.d, x: clamp(by.x, -l, r), turn: by.near ? by.near.a : 0 }; const me = man || { d: D, x: X }, close = gap(his, me.d, me.x) < 1.5 || gap(his, D, X) < 2; if (close || Math.abs(his.d - D) > 9) his = { d: Math.min(me.d, D) - 4.2, x: clamp(me.x + inn * 0.9, -l, r), turn: 0 }; if (man) man.turn = Math.atan2(his.x - man.x, his.d - man.d) * 0.85; T.others.push({ ...his, size: SIZE.rider, who: { role: 'rider', lights: true, bike: true, name: by.name } }); }
  if (man) T.others.push({ ...man, size: [0.32, 0.32, 1.8], who: 'man' }); return { S: T, foot: F || null, man, by, his, size: F ? [0.78, size[1], 0.85] : size };
}
const G = {};
/** the road under a point: { y, u (metres right of the middle), ok (between the kerbs) } */
export function under(st, x, z) {
  let d = 1e9, b = null; for (const q of st.line) { const e = (x - q.x) ** 2 + (z - q.z) ** 2; if (e < d) { d = e; b = q; } }
  const dx = x - b.x, dz = z - b.z, u = dx * b.c + dz * b.n, f = dx * b.n - dz * b.c; G.u = u; G.y = b.y - b.cam * u + b.g * f; G.ok = u > -b.l + 0.35 && u < b.r - 0.35 && Math.abs(f) < 1.5; return G;
}
/** metres from a point to the nearest car, sideways; those lower than the point do not count. skip = one that may be close */
export function clearOf(st, x, z, up, skip = null) {
  let m = 99; for (const b of st.boxes) { if (b === skip || up > b.top + ROOM) continue; const dx = x - b.x, dz = z - b.z, u = Math.max(0, Math.abs(dx * b.c + dz * b.n) - b.hw), f = Math.max(0, Math.abs(dx * b.n - dz * b.c) - b.hl); m = Math.min(m, Math.hypot(u, f)); } return m;
}
/** nothing on wheels stands between a and b ([x, height over the road, z]) */
export function sees(st, a, b, skip = null) { for (let i = 1; i < 16; i++) { const t = i / 16, x = mix(a[0], b[0], t), z = mix(a[2], b[2], t), h = mix(a[1], b[1], t); for (const q of st.boxes) { if (q === skip || h > q.top) continue; const dx = x - q.x, dz = z - q.z; if (Math.abs(dx * q.c + dz * q.n) < q.hw && Math.abs(dx * q.n - dz * q.c) < q.hl) return false; } } return true; }

/** may the lens go from p to q ([x, height, z]) with its eye on t, and does it stay clear? */
function fits(st, p, q, t, skip, free) {
  for (const k of [0, 0.5, 1]) { const x = mix(p[0], q[0], k), h = mix(p[1], q[1], k), z = mix(p[2], q[2], k), g = under(st, x, z); if (!g.ok || (st.tunnel && h > 4.2) || clearOf(st, x, z, h) < ROOM || !sees(st, [x, h, z], t, skip)) return false; }
  return !free || (free(world(st, p), world(st, t)) && free(world(st, q), world(st, t)));
}
/** heights are over the road; the picture wants them over the sea */
const world = (st, p) => [p[0], under(st, p[0], p[2]).y + p[1], p[2]];
const polar = (c, az, d, h) => [c[0] + Math.sin(az) * d, h, c[2] - Math.cos(az) * d];
/** the first of a list of places that will do, each { az, d, h, turn, push, up }: round c, looking at t. score(p) = how good a picture; the best of the first few wins */
function look(st, c, t, list, { skip = null, free, score = () => 0, fov = 46, enough = 1e9, less = null } = {}) { // less(p0, p1) = what is wrong with one that would do
  let best = null, top = -1e9; for (const q of list) {
    const p0 = polar(c, q.az, q.d, q.h), p1 = polar(c, q.az + (q.turn || 0), q.d - (q.push || 0), q.h + (q.up || 0)); let v = score(p0, q) - (q.cost || 0); if (v <= top || !fits(st, p0, p1, t, skip, free)) continue; if (less && (v -= less(p0, p1)) <= top) continue;
    best = { p0, p1, t0: t, t1: t, fov: q.fov || fov }; top = v; if (v >= enough) break;
  } return best;
}

/**
 * the four shots for a chase that ended here: { st, shots: [{ p0, p1, t0, t1, fov }] in the world, officer: { a, b (from, to), h } or null, mate: { x, z, h } or null: another one, standing by their car }.
 * free(p, q) = may be given by the renderer: is there really nothing between two places in the world?
 */
export function plan(S, size, free = null) {
  const st = stage(S, size), me = st.me, c = [me.x, 0.7, me.z], cars = st.boxes.filter((b) => b.who && b.who.role), lit = cars.filter((b) => b.who.lights && !b.who.out), shots = [];
  /** how much of them is in the frame behind you: the near ones count */
  const inFrame = (p, half = 0.5) => { const a = Math.atan2(c[0] - p[0], -(c[2] - p[2])), d = Math.hypot(c[0] - p[0], c[2] - p[2]); let n = 0; for (const b of lit) { const e = Math.atan2(b.x - p[0], -(b.z - p[2])), w = Math.abs(Math.atan2(Math.sin(e - a), Math.cos(e - a))); if (w < half && Math.hypot(b.x - p[0], b.z - p[2]) > d * 0.7) n += clamp(1.5 - Math.hypot(b.x - me.x, b.z - me.z) / 14, 0.1, 1); } return Math.min(2.5, n); };
  // 1. boxed in: low, off one corner of the nose, whichever side shows most of them; when they stopped ahead of you, over your shoulder. A picture without any of them is the last resort
  { const list = []; for (const h of [0.75, 1.5, 2.6, 3.8]) for (const d of [6.2, 5, 7.6, 3.9]) for (const a of [0.55, -0.55, 0.85, -0.85, 0.25, -0.25, 1.2, -1.2, 1.55, -1.55, 1.9, -1.9, 2.2, -2.2, 2.5, -2.5, 2.8, -2.8, 3.1]) list.push({ az: me.h + a, d, h, turn: a > 0 ? -0.13 : 0.13, push: 0.45, cost: (h - 0.75) * 0.5 + Math.abs(d - 6.2) * 0.12 + Math.max(0, Math.abs(a) - 0.9) * 0.28 }); shots.push(look(st, c, c, list, { skip: me, free, score: (p) => { const n = inFrame(p, 0.44); return n > 0 ? n + 1.6 : 0; }, fov: 44 })); }
  // 2. the lamps go out: close on the tail
  { const tail = [me.x - me.n * me.hl * 0.86, 0.72, me.z + me.c * me.hl * 0.86], list = []; for (const h of [0.62, 1.05, 1.7, 2.5, 3.4]) for (const d of [3.3, 2.7, 4.2, 5.2]) for (const a of [0.62, -0.62, 0.35, -0.35, 0.95, -0.95, 1.25, -1.25, 0]) list.push({ az: me.h + Math.PI + a, d, h, push: 0.3, turn: a > 0 ? -0.05 : 0.05, cost: (h - 0.62) * 0.4 + Math.abs(d - 3.3) * 0.1 + Math.abs(Math.abs(a) - 0.62) * 0.3 }); shots.push(look(st, tail, tail, list, { skip: me, free, fov: 40, enough: 0 })); }
  // 3. somebody with a torch: along your flank, towards the lens, best of all with their lamps behind
  let officer = null; {
    /** how much of your own car is at the edge of the picture, 0..1 */
    const flank = (p, q) => { const a = Math.atan2(q[0] - p[0], -(q[2] - p[2])); let n = 0; for (const [i, j] of [[-1, -1], [-1, 1], [1, -1], [1, 1], [0, 0]]) { const x = me.x + me.c * me.hw * i + me.n * me.hl * j - p[0], z = me.z + me.n * me.hw * i - me.c * me.hl * j - p[2], e = Math.atan2(x, -z) - a; if (Math.abs(Math.atan2(Math.sin(e), Math.cos(e))) < 0.52 && Math.hypot(x, z) > 1.6) n++; } return n / 5; };
    let top = -1e9; const f = [me.n, -me.c], r = [me.c, me.n], at = (along, side) => [me.x + f[0] * along + r[0] * side, me.z + f[1] * along + r[1] * side], tries = [];
    for (const side of [-1, 1]) for (const dir of [-1, 1]) for (const l of [1.0, 1.5, 2.2]) for (const far of [5.6, 4.2]) tries.push({ a: at(dir * far, side * (me.hw + l)), b: at(dir * (far - 1.95), side * (me.hw + l - 0.12)), cost: (l - 1) * 0.3 + (5.6 - far) * 0.15 + (side > 0 ? 0 : 0.05) });
    for (let i = 0; i < 16; i++) { const a = me.h + (i / 16) * 6.2832; for (const d of [5.4, 7]) tries.push({ a: [me.x + Math.sin(a) * d, me.z - Math.cos(a) * d], b: [me.x + Math.sin(a) * (d - 1.9), me.z - Math.cos(a) * (d - 1.9)], cost: 1.2 }); }
    for (const q of tries) {
      if (-q.cost + 2.2 <= top) continue; const dx = q.b[0] - q.a[0], dz = q.b[1] - q.a[1], n = Math.hypot(dx, dz), u = [dx / n, dz / n]; let ok = true; for (const k of [0, 0.5, 1]) { const x = mix(q.a[0], q.b[0], k), z = mix(q.a[1], q.b[1], k); if (!under(st, x, z).ok || clearOf(st, x, z, 0.5) < 0.38) { ok = false; break; } } if (!ok) continue;
      let back = 0; for (const b of lit) { const vx = b.x - q.a[0], vz = b.z - q.a[1], d = Math.hypot(vx, vz), w = (vx * -u[0] + vz * -u[1]) / (d || 1); if (d < 16 && w > 0.86) back = Math.max(back, 1.2 + (b.n * u[0] - b.c * u[1] > 0.6 ? 1 : 0)); } // one of theirs behind, better still with its nose this way
      const v = back - q.cost; if (v <= top) continue; const chest = [mix(q.a[0], q.b[0], 0.5), 1.15, mix(q.a[1], q.b[1], 0.5)], az = Math.atan2(u[0], -u[1]), list = []; for (const h of [0.6, 1.1, 1.8, 2.7]) for (const d of [5, 4.4, 5.8, 3.7]) for (const a of [0.1, -0.1, 0.32, -0.32, 0.6, -0.6]) list.push({ az: az + a, d, h, push: 0.12, cost: (h - 0.6) * 0.3 + Math.abs(a) });
      const shot = look(st, chest, chest, list, { free, fov: 40, enough: 0.25, score: (p) => flank(p, chest) * 0.45 }); if (!shot) continue; top = v; officer = { a: q.a, b: q.b, h: az, back }; shots[2] = shot; shot.t0 = [mix(q.a[0], q.b[0], 0.25), 0.98, mix(q.a[1], q.b[1], 0.25)]; shot.t1 = [q.b[0], 1.16, q.b[1]];
    }
  }
  // 4. from above, with the road running out of the picture
  { let x = me.x * 2, z = me.z * 2, n = 2; for (const b of cars) if (Math.abs(b.ds) < 18) { x += b.x; z += b.z; n++; } const m = [mix(me.x, x / n, 0.8), 0.4, mix(me.z, z / n, 0.8)], list = []; for (const [h, up] of st.tunnel ? [[3.3, 0.6], [2.6, 0.5], [2.6, 0]] : [[9, 3.4], [7, 2.6], [5.4, 1.4], [4, 0.8], [3.2, 0.3]]) for (const d of [7.5, 9.5, 6, 4.6, 12]) for (const a of [0.3, -0.3, 0.12, -0.12, Math.PI + 0.3, Math.PI - 0.3, 0.6, -0.6, Math.PI, 0]) list.push({ az: st.h + a, d, h, up, turn: 0.1, cost: (9 - h) * 0.3 + Math.abs(d - 7.5) * 0.06 + (Math.abs(a) > 2 ? 0.1 : 0) }); /** cars in the picture from up there */
    const seenBy = (p) => { const v = [m[0] - p[0], m[1] - p[1], m[2] - p[2]], L = Math.hypot(...v); let n = 0; for (const b of cars) { const w = [b.x - p[0], 0.7 - p[1], b.z - p[2]]; if ((v[0] * w[0] + v[1] * w[1] + v[2] * w[2]) / L / Math.hypot(...w) > 0.93) n++; } return n * 0.55; };
    /** the numbers stand in one half of it: no sign, no mast between the lens and the road there. Seven lines, at the end of the way, where it stays */
    const inWay = (p0, p) => { const dx = m[0] - p[0], dz = m[2] - p[2], L = Math.hypot(dx, dz) || 1, R = [-dz / L, dx / L], F = [dx / L, dz / L]; let n = 0; for (const [u, f] of [[2, 0], [4, 2.5], [4, -1.5], [6, 0.5], [-2.5, 0], [-4.5, 1.5], [6.5, 4]]) { const q = [m[0] + R[0] * u + F[0] * f, 0.5, m[2] + R[1] * u + F[1] * f]; if (!free(world(st, p), world(st, q))) n++; } return n * 0.5; };
    shots[3] = look(st, m, m, list, { skip: me, free, fov: 50, score: seenBy, less: free && inWay }); }
  // and one more of them, who stays by the door of the nearest car: on free road, out of the way of the one who walks and of every lens
  let mate = null; for (const b of [...lit].sort((p, q) => Math.hypot(p.x - me.x, p.z - me.z) - Math.hypot(q.x - me.x, q.z - me.z))) {
    if (mate || Math.hypot(b.x - me.x, b.z - me.z) > 15) break; if (b.who.bike) continue; /* he has no door */ for (const side of [1, -1]) for (const al of [0.2, -0.5, 0.9]) {
      if (mate) break; const w = side * (b.hw + 0.55), x = b.x + b.c * w + b.n * al, z = b.z + b.n * w - b.c * al; if (!under(st, x, z).ok || clearOf(st, x, z, 0.5) < 0.42 || (free && !free(world(st, [x, 1, z]), world(st, [x, 1.2, z + 0.05])))) continue;
      if (officer && [0, 0.5, 1].some((k) => Math.hypot(mix(officer.a[0], officer.b[0], k) - x, mix(officer.a[1], officer.b[1], k) - z) < 1.4)) continue;
      const near = (p, t) => { const dx = t[0] - p[0], dz = t[2] - p[2], k = clamp(((x - p[0]) * dx + (z - p[2]) * dz) / (dx * dx + dz * dz || 1), 0, 1); return Math.hypot(p[0] + dx * k - x, p[2] + dz * k - z); }; if (shots[2] && [shots[2].p0, shots[2].p1].some((p) => near(p, shots[2].t1) < 0.9 || Math.hypot(p[0] - x, p[2] - z) < 2.2)) continue;
      mate = { x, z, h: Math.atan2(me.x - x, -(me.z - z)) };
    } }
  // whatever could not be had is made out of one that could; and if there is none at all, straight over the roof
  const spare = shots[0] || shots[3] || shots[1] || shots[2] || { p0: [me.x, me.top + 2, me.z + 0.6], p1: [me.x, me.top + 2.2, me.z + 0.6], t0: c, t1: c, fov: 60, last: true };
  for (let i = 0; i < 4; i++) { const q = shots[i] || { ...spare, again: true }; shots[i] = { ...q, p0: world(st, q.p0), p1: world(st, q.p1), t0: world(st, q.t0), t1: world(st, q.t1), local: [q.p0, q.p1] }; }
  return { st, shots, officer, mate };
}
/** which shot at t seconds, and how far through it 0..1. The last one never quite stops. still = no moving lens */
export function shotAt(t, still = false, out = {}) { let i = 3; while (i && t < CUTS[i]) i--; out.i = i; out.u = still ? 0.6 : i < 3 ? clamp((t - CUTS[i]) / (CUTS[i + 1] - CUTS[i]), 0, 1) : 1 - Math.exp(-(t - CUTS[3]) / 2.6); return out; }
/** how black the picture is, 0..1: nothing on a cut; with flashes and movement turned off each picture goes down and comes up again */
export const blackAt = (t, still) => { if (!still) return 0; let k = 0; for (let i = 1; i < 4; i++) k = Math.max(k, 1 - Math.abs(t - CUTS[i]) / 0.45); return clamp(k, 0, 1); };
/** your lamps: brake 1..0, head 1..0 */
export const lampsAt = (t, out = {}) => { out.brake = clamp(1 - (t - LAMPS) / 0.09, 0, 1); out.head = clamp(1 - (t - LAMPS - 0.22) / 0.16, 0, 1); return out; };
/** how far along their way the officer is, 0..1, and how fast they walk there (m/s) */
export const walkAt = (t) => ease(clamp((t - CUTS[2] + 0.35) / 1.9, 0, 1)) * 0.35 + clamp((t - CUTS[2] + 0.35) / 1.9, 0, 1) * 0.65;

// ---- what is said about it
export const WORDS = {
  title: 'Busted', chase: 'Chase', heat: 'Heat', wrecked: 'Cars wrecked', lost: 'Bounty lost', race: 'The race is lost too.', bank: '{n} in the bank is still yours.',
  again: 'Go again', drive: 'Drive on', free: 'Free drive', garage: 'Garage', more: 'Results', skip: 'Any key to skip', tap: 'Tap to skip',
  officer: { low: ['Engine off. Keys on the roof.', 'Good evening. Out you get, slowly.', 'You know why I stopped you.'], high: ['Hands on the wheel. Nobody move.', 'Torch on the driver. Easy now.'], captain: ['So you are the one. Out of the car.'] },
  lines: {
    house: ['The door of {house} was {n} m up the road.', '{n} m more and {house} had you.'],
    captain: ['Arakawa came out for you herself. Take it as a compliment.'],
    wrecked: ['{n} of them need a tow. So do you.', 'You took {n} of them with you.'],
    rich: ['{n} bounty, and nowhere to hide it.', 'Next time, bank it one corner earlier.'],
    short: ['That was not much of a chase.', 'They had barely put the coffee down.'],
    plain: ['You stopped. They did not.', 'Never brake for a siren.', 'A gap is only a gap until somebody parks in it.'],
  },
};
/**
 * the numbers, the one line, and what the officer says. e = the event the police send when they have you: { lost, time, heat, takedowns, over, captain (she is there herself) };
 * den = the nearest safe house then, if there was one; bank = what you had put away before
 */
export function report(e, den = null, bank = 0, pick = Math.random()) {
  const L = WORDS.lines, O = WORDS.officer, nice = (n) => n.toLowerCase().replace(/(^| )\w/g, (c) => c.toUpperCase()), one = (a) => a[Math.min(a.length - 1, Math.floor(pick * a.length))], num = (n) => Math.round(n).toLocaleString('en-GB');
  const line = den && den.why !== 'used' && den.dist < 900 && den.dist > 30 ? one(L.house).replace('{house}', nice(den.name)).replace('{n}', String(Math.round(den.dist / 10) * 10)) : e.captain ? one(L.captain) : e.takedowns >= 2 ? one(L.wrecked).replace('{n}', String(e.takedowns)) : e.time < 25 ? one(L.short) : e.lost >= 4000 ? one(L.rich).replace('{n}', num(e.lost)) : one(L.plain);
  return { time: e.time, heat: Math.min(5, Math.max(1, Math.floor(e.heat))), wrecked: e.takedowns, lost: Math.round(e.lost), over: !!e.over, line, officer: one(e.captain ? O.captain : e.heat >= 3 ? O.high : O.low), note: e.over ? WORDS.race : bank > 0 ? WORDS.bank.replace('{n}', num(bank)) : '' };
}
