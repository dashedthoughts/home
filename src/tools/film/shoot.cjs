// Takes the pictures: node tools/film/shoot.cjs <build> <out dir> <mood> <shape> <first> <last> <every> <offset> [more of the page's address]
// <every> and <offset> share the work between several of these (3 0, 3 1, 3 2). Pictures already there are left alone, so it can be stopped and started.
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const [, , root, out, mood, shape, first, last, every = 1, off = 0, more = ''] = process.argv;
const [w, h] = (process.env.SIZE || (shape === 'tall' ? '1680x1200' : '2560x1440')).split('x').map(Number);
const type = { '.html': 'text/html', '.js': 'text/javascript' };
fs.mkdirSync(out, { recursive: true });
const server = http.createServer((q, r) => { const f = path.join(root, q.url.split('?')[0].replace(/\/$/, '/index.html')); fs.readFile(f, (e, d) => { r.writeHead(e ? 404 : 200, { 'content-type': type[path.extname(f)] || 'application/octet-stream' }); r.end(e ? '' : d); }); }).listen(0, async () => {
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  try {
    const p = await b.newPage({ viewport: { width: w, height: h } }); p.on('pageerror', (e) => console.log('PAGE', e.message)); p.on('console', (m) => { if (m.type() === 'error') console.log('LOG', m.text().slice(0, 600)); });
    await p.route('**/frame/*', async (r) => { fs.writeFileSync(path.join(out, path.basename(r.request().url())), r.request().postDataBuffer()); await r.fulfill({ status: 200, body: '' }); });
    await p.goto(`http://127.0.0.1:${server.address().port}/index.html?mood=${mood}&shape=${shape}${more}`); await p.waitForFunction(() => document.title === 'ready', null, { timeout: 240000 });
    const list = [], step = Number(process.env.STEP || 1); for (let i = +first, k = 0; i <= +last; i += step, k++) if (k % every === +off && !fs.existsSync(path.join(out, `${String(i).padStart(5, '0')}.jpg`))) list.push(i);
    const t0 = Date.now(); let k = 0;
    for (const i of list) { await p.evaluate(async (i) => { window.film.go(i); const c = document.getElementById('c'), f = await new Promise((ok) => c.toBlob(ok, 'image/jpeg', 0.96)); await fetch(`/frame/${String(i).padStart(5, '0')}.jpg`, { method: 'POST', body: f }); }, i); if (++k % 50 === 0 || k === 1) console.log(mood, shape, k, '/', list.length, ((Date.now() - t0) / k / 1000).toFixed(2), 's each'); }
    console.log('took', list.length, 'in', ((Date.now() - t0) / 1000).toFixed(0), 's'); if (process.env.EVAL) console.log(JSON.stringify(await p.evaluate(process.env.EVAL)));
  } finally { await b.close(); server.close(); }
});
