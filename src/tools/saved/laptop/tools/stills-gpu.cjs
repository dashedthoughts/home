// The pictures behind Redline's menu while the city is laid, taken from the real garage: node tools/redline-stills.cjs <built site> <out dir> [maps]
// Three for every map, <map>.jpg, <map>-low.jpg and <map>-tall.jpg: one for each lens in src/game/still.js, in the shape written there.
// Count VER up in still.js after new pictures, or browsers go on showing the old ones.
// Run it again whenever VANTA GT, a stage or its light changes. Then turn the JPEGs into media/redline/*.webp (quality 80).
const { chromium } = require('playwright-core'), http = require('http'), fs = require('fs'), path = require('path'); const [root, out, only] = process.argv.slice(2);
const T = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webp': 'image/webp' }, SIZES = { '': [1400, 700, 1], '-low': [1034, 470, 1], '-tall': [390, 844, 2] };
const sv = http.createServer((q, r) => { let p = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (/[\\/]$/.test(p)) p += 'index.html'; fs.readFile(p, (e, d) => { r.writeHead(e ? 404 : 200, { 'content-type': T[path.extname(p)] || 'application/octet-stream' }); r.end(d); }); }).listen(0, async () => {
  const { lensFor } = await import('../src/game/still.js'), b = await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-angle=d3d11'] }); let bad = 0;
  for (const map of (only || 'tokyo,suzuka,kite,pass').split(',')) try {
    const p = await (await b.newContext({ viewport: { width: 360, height: 180 } })).newPage(); /* small while the city is laid: a machine without a card draws every picture by hand */ await p.addInitScript((m) => localStorage.setItem('nc2:redline', JSON.stringify({ map: m, radio: 'synth', quality: 'high', v: 2 })), map);
    await p.goto(`http://127.0.0.1:${sv.address().port}/#/play`); await p.waitForFunction(() => window.__redline && document.querySelector('.rl-still.gone'), null, { timeout: 240000 });
    await p.evaluate(() => { const g = window.__redline; g.stocking(true); g.pause(); g.fx.orbit = 0.55 + 0.42 * Math.sin(0.4); /* where the slow swing of the lens begins */ });
    for (const [end, [vw, vh, k]] of Object.entries(SIZES)) {
      await p.setViewportSize({ width: vw * k, height: vh * k }); await p.waitForTimeout(400);
      const d = await p.evaluate(async (L) => { const g = window.__redline, c = document.querySelector('canvas.game-canvas, .game-canvas canvas'); g.frame(L); for (let i = 0; i < 2; i++) { g.advance(0); await new Promise((r) => setTimeout(r, 200)); } g.advance(0); return c.toDataURL('image/jpeg', 0.95); /* read before the page is shown: afterwards the canvas is empty */ }, lensFor(vw, vh));
      fs.writeFileSync(path.join(out, `${map}${end}.jpg`), Buffer.from(d.split(',')[1], 'base64')); console.log(map + end, await p.evaluate(() => window.__redline.mapId()));
    }
    await p.context().close();
  } catch (e) { bad = 1; console.log(map, 'FAILED', e.message.slice(0, 200)); }
  await b.close(); sv.close(); process.exit(bad);
});
