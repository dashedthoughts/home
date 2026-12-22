// KAZE the standoff tell, in black ink. When to release must be impossible to miss and beautiful:
//  tell     : the world drains toward monochrome, a black drop falls from the top of the frame onto the opponent's hilt,
//             thin black tendrils creep along the ground from the frame edges toward the two duellists;
//  window   : the drop SPLASHES, a hard black ring snaps outward across the ground from him, the tendrils recoil and
//             one beat of bare paper flashes behind the duellists (not over them);
//  missed   : if the window closes untaken the ink floods back in from the edges;
//  feint    : a smaller grey drop falls, wobbles on the hilt and evaporates without a splash;
//  waiting  : a slow heartbeat of ink at the frame edges.
// Reads the sim's `drawtell` / `drawwin` / `feinttell` cues when present; otherwise derives the same beats from the
// standoff state (strikeAt, `sofeint`, `sodraw`, `sofail`). Reduced motion keeps the drop and the ring, no flash or drain.
import { clamp, makeCanvas, rgba, stroke } from './brush.js';
import { CHAPTERS, groundH } from './data.js';

const INKW = '#1d1813';
function dropSprite(grey) {
  // one touch of a loaded brush: it is set down heavy and lifted away upwards, so the belly sits a little to one side and the tail runs out to a hair
  const c = makeCanvas(48, 264), g = c.getContext('2d'), P = [], R = []; g.fillStyle = grey ? '#6c6760' : INKW; g.beginPath();
  for (let i = 0; i <= 60; i++) { const u = i / 60, y = 6 + 250 * u, x = 25 - 4.5 * Math.pow(u, 3) + 1.8 * Math.sin(u * 5.2), w = u < 0.62 ? 0.5 + 4.2 * Math.pow(u / 0.62, 1.9) : 4.7 + 12.5 * Math.pow(Math.sin(clamp((u - 0.62) / 0.38, 0, 1) * Math.PI * 0.62), 1.5) * Math.sqrt(Math.max(0, 1 - Math.pow(clamp((u - 0.8) / 0.2, 0, 1), 2.6))); P.push([x - w * 0.86 - 0.5 * Math.sin(i * 1.9), y]); R.push([x + w * 1.1 + 0.6 * Math.sin(i * 2.7), y]); }
  P.concat(R.reverse()).forEach((q, i) => g[i ? 'lineTo' : 'moveTo'](q[0], q[1])); g.closePath(); g.fill();
  g.globalCompositeOperation = 'destination-out'; for (const [x, y0, y1, w] of [[24.6, 60, 128, 0.9], [27.4, 96, 170, 0.8], [23, 128, 176, 0.7], [29.5, 150, 196, 0.8]]) { g.globalAlpha = 0.8; g.beginPath(); g.moveTo(x, y0); g.quadraticCurveTo(x + w, (y0 + y1) / 2, x - 0.8, y1); g.quadraticCurveTo(x - w, (y0 + y1) / 2, x, y0); g.fill(); } // paper between the hairs
  return c;
}

