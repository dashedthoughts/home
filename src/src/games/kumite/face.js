// NEON KUMITE · faces. Drawn flat, straight from the front, in units of the head's radius; the sculpted head carries the drawing round into any angle.
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), lerp = (a, b, t) => a + (b - a) * t;
export const FACES = {
  idle: { brow: 0.22, eye: 0.98, mouth: 0, curve: 0.3, teeth: 0 }, focus: { brow: 0.62, eye: 0.88, mouth: 0, curve: 0, teeth: 0 }, smirk: { brow: 0.3, eye: 0.88, mouth: 0.03, curve: 1, teeth: 0 },
  atk: { brow: 0.95, eye: 1.05, mouth: 0.62, curve: 0, teeth: 1 }, hit: { brow: -0.5, eye: 0.05, mouth: 0.55, curve: -0.6, teeth: 1 }, block: { brow: 0.8, eye: 0.62, mouth: 0.22, curve: -0.5, teeth: 2 },
  win: { brow: 0.05, eye: 0.94, mouth: 0.36, curve: 1, teeth: 1 }, lose: { brow: -0.8, eye: 0.5, mouth: 0.06, curve: -0.8, teeth: 0 }, ko: { brow: -0.4, eye: 0, mouth: 0.3, curve: -0.4, teeth: 0 }, held: { brow: -0.9, eye: 1.15, mouth: 0.5, curve: -0.5, teeth: 1 }, calm: { brow: 0, eye: 0.74, mouth: 0, curve: 0.4, teeth: 0 },
};
export function makeFace(size = 256) { const c = document.createElement('canvas'); c.width = c.height = size; return { c, g: c.getContext('2d'), v: 0, key: '' }; }
// a brush line: thickness at each point, tapering as told
function brush(g, P, W, col) { const n = P.length, D = 6, Q = [], w = []; for (let i = 0; i < n - 1; i++) { const a = P[Math.max(0, i - 1)], b = P[i], c = P[i + 1], d = P[Math.min(n - 1, i + 2)]; for (let j = 0; j < D; j++) { const t = j / D, t2 = t * t, t3 = t2 * t; Q.push([0, 1].map((k) => 0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t2 + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t3))); w.push(lerp(W[i], W[i + 1], t)); } } Q.push(P[n - 1]); w.push(W[n - 1]); const A = [], B = []; Q.forEach((q, i) => { const a = Q[Math.max(0, i - 1)], b = Q[Math.min(Q.length - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy) || 1; A.push([q[0] - (dy / d) * w[i] * 0.5, q[1] + (dx / d) * w[i] * 0.5]); B.push([q[0] + (dy / d) * w[i] * 0.5, q[1] - (dx / d) * w[i] * 0.5]); }); g.fillStyle = col; g.beginPath(); [...A, ...B.reverse()].forEach((q, i) => (i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1]))); g.closePath(); g.fill(); }
const blob = (g, P, col) => { g.fillStyle = col; g.beginPath(); const n = P.length; for (let i = 0; i < n; i++) { const a = P[i], b = P[(i + 1) % n], m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; i ? g.quadraticCurveTo(a[0], a[1], m[0], m[1]) : g.moveTo(m[0], m[1]); } g.quadraticCurveTo(P[0][0], P[0][1], (P[0][0] + P[1][0]) / 2, (P[0][1] + P[1][1]) / 2); g.fill(); };

