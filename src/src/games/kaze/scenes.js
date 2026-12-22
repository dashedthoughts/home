// KAZE scenes: the story, shown as moving paintings. Eight pictures (painted by src/tools/kaze-paint/c9.py, shipped as
// media/kaze/c9-*.webp), each in four to six planes, with the people drawn from the same figures as the game.
//
//   drawScene(g, id, t, W, H, opts)   paints the whole W x H area at t seconds into the scene; everything is a pure function of t
//       opts.dur      length of the scene in seconds (default SCENES[id].dur); beats stretch to fit
//       opts.reduced  true: a still picture, no camera, no drifting (prefers-reduced-motion)
//       opts.fadeOut  true: the last 0.7 s sink back into ink
//   returns true once the picture is on the paper (until then a calm wash is shown)
//       opts.ink      true: the scene rises out of ink instead of bare wash (for pictures that follow one another)
//   preloadScene(id)   fetch early · dropScenes() let go of the pictures
//
// Space: the origin is the middle of the picture, one unit is a nine-hundredth of its height, y grows downward. From y = 270
// down every picture is dark ink, so white words sit on the lowest fifth. A phone held upright gets the picture on the upper
// two thirds and the ink below it.
import { clamp, lerp, rng, ribbon, makeCanvas, hash } from './brush.js';
import P from './painted.json';
import LAW from './people.json';

