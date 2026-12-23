// The white screen: one pixel that is not a number, spread over the whole frame by the bloom. 23 Dec 2026, live, on a real graphics card.
import fs from 'node:fs'; import path from 'node:path'; import assert from 'node:assert/strict';
const dir = 'src/game/render', files = fs.readdirSync(dir, { recursive: true }).filter((f) => f.endsWith('.js')); let n = 0;
for (const f of files) {
  const t = fs.readFileSync(path.join(dir, f), 'utf8');
  // at the edge of a shape 1. - t can fall a hair below nought, and a power of that has no answer
  for (const m of t.matchAll(/(?<![.\w])pow\((1\. - (?!clamp)[^;]{0,60})/g)) assert.fail(`${f}: pow(${m[1]} needs max(0., ...)`);
  for (const m of t.matchAll(/if \(!\([^)]*>= 0\.\)\)/g)) assert.fail(`${f}: ${m[0]} is a test drivers throw away. Use ok3() in post.js`);
  n++;
}
const post = fs.readFileSync(path.join(dir, 'post.js'), 'utf8'), fin = post.slice(post.indexOf('void main(){\n      vec2 c'), post.indexOf('export function createPost'));
assert.ok(post.includes('floatBitsToUint'), 'the guard reads bits');
assert.equal((fin.match(/texture2D\(tDiffuse/g) || []).length, (fin.match(/ok3\(texture2D\(tDiffuse/g) || []).length, 'every read in the last pass goes through the guard');
assert.ok(/texel = vec4\(ok3\(texel\.rgb\), 1\.\)/.test(post), 'the bloom only ever sees sound numbers');
console.log(`ok: ${n} files, no risky power, every read of the picture is guarded`);
