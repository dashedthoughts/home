// The cat: one skin over a small skeleton, drawn like the people. It places its paws one at a time, tips its tail up when
// it is pleased, folds itself down to sit and stretches out long over a jump. +z is ahead; lengths in world units.
import { Mesh, lock, KIND } from './figure.js';
const mix = (a, b, t) => a + (b - a) * t, clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); }, sin = Math.sin, cos = Math.cos;
const PEL = 0, CHE = 1, NEC = 2, HEA = 3, LEG = [4, 7, 10, 13], TAIL = 16, EARL = 21, EARR = 22, N = 24;
// where the joints are when it stands: front left, front right, hind left, hind right
const RJ = []; RJ[PEL] = [0, 0.44, -0.2]; RJ[CHE] = [0, 0.45, 0.14]; RJ[NEC] = [0, 0.49, 0.27]; RJ[HEA] = [0, 0.585, 0.35];
const FR = [[0.45, 0.22], [0.27, 0.155], [0.055, 0.2]], HR = [[0.43, -0.24], [0.27, -0.13], [0.15, -0.33]], LX = [0.075, -0.075, 0.08, -0.08];
for (let l = 0; l < 4; l++) for (let j = 0; j < 3; j++) { const q = (l < 2 ? FR : HR)[j]; RJ[LEG[l] + j] = [LX[l], q[0], q[1]]; }
const TS = 0.115; for (let i = 0; i < 5; i++) RJ[TAIL + i] = [0, 0.475, -0.34 - i * TS];
RJ[EARL] = [0.065, 0.7, 0.35]; RJ[EARR] = [-0.065, 0.7, 0.35]; RJ[23] = [0, 0, 0];

