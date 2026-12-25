// Drawing with a brush that swells and thins, and the features of a face. Shared by the figures' sheets and the portraits.
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), mix = (a, b, t) => a + (b - a) * t;
export const rgbOf = (h) => { const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
// a colour moved toward another, k 0..1; a: opacity
export const tone = (h, to, k, a = 1) => { const p = rgbOf(h), q = rgbOf(to); return `rgba(${p.map((v, i) => Math.round(mix(v, q[i], k)))},${a})`; };
// points along a smooth line through the given ones
export function through(pts, n = 10) {
  const out = [], g = (i) => pts[clamp(i, 0, pts.length - 1)];
  for (let i = 0; i < pts.length - 1; i++) for (let s = 0; s < n; s++) { const t = s / n, [a, b, c, d] = [g(i - 1), g(i), g(i + 1), g(i + 2)]; out.push([0, 1].map((k) => 0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t * t * t))); }
  out.push(pts[pts.length - 1]); return out;
}
// a stroke of ink: w is a list of widths along it
export function ink(x, pts, w, col, n = 10) {
  const L = through(pts, n).filter((q, i, a) => !i || Math.hypot(q[0] - a[i - 1][0], q[1] - a[i - 1][1]) > 0.25), A = [], C = [], W = (t) => { const q = t * (w.length - 1), i = Math.min(w.length - 2, Math.floor(q)), f = q - i; return mix(w[i], w[i + 1], f * f * (3 - 2 * f)); };
  for (let i = 0; i < L.length; i++) { const a = L[Math.max(0, i - 1)], b = L[Math.min(L.length - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, h = W(i / (L.length - 1)) / 2; A.push([L[i][0] - dy / l * h, L[i][1] + dx / l * h]); C.push([L[i][0] + dy / l * h, L[i][1] - dx / l * h]); }
  x.fillStyle = col; x.beginPath(); A.forEach((p, i) => (i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1]))); for (let i = C.length - 1; i >= 0; i--) x.lineTo(C[i][0], C[i][1]); x.closePath(); x.fill();
}
export function shape(x, pts, col, smoothIt = true, n = 8) { const L = smoothIt ? through([...pts, pts[0]], n) : pts; x.beginPath(); L.forEach((p, i) => (i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1]))); x.closePath(); if (col) { x.fillStyle = col; x.fill(); } }

