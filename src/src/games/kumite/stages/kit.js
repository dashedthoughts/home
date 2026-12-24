// NEON KUMITE · the painter's kit that every stage shares. Nothing here knows a place; it knows planes, light, wet ground and air.
// The rule of depth is one number k: 1 is the fighting line, 0.65 the back wall, above 1 is nearer than the fighters.
// Everything heavy happens once, at createStage, into small canvases. A frame is a handful of blits.
export const MID = 550, CAMH = 120, WALL = 0.65, TAU = Math.PI * 2, DEEP = 480; // DEEP: how far the eye stands from the fighting line, in units
export const JP = '"Noto Sans JP", "Hiragino Sans", sans-serif';
const rgb = (h) => { const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
export const hexA = (hex, a) => { const [r, g, b] = rgb(hex); return `rgba(${r},${g},${b},${a})`; };
export const mixH = (a, b, t) => { const A = rgb(a), B = rgb(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join(''); };
export function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
export const cv = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(2, Math.ceil(w)); c.height = Math.max(2, Math.ceil(h)); return c; };
export const lin = (g, x0, y0, x1, y1, ...st) => { const q = g.createLinearGradient(x0, y0, x1, y1); st.forEach((c, i) => q.addColorStop(Array.isArray(c) ? c[0] : i / (st.length - 1), Array.isArray(c) ? c[1] : c)); return q; };
export const box = (g, x, y, w, h, c) => { if (c) g.fillStyle = c; g.fillRect(x, y, w, h); };
export const poly = (g, P, c) => { if (c) g.fillStyle = c; g.beginPath(); P.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); g.closePath(); g.fill(); };
export function rr(g, x, y, w, h, r, c) { if (c) g.fillStyle = c; g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); g.fill(); }
export const line = (g, P, w, c) => { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); P.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); g.stroke(); };
export const disc = (g, x, y, rx, c, ry = rx) => { if (c) g.fillStyle = c; g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, TAU); g.fill(); };
// light that adds: a soft round lamp glow. op 'lighter' for lamps, 'source-over' for a pool of colour
export function glow(g, x, y, r, col, a = 0.5, ry = r, op = 'lighter') { g.save(); g.translate(x, y); g.scale(1, ry / r); const q = g.createRadialGradient(0, 0, 0, 0, 0, r); q.addColorStop(0, hexA(col, a)); q.addColorStop(0.35, hexA(col, a * 0.42)); q.addColorStop(0.7, hexA(col, a * 0.1)); q.addColorStop(1, hexA(col, 0)); g.globalCompositeOperation = op; g.fillStyle = q; g.beginPath(); g.arc(0, 0, r, 0, 7); g.fill(); g.restore(); }

// ---------------------------------------------------------------- noise, made once and shared by every stage
// wrap-around value noise, a few octaves, 0..1 in a Float32Array of n*n
function fbm(n, cells, oct, seed, sx = 1) {
  const R = rng(seed), out = new Float32Array(n * n); let amp = 1, tot = 0;
  for (let o = 0; o < oct; o++, cells *= 2, amp *= 0.5) { const cx = Math.max(1, Math.round(cells * sx)), G = new Float32Array(cx * cells); for (let i = 0; i < G.length; i++) G[i] = R(); tot += amp;
    for (let y = 0; y < n; y++) { const fy = (y / n) * cells, y0 = fy | 0, ty = fy - y0, wy = ty * ty * (3 - 2 * ty), ya = (y0 % cells) * cx, yb = ((y0 + 1) % cells) * cx;
      for (let x = 0; x < n; x++) { const fx = (x / n) * cx, x0 = fx | 0, tx = fx - x0, wx = tx * tx * (3 - 2 * tx), xa = x0 % cx, xb = (x0 + 1) % cx; out[y * n + x] += amp * ((G[ya + xa] * (1 - wx) + G[ya + xb] * wx) * (1 - wy) + (G[yb + xa] * (1 - wx) + G[yb + xb] * wx) * wy); } } }
  for (let i = 0; i < out.length; i++) out[i] /= tot; return out;
}
const tiles = {};
// a tile of noise as alpha of one colour. lo..hi is the band of the noise that becomes 0..1 (a narrow band gives blots, a wide one gives mist)
export function mist(col = '#ffffff', lo = 0.3, hi = 0.7, o = {}) {
  const n = o.n || 128, key = [col, lo, hi, n, o.cells, o.oct, o.seed, o.sx].join(); if (tiles[key]) return tiles[key];
  const F = fbm(n, o.cells || 4, o.oct || 4, o.seed || 7, o.sx || 1), c = cv(n, n), g = c.getContext('2d'), I = g.createImageData(n, n), D = I.data, [r, gg, b] = rgb(col);
  for (let i = 0; i < F.length; i++) { let t = (F[i] - lo) / (hi - lo); t = t < 0 ? 0 : t > 1 ? 1 : t; D[i * 4] = r; D[i * 4 + 1] = gg; D[i * 4 + 2] = b; D[i * 4 + 3] = 255 * t * t * (3 - 2 * t); } g.putImageData(I, 0, 0); return (tiles[key] = c);
}
// film grain: dark and light specks of low alpha, so it never lifts or sinks the picture
export function grain(n = 128, amt = 0.11, seed = 3) { const key = 'g' + n + amt + seed; if (tiles[key]) return tiles[key]; const R = rng(seed), c = cv(n, n), g = c.getContext('2d'), I = g.createImageData(n, n), D = I.data; for (let i = 0; i < n * n; i++) { const v = R(), w = R(); const l = v < 0.5 ? 0 : 255; D[i * 4] = D[i * 4 + 1] = D[i * 4 + 2] = l; D[i * 4 + 3] = 255 * amt * w * w * (l ? 0.8 : 1.2); } g.putImageData(I, 0, 0); return (tiles[key] = c); }
// lay a tile over a rectangle. sc stretches it: [sx, sy] makes streaks. op 'source-atop' keeps it inside what is painted
export function tex(g, tile, x, y, w, h, a = 1, sc = 1, op = 'source-atop') { const sx = Array.isArray(sc) ? sc[0] : sc, sy = Array.isArray(sc) ? sc[1] : sc; g.save(); g.globalCompositeOperation = op; g.globalAlpha = a; g.fillStyle = g.createPattern(tile, 'repeat'); g.translate(x, y); g.scale(sx, sy); g.fillRect(0, 0, w / sx, h / sy); g.restore(); }

