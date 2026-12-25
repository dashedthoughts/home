// KAZE actors: plays the painted figures. Every drawing was made offline (src/tools/kaze-anim) and packed per character as
// media/kaze/fig/<who>.<d|m>.bin: a length, a JSON index, then one WebP sheet per clip. This module fetches the packs,
// decodes clips as they are needed, chooses the drawing for each moment from the sim's own clock, and paints the sword's
// ink. It never writes to the sim.
import { INK, clamp, lerp, ribbon, brushMask, makeCanvas } from './brush.js';
import { inkSheet } from './bristle.js';
import { Pot } from './mixer.js';
import { SPX, shieldX, shieldY, shieldSpec } from './strokes.js';
import { P as PT, standoffPose } from './sim.js';
import { SIZE, ATK, ARMS } from './data.js';
import { PACKS, INDEX } from './packs.js';

export const SC = 1.15; // world units per drawing unit: hat top about 122
export const sizeOf = (who) => SIZE[who.startsWith('x_') ? who.slice(2) : who] || 1; // how tall he stands beside the ronin (data.js)
const BASE = 'media/kaze/fig/', PX = { d: 3, m: 1.6 };
// what a fight can ask for between one picture and the next: these drawings are open before they are needed and the last to be put away.
// The looks round, the farewells and the victories can wait a moment, and nobody sees it
// (the drawings between two moves, and the stops from the other feet, are not among them: without them he goes the plain way, so they are the first to make room)
const HOT = { ren: /^(run|walk|stalk|runsword|guardidle|jump|land|swland|dodge|back|dash|dashend|airend|wheel|swturn|start|stop|swjump|swstart|swstop|guardin|guard|slash\w+|airslash|heavy|counter|parry|block|hit\d?)$/, foe: /^(idle|walk|walk2|charge|guard|block|stun2?|hurt|openin|open|shift|to[12]|cut2?|thrust|rthrust|overhead|sweep|lunge|bash|shoot|flurry\d?|atk_[bc])$/ };
const VIA = /^(run|runsword|stalk|walk)2/; // the drawings between a stride and a move: one group for each quarter of the stride (kaze-anim/links.py, bridges)
const hot = (c) => (c.hot ??= (/^(ren|r_)/.test(c.pack.who) ? HOT.ren : HOT.foe).test(c.name) && !c.pack.who.startsWith('x_'));
// He has many drawings now, and most are seen for one picture or two: those are opened a little smaller, on a phone all that move are. (share of the full size)
const SHORT = /^(run|walk|stalk|runsword|jump|swjump|land|swland|dodge|back|dash\w*|airend|wheel|turn|swturn|start|stop[234]?|swstart|swstop[234]?|slash\w+|airslash)$/;
const lean = (c, phone) => (c.pack.who !== 'ren' || c.pack.tier !== 'd' ? 1 : c.via ? (phone ? 0.55 : 0.67) : phone && SHORT.test(c.name) ? 0.75 : 1);
const smooth = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };

