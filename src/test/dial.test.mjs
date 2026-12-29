// The speed on a phone (Dials.jsx, play.css, games/redline-phone.css): one small plate, never more than 90 x 44 px on any of them, with the figure, the gear and the revs, and nothing on it that a button
// says already. How it lies on the glass beside everything else is measured in a real browser: test/redline-phone.cjs.   node test/dial.test.mjs
import assert from 'node:assert/strict'; import { build } from 'esbuild'; import { readFileSync } from 'node:fs'; import { createRequire } from 'node:module'; import { fileURLToPath } from 'node:url';
const at = (f) => fileURLToPath(new URL(`../src/${f}`, import.meta.url)), css = (f) => readFileSync(at(f), 'utf8').replace(/\/\*[\s\S]*?\*\//g, ''), say = (t) => console.log('ok', t), MOST = [90, 44];

// ---- what stands on it
const out = await build({ stdin: { contents: "import { createElement as h } from 'react'; import { renderToStaticMarkup as r } from 'react-dom/server'; import Dials from './src/game/Dials.jsx'; export const draw = (p) => r(h(Dials, p));", resolveDir: fileURLToPath(new URL('..', import.meta.url)), loader: 'jsx' }, bundle: true, write: false, format: 'cjs', platform: 'node', jsx: 'automatic', logLevel: 'silent' });
const mod = { exports: {} }; new Function('module', 'exports', 'require', out.outputFiles[0].text)(mod, mod.exports, createRequire(import.meta.url)); const { draw } = mod.exports, phone = draw({ touch: true, metric: true }), desk = draw({ touch: false, metric: true });
assert.match(phone, /rl-speed.*<em>1<\/em><span>km\/h<\/span>.*<b>0<\/b>/); assert.match(phone, /class="rl-revs"/); assert.match(draw({ touch: true, metric: false }), /mph/); say('the figure, the gear, the unit and the revs');
for (const k of ['rl-nos', 'rl-tyre', 'rl-slow', 'Nitrous', 'Slow time']) { assert.ok(!phone.includes(k), `${k} is a ring round its button already`); assert.ok(desk.includes(k), k); } assert.ok(!/<path d="M66/.test(phone), 'no arc'); say('nothing that a button says already, and no arc');

// ---- how big it is, in every rule that has a say
const play = css('styles/play.css'), small = css('styles/games/redline-phone.css'), rules = [...(play + small).matchAll(/([^{}]*\.rl-br[^{}]*)\{([^{}]*)\}/g)].filter(([, s]) => /touch/.test(s)).map(([, s, b]) => [s.trim(), b]); assert.ok(rules.length >= 4);
const num = (b, k) => { const m = b.match(new RegExp(`(?:^|[;\\s])${k}:\\s*([\\d.]+)px`)); return m ? +m[1] : null; };
let sized = 0; for (const [s, b] of rules) { const w = num(b, 'width'), h = num(b, 'height'); if (w != null) { sized++; assert.ok(w <= MOST[0], `${s}: ${w} px wide`); } if (h != null) { sized++; assert.ok(h <= MOST[1], `${s}: ${h} px high`); } assert.ok(!/(min-|max-)(width|height)|zoom|scale/.test(b), s); assert.ok(!/bottom:(?!\s*auto)/.test(b), `${s}: the thumbs have the lower end`); }
assert.ok(sized >= 3); const wide = [...small.matchAll(/--dial:\s*([\d.]+)px/g)].map((m) => +m[1]); assert.ok(wide.length >= 2 && wide.every((w) => w <= MOST[0] && w >= 72), wide.join(' ')); assert.ok(rules.some(([, b]) => /box-sizing:\s*border-box/.test(b))); say(`never more than ${MOST.join(' x ')} px, at the top, on every phone and in every mode`);

// ---- your own gears: a phone has no Q and E
const shell = readFileSync(at('game/Shell.jsx'), 'utf8'); assert.match(shell, /'shiftUp', 'M5/); assert.match(shell, /'shiftDown', 'M5/); assert.match(shell, /gears=\{cfg\.gears === 'manual'/); assert.match(shell, /<Dials [^>]*gears=\{cfg\.gears === 'manual' && cfg\.mode !== 'brawl'\}/, 'the dial has to know who shifts: with automatic gears nothing may turn green on the road'); assert.match(play, /\.rl-hud--touch \.rl-dial\.shift \{ --on: #5dff9b/); say('with your own gears there are two buttons for them, and the line turns green when it is time');
console.log('dial: ok');
