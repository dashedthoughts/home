// The grand scenes. Twice in every duel the fight stops being a fight and becomes a painting: once when the master
// changes stance, once at the last cut. Drawn live (never a video), so they are sharp on any screen; any press ends them.
// Space: the origin is the middle of the screen, one unit is H/900 (landscape) or W/620 (portrait).
import { INK, rng, clamp, lerp, smooth, hash, makeCanvas, brushTex, brushMask, masksFrom, hasMask, texKeys, dropTex, lay } from './brush.js';
import { Pot } from './mixer.js';
export { lay };
import { drawFrame, frameAt, sizeOf } from './actors.js';
import { BOSSES, ARMS } from './data.js';
import { Shift, EDIT, STAND, over } from './shift.js';
import { Inks, laid, drawRoad, drawEnd, drawRan, finPose, keyOf, eighth, fallClip, roadPictures, ROAD_T, END_T, RAN_T, wipe, drawOpen, OPENING, OPEN_T } from './kill.js';
const RED = '#b3161a', PAPER = '#f4eddd', TAU = Math.PI * 2;
const E = (a, b, t) => smooth(a, b, t), out = (u) => 1 - Math.pow(1 - clamp(u, 0, 1), 3), inn = (u) => Math.pow(clamp(u, 0, 1), 3);
const JP = '"Yu Mincho","YuMincho","Hiragino Mincho ProN","Noto Serif JP","Noto Serif CJK JP","Noto Sans JP",serif';

// brushes live only as long as the chapter that dipped them (a phone has no room for five masters' paints)
export const brushKeys = () => texKeys();
export const dropBrushes = (all) => { dropTex(all); if (all && pots) { for (const p of pots) if (p) p.drop(); pots = null; } }; // all: the eight uncoloured strokes too, when he leaves the game
// The eight bare brushes are ordered on the title page, those of the sword (4 to 7) first, so that no cut ever waits for its brush
let pots = null; masksFrom((m) => { const p = pots && pots[m]; if (!p) return null; pots[m] = null; return p.force(); });
export const orderBrushes = () => { if (!pots) pots = []; for (const m of [4, 5, 6, 7, 0, 1, 2, 3]) if (!pots[m] && !hasMask(m)) pots[m] = new Pot('mask', [m]); };
export function brushWork(ms) { if (pots) for (const m of [4, 5, 6, 7, 0, 1, 2, 3]) { const p = pots[m]; if (!p) continue; if (p.work(ms)) { brushMask(m); return true; } if (!p.far) return true; } return false; }
// each master's paper and his one word
const IMG = { gonroku: { sky: ['#e7ecd2', '#a9bd7c'], tint: '#4d6b2c', kan: '割' }, ono: { sky: ['#fbe5b4', '#e29a3a'], tint: '#a54a12', kan: '鴉' }, shizu: { sky: ['#f5efe9', '#c9d3d6'], tint: '#2f2824', kan: '鳥居' }, hyoe: { sky: ['#1b2230', '#4b556b'], tint: '#e07a1c', dark: 1, kan: '灯' }, sotetsu: { sky: ['#f7e3de', '#d9a9a6'], tint: '#2f2824', kan: '月' } };
// the colours each master's paintings dip a brush in (which of the eight strokes, 0 to 7).
// Nothing else is prepared: a brush nobody lays down is memory a phone needs. test.mjs holds these lists to the scenes.
const DIPS = { all: [[INK, '1']], gonroku: [['#4d6b2c', '7'], ['#a9bd7c', '13'], ['#fffaf0', '02']], ono: [['#a54a12', '7'], ['#e29a3a', '13'], ['#fffaf0', '02']], shizu: [['#2f2824', '7'], ['#c9d3d6', '13'], ['#fffaf0', '02']], hyoe: [['#e07a1c', '7'], ['#4b556b', '13'], ['#6b7894', '02']], sotetsu: [['#2f2824', '7'], ['#d9a9a6', '13'], ['#fffaf0', '02']] };
const ATTACK = { gonroku: ['cut', 'flurry'], ono: ['lunge', 'sweep'], shizu: ['flurry', 'rthrust'], hyoe: ['overhead', 'sweep'], sotetsu: ['rthrust', 'cut2'] };