// ---------- packs ----------
// The file of a pack lies in parts, in the order they are needed (packs.js). A part comes by itself, as a byte range, and every clip can be
// decoded as soon as its own bytes are there. A server that knows no ranges sends the whole file, and that is fine too.
class Pack {
  constructor(who, tier, shelf) {
    this.who = who; this.tier = tier; this.px = who.startsWith('x_') ? (tier === 'd' ? 5 : 2.6) : PX[tier]; this.shelf = shelf; this.clips = null; this.err = 0; this.none = 0; this.want = new Set(); this.stood = false;
    const P = PACKS[who] && PACKS[who][tier]; this.v = P ? P[0] : ''; this.ends = P ? P.slice(1) : [Infinity]; this.has = this.ends.map(() => 0); /* 0 not here, 1 on its way, 2 here */ this.rush = new Set(); this.wait = false;
    this.head = (INDEX[who] && INDEX[who][tier]) || 0; // where his drawings begin, when what is in the pack also lies beside it as text: text is sent packed, a third of the size
  }
  get whole() { return this.has.every((h) => h === 2); }
  // the part that is to come next of those asked for: the first one brings the index, so it goes before the others
  next(i) { if (this.gone || this.wait || this.has.includes(1) || this.has[i] === 2) return -1; return this.clips ? i : 0; }
  need(i) { if (this.gone || this.has[i] === 2 || this.rush.has(i)) return; this.rush.add(i); this.shelf.send(); }
  fetch(i, rush) {
    if (typeof fetch !== 'function' || this.gone) return; this.has[i] = 1; const S = this.shelf, text = !i && !this.clips && this.head, from = i ? this.ends[i - 1] : text || 0, to = this.ends[i]; S.lines++; clearTimeout(this.again); this.stop = typeof AbortController === 'function' ? new AbortController() : null;
    const o = { priority: rush ? 'high' : 'low' }; if (this.stop) o.signal = this.stop.signal; if (this.ends.length > 1) o.headers = { Range: `bytes=${from}-${to - 1}` };
    const name = BASE + this.who + '.' + this.tier, v = this.v ? '?v=' + this.v : ''; let see = null;
    const list = text ? fetch(name + '.json' + v, { priority: o.priority, signal: o.signal }).then((r) => { if (!r.ok) throw new Error('no list'); return r.json(); }).then((J) => { if (this.gone || this.clips) return; this.index(J, text); if (see) see(); }).catch((e) => { if (!this.clips) { this.head = 0; throw e; } }) : null; // (without it the pack is asked for whole, as every other one is)
    if (list) list.catch(() => {});
    fetch(name + '.bin' + v, o).then(async (r) => {
      if (!r.ok) throw new Error(r.status); const at = r.status === 206 ? from : 0, all = r.status !== 206, size = all ? this.ends[this.ends.length - 1] : to - from; let buf = null, n = 0; see = () => { if (n) this.open(buf, at, n); };
      if (r.body && r.body.getReader && size < 1e9) { const R = r.body.getReader(); buf = new Uint8Array(size); for (;;) { const { done, value } = await R.read(); if (this.gone) { R.cancel().catch(() => {}); return; } if (done) break; if (n + value.length > buf.length) { const b = new Uint8Array(n + value.length + 65536); b.set(buf.subarray(0, n)); buf = b; } buf.set(value, n); n += value.length; this.open(buf, at, n); } }
      else { buf = new Uint8Array(await r.arrayBuffer()); n = buf.length; if (this.gone) return; this.open(buf, at, n); }
      if (list) await list; if (this.gone) return; if (!this.clips || (size < 1e9 && n < size)) throw new Error('cut short'); this.err = 0;
      if (all) this.has.fill(2); else this.has[i] = 2; for (let k = 0; k < this.has.length; k++) if (this.has[k] === 2) this.rush.delete(k);
    }).catch((e) => { this.err++; if (/^4/.test(e && e.message) && ++this.none > 2) this.gone = true; if (!this.gone) { this.wait = true; this.again = setTimeout(() => this.retry(), Math.min(8000, 600 * 2 ** Math.min(this.err, 5))); } }).then(() => { S.lines--; if (this.has[i] === 1) this.has[i] = 0; S.send(); }); // it never gives up, a tunnel ends; only a pack the server does not have is let go after three askings
  }
  retry() { clearTimeout(this.again); if (this.wait) { this.wait = false; this.shelf.send(); } }
  // n bytes of the file, from `at` on, are in buf: take out the index, then every clip that is complete
  open(buf, at, n) {
    if (!this.clips) {
      if (at || n < 4) return; const len = new DataView(buf.buffer, buf.byteOffset).getUint32(0, true); if (n < 4 + len) return; this.index(JSON.parse(new TextDecoder().decode(buf.subarray(4, 4 + len))), 4 + len);
    }
    for (const k in this.clips) { const c = this.clips[k]; if (!c.buf && c.a >= at && c.b <= at + n) { c.buf = buf.subarray(c.a - at, c.b - at); if (this.want.delete(k)) this.shelf.decode(c); } }
  }
  // what is in the pack. head: where in the file the drawings begin
  index(J, head) {
    for (const k in J) { const c = J[k]; c.name = k; c.pack = this; c.T = [0]; for (const d of c.dt) c.T.push(c.T[c.T.length - 1] + d); c.dur = c.T[c.T.length - 1]; c.n = c.dt.length; c.via = VIA.test(k); c.st = 0; c.seen = 0; c.f0 = c.f; c.px = this.px; c.k = lean(c, this.shelf.phone); c.bytes = c.size[0] * c.size[1] * 4 * c.k * c.k; c.buf = null; c.a = head + c.o[0]; c.b = c.a + c.o[1]; c.part = this.ends.findIndex((e) => c.b <= e); }
    this.clips = J;
  }
  warm(k) { const c = this.clips && this.clips[k]; if (c && c.buf) this.shelf.decode(c); else if (!this.clips || c) this.want.add(k); }
}
export class Cast {
  constructor() { this.tier = 'd'; this.p = new Map(); this.live = []; this.bytes = 0; this.tick = 0; this.q = []; this.busy = 0; this.lines = 0; this.plan = null; this.back = () => { for (const p of this.p.values()) p.retry(); }; if (typeof addEventListener === 'function') addEventListener('online', this.back); }
  dispose() { this.chapter([]); this.plan = []; this.q.length = 0; if (typeof removeEventListener === 'function') removeEventListener('online', this.back); }
  pick(k, dpr) { // the small set is for thin lines and small machines. A phone gets the full drawings (a duel stands closer than the small ones can bear) and a smaller purse
    const mem = typeof navigator !== 'undefined' && navigator.deviceMemory, save = typeof navigator !== 'undefined' && navigator.connection && navigator.connection.saveData;
    const phone = typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches && typeof screen !== 'undefined' && Math.min(screen.width, screen.height) < 600;
    this.tier = save || (mem && mem <= 4) || k < 1.35 ? 'm' : 'd'; this.phone = phone; this.cap = phone ? 220e6 : this.tier === 'd' ? 420e6 : 150e6; void dpr;
  }
  pack(who) { let p = this.p.get(who); if (!p) { p = new Pack(who, this.tier, this); this.p.set(who, p); if (!this.plan) p.need(0); } return p; }
  // what is to come, in the order it is needed: [who, part], or [who] for all of him (render.js, order). Two lines at a time; what somebody is waiting for goes before everything
  order(plan) { this.plan = plan; this.send(); }
  send() {
    let i = 0; for (const p of this.p.values()) for (const k of p.rush) { const n = p.next(k); if (n >= 0 && this.lines < 6) p.fetch(n, true); if (!p.gone) i++; }
    if (i || !this.plan) return;
    for (const [who, k] of this.plan) { if (this.lines >= 2) return; const p = this.pack(who); for (let j = k || 0; j < (k == null ? p.ends.length : k + 1); j++) { const n = p.next(j); if (n >= 0) { p.fetch(n, false); break; } } }
  }
  // the packs of a chapter; the others go
  chapter(list) { this.plan = this.plan || []; for (const [k, p] of this.p) if (!list.includes(k)) { p.gone = true; clearTimeout(p.again); if (p.stop) p.stop.abort(); if (p.clips) for (const n in p.clips) this.free(p.clips[n]); this.p.delete(k); } }
  free(c) { if (c.st === 3) { c.bmp.close && c.bmp.close(); this.bytes -= c.bytes; } c.bmp = null; c.st = 0; const i = this.live.indexOf(c); if (i >= 0) this.live.splice(i, 1); }
  decode(c) { if (!c.buf) { c.pack.want.add(c.name); c.pack.need(c.part); return; } if (c.st || this.tick < (c.later || 0)) return; c.st = 1; this.q.push(c); this.pump(); }
  pump() {
    while (this.busy < 3 && this.q.length) {
      const c = this.q.shift(); if (c.st !== 1) continue; c.st = 2; this.busy++;
      const B = new Blob([c.buf], { type: 'image/webp' }), W = Math.round(c.size[0] * c.k);
      (c.k < 1 ? createImageBitmap(B, { resizeWidth: W, resizeHeight: Math.round(c.size[1] * c.k), resizeQuality: 'medium' }) : createImageBitmap(B)).then((b) => { this.busy--; if (c.st !== 2) { b.close && b.close(); } else { c.bmp = b; if (c.k < 1 && b.width) { const q = b.width === W ? c.k : 1; /* (a browser that knows no smaller size gives the full one) */ c.px = c.pack.px * q; c.f = q < 1 ? c.f0.map((F) => F.map((v) => v * q)) : c.f0; c.bytes = b.width * b.height * 4; } c.st = 3; c.seen = this.tick; this.bytes += c.bytes; this.live.push(c); this.trim(); } this.pump(); }).catch(() => { this.busy--; c.st = 0; c.bad = (c.bad || 0) + 1; c.later = this.tick + 30 * c.bad; this.pump(); });
    }
  }
  // over the purse the longest unseen go first; a blow, a guard, a stagger of someone who is still about counts as a minute fresher than it is
  age(c) { return this.tick - c.seen - (hot(c) && this.tick - (c.pack.seen || 0) < 900 ? 3600 : 0); }
  trim() { if (this.bytes < this.cap) return; const L = this.live.filter((c) => this.tick - c.seen >= 240).sort((a, b) => this.age(b) - this.age(a)); for (const c of L) { if (this.bytes < this.cap * 0.9) break; this.free(c); } }
  // a man has come into the picture: what he will fight with is opened now, not at his first blow. Only into room that is free. -> true when there is no more to do
  kit(who) {
    const p = this.pack(who); if (!p.clips || !p.whole) return false; let room = this.cap * 0.9 - this.bytes; for (const c of this.q) room -= c.bytes; for (const c of this.live) if (!hot(c) && this.tick - c.seen >= 240) room += c.bytes; // (what nobody fights with makes way for him: trim)
    for (const k in p.clips) { const c = p.clips[k]; if (c.st || !hot(c)) continue; room -= c.bytes; if (room < 0) return true; this.decode(c); } return true;
  }
  get(who, name) { const p = this.pack(who); if (!p.clips) { p.want.add(name); p.need(0); return null; } const c = p.clips[name]; if (!c) return null; if (c.st !== 3) { if (c.st === 1) { const i = this.q.indexOf(c); if (i > 0) { this.q.splice(i, 1); this.q.unshift(c); } } this.decode(c); } c.seen = p.seen = this.tick; return c; }
  has(who, name) { const p = this.p.get(who); return !p || !p.clips || !!p.clips[name]; }
  // can he be drawn, and has he everything he fights with (the first `parts` parts, or all of him)? asked once at his entrance: after that he always has a drawing to hold
  stands(who, parts = 99) { const p = this.pack(who); if (p.stood || p.gone) return true; let all = true; for (let i = 0; i < p.ends.length && i < parts; i++) if (p.has[i] !== 2) { p.need(i); all = false; } if (!p.clips) { p.want.add('idle'); return false; } if (!all) { p.warm('idle'); return false; } const c = p.clips.idle; if (!c || c.st === 3 || c.bad > 3) return (p.stood = true); this.decode(c); return false; }
  all(who) { const p = this.p.get(who); return !!(p && p.clips && p.whole); } // every drawing of him is here
  ready(who) { const p = this.p.get(who); return !!(p && p.clips); } // his index is here: his drawings can be asked for
}

