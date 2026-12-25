// KAZE world: everything that is not a person. The landscapes are painted offline (src/tools/kaze-paint) and shipped as
// WebP under media/kaze/; this module loads them chapter by chapter, hangs them in depth, and makes them live: wind bends
// the stalks and grass, mist drifts, water glints, birds cross, petals and snow fall in three depths, lamps swing.
// It only reads the sim (s.wind, s.p.x, s.arena, s.phase, s.ch) and never writes to it.
import { INK, clamp, lerp, rng, rgba, ribbon, makeCanvas } from './brush.js';
import { CHAPTERS, groundH } from './data.js';
import { makeWind, stepWind, windAt, callGust } from './wind.js';
import { Birds } from './birds.js';
import P from './painted.json';

const BASE = 'media/kaze/';
const smooth = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
const css = (p) => `rgb(${p.map((v) => Math.round(v * 255)).join(',')})`;
const cssA = (p, a) => `rgba(${p.map((v) => Math.round(v * 255)).join(',')},${a.toFixed(3)})`;
export const HOLD = 8; // the painted world is redrawn this often a second, like the figures; only the camera and the hands are quicker
const FLY = 12; // what the wind carries is redrawn a little oftener
const hash = (n) => { const q = Math.sin(n * 127.1) * 43758.5453; return q - Math.floor(q); };
const NEAR = 0, BACK = 1, GRASS = 2, FRONT = 3, TOP = 4;

// ---------- pictures: files are fetched once per chapter, decoded only while they are near the lens ----------
class Shelf {
  constructor() { this.m = new Map(); this.half = false; this.tick = 0; this.line = []; this.lines = 0; this.go = false; }
  add(name, keep) {
    let e = this.m.get(name); if (e) return e;
    e = { name, blob: null, img: null, st: 0, seen: 0, keep, fade: 0, err: 0 }; this.m.set(name, e);
    const url = e.url = BASE + name + (this.half ? '-h' : '') + '.webp';
    if (typeof createImageBitmap === 'function' && typeof fetch === 'function') { this.line.push(e); this.send(); } else if (typeof Image !== 'undefined') { const im = new Image(); im.onload = () => { e.img = im; e.st = 3; e.keep = true; }; im.onerror = () => { e.st = 9; }; im.src = url; }
    return e;
  }
  // what the lens has asked for comes at once; the rest of the place one by one, when he is on the road (go) and nothing else is wanted
  send() {
    for (let i = 0; i < this.line.length && this.lines < 8; i++) if (this.line[i].want) this.bring(this.line.splice(i--, 1)[0], 'high');
    while (this.go && this.line.length && this.lines < 2) this.bring(this.line.shift(), 'low');
  }
  bring(e, priority) { this.lines++; fetch(e.url, { priority }).then((r) => { if (!r.ok) throw new Error(r.status); return r.blob(); }).then((b) => { e.blob = b; if (e.st === 0) e.st = 1; }).catch(() => { if (e.st === 0) e.st = 9; }).then(() => { this.lines--; this.send(); }); }
  // the picture if it is ready, else null (and it starts to decode)
  get(name) {
    const e = this.m.get(name); if (!e) return null; e.seen = this.tick; if (e.st === 0 && !e.want) { e.want = true; this.send(); }
    if (e.st === 1) { e.st = 2; createImageBitmap(e.blob).then((b) => { if (e.st === 2) { e.img = b; e.st = 3; e.fade = e.fade || 0; } else b.close && b.close(); }).catch(() => { e.st = e.err++ < 2 ? 1 : 9; }); }
    return e.st === 3 ? e : null;
  }
  sweep() { this.tick++; if (this.tick % 90) return; for (const e of this.m.values()) if (!e.keep && e.st === 3 && this.tick - e.seen > 480) { e.img.close && e.img.close(); e.img = null; e.st = 1; } }
  drop(prefix) { for (const [k, e] of this.m) if (k.startsWith(prefix)) { if (e.img && e.img.close) e.img.close(); e.st = 8; this.m.delete(k); } this.line = this.line.filter((e) => e.st !== 8); }
}

// the tooth of the paper, how much of it shows at every dot: two sizes, both seamless. The same for every place, so it is worked out once
let GRAIN = null;
function grain() {
  if (GRAIN) return GRAIN; const N = 256, R = new Float64Array(N * N), A = GRAIN = new Uint8ClampedArray(N * N), W = new Float64Array(N * N); for (let i = 0; i < R.length; i++) R[i] = hash(i * 0.731 + 3);
  for (const [k, w] of [[4, 0.55], [2, 0.45]]) { const M = N / k, at = (a, b) => R[((b % M) * 97 + (a % M) * 13 + k * 401) % (N * N)];
    for (let Y = 0; Y < M; Y++) for (let X = 0; X < M; X++) { const p = at(X, Y), q = at(X + 1, Y), r = at(X, Y + 1), s = at(X + 1, Y + 1); for (let v = 0; v < k; v++) for (let u = 0; u < k; u++) W[(Y * k + v) * N + X * k + u] += lerp(lerp(p, q, u / k), lerp(r, s, u / k), v / k) * w; } }
  for (let i = 0; i < A.length; i++) A[i] = 255 * (clamp((W[i] - 0.6) * 0.42, 0, 0.065) + (R[i] > 0.99 ? 0.03 : 0)); return A;
}

// a pooled falling or drifting thing: leaf, petal, flake
const N_W = 260;

