// KAZE: where the great strokes go. Every stroke's path, its brush and its hand, in numbers only. No page is touched here: the game reads
// it, and so does the painter who works in a room of his own (mix.worker.js).
import { clamp, lerp, rng } from './brush.js';

const WHITE = [247, 242, 230];
export const path = (...p) => { // a smooth line through points
  const n = p.length - 1; return (u) => { const s = clamp(u, 0, 1) * n, i = Math.min(n - 1, s | 0), t = s - i, a = p[Math.max(0, i - 1)], b = p[i], c = p[i + 1], d = p[Math.min(n, i + 2)], q = (k) => 0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t * t * t); return [q(0), q(1)]; };
};
export const ring = (x, y, rx, ry, a0, a1, tilt = 0) => (u) => { const a = lerp(a0, a1, u), X = Math.cos(a) * rx * (1 - 0.1 * u), Y = Math.sin(a) * ry * (1 - 0.1 * u); return [x + X * Math.cos(tilt) - Y * Math.sin(tilt), y + X * Math.sin(tilt) + Y * Math.cos(tilt)]; };
// how the hand moves: `lean` presses hard and lets go, `whip` is fast in the middle
export const lean = (a = 0.55, k = 2.2) => (u) => Math.min(1.05, 0.78 + u * 3.5) * (1 - a * Math.pow(u, k));
export const whip = (hi = 1.1, at = 0.72) => (u) => 0.22 + hi * Math.sin(Math.PI * Math.min(1, u * at + 0.02));

