// every Japanese character on a sign or a page is in the font files we serve, each game's in its own, and nothing asks Google for type
import { readFileSync, existsSync } from 'node:fs'; import assert from 'node:assert/strict'; import { groups } from '../tools/jp-chars.mjs';
const faces = (f) => [...readFileSync(f, 'utf8').matchAll(/@font-face \{[^}]*url\('\.\/([^']+)'\)[^}]*unicode-range: ([^;]+);/g)].map((m) => {
  assert.ok(existsSync(`../${m[1]}`), `${m[1]} is missing`); const has = new Set();
  for (const r of m[2].matchAll(/U\+([0-9A-F]+)(?:-([0-9A-F]+))?/g)) for (let c = parseInt(r[1], 16); c <= parseInt(r[2] || r[1], 16); c++) has.add(c);
  return { file: m[1], has };
});
let n = 0;
for (const [k, s] of Object.entries(groups())) {
  const f = k === 'page' ? faces('src/styles/type.css').filter((x) => /noto-jp-page/.test(x.file)) : faces(`src/styles/type/${k}.css`);
  assert.equal(f.length, 1, `${k}: one file, so that asking for any of its signs brings them all`);
  const miss = [...s].filter((c) => !f[0].has.has(c.codePointAt(0))); n += s.length; assert.equal(miss.length, 0, `${k}, not in ${f[0].file}: ${miss.join('')}. Run node tools/type.mjs`);
}
for (const f of ['template.html', 'src/styles/tokens.css', 'src/styles/type.css']) assert.ok(!/fonts\.(googleapis|gstatic)/.test(readFileSync(f, 'utf8')), `${f} waits for Google again`);
console.log(`ok: ${n} characters over ${Object.keys(groups()).length} sets, all served from here`);
