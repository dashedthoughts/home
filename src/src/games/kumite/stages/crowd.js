// NEON KUMITE · the people who watch. Grown people, seven and a half heads tall, standing in the dark with the light of the place on one edge.
// Each is painted once into a few small drawings (wait, wait again, arm up, flinch); nothing here runs per frame.
// Feet at 0,0, up is negative, about 166 units tall. `lit`: { rim, dir (+1: the light is on screen right), cool, body } from the stage.
const TAU = Math.PI * 2;
const limb = (g, a, b, w0, w1) => { const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l; g.beginPath(); g.moveTo(a[0] + nx * w0, a[1] + ny * w0); g.lineTo(b[0] + nx * w1, b[1] + ny * w1); g.arc(b[0], b[1], w1, Math.atan2(ny, nx), Math.atan2(ny, nx) - Math.PI, true); g.lineTo(a[0] - nx * w0, a[1] - ny * w0); g.arc(a[0], a[1], w0, Math.atan2(-ny, -nx), Math.atan2(-ny, -nx) - Math.PI, true); g.fill(); };
const blob = (g, P) => { g.beginPath(); const n = P.length; g.moveTo((P[0][0] + P[n - 1][0]) / 2, (P[0][1] + P[n - 1][1]) / 2); for (let i = 0; i < n; i++) { const a = P[i], b = P[(i + 1) % n]; g.quadraticCurveTo(a[0], a[1], (a[0] + b[0]) / 2, (a[1] + b[1]) / 2); } g.fill(); };
// who they are. sh: half shoulder, hip: half hip, hem: where the coat ends, w: which way the weight sits, f: faces (+1 right), arms: [far, near]
export const CAST = [
  { n: 'office', sh: 19, hip: 14, hem: -76, w: 1, f: 1, arms: ['pocket', 'bag'], hair: 'short', tie: 1, coat: '#1b1d2b', leg: '#11121b' },
  { n: 'cook', sh: 18, hip: 15, hem: -44, w: -1, f: 1, arms: ['hang', 'smoke'], hair: 'band', apron: 1, coat: '#2a2c38', leg: '#14151e' },
  { n: 'her', sh: 15, hip: 14, hem: -52, w: 1, f: -1, arms: ['fold', 'fold'], hair: 'bob', coat: '#231c2a', leg: '#16121c', slim: 1 },
  { n: 'him', sh: 20, hip: 14, hem: -80, w: -1, f: 1, arms: ['pocket', 'pocket'], hair: 'long', coat: '#17202a', leg: '#10131a', tall: 1.03 },
  { n: 'rider', sh: 19, hip: 14, hem: -82, w: 1, f: -1, arms: ['hang', 'phone'], hair: 'helmet', coat: '#1d2420', leg: '#12151a' },
  { n: 'old', sh: 17, hip: 15, hem: -70, w: -1, f: -1, arms: ['bag', 'hang'], hair: 'cap', coat: '#24201f', leg: '#15131a', stoop: 1, tall: 0.94 },
  { n: 'lean', sh: 19, hip: 14, hem: -78, w: 1, f: -1, arms: ['fold', 'fold'], hair: 'short', coat: '#191a24', leg: '#101018', tilt: -0.07 },
  { n: 'girl', sh: 15, hip: 13, hem: -92, w: -1, f: 1, arms: ['phone', 'pocket'], hair: 'tail', coat: '#26202c', leg: '#1a1622', slim: 1, tall: 0.95, skirt: 1 },
];
const ARM = { // elbow and hand, for the arm on the +x side; mirrored for the other
  pocket: (s) => [[s + 4, -104], [s - 1, -82]], hang: (s) => [[s + 3, -105], [s + 4, -78]], bag: (s) => [[s + 2, -105], [s + 3, -77]],
  fold: (s) => [[s + 2, -106], [-5, -111]], phone: (s) => [[s + 1, -108], [s - 7, -127]], smoke: (s) => [[s + 6, -110], [7, -139]],
  up: (s) => [[s + 9, -142], [s + 5, -171]], guard: (s) => [[s + 7, -113], [s - 5, -139]],
};
function body(g, c, pose) {
  const s = c.slim ? 0.86 : 1, sh = c.sh, hip = c.hip, w = c.w, B = pose === 3 ? -w : w; // B: where the weight is now
  const sway = B * 2.2, lean = pose === 2 ? -c.f * 5 : c.stoop ? c.f * 4 : 0, SY = -134, top = [sway * 0.4 + lean, SY];
  const skin = '#2c2226', hairC = '#0b0b11';
  const arm = (side, kind) => { const k = pose === 1 && side === c.f ? 'up' : pose === 2 ? 'guard' : kind, [e, h] = ARM[k](sh - 2); const S = [top[0] + side * (sh - 2), SY + 3], E = [top[0] + side * e[0], e[1]], H = [top[0] + side * h[0] * (k === 'fold' ? 1 : 1), h[1]]; g.fillStyle = c.coat; limb(g, S, E, 5.4 * s, 4.4 * s); limb(g, E, H, 4.4 * s, 3.4 * s);
    if (k !== 'pocket') { g.fillStyle = skin; g.beginPath(); g.ellipse(H[0], H[1] - 1, 3.4, 4, 0, 0, TAU); g.fill(); }
    if (k === 'bag') { g.fillStyle = '#0d0d14'; g.fillRect(H[0] - 9, H[1] + 4, 18, 13); g.fillRect(H[0] - 4, H[1], 8, 5); }
    if (k === 'phone') { g.fillStyle = '#0a0a10'; g.fillRect(H[0] - 2.6 - side, H[1] - 9, 5.2, 10); }
    if (k === 'smoke') { g.fillStyle = '#d8d0c0'; g.fillRect(H[0] - side * 1, H[1] - 3, -side * 6, 1.3); } return H; };
  // legs: the standing leg straight under the hips, the easy leg out and bent
  const hy = -84, hx = sway; g.fillStyle = c.leg;
  for (const side of [-1, 1]) { const stand = side === B, H0 = [hx + side * (hip - 6), hy], K = [hx + side * (stand ? 5.5 : 9.5) + (stand ? -B * 1.5 : 0), -43], A = [side * (stand ? 5 : 12) + (stand ? B * 2 : 0), -4]; if (c.skirt) { g.fillStyle = skin; limb(g, [K[0], -62], K, 4.6, 4); limb(g, K, A, 4, 2.8); g.fillStyle = c.leg; } else { limb(g, H0, K, 7.2 * s, 5.6 * s); limb(g, K, A, 5.6 * s, 4 * s); }
    g.fillStyle = '#08080c'; g.beginPath(); g.ellipse(A[0] + side * 2.5 + c.f * 2, -2.6, 7.2, 3.1, 0, 0, TAU); g.fill(); g.fillStyle = c.leg; }
  arm(-c.f, c.arms[0]); // the far arm, behind the trunk
  // trunk and coat
  g.fillStyle = c.coat; const wa = (c.slim ? 10.5 : 13), t0 = top[0]; blob(g, [[t0 - sh, SY + 1], [t0 - sh * 0.5, SY - 5.5], [t0 + sh * 0.5, SY - 5.5], [t0 + sh, SY + 1], [t0 + sh - 1.5, -116], [sway * 0.8 + wa, -100], [hx + hip + 1.5, hy], [hx + hip + (c.hem > -60 ? 3 : 1), c.hem], [hx, c.hem + 1.5], [hx - hip - (c.hem > -60 ? 3 : 1), c.hem], [hx - hip - 1.5, hy], [sway * 0.8 - wa, -100], [t0 - sh + 1.5, -116]]);
  if (c.skirt) { g.fillStyle = c.leg; blob(g, [[hx - hip, -90], [hx + hip, -90], [hx + hip + 4, -62], [hx, -60], [hx - hip - 4, -62]]); }
  if (c.apron) { g.fillStyle = '#3a3c48'; blob(g, [[hx - 9, -106], [hx + 9, -106], [hx + 11, -50], [hx, -48], [hx - 11, -50]]); }
  if (c.tie) { g.fillStyle = '#3a3e52'; g.beginPath(); g.moveTo(t0 - 4 + c.f * 3, SY - 3); g.lineTo(t0 + 4 + c.f * 3, SY - 3); g.lineTo(t0 + c.f * 4, -112); g.fill(); g.fillStyle = '#0c0c14'; g.fillRect(t0 + c.f * 3.4 - 1.2, SY - 2, 2.4, 20); }
  // neck and head, turned to the fight
  const hd = [t0 + c.f * (2.4 + (pose === 3 ? -1.6 : 0)) + lean * 0.4, -155 - (pose === 2 ? -1.5 : 0)], f = pose === 3 ? c.f * 0.4 : c.f; g.fillStyle = skin; limb(g, [t0 + c.f, SY - 3], [hd[0], hd[1] + 6], 4.4 * s, 4 * s);
  blob(g, [[hd[0] - 8.6, hd[1] - 4], [hd[0] - 6.5, hd[1] - 11], [hd[0] + 6.5, hd[1] - 11], [hd[0] + 8.6, hd[1] - 4], [hd[0] + 7.4 + f * 1.2, hd[1] + 5], [hd[0] + f * 3.2, hd[1] + 11.6], [hd[0] - 7.4 + f * 1.2, hd[1] + 5]]);
  g.beginPath(); g.moveTo(hd[0] + f * 7.6, hd[1] - 1.5); g.lineTo(hd[0] + f * 10.6, hd[1] + 2.6); g.lineTo(hd[0] + f * 7.4, hd[1] + 4.4); g.fill(); // the nose
  g.fillStyle = hairC; const hx0 = hd[0] - f * 1.2, hy0 = hd[1];
  if (c.hair === 'short' || c.hair === 'band') blob(g, [[hx0 - 9.4, hy0 - 1], [hx0 - 8.5, hy0 - 12.5], [hx0, hy0 - 14.5], [hx0 + 8.5, hy0 - 12.5], [hx0 + 9.2, hy0 - 5], [hx0 + f * 4, hy0 - 7.5], [hx0 - f * 7, hy0 + 3]]);
  if (c.hair === 'band') { g.fillStyle = '#4a4c58'; g.fillRect(hd[0] - 9, hy0 - 9.5, 18, 3.4); }
  if (c.hair === 'bob') blob(g, [[hx0 - 10.5, hy0 + 8], [hx0 - 10.5, hy0 - 11], [hx0, hy0 - 15], [hx0 + 10.5, hy0 - 11], [hx0 + 10.5, hy0 + 8], [hx0 + f * 6, hy0 - 6], [hx0 - f * 2, hy0 + 9.5]]);
  if (c.hair === 'long') blob(g, [[hx0 - 10, hy0 + 12], [hx0 - 10.5, hy0 - 10], [hx0 + f * 2, hy0 - 16], [hx0 + 10, hy0 - 10], [hx0 + 10.5, hy0 + 2], [hx0 + f * 5, hy0 - 6.5], [hx0 - f * 6.5, hy0 + 2], [hx0 - f * 8, hy0 + 13]]);
  if (c.hair === 'tail') { blob(g, [[hx0 - 9.5, hy0], [hx0 - 9, hy0 - 12], [hx0, hy0 - 14.5], [hx0 + 9, hy0 - 12], [hx0 + 9.5, hy0], [hx0 + f * 5, hy0 - 7], [hx0 - f * 6, hy0 + 2]]); blob(g, [[hx0 - f * 8, hy0 - 9], [hx0 - f * 15, hy0 - 6], [hx0 - f * 16, hy0 + 12], [hx0 - f * 11, hy0 + 18], [hx0 - f * 10, hy0 + 2]]); }
  if (c.hair === 'helmet') { g.fillStyle = '#20242c'; blob(g, [[hd[0] - 11.5, hy0 + 2], [hd[0] - 11, hy0 - 12], [hd[0], hy0 - 16.5], [hd[0] + 11, hy0 - 12], [hd[0] + 11.5, hy0 + 2], [hd[0] + f * 6, hy0 - 3], [hd[0] - f * 3, hy0 + 5]]); }
  if (c.hair === 'cap') { blob(g, [[hd[0] - 9.5, hy0 - 6], [hd[0] - 8, hy0 - 14], [hd[0] + 8, hy0 - 14], [hd[0] + 9.5, hy0 - 6]]); g.fillRect(hd[0] + (f > 0 ? 0 : -15), hy0 - 8.4, 15, 2.6); }
  const H = arm(c.f, c.arms[1]); // the near arm, over the trunk
  return { hd, H, near: pose === 1 ? 'up' : pose === 2 ? 'guard' : c.arms[1], far: pose === 2 ? 'guard' : c.arms[0], top };
}
// one drawing of one person. cv: (w, h) => canvas. Returns nothing; draws into g, which is already scaled and stands at the feet.
export function paintPerson(g, v, pose, lit, cv, w = 84, h = 190, r = 1) {
  const c = CAST[v % CAST.length], a = cv(w * r, h * r), q = a.getContext('2d'); q.scale(r, r); q.translate(w / 2, h - 6); if (c.tall) q.scale(c.tall, c.tall); if (c.tilt) q.rotate(c.tilt);
  const info = body(q, c, pose);
  // form: the side that faces the light is a breath lighter, the other side sinks into the air of the place
  q.globalCompositeOperation = 'source-atop'; const gr = q.createLinearGradient(-lit.dir * 22, 0, lit.dir * 22, 0); gr.addColorStop(0, lit.cool); gr.addColorStop(0.55, 'rgba(0,0,0,0)'); gr.addColorStop(1, lit.warm); q.fillStyle = gr; q.fillRect(-60, -200, 120, 220);
  q.fillStyle = lit.warm; if (lit.dir < 0) q.fillRect(-60, -200, 60 + info.top[0] - 5, 220); else q.fillRect(info.top[0] + 5, -200, 60, 220); // a cel split: the half that faces the lamp
  const ph = c.arms.includes('phone') && pose !== 2 && pose !== 1; if (ph) { const X = info.top[0] + c.f * 9, Y = -128, gl = q.createRadialGradient(X, Y, 1, X, Y, 30); gl.addColorStop(0, 'rgba(170,220,255,0.75)'); gl.addColorStop(0.35, 'rgba(120,180,240,0.28)'); gl.addColorStop(1, 'rgba(120,180,240,0)'); q.fillStyle = gl; q.fillRect(-60, -200, 120, 220); }
  q.globalCompositeOperation = 'source-over'; q.setTransform(1, 0, 0, 1, 0, 0);
  // the edge of light: the whole shape in the lamp's colour, less the same shape moved away from the lamp
  const edge = (col, dx, dy, al) => { const b = cv(w * r, h * r), e = b.getContext('2d'); e.drawImage(a, 0, 0); e.globalCompositeOperation = 'source-in'; e.fillStyle = col; e.fillRect(0, 0, b.width, b.height); e.globalCompositeOperation = 'destination-out'; e.drawImage(a, dx * r, dy * r); e.drawImage(a, dx * r * 0.5, dy * r * 0.5 + 0.4 * r); return [b, al]; };
  const E1 = edge(lit.rim, -lit.dir * 1.7, 0.5, 0.9), E2 = null;
  g.drawImage(a, -w / 2, -(h - 6), w, h); for (const [b, al] of [E1]) { g.globalAlpha = al; g.drawImage(b, -w / 2, -(h - 6), w, h); } g.globalAlpha = 1;
  if ((c.arms.includes('smoke')) && pose === 0) { const s = c.tall || 1, X = (info.H[0] - c.f * 7) * s, Y = (info.H[1] - 2.4) * s; g.fillStyle = '#ff7a2a'; g.beginPath(); g.arc(X, Y, 1.5, 0, TAU); g.fill(); const gl = g.createRadialGradient(X, Y, 0, X, Y, 9); gl.addColorStop(0, 'rgba(255,140,60,0.55)'); gl.addColorStop(1, 'rgba(255,140,60,0)'); g.fillStyle = gl; g.fillRect(X - 9, Y - 9, 18, 18); }
}