const MARKS = {
  suzu: (g) => { g.fillStyle = '#5a2a38'; g.beginPath(); g.arc(-0.4, -0.262, 0.015, 0, 7); g.fill(); },
  sayo: (g) => { for (const m of [-1, 1]) brush(g, [[0.5 * m, 0.0], [0.6 * m, 0.055], [0.7 * m, 0.13]], [0.05, 0.036, 0.003], '#b8344c'); },
  ganji: (g, line) => { for (const m of [-1, 1]) { g.save(); g.globalAlpha *= 0.32; g.fillStyle = '#7d4238'; g.beginPath(); g.moveTo(0.66 * m, -0.2); g.quadraticCurveTo(0.5 * m, -0.27, 0.36 * m, -0.4); g.quadraticCurveTo(0.54 * m, -0.41, 0.68 * m, -0.34); g.closePath(); g.fill(); g.restore(); } for (const m of [-1, 1]) { brush(g, [[0.6 * m, 0.02], [0.68 * m, 0.06]], [0.01, 0.002], line); brush(g, [[0.6 * m, -0.05], [0.69 * m, -0.05]], [0.01, 0.002], line); } brush(g, [[-0.2, 0.36], [0, 0.375], [0.22, 0.355]], [0.002, 0.011, 0.002], line);
    for (const m of [-1, 1]) { g.save(); g.fillStyle = 'rgba(226,130,50,0.17)'; g.beginPath(); g.ellipse(0.335 * m, -0.075, 0.25, 0.2, 0, 0, 7); g.fill(); g.clip(); g.fillStyle = 'rgba(255,236,205,0.4)'; g.beginPath(); g.moveTo(0.335 * m - 0.2, 0.2); g.lineTo(0.335 * m - 0.13, 0.2); g.lineTo(0.335 * m - 0.25, -0.2); g.lineTo(0.335 * m - 0.32, -0.2); g.fill(); g.restore(); } brush(g, [[-0.6, -0.12], [-0.56, -0.26], [-0.5, -0.37]], [0.003, 0.014, 0.003], '#8a4a40'); },
};
// F: the expression · S: the fighter's own face (looks.js) · look: where the eyes go, -1..1 across the drawing · sk: [skin, shade]
export function drawFace(f, F, S, look, sk) {
  const r = (v) => Math.round(v * 24) / 24; const key = [r(F.brow), r(F.eye), r(F.mouth), r(F.curve), F.teeth, r(look), S.iris, F.hurt ? 1 : 0].join(); if (f.key === key) return f; f.key = key; f.v++;
  const g = f.g, N = f.c.width; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, N, N); g.setTransform(N / 2, 0, 0, -N / 2, N / 2, N * 0.45); // x to the drawing's right, y up, in head radii
  const ink = '#1c0f1c', E = clamp(F.eye, 0, 1.25) * (F.eye < 1.02 ? S.lid || 1 : 1), B = F.brow, line = S.line || '#5a2630';
  if (S.fringe) { const y = S.fringe; blob(g, [[-0.95, 0.75], [0.95, 0.75], [0.95, y - 0.05], [0.66, y - 0.1], [0.5, y + 0.02], [0.3, y - 0.03], [0.17, y + 0.06], [0.02, y - 0.04], [-0.16, y + 0.05], [-0.34, y - 0.02], [-0.52, y + 0.05], [-0.7, y - 0.12], [-0.95, y - 0.05]], sk[1]); } // the shadow under fringe or cap, one clean shape
  for (const m of [-1, 1]) {
    const cx = 0.332 * m, w = S.ew / 2, T = S.tilt, ey = S.ey == null ? -0.06 : S.ey; const X = (u) => cx + m * u; // u runs from the nose (-) to the temple (+)
    const h = S.eh * E, top = 0.6 * h, bot = 0.4 * Math.min(h, S.eh);
    const inn = [X(-w), ey - 0.045 - T * 0.5], out = [X(w), ey + 0.02 + T], a1 = [X(-w * 0.72), ey + top * 0.98], a2 = [X(w * 0.42), ey + top * 1.42], b1 = [X(w * 0.86), ey - bot * 1.05], b2 = [X(-w * 0.45), ey - bot * 1.42];
    const on = (t) => { const q = 1 - t, c = [q * q * q, 3 * q * q * t, 3 * q * t * t, t * t * t]; return [0, 1].map((i) => c[0] * inn[i] + c[1] * a1[i] + c[2] * a2[i] + c[3] * out[i]); }; // along the upper lid
    if (E > 0.16) {
      const eye = new Path2D(); eye.moveTo(...inn); eye.bezierCurveTo(...a1, ...a2, ...out); eye.bezierCurveTo(...b1, ...b2, ...inn); eye.closePath(); const lid = [0.02, 0.2, 0.42, 0.64, 0.84, 1].map(on), high = on(0.55)[1] - ey;
      g.save(); g.clip(eye); g.fillStyle = '#f4eeee'; g.fillRect(cx - 0.4, ey - 0.4, 0.8, 0.8); const wide = E > 1.08 ? 0.86 : 1, ix = X(0.0) + look * 0.045, rx = 0.101 * (S.is || 1) * wide, ry = 0.136 * (S.is || 1) * wide, iy = ey + (high - bot) * 0.5 + 0.006;
      const q = g.createLinearGradient(0, iy + ry, 0, iy - ry); q.addColorStop(0, '#1a0d18'); q.addColorStop(0.3, S.iris); q.addColorStop(0.55, S.iris); q.addColorStop(0.8, S.iris2); q.addColorStop(1, S.gem || S.iris2);
      g.fillStyle = q; g.beginPath(); g.ellipse(ix, iy, rx, ry, 0, 0, 7); g.fill(); g.fillStyle = S.gem || S.iris2; g.beginPath(); g.ellipse(ix, iy - ry * 0.6, rx * 0.66, ry * 0.24, 0, 0, 7); g.fill(); g.fillStyle = '#120812'; g.beginPath(); g.ellipse(ix, iy + ry * 0.06, rx * 0.4, ry * 0.42, 0, 0, 7); g.fill(); g.lineWidth = 0.018; g.strokeStyle = '#1c0f1c'; g.beginPath(); g.ellipse(ix, iy, rx, ry, 0, 0, 7); g.stroke();
      g.save(); g.translate(0, -0.05); g.lineWidth = 0.075; g.strokeStyle = 'rgba(52,26,64,0.4)'; g.beginPath(); g.moveTo(...inn); g.bezierCurveTo(...a1, ...a2, ...out); g.stroke(); g.restore(); // the lid's shadow on the eye
      if (!F.dead) { g.fillStyle = '#fff'; g.beginPath(); g.ellipse(ix - rx * 0.36, iy + ry * 0.42, 0.031, 0.04, -0.2, 0, 7); g.fill(); g.beginPath(); g.ellipse(ix + rx * 0.44, iy - ry * 0.4, 0.02, 0.025, 0, 0, 7); g.fill(); } g.restore();
      const L = S.lash; brush(g, [...lid, [out[0] + m * 0.045, out[1] + 0.016 + T * 0.4]], [L * 0.3, L * 0.8, L, L * 1.15, L * 1.3, L * 1.05, 0.004], ink);
      if (S.wing) for (const [t, l] of [[0.86, 0.05], [0.97, 0.06]]) { const a = on(t); brush(g, [a, [a[0] + m * l * 0.7, a[1] + l * 0.45], [a[0] + m * l * 1.25, a[1] + l * 1.05]], [L * 0.7, L * 0.42, 0.002], ink); }
      brush(g, [[X(w * 0.97), ey + T * 0.6], [X(w * 0.62), ey - bot * 0.76], [X(w * 0.05), ey - bot * 0.97]], [L * 0.4, L * 0.28, 0.003], line); // the lower lid, only at its outer end
      if (E < 1.12) brush(g, [[X(-w * 0.62), lid[1][1] + 0.052], [X(0), high + ey + 0.056], [X(w * 0.92), lid[4][1] + 0.048]], [0.002, 0.013, 0.003], line);
    } else brush(g, [[inn[0], ey - 0.03], [X(-w * 0.3), ey - 0.1], [X(w * 0.4), ey - 0.095], [out[0], ey - 0.03], [out[0] + m * 0.04, ey]], [S.lash * 0.3, S.lash, S.lash * 1.15, S.lash, 0.003], ink);
    // brows do half the acting
    const by = ey + 0.268 + (S.by || 0) + (E > 1.1 ? 0.03 : 0) - (E < 0.16 ? 0.04 : 0), bw = S.brow_w; brush(g, [[X(-w * 0.88), by - B * 0.095], [X(-w * 0.1), by - B * 0.015 + 0.03], [X(w * 0.6), by + 0.05 + B * 0.014], [X(w * 1.22), by + 0.004 + B * 0.035]], [bw * 0.75, bw * 1.05, bw * 0.75, 0.003], S.brow);
    if (B > 0.75) brush(g, [[X(-w * 1.2), by - 0.13], [X(-w * 1.14), by - 0.06]], [0.003, 0.01], line);
  }
  if (S.blush) for (const m of [-1, 1]) { g.save(); g.globalAlpha *= S.bk || 1; const q = g.createRadialGradient(0.47 * m, -0.27, 0, 0.47 * m, -0.27, 0.17); q.addColorStop(0, S.blush + '55'); q.addColorStop(0.5, S.blush + '38'); q.addColorStop(1, S.blush + '00'); g.fillStyle = q; g.fillRect(0.47 * m - 0.2, -0.47, 0.4, 0.4); g.restore(); }
  // nose: one small line under the tip
  brush(g, [[0.034, -0.262], [0.0, -0.28], [-0.034, -0.262]], [0.003, 0.016, 0.003], line); if (S.noseline) brush(g, [[-0.07, -0.02], [-0.075, -0.14]], [0.002, 0.012], line);
  const op = clamp(F.mouth, 0, 1), cu = F.curve, my = -0.49, mw = (S.mw || 0.15) * (1 + 0.25 * op);
  if (op < 0.14) {
    const s = 0.036 * cu, sly = cu >= 0 ? S.sly || 0 : 0; if (S.lip) { g.globalAlpha = 0.72; blob(g, [[-mw * 0.78, my + s * 0.3], [-mw * 0.32, my + 0.04], [0, my + 0.027], [mw * 0.32, my + 0.04], [mw * 0.78, my + s * 0.3], [mw * 0.42, my - 0.06], [0, my - 0.073], [-mw * 0.42, my - 0.06]], S.lip); g.globalAlpha = 0.5; g.fillStyle = '#ffe9e0'; g.beginPath(); g.ellipse(0.022, my - 0.031, 0.026, 0.008, 0, 0, 7); g.fill(); g.globalAlpha = 1; }
    brush(g, [[-mw, my + s * 0.8], [-mw * 0.45, my - 0.004], [0, my + 0.005], [mw * 0.45, my - 0.004], [mw * (1 + 0.14 * Math.max(0, cu)), my + s * 1.25 + sly]], [0.006, 0.014, 0.012, 0.015, 0.008], '#431624'); if (!S.lip) brush(g, [[-0.05, my - 0.08], [0.04, my - 0.08]], [0.003, 0.011], line);
  } else {
    const d = 0.06 + op * 0.24, u = 0.03 * cu; const p = new Path2D(); p.moveTo(-mw, my + u); p.bezierCurveTo(-mw * 0.5, my + 0.034, -mw * 0.2, my + 0.03, 0, my + 0.022); p.bezierCurveTo(mw * 0.2, my + 0.03, mw * 0.5, my + 0.034, mw, my + u); p.bezierCurveTo(mw * 0.86, my - d * 0.72, mw * 0.4, my - d, 0, my - d); p.bezierCurveTo(-mw * 0.4, my - d, -mw * 0.86, my - d * 0.72, -mw, my + u); p.closePath();
    g.save(); g.lineJoin = 'round'; g.lineWidth = S.lip ? 0.05 : 0.026; g.strokeStyle = S.lip || '#431624'; g.stroke(p); g.lineWidth = 0.02; g.strokeStyle = '#431624'; g.stroke(p); g.fillStyle = '#64202e'; g.fill(p); g.clip(p);
    if (F.teeth) { g.fillStyle = '#f3ebe6'; g.fillRect(-0.4, my - (F.teeth === 2 ? d * 0.56 : d * 0.2 + 0.004), 0.8, 0.4); if (F.teeth === 2) { g.fillStyle = '#d8c8c6'; g.fillRect(-0.4, my - d * 0.86, 0.8, d * 0.36); } } if (F.teeth !== 2) { g.fillStyle = '#c4606a'; g.beginPath(); g.ellipse(0, my - d * 1.04, mw * 0.62, d * 0.4, 0, 0, 7); g.fill(); } g.restore();
  }
  if (S.plaster) { g.save(); g.translate(-0.5, -0.27); g.scale(0.72, 0.72); g.rotate(0.28); g.fillStyle = '#e8dccb'; g.fillRect(-0.12, -0.042, 0.24, 0.084); g.fillStyle = '#cdb7a4'; g.fillRect(-0.045, -0.042, 0.09, 0.084); g.restore(); }
  if (MARKS[S.marks]) MARKS[S.marks](g, line, ink);
  return f;
}
