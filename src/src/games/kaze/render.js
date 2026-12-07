// KAZE renderer: composes the ink painting each frame from cached layers plus live strokes.
// Order: paper+sky, parallax bands, back props, ground band, figures and ink effects, front props, weather,
// paper grain (multiply), letterbox, calligraphy cards, HUD.
import { INK, rng, clamp, lerp, makeCanvas, rgba, mix, makePaper, makeGrain, ribbon, leaf, drop, stroke } from './brush.js';
import { buildScene, paintSky, bamboo, torii, pine, rock, TW, REDP, paintRedSky } from './scenery.js';
import { CHAPTERS, groundH, ATK, BOSSES, HAIKU, BOSS_LINES, DIFF, OPENINGS, DEATH_LINES, SHRINE_LINE } from './data.js';
import { makePlates, plateStep, HINT } from './plates.js';
import { poseFor, drawFigure, newFig, stepScarf, LOOKS, POSE, lerpPose, BOSSLOOK, drawFoxFig, walkLegs, gaitCycle, gaitK, brushLine } from './figures.js';
import { P as PT, standoffPose, standoffPass } from './sim.js';
import { makeRag, stepRag, ragPose } from './ragdoll.js';
import { InkFx } from './inkfx.js'; import { floraFor, floraProps, drawGrass } from './flora.js'; import { Life } from './life.js'; // [inkfx] ink effects + ambient life (owned by the ink-effects engineer)
// the parry: the ronin's blade meets the incoming one at a clear angle, locks, sends it past, and he coils to strike
const PARRY_K = {
  high: Object.assign({}, POSE.guard, { grip: [22, -72], sw: -1.0, lean: -0.08, head: -0.1, ff: [20, 0], fb: [-32, 0], hy: -44 }), // the blade a clear diagonal over the head
  low: Object.assign({}, POSE.guard, { grip: [26, -40], sw: 0.95, lean: 0.22, head: 0.15, ff: [24, 0], fb: [-32, 0], hy: -40 }),
  turn: Object.assign({}, POSE.guard, { grip: [20, -66], sw: -0.85, lean: -0.2, head: 0.05, hx: 6, ff: [6, 0], fb: [-30, 0], hy: -44 }),
};
const COIL = Object.assign({}, POSE.guard, { grip: [-4, -60], sw: -2.55, lean: 0.24, head: 0.12, ff: [26, 0], fb: [-26, 0], hy: -42 });
const DEFLECT_K = Object.assign({}, POSE.guard, { grip: [20, -66], sw: -1.55, lean: -0.12, head: -0.05, ff: [16, 0], fb: [-26, 0], hy: -45 });
const VIC_BREATH = Object.assign({}, POSE.guard, { grip: [16, -50], sw: 0.7, lean: -0.04, head: -0.12, hy: -50, ff: [10, 0], fb: [-14, 0] }); // a still breath, the blade lowered
// the standoff extreme: past him, back to him, front knee deep, the blade out to the side and a little up
const ZAN_X = Object.assign({}, POSE.iai, { grip: [58, -64], sw: -0.18, lean: 0.3, head: -0.1, ff: [40, 0], fb: [-38, -2], hy: -30, sheath: 0 });
const E3 = (u) => u * u * (3 - 2 * u);
const DASH_P = Object.assign({}, POSE.iai, { sheath: 1, ff: [42, 0], fb: [-40, -2], hy: -30, lean: 0.32, head: -0.15 }); // the standoff pass's dash body, sword sheathed
const FL_CROUCH = Object.assign({}, POSE.stand, { hy: -38, lean: 0.3, head: -0.1, ff: [12, 0], fb: [-10, 0], hand: [12, -26], handK: 1 });
const FL_LAUNCH = Object.assign({}, POSE.stand, { hy: -54, lean: 0.1, head: -0.15, ff: [4, -4], fb: [-12, -10], hand: [10, -78], handK: 1 });
const FL_BALL = Object.assign({}, POSE.stand, { hy: -40, lean: 1.05, head: 0.33, ff: [12, -24], fb: [6, -22], hand: [6, -2], handK: 1 });
const TUCK = Object.assign({}, POSE.guard, { grip: [16, -40], sw: 0.4, lean: 0.85, head: 0.3, ff: [6, -24], fb: [-2, -26], hy: -38 }); // a tight ball: knees to the chest, chin down // tucked for rolls and somersaults
const KNEEL_X = Object.assign({}, POSE.knee, { grip: [46, -30], sw: 0.18, lean: 0.22, head: 0.2 });
const SLIDE_X = Object.assign({}, POSE.dSlide, { grip: [44, -26], sw: 0.12, lean: 0.3, head: 0.25 });
const WHEEL_W = Object.assign({}, POSE.guard, { grip: [-26, -44], sw: 2.9, lean: -0.05, head: -0.15, ff: [22, 0], fb: [-26, 0], hy: -40 });
const WHEEL_A = Object.assign({}, POSE.guard, { grip: [52, -50], sw: 0.04, lean: 0.34, head: 0.22, ff: [34, 0], fb: [-30, -3], hy: -38 });
const DRAWC = Object.assign({}, POSE.focus, { sheath: 0, grip: [10, -40], sw: 2.75, lean: 0.42 }); // crouched, the blade low and back at the hip, ready to flash across

export const SERIF = '"Iowan Old Style","Palatino Linotype",Palatino,"Book Antiqua",Georgia,"Times New Roman",serif';
export const JP = '"Yu Mincho","YuMincho","Hiragino Mincho ProN","Hiragino Mincho Pro","Noto Serif JP","Noto Serif CJK JP","Source Han Serif JP","MS Mincho","Noto Sans JP",serif';
const RED = '#b8321e';
const N_PART = 900;
// a soft round ink dab, drawn once and reused for motes
const SOFT = (() => { if (typeof document === 'undefined') return null; const c = makeCanvas(32, 32), g = c.getContext('2d'), gr = g.createRadialGradient(16, 16, 0, 16, 16, 16); gr.addColorStop(0, 'rgba(23,19,15,0.9)'); gr.addColorStop(0.45, 'rgba(23,19,15,0.45)'); gr.addColorStop(1, 'rgba(23,19,15,0)'); g.fillStyle = gr; g.fillRect(0, 0, 32, 32); return c; })();
// particle kinds
const LEAF = 1, PETAL = 2, DROP = 3, MOTE = 4, SNOW = 5, MIST = 6, SPARK = 7, GOLD = 8, GUST = 9, SMOKE = 10;

export class Renderer {
  constructor(cv) {
    this.cv = cv; this.g = cv.getContext('2d', { alpha: false });
    this.cam = { x: 0, y: 0, zoom: 1, vx: 0, init: false }; this.ch = -1; this.time = 0; this.reduced = false; this.lb = 0; this.shake = 0; this.flash = 0;
    this.parts = Array.from({ length: N_PART }, () => ({ on: 0 })); this.pi = 0; this.decals = []; this.arcs = []; this.figs = new Map();
    this.pfig = newFig(true, 7); this.ofig = newFig(false, 311); this.foxFig = { t: 0 }; this.expr = { k: 'calm', t: 0 };
    this.v = { W: 0, H: 0, k: 1, gy: 0, cy: 0, camX: 0, camY: 0, zoom: 1, vx: 0 };
    this.weatherAcc = 0; this.red = 0; this.red2 = 0; this.cool = 0; this.redPulse = 0; this.inkFrame = 0; this.redSkyC = null; this.lastFigs = []; this.gusts = []; this.gustNext = 3; this.gustLevel = 0; this.corpses = []; this.drops = []; this.hitstop = 0; this.nudge = { x: 0, y: 0 }; this.zan = 0; this.sheathe = -1; this.lastVar = ''; this.hat = null; this.clashes = []; this.pHitDmg = 1; this.bossCard = null; this.cutFx = null; this.lastSo = null; this.hurtT = 0; this.gust = null; this.titleDrift = 0;
  }
  resize(w, h, dpr) {
    const W = Math.max(2, Math.round(w * dpr)), H = Math.max(2, Math.round(h * dpr));
    if (W === this.v.W && H === this.v.H) return;
    this.cv.width = W; this.cv.height = H; this.v.W = W; this.v.H = H; this.dpr = dpr;
    const portrait = W / H < 1.2;
    this.v.k = portrait ? W / 540 : Math.min(H / 580, W / 700); // walking: the ronin about a quarter of the height; fights push in
    this.v.gy = portrait ? H * 0.6 : H * 0.8; this.v.cy = this.v.gy - 100 * this.v.k;
    this.portrait = portrait;
    if (this.ch >= 0) this.rebuild();
  }
  setChapter(ch) { if (ch === this.ch && this.scene) return; this.ch = ch; this.scene = buildScene(ch); this.figs.clear(); this.decals.length = 0; this.arcs.length = 0; for (const p of this.parts) p.on = 0; this.props = buildProps(ch); this.rebuild(); }
  rebuild() {
    const { W, H, k } = this.v, C = CHAPTERS[this.ch];
    this.bg = makePaper(W, H, C.paper, 3 + this.ch);
    paintSky(this.bg.getContext('2d'), W, H, k, this.ch, C.paper);
    this.grain = makeGrain(W, H, 5 + this.ch, this.scene.night ? 0.3 : 0.24);
    const cap = Math.min(2, k);
    for (const b of this.scene.bands) b.setScale(Math.min(cap, k * b.res));
    this.sprites = buildSprites(this.ch, Math.min(2, k));
  }

