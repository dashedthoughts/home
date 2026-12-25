// The road maths every map shares. A lap is written as straights and arcs (real radii, so every corner has a real speed),
// integrated into a centre line, and closed by solving two straights. Pure data and maths: no rendering, no DOM.
//
// Axes: x = east, z = south, y = up (metres). Heading h: 0 = north (-z), clockwise positive.
// forward = (sin h, -cos h), right = (cos h, sin h). Curvature k > 0 bends right. Offset x > 0 is to the right.
//
//   buildMap(def, known) -> everything the game asks of a map. known = what tools/roads.mjs has worked out beforehand. See kitebay.js, tokyo.js and suzuka.js for what a def holds.

export const RAD = Math.PI / 180;
export const DS_TARGET = 2;
export const WALL = 0.55;      // the barrier stands this far outside the asphalt edge
const GORE = 1.2;              // width of the split between the two roads at a fork

// S(len) straight, C(radius, degrees) corner (+ = right).
//   to  a corner that tightens or opens: the radius it ends on (its bend changes evenly from one to the other)
//   y  height at the end of the piece (leave it out and the slope runs on to the next piece that has one)
//   w  half width, d district, bank how much of the camber to use: these three hold until a later piece changes them
//   free 'a' | 'b'  the two straights whose length closes the loop
export const S = (len, o = {}) => ({ len, ...o });
export const C = (R, deg, o = {}) => ({ R, deg, ease: o.ease ?? Math.min(34, Math.abs(R * deg * RAD) * 0.42), ...o });

/** all the steps of a job in one go */
const all = (steps) => { for (;;) { const r = steps.next(); if (r.done) return r.value; } };
/** points in squares of `size` metres, so that who is near asks a few and not all: near(x, z, f) = does f(i) hold for any point at most `size` away? */
export function squares(size) { const at = new Map(), key = (a, b) => a * 65536 + b, C = (v) => Math.floor(v / size) + 32768; return { put(x, z, i) { const k = key(C(x), C(z)), l = at.get(k); if (l) l.push(i); else at.set(k, [i]); }, near(x, z, f) { const a = C(x), b = C(z); for (let u = a - 1; u <= a + 1; u++) for (let v = b - 1; v <= b + 1; v++) { const l = at.get(key(u, v)); if (l) for (let n = 0; n < l.length; n++) if (f(l[n])) return true; } return false; } }; }
const smooth = (t) => { t = t < 0 ? 0 : t > 1 ? 1 : t; return t * t * (3 - 2 * t); };

// ---------------------------------------------------------------- integrate pieces into a centre line
function curvatureProfile(pieces) {
  // piecewise-linear curvature: [s, k] knots
  const knots = [];
  let s = 0;
  for (const p of pieces) {
    p.s0 = s;
    if (p.R) {
      const ang = Math.abs(p.deg) * RAD, k = Math.sign(p.deg) / p.R, q = Math.sign(p.deg) / (p.to || p.R), arc = Math.max(1, ang / Math.abs((k + q) / 2) - p.ease);
      knots.push([s, 0], [s + p.ease, k], [s + p.ease + arc, q], [s + 2 * p.ease + arc, 0]);
      s += 2 * p.ease + arc;
      p.sa = p.s0 + p.ease; p.sb = p.sa + arc;
    } else { knots.push([s, 0], [s + p.len, 0]); s += p.len; }
    p.s1 = s;
  }
  return { knots, L: s };
}

function integrate(pieces, h0, x0 = 0, z0 = 0) {
  const { knots, L } = curvatureProfile(pieces);
  const n = Math.round(L / DS_TARGET), ds = L / n, sub = 4, dd = ds / sub;
  const X = new Float64Array(n + 1), Z = new Float64Array(n + 1), H = new Float64Array(n + 1), K = new Float64Array(n + 1);
  let x = x0, z = z0, h = h0, ki = 0;
  const kAt = (s) => {
    while (ki < knots.length - 2 && knots[ki + 1][0] <= s) ki++;
    const a = knots[ki], b = knots[ki + 1], w = b[0] - a[0];
    return w < 1e-9 ? b[1] : a[1] + ((b[1] - a[1]) * Math.max(0, Math.min(1, (s - a[0]) / w)));
  };
  for (let i = 0; i <= n; i++) {
    X[i] = x; Z[i] = z; H[i] = h; K[i] = kAt(i * ds);
    if (i === n) break;
    for (let j = 0; j < sub; j++) {
      const k = kAt(i * ds + (j + 0.5) * dd), hm = h + (k * dd) / 2;
      x += Math.sin(hm) * dd; z -= Math.cos(hm) * dd; h += k * dd;
    }
  }
  return { X, Z, H, K, n, ds, L };
}

