// KAZE finishing blows. Everything stops, the land goes back to bare paper, two people stand on it very large, and one huge
// loaded brushstroke is laid across the sheet in four held drawings. Then nothing at all, for as long as a breath. Then he falls.
// The stroke is simulated bristle by bristle (bristle.js), painted once while the fight is still going on, and only uncovered here.
//
// Every weapon and every master has a stroke of its own. A picture is made for a man on the left facing right and is turned
// round when he stands the other way; it leans towards the side of the screen where the two were fighting.
// Space: as in cine.js, the origin is the middle of the screen, one unit is H/900 (landscape) or W/620 (portrait).
import { clamp, lerp, rng } from './brush.js';
import { inkJob, inkSheet } from './bristle.js';
import { ARMS } from './data.js';
import { frameAt, sizeOf } from './actors.js';

export const ROAD_T = 1.6, END_T = 5.7, RAN_T = 6.2;
export const path = (...p) => { // a smooth line through points
  const n = p.length - 1; return (u) => { const s = clamp(u, 0, 1) * n, i = Math.min(n - 1, s | 0), t = s - i, a = p[Math.max(0, i - 1)], b = p[i], c = p[i + 1], d = p[Math.min(n, i + 2)], q = (k) => 0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t * t * t); return [q(0), q(1)]; };
};
export const ring = (x, y, rx, ry, a0, a1, tilt = 0) => (u) => { const a = lerp(a0, a1, u), X = Math.cos(a) * rx * (1 - 0.1 * u), Y = Math.sin(a) * ry * (1 - 0.1 * u); return [x + X * Math.cos(tilt) - Y * Math.sin(tilt), y + X * Math.sin(tilt) + Y * Math.cos(tilt)]; };
// how the hand moves: `lean` presses hard and lets go, `whip` is fast in the middle
export const lean = (a = 0.55, k = 2.2) => (u) => Math.min(1.05, 0.78 + u * 3.5) * (1 - a * Math.pow(u, k));
export const whip = (hi = 1.1, at = 0.72) => (u) => 0.22 + hi * Math.sin(Math.PI * Math.min(1, u * at + 0.02));