// ---------------------------------------------------------------- blur and halo without ctx.filter: halve, halve, and come back up
export function soft(c, steps = 2, out) {
  let cur = c; const chain = [c]; for (let i = 0; i < steps; i++) { const t = cv(Math.max(2, cur.width >> 1), Math.max(2, cur.height >> 1)), g = t.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(cur, 0, 0, t.width, t.height); cur = t; chain.push(t); }
  for (let i = chain.length - 2; i >= 0; i--) { const dst = i === 0 ? out || cv(c.width, c.height) : cv(chain[i].width, chain[i].height), g = dst.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(cur, 0, 0, dst.width, dst.height); cur = dst; }
  return cur;
}
// a painted plane: w wide, from y0 (bottom, usually 0) up to h, in units; r pixels per unit. paint(g) works in units with the ground at y = 0 and up negative
export function plane(w, h, r, paint, o = {}) {
  const y0 = o.y0 || 0, foot = o.foot || 0, c = cv(w * r, (h - y0 + foot) * r), g = c.getContext('2d'); g.scale(r, r); g.translate(w / 2 - MID, h); const P = { c, g, w, h, y0, foot, r, k: o.k == null ? 1 : o.k };
  if (paint) paint(g, MID - w / 2, MID + w / 2, P); return P;
}
// the soft halo of film: what is bright bleeds. lights is a second plane holding only the lamps; it is blurred and added to the picture
export function bloom(P, lights, steps = 3, a = 0.7) { const b = soft(lights.c, steps), g = P.c.getContext('2d'); g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'lighter'; g.globalAlpha = a; g.drawImage(b, 0, 0, P.c.width, P.c.height); g.restore(); }
// recede: lay the colour of the air over what is painted (and only there)
export function recede(g, x0, x1, h, col, aTop, aBot = aTop, y0 = 0) { g.save(); g.globalCompositeOperation = 'source-atop'; g.fillStyle = lin(g, 0, -h, 0, -y0, hexA(col, aTop), hexA(col, aBot)); g.fillRect(x0, -h - 2, x1 - x0, h - y0 + 60); g.restore(); }
export function sprite(w, h, r, paint, foot = 4) { const c = cv(w * r, (h + foot) * r), g = c.getContext('2d'); g.scale(r, r); g.translate(w / 2, h); paint(g); return { c, w, h, foot, r }; }