/** height between the pieces' end heights: eased inside each piece, or (linear) one even slope with rounded joins */
function heights(pieces, n, ds, closed, linear) {
  const Y = new Float64Array(n + 1), last = pieces[pieces.length - 1];
  const keyed = pieces.filter((p) => p.y != null), keys = keyed.map((p) => [p.s1, p.y]);
  const y0 = closed ? last.y : pieces[0].y0;
  let i = 0, pi = 0, a = [0, y0];
  for (let j = 0; j <= n; j++) {
    const s = j * ds;
    while (i < keys.length - 1 && s > keys[i][0]) { a = keys[i]; i++; }
    while (pi < pieces.length - 1 && s > pieces[pi].s1) pi++;
    const b = keys[i], w = b[0] - a[0], t = w ? Math.max(0, Math.min(1, (s - a[0]) / w)) : 1;
    Y[j] = a[1] + (b[1] - a[1]) * (linear ? t : smooth(t));
    const p = pieces[pi];
    if (p.crest) Y[j] += p.crest * Math.sin(Math.PI * Math.max(0, Math.min(1, (s - p.s0) / (p.s1 - p.s0)))) ** 2;
  }
  // soften the joins
  const T = new Float64Array(n + 1);
  for (let pass = 0; pass < 6; pass++) {
    for (let j = 0; j <= n; j++) {
      if (j >= 6 && j <= n - 7) { T[j] = (Y[j - 6] + Y[j - 3] + Y[j] + Y[j + 3] + Y[j + 6]) / 5; continue; } // away from the ends there is nothing to ask
      const g = (q) => { q += j; if (closed) return Y[((q % n) + n) % n]; return q >= 0 && q <= n ? Y[q] : !linear ? Y[q < 0 ? 0 : n] : q < 0 ? 2 * Y[0] - Y[-q] : 2 * Y[n] - Y[2 * n - q]; }; // past an open end the slope carries on
      T[j] = (g(-6) + g(-3) + g(0) + g(3) + g(6)) / 5;
    }
    if (!closed) { T[0] = Y[0]; T[n] = Y[n]; }
    Y.set(T);
  }
  return Y;
}

function buildPath(id, pieces, h0, x0, z0, closed, linear) {
  const r = integrate(pieces, h0, x0, z0), n = r.n;
  const Y = heights(pieces, n, r.ds, closed, linear);
  const WL = new Float64Array(n + 1), WR = new Float64Array(n + 1), D = new Array(n + 1), CAM = new Float64Array(n + 1), G = new Float64Array(n + 1);
  let pi = 0, w = pieces[0].w, d = pieces[0].d, bank = 1;
  const wAt = [], dAt = [], bAt = [];
  for (const p of pieces) { if (p.w) w = p.w; if (p.d) d = p.d; if (p.bank != null) bank = p.bank; wAt.push(w); dAt.push(d); bAt.push(bank); }
  for (let i = 0; i <= n; i++) {
    const s = i * r.ds;
    while (pi < pieces.length - 1 && s >= pieces[pi].s1) pi++;
    WL[i] = WR[i] = wAt[pi]; D[i] = dAt[pi]; CAM[i] = bAt[pi];
  }
  const ix = (i) => (closed ? ((i % n) + n) % n : Math.max(0, Math.min(n, i)));
  const box = (A, rad, passes) => { const T = new Float64Array(n + 1); for (let q = 0; q < passes; q++) { for (let i = 0; i <= n; i++) { let m = 0; if (i >= rad && i < n - rad) for (let j = i - rad; j <= i + rad; j++) m += A[j]; else for (let j = -rad; j <= rad; j++) m += A[ix(i + j)]; T[i] = m / (2 * rad + 1); } A.set(T); } };
  box(WL, 10, 2); WR.set(WL);
  for (let i = 0; i <= n; i++) {
    CAM[i] *= Math.max(-0.11, Math.min(0.11, r.K[i] * 5.2));     // banking into the bend (radians), right-hand down for right-handers
    G[i] = (Y[ix(i + 1)] - Y[ix(i - 1)]) / ((closed ? 2 : ix(i + 1) - ix(i - 1)) * r.ds);
  }
  box(CAM, 6, 2);
  return { id, n, ds: r.ds, L: r.L, X: r.X, Y, Z: r.Z, H: r.H, K: r.K, WL, WR, D, CAM, G, closed, pieces };
}

/** move two straights of a path until it ends at (x1, z1): the end point slides along each one's own heading */
function land(pieces, h0, x0, z0, x1, z1, fa, fb, passes, know) {
  const known = know.next(); if (known) { [fa.len, fb.len] = known; return true; }
  for (let it = 0; it < passes; it++) {
    const r = integrate(pieces, h0, x0, z0), ex = r.X[r.n] - x1, ez = r.Z[r.n] - z1;
    const hd = (p) => r.H[Math.round(((p.s0 + p.s1) / 2) / r.ds)], ha = hd(fa), hb = hd(fb);
    const a = Math.sin(ha), b = Math.sin(hb), c = -Math.cos(ha), d = -Math.cos(hb), det = a * d - b * c;
    fa.len -= (ex * d - b * ez) / det;
    fb.len -= (a * ez - c * ex) / det;
    if (fa.len < 4 || fb.len < 4) return false;
  }
  know.found.push([fa.len, fb.len]); return true;
}

function* closedPath(def, know) {
  const pieces = def.lap.map((p) => ({ ...p })), fa = pieces.find((p) => p.free === 'a'), fb = pieces.find((p) => p.free === 'b');
  if (!land(pieces, def.startH, 0, 0, 0, 0, fa, fb, 8, know)) throw new Error(`${def.id}: the loop does not close (${fa.len.toFixed(0)}, ${fb.len.toFixed(0)})`);
  yield; const m = buildPath('main', pieces, def.startH, 0, 0, true, def.linear);
  // spread the last few micrometres of closure error over the lap
  const ex = m.X[m.n], ez = m.Z[m.n];
  for (let i = 0; i <= m.n; i++) { m.X[i] -= (ex * i) / m.n; m.Z[i] -= (ez * i) / m.n; }
  return m;
}