// eye shapes: half width, height, how far the outer corner lifts, how much of the iris the lid covers, lid weight
export const EYES = {
  narrow: { w: 0.088, h: 0.058, up: 0.014, lid: 0.42, line: 0.022, iris: 0.038 }, keen: { w: 0.096, h: 0.07, up: 0.022, lid: 0.34, line: 0.025, iris: 0.045, wing: 1 }, tired: { w: 0.096, h: 0.062, up: 0.004, lid: 0.5, line: 0.025, iris: 0.044, wing: 1 }, cool: { w: 0.102, h: 0.084, up: 0.026, lid: 0.32, line: 0.027, iris: 0.051, lash: 1 },
  bright: { w: 0.102, h: 0.1, up: 0.016, lid: 0.2, line: 0.026, iris: 0.057, lash: 1 }, soft: { w: 0.086, h: 0.058, up: -0.004, lid: 0.36, line: 0.021, iris: 0.038 }, child: { w: 0.092, h: 0.098, up: 0.0, lid: 0.12, line: 0.022, iris: 0.056 },
};
// The features, seen from the front, in head units: x across, y up from the chin. P(x, y) gives canvas points, S one head in pixels.
// open 0..1, talk 0..1, smile: eyes closed in a smile
export function features(x, f, skin, P, S, { open = 1, talk = 0, smile = 0, rim = 1 } = {}) {
  const E = EYES[f.eye] || EYES.cool, INK = '#1e161c', dark = tone(skin, '#5a2430', 0.42), warm = tone(skin, '#a03a34', 0.34);
  const st = (pts, w, col, n) => ink(x, pts.map((p) => P(p[0], p[1])), w.map((v) => v * S), col, n), cy = 0.4, cx = 0.158 + Math.max(0, E.w - 0.086) * (f.eye === 'child' ? 0 : 0.7), fine = f.eye !== 'child' && !f.age;
  if (f.stubble) { x.save(); const p = P(0, 0.09), g = x.createRadialGradient(p[0], p[1], S * 0.03, p[0], p[1], S * 0.3); g.addColorStop(0, `rgba(58,52,66,${0.34 * f.stubble})`); g.addColorStop(0.7, `rgba(58,52,66,${0.16 * f.stubble})`); g.addColorStop(1, 'rgba(58,52,66,0)'); shape(x, [[-0.32, 0.27], [-0.22, 0.17], [-0.1, 0.205], [0, 0.215], [0.1, 0.205], [0.22, 0.17], [0.32, 0.27], [0.3, 0], [0, -0.05], [-0.3, 0]].map((q) => P(...q)), g); x.restore(); }
  if (f.blush) for (const s of [1, -1]) { const p = P(s * 0.225, 0.275), g = x.createRadialGradient(p[0], p[1], 0, p[0], p[1], S * 0.085); g.addColorStop(0, `rgba(214,92,76,${0.5 * f.blush})`); g.addColorStop(1, 'rgba(214,92,76,0)'); x.fillStyle = g; x.fillRect(p[0] - S * 0.1, p[1] - S * 0.1, S * 0.2, S * 0.2); }
  for (const s of [1, -1]) {
    const X = (u) => s * (cx + u), w = E.w, up = E.up, H = E.h * (smile ? 0 : open);
    if (smile || open < 0.2) { const b = smile ? 0.026 : -0.012; st([[X(-w * 0.95), cy - 0.012], [X(-0.01), cy + b], [X(w * 1.05), cy + up - 0.014]], [0.006, E.line * 1.05, 0.004], INK); if (E.lash) st([[X(w * 0.9), cy + up - 0.012], [X(w * 1.3), cy + up - 0.022]], [0.012, 0.002], INK); }
    else {
      const top = [[X(-w), cy - 0.02], [X(-w * 0.5), cy + H * 0.42], [X(0.012), cy + H * 0.6], [X(w * 0.62), cy + H * 0.42 + up * 0.7], [X(w * 1.02), cy + up - 0.004]], bot = [[X(w * 0.7), cy - H * 0.36 + up * 0.4], [X(0.0), cy - H * 0.46], [X(-w * 0.72), cy - H * 0.34]];
      const outline = [...through(top.map((p) => P(...p)), 6), ...through(bot.map((p) => P(...p)), 6)];
      x.save(); shape(x, outline, '#e9e2dc', false); x.clip();
      const ic = P(X(0.002), cy + H * 0.1), r = E.iris * S, ry = r * (E.h > 0.085 ? 1.22 : 1.12); let g = x.createLinearGradient(0, ic[1] - ry, 0, ic[1] + ry); g.addColorStop(0, tone(f.eyeCol, '#0c080c', 0.72)); if (fine) { g.addColorStop(0.34, tone(f.eyeCol, '#140c18', 0.38)); g.addColorStop(0.62, f.eyeCol); g.addColorStop(1, tone(f.eyeCol, '#fff0cc', 0.5)); } else { g.addColorStop(0.5, tone(f.eyeCol, '#140c10', 0.25)); g.addColorStop(1, tone(f.eyeCol, '#ffe6c0', 0.34)); }
      x.fillStyle = g; x.beginPath(); x.ellipse(ic[0], ic[1], r, ry, 0, 0, 7); x.fill(); x.strokeStyle = INK; x.lineWidth = S * 0.007; x.stroke(); if (fine) { x.save(); x.clip(); x.fillStyle = tone(f.eyeCol, '#ffe9c8', 0.62, 0.8); x.beginPath(); x.ellipse(ic[0], ic[1] + ry * 0.98, r * 0.74, ry * 0.52, 0, 0, 7); x.fill(); x.restore(); }
      if (fine) { x.strokeStyle = tone(f.eyeCol, '#fff0cc', 0.4, 0.55); x.lineWidth = S * 0.006; x.beginPath(); x.ellipse(ic[0], ic[1] - ry * 0.04, r * 0.6, ry * 0.62, 0, 0.35, 2.8); x.stroke(); }
      x.fillStyle = '#120b0f'; x.beginPath(); x.ellipse(ic[0], ic[1] - ry * 0.08, r * (fine ? 0.38 : 0.45), ry * (fine ? 0.46 : 0.5), 0, 0, 7); x.fill();
      // the shade the lid throws on the eye
      x.save(); x.beginPath(); const tl = through(top.map((p) => P(...p)), 6); tl.forEach((p, i) => (i ? x.lineTo(p[0], p[1] + S * 0.016) : x.moveTo(p[0], p[1] + S * 0.016))); x.lineTo(tl[tl.length - 1][0], tl[0][1] - S * 0.2); x.lineTo(tl[0][0], tl[0][1] - S * 0.2); x.closePath(); x.fillStyle = 'rgba(40,22,40,0.42)'; x.fill(); x.restore();
      x.fillStyle = '#fffaf0'; x.beginPath(); x.ellipse(ic[0] - r * 0.36, ic[1] - ry * 0.36, r * 0.3, ry * 0.27, 0, 0, 7); x.fill(); x.globalAlpha = 0.65; x.beginPath(); x.ellipse(ic[0] + r * 0.4, ic[1] + ry * 0.5, r * 0.15, ry * 0.12, 0, 0, 7); x.fill(); x.globalAlpha = 1;
      x.restore();
      st(top, [0.006, E.line * 0.85, E.line * 1.15, E.line * 1.1, 0.004], INK, 8); if (E.lash) { st([[X(w * 0.62), cy + H * 0.42 + up * 0.7], [X(w * 0.98), cy + H * 0.2 + up], [X(w * 1.27), cy + up + 0.02]], [0.012, 0.022, 0.001], INK); st([[X(w * 0.84), cy + H * 0.3 + up * 0.9], [X(w * 1.14), cy + H * 0.36 + up + 0.016]], [0.012, 0.001], INK); st([[X(w * 0.74), cy - H * 0.3 + up * 0.5], [X(w * 0.98), cy - H * 0.36 + up * 0.5]], [0.006, 0.001], INK); }
      if (E.wing) st([[X(w * 0.6), cy + H * 0.4 + up * 0.7], [X(w * 1.16), cy + up + 0.004]], [0.016, 0.002], INK);
      st([[X(w * 0.82), cy - H * 0.24 + up * 0.5], [X(w * 0.2), cy - H * 0.47], [X(-w * 0.3), cy - H * 0.45]], [0.003, 0.0075, 0.002], tone(INK, skin, 0.25));
      st([[X(-w * 0.55), cy + H * 0.74 + 0.012], [X(0.01), cy + H * 0.9 + 0.012], [X(w * 0.8), cy + H * 0.66 + up + 0.008]], [0.001, 0.0065, 0.001], dark);
    }
    if (f.age) st([[X(-w * 0.7), cy - E.h * 0.62 - 0.008], [X(0), cy - E.h * 0.85 - 0.012], [X(w * 0.55), cy - E.h * 0.68 - 0.004]], [0.001, 0.007, 0.001], dark);
    // brow
    const bw = f.browW || 1, by = cy + E.h * 0.62 + 0.068 + (f.eye === 'child' ? 0.012 : 0), a = f.eye === 'tired' ? 0.002 : f.eye === 'soft' || f.eye === 'child' ? -0.004 : 0.012;
    st([[X(-w * 1.02), by - 0.012 + (talk ? 0.004 : 0)], [X(0), by + 0.012 + a * 0.5], [X(w * 1.22), by - 0.008 + a]], [0.012 * bw, 0.022 * bw, 0.003], f.brow || INK);
    if (f.age > 1) { st([[X(w * 1.35), cy + 0.012], [X(w * 1.75), cy + 0.03]], [0.006, 0.001], dark); st([[X(w * 1.35), cy - 0.01], [X(w * 1.7), cy - 0.02]], [0.006, 0.001], dark); }
    if (f.age) st([[s * 0.085, 0.262], [s * 0.128, 0.215], [s * 0.138, 0.16]], [0.002, 0.009, 0.001], dark);
  }
  // nose: the shadow under it and one stroke on its dark side
  const n = f.nose || (fine ? 0.72 : 1); shape(x, [[-0.028 * n, 0.252], [0.002, 0.262], [0.03 * n, 0.252], [0.008, 0.236]].map((p) => P(...p)), dark); if (n > 0.8) st([[-0.03 * n, 0.3], [-0.036 * n, 0.268], [-0.016, 0.25]], [0.001, 0.0085 * n, 0.002], dark);
  // mouth
  const my = 0.152, M = f.mouth, mw = f.eye === 'child' ? 0.05 : f.lip ? 0.062 : 0.068, c1 = M === 'smile' ? 0.018 : M === 'smirk' ? 0.004 : -0.002, c2 = M === 'smile' ? 0.018 : M === 'smirk' ? 0.022 : -0.002, lineC = '#4a1f24';
  if (talk || M === 'open') { const o = (talk || 0.5) * 0.052; shape(x, [[-mw * 0.8, my + 0.01], [0, my + 0.016], [mw * 0.8, my + 0.01], [mw * 0.45, my - o], [0, my - o * 1.25], [-mw * 0.45, my - o]].map((p) => P(...p)), '#56202a'); shape(x, [[-mw * 0.62, my + 0.008], [0, my + 0.013], [mw * 0.62, my + 0.008], [0, my - 0.003]].map((p) => P(...p)), '#efe4da'); st([[-mw, my + 0.012], [0, my + 0.017], [mw, my + 0.012]], [0.002, 0.008, 0.002], lineC); }
  else { if (f.lip) shape(x, [[-mw * 0.72, my], [-mw * 0.2, my + 0.013], [0, my + 0.009], [mw * 0.2, my + 0.013], [mw * 0.72, my], [mw * 0.34, my - 0.02], [0, my - 0.026], [-mw * 0.34, my - 0.02]].map((p) => P(...p)), tone(f.lip, skin, 0.16)); st([[-mw, my + c1], [-mw * 0.4, my - 0.002], [mw * 0.4, my - 0.002], [mw, my + c2]], [0.003, 0.0075, 0.0075, 0.003], lineC); if (f.lip) st([[-mw * 0.2, my - 0.011], [mw * 0.28, my - 0.011]], [0.001, 0.007, 0.001], tone(f.lip, '#fff0e0', 0.62)); st([[-0.026, my - 0.036], [0.004, my - 0.041], [0.03, my - 0.036]], [0.001, 0.008, 0.001], warm); }
  void rim;
}
