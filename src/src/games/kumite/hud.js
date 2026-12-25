// NEON KUMITE · HUD, drawn on the canvas in screen space so it stays in lock-step with the sim.
import { FIGHTERS } from './data.js';
import { COLOR } from './looks.js';
import { big } from '../big.js';
import { mixc, quiet, stroke } from './cards.js';

const PAPER = '#efe6d3', SANS = 'Rajdhani, sans-serif';
// a thin line of light: the outer end stays, a blow eats from the middle of the picture, and what was lost lingers a moment in rust
function bar(ctx, x, y, w, h, frac, trail, col, flip) {
  const seg = (f) => (flip ? [x + w * (1 - f), w * f] : [x, w * f]); ctx.fillStyle = 'rgba(8,6,12,0.72)'; ctx.fillRect(x - 1, y - 1, w + 2, h + 2);
  if (trail > frac) { const [a, l] = seg(trail); ctx.fillStyle = '#7c3324'; ctx.fillRect(a, y, l, h); }
  const [a, l] = seg(frac); ctx.fillStyle = frac < 0.25 ? '#d8643f' : col; ctx.fillRect(a, y, l, h); ctx.fillStyle = 'rgba(8,6,12,0.28)'; ctx.fillRect(a, y + h * 0.62, l, h * 0.38);
  if (frac > 0 && frac < 1) { ctx.fillStyle = PAPER; ctx.fillRect(flip ? a : a + l - 2, y - 1, 2, h + 2); }
}
function meter(ctx, x, y, w, h, v, col, flip, fs) { // two halves; words only when there is something to spend
  const frac = Math.max(0, Math.min(1, v / 1000)), full = frac >= 0.999, half = frac >= 0.5; ctx.save(); ctx.fillStyle = 'rgba(8,6,12,0.72)'; ctx.fillRect(x - 1, y - 1, w + 2, h + 2);
  ctx.globalAlpha = half ? 1 : 0.6; ctx.fillStyle = full ? PAPER : col; ctx.fillRect(flip ? x + w * (1 - frac) : x, y, w * frac, h); ctx.globalAlpha = 1; ctx.fillStyle = 'rgba(8,6,12,0.9)'; ctx.fillRect(x + w / 2 - 1, y, 2, h);
  if (half) word(ctx, full ? 'SUPER READY' : 'EX READY', flip ? x + w : x, y - fs - 4, fs, full ? PAPER : col, flip ? 'right' : 'left'); ctx.restore();
}
function word(ctx, s, x, y, fs, col, al, w = 700) { ctx.font = `${w} ${fs}px ${SANS}`; ctx.textAlign = al; ctx.textBaseline = 'top'; ctx.fillStyle = 'rgba(8,6,12,0.8)'; ctx.fillText(s, x + 1, y + 1); ctx.fillStyle = col; ctx.fillText(s, x, y); }