// ---------------------------------------------------------------- shortcuts: narrow, risky, a few seconds quicker if clean
// side: 1 off the right-hand edge and back in on the right, -1 the same on the left. A map's own `side` holds for all its roads that do not say.
function buildBranch(m, def, know) {
  const i0 = Math.round(def.s0 / m.ds), i1 = Math.round(def.s1 / m.ds);
  const s0 = i0 * m.ds, s1 = i1 * m.ds;
  const W = def.side < 0 ? m.WL : m.WR, o0 = def.side * (W[i0] + GORE + def.w), o1 = def.side * (W[i1] + GORE + def.w);
  const at = (i, o) => [m.X[i] + Math.cos(m.H[i]) * o, m.Z[i] + Math.sin(m.H[i]) * o];
  const [x0, z0] = at(i0, o0), [x1, z1] = at(i1, o1);
  const pieces = def.pieces.map((p) => ({ ...p }));
  pieces[0].w = def.w; pieces[0].d = def.d;
  // one corner takes whatever heading is left, then two free straights land the end point
  const turn = pieces.reduce((t, p) => t + (p.R && !p.fit ? p.deg : 0), 0);
  const fit = pieces.find((p) => p.fit);
  fit.deg = (m.H[i1] - m.H[i0]) / RAD - turn - 360 * (def.turns || 0);
  fit.ease = Math.min(fit.ease, Math.abs(fit.R * fit.deg * RAD) * 0.42);
  const fr = pieces.filter((p) => p.free);
  if (!land(pieces, m.H[i0], x0, z0, x1, z1, fr[0], fr[1], 8, know)) throw new Error(`${def.id}: branch does not fit (${fr.map((p) => p.len.toFixed(1))}), last bend ${fit.deg.toFixed(0)}`);
  const L = curvatureProfile(pieces).L;
  // heights follow the main road's two ends, unless the pieces say otherwise: then the first and last straights run level with
  // the main road beside them, and the ones between go where they like (over it, under it, down to the water)
  const own = def.pieces.some((p) => p.y != null), last = pieces[pieces.length - 1], Y = (s) => m.Y[Math.max(0, Math.min(m.n, Math.round(s / m.ds)))];
  if (!own) pieces.forEach((p) => { p.y = m.Y[i0] + (m.Y[i1] - m.Y[i0]) * (p.s1 / L); });
  else { pieces[0].y = Y(s0 + pieces[0].s1); pieces[pieces.length - 2].y = Y(s1 - (last.s1 - last.s0)); last.y = m.Y[i1]; }
  pieces[0].y0 = m.Y[i0];
  const path = buildPath(def.id, pieces, m.H[i0], x0, z0, false, own);
  path.CAM.fill(0);
  return { id: def.id, name: def.name, jp: def.jp, side: def.side, s0, s1, o0, o1, w: def.w, path, saves: s1 - s0 - path.L, ...(s1 < s0 ? { back: true } : {}) }; // back = it joins the lap before the place where it left: a way round again, not a shortcut
}

// ---------------------------------------------------------------- links: the expressways between the maps
// Two one-way tubes join a pair of maps. Each tube is drawn twice, once at the end of the way out of one map and once at the start of the
// way into the other: the same bend, the same long straight, the same bend back, all level. Somewhere on that straight, where neither end
// can be seen, one map is put in the place of the other. That is why its length is a whole number of BEATs, and why nothing in it says how far.
export const BEAT = 60;        // everything in the tube repeats this often: 2 fans, 4 lamps, 1 sign
const TUBE = () => [C(300, 36), S(395, {}), C(300, -36)], TUBE_L = 840, FALL = 0.078;
export const HOLD = { from: 270, to: 570 }; // metres into the tube: where the swap may happen, and where it goes round while it waits
export const LINK_DISTRICTS = {
  linkroad: { name: 'EXPRESSWAY', jp: '連絡道', color: '#5fbcff', lamp: '#ffc98f', wall: 'rail', env: [0.6, 16], gap: 0 },
  linktube: { name: 'LINK TUNNEL', jp: '連絡トンネル', color: '#ffa630', lamp: '#ffb35c', wall: 'tunnel', env: [0.6, 7], gap: 0, bare: 'linkroad' },
};
/**
 * `out` leaves the lap at s0 and ends in the tube; `in` starts in the tube and joins the lap at s1, both on the side the def says (right if it does not). A def gives the
 * slip road down to its mouth at ground level (pieces, laid outwards from the lap both times) and how deep the tube lies (deep). bend = degrees it turns just inside the mouth, to keep clear of its neighbour.
 */
