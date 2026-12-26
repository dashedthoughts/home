// NEON KUMITE · renderer. Reads the sim state, never writes it. Everything that moves is stepped once per sim frame, so test-hook advances are deterministic.
import { mixc, quiet, rush } from './cards.js';
import { arcs, beam, bolt, brush, burst, drone, impact, inked } from './hits.js';
import { FIGHTERS } from './data.js';
import { STAGE_L, STAGE_R, moveOf, hurtboxes } from './sim.js';
import { makeStamp, makeCloth, stepCloth, clothLocal, sideColor, FACES, load } from './figure.js';
import { makeAnimator, breathe } from './anim.js';
import { backdrop, cutBox, cutOf, thumbs } from './portrait.js'; import { stir } from './plates.js';
import { solve } from './skel.js';
import { createStage, drawBack, drawFloor, drawFront, drawFightBox, stageEvent, tickStage } from './stages.js';
import { drawHud } from './hud.js';

// where the figures' own lens (pbr.js) puts a point of the floor that lies z towards the viewer: units up from the line, and how much x opens
const floorY = (z) => { const y = -z * 0.17; return y + (y - 96) * z * 0.0021; }, lens = (z) => 1 + z * 0.0021;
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
    canvas, ctx, W: 960, H: 540, dpr: 1, edge: { l: 14, r: 14, t: 14, b: 14 }, bare: false, stage: null, stageId: '', t: 0, frame: 0,
    cam: { x: 550, scale: 1, zoom: 1, zv: 0, shake: 0, push: 0, pv: 0, sx: 0, sy: 0, gy: 400, W: 960, H: 540, t: 0, focus: 0, fx: 550 },
    fr: [mkFR(), mkFR()], fx: [], ann: null, held: null, combo: [null, null], reduced: false, lowFx: false, dry: false, calm: false, hitboxes: false, portrait: false,
    superT: 0, superBy: -1, superId: '', koT: 0, koWait: 0, koAt: null, training: null, seed: 1, drone: { x: 0, y: 0, cast: 0 }, cut: null,
  };
  function mkFR() { return { id: '', a: null, cloth: null, stamp: null, hpShown: 1, hpTrail: 1, trailHold: 0, meterShown: 0, face: { ...FACES.idle }, seen: -1 }; }
  function bind(i, id) { const f = R.fr[i]; if (f.id !== id) { f.id = id; load(id); f.a = makeAnimator(id); f.cloth = makeCloth(id); f.stamp = f.stamp || makeStamp(); f.a.intro = R.intro === false ? 0 : 1; } return f; }
  const rnd = () => { R.seed = (R.seed * 16807) % 2147483647; return R.seed / 2147483647; };

  R.resize = (w, h, dpr) => {
    R.W = w; R.H = h; R.dpr = dpr; canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
    R.portrait = h > w * 1.05; R.stage = null; // rebuild layers at the new resolution
  };
  R.setStage = (id) => { if (R.stageId !== id) { R.stageId = id; R.stage = null; } };
  R.reset = () => { const st = R.fr.map((f) => f.stamp); R.fr = [mkFR(), mkFR()]; R.fr.forEach((f, i) => { f.stamp = st[i]; }); R.fx.length = 0; R.imp = null; R.ann = R.held = null; R.koWait = 0; R.koAt = null; R.boxHop = R.boxGlow = 0; R.combo = [null, null]; R.superT = 0; R.koT = 0; R.cam.shake = 0; R.cam.zoom = 1; R.cam.zv = 0; R.cam.push = R.cam.pv = 0; R.cam.focus = 0; };

  // ---------------------------------------------------------- events → effects (called once per sim frame)
  R.onEvents = (S, events, audio) => {
    R.audio = audio;
    for (const e of events) {
      switch (e.t) {
        case 'hit': {
          const def = S.f[1 - e.p], att = S.f[e.p]; const side = Math.sign(def.x - att.x) || 1; const vf = bind(1 - e.p, def.id), af = bind(e.p, att.id);
          const react = e.low ? 'low' : def.st === 'hit' ? (def.react === 'head' && e.str >= 2 && att.mv && /H5|bS|S/.test(att.mv) && e.y > 120 ? 'up' : def.react) : 'gut';
          vf.a.struck(e.str, react);
          // one thin mark per hit, in the air between the two of them: level with the striking limb, on the near edge of the body, never on it
          const limb = att.st === 'atk' && af.a.limbOf(att.mv), edge = def.x - side * FIGHTERS[def.id].hw * 0.95; let y = e.y; if (limb && !e.seq) y = clamp(att.y + af.a.limbAt(att.mv, limb)[1] * af.a.sc, 14, def.y + FIGHTERS[def.id].hh - 14); if (e.seq) y = def.y + 60 + rnd() * 50;
          mark(edge + (vf.a.off || 0), y, e.str, e.counter ? '#ff6a4d' : '#ffe27a', side);
          vf.kick = side * [0.5, 1, 2, 3][e.str] * 0.55; af.kick = side * 0.35; if (e.str >= 2 && !e.seq && !R.reduced && !(R.imp && R.imp.t < 24)) R.imp = { x: edge, y, t: 0, dir: side, hard: (e.str > 2 || def.hp <= 0) && R.frame - (R.paper || -999) > 150, n: R.frame }; if (R.imp && R.imp.t === 0 && R.imp.hard) R.paper = R.frame; // the pale one is rare: never a flicker
          if (!R.reduced) { R.cam.shake = Math.max(R.cam.shake, [0.6, 1.4, 2.6, 4][e.str] * (e.seq ? 0.6 : 1)); R.cam.pv += side * [0.4, 1, 2, 3][e.str]; if (e.str >= 2) R.cam.zv += e.str * 0.004; }
          audio && audio.hit(e.str, e.counter); stageEvent(R.stage, 'hit', e.str, e.x);
          break;
        }
        case 'block': { const d = S.f[1 - e.p], side = Math.sign(d.x - S.f[e.p].x) || 1; bind(1 - e.p, d.id).a.struck(e.str, 'gut'); R.fx.push({ k: 'shield', x: d.x - side * FIGHTERS[d.id].hw * 1.1, y: e.low ? 34 : clamp(e.y, 70, 130), life: 8, t: 0, r: 20 + e.str * 4, dir: side }); if (!R.reduced) { R.cam.shake = Math.max(R.cam.shake, 0.5 + e.str * 0.4); R.cam.pv += side * (0.3 + e.str * 0.3); } audio && audio.block(e.str); break; }
        case 'whoosh': audio && audio.whoosh(e.tier); break;
        case 'jump': dust(e.x, 2, 0.7); audio && audio.step(0.5); break;
        case 'land':
          dust(e.x, e.heavy ? 5 : 2, e.heavy ? 1.2 : 0.7); if (!e.heavy) { audio && audio.step(0.6); break; }
          if (!R.reduced) R.cam.shake = Math.max(R.cam.shake, 3); R.boxHop = 14; if (R.koWait > 0 && S.f[e.p].st === 'dead') koLand(S, audio); else audio && audio.thud(1); break;
        case 'dash': dust(e.x, 3, 0.8, -e.dir * S.f[e.p].face); audio && audio.dash(); break;
        case 'proj': R.drone.cast = 10; audio && audio.zap(e.kind); break;
        case 'arm': audio && audio.click(); break;
        case 'fizzle': mark(e.x, e.y, e.pop ? 2 : 0, e.pop ? '#ffb070' : '#7fefff', 0); if (e.pop && audio) audio.boom(0.5); break;
        case 'clash': mark(e.x, e.y, 2, '#d8fbff', 0); audio && audio.hit(2); break;
        case 'grab': audio && audio.grab(); break;
        case 'seq': R.cam.focus = 1; audio && audio.grab(); break;
        case 'tech': mark(e.x, e.y, 1, '#bff8ff', 0); audio && audio.block(1); break;
        case 'parry': { const d = S.f[e.p], q = Math.sign(S.f[1 - e.p].x - d.x) || 1; mark(d.x + q * 40, e.y, 2, '#ff7ae6', q); } audio && audio.parry(); break;
        case 'teleport': dust(e.x, 5, 1); audio && audio.teleport(); break;
        case 'armor': { const d = S.f[e.p]; const side = Math.sign(S.f[1 - e.p].x - d.x) || 1; mark(d.x + side * FIGHTERS[d.id].hw * 1.1, e.y, 1, '#ff9a4d', side); audio && audio.armor(); break; }
        case 'super': R.superT = 60; R.superBy = e.p; R.superId = e.id; R.cut = null; audio && audio.superStart(); stageEvent(R.stage, 'super', 3, S.f[e.p].x); break;
        case 'ex': R.fx.push({ k: 'quake', x: S.f[e.p].x, y: 0, life: 14, t: 0, col: FIGHTERS[S.f[e.p].id].color }); audio && audio.ex(); break;
        case 'ko': R.koWait = 1; if (!R.reduced) R.cam.zv += 0.02; audio && audio.koHit(); break; // only the blow is heard now: the letters and the crowd wait for the body to land
        case 'round': R.held = null; R.koT = R.koWait = 0; R.koAt = null; announce(e.final ? 'FINAL ROUND' : 'ROUND ' + e.n, '', 70); audio && audio.ann('round'); break;
        case 'fight': announce('FIGHT', '', 32); audio && audio.ann('fight'); stageEvent(R.stage, 'fight', 2, 550); break;
        case 'timeover': announce('TIME', '', 90); audio && audio.ann('time'); break;
        case 'roundWin': if (e.w < 0 || e.perfect) { const say = e.w < 0 ? 'DRAW' : 'PERFECT'; if (R.koWait || R.koT) R.held = say; else announce(say, '', 100); if (e.perfect && !R.held && audio) audio.ann('perfect'); } if (!R.koWait && !R.koT) stageEvent(R.stage, 'win', 3, 550); break;
        case 'comboEnd': if (e.hits >= 2) R.combo[e.p] = { hits: e.hits, dmg: e.dmg, t: 0, done: 1 }; break;
      }
    }
    for (let i = 0; i < 2; i++) { const d = S.f[1 - i]; if (d.combo.hits >= 2) R.combo[i] = { hits: d.combo.hits, dmg: d.combo.dmg, t: 0, done: 0 }; }
  };
  function announce(s, sub, life) { R.ann = { s, sub, t: 0, life }; }
  // the body is on the ground: now the letters, the crowd and the falling notes, all together
  function koLand(S, audio) { R.koWait = 0; R.koT = 1; if (R.box && R.box.last && R.box.who !== 'rin' && S.f[0].wins === 1 && S.f[1].st === 'dead') R.boxGlow = 130; audio && audio.koLand(); stageEvent(R.stage, 'ko', 3, 550); }
  function mark(x, y, str, col, dir) { R.fx.push({ k: 'mark', x, y, life: [6, 7, 9, 11][str], t: 0, r: [12, 16, 22, 28][str], col, dir: dir || 1, n: R.frame, a: (dir || 1) * (0.16 + (rnd() - 0.5) * 0.3) }); }
  function dust(x, n, s, dir = 0) { if (R.lowFx) n = Math.ceil(n / 2); for (let i = 0; i < n; i++) { const sd = i % 2 ? 1 : -1; R.fx.push({ k: 'dust', x: x + sd * (8 + rnd() * 14), y: 2, vx: sd * (0.6 + rnd() * 1.6) * s + dir * 1.6, vy: rnd() * 0.5 * s, life: 14 + rnd() * 8, t: 0, r: (3 + rnd() * 3.4) * s }); } }

  // advance render-only state one sim frame (deterministic with the sim)
  R.tick = (S) => {
    R.frame++; const cam = R.cam;
    for (let i = R.fx.length - 1; i >= 0; i--) { const p = R.fx[i]; p.t++; if (p.vx != null) { p.x += p.vx; p.y += p.vy; p.vx *= 0.9; p.vy *= 0.95; } if (p.t >= p.life) R.fx.splice(i, 1); }
    if (R.imp && ++R.imp.t > 40) R.imp = null;
    if (R.ann) { R.ann.t++; if (R.ann.t > R.ann.life) R.ann = null; }
    for (let i = 0; i < 2; i++) if (R.combo[i]) { R.combo[i].t++; if (R.combo[i].done && R.combo[i].t > 70) R.combo[i] = null; }
    cam.shake *= 0.82; if (cam.shake < 0.2) cam.shake = 0;
    cam.zv += (1 - cam.zoom) * 0.05; cam.zv *= 0.78; cam.zoom = clamp(cam.zoom + cam.zv, 0.96, 1.16);
    cam.pv += -cam.push * 0.09; cam.pv *= 0.74; cam.push = clamp(cam.push + cam.pv, -16, 16);
    const seq = S.f.find((f) => f.st === 'grab' && f.grab && (f.grab.seq || f.grab.mv === 'SU' || f.grab.mv === 'EX')); const ko = S.phase === 'ko' && S.pt < 150; const sup = R.superT > 4;
    const want = R.reduced ? 0 : sup ? 1 : seq ? 0.62 : ko ? 0.5 : 0; cam.focus += (want - cam.focus) * (want > cam.focus ? 0.16 : 0.09); if (sup) cam.fx = S.f[R.superBy].x + S.f[R.superBy].face * 24; else if (seq || ko) cam.fx = (S.f[0].x + S.f[1].x) / 2;
    if (R.superT > 0) R.superT--;
    if (R.koWait > 0 && ++R.koWait > 110) koLand(S, R.audio); // nobody hit the floor (a chip finish): do not wait for ever
    if (R.koT > 0 && ++R.koT > 46) { R.koT = 0; if (R.held) { announce(R.held, '', 48); if (R.held === 'PERFECT' && R.audio) R.audio.ann('perfect'); R.held = null; } }
    if (R.boxHop > 0) R.boxHop--; if (R.boxGlow > 0) R.boxGlow--;
    R.supOff = (R.supOff || 0) + ((R.superT > 4 ? 1 : 0) - (R.supOff || 0)) * 0.2;
    if (R.drone.cast > 0) R.drone.cast--;
    tickStage(R.stage, S);
    S.f.forEach((f, i) => bind(i, f.id)); breathe(S, R.fr[0].a, R.fr[1].a);
    S.f.forEach((f, i) => { bind(i, f.id).a.tick(f, S.f[1 - i], S); });
    S.f.forEach((f, i) => { R.fr[i].a.grip(f, S.f[1 - i], R.fr[1 - i].a); });
    S.f.forEach((f, i) => {
      const fr = R.fr[i], A = fr.a; const x = f.x + A.dx * f.face; A.trail(f);
      stepCloth(fr.cloth, A.J, x, f.y, f.face, A.sc, (R.stage && R.stage.wind || 0) + (S.freeze > 0 ? 0 : Math.sin(R.frame * 0.03) * 0.02) + (fr.kick || 0)); if (fr.kick) fr.kick = Math.abs(fr.kick) < 0.04 ? 0 : fr.kick * 0.78; fr.seen = R.frame;
      if (A.step && f.id === 'ganji' && f.st !== 'idle') dust(x + f.face * 10, 1, 0.6);
      const hp = f.hp / f.maxhp; fr.hpShown = hp;
      if (hp < fr.hpTrail) { if (hp <= 0) fr.hpTrail = Math.max(0, fr.hpTrail - 0.03); else if (f.combo.hits > 0 || f.st === 'hit' || f.st === 'juggle' || f.st === 'held') fr.trailHold = 30; if (fr.trailHold > 0) fr.trailHold--; else fr.hpTrail = Math.max(hp, fr.hpTrail - 0.006); } else fr.hpTrail = hp;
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
    const breathe = R.reduced ? 1 : 1 + 0.004 * Math.sin(R.frame * 0.021);
    const headY = H * (R.portrait ? 0.15 : 0.13), lowY = Math.max(baseGy, H * 0.95), topW = Math.max(...S.f.map((f) => f.y + FIGHTERS[f.id].hh * 1.04));
    // the camera rises with a jump, then pulls back a little: heads never go under the bars and the feet on the ground stay in the picture
    const ks0 = cameraScale(W, H, R.portrait, touchL, sep), ks = ks0 * Math.max(0.74, Math.min(1, (lowY - headY) / (topW * ks0 * cam.zoom))); cam.base = cam.base && !opts.snap ? cam.base + (ks - cam.base) * 0.12 : ks;
    const scale = cam.base * cam.zoom * breathe * (1 + (R.portrait ? 0.42 : touchL ? 0.06 : 0.2) * fo);
    const gyT = Math.min(lowY, Math.max(baseGy, headY + topW * cam.base * cam.zoom));
    cam.gyOff = (cam.gyOff || 0) + (gyT - baseGy - (cam.gyOff || 0)) * (opts.snap ? 1 : 0.2);
    const gy = Math.round(baseGy + cam.gyOff + (R.portrait ? fo * H * 0.05 : touchL ? H * (0.14 * sm(R.supOff || 0) + 0.075 * fo * (1 - (R.supOff || 0))) : -H * 0.05 * sm(R.supOff || 0)));
    const half = W / scale / 2;
    let cx = (a.x + b.x) / 2 + cam.push; cx = cx + (cam.fx - cx) * fo;
    cx = Math.max(STAGE_L + Math.min(half, (STAGE_R - STAGE_L) / 2) - 24, Math.min(STAGE_R - Math.min(half, (STAGE_R - STAGE_L) / 2) + 24, cx));
    if (opts.noHud && !R.portrait) cx = Math.max(STAGE_L + 150, cx - (W * 0.24) / scale); // the title keeps its fight clear of the menu
    cam.x += (cx - cam.x) * (opts.snap ? 1 : 0.25); cam.scale = scale; cam.gy = gy; cam.W = W; cam.H = H; cam.t = R.t; cam.lowFx = R.lowFx; cam.dry = R.dry || R.lowFx; st.calm = !!R.calm;
    const shx = cam.shake && !R.reduced ? (rnd() - 0.5) * 2 * cam.shake : 0, shy = cam.shake && !R.reduced ? (rnd() - 0.5) * 2 * cam.shake : 0; R.shx = shx; R.shy = shy;
    const toS = (x, y) => [(x - cam.x) * scale + W / 2 + shx, gy - y * scale + shy];
    ctx.save(); ctx.translate(shx, shy); drawBack(ctx, st, cam); if (!st.art || !st.art.ready) { ctx.fillStyle = 'rgba(26,12,52,0.22)'; ctx.fillRect(-20, -20, W + 40, H + 40); } drawFloor(ctx, st, cam); if (R.box) drawFightBox(ctx, st, cam, R.reduced || !R.boxHop ? 0 : 6 * Math.sin((R.boxHop / 14) * Math.PI), R.boxGlow > 0 ? Math.min(1, R.boxGlow / 30, (130 - R.boxGlow) / 12) * 0.8 : 0, quiet(FIGHTERS[R.box.who].color)); drawFront(ctx, st, cam, dt); ctx.restore();
    if (R.empty) return; // the stage list shows the place, not the fight
    const sup = R.superT > 0;
    if (sup) superBack(S, W, H, toS);
    // each fighter is drawn once, to its own canvas; the body, its reflection are stamps of that drawing
    const alt = [false, a.id === b.id];
    S.f.forEach((f, i) => {
      const fr = R.fr[i], A = fr.a, s = scale * A.sc; const key = [st.key[0] * f.face, st.key[1]], Q = st.light, rd = Q ? [Q.rimDir[0] * f.face, Q.rimDir[1]] : [(st.rimSide || -1) * f.face, 0.7]; const beat = R.reduced ? 0 : (st.pulse || 0) * (st.flash ? st.flash[3] : 0) * 0.6, lit = st.lit && beat ? st.lit.map((v, e) => v + (st.flash[e] - 0.35) * beat) : st.lit;
      const px = s * R.dpr * (R.lowFx ? 0.75 : 1); const face = fr.blink ? { ...fr.face, eye: 0.04 } : fr.face; const x = f.x + A.dx * f.face;
      fr.stamp.render(A.J, px, { hands: A.hands, face, cloth: clothLocal(fr.cloth, x, f.y, f.face, A.sc), alt: alt[i], rim: i === 0 ? st.rim : st.rim2, key, rimDir: rd, rimB: Q ? Q.pulse.back || Q.pulse.col : undefined, amb: st.amb, lit, bounce: st.bounce, tone: st.tone, breath: R.reduced ? 0 : Math.sin((A.t * Math.PI) / 48 - 0.5) * (f.st === 'idle' ? 1 : 0.4), px: s, lw: s < 1.2 ? 1.8 : 1.5, detail: R.lowFx ? 0 : 1 });
    });
    // the attacker is drawn on top; in a throw the holder is, so the hands read as holding
    const order = S.f[0].st === 'held' ? [0, 1] : S.f[1].st === 'held' ? [1, 0] : S.f[0].st === 'grab' && S.f[0].id === 'rin' ? [1, 0] : S.f[1].st === 'grab' && S.f[1].id === 'rin' ? [0, 1] : S.f[0].st === 'atk' && S.f[1].st !== 'atk' ? [1, 0] : S.f[1].st === 'hit' || S.f[1].st === 'block' ? [1, 0] : [0, 1];
    if (st.reflect > 0 && !cam.dry) {
      ctx.save(); ctx.beginPath(); ctx.rect(0, gy - 7 * scale, W, H); ctx.clip(); ctx.globalAlpha = st.reflect;
      for (const i of order) { const f = S.f[i], fr = R.fr[i]; const sx = toS(f.x + fr.a.dx * f.face, 0)[0]; const al = ctx.globalAlpha; ctx.globalAlpha = al * fr.a.alpha; mirrored(f, fr, sx, gy + shy, scale); ctx.globalAlpha = al; }
      ctx.restore();
    }
    for (let i = 0; i < 2; i++) shadow(S.f[i], R.fr[i], toS, scale);
    drawMines(S, toS, scale);
    const im = R.imp && R.imp.t < 7 ? R.imp : null, paper = im && im.hard && im.t < 3; if (im) { const [ix, iy] = toS(im.x, im.y); impact(ctx, W, H, ix, iy, paper, paper ? 1 : 0.86 * Math.min(1, (7 - im.t) / 3), (im.n % 89) + (im.t >> 1), im.dir); }
    // everything that moves fast lies behind the two bodies; in front of them there is only one thin mark per hit
    for (let i = 0; i < 2; i++) behind(S, i, toS, scale, alt[i]);
    drawBeam(S, toS, scale);
    drawFx(toS, scale, 0);
    if (paper) { for (const i of order) ctx.drawImage(inked(W, H, R.dpr, i === order[1] ? '#17131a' : '#8f2f22', (g) => { const f = S.f[i], A = R.fr[i].a, [x, y] = toS(f.x + A.dx * f.face, f.y); R.fr[i].stamp.put(g, x, y, scale * A.sc, f.face); }), 0, 0, W, H); } else for (const i of order) drawOne(S, i, toS, scale);
    drawProjectiles(S, toS, scale);
    drawFx(toS, scale, 1);
    if (R.hitboxes) drawBoxes(S, toS, scale);
    if (sup) superSplash(ctx, S, W, H);
    if (R.koT > 0 && !R.koAt) { // letters go where there is most room beside the one still standing
      const w = S.f.find((f) => f.st !== 'dead') || S.f[0], wx = toS(w.x, 0)[0], m = 62 * scale, L = wx - m, Rr = W - wx - m, left = L > Rr, room = Math.max(L, Rr) - 16; const sz = R.portrait ? Math.min(W * 0.2, H * 0.12) : Math.min(room / 1.9, H * 0.24); R.koAt = [R.portrait ? W / 2 : left ? 8 + Math.min(room / 2, sz * 1.5 + (room - sz * 1.9) * 0.5) : W - 8 - Math.min(room / 2, sz * 1.5 + (room - sz * 1.9) * 0.5), sz];
    }
    drawHud(ctx, S, R, opts);
  };
  // the wet ground gives the figure back from the very line each sole stands on: the two feet stand at different depths, so the picture leans by that much
  function mirrored(f, fr, sx, gy, scale) {
    const J = fr.a.J, s = scale * fr.a.sc, xl = J.BL[0] * lens(J.BL[2]), xr = J.BR[0] * lens(J.BR[2]), gl = floorY(J.BL[2]), gr = floorY(J.BR[2]), dx = xl - xr, m = clamp(((gl - gr) * dx) / (dx * dx + 240), -0.4, 0.4), mid = (gl + gr) / 2 - (m * (xl + xr)) / 2;
    ctx.save(); ctx.translate(sx, gy + f.y * scale * 0.86 - 1.86 * (mid + 0.5) * s); ctx.transform(1, -1.86 * m * f.face, 0, 1, 0, 0); fr.stamp.put(ctx, 0, 0, s, f.face, undefined, -0.86); ctx.restore();
  }
  // shade on the ground: one wide and soft under the body, and under each shoe a small dark one that lies along the sole, moves to the toes when the heel lifts and goes when the foot does
  let dot = null; const pool = (x, y, rx, ry, a, rot = 0) => { if (a < 0.01) return; if (!dot) { dot = document.createElement('canvas'); dot.width = dot.height = 64; const g = dot.getContext('2d'), q = g.createRadialGradient(32, 32, 0, 32, 32, 32); for (const [k, v] of [[0, 1], [0.42, 0.9], [0.66, 0.46], [0.85, 0.12], [1, 0]]) q.addColorStop(k, `rgba(4,3,10,${v})`); g.fillStyle = q; g.fillRect(0, 0, 64, 64); } ctx.save(); ctx.globalAlpha = Math.min(1, a); ctx.translate(x, y); if (rot) ctx.rotate(rot); ctx.drawImage(dot, -rx, -ry, rx * 2, ry * 2); ctx.restore(); };
  function shadow(f, fr, toS, scale) {
    const J = fr.a.J, s = scale * fr.a.sc, [sx, sy] = toS(f.x + fr.a.dx * f.face, 0), up = f.y / fr.a.sc, al = fr.a.alpha; const at = (x, z) => [sx + x * lens(z) * s * f.face, sy - floorY(z) * s];
    const lying = J.N[1] < 45, [wx, wy] = at(lying ? (J.H[0] + J.P[0]) / 2 : (J.P[0] * 2 + J.BL[0] + J.BR[0]) / 4, J.P[2]), far = Math.max(0.3, 1 - up / 190), wide = lying ? 84 : 34 + Math.min(34, Math.abs(J.BL[0] - J.BR[0]) * 0.42); pool(wx, wy, wide * s * (1.2 - 0.2 * far), wide * 0.26 * s, 0.62 * al * far);
    if (J.N[1] < 45 && J.P[1] < 45) { const low = clamp(1 - (up + Math.min(J.N[1], J.P[1]) - 12) / 22, 0, 1), p = at(J.N[0] - (J.P[0] - J.N[0]) * 0.25, J.N[2]), q = at(J.P[0] + (J.P[0] - J.N[0]) * 0.15, J.P[2]); pool((p[0] + q[0]) / 2, (p[1] + q[1]) / 2 + 1.5 * s, Math.hypot(p[0] - q[0], p[1] - q[1]) / 2 + 9 * s, 6.5 * s, 0.95 * low * low * al, Math.atan((p[1] - q[1]) / ((p[0] - q[0]) || 1))); } // the back that lies on the ground lets no light under it
    for (const k of ['L', 'R']) {
      const B = J['B' + k], d = J['fd' + k], u = J['fu' + k], n = J.B.foot * 0.72 + 4, h = Math.max(0, up + B[1] - 2.2), hl = Math.max(0, up + B[1] - 2.2 * u[1] - d[1] * n), hold = 1 - clamp(hl / 9, 0, 1), b = 3 + (n - 3) * (0.35 + 0.65 * hold); if (h > 22) continue;
      const p = at(B[0] + d[0] * 5, B[2] + d[2] * 5), q = at(B[0] - d[0] * b, B[2] - d[2] * b), cx = (p[0] + q[0]) / 2, cy = (p[1] + q[1]) / 2, L = Math.hypot(p[0] - q[0], p[1] - q[1]) / 2; let r = Math.atan2(p[1] - q[1], p[0] - q[0]); if (Math.abs(r) > 1.571) r -= Math.PI * Math.sign(r);
      const on = 1 - h / 22, tight = clamp(1 - h / 6, 0, 1); pool(cx, cy, L + 8 * s, 4.8 * s * (1 + h * 0.03), 0.6 * on * on * al, r); pool(cx, cy - 0.4 * s, L + 3.2 * s, 2.9 * s, 1.1 * tight * al, r); if (f.id === 'rin') { const c = clamp(1 - h / 4, 0, 1) * al; pool(cx + 1.2 * s, cy - 1.3 * s, L + 2.6 * s, 2.3 * s, 1.0 * c, r); pool(cx + 1.2 * s, cy - 1.5 * s, L + 1.2 * s, 1.6 * s, 1.0 * c, r); } // the dark line where rubber meets the ground
      // a hand or a knee set down on the ground presses the light away under it too
      for (const [q, w, lift] of [[J['H' + k], 7.5, 6.5], [J['K' + k], 9, 9]]) { const hq = up + q[1] - lift, on2 = clamp(1 - hq / 7, 0, 1); if (on2 > 0) { const e = at(q[0], q[2]); pool(e[0], e[1] - 0.6 * s, (w + 3.5) * s, 3.6 * s, 0.6 * on2 * al); pool(e[0], e[1] - 1.2 * s, w * s, 2.1 * s, 0.95 * on2 * on2 * al); } }
    }
  }

  function behind(S, i, toS, scale, alt) {
    const f = S.f[i], fr = R.fr[i], A = fr.a, ch = FIGHTERS[f.id]; const s = scale * A.sc; const [sx, sy] = toS(f.x + A.dx * f.face, f.y); const m = moveOf(f);
    if (A.smear.length && !R.lowFx) smear(A.smear, f.id, alt, toS, scale, f.st === 'atk' && m && m.tier > 1 ? 1 : 0.7);
    if (f.st !== 'atk' || !m) return;
    if (f.mv === 'fS' && f.id === 'ganji' && f.armor > 0) aura(sx, sy - 100 * s, 92 * s, '#ff7a1f', 0.45);
    if (f.mv === 'bS' && f.id === 'sayo' && f.mf >= m.parry[0] && f.mf <= m.parry[1]) halo(sx, sy - 88 * s, 62 * s, 100 * s, '#ff7ae6');
    if (f.mv === 'bS' && f.id === 'suzu' && f.mf >= m.st && f.mf < m.st + m.ac) halo(sx, sy - 85 * s, 95 * s, 95 * s, '#7ff6ff');
    if (f.mv === 'dS' && f.id === 'ganji' && f.mf === m.st && fr.qk !== R.frame) { fr.qk = R.frame; R.fx.push({ k: 'quake', x: f.x + f.face * 60, y: 0, life: 16, t: 0 }); if (!R.reduced) R.cam.shake = Math.max(R.cam.shake, 3); }
  }
  function drawOne(S, i, toS, scale) {
    const f = S.f[i], fr = R.fr[i], A = fr.a; const s = scale * A.sc; const [sx, sy] = toS(f.x + A.dx * f.face, f.y);
    if (f.id === 'suzu') drawDrone(f, sx, sy, s);
    ctx.globalAlpha = A.alpha; fr.stamp.put(ctx, sx, sy, s, f.face); ctx.globalAlpha = 1;
  }
  // the smear: a crescent through the last few positions of the striking limb, thick at the head and gone at the tail
  function smear(P, id, alt, toS, scale, k) {
    const n = P.length; if (n < 3) return; let len = 0; for (let i = 1; i < n; i++) len += Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]); if (len < 34) return;
    brush(ctx, P.map((q) => toS(q[0], q[1])), scale, k, id, alt, P[0][0] | 0);
  }
  function aura(x, y, r, col, a) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; glow(ctx, x, y, r * (1 + 0.05 * Math.sin(R.t * 30)), col, a); ctx.restore(); }
  function halo(x, y, rx, ry, col) { arcs(ctx, x, y, rx, ry, col, R.frame); }
  // Suzu's drone: a small moth-winged quadcopter that hangs behind her shoulder and swoops in front to fire
  function drawDrone(f, sx, sy, s) {
    const m = moveOf(f), d = R.drone; const casting = (f.st === 'atk' && m && (m.proj || f.mv === 'SU') && f.mf < m.st + m.ac + 8) || (R.superT > 0 && R.superBy === f.side); const low = f.st === 'atk' && (f.mv === 'S' || f.mv === 'dS');
    const tx = f.x + f.face * (casting ? 62 : -90), ty = f.y + (casting ? (f.mv === 'SU' ? 112 : f.mv === 'fS' ? 150 : low ? 84 : 92) : 156) + Math.sin(R.frame * 0.05) * 5; if (!d.init || Math.abs(d.x - tx) > 420) { d.x = tx; d.y = ty; d.init = 1; }
    if (d.f !== R.frame) { d.vx = (d.vx || 0) * 0.72 + (tx - d.x) * 0.075; d.vy = (d.vy || 0) * 0.72 + (ty - d.y) * 0.075; d.x += d.vx; d.y += d.vy; d.f = R.frame; }
    const x = sx + (d.x - f.x) * R.cam.scale, y = sy - (d.y - f.y) * R.cam.scale;
    ctx.save(); ctx.translate(x, y); ctx.rotate(clamp((d.vx || 0) * 0.03, -0.4, 0.4)); ctx.scale(s * f.face, s); ctx.globalCompositeOperation = 'lighter'; glow(ctx, 6, 0, 18, '#00f0ff', 0.35); ctx.globalCompositeOperation = 'source-over';
    drone(ctx, R.frame, d.cast > 0 ? 1 : 0, (R.stage && R.stage.lit && R.stage.lit.rim) || '#ffb35c');
    if (d.cast > 0) { ctx.globalCompositeOperation = 'lighter'; glow(ctx, 18, 0, 22, '#9ffcff', d.cast / 10); }
    ctx.restore();
  }
  function drawMines(S, toS, scale) {
    for (const p of S.proj) {
      if (p.kind !== 'mine') continue; const [x, y] = toS(p.x, 0); const armed = p.age >= p.def.arm; const blink = armed ? Math.sin(R.t * 18) > 0 : Math.sin(R.t * 6) > 0.6;
      ctx.save(); ctx.fillStyle = '#e8f1fa'; ctx.strokeStyle = '#0d0a14'; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(x, y - 4 * scale, 15 * scale, 6 * scale, 0, 0, 7); ctx.stroke(); ctx.fill(); ctx.fillStyle = '#2f6296'; ctx.beginPath(); ctx.ellipse(x, y - 2.5 * scale, 14 * scale, 4 * scale, 0, 0, Math.PI); ctx.fill();
      const col = armed ? '#ff3b5c' : '#00f0ff'; ctx.globalCompositeOperation = 'lighter'; if (blink) glow(ctx, x, y - 8 * scale, 22 * scale, col, 0.9); ctx.globalCompositeOperation = 'source-over'; ctx.fillStyle = blink ? col : '#2a3340'; ctx.beginPath(); ctx.arc(x, y - 8 * scale, 3.4 * scale, 0, 7); ctx.fill();
      if (armed) { ctx.globalAlpha = 0.9; ctx.strokeStyle = '#ff5a72'; ctx.lineWidth = 2; const q = 22; // a lit ring on the ground: this one bites
        ctx.beginPath(); ctx.ellipse(x, y - 1 * scale, q * scale, q * 0.24 * scale, 0, 0, 7); ctx.stroke(); }
      ctx.restore();
    }
  }
  function drawProjectiles(S, toS, scale) {
    for (const p of S.proj) {
      if (p.kind === 'mine') continue; const [x, y] = toS(p.x, p.y); const r = p.r * scale, sp = Math.hypot(p.vx, p.vy) || 1, ux = p.vx / sp, uy = -p.vy / sp; const big = p.kind === 'volley' ? 1.3 : 1;
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; for (let k = 1; k < 3; k++) glow(ctx, x - ux * r * k * 1.2, y - uy * r * k * 1.2, r * (1.3 - k * 0.3), '#1fb6cc', 0.3 - k * 0.08); glow(ctx, x, y, r * 2.2 * big, '#1fb6cc', 0.45);
      ctx.translate(x, y); ctx.rotate(Math.atan2(uy, ux)); ctx.globalCompositeOperation = 'source-over'; bolt(ctx, r * (big > 1 ? 1.15 : 1), p.age, big > 1 ? 1 : 0); ctx.restore();
    }
  }
  // the light stops at the near side of whoever it hits, it is never painted across them
  function beamEnd(S, f, m) { const d = S.f[1 - f.side], end = f.x + f.face * m.hit[2], gap = (d.x - f.x) * f.face; return gap > 40 && gap < m.hit[2] && d.y < 80 && d.st !== 'down' && d.st !== 'dead' ? d.x - f.face * FIGHTERS[d.id].hw * 0.9 : end; }
  function drawBeam(S, toS, scale) {
    for (const f of S.f) {
      if (f.st !== 'atk' || f.mv !== 'SU' || f.id !== 'suzu') continue; const m = moveOf(f); if (f.mf < m.st || f.mf >= m.st + m.ac) continue; const u = f.mf - m.st, open = Math.min(1, (u + 1) / 4) * Math.min(1, (m.ac - u) / 5);
      const [x0, y0] = toS(f.x + f.face * 66, f.y + 111), [x1] = toS(beamEnd(S, f, m), 0); const h = 24 * scale * open * (0.9 + 0.1 * Math.sin(R.frame * 2.1)); beam(ctx, x0, y0, x1, h, R.frame);
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; glow(ctx, x0, y0, h * 1.6, '#9ffcff', 0.7);
      ctx.restore();
    }
  }
  function drawFx(toS, scale, front) {
    ctx.save(); ctx.lineCap = 'round';
    for (const p of R.fx) {
      if ((p.k === 'mark' || p.k === 'shield' ? 1 : 0) !== front) continue;
      const [x, y] = toS(p.x, p.y), k = p.t / p.life; ctx.globalCompositeOperation = 'source-over';
      if (p.k === 'mark') { // a slit of light standing across the blow, wide for one drawing and then a hair
burst(ctx, x, y, p.r, p.t, p.life, p.dir, p.a, p.col, scale, p.n % 97);
      }
      else if (p.k === 'shield') { ctx.globalAlpha = 0.9 * (1 - k); ctx.strokeStyle = '#d6f6ff'; ctx.lineWidth = 2.6 * (1 - k) + 0.8; const r = p.r * scale * (0.9 + k * 0.25), a0 = p.dir > 0 ? Math.PI : 0; ctx.beginPath(); ctx.arc(x + p.dir * r * 0.75, y, r, a0 - 0.9, a0 + 0.9); ctx.stroke(); }
      else if (p.k === 'dust') { ctx.globalAlpha = 0.34 * (1 - k); ctx.fillStyle = '#d9cfe2'; const r = p.r * scale * (0.6 + k * 0.8); ctx.beginPath(); ctx.ellipse(x, y, r * 1.3, r * 0.7, 0, 0, 7); ctx.fill(); }
      else if (p.k === 'quake') { ctx.globalAlpha = 0.8 * (1 - k); ctx.strokeStyle = p.col || '#ffe2b8'; ctx.lineWidth = 2.4 * (1 - k) + 0.8; const len = 100 * scale * (0.2 + k); ctx.beginPath(); ctx.ellipse(x, y + 2, len, len * 0.12, 0, 0, 7); ctx.stroke(); }
    }
    ctx.restore();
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
  // super freeze: the street goes dark behind the two of them, nothing else
  function superBack(S, W, H, toS) {
    const k = 60 - R.superT, f = S.f[R.superBy], ch = FIGHTERS[f.id]; const a = Math.min(1, k / 7) * Math.min(1, R.superT / 7); const [x, y] = toS(f.x, 95); ctx.save(); ctx.globalAlpha = a * 0.8; ctx.fillStyle = '#0b0614'; ctx.fillRect(0, 0, W, H); ctx.globalAlpha = a * 0.5; glow(ctx, x, y, H * 0.6, (R.superBy === 1 && S.f[0].id === S.f[1].id && sideColor(f.id, true)) || ch.color, 0.7); ctx.restore();
  }
  // the cut: whoever calls the super, larger than life. Beside the two of them on a wide screen, in the sky above them on a phone held upright
  function superSplash(ctx, S, W, H) {
    const k = 60 - R.superT, f = S.f[R.superBy]; if (!f) return; const ch = FIGHTERS[f.id], twin = R.superBy === 1 && S.f[0].id === S.f[1].id, hue = quiet((twin && sideColor(f.id, true)) || ch.color), touchL = thumbs(R), B = cutBox(W, H, R.portrait, touchL);
    const first = !R.cut; if (first) R.cut = { left: R.portrait ? R.superBy === 0 : roomLeft(S, f, W, touchL) }; const left = R.cut.left, d = left ? 1 : -1, pic = cutOf(R, f.id, twin, first, left); // a sharper picture waits for the next time: nothing changes while it is on the screen
    const inT = 1 - Math.pow(1 - clamp(k / 10, 0, 1), 3), out = R.superT < 9 ? R.superT / 9 : 1, go = R.reduced ? 0 : k, [pw, ph] = B.pic, sl = R.portrait ? 0 : W * 0.035;
    ctx.save(); ctx.globalAlpha = out; if (!left) { ctx.translate(W, 0); ctx.scale(-1, 1); } if (!R.reduced) ctx.translate((inT - 1) * (R.portrait ? W : B.w * 1.3) - (1 - out) * 40, 0); // from here on it stands at the left and looks to the right
    const band = (o) => { ctx.beginPath(); if (R.portrait) { ctx.moveTo(-60, B.y + 8 - o); ctx.lineTo(W + 60, B.y - 6 - o); ctx.lineTo(W + 60, B.y + B.h - 8 + o); ctx.lineTo(-60, B.y + B.h + 6 + o); } else if (touchL) { const u = Math.min(o, 3); ctx.moveTo(-60, B.y - u); ctx.lineTo(B.w + sl + o, B.y - u); ctx.lineTo(B.w - sl + o, B.y + B.h + u); ctx.lineTo(-60, B.y + B.h + u); } else { ctx.moveTo(-60, -9); ctx.lineTo(B.w + sl + o, -9); ctx.lineTo(B.w - sl + o, H + 9); ctx.lineTo(-60, H + 9); } ctx.closePath(); };
    if (!R.portrait) { band(16); ctx.fillStyle = mixc(hue, '#110e19', 0.45); ctx.fill(); } band(R.portrait ? 3 : 7); ctx.fillStyle = mixc(hue, '#f3e9d6', 0.35); ctx.fill(); band(0); ctx.clip();
    ctx.save(); ctx.translate(-60, B.y); backdrop(ctx, (R.portrait ? W : B.w + sl) + 120, B.h, f.id, twin, touchL ? 'cuts' : 'cut', R.reduced ? 0 : 8 - go * 0.3); ctx.restore(); ctx.save(); ctx.globalAlpha = out * 0.5; ctx.globalCompositeOperation = 'screen'; ctx.translate(-60, 0); rush(ctx, (R.portrait ? W : B.w + sl) + 120, B.y, B.h, hue, go); ctx.restore();
    if (touchL) { const q = ctx.createLinearGradient(B.w * 0.36, 0, B.w, 0); q.addColorStop(0, 'rgba(12,9,18,0)'); q.addColorStop(0.4, 'rgba(12,9,18,0.55)'); q.addColorStop(1, 'rgba(12,9,18,0.7)'); ctx.fillStyle = q; ctx.fillRect(B.w * 0.36, B.y, W, B.h); }
    if (R.portrait) { const q = ctx.createLinearGradient(W * 0.4, 0, W, 0); q.addColorStop(0, 'rgba(12,9,18,0)'); q.addColorStop(0.35, 'rgba(12,9,18,0.5)'); q.addColorStop(1, 'rgba(12,9,18,0.62)'); ctx.fillStyle = q; ctx.fillRect(W * 0.4, B.y - 60, W, B.h + 120); } // quiet behind the words
    const px = (R.portrait ? W * 0.27 : B.w * 0.5) - pw / 2 + go * 0.16 - (R.reduced ? 0 : (1 - inT) * 60); if (pic && pic.lay) { const z = 1.05 + go * 0.0006, x = (R.portrait ? 0 : B.w * 0.5 - pw / 2) - pw * (z - 1) * 0.6 - (R.reduced ? 0 : (1 - inT) * 60), q = R.reduced ? null : stir(pic, R.t + 0.001), y = B.y - ph * (z - 1) * 0.3; ctx.save(); ctx.translate(x, y); if (!left) { ctx.translate(pw * z, 0); ctx.scale(-1, 1); } if (q) ctx.drawImage(q, 0, q.height - pic.height, pic.width, pic.height, 0, 0, pw * z, ph * z); else ctx.drawImage(pic, 0, 0, pw * z, ph * z); ctx.restore(); } /* a finished picture is never turned round: the other side has one of its own */ else if (pic) { const z = touchL ? 1.07 : 1; ctx.drawImage(pic, px - (z - 1) * pw, B.y, pw * z, ph * z); }
    if (!R.portrait && !touchL) { const y = H * 0.56, q = ctx.createLinearGradient(0, y, 0, H * 0.86); q.addColorStop(0, 'rgba(12,9,18,0)'); q.addColorStop(1, 'rgba(12,9,18,0.82)'); ctx.fillStyle = q; ctx.fillRect(-60, y, W, H - y); }
    ctx.restore();
    // the name of the move, and whose it is
    const big = Math.max(1, Math.min(W / 1536, H / 820, 1.75)), room = R.portrait ? W * 0.5 - 14 : B.w * (touchL ? 0.43 : 0.84), nm = ch.moves.SU.name.toUpperCase(), y = R.portrait ? B.y + B.h * 0.47 : touchL ? B.y + B.h * 0.45 : H * 0.8, slide = R.reduced ? 0 : (1 - inT) * 90 * d, tx = (R.portrait ? W * 0.5 : touchL ? (left ? B.w * 0.53 : W - B.w * 0.93) : left ? Math.max(W * 0.03, R.edge.l) : W - Math.max(W * 0.03, R.edge.r)) - slide; let sz = R.portrait ? Math.min(B.h * 0.24, 46) : touchL ? B.h * 0.29 : Math.min(H * 0.13, 88 * big); const F = () => { ctx.font = `700 ${sz}px Rajdhani, sans-serif`; };
    ctx.save(); ctx.globalAlpha = out * inT; ctx.textAlign = left || touchL ? 'left' : 'right'; ctx.textBaseline = 'middle'; F(); let L = [nm]; if (ctx.measureText(nm).width > room * 1.15 && nm.includes(' ')) { const w = nm.split(' '), c = Math.ceil(w.length / 2); L = [w.slice(0, c).join(' '), w.slice(c).join(' ')]; } const wide = Math.max(...L.map((t) => ctx.measureText(t).width)); if (wide > room) { sz *= room / wide; F(); }
    const y0 = y - (L.length - 1) * sz * 0.46; L.forEach((t, i) => { ctx.fillStyle = 'rgba(12,9,18,0.8)'; ctx.fillText(t, tx + 2, y0 + i * sz * 0.92 + 3); ctx.fillStyle = '#f7efe0'; ctx.fillText(t, tx, y0 + i * sz * 0.92); }); let ss = Math.max(13, Math.min(sz * 0.34, 22 * big)); const SF = () => { ctx.font = `700 ${ss}px Rajdhani, "Noto Sans JP", sans-serif`; }; SF(); if (touchL) { const has = ctx.measureText(ch.full + '  ' + ch.jp).width, may = B.w * 0.36; if (has > may) { ss *= may / has; SF(); } } ctx.fillStyle = mixc(hue, '#f7efe0', 0.5); ctx.fillText(ch.full + '  ' + ch.jp, tx, R.portrait ? y0 - sz * 0.5 - ss * 0.7 : y0 + (L.length - 1) * sz * 0.92 + sz * 0.5 + ss * 0.85); ctx.restore();
  }
  function roomLeft(S, f, W, touchL) { // the panel stands behind whoever calls it, unless the camera has left more room on the other side
    const o = S.f[1 - R.superBy], s = R.cam.base * (touchL ? 1.06 : 1.2), half = Math.min(W / s, STAGE_R - STAGE_L) / 2, cx = clamp(f.x + f.face * 24, STAGE_L + half - 24, STAGE_R - half + 24), at = (x) => (x - cx) * s + W / 2, m = 55 * s, L = Math.min(at(f.x), at(o.x)) - m, Q = W - Math.max(at(f.x), at(o.x)) - m, back = f.face > 0; return back ? L > W * 0.24 || L >= Q : !(Q > W * 0.24 || Q >= L);
  }
  return R;
}