// the hairs of a dry brush over the soft shape in P. The noise stands on a coarse lattice (kx, ky points to a pixel), so its corners are worked out once
// and not four for every pixel. cs, sn: which way the brush went
const lattice = (w, H, cs, sn, kx, ox, ky, e) => {
  const xs = [0, w * cs, H * sn, w * cs + H * sn], ys = [0, -w * sn, H * cs, H * cs - w * sn], a0 = Math.floor(Math.min(...xs) * kx + ox) - 1, b0 = Math.floor(Math.min(...ys) * ky) - 1, n = Math.floor(Math.max(...xs) * kx + ox) + 3 - a0, m = Math.floor(Math.max(...ys) * ky) + 3 - b0, T = new Float64Array(n * m);
  for (let r = 0; r < m; r++) for (let p = 0; p < n; p++) T[r * n + p] = hash((p + a0) * 131 + (r + b0) * 7919, e);
  return (X, Y) => { const a = Math.floor(X), b = Math.floor(Y), u = X - a, v = Y - b, i = (b - b0) * n + a - a0; return lerp(lerp(T[i], T[i + 1], u), lerp(T[i + n], T[i + n + 1], u), v); };
};
export function dry(P, w, H, cs, sn, seed) {
  const n1 = lattice(w, H, cs, sn, 0.012, 0, 0.3, seed), n2 = lattice(w, H, cs, sn, 0.03, 9, 0.75, seed + 3);
  for (let Y = 0; Y < H; Y++) for (let X = 0; X < w; X++) { const o = (Y * w + X) * 4, d = P[o + 3] / 255; if (d < 0.02) { P[o + 3] = 0; continue; } let a = 1; if (d < 0.97) { const L = X * cs + Y * sn, A = Y * cs - X * sn, v = 0.62 * n1(L * 0.012, A * 0.3) + 0.38 * n2(L * 0.03 + 9, A * 0.75); a = clamp((d * 1.15 - v * 1.05 + 0.02) * 2.6, 0, 1); a *= 0.55 + 0.45 * d; } P[o] = 246; P[o + 1] = 241; P[o + 2] = 228; P[o + 3] = a * 250; }
}
export class Cine {
  constructor(cast) { this.cast = cast; this.on = null; this.beat = null; this.inks = new Inks(); this.duel = new Shift(); this.world = null; this.kills = 0; this.halos = new Map(); }
  // before it is needed: fetch and wet the close-up drawings
  warm(boss) { if (!IMG[boss]) return; if (!this.cast.has('x_' + boss, 'fall')) this.cast.pack(boss).warm('fall'); for (const k in ARMS) if (ARMS[k].from === boss && ARMS[k].fig) { this.cast.pack('x_' + ARMS[k].fig).warm('guardidle'); this.cast.pack(ARMS[k].fig).warm('guardidle'); } const a = this.cast.pack('x_ren'), b = this.cast.pack('x_' + boss); for (const k of ['runsword', 'dash', 'heavy', 'counter', 'guardin', 'sheathe', 'look', 'idle']) a.warm(k); for (const k of ['shift', 'fall', ...ATTACK[boss]]) b.warm(k); if (boss === 'sotetsu') this.cast.pack('ren').warm('run'); const T = this.todo = []; for (let m = 0; m < 8; m++) T.push(() => brushMask(m));
    for (const [c, ms] of [...DIPS[boss], ...DIPS.all]) for (const m of ms) T.push(() => brushTex(c, m & 3, m > 3 ? 0.8 : 0.6)); }
  // one small job a picture. What the painter in the next room has finished is taken in; what must be done here is done a little at a time, and
  // in the middle of a fight (busy) only when it is for this fight
  idle(ms = 3, busy = false) {
    if (brushWork(ms)) return; if (this.todo && this.todo.length && !(pots && pots.some((p) => p))) { this.todo.shift()(); return; } const D = this.duel, K = this.inks;
    if (D.wet) { if (D.work(ms)) return; } else if (D.m && !D.m.land && D.ask(this.world, D.m.boss)) { D.land(this.world, D.m.V, (q) => this.tooth(q, D.m.V, 0.3)); return; }
    if (K.m && !K.m.sheet) { if (K.away || !busy) { if (K.work(ms)) return; } } if (!busy) wipe.work(ms);
  }
  start(kind, boss) { if (kind === 'gift') { const A = ARMS[boss]; if (A && A.from) this.on = { kind, boss: A.from, arm: boss, t: 0, n: 0, T: 5.4 }; return; } if (!IMG[boss]) return; if (kind !== 'shift') return this.finish({ boss, arm: this.arm || 'sword', dir: 1 }); this.on = { kind, boss, t: 0, n: 0, T: 6.4 }; }
  // ---------- the finishing blows (kill.js). `next` is the picture whose stroke is being painted while the fight goes on ----------
  view(W, H) { const port = W / H < 1.1, u = port ? W / 620 : H / 900; return { hw: W / 2 / u, hh: H / 2 / u, u, port, small: port || (typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches) }; }
  prepare(boss, arm, W, H, last) { // called every frame: cheap when there is nothing to do
    if (!boss) this.moved = ''; if (IMG[boss]) { if (this.moved !== boss && !(this.on && this.on.kind === 'shift')) this.duel.prep(boss, this.view(W, H)); } else if (this.duel.m) this.duel.drop();
    this.arm = arm; if (last) { const n = fallClip(this.cast, last, this.kills); for (const w of [last, 'x_' + last]) this.cast.get(w, n); } const L = roadPictures(arm), id = boss && IMG[boss] ? boss : L[this.kills % L.length]; if (this.next !== id) { this.next = id; if (!boss) { const p = finPose(this.cast, arm, id, this.kills); this.cast.pack(p.who).warm(p.clip); this.cast.pack('x_' + p.who).warm(p.clip); } } this.inks.prep(id, this.V = this.view(W, H), 3 + this.kills * 7 % 97, keyOf(this.cast, arm, id, this.kills)); }
  // f: { boss | foe, fall (clip), arm, dir: the way he faces, near: -1..1, lean: -1..1, pic }
  finish(f) {
    const boss = f.boss || '', L = roadPictures(f.arm), pic = f.pic || boss || (L.includes(this.next) ? this.next : L[this.kills % L.length]), seed = f.seed || 3 + this.kills * 7 % 97, V = f.V || this.V; if (!boss && !f.sure && !(V && this.inks.m && this.inks.m.sheet && this.inks.m.key === this.inks.key(pic, V, seed, keyOf(this.cast, f.arm, pic, this.kills)) && this.put(null, (this.pz = finPose(this.cast, f.arm, pic, this.kills)).who, this.pz.clip, 0, 0, 0, 1, 1))) return false; // its ink is not mixed yet: he falls on the road like the others
    const ran = boss === 'sotetsu', fall = f.fall && !boss ? f.fall : fallClip(this.cast, boss || f.foe); this.kills++; this.on = Object.assign({ near: 0, lean: 0 }, f, { kind: ran ? 'ran' : boss ? 'fall' : 'kill', boss: boss || f.foe, foe: f.foe || boss, pic, seed, key: ran ? 'fall' : keyOf(this.cast, f.arm, pic, this.kills - 1), fall, raise: boss && !ran ? ATTACK[boss][0] : '', pose: ran ? null : finPose(this.cast, f.arm, pic, this.kills - 1), t: 0, n: 0, T: ran ? RAN_T : boss ? END_T : ROAD_T, dir: ran ? 1 : f.dir || 1, blow: 1 });
    const o = this.on; o.raiseT = o.raise ? this.dur(boss, o.raise) * 0.3 : 0; return true;
  }
  open(chapter) { const c = OPENING[chapter.i % OPENING.length][0]; this.cast.pack('x_ren').warm(c); this.on = { kind: 'open', blow: 1, boss: '' + chapter.i, chapter, t: 0, n: 0, T: OPEN_T, wait: 9 }; }
  // is the land to be seen behind this drawing? (it comes back while the ink dries)
  get thru() { const o = this.on; return !!(o && o.blow && (o.kind === 'kill' ? o.t < 0.2 || o.t > 1.28 : o.kind === 'open' ? o.t > o.T - 0.46 : o.t < 0.4 || o.t > o.T - 0.46)); }
  // who must be on the paper when the picture opens. A scene holds its breath on the last frame of the fight until they are dry (never longer than 0.6 s)
  cast0(o) { if (o.blow) return [[o.foe, o.fall], ...(o.raise ? [[o.foe, o.raise]] : []), o.pose ? [o.pose.who, o.pose.clip] : ['ren', 'run']]; return o.kind === 'gift' ? [[ARMS[o.arm].fig, 'guardidle']] : [[o.boss, 'shift']]; }
  here(n) { const c = this.cast.get('x_ren', n); return !!(c && c.st === 3); }
  dry(o) { let all = true; for (const [who, n] of this.cast0(o)) { let one = false; for (const w of ['x_' + who, who]) if (this.cast.ready(w) && this.cast.has(w, n)) { const c = this.cast.get(w, n); if (c && c.st === 3) one = true; } if (!one) all = false; } return all; }
  // the chapter is over, or the run is: let go of everything that was painted for it
  drop(all) { this.on = null; this.todo = null; this.next = ''; this.inks.drop(); this.duel.drop(); this.moved = ''; this.halos.clear(); dropBrushes(all); const wash = (c) => { c.width = c.height = 0; }; if (this.sheet) wash(this.sheet.k); this.sheet = null; for (const k in this.flats || {}) wash(this.flats[k]); this.flats = null; }
  ask() { if (this.on && this.on.t > 0.4) this.on.note = this.on.t; } // a key was pressed: say how to go on
  skip() { if (this.on && this.on.t > 0.5) this.on.t = Math.max(this.on.t, this.on.T - (this.on.kind === 'kill' ? 0.28 : 0.45)); }
  get active() { return !!this.on; }
  // the pose `n` of a figure, `s` screen units to a body unit
  fig(g, who, n, t, x, y, s, face, alone) { if (!alone) s *= sizeOf(who); // two people in one picture stand at their true heights
    for (const w of ['x_' + who, who]) { if (!this.cast.ready(w) || !this.cast.has(w, n)) continue; const c = this.cast.get(w, n); if (!c || c.st !== 3) continue; drawFrame(g, c, t < 0 ? 0 : frameAt(c, t), x, y, face, 1, s); return true; } return false;
  }
  sheetOf(g, V) { const F = this.flats || (this.flats = {}), key = 'clean' + V.hw + V.hh; if (!F[key]) { const k = makeCanvas(V.hw * 1.2, V.hh * 1.2), q = k.getContext('2d'); q.setTransform(0.6, 0, 0, 0.6, k.width / 2, k.height / 2); q.fillStyle = '#f8f3e6'; q.fillRect(-V.hw - 9, -V.hh - 9, V.hw * 2 + 18, V.hh * 2 + 18); this.tooth(q, V, 0.22); F[key] = k; } g.drawImage(F[key], -V.hw - 2, -V.hh - 2, V.hw * 2 + 4, V.hh * 2 + 4); } // clean paper, painted once
  // the same, in front of black ink: round him the brush has run dry. The paper comes through in broken hairs that lie along the
  // stroke, thick against his body and fewer further out, so there is no line round him anywhere
  put(g, who, n, t, x, y, s, face, a = 1, bare = 1) { s *= sizeOf(who); if (a <= 0) return false; const w0 = who.startsWith('x_') ? who.slice(2) : who; let c = null; for (const w of ['x_' + w0, w0]) { if (!this.cast.ready(w) || !this.cast.has(w, n) || (w === w0 && this.nearer(w0, n))) continue; const q = this.cast.get(w, n); if (q && q.st === 3) { c = q; break; } } if (!c) return false; if (!g) return true; // (no page: only asking whether the drawing is ready)
    const i = t < 0 ? 0 : frameAt(c, t), F = c.f[i], key = c.pack.who + n + i, D = 1.6, q = D / (c.px || c.pack.px), m = 44; if (bare) { let h = this.halos.get(key);
    if (!h) { h = this.dryness(c.bmp, F, q, m, n.length * 31 + i, this.along(x, y - 45 * s, face)); this.halos.set(key, h); if (this.halos.size > 6) { const k = this.halos.keys().next().value, old = this.halos.get(k); old.width = old.height = 0; this.halos.delete(k); } }
    const k = s / D; g.save(); g.translate(x, y); if (face < 0) g.scale(-1, 1); g.globalAlpha = a; g.drawImage(h, (F[4] * q - m) * k, (F[5] * q - m) * k, h.width * k, h.height * k); g.restore(); } drawFrame(g, c, i, x, y, face, a, s); return true; }
  nearer(who, n) { const C = this.cast.p, a = C && C.get('x_' + who), b = C && C.get(who); return !!(a && a.clips && a.clips[n] && b && b.clips && b.clips[n] && !b.clips[n].buf); } // the close drawing is on its way: the far one is not sent for as well
  // which way the brush was going where he stands (radians, in his own drawing: turned with him)
  along(x, y, face) { const o = this.on, m = this.inks.m, L = o && o.blow && m && m.o.lines && m.o.lines[0], V = this.V; let a = -0.2; if (L && V) { const px = m.o.w / (V.hw * 2); let b = 1e18, u = 0.5; for (let i = 0; i <= 40; i++) { const p = L.P(i / 40), d = (p[0] / px - V.hw - x) ** 2 + (p[1] / px - V.hh - y) ** 2; if (d < b) { b = d; u = i / 40; } } const p = L.P(Math.max(0, u - 0.04)), q = L.P(Math.min(1, u + 0.04)); a = Math.atan2(q[1] - p[1], q[0] - p[0]); } return face < 0 ? -a : a; }
  // the figure's own shape, dragged both ways along the stroke and hardly at all across it, then let through hair by hair
  dryness(bmp, F, q, m, seed, dir = -0.2) { const w = Math.ceil(F[2] * q) + m * 2, H = Math.ceil(F[3] * q) + m * 2, h = makeCanvas(w, H), z = h.getContext('2d'), sm = makeCanvas(Math.ceil(w / 5), Math.ceil(H / 5)), y = sm.getContext('2d'), cs = Math.cos(dir), sn = Math.sin(dir);
    z.drawImage(bmp, F[0], F[1], F[2], F[3], m, m, F[2] * q, F[3] * q); y.imageSmoothingQuality = 'high'; y.drawImage(h, 0, 0, sm.width, sm.height); z.clearRect(0, 0, w, H); z.imageSmoothingQuality = 'high'; for (const [d, a] of [[0, 0.9], [5, 0.34], [-5, 0.34], [11, 0.24], [-11, 0.24], [18, 0.17], [-18, 0.17], [26, 0.12], [-26, 0.12], [35, 0.08], [-35, 0.08]]) { z.globalAlpha = a; z.drawImage(sm, d * cs, d * sn, sm.width * 5, sm.height * 5); } sm.width = sm.height = 0; z.globalAlpha = 1;
    const I = z.getImageData && z.getImageData(0, 0, w, H); if (!I || !I.data || !I.data.length) return h; dry(I.data, w, H, cs, sn, seed); z.putImageData(I, 0, 0); return h; }
  dur(who, n) { const c = this.cast.get('x_' + who, n) || this.cast.get(who, n); return c ? c.dur : 1; }
  hit(name) { if (this.beat) this.beat(name); }
  at(t0, name) { const o = this.on; if (o.t >= t0 && o.pt < t0) this.hit(name); }
  // one painted sheet per scene, kept; a scene zooms about its middle, so the sheet has a little to spare
  sky(g, V, c, dark) { const key = c.join() + V.hw + V.hh; if (!this.sheet || this.sheet.key !== key) { const u = Math.min(1, 900 / V.hh), k = makeCanvas((V.hw * 2 + 18) * u, (V.hh * 2 + 18) * u), q = k.getContext('2d'); q.setTransform(u, 0, 0, u, k.width / 2, k.height / 2); this.paintSky(q, V, c, dark); this.sheet = { key, k }; } g.globalAlpha = 1; g.drawImage(this.sheet.k, -V.hw - 9, -V.hh - 9, V.hw * 2 + 18, V.hh * 2 + 18); }
  flat(g, V, c) { const key = c + V.hw + V.hh, F = this.flats || (this.flats = {}); if (!F[key]) { const k = makeCanvas(V.hw + 9, V.hh + 9), q = k.getContext('2d'); q.setTransform(0.5, 0, 0, 0.5, k.width / 2, k.height / 2); q.fillStyle = c; q.fillRect(-V.hw - 9, -V.hh - 9, V.hw * 2 + 18, V.hh * 2 + 18); this.tooth(q, V); F[key] = k; } g.drawImage(F[key], -V.hw - 9, -V.hh - 9, V.hw * 2 + 18, V.hh * 2 + 18); }
  paintSky(g, V, c, dark) { const s = g.createLinearGradient(0, -V.hh, 0, V.hh); s.addColorStop(0, c[1]); s.addColorStop(0.62, c[0]); s.addColorStop(1, dark ? '#0f131c' : PAPER); g.globalAlpha = 1; g.fillStyle = s; g.fillRect(-V.hw - 9, -V.hh - 9, V.hw * 2 + 18, V.hh * 2 + 18);
    // broad wet washes, dragged once across, and the tooth of the paper
    for (let i = 0; i < 5; i++) { g.globalAlpha = 0.3 - i * 0.03; lay(g, brushTex(i % 2 ? (dark ? '#6b7894' : '#fffaf0') : c[1], 21 + i, 0.55), (w) => [(i % 2 ? -1 : 1) * (V.hw * 1.25 - V.hw * 2.5 * w), -V.hh * 0.86 + i * V.hh * 0.27 + Math.sin(w * 4 + i) * 26], 250 - i * 14, 0, 1, 70, 0.12); } g.globalAlpha = 1; this.tooth(g, V); }
  tooth(g, V, a = 0.75) { if (!this.grain) { const c = makeCanvas(256, 256), q = c.getContext('2d'), D = q.createImageData(256, 256), R = rng(5); for (let i = 0; i < D.data.length; i += 4) { const v = 206 + R() * 49; D.data[i] = v; D.data[i + 1] = v - 3; D.data[i + 2] = v - 9; D.data[i + 3] = 255; } q.putImageData(D, 0, 0); q.globalAlpha = 0.5; q.strokeStyle = '#b9ad98'; for (let i = 0; i < 46; i++) { const x = R() * 256, y = R() * 256; q.lineWidth = 0.5; q.beginPath(); q.moveTo(x, y); q.quadraticCurveTo(x + R() * 20, y + R() * 14 - 7, x + 14 + R() * 26, y + R() * 18 - 9); q.stroke(); } this.grain = c; } g.globalCompositeOperation = 'multiply'; g.globalAlpha = a; g.fillStyle = g.createPattern(this.grain, 'repeat'); g.fillRect(-V.hw - 9, -V.hh - 9, V.hw * 2 + 18, V.hh * 2 + 18); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; }
  kanji(g, V, ch, x, y, s, u, col) { // written with a loaded brush: the ink arrives top to bottom
    g.save(); g.beginPath(); g.rect(x - s, y - s * 0.6, s * 2, s * 1.25 * ch.length * clamp(u, 0, 1)); g.clip(); g.fillStyle = col; g.font = `900 ${s}px ${JP}`; g.textAlign = 'center'; g.textBaseline = 'middle'; for (let i = 0; i < ch.length; i++) g.fillText(ch[i], x, y + i * s * 1.04); g.restore();
  }
  set(o, view) { this.duel.prep(o.boss, this.view(view.W, view.H)); this.duel.work(24); return !this.duel.wet && this.duel.ask(this.world, o.boss); }
  mixed(o, view) { this.inks.prep(o.pic, this.view(view.W, view.H), o.seed, o.key); this.inks.work(24); return !!this.inks.m.sheet; }
  // returns true while the scene owns the screen
  draw(g, dt, view) {
    const o = this.on; if (!o) return false; if (o.t === 0 && (o.wait || 0) < (o.kind === 'kill' ? 0.12 : this.inks.away ? 3 : 1) && !(this.dry(o) && (o.kind === 'gift' || (o.blow ? this.mixed(o, view) : this.set(o, view))))) { o.wait = (o.wait || 0) + dt; return true; } o.pt = o.t; o.t += dt; if (o.kind === 'open' && o.t > 1.8 && o.pt <= 1.8 && (o.held = (o.held || 0) + dt) < 4 && !this.here(OPENING[o.chapter.i % OPENING.length][0])) o.t = 1.8; /* the name stands on the black until the man is dry */ if (o.t >= o.T) { this.on = null; if (o.kind === 'shift') { this.moved = o.boss; this.duel.drop(); } return false; }
    const { W, H } = view, port = W / H < 1.1, u = port ? W / 620 : H / 900, V = { hw: W / 2 / u, hh: H / 2 / u, u, port, labels: view.labels || {} };
    g.setTransform(u, 0, 0, u, W / 2, H / 2); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.lineCap = 'round';
    this.V = V; if (o.blow) { V.small = this.view(W, H).small; (o.kind === 'open' ? drawOpen : o.kind === 'kill' ? drawRoad : o.kind === 'ran' ? drawRan : drawEnd)(this, g, o, V, view.reduced); } else (o.kind === 'gift' ? this.gift : this.shift).call(this, g, o, V, view.reduced);
    { const cuts = o.kind === 'shift' ? [1.95, 3.7] : o.kind === 'open' ? [1.9] : o.kind === 'fall' ? [4.0] : o.kind === 'ran' ? [4.1] : []; if (!view.reduced) for (let i = 0; i < cuts.length; i++) { if (!(o.T < cuts[i])) wipe.over(g, W, H, o.t - cuts[i], (i & 1) !== (o.dir < 0 ? 1 : 0)); if (o.kind !== 'open' && o.t >= cuts[i] - 0.3 && o.pt < cuts[i] - 0.3) this.hit('wipe'); } }
    // the bars of a film, and the ink that closes the scene
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.fillStyle = '#0d0b09'; const b = H * (port ? 0.13 : 0.085) * out(o.t * 4); if (!o.blow) { g.fillRect(0, 0, W, b); g.fillRect(0, H - b, W, b); }
    if (o.note != null && o.t - o.note < 2 && view.skip) { g.globalAlpha = 0.75 * clamp((2 - (o.t - o.note)) * 2, 0, 1); g.fillStyle = o.blow ? INK : PAPER; g.font = `italic ${Math.round(Math.max(13, 17 * u))}px Georgia,serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(view.skip, W / 2, H - b / 2); g.globalAlpha = 1; }
    const f = o.blow ? 0 : E(o.T - 0.42, o.T, o.t); if (f > 0) { g.globalAlpha = f; g.fillStyle = PAPER; g.fillRect(0, 0, W, H); g.globalAlpha = 1; } return true;
  }
  // ---------- what he hands over ----------
  gift(g, o, V) {
    const t = o.t, A = ARMS[o.arm], I = IMG[o.boss]; this.at(0.001, 'stroke'); this.at(0.9, 'sheathe'); this.sky(g, V, I.dark ? ['#e9dcc6', '#d9a566'] : [PAPER, I.sky[1]]); const px = V.port ? 0 : -V.hw * 0.42, fy = V.port ? 170 : 400, sc = V.port ? 3.7 : 5;
    lay(g, brushTex(I.tint, 7, 0.8), (v) => { const a = lerp(2.3, 7.6, v), r = V.port ? 235 : 330; return [px + Math.cos(a) * r, fy - 320 * (sc / 5) + Math.sin(a) * r * 0.92]; }, 120, 0, out(t / 0.8), 60, 0.4);
    lay(g, brushTex(INK, 1, 0.6), (w) => [px - 420 + 840 * w, fy + 10], 60, 0, out((t - 0.2) / 0.6), 24, 0.3); this.fig(g, A.fig, 'guardidle', t * 0.8, px, fy, sc, 1);
    const tx = V.port ? 0 : V.hw * 0.4, ty = V.port ? 300 : -130; if (!V.port) this.kanji(g, V, A.jp, V.hw - 130, -V.hh * 0.45, 130, (t - 0.4) / 0.8, INK);
    g.textAlign = 'center'; g.fillStyle = INK; g.globalAlpha = E(0.6, 1.1, t); g.font = `italic ${V.port ? 44 : 58}px Georgia,serif`; g.fillText(A.name, tx, ty); g.globalAlpha = E(1.1, 1.6, t); g.font = `italic ${V.port ? 25 : 27}px Georgia,serif`; const words = A.note.split('. ').map((x) => x.replace(/\.$/, '') + '.'); words.forEach((x, i) => { let y = ty + 58 + i * 40, line = ''; void y; line = x; g.fillText(line, tx, ty + 58 + i * 40, V.hw * (V.port ? 1.8 : 0.95)); });
    g.globalAlpha = E(1.5, 2, t); g.fillStyle = RED; g.fillText(V.labels.swap === 'Change' ? 'Tap Change to swap weapons' : `${V.labels.swap || 'C'}: change what you carry`, tx, ty + 58 + words.length * 40 + 34); g.globalAlpha = 1;
  }
  // ---------- one: the master changes stance ----------
  shift(g, o, V, calm) {
    const t = o.t, I = IMG[o.boss], B = o.boss, K = B === 'hyoe' ? 0.92 : 1; this.at(0.001, 'slam'); { const M = this.duel.prep(B, this.view(V.hw * 2 * V.u, V.hh * 2 * V.u)); if (this.duel.wet) this.duel.work(t < 1.6 ? 8 : 400); if (!M.land && this.duel.ask(this.world, B)) this.duel.land(this.world, V, (q) => this.tooth(q, V, 0.3)); }
    if (t < 1.95 || calm && t < 3.7) { // he rises, larger than the screen
      const u = t / 1.95, z = calm ? 1 : 1 + 0.09 * u; this.sky(g, V, I.sky, I.dark); g.save(); g.scale(z, z); this.at(0.16, 'stroke');
      const bw = V.port ? 300 : 380; lay(g, brushTex(I.dark ? '#e07a1c' : I.tint, 7, 0.8), (v) => { const a = lerp(2.5, 7.9, v); return [Math.cos(a) * bw * 1.05 + 20, Math.sin(a) * bw * 0.92 - 10]; }, 150, 0, out((t - 0.12) / 0.7), 60, 0.35);
      const two = I.kan.length > 1, ks = V.port ? (two ? 84 : 120) : two ? 200 : 280, edge = V.hw * 0.95 / 1.09, kx = V.port ? -V.hw + 104 : Math.min(V.hw - 200, edge - ks * 0.56); this.kanji(g, V, I.kan, kx, V.port ? -V.hh + (two ? 278 : 300) : -170, ks, (t - 0.45) / 0.6, I.dark ? '#ffe0a8' : INK);
      this.fig(g, B, 'shift', 0.1 + eighth(t) * 0.62, V.port ? 20 : -60, (V.port ? 560 : 610) + 20 * u, (V.port ? 6.6 : 8.4) * K, -1, 1); g.restore();
      const nm = BOSSES[B] && BOSSES[B].name; if (nm && t > 0.8) { g.globalAlpha = E(0.8, 1.2, t); g.fillStyle = I.dark ? PAPER : INK; g.font = 'italic 34px Georgia,serif'; g.textAlign = 'right'; g.fillText(nm, V.port ? V.hw - 26 : edge * 1.04, V.port ? -V.hh * 0.68 : 262); g.globalAlpha = 1; }
      if (t < 0.16 && !calm) { g.globalAlpha = 1 - t / 0.16; g.fillStyle = INK; g.fillRect(-V.hw, -V.hh, V.hw * 2, V.hh * 2); g.globalAlpha = 1; } return;
    }
    if (t < 3.7 && !EDIT[B].length) { // he does not fight at all: two people on bare paper, no sound, one petal going by
      const q = (t - 1.95) / 1.75, sc = V.port ? 2.1 : 3, gy = 250, x0 = V.port ? 170 : 420; this.flat(g, V, PAPER); lay(g, brushTex(INK, 1, 0.55), (w) => [-V.hw * 1.1 + V.hw * 2.2 * w, gy + 8 + Math.sin(w * 5) * 4], 34, 0, 1, 24, 0.2);
      this.fig(g, B, 'guard', 9, x0, gy, sc, -1); this.fig(g, 'ren', 'guardidle', t, -x0, gy, sc, 1);
      g.save(); g.translate(lerp(V.hw * 0.7, -V.hw * 0.6, q), -120 + 170 * q + 26 * Math.sin(q * 9)); g.rotate(q * 7); g.fillStyle = '#d98a9c'; g.beginPath(); g.ellipse(0, 0, 11, 5 + 4 * Math.abs(Math.cos(q * 12)), 0, 0, TAU); g.fill(); g.restore(); return;
    }
    if (t < 3.7) { // the exchange: each cut a single held drawing in motion, one stroke with it, and each master cut to his own time
      const L = EDIT[B]; let n = 0, s0 = 1.95; while (n < L.length - 1 && t >= s0 + L[n][0]) s0 += L[n++][0]; const [len, dark] = L[n], i = L.length === 1 ? 0 : n % 3, v = clamp((t - s0) / len, 0, 1), e = out(v * 1.15), dir = i % 2 ? -1 : 1; this.at(s0 + 0.01, 'clash');
      if (dark) this.flat(g, V, INK); else this.sheetOf(g, V); g.save(); g.rotate([-0.05, 0.04, -0.03][i]); const z = 1.08 + 0.05 * e; g.scale(z, z);
      // by day the stroke goes down behind them; by night it is the paper that is brushed in, and they stand on it
      g.save(); g.scale(dir, 1); this.duel.show(g, V, dark ? 'band' : 'cut', calm ? 1 : dark ? 0.7 + 0.3 * laid(t, s0 - 0.09, 0.09) : laid(t, s0 + 0.02, 0.085)); g.restore();
      const vh = Math.floor(v * len * 12) / 12 / len, gap = (V.port ? 165 : 270) * (B === 'hyoe' ? (V.port ? 1.05 : 1.3) : 1), sc = V.port ? (B === 'hyoe' ? 2.8 : 3.3) : 5.5, rn = ['heavy', 'dash', 'counter'][i], bn = [ATTACK[B][0], ATTACK[B][1], ATTACK[B][0]][i], gy = V.port ? 330 : 400;
      this.put(g, B, bn, this.dur(B, bn) * (0.3 + 0.34 * vh), dir * (gap + 30 * (1 - e)), gy, sc, -dir, 1, !dark); this.put(g, 'ren', rn, this.dur('ren', rn) * (0.3 + 0.36 * vh), -dir * (gap + 60 * (1 - e)), gy, sc, dir, 1, !dark); g.restore(); return;
    }
    // his own land behind him, washed back into the paper; two men, and one stroke
    const v = (t - 3.7) / 2.7, S = STAND(V), cut = 4.75, k = calm ? 0 : clamp((t - cut) / 1.2, 0, 1); this.at(3.71, 'grand'); this.at(cut, 'gale'); g.save(); const z = calm ? 1.02 : 1.06 - 0.05 * out(v * 1.4); g.scale(z, z); g.globalAlpha = 1; g.drawImage(this.duel.land(this.world, V, (q) => this.tooth(q, V, 0.3)), -V.hw - 9, -V.hh - 9, V.hw * 2 + 18, V.hh * 2 + 18);
    lay(g, brushTex(INK, 1, 0.6), (w) => [-V.hw * 1.2 + V.hw * 2.4 * w, S.y + 9 + Math.sin(w * 5) * 5], 40, 0, 1, 24, 0.2);
    over(g, this.world, B, V, calm ? 4 : t, k); this.duel.show(g, V, 'grand', calm ? 1 : laid(t, cut, 0.09));
    this.fig(g, B, 'shift', 0.95 + v * 0.3, S.x, S.y, S.s, -1); this.fig(g, 'ren', t < cut ? 'guardin' : 'heavy', t < cut ? t - 3.7 : (t - cut) * 0.8 + 0.1, -S.x, S.y, S.s, 1);
    g.restore();
  }
}