// the thin second mark hangs from the point of his weapon: [pivot x, y, radius, from, to] in the pose's own units, or a dry thrust [x, y, length]
const TIP = { fall: [15, 50, 112, 0.75, -0.5], rise: [0, 50, 104, 0.3, 1.6], level: [2, 48, 122, -0.75, 0.2], split: [12, 45, 126, 0.75, -0.5], spear: [130, 50, 70], leap: [22, 50, 116, 1.0, -0.4], fans: [12, 48, 82, 0.0, 1.2], fans2: [22, 47, 62, 1.2, -0.3], fin_sword: [8, 34, 118, 0.95, 0.06], fin_split: [12, 45, 126, 0.75, -0.5], fin_spear: [130, 50, 70], fin_fans: [12, 48, 82, 0.0, 1.2] };
export const PICTURES = {
  // ---- the road, by weapon
  sword_fall: { arm: 'sword', pose: 'fall', L: { ren: [-262, 398, 5.97], foe: [560, 385, 5.46], line: [[-600, -470], [-500, -120], [-140, 190], [330, 268], [760, 150]], W: 308, hit: [470, -110] },
    P: { ren: [-84, 500, 3.96], foe: [130, 10, 3.89], line: [[-250, -520], [-240, -260], [-60, 60], [150, 210], [330, 190]], W: 217, hit: [110, -180] }, wet: -1 },
  sword_level: { arm: 'sword', pose: 'level', fin: 1, L: { ren: [-336, 410, 6.1], foe: [482, 410, 5.59], line: [[-860, 40], [-420, 150], [120, 40], [520, -110], [860, -290]], W: 285, hit: [426, -90] },
    P: { ren: [-70, 515, 3.83], foe: [110, 0, 3.89], line: [[-330, 300], [-180, 250], [30, 60], [170, -200], [280, -500]], W: 205, hit: [90, -210] }, wet: 1 },
  sword_rise: { arm: 'sword', pose: 'rise', L: { ren: [-213, 425, 5.33], foe: [482, 420, 5.59], line: [[-720, 330], [-330, 392], [110, 250], [420, -80], [560, -480]], W: 319, hit: [403, -50] },
    P: { ren: [-90, 535, 3.70], foe: [130, 100, 3.76], line: [[-320, 470], [-140, 500], [90, 330], [190, -40], [180, -560]], W: 217, hit: [100, -140] }, wet: -1 },
  split: { arm: 'split', pose: 'split', fin: 1, L: { ren: [-280, 425, 6.6], foe: [627, 410, 5.59], line: [[330, -560], [300, -200], [262, 120], [240, 330]], W: 456, hit: [560, -70], pool: 74, heavy: 1 },
    P: { ren: [-90, 550, 4.09], foe: [140, 80, 3.89], line: [[70, -760], [40, -380], [20, 60], [30, 330]], W: 308, hit: [140, -130], pool: 44, heavy: 1 }, wet: 1 },
  spear: { arm: 'spear', pose: 'spear', fin: 1, L: { ren: [-370, 410, 5.97], foe: [582, 400, 5.59], line: [[-900, 96], [-300, 60], [300, -20], [900, -128]], W: 245, hit: [526, -140], straight: 1 },
    P: { ren: [-90, 525, 3.43], foe: [130, -20, 3.89], line: [[-300, 560], [-120, 230], [60, -120], [250, -560]], W: 188, hit: [110, -220], straight: 1 }, wet: -1 },
  spear_leap: { arm: 'spear', pose: 'leap', L: { ren: [-269, 410, 5.97], foe: [560, 410, 5.59], line: [[-690, 330], [-720, -120], [-300, -390], [260, -240], [520, 330]], W: 228, hit: [493, -110] },
    P: { ren: [-90, 535, 3.43], foe: [140, 220, 3.76], line: [[-250, 330], [-280, -140], [-90, -430], [130, -300], [190, 160]], W: 171, hit: [120, -10] }, wet: 1 },
  fans: { arm: 'fans', pose: 'fans', fin: 1, L: { ren: [-146, 425, 5.71], foe: [627, 410, 5.59], ring: [-120, 20, 500, 372, 2.5, 7.75, -0.08], W: 217, hit: [571, -70] },
    P: { ren: [-40, 475, 3.70], foe: [130, -130, 3.50], ring: [-6, 160, 262, 400, 2.3, 7.2, 0.06], W: 148, hit: [110, -330] }, wet: 1 },
  fans_wave: { arm: 'fans', pose: 'fans2', L: { ren: [-280, 425, 6.22], foe: [560, 410, 5.59], line: [[-820, -260], [-470, -370], [-170, -90], [150, 210], [500, 120], [830, -230]], W: 251, hit: [504, -80] },
    P: { ren: [-60, 525, 3.70], foe: [120, 10, 3.76], line: [[330, -600], [40, -470], [-130, -210], [-20, 80], [170, 290], [330, 420]], W: 171, hit: [100, -200] }, wet: -1 },
  // ---- the masters
  gonroku: { boss: 'gonroku', pose: 'fall', L: { ren: [-370, 425, 6.22], foe: [526, 410, 5.97], line: [[250, -620], [205, -330], [175, -60], [140, 190]], W: 370, hit: [470, -120], cleft: 1, heavy: 1 },
    P: { ren: [-80, 560, 3.83], foe: [120, 50, 3.89], line: [[-150, -780], [-190, -400], [-212, -20], [-226, 400]], W: 200, hit: [90, -170], cleft: 1, heavy: 1 }, wet: 1 },
  ono: { boss: 'ono', pose: 'fall', L: { ren: [-403, 360, 5.84], foe: [470, 350, 5.84], line: [[-900, -110], [-600, -340], [-170, -380], [40, -150], [80, 160], [40, 430]], W: 270, hit: [414, -110] },
    P: { ren: [-90, 425, 3.56], foe: [130, -80, 3.76], line: [[-300, -700], [-215, -420], [-205, -110], [-40, 90], [400, 96]], W: 170, hit: [100, -270] }, wet: -1 },
  shizu: { boss: 'shizu', pose: 'level', L: { ren: [-347, 425, 5.71], foe: [414, 425, 5.84], line: [[-660, 440], [-640, 20], [-480, -330], [0, -395], [500, -330], [650, 10], [640, 380]], W: 205, hit: [370, -50] },
    P: { ren: [-90, 525, 3.43], foe: [110, 100, 3.50], line: [[-245, 580], [-262, 60], [-215, -330], [0, -450], [215, -330], [258, 60], [240, 520]], W: 128, hit: [80, -100] }, wet: 1 },
  hyoe: { boss: 'hyoe', pose: 'rise', L: { ren: [-448, 425, 5.84], foe: [448, 420, 5.71], line: [[-60, -640], [130, -430], [-60, -200], [-150, 30], [-20, 260]], W: 380, hit: [392, -80], bleed: 0.12, heavy: 1 },
    P: { ren: [-100, 560, 3.56], foe: [110, 130, 3.63], line: [[150, -800], [160, -610], [-20, -430], [-170, -260], [-70, -40]], W: 215, hit: [70, -100], bleed: 0.12, heavy: 1 }, wet: -1 },
  sotetsu: { boss: 'sotetsu', ran: 1, L: { foe: [482, 350, 5.59], line: [[300, 300], [-60, 296], [-480, 318], [-900, 300]], W: 171, hit: null, straight: 1 },
    P: { foe: [100, 200, 4.4], line: [[190, 250], [70, 330], [-110, 420], [-340, 470]], W: 190, hit: null, straight: 1 }, wet: 1 },
};

