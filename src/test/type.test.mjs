// every Japanese character on a sign or a page is in the small font files we serve
import { readFileSync, existsSync } from 'node:fs'; import assert from 'node:assert/strict'; import { chars } from '../tools/jp-chars.mjs';
const css = readFileSync('src/styles/type-jp.css', 'utf8'), has = new Set();
for (const m of css.matchAll(/U\+([0-9A-F]+)(?:-([0-9A-F]+))?/g)) for (let c = parseInt(m[1], 16); c <= parseInt(m[2] || m[1], 16); c++) has.add(c);
for (const m of css.matchAll(/url\('\.\/([^']+)'\)/g)) assert.ok(existsSync(`../${m[1]}`), `${m[1]} is missing`);
const miss = chars().filter((c) => !has.has(c.codePointAt(0))); assert.equal(miss.length, 0, `not in the font files: ${miss.join('')}. Run node tools/jp-type.mjs`);
assert.ok(!/Noto/.test(readFileSync('template.html', 'utf8')), 'the sixty files from Google are gone for good'); console.log(`ok: ${chars().length} characters, all served`);
