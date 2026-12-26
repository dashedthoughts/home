// NEON KUMITE · the people outside the fight: roster cards, the big picture beside them, versus, story and result, and the cut of a super.
// The same figures that fight, posed, lit and framed here, each picture painted once and kept. Where the graphics card cannot do them, the drawn portraits (portraits/) are fetched instead.
// Whoever exists as a finished picture (plates.js) is shown as that picture. Each of them has a part of the same night behind them, far out of focus (back-*.webp).
import { drawStill, makeCloth, stepCloth, clothLocal, FACES, load, ready, painted, whenReady } from './figure.js';
import { gpu } from './pbr.js';
import { stillPose } from './anim.js';
import { solve, CI } from './skel.js';
import { mixc } from './cards.js';
import { hasPlates, plate, plateReady, plateRank, onPlate, street, prop, still, stillReady, ground, stir, rest, warmth } from './plates.js';

// ---------------------------------------------------------------- how each of them stands. On top of the menu poses in clips.js; F: the face
const SHOT = {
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
const FRAME = { bust: { head: 0.47, wide: 0.42, eye: 0.46, x: 0.5 }, vs: { head: 0.235, wide: 0.29, eye: 0.36, x: 0.45 }, win: { head: 0.3, wide: 0.34, eye: 0.34, x: 0.5 }, cut: { head: 0.4, wide: 0.36, eye: 0.34, x: 0.5 }, cuts: { head: 0.6, wide: 0.3, eye: 0.46, x: 0.27 }, end: { head: 0.36, wide: 0.24, eye: 0.42, x: 0.28 } };
// back: whose part of the night, alt for the second colours · tone: the dark of it · at: where in the picture the figure stands · rim: the two edges · key: where the light comes from
const SET = {
  rin: { back: ['tunnel', '#0b1a22', 0.47], alt: ['dusk', '#180f24', 0.62], rim: '#ffd0ae', rim2: '#9fd8f2', key: [0.5, 0.8] },
  ganji: { back: ['bar', '#140c0c', 0.33], alt: ['tunnel', '#0b1a22', 0.5], rim: '#ffb16a', rim2: '#ff8e5c', key: [-0.74, 0.5] },
  suzu: { back: ['city', '#0a1226', 0.6], alt: ['dusk', '#180f24', 0.3], rim: '#9fd2ff', rim2: '#c4d8ff', key: [-0.7, 0.6] },
  sayo: { back: ['dusk', '#180f24', 0.3], alt: ['tunnel', '#0b1a22', 0.4], rim: '#ff9ec0', rim2: '#c0a4ff', key: [-0.72, 0.56] },
};
const setOf = (id, alt) => SET[id][alt ? 'alt' : 'back'];
const layer = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; };
export const lightOf = (id) => { const S = SET[id]; return { key: S.key, rim: S.rim, rimB: S.rim2, rimDir: [-0.8, 0.55], amb: [0.5, 0.54, 0.64], lit: [1.08, 0.98, 0.88] }; }; // one lamp from the side and little else: half of every face stays in the night