export class Tell {
  constructor() { this.st = 'idle'; this.t = 0; this.usingCues = false; this.ring = { t: 9 }; this.flash = 0; this.flood = 0; this.ten = 0; this.drain = 0; this.beat = 0; this.D = null; this.G = null; this.lastFeint = -9; }
  pre(s, r, fx) {
    const so = s.so, ch = r.ch;
    const mid = () => { const x = so ? (s.p.x + so.oppX) / 2 : s.p.x; return [x, -groundH(ch, x)]; }, opp = mid; // one event, one place: the drop lands between them and the ring is its splash
    const taken = s.cues.some((c) => c.k === 'socut'); if (taken && !r.reduced) this.passCut(s, r);
    // a dodge into a foe is a low dash through him: the same arc at hip height, lighter, and a few flecks flung at him
    if (!r.reduced) for (const c of s.cues) if (c.k === 'vault' && c.kind === 'dash' && c.from != null && c.to != null) { this.dash = this.paintArc(ch, c.from, c.to, 50, 50, 0.7, 10, 0.06, 0.3, true); if (fx && c.x != null) fx.flecks(c.x, -groundH(ch, c.x) - 52, Math.sign(c.to - c.from) || 1, 6); }
    for (const c of s.cues) {
      const k = c.k;
      if (k === 'drawtell' || k === 'drawwin' || k === 'feinttell') this.usingCues = true;
      if (k === 'drawtell') this.begin('tell', opp(), c.lead || 0.42);
      else if (k === 'feinttell' || (!this.usingCues && k === 'sofeint')) this.begin('feint', opp(), 0.7);
      else if ((k === 'drawwin' && c.open) || (!this.usingCues && k === 'sodraw')) this.open(opp(), r, fx);
      else if ((k === 'drawwin' && !c.open && !taken) || (!this.usingCues && k === 'sofail' && c.late)) { this.st = 'flood'; this.t = 0; this.flood = 1; }
      else if (k === 'socut' || k === 'chapter' || k === 'respawn' || (k === 'sofail' && !c.late)) { if (this.st !== 'flood') this.st = 'idle'; }
    }
    // without the sim's own tell cue, the tell is the last 0.42 s before the strike
    if (!this.usingCues && so && so.st === 'hold' && so.strikeAt && this.st !== 'tell' && so.strikeAt - so.t < 0.42 && so.strikeAt - so.t > 0.05 && this.tellFor !== so.strikeAt) { this.tellFor = so.strikeAt; this.begin('tell', opp(), so.strikeAt - so.t); }
    this.active = !!so && (so.st === 'ready' || so.st === 'hold' || so.st === 'strike');
  }
  begin(kind, at, dur) { this.st = kind; this.t = 0; this.dur = Math.max(0.2, dur); this.at = at; }
  open(at, r, fx) {
    this.st = 'win'; this.t = 0; this.at = at; this.ring = { t: 0, x: at[0], y: at[1], seed: Math.random() * 9 };
    this.flash = r.reduced ? 0 : 2; // frames of bare paper behind the duellists
    if (fx) { fx.burst(at[0], at[1] - 3, -1, 0.7, r.reduced, true); fx.burst(at[0], at[1] - 3, 1, 0.7, r.reduced, true); fx.stain(at[0], at[1], 22, 6); } // the drop splashes where it lands
  }
  // behind the figures (world transform set): the paper flash and the ring across the ground
  ground(g, s, dt, r) {
    if (this.dash && !this.drawArc(g, this.dash, dt)) this.dash = null; if (this.pass && !this.drawArc(g, this.pass, dt)) this.pass = null; // both streaks sit behind the two men: neither ever crosses a face
    if (this.flash > 0) { this.flash--; g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 0.94; g.fillStyle = CHAPTERS[r.ch].paper; g.fillRect(0, 0, r.v.W, r.v.H); g.restore(); }
    const R = this.ring;
    if (R.t < 0.36) {
      // the splash ring as a dry-brush stroke: uneven weight round the ellipse, bristle gaps that open as it spreads, gone as it grows
      R.t += dt; const u = Math.min(1, R.t / 0.36), e = 1 - Math.pow(1 - u, 3), rad = 18 + e * 330, N = 36, sd = R.seed || 1;
      // three hairs of one brush, each a single closed shape whose weight swells and thins on its own: one stroke, never dashes and never a rope
      g.fillStyle = INKW; const M = N * 2;
      for (let b = 0; b < 3; b++) {
        const wd = (a) => { const k = clamp((0.62 + 0.5 * Math.sin(a + sd * 2.3 + b * 2.1) * Math.sin(a * 2 + sd + b * 4.1) - u * 0.55) * 1.7, 0, 1); return k * (2.6 - b * 0.7) * (1 - u * 0.5) * (Math.sin(a) > 0 ? 1.25 : 0.7); }, r0 = rad - b * 5.5 - Math.sin(sd + b) * 2;
        g.globalAlpha = 0.85 * Math.pow(1 - u, 1.2); g.beginPath();
        for (const sg of [1, -1]) for (let j = 0; j <= M; j++) { const a = (sg > 0 ? j : M - j) / M * 6.2832, q = r0 + sg * wd(a); g[j || sg < 0 ? 'lineTo' : 'moveTo'](R.x + Math.cos(a) * q, R.y + Math.sin(a) * (r0 * 0.16 + sg * wd(a) * 0.6)); }
        g.fill('evenodd');
      }
      g.globalAlpha = 1;
    }
  }
  // the falling drop: a fixed vertical path in the clear sky between the two men, landing on the window-open frame
  air(g, s, dt, r) {
    if (this.st !== 'tell' && this.st !== 'feint') return;
    if (!this.D) { this.D = dropSprite(false); this.G = dropSprite(true); }
    this.t += dt; const grey = this.st === 'feint';
    const so = s.so, byClock = !grey && so && so.strikeAt > so.tellAt && (so.st === 'hold' || so.st === 'strike');
    // the drop is the clock: it runs on standoff time (so.t from tellAt to strikeAt), so it touches the ground on the window frame even when the teaching standoff slows time
    const fall = grey ? 0.5 : this.dur, u = byClock ? clamp((so.t - so.tellAt) / (so.strikeAt - so.tellAt), 0, 1) : Math.min(1, this.t / fall), [hx, hy] = this.at;
    const top = r.v.camY - 100 - r.v.cy / (r.v.k * r.v.zoom) - 30; // just above the top of the frame, in world units
    const land = grey ? hy - 150 : hy; // a feint's drop never reaches the ground: it hangs, wobbles and is gone
    let y = top + (land - top) * u * u, sc = grey ? 0.45 : 1, a = 1;
    if (u >= 1) {
      if (grey) { const w = this.t - fall; sc = 0.45 * (1 + Math.sin(w * 26) * 0.14 * Math.max(0, 1 - w * 3)) * Math.max(0, 1 - w / 0.35); a = Math.max(0, 1 - w / 0.35); if (w > 0.35) { this.st = 'idle'; return; } }
      else { if (!so || so.st !== 'hold') { this.st = 'landed'; return; } y = land; } // touches down as the window opens; the window cue takes over on that frame
    }
    const S = grey ? this.G : this.D, w = 34 * sc, h = 150 * sc * (0.55 + 0.6 * u);
    g.globalAlpha = a; g.drawImage(S, hx - w / 2, y - h * 0.97, w, h); g.globalAlpha = 1;
  }
  // the standoff cut is a pass: one long sweep of a dry brush along his path through the opponent, at the height of the blade
  passCut(s, r) {
    const so = s.so; if (!so) return;
    this.pass = this.paintArc(r.ch, Math.min(s.p.x, so.x - 150) - 10, so.oppX + 190, 34, 78, 1, 10, 0.08, 0.7);
  }
  // one long brush arc along a path, dark ink with a thin paper-white top edge (weight 1: the standoff pass; 0.7: a dash)
  paintArc(ch, xa, xb, hA, hB, wgt, bow, wipe, life, soft) {
    const x0 = Math.min(xa, xb), x1 = Math.max(xa, xb), rev = xb < xa, sc = 2, pad = 30;
    const yA = -groundH(ch, xa) - hA, yB = -groundH(ch, xb) - hB, top = Math.min(yA, yB) - pad - bow, h = Math.abs(yA - yB) + pad * 2 + bow + 16;
    const c = makeCanvas((x1 - x0 + pad * 2) * sc, h * sc), g = c.getContext('2d'); g.setTransform(sc, 0, 0, sc, (pad - x0) * sc, -top * sc);
    const P = []; for (let i = 0; i <= 16; i++) { const u = i / 16, x = xa + (xb - xa) * u; P.push([x, yA + (yB - yA) * u - Math.sin(u * Math.PI) * bow, soft ? 0.25 + 0.75 * Math.sin(u * Math.PI) : u < 0.15 ? 0.4 + u * 4 : 1 - 0.85 * Math.pow((u - 0.15) / 0.85, 1.4)]); }
    if (soft) { // the dash: a soft, wide, dry streak tapering at both ends, a lighter wash under it, the paper-white top edge
      stroke(g, P, { w: 13, alpha: 0.85, dry: 0.42, bristles: 14, seed: 91, edge: 0.35, taper: [0.35, 0.4], tip: 0.05, color: INKW, bleed: 3 });
      stroke(g, P.map((q) => [q[0], q[1] - 5, q[2] * 0.8]), { w: 2.4, alpha: 0.8, dry: 0.45, seed: 92, edge: 0, taper: [0.3, 0.4], tip: 0.05, color: CHAPTERS[ch].paper });
    } else {
    // the hairs of one flat brush, side by side: full where it lands, each running dry at its own place, with paper between them
    const n = 34, L = 72; g.fillStyle = INKW;
    for (let i = 0; i < n; i++) {
      const v = i / (n - 1) * 2 - 1, k = (z) => { const q = Math.sin(i * 127.1 + z * 311.7) * 43758.5; return q - Math.floor(q); }, s0 = 0.05 * k(1) + 0.03 * v * v, s1 = 0.55 + 0.45 * k(2) - 0.18 * v * v, d0 = s0 + (s1 - s0) * (0.3 + 0.5 * k(3)), d1 = d0 + 0.03 + 0.09 * k(4), W = 0.45 + 1.15 * k(5) * k(6);
      const mid = (u) => { const x = xa + (xb - xa) * u, sp = 13 * wgt * (0.55 + 0.45 * Math.sin(Math.min(1, u * 1.5) * Math.PI / 2)) * (1 - 0.35 * u); return [x, yA + (yB - yA) * u * u - Math.sin(u * Math.PI) * bow * 0.4 + v * sp + Math.sin(u * 5 + i) * 0.35]; };
      for (const [e0, e1] of [[s0, d0], [d1, s1]]) { if (e1 - e0 < 0.02) continue; const w = (q) => W * Math.min(1, q * 9) * Math.pow(1 - q, 0.55) * (e0 === s0 ? 1 : 0.7) * (0.8 + 0.2 * Math.sin(q * 23 + i)); g.globalAlpha = e0 === s0 ? 0.95 : 0.75; g.beginPath(); for (const sg of [1, -1]) for (let j = 0; j <= L; j++) { const q = (sg > 0 ? j : L - j) / L, p = mid(e0 + (e1 - e0) * q); g[j || sg < 0 ? 'lineTo' : 'moveTo'](p[0], p[1] + sg * w(q)); } g.fill(); }
    } }
    return { c, x: x0 - pad, y: top, w: (x1 - x0 + pad * 2), h, t: 0, rev, wipe, life };
  }
  drawArc(g, A, dt) {
    A.t += dt; if (A.t > A.life) return false;
    const e = Math.min(1, A.t / A.wipe), hold = A.life * 0.35, a = A.t < hold ? 1 : 1 - (A.t - hold) / (A.life - hold), n = e < 1 ? 40 : 1, rh = A.c.height / n, dh = A.h / n;
    g.globalAlpha = a; for (let i = 0; i < n; i++) { // while it is being laid its front is a row of hairs, each a little ahead of or behind the next
      const lag = n > 1 ? 0.03 + 0.22 * Math.abs(Math.sin(i * 2.3) * Math.sin(i * 0.71 + 1)) : 0, q = clamp(e * (1 + 0.1 * (n > 1)) - lag * (1 - e * 0.6), 0, 1), cw = A.c.width * q, dw = A.w * q; if (cw < 1) continue;
      if (A.rev) g.drawImage(A.c, A.c.width - cw, i * rh, cw, rh, A.x + A.w - dw, A.y + i * dh, dw, dh); else g.drawImage(A.c, 0, i * rh, cw, rh, A.x, A.y + i * dh, dw, dh); } g.globalAlpha = 1;
    return true;
  }
  // the frame: drain, tendrils along the ground, the heartbeat and the flood
  screen(g, s, dt, r, wash) {
    const { W, H } = r.v, red = r.reduced, so = s.so;
    const tgtTen = 0; // nothing creeps toward the two men: the page between them stays empty
    this.ten += (tgtTen - this.ten) * Math.min(1, dt * (tgtTen > this.ten ? 7 : 14)); // recoil fast
    const dT = this.st === 'tell' && !red ? 1 : 0; this.drain += (dT - this.drain) * Math.min(1, dt * (dT ? 6 : 3));
    if (this.st === 'win') { this.t += dt; if (this.t > 0.6) this.st = 'idle'; }
    if (this.st === 'landed') { this.t += dt; if (this.t > (this.dur || 0.42) + 0.4) this.st = 'idle'; }
    if (this.st === 'flood') { this.t += dt; this.flood = Math.max(0, 1 - this.t / 1.6); if (this.t > 1.6) this.st = 'idle'; }
    g.setTransform(1, 0, 0, 1, 0, 0);
    if (this.drain > 0.01) { g.globalCompositeOperation = 'saturation'; g.globalAlpha = this.drain * 0.75; g.fillStyle = '#808080'; g.fillRect(0, 0, W, H); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; }
    // heartbeat while he waits to draw: two soft beats of ink at the edges, then a rest
    if (wash && this.active && !red) {
      this.beat += dt; const ph = this.beat % 1.15, b = Math.exp(-Math.pow((ph - 0.08) / 0.06, 2)) + 0.6 * Math.exp(-Math.pow((ph - 0.3) / 0.07, 2));
      const a = (0.1 + 0.12 * b) * (1 + this.drain * 0.6);
      g.globalAlpha = a; const sc = 1.04 - b * 0.02, w = W * sc, h = H * sc; g.drawImage(wash, (W - w) / 2, (H - h) / 2, w, h); g.globalAlpha = 1;
    }
    if (this.st === 'flood' && wash && !red) { g.globalAlpha = 0.55 * this.flood; g.drawImage(wash, 0, 0, W, H); g.globalAlpha = 1; }
    // tendrils creeping along the ground from both edges toward the duellists
    if (this.ten > 0.02 && so && !red) {
      const gyS = r.worldToScreenY(-groundH(r.ch, so.oppX)), L = W * 0.36 * Math.min(1.4, this.ten), t = r.time;
      g.strokeStyle = INKW; g.lineCap = 'round';
      for (const side of [-1, 1]) for (let i = 0; i < 3; i++) {
        const x0 = side < 0 ? -10 : W + 10, y0 = gyS - (8 + i * 17) * r.v.k, len = L * (1 - i * 0.2), seg = 9;
        let px = x0, py = y0;
        for (let k = 1; k <= seg; k++) {
          const u = k / seg, x = x0 - side * len * u, y = y0 + Math.sin(u * 5 + t * 3 + i * 2) * 5 * r.v.k * u - u * u * 10 * r.v.k;
          g.globalAlpha = 0.92 * Math.min(1, this.ten); g.lineWidth = Math.max(0.7, (6.5 - i * 1.6) * (1 - u * 0.88) * r.v.k);
          g.beginPath(); g.moveTo(px, py); g.lineTo(x, y); g.stroke(); px = x; py = y;
        }
      }
      g.globalAlpha = 1;
    }
  }
}
