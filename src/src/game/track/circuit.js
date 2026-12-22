// KITE BAY LOOP: REDLINE's own circuit. An invented city, an invented road.
// The lap is written as straights and arcs (real radii, so every corner has a real speed), integrated into a centre
// line, and closed by solving two straights. Everything here is pure data and maths: no rendering, no DOM.
//
// Axes: x = east, z = south, y = up (metres). Heading h: 0 = north (-z), clockwise positive.
// forward = (sin h, -cos h), right = (cos h, sin h). Curvature k > 0 bends right. Offset x > 0 is to the right.

const RAD = Math.PI / 180;
export const DS_TARGET = 2;

export const DISTRICTS = {
  skyway: { name: 'SKYWAY', jp: '高架線', color: '#ffb45e' },
  lantern: { name: 'LANTERN ROW', jp: '提灯町', color: '#ff4d6d' },
  tunnel: { name: 'UNDERLINE', jp: '地下線', color: '#ffa630' },
  docks: { name: 'THE DOCKS', jp: '埠頭', color: '#7fe3c4' },
  bridge: { name: 'KITE BRIDGE', jp: '凧大橋', color: '#8fc7ff' },
  coil: { name: 'THE COIL', jp: '大渦', color: '#c7a6ff' },
};

// S(len) straight, C(radius, degrees) corner (+ = right), y = height at the end of the piece, w = half width, d = district
const S = (len, o = {}) => ({ len, ...o });
const C = (R, deg, o = {}) => ({ R, deg, ease: o.ease ?? Math.min(34, Math.abs(R * deg * RAD) * 0.42), ...o });

const LAP = [
  S(330, { d: 'skyway', w: 7.4, y: 15 }),
  C(200, 34, { y: 17, name: 'Skyway sweep' }),
  S(90, { y: 18.5 }),
  C(170, -44, { y: 17 }),
  S(300, { y: 15, free: 'a' }),
  C(210, 42, { y: 15.5 }),
  S(170, { y: 13 }),
  C(62, 96, { d: 'lantern', w: 6.6, y: 5, name: 'Off-ramp' }),
  S(105, { w: 5.6, y: 3 }),
  C(36, -88, { y: 3, name: 'Lantern left' }),
  S(120, { y: 3 }),
  C(38, 90, { y: 3, name: 'Noodle corner' }),
  S(150, { y: 4.5 }),
  C(70, -42, { y: 3.5 }),
  C(60, 46, { y: 2, name: 'Market S' }),
  S(80, { y: 1 }),
  C(48, 78, { d: 'tunnel', w: 6.2, y: -3, name: 'Tunnel mouth' }),
  S(120, { y: -8 }),
  C(230, -58, { y: -11, name: 'Under the river' }),
  S(170, { y: -9 }),
  C(170, 53, { y: -4 }),
  S(100, { y: 2 }),
  C(58, -84, { d: 'docks', w: 6.6, y: 2.2, name: 'Crane left' }),
  S(190, { y: 2.2 }),
  C(66, 92, { y: 2.2, name: 'Pier bend' }),
  S(120, { y: 2.2 }),
  C(95, -48, { y: 2.5 }),
  S(80, { y: 3 }),
  C(105, 122, { d: 'bridge', w: 7.2, y: 14, name: 'Bridge ramp' }),
  S(640, { y: 27, free: 'b', crest: 6 }),
  C(300, -18, { y: 26 }),
  S(150, { y: 27 }),
  C(72, -150, { d: 'coil', w: 6.8, y: 21, name: 'The Coil', ease: 40 }),
  C(98, -121, { y: 15.5, ease: 44 }),
  S(120, { d: 'skyway', w: 7.4, y: 15 }),
];

// ---------------------------------------------------------------- integrate pieces into a centre line
const smooth = (t) => { t = t < 0 ? 0 : t > 1 ? 1 : t; return t * t * (3 - 2 * t); };