// who stands where, and the stroke. A pose is [clip, the second at which it is held, the second it starts from]; ren.pose may be a
// different one for each weapon. L: landscape, P: a phone held upright. t: the thin dry arc at the point of the blade.
const SWORD = { fall: ['heavy', 0.46, 0.3], rise: ['slash2', 0.2, 0.05], level: ['counter', 0.25, 0.05], split: ['heavy', 0.65, 0.4], spear: ['counter', 0.1, 0.03], leap: ['heavy', 0.45, 0.38], fans: ['counter', 0.25, 0.05], fans2: ['slash2', 0.2, 0.05] };
// the thin second mark hangs from the point of his weapon: [pivot x, y, radius, from, to] in the pose's own units, or a dry thrust [x, y, length]
const TIP = { fall: [15, 50, 112, 0.75, -0.5], rise: [0, 50, 104, 0.3, 1.6], level: [2, 48, 122, -0.75, 0.2], split: [12, 45, 126, 0.75, -0.5], spear: [130, 50, 70], leap: [22, 50, 116, 1.0, -0.4], fans: [12, 48, 82, 0.0, 1.2], fans2: [22, 47, 62, 1.2, -0.3], fin_sword: [8, 34, 118, 0.95, 0.06], fin_split: [12, 45, 126, 0.75, -0.5], fin_spear: [130, 50, 70], fin_fans: [12, 48, 82, 0.0, 1.2] };
const ARMPOSE = { sword: ['fall', 'level', 'rise'], split: ['split'], spear: ['spear', 'leap'], fans: ['fans', 'fans2'] };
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
  gonroku: { boss: 'gonroku', pose: 'fall', L: { ren: [-370, 425, 6.22], foe: [526, 410, 5.97], line: [[250, -600], [170, -250], [30, 90], [-110, 400]], W: 502, hit: [470, -120], cleft: 1, heavy: 1 },
    P: { ren: [-80, 560, 3.83], foe: [120, 50, 3.89], line: [[210, -760], [120, -380], [-20, 60], [-120, 380]], W: 331, hit: [90, -170], cleft: 1, heavy: 1 }, wet: 1 },
  ono: { boss: 'ono', pose: 'fall', L: { ren: [-403, 360, 5.84], foe: [470, 350, 5.84], line: [[-900, 120], [-560, 330], [60, 392], [560, 250], [900, -170]], W: 308, hit: [414, -110], stalks: 1 },
    P: { ren: [-90, 425, 3.56], foe: [130, -80, 3.76], line: [[-330, 110], [-230, 440], [40, 520], [220, 260], [250, -300]], W: 205, hit: [100, -270], stalks: 1 }, wet: -1 },
  shizu: { boss: 'shizu', pose: 'level', L: { ren: [-347, 425, 5.71], foe: [414, 425, 5.84], line: [[-660, 440], [-640, 20], [-480, -330], [0, -395], [500, -330], [650, 10], [640, 380]], W: 205, hit: [370, -50] },
    P: { ren: [-90, 525, 3.43], foe: [110, 100, 3.50], line: [[-245, 580], [-262, 60], [-215, -330], [0, -450], [215, -330], [258, 60], [240, 520]], W: 128, hit: [80, -100] }, wet: 1 },
  hyoe: { boss: 'hyoe', pose: 'rise', L: { ren: [-448, 425, 5.84], foe: [448, 420, 5.71], line: [[170, 560], [-90, 260], [-40, -40], [190, -300], [160, -640]], W: 388, hit: [392, -80], bleed: 0.12 },
    P: { ren: [-100, 560, 3.56], foe: [110, 130, 3.63], line: [[110, 760], [-80, 380], [-20, 40], [110, -300], [60, -760]], W: 251, hit: [70, -100], bleed: 0.12 }, wet: -1 },
  sotetsu: { boss: 'sotetsu', ran: 1, L: { foe: [482, 350, 5.59], line: [[300, 300], [-60, 296], [-480, 318], [-900, 300]], W: 171, hit: null, straight: 1 },
    P: { foe: [100, 200, 4.4], line: [[190, 250], [70, 330], [-110, 420], [-340, 470]], W: 190, hit: null, straight: 1 }, wet: 1 },
};
export const roadPictures = (arm) => Object.keys(PICTURES).filter((k) => PICTURES[k].arm === (arm || 'sword'));

// where he stands: a finishing clip reaches further than the moves it replaces, so he starts further back
const renAt = (G, key, V) => G.ren && (/^fin_/.test(key || '') ? [G.ren[0] - (V.port ? 22 : 70), G.ren[1], G.ren[2]] : G.ren);