function buildLink(m, def) {
  const run = (d, s, dir) => { // both are laid outwards from the lap; the way in is then turned round
    const i = Math.round(s / m.ds), s0 = i * m.ds, o = def.side * ((def.side < 0 ? m.WL : m.WR)[i] + GORE + d.w), h = m.H[i], pieces = d.pieces.map((p) => ({ ...p }));
    pieces[0].w = d.w; pieces[0].d = 'linkroad'; pieces[0].y0 = m.Y[i]; pieces[0].y = m.Y[Math.max(0, Math.min(m.n, i + dir * Math.round(pieces[0].len / m.ds)))];
    // from the mouth it falls evenly to the tube, and is as long as it takes for the tube to start on a beat
    const deep = d.deep ?? def.deep, mouthY = pieces[pieces.length - 1].y, slip = curvatureProfile(pieces).L, fall = (mouthY - deep) / FALL;
    const bend = d.bend ? [C(260, d.bend, { d: 'linktube' })] : [], turned = d.bend ? curvatureProfile([...pieces, ...bend]).L - slip : 0, flat = 44, ramp = S(Math.ceil((slip + Math.max(fall, turned + 10) + flat) / BEAT) * BEAT - slip - turned - flat, { y: deep, d: 'linktube' }); // flat = level before the tube starts, so the rounded foot of the slope stays out of it
    const tube = TUBE(); tube[1].len -= curvatureProfile([S(1), ...tube]).L - 1 - TUBE_L; pieces.push(...bend, ramp, S(flat, { y: deep }), ...tube.map((q) => ({ ...q, y: deep })));
    const p = buildPath(`${def.id}-${dir > 0 ? 'out' : 'in'}`, pieces, h + (dir > 0 ? 0 : Math.PI), m.X[i] + Math.cos(h) * o, m.Z[i] + Math.sin(h) * o, false, true), L = p.L;
    p.CAM.fill(0); p.TUN = [[slip, L]]; p.tube = [L - TUBE_L, L]; p.mouth = slip; let j = Math.round(slip / p.ds);
    if (dir < 0) { turnRound(p); p.TUN = [[0, L - slip]]; p.tube = [0, TUBE_L]; p.mouth = L - slip; j = p.n - j; for (let q = 0; q <= p.n; q++) p.H[q] -= 2 * Math.PI; }
    return { s: s0, o, w: d.w, path: p, mouth: { x: p.X[j], y: p.Y[j], z: p.Z[j], h: p.H[j], half: p.WL[j] } };
  };
  return { id: def.id, to: def.to, name: def.name, jp: def.jp, side: def.side, road: def.road, out: run(def.out, def.out.s, 1), in: run(def.in, def.in.s, -1) };
}

// ---------------------------------------------------------------- the same road, driven the other way
const TWICE = [['WL', 'WR'], ['GL', 'GR'], ['SL', 'SR'], ['WA', 'WB'], ['shutL', 'shutR'], ['openL', 'openR']];
/** turn a path's arrays round in place: s counts from the other end, left is right */
function turnRound(p) {
  const n = p.n;
  for (const k of ['X', 'Y', 'Z', 'D']) p[k].reverse();
  for (const k of ['H', 'K', 'CAM', 'G']) p[k].reverse();
  for (let i = 0; i <= n; i++) { p.H[i] += Math.PI; p.K[i] = -p.K[i]; p.CAM[i] = -p.CAM[i]; p.G[i] = -p.G[i]; }
  const seen = new Set(); for (const [a, b] of TWICE) { for (const k of [a, b]) if (p[k] && !seen.has(p[k])) { seen.add(p[k]); p[k].reverse(); } [p[a], p[b]] = [p[b], p[a]]; }
  for (const k of ['WL', 'WR', 'GL', 'GR', 'SL', 'SR', 'WA', 'WB']) if (p[k] === undefined) delete p[k];
}
const ARRAYS = ['X', 'Y', 'Z', 'H', 'K', 'D', 'CAM', 'G', 'WL', 'WR', 'GL', 'GR', 'SL', 'SR', 'WA', 'WB', 'openL', 'openR', 'shutL', 'shutR'];
function mirrored(p) {
  const q = { ...p }, done = new Map(); for (const k of ARRAYS) if (p[k]) { if (!done.has(p[k])) done.set(p[k], p[k].slice()); q[k] = done.get(p[k]); }
  turnRound(q); q.flip = !p.flip; q.twin = p; const L = p.L, back = ([a, b]) => [L - b, L - a];
  if (p.TUN) q.TUN = p.TUN.map(back); if (p.tube) q.tube = back(p.tube); if (p.mouth != null) q.mouth = L - p.mouth;
  return q;
}
/**
 * The whole map as it is when you drive it backwards: every distance is measured from the other end and every right is a left, so whatever
 * drives, chases, warns or draws can go on thinking that the road runs forwards. The ground does not move: a point keeps its x, y and z
 */
