// The start lights that stand in the garage while REDLINE loads (game/lights.js, Wait.jsx): when they come, what counts, when the game may go on, and whose a press is. node test/wait.test.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { HOW } from '../src/game/story.js';
const { createLights, catcher, momentOf, stageAt, thousandths, LIT, MORE, STAGES, LAMPS, STEP, HOLD, LONGEST, SHOWN, AGAIN, PATIENCE, LONG, FIRST, SLOW, QUIET } = await import('../src/game/lights.js');
const src = (f) => readFileSync(new URL(`../src/${f}`, import.meta.url), 'utf8');

// a clock that only moves when it is told to
function world({ best = 0, dice = 0.5 } = {}) {
  let t = 1000, jobs = [], id = 0; const kept = [], w = { kept, view: { shown: false }, now: () => t };
  w.go = (ms) => { const to = t + ms; for (;;) { const j = jobs.filter((q) => q.at <= to).sort((a, b) => a.at - b.at || a.id - b.id)[0]; if (!j) break; jobs = jobs.filter((q) => q !== j); t = j.at; j.fn(); } t = to; };
  w.G = createLights({ now: w.now, dice: () => dice, best, keep: (ms) => kept.push(ms), tell: (v) => { w.view = v; }, after: (ms, fn) => { const j = { at: t + ms, fn, id: id++ }; jobs.push(j); return () => { jobs = jobs.filter((q) => q !== j); }; } });
  w.till = (f) => { for (let i = 0; !f(); i++) { assert.ok(i < 20000, 'it never came'); w.go(1); } }; w.dark = () => { w.till(() => w.G.phase === 'out'); w.go(16); w.G.painted(t); };
  w.jobs = () => jobs.length; w.round = () => { w.G.open(); w.go(PATIENCE); w.G.start(); }; return w;
}

// ---- a fast load shows nothing, not even for a moment
{ const w = world(); w.G.open(); w.go(PATIENCE - 1); assert.equal(w.view.shown, false); assert.equal(w.G.ready(), true, 'nothing to wait for'); w.go(60000); assert.equal(w.view.shown, false, 'and nothing comes late'); assert.equal(w.jobs(), 0); assert.ok(PATIENCE >= 1200); }
{ const w = world(); w.G.open(); w.go(PATIENCE); assert.ok(w.view.shown && !w.view.long); w.go(LONG - PATIENCE); assert.ok(w.view.long, 'after a while it says why'); }

// ---- a round: five lamps one after another, a hold nobody can know, and the time from the picture to the key
{ const w = world(); w.round(); const seen = [w.view.n]; while (w.G.phase === 'lit' && seen.length < LAMPS) { w.go(STEP); seen.push(w.view.n); } assert.deepEqual(seen, [1, 2, 3, 4, 5]); w.go(HOLD[0]); assert.equal(w.G.phase, 'lit'); w.dark(); assert.equal(w.view.n, 0);
  const at = w.now(); w.go(300); assert.ok(w.G.press(at + 243)); assert.deepEqual([w.view.say.k, w.view.say.ms], ['time', 243], 'the moment of the key counts, not when the page came round to it'); assert.equal(thousandths(243), '0.243'); assert.deepEqual(w.kept, [243]);
  w.go(AGAIN); assert.equal(w.G.phase, 'lit', 'it goes again by itself'); w.dark(); w.go(300); w.G.press(w.now()); assert.deepEqual([w.view.say.ms, w.view.say.best, w.view.say.was], [300, 243, 243]); assert.deepEqual(w.kept, [243], 'a slower one is not kept');
  w.go(400); w.G.press(w.now()); assert.equal(w.G.phase, 'lit', 'or at once'); w.dark(); w.go(200); w.G.press(w.now()); assert.deepEqual(w.kept, [243, 200]); }
{ const w = world({ best: 210 }); w.round(); w.dark(); w.go(250); w.G.press(w.now()); assert.equal(w.view.say.best, 210, 'the best of the last visit'); assert.deepEqual(w.kept, []); }
{ const span = (dice) => { const w = world({ dice }); w.round(); const t = w.now(); w.till(() => w.G.phase === 'out'); return w.now() - t; }; assert.ok(span(0.99) - span(0) > 700, 'nobody can count it out'); assert.ok(span(1) + 300 + SHOWN <= LONGEST, 'even the longest hold leaves time to press before the game goes on'); }

