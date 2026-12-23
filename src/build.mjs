// Builds the site: index.html (CSS inlined) + assets/app-*.js. Heavy things (the 3D engine, each arcade game) are
// split into their own chunks, so the page paints before any of them download.
//   npm run build                      → ../index.html + ../assets/ + ../p/ (one share page per case file)
//   OUT_DIR=/some/dir npm run build    → a private preview build there (media folders are symlinked in)
//   SKIP_GAMES=1 npm run build         → leave the arcade games out (used while they are being worked on)
import { build } from 'esbuild';
import { readFileSync, writeFileSync, rmSync, mkdirSync, readdirSync, existsSync, symlinkSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, basename, resolve, sep } from 'node:path';
import { projects, caseStudies } from './src/data/content.js';

const here = dirname(fileURLToPath(import.meta.url));
const SITE = join(here, '..');
const ROOT = process.env.OUT_DIR ? resolve(process.env.OUT_DIR) : SITE;
const OUT = join(ROOT, 'assets');
const gameCss = existsSync(join(here, 'src/styles/games')) ? readdirSync(join(here, 'src/styles/games')).filter((f) => f.endsWith('.css')).sort().map((f) => 'src/styles/games/' + f) : [];
const CSS = ['src/styles/type-jp.css', 'src/styles/tokens.css', 'src/styles/site.css', 'src/styles/play.css', 'src/styles/comic.css', 'src/styles/arcade.css', 'src/styles/chhat.css', ...gameCss].filter((f) => existsSync(join(here, f)));

mkdirSync(ROOT, { recursive: true });
rmSync(OUT, { recursive: true, force: true });
mkdirSync(OUT, { recursive: true });
if (ROOT !== SITE) for (const f of ['cases', 'photos', 'poster.jpg', 'site.json', 'resume.pdf', '404.html', 'media']) {
  if (existsSync(join(SITE, f)) && !existsSync(join(ROOT, f))) symlinkSync(join(SITE, f), join(ROOT, f));
}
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
const result = await build({
  entryPoints: { app: join(here, 'src/main.jsx') },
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
    'process.env.NODE_ENV': '"production"',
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
const css = CSS.map((f) => readFileSync(join(here, f), 'utf8')).join('\n');
const tpl = readFileSync(join(here, 'template.html'), 'utf8');
for (const k of ['/*__CSS__*/', '__ENTRY__', '<!--__PRELOAD__-->', '<!--__STATIC__-->']) if (!tpl.includes(k)) throw new Error('template placeholder missing: ' + k);

// The chunks the entry always needs, announced in the head so they download side by side.
const need = new Set();
(function walk(f) { for (const i of result.metafile.outputs[f].imports) if (i.kind === 'import-statement' && !i.external && !need.has(i.path)) { need.add(i.path); walk(i.path); } })(entry);
const preload = [...need].map((f) => `<link rel="modulepreload" href="./assets/${basename(f)}"/>`).join('');

// The first screen as plain HTML (src/static.jsx), so the name is there before any script is. React replaces it.
const still = await build({ entryPoints: [join(here, 'src/static.jsx')], bundle: true, write: false, format: 'esm', platform: 'neutral', mainFields: ['module', 'main'], jsx: 'automatic', minify: true, external: ['*/game/engine.js'], define: { 'process.env.NODE_ENV': '"production"' }, logLevel: 'warning' });
const { default: hero } = await import('data:text/javascript;base64,' + Buffer.from(still.outputFiles[0].text).toString('base64'));

const html = tpl.split('/*__CSS__*/').join(css).split('__ENTRY__').join('./assets/' + basename(entry)).split('<!--__PRELOAD__-->').join(preload).split('<!--__STATIC__-->').join(hero);
writeFileSync(join(ROOT, 'index.html'), html);

// p/<slug>/: a tiny page per case file. Chat apps and LinkedIn never see what follows a '#', so this is the address
// people share: it carries the file's own title and picture, then hands the visitor to the real page.
const LIVE = 'https://dashedthoughts.github.io/home/';
const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const cardFor = (slug) => { // a made card (tall decks crop badly), else the project's own cover, else the first slide
  const deck = (caseStudies[slug] || []).find((b) => b[0] === 'deck')?.[1];
  return [`cases/${slug}/share.jpg`, `cases/${slug}/cover.jpg`, deck && `${deck.dir}/${deck.files[0]}.jpg`, 'poster.jpg'].find((f) => f && existsSync(join(SITE, f)));
};
rmSync(join(ROOT, 'p'), { recursive: true, force: true });
for (const { slug, title, tagline } of projects) {
  const t = esc(`${title} · Anuraag Dash`), d = esc(tagline), to = `../../#/p/${slug}`;
  mkdirSync(join(ROOT, 'p', slug), { recursive: true });
  writeFileSync(join(ROOT, 'p', slug, 'index.html'), `<!doctype html>
<html lang="en"><head><meta charset="utf-8"/><meta name="viewport" content="width=device-width,initial-scale=1"/>
<title>${t}</title>
<meta name="description" content="${d}"/>
<link rel="canonical" href="${LIVE}p/${slug}/"/>
<meta property="og:type" content="article"/><meta property="og:site_name" content="Anuraag Dash"/>
<meta property="og:title" content="${t}"/><meta property="og:description" content="${d}"/>
<meta property="og:url" content="${LIVE}p/${slug}/"/><meta property="og:image" content="${LIVE}${cardFor(slug)}"/>
<meta name="twitter:card" content="summary_large_image"/>
<script>location.replace('${to}')</script>
<style>body{margin:0;min-height:100vh;display:grid;place-content:center;background:#0d0d0d;color:#f5f2ea;font:18px/1.5 system-ui,sans-serif}a{color:#fcee0a}</style>
</head><body><p><a href="${to}">Open ${esc(title)}</a></p></body></html>
`);
}
for (const [f, o] of Object.entries(result.metafile.outputs)) console.log(`${basename(f).padEnd(28)} ${(o.bytes / 1024).toFixed(0).padStart(5)} KB`);
console.log(`index.html ${(html.length / 1024).toFixed(0)} KB (CSS inlined) → ${ROOT}`);