// where he stands: a finishing clip reaches further than the moves it replaces, so he starts further back
export const renAt = (G, key, V) => G.ren && (/^fin_/.test(key || '') ? [G.ren[0] - (V.port ? 22 : 70), G.ren[1], G.ren[2]] : G.ren);

// everything the brush needs to know, in pixels of its own sheet
export function dip(id, V, seed, pose) {
  const D = PICTURES[id], G = V.port ? D.P : D.L, px = Math.min(1, Math.sqrt((V.small ? 460e3 : 900e3) / (V.hw * V.hh * 4))) * Math.min(1, V.u * 1.15), w = Math.ceil(V.hw * 2 * px), h = Math.ceil(V.hh * 2 * px), R = rng(seed * 7 + 5), at = (P) => (u) => { const q = P(u); return [(q[0] + V.hw) * px, (q[1] + V.hh) * px]; };
  const jig = (q) => q.map(([x, y], i) => (i ? [x + (R() - 0.5) * 34, y + (R() - 0.5) * 26] : [x, y])), P = G.ring ? ring(...G.ring) : path(...jig(G.line)), unit = Math.min(1, (V.port ? V.hh / 671 : V.hw / 800)); void unit;
  const lines = [{ P: at(P), W: G.W * px * (0.94 + 0.12 * R()), load: G.heavy ? 1.3 : G.stalks ? 0.98 : 1.08, thirst: G.heavy ? 0.8 : G.stalks ? 1.15 : 0.95, press: G.straight ? lean(0.62, 1.4) : G.heavy ? lean(0.3, 3) : lean(), speed: G.straight ? whip(1.25, 0.86) : G.heavy ? whip(0.8, 0.7) : whip(), damp: (u) => 1 - 0.85 * Math.pow(u, 0.8), wet: D.wet, split: G.stalks ? 1.12 : 1, frayed: G.heavy ? 0.12 : 0.24, cleft: G.cleft ? (u) => 0.16 * Math.pow(clamp((u - 0.18) / 0.8, 0, 1), 1.3) - 0.02 : null, seed, from: 0, to: 0.8, pool: G.pool ? { r: G.pool * px, a: 0.03, k: 2.3 } : null }];
  const R0 = renAt(G, pose, V), tp = R0 && !D.boss && TIP[pose]; /* (a master's end is one shape and no second mark) */ if (tp) lines.push({ P: at((u) => { const [X, Y, r, a, b] = tp, q = b == null ? [X + r * u, Y + 4 * u] : [X + Math.cos(lerp(a, b, u)) * r * (1 + 0.05 * u), Y + Math.sin(lerp(a, b, u)) * r]; return [R0[0] + q[0] * R0[2], R0[1] - q[1] * R0[2]]; }), W: (V.port ? 28 : 42) * px, load: 0.62, press: (u) => 1.04 - 0.4 * u, speed: () => 0.8, seed: seed + 71, from: 0.82, to: 0.95, frayed: 0.4 });
  const drops = [], p1 = P(0.62), p2 = P(0.72), dx = p2[0] - p1[0], dy = p2[1] - p1[1], l = Math.hypot(dx, dy) || 1, k = V.port ? 0.72 : 1, drop = (x, y, r, t, red) => drops.push([(x + V.hw) * px, (y + V.hh) * px, Math.max(1.1, r * px), t, red]);
  if (!D.boss) for (let i = 0; i < 6; i++) { const q = P(0.5 + 0.4 * R()), o = (R() < 0.5 ? -1 : 1) * (G.W * 0.5 + 30 + 110 * R()) * k; drop(q[0] - dy / l * o, q[1] + dx / l * o, (i ? 2.5 + 8 * R() * R() : 13) * k, 0.88 + 0.1 * R()); }
  let red = null; if (G.hit) { // the only red: one short dry thread, and what it let go of. It has a sheet of its own, because it is on him and goes where he goes
    const L = 170 * k, a = clamp(Math.atan2(dy, dx) * 0.6 - 0.35, -1.1, 0.1), S = Math.ceil(L * 2.6 * px) * 2, lines = [], drops = [], hx = 0, hy = 0, at = (P) => (u) => { const q = P(u); return [q[0] * px + S * 0.3, q[1] * px + S * 0.62]; }, drop = (x, y, r, t) => drops.push([x * px + S * 0.3, y * px + S * 0.62, Math.max(1.1, r * px), t, 1]); red = { w: S, h: S, lines, drops, bleed: 0.01, px };
    lines.push({ P: at(path([hx, hy], [hx + Math.cos(a) * L * 0.5, hy + Math.sin(a) * L * 0.5 - 34 * k], [hx + Math.cos(a) * L, hy + Math.sin(a) * L + 6 * k])), W: 26 * k * px, load: 0.95, press: (u) => 1.05 - 0.7 * u, speed: () => 0.7, seed: seed + 133, red: 1, from: 0, to: 1, frayed: 0.7 });
    for (let i = 0; i < 6; i++) { const q = (1.05 + 0.75 * R()) * L, b = a + (R() - 0.5) * 0.5; drop(hx + Math.cos(b) * q, hy + Math.sin(b) * q + 20 * R(), (2 + 6 * R() * R()) * k, 0.9 + 0.09 * R()); } }
  return { w, h, lines, drops, bleed: G.bleed || 0.095, red };
}

