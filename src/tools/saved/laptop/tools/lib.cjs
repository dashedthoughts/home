const { chromium } = require('playwright-core'), http = require('http'), fs = require('fs'), path = require('path');
const T = { '.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.webp':'image/webp','.woff2':'font/woff2','.mp4':'video/mp4','.jpg':'image/jpeg','.svg':'image/svg+xml','.png':'image/png','.pdf':'application/pdf' };
exports.serve = (root) => new Promise((ok) => { const base = path.resolve(root); const s = http.createServer((q, r) => {
  let p = path.resolve(base, '.' + decodeURIComponent(q.url.split('?')[0])); if (!p.startsWith(base)) { r.writeHead(403); return r.end(); }
  if (q.url.split('?')[0].endsWith('/')) p = path.join(p, 'index.html');
  fs.stat(p, (e, st) => { if (e || !st.isFile()) { r.writeHead(404); return r.end(); } const h = { 'content-type': T[path.extname(p).toLowerCase()] || 'application/octet-stream', 'accept-ranges': 'bytes' };
    const m = /bytes=(\d+)-(\d*)/.exec(q.headers.range || ''); if (m) { const a = +m[1], b = m[2] ? +m[2] : st.size - 1; r.writeHead(206, { ...h, 'content-range': `bytes ${a}-${b}/${st.size}`, 'content-length': b - a + 1 }); return fs.createReadStream(p, { start: a, end: b }).pipe(r); }
    r.writeHead(200, { ...h, 'content-length': st.size }); fs.createReadStream(p).pipe(r); }); }).listen(0, '127.0.0.1', () => ok({ url: `http://127.0.0.1:${s.address().port}/`, close: () => s.close() })); });
// chip: nvidia | intel. A throwaway profile, never the owner's own.
exports.open = async (chip, o = {}) => { const args = ['--disable-backgrounding-occluded-windows','--disable-renderer-backgrounding','--disable-background-timer-throttling','--disable-features=CalculateNativeWinOcclusion','--mute-audio','--no-first-run','--autoplay-policy=no-user-gesture-required', chip === 'intel' ? '--force_low_power_gpu' : '--force_high_performance_gpu', ...(o.args || [])];
  const b = await chromium.launch({ channel: 'chrome', headless: !!o.headless, args: [...args, ...(o.headless ? [] : ['--start-maximized'])] });
  const c = await b.newContext(o.size ? { viewport: o.size, deviceScaleFactor: o.dpr || 1 } : { viewport: null }); return { b, c, p: await c.newPage() }; };