export class World {
  constructor() {
    this.shelf = new Shelf(); this.ch = -1; this.t = 0; this.dev = 0; this.arenaK = 0; this.calm = 0; this.W = makeWind(); this.birdsV = new Birds(); this.gustLevel = 0; this.T = 0; this.tick = -1; this.ftick = -1; this.swayC = new Map(); this.famNext = 2;
    this.wx = Array.from({ length: N_W }, () => ({ on: 0 })); this.wi = 0; this.wAcc = 0; this.flood = { t: 9, dir: 0 }; this.lastPhase = ''; this.duel = 0; this.duel2 = 0; this.fly = []; this.R = Math.random; this.dt = 0; this.reduced = false; this.swayW = 0.3; this.foxT = 0; this.herons = {};
  }
  // ---------- loading ----------
  pick(r) {
    const mem = typeof navigator !== 'undefined' && navigator.deviceMemory, save = typeof navigator !== 'undefined' && navigator.connection && navigator.connection.saveData;
    this.shelf.half = !!(save || (mem && mem <= 2) || r.v.k < 0.95);
  }
  load(ch, now) {
    const C = P[ch + 1]; if (!C) return; const S = this.shelf, pre = 'c' + (ch + 1) + '-';
    S.add(pre + 'atlas', true); if (C.life) S.add(pre + 'life', false); if (C.beasts && P[0]) S.add('c0-life', false); for (const k of C.skies) S.add(pre + k[1], false);
    for (const q of C.giants || []) S.add(pre + q[0], false); for (const l of C.layers) for (const t of l.t) S.add(pre + t[0], false);
    if (now && P[0]) S.add('c0-atlas', true);
  }
  setChapter(ch, r) {
    if (this.ch < 0) this.pick(r);
    if (ch === this.ch) return; const old = this.ch; this.ch = ch; this.C = P[ch + 1] || null; this.pre = 'c' + (ch + 1) + '-'; this.dev = 0; this.next = false; this.W.call = null; this.hello = 2.6; this.W.seed = 3 + ch * 7; this.swayC.clear(); this.glow = null; this.tile = null; this.fly.length = 0; for (const p of this.wx) p.on = 0;
    if (old >= 0) for (let i = 1; i <= 5; i++) if (i !== ch + 1 && i !== ch + 2) this.shelf.drop('c' + i + '-');
    this.load(ch, true); if (!this.C) return;
    const C = this.C, z = [[], [], [], [], []]; for (const p of C.props) z[p[2]].push({ sp: p[0], x: p[1], f: p[3], dy: p[4], sc: p[5], fl: p[6] ? -1 : 1, a: p[7], flex: p[8] * (/^rice/.test(p[0]) ? 1.7 : /^bend/.test(p[0]) ? 3.4 : 1), seed: ((p[1] * 0.137) % 1 + 1) % 1 }); this.z = z;
    this.beasts = (C.beasts || []).map((b, i) => ({ y: 0, p: 2, sc: 1, d: 1, ...b, i, X: b.x, Y: b.y || 0, D: b.d || 1, st: b.k, t: i * 1.7, wait: 0, a: 1, vx: 0, vy: 0, bow: 0, ph: i * 2.4, sp: 1 })); this.paper = css(C.paper); this.nearF = (C.layers.find((l) => l.name === 'near') || { f: 0.6 }).f; this.midF = (C.layers.find((l) => l.name === 'mid') || { f: 0.3 }).f; this.water = C.water || [];
    this.glints = []; const R = rng(40 + ch); for (const w of this.water) { const n = Math.min(26, Math.round((w[1] - w[0]) / 46)); for (let i = 0; i < n; i++) this.glints.push({ x: lerp(w[0], w[1], R()), y: lerp(w[2], w[3], R()), f: w[4], ph: R() * 9, sp: 0.35 + R() * 0.5, i: (R() * 4) | 0, k: 0.35 + 0.65 * R() }); }
  }
  tilesReady(r) { // how much of what is on screen has been painted in
    if (!this.C) return 0; const e = this.shelf.get(this.pre + 'atlas'); return e ? 1 : 0;
  }
  // ---------- per frame ----------
  step(r, s, dt, mode) {
    this.dt = dt; this.t += dt; this.reduced = r.reduced;
    const tk = Math.floor(this.t * (r.reduced ? 4 : HOLD)), ft = Math.floor(this.t * FLY); this.tick = tk; this.T = tk / (r.reduced ? 4 : HOLD); this.beat = ft !== this.ftick; this.ftick = ft; this.shelf.sweep(); this.setChapter(s.ch, r); if (mode === 'play' && !this.shelf.go) { this.shelf.go = true; this.shelf.send(); }
    const v = r.v, fight = !!(s.arena || s.phase === 'standoff'), boss = s.arena && s.arena.boss;
    this.arenaK += ((fight ? 1 : 0) - this.arenaK) * (1 - Math.exp(-dt * 4)); this.calm += ((s.phase === 'standoff' ? 1 : 0) - this.calm) * (1 - Math.exp(-dt * 2));
    this.duel = r.red; this.duel2 = r.red2; void boss;
    this.half = v.W / 2 / (v.k * v.zoom); this.mode = mode; this.s = s;
    if (this.dev < 1 && this.shelf.get(this.pre + 'atlas')) this.dev = Math.min(1, this.dev + dt / 1.4);
    if (!this.next && this.dev >= 1 && s.p.x > (s.len || 6000) * 0.45 && s.ch < 4) { this.next = true; this.load(s.ch + 1); }
    if (s.phase === 'narr' && !s.prologue && this.lastPhase !== 'narr' && this.lastPhase) this.flood = { t: 0, dir: 1 };
    if (s.phase === 'credits' && this.lastPhase === 'ending') this.flood = { t: 0, dir: 1 };
    if (s.card && s.card.t < 0.06 && s.cp === 0 && this.flood.dir !== -1) this.flood = { t: 0, dir: -1 };
    if (s.phase === 'play' && this.flood.dir === 1) this.flood = { t: 0, dir: -1 };
    this.lastPhase = s.phase; this.flood.t += dt;
    this.stepBeasts(s, dt); if (this.hello > 0 && !s.arena && s.phase === 'play' && (this.hello -= dt) <= 0) callGust(this.W, s.p.x + 700, -1, 1.35, 430, 4.2); /* each place shows its wind soon after he comes into it */ stepWind(this.W, s, dt, (CHAPTERS[s.ch] || CHAPTERS[0]).wind); this.gustLevel = clamp(this.W.lvl - 0.45, 0, 1.4); this.stepWeather(r, s, dt);
    const BB = this.C && this.C.birds; this.birdsV.step(this.W, s, dt, this.half || 415, r.v.camX, fight, this.reduced, BB && !s.prologue ? 2 + (s.ch % 2) : 0);
  }
  // THE WIND: ask it here. Signed, + to the right; 0.15 a lull, 0.6 a breeze, over 1 a gust (wind.js). The scarf, the cords, the reeds and the leaves all read this
  windAt(x, y = 60) { return windAt(this.W, x, y); }
  // how far a standing thing leans, on this drawing. It is asked once a drawing and kept: tall things answer late and ring a little after
  sway(x, flex, seed) {
    const k = Math.round(x * 2) + seed * 0.001 + flex; let q = this.swayC.get(k); if (q && q.n === this.tick) return q.v; if (!q) { if (this.swayC.size > 900) this.swayC.clear(); q = { n: -1, v: 0, a: null, d: 0 }; this.swayC.set(k, q); }
    const w = this.windAt(x, 40 + 900 * flex * (flex < 0.1 ? 1 : 0.1)) * 1.02, late = flex < 0.1 ? 0.42 : 0.75; if (q.a == null || this.tick - q.n > 6) { q.a = w; q.d = 0; } q.d = (q.d + (w - q.a) * late) * (flex < 0.1 ? 0.62 : 0.4); q.a += q.d; q.n = this.tick;
    const boil = (hash(this.tick * 3.1 + seed * 77) - 0.5) * 0.05; // no two drawings of the same reed are the same
    return (q.v = (q.a + boil) * flex * 2.4 * (this.reduced ? 0.35 : 1));
  }
  gustAt(x) { return this.windAt(x, 60); }
  addGust(dir, str) { const v = this.v; if (v) callGust(this.W, v.camX - dir * (this.half || 415) * 1.1, dir, str); }
  // the player calls it: it starts at his shoulder and runs on ahead to what he is looking for
  callWind(x, tx) { callGust(this.W, x - 30 * (tx >= x ? 1 : -1), tx >= x ? 1 : -1, 1.6, this.reduced ? 260 : 460); }

