// Which card draws the page, what it is called, and who is told what. And: a tab left open in the game hears of a new version.
import assert from 'node:assert/strict'; import { kindOf, plainName, advice } from '../src/game/card.js';
const WIN = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)', MAC = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)', A = (v, n, d = 'Direct3D11 vs_5_0 ps_5_0, D3D11') => `ANGLE (${v}, ${n} ${d})`;
for (const [raw, kind, name, win, mac] of [
  [A('NVIDIA', 'NVIDIA GeForce RTX 4070 Laptop GPU (0x00002860)'), 'strong', 'NVIDIA GeForce RTX 4070 Laptop GPU', '', ''],
  [A('Intel', 'Intel(R) UHD Graphics (0x0000A788)'), 'small', 'Intel UHD Graphics', 'small', ''],
  [A('Intel', 'Intel(R) Arc(TM) B580 Graphics (0x0000E20B)'), 'strong', 'Intel Arc B580 Graphics', '', ''],
  [A('AMD', 'AMD Radeon(TM) Graphics (0x00001638)'), 'small', 'AMD Radeon Graphics', 'small', ''],
  [A('AMD', 'AMD Radeon 780M Graphics (0x000015BF)'), 'small', 'AMD Radeon 780M Graphics', 'small', ''],
  [A('AMD', 'AMD Radeon RX 7800 XT (0x0000747E)'), 'strong', 'AMD Radeon RX 7800 XT', '', ''],
  ['ANGLE (Apple, ANGLE Metal Renderer: Apple M2 Pro, Unspecified Version)', 'strong', 'Apple M2 Pro', '', ''],
  ['Apple GPU', '', 'Apple GPU', '', ''],
  ['ANGLE (NVIDIA, NVIDIA GeForce GTX 980 Direct3D11 vs_5_0 ps_5_0), or similar', '', null, '', ''], // Firefox says so of every newer one too
  ['ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero) (0x0000C0DE)), SwiftShader driver)', 'small', '', 'none', 'none'],
  ['', '', '', '', ''],
]) { assert.equal(kindOf(raw), kind, raw); if (name !== null) assert.equal(plainName(raw), name); assert.equal(advice(raw, WIN), win, raw); assert.equal(advice(raw, MAC), mac, raw); }
assert.ok(!/[()]|Direct3D|ANGLE/.test(plainName('ANGLE (NVIDIA, NVIDIA GeForce GTX 980 Direct3D11 vs_5_0 ps_5_0), or similar')));

// a page with a clock of its own, and a site that puts out a new version
let clock = 1e6, live = 'app-OLD.js', asked = 0, loads = 0, beats = [], hidden = false; const on = {}, keep = {}; Date.now = () => clock;
const tell = async (k) => { for (const f of on[k] || []) f({}); for (let i = 0; i < 12; i++) await Promise.resolve(); await new Promise((r) => { setImmediate(r); }); };
globalThis.document = { get hidden() { return hidden; }, querySelector: () => ({ getAttribute: () => './assets/app-OLD.js' }), addEventListener: (k, f) => (on[k] ||= []).push(f), documentElement: { classList: { add() {}, remove() {} } } };
globalThis.window = { location: { hash: '#/play', reload: () => { loads++; } }, addEventListener: (k, f) => (on[k] ||= []).push(f) }; globalThis.sessionStorage = { getItem: (k) => keep[k] ?? null, setItem: (k, v) => { keep[k] = v; } };
Object.defineProperty(globalThis, 'navigator', { value: {}, configurable: true }); globalThis.fetch = async () => { asked++; return { text: async () => `<script type="module" src="./assets/${live}"></script>` }; }; globalThis.setInterval = (f, ms) => { beats.push([f, ms, clock]); return 1; };
const { watchReleases, onNewer, refresh, takeNewer, LOOK, AWAY } = await import('../src/lib/chunks.js'); watchReleases(); const heard = []; onNewer((b) => heard.push(b));
const pass = async (ms) => { for (const end = clock + ms; clock < end;) { clock += beats[0][1]; beats[0][0](); await tell('-'); } };
await pass(LOOK * 2); assert.ok(asked >= 1 && asked <= 2, `${asked} looks in twenty minutes`); assert.deepEqual(heard, []);
live = 'app-NEW.js'; await pass(LOOK + beats[0][1]); assert.deepEqual(heard, [false], 'told while the game stays open, once'); assert.equal(loads, 0, 'nothing reloads under your hands');
hidden = true; await tell('visibilitychange'); clock += 1000; hidden = false; await tell('visibilitychange'); assert.equal(heard.length, 1, 'a glance at another tab is no absence');
hidden = true; await tell('visibilitychange'); clock += AWAY + 1; hidden = false; await tell('visibilitychange'); assert.deepEqual(heard, [false, true], 'back after a while');
assert.equal(await refresh(), true); assert.equal(await refresh(), false, 'by itself only once for a version'); assert.equal(loads, 1); await takeNewer(); assert.equal(loads, 2, 'asked for: always');
const late = []; onNewer((b) => late.push(b)); assert.deepEqual(late, [false], 'who comes later is told as well');
console.log('card: ok'); process.exit(0);
