// THE PLUME: all the smoke of one tyre, from the rubber to its last shreds, as one long drawing. x runs away from the tyre, y up.
// It is drawn the way smoke is made. Three flat layers lie on the road, dark below, light, and a thin bright one on top. The road drags the foot along and the air holds the top back, so the layers
// roll up into each other: whorls of very different size are wound into them, slack when they are young and tight when they are old. So the edge, the shade and the light all follow the same roll.
// A place in it is measured twice. q: metres the tyre has gone on since (what the game counts in). p: the same way in heights of the smoke just there, which is what the sheet is laid out in: as much paper for the thin start as for the big end.
const { createCanvas } = require('./canvas.cjs');
const LONG = 14, N = 6, STEP = LONG / N, V0 = -.15, V1 = 1.5; // metres, drawings in the loop, metres a whorl rides on from one to the next, what a cell shows from below to above
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), lerp = (a, b, t) => a + (b - a) * t, ss = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const hash = (n) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
/** how high it stands q metres on, for a plume that is one high */
const high = (q) => .06 + .94 * (.74 * (1 - Math.exp(-q / 1.15)) + .26 * (1 - Math.exp(-q / 7))) / (.74 + .26 * (1 - Math.exp(-2)));
const Q = [], TALL = 1.62; { let q = 0, p = 0; Q.push([0, 0]); while (q < LONG) { const d = .004; p += d / (high(q + d / 2) * TALL); q += d; Q.push([q, p]); } } const PMAX = Q[Q.length - 1][1]; // TALL: metres, for the shape of the whorls
const pOf = (q) => { const k = clamp(q, 0, LONG) / .004, i = Math.min(Q.length - 2, Math.floor(k)); return lerp(Q[i][1], Q[i + 1][1], k - i) + Math.min(0, q) / (high(0) * TALL); };
const qOf = (p) => { let a = 0, b = Q.length - 1; while (b - a > 1) { const m = (a + b) >> 1; if (Q[m][1] < p) a = m; else b = m; } return lerp(Q[a][0], Q[b][0], clamp((p - Q[a][1]) / (Q[b][1] - Q[a][1]), 0, 1)); };
exports.high = high; exports.pOf = pOf; exports.LONG = LONG; exports.STEP = STEP;
/** a slow noise that comes round after LONG metres, so that the loop closes */
const wave = (q, m, s) => { const k = Math.round(LONG / m), x = ((q / LONG) % 1 + 1) % 1 * k, i = Math.floor(x), f = ss(0, 1, x - i); return lerp(hash((i % k) + s * 57), hash(((i + 1) % k) + s * 57), f) * 2 - 1; };
/** swells side by side, wide shallow ones and tight ones, with a crease between them. 0 to 1 */
const swells = (q, m, s) => { const k = Math.round(LONG / m), x = ((q / LONG) % 1 + 1) % 1 * k; let v = 0; for (let i = Math.floor(x) - 1; i <= Math.floor(x) + 1; i++) { const j = ((i % k) + k) % k, c = i + .5 + .7 * (hash(j + s * 41) - .5), r = .42 + .75 * hash(j * 3 + s * 41); const d = (x - c) / r; if (d * d < 1) v = Math.max(v, Math.sqrt(1 - d * d) * Math.min(1, .35 + r * .7)); } return v; };
const cloth = (x, y, s) => { const i = Math.floor(x), j = Math.floor(y), u = ss(0, 1, x - i), v = ss(0, 1, y - j), at = (a, b) => hash(a * 17.3 + b * 91.7 + s); return lerp(lerp(at(i, j), at(i + 1, j), u), lerp(at(i, j + 1), at(i + 1, j + 1), u), v); };
// the whorls. every: metres between them, from, to: metres of their life, r: size in heights, y: where they lie, wind: how far they roll, full: how much of one is a round body of smoke and not only a curl. Few big ones, some middling, many small and tight
const SORTS = [{ every: 2.33, from: .5, to: 99, r: .44, y: .58, wind: 2.7, full: 1.05, s: 1 }, { every: 1.17, from: .22, to: 9, r: .25, y: .66, wind: 2.9, full: .9, s: 2 }, { every: .5, from: .06, to: 2.2, r: .24, y: .55, wind: 2.6, full: .8, s: 3 }, { every: 1.75, from: 1.4, to: 99, r: .17, y: .82, wind: 4.2, full: 0, s: 4 }];
function whorls(f) {
  const L = []; for (const S of SORTS) { const n = Math.round(LONG / S.every); for (let i = -1; i <= n * 2; i++) { const v = ((i % n) + n) % n, a = hash(v + S.s * 31), b = hash(v * 3 + S.s * 77), c = hash(v * 7 + S.s * 13), q = ((v + .8 * (a - .5)) * S.every + f * STEP) % LONG; if (i !== v) continue;
    for (const o of [q, q - LONG]) { const live = ss(S.from, S.from + .45 * S.every, o) * (1 - ss(S.to * .7, S.to, o)); if (live < .02) continue; const age = ss(0, 9, o); if (o < .05) continue; L.push({ x: pOf(o), y: S.y + .16 * (b - .5) + .1 * age, r: S.r * (.65 + .8 * c), a: S.wind * live * (1 + .3 * age) * (.8 + .4 * b), q: o, full: S.full * (.3 + .7 * live) }); } } }
  return L.sort((a, b) => a.r - b.r); // the small ones are wound last, so they are undone first
}
const every = (fn) => Array.from({ length: LONG * 4 + 1 }, (_, i) => +fn(i / 4).toFixed(4));
exports.plume = { bake(n, w, h) {
  const cells = [], K = 3, W = w * K, H = h * K, MX = new Uint8Array(W * H);
  for (let f = 0; f < n; f++) {
    const L = whorls(f), near = [], c = createCanvas(w, h), g = c.getContext('2d'), im = g.createImageData(w, h);
    for (let X = 0; X < W; X++) { const p0 = (X + .5) / W * PMAX, B = L.filter((o) => Math.abs(o.x - p0) < o.r * 2.6 + .9), q0 = qOf(p0); near[X] = q0;
      for (let Y = 0; Y < H; Y++) { let v = V1 - (Y + .5) / H * (V1 - V0), x = p0 - .55 * (v - .15), y = v, body = 0, under = -9; // the whole of it leans back
        for (const o of B) { const dx = x - o.x + .55 * (o.y - .15), dy = y - o.y, d = (dx * dx * .72 + dy * dy) / (o.r * o.r); if (d > 6) continue; if (d < (o.full * (.93 + .1 * swells((Math.atan2(dy, dx) / 6.2832 + 1) * LONG + o.r * 9, LONG / 9, 8))) ** 2) { body = 1; under = Math.max(under, o.r > .2 ? (dx * .42 - dy * .9) / (o.r * o.full) : -9); } const a = o.a * Math.exp(-d), C = Math.cos(a), S = Math.sin(a), sx = dx * .85; x += (sx * C - dy * S) / .85 - dx; y += sx * S + dy * C - dy; }
        const q = qOf(clamp(x + .1, 0, PMAX)) - f * STEP, old = ss(6.2, 14, q0), young = 1 - ss(.2, 1.6, q0);
        let top = .56 + .10 * wave(q, 1.0, 1) + .13 * swells(q, .62, 2), low = .03 + .07 * wave(q, .7, 3) * ss(0, 1, q0) + .20 * Math.max(0, wave(q, 1.75, 4)) * ss(5, 10, q0) + .2 * old + .12 * old * wave(q, 1.2, 4); top = lerp(top, .5, young * .5) * (1 - .15 * old) * (.3 + .7 * ss(0, 1.3, p0));
        let k = 0; if ((body || y < top) && y > low) { k = 1; const tear = .65 * cloth(q * .9 + 3, y * 3.4 + q * .5, 5) + .35 * cloth(q * 2.6, y * 8 - q, 9); if (tear > 1.02 - .62 * old) k = 0; else { const s = .27 + .07 * wave(q, 1.6, 6) + .03 * wave(q, .5, 7), r = top - y; if (y < s || (y > s + .115 && y < s + .115 + .05 * ss(0, .6, wave(q, 1.1, 8)) * ss(2.4, 4, q0)) || (r < 0 && under > .40 + .24 * wave(q, .8, 14))) k = 3;  } }
        MX[Y * W + X] = k; } }
    // no spikes: the edge is as round as a loaded brush leaves it, but for the old smoke, which is torn
    { const sum = new Float32Array(W * H), one = new Float32Array(W * H); for (let Y = 0; Y < H; Y++) { let n = 0; const o = 7; for (let X = -o; X < W; X++) { if (X + o < W && MX[Y * W + X + o]) n++; if (X - o - 1 >= 0 && MX[Y * W + X - o - 1]) n--; if (X >= 0) one[Y * W + X] = n / (2 * o + 1); } } for (let X = 0; X < W; X++) { let n = 0; const o = 7; for (let Y = -o; Y < H; Y++) { if (Y + o < H) n += one[(Y + o) * W + X]; if (Y - o - 1 >= 0) n -= one[(Y - o - 1) * W + X]; if (Y >= 0) sum[Y * W + X] = n / (2 * o + 1); } }
      for (let i = 0; i < W * H; i++) { const q = near[i % W]; if (q > 8 || q < .12) continue; if (sum[i] < .47) MX[i] = 0; else if (!MX[i] && sum[i] > .53) MX[i] = 1; } }
    // what came off on its own while it is young is no smoke but a pebble, and a pinhole or a dab of shade in it is an eye: away with them
    const tidy = (is, then) => { const seen = new Uint8Array(W * H), heap = new Int32Array(W * H); for (let i0 = 0; i0 < W * H; i0++) { if (seen[i0] || !is(MX[i0])) continue; let n = 0, m = 0, q = 99; heap[n++] = i0; seen[i0] = 1; while (m < n) { const i = heap[m++], X = i % W; q = Math.min(q, near[X]); for (const [j, ok] of [[i - 1, X > 0], [i + 1, X < W - 1], [i - W, i >= W], [i + W, i < W * (H - 1)]]) if (ok && !seen[j] && is(MX[j])) { seen[j] = 1; heap[n++] = j; } } const to = then(n / (H * H), q); if (to >= 0) for (let k = 0; k < n; k++) MX[heap[k]] = to; } };
    { /* a brush has a width: no hair of shade */ const was = MX.slice(), O = 2 * K; for (let Y = O; Y < H - O; Y++) for (let X = O; X < W - O; X++) { const i = Y * W + X; if (was[i] !== 3) continue; const o = near[X] < 3 ? O : K, m = (2 * o + 1) ** 2 * .42; let n = 0; for (let b = -o; b <= o; b++) for (let a = -o; a <= o; a++) if (was[i + b * W + a] === 3) n++; if (n < m) MX[i] = 1; } }
    tidy((v) => v > 0, (n, q) => (n < (q < 9 ? .3 : .004) ? 0 : -1)); tidy((v) => !v, (n, q) => (n < (q < 4.5 ? .1 : .003) ? 3 : -1)); tidy((v) => v === 3, (n) => (n < .02 ? 1 : -1));
    // the line: only below it and on the side of the tyre, pressed on and lifted off
    const at = (X, Y) => X >= 0 && X < W && Y >= 0 && Y < H && MX[Y * W + X] > 0;
    for (let py = 0; py < h; py++) for (let px = 0; px < w; px++) { let R = 0, G = 0, B = 0, A = 0; for (let j = 0; j < K; j++) for (let i = 0; i < K; i++) { const X = px * K + i, Y = py * K + j, m = MX[Y * W + X]; if (m) { A++; const e = K * (1.2 + 2.6 * Math.max(0, wave(near[X] - f * STEP, 1.0, 11) + .35)); if (m === 1 && (Y + .5) / H < .75 && !at(X - Math.round(e * .5), Y - Math.round(e))) G++; else if (m === 1) R++; else if (m === 2) G++; else B++; continue; }
      const q = near[X], v = V1 - (Y + .5) / H * (V1 - V0), t = H / (V1 - V0) * .034 * (1 - .6 * ss(5, 12, q)) * clamp(.75 + .9 * wave(q - f * STEP, .8, 12) - .9 * ss(.45, .85, v), 0, 1.5); let on = false; for (let s = 1; s <= t && !on; s++) on = at(X + Math.round(s * .55), Y - Math.round(s * .83)); if (on) A++; }
      const j = (py * w + px) * 4; im.data[j] = A ? 255 * R / A : 0; im.data[j + 1] = A ? 255 * G / A : 0; im.data[j + 2] = A ? 255 * B / A : 0; im.data[j + 3] = 255 * A / (K * K); }
    g.putImageData(im, 0, 0); cells.push(c);
  }
  return { cells, map: () => [0, V1 / (V1 - V0)], box: [0, 0, 1, 1], more: { long: LONG, step: STEP, cell: V1 - V0, way: every((q) => pOf(q) / PMAX), high: every(high) } }; // way: how far along the sheet, high: how high, a number for every quarter of a metre
} };
if (require.main === module) { // node plume.cjs <out.png> [drawings]: as it stands on the road, in metres
  const n = +(process.argv[3] || 2), w = 2048, h = 156, F = exports.plume.bake(n, w, h), S = 140, o = createCanvas(S * LONG, n * 300), g = o.getContext('2d'), T = [[232, 226, 212], [255, 250, 240], [139, 144, 163]]; g.fillStyle = '#2a2730'; g.fillRect(0, 0, o.width, o.height); console.log('p', PMAX.toFixed(2));
  F.cells.forEach((c, i) => { const t = createCanvas(w, h), k = t.getContext('2d'); k.drawImage(c, 0, 0); const d = k.getImageData(0, 0, w, h), a = d.data; for (let j = 0; j < a.length; j += 4) { const v = [a[j], a[j + 1], a[j + 2]]; for (let c = 0; c < 3; c++) a[j + c] = (v[0] * T[0][c] + v[1] * T[1][c] + v[2] * T[2][c]) / 255; } k.putImageData(d, 0, 0);
    for (let X = 0; X < o.width; X++) { const q = X / S, H = high(q) * TALL * (V1 - V0) * S, foot = i * 300 + 270; g.drawImage(t, clamp(pOf(q) / PMAX * w, 0, w - 1), 0, 1, h, X, foot - H * V1 / (V1 - V0), 1, H); } });
  require('fs').writeFileSync(process.argv[2], o.toBuffer('image/png')); }
