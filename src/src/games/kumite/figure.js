// NEON KUMITE · one figure, finished. Puts together the sculpted body (media/kumite/<id>.json), the pose, the loose cloth and hair, and the face, has them
// painted (cel.js), and keeps the result as a stamp: the body, its reflection, after-images and flashes are all put down from that one drawing.
import { paint, unpack, makeSoup, cel } from './cel.js';
import { makeRig, poseRig } from './rig.js';
import { makeCloth as mk, stepCloth as sc, DRESS } from './cloth.js';
import { FACES, makeFace, drawFace } from './face.js';
import { LOOKS, lookOf, COLOR } from './looks.js';
import * as flat from './flat.js';
export { FACES };
const HAND = ['open', 'fist', 'blade', 'claw', 'blade', 'grab'];
export const sideColor = (id, alt) => (alt ? COLOR[id] : null);

// ---------------------------------------------------------------- the packs
const PACK = {}, WAIT = {}, FAIL = {}; let onReady = [];
export const ready = (id) => !!PACK[id];
export function whenReady(f) { onReady.push(f); return () => { onReady = onReady.filter((q) => q !== f); }; }
export function load(id) { if (!LOOKS[id] || !LOOKS[id].mats) return Promise.resolve(null); return WAIT[id] || (WAIT[id] = fetch(`media/kumite/${id}.json?v=3`).then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); }).then((J) => { const D = unpack(J); D.H = J.H; D.body = Object.keys(D.at).filter((k) => !k.startsWith('h:')); PACK[id] = D; onReady.forEach((f) => f(id)); return D; }).catch((e) => { console.warn('kumite', id, e); FAIL[id] = 1; setTimeout(() => { delete WAIT[id]; }, 4000); onReady.forEach((f) => f(id)); return null; })); }

// ---------------------------------------------------------------- cloth keeps its own rig so it can be stepped without drawing
export function makeCloth(id) { return { id, k: mk(id), rig: makeRig(id), old: flat.makeCloth(id) }; }
export function stepCloth(K, J, fx, fy, face, s, wind = 0) { if (!PACK[K.id] || !cel()) flat.stepCloth(K.old, J, fx, fy, face, s, wind); if (!LOOKS[K.id]) return; poseRig(K.rig, J); sc(K.k, K.rig, J, fx, fy, face, s, wind); }
export const clothLocal = (K, fx, fy, face, s) => (PACK[K.id] && cel() ? K.k : flat.clothLocal(K.old, fx, fy, face, s));

const soup = makeSoup(6000, 32000);
// J: solved skeleton · k: pixels a unit · opt: { hands, face, look, cloth, alt, rim, rimDir, key, amb, line, mirror }
function figure(J, k, w, h, ox, oy, rig, face, opt) {
  const id = J.id, D = PACK[id], L = lookOf(id, opt.alt), hands = opt.hands || [1, 1]; poseRig(rig, J, [hands[1], hands[0]]); soup.clear(); if (opt.cloth && DRESS[id]) DRESS[id](soup, opt.cloth, rig, J);
  const f3 = rig.R[4]; const look = opt.look == null ? Math.max(-1, Math.min(1, (0.95 - f3[2]) * 0.0 + (f3[8] > -0.2 ? (0.9 - Math.abs(f3[2])) * 0.9 : 0))) : opt.look; drawFace(face, opt.face || FACES.idle, L.face, look, [L.mats[0].c, L.mats[0].s]);
  const H = D.H, key = opt.key || [0.48, 0.88]; const parts = [...D.body, 'h:' + HAND[hands[0]] + 'L', 'h:' + HAND[hands[1]] + 'R'];
  return paint({ w, h, k, ox, oy, data: D, id, bones: rig.m, parts, soup, look: L, face, head: [H[0], H[1], H[3], H[2] + H[3] * 0.35], key: key.length > 2 ? key : [key[0], key[1], 0.55], rimDir: opt.rimDir, rim: opt.rim, rimK: opt.rimK, amb: opt.amb, lit: opt.lit, bounce: opt.bounce, tone: opt.tone, line: opt.line || Math.max(0.62, 1.7 / k), hair: 0.12, mid: [J.P[0], J.P[1] + 8, 0] });
}
export const painted = (id) => !!(PACK[id] && cel());
const ASK = {}; export const coming = (id) => { if (!LOOKS[id] || PACK[id] || FAIL[id] || !cel()) return false; if (!ASK[id]) ASK[id] = performance.now(); return performance.now() - ASK[id] < 5000; }; // on a very slow line the plain figure stands in until then
 // the drawing is on its way: wait for it rather than show another