  // ---------- drawing helpers ----------
  at(v, x, y, f, fy) { const K = v.k * (1 + (v.zoom - 1) * f); return [v.W / 2 + (x - v.camX * f) * K, v.cy + (y - v.camY * fy + 100) * K, K]; }
  layer(g, v, l, al = 1) {
    const K = v.k * (1 + (v.zoom - 1) * l.f), ox = v.W / 2 - v.camX * l.f * K, oy = v.cy + (100 - v.camY * l.fy) * K, m = l.name === 'ground' ? Math.max(v.W * 0.55, 620 * K) : v.W * 0.55;
    for (const t of l.t) {
      const x0 = ox + t[1] * K, x1 = x0 + t[3] * K; if (x1 < -m || x0 > v.W + m) continue;
      const e = this.shelf.get(this.pre + t[0]); if (!e) continue;
      if (x1 < 0 || x0 > v.W) { e.fade = 1; continue; } // decoded off screen: already dry when it arrives
      e.fade = Math.min(1, (e.fade || 0) + this.dt / 0.7); const y0 = oy + t[2] * K; if (y0 > v.H) continue;
      g.globalAlpha = al * e.fade; g.drawImage(e.img, x0, y0, t[3] * K, t[4] * K);
    }
    g.globalAlpha = 1;
  }
  // THE GREAT SHAPES (tools/kaze-paint/giants.py): one a scene, cut by the edge of the page. They hardly move, so they are far away and very large
  giants(g, v, al) {
    if (al < 0.01) return; for (const q of this.C.giants || []) {
      const K = v.k * (1 + (v.zoom - 1) * q[2]), x0 = v.W / 2 + (q[3] + (q[1] - v.camX) * q[2]) * K, w = q[5] * K; if (x0 > v.W * 1.5 || x0 + w < -v.W * 0.5) continue;
      const e = this.shelf.get(this.pre + q[0]); if (!e) continue; if (x0 > v.W || x0 + w < 0) { e.fade = 1; continue; } e.fade = Math.min(1, (e.fade || 0) + this.dt / 0.7);
      g.globalAlpha = al * e.fade; g.drawImage(e.img, x0, v.cy + (100 + q[4] - (v.camY + groundH(this.ch, q[1])) * 0.05) * K, w, q[6] * K);
    } g.globalAlpha = 1;
  }
  settled(v, l) { // is every tile of this layer that is on screen here, and dry?
    const K = v.k * v.zoom, ox = v.W / 2 - v.camX * l.f * K; for (const t of l.t) { const x0 = ox + t[1] * K; if (x0 + t[3] * K < 0 || x0 > v.W) continue; const e = this.shelf.m.get(this.pre + t[0]); if (!e || e.st !== 3 || e.fade < 1) return false; } return true;
  }
  sprite(name) { const S = this.C && this.C.sprites[name]; if (S) return [S, this.pre + (S[7] ? 'life' : 'atlas')]; const Z = P[0] && P[0].sprites[name]; return Z ? [Z, Z[7] ? 'c0-life' : 'c0-atlas'] : null; }
  // a painted plate or one thing from a chapter's atlas, for the pictures between fights (shift.js): the drawing, or null while it is still being unrolled
  plate(name) { this.shelf.add(name, false); const e = this.shelf.get(name); return e && e.img; }
  cutout(ch, name) { const S = P[ch] && P[ch].sprites[name], img = S && this.plate('c' + ch + '-' + (S[7] ? 'life' : 'atlas')); if (!img) return null; if (!this.shelf.half) return { img, s: S }; const h = S.slice(); for (let i = 0; i < 4; i++) h[i] *= 0.5; h[6] *= 0.5; return { img, s: h }; }
  // draw a sprite with its anchor at screen (x, y); u = pixels per world unit
  put(g, name, x, y, u, a = 1, fl = 1, rot = 0) {
    const q = this.sprite(name); if (!q || a <= 0.004) return false; const e = this.shelf.get(q[1]); if (!e) return false; const S = q[0], h = this.shelf.half ? 0.5 : 1, w = S[2] / S[6], hh = S[3] / S[6];
    g.globalAlpha = a; if (rot) { const c = Math.cos(rot) * u, n = Math.sin(rot) * u; g.setTransform(c * fl, n * fl, -n, c, x, y); } else g.setTransform(u * fl, 0, 0, u, x, y);
    g.drawImage(e.img, S[0] * h, S[1] * h, S[2] * h, S[3] * h, -S[4], -S[5], w, hh); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; return true;
  }
  // bend a standing thing: horizontal slices, each sheared a little more than the one below, so a stalk curves from its root
  bend(g, name, x, y, u, fl, a, B, down) {
    const q = this.sprite(name); if (!q || a <= 0.01) return; const e = this.shelf.get(q[1]); if (!e) return; const S = q[0], hv = this.shelf.half ? 0.5 : 1, H = S[3] / S[6], w = S[2] / S[6], top = y - S[5] * u, bot = top + H * u;
    if (bot < 0 || top > this.v.H) return; const n = Math.abs(B) * H * u < 1.2 ? 1 : H > 260 ? 7 : H > 90 ? 4 : 3, off = (yy) => { const q2 = (down ? yy - y : y - yy) / (H * u); return q2 <= 0 ? 0 : fl * 0 + B * Math.pow(q2, 1.7) * H * u; };
    g.globalAlpha = a; let Y0 = Math.round(top);
    for (let i = 0; i < n; i++) {
      const Y1 = Math.round(top + (bot - top) * (i + 1) / n), dh = Y1 - Y0; if (dh <= 0) continue; if (Y1 < 0 || Y0 > this.v.H) { Y0 = Y1; continue; }
      const r0 = (Y0 - top) / (bot - top), r1 = (Y1 - top) / (bot - top), o0 = off(Y0), o1 = off(Y1), s0 = Math.max(0, r0) * S[3], s1 = Math.min(1, r1) * S[3];
      g.setTransform(u * fl, 0, o1 - o0, dh, x + o0, Y0); g.drawImage(e.img, S[0] * hv, (S[1] + s0) * hv, S[2] * hv, (s1 - s0) * hv, -S[4], 0, w, 1); Y0 = Y1;
    }
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1;
  }
// something close to the lens thins out as he walks behind it, and in a fight behind anyone at all
  clearOf(sp, sx, y, u, v) {
    const q = this.C.sprites[sp]; if (!q) return 1; const K = v.k * v.zoom, w = q[2] / q[6], x0 = sx - Math.max(q[4], w - q[4]) * u, x1 = sx + Math.max(q[4], w - q[4]) * u; if (y - q[5] * u > v.cy + 92 * K) return 1; const thin = Math.min((x1 - x0) / 2, 60 * u), c = sx, s = this.s; let m = 1;
    const near = (wx, floor, pad) => { const X = v.W / 2 + (wx - v.camX) * K, d = (Math.abs(X - c) - thin) / K; m = Math.min(m, lerp(floor, 1, smooth((d - pad) / 90))); };
    near(s.p.x, 0.15, 24); if (this.arenaK > 0.02 && s.foes) { const f = lerp(1, 0.13, this.arenaK); for (const e of s.foes) if (e.st !== 'dead') near(e.x, f, 30); } return m;
  }
  props(g, v, z, fmin = 0, fmax = 9) {
    const L = this.z[z], m = 260;
    for (const p of L) {
      if (p.f < fmin || p.f >= fmax) continue; const K = v.k * (1 + (v.zoom - 1) * p.f), sx = v.W / 2 + (p.x - v.camX * p.f) * K; if (sx < -m * K || sx > v.W + m * K) continue;
      let y = z === FRONT ? v.H + p.dy * v.k : z === TOP ? p.dy * v.k : v.cy + ((p.f === 1 ? -groundH(this.ch, p.x) : 0) + p.dy - v.camY * p.f + 100) * K, a = p.a * (z === BACK || z === GRASS ? 1 - this.arenaK : 1), u = K * p.sc;
      if (z >= FRONT) { u = v.k * p.sc * (v.portrait ? 0.8 : 1); const cx = Math.abs(sx - v.W / 2) / (v.W / 2), k = Math.max(this.arenaK, r01(v.lb)); if (k > 0.01) a *= lerp(1, clamp(cx * 5 - 3.3, 0, 1), k); if (z === FRONT && !this.C.sprites[p.sp]) continue; if (z === FRONT) a *= this.clearOf(p.sp, sx, y, u, v); else { const q = this.C.sprites[p.sp], l = q[4] * u, w2 = q[2] / q[6] * u, x0 = p.fl > 0 ? sx - l : sx + l - w2; if (x0 + w2 > 0) a *= 0.2 + 0.8 * smooth(x0 / (0.1 * v.W) - 0.9); } }
      if (a < 0.02) continue; const wx = p.f === 1 ? p.x : v.camX + (sx - v.W / 2) / K;
      let B = this.sway(wx, p.flex, p.seed); if (z === GRASS || p.sp.startsWith('tuft')) B += this.part ? this.part(wx, p) : 0;
      this.bend(g, p.sp, sx, y, u, p.fl, a, B, z === TOP);
    }
  }
  veil(g, v, a, top = 210, r = null) {
    if (a < 0.01) return; const y0 = v.cy + 100 * v.k * v.zoom, k = v.k * v.zoom, C = r || this.C.paper, G = g.createLinearGradient(0, y0 + 30 * k, 0, y0 - top * k);
    G.addColorStop(0, cssA(C, 0)); G.addColorStop(0.1, cssA(C, a)); G.addColorStop(0.5, cssA(C, a * 0.94)); G.addColorStop(0.75, cssA(C, a * 0.5)); G.addColorStop(1, cssA(C, 0)); g.fillStyle = G; g.fillRect(0, y0 - top * k, v.W, (top + 30) * k);
  }

