// STREET FIGHT on the glass (fight-hud.js, FightHud.jsx, play.css): what is said for every event, however little of it is there; how much the screen shows when nothing happens; and that the thumbs
// have room on every phone, reckoned from the numbers in the style sheets.   node test/fight-hud.test.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { WEAPONS } from '../src/game/config.js';
const { reading, news, createSpeech, createCues, earshot, WORDS, KNOCK, metres, yen, named, SAY } = await import('../src/game/fight-hud.js');
const file = (f) => readFileSync(new URL(`../src/${f}`, import.meta.url), 'utf8'), bare = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '');
let n = 0; const check = (name, f) => { f(); n++; console.log('ok', name); };
const rider = (o = {}, b = {}) => ({ id: 'tetsu', name: 'TETSU', d: 101, x: 1.5, V: 40, brawl: { phase: 'far', t: 0, dur: 0.4, hp: 1, hpMax: 1, stun: 0, down: 0, weapon: null, ...b }, ...o });
const state = (o = {}, b = {}) => ({ d: 100, x: 0, hp: 1, down: 0, bust: 0, rivals: [], patrol: [], foe: null, foot: null, brawl: { hp: 1, hpMax: 1, weapon: null, uses: 0, cash: 0, downs: 0, t: 0, dur: 0.36, ...b }, ...o });

// ---- the state
check('when nothing happens there is nothing to show but your strength', () => { const q = reading(state()); assert.equal(q.hp, 1); for (const k of ['foe', 'draw', 'run', 'weapon']) assert.equal(q[k], null, k); assert.equal(q.bust, 0); assert.equal(reading({ brawl: null }), null); assert.equal(reading(null), null); });
check('strength is a share of what he has, for you and for him', () => { assert.equal(reading(state({}, { hp: 0.8, hpMax: 1.6 })).hp, 0.5); assert.equal(reading(state({}, { hp: 3 })).hp, 1); assert.equal(reading(state({}, { hp: -1 })).hp, 0); assert.equal(reading(state({ foe: { id: 'a', name: 'MIRA', hp: 0.4, weapon: 'bat', side: -1, near: 2, cop: false } })).foe.name, 'Mira'); });
check('a weapon has its ticks', () => { for (const w in WEAPONS) { const q = reading(state({}, { weapon: w, uses: 3 })); assert.equal(q.of, WEAPONS[w].uses); assert.equal(q.uses, 3); assert.ok(WORDS[w], w); } assert.equal(reading(state({}, { weapon: 'bat', uses: undefined })).uses, WEAPONS.bat.uses); });
check('who draws back shows on his side, two of them on both', () => {
  const l = rider({ id: 'a', x: -1.5 }, { phase: 'hold', sign: true, weapon: 'bat' }), r = rider({ id: 'b' }, { phase: 'hold', sign: true }); assert.deepEqual(reading(state({ rivals: [l, r] })).draw, { l: { id: 'a', weapon: 'bat' }, r: { id: 'b', weapon: null } });
  assert.deepEqual(reading(state({ patrol: [rider({ id: 'unit-1', cop: true }, { phase: 'hold', sign: true, weapon: 'baton' })] })).draw, { r: { id: 'unit-1', weapon: 'baton' } });
  for (const bad of [rider({}, { phase: 'hold', sign: true, stun: 0.3 }), rider({}, { phase: 'hold', sign: true, down: 1 }), rider({ d: 140 }, { phase: 'hold', sign: true }), rider({}, { phase: 'close', sign: true }), rider({}, { phase: 'hold', sign: false }) /* his arm is up, but he would still block */]) assert.equal(reading(state({ rivals: [bad] })).draw, null); assert.equal(reading(state({ rivals: [r], down: 1 })).draw, null, 'you lie on the road');
});
check('on foot there is the way back and nobody\'s plate', () => { const q = reading(state({ down: 1, foe: { id: 'a', name: 'A', hp: 1, side: 1, near: 3 }, foot: { phase: 'run', left: 34.2, V: 5 } })); assert.deepEqual(q.run, { phase: 'run', left: 34.2 }); assert.equal(q.foe, null); });
check('half a state is no reason to stop', () => {
  for (const S of [{ brawl: {} }, { brawl: {}, foe: {}, foot: {} }, { brawl: { weapon: 'spanner' }, foe: { side: NaN, hp: 'x' }, rivals: [{}, null, { brawl: {} }], patrol: null }, { brawl: { hp: NaN, hpMax: 0 }, foe: undefined, rivals: [rider({ brawl: { phase: 'hold' } })], d: 100, x: 0 }]) { const q = reading(S); assert.ok(q); assert.ok(Number.isFinite(q.hp + q.bust + q.bike + q.uses + q.of), JSON.stringify(q)); createCues().step(S, 0.016); }
  assert.equal(reading({ ...state({ rivals: [rider()] }), foe: undefined }).foe.name, 'Tetsu', 'older rules name nobody: then it is the nearest');
});