export function reverseMap(M) {
  const L = M.LAP_LENGTH, paths = M.paths.map(mirrored), main = paths[0], len = (p) => M.paths[p].L;
  const back = ([a, b]) => [L - b, L - a], at = (q) => ({ ...q, s: (q.p ? len(q.p) : L) - q.s, x: -q.x }), N = M.LINE_N, over = (A) => Float64Array.from(A, (_, i) => -A[(N - i) % N]);
  const ways = M.ways.map((b, i) => ({ ...b, s0: L - b.s1, s1: L - b.s0, o0: -b.o1, o1: -b.o0, side: -b.side, path: paths[i + 1] }));
  const S2 = M.SCENE && { ...M.SCENE, ...(M.SCENE.rail ? { rail: { ...M.SCENE.rail, s: L - M.SCENE.rail.s } } : {}) };
  return {
    ...M, flip: true, main, paths, ways, branches: ways.slice(0, M.branches.length), SCENE: S2, LINE: over(M.LINE), LINE_K: over(M.LINE_K),
    corners: M.corners.map((c) => ({ ...c, s: L - c.end + 6, end: L - c.s, mid: L - c.mid, dir: -c.dir })).reverse(),
    TUNNELS: M.TUNNELS.map(back).reverse(), BURIED: M.BURIED.map(back).reverse(), FILE_SPOTS: M.FILE_SPOTS.map(at), BLOCKS: M.BLOCKS.map(at), POLICE_POSTS: M.POLICE_POSTS.map((p) => ({ ...at(p), turned: true })),
    SECTORS: [], GANTRIES: [], TURNS: (M.TURNS || []).map((t) => ({ ...t, s: L - t.s, h: t.h + Math.PI })), ZONES: (M.ZONES || []).map((z) => ({ ...z, from: (z.p ? len(z.p) : L) - z.to, to: (z.p ? len(z.p) : L) - z.from })),
    CAMERAS: (M.CAMERAS || []).map((c) => ({ ...c, s: L - c.s })), STOPS: (M.STOPS || []).map((c) => ({ ...c, s: L - c.s, x: -c.x })), HOUSES: (M.HOUSES || []).map((c) => ({ ...c, s: L - c.s, side: -c.side })),
  };
}

// ---------------------------------------------------------------- a lap of another shape, for one race
/**
 * A race that goes round on a road which joins the lap before the place where it left it (a branch with `back`): that stretch of the lap and that
 * road, drawn as one closed road, with everything a race asks of a map counted along it. def = { loop: the branch, from: where on the lap it starts }.
 * Where the two meet, the asphalt you may use slides over from the one to the other, and what lies beside it is shut (the barriers follow the edges).
 * paths[0] is the new road, all the others keep their numbers. main.FROM = where each point of it is on the ordinary lap
 */
export function loopMap(M, def) {
  const m = M.main, bi = M.branches.findIndex((q) => q.id === def.loop), b = M.branches[bi], sd = b.side, [WL, WR] = M.widths([b.id]), REACH = 82, pts = [], o = {};
  const onLap = (s) => { sample(m, s, o); const near = s - b.s1 < 90 && s - b.s1 >= 0 ? 1 - smooth((s - b.s1 - 4) / REACH) : smooth((s - (b.s0 - REACH)) / (REACH - 4)), side = s - b.s1 < 90 ? b.o1 : b.o0;
    const wl = lookup(m, WL, s), wr = lookup(m, WR, s), inner = Math.abs(side) - b.w, out = sd < 0 ? wl : wr, free = sd < 0 ? wr : wl, edge = free + (-inner - free) * near; // out = the edge on the branch's side, edge = the other one, pulled across
    const c = (sd * (out - edge)) / 2, half = (out + edge) / 2, cam = o.cam * (1 - near); pts.push({ x: o.x + Math.cos(o.h) * c, z: o.z + Math.sin(o.h) * c, y: o.y - Math.sin(o.cam) * c * (1 - near), w: half, cam, d: m.D[Math.min(m.n, Math.round(s / m.ds))], from: s }); };
  for (let s = def.from; s < b.s0 - 1; s += 2) onLap(s);
  for (let i = 0; i < b.path.n; i++) { const p = b.path; pts.push({ x: p.X[i], z: p.Z[i], y: p.Y[i], w: p.WL[i], cam: 0, d: p.D[i], from: b.s0 }); }
  for (let s = b.s1; s < def.from - 1; s += 2) onLap(s);
  // evenly spaced again, then smoothed a little: a seam is a kink of a few centimetres
  const N0 = pts.length, at = [0]; for (let i = 0; i < N0; i++) { const p = pts[i], q = pts[(i + 1) % N0]; at.push(at[i] + Math.hypot(q.x - p.x, q.z - p.z)); }
  const L = at[N0], n = Math.round(L / DS_TARGET), ds = L / n, A = () => new Float64Array(n + 1), P = { id: 'main', closed: true, n, ds, L, X: A(), Y: A(), Z: A(), H: A(), K: A(), WL: A(), WR: A(), CAM: A(), G: A(), FROM: A(), D: new Array(n + 1), pieces: [] };
  for (let i = 0, j = 0; i < n; i++) { const s = i * ds; while (j < N0 - 1 && at[j + 1] <= s) j++; const p = pts[j], q = pts[(j + 1) % N0], t = (s - at[j]) / Math.max(1e-6, at[j + 1] - at[j]), mix = (k) => p[k] + (q[k] - p[k]) * t; P.X[i] = mix('x'); P.Z[i] = mix('z'); P.Y[i] = mix('y'); P.WL[i] = P.WR[i] = mix('w'); P.CAM[i] = mix('cam'); P.D[i] = p.d; P.FROM[i] = p.from; }
  const I = (i) => ((i % n) + n) % n, soft = (V, r, times) => { for (let k = 0; k < times; k++) { const T = V.slice(); for (let i = 0; i < n; i++) { let a = 0; for (let q = -r; q <= r; q++) a += T[I(i + q)]; V[i] = a / (2 * r + 1); } } };
  soft(P.X, 3, 2); soft(P.Z, 3, 2); soft(P.Y, 6, 2); soft(P.CAM, 5, 2);
  const dir = (i) => Math.atan2(P.X[I(i + 1)] - P.X[I(i - 1)], -(P.Z[I(i + 1)] - P.Z[I(i - 1)])), turn = (a, q) => Math.atan2(Math.sin(q - a), Math.cos(q - a));
  P.H[0] = dir(0); for (let i = 1; i <= n; i++) P.H[i] = P.H[i - 1] + turn(P.H[i - 1], dir(i));
  for (let i = 0; i < n; i++) { P.K[i] = turn(dir(i - 1), dir(i + 1)) / (2 * ds); P.G[i] = (P.Y[I(i + 1)] - P.Y[I(i - 1)]) / (2 * ds); } soft(P.K, 3, 2);
  for (const k of ['X', 'Y', 'Z', 'K', 'WL', 'WR', 'CAM', 'G', 'FROM']) P[k][n] = P[k][0]; P.D[n] = P.D[0]; P.WA = P.WL; P.WB = P.WR;
  const s0 = b.s0 - def.from, place_ = (s) => (s >= def.from ? s - def.from : L - (def.from - s)), corners = M.corners.filter((c) => c.s > b.s1 && c.end < b.s0 + 30).map((c) => ({ ...c, s: place_(c.s), end: Math.min(s0, place_(c.s) + c.end - c.s), mid: place_(c.s) + c.mid - c.s }));
  for (const p of b.path.pieces) if (p.R && Math.abs(p.deg) > 35) corners.push({ s: s0 + p.s0 + p.ease * 0.5, end: s0 + p.s1, mid: s0 + (p.s0 + p.s1) / 2, dir: Math.sign(p.deg), R: p.R, deg: Math.abs(p.deg), level: p.R < 45 ? 3 : p.R < 80 ? 2 : 1, name: '' });
  corners.sort((a, c) => a.s - c.s);
  return { ...M, round: true, main: P, paths: [P, ...M.paths.slice(1)], ways: M.ways.map((w) => ({ ...w, s0: NaN, s1: NaN })), LAP_LENGTH: L, TURN_TOTAL: P.H[n] - P.H[0], corners, ...racingLine(P), TUNNELS: [], BURIED: [], SECTORS: [], FILE_SPOTS: [], POLICE_POSTS: [], GANTRIES: [], ZONES: [], CAMERAS: [], STOPS: [], HOUSES: [], TURNS: [] };
}