// everything the brush needs to know, in pixels of its own sheet
function dip(id, V, seed, pose) {
  const D = PICTURES[id], G = V.port ? D.P : D.L, px = Math.min(1, Math.sqrt((V.small ? 460e3 : 900e3) / (V.hw * V.hh * 4))) * Math.min(1, V.u * 1.15), w = Math.ceil(V.hw * 2 * px), h = Math.ceil(V.hh * 2 * px), R = rng(seed * 7 + 5), at = (P) => (u) => { const q = P(u); return [(q[0] + V.hw) * px, (q[1] + V.hh) * px]; };
  const jig = (q) => q.map(([x, y], i) => (i ? [x + (R() - 0.5) * 34, y + (R() - 0.5) * 26] : [x, y])), P = G.ring ? ring(...G.ring) : path(...jig(G.line)), unit = Math.min(1, (V.port ? V.hh / 671 : V.hw / 800)); void unit;
  const lines = [{ P: at(P), W: G.W * px * (0.94 + 0.12 * R()), load: G.heavy ? 1.3 : G.stalks ? 0.98 : 1.08, thirst: G.heavy ? 0.8 : G.stalks ? 1.15 : 0.95, press: G.straight ? lean(0.62, 1.4) : G.heavy ? lean(0.3, 3) : lean(), speed: G.straight ? whip(1.25, 0.86) : G.heavy ? whip(0.8, 0.7) : whip(), damp: (u) => 1 - 0.85 * Math.pow(u, 0.8), wet: D.wet, split: G.stalks ? 1.12 : 1, frayed: G.heavy ? 0.12 : 0.24, cleft: G.cleft ? (u) => 0.16 * Math.pow(clamp((u - 0.18) / 0.8, 0, 1), 1.3) - 0.02 : null, seed, from: 0, to: 0.8, pool: G.pool ? { r: G.pool * px, a: 0.03, k: 2.3 } : null }];
  const R0 = renAt(G, pose, V), tp = R0 && TIP[pose]; if (tp) lines.push({ P: at((u) => { const [X, Y, r, a, b] = tp, q = b == null ? [X + r * u, Y + 4 * u] : [X + Math.cos(lerp(a, b, u)) * r * (1 + 0.05 * u), Y + Math.sin(lerp(a, b, u)) * r]; return [R0[0] + q[0] * R0[2], R0[1] - q[1] * R0[2]]; }), W: (V.port ? 28 : 42) * px, load: 0.62, press: (u) => 1.04 - 0.4 * u, speed: () => 0.8, seed: seed + 71, from: 0.82, to: 0.95, frayed: 0.4 });
  const drops = [], p1 = P(0.62), p2 = P(0.72), dx = p2[0] - p1[0], dy = p2[1] - p1[1], l = Math.hypot(dx, dy) || 1, k = V.port ? 0.72 : 1, drop = (x, y, r, t, red) => drops.push([(x + V.hw) * px, (y + V.hh) * px, Math.max(1.1, r * px), t, red]);
  if (!D.ran) for (let i = 0; i < 6; i++) { const q = P(0.5 + 0.4 * R()), o = (R() < 0.5 ? -1 : 1) * (G.W * 0.5 + 30 + 110 * R()) * k; drop(q[0] - dy / l * o, q[1] + dx / l * o, (i ? 2.5 + 8 * R() * R() : 13) * k, 0.88 + 0.1 * R()); }
  let red = null; if (G.hit) { // the only red: one short dry thread, and what it let go of. It has a sheet of its own, because it is on him and goes where he goes
    const L = 170 * k, a = clamp(Math.atan2(dy, dx) * 0.6 - 0.35, -1.1, 0.1), S = Math.ceil(L * 2.6 * px) * 2, lines = [], drops = [], hx = 0, hy = 0, at = (P) => (u) => { const q = P(u); return [q[0] * px + S * 0.3, q[1] * px + S * 0.62]; }, drop = (x, y, r, t) => drops.push([x * px + S * 0.3, y * px + S * 0.62, Math.max(1.1, r * px), t, 1]); red = { w: S, h: S, lines, drops, bleed: 0.01, px };
    lines.push({ P: at(path([hx, hy], [hx + Math.cos(a) * L * 0.5, hy + Math.sin(a) * L * 0.5 - 34 * k], [hx + Math.cos(a) * L, hy + Math.sin(a) * L + 6 * k])), W: 26 * k * px, load: 0.95, press: (u) => 1.05 - 0.7 * u, speed: () => 0.7, seed: seed + 133, red: 1, from: 0, to: 1, frayed: 0.7 });
    for (let i = 0; i < 6; i++) { const q = (1.05 + 0.75 * R()) * L, b = a + (R() - 0.5) * 0.5; drop(hx + Math.cos(b) * q, hy + Math.sin(b) * q + 20 * R(), (2 + 6 * R() * R()) * k, 0.9 + 0.09 * R()); } }
  return { w, h, lines, drops, bleed: G.bleed || 0.095, red };
}

