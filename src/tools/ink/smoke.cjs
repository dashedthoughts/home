const B = require('./brush.cjs'); const { scroll, mark, drop, bite, hair, curve, prof, rng, lerp, clamp, ss, INK, LINE, FILL } = B;
// key tracks: {drawing: [numbers]} , eased between keys. Missing before the first and after the last key.
const track = (K, f) => { const k = Object.keys(K).map(Number).sort((a, b) => a - b); if (f < k[0] - 1e-6 || f > k[k.length - 1] + 1e-6) return null; let i = 0; while (i < k.length - 2 && k[i + 1] < f) i++; const a = K[k[i]], b = K[k[i + 1]] || a, t = clamp((f - k[i]) / ((k[i + 1] - k[i]) || 1)); return a.map((x, j) => lerp(x, b[j], t)); };
// a frond of smoke: grows out of a root, sweeps up and curls. track = [cx, cy, R, w, a0, sweep, rootx, rooty, eaten 0..1, squash]
function frond(g, K, f, dir, seed, ex = {}) {
  const q = track(K, f); if (!q) return; const [cx, cy, R, w, a0, sweep, rx, ry, e = 0, sq = 1] = q; if (sweep < .3) return;
  const P = scroll({ cx, cy, R, a0, sweep, dir, k: ex.k ?? .2, from: [rx, ry], squash: sq });
  const L = []; if (e < .45) L.push({ v: -.64, a: .34 + e * .1, b: .62, t: clamp(w * .085, 2.4, 5.6) }); if (e < .2) L.push({ v: .12, a: .52, b: .95, t: clamp(w * .06, 1.8, 4), color: INK });
  const base = { w, p: ex.p || prof.plume, flip: dir < 0, hollow: ss(.05, 1, e) * .34, gaps: ss(.24, .8, e) * .3, shade: e > .62 ? 0 : ex.shade ?? .4, out: ex.out ?? 3.4, line: ex.line || L, roundB: .08, res: 130 };
  const br = 1 - ss(.1, .5, e), scal = ex.scal && ex.scal.map(([a, b, h]) => [a, b, h * br * (.8 + .2 * Math.sin(f * 1.3 + a * 9)) * ss(1.5, 4, f)]);
  if (e < .34) { base.hollow = ss(.06, .42, e) * .3; mark(g, P, { ...base, seed, scal, streak: ex.streak ?? 4, dryA: .28 + e * .6, trimA: e * .3, dryB: 0 });
    // it eats itself from inside: a ragged hole opens at the heart of the curl
    if (e > .07 && w > 34) { const k = ss(.02, .36, e), a = a0 + dir * 2.2; bite(g, cx + Math.cos(a) * R * .2, cy + Math.sin(a) * R * .2, R * (.16 + .62 * k), seed + 2, { rim: 3.2, sx: 1.12, sy: .86, rot: a }); } return; }
  // follow-through: the stroke lets go of itself. What stays is the outer edge, as fat commas that thin out and drift apart
  const c = curve(P, 130), j = (ex.tear || [.6]), z = (e - .34) / .66, ends = [.12, ...j, 1], ox = cx - rx, oy = cy - ry, ol = Math.hypot(ox, oy) || 1, pf = base.p;
  for (let i = 0; i < ends.length - 1; i++) { const l = ends[i + 1] - ends[i], A = ends[i] + l * (i ? .02 + .1 * z : .1 + .2 * z), Z = ends[i + 1] - l * (i < ends.length - 2 ? .02 + .06 * z : .1 + .22 * z), W = Math.max(6, w * lerp(.52, .12, Math.pow(z, .55)) * (i % 2 ? 1 : .7)), Q = [];
    for (let k = 0; k <= 12; k++) { const n = Math.round(lerp(A, Z, k / 12) * 129), q = c.pts[n], m = c.nor[n], H = pf(n / 129) * w / 2 * (dir < 0 ? -1 : 1), d = -H * clamp(1 - W / w, 0, 1) * .9; Q.push([q[0] + m[0] * d, q[1] + m[1] * d]); }
    const k = (i - (ends.length - 2) / 2) * z * 20; g.save(); g.translate(ox / ol * k, oy / ol * k + (i ? -5 : 7) * z);
    mark(g, Q, { w: W, p: prof.moon, flip: dir < 0, seed: seed + i * 3, dryA: i % 2 ? .34 : .16, dryB: i % 2 ? .1 : .42, n: Math.max(5, Math.round(W / 4)), gaps: .3 * z, shade: z < .4 ? .34 : 0, out: base.out, roundB: .04, res: 90, color: z > .35 && i === 0 ? LINE : FILL, line: z > .8 || (z > .35 && !i) ? null : { v: -.55, a: .3, b: .72, t: lerp(4, 1.6, z) } }); g.restore(); }
}
const strokeP = (g, P, w, o) => mark(g, P, { w, p: prof.comma, roundB: .1, shade: .34, out: 3.4, ...o });
const drops = (g, L, o) => L.forEach(([x, y, a, r, t]) => drop(g, x, y, a, r, t, o));
// flung drops that fly on: [x, y, angle, r, speed, from, to]
const fling = (g, f, L, o) => L.forEach(([x, y, a, r, sp, t0, t1, gr = .6]) => { if (f < t0 || f > t1) return; const t = f - t0, k = 1 - t / (t1 - t0 + 1), vx = Math.cos(a) * sp, vy = Math.sin(a) * sp + gr * t * 2; drop(g, x + Math.cos(a) * sp * t, y + Math.sin(a) * sp * t + gr * t * t, Math.atan2(vy, vx), r * (.45 + .55 * k), r * (2 + sp * .16), o); });
Object.assign(exports, { frond, strokeP, drops, fling, track });
const TIME = [0, 1, 2, 3, 4, 5, 6.2, 7.2], LAST = 8; // when on the track each drawing is taken. The ninth is the last scraps of it (scraps, below)
/** the last drawing: two small scraps of the curl, thinning out where its head was. [x, y, how far round, radius, width] */
const scraps = (g, L, seed) => L.forEach(([x, y, a, R, w], i) => { const P = Array.from({ length: 9 }, (_, k) => { const t = a + k / 8 * 1.5; return [x + Math.cos(t) * R, y + Math.sin(t) * R]; }); mark(g, P, { w, p: prof.moon, seed: seed + i, dryA: .1, dryB: .3, n: 6, shade: .3, out: 3, roundB: .04, res: 60, line: null }); });
// DRIFT A, "the scroll cloud": long wet tail from the tyre, a head that rolls. +x = away from the car
exports.driftA = (g, i) => {
  if (i === LAST) return scraps(g, [[176, 112, 3.5, 40, 22], [214, 196, -.4, 30, 16]], 91);
  const f = TIME[i];
  if (i === 0) { strokeP(g, [[6, 232], [34, 236], [72, 230], [100, 212]], 36, { seed: 5, dryA: .5, line: { v: -.5, a: .4, b: .8, t: 4 } }); drops(g, [[120, 196, -.7, 5, 16], [96, 188, -1.1, 3.4, 10], [130, 220, -.1, 3.4, 12]]); return; }
  if (i === 1) { strokeP(g, [[-6, 232], [50, 240], [108, 230], [152, 198], [162, 160], [144, 140]], 56, { seed: 6, dryA: .55, line: { v: -.6, a: .45, b: .85, t: 5 } }); drops(g, [[190, 152, -.8, 6, 26], [160, 112, -1.3, 4, 14], [200, 196, -.2, 3.4, 16]]); return; }
  const [cx, cy] = track({ 2: [134, 170], 3: [144, 150], 4: [152, 137], 5: [158, 130], 6.4: [162, 122], 8.4: [170, 110], 10.4: [178, 100] }, f);
  fling(g, i, [[232, 150, -.5, 6, 13, 3, 7], [110, 70, -1.9, 4.4, 10, 3, 7], [262, 120, -.3, 4, 8, 6, 10], [150, 170, .8, 5, 7, 8, 11]]);
  // tall one behind, thrown back over the car side
  frond(g, { 3: [122, 98, 22, 40, .1, 3.8, 30, 228, 0], 4: [122, 74, 31, 54, .1, 5, 30, 228, 0], 5: [123, 62, 35, 60, 0, 5.6, 32, 226, 0], 6.4: [122, 50, 37, 60, -.1, 5.6, 36, 216, .14], 8.4: [118, 34, 38, 54, -.3, 5, 48, 180, .55], 10.4: [110, 20, 38, 44, -.5, 4.2, 70, 140, .9] }, f, -1, 21, { scal: [[.3, .5, .24], [.5, .66, .3]] });
  // runs under the hero and turns up at the front
  frond(g, { 2: [176, 206, 16, 32, 1.8, 2.6, 4, 238, 0], 3: [212, 190, 24, 46, 1.8, 4.2, 0, 240, 0], 4: [234, 180, 30, 56, 1.8, 5.2, 0, 242, 0], 5: [244, 174, 33, 60, 1.75, 5.8, 6, 242, 0], 6.4: [254, 167, 35, 58, 1.6, 5.8, 30, 242, .18], 8.4: [270, 154, 36, 50, 1.3, 5.2, 96, 236, .6], 10.4: [282, 142, 36, 40, 1, 4.4, 150, 220, .9] }, f, -1, 41, { streak: 6, scal: [[.5, .68, .26], [.68, .82, .3]] });
  // small, late, spins off the shoulder
  frond(g, { 4: [214, 76, 15, 30, 3.4, 3.6, 150, 120, 0], 5: [224, 64, 20, 37, 3.4, 4.8, 156, 110, 0], 6.4: [236, 53, 23, 38, 3.4, 5.4, 170, 100, .08], 8.4: [254, 38, 24, 34, 3.4, 5, 206, 80, .5], 10.4: [270, 24, 24, 28, 3.4, 4.4, 230, 62, 1] }, f, 1, 71, { out: 3 });
  frond(g, { 2: [134, 170, 32, 60, 3.35, 4, -4, 232, 0], 3: [144, 150, 41, 78, 3.35, 5.4, -6, 232, 0], 4: [152, 137, 47, 90, 3.3, 6.4, -6, 232, 0], 5: [158, 130, 50, 94, 3.3, 6.9, -2, 230, 0], 6.4: [162, 122, 51, 92, 3.25, 7, 14, 226, .12], 8.4: [170, 110, 53, 80, 3.1, 6.2, 50, 204, .52], 10.4: [178, 100, 54, 62, 2.9, 5, 90, 178, .8] }, f, 1, 11, { streak: 7, scal: [[.24, .42, .2], [.42, .54, .3], [.54, .7, .22]] });
};
// DRIFT B, "the climber": taller, folds back over itself
exports.driftB = (g, i) => {
  if (i === LAST) return scraps(g, [[132, 74, 3.6, 40, 22], [206, 150, -.3, 30, 16]], 191);
  const f = TIME[i];
  if (i === 0) { strokeP(g, [[14, 246], [42, 248], [70, 238], [86, 216]], 32, { seed: 15, dryA: .5, line: { v: -.5, a: .4, b: .8, t: 4 } }); drops(g, [[102, 196, -.9, 5, 18], [118, 232, -.2, 3.6, 14]]); return; }
  if (i === 1) { strokeP(g, [[4, 246], [50, 252], [96, 238], [120, 198], [110, 160], [82, 152]], 52, { seed: 16, dryA: .55, line: { v: -.6, a: .45, b: .85, t: 5 } }); drops(g, [[150, 156, -.9, 6, 26], [98, 120, -1.7, 4, 16]]); return; }
  fling(g, i, [[186, 110, -.6, 6, 12, 3, 7], [50, 90, -2.2, 4.4, 10, 3, 7], [210, 60, -.5, 4.4, 9, 6, 10], [150, 150, .6, 5, 7, 8, 11]]);
  // low one, along the road
  frond(g, { 3: [170, 216, 17, 34, 1.7, 3, 8, 250, 0], 4: [206, 206, 25, 48, 1.7, 4.6, 8, 252, 0], 5: [222, 200, 30, 55, 1.65, 5.4, 14, 253, 0], 6.4: [236, 192, 32, 53, 1.5, 5.6, 40, 252, .2], 8.4: [254, 178, 33, 45, 1.2, 5, 100, 246, .62], 10.4: [268, 166, 33, 36, 1, 4.4, 150, 236, .92] }, f, -1, 131, { scal: [[.5, .68, .26], [.68, .82, .3]] });
  // shoulder, comes out from behind and turns the other way
  frond(g, { 3: [162, 154, 21, 42, 1.2, 3.8, 50, 226, 0], 4: [180, 136, 31, 58, 1.1, 5, 50, 226, 0], 5: [190, 125, 36, 67, 1, 5.7, 52, 224, 0], 6.4: [201, 115, 38, 66, .8, 5.9, 76, 226, .16], 8.4: [224, 104, 37, 54, .5, 5.2, 116, 200, .56], 10.4: [236, 90, 37, 42, .3, 4.4, 150, 180, .9] }, f, -1, 151, { scal: [[.4, .58, .24], [.58, .72, .3]] });
  // small, spins off the top
  frond(g, { 4: [172, 62, 14, 28, 3.5, 3.6, 124, 110, 0], 5: [184, 48, 19, 36, 3.5, 4.8, 128, 100, 0], 6.4: [196, 36, 22, 38, 3.5, 5.4, 140, 84, .06], 8.4: [214, 18, 24, 34, 3.5, 5, 170, 60, .5], 10.4: [230, 2, 24, 28, 3.5, 4.4, 196, 40, .92] }, f, 1, 71, { out: 3 });
  // hero: steep, over the top and away
  frond(g, { 2: [98, 158, 26, 56, 3.4, 3.6, 4, 246, 0], 3: [108, 126, 37, 76, 3.4, 5, 2, 246, 0], 4: [116, 106, 45, 90, 3.35, 6, 2, 246, 0], 5: [120, 95, 49, 95, 3.3, 6.6, 6, 244, 0], 6.4: [123, 85, 51, 93, 3.2, 6.8, 20, 236, .12], 8.4: [128, 68, 53, 80, 3, 6, 50, 200, .5], 10.4: [130, 52, 54, 64, 2.8, 5, 70, 160, .84] }, f, 1, 111, { streak: 8, scal: [[.24, .42, .22], [.42, .55, .32], [.55, .7, .24]] });
};