// ---- the words
const EVENTS = { // every event of the plan, whole
  blow: { by: 'YOU', on: 'TETSU', id: 'tetsu', side: 1, kind: 'bat', hard: true }, snatch: { by: 'YOU', from: 'TETSU', id: 'tetsu', weapon: 'bat' }, broke: { by: 'YOU', weapon: 'chain' }, floored: { who: 'TETSU', by: 'YOU', id: 'tetsu', side: 1, n: 2, into: 'traffic' }, afoot: { who: 'YOU' }, mount: { who: 'YOU' }, taunt: { id: 'mira', name: 'MIRA', line: 'You blinked.', mood: 'win' }, unit: { id: 'unit-1', name: 'UNIT 1' }, alongside: { who: 'TETSU', id: 'tetsu', side: 1 }, arrest: { by: 'UNIT 1' } };
const fine = (m) => { assert.equal(m.length, 4); assert.ok(m[0].length > 3 && m[0].length <= 34, m[0]); assert.ok(m[1].length <= 46, m[1]); assert.ok(['', 'good', 'slow', 'bad'].includes(m[2])); assert.ok(m[3] >= 1000 && m[3] <= 2600); assert.doesNotMatch(m.join('|'), /undefined|null|NaN|[–—]|  /); };
check('every event of the plan is understood, with everything in it and with any of it missing', () => {
  for (const [type, e] of Object.entries(EVENTS)) { const keys = Object.keys(e); for (let mask = 0; mask < 1 << keys.length; mask++) { const q = { type }; keys.forEach((k, i) => { if (mask & (1 << i)) q[k] = e[k]; }); const m = news(q, {}); if (m) fine(m); const v = createSpeech(); v.hear(q); v.step(0.1); } } assert.equal(news(undefined), null); assert.equal(news({ type: 'something new' }), null);
});
check('what is said, word for word', () => {
  const m = (type, o) => news({ type, ...EVENTS[type], ...o }, { bike: 0.2 }); assert.deepEqual(m('floored').slice(0, 3), ['Tetsu is down', 'Into the traffic', 'good']); assert.equal(m('floored', { what: 'taxi' })[1], 'Into a taxi'); assert.deepEqual(m('floored', { who: 'YOU', by: 'MIRA', into: 'post' }).slice(0, 3), ['Mira took you down', 'Into a lamp post', 'slow']); assert.equal(m('floored', { by: 'MIRA' }), null, 'what they do to each other is their business');
  assert.equal(m('snatch')[0], 'The bat is yours'); assert.equal(m('snatch', { by: 'JUNO', from: 'YOU' })[0], 'Juno took your bat'); assert.equal(m('snatch', { by: 'JUNO', from: 'OTTO' }), null); assert.equal(m('broke', { by: 'OTTO' }), null); assert.match(m('mount')[0], /nearly done/); assert.equal(news({ type: 'mount', who: 'YOU' }, { bike: 0.8 }), null); assert.match(m('unit')[0], /Police/); assert.equal(m('unit', { told: true }), null); /* you have been warned */ assert.match(m('sirens', { n: 2 })[0], /Sirens/); assert.match(m('sirens', { n: 2 })[1], /Two/); assert.match(m('sirens', { n: 1 })[1], /^A police/); for (const t in EVENTS) { const q = m(t); if (q) fine(q); }
  assert.equal(metres(3240), '3.2 km'); assert.equal(metres(420), '450 m'); assert.equal(metres(33.1), '34 m'); assert.equal(metres(NaN), '1 m'); assert.equal(yen(12500), '¥12,500'); assert.equal(named('UNIT 1'), 'Unit 1');
});
check('no dash, no shouting and no half sentence in any of the words', () => { const all = []; (function walk(v) { if (typeof v === 'string') all.push(v); else for (const k in v) walk(v[k]); })(WORDS); assert.ok(all.length > 25); for (const s of all) { assert.doesNotMatch(s, /[–—]| - |!/, s); assert.ok(s.length < 60, s); } });
check('one voice at a time, for long enough to read, and nothing stale', () => {
  const v = createSpeech(), say = (line, o) => v.hear({ name: 'MIRA', line, mood: 'win', ...o }), run = (s) => { for (let k = 0; k < s * 60; k++) v.step(1 / 60); return v.now?.line; };
  say('You blinked.'); assert.equal(run(SAY - 0.1), 'You blinked.'); assert.equal(run(0.2), undefined); say('One'); run(1); say('Two', { name: 'OTTO' }); assert.equal(v.now.line, 'One', 'somebody else waits his turn'); assert.equal(run(1.5), 'Two'); assert.equal(run(2.5), undefined); say('Move over. I will not ask, I am telling you what happens next.'); assert.equal(run(3), 'Move over. I will not ask, I am telling you what happens next.'); assert.equal(run(0.3), undefined); say('One'); say('Two'); assert.equal(v.now.line, 'Two', 'his own next word takes the place of his last'); v.clear();
  say('I bend steel.', { name: 'TETSU', mood: 'threat' }); v.drop('TETSU'); assert.equal(v.now, null, 'nobody threatens from the asphalt'); say('Ow.', { name: 'TETSU', mood: 'hurt' }); v.drop('TETSU'); assert.equal(v.now.line, 'Ow.'); v.drop(undefined); v.clear(); say('x', { mood: 'odd', name: undefined }); assert.equal(v.now.mood, 'threat'); assert.equal(v.now.name, 'Somebody');
});