  // ---------- behind the figures ----------
  back(g, r, s) {
    const v = this.v = r.v; g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; v.lb = r.duel; v.portrait = r.portrait;
    if (!this.C) { this.plain(g, r); return; }
    const C = this.C, x = s.p.x, W = v.W, H = v.H, dev = this.dev, L = (n) => C.layers.find((l) => l.name === n);
    // sky: the light changes along the road
    const cover = (e, a) => { if (!e || a <= 0) return; const im = e.img, q = Math.max(W / im.width, H / im.height), w = im.width * q * 1.07, h = im.height * q * 1.07; e.fade = Math.min(1, e.fade + this.dt / 0.7); g.globalAlpha = a * e.fade; g.drawImage(im, (W - w) / 2 - clamp((v.camX / s.len - 0.5) * 0.04, -0.03, 0.03) * w, 0, w * 1.0, h); g.globalAlpha = 1; };
    const K = C.skies; let i = 0; while (i + 1 < K.length && K[i + 1][0] - 500 < v.camX) i++; const prev = i > 0 && v.camX < K[i][0] ? K[i - 1] : null, base = this.shelf.get(this.pre + (prev || K[i])[1]);
    if (!base || !(base.fade >= 1)) { g.fillStyle = this.paper; g.fillRect(0, 0, W, H); } // (the skies are solid and wider than the page: under a dry one no paper shows)
    if (prev) { cover(base, 1); cover(this.shelf.get(this.pre + K[i][1]), smooth((v.camX - K[i][0] + 500) / 500)); } else cover(base, 1);
    this.sun(g, v, x);
    const far = L('far'), mid = L('mid'), near = L('near'), dim = L('dim'), bk = L('back');
    this.giants(g, v, dev); if (far) this.layer(g, v, far, dev); this.duelSky(g, v); this.birdsV.far(g, v, dev * (1 - this.arenaK)); this.mists(g, v, 0);
    if (mid) this.layer(g, v, mid, dev); this.lives(g, v, mid ? mid.f : 0.3, 0); this.mists(g, v, 1); this.shafts(g, v);
    this.props(g, v, NEAR, 0, this.nearF - 0.01); if (near) this.layer(g, v, near, dev); this.props(g, v, NEAR, this.nearF - 0.01, 9); this.shine(g, v, 0, 0.99); this.lives(g, v, near ? near.f : 0.6, 1);
    this.weather(g, v, 0); if (dim) this.layer(g, v, dim, dev * (1 - 0.65 * this.arenaK)); this.veil(g, v, C.veil || 0.5);
    this.props(g, v, BACK); if (bk) this.layer(g, v, bk, dev * (1 - 0.65 * this.arenaK)); this.spins(g, v); this.lives(g, v, 1, 2); this.lamps(g, v);
    // a fight: the mist comes in behind the two of them and clears the stage
    this.hush(g, v, x); this.clearing(g, v, s); this.interact(g, v, s);
    const gr = L('ground'); if (gr) { const y0 = v.cy + (C.floor || 160) * v.k * v.zoom + 98 * v.k * v.zoom; if (y0 < H) { g.fillStyle = C.floorC ? css(C.floorC) : this.paper; g.fillRect(0, y0, W, H - y0); } if (!this.settled(v, gr)) { const k = v.k * v.zoom; g.fillStyle = this.paper; g.beginPath(); g.moveTo(-9, H + 9); for (let x = -9; x <= W + 30; x += 20) g.lineTo(x, v.cy + (-groundH(this.ch, v.camX + (x - W / 2) / k) - v.camY + 101) * k); g.lineTo(W + 9, H + 9); g.fill();
      // the painted ground is still on its way: one plain stroke in its place, so nobody ever stands on nothing
      g.beginPath(); for (let x = -9; x <= W + 30; x += 12) g.lineTo(x, v.cy + (-groundH(this.ch, v.camX + (x - W / 2) / k) - v.camY + 102.4) * k); g.strokeStyle = '#17161c'; g.lineWidth = 4.6 * k; g.stroke(); } this.layer(g, v, gr, 1); }
    this.under(g, v); this.reflect(g, v); this.lives(g, v, 1, 3); this.shine(g, v, 0.99, 9); this.birdsV.near(g, v, (x) => -groundH(this.ch, x), dev, this.T); if (dev < 1) { g.globalAlpha = 1 - smooth(dev); this.plain(g, r, true); g.globalAlpha = 1; }
  }
  // THE EMPTY PAPER: when blades are out the page is cleared. What stood behind them is a breath of grey, the sun a pale disc; two men and one line of ink
  hush(g, v, x) { const a = this.arenaK; if (a < 0.01) return; g.globalAlpha = 0.87 * a; g.fillStyle = this.paper; g.fillRect(0, 0, v.W, v.H); g.globalAlpha = 1; this.sun(g, v, x, (0.3 + 0.45 * this.duel) * a, this.s && this.s.arena && this.s.arena.boss ? r01(v.lb) : 0); this.giants(g, v, 0.72 * a); this.veil(g, v, 0.97 * a, 230); } // and at body height nothing at all
  // below the line he walks on: paper, not paint
  under(g, v) { const K = v.k * v.zoom, y = v.cy + 100 * K + 7 * K, a = lerp(this.C.water ? 0.15 : 0.4, 0.94, this.arenaK), G = g.createLinearGradient(0, y, 0, y + lerp(46, 20, this.arenaK) * K); G.addColorStop(0, cssA(this.C.paper, 0)); G.addColorStop(1, cssA(this.C.paper, a)); g.fillStyle = G; g.fillRect(0, y, v.W, v.H - y); this.foot(g, v, K); }
  // on an upright page the ground plates (all end at y 190) stop above the bottom edge: their last strip dries out into the paper instead of ending in a ruled line
  foot(g, v, K) { const y1 = v.cy + (290 - v.camY) * K; if (y1 >= v.H) return; const y0 = y1 - 84 * K, C = this.C.floorC || this.C.paper, G = g.createLinearGradient(0, y0, 0, y1); G.addColorStop(0, cssA(C, 0)); G.addColorStop(0.55, cssA(C, 0.62)); G.addColorStop(0.94, cssA(C, 1)); G.addColorStop(1, cssA(C, 1)); g.fillStyle = G; g.fillRect(0, y0, v.W, y1 - y0 + 2); }
  // until the paint arrives: a wash of paper and one line of ink to stand on
  plain(g, r, keep) {
    const v = r.v, a0 = g.globalAlpha, C = CHAPTERS[this.ch] || CHAPTERS[0]; if (!keep) { g.fillStyle = C.paper; g.fillRect(0, 0, v.W, v.H); const G = g.createLinearGradient(0, 0, 0, v.H * 0.7); G.addColorStop(0, rgba(INK, 0.13)); G.addColorStop(1, rgba(INK, 0)); g.fillStyle = G; g.fillRect(0, 0, v.W, v.H); }
    const k = v.k * v.zoom, pts = []; for (let x = -20; x <= v.W + 20; x += 24) { const wx = v.camX + (x - v.W / 2) / k; pts.push(x, v.cy + (-groundH(this.ch, wx) - v.camY + 100) * k + 2 * k); }
    ribbon(g, pts, (u) => (3 + 2 * Math.sin(u * 23)) * k, INK, 0.85 * a0, 0);
  }
  sun(g, v, x, m = 1, up = 0) { // up: a duel with a master has its sun, even where the road has none
    const L = this.C.sun; if (!L || !L.length) return; let i = 0; while (i + 1 < L.length && L[i + 1][0] - 450 < v.camX) i++;
    let q = L[i]; if (i > 0 && v.camX < L[i][0]) { const p = L[i - 1], t = smooth((v.camX - L[i][0] + 450) / 450); q = p[4] === 0 ? [0, q[1], q[2], q[3], q[4] * t] : L[i][4] === 0 ? [0, p[1], p[2], p[3], p[4] * (1 - t)] : p.map((a, j) => lerp(a, q[j], t)); }
    const D = this.C.duel, e = D ? smooth(this.duel) : 0, sx = D ? lerp(q[1], D[0], e) : q[1], sy = D ? lerp(q[2], D[1], e) : q[2], sc = D ? lerp(q[3], D[2] * (1 + 0.12 * this.duel2), e) : q[3], al = Math.max(q[4], e, up), dy = v.portrait ? v.gy / v.H - 0.5 : 0; this.sunAt = al > 0.05 ? [sx * v.W, sc * (v.portrait ? 0.85 : 1)] : null;
    this.put(g, 'sun', sx * v.W, (sy + dy) * v.H, sc * v.k * (v.portrait ? 0.85 : 1), al * this.dev * m); 
  }
  // the duel: wet black cloud bleeds down from the top of the sheet; deeper when he stops holding back
  duelSky(g, v) {
    const e = smooth(this.duel); if (e < 0.01) return; const u = v.W / 1000, d2 = this.duel2;
    this.put(g, 'storm1', v.W * (0.5 + Math.sin(this.T * 0.05) * 0.02), lerp(-240, -70 + 60 * d2, e) * u, u * 1.15, 0.22 * d2 * e, -1);
  }
  mists(g, v, pass) {
    const u = v.k * v.zoom, w = this.mistW = (this.mistW ?? 0.3) + (this.windAt(v.camX, 90) - (this.mistW ?? 0.3)) * Math.min(1, this.dt * 0.5); if (this.mistN !== this.tick) { this.mistX = (this.mistX || 0) + w / HOLD; this.mistN = this.tick; } for (let i = 0; i < 3; i++) {
      const f = 0.12 + 0.16 * pass + i * 0.05, sp = 14 + i * 7, L = 1700, X = ((i * 610 + pass * 340 + this.mistX * sp - v.camX * f) % L + L) % L - L / 2, y = -[62, 128, 34][i] - pass * 14 + Math.sin(this.T * 0.11 + i * 2) * 8;
      this.put(g, 'mist' + i, v.W / 2 + X * u, v.cy + (100 + y) * u, u * 1.15, (this.C.mistA || 0.8) * (0.75 + 0.25 * Math.sin(this.T * 0.17 + i * 1.7)) * this.dev, i % 2 ? -1 : 1);
    }
  }
  shafts(g, v) {
    const L = this.C.shafts; if (!L) return; for (let i = 0; i < L.length; i++) { const f = 0.8, [sx, sy, K] = this.at(v, L[i] * f, 40, f, f); if (sx < -300 * K || sx > v.W + 420 * K) continue; this.put(g, 'shaft', sx, sy, K, (0.55 + 0.3 * Math.sin(this.T * 0.23 + i * 2.1)) * this.dev, 1, Math.sin(this.T * 0.07 + i) * 0.012); }
  }
  shine(g, v, f0, f1) {
    const G = this.glints; if (!G) return; for (const q of G) { if (q.f < f0 || q.f >= f1) continue; const [sx, sy, K] = this.at(v, q.x + Math.sin(this.T * 0.3 + q.ph) * 14, q.y, q.f, q.f); if (sx < -90 * K || sx > v.W + 90 * K || sy > v.H + 10) continue; const a = Math.sin(this.T * q.sp + q.ph); if (a > 0.05) this.put(g, 'rip' + q.i, sx, sy, K * q.k, a * 0.75 * this.dev, q.i % 2 ? 1 : -1); }
  }
  // the sun lying in standing water below the path
  reflect(g, v) {
    const L = this.C.refl, q = this.sunAt; if (!L || !q) return; let a = 0; for (const [x0, x1] of L) a = Math.max(a, clamp(Math.min(v.camX - x0 + 120, x1 - v.camX + 120) / 300, 0, 1)); if (a < 0.02) return;
    const K = v.k * v.zoom, y = v.cy + (100 + (this.C.reflY ?? 40)) * K; this.put(g, 'refl', q[0] + Math.sin(this.T * 0.6) * 3 * K, y, K * q[1], a * (0.8 + 0.12 * Math.sin(this.T * 0.9)) * this.dev); this.put(g, 'refl', q[0] + Math.sin(this.T * 0.47 + 2) * 7 * K, y + 3 * K, K * q[1] * 1.02, a * 0.22 * this.dev, -1);
  }
  spins(g, v) { const L = this.C.spin; if (L) for (const q of L) { const [sx, sy, K] = this.at(v, q[1], q[2] - groundH(this.ch, q[1]), q[3], q[3]); if (sx > -200 * K && sx < v.W + 200 * K) this.put(g, q[0], sx, sy, K * (q[5] || 1), this.dev, 1, this.reduced ? 0.3 : this.T * q[4]); } }
  lamps(g, v) {
    const L = this.C.lamps; if (!L) return; for (let i = 0; i < L.length; i++) { const q = L[i], f = q[4] || 1, [sx, sy, K] = this.at(v, q[0], q[1] - (f === 1 ? groundH(this.ch, q[0]) : 0), f, f); if (sx < -120 * K || sx > v.W + 120 * K) continue;
      const fl = this.reduced ? 1 : 0.88 + 0.07 * Math.sin(this.T * 7.3 + i * 4) + 0.05 * Math.sin(this.T * 13.1 + i); if (q[3]) this.put(g, 'glow', sx, sy + (q[2] ? 14 : 0) * K, K * q[3] * (0.96 + 0.05 * fl), 0.9 * fl * this.dev); if (q[2]) this.put(g, q[2], sx, sy, K * (q[5] || 1), this.dev, 1, this.sway(q[0], 0.09, i * 0.37)); }
  }
  // small inhabitants: [sprite, x, y, layer pass, frames, fps, vx, range, scale]
  lives(g, v, f, pass) {
    this.drawBeasts(g, v, f, pass); const L = this.C.smoke; if (!L) return; for (let i = 0; i < L.length; i++) { const q = L[i]; if (q[3] !== pass) continue; const T = this.T + i * 3.7, R = q[7] || 1, go = q[6] ? ((T * Math.abs(q[6])) % R) : 0, x = q[1] + (q[6] < 0 ? -go : go), [sx, sy, K] = this.at(v, x, q[2] - (f === 1 ? groundH(this.ch, x) : 0), f, f); if (sx < -120 * K || sx > v.W + 120 * K) continue;
      const fr = this.reduced ? 0 : Math.floor(T * q[5]) % q[4], a = q[6] ? Math.min(1, go / 30, (R - go) / 30) : 1; if (q[0].startsWith('smoke')) { this.smoke(g, sx, sy, K * (q[8] || 1), i); continue; } this.put(g, fr ? q[0] + '.' + fr : q[0], sx, sy, K * (q[8] || 1), a * this.dev, q[6] < 0 ? -1 : 1); }
  }
  // ---------- what lives here: every creature is posed frame by frame (beast_cast.py, story_cast.py) and minds its own business until he comes by ----------
  // a list entry: k kind, x, y (above the path, or above datum in the far layers), p pass (0 far, 1 near, 2 path), f its own parallax, sc scale, d facing, r range, w and b the work and the bow of a villager
  stepBeasts(s, dt) {
    const L = this.beasts; if (!L || !L.length) return; const cam = this.camX0 ?? s.p.x, half = this.half || 415, fight = !!s.arena, still = this.reduced;
    for (const b of L) {
      const f = b.f || (b.p === 2 ? 1 : b.p ? this.nearF : this.midF), off = b.X - cam * f; if (Math.abs(b.x - cam * f) > half + 900) { if (b.st === 'gone' || b.st === 'fly' || b.st === 'run') { b.st = b.k; b.X = b.x; b.Y = b.y; b.a = 1; b.D = b.d; b.t = b.i; } continue; }
      if (Math.abs(off) > half + 260) { if (b.st === 'fly' || b.st === 'run' && b.k === 'deer') b.st = 'gone'; if (b.k !== 'fox') continue; }
      const d = cam + off - s.p.x, ad = Math.abs(d), away = d >= 0 ? 1 : -1, loud = fight && ad < 720; b.t += dt; b.near = ad;
      switch (b.k) {
        case 'crow': case 'heron': {
          const H = b.k === 'heron', scare = loud || ad < (H ? 210 : 80);
          if (b.st === b.k) {
            if (scare) { b.wait += dt; if (b.wait > (b.i * 0.37) % 0.5) { b.st = still ? 'fade' : 'up'; b.t = 0; b.D = H && !fight ? away : (b.i % 3 ? away : -away); } } else b.wait = 0;
            if (H && !still && b.st === b.k) { const T = b.t % 17; if (T < 11) { b.pose = 1; b.X += b.D * 25 * b.sc * dt; if ((b.X - b.x) * b.D > (b.r || 60)) b.D = -b.D; } else { if (b.pose) b.t0 = b.t; b.pose = 0; } }
          } else if (b.st === 'up') { if (b.t > (H ? 0.35 : 0.2)) b.X += b.D * (H ? 60 : 70) * dt; if (b.t >= (H ? 10 / 12 : 8 / 16)) { b.st = 'fly'; b.t = 0; b.vx = b.D * (H ? 70 : 100); b.vy = 20; } }
          else if (b.st === 'fly') { const top = H ? 135 : 170 + (b.i * 31) % 70; b.vx += (b.D * top - b.vx) * dt * 1.4; b.vy += ((H ? 42 : 70 + (b.i * 17) % 50) - b.vy) * dt * 1.6; b.X += b.vx * dt; b.Y -= b.vy * dt; }
          else if (b.st === 'fade') { b.a = Math.max(0, b.a - dt * 1.5); if (!b.a) b.st = 'gone'; }
          break;
        }
        case 'deer': {
          if (b.st === 'deer' && (ad < 400 || loud)) { b.st = 'look'; b.t = 0; } else if (b.st === 'look') { if (b.t > 0.85) { b.st = 'stand'; b.t = 0; } }
          else if (b.st === 'stand') { if (loud || ad < 175) { b.wait += dt; if (b.wait > (b.i * 0.31) % 0.4) { b.st = still ? 'fade' : 'run'; b.t = 0; b.D = away; b.vx = 0; } } else if (ad > 560) { b.st = 'back'; b.t = 0; } }
          else if (b.st === 'back') { if (b.t > 0.85) { b.st = 'deer'; b.t = 0; } } else if (b.st === 'run') { b.vx += (270 * b.sc - b.vx) * dt * 5; b.X += b.D * b.vx * dt; }
          else if (b.st === 'fade') { b.a = Math.max(0, b.a - dt * 1.5); if (!b.a) b.st = 'gone'; } break;
        }
        case 'fox': { // it keeps ahead of him along the wall, and sits to see whether he follows
          if (b.st === 'fox' && d > -40 && d < 300 && Math.abs(b.X - b.x) < 4 && !fight) { b.st = 'go'; b.t = 0; }
          if (b.st === 'go') { const quick = d < 170 || Math.abs(s.p.vx || 0) > 150, sp = (quick ? 205 : 80) * (still ? 0.6 : 1); b.vx += (sp - b.vx) * Math.min(1, dt * 5); b.X += b.d * b.vx * b.sc * 1.05 * dt; b.D = b.d; b.ph += dt * b.vx * 1.05 / (b.vx > 130 ? 108 : 52) * 12; if ((b.X - b.x) * b.d > b.r) { b.st = 'fox'; b.D = -b.d; b.t = 0; b.vx = 0; } } break;
        }
        case 'carp': { const go = ad < 130 ? 3.4 : 1; b.sp += (go - b.sp) * Math.min(1, dt * (go > b.sp ? 7 : 0.8)); b.ph += dt * 0.42 * b.sp * (still ? 0.3 : 1) * b.d; b.t += dt * (b.sp - 1); break; }
        case 'man': {
          const see = (ad < 270 || (b.bow > 0 && ad < 340) || loud) && b.b; if (see && b.bow === 0 && !loud && Math.floor(b.t * (b.fps || 12)) % (b.n || 12)) break; const u = clamp(b.bow + (see ? dt : -dt) * (still ? 9 : 1), 0, 1.15); if (u > 0 && b.bow === 0) b.D = -away; b.bow = u; if (u === 0 && b.D !== b.d) { b.D = b.d; b.t = 0; }
          b.mv = !u && b.v && !still && ad < 620 && Math.abs(b.X + b.v * dt - b.x) < b.r; if (b.mv) { b.X += b.v * dt; b.wt = (b.wt || 0) + dt; } break; // he sets out when the ronin comes in sight
        }
        case 'banner': b.ph += dt * (still ? 0 : 4 + 9 * Math.min(1.5, Math.abs(this.windAt(b.X, 120)))); break;
        default: break;
      }
    }
  }
  drawBeasts(g, v, f0, pass) {
    this.camX0 = v.camX; const L = this.beasts; if (!L) return; const still = this.reduced, T = (b, n, fps) => (still ? 0 : Math.floor(b.t * fps) % n), once = (b, n, fps) => (still ? n - 1 : Math.min(n - 1, Math.floor(b.t * fps)));
    for (const b of L) {
      if (b.p !== pass || b.st === 'gone') continue; const f = b.f || f0, [sx, sy, K] = this.at(v, b.X, b.Y - (f === 1 ? groundH(this.ch, b.st === 'fly' ? b.x : b.X) : 0), f, f); if (sx < -150 * K || sx > v.W + 150 * K) continue;
      let n = '', i = 0, a = b.a * (b.al || 1) * this.dev * (1 - this.arenaK); if (a < 0.02) continue; const u = K * b.sc;
      switch (b.k) {
        case 'crow': if (b.st === 'up') { n = 'crowup'; i = once(b, 8, 16); } else if (b.st === 'fly') { n = 'crowfly'; i = T(b, 10, 17); } else { n = 'crowsit'; i = T(b, 12, 5); } break;
        case 'heron': if (b.st === 'up') { n = 'heronup'; i = once(b, 10, 12); } else if (b.st === 'fly') { n = 'heron'; i = T(b, 10, 9); } else if (b.pose === 0 && !still) { n = 'heronfish'; i = Math.min(13, Math.floor((b.t - (b.t0 || 0)) * 2.6)); } else { n = 'heronwalk'; i = T(b, 16, 6.5); } break;
        case 'deer': if (b.st === 'look') { n = 'deerlook'; i = once(b, 10, 12); } else if (b.st === 'back') { n = 'deerlook'; i = 9 - once(b, 10, 12); } else if (b.st === 'stand') { n = 'deerstand'; i = T(b, 8, 5); } else if (b.st === 'run') { n = 'deerrun'; i = T(b, 12, 20); } else { n = 'deergraze'; i = T(b, 12, 6); } break;
        case 'fox': if (b.st === 'go') { n = b.vx > 130 ? 'foxrun' : 'foxtrot'; i = Math.floor(b.ph) % 12; } else { n = 'foxsit'; i = T(b, 12, 6); } break;
        case 'cat': n = b.near < 190 ? 'catlook' : b.t % 13 > 8 ? 'catwash' : 'catsit'; i = T(b, 12, n === 'catwash' ? 9 : 7); break;
        case 'kid': n = 'kidwave'; i = b.near < 340 ? T(b, 12, 12) : 0; break;
        case 'banner': n = b.w || 'banner'; i = Math.floor(b.ph) % 12; { const w = this.windAt(b.X, 120); if (w < -0.12) b.D = -1; else if (w > 0.12) b.D = 1; } break;
        case 'man': if (b.bow > 0) { n = b.b; i = Math.min(15, Math.floor(b.bow * 14)); } else { n = b.w; i = b.v ? Math.floor((b.wt || 0) * 12) % 12 : T(b, b.n || 12, b.fps || 12); } break;
        case 'carp': { // seen from above, through moving water: laid flat, turned along its own circle
          const rx = (b.r || 90), ry = rx * 0.34, c = Math.cos(b.ph), q = Math.sin(b.ph), h = Math.atan2(ry * c * b.d, -rx * q * b.d) + Math.sin(b.t * 0.7) * 0.1, nm = b.w || 'carpa', fr = still ? 0 : Math.floor(b.t * 11) % 12, Z = this.sprite(fr ? nm + '.' + fr : nm), e = Z && this.shelf.get(Z[1]); if (!e) break;
          const S = Z[0], hv = this.shelf.half ? 0.5 : 1; g.globalAlpha = a * (0.62 + 0.2 * Math.sin(b.t * 0.9 + b.i)); g.setTransform(Math.cos(h) * u, Math.sin(h) * u * 0.55, -Math.sin(h) * u, Math.cos(h) * u * 0.55, sx + rx * c * K, sy + ry * q * K); g.drawImage(e.img, S[0] * hv, S[1] * hv, S[2] * hv, S[3] * hv, -S[4], -S[5], S[2] / S[6], S[3] / S[6]); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; break;
        }
        default: break;
      }
      if (n) this.put(g, i ? n + '.' + i : n, sx, sy, u, a, b.D);
    }
  }
  smoke(g, x, y, u, i) { const w = clamp(this.windAt(this.s.p.x, 80), -1.3, 1.3); for (let j = 0; j < 7; j++) { const t = ((this.T * 0.09 + j / 7 + i * 0.3) % 1), h = t * 150; this.put(g, 'smoke' + (j % 3), x + (Math.pow(t, 1.5) * 120 * w + Math.sin(t * 7 + this.T * 0.3) * 7 * t) * u, y - h * u, u * (0.22 + t * 1.25), Math.min(1, t * 7) * (1 - t) * 0.9 * this.dev, j % 2 ? 1 : -1, t * 0.7); } }
  // the things the sim lets you touch
  interact(g, v, s) {
    const quiet = lerp(1, 0.16, this.arenaK); // while men fight, the stones beside them are a pale wash: nobody is drawn over a black lantern
    for (const e of s.ev) {
      const x = e.x, y = v.cy + (-groundH(this.ch, x) - v.camY + 100) * v.k * v.zoom, K = v.k * v.zoom, sx = v.W / 2 + (x - v.camX) * K; if (sx < -100 * K || sx > v.W + 100 * K) continue;
      if (e.t === 'shrine') { this.put(g, 'shrine', sx, y + 3 * K, K, this.dev * quiet); if (e.blessed) this.smoke(g, sx + 4 * K, y - 20 * K, K * 0.35, 3); }
      else if (e.t === 'haiku') this.put(g, 'haiku', sx, y + 3 * K, K, this.dev * quiet);
      else if (e.t === 'hidden' && !e.done) this.put(g, 'hidden', sx, y + 3 * K, K, (e.revealed ? 1 : 0.4) * quiet);
    }
  }
  fox(g, r, x, y, fx) {
    const v = r.v, sx = r.worldToScreenX(x), sy = r.worldToScreenY(y), K = v.k * v.zoom, run = fx.st === 'run'; if (run) this.foxT += Math.min(1.2, (Math.abs(x - (this.foxX ?? x)) / 67) * 12); this.foxX = x; const i = run ? Math.floor(this.foxT) % 12 : this.reduced ? 0 : Math.floor(this.t * 6) % 12, n = run ? 'foxrun' : 'foxsit';
    return this.put(g, i ? n + '.' + i : n, sx, sy + 2 * K, K * 0.64, 1, fx.face || 1);
  }

