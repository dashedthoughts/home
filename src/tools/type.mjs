// Cuts the site's own font files into media/type and writes their sheets, so nothing waits for Google.
//   node tools/type.mjs     needs the network, and python with fonttools and brotli
// styles/type.css        Latin (one file per weight) and the few Japanese characters the pages show. In every page.
// styles/type/<game>.css  one Japanese file with everything that game shows. It comes with the game's sheet, and being
//                         declared later it wins, so asking for any one of its signs brings them all.
// styles/type/chhat.css   the code letters of Chhat, two weights in one file, cut to what scene.js and its page are written with
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { groups, read, sources } from './jp-chars.mjs';

const RAW = 'https://raw.githubusercontent.com/google/fonts/main/', TMP = process.env.TYPE_TMP || join(tmpdir(), 'site-type'), OUT = '../media/type', py = (m, ...a) => execFileSync('python3', ['-m', m, ...a], { stdio: ['ignore', 'ignore', 'inherit'] });
// family, weight, file, and the plain font of the visitor's machine that holds its place: Arial set to the same width and line
const LATIN = [
  ['Rajdhani', 500, 'ofl/rajdhani/Rajdhani-Medium.ttf', 'Arial'], ['Rajdhani', 600, 'ofl/rajdhani/Rajdhani-SemiBold.ttf', 'Arial Bold'], ['Rajdhani', 700, 'ofl/rajdhani/Rajdhani-Bold.ttf', 'Arial Bold'],
  ['Chakra Petch', 400, 'ofl/chakrapetch/ChakraPetch-Regular.ttf', 'Arial'], ['Chakra Petch', 500, 'ofl/chakrapetch/ChakraPetch-Medium.ttf', 'Arial'], ['Chakra Petch', 700, 'ofl/chakrapetch/ChakraPetch-Bold.ttf', 'Arial Bold'],
  ['Share Tech Mono', 400, 'ofl/sharetechmono/ShareTechMono-Regular.ttf', 'Courier New'], ['Bangers', 400, 'ofl/bangers/Bangers-Regular.ttf', 'Impact'], ['Permanent Marker', 400, 'apache/permanentmarker/PermanentMarker-Regular.ttf', 'Arial Bold'],
];
mkdirSync(TMP, { recursive: true }); mkdirSync(OUT, { recursive: true }); mkdirSync('src/styles/type', { recursive: true });
const get = async (f) => { const p = join(TMP, f.split('/').pop()); if (!existsSync(p)) { const r = await fetch(RAW + f); if (!r.ok) throw new Error(`${r.status} ${f}`); writeFileSync(p, Buffer.from(await r.arrayBuffer())); } return p; };
const spans = (cs) => { const r = []; for (const c of [...new Set(cs)].sort((a, b) => a - b)) if (r.length && c === r[r.length - 1][1] + 1) r[r.length - 1][1] = c; else r.push([c, c]); return r.map(([a, b]) => `U+${a.toString(16).toUpperCase()}${a === b ? '' : `-${b.toString(16).toUpperCase()}`}`).join(', '); };
const old = readdirSync(OUT).filter((f) => f.endsWith('.woff2')), made = new Map();
function cut(src, name, cs, bare) { // → file name with its own content in it, so it can be kept for good
  const t = join(TMP, 'cut.woff2'), m = JSON.parse(execFileSync('python3', ['-c', `
import sys,json
from fontTools import subset
from fontTools.ttLib import TTFont
src,out,cs=sys.argv[1],sys.argv[2],json.loads(sys.argv[3])
f=TTFont(src);have=set(f.getBestCmap());use=[c for c in cs if c in have]
o=subset.Options();o.flavor='woff2';o.hinting=sys.argv[4]=='1'
if sys.argv[6]=='1':o.layout_features=[] # no joined signs in the code
# Windows draws small Latin type by its hints
s=subset.Subsetter(o);s.populate(unicodes=use);s.subset(f)
for n in list(f['name'].names):
  if n.nameID in (1,3,4,6,16):n.string='SiteCut-'+sys.argv[5] # a changed font may not carry a reserved name
f.flavor='woff2';f.recalcTimestamp=False;f.save(out)
print(json.dumps(use))`, src, t, JSON.stringify(cs), /^noto/.test(name) ? '0' : '1', name, bare ? '1' : '0']).toString()), b = readFileSync(t);
  const file = `${name}-${createHash('sha256').update(b).digest('hex').slice(0, 8)}.woff2`;
  writeFileSync(`${OUT}/${file}`, b); made.set(file, b.length); return { file, range: spans(m) };
}
const place = (src, local) => execFileSync('python3', ['-c', `
import sys
from fontTools.ttLib import TTFont
f=TTFont(sys.argv[1]);c=f.getBestCmap();h=f['hmtx'];u=f['head'].unitsPerEm
T='the quick brown fox jumps over a lazy dog and an evening in Tokyo, by the Marketer Of CASE FILES 0123456789 '
w=sum(h[c[ord(x)]][0] for x in T)/u
# widths of Arial, Arial Bold, Courier New and Impact for the same words, in ems
import json
A=json.loads(sys.argv[2]);r=w/sum(A[x] for x in T);o=f['OS/2'];H=f['hhea'];typo=o.fsSelection&128
a,d,g=(o.sTypoAscender,-o.sTypoDescender,o.sTypoLineGap) if typo else (H.ascent,-H.descent,H.lineGap)
p=lambda v:('%.1f'%(v*100)).rstrip('0').rstrip('.')+'%'
print(f'size-adjust: {p(r)}; ascent-override: {p(a/u/r)}; descent-override: {p(d/u/r)}; line-gap-override: {p(g/u/r)};')`, src, JSON.stringify(WIDTH[local])]).toString().trim();
// Arial and its kin, from their published tables (units of 1/2048 em); Courier New is 0.6 em for everything
const ASCII = Array.from({ length: 95 }, (_, i) => String.fromCharCode(32 + i));
const tab = (s) => Object.fromEntries(s.split(' ').map((v, i) => [ASCII[i], v / 1000]));
const WIDTH = {
  Arial: tab('278 278 355 556 556 889 667 191 333 333 389 584 278 333 278 278 556 556 556 556 556 556 556 556 556 556 278 278 584 584 584 556 1015 667 667 722 722 667 611 778 722 278 500 667 556 833 722 778 667 778 722 667 611 722 667 944 667 667 611 278 278 278 469 556 333 556 556 500 556 556 278 556 556 222 222 500 222 833 556 556 556 556 333 500 278 556 500 722 500 500 500 334 260 334 584'),
  'Arial Bold': tab('278 333 474 556 556 889 722 238 333 333 389 584 278 333 278 278 556 556 556 556 556 556 556 556 556 556 333 333 584 584 584 611 975 722 722 722 722 667 611 778 722 278 556 722 611 833 722 778 667 778 722 667 611 722 667 944 667 667 611 333 278 333 584 556 333 556 611 556 611 556 333 611 611 278 278 556 278 889 611 611 611 611 389 556 333 611 556 778 556 556 500 389 280 389 584'),
  'Courier New': Object.fromEntries(ASCII.map((c) => [c, 0.6])),
};

