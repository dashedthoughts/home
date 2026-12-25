// NEON KUMITE · the people outside the fight: roster cards, the big picture beside them, versus, story and result, and the cut of a super.
// The same figures that fight, posed, lit and framed here, each picture painted once and kept. Where the graphics card cannot do them, the drawn portraits (portraits/) are fetched instead.
import { drawStill, makeCloth, stepCloth, clothLocal, FACES, load, ready, painted, whenReady } from './figure.js';
import { gpu } from './pbr.js';
import { stillPose } from './anim.js';
import { solve, CI } from './skel.js';
import { mixc } from './cards.js';

// ---------------------------------------------------------------- how each of them stands. On top of the menu poses in clips.js; F: the face
const SHOT = {
  rin: { // quick, a grin, weight on one leg
    bust: { cyaw: 48, hyaw: 20, hrol: -7, hpit: 2, lean: 7, lx: 10, ly: -46, lz: 16, rx: -4, ry: -48, rz: 20, F: 'smirk' },
    vs: { cyaw: 40, hyaw: 24, hrol: -6, lean: 10, lx: 24, ly: -12, lz: 14, rx: 12, ry: -16, rz: 28, re: 34, H: [1, 1], F: 'smirk' },
    win: { cyaw: 30, hyaw: 18, hrol: -8, lean: 2, lx: 16, ly: 0, lz: 24, le: 30, rx: -22, ry: -40, rz: 8, re: 60, H: [1, 1], F: 'win' },
    stand: { hx: -2, hy: 97, pyaw: 34, plean: -2, cyaw: 28, hyaw: 20, hrol: -6, lean: 2, lx: 25, ly: -8, lz: 9, le: 30, rx: -16, ry: -43, rz: 8, re: 64, ax: 15, az: -4, aw: 30, bx: -14, bz: 6, bp: 0, bw: 64, H: [1, 1], F: 'smirk' },
    cut: { cyaw: 54, hyaw: 26, hpit: 8, hrol: -9, lean: 18, lx: 24, ly: -22, lz: 22, rx: 8, ry: -15, rz: 34, re: 46, H: [1, 1], F: 'focus' } },
  ganji: { // square to the front, in no hurry
    bust: { cyaw: 22, hyaw: 26, hpit: 5, lean: 3, lx: 16, ly: -48, lz: 10, rx: -10, ry: -50, rz: 14, H: [1, 1], F: 'idle' },
    vs: { cyaw: 28, hyaw: 24, hpit: 5, lean: 7, lx: 24, ly: -32, lz: 18, le: 40, rx: 4, ry: -26, rz: 32, re: 60, H: [1, 1], F: 'idle' },
    win: { cyaw: 18, hyaw: 20, hpit: -2, lean: -2, lx: 10, ly: -30, lz: 26, le: 66, rx: -2, ry: -26, rz: 30, re: 66, H: [1, 1], F: 'win' },
    stand: { hy: 97, pyaw: 22, cyaw: 16, hyaw: 22, lean: 1, lx: 11, ly: -40, lz: 24, le: 62, rx: -6, ry: -37, rz: 28, re: 60, ax: 17, az: -5, aw: 32, bx: -17, bz: 6, bw: 66, H: [1, 1], F: 'idle' },
    cut: { cyaw: 36, hyaw: 26, hpit: 10, lean: 14, lx: 26, ly: -34, lz: 16, rx: 16, ry: -20, rz: 38, re: 50, H: [1, 1], F: 'focus' } },
  suzu: { // upright and cool, a hand to the headset
    bust: { cyaw: 34, hyaw: 20, hrol: 5, hpit: -3, lean: -3, lx: 12, ly: -48, rx: -10, ry: -48, rz: 14, H: [0, 0], F: 'calm' },
    vs: { cyaw: 36, hyaw: 24, hrol: 4, lean: 1, lx: 26, ly: -30, lz: 14, le: 20, rx: -16, ry: -40, rz: 14, re: 60, H: [4, 1], F: 'calm' },
    win: { cyaw: 26, hyaw: 22, hrol: 6, lean: -4, lx: -2, ly: -27, lz: 20, le: 58, rx: 6, ry: -24, rz: 26, re: 58, H: [0, 0], F: 'win' },
    stand: { hy: 105, pyaw: 34, cyaw: 24, hyaw: 20, lean: -2, lx: 16, ly: -48, lz: 8, le: 6, rx: -17, ry: -46, rz: 8, re: 56, ax: 13, az: -4, aw: 26, bx: -11, bz: 6, bw: 60, H: [0, 0], F: 'calm' },
    cut: { cyaw: 46, hyaw: 24, hrol: 5, hpit: 6, lean: 6, lx: 26, ly: -26, lz: 14, rx: 10, ry: -16, rz: 34, re: 48, H: [4, 4], F: 'focus' } },
  sayo: { // over the shoulder, a blade kept behind her
    bust: { cyaw: 66, hyaw: 24, hrol: -9, hpit: 4, lean: 5, lx: 12, ly: -46, rx: -14, ry: -46, rz: 14, H: [0, 0], F: 'smirk' },
    vs: { cyaw: 48, hyaw: 26, hrol: -7, lean: 8, lx: 26, ly: -8, lz: 16, lw: 60, rx: -26, ry: -34, rz: 12, re: 50, H: [2, 2], F: 'smirk' },
    win: { cyaw: 40, hyaw: 18, hrol: -10, lean: -2, lx: 15, ly: -6, lz: 22, lw: 70, le: 20, rx: -13, ry: -46, rz: 8, re: 40, H: [2, 2], F: 'win' },
    stand: { hy: 97, pyaw: 40, plean: 2, cyaw: 30, hyaw: 22, hrol: -6, lean: 2, lx: 24, ly: -12, lz: 14, lw: 60, rx: -28, ry: -30, rz: 6, re: 50, rw: 30, ax: 16, az: -5, ap: 0, aw: 22, bx: -17, bz: 7, bp: 0, bw: 58, H: [2, 2], F: 'smirk' },
    cut: { cyaw: 58, hyaw: 28, hrol: -10, hpit: 8, lean: 16, lx: 20, ly: -7, lz: 26, lw: 80, rx: -30, ry: -20, rz: 14, H: [2, 2], F: 'smirk' } },
};
const FROM = { bust: 'portrait', vs: 'portrait', win: 'portrait', stand: 'card', cut: 'portrait' };
// head: skull from chin to crown as a part of the height, never wider than `wide` of the width · eye: the eye line from the top · x: where the head stands
const FRAME = { bust: { head: 0.56, wide: 0.46, eye: 0.47, x: 0.5 }, vs: { head: 0.3, wide: 0.34, eye: 0.38, x: 0.44 }, win: { head: 0.38, wide: 0.42, eye: 0.33, x: 0.5 }, cut: { head: 0.5, wide: 0.44, eye: 0.33, x: 0.5 } };
// what stands behind: deep and light tone from their own colours, picked so that hair and shoulders read as one dark or light shape in front of it · light: from where, and the two edges
const SET = {
  rin: { back: ['#5a2418', '#c96a34'], alt: ['#123a40', '#3f8f8c'], rim: '#ffd9a0', rim2: '#a48cff', key: [0.5, 0.8] },
  ganji: { back: ['#1d2440', '#5d6f98'], alt: ['#4a2016', '#b0603a'], rim: '#cfe0ff', rim2: '#ff9a50', key: [0.62, 0.72] },
  suzu: { back: ['#0f3a46', '#4a9fa8'], alt: ['#46203a', '#b0688c'], rim: '#d8fbff', rim2: '#ff9cc4', key: [0.45, 0.88] },
  sayo: { back: ['#3d1a30', '#a85a6c'], alt: ['#142c48', '#4a7fa8'], rim: '#ffd6b0', rim2: '#d08cff', key: [0.55, 0.78] },
};
const layer = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; };
export const lightOf = (id) => { const S = SET[id]; return { key: S.key, rim: S.rim, rimB: S.rim2, rimDir: [-0.8, 0.55], amb: [1, 1, 1.05], lit: [1, 0.98, 0.96] }; };

