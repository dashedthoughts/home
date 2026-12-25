// KAZE renderer: composes the ink painting each frame from cached layers plus live strokes.
// Order: paper+sky, parallax bands, back props, ground band, figures and ink effects, front props, weather,
// paper grain (multiply), letterbox, calligraphy cards, HUD.
import { INK, rng, clamp, lerp, makeCanvas, rgba, mix, makePaper, makeGrain, ribbon, leaf, drop, stroke } from './brush.js';
import { CHAPTERS, groundH, ATK, COMBAT, BOSSES, HAIKU, BOSS_LINES, DIFF, OPENINGS, DEATH_LINES, SHRINE_LINE, ARMS, armsAt, storyOf } from './data.js';
import { makePlates, plateStep, HINT } from './plates.js';
import { drawScene, preloadScene, dropScenes } from './scenes.js';
import { Cast, show, drawFrame, newFig, chooseRonin, roninSet, chooseFoe, chooseDuel, newSlash, drawSlash, slashEnd, cutDips, drawShield, orderShield, shieldWork, dryLine, SC, sizeOf } from './actors.js';
import { P as PT, standoffPose } from './sim.js';
import { Cine, orderBrushes } from './cine.js';
import { goodbye } from './mixer.js';
import { wipe, fallClip } from './kill.js';
import { big } from '../big.js';
import { World } from './world.js'; // the painted world: sky, land, weather, wind, transitions (see world.js)
import { InkFx } from './inkfx.js';
export const SERIF = '"Iowan Old Style","Palatino Linotype",Palatino,"Book Antiqua",Georgia,"Times New Roman",serif';
export const JP = '"Yu Mincho","YuMincho","Hiragino Mincho ProN","Hiragino Mincho Pro","Noto Serif JP","Noto Serif CJK JP","Source Han Serif JP","MS Mincho","Noto Sans JP",serif';
const RED = '#b8321e';
const N_PART = 900;
// a soft round ink dab, drawn once and reused for motes
const SOFT = (() => { if (typeof document === 'undefined') return null; const c = makeCanvas(32, 32), g = c.getContext('2d'), gr = g.createRadialGradient(16, 16, 0, 16, 16, 16); gr.addColorStop(0, 'rgba(23,19,15,0.9)'); gr.addColorStop(0.45, 'rgba(23,19,15,0.45)'); gr.addColorStop(1, 'rgba(23,19,15,0)'); g.fillStyle = gr; g.fillRect(0, 0, 32, 32); return c; })();
// particle kinds
const LEAF = 1, PETAL = 2, DROP = 3, MOTE = 4, SNOW = 5, MIST = 6, SPARK = 7, GOLD = 8, GUST = 9, SMOKE = 10;

const pkHas = (cast, who, n) => { const p = cast.p.get(who); return p && p.clips ? p.clips[n] : null; };
const lastOf = (s) => { if (s.phase === 'standoff') return s.so && s.so.idx >= s.so.n - 1 ? s.so.type : ''; let n = 0, w = ''; for (const f of s.foes) if (f.st !== 'dead') { n++; w = f.boss ? '' : f.type; } return n === 1 ? w : ''; }; // the last man of a fight: his fall is put to dry before it is needed
const spent = (n, dt) => { const q = n - dt * 60; return q < 0.3 ? 0 : q; }; // stops and flashes are told in sixtieths of a second, whatever the screen shows
// a value with a speed of its own, drawn to `to` without ever overshooting; `lag`: how many seconds it trails a target that moves evenly. The same at any frame rate
const spring = (c, k, v, to, lag, dt) => { const o = 2 / lag, e = Math.exp(-o * dt), d = c[k] - to, q = (c[v] + o * d) * dt; c[v] = (c[v] - o * q) * e; c[k] = to + (d + q) * e; };
const ease = (c, k, v, to, rate, soft, dt) => { c[v] += ((to - c[k]) * (1 - Math.exp(-dt * rate)) / dt - c[v]) * soft; c[k] += c[v] * dt; };
const NEAR = [0, 1, 0, 2, 3]; // which part of x_ren holds the picture a chapter opens with (OPENING in kill.js, PARTS in tools/kaze-anim/order.mjs)
export class Renderer {
  constructor(cv) {
    this.cv = cv; this.g = cv.getContext('2d', { alpha: false }); this.edge = { l: 14, r: 14, t: 14, b: 14 }; // (edges.js)
    this.cam = { x: 0, y: 0, zoom: 1, vx: 0, vy: 0, vz: 0, look: 0, soft: 0, how: '', tx: 0, init: false }; orderBrushes(); this.ch = -1; this.time = 0; this.reduced = false; this.lb = 0; this.duel = 0; /* lb: the black bars; duel: the same ease, bars or not */ this.shake = 0; this.flash = 0;
    this.parts = Array.from({ length: N_PART }, () => ({ on: 0 })); this.pi = 0; this.decals = []; this.arcs = []; this.figs = new Map();
    this.pfig = newFig(); this.ofig = newFig(); this.cast = new Cast(); this.cine = new Cine(this.cast); this.slashes = []; this.foxFig = { t: 0 }; this.expr = { k: 'calm', t: 0 };
    this.v = { W: 0, H: 0, k: 1, gy: 0, cy: 0, camX: 0, camY: 0, zoom: 1, vx: 0 };
    this.weatherAcc = 0; this.red = 0; this.red2 = 0; this.cool = 0; this.redPulse = 0; this.inkFrame = 0; this.redSkyC = null; this.lastFigs = []; this.gusts = []; this.gustNext = 3; this.gustLevel = 0; this.corpses = []; this.drops = []; this.hitstop = 0; this.nudge = { x: 0, y: 0 }; this.zan = 0; this.sheathe = -1; this.lastVar = ''; this.hat = null; this.clashes = []; this.pHitDmg = 1; this.lastSo = null; this.hurtT = 0; this.gust = null; this.titleDrift = 0;
  }
  resize(w, h, dpr) {
    const W = Math.max(2, Math.round(w * dpr)), H = Math.max(2, Math.round(h * dpr));
    if (W === this.v.W && H === this.v.H) return;
    this.cv.width = W; this.cv.height = H; this.v.W = W; this.v.H = H; this.dpr = dpr;
    const portrait = W / H < 1.2;
    this.v.k = portrait ? W / 430 : Math.min(H / 470, W / 640); // walking: the ronin about a quarter of the height; fights push in
    const short = !portrait && H / dpr < 560 && typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches; this.v.gy = portrait ? H * 0.6 : short ? H * 0.645 : H * 0.78; // a phone on its side: the fight stands above the thumbs
    this.v.cy = this.v.gy - 100 * this.v.k;
    this.portrait = portrait;
    if (this.ch >= 0) this.rebuild();
  }
  // one clean start for every run: nothing of the last one may be seen, or still be going on, in the next
  reset() {
    this.cine.on = null; this.cineFor = null; this.opened = null; this.figs.clear(); this.pfig = newFig(); this.ofig = newFig();
    for (const a of [this.corpses, this.drops, this.slashes, this.arcs, this.decals, this.clashes, this.lastFigs, this.cracks || []]) a.length = 0; for (const p of this.parts) p.on = 0;
    this.hitstop = this.flash = this.inkFrame = this.zan = this.shake = this.push = this.hurtT = this.redPulse = this.red = this.red2 = this.cool = this.lb = this.duel = this.nudge.x = this.nudge.y = 0;
    this.squall = this.fallLine = this.plateNow = null; this.plateInput = false; this.lastVar = ''; this.sheathe = -1; this.armWarm = null; this.cam.init = false;
    if (this.fx) this.fx.clear(); if (this.scUp) { this.scUp = false; dropScenes(); } this.scFor = '';
  }
  // leaving the game: every drawing, brush and painting goes back (the city he returns to needs the room)
  dispose() { this.reset(); this.cine.drop(true); wipe.drop(); goodbye(); this.cast.dispose(); dropScenes(); if (this.world) this.world.shelf.drop(''); }
  // one clean end for every scene. The world stood still behind the painting, in the middle of the blow that began it: that blow is over now
  sceneOver(o) {
    this.hitstop = this.flash = this.inkFrame = this.zan = this.shake = this.hurtT = this.nudge.x = this.nudge.y = 0; this.slashes.length = 0; this.arcs.length = 0; this.pfig.sl = null; if (this.fx) this.fx.settle(); for (const p of this.parts) if (p.on === DROP || p.on === SPARK) p.on = 0;
    if (o.kind === 'kill') { for (const c of this.corpses) { const D = c.D || (c.D = (pkHas(this.cast, c.who, c.clip) || {}).dur || 1.3); c.t = Math.max(c.t, (c.wait || 0) + D + 0.01); c.landed = true; c.fig.last = c.fig.geo = null; } return; } // nobody dies twice: every man who was cut is already lying there
    if (o.kind !== 'fall' && o.kind !== 'ran') return;
    for (const c of this.corpses) if (c.boss) { c.t = Math.max(c.t, 2.3); c.landed = true; c.fig.last = c.fig.geo = null; } // he is on his knees already
    const f = this.pfig; f.home = { cid: this.homeCid }; f.steel = false; f.sel = f.last = f.geo = f.shown = f.lt = null; f.tr = null; f.after = f.next = ''; f.ghosts.length = 0; f.kick = 0; // and the sword is already home
  }
  // the cut that ends a fight stops everything (kill.js). Not his own arrow come back, not a man felled by another: only the ronin's hand
  finale(s, c) {
    if (c.how === 'arrow' || s.p.st === 'dead' || (!c.boss && (s.foes.some((f) => f.id !== c.id && f.st !== 'dead') || (s.arena && s.arena.wait && s.arena.wait.length)))) return; const q = this.corpses[this.corpses.length - 1], v = this.v, K = v.k * v.zoom, dir = Math.sign(c.x - s.p.x) || s.p.face || 1; if (!q) return; if (!c.boss) { const f = fallClip(this.cast, q.who, this.cine.kills); if (/^fall_/.test(f)) { q.clip = f; q.D = 0; } }
    const pk = !c.boss && pkHas(this.cast, q.who, q.clip); this.cine.finish({ boss: c.boss || '', foe: q.who, fall: q.clip, fallD: pk && pk.dur, corpse: q, arm: s.p.arm, dir, foeFace: q.face * dir > 0 ? 1 : -1, near: clamp((Math.abs(c.x - s.p.x) - 85) / 60, -1, 1), lean: clamp(((s.p.x + c.x) / 2 - v.camX) * K / (v.W / 2), -1, 1) });
  }
  // who the picture still lacks: the ronin, or anyone standing in front of him. The fight waits for its ink (index.jsx, tick)
  waiting(s) {
    if (this.ch !== s.ch || (s.phase !== 'play' && s.phase !== 'standoff' && s.phase !== 'haiku')) return []; const C = this.cast, L = [];
    if (!C.stands('ren', 2)) L.push(s.p.x); for (const f of s.foes) if (f.st !== 'dead' && !C.stands(f.boss || f.type)) L.push(f.x); if (s.so && s.so.st !== 'cut' && !C.stands(s.so.type)) L.push(s.so.oppX); return L;
  }
  // one slow turn of the brush where he will stand
  drawWet(g, x, t) {
    const y = -groundH(this.ch, x), u = this.reduced ? 1 : Math.min(1, (t % 3.2) / 2.1), al = clamp(t / 0.4, 0, 1) * (this.reduced ? 0.5 : clamp((3.2 - (t % 3.2)) / 0.8, 0, 1) * 0.8), n = Math.max(2, Math.ceil(34 * u)), P = [];
    for (let i = 0; i <= n; i++) { const a = -2.2 + 5.9 * u * i / n; P.push(x + Math.cos(a) * 44, y - 58 + Math.sin(a) * 46); } ribbon(g, P, (q) => 6.5 * Math.pow(Math.sin(Math.PI * clamp(q * 0.9 + 0.06, 0, 1)), 0.6), INK, al, 0.4); g.globalAlpha = 1;
  }
  setChapter(ch) { if (ch === this.ch && this.scene) return; this.ch = ch; this.scene = { key: CHAPTERS[ch].key, night: false }; this.figs.clear(); this.slashes.length = 0; this.castChapter(ch); this.decals.length = 0; this.arcs.length = 0; for (const p of this.parts) p.on = 0; }
  rebuild() { /* the world is painted ahead of time: nothing to repaint on a resize */ }

