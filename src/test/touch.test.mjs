// He touches what is drawn: the rider against the nearest triangle of his machine, in everything he does. Not against numbers in a file, so a machine that is drawn anew is measured anew.
import assert from 'node:assert/strict';
import { createVehicle } from '../src/game/render/vehicles.js';
import { drawnOf, against } from './drawn.mjs';
let n = 0; const check = (what, f) => { f(); n++; console.log(`ok ${what}`); };
const PAINT = { body: '#c00', stripe: '#fff', trim: '#111', line: '#fff', flake: 0 }, UPRIGHT = ['bike', 'veleno', 'diva'], LAID = ['kurenai'], all = [...UPRIGHT, ...LAID];
const POSES = { standing: { V: 0 }, 'at ease': { V: 0, ease: 1 }, cruise: { V: 25, throttle: 0.4 }, tuck: { V: 65, throttle: 1 }, braking: { V: 40, brake: 1 }, left: { V: 35, lean: -0.95 }, 'half left': { V: 35, lean: -0.7 }, right: { V: 35, lean: 0.95 }, 'half right': { V: 35, lean: 0.7 }, wheelie: { V: 25, throttle: 1, up: 0.7 } }, WAITS = ['standing', 'at ease'];
const seen = {}; for (const k of all) { const v = createVehicle(k, PAINT, { q: 1 }), D = drawnOf(v); for (const p in POSES) { const lean = POSES[p].lean || 0, up = v.broad ? Math.max(0, v.broad[0] * Math.sin(Math.abs(lean)) - v.broad[1] * Math.cos(lean)) : 0; seen[`${k}, ${p}`] = { k, p, ...against(v, D, POSES[p], { up }) }; } }
const each = (f) => { for (const w in seen) f(seen[w], w); }, mm = (x) => `${(x * 1000).toFixed(0)} mm`;
/** what gives: the cushion under him and his own flesh. Everything else is hard */
const SOFT = 0.04, HARD = 0.018, sits = (part) => /pelvis|thigh/.test(part);
check('both feet stand on what is drawn for them: the ball of the foot on the peg, or the whole sole on the board', () => each((r, w) => { r.sole.forEach(([heel, ball], i) => { if (WAITS.includes(r.p) && r.K.leg[i].ankle[1] < 0.12) return; /* this one is on the road */ assert.ok(ball < 0.01, `${w}: ball of foot ${i} ${mm(ball)}`); if (LAID.includes(r.k)) assert.ok(heel < 0.01, `${w}: heel ${i} ${mm(heel)}`); }); }));
check('waiting one foot is flat on the road and the other one stays on its peg', () => each((r, w) => { if (WAITS.includes(r.p)) assert.equal(r.K.leg.filter((l) => l.ankle[1] < 0.12).length, 1, w); }));
check('his hands go round the drawn grips', () => each((r, w) => { if (r.p === 'at ease' && UPRIGHT.includes(r.k)) return; /* one lies on his thigh, one on the tank */ for (const h of r.hand) assert.ok(h < 0.02, `${w}: ${mm(h)} from the middle of his fist`); }));
check('there is no air under him', () => each((r, w) => assert.ok(r.seat < 0.016, `${w}: ${mm(r.seat)}`)));
check('who has a back rest lies against it, and leaves it by less than a hand when he works', () => each((r, w) => { if (!LAID.includes(r.k)) return; const far = Math.max(...r.rest), calm = ['cruise', 'standing', 'at ease'].includes(r.p); assert.ok(far < (calm ? 0.012 : 0.085), `${w}: ${r.rest.map(mm)}`); assert.ok(Math.min(...r.rest) > -0.02, `${w}: ${r.rest.map(mm)}`); }));
check('nothing of him goes into the machine: hard parts stay out of it, and only the cushion gives', () => each((r, w) => { for (const part in r.in) assert.ok(r.in[part] < (sits(part) ? SOFT : HARD), `${w}: ${part} ${mm(r.in[part])} at ${r.spot[part].map((x) => x.toFixed(2))}`); }));
console.log(`\ntouch: ${n} checks passed`);
