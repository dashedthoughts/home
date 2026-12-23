// Fetches Noto Sans JP (SIL Open Font License 1.1) with only the characters the site uses, as a few small files in media/type,
// and writes src/styles/type-jp.css.   node tools/jp-type.mjs   (needs the network)
import { readFileSync, writeFileSync, readdirSync, mkdirSync, rmSync } from 'node:fs';
import { chars } from './jp-chars.mjs';
const N = 170, LATIN = Array.from({ length: 95 }, (_, i) => String.fromCharCode(32 + i)).join('') + '¥·×–—‘’“”…', T = [...chars()], parts = [LATIN]; for (let i = 0; i < T.length; i += N) parts.push(T.slice(i, i + N).join(''));
const UA = { 'User-Agent': 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0 Safari/537.36' }, OUT = '../media/type', css = [];
const range = (s) => { const r = []; for (const c of [...new Set([...s].map((x) => x.codePointAt(0)))].sort((a, b) => a - b)) if (r.length && c === r[r.length - 1][1] + 1) r[r.length - 1][1] = c; else r.push([c, c]); const h = (x) => x.toString(16).toUpperCase(); return r.map(([a, b]) => (a === b ? `U+${h(a)}` : `U+${h(a)}-${h(b)}`)).join(', '); };
const files = [];
for (const [i, p] of parts.entries()) {
  const c = await (await fetch(`https://fonts.googleapis.com/css2?family=Noto+Sans+JP:wght@500..900&text=${encodeURIComponent(p)}`, { headers: UA })).text(), u = [...c.matchAll(/url\((https[^)]+)\)/g)];
  if (u.length !== 1) throw new Error(`part ${i}: ${u.length} files instead of one. Make N smaller`);
  files.push(Buffer.from(await (await fetch(u[0][1], { headers: UA })).arrayBuffer()));
  css.push(`@font-face { font-family: 'Noto Sans JP'; font-weight: 500 900; font-display: swap; src: url('./media/type/noto-jp-${i}.woff2') format('woff2'); unicode-range: ${range(p)}; }`);
}
mkdirSync(OUT, { recursive: true }); for (const f of readdirSync(OUT)) if (/^noto-jp-\d+\.woff2$/.test(f)) rmSync(`${OUT}/${f}`);
files.forEach((b, i) => writeFileSync(`${OUT}/noto-jp-${i}.woff2`, b));
const head = readFileSync('src/styles/type-jp.css', 'utf8').split('@font-face')[0]; writeFileSync('src/styles/type-jp.css', head + css.join('\n') + '\n');
console.log(files.length, 'files,', Math.round(files.reduce((a, b) => a + b.length, 0) / 1024), 'KB,', T.length, 'characters');