  // ---------- camera ----------
  updateCamera(s, dt, mode) {
    const v = this.v, c = this.cam, p = s.p, px = lerp(p.ox, p.x, this.alpha);
    // on the road he is followed by a spring, and the look ahead swings over when he turns
    const how = mode === 'play' && s.phase === 'play' && !s.arena ? 'walk' : mode + s.phase + (s.arena ? 'a' : '') + (s.so ? s.so.st : ''); c.look = c.init ? c.look + (p.face * 90 - c.look) * (1 - Math.exp(-dt / 0.1)) : p.face * 90;
    let tx = px + c.look + clamp(p.vx, -260, 260) * 0.3, zoom = 1;
    if (this.portrait) { const to = v.H * (mode === 'title' ? 0.47 : 0.6); v.gy = mode === 'title' ? to : v.gy + (to - v.gy) * (1 - Math.exp(-dt * 2.4)); v.cy = v.gy - 100 * v.k; } // an upright title: the boat sits above the menu, not under it
    if (mode === 'title') { this.titleDrift += dt; tx = px - (this.portrait ? 0 : 150) + Math.sin(this.titleDrift * 0.08) * 40; zoom = 1; }
    else if (s.phase === 'standoff' && s.so && this.portrait) { const so = s.so; tx = (px + lerp(so.oppOX, so.oppX, this.alpha)) / 2; zoom = Math.min(1, v.W / (v.k * (Math.abs(so.oppX - px) + 230))); } // [inkfx] portrait: both men and the drop fit, with a margin
    else if (s.phase === 'standoff' && s.so) { const so = s.so; tx = (px + lerp(so.oppOX, so.oppX, this.alpha)) / 2; zoom = so.st === 'strike' || so.st === 'cut' ? 1.4 : so.st === 'hold' ? 1.04 + Math.min(0.1, so.t * 0.02) : so.st === 'ready' ? 0.92 : 0.86; } // the long lens: two small figures under one great shape, and it only comes in with the blade
    else if (s.phase === 'haiku') { tx = px + 210; zoom = 0.84; }
    else if (s.arena) {
      // frame the fight: centre on the duellists and ease in until they stand about a third of the screen tall
      let lo = px, hi = px; for (const f of s.foes) if (f.st !== 'dead') { const q = f.st === 'enter' && f.tx != null && Math.abs(f.x - px) > (this.portrait ? 330 : 380) ? f.tx : f.x; if (Math.abs(q - px) > 620) continue; lo = Math.min(lo, q); hi = Math.max(hi, q); } // (a man still far off is framed where he will stand, a near one where he is: the man in front may hold him back)
      const near = this.portrait ? 0.05 : 0.2; tx = (lo + hi) / 2 * (1 - near) + px * near; const need = hi - lo + (this.portrait ? 170 : 300), fit = v.W / (v.k * need);
      // upright, the page is narrow: every man who can strike him is on it
      zoom = clamp(fit, this.portrait ? 0.64 : 0.9, s.arena.boss ? 1.4 : 1.32) + (s.arena.boss ? this.red2 * 0.06 : 0);
    }
    else if (s.phase === 'ending') { tx = px + 60; zoom = 0.92; }
    if (s.lesson && s.lesson.t > 1 && s.arena) { const f = s.foes.find((q) => q.boss), far = f ? Math.abs(f.x - px) : 0; tx = far > 260 ? px + (f && f.x > px ? 1 : -1) * 90 : tx; zoom = far > 260 ? 1 : zoom; }
    if (this.reduced && zoom > 1) zoom = 1 + (zoom - 1) * 0.5;
    if (!c.init) { c.x = tx; c.y = -groundH(this.ch, px); c.zoom = zoom; c.vx = c.vy = c.vz = c.soft = 0; c.how = how; c.tx = tx; c.init = true; }
    const ty = -(groundH(this.ch, px) * 0.6 + groundH(this.ch, tx) * 0.4); this.push = (this.push || 0) * Math.exp(-dt * 2.5); const tz = zoom + this.push;
    if (dt > 0) {
      if (how === 'walk') { spring(c, 'x', 'vx', tx, 0.36, dt); spring(c, 'y', 'vy', ty, 0.5, dt); spring(c, 'zoom', 'vz', tz, 0.62, dt); }
      else { // the framings of the fights and scenes ease as they always have; only the first moment of a new one takes its speed from the last, so nothing starts or turns in one picture
        if (c.how !== how || Math.abs(tx - c.tx) > 30 + 700 * dt) c.soft = 1; const k = c.soft > 0.02 ? 1 - Math.exp(-dt / (0.11 * c.soft)) : 1; c.soft *= Math.exp(-dt / 0.28);
        ease(c, 'x', 'vx', tx, s.phase === 'standoff' ? 1.6 : 3.2, k, dt); ease(c, 'y', 'vy', ty, 2.5, k, dt); ease(c, 'zoom', 'vz', tz, 2.2, k, dt); }
      c.how = how; c.tx = tx;
    }
    v.camX = c.x; v.camY = c.y; v.zoom = c.zoom; v.vx = dt > 0 ? c.vx : 0;
    if (this.duel > 0.02 && mode === 'play') { let low = -groundH(this.ch, px); if (s.so) low = Math.max(low, -groundH(this.ch, s.so.oppX)); for (const f of s.foes) if (f.boss) low = Math.max(low, -groundH(this.ch, f.x)); const K = v.k * v.zoom, over = v.cy + (low - c.y + 100) * K - v.H * 0.845; if (over > 0) v.camY += over / K * this.duel; } // on a slope the lower of two men still has ground under him, clear of the black bar
  }
  // on a phone or tablet held sideways the thumbs own the two lower corners: whoever is fighting is kept between them
  clearThumbs(s, dt, on) {
    const v = this.v, d = this.dpr, T = this.thumbs || (this.thumbs = { x: 0, z: 1 }); let x = 0, z = 1;
    if (on && !this.portrait && (s.arena || s.so)) {
      const px = lerp(s.p.ox, s.p.x, this.alpha), E = this.edge, wide = v.W * 0.03, [L, R] = v.H <= 500 * d ? [(E.l + 108) * d, v.W - (Math.max(16, E.r) + 158) * d] : [Math.max(E.l * d, wide) + 132 * d, v.W - Math.max(E.r * d, wide) - 198 * d]; // (kaze.css: the stick and the pad)
      let lo = px, hi = px; const see = (q) => { if (Math.abs(q - px) < 330) { lo = Math.min(lo, q); hi = Math.max(hi, q); } };
      if (s.so) see(s.so.oppX); for (const f of s.foes) if (f.st !== 'dead') see(f.x); lo -= 44; hi += 44;
      z = clamp((R - L) / ((hi - lo) * v.k * v.zoom), 0.8, 1); const K = v.k * v.zoom * z, r = v.W / 2 + (hi - v.camX) * K - R, l = L - v.W / 2 - (lo - v.camX) * K; x = r > 0 ? r / K : l > 0 ? -l / K : 0;
    }
    const k = this.cam.fresh === s ? 1 - Math.exp(-dt * 5) : 1; this.cam.fresh = s; T.x += (x - T.x) * k; T.z += (z - T.z) * k; v.camX += T.x; v.zoom *= T.z;
  }
  worldTransform(g, f = 1) {
    const v = this.v, K = v.k * (1 + (v.zoom - 1) * f);
    let sx = 0, sy = 0; if (this.shake > 0 && !this.reduced) { sx = (Math.random() - 0.5) * this.shake * v.k * 6; sy = (Math.random() - 0.5) * this.shake * v.k * 4; }
    if (!this.reduced) { sx += this.nudge.x * v.k; sy += this.nudge.y * v.k; }
    g.setTransform(K, 0, 0, K, v.W / 2 - v.camX * f * K + sx, v.cy + (100 - v.camY * f) * K + sy);
    return K;
  }

  // ---------- frame ----------
  frame(s, alpha, dt, ui) {
    this.alpha = alpha; this.fdt = dt; this.simT = s ? s.t : 0; this.time += dt; this.reduced = !!ui.reduced; this.boilN = this.reduced ? 0 : Math.floor(this.time * 12);
    this.arms = s.arms; if (s.ch !== this.ch) this.setChapter(s.ch); if (this.lineFor !== s || this.lineMode !== ui.mode || (this.lineN = (this.lineN || 0) + 1) > 30) { if (this.lineFor !== s || this.lineMode !== ui.mode) this.begun = this.time; this.lineFor = s; this.lineMode = ui.mode; this.lineN = 0; this.line(s, ui.mode || 'play', ui.fresh); } const world = this.world || (this.world = new World()); this.cine.world = world;
    const g = this.g, v = this.v, W = v.W, H = v.H, C = CHAPTERS[this.ch];
    const mode = ui.mode || 'play';
    let thru = false, W_ = null; if (this.cine.active) { const on = this.cine.on; W_ = { W, H, reduced: this.reduced, labels: ui.labels, skip: ui.skip }; if (on.kind === 'fall' || on.kind === 'ran') { for (const k of ['idle', 'walk']) this.cast.get('ren', k); for (const k of ['fall', 'down']) if (this.cast.has(on.boss, k)) this.cast.get(on.boss, k); } /* what the world will show when the painting is over must be dry by then */ if (mode !== 'play') this.cine.on = null; else if (this.cine.thru) { thru = true; W_.dt = ui.paused ? 0 : dt; if (on.t > 1) this.sceneOver(on); dt = 0; } /* the land shows behind the paper: it is painted first, and stands still */ else if (this.cine.draw(g, ui.paused ? 0 : dt, W_)) return; else this.sceneOver(on); } // a grand scene owns the screen
    if (!thru && mode === 'play' && !ui.manual && !ui.paused && s.phase === 'play' && s.card && s.card.t < 0.2 && this.opened !== s.card) { this.opened = s.card; const D = CHAPTERS[s.card.ch]; wipe.prep(W, H); this.cine.open({ i: s.card.ch, jp: D.jp, name: D.en }); if (this.cine.draw(g, 0.001, { W, H, reduced: this.reduced, labels: ui.labels, skip: ui.skip })) { this.lastS = s; return; } }
    if (!thru) { wipe.prep(W, H); { const fight = mode === 'play' && !!s.arena && !s.arena.boss && !lastOf(s); if (!shieldWork(2)) this.cine.idle(3, fight); } if (mode === 'play' && !ui.manual) this.cine.prepare(s.arena && s.arena.boss, s.phase === 'standoff' ? 'sword' : s.p.arm, W, H, lastOf(s)); } { const bf = s.arena && s.arena.boss && s.foes.find((f) => f.boss), b = bf && bf.boss; if (b && this.cineFor !== b) { this.cineFor = b; this.cine.warm(b); } }
    if (mode === 'play' && this.drawStory(g, s, W, H, 1)) return; // a painting of that night owns the screen
    if (this.lastCut && !thru) { const L = this.lastCut, so = s.so; if (so !== L.so || so.st !== 'cut') this.lastCut = null; else if (so.t >= COMBAT.passDash + 0.05) { this.lastCut = null; const q = L.corpse, pk = pkHas(this.cast, q.who, q.clip); this.cine.finish({ foe: q.who, fall: q.clip, fallD: pk && pk.dur, corpse: q, arm: 'sword', dir: 1, near: 0.4 }); } } // the last man of a standoff
    this.updateCamera(s, dt, mode); this.clearThumbs(s, dt, ui.touch && mode === 'play');
    if (!this.pm) this.pm = makePlates();
    this.plateNow = mode === 'play' ? plateStep(this.pm, s, s.cues, this.plateInput) : null; this.plateInput = false;
    if (!this.fx) { this.fx = new InkFx(); } this.lite = !!ui.lite; this.fx.pre(s, this, dt); // [inkfx]
    this.consume(s, ui);
    this.nudge.x *= Math.exp(-dt * 14); this.nudge.y *= Math.exp(-dt * 14); if (this.zan > 0) this.zan -= dt;
    if (this.shake > 0) this.shake = Math.max(0, this.shake - dt * 3); if (this.flash > 0) this.flash = Math.max(0, this.flash - dt * 4);
    this.updateMood(s, dt, mode);
    const wind = world.W ? world.windAt(v.camX, 70) : 0; // the one wind (wind.js), as it is in the middle of the page
    // [world] everything behind the figures: sky, ranges, landmarks, mist, the ground they stand on
    world.part = this.part_ || (this.part_ = (x, p) => (this.fx ? this.fx.part(x, p) : 0)); world.step(this, s, dt, mode); world.back(g, this, s); this.gustLevel = world.gustLevel;
    // world space
    this.worldTransform(g, 1);
    this.drawDecals(g, dt);
    this.fx.ground(g, s, dt, this); // [inkfx] stains, pools, tendrils
    this.drawInteractables(g, s, mode);
    this.drawCorpses(g, dt, wind);
    if (mode === 'play' && s.phase === 'standoff') for (const k of ['focusin', 'focus', 'iai']) this.cast.pack('ren').warm(k); // the one cut must be dry before he bows
    this.drawEntities(g, s, dt, mode); if (ui.wet && mode === 'play') for (const x of this.waiting(s)) this.drawWet(g, x, ui.wet);
    if (this.hitstop > 0) this.hitstop = spent(this.hitstop, dt);
    this.drawArcs(g, dt);
    this.drawCracks(g, dt);
    this.stepParticles(g, s, dt, wind, mode);
    this.fx.air(g, s, dt, this); // [inkfx] drips, rising motes, parry hairline
    world.front(g, this, s); // [world] grass before the feet, foreground, falling leaves, the written wind
    if (world.C && !this.lite) world.tooth(g, v); // [world] the tooth of the one sheet they are all painted on
    if (this.flash > 0 && !this.reduced) { g.globalAlpha = this.flash * 0.35; g.fillStyle = C.paper; g.fillRect(0, 0, W, H); g.globalAlpha = 1; }
    if (this.redPulse > 0.01 && !this.fx) { g.globalCompositeOperation = 'multiply'; /* [inkfx] replaced by an accent wash at the edges (InkFx moment) */ g.globalAlpha = this.redPulse * 0.7; g.fillStyle = '#c8321f'; g.fillRect(0, 0, W, H); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; }
    // the ink frame: one frame of bare paper and black ink on a perfect parry or the killing stroke
    if (this.inkFrame > 0) { this.inkFrame = spent(this.inkFrame, dt); this.drawInkFrame(g); }
    if (this.hurtT > 0) { this.hurtT -= dt; this.drawHurt(g, this.hurtT); }
    this.fx.screen(g, s, dt, this); // [inkfx] low-health ink bloom at the edges
    // letterbox for duels and standoffs. Not over the touch buttons: a small picture needs all its paper
    const lbT = mode === 'play' && (s.phase === 'standoff' || (s.arena && s.arena.boss) || s.phase === 'ending') ? 1 : 0;
    this.duel += (lbT - this.duel) * (1 - Math.exp(-dt * 3)); this.lb = ui.touch ? 0 : this.duel;
    if (this.lb > 0.01) this.drawLetterbox(g, this.lb);
    world.screen(g, this); // [world] the ink flood between places
    if (mode === 'play') {
      if (s.card && !s.arena) { if (this.opened !== s.card) this.drawCard(g, s.card); // (never over a fight)
        if (s.card.t < 0.05 && !this.cardGust) { this.cardGust = true; this.addGust(1, 1.4); } } else this.cardGust = false;
      this.drawHUD(g, s, ui);
    }
    if (s.phase === 'dead') { g.globalAlpha = clamp((s.pt - 0.5) / 0.8, 0, 0.45); g.fillStyle = INK; g.fillRect(0, 0, W, H); g.globalAlpha = 1; }
    if (mode === 'play') this.drawStory(g, s, W, H, 0);
    if (thru) { const on = this.cine.on; this.lastS = s; g.setTransform(1, 0, 0, 1, 0, 0); g.save(); if (on && !this.cine.draw(g, W_.dt, W_)) this.sceneOver(on); g.restore(); g.setTransform(1, 0, 0, 1, 0, 0); return; }
    this.lastS = s; if (this.plateNow && !ui.paused) this.drawPlate(g, this.plateNow, ui); // the pause veil owns the screen: no plate under the menu
    else if (ui.wet > 3 && mode === 'play' && !ui.paused) this.drawPlate(g, { kind: 'story', text: 'The ink is still wet.', pos: 'low', alpha: clamp((ui.wet - 3) / 0.4, 0, 1) }, ui);
  }