  // ---------- camera ----------
  updateCamera(s, dt, mode) {
    const v = this.v, c = this.cam, p = s.p, px = lerp(p.ox, p.x, this.alpha);
    let tx = px + p.face * 90 + clamp(p.vx, -260, 260) * 0.3, zoom = 1;
    if (mode === 'title') { this.titleDrift += dt; tx = px - (this.portrait ? 0 : 150) + Math.sin(this.titleDrift * 0.08) * 40; zoom = 1; }
    else if (s.phase === 'standoff' && s.so && this.portrait) { const so = s.so; tx = (px + lerp(so.oppOX, so.oppX, this.alpha)) / 2; zoom = Math.min(1, v.W / (v.k * (Math.abs(so.oppX - px) + 230))); } // [inkfx] portrait: both men and the drop fit, with a margin
    else if (s.phase === 'standoff' && s.so) { const so = s.so; tx = (px + lerp(so.oppOX, so.oppX, this.alpha)) / 2; zoom = so.st === 'hold' || so.st === 'strike' ? 1.36 + Math.min(0.08, so.t * 0.01) : so.st === 'ready' ? 1.26 : 1.12; }
    else if (s.phase === 'haiku') { tx = px + 210; zoom = 0.84; }
    else if (s.arena) {
      // frame the fight: centre on the duellists and ease in until they stand about a third of the screen tall
      let lo = px, hi = px; for (const f of s.foes) if (f.st !== 'dead' && (f.st !== 'enter' || Math.abs(f.x - px) < 500)) { lo = Math.min(lo, f.x); hi = Math.max(hi, f.x); }
      tx = (lo + hi) / 2 * 0.8 + px * 0.2; const need = hi - lo + 300, fit = v.W / (v.k * need);
      zoom = clamp(fit, 1, s.arena.boss ? 1.32 : 1.28) + (s.arena.boss ? this.red2 * 0.06 : 0);
    }
    else if (s.phase === 'ending') { tx = px + 60; zoom = 0.92; }
    if (this.reduced && zoom > 1) zoom = 1 + (zoom - 1) * 0.5;
    if (!c.init) { c.x = tx; c.y = -groundH(this.ch, px); c.zoom = zoom; c.init = true; }
    const kk = 1 - Math.exp(-dt * (s.phase === 'standoff' ? 1.6 : 3.2));
    const ox = c.x; c.x += (tx - c.x) * kk; c.vx = (c.x - ox) / Math.max(dt, 1e-3);
    const ty = -(groundH(this.ch, px) * 0.6 + groundH(this.ch, tx) * 0.4);
    c.y += (ty - c.y) * (1 - Math.exp(-dt * 2.5));
    this.push = (this.push || 0) * Math.exp(-dt * 2.5);
    c.zoom += (zoom + this.push - c.zoom) * (1 - Math.exp(-dt * 2.2));
    v.camX = c.x; v.camY = c.y; v.zoom = c.zoom; v.vx = c.vx;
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
    this.alpha = alpha; this.time += dt; this.reduced = !!ui.reduced; this.boilN = this.reduced ? 0 : Math.floor(this.time * 12);
    if (s.ch !== this.ch) this.setChapter(s.ch);
    const g = this.g, v = this.v, W = v.W, H = v.H, C = CHAPTERS[this.ch];
    const mode = ui.mode || 'play';
    this.updateCamera(s, dt, mode);
    if (!this.pm) this.pm = makePlates();
    this.plateNow = mode === 'play' ? plateStep(this.pm, s, s.cues, this.plateInput) : null; this.plateInput = false;
    if (!this.fx) { this.fx = new InkFx(); this.life = new Life(); } this.lite = (this.dpr || 1) < Math.min(2, (typeof window !== 'undefined' && window.devicePixelRatio) || 1) - 0.01; this.fx.pre(s, this, dt); // [inkfx]
    this.consume(s, ui);
    this.nudge.x *= Math.exp(-dt * 14); this.nudge.y *= Math.exp(-dt * 14); if (this.zan > 0) this.zan -= dt;
    if (this.shake > 0) this.shake = Math.max(0, this.shake - dt * 3); if (this.flash > 0) this.flash = Math.max(0, this.flash - dt * 4);
    this.updateMood(s, dt, mode);
    const wind = s.wind.w * (1 + this.red * 0.9);
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
    g.drawImage(this.bg, 0, 0);
    if (this.red > 0.01) this.drawDuelSky(g, s);
    v.red = this.red; v.pal = REDP[this.scene.key];
    const budget = { n: 2, r: this.red > 0.01 ? 3 : 0 };
    const bands = this.scene.bands;
    for (let i = 0; i < bands.length - 1; i++) { g.setTransform(1, 0, 0, 1, 0, 0); bands[i].draw(g, v, budget); if (i === 1) this.life.far(g, s, dt, this); /* [inkfx] mist sea, smoke, far birds */ }
    // back props (between the mid-ground and the path)
    this.drawProps(g, this.props.back, wind, 'back');
    g.setTransform(1, 0, 0, 1, 0, 0); bands[bands.length - 1].draw(g, v, budget);
    if (this.portrait && this.red > 0.01) { const gy0 = this.worldToScreenY(-groundH(this.ch, v.camX)) + 6 * v.k, pg = g.createLinearGradient(0, gy0, 0, gy0 + 40 * v.k); pg.addColorStop(0, rgba('#d8b8a2', 0)); pg.addColorStop(1, rgba('#d8b8a2', 0.88 * this.red)); g.fillStyle = pg; g.fillRect(0, gy0, W, H - gy0); } // [inkfx] portrait duel: the lower block is warm paper, not a dark slab
    // moonlight: the snow is paper, but at night it should read blue-grey
    if (this.scene.night) { g.setTransform(1, 0, 0, 1, 0, 0); const ng = g.createLinearGradient(0, H * 0.25, 0, H); ng.addColorStop(0, 'rgba(70,84,110,0)'); ng.addColorStop(0.6, 'rgba(70,84,110,0.38)'); ng.addColorStop(1, 'rgba(70,84,110,0.5)'); g.globalCompositeOperation = 'multiply'; g.fillStyle = ng; g.fillRect(0, 0, W, H); g.globalCompositeOperation = 'source-over'; }
    this.drawProps(g, this.props.ground, wind, 'ground');
    // world space
    this.worldTransform(g, 1);
    this.drawDecals(g, dt);
    this.fx.ground(g, s, dt, this); this.life.world(g, s, dt, this); // [inkfx] stains, pools, tendrils; crows, egret, seeds
    this.drawInteractables(g, s, mode);
    this.drawCorpses(g, dt, wind);
    this.drawEntities(g, s, dt, mode);
    if (this.hitstop > 0) this.hitstop--;
    this.drawArcs(g, dt);
    this.stepGusts(g, s, dt, mode);
    this.drawCracks(g, dt);
    this.stepParticles(g, s, dt, wind, mode);
    this.fx.air(g, s, dt, this); // [inkfx] drips, rising motes, parry hairline
    this.drawProps(g, this.props.grass, wind, 'grass');
    this.drawProps(g, this.props.front, wind, 'front');
    this.life.fore(g, s, dt, this); // [inkfx] blurred near silhouettes passing the lens
    // paper grain over everything: the ink sits in the paper
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'multiply'; g.drawImage(this.grain, 0, 0); g.globalCompositeOperation = 'source-over';
    // the grade: aged warm paper and soft ink. Blacks are lifted to a warm umber ink, the whole sheet is toned sepia;
    // the red duel keeps its own colour (the tone eases off as the sky turns red)
    // [inkfx grade] the ink lift stays on in the red duel (a dark red-brown instead of umber) so figures keep their interior greys
    { const k = 1 - Math.min(1, this.red * 1.2); g.globalAlpha = 0.85; g.globalCompositeOperation = 'lighten'; g.fillStyle = this.fx ? this.fx.liftColor(this.red) : '#2e2924'; g.fillRect(0, 0, W, H); g.globalCompositeOperation = 'source-over'; if (k > 0.02) {
      g.globalCompositeOperation = 'multiply'; g.globalAlpha = (this.life ? this.life.toneA : 0.32) * k; g.fillStyle = this.life ? this.life.toneC : '#e9d6b0'; /* [inkfx] light shifts within a chapter */ g.fillRect(0, 0, W, H); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; } }
    if (this.flash > 0 && !this.reduced) { g.globalAlpha = this.flash * 0.35; g.fillStyle = C.paper; g.fillRect(0, 0, W, H); g.globalAlpha = 1; }
    // standoff: a cooler, desaturated held breath; the cut floods it red for an instant
    if (this.cool > 0.01) { g.globalAlpha = this.cool * 0.55; g.globalCompositeOperation = 'saturation'; g.fillStyle = '#808080'; g.fillRect(0, 0, W, H); g.globalCompositeOperation = 'multiply'; g.globalAlpha = this.cool * 0.22; g.fillStyle = '#6f84a0'; g.fillRect(0, 0, W, H); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; }
    if (this.redPulse > 0.01 && !this.fx) { g.globalCompositeOperation = 'multiply'; /* [inkfx] replaced by an accent wash at the edges (InkFx moment) */ g.globalAlpha = this.redPulse * 0.7; g.fillStyle = '#c8321f'; g.fillRect(0, 0, W, H); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; }
    // the ink frame: one frame of bare paper and black ink on a perfect parry or the killing stroke
    if (this.inkFrame > 0) { this.inkFrame--; this.drawInkFrame(g); }
    if (this.hurtT > 0) { this.hurtT -= dt; this.drawHurt(g, this.hurtT); }
    this.fx.screen(g, s, dt, this); // [inkfx] low-health ink bloom at the edges
    // letterbox for duels and standoffs
    const lbT = mode === 'play' && (s.phase === 'standoff' || (s.arena && s.arena.boss) || s.phase === 'ending') ? 1 : 0;
    this.lb += (lbT - this.lb) * (1 - Math.exp(-dt * 3));
    if (this.lb > 0.01) this.drawLetterbox(g, this.lb);
    if (mode === 'play') {
      if (s.card) { this.drawCard(g, s.card); if (s.card.t < 0.05 && !this.cardGust) { this.cardGust = true; this.addGust(1, 1.4); } } else this.cardGust = false;
      this.drawHUD(g, s, ui);
    }
    if (s.phase === 'dead') { g.globalAlpha = clamp((s.pt - 0.5) / 0.8, 0, 0.45); g.fillStyle = INK; g.fillRect(0, 0, W, H); g.globalAlpha = 1; }
    this.lastS = s; if (this.plateNow && !ui.paused) this.drawPlate(g, this.plateNow, ui); // the pause veil owns the screen: no plate under the menu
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
  drawDuelSky(g, s) {
    const { W, H, k } = this.v, P = REDP[this.scene.key], r = this.red, e = r * r * (3 - 2 * r);
    if (!this.redSkyC || this.redSkyC.width !== W || this.redSkyC.height !== H || this.redSkyC.key !== this.scene.key) { this.redSkyC = paintRedSky(W, H, k, this.scene.key); this.redSkyC.key = this.scene.key; }
    // the wash bleeds up from the horizon: reveal it bottom-first as it floods in
    const top = H * (1 - Math.min(1, e * 1.25));
    g.globalAlpha = Math.min(1, e * 1.1); g.drawImage(this.redSkyC, 0, top, W, H - top, 0, top, W, H - top);
    if (top > 1) for (let j = 1; j <= 8; j++) { const hh = H * 0.018, y0 = Math.max(0, top - j * hh); g.globalAlpha = Math.min(1, e * 1.1) * (1 - j / 9); g.drawImage(this.redSkyC, 0, y0, W, hh, 0, y0, W, hh); } // [inkfx grade] the wash's rising edge is wet and soft, not a ruled line
    g.globalAlpha = e * 0.85; g.drawImage(this.redSkyC, 0, 0); g.globalAlpha = 1;
    if (this.red2 > 0.01) { g.globalAlpha = this.red2 * 0.4 * e; g.fillStyle = P.top; g.fillRect(0, 0, W, H); g.globalAlpha = 1; }
    // the pale disc behind the duel, larger in the second phase, ringed with the chapter's own colour
    const cx = clamp(this.worldToScreenX(this.bossX || this.v.camX) - 60 * k, W * 0.3, W * 0.7), cy = H * 0.36, rad = k * 70 * (1 + 0.3 * this.red2) * (0.85 + 0.15 * e);
    g.save(); g.globalAlpha = e * 0.5; const ring = g.createRadialGradient(cx, cy, rad * 0.9, cx, cy, rad * 1.7); ring.addColorStop(0, rgba(P.ring, 0.6)); ring.addColorStop(1, rgba(P.ring, 0)); g.fillStyle = ring; g.fillRect(cx - rad * 2, cy - rad * 2, rad * 4, rad * 4);
    if (this.fx && this.fx.discBloom) { g.restore(); this.fx.discBloom(g, cx, cy, rad, P.disc, e); } /* [inkfx] the disc blooms into the wet red wash */ else { g.globalAlpha = e * 0.95; g.fillStyle = P.disc; g.shadowColor = P.disc; g.shadowBlur = 10 * k; g.beginPath(); g.arc(cx, cy, rad, 0, 6.2832); g.fill(); g.restore(); }
    this.discX = cx; this.discY = cy; this.discR = rad;
  }
  drawInkFrame(g) {
    const { W, H } = this.v, C = CHAPTERS[this.ch];
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.fillStyle = C.paper; g.fillRect(0, 0, W, H);
    this.worldTransform(g, 1);
    g.strokeStyle = INK; g.lineWidth = 3; g.beginPath(); for (let x = this.v.camX - 900; x < this.v.camX + 900; x += 20) { const y = -groundH(this.ch, x); x === this.v.camX - 900 ? g.moveTo(x, y) : g.lineTo(x, y); } g.stroke();
    for (const F of this.lastFigs) drawFigure(g, F[0], F[1], F[2], F[3], F[4], Object.assign({}, F[5], { flat: INK, dt: 0, alpha: 1 }));
    g.setTransform(1, 0, 0, 1, 0, 0);
  }
  // ---------- the wind between fights ----------
  // a gust is a front travelling across the scene; it carries calligraphic strokes and leaves, and bends what it passes
  addGust(dir, str, long) {
    const v = this.v, halfW = v.W / 2 / (v.k * v.zoom), R = Math.random;
    const g = { front: v.camX - dir * (halfW + 160), dir, speed: (this.reduced ? 140 : 300) * (long ? 1.3 : 1), str, t: 0, life: (halfW * 2 + 400) / ((this.reduced ? 140 : 300) * (long ? 1.3 : 1)), strokes: [] };
    const n = long ? 1 : this.reduced ? 2 : 3 + Math.floor(R() * 3);
    for (let i = 0; i < n; i++) g.strokes.push({ off: -i * 70 - R() * 60, h: long ? 70 : 40 + R() * 220, len: long ? halfW * 1.6 : 120 + R() * 170, curl: 10 + R() * 18, ph: R() * 6, w: long ? 7 : 3 + R() * 3 });
    this.gusts.push(g);
  }
  // ---- flourishes: choreography on the sim's own timings and hitboxes. The same button gives different, showy
  // moves by context; never the same flourish twice in a row. ----
  flourish(s, p, fig, pose, dt) {
    // the parry exchange: contact at a clear angle, a held lock (the hit-stop), the blade sent past, then a coil into the
    // riposte; the cloth snaps with the impact. A plain deflect is the same, smaller, without the coil.
    if (fig.pfx) { const X = fig.pfx; if (this.hitstop <= 0) X.t += dt;
      if (X.t > (X.kind === 'deflect' ? 0.3 : 0.6) || !(p.st === 'guard' || p.st === 'idle' || p.st === 'move')) fig.pfx = null;
      else { const C = X.kind === 'deflect' ? DEFLECT_K : PARRY_K[X.kind], E2 = (u) => u * u * (3 - 2 * u), P2 = lerpPose(pose, pose, 0, {});
        if (X.t < 0.05) lerpPose(C, C, 0, P2); // the contact pose from the hit frame: the blades meet at once else if (X.kind === 'deflect') lerpPose(C, pose, E2(clamp((X.t - 0.1) / 0.2, 0, 1)), P2);
        else if (X.t < 0.26) lerpPose(C, COIL, E2((X.t - 0.05) / 0.21), P2); else { lerpPose(COIL, pose, E2(clamp((X.t - 0.45) / 0.15, 0, 1)), P2); const br = Math.sin(clamp((X.t - 0.26) / 0.34, 0, 1) * Math.PI); P2.hy += 2.5 * br; P2.lean += 0.04 * br; P2.grip = [P2.grip[0], P2.grip[1] + 2 * br]; }
        return { pose: P2, whirl: -p.face * (X.big ? 9 : 5) * Math.max(0, 1 - X.t / 0.25) }; } }
    const near = s.foes.filter((f) => f.st !== 'dead' && f.st !== 'enter' && Math.abs(f.x - p.x) < 150), ahead = near.filter((f) => (f.x - p.x) * p.face > 0);
    const tgt = ahead.sort((a, b) => Math.abs(a.x - p.x) - Math.abs(b.x - p.x))[0];
    const key = p.st + ':' + (p.combo || 0);
    if (key !== fig.flKey || p.stt < (fig.flStt ?? 0) - 1e-6) {
      fig.flKey = key; let kind = null; const last = fig.lastFl;
      const opts = [];
      if (p.st === 'slash' && p.y > 10) opts.push(p.combo ? 'airspin' : p.vy < 0 ? 'divecut' : 'aircut'); // in the air: a rising cut, a diving cut, a spin cut
      else if (p.st === 'slash') {
        if (tgt && (tgt.st === 'opened')) opts.push('drawcut');
        if (tgt && tgt.type === 'spear' && (tgt.st === 'wind' || tgt.st === 'act') && (tgt.atk === 'thrust' || tgt.atk === 'lunge')) opts.push('slide');
        if (tgt && tgt.hp <= 1 && (tgt.st === 'stagger' || tgt.st === 'stun')) opts.push('finisher');
        if (p.combo === 2 || near.length >= 2) opts.push('spin');
      } else if (p.st === 'heavy') {
        if (Math.abs(fig.lvxStart ?? 0) > 150) opts.push('leap');
        if (tgt && tgt.hp <= 2 && tgt.st !== 'ready') opts.push('finisher');
        if (near.length >= 2) opts.push('spin');
      } else if (p.st === 'dodge' && p.vault) { opts.push('overflip'); fig.lastFl = null; } // the sim vaults him over the foe: a tucked forward somersault, every time
      else if (p.st === 'dodge' && (p.dodgeDir || p.face) === p.face && !near.length && last !== 'droll') opts.push('droll'); // every other open-ground dodge is a forward roll
      else if (p.st === 'dodge' && near.some((f) => (f.x - p.x) * (p.dodgeDir || p.face) < 0 && Math.abs(f.x - p.x) < 120)) { fig.shieldKick = near.some((f) => f.shield && Math.abs(f.x - p.x) < 90); opts.push('flip'); }
      kind = opts.find((k) => k !== last) || null;
      if (!kind && fig.fl && (fig.fl.kind === 'roll' || fig.fl.kind === 'vault') && (p.st === 'move' || p.st === 'idle')) kind = fig.fl.kind; // a roll or a vault plays through
      fig.fl = kind ? (fig.fl && fig.fl.kind === kind && (kind === 'roll' || kind === 'vault') ? fig.fl : { kind, t: 0 }) : null; if (kind) { fig.lastFl = kind; if (!this.reduced) this.push = Math.max(this.push || 0, 0.045); }
    }
    fig.flStt = p.stt; if (p.st === 'move' || p.st === 'idle') fig.lvxStart = fig.lvx;
    // a landing roll after a long fall at speed
    if (p.y > 0) { fig.airVy = p.vy; fig.wasAir = true; } else if (fig.wasAir) { fig.wasAir = false; if ((fig.airVy || 0) < -330 && Math.abs(p.vx) > 110 && (p.st === 'move' || p.st === 'idle') && !fig.fl) { fig.fl = { kind: 'roll', t: 0 }; fig.lastFl = 'roll'; } }
    if (fig.fl && fig.fl.kind === 'roll' && !(p.st === 'move' || p.st === 'idle')) fig.fl = null;
    if (fig.fl && fig.fl.kind === 'roll') { fig.fl.t += dt; const u = clamp(fig.fl.t / 0.42, 0, 1), P2 = lerpPose(pose, TUCK, Math.min(1, Math.sin(Math.PI * u) * 2.2), {}); if (pose.sheath) { P2.sheath = 1; P2.grip = pose.grip.slice(); P2.sw = pose.sw; } if (u >= 1) { fig.fl = null; return null; } return { pose: P2, rot: p.face * Math.PI * 2 * u * u * (3 - 2 * u), lift: 38 * Math.sin(Math.PI * u), cy: 44 }; }
    // a vault: running over a fallen foe (once per body)
    if (!fig.fl && p.st === 'move' && Math.abs(p.vx) > 150) { const c = (this.corpses || []).find((c) => c.landed && c !== fig.vaulted && (c.x - p.x) * p.face > 8 && (c.x - p.x) * p.face < 46); if (c) { fig.vaulted = c; fig.fl = { kind: 'vault', t: 0 }; fig.lastFl = 'vault'; } }
    if (fig.fl && fig.fl.kind === 'vault') { // a short hop over the body, knees tucked, the hakama lifting
      fig.fl.t += dt; const u = clamp(fig.fl.t / 0.36, 0, 1), P2 = lerpPose(pose, pose, 0, {}), h = Math.sin(Math.PI * u);
      if (u >= 1 || p.st !== 'move') { fig.fl = null; return null; }
      P2.ff = [P2.ff[0] * 0.6 + 6, -14 * h]; P2.fb = [P2.fb[0] * 0.6 - 4, -18 * h]; P2.lean += 0.18 * h;
      return { pose: P2, lift: 44 * h };
    }
    // between fights: stance switches (high guard, side guard), and the sword rests on the shoulder while walking
    const calm = p.drawn && !near.length && !fig.fl;
    if (calm && (p.st === 'idle' || p.st === 'move')) {
      fig.stT = (fig.stT || 0) + dt; const P2 = lerpPose(pose, pose, 0, {});
      const want = p.st === 'move' ? POSE.katsugi : [POSE.guard, POSE.hasso, POSE.waki][Math.floor(fig.stT / 3.5) % 3];
      fig.stK = Math.min(1, (fig.stK || 0) + dt * 2.5); const k = fig.stK;
      P2.grip = [lerp(pose.grip[0], want.grip[0], k), lerp(pose.grip[1], want.grip[1], k)]; P2.sw = lerp(pose.sw, want.sw, k);
      if (p.st === 'idle') { P2.lean = lerp(pose.lean, want.lean, k); P2.ff = [lerp(pose.ff[0], want.ff[0], k), 0]; P2.fb = [lerp(pose.fb[0], want.fb[0], k), 0]; P2.hy = lerp(pose.hy, want.hy, k); }
      return { pose: P2 };
    }
    fig.stK = 0;
    const F = fig.fl; if (!F) return null;
    const keepSheath = (P2) => { if (pose.sheath) { P2.sheath = 1; P2.grip = pose.grip.slice(); P2.sw = pose.sw; } return P2; };
    const A = p.st === 'slash' ? PT.slash[p.combo || 0] : p.st === 'heavy' ? PT.heavy : null, tt = p.stt;
    const P2 = lerpPose(pose, pose, 0, {}), E2 = (u) => u * u * (3 - 2 * u);
    switch (F.kind) {
      case 'spin': { // a wheel cut: the body winds away with the blade low and far behind, then sweeps flat round to the front
        const u = clamp(tt / A.wind, 0, 1), v = clamp((tt - A.wind) / (A.act + 0.04), 0, 1), r = clamp((tt - A.wind - A.act) / A.rec, 0, 1);
        if (v <= 0) lerpPose(P2, WHEEL_W, E2(u), P2); else if (r <= 0) lerpPose(WHEEL_W, WHEEL_A, E2(v), P2); else lerpPose(WHEEL_A, P2, E2(r) * 0.8, P2);
        const fl = v > 0 && r < 1 ? Math.sin(Math.PI * Math.min(1, v + r * 0.5)) : 0;
        return { pose: P2, whirl: -p.face * (6 * fl + 2 * Math.sin(Math.PI * u)) };
      }
      case 'leap': { // rising off one foot from the run-up, tucked in the air, landing low in a kneel with the blade out
        const W = A.wind + A.act, u = clamp(tt / W, 0, 1), lift = 30 * Math.sin(Math.PI * u);
        if (u < 1) { P2.fb = [P2.fb[0] - 6, P2.fb[1] - 16 * Math.sin(Math.PI * u)]; P2.ff = [P2.ff[0] + 4, P2.ff[1] - 10 * Math.sin(Math.PI * u)]; }
        const kl = clamp((tt - W) / 0.12, 0, 1) * clamp((A.wind + A.act + A.rec - tt) / 0.25, 0, 1);
        if (kl > 0) lerpPose(P2, KNEEL_X, E2(kl), P2);
        return { pose: P2, lift };
      }
      case 'drawcut': { // iai on the opened foe: crouch with the thumb at the guard, one flash across, a slow return
        const u = clamp(tt / A.wind, 0, 1), v = clamp((tt - A.wind) / (A.act + 0.05), 0, 1), r = clamp((tt - A.wind - A.act) / A.rec, 0, 1);
        if (v <= 0) lerpPose(P2, DRAWC, E2(u), P2); else if (r <= 0) lerpPose(DRAWC, POSE.iai, E2(v), P2); else lerpPose(POSE.iai, P2, E2(r) * 0.6, P2);
        return { pose: P2 };
      }
      case 'slide': { // under the spear: drop into a long low slide, the blade cutting flat across at shin height
        const u = clamp(tt / (A.wind + A.act), 0, 1), r = clamp((tt - A.wind - A.act) / A.rec, 0, 1);
        lerpPose(P2, SLIDE_X, Math.sin(Math.PI * Math.min(1, u * 0.5 + r * 0.5)) * (r > 0 ? 1 - r : 1) + (r > 0 ? 0 : 0), P2);
        return { pose: P2 };
      }
      case 'finisher': { // the cut, then down to one knee with the blade extended, held
        const W = A.wind + A.act, kl = clamp((tt - W) / 0.06, 0, 1);
        if (kl > 0) lerpPose(P2, KNEEL_X, E2(kl), P2);
        return { pose: P2 };
      }
      case 'flip': { // a back flip off the foe in front
        const u = clamp((tt - 0.04) / 0.3, 0, 1);
        if (u > 0 && u < 1) lerpPose(P2, TUCK, Math.min(1, Math.sin(Math.PI * u) * 2.2), P2); // knees to the chest, the body high and round
        return { pose: P2, rot: (p.dodgeDir && p.dodgeDir !== p.face ? -1 : 1) * p.face * Math.PI * 2 * E2(u), lift: (fig.shieldKick ? 52 : 34) * Math.sin(Math.PI * u) }; // a somersault away (higher off a shield), or a back flip when dodging backwards
      }
      case 'droll': { // a forward roll along the ground: down onto the shoulder, over, and up into guard
        const u = clamp((p.stt - 0.06) / 0.32, 0, 1), P2 = keepSheath(lerpPose(pose, TUCK, Math.min(1, Math.sin(Math.PI * u) * 2.2), {}));
        return { pose: P2, rot: p.face * Math.PI * 2 * E2(u), lift: 38 * Math.sin(Math.PI * u), cy: 44 };
      }
      case 'overflip': { // a dodge into a foe: a low iai-style dash through him, the sword sheathed, ending in a skid back into guard
        const u = p.vault && p.vault.u != null ? p.vault.u : clamp(p.stt / PT.dodgeT, 0, 1), K = (a, b) => clamp((u - a) / (b - a), 0, 1);
        let P2; if (u < 0.08) P2 = lerpPose(pose, DASH_P, E2(K(0, 0.08)), {}); else if (u < 0.45) P2 = lerpPose(DASH_P, DASH_P, 0, {}); else if (u < 0.75) P2 = lerpPose(DASH_P, POSE.dSkid, E2(K(0.45, 0.75)), {}); else P2 = lerpPose(POSE.dSkid, POSE.guard, E2(K(0.75, 1)), {});
        if (u < 0.75) { P2.sheath = 1; P2.grip = POSE.stand.grip.slice(); P2.sw = POSE.stand.sw; P2.hand = [7, -8]; P2.handK = 1; }
        return { pose: P2, dash: u < 0.5 };
      }
      case 'aircut': case 'divecut': case 'airspin': { // in the air: a rising cut tucked, a diving cut pitched forward, or a full spin with the blade flat
        const W = A.wind + A.act, u = clamp(tt / (W + 0.08), 0, 1), P2 = lerpPose(pose, pose, 0, {}); P2.ff = [P2.ff[0] * 0.5 + 6, -12]; P2.fb = [P2.fb[0] * 0.5 - 6, -16];
        if (F.kind === 'airspin') return { pose: P2, rot: p.face * Math.PI * 2 * E2(u), whirl: -p.face * 6 * Math.sin(Math.PI * u) };
        return { pose: P2, rot: p.face * (F.kind === 'divecut' ? 0.55 : -0.3) * Math.sin(Math.PI * Math.min(1, u * 1.2)) };
      }
    }
    return null;
  }
  crack(x, y, dir) { this.cracks = this.cracks || []; this.cracks.push({ x, y, dir, t: 0, seed: Math.random() * 99 }); for (let i = 0; i < 12; i++) this.spawn(MOTE, x + (Math.random() - 0.5) * 50, y - 2, (Math.random() - 0.5) * 120, -40 - Math.random() * 60, 0.9, 3 + Math.random() * 3, INK); }
  drawCracks(g, dt) {
    const C = this.cracks; if (!C) return;
    for (let i = C.length - 1; i >= 0; i--) { const c = C[i]; c.t += dt; if (c.t > 1.6) { C.splice(i, 1); continue; } const a = clamp(1.6 - c.t, 0, 1) * 0.85, R = rng(Math.floor(c.seed * 1000));
      for (let k = 0; k < 5; k++) { let x = c.x, y = c.y + 1; const pts = [x, y], an = (k - 2) * 0.35; for (let j = 0; j < 4; j++) { x += Math.cos(an) * (10 + R() * 10) * (k % 2 ? 1 : -1); y += 1 + R() * 2.5; pts.push(x, y); }
        ribbon(g, pts, (u) => 2.6 * (1 - u) + 0.3, INK, a, 0); } }
  }
  // a wind stroke: one filled dry-brush stroke, hair-thin at both ends, swelling through the body, lifting off as it
  // curls once at the leading end; a few broken bristle lines along it. Never an outline.
  windStroke(g, pts, w, a, ph) {
    const n = pts.length, flat = []; for (const q of pts) flat.push(q[0], q[1]);
    const wf = (u) => w * Math.pow(Math.sin(Math.PI * Math.min(1, u * 1.08)), 0.8) * (u > 0.72 ? 1 - (u - 0.72) / 0.32 : 1) + 0.15;
    ribbon(g, flat, wf, INK, a, 0);
    g.strokeStyle = INK; g.lineCap = 'round';
    for (let b = -1; b <= 1; b++) { g.globalAlpha = a * 0.9; g.lineWidth = 0.6; g.beginPath(); let on = false;
      for (let i = 1; i < n - 4; i++) { const u = i / (n - 1), gap = Math.sin(i * 2.7 + ph * 3 + b * 1.9) > 0.35; const ax = pts[i][0] - pts[i - 1][0], ay = pts[i][1] - pts[i - 1][1], l = Math.hypot(ax, ay) || 1, off = b * wf(u) * 0.75;
        const x = pts[i][0] - ay / l * off, y = pts[i][1] + ax / l * off; if (gap) { on = false; continue; } if (!on) { g.moveTo(x, y); on = true; } else g.lineTo(x, y); }
      g.stroke(); }
    g.globalAlpha = 1;
  }
  gustAt(x) { let a = 0; for (const g of this.gusts) { const k = Math.min(1, g.t / 0.6) * Math.min(1, (g.life - g.t) / 0.8); a += g.str * k * Math.exp(-Math.pow((x - g.front) / 200, 2)) * g.dir; } return a; }
  stepGusts(g, s, dt, mode) {
    const quiet = s.arena || s.phase === 'standoff';
    this.gustNext -= dt; if (this.gustNext <= 0 && !quiet && (s.phase === 'play' || mode === 'title')) { this.addGust(s.wind.w >= 0 ? 1 : -1, 0.6 + Math.random() * 0.5); this.gustNext = 5 + Math.random() * 5; }
    let lvl = 0;
    for (let i = this.gusts.length - 1; i >= 0; i--) {
      const G = this.gusts[i]; G.t += dt; G.front += G.dir * G.speed * dt; if (G.t > G.life) { this.gusts.splice(i, 1); continue; }
      const k = Math.min(1, G.t / 0.6) * Math.min(1, (G.life - G.t) / 0.8) * (quiet ? 0.3 : 1); lvl = Math.max(lvl, G.str * k);
      // leaves and petals ride the front
      if (Math.random() < (this.reduced ? 0.15 : 0.5) * k) { const key = CHAPTERS[this.ch].key, y = -groundH(this.ch, G.front) - 20 - Math.random() * 200; this.spawn(key === 'castle' ? PETAL : key === 'snow' ? SNOW : LEAF, G.front - G.dir * 40, y, G.dir * G.speed * 0.9, (Math.random() - 0.5) * 30, 2.5, key === 'snow' ? 1.6 : 5 + Math.random() * 3, key === 'snow' ? '#f4f1ea' : Math.random() < 0.5 ? CHAPTERS[this.ch].accent : INK); }
      // dry-brush wind strokes that curl at their leading end and fade
      for (const st of G.strokes) {
        const x1 = G.front + st.off * G.dir, x0 = x1 - G.dir * st.len, base = -groundH(this.ch, x1) - st.h, pts = [];
        for (let j = 0; j <= 14; j++) { const u = j / 14, x = lerp(x0, x1, u), y = base + Math.sin(u * 3 + st.ph + G.t * 2) * 6; pts.push([x, y]); }
        const y1 = pts[pts.length - 1][1];
        for (let j = 1; j <= 5; j++) { const an = j / 5 * Math.PI * 0.95, r = st.curl * (1 - j / 14); pts.push([x1 + G.dir * Math.sin(an) * r, y1 - (1 - Math.cos(an)) * r]); }
        this.windStroke(g, pts, st.w * k, 0.13 * k, st.ph);
      }
    }
    this.gustLevel = lvl;
  }
  // a kill becomes a corpse the renderer plays out on its own: hit-stop, the reaction along the cut, the weapon falling
  // on its own arc, the body folding and landing with weight, a still moment, then the ink bleeds away
  killed(s, c) {
    const f = s.foes.find((q) => q.id === c.id); if (!f) return;
    const fig = this.figs.get(c.id) || newFig(false, c.id); this.figs.delete(c.id);
    const dir = Math.sign(f.x - s.p.x) || 1; let v = c.boss ? 'boss' : c.how === 'riposte' ? 'kneel' : c.how === 'heavy' || c.how === 'counter' || c.how === 'arrow' ? 'back' : 'stagger';
    if (v === this.lastVar && !c.boss) v = { kneel: 'stagger', stagger: 'back', back: 'kneel' }[v]; this.lastVar = v;
    const look = f.boss ? BOSSLOOK[f.boss] : f.type;
    this.corpses.push({ look, x: f.x, face: f.face, fig, variant: v, t: 0, dir, landed: false, al: 1, geo: fig.lastGeo });
    const geo = fig.lastGeo; const w = LOOKS[look] ? LOOKS[look].weapon : 'katana';
    if (geo) this.drops.push({ x: geo.G[0], y: geo.G[1], vx: dir * (60 + Math.random() * 60), vy: -220 - Math.random() * 80, rot: Math.atan2(geo.dy, geo.dx), vr: dir * (7 + Math.random() * 5), kind: w, t: 0, rest: false, len: w === 'spear' || w === 'naginata' ? 140 : w === 'bow' ? 120 : w === 'club' ? 60 : w === 'odachi' ? 70 : 56 });
    this.hitstop = Math.max(this.hitstop, c.boss ? 6 : 4); this.zan = c.boss ? 0.7 : 0.32; if (!this.reduced) this.push = c.boss ? 0.1 : 0.05; this.nudge.x += dir * (c.boss ? 6 : 4);
  }
  drawCorpses(g, dt, wind) {
    const P = POSE;
    for (let i = this.corpses.length - 1; i >= 0; i--) {
      const c = this.corpses[i]; c.t += this.hitstop > 0 ? 0 : dt; const t = c.t, fig = c.fig, tgt = fig.target;
      if (!c.k0) c.k0 = lerpPose(fig.pose.ff ? fig.pose : P.guard, fig.pose.ff ? fig.pose : P.guard, 0, {});
      let land = 1.1, K, xoff = 0; const ragAt = { kneel: 0.72, back: 0.08, stagger: 0.3, boss: 1.5 }[c.variant] ?? 0.7;
      if (c.variant === 'kneel') K = [[0, c.k0], [0.08, P.snap], [0.42, P.knee], [0.72, P.knee], [1.1, P.deadFwd]];
      else if (c.variant === 'back') { K = [[0, c.k0], [0.08, P.snap], [0.28, P.lift], [0.7, P.downBack]]; land = 0.7; }
      else if (c.variant === 'stagger') { K = [[0, c.k0], [0.08, P.snap], [0.3, P.catchStep], [0.55, P.snap], [0.95, P.deadFwd]]; land = 0.95; xoff = c.dir * 34 * Math.sin(Math.min(1, t / 0.6) * Math.PI / 2); }
      else if (c.variant === 'boss') { K = [[0, c.k0], [0.1, P.snap], [0.55, P.knee], [1.5, P.knee], [1.95, P.deadFwd]]; land = 1.95; }
      else { K = [[0, c.k0], [0.7, c.k0], [1.1, P.knee], [1.5, P.deadFwd]]; land = 1.5; } // standoff: frozen upright, then down
      let seg = K.length - 1; for (let j = 1; j < K.length; j++) if (t <= K[j][0]) { seg = j; break; }
      const u = clamp((t - K[seg - 1][0]) / (K[seg][0] - K[seg - 1][0]), 0, 1), last = seg === K.length - 1;
      lerpPose(K[seg - 1][1], K[seg][1], last ? u * u : u * u * (3 - 2 * u), tgt); // the final fall accelerates
      // the ragdoll: from the pose at that moment, pushed along the cut and away from the ronin
      const gyf = (xx) => -groundH(this.ch, xx);
      if (!c.rag && t >= ragAt && c.geo && c.geo.legs) { const sc2 = c.geo.sc || 1, away = c.dir; c.rag = makeRag(c.geo, c.face, sc2, c.variant === 'back' ? [away * 260, -220] : c.variant === 'kneel' ? [away * 90, 40] : [away * 200, -140]); }
      if (c.rag) { if (this.hitstop <= 0) stepRag(c.rag, dt, gyf); lerpPose(ragPose(c.rag, c.x + xoff, -groundH(this.ch, c.x + xoff), c.k0, lerpPose), ragPose(c.rag, c.x + xoff, -groundH(this.ch, c.x + xoff), c.k0, lerpPose), 0, tgt); land = c.rag.touched ? Math.min(t, c.landT ?? t) : 99; if (c.rag.touched && c.landT == null) c.landT = t; if (c.landT != null) land = c.landT; }
      // never let the ronin walk through a body: he vaults it at speed, otherwise it sinks into its ink pool before he reaches it
      { const bx = c.rag ? (c.rag.p[0][0] + c.rag.p[1][0]) / 2 : c.x + xoff; if (this.lastP && t > 0.12 && Math.abs(this.lastP.x - bx) < 40 && !(this.pfig.fl && this.pfig.fl.kind === 'vault')) c.fade = true; }
      if (t >= land && !c.landed) { c.landed = true; fig.sqv = 7; fig.cv = c.dir * 60; for (let j = 0; j < 10; j++) this.spawn(MOTE, c.x + xoff + (Math.random() - 0.5) * 40, -groundH(this.ch, c.x) - 3, (Math.random() - 0.5) * 70, -14 - Math.random() * 10, 0.9, 3 + Math.random() * 3, INK); }
      const still = land + (c.variant === 'boss' || c.variant === 'standoff' ? 1.4 : 0.9);
      if (c.fade) c.fadeT = (c.fadeT || 0) + dt; c.al = Math.min(clamp(1 - (t - still) / 1.1, 0, 1), c.fade ? clamp(1 - c.fadeT / 0.25, 0, 1) : 1);
      if (t > still && Math.random() < 0.5) this.spawn(MOTE, c.x + xoff + (Math.random() - 0.5) * 40, -groundH(this.ch, c.x) - Math.random() * 20, wind * 30, -12, 1.5, 3 + Math.random() * 4, INK);
      if (c.al <= 0) { this.corpses.splice(i, 1); continue; }
      fig.t += dt; const x = c.x + xoff, y = -groundH(this.ch, x);
      c.geo = this.fig(g, x, y, c.look, tgt, fig, { groundY: y, face: c.face, alpha: c.al, wind, vx: 0, dt, boilN: this.boilN, reduced: this.reduced, noWeapon: true, shield: false, still: true });
    }
    for (let i = this.drops.length - 1; i >= 0; i--) {
      const d = this.drops[i]; if (this.hitstop <= 0) { d.t += dt; if (!d.rest) { d.vy += 1300 * dt; d.x += d.vx * dt; d.y += d.vy * dt; d.rot += d.vr * dt; const gy = -groundH(this.ch, d.x) - 2; if (d.y > gy) { d.y = gy; d.vy *= -0.28; d.vx *= 0.45; d.vr *= 0.4; const flat = Math.round(d.rot / Math.PI) * Math.PI; d.rest = true; d.rot = flat; } } }
      const a = clamp(1 - (d.t - 2.6) / 1.0, 0, 1); if (a <= 0) { this.drops.splice(i, 1); continue; }
      { const lowEnd = Math.abs(Math.sin(d.rot)) * d.len * 0.7, gy2 = -groundH(this.ch, d.x) - 2; if (d.y + lowEnd > gy2) d.y = gy2 - lowEnd; } // never stuck upright in the ground
      const c = Math.cos(d.rot), sn = Math.sin(d.rot), L = d.len, x0 = d.x - c * L * 0.3, y0 = d.y - sn * L * 0.3, x1 = d.x + c * L * 0.7, y1 = d.y + sn * L * 0.7;
      if (d.kind === 'katana' || d.kind === 'odachi') { ribbon(g, [x0, y0, d.x, d.y], () => 3.4, INK, a, 0); ribbon(g, [d.x, d.y, (d.x + x1) / 2, (d.y + y1) / 2, x1, y1], (u) => 2.4 * (1 - u * 0.7), '#f3eee3', a, 0); g.globalAlpha = a; g.strokeStyle = INK; g.lineWidth = 0.8; g.stroke(); }
      else if (d.kind === 'club') ribbon(g, [x0, y0, x1, y1], (u) => 3 + u * 6, '#2b2420', a, 0.4);
      else ribbon(g, [x0, y0, x1, y1], () => 2.4, '#3a2a1e', a, 0);
      g.globalAlpha = 1;
    }
    for (let i = this.clashes.length - 1; i >= 0; i--) {
      const c = this.clashes[i]; c.t += dt; if (c.t > 0.3) { this.clashes.splice(i, 1); continue; } const a = 1 - c.t / 0.3, z = c.small ? 0.55 : 1, r = (10 + c.t * 60) * z, q = 16 * z;
      ribbon(g, [c.x - q, c.y - q, c.x + q, c.y + q], (u) => 2.6 * z * Math.sin(u * Math.PI) + 0.2, INK, a, 0); ribbon(g, [c.x - q, c.y + q, c.x + q, c.y - q], (u) => 2.6 * z * Math.sin(u * Math.PI) + 0.2, INK, a, 0);
      g.globalAlpha = a; g.fillStyle = '#fffaf0'; g.beginPath(); for (let k = 0; k < 12; k++) { const an = k / 12 * 6.283, rr = k % 2 ? r * 0.25 : r; g.lineTo(c.x + Math.cos(an) * rr, c.y + Math.sin(an) * rr); } g.closePath(); g.fill(); g.strokeStyle = INK; g.lineWidth = 0.8; g.stroke(); g.globalAlpha = 1;
    }
    const h = this.hat; if (h) { h.t += dt; if (!h.rest) { h.vy += 900 * dt; h.x += h.vx * dt; h.y += h.vy * dt; h.rot += h.vr * dt; const gy = -groundH(this.ch, h.x) - 4; if (h.y > gy) { h.y = gy; h.vy *= -0.3; h.vx *= 0.7; if (Math.abs(h.vy) < 30 && Math.abs(h.vx) < 12) h.rest = true; } } else h.rot += (Math.round(h.rot / Math.PI) * Math.PI - h.rot) * Math.min(1, dt * 4);
      g.save(); g.translate(h.x, h.y); g.rotate(h.rot); g.fillStyle = '#6d604c'; g.strokeStyle = INK; g.lineWidth = 2; g.beginPath(); g.moveTo(-30, 2); g.quadraticCurveTo(-14, -9, 0, -11); g.quadraticCurveTo(14, -9, 30, 2); g.quadraticCurveTo(0, 5, -30, 2); g.fill(); g.stroke(); g.restore(); }
  }
  // draw a figure: in the duel, a black silhouette with a thin rim of red light on the side facing the disc
  fig(g, x, y, look, pose, fig, o) {
    // flourish transforms: a lift off the ground and a rotation about the hips (a flip). A figure is never scaled.
    if (o.fx && (o.fx.lift || o.fx.rot)) { const F = o.fx; o = Object.assign({}, o, { fx: null }); g.save();
      if (F.lift) g.translate(0, -F.lift);
      if (F.rot) { const cy = y - (F.cy || 46); g.translate(x, cy); g.rotate(F.rot); g.translate(-x, -cy); }
      const r = this.fig3(g, x, y, look, pose, fig, o); g.restore();
      if (fig.sil) { const c = Math.cos(F.rot || 0), sn = Math.sin(F.rot || 0), py0 = y - (F.cy || 46); let lo = -1e9; for (const q of fig.sil) { const dx = q[0] - x, dy = q[1] - py0; lo = Math.max(lo, py0 + dx * sn + dy * c - (F.lift || 0)); } fig.lowY = lo; }
      return r; }
    const r = this.fig3(g, x, y, look, pose, fig, o); if (fig.sil) { let lo = -1e9; for (const q of fig.sil) lo = Math.max(lo, q[1]); fig.lowY = lo; } return r;
  }
  // a turn passes through a drawn in-between: feet drawn together, the body square, the arms in; it flips at the middle
  fig3(g, x, y, look, pose, fig, o) {
    if (o.dt !== 0) {
      if (fig.faceDrawn == null) fig.faceDrawn = o.face;
      if (o.face !== fig.faceDrawn && !(fig.turnT > 0)) { fig.turnT = 0.12; fig.turnFrom = fig.faceDrawn; }
      fig.faceDrawn = o.face; if (fig.turnT > 0) fig.turnT -= o.dt || 0.016;
    }
    if (fig.turnT > 0 && pose && pose.ff) { const k = 1 - fig.turnT / 0.12, w = Math.sin(Math.PI * k); if (k < 0.5) o = Object.assign({}, o, { face: fig.turnFrom });
      const P = lerpPose(pose, pose, 0, {}); P.ff = [lerp(P.ff[0], 3, w), P.ff[1]]; P.fb = [lerp(P.fb[0], -3, w), P.fb[1]]; P.lean *= 1 - w * 0.7; P.head = (P.head || 0) * (1 - w);
      if (P.grip) P.grip = [lerp(P.grip[0], 4, w * 0.6), P.grip[1]]; return this.fig2(g, x, y, look, P, fig, o); }
    return this.fig2(g, x, y, look, pose, fig, o);
  }
  fig2(g, x, y, look, pose, fig, o) {
    if (this.red > 0.05) {
      const P = REDP[this.scene.key], dir = this.discX != null && this.worldToScreenX(x) > this.discX ? -1 : 1;
      g.save(); g.translate(dir * 1.8, -0.9); drawFigure(g, x, y, look, pose, fig, Object.assign({}, o, { flat: mix(P.hor, '#ffe8d0', 0.35), dt: 0, alpha: (o.alpha ?? 1) * this.red })); g.restore();
      o.shade = this.red * 0.6;
    }
    this.lastFigs.push([x, y, look, pose, fig, o]);
    return drawFigure(g, x, y, look, pose, fig, o);
  }
  // ---------- cues → effects ----------
  consume(s, ui) {
    const C = CHAPTERS[this.ch], acc = C.accent;
    for (const c of s.cues) {
      const gy = (x) => -groundH(this.ch, x);
      switch (c.k) {
        case 'swing': break;
        case 'cut': { const fg = this.figs.get(c.id); const dir = Math.sign(c.x - s.p.x) || 1; if (fg) { fg.sqv = 5; fg.kick = dir * (c.dmg > 1 ? 9 : 5); } this.hitstop = Math.max(this.hitstop, c.dmg > 1 ? 3 : 2); this.nudge.x += dir * (c.dmg > 1 ? 4 : 2); }
          /* [inkfx] spatter is InkFx.burst */ this.shake = Math.max(this.shake, c.dmg > 1 ? 0.6 : 0.3); break;
        case 'riposte': this.hitstop = 4; this.nudge.x += Math.sign(c.x - s.p.x) * 5; if (s.arena && s.arena.boss && !this.reduced) this.inkFrame = 2; /* [inkfx] spatter is InkFx.burst */ this.shake = 0.8; this.flash = 0.6; break;
        case 'kill': { this.killT = this.time; this.killed(s, c); if (c.boss) this.fallLine = { t0: this.time, boss: c.boss }; if (c.boss && !this.reduced) this.inkFrame = 3; const fig = this.figs.get(c.id); if (fig) fig.dieT = this.time; /* [inkfx] the kill's ink is InkFx (burst, strands, pool) */ if (c.boss) { this.flash = 1; this.shake = 1; } break; }
        case 'parry': case 'reflect': this.expr = { k: 'wide', t: 0.7 };
          { const fo = s.foes.find((q) => q.id === c.id), atk = fo && fo.atk ? fo.atk : '', last = this.pfig.lastParry; let kind = atk === 'sweep' ? 'low' : atk === 'overhead' || atk === 'cut2' ? 'high' : last === 'turn' ? 'high' : 'turn'; if (kind === last && atk !== 'sweep' && atk !== 'overhead') kind = kind === 'high' ? 'turn' : 'high';
            this.pfig.pfx = { t: 0, kind, big: c.k === 'parry' }; this.pfig.lastParry = kind; } this.hitstop = 3; { const fg = this.figs.get(c.id); if (fg) fg.kick = Math.sign(c.x - s.p.x) * 6; this.pfig.kick = -s.p.face * 4; } if (this.red > 0.5 && !this.reduced) this.inkFrame = 1; /* [inkfx] the parry mark is InkFx.parryAt */ this.flash = Math.max(this.flash, 0.5); break;
        case 'deflect': case 'clash': if (this.fx) this.fx.parryAt(c.x, gy(c.x) - 62, Math.sign(c.x - s.p.x) || s.p.face, true); /* [inkfx] */ this.shake = Math.max(this.shake, 0.25);
          // a plain block is felt: two frames of stop, the guard jolted back and up, a small clash mark
          if (c.k === 'deflect') { this.pfig.pfx = { t: 0, kind: 'deflect', big: false }; this.hitstop = Math.max(this.hitstop, 2); this.pfig.kick = -s.p.face * 5; this.pfig.recoil = 0.24; }
          // [combat cue] a foe blocked the ronin: sparks and a ring that grow as his guard meter fills, both recoil
          if (c.k === 'clash') { const k = c.max ? c.gm / c.max : 0.5, fg = this.figs.get(c.id); this.hitstop = Math.max(this.hitstop, 3); this.pfig.kick = -s.p.face * 6; this.pfig.recoil = 0.24; if (fg) fg.kick = s.p.face * 5; }
          break;
        case 'guardbreak': if (this.fx) this.fx.parryAt(c.x, gy(c.x) - 60, s.p.face, false); /* [inkfx] */ this.shake = 0.7;
          { const fg = this.figs.get(c.id); if (fg) fg.kick = s.p.face * 9; this.hitstop = Math.max(this.hitstop, 4); } break; // [combat cue] the guard shatters
        case 'guardup': { const fg = this.figs.get(c.id), G = fg && fg.lastGeo && fg.lastGeo.G; if (G) this.arcs.push({ ring: 1, x: G[0], y: G[1], r: 6, t: 0, life: 0.3, col: INK, w: 2 }); break; } // [combat cue] a small tick at the hands: his guard is up
        case 'surprise': this.hitstop = Math.max(this.hitstop, 4); break; // [combat cue] caught unready: a held beat on the cut
        case 'drawtell': break; // [inkfx] the tell is drawn by InkFx.tell (tell.js): drop, drain, tendrils, splash and ring
        case 'hurt': this.pHitDmg = c.dmg || 1; this.hitstop = Math.max(this.hitstop, c.dmg > 1 ? 4 : 2); this.pfig.kick = (s.p.x >= c.x ? 1 : -1) * (c.dmg > 1 ? 10 : 6); this.nudge.x += (s.p.x >= c.x ? 1 : -1) * 3; this.pfig.sqv = -5; /* [inkfx] spatter is InkFx.burst */ this.hurtT = 0.6; this.shake = 0.7; break;
        case 'tell': { const fig = this.figs.get(c.id); if (fig) fig.tell = { t0: this.time, red: c.red }; break; }
        case 'feint': { const fig = this.figs.get(c.id); if (fig) { fig.tell = null; const f = s.foes.find((q) => q.id === c.id); if (f && (f.type === 'duelist' || f.boss === 'shizu' || f.boss === 'sotetsu')) fig.spinT = 0.38; } break; }
        case 'gust': this.gust = { t: 0, x: c.x, tx: c.tx }; this.addGust(c.tx >= c.x ? 1 : -1, 1.5, true); break;
        case 'socut': this.zan = 1.1; this.hitstop = 4; if (s.so) { this.corpses.push({ look: s.so.type, x: s.so.oppX, face: -1, fig: this.ofig, variant: 'standoff', t: 0, dir: 1, landed: false, al: 1 }); this.ofig = newFig(false, 311 + (this.nKill = (this.nKill || 0) + 1)); this.lastSo = null; } this.cutFx = { t: 0 }; this.flash = this.reduced ? 0 : 0.9; this.redPulse = this.reduced ? 0.4 : 1; this.expr = { k: 'win', t: 1.6 }; break;
        case 'clear': if (c.boss) this.expr = { k: 'win', t: 2.5 }; this.sheathe = 0; { const l = this.vicLast ?? -1; let v = Math.floor(Math.random() * 3); if (v === l) v = (v + 1) % 3; this.vic = v; this.vicLast = v; } this.addGust(1, 1.3); break;
        case 'jump': this.pfig.sqv = -3; break;
        case 'sodraw': this.ofig.tell = { t0: this.time, red: false }; break;
        case 'sofeint': this.ofig.flick = this.time; break;
        case 'blessing': case 'secret': case 'charm': if (c.k === 'blessing') this.shrineT = 3; for (let i = 0; i < 26; i++) this.spawn(SMOKE, s.p.x + (Math.random() - 0.5) * 30, gy(s.p.x) - 30 - Math.random() * 30, (Math.random() - 0.5) * 10, -20 - Math.random() * 20, 2 + Math.random() * 2, 4 + Math.random() * 4, INK); if (c.k !== 'blessing') this.dissolveAt(s.p.x, gy(s.p.x), acc, 30, true); break;
        case 'death': { const hd = this.pfig.lastHd || [c.x, -groundH(this.ch, c.x) - 110]; this.hat = { x: hd[0], y: hd[1] - 6, vx: -s.p.face * 70, vy: -170, rot: 0, vr: -s.p.face * 5, rest: false, face: s.p.face, t: 0 }; } /* [inkfx] his ink is InkFx.burst */ break;
        case 'phase2': this.ring(c.x, gy(c.x) - 60, 3); this.dissolveAt(c.x, gy(c.x), INK, 24); this.shake = 0.6; break;
        case 'boss': this.bossCard = { t0: this.time, boss: c.boss }; break;
        case 'step': if (C.key === 'snow') for (let i = 0; i < 3; i++) this.spawn(SNOW, c.x + (Math.random() - 0.5) * 10, gy(c.x) - 2, (Math.random() - 0.5) * 40, -30 - Math.random() * 30, 0.6, 1.5, C.paper); else if (c.run) this.spawn(MOTE, c.x, gy(c.x) - 2, -s.p.face * 10, -6, 0.6, 3, INK); break;
        case 'land': this.pfig.sqv = 4.5; for (let i = 0; i < 4; i++) this.spawn(MOTE, c.x + (Math.random() - 0.5) * 16, gy(c.x) - 2, (Math.random() - 0.5) * 30, -8, 0.6, 3, INK); break;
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

  // ---------- props ----------
  drawProps(g, list, wind, layer) {
    if (!list || !list.length) return;
    const v = this.v, t = this.time, spr = this.sprites;
    for (const pr of list) {
      const f = pr.f, K = v.k * (1 + (v.zoom - 1) * f);
      const sx = v.W / 2 + (pr.x - v.camX * f) * K; if (sx < -260 * K || sx > v.W + 260 * K) continue;
      const wx = f === 1 ? pr.x : v.camX + (pr.x - v.camX * f) * K / (v.k * v.zoom);
      const by = pr.base != null ? pr.base : -groundH(this.ch, wx) * (f === 1 ? 1 : 1) + (pr.dy || 0) + (f === 1 ? 0 : -v.camY * (1 - f));
      const sy = v.cy + (by - v.camY * f + 100) * K;
      const gw = this.gustAt(f === 1 ? pr.x : v.camX + (pr.x - v.camX * f));
      const sway = ((this.fx && f > 0.85 ? this.fx.part(wx, pr) : 0) /* [inkfx] grass and bamboo part round bodies */ + wind * (pr.flex || 0.04) + gw * (pr.kind === 'grass' ? 0.22 : 0.07) + Math.sin(t * (0.9 + pr.seed) + pr.x * 0.01) * 0.012 * (0.5 + Math.abs(wind))) * (this.reduced ? 0.6 : 1);
      if (pr.kind === 'spr') {
        const S = spr[pr.set][pr.i % spr[pr.set].length]; let a = pr.a;
        if (layer === 'front') { const cx = Math.abs(sx - v.W / 2) / (v.W / 2); a *= clamp(cx * 7 - 4.2, 0, 1) * (1 - this.lb); if (a <= 0.05) continue; } // [inkfx] a near trunk leaves the middle quickly: a half-faded one read as a pale streak
        const c = Math.cos(sway), sn = Math.sin(sway), sc = pr.sc || 1;
        g.setTransform(K * c * sc, K * sn * sc, -K * sn * sc, K * c * sc, sx, sy); g.globalAlpha = a;
        g.drawImage(S.c, -S.ax, -S.ay, S.w, S.h);
      } else if (pr.kind === 'grass') {
        drawGrass(g, pr, K, sx, sy, sway, floraFor(this.ch, v.k)); // [inkfx flora]
      } else if (pr.kind === 'lantern') {
        g.setTransform(K, 0, 0, K, sx, sy);
        g.globalAlpha = 0.9; g.strokeStyle = '#121317'; g.lineCap = 'round'; g.lineWidth = 2.6; g.beginPath(); g.moveTo(0, 4); g.lineTo(1, -98); g.stroke(); g.lineWidth = 2; g.beginPath(); g.moveTo(-1, -96); g.lineTo(18, -100); g.stroke();
        const sw = Math.sin(t * 1.6 + pr.seed * 6) * 0.12 + wind * 0.12, lx = Math.sin(sw) * 14, ly = -96 + 2 + Math.cos(sw) * 14;
        const gr = g.createRadialGradient(16 + lx, ly, 2, 16 + lx, ly, 70); gr.addColorStop(0, rgba('#f6efdc', 0.5)); gr.addColorStop(1, rgba('#f6efdc', 0));
        g.globalAlpha = 1; g.fillStyle = gr; g.fillRect(16 + lx - 70, ly - 70, 140, 140);
        g.strokeStyle = INK; g.lineWidth = 0.8; g.globalAlpha = 0.8; g.beginPath(); g.moveTo(16, -98); g.lineTo(16 + lx, ly - 7); g.stroke();
        g.fillStyle = '#f7f0de'; g.globalAlpha = 0.95; g.beginPath(); g.ellipse(16 + lx, ly, 5.5, 8, sw, 0, 6.3); g.fill();
        g.strokeStyle = INK; g.globalAlpha = 0.7; g.lineWidth = 1; g.stroke();
      }
    }
    g.globalAlpha = 1;
  }

  // ---------- world objects ----------
  drawInteractables(g, s, mode) {
    const C = CHAPTERS[this.ch], t = this.time;
    for (const e of s.ev) {
      if (e.t === 'hidden' && !e.done) {
        const gy = -groundH(this.ch, e.x), vis = e.revealed ? 0.9 : 0.28;
        g.globalAlpha = vis; const S = this.sprites.hidden[0]; g.drawImage(S.c, e.x - S.ax, gy - S.ay, S.w, S.h); g.globalAlpha = 1;
      }
      if (e.t === 'shrine' && e.blessed) { if (Math.random() < 0.08) this.spawn(SMOKE, e.x + 2, -groundH(this.ch, e.x) - 26, 4, -14, 2.5, 3, INK); }
    }
    const fx = s.fox; if (fx && fx.st !== 'gone') this.drawFox(g, fx, C);
    if (fx && fx.charm && fx.st !== 'gone') { const e = s.ev[fx.ev], x = e.path[e.path.length - 1] + 10, y = -groundH(this.ch, x); g.globalAlpha = 0.85 + Math.sin(t * 3) * 0.1; g.fillStyle = C.accent; g.beginPath(); g.ellipse(x, y - 26, 4, 6, 0, 0, 6.3); g.fill(); g.strokeStyle = INK; g.lineWidth = 1; g.stroke(); g.globalAlpha = 1; }
  }
  drawFox(g, fx, C) {
    const x = lerp(fx.ox ?? fx.x, fx.x, this.alpha), y = -groundH(this.ch, x);
    this.foxFig.t += 1 / 60; drawFoxFig(g, x, y, fx.face || 1, fx.st === 'run', this.time, 23, this.boilN, this.reduced);
  }
  figFor(id, scarf) { let f = this.figs.get(id); if (!f) { f = newFig(scarf, id * 97 + 13); this.figs.set(id, f); } return f; }
  drawEntities(g, s, dt, mode) {
    this.lastFigs.length = 0;
    const C = CHAPTERS[this.ch], acc = C.accent, wind = s.wind.w, a = this.alpha, t = this.time;
    const p = s.p, px = lerp(p.ox, p.x, a), py = -groundH(this.ch, px) - lerp(p.oy, p.y, a);
    // shadows: soft wash ellipses on the ground
    const shadow = (x, w) => { const y = -groundH(this.ch, x) + 1; g.globalAlpha = 0.16; g.fillStyle = INK; g.beginPath(); g.ellipse(x, y, w, 3.5, 0, 0, 6.3); g.fill(); g.globalAlpha = 1; };
    // foes
    for (const f of s.foes) {
      if (f.st === 'dead') continue; // the corpse system plays the fall
      const fig = this.figFor(f.id); fig.t += dt;
      fig.kick = (fig.kick || 0) * Math.exp(-dt * 10);
    // the dodge skids: dust (and the chapter's petals or snow) thrown from the feet
    if (p.st === 'dodge' && p.stt > 0.1 && p.stt < 0.36 && Math.random() < (this.reduced ? 0.3 : 0.8)) { const k = CHAPTERS[this.ch].key, gx = px - p.dodgeDir * 18; this.spawn(MOTE, gx + (Math.random() - 0.5) * 16, -groundH(this.ch, gx) - 2, -p.dodgeDir * (40 + Math.random() * 60), -10 - Math.random() * 20, 0.7, 3 + Math.random() * 3, INK); if (k === 'snow') this.spawn(SNOW, gx, -groundH(this.ch, gx) - 3, -p.dodgeDir * 80, -60 - Math.random() * 40, 1.2, 1.6, '#f4f1ea'); if (k === 'castle') this.spawn(PETAL, gx, -groundH(this.ch, gx) - 4, -p.dodgeDir * 60, -40, 2, 2.4, acc); }
      const fx = (this.hitstop > 0 && fig.lastX != null ? fig.lastX : lerp(f.ox, f.x, a)) + (fig.kick || 0), fy = -groundH(this.ch, fx); fig.lastX = fx - (fig.kick || 0);
      let al = 1; if (f.st === 'dead') { al = clamp(1 - (f.stt - 0.5) / 1.3, 0, 1); if (al > 0 && Math.random() < 0.35) this.spawn(MOTE, fx + (Math.random() - 0.5) * 26, fy - 10 - Math.random() * 80, wind * 30 + (Math.random() - 0.5) * 16, -18 - Math.random() * 14, 1.6, 2 + Math.random() * 3, INK); if (al <= 0) continue; }
      if (f.st === 'enter' && Math.abs(f.vx) > 1) fig.walk = (fig.walk || 0) + Math.abs(f.vx) * dt;
      else if (Math.abs(f.vx) > 1) fig.walk = (fig.walk || 0) + Math.abs(f.vx) * dt;
      const look = f.boss ? BOSSLOOK[f.boss] : f.type;
      let pose = fig.pose;
      if (this.hitstop <= 0 || !fig.pose.ff) {
        pose = poseFor(fig, f, look, t, false, { dt, rec: DIFF[s.diff] ? DIFF[s.diff].rec : 1 });
        { const Ts = f.stunT || 0.9, heavy = f.st === 'stagger' && Ts >= 0.85 && look !== 'brute' && look !== 'hyoe' && !f.boss;
          if (heavy && f.stt >= 0.06 && fig.lastGeo && fig.lastGeo.legs) { const gyf = (xx) => -groundH(this.ch, xx), away = Math.sign(f.x - s.p.x) || 1;
            if (!fig.rag) fig.rag = makeRag(fig.lastGeo, f.face, fig.lastGeo.sc, [away * 230, -230]);
            const up = Ts - 0.42; if (f.stt < up) { stepRag(fig.rag, dt, gyf); pose = ragPose(fig.rag, fx, fy, pose, lerpPose); fig.ragRest = pose; }
            else { const u = (f.stt - up) / 0.42, R0 = fig.ragRest || pose, gP = lerpPose(pose, pose, 0, {});
              pose = u < 0.4 ? lerpPose(R0, POSE.knee, (u / 0.4) * (u / 0.4) * (3 - 2 * u / 0.4), {}) : u < 0.75 ? lerpPose(POSE.knee, POSE.rise, (u - 0.4) / 0.35, {}) : lerpPose(POSE.rise, gP, (u - 0.75) / 0.25, {}); } }
          else if (f.st !== 'stagger') { fig.rag = null; fig.ragRest = null; } }
        // the ronin dashes through him: a flinch
        if (s.p.vault && Math.abs(s.p.x - f.x) < 50 && f.st !== 'dead') { pose = lerpPose(pose, pose, 0, {}); pose.lean -= 0.08; pose.head = (pose.head || 0) - 0.18; pose.hy += 1.5; } // a flinch, the head turning after him
        if (look === 'archer' && Math.abs(f.vx) > 5 && pose.kneel) { pose.kneel = 0; pose.hy = -49; pose.ff = [12, 0]; pose.fb = [-14, 0]; } // he stands to move
        const u = walkLegs(pose, fig.walk || 0, Math.abs(f.vx), f.st, look); fig.gaitU = u;
        // Shizu twirls the naginata once round her back through the wind-up
        if (look === 'shizu' && f.st === 'wind' && f.windT) { const k = clamp(f.stt / (f.windT * 0.85), 0, 1); pose = lerpPose(pose, pose, 0, {}); pose.sw += Math.PI * 2 * (k * k * (3 - 2 * k)) * (fig.twirlDir || 1); }
        if (u >= 0 && (look === 'brute' || look === 'hyoe')) { const ph = Math.floor(u * 2); if (fig.lastPh != null && ph !== fig.lastPh) { fig.sqv = (fig.sqv || 0) + 2.5; this.spawn(MOTE, fx, fy - 2, 0, -8, 0.6, 3, INK); } fig.lastPh = ph; }
      }
      shadow(fx, 20 * (LOOKS[look] ? LOOKS[look].sc : 1));
      const o = { groundY: fy, face: f.face, alpha: al, wind, vx: f.vx, dt, boilN: this.boilN, reduced: this.reduced, sash: f.boss ? acc : null, shield: !!f.shield, draw: look === 'archer' && f.st === 'wind' ? clamp(f.stt / f.windT, 0, 1) : 0, loosed: look === 'archer' && f.st === 'rec' ? clamp(1 - f.stt / 0.45, 0, 1) : 0, shieldOut: (f.st === 'act' && f.atk === 'bash') || (f.guard || 0) >= 0.6, walkPh: fig.gaitU >= 0 ? fig.gaitU * 6.283 : null, running: Math.abs(f.vx) > 200, still: look === 'master' };
      if (f.st === 'opened') o.alpha = al * (0.85 + Math.sin(t * 30) * 0.1);
      if (fig.spinT > 0) { const k = 1 - fig.spinT / 0.38, w = Math.sin(k * Math.PI); pose = lerpPose(pose, pose, 0, {}); pose.lean -= 0.35 * w; pose.sw += 1.6 * w; pose.grip = [pose.grip[0] - 14 * w, pose.grip[1] - 10 * w]; o.wind += w * 6 * -f.face; if (this.hitstop <= 0) fig.spinT -= dt; }
      if (f.boss === 'gonroku' && f.st === 'act' && f.atk === 'lunge' && !fig.slammed && f.stt > 0.06) { fig.slammed = true; this.crack(fx + f.face * 78, -groundH(this.ch, fx + f.face * 78), f.face); this.shake = Math.max(this.shake, 0.6); }
      if (f.st !== 'act') fig.slammed = false;
      const geo = this.fig(g, fx, fy, look, pose, fig, o); fig.lastGeo = geo;
      // telegraph: brush flick over the head, glint on the weapon (red = unblockable)
      this.trail(g, fig, o._tip, f.st === 'act' || (f.st === 'rec' && f.stt < 0.03), 8, dt, { foe: 1, stopX: s.p.x }); // [inkfx] a foe's arc is lighter, ends at the ronin, dries in 2-3 frames
      if (look === 'hyoe' && this.red > 0.2 && Math.random() < 0.35) this.spawn(GOLD, geo.N[0] - f.face * 14, geo.N[1] - 40, 0, -30, 2.5, 1 + Math.random() * 1.4, '#ffb46a');
      if (fig.tell && (f.st === 'wind' || f.st === 'act')) this.drawTell(g, fig.tell, o._tip || geo.G, geo.Hd, f.face);
      if (f.st === 'opened') this.drawOpened(g, geo.Hd, f.stt);
    }
    // standoff opponent
    if (s.so && s.so.st !== 'cut') this.drawStandoffOpp(g, s, dt);
    if (!s.so && this.lastSo) this.lastSo = null;
    // arrows
    g.strokeStyle = INK; g.lineCap = 'round';
    for (const ar of s.arrows) { const x = lerp(ar.ox ?? ar.x, ar.x, a), y = -groundH(this.ch, x) - ar.y, d = Math.sign(ar.vx); g.globalAlpha = 0.95; g.lineWidth = 1.4; g.beginPath(); g.moveTo(x - d * 22, y); g.lineTo(x, y); g.stroke(); g.lineWidth = 1; g.beginPath(); g.moveTo(x - d * 22, y); g.lineTo(x - d * 27, y - 3); g.moveTo(x - d * 22, y); g.lineTo(x - d * 27, y + 3); g.stroke(); g.globalAlpha = 0.25; g.lineWidth = 2; g.beginPath(); g.moveTo(x - d * 60, y); g.lineTo(x - d * 22, y); g.stroke(); g.globalAlpha = 1; if (ar.ref) { g.fillStyle = acc; g.beginPath(); g.arc(x, y, 2.5, 0, 6.3); g.fill(); } }
    // the ronin
    const fig = this.pfig; fig.t += dt;
    if (p.st === 'dodge' && fig.lastSt !== 'dodge') fig.fromRun = Math.abs(fig.lvx || 0) > 190; fig.lastSt = p.st;
    const pst = { st: p.st, stt: p.st === 'dead' && s.phase === 'dead' ? s.pt : p.stt, combo: p.combo, drawn: p.drawn, dodgeDir: p.dodgeDir, face: p.face, fromRun: fig.fromRun };
    if (mode === 'title') { pst.st = 'idle'; pst.drawn = false; }
    if (s.phase === 'ending') { pst.st = s.pt > 2.5 ? 'kneel' : 'idle'; pst.stt = s.pt - 2.5; pst.drawn = s.pt > 1.2; }
    const holdPose = this.hitstop > 0 || (this.zan > 0 && (p.st === 'slash' || p.st === 'heavy' || p.st === 'counter' || p.st === 'idle' || p.st === 'iai' || (p.st === 'move' && Math.abs(p.vx) < 60)));
    let pose = fig.pose;
    const moving = p.st === 'move' || (s.phase === 'standoff' && Math.abs(p.vx) > 1) || (mode === 'title');
    const accel = (p.vx - (fig.lvx ?? p.vx)) / Math.max(dt, 1e-3); fig.lvx = p.vx; fig.acc = lerp(fig.acc || 0, accel * Math.sign(p.face), Math.min(1, dt * 8));
    if (!holdPose || !fig.pose.ff) {
      pose = poseFor(fig, pst, 'ronin', t, true, { dt, slash: PT.slash, heavy: PT.heavy, counter: PT.counter, hitDmg: this.pHitDmg, wary: !!s.arena || s.foes.some((f) => f.st !== 'dead' && Math.abs(f.x - p.x) < 420) });
      // after the last foe: a flick of the blade, then a slow sheathe along the left hand into the scabbard mouth
      if (this.sheathe >= 0) { this.sheathe += dt; const k = this.sheathe; const VK = [ // the victories: a flick and a slow sheathe; a held breath then the sheathe; the sheathe then a bow to the fallen
          [[0, POSE.guard], [0.16, POSE.flick], [0.36, POSE.flick], [1.0, POSE.sheathing], [1.2, POSE.stand]],
          [[0, POSE.guard], [0.5, VIC_BREATH], [1.0, VIC_BREATH], [1.2, POSE.flick], [1.7, POSE.sheathing], [1.9, POSE.stand]],
          [[0, POSE.guard], [0.16, POSE.flick], [0.3, POSE.flick], [0.85, POSE.sheathing], [1.0, POSE.stand], [1.5, POSE.bow], [1.9, POSE.bow], [2.3, POSE.stand]]][this.vic || 0];
        if (k > VK[VK.length - 1][0] || !(p.st === 'idle' || p.st === 'move')) this.sheathe = -1; else { const K = VK; let j = 1; while (j < K.length - 1 && k > K[j][0]) j++; lerpPose(K[j - 1][1], K[j][1], clamp((k - K[j - 1][0]) / (K[j][0] - K[j - 1][0]), 0, 1), pose); } }
      // a run start: two quick, short, driving steps from rest (cadence ahead of speed, deep lean), then the stride opens
      const fromRest = moving && mode !== 'title' && Math.abs(p.vx) > 8;
      if (!fromRest) fig.startT = -1; else if (fig.startT === -1 || fig.startT == null) fig.startT = fig.wasStill ? 0 : 9;
      fig.wasStill = !fromRest && Math.abs(p.vx) < 8;
      const starting = fig.startT >= 0 && fig.startT < 0.4; if (fig.startT >= 0) fig.startT += dt;
      if (moving) fig.walk = (fig.walk || 0) + (mode === 'title' ? 0 : starting ? Math.max(Math.abs(p.vx), 330) : Math.abs(p.vx)) * dt;
      // one continuous gait: the phase advances by distance over the current cycle length (so the cycle can change
      // with speed without a jump), the stride blends walk to sprint by speed, and eases in at a start and out at a stop
      { const sp = Math.abs(p.vx), on = moving && mode !== 'title' && sp > 8 && (p.st === 'move' || p.st === 'idle'); fig.gK = (fig.gK ?? 0) + (gaitK('ronin', sp) - (fig.gK ?? 0)) * Math.min(1, dt / 0.22); // the body eases into the sprint's lean and stride over about a quarter second
        fig.gAmp = clamp((fig.gAmp || 0) + (on ? 1 : -1) * dt / 0.2, 0, 1); if (on) fig.gPh = (fig.gPh || 0) + sp * dt / gaitCycle('ronin', sp);
        fig.gaitU = fig.gAmp > 0 && mode !== 'title' && (p.st === 'move' || p.st === 'idle') ? walkLegs(pose, 0, Math.max(sp, 9), 'move', 'ronin', fig.acc * fig.gAmp, { phase: fig.gPh || 0, amp: E3(fig.gAmp), k: fig.gK }) : -1; }
      // a sprint: a puff of dust (or the chapter's petals or snow) at every footfall
      if (fig.gaitU >= 0 && Math.abs(p.vx) > 200 && p.st === 'move') { const ph = Math.floor(fig.gaitU * 2); if (fig.lastStep != null && ph !== fig.lastStep && !this.reduced) { const k = CHAPTERS[this.ch].key, fx2 = px + p.face * 8, gy2 = -groundH(this.ch, fx2) - 2; for (let j = 0; j < 4; j++) this.spawn(MOTE, fx2 + (Math.random() - 0.5) * 10, gy2, -p.face * (30 + Math.random() * 50), -10 - Math.random() * 16, 0.5, 2.5 + Math.random() * 2, INK); if (k === 'castle') this.spawn(PETAL, fx2, gy2 - 4, -p.face * 60, -30, 1.2, 4, CHAPTERS[this.ch].accent); if (k === 'snow') this.spawn(SNOW, fx2, gy2, -p.face * 50, -40, 1, 1.6, '#f4f1ea'); } fig.lastStep = ph; } else fig.lastStep = null;
      if (false && starting && fig.gaitU >= 0) { const k = 1 - fig.startT / 0.4, e = 0.55 + 0.45 * (1 - k); pose.ff = [pose.ff[0] * e, pose.ff[1]]; pose.fb = [pose.fb[0] * e, pose.fb[1]]; pose.lean += 0.16 * k; pose.hy += 4 * k; }
      if (p.st === 'move' && fig.acc < -600 && Math.abs(p.vx) > 30) { const k = clamp(-fig.acc / 1800, 0, 1); pose.ff = [lerp(pose.ff[0], 30, k), lerp(pose.ff[1], 0, k)]; pose.fb = [lerp(pose.fb[0], -18, k), lerp(pose.fb[1], -3, k)]; pose.hy += 5 * k; pose.lean -= 0.12 * k; fig.skid = true; if (Math.random() < 0.6) this.spawn(MOTE, px + p.face * 26, -groundH(this.ch, px) - 2, p.face * 40, -10, 0.6, 3, INK); }
      else if (fig.skid && Math.abs(p.vx) < 20) { fig.skid = false; fig.sqv = (fig.sqv || 0) + 3; }
    }
    const fx = this.flourish(s, p, fig, pose, dt); if (fx && fx.pose) pose = fx.pose;
    { const PS = s.so && standoffPass(s.so); if (PS && p.st === 'iai') { const E2 = (u) => u * u * (3 - 2 * u);
        if (PS.phase === 'dash') pose = lerpPose(POSE.iai, ZAN_X, E2(clamp(PS.k * 1.3 - 0.3, 0, 1)), {});
        else if (PS.phase === 'hold') { pose = lerpPose(ZAN_X, ZAN_X, 0, {}); pose.hy += 1.2 * Math.sin(PS.k * Math.PI); } // held, breathing
        else pose = PS.k < 0.7 ? lerpPose(ZAN_X, POSE.sheathing, E2(PS.k / 0.7), {}) : lerpPose(POSE.sheathing, POSE.stand, E2((PS.k - 0.7) / 0.3), {}); } } // the slow noto
    this.lastP = { x: px };
    // the ronin's death: the scripted beat (to the knees, thrown back, or spun), then the ragdoll takes him down
    if (p.st === 'dead' && s.phase === 'dead') { const v = (fig.vars && fig.vars.death) || 0, at = [0.62, 0.1, 0.35][v], gyf = (xx) => -groundH(this.ch, xx);
      if (!fig.rag && s.pt >= at && fig.lastGeoP && fig.lastGeoP.legs) fig.rag = makeRag(fig.lastGeoP, p.face, fig.lastGeoP.sc, v === 1 ? [-p.face * 240, -200] : [p.face * 120, -30]);
      if (fig.rag) { if (this.hitstop <= 0) stepRag(fig.rag, dt, gyf); pose = ragPose(fig.rag, px, py, pose, lerpPose); } }
    else fig.rag = null;
    if (fig.recoil > 0) { const k = Math.sin(Math.PI * Math.min(1, (0.24 - fig.recoil) / 0.24 * 1.6 + 0.15)) * clamp(fig.recoil / 0.12, 0, 1); pose = Object.assign({}, pose, { lean: pose.lean - 0.16 * k, grip: [pose.grip[0] - 6 * k, pose.grip[1] - 5 * k], sw: pose.sw - 0.22 * k, hy: pose.hy + 2 * k }); if (this.hitstop <= 0) fig.recoil -= dt; }
    const roll = 0;
    fig.kick = (fig.kick || 0) * Math.exp(-dt * 10);
    // the dodge skids: dust (and the chapter's petals or snow) thrown from the feet
    if (p.st === 'dodge' && p.stt > 0.1 && p.stt < 0.36 && Math.random() < (this.reduced ? 0.3 : 0.8)) { const k = CHAPTERS[this.ch].key, gx = px - p.dodgeDir * 18; this.spawn(MOTE, gx + (Math.random() - 0.5) * 16, -groundH(this.ch, gx) - 2, -p.dodgeDir * (40 + Math.random() * 60), -10 - Math.random() * 20, 0.7, 3 + Math.random() * 3, INK); if (k === 'snow') this.spawn(SNOW, gx, -groundH(this.ch, gx) - 3, -p.dodgeDir * 80, -60 - Math.random() * 40, 1.2, 1.6, '#f4f1ea'); if (k === 'castle') this.spawn(PETAL, gx, -groundH(this.ch, gx) - 4, -p.dodgeDir * 60, -40, 2, 2.4, acc); }
    const dead = p.st === 'dead';
    shadow(px, 22);
    const scarfCol = '#d6cbb0'; // the long pale cloth down his back
    const ex = this.expr; ex.t -= dt; let expr = ex.t > 0 ? ex.k : 'calm'; if (p.st === 'hit' || p.st === 'dead') expr = 'hurt'; if (s.phase === 'ending' || p.st === 'iai') expr = 'win';
    const o = { groundY: -groundH(this.ch, px), face: p.face, alpha: 1, wind: wind + this.gustAt(px) * 1.4, vx: p.vx, roll, scarf: scarfCol, dt, boilN: this.boilN, reduced: this.reduced, expr, walkPh: fig.gaitU >= 0 ? fig.gaitU * 6.283 : null, running: Math.abs(p.vx) > 200 && p.st === 'move', runK: (fig.gK || 0) * (fig.gAmp || 0), gAmp: fig.gAmp || 0, noHat: !!this.hat };
    // scarf anchor follows the neck of the previous pose (close enough at 60 fps)
    if (fx) { o.fx = fx; if (fx.whirl) o.wind += fx.whirl; if (fx.rot || fx.lift) o.tuck = 1; if (fx.dash) o.wind -= p.face * 6; }
    if (p.y > 4) o.tuck = 1; // in the air the hakama wraps each leg (a tucked ball keeps one wrapped garment)
    // the flip's motion arc: one thin, fading brush stroke along the path of the hips
    { const A2 = fig.flArc || (fig.flArc = []); if (fx && fx.arc) { A2.push([px, py - (-pose.hy * 1.18)]); if (A2.length > 26) A2.shift(); fig.flArcT = 0; } else fig.flArcT = (fig.flArcT || 0) + dt;
      if (A2.length > 3 && fig.flArcT < 0.3) { const fl = []; for (const q of A2) fl.push(q[0], q[1]); ribbon(g, fl, (u) => 2.6 * Math.sin(Math.PI * u) * u, INK, 0.28 * (1 - fig.flArcT / 0.3), 0); } else if (fig.flArcT >= 0.3) A2.length = 0; }
    // at full sprint, a few broken dry-brush streaks in the air behind him (ink, never cartoon lines)
    if (Math.abs(p.vx) > 230 && p.st === 'move' && !this.reduced) { const k = clamp((Math.abs(p.vx) - 230) / 30, 0, 1); for (let j = 0; j < 3; j++) { const yy = py - 34 - j * 22 + Math.sin(this.time * 7 + j * 2) * 3, x0 = px - p.face * (26 + j * 9), L2 = 46 + j * 14, pts = []; for (let q = 0; q <= 6; q++) pts.push([x0 - p.face * L2 * q / 6, yy + Math.sin(q + j) * 1.2]); this.windStroke(g, pts, 2.2, 0.16 * k, j * 1.7 + this.time); } }
    // the dash through a foe: while he overlaps the foe, a little translucent, with two faint copies trailing along the path
    { const T2 = fig.dashT || (fig.dashT = []); if (fx && fx.dash) { T2.push(px); if (T2.length > 6) T2.shift(); } else T2.length = 0;
      const over = fx && fx.dash && s.foes.some((q) => q.st !== 'dead' && Math.abs(q.x - px) < 34);
      if (over && T2.length > 4 && !this.reduced) { for (const [j, al] of [[0, 0.12], [2, 0.22]]) this.fig(g, T2[j], -groundH(this.ch, T2[j]), 'ronin', pose, fig, Object.assign({}, o, { alpha: al, dt: 0 })); }
      if (over) o.alpha = 0.7; }
    const geo = this.fig(g, px + (fig.rag ? 0 : fig.kick || 0), py, 'ronin', pose, fig, o); fig.lastHd = geo.Hd; fig.lastGeoP = geo;
    if (fig.pfx && fig.pfx.t < 0.12) { fig.parryX = geo.G[0] + geo.dx * 34 * geo.sc; fig.parryY = geo.G[1] + geo.dy * 34 * geo.sc; fig.crossPt = [fig.parryX, fig.parryY]; } else { fig.parryX = fig.parryY = null; fig.crossPt = null; } // where the blades cross: for the ink burst
    stepScarf(fig, geo.N[0] - p.face * 2, geo.N[1] + 2, p.face, wind + this.gustAt(px) * 1.4, p.vx, dt, !fig.scarf.inited);
    const A0 = p.st === 'slash' ? PT.slash[p.combo || 0] : p.st === 'heavy' ? PT.heavy : p.st === 'counter' ? PT.counter : null;
    this.trail(g, fig, o._tip, !!A0 && p.stt > A0.wind * 0.85 && p.stt < A0.wind + A0.act + 0.03, p.st === 'slash' ? 9 : 13, dt);
    // (the guard is read from the pose itself: no ring)
    if (dead) { /* body lies; the dissolve happens in the dead overlay */ }
  }
  // the cut stroke: one loaded stroke of soft warm black ink along the blade tip's real arc. A sharp entry, a full
  // belly as thick as a forearm, a dry split-bristle tail; a faint wet halo where it bleeds into the paper; droplets
  // thrown off the tip. It dries over about 8 frames, the belly last; heavy cuts are broader and dry slower; a kill
  // stroke is the boldest, with a fleck of vermilion.
  trail(g, fig, tip, live, w, dt, fo = null) {
    const T = fig.trailPts || (fig.trailPts = []), heavy = w > 9, dry = fo ? 0.05 : heavy ? 0.22 : 0.15;
    if (live && tip) {
      if (!fig.trailLive) { T.length = 0; fig.trailFade = 0; fig.trailKill = false; }
      const last = T[T.length - 1]; const sp = last ? Math.hypot(tip[0] - last[0], tip[1] - last[1]) : 0;
      T.push([tip[0], tip[1], sp]); if (T.length > (fo ? 7 : 30)) T.shift(); // [inkfx] a foe's stroke is only the last ~0.1 s of the swing
      fig.trailLive = true; fig.trailFade = 0;
    } else {
      if (fig.trailLive) { fig.trailLive = false; // the end of the arc: droplets flung off the tip
        const a = T[T.length - 1], b = T[T.length - 2]; if (a && b) { const dx = a[0] - b[0], dy = a[1] - b[1], l = Math.hypot(dx, dy) || 1; for (let i = 0; i < (heavy ? 9 : 6); i++) this.spawn(DROP, a[0], a[1], dx / l * (160 + Math.random() * 220) + (Math.random() - 0.5) * 60, dy / l * (160 + Math.random() * 180) - 40 - Math.random() * 60, 1.4, 0.7 + Math.random() * 1.6, INK); }
        if (this.time - (this.killT || -9) < 0.25) fig.trailKill = true; }
      fig.trailFade = (fig.trailFade || 0) + dt;
    }
    if (T.length < 3 || fig.trailFade > dry) return;
    const k = fig.trailFade / dry, n = T.length; let mx = 1; for (const q of T) mx = Math.max(mx, q[2]);
    let from = 0; while (from < n - 3 && T[from + 1][2] < mx * 0.25) from++;
    const raw = []; for (let i = from; i < n; i++) raw.push(T[i][0], T[i][1]);
    if (raw.length < 6) return;
    // smooth the sampled tip path (Catmull-Rom) so a fast arc is a curve, not a polyline
    const pts = []; { const m = raw.length >> 1, P = (i) => [raw[Math.max(0, Math.min(m - 1, i)) * 2], raw[Math.max(0, Math.min(m - 1, i)) * 2 + 1]];
      for (let i = 0; i < m - 1; i++) { const a0 = P(i - 1), a1 = P(i), a2 = P(i + 1), a3 = P(i + 2);
        for (let j = 0; j < 4; j++) { const t = j / 4, t2 = t * t, t3 = t2 * t; for (let c = 0; c < 2; c++) pts.push(0.5 * (2 * a1[c] + (-a0[c] + a2[c]) * t + (2 * a0[c] - 5 * a1[c] + 4 * a2[c] - a3[c]) * t2 + (-a0[c] + 3 * a1[c] - 3 * a2[c] + a3[c]) * t3)); } }
      pts.push(raw[raw.length - 2], raw[raw.length - 1]); }
    if (fo) { // [inkfx] a foe's cut ends where it meets the ronin's body, thick at the start and dry and thin at the end
      const side = Math.sign(pts[0] - fo.stopX) || 1; for (let i = 2; i < pts.length; i += 2) if ((pts[i] - fo.stopX) * side < 14) { pts.length = i; break; }
      if (pts.length < 6) return;
      const kf = fig.trailFade / dry, Wf = 4.6, prof = (u) => Wf * Math.pow(Math.sin(Math.PI * Math.min(1, u * 0.9 + 0.08)), 0.7); // [inkfx] a thin grey stroke, never a black crescent
      ribbon(g, pts, prof, '#5d554c', 0.62 * Math.pow(1 - kf, 1.2), 0.3);
      { const top = []; for (let i = 0; i < pts.length; i += 2) top.push(pts[i], pts[i + 1] - 1.6); ribbon(g, top, (u) => 0.9 * Math.sin(Math.PI * u), '#eee4cf', 0.7 * Math.pow(1 - kf, 1.2), 0); } // the paper-white edge
      g.globalAlpha = 1; return; }
    const kill = fig.trailKill, W = Math.min(w * 1.55, 16) * (kill ? 1.2 : 1), ink = '#221c17';
    // one loaded sweep: a firm entry a third of the belly's width, swelling to the belly mid-arc, thinning to a dry split tail
    const prof = (u) => (u < 0.5 ? 0.3 + 0.7 * Math.pow(Math.sin(Math.PI * 0.5 * u / 0.5), 1.6) : 1 - 0.72 * Math.pow((u - 0.5) / 0.5, 1.1));
    // the wet halo
    ribbon(g, pts, (u) => W * 1.9 * prof(u), '#3a2c22', 0.1 * (1 - k), 0);
    // the stroke: the entry and tail dry first, the belly lingers
    ribbon(g, pts, (u) => W * prof(u) * (1 - k * 0.35), ink, 0.88 * Math.pow(1 - k, 1.4), 0);
    { const m = pts.length >> 1, a = Math.floor(m * 0.2), b = Math.ceil(m * 0.72), sub = pts.slice(a * 2, b * 2); if (sub.length >= 6) ribbon(g, sub, (u) => W * 0.8 * Math.sin(Math.PI * u) * prof(0.2 + u * 0.52), ink, 0.75 * Math.pow(1 - k, 0.6), 0); }
    { const m = pts.length >> 1; g.strokeStyle = '#e8dcc2'; g.lineCap = 'round';
      for (let bI = -2; bI <= 2; bI++) { g.globalAlpha = 0.32 * Math.pow(1 - k, 0.8); g.lineWidth = 0.7; g.beginPath(); let on = false;
        for (let i = 1; i < m - 1; i++) { const ax = pts[(i + 1) * 2] - pts[i * 2], ay = pts[(i + 1) * 2 + 1] - pts[i * 2 + 1], l = Math.hypot(ax, ay) || 1, u = i / (m - 1), off = bI * W * 0.17 * prof(u);
          const x = pts[i * 2] - ay / l * off, y = pts[i * 2 + 1] + ax / l * off, gap = Math.sin(i * 0.9 + bI * 3.1) > 0.2 - u * 0.6;
          if (gap) { on = false; continue; } if (!on) { g.moveTo(x, y); on = true; } else g.lineTo(x, y); }
        g.stroke(); } }
    // split bristles at the tail, with gaps where the brush ran dry
    { const m = pts.length >> 1, s0 = Math.floor(m * 0.62); g.strokeStyle = ink; g.lineCap = 'round';
      for (let bI = -2; bI <= 2; bI++) { g.globalAlpha = 0.55 * (1 - k); g.lineWidth = 0.9; g.beginPath(); let on = false;
        for (let i = s0; i < m - 1; i++) { const ax = pts[(i + 1) * 2] - pts[i * 2], ay = pts[(i + 1) * 2 + 1] - pts[i * 2 + 1], l = Math.hypot(ax, ay) || 1, u = i / (m - 1), off = bI * W * 0.22 * (1 + (u - 0.62) * 1.6);
          const x = pts[i * 2] - ay / l * off, y = pts[i * 2 + 1] + ax / l * off, gap = Math.sin(i * 1.7 + bI * 2.3) > 0.55;
          if (gap) { on = false; continue; } if (!on) { g.moveTo(x, y); on = true; } else g.lineTo(x, y); }
        g.stroke(); } }
    // the kill: a fleck of vermilion in the belly
    if (kill) { const m = pts.length >> 1, i = Math.floor(m * 0.45); g.globalAlpha = 0.85 * (1 - k); g.fillStyle = '#b8321e'; g.beginPath(); g.arc(pts[i * 2] + W * 0.3, pts[i * 2 + 1] - W * 0.2, W * 0.22, 0, 6.3); g.fill(); }
    g.globalAlpha = 1;
  }
  drawTell(g, tell, tip, head, face) {
    const age = this.time - tell.t0; if (age > 0.5) return;
    const k = clamp(age / 0.12, 0, 1), fade = clamp(1 - (age - 0.18) / 0.32, 0, 1);
    // brush flick: a quick dark stroke above the head
    if (age < 0.4) { g.globalAlpha = fade; g.strokeStyle = tell.red ? RED : INK; g.lineCap = 'round'; ribbon(g, [head[0] - face * 4, head[1] - 22, head[0] + face * 2, head[1] - 30, head[0] + face * 10, head[1] - 34], (u) => 3.4 * (1 - u) + 0.3, tell.red ? RED : INK, fade * 0.9, 0); }
    // glint: four-point star
    const r = (tell.red ? 18 : 13) * (0.4 + k * 0.6) * (0.5 + fade * 0.5), x = tip[0], y = tip[1];
    g.save(); g.translate(x, y); g.rotate(age * 2);
    const hot = tell.red && this.red > 0.3; // against the red sky the unblockable glint burns white with a dark core
    g.globalAlpha = fade; g.fillStyle = hot ? '#fff6e6' : tell.red ? RED : '#fffaf0';
    g.beginPath(); for (let i = 0; i < 8; i++) { const rr = i % 2 ? r * 0.18 : r, an = (i / 8) * Math.PI * 2; g.lineTo(Math.cos(an) * rr, Math.sin(an) * rr); } g.closePath(); g.fill();
    g.strokeStyle = tell.red ? mix(RED, INK, 0.4) : INK; g.lineWidth = 0.9; g.stroke();
    if (!tell.red) { g.globalAlpha = fade * 0.5; g.beginPath(); g.arc(0, 0, r * 0.6, 0, 6.3); g.stroke(); }
    else if (hot) { g.globalAlpha = fade; g.fillStyle = INK; g.beginPath(); g.arc(0, 0, r * 0.22, 0, 6.3); g.fill(); g.strokeStyle = INK; g.lineWidth = 2; g.beginPath(); g.arc(0, 0, r * 1.1, 0, 6.3); g.stroke(); }
    else { g.globalAlpha = fade * 0.35; g.fillStyle = RED; g.beginPath(); g.arc(0, 0, r * 1.4, 0, 6.3); g.fill(); }
    g.restore(); g.globalAlpha = 1;
  }
  drawOpened(g, head, tt) {
    // a broken circle over an off-balance foe: strike now
    g.globalAlpha = clamp(1 - tt / 1.2, 0, 1) * 0.85; g.strokeStyle = INK; g.lineWidth = 2; g.lineCap = 'round';
    g.beginPath(); g.arc(head[0], head[1] - 26, 7 + tt * 4, 0.3, Math.PI * 1.75); g.stroke(); g.globalAlpha = 1;
  }
  drawStandoffOpp(g, s, dt) {
    const so = s.so, fig = this.ofig, t = this.time; fig.t += dt;
    if (this.lastSo !== so.idx + ':' + so.ev) { this.lastSo = so.idx + ':' + so.ev; fig.snap = true; fig.dieT = 0; }
    const x = lerp(so.oppOX, so.oppX, this.alpha), y = -groundH(this.ch, x), look = so.type, face = -1;
    const pose = standoffPose(so); let P;
    const gp = look === 'spear' ? POSE.thw : POSE.focus;
    const tgt = fig.target;
    if (pose === 'walk' || pose === 'next') { lerpPose(look === 'spear' ? POSE.thw : POSE.stand, POSE.stand, 0, tgt); }
    else if (pose === 'feint') { lerpPose(gp, gp, 0, tgt); tgt.lean -= 0.07; tgt.head = (tgt.head || 0) - 0.06; tgt.grip = [tgt.grip[0] - 2, tgt.grip[1] - 3]; } // a feint: only a shoulder twitch
    else if (pose === 'tell') { lerpPose(gp, gp, 0, tgt); tgt.hx = (tgt.hx || 0) + 4; tgt.hy -= 2.5; tgt.lean += 0.1; tgt.head = (tgt.head || 0) + 0.12; tgt.ff = [tgt.ff[0] + 2, 0]; tgt.grip = [tgt.grip[0] + 3, tgt.grip[1] + 2]; tgt.hand = [7, -8]; tgt.handK = 1; } // about to draw: weight onto the front leg, the head lowers, the hand closes on the hilt
    else if (pose === 'strike') { lerpPose(gp, look === 'spear' ? POSE.tha : POSE.s1a, clamp(so.ts / 0.25, 0, 1) * 0.6, tgt); tgt.hy -= 6; tgt.rk = 0; } // the hips rise as the steel comes out
    else if (pose === 'cut') { if (so.t < 0.6) lerpPose(POSE.s1a, POSE.stun, so.t / 0.6, tgt); else lerpPose(POSE.stun, POSE.dead, clamp((so.t - 0.6) / 0.4, 0, 1), tgt); }
    else if (pose === 'fail') lerpPose(POSE.s1w, POSE.s1a, clamp(so.t / 0.12, 0, 1), tgt);
    else { lerpPose(gp, gp, 0, tgt); if (pose === 'wait' && look !== 'spear') { tgt.lean -= 0.08; tgt.hx = (tgt.hx || 0) - 3; tgt.handK = 0; } }
    if (!fig.pose.ff || fig.snap) { lerpPose(tgt, tgt, 0, fig.pose); fig.snap = false; }
    lerpPose(fig.pose, tgt, Math.min(1, dt * (pose === 'feint' ? 30 : 14)), fig.pose);
    P = fig.pose;
    let al = 1; if (pose === 'cut' && so.t > 0.9) { al = clamp(1 - (so.t - 0.9) / 0.6, 0, 1); if (Math.random() < 0.7) this.spawn(MOTE, x + (Math.random() - 0.5) * 30, y - Math.random() * 80, s.wind.w * 20 + 5, -12, 1.4, 3 + Math.random() * 4, INK); if (!fig.dis) { fig.dis = 1; this.dissolveAt(x, y, CHAPTERS[this.ch].accent, 30); } } else fig.dis = 0;
    if (pose === 'walk' || pose === 'next') { fig.walk = (fig.walk || 0) + 150 * dt; walkLegs(P, fig.walk, 150, 'move'); }
    g.globalAlpha = 0.16; g.fillStyle = INK; g.beginPath(); g.ellipse(x, y + 1, 18, 3.5, 0, 0, 6.3); g.fill(); g.globalAlpha = 1;
    const o = { face, alpha: al, wind: s.wind.w, vx: 0, dt, boilN: this.boilN, reduced: this.reduced };
    const geo = this.fig(g, x, y, look, P, fig, o);
    if (pose === 'feint' && fig.flick && t - fig.flick < 0.3) { const age = t - fig.flick; ribbon(g, [geo.Hd[0] + 4, geo.Hd[1] - 22, geo.Hd[0] - 2, geo.Hd[1] - 30, geo.Hd[0] - 10, geo.Hd[1] - 34], (u) => 3.2 * (1 - u) + 0.3, INK, clamp(1 - age / 0.3, 0, 1) * 0.8, 0); }
    // the left thumb pushes the guard out of the scabbard mouth: a sliver of bright blade
    if ((pose === 'tell' || pose === 'strike') && look !== 'spear' && geo.H) { const sc2 = geo.sc || 1, bl = pose === 'strike' ? 30 : 7, m0 = [geo.H[0] + face * 6 * sc2, geo.H[1] - 6 * sc2], dx = face * Math.cos(0.45), dy = -Math.sin(0.45); g.globalAlpha = 0.95; g.strokeStyle = '#f4efe2'; g.lineWidth = 1.6 * sc2; g.lineCap = 'round'; g.beginPath(); g.moveTo(m0[0], m0[1]); g.lineTo(m0[0] + dx * bl * sc2, m0[1] + dy * bl * sc2); g.stroke(); g.globalAlpha = 1; } // on the strike a hand's length of bare blade: the one white thing on the plate
    if (pose === 'strike' && fig.tell) this.drawTell(g, fig.tell, o._tip || geo.G, geo.Hd, face);
    // the cut: one long horizontal stroke across the frame
    if (this.cutFx) { const c = this.cutFx; c.t += dt; const k = clamp(c.t / 0.12, 0, 1), fade = clamp(1 - (c.t - 0.3) / 0.9, 0, 1); if (fade <= 0) this.cutFx = null; else { const yy = y - 64, x0 = x - 260, x1 = x0 + 520 * k; ribbon(g, [x0, yy + 6, (x0 + x1) / 2, yy - 2, x1, yy - 6], (u) => Math.sin(u * Math.PI) * 9 * fade + 0.5, INK, 0.9 * fade, 0.3); } }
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
    // weather spawns across the visible world
    const halfW = v.W / 2 / (v.k * v.zoom), top = v.camY - 100 - (v.cy / (v.k * v.zoom)), bot = v.camY + (v.H - v.cy) / (v.k * v.zoom) - 100;
    const rate = { bamboo: 2.2, terraces: 5, torii: 1.2, snow: this.reduced ? 26 : 70, castle: 6 }[key] * (s.phase === 'standoff' ? 0.15 : 1);
    this.weatherAcc += dt * rate * (1 + this.red * 1.5);
    while (this.weatherAcc > 1) {
      this.weatherAcc -= 1;
      const x = v.camX + (Math.random() * 2.2 - 1.1) * halfW - wind * 120, y = top + Math.random() * (bot - top) * 0.5 - 20;
      if (this.red > 0.3 && Math.random() < 0.5) { const pc = REDP[key].part; const q = this.spawn(key === 'snow' ? SNOW : key === 'castle' ? PETAL : LEAF, x, top + Math.random() * (bot - top) * 0.6, 0, 20, 6, key === 'snow' ? 1.6 : 5, pc); continue; }
      if (key === 'snow') this.spawn(SNOW, x, top - 10 + Math.random() * 40, 0, 30 + Math.random() * 30, 9, 0.7 + Math.random() * 1.6, '#f4f1ea');
      else if (key === 'castle') this.spawn(PETAL, x, y, 0, 10, 8, 2 + Math.random() * 1.8, acc);
      else if (key === 'terraces') { if (Math.random() < 0.7) this.spawn(GOLD, x, top + (bot - top) * (0.35 + Math.random() * 0.5), 0, -4, 6, 0.8 + Math.random() * 1.2, acc); else this.spawn(LEAF, x, y, 0, 10, 8, 5 + Math.random() * 3, INK); }
      else if (key === 'torii') { if (Math.random() < 0.6) this.spawn(MIST, x, top + (bot - top) * (0.4 + Math.random() * 0.5), 0, 0, 9, 40 + Math.random() * 60, C.paper); else this.spawn(LEAF, x, y, 0, 10, 8, 5, INK); }
      else this.spawn(LEAF, x, y, 0, 12, 8, 6 + Math.random() * 4, Math.random() < 0.5 ? acc : INK);
    }
    // wind gust: leaves stream from the ronin toward what the wind wants you to find
    if (this.gust) {
      const G = this.gust; G.t += dt; if (G.t > 2.6) this.gust = null;
      else if (G.t < 2.0) for (let i = 0; i < (this.reduced ? 1 : 3); i++) { const sx = s.p.x - Math.sign(G.tx - s.p.x) * 60 + (Math.random() - 0.5) * 80, gy = -groundH(this.ch, s.p.x); const p = this.spawn(GUST, sx, gy - 20 - Math.random() * 110, 0, 0, 2.6, 5 + Math.random() * 3, Math.random() < 0.6 ? acc : INK); if (p) { p.tx = G.tx; p.ty = -groundH(this.ch, G.tx) - 40 - Math.random() * 30; } }
    }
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
          // soft ink dispersing in water: a blurred dab that spreads, stretches with the wind and pales
          p.vx += (wind * 40 - p.vx) * dt; p.x += p.vx * dt; p.y += p.vy * dt; const r = p.size * (0.7 + u * 2.2);
          g.save(); g.translate(p.x, p.y); g.rotate(Math.atan2(p.vy, p.vx || 0.001)); g.globalAlpha = 0.26 * (1 - u) * (p.col === INK ? 1 : 1.4); g.drawImage(SOFT, -r * 1.6, -r * 0.8, r * 3.2, r * 1.6); g.restore(); break;
        }
        case SMOKE: { p.vx += (wind * 18 - p.vx) * dt; p.x += p.vx * dt + Math.sin(t * 2 + p.seed * 9) * 0.3; p.y += p.vy * dt; g.globalAlpha = 0.14 * (1 - u); g.strokeStyle = INK; g.lineWidth = p.size * (1 + u); g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(p.x + Math.sin(t * 3 + p.seed * 5) * 3, p.y - 6); g.stroke(); break; }
        case SNOW: { const wx = wind * 140 + Math.sin(t * 1.3 + p.seed * 11) * 16; p.vx += (wx - p.vx) * dt * 2; p.x += p.vx * dt; p.y += p.vy * dt; if (p.y > -groundH(this.ch, p.x) + 30) { p.on = 0; break; } g.globalAlpha = 0.85 * fade; g.fillStyle = p.col; g.beginPath(); g.arc(p.x, p.y, p.size, 0, 6.3); g.fill(); break; }
        case GOLD: { p.x += (wind * 20 + Math.sin(t + p.seed * 8) * 8) * dt; p.y += (p.vy + Math.sin(t * 1.4 + p.seed * 6) * 6) * dt; g.globalAlpha = (0.3 + 0.5 * Math.abs(Math.sin(t * 3 + p.seed * 20))) * fade; g.fillStyle = p.col; g.beginPath(); g.arc(p.x, p.y, p.size, 0, 6.3); g.fill(); break; }
        case MIST: { p.x += wind * 30 * dt; const gr = g.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.size); gr.addColorStop(0, rgba(p.col, 0.4 * fade)); gr.addColorStop(1, rgba(p.col, 0)); g.globalAlpha = 1; g.fillStyle = gr; g.fillRect(p.x - p.size, p.y - p.size, p.size * 2, p.size * 2); break; }
        case SPARK: { p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= 0.9; p.vy *= 0.9; const l = p.size * (1 - u); g.globalAlpha = 1 - u; g.strokeStyle = INK; g.lineWidth = 2.6; g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(p.x - Math.cos(p.rot) * l, p.y - Math.sin(p.rot) * l); g.stroke(); g.strokeStyle = '#fffaf0'; g.lineWidth = 1.2; g.stroke(); break; }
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
    const { W, H } = this.v, a = clamp(t / 0.6, 0, 1) * (this.reduced ? 0.35 : 0.6);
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
    const size = Math.round(Math.min(H * 0.1, W * 0.1)), x = this.portrait ? W * 0.8 : H / d < 480 ? W * 0.72 : W * 0.85, y0 = H * 0.17; // short landscape phones: clear of the touch pad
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
  drawHUD(g, s, ui) {
    // top left, nearly nothing: a row of short dry-brush ink dashes for health (a lost one cracks, blots, and leaves a
    // faint ghost), three small gourds for resolve. On the dark or red sky a soft paper bloom sits behind, never a box.
    const { W, H } = this.v, d = this.dpr, p = s.p, C = CHAPTERS[this.ch];
    if (s.phase === 'narr' || s.phase === 'ending' || s.phase === 'credits' || s.phase === 'fin' || s.phase === 'haiku') return;
    const top = this.lb > 0.1 ? H * 0.1 * this.lb + 8 * d : 0;
    const x0 = 22 * d, y0 = top + 18 * d, u = 1.05 * d * (this.portrait ? 1.1 : 1), step = 23 * u;
    if (this.hudSim !== s) { this.hudSim = s; this.hudHp = p.hp; this.hudLost = []; }
    if (p.hp < this.hudHp) for (let i = p.hp; i < this.hudHp; i++) this.hudLost[i] = this.time;
    if (p.hp > this.hudHp) for (let i = this.hudHp; i < p.hp; i++) this.hudLost[i] = 0;
    this.hudHp = p.hp;
    const dark = (this.scene.night ? 0.85 : 0) * (1 - this.red), hudInk = this.red > 0.5 ? '#f0e2d0' : INK; // [inkfx] on the red: no glow, pale ink
    if (dark > 0.05) { const bw = Math.max(p.hpMax * step, s.resMax * 15 * u) + 44 * d, bh = 84 * u, cx = x0 + bw / 2 - 24 * d, cy = y0 + 20 * u;
      g.save(); g.translate(cx, cy); g.scale(1, bh / bw); const gr = g.createRadialGradient(0, 0, 0, 0, 0, bw * 0.62);
      gr.addColorStop(0, rgba(C.paper, 0.8)); gr.addColorStop(0.4, rgba(C.paper, 0.62)); gr.addColorStop(0.75, rgba(C.paper, 0.22)); gr.addColorStop(1, rgba(C.paper, 0)); g.globalAlpha = dark; g.fillStyle = gr; g.fillRect(-bw, -bw, bw * 2, bw * 2); g.restore(); }
    for (let i = 0; i < p.hpMax; i++) {
      const x = x0 + i * step, on = i < p.hp, yy = y0 + 10 * u + (i % 2 ? 0.5 : -0.4) * u, L = 18 * u;
      const prof = (q) => Math.pow(Math.sin(Math.PI * Math.min(1, q * 0.9 + 0.1)), 0.45);
      if (on) {
        ribbon(g, [x, yy + 0.8 * u, x + L * 0.35, yy - 0.2 * u, x + L * 0.7, yy + 0.3 * u, x + L, yy - 0.5 * u], (q) => 5.6 * u * prof(q), hudInk, 0.9, 0);
        // dry-brush: paper showing through where the bristles ran out
        g.globalAlpha = 0.55; g.strokeStyle = this.red > 0.5 ? '#7a2a1c' : C.paper; g.lineWidth = 0.55 * u; g.lineCap = 'round'; g.beginPath();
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
    // boss: his name small, and under it one long brush stroke that dries away from the right as he is hurt
    const boss = s.foes.find((f) => f.boss && f.st !== 'dead') || (s.arena && s.arena.boss ? s.foes.find((f) => f.boss) : null);
    if (boss && s.arena && s.arena.boss) {
      const B = BOSSES[boss.boss], bw = this.portrait ? W * 0.42 : Math.min(W * 0.42, 420 * d), bx = this.portrait ? W - bw - 22 * d : (W - bw) / 2, by = top + (this.portrait ? 36 : 32) * d;
      const intro = this.bossCard ? this.time - this.bossCard.t0 : 9;
      if (intro < 3.6) { const a = clamp(intro / 0.6, 0, 1) * clamp((3.6 - intro) / 0.6, 0, 1); g.save(); g.globalAlpha = a; g.textAlign = 'center'; g.textBaseline = 'middle'; const mx = this.discX || W / 2, my = this.discY || H * 0.36, mr = this.discR || H * 0.12, fsz = Math.round(Math.min(H * 0.07, (mr * 1.55) / Math.max(2, [...B.jp].length))); /* [inkfx] the name sits inside the moon */
        g.fillStyle = INK; g.font = `700 ${fsz}px ${JP}`; g.fillText(B.jp, mx, my); g.font = `italic ${Math.round(Math.max(13 * d, H * 0.024))}px ${SERIF}`; g.fillStyle = this.red > 0.5 ? '#f0e2d0' : INK; g.fillText(B.name, mx, this.portrait ? my + fsz * 0.95 + 4 * d : my + mr * 1.12 + 8 * d); /* [inkfx] portrait: above the moon, clear of the heads */ g.restore(); }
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
      g.globalAlpha = 0.85; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.fillStyle = hudInk; g.font = `700 ${Math.round(13 * d)}px ${JP}`; g.fillText(B.jp, bx + bw / 2, by - 10 * d);
      g.restore();
    }
  }
  // the one plate on screen: story and boss lines low, fight prompts smaller and lower still, the death line in the
  // middle, prompts by the thing. On a phone held upright the lines sit above the thumbs, never under them.
  drawPlate(g, P, ui) {
    const { W, H } = this.v, d = this.dpr, lab = ui.labels || {}, lbH = H * 0.1 * this.lb, small = P.kind === 'fight' || P.kind === 'prompt';
    let x = W / 2, y = H - lbH - (small ? 26 : 46) * d; if (this.lb > 0.3 && lbH > 30 * d) y = H - lbH * 0.5; // [inkfx] in a duel the line sits in the letterbox, clear of the fighters
    if (P.pos === 'mid') y = H * 0.5;
    else if (P.pos === 'near' && P.near) { const e = this.lastS && this.lastS.ev[P.near.ev]; if (e) { const ex = e.t === 'fox' ? e.path[e.path.length - 1] : e.x; x = this.worldToScreenX(ex); y = this.worldToScreenY(-groundH(this.ch, ex) - 92); } }
    if (ui.touch && P.pos !== 'near' && P.pos !== 'mid' && !(this.lb > 0.3 && lbH > 30 * d && !this.portrait)) y = this.portrait ? lbH + (small ? 120 : 96) * d : Math.min(y, H - lbH - (small ? 18 : 34) * d);
    g.globalAlpha = P.alpha; this.plate(g, x, y, P.keys ? P.keys.map((k) => lab[k] || k).join(' / ') : P.label, P.text, { seal: !P.keys && !!P.label, small }); g.globalAlpha = 1;
  }
  worldToScreenX(x) { const v = this.v; return v.W / 2 + (x - v.camX) * v.k * v.zoom; }
  worldToScreenY(y) { const v = this.v; return v.cy + (y - v.camY + 100) * v.k * v.zoom; }
  plate(g, x, y, key, text, o = {}) {
    // plain italic words on a faint paper wash with soft ends; the speaker, when there is one, is a small red seal
    // with his kanji; a key is an italic letter with a short ink dash under it. No box, no border.
    const d = this.dpr, C = CHAPTERS[this.ch], W = this.v.W;
    let fs = Math.round((o.small ? 14.5 : 16) * d);
    g.save(); g.font = `italic ${fs}px ${SERIF}`; let tw = g.measureText(text).width;
    const sealH = 19 * d, chars = key && o.seal ? [...key] : null, sealW = chars ? chars.length * 12 * d + 8 * d : 0;
    g.font = `italic 600 ${Math.round(12.5 * d)}px ${SERIF}`; const kw = key ? (chars ? sealW + 12 * d : g.measureText(key).width + 14 * d) : 0;
    const room = W - 2 * 22 * d - kw - 30 * d; if (tw > room) { fs = Math.max(Math.round(12 * d), Math.floor(fs * room / tw)); g.font = `italic ${fs}px ${SERIF}`; tw = g.measureText(text).width; }
    const w = tw + kw + 30 * d, h = (o.small ? 28 : 34) * d, x0 = Math.round(clamp(x - w / 2, 22 * d, W - w - 22 * d)), y0 = Math.round(y - h / 2);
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
    } else if (key) { g.globalAlpha = ga * 0.9; g.fillText(key, x0 + 15 * d, cy); ribbon(g, [x0 + 15 * d, cy + 8.5 * d, x0 + 15 * d + kw - 14 * d, cy + 9 * d], (u) => 2 * d * Math.sin(Math.PI * Math.min(1, u * 1.1 + 0.05)), txt, ga * 0.8, 0); g.fillStyle = txt; }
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

// ---------- sprites and props ----------
function buildSprites(ch, scale) {
  const C = CHAPTERS[ch], key = C.key, acc = C.accent, R = rng(500 + ch);
  const mkS = (w, h, ax, ay, fn) => { const c = makeCanvas(w * scale, h * scale), g = c.getContext('2d'); g.setTransform(scale, 0, 0, scale, ax * scale, ay * scale); fn(g); return { c, w, h, ax, ay }; };
  const S = { bamboo: [], bambooF: [], torii: [], hidden: [], branch: [] };
  if (key === 'bamboo') {
    for (let i = 0; i < 6; i++) { const h = 420 + R() * 120, w = 6 + R() * 3, sd = Math.floor(R() * 1e9); S.bamboo.push(mkS(200, h + 40, 100, h + 20, (g) => bamboo(g, rng(sd), 0, 0, h, w, { a: 0.85, wash: acc, leaves: 1.2 }))); }
    for (let i = 0; i < 3; i++) { const h = 760, w = 16 + R() * 6, sd = Math.floor(R() * 1e9); S.bambooF.push(mkS(300, h + 40, 150, h + 20, (g) => bamboo(g, rng(sd), 0, 0, h, w, { a: 0.95, wash: acc, leaves: 1.4, leafScale: 1.3 }))); }
  }
  if (key === 'torii') { for (let i = 0; i < 3; i++) { const sd = Math.floor(R() * 1e9); S.torii.push(mkS(150, 190, 75, 180, (g) => torii(g, rng(sd), 0, 0, 170, 120, { red: acc, a: 0.92 }))); } for (let i = 0; i < 2; i++) { const sd = Math.floor(R() * 1e9); S.bambooF.push(mkS(140, 760, 70, 740, (g) => { const r = rng(sd); stroke(g, [[0, 0, 1], [3, -360, 0.95], [0, -720, 0.9]], { w: 26, alpha: 0.9, dry: 0.5, seed: sd, taper: [0, 0], tip: 1 }); for (let k = 0; k < 8; k++) stroke(g, [[-10 + r() * 20, -r() * 700, 0.5], [-8 + r() * 16, -r() * 700, 0.3]], { w: 2, alpha: 0.4, dry: 0.8, seed: sd + k }); })); } }
  if (key === 'snow') for (let i = 0; i < 2; i++) { const sd = Math.floor(R() * 1e9); S.bambooF.push(mkS(260, 600, 130, 580, (g) => { const r = rng(sd); pine(g, r, 0, 0, 560, { a: 0.92, ink: '#121317' }); })); }
  if (key === 'castle' || key === 'terraces') for (let i = 0; i < 2; i++) { const sd = Math.floor(R() * 1e9); S.branch.push(mkS(520, 260, 0, 0, (g) => {
    const r = rng(sd); stroke(g, [[0, 30, 1], [160, 60, 0.8], [330, 110, 0.5], [480, 190, 0.2]], { w: 14, alpha: 0.92, dry: 0.55, seed: sd, taper: [0, 0.6] });
    for (let k = 0; k < 7; k++) { const x0 = 60 + r() * 380, y0 = 40 + (x0 / 480) * 140; stroke(g, [[x0, y0, 0.6], [x0 + 30 + r() * 40, y0 + 30 + r() * 40, 0.2]], { w: 4, alpha: 0.85, dry: 0.6, seed: sd + k });
      if (key === 'castle') for (let m = 0; m < 12; m++) drop(g, x0 + 30 + r() * 50 - 10, y0 + 20 + r() * 50 - 10, 2 + r() * 4, acc, 0.45 + r() * 0.3); else for (let m = 0; m < 6; m++) leaf(g, x0 + 30, y0 + 30, 0.5 + r() * 2, 16 + r() * 10, 3, INK, 0.8); }
  })); }
  S.hidden.push(mkS(80, 80, 40, 70, (g) => { const r = rng(77 + ch); rock(g, r, 0, 2, 40, 34, { a: 0.85 }); g.strokeStyle = INK; g.lineWidth = 2.2; g.beginPath(); g.moveTo(-18, -22); g.quadraticCurveTo(0, -15, 18, -22); g.stroke(); for (const sx of [-8, 0, 8]) { g.lineWidth = 0.9; g.beginPath(); g.moveTo(sx, -19); g.lineTo(sx + 2, -13); g.lineTo(sx - 1, -10); g.lineTo(sx + 2, -6); g.stroke(); } g.globalAlpha = 0.55; g.fillStyle = acc; g.beginPath(); g.arc(0, -40, 4, 0, 6.3); g.fill(); }));
  return S;
}
function buildProps(ch) {
  const C = CHAPTERS[ch], key = C.key, L = C.len, R = rng(900 + ch), acc = C.accent;
  const back = [], front = [], grass = [], ground = [];
  const sp = (set, x, f, a, o = {}) => Object.assign({ kind: 'spr', set, i: Math.floor(R() * 99), x, f, a, seed: R(), flex: 0.05 }, o);
  if (key === 'bamboo') {
    // groves of two to five stalks with open paper between them
    for (let x = -200; x < L + 400; x += 380 + R() * 520) { const n = 2 + Math.floor(R() * 4); for (let i = 0; i < n; i++) back.push(sp('bamboo', x + i * (22 + R() * 30), 0.9, 0.55 + R() * 0.4, { dy: 6, flex: 0.06 })); }
    for (let x = 300; x < L + 400; x += 600 + R() * 700) front.push(sp('bambooF', x * 1.28, 1.28, 0.95, { dy: 120, flex: 0.03 }));
  }
  if (key === 'torii') {
    // the thousand gates: long runs of torii right behind the path
    // [inkfx] fewer gates, spaced, each one paler as the line recedes into the mist: more empty paper than gate
    for (let x = 300; x < L; x += 0) { const run = 260 + R() * 260; let k = 0; for (let xx = x; xx < Math.min(L, x + run); xx += 120 + R() * 70, k++) back.push(sp('torii', xx, 1, Math.max(0.3, 0.78 - k * 0.16), { dy: 3, flex: 0, sc: 0.95 - k * 0.06 })); x += run + 700 + R() * 600; }
  }
  if (key === 'snow') { for (let x = 300; x < L; x += 0) { ground.push({ kind: 'lantern', x, f: 1, seed: R() }); x += 380 + R() * 160; } for (let x = 600; x < L + 400; x += 900 + R() * 700) front.push(sp('bambooF', x * 1.3, 1.3, 0.9, { dy: 160, flex: 0.02 })); }
  // lanterns must match the static posts in the ground band: same RNG sequence there, so place by the same rule
  if (key === 'castle' || key === 'terraces') for (let x = 400; x < L + 400; x += 900 + R() * 800) front.push(sp('branch', x * 1.25, 1.25, 0.92, { base: -560, flex: 0.02 }));
  // grass and rice in front of the feet (short) and behind (taller)
  floraProps(ch, grass, back); // [inkfx flora] painted clumps in clusters with bare gaps (bamboo, terraces, castle)
  return { back, front, grass, ground };
}
