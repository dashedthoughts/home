// KAZE actors: plays the painted figures. Every drawing was made offline (src/tools/kaze-anim) and packed per character as
// media/kaze/fig/<who>.<d|m>.bin: a length, a JSON index, then one WebP sheet per clip. This module fetches the packs,
// decodes clips as they are needed, chooses the drawing for each moment from the sim's own clock, and paints the sword's
// ink. It never writes to the sim.
import { INK, clamp, lerp, ribbon } from './brush.js';
import { P as PT, standoffPose } from './sim.js';
import { SIZE, ATK, ARMS } from './data.js';

export const SC = 1.15; // world units per drawing unit: hat top about 122
export const sizeOf = (who) => SIZE[who.startsWith('x_') ? who.slice(2) : who] || 1; // how tall he stands beside the ronin (data.js)
const BASE = 'media/kaze/fig/', PX = { d: 2.2, m: 1.25 };
const smooth = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };

// ---------- packs ----------
class Pack {
  constructor(who, tier, shelf) {
    this.who = who; this.tier = tier; this.px = who.startsWith('x_') ? (tier === 'd' ? 5 : 2.6) : PX[tier]; this.shelf = shelf; this.clips = null; this.err = 0; this.want = new Set(); this.stood = false; this.fetch();
  }
  fetch() {
    if (typeof fetch !== 'function' || this.gone || this.clips || this.busy) return; this.busy = 1; clearTimeout(this.again);
    fetch(BASE + this.who + '.' + this.tier + '.bin').then((r) => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); }).then((buf) => {
      if (this.gone) return;
      const n = new DataView(buf).getUint32(0, true), J = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n)));
      for (const k in J) { const c = J[k]; c.name = k; c.pack = this; c.T = [0]; for (const d of c.dt) c.T.push(c.T[c.T.length - 1] + d); c.dur = c.T[c.T.length - 1]; c.n = c.dt.length; c.st = 0; c.seen = 0; c.bytes = c.size[0] * c.size[1] * 4; c.buf = new Uint8Array(buf, 4 + n + c.o[0], c.o[1]); }
      this.clips = J; for (const k of this.want) this.warm(k);
    }).catch(() => { this.err++; if (!this.gone) this.again = setTimeout(() => this.fetch(), Math.min(8000, 600 * 2 ** Math.min(this.err, 5))); }).then(() => { this.busy = 0; }); // it never gives up: a tunnel ends
  }
  warm(k) { if (!this.clips) { this.want.add(k); return; } const c = this.clips[k]; if (c) this.shelf.decode(c); }
}
export class Cast {
  constructor() { this.tier = 'd'; this.p = new Map(); this.live = []; this.bytes = 0; this.tick = 0; this.q = []; this.busy = 0; this.back = () => { for (const p of this.p.values()) p.fetch(); }; if (typeof addEventListener === 'function') addEventListener('online', this.back); }
  dispose() { this.chapter([]); this.q.length = 0; if (typeof removeEventListener === 'function') removeEventListener('online', this.back); }
  pick(k, dpr) { // the small set for phones and slow machines
    const mem = typeof navigator !== 'undefined' && navigator.deviceMemory, save = typeof navigator !== 'undefined' && navigator.connection && navigator.connection.saveData;
    const phone = typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches && typeof screen !== 'undefined' && Math.min(screen.width, screen.height) < 600; // (k is in device pixels: a phone's fine screen is not a big one)
    this.tier = save || (mem && mem <= 4) || phone || k < 1.35 ? 'm' : 'd'; this.cap = this.tier === 'd' ? 380e6 : 150e6; void dpr;
  }
  pack(who) { let p = this.p.get(who); if (!p) { p = new Pack(who, this.tier, this); this.p.set(who, p); } return p; }
  // fetch what the chapter needs, drop what it does not
  chapter(list) { for (const w of list) this.pack(w); for (const [k, p] of this.p) if (!list.includes(k)) { p.gone = true; clearTimeout(p.again); if (p.clips) for (const n in p.clips) this.free(p.clips[n]); this.p.delete(k); } }
  free(c) { if (c.st === 3) { c.bmp.close && c.bmp.close(); this.bytes -= c.bytes; } c.bmp = null; c.st = 0; const i = this.live.indexOf(c); if (i >= 0) this.live.splice(i, 1); }
  decode(c) { if (c.st || this.tick < (c.later || 0)) return; c.st = 1; this.q.push(c); this.pump(); }
  pump() {
    while (this.busy < 3 && this.q.length) {
      const c = this.q.shift(); if (c.st !== 1) continue; c.st = 2; this.busy++;
      createImageBitmap(new Blob([c.buf], { type: 'image/webp' })).then((b) => { this.busy--; if (c.st !== 2) { b.close && b.close(); } else { c.bmp = b; c.st = 3; c.seen = this.tick; this.bytes += c.bytes; this.live.push(c); this.trim(); } this.pump(); }).catch(() => { this.busy--; c.st = 0; c.bad = (c.bad || 0) + 1; c.later = this.tick + 30 * c.bad; this.pump(); });
    }
  }
  trim() { if (this.bytes < this.cap) return; const L = this.live.slice().sort((a, b) => a.seen - b.seen); for (const c of L) { if (this.bytes < this.cap * 0.85 || this.tick - c.seen < 240) break; this.free(c); } }
  get(who, name) { const p = this.pack(who); if (!p.clips) { p.want.add(name); return null; } const c = p.clips[name]; if (!c) return null; if (c.st !== 3) { if (c.st === 1) { const i = this.q.indexOf(c); if (i > 0) { this.q.splice(i, 1); this.q.unshift(c); } } this.decode(c); } c.seen = this.tick; return c; }
  has(who, name) { const p = this.p.get(who); return !p || !p.clips || !!p.clips[name]; }
  // can he be drawn standing? asked once at his entrance: after that he always has a drawing to hold
  stands(who) { const p = this.pack(who); if (p.stood) return true; if (!p.clips) { p.want.add('idle'); return false; } const c = p.clips.idle; if (!c || c.st === 3 || c.bad > 3) return (p.stood = true); this.decode(c); return false; }
  ready(who) { const p = this.p.get(who); return !!(p && p.clips); }
}