// ---------------------------------------------------------------- the night behind them, far out of focus; a wet ground for those who stand
const WALLS = new Map(), HORIZON = 0.8, SPAN = { stand: [1, 0.34], bust: [1.12, 0.42], title: [1, 0.8], end: [1.12, 0.62], cuts: [1.1, 0.5] };
function wallOf(id, alt, kind, W, h) { // half as many points as it is shown with: there is nothing sharp in it
  const [name, d, at] = setOf(id, alt), S = street(name), n = [id, alt ? 1 : 0, kind, W | 0, h | 0, S ? 1 : 0].join(), had = WALLS.get(n); if (had) { WALLS.delete(n); WALLS.set(n, had); return had; }
  const s = Math.min(1, 900 / Math.max(W, h)), w = Math.round(W * s), H = Math.round(h * s), c = layer(w, H), g = c.getContext('2d'), F = FRAME[kind] || FRAME.bust, stand = kind === 'stand', y1 = stand ? H * HORIZON : H, ex = w * (kind === 'title' ? 0.66 : stand ? 0.5 : F.x), m = Math.max(w, H), [tall, wide] = SPAN[kind] || [1.16, 0.5];
  g.fillStyle = d; g.fillRect(0, 0, w, H); g.imageSmoothingQuality = 'high';
  if (S) { const k = Math.max((y1 * tall) / S.height, w / (S.width * wide)), sw = S.width * k, sh = S.height * k, x = Math.min(0, Math.max(w - sw, ex - sw * at)); g.save(); g.beginPath(); g.rect(0, 0, w, y1); g.clip(); g.drawImage(S, x, y1 - sh, sw, sh); g.restore(); }
  if (stand) { const y = y1, r = H - y; g.save(); g.beginPath(); g.rect(0, y, w, r); g.clip(); g.translate(0, y); g.scale(1, -0.55); g.globalAlpha = 0.6; g.drawImage(c, 0, 0, w, y, 0, -y, w, y); g.restore(); const f = g.createLinearGradient(0, y, 0, H); f.addColorStop(0, d + 'e0'); f.addColorStop(0.3, d + '78'); f.addColorStop(1, d + 'b0'); g.fillStyle = f; g.fillRect(0, y, w, r); const e = g.createLinearGradient(0, y - r * 0.2, 0, y + r * 0.12); e.addColorStop(0, d + '00'); e.addColorStop(0.62, d + 'b0'); e.addColorStop(1, d + '00'); g.fillStyle = e; g.fillRect(0, y - r * 0.2, w, r * 0.32); }
  const v = g.createRadialGradient(ex, H * 0.42, m * 0.22, ex, H * 0.45, m * 0.8); v.addColorStop(0, 'rgba(6,6,11,0)'); v.addColorStop(1, 'rgba(6,6,11,0.62)'); g.fillStyle = v; g.fillRect(0, 0, w, H);
  WALLS.set(n, c); for (const k of WALLS.keys()) { if (WALLS.size <= 14) break; WALLS.delete(k); } return c;
}
export function backdrop(g, W, h, id, alt, kind = 'bust', dx = 0) { const c = wallOf(id, alt, kind, W, h), o = Math.abs(dx) ? W * 0.05 : 0; g.imageSmoothingQuality = 'high'; g.drawImage(c, dx - o, -o * (h / W), W + o * 2, h + (o * 2 * h) / W); }
let GRAIN = null; function grain() { if (GRAIN) return GRAIN; GRAIN = layer(192, 192); const q = GRAIN.getContext('2d'), I = q.createImageData(192, 192); let s = 7; for (let i = 0; i < I.data.length; i += 4) { let v = 0; for (let k = 0; k < 3; k++) { s = (s * 16807) % 2147483647; v += s / 2147483647; } I.data[i] = I.data[i + 1] = I.data[i + 2] = 128 + (v / 3 - 0.5) * 330; I.data[i + 3] = 255; } q.putImageData(I, 0, 0); return GRAIN; }
function finish(g, W, h) { g.save(); g.globalCompositeOperation = 'soft-light'; g.globalAlpha = 0.11; g.fillStyle = g.createPattern(grain(), 'repeat'); g.fillRect(0, 0, W, h); g.restore(); } // the grain of one film over figure and street, so that both were taken by the same camera

