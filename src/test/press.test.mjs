// The presses: a tap with the other thumb still on the wheel, keys held over a pause, and a pause button that is always there. node test/press.test.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const { crowd, fingers, SLIP, held } = await import('../src/game/press.js');

// ---- fingers on glass
const world = () => { // a page of two buttons, and a browser that makes a click of a lone finger only
  const el = new EventTarget(), glass = new Map(), hits = []; let kept = 0; el.contains = (b) => b.home;
  const thing = (name, o = {}) => { const b = { name, home: true, disabled: false, click: () => hits.push(name), closest: () => b, ...o }; return b; };
  const say = (type, t) => { const e = Object.assign(new Event(type, { cancelable: true }), { changedTouches: [t], touches: [...glass.values()] }); el.dispatchEvent(e); if (e.defaultPrevented) kept++; return e; };
  return { el, hits, thing, kept: () => kept, off: crowd(el), down(identifier, target, clientX = 100, clientY = 100) { const t = { identifier, target, clientX, clientY }; glass.set(identifier, t); return say('touchstart', t); },
    up(id, dx = 0) { const t = glass.get(id); glass.delete(id); t.clientX += dx; return say('touchend', t); }, lost(id) { const t = glass.get(id); glass.delete(id); return say('touchcancel', t); } };
};
const wheel = { closest: () => null };
{ const w = world(), P = w.thing('pause'); w.down(1, P); w.up(1); assert.deepEqual(w.hits, [], 'one finger alone is the browser\'s'); assert.equal(w.kept(), 0);
  w.down(1, wheel); w.down(2, P); const e = w.up(2); assert.deepEqual(w.hits, ['pause'], 'a tap beside a thumb on the wheel'); assert.ok(e.defaultPrevented, 'and only once, if the browser clicks too');
  w.down(3, w.thing('photo')); w.up(3); assert.deepEqual(w.hits, ['pause', 'photo'], 'the thumb is still there: the menu listens as well'); w.up(1); assert.equal(w.hits.length, 2, 'the wheel presses nothing');
  w.down(1, P); w.down(2, wheel); w.up(2); w.up(1); assert.equal(w.hits.length, 3, 'company that came later counts too: the browser makes no click then either'); w.down(1, P); w.up(1); assert.equal(w.hits.length, 3, 'alone again'); }
{ const w = world(), P = w.thing('pause'); w.down(1, wheel); w.down(2, P); w.up(2, SLIP + 1); assert.deepEqual(w.hits, [], 'a finger that slid was not a tap'); w.down(2, P); w.lost(2); w.down(2, w.thing('off', { disabled: true })); w.up(2); w.down(2, w.thing('elsewhere', { home: false })); w.up(2); assert.deepEqual(w.hits, []); w.off(); w.down(2, P); w.up(2); assert.deepEqual(w.hits, [], 'put away'); }

// ---- keys over a pause
{ const f = fingers({ ArrowUp: 'up', KeyW: 'up', ArrowLeft: 'left', KeyT: 'reset', KeyE: 'shiftUp' }), fresh = () => ({ up: false, left: false, reset: false, shiftUp: false }), after = () => { const i = fresh(); f.grip(i); return Object.keys(i).filter((k) => i[k]).join(); };
  for (const code of ['ArrowUp', 'ArrowLeft', 'KeyT', 'KeyE', 'KeyP']) f.down({ code }); assert.equal(after(), 'up,left', 'held keys go on, single presses are not repeated'); f.up({ code: 'ArrowLeft' }); assert.equal(after(), 'up', 'let go during the pause = let go'); f.down({ code: 'KeyW' }); f.up({ code: 'ArrowUp' }); assert.equal(after(), 'up', 'two keys for one thing'); f.clear(); assert.equal(after(), '', 'nothing sticks after another window'); f.down({ code: 'ArrowLeft', metaKey: true }); assert.equal(after(), ''); f.grip(undefined); }

// ---- the button itself: 44 px, never put away while the road is yours, and no sheet hides it without something to press instead
const css = ['play.css', 'games/redline-police.css'].map((f) => readFileSync(new URL(`../src/styles/${f}`, import.meta.url), 'utf8')).join('\n').replace(/\/\*[\s\S]*?\*\//g, '');
const own = css.match(/\.rl-pausebtn \{([^}]*)\}/)[1]; for (const k of ['width', 'height']) assert.ok(+own.match(new RegExp(`(?:^|[; ])${k}: (\\d+)px`))[1] >= 44, k);
const away = [...css.matchAll(/([^{}]+)\{[^}]*visibility: hidden[^}]*\}/g)].map((m) => m[1]).filter((s) => s.includes('.rl-pausebtn')).flatMap((s) => s.match(/\.rl--[a-z]+(?= (?::is\([^)]*)?[^,]*\.rl-pausebtn)/g) || []);
assert.deepEqual([...new Set(away)].sort(), ['.rl--intro', '.rl--nabbed', '.rl--panel', '.rl--paused'], 'who hides the pause button'); assert.match(css, /\.rl\.rl--intro:not\(\.rl--paused, \.rl--panel\) \.rl-pausebtn \{ visibility: visible; \}/, 'the opening gives it back');
// ---- R: a tap helps, only holding it starts the race again
{ const log = []; let due = null; const K = held({ tap: () => log.push('tap'), full: () => log.push('again'), ring: (v) => log.push(v ? 'ring' : 'off'), on: (f) => { due = f; return 1; }, off: () => { due = null; } });
  K.down(); K.up(); assert.deepEqual(log.splice(0), ['ring', 'off', 'tap'], 'a tap'); assert.equal(due, null); K.down(); K.down(); due(); assert.deepEqual(log.splice(0), ['ring', 'off', 'again'], 'held'); K.up(); assert.equal(log.length, 0, 'and letting go afterwards is no tap');
  K.down(); K.drop(); K.up(); assert.deepEqual(log.splice(0), ['ring', 'off'], 'a pause lets go of it'); }
console.log('press: ok, a second thumb, held keys and the pause button'); process.exit(0);