// ---------------------------------------------------------------- queries (no allocation)
export function lookup(path, A, s) {
  if (path.closed) { s %= path.L; if (s < 0) s += path.L; } else s = s < 0 ? 0 : s > path.L ? path.L : s;
  const f = s / path.ds, i = Math.min(path.n - 1, f | 0), t = f - i;
  return A[i] + (A[i + 1] - A[i]) * t;
}
export const curvature = (p, s) => lookup(p, p.K, s);
/** how the slope changes per metre: + in a dip, - over a crest. Times your speed squared it is how hard the road pushes you up */
export const rise = (p, s) => (lookup(p, p.G, s + 3) - lookup(p, p.G, s - 3)) / 6;
/**
 * fills o = { x, y, z, h, k, wl, wr, cam, g, gl, gr, bl, br } for the centre line at s. wl, wr = the asphalt either side; bl, br = the same without
 * the room it makes for a fork (the lanes); gl, gr = grass between the asphalt and the wall
 */
export function sample(path, s, o) {
  if (path.closed) { s %= path.L; if (s < 0) s += path.L; } else s = s < 0 ? 0 : s > path.L ? path.L : s;
  const f = s / path.ds, i = Math.min(path.n - 1, f | 0), t = f - i, j = i + 1;
  o.x = path.X[i] + (path.X[j] - path.X[i]) * t;
  o.y = path.Y[i] + (path.Y[j] - path.Y[i]) * t;
  o.z = path.Z[i] + (path.Z[j] - path.Z[i]) * t;
  o.h = path.H[i] + (path.H[j] - path.H[i]) * t;
  o.k = path.K[i] + (path.K[j] - path.K[i]) * t;
  o.wl = path.WL[i] + (path.WL[j] - path.WL[i]) * t;
  o.wr = path.WR[i] + (path.WR[j] - path.WR[i]) * t;
  o.cam = path.CAM[i] + (path.CAM[j] - path.CAM[i]) * t;
  o.g = path.G[i] + (path.G[j] - path.G[i]) * t;
  if (path.WA) { o.bl = path.WA[i] + (path.WA[j] - path.WA[i]) * t; o.br = path.WB[i] + (path.WB[j] - path.WB[i]) * t; } else { o.bl = o.wl; o.br = o.wr; }
  if (path.GL) { o.gl = path.GL[i] + (path.GL[j] - path.GL[i]) * t; o.gr = path.GR[i] + (path.GR[j] - path.GR[i]) * t; } else o.gl = o.gr = 0;
  return o;
}
/** the same, moved sideways by off (banking included in the height) */
export function place(path, s, off, o) {
  sample(path, s, o);
  o.x += Math.cos(o.h) * off; o.z += Math.sin(o.h) * off; o.y -= Math.sin(o.cam) * off;
  return o;
}
const boxes = new WeakMap(), boxOf = (poly) => { let b = boxes.get(poly); if (!b) { b = [1e9, 1e9, -1e9, -1e9]; for (const [x, z] of poly) { b[0] = Math.min(b[0], x); b[1] = Math.min(b[1], z); b[2] = Math.max(b[2], x); b[3] = Math.max(b[3], z); } b.push(Float64Array.from(poly.flatMap((p) => [p[0], p[1]]))); boxes.set(poly, b); } return b; }; // the box round it, and all of its corners in one list: asked a hundred thousand times for one city
export const inPoly = (poly, x, z) => {
  const q = boxOf(poly); if (x > q[2] || z > q[3] || x < q[0] || z < q[1]) return false; let r = false;
  const P = q[4]; for (let i = 0, j = P.length - 2; i < P.length; j = i, i += 2) { const b = P[i + 1], d = P[j + 1]; if ((b > z) !== (d > z) && x < ((P[j] - P[i]) * (z - b)) / (d - b) + P[i]) r = !r; }
  return r;
};