const latin = [...Array(95).keys()].map((i) => i + 32).concat([...Array(96).keys()].map((i) => i + 160), [0x131, 0x152, 0x153, 0x2c6, 0x2da, 0x2dc, 0x2013, 0x2014, 0x2018, 0x2019, 0x201a, 0x201c, 0x201d, 0x201e, 0x2022, 0x2026, 0x2039, 0x203a, 0x20ac, 0x20b9, 0x2122, 0x2191, 0x2193, 0x2212, 0x2215]);
const more = new Set(), hindi = new Set(); // letters with a macron, a rupee sign, the word on the Chhat card
for (const n of sources()) for (const c of read(n)) { const k = c.codePointAt(0); if (k > 255 && k < 0x250) more.add(k); if (k >= 0x900 && k < 0x980) hindi.add(k); }
const face = (fam, w, f, range) => `@font-face { font-family: '${fam}'; font-weight: ${w}; font-display: swap; src: url('./media/type/${f}') format('woff2'); unicode-range: ${range}; }`;
const LOCAL = { Arial: ['Arial', 'Liberation Sans', 'Roboto'], 'Arial Bold': ['Arial Bold', 'Arial-BoldMT', 'Liberation Sans Bold', 'Roboto Bold'], 'Courier New': ['Courier New', 'CourierNewPSMT', 'Liberation Mono'] };
const hold = (fam, w, src, local) => `@font-face { font-family: '${fam} Hold'; font-weight: ${w}; src: ${LOCAL[local].map((n) => `local('${n}')`).join(', ')}; ${place(src, local)} unicode-range: U+20-7E; }`;
const css = [];
for (const [fam, w, path, local] of LATIN) {
  const src = await get(path), id = path.split('/').pop().replace('.ttf', '').toLowerCase(), c = cut(src, id, [...latin, ...more]);
  css.push(face(fam, w, c.file, c.range));
  if (fam === 'Rajdhani' && hindi.size) { const h = cut(src, `${id}-hi`, [...hindi]); css.push(face(fam, w, h.file, h.range)); }
  if (WIDTH[local]) css.push(hold(fam, w, src, local));
}
// (the big name keeps coming from cdnfonts: its licence is not open, so it is not ours to serve; Rajdhani holds its place)
const whole = await get('ofl/notosansjp/NotoSansJP%5Bwght%5D.ttf'), jp = join(TMP, 'jp-500-900.ttf'); if (!existsSync(jp)) py('fontTools.varLib.instancer', whole, 'wght=500:900', '-o', jp);
const G = groups(), codes = (s) => [...s].map((c) => c.codePointAt(0)), jpFace = (c) => face('Noto Sans JP', '500 900', c.file, c.range);
css.push(jpFace(cut(jp, 'noto-jp-latin', latin.filter((c) => c < 127 || [0xa5, 0xb7, 0xd7, 0x2018, 0x2019, 0x201c, 0x201d, 0x2026].includes(c)))), jpFace(cut(jp, 'noto-jp-page', codes(G.page))));
writeFileSync('src/styles/type.css', `/* Made by  node tools/type.mjs  (do not edit). Our own cuts of Rajdhani, Chakra Petch, Share Tech Mono, Bangers and Noto Sans JP
   (SIL Open Font License 1.1) and Permanent Marker (Apache License 2.0): see media/type/LICENSES.txt.
   "Hold" faces are the visitor's own Arial or Courier New at the same width and line height, so nothing moves when the real one lands. */\n${css.join('\n')}\n`);