  // ---------- in front of the figures ----------
  front(g, r, s) {
    const v = this.v = r.v; if (!this.C) return; const L = this.C.layers; g.setTransform(1, 0, 0, 1, 0, 0);
    this.props(g, v, GRASS); this.weather(g, v, 1); const ov = L.find((l) => l.name === 'over'); if (ov) this.layer(g, v, ov, this.dev);
    this.props(g, v, FRONT); this.props(g, v, TOP); this.weather(g, v, 2); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1;
  }

  // ---------- falling things in three depths: 0 behind, 1 with the figures, 2 at the lens ----------
  fall(name, x, y, vx, vy, z) { for (let k = 0; k < 24; k++) { this.wi = (this.wi + 1) % N_W; const p = this.wx[this.wi]; if (p.on) continue; p.on = 1; p.nm = name + ((Math.random() * 3) | 0); p.x = x; p.y = y; p.vx = vx; p.vy = vy; p.z = z; p.t = 0; p.life = 13; p.fam = 0; p.hx = null; p.rot = Math.random() * 6.28; p.vr = (Math.random() - 0.5) * 3; p.sd = Math.random(); p.sc = (z === 2 ? 2.6 + Math.random() * 1.8 : z ? 0.75 + Math.random() * 0.5 : 0.4 + Math.random() * 0.25); return p; } return null; }
  stepWeather(r, s, dt) {
    if (!this.C || !this.C.wx) return; const v = r.v, C = this.C, W = C.wx, h = this.half * 1.15, top = v.camY - 100 - v.cy / (v.k * v.zoom), bot = v.camY + 40, snow = C.snow, w0 = this.windAt(v.camX, 90), red = this.reduced; this.sc = v.zoom * v.k; const any = () => W[(Math.random() * W.length) | 0];
    const early = s.phase === 'standoff' && s.so && s.so.st === 'walk'; { const to = 1 - this.arenaK * (early ? 0.2 : 1); this.airK = (this.airK ?? 1) + (to - (this.airK ?? 1)) * Math.min(1, dt * (to > (this.airK ?? 1) ? 8 : 1.6)); }
    if (snow) { // snow has no families: it is everywhere, and the whole sheet of it leans
      const rate = (C.wrate || 2) * 0.55 * (red ? 0.4 : 1) * (1 - 0.8 * this.calm) * (1 - this.arenaK); this.wAcc = Math.min(12, this.wAcc + dt * rate); if (!this.seeded) { this.seeded = true; this.wAcc = 90; }
      while (this.wAcc >= 1) { this.wAcc -= 1; this.fall(any(), v.camX + (Math.random() * 2 - 1) * h * 1.2 - w0 * 160, this.wAcc > 12 ? lerp(top, bot, Math.random()) : top - 10, w0 * 60, 34 + Math.random() * 14, Math.random() < 0.5 ? 0 : 1); }
    } else {
      this.seeded = false; // leaves let go when a gust shakes them, and those that let go together travel together
      // before a duel one long gust goes over the two of them, and then it is quiet
      if (early && !this.wasE) { this.famNext = 0; if (!red) callGust(this.W, v.camX + h * 0.8, -1, 1.35, 340, 4); } this.wasE = early; this.famNext -= dt * (early ? 3 : 1) * (0.25 + Math.min(1.6, Math.abs(w0)) * 1.5) * ((C.wrate || 2) > 4 ? 1.7 : 1) * (red ? 0.4 : 1);
      if (this.famNext <= 0 && this.airK > 0.3) {
        this.famNext = 2.6 + Math.random() * 3.4; const d = w0 >= 0 ? 1 : -1, n = red ? 2 : 3 + ((Math.random() * 4) | 0) + ((C.wrate || 2) > 4 ? 2 : 0), X = v.camX - d * h * (early ? 0.15 + Math.random() * 0.65 : 0.55 + Math.random() * 0.6), gy = -groundH(this.ch, X), Y = Math.max(top, gy - 90 - Math.random() * 190), z = !early && Math.random() < 0.45 ? 0 : 1, sd = Math.random() * 9, k = any();
        for (let i = 0; i < n; i++) { const t = i / n, p = this.fall(Math.random() < 0.8 ? k : any(), X - d * (t * 120 + Math.random() * 46), Y + (Math.random() - 0.5) * 78 + t * 20, w0 * 90, 8 + Math.random() * 12, z); if (p) { p.fam = sd; p.sc *= 1.12 - 0.4 * t; } }
        if (Math.random() < 0.3) { const p = this.fall(any(), X, Y - 40, w0 * 60, 12, 1 - z); if (p) p.fam = Math.random() * 9; }
      }
    }
    const t = this.t; for (const p of this.wx) { if (!p.on) continue; p.t += dt; const zf = p.z === 2 ? 1.7 : p.z ? 1 : 0.6; if (p.t > p.life || Math.abs(p.x - v.camX) > h * 1.9) { p.on = 0; continue; }
      const gy = -groundH(this.ch, p.x), w = this.windAt(p.x, Math.max(0, gy - p.y)), A = Math.abs(w), F = (p.fam || p.sd * 9) + p.sd * 0.8; // a family feels the same eddy, each a little late
      const wx = (w * (snow ? 120 : 205) + Math.sin(t * 1.5 + F) * (snow ? 12 : 26)) * zf, wy = ((snow ? 40 : 25 - 17 * Math.min(1, A)) + Math.sin(t * 2.1 + F * 1.3) * (snow ? 5 : 15 + 26 * Math.min(1, A))) * zf;
      p.vx += (wx - p.vx) * dt * (snow ? 1.6 : 1.9); p.vy += (wy - p.vy) * dt * 1.8; const low = !snow && p.z < 2 && p.y > gy - 3;
      if (low && !p.down) { if (A > 0.75 && Math.random() < dt * 5) p.vy = -60 - 70 * Math.random(); else { p.y = gy + 1 + p.sd * 2; p.vy = Math.min(0, p.vy); p.vx *= 1 - Math.min(1, dt * 5) * (A < 0.7 ? 1 : 0.3); p.vr *= 1 - Math.min(1, dt * 4); } } // it lands on the road, skids, and may be picked up again
      p.x += p.vx * dt - (p.z === 1 ? 0 : v.vx * dt * (p.z ? 0.45 : -0.35)); p.y += p.vy * dt; if (!low) p.rot += p.vr * dt * (snow ? 0 : 0.5 + A); if (snow && p.z < 2 && p.y > gy + 4 + p.sd * 60) p.on = 0;
      if (this.beat || p.hx == null) { p.hx = p.x; p.hy = p.y; p.hr = p.rot; p.ht = p.t; } }
  }
  // one sheet: the tooth of the paper shows through whatever is black, the man, the near bamboo and the ground line alike. It costs one fill
  tooth(g, v) {
    if (!this.tile) { const N = 256, c = document.createElement('canvas'); c.width = c.height = N; const q = c.getContext('2d'), I = q.createImageData(N, N), D = I.data, A = grain(), [n0, n1, n2] = this.C.paper.map((z) => Math.round(z * 255));
      for (let i = 0, k = 0; i < A.length; i++, k += 4) { D[k] = n0; D[k + 1] = n1; D[k + 2] = n2; D[k + 3] = A[i]; } q.putImageData(I, 0, 0); this.tile = c; this.sheet = null; }
    // only where the black is: from over their heads to under the line. Laid out once for the size of the page, then copied
    const K = v.k * v.zoom, y1 = Math.min(v.H, Math.round(v.cy + 130 * K)), y0 = Math.max(0, Math.round(v.cy - 90 * K)), h = Math.ceil(v.H * 0.75); if (!this.sheet || this.sheet.width !== v.W || this.sheet.height !== h) { const c = this.sheet = document.createElement('canvas'); c.width = v.W; c.height = h; const q = c.getContext('2d'); for (let y = 0; y < h; y += 256) for (let x = 0; x < v.W; x += 256) q.drawImage(this.tile, x, y); }
    const n = Math.min(h, y1 - y0); if (n < 1) return; g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.drawImage(this.sheet, 0, 0, v.W, n, 0, y0, v.W, n);
  }
  // the paper is a little barer round a figure, as if the damp had been lifted there: a black man never stands on a black mill
  clearing(g, v, s) {
    if (!this.glow) { const c = document.createElement('canvas'); c.width = c.height = 64; const q = c.getContext('2d'), G = q.createRadialGradient(32, 32, 0, 32, 32, 32), n = this.C.paper.map((q) => Math.round(q * 255)).join(','); for (const [t, a] of [[0, 0.4], [0.4, 0.3], [0.7, 0.11], [1, 0]]) G.addColorStop(t, `rgba(${n},${a})`); q.fillStyle = G; q.fillRect(0, 0, 64, 64); this.glow = c; }
    const K = v.k * v.zoom, one = (x, y, k) => { const X = v.W / 2 + (x - v.camX) * K, Y = v.cy + (-groundH(this.ch, x) - y - v.camY + 40) * K, w = 74 * K, h = 88 * K; if (X < -w || X > v.W + w) return; g.globalAlpha = k; g.drawImage(this.glow, X - w, Y - h, w * 2, h * 2); };
    if (!s.prologue) { one(s.p.x, s.p.y, 1); if (this.arenaK < 0.9) for (const f of s.foes) if (f.st !== 'dead') one(f.x, 0, 1 - this.arenaK); } g.globalAlpha = 1;
  }
  weather(g, v, z) {
    const K = v.k * v.zoom; for (const p of this.wx) { if (!p.on || p.z !== z || p.hx == null) continue; const a = Math.min(1, p.t * 2.2) * Math.min(1, (p.life - p.t) * 1.2) * (z ? 0.95 : 0.55) * this.airK; if (a < 0.02) continue; const sx = v.W / 2 + (p.hx - v.camX) * K, sy = v.cy + (p.hy - v.camY + 100) * K; if (sx < -60 || sx > v.W + 60 || sy < -60 || sy > v.H + 60) continue;
      const flat = this.C.snow ? 1 : 0.3 + 0.7 * Math.abs(Math.cos(p.ht * 2.6 + p.sd * 6)); const q = this.sprite(p.nm), e = q && this.shelf.get(q[1]); if (!e) return; const S = q[0], hv = this.shelf.half ? 0.5 : 1, u = K * p.sc, c = Math.cos(p.hr) * u, n = Math.sin(p.hr) * u; g.globalAlpha = a; g.setTransform(c, n, -n * flat, c * flat, sx, sy); g.drawImage(e.img, S[0] * hv, S[1] * hv, S[2] * hv, S[3] * hv, -S[4], -S[5], S[2] / S[6], S[3] / S[6]); }
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1;
  }

