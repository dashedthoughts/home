// The bars of the screen in the car when YouTube plays: they move, they stay in their frame, they keep the beat.
import assert from 'node:assert/strict'; import { dance } from '../src/game/eq.js';
let n = 0; const ok = (name, f) => { f(); n++; console.log('ok', name); };
const at = (t) => Array.from(dance(new Float32Array(24), t));
const film = Array.from({ length: 1200 }, (_, i) => at(5000 + i / 60)); // twenty seconds, far from zero as a page that has been open for a while
ok('every bar stays between 0 and 1', () => { for (const f of film) for (const v of f) assert.ok(Number.isFinite(v) && v >= 0 && v <= 1); });
ok('every bar moves', () => { for (let b = 0; b < 24; b++) { const c = film.map((f) => f[b]); assert.ok(Math.max(...c) - Math.min(...c) > 0.2, `bar ${b} moves ${(Math.max(...c) - Math.min(...c)).toFixed(2)}`); } });
ok('the bars do not move as one', () => { for (const f of film.filter((_, i) => i % 40 === 0)) assert.ok(Math.max(...f) - Math.min(...f) > 0.08); });
ok('the low bars jump on the beat', () => { const beat = 60 / 116; let up = 0; for (let k = 0; k < 20; k++) { const t = Math.ceil(5000 / beat) * beat + k * beat; if (at(t + 0.01)[0] > at(t - 0.02)[0] + 0.25) up++; } assert.ok(up >= 19, `${up} of 20`); });
console.log(`${n} checks passed`);
