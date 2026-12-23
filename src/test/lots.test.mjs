// The surveyed streets (src/game/render/tokyo/lots.js): small, nameless, and true to the numbers everybody knows
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { SURVEY, street, turned } from '../src/game/render/tokyo/lots.js';

const text = readFileSync(new URL('../src/game/render/tokyo/lots.js', import.meta.url), 'utf8');
const all = Object.entries(SURVEY).flatMap(([p, P]) => Object.keys(P.streets).map((id) => [p, id, street(p, id)]));
const lots = (s) => [...s.left, ...s.right].filter((o) => o.kind === 'lot');
const mid = (a) => [...a].sort((x, y) => x - y)[a.length >> 1];

test('the survey is small and carries no name from the map but place and road names', () => {
  assert.ok(Buffer.byteLength(text) < 61440, 'under 60 KB');
  assert.ok(!/[^\x00-\x7f]/.test(text), 'nothing copied from the Japanese labels');
  assert.match(text, /OpenStreetMap contributors/);
});

test('every street unpacks into sane buildings, in order, inside its length', () => {
  for (const [p, id, s] of all) for (const side of [s.left, s.right]) {
    let at = 0;
    for (const o of side) {
      assert.ok(o.at >= at - 0.15 && o.w > 0, `${p}/${id} in order at ${o.at}`); at = o.at + o.w;
      if (o.kind === 'lot') assert.ok(o.d >= 2 && o.h >= 2 && o.h < 260 && /[sorhipt]/.test(o.use), `${p}/${id} ${JSON.stringify(o)}`);
    }
    assert.ok(at <= s.len + 1.5, `${p}/${id} ends at ${at} of ${s.len}`);
  }
});

test('the measured streets agree with their published widths', () => {
  const wide = (p, id) => { const { wall } = street(p, id); return wall[0] + wall[1]; };
  for (const [p, id, m] of [['ginza', 'chuo', 27.3], ['ginza', 'harumi', 36.4], ['akihabara', 'chuo', 36], ['omotesando', 'omotesando', 36.4]]) assert.ok(Math.abs(wide(p, id) - m) < 4, `${p} ${id}: ${wide(p, id)} against ${m}`);
  assert.ok(mid(lots(street('kabukicho', 'ichiban')).map((o) => o.w)) < 9, 'narrow lots in Kabukicho');
});

test('walking a street from the other end changes sides and nothing else', () => {
  const s = street('kabukicho', 'sakura'), t = turned(s), b = turned(t);
  assert.equal(t.left.length, s.right.length);
  s.left.forEach((o, i) => { assert.ok(Math.abs(b.left[i].at - o.at) < 1e-6); assert.equal(b.left[i].corner, o.corner); });
});

test('no street doubles back on itself, so no building is counted twice', () => {
  for (const [p, id, s] of all) {
    let long = 0; const L = s.line;
    for (let i = 1; i < L.length; i++) {
      const ax = L[i][0] - L[i - 1][0], az = L[i][1] - L[i - 1][1], a = Math.hypot(ax, az); long += a;
      if (i > 1) { const bx = L[i - 1][0] - L[i - 2][0], bz = L[i - 1][1] - L[i - 2][1]; assert.ok((ax * bx + az * bz) / a / Math.hypot(bx, bz) > -0.3, `${p}/${id} turns back at ${L[i - 1]}`); }
    }
    assert.ok(Math.abs(long - s.len) < Math.max(3, s.len * 0.02), `${p}/${id}: ${s.len} of buildings on ${long.toFixed(0)} of road`);
  }
});
