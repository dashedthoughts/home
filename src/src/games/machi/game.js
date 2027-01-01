// MACHI controller: owns the world, editor, walker, renderer, sim (train, cat, petals, time) and input.
import * as THREE from 'three';
import { makePace } from '../pace.js';
import { strong } from '../big.js';
import { on as isFull, subscribe as onFull } from '../../lib/fullscreen.js';
import { Renderer, QUALITY } from './render/engine.js';
import { envAt } from './render/env.js';
import { BLOCKS, ID, SOLID, SHAPE, PALETTE_ORDER, stairFor } from './core/blocks.js';
import { GY } from './core/gen.js';
import { TEMPLATES } from './core/starters.js';
import { sleepingBlock, wakeList, rehang, REGIONS } from './core/sleep.js';
import { OPENING, DRIFT, WAKE_VIEWS, END_STREET, END_WIDE, viewFor, clearView, askView, eyeOf } from './core/views.js';
import { Pad } from './pad.js';
import { Life } from './core/life.js';
import { Editor, rotateStamp, overlapsBox } from './core/editor.js';
import { Walker } from './core/walker.js';
import { encodeWorld, decodeWorld, parseImport } from './core/save.js';
import { buildStamps, letterStamp } from './core/stamps.js';
import { Audio } from './audio.js';
import { REQUESTS, RESIDENTS, progress, nextRequest, aboutNow } from './core/requests.js';

const LS = 'nc2:machi:';
export const lsGet = (k, d = null) => { try { const v = localStorage.getItem(LS + k); return v === null ? d : JSON.parse(v); } catch { return d; } };
export const lsSet = (k, v) => { try { localStorage.setItem(LS + k, JSON.stringify(v)); return true; } catch { return false; } };
const lsDel = (k) => { try { localStorage.removeItem(LS + k); } catch { /* blocked */ } };
const isTouchDevice = () => typeof window !== 'undefined' && (navigator.maxTouchPoints > 0 || 'ontouchstart' in window) && window.matchMedia && window.matchMedia('(pointer: coarse)').matches;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const TOOLS = ['place', 'remove', 'paint', 'pick', 'box', 'line', 'select', 'stamp'];
export const DEFAULT_HOTBAR = ['wood', 'plaster', 'rooftile', 'glass', 'lantern', 'neonpink', 'flowers', 'crate', 'paintcoral'].map((k) => ID[k]);
const DH = 17.5; // the story opens late in the afternoon and each favour moves the evening on
const PRESETS = {
  ...OPENING,
  fly: { target: [44, 14, 47], yaw: -2.35, pitch: 0.6, dist: 118 }, // where the first visit begins
  night: { target: [30, 9, 46], yaw: -1.3, pitch: 0.42, dist: 72 },
  south: { target: [48, 12, 48], yaw: 0, pitch: 0.42, dist: 100 },
  north: { target: [48, 12, 48], yaw: Math.PI, pitch: 0.42, dist: 100 },
  east: { target: [48, 12, 48], yaw: Math.PI / 2, pitch: 0.42, dist: 100 },
  west: { target: [48, 12, 48], yaw: -Math.PI / 2, pitch: 0.42, dist: 100 },
  top: { target: [48, 4, 48], yaw: 0, pitch: 1.45, dist: 130 },
  shotengai: { target: [44, 6, 46], yaw: -Math.PI / 2, pitch: 0.36, dist: 50 },
  // walk presets: stand at (x, z), look at (tx, ty, tz)
  street: { walk: [7, 46, 60, 12, 45] },
  shrine: { walk: [14, 31, 9, 13, 11] },
  bridge: { walk: [31, 67.5, 44, 4.5, 75] },
  viaduct: { walk: [44, 74.5, 84, 17, 73] },
  konbini: { walk: [53, 49, 53, 7, 39] },
  canal: { walk: [43.5, 74.5, 4, 0, 74.5] },
};