// ---------- the sheets: painted ahead, a few milliseconds a frame ----------
export class Inks {
  constructor() { this.m = null; }
  key(id, V, seed, pose) { return id + ':' + (pose || PICTURES[id].pose || 'fall') + ':' + seed + ':' + Math.round(V.hw) + 'x' + Math.round(V.hh) + ':' + V.u.toFixed(2); }
  prep(id, V, seed, pose) { const key = this.key(id, V, seed, pose); if (this.m && this.m.key === key) return this.m; this.drop(); const o = dip(id, V, seed, pose || PICTURES[id].pose || 'fall'); return (this.m = { key, id, seed, o, job: inkJob(o), rjob: o.red && inkJob(o.red), red: null, sheet: null }); }
  work(ms = 3) { const m = this.m; if (!m || m.sheet) return; const now = () => (typeof performance !== 'undefined' ? performance.now() : 0), t = now(); do { if (m.rjob) { const r = m.rjob.next(); if (r.done) { m.red = inkSheet(m.o.red, r.value); m.rjob = null; } continue; } const r = m.job.next(); if (r.done) { m.sheet = inkSheet(m.o, r.value); m.job = null; return; } } while (now() - t < ms); }
  get(id, V, seed, pose) { const m = this.prep(id, V, seed, pose); while (!m.sheet) this.work(1000); return m.sheet; }
  drop() { if (this.m && this.m.sheet) this.m.sheet.free(); if (this.m && this.m.red) this.m.red.free(); this.m = null; }
}

export const poseOf = (arm, id, n = 0) => { const D = PICTURES[id], L = ARMPOSE[arm || 'sword']; return D.pose && L.includes(D.pose) ? D.pose : L[n % L.length]; };
// the drawing of a man on this picture: his own finishing clip when there is one, else the move he has
export function finPose(cast, arm, id, n = 0) {
  const who = (ARMS[arm] && ARMS[arm].fig) || 'ren', nm = 'fin_' + arm, D = PICTURES[id], p = cast.p && (cast.p.get('x_' + who) || cast.p.get(who)), p2 = cast.p && cast.p.get(who), own = (D.fin || D.boss === 'gonroku' || D.boss === 'shizu') && ((p && p.clips && p.clips[nm]) || (p2 && p2.clips && p2.clips[nm]));
  if (own) { const T = own.beats, t1 = own.hold > 0 ? own.hold + 0.01 : own.dur * 0.35; return { who, clip: nm, t: t1, t0: T ? Math.max(0, T[1] - 0.05) : Math.max(0, t1 - 0.3) }; } // (hold: the drawing of the cut; beats[1]: wound up)
  const q = SWORD[poseOf(arm, id, n)]; return { who, clip: q[0], t: q[1], t0: q[2] };
}
export const keyOf = (cast, arm, id, n = 0) => { const p = finPose(cast, arm, id, n); return /^fin_/.test(p.clip) ? p.clip : poseOf(arm, id, n); };
// what falls: a clip made for it (fall_*), or one of the falls he has
export function fallClip(cast, who, n = 0) { const p = cast.p && cast.p.get(who), C = (p && p.clips) || {}; if (C.fall) return 'fall'; const L = Object.keys(C).filter((k) => /^fall_/.test(k)); if (L.length) return L[n % L.length]; for (const k of ['fall', ['die2', 'die1', 'die3'][n % 3], 'die1', 'die2']) if (C[k]) return k; return 'fall'; }

// where in his fall he is, q: 0 (struck, still standing) to 1 (down). A clip made for it says when it lets go of him (beats: struck, held up, letting go, down)
export const fallAt = (cast, who, clip, D, q, far) => { let c = null; for (const w of ['x_' + who, who]) { const p = cast.p && cast.p.get(w); if (p && p.clips && p.clips[clip]) { c = p.clips[clip]; break; } } const B = c && c.beats; return B && B.length > 3 ? (q <= 0 ? B[1] : lerp(B[2], B[3] + 0.05, q)) : q * D * far; };
// the four held drawings of the stroke, by the clock: how much of it is on the paper
export const laid = (t, t0, d) => { const k = t < t0 ? -1 : Math.floor((t - t0) / d); return k < 0 ? 0 : [0.3, 0.6, 0.815, 1][Math.min(3, k)]; };
export const eighth = (t) => Math.floor(t * 8 + 1e-6) / 8;