// ---------------------------------------------------------------- the racing line: least bending inside the asphalt
const racingLine = (m) => all(lineSteps(m));
function* lineSteps(m, known) {
  const N = Math.floor(m.n / 4), step = m.L / N, LINE = new Float64Array(N), LINE_K = new Float64Array(N);
  const o = {}, cx = new Float64Array(N), cz = new Float64Array(N), nx = new Float64Array(N), nz = new Float64Array(N), lim = new Float64Array(N);
  for (let i = 0; i < N; i++) { sample(m, i * step, o); cx[i] = o.x; cz[i] = o.z; nx[i] = Math.cos(o.h); nz[i] = Math.sin(o.h); lim[i] = Math.min(o.bl, o.br) - 1.9; }
  const px = Float64Array.from(cx), pz = Float64Array.from(cz), I = (i) => (i + N) % N;
  if (known) for (let i = 0; i < N; i++) { const e = LINE[i] = known[i]; px[i] = cx[i] + nx[i] * e; pz[i] = cz[i] + nz[i] * e; }
  else for (let it = 0; it < 900; it++) { if (!(it % 50)) yield; for (let i = 0; i < N; i++) {
    const a = I(i - 2), b = I(i - 1), c = I(i + 1), d = I(i + 2);
    const tx = (4 * (px[b] + px[c]) - px[a] - px[d]) / 6 - px[i], tz = (4 * (pz[b] + pz[c]) - pz[a] - pz[d]) / 6 - pz[i];
    let e = LINE[i] + (tx * nx[i] + tz * nz[i]) * 1.5;
    e = e > lim[i] ? lim[i] : e < -lim[i] ? -lim[i] : e;
    LINE[i] = e; px[i] = cx[i] + nx[i] * e; pz[i] = cz[i] + nz[i] * e;
  } }
  for (let i = 0; i < N; i++) {
    const a = I(i - 2), c = I(i + 2), ux = px[i] - px[a], uz = pz[i] - pz[a], vx = px[c] - px[i], vz = pz[c] - pz[i];
    LINE_K[i] = (2 * (ux * vz - uz * vx)) / (Math.hypot(ux, uz) * Math.hypot(vx, vz) * Math.hypot(ux + vx, uz + vz));
  }
  return { LINE, LINE_K, LINE_N: N, LINE_STEP: step };
}