export const frameAt = (c, t) => {
  if (c.loop) t = ((t % c.dur) + c.dur) % c.dur; if (t <= 0) return 0; if (t >= c.dur) return c.n - 1;
  let a = 0, b = c.n - 1; while (a < b) { const m = (a + b + 1) >> 1; if (c.T[m] <= t) a = m; else b = m - 1; } return a;
};
export const newFig = () => ({ t: 0, cn: '', ct: 0, gp: Math.random(), steel: null, tr: null, last: null, ghosts: [], kick: 0 });

// draw one frame; returns the points effects hang from: blade tip, guard, head
export function drawFrame(g, c, i, x, y, face, alpha = 1, scale = SC) {
  const F = c.f[i], k = scale / c.pack.px; g.globalAlpha = alpha;
  if (face < 0) { g.save(); g.translate(x, y); g.scale(-1, 1); g.drawImage(c.bmp, F[0], F[1], F[2], F[3], F[4] * k, F[5] * k, F[2] * k, F[3] * k); g.restore(); }
  else g.drawImage(c.bmp, F[0], F[1], F[2], F[3], x + F[4] * k, y + F[5] * k, F[2] * k, F[3] * k);
  g.globalAlpha = 1;
}
export const point = (q, x, y, face, scale = SC) => [x + q[0] * face * scale, y - q[1] * scale];

// the figure `fig` of character `who` shows sel = {n: clip, t: seconds} or {n, u: 0..1 round the cycle} or {n, i: frame}
export function show(cast, g, fig, who, sel, x, y, face, alpha = 1) {
  let c = sel && cast.get(who, sel.n), i = 0;
  if (c && c.st === 3) { i = sel.i != null ? clamp(sel.i | 0, 0, c.n - 1) : sel.u != null ? Math.floor((((sel.u % 1) + 1) % 1) * c.n) % c.n : frameAt(c, sel.t || 0); fig.last = { c, i }; }
  else if (fig.last && fig.last.c.st === 3) { c = fig.last.c; i = fig.last.i; } // the next clip is still wet: hold the last drawing
  else return fig.geo || null;
  const S = SC * sizeOf(who); drawFrame(g, c, i, x, y, face, alpha, S); fig.shown = [c, i, x, y, face, S];
  const tip = point(c.tip[i], x, y, face, S), G = point(c.base[i], x, y, face, S), Hd = point(c.head[i], x, y, face, S);
  return (fig.geo = { tip, G, Hd, N: [Hd[0], Hd[1] + 14], c, i, x, y, face });
}

