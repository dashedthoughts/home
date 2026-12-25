// node studio.cjs <out.png> '<json spec>' ['<out2.png>' '<spec2>' ...]   (from src/, needs playwright on NODE_PATH)
const fs = require('fs'), path = require('path'), pw = require('playwright');
const { buildSync } = require(path.join(__dirname, '../../../../node_modules/esbuild'));
(async () => {
  const js = buildSync({ entryPoints: [path.join(__dirname, 'studio.js')], bundle: true, write: false, format: 'iife', target: 'es2020', loader: { '.json': 'json' }, nodePaths: [path.join(__dirname, '../../../../node_modules')] }).outputFiles[0].text;
  const b = await pw.chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage();
  p.on('console', (m) => { if (m.type() !== 'log' && !/GPU stall/.test(m.text())) console.log(m.type(), m.text().slice(0, 1800)); }); p.on('pageerror', (e) => console.log('PAGEERR', e.message, e.stack?.slice(0, 600)));
  await p.setContent('<html><body></body></html>'); await p.addScriptTag({ content: js });
  await p.evaluate(() => window.studio.ready);
  const a = process.argv.slice(2);
  for (let i = 0; i < a.length; i += 2) { const url = await p.evaluate((s) => window.studio.sheet(JSON.parse(s)), a[i + 1]); fs.writeFileSync(a[i], Buffer.from(url.split(',')[1], 'base64')); console.log(a[i]); }
  await b.close();
})();
