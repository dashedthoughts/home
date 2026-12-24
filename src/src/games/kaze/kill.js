// KAZE finishing blows. Everything stops, the land goes back to bare paper, two people stand on it very large, and one huge
// loaded brushstroke is laid across the sheet in four held drawings. Then nothing at all, for as long as a breath. Then he falls.
// The stroke is simulated bristle by bristle (bristle.js), painted once while the fight is still going on, and only uncovered here.
//
// Every weapon and every master has a stroke of its own. A picture is made for a man on the left facing right and is turned
// round when he stands the other way; it leans towards the side of the screen where the two were fighting.
// Space: as in cine.js, the origin is the middle of the screen, one unit is H/900 (landscape) or W/620 (portrait).
import { clamp, lerp } from './brush.js';
import { inkSheet } from './bristle.js';
import { Pot, bare, clock } from './mixer.js';
import { PICTURES, renAt, dip, wipeSpec } from './strokes.js';
export { PICTURES };
import { ARMS } from './data.js';
import { frameAt, sizeOf } from './actors.js';

export const ROAD_T = 1.6, END_T = 5.7, RAN_T = 6.2;

// who stands where, and the stroke. A pose is [clip, the second at which it is held, the second it starts from]; ren.pose may be a
// different one for each weapon. L: landscape, P: a phone held upright. t: the thin dry arc at the point of the blade.
const SWORD = { fall: ['heavy', 0.46, 0.3], rise: ['slash2', 0.2, 0.05], level: ['counter', 0.25, 0.05], split: ['heavy', 0.65, 0.4], spear: ['counter', 0.1, 0.03], leap: ['heavy', 0.45, 0.38], fans: ['counter', 0.25, 0.05], fans2: ['slash2', 0.2, 0.05] };
const ARMPOSE = { sword: ['fall', 'level', 'rise'], split: ['split'], spear: ['spear', 'leap'], fans: ['fans', 'fans2'] };
export const roadPictures = (arm) => Object.keys(PICTURES).filter((k) => PICTURES[k].arm === (arm || 'sword'));

