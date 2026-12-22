// The master changes stance: the two pictures behind it. The land is his own land, the plates the road is painted with, washed
// back into the paper; the black is one stroke, made bristle by bristle like the finishing blows (bristle.js), and only uncovered here.
// Space: as in cine.js, the origin is the middle of the screen, one unit is H/900 (landscape) or W/620 (portrait).
import { INK, clamp, lerp, rng, makeCanvas } from './brush.js';
import { inkJob, inkSheet } from './bristle.js';
import { path, ring, lean, whip, eighth } from './kill.js';

const WHITE = [247, 242, 230];
export const CH = { gonroku: 1, ono: 2, shizu: 3, hyoe: 4, sotetsu: 5 };
export const STAND = (V) => ({ x: V.port ? 158 : Math.min(V.hw * 0.46, 400), y: V.hh * (V.port ? 0.5 : 0.8), s: V.port ? 2.75 : 3.9 }); // where the two of them stand under it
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

export class Shift {
  constructor() { this.m = null; }
  prep(boss, V) { const key = boss + Math.round(V.hw) + 'x' + Math.round(V.hh) + ':' + V.u.toFixed(2); if (this.m && this.m.key === key) return this.m; this.drop(); const G = GRAND[boss], p = V.port ? 1 : 0, E = EDIT[boss], jobs = {};
    jobs.grand = spec(V, 1, G.ring ? G.ring[p] : p ? G.P : G.L, G.W[p], { heavy: G.heavy, straight: G.straight, load: G.ring ? 1.25 : 1.1, bleed: 0.02, seed: 31, fix: 1 });
    if (E.some((e) => !e[1])) jobs.cut = spec(V, 0.8, p ? [[-330, -430], [-120, -330], [120, -60], [250, 260], [270, 520]] : [[-820, -400], [-330, -330], [190, -70], [520, 270], [600, 520]], p ? 120 : 190, { seed: 17, bleed: 0.02 });
    if (E.some((e) => e[1])) jobs.band = spec(V, 0.8, p ? [[-420, 190], [-100, 120], [150, 70], [440, -30]] : [[-960, 190], [-300, 130], [300, 80], [980, -20]], p ? 620 : 700, { seed: 23, col: WHITE, load: 1.5, thirst: 0.62, flat: 1, split: 0.9 });
    return (this.m = { key, boss, V, todo: Object.entries(jobs).map(([k, o]) => ({ k, o, job: inkJob(o) })), sheets: {}, land: null }); }
  get wet() { return !!(this.m && this.m.todo.length); }
  work(ms = 3) { const m = this.m, now = () => (typeof performance !== 'undefined' ? performance.now() : 0), t = now(); if (!m) return; while (m.todo.length) { const J = m.todo[0], r = J.job.next(); if (r.done) { m.sheets[J.k] = inkSheet(J.o, r.value); m.todo.shift(); } if (now() - t >= ms) return; } }
  drop() { const m = this.m; if (!m) return; for (const k in m.sheets) m.sheets[k].free(); if (m.land) m.land.width = m.land.height = 0; this.m = null; }
  show(g, V, k, u, a = 1) { const m = this.m, S = m && m.sheets[k]; if (!S || u <= 0 || a <= 0) return; g.globalAlpha = a; g.drawImage(S.upto(u), -V.hw, -V.hh, V.hw * 2, V.hh * 2); g.globalAlpha = 1; }
  // ---------- the land, on one sheet ----------
  ask(world, boss) { if (!world || !world.plate) return true; let all = true; for (const n of NEED[boss]) if (!world.plate('c' + CH[boss] + '-' + n)) all = false; return all; } // (asking is what gets them unrolled)
  land(world, V, tooth) { const m = this.m; if (m.land) return m.land; const u = Math.min(1, 1000 / V.hh, V.u * 1.2), k = makeCanvas((V.hw * 2 + 18) * u, (V.hh * 2 + 18) * u), q = k.getContext('2d'); q.setTransform(u, 0, 0, u, k.width / 2, k.height / 2); q.fillStyle = '#f7f2e6'; q.fillRect(-V.hw - 9, -V.hh - 9, V.hw * 2 + 18, V.hh * 2 + 18);
    const pre = 'c' + CH[m.boss] + '-', C = CH[m.boss], X = V.port ? 0.44 : V.hw / 800, Z = V.port ? 0.66 : Math.max(1, V.hw / 860), full = V.hw * 2 + 20, gy = STAND(V).y;
    const pic = (n, x, y, w, a) => { const p = world && world.plate && world.plate(pre + n); if (!p) return; q.globalAlpha = a; const h = w * p.height / p.width; q.drawImage(p, x - w / 2, y - h, w, h); q.globalAlpha = 1; };                       // (x: its middle, y: its foot)
    const sky = (n, a) => { const p = world && world.plate && world.plate(pre + n); if (!p) return; q.globalAlpha = a; const s = Math.max(full / p.width, (V.hh * 2 + 20) / p.height); q.drawImage(p, -p.width * s / 2, -V.hh - 10, p.width * s, p.height * s); q.globalAlpha = 1; };
    const spr = (n, x, y, s, a, fl = 1) => { const p = world && world.cutout && world.cutout(C, n); if (!p) return; const S = p.s, e = s / S[6]; q.save(); q.globalAlpha = a; q.translate(x, y); if (fl < 0) q.scale(-1, 1); q.drawImage(p.img, S[0], S[1], S[2], S[3], -S[4] * s, -S[5] * s, S[2] * e, S[3] * e); q.restore(); }; // (x, y: where it stands; s: units to a unit of the road)
    LAND[m.boss]({ pic, sky, spr, X, Z, full, gy, V, q });
    { const f = q.createRadialGradient(0, gy - 120, 60, 0, gy - 120, Math.max(V.hw, V.hh) * 1.05); f.addColorStop(0, 'rgba(247,242,230,0.52)'); f.addColorStop(0.6, 'rgba(247,242,230,0.4)'); f.addColorStop(1, 'rgba(247,242,230,0.16)'); q.fillStyle = f; q.fillRect(-V.hw - 9, -V.hh - 9, V.hw * 2 + 18, V.hh * 2 + 18); } // and most of it is given back to the paper
    if (tooth) tooth(q); return (m.land = k); }
}
const NEED = { gonroku: ['atlas', 'sky1', 'far1'], ono: ['atlas', 'sky2', 'mid1'], shizu: ['atlas', 'sky2', 'biggate', 'far1'], hyoe: ['atlas', 'sky1', 'mid1', 'lant0', 'lant3', 'lant5'], sotetsu: ['atlas', 'sky2', 'mid3', 'far0'] };
const LAND = {
  // bamboo on both sides of them, the near stems dark, the rest going away into the paper
  gonroku({ pic, sky, spr, X, Z, gy, V }) { sky('sky1', 0.8); pic('far1', -300 * X, gy + 20, 1250 * Z, 0.62); const s = (V.hh + gy + 60) / 612; for (const [n, x, a, z] of [['bm0', -560, 0.16, 0.92], ['bm3', -250, 0.13, 0.86], ['bm1', 130, 0.12, 0.88], ['bm4', 560, 0.2, 0.95], ['bm2', -690, 0.42, 1.12], ['bm3', 700, 0.46, 1.1]]) spr(n, x * X, gy + 14, s * z, a, x > 200 ? -1 : 1); },
  // the terraces, and the low sun he has been standing in front of all his life
  ono({ pic, sky, spr, X, Z, full, gy, V }) { sky('sky2', 0.85); spr('sun', (V.port ? 0 : 20) * X, V.port ? -190 : -70, V.port ? 0.98 : 1.18, 0.62); pic('mid1', 0, gy + 40, Math.max(full, 1100 * Z), 0.46); },
  // the gates go on and on, each inside the last
  shizu({ pic, sky, spr, X, Z, gy }) { sky('sky2', 0.8); pic('far1', 380 * X, gy + 20, 1100 * Z, 0.45); const k = Z === 0.66 ? 0.62 : 1; for (const [n, s, y, a] of [['gate1', 0.42, -64, 0.2], ['gate0', 0.72, -42, 0.26], ['gate2', 1.12, -18, 0.34]]) spr(n, 0, gy + y * k, s * k, a); pic('biggate', 0, gy + 16, 860 * k, 0.5); },
  // night on the pass, and the lanterns he has kept lit
  hyoe({ pic, sky, X, Z, full, gy, V }) { sky('sky1', 0.8); pic('mid1', 0, gy + 40, Math.max(full, 1640 * Z), 0.55); const L = V.port ? [['lant0', -262, 0, 120, 0.42], ['lant3', 262, -6, 104, 0.4]] : [['lant0', -720, 6, 300, 0.7], ['lant5', -560, -26, 190, 0.36], ['lant3', 706, 4, 280, 0.66], ['lant5', 570, -30, 170, 0.32]]; for (const [n, x, y, w, a] of L) pic(n, x * (V.port ? 1 : X), gy + 20 + y, w * (V.port ? 1.6 : 1), a); },
  // the lake at daybreak
  sotetsu({ pic, sky, spr, full, Z, gy, V }) { sky('sky2', 0.8); pic('far0', 0, gy - 30, Math.max(full, 1500 * Z), 0.6); spr('sun', 0, V.port ? -250 : -120, V.port ? 1.0 : 1.25, 0.7); pic('mid3', 0, gy + 46, Math.max(full, 1300 * Z), 0.5); },
};

