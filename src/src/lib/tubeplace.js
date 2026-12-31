// Where YouTube's real player stands when it has to be seen (game/Tube.jsx): over the radio if it can, else wherever nothing one needs is covered. Pure numbers: test/tube.test.mjs
export const LEAST = 200, HEAD = 26; // YouTube asks for 200 x 200 at the least, and the owner wants it no larger (30 Dec 2026). HEAD: the line over it that says why it is there
const SIZES = [[LEAST, LEAST]];
const over = (a, b, gap) => Math.max(0, Math.min(a.x + a.w, b.x + b.w + gap) - Math.max(a.x, b.x - gap)) * Math.max(0, Math.min(a.y + a.h, b.y + b.h + gap) - Math.max(a.y, b.y - gap));
/**
 * w, h = the window, safe = what the notch takes, near = the radio (or null), keep = what must stay free, each { x, y, w, h }. avoid = what had better stay free (the vehicle, the record). It keeps to a side of the window, off the road.
 * Returns { x, y, w, h: of the picture alone, clear: nothing that must stay free is covered }
 */
export function placeTube(w, h, { safe = {}, near = null, keep = [], avoid = [] } = {}) {
  const { l = 0, r = 0, t = 0, b = 0 } = safe, g = Math.min(w, h) < 520 ? 8 : 16, x0 = l + g, x1 = w - r - g, y0 = t + g, y1 = h - b - g; let best = null;
  for (const [i, [pw, ph]] of SIZES.entries()) {
    if (i < SIZES.length - 1 && (pw > (x1 - x0) * 0.86 || ph + HEAD > (y1 - y0) * (w > h && h < 520 ? 0.62 : 0.34))) continue; const H = ph + HEAD, xs = new Set([x0, x1 - pw, (w - pw) / 2]), ys = new Set([y0, y1 - H]);
    if (near) { xs.add(near.x); xs.add(near.x + near.w - pw); xs.add(near.x + near.w / 2 - pw / 2); ys.add(near.y - H - 8); ys.add(near.y + near.h + 8); }
    for (const q of keep) { ys.add(q.y - H - g); ys.add(q.y + q.h + g); xs.add(q.x - pw - g); xs.add(q.x + q.w + g); }
    for (const X of xs) for (const Y of ys) {
      const x = Math.max(x0, Math.min(x1 - pw, X)), y = Math.max(y0, Math.min(y1 - H, Y)), q = { x, y, w: pw, h: H }; let bad = 0, soft = 0; for (const k of keep) bad += over(q, k, 4); for (const k of avoid) soft += over(q, k, 0);
      const far = near ? Math.hypot(x + pw / 2 - near.x - near.w / 2, y + H / 2 - near.y - near.h / 2) : 0, cost = (bad ? 1e6 + bad * 100 : 0) + (soft / (pw * H)) * 2600 + far + Math.min(x - x0, x1 - pw - x) * 3 + i * 130; if (!best || cost < best.cost) best = { x: Math.round(x), y: Math.round(y), w: pw, h: ph, clear: !bad, cost };
    }
  }
  return best;
}