// ---------- the sheets: painted ahead by the man in the next room (mixer.js), or here, a little a picture, when there is none ----------
export class Inks {
  constructor() { this.m = null; }
  key(id, V, seed, pose) { return id + ':' + (pose || PICTURES[id].pose || 'fall') + ':' + seed + ':' + Math.round(V.hw) + 'x' + Math.round(V.hh) + ':' + V.u.toFixed(2); }
  prep(id, V, seed, pose) { const key = this.key(id, V, seed, pose); if (this.m && this.m.key === key) return this.m; this.drop(); const A = [id, bare(V), seed, pose || PICTURES[id].pose || 'fall'], o = dip(...A); return (this.m = { key, id, seed, o, rpot: o.red && new Pot('red', A), pot: new Pot('kill', A), red: null, sheet: null }); }
  // is it still being painted somewhere else? (then there is nothing to do here but wait)
  get away() { const m = this.m; return !!(m && !m.sheet && m.pot.far); }
  // true when it took some of this picture's time. The red thread is always ready before the stroke is
  work(ms = 3) { const m = this.m; if (!m || m.sheet) return false; const t = clock(); if (!m.red && m.rpot) { const K = m.rpot.work(ms); if (!K) return !m.rpot.far; m.red = inkSheet(m.o.red, K); if (clock() - t >= ms) return true; } const K = m.pot.work(ms - (clock() - t)); if (!K) return !m.pot.far; m.sheet = inkSheet(m.o, K); return true; }
  get(id, V, seed, pose) { const m = this.prep(id, V, seed, pose); if (!m.sheet) { if (!m.red && m.rpot) m.red = inkSheet(m.o.red, m.rpot.force()); m.sheet = inkSheet(m.o, m.pot.force()); } return m.sheet; }
  drop() { const m = this.m; if (!m) return; m.pot.drop(); if (m.rpot) m.rpot.drop(); if (m.sheet) m.sheet.free(); if (m.red) m.red.free(); this.m = null; }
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
// a master's fall keeps the time of its own drawings. He sways, then his weight takes him: faster and faster until the knees strike the ground,
// at LAND on the clock of the picture (the sound of it, and one jolt of the page). DOWN: the second of his clip in which they strike
export const LET = 2.3, LAND = 3.12, DOWN = { gonroku: 0.99, ono: 1.15, shizu: 1.05, hyoe: 0.8 };
export const masterFall = (who, D, t) => { const k = DOWN[who] || 1; return t < LET ? 0 : t < LAND ? (k - 0.02) * Math.pow((t - LET) / (LAND - LET), 1.35) : Math.min(D, k + 0.01 + (t - LAND) * 1.2); };
const jolt = (t) => (t < LAND || t >= LAND + 0.2 ? 0 : t < LAND + 0.07 ? 13 : t < LAND + 0.13 ? -5 : 2);
// the four held drawings of the stroke, by the clock: how much of it is on the paper
export const laid = (t, t0, d) => { const k = t < t0 ? -1 : Math.floor((t - t0) / d); return k < 0 ? 0 : [0.3, 0.6, 0.815, 1][Math.min(3, k)]; };
export const eighth = (t) => Math.floor(t * 8 + 1e-6) / 8;

// ---------- drawing them. C is the Cine that owns the sheets, the paper and the figures ----------
// the people of a picture stand a little nearer or further apart as they did on the road, and the picture leans to that side of the screen
const place = (o, V) => { const G = V.port ? PICTURES[o.pic].P : PICTURES[o.pic].L, q = (o.near || 0) * (V.port ? 16 : 55), l = (o.lean || 0) * (V.port ? 14 : 60); return { G, foe: G.foe && [G.foe[0] + q, G.foe[1], G.foe[2]], lean: l, sx: 1 + 0.03 * (o.near || 0) }; };
// he is drawn in as far as the page allows: a big man struck backwards would have his head cut off by its edge. Asked once, of the drawing he is struck in
const inside = (C, V, o, f, who, clip, t, lean) => { if (!f || o.inx != null) return o.inx || 0; let c = null; for (const w of ['x_' + who, who]) { if (!C.cast.ready(w) || !C.cast.has(w, clip)) continue; const q = C.cast.get(w, clip); if (q && q.st === 3) { c = q; break; } } if (!c) return 0; const F = c.f[frameAt(c, t)], k = f[2] * sizeOf(who) / (c.px || c.pack.px), hd = c.head && c.head[frameAt(c, t)], r = f[0] + Math.min(-F[4] * k, Math.max(62, hd ? 34 - hd[0] : 0) * f[2]), e = V.hw - (V.port ? 14 : 34) - lean * (o.dir || 1); return (o.inx = Math.min(0, Math.max(V.port ? -70 : -190, e - r))); };
const turn = (g, o, P) => { g.save(); g.translate((o.dir || 1) * 0 + P.lean, 0); if (o.dir < 0) g.scale(-1, 1); };
const show = (C, g, V, s, u, a) => { if (u <= 0 || a <= 0) return; g.globalAlpha = a; g.drawImage(s.upto(u), -V.hw, -V.hh, V.hw * 2, V.hh * 2); g.globalAlpha = 1; };
// where the cut is on him: the near side of his chest in this very drawing, so it leans, sinks and lies down with him
export const woundAt = (C, who, clip, t) => { let c = null; for (const w of ['x_' + who, who]) { if (!C.cast.ready(w) || !C.cast.has(w, clip)) continue; const q = C.cast.get(w, clip); if (q && q.st === 3) { c = q; break; } } const h = c && c.head && c.head[frameAt(c, t)]; if (!h) return null; const hip = [h[0] * 0.18, Math.min(46, Math.max(9, h[1] * 0.42))]; return [lerp(hip[0], h[0], 0.6), lerp(hip[1], h[1], 0.6)]; };
const thread = (C, g, f, who, clip, t, face, a, u, sz = 1) => { const m = C.inks.m, S = m && m.red; if (!S || a <= 0 || u <= 0) return; const w = woundAt(C, who, clip, t); if (!w) return; const k = f[2] * sizeOf(who), px = m.o.red.px; g.save(); g.globalAlpha = a; g.translate(f[0] + w[0] * k * face, f[1] - w[1] * k); g.scale(sz, sz); g.drawImage(S.upto(u), -S.w * 0.3 / px, -S.h * 0.62 / px, S.w / px, S.h / px); g.restore(); };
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
  C.at(0.001, 'hush'); C.at(1.18, 'rushbig'); C.at(1.6, 'bitebig'); C.at(LAND, 'bodybig'); if ((LAST[o.boss] || LAST.gonroku).clip === 'sheathe') C.at(4.86, 'sheathe');
  const inn = calm ? clamp(t / 0.4, 0, 1) : [0.35, 0.7, 1][Math.min(2, Math.floor(t / 0.12))], back = clamp((t - (o.T - 0.45)) / 0.45, 0, 1), al = 1 - back;
  g.globalAlpha = inn * al; C.sheetOf(g, V);
  if (t < last) {
    turn(g, o, P); const j = calm ? 0 : jolt(t); if (j) { g.translate(0, j); g.scale(1 + Math.abs(j) / V.hh, 1 + Math.abs(j) / V.hh); } // (a hair larger, so no edge of the sheet shows)
    const go = t >= 1.2, ink = calm ? (t > 1.2 ? 1 : 0) : laid(t, 1.2, 0.11), dry = lerp(1, 0.72, clamp((eighth(t) - 3.1) / 0.8, 0, 1)); show(C, g, V, S, ink, dry);
    const f = P.foe, R = renAt(P.G, o.key, V); f[0] += inside(C, V, o, f, o.boss, o.fall, fallAt(C.cast, o.boss, o.fall, D, 0, 0.62), P.lean);
    const bc = t < 1.3 ? o.raise : o.fall, bt = t < 1.3 ? o.raiseT : calm ? (t > 2.6 ? D * 0.8 : 0) : masterFall(o.boss, D, t); C.put(g, o.boss, bc, bt, f[0], f[1], f[2], -1, 1); if (t >= 1.6 || calm && go) thread(C, g, f, o.boss, bc, bt, -1, 1, 1, calm && t > 2.6 ? 0.5 : lerp(1, 0.5, clamp((t - LET) / (LAND - LET), 0, 1)) /* he folds over it */); C.put(g, p.who, p.clip, go || calm ? p.t : p.t0, R[0], R[1], R[2], 1, 1); g.restore(); return;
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
    const u = calm ? (t > 0.8 ? 1 : 0) : clamp((eighth(t) - 0.5) / 1.5, 0, 1), r = clamp((t - 0.5) / 1.5, 0, 1); show(C, g, V, S, u * 0.8 + (u >= 1 ? 0.2 : 0), lerp(1, 0.6, clamp((t - 3) / 1, 0, 1)));
    C.put(g, o.boss, o.fall, clamp(eighth(t - 2) / 1.6, 0, 1) * D * 0.7, f[0], f[1], f[2], -1, 1);
    const x = lerp(V.port ? 60 : 200, -V.hw - 260, r), y = V.port ? lerp(340, 520, r) : 330; if (r < 1 && !calm) { const s = V.port ? 3.6 : 4.6, c = C.cast.get('ren', 'run'), D = C.dur('ren', 'run'); C.put(g, 'ren', 'run', Math.abs(x - (V.port ? 60 : 200)) / (((c && c.stride) || 196) * s) * D % D, x, y, s, -1, 1); } return; // (he runs on evenly, a stride of ground to a stride of drawings)
  }
  const s = V.port ? 8 : 12.5; C.put(g, o.boss, o.fall, D * lerp(0.7, 1, clamp(eighth(t - 4.3) / 1, 0, 1)), V.port ? 10 : 170, V.port ? 640 : 740, s, -1, al);
}

// ---------- the stroke that turns the page: one loaded brush goes over the whole screen, and the next picture is under it ----------
export const wipe = {
  key: '', pot: null, sheet: null,
  prep(W, H) { const k = Math.min(1, Math.sqrt(400e3 / (W * H))), w = Math.ceil(W * k), h = Math.ceil(H * k), key = w + 'x' + h; if (this.key === key) return; this.drop(); this.key = key; this.o = wipeSpec(w, h); this.pot = new Pot('wipe', [w, h]); },
  work(ms = 3) { if (!this.pot) return false; const K = this.pot.work(ms); if (!K) return !this.pot.far; this.sheet = inkSheet(this.o, K); this.pot = null; return true; },
  drop() { if (this.pot) this.pot.drop(); if (this.sheet) this.sheet.free(); this.sheet = this.pot = null; this.key = ''; },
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