  // the story's paintings (storyOf in data.js says which and when). whole: only if a picture covers everything, so the world can rest
  drawStory(g, s, W, H, whole) {
    const live = s.phase === 'narr' || s.phase === 'ending';
    if (!live) { // fetch the next one while its fight is on; let go of the last one once he walks again
      const next = s.prologue ? 'prologue_ferry' : s.arena && s.arena.boss ? 'night' + (s.ch + 1) : '';
      if (next && this.scFor !== next) { this.scFor = next; preloadScene(next); if (next === 'night5') preloadScene('ending_house'); }
      if (this.scUp && s.phase === 'play' && s.pt > 1) { this.scUp = false; dropScenes(); this.scFor = ''; } return false;
    }
    // the world sinks into ink, the painting comes up out of it, and each picture gives way to the next through the same ink
    const S = storyOf(s), t = s.pt - S.from, SINK = 0.7; if (t <= 0 || (whole && t < SINK)) return false; if (!whole && t >= SINK) return true;
    g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-over'; this.scUp = true;
    if (t < SINK) { preloadScene(S.scenes[0][0]); g.globalAlpha = t / SINK; g.fillStyle = 'rgb(27,23,20)'; g.fillRect(0, 0, W, H); g.restore(); return true; }
    let k = 0; while (k < S.scenes.length - 1 && s.pt >= S.scenes[k + 1][1]) k++; const [id, t0, t1] = S.scenes[k], T0 = k ? t0 : t0 + SINK, nx = S.scenes[k + 1];
    drawScene(g, id, s.pt - T0, W, H, { dur: Math.min(t1, S.end) - T0, t0: T0, reduced: this.reduced, fadeOut: true, ink: true, next: nx && nx[0], beat: (b) => this.cine.hit(b), wipe }); wipe.prep(W, H); wipe.work(4); g.restore(); return true;
  }
  // ---------- the duel mood ----------
  updateMood(s, dt, mode) {
    const boss = s.arena && s.arena.boss ? s.foes.find((f) => f.boss) : null;
    const live = mode === 'play' && boss && boss.st !== 'dead' && boss.st !== 'enter' || (boss && boss.st === 'enter' && boss.stt > 0.4);
    const tgt = live ? 1 : 0, rate = live ? 1 / 1.5 : 1 / 2.6;
    this.red = clamp(this.red + Math.sign(tgt - this.red) * dt * rate, 0, 1); if (Math.abs(tgt - this.red) < dt * rate) this.red = tgt;
    const t2 = live && boss.phase === 2 ? 1 : 0; this.red2 += (t2 - this.red2) * Math.min(1, dt * 1.2); if (!live && !boss) this.red2 *= 0.95;
    const so = s.phase === 'standoff' && s.so && (s.so.st === 'ready' || s.so.st === 'hold' || s.so.st === 'strike');
    this.cool += ((so ? 1 : 0) - this.cool) * Math.min(1, dt * (so ? 1.5 : 4));
    if (this.redPulse > 0) this.redPulse = Math.max(0, this.redPulse - dt * 1.2);
    this.bossX = boss ? boss.x : this.bossX;
  }
  drawInkFrame(g) {
    const { W, H } = this.v, C = CHAPTERS[this.ch];
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.fillStyle = C.paper; g.fillRect(0, 0, W, H);
    this.worldTransform(g, 1);
    g.strokeStyle = INK; g.lineWidth = 3; g.beginPath(); for (let x = this.v.camX - 900; x < this.v.camX + 900; x += 20) { const y = -groundH(this.ch, x); x === this.v.camX - 900 ? g.moveTo(x, y) : g.lineTo(x, y); } g.stroke();
    for (const F of this.lastFigs) if (F[0].st === 3) this.again(g, F, 1);
    g.setTransform(1, 0, 0, 1, 0, 0);
  }
  // ---------- the wind (world.js writes it) ----------
  windAt(x, y) { return this.world ? this.world.windAt(x, y) : 0; }
  addGust(dir, str, long) { if (this.world) this.world.addGust(dir, str, long); }
  gustAt(x) {
    return this.world ? this.world.gustAt(x) : 0;
  }
  crack(x, y, dir) { this.cracks = this.cracks || []; this.cracks.push({ x, y, dir, t: 0, seed: Math.random() * 99 }); for (let i = 0; i < 12; i++) this.spawn(MOTE, x + (Math.random() - 0.5) * 50, y - 2, (Math.random() - 0.5) * 120, -40 - Math.random() * 60, 0.9, 3 + Math.random() * 3, INK); }
  drawCracks(g, dt) {
    const C = this.cracks; if (!C) return;
    for (let i = C.length - 1; i >= 0; i--) { const c = C[i]; c.t += dt; if (c.t > 1.6) { C.splice(i, 1); continue; } const a = clamp(1.6 - c.t, 0, 1) * 0.85, R = rng(Math.floor(c.seed * 1000));
      for (let k = 0; k < 5; k++) { let x = c.x, y = c.y + 1; const pts = [x, y], an = (k - 2) * 0.35; for (let j = 0; j < 4; j++) { x += Math.cos(an) * (10 + R() * 10) * (k % 2 ? 1 : -1); y += 1 + R() * 2.5; pts.push(x, y); }
        ribbon(g, pts, (u) => 2.6 * (1 - u) + 0.3, INK, a, 0); } }
  }
  // a kill: hit-stop, the painted fall along the cut, a still moment, then the ink bleeds away. A beaten boss kneels and stays.
  castChapter(ch) {
    if (this.cast.p.size === 0) this.cast.pick(this.v.k * 1.15 || 1); this.cine.drop();
    const C = CHAPTERS[ch], S = new Set(['ren']); for (const e of C.events || C.ev || []) { for (const f of e.foes || []) { S.add(f); S.add('x_' + f); } if (e.boss) { S.add(e.boss); S.add('x_ren'); S.add('x_' + e.boss); } } this.cineFor = null; this.cine.todo = cutDips(); if (S.has('brute')) orderShield(); for (const a of armsAt(ch + 1)) if (ARMS[a].fig) { S.add(ARMS[a].fig); S.add('x_' + ARMS[a].fig); } this.cast.chapter([...S]);
    const R = this.cast.pack('ren'); for (const k of ['idle', 'run', 'start', 'stop', 'stop2', 'stop3', 'stop4', 'walk', 'wheel', 'run2jump', 'stalk2guardidle', 'swturn', 'swstart', 'swstop', 'jump', 'land', 'dodge', 'look', 'draw', 'guardidle', 'slash1', 'slash2', 'slash3', 'stalk', 'guardin', 'guard', 'parry', 'block', 'runsword', 'hit', 'dash', 'heavy', 'sheathe', 'counter', 'airslash', 'iai', 'focus', 'focusin', 'dead', 'heal', 'bow', 'take', 'kneel', 'seiza']) R.warm(k);
    for (const a of new Set([...(this.arms || []), ...armsAt(ch)])) if (ARMS[a] && ARMS[a].fig) for (const k of ['slash1', 'slash2', 'guardidle', 'guard']) this.cast.pack(ARMS[a].fig).warm(k); // the first cut after a change of hands must already be dry
    for (const w of S) if (w !== 'ren' && !w.startsWith('x_') && !w.startsWith('r_')) for (const k of ['idle', 'walk']) this.cast.pack(w).warm(k);
    this.armWarm = null;
  }
  // what is to be fetched, in the order he will need it: himself, the men on the road ahead, the rest of him, the master, what is given at the end,
  // and then the first men of the next place. The title asks for the man on it; when that is there, for the first steps of the road
  line(s, mode, fresh) {
    const ch = this.ch, n = typeof navigator !== 'undefined' && navigator.connection, lean = !!(n && n.saveData), L = [['ren', 0]], had = new Set(), man = (w) => { if (had.has(w)) return 0; had.add(w); L.push([w], ['x_' + w]); return 1; }, fig = (a) => ARMS[a] && ARMS[a].fig && man(ARMS[a].fig), hush = mode === 'play' && this.time - (this.begun || 0) < 12, near = () => L.push(['x_ren', NEAR[ch % 5]]);
    const road = (c, x) => (CHAPTERS[c].events || CHAPTERS[c].ev || []).filter((e) => e.x >= x && ((e.foes && e.foes.length) || e.boss));
    if (mode !== 'play') { if (!this.pfig.last) this.quiet = this.time; if (this.time - (this.quiet || 0) > 1 && !lean) { L.push(['ren', 1]); if (fresh && ch === 0) preloadScene('prologue_ferry'); const e = road(ch, 0)[0]; if (e) for (const w of e.foes || [e.boss]) L.push([w]); near(); } return this.cast.order(L); } // on the title no close-up but the one the chapter opens with
    L.push(['ren', 1]); if (s.p.arm !== 'sword') fig(s.p.arm); if (s.card) near(); let k = 0; const late = () => { if (k++ === 1) L.push(['ren', 2], ['x_ren']); };
    for (const e of road(ch, s.p.x - 700)) { if (hush && e.x > s.p.x + 2600) break; for (const w of e.foes || []) man(w); if (e.boss) { man(e.boss); } L.push(['x_ren', 4]); late(); } late(); late(); if (hush) { this.cast.order(L); return; } // (in the first seconds only what the next fight needs: a quick line would fetch the whole chapter before he has taken a step)
    for (const a of s.arms || []) fig(a); for (const a of armsAt(ch + 1)) fig(a); L.push(['x_ren'], ['ren', 3]); for (const e of road(ch, 0)) { for (const w of e.foes || []) man(w); if (e.boss) man(e.boss); }
    if (!lean && ch < 4 && s.p.x > (s.len || 6000) * 0.45) { for (const e of road(ch + 1, 0).slice(0, 2)) (e.foes || []).forEach(man); }
    this.cast.order(L);
  }
  killed(s, c) {
    const f = s.foes.find((q) => q.id === c.id); if (!f) return;
    const fig = this.figs.get(c.id) || newFig(); this.figs.delete(c.id); const dir = Math.sign(f.x - s.p.x) || 1, who = f.boss || f.type;
    let clip = f.boss ? 'fall' : c.how === 'heavy' || c.how === 'counter' || c.how === 'arrow' ? 'die1' : 'die2'; if (clip === this.lastVar && !f.boss && c.how !== 'heavy') clip = clip === 'die1' ? 'die2' : 'die1';
    if (!f.boss) { const pk = this.cast.p.get(who), L = (c.how === 'heavy' || c.how === 'counter' || c.how === 'arrow' ? ['die1', 'die5', 'die3'] : ['die2', 'die4', 'die3']).filter((n) => pk && pk.clips && pk.clips[n] && n !== this.lastVar), dry = L.filter((n) => pk.clips[n].st === 3), D = dry.length ? dry : L; if (D.length) clip = D[(Math.random() * D.length) | 0]; const wet = L.find((n) => !pk.clips[n].st); if (wet) this.cast.decode(pk.clips[wet]); } /* (a fall whose ink is dry, so that he falls in this very picture; and another is opened for the next man) */ this.lastVar = clip;
    for (const q of s.foes) if (q !== f && !q.boss && q.st !== 'dead' && Math.abs(q.x - f.x) < 460) { const F2 = this.figs.get(q.id); if (F2 && pkHas(this.cast, q.type, 'fear')) F2.act = { n: 'fear', t: -Math.random() * 0.12 }; } // the others see it
    this.homeCid = s.p.cid; if (!s.foes.some((q) => q !== f && q.st !== 'dead')) { this.pfig.after = { heavy: 'zan1', counter: 'zan2', slash: 'zan3' }[s.p.st] || ''; this.pfig.afterCid = s.p.cid; } // only the cut that ended it has a last pose: a man who falls to his own arrow leaves none
    for (const q of this.corpses) if (!q.boss) q.hurry = 1; // the ones before him are already ink
    this.corpses.push({ who, clip, x: f.x + (fig.sep || 0), face: f.face, fig, t: 0, dir, slide: clip === 'die5' ? 110 : clip === 'die1' ? (c.how === 'heavy' || c.how === 'counter' ? 74 : 36) : clip === 'die3' ? 24 : 10, landed: false, boss: !!f.boss });
    this.hitstop = Math.max(this.hitstop, c.boss ? 12 : 5); this.zan = c.boss ? 0.7 : 0.32; if (!this.reduced) this.push = c.boss ? 0.12 : 0.05; this.nudge.x += dir * (c.boss ? 7 : 5); if (this.slashes.length) { const S = this.slashes[this.slashes.length - 1]; if (!S.foe) S.dry = 0.24; }
  }
  drawCorpses(g, dt, wind) {
    for (let i = this.corpses.length - 1; i >= 0; i--) {
      const c = this.corpses[i]; if (this.hitstop <= 0) c.t += dt; const wait = c.wait || 0, t = Math.max(0, c.t - wait), D = c.D || (c.D = c.boss ? 2.2 : (pkHas(this.cast, c.who, c.clip) || {}).dur || 1.3), land = c.boss ? 1.4 : D * 0.72;
      const x = c.x + c.dir * c.slide * (1 - Math.pow(1 - clamp(t / 0.5, 0, 1), 2)), y = -groundH(this.ch, x);
      if (t >= land && !c.landed) { c.landed = true; this.shake = Math.max(this.shake, 0.25); if (this.fx) for (let j = 0; j < 3; j++) this.fx.touch(x + (j - 1) * 24 + (Math.random() - 0.5) * 12, -groundH(this.ch, x + (j - 1) * 24), j % 2 ? 1 : -1, 1.3); }
      let al = 1; if (!c.boss) { const still = c.hurry ? D : D + 2.2; al = clamp(1 - (t - still) / 1.4, 0, 1); if (al <= 0) { this.corpses.splice(i, 1); continue; } }
      this.shadow(g, x - c.face * 14 * clamp(t, 0, 1), 34, 0, al);
      this.stand(g, c.fig, c.who, c.clip === 'fall' && t > 2.2 && this.cast.has(c.who, 'down') ? { n: 'down', t } : { n: wait && c.t < wait ? c.hold : c.clip, t: wait && c.t < wait ? 0 : t }, x, y, c.face, al);
    }
    for (let i = this.drops.length - 1; i >= 0; i--) { // a shield knocked out of his hands
      const d = this.drops[i]; if (this.hitstop <= 0) { d.t += dt; if (!d.rest) { d.vy += 1300 * dt; d.x += d.vx * dt; d.y += d.vy * dt; d.rot += d.vr * dt; } else { const to = d.lie * Math.PI / 2; d.fall = (d.fall || 0) + dt * 16; d.rot += clamp(to - d.rot, -d.fall * dt, d.fall * dt); d.flat = clamp((Math.abs(Math.sin(d.rot)) - 0.8) / 0.2, 0, 1); } // it lands on whichever end comes first, tips over that end and lies on its face
        const low = Math.max(0, -84 * Math.cos(d.rot)) + 10 * Math.abs(Math.sin(d.rot)) * (1 - 0.62 * (d.flat || 0)), gy = -groundH(this.ch, d.x) + 2 - low; if (!d.rest && d.y > gy) { d.y = gy; d.rest = true; d.lie = Math.round((d.rot / Math.PI * 2 - 1) / 2) * 2 + 1; this.shake = Math.max(this.shake, 0.3); if (this.fx) this.fx.touch(d.x, gy + low, 1, 1.4); } else if (d.rest) { d.vx *= Math.exp(-dt * 9); d.x += d.vx * dt; d.y = gy; } }
      const a = clamp(1 - (d.t - 4) / 1.0, 0, 1); if (a <= 0) { this.drops.splice(i, 1); continue; } drawShield(g, d.x, d.y, d.rot, d.face, a, d.flat || 0);
    }
  }
  // ---------- cues → effects ----------
  consume(s, ui) {
    const C = CHAPTERS[this.ch], acc = C.accent;
    for (const c of s.cues) {
      const gy = (x) => -groundH(this.ch, x);
      switch (c.k) {
        case 'swing': break;
        case 'cut': { const fg = this.figs.get(c.id); const dir = Math.sign(c.x - s.p.x) || 1; if (fg) { fg.sqv = 5; fg.kick = dir * (c.dmg > 1 ? 9 : 5); } this.hitstop = Math.max(this.hitstop, c.dmg > 1 ? 5 : 2); this.nudge.x += dir * (c.dmg > 1 ? 4 : 2); }
          /* [inkfx] spatter is InkFx.burst */ this.shake = Math.max(this.shake, c.dmg > 1 ? 0.6 : 0.3); break;
        case 'riposte': this.hitstop = 6; this.nudge.x += Math.sign(c.x - s.p.x) * 5; if (s.arena && s.arena.boss && !this.reduced) this.inkFrame = 2; /* [inkfx] spatter is InkFx.burst */ this.shake = 0.8; this.flash = 0.6; break;
        case 'kill': { this.killT = this.time; this.killed(s, c); if (!ui.manual) this.finale(s, c); if (c.boss) this.fallLine = { t0: this.time, boss: c.boss }; if (c.boss && !this.reduced) this.inkFrame = 3; const fig = this.figs.get(c.id); if (fig) fig.dieT = this.time; /* [inkfx] the kill's ink is InkFx (burst, strands, pool) */ if (c.boss) { this.flash = 1; this.shake = 1; } break; }
        case 'parry': case 'reflect': this.expr = { k: 'wide', t: 0.7 };
          { const fo = s.foes.find((q) => q.id === c.id), atk = fo && fo.atk ? fo.atk : '', last = this.pfig.lastParry; let kind = atk === 'sweep' ? 'low' : atk === 'overhead' || atk === 'cut2' ? 'high' : last === 'turn' ? 'high' : 'turn'; if (kind === last && atk !== 'sweep' && atk !== 'overhead') kind = kind === 'high' ? 'turn' : 'high';
            this.pfig.pfx = { t: 0, big: true }; this.pfig.lastParry = kind; } this.hitstop = 5; { const fg = this.figs.get(c.id); if (fg) fg.kick = Math.sign(c.x - s.p.x) * 6; this.pfig.kick = -s.p.face * 4; } if (this.red > 0.5 && !this.reduced) this.inkFrame = 1; /* [inkfx] the parry mark is InkFx.parryAt */ this.flash = Math.max(this.flash, 0.5); break;
        case 'deflect': case 'clash': if (this.fx) this.fx.parryAt(c.x, gy(c.x) - 62, Math.sign(c.x - s.p.x) || s.p.face, true); /* [inkfx] */ this.shake = Math.max(this.shake, 0.25);
          // a plain block is felt: two frames of stop, the guard jolted back and up, a small clash mark
          if (c.k === 'deflect') { this.pfig.pfx = { t: 0, big: false }; this.hitstop = Math.max(this.hitstop, 2); this.pfig.kick = -s.p.face * 5; this.pfig.recoil = 0.24; }
          // [combat cue] a foe blocked the ronin: sparks and a ring that grow as his guard meter fills, both recoil
          if (c.k === 'clash') { const k = c.max ? c.gm / c.max : 0.5, fg = this.figs.get(c.id); this.hitstop = Math.max(this.hitstop, 3); this.pfig.kick = -s.p.face * 6; this.pfig.recoil = 0.24; if (fg) fg.kick = s.p.face * 5; }
          break;
        case 'guardbreak': { const q = s.foes.find((z) => z.id === c.id), F2 = q && this.figs.get(c.id); if (F2 && F2.shield) { F2.shield = 0; this.drops.push({ x: q.x + q.face * 24, y: -groundH(this.ch, q.x) - 10, vx: s.p.face * 170, vy: -330, rot: 0, vr: s.p.face * 9, face: q.face, t: 0, rest: false }); } } if (this.fx) this.fx.parryAt(c.x, gy(c.x) - 60, s.p.face, false); /* [inkfx] */ this.shake = 0.7;
          { const fg = this.figs.get(c.id); if (fg) fg.kick = s.p.face * 9; this.hitstop = Math.max(this.hitstop, 4); } break; // [combat cue] the guard shatters
        case 'surprise': this.hitstop = Math.max(this.hitstop, 4); break; // [combat cue] caught unready: a held beat on the cut
        case 'drawtell': break; // [inkfx] the tell is drawn by InkFx.tell (tell.js): drop, drain, tendrils, splash and ring
        case 'hurt': this.pfig.hitN = (c.x - s.p.x) * s.p.face < 0 ? 'hit2' : Math.random() < 0.5 ? 'hit' : 'hit3'; this.pHitDmg = c.dmg || 1; this.hitstop = Math.max(this.hitstop, c.dmg > 1 ? 4 : 2); this.pfig.kick = (s.p.x >= c.x ? 1 : -1) * (c.dmg > 1 ? 10 : 6); this.nudge.x += (s.p.x >= c.x ? 1 : -1) * 3; this.pfig.sqv = -5; /* [inkfx] spatter is InkFx.burst */ this.hurtT = 0.6; this.shake = 0.7; break;
        // the body says what is coming; the star at the weapon only says when. A drawn bow is its own warning (unless he is out of the picture)
        case 'windup': { const fig = this.figs.get(c.id); if (fig) fig.tell = c.how === 'wind' ? { t0: c.t, aim: 1 } : null; break; }
        case 'tell': { const fig = this.figs.get(c.id); if (fig && c.how !== 'wind') fig.tell = { t0: c.t, red: c.red, lead: c.lead }; break; }
        case 'feint': { const fig = this.figs.get(c.id); if (fig) { fig.tell = null; const f = s.foes.find((q) => q.id === c.id); if (f && (f.type === 'duelist' || f.boss === 'shizu' || f.boss === 'sotetsu')) fig.spinT = 0.38; } break; }
        case 'squall': this.pfig.call = 1; this.squall = { t: 0, x: c.x }; this.addGust(c.face, 1.4); this.shake = Math.max(this.shake, 0.2); for (let i = 0; i < 26; i++) { const d = i % 2 ? 1 : -1; this.spawn(i % 5 ? MOTE : PETAL, c.x + d * Math.random() * 30, gy(c.x) - Math.random() * 90, d * (260 + Math.random() * 420), -20 - Math.random() * 60, 0.9 + Math.random() * 0.6, 2 + Math.random() * 3, i % 5 ? INK : acc); } break;
        case 'turned': case 'scattered': case 'knocked': { const y = gy(c.x) - (c.y || 60); for (let i = 0; i < 6; i++) this.spawn(DROP, c.x, y, (Math.random() - 0.5) * 260, -60 - Math.random() * 160, 0.8, 0.8 + Math.random() * 1.6, INK); if (c.k === 'turned') this.hitstop = Math.max(this.hitstop, 3); if (c.k === 'knocked') { this.pfig.kick = -s.p.face * 3; this.hitstop = Math.max(this.hitstop, 1); } break; }
        case 'slip': this.slipT = 0.7; this.hitstop = Math.max(this.hitstop, 2); this.zan = Math.max(this.zan, 0.12); break;
        case 'slipcut': this.hitstop = Math.max(this.hitstop, 5); this.shake = Math.max(this.shake, 0.6); break;
        case 'crushed': this.pfig.kick = -s.p.face * 12; this.hitstop = Math.max(this.hitstop, 4); this.shake = Math.max(this.shake, 0.9); this.sparks(c.x, gy(c.x) - 60, 8); break;
        case 'domino': { const fg = this.figs.get(c.id); if (fg) fg.kick = Math.sign(c.x - s.p.x) * 8; this.shake = Math.max(this.shake, 0.4); for (let i = 0; i < 6; i++) this.spawn(MOTE, c.x, gy(c.x) - 4, (Math.random() - 0.5) * 120, -20 - Math.random() * 30, 0.6, 3, INK); break; }
        case 'swap': this.swapT = this.time; this.pfig.ghosts.length = 0; this.pfig.tr = null; this.pfig.cn = ''; for (let i = 0; i < 8; i++) this.spawn(MOTE, c.x + (Math.random() - 0.5) * 20, gy(c.x) - 40 - Math.random() * 30, (Math.random() - 0.5) * 120, -30 - Math.random() * 40, 0.5, 2.5 + Math.random() * 2.5, INK); break;
        case 'gift': this.giftT = this.time; if (!ui.manual) this.cine.start('gift', c.arm); this.dissolveAt(s.p.x, gy(s.p.x), acc, 24, true); break;
        case 'gust': this.pfig.call = 1; if (this.world) this.world.callWind(c.x, c.tx); break;
        case 'socut': this.zan = 1.1; this.hitstop = 5; if (s.so) { this.corpses.push({ who: s.so.type, clip: 'die2', hold: this.cast.has(s.so.type, 'sotell') ? 'sotell' : 'idle', wait: 0.72, x: s.so.oppX, face: -1, fig: this.ofig, t: 0, dir: 1, slide: 0, landed: false }); this.ofig = newFig(); if (!ui.manual && s.so.idx >= s.so.n - 1) this.lastCut = { corpse: this.corpses[this.corpses.length - 1], so: s.so }; } this.flash = this.reduced ? 0 : 0.9; this.redPulse = this.reduced ? 0.4 : 1; break;
        case 'clear': if (c.boss) this.expr = { k: 'win', t: 2.5 }; this.sheathe = 0; { const l = this.vicLast ?? -1; let v = Math.floor(Math.random() * 3); if (v === l) v = (v + 1) % 3; this.vic = v; this.vicLast = v; } this.addGust(1, 1.3); break;
        case 'jump': this.pfig.sqv = -3; break;
        case 'sofeint': this.ofig.flick = this.time; break;
        case 'blessing': case 'secret': case 'charm': if (c.k === 'blessing') this.shrineT = 3; for (let i = 0; i < 7; i++) this.spawn(SMOKE, s.p.x + (Math.random() - 0.5) * 30, gy(s.p.x) - 30 - Math.random() * 30, (Math.random() - 0.5) * 10, -20 - Math.random() * 20, 2 + Math.random() * 2, 4 + Math.random() * 4, INK); if (c.k !== 'blessing') this.dissolveAt(s.p.x, gy(s.p.x), acc, 30, true); break;
        case 'death': this.shake = 0.8; break;
        case 'phase2': if (!ui.manual) this.cine.start('shift', c.boss); this.ring(c.x, gy(c.x) - 60, 3); this.dissolveAt(c.x, gy(c.x), INK, 24); this.shake = 0.6; break;
        case 'step': if (C.key === 'snow') for (let i = 0; i < 3; i++) this.spawn(SNOW, c.x + (Math.random() - 0.5) * 10, gy(c.x) - 2, (Math.random() - 0.5) * 40, -30 - Math.random() * 30, 0.6, 1.5, C.paper); break;
        case 'land': this.pfig.sqv = 4.5; if (this.fx) { this.fx.touch(c.x - 12, gy(c.x - 12), -1, 1.4); this.fx.touch(c.x + 14, gy(c.x + 14), 1, 1.6); } break;
        case 'chapter': case 'respawn': this.cam.init = false; this.arcs.length = 0; this.hat = null; this.corpses.length = 0; this.drops.length = 0; break;
      }
    }
    s.cues.length = 0;
  }
  spawn(kind, x, y, vx, vy, life, size, col, rot = 0) {
    for (let n = 0; n < N_PART; n++) {
      this.pi = (this.pi + 1) % N_PART; const p = this.parts[this.pi];
      if (!p.on || n === N_PART - 1) { p.on = kind; p.x = x; p.y = y; p.vx = vx; p.vy = vy; p.t = 0; p.life = life; p.size = size; p.col = col; p.rot = rot || Math.random() * 6.28; p.vr = (Math.random() - 0.5) * 6; p.seed = Math.random(); return p; }
    }
  }
  splash(x, y, n, acc, dir) {
    if (this.reduced) n = Math.ceil(n * 0.6);
    for (let i = 0; i < n; i++) { const a = -Math.PI / 2 + (Math.random() - 0.5) * 2.4 + dir * 0.6, sp = 80 + Math.random() * 260; this.spawn(DROP, x + (Math.random() - 0.5) * 12, y + (Math.random() - 0.5) * 16, Math.cos(a) * sp * (dir || 1) * (Math.random() < 0.3 ? -0.4 : 1), Math.sin(a) * sp, 1.4, 1.2 + Math.random() * 3.2, INK); /* [inkfx] no accent dots */ }
  }
  sparks(x, y, n) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, sp = 120 + Math.random() * 220; this.spawn(SPARK, x, y, Math.cos(a) * sp, Math.sin(a) * sp, 0.22 + Math.random() * 0.12, 6 + Math.random() * 6, INK, a); } }
  ring(x, y, big = 1) { this.arcs.push({ ring: 1, x, y, r: 16 * big, t: 0, life: 0.45 * big, col: INK, w: 4 }); }
  dissolveAt(x, y, acc, n, up) {
    for (let i = 0; i < n; i++) {
      const hy = y - Math.random() * 100;
      if (Math.random() < 0.45) this.spawn(PETAL, x + (Math.random() - 0.5) * 30, hy, (Math.random() - 0.2) * 60, -20 - Math.random() * 40, 2.5 + Math.random() * 2, 2.4 + Math.random() * 2, acc);
      else this.spawn(MOTE, x + (Math.random() - 0.5) * 34, hy, (Math.random() - 0.3) * 40, -12 - Math.random() * (up ? 50 : 30), 1.6 + Math.random() * 1.6, 2 + Math.random() * 3.5, INK);
    }
  }

  // ---------- world objects ----------
  drawInteractables(g, s, mode) { // shrines, haiku stones and hidden charms are drawn by world.js; here the fox and what it carries
    const C = CHAPTERS[this.ch], t = this.time, fx = s.fox; void mode; if (!fx || fx.st === 'gone' || (s.arena && s.foes.some((f) => f.st !== 'dead'))) return; // it does not stay to watch a fight
    this.drawFox(g, fx, C);
    if (fx.charm) { const e = s.ev[fx.ev], x = e.path[e.path.length - 1] + 26, y = -groundH(this.ch, x); g.globalAlpha = 0.85 + Math.sin(t * 3) * 0.1; g.fillStyle = C.accent; g.beginPath(); g.ellipse(x, y - 20, 4, 6, 0, 0, 6.3); g.fill(); g.strokeStyle = INK; g.lineWidth = 1; g.stroke(); g.globalAlpha = 1; }
  }
  drawFox(g, fx, C) {
    const x = lerp(fx.ox ?? fx.x, fx.x, this.alpha), y = -groundH(this.ch, x); void C;
    if (this.world) { this.world.fox(g, this, x, y, fx); this.worldTransform(g, 1); }
  }
  figFor(id) { let f = this.figs.get(id); if (!f) { f = newFig(); this.figs.set(id, f); } return f; }
  slope(x) { return Math.atan2(groundH(this.ch, x - 26) - groundH(this.ch, x + 26), 52); }
  // the contact shade: a breath of thinned ink where he stands, lying along the ground. Never a blot
  shadow(g, x, w, lift = 0, a = 1) { if (!SOFT) return; const k = 1 / (1 + lift * 0.03); g.save(); g.translate(x, -groundH(this.ch, x) + 1.4); g.rotate(this.slope(x)); g.globalAlpha = 0.3 * k * a; g.drawImage(SOFT, -w * 1.15, -3.4, w * 2.3, 6.8); g.restore(); g.globalAlpha = 1; }
  // he stands as the ground lies: most of the slope goes into his body, about the foot that is on it. off: how far he is off the ground
  stand(g, fig, who, sel, x, y, face, al = 1, off = 0) {
    fig.dt = this.reduced ? null : this.hitstop > 0 ? 0 : this.fdt || 0;
    const k = clamp(1 - off / 26, 0, 1), to = clamp(this.slope(x) * 0.72, -0.2, 0.2) * k; fig.lean = fig.lean == null ? to : fig.lean + (to - fig.lean) * (1 - Math.exp(-(this.fdt || 0) * 15)); const a = Math.abs(fig.lean) < 0.004 ? 0 : fig.lean; if (!a) return show(this.cast, g, fig, who, sel, x, y, face, al);
    g.save(); g.translate(x, y); g.rotate(a); g.translate(-x, -y); const G = show(this.cast, g, fig, who, sel, x, y, face, al); g.restore(); if (fig.shown) fig.shown.lean = a;
    if (G && !G.lean) { G.lean = a; const c = Math.cos(a), n = Math.sin(a); for (const q of [G.tip, G.G, G.Hd, G.N]) { const X = q[0] - x, Y = q[1] - y; q[0] = x + X * c - Y * n; q[1] = y + X * n + Y * c; } } return G;
  }
  again(g, F, al) { const a = F.lean || 0; if (a) { g.save(); g.translate(F[2], F[3]); g.rotate(a); g.translate(-F[2], -F[3]); } drawFrame(g, F[0], F[1], F[2], F[3], F[4], al, F[5], F.ft || 0, F.W); if (a) g.restore(); } // a drawing shown before, as it stood
  // each foot that comes down leaves a touch of the brush on the line; the foot data says when (a new planted foot), or the round of the stride does
  tread(fig, x, face, sel, w = 1) {
    if (!sel || sel.u == null) { fig.pl = null; fig.tph = null; return; } let hit = 0, X = x; const P = fig.plant, ph = Math.floor((fig.gp + 0.1) * 2);
    if (P) { if (fig.pl !== P && (!fig.pl || Math.abs(fig.pl.wx - P.wx) > 12)) { hit = 1; X = P.wx; } fig.pl = P; } else if (fig.lastGeo || fig.geo) { if (fig.tph != null && ph !== fig.tph && !(((fig.last || {}).c || {}).feet)) { hit = 1; X = x + face * 13; } }
    fig.tph = ph; if (hit && this.fx) this.fx.touch(X, -groundH(this.ch, X), face, w); if (hit && fig === this.pfig && this.onFoot) this.onFoot(X);
  }
  drawEntities(g, s, dt, mode) {
    this.lastFigs.length = 0; this.cast.tick++;
    const C = CHAPTERS[this.ch], acc = C.accent, a = this.alpha, t = this.time, p = s.p, px = lerp(p.ox, p.x, a), py = -groundH(this.ch, px) - lerp(p.oy, p.y, a), held = this.hitstop > 0;
    // two men are two shapes: however close the blades bring them, the picture keeps a sword's length of paper between (rules untouched)
    const go = held ? 0 : dt; let best = null, bd = 1e9; for (const f of s.foes) { if (f.st === 'dead' || f.st === 'enter' || f.st === 'lesson') continue; const q = Math.abs(f.x - p.x); if (q < bd) { bd = q; best = f; } }
    const loose = p.st === 'dodge' || p.st === 'dead' || !best, gapN = loose ? 0 : Math.max(0, 152 - bd), wayN = best ? Math.sign(best.x - p.x) || p.face : 0; 
    // (the rules may set him a hand's breadth aside in one step, when two bodies touch: the drawing takes a moment over it)
    if (this.sepP == null) this.sepP = this.sepV = 0; if (this.lastP && go > 0) { const d = px - this.lastP.x, m = p.vx * go * 1.3, off = d - clamp(d, Math.min(0, m), Math.max(0, m)); if (Math.abs(off) > 1.2 && Math.abs(off) < 30) this.sepP -= off; }
    if (go > 0) spring(this, 'sepP', 'sepV', -wayN * gapN * 0.5, 0.12, go);
    // the ink of a cut lies on the paper behind both men, never across them
    for (let i = this.slashes.length - 1; i >= 0; i--) { const S = this.slashes[i]; if (!drawSlash(g, S, held ? 0 : dt, S.hf)) this.slashes.splice(i, 1); }
    for (const f of s.foes) {
      if (f.st === 'dead') continue; const fig = this.figFor(f.id), who = f.boss || f.type; if (!fig.kit) fig.kit = this.cast.kit(who); fig.t += dt; if (!held) fig.kick = (fig.kick || 0) * Math.exp(-dt * 10); // (a blow throws him back, time stops there, and only then does he recover)
      const dN = f.x - p.x, gN = loose || f.st === 'enter' || f.st === 'lesson' ? 0 : Math.max(0, 152 - Math.abs(dN)); if (fig.sep == null) fig.sep = fig.sepV = 0; if (go > 0) spring(fig, 'sep', 'sepV', (Math.sign(dN) || p.face) * gN * 0.5, 0.12, go);
      const fx = lerp(f.ox, f.x, a) + fig.sep + fig.kick, fy = -groundH(this.ch, fx);
      const jit = held && (f.st === 'stun' || f.st === 'stagger' || f.st === 'opened') && !this.reduced ? ((this.hitstop | 0) % 2 ? 2.2 : -2.2) * Math.min(1, this.hitstop / 2.5) : 0; // struck: the drawing itself shudders, and is still again when time goes on
      if (!held || !fig.sel) fig.sel = chooseFoe(this.cast, f, who, fig, dt, (DIFF[s.diff].rec || 1) * (f.boss ? COMBAT.bossRec[f.phase - 1] : COMBAT.foeRec));
      // his blow, too, is held on its longest drawing while time stands still
      if (held && f.st === 'act' && fig.sel.i != null) { const Q = this.cast.get(who, fig.sel.n), S3 = Q && Q.seg3; if (S3) fig.sel = { n: fig.sel.n, i: Math.max(fig.sel.i, S3[0] + Math.floor(S3[1] * 0.45)) }; }
      this.shadow(g, fx, who === 'brute' || who === 'hyoe' || who === 'gonroku' ? 34 : 26);
      const strike = f.st === 'act' && f.atk !== 'shoot'; const geo = this.stand(g, fig, who, fig.sel, fx + jit, fy, f.face); if (!geo) continue; fig.lastGeo = geo; this.lastFigs.push(fig.shown);
      if (f.shield) { fig.shield = 1; const push = f.st === 'act' && f.atk === 'bash' ? 26 : f.st === 'block' ? -5 : 0, up = (f.guard || 0) >= 0.6 || f.st === 'block' || push; drawShield(g, geo.Hd[0] + f.face * (up ? 25 + push : 15), fy - (up ? 3 : 1), up ? 0.03 : 0.16, f.face); }
      if (strike && geo.c.name === fig.sel.n && fig.slFor !== f.atk + s.tick % 1) { if (!fig.sl) { const S3 = geo.c.seg3; if (S3) { fig.sl = newSlash(geo.c, Math.max(0, S3[0] - 1), Math.min(geo.c.n - 1, S3[0] + Math.max(2, Math.floor(S3[1] * 0.45))), fx, fy, f.face, { foe: 1, big: f.boss ? 1 : 0, size: sizeOf(who), dry: f.boss ? 0.17 : 0.12, w: f.boss ? 1.4 : 1, len: 1.03 }); this.slashes.push(fig.sl); } } }
      if (fig.sl) { if (strike) { fig.sl.x = fx; fig.sl.y = fy; fig.sl.hf = geo.i; } else { fig.sl.hf = null; fig.sl = null; } }
      if (f.boss === 'gonroku' && f.st === 'act' && f.atk === 'lunge' && !fig.slammed && f.stt > 0.06) { fig.slammed = true; this.crack(fx + f.face * 78, -groundH(this.ch, fx + f.face * 78), f.face); this.shake = Math.max(this.shake, 0.6); }
      if (f.st !== 'act') fig.slammed = false;
      if (!held) this.tread(fig, fx, f.face, fig.sel, who === 'brute' || who === 'hyoe' ? 1.5 : 1);
      if (fig.tell && (f.st === 'wind' || f.st === 'act')) this.drawTell(g, fig.tell, f.atk === 'shoot' ? [geo.Hd[0] + f.face * 40, geo.Hd[1] + 8] : geo.tip, geo.Hd, f.face);
    }
    if (s.so && s.so.st !== 'cut') this.drawStandoffOpp(g, s, dt);
    this.drawArrows(g, s, a, acc); this.drawSquall(g, dt);
    // the ronin
    const fig = this.pfig; fig.t += dt; if (!held) fig.kick = (fig.kick || 0) * Math.exp(-dt * 10);
    const hold = held || (this.zan > 0 && (p.st === 'slash' || p.st === 'heavy' || p.st === 'counter') && fig.sel && p.stt > 0.16);
    if (!hold || !fig.sel) fig.sel = chooseRonin(this, s, p, fig, dt, mode);
    // the blow lands on its longest drawing, and time stops there
    const Ah = held && (p.st === 'slash' ? (ARMS[p.arm] || ARMS.sword).slash[p.combo || 0] : p.st === 'heavy' ? (ARMS[p.arm] || ARMS.sword).heavy : p.st === 'counter' ? (ARMS[p.arm] || ARMS.sword).counter : null); if (Ah && fig.st === p.st && fig.sel.t >= Ah.wind - 0.02 && fig.sel.t < Ah.wind + Ah.act * 0.42) { fig.sel = { n: fig.sel.n, t: Ah.wind + Ah.act * 0.42 }; fig.far = { k: p.cid + p.st + (p.combo || 0), t: fig.sel.t }; }
    if (fig.far && fig.far.k === p.cid + p.st + (p.combo || 0) && fig.sel.t < fig.far.t) fig.sel = { n: fig.sel.n, t: fig.far.t }; // (and never steps back from it)
    if (p.st === 'dodge' && p.stt > 0.05 && p.stt < 0.36 && Math.random() < (this.reduced ? 0.3 : 0.9)) { const gx = px - p.dodgeDir * 22; if (C.key === 'snow') this.spawn(SNOW, gx, -groundH(this.ch, gx) - 3, -p.dodgeDir * 80, -60 - Math.random() * 40, 1.2, 1.6, '#f4f1ea'); if (C.key === 'castle') this.spawn(PETAL, gx, -groundH(this.ch, gx) - 4, -p.dodgeDir * 60, -40, 2, 2.4, acc); }
    if (Math.abs(p.vx) > 200 && p.st === 'move') { const ph = Math.floor((fig.gp + 0.1) * 2); if (fig.lastStep != null && ph !== fig.lastStep && !this.reduced) { const x2 = px + p.face * 8, y2 = -groundH(this.ch, x2) - 2; if (C.key === 'castle') this.spawn(PETAL, x2, y2 - 4, -p.face * 60, -30, 1.2, 4, acc); if (C.key === 'snow') this.spawn(SNOW, x2, y2, -p.face * 50, -40, 1, 1.6, '#f4f1ea'); } fig.lastStep = ph; } else fig.lastStep = null;
    this.lastP = { x: px }; this.shadow(g, px + this.sepP, 24, p.y); const face = fig.face || p.face, dx = px + fig.kick + this.sepP;
    // a dodge leaves his own wet print on the air
    const GH = fig.ghosts; if (((p.st === 'dodge' && !p.tired) || p.st === 'counter' || (p.st === 'iai' && s.so && s.so.t < 0.14)) && fig.shown && !this.reduced) { if (!GH.length || Math.abs(GH[GH.length - 1][2] - px) > 54) { { const q = [...fig.shown, 1]; q.lean = fig.shown.lean; q.ft = fig.shown.ft; q.W = fig.shown.W; GH.push(q); } if (GH.length > 2) GH.shift(); } } for (let i = GH.length - 1; i >= 0; i--) { const q = GH[i]; q[6] -= dt * 5.2; if (q[6] <= 0 || q[0].st !== 3) { GH.splice(i, 1); continue; } this.again(g, q, q[6] * 0.2); }
    if (this.armWarm !== p.arm) { this.armWarm = p.arm; const w = ARMS[p.arm].fig; if (w) { const W = this.cast.pack(w); for (const k of ['guardidle', 'stalk', 'runsword', 'slash1', 'slash2', 'slash3', 'heavy', 'guardin', 'guard', 'block', 'parry', 'dodge', 'dash', 'jump', 'land', 'hit', 'airslash', 'counter']) W.warm(k); } }
    const geo = this.stand(g, fig, roninSet(this.cast, s, p, fig.sel), fig.sel, dx, py, face, 1, lerp(p.oy, p.y, a)); if (geo) { fig.lastGeoP = geo; this.lastFigs.push(fig.shown); }
    // his cut
    const AW = ARMS[p.arm] || ARMS.sword, A = p.st === 'slash' ? AW.slash[p.combo || 0] : p.st === 'heavy' ? AW.heavy : p.st === 'counter' ? AW.counter : null, key = A ? p.cid + ':' + p.st + (p.combo || 0) : '';
    if (geo && A && fig.st === p.st /* (time may be held on the last blow while he already cuts: until his drawing follows, there is no arc to ink) */ && geo.c.st === 3 && fig.sel && geo.c.name === fig.sel.n && !fig.home && p.stt >= A.wind - 0.02 && p.stt < A.wind + A.act + 0.05) { if (fig.slKey !== key) { fig.slKey = key; const c = geo.c, i0 = Math.max(0, this.fr(c, A.wind) - 1), i1 = this.fr(c, A.wind + A.act * 0.42 + 0.01), big = p.st !== 'slash'; fig.sl = newSlash(c, i0, Math.max(i1, i0 + 2), dx, py, face, { w: big ? 1.5 : p.combo === 2 ? 1.2 : 1, len: 1.03, dry: big ? 0.17 : 0.12 }); this.slashes.push(fig.sl); } if (fig.sl) { fig.sl.x = dx; fig.sl.y = py; fig.sl.hf = geo.i; } }
    else if (fig.sl) { fig.sl.hf = null; if (geo) { const [q0, q1] = slashEnd(fig.sl, fig.sl.len), ex = q1[0] - q0[0], ey = q1[1] - q0[1], l = Math.hypot(ex, ey) || 1; for (let j = 0; j < (fig.sl.w > 1.4 ? 6 : 3); j++) this.spawn(DROP, q1[0], q1[1], ex / l * (140 + Math.random() * 300) + (Math.random() - 0.5) * 90, ey / l * (140 + Math.random() * 220) - 40 - Math.random() * 60, 1.4, 0.7 + Math.random() * 2, INK); } fig.sl = null; }
    if (fig.pfx && geo) fig.crossPt = [(geo.tip[0] + geo.G[0]) / 2, (geo.tip[1] + geo.G[1]) / 2]; else fig.crossPt = null;
    if (!held && p.y < 2) this.tread(fig, dx, face, fig.sel);
  }
  fr(c, t) { let i = 0; while (i < c.n - 1 && c.T[i + 1] <= t) i++; return i; }
  drawArrows(g, s, a, acc) {
    for (const ar of s.arrows) {
      const w = ar.ref || ar.wild || ar.stuck ? 0 : Math.max(0, 1 - ar.t / 0.4), low = 17 * w * w; // drawn from the hand on the bow (he looses from a low stance), and on the fight's own line well before it arrives
      const x = lerp(ar.ox ?? ar.x, ar.x, a), y = -groundH(this.ch, x) - ar.y + low, d = Math.sign(ar.vx) || 1, fly = !ar.wild && !ar.stuck, L = 44;
      const al = ar.stuck ? clamp((7 - ar.stuck) / 1.2, 0, 1) : 1, an = ar.stuck ? (ar.lay ??= Math.PI / 2 - d * (0.45 + Math.random() * 0.5)) : ar.wild ? (ar.spin || 0) * d : Math.atan2(-(ar.vy || 0) - 85 * w, ar.vx);
      g.save(); g.globalAlpha = al; g.translate(x, y); g.rotate(an); g.lineCap = 'round'; g.strokeStyle = INK; g.fillStyle = INK; g.lineWidth = 2.1; g.beginPath(); g.moveTo(-L, 0); g.lineTo(ar.stuck ? -3 : 0, 0); g.stroke();
      if (!ar.stuck) { g.beginPath(); g.moveTo(8, 0); g.lineTo(-3, -3.4); g.lineTo(-3, 3.4); g.fill(); }
      g.lineWidth = 1.5; g.strokeStyle = ar.ref ? RED : INK; g.beginPath(); for (let k = 0; k < 4; k++) { g.moveTo(-L + k * 3.4, 0); g.lineTo(-L - 4 + k * 3.4, -4.4); g.moveTo(-L + k * 3.4, 0); g.lineTo(-L - 4 + k * 3.4, 4.4); } g.stroke(); g.restore();
    }
    g.globalAlpha = 1;
  }
  // the wind he calls in a fight: one thin dry crescent each way, painted once, that runs out from him and is gone. The leaves and the men it moves say the rest
  drawSquall(g, dt) {
    const q = this.squall; if (!q) return; q.t += dt; const u = q.t / 0.5; if (u >= 1) { this.squall = null; return; }
    if (!this.squallC) { const c = this.squallC = makeCanvas(160, 400), k = c.getContext('2d'); k.scale(2, 2); const P = (o, a, b) => Array.from({ length: 15 }, (_, i) => { const v = lerp(a, b, i / 14), e = 2 * v - 1; return [66 - o - 46 * e * e * (0.8 + 0.2 * e), 192 - 184 * v, 0.25 + 0.75 * Math.sin(Math.PI * clamp(v * 0.9 + 0.05, 0, 1))]; });
      stroke(k, P(0, 0, 1), { w: 9, alpha: 0.9, dry: 0.6, bristles: 15, seed: 41, edge: 0.15, taper: [0.3, 0.45], tip: 0.05, color: INK }); stroke(k, P(13, 0.2, 0.82), { w: 3, alpha: 0.55, dry: 0.75, bristles: 5, seed: 47, edge: 0, taper: [0.3, 0.5], tip: 0.05, color: INK }); }
    const r = 46 + 560 * (1 - Math.pow(1 - u, 1.7)), gy = -groundH(this.ch, q.x), h = 1 + 0.25 * u; g.globalAlpha = 0.85 * Math.pow(1 - u, 1.2);
    for (const d of [-1, 1]) { g.save(); g.translate(q.x + d * r, gy + 4); g.scale(d * h, h); g.drawImage(this.squallC, -66, -196, 80, 200); g.restore(); }
    g.globalAlpha = 1;
  }
  // One small star at the point of his weapon, on the beat to answer. White: steel, a blade can meet it. Solid ink: too heavy,
  // be somewhere else. What kind of blow it is, his body says. The mark stays off his face and body, and goes as the blow lands.
  drawTell(g, tell, tip, head, face) {
    const age = Math.max(0, this.simT - tell.t0), L = tell.lead || 0.42; // the fight's own clock: it holds its breath when a blow stops time
    const fade = tell.aim ? 1 : clamp(1 - (age - L + 0.02) / 0.08, 0, 1); if (fade <= 0) return;
    const k = clamp(age / 0.08, 0, 1); if (this.drawEdgeMark(g, head[0], head[1] + 30, k * fade) || tell.aim) return;
    let x = tip[0], y = tip[1]; if (Math.abs(x - head[0]) < 26 && y > head[1] - 18) x = head[0] + face * 40;
    const r = 8.5 * (0.5 + 0.5 * k); g.globalAlpha = fade; g.beginPath();
    for (let i = 0; i < 8; i++) { const q = i % 2 ? r * 0.24 : r, an = (i / 8) * Math.PI * 2 - Math.PI / 2; g.lineTo(x + Math.cos(an) * q, y + Math.sin(an) * q); } g.closePath();
    g.lineJoin = 'round'; g.strokeStyle = tell.red ? '#fffaf0' : INK; g.lineWidth = 1.8; g.stroke(); g.fillStyle = tell.red ? INK : '#fffaf0'; g.fill(); g.globalAlpha = 1;
  }
  // nobody strikes from outside the picture unannounced: one short stroke of ink at the edge, on his side and at his height
  drawEdgeMark(g, x, y, a) {
    const v = this.v, K = v.k * v.zoom, sx = v.W / 2 + (x - v.camX) * K; if (sx > 0 && sx < v.W) return false;
    const d = sx <= 0 ? -1 : 1, X = d < 0 ? 0 : v.W, Y = clamp(v.cy + (100 + y - v.camY) * K, v.H * 0.2, v.H * 0.8), u = v.k * (this.portrait ? 0.8 : 1);
    g.save(); g.setTransform(1, 0, 0, 1, 0, 0); ribbon(g, [X - d * 30 * u, Y, X - d * 14 * u, Y, X + d * 4 * u, Y], (q) => (1 + 13 * q) * u, INK, 0.9 * a, 0); g.restore(); g.globalAlpha = 1; return true;
  }
  drawStandoffOpp(g, s, dt) {
    const so = s.so, fig = this.ofig, x = lerp(so.oppOX, so.oppX, this.alpha), y = -groundH(this.ch, x), pose = standoffPose(so); fig.t += dt;
    if (this.hitstop <= 0 || !fig.sel) fig.sel = chooseDuel(this.cast, so, so.type, fig, dt);
    this.shadow(g, x, 24); const geo = this.stand(g, fig, so.type, fig.sel, x, y, -1); if (!geo) return; this.lastFigs.push(fig.shown);
    if (pose === 'feint' && fig.flick && this.time - fig.flick < 0.3) { const k = clamp(1 - (this.time - fig.flick) / 0.3, 0, 1); dryLine(g, geo.Hd[0] + 2, geo.Hd[1] - 20, geo.Hd[0] - 12, geo.Hd[1] - 34, 3, 0.8 * k); }
  }
  drawArcs(g, dt) {
    for (let i = this.arcs.length - 1; i >= 0; i--) {
      const A = this.arcs[i]; A.t += dt; const u = A.t / A.life; if (u >= 1) { this.arcs.splice(i, 1); continue; }
      if (A.ring) { g.globalAlpha = (1 - u) * 0.8; g.strokeStyle = A.col; g.lineWidth = A.w * (1 - u); g.beginPath(); g.arc(A.x, A.y, A.r + u * 40, 0, 6.3); g.stroke(); g.globalAlpha = 1; continue; }
      // the stroke appears fast, then dries from its tail: it thins and pales
      const grow = clamp(A.t / 0.06, 0, 1), dry = Math.pow(u, 1.4);
      const a0 = A.a0, a1 = lerp(A.a0, A.a1, grow), from = lerp(a0, a1, dry * 0.85), n = 16, pts = [];
      for (let j = 0; j <= n; j++) { const an = lerp(from, a1, j / n); pts.push(A.x + Math.cos(an) * A.r * A.face, A.y + Math.sin(an) * A.r * 0.9); }
      ribbon(g, pts, (q) => Math.sin(clamp(q, 0, 1) * Math.PI * 0.95 + 0.1) * A.w * (1 - dry * 0.8), A.col, 0.85 * (1 - u * 0.7), 0.5);
      // bristle streaks along the outer edge
      g.strokeStyle = A.col; g.lineWidth = 0.9; g.globalAlpha = 0.5 * (1 - u); g.setLineDash([10, 4, 3, 6]);
      g.beginPath(); for (let j = 0; j <= n; j++) { const an = lerp(from, a1, j / n), rr = A.r + A.w * 0.4; j ? g.lineTo(A.x + Math.cos(an) * rr * A.face, A.y + Math.sin(an) * rr * 0.9) : g.moveTo(A.x + Math.cos(an) * rr * A.face, A.y + Math.sin(an) * rr * 0.9); } g.stroke();
      g.setLineDash([]); g.globalAlpha = 1;
    }
  }
  drawDecals(g, dt) {
    for (let i = this.decals.length - 1; i >= 0; i--) { const d = this.decals[i]; d.t += dt; const a = clamp(1 - (d.t - 5) / 3, 0, 1) * d.a; if (a <= 0) { this.decals.splice(i, 1); continue; } g.globalAlpha = a; g.fillStyle = d.col; g.beginPath(); g.ellipse(d.x, d.y, d.r * 1.8, d.r * 0.55, 0, 0, 6.3); g.fill(); }
    g.globalAlpha = 1;
  }
  stepParticles(g, s, dt, wind, mode) {
    const v = this.v, C = CHAPTERS[this.ch], key = C.key, acc = C.accent, t = this.time;
    g.lineCap = 'round';
    for (const p of this.parts) {
      if (!p.on) continue;
      p.t += dt; if (p.t > p.life) { p.on = 0; continue; }
      const u = p.t / p.life, fade = Math.min(1, u * 6) * (1 - Math.pow(u, 3));
      switch (p.on) {
        case LEAF: case PETAL: {
          const wx = wind * (p.on === PETAL ? 120 : 90) + Math.sin(t * 1.7 + p.seed * 9) * 22;
          p.vx += (wx - p.vx) * dt * 1.5; p.vy += ((p.on === PETAL ? 18 : 26) + Math.sin(t * 2.3 + p.seed * 7) * 18 - p.vy) * dt * 2; p.rot += p.vr * dt;
          p.x += p.vx * dt; p.y += p.vy * dt;
          if (p.on === LEAF) { leaf(g, p.x, p.y, p.rot, p.size, p.size * 0.22, p.col, 0.75 * fade, 0.1); }
          else { g.globalAlpha = 0.8 * fade; g.fillStyle = p.col; g.beginPath(); g.ellipse(p.x, p.y, p.size, p.size * 0.55 * Math.abs(Math.cos(p.rot)) + 0.3, p.rot * 0.3, 0, 6.3); g.fill(); }
          break;
        }
        case DROP: {
          p.vy += 900 * dt; p.x += p.vx * dt; p.y += p.vy * dt; const gy = -groundH(this.ch, p.x);
          if (p.y >= gy) { p.on = 0; if (this.decals.length < 90) this.decals.push({ x: p.x, y: gy + 1 + Math.random() * 3, r: p.size * (0.8 + Math.random()), a: 0.6, col: INK, t: 0 }); /* [inkfx] ink only */ break; }
          drop(g, p.x, p.y, p.size, p.col, 0.9);
          break;
        }
        case MOTE: {
          // a fleck of ink thrown off the brush: small, dark, gone before it can turn grey
          p.vx += (wind * 60 - p.vx) * dt * 1.6; p.x += p.vx * dt; p.y += p.vy * dt; const r = p.size * 0.42 * (1 - u); if (r < 0.2) break; g.globalAlpha = 0.75; g.fillStyle = p.col; g.beginPath(); g.ellipse(p.x, p.y, r * 1.7, r * 0.8, Math.atan2(p.vy, p.vx || 0.001), 0, 6.3); g.fill(); break;
        }
        case SMOKE: { p.vx += (wind * 18 - p.vx) * dt; p.x += p.vx * dt + Math.sin(t * 2 + p.seed * 9) * 0.3; p.y += p.vy * dt; g.globalAlpha = 0.34 * Math.min(1, u * 5) * (1 - u); g.strokeStyle = INK; g.lineWidth = 0.7 + p.size * 0.09; g.beginPath(); /* incense: a thin thread that wavers more the higher it climbs */ for (let i = 0; i < 9; i++) { const q = i / 8, X = p.x + Math.sin(t * 1.5 + p.seed * 6 - q * 4.2) * q * (5 + 9 * u), Y = p.y - q * (26 + 46 * u); if (i) g.lineTo(X, Y); else g.moveTo(X, Y); } g.stroke(); break; }
        case SNOW: { const wx = wind * 140 + Math.sin(t * 1.3 + p.seed * 11) * 16; p.vx += (wx - p.vx) * dt * 2; p.x += p.vx * dt; p.y += p.vy * dt; if (p.y > -groundH(this.ch, p.x) + 30) { p.on = 0; break; } g.globalAlpha = 0.85 * fade; g.fillStyle = p.col; g.beginPath(); g.arc(p.x, p.y, p.size, 0, 6.3); g.fill(); break; }
        case GOLD: { p.x += (wind * 20 + Math.sin(t + p.seed * 8) * 8) * dt; p.y += (p.vy + Math.sin(t * 1.4 + p.seed * 6) * 6) * dt; g.globalAlpha = (0.3 + 0.5 * Math.abs(Math.sin(t * 3 + p.seed * 20))) * fade; g.fillStyle = p.col; g.beginPath(); g.arc(p.x, p.y, p.size, 0, 6.3); g.fill(); break; }
        case MIST: { p.x += wind * 30 * dt; const gr = g.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.size); gr.addColorStop(0, rgba(p.col, 0.4 * fade)); gr.addColorStop(1, rgba(p.col, 0)); g.globalAlpha = 1; g.fillStyle = gr; g.fillRect(p.x - p.size, p.y - p.size, p.size * 2, p.size * 2); break; }
        case SPARK: { p.x += p.vx * dt; p.y += p.vy * dt; { const q = Math.exp(-dt * 6.3); p.vx *= q; p.vy *= q; } const l = p.size * (1 - u); g.globalAlpha = 1 - u; g.strokeStyle = INK; g.lineWidth = 2.6; g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(p.x - Math.cos(p.rot) * l, p.y - Math.sin(p.rot) * l); g.stroke(); g.strokeStyle = '#fffaf0'; g.lineWidth = 1.2; g.stroke(); break; }
        case GUST: {
          const dx = p.tx - p.x, dy = p.ty - p.y, d = Math.hypot(dx, dy) || 1;
          const sp = 420 + p.seed * 160; p.vx += ((dx / d) * sp - p.vx) * dt * 2.4; p.vy += ((dy / d) * sp * 0.6 + Math.sin(t * 6 + p.seed * 9) * 60 - p.vy) * dt * 2.4;
          p.x += p.vx * dt; p.y += p.vy * dt; p.rot += 8 * dt; if (d < 40) p.t = Math.max(p.t, p.life - 0.3);
          leaf(g, p.x, p.y, Math.atan2(p.vy, p.vx), p.size, p.size * 0.22, p.col, 0.85 * fade, 0.1);
          break;
        }
      }
    }
    g.globalAlpha = 1;
  }

  // ---------- overlays ----------
  drawHurt(g, t) {
    const { W, H } = this.v, a = clamp(t / 0.6, 0, 1) * (this.reduced ? 0.2 : 0.3);
    const gr = g.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.3, W / 2, H / 2, Math.hypot(W, H) * 0.6);
    gr.addColorStop(0, rgba(INK, 0)); gr.addColorStop(1, rgba(INK, a)); g.fillStyle = gr; g.fillRect(0, 0, W, H);
  }
  drawLetterbox(g, a) {
    const { W, H } = this.v, h = H * 0.1 * a;
    g.fillStyle = '#16130f'; g.globalAlpha = 1; g.fillRect(0, 0, W, h); g.fillRect(0, H - h, W, h);
    // a thin worn edge, like the mounting silk of a scroll
    g.globalAlpha = 0.5 * a; g.fillStyle = CHAPTERS[this.ch].paper; g.fillRect(0, h - 1.5 * this.dpr, W, 1 * this.dpr); g.fillRect(0, H - h + 0.5 * this.dpr, W, 1 * this.dpr); g.globalAlpha = 1;
  }
  drawCard(g, card) {
    // the chapter's kanji brushed large down the right side, the English small and italic beneath; it arrives as ink
    // blooming into wet paper (a soft spreading stain, the strokes sharpening as they dry), and leaves as a fade
    const { W, H } = this.v, C = CHAPTERS[card.ch], t = card.t, d = this.dpr;
    const a = clamp((t - 0.5) / 0.9, 0, 1) * clamp((5 - t) / 0.9, 0, 1); if (a <= 0) return;
    const size = Math.round(Math.min(H * 0.1, W * 0.1)), x = this.portrait ? W * 0.8 : H / d <= 500 ? W * 0.72 : W * 0.85, y0 = this.portrait ? Math.max(H * 0.17, 176 * d) : H * 0.17; /* upright: under the line of words, never through it */ // short landscape phones: clear of the touch pad
    const chars = [...C.jp], colH = chars.length * size * 1.08, cy = y0 + colH / 2 - size * 0.5;
    const wet = this.reduced ? 1 : clamp((t - 0.5) / 1.4, 0, 1), dry = 1 - Math.pow(1 - wet, 2);
    g.save();
    // a soft paper bloom behind the column so the brush reads on any sky; an ellipse, never a banner
    { const rx = size * 2.1, ry = colH * 0.5 + size * 2.2; g.translate(x, cy + size * 0.4); g.scale(1, ry / rx);
      const pg = g.createRadialGradient(0, 0, 0, 0, 0, rx); pg.addColorStop(0, rgba(C.paper, 0.5)); pg.addColorStop(0.4, rgba(C.paper, 0.32)); pg.addColorStop(0.75, rgba(C.paper, 0.1)); pg.addColorStop(1, rgba(C.paper, 0));
      g.globalAlpha = a * (this.scene.night ? 0.6 : 0.7); g.fillStyle = pg; g.fillRect(-rx, -rx, rx * 2, rx * 2); g.setTransform(1, 0, 0, 1, 0, 0); }
    // the ink bloom: a grey stain spreading out from the column as the ink lands, fading as it dries
    if (!this.reduced && wet < 1) { const rr = size * (0.6 + dry * 1.1); g.translate(x, cy); g.scale(1, (colH * 0.5 + size) / (size * 1.2));
      const ig = g.createRadialGradient(0, 0, 0, 0, 0, rr); ig.addColorStop(0, rgba(INK, 0.22)); ig.addColorStop(0.6, rgba(INK, 0.1)); ig.addColorStop(1, rgba(INK, 0));
      g.globalAlpha = a * (1 - wet); g.fillStyle = ig; g.fillRect(-rr, -rr, rr * 2, rr * 2); g.setTransform(1, 0, 0, 1, 0, 0); }
    g.globalAlpha = a; g.fillStyle = INK; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = `700 ${size}px ${JP}`; g.shadowColor = rgba(INK, 0.55); g.shadowBlur = size * (0.05 + (1 - dry) * 0.35);
    chars.forEach((c, i) => g.fillText(c, x, y0 + i * size * 1.08));
    g.shadowBlur = 0;
    // a small seal, then the English in quiet italic
    const sy = y0 + colH + size * 0.05; drawSeal(g, x, sy, size * 0.36, C.paper);
    const fs = Math.max(13 * d, Math.round(size * 0.22)); g.font = `italic ${fs}px ${SERIF}`;
    const sub = `${['One', 'Two', 'Three', 'Four', 'Five'][card.ch]}. ${C.en}`, tw = g.measureText(sub).width, ty = sy + size * 0.36 + fs * 1.3;
    const px2 = Math.min(x, W - tw / 2 - 14 * d);
    g.save(); g.translate(px2, ty); g.scale(1, (fs * 1.4) / (tw * 0.5 + fs * 2)); const r2 = tw * 0.5 + fs * 2, sg = g.createRadialGradient(0, 0, 0, 0, 0, r2);
    sg.addColorStop(0, rgba(C.paper, 0.85)); sg.addColorStop(0.6, rgba(C.paper, 0.7)); sg.addColorStop(1, rgba(C.paper, 0)); g.globalAlpha = a * 0.9; g.fillStyle = sg; g.fillRect(-r2, -r2, r2 * 2, r2 * 2); g.restore();
    g.fillStyle = INK; g.globalAlpha = a * 0.85; g.fillText(sub, px2, ty);
    g.restore();
  }
  // a small drawn gourd: two lobes, a waist tied with cord, a stopper. Full = washed in ochre, empty = a faint outline.
  gourd(g, cx, cy, u, fill, a) {
    const path = () => { g.beginPath(); g.arc(cx, cy + 2.4 * u, 4.1 * u, -1.05, Math.PI + 1.05, false); g.arc(cx, cy - 3.3 * u, 2.7 * u, Math.PI * 0.62, Math.PI * 2.38, false); g.closePath(); };
    g.save(); g.lineJoin = 'round'; g.lineCap = 'round';
    if (fill > 0) { path(); g.save(); g.clip(); g.globalAlpha = a * 0.85; g.fillStyle = '#a9773d'; const top = cy + 6.5 * u - fill * 13 * u; g.fillRect(cx - 5 * u, top, 10 * u, 14 * u);
      g.globalAlpha = a * 0.25; g.fillStyle = '#fff3d8'; g.beginPath(); g.arc(cx - 1.4 * u, cy + 1.2 * u, 1.2 * u, 0, 6.3); g.fill(); g.restore(); }
    path(); g.globalAlpha = a * (fill >= 1 ? 0.9 : 0.4); g.strokeStyle = INK; g.lineWidth = 1.05 * u; g.stroke();
    g.beginPath(); g.moveTo(cx - 1.1 * u, cy - 6.1 * u); g.lineTo(cx + 1.1 * u, cy - 6.3 * u); g.lineWidth = 1.6 * u; g.stroke();
    g.beginPath(); g.moveTo(cx - 2.2 * u, cy - 0.9 * u); g.quadraticCurveTo(cx, cy - 0.2 * u, cx + 2.2 * u, cy - 0.9 * u); g.lineWidth = 0.8 * u; g.globalAlpha = a * (fill >= 1 ? 0.8 : 0.3); g.strokeStyle = '#7a2a1c'; g.stroke();
    g.restore();
  }
  armIcon(g, arm, R, ink) {
    g.save(); g.rotate(-0.78);
    if (arm === 'split') { ribbon(g, [-R, 0, -R * 0.35, 0], () => R * 0.2, ink, 1, 0); g.fillStyle = ink; g.beginPath(); g.moveTo(-R * 0.32, -R * 0.2); g.lineTo(R * 0.8, -R * 0.34); g.lineTo(R, R * 0.1); g.lineTo(R * 0.7, R * 0.36); g.lineTo(-R * 0.32, R * 0.2); g.fill(); }
    else if (arm === 'spear') { ribbon(g, [-R * 1.05, 0, R * 0.55, 0], () => R * 0.13, ink, 1, 0); g.fillStyle = ink; g.beginPath(); g.moveTo(R * 1.1, 0); g.lineTo(R * 0.62, -R * 0.22); g.lineTo(R * 0.42, 0); g.lineTo(R * 0.62, R * 0.22); g.fill(); g.fillStyle = RED; g.fillRect(R * 0.28, -R * 0.14, R * 0.12, R * 0.28); }
    else if (arm === 'fans') { g.rotate(0.78 - Math.PI / 2); g.translate(-R * 0.55, 0); g.strokeStyle = ink; g.lineWidth = R * 0.08; for (let i = -3; i <= 3; i++) { g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(i * 0.34) * R * 1.25, Math.sin(i * 0.34) * R * 1.25); g.stroke(); } g.strokeStyle = RED; g.lineWidth = R * 0.24; g.beginPath(); g.arc(0, 0, R * 1.2, -1.06, 1.06); g.stroke(); }
    else { ribbon(g, [-R, R * 0.08, -R * 0.42, 0], () => R * 0.17, ink, 1, 0); g.fillStyle = ink; g.fillRect(-R * 0.42, -R * 0.24, R * 0.1, R * 0.48); ribbon(g, [-R * 0.3, 0, R * 0.4, -R * 0.02, R * 1.05, -R * 0.24], (v) => R * 0.15 * (1 - v * v * 0.85), ink, 1, 0); }
    g.restore();
  }
  drawHUD(g, s, ui) {
    // top left, nearly nothing: a row of short dry-brush ink dashes for health (a lost one cracks, blots, and leaves a
    // faint ghost), three small gourds for resolve. On the dark or red sky a soft paper bloom sits behind, never a box.
    const { W, H } = this.v, d = this.dpr * big(W / this.dpr, H / this.dpr), p = s.p, C = CHAPTERS[this.ch];
    if (ui.touch && ui.paused) return; // the menu needs the whole of a phone
    if (s.phase === 'narr' || s.phase === 'ending' || s.phase === 'credits' || s.phase === 'fin' || s.phase === 'haiku') return;
    const top = this.lb > 0.1 ? H * 0.1 * this.lb + 8 * d : 0;
    const x0 = Math.max(22, this.edge.l) * d, y0 = top + Math.max(18, this.edge.t) * d, u = 1.05 * d * (this.portrait ? 1.1 : 1), step = 23 * u;
    if (this.hudSim !== s) { this.hudSim = s; this.hudHp = Math.ceil(p.hp); this.hudLost = []; }
    const hp = Math.ceil(p.hp); // (the sim deals in whole strokes; this is only a safety net)
    if (hp < this.hudHp) for (let i = hp; i < this.hudHp; i++) this.hudLost[i] = this.time;
    if (hp > this.hudHp) for (let i = this.hudHp; i < hp; i++) this.hudLost[i] = 0;
    this.hudHp = hp;
    const dark = (this.scene.night ? 0.85 : 0) * (1 - this.red), hudInk = INK;
    if (dark > 0.05) { const bw = Math.max(p.hpMax * step, s.resMax * 15 * u) + 44 * d, bh = 84 * u, cx = x0 + bw / 2 - 24 * d, cy = y0 + 20 * u;
      g.save(); g.translate(cx, cy); g.scale(1, bh / bw); const gr = g.createRadialGradient(0, 0, 0, 0, 0, bw * 0.62);
      gr.addColorStop(0, rgba(C.paper, 0.8)); gr.addColorStop(0.4, rgba(C.paper, 0.62)); gr.addColorStop(0.75, rgba(C.paper, 0.22)); gr.addColorStop(1, rgba(C.paper, 0)); g.globalAlpha = dark; g.fillStyle = gr; g.fillRect(-bw, -bw, bw * 2, bw * 2); g.restore(); }
    if (this.world && this.world.W) { // a breath of paper under his marks: whatever grows there, they can be read
      const bw = Math.max(p.hpMax * step, s.resMax * 15 * u) + 90 * u; g.save(); g.beginPath(); g.rect(0, top ? top - 6 * d : 0, W, H); g.clip(); g.translate(x0 + bw * 0.34, y0 + 20 * u); g.scale(1, 66 * u / bw); const gr = g.createRadialGradient(0, 0, 0, 0, 0, bw * 0.95); gr.addColorStop(0, rgba(C.paper, 0.86)); gr.addColorStop(0.5, rgba(C.paper, 0.72)); gr.addColorStop(0.8, rgba(C.paper, 0.26)); gr.addColorStop(1, rgba(C.paper, 0)); g.globalAlpha = 1 - 0.9 * this.world.arenaK; g.fillStyle = gr; g.fillRect(-bw, -bw, bw * 2, bw * 2); g.restore(); }
    for (let i = 0; i < p.hpMax; i++) {
      const x = x0 + i * step, on = i < hp, yy = y0 + 10 * u + (i % 2 ? 0.5 : -0.4) * u, L = 18 * u;
      const prof = (q) => Math.pow(Math.sin(Math.PI * Math.min(1, q * 0.9 + 0.1)), 0.45);
      if (on) {
        ribbon(g, [x, yy + 0.8 * u, x + L * 0.35, yy - 0.2 * u, x + L * 0.7, yy + 0.3 * u, x + L, yy - 0.5 * u], (q) => 7.4 * u * prof(q), hudInk, 0.96, 0);
        // dry-brush: paper showing through where the bristles ran out
        g.globalAlpha = 0.55; g.strokeStyle = C.paper; g.lineWidth = 0.55 * u; g.lineCap = 'round'; g.beginPath();
        g.moveTo(x + (7 + i % 3) * u, yy - 1 * u); g.lineTo(x + L + 0.5 * u, yy - 1.3 * u); g.moveTo(x + (11 + i % 2 * 2) * u, yy + 1.2 * u); g.lineTo(x + L + 0.5 * u, yy + 1 * u); g.stroke(); g.globalAlpha = 1;
        continue;
      }
      const age = this.hudLost[i] ? this.time - this.hudLost[i] : 9, k = this.reduced ? 1 : clamp(age / 0.7, 0, 1), sep = (1 + 2 * k) * u;
      // cracked in two, the halves drifting a hair apart, and a blot soaking out where it broke
      const fa = 0.9 - 0.7 * k;
      ribbon(g, [x - sep * 0.3, yy + 0.8 * u, x + L * 0.25, yy + 0.1 * u, x + L * 0.45 - sep * 0.3, yy + 0.4 * u], (q) => 4.4 * u * prof(q), hudInk, fa, 0);
      ribbon(g, [x + L * 0.55 + sep * 0.3, yy + 0.2 * u - k * 0.6 * u, x + L * 0.8, yy - 0.2 * u, x + L + sep * 0.3, yy - 0.6 * u + k * 0.5 * u], (q) => 4.2 * u * prof(q), hudInk, fa, 0);
      const br = (2.2 + 3.2 * k) * u; g.globalAlpha = 0.14 + 0.36 * (1 - k); g.drawImage(SOFT, x + L * 0.5 - br, yy - br, br * 2, br * 2); g.globalAlpha = 1;
    }
    for (let i = 0; i < s.resMax; i++) {
      const cx = x0 + 5 * u + i * 15 * u, cy = y0 + 32 * u, on = i < p.res;
      const f = on ? 1 : i === p.res && p.resF > 0 ? p.resF : 0; this.gourd(g, cx, cy, u * 1.12, f, 1);
    }
    g.globalAlpha = 1;
    // what is in his hands, and whether the wind will answer yet
    { const ax = x0 + Math.max(p.hpMax * step, s.resMax * 15 * u) + 20 * u, ay = y0 + 20 * u, W2 = ARMS[p.arm] || ARMS.sword, pop = clamp(1 - (this.time - (this.swapT ?? -9)) / 0.35, 0, 1), R = (15 + 5 * pop) * u, wd = s.wind.cd > 0 ? 1 - s.wind.cd / (s.wind.cdMax || 3.2) : 1;
      g.save(); g.translate(ax, ay); g.lineCap = 'round'; g.strokeStyle = hudInk; g.globalAlpha = 0.16; g.lineWidth = 2.6 * u; g.beginPath(); g.arc(0, 0, R + 4 * u, 0, 6.3); g.stroke();
      g.globalAlpha = wd >= 1 ? 0.85 : 0.5; g.beginPath(); g.arc(0, 0, R + 4 * u, -1.9, -1.9 + 5.9 * wd); g.stroke();
      g.globalAlpha = 0.92; this.armIcon(g, p.arm, R * 0.92, hudInk); g.restore();
      if (s.arms.length > 1 && !ui.touch) { const lab = this.swapLabel && this.swapLabel(); g.globalAlpha = 0.8; g.fillStyle = hudInk; g.textAlign = 'left'; g.textBaseline = 'middle'; g.font = `italic ${Math.round(12.5 * u)}px ${SERIF}`; g.fillText(W2.short, ax + 26 * u, ay - (lab ? 6 : 0) * u); if (lab) { g.globalAlpha = 0.5; g.font = `${Math.round(9.5 * u)}px ${SERIF}`; g.fillText(lab, ax + 26 * u, ay + 8 * u); } } g.globalAlpha = 1; }
    // boss: his name small, and under it one long brush stroke that dries away from the right as he is hurt
    const boss = s.foes.find((f) => f.boss && f.st !== 'dead') || (s.arena && s.arena.boss ? s.foes.find((f) => f.boss) : null);
    if (boss && s.arena && s.arena.boss) {
      const B = BOSSES[boss.boss], bw = this.portrait ? W * 0.42 : Math.min(W * 0.42, 420 * d), bx = this.portrait ? W - bw - 22 * d : (W - bw) / 2, by = top + (this.portrait ? (ui.touch ? 78 : 36) : 32) * d; // (upright, under the pause)
      g.save();
      if (dark > 0.05 && this.red < 0.05) { const cx = bx + bw / 2, cy = by - 6 * d, rx = bw * 0.62; g.translate(cx, cy); g.scale(1, (44 * d) / rx); const gr = g.createRadialGradient(0, 0, 0, 0, 0, rx); gr.addColorStop(0, rgba(C.paper, 0.62)); gr.addColorStop(0.45, rgba(C.paper, 0.4)); gr.addColorStop(0.8, rgba(C.paper, 0.12)); gr.addColorStop(1, rgba(C.paper, 0)); g.globalAlpha = dark; g.fillStyle = gr; g.fillRect(-rx, -rx, rx * 2, rx * 2); g.setTransform(1, 0, 0, 1, 0, 0); }
      const fr = clamp(boss.hp / boss.hpMax, 0, 1);
      if (this.bossFr == null || this.bossFor !== boss) { this.bossFr = fr; this.bossFor = boss; }
      this.bossFr += (fr - this.bossFr) * Math.min(1, (this.reduced ? 1 : 0.06));
      // the ghost of the whole stroke, very faint, so the length he had is still legible
      ribbon(g, [bx, by, bx + bw / 2, by - 1 * d, bx + bw, by], (q) => 3 * d * Math.sin(Math.PI * Math.min(1, q * 0.95 + 0.03)), hudInk, 0.16, 0);
      // the drying stretch between what he had a moment ago and what he has now: thin broken bristle lines
      if (this.bossFr > fr + 0.002) { const xa = bx + bw * fr, xb = bx + bw * this.bossFr; g.strokeStyle = hudInk; g.lineCap = 'round';
        for (let j = 0; j < 4; j++) { g.globalAlpha = 0.35 - j * 0.06; g.lineWidth = (0.9 - j * 0.12) * d; g.beginPath(); const yy = by - 2 * d + j * 1.4 * d; g.moveTo(xa, yy); g.lineTo(xa + (xb - xa) * (1 - j * 0.18), yy - 0.4 * d); g.stroke(); } }
      if (fr > 0) { const xe = bx + bw * fr; ribbon(g, [bx, by + 0.5 * d, bx + bw * fr * 0.5, by - 1 * d, xe, by + 0.3 * d], (q) => (6.2 - q * 2.2) * d * Math.pow(Math.sin(Math.PI * Math.min(1, q * 0.55 + 0.06)), 0.4), hudInk, 0.88, 0.3);
        // the dry tail: bristles splitting at the end of the stroke
        g.strokeStyle = hudInk; g.lineCap = 'round'; for (let j = 0; j < 3; j++) { g.globalAlpha = 0.5 - j * 0.12; g.lineWidth = 0.8 * d; g.beginPath(); const yy = by - 1.8 * d + j * 1.8 * d; g.moveTo(xe - 6 * d, yy); g.lineTo(xe + (5 + j * 3) * d, yy + (j - 1) * 0.5 * d); g.stroke(); } }
      g.globalAlpha = 0.85; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.fillStyle = hudInk; { // his name in both hands, on one line; upright there is room for one, and it is the one everybody can read
        const f1 = `700 ${Math.round(13 * d)}px ${JP}`, f2 = (z) => `italic ${Math.round(z * d)}px ${SERIF}`; g.font = f1; const w1 = this.portrait ? 0 : g.measureText(B.jp).width + 12 * d; let z = this.portrait ? 14 : 15.5; g.font = f2(z); let w2 = g.measureText(B.name).width; if (w1 + w2 > bw) { z = Math.max(10.5, z * (bw - w1) / w2); g.font = f2(z); w2 = g.measureText(B.name).width; }
        const nx = bx + (bw - w1 - w2) / 2; g.textAlign = 'left'; g.fillText(B.name, nx + w1, by - 10 * d); if (w1) { g.font = f1; g.fillText(B.jp, nx, by - 10 * d); } }
      g.restore();
    }
  }
  // the one plate on screen: story and boss lines low, fight prompts smaller and lower still, the death line in the
  // middle, prompts by the thing. On a phone held upright the lines sit above the thumbs, never under them.
  drawPlate(g, P, ui) {
    const { W, H } = this.v, d = this.dpr, lab = ui.labels || {}, lbH = H * 0.1 * this.lb, small = P.kind === 'fight' || P.kind === 'prompt';
    let x = W / 2, y = H - lbH - (small ? (ui.touch || this.portrait ? 26 : 40) : 46) * d; if (this.lb > 0.3 && lbH > 30 * d) y = H - lbH * 0.5; // [inkfx] in a duel the line sits in the letterbox, clear of the fighters
    if (P.pos === 'mid') y = H * 0.5;
    else if (P.pos === 'near' && P.near) { const e = this.lastS && this.lastS.ev[P.near.ev]; if (e) { const ex = e.t === 'fox' ? e.path[e.path.length - 1] : e.x; x = this.worldToScreenX(ex); y = this.worldToScreenY(-groundH(this.ch, ex) - 92); } }
    if (ui.touch && P.pos !== 'near' && P.pos !== 'mid' && !(this.lb > 0.3 && lbH > 30 * d && !this.portrait)) y = this.portrait ? lbH + Math.max(small ? 120 : 96, this.edge.t + 68) * d : Math.max(84, this.edge.t + 70) * d; // (on its side: under his marks, over their heads, never between the thumbs. Upright under his marks too, however far a notch pushes them down)
    g.globalAlpha = P.alpha; this.plate(g, x, y, P.keys ? P.keys.map((k) => lab[k] ?? k).filter(Boolean).join(' / ') : P.label, P.text, { seal: !P.keys && !!P.label, small, big: small && !ui.touch && !this.portrait }); g.globalAlpha = 1;
  }
  worldToScreenX(x) { const v = this.v; return v.W / 2 + (x - v.camX) * v.k * v.zoom; }
  worldToScreenY(y) { const v = this.v; return v.cy + (y - v.camY + 100) * v.k * v.zoom; }
  plate(g, x, y, key, text, o = {}) {
    // plain italic words on a faint paper wash with soft ends; the speaker, when there is one, is a small red seal
    // with his kanji; a key is an italic letter with a short ink dash under it. No box, no border.
    const d = this.dpr, C = CHAPTERS[this.ch], W = this.v.W;
    let fs = Math.round((o.big ? 18 : o.small ? 14.5 : 16) * d); const kf = o.big ? 17 : 12.5; // on a laptop the key he must press reads from an arm's length
    g.save(); g.font = `italic ${fs}px ${SERIF}`; let tw = g.measureText(text).width;
    const sealH = 19 * d, chars = key && o.seal ? [...key] : null, sealW = chars ? chars.length * 12 * d + 8 * d : 0;
    g.font = `italic 600 ${Math.round(kf * d)}px ${SERIF}`; const kw = key ? (chars ? sealW + 12 * d : g.measureText(key).width + 14 * d) : 0;
    const room = W - (Math.max(22, this.edge.l) + Math.max(22, this.edge.r)) * d - kw - 30 * d; if (tw > room) { fs = Math.max(Math.round(12 * d), Math.floor(fs * room / tw)); g.font = `italic ${fs}px ${SERIF}`; tw = g.measureText(text).width; }
    const w = tw + kw + 30 * d, h = (o.big ? 36 : o.small ? 28 : 34) * d, x0 = Math.round(clamp(x - w / 2, Math.max(22, this.edge.l) * d, W - w - Math.max(22, this.edge.r) * d)), y0 = Math.round(y - h / 2);
    const inBox = this.lb > 0.3 && this.v.H * 0.1 * this.lb > 30 * d && y > this.v.H * 0.85, tight = this.lb > 0.3, ga = g.globalAlpha, cx = x0 + w / 2, cy = y0 + h / 2, rx = w / 2 + (tight ? 10 : 34) * d; // [inkfx] in a duel the wash hugs the words
    g.translate(cx, cy); g.scale(1, (h * (tight ? 0.8 : 1.25)) / rx); const gr = g.createRadialGradient(0, 0, 0, 0, 0, rx);
    gr.addColorStop(0, rgba(C.paper, 0.88)); gr.addColorStop(0.6, rgba(C.paper, 0.78)); gr.addColorStop(0.85, rgba(C.paper, 0.3)); gr.addColorStop(1, rgba(C.paper, 0));
    g.globalAlpha = ga; g.fillStyle = gr; if (!inBox) g.fillRect(-rx, -rx, rx * 2, rx * 2); g.setTransform(1, 0, 0, 1, 0, 0); // [inkfx] in the letterbox: no wash, pale words on the dark band
    g.textBaseline = 'middle'; g.textAlign = 'left'; const txt = inBox ? '#eadfcd' : INK; g.fillStyle = txt;
    if (chars) {
      const sx = x0 + 15 * d, sy = cy - sealH / 2; g.save(); g.translate(sx + sealW / 2, cy); g.rotate(-0.04); g.globalAlpha = ga * 0.86; g.fillStyle = RED;
      g.beginPath(); g.moveTo(-sealW / 2, -sealH / 2 + 1 * d); g.lineTo(sealW / 2 - 1 * d, -sealH / 2); g.lineTo(sealW / 2, sealH / 2 - 1 * d); g.lineTo(-sealW / 2 + 1 * d, sealH / 2); g.closePath(); g.fill();
      g.globalAlpha = ga * 0.95; g.fillStyle = C.paper; g.textAlign = 'center'; g.font = `700 ${Math.round(11.5 * d)}px ${JP}`; chars.forEach((c, i) => g.fillText(c, -sealW / 2 + 4 * d + 6 * d + i * 12 * d, 0.5 * d)); g.restore();
      g.fillStyle = txt; g.textAlign = 'left'; void sy;
    } else if (key) { g.globalAlpha = ga * 0.9; g.fillText(key, x0 + 15 * d, cy); ribbon(g, [x0 + 15 * d, cy + (kf * 0.68) * d, x0 + 15 * d + kw - 14 * d, cy + (kf * 0.72) * d], (u) => 2 * d * Math.sin(Math.PI * Math.min(1, u * 1.1 + 0.05)), txt, ga * 0.8, 0); g.fillStyle = txt; }
    g.globalAlpha = ga; g.font = `italic ${fs}px ${SERIF}`; g.fillText(text, x0 + 15 * d + kw, cy + 0.5 * d); // [inkfx] full-strength ink: readable on light paper
    g.restore();
  }


}

