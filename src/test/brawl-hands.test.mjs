// STREET FIGHT: riding and hitting well has to pay. A race is a rough thing and twelve of them still say little (one place either way decided it), so here are thirty six with good hands and thirty six with poor ones.   node test/brawl-hands.test.mjs
import assert from 'node:assert/strict'; import { spawn } from 'node:child_process'; import { run } from './fight-race.mjs';
const N = 36, me = new URL(import.meta.url).pathname;
if (process.argv[2]) { for (let seed = +process.argv[3]; seed <= N; seed += 3) { const q = run('kite', { seed, hands: process.argv[2] }); console.log(JSON.stringify([q.end?.reason === 'finish' ? q.end.pos : 7, q.most])); } process.exit(0); }
const half = (hands, from) => new Promise((done) => { let s = ''; const p = spawn(process.execPath, [me, hands, String(from)], { stdio: ['ignore', 'pipe', 'inherit'] }); p.stdout.on('data', (d) => (s += d)); p.on('close', (code) => done(code ? [] : s.trim().split('\n').map((l) => JSON.parse(l)))); });
const both = async (hands) => (await Promise.all([half(hands, 1), half(hands, 2), half(hands, 3)])).flat(), mean = (a) => a.reduce((x, y) => x + y, 0) / a.length;
const sharp = await both('sharp'), poor = await both('poor'), P = (a) => a.map((q) => q[0]); assert.equal(sharp.length, N); assert.equal(poor.length, N);
console.log(`good hands ${P(sharp).join(' ')}, mean ${mean(P(sharp)).toFixed(1)} \u00b7 poor ones ${P(poor).join(' ')}, mean ${mean(P(poor)).toFixed(1)}`);
assert.ok(mean(P(sharp)) < mean(P(poor)) - 1.5, `${P(sharp)} against ${P(poor)}`); assert.ok(P(sharp).filter((p) => p === 1).length >= N / 4, 'a good rider wins now and then'); assert.ok(P(poor).filter((p) => p <= 3).length <= N / 3, 'and a poor one seldom gets near it');
console.log('brawl, hands: good ones are in front');
