// The Fix button (H): your car is whole again on the move, and it is no way round a street fight or a wreck.
import assert from 'node:assert/strict';
import { createSim } from '../src/game/sim.js';
import * as T from '../src/game/track/circuit.js';
let n = 0; const check = (name, f) => { f(); n++; console.log('ok', name); }, make = (over) => { T.useMap('kite'); return createSim({ mode: 'play', seed: 1, config: { map: 'kite', car: 'wedge', mode: 'race', police: false, ...over } }); };
check('in a race it makes the car whole, as often as it is asked', () => { const s = make(); s.S.hp = 0.2; assert.equal(s.fix(), true); assert.equal(s.S.hp, 1); s.S.hp = 0.6; assert.equal(s.fix(), true); assert.equal(s.S.hp, 1); });
check('not in a street fight', () => { const s = make({ mode: 'brawl', car: 'bike' }); s.S.hp = 0.4; assert.equal(s.fix(), false); assert.equal(s.S.hp, 0.4); });
check('not once it is over', () => { for (const k of ['over', 'done']) { const s = make(); s.S.hp = 0.1; s.S[k] = true; assert.equal(s.fix(), false); assert.equal(s.S.hp, 0.1); } });
console.log(`${n} checks passed`); process.exit(0);