// ---- what is no time
const told = (f) => { const w = world(); w.round(); f(w); return w; };
assert.equal(told((w) => { w.go(700); w.G.press(w.now()); }).view.say.k, 'early'); // while they are lit
assert.equal(told((w) => { w.till(() => w.G.phase === 'out'); w.G.press(w.now() + 3); w.go(16); w.G.painted(w.now()); }).view.say.k, 'early', 'out by the clock, but not yet on the screen');
assert.equal(told((w) => { w.dark(); w.G.press(w.now() + 60); }).view.say.k, 'quick'); assert.equal(told((w) => { w.till(() => w.G.phase === 'out'); w.G.painted(w.now(), false); w.go(200); w.G.press(w.now()); }).view.say.k, 'lost', 'the page stood still: no time is better than a wrong one');
assert.equal(told((w) => { w.dark(); w.go(200); w.G.press(NaN); }).view.say.k, 'lost'); for (const [t, ok] of [[5000, 1], [4990, 1], [5400, 0], [1000, 0], [0, 0], [1.7e12, 0]]) assert.equal(Number.isFinite(momentOf({ timeStamp: t }, 5000)), !!ok, String(t));
{ const w = told((q) => q.dark()); w.G.painted(w.now() + 99); w.go(200); w.G.press(w.now()); assert.equal(w.view.say.ms, 200, 'the first word about the picture stands'); }
{ const w = told((q) => { q.dark(); q.go(SLOW + 400); }); assert.equal(w.G.phase, 'rest', 'nobody there'); assert.equal(w.view.say, null, 'nobody is told off'); w.go(60000); assert.equal(w.G.phase, 'rest', 'and it stays calm'); }

// ---- the game is ready
{ const w = told((q) => q.go(500)); assert.equal(w.G.ready(), false, 'lamps lit: the round goes on'); w.dark(); assert.equal(w.G.ready(), false); w.go(220); w.G.press(w.now()); assert.equal(w.view.say.k, 'time'); w.go(SHOWN - 1); assert.equal(w.G.ready(), false, 'the result can be read'); w.go(1); assert.equal(w.G.ready(), true); w.go(9000); assert.equal(w.G.phase, 'said', 'no new round'); }
{ const w = told((q) => q.go(1)); const t = w.now(); w.G.ready(); w.till(() => w.G.over); assert.ok(w.now() - t <= LONGEST, 'four seconds at most'); }
{ const w = told((q) => { q.dark(); q.go(200); q.G.press(q.now()); q.go(100); }); assert.equal(w.G.ready(), true, 'between two rounds: at once'); assert.equal(w.G.press(w.now()), false); }
{ const w = told((q) => q.go(500)); w.G.stop(); assert.equal(w.G.ready(), true, 'put away: nothing to wait for'); w.G.open(); assert.equal(w.G.over, false, 'another map'); w.G.start(); assert.equal(w.G.phase, 'lit'); }