// ---------------------------------------------------------------- the calm wall behind them: one light, one large mark of their own, a floor for those who stand
export function backdrop(g, W, h, id, alt, kind = 'bust') {
  const [d, l] = SET[id][alt ? 'alt' : 'back'], S = Math.max(W, h), F = FRAME[kind], ex = W * (F ? F.x : 0.5), ey = h * (F ? F.eye : 0.3), A = g.globalAlpha; g.save(); g.fillStyle = d; g.fillRect(0, 0, W, h);
  const q = g.createRadialGradient(ex + Math.min(W, h) * 0.1, ey, 0, ex, ey, S * 0.72); q.addColorStop(0, l); q.addColorStop(0.42, mixc(d, l, 0.55)); q.addColorStop(1, mixc(d, '#0c0912', 0.35)); g.fillStyle = q; g.fillRect(0, 0, W, h);
  const pale = mixc(l, '#fff2dc', 0.4), u = h; g.fillStyle = g.strokeStyle = pale; g.globalAlpha = A * 0.16;
  if (id === 'rin') for (const [o, w] of [[0.34, 0.2], [0.62, 0.05]]) { g.beginPath(); g.moveTo(ex + u * (o + 0.42), -2); g.lineTo(ex + u * (o + w + 0.42), -2); g.lineTo(ex + u * (o + w - 0.5), h + 2); g.lineTo(ex + u * (o - 0.5), h + 2); g.fill(); }
  else if (id === 'ganji') { g.beginPath(); g.arc(ex + u * 0.3, ey + u * 0.02, u * 0.44, 0, 7); g.fill(); }
  else if (id === 'suzu') for (let i = 0; i < 3; i++) { g.lineWidth = u * (0.05 - i * 0.017); g.beginPath(); g.arc(ex + u * 0.12, ey, u * (0.44 + i * 0.17), 0, 7); g.stroke(); }
  else { const r = u * 0.5, q = u * 0.42, dx = -u * 0.13, dy = -u * 0.06, m = Math.hypot(dx, dy), t = Math.atan2(dy, dx), a = Math.acos((m * m + r * r - q * q) / (2 * m * r)), b = Math.acos((r * r - q * q - m * m) / (2 * m * q)), cx = ex + u * 0.1, cy = ey - u * 0.02; g.beginPath(); g.arc(cx, cy, r, t + a, t - a); g.arc(cx + dx, cy + dy, q, t - b, t + b, true); g.fill(); } // a young moon
  g.globalAlpha = A; if (kind === 'stand') { const y = h * 0.82, f = g.createLinearGradient(0, y, 0, h); f.addColorStop(0, mixc(d, l, 0.12)); f.addColorStop(1, mixc(d, l, 0.4)); g.fillStyle = f; g.fillRect(0, y, W, h - y); }
  const v = g.createLinearGradient(0, h * 0.4, 0, h); v.addColorStop(0, 'rgba(12,9,18,0)'); v.addColorStop(0.4, 'rgba(12,9,18,0.1)'); v.addColorStop(1, 'rgba(12,9,18,0.45)'); g.fillStyle = v; g.fillRect(0, h * 0.4, W, h * 0.6); g.restore();
}