const Q = P[9], BASE = 'media/kaze/c9-', TAU = Math.PI * 2;
const ss = (a, b, t) => { const x = clamp((t - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
const SOOT = [27, 23, 20], BLUE = [22, 30, 52];
// px: where an upright phone looks, [share of the scene, x] · tw: how much of the picture it must see across, so that nobody is cut in half · dark: the ink at the foot · wash: the paper before the picture arrives
export const SCENES = {
  prologue_ferry: { p: 'ferry', dur: 14, still: 8, pan: [-46, 60], zoom: [0, 0.03], tw: 780, px: [[0, -30], [1, 10]], dark: BLUE, wash: [118, 134, 160] },
  prologue_letter: { p: 'letter', dur: 14, still: 8, pan: [-14, 14], zoom: [0, 0.05], px: [[0, 0]], dark: SOOT, wash: [34, 30, 26] },
  night1: { p: 'night1', dur: 13, still: 6, pan: [40, -34], zoom: [0, 0.06], fx: -250, tw: 700, px: [[0, -20], [0.42, -190], [1, -230]], dark: SOOT, wash: [150, 84, 56] },
  night2: { p: 'night2', dur: 13, still: 6.5, pan: [-44, 44], zoom: [0, 0.04], tw: 900, px: [[0, -340], [0.2, -320], [0.4, -150], [0.76, -150], [1, -320]], dark: SOOT, wash: [150, 76, 44] },
  night3: { p: 'night3', dur: 14, still: 6.2, pan: [-50, 80], zoom: [0, 0.03], tw: 720, px: [[0, -400], [0.16, -380], [0.5, 400], [1, 440]], dark: BLUE, wash: [112, 128, 156] },
  night4: { p: 'night4', dur: 14, still: 8, pan: [-60, 60], zoom: [0, 0.05], fx: 300, tw: 760, px: [[0, -470], [0.3, -400], [0.72, 430], [1, 450]], dark: BLUE, wash: [122, 138, 168] },
  night5: { p: 'night5', dur: 13, still: 7, pan: [-34, 20], zoom: [0, 0.13], fx: 0, tw: 640, px: [[0, -90], [0.5, 0], [1, 0]], dark: SOOT, wash: [150, 78, 48] },
  ending_house: { p: 'house', dur: 15, still: 9, pan: [-26, 26], zoom: [0, 0.05], fx: 0, tw: 870, px: [[0, 0]], dark: SOOT, wash: [214, 198, 174] },
};

// ---------- the pictures: fetched once, decoded while their scene is showing ----------
const shelf = new Map(); let half = null, cur = null;
function want(name) {
  let e = shelf.get(name); if (e) return e; e = { blob: null, img: null, st: 0 }; shelf.set(name, e);
  if (half === null) { const n = typeof navigator !== 'undefined' ? navigator : {}; half = !!((n.connection && n.connection.saveData) || (n.deviceMemory && n.deviceMemory <= 2)); }
  const url = BASE + name + (half ? '-h' : '') + '.webp';
  if (typeof createImageBitmap === 'function' && typeof fetch === 'function') fetch(url).then((r) => { if (!r.ok) throw new Error(r.status); return r.blob(); }).then((b) => { e.blob = b; e.st = 1; }).catch(() => { e.st = 9; });
  else if (typeof Image !== 'undefined') { const im = new Image(); im.onload = () => { e.img = im; e.st = 3; }; im.onerror = () => { e.st = 9; }; im.src = url; }
  return e;
}
function get(name) { const e = want(name); if (e.st === 1) { e.st = 2; createImageBitmap(e.blob).then((b) => { e.img = b; e.st = 3; }).catch(() => { e.st = 9; }); } return e.st === 3 ? e.img : null; }
const LOG = { on: false, a: [] }; export const measure = (on) => { LOG.on = on; LOG.a = []; return LOG.a; }; // for the check pictures: everybody drawn, where the feet are and how tall he stands
const LS = {}, NS = {}, layersOf = (id) => LS[id] || (LS[id] = Q ? Q.layers.filter((l) => l.name.startsWith(SCENES[id].p + '-')) : []), namesOf = (id) => NS[id] || (NS[id] = ['atlas', ...layersOf(id).flatMap((l) => l.t.map((q) => q[0]))]);
export function preloadScene(id) { if (SCENES[id] && Q) for (const n of namesOf(id)) want(n); }
export function sceneReady(id) { if (!Q) return false; for (const n of namesOf(id)) { const e = shelf.get(n); if (!e || e.st !== 3) return false; } return true; }
export function dropScenes(keep) {
  const pre = keep ? SCENES[keep].p + '-' : null;
  for (const [k, e] of shelf) if (!pre || (k !== 'atlas' && !k.startsWith(pre))) { if (e.img && e.img.close && e.blob) { e.img.close(); e.img = null; e.st = 1; } if (!pre) shelf.delete(k); }
  if (!keep) cur = null;
}

// ---------- the lens ----------
const V = { g: null, W: 0, H: 0, u: 1, cx: 0, cy: 0, x: 0, p: 0, z: 0, fx: 0, fy: 40, t: 0, k: 1, S: null, map: null, still: false, pic: '' };
const U = (f) => V.u * (1 + V.z * f);
const X = (x, f) => V.cx + (V.fx - V.x * (1 + (f - 0.5) * 0.16) - V.p * f) * V.u + (x - V.fx) * U(f);
const Y = (y, f) => V.cy + V.fy * V.u + (y - V.fy) * U(f);
// one plane of the picture; o: { x, y, rot, skew, al, sy } moves it about its own origin
function lay(name, o) {
  const l = V.map[name]; if (!l) return; const g = V.g, f = l.f, k = U(f); if (LOG.on && Q.who[V.pic]) for (const n in Q.who[V.pic]) { const w = Q.who[V.pic][n]; if (w[1] === l.name) LOG.a.push([V.pic, n, w[0], X((o && o.x) || 0, f) + w[2] * k, Y((o && o.y) || 0, f) + w[3] * k, w[4] * k * ((o && o.sy) || 1), Y(LAW.law[V.pic].h, f), 1]); }
  g.save(); g.globalAlpha = (o && o.al !== undefined ? o.al : 1) * V.k;
  g.translate(X((o && o.x) || 0, f), Y((o && o.y) || 0, f)); if (o && o.rot) g.rotate(o.rot); if (o && (o.skew || o.sy)) g.transform(1, 0, o.skew || 0, o.sy || 1, 0, 0);
  for (let i = 0; i < l.t.length; i++) { const t = l.t[i], im = get(t[0]); if (im) g.drawImage(im, t[1] * k, t[2] * k, t[3] * k + (i < l.t.length - 1 ? 0.8 : 0), t[4] * k); }
  g.restore();
}
// a small painted thing with its anchor at (x, y) in plane f
function spr(name, x, y, f, sc = 1, fl = 1, al = 1, rot = 0) {
  const s = Q.sprites[name], im = get('atlas'); if (!s || !im) return; const h = half ? 0.5 : 1, k = (U(f) * sc) / s[6], g = V.g; g.save(); g.globalAlpha = clamp(al, 0, 1) * V.k; g.translate(X(x, f), Y(y, f)); if (rot) g.rotate(rot); if (fl < 0) g.scale(-1, 1);
  g.drawImage(im, s[0] * h, s[1] * h, s[2] * h, s[3] * h, -s[4] * s[6] * k, -s[5] * s[6] * k, s[2] * k, s[3] * k); g.restore();
}
// people: how tall somebody is on the paper follows from who it is (one height chart) and from where the feet stand (one law of perspective per picture), see people.json
const man = (y) => { const q = LAW.law[V.pic]; return q.k * (y - q.h); };
function person(sprite, n, t, per, x, y, f, face = 1, al = 1, rot = 0) {
  const q = Q.stand[sprite], h = LAW.chart[q[1]] * man(y), sc = h / q[0]; spr(typeof t === 'string' ? t : fr(sprite, n, t, per), x, y, f, sc, face, al, rot); if (LOG.on) LOG.a.push([V.pic, sprite, q[1], X(x, f), Y(y, f), h * U(f), Y(LAW.law[V.pic].h, f), al]); return h;
}
const fr = (name, n, t, per) => { const i = Math.floor((((t / per) % 1) + 1) % 1 * n); return i ? name + '.' + i : name; };
// light and mist: one soft disc per colour, laid with 'screen' (light) or plain (mist)
const discs = {};
function disc(r, gr, b) {
  const key = (r << 16) | (gr << 8) | b; if (discs[key]) return discs[key]; const c = makeCanvas(128, 128), g = c.getContext('2d'), q = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  for (let i = 0; i <= 8; i++) q.addColorStop(i / 8, `rgba(${r},${gr},${b},${(Math.pow(1 - i / 8, 2) * (1 + i / 8)).toFixed(3)})`); g.fillStyle = q; g.fillRect(0, 0, 128, 128); return (discs[key] = c);
}
function glow(x, y, f, rx, ry, col, al, add = true) { const g = V.g, k = U(f); g.save(); if (add) g.globalCompositeOperation = 'screen'; g.globalAlpha = clamp(al, 0, 1) * V.k; g.drawImage(disc(...col), X(x, f) - rx * k, Y(y, f) - ry * k, rx * 2 * k, ry * 2 * k); g.restore(); }
const flick = (t, s) => 0.86 + 0.09 * Math.sin(t * 7.3 + s) + 0.05 * Math.sin(t * 17.1 + s * 2.3);
const FIRE = [255, 120, 40], AMB = [255, 190, 96], EMB = ['#ffb04a', '#ff7a2c', '#f04a1c', '#ffd890'];
// embers: each one lives on its own loop, rising (y1 above y0) or settling like ash
function embers(n, seed, x0, x1, y0, y1, f, sp, size, al, drift = 40) {
  const g = V.g, t = V.t, k = U(f); if (V.still) n = n >> 1;
  for (let i = 0; i < n; i++) {
    const a = hash(i, seed), b = hash(i, seed + 1), c = hash(i, seed + 2), q = (a + (t * sp * (0.6 + b * 0.8)) / Math.abs(y1 - y0)) % 1, x = lerp(x0, x1, c) + drift * q * (0.4 + b) + Math.sin(t * (0.8 + a) + i) * 14, y = lerp(y0, y1, q), l = Math.sin(q * Math.PI), r = size * (0.5 + b) * k, sw = Math.sin(t * (2 + c * 3) + i);
    if (l <= 0.02) continue; g.globalAlpha = al * l * (0.55 + 0.45 * Math.sin(t * (5 + 6 * b) + i * 2)) * V.k; g.fillStyle = EMB[i & 3]; g.beginPath(); g.ellipse(X(x, f), Y(y, f), r * 1.5, r * (0.35 + 0.35 * Math.abs(sw)), sw, 0, TAU); g.fill();
  }
  g.globalAlpha = 1;
}
function snow(n, seed, f, sp, size, al, col = '#fff', wind = 60) {
  const g = V.g, t = V.t, k = U(f); g.fillStyle = col; if (V.still) n = n >> 1; g.globalAlpha = al * V.k; g.beginPath();
  for (let i = 0; i < n; i++) { const a = hash(i, seed), b = hash(i, seed + 1), c = hash(i, seed + 2), T = t * sp * (0.7 + 0.6 * b), y = ((c * 1000 + T) % 1000) - 500, x = ((((a * 2000 + T * (wind / 100) + Math.sin(t * 0.7 + i) * 18) % 2000) + 2000) % 2000) - 1000, r = size * (0.45 + 0.9 * b) * k, sx = X(x, f), sy = Y(y, f); if (sx < -9 || sx > V.W + 9) continue; g.moveTo(sx + r, sy); g.ellipse(sx, sy, r, r * 0.86, 0, 0, TAU); }
  g.fill(); g.globalAlpha = 1;
}
const PET = ['#e79ab0', '#f2bccb', '#d97f9a', '#f7d3dc'];
function petals(n, seed, f, sp, size, al, y0 = -330, y1 = 240) {
  const g = V.g, t = V.t, k = U(f); if (V.still) n = n >> 1;
  for (let i = 0; i < n; i++) {
    const a = hash(i, seed), b = hash(i, seed + 1), c = hash(i, seed + 2), T = t * sp * (0.7 + 0.6 * b), h = y1 - y0, q = (c + (T * 0.36) / h) % 1, x = ((a * 1900 + T) % 1900) - 950 + Math.sin(t * 0.9 + i) * 26, y = y0 + h * q + Math.sin(t * 1.3 + i * 2) * 12, w = Math.sin(t * (1.5 + b * 2) + i * 3), r = size * (0.7 + 0.6 * c) * k;
    g.globalAlpha = al * Math.min(1, q * 8, (1 - q) * 8) * V.k; g.fillStyle = PET[i & 3]; g.beginPath(); g.ellipse(X(x, f), Y(y, f), r, r * (0.25 + 0.45 * Math.abs(w)), w * 1.4 + a * 3, 0, TAU); g.fill();
  }
  g.globalAlpha = 1;
}
// slow bands of mist or smoke
function mist(n, seed, y, f, w, h, col, al, sp = 14) { for (let i = 0; i < n; i++) { const a = hash(i, seed), b = hash(i, seed + 1), x = ((((a * 2600 + V.t * sp * (0.6 + b)) % 2600) + 2600) % 2600) - 1300; glow(x, y + (b - 0.5) * h * 1.2, f, w * (0.7 + 0.6 * b), h * (0.6 + a * 0.6), col, al * (0.6 + 0.4 * Math.sin(V.t * 0.3 + i)), false); } }
const PT = new Float32Array(128);
function wisp(x, y, f, h, w, seed, al, col = '#fff') { // steam, a thread of smoke
  const N = 18, t = V.t; for (let i = 0; i < N; i++) { const q = i / (N - 1), a = q * 3.4 - t * 1.1 + seed; PT[i * 2] = X(x + Math.sin(a) * w * q + Math.sin(a * 0.47 + 1) * w * q * 0.8 + q * q * 14, f); PT[i * 2 + 1] = Y(y - h * q, f); }
  ribbon(V.g, PT.subarray(0, N * 2), (q) => (3 + 13 * q) * U(f) * Math.min(1, (1 - q) * 3) * Math.min(1, 0.3 + q * 3), col, al * (0.75 + 0.25 * Math.sin(t * 0.8 + seed)) * V.k); V.g.globalAlpha = 1;
}
const fire = (x, y, f, sc, s, al = 0.9) => spr(fr('flame', 8, V.t + s, 0.86 + (s % 0.3)), x, y, f, sc * (0.94 + 0.08 * Math.sin(V.t * 2.1 + s)), (s * 7) % 2 > 1 ? -1 : 1, al);

// ---------- one: the ferry ----------
function ferry(t, d) {
  lay('sky'); const go = t / d;
  // geese, very far, across the moon
  const g = V.g; g.strokeStyle = 'rgba(28,38,64,.8)'; g.lineWidth = 2.1 * V.u; g.lineCap = 'round'; const gx = lerp(620, 60, go), gy = lerp(-250, -196, go);
  for (let i = 0; i < 9; i++) { const j = (i + 1) >> 1, sd = i & 1 ? 1 : -1, x = X(gx + j * 24 + (sd > 0 ? j * 3 : 0), 0.08), y = Y(gy + sd * j * 9 - (sd < 0 ? j * 3 : 0), 0.08), w = Math.sin(t * 6.4 - j * 0.7 + (i & 1)) * 5 * V.u, s = 8.5 * V.u; g.globalAlpha = V.k; g.beginPath(); g.moveTo(x - s, y - w); g.quadraticCurveTo(x - s * 0.4, y - w * 0.2 - 2 * V.u, x, y); g.quadraticCurveTo(x + s * 0.4, y - w * 0.2 - 2 * V.u, x + s, y - w); g.stroke(); }
  lay('shore'); mist(5, 3, 58, 0.18, 420, 34, [226, 230, 234], 0.75, 9); lay('water');
  // the moon's road on the water, breaking and closing
  for (let i = 0; i < 46; i++) { const q = hash(i, 5), y = 62 + 250 * q * q + 20 * q, w = (16 + 70 * q) * (0.5 + 0.5 * Math.sin(t * (0.9 + hash(i, 6)) + i * 2.1)), x = 300 + (hash(i, 7) - 0.5) * (70 + 210 * q) + Math.sin(t * 0.8 + i) * 5; if (w < 3) continue; g.globalAlpha = 0.85 * V.k; g.fillStyle = '#fdfaf0'; g.beginPath(); g.ellipse(X(x, 0.4), Y(y, 0.4), w * V.u, (1 + 3.2 * q) * V.u, 0, 0, TAU); g.fill(); }
  const bx = lerp(-190, 40, go), by = 190 + Math.sin(t * 1.15) * 3.2, rot = Math.sin(t * 1.15 + 0.9) * 0.011 + Math.sin(t * 0.7) * 0.004, c = Math.cos(rot), s = Math.sin(rot), at = (x, y) => [bx + x * c - y * s, by + x * s + y * c];
  const [mx, my] = at(-248, -12); person('ferryman', 12, t, 3.9, mx, my, 1, 1, 1, rot); lay('boat', { x: bx, y: by, rot }); const [lx, ly] = at(320, -140); glow(lx, ly, 1, 130, 120, AMB, 0.55 * flick(t, 1));
  // ripples leaving the hull
  for (let i = 0; i < 7; i++) { const q = (t * 0.22 + i / 7) % 1; g.globalAlpha = 0.34 * Math.sin(q * Math.PI) * V.k; g.strokeStyle = '#26324f'; g.lineWidth = (3 - 2 * q) * V.u; g.beginPath(); g.ellipse(X(bx - 10, 1), Y(by + 26 + 34 * q, 1), (300 + 130 * q) * V.u, (8 + 26 * q) * V.u, 0, 0.12 * Math.PI, 0.88 * Math.PI); g.stroke(); }
  mist(4, 9, 150, 0.8, 420, 26, [232, 235, 238], 0.35, 22); lay('near'); g.globalAlpha = 1;
}

// ---------- two: the letter, written stroke by stroke, then given to the lamp ----------
// a running hand on one line of bones: [x, y up, pressure]; the letters of a word join into one stroke
const HAND = {
  C: [1.36, [[1.2, 1.72, 0.5], [1.12, 2.04, 0.7], [0.68, 2.12, 0.8], [0.2, 1.5, 1.2], [0.08, 0.8, 1.35], [0.36, 0.1, 1.1], [0.86, 0, 0.9], [1.24, 0.42, 0.4]]],
  o: [1.02, [[0.52, 0.97, 0.6], [0.2, 0.86, 0.9], [0.08, 0.45, 1.1], [0.26, 0.04, 0.9], [0.56, 0.1, 0.6], [0.72, 0.5, 0.5], [0.58, 0.95, 0.5], [0.6, 0.8, 0.35], [0.94, 0.82, 0.3]]],
  m: [1.42, [[0.1, 0.96, 0.5], [0.17, 0.5, 1], [0.15, 0, 1.1], [0.22, 0.55, 0.35], [0.44, 1, 0.5], [0.57, 0.75, 0.95], [0.55, 0, 1.1], [0.62, 0.55, 0.35], [0.84, 1, 0.5], [0.98, 0.75, 0.95], [0.96, 0.2, 1.1], [1.1, 0, 0.8], [1.34, 0.28, 0.35]]],
  n: [1.02, [[0.1, 0.96, 0.5], [0.17, 0.5, 1], [0.15, 0, 1.1], [0.22, 0.55, 0.35], [0.44, 1, 0.5], [0.58, 0.75, 0.95], [0.56, 0.2, 1.1], [0.7, 0, 0.8], [0.94, 0.28, 0.35]]],
  e: [0.84, [[0.34, 0.46, 0.4], [0.6, 0.78, 0.5], [0.44, 1.02, 0.7], [0.16, 0.72, 1], [0.14, 0.26, 1.1], [0.38, 0, 0.8], [0.76, 0.26, 0.35]]],
  h: [1.02, [[0.3, 1.3, 0.4], [0.4, 1.98, 0.55], [0.22, 2.02, 0.8], [0.14, 1.3, 1.1], [0.12, 0, 1.15], [0.2, 0.55, 0.35], [0.42, 1, 0.5], [0.57, 0.75, 0.95], [0.56, 0.2, 1.1], [0.7, 0, 0.8], [0.94, 0.28, 0.35]]],
  r: [0.86, [[0.12, 0.98, 0.5], [0.18, 1.12, 0.8], [0.32, 0.94, 0.7], [0.5, 0.92, 0.8], [0.42, 0.5, 1.1], [0.42, 0.14, 1], [0.56, 0, 0.8], [0.8, 0.28, 0.35]]],
  i: [0.6, [[0.17, 0.97, 0.5], [0.15, 0.5, 1.1], [0.17, 0.12, 1], [0.32, 0, 0.8], [0.54, 0.28, 0.35]], [[0.2, 1.52, 1], [0.27, 1.44, 1.1]]],
  g: [0.98, [[0.6, 0.94, 0.6], [0.26, 0.94, 0.8], [0.08, 0.5, 1.1], [0.26, 0.06, 0.9], [0.52, 0.34, 0.5], [0.66, 0.96, 0.5], [0.63, 0.1, 1.1], [0.54, -0.72, 1.1], [0.28, -0.96, 0.8], [0.14, -0.7, 0.5], [0.5, -0.2, 0.35], [0.92, 0.26, 0.35]]],
  t: [0.68, [[0.18, 0.9, 0.35], [0.32, 1.66, 0.6], [0.22, 1, 1], [0.19, 0.22, 1.1], [0.36, 0, 0.8], [0.62, 0.28, 0.35]], [[-0.08, 1.16, 0.5], [0.3, 1.2, 0.9], [0.7, 1.26, 0.4]]],
  s: [0.8, [[0.3, 0.86, 0.35], [0.4, 1.1, 0.7], [0.36, 0.78, 0.8], [0.56, 0.38, 1.1], [0.36, 0.02, 0.9], [0.12, 0.14, 0.6], [0.42, 0.04, 0.4], [0.74, 0.28, 0.35]]],
  w: [1.2, [[0.1, 0.97, 0.5], [0.08, 0.4, 1.1], [0.24, 0.02, 0.9], [0.44, 0.34, 0.5], [0.52, 0.95, 0.4], [0.52, 0.34, 1.1], [0.68, 0.02, 0.9], [0.9, 0.42, 0.5], [0.92, 0.98, 0.4], [0.94, 0.82, 0.35], [1.14, 0.84, 0.3]]],
  d: [1.1, [[0.6, 0.94, 0.6], [0.26, 0.94, 0.8], [0.08, 0.5, 1.1], [0.26, 0.05, 0.9], [0.52, 0.34, 0.5], [0.74, 1.5, 0.4], [0.74, 2.12, 0.6], [0.67, 1.2, 1.1], [0.66, 0.24, 1.1], [0.82, 0, 0.8], [1.06, 0.3, 0.35]]],
  B: [1.42, [[0.34, 2.12, 0.9], [0.28, 1, 1.35], [0.22, 0, 1.1]], [[0.02, 1.72, 0.5], [0.46, 2.2, 0.8], [1.04, 1.92, 1.1], [0.92, 1.32, 0.9], [0.44, 1.12, 0.5], [0.98, 1.02, 0.8], [1.2, 0.52, 1.25], [0.82, 0, 1], [0.12, 0.08, 0.5]]],
  '.': [0.4, null, [[0.1, 0.06, 1.2], [0.17, 0, 1.3]]],
};
let hand = null; // { S: [{ p: xy pairs, w: widths, a, b }], L }: where along the writing each stroke begins and ends
function writeOut(lines, size) {
  const S = []; let L = 0, seed = 3;
  const put = (P0, x, y) => {
    if (P0.length < 2) return; const xy = [], w = [];
    for (let i = 0; i < P0.length - 1; i++) {
      const a = P0[Math.max(0, i - 1)], b = P0[i], c = P0[i + 1], d = P0[Math.min(P0.length - 1, i + 2)], n = 9;
      for (let j = 0; j < n + (i === P0.length - 2 ? 1 : 0); j++) { const t = j / n, t2 = t * t, t3 = t2 * t, q = (k) => 0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t2 + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t3); xy.push(x + (q(0) + q(1) * 0.2) * size, y - q(1) * size); w.push(lerp(b[2], c[2], t) * size * 0.17 * (0.86 + 0.3 * hash(xy.length >> 3, seed))); }
    }
    let l = 0; for (let i = 2; i < xy.length; i += 2) l += Math.hypot(xy[i] - xy[i - 2], xy[i + 1] - xy[i - 1]); w[0] *= 0.5; w[w.length - 1] *= 0.3; S.push({ p: new Float32Array(xy), w: new Float32Array(w), a: L, b: L + l }); L += l + size * 0.7; seed++;
  };
  for (const [text, x0, y] of lines) {
    let x = x0;
    for (const word of text.split(' ')) {
      let run = []; const late = [];
      for (const c of word) {
        const G = HAND[c], ox = (x - x0) / size, sh = (q) => q.map((v) => [v[0] + ox, v[1], v[2]]);
        if (c === 'B') { put(sh(G[1]), x0, y); put(sh(G[2]), x0, y); } else { if (G[1]) run = run.concat(sh(G[1])); if (G[2]) late.push(sh(G[2])); }
        x += G[0] * size;
      }
      put(run, x0, y); for (const q of late) put(q, x0, y); x += size * 0.78;
    }
    L += size * 3;
  }
  return { S, L };
}
const BW = 440, BH = 160; let burn = null, sheet = null;
function burnField() { // how far the fire has to travel to reach each spot of the page
  const R = rng(12), F = new Float32Array(BW * BH), oct = [[70, 0.5], [30, 0.28], [11, 0.14], [4, 0.08]].map(([c, a]) => { const w = Math.ceil(BW / c) + 2, h = Math.ceil(BH / c) + 2, v = Float32Array.from({ length: w * h }, () => R()); return { c, a, w, v }; });
  for (let y = 0; y < BH; y++) for (let x = 0; x < BW; x++) { let n = 0; for (const o of oct) { const fx = x / o.c, fy = y / o.c, i = fx | 0, j = fy | 0, u = fx - i, v = fy - j, su = u * u * (3 - 2 * u), sv = v * v * (3 - 2 * v), q = o.v, k = j * o.w + i; n += o.a * lerp(lerp(q[k], q[k + 1], su), lerp(q[k + o.w], q[k + o.w + 1], su), sv); } F[y * BW + x] = Math.hypot((BW * 0.97 - x) / BW, ((BH * 0.02 - y) / BH) * 0.42) + (n - 0.5) * 0.34; }
  return { F, mask: makeCanvas(BW, BH), rim: makeCanvas(BW, BH) };
}
function letter(t, d) {
  const g = V.g, tall = V.H > V.W, k = (tall ? 0.68 : 1) * U(0.8), q = t / d, open = ss(0.03, 0.15, q), wrote = clamp((q - 0.15) / 0.4, 0, 1), fireK = clamp((q - 0.66) / 0.3, 0, 1), lift = ss(0.55, 0.62, q);
  lay('table'); const fl = flick(t, 2); glow(560, -330, 0.55, 900, 620, [255, 176, 92], 0.30 * fl); lay('things'); glow(560, -330, 0.55, 230, 200, AMB, 0.6 * fl);
  if (!hand) hand = writeOut([['Come home.', -338, -34], ['Bring the sword.', -296, 92]], 43);
  if (!burn) burn = burnField();
  const PW = 888, PH = 310, r = Math.min(2, k) || 1, cw = Math.ceil(PW * r), ch = Math.ceil(PH * r), sp = Q.sprites.paper, im = get('atlas'), h = half ? 0.5 : 1; if (!im) return;
  if (!sheet || Math.abs(sheet.width - cw) > cw * 0.08) sheet = makeCanvas(cw, ch); const sw = sheet.width, sh0 = sheet.height, rr = sw / PW, c = sheet.getContext('2d'); c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1; c.clearRect(0, 0, sw, sh0);
  const w0 = PW * lerp(0.08, 1, open); c.drawImage(im, sp[0] * h, sp[1] * h, sp[2] * h * (w0 / PW), sp[3] * h, 0, 0, w0 * rr, PH * rr);
  // the words, as far as the brush has come
  c.save(); c.scale(rr, rr); c.translate(PW / 2, PH / 2); const L = hand.L * wrote; let tip = null;
  for (const s of hand.S) {
    if (s.a > L) { if (!tip) tip = [s.p[0], s.p[1], 1]; break; }
    const n = s.w.length, m = Math.max(2, Math.ceil(n * clamp((L - s.a) / (s.b - s.a), 0, 1))); ribbon(c, s.p.subarray(0, m * 2), (v) => s.w[Math.min(n - 1, Math.round(v * (m - 1)))], '#1a1512', 0.93);
    tip = [s.p[m * 2 - 2], s.p[m * 2 - 1], L < s.b ? 0 : 1];
  }
  c.restore();
  // fire eats in from the corner by the lamp
  let front = null;
  if (fireK > 0 && !V.still) {
    const F = burn.F, mg = burn.mask.getContext('2d'), rg = burn.rim.getContext('2d'), M = mg.createImageData(BW, BH), Rm = rg.createImageData(BW, BH), e = lerp(-0.16, 1.32, fireK * (0.55 + 0.45 * fireK)), md = M.data, rd = Rm.data; front = e;
    for (let i = 0; i < F.length; i++) {
      const v = F[i] - e, j = i * 4; md[j + 3] = v <= 0 ? 0 : v > 0.012 ? 255 : (v / 0.012) * 255;
      if (v > 0 && v < 0.13) { const hot = v < 0.02 ? Math.max(0, 1 - Math.abs(v - 0.008) / 0.012) : 0, char = v < 0.02 ? 1 : Math.pow(1 - (v - 0.02) / 0.11, 1.6); rd[j] = hot > 0 ? 255 : 38; rd[j + 1] = hot > 0 ? 110 + 120 * hot : 22; rd[j + 2] = hot > 0 ? 40 + 60 * hot : 14; rd[j + 3] = 255 * Math.max(hot, char * 0.96); }
    }
    mg.putImageData(M, 0, 0); rg.putImageData(Rm, 0, 0); c.imageSmoothingEnabled = true; c.globalCompositeOperation = 'destination-in'; c.drawImage(burn.mask, 0, 0, sw, sh0); c.globalCompositeOperation = 'source-atop'; c.drawImage(burn.rim, 0, 0, sw, sh0);
  }
  const px = X(0, 0.8), py = Y(tall ? -60 : -46, 0.8), rot = -0.022 + 0.004 * Math.sin(t * 0.5); g.save(); g.translate(px, py); g.rotate(rot);
  if (fireK < 0.98) { g.globalAlpha = 0.5 * V.k * (1 - ss(0, 0.14, fireK)); g.fillStyle = '#000'; g.fillRect((-PW / 2 - 6) * k, (-PH / 2 + 12) * k, (w0 + 2) * k, PH * k); }
  g.globalAlpha = V.k; g.drawImage(sheet, (-PW / 2) * k, (-PH / 2) * k, PW * k, PH * k); g.restore();
  const put = (x, y) => [px + (x * Math.cos(rot) - y * Math.sin(rot)) * k, py + (x * Math.sin(rot) + y * Math.cos(rot)) * k];
  const im2 = (name, x, y, sc, al) => { const s = Q.sprites[name], a = put(x, y), kk = (k * sc) / s[6]; g.save(); g.globalAlpha = clamp(al, 0, 1) * V.k; g.translate(a[0], a[1]); g.rotate(rot); g.drawImage(im, s[0] * h, s[1] * h, s[2] * h, s[3] * h, -s[4] * s[6] * kk, -s[5] * s[6] * kk, s[2] * kk, s[3] * kk); g.restore(); };
  if (fireK < 0.06) im2('roll', -PW / 2 + w0 + 6, 0, 1, 1 - fireK * 16); if (fireK < 0.5) im2('roll', -PW / 2 - 4, 0, 1, 1 - ss(0.3, 0.5, fireK));
  if (front !== null) {
    for (let i = 0; i < 15; i++) {
      const cx = (((i + 0.5) / 15) * BW) | 0; let y = -1; for (let j = BH - 1; j >= 0; j--) { const v = burn.F[j * BW + cx] - front; if (v > 0 && v < 0.03) { y = j; break; } } if (y < 0) continue;
      const a = Math.min(1, fireK * 8, (1 - fireK) * 7), x0 = (cx / BW - 0.5) * PW, y0 = (y / BH - 0.5) * PH; im2(fr('flame', 8, t + i * 0.13, 0.7), x0, y0 + 8, 0.36 + 0.22 * hash(i, 4), 0.9 * a);
      const p0 = put(x0, y0); g.save(); g.globalCompositeOperation = 'screen'; g.globalAlpha = clamp(0.3 * a, 0, 1) * V.k; g.drawImage(disc(...FIRE), p0[0] - 120 * k, p0[1] - 120 * k, 240 * k, 240 * k); g.restore();
    }
    embers(60, 31, -420, 420, 110, -420, 0.8, 130, 3.4, clamp(Math.min(fireK * 5, (1 - fireK) * 9 + 0.35), 0, 1), 70);
  }
  // the brush itself: a bamboo handle, a soft black tip, its shadow a little way off
  if (open > 0.98 && lift < 1 && tip && !V.still) {
    const up = tip[2] ? 0.7 : 0, bob = Math.sin(t * 9) * 1.2, [bx, by] = put(tip[0] + lift * 520, tip[1] - lift * 300 - up * 6 + bob), inK = ss(0.13, 0.16, q) * (1 - ss(0.5, 1, lift)) * V.k;
    const rod = (o, w, col, al, dx = 0, dy = 0) => ribbon(g, new Float32Array(o.flatMap(([a, b]) => [bx + (a * 0.62 + dx) * k, by + (-b + dy) * k])), typeof w === 'function' ? (v) => w(v) * k : () => w * k, col, al * inK), H = [[62, 62], [150, 150], [260, 260], [360, 360]];
    rod([[0, 0], [60, 60], [190, 190], [330, 330]], (v) => 6 + 13 * v, '#000', 0.34, 26 + 40 * lift, 30 + 50 * lift); rod(H, 15, '#2a1d12', 1); rod(H, 11, '#b48f58', 1); rod([[64, 66], [150, 152], [260, 262], [356, 358]], 3, '#ecd6a4', 0.8, -2);
    rod([[190, 190], [198, 198]], 14, '#6d4f2a', 1); rod([[52, 50], [70, 70]], 17, '#17110d', 1); rod([[0, 0], [10, 9], [26, 26], [44, 44], [58, 58]], (v) => 2 + 19 * Math.sin(Math.min(1, v * 1.25) * 1.75), '#120e0b', 1);
  }
  g.globalAlpha = 1;
}

// ---------- night one: the roof comes down, and three children under his coat ----------
function night1(t, d) {
  const falls = [d * 0.24, d * 0.47, d * 0.7], g = V.g; let hit = 0, sh = 0; for (const f of falls) { const a = t - f - 0.95; if (a > 0) { hit = Math.max(hit, Math.exp(-a * 2.2)); sh += Math.exp(-a * 5) * Math.sin(a * 46) * 5; } } if (V.still) hit = sh = 0;
  lay('sky'); glow(330, 20, 0.1, 620, 460, FIRE, 0.42 * flick(t, 1) + hit * 0.3); mist(5, 12, -240, 0.12, 420, 90, [40, 32, 28], 0.4, -18);
  for (let i = 0; i < 5; i++) fire(300 + i * 92, -60 - 26 * (i % 2) + i * 14, 0.29, 1.5 + 0.5 * hash(i, 8), i * 1.7);
  lay('hall', { y: sh * 0.4 + hit * 3 }); for (let i = 0; i < 6; i++) fire(120 + i * 104, 176, 0.31, 0.8 + 0.5 * hash(i, 9), i * 2.3 + 1, 0.85);
  // beams let go of the roof, one after another
  falls.forEach((f0, i) => {
    const a = t - f0; if (a < 0) return; const x0 = [300, 520, 190][i], y0 = -150, y1 = 206, T = 0.95, q = Math.min(1, a / T), y = lerp(y0, y1, q * q), rot = lerp([0.1, -0.35, 0.3][i], [-0.5, 0.42, 0.16][i], q); spr('beam', x0 + q * 26, y + (q >= 1 ? sh * 0.5 : 0), 0.5, 1.05, i & 1 ? -1 : 1, 1, rot);
    if (a <= T) return; const b = a - T;
    for (let j = 0; j < 26; j++) { const an = -Math.PI * hash(j, 20 + i), v = 190 + 330 * hash(j, 24 + i), x = x0 + Math.cos(an) * v * b * 0.9, yy = y1 + Math.sin(an) * v * b + 330 * b * b, l = 1 - b / 1.5; if (l <= 0 || yy > 250) continue; g.globalAlpha = l * V.k; g.fillStyle = EMB[j & 3]; g.beginPath(); g.arc(X(x, 0.5), Y(yy, 0.5), (1.5 + 3 * hash(j, 28)) * V.u, 0, TAU); g.fill(); }
    glow(x0, y1, 0.5, 300, 170, FIRE, 0.6 * Math.exp(-b * 2.4)); fire(x0 - 40, y1 + 14, 0.5, 0.7 * Math.min(1, b), i + 0.4); fire(x0 + 70, y1 + 14, 0.5, 0.55 * Math.min(1, b), i + 2.4);
  });
  lay('wall'); mist(4, 15, 190, 0.7, 360, 44, [96, 62, 48], 0.36, -26);
  // he stands over them; the wind of the fire is in his coat, and he braces at every crash
  lay('giant', { x: -250, y: 278 + sh * 0.3, skew: Math.sin(t * 1.3) * 0.012 + Math.sin(t * 3.1) * 0.004 - hit * 0.02, sy: 1 + Math.sin(t * 1.7) * 0.004 - hit * 0.022 });
  glow(-60, 200, 1, 330, 260, FIRE, 0.10 * flick(t, 4) + hit * 0.16); lay('ground', { y: sh * 0.3 }); embers(90, 41, -900, 900, 280, -470, 0.9, 92, 3, 0.95, -150); lay('front', { x: sh * 0.3 }); embers(16, 45, -900, 900, 420, -470, 1.6, 170, 6.5, 0.8, -260);
}

// ---------- night two: they walk past the silver, the rice and the children ----------
function night2(t, d) {
  const g = V.g; lay('fire'); glow(180, 60, 0.14, 700, 320, FIRE, 0.36 * flick(t, 1)); for (let i = 0; i < 9; i++) fire(-560 + i * 160 + 40 * hash(i, 3), 168, 0.14, 0.75 + 0.75 * hash(i, 4), i * 1.9, 0.8); embers(50, 51, -800, 800, 160, -240, 0.2, 60, 2.4, 0.9, 60); lay('paper');
  { const l = [[-790, -424], [-376, -4], [464, 822]], f = 0.35; g.save(); g.beginPath(); for (const [a, b] of l) g.rect(X(a, f), Y(-184, f), X(b, f) - X(a, f), Y(150, f) - Y(-184, f)); g.clip();
    for (let i = 0; i < 9; i++) { const x = -1500 + (((i * 300 + 40 * hash(i, 5) + t * 104) % 2700) + 2700) % 2700, sc = (man(150) * 1.12) / Q.stand.shade[0]; if (x > -1000 && x < 1000) spr(fr('shade', 12, t + i * 0.41, 1.3), x, 158, f, sc, 1, 0.62 + 0.1 * flick(t, i)); } g.restore(); } lay('room');
  // light from the fire across the boards
  glow(-190, 250, 0.4, 330, 70, FIRE, 0.22 * flick(t, 3)); glow(230, 250, 0.4, 330, 70, FIRE, 0.24 * flick(t, 6));
  // one of them stops in the open screen, bends to the children, and asks. The rest are shadows going by on the paper
  const a0 = d * 0.30, a1 = d * 0.80, sx = 236, v = 150, walk = 1.25; let x = sx, w = 0;
  if (t < a0) x = sx + v * (a0 - t); else if (t > a1) x = sx + v * 1.05 * (t - a1); w = t < a0 ? t - a0 : t - a1; const ask = t >= a0 && t < a1, bend = Math.min(ss(a0 + 0.3, a0 + 1.7, t), 1 - ss(a1 - 1.3, a1 - 0.1, t));
  if (x < 1250) { glow(x, 238, 0.8, 150, 15, [0, 0, 0], 0.55, false); if (ask) { const i = Math.round(bend * 9 + bend * (1 + Math.sin(t * 1.7))); person('soldierask', 12, i ? 'soldierask.' + i : 'soldierask', 0, x, 234, 0.8, -1); } else person('soldier', 12, w, walk, x, 234, 0.8, t < a0 ? -1 : 1); }
  lay('front'); for (let i = 0; i < 7; i++) { const a = Math.max(0, Math.sin(t * 0.9 + i * 2.2)) ** 14; if (a < 0.05) continue; const x = X(450 + 200 * hash(i, 61), 1.15), y = Y((i & 1 ? 168 : 282) + 10 * hash(i, 62), 1.15), r = 17 * a * V.u; g.globalAlpha = a * V.k; g.strokeStyle = '#fff6df'; g.lineWidth = 1.8 * V.u; g.beginPath(); g.moveTo(x - r, y); g.lineTo(x + r, y); g.moveTo(x, y - r); g.lineTo(x, y + r); g.stroke(); }
  mist(4, 16, 250, 1, 420, 40, [60, 40, 32], 0.3, 20); embers(14, 55, -900, 900, 330, -470, 1.5, 80, 5, 0.6, 120);
}

// ---------- night three: a barefoot boy at the gate, and forty lights on the hill turning to follow him ----------
const HILL = [[-130, 160], [60, 146], [230, 112], [340, 60], [480, 40], [600, 6], [720, -30], [900, -40]], HL = [0]; for (let i = 1; i < HILL.length; i++) HL.push(HL[i - 1] + Math.hypot(HILL[i][0] - HILL[i - 1][0], HILL[i][1] - HILL[i - 1][1]));
const along = (P, S, q) => { const L = clamp(q, 0, 1) * S[S.length - 1]; let i = 1; while (i < S.length - 1 && S[i] < L) i++; const u = (L - S[i - 1]) / (S[i] - S[i - 1]); return [lerp(P[i - 1][0], P[i][0], u), lerp(P[i - 1][1], P[i][1], u)]; };
function night3(t, d) {
  const g = V.g, t0 = d * 0.16, v = 1560 / (d * 0.42), bx = -700 + v * Math.max(0, t - t0), seen = t0 + d * 0.255, tn = V.still ? 0 : t;
  lay('sky'); glow(-700, 40, 0.1, 460, 300, FIRE, 0.4 * flick(t, 1)); lay('hill'); for (let i = 0; i < 4; i++) fire(-820 + i * 70, 78, 0.21, 0.9 + 0.4 * hash(i, 7), i * 1.3, 0.85);
  // forty men are forty points of fire on the far road, going down to the burning school. Then one of them sees the boy, and the word runs up the hill: every light flares, stops, and turns
  for (let i = 0; i < 38; i++) {
    const q0 = 0.02 + Math.pow(i / 39, 0.86), turn = seen + q0 * 1.5 + 0.12 * hash(i, 73), go = Math.min(tn, turn), back = Math.max(0, tn - turn - 0.5), q = q0 + 0.018 * (hash(i, 76) - 0.5) + 0.07 - 0.011 * go + 0.016 * back, a = clamp(Math.min(q * 30, (1.0 - q) * 24), 0, 1); if (a < 0.02) continue;
    const [x, y] = along(HILL, HL, q), s = lerp(1.75, 0.55, Math.pow(q, 0.8)), fl = tn > turn ? Math.exp(-(tn - turn) * 1.5) : 0, bob = Math.sin(tn * 5 + i * 2) * 1.6 * s, r = (4.6 * s + 5 * fl * s) * U(0.2), sx = X(x + 5 * hash(i, 74), 0.2), sy = Y(y - 13 * s + bob, 0.2);
    glow(x, y - 13 * s, 0.2, (27 + 60 * fl) * s, (27 + 56 * fl) * s, AMB, a * (0.6 * flick(t, i * 1.7) + 0.4 * fl)); g.globalAlpha = a * V.k; g.fillStyle = '#ff9a3c'; g.beginPath(); g.ellipse(sx + (tn > turn ? -1 : 1) * r * 0.5, sy - r * 0.6, r * 0.85, r * 1.7, (tn > turn ? -0.35 : 0.3), 0, TAU); g.fill(); g.fillStyle = '#fff0c4'; g.beginPath(); g.ellipse(sx, sy, r * 0.5, r * 0.95, 0, 0, TAU); g.fill();
  }
  g.globalAlpha = 1; mist(4, 21, 130, 0.25, 460, 34, [206, 214, 226], 0.45, 10); lay('road');
  // only the nearest two have a man under them
  for (let i = 0; i < 2; i++) {
    const turn = seen + 0.1 + i * 0.45, go = Math.min(tn, turn), back = Math.max(0, tn - turn - 0.45), y = 176 + i * 9, x = [430, 610][i] - 24 * go + 34 * back, face = tn < turn ? -1 : 1, mv = tn < turn || back > 0, h = person('shade', 12, mv && !V.still ? t + i : 0.3, back > 0 ? 0.95 : 1.4, x, y, 0.45, face, 0.86), tx = x + face * h * 0.26, ty = y - h * 0.98, fl = tn > turn ? Math.exp(-(tn - turn) * 1.8) : 0;
    g.globalAlpha = V.k; g.strokeStyle = '#17120f'; g.lineWidth = 2.2 * V.u; g.beginPath(); g.moveTo(X(x + face * h * 0.17, 0.45), Y(y - h * 0.55, 0.45)); g.lineTo(X(tx, 0.45), Y(ty, 0.45)); g.stroke(); spr(fr('torch', 6, t + i, 0.5), tx, ty, 0.45, h / 130, 1, 1, back > 0 ? -0.3 : 0.2); glow(tx, ty - 8, 0.45, 84 + 70 * fl, 78 + 66 * fl, AMB, 0.6 * flick(t, i * 9) + 0.3 * fl); glow(tx, y + 6, 0.45, 80, 10, FIRE, 0.5);
  }
  const run = () => { if (t < t0 - 0.1 || bx > 1200) return; glow(bx, 266, 0.92, 140, 12, [16, 20, 36], 0.6, false); person('boyrun', 12, t, clamp(290 / v, 0.7, 1.2), bx, 262, 0.92, 1); };
  if (bx < -500) { run(); lay('gate'); } else { lay('gate'); run(); }
  lay('near'); embers(26, 75, -960, -100, 230, -430, 0.8, 70, 2.8, 0.9, 260);
}

// ---------- night four: forty who were not pilgrims, and the one who lit the pass for them ----------
const WAY = [[-860, 262], [-780, 250], [-420, 214], [-160, 158], [30, 84], [150, 10], [262, -92]], WL = [0]; for (let i = 1; i < WAY.length; i++) WL.push(WL[i - 1] + Math.hypot(WAY[i][0] - WAY[i - 1][0], WAY[i][1] - WAY[i - 1][1]));
const way = (q) => along(WAY, WL, q);
function night4(t, d) {
  const g = V.g; lay('sky'); mist(5, 31, -120, 0.1, 460, 46, [214, 222, 236], 0.4, 12); lay('far'); mist(5, 33, 40, 0.2, 480, 60, [226, 232, 242], 0.6, 16); lay('path');
  // what is left of the forty: footprints going up into the snow, and a thread of straw hats sinking behind the lip of each drift
  for (let i = 0; i < 9; i++) { const q = 0.565 + i * 0.05 + 0.022 * hash(i, 83) + t * 0.0032, a = clamp(Math.min((1 - q) * 14, (q - 0.55) * 60), 0, 1); if (a < 0.02) continue; const [x, y] = way(q), h = man(y), b = Math.abs(Math.sin(t * 2.1 + i * 1.3)); glow(x, y + 1, 0.45, h * 0.32, h * 0.05, [60, 74, 110], 0.6 * a, false); spr(i % 2 ? 'hat.1' : 'hat', x + (hash(i, 84) - 0.5) * h * 0.2, y - h * (0.03 + 0.03 * b), 0.45, (h * 0.34) / 38, 1, a); }
  for (let i = 0; i < 3; i++) { // three still close enough to be men
    const q = 0.115 + i * 0.155 + t * 0.0062, [x, y] = way(q), h0 = man(y); glow(x - 0.1 * h0, y + 3, 0.45, h0 * 0.42, h0 * 0.05, [40, 52, 86], 0.6, false); const h = person('pilgrim', 12, t + i * 0.47, 1.7, x, y, 0.45, 1);
    // under the straw, once or twice, a hand's breadth of steel finds the lamp
    if (i === 1) { const s = Math.max(0, Math.sin(t * 0.8 + 1.7)) ** 30 * ss(0.3, 0.45, t / d); if (s > 0.04) { const gx = X(x + 0.07 * h, 0.45), gy = Y(y - 0.42 * h, 0.45), r = 36 * s * V.u; g.globalAlpha = s * V.k; g.strokeStyle = '#fffaf0'; g.lineWidth = 2.4 * V.u; g.beginPath(); g.moveTo(gx - r * 0.5, gy + r); g.lineTo(gx + r * 0.5, gy - r); g.moveTo(gx - r * 0.4, gy); g.lineTo(gx + r * 0.4, gy); g.stroke(); } }
  }
  snow(120, 85, 0.3, 34, 1.7, 0.85); mist(4, 36, 210, 0.7, 460, 44, [232, 238, 246], 0.4, 26);
  const fl = flick(t, 1); lay('near'); glow(415, -27, 1.1, 300, 270, AMB, 0.42 * fl); glow(415, -27, 1.1, 90, 90, [255, 226, 160], 0.5 * fl); glow(330, 232, 0.8, 330, 46, AMB, 0.20 * fl);
  for (let i = 0; i < 2; i++) { const q = ((t + i * 1.9) % 3.8) / 3.8; glow(530 - 70 * q, -44 - 26 * q, 1.1, 16 + 50 * q, 10 + 26 * q, [240, 244, 250], 0.5 * Math.sin(Math.min(1, q * 2.2) * Math.PI), false); }
  lay('front', { rot: Math.sin(t * 0.7) * 0.004 }); snow(70, 88, 1.1, 74, 3, 0.95); snow(22, 91, 1.7, 130, 6.5, 0.8);
}

// ---------- night five: the sword changes hands ----------
function night5(t, d) {
  lay('sky'); const f = flick(t, 1); glow(30, 60, 0.1, 760, 460, FIRE, 0.4 * f); mist(5, 61, -270, 0.12, 440, 90, [44, 34, 30], 0.42, 16); for (let i = 0; i < 8; i++) fire(-250 + i * 76, 164, 0.26, 1.2 + 0.9 * hash(i, 63), i * 1.7, 0.62); lay('back'); for (let i = 0; i < 5; i++) fire([-760, -640, -470, 520, 700][i], 172, 0.29, 0.8 + 0.4 * hash(i, 64), i * 2.1, 0.8);
  mist(4, 65, 190, 0.5, 440, 50, [150, 84, 58], 0.36, 14); lay('yard'); embers(50, 66, -900, 900, 250, -470, 0.6, 58, 2.8, 0.95, 110);
  // he bends the last inch toward the boy; the boy takes the weight
  const give = ss(0.18, 0.62, t / d); glow(0, 272, 1, 420, 22, [0, 0, 0], 0.55, false); lay('two', { y: 272, skew: Math.sin(t * 0.9) * 0.004, sy: 1 - give * 0.012 + Math.sin(t * 1.5) * 0.003 }); glow(0, 30, 1, 300, 90, [255, 214, 150], 0.22 * give * f);
  embers(46, 67, -900, 700, -470, 300, 1, 52, 3.4, 0.95, 160); lay('front'); embers(14, 69, -900, 800, -470, 420, 1.6, 90, 6.5, 0.75, 220);
}

// ---------- the house, morning ----------
function house(t, d) {
  const g = V.g, slide = V.still ? 1 : ss(0.05, 0.42, t / d), wind = Math.sin(t * 0.8) * 0.006 + Math.sin(t * 0.33) * 0.005; lay('out'); mist(4, 91, 96, 0.14, 420, 34, [250, 240, 230], 0.7, 12); lay('tree', { rot: wind * 0.35 }); petals(46, 93, 0.35, 64, 4.6, 0.95);
  // the screens slide away from the middle, three to a side, and the morning comes in
  if (slide < 1) {
    const l = V.map.room, tl = l.t[l.t.length - 1], im = get(tl[0]), f = 0.55, k = U(f);
    if (im) {
      const sx = im.width / tl[3], pw = 187; g.save(); g.beginPath(); g.rect(X(-560, f), Y(-114, f), 1120 * k, 294 * k); g.clip(); g.globalAlpha = V.k;
      for (const sd of [-1, 1]) for (let i = 2; i >= 0; i--) { const e = ss(i * 0.1, 0.74 + i * 0.13, slide), x = i * pw + (560 - i * pw + 6) * e, a = sd > 0 ? x : -x - pw; g.drawImage(im, (566 - tl[1]) * sx, (-110 - tl[2]) * sx, 224 * sx, 284 * sx, X(a, f), Y(-114, f), pw * k + 0.8, 290 * k); g.fillStyle = 'rgba(40,30,20,.10)'; g.fillRect(X(a, f), Y(-114, f), pw * k, 290 * k); }
      g.restore();
    }
  }
  lay('room'); glow(0, 300, 0.6, 200 + 460 * slide, 110, [255, 232, 190], 0.34 * slide); glow(0, 0, 0.5, 900, 420, [255, 240, 214], 0.16 * slide);
  if (slide < 1) { g.globalAlpha = 0.28 * (1 - slide) * V.k; g.fillStyle = '#3a2f28'; g.fillRect(0, 0, V.W, V.H); g.globalAlpha = 1; }
  lay('two', { y: 272, skew: Math.sin(t * 0.8) * 0.0035, sy: 1 + Math.sin(t * 1.25) * 0.003 }); for (const [x, s] of [[-66, 0], [66, 2.1], [-58, 4], [74, 5.2]]) wisp(x, 190, 1, 92, 8, s, 0.30, '#6d6258');
  // one petal finds its way to the table and stays
  { const q = ss(0.42, 0.78, t / d), x = lerp(-620, 12, q) + Math.sin(q * 9) * 46 * (1 - q), y = lerp(-170, 219, q) + Math.sin(q * 13) * 24 * (1 - q), r = 7.5 * V.u; if (q > 0) { g.globalAlpha = V.k; g.fillStyle = '#e88aa6'; g.beginPath(); g.ellipse(X(x, 1), Y(y, 1), r, r * (0.4 + 0.4 * Math.abs(Math.cos(q * 14))), q * 7, 0, TAU); g.fill(); } }
  petals(10, 95, 0.9, 58, 6.5, 0.7 * slide, -200, 260); lay('near');
}
const PLAY = { prologue_ferry: ferry, prologue_letter: letter, night1, night2, night3, night4, night5, ending_house: house };

let born = 0, bornT = 0;
const track = (a, q) => { let i = 0; while (i < a.length - 1 && q >= a[i + 1][0]) i++; const n = a[i + 1]; return n ? lerp(a[i][1], n[1], ss(a[i][0], n[0], q)) : a[i][1]; };
// how each picture is cut: [from (second of the story, storyOf), x, y, how near, drift]. Wide first, then very near, then wide again; a stroke
// of the brush turns the page between them. x may follow somebody.
const boat = (t, d) => lerp(-190, 40, t / d), boy = (t, d) => Math.max(-560, -700 + (1560 / (d * 0.42)) * Math.max(0, t - d * 0.16)) + 70;
const SHOTS = {
  prologue_ferry: [[0, 0, 0, 1, 0.03], [6.5, (t, d) => boat(t, d) + 6, 118, 2.5, 0.05], [10.9, 150, -20, 1.32, -0.06]],
  prologue_letter: [[0, 0, 0, 1, 0.03], [21.6, (t, d, tall) => (tall ? 16 : 60), 0, 1.5, 0.05]],
  night1: [[0, 0, 0, 1, 0.03], [4.6, 330, -10, 1.8, 0.07], [8.0, -250, 38, 2.0, 0.05], [15.1, 0, 0, 1.12, -0.09]],
  night2: [[0, 0, 0, 1, 0.03], [4.6, -395, 120, 2.0, 0.05], [8.0, 226, 12, 1.95, 0.05], [15.1, 0, 0, 1.12, -0.09]],
  night3: [[0, -60, 0, 1, 0.03], [4.7, boy, 100, 2.1, 0.04], [8.1, 330, 70, 1.9, 0.07], [15.1, 0, 0, 1.12, -0.09]],
  night4: [[0, 0, 0, 1, 0.03], [4.6, -470, 96, 2.0, 0.05], [8.0, 440, 70, 1.9, 0.06], [15.1, 0, 0, 1.12, -0.09]],
  night5: [[0, 0, 0, 1, 0.04], [6.2, 0, 60, 2.1, 0.07]],
  ending_house: [[0, 0, 0, 1, 0.03], [18.6, 0, 140, 1.95, 0.05], [23.0, 0, 0, 1.0, 0]],
};
export const CUTS = SHOTS; let lastT = 0;
export function drawScene(g, id, t, W, H, opts = {}) {
  const S = SCENES[id]; if (!S) return false; const d = opts.dur || S.dur, still = !!opts.reduced, tall = H > W * 1.05; g.save(); g.globalCompositeOperation = 'source-over';
  if (cur !== id) { cur = id; born = 0; preloadScene(id); if (opts.next) preloadScene(opts.next); dropScenes(id); }
  g.globalAlpha = 1; g.fillStyle = `rgb(${S.wash})`; g.fillRect(0, 0, W, H); const ready = sceneReady(id); if (!ready && Q) for (const n of namesOf(id)) get(n); // starts them decoding
  if (!ready) { if (opts.ink) { g.fillStyle = `rgb(${S.dark})`; g.fillRect(0, 0, W, H); } g.restore(); return false; }
  const ph = tall ? Math.min(H * 0.70, (W / (S.tw || 600)) * 900) : H; V.g = g; V.W = W; V.H = H; V.S = S; V.pic = S.p; V.still = still; V.u = tall ? ph / 900 : Math.max(H / 900, W / 1700); V.cx = W / 2; const top = tall ? Math.max(0, H - ph) * 0.3 : 0; V.cy = top + ph - 450 * V.u; const q = clamp(t / d, 0, 1), e = still ? 0.5 : q * q * (3 - 2 * q) * 0.5 + q * 0.5;
  const T0 = opts.t0 || 0, L = SHOTS[id]; let sn = 0; if (!still) while (sn < L.length - 1 && t + T0 >= L[sn + 1][0]) sn++; const sh = L[sn], sa = sn ? sh[0] - T0 : 0, sb = sn < L.length - 1 ? L[sn + 1][0] - T0 : d, near = sn && sh[3] > 1.3;
  const beat8 = id === 'prologue_letter' ? 12 : 8, tq = Math.max(0, Math.floor(t * beat8 + 1e-6) / beat8); // the camera glides; the drawings are held
  V.t = still ? S.still * (d / S.dur) : tq; const shx = typeof sh[1] === 'function' ? sh[1](V.t, d, tall) : sh[1]; V.x = tall ? (near ? clamp(shx, -440, 440) : track(S.px, still ? V.t / d : q)) : 0; V.p = lerp(S.pan[0], S.pan[1], e) * (tall ? 0.4 : 1); V.z = still ? 0 : lerp(S.zoom[0], S.zoom[1], e); V.fx = tall ? V.x : S.fx || 0;
  {
    if (!born) { born = 1; bornT = t; } V.k = 1; V.map = {}; for (const l of layersOf(id)) V.map[l.name.slice(S.p.length + 1)] = l;
    g.save(); if (tall) { g.beginPath(); g.rect(0, top, W, ph + 1); g.clip(); }
    if (!still) { // the shot: closer, on somebody
      const z = Math.max(1, (sh[3] * (tall ? 0.74 : 1)) * (1 + sh[4] * clamp((t - sa) / Math.max(0.1, sb - sa), 0, 1) - Math.min(0, sh[4]))), hx = W / 2 / z, hy = ph / 2 / z, x0 = clamp(X(shx, near ? 0.9 : 0.5), hx, W - hx), y0 = clamp(Y(sh[2], near ? 0.9 : 0.5) + ph * 0.07 / z, top + hy, top + ph - hy); g.translate(W / 2, top + ph / 2); g.scale(z, z); g.translate(-x0, -y0); }
    PLAY[id](V.t, d); g.restore(); g.globalAlpha = 1;
  }
  // the ink at the foot, where the words go
  const c = S.dark.join(','), end = top + ph, y0 = V.cy + 214 * V.u, gr = g.createLinearGradient(0, y0, 0, end); gr.addColorStop(0, `rgba(${c},0)`); gr.addColorStop(0.36, `rgba(${c},.8)`); gr.addColorStop(1, `rgba(${c},${tall ? 1 : 0.9})`); g.fillStyle = gr; g.fillRect(0, y0, W, end - y0);
  if (tall) { // the picture hangs in the ink like a scroll: its head melts away as its foot does
    g.fillStyle = `rgb(${c})`; g.fillRect(0, end - 1, W, H - end + 1); if (top > 0) { const m = 150 * V.u, u = g.createLinearGradient(0, top, 0, top + m); u.addColorStop(0, `rgba(${c},1)`); u.addColorStop(0.4, `rgba(${c},.6)`); u.addColorStop(1, `rgba(${c},0)`); g.fillRect(0, 0, W, top + 1); g.fillStyle = u; g.fillRect(0, top, W, m); }
  }
  const into = ss(0, still ? 0.4 : 1.3, t - (bornT < 0.6 ? 0 : bornT)), out = opts.fadeOut ? ss(d - 0.7, d, t) : 0, veil = Math.max(1 - into, out); if (veil > 0) { g.globalAlpha = veil; g.fillStyle = `rgb(${out > 0 || opts.ink ? S.dark : S.wash})`; g.fillRect(0, 0, W, H); }
  g.restore();
  if (!still && opts.wipe) for (let i = 1; i < L.length; i++) { const k = t + T0 - L[i][0]; opts.wipe.over(g, W, H, k, i & 1); if (opts.beat && t > lastT) { if (k >= -0.75 && k - (t - lastT) < -0.75) opts.beat('still'); if (k >= -0.3 && k - (t - lastT) < -0.3) opts.beat('wipe'); if (k >= 0.09 && k - (t - lastT) < 0.09) opts.beat('drum'); } } lastT = t;
  return true;
}