// ---------- which drawing: the ronin ----------
const STRIKE = { slash: ['slash1', 'slash2', 'slash3'] };
// no two cuts drawn the same way twice running: each move has other versions, with the same timing to the hundredth
const OTHER = { slash1: ['slash1', 'slash1b'], slash2: ['slash2', 'slash2b'], slash3: ['slash3', 'slash3b'], heavy: ['heavy', 'heavy2'], counter: ['counter', 'counter2'], block: ['block', 'block2', 'block3'], parry: ['parry', 'parry2', 'parry3'] };
const ACTS = ['look', 'hat', 'sky', 'scarf'];
const owns = (cast, who, n) => { const p = cast.p.get(who); return !!(p && p.clips && p.clips[n]); };
const lasts = (cast, who, n, d) => { const p = cast.p.get(who), c = p && p.clips && p.clips[n]; return c ? c.dur : d; };
function other(cast, fig, n, key) { // choose once per move, never the one he used last
  const V = OTHER[n]; if (!V) return n; const m = fig.vm || (fig.vm = {}); if (fig.vk === key && fig.vn) return fig.vn;
  const all = V.filter((q) => owns(cast, 'ren', q)), C = all.length && cast.p.get('ren').clips; for (const q of all) if (C[q].st !== 3) cast.get('ren', q); // a drawing still wet is put to dry for the next time
  const L = all.filter((q) => q !== m[n] && C[q].st === 3), v = L.length ? L[(Math.random() * L.length) | 0] : n; fig.vk = key; fig.vn = m[n] = v; return v;
}
export function chooseRonin(r, s, p, fig, dt, mode) {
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
  if (!still[st]) { if (st !== 'dodge' && st !== 'air' && st !== 'hit' && st !== 'heal' && st !== 'bow' && st !== 'take' && st !== 'sit' && st !== 'dead' && st !== 'focus' && st !== 'iai') fig.steel = true; }
  // the things he was given have no scabbard: he carries them in his hands, on the road too
  const arm = p.arm && p.arm !== 'sword' && s.phase === 'play'; if (arm) { fig.steel = true; fig.calm = 0; if (fig.tr && fig.tr.n !== 'land' && fig.tr.n !== 'gale' && fig.tr.n !== 'zan1') fig.tr = null; }
  if (p.drawn && !fig.steel && !fig.home && s.phase !== 'standoff' && still[st]) { fig.steel = true; if (sp < 60) fig.tr = { n: 'draw', t: 0 }; }
  if (!arm && !p.drawn && fig.steel && still[st]) { fig.calm = (fig.calm || 0) + dt; if (sp < 12 && fig.calm > 0.35 && !fig.tr) { fig.steel = false; fig.tr = { n: 'sheathe', t: 0 }; } else if (sp > 60 && fig.calm > 1.1) fig.steel = false; } else fig.calm = 0;
  const steel = fig.steel;
  if (st === 'move' || st === 'idle') {
    const D = 1 / SC, set = arm && ARMS[p.arm].fig ? ARMS[p.arm].fig : 'ren';
    // the wind he calls; the moment after the last blow; the flick that cleans the blade
    if (fig.call) { const n = steel ? 'gale' : 'gale0'; if (sp < 70 && owns(cast, set, n)) fig.tr = { n, t: 0 }; fig.call = 0; }
    if (fig.after && !still[was]) { const n = arm ? 'zan1' : fig.after; if (sp < 60 && owns(cast, set, n)) { fig.tr = { n, t: 0 }; fig.next = arm ? '' : 'chiburi'; } fig.after = ''; }
    fig.v0 = st === 'move' ? sp : 0;
    if (fig.tr) { fig.tr.t += dt; const L = { draw: 0.53, sheathe: 1.38, land: 0.32, stop: 0.5, look: 2.94, start: 0.27 }[fig.tr.n] || lasts(cast, set, fig.tr.n, 0.4); const quiet = fig.tr.n === 'start' ? sp > 8 : fig.tr.n === 'stop' ? st === 'idle' || sp < 90 : sp < 40; if (fig.tr.t >= L || !quiet) { const nx = quiet && fig.next; fig.next = ''; fig.tr = nx && owns(cast, 'ren', nx) ? { n: nx, t: 0 } : null; } }
    if (was === 'air' && !fig.tr && sp < 60) fig.tr = { n: 'land', t: 0 };
    if (st === 'idle' && fig.fast > 190 && !steel && !fig.tr) fig.tr = { n: 'stop', t: 0 };
    if (st === 'move' && was === 'idle' && !steel && (fig.fast || 0) < 30 && !fig.tr) { fig.tr = { n: 'start', t: 0 }; fig.gp = 0; }
    fig.fast = st === 'move' ? Math.max(sp, (fig.fast || 0) - dt * 900) : 0;
    if (fig.tr) { fig.cn = ''; return { n: fig.tr.n, t: fig.tr.t }; }
    if (sp > 10) {
      const run = sp > 195, n = run ? (steel ? 'runsword' : 'run') : steel ? 'stalk' : 'walk', stride = { run: 169, runsword: 166, walk: 85, stalk: 91 }[n];
      fig.gp = (fig.gp + sp * dt * D / stride) % 1; fig.cn = n; fig.idleT = 0; return { n, u: fig.gp };
    }
    fig.idleT = (fig.idleT || 0) + dt; if (!steel && s.phase === 'play' && fig.idleT > 5.5) { fig.idleT = 0; const L = ACTS.filter((n) => n !== fig.act && owns(cast, 'ren', n)); fig.act = L[(Math.random() * L.length) | 0] || 'look'; fig.tr = { n: fig.act, t: 0 }; }
    if (!steel && s.phase === 'play' && s.wind.gust > 0.55 && owns(cast, 'ren', 'gust')) { fig.idleT = 0; return play('gust'); }
    return play(steel ? 'guardidle' : 'idle');
  }
  fig.tr = null; fig.next = ''; fig.call = 0; fig.fast = 0; fig.idleT = 0; const V = (n, key) => (arm ? n : other(cast, fig, n, key));
  switch (st) {
    case 'air': return { n: 'jump', t: clamp((PT.jumpV - p.vy) / (2 * PT.jumpV), 0, 0.99) * 0.58 };
    case 'guard': {
      const X = fig.pfx; if (X) { X.t += r.hitstop > 0 ? 0 : dt; if (X.t < (X.big ? 0.35 : 0.31)) return { n: V(X.big ? 'parry' : 'block', X), t: X.t }; fig.pfx = null; }
      return p.stt < 0.08 ? { n: 'guardin', t: p.stt } : play('guard');
    }
    case 'dodge': fig.face = p.dodgeDir || p.face; if (p.vault || fig.cn === 'dash') { fig.cn = 'dash'; return { n: 'dash', t: p.stt }; } fig.cn = 'dodge'; if (!arm && p.dodgeDir === -p.face && owns(cast, 'ren', 'back')) { fig.face = p.face; return { n: 'back', t: p.stt }; } return { n: 'dodge', t: p.stt };
    case 'slash': { fig.cn = 'slash'; const n = STRIKE.slash[p.combo || 0], key = 's' + p.cid; if (fig.sk !== key) { fig.sk = key; fig.lunge = !p.combo && was === 'move' && fig.v0 > 200; } return { n: p.y > 10 ? 'airslash' : fig.lunge && !arm && owns(cast, 'ren', 'slashrun') ? 'slashrun' : V(n, key), t: p.stt }; }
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
export function roninSet(cast, s, p, sel) { const w = ARMS[p.arm] && ARMS[p.arm].fig; return w && s.phase !== 'standoff' && s.phase !== 'ending' && sel && cast.ready(w) && cast.p.get(w).clips[sel.n] ? w : 'ren'; }

// ---------- which drawing: everyone else ----------
const ALIAS = { combo: ['cut'], dthrust: ['thrust', 'rthrust', 'cut'], thrust: ['thrust', 'rthrust'], rthrust: ['rthrust', 'thrust'], cut2: ['cut2', 'cut'], bash: ['bash', 'overhead'], sweep: ['sweep', 'cut2', 'cut'], lunge: ['lunge', 'rthrust', 'thrust'], overhead: ['overhead', 'cut'] };
const pickClip = (cast, who, names) => { for (const n of names) if (cast.has(who, n)) return n; return 'idle'; };
export const atkClip = (cast, who, atk) => pickClip(cast, who, ALIAS[atk] || [atk, 'cut', 'thrust', 'overhead']);
// second versions of a foe's main attack, and the masters' second-phase forms: same answer, same length, another drawing
const MAIN = { bandit: 'cut', duelist: 'cut', archer: 'shoot', spear: 'thrust', brute: 'overhead' };
const FORM2 = { gonroku: { lunge: 'atk_b', flurry: 'atk_c' }, ono: { thrust: 'atk_b', sweep: 'atk_c' }, shizu: { flurry: 'atk_b', rthrust: 'atk_c' }, hyoe: { overhead: 'atk_b', sweep: 'atk_c' }, sotetsu: { flurry: 'atk_b', lunge: 'atk_c' } };
export function chooseFoe(cast, f, who, fig, dt, rec) {
  const play = (n) => { if (fig.cn !== n) { fig.cn = n; fig.ct = Math.random() * 0.5; } else fig.ct += dt; return { n, t: fig.ct }; }, sp = Math.abs(f.vx), t = f.stt;
  const seg = (n, a, k) => { const c = cast.get(who, n); fig.cn = n; if (!c) return { n, i: 0 }; const S = c.seg3 || [c.n, 0, 0], o = a === 0 ? 0 : a === 1 ? S[0] : S[0] + S[1]; return { n, i: o + Math.min(S[a] - 1, Math.floor(clamp(k, 0, 0.9999) * S[a])) }; };
  const p2 = f.boss && f.phase === 2, was = fig.st; fig.st = f.st;
  if (f.st === 'wind' && (was !== 'wind' || fig.atkFor !== f.atk || t < (fig.wt || 0))) { fig.atkFor = f.atk; const b = f.boss ? p2 && (FORM2[who] || {})[f.atk] : MAIN[who] === f.atk && fig.alt !== 1 ? 'atk_b' : ''; fig.alt = b && b === 'atk_b' && !f.boss ? 1 : 0; fig.atkN = b && owns(cast, who, b) ? b : atkClip(cast, who, f.atk); }
  fig.wt = t; const atkN = fig.atkFor === f.atk && fig.atkN ? fig.atkN : atkClip(cast, who, f.atk);
  if (f.st !== 'ready' && f.st !== 'enter' && f.st !== 'approach') fig.act = null;
  switch (f.st) {
    case 'lesson': return t < 0.7 && owns(cast, who, 'shift') ? { n: 'shift', t: t * 0.6 } : play('guard'); // the blade level, waiting
    case 'wind': return seg(atkN, 0, t / (f.windT || 0.5));
    case 'act': return seg(atkN, 1, t / ((ATK[f.atk] || {}).act || 0.12));
    case 'rec': return seg(atkN, 2, t / (((ATK[f.atk] || {}).rec || 0.6) * (rec || 1)));
    case 'stun': { if (was !== 'stun' || t < (fig.wtS || 0)) { const L = [f.boss ? 'hurt' : 'stun2', 'stun'].filter((n) => owns(cast, who, n) && n !== fig.stunN); fig.stunN = L[0] || 'stun'; } fig.wtS = t; fig.cn = 'stun'; return { n: fig.stunN, t: t * lasts(cast, who, fig.stunN, 0.4) / Math.max(0.2, f.stunT || 0.32) }; }
    case 'stagger': case 'opened': fig.cn = 'open'; return t < 0.45 ? { n: 'openin', t } : { n: 'open', t };
    case 'block': fig.cn = 'block'; return { n: 'block', t };
    case 'shift': fig.cn = 'shift'; return { n: 'shift', t };
  }
  // a flourish: his arrival, a taunt, the flinch when the man beside him falls
  if (f.boss && !fig.hello && !f.engaged && sp < 30 && f.st !== 'enter') { fig.hello = 1; if (owns(cast, who, 'enter')) fig.act = { n: 'enter', t: 0 }; }
  if (fig.act) { fig.act.t += dt; if (fig.act.t < lasts(cast, who, fig.act.n, 0) && sp < 30) { fig.cn = fig.act.n; return fig.act; } fig.act = null; }
  if (sp > 6) { const wn = p2 && owns(cast, who, 'walk2') ? 'walk2' : sp > 150 && owns(cast, who, 'charge') ? 'charge' : 'walk', w = cast.get(who, wn), st = (w && w.stride) || 88, dir = Math.sign(f.vx) * f.face || 1; fig.gp = (((fig.gp + dir * sp * dt / (st * SC * sizeOf(who))) % 1) + 1) % 1; fig.cn = wn; fig.calm = 0; return { n: wn, u: fig.gp }; }
  if ((f.guard || 0) >= 0.6 && who !== 'archer') return play('guard').t < 0.18 ? { n: 'guard', t: fig.ct } : { n: 'guard', t: 9 };
  fig.calm = (fig.calm || Math.random()) + dt; if (fig.calm > 2.6) { fig.calm = 0; const n = f.boss ? 'taunt' : 'idle2'; if (owns(cast, who, n) && (!f.boss || Math.random() < 0.5)) { fig.act = { n, t: 0 }; return fig.act; } }
  return play(p2 && owns(cast, who, 'idle2') ? 'idle2' : 'idle');
}
export function chooseDuel(cast, so, who, fig, dt) { // the man across from him in a standoff
  const play = (n) => { if (fig.cn !== n) { fig.cn = n; fig.ct = 0; } else fig.ct += dt; return { n, t: fig.ct }; }, pose = standoffPose(so), has = cast.has(who, 'sowait');
  if (pose === 'walk' || pose === 'next') { fig.gp = (fig.gp + (pose === 'next' ? 220 : 150) * dt / (88 * SC * sizeOf(who))) % 1; if (so.t > 1.5) return play(has ? 'sowait' : 'idle'); return { n: 'walk', u: fig.gp }; }
  if (!has) { const n = atkClip(cast, who, 'thrust'), c = cast.get(who, n), S = (c && c.seg3) || [18, 7, 20]; if (pose === 'tell') return { n, i: Math.floor(S[0] * clamp((so.t - so.tellAt) / 0.42, 0, 0.95)) }; if (pose === 'feint') return { n, i: 3 }; if (pose === 'strike' || pose === 'fail') return { n, i: S[0] + Math.min(S[1] - 1, Math.floor((pose === 'strike' ? so.ts : so.t + 0.1) * 40)) }; return play('idle'); }
  if (pose === 'tell') return { n: 'sotell', t: so.t - so.tellAt }; if (pose === 'feint') return play('sofeint');
  if (pose === 'strike') return { n: 'sostrike', t: Math.min(0.1, so.ts * 0.25) }; if (pose === 'fail') return { n: 'sostrike', t: so.t + 0.06 };
  return play('sowait');
}

// ---------- the sword's ink ----------
// A cut is one loaded stroke: the brush lands, swells through the belly of the arc, splits into bristles and dries from the
// tail. The path is the blade's own path through the drawings, turned about the hands so a fast arc stays an arc.
function arcOf(c, i0, i1) {
  // the ink follows the path of the blade's point, smoothed (Catmull-Rom), each point carrying the way out from his body
  const T = [], B = []; for (let i = i0; i <= i1; i++) { T.push(c.tip[i]); B.push(c.base[i]); }
  // drop the overshoot: a stroke ends where the point turns back on itself
  let m = T.length; for (let i = 2; i < T.length; i++) { const ax = T[i - 1][0] - T[i - 2][0], ay = T[i - 1][1] - T[i - 2][1], bx = T[i][0] - T[i - 1][0], by = T[i][1] - T[i - 1][1]; if (ax * bx + ay * by < 0 && Math.hypot(ax, ay) > 6) { m = i; break; } } T.length = m; B.length = m;
  let cx = 0, cy = 0, L = 0, x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9, along = 0, len = 0;
  for (let i = 0; i < m; i++) { cx += B[i][0] / m; cy += B[i][1] / m; const l = Math.hypot(T[i][0] - B[i][0], T[i][1] - B[i][1]); L = Math.max(L, l); x0 = Math.min(x0, T[i][0]); x1 = Math.max(x1, T[i][0]); y0 = Math.min(y0, T[i][1]); y1 = Math.max(y1, T[i][1]);
    if (i) { const dx = T[i][0] - T[i - 1][0], dy = T[i][1] - T[i - 1][1]; len += Math.hypot(dx, dy); along += (dx * (T[i][0] - B[i][0]) + dy * (T[i][1] - B[i][1])) / (l || 1); } }
  L = clamp(L, 24, 50); const P = [], N = 72; P.thrust = len > 10 && along / len > 0.86 && x1 - x0 < 90;
  if (!P.thrust && x1 - x0 > 60 && y1 - y0 < (x1 - x0) * 0.24) {
    // a level cut turns round him: seen from the side it is a long flat crescent passing in front
    const right = T[m - 1][0] >= T[0][0], rx = Math.max(70, (x1 - x0) * 0.56), ry = rx * 0.34, ox = (x0 + x1) / 2 + 24, oy = (y0 + y1) / 2 + 10;
    for (let i = 0; i <= N; i++) { const u = i / N, a = (right ? 212 + 146 * u : 358 - 146 * u) * Math.PI / 180, nx = Math.cos(a) * ry, ny = Math.sin(a) * rx, nl = Math.hypot(nx, ny) || 1; P.push([ox + Math.cos(a) * rx, oy + Math.sin(a) * ry, nx / nl, ny / nl, 30, i0 + 1 + u * Math.max(1, m - 2)]); }
    return P;
  }
  const cr = (a, b, d, e, t) => 0.5 * (2 * b + (d - a) * t + (2 * a - 5 * b + 4 * d - e) * t * t + (3 * b - a - 3 * d + e) * t * t * t), seg = m - 1;
  for (let i = 0; i <= N; i++) { const s = (i / N) * seg, k = Math.min(seg - 1, s | 0), t = s - k, A = T[Math.max(0, k - 1)], Q = T[k], R = T[k + 1], E = T[Math.min(seg, k + 2)]; P.push([cr(A[0], Q[0], R[0], E[0], t), cr(A[1], Q[1], R[1], E[1], t), 0, 1, L, i0 + s]); }
  for (let r = 0; r < 3; r++) for (let i = 1; i < N; i++) { P[i][0] = (P[i - 1][0] + 2 * P[i][0] + P[i + 1][0]) / 4; P[i][1] = (P[i - 1][1] + 2 * P[i][1] + P[i + 1][1]) / 4; }
  // outward: across the path, away from his hands, turning smoothly
  const a = P[0], z = P[N], mid = P[N >> 1], side = Math.sign((z[1] - a[1]) * (mid[0] - cx) - (z[0] - a[0]) * (mid[1] - cy)) || 1;
  for (let i = 0; i <= N; i++) { const p = P[Math.max(0, i - 3)], q = P[Math.min(N, i + 3)], dx = q[0] - p[0], dy = q[1] - p[1], l = Math.hypot(dx, dy) || 1; P[i][2] = side * dy / l; P[i][3] = -side * dx / l; }
  return P;
}
export function newSlash(c, i0, i1, x, y, face, o = {}) { const P = arcOf(c, i0, i1); if (P.thrust) o = Object.assign({}, o, { w: (o.w || 1) * 0.42, len: 1.02 }); return { P, c, x, y, face, sc: SC * (o.size || 1), t: 0, i0, i1, live: 1, w: o.w || 1, len: o.len || 1.08, red: o.red || 0, foe: o.foe || 0, dry: o.dry || 0.24, seed: Math.random() * 99, head: 0 }; }
export function drawSlash(g, S, dt, headFrame) {
  const P = S.P, n = P.length; if (n < 3) return false;
  if (headFrame != null) { let h = 0; while (h < n - 1 && P[h + 1][5] <= headFrame + 1) h++; S.head = Math.max(S.head, h); } else { S.live = 0; S.head = Math.min(n - 1, S.head + Math.ceil(dt * 420)); S.t += dt; }
  const k = clamp(S.t / S.dry, 0, 1); if (k >= 1) return false; const head = S.head; if (head < 2) return true;
  const tail = head * smooth(k) * 0.8, f = S.face, x = S.x, y = S.y, at = (j, r) => { const q = P[clamp(j | 0, 0, n - 1)]; return [x + (q[0] + q[2] * q[4] * (r - 1)) * f * S.sc, y - (q[1] + q[3] * q[4] * (r - 1)) * S.sc]; };
  const belly = (j) => { const u = (j - tail) / Math.max(1, head - tail); return Math.pow(Math.sin(Math.PI * clamp(0.015 + u * 0.93, 0, 1)), 0.8) * (1 - 0.6 * k); }, a0 = Math.ceil(tail), W = 0.30 * S.w * (S.foe ? 0.5 : 1);
  // the body of the stroke
  g.fillStyle = S.foe ? '#4a423a' : INK; g.globalAlpha = (S.foe ? 0.55 : 0.94) * (1 - k * k); g.beginPath();
  for (let j = a0; j <= head; j++) { const q = at(j, S.len + 0.008 * Math.sin(j * 0.8 + S.seed)); j === a0 ? g.moveTo(q[0], q[1]) : g.lineTo(q[0], q[1]); }
  for (let j = head; j >= a0; j--) { const q = at(j, S.len - W * belly(j) * (0.86 + 0.14 * Math.sin(j * 0.37 + S.seed))); g.lineTo(q[0], q[1]); } g.closePath(); g.fill();
  // bristles: split hairs inside and behind the belly, skipping where the brush ran dry
  g.lineCap = 'round'; const N = S.foe ? 5 : 15;
  for (let b = 0; b < N; b++) { const v = b / (N - 1), r = S.len - W * (0.75 + 1.25 * v) + 0.012 * Math.sin(b * 5.1), sd = S.seed + b * 7.3; g.strokeStyle = S.red && b % 5 === 1 ? '#c1121f' : S.foe ? '#4a423a' : INK; g.globalAlpha = (0.85 - 0.45 * v) * (1 - k); g.lineWidth = (2.3 - 1.4 * v) * (S.foe ? 0.7 : 1); g.beginPath(); let on = 0;
    for (let j = a0; j <= head; j++) { const u = j / n, gap = Math.sin(j * 0.21 + sd) + Math.sin(j * 0.083 + sd * 2.7) > 1.15 - 1.2 * v - k * 1.2 || Math.abs(u - 0.55) > 0.5 - 0.22 * v; if (gap) { on = 0; continue; } const q = at(j, r); on ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1]); on = 1; } g.stroke(); }
  // the paper left bare by the bristles
  if (!S.foe) { g.strokeStyle = '#f3ecdc'; for (let b = 0; b < 4; b++) { const sd = S.seed * 3 + b * 5.1; g.globalAlpha = 0.9 * (1 - k); g.lineWidth = b === 1 ? 1.7 : 0.9; g.beginPath(); let on = 0; for (let j = a0 + 1; j < head; j++) { if (Math.sin(j * 0.16 + sd) < -0.25) { on = 0; continue; } const q = at(j, S.len - W * belly(j) * (0.18 + 0.2 * b)); on ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1]); on = 1; } g.stroke(); } }
  if (S.red) { g.strokeStyle = '#c1121f'; g.globalAlpha = 0.95 * (1 - k); g.lineWidth = 3.2 * S.red; g.beginPath(); for (let j = a0; j <= head; j++) { const q = at(j, S.len + 0.045); j === a0 ? g.moveTo(q[0], q[1]) : g.lineTo(q[0], q[1]); } g.stroke(); }
  g.globalAlpha = 1; return true;
}
export const slashEnd = (S, r = 1) => { const a = S.P[Math.max(0, S.head - 1)], b = S.P[S.head]; const q = (p) => [S.x + (p[0] + p[2] * p[4] * (r - 1)) * S.face * SC, S.y - (p[1] + p[3] * p[4] * (r - 1)) * SC]; return [q(a), q(b)]; };

