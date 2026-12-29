// Every name that is used is there: no file of the site reads something it never declared or imported. (A build does not notice; the page stops when it gets there.)
import { readFileSync, readdirSync } from 'node:fs'; import { join, dirname } from 'node:path'; import { fileURLToPath } from 'node:url'; import { transformSync } from 'esbuild'; import { parse } from 'acorn';
const root = join(dirname(fileURLToPath(import.meta.url)), '../src');
const KNOWN = new Set([...Object.getOwnPropertyNames(globalThis), ...`window document navigator location history screen localStorage sessionStorage matchMedia getComputedStyle innerWidth innerHeight devicePixelRatio scrollY scrollTo alert
  requestAnimationFrame cancelAnimationFrame requestIdleCallback cancelIdleCallback addEventListener removeEventListener dispatchEvent self caches indexedDB Image Audio Option Element HTMLElement HTMLCanvasElement HTMLImageElement HTMLVideoElement Node NodeFilter DOMParser
  IntersectionObserver ResizeObserver MutationObserver PerformanceObserver Path2D ImageData ImageBitmap createImageBitmap OffscreenCanvas FontFace AudioContext webkitAudioContext OfflineAudioContext DeviceOrientationEvent DeviceMotionEvent PointerEvent KeyboardEvent MouseEvent TouchEvent CustomEvent
  VideoDecoder VideoFrame EncodedVideoChunk MediaSource MediaRecorder speechSynthesis visualViewport FileReader CSS CSSStyleSheet XMLHttpRequest Worker SharedWorker WebGL2RenderingContext WebGLRenderingContext WebGLRenderer GPUBufferUsage importScripts postMessage close onmessage DOMMatrix DOMPoint DOMRect Notification HTMLInputElement HTMLTextAreaElement __SMALL__ __PHOTOS__ __KAZE_MIX__ __CHHAT_STILL__ __SW_FILES__ __SW_FIRST__ __SW_PICS__ __SHEETS__ __ROADS__ __FIRST__ __REDLINE_MOTOR__ AudioWorkletNode undefined arguments require module exports process`.split(/\s+/)]);