/** on a big screen all of it grows together (k), as the menus do */
export function drawHud(ctx, S, R, opts) {
  if (opts.noHud || R.bare) return;
  const k = big(R.W, R.H); ctx.save(); ctx.scale(k, k); hud(ctx, S, R, opts, k); ctx.restore();
}
// a called word: pale letters on one pull of a wide dry brush
function call(ctx, s, sz, k, still, al) {
  ctx.font = `700 ${sz}px ${SANS}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; const w = ctx.measureText(s).width, hot = s.includes('K.O'), go = still ? 1 : Math.min(1, 0.35 + k * 0.16);
  ctx.save(); ctx.rotate(-0.03); ctx.beginPath(); ctx.rect(-w / 2 - sz * 1.3, -sz * 1.2, (w + sz * 2.6) * go, sz * 2.4); ctx.clip(); ctx.beginPath(); ctx.fillStyle = hot ? 'rgba(122,30,20,0.86)' : 'rgba(12,9,16,0.8)'; ctx.moveTo(-w / 2 - sz * 0.7, -sz * 0.42); ctx.lineTo(w / 2 + sz * 0.4, -sz * 0.52); ctx.lineTo(w / 2 + sz * 0.7, sz * 0.4); ctx.lineTo(-w / 2 - sz * 0.4, sz * 0.5); ctx.fill(); stroke(ctx, -w / 2 - sz * 1.2, sz * 0.06, w / 2 + sz * 1.3, -sz * 0.04, sz * 1.25, hot ? ['#7a1e14', '#9c2c1c', '#4e120e'] : ['#0c0910', '#1a1420', '#0c0910'], 5, 22); ctx.restore(); ctx.globalAlpha = al;
  ctx.fillStyle = PAPER; ctx.fillText(s, 0, sz * 0.05);
}
function hud(ctx, S, R, opts, K) {
  const W = R.W / K, H = R.H / K, edge = { l: R.edge.l / K, r: R.edge.r / K, t: R.edge.t / K }, koAt = R.koAt && [R.koAt[0] / K, R.koAt[1] / K]; const t = R.t;
  const narrow = W < 560;
  const pad = Math.max(narrow ? 10 : Math.max(14, W * 0.025), edge.l, edge.r); // both sides alike, whichever side the notch is on
  const bh = narrow ? 6 : Math.max(6, Math.min(9, H * 0.0125));
  const tw = narrow ? 44 : Math.max(52, W * 0.06);
  const bw = (W - pad * 2 - tw - 12) / 2;
  const by = Math.max(narrow ? 10 : Math.max(12, H * 0.035), edge.t > 14 ? edge.t : 0);
  { const low = H < 560 || narrow, h = by + (low ? 96 : 64), q = ctx.createLinearGradient(0, 0, 0, h); q.addColorStop(0, low ? 'rgba(8,6,12,0.86)' : 'rgba(8,6,12,0.62)'); q.addColorStop(0.55, low ? 'rgba(8,6,12,0.62)' : 'rgba(8,6,12,0.34)'); q.addColorStop(1, 'rgba(8,6,12,0)'); ctx.fillStyle = q; ctx.fillRect(0, 0, W, h); } // the night comes down a little behind the words
  S.f.forEach((f, i) => {
    const ch = FIGHTERS[f.id]; const fr = R.fr[i]; const flip = i === 1;
    const x = flip ? W - pad - bw : pad;
    const col = mixc(quiet(flip && S.f[0].id === f.id ? COLOR[f.id] : ch.color), '#d9c9ac', 0.3); bar(ctx, x, by, bw, bh, Math.max(0, fr.hpShown), fr.hpTrail, col, flip);
    const ns = narrow ? 13 : Math.max(15, Math.min(18, H * 0.024)), nx = flip ? x + bw : x, ny = by + bh + 6; const tag = opts.tags && opts.tags[i] ? opts.tags[i] : ''; // the name, small and plain
    word(ctx, ch.name, nx, ny, ns, PAPER, flip ? 'right' : 'left'); if (tag) { const lw = ctx.measureText(ch.name).width + 8; word(ctx, tag, flip ? nx - lw : nx + lw, ny, ns, col, flip ? 'right' : 'left', 500); }
    if (!S.training) for (let k = 0; k < 2; k++) { const r = narrow ? 3 : 3.6, px = flip ? x + r + k * r * 3.6 : x + bw - r - k * r * 3.6, py = ny + ns * 0.5; ctx.beginPath(); ctx.arc(px, py, r, 0, 7); ctx.fillStyle = f.wins > k ? PAPER : 'rgba(8,6,12,0.6)'; ctx.fill(); ctx.strokeStyle = 'rgba(239,230,211,0.7)'; ctx.lineWidth = 1; ctx.stroke(); }
    // super meter: bottom corners in landscape, under the name in portrait
    const mw = narrow ? bw * 0.8 : Math.min(bw * 0.55, 240); const mh = narrow ? 4 : 5;
    const top = R.portrait || (R.touch && H < 560); // with touch controls the bottom corners belong to the thumbs
    const my = top ? ny + ns * 2 + 9 : H - pad - mh - 2;
    if (!(R.superT > 0 && !R.portrait)) meter(ctx, flip ? W - pad - mw : pad, my, mw, mh, fr.meterShown, col, flip, narrow ? 12 : 14);
  });
  // timer
  ctx.save();
  const secs = S.timer < 0 ? '∞' : String(Math.max(0, Math.ceil(S.timer / 60))), late = S.timer >= 0 && S.timer < 600;
  word(ctx, secs, W / 2, by - (narrow ? 5 : 8), narrow ? 28 : Math.max(32, tw * 0.62), late && Math.sin(t * 8) > 0 ? '#e0744c' : PAPER, 'center', 600);
  ctx.restore();
  // combo count: a small figure on the health bar's own row, away from the fight
  for (let i = 0; i < 2; i++) {
    const c = R.combo[i]; if (!c || S.phase === 'match') continue;
    if (S.phase !== 'fight') continue;
    const left = i === 0, k = c.t, ns = narrow ? 13 : 16, sz = ns * 1.25; const x = left ? W / 2 - tw * 0.75 : W / 2 + tw * 0.75, y = by + bh + 5 + ns * 1.4;
    ctx.save(); ctx.globalAlpha = c.done && k > 40 ? Math.max(0, 1 - (k - 40) / 20) : 1; word(ctx, c.hits + ' hits', x, y, sz, PAPER, left ? 'right' : 'left'); ctx.restore();
  }
  // announcer
  if (R.ann) {
    const a = R.ann; const k = a.t; const sz = Math.min(W * (narrow ? 0.13 : 0.085), H * 0.11);
    const pop = k < 5 && !R.reduced ? 1.25 - k * 0.05 : 1; const alpha = k > a.life - 10 ? (a.life - k) / 10 : 1;
    ctx.save(); ctx.translate(koAt ? koAt[0] : W / 2, H * (R.portrait ? 0.24 : koAt ? 0.4 : R.touch && H < 560 ? 0.355 : 0.24)); ctx.scale(pop, pop); ctx.globalAlpha = Math.max(0, alpha);
    call(ctx, a.s, sz, k, R.reduced, ctx.globalAlpha);
    ctx.restore();
  }
  // K.O.: lands with the body, on the side of the picture where nobody stands
  if (R.koT > 0 && koAt) {
    const k = R.koT, sz = koAt[1] * (k < 6 && !R.reduced ? 1.3 - k * 0.05 : 1);
    ctx.save(); ctx.translate(koAt[0], H * (R.portrait ? 0.24 : 0.38)); ctx.globalAlpha = k > 38 ? Math.max(0, (46 - k) / 8) : 1;
call(ctx, 'K.O.', sz * 0.8, k, R.reduced, ctx.globalAlpha); ctx.restore();
  }
  // training readout
  if (R.training) {
    const T = R.training; const lines = [`DAMAGE  ${T.dmg}`, `COMBO  ${T.combo} HITS  ${T.comboDmg}`, `ADVANTAGE  ${T.adv == null ? '-' : (T.adv > 0 ? '+' : '') + T.adv}`, `STARTUP  ${T.startup == null ? '-' : T.startup}`, `DUMMY  ${T.dummy}`];
    const fs = narrow ? 12 : 13; const x = pad, y = by + bh + (R.portrait || (R.touch && H < 560) ? 70 : 46);
    ctx.save(); ctx.fillStyle = 'rgba(8,6,12,0.72)'; ctx.fillRect(x - 4, y - 4, fs * 13, lines.length * (fs + 5) + 8);
    ctx.font = `400 ${fs}px "Share Tech Mono", monospace`; ctx.textBaseline = 'top'; ctx.textAlign = 'left';
    lines.forEach((l, k) => { ctx.fillStyle = k === 2 ? (T.adv > 0 ? '#c9d8a0' : T.adv < 0 ? '#e0744c' : '#f5f2ea') : '#f5f2ea'; ctx.fillText(l, x + 4, y + k * (fs + 5)); });
    ctx.restore();
  }
}