// ---------- the tower shield: planks, an iron rim, and a way to lose it ----------
export function drawShield(g, x, y, rot, face, alpha = 1) {
  g.save(); g.translate(x, y); g.scale(face, 1); g.rotate(rot); g.globalAlpha = alpha; g.fillStyle = INK; g.beginPath(); g.moveTo(-9, -80); g.lineTo(-4, -84); g.lineTo(8, -83); g.lineTo(12, -78); g.lineTo(13, -3); g.lineTo(8, 1); g.lineTo(-8, 0); g.lineTo(-10, -5); g.closePath(); g.fill();
  g.strokeStyle = '#efe7d6'; g.lineCap = 'round'; for (const [a, w, y0, y1] of [[-4.5, 1.3, -77, -8], [1.5, 0.8, -79, -30], [2, 0.8, -22, -4], [7.5, 1.5, -77, -14]]) { g.lineWidth = w; g.beginPath(); g.moveTo(a, y0); g.lineTo(a + 0.7, y1); g.stroke(); }
  g.lineWidth = 2.2; for (const yy of [-64, -20]) { g.beginPath(); g.moveTo(-8, yy); g.lineTo(11, yy + 0.8); g.stroke(); } g.strokeStyle = '#c1121f'; g.lineWidth = 3; g.beginPath(); g.arc(1.5, -42, 6.2, 0.5, 5.9); g.stroke(); g.restore(); g.globalAlpha = 1;
}
export function dryLine(g, x0, y0, x1, y1, w, a, col = INK) { ribbon(g, [x0, y0, (x0 + x1) / 2, (y0 + y1) / 2 - 1, x1, y1], (u) => w * Math.sin(Math.PI * Math.min(1, u + 0.06)), col, a, 0.3); }