// ---- whose press is it. A page in which everybody listens: the garage must hear nothing that was meant for the lights
function page(w, { up = true } = {}) {
  const win = new EventTarget(), heard = [], hand = { quiet: 0, place: null }, card = {}, live = { up }; const off = catcher({ win, game: w.G, up: () => live.up, box: () => ({ contains: (t) => t === card }), hand, now: w.now });
  for (const n of ['keydown', 'keyup', 'pointerdown', 'click']) win.addEventListener(n, () => heard.push(n)); // the garage, and the drive after it
  const thing = (name) => ({ tagName: 'BUTTON', closest: (q) => (q === '.rl-btn--go' ? (name === 'drive' ? {} : null) : /button/.test(q) ? {} : null) }), drive = thing('drive'), car = thing('car'), road = { tagName: 'MAIN', closest: () => null }; card.closest = () => null;
  const say = (type, o) => { const e = new Event(type, { cancelable: true }); for (const [k, v] of Object.entries({ timeStamp: w.now(), target: road, ...o })) Object.defineProperty(e, k, { value: v }); heard.length = 0; win.dispatchEvent(e); return { heard: heard.length > 0, stopped: e.defaultPrevented }; };
  return { say, key: (key, code = key, o = {}) => say('keydown', { key, code, ...o }), up: (code) => say('keyup', { code }), tap: (target = card, o = {}) => say('pointerdown', { target, button: 0, clientX: 50, clientY: 50, ...o }), click: (target = card, detail = 1) => say('click', { target, detail }), drive, car, card, road, hand, live, off };
}
const mine = (r, t) => assert.deepEqual(r, { heard: false, stopped: true }, t), theirs = (r, t) => assert.deepEqual(r, { heard: true, stopped: false }, t);
{ const w = told((q) => q.dark()), P = page(w); w.go(200); mine(P.key(' ', 'Space', { target: P.drive }), 'Space with Drive in focus is for the lights'); assert.equal(w.view.say.ms, 200); P.say('blur', { target: P.drive }); mine(P.key(' ', 'Space', { target: P.drive, repeat: true }), 'held on into the drive, it is no handbrake'); mine(P.up('Space'), 'a button is pressed by the letting go'); theirs(P.up('Space')); mine(P.key('Enter', 'Enter')); mine(P.up('Enter'), 'Enter would have begun the drive'); }
{ const w = told((q) => q.dark()), P = page(w); w.go(200); mine(P.tap()); assert.equal(w.view.say.k, 'time'); w.G.ready(); P.live.up = false; mine(P.click(P.drive), 'the finger comes up over Drive: nothing is pressed'); theirs(P.click(P.drive), 'the next one is his'); }
{ const w = told((q) => q.go(500)), P = page(w); theirs(P.tap(P.drive), 'a finger on Drive is for Drive'); assert.equal(w.G.phase, 'lit'); theirs(P.click(P.drive)); for (const [k, o] of [['Tab', {}], ['Escape', {}], ['F5', {}], ['r', { ctrlKey: true }], ['x', { target: { tagName: 'INPUT', closest: () => ({}) } }], ['Shift', {}]]) theirs(P.key(k, k, o), k); assert.equal(w.G.phase, 'lit');
  theirs(P.key('Enter', 'Enter', { target: P.car }), 'walking with Tab: Enter presses the button he stands on'); theirs(P.key('ArrowRight', 'ArrowRight', { target: P.car }), 'and an arrow goes to the next one of its row'); mine(P.key('k', 'KeyK', { target: P.car }), 'any other key is for the lights'); mine(P.key(' ', 'Space', { target: P.car }), 'and then he is playing'); }
{ const w = told((q) => { q.dark(); q.go(SLOW + 400); }), P = page(w); theirs(P.key('Enter', 'Enter'), 'the lamps rest: Enter drives, as ever'); theirs(P.key('m', 'KeyM')); theirs(P.tap(P.road)); mine(P.key(' ', 'Space')); assert.equal(w.G.phase, 'lit'); }
{ const w = told((q) => { q.dark(); q.go(200); }), P = page(w); mine(P.key('ArrowUp')); P.up('ArrowUp'); w.G.ready(); P.live.up = false; P.hand.quiet = w.now() + QUIET; P.hand.place = { left: 0, right: 99, top: 0, bottom: 99 }; mine(P.key('ArrowUp'), 'a moment too late is still no gas'); P.up('ArrowUp'); theirs(P.key('ArrowLeft'), 'another key steers already'); mine(P.tap(P.drive)); theirs(P.tap(P.drive, { clientX: 300 })); w.go(QUIET); theirs(P.key('ArrowUp')); P.off(); }

// ---- wired: Drive waits for the round, the fold where the lamps go dark has no fade, and the card presses nothing itself
const shell = src('game/Shell.jsx'), wait = src('game/Wait.jsx'), css = src('styles/play.css');
assert.match(shell, /lamps\.current && !lamps\.current\.over\(\)\) return false;[^;]*setWant\(false\); begin\(\)/); assert.doesNotMatch(wait, /<(button|a|canvas|input)\b|tabIndex|autoFocus|\.focus\(/, 'nothing to focus, nothing on the graphics card'); assert.equal((wait.match(/role="status"/g) || []).length, 1, 'a reader hears the stage and no lamps');
for (const [, sel, rule] of css.matchAll(/(\.rl-wait__lamps[^{}]*)\{([^}]*)\}/g)) assert.doesNotMatch(rule, /transition|animation/, sel); assert.match(css, /prefers-reduced-motion: reduce\) \{ \.rl-wait \{ animation: none/);

// ---- the words
assert.deepEqual([0, 0.3, 0.72, 0.8, 0.9, 1].map(stageAt), [0, 1, 1, 2, 3, 3].map((i) => STAGES[i][1]));
const words = JSON.stringify([LIT, STAGES, MORE, HOW]); assert.doesNotMatch(words, /[\u2010-\u2015\u2212]|--/, 'no long dashes'); assert.ok(!/\b(fail|error)\b/i.test(words)); assert.ok(FIRST > 300);
console.log('wait: ok, the start lights while the city is laid'); process.exit(0);