// ---------- drawing them. C is the Cine that owns the sheets, the paper and the figures ----------
// the people of a picture stand a little nearer or further apart as they did on the road, and the picture leans to that side of the screen
const place = (o, V) => { const G = V.port ? PICTURES[o.pic].P : PICTURES[o.pic].L, q = (o.near || 0) * (V.port ? 16 : 55), l = (o.lean || 0) * (V.port ? 14 : 60); return { G, foe: G.foe && [G.foe[0] + q, G.foe[1], G.foe[2]], lean: l, sx: 1 + 0.03 * (o.near || 0) }; };
// he is drawn in as far as the page allows: a big man struck backwards would have his head cut off by its edge. Asked once, of the drawing he is struck in
const inside = (C, V, o, f, who, clip, t, lean) => { if (!f || o.inx != null) return o.inx || 0; let c = null; for (const w of ['x_' + who, who]) { if (!C.cast.ready(w) || !C.cast.has(w, clip)) continue; const q = C.cast.get(w, clip); if (q && q.st === 3) { c = q; break; } } if (!c) return 0; const F = c.f[frameAt(c, t)], k = f[2] * sizeOf(who) / c.pack.px, hd = c.head && c.head[frameAt(c, t)], r = f[0] + Math.min(-F[4] * k, Math.max(62, hd ? 34 - hd[0] : 0) * f[2]), e = V.hw - (V.port ? 14 : 34) - lean * (o.dir || 1); return (o.inx = Math.min(0, Math.max(V.port ? -70 : -190, e - r))); };
const turn = (g, o, P) => { g.save(); g.translate((o.dir || 1) * 0 + P.lean, 0); if (o.dir < 0) g.scale(-1, 1); };
const show = (C, g, V, s, u, a) => { if (u <= 0 || a <= 0) return; g.globalAlpha = a; g.drawImage(s.upto(u), -V.hw, -V.hh, V.hw * 2, V.hh * 2); g.globalAlpha = 1; };
// where the cut is on him: the near side of his chest in this very drawing, so it leans, sinks and lies down with him
export const woundAt = (C, who, clip, t) => { let c = null; for (const w of ['x_' + who, who]) { if (!C.cast.ready(w) || !C.cast.has(w, clip)) continue; const q = C.cast.get(w, clip); if (q && q.st === 3) { c = q; break; } } const h = c && c.head && c.head[frameAt(c, t)]; if (!h) return null; const hip = [h[0] * 0.18, Math.min(46, Math.max(9, h[1] * 0.42))]; return [lerp(hip[0], h[0], 0.6), lerp(hip[1], h[1], 0.6)]; };
const thread = (C, g, f, who, clip, t, face, a, u) => { const m = C.inks.m, S = m && m.red; if (!S || a <= 0 || u <= 0) return; const w = woundAt(C, who, clip, t); if (!w) return; const k = f[2] * sizeOf(who), px = m.o.red.px; g.save(); g.globalAlpha = a; g.translate(f[0] + w[0] * k * face, f[1] - w[1] * k); g.drawImage(S.upto(u), -S.w * 0.3 / px, -S.h * 0.62 / px, S.w / px, S.h / px); g.restore(); };
export const stillFall = (t, d) => Math.floor(clamp(t / d, 0, 1) * 5 + 1e-6) / 5; // a fall in six drawings