// ---------- the master changes stance (shift.js) ----------
// the one great stroke of the last shot, always clear of the two men: between them, or over their heads
const GRAND = {
  gonroku: { L: [[300, -560], [170, -300], [40, 0], [-60, 250], [-120, 430]], P: [[190, -760], [90, -420], [0, -40], [-40, 330]], W: [250, 150], heavy: 1 },
  ono: { L: [[-930, -170], [-560, -322], [-60, -372], [470, -330], [930, -150]], P: [[-340, -330], [-190, -470], [20, -512], [210, -450], [340, -290]], W: [150, 120] },
  shizu: { L: [[26, -560], [8, -240], [-6, 60], [4, 400]], P: [[20, -760], [6, -360], [-6, 0], [0, 370]], W: [170, 110], straight: 1 },
  hyoe: { L: [[90, 450], [-30, 200], [96, -90], [-30, -340], [60, -560]], P: [[60, 150], [-6, -10], [50, -200], [-30, -470], [30, -760]], W: [165, 110], heavy: 1 },
  sotetsu: { ring: [[0, -120, 292, 272, 2.5, 8.5, -0.08], [0, -250, 226, 232, 2.5, 8.5, 0.06]], W: [92, 66] },
};
const spec = (V, q, line, W, o = {}) => { const px = q * Math.min(1, Math.sqrt((V.small ? 420e3 : 1100e3) / (V.hw * V.hh * 4))) * Math.min(1, V.u * 1.15), w = Math.ceil(V.hw * 2 * px), h = Math.ceil(V.hh * 2 * px), P = line.length === 7 && !line[0].length ? ring(...line) : path(...line), sx = V.port ? 1 : V.hw / 800;
  return { w, h, bleed: o.bleed || 0.06, col: o.col, lines: [{ P: (u) => { const p = P(u); return [(p[0] * (o.fix ? 1 : sx) + V.hw) * px, (p[1] + V.hh) * px]; }, W: W * px, load: o.load || 1.08, thirst: o.thirst || 0.95, press: o.straight ? lean(0.62, 1.4) : o.heavy ? lean(0.3, 3) : o.flat ? (u) => 1.02 - 0.12 * u : lean(), speed: o.straight ? whip(1.25, 0.86) : whip(), wet: o.wet || 0, split: o.split || 1, frayed: 0.26, seed: o.seed || 5, from: 0, to: 1 }] }; };
