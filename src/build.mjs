// Builds the site: index.html (CSS inlined) + assets/app-*.js. Heavy things (the 3D engine, each arcade game) are
// split into their own chunks, so the page paints before any of them download.
//   npm run build                      → ../index.html + ../assets/ (code, and one sheet per game) + ../p/ (one share page per case file)
//   OUT_DIR=/some/dir npm run build    → a private preview build there (media folders are symlinked in)
//   SKIP_GAMES=1 npm run build         → leave the arcade games out (used while they are being worked on)
import { build, transform } from 'esbuild';
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync, rmSync, mkdirSync, readdirSync, existsSync, symlinkSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, basename, resolve, sep } from 'node:path';
import { projects, caseStudies } from './src/data/content.js';
import { GAMES } from './src/games/registry.js';
import { ARTISTS } from './src/game/songs.js';
import { workers } from './tools/workers.mjs';
import { roads } from './tools/roads.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const SITE = join(here, '..');
const ROOT = process.env.OUT_DIR ? resolve(process.env.OUT_DIR) : SITE;
const OUT = join(ROOT, 'assets');
// In the page itself: what every page uses. A game's rules (and its Japanese letters) are a file of their own, see lib/chunks.js.
const CSS = ['type.css', 'tokens.css', 'site.css'], CSS_AFTER_PLAY = ['comic.css', 'arcade.css', ...['redline', 'kumite', 'kaze', 'machi', 'records', 'hall'].map((g) => `tricks/${g}.css`), 'type/chhat.css', 'chhat.css', 'wide.css', 'deck.css'];
const SHEETS = { chill: ['chill.css'], play: ['type/redline.css', 'play.css', 'games/redline-police.css', 'games/redline-phone.css'], photo: ['games/redline-photo.css'], speed: ['speed.css'], ...Object.fromEntries(['ito', 'kaze', 'kumite', 'machi'].map((g) => [g, [`type/${g}.css`, `games/${g}.css`]])) };

