// The postcard: a framed print with a hand-set title, a caption and a cancelled stamp. Drawn on canvas.
const PAPER = '#f8f0df', INK = '#2c2333', RED = '#d1412a';
export function postcard(shot, { hour = '19:00', place = 'The block', n = 0, weather = '' } = {}) {
  const W = 1500, H = 1050, c = document.createElement('canvas'); c.width = W; c.height = H;
  const x = c.getContext('2d'), m = 54, ih = 812, iw = W - m * 2;
  x.fillStyle = PAPER; x.fillRect(0, 0, W, H);
  // paper tooth
  for (let i = 0; i < 5200; i++) { x.fillStyle = i % 2 ? 'rgba(120,90,50,0.05)' : 'rgba(255,255,255,0.3)'; x.fillRect(Math.random() * W, Math.random() * H, 2, 1); }
  const k = Math.max(iw / shot.width, ih / shot.height), sw = iw / k, sh = ih / k;
  x.drawImage(shot, (shot.width - sw) / 2, (shot.height - sh) / 2, sw, sh, m, m, iw, ih);
  x.strokeStyle = 'rgba(44,35,51,0.35)'; x.lineWidth = 2; x.strokeRect(m, m, iw, ih);
  const by = m + ih;
  x.fillStyle = RED; x.font = '900 74px "Noto Sans JP", "Hiragino Sans", "Yu Gothic", sans-serif'; x.textBaseline = 'middle'; x.textAlign = 'left'; x.fillText('街', m, by + 92);
  x.fillStyle = INK; x.font = '700 58px Rajdhani, "Arial Narrow", sans-serif'; try { x.letterSpacing = '10px'; } catch { /* older canvas */ } x.fillText('MACHI', m + 100, by + 74);
  try { x.letterSpacing = '1px'; } catch { /* fine */ }
  x.font = '500 30px Rajdhani, "Arial Narrow", sans-serif'; x.fillStyle = 'rgba(44,35,51,0.72)'; x.fillText(`${place}, ${hour}${weather ? `, ${weather}` : ''}`, m + 102, by + 122);
  // stamp with perforated edge and a lantern
  const sx = W - m - 128, sy = by + 26, s = 128;
  x.save(); x.fillStyle = '#fffaf0'; x.shadowColor = 'rgba(0,0,0,0.25)'; x.shadowBlur = 8; x.shadowOffsetY = 2; x.fillRect(sx, sy, s, 144); x.restore();
  x.fillStyle = PAPER; for (let i = 0; i <= 11; i++) { for (const yy of [sy, sy + 144]) { x.beginPath(); x.arc(sx + i * s / 11, yy, 4.4, 0, 7); x.fill(); } } for (let i = 0; i <= 12; i++) { for (const xx of [sx, sx + s]) { x.beginPath(); x.arc(xx, sy + i * 12, 4.4, 0, 7); x.fill(); } }
  x.fillStyle = '#25305c'; x.fillRect(sx + 12, sy + 12, s - 24, 120);
  x.fillStyle = '#ffd98a'; x.beginPath(); x.arc(sx + 90, sy + 38, 13, 0, 7); x.fill();
  x.fillStyle = RED; x.beginPath(); x.ellipse(sx + 58, sy + 78, 26, 31, 0, 0, 7); x.fill(); x.fillStyle = INK; x.fillRect(sx + 44, sy + 42, 28, 9); x.fillRect(sx + 44, sy + 105, 28, 9);
  x.strokeStyle = 'rgba(0,0,0,0.25)'; x.lineWidth = 2; for (const e of [10, 20]) { x.beginPath(); x.ellipse(sx + 58, sy + 78, 26, e, 0, 0, 7); x.stroke(); }
  x.fillStyle = '#fff'; x.font = '700 20px Rajdhani, sans-serif'; x.textAlign = 'right'; x.fillText(String(Math.max(1, n) * 10), sx + s - 18, sy + 120);
  // postmark
  x.save(); x.translate(sx - 58, sy + 74); x.rotate(-0.2); x.globalAlpha = 0.72; x.strokeStyle = INK; x.fillStyle = INK; x.lineWidth = 4;
  x.beginPath(); x.arc(0, 0, 54, 0, 7); x.stroke(); x.lineWidth = 2; x.beginPath(); x.arc(0, 0, 45, 0, 7); x.stroke();
  x.textAlign = 'center'; x.font = '700 26px Rajdhani, sans-serif'; x.fillText(hour, 0, 2); x.font = '900 17px "Noto Sans JP", sans-serif'; x.fillText('街', 0, -25); x.font = '600 14px Rajdhani, sans-serif'; x.fillText('EVENING', 0, 27);
  x.lineWidth = 3; for (let i = -2; i <= 2; i++) { x.beginPath(); for (let u = 0; u <= 120; u += 6) x.lineTo(52 + u, i * 15 + Math.sin(u * 0.1) * 4); x.stroke(); }
  x.restore();
  return c;
}