const RICH = 3.07; // how many times the points a strong card draws on its own
export class Game {
  constructor(canvas, stage, { onExit } = {}) {
    this.canvas = canvas; this.stage = stage; this.onExit = onExit;
    this.listeners = new Set();
    this.reduced = typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.touch = isTouchDevice();
    this.settings = { quality: 'auto', sound: true, music: true, invertY: false, sens: 1, tilt: true, ...(lsGet('settings') || {}) };
    this.renderer = new Renderer(canvas, { quality: this.resolveQuality(), reduced: this.reduced });
    this.rich = !this.touch && strong(this.renderer.gl.getContext()); this._rich(); this.renderer.setQuality(this.resolveQuality());
  }
  // the rest of it, in three stretches: the page may draw between them. Nobody has the game in hand before it is through
  *build() {
    this.audio = new Audio(); this.audio.on = this.settings.sound; this.audio.music = !!this.settings.music;
    this.allStamps = buildStamps();
    this.req = { done: [], off: false, open: true, ...(lsGet('story') || {}) };
    if (!Array.isArray(this.req.done)) this.req.done = [];
    this.stamps = this.allStamps;
    this.ui = {
      mode: 'build', tool: 'place', slot: 0, hotbar: (lsGet('hotbar') || DEFAULT_HOTBAR).slice(0, 9), mirrorX: false, mirrorZ: false,
      canUndo: false, canRedo: false, hour: DH, drift: true, cycle: false, rain: false, snow: false, boxMode: 'fill', boxH: 0, selection: null,
      stamp: null, stampRot: 0, locked: false, coach: 3, intro: false, show: null, tray: false, more: false, doing: null, shot: null, toast: null, photo: false, fov: 60, tilt: 0.25, panel: null,
      hoverName: '', quality: this.renderer.qualityName, saving: false, template: 'tokyo',
    };
    while (this.ui.hotbar.length < 9) this.ui.hotbar.push(DEFAULT_HOTBAR[this.ui.hotbar.length]);
    this.ui.hotbar = this.ui.hotbar.map((id, i) => (BLOCKS[id] && !BLOCKS[id].hidden ? id : DEFAULT_HOTBAR[i]));
    // world: autosave if present, else the sleeping block
    let w = null, fresh = false;
    const auto = lsGet('auto');
    if (auto) { try { w = decodeWorld(auto); this.ui.template = auto.template || 'tokyo'; } catch { w = null; } }
    if (!w) { w = sleepingBlock().world; this.req.done = []; fresh = true; }
    this.woken = new Set(); if (!fresh) this._catchUp(w, auto.woken);
    yield; this.world = w; this.life = new Life(w); this.audio.warmth = this._warmth();
    if (this.storyOn && this.req.done.length) this.ui.hour = this._storyHour();
    else if (!this.storyOn) this.ui.hour = 18.9;
    this.editor = new Editor(w); this.editor.onChange = () => this._edited();
    this.walker = new Walker(w);
    yield; yield* this.renderer.settingWorld(w); yield;
    this.orbit = this._opening(); this.orbitGoal = this._opening();
    this.sim = { t: 0, trainT: 22, cat: null, petals: new Float32Array(700 * 3), petalV: new Float32Array(600 * 4), nPetals: 0, wet: 0, snow: 0, stepT: 0, sparks: [], shows: [] };
    this.sparkP = new Float32Array(900 * 3); this.sparkC = new Float32Array(900 * 4); this.wakeQ = [];
    this._initCat(); this._initPetals(); this._populate(); yield;
    this.keys = new Set();
    this.pointer = { x: -1, y: -1, inside: false };
    this.drag = null; this.touches = new Map();
    this.hit = null;
    this.paused = false; this.hidden = false;
    this.frameT = 0; this.ft = 16; this.slowT = 0; this.fastT = 0;
    this.raycaster = new THREE.Raycaster();
    this.pad = new Pad(this);
    this._bind();
    this._applyEnv();
    this._last = performance.now();
    this.running = true;
    // the street is cut into blocks a little at a time while the driver reads the shaders: nothing hangs, and the first picture is whole
    this.drying = true; this._pace = makePace(); this._step = 0;
    this._raf = requestAnimationFrame((t) => this._frame(t));
    this._exposeHook();
    if (fresh && !this.reduced) this._startIntro(); else if (fresh) this._askSoon(0.4); else this._askSoon(1.2);
  }
  // ---------------- the evening: a chain of small favours ----------------
  get storyOn() { return this.ui.template === 'tokyo' && !this.req.off; }
  get request() { return this.storyOn ? nextRequest(this.req) : null; }
  get resident() { const r = this.request; return r ? RESIDENTS[r.who] : null; }
  _storyHour() { const n = this.req.done.length; return n >= REQUESTS.length ? 21 : n ? REQUESTS[n - 1].hour : DH; }
  // the first view. A tall screen gets its own: closer in, with the shrine and the cherry tree in the middle
  _opening() { const k = this._aspectK(), t = this.ui.template; if (t !== 'tokyo' && t !== 'bloom') { const s = PRESETS.south; this._yaw0 = s.yaw; return { ...s, target: [...s.target], dist: s.dist * k }; } /* a town with other streets opens on the whole block, as when it was made */ const p = k > 1.25 ? PRESETS.openingTall : PRESETS.opening; const low = this.touch && this._aspect() > 1.9 ? 3 : 0; this._yaw0 = p.yaw; return { target: [p.target[0], p.target[1] - low, p.target[2]], yaw: p.yaw, pitch: p.pitch, dist: p.dist * (k > 1.25 ? 1 : k) }; } // on its side a phone shows Hana above her own card
  _startIntro() {
    const k = this._aspectK(), f = PRESETS.fly;
    this.orbit = { ...f, target: [...f.target], dist: f.dist * Math.min(1.3, k) };
    this.ui.intro = true; this._introT = 0;
  }
  skipIntro() { if (!this.ui.intro) return; this.ui.intro = false; this._introT = 9; this._askSoon(0.25); this.emit(); }
  _askSoon(sec) { this._askT = sec; }
  // how far the evening has come, 0..1: the music, the passers-by and the chimneys all follow it
  _warmth() { return this.ui.template === 'tokyo' ? Math.min(1, this.req.done.length / REQUESTS.length) : this.ui.template === 'empty' ? 0.35 : 1; }
  _extras() { const most = this.renderer && this.renderer.qualityName === 'low' ? 3 : 6; return this.ui.template === 'tokyo' ? Math.min(most, Math.ceil(this.req.done.length * 0.6)) : most; } // fewer strangers on a small card
  // A street that was left in the middle of waking up is finished on return, once: `woken` is what the save says has
  // already come on, and from then on every block there is the player's, a shutter they put back included.
  // A save from before there was such a list also gets its street lanterns hung the way they hang now
  _catchUp(w, woken) {
    const old = !Array.isArray(woken), tk = this.ui.template === 'tokyo'; this.woken = new Set(old ? [] : woken);
    let n = 0; if (old && (tk || this.ui.template === 'bloom')) n += rehang(w);
    if (tk) for (const r of REQUESTS) if (this.req.done.includes(r.id)) for (const q of [...(r.wakesFirst || []), ...r.wakes]) {
      if (this.woken.has(q)) continue; this.woken.add(q);
      const L = wakeList(w, sleepingBlock().patches, q); if (q === 'strings') L.push(...this._oldStrings(w)); n += L.length; for (const [x, y, z, b] of L) w.setRaw(x, y, z, b);
    }
    if (n) w.relight(); if (n || old) { this._dirtySave = true; this._saveT = performance.now(); }
  }
  // older saves hung the lanterns lower down: find them wherever they are over the street
  _oldStrings(w) { const out = []; for (let y = GY + 3; y < GY + 14; y++) for (let z = 41; z <= 50; z++) for (let x = 0; x < 78; x++) if (w.get(x, y, z) === ID.lanternoff) out.push([x, y, z, (x + z) % 2 ? ID.paperlamp : ID.lantern]); return out; }
  // the neighbour steps up and speaks. `look`: turn the camera to them (not when the player is holding it)
  _ask(look = false) {
    const r = this.request; if (!r) { this.life.asker = null; return; }
    if (r.wakesFirst) this._wake(r.wakesFirst);
    this.life.ask(r.who); this.ui.doing = null; this.req.open = true;
    this.audio.talk(RESIDENTS[r.who].pitch, r.text.length);
    const [px, pz] = RESIDENTS[r.who].post, p = this.life.has(r.who);
    if (look && p) { const v = askView(this.world, { x: px, y: Math.max(GY, p.y), z: pz }, this.orbit.yaw, { aspect: this._aspect(), dist: 19 }); this._goTo({ ...v, fixed: true }); }
    this.emit();
  }
  // what must stay in plain sight: the shop that is opening, or the neighbour whose card is open
  _lane() {
    const L = this.life, q = this._show; let to = null;
    if (this.ui.mode === 'build' && !this.ui.photo) { if (q) to = q.lane; else if (L.asker && this.req.open && !this.ui.doing) { const [x, z] = RESIDENTS[L.asker].post; to = [[x, GY + 1.6, z], [x, GY + 3.2, z]]; } }
    L.lane = to ? { eye: eyeOf(this.orbitGoal), to } : null;
  }
  _populate() {
    this.life.setWorld(this.world);
    if (this.ui.template === 'tokyo') { for (const id of aboutNow(this.req.done)) this.life.resident(id); this.life.extras(this._extras()); }
    else if (this.ui.template === 'bloom') { for (const id of Object.keys(RESIDENTS)) this.life.resident(id); this.life.extras(this._extras()); }
    else { const sp = (this.world.meta && this.world.meta.spawn) || { x: 48, z: 48 }; this.life.extras(4, [Math.max(3, sp.x - 14), Math.max(3, sp.z - 14), Math.min(92, sp.x + 14), Math.min(92, sp.z + 14)]); }
  }
  get baseWorld() { return this._base || (this._base = sleepingBlock().world); }
  requestProgress() { const r = this.request; if (!r || r.photo || r.walk) return 0; return progress(r, this.world, this.baseWorld); }
  _checkRequest() {
    if (this._askT !== null && this._askT !== undefined) return;
    const r = this.request; if (!r || r.photo || this.ui.reqDone || this._show) return;
    if (r.walk) { const [x, z, R] = r.walk; if (this.ui.mode === 'walk' && Math.hypot(this.walker.pos[0] - x, this.walker.pos[2] - z) < R) this.completeRequest(r); return; }
    const p = this.requestProgress();
    if (p !== this.ui.reqProgress) { if (p > (this.ui.reqProgress || 0) && p < r.need) this.audio.tick(p / r.need); this.ui.reqProgress = p; this.emit(); }
    else if (this._missed) this.toast(r.less ? 'Not that one. Look for the crates on the glowing patch.' : `That can stay. ${RESIDENTS[r.who].name} needs one on the glowing patch.`, 3200, 'undo');
    this._missed = false;
    if (p >= r.need) this.completeRequest(r);
  }
  completeRequest(r) {
    if (this.req.done.includes(r.id)) return;
    this.req.done.push(r.id); this.req.open = true; lsSet('story', this.req);
    this.ui.reqProgress = 0; this.ui.doing = null; this._dirtySave = true; this._saveT = performance.now();
    this.life.asker = null; this.life.hop(r.who);
    this.audio.chime();
    const p = this.life.has(r.who); if (p) this.burst(p.x, p.y + 4, p.z, 26, ['#ffd45a', '#ff8fb0', '#ffffff'], 1);
    if (r.id === 'bench') this._sitSomewhere(r);
    if (r.cat && this.sim.cat) this._catToTop(r.box);
    if (r.gift === 'flowers') for (const [x, b] of [[60, 'crate'], [67, 'crate'], [59, 'crate']]) { if (!this.world.get(x, GY, 41)) { this.world.set(x, GY, 41, ID[b]); this.world.set(x, GY + 1, 41, ID.flowers); } }
    this.audio.warmth = this._warmth();
    if (['stamp', 'box', 'paint', 'remove'].includes(this.ui.tool)) this.ui.tool = 'place';
    this.renderer.setGhost(null); this.renderer.setStampGhost(null); this.drag = null;
    const n = this.req.done.length; this.life.extras(this._extras());
    if (r.finale) { this._show = { r, t: 0, k: 9 }; this.ui.show = { id: r.id, who: r.who, text: r.thanks, n, k: 0 }; this._finale(); }
    else { this._show = { r, t: 0, k: 0, hands: false }; this.ui.show = { id: r.id, who: r.who, text: r.thanks, n, k: 0 }; }
    this.emit();
  }
  // What a favour is for. The neighbour says thank you; the camera goes and stands in front of the part of the block
  // that is about to wake; the lights come on from the street up; a breath; then the next neighbour. No buttons, and
  // a click moves it on. If the player takes hold of the camera it is theirs, and the rest happens without it.
  _showStep(h) {
    const q = this._show; if (!q || this.ui.photo) return; q.t += h;
    if (q.k === 9) { // the last one: the street and the sky for a while, every dark window coming on, then a cut to the street from above
      if (!q.lit && (q.cut || q.t > q.at + 1.4)) { q.lit = 1; this._wake(q.r.wakes); }
      if (q.t > 8.5 && !q.cut && !q.hands) { q.cut = 1; this.ui.show = { ...this.ui.show, cut: true }; this.emit(); }
      if (q.t > 9.1 && q.cut === 1) { q.cut = 2; this._goTo(END_WIDE); this.orbit = { ...this.orbitGoal, target: [...this.orbitGoal.target] }; this._ease = 0; this._turn = 1; this.ui.show = { ...this.ui.show, cut: false }; this.emit(); }
      if (q.t > 15) this.skipShow();
      return;
    }
    const { r } = q, last = r.wakes[r.wakes.length - 1], v = WAKE_VIEWS[last];
    if (q.k === 0 && q.t > 1.9) {
      q.k = 1; if (last && !q.hands) this._goTo({ ...v, see: [v.target] });
      const F = last && REGIONS[last].fronts; // whoever stands in front of the shop has until the lights to step aside
      if (F) { const [x0, , z] = F[0], x1 = F[F.length - 1][1]; q.front = [x0, x1, z]; q.lane = [0, 0.5, 1].flatMap((k) => [1, 3.4].map((y) => [x0 + 0.5 + (x1 - x0) * k, GY + y, z + 0.5])).concat(v.keep || []); }
    }
    if (q.k === 1 && q.t > (last ? 3.5 : 2)) {
      q.k = 2; q.w = q.t; this.ui.show = { ...this.ui.show, text: r.news, k: 1 }; this._wake(r.wakes);
      if (q.front) { this._lane(); this.life.visit(...q.front); } // and people come to look, from the sides
      this.emit();
    }
    const then = v && v.then && !q.hands; // the front first, then the sign above it as it comes on
    if (then && q.k === 2 && !q.moved && q.t > q.w + 2.1) { q.moved = true; this._goTo({ ...v.then, see: [v.then.target] }); }
    if (q.k === 2 && !this.wakeQ.length && q.t > q.w + (last ? (then ? 7 : 5.6) : 2.4)) this.skipShow();
  }
  // A click, a tap or a key while the scene plays. The one that comes straight after the last block is only a brisk hand:
  // nothing happens for a moment. After that the first moves on to the lights, and another, once they are coming on, to the
  // next neighbour. The last evening is the same: not before the street has been seen, then the wide view, then the card.
  nudge() {
    const q = this._show; if (!q || this.ui.mode === 'walk' || this.ui.photo) return;
    if (q.k === 9) { if (q.at === undefined || q.t < q.at + 4.5 || q.cut === 1) return; if (!q.cut && !q.hands) { q.t = Math.max(q.t, 8.51); return; } if (!q.cut || q.t > 10.2) this.skipShow(); return; }
    if (q.t < 1.2) return;
    if (q.k === 0) q.t = Math.max(q.t, q.r.wakes.length ? 2.9 : 2.01); // the camera sets off now, the lights follow it
    else if (q.k === 2 && q.t > q.w + 0.8) this.skipShow();
  }
  // on to the next neighbour (anything still asleep wakes up on the way)
  skipShow() {
    const q = this._show; if (!q) return;
    if (q.k === 9 && !q.lit) this._wake(q.r.wakes);
    if (q.k === 9) { if (q.cut === 1 || !q.cut && !q.hands) { this._goTo(END_WIDE); this._turn = 1; } this._show = null; this.ui.show = null; this.ui.reqDone = { id: q.r.id, who: q.r.who, n: this.req.done.length, finale: true }; this.emit(); return; }
    if (q.k < 2) this._wake(q.r.wakes);
    this._show = null; this.ui.show = null; this._ask(!q.hands); this.emit();
  }
  // the player has taken hold of the camera: it is theirs from here on
  _hand() { this._turn = 0; if (this._show) this._show.hands = true; }
  _sitSomewhere(r) {
    const [x0, y0, z0, x1, y1, z1] = r.box; const seats = [];
    for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) if (this.world.get(x, y0, z) === ID.slabwood) seats.push([x, z]);
    if (!seats.length) return;
    const back = (x, z) => (this.world.get(x, y0 + 1, z) ? 1 : 0);
    let [x, z] = seats.find(([a, b]) => !back(a, b)) || seats[0]; let yaw = 0;
    for (const [dx, dz, w] of [[0, -1, 0], [0, 1, Math.PI], [-1, 0, Math.PI / 2], [1, 0, -Math.PI / 2]]) if (back(x + dx, z + dz)) yaw = w;
    this.life.sitOn(r.who, x + 0.5, y0 + 0.5, z + 0.5, yaw);
  }
  _catToTop([x0, y0, z0, x1, , z1]) {
    let best = null;
    for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) for (let y = y0 + 9; y >= y0; y--) if (this.world.get(x, y, z) !== this.baseWorld.get(x, y, z)) { if (!best || y > best[1]) best = [x, y, z]; break; }
    const c = this.sim.cat; if (!best || !c) return;
    c.home = [best[0], best[2]];
    Object.assign(c, { state: 'hop', from: [c.x, c.y, c.z], to: [best[0] + 0.5, best[1] + 1, best[2] + 0.5], hop: -0.4, next: 'sit' });
  }
  // light a part of the block up, voxel by voxel, and send the camera to watch
  _wake(regions) {
    const { patches } = sleepingBlock(); let all = [];
    for (const q of regions) { all = all.concat(wakeList(this.world, patches, q)); if (q === 'strings') all = all.concat(this._oldStrings(this.world).filter(([x, y, z]) => !all.some((a) => a[0] === x && a[1] === y && a[2] === z))); }
    if (!all.length) { regions.forEach((q) => this.woken.add(q)); return; }
    this.wakeQ.push({ regions, list: all, i: 0, rate: all.length / ((all.length > 400 ? 5 : 3) * 60), acc: 0 });
    this.audio.shutter();
  }
  _aspect() { const r = this.stage.getBoundingClientRect(); return clamp(r.width / Math.max(1, r.height), 0.45, 2.4); }
  // send the camera somewhere. The view is checked against the block as it stands and nudged until it is clear
  _goTo(v, slow = true) {
    if (this.ui.mode === 'walk') return;
    this._turn = 0; const aspect = this._aspect(); v = viewFor(v, aspect); const k = Math.min(v.k || 1.7, this._aspectK()); this._userActed = true;
    const q = v.fixed ? { ...v, dist: v.dist * (v.k ? k : 1) } : clearView(this.world, { target: v.target, yaw: v.yaw, pitch: v.pitch, dist: v.dist * k }, { aspect, see: v.see || [] });
    let yaw = q.yaw;
    while (yaw - this.orbitGoal.yaw > Math.PI) yaw -= Math.PI * 2; while (yaw - this.orbitGoal.yaw < -Math.PI) yaw += Math.PI * 2;
    this.orbitGoal = { target: [...q.target], yaw, pitch: q.pitch, dist: q.dist };
    this._ease = slow && !this.reduced ? 1 : 0;
  }
  _finale() {
    this.life.gatherAt(15, 42, 8);
    this.sim.shows = [{ t: 0, next: 0.6, end: this.reduced ? 4 : 26 }];
    this.ui.drift = false; this.ui.hour = Math.max(this.ui.hour, 20.8); this._finT = 1.3;
    this.audio.fanfare();
  }
  requestAction(a) {
    const r = this.request; this._turn = 0;
    if (a === 'later') { this.req.open = false; }
    else if (a === 'open') { this.req.open = true; if (r) this.audio.talk(RESIDENTS[r.who].pitch, 24); }
    else if (a === 'next') { if (this._show) { this.skipShow(); return; } this.ui.reqDone = null; this._ask(true); }
    else if (a === 'off') { this.req.off = true; this.life.asker = null; const q = this._show; if (q && (q.k < 2 || q.k === 9 && !q.lit)) this._wake(q.r.wakes); this._show = null; this.ui.show = null; } // what was earned still comes on
    else if (a === 'on') { this.req.off = false; this.req.open = true; this._askSoon(0.3); }
    else if (a === 'do' && r) { // take the favour on: the right tool in hand, the camera on the spot
      this.ui.doing = r.id; this.audio.click(); this.ui.panel = null; this.ui.tray = false; this._ownColour = false;
      if (r.walk) { this.setMode('walk'); this.walker.spawn(56, 46, Math.PI / 2); this.walker.yaw = Math.PI / 2; this.walker.pitch = 0.08; this.emit(); lsSet('story', this.req); return; }
      if (this.ui.mode === 'walk') this.setMode('build');
      if (r.look) this._goTo({ ...r.look, see: r.photo ? [] : [r.spot] });
      if (r.bar) { this.ui.hotbar = [...r.bar.map((k) => ID[k]), ...this.ui.hotbar.filter((i) => !r.bar.includes(BLOCKS[i].key))].slice(0, 9); this.ui.slot = 0; }
      else if (r.block) { const id = ID[r.block]; const at = this.ui.hotbar.indexOf(id); if (at >= 0 && at < 6) this.ui.slot = at; else { this.ui.hotbar = [id, ...this.ui.hotbar.filter((i) => i !== id)].slice(0, 9); this.ui.slot = 0; } } // a phone shows the first six
      if (r.stamp) { this.ui.stamp = this.stamps.find((q) => q.name === r.stamp) || this.ui.stamp; this.ui.stampRot = r.rot || 0; }
      if (r.tool) { this.ui.tool = r.tool; if (r.tool === 'box') this.ui.boxMode = 'fill', this.ui.boxH = 0; }
      if (r.photo) { const T = this.sim.trainT % 48; this.sim.trainT += 48 - T - 7; this.ui.photo = true; this.ui.fov = 45; }
    }
    lsSet('story', this.req); this.emit();
  }
  // seconds until the train is in the picture (0 while it is passing)
  trainIn() { const k = this.sim.trainT % 48; return k > 5.5 && k < 10.5 ? 0 : k <= 5.5 ? 5.5 - k : 53.5 - k; }
  onPhoto() {
    const r = this.request; if (!r || !r.photo) return;
    const t = this._trainState(); let seen = false;
    if (t.on) { const c = this.renderer.camera; for (let k = 0; k < 8 && !seen; k++) { const v = new THREE.Vector3(t.x, t.y + 3, t.z - t.dir * this.renderer.train.len * (k + 0.5) / 8).project(c); seen = v.z < 1 && Math.abs(v.x) < 0.95 && Math.abs(v.y) < 0.95; } }
    if (!seen) { this.toast(`No train in that one. Next in ${Math.ceil(this.trainIn())} seconds.`, 2600); return; }
    this.completeRequest(r);
  }
  resolveQuality() { const q = this.settings.quality; return QUALITY[q] ? q : this.rich ? 'balanced' : 'low'; } // a strong card starts on the fuller picture; everything else begins light, and _govern steps up when pictures come quickly
  emit() { if (this._emitQueued) return; this._emitQueued = true; queueMicrotask(() => { this._emitQueued = false; for (const f of this.listeners) f(); }); }
  subscribe(f) { this.listeners.add(f); return () => this.listeners.delete(f); }
  set(patch) { if ('panel' in patch && patch.panel !== this.ui.panel) this.keys.clear(); Object.assign(this.ui, patch); this.emit(); }
  closePanel() { this.set({ panel: null }); try { if (document.activeElement && document.activeElement.blur) document.activeElement.blur(); this.canvas.focus({ preventScroll: true }); } catch { /* fine */ } }
  toast(msg, ms = 2200, action = null) { this.ui.toast = { msg, action }; this.emit(); clearTimeout(this._toastT); this._toastT = setTimeout(() => { this.ui.toast = null; this.emit(); }, ms); }

  // ---------------- simulation ----------------
  _initCat() {
    const m = this.world.meta && this.world.meta.cat;
    if (!m) { this.sim.cat = null; return; }
    const y = this._standY(m.x, m.z, GY + 2);
    this.sim.cat = { home: [m.x, m.z], x: m.x + 0.5, y, z: m.z + 0.5, yaw: 0, state: 'sit', t: 3, tx: m.x, tz: m.z, ty: y, hop: 0, from: null, bob: 0, phase: 0 };
  }
  // y the cat would stand at for column (x,z), scanning down from `from`
  _standY(x, z, from) {
    const w = this.world; x = Math.floor(x); z = Math.floor(z);
    for (let y = Math.min(w.H - 1, Math.floor(from) + 1); y >= 0; y--) { const b = w.get(x, y, z); if (b && SOLID[b]) { return y + (SHAPE[b] === 1 || (SHAPE[b] >= 2 && SHAPE[b] <= 5) ? 0.5 : 1); } }
    return 0;
  }
  _catStep(h) {
    const c = this.sim.cat; if (!c) return;
    const w = this.world;
    c.t -= h;
    // ground under the cat changed (block removed): fall
    const ground = this._standY(c.x, c.z, c.y + 0.4);
    if (c.state !== 'hop' && ground < c.y - 0.05) { c.y = Math.max(ground, c.y - 10 * h); }
    if (c.state !== 'hop' && ground > c.y + 0.05 && ground - c.y < 1.1) c.y = ground;
    if (c.state === 'sit' && c.t <= 0) {
      // pick somewhere nearby to wander
      for (let k = 0; k < 12; k++) {
        const a = Math.random() * Math.PI * 2, r = 3 + Math.random() * 8;
        const tx = clamp(c.home[0] + Math.cos(a) * r, 1, w.W - 2), tz = clamp(c.home[1] + Math.sin(a) * r, 1, w.D - 2);
        const ty = this._standY(tx, tz, c.y + 2);
        if (Math.abs(ty - c.y) <= 2 && w.get(Math.floor(tx), Math.floor(ty), Math.floor(tz)) !== ID.water && !w.get(Math.floor(tx), Math.floor(ty) + 1, Math.floor(tz))) { Object.assign(c, { state: 'walk', tx, tz, ty, t: 8 }); break; }
      }
      if (c.state === 'sit') c.t = 2;
    } else if (c.state === 'walk') {
      const dx = c.tx - c.x, dz = c.tz - c.z, d = Math.hypot(dx, dz);
      const want = Math.atan2(dx, dz);
      let dy = want - c.yaw; while (dy > Math.PI) dy -= Math.PI * 2; while (dy < -Math.PI) dy += Math.PI * 2;
      c.yaw += dy * Math.min(1, h * 6);
      if (d < 0.2 || c.t <= 0) { Object.assign(c, { state: 'sit', t: 4 + Math.random() * 7 }); }
      else {
        const sp = 2.2 * h, nx = c.x + dx / d * sp, nz = c.z + dz / d * sp;
        const ny = this._standY(nx, nz, c.y + 1.2);
        const blocked = ny - c.y > 0.6 || w.get(Math.floor(nx), Math.floor(ny) + 0, Math.floor(nz)) && SOLID[w.get(Math.floor(nx), Math.floor(ny), Math.floor(nz))];
        if (ny - c.y > 0.6 && ny - c.y <= 2.2) { Object.assign(c, { state: 'hop', from: [c.x, c.y, c.z], to: [nx + dx / d * 0.4, ny, nz + dz / d * 0.4], hop: 0, next: 'walk' }); }
        else if (blocked || c.y - ny > 3) { Object.assign(c, { state: 'sit', t: 2 + Math.random() * 3 }); }
        else { c.x = nx; c.z = nz; c.phase += h * 10; c.bob = Math.abs(Math.sin(c.phase)) * 0.06; }
      }
    } else if (c.state === 'hop') {
      c.hop += h / 0.45;
      const k = Math.min(1, c.hop), [ax, ay, az] = c.from, [bx, by, bz] = c.to;
      c.x = ax + (bx - ax) * k; c.z = az + (bz - az) * k; c.y = ay + (by - ay) * k + Math.sin(k * Math.PI) * (1 + Math.max(0, by - ay) * 0.4);
      c.yaw = Math.atan2(bx - ax, bz - az);
      if (k >= 1) { c.y = by; if (c.next === 'sit') Object.assign(c, { state: 'sit', t: 9 + Math.random() * 6 }); else Object.assign(c, { state: 'walk', t: Math.max(c.t, 2) }); }
    }
    c.sit = c.state === 'sit';
  }
  // something was built near the cat: it goes and sits on top of it
  _catNotice(x, y, z) {
    const c = this.sim.cat; if (!c || c.state === 'hop') return;
    if (Math.hypot(x + 0.5 - c.x, z + 0.5 - c.z) > 9) return;
    const ty = this._standY(x + 0.5, z + 0.5, this.world.H - 1);
    if (ty - c.y > 8 || this.world.get(x, Math.floor(ty), z)) return;
    Object.assign(c, { state: 'hop', from: [c.x, c.y, c.z], to: [x + 0.5, ty, z + 0.5], hop: -0.6, next: 'sit' });
    this.audio.meow(); c.hop = -0.6; // a small pause before the jump
  }
  _initPetals() {
    const meta = this.world.meta || {};
    this.emitters = (meta.petals || []).filter((e) => this.world.get(e[0], e[1], e[2]) === ID.sakura || true);
    const n = this.emitters.length ? Math.floor(QUALITY[this.renderer.qualityName].petals * (this.reduced ? 0.4 : 1)) : 0;
    this.sim.nPetals = n;
    for (let i = 0; i < n; i++) this._spawnPetal(i, true);
  }
  _spawnPetal(i, anywhere = false) {
    const e = this.emitters[(Math.random() * this.emitters.length) | 0];
    const P = this.sim.petals, V = this.sim.petalV;
    const a = Math.random() * Math.PI * 2, r = Math.sqrt(Math.random()) * e[3];
    P[i * 3] = e[0] + 0.5 + Math.cos(a) * r; P[i * 3 + 2] = e[2] + 0.5 + Math.sin(a) * r;
    P[i * 3 + 1] = anywhere ? GY + Math.random() * (e[1] - GY) : e[1] - e[3] * 0.3 + Math.random() * 2;
    V[i * 4] = Math.random() * 6.28; V[i * 4 + 1] = 0.5 + Math.random() * 0.6; V[i * 4 + 2] = 0; V[i * 4 + 3] = 0;
  }
  _spark(p, v, life, col, size, glow, g = 9, drag = 2.2) { const S = this.sim.sparks; if (S.length >= 900) S.splice(0, 40); S.push({ p, v, life, max: life, col, size, glow, g, drag }); }
  // chips of the block's own colour
  puff(x, y, z, n = 12, id = 0) {
    if (this.reduced) return;
    const b = BLOCKS[id] || BLOCKS[ID.plaster], c = parseInt(b.color.slice(1), 16), col = [(c >> 16) / 255, ((c >> 8) & 255) / 255, (c & 255) / 255];
    for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, sp = 2 + Math.random() * 3; this._spark([x + 0.5 + Math.cos(a) * 0.5, y + 0.3 + Math.random() * 0.6, z + 0.5 + Math.sin(a) * 0.5], [Math.cos(a) * sp, 2.5 + Math.random() * 3.5, Math.sin(a) * sp], 0.5 + Math.random() * 0.35, col, 0.2 + Math.random() * 0.16, false, 16); }
  }
  burst(x, y, z, n, cols, size = 1) {
    if (this.reduced) n = Math.min(n, 8);
    for (let i = 0; i < n; i++) { const c = parseInt(cols[i % cols.length].slice(1), 16), a = Math.random() * 6.283, sp = 2 + Math.random() * 4; this._spark([x, y, z], [Math.cos(a) * sp, 2 + Math.random() * 5, Math.sin(a) * sp], 0.8 + Math.random() * 0.7, [(c >> 16) / 255, ((c >> 8) & 255) / 255, (c & 255) / 255], 0.42 * size, true, 7); }
  }
  // one firework: a round shell of sparks that hang, droop and fade
  _shell(x, y, z) {
    const sets = [['#ffd45a', '#fff3c8'], ['#ff5a8a', '#ffd0dc'], ['#5ad8ff', '#e2f8ff'], ['#b58aff', '#f0e2ff'], ['#ff7a3a', '#ffe08a'], ['#8dff6a', '#f2ffd0']], s = sets[(Math.random() * sets.length) | 0];
    const N = this.reduced ? 40 : 130, R = 15 + Math.random() * 9;
    for (let i = 0; i < N; i++) { const u = 1 - 2 * (i + 0.5) / N, a = i * 2.39996, q = Math.sqrt(1 - u * u), k = R * (i % 3 ? 1 : 0.55), c = parseInt(s[i % 3 ? 0 : 1].slice(1), 16); this._spark([x, y, z], [Math.cos(a) * q * k, u * k, Math.sin(a) * q * k], 1.7 + Math.random() * 0.8, [(c >> 16) / 255, ((c >> 8) & 255) / 255, (c & 255) / 255], 1.75, true, 3.4, 1.25); }
    this.audio.boom();
  }
  _petalStep(h) {
    const F = this.sim.sparks;
    for (let i = F.length - 1; i >= 0; i--) { const q = F[i]; q.life -= h; if (q.life <= 0) { F[i] = F[F.length - 1]; F.pop(); continue; } q.v[1] -= q.g * h; const k0 = 1 - q.drag * h; for (let k = 0; k < 3; k++) { q.v[k] *= k0; q.p[k] += q.v[k] * h; } }
    const P = this.sim.petals, V = this.sim.petalV, w = this.world, t = this.sim.t;
    const sp = this.reduced ? 0.5 : 1;
    for (let i = 0; i < this.sim.nPetals; i++) {
      if (V[i * 4 + 3] > 0) { V[i * 4 + 3] -= h; if (V[i * 4 + 3] <= 0) this._spawnPetal(i); continue; }
      const ph = V[i * 4] + t * V[i * 4 + 1] * 2;
      P[i * 3] += (Math.sin(ph) * 0.9 + 0.5) * h * sp; P[i * 3 + 2] += Math.cos(ph * 0.7) * 0.7 * h * sp; P[i * 3 + 1] -= (0.9 + 0.4 * Math.sin(ph * 1.3)) * h * sp;
      const x = Math.floor(P[i * 3]), y = Math.floor(P[i * 3 + 1] - 0.02), z = Math.floor(P[i * 3 + 2]);
      const b = w.get(x, y, z);
      if (y < 0 || (b && b !== ID.sakura && b !== ID.leaves && SOLID[b])) V[i * 4 + 3] = 2 + Math.random() * 3;
      else if (b === ID.water) V[i * 4 + 3] = 1 + Math.random();
    }
  }
  _trainState() {
    const meta = this.world.meta; if (!meta || !meta.train || !this.renderer.train) return { on: false };
    const period = 48, run = 16, k = (this.sim.trainT % (period * 2));
    const leg = k < period ? 0 : 1, tt = k % period;
    if (tt > run) return { on: false };
    const len = this.renderer.train.len, span = this.world.D + 2 * 150 + len;
    const dir = leg ? -1 : 1;
    const s = tt / run * span;
    const z = dir > 0 ? -150 + s : this.world.D + 150 - s;
    return { on: true, x: meta.train.x, y: meta.train.y, z, dir };
  }
  // the menu, its controls page and the new-block page hold the street still: no train, no clock, no weather, no people
  get held() { const p = this.ui.panel; return p === 'menu' || p === 'help' || p === 'new'; }
  simTick(h) {
    if (this.held) return;
    const S = this.sim;
    S.t += h; S.trainT += h;
    const ui = this.ui;
    if (ui.cycle) ui.hour = (ui.hour + h / 30) % 24;
    else if (ui.drift && this.storyOn) { const goal = this._storyHour(); if (ui.hour < goal) ui.hour = Math.min(goal, ui.hour + h * Math.max(0.03, (goal - ui.hour) * 0.25)); }
    else if (ui.drift && ui.hour < 21) ui.hour = Math.min(21, ui.hour + h / 50);
    S.snow += ((ui.snow ? 1 : 0) - S.snow) * Math.min(1, h * (ui.snow ? 0.22 : 0.5));
    if (this._askT > 0) { this._askT -= h; if (this._askT <= 0) { this._askT = null; this._ask(); } }
    this._showStep(h);
    if (this._turn && !this._show && !this.ui.reqDone) this._turn = 0;
    if (this._turn && !this.reduced && !this.drag) { this._turn += h; this.orbitGoal.yaw += h * 0.012 * Math.cos((this._turn - 1) * 0.3); } // the slowest sway, two degrees either way so no roof ever slides in, until a hand takes over
    this._wakeStep(h);
    this._steamStep(h);
    // the last favour ends at the red gate, with the sky in the picture and the pointer free again
    if (this._finT > 0) { this._finT -= h; if (this._finT <= 0) { this.keys.clear(); this.pad.still = this.pad.moved; this.setMode('build'); this._goTo(END_STREET); if (this._show) this._show.at = this._show.t; } }
    for (const q of S.shows) { q.t += h; if (q.t > q.next && q.t < q.end) { q.next = q.t + (q.t > q.end - 4 ? 0.24 : 0.4 + Math.random() * 0.7); const walk = ui.mode === 'walk', a = walk ? this.walker.yaw : this.orbit.yaw, c = walk ? this.walker.pos : this.orbit.target; const f = walk ? 62 : 38, o = (Math.random() - 0.5) * 40; this._shell(c[0] - Math.sin(a) * f + Math.cos(a) * o, 34 + Math.random() * 17, c[2] - Math.cos(a) * f - Math.sin(a) * o); } }
    this._lane(); this.life.step(h, this.renderer.camera.position);
    S.wet += ((ui.rain ? 1 : 0) - S.wet) * Math.min(1, h * 0.5);
    this._catStep(h);
    this._petalStep(h);
    if (ui.mode === 'walk') this._walkStep(h);
    this._cameraStep(h);
  }

  // the boiler is lit: smoke from the bathhouse chimney, steam from under Kenta's curtain
  _steamStep(h) {
    if (this.reduced || this.ui.template !== 'tokyo' && this.ui.template !== 'bloom') return;
    this._steamT = (this._steamT || 0) - h; if (this._steamT > 0) return; this._steamT = 0.3;
    const all = this.ui.template === 'bloom', on = (id) => (all || this.req.done.includes(id)) && !(this._show && this._show.r.id === id && this._show.k < 2), d = 1 - 0.62 * (this.env ? this.env.night : 0), W = this.world;
    const col = [0.93 * d, 0.89 * d, 0.92 * d], R = () => Math.random() - 0.5;
    if (on('bench') && W.get(15, 45, 60)) this._spark([15 + R(), 46.4, 61 + R()], [0.7 + R() * 0.3, 1.5 + R() * 0.4, -0.35 + R() * 0.3], 7 + R() * 2, col, 1.5, 2, -0.05, 0.05);
    // whoever is smoking: a thin line off the tip, a slow cloud when they breathe out
    if (!this.reduced && this.renderer && this.renderer.actors) for (const p of this.life.people) if (p.look && this.renderer.actors.smokes(p.id) && p.state === 'idle') {
      const A = this.renderer.actors, tip = A.point(p.id, 'handR'), m = A.point(p.id, 'head'), out = A.smokes(p.id).exhale; if (!tip || !m) continue;
      this._spark([tip[0], tip[1] + 0.05, tip[2]], [R() * 0.05, 0.5, R() * 0.05], 1.6 + R() * 0.4, col, 0.09, 2, -0.1, 0.4);
      if (out > 0.4) { const y = p.yaw + 0.6; this._spark([m[0] + Math.sin(y) * 0.4, m[1] + 0.12, m[2] + Math.cos(y) * 0.4], [Math.sin(y) * 1.1, 0.12, Math.cos(y) * 1.1], 2.4 + R(), col, 0.34, 2, -0.12, 0.9); }
    }
    if (on('ramen') && W.get(39, GY + 5, 39)) this._spark([36 + Math.random() * 7, GY + 3.6, 40.3], [R() * 0.3, 0.9, 0.55], 2.6 + R(), col, 0.55, 2, -0.1, 0.3);
  }
  _wakeStep(h) {
    for (const q of this.wakeQ) {
      const some = Math.ceil(q.list.length / 220); // the last one is a big one: no more sparks and chimes than the others
      q.acc += q.rate * (h * 60);
      while (q.acc >= 1 && q.i < q.list.length) {
        q.acc--; const [x, y, z, b] = q.list[q.i++];
        this.world.set(x, y, z, b);
        if (BLOCKS[b].em > 0.5 && q.i % (5 * some) === 0) { this.burst(x + 0.5, y + 0.5, z + 0.5, 3, [BLOCKS[b].color, '#fff2d0'], 0.8); }
        if (q.i % (9 * some) === 0) this.audio.twinkle(q.i / q.list.length);
      }
      if (q.i >= q.list.length) { q.regions.forEach((k) => this.woken.add(k)); this._dirtySave = true; this._saveT = performance.now(); }
    }
    if (this.wakeQ.length && this.wakeQ.every((q) => q.i >= q.list.length)) this.wakeQ.length = 0;
  }

  // ---------------- walking ----------------
  _walkStep(h) {
    const k = this.keys, wk = this.walker;
    let fwd = (k.has('KeyW') || k.has('ArrowUp') ? 1 : 0) - (k.has('KeyS') || k.has('ArrowDown') ? 1 : 0);
    let strafe = (k.has('KeyD') || k.has('ArrowRight') ? 1 : 0) - (k.has('KeyA') || k.has('ArrowLeft') ? 1 : 0);
    if (this.stick) { fwd += -this.stick.y; strafe += this.stick.x; }
    const jumpPressed = this._jumpPressed; this._jumpPressed = false;
    wk.step(h, { fwd, strafe, jump: k.has('Space') || !!this.touchJump, jumpPressed, sprint: k.has('ShiftLeft') || k.has('ShiftRight') || (this.stick && Math.hypot(this.stick.x, this.stick.y) > 0.95), down: k.has('KeyC') || k.has('ControlLeft') });
    if (wk.stepAcc > 2.6) {
      wk.stepAcc = 0;
      const b = this.world.get(Math.floor(wk.pos[0]), Math.floor(wk.pos[1] - 0.1), Math.floor(wk.pos[2]));
      this.audio.step(wk.inWater ? 'water' : b ? BLOCKS[b].sound : 'stone');
    }
  }
  setMode(m) {
    if (m === this.ui.mode) return;
    if (m === 'walk') {
      const sp = (this.world.meta && this.world.meta.spawn) || { x: this.world.W / 2, z: this.world.D / 2, yaw: 0 };
      // start where the orbit camera is looking, if that spot is open; otherwise at the spawn point
      // first walk of a visit: start on the shotengai looking down the street; later, where the camera is looking
      const [tx, , tz] = this.orbit.target;
      if (!this._walked) { this.walker.spawn(sp.x, sp.z, sp.yaw); this.walker.yaw = sp.yaw; }
      else { this.walker.spawn(tx, tz, this.orbit.yaw); this.walker.yaw = this.orbit.yaw; if (this.walker.pos[1] > GY + 6) { this.walker.spawn(sp.x, sp.z, sp.yaw); this.walker.yaw = sp.yaw; } }
      this._walked = true;
      this.walker.pitch = 0.02;
      this.ui.mode = 'walk';
      if (!['place', 'remove'].includes(this.ui.tool)) this.ui.tool = 'place';
      this.renderer.setGhost(null); this.renderer.setStampGhost(null);
      if (!this.touch && !this.ui.pad) this.requestLock();
    } else {
      this.ui.mode = 'build';
      if (document.pointerLockElement) try { document.exitPointerLock(); } catch { /* fine */ }
      const e = this.walker.eye();
      this.orbitGoal.target = [e[0], Math.max(GY, e[1] - 2), e[2]]; this.orbitGoal.yaw = this.walker.yaw; this.orbitGoal.dist = Math.max(40, this.orbitGoal.dist); this.orbitGoal.pitch = Math.max(0.35, this.orbitGoal.pitch);
    }
    this.camera(null);
    this.emit();
  }
  requestLock() { try { const p = this.canvas.requestPointerLock && this.canvas.requestPointerLock(); if (p && p.catch) p.catch(() => {}); } catch { /* not allowed now */ } }

  // ---------------- camera ----------------
  _cameraStep(h) {
    const cam = this.renderer.camera;
    if (this.ui.mode === 'walk') {
      const e = this.walker.eye();
      cam.position.set(e[0], e[1], e[2]);
      cam.rotation.order = 'YXZ'; cam.rotation.set(this.walker.pitch, this.walker.yaw, 0);
      const fov = this.ui.photo ? this.ui.fov : 72;
      if (cam.fov !== fov) { cam.fov = fov; cam.updateProjectionMatrix(); }
      return;
    }
    // keyboard pan / rotate in build mode
    const k = this.keys, g = this.orbitGoal;
    const pan = (k.has('KeyW') ? 1 : 0) - (k.has('KeyS') ? 1 : 0), strafe = (k.has('KeyD') ? 1 : 0) - (k.has('KeyA') ? 1 : 0);
    if (pan || strafe) { const s = Math.sin(g.yaw), c = Math.cos(g.yaw), v = h * (20 + g.dist * 0.4); g.target[0] += (-s * pan + c * strafe) * v; g.target[2] += (-c * pan - s * strafe) * v; }
    if (k.has('ArrowLeft')) g.yaw -= h * 1.4; if (k.has('ArrowRight')) g.yaw += h * 1.4;
    if (k.has('ArrowUp')) g.pitch += h; if (k.has('ArrowDown')) g.pitch -= h;
    if (k.has('Equal') || k.has('NumpadAdd')) g.dist *= 1 - h * 1.5; if (k.has('Minus') || k.has('NumpadSubtract')) g.dist *= 1 + h * 1.5;
    g.pitch = clamp(g.pitch, 0.06, 1.48); g.dist = clamp(g.dist, 10, 240);
    g.target[0] = clamp(g.target[0], -16, this.world.W + 16); g.target[2] = clamp(g.target[2], -16, this.world.D + 16); g.target[1] = clamp(g.target[1], 0, this.world.H);
    if (pan || strafe || ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Equal', 'NumpadAdd', 'Minus', 'NumpadSubtract'].some((c) => k.has(c))) this._hand();
    // a slow drift on the opening view until the visitor touches anything
    if (this.ui.intro) { this._introT += h; if (this._introT > 5.2) this.skipIntro(); }
    if (!this._userActed && !this.ui.intro && !this.reduced && !this.frozen && this.ui.template === 'tokyo') { this._drift = (this._drift || 0) + h; g.yaw = this._yaw0 + Math.sin(this._drift * 0.05) * DRIFT; }
    if (this._ease > 0) this._ease = Math.max(0, this._ease - h * 0.55);
    const o = this.orbit, soft = this.ui.intro ? 0.35 + this._introT * 0.42 : 12 - 10 * Math.min(1, (this._ease || 0) * 1.6), a = this.reduced ? 1 : 1 - Math.exp(-h * soft);
    o.yaw += (g.yaw - o.yaw) * a; o.pitch += (g.pitch - o.pitch) * a; o.dist += (g.dist - o.dist) * a;
    for (let i = 0; i < 3; i++) o.target[i] += (g.target[i] - o.target[i]) * a;
    const cp = Math.cos(o.pitch);
    const dx = Math.sin(o.yaw) * cp, dy = Math.sin(o.pitch), dz = Math.cos(o.yaw) * cp;
    // keep the camera out of buildings: if the eye would sit inside a solid block, slide it toward the target until it is in the open
    let dist = o.dist;
    const solidAt = (d) => { const x = o.target[0] + dx * d, y = o.target[1] + dy * d, z = o.target[2] + dz * d; for (const [ox, oy, oz] of [[0, 0, 0], [0.35, 0, 0], [-0.35, 0, 0], [0, 0.35, 0], [0, -0.35, 0], [0, 0, 0.35], [0, 0, -0.35]]) { const b = this.world.get(Math.floor(x + ox), Math.floor(y + oy), Math.floor(z + oz)); if (b && SOLID[b]) return true; } return false; };
    if (solidAt(dist)) { let d = dist; while (d > 2 && solidAt(d)) d -= 0.5; dist = Math.max(2, d); }
    this._camD = this._camD === undefined || this.reduced ? dist : (dist < this._camD ? dist : this._camD + (dist - this._camD) * Math.min(1, h * 4));
    dist = this._camD;
    cam.position.set(o.target[0] + dx * dist, o.target[1] + dy * dist, o.target[2] + dz * dist);
    cam.lookAt(o.target[0], o.target[1], o.target[2]);
    const fov = this.ui.photo ? this.ui.fov : 45;
    if (cam.fov !== fov) { cam.fov = fov; cam.updateProjectionMatrix(); }
  }
  // portrait screens need the orbit camera further out to fit the block
  _aspectK() { const r = this.stage.getBoundingClientRect(); const a = r.width / Math.max(1, r.height); return clamp(1.45 / a, 1, 2.1); }
  camera(preset) {
    if (preset && PRESETS[preset]) {
      if (preset !== 'opening') this._userActed = true;
      const p = PRESETS[preset];
      if (p.walk) {
        if (this.ui.mode !== 'walk') { this.ui.mode = 'walk'; this.renderer.setGhost(null); }
        const [x, z, tx, ty, tz] = p.walk;
        this.walker.spawn(x, z, 0);
        const e = this.walker.eye();
        this.walker.yaw = Math.atan2(-(tx - x), -(tz - z)); this.walker.pitch = Math.atan2(ty - e[1], Math.hypot(tx - x, tz - z));
      } else {
        if (this.ui.mode !== 'build') { this.ui.mode = 'build'; }
        const v = () => (preset === 'opening' ? this._opening() : { target: [...p.target], yaw: p.yaw, pitch: p.pitch, dist: p.dist * this._aspectK() });
        this.orbitGoal = v(); this.orbit = v();
      }
      this._cameraStep(0);
      this.emit();
    }
    const c = this.renderer.camera;
    return { mode: this.ui.mode, pos: c.position.toArray(), yaw: this.ui.mode === 'walk' ? this.walker.yaw : this.orbit.yaw };
  }

  // ---------------- picking + tools ----------------
  _ray(px, py) {
    const r = this.stage.getBoundingClientRect();
    const ndc = new THREE.Vector2((px / r.width) * 2 - 1, -(py / r.height) * 2 + 1);
    this.raycaster.setFromCamera(ndc, this.renderer.camera);
    return this.raycaster.ray;
  }
  pick(px, py) {
    const walk = this.ui.mode === 'walk';
    const ray = walk ? { origin: this.renderer.camera.position, direction: this.renderer.camera.getWorldDirection(new THREE.Vector3()) } : this._ray(px, py);
    const o = ray.origin, d = ray.direction;
    return this.world.raycast(o.x, o.y, o.z, d.x, d.y, d.z, walk ? 11 : 400);
  }
  // the cell a placement would fill for this hit
  _placeCell(h) { return h.ground ? [h.x, 0, h.z] : [h.x + h.nx, h.y + h.ny, h.z + h.nz]; }
  _selectedId() {
    let id = this.ui.hotbar[this.ui.slot];
    const b = BLOCKS[id];
    if (b && b.base) { // stairs face away from the viewer
      const yaw = this.ui.mode === 'walk' ? this.walker.yaw : this.orbit.yaw;
      const fx = -Math.sin(yaw), fz = -Math.cos(yaw);
      const dir = Math.abs(fx) > Math.abs(fz) ? (fx > 0 ? 'E' : 'W') : (fz > 0 ? 'S' : 'N');
      id = stairFor(b.base, dir);
    }
    return id;
  }
  _canPlaceAt(x, y, z) {
    if (!this.world.inside(x, y, z)) return false;
    if (this.ui.mode === 'walk' && SOLID[this._selectedId()] && overlapsBox(x, y, z, this.walker.box())) return false;
    return true;
  }
  applyTool(tool, h, opts = {}) {
    if (!h) return false; this._turn = 0;
    const ed = this.editor, now = this.sim.t;
    if (tool === 'place') {
      const [x, y, z] = this._placeCell(h);
      if (!this._canPlaceAt(x, y, z)) return false;
      const id = this._selectedId();
      if (ed.place(x, y, z, id)) { this.audio.pop(now, BLOCKS[id].sound); this.renderer.pop(x, y, z, id); this.puff(x, y, z, 7, id); this._catNotice(x, y, z); this._placed(tool); return true; }
    } else if (tool === 'remove') {
      if (h.ground) return false;
      if (ed.remove(h.x, h.y, h.z)) { this.audio.thud(BLOCKS[h.id].sound); this.puff(h.x, h.y, h.z, 16, h.id); this._placed(tool); return true; }
    } else if (tool === 'paint') {
      if (h.ground) return false;
      if (ed.place(h.x, h.y, h.z, this._selectedId())) { this.audio.pop(now, 'paint'); this.renderer.pop(h.x, h.y, h.z, this._selectedId()); this.puff(h.x + h.nx * 0.6, h.y, h.z + h.nz * 0.6, 8, this._selectedId()); this._placed(tool); return true; }
    } else if (tool === 'pick') {
      if (h.ground || !h.id) return false;
      let id = h.id; const b = BLOCKS[id]; if (b.base) id = ID[b.base + 'N']; if (b.hidden && !b.base) return false;
      const hb = this.ui.hotbar.slice(); const ex = hb.indexOf(id);
      if (ex >= 0) this.ui.slot = ex; else hb[this.ui.slot] = id;
      this.ui.hotbar = hb; lsSet('hotbar', hb); this.audio.click();
      if (!opts.keepTool) this.ui.tool = 'place';
      this.toast(BLOCKS[id].name, 1200); this.emit(); return true;
    } else if (tool === 'stamp') {
      const s = this._stampFor(h); if (!s) return false;
      const [x, y, z] = this._placeCell(h);
      if (ed.stamp(s.st, x, y, z, s.rot)) { const rs = rotateStamp(s.st, s.rot), ox = x - Math.floor(rs.w / 2), oz = z - Math.floor(rs.d / 2); this.audio.drop(rs.w * rs.h * rs.d); this.renderer.popStamp(rs, ox, y, oz); const ids = rs.data.filter((b) => b); for (let k = 0; k < 22; k++) this.puff(ox + Math.random() * rs.w - 0.5, y, oz + Math.random() * rs.d - 0.5, 1, ids[(Math.random() * ids.length) | 0]); this._catNotice(x, y, z); this._placed(tool); if (!this.ui.doing) this.toast(`${s.st.name} placed`, 2600, 'undo'); return true; }
    }
    return false;
  }
  _stampFor(h) {
    const st = this.ui.stamp; if (!st) return null;
    let rot = this.ui.stampRot;
    if (st.d === 1 && st.letter && h && !h.ground && h.ny === 0) rot = h.nz > 0 ? 0 : h.nx < 0 ? 1 : h.nz < 0 ? 2 : 3;
    return { st, rot };
  }
  _shapeCells(a, b) {
    const H = this.ui.boxH;
    const box = [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.min(a[2], b[2]), Math.max(a[0], b[0]), Math.max(a[1], b[1]), Math.max(a[2], b[2])];
    if (H > 0) box[4] += H; else if (H < 0) box[1] += H;
    return box;
  }
  _commitShape(tool, a, b) {
    const ed = this.editor; const box = this._shapeCells(a, b);
    let n = 0;
    if (tool === 'box') n = ed.box([box[0], box[1], box[2]], [box[3], box[4], box[5]], this.ui.boxMode === 'clear' ? 0 : this._selectedId());
    else if (tool === 'line') n = ed.line(a, b, this.ui.boxMode === 'clear' ? 0 : this._selectedId(), 1 + Math.max(0, this.ui.boxH));
    else if (tool === 'select') { this.ui.selection = box; this.emit(); return; }
    if (n) { if (this.ui.boxMode === 'clear') this.audio.thud(); else { this.audio.drop(n); for (let k = 0; k < 24; k++) this.puff(a[0] + (b[0] - a[0]) * Math.random(), b[1], a[2] + (b[2] - a[2]) * Math.random(), 1, this._selectedId()); this._catNotice(b[0], b[1], b[2]); this._placed(); } this.toast(`${this.ui.boxMode === 'clear' ? 'Cleared' : 'Built'} ${n} ${n === 1 ? 'block' : 'blocks'}`, 3200, 'undo'); }
  }
  shapeAnchor(h, tool) { if (!h) return null; return (this.ui.boxMode === 'clear' && tool !== 'select') || (tool === 'select' && !h.ground) ? [h.x, Math.max(0, h.y), h.z] : this._placeCell(h); }
  copySelection() { const s = this.ui.selection; if (!s) return; const st = this.editor.copy([s[0], s[1], s[2]], [s[3], s[4], s[5]], 'Clipboard'); this.clipboard = st; this.set({ stamp: st, stampRot: 0, tool: 'stamp', selection: null }); this.renderer.setGhost(null); this.toast('Copied. Click to paste, R to rotate', 2600); }
  clearSelection() { const s = this.ui.selection; if (!s) return; this.editor.box([s[0], s[1], s[2]], [s[3], s[4], s[5]], 0); this.audio.thud(); this.toast('Selection cleared', 3200, 'undo'); this.set({ selection: null }); this.renderer.setGhost(null); }
  fillSelection() { const s = this.ui.selection; if (!s) return; this.editor.box([s[0], s[1], s[2]], [s[3], s[4], s[5]], this._selectedId()); this.audio.pop(this.sim.t); this.set({ selection: null }); this.renderer.setGhost(null); }
  setTool(t) { if (!TOOLS.includes(t)) return; if (t === 'stamp' && !this.ui.stamp) this.ui.stamp = this.stamps[0]; this.ui.tool = t; this.drag = null; if (t !== 'select') this.ui.selection = null; this.renderer.setGhost(null); this.renderer.setStampGhost(null); this.audio.click(); this.emit(); }
  setStamp(st) { this.ui.stamp = st; this.ui.stampRot = 0; this.ui.tool = 'stamp'; this.emit(); }
  letter(ch, neon) { const s = letterStamp(ch, neon, null); if (s) { s.letter = true; this.setStamp(s); } }
  undo() { if (this.editor.undo()) { this.audio.click(); this.toast('Undone', 2600, 'redo'); } else this.toast('Nothing to undo', 1200); }
  redo() { if (this.editor.redo()) { this.audio.click(); this.toast('Redone', 2600, 'undo'); } }
  _placed(tool = this.ui.tool) { this._userActed = true; this._reqT = 0; this._missed = !!this.request && this.ui.doing === this.request.id && tool === this.request.tool; }
  _edited() { this.ui.canUndo = this.editor.canUndo; this.ui.canRedo = this.editor.canRedo; this._dirtySave = true; this._saveT = performance.now(); clearTimeout(this._autoT); this._autoT = setTimeout(() => { if (this._dirtySave && this.running) this.autosave(); }, 2000); this.emit(); }

  // ---------------- saves ----------------
  autosave() {
    const data = encodeWorld(this.world, { template: this.ui.template, woken: [...this.woken], saved: Date.now() });
    if (!lsSet('auto', data)) { this.toast('Browser storage is full. Use Export to keep your build.', 4000); return false; }
    this._dirtySave = false; return true;
  }
  slots() { return [1, 2, 3].map((i) => { const s = lsGet('slot' + i); return s ? { i, name: s.name || `Slot ${i}`, saved: s.saved || 0 } : { i, empty: true }; }); }
  saveSlot(i, name) {
    const data = encodeWorld(this.world, { template: this.ui.template, woken: [...this.woken], saved: Date.now(), name: (name || `Slot ${i}`).slice(0, 32) });
    if (lsSet('slot' + i, data)) this.toast(`Saved to ${data.name}`); else this.toast('Browser storage is full. Use Export instead.', 4000);
    this.emit();
  }
  loadSlot(i) { const s = lsGet('slot' + i); if (!s) return; try { const w = decodeWorld(s); this.wakeQ.length = 0; this.ui.template = s.template || 'tokyo'; this._catchUp(w, s.woken); this._load(w); this.toast(`Loaded ${s.name || 'slot ' + i}`); } catch (e) { this.toast('That save could not be read'); } }
  deleteSlot(i) { lsDel('slot' + i); this.emit(); }
  exportJSON() { return JSON.stringify(encodeWorld(this.world, { template: this.ui.template, woken: [...this.woken], saved: Date.now(), name: 'MACHI export' })); }
  importJSON(text) {
    try { const o = parseImport(text), w = decodeWorld(o); this.woken = new Set(Array.isArray(o.woken) ? o.woken : Object.keys(REGIONS)); this.wakeQ.length = 0; if (w.W !== this.world.W || w.H !== this.world.H || w.D !== this.world.D) { const big = new (this.world.constructor)(this.world.W, this.world.H, this.world.D); for (let y = 0; y < Math.min(w.H, big.H); y++) for (let z = 0; z < Math.min(w.D, big.D); z++) for (let x = 0; x < Math.min(w.W, big.W); x++) big.setRaw(x, y, z, w.get(x, y, z)); big.meta = w.meta; big.relight(); this._load(big); } else this._load(w); this.toast('Imported'); return true; }
    catch (e) { this.toast(`Import failed: ${e.message}`, 3500); return false; }
  }
  newWorld(template) {
    const T = TEMPLATES[template]; if (!T) return;
    this.ui.reqProgress = 0; this.ui.reqDone = null; this.ui.doing = null; this.ui.show = null; this._show = null; this.sim.shows = []; this.wakeQ.length = 0; this.woken = new Set(); this._finT = 0; this._askT = null;
    if (template === 'tokyo') { this.req.done = []; this.req.off = false; this.req.open = true; lsSet('story', this.req); }
    this.ui.template = template; this.audio.warmth = this._warmth(); this._load(T.make());
    this.ui.rain = false; this.ui.snow = false;
    if (template === 'tokyo') { this.ui.hour = DH; this.ui.drift = true; this._userActed = false; this.camera('opening'); if (!this.reduced) this._startIntro(); else this._askSoon(0.4); }
    else { this.ui.hour = template === 'bloom' ? 20.4 : template === 'district' ? 19.2 : 16.6; this.ui.drift = false; this.camera(template === 'bloom' ? 'night' : 'south'); }
    this.toast(T.name);
    this.autosave();
  }
  _load(w) {
    this.world = w; this._turn = 0;
    this.editor.setWorld(w); this.walker.world = w; this.walker = Object.assign(new Walker(w), {});
    this.renderer.setWorld(w); this.renderer.flush();
    this._initCat(); this._initPetals(); this._populate();
    this.ui.selection = null; this.ui.canUndo = false; this.ui.canRedo = false;
    if (this.ui.mode === 'walk') { const sp = (w.meta && w.meta.spawn) || { x: 48, z: 48, yaw: 0 }; this.walker.spawn(sp.x, sp.z, sp.yaw); }
    this.emit();
  }
  saveSettings(patch) {
    Object.assign(this.settings, patch); lsSet('settings', this.settings);
    if ('sound' in patch) this.audio.setOn(patch.sound);
    if ('music' in patch) { this.audio.resume(); this.audio.setMusic(patch.music); }
    if ('quality' in patch) { this._rich(); this.renderer.setQuality(this.resolveQuality()); this.ui.quality = this.renderer.qualityName; this._initPetals(); if (this.running && !this.drying) this.draw(0); }
    this.emit();
  }
  // ---------------- frame loop ----------------
  _applyEnv() {
    const e = envAt(this.ui.hour);
    this.renderer.setEnv(e);
    this.renderer.U.uWet.value = this.sim.wet; this.renderer.U.uSnow.value = this.sim.snow;
    this.renderer.U.uTime.value = this.sim.t;
    this.env = e;
  }
  _frame(now) {
    if (!this.running) return;
    this._raf = requestAnimationFrame((t) => this._frame(t));
    if (!this._pace(now)) return; const dt = Math.min(0.1, (now - this._last) / 1000); this._last = now;
    if (this.drying) { this._dry(); return; }
    if (this.hidden || this.paused || this.frozen) { if (!this.hidden && this._fit()) this.draw(0); return; }
    this.frameT += dt;
    this.pad.step(dt);
    const H = 1 / 60;
    let acc = (this._acc || 0) + dt, n = 0;
    while (acc >= H && n < 6) { this.simTick(H); acc -= H; n++; }
    this._acc = acc;
    this._fit(); this._govern(dt); // a new size empties the canvas: always before the picture, never after it
    this.draw(dt);
    if (this._dirtySave && performance.now() - this._saveT > 2000) this.autosave();
    if (now - (this._reqT || 0) > 500) { this._reqT = now; this._checkRequest(); }
  }
  // before the first picture: the people, the street, what grows on it, and the shaders of all that (they are read meanwhile, on the driver's own threads)
  _dry() {
    const R = this.renderer, T = performance.now(), gone = () => !this.running, go = (it) => { let end; do end = it.next().done; while (!end && performance.now() - T < 8); return end; };
    if (this._step === 0) { if (go(this._it || (this._it = R.folk(this.life.people, this.sim.cat)))) { this._it = null; this._step = 1; this._read = R.warm(gone); } return; }
    if (this._step === 1) { if (!R.processDirty(12)) this._step = 2; return; }
    if (this._step === 2) { if (go(this._it || (this._it = R.grown()))) { this._it = null; this._step = 3; this._read.then(() => R.warm(gone)).then(() => { this.dried = true; }); } return; }
    if (this.dried) { this.drying = false; R.flush(); }
  }
  draw(dt = 1 / 60, full = false) {
    const R = this.renderer;
    this._applyEnv();
    const focus = this.hit ? [this.hit.x, this.hit.y, this.hit.z] : this.ui.mode === 'walk' ? this.walker.pos : this.orbit.target;
    R.processDirty(full ? 1e9 : 5, focus);
    if (R.wiresDirty || this.world.version !== this._wv) { if (!R.world.dirty.some((d) => d)) { R._buildWires(); R._refreshEntityLight(); this._wv = this.world.version; } }
    R.setTrain(this._trainState());
    R.setPetals(this.sim.petals, this.sim.nPetals);
    const F = this.sim.sparks, SP = this.sparkP, SC = this.sparkC, ns = Math.min(900, F.length);
    for (let i = 0; i < ns; i++) { const q = F[i], k = q.life / q.max; SP[i * 3] = q.p[0]; SP[i * 3 + 1] = q.p[1]; SP[i * 3 + 2] = q.p[2]; SC[i * 4] = q.col[0]; SC[i * 4 + 1] = q.col[1]; SC[i * 4 + 2] = q.col[2]; SC[i * 4 + 3] = q.glow === 2 ? -(100 * Math.max(1, Math.round(34 * Math.min(1, (1 - k) * 5) * k)) + q.size * (1 + (1 - k) * 2.6)) : q.glow ? -q.size * Math.min(1, k * 1.8) : q.size * Math.min(1, k * 2.5); }
    R.setSparks(SP, SC, ns);
    const walkers = this.life.people, sh = walkers.map((p) => [p.x, p.sit > 0.5 ? p.y - 0.6 : p.y, p.z, 0.62 * (p.look.scale || 1)]);
    if (this.sim.cat) sh.push([this.sim.cat.x, this.sim.cat.y, this.sim.cat.z, 0.42]);
    const asker = this.life.asker, up = !!this.life.gather;
    const C = R.camera.position, shy = this.ui.mode === 'walk' ? 0.9 : 4; // (nobody's back fills the lens)
    R.setPeople(walkers.map((p) => ({ ...p, hidden: Math.hypot(p.x - C.x, p.z - C.z) < shy && C.y < p.y + 6, asking: p.id === asker, talking: p.id === asker && p.talkT > 0, lookUp: up ? 1 : 0 })), this.sim.cat, this.sim.t); R.setShadows(sh);
    R.setSnow(this.sim.snow);
    this._spotStep();
    R.setRain(this.sim.wet > 0.05, Math.min(1, this.sim.wet * 1.2));
    this._updateHover();
    const t = this._trainState();
    let trainLoud = 0;
    if (t.on) { const c = R.camera.position; const dz = Math.max(0, Math.abs(c.z - (t.z - t.dir * R.train.len / 2)) - R.train.len / 2); trainLoud = clamp(1 - Math.hypot(c.x - t.x, c.y - t.y, dz) / 160, 0, 1); }
    this.audio.update(this.held ? 0 : dt, { rain: this.sim.wet, train: this.held ? 0 : trainLoud, night: this.env.night, snow: this.sim.snow, people: this.life.people.length, warmth: this._warmth() });
    const ui = this.ui;
    const tilt = this.settings.tilt && ui.mode === 'build' && !this.touch ? (ui.photo ? ui.tilt : 0.45) : ui.photo ? ui.tilt : 0;
    R.render({ tilt, focus: 0.55, bloom: 0.8, vignette: ui.photo ? 0.4 : 0.28, fog: ui.mode === 'walk' ? 0.0042 : 0.0026 });
  }
  // the "here" marker and the pin over whoever is asking
  _spotStep() {
    const r = this.request, ui = this.ui, R = this.renderer;
    const on = r && ui.doing === r.id && !ui.reqDone && !ui.show && !ui.photo && ui.mode === 'build';
    if (on && r.spot) {
      const [x, y, z] = r.spot, box = r.id === 'floor' || r.id === 'crates' ? [61, 4, 21, 66, 6, 38] : r.id === 'shop' ? [60, 5, 31, 67, 8, 39] : r.id === 'mural' ? [33, 4, 25, 33, 8, 38] : r.id === 'ramen' ? [34, 8, 40, 45, 9, 40] : r.id === 'canal' ? [18, 4, 80, 38, 6, 84] : r.id === 'garden' ? [30, 23, 54, 37, 25, 61] : [x - 2, y, z - 2, x + 2, y + 2, z + 2];
      R.setSpot(box, this.sim.t);
    } else if (r && r.walk && ui.mode === 'walk' && !ui.reqDone) R.setSpot([12, 4, 37, 18, 9, 41], this.sim.t);
    else R.setSpot(null);
    // screen position of the asker's head
    const pin = this.pinEl; if (!pin) return;
    const p = r && !ui.reqDone && !ui.show && !ui.intro && this.life.asker && ui.doing !== r.id ? this.life.has(this.life.asker) : null;
    if (!p) { pin.style.opacity = 0; pin.style.pointerEvents = 'none'; return; }
    const v = (this._pv || (this._pv = new THREE.Vector3())).set(p.x, p.y + 4.3 * (p.look.scale || 1), p.z).project(R.camera);
    const [w, h] = R.size, top = this.touch ? (w > h ? 112 : 164) : 0, vis = v.z < 1 && Math.abs(v.x) < 1.02 && Math.abs(v.y) < 1.02 && (0.5 - v.y * 0.5) * h > top; // on a phone not under the strip, which says the same
    pin.style.opacity = vis ? 1 : 0; pin.style.pointerEvents = vis ? 'auto' : 'none';
    const edge = !this.touch ? 0 : w > h ? 82 : 36; // on a phone never half off the glass
    if (vis) pin.style.transform = `translate(${clamp((v.x * 0.5 + 0.5) * w, edge, w - edge).toFixed(1)}px, ${((-v.y * 0.5 + 0.5) * h - (this.reduced ? 0 : Math.abs(Math.sin(this.sim.t * 2.4)) * 6)).toFixed(1)}px)`;
  }
  /** the size the stage took since the last picture. → was there a new one? */
  _fit() { const s = this._sized; if (!s) return false; this._sized = null; this.renderer.resize(s[0], s[1]); return true; }
  /** on a quick card a big screen starts sharp: more points, and _govern takes them back when pictures come late */
  _rich() { this.renderer.pixelScale = this.rich && this.settings.quality === 'auto' ? RICH : 1; }
  // a change of picture by the game itself
  _look(name) { const R = this.renderer; R.pixelScale = 1; R.setQuality(name); this._initPetals(); this.ft = 16.7; this.slowT = 0; this.ui.quality = R.qualityName; if (this.life) this.life.extras(this._extras()); this.emit(); }
  _govern(dt) {
    if (this.settings.quality !== 'auto') return;
    this.ft = this.ft * 0.95 + dt * 1000 * 0.05;
    const extra = this.renderer.pixelScale > 1; // the points a quick card got on top: gone at once unless it stays at 60 pictures a second
    if (this.ft > (extra ? 18.5 : 24)) this.slowT += dt; else this.slowT = Math.max(0, this.slowT - dt);
    this.quickT = this.ft < 17.6 ? (this.quickT || 0) + dt : 0;
    const R0 = this.renderer, own = this.rich ? RICH : 1; // a hitch took points away (a street that was still loading, another program): six quick seconds bring them back, twice at most
    if (this.quickT > 6 && R0.pixelScale < own && (this.back || 0) < 2 && R0.qualityName === this.resolveQuality()) { this.back = (this.back || 0) + 1; this.quickT = this.slowT = 0; this._rich(); R0.resize(R0.size[0], R0.size[1], true); }
    if (!this.touch && !this.rich && !this.climbed && this.renderer.qualityName === 'low') { // four quick seconds in a row: try the fuller picture, once
      if (this.quickT > 4) { this.climbed = true; const R = this.renderer; R.prepare('balanced', () => !this.running).then((ok) => { if (ok && this.running && this.settings.quality === 'auto' && R.qualityName === 'low') this._look('balanced'); }); }
    }
    if (this.slowT > 2.5) {
      this.slowT = 0;
      const R = this.renderer;
      if (this.climbed && R.qualityName === 'balanced') this._look('low'); // it was too much: back, and stay
      else if ((R.pixelScale || 1) > 0.65) { R.pixelScale = (R.pixelScale || 1) * (extra ? 0.62 : 0.8); R.resize(R.size[0], R.size[1], true); }
      else if (R.qualityName === 'high') { R.pixelScale = 1; R.setQuality('balanced'); } // a cheaper look first, at full sharpness; blur is the last resort
      else if (R.qualityName === 'balanced') { R.pixelScale = 1; R.setQuality('low'); this._initPetals(); }
      this.ui.quality = R.qualityName; this.emit();
    }
  }
  _updateHover() {
    const ui = this.ui, R = this.renderer;
    if (ui.photo || ui.reqDone || ui.intro || ui.show || (this.drag && this.drag.kind === 'sweep' && this.touch)) { R.setHover(null); R.setStampGhost(null); R.setPlaceGhost(0); this.hit = null; return; }
    let h = null;
    if (ui.mode === 'walk') h = this.pick();
    else if (this.pointer.inside && (!this.touch || ui.pad) && !(this.drag && this.drag.kind !== 'shape')) h = this.pick(this.pointer.x, this.pointer.y);
    else if (this.touch && this.drag && this.drag.kind === 'shape') h = this.drag.lastHit;
    this.hit = h;
    const name = h && !h.ground ? BLOCKS[h.id].name : '';
    if (name !== ui.hoverName) { ui.hoverName = name; this.emit(); }
    const tool = ui.mode === 'walk' ? 'place' : ui.tool;
    R.subtle = ui.mode === 'walk';
    // stamp ghost
    if (tool !== 'place') R.setPlaceGhost(0);
    if (tool === 'stamp' && h && ui.stamp) {
      const s = this._stampFor(h); const rs = this._rotCache && this._rotCache.src === s.st && this._rotCache.rot === s.rot ? this._rotCache.out : (this._rotCache = { src: s.st, rot: s.rot, out: rotateStamp(s.st, s.rot) }).out;
      const [x, y, z] = this._placeCell(h);
      R.setStampGhost(rs, [x - Math.floor(rs.w / 2), y, z - Math.floor(rs.d / 2)]);
      R.setHover(h, 'place');
      return;
    }
    R.setStampGhost(null);
    // shape preview
    if (this.drag && this.drag.kind === 'shape') {
      const b = this.shapeAnchor(h, ui.tool) || this.drag.b;
      if (b) this.drag.b = b;
      if (ui.tool === 'line') {
        const a = this.drag.a, bb = this.drag.b;
        R.setGhost([Math.min(a[0], bb[0]), Math.min(a[1], bb[1]), Math.min(a[2], bb[2]), Math.max(a[0], bb[0]), Math.max(a[1], bb[1]) + Math.max(0, ui.boxH), Math.max(a[2], bb[2])], ui.boxMode);
      } else R.setGhost(this._shapeCells(this.drag.a, this.drag.b), ui.tool === 'select' ? 'select' : ui.boxMode);
    } else if (ui.selection) R.setGhost(ui.selection, 'select');
    else R.setGhost(null);
    if (!h) { R.setHover(null); return; }
    if (tool === 'place' && !this.drag) { const [x, y, z] = this._placeCell(h); R.setPlaceGhost(this._canPlaceAt(x, y, z) ? this._selectedId() : 0, [x, y, z]); } else R.setPlaceGhost(0);
    if (tool === 'place' || (['box', 'line'].includes(tool) && ui.boxMode === 'fill')) { const [x, y, z] = this._placeCell(h); R.setHover(h.ground ? { ...h, y: -1 } : h, 'place'); R.hover.position.set(x + 0.5, y + 0.5, z + 0.5); }
    else R.setHover(h, tool === 'box' || tool === 'line' ? 'remove' : tool);
  }

  // ---------------- input ----------------
  _bind() {
    const c = this.canvas, s = this.stage;
    const on = (el, ev, f, o) => { el.addEventListener(ev, f, o); (this._unbind || (this._unbind = [])).push(() => el.removeEventListener(ev, f, o)); };
    on(c, 'pointerdown', (e) => this._down(e));
    on(window, 'pointermove', (e) => this._move(e));
    on(window, 'pointerup', (e) => this._up(e));
    on(window, 'pointercancel', (e) => this._up(e, true));
    on(c, 'pointerleave', () => { this.pointer.inside = false; });
    on(c, 'wheel', (e) => this._wheel(e), { passive: false });
    on(c, 'contextmenu', (e) => e.preventDefault());
    on(window, 'keydown', (e) => this._key(e, true));
    on(window, 'keyup', (e) => this._key(e, false));
    on(window, 'blur', () => this.rest());
    on(window, 'resize', () => { this.stick = null; this.touchJump = false; }); // a phone was turned: nothing is held any more
    this._unbind.push(onFull(() => { if (!isFull()) this.rest(); }));
    on(document, 'visibilitychange', () => { this.hidden = document.hidden; if (this.hidden) { this.rest(); this.audio.suspend(); if (this._dirtySave) this.autosave(); } else { this._last = performance.now(); this.audio.resume(); } });
    on(window, 'pagehide', () => { if (this._dirtySave) this.autosave(); });
    on(document, 'pointerlockchange', () => { this.ui.locked = document.pointerLockElement === c; this.emit(); });
    this._ro = new ResizeObserver(() => { const r = s.getBoundingClientRect(); this._sized = [r.width, r.height]; }); // taken up by the next frame
    this._ro.observe(s);
    const r = s.getBoundingClientRect(); this.renderer.resize(r.width, r.height);
  }
  _local(e) { const r = this.stage.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; }
  _down(e) {
    this.audio.resume(); this._userActed = true; if (this.ui.intro) { this.skipIntro(); return; }
    if (this.ui.photo) { /* photo mode still lets you orbit */ }
    const [x, y] = this._local(e);
    this.pointer = { x, y, inside: true };
    try { this.canvas.setPointerCapture(e.pointerId); } catch { /* fine */ }
    if (e.pointerType === 'touch') return this._touchDown(e, x, y);
    if (this.ui.mode === 'walk') {
      if (!this.ui.locked) { this.requestLock(); return; }
      const h = this.pick();
      if (e.button === 0) this.applyTool('place', h); else if (e.button === 2) this.applyTool('remove', h); else if (e.button === 1) this.applyTool('pick', h, { keepTool: true });
      return;
    }
    const tool = this.ui.tool;
    if (e.button === 0 && ['box', 'line', 'select'].includes(tool) && !e.altKey && !this.ui.photo && !this._show) {
      const h = this.pick(x, y);
      if (h) { const a = this.shapeAnchor(h, tool); this.drag = { kind: 'shape', a, b: a, x, y, id: e.pointerId }; this.set({ dragging: true }); return; }
      this.drag = { kind: 'none', id: e.pointerId }; this.toast('Start the shape on the lot. Right-drag or Alt-drag to move the camera', 2200); return;
    }
    if (e.button === 0 && !e.shiftKey && this._sweepStart(x, y, e.pointerId)) return;
    this.drag = { kind: e.button === 0 && !e.shiftKey ? 'orbit' : 'pan', x, y, sx: x, sy: y, moved: false, button: e.button, id: e.pointerId, t: performance.now() };
  }
  _move(e) {
    const [x, y] = this._local(e); if (this.ui.pad && Math.hypot(e.movementX, e.movementY) > 2) this.pad.release();
    if (e.pointerType === 'touch') return this._touchMove(e, x, y);
    if (this.ui.mode === 'walk') {
      if (this.ui.locked) { const s = 0.0024 * this.settings.sens; this.walker.yaw -= e.movementX * s; this.walker.pitch = clamp(this.walker.pitch - e.movementY * s * (this.settings.invertY ? -1 : 1), -1.5, 1.5); }
      return;
    }
    const r = this.stage.getBoundingClientRect();
    this.pointer = { x, y, inside: x >= 0 && y >= 0 && x <= r.width && y <= r.height };
    const d = this.drag; if (!d || d.kind === 'shape' || d.kind === 'none') return;
    if (d.kind === 'sweep') { this._sweep(x, y); return; }
    this._userActed = true;
    const dx = x - d.x, dy = y - d.y; d.x = x; d.y = y;
    if (Math.hypot(x - d.sx, y - d.sy) > 5) d.moved = true;
    if (!d.moved) return;
    this._orbitDrag(d.kind, dx, dy);
  }
  // Painting the wall and clearing the crates are strokes, not ten separate clicks: press on the glowing patch and sweep.
  // Anywhere else the same drag still turns the camera.
  _sweepCell(h) {
    const r = this.request; if (!h || h.ground || !r || this.ui.doing !== r.id || this.ui.show || !['paint', 'remove'].includes(r.tool) || this.ui.tool !== r.tool) return false;
    const [x0, y0, z0, x1, y1, z1] = r.box; if (h.x < x0 || h.x > x1 || h.y < y0 || h.y > y1 || h.z < z0 || h.z > z1) return false;
    const key = BLOCKS[h.id].key; return r.less ? r.ids.includes(key) : true;
  }
  _sweepStart(x, y, id) {
    if (this.ui.photo) return false; const h = this.pick(x, y); if (!this._sweepCell(h)) return false;
    this.drag = { kind: 'sweep', id, x, y, sx: x, sy: y, moved: true, done: true, seen: new Set() }; this._sweep(x, y); return true;
  }
  _sweep(x, y) {
    const d = this.drag, n = Math.max(1, Math.ceil(Math.hypot(x - d.x, y - d.y) / 12));
    for (let i = 1; i <= n; i++) { const h = this.pick(d.x + (x - d.x) * i / n, d.y + (y - d.y) * i / n); if (!this._sweepCell(h)) continue; const k = `${h.x},${h.y},${h.z}`; if (d.seen.has(k)) continue; if (this.request.less && d.seen.size && this.sim.t - d.at < 0.07) break; d.seen.add(k); d.at = this.sim.t; this.applyTool(this.ui.tool, h); }
    d.x = x; d.y = y;
  }
  // the next stroke takes the next colour, until the player picks one themselves
  _sweepEnd(d) { if (this.request && this.request.bar && d.seen.size && !this._ownColour) { this.ui.slot = (this.ui.slot + 1) % this.request.bar.length; this.emit(); } }
  _orbitDrag(kind, dx, dy) {
    this._hand();
    const g = this.orbitGoal, s = this.settings.sens;
    if (kind === 'orbit') { g.yaw -= dx * 0.0058 * s; g.pitch = clamp(g.pitch + dy * 0.0046 * s * (this.settings.invertY ? -1 : 1), 0.06, 1.48); }
    else { const k = g.dist * 0.0016, sn = Math.sin(g.yaw), cs = Math.cos(g.yaw); g.target[0] += (-cs * dx - sn * dy) * k; g.target[2] += (sn * dx - cs * dy) * k; }
  }
  _up(e, cancel = false) {
    const [x, y] = this._local(e);
    if (e.pointerType === 'touch') return this._touchUp(e, x, y, cancel);
    const d = this.drag; this.drag = null;
    if (d && d.kind === 'sweep') { this._sweepEnd(d); return; }
    if (!d || cancel || this.ui.mode === 'walk') return;
    if (d.kind === 'none') return;
    if (d.kind === 'shape') { this.set({ dragging: false }); if (d.a && d.b) this._commitShape(this.ui.tool, d.a, d.b); return; }
    if (!d.moved && this._show) { this.nudge(); return; }
    if (!d.moved && !this.ui.photo) {
      const h = this.pick(x, y);
      if (d.button === 0) this.applyTool(this.ui.tool, h);
      else if (d.button === 2) this.applyTool('remove', h);
      else if (d.button === 1) this.applyTool('pick', h);
    }
  }
  _wheel(e) {
    e.preventDefault(); this._userActed = true;
    if (e.altKey || this.ui.mode === 'walk') { const n = this.ui.hotbar.length; this.ui.slot = (this.ui.slot + (e.deltaY > 0 ? 1 : n - 1)) % n; this.emit(); return; }
    if (this.drag && this.drag.kind === 'shape') { this.ui.boxH = clamp(this.ui.boxH + (e.deltaY < 0 ? 1 : -1), -30, 40); this.emit(); return; }
    this._hand();
    const g = this.orbitGoal; g.dist = clamp(g.dist * Math.exp(e.deltaY * 0.0012), 10, 240);
  }
  _key(e, down) {
    const code = e.code;
    if (!down) { this.keys.delete(code); return; } // always release, even when focus is in a field
    const t = e.target;
    if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable)) {
      if (code === 'Escape' && this.ui.panel) { e.preventDefault(); this.closePanel(); }
      return;
    }
    this.audio.resume(); this._userActed = true; if (this.ui.intro && code !== 'Tab') { this.skipIntro(); return; }
    if (code === 'Space' && !e.repeat) this._jumpPressed = true;
    if (!e.repeat) this.keys.add(code); // a key still held when the picture changes hands must be pressed again
    const ctrl = e.ctrlKey || e.metaKey;
    if (ctrl && code === 'KeyZ') { e.preventDefault(); if (e.shiftKey) this.redo(); else this.undo(); return; }
    if (ctrl && code === 'KeyY') { e.preventDefault(); this.redo(); return; }
    if (ctrl && code === 'KeyC') { if (this.ui.selection) { e.preventDefault(); this.copySelection(); } return; }
    if (ctrl && code === 'KeyV') { if (this.clipboard) { e.preventDefault(); this.setStamp(this.clipboard); } return; }
    if (ctrl) return;
    if (code === 'Tab') { e.preventDefault(); this.setMode(this.ui.mode === 'walk' ? 'build' : 'walk'); return; }
    if (code === 'Escape') { if (this.ui.panel) this.closePanel(); else if (this.ui.photo) this.set({ photo: false }); else if (this.ui.selection) { this.set({ selection: null }); this.renderer.setGhost(null); } else if (this.ui.mode !== 'walk' || !this.ui.locked) this.set({ panel: 'menu' }); return; }
    if (e.repeat) return;
    if (this._show && this.ui.mode !== 'walk' && (code === 'Space' || code === 'Enter')) { e.preventDefault(); this.nudge(); return; }
    const digit = /^Digit([1-9])$/.exec(code);
    if (digit) { this.ui.slot = +digit[1] - 1; this._ownColour = true; this.emit(); return; }
    if (code === 'KeyE') { e.preventDefault(); this.keys.clear(); this.set({ panel: this.ui.panel === 'palette' ? null : 'palette' }); if (document.pointerLockElement) document.exitPointerLock(); return; }
    if (code === 'Slash' || code === 'KeyH') { this.set({ panel: this.ui.panel === 'help' ? null : 'help' }); return; }
    if (code === 'KeyO') { this.set({ photo: !this.ui.photo, panel: null }); return; }
    if (this.ui.mode !== 'build') return;
    if (e.shiftKey && code === 'KeyX') { this.editor.mirrorX = !this.editor.mirrorX; this.set({ mirrorX: this.editor.mirrorX }); return; }
    if (e.shiftKey && code === 'KeyZ') { this.editor.mirrorZ = !this.editor.mirrorZ; this.set({ mirrorZ: this.editor.mirrorZ }); return; }
    const map = { KeyP: 'place', KeyX: 'remove', KeyC: 'paint', KeyI: 'pick', KeyB: 'box', KeyL: 'line', KeyM: 'select', KeyT: 'stamp' };
    if (map[code]) { this.setTool(map[code]); return; }
    if (code === 'KeyR') { this.set({ stampRot: (this.ui.stampRot + 1) % 4 }); return; }
    if (code === 'KeyF') { this.set({ boxMode: this.ui.boxMode === 'fill' ? 'clear' : 'fill' }); return; }
    if (code === 'Delete' || code === 'Backspace') { if (this.ui.selection) this.clearSelection(); return; }
  }
  /** somebody rang, or the window is gone. Walking, and on a phone always, the town waits behind its menu; at a desk building just goes on */
  rest() {
    const ui = this.ui; this.keys.clear(); this.stick = null; this.touchJump = false;
    if (!ui.panel && !ui.photo && !ui.intro && !ui.show && (this.touch || ui.mode === 'walk')) this.set({ panel: 'menu' });
  }
  // ---- touch ----
  _touchDown(e, x, y) {
    this.touches.set(e.pointerId, { x, y, sx: x, sy: y, t: performance.now() });
    if (this.ui.mode === 'walk') return; // walk mode uses the on-screen controls (handled in the UI layer) + look drag
    if (this.touches.size === 1) {
      const tool = this.ui.tool;
      if (this._sweepStart(x, y, e.pointerId)) return;
      this.drag = { kind: 'touch', id: e.pointerId, moved: false, t: performance.now(), sx: x, sy: y, x, y };
      clearTimeout(this._lp);
      if (!this.ui.photo && !this._show) this._lp = setTimeout(() => { const d = this.drag; if (d && d.kind === 'touch' && !d.moved) { d.done = true; const h = this.pick(d.sx, d.sy); if (['box', 'line', 'select'].includes(tool)) { this.shapeTap(h, true); } else if (this.applyTool('remove', h)) { try { navigator.vibrate && navigator.vibrate(12); } catch { /* fine */ } } } }, 480);
    } else { clearTimeout(this._lp); if (this.drag && this.drag.kind === 'sweep') { this._sweepEnd(this.drag); this.drag.kind = 'touch'; } if (this.drag) this.drag.moved = true; this._pinch = null; }
  }
  _touchMove(e, x, y) {
    const t = this.touches.get(e.pointerId); if (!t) return;
    const dx = x - t.x, dy = y - t.y; t.x = x; t.y = y;
    if (this.ui.mode === 'walk') { if (this.lookId === e.pointerId) { const s = 0.005 * this.settings.sens; this.walker.yaw -= dx * s; this.walker.pitch = clamp(this.walker.pitch - dy * s * (this.settings.invertY ? -1 : 1), -1.4, 1.4); } return; }
    if (this.touches.size === 1) {
      const d = this.drag; if (!d) return;
      if (d.kind === 'sweep') { this._sweep(x, y); return; }
      if (Math.hypot(x - d.sx, y - d.sy) > 9) { d.moved = true; clearTimeout(this._lp); }
      if (d.moved) this._orbitDrag('orbit', dx * 1.2, dy * 1.2);
    } else if (this.touches.size === 2) {
      const [a, b] = [...this.touches.values()];
      const mid = [(a.x + b.x) / 2, (a.y + b.y) / 2], dist = Math.hypot(a.x - b.x, a.y - b.y);
      if (this._pinch) { this._orbitDrag('pan', mid[0] - this._pinch.mid[0], mid[1] - this._pinch.mid[1]); const g = this.orbitGoal; g.dist = clamp(g.dist * this._pinch.dist / Math.max(20, dist), 10, 240); }
      this._pinch = { mid, dist };
    }
  }
  _touchUp(e, x, y, cancel) {
    const t = this.touches.get(e.pointerId); this.touches.delete(e.pointerId);
    if (this.lookId === e.pointerId) this.lookId = null;
    if (this.touches.size < 2) this._pinch = null;
    const d = this.drag;
    if (!d || d.id !== e.pointerId) return;
    clearTimeout(this._lp); this.drag = null;
    if (d.kind === 'sweep') { this._sweepEnd(d); return; }
    if (this._show && !d.moved && !cancel && this.ui.mode !== 'walk') { this.nudge(); return; }
    if (cancel || d.moved || d.done || this.ui.mode === 'walk' || this.ui.photo) return;
    const h = this.pick(x, y);
    if (['box', 'line', 'select'].includes(this.ui.tool)) this.shapeTap(h);
    else this.applyTool(this.ui.tool, h);
  }
  // touch: shapes are made with two taps (first corner, second corner)
  shapeTap(h) {
    if (!h) return;
    const tool = this.ui.tool, a = this.shapeAnchor(h, tool);
    if (!this._shapeA) { this._shapeA = a; this.renderer.setGhost([...a, ...a], tool === 'select' ? 'select' : this.ui.boxMode); this.toast(this.ui.pad ? 'Now press A on the opposite corner' : 'Now tap the opposite corner', 1600); }
    else { const A = this._shapeA; this._shapeA = null; this._commitShape(tool, A, a); this.renderer.setGhost(null); }
  }
  get pendingCorner() { return !!this._shapeA; }

  // ---------------- test hook ----------------
  _exposeHook() {
    const g = this;
    window.__game = {
      id: 'machi',
      state: () => ({ mode: g.ui.mode, tool: g.ui.tool, hour: +g.ui.hour.toFixed(2), slot: g.ui.slot, hotbar: g.ui.hotbar.map((i) => BLOCKS[i].key), walker: { pos: g.walker.pos.map((v) => +v.toFixed(3)), onGround: g.walker.onGround, fly: g.walker.fly }, cat: g.sim.cat && { x: +g.sim.cat.x.toFixed(2), y: +g.sim.cat.y.toFixed(2), z: +g.sim.cat.z.toFixed(2), state: g.sim.cat.state }, train: g._trainState(), undo: g.editor.undoStack.length, redo: g.editor.redoStack.length, quality: g.renderer.qualityName, stats: { ...g.renderer.stats }, dirty: g.world.dirty.reduce((a, b) => a + b, 0), coach: g.ui.coach, rain: g.ui.rain, petals: g.sim.nPetals }),
      advance(sec) { const H = 1 / 60; const n = Math.round(sec / H); for (let i = 0; i < n; i++) g.simTick(H); g.draw(H, true); return this.state(); },
      pause() { g.frozen = true; }, resume() { g.frozen = false; g._last = performance.now(); },
      input: { key: (code, down = true) => g._key({ code, target: document.activeElement, preventDefault() {}, ctrlKey: false, metaKey: false, shiftKey: false, repeat: false }, down), keys: g.keys, stick: (x, y) => { g.stick = x === null ? null : { x, y }; } },
      reset() { g.newWorld('tokyo'); g.skipIntro(); return this.state(); },
      game: g, skipIntro: () => g.skipIntro(), favour: (a) => g.requestAction(a),
      finish: () => { const r = g.request; if (r) g.completeRequest(r); return r && r.id; },
      skipShow: () => g.skipShow(), sweep: (pts) => { const [a, ...b] = pts; const ok = g._sweepStart(a[0], a[1], 1); if (ok) { for (const p of b) { g.sim.t += 0.1; g._sweep(p[0], p[1]); } const d = g.drag; g.drag = null; g._sweepEnd(d); } return ok; },
      jump: (n) => { const { patches } = sleepingBlock(); g.newWorld('tokyo'); g.skipIntro(); for (let i = 0; i < n; i++) { const r = REQUESTS[i]; g.req.done.push(r.id); for (const q of [...(r.wakesFirst || []), ...r.wakes]) for (const [x, y, z, b] of wakeList(g.world, patches, q)) g.world.setRaw(x, y, z, b); } g.world.relight(); g._populate(); g.audio.warmth = g._warmth(); g.ui.hour = g._storyHour(); g.renderer.flush(); g._askT = null; g._ask(true); },
      template: (t) => g.newWorld(t),
      setMode: (m) => { g.setMode(m); if (m === 'walk') { try { document.exitPointerLock(); } catch { /* fine */ } } return g.ui.mode; },
      place: (x, y, z, id) => { const b = typeof id === 'string' ? ID[id] : id; return g.editor.place(x, y, z, b); },
      remove: (x, y, z) => g.editor.remove(x, y, z),
      box: (a, b, id) => g.editor.box(a, b, typeof id === 'string' ? ID[id] : id),
      get: (x, y, z) => BLOCKS[g.world.get(x, y, z)].key,
      camera: (p) => g.camera(p),
      orbit: (yaw, pitch, dist, target) => { g._userActed = true; const o = { yaw, pitch, dist, target: target || g.orbitGoal.target }; g.orbit = { ...o, target: [...o.target] }; g.orbitGoal = { ...o, target: [...o.target] }; g._cameraStep(0); },
      look: (yaw, pitch) => { g.walker.yaw = yaw; g.walker.pitch = pitch; },
      walkTo: (x, z, yaw = g.walker.yaw, pitch = 0) => { g.setMode('walk'); g.walker.spawn(x, z, yaw); g.walker.pitch = pitch; },
      setTime: (h, drift = false) => { g.ui.hour = h; g.ui.drift = drift; g.ui.cycle = false; g.emit(); },
      setSnow: (on) => { g.ui.snow = on; g.sim.snow = on ? 1 : 0; g.emit(); },
      setRain: (on) => { g.ui.rain = on; g.sim.wet = on ? 1 : 0; g.emit(); },
      setTool: (t) => g.setTool(t), setSlot: (i) => { g.ui.slot = i; g.emit(); },
      ui: (patch) => { if (patch) g.set(patch); return { ...g.ui }; },
      pickAt: (x, y) => g.pick(x, y),
      hover: (x, y) => { g.pointer = { x, y, inside: true }; g._updateHover(); return g.hit; },
      shape: (a, b) => { g.drag = { kind: 'shape', a, b }; g._updateHover(); },
      endShape: (commit = true) => { const d = g.drag; g.drag = null; if (commit && d) g._commitShape(g.ui.tool, d.a, d.b); g.renderer.setGhost(null); },
      trainAt: (sec) => { g.sim.trainT = sec; },
      catTo: (x, z) => { if (g.sim.cat) { g.sim.cat.x = x; g.sim.cat.z = z; g.sim.cat.y = g._standY(x, z, 40); } },
      quality: (q) => { if (q) g.saveSettings({ quality: q }); return g.renderer.qualityName; },
      stats: () => ({ ...g.renderer.stats }),
      music: (on) => { if (on !== undefined) g.saveSettings({ music: !!on }); return { setting: g.settings.music, playing: !!(g.audio.music && g.audio.mBus) }; },
      screenshot: () => g.renderer.screenshot(),
      world: () => g.world,
      renderer: () => g.renderer,
    };
  }
  dispose() {
    this.running = false; cancelAnimationFrame(this._raf);
    if (this._dirtySave) this.autosave();
    clearTimeout(this._toastT); clearTimeout(this._lp); clearTimeout(this._autoT);
    if (this._unbind) this._unbind.forEach((f) => f());
    if (this._ro) this._ro.disconnect();
    if (document.pointerLockElement === this.canvas) try { document.exitPointerLock(); } catch { /* fine */ }
    this.audio.dispose();
    this.renderer.dispose();
    if (window.__game && window.__game.id === 'machi') delete window.__game;
  }
}