// ---------- what moves over it, a few of each and all at different distances ----------
const touch = (g, a, c, b, w0, w1, dry) => { // one touch of the brush from a by c to b: it lands fat, leaves thin, and splits where it is dry
  const n = 9, L = [], R = []; for (let i = 0; i <= n; i++) { const u = i / n, v = 1 - u, x = v * v * a[0] + 2 * u * v * c[0] + u * u * b[0], y = v * v * a[1] + 2 * u * v * c[1] + u * u * b[1], dx = 2 * v * (c[0] - a[0]) + 2 * u * (b[0] - c[0]), dy = 2 * v * (c[1] - a[1]) + 2 * u * (b[1] - c[1]), l = Math.hypot(dx, dy) || 1, w = lerp(w0, w1, u) * Math.min(1, 0.35 + u * 5); L.push([x - dy / l * w, y + dx / l * w]); R.push([x + dy / l * w * 0.7, y - dx / l * w * 0.7]); }
  g.beginPath(); L.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); if (dry) { const e = b, k = R[n - 2]; g.lineTo(e[0] + (e[0] - k[0]) * 0.3, e[1] + (e[1] - k[1]) * 0.1); g.lineTo(R[n - 2][0], R[n - 2][1]); } for (let i = dry ? n - 3 : n; i >= 0; i--) g.lineTo(R[i][0], R[i][1]); g.closePath(); g.fill(); };
