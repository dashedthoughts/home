// The pictures behind Redline's menu while the city is laid (media/redline/<map>.webp), taken from the real garage: node tools/redline-stills.cjs <built site> <out dir>
// The address in Shell.jsx ends in ?2: count it up after new pictures, or browsers go on showing the old ones.
// Run it again whenever VANTA GT, a garage or its light changes. Then tools/webp.py turns the JPEGs into WebP.
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'); const [root, out, only] = process.argv.slice(2);
const T = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webp': 'image/webp' };
const sv = http.createServer((q, r) => { let p = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html'; fs.readFile(p, (e, d) => { r.writeHead(e ? 404 : 200, { 'content-type': T[path.extname(p)] || 'application/octet-stream' }); r.end(d); }); }).listen(0, async () => {
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }); let bad = 0;
  for (const map of (only || 'tokyo,suzuka,kite,pass').split(',')) try {
    const p = await (await b.newContext({ viewport: { width: 1120, height: 630 } })).newPage(); await p.addInitScript((m) => localStorage.setItem('nc2:redline', JSON.stringify({ map: m, radio: 'synth', v: 2 })), map);
    await p.goto(`http://127.0.0.1:${sv.address().port}/#/play`); await p.waitForFunction(() => window.__redline && document.querySelector('.rl-still.gone'), null, { timeout: 150000 });
    const d = await p.evaluate(async () => { const g = window.__redline; g.stocking(true); g.pause(); g.fx.orbit = 0.55 + 0.42 * Math.sin(0.4); /* where the slow swing of the lens begins */ for (let i = 0; i < 3; i++) { await g.picture(); await new Promise((r) => setTimeout(r, 300)); } const f = new FileReader(), k = await g.picture(); return new Promise((r) => { f.onload = () => r(f.result); f.readAsDataURL(k); }); });
    fs.writeFileSync(path.join(out, `${map}.jpg`), Buffer.from(d.split(',')[1], 'base64')); console.log(map, await p.evaluate(() => window.__redline.mapId())); await p.context().close();
  } catch (e) { bad = 1; console.log(map, 'FAILED', e.message.slice(0, 200)); }
  await b.close(); sv.close(); process.exit(bad);
});