export const frameAt = (c, t) => {
  if (c.loop) t = ((t % c.dur) + c.dur) % c.dur; if (t <= 0) return 0; if (t >= c.dur) return c.n - 1;
  let a = 0, b = c.n - 1; while (a < b) { const m = (a + b + 1) >> 1; if (c.T[m] <= t) a = m; else b = m - 1; } return a;
};
// a held drawing keeps its standing foot where it came down. He himself moves on evenly, so the drawing leans over that foot, a few degrees at most,
// and is upright again with the next one. -> how far the ground end of the drawing is to be moved, in pixels
// u: how far round the stride he is, so that the foot is upright in the middle of its drawing even when the picture comes late or he walks backwards
export function plant(fig, c, i, x, face, S, u) {
  const F = c.feet && c.feet[i]; if (!F || !c.stride || (F[0] == null && F[1] == null)) { fig.plant = null; return 0; }
  let P = fig.plant; const max = 18 * S; if (P && (P.c !== c || P.face !== face || F[P.s] == null || Math.abs(P.wx - x - face * F[P.s] * S) > max)) P = null;
  if (!P) { const s = F[0] == null ? 1 : F[1] == null ? 0 : F[0] > F[1] ? 0 : 1; P = fig.plant = { c, face, s, wx: x + face * S * (F[s] + clamp(c.stride * ((c.T[i] + c.dt[i] / 2) / c.dur - u), -17, 17)) }; }
  return P.wx - x - face * F[P.s] * S;
}
export const newFig = () => ({ t: 0, cn: '', ct: 0, gp: Math.random(), steel: null, tr: null, last: null, ghosts: [], kick: 0 });

// Between two drawings a body does not wait. Each drawing leans and stretches a little, about the ground he stands on, so that his head is on its way
// from the last one before he leaves it and still arriving in the next; and when one move gives way to another, the head goes on from where it was
// seen and is caught up in a tenth of a second. Nothing is blended and nothing is late: the new drawing is there at once, only its weight arrives.
// q: how far through its hold the drawing is. -> how far the head is to be moved { dx, dy (up) }, and how high it is, in pixels
const cap = (v, m) => (v < -m ? -m : v > m ? m : v), CATCH = 0.03;
export function lithe(fig, c, i, q, x, face, S) {
  const dt = fig.dt; if (dt == null || !c.head) { fig.lt = null; return null; }
  const H = c.head, h = H[i], up = clamp((h[1] - 38) / 34, 0, 1), m = (c.path ? 4 : c.loop ? 6 : 11) * up; let dx = 0, dy = 0; // (a man who lies down is let be)
  if (!c.via) { const d = c.dt[i], w = Math.min(d / 2, 0.06), t = clamp(q, 0, 1) * d, back = t < w, k = back ? 0.5 * (1 - t / w) : t > d - w ? 0.5 * (1 - (d - t) / w) : 0; let j = back ? i - 1 : i + 1; if (c.loop) j = (j + c.n) % c.n; if (k > 0 && H[j]) { dx = cap((H[j][0] - h[0]) * k, m); dy = cap((H[j][1] - h[1]) * k, m); } }
  dx *= face * S; dy *= S; let L = fig.lt; const X = face * h[0] * S, Y = h[1] * S;
  if (!L) L = fig.lt = { c, i, rx: 0, ry: 0, t: 9, hx: 0, hy: 0 };
  else { L.t += dt; const step = Math.abs(i - L.i); if (L.c !== c || L.face !== face || (step > 1 && !(c.loop && step >= c.n - 2))) { const M = (c.path ? 13 : 24) * S * up; L.rx = cap(L.hx - X - dx, M); L.ry = cap(L.hy - Y - dy, M * 0.8); L.t = 0; } }
  L.c = c; L.i = i; L.face = face; const e = L.t < 0.3 ? Math.exp(-L.t / CATCH) * (1 + L.t / CATCH) : 0; dx += L.rx * e; dy += L.ry * e; L.hx = X + dx; L.hy = Y + dy;
  return Math.abs(dx) + Math.abs(dy) < 0.15 ? null : { dx, dy, h: Math.max(Y, 56 * S) };
}

// draw one frame; returns the points effects hang from: blade tip, guard, head
export function drawFrame(g, c, i, x, y, face, alpha = 1, scale = SC, foot = 0, W = null) {
  if (foot || W) { // the sole is moved and the hat stays (foot), or the hat is moved and the sole stays (W); what he gains in height he loses in breadth
    const q = foot / (100 * scale) - (W ? W.dx / W.h : 0), ky = W ? 1 + W.dy / W.h : 1, kx = 1 / Math.sqrt(ky); g.save(); g.transform(kx, 0, q, ky, foot - q * y + x - kx * x, y - ky * y); drawFrame(g, c, i, x, y, face, alpha, scale); g.restore(); return; }
  const F = c.f[i], k = scale / (c.px || c.pack.px); g.globalAlpha = alpha;
  const M = g.getTransform ? g.getTransform() : null, fine = M && k * Math.hypot(M.a, M.b) > 1.2; if (fine) g.imageSmoothingQuality = 'high'; // in a duel he stands larger than he was drawn: a thin blade would show steps
  if (face < 0) { g.save(); g.translate(x, y); g.scale(-1, 1); g.drawImage(c.bmp, F[0], F[1], F[2], F[3], F[4] * k, F[5] * k, F[2] * k, F[3] * k); g.restore(); }
  else g.drawImage(c.bmp, F[0], F[1], F[2], F[3], x + F[4] * k, y + F[5] * k, F[2] * k, F[3] * k);
  if (fine) g.imageSmoothingQuality = 'low';
  g.globalAlpha = 1;
}
export const point = (q, x, y, face, scale = SC) => [x + q[0] * face * scale, y - q[1] * scale];

// the figure `fig` of character `who` shows sel = {n: clip, t: seconds} or {n, u: 0..1 round the cycle} or {n, i: frame}
export function show(cast, g, fig, who, sel, x, y, face, alpha = 1) {
  let c = sel && cast.get(who, sel.n), i = 0, u = sel && sel.u != null ? ((sel.u % 1) + 1) % 1 : 0, at = 0.5;
  if (c && c.st === 3) { i = sel.i != null ? clamp(sel.i | 0, 0, c.n - 1) : sel.u != null ? frameAt(c, u * c.dur) : frameAt(c, sel.t || 0); fig.last = { c, i }; at = sel.i != null ? sel.q ?? 0.5 : ((sel.u != null ? u * c.dur : c.loop ? (((sel.t || 0) % c.dur) + c.dur) % c.dur : sel.t || 0) - c.T[i]) / c.dt[i]; }
  else if (fig.last && fig.last.c.st === 3) { c = fig.last.c; i = fig.last.i; u = c.T[i] / c.dur; } // the next clip is still wet: hold the last drawing
  else return fig.geo || null;
  const S = SC * sizeOf(who), ft = sel && sel.u != null ? plant(fig, c, i, x, face, S, u) : ((fig.plant = null), 0), W = lithe(fig, c, i, at, x, face, S), ky = W ? 1 + W.dy / W.h : 1, lean = (q) => { const v = y - q[1]; q[0] = x + (q[0] - x) / Math.sqrt(ky) + ft * (1 - v / (100 * S)) + (W ? W.dx * v / W.h : 0); q[1] = y - v * ky; return q; }; drawFrame(g, c, i, x, y, face, alpha, S, ft, W); fig.shown = [c, i, x, y, face, S]; fig.shown.ft = ft; fig.shown.W = W;
  const tip = lean(point(c.tip[i], x, y, face, S)), G = lean(point(c.base[i], x, y, face, S)), Hd = lean(point(c.head[i], x, y, face, S));
  return (fig.geo = { tip, G, Hd, N: [Hd[0], Hd[1] + 14], c, i, x, y, face });
}

