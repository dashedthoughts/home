// NEON KUMITE · renderer. Reads the sim state, never writes it. Everything that moves is stepped once per sim frame, so test-hook advances are deterministic.
import { FIGHTERS } from './data.js';
import { STAGE_L, STAGE_R, moveOf, hurtboxes } from './sim.js';
import { makeStamp, makeCloth, stepCloth, clothLocal, FACES } from './figure.js';
import { makeAnimator, stillPose } from './anim.js';
import { solve } from './skel.js';
import { createStage, drawBack, drawFloor, drawFront, stageEvent, tickStage } from './stages.js';
import { drawHud } from './hud.js';

const JP = '"Noto Sans JP", sans-serif';
const ONO = { heavy: ['ドン', 'バキッ', 'ズドン', 'ドカッ'] };
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), sm = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
function hexA(hex, a) { const n = parseInt(hex.slice(1), 16); return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`; }

// soft glows are one cached sprite per colour, never a live blur
const GL = {};
export function glow(ctx, x, y, r, col, a = 1) {
  let c = GL[col]; if (!c) { c = GL[col] = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'); const q = g.createRadialGradient(32, 32, 0, 32, 32, 32); q.addColorStop(0, hexA(col, 1)); q.addColorStop(0.3, hexA(col, 0.5)); q.addColorStop(1, hexA(col, 0)); g.fillStyle = q; g.fillRect(0, 0, 64, 64); }
  const p = ctx.globalAlpha; ctx.globalAlpha = p * a; ctx.drawImage(c, x - r, y - r, r * 2, r * 2); ctx.globalAlpha = p;
}

// Camera zoom (CSS px per world unit). Fighters stand about half the screen tall on desktop; in touch landscape they fit
// between the HUD and the thumb band. Exported so the tests check the real formula.
export const CAM_TALL = 182;
export function cameraScale(W, H, portrait, touchL, sep = 260) {
  const baseGy = portrait ? H * 0.6 : H * (touchL ? 0.66 : 0.86);
  const vw = portrait ? Math.max(340, Math.min(740, sep + 150)) : Math.max(500, Math.min(880, sep + 260));
  // never zero or negative: a tiny or not-yet-laid-out canvas would otherwise give negative gradient radii
  return Math.max(0.05, portrait ? Math.min(W / vw, baseGy / 290) : Math.min(W / vw, touchL ? (baseGy - 44) / CAM_TALL : (0.54 * H) / CAM_TALL));
}
export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const R = {
    canvas, ctx, W: 960, H: 540, dpr: 1, stage: null, stageId: '', t: 0, frame: 0,
    cam: { x: 550, scale: 1, zoom: 1, zv: 0, shake: 0, push: 0, pv: 0, sx: 0, sy: 0, gy: 400, W: 960, H: 540, t: 0, focus: 0, fx: 550 },
    fr: [mkFR(), mkFR()], fx: [], texts: [], ann: null, flash: 0, impact: 0, impX: 0, impY: 0, impCol: '#fff', combo: [null, null], reduced: false, lowFx: false, hitboxes: false, portrait: false,
    superT: 0, superBy: -1, superId: '', koT: 0, training: null, seed: 1, drone: { x: 0, y: 0, cast: 0 }, cut: null,
  };
  function mkFR() { return { id: '', a: null, cloth: null, stamp: null, flash: 0, ghosts: [], hpShown: 1, hpTrail: 1, trailHold: 0, meterShown: 0, face: { ...FACES.idle }, seen: -1 }; }
  function bind(i, id) { const f = R.fr[i]; if (f.id !== id) { f.id = id; f.a = makeAnimator(id); f.cloth = makeCloth(id); f.stamp = f.stamp || makeStamp(); f.a.intro = R.intro === false ? 0 : 1; } return f; }
  const rnd = () => { R.seed = (R.seed * 16807) % 2147483647; return R.seed / 2147483647; };

  R.resize = (w, h, dpr) => {
    R.W = w; R.H = h; R.dpr = dpr; canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
    R.portrait = h > w * 1.05; R.stage = null; // rebuild layers at the new resolution
  };
  R.setStage = (id) => { if (R.stageId !== id) { R.stageId = id; R.stage = null; } };
  R.reset = () => { const st = R.fr.map((f) => f.stamp); R.fr = [mkFR(), mkFR()]; R.fr.forEach((f, i) => { f.stamp = st[i]; }); R.fx.length = 0; R.texts.length = 0; R.ann = null; R.flash = 0; R.impact = 0; R.combo = [null, null]; R.superT = 0; R.koT = 0; R.cam.shake = 0; R.cam.zoom = 1; R.cam.zv = 0; R.cam.push = R.cam.pv = 0; R.cam.focus = 0; };

  // ---------------------------------------------------------- events → effects (called once per sim frame)
  R.onEvents = (S, events, audio) => {
    for (const e of events) {
      const big = e.str >= 3;
      switch (e.t) {
        case 'hit': {
          const def = S.f[1 - e.p], att = S.f[e.p]; const side = Math.sign(def.x - att.x) || 1; const vf = bind(1 - e.p, def.id), af = bind(e.p, att.id);
          const react = e.low ? 'low' : def.st === 'hit' ? (def.react === 'head' && e.str >= 2 && att.mv && /H5|bS|S/.test(att.mv) && e.y > 120 ? 'up' : def.react) : 'gut';
          vf.a.struck(e.str, react);
          // the spark sits where the blow lands: on the striking limb if there is one, always on the near edge of the body
          const limb = att.st === 'atk' && af.a.limbOf(att.mv); if (limb && !e.seq) { const q = af.a.limbAt(att.mv, limb); const lx = att.x + q[0] * af.a.sc * att.face; e.x = side > 0 ? Math.min(lx, def.x) : Math.max(lx, def.x); e.y = clamp(att.y + q[1] * af.a.sc, 14, def.y + FIGHTERS[def.id].hh - 14); }
          else if (Math.abs(e.x - (att.x + def.x) / 2) < 30) e.x = def.x - side * FIGHTERS[def.id].hw * 0.8;
          if (e.seq) e.y = def.y + 70 + rnd() * 60;
          spark(e.x, e.y, e.str, e.counter ? '#ffe14d' : '#ffd23a', side);
          vf.flash = e.str >= 2 ? 3 : 2;
          if (!R.reduced) { R.cam.shake = Math.max(R.cam.shake, [1, 2.4, 4.6, 8][e.str] * (e.seq ? 0.7 : 1)); R.cam.pv += side * [0.6, 1.4, 3, 5][e.str]; if (e.str >= 2) R.cam.zv += e.str * 0.0055; }
          if (e.str >= 3 && !e.seq) { R.impact = 3; R.impX = e.x; R.impY = e.y; R.impCol = FIGHTERS[att.id].color; }
          if ((big || e.counter) && !e.seq && rnd() < 0.8) text(e.x + side * (44 + rnd() * 20), Math.max(e.y + 56, def.y + FIGHTERS[def.id].hh * (def.crouchBlk ? 0.8 : 1) + 22), ONO.heavy[Math.floor(rnd() * 4)], e.counter ? '#ffe14d' : '#fff', 46, 'jp');
          if (e.dmg && R.training) text(e.x, e.y + 20, String(e.dmg), '#fff', 18, 'dmg');
          audio && audio.hit(e.str, e.counter); stageEvent(R.stage, 'hit', e.str, e.x);
          break;
        }
        case 'block': bind(1 - e.p, S.f[1 - e.p].id).a.struck(e.str, 'gut'); { const d = S.f[1 - e.p], side = Math.sign(d.x - S.f[e.p].x) || 1; blockSpark(d.x - side * FIGHTERS[d.id].hw * 1.05, e.low ? 34 : clamp(e.y, 70, 130), e.str, side); if (!R.reduced) { R.cam.shake = Math.max(R.cam.shake, 0.8 + e.str * 0.6); R.cam.pv += side * (0.4 + e.str * 0.5); } } audio && audio.block(e.str); break;
        case 'whoosh': audio && audio.whoosh(e.tier); break;
        case 'jump': dust(e.x, 0, 5, 0.7); audio && audio.step(0.5); break;
        case 'land': dust(e.x, 0, e.heavy ? 14 : 6, e.heavy ? 1.5 : 0.8); if (e.heavy) { R.fx.push({ k: 'quake', x: e.x, y: 0, life: 16, t: 0 }); if (!R.reduced) { R.cam.shake = Math.max(R.cam.shake, 4); } audio && audio.thud && audio.thud(1); } else audio && audio.step(0.6); break;
        case 'dash': dust(e.x, 0, 7, 1, -e.dir * S.f[e.p].face); audio && audio.dash(); break;
        case 'proj': R.drone.cast = 14; ring(e.x, e.y, '#00f0ff', 26); audio && audio.zap(e.kind); break;
        case 'fizzle': spark(e.x, e.y, 0, '#7fefff', 0); if (e.pop) { spark(e.x, e.y, 2, '#ff8c42', 0); audio && audio.boom(0.5); } break;
        case 'clash': spark(e.x, e.y, 3, '#bff8ff', 0); ring(e.x, e.y, '#ffffff', 60); audio && audio.hit(2); break;
        case 'grab': ring(e.x, e.y, '#ffffff', 34); audio && audio.grab(); break;
        case 'seq': ring(e.x, e.y, '#ffffff', 60); R.cam.focus = 1; audio && audio.grab(); break;
        case 'tech': spark(e.x, e.y, 1, '#bff8ff', 0); text(e.x, e.y + 40, 'ESCAPE', '#00f0ff', 26, 'en'); audio && audio.block(1); break;
        case 'parry': ring(e.x, e.y, '#ff2bd6', 70); text(e.x, e.y + 50, '見切り', '#ff2bd6', 36, 'jp'); audio && audio.parry(); break;
        case 'teleport': smoke(e.x, 60, '#ff2bd6'); audio && audio.teleport(); break;
        case 'armor': ring(e.x, e.y, '#ff7a1f', 50); text(e.x, e.y + 44, 'SHRUGGED OFF', '#ff7a1f', 22, 'en'); audio && audio.armor(); break;
        case 'counter': R.texts.push({ kind: 'side', p: e.p, s: 'COUNTER', t: 0, life: 50 }); break;
        case 'super': R.superT = 60; R.superBy = e.p; R.superId = e.id; R.cut = null; audio && audio.superStart(); stageEvent(R.stage, 'super', 3, S.f[e.p].x); break;
        case 'ex': ring(S.f[e.p].x, 100, FIGHTERS[S.f[e.p].id].color, 80); audio && audio.ex(); break;
        case 'ko': R.koT = 1; R.impact = 5; R.impX = e.x; R.impY = e.y; R.impCol = '#ffffff'; if (!R.reduced) R.cam.zv += 0.03; audio && audio.ko(); stageEvent(R.stage, 'ko', 3, e.x); break;
        case 'round': announce(e.final ? 'FINAL ROUND' : 'ROUND ' + e.n, '', 70); audio && audio.ann('round'); break;
        case 'fight': announce('FIGHT', '', 40); audio && audio.ann('fight'); stageEvent(R.stage, 'fight', 2, 550); break;
        case 'timeover': announce('TIME', '', 90); audio && audio.ann('time'); break;
        case 'roundWin': if (e.w < 0) announce('DRAW', '', 110); else if (e.perfect) { announce('PERFECT', '', 110); audio && audio.ann('perfect'); } stageEvent(R.stage, 'win', 3, 550); break;
        case 'comboEnd': if (e.hits >= 2) R.combo[e.p] = { hits: e.hits, dmg: e.dmg, t: 0, done: 1 }; break;
      }
    }
    for (let i = 0; i < 2; i++) { const d = S.f[1 - i]; if (d.combo.hits >= 2) R.combo[i] = { hits: d.combo.hits, dmg: d.combo.dmg, t: 0, done: 0 }; }
  };
  function announce(s, sub, life) { R.ann = { s, sub, t: 0, life }; }
  function spark(x, y, str, col, dir) {
    const n = [6, 9, 13, 20][str];
    for (let i = 0; i < n; i++) { const a = dir ? (dir > 0 ? 0 : Math.PI) + (rnd() - 0.5) * (i % 3 ? 1.5 : 5) : rnd() * Math.PI * 2; const v = (2.5 + rnd() * 6.5) * (1 + str * 0.35); R.fx.push({ k: 'ray', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v + 1, g: 0.22, life: 11 + str * 3 + rnd() * 6, t: 0, col: i % 4 ? col : '#ffffff', w: 1.8 + str * 0.8 }); }
    R.fx.push({ k: 'burst', x, y, life: 6 + str * 1.5, t: 0, r: 12 + str * 7, col, str, a: rnd() * 6 });
    if (str >= 1) R.fx.push({ k: 'slash', x, y, life: 7 + str, t: 0, r: 34 + str * 20, a: (dir < 0 ? Math.PI : 0) + (rnd() - 0.5) * 0.9, col: '#ffffff' });
    if (str >= 2) R.fx.push({ k: 'ring', x, y, life: 12, t: 0, r: 26 + str * 14, col: '#ffffff' });
  }
  function blockSpark(x, y, str, dir) {
    R.fx.push({ k: 'shield', x, y, life: 12, t: 0, r: 26 + str * 6, dir });
    for (let i = 0; i < 5 + str * 3; i++) { const a = Math.PI / 2 + (rnd() - 0.5) * 2.6 + (dir > 0 ? 0.5 : -0.5); const v = 2 + rnd() * 4.5; R.fx.push({ k: 'ray', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: 0.2, life: 11, t: 0, col: '#9fe8ff', w: 1.8 }); }
  }
  function ring(x, y, col, r) { R.fx.push({ k: 'ring', x, y, life: 16, t: 0, r, col }); }
  function dust(x, y, n, s, dir = 0) { if (R.lowFx) n = Math.ceil(n / 2); for (let i = 0; i < n; i++) { const sd = i % 2 ? 1 : -1; R.fx.push({ k: 'dust', x: x + sd * rnd() * 16, y: y + 3, vx: sd * (0.6 + rnd() * 2.2) * s + dir * 2, vy: rnd() * 1.1 * s, life: 20 + rnd() * 14, t: 0, r: (4 + rnd() * 7) * s }); } }
  function smoke(x, y, col) { for (let i = 0; i < 14; i++) R.fx.push({ k: 'smoke', x: x + (rnd() - 0.5) * 44, y: y + (rnd() - 0.5) * 110, vx: (rnd() - 0.5) * 1.5, vy: rnd() * 1.2, life: 26, t: 0, r: 8 + rnd() * 12, col: i % 3 ? '#1a0c22' : col }); }
  function text(x, y, s, col, size, kind) { R.texts.push({ x, y, s, col, size, kind, t: 0, life: kind === 'dmg' ? 34 : 40, rot: (rnd() - 0.5) * 0.3 }); }

  // advance render-only state one sim frame (deterministic with the sim)
  R.tick = (S) => {
    R.frame++; const cam = R.cam;
    for (let i = R.fx.length - 1; i >= 0; i--) { const p = R.fx[i]; p.t++; if (p.vx != null) { p.x += p.vx; p.y += p.vy; if (p.k === 'ray') { p.vx *= 0.88; p.vy = p.vy * 0.88 - (p.g || 0); if (p.y < 2 && p.vy < 0) { p.y = 2; p.vy *= -0.4; } } if (p.k === 'dust') { p.vx *= 0.9; p.vy *= 0.95; } } if (p.t >= p.life) R.fx.splice(i, 1); }
    for (let i = R.texts.length - 1; i >= 0; i--) { const p = R.texts[i]; p.t++; if (p.t >= p.life) R.texts.splice(i, 1); }
    if (R.ann) { R.ann.t++; if (R.ann.t > R.ann.life) R.ann = null; }
    for (let i = 0; i < 2; i++) if (R.combo[i]) { R.combo[i].t++; if (R.combo[i].done && R.combo[i].t > 70) R.combo[i] = null; }
    cam.shake *= 0.82; if (cam.shake < 0.2) cam.shake = 0;
    cam.zv += (1 - cam.zoom) * 0.05; cam.zv *= 0.78; cam.zoom = clamp(cam.zoom + cam.zv, 0.96, 1.16);
    cam.pv += -cam.push * 0.09; cam.pv *= 0.74; cam.push = clamp(cam.push + cam.pv, -16, 16);
    const seq = S.f.find((f) => f.st === 'grab' && f.grab && (f.grab.seq || f.grab.mv === 'SU' || f.grab.mv === 'EX')); const ko = S.phase === 'ko' && S.pt < 80; const sup = R.superT > 4;
    const want = R.reduced ? 0 : sup ? 1 : seq ? 0.62 : ko ? 0.5 : 0; cam.focus += (want - cam.focus) * (want > cam.focus ? 0.16 : 0.09); if (sup) cam.fx = S.f[R.superBy].x + S.f[R.superBy].face * 24; else if (seq || ko) cam.fx = (S.f[0].x + S.f[1].x) / 2;
    if (R.flash > 0) R.flash = Math.max(0, R.flash - 0.08); if (R.impact > 0) R.impact--;
    if (R.superT > 0) R.superT--;
    if (R.koT > 0) R.koT++;
    if (R.drone.cast > 0) R.drone.cast--;
    tickStage(R.stage, S);
    S.f.forEach((f, i) => { bind(i, f.id).a.tick(f, S.f[1 - i], S); });
    S.f.forEach((f, i) => { R.fr[i].a.grip(f, S.f[1 - i], R.fr[1 - i].a); });
    S.f.forEach((f, i) => {
      const fr = R.fr[i], A = fr.a; const x = f.x + A.dx * f.face; A.trail(f);
      stepCloth(fr.cloth, A.J, x, f.y, f.face, A.sc, (R.stage && R.stage.wind || 0) + (S.freeze > 0 ? 0 : Math.sin(R.frame * 0.03) * 0.02)); fr.seen = R.frame;
      if (fr.flash > 0) fr.flash--;
      if (A.step && f.id === 'ganji' && f.st !== 'idle') dust(x + f.face * 10, 0, 2, 0.6);
      const ghosty = (f.st === 'dash' && f.dashDir > 0) || (f.st === 'atk' && (f.mv === 'SU' || f.mv === 'EX' || (f.mv === 'S' && (f.id === 'rin' || f.id === 'sayo')))) || (f.st === 'grab' && f.grab && f.grab.seq);
      fr.ghost = ghosty && !(S.freeze > 0) && f.hs <= 0; for (let k = fr.ghosts.length - 1; k >= 0; k--) { fr.ghosts[k].t++; if (fr.ghosts[k].t > 13) fr.ghosts.splice(k, 1); }
      const hp = f.hp / f.maxhp; fr.hpShown = hp;
      if (hp < fr.hpTrail) { if (f.combo.hits > 0 || f.st === 'hit' || f.st === 'juggle' || f.st === 'held') fr.trailHold = 30; if (fr.trailHold > 0) fr.trailHold--; else fr.hpTrail = Math.max(hp, fr.hpTrail - 0.006); } else fr.hpTrail = hp;
      fr.meterShown += (f.meter - fr.meterShown) * 0.25;
      // faces act, they never snap: ease toward the expression the drawing calls for, blink now and then
      const T = FACES[A.face] || FACES.idle; const k = /hit|held|atk/.test(A.face) ? 0.55 : 0.28;
      for (const q of ['brow', 'eye', 'mouth', 'curve']) fr.face[q] += (T[q] - fr.face[q]) * k; fr.face.teeth = T.teeth; fr.blink = /idle|focus|smirk|calm/.test(A.face) && (R.frame + i * 97) % 173 < 5;
    });
  };

  // ---------------------------------------------------------- frame
  R.draw = (S, dt, opts = {}) => {
    dt = Math.max(0, dt || 0); R.t += dt;
    const { W, H } = R; const cam = R.cam;
    ctx.setTransform(R.dpr, 0, 0, R.dpr, 0, 0); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
    if (!R.stage || R.stage.id !== (S ? S.stage : R.stageId)) { R.stage = createStage(S ? S.stage : R.stageId || 'viaduct', cameraScale(W, H, R.portrait, !R.portrait && R.touch && H < 560) * R.dpr * (R.lowFx ? 0.6 : 1), { reduced: R.reduced }); }
    const st = R.stage;
    S.f.forEach((f, i) => { const fr = bind(i, f.id); if (fr.seen < 0) { fr.a.tick(f, S.f[1 - i], S); stepCloth(fr.cloth, fr.a.J, f.x + fr.a.dx * f.face, f.y, f.face, fr.a.sc, 0); fr.seen = R.frame; } });
    const [a, b] = S.f; const sep = Math.abs(a.x - b.x);
    // with touch controls in landscape, the floor line sits above the thumb band so the fighters stay clear of the buttons
    const touchL = !R.portrait && R.touch && H < 560;
    const baseGy = R.portrait ? H * 0.6 : H * (touchL ? 0.66 : 0.86); const fo = sm(cam.focus) * (R.portrait ? 0.5 : 1);
    const sup0 = R.superT > 0; const breathe = R.reduced ? 1 : 1 + 0.004 * Math.sin(R.frame * 0.021);
    const headY = H * (R.portrait ? 0.15 : 0.13), lowY = Math.max(baseGy, H * 0.95), topW = Math.max(...S.f.map((f) => f.y + FIGHTERS[f.id].hh * 1.04));
    // the camera rises with a jump, then pulls back a little: heads never go under the bars and the feet on the ground stay in the picture
    const ks0 = cameraScale(W, H, R.portrait, touchL, sep), ks = ks0 * Math.max(0.74, Math.min(1, (lowY - headY) / (topW * ks0 * cam.zoom))); cam.base = cam.base && !opts.snap ? cam.base + (ks - cam.base) * 0.12 : ks;
    const scale = cam.base * cam.zoom * breathe * (1 + 0.42 * fo);
    const gyT = Math.min(lowY, Math.max(baseGy, headY + topW * cam.base * cam.zoom));
    cam.gyOff = (cam.gyOff || 0) + (gyT - baseGy - (cam.gyOff || 0)) * (opts.snap ? 1 : 0.2);
    const gy = Math.round(baseGy + cam.gyOff + fo * H * (sup0 && !R.portrait ? 0.02 : 0.075));
    const half = W / scale / 2;
    let cx = (a.x + b.x) / 2 + cam.push; cx = cx + (cam.fx - cx) * fo;
    cx = Math.max(STAGE_L + Math.min(half, (STAGE_R - STAGE_L) / 2) - 24, Math.min(STAGE_R - Math.min(half, (STAGE_R - STAGE_L) / 2) + 24, cx));
    if (opts.noHud && !R.portrait) cx = Math.max(STAGE_L + 150, cx - (W * 0.24) / scale); // the title keeps its fight clear of the menu
    cam.x += (cx - cam.x) * (opts.snap ? 1 : 0.25); cam.scale = scale; cam.gy = gy; cam.W = W; cam.H = H; cam.t = R.t; cam.lowFx = R.lowFx;
    const shx = cam.shake && !R.reduced ? (rnd() - 0.5) * 2 * cam.shake : 0, shy = cam.shake && !R.reduced ? (rnd() - 0.5) * 2 * cam.shake : 0; R.shx = shx; R.shy = shy;
    const toS = (x, y) => [(x - cam.x) * scale + W / 2 + shx, gy - y * scale + shy];
    ctx.save(); ctx.translate(shx, shy); drawBack(ctx, st, cam); drawFloor(ctx, st, cam); ctx.restore();
    const sup = R.superT > 0; const imp = R.impact > 0 && !R.reduced;
    if (sup) superBack(S, W, H, toS);
    if (imp) impactBack(W, H, toS);
    // each fighter is drawn once, to its own canvas; the body, its reflection, ghosts and flashes are stamps of that drawing
    const alt = [false, a.id === b.id];
    S.f.forEach((f, i) => {
      const fr = R.fr[i], A = fr.a, s = scale * A.sc; const key = [st.key[0] * f.face, st.key[1]], rs = (st.rimSide || -1) * f.face; const dn = Math.hypot(1, 0.7);
      const px = s * R.dpr * (R.lowFx ? 0.75 : 1); const face = fr.blink ? { ...fr.face, eye: 0.04 } : fr.face; const x = f.x + A.dx * f.face;
      fr.stamp.render(A.J, px, { hands: A.hands, face, cloth: clothLocal(fr.cloth, x, f.y, f.face, A.sc), alt: alt[i], rim: i === 0 ? st.rim : st.rim2, key, rimDir: [rs / dn, 0.7 / dn], px: s, lw: s < 1.2 ? 1.8 : 1.5, detail: R.lowFx ? 0 : 1 });
      if (fr.ghost && R.frame % 3 === 0 && fr.gf !== R.frame && !R.reduced) { fr.gf = R.frame; pushGhost(fr, f, x, alt[i]); }
    });
    // the attacker is drawn on top; in a throw the holder is, so the hands read as holding
    const order = S.f[0].st === 'held' ? [0, 1] : S.f[1].st === 'held' ? [1, 0] : S.f[0].st === 'atk' && S.f[1].st !== 'atk' ? [1, 0] : S.f[1].st === 'hit' || S.f[1].st === 'block' ? [1, 0] : [0, 1];
    if (st.reflect > 0 && !R.lowFx) {
      ctx.save(); ctx.beginPath(); ctx.rect(0, gy, W, H - gy); ctx.clip(); ctx.globalAlpha = st.reflect;
      for (const i of order) { const f = S.f[i], fr = R.fr[i]; const [sx, sy] = toS(f.x + fr.a.dx * f.face, f.y); const al = ctx.globalAlpha; ctx.globalAlpha = al * fr.a.alpha; fr.stamp.put(ctx, sx, gy + (gy - sy) + 3, scale * fr.a.sc, f.face, undefined, -0.86); ctx.globalAlpha = al; }
      ctx.restore();
    }
    for (let i = 0; i < 2; i++) shadow(S.f[i], R.fr[i], toS, scale);
    drawMines(S, toS, scale);
    for (const i of order) drawOne(S, i, toS, scale, order, alt[i]);
    drawProjectiles(S, toS, scale);
    drawBeam(S, toS, scale);
    drawFx(toS, scale);
    if (R.hitboxes) drawBoxes(S, toS, scale);
    if (!sup) drawFront(ctx, st, cam, dt);
    drawTexts(toS, scale);
    if (sup) superSplash(ctx, S, W, H);
    drawHud(ctx, S, R, opts);
  };
  function pushGhost(fr, f, x, alt) { // a small tinted copy of the finished drawing
    const g = fr.ghosts.length >= 4 ? fr.ghosts.shift() : { c: document.createElement('canvas') }; const st = fr.stamp, q = 0.5; const w = Math.ceil(st.w * q), h = Math.ceil(st.h * q); if (g.c.width !== w || g.c.height !== h) { g.c.width = w; g.c.height = h; }
    const x2 = g.c.getContext('2d'); x2.globalCompositeOperation = 'copy'; x2.drawImage(st.c, 0, 0, st.w, st.h, 0, 0, w, h); x2.globalCompositeOperation = 'source-atop'; x2.fillStyle = hexA(FIGHTERS[f.id].color, 0.72); x2.fillRect(0, 0, w, h);
    Object.assign(g, { x, y: f.y, face: f.face, t: 0, ox: st.ox * q, oy: st.oy * q, k: st.k * q }); fr.ghosts.push(g);
  }
  function shadow(f, fr, toS, scale) {
    const J = fr.a.J, sc = fr.a.sc, x = f.x + fr.a.dx * f.face; const lift = Math.max(0.25, 1 - f.y / 190) * fr.a.alpha; ctx.fillStyle = '#05030c';
    const blob = (lx, w, a) => { const [sx, sy] = toS(x + lx * sc * f.face, 0); ctx.globalAlpha = a * lift; ctx.beginPath(); ctx.ellipse(sx, sy + 3, w * scale * sc, w * 0.17 * scale * sc, 0, 0, 7); ctx.fill(); };
    const lying = J.N[1] < 45; blob(lying ? (J.H[0] + J.P[0]) / 2 : J.P[0], lying ? 62 : 38, 0.34);
    for (const k of ['L', 'R']) { const h = J['B' + k][1]; if (h < 16) blob(J['A' + k][0] + 6, 15, 0.42 * (1 - h / 16)); } ctx.globalAlpha = 1;
  }

  function drawOne(S, i, toS, scale, order, alt) {
    const f = S.f[i], fr = R.fr[i], A = fr.a, ch = FIGHTERS[f.id], st = fr.stamp; const s = scale * A.sc; const [sx, sy] = toS(f.x + A.dx * f.face, f.y); const m = moveOf(f);
    for (const g of fr.ghosts) { const [gx, gy] = toS(g.x, g.y); ctx.save(); ctx.globalAlpha = 0.42 * (1 - g.t / 13); ctx.translate(gx, gy); ctx.scale((g.face * s) / g.k, s / g.k); ctx.drawImage(g.c, -g.ox, -g.oy); ctx.restore(); }
    if (f.st === 'atk' && m) { if (f.mv === 'fS' && f.id === 'ganji' && f.armor > 0) aura(sx, sy - 100 * s, 100 * s, '#ff7a1f', 0.5); if (f.mv === 'SU' || f.mv === 'EX') aura(sx, sy - 90 * s, 130 * s, ch.color, 0.45); }
    ctx.globalAlpha = A.alpha; st.put(ctx, sx, sy, s, f.face); ctx.globalAlpha = 1;
    if (R.impact > 0 && !R.reduced && R.impact > 1) { st.put(ctx, sx, sy, s, f.face, st.tint(S.f[1 - i].st === 'atk' || f.st === 'ko' || f.st === 'juggle' || f.st === 'hit' ? '#ffffff' : '#12091c')); }
    else if (fr.flash > 0 && !R.reduced) { ctx.globalAlpha = fr.flash > 1 ? 0.75 : 0.3; st.put(ctx, sx, sy, s, f.face, st.tint('#ffffff')); ctx.globalAlpha = 1; }
    fr.sm = f.hs > 0 || S.freeze > 0 ? (fr.sm ?? 1) * 0.72 : A.smear.length ? 1 : 0; if (!R.lowFx && fr.sm > 0.1) smear(A.smear, alt ? '#ffffff' : ch.color, toS, scale, f.st === 'atk' && m && m.tier > 1 ? 1 : 0.62, fr.sm);
    if (f.st === 'atk' && m) {
      if (f.mv === 'bS' && f.id === 'sayo' && f.mf >= m.parry[0] && f.mf <= m.parry[1]) mirror(sx, sy, s, f.face);
      if (f.mv === 'bS' && f.id === 'suzu' && f.mf >= m.st && f.mf < m.st + m.ac) arcField(sx, sy - 85 * s, 95 * s);
      if (f.mv === 'dS' && f.id === 'ganji' && f.mf === m.st && fr.qk !== R.frame) { fr.qk = R.frame; R.fx.push({ k: 'quake', x: f.x + f.face * 60, y: 0, life: 20, t: 0, dir: f.face }); dust(f.x + f.face * 70, 0, 12, 1.5); if (!R.reduced) R.cam.shake = Math.max(R.cam.shake, 5); }
    }
    if (f.id === 'suzu') drawDrone(f, sx, sy, s);
  }
  // the smear: a crescent through the last few positions of the striking limb, thick at the head and gone at the tail
  function smear(P, col, toS, scale, k, al = 1) {
    const n = P.length; if (n < 3) return; let len = 0; for (let i = 1; i < n; i++) len += Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]); if (len < 34) return;
    const Q = P.map((q) => toS(q[0], q[1])); const A = [], B = []; for (let i = 0; i < n; i++) { const a = Q[Math.max(0, i - 1)], b = Q[Math.min(n - 1, i + 1)]; const dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy) || 1; const w = (i / (n - 1)) ** 1.4 * 13 * scale * k; A.push([Q[i][0] - (dy / d) * w, Q[i][1] + (dx / d) * w]); B.push([Q[i][0] + (dy / d) * w * 0.55, Q[i][1] - (dx / d) * w * 0.55]); }
    const path = (A, B) => { ctx.beginPath(); ctx.moveTo(A[0][0], A[0][1]); for (let i = 1; i < n - 1; i++) ctx.quadraticCurveTo(A[i][0], A[i][1], (A[i][0] + A[i + 1][0]) / 2, (A[i][1] + A[i + 1][1]) / 2); ctx.lineTo(A[n - 1][0], A[n - 1][1]); ctx.lineTo(B[n - 1][0], B[n - 1][1]); for (let i = n - 2; i > 0; i--) ctx.quadraticCurveTo(B[i][0], B[i][1], (B[i][0] + B[i - 1][0]) / 2, (B[i][1] + B[i - 1][1]) / 2); ctx.closePath(); };
    ctx.save(); ctx.globalAlpha = 0.55 * al; ctx.fillStyle = col; path(A, B); ctx.fill(); ctx.globalAlpha = 0.8 * al; ctx.fillStyle = '#ffffff'; path(A.map((q, i) => [(q[0] * 2 + Q[i][0]) / 3, (q[1] * 2 + Q[i][1]) / 3]), Q); ctx.fill(); ctx.restore();
  }
  function aura(x, y, r, col, a) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; glow(ctx, x, y, r * (1 + 0.05 * Math.sin(R.t * 30)), col, a); ctx.restore(); }
  function mirror(x, y, s, face) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; glow(ctx, x + face * 40 * s, y - 90 * s, 80 * s, '#ff2bd6', 0.5); ctx.strokeStyle = '#ff9aec'; ctx.lineWidth = 2; for (let k = 0; k < 3; k++) { ctx.beginPath(); ctx.ellipse(x + face * 42 * s, y - 90 * s, (12 + k * 7) * s, (66 + k * 8) * s, 0, 0, 7); ctx.globalAlpha = 0.7 - k * 0.2 + 0.2 * Math.sin(R.t * 20 + k); ctx.stroke(); } ctx.restore(); }
  function bolt(x0, y0, x1, y1, n, amp, seed) { ctx.beginPath(); ctx.moveTo(x0, y0); for (let i = 1; i < n; i++) { const u = i / n, j = Math.sin(seed * 12.9 + i * 78.2 + R.frame * 3.7) * amp; ctx.lineTo(x0 + (x1 - x0) * u - ((y1 - y0) / n) * j * 0.05, y0 + (y1 - y0) * u + j); } ctx.lineTo(x1, y1); }
  function arcField(x, y, r) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; glow(ctx, x, y, r * 1.3, '#00f0ff', 0.6); ctx.lineCap = 'round'; for (let k = 0; k < 9; k++) { const a = (k / 9) * Math.PI * 2 + R.frame * 0.4; ctx.strokeStyle = k % 2 ? '#ffffff' : '#00f0ff'; ctx.lineWidth = k % 2 ? 2 : 4; const c = Math.cos(a), s = Math.sin(a), a2 = a + 0.7; ctx.beginPath(); ctx.moveTo(x + c * r, y + s * r); ctx.lineTo(x + Math.cos(a + 0.25) * r * 0.86, y + Math.sin(a + 0.25) * r * 0.86); ctx.lineTo(x + Math.cos(a + 0.4) * r * 1.08, y + Math.sin(a + 0.4) * r * 1.08); ctx.lineTo(x + Math.cos(a2) * r, y + Math.sin(a2) * r); ctx.stroke(); } ctx.restore(); }
  // Suzu's drone: a small moth-winged quadcopter that hangs behind her shoulder and swoops in front to fire
  function drawDrone(f, sx, sy, s) {
    const m = moveOf(f), d = R.drone; const casting = (f.st === 'atk' && m && (m.proj || f.mv === 'SU') && f.mf < m.st + m.ac + 8) || (R.superT > 0 && R.superBy === f.side); const low = f.st === 'atk' && (f.mv === 'S' || f.mv === 'dS');
    const tx = f.x + f.face * (casting ? 62 : -72), ty = f.y + (casting ? (f.mv === 'SU' ? 112 : f.mv === 'fS' ? 150 : low ? 84 : 92) : 172) + Math.sin(R.frame * 0.05) * 5; if (!d.init || Math.abs(d.x - tx) > 420) { d.x = tx; d.y = ty; d.init = 1; }
    if (d.f !== R.frame) { d.vx = (d.vx || 0) * 0.72 + (tx - d.x) * 0.075; d.vy = (d.vy || 0) * 0.72 + (ty - d.y) * 0.075; d.x += d.vx; d.y += d.vy; d.f = R.frame; }
    const x = sx + (d.x - f.x) * R.cam.scale, y = sy - (d.y - f.y) * R.cam.scale;
    ctx.save(); ctx.translate(x, y); ctx.rotate(clamp((d.vx || 0) * 0.03, -0.4, 0.4)); ctx.scale(s * f.face, s); ctx.globalCompositeOperation = 'lighter'; glow(ctx, 6, 0, 26, '#00f0ff', 0.5); ctx.globalCompositeOperation = 'source-over';
    const fl = Math.sin(R.frame * 1.9); ctx.fillStyle = 'rgba(160,245,255,0.7)'; for (const q of [-1, 1]) { ctx.beginPath(); ctx.moveTo(-2, -4); ctx.quadraticCurveTo(-10 + q * 8, -18 - 7 * fl * q, 4 + q * 16, -13 - 6 * fl); ctx.quadraticCurveTo(q * 8, -5, -2, -4); ctx.fill(); }
    ctx.fillStyle = '#e8f1fa'; ctx.strokeStyle = '#0d0a14'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-15, 1); ctx.quadraticCurveTo(-8, -9, 4, -8); ctx.quadraticCurveTo(15, -6, 16, 1); ctx.quadraticCurveTo(8, 9, -5, 7); ctx.closePath(); ctx.stroke(); ctx.fill(); ctx.fillStyle = '#2f6296'; ctx.beginPath(); ctx.moveTo(-15, 1); ctx.quadraticCurveTo(-4, 4, 15, 2); ctx.quadraticCurveTo(8, 9, -5, 7); ctx.fill();
    ctx.fillStyle = '#0d0a14'; ctx.beginPath(); ctx.arc(9, -1, 5, 0, 7); ctx.fill(); ctx.fillStyle = '#00f0ff'; ctx.beginPath(); ctx.arc(10, -1, 3, 0, 7); ctx.fill();
    if (d.cast > 0) { ctx.globalCompositeOperation = 'lighter'; glow(ctx, 18, 0, 34, '#9ffcff', d.cast / 14); }
    ctx.restore();
  }
  function drawMines(S, toS, scale) {
    for (const p of S.proj) {
      if (p.kind !== 'mine') continue; const [x, y] = toS(p.x, 0); const armed = p.age >= p.def.arm; const blink = armed ? Math.sin(R.t * 18) > 0 : Math.sin(R.t * 6) > 0.6;
      ctx.save(); ctx.fillStyle = '#e8f1fa'; ctx.strokeStyle = '#0d0a14'; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(x, y - 4 * scale, 15 * scale, 6 * scale, 0, 0, 7); ctx.stroke(); ctx.fill(); ctx.fillStyle = '#2f6296'; ctx.beginPath(); ctx.ellipse(x, y - 2.5 * scale, 14 * scale, 4 * scale, 0, 0, Math.PI); ctx.fill();
      const col = armed ? '#ff3b5c' : '#00f0ff'; ctx.globalCompositeOperation = 'lighter'; if (blink) glow(ctx, x, y - 8 * scale, 22 * scale, col, 0.9); ctx.globalCompositeOperation = 'source-over'; ctx.fillStyle = blink ? col : '#2a3340'; ctx.beginPath(); ctx.arc(x, y - 8 * scale, 3.4 * scale, 0, 7); ctx.fill();
      if (armed) { ctx.globalAlpha = 0.5; ctx.strokeStyle = '#ff3b5c'; ctx.lineWidth = 2; const q = 18 + ((R.frame * 0.6) % 16); ctx.beginPath(); ctx.ellipse(x, y - 1 * scale, q * scale, q * 0.24 * scale, 0, 0, 7); ctx.stroke(); }
      ctx.restore();
    }
  }
  function drawProjectiles(S, toS, scale) {
    for (const p of S.proj) {
      if (p.kind === 'mine') continue; const [x, y] = toS(p.x, p.y); const r = p.r * scale, sp = Math.hypot(p.vx, p.vy) || 1, ux = p.vx / sp, uy = -p.vy / sp; const big = p.kind === 'volley' ? 1.3 : 1;
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; for (let k = 1; k < 7; k++) glow(ctx, x - ux * r * k * 1.1, y - uy * r * k * 1.1 + Math.sin(p.age * 0.7 + k) * r * 0.2, r * (1.7 - k * 0.2) * big, '#00f0ff', 0.5 - k * 0.06); glow(ctx, x, y, r * 3 * big, '#00f0ff', 0.9);
      ctx.translate(x, y); ctx.rotate(Math.atan2(uy, ux)); const fl = Math.sin(p.age * 1.4); // a moth made of light
      ctx.globalCompositeOperation = 'source-over'; for (const q of [-1, 1]) { ctx.fillStyle = '#d8feff'; ctx.strokeStyle = '#0b5e78'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(r * 0.5, 0); ctx.quadraticCurveTo(-r * 0.2, q * r * (2.1 + fl * 0.5), -r * 1.7, q * r * (1.7 + fl * 0.6)); ctx.quadraticCurveTo(-r * 1.1, q * r * 0.7, -r * 1.5, q * r * 0.5); ctx.quadraticCurveTo(-r * 0.6, q * r * 0.2, r * 0.5, 0); ctx.fill(); ctx.stroke(); }
      ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.ellipse(0, 0, r * 0.75, r * 0.34, 0, 0, 7); ctx.fill(); ctx.restore();
    }
  }
  function drawBeam(S, toS, scale) {
    for (const f of S.f) {
      if (f.st !== 'atk' || f.mv !== 'SU' || f.id !== 'suzu') continue; const m = moveOf(f); if (f.mf < m.st || f.mf >= m.st + m.ac) continue; const u = f.mf - m.st, open = Math.min(1, (u + 1) / 4) * Math.min(1, (m.ac - u) / 5);
      const [x0, y0] = toS(f.x + f.face * 66, f.y + 111), [x1] = toS(f.x + f.face * m.hit[2], 0); const h = 30 * scale * open * (0.9 + 0.1 * Math.sin(R.frame * 2.1)); const band = (hh, col, a) => { ctx.globalAlpha = a; ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(x0, y0 - hh * 0.35); ctx.quadraticCurveTo(x0 + (x1 - x0) * 0.04, y0 - hh, x0 + (x1 - x0) * 0.12, y0 - hh); ctx.lineTo(x1, y0 - hh * 1.1); ctx.lineTo(x1, y0 + hh * 1.1); ctx.lineTo(x0 + (x1 - x0) * 0.12, y0 + hh); ctx.quadraticCurveTo(x0 + (x1 - x0) * 0.04, y0 + hh, x0, y0 + hh * 0.35); ctx.closePath(); ctx.fill(); };
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; band(h * 1.5, '#0077aa', 0.4); band(h, '#00d8ff', 0.7); ctx.globalCompositeOperation = 'source-over'; band(h * 0.5, '#f2ffff', 1); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'lighter'; glow(ctx, x0, y0, h * 3, '#9ffcff', 0.9);
      ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2; for (let k = 0; k < 2; k++) { bolt(x0, y0, x1, y0, 14, h * 1.1, k + 1); ctx.stroke(); }
      ctx.fillStyle = '#d8feff'; for (let k = 0; k < 12; k++) { const t = (R.frame * 0.05 + k / 12) % 1, xx = x0 + (x1 - x0) * t, yy = y0 + Math.sin(k * 3 + R.frame * 0.5) * h * 1.2, q = 7 * scale; ctx.beginPath(); ctx.moveTo(xx, yy); ctx.lineTo(xx - q * f.face * 1.6, yy - q); ctx.lineTo(xx - q * f.face, yy); ctx.lineTo(xx - q * f.face * 1.6, yy + q); ctx.fill(); }
      ctx.restore();
    }
  }
  function drawFx(toS, scale) {
    ctx.save(); ctx.lineCap = 'round';
    for (const p of R.fx) {
      const [x, y] = toS(p.x, p.y), k = p.t / p.life; ctx.globalCompositeOperation = 'source-over';
      if (p.k === 'ray') { ctx.globalAlpha = 1 - k * k; ctx.strokeStyle = p.col; ctx.lineWidth = p.w * scale * (1 - k * 0.7); ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - p.vx * scale * 2.6, y + p.vy * scale * 2.6); ctx.stroke(); }
      else if (p.k === 'burst') { // a jagged ink star: one frame of white, then colour, then only its rim
        const r = p.r * scale * (0.7 + k * 0.7), n = 7 + p.str * 2; ctx.globalAlpha = k < 0.75 ? 1 : (1 - k) * 4; const th = 1 - k * 0.92; const star = (q, inr0) => { const inr = inr0 * th; star2(q, inr); }; const star2 = (q, inr) => { ctx.beginPath(); for (let i = 0; i <= n * 2; i++) { const a = (i / (n * 2)) * Math.PI * 2 + p.a, rr = i % 2 ? r * inr : r * q * (0.8 + ((i * 37 + p.str * 13) % 11) / 18); i ? ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr) : ctx.moveTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } ctx.closePath(); };
        star(1.25, 0.42); ctx.fillStyle = '#0d0a14'; ctx.fill(); star(1.08, 0.34); ctx.fillStyle = p.t < 2 ? '#ffffff' : p.col; ctx.fill(); if (p.t < p.life * 0.7) { star(0.62, 0.2); ctx.fillStyle = '#ffffff'; ctx.fill(); }
      }
      else if (p.k === 'slash') { const L = p.r * scale * (0.5 + k * 0.9), w = p.r * 0.07 * scale * (1 - k); ctx.globalAlpha = 1 - k; ctx.fillStyle = p.col; ctx.save(); ctx.translate(x, y); for (const q of [0, 1.45]) { ctx.rotate(q); ctx.beginPath(); ctx.moveTo(-L, 0); ctx.lineTo(0, -w); ctx.lineTo(L, 0); ctx.lineTo(0, w); ctx.fill(); } ctx.restore(); }
      else if (p.k === 'ring') { ctx.globalAlpha = (1 - k) * 0.9; ctx.strokeStyle = p.col; ctx.lineWidth = 4 * (1 - k) + 1; ctx.beginPath(); ctx.arc(x, y, p.r * scale * (0.3 + k), 0, 7); ctx.stroke(); }
      else if (p.k === 'shield') { ctx.globalAlpha = 1 - k; ctx.strokeStyle = '#d6f6ff'; ctx.lineWidth = 4 * (1 - k) + 1; const r = p.r * scale * (0.8 + k * 0.5), a0 = p.dir > 0 ? Math.PI : 0; ctx.beginPath(); ctx.arc(x - p.dir * r * 0.2, y, r, a0 - 1.1, a0 + 1.1); ctx.stroke(); ctx.globalAlpha *= 0.5; ctx.beginPath(); ctx.arc(x - p.dir * r * 0.2, y, r * 1.35, a0 - 0.8, a0 + 0.8); ctx.stroke(); }
      else if (p.k === 'dust') { ctx.globalAlpha = 0.5 * (1 - k); ctx.fillStyle = k < 0.3 ? '#efe6f2' : '#b9aecb'; const r = p.r * scale * (0.5 + k * 0.9); ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.arc(x + r * 0.8, y + r * 0.2, r * 0.6, 0, 7); ctx.fill(); }
      else if (p.k === 'smoke') { ctx.globalAlpha = 0.85 * (1 - k); ctx.fillStyle = p.col; ctx.beginPath(); ctx.arc(x, y, p.r * scale * (1 - k * 0.7), 0, 7); ctx.fill(); }
      else if (p.k === 'quake') { ctx.globalAlpha = 1 - k; ctx.strokeStyle = '#ffe2b8'; ctx.lineWidth = 5 * (1 - k) + 1; const len = 120 * scale * (0.2 + k); ctx.beginPath(); ctx.ellipse(x, y + 2, len, len * 0.12, 0, 0, 7); ctx.stroke(); }
    }
    ctx.restore();
  }
  function drawTexts(toS, scale) {
    for (const p of R.texts) {
      if (p.kind === 'side') continue;
      const [x, y] = toS(p.x, p.y); const k = p.t / p.life;
      const sz = p.size * Math.min(1.6, scale * 1.1) * (p.t < 5 ? 0.6 + p.t / 5 * 0.5 : 1.1 - k * 0.1);
      ctx.save(); ctx.translate(x, y - k * 18 * scale); ctx.rotate(p.rot || 0);
      ctx.globalAlpha = k > 0.75 ? (1 - k) / 0.25 : 1;
      ctx.font = p.kind === 'jp' ? `900 ${sz}px ${JP}` : p.kind === 'dmg' ? `700 ${sz}px Rajdhani, sans-serif` : `400 ${sz}px Bangers, Rajdhani, sans-serif`;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
      ctx.lineWidth = sz * 0.16; ctx.strokeStyle = '#0b0b10'; ctx.strokeText(p.s, 0, 0);
      ctx.fillStyle = p.col; ctx.fillText(p.s, 0, 0);
      ctx.restore();
    }
  }
  function drawBoxes(S, toS, scale) {
    ctx.save(); ctx.lineWidth = 1.5;
    for (const f of S.f) {
      const c = FIGHTERS[f.id];
      ctx.strokeStyle = 'rgba(80,160,255,0.9)'; ctx.fillStyle = 'rgba(80,160,255,0.15)';
      for (const h of hurtboxes(f)) { const [x0, y0] = toS(h[0], h[3]); const [x1, y1] = toS(h[2], h[1]); ctx.fillRect(x0, y0, x1 - x0, y1 - y0); ctx.strokeRect(x0, y0, x1 - x0, y1 - y0); }
      const m = moveOf(f);
      if (f.st === 'atk' && m && m.hit && m.ac && f.mf >= m.st && f.mf < m.st + m.ac) {
        const h = m.hit; const b = f.face > 0 ? [f.x + h[0], f.y + h[1], f.x + h[2], f.y + h[3]] : [f.x - h[2], f.y + h[1], f.x - h[0], f.y + h[3]];
        const [x0, y0] = toS(b[0], b[3]); const [x1, y1] = toS(b[2], b[1]);
        ctx.strokeStyle = m.grab ? 'rgba(255,220,60,1)' : 'rgba(255,60,90,1)'; ctx.fillStyle = m.grab ? 'rgba(255,220,60,0.25)' : 'rgba(255,60,90,0.3)'; ctx.fillRect(x0, y0, x1 - x0, y1 - y0); ctx.strokeRect(x0, y0, x1 - x0, y1 - y0);
      }
      // pushbox
      const [px0, py0] = toS(f.x - c.hw, f.y + 20); const [px1] = toS(f.x + c.hw, 0); ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.setLineDash([4, 3]); ctx.strokeRect(px0, py0, px1 - px0, 4); ctx.setLineDash([]);
    }
    for (const p of S.proj) { const [x, y] = toS(p.x, p.kind === 'mine' ? 15 : p.y); ctx.strokeStyle = 'rgba(255,60,90,1)'; ctx.strokeRect(x - p.r * scale, y - p.r * scale, p.r * 2 * scale, p.r * 2 * scale); }
    ctx.restore();
  }
  // two frames where the whole picture is ink: the background goes flat and lines rush out of the point of impact
  function impactBack(W, H, toS) {
    const [x, y] = toS(R.impX, R.impY); const L = Math.max(W, H) * 1.2; ctx.save(); const first = R.impact === 2 || R.impact === 4; ctx.globalAlpha = R.impact > 1 ? 0.94 : 0.5; ctx.fillStyle = first ? R.impCol : '#0d0716'; ctx.fillRect(0, 0, W, H); ctx.fillStyle = first ? '#0d0716' : R.impCol;
    for (let i = 0; i < 26; i++) { const a = (i / 26) * Math.PI * 2 + (i % 3) * 0.07, w = 0.014 + ((i * 7) % 5) * 0.008, r0 = 60 + ((i * 53) % 70); ctx.beginPath(); ctx.moveTo(x + Math.cos(a) * r0, y + Math.sin(a) * r0); ctx.lineTo(x + Math.cos(a - w) * L, y + Math.sin(a - w) * L); ctx.lineTo(x + Math.cos(a + w) * L, y + Math.sin(a + w) * L); ctx.fill(); }
    ctx.restore();
  }
  // super freeze: the street drops away and speed lines gather on the fighter
  function superBack(S, W, H, toS) {
    const k = 60 - R.superT, f = S.f[R.superBy], ch = FIGHTERS[f.id]; const a = Math.min(1, k / 7) * Math.min(1, R.superT / 7); const [x, y] = toS(f.x, 95); ctx.save(); ctx.globalAlpha = a * 0.88; ctx.fillStyle = '#0b0614'; ctx.fillRect(0, 0, W, H); ctx.globalAlpha = a * 0.6; glow(ctx, x, y, H * 0.85, ch.color, 0.8);
    if (!R.reduced) { const L = Math.max(W, H); ctx.globalAlpha = a * 0.55; ctx.fillStyle = ch.color; const sp = Math.floor(k / 3); for (let i = 0; i < 34; i++) { const an = (((i * 47 + sp * 29) % 97) / 97) * Math.PI * 2, r0 = H * (0.34 + ((i * 31 + sp * 17) % 20) / 60), w = 0.006 + ((i * 13) % 5) * 0.004; ctx.beginPath(); ctx.moveTo(x + Math.cos(an) * r0, y + Math.sin(an) * r0); ctx.lineTo(x + Math.cos(an - w) * L, y + Math.sin(an - w) * L); ctx.lineTo(x + Math.cos(an + w) * L, y + Math.sin(an + w) * L); ctx.fill(); } }
    ctx.restore();
  }
  function superSplash(ctx, S, W, H) { // the name plate: a brush-cut band in the fighter's colour with a close-up of their eyes
    const k = 60 - R.superT, f = S.f[R.superBy]; if (!f) return; const ch = FIGHTERS[f.id], mv = ch.moves.SU, left = R.superBy === 0; const inT = sm(k / 9), out = R.superT < 9 ? R.superT / 9 : 1; const bh = Math.min(H * 0.24, 170), y = R.portrait ? H * 0.64 : H * 0.7, d = left ? 1 : -1;
    if (!R.cut || R.cut.id !== f.id || R.cut.h !== bh) { const p = stillPose(f.id, 'portrait'); const st = makeStamp(); const kk = (bh * R.dpr) / 40; st.render(solve(f.id, p.p), kk, { hands: p.H, face: FACES.focus, rim: ch.color, px: kk / R.dpr, lw: 0.8, alt: R.superBy === 1 && S.f[0].id === S.f[1].id }); const J = solve(f.id, p.p); R.cut = { id: f.id, h: bh, st, hx: J.H[0], hy: J.H[1], k: bh / 40 }; }
    ctx.save(); ctx.globalAlpha = out; ctx.translate((1 - inT) * W * -d, 0); const band = (o, col) => { ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(-40, y + 22 - o); ctx.lineTo(W + 40, y - 10 - o); ctx.lineTo(W + 40, y + bh - 4 + o); ctx.lineTo(-40, y + bh + 26 + o); ctx.closePath(); }; band(7, '#0d0a14'); ctx.fill(); band(0, ch.color); ctx.fill(); ctx.save(); band(0, ch.color); ctx.clip();
    ctx.fillStyle = 'rgba(13,10,20,0.16)'; for (let i = 0; i < 16; i++) { const xx = ((i * 97 + k * 26 * d) % (W + 260) + W + 260) % (W + 260) - 130; ctx.fillRect(xx, y + ((i * 31) % bh), 150, 4); }
    const fx = left ? W * 0.24 : W * 0.76; ctx.fillStyle = '#0d0a14'; ctx.globalAlpha = out * 0.25; ctx.beginPath(); ctx.arc(fx, y + bh * 0.5, bh * 0.75, 0, 7); ctx.fill(); ctx.globalAlpha = out; R.cut.st.put(ctx, fx - d * (R.cut.hx + 3) * R.cut.k + d * k * 0.25, y + bh * 0.56 + R.cut.hy * R.cut.k, R.cut.k, d); ctx.restore();
    const sz = Math.min(bh * 0.4, W * 0.07); ctx.textAlign = left ? 'left' : 'right'; ctx.textBaseline = 'middle'; const tx = left ? W * 0.42 : W * 0.58; ctx.font = `400 ${sz}px Bangers, Rajdhani, sans-serif`; ctx.lineJoin = 'round'; ctx.lineWidth = sz * 0.2; ctx.strokeStyle = '#0d0a14'; ctx.strokeText(mv.name.toUpperCase(), tx, y + bh * 0.48); ctx.fillStyle = '#fff'; ctx.fillText(mv.name.toUpperCase(), tx, y + bh * 0.48); ctx.font = `700 ${Math.max(11, sz * 0.36)}px Rajdhani, sans-serif`; ctx.fillStyle = '#0d0a14'; ctx.fillText(ch.full + '  ' + ch.jp, tx, y + bh * 0.82);
    ctx.restore();
  }
  return R;
}
