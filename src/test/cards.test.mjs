// The other signs: the conductor's timing, and that nothing flashes faster than three times a second, tubes included. node test/cards.test.mjs
import assert from 'node:assert/strict';
import * as K from '../src/game/render/tokyo/kit/cards.js';
import { takeover, callCard, setCalm, setCountdown, setPlayers, cardUniforms, LEVEL, RULES, FACES, SUITS } from '../src/game/render/tokyo/kit/cards.js';
const F = cardUniforms.uFig.value, figs = (a, b) => [...F].slice(a, b).join('');
setCalm(false);
{ // about every forty seconds, two seconds long
  const starts = []; let was = 0, on = 0;
  for (let t = 0; t < 1200; t += 1 / 60) { const s = takeover(t); assert(s.hush >= 0 && s.hush <= 1); assert(!s.on || s.hush === 1, 'ordinary signs are dark while the card is up'); if (s.on && !was) starts.push(t); was = s.on; on += s.on / 60; }
  const gaps = starts.slice(1).map((v, i) => v - starts[i]); assert(Math.min(...gaps) > 24 && Math.max(...gaps) < 56, `gaps ${gaps.map(Math.round)}`); assert(Math.abs(gaps.reduce((a, b) => a + b) / gaps.length - 40) < 3); assert(Math.abs(on / starts.length - 2) < 0.05);
  // light to dark and back counts as one flash: never more than three in any second
  for (const st of starts.slice(0, 6)) { let turns = 0, dir = 0, last = null; for (let t = st - 1; t < st + 4; t += 1 / 60) { const s = takeover(t), v = s.on ? 2 : 1 - s.hush; if (last !== null && Math.abs(v - last) > 0.02) { const d = Math.sign(v - last); if (d !== dir) { turns++; dir = d; } } last = v; } assert(turns <= 4, `${turns} changes of direction in five seconds`); }
}
{ callCard('heart', 7); let on = 0; for (let t = 2000; t < 2010; t += 1 / 60) { const s = takeover(t); if (s.on) { on += 1 / 60; assert.equal(s.suit + s.rank, 'heart7'); assert(s.color[0] > s.color[2]); } } assert(Math.abs(on - 2) < 0.05, 'a called card comes at once'); }
{ setCalm(true); callCard('spade', 1); for (let t = 3000; t < 3100; t += 0.05) { const s = takeover(t); assert.equal(s.on + s.hush, 0, 'steady light'); } setCalm(null); }
{ setCountdown(95); setPlayers(7); takeover(4000); assert.equal(figs(0, 6), '000135'); takeover(4030); assert.equal(figs(0, 6), '000105'); takeover(4200); assert.equal(figs(0, 6), '000000'); assert.equal(figs(6, 9), '007'); setCountdown(null); setPlayers(null); }
{ let last = 999; for (let t = 0; t < 1500; t += 1) { takeover(t + 0.01); const n = +figs(6, 9); assert(n > 0 && n < 220); assert(n <= last || last < 8, 'drivers only go home'); last = n; } }
{ // THE TUBES THEMSELVES. The flicker lives in the shader, so run that very text, not a copy of it: LEVEL is plain enough to be read as JavaScript
  const js = LEVEL.replace(/\/\/.*$/gm, '').replace(/^\s*uniform .*$/gm, '').replace(/\bfloat (\w+)\(([^)]*)\)\s*\{/g, (_, n, a) => `function ${n}(${a.replace(/float /g, '')}) {`).replace(/\bfloat /g, 'let ').replace(/(^|[^\w.])\.(\d)/g, '$10.$2').replace(/(\d)\.(?!\d)/g, '$1');
  assert(!/\b(vec\d|float|texture\w*|int)\b/.test(js), 'LEVEL has to stay plain numbers, or this test cannot run it');
  const clamp = (x, a, b) => Math.min(b, Math.max(a, x)), lib = { floor: Math.floor, sin: Math.sin, abs: Math.abs, exp: Math.exp, fract: (x) => x - Math.floor(x), mod: (a, b) => a - b * Math.floor(a / b), mix: (a, b, k) => a + (b - a) * k, step: (e, x) => (x < e ? 0 : 1), smoothstep: (a, b, x) => { const k = clamp((x - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); } };
  const alive = new Function(...Object.keys(lib), 'uStill', `let uOn = 0, uHush = 0, uSuit = 0;\n${js}\nreturn alive;`), run = alive(...Object.values(lib), 0), still = alive(...Object.values(lib), 1);
  /** the most times a light turns round (up to down or down to up, by a tenth or more) inside any one second */
  const turns = (f, t0, T, dt = 1 / 60) => { const ev = []; let top = f(t0), low = top, dir = 0; for (let t = t0 + dt; t < t0 + T; t += dt) { const v = f(t); top = Math.max(top, v); low = Math.min(low, v); if (dir >= 0 && v < top - 0.1) { ev.push(t); dir = -1; low = v; } else if (dir <= 0 && v > low + 0.1) { ev.push(t); dir = 1; top = v; } } let m = 0; for (let i = 0, j = 0; i < ev.length; i++) { while (ev[i] - ev[j] >= 1) j++; m = Math.max(m, i - j + 1); } return m; };
  assert(turns((t) => (Math.sin(t * Math.PI * 2 * 5) > 0 ? 1 : 0), 0, 4) >= 9, 'the measure itself: five flashes a second are ten turns');
  const MODES = { dying: [1, [7, 38, 69, 100, 3, 200], [0]], arrow: [4, [0, 1, 3], [0, 1, 2, 3, 4, 5]], shutter: [5, [0, 1], [0, 2, 3]], tired: [8, [5, 11], [0]], steady: [0, [0], [0]], awake: [9, [0], [0]] };
  setCalm(false); const seen = {};
  for (const [name, [mode, seeds, pars]] of Object.entries(MODES)) for (const seed of seeds) for (const par of pars) {
    const own = (t) => { const s = takeover(t); return mode === 9 ? run(mode, seed, par, t) : run(mode, seed, par, t) * (1 - s.hush) + s.on * 1.5; }, alone = (t) => run(mode, seed, par, t); // own: the card is this very suit, the worst that can happen to it
    const n = Math.max(turns(alone, 0, 900), turns(own, 0, 900)); seen[name] = Math.max(seen[name] || 0, n); assert(n <= 6, `${name} seed ${seed} part ${par}: ${n} turns in a second, six is three flashes`);
    for (let t = 0; t < 60; t += 0.37) assert.equal(still(mode, seed, par, t), still(mode, seed, par, 0), `${name} is steady when calm`);
  }
  assert(seen.dying >= 2, 'the dying half does flicker');
  // a card asked for at the worst moment, close to the one that was coming anyway
  for (let k = 0; k < 40; k++) { let asked = false; const from = 5000 + k * 41.3; const n = turns((t) => { if (!asked && t > from + 6) { asked = true; callCard('heart', 7); } const s = takeover(t); return run(1, 38, 0, t) * (1 - s.hush) + s.on * 1.5; }, from, 24); assert(n <= 6, `called at ${from}: ${n}`); }
  setCalm(null); console.log('turns in the worst second', JSON.stringify(seen));
}
{ // the painted sheet: made for the quality asked, painted again when a better one is wanted, given back with the map
  const pen = () => new Proxy({ measureText: (t) => ({ width: t.length * 40 }), createImageData: (w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }) }, { get: (o, k) => (k in o ? o[k] : () => {}), set: (o, k, v) => ((o[k] = v), true) });
  globalThis.document = { createElement: () => ({ width: 0, height: 0, getContext: pen }) };
  const T = cardUniforms.tCards, gone = [], wide = () => T.value.image.width, watch = () => { const t = T.value; t.addEventListener('dispose', () => gone.push(t)); return t; }, mats = (p) => p.group.children.map((m) => m.material);
  const low = K.makeSuit({ quality: 'low' }); assert.equal(wide(), 2048); watch(); const mid = K.makeRules({ quality: 'mid' }); assert.equal(wide(), 3072); assert.equal(gone.length, 1, 'the small one is given back'); const a = watch();
  const high = K.makeCard({ quality: 'high' }); assert.equal(wide(), 4096); const b = watch(); assert(gone.includes(a)); K.makeCard({ quality: 'low' }); assert.equal(T.value, b, 'one map, one sheet, the best that was asked for');
  for (const p of [low, mid, high]) for (const m of mats(p)) assert(m.uniforms.tCards === T, 'all of them look at the same one');
  for (const m of mats(high)) m.dispose(); assert.equal(T.value, null, 'the map went, and the sheet with it'); assert(gone.includes(b)); // this is all world.js does
  takeover(9000); assert(T.value, 'another map that still uses it gets it back'); K.disposeCards(); takeover(9001); assert.equal(T.value, null, 'by hand: gone, and it stays gone');
  K.makeCard({ quality: 'low' }); assert.equal(wide(), 2048, 'and the next map paints its own size');
  // every part, at every level: sound geometry inside its budget
  const S = [['makeSuit', { suit: 'heart' }], ['makeSuit', { suit: 'club', mount: 'roof', y: 20 }], ['makeCards', {}], ['makeArrow', {}], ['makeCountdown', {}], ['makeRules', { mount: 'stand' }], ['makePlayers', {}], ['makeBeam', {}], ['makeShutters', {}], ['makeShutters', { count: 6, open: 0 }], ['makeDoors', { count: 7 }], ['makeCover', {}], ['makeFlood', {}]];
  for (const quality of ['high', 'mid', 'low']) for (const [n, o] of S) { const p = K[n]({ ...o, quality }); assert(p.stats.draws <= 2 && p.stats.tris < { high: 9000, mid: 6000, low: 2600 }[quality], `${n} ${quality} ${JSON.stringify(p.stats)}`); for (const m of p.group.children) { const A = m.geometry.attributes, c = A.position.count; for (const k in A) assert(A[k].array.every(Number.isFinite) && A[k].count === c, `${n}: ${k}`); assert(m.geometry.index.array.every((i) => i < c)); } }
  const f = K.makeDoors({ count: 7, quality: 'low' }), g = f.group.children[0].geometry; assert(Math.abs(g.boundingSphere.center.x) < 0.5 && f.size[0] < 16, 'as long as the seven doors were'); K.disposeCards();
}
{ // what the signs say
  const said = RULES.flat().join(' '); assert(!/PLAYER|GAME|CHOOSE/.test(said));
}
assert.equal(RULES.length, 12); for (const r of RULES) assert(!/[\u2013\u2014-]/.test(r.join(' ')), 'no dashes'); for (const [s, n] of FACES) assert(SUITS.includes(s) && n > 0 && n < 14);
console.log('cards ok');