export function drawRoad(C, g, o, V, calm) {
  const t = o.t, P = place(o, V), a = calm ? Math.min(clamp(t / 0.2, 0, 1), clamp((o.T - t) / 0.3, 0, 1)) : t < 0.05 ? 0.55 : 1, back = calm ? 0 : clamp((t - 1.3) / (o.T - 1.3), 0, 1), S = C.inks.get(o.pic, V, o.seed, o.key);
  C.at(0.13, 'rush'); C.at(0.4, 'bite'); C.at(1.14, 'body');
  g.globalAlpha = calm ? a : a * (1 - back * back * (3 - 2 * back)); C.sheetOf(g, V); const al = calm ? a : 1 - Math.pow(back, 1.5);
  turn(g, o, P); const ink = calm ? 1 : laid(t, 0.14, 0.085), dry = calm ? 1 : lerp(1, 0.78, clamp((t - 1.02) / 0.35, 0, 1));
  g.save(); g.scale(P.sx, 1); show(C, g, V, S, ink, al * dry); g.restore();
  const q = calm ? (t > 0.7 ? 1 : 0) : stillFall(t - 0.86, 0.36), D = o.fallD || C.dur(o.foe, o.fall), f = P.foe; if (f) f[0] += inside(C, V, o, f, o.foe, o.fall, fallAt(C.cast, o.foe, o.fall, D, 0, 0.8), P.lean);
  if (f) { const ft = fallAt(C.cast, o.foe, o.fall, D, q, 0.8), ff = o.foeFace || -1; f[0] += q > 0 ? 18 * q : 0; C.put(g, o.foe, o.fall, ft, f[0], f[1], f[2], ff, al); thread(C, g, f, o.foe, o.fall, ft, ff, al, calm || t > 0.4 ? 1 : 0); }
  const R = renAt(P.G, o.key, V), p = o.pose; C.put(g, p.who, p.clip, calm || t > 0.14 ? p.t : p.t0, R[0], R[1], R[2], 1, al); g.restore();
}

// what is left when a master has gone down. Gonroku: the hat, the hands, the sword goes home. Ono: his face, very near, as he looks up.
// Shizu: one small man and a great deal of paper. Hyoe: only the hands and the scabbard
const LAST = { gonroku: { clip: 'sheathe', L: [-190, 960, 11.5], P: [10, 800, 7.4], face: 1 }, ono: { clip: 'look', t: 0.5, v: 0.9, L: [330, 1330, 15.5], P: [60, 830, 11.6], face: -1 }, shizu: { clip: 'idle', t: 0.2, v: 1, L: [-420, 300, 3.3], P: [-70, 330, 2.9], face: 1 }, hyoe: { clip: 'sheathe', L: [-60, 900, 12.2], P: [30, 660, 11.5], face: 1 } };
// whatever the page, the whole of his hat is on it, with paper above it (HAT: how tall he is with it on; test-craft.mjs holds the drawings to it)
export const HAT = 101, lastShot = (id, V) => { const Z = LAST[id] || LAST.gonroku, [x, y, s] = V.port ? Z.P : Z.L; return { Z, x, y: Math.max(y, HAT * s - V.hh * 0.86), s }; };
// a master's end: the two of them, very still · the stroke · nothing · he goes down · the ink dries · the sword goes home
export function drawEnd(C, g, o, V, calm) {
  const t = o.t, P = place(o, V), S = C.inks.get(o.pic, V, o.seed, o.key), p = o.pose, D = C.dur(o.boss, o.fall), last = 4.0;
  C.at(0.001, 'hush'); C.at(1.18, 'rushbig'); C.at(1.6, 'bitebig'); C.at(3.12, 'bodybig'); if ((LAST[o.boss] || LAST.gonroku).clip === 'sheathe') C.at(4.86, 'sheathe');
  const inn = calm ? clamp(t / 0.4, 0, 1) : [0.35, 0.7, 1][Math.min(2, Math.floor(t / 0.12))], back = clamp((t - (o.T - 0.45)) / 0.45, 0, 1), al = 1 - back;
  g.globalAlpha = inn * al; C.sheetOf(g, V);
  if (t < last) {
    turn(g, o, P); const go = t >= 1.2, ink = calm ? (t > 1.2 ? 1 : 0) : laid(t, 1.2, 0.11), dry = lerp(1, 0.72, clamp((eighth(t) - 3.1) / 0.8, 0, 1)); show(C, g, V, S, ink, dry);
    const q = calm ? (t > 2.6 ? 1 : 0) : Math.floor(clamp((t - 2.5) / 1.1, 0, 1) * 9 + 1e-6) / 9, f = P.foe, R = renAt(P.G, o.key, V); f[0] += inside(C, V, o, f, o.boss, o.fall, fallAt(C.cast, o.boss, o.fall, D, 0, 0.62), P.lean);
    const bc = t < 1.3 ? o.raise : o.fall, bt = t < 1.3 ? o.raiseT : fallAt(C.cast, o.boss, o.fall, D, q, 0.62); C.put(g, o.boss, bc, bt, f[0], f[1], f[2], -1, 1); if (t >= 1.6 || calm && go) thread(C, g, f, o.boss, bc, bt, -1, 1, 1); C.put(g, p.who, p.clip, go || calm ? p.t : p.t0, R[0], R[1], R[2], 1, 1); g.restore(); return;
  }
  // and then only him, on a clean sheet: a different picture after each of them
  const e = t - last, { Z, x, y, s } = lastShot(o.boss, V); if (!calm && e < 0.1) return; g.save(); if (o.dir < 0) g.scale(-1, 1); C.put(g, 'ren', Z.clip, Z.clip === 'sheathe' ? clamp(eighth(e) / 1.0, 0, 1) * C.dur('ren', 'sheathe') * 0.93 : Z.t + eighth(e) * Z.v, x, y, s, Z.face, al); g.restore();
}