// ---- the sounds
const audio = file('game/audio.js'), engine = file('game/engine.js'), shell = file('game/Shell.jsx'), hud = file('game/FightHud.jsx');
check('every blow, and everything else that is asked for, has a sound', () => { for (const k of ['punch', 'backhand', 'kick', ...Object.keys(WEAPONS)]) assert.ok(audio.includes(`case '${KNOCK[k]}'`), k); for (const k of ['whoosh', 'snatch', 'broke', 'fall', 'slide', 'step', 'mount', 'siren']) assert.ok(audio.includes(`case '${k}'`), k); for (const k of ['blow', 'floored', 'snatch', 'broke', 'mount', 'unit', 'arrest']) assert.ok(engine.includes(`case '${k}'`), `engine: ${k}`); for (const k of ['taunt', 'blow', 'floored', 'snatch', 'broke', 'unit', 'arrest', 'mount']) assert.ok(shell.includes(`case '${k}'`), `page: ${k}`); });
check('feet keep time with the run, and a swing is heard once', () => {
  const at = (V) => { const c = createCues(), S = state({ foot: { phase: 'run', V } }); let k = 0; for (let i = 0; i < 600; i++) for (const q of c.step(S, 1 / 60)) if (q[0] === 'step') k++; return k / 10; }; assert.equal(at(0), 0); assert.ok(at(3) > 2.4 && at(3) < 3.4, at(3)); assert.ok(at(7) > at(3) && at(7) < 5, at(7));
  const c = createCues(), S = state({ rivals: [rider(), rider({ id: 'far', d: 160 })] }); assert.equal(c.step(S, 0.016).length, 0); S.brawl.t = 0.36; assert.deepEqual(c.step(S, 0.016).map((q) => q[0]), ['whoosh']); S.brawl.t = 0.3; assert.equal(c.step(S, 0.016).length, 0); S.brawl.t = 0; c.step(S, 0.016); S.rivals[0].brawl.t = S.rivals[1].brawl.t = 0.4; assert.equal(c.step(S, 0.016).length, 1, 'nobody hears an arm sixty metres away');
  S.foot = { phase: 'fly', V: 20 }; c.step(S, 0.016); S.foot.phase = 'slide'; assert.equal(c.step(S, 0.016)[0][0], 'slide'); assert.equal(c.step(S, 0.016).length, 0); assert.ok(earshot(S, 'tetsu') > 0.9); assert.equal(earshot(S, 'nobody'), 0); assert.equal(earshot(null, 'x'), 0);
});