// ---------------------------------------------------------------- one picture of a figure, on nothing
const spot = (q) => { const y = q[1] - q[2] * 0.17; return [q[0] * (1 + q[2] * 0.0021), y + (y - 96) * q[2] * 0.0021]; }; // as pbr.js puts a point on the glass
const POSE = {}; function posed(id, kind) { // the pose with its cloth come to rest, and how far the drawing reaches: x0 y0 x1 y1 in units, and the top of the hair
  const n = id + kind; if (POSE[n]) return POSE[n]; const o = SHOT[id][kind], b = stillPose(id, FROM[kind]), p = b.p; for (const k in o) if (k in CI) p[CI[k]] = o[k]; const J = solve(id, p), cl = makeCloth(id); for (let i = 0; i < 90; i++) stepCloth(cl, J, 0, 0, 1, 1, kind === 'cut' ? -0.5 : -0.05);
  const P = { J, H: o.H || b.H, F: FACES[o.F || b.F] || FACES.idle, cloth: cl, eye: spot(J.H) }, k = 0.8, c = layer(340 * k, 320 * k), g = c.getContext('2d', { willReadFrequently: true }); if (!drawStill(g, J, k, c.width, c.height, 170 * k, 270 * k, optOf(id, P))) return null;
  const d = g.getImageData(0, 0, c.width, c.height).data; let x0 = 1e3, x1 = -1e3, y0 = 1e3, y1 = -1e3, top = -1e3; for (let y = 0; y < c.height; y++) for (let x = 0; x < c.width; x++) if (d[(y * c.width + x) * 4 + 3] > 40) { const u = x / k - 170, v = 270 - y / k; x0 = Math.min(x0, u); x1 = Math.max(x1, u + 1.3); y0 = Math.min(y0, v - 1.3); y1 = Math.max(y1, v); if (Math.abs(u - P.eye[0]) < 13) top = Math.max(top, v); }
  if (x1 < x0) return null; P.box = [x0, y0, x1, y1]; P.top = top; return (POSE[n] = P);
}
const optOf = (id, P, alt) => ({ ...lightOf(id), hands: P.H, face: P.F, cloth: clothLocal(P.cloth, 0, 0, 1, 1), alt });
const HEAD = 22.5, KEEP = 14e6, VER = {}, KEPT = new Map(); // KEEP: points held altogether, about 56 MB
/** the figure alone on a canvas of w by h points; painted at most once for each size and set of colours, again when better pictures of it have come. Null while it is on its way */
export function shot(id, kind, alt, w, h, fresh = true) {
  w = Math.round(w); h = Math.round(h); const n = `${id} ${kind} ${alt ? 1 : 0} ${w} ${h}`, had = KEPT.get(n); if (had) { KEPT.delete(n); KEPT.set(n, had); if (had.v === VER[id] || !fresh) return had.c; } if (!painted(id)) return had ? had.c : null;
  const P = posed(id, kind); if (!P) return had ? had.c : null; let k, ox, oy; const [ex, ey] = P.eye;
  if (kind === 'stand') { const [x0, y0, x1, y1] = P.box; k = Math.min((w * 0.9) / (x1 - x0), (h * 0.9) / (y1 - y0)); ox = w * 0.5 - ((x0 + x1) / 2) * k; oy = h * 0.955 + y0 * k; }
  else { const F = FRAME[kind]; k = Math.min((h * F.head) / HEAD, (w * F.wide) / HEAD, (h * (F.eye - 0.035)) / (P.top - ey)); const nx = spot(P.J.N)[0]; ox = w * F.x - (ex * 0.6 + nx * 0.4) * k; oy = h * F.eye + ey * k; }
  const c = layer(w, h); if (!drawStill(c.getContext('2d'), P.J, k, w, h, ox, oy, optOf(id, P, alt))) return had ? had.c : null;
  KEPT.set(n, { c, v: VER[id] }); let sum = 0; for (const q of KEPT.values()) sum += q.c.width * q.c.height; for (const [m, q] of KEPT) { if (sum < KEEP || m === n) break; sum -= q.c.width * q.c.height; KEPT.delete(m); } return c;
}