// ---------- which drawing: the ronin ----------
const STRIKE = { slash: ['slash1', 'slash2', 'slash3'] };
// no two cuts drawn the same way twice running: each move has other versions, with the same timing to the hundredth
// these end in the stance: whoever runs on from there steps out of it
const REST = /^(slash[123]b?|slashrun|heavy2?|counter2?|dodge|back|dashend|airend|swturn|swland|swstop[234]?|hit\d?|block\d?|parry\d?)$/;
const OTHER = { slash1: ['slash1', 'slash1b'], slash2: ['slash2', 'slash2b'], slash3: ['slash3', 'slash3b'], heavy: ['heavy', 'heavy2'], counter: ['counter', 'counter2'], block: ['block', 'block2', 'block3'], parry: ['parry', 'parry2', 'parry3'] };
const ACTS = ['look', 'hat', 'sky', 'scarf'];
const owns = (cast, who, n) => { const p = cast.p.get(who); return !!(p && p.clips && p.clips[n]); };
// he has this move, and its ink is dry; if it is not, it is put to dry for the next time
const dry = (cast, who, n) => { if (!owns(cast, who, n)) return false; const c = cast.p.get(who).clips[n]; if (c.st === 3 || c.buf === undefined) return true; if (!c.st) cast.get(who, n); return false; };
const lasts = (cast, who, n, d) => { const p = cast.p.get(who), c = p && p.clips && p.clips[n]; return c ? c.dur : d; };
function other(cast, fig, n, key) { // choose once per move, never the one he used last
  const V = OTHER[n]; if (!V) return n; const m = fig.vm || (fig.vm = {}); if (fig.vk === key && fig.vo === n && fig.vn) return fig.vn;
  const all = V.filter((q) => owns(cast, 'ren', q)), C = all.length && cast.p.get('ren').clips; for (const q of all) if (C[q].st !== 3 && C[q].buf !== null) cast.get('ren', q); // a drawing still wet is put to dry for the next time
  // three cuts are one sentence: the second and third go on from the side the one before them ended on
  const pair = /^slash[23]$/.test(n) && /^slash[12]/.test(fig.vn || '') && all.find((q) => C[q].st === 3 && /b$/.test(q) === /b$/.test(fig.vn)), L = all.filter((q) => q !== m[n] && C[q].st === 3), v = pair || (L.length ? L[(Math.random() * L.length) | 0] : n); fig.vk = key; fig.vo = n; fig.vn = m[n] = v; return v;
}
// The eye goes from one drawing to the next: out of a stride into a move he goes by way of a few drawings made for just that, from the quarter of the
// stride he is in. The move has begun all the same: its clock runs, and the first of them is there in the very next picture
export function chooseRonin(r, s, p, fig, dt, mode) {
  const cast = r.cast, L = fig.said, g0 = fig.gp, sel = choose(r, s, p, fig, dt, mode), face = fig.face; let B = fig.br;
  const turns = L && L.face !== face && fig.tr && fig.tr.f === face; // (he turns round: the drawings of that begin with his face still the old way)
  if (L && L.n !== sel.n && mode === 'play' && (turns || (!fig.tr && L.face === face)) && !(p.arm && p.arm !== 'sword')) {
    const n = VIA.test(L.n + '2') ? L.n + '2' + sel.n : '', c = n && owns(cast, 'ren', n) ? cast.get('ren', n) : null; B = c && c.st === 3 ? { c, face, to: sel.n, q: Math.floor(((g0 % 1) + 1) % 1 * 4), t: -dt } : null;
  }
  if (B && (B.to !== sel.n || B.face !== face || B.c.st !== 3)) B = null;
  if (B) { B.t += dt; const k = B.c.n >> 2, i = Math.floor(B.t / B.c.dt[0] + 0.02); if (i >= k) B = null; else { fig.br = B; fig.said = { n: sel.n, face }; B.c.seen = cast.tick; return { n: B.c.name, i: B.q * k + i }; } }
  fig.br = B; fig.said = { n: sel.n, face }; return sel;
}
function choose(r, s, p, fig, dt, mode) {
  const cast = r.cast;
  const sp = Math.abs(p.vx), play = (n) => { if (fig.cn !== n) { fig.cn = n; fig.ct = 0; } else fig.ct += dt; return { n, t: fig.ct }; };
  const still = { idle: 1, move: 1 }; let st = mode === 'title' ? 'idle' : p.st; const was = fig.st, cut = st === 'slash' || st === 'heavy' || st === 'counter';
  // after the painting of the last cut the sword is already home: the swing the world was in the middle of is over
  if (fig.home) { if (mode === 'play' && (still[st] || cut) && p.cid === fig.home.cid && !s.foes.some((f) => f.st !== 'dead')) { if (cut) st = 'idle'; fig.steel = false; } else fig.home = null; }
  fig.st = st; fig.face = p.face; if (st !== 'guard') fig.pfx = null; // the bright drawing belongs to the parry he made, not the next one
  if (fig.after && !still[st] && !(cut && p.cid === fig.afterCid)) fig.after = ''; // nor the pose of a victory to a later moment
  if (mode === 'title') { fig.steel = false; return play('idle'); }
  if (s.phase === 'ending') { if (s.pt > 2.5) return s.pt - 2.5 < 1.33 ? { n: 'kneel', t: s.pt - 2.5 } : play('seiza'); return play('idle'); }
  // steel: the sword comes out when a fight begins and goes home, slowly, when it is over
  if (fig.steel == null) fig.steel = !!p.drawn;
  if (!still[st]) { if (st !== 'air' && st !== 'heal' && st !== 'bow' && st !== 'take' && st !== 'sit' && st !== 'dead' && st !== 'focus' && st !== 'iai') fig.steel = true; }
  // the things he was given have no scabbard: he carries them in his hands, on the road too
  const arm = p.arm && p.arm !== 'sword' && s.phase === 'play'; if (arm) { fig.steel = true; fig.calm = 0; if (fig.tr && fig.tr.n !== 'land' && fig.tr.n !== 'gale' && fig.tr.n !== 'zan1' && !/^sw|end$/.test(fig.tr.n)) fig.tr = null; }
  if (p.drawn && !fig.steel && !fig.home && s.phase !== 'standoff' && still[st]) { fig.steel = true; if (sp < 60) fig.tr = { n: 'draw', t: 0 }; }
  if (!arm && !p.drawn && fig.steel && still[st]) { fig.calm = (fig.calm || 0) + dt; if (sp < 12 && fig.calm > 0.35 && !fig.tr) { fig.steel = false; fig.tr = { n: 'sheathe', t: 0 }; } else if (sp > 60 && fig.calm > 1.1) fig.steel = false; } else fig.calm = 0;
  const steel = fig.steel;
  if (st === 'move' || st === 'idle') {
    const set = arm && ARMS[p.arm].fig ? ARMS[p.arm].fig : 'ren';
    // the wind he calls; the moment after the last blow; the flick that cleans the blade
    if (fig.call) { const n = steel ? 'gale' : 'gale0'; if (sp < 70 && owns(cast, set, n)) fig.tr = { n, t: 0 }; fig.call = 0; }
    if (fig.after && !still[was]) { const n = arm ? 'zan1' : fig.after; if (sp < 60 && owns(cast, set, n)) { fig.tr = { n, t: 0 }; fig.next = arm ? '' : 'chiburi'; } fig.after = ''; }
    const out = !still[was]; if (out) fig.out = 0.3; else fig.out = Math.max(0, (fig.out || 0) - dt);
    fig.v0 = st === 'move' ? sp : 0; const rising = sp > (fig.vp || 0) + 0.5, slows = sp < (fig.vp || 0) - dt * 240 && sp < 190 && !(s.prev && (p.vx > 0 ? s.prev.right : s.prev.left)); fig.vp = sp; // slows: he has let go of the run, so he brakes and does not fade through a walk
    // he turns round: the heel goes in, the hips come first, the scarf last. The rules have already turned him, only the drawing takes its quarter second
    if (fig.pf && fig.pf !== p.face && still[was] && s.phase === 'play' && !(fig.tr && /^(gale|zan|chi)/.test(fig.tr.n))) { const n = steel ? 'swturn' : st === 'move' ? 'wheel' : 'turn'; if (owns(cast, set, n)) { fig.tr = { n, t: (n === 'wheel' ? 0.035 : 0) - dt, f: p.face }; fig.next = ''; if (n !== 'turn') fig.gp = steel ? 0.72 : 0.94; } }
    fig.pf = p.face;
    if (fig.tr) { fig.tr.t += dt; const L = { draw: 0.53, sheathe: 1.38, land: 0.32, stop: 0.5, stop2: 0.5, stop3: 0.5, stop4: 0.5, look: 2.94, start: 0.27 }[fig.tr.n] || lasts(cast, set, fig.tr.n, 0.4); const quiet = fig.tr.f ? fig.tr.f === p.face && (fig.tr.n === 'swturn' || (fig.tr.n === 'wheel' ? st === 'move' : sp < 60)) : fig.tr.n === 'start' || fig.tr.n === 'swstart' ? sp > 8 : /^(sw)?stop/.test(fig.tr.n) ? st === 'idle' || !rising : sp < 40; if (fig.tr.t >= L || !quiet) { const nx = quiet && fig.next; fig.next = ''; fig.tr = nx && owns(cast, 'ren', nx) ? { n: nx, t: 0 } : null; } }
    if (was === 'air' && sp > 100) fig.gp = steel ? 0.78 : 0.95; // out of the air he runs on, from the foot that comes down
    if (was === 'air' && !fig.tr && sp < 60) fig.tr = { n: steel && owns(cast, set, 'swland') ? 'swland' : 'land', t: 0 };
    // sword in hand he never snaps from one stance to the next: he gathers himself out of a run, a dash, a cut in the air
    if (steel && !fig.tr && !still[was] && sp < 70) { const n = was === 'dodge' && fig.cn === 'dash' ? 'dashend' : was === 'slash' && fig.air ? 'airend' : ''; if (n && owns(cast, set, n)) fig.tr = { n, t: 0 }; }
    if ((st === 'idle' || slows) && steel && fig.fast > 190 && !fig.tr) { const q = ['swstop', 'swstop4', 'swstop2', 'swstop3'][Math.floor(fig.gp * 4 + 0.5) & 3], n = dry(cast, set, q) ? q : 'swstop'; if (owns(cast, set, n)) { fig.tr = { n, t: 0 }; fig.fast = 0; } }
    if ((st === 'idle' || slows) && fig.fast > 190 && !steel && !fig.tr) { const q = ['stop4', 'stop2', 'stop3', 'stop'][Math.floor(fig.gp * 4 - 0.16) & 3]; fig.tr = { n: dry(cast, set, q) ? q : 'stop', t: 0 }; fig.fast = 0; }
    if (st === 'move' && was === 'idle' && !steel && (fig.fast || 0) < 30 && sp < 110 && !fig.tr) { fig.tr = { n: 'start', t: 0 }; fig.gp = 0.94; }
    fig.fast = st === 'move' ? Math.max(sp, (fig.fast || 0) - dt * 900) : 0;
    if (fig.tr) { fig.cn = ''; return { n: fig.tr.n, t: fig.tr.t }; }
    const drift = st === 'idle' && sp < 120; // the last of a dodge or a push carries him, his feet do not walk
    fig.rest = sp < 100 && !rising && /^(stalk|walk)$/.test(fig.cn) && slows ? true : fig.out > 0 && steel && sp < 60 && s.prev && !s.prev.left && !s.prev.right && !VIA.test(fig.cn + '2') ? true : fig.rest && !rising; // a man who walks and is let go comes to rest in the steps he has left, and one who comes out of a roll or a blow with no key held stays in the stance he came out into
    if (sp > 10 && !drift && !fig.rest) {
      const run = sp > 195 || (steel && rising && (!s.arena || s.lesson) && s.phase === 'play'), n = run ? (steel ? 'runsword' : 'run') : steel ? 'stalk' : 'walk', own = cast.get(roninSet(cast, s, p, { n }), n), stride = (own && own.stride) || 169;
      if (n === 'runsword' && (fig.cn === 'guardidle' || (fig.cn === 'stalk' && !owns(cast, set, 'stalk2runsword')) || (fig.cn !== n && fig.cn !== 'stalk' && fig.last && !fig.last.c.loop && fig.last.c.name !== 'swstart' && fig.last.i === fig.last.c.n - 1 && REST.test(fig.last.c.name))) && owns(cast, set, 'swstart')) { fig.tr = { n: 'swstart', t: 0 }; fig.gp = 0.125; fig.cn = ''; return { n: 'swstart', t: 0 }; }
      if (n === 'runsword' && fig.out && fig.cn !== n && fig.cn !== 'stalk' && !(fig.last && fig.last.c.name === 'swstart')) fig.gp = 0.76; // out of a long stance the hind foot pushes off
      if ((n === 'stalk' || n === 'walk') && !VIA.test(fig.cn + '2')) fig.gp = 0.06; // from any stance the front foot is the first to carry him
      fig.gp = (fig.gp + (run && sp < 150 ? 150 : sp) * dt / (stride * SC)) % 1; fig.cn = n; fig.idleT = 0; return { n, u: fig.gp };
    }
    fig.idleT = (fig.idleT || 0) + dt; if (!steel && s.phase === 'play' && fig.idleT > 5.5) { fig.idleT = 0; const L = ACTS.filter((n) => n !== fig.act && owns(cast, 'ren', n)); fig.act = L[(Math.random() * L.length) | 0] || 'look'; fig.tr = { n: fig.act, t: 0 }; }
    if (!steel && s.phase === 'play' && (r.windAt ? Math.abs(r.windAt(p.x, 60)) > 0.95 : s.wind.gust > 0.55) && owns(cast, 'ren', 'gust')) { fig.idleT = 0; return play('gust'); }
    // the instant between a move and the step he is already asking for: the last drawing stands, no stance flashes up in between
    if (out && steel && st === 'idle' && fig.last && fig.last.c.st === 3 && !fig.last.c.loop) { fig.cn = ''; return { n: fig.last.c.name, i: fig.last.i }; }
    return play(steel ? 'guardidle' : 'idle');
  }
  fig.pf = p.face; fig.tr = null; fig.next = ''; fig.call = 0; fig.fast = 0; fig.idleT = 0; const V = (n, key) => (arm ? n : other(cast, fig, n, key));
  switch (st) {
    case 'air': fig.cn = ''; return { n: steel && !arm && (fig.leap === 'swjump' || dry(cast, 'ren', 'swjump')) ? 'swjump' : 'jump', t: clamp((PT.jumpV - p.vy) / (2 * PT.jumpV), 0, 0.99) * 0.58 };
    case 'guard': {
      const X = fig.pfx; if (X) { X.t += r.hitstop > 0 ? 0 : dt; if (X.t < (X.big ? 0.35 : 0.31)) return { n: V(X.big ? 'parry' : 'block', X), t: X.t }; fig.pfx = null; }
      return p.stt < 0.08 ? { n: 'guardin', t: p.stt } : play('guard');
    }
    case 'dodge': fig.face = p.dodgeDir || p.face; if (p.vault || fig.cn === 'dash') { fig.cn = 'dash'; return { n: 'dash', t: p.stt }; } fig.cn = 'dodge'; if (!arm && p.dodgeDir === -p.face && owns(cast, 'ren', 'back')) { fig.face = p.face; return { n: 'back', t: p.stt }; } return { n: 'dodge', t: p.stt };
    case 'slash': { fig.cn = 'slash'; const n = STRIKE.slash[p.combo || 0], key = 's' + p.cid + '.' + (p.combo || 0); /* the three cuts of a combo share a cid */ if (fig.sk !== key) { fig.sk = key; fig.lunge = !p.combo && was === 'move' && fig.v0 > 200; } fig.air = p.y > 10; return { n: p.y > 10 ? 'airslash' : fig.lunge && !arm && owns(cast, 'ren', 'slashrun') ? 'slashrun' : V(n, key), t: p.stt }; }
    case 'heavy': case 'counter': fig.cn = st; return { n: V(st, st + p.cid), t: p.stt };
    case 'hit': { fig.cn = st; const n = fig.hitN || 'hit'; return { n: !arm && owns(cast, 'ren', n) ? n : 'hit', t: p.stt }; }
    case 'heal': case 'bow': case 'take': fig.cn = st; return { n: st, t: p.stt };
    case 'sit': return s.pt < 1.33 ? { n: 'kneel', t: s.pt } : play('seiza');
    case 'kneel': return play('seiza');
    case 'dead': fig.cn = 'dead'; return { n: 'dead', t: s.phase === 'dead' ? s.pt : p.stt };
    case 'focus': if (was !== 'focus') fig.fo = 0; fig.fo = (fig.fo || 0) + dt; return fig.fo < 0.54 ? { n: 'focusin', t: fig.fo } : play('focus');
    case 'iai': { const t = s.so ? s.so.t : p.stt; fig.steel = t < 1.1; return s.so && s.so.st === 'cut' ? { n: 'iai', t } : { n: 'focus', t }; }
  }
  return play('idle');
}