  // ---------- between places: ink floods the sheet, dries, and the next place comes up through the paper ----------
  screen(g, r) {
    const F = this.flood, v = r.v, W = v.W, H = v.H; g.setTransform(1, 0, 0, 1, 0, 0); if (!F.dir) return; const paper = this.paper || CHAPTERS[r.ch].paper;
    if (F.dir === 1) { const t = F.t; this.wash(g, v, clamp(t / 1.5, 0, 1), t < 1.5 ? 1 : 1); if (t > 1.25) { g.globalAlpha = smooth((t - 1.25) / 1.3); g.fillStyle = paper; g.fillRect(0, 0, W, H); g.globalAlpha = 1; } }
    else { const u = F.t / 2.1; if (u >= 1) { F.dir = 0; return; } g.globalAlpha = 1 - smooth(u * 1.25); g.fillStyle = paper; g.fillRect(0, 0, W, H); g.globalAlpha = 1; if (!this.reduced) this.wash(g, v, 0.62 + 0.1 * u, 0.32 * (1 - smooth(u)) * smooth(u * 6), true); }
  }
  wash(g, v, k, a, thin) {
    const W = v.W, H = v.H, R = rng(91), D = Math.hypot(W, H); if (this.reduced) { g.globalAlpha = k * a; g.fillStyle = INK; g.fillRect(0, 0, W, H); g.globalAlpha = 1; return; }
    for (let i = 0; i < 13; i++) { const d = i * 0.045, u = smooth((k - d) / (1 - d) * 1.05), x = (i % 2 ? R() : 1 - R() * 0.5) * W, y = R() * H, rot = R() * 6.28, sz = 0.55 + R() * 0.5; if (u <= 0) continue; if (thin && i % 3) continue; this.put(g, 'blot' + (i % 3), x, y, (u * D * sz) / 330, a, 1, rot + u * 0.25); }
    if (!thin && k > 0.72) { g.globalAlpha = smooth((k - 0.72) / 0.28) * a; g.fillStyle = INK; g.fillRect(0, 0, W, H); g.globalAlpha = 1; }
  }
}
const r01 = (x) => clamp(x || 0, 0, 1);
void makeCanvas;