// ---------------------------------------------------------------- who draws: the figures, or the old portraits where there is no WebGL2 (or the files failed twice)
let OLD = null, ask = null; const MISS = {}, eyes = new Set(); const old = () => { if (!OLD && !ask) ask = import('./portraits/index.js').then((m) => { OLD = m; for (const f of eyes) f(null); }, () => { ask = null; }); return OLD; };
const flat = (id) => !gpu() || (!ready(id) && MISS[id] > 1);
whenReady((id) => { if (ready(id)) { MISS[id] = 0; VER[id] = (VER[id] || 0) + 1; for (const k in POSE) if (POSE[k].J.id === id) delete POSE[k]; } else { MISS[id] = (MISS[id] || 0) + 1; if (MISS[id] === 1) setTimeout(() => load(id), 4200); } for (const f of eyes) f(id); });
/** f runs whenever something better to draw this fighter with has come */
export function watch(id, f) { const g = (k) => { if (!k || k === id) f(); }; eyes.add(g); return () => eyes.delete(g); }
/** true where the drawn portraits stand in; portraits() gives them, once they are here */
export const drawnOnly = (id) => flat(id) && (old(), true); export const portraits = () => OLD;
function drawing(g, id, kind, alt, w, h) { // the old portrait in the same frame
  const O = old(); if (!O) return; g.save(); if (kind === 'stand' && O.stands(id)) { const s = Math.min(w / 1000, h / 1360); g.translate((w - 1000 * s) / 2, h * 0.94 - 1250 * s); g.scale(s, s); O.drawStanding(g, id, alt); } else { const F = FRAME[kind] || FRAME.bust; O.frame(g, id, w, h, { ...F, head: F.head * (kind === 'vs' ? 1.25 : 1.06) }); O.drawPortrait(g, id, alt); } g.restore();
}
// one after the other, one a frame, so that a screen full of them never holds up a press
const line = []; let on = 0; const next = () => { const f = line.shift(); on = line.length ? requestAnimationFrame(next) : 0; if (f) f(); }; const soon = (f, first) => { if (first) line.unshift(f); else line.push(f); if (!on) on = requestAnimationFrame(next); return () => { const i = line.indexOf(f); if (i >= 0) line.splice(i, 1); }; };
/** fills canvas c, w by h points: the wall at once, the figure as soon as it can. Returns a function that calls it off */
export function picture(c, id, { kind = 'bust', alt = false, flip = false, dim = false, w, h }) {
  const plain = flat(id) && !!old(), n = [id, kind, alt, flip, w, h, plain].join(), put = (f) => { if (c.width !== w || c.height !== h) { c.width = w; c.height = h; } const g = c.getContext('2d'); g.setTransform(flip ? -1 : 1, 0, 0, 1, flip ? w : 0, 0); backdrop(g, w, h, id, alt, kind); if (f || plain) { if (kind === 'stand') floor(g, id, w, h); if (f) g.drawImage(f, 0, 0); else drawing(g, id, kind, alt, w, h); } if (dim) { g.fillStyle = 'rgba(12,6,20,0.5)'; g.fillRect(0, 0, w, h); } c.shows = n + dim; };
  const have = KEPT.get(`${id} ${kind} ${alt ? 1 : 0} ${w} ${h}`); if (have || c.shows !== n + dim) put(have && have.c); if ((have && have.v === VER[id]) || !painted(id)) return () => {}; return soon(() => put(shot(id, kind, alt, w, h)), kind !== 'bust'); // the large ones go before the row of small ones
}
function floor(g, id, w, h) { g.save(); g.fillStyle = '#07050c'; for (const [a, s] of [[0.2, 1], [0.3, 0.7]]) { g.globalAlpha = a; g.beginPath(); g.ellipse(w * 0.5, h * 0.935, Math.min(w * 0.36, h * 0.2) * s, h * 0.022 * s, 0, 0, 7); g.fill(); } g.restore(); }