mkdirSync(ROOT, { recursive: true });
rmSync(OUT, { recursive: true, force: true });
mkdirSync(OUT, { recursive: true });
if (ROOT !== SITE) for (const f of ['cases', 'photos', 'poster.jpg', 'site.json', 'resume.pdf', '404.html', 'media']) {
  if (existsSync(join(SITE, f)) && !existsSync(join(ROOT, f))) symlinkSync(join(SITE, f), join(ROOT, f));
}
const cssOf = async (files) => (await transform(files.map((f) => readFileSync(join(here, 'src/styles', f), 'utf8')).join('\n'), { loader: 'css', minify: true, charset: 'utf8', legalComments: 'none' })).code.trim();
const sheets = {};
for (const [k, files] of Object.entries(SHEETS)) {
  const css = (await cssOf(files)).replace(/url\((["']?)\.\//g, 'url($1../'), f = `${k}-${createHash('sha256').update(css).digest('hex').slice(0, 8)}.css`;
  writeFileSync(join(OUT, f), css); sheets[k] = `./assets/${f}`;
}
// width by height of a plain (lossy) WebP picture, so the row of photos never jumps
const shapeOf = (f) => { const b = readFileSync(f); return b.toString('latin1', 12, 16) === 'VP8 ' ? +((b.readUInt16LE(26) & 0x3fff) / (b.readUInt16LE(28) & 0x3fff)).toFixed(3) : 1.5; };
const skipGames = {
  name: 'skip-games',
  setup(b) { b.onResolve({ filter: /games\/registry\.js$/ }, () => ({ path: join(here, 'src/games/registry.stub.js') })); },
};
// `import text from './file.js?raw'` gives the file's text (the Chhat piece shows its own source).
// Only files inside src/ can be read this way.
const rawText = {
  name: 'raw-text',
  setup(b) {
    b.onResolve({ filter: /\?raw$/ }, (a) => {
      const path = resolve(a.resolveDir, a.path.slice(0, -'?raw'.length));
      if (!path.startsWith(join(here, 'src') + sep)) return { errors: [{ text: `?raw only reads files inside src/: ${a.path}` }] };
      return { path, namespace: 'raw-text' };
    });
    b.onLoad({ filter: /.*/, namespace: 'raw-text' }, (a) => ({ contents: readFileSync(a.path, 'utf8'), loader: 'text' }));
  },
};
// NEON KUMITE's four bodies (three modelled, .fig; RIN made of pictures, .pic with its two sheets, photo.js): the title draws two of them, as soon as the game runs (lib/stock.js fetches them ahead, with the number the game asks for)
const picV = /V = '(\?v=\d+)'/.exec(readFileSync(join(here, 'src/games/kumite/photo.js'), 'utf8'))?.[1], figV = /media\/kumite\/\$\{id\}\.fig(\?v=\d+)/.exec(readFileSync(join(here, 'src/games/kumite/figure.js'), 'utf8'))?.[1], figs = figV && picV ? readdirSync(join(SITE, 'media/kumite')).filter((f) => /\.(fig|pic)$/.test(f)).sort().flatMap((f) => (f.endsWith('.fig') ? [f + figV] : [f, f.replace('.pic', '-p-s.webp'), f.replace('.pic', '-pn-s.webp')].map((q) => q + picV))).map((f) => `media/kumite/${f}`) : [];
if (!figs.length) console.warn('lib/stock.js: the bodies of NEON KUMITE have another address now, they are not fetched ahead (build.mjs, figV and picV)');
const apart = await workers(here, OUT, !process.env.SKIP_GAMES); // what runs on a thread of its own
const result = await build({
  entryPoints: { app: join(here, 'src/main.jsx'), first: join(here, 'src/first.js'), shop: join(here, 'src/game/render/shop.worker.js') }, // and the thread that makes the long shapes of the driving game: it shares the chunks
  bundle: true,
  splitting: true,
  format: 'esm',
  outdir: OUT,
  entryNames: '[name]-[hash]',
  chunkNames: 'chunk-[hash]',
  minify: true,
  jsx: 'automatic', // REQUIRED: classic transform → "React is not defined"
  // the photo folder as it was at build time: the strip shows these at once, then asks GitHub for anything newer
  define: {
    ...apart,
    __ROADS__: JSON.stringify(JSON.stringify(await roads())), // what the game would otherwise work out about its roads on every visit. As a string: an object would be put into a file that every page loads
    'process.env.NODE_ENV': '"production"',
    __SHEETS__: JSON.stringify(sheets),
    __FIRST__: JSON.stringify(figs.length ? { kumite: figs } : {}),
    __SMALL__: JSON.stringify(existsSync(join(SITE, 'media/photos')) ? Object.fromEntries(readdirSync(join(SITE, 'media/photos')).filter((f) => f.endsWith('-800.webp')).map((f) => f.slice(0, -9)).map((f) => [f, [shapeOf(join(SITE, 'media/photos', f + '-800.webp')), existsSync(join(SITE, 'media/photos', f + '-1200.webp')) && existsSync(join(SITE, 'media/photos', f + '-1600.webp')) ? 1 : 0]])) : {}),
    __PHOTOS__: JSON.stringify(existsSync(join(SITE, 'photos')) ? readdirSync(join(SITE, 'photos')).filter((f) => /\.(jpe?g|png|gif|webp|avif)$/i.test(f)).sort() : []),
  },
  target: ['es2020'],
  legalComments: 'none',
  metafile: true,
  logLevel: 'warning',
  loader: { '.json': 'json', '.glsl': 'text' },
  plugins: process.env.SKIP_GAMES ? [rawText, skipGames] : [rawText],
});
const entry = Object.keys(result.metafile.outputs).find((f) => basename(f).startsWith('app-') && f.endsWith('.js'));
const ride = Object.keys(result.metafile.outputs).find((f) => basename(f).startsWith('first-') && f.endsWith('.js')); // the film of the home page, before anything else
const tpl = readFileSync(join(here, 'template.html'), 'utf8');
for (const k of ['/*__CSS__*/', '/*__CSS_AFTER_PLAY__*/', '__ENTRY__', '__RIDE__', '"__AHEAD__"', '__STILL__', '"__ARTISTS__"', '"__PRELOAD__"', '<!--__STATIC__-->', '<!--__BAR__-->', '"__COVERS__"']) if (!tpl.includes(k)) throw new Error('template placeholder missing: ' + k);

// The chunks the entry always needs, announced by the head script so they download side by side, behind the first picture.
const outs = result.metafile.outputs, needs = (from, have = new Set()) => { const need = new Set(); (function walk(f) { if (need.has(f) || have.has(f)) return; need.add(f); for (const i of outs[f].imports) if (i.kind === 'import-statement' && !i.external) walk(i.path); })(from); return need; };
const first = needs(entry), url = (f) => `./assets/${basename(f)}`;
const preload = [...first].filter((f) => f !== entry).map(url); // no preload for the type: the words are in the page, so it is asked for at once anyway, and a preload would hold the first paint back for it
// The same for a deep link, whose page is one step further: the head script looks the address up here.
const chunk = (src) => Object.keys(outs).find((f) => outs[f].entryPoint && resolve(outs[f].entryPoint) === join(here, 'src', src));
const ahead = { _shop: [basename(Object.keys(outs).find((f) => basename(f).startsWith('shop-') && f.endsWith('.js')))] }; // a worker, by its name: render/shop.js opens it. No address has a _ in it, so nobody fetches it ahead
for (const [k, srcs] of Object.entries({ '': ['pages/Home.jsx'], p: ['pages/Project.jsx'], system: ['pages/System.jsx'], chill: ['pages/Chill.jsx'], arcade: ['pages/Arcade.jsx'], chhat: ['pages/Chhat.jsx'], speed: ['pages/Speed.jsx'], records: ['pages/Records.jsx'], play: ['pages/Play.jsx', 'components/Deck.jsx', 'game/Shell.jsx', 'game/engine.js'], ...Object.fromEntries(['ito', 'kaze', 'kumite', 'machi'].map((g) => [g, ['pages/GameHost.jsx', `games/${g}/index.jsx`, `games/${g}/engine.js`]])) })) {
  const need = new Set(); for (const s of srcs) { const f = chunk(s); if (f) for (const x of needs(f, first)) need.add(basename(x)); }
  ahead[k] = k ? [...need] : [...new Set([...needs(ride, first)].map((f) => basename(f)).concat([...need]))]; if (sheets[k]) ahead[k].push(basename(sheets[k]));
}

// The first screen as plain HTML (src/static.jsx), so the name is there before any script is. React replaces it.
const still = await build({ entryPoints: [join(here, 'src/static.jsx')], bundle: true, write: false, format: 'esm', platform: 'neutral', mainFields: ['module', 'main'], jsx: 'automatic', minify: true, external: ['*/game/engine.js', '*/index.jsx'], define: { 'process.env.NODE_ENV': '"production"' }, logLevel: 'warning' });
const { default: hero, bar, covers } = await import('data:text/javascript;base64,' + Buffer.from(still.outputFiles[0].text).toString('base64'));

// REDLINE's first picture, the record, is painted by the page itself, with the same drawing as in the game.
const STILL = (await build({ entryPoints: [join(here, 'src/lib/deckstill.js')], bundle: true, write: false, format: 'iife', globalName: 'S', minify: true, target: 'es2020', logLevel: 'warning' })).outputFiles[0].text.trim().replace(/^var S=/, '').replace(/;$/, '');

const html = tpl.split('/*__CSS__*/').join(await cssOf(CSS)).split('/*__CSS_AFTER_PLAY__*/').join(await cssOf(CSS_AFTER_PLAY)).split('"__AHEAD__"').join(JSON.stringify(ahead)).split('__STILL__').join(STILL).split('"__ARTISTS__"').join(JSON.stringify(ARTISTS)).split('__RIDE__').join('./assets/' + basename(ride)).split('__ENTRY__').join('./assets/' + basename(entry)).split('"__PRELOAD__"').join(JSON.stringify(preload)).split('<!--__STATIC__-->').join(hero).split('<!--__BAR__-->').join(bar).split('"__COVERS__"').join(JSON.stringify(covers));
writeFileSync(join(ROOT, 'index.html'), html);

// sw.js: keeps what has been fetched for the next visit (src/sw.js says how)
const pics = createHash('sha256'); for (const d of ['cases', 'media', 'photos']) if (existsSync(join(SITE, d))) for (const f of readdirSync(join(SITE, d), { recursive: true }).map(String).sort()) if (/\.(webp|avif|jpe?g|png|gif|svg)$/i.test(f)) pics.update(f).update(readFileSync(join(SITE, d, f)));
const early = new Set([basename(entry), ...[...first].map((f) => basename(f)), ...['', 'p', 'arcade'].flatMap((k) => ahead[k])]);
writeFileSync(join(ROOT, 'sw.js'), (await transform(readFileSync(join(here, 'src/sw.js'), 'utf8'), { target: 'es2020', legalComments: 'none', minifySyntax: true, define: { __SW_FILES__: JSON.stringify(readdirSync(OUT).sort()), __SW_FIRST__: JSON.stringify([...early]), __SW_PICS__: JSON.stringify(pics.digest('hex').slice(0, 8)) } })).code);

// p/<slug>/: a tiny page per case file. Chat apps and LinkedIn never see what follows a '#', so this is the address
// people share: it carries the file's own title and picture, then hands the visitor to the real page.
const LIVE = 'https://dashedthoughts.github.io/home/';
const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const cardFor = (slug) => { // a made card (tall decks crop badly), else the project's own cover, else the first slide
  const deck = (caseStudies[slug] || []).find((b) => b[0] === 'deck')?.[1];
  return [`cases/${slug}/share.jpg`, `cases/${slug}/cover.jpg`, deck && `${deck.dir}/${deck.files[0]}.jpg`, 'poster.jpg'].find((f) => f && existsSync(join(SITE, f)));
};
rmSync(join(ROOT, 'p'), { recursive: true, force: true });
for (const { slug } of projects) { const d = (caseStudies[slug] || []).find((b) => b[0] === 'deck')?.[1], f = existsSync(join(SITE, `cases/${slug}/cover-800.webp`)) ? `cases/${slug}/cover` : d && `${d.dir}/${d.files[0]}`; if (f && !existsSync(join(SITE, `${f}-480.webp`))) throw new Error(`${f}-480.webp is missing: python3 tools/webp.py`); }
const side = GAMES.find((g) => g.id === 'records'); // the record player has an address to share too
for (const { slug, title, tagline, at = `p/${slug}`, card = cardFor(slug) } of [...projects, ...(side ? [{ slug: 'records', title: side.title, tagline: side.tagline, at: 'records', card: existsSync(join(SITE, 'media/arcade/records.jpg')) ? 'media/arcade/records.jpg' : 'poster.jpg' }] : [])]) {
  const t = esc(`${title} · Anuraag Dash`), d = esc(tagline), to = `../../#/${at}`;
  mkdirSync(join(ROOT, 'p', slug), { recursive: true });
  writeFileSync(join(ROOT, 'p', slug, 'index.html'), `<!doctype html>
<html lang="en"><head><meta charset="utf-8"/><meta name="viewport" content="width=device-width,initial-scale=1"/>
<title>${t}</title>
<meta name="description" content="${d}"/>
<link rel="canonical" href="${LIVE}p/${slug}/"/>
<meta property="og:type" content="article"/><meta property="og:site_name" content="Anuraag Dash"/>
<meta property="og:title" content="${t}"/><meta property="og:description" content="${d}"/>
<meta property="og:url" content="${LIVE}p/${slug}/"/><meta property="og:image" content="${LIVE}${card}"/>
<meta name="twitter:card" content="summary_large_image"/>
<script>location.replace('${to}')</script>
<style>body{margin:0;min-height:100vh;display:grid;place-content:center;background:#0d0d0d;color:#f5f2ea;font:18px/1.5 system-ui,sans-serif}a{color:#fcee0a}</style>
</head><body><p><a href="${to}">Open ${esc(title)}</a></p></body></html>
`);
}
for (const [f, o] of Object.entries(result.metafile.outputs)) console.log(`${basename(f).padEnd(28)} ${(o.bytes / 1024).toFixed(0).padStart(5)} KB`);
for (const f of Object.values(sheets)) console.log(`${basename(f).padEnd(28)} ${(readFileSync(join(ROOT, f)).length / 1024).toFixed(0).padStart(5)} KB`);
console.log(`index.html ${(html.length / 1024).toFixed(0)} KB (CSS inlined) → ${ROOT}`);