/** names the pattern p binds */
const binds = (p, out) => { if (!p) return; if (p.type === 'Identifier') out.add(p.name); else if (p.type === 'ObjectPattern') p.properties.forEach((q) => binds(q.type === 'RestElement' ? q.argument : q.value, out)); else if (p.type === 'ArrayPattern') p.elements.forEach((q) => binds(q, out)); else if (p.type === 'AssignmentPattern') binds(p.left, out); else if (p.type === 'RestElement') binds(p.argument, out); };
export function strangers(code) {
  const ast = parse(code, { ecmaVersion: 'latest', sourceType: 'module', allowReturnOutsideFunction: true, allowHashBang: true }), has = new Set(), used = new Map();
  const walk = (n, up, key) => {
    if (!n || typeof n.type !== 'string') return;
    if (n.type === 'VariableDeclarator') binds(n.id, has);
    if (/Function/.test(n.type)) { binds(n.id, has); n.params.forEach((p) => binds(p, has)); }
    if (/^Class/.test(n.type)) binds(n.id, has); if (n.type === 'CatchClause') binds(n.param, has); if (/^Import\w*Specifier$/.test(n.type)) { has.add(n.local.name); return; }
    if (/^Export\w*Specifier$|^LabeledStatement$|^BreakStatement$|^ContinueStatement$|^MetaProperty$|^ExportAll/.test(n.type)) { if (n.body) walk(n.body, n, 'body'); return; }
    if (n.type === 'Identifier') { const quiet = (up.type === 'MemberExpression' && key === 'property' && !up.computed) || (/^(Property|MethodDefinition|PropertyDefinition)$/.test(up.type) && key === 'key' && !up.computed) || (up.type === 'UnaryExpression' && up.operator === 'typeof'); if (!quiet && !used.has(n.name)) used.set(n.name, n.start); return; }
    for (const k in n) { const v = n[k]; if (k === 'type' || !v || typeof v !== 'object') continue; if (Array.isArray(v)) v.forEach((q) => walk(q, n, k)); else walk(v, n, k); }
  };
  walk(ast, {}, ''); return [...used].filter(([k]) => !has.has(k) && !KNOWN.has(k)).map(([k, at]) => ({ name: k, near: code.slice(Math.max(0, at - 40), at + 30).replace(/\s+/g, ' ') }));
}
/** An imported name that a function inside the file gives to something else. The file goes on without a word and calls the wrong one: so the bodies of all the traffic once stayed off the road */
export function hidden(code) {
  const ast = parse(code, { ecmaVersion: 'latest', sourceType: 'module', allowReturnOutsideFunction: true, allowHashBang: true }), from = new Set(), out = new Map(); for (const n of ast.body) if (n.type === 'ImportDeclaration') n.specifiers.forEach((q) => from.add(q.local.name));
  const calls = (n, name) => { let c = false; (function go(m) { if (c || !m || typeof m !== 'object') return; if (Array.isArray(m)) { m.forEach(go); return; } if (m.type === 'CallExpression' && m.callee.type === 'Identifier' && m.callee.name === name) { c = true; return; } for (const k in m) if (k !== 'type') go(m[k]); })(n); return c; };
  const see = (id, init, at) => { const l = new Set(); binds(id, l); for (const k of l) if (from.has(k) && (!init || /Function/.test(init.type)) && calls(ast, k)) out.set(k, at); };
  (function go(n) { if (!n || typeof n !== 'object') return; if (Array.isArray(n)) { n.forEach(go); return; } if (n.type === 'VariableDeclarator') see(n.id, n.init, n.start); if (n.type === 'FunctionDeclaration') see(n.id, null, n.start); for (const k in n) if (k !== 'type') go(n[k]); })(ast.body);
  return [...out].map(([name, at]) => ({ name, near: code.slice(Math.max(0, at - 30), at + 50).replace(/\s+/g, ' ') }));
}
const files = []; (function dir(d) { for (const e of readdirSync(d, { withFileTypes: true })) { const f = join(d, e.name); if (e.isDirectory()) dir(f); else if (/\.(jsx?|mjs)$/.test(e.name)) files.push(f); } })(root);
if (strangers('import { a } from "x"; const g = (q) => a(q) + lost(3); ({ fine: 1 }).fine;').map((q) => q.name).join() !== 'g,lost'.slice(2)) throw new Error('the test itself does not see a missing name');
if (hidden('import { a, b } from "x"; function g(){ const a = (q) => q; return a(1); } b(2);').map((q) => q.name).join() !== 'a') throw new Error('the test itself does not see a hidden import');
/* only there on the audio thread, so only a file that runs there may use them */ const SOUND = new Set(['registerProcessor', 'AudioWorkletProcessor', 'sampleRate']);
let bad = 0; for (const f of files) { const { code } = transformSync(readFileSync(f, 'utf8'), { loader: /\.m?js$/.test(f) ? 'js' : 'jsx', jsx: 'automatic', format: 'esm' }); for (const q of /\.m?js$/.test(f) ? hidden(readFileSync(f, 'utf8')) : []) { /* as it was written: esbuild gives the inner one another name */ bad++; console.log(`${f.slice(root.length + 1)}: ${q.name} is imported, and something else inside is called the same: ${q.near}`); } for (const q of strangers(code)) { if (f.endsWith('.worklet.js') && SOUND.has(q.name)) continue; bad++; console.log(`MISSING ${f.slice(root.length + 1)}: ${q.name}   …${q.near}…`); } }
if (bad) { console.log(`${bad} names are used and never declared`); process.exit(1); } console.log(`ok ${files.length} files: every name that is used is there`);