// draws with whatever transform the canvas has now (menus, end pictures)
export function drawFigure(g, J, opt) { if (coming(J.id)) { load(J.id); return; } if (!painted(J.id)) { flat.drawFigure(g, J, opt); return; } const t = g.getTransform(); g.save(); g.setTransform(1, 0, 0, 1, 0, 0); drawStill(g, J, t.a, g.canvas.width, g.canvas.height, t.e, t.f, opt); g.restore(); }

export function makeStamp() {
  const c = document.createElement('canvas'), g = c.getContext('2d'); const t = document.createElement('canvas'), tg = t.getContext('2d'); let rig = null; const near = [makeFace(256), null]; const old = flat.makeStamp();
  const S = { c, w: 0, h: 0, ox: 0, oy: 0, k: 1 };
  S.render = (J, k, opt) => { // k: canvas pixels per unit. The figure is drawn facing right; the caller mirrors the stamp
    if (!painted(J.id)) { load(J.id); if (coming(J.id)) { S.w = S.h = 0; return null; } const r = old.render(J, k, opt); for (const n of ['w', 'h', 'ox', 'oy', 'k', 'c']) S[n] = old[n]; return r; }
    S.c = c; const x0 = -150, x1 = 175, y0 = -40, y1 = 262, w = Math.ceil((x1 - x0) * k), h = Math.ceil((y1 - y0) * k); if (c.width < w || c.height < h) { c.width = w; c.height = h; } else g.clearRect(0, 0, c.width, c.height); S.w = w; S.h = h; S.k = k; S.ox = -x0 * k; S.oy = y1 * k; if (!rig || rig.id !== J.id) rig = makeRig(J.id);
    const p = figure(J, k, w, h, S.ox, S.oy, rig, k > 5 ? near[1] || (near[1] = makeFace(512)) : near[0], opt); if (p) g.drawImage(p, 0, 0, w, h, 0, 0, w, h); return p; };
  S.tint = (col) => { const s = S.c; if (t.width !== s.width || t.height !== s.height) { t.width = s.width; t.height = s.height; } tg.globalCompositeOperation = 'copy'; tg.drawImage(s, 0, 0); tg.globalCompositeOperation = 'source-in'; tg.fillStyle = col; tg.fillRect(0, 0, t.width, t.height); return t; };
  S.put = (ctx, sx, sy, s, fc, img = S.c, flipY = 1) => { if (!S.w) return; ctx.save(); ctx.translate(sx, sy); ctx.scale((fc * s) / S.k, (flipY * s) / S.k); ctx.drawImage(img, 0, 0, S.w, S.h, -S.ox, -S.oy, S.w, S.h); ctx.restore(); };
  return S;
}
// a still for cards and end pictures: draws the figure into g so that root (0,0) lies at (ox, oy), k pixels a unit
const bigFace = {}; export function drawStill(g, J, k, w, h, ox, oy, opt) { if (!painted(J.id)) return false; const f = bigFace[J.id] || (bigFace[J.id] = makeFace(512)); const p = figure(J, k, w, h, ox, oy, makeRig(J.id), f, opt); if (p) g.drawImage(p, 0, 0, w, h, 0, 0, w, h); return !!p; }
