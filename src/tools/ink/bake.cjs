// Bakes one flipbook. One scale and one offset for all its drawings, measured over all of them, so nothing jitters
const { createCanvas } = require('./canvas.cjs'), M = 680, O = 90; // the work area: 680 units, the drawings begin at 90, 90
/** fn(g, i) draws the i-th of n. pad: clear pixels round it, or its neighbour bleeds in when it is small. squash: how high against how wide. */
exports.fit = (fn, n, w, h, pad = 8, squash = 1) => {
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; const paint = (g, i) => { g.translate(O, O); g.scale(1, squash); fn(g, i); };
  for (let i = 0; i < n; i++) { const c = createCanvas(M, M), g = c.getContext('2d'); paint(g, i); const a = g.getImageData(0, 0, M, M).data; for (let y = 0; y < M; y++) for (let x = 0; x < M; x++) if (a[(y * M + x) * 4 + 3] > 8) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); } }
  const bw = x1 - x0 + 1, bh = y1 - y0 + 1, s = Math.min((w - 2 * pad) / bw, (h - 2 * pad) / bh), ox = (w - bw * s) / 2 - x0 * s, oy = (h - bh * s) / 2 - y0 * s, K = 3, cells = [];
  for (let i = 0; i < n; i++) { const c = createCanvas(w * K, h * K), g = c.getContext('2d'); g.scale(K, K); g.translate(ox, oy); g.scale(s, s); paint(g, i); const d = createCanvas(w, h), q = d.getContext('2d'); q.imageSmoothingQuality = 'high'; q.drawImage(c, 0, 0, w, h); cells.push(d); }
  return { cells, map: (x, y) => [((x + O) * s + ox) / w, ((y * squash + O) * s + oy) / h], box: [(x0 * s + ox) / w, (y0 * s + oy) / h, ((x1 + 1) * s + ox) / w, ((y1 + 1) * s + oy) / h] }; // box: what of a cell is ever drawn on
};