// ---------------------------------------------------------------- the cut of a super: where it stands and who is in it
/** upright a band in the sky above the two, otherwise a tall slanted panel at one side. pic: the size of the figure's picture in it */
export const cutBox = (W, H, upright) => (upright ? { y: H * 0.135, w: W, h: H * 0.245, pic: [H * 0.3, H * 0.245] } : { y: 0, w: W * 0.34, h: H, pic: [W * 0.36, H] });
const cutSize = (R) => { const B = cutBox(R.W, R.H, R.portrait), q = Math.min(2, window.devicePixelRatio || 1); return [B.pic[0] * q, B.pic[1] * q]; };
const DRAWN = {}; export function cutOf(R, id, alt, fresh) { const [w, h] = cutSize(R); if (!flat(id)) return shot(id, 'cut', alt, w, h, fresh); if (!old()) return null; const n = [id, alt, w | 0, h | 0].join(); if (DRAWN.n !== n) { DRAWN.n = n; DRAWN.c = layer(w, h); drawing(DRAWN.c.getContext('2d'), id, 'cut', alt, w, h); } return DRAWN.c; }
/** paint the two cuts of a coming fight ahead of time, in quiet frames */
export function cutsAhead(R, ids) { const all = ids.map((id, i) => { const go = () => soon(() => cutOf(R, id, i === 1 && ids[0] === id, true)); go(); return watch(id, go); }); return () => all.forEach((f) => f()); }