const WING = [[-15, -9], [-11, -19], [-14, -13], [-19, -1], [-17, 8], [-18, 0]]; // six drawings of a wing beat: where the tip is
export function crow(g, x, y, s, beat, a, dir) { const i = ((beat | 0) % 6 + 6) % 6, [tx, ty] = WING[i], [fx, fy] = WING[(i + 5) % 6]; g.save(); g.translate(x, y); g.rotate(a); g.scale(s * dir, s);
  touch(g, [2, -0.5], [-2, fy * 0.7], [fx * 0.55 + 9, fy * 0.95], 1.7, 0.3); touch(g, [10, 0.4], [2, -2.6], [-11, 1.2], 2.1, 0.7, 1); touch(g, [3, -0.6], [-3, ty * 0.95], [tx, ty * 1.25 + 2], 2.8, 0.5, 1); g.restore(); }
const CROWS = [[-0.44, -0.22, 1.5, 0.9], [-0.2, -0.34, 0.8, 0.7], [0.0, -0.12, 0.62, 1.05], [0.16, -0.26, 1.15, 0.95], [0.27, -0.34, 0.7, 0.8], [0.46, -0.2, 2.1, 1.0], [-0.62, -0.12, 1.9, 1.1], [0.62, -0.1, 0.9, 0.85], [-0.12, 0.06, 0.55, 1.15]]; // across (of the half width), up, size, how quick
const FLECK = (() => { const R = rng(63); return Array.from({ length: 14 }, (_, i) => ({ x: R() * 2 - 1, y: R() * 2 - 1, z: 0.6 + R() * 1.1, p: R() * 6.28, v: 0.6 + R() * 0.7, i })); })();
const FALLS = { gonroku: ['leafa', 0.10, 1.1], shizu: ['leafa', 0.12, 1.5], hyoe: ['flakea', 0.08, 1.8], sotetsu: ['petala', 0.09, 1.7] };
export function over(g, world, boss, V, t, k) { const T = eighth(t); // k: 0 before the stroke, 1 when it has gone through them
  if (boss === 'ono') { g.fillStyle = INK; const n = V.port ? 8 : 9; for (let i = 0; i < n; i++) { const [bx, by, s, v] = CROWS[i], d = bx > 0.1 && i % 3 ? -1 : 1, go = (T - 3.7) * 34 * v + k * k * 260 * v, x = bx * V.hw * (V.port ? 0.86 : 0.95) + d * go * (0.4 + 0.5 * s), y = by * V.hh - (V.port ? 110 : 20) - go * 0.24 * s + Math.sin(T * 1.7 + i) * 5; g.globalAlpha = clamp(0.36 + s * 0.3, 0, 0.95); crow(g, x, y, s * (V.port ? 1.15 : 1.5), T * 8 * v * (i % 4 === 1 ? 0.5 : 1) + i * 2, -d * (0.16 + 0.05 * (i % 3)), d); } g.globalAlpha = 1; return; }
  const F = FALLS[boss]; if (!F || !world || !world.cutout) return; for (const p of FLECK) { const c = world.cutout(CH[boss], F[0] + (p.i % 3)); if (!c) continue; const S = c.s, x = (((p.x + 1 + T * F[1] * p.v * (1 + k)) % 2 + 2) % 2 - 1) * V.hw, y = (((p.y + 1 + T * F[1] * 1.3 * p.v) % 2 + 2) % 2 - 1) * V.hh, s = F[2] * p.z * (V.port ? 0.8 : 1), e = s / S[6]; g.save(); g.globalAlpha = 0.75; g.translate(x, y); g.rotate(p.p + T * 1.6 * p.v); g.scale(1, 0.35 + 0.65 * Math.abs(Math.cos(T * 2 * p.v + p.p))); g.drawImage(c.img, S[0], S[1], S[2], S[3], -S[4] * s, -S[5] * s, S[2] * e, S[3] * e); g.restore(); } g.globalAlpha = 1; }