// the last lesson: nobody is cut. The boy runs out of the picture, and the stroke is the way he went
export function drawRan(C, g, o, V, calm) {
  const t = o.t, P = place(o, V), S = C.inks.get(o.pic, V, o.seed, o.key), D = C.dur(o.boss, o.fall), back = clamp((t - (o.T - 0.45)) / 0.45, 0, 1), al = 1 - back, f = P.G.foe;
  C.at(0.001, 'hush'); C.at(0.6, 'rushbig'); C.at(3.3, 'body');
  g.globalAlpha = (calm ? clamp(t / 0.4, 0, 1) : [0.35, 0.7, 1][Math.min(2, Math.floor(t / 0.12))]) * al; C.sheetOf(g, V);
  if (t < 4.1) {
    const u = calm ? (t > 0.8 ? 1 : 0) : clamp((eighth(t) - 0.5) / 1.5, 0, 1); show(C, g, V, S, u * 0.8 + (u >= 1 ? 0.2 : 0), lerp(1, 0.6, clamp((t - 3) / 1, 0, 1)));
    C.put(g, o.boss, o.fall, clamp(eighth(t - 2) / 1.6, 0, 1) * D * 0.7, f[0], f[1], f[2], -1, 1);
    const x = lerp(V.port ? 60 : 200, -V.hw - 260, u), y = V.port ? lerp(340, 520, u) : 330; if (u < 1 && !calm) C.put(g, 'ren', 'run', (Math.floor(t * 12) / 12 * 1.05) % C.dur('ren', 'run'), x, y, V.port ? 3.6 : 4.6, -1, 1); return;
  }
  const s = V.port ? 8 : 12.5; C.put(g, o.boss, o.fall, D * lerp(0.7, 1, clamp(eighth(t - 4.3) / 1, 0, 1)), V.port ? 10 : 170, V.port ? 640 : 740, s, -1, al);
}

// ---------- the stroke that turns the page: one loaded brush goes over the whole screen, and the next picture is under it ----------
export const wipe = {
  key: '', job: null, sheet: null, up: -1,
  prep(W, H) { const k = Math.min(1, Math.sqrt(400e3 / (W * H))), w = Math.ceil(W * k), h = Math.ceil(H * k), key = w + 'x' + h; if (this.key === key) return; this.drop(); this.key = key; const tall = h > w, L = tall ? h : w, A = tall ? w : h, P = (u) => { const a = L * (-0.04 + 1.1 * u), b = A * (0.5 + 0.05 * Math.sin(u * 4)); return tall ? [b, a] : [a, b]; };
    this.o = { w, h, bleed: 0.03, lines: [{ P, W: A * 1.36, load: 1.5, thirst: 0.7, press: (u) => 1.02 - 0.1 * u, speed: () => 0.75, wet: 0, split: 0.86, seed: 8, frayed: 0.06, from: 0, to: 1 }] }; this.job = inkJob(this.o); },
  work(ms = 3) { if (!this.job) return; const now = () => (typeof performance !== 'undefined' ? performance.now() : 0), t = now(); do { const r = this.job.next(); if (r.done) { this.sheet = inkSheet(this.o, r.value); this.job = null; return; } } while (now() - t < ms); },
  drop() { if (this.sheet) this.sheet.free(); this.sheet = this.job = null; this.key = ''; },
  // k: seconds since the cut (it begins before it). Laid down in three drawings, black for one, lifted in three
  over(g, W, H, k, flip) {
    if (k < -0.3 || k >= 0.36) return; this.prep(W, H); this.work(30); g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; g.fillStyle = 'rgb(19,16,14)';
    if (k >= 0 && k < 0.09 || !this.sheet) { if (k >= -0.05) g.fillRect(0, 0, W, H); g.restore(); return; }
    if (flip) { g.translate(W, 0); g.scale(-1, 1); } g.imageSmoothingEnabled = true; g.drawImage(k < 0 ? this.sheet.upto(k < -0.2 ? 0.36 : k < -0.1 ? 0.72 : 1) : this.sheet.upto(1, k < 0.18 ? 0.34 : k < 0.27 ? 0.66 : 0.9), 0, 0, W, H); g.restore();
  },
};

