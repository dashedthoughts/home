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
const files = []; (function dir(d) { for (const e of readdirSync(d, { withFileTypes: true })) { const f = join(d, e.name); if (e.isDirectory()) dir(f); else if (/\.(jsx?|mjs)$/.test(e.name)) files.push(f); } })(root);
if (strangers('import { a } from "x"; const g = (q) => a(q) + lost(3); ({ fine: 1 }).fine;').map((q) => q.name).join() !== 'g,lost'.slice(2)) throw new Error('the test itself does not see a missing name');
/* only there on the audio thread, so only a file that runs there may use them */ const SOUND = new Set(['registerProcessor', 'AudioWorkletProcessor', 'sampleRate']);
let bad = 0; for (const f of files) { const { code } = transformSync(readFileSync(f, 'utf8'), { loader: /\.m?js$/.test(f) ? 'js' : 'jsx', jsx: 'automatic', format: 'esm' }); for (const q of strangers(code)) { if (f.endsWith('.worklet.js') && SOUND.has(q.name)) continue; bad++; console.log(`MISSING ${f.slice(root.length + 1)}: ${q.name}   …${q.near}…`); } }
if (bad) { console.log(`${bad} names are used and never declared`); process.exit(1); } console.log(`ok ${files.length} files: every name that is used is there`);