// which set of drawings: the blade's, or those of the weapon in his hands (rites and standoffs always belong to the blade)
export function roninSet(cast, s, p, sel) { const w = ARMS[p.arm] && ARMS[p.arm].fig; return w && s.phase !== 'standoff' && s.phase !== 'ending' && sel && cast.all(w) && cast.p.get(w).clips[sel.n] ? w : 'ren'; }

// ---------- which drawing: everyone else ----------
const ALIAS = { combo: ['cut'], dthrust: ['thrust', 'rthrust', 'cut'], thrust: ['thrust', 'rthrust'], rthrust: ['rthrust', 'thrust'], cut2: ['cut2', 'cut'], bash: ['bash', 'overhead'], sweep: ['sweep', 'cut2', 'cut'], lunge: ['lunge', 'rthrust', 'thrust'], overhead: ['overhead', 'cut'] };
const pickClip = (cast, who, names) => { for (const n of names) if (cast.has(who, n)) return n; return 'idle'; };
export const atkClip = (cast, who, atk) => pickClip(cast, who, ALIAS[atk] || [atk, 'cut', 'thrust', 'overhead']);
// second versions of a foe's main attack, and the masters' second-phase forms: same answer, same length, another drawing
const MAIN = { bandit: 'cut', duelist: 'cut', archer: 'shoot', spear: 'thrust', brute: 'overhead' };
const FORM2 = { gonroku: { lunge: 'atk_b', flurry: 'atk_c' }, ono: { thrust: 'atk_b', sweep: 'atk_c' }, shizu: { flurry: 'atk_b', rthrust: 'atk_c' }, hyoe: { overhead: 'atk_b', sweep: 'atk_c' }, sotetsu: { flurry: 'atk_b', lunge: 'atk_c' } };
export function chooseFoe(cast, f, who, fig, dt, rec) {
  const play = (n) => { if (fig.cn !== n) { fig.cn = n; fig.ct = Math.random() * 0.5; } else fig.ct += dt; return { n, t: fig.ct }; }, sp = Math.abs(f.vx), t = f.stt;
  const seg = (n, a, k) => { const c = cast.get(who, n); fig.cn = n; if (!c) return { n, i: 0 }; const S = c.seg3 || [c.n, 0, 0], o = a === 0 ? 0 : a === 1 ? S[0] : S[0] + S[1]; const t0 = c.T[o], t1 = c.T[o + S[a]], t = t0 + (t1 - t0) * clamp(k, 0, 0.9999), i = S[a] ? clamp(frameAt(c, t), o, o + S[a] - 1) : Math.max(0, o - 1); return { n, i, q: clamp((t - c.T[i]) / c.dt[i], 0, 1) }; };
  const p2 = f.boss && f.phase === 2, was = fig.st; fig.st = f.st;
  if (f.st === 'wind' && (was !== 'wind' || fig.atkFor !== f.atk || t < (fig.wt || 0))) { fig.atkFor = f.atk; const b = f.boss ? p2 && (FORM2[who] || {})[f.atk] : MAIN[who] === f.atk && fig.alt !== 1 ? 'atk_b' : ''; fig.alt = b && b === 'atk_b' && !f.boss ? 1 : 0; fig.atkN = b && owns(cast, who, b) ? b : atkClip(cast, who, f.atk); }
  fig.wt = t; const atkN = fig.atkFor === f.atk && fig.atkN ? fig.atkN : atkClip(cast, who, f.atk);
  if (f.st !== 'ready' && f.st !== 'enter' && f.st !== 'approach') fig.act = null;
  switch (f.st) {
    case 'lesson': return t < 0.7 && owns(cast, who, 'shift') ? { n: 'shift', t: t * 0.6 } : play('guard'); // the blade level, waiting
    case 'wind': { const c = cast.get(who, atkN), at = fig.side || 0, w = f.windT || 0.5, T = Math.min(0.18, w * 0.3); if (c && c.sa && at && c.sa !== at && owns(cast, who, 'to' + c.sa)) { if (t < T) { fig.cn = atkN; return { n: 'to' + c.sa, t: t / T * 0.219 }; } return seg(atkN, 0, (t - T) / (w - T)); } return seg(atkN, 0, t / w); }
    case 'act': return seg(atkN, 1, t / ((ATK[f.atk] || {}).act || 0.12));
    case 'rec': fig.side = (cast.get(who, atkN) || {}).sz || fig.side; return seg(atkN, 2, t / (((ATK[f.atk] || {}).rec || 0.6) * (rec || 1)));
    case 'stun': { if (was !== 'stun' || t < (fig.wtS || 0)) { const L = [f.boss ? 'hurt' : 'stun2', 'stun'].filter((n) => owns(cast, who, n) && n !== fig.stunN); fig.stunN = L[0] || 'stun'; } fig.wtS = t; fig.cn = 'stun'; return { n: fig.stunN, t: t * lasts(cast, who, fig.stunN, 0.4) / Math.max(0.2, f.stunT || 0.32) }; }
    case 'stagger': case 'opened': { fig.cn = 'open'; fig.ot = was === 'stagger' || was === 'opened' ? (fig.ot || 0) + dt : t; return fig.ot < 0.45 ? { n: 'openin', t: fig.ot } : { n: 'open', t: fig.ot }; } // (he falls open once: from reeling to open is one movement)
    case 'block': fig.cn = 'block'; return { n: 'block', t };
    case 'shift': fig.cn = 'shift'; return { n: 'shift', t };
  }
  // a flourish: his arrival, a taunt, the flinch when the man beside him falls
  if (f.boss && !fig.hello && !f.engaged && sp < 30 && f.st !== 'enter') { fig.hello = 1; if (owns(cast, who, 'enter')) fig.act = { n: 'enter', t: 0 }; }
  if (fig.act) { fig.act.t += dt; if (fig.act.t < lasts(cast, who, fig.act.n, 0) && sp < 30) { fig.cn = fig.act.n; return fig.act; } fig.act = null; }
  // a master changes stance by moving there, never by a jump
  { const want = p2 ? 2 : 1; if (was === 'stun' || was === 'shift' || was === 'block') { const c = cast.get(who, was === 'stun' ? fig.stunN : was); if (c && c.sz) fig.side = c.sz; } if (f.boss && fig.side && fig.side !== want && owns(cast, who, 'to' + want)) { fig.side = want; fig.act = { n: 'to' + want, t: 0 }; return fig.act; } fig.side = f.boss ? want : 0; }
  if (sp > 6) { const wn = p2 && owns(cast, who, 'walk2') ? 'walk2' : sp > 150 && owns(cast, who, 'charge') ? 'charge' : 'walk', w = cast.get(who, wn), st = (w && w.stride) || 88, dir = Math.sign(f.vx) * f.face || 1; fig.gp = (((fig.gp + dir * sp * dt / (st * SC * sizeOf(who))) % 1) + 1) % 1; fig.cn = wn; fig.calm = 0; return { n: wn, u: fig.gp }; }
  if ((f.guard || 0) >= 0.6 && who !== 'archer') return play('guard').t < 0.18 ? { n: 'guard', t: fig.ct } : { n: 'guard', t: 9 };
  fig.calm = (fig.calm || Math.random()) + dt; if (fig.calm > 2.6) { fig.calm = 0; const n = f.boss ? 'taunt' : 'idle2'; if (owns(cast, who, n) && (!f.boss || Math.random() < 0.5)) { fig.act = { n, t: 0 }; return fig.act; } }
  return play(p2 && owns(cast, who, 'idle2') ? 'idle2' : 'idle');
}
export function chooseDuel(cast, so, who, fig, dt) { // the man across from him in a standoff
  const play = (n) => { if (fig.cn !== n) { fig.cn = n; fig.ct = 0; } else fig.ct += dt; return { n, t: fig.ct }; }, pose = standoffPose(so), has = cast.has(who, 'sowait');
  if (pose === 'walk' || pose === 'next') { fig.gp = (fig.gp + (pose === 'next' ? 220 : 150) * dt / (((cast.get(who, 'walk') || {}).stride || 88) * SC * sizeOf(who))) % 1; if (so.t > 1.5) return play(has ? 'sowait' : 'idle'); return { n: 'walk', u: fig.gp }; }
  if (!has) { const n = atkClip(cast, who, 'thrust'), c = cast.get(who, n), S = (c && c.seg3) || [18, 7, 20]; if (pose === 'tell') return { n, i: Math.floor(S[0] * clamp((so.t - so.tellAt) / 0.42, 0, 0.95)) }; if (pose === 'feint') return { n, i: Math.min(3, S[0] - 1) }; if (pose === 'strike' || pose === 'fail') return { n, i: S[0] + Math.min(S[1] - 1, Math.floor((pose === 'strike' ? so.ts : so.t + 0.1) * 40)) }; return play('idle'); }
  if (pose === 'tell') return { n: 'sotell', t: so.t - so.tellAt }; if (pose === 'feint') return play('sofeint');
  if (pose === 'strike') return { n: 'sostrike', t: Math.min(0.1, so.ts * 0.25) }; if (pose === 'fail') return { n: 'sostrike', t: so.t + 0.06 };
  return play('sowait');
}

