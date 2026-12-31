// On Windows every shader goes through Direct3D. Its compiler refuses a loop that can stop early and reads a shadow (X3511), the browser says all is well,
// and whatever wears the shader is never drawn. 27 Dec 2026: half the game was gone on every Windows machine and nobody here saw it. This reads the text of the shaders and lets no such loop in.
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
const src = fileURLToPath(new URL('../src/', import.meta.url)), files = (d) => readdirSync(d).flatMap((n) => { const p = join(d, n); return statSync(p).isDirectory() ? files(p) : /\.jsx?$/.test(n) ? [p] : []; });
/** the body of every loop in a text */
export function loops(t) {
  const out = []; for (const m of t.matchAll(/\bfor\s*\(\s*(?:int|float)\b/g)) {
    let i = t.indexOf('(', m.index), n = 0; do { n += t[i] === '(' ? 1 : t[i] === ')' ? -1 : 0; i++; } while (n && i < t.length);
    while (/\s/.test(t[i])) i++; const a = i; if (t[i] !== '{') { out.push(t.slice(a, t.indexOf(';', a) + 1)); continue; }
    n = 0; do { n += t[i] === '{' ? 1 : t[i] === '}' ? -1 : 0; i++; } while (n && i < t.length); out.push(t.slice(a, i)); }
  return out;
}
/** what is wrong with a text. Every function that reads a shadow counts as a read itself */
export function bad(t, names) {
  const fns = new Set(); for (let more = true; more;) { more = false; for (const m of t.matchAll(/\b(?:float|vec[234]|void)\s+(\w+)\s*\([^;{)]*\)\s*\{/g)) { let i = m.index + m[0].length - 1, n = 0; const a = i; do { n += t[i] === '{' ? 1 : t[i] === '}' ? -1 : 0; i++; } while (n && i < t.length); if (!fns.has(m[1]) && m[1] !== 'main' && reads(t.slice(a, i), names, fns)) { fns.add(m[1]); more = true; } } }
  return loops(t).filter((b) => /\b(break|return|continue|discard)\b/.test(b) && reads(b, names, fns));
}
const reads = (b, names, fns) => names.some((n) => new RegExp(`(?:texture\\w*|\\$\\{LOOK\\})\\(\\s*${n}\\b`).test(b)) || [...fns].some((f) => new RegExp(`\\b${f}\\s*\\(`).test(b));
let fail = 0; const ok = (c, m) => { console.log(`${c ? 'ok  ' : 'FAIL'} ${m}`); if (!c) fail++; };

const old = 'uniform highp sampler2DShadow tSun; float m(vec3 q){ float s = 0.; for (int i = 0; i < 8; i++) { float f = float(i); if (f >= N) break; s += textureLod(tSun, q, 0.); } return s; }';
ok(bad(old, ['tSun']).length === 1, 'the loop that broke it is caught');
ok(bad('float seen(vec3 q){ return textureLod(tSun, q, 0.); } void main(){ for (int i = 0; i < 4; i++) { if (i > n) break; a += seen(q); } }', ['tSun']).length === 1, 'and when the read hides in a function');
ok(bad('void main(){ for (int i = 0; i < 6; i++) { g += textureLod(tSun, q, 0.); } }', ['tSun']).length === 0, 'a loop that always runs to its end may read');
const all = files(src).map((p) => [p.slice(src.length).replaceAll('\\', '/'), readFileSync(p, 'utf8')]), names = [...new Set(all.flatMap(([, t]) => [...t.matchAll(/sampler2DShadow\s+([\w\s,]+);/g)].flatMap((m) => m[1].split(',').map((x) => x.trim()))))];
ok(names.includes('tSun') && names.includes('tSunCar'), `the shadows of the game: ${names.join(', ')}`);
// the shared text goes into many shaders: the names of its functions count everywhere
const shared = all.find(([p]) => p.endsWith('render/sun.js'))[1];
const hits = all.flatMap(([p, t]) => { const g = t === shared ? t : `${/\bsunSeen(Fast)?\b/.test(t) ? 'float sunSeen(vec3 a){ return textureLod(tSun, a, 0.); } float sunSeenFast(vec3 a){ return textureLod(tSun, a, 0.); }' : ''}${t}`; return bad(g, names).map((b) => `${p}: ${b.slice(0, 90)}`); });
ok(!hits.length, `no loop that can stop early reads a shadow${hits.length ? `\n     ${hits.join('\n     ')}` : ''}`);
if (fail) { console.log(`${fail} failed`); process.exit(1); } console.log('windows: all good');