for (const [k, s] of Object.entries(G)) if (k !== 'page') writeFileSync(`src/styles/type/${k}.css`, `/* Made by  node tools/type.mjs : every Japanese character ${k} shows, in one file */\n${jpFace(cut(jp, `noto-jp-${k}`, codes(s)))}\n`);
const code = await get('ofl/jetbrainsmono/JetBrainsMono%5Bwght%5D.ttf'), mono = join(TMP, 'code-400-500.ttf'); if (!existsSync(mono)) py('fontTools.varLib.instancer', code, 'wght=400:500', '-o', mono);
const written = codes(['src/pieces/chhat/scene.js', 'src/pages/Chhat.jsx'].map((f) => readFileSync(f, 'utf8')).join('')), chhat = cut(mono, 'jetbrainsmono', [...new Set([...latin.slice(0, 95), ...written])].filter((c) => c > 31), true);
writeFileSync('src/styles/type/chhat.css', `/* Made by  node tools/type.mjs : JetBrains Mono (SIL Open Font License 1.1), the letters of the Chhat page and its code */\n${face('JetBrains Mono', '400 500', chhat.file, chhat.range)}\n`);
for (const f of old) if (!made.has(f)) rmSync(`${OUT}/${f}`);
for (const [f, n] of made) console.log(f.padEnd(44), (n / 1024).toFixed(1).padStart(6), 'KB');