// ---------- the sword's ink ----------
// A cut is one loaded stroke: the brush lands, swells through the belly of the arc, splits into bristles and dries from the
// tail. The path is the blade's own path through the drawings, turned about the hands so a fast arc stays an arc.
function arcOf(c, i0, i1) {
  const W = c.path; if (W && !W.pack) W.pack = c.pack; if (W) { c = W; i0 = W.k; i1 = W.tip.length - 1; } // the blade was followed more closely than it was drawn
  i1 = Math.min(i1, c.tip.length - 1); i0 = Math.min(i0, i1); // never past its last drawing
  { const ang = (i) => Math.atan2(c.tip[i][1] - c.base[i][1], c.tip[i][0] - c.base[i][0]), d = (a, b) => { let q = b - a; while (q > Math.PI) q -= 2 * Math.PI; while (q < -Math.PI) q += 2 * Math.PI; return q; }; let sw = 0; for (let i = i0; i < i1; i++) sw += d(ang(i), ang(i + 1)); for (let n = 0; n < 4 && i0 > 0 && Math.abs(sw) < 1.3; n++) { const q = d(ang(i0 - 1), ang(i0)); if (q * sw < 0 && Math.abs(sw) > 0.2) break; if (Math.abs(q) < 0.03) break; sw += q; i0--; } }
  // the ink is the air the blade itself has crossed: hands and angle are followed drawing by drawing, so stroke and steel always agree
  const K = []; let last = null, turn = 0; const pol = c.pack.who.includes('spear') || c.pack.who.includes('ono') || c.pack.who === 'brute';
  for (let i = i0; i <= i1; i++) { const T = c.tip[i], B = c.base[i], dx = T[0] - B[0], dy = T[1] - B[1], l = Math.hypot(dx, dy); let a = l > 5 || last == null ? Math.atan2(dy, dx) : last; if (last != null) { while (a - last > Math.PI) a -= 2 * Math.PI; while (a - last < -Math.PI) a += 2 * Math.PI; turn += a - last; } last = a; K.push([B[0], B[1], a, l]); }
  // a stroke ends where the blade stops or turns back, and only the last of the swing leaves ink
  let m = K.length; const way = Math.sign(turn) || 1; while (m > 3 && Math.abs(K[m - 1][2] - K[m - 2][2]) < 0.09) m--; let p0 = 0; while (p0 < m - 3 && (K[p0 + 1][2] - K[p0][2]) * way < 0.05) p0++;
  while (p0 < m - 3 && Math.abs(K[m - 1][2] - K[p0 + 1][2]) > 1.75) p0++;
  const P = [], N = 84, Q = K.slice(p0, m), seg = Q.length - 1, swept = seg > 0 ? Math.abs(Q[seg][2] - Q[0][2]) : 0; P.thrust = swept < 0.75;
  const cr = (a, b, d, e, t) => 0.5 * (2 * b + (d - a) * t + (2 * a - 5 * b + 4 * d - e) * t * t + (3 * b - a - 3 * d + e) * t * t * t);
  for (let i = 0; i <= N; i++) { const s = (i / N) * seg, k = clamp(s | 0, 0, Math.max(0, seg - 1)), t = s - k, A = Q[Math.max(0, k - 1)], B = Q[k], D = Q[Math.min(seg, k + 1)], E = Q[Math.min(seg, k + 2)], v = (n) => cr(A[n], B[n], D[n], E[n], t); const a = B[2] + (D[2] - B[2]) * t, l = Math.max(4, B[3] + (D[3] - B[3]) * t), nx = Math.cos(a), ny = Math.sin(a); P.push([v(0) + nx * l, v(1) + ny * l, nx, ny, clamp(l, pol ? 40 : 26, 62), i0 + p0 + s]); }
  if (P.thrust) { // a point has no arc: the ink runs along the line it drove down
    const a = P[0], z = P[N], dx = z[0] - a[0], dy = z[1] - a[1], l = Math.hypot(dx, dy) || 1, ux = dx / l, uy = dy / l; P.stub = l < 14 || Math.abs(ux * z[2] + uy * z[3]) < 0.72; // a short sideways flick is no thrust: it leaves nothing
    for (let i = 0; i <= N; i++) { const u = i / N; P[i][0] = a[0] + dx * u + ux * 26 * u; P[i][1] = a[1] + dy * u + uy * 26 * u; P[i][2] = -uy; P[i][3] = ux; } }
  // even steps along the edge and no corners, so the brush runs round in one breath
  const th = P.thrust, sm = (Q, n, it) => { for (let r = 0; r < it; r++) { let pv = Q[0].slice(); for (let i = 1; i < Q.length - 1; i++) { const cu = Q[i].slice(); for (let c = 0; c < n; c++) Q[i][c] = (pv[c] + 2 * Q[i][c] + Q[i + 1][c]) / 4; pv = cu; } } };
  sm(P, 5, 14); const D = [0]; for (let i = 1; i <= N; i++) D.push(D[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1])); const Z = [], tot = D[N] || 1;
  for (let i = 0, k = 0; i <= N; i++) { const d = tot * i / N; while (k < N - 1 && D[k + 1] < d) k++; const u = clamp((d - D[k]) / Math.max(1e-6, D[k + 1] - D[k]), 0, 1), q = P[k].map((v, c) => v + (P[k + 1][c] - v) * u), l = Math.hypot(q[2], q[3]) || 1; q[2] /= l; q[3] /= l; Z.push(q); }
  sm(Z, 5, 10); if (W) for (const q of Z) { const k = clamp(q[5] | 0, 0, W.d.length - 1), u = q[5] - k; q[5] = W.d[k] + ((W.d[k + 1] ?? W.d[k]) - W.d[k]) * u; } Z.thrust = th; Z.stub = th && P.stub; return Z;
}
const ARCS = new WeakMap(); // a clip's stroke never changes: worked out at its first cut and kept with the clip
function arcFor(c, i0, i1) { let M = ARCS.get(c); if (!M) ARCS.set(c, M = new Map()); const k = i0 * 1000 + i1; let P = M.get(k); if (!P) M.set(k, P = arcOf(c, i0, i1)); return P; }
export function newSlash(c, i0, i1, x, y, face, o = {}) { const P = arcFor(c, i0, i1); if (P.thrust) o = Object.assign({}, o, { w: (o.w || 1) * 0.42, len: 1.02 }); return { P, c, x, y, face, sc: SC * (o.size || 1), t: 0, i0, i1, live: 1, w: o.w || 1, len: o.len || 1.08, red: o.red || 0, foe: o.foe || 0, big: o.big || 0, dry: o.dry || 0.24, seed: Math.random() * 99, head: 0 }; }
const GREY = '#5f564b', CUT = new Map();
// a cut is under a hundred points wide: half the story's brush is all the hair it can show, and a quarter of the paint to carry
function cutTex(col, m) { const key = col + (m & 3); let c = CUT.get(key); if (c) return c; c = makeCanvas(550, 95); const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(brushMask((m & 3) + 4), 0, 0, 550, 95); g.globalCompositeOperation = 'source-in'; g.fillStyle = col; g.fillRect(0, 0, 550, 95); (cutTex.pad || (cutTex.pad = makeCanvas(8, 8))).getContext('2d').drawImage(c, 0, 0, 8, 8); /* the browser puts the painting off until a sheet is first used: use it now, not in the cut */ CUT.set(key, c); return c; }
export const cutDips = () => [INK, GREY].flatMap((c) => [0, 1, 2, 3].map((m) => () => cutTex(c, m))); // the brushes of his cuts and theirs, dipped before the first one
export function drawSlash(g, S, dt, headFrame) {
  const P = S.P, n = P.length; if (n < 3 || P.stub) return false;
  if (headFrame != null) { let h = 0; while (h < n - 1 && P[h + 1][5] <= headFrame + 1) h++; S.head = Math.max(S.head, h); } else { S.live = 0; S.head = Math.min(n - 1, S.head + Math.ceil(dt * 420)); S.t += dt; }
  const k = clamp(S.t / S.dry, 0, 1); if (k >= 1) return false; const head = S.head; if (head < 2) return true;
  const tail = head * smooth(k) * 0.8, f = S.face, x = S.x, y = S.y, at = (j, r) => { const q = P[clamp(j | 0, 0, n - 1)]; return [x + (q[0] + q[2] * q[4] * (r - 1)) * f * S.sc, y - (q[1] + q[3] * q[4] * (r - 1)) * S.sc]; };
  const belly = (j) => { const u = (j - tail) / Math.max(1, head - tail); return Math.pow(Math.sin(Math.PI * clamp(0.015 + u * 0.93, 0, 1)), 0.8) * (1 - 0.6 * k); }, a0 = Math.ceil(tail), W = 0.115 * S.w * (S.foe ? 0.8 : 1), soft = S.foe && !S.big;
  g.globalAlpha = 1; const col = soft ? GREY : INK, th = 1 - k * k, sd = Math.floor(S.seed);
  // one pass of a real brush: hair marks and dry breaks keep their place on the path, so the ink never swims
  const pass = (tex, r0, wide) => {
    for (let j = a0; j < head; j++) { if (P[j][1] < 1) continue; /* ink stays above the ground */ const h = W * wide * belly(j), hh = W * wide * belly(j + 1), p = at(j, S.len + r0 - h / 2), q = at(j + 1, S.len + r0 - hh / 2), dx = q[0] - p[0], dy = q[1] - p[1], L = Math.hypot(dx, dy); if (L < 0.05) continue; const w = Math.max(1, h * P[j][4] * S.sc), nx = P[j][2] * f, ny = -P[j][3];
      g.save(); g.translate(p[0], p[1]); g.rotate(Math.atan2(dy, dx)); if (nx * dy - ny * dx < 0) g.scale(1, -1); g.drawImage(tex, j / (n - 1) * (tex.width - 7), 0, tex.width / (n - 1), tex.height, -0.6, -w / 2, L + 1.4 + w * 0.03, w); g.restore(); }
  };
  pass(cutTex(col, sd), 0, th); // one stroke, and nothing else: the paper round it does the work
  g.globalAlpha = 1; return true;
}
export const slashEnd = (S, r = 1) => { const a = S.P[Math.max(0, S.head - 1)], b = S.P[S.head]; const q = (p) => [S.x + (p[0] + p[2] * p[4] * (r - 1)) * S.face * SC, S.y - (p[1] + p[3] * p[4] * (r - 1)) * SC]; return [q(a), q(b)]; };

