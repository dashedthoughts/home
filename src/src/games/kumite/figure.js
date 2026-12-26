// NEON KUMITE · one figure, finished. Puts together the body (media/kumite/<id>.fig and its pictures), the pose, the loose cloth and hair and the expression, has them
// lit (pbr.js), and keeps the result as a stamp: the body, its reflection, after-images and flashes are all put down from that one drawing.
import { gpu, paint, openFig, loadPics, loadHair, makeLoose, warm, whenSharper, STAT, MORPHS, KIT } from './pbr.js';
import { openPhoto, photoPics, photoTail, shoulders, soles, stretch, warmPhoto } from './photo.js';
import { makeRig, poseRig } from './rig.js';
import { BONE } from './skel.js';
import { makeCloth as mk, stepCloth as sc, fitCloth, dress } from './cloth.js';
import { FACES } from './face.js';
import { LOOKS, COLOR } from './looks.js';
import { look4 } from './looks4.js';
import * as flat from './flat.js';
export { FACES, STAT };
const HAND = ['open', 'fist', 'blade', 'claw', 'blade', 'grab'];
export const sideColor = (id, alt) => (alt ? COLOR[id] : null);

// ---------------------------------------------------------------- the files
const PACK = {}, WAIT = {}, FAIL = {}; let onReady = []; const tell = (id) => onReady.forEach((f) => f(id)); whenSharper(tell); // the large pictures arrived: whoever stands still is drawn again
export const ready = (id) => !!PACK[id];
export function whenReady(f) { onReady.push(f); return () => { onReady = onReady.filter((q) => q !== f); }; }
const PHOTO = { rin: 1 }; // fighters made of pictures (photo.js)
const fig = (id) => fetch(`media/kumite/${id}.fig?v=4`).then((r) => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); }).then(openFig);
export function load(id) {
  if (!LOOKS[id] || !gpu()) return Promise.resolve(null); if (WAIT[id]) return WAIT[id];
  return (WAIT[id] = Promise.all(PHOTO[id] ? [openPhoto(id), photoPics(id, KIT, tell), warmPhoto(KIT), warm()] : [fig(id), loadPics(id), loadHair(), warm()]).then(([D]) => { PACK[id] = D; FAIL[id] = 0; tell(id); return D; }).catch((e) => { console.warn('kumite', id, e); FAIL[id] = 1; setTimeout(() => { delete WAIT[id]; }, 4000); tell(id); return null; }));
}
export const painted = (id) => !!(PACK[id] && gpu());
const ASK = {}; export const coming = (id) => { if (!LOOKS[id] || PACK[id] || FAIL[id] || !gpu()) return false; if (!ASK[id]) ASK[id] = performance.now(); return performance.now() - ASK[id] < 5000; }; // on a very slow line the plain figure stands in until then

// ---------------------------------------------------------------- cloth keeps its own rig so it can be stepped without drawing
export function makeCloth(id) { const K = { id, k: mk(id), rig: makeRig(id), old: flat.makeCloth(id) }; if (PACK[id]) fitCloth(K.k, PACK[id]); return K; }
export function stepCloth(K, J, fx, fy, face, s, wind = 0) { const D = painted(K.id) && PACK[K.id]; if (!D) flat.stepCloth(K.old, J, fx, fy, face, s, wind); if (!LOOKS[K.id]) return; if (D && K.k.fit !== D) fitCloth(K.k, D); poseRig(K.rig, D && D.photo ? shoulders(J) : J); if (D && D.photo) settle(K.rig, J, D, 0); sc(K.k, K.rig, J, fx, fy, face, s, wind); }
export const clothLocal = (K, fx, fy, face, s) => (painted(K.id) ? K.k : flat.clothLocal(K.old, fx, fy, face, s));