// ---------------------------------------------------------------- where things are on the screen
export const base = (cam, k) => cam.gy - (cam.gyOff || 0) * (1 - k) + (k - 1) * CAMH * cam.scale; // screen y of the ground at depth k
export const sx = (cam, x, k) => cam.W / 2 + (x - MID - (cam.x - MID) * k) * cam.scale; // screen x of plane unit x at depth k
export const kOf = (z) => DEEP / (DEEP - z); // depth k of a point z units nearer than the fighting line (negative z is further)
export function blit(ctx, P, cam, k = P.k, yb = base(cam, k)) { const s = cam.scale; ctx.drawImage(P.c, sx(cam, MID - P.w / 2, k), yb - P.h * s, P.w * s, (P.h - P.y0 + P.foot) * s); }
export function put(ctx, S, x, y, k, flip = 1, sy = 1) { ctx.save(); ctx.translate(x, y); ctx.scale(flip * k, k * sy); ctx.drawImage(S.c, -S.w / 2, -S.h, S.w, S.h + S.foot); ctx.restore(); }

// ---------------------------------------------------------------- the ground, painted once in perspective
// The picture is the ground as the eye sees it from the middle of the stage: across is u = (x - MID) * k, down is v = (k - K0) * CAMH.
// When the camera slides, every row slides by its own k. That is a shear, so one blit with a sheared transform is the true perspective.
export function makeFloor(res, paint, o = {}) {
  const K0 = WALL, K1 = o.k1 || 2.3, UW = o.uw || 1800, VH = (K1 - K0) * CAMH, r = Math.min(res * (o.q || 0.8), 3800 / UW), c = cv(UW * r, VH * r), g = c.getContext('2d'); g.scale(r, r); g.translate(UW / 2, 0);
  const F = { c, g, K0, K1, UW, VH, r, P: (x, k) => [(x - MID) * k, (k - K0) * CAMH] };
  F.quad = (x0, k0, x1, k1) => { const a = F.P(x0, k0), b = F.P(x1, k0), d = F.P(x1, k1), e = F.P(x0, k1); g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.lineTo(d[0], d[1]); g.lineTo(e[0], e[1]); g.closePath(); };
  F.oval = (x, k, rad, flat = 0.25) => { const p = F.P(x, k); g.beginPath(); g.ellipse(p[0], p[1], rad * k, rad * k * k * flat, 0, 0, TAU); };
  if (paint) paint(g, F); return F;
}
export function drawFloorPlane(ctx, F, cam, img = F.c) {
  const s = cam.scale, d = cam.x - MID, wy = base(cam, WALL), gy = cam.gy, vb = (1 - F.K0) * CAMH, r = img.width / F.UW, e = cam.W / 2 - s * d * F.K0, sh = (-s * d) / CAMH;
  ctx.save(); ctx.transform(s, 0, sh * (s / ((gy - wy) / vb)), (gy - wy) / vb, e, wy); ctx.drawImage(img, 0, 0, img.width, vb * r, -F.UW / 2, 0, F.UW, vb); ctx.restore();
  ctx.save(); ctx.transform(s, 0, sh, s, e, gy - vb * s); ctx.drawImage(img, 0, vb * r - 1, img.width, img.height - vb * r + 1, -F.UW / 2, vb - 1 / r, F.UW, F.VH - vb + 1 / r); ctx.restore();
}
// the wall, upside down and smeared downwards, as the wet ground gives it back. src: planes drawn in order; h: how much of their height to take
export function makeMirror(planes, w, h, r, o = {}) {
  const st = o.stretch || 1.5, a = cv(w * r, h * st * r), g = a.getContext('2d'); g.scale(1, -1);
  for (const P of planes) { const hp = Math.min(h, P.h - P.y0), pr = P.c.width / P.w; g.drawImage(P.c, 0, (P.h - P.y0 - hp) * pr, P.c.width, hp * pr, ((w - P.w) / 2) * r, -hp * st * r, P.w * r, hp * st * r); }
  // smear: squeeze it flat, bring it back. Twice, so lamps become long strokes of light
  const q = cv(a.width, Math.max(2, a.height >> 3)), gq = q.getContext('2d'); gq.imageSmoothingQuality = 'high'; gq.drawImage(a, 0, 0, q.width, q.height); const out = cv(a.width, a.height), go = out.getContext('2d'); go.imageSmoothingQuality = 'high'; go.globalAlpha = 0.65; go.drawImage(q, 0, 0, out.width, out.height); go.globalAlpha = 0.5; go.drawImage(soft(a, 1), 0, 0);
  go.globalAlpha = 1; go.globalCompositeOperation = 'destination-in'; go.fillStyle = lin(go, 0, 0, 0, out.height, 'rgba(0,0,0,1)', [0.5, 'rgba(0,0,0,0.8)'], 'rgba(0,0,0,0.25)'); go.fillRect(0, 0, out.width, out.height);
  return { c: out, w, h: h * st, r };
}