// ---------------------------------------------------------------- one picture of a figure, on nothing
const spot = (q) => { const y = q[1] - q[2] * 0.17; return [q[0] * (1 + q[2] * 0.0021), y + (y - 96) * q[2] * 0.0021]; }; // as pbr.js puts a point on the glass
const POSE = {}; function posed(id, kind) { // the pose with its cloth come to rest, and how far the drawing reaches: x0 y0 x1 y1 in units, and the top of the hair
  const as = { cuts: 'cut', end: 'vs' }[kind] || kind, n = id + as; if (POSE[n]) return POSE[n]; const o = SHOT[id][as], b = stillPose(id, FROM[as]), p = b.p; for (const k in o) if (k in CI) p[CI[k]] = o[k]; const J = solve(id, p), cl = makeCloth(id); for (let i = 0; i < 90; i++) stepCloth(cl, J, 0, 0, 1, 1, as === 'cut' ? -0.5 : -0.05);
  const P = { J, H: o.H || b.H, F: FACES[o.F || b.F] || FACES.idle, cloth: cl, eye: spot(J.H) }, k = 0.8, c = layer(340 * k, 320 * k), g = c.getContext('2d', { willReadFrequently: true }); if (!drawStill(g, J, k, c.width, c.height, 170 * k, 270 * k, optOf(id, P))) return null;
  const d = g.getImageData(0, 0, c.width, c.height).data; let x0 = 1e3, x1 = -1e3, y0 = 1e3, y1 = -1e3, top = -1e3; for (let y = 0; y < c.height; y++) for (let x = 0; x < c.width; x++) if (d[(y * c.width + x) * 4 + 3] > 40) { const u = x / k - 170, v = 270 - y / k; x0 = Math.min(x0, u); x1 = Math.max(x1, u + 1.3); y0 = Math.min(y0, v - 1.3); y1 = Math.max(y1, v); if (Math.abs(u - P.eye[0]) < 13) top = Math.max(top, v); }
  if (x1 < x0) return null; P.box = [x0, y0, x1, y1]; P.top = top; return (POSE[n] = P);
}
const optOf = (id, P, alt) => ({ ...lightOf(id), hands: P.H, face: P.F, cloth: clothLocal(P.cloth, 0, 0, 1, 1), alt });
const HEAD = 22.5, KEEP = 14e6, VER = {}, KEPT = new Map(); // KEEP: points held altogether, about 56 MB
// a modelled figure among photographs: colours as calm as a camera sees them at night, the far side lost in the dark, the street coming up from below, and a little unrest where skin and cloth were too smooth
function settle(c, tone, kind) {
  const g = c.getContext('2d'), w = c.width, h = c.height, stand = kind === 'stand', k = layer(w, h), q = k.getContext('2d'); g.save(); g.setTransform(1, 0, 0, 1, 0, 0);
  q.drawImage(c, 0, 0); q.globalCompositeOperation = 'saturation'; q.fillStyle = 'hsl(0,0%,50%)'; q.fillRect(0, 0, w, h); q.globalCompositeOperation = 'destination-in'; q.drawImage(c, 0, 0); g.globalAlpha = 0.3; g.drawImage(k, 0, 0);
  q.globalCompositeOperation = 'copy'; q.drawImage(c, 0, 0); g.globalCompositeOperation = 'source-atop'; g.globalAlpha = 1; const cx = w * (stand ? 0.5 : (FRAME[kind] || FRAME.bust).x), r = stand ? w * 0.34 : h * 0.36;
  g.globalCompositeOperation = 'multiply'; g.globalAlpha = 0.34; g.drawImage(k, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-atop'; // deeper middle tones
  const s = g.createLinearGradient(cx - r * 0.5, 0, cx + r * 1.1, 0); s.addColorStop(0, tone + '00'); s.addColorStop(1, tone + '88'); g.fillStyle = s; g.fillRect(0, 0, w, h);
  const v = g.createLinearGradient(0, h * (stand ? 0.3 : 0.55), 0, h); v.addColorStop(0, tone + '00'); v.addColorStop(1, tone + (stand ? '80' : 'b8')); g.fillStyle = v; g.fillRect(0, 0, w, h);
  g.globalCompositeOperation = 'source-atop'; q.globalCompositeOperation = 'copy'; q.fillStyle = q.createPattern(grain(), 'repeat'); q.fillRect(0, 0, w, h); q.globalCompositeOperation = 'destination-in'; q.drawImage(c, 0, 0); g.globalCompositeOperation = 'soft-light'; g.globalAlpha = 0.09; g.drawImage(k, 0, 0); g.restore();
}
const keyOf = (id, kind, alt, w, h) => `${id} ${kind} ${alt ? 1 : 0} ${w} ${h}`, verOf = (id, kind, alt, a) => (hasPlates(id) ? plateRank(id, kind, alt, a) + (street(setOf(id, alt)[0]) ? 9 : 0) : painted(id) ? VER[id] : 'still'), canDraw = (id, kind, a) => (hasPlates(id) ? plateReady(id, kind, a) : painted(id) || stillReady(id, kind));
/** is there a finished picture of this one, whatever it is? */
export const showable = (id, kind = 'bust', a = 1) => canDraw(id, kind, a) || (flat(id) && !!OLD);
/** asks for everything a first look at the four needs: small stills and their backgrounds, about 120 KB */
export const ahead = (ids) => { for (const id of ids) { street(setOf(id)[0]); if (!canDraw(id, 'bust', 1.6)) canDraw(id, 'bust', 0.8); } };
function keep(n, c, v) { KEPT.set(n, { c, v }); let sum = 0; for (const q of KEPT.values()) sum += q.c.width * q.c.height; for (const [m, q] of KEPT) { if (sum < KEEP || m === n) break; sum -= q.c.width * q.c.height; KEPT.delete(m); } return c; }
/** the figure alone on a canvas of w by h points; painted at most once for each size and set of colours, again when better pictures of it have come. Null while it is on its way */
export function shot(id, kind, alt, w, h, fresh = true) {
  w = Math.round(w); h = Math.round(h); const n = keyOf(id, kind, alt, w, h), had = KEPT.get(n), v = verOf(id, kind, alt, w / h); if (had) { KEPT.delete(n); KEPT.set(n, had); if (had.v === v || !fresh) return had.c; } if (!canDraw(id, kind, w / h)) return had ? had.c : null;
  if (hasPlates(id)) { const c = plate(id, kind, alt, w, h, wallOf(id, alt, kind, w, h), setOf(id, alt)[1]); return c ? keep(n, c, verOf(id, kind, alt, w / h)) : had ? had.c : null; }
  if (!painted(id)) { const F = FRAME[kind], c = still(id, kind, w, h, F && [Math.min(h * F.head, w * F.wide), w * F.x, h * F.eye]); return c ? keep(n, c, v) : had ? had.c : null; }
  const P = posed(id, kind); if (!P) return had ? had.c : null; let k, ox, oy; const [ex, ey] = P.eye;
  if (kind === 'stand') { const [x0, y0, x1, y1] = P.box; k = Math.min((w * 0.9) / (x1 - x0), (h * 0.9) / (y1 - y0)); ox = w * 0.5 - ((x0 + x1) / 2) * k; oy = h * 0.955 + y0 * k; }
  else { const F = FRAME[kind]; k = Math.min((h * F.head) / HEAD, (w * F.wide) / HEAD, (h * (F.eye - 0.035)) / (P.top - ey)); const nx = spot(P.J.N)[0]; ox = w * F.x - (ex * 0.6 + nx * 0.4) * k; oy = h * F.eye + ey * k; }
  const c = layer(w, h); if (!drawStill(c.getContext('2d'), P.J, k, w, h, ox, oy, optOf(id, P, alt))) return had ? had.c : null;
  settle(c, setOf(id, alt)[1], kind); return keep(n, c, VER[id]);
}

// ---------------------------------------------------------------- who draws: the figures, or the old portraits where there is no WebGL2 (or the files failed twice)
let OLD = null, ask = null; const MISS = {}, eyes = new Set(); const old = () => { if (!OLD && !ask) ask = import('./portraits/index.js').then((m) => { OLD = m; for (const f of eyes) f(null); }, () => { ask = null; }); return OLD; };
const flat = (id) => !hasPlates(id) && (!gpu() || (!ready(id) && MISS[id] > 1));
whenReady((id) => { if (ready(id)) { MISS[id] = 0; VER[id] = (VER[id] || 0) + 1; for (const k in POSE) if (POSE[k].J.id === id) delete POSE[k]; } else { MISS[id] = (MISS[id] || 0) + 1; if (MISS[id] === 1) setTimeout(() => load(id), 4200); } for (const f of eyes) f(id); });
onPlate((n) => { for (const f of eyes) f(SET[n] ? n : null); });
/** f runs whenever something better to draw this fighter with has come */
export function watch(id, f) { const g = (k) => { if (!k || k === id) f(); }; eyes.add(g); return () => eyes.delete(g); }
/** true where the drawn portraits stand in; portraits() gives them, once they are here */
export const drawnOnly = (id) => flat(id) && (old(), true); export const portraits = () => OLD;
function drawing(g, id, kind, alt, w, h) { // the old portrait in the same frame
  const O = old(); if (!O) return; g.save(); if (kind === 'stand' && O.stands(id)) { const s = Math.min(w / 1000, h / 1360); g.translate((w - 1000 * s) / 2, h * 0.94 - 1250 * s); g.scale(s, s); O.drawStanding(g, id, alt); } else { const F = FRAME[kind] || FRAME.bust; O.frame(g, id, w, h, { ...F, head: F.head * (kind === 'vs' ? 1.25 : 1.06) }); O.drawPortrait(g, id, alt); } g.restore();
}
// one after the other, one a frame, so that a screen full of them never holds up a press
const line = []; let on = 0; const next = () => { const f = line.shift(); on = line.length ? requestAnimationFrame(next) : 0; if (f) f(); }; const soon = (f, first) => { if (first) line.unshift(f); else line.push(f); if (!on) on = requestAnimationFrame(next); return () => { const i = line.indexOf(f); if (i >= 0) line.splice(i, 1); }; };
const calm = () => !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
/** fills canvas c, w by h points: the street at once, the figure as soon as it can. The large ones then live a little (see life). Returns a function that calls it off */
export function picture(c, id, { kind = 'bust', alt = false, flip = false, w, h }) {
  if (hasPlates(id) && kind !== 'vs') flip = false; // she looks out of the picture either way; only face to face with somebody is she turned round
  const plain = flat(id) && !!old(), n = () => [id, kind, alt, flip, w, h, plain, verOf(id, kind, alt, w / h), !!street(setOf(id, alt)[0])].join(); let stop = null, line2 = () => {};
  const put = (f, t = 0) => { if (c.width !== w || c.height !== h) { c.width = w; c.height = h; } const g = c.getContext('2d'), P = f && f.lay; g.setTransform(flip ? -1 : 1, 0, 0, 1, flip ? w : 0, 0); backdrop(g, w, h, id, alt, kind, t ? Math.sin(t * 0.21) * w * 0.022 + 0.001 : 0);
    if (f || plain) { if (kind === 'stand') { if (P) ground(g, f, w, h); else floor(g, f, w, h); } const q = t && P ? stir(f, t) : null; if (q) g.drawImage(q, 0, q.height - h, w, h, 0, 0, w, h); else if (f) g.drawImage(f, 0, 0); else drawing(g, id, kind, alt, w, h); } g.setTransform(1, 0, 0, 1, 0, 0); finish(g, w, h); };
  const show = (f) => { put(f); c.shows = f || plain ? n() : ''; c.parentNode && c.parentNode.classList.toggle('is-shut', !c.shows); if (f && kind !== 'bust' && !calm()) { if (stop) stop(); stop = life(c, (t) => put(f, t), () => rest(f)); } };
  const have = KEPT.get(keyOf(id, kind, alt, w, h)), good = have && have.v === verOf(id, kind, alt, w / h); if (have || c.shows !== n()) show(have && have.c); if (!good && canDraw(id, kind, w / h)) line2 = soon(() => { const f = shot(id, kind, alt, w, h); if (f) show(f); }, kind !== 'bust'); // the large ones go before the row of small ones
  return () => { line2(); if (stop) stop(); stop = null; };
}
// thirty times a second while the picture is on the page and the page is looked at; a machine that has to work for it gets the still picture
function life(c, draw, end) {
  let on = 1, last = 0, t = 0, slow = 0; const go = (now) => { if (!on) return; if (!c.isConnected) { on = 0; end(); return; } requestAnimationFrame(go); if (now - last < 31 || document.hidden) return; const gap = last ? now - last : 0; t += Math.min(0.05, gap / 1000); last = now; const a = performance.now(); draw(t + 0.001); const cost = performance.now() - a; if (cost > 9 || gap > 75) { slow += cost > 40 ? 6 : 1; if (slow > 14 && !window.__kumiteLife) { on = 0; end(); } } else if (slow) slow--; };
  requestAnimationFrame(go); return () => { on = 0; end(); };
}
function floor(g, f, w, h) { g.save(); if (f) { const y = h * 0.95, hh = h - y, m = layer(w, hh), q = m.getContext('2d'); q.scale(1, -1); q.drawImage(f, 0, -y); q.setTransform(1, 0, 0, 1, 0, 0); q.globalCompositeOperation = 'destination-in'; const v = q.createLinearGradient(0, 0, 0, hh); v.addColorStop(0, 'rgba(0,0,0,0.36)'); v.addColorStop(1, 'rgba(0,0,0,0)'); q.fillStyle = v; q.fillRect(0, 0, w, hh); g.drawImage(m, 0, y); } g.fillStyle = '#07050c'; for (const [a, s] of [[0.2, 1], [0.3, 0.7]]) { g.globalAlpha = a; g.beginPath(); g.ellipse(w * 0.5, h * 0.935, Math.min(w * 0.36, h * 0.2) * s, h * 0.022 * s, 0, 0, 7); g.fill(); } g.restore(); }

// ---------------------------------------------------------------- the end of the story: at the counter, with the box
/** fills canvas c. Whoever it is stands at the left; the box lies at the right, closed or open, and is whole at every size. False while something is still on its way */
export function endPicture(c, id, open, w, h) {
  if (c.width !== w || c.height !== h) { c.width = w; c.height = h; } const g = c.getContext('2d'), box = prop(open ? 'box-open' : 'box'), bar = street(id === 'rin' ? 'bar' : setOf(id)[0]), f = shot(id, 'end', false, w, h), s = Math.max(h / 675, w / 1200), top = h - 475 * s + 92 * s; g.setTransform(1, 0, 0, 1, 0, 0); g.imageSmoothingQuality = 'high'; g.fillStyle = '#0f0a0c'; g.fillRect(0, 0, w, h);
  if (bar) { const k = Math.max((h * 1.02) / bar.height, w / (bar.width * 0.72)); g.drawImage(bar, w * 0.62 - bar.width * k * (id === 'rin' ? 0.72 : 0.5), h * 0.95 - bar.height * k, bar.width * k, bar.height * k); }
  const v = g.createLinearGradient(0, 0, 0, h); v.addColorStop(0, 'rgba(8,6,10,0.5)'); v.addColorStop(0.4, 'rgba(8,6,10,0)'); g.fillStyle = v; g.fillRect(0, 0, w, h);
  if (f) { const m = layer(w, h), q = m.getContext('2d'); q.drawImage(f, 0, 0); if (id === 'rin') warmth(m, w, h); g.drawImage(m, 0, 0); } else if (flat(id) && old()) drawing(g, id, 'end', false, w, h);
  if (box) g.drawImage(box, w - 1200 * s, top, 1200 * s, 475 * s); finish(g, w, h); return !!(bar && box && (f || flat(id)));
}

// ---------------------------------------------------------------- the cut of a super: where it stands and who is in it
/** upright a band in the sky above the two, otherwise a tall slanted panel at one side. pic: the size of the figure's picture in it */
export const cutBox = (W, H, upright, thumbs) => (upright ? { y: H * 0.135, w: W, h: H * 0.245, pic: [H * 0.3, H * 0.245] } : thumbs ? { y: H * 0.135, w: Math.min(W * 0.4, H * 0.98), h: H * 0.445, pic: [Math.min(W * 0.4, H * 0.98), H * 0.445] } : { y: 0, w: W * 0.34, h: H, pic: [W * 0.36, H] }); // thumbs: a phone held sideways, a card between the bars and what the thumbs hold
export const thumbs = (R) => R.touch && !R.portrait && R.H < 560;
const cutSize = (R) => { const B = cutBox(R.W, R.H, R.portrait, thumbs(R)), q = Math.min(2, window.devicePixelRatio || 1); return [B.pic[0] * q, B.pic[1] * q]; };
const DRAWN = {}; export function cutOf(R, id, alt, fresh, left = true) { const [w, h] = cutSize(R); if (!flat(id)) return shot(id, (hasPlates(id) && !left ? 'cutr' : 'cut') + (thumbs(R) ? 's' : ''), alt, w, h, fresh); if (!old()) return null; const n = [id, alt, w | 0, h | 0].join(); if (DRAWN.n !== n) { DRAWN.n = n; DRAWN.c = layer(w, h); drawing(DRAWN.c.getContext('2d'), id, thumbs(R) ? 'cuts' : 'cut', alt, w, h); } return DRAWN.c; }
/** paint the two cuts of a coming fight ahead of time, in quiet frames */
export function cutsAhead(R, ids) { const all = ids.map((id, i) => { const alt = i === 1 && ids[0] === id, go = () => { for (const left of hasPlates(id) ? [true, false] : [true]) soon(() => { const c = cutOf(R, id, alt, true, left); if (c && c.lay && !R.reduced) stir(c, 0); }); }; go(); return watch(id, go); }); return () => all.forEach((f) => f()); }
/** for tools/review/art/kumite/cards/stills.cjs only: a figure cut out at k points a unit, with where its head is */
export function bake(id, kind, k, box) { const P = posed(id, kind), [x0, y0, x1, y1] = box || P.box, w = Math.ceil((x1 - x0) * k), h = Math.ceil((y1 - y0) * k), c = layer(w, h), nx = spot(P.J.N)[0]; drawStill(c.getContext('2d'), P.J, k, w, h, -x0 * k, y1 * k, optOf(id, P, false)); return { c, head: HEAD * k, x: (P.eye[0] * 0.6 + nx * 0.4 - x0) * k, y: (y1 - P.eye[1]) * k, top: (y1 - P.top) * k, settle: () => settle(c, setOf(id, false)[1], kind) }; }