// ---------------------------------------------------------------- the face: from what the drawing calls for (FACES) to the eight movements a head can make
const c01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
function mimic(o, F, lid) { const e = F.eye * lid, br = F.brow || 0, cu = F.curve || 0, m = F.mouth || 0; o[0] = c01((0.94 - e) / 0.94); o[1] = c01((e - 1) / 0.15) * 0.7; o[2] = c01((br - 0.18) / 0.77) * 0.85; o[3] = c01(-br / 0.9) * 0.8; o[4] = c01(cu) * 0.72; o[5] = c01(F.teeth === 2 ? m * 0.35 : m * 0.86); o[6] = F.teeth === 2 ? 0.75 : F.teeth === 1 ? c01(br) * 0.45 : 0; o[7] = c01(-cu) * 0.8; return o; }
const goal = new Float32Array(8);
export function makeMimic() { return { w: new Float32Array(MORPHS.length), t: 0, next: 0, id: '', busy: true }; }
function act(M, id, F, still) { // eased from drawing to drawing, and a blink of its own every few seconds
  const now = performance.now(); if (still || M.id !== id || now - M.t > 400) { mimic(M.w, F, 1); M.id = id; M.t = now; if (!M.next || still) M.next = now + 1500 + Math.random() * 2500; return M.w; }
  let lid = 1; if (now > M.next) { const q = (now - M.next) / 150; if (q >= 1) M.next = now + (Math.random() < 0.15 ? 180 : 2200 + Math.random() * 3600); else lid = Math.abs(q * 2 - 0.8) < 0.5 ? 0.02 : 0.5; }
  mimic(goal, F, F.eye > 0.55 ? lid : 1); const k = 1 - Math.exp(-(now - M.t) / 42), kl = 1 - Math.exp(-(now - M.t) / 16); M.t = now; let far = 0; for (let i = 0; i < 8; i++) { M.w[i] += (goal[i] - M.w[i]) * (i === 0 ? kl : k); far = Math.max(far, Math.abs(goal[i] - M.w[i])); } M.busy = far > 0.004; return M.w;
}
// the eyes go to the opponent, or to whoever is watching when the face is turned to the front
const gz = [0, 0]; function gaze(R, look) { const cl = (v, a) => (v < -a ? -a : v > a ? a : v); if (look != null) { gz[0] = cl(look, 1) * 0.42; gz[1] = 0; return gz; } let q = (R[8] - 0.5) / 0.35; q = q < 0 ? 0 : q > 1 ? 1 : q * q * (3 - 2 * q); const x = 1 - q, y = 0.12 * q, z = 0.1 + 0.9 * q; const lx = R[0] * x + R[3] * y + R[6] * z, ly = R[1] * x + R[4] * y + R[7] * z, lz = R[2] * x + R[5] * y + R[8] * z; gz[0] = cl(Math.atan2(lx, Math.max(lz, 0.05)), 0.4); gz[1] = cl(Math.asin(cl(ly / (Math.hypot(lx, ly, lz) || 1), 1)), 0.2); return gz; }

// ---------------------------------------------------------------- one drawing
const loose = makeLoose(), box = new Float32Array(4), hd = [1, 1], names = ['fist', 'fist'], O = {}; const REACH = { H: 30, N: 24, P: 24, W: 24, HL: 22, HR: 22, BL: 18, BR: 18 }, JN = ['P', 'W', 'N', 'H', 'SR', 'ER', 'HR', 'SL', 'EL', 'HL', 'KL', 'AL', 'BL', 'KR', 'AR', 'BR'];
const grow = (x, y, z, r) => { let sx = x, sy = y - z * 0.17; sy += (sy - 96) * z * 0.0021; sx += sx * z * 0.0021; r *= 1 + Math.max(0, z) * 0.0021; if (sx - r < box[0]) box[0] = sx - r; if (sy - r < box[1]) box[1] = sy - r; if (sx + r > box[2]) box[2] = sx + r; if (sy + r > box[3]) box[3] = sy + r; };
// J: solved skeleton · k: pixels a unit · opt: { hands, face, look, cloth, alt, rim, rimDir, key, amb, lit, bounce, tone, detail (0 = plain and quick), edge (a fine dark edge, 0..1) }
function figure(J, k, w, h, ox, oy, rig, W, owner, opt) {
  const id = J.id, D = PACK[id], L = look4(id, opt.alt), hands = opt.hands || hd; poseRig(rig, D.photo ? shoulders(J) : J, [hands[1], hands[0]]); if (D.photo) settle(rig, J, D, opt.breath || 0); loose.clear(); box[0] = box[1] = 1e4; box[2] = box[3] = -1e4; for (const n of JN) { const q = J[n]; grow(q[0], q[1], q[2], REACH[n] || 16); }
  const K = opt.cloth && opt.cloth.S ? opt.cloth : null; if (K && K.S.length) { if (D.photo) photoTail(loose, K, D, rig.m); else dress(loose, K, rig, J, D, L.colors); for (const s of K.S) if (s.on && !s.off) for (let i = 0; i < s.n * 3; i += 3) grow(s.L[i], s.L[i + 1], s.L[i + 2], 9); }
  names[0] = HAND[hands[0]]; names[1] = HAND[hands[1]]; O.D = D; O.w = w; O.h = h; O.k = k; O.ox = ox; O.oy = oy; O.bones = rig.m; O.hands = names; O.loose = loose; O.look = D.photo ? { ...L, glow: 0 } : L; O.alt = !!opt.alt; O.face = W; O.owner = owner; O.gaze = gaze(rig.R[4], opt.look); O.key = opt.key || KEY; O.rim = opt.rim; O.rim2 = opt.rimB; O.rimDir = opt.rimDir; O.rimK = opt.rimK; O.amb = opt.amb; O.lit = opt.lit; O.bounce = opt.bounce; O.edge = D.photo ? (opt.edge == null ? 0.3 : opt.edge) : opt.edge; O.low = opt.detail === 0; O.box = box; return paint(O);
}
const KEY = [0.48, 0.88];
// how far the soles of a pictured body hang above its floor (they were cut a little short): the whole figure is let down by that much while she stands
const gap = (D) => { if (D.gap != null) return D.gap; const v = D.verts, V = new DataView(v.buffer, v.byteOffset, v.byteLength), feet = new Set([BONE.ftL, BONE.ftR, BONE.toL, BONE.toR]); let y = 9; for (let o = 0; o < v.byteLength; o += 28) if (feet.has(v[o + 16]) && v[o + 20] > 150) y = Math.min(y, V.getInt16(o + 2, true) / 128); return (D.gap = Math.max(0, Math.min(5, y)) + 1.7); }; // and a little more: the cut edge lies inside its sheet
function settle(rig, J, D, breath) { stretch(rig); soles(rig); const m = rig.m, up = Math.max(0, Math.min(1, (J.N[1] - 34) / 40)), g = gap(D) * up; for (let i = 7; i < m.length; i += 12) m[i] -= g;
  if (breath) { for (let o = BONE.C * 12, r = 0; r < 3; r++, o += 4) { m[o] *= 1 + 0.014 * breath; m[o + 2] *= 1 + 0.03 * breath; } for (const q of ['shR', 'shL', 'uaR', 'uaL']) m[BONE[q] * 12 + 7] += 0.55 * breath; } } // the ribs widen, the shoulders ride up
