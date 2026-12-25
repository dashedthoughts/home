// node tools/kumite-paint/run.mjs <who> [scale] [outdir]   paints one portrait (900 by 1100 at scale) and writes a PNG
import { createRequire } from 'node:module'; import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'; import { dirname, join } from 'node:path'; import { fileURLToPath } from 'node:url';
const { chromium } = createRequire(import.meta.url)('playwright'), here = dirname(fileURLToPath(import.meta.url)), [who, k = '1.2', out = '.'] = process.argv.slice(2); mkdirSync(out, { recursive: true });
const b = await chromium.launch(), p = await b.newPage(); p.on('pageerror', (e) => console.log('ERROR', e.message)); p.on('console', (m) => console.log(m.text()));
for (const f of ['engine.js', 'face.js', `${who}.js`]) await p.addScriptTag({ content: readFileSync(join(here, f), 'utf8') });
const t = Date.now(), url = await p.evaluate((q) => { const c = paint(Studio(q)); return c.toDataURL('image/png'); }, +k); writeFileSync(join(out, `${who}.png`), Buffer.from(url.split(',')[1], 'base64')); await b.close(); console.log(`${who} painted in ${((Date.now() - t) / 1000).toFixed(1)} s`);