// ---- the glass, from the numbers in the style sheets. The real thing in a real browser is test/redline-phone.cjs
const css = bare(file('styles/play.css')), phone = bare(file('styles/games/redline-phone.css'));
check('the thumbs: hit, nitrous, brake and slow time never touch, and all of them are 56 px or more', () => {
  const val = (sel, k) => { const m = [...css.matchAll(new RegExp(`${sel.replace(/[.\-*]/g, '\\$&')} \\{([^}]*)\\}`, 'g'))].map((q) => q[1].match(new RegExp(`(?:^|[; ])${k}: ([^;]+)`))?.[1]).filter(Boolean); assert.ok(m.length, `${sel} ${k}`); return m.at(-1).trim(); };
  const R = '.rl.rl--race.rl--touch.rl--brawl', px = (v, tb) => Function(`return ${v.replace(/calc|px/g, '').replace(/var\(--g[rb]\)/g, '0').replace(/var\(--tb\)/g, tb)}`)();
  for (const tb of [...new Set([...phone.matchAll(/--tb: (\d+)px/g)].map((m) => +m[1]))]) {
    const f = { r: [px(val(`${R} .rl-tb--fist`, 'right'), tb), px(val(`${R} .rl-tb--fist`, 'bottom'), tb), tb], l: [px(val(`${R} .rl-tb--fist.l`, 'right'), tb), px(val(`${R} .rl-tb--fist`, 'bottom'), tb), tb], slow: [px(val(`${R} .rl-tb--slow`, 'right'), tb), px(val(`${R} .rl-tb--slow`, 'bottom'), tb), 60], nitro: [0, 0, tb], brake: [tb + 10, 0, tb] };
    const k = Object.keys(f); for (const a of k) { assert.ok(f[a][2] >= 56, a); for (const b of k) if (a < b) { const [x, y, s] = f[a], [X, Y, Z] = f[b]; assert.ok(x + s + 6 <= X || X + Z + 6 <= x || y + s + 6 <= Y || Y + Z + 6 <= y, `${a} on ${b} with buttons of ${tb}`); } }
    const top = Math.max(...k.map((q) => f[q][1] + f[q][2])); assert.ok(top <= 390 - 25 - 14 - 50, `${top} px high: a phone on its side has a pause button up there`); const wide = Math.max(...k.map((q) => f[q][0] + f[q][2])); assert.ok(wide + 148 + 40 < 390, 'the wheel is under the other thumb');
  }
  assert.match(phone, /\.rl-tb--brake \{ right: calc\(var\(--gr\) \+ var\(--tb\) \+ 10px\); bottom: var\(--gb\); \}/, 'the pedals are where this test thinks they are'); assert.match(shell, /fists \? <>/, 'and Drift has given up its place');
});
/** a list of selectors, taken apart at the commas that are not inside a bracket */
const parts = (s) => { const out = ['']; let deep = 0; for (const c of s) { if (c === '(') deep++; if (c === ')') deep--; if (c === ',' && !deep) out.push(''); else out[out.length - 1] += c; } return out; };
check('calm: no map, no files, no points in this mode, and only in this one', () => { const hide = css.match(/\.rl--brawl :is\(([^{]*)\) \{ display: none !important; \}/)[1]; for (const k of ['.rl-tr', '.rl-files', '.rl-chain']) assert.ok(hide.includes(k), k); for (const m of css.slice(css.indexOf('.rl--brawl :is(')).matchAll(/([^{}]+)\{/g)) for (const s of m[1].includes("@media") ? [] : parts(m[1])) if (!/@media|rl--brawl|rl-(take|rival|fight|held|arm|wear|draw|taunt|run|bikemark|bust--foot|how--fight|pause__fight|tb--fist)/.test(s)) assert.fail(`another mode would notice: ${s.trim()}`); assert.match(shell, /cfg\.mode === 'brawl' \? 'rl--brawl' : ''/); assert.match(shell, /\{brawl && <FightHud/); });
check('places up to seventh have a name', () => { assert.ok(shell.includes("'5th', '6th', '7th'")); assert.doesNotMatch(hud + shell.slice(shell.indexOf('fightHint &&'), shell.indexOf('fightHint &&') + 300), /[–—]/); });
console.log(`fight-hud: ${n} checks ok`); process.exit(0);
