// How the cars drove before and how they drive now, side by side, through the same hands.
//   node tools/review/traces.mjs [old commit] [--laps]      from src/. --laps adds a lap of every car on every map, and takes minutes
// The old code is read out of git into a temporary folder. Nothing in the repo is touched.
import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync, symlinkSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const args = process.argv.slice(2), laps = args.includes('--laps'), rev = args.find((a) => !a.startsWith('--')) || 'c2da08f', src = resolve(import.meta.dirname, '../..'), repo = resolve(src, '..');
const dir = mkdtempSync(join(tmpdir(), 'traces-')), tar = execFileSync('git', ['-C', repo, 'archive', rev, 'src/src/game', 'src/src/lib', 'src/test/hands.mjs', 'src/package.json'], { maxBuffer: 1e9 });
execFileSync('tar', ['x', '-C', dir], { input: tar }); symlinkSync(join(src, 'node_modules'), join(dir, 'src/node_modules'));
const load = async (root) => { const at = (f) => import(pathToFileURL(join(root, f)).href); return { ...(await at('src/game/physics.js')), ...(await at('src/game/config.js')), sim: await at('src/game/sim.js'), T: await at('src/game/track/circuit.js'), hands: await at('test/hands.mjs') }; };

const D = 180 / Math.PI, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
function traces(M, k) {
  const { freshBody, stepBody, gearTop, gearsOf, DT } = M, car = M.CARS[k], env = { grip: 1, brake: 1, k: 0, x: 0, cam: 0, slope: 0, draft: 0, boost: 0, canBoost: true, assist: 0, help: 0, top: 1, locked: false };
  const roll = (v) => { const b = freshBody(car); b.V = v; b.throttle = 0.5; b.temp = 0.7; while (b.gear < gearsOf(car) && v > gearTop(car, b.gear) * 0.95) b.gear++; return b; };
  const run = (b, s, f, each) => { for (let t = 0; t < s; t += DT) { stepBody(b, { steer: 0, throttle: 0, brake: 0, hand: false, boost: false, ...f(t, b) }, env, DT, {}); each?.(b, t); } return b; };
  const most = (v, s, f) => { let m = 0; run(roll(v), s, f, (b) => { m = Math.max(m, Math.abs(b.beta) * D); }); return m; };
  const step = () => { const r = []; run(roll(30), 1.6, () => ({ steer: 1, throttle: 0.45 }), (b) => { b.V = 30; r.push(Math.abs(b.lat) / 9.81); }); const e = r.slice(-30).reduce((p, q) => p + q) / 30; return `${e.toFixed(2)} g, ${(r.findIndex((q) => q > e * 0.63) * DT).toFixed(2)} s`; };
  const slalom = () => { let x = 0, wide = 0, slid = 0; run(roll(28), 6, (t, b) => ({ steer: Math.sin(t * 4.4) > 0 ? 1 : -1, throttle: b.V < 28 ? 0.7 : 0.2 }), (b) => { x += b.V * Math.sin(b.phi) * DT; wide = Math.max(wide, Math.abs(x)); slid = Math.max(slid, Math.abs(b.beta) * D); }); return `${slid.toFixed(0)}`; };
  const drift = () => { let a = 0, n = 0, spun = false; run(roll(28), 6, (t, b) => (t < 0.35 ? { steer: 1, hand: true } : { steer: clamp((0.7 - b.beta) * 3 - (b.r - b.lat / Math.max(8, b.V)) * 0.35, -1, 1), throttle: 1, analog: true }), (b, t) => { if (Math.abs(b.beta) > 1.5) spun = true; if (t > 2) { a += b.beta * D; n++; } }); return `${(a / n).toFixed(0)}${spun ? ' spun' : ''}`; };
  const gas = (th) => most(22, 4, (t) => ({ steer: 1, throttle: t < 1 ? 0.35 : th, analog: true })).toFixed(0);
  return { 'full lock at 108 km/h': step(), 'lift in a bend, degrees': most(40, 2.5, (t) => ({ steer: 0.8, throttle: t < 1 ? 0.5 : 0, analog: true })).toFixed(0), 'brake in a bend, degrees': most(30, 1.5, (t) => ({ steer: 0.8, throttle: t < 0.5 ? 0.5 : 0, brake: t < 0.5 ? 0 : 1, analog: true })).toFixed(0), 'slalom, degrees': slalom(), 'gas at 50, 70, 100%, degrees': [0.5, 0.7, 1].map(gas).join(' '), 'drift held, degrees': drift() };
}
function lap(M, k, map) { M.T.useMap(map); let end = null, walls = 0; const sim = M.sim.createSim({ mode: 'play', seed: 1, config: { mode: 'trial', car: k, map, police: false }, onEvent: (e) => { if (e.type === 'wall') walls++; if (e.type === 'complete' || e.type === 'over') end = e; } }), go = M.hands.driver({ pace: 0.8 }); for (let t = 0; t < 500 && !end; t += M.sim.STEP) { go(sim.input, sim.S, sim); sim.step(M.sim.STEP); } return sim.S.lapTimes[0] ? `${sim.S.lapTimes[0].toFixed(1)}${walls ? ` (${walls})` : ''}` : 'no lap'; }

try {
  const was = await load(join(dir, 'src')), now = await load(src), cars = Object.keys(now.CARS).filter((k) => !now.CARS[k].bike);
  const W = Object.fromEntries(cars.map((k) => [k, was.CARS[k] ? traces(was, k) : null])), N = Object.fromEntries(cars.map((k) => [k, traces(now, k)]));
  console.log(`| before (${rev}) / now | ${Object.keys(N[cars[0]]).join(' | ')} |\n|${'---|'.repeat(7)}`);
  for (const k of cars) console.log(`| ${now.CARS[k].name} | ${Object.keys(N[k]).map((q) => `${W[k]?.[q] ?? 'none'} / ${N[k][q]}`).join(' | ')} |`);
  if (laps) { const maps = ['tokyo', 'kite', 'suzuka', 'pass']; console.log(`\n| lap at a calm 0.8 of the pace, seconds (walls touched), before / now | ${maps.join(' | ')} |\n|${'---|'.repeat(5)}`); for (const k of Object.keys(now.CARS)) console.log(`| ${now.CARS[k].name} | ${maps.map((m) => `${was.CARS[k] ? lap(was, k, m) : 'none'} / ${lap(now, k, m)}`).join(' | ')} |`); }
} finally { rmSync(dir, { recursive: true, force: true }); }