// ---------- the opening of a chapter: black, no sound, its name in one breath of the brush; then the man, very near ----------
export const OPEN_T = 4.2, OPENING = [['look', 1.1, 1], ['sheathe', 1.03, 1], ['look', 0.5, -1], ['guardin', 0.6, 1], ['runsword', 0.2, 1]];
export function drawOpen(C, g, o, V, calm) {
  const t = o.t, ch = o.chapter, [clip, t0, dir] = OPENING[ch.i % OPENING.length], n = [...ch.jp].length, port = V.port, cut = 1.9; C.at(0.5, 'drum'); C.at(cut - 0.3, 'wipe');
  const back = clamp((t - (o.T - 0.45)) / 0.45, 0, 1), sz = port ? Math.min(V.hw * 1.5, V.hh * 1.5 / n) : Math.min(V.hw * 1.9 / n, V.hh * 1.25), word = (col, u, x, y, s) => { g.save(); g.fillStyle = col; g.font = `900 ${s}px "Yu Mincho","YuMincho","Hiragino Mincho ProN","Noto Serif JP","Noto Serif CJK JP","Noto Sans JP",serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; const k = Math.floor(u * 3 + 1e-6) / 3; g.beginPath(); if (port) g.rect(-V.hw, y - s * 0.6, V.hw * 2, s * 1.06 * n * k + s * 0.1); else g.rect(x - s * n / 2 - s * 0.1, -V.hh, (s * n + s * 0.2) * k, V.hh * 2); g.clip(); [...ch.jp].forEach((c, i) => g.fillText(c, port ? x : x + (i - (n - 1) / 2) * s, port ? y + i * s * 1.04 : y)); g.restore(); };
  if (t < cut) { g.globalAlpha = 1; g.fillStyle = 'rgb(19,16,14)'; g.fillRect(-V.hw - 2, -V.hh - 2, V.hw * 2 + 4, V.hh * 2 + 4); const u = calm ? 1 : clamp((t - 0.5) / 0.2, 0, 1); if (t > 0.5) { word('#f4eddd', Math.max(0.34, u), 0, port ? -((n - 1) / 2) * sz * 1.04 - 60 : -40, sz); } if (t > 0.95) { g.fillStyle = '#f4eddd'; g.font = `italic ${port ? 38 : 40}px Georgia,serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(ch.name, 0, V.hh * (port ? 0.8 : 0.74)); } return; }
  g.globalAlpha = 1 - back; C.sheetOf(g, V); const s = port ? 8.6 : 12.5, x = (port ? -20 : clip === 'runsword' ? 60 : clip === 'guardin' ? 200 : 330) * dir, y = port ? 800 : clip === 'runsword' ? 780 : 950;
  C.put(g, 'ren', clip, calm ? t0 : clip === 'sheathe' ? Math.min(C.dur('ren', clip) * 0.93, t0 + (eighth(t) - cut)) : t0 + (eighth(t) - cut), x, y, s, dir, 1 - back);
}
