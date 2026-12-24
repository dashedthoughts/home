const B = require('./brush.cjs'); const { scroll, mark, drop, bite, hair, curve, lanes, noise1, prof, rng, lerp, clamp, ss, INK, LINE, FILL, SHADE } = B; const { frond, strokeP, drops, fling } = require('./smoke.cjs'); const { Path2D } = require('./canvas.cjs');
const PI = Math.PI, spikeP = u => ss(-.02, .2, u) * Math.pow(1 - u, .72), wedgeP = u => Math.pow(1 - u, .8) * .98 + .02;
// a set of strokes that fuse into one shape: all the ink first, then all the colour
function fused(g, L, { out = 3.6, color = FILL, shade = 0, seed = 1 } = {}) { const Q = L.map((l, i) => { const c = curve(l.P, l.res || 60), o = { w: l.w, p: l.p || spikeP, seed: seed + i * 7, dryA: l.dryA || 0, dryB: l.dryB ?? .3, trimA: l.trimA || 0, trimB: l.trimB || 1, gaps: l.gaps || 0, hollow: l.hollow || 0, roundB: 0, n: l.n }; return { c, o, b: lanes(c, o), l }; }).filter(q => q.b);
  g.lineJoin = 'round'; g.strokeStyle = INK; g.lineWidth = out * 2; for (const q of Q) { g.stroke(q.b); g.save(); g.translate(out * .4, out * .6); g.stroke(q.b); g.restore(); } for (const q of Q) { g.fillStyle = q.l.color || color; g.fill(q.b); }
  if (shade) for (const q of Q) { if (q.l.color) continue; const s = lanes(q.c, { ...q.o, seed: q.o.seed + 3, dryA: .35, dryB: .6, vr: () => [1 - 2 * shade, 1.1] }); if (s) { g.save(); g.clip(q.b); g.fillStyle = SHADE; g.fill(s); g.restore(); } } }