// ---------------------------------------------------------------- the whole map
/** what a map's two long searches found: the lengths that close its roads (lens, in the order they are asked for) and its racing line. With these it is laid without searching, the same to the last bit */
const knowledge = (K) => { let i = 0; const found = []; return { found, line: K?.line, next: () => K && K.lens[i++] }; };
export const found = (def) => { const know = knowledge(null), M = all(mapSteps(def, null, know)); return { lens: know.found, line: M.LINE }; };
/** ways = everything a road can branch into: the shortcuts, then each link's way out and way in. paths[i + 1] is ways[i].path */
export const buildMap = (def, known) => all(mapSteps(def, known));
/** the same a few milliseconds at a time, for a map that is wanted later (sketch in circuit.js) */
export function* mapSteps(def, known, know = knowledge(known)) {
  const main = yield* closedPath(def, know), at = {}; // at.name = the piece called that, so data can hang off the layout instead of off numbers
  for (const p of main.pieces) if (p.id) at[p.id] = p;
  const sided = (d) => ({ side: def.side || 1, ...d }), branches = []; for (const b of def.branches(at)) { yield; branches.push(buildBranch(main, sided(b), know)); } yield;
  // the main road widens to feed each fork and to take the merge back in, on the side where the fork is
  main.WA = Float64Array.from(main.WL); main.WB = Float64Array.from(main.WR);              // the width without the forks (racing line, traffic)
  const widen = (A, B, f0, need, f1, needE) => {
    const ds = main.ds, near = (from, to) => { for (let i = Math.max(0, Math.floor(from / ds) - 1), z = Math.min(main.n, Math.ceil(to / ds) + 1); i <= z; i++) one(i); }, one = (i) => {
      const s = i * ds;
      const a = s - (f0 - 85); if (a > 0 && s <= f0) A[i] = Math.max(A[i], B[i] + (need - B[i]) * smooth(a / 60));
      const e = s - f1; if (e >= 0 && e < 85) A[i] = Math.max(A[i], B[i] + (needE - B[i]) * smooth(1 - (e - 25) / 60));
    }; if (f0 === f0) near(f0 - 85, f0); if (f1 === f1) near(f1, f1 + 85);
  };
  const fork = (L, R, side, w, s0, o0, s1, o1) => widen(side < 0 ? L : R, side < 0 ? main.WA : main.WB, s0, side * o0 + w, s1, side * o1 + w);
  for (const b of branches) if (!b.back) fork(main.WL, main.WR, b.side, b.w, b.s0, b.o0, b.s1, b.o1);
  const links = []; for (const l of def.links ? def.links(at) : []) { yield; links.push(buildLink(main, sided(l))); } yield;
  // corners, for the warning signs and the drivers
  const corners = [];
  for (const p of main.pieces) if (p.R && (Math.min(p.R, p.to || p.R) < 120 || Math.abs(p.deg) > 100)) {
    const R = Math.min(p.R, p.to || p.R);
    corners.push({ s: p.s0 + p.ease * 0.5, end: p.s1, mid: (p.s0 + p.s1) / 2, dir: Math.sign(p.deg), R, deg: Math.abs(p.deg), level: R < 45 ? 3 : R < 80 ? 2 : 1, name: p.name || '', tightens: !!p.to && p.to < p.R });
  }
  const ways = branches.slice();
  for (const l of links) for (const [e, dir] of [[l.out, 'out'], [l.in, 'in']]) ways.push({ id: e.path.id, name: l.name, jp: l.jp, side: l.side, w: e.w, path: e.path, s0: dir === 'out' ? e.s : NaN, s1: dir === 'in' ? e.s : NaN, o0: e.o, o1: e.o, link: { id: l.id, to: l.to, dir, road: l.road } });
  const M = { id: def.id, name: def.name, jp: def.jp, place: def.place || { name: def.name.toUpperCase(), jp: def.jp }, main, paths: [main, ...ways.map((b) => b.path)], branches, ways, links, corners, at, LAP_LENGTH: main.L, TURN_TOTAL: main.H[main.n] - main.H[0], ...(yield* lineSteps(main, know.line)), DISTRICTS: links.length ? { ...def.DISTRICTS, ...LINK_DISTRICTS } : def.DISTRICTS };
  yield; const more = def.data(M); Object.assign(M, more.next ? yield* more : more); yield; // a map with much to work out does it in steps of its own
  // for signs and maps: leave and join are places on the lap, out and in are the tunnel mouths { x, y, z, h (heading of the traffic), half, high }
  M.EXITS = links.map((l) => ({ id: l.id, to: l.to, name: l.name, jp: l.jp, road: l.road, leave: { s: l.out.s, x: l.out.o }, out: { ...l.out.mouth, high: 5.9 }, join: { s: l.in.s, x: l.in.o }, in: { ...l.in.mouth, high: 5.9 }, link: l }));
  // where the slip roads leave and join, the lap has a second, wider shape. It is only that wide when you may drive there: openLinks in circuit.js
  main.shutL = main.WL; main.shutR = main.WR; main.openL = Float64Array.from(main.WL); main.openR = Float64Array.from(main.WR);
  for (const b of branches) if (b.back) fork(main.openL, main.openR, b.side, b.w, b.s0, b.o0, b.s1, b.o1);
  for (const l of links) fork(main.openL, main.openR, l.side, l.out.w, l.out.s, l.out.o, l.in.s, l.in.o);
  /** the shape of the lap when only these shortcuts are open: [left, right] */
  M.widths = (ids) => { const A = Float64Array.from(main.WA), B = Float64Array.from(main.WB); for (const b of branches) if (ids.includes(b.id)) fork(A, B, b.side, b.w, b.s0, b.o0, b.s1, b.o1); return [A, B]; };
  if (main.GR && links.length) { // a circuit's grass gives way to them
    const G = Float64Array.from(main.GR), n = main.n;
    for (const l of links) for (const [e, dir] of [[l.out, 1], [l.in, -1]]) { yield;
      for (let i = Math.round((e.s - (dir > 0 ? 88 : 2)) / main.ds); i * main.ds <= e.s + (dir > 0 ? 2 : 88); i++) G[(i + n) % n] = 0;
      for (let i = Math.round(e.s / main.ds), c = 0; c < 130; c++, i += dir) { const k = (i + n) % n; let b = 0, d2 = 1e18; for (let j = 0; j <= e.path.n; j += 2) { const u = e.path.X[j] - main.X[k], v = e.path.Z[j] - main.Z[k], q = u * u + v * v; if (q < d2) { d2 = q; b = j; } } const d = Math.hypot(e.path.X[b] - main.X[k], e.path.Z[b] - main.Z[k]); G[k] = Math.max(0, Math.min(G[k], d - e.w - main.WR[k] - 1.6)); }
    }
    for (let q = 0; q < 2; q++) { for (let i = 0; i < 2 * n; i++) G[(i + 1) % n] = Math.min(G[(i + 1) % n], G[i % n] + main.ds * 0.25); for (let i = 2 * n; i > 0; i--) G[(i - 1) % n] = Math.min(G[(i - 1) % n], G[i % n] + main.ds * 0.25); } G[n] = G[0]; main.GR = G; // the same whether they are open or shut: the walls are only built once
  }
  return M;
}