const HINT_OLD = {
  parry: { keys: ['parry'], text: 'Parry on the glint' }, dodge: { keys: ['dodge'], text: 'Red glint: dodge, it cannot be blocked' },
  riposte: { keys: ['slash'], text: 'He is open. Strike now' }, heavy: { keys: ['heavy'], text: 'A heavy cut breaks a guard' },
  focus: { keys: ['focus'], text: 'Hold to face him. Release when he draws' }, wind: { keys: ['wind'], text: 'Ask the wind the way' },
  bow: { keys: ['interact'], text: 'Bow at the shrine to rest' }, jump: { keys: ['up'], text: 'Jump a low sweep' },
};

export function drawSeal(g, x, y, s, paper) {
  g.save(); g.translate(x, y); g.rotate(-0.04);
  g.fillStyle = RED; g.globalAlpha = 0.9 * (g.globalAlpha || 1);
  g.beginPath(); g.rect(-s / 2, 0, s, s); g.fill();
  // worn edges and uneven pressure
  g.fillStyle = paper; for (let i = 0; i < 18; i++) { const a = (i * 2.399) % 6.28, r = s * 0.5; g.globalAlpha = 0.5; g.beginPath(); g.arc(Math.cos(a) * r * 0.98, s / 2 + Math.sin(a) * r * 0.98, s * 0.03 + (i % 3) * s * 0.012, 0, 6.3); g.fill(); }
  g.globalAlpha = 0.95; g.font = `700 ${Math.round(s * 0.78)}px ${JP}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = paper; g.fillText('風', 0, s * 0.53);
  g.restore();
}