const ray = (cx, cy, a, r0, r1, w, bend = 0, o = {}) => { const c = Math.cos(a), s = Math.sin(a), m = (r0 + r1) / 2; return { P: [[cx + c * r0, cy + s * r0], [cx + c * m - s * bend, cy + s * m + c * bend], [cx + c * r1, cy + s * r1]], w, ...o }; };
const blob = (g, x, y, r, seed, color, out = 0, jag = .16) => { const nz = rng(seed), M = 13, R = Array.from({ length: M }, (_, i) => r * (1 + jag * (nz() * 2 - 1) + (i % 2 ? jag * .7 : -jag * .5))), f = new Path2D(), pt = i => { const a = (i % M) / M * PI * 2 + seed; return [x + Math.cos(a) * R[i % M], y + Math.sin(a) * R[i % M]]; }; for (let i = 0; i <= M; i++) { const p = pt(i), q = pt(i + 1), m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]; i ? f.quadraticCurveTo(p[0], p[1], m[0], m[1]) : f.moveTo(m[0], m[1]); } if (out) { g.strokeStyle = INK; g.lineWidth = out * 2; g.stroke(f); } g.fillStyle = color; g.fill(f); };
// ---- CRASH ---- three sizes that are three drawings, not one scaled
const starBite = (g, x, y, r, n, seed, rim = 3.4) => { const q = rng(seed), f = new Path2D(); for (let i = 0; i < n * 2; i++) { const a = (i + (q() - .5) * .5) / (n * 2) * PI * 2, d = i % 2 ? r * (.42 + .1 * q()) : r * (.8 + .5 * q()); i ? f.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d) : f.moveTo(x + Math.cos(a) * d, y + Math.sin(a) * d); } f.closePath(); g.save(); g.lineJoin = 'round'; g.globalCompositeOperation = 'source-atop'; g.strokeStyle = INK; g.lineWidth = rim * 2; g.stroke(f); g.globalCompositeOperation = 'destination-out'; g.fillStyle = '#000'; g.fill(f); g.restore(); };
const poly = (P) => { const f = new Path2D(); P.forEach((p, i) => i ? f.lineTo(p[0], p[1]) : f.moveTo(p[0], p[1])); f.closePath(); return f; };
/** a chip with four straight sides, long the way it flies */
const shard = (g, x, y, a, L, W, pale, i) => { const c = Math.cos(a), s = Math.sin(a), T = (u, v) => [x + u * c - v * s, y + u * s + v * c], q = [T(L * .62, W * (i % 2 ? .25 : -.3)), T(L * .05, W * .62), T(-L * .5, W * .2), T(-L * .12, -W * .6)], f = poly(q); g.lineJoin = 'miter'; g.miterLimit = 3; g.strokeStyle = INK; g.lineWidth = 6.5; g.stroke(f); g.fillStyle = pale ? LINE : FILL; g.fill(f); g.fillStyle = SHADE; g.fill(poly([q[0], q[1], q[2]])); };
const crash = (N, rad, seed, tilt = 0) => (g, f) => {
  const r = rng(seed), C = 128, LEN = [1, .5, .76, .42, .9, .56, .7, .46], spk = Array.from({ length: N }, (_, i) => ({ a: (i + (r() - .5) * .5) / N * PI * 2 + tilt, l: LEN[i % 8] * (.92 + .16 * r()), w: .75 + r() * .5, b: (r() - .5) * 14, i }));
  const u = Math.min(rad * 2.1 / N, rad * .2); // width of a blade so that neighbours just meet
  const dn = Math.round(N * .7); for (let i = 0; i < dn; i++) { const s = spk[Math.floor((i + .5) * N / dn)], a = s.a + (.5 + (r() - .5) * .3) * PI * 2 / N, sp = .5 + r() * .34, rr = rad * (.05 + .045 * r()), end = 3.4; if (f < 1 || f > end) continue; const D = rad * (.3 + sp * (1 - Math.pow(.55, f - .2))), k = 1 - (f - 1) / 8; drop(g, C + Math.cos(a) * D, C + Math.sin(a) * D + f * f * rad * .005, a, rr * k, rr * (6.4 - f * .45), { ink: 2.4, color: i % 3 === 0 ? LINE : FILL }); }
  if (f === 0) { fused(g, spk.map(s => ray(C, C, s.a, 0, rad * .5 * (s.l > .8 ? 1.25 : s.l * .8), u * .8, 0, { color: LINE, p: wedgeP, dryB: 0 })), { seed, out: 4 }); return; }
  if (f <= 3) { const G = [0, .98, 1.06, 1.1][f], W = [0, 1.75, 1.6, 1.4][f];
    fused(g, spk.map(s => ray(C, C, s.a, 0, rad * G * s.l, u * W * s.w, s.b, { p: wedgeP, dryB: [0, .12, .22, .34][f], gaps: f > 1 ? .22 : 0, n: 9 })), { seed: seed + f, shade: f > 1 ? .3 : .2, out: 4 });
    if (f === 1) fused(g, spk.map(s => ray(C, C, s.a + .1, 0, rad * .62 * (s.l * .7 + .3), u * 1.5 * s.w, 0, { color: LINE, p: wedgeP, dryB: .05 })), { seed: seed + 9, out: 0 });
    if (f === 2) { fused(g, spk.map(s => ray(C, C, s.a + .2, 0, rad * .5 * (s.l * .7 + .3), u * 1.3 * s.w, 0, { color: LINE, p: wedgeP, dryB: .1 })), { seed: seed + 9, out: 0 }); starBite(g, C, C, rad * .2, Math.round(N * .6), seed + 5, 2.6); }
    if (f === 3) starBite(g, C, C, rad * .56, Math.round(N * .7), seed + 6, 4); return; }
  // after the flash: the star has broken. Straight cut shards fly on out, each a chip with a lit half and a dark one, turning a little and getting smaller
  const z = f - 4; spk.filter((s) => s.l > [.45, .5, .7][z]).forEach((s) => { const big = s.i % 2 ? .55 : 1, a = s.a + s.b * .02, D = rad * (.3 + .5 * s.l) * [.86, 1.08, 1.24][z], k = [1, .76, .46][z] * big, L = rad * .46 * k * s.l, W = rad * .23 * k * (.6 + .4 * s.w), t = a + (s.i % 2 ? 1 : -1) * z * .22; shard(g, C + Math.cos(a) * D, C + Math.sin(a) * D, t, L, W, s.i % 3 === 1, s.i); });
};
exports.crashS = crash(8, 100, 5, -.3);
exports.crashM = crash(11, 110, 23, .1);
exports.crashL = crash(14, 118, 61, 0);
// ---- DRIFT SWITCH: one whip of the brush, an open ring, the hand never stops ----
exports.whip = (g, f) => {
  const C = [128, 128], arc = (a0, a1, R, sq = .86, k = 1) => Array.from({ length: 22 }, (_, i) => { const t = i / 21, a = lerp(a0, a1, t), r = R * lerp(1, k, t); return [C[0] + Math.cos(a) * r, C[1] + Math.sin(a) * r * sq]; });
  const A0 = 2.55, S = [.35, 2.6, 5.15, 5.5, 5.5, 5.5, 5.55, 5.6][f], p = u => (.5 + .5 * ss(0, .22, u)) * (1 - .55 * ss(.45, 1, u)), W = [20, 28, 30, 29, 27, 24, 18, 11][f]; // a thin band: the car stands inside it
  if (f === 0) { strokeP(g, arc(A0 - .35, A0 + .5, 92), 22, { p: prof.moon, seed: 3, dryA: .3, dryB: 0, line: { v: -.5, a: .3, b: .7, t: 4 } }); drops(g, [[30, 210, 2.3, 5, 14], [66, 222, 1.6, 3.6, 12]]); return; }
  if (f < 6) { const T = [0, 0, 0, 0, .07, .22][f]; mark(g, arc(A0, A0 + S, 94, .86, 1.04), { w: W, p, seed: 7 + (f > 3 ? 1 : 0), dryA: .06 + T * .5, dryB: [0, .3, .5, .54, .56, .58][f], trimA: T, gaps: [0, .1, .3, .42, .5, .55][f], hollow: [0, 0, 0, .03, .1, .2][f], shade: .36, out: 3.6, roundB: 0, res: 180, n: 11, line: f > 4 ? null : { v: -.55, a: .12 + T, b: .5, t: 3.6 } });
    if (f > 1) mark(g, arc(A0 + 1.1, A0 + 1.1 + Math.min(S * .72, 3.4), 116 + f, .86), { w: 7 - f * .6, p: prof.moon, seed: 17, dryB: .5, dryA: .1 * f, color: LINE, out: 2.6, n: 5, res: 120, roundB: 0 }); }
  else { const T = f - 6; for (const [a, b, r, w] of [[A0 + 1.5 + T * .3, A0 + 3.2, 98, 14], [A0 + 3.0 + T * .3, A0 + 4.5, 102, 11], [A0 + 4.3 + T * .3, A0 + 5.6, 98, 9]]) mark(g, arc(a, b, r + T * 5), { w: w - T * 4, p: prof.moon, seed: 27 + T, dryA: .4, dryB: .3, out: 3, res: 90, roundB: 0, n: 6, gaps: .3, line: null }); }
  const e = A0 + 5.4, ex = C[0] + Math.cos(e) * 98, ey = C[1] + Math.sin(e) * 84; if (f >= 2) fling(g, f, [[ex - 22, ey - 2, e + 1.75, 8, 13, 2, 6], [ex - 14, ey + 12, e + 1.4, 5, 19, 2, 6], [ex - 16, ey - 14, e + 2.15, 4.4, 15, 3, 7], [ex - 4, ey + 16, e + .95, 4.4, 12, 3, 7], [ex - 30, ey - 8, e + 1.95, 5, 21, 2, 5]], { ink: 2.6 });
};
// ---- NEAR MISS: a cut of air, three strokes and a glint ----
exports.near = (g, i) => { const f = [0, 1, 2, 4, 6][i];
  const k = [.4, .95, 1, 1, .95, .9, .85, .8][f], T = [0, 0, .06, .18, .34, .46, .54, .6][f], w = [.7, 1, 1, .88, .72, .58, .46, .34][f];
  for (const [y0, y1, x0, x1, b, W, c, s] of [[196, 58, 60, 176, -34, 34, FILL, 3], [214, 118, 112, 214, -26, 22, LINE, 5], [150, 34, 34, 104, -20, 16, FILL, 9]]) { const X = lerp(x0, x1, k), Y = lerp(y0, y1, k); mark(g, [[x0, y0], [(x0 + X) / 2 + b * .7, (y0 + Y) / 2 + b * .5], [X, Y]], { w: W * w * 1.25, p: prof.moon, seed: s, trimA: T, dryA: .5, dryB: .05, out: 4.4, color: c, n: 7, res: 70, roundB: 0, shade: c === FILL && f < 5 ? .36 : 0 }); }
  if (f > 0 && f < 6) { const q = [0, 1, .8, .66, .44, .24][f], x = 200, y = 44, P = new Path2D(); for (let i = 0; i < 8; i++) { const a = i / 8 * PI * 2 - PI / 2 + f * .12, r = (i % 2 ? 9 : i % 4 ? 34 : 48) * q; i ? P.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r) : P.moveTo(x + Math.cos(a) * r, y + Math.sin(a) * r); } P.closePath(); g.lineJoin = 'round'; g.strokeStyle = INK; g.lineWidth = 8; g.stroke(P); g.fillStyle = LINE; g.fill(P); }
};
// ---- BURNOUT: loop of 8. Fronds are born every 4 drawings and live 13 ----
exports.burn = (g, f) => {
  const L = []; for (let j = 7; j >= 0; j--) { const t = f % 2 + 2 * j, b = Math.floor(f / 2) - j, v = ((b % 4) + 4) % 4; if (t <= 14) L.push([t, v]); }
  for (const [t, v] of L) { const old = ss(8, 15, t), e = old * .3, k = ss(-1, 6.5, t), low = v % 2, x = 26 + t * 15 + 16 * k + (v > 1 ? 7 : 0), y = low ? 172 - k * 14 - t * .9 : 158 - k * (v ? 44 : 62) - t * 1.6, R = lerp(9, [44, 34, 37, 30][v], k) * (1 - .8 * old), rx = -8 + Math.max(0, t - 4) * 13, ry = 186 - Math.max(0, t - 4) * 1.4, wd = lerp(1.7, 1.95, k);
    const q = low ? [x + 16, y, R, R * wd, 1.7 - t * .03, 3 + k * 2.8, rx, ry, e] : [x, y, R, R * wd, 3.35, 3 + k * 3.4, rx, ry, e];
    frond(g, { 0: q, 20: q }, 8, low ? -1 : 1, 41 + v, { scal: low ? [[.45, .62, .26 * k], [.62, .78, .3 * k]] : [[.24, .42, .2 * k], [.42, .56, .3 * k], [.56, .72, .22 * k]], streak: low ? 4 : 7 }); }
  const r = rng(90 + f); fused(g, [-.75, -.42, -.2, -.02].map((a, i) => ray(-8, 188, a * (.8 + .4 * r()), 0, 60 + 50 * r(), 22 - i * 2, 6, { dryB: .5, p: wedgeP })), { seed: 80 + f, out: 3.2, shade: .3 });
};
// ---- NITROUS: loop of 8. One flame, one point: a full root, a white heart, a tip that sways. Smooth all round
exports.nitro = (g, f) => {
  const cy = 64, len = 240 * [1, .9, 1.04, .94, 1.08, .88, 1, .95][f], sway = (u) => Math.sin(f * PI / 4 * 3 - u * 4.4) * 9 * u * u, w = (u) => 25 * (.62 + .38 * ss(0, .16, u)) * Math.pow(1 - u, .8) * (1 + .07 * Math.sin(u * 9 - f * PI / 2) * u);
  const flame = (L, k, dy = 0) => { const N = 40, a = [], b = []; for (let i = 0; i <= N; i++) { const u = i / N, x = 4 + u * L, y = cy + sway(x / 250) + dy * (1 - u); a.push([x, y - w(u) * k]); b.push([x, y + w(u) * k]); } return poly(a.concat(b.reverse())); };
  g.lineJoin = 'round'; const body = flame(len, 1); g.strokeStyle = INK; g.lineWidth = 8; g.stroke(body); g.fillStyle = SHADE; g.fill(body); g.fillStyle = FILL; g.fill(flame(len * .9, .78, -3)); g.fillStyle = LINE; g.fill(flame(len * [.6, .5, .64, .52, .66, .48, .58, .54][f], .42, -2));
};
// ---- FLAT OUT: two hairlines of three drawings each: there, gone, a thread of it. No outline
exports.streak = (g, f) => {
  const t = f % 3, v = f > 2, [a, b] = v ? [[0, 150], [40, 256], [150, 256]][t] : [[0, 190], [20, 256], [120, 250]][t], N = 40, up = [], lo = [], q = noise1(9 + v * 4), bend = v ? 2.4 : -2;
  for (let i = 0; i <= N; i++) { const u = i / N, x = lerp(a, b, u), h = (v ? 2.7 : 3.3) * [1, .9, .6][t] * Math.pow(Math.sin(PI * clamp(.03 + .95 * Math.pow(u, .75))), .8) * (1 + .3 * q(u * 9)), y = 32 + bend * Math.sin(PI * x / 256); up.push([x, y - h]); lo.push([x, y + h]); }
  const p = poly(up.concat(lo.reverse())); g.strokeStyle = INK; g.lineWidth = 1.6; g.stroke(p); g.fillStyle = FILL; g.fill(p); g.save(); g.clip(p); g.fillStyle = LINE; g.fillRect(a, 24, (b - a) * .3, 40); g.restore();
};
// ---- WALL SCRAPE: loop of 8. Short straight strokes that fan back from the place that touches, and three chips
exports.scrape = (g, f) => {
  const cy = 110, r = rng(900 + f * 7), L = []; for (let i = 0; i < 6; i++) { if ((i * 3 + f) % 5 === 0) continue; const a = -.02 - .17 * i - .05 * r(), far = [168, 190, 150, 140, 104, 84][i] * (.72 + .36 * r()), from = 14 + 40 * r(); L.push(ray(0, cy, a, from, far, 15 - i * 1.1, (r() - .5) * 4, { p: spikeP, dryB: .12, n: 5, color: (i + f) % 4 === 0 ? LINE : null })); }
  fused(g, L, { seed: 9 + f, out: 2.6, shade: .34 });
  for (let i = 0; i < 3; i++) { const t = (f + i * 3) % 8, a = -.2 - .28 * i, D = 70 + t * 17; if (t > 1 && t < 7) shard(g, Math.cos(a) * D, cy + Math.sin(a) * D + t * t * .5, a + t * .3, 20 - t * 1.6, 11 - t * .9, i === 1, i); }
};
// ---- TYRE MARK: 4 drawings of a dry brush pulled along the road: bristles that skip, thin at both ends
exports.lay = (g, f) => {
  const W = 330, H = 30, N = 11, r = rng(400 + f * 11), nz = noise1(500 + f * 31);
  for (let i = 0; i < N; i++) { const v = (i + .5) / N, e = Math.abs(v - .5) * 2, a = W * (.02 + .3 * r() * (.3 + e)), b = W * (1 - (.03 + .46 * r()) * (.35 + e)), y0 = 17 + v * H; let x = a;
    while (x < b) { const l = Math.min(b - x, 40 + 100 * r()), P = [], Q = [], M = 14, h0 = (H / N) * (.62 - .2 * e); for (let k = 0; k <= M; k++) { const u = k / M, X = x + l * u, h = h0 * Math.pow(Math.sin(PI * clamp(.04 + .92 * u)), .5) * (.5 + .5 * ss(0, 40, X - a)) * (.35 + .65 * ss(0, 100, b - X)), y = y0 + 1 * nz(X * .03 + i * .3); P.push([X, y - h]); Q.push([X, y + h]); }
      const p = poly(P.concat(Q.reverse())); g.fillStyle = i > 7 ? SHADE : i === 2 ? LINE : FILL; g.fill(p); x += l + 5 + 30 * r() * (.4 + e); } }
};