// draws with whatever transform the canvas has now (menus, end pictures)
export function drawFigure(g, J, opt) { if (coming(J.id)) { load(J.id); return; } if (!painted(J.id)) { flat.drawFigure(g, J, opt); return; } const t = g.getTransform(); g.save(); g.setTransform(1, 0, 0, 1, 0, 0); drawStill(g, J, t.a, g.canvas.width, g.canvas.height, t.e, t.f, opt); g.restore(); }

// the pixels a drawing can have touched (pbr.js paints no further than this box): x, y, width, height, a little to spare
function covered(w, h, k, ox, oy, r) { const x = Math.max(0, Math.floor(ox + box[0] * k) - 8), y = Math.max(0, Math.floor(oy - box[3] * k) - 8); r[0] = x; r[1] = y; r[2] = Math.min(w, Math.ceil(ox + box[2] * k) + 8) - x; r[3] = Math.min(h, Math.ceil(oy - box[1] * k) + 8) - y; return r[2] > 0 && r[3] > 0; }
export function makeStamp() {
  const c = document.createElement('canvas'), g = c.getContext('2d'); let rig = null; const M = makeMimic(), old = flat.makeStamp();
  const S = { c, w: 0, h: 0, ox: 0, oy: 0, k: 1, r: null }, part = [0, 0, 0, 0], all = [0, 0, 0, 0]; // r: the part of the stamp the body covers. Only that is copied and put down: the rest is empty, and it is two thirds of the sheet
  S.still = () => !!S.r && !M.busy && performance.now() < M.next; // nothing in the face is moving: with the fight stopped, the last drawing is this one
  S.render = (J, k, opt) => { // k: canvas pixels per unit. The figure is drawn facing right; the caller mirrors the stamp
    if (!painted(J.id)) { load(J.id); if (coming(J.id)) { S.w = S.h = 0; return null; } const r = old.render(J, k, opt); for (const n of ['w', 'h', 'ox', 'oy', 'k', 'c']) S[n] = old[n]; all[2] = S.w; all[3] = S.h; return r; }
    S.c = c; const x0 = -150, x1 = 175, y0 = -40, y1 = 262, w = Math.ceil((x1 - x0) * k), h = Math.ceil((y1 - y0) * k); if (c.width < w || c.height < h) { c.width = w; c.height = h; } else if (S.r) g.clearRect(S.r[0], S.r[1], S.r[2], S.r[3]); S.w = w; S.h = h; S.k = k; S.ox = -x0 * k; S.oy = y1 * k; if (!rig || rig.id !== J.id) rig = makeRig(J.id);
    const p = figure(J, k, w, h, S.ox, S.oy, rig, act(M, J.id, opt.face || FACES.idle, false), S, opt); const r = part, b = covered(w, h, k, S.ox, S.oy, r); S.r = p && b ? r : null; if (S.r) g.drawImage(p, r[0], r[1], r[2], r[3], r[0], r[1], r[2], r[3]); return p; };
  S.put = (ctx, sx, sy, s, fc, img = S.c, flipY = 1) => { if (!S.w) return; ctx.save(); ctx.translate(sx, sy); ctx.scale((fc * s) / S.k, (flipY * s) / S.k); const q = S.c === c ? S.r : all; if (q) ctx.drawImage(img, q[0], q[1], q[2], q[3], q[0] - S.ox, q[1] - S.oy, q[2], q[3]); ctx.restore(); };
  return S;
}
// a still for cards and end pictures: draws the figure into g so that root (0,0) lies at (ox, oy), k pixels a unit
const stillM = makeMimic(); export function drawStill(g, J, k, w, h, ox, oy, opt = {}) { if (!painted(J.id)) return false; const p = figure(J, k, w, h, ox, oy, makeRig(J.id), act(stillM, J.id, opt.face || FACES.idle, true), 'still', opt); if (p) g.drawImage(p, 0, 0, w, h, 0, 0, w, h); return !!p; }