// how the exchange is cut: seconds a picture is held, and whether it is night in it
export const EDIT = { gonroku: [[0.9, 1], [0.85, 0]], ono: [[0.35, 1], [0.35, 0], [1.05, 0]], shizu: [[0.4, 0], [0.4, 0], [0.95, 0]], hyoe: [[1.75, 1]], sotetsu: [] };
export function shiftSpecs(boss, V) {
  const G = GRAND[boss], p = V.port ? 1 : 0, E = EDIT[boss], jobs = {};
  jobs.grand = spec(V, 1, G.ring ? G.ring[p] : p ? G.P : G.L, G.W[p], { heavy: G.heavy, straight: G.straight, load: G.ring ? 1.25 : 1.1, bleed: 0.02, seed: 31, fix: 1 });
  if (E.some((e) => !e[1])) jobs.cut = spec(V, 0.8, p ? [[-330, -430], [-120, -330], [120, -60], [250, 260], [270, 520]] : [[-820, -400], [-330, -330], [190, -70], [520, 270], [600, 520]], p ? 120 : 190, { seed: 17, bleed: 0.02 });
  if (E.some((e) => e[1])) jobs.band = spec(V, 0.8, p ? [[-420, 190], [-100, 120], [150, 70], [440, -30]] : [[-960, 190], [-300, 130], [300, 80], [980, -20]], p ? 620 : 700, { seed: 23, col: WHITE, load: 1.5, thirst: 0.62, flat: 1, split: 0.9 });
  return jobs;
}
// the stroke that turns the page: one loaded brush goes over the whole of it
export function wipeSpec(w, h) {
  const tall = h > w, L = tall ? h : w, A = tall ? w : h, P = (u) => { const a = L * (-0.04 + 1.1 * u), b = A * (0.5 + 0.05 * Math.sin(u * 4)); return tall ? [b, a] : [a, b]; };
  return { w, h, bleed: 0.03, lines: [{ P, W: A * 1.36, load: 1.5, thirst: 0.7, press: (u) => 1.02 - 0.1 * u, speed: () => 0.75, wet: 0, split: 0.86, seed: 8, frayed: 0.06, from: 0, to: 1 }] };
}
// the tower shield: two loads of black, the bars left as worn paper, one red turn of the brush (actors.js lays them)
export const SPX = 5, shieldX = (x) => (x + 19) * SPX, shieldY = (y) => (y + 91) * SPX;
export function shieldSpec(i) {
  const X = shieldX, Y = shieldY, L = (x0, y0, x1, y1, W, o) => ({ P: (u) => [X(lerp(x0, x1, u) + Math.sin(u * 5 + x0) * 0.35), Y(lerp(y0, y1, u) + Math.sin(u * 4 + y0) * 0.3)], W: W * SPX, load: 1, press: () => 1, speed: () => 0.6, frayed: 0.2, ...o });
  const lines = i === 0 ? [L(-5, -85.5, -4.4, -10, 12.5, { seed: 5, load: 1.3 }), L(-5.4, 1.5, -5, -44, 11, { seed: 6, load: 1.2, frayed: 0.5 }), L(5.6, -84.5, 6.8, 1, 12, { seed: 9, load: 0.8, frayed: 0.35, speed: (u) => 0.4 + 0.9 * u })]
    : i === 1 ? [L(-10, -66, 13, -64.6, 3.6, { seed: 21, load: 0.62, frayed: 0.5 }), L(12, -20.4, -9, -22, 4.2, { seed: 27, load: 0.55, frayed: 0.6 }), L(0.8, -80, 1.4, -34, 1.7, { seed: 31, load: 0.6, frayed: 0.6 }), L(9.4, -58, 9.8, -6, 1.4, { seed: 33, load: 0.5, frayed: 0.7 }), L(-6.6, -52, -6.2, -30, 1.1, { seed: 37, load: 0.45, frayed: 0.7 })]
      : [{ P: (u) => { const a = -2.2 + u * 5.7, r = 6.6 - 0.5 * u; return [X(1.6 + Math.cos(a) * r), Y(-43 + Math.sin(a) * r * 1.06)]; }, W: 3.3 * SPX, load: 1, press: (u) => 1.1 - 0.55 * u, speed: (u) => 0.4 + u, frayed: 0.5, seed: 41, red: 1 }];
  return { w: 40 * SPX, h: 98 * SPX, lines, drops: [], bleed: 0.02, col: i === 1 ? [226, 217, 199] : undefined };
}