// ---------- the tower shield: planks, an iron rim, and a way to lose it ----------
// the brute's door of planks: two loads of the same black his robe is made of, the bars left as worn paper, one red turn of the brush.
// (x, y) is the foot of it; flat 0..1: how far it has gone down on its face (then only its thickness shows)
let SH = null, shPots = null;
// its three passes of ink are mixed as soon as a man who carries one is on the road ahead (render.js, castChapter)
export const orderShield = () => { if (!SH && !shPots) shPots = [0, 1, 2].map((i) => new Pot('shield', [i])); };
export function shieldWork(ms) { if (!shPots) return false; if (shPots.every((p) => p.work(ms))) { SH = paintShield(); return true; } return !shPots[0].far; }
function paintShield() {
  const w = 40 * SPX, h = 98 * SPX, X = shieldX, Y = shieldY; orderShield();
  const c = makeCanvas(w, h), g = c.getContext('2d'), lay = (i, op, a = 1) => { const S = inkSheet(shieldSpec(i), shPots[i].force()); g.globalCompositeOperation = op; g.globalAlpha = a; g.drawImage(S.upto(1), 0, 0); S.free(); if (i === 2) shPots = null; };
  const body = () => { g.beginPath(); for (let i = 0; i <= 60; i++) { const a = i / 60, q = Math.sin(i * 2.4) * 0.5 + Math.sin(i * 5.1) * 0.35, [x, y] = a < 0.15 ? [lerp(-10, 12.5, a / 0.15), -84 + q * 1.4] : a < 0.5 ? [12.5 + q * 0.5, lerp(-83, 0, (a - 0.15) / 0.35)] : a < 0.65 ? [lerp(13, -10, (a - 0.5) / 0.15), 0.5 + q] : [-10.5 + q * 0.5, lerp(0, -84, (a - 0.65) / 0.35)]; g[i ? 'lineTo' : 'moveTo'](X(x), Y(y)); } g.closePath(); g.fill(); };
  g.fillStyle = '#ece4d4'; body(); { const G = g.createLinearGradient(X(-10), 0, X(13), Y(0) * 0.12); G.addColorStop(0, 'rgba(19,16,14,0.9)'); G.addColorStop(0.55, 'rgba(19,16,14,0.86)'); G.addColorStop(1, 'rgba(19,16,14,0.66)'); g.fillStyle = G; body(); } // thinned ink first, so his arm is behind it
  lay(0, 'source-over');
  lay(1, 'source-atop', 0.92);
  lay(2, 'source-over'); return c;
}
export function drawShield(g, x, y, rot, face, alpha = 1, flat = 0) {
  if (!SH) SH = paintShield(); g.save(); g.translate(x, y); g.scale(face, 1); g.rotate(rot); g.scale(1 - 0.62 * flat, 1); g.globalAlpha = alpha; g.drawImage(SH, -19, -91, 40, 98); g.restore(); g.globalAlpha = 1;
}
export function dryLine(g, x0, y0, x1, y1, w, a, col = INK) { ribbon(g, [x0, y0, (x0 + x1) / 2, (y0 + y1) / 2 - 1, x1, y1], (u) => w * Math.sin(Math.PI * Math.min(1, u + 0.06)), col, a, 0.3); }