export function buildCat(c = {}) {
  const m = new Mesh(), col = c.color || '#b9763f', white = c.white || '#e9dfcd', dark = c.dark || '#8a4f27', S = 16;
  const loop = (z, y, rx, up, dn, x = 0) => { const row = []; for (let s = 0; s < S; s++) { const a = s / S * Math.PI * 2; const sn = sin(a), cs = cos(a); row.push([x + rx * sn, y + (cs > 0 ? up : dn) * cs, z]); } return row; };
  // body: rump, waist, ribs, shoulders, neck
  const B = [[-0.36, 0.455, 0.03, 0.03, 0.04], [-0.34, 0.45, 0.075, 0.07, 0.09], [-0.28, 0.445, 0.105, 0.095, 0.12], [-0.18, 0.44, 0.112, 0.095, 0.115], [-0.06, 0.435, 0.104, 0.085, 0.1], [0.06, 0.435, 0.112, 0.085, 0.12], [0.16, 0.44, 0.112, 0.09, 0.135], [0.23, 0.462, 0.1, 0.085, 0.13], [0.29, 0.5, 0.08, 0.075, 0.105], [0.33, 0.545, 0.07, 0.065, 0.085], [0.36, 0.575, 0.062, 0.05, 0.07]];
  const band = (z, k) => 0.5 + 0.5 * sin(z * 46 + k);
  m.grid(B.map((b) => loop(...b)), { color: col, kind: 0, flip: true, cap0: 0.01, bone: (r, s, q) => (q[2] < 0.2 ? [PEL, CHE, smooth(-0.16, 0.12, q[2])] : [CHE, NEC, smooth(0.2, 0.33, q[2])]), uv: (v, u) => [0.01 + u * 0.98, 0.01 + v * 0.48] }); void band;
  // head: a round skull, cheeks, a short muzzle
  const H = [[0.262, 0.6, 0.03, 0.03, 0.03], [0.275, 0.603, 0.075, 0.075, 0.06], [0.31, 0.608, 0.108, 0.1, 0.088], [0.35, 0.61, 0.122, 0.102, 0.095], [0.39, 0.605, 0.12, 0.088, 0.092], [0.42, 0.592, 0.1, 0.066, 0.08], [0.445, 0.578, 0.062, 0.04, 0.056], [0.468, 0.572, 0.045, 0.03, 0.042], [0.482, 0.572, 0.022, 0.018, 0.022]];
  m.grid(H.map((b) => loop(...b)), { color: col, kind: 0, flip: true, cap0: 0.004, cap1: 0.004, bone: () => [HEA, NEC, 0], uv: (v, u, q) => (q[2] < 0.33 ? null : [0.5 + q[0] / 0.27, 0.75 - (q[1] - 0.6) / 0.27 * 0.5]) });
  for (const [s, b] of [[1, EARL], [-1, EARR]]) { const e = [[0, 1], [0.5, 0.66], [1, 0.04]].map(([t, w]) => { const row = []; for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; row.push([s * (0.068 + t * 0.022) + sin(a) * 0.044 * w, 0.675 + t * 0.08, 0.345 + cos(a) * 0.02 * w]); } return row; }); m.grid(e, { color: col, kind: 0, bone: () => [HEA, b, 0.6] }); lock(m, [[s * 0.07, 0.69, 0.362], [s * 0.078, 0.72, 0.36], [s * 0.086, 0.75, 0.352]], 0.022, { color: '#c98f80', kind: 0, ink: 0, th: 0.3, root: 0.8, bone: () => [HEA, b, 0.6], out: () => [0, 0, 1] }); }
  // eyes and nose stand on the surface so that they hold at any distance
  const dot = (x, y, z, r, h, cl, kind, o) => { const rows = [1, 0.7, 0.02].map((w, r2) => { const row = []; for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2; row.push([x + sin(a) * r * w + o * r2 * 0.004, y + cos(a) * h * w, z + r2 * 0.006 - Math.abs(sin(a)) * 0.004]); } return row; }); m.grid(rows, { color: cl, kind, ink: 0, flip: true, bone: () => [HEA, NEC, 0], normal: () => [0, 0.3, 1] }); };
  for (const s of [1, -1]) { dot(s * 0.05, 0.622, 0.424, 0.027, 0.023, '#1a1216', KIND.gloss, s); dot(s * 0.05, 0.622, 0.431, 0.021, 0.018, '#c9a83c', KIND.gloss, s); dot(s * 0.049, 0.622, 0.438, 0.006, 0.0145, '#120c12', 0, s); }
  dot(0, 0.583, 0.483, 0.012, 0.008, '#a85a52', KIND.gloss, 0);
  for (const s of [1, -1]) for (const k of [-1, 0, 1]) lock(m, [[s * 0.03, 0.566 + k * 0.006, 0.462], [s * 0.1, 0.568 + k * 0.018, 0.46], [s * 0.17, 0.56 + k * 0.032, 0.43]], 0.0028, { color: '#f0ebe2', kind: 0, ink: 0, th: 1, seg: 3, n: 3, bone: () => [HEA, NEC, 0], out: () => [0, 1, 0] });
  // legs
  for (let l = 0; l < 4; l++) {
    const hind = l > 1, x = LX[l], j = LEG[l], s = Math.sign(x);
    const P = hind ? [[0.49, -0.24, 0.05, 0.075], [0.42, -0.23, 0.062, 0.105], [0.34, -0.19, 0.056, 0.085], [0.27, -0.165, 0.045, 0.058], [0.2, -0.26, 0.032, 0.04], [0.15, -0.325, 0.027, 0.032], [0.09, -0.305, 0.026, 0.029], [0.045, -0.275, 0.034, 0.045]] : [[0.5, 0.2, 0.04, 0.055], [0.43, 0.2, 0.05, 0.075], [0.34, 0.18, 0.044, 0.056], [0.27, 0.165, 0.037, 0.045], [0.18, 0.18, 0.031, 0.034], [0.09, 0.197, 0.028, 0.029], [0.05, 0.208, 0.035, 0.042]];
    const paw = P[P.length - 1]; const rows = [...P, [0.012, paw[1] + 0.012, 0.04, 0.054]].map(([y, z, rx, rz]) => { const row = []; for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2; row.push([x * 1.03 + rx * sin(a), y, z + rz * cos(a)]); } return row; });
    const kY = hind ? 0.27 : 0.27, aY = hind ? 0.15 : 0.055; void s;
    m.grid(rows.reverse(), { color: col, kind: 0, cap0: 0.005, bone: (r, i, q) => (q[1] > (kY + aY) / 2 + 0.02 ? [j + 1, j, smooth(kY - 0.045, kY + 0.045, q[1])] : [j + 2, j + 1, smooth(aY - 0.025, aY + 0.03, q[1])]), shade: null, uv: (v) => (v < 0.3 && (l === 0 || l === 1 || l === 3) ? [0.97, 0.985] : null) });
  }
  // tail
  const tr = []; for (let i = 0; i <= 15; i++) { const t = i / 15, z = -0.33 - t * TS * 5, r = mix(0.034, 0.027, t) * (i === 15 ? 0.45 : 1); const row = []; for (let s = 0; s < 8; s++) { const a = s / 8 * Math.PI * 2; row.push([r * sin(a), 0.475 + r * cos(a), z]); } tr.push(row); }
  m.grid(tr, { color: col, kind: 0, cap1: 0.008, shade: (r) => (r > 12 || r % 4 === 2 ? 0.62 : 1), bone: (r, s, q) => { const t = clamp((-0.34 - q[2]) / TS, 0, 4.999), i = Math.min(4, Math.floor(t)), f = t - i; return f < 0.5 ? [TAIL + i, i ? TAIL + i - 1 : PEL, 0.5 - f] : [TAIL + i, Math.min(20, TAIL + i + 1), f - 0.5]; } });
  void white; void dark;
  return m.out();
}
// its coat: a tabby back, a white bib and muzzle. Upper half: body unrolled; lower half: the face from ahead
export function catSheet(c = {}) {
  const el = document.createElement('canvas'); el.width = el.height = 256; const x = el.getContext('2d'), dark = c.dark || '#7d451f', white = c.white || '#e9dfcd';
  // u 0 and 1 are the spine, .5 the belly
  x.fillStyle = white; x.beginPath(); x.ellipse(128, 118, 46, 34, 0, 0, 7); x.fill(); x.fillRect(112, 40, 32, 84);
  x.fillStyle = dark; for (let i = 0; i < 9; i++) { const y = 8 + i * 12.5, w = 4 + (i % 3) * 1.5; for (const s of [0, 1]) { x.beginPath(); const e = s ? 256 : 0, k = s ? -1 : 1; x.moveTo(e, y); x.quadraticCurveTo(e + k * 40, y + 3, e + k * (66 + (i * 13) % 22), y + 9); x.quadraticCurveTo(e + k * 38, y + w + 5, e, y + w); x.fill(); } }
  const F = (a, b) => [128 + a / 0.27 * 256, 192 - (b - 0.6) / 0.27 * 128 + 0];
  x.fillStyle = white; x.beginPath(); let p = F(0, 0.56); x.ellipse(p[0], p[1], 62, 21, 0, 0, 7); x.fill(); x.beginPath(); p = F(0, 0.6); x.moveTo(p[0] - 18, p[1] + 6); x.lineTo(p[0], p[1] - 26); x.lineTo(p[0] + 18, p[1] + 6); x.fill();
  x.strokeStyle = dark; x.lineWidth = 6; for (const a of [-0.045, -0.015, 0.015, 0.045]) { const q = F(a, 0.655), r = F(a * 1.2, 0.71); x.beginPath(); x.moveTo(q[0], q[1]); x.lineTo(r[0], r[1]); x.stroke(); } for (const s of [1, -1]) for (const b of [0.6, 0.58]) { const q = F(s * 0.085, b), r = F(s * 0.125, b + 0.008); x.lineWidth = 4; x.beginPath(); x.moveTo(...q); x.lineTo(...r); x.stroke(); }
  x.fillStyle = white; x.fillRect(240, 246, 16, 10); return el;
}
// two bones in the plane of the leg: hip (y, z), ankle (y, z); bend +1: the joint goes ahead
function knee(h, a, l1, l2, bend) { let dy = a[0] - h[0], dz = a[1] - h[1], d = Math.hypot(dy, dz) || 1e-4; const D = Math.min(d, (l1 + l2) * 0.998), e = (l1 * l1 - l2 * l2 + D * D) / (2 * D), g = Math.sqrt(Math.max(0, l1 * l1 - e * e)); dy /= d; dz /= d; return [h[0] + dy * e + dz * g * bend, h[1] + dz * e - dy * g * bend, h[0] + dy * D, h[1] + dz * D]; }
export class CatActor {
  constructor() { this.m = new Float32Array(N * 12); this.g = 0; this.sit = 1; this.air = 0; this.t = 0; this.held = -1; this.head = [0, 0]; this.look = [0, 0]; this.lookT = 1; this.tail = Array.from({ length: 5 }, () => [0, 0]); this.v = 0; this.x = null; this.z = 0; }
  // set bone b: joint at (x, y, z), pitched by a (nose up +), turned by w
  put(b, x, y, z, a, w = 0) { const j = RJ[b], ca = cos(a), sa = sin(a), cw = cos(w), sw = sin(w), m = this.m, i = b * 12, R = [cw, -sw * sa, sw * ca, 0, ca, sa, -sw, -cw * sa, cw * ca], P = [x, y, z]; for (let r = 0; r < 3; r++) { m[i + r * 4] = R[r * 3]; m[i + r * 4 + 1] = R[r * 3 + 1]; m[i + r * 4 + 2] = R[r * 3 + 2]; m[i + r * 4 + 3] = P[r] - (R[r * 3] * j[0] + R[r * 3 + 1] * j[1] + R[r * 3 + 2] * j[2]); } return R; }
  step(dt, q, S = 1) { // q: { x, z, y, yaw, state, hop, look: [yaw, pitch] }
    this.t += dt; const mv = this.x === null ? 0 : Math.hypot(q.x - this.x, q.z - this.z) / S; this.x = q.x; this.z = q.z; const walking = q.state === 'walk';
    this.v += ((walking ? 1 : 0) - this.v) * Math.min(1, dt * 7); this.g = (this.g + Math.min(mv, 0.2) / 0.62) % 1; this.sit += ((q.state === 'sit' ? 1 : 0) - this.sit) * Math.min(1, dt * 5); this.air += ((q.state === 'hop' ? 1 : 0) - this.air) * Math.min(1, dt * 14);
    this.lookT -= dt; if (this.lookT < 0) { this.lookT = 1.2 + ((this.t * 7.13) % 1) * 3.2; const r = sin(this.t * 91.7); this.look = q.look || [r * 0.8 * (walking ? 0.3 : 1), sin(this.t * 37.1) * 0.25]; } for (let i = 0; i < 2; i++) this.head[i] += (this.look[i] - this.head[i]) * Math.min(1, dt * 7);
    const K = smooth(0, 1, this.sit) * (1 - this.air), W = this.v * (1 - this.air), A = this.air, k = clamp(q.hop || 0), g = this.g * Math.PI * 2, wait = q.state === 'hop' && (q.hop || 0) < 0 ? 1 : 0, br = sin(this.t * 1.9) * 0.004;
    // the trunk: hips, and the chest at the far end of the back
    const arc = A * (1 - wait), pit = mix(sin(g * 2) * 0.03 * W, 0.9, K) + arc * mix(0.55, -0.6, k), crouch = wait * 0.13;
    const py = mix(0.44 + sin(g * 2 + 1) * 0.008 * W, 0.165, K) - crouch, pz = mix(-0.2, -0.13, K), Lb = 0.34 * (1 + 0.14 * arc - 0.02 * K), cy = py + sin(pit) * Lb + 0.01 * (1 - K) + br, cz = pz + cos(pit) * Lb, cp = mix(pit * 0.8, 0.95, K);
    this.put(PEL, 0, py, pz, pit * mix(1, 0.72, K)); const rc = this.put(CHE, 0, cy, cz, cp), from = (R, P, o) => [P[0] + R[0] * o[0] + R[1] * o[1] + R[2] * o[2], P[1] + R[3] * o[0] + R[4] * o[1] + R[5] * o[2], P[2] + R[6] * o[0] + R[7] * o[1] + R[8] * o[2]];
    const nk = from(rc, [0, cy, cz], [0, 0.04, 0.13]), np = mix(0.1 - 0.12 * W, 0.62, K), rn = this.put(NEC, ...nk, np, this.head[0] * 0.35), hp = from(rn, nk, [0, 0.095, 0.08]); hp[1] += sin(g * 2) * 0.006 * W;
    const rh = this.put(HEA, ...hp, this.head[1] * (0.4 + 0.6 * K) - 0.06 + arc * 0.1, this.head[0]); for (const [b, s] of [[EARL, 1], [EARR, -1]]) { const e = from(rh, hp, [s * 0.065, 0.115, 0]); this.put(b, ...e, this.head[1] - (sin(this.t * 3.1 + s * 2) > 0.97 ? 0.35 : 0), this.head[0]); }
    // legs: lateral walk, hind then front on the same side
    for (let l = 0; l < 4; l++) {
      const hind = l > 1, x = LX[l], root = hind ? [py - 0.01 + (hind ? sin(pit) * -0.04 : 0), pz - 0.04 * cos(pit)] : null, sh = from(rc, [0, cy, cz], [0, -0.07 * K, 0.08 - 0.05 * K]), H = hind ? root : [sh[1], sh[2]];
      const ph = (this.g + [0.25, 0.75, 0, 0.5][l]) % 1, stance = 0.66, st = ph < stance ? mix(0.5, -0.5, ph / stance) : mix(-0.5, 0.5, smooth(0, 1, (ph - stance) / (1 - stance))), up = ph < stance ? 0 : sin((ph - stance) / (1 - stance) * Math.PI);
      let fz = (hind ? -0.27 : 0.2) + st * 0.36 * W, fy = up * 0.075 * W, pa = up * (hind ? -0.5 : -0.9) * W - (hind ? Math.max(0, -st - 0.2) * 0.8 * W : 0);
      if (K > 0) { fz = mix(fz, hind ? 0.02 : 0.2, K); fy = mix(fy, 0, K); pa = mix(pa, hind ? 1.15 : 0, K); }
      if (arc > 0) { const F = hind ? [mix(-0.2, 0.05, smooth(0.45, 1, k)), mix(-0.55, 0.05, smooth(0.5, 1, k))] : [mix(0.38, -0.08, smooth(0.3, 1, k)), mix(0.42, 0.32, k)]; fy = mix(fy, hind ? F[0] + 0.1 : F[0], arc); fz = mix(fz, F[1], arc); pa = mix(pa, hind ? -1.0 * (1 - k) : -0.7 * (1 - k), arc); }
      // paw to ankle
      const o = hind ? [0.15, -0.06] : [0.055, 0], az = fz + o[1] * cos(pa) - o[0] * sin(pa) * -1 * -1, ay = fy + o[0] * cos(pa) + o[1] * sin(pa);
      const l1 = hind ? 0.195 : 0.192, l2 = hind ? 0.234 : 0.22, R = knee(H, [ay, az], l1, l2, hind ? 1 : -1), rest = (hind ? HR : FR), ang = (a, b) => Math.atan2(a[0] - b[0], a[1] - b[1]), a1 = ang([R[0], R[1]], H) - ang(rest[1], rest[0]), a2 = ang([R[2], R[3]], [R[0], R[1]]) - ang(rest[2], rest[1]);
      const xo = x * mix(1, hind ? 1.25 : 0.62, K); this.put(LEG[l], xo, H[0], H[1], a1); this.put(LEG[l] + 1, xo, R[0], R[1], a2); this.put(LEG[l] + 2, xo, R[2], R[3], pa);
    }
    // the tail, on twos: up with a curl when it walks, round the paws when it sits
    const fr = Math.floor(this.t * 12); const TJ = this.tail; if (fr !== this.held) { this.held = fr; for (let i = 0; i < 5; i++) { const w = this.t * (1.5 + W * 1.6) - i * 0.55, up = [-0.75, -0.35, -0.15, 0.25, 0.5][i] * W + (1 - W) * [0.5, 0.35, -0.2, -0.4, -0.35][i]; const aim = [mix(up, i === 0 ? 0.35 : 0, K) * (1 - A) + A * (0.15 + k * 0.25), mix(sin(w) * (0.1 + 0.12 * i) * 0.6, [0.65, 0.75, 0.7, 0.55, 0.4 + sin(w) * 0.5][i], K)]; for (let c = 0; c < 2; c++) TJ[i][c] += (aim[c] - TJ[i][c]) * 0.45; } }
    const rp = [1, 0, 0, 0, cos(pit), sin(pit), 0, -sin(pit), cos(pit)]; let T = from(rp, [0, py, pz], [0, 0.035, -0.14]), a = pit * (1 - K), y = 0; T[1] = Math.max(T[1], 0.04); for (let i = 0; i < 5; i++) { a += TJ[i][0]; y += TJ[i][1]; if (K > 0.5) { const low = (T[1] - 0.035) / TS; a = Math.min(a, Math.asin(clamp(low, -1, 1))); } const R = this.put(TAIL + i, ...T, a, y); T = from(R, T, [0, 0, -TS]); }
    this.put(23, 0, 0, 0, 0); return this.m;
  }
}