function curvatureProfile(pieces) {
  // piecewise-linear curvature: [s, k] knots
  const knots = [];
  let s = 0;
  for (const p of pieces) {
    p.s0 = s;
    if (p.R) {
      const ang = Math.abs(p.deg) * RAD, k = Math.sign(p.deg) / p.R, arc = Math.max(1, ang * p.R - p.ease);
      knots.push([s, 0], [s + p.ease, k], [s + p.ease + arc, k], [s + 2 * p.ease + arc, 0]);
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

/** height by smooth interpolation of the pieces' end heights */
function heights(pieces, n, ds, closed) {
  const Y = new Float64Array(n + 1), last = pieces[pieces.length - 1];
  const keys = pieces.map((p) => [p.s1, p.y]);
  const y0 = closed ? last.y : pieces[0].y0;
  let i = 0, a = [0, y0];
  for (let j = 0; j <= n; j++) {
    const s = j * ds;
    while (i < keys.length - 1 && s > keys[i][0]) { a = keys[i]; i++; }
    const b = keys[i], w = b[0] - a[0];
    Y[j] = a[1] + (b[1] - a[1]) * smooth(w ? (s - a[0]) / w : 1);
    const p = pieces[i];
    if (p.crest) Y[j] += p.crest * Math.sin(Math.PI * Math.max(0, Math.min(1, (s - p.s0) / (p.s1 - p.s0)))) ** 2;
  }
  // soften the joins
  const T = new Float64Array(n + 1);
  for (let pass = 0; pass < 6; pass++) {
    for (let j = 0; j <= n; j++) {
      const g = (q) => (closed ? Y[((j + q) % n + n) % n] : Y[Math.max(0, Math.min(n, j + q))]);
      T[j] = (g(-6) + g(-3) + g(0) + g(3) + g(6)) / 5;
    }
    if (!closed) { T[0] = Y[0]; T[n] = Y[n]; }
    Y.set(T);
  }
  return Y;
}

const START_H = 90 * RAD;
// close the loop: the end point moves along each free straight's own heading, so two free straights solve it exactly
{
  const fa = LAP.find((p) => p.free === 'a'), fb = LAP.find((p) => p.free === 'b');
  for (let it = 0; it < 6; it++) {
    const r = integrate(LAP, START_H);
    const ex = r.X[r.n], ez = r.Z[r.n];
    const ha = START_H, hb = r.H[Math.round(((fb.s0 + fb.s1) / 2) / r.ds)];
    const a = Math.sin(ha), b = Math.sin(hb), c = -Math.cos(ha), d = -Math.cos(hb), det = a * d - b * c;
    fa.len -= (ex * d - b * ez) / det;
    fb.len -= (a * ez - c * ex) / det;
  }
}

const clampW = (v) => v;
function buildPath(id, pieces, h0, x0, z0, closed) {
  const r = integrate(pieces, h0, x0, z0), n = r.n;
  const Y = heights(pieces, n, r.ds, closed);
  const WL = new Float64Array(n + 1), WR = new Float64Array(n + 1), D = new Array(n + 1), CAM = new Float64Array(n + 1), G = new Float64Array(n + 1);
  let pi = 0, w = pieces[0].w, d = pieces[0].d;
  const wAt = [], dAt = [];
  for (const p of pieces) { if (p.w) w = p.w; if (p.d) d = p.d; wAt.push(w); dAt.push(d); }
  for (let i = 0; i <= n; i++) {
    const s = i * r.ds;
    while (pi < pieces.length - 1 && s >= pieces[pi].s1) pi++;
    WL[i] = WR[i] = clampW(wAt[pi]); D[i] = dAt[pi];
  }
  const ix = (i) => (closed ? ((i % n) + n) % n : Math.max(0, Math.min(n, i)));
  const box = (A, rad, passes) => { const T = new Float64Array(n + 1); for (let q = 0; q < passes; q++) { for (let i = 0; i <= n; i++) { let m = 0; for (let j = -rad; j <= rad; j++) m += A[ix(i + j)]; T[i] = m / (2 * rad + 1); } A.set(T); } };
  box(WL, 10, 2); box(WR, 10, 2);
  for (let i = 0; i <= n; i++) {
    CAM[i] = Math.max(-0.11, Math.min(0.11, r.K[i] * 5.2));     // banking into the bend (radians), right-hand down for right-handers
    G[i] = (Y[ix(i + 1)] - Y[ix(i - 1)]) / (2 * r.ds);
  }
  box(CAM, 6, 2);
  return { id, n, ds: r.ds, L: r.L, X: r.X, Y, Z: r.Z, H: r.H, K: r.K, WL, WR, D, CAM, G, closed, pieces };
}

const MAIN = buildPath('main', LAP, START_H, 0, 0, true);
// spread the last few centimetres of closure error over the lap, then make the heading table periodic
{
  const ex = MAIN.X[MAIN.n], ez = MAIN.Z[MAIN.n];
  for (let i = 0; i <= MAIN.n; i++) { MAIN.X[i] -= (ex * i) / MAIN.n; MAIN.Z[i] -= (ez * i) / MAIN.n; }
}
export const TURN_TOTAL = MAIN.H[MAIN.n] - MAIN.H[0];
export const main = MAIN;
export const LAP_LENGTH = MAIN.L;

// ---------------------------------------------------------------- shortcuts: narrow, risky, a few seconds quicker if clean
export const WALL = 0.55;      // the barrier stands this far outside the asphalt edge
const GORE = 1.2;              // width of the split between the two roads at a fork

export function buildBranch(def) {
  const m = MAIN, i0 = Math.round(def.s0 / m.ds), i1 = Math.round(def.s1 / m.ds);
  const s0 = i0 * m.ds, s1 = i1 * m.ds;
  const W = m.WB || m.WR, o0 = W[i0] + GORE + def.w, o1 = W[i1] + GORE + def.w;
  const at = (i, o) => [m.X[i] + Math.cos(m.H[i]) * o, m.Z[i] + Math.sin(m.H[i]) * o];
  const [x0, z0] = at(i0, o0), [x1, z1] = at(i1, o1);
  const pieces = def.pieces.map((p) => ({ ...p }));
  pieces[0].w = def.w; pieces[0].d = def.d;
  // last corner takes whatever heading is left, then two free straights land the end point
  const turn = pieces.reduce((t, p) => t + (p.R && !p.fit ? p.deg : 0), 0);
  const fit = pieces.find((p) => p.fit);
  fit.deg = (m.H[i1] - m.H[i0]) / RAD - turn;
  fit.ease = Math.min(fit.ease, Math.abs(fit.R * fit.deg * RAD) * 0.42);
  const fr = pieces.filter((p) => p.free);
  for (let it = 0; it < 8; it++) {
    const r = integrate(pieces, m.H[i0], x0, z0);
    const ex = r.X[r.n] - x1, ez = r.Z[r.n] - z1;
    const hd = (p) => r.H[Math.round(((p.s0 + p.s1) / 2) / r.ds)];
    const ha = hd(fr[0]), hb = hd(fr[1]);
    const a = Math.sin(ha), b = Math.sin(hb), c = -Math.cos(ha), d = -Math.cos(hb), det = a * d - b * c;
    fr[0].len -= (ex * d - b * ez) / det;
    fr[1].len -= (a * ez - c * ex) / det;
    if (fr[0].len < 4 || fr[1].len < 4) throw new Error(`${def.id}: branch does not fit (${fr.map((p) => p.len.toFixed(1))})`);
  }
  const L = curvatureProfile(pieces).L;
  // heights follow the main road's two ends
  pieces.forEach((p) => { p.y = m.Y[i0] + (m.Y[i1] - m.Y[i0]) * (p.s1 / L); });
  pieces[0].y0 = m.Y[i0];
  const path = buildPath(def.id, pieces, m.H[i0], x0, z0, false);
  path.CAM.fill(0);
  return { id: def.id, name: def.name, jp: def.jp, s0, s1, o0, o1, w: def.w, path, saves: s1 - s0 - path.L };
}

export const branches = [
  buildBranch({
    id: 'alley', name: 'NEEDLE ALLEY', jp: '針小路', d: 'lantern', w: 3.7, s0: 1690, s1: 2112,
    pieces: [S(30, { free: 1 }), C(36, -56), S(60, { free: 1 }), C(34, -24), S(16), C(34, 24), S(50), C(36, 20, { fit: 1 }), S(20)],
  }),
  buildBranch({
    id: 'cut', name: 'CONTAINER CUT', jp: '貨物道', d: 'docks', w: 4.0, s0: 3478, s1: 4022,
    pieces: [S(26), C(70, 78), S(60, { free: 1 }), C(76, -54), S(60, { free: 1 }), C(76, 20, { fit: 1 }), S(24)], // open bends, so 70 m shorter is also a second quicker
  }),
];
export const paths = [MAIN, ...branches.map((b) => b.path)];

// the main road widens on the right to feed each fork and to take the merge back in
{
  const m = MAIN;
  m.WB = Float64Array.from(m.WR);              // the width without the forks (racing line, traffic)
  for (const b of branches) {
    const need = b.o0 + b.w, needE = b.o1 + b.w;
    for (let i = 0; i <= m.n; i++) {
      const s = i * m.ds;
      const a = s - (b.s0 - 85); if (a > 0 && s <= b.s0) m.WR[i] = Math.max(m.WR[i], m.WB[i] + (need - m.WB[i]) * smooth(a / 60));
      const e = s - b.s1; if (e >= 0 && e < 85) m.WR[i] = Math.max(m.WR[i], m.WB[i] + (needE - m.WB[i]) * smooth(1 - (e - 25) / 60));
    }
  }
}

// ---------------------------------------------------------------- queries (no allocation)
export const wrap = (s) => { const L = LAP_LENGTH; s %= L; return s < 0 ? s + L : s; };
/** signed distance a -> b along the lap, in (-L/2, L/2] */
export const gap = (a, b) => { let d = (b - a) % LAP_LENGTH; if (d > LAP_LENGTH / 2) d -= LAP_LENGTH; else if (d <= -LAP_LENGTH / 2) d += LAP_LENGTH; return d; };

export function lookup(path, A, s) {
  if (path.closed) s = wrap(s); else s = s < 0 ? 0 : s > path.L ? path.L : s;
  const f = s / path.ds, i = Math.min(path.n - 1, f | 0), t = f - i;
  return A[i] + (A[i + 1] - A[i]) * t;
}
export const curvature = (p, s) => lookup(p, p.K, s);
/** fills o = { x, y, z, h, k, wl, wr, cam, g } for the centre line at s */
export function sample(path, s, o) {
  if (path.closed) s = wrap(s); else s = s < 0 ? 0 : s > path.L ? path.L : s;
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
  return o;
}
/** the same, moved sideways by off (banking included in the height) */
export function place(path, s, off, o) {
  sample(path, s, o);
  o.x += Math.cos(o.h) * off; o.z += Math.sin(o.h) * off; o.y -= Math.sin(o.cam) * off;
  return o;
}
export const districtAt = (path, s) => { if (path.closed) s = wrap(s); return path.D[Math.max(0, Math.min(path.n, Math.round(s / path.ds)))]; };
/** distance along the main lap for a point on any path (a shortcut maps onto the stretch it replaces) */
export function mainS(pi, s) {
  if (!pi) return s;
  const b = branches[pi - 1];
  return b.s0 + (Math.max(0, Math.min(b.path.L, s)) / b.path.L) * (b.s1 - b.s0);
}

// tunnels: where there is a roof (dry road, echo, sodium lights)
export const TUNNELS = [[2478, 3255]];
export const inTunnel = (pi, s) => { if (pi) return false; s = wrap(s); for (const t of TUNNELS) if (s > t[0] && s < t[1]) return true; return false; };

// splits: one per quarter of the lap, named after where they end
export const SECTORS = [
  { s: 1474, name: 'SKYWAY' }, { s: 3313, name: 'UNDERLINE' }, { s: 4332, name: 'THE DOCKS' }, { s: LAP_LENGTH, name: 'THE COIL' },
];

// ---------------------------------------------------------------- corners, for the warning signs and the drivers
export const corners = [];
for (const p of MAIN.pieces) if (p.R && (p.R < 120 || Math.abs(p.deg) > 100)) {
  corners.push({ s: p.s0 + p.ease * 0.5, end: p.s1, mid: (p.s0 + p.s1) / 2, dir: Math.sign(p.deg), R: p.R, deg: Math.abs(p.deg), level: p.R < 45 ? 3 : p.R < 80 ? 2 : 1, name: p.name || '' });
}

// ---------------------------------------------------------------- the racing line: least bending inside the asphalt
export const LINE_DS = MAIN.ds * 4;
export const LINE_N = Math.floor(MAIN.n / 4);
const LSTEP = MAIN.L / LINE_N;
export const LINE = new Float64Array(LINE_N), LINE_K = new Float64Array(LINE_N);
{
  const o = {}, N = LINE_N, cx = new Float64Array(N), cz = new Float64Array(N), nx = new Float64Array(N), nz = new Float64Array(N), lim = new Float64Array(N);
  for (let i = 0; i < N; i++) { sample(MAIN, i * LSTEP, o); cx[i] = o.x; cz[i] = o.z; nx[i] = Math.cos(o.h); nz[i] = Math.sin(o.h); lim[i] = o.wl - 1.9; }
  const px = Float64Array.from(cx), pz = Float64Array.from(cz), I = (i) => (i + N) % N;
  for (let it = 0; it < 900; it++) for (let i = 0; i < N; i++) {
    const a = I(i - 2), b = I(i - 1), c = I(i + 1), d = I(i + 2);
    const tx = (4 * (px[b] + px[c]) - px[a] - px[d]) / 6 - px[i], tz = (4 * (pz[b] + pz[c]) - pz[a] - pz[d]) / 6 - pz[i];
    let e = LINE[i] + (tx * nx[i] + tz * nz[i]) * 1.5;
    e = e > lim[i] ? lim[i] : e < -lim[i] ? -lim[i] : e;
    LINE[i] = e; px[i] = cx[i] + nx[i] * e; pz[i] = cz[i] + nz[i] * e;
  }
  for (let i = 0; i < N; i++) {
    const a = I(i - 2), c = I(i + 2), ux = px[i] - px[a], uz = pz[i] - pz[a], vx = px[c] - px[i], vz = pz[c] - pz[i];
    LINE_K[i] = (2 * (ux * vz - uz * vx)) / (Math.hypot(ux, uz) * Math.hypot(vx, vz) * Math.hypot(ux + vx, uz + vz));
  }
}
export function lineAt(s, A = LINE) { const f = wrap(s) / LSTEP, i = (f | 0) % LINE_N, t = f - (f | 0); return A[i] + (A[(i + 1) % LINE_N] - A[i]) * t; }

/** the fastest speed at every point of the line for a car that corners at `lat`, brakes at `brake`, tops out at `top` */
export function speedProfile({ lat, brake, accel, top }) {
  const N = LINE_N, V = new Float64Array(N);
  for (let i = 0; i < N; i++) V[i] = Math.min(top, Math.sqrt(lat / Math.max(1e-5, Math.abs(LINE_K[i]))));
  for (let pass = 0; pass < 2; pass++) for (let i = N - 1; i >= 0; i--) { const n = V[(i + 1) % N]; V[i] = Math.min(V[i], Math.sqrt(n * n + 2 * brake * LSTEP)); }
  for (let pass = 0; pass < 2; pass++) for (let i = 0; i < N; i++) { const n = V[(i + N - 1) % N], a = accel * Math.max(0.04, 1 - (n / top) ** 2); V[i] = Math.min(V[i], Math.sqrt(n * n + 2 * a * LSTEP)); }
  return V;
}
export function lapTime(V) { let t = 0; for (let i = 0; i < LINE_N; i++) t += LSTEP / V[i]; return t; }

// ---------------------------------------------------------------- the ten case files, and the things you can hit
// p = path (0 the lap, 1 Needle Alley, 2 Container Cut)
export const FILE_SPOTS = [
  { p: 0, s: 640, x: 4.4 }, { p: 0, s: 1240, x: -4.2 }, { p: 1, s: 150, x: 0 }, { p: 0, s: 2070, x: -3.2 }, { p: 0, s: 2720, x: 3.4 },
  { p: 0, s: 3170, x: -3.4 }, { p: 2, s: 250, x: 0.6 }, { p: 0, s: 4470, x: -4.6 }, { p: 0, s: 4960, x: 4.6 }, { p: 0, s: 5470, x: 3.8 },
];
// soft = goes flying and costs a little speed; hard = a wall
export const BLOCKS = [
  { p: 1, s: 96, x: 2.6, w: 1.6, l: 2.2, soft: true, kind: 'stall' }, { p: 1, s: 128, x: -2.5, w: 1.6, l: 2.2, soft: true, kind: 'stall' },
  { p: 1, s: 196, x: -2.6, w: 1.4, l: 1.6, soft: true, kind: 'crates' }, { p: 1, s: 232, x: 2.6, w: 1.6, l: 2.2, soft: true, kind: 'stall' },
  { p: 2, s: 118, x: -2.7, w: 2.5, l: 6.2, soft: false, kind: 'container' }, { p: 2, s: 176, x: 2.75, w: 2.5, l: 6.2, soft: false, kind: 'container' },
  { p: 2, s: 292, x: -2.7, w: 1.6, l: 1.6, soft: true, kind: 'crates' }, { p: 2, s: 330, x: 2.6, w: 1.6, l: 1.6, soft: true, kind: 'crates' },
];
// parked cruisers: pass one flat out and it comes after you
export const POLICE_POSTS = [{ s: 980, x: 1 }, { s: 3900, x: -1 }, { s: 4700, x: 1 }];

// a dozen points of coast: the bay the bridge crosses (east, south)
export const waterPoly = [[-1600, 420], [60, 300], [150, 560], [120, 760], [-10, 900], [-120, 930], [-262, 1012], [-160, 1090], [120, 1110], [260, 1105], [320, 1040], [420, 960], [560, 1010], [900, 1020], [1100, 1500], [-1600, 1500]];
export const LOOKOUT = { x: -330, z: -70, y: 33, h: 172 * RAD };
