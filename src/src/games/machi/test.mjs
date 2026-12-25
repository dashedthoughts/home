// MACHI core tests: node src/games/machi/test.mjs
import { World } from './core/world.js';
import { ID, OPAQUE, BLOCKS, SHAPE, PALETTE_ORDER } from './core/blocks.js';
import { meshRegion, meshChunk, FACES } from './core/mesher.js';
import { tokyo, flatPark, emptyLot, randomDistrict, rng, GY } from './core/gen.js';
import { GLYPHS } from './core/glyphs.js';
import { encodeWorld, decodeWorld, parseImport } from './core/save.js';
import { Editor } from './core/editor.js';
import { buildStamps, letterStamp } from './core/stamps.js';
import { Walker, overlapsSolid } from './core/walker.js';

let fails = 0, passes = 0;
const ok = (c, msg) => { if (c) passes++; else { fails++; console.log('  FAIL', msg); } };
const section = (s) => console.log('\n' + s);
const eqArr = (a, b) => { if (a.length !== b.length) return false; for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return false; return true; };
const hash = (a) => { let h = 2166136261; for (let i = 0; i < a.length; i++) { h ^= a[i]; h = Math.imul(h, 16777619); } return h >>> 0; };
const count = (w, box, ids) => { const [x0, y0, z0, x1, y1, z1] = box; const set = new Set([].concat(ids).map((k) => ID[k])); let n = 0; for (let y = y0; y <= y1; y++) for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) if (set.has(w.get(x, y, z))) n++; return n; };

// ---------------------------------------------------------------
section('1. Default world: deterministic, with its landmarks');
const t0 = performance.now();
const A = tokyo(1977), B = tokyo(1977), C = tokyo(42);
console.log(`  tokyo() built and lit in ${((performance.now() - t0) / 3).toFixed(0)} ms (avg), hash ${hash(A.blocks).toString(16)}`);
ok(eqArr(A.blocks, B.blocks) && eqArr(A.light, B.light), 'same seed gives identical voxels and light');
ok(!eqArr(A.blocks, C.blocks), 'different seed gives a different world');
const LM = A.meta.landmarks;
for (const k of ['shotengai', 'canal', 'bridge', 'shrine', 'honden', 'torii', 'ramen', 'konbini', 'rooftop', 'plot', 'karaoke', 'sento', 'bookshop', 'izakaya', 'vending', 'kissa', 'oldhouse', 'viaduct', 'lanterns', 'kei']) ok(Array.isArray(LM[k]), `landmark ${k} recorded`);
ok(count(A, LM.torii, 'vermilion') >= 25 && count(A, LM.torii, 'black') >= 12, `torii is vermilion and black (${count(A, LM.torii, 'vermilion')} vermilion)`);
ok(count(A, LM.shrine, 'sakura') >= 800, `big sakura in the shrine (${count(A, LM.shrine, 'sakura')} blossom voxels)`);
ok(count(A, LM.shrine, 'paperlamp') >= 4, 'stone lanterns are lit');
ok(count(A, LM.canal, 'water') === 96 * 8, `canal holds a full layer of water (${count(A, LM.canal, 'water')})`);
ok(count(A, LM.bridge, 'vermilion') >= 16 && count(A, LM.bridge, 'wood') >= 60, 'arched bridge with vermilion parapets and a wooden deck');
ok(count(A, LM.viaduct, 'rail') >= 96 * 8 && A.meta.train && A.meta.train.axis === 'z', 'viaduct carries a rail bed and a train line');
ok(count(A, LM.viaduct, 'brick') > 2000, 'brick arches under the viaduct');
ok(count(A, LM.vending, 'screen') === 6, 'three vending machines with glowing screens');
ok(count(A, LM.lanterns, ['lantern', 'paperlamp']) >= 27, 'lantern strings across the shotengai');
ok(count(A, LM.rooftop, 'tank') >= 48 && count(A, LM.rooftop, 'grass') >= 10, 'rooftop garden with a water tank');
ok(count(A, LM.kei, 'kei') >= 20, 'parked kei truck');
ok(count(A, [14, 44, 60, 15, 45, 61], 'brick') === 8 && A.get(15, 46, 60) === ID.neonred, 'sento chimney with its warning light');
ok(count(A, LM.konbini, 'konbini') >= 20, 'konbini glows');
for (const k of ['neonpink', 'neoncyan', 'neonred', 'neonamber', 'neongreen', 'neonblue']) ok(count(A, [0, 0, 0, 95, 47, 95], k) > 0, `neon colour ${k} is used`);
ok(A.meta.wires.length >= 20, `power lines and lantern wires (${A.meta.wires.length})`);
// signs: the glyph voxels must be exactly the authored glyphs
const checkGlyph = (ch, at, neon) => { const g = GLYPHS[ch]; for (let r = 0; r < g.length; r++) for (let c = 0; c < g[0].length; c++) { const [x, y, z] = at(c, r); const on = A.get(x, y, z) === ID[neon]; if (on !== (g[r][c] === '#')) return false; } return true; };
// generated signs: narrow plates (neon frame, dark board) whose text the renderer draws in Noto Sans JP
for (const t of ['ラーメン', 'カラオケ', '湯', '本', '酒', 'ホテル', 'BAR']) {
  const sg = A.meta.signs.find((q) => q.t === t);
  if (!sg) { ok(false, `sign ${t} recorded`); continue; }
  const [x0, y0, z0, x1, y1, z1] = sg.box; let inner = 0, frame = 0, total = 0;
  for (let y = y0; y <= y1; y++) for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) { const k = BLOCKS[A.get(x, y, z)].key; total++; if (k === 'signboard' || k === 'darkwood') inner++; if (k.startsWith('neon')) frame++; }
  ok(Math.max(x1 - x0, z1 - z0) + 1 <= 7 && inner >= sg.iw * sg.ih && (frame > 0 || t === '本'), `sign ${t}: plate ${Math.max(x1 - x0, z1 - z0) + 1} wide, board ${inner}, neon frame ${frame}`);
}
ok(A.meta.signs.every((q) => q.iw <= 5), 'sign plates are at most 7 voxels (3.5 m) wide');
for (const [n, f] of [['park', flatPark], ['district', () => randomDistrict(5)], ['empty', emptyLot]]) { const w = f(); let s = 0; for (const b of w.blocks) if (b) s++; ok(s > 96 * 96 * 4, `template ${n} builds (${s} voxels)`); }

{
  // the evening: played in order from the sleeping block, every favour starts at 0, finishes after its blocks, and
  // the parts of the block that wake up never finish a favour on their own
  const { REQUESTS, RESIDENTS, progress, nextRequest } = await import('./core/requests.js');
  const { sleepingBlock, wakeList, REGIONS } = await import('./core/sleep.js');
  const base = sleepingBlock().world, { world: w, patches } = sleepingBlock();
  ok(REQUESTS.length === 12 && new Set(REQUESTS.map((r) => r.id)).size === 12, 'twelve different favours');
  ok(REQUESTS.every((r) => RESIDENTS[r.who]), 'every favour has a neighbour');
  ok(new Set(REQUESTS.map((r) => r.tool || (r.photo ? 'photo' : 'walk'))).size >= 7, 'the chain teaches seven different things');
  ok(REQUESTS.every((r, i) => !i || r.hour > REQUESTS[i - 1].hour), 'the evening only moves forward');
  const names = buildStamps().map((q) => q.name);
  ok(REQUESTS.every((r) => !r.stamp || names.includes(r.stamp)), 'every piece a favour hands you exists');
  let lit = 0, litAwake = 0; const LIT = (b) => BLOCKS[b].emit; for (let i = 0; i < w.N; i++) { if (LIT(w.blocks[i])) lit++; if (LIT(A.blocks[i])) litAwake++; }
  ok(lit < litAwake * 0.02, `the block starts asleep (${lit} lit voxels against ${litAwake} awake)`);
  const wake = (names2) => { for (const q of names2) { ok(!!REGIONS[q], `region ${q} exists`); for (const [x, y, z, b] of wakeList(w, patches, q)) w.set(x, y, z, b); } };
  const done = [];
  for (const r of REQUESTS) {
    ok(nextRequest({ done }) === r, `"${r.id}" comes next`);
    if (r.wakesFirst) wake(r.wakesFirst);
    if (!r.photo && !r.walk) {
      ok(progress(r, w, base) < r.need && (r.id === 'shop' || progress(r, w, base) === 0), `"${r.id}" is not done before you start (${progress(r, w, base)})`);
      const [x0, y0, z0, x1, y1, z1] = r.box; let n = 0;
      const id = r.less ? 0 : r.ids ? ID[r.ids[0]] : ID.stone, over = r.less || r.tool === 'paint';
      for (let y = y0; y <= y1 && n < r.need; y++) for (let z = z0; z <= z1 && n < r.need; z++) for (let x = x0; x <= x1 && n < r.need; x++) { const c = w.get(x, y, z); if (r.less ? c === ID.crate : over ? c !== 0 : c === 0) { w.set(x, y, z, id); n++; } }
      ok(progress(r, w, base) >= r.need, `"${r.id}" completes after ${r.need} (${progress(r, w, base)})`);
    }
    wake(r.wakes); done.push(r.id);
  }
  ok(nextRequest({ done }) === null, 'and then the evening is over');
  let asleep = 0; for (const p of Object.values(patches)) for (let i = 0; i < p.length; i += 5) if (w.get(p[i], p[i + 1], p[i + 2]) === p[i + 3]) asleep++;
  ok(asleep === 0, `after twelve favours nothing is left asleep (${asleep})`);
  // the pieces the game hands you do the job when put down once per ask
  const S = Object.fromEntries(buildStamps().map((q) => [q.name, q]));
  for (const [rid, name, at, times] of [['bench', 'Bench', [8, 4, 31], 1], ['vending', 'Vending machine', [45, 4, 57], 1], ['shop', 'Flower shop', [64, 4, 34], 1], ['canal', 'Street lamp', [20, 4, 82], 3], ['garden', 'Planter', [32, 23, 57], 2]]) {
    const q = sleepingBlock().world, r = REQUESTS.find((k) => k.id === rid), ed = new Editor(q);
    for (let k = 0; k < times; k++) ed.stamp(S[name], at[0] + k * 4, at[1], at[2], r.rot || 0);
    ok(progress(r, q, base) >= r.need, `${times} x ${name} finishes "${rid}" (${progress(r, q, base)}/${r.need})`);
  }
  // people: everyone finds ground to stand on, nobody walks into a wall or the canal
  const { Life } = await import('./core/life.js');
  const L = new Life(w, rng(3)); for (const id of Object.keys(RESIDENTS)) L.resident(id); L.extras(6);
  ok(L.people.length === 16, 'ten neighbours and six passers-by');
  let inWall = 0, wet = 0, walked = 0; const from = L.people.map((q) => [q.x, q.z]);
  for (let i = 0; i < 60 * 90; i++) { L.step(1 / 60, null); if (i % 10 === 0) for (const q of L.people) { const b = w.get(Math.floor(q.x), Math.floor(q.y + 1.6), Math.floor(q.z)); if (b && OPAQUE[b]) inWall++; if (w.get(Math.floor(q.x), Math.floor(q.y), Math.floor(q.z)) === ID.water) wet++; } }
  L.people.forEach((q, i) => { if (Math.hypot(q.x - from[i][0], q.z - from[i][1]) > 2) walked++; });
  ok(inWall === 0 && wet === 0, `90 seconds of strolling: ${inWall} steps in a wall, ${wet} in the canal`);
  ok(walked >= 10, `${walked} of 16 are somewhere else after 90 seconds`);
}
{
  const plot = A.meta.landmarks.plot; let filled = 0; for (let z = plot[2]; z <= plot[5]; z++) for (let x = plot[0] + 1; x < plot[3]; x++) if (A.get(x, GY + 1, z)) filled++;
  ok(filled === 0, 'the empty plot is empty above head height');
}

// ---------------------------------------------------------------
section('2. Mesher: hidden-face culling and vertex AO');
const quads = (m) => m.ni / 6;
{
  const w = new World(16, 16, 16); w.setRaw(5, 5, 5, ID.stone); w.relight();
  const m = meshRegion(w, 0, 0, 0, 16, 16, 16).opaque;
  ok(quads(m) === 6 && m.nv === 24, 'lone cube: 6 faces');
  ok([...m.dat].filter((_, i) => i % 4 === 2).every((a) => a === 3), 'lone cube: no occlusion');
  w.setRaw(6, 5, 5, ID.stone); w.relight();
  ok(quads(meshRegion(w, 0, 0, 0, 16, 16, 16).opaque) === 10, 'two cubes share a hidden face: 10 faces');
}
{
  const w = new World(16, 16, 16); w.fill(4, 4, 4, 6, 6, 6, ID.stone); w.relight();
  ok(quads(meshRegion(w, 0, 0, 0, 16, 16, 16).opaque) === 54, '3x3x3 solid: only the 54 outer faces');
}
{
  // AO on the top face of floor cell (1,0,1) with a wall at (2,1,1): the two vertices on that edge get ao 2
  const w = new World(16, 16, 16); w.fill(0, 0, 0, 2, 0, 2, ID.stone); w.setRaw(2, 1, 1, ID.stone); w.relight();
  const m = meshRegion(w, 1, 0, 1, 2, 1, 2).opaque;
  let top = -1; for (let q = 0; q < quads(m); q++) if (m.dat[q * 16 + 1] === 2) top = q;
  const ao = [0, 1, 2, 3].map((c) => m.dat[(top * 4 + c) * 4 + 2]);
  const xs = [0, 1, 2, 3].map((c) => m.pos[(top * 4 + c) * 3]);
  ok(top >= 0 && ao.every((a, c) => a === (xs[c] === 2 ? 2 : 3)), `AO next to one wall: [${ao}] at x [${xs}]`);
  w.setRaw(1, 1, 2, ID.stone); w.relight();
  const m2 = meshRegion(w, 1, 0, 1, 2, 1, 2).opaque;
  let t2 = -1; for (let q = 0; q < quads(m2); q++) if (m2.dat[q * 16 + 1] === 2) t2 = q;
  const ao2 = [0, 1, 2, 3].map((c) => m2.dat[(t2 * 4 + c) * 4 + 2]);
  const p2 = [0, 1, 2, 3].map((c) => [m2.pos[(t2 * 4 + c) * 3], m2.pos[(t2 * 4 + c) * 3 + 2]]);
  const corner = p2.findIndex(([x, z]) => x === 2 && z === 2);
  ok(ao2[corner] === 0, `AO in an inside corner (two walls) is 0: [${ao2}]`);
  ok(ao2.filter((a) => a === 2).length === 2 && ao2.filter((a) => a === 3).length === 1, 'AO: corner neighbours 2, far vertex 3');
}
{
  // whole default world: every emitted cube face borders a non-opaque cell, and the face count is exact
  let emitted = 0, hidden = 0, expected = 0;
  const w = A;
  for (let i = 0; i < w.nChunks; i++) {
    const m = meshChunk(w, i).opaque;
    for (let q = 0; q < m.ni / 6; q++) {
      const v = q * 4, id = m.dat[v * 4], f = m.dat[v * 4 + 1];
      if (SHAPE[id] !== 0 || (m.dat[v * 4 + 3] & 15) > 3) continue; // (sprays of leaves and flower pots are not faces of a cube)
      emitted++;
      const F = FACES[f];
      let cx = 0, cy = 0, cz = 0; for (let c = 0; c < 4; c++) { cx += m.pos[(v + c) * 3]; cy += m.pos[(v + c) * 3 + 1]; cz += m.pos[(v + c) * 3 + 2]; }
      cx = Math.floor(cx / 4 - F.n[0] * 0.5); cy = Math.floor(cy / 4 - F.n[1] * 0.5); cz = Math.floor(cz / 4 - F.n[2] * 0.5);
      const nx = cx + F.n[0], ny = cy + F.n[1], nz = cz + F.n[2];
      const nb = ny < 0 ? 255 : w.get(nx, ny, nz);
      if (nb === 255 || OPAQUE[nb]) hidden++;
    }
  }
  for (let y = 0; y < w.H; y++) for (let z = 0; z < w.D; z++) for (let x = 0; x < w.W; x++) {
    const b = w.get(x, y, z); if (!b || SHAPE[b] !== 0 || b === ID.water || b === ID.glass) continue;
    for (const F of FACES) { const ny = y + F.n[1]; if (ny < 0) continue; const nb = w.get(x + F.n[0], ny, z + F.n[2]); if (!OPAQUE[nb]) expected++; }
  }
  ok(hidden === 0, `no hidden faces in the default world (${emitted} cube faces checked)`);
  ok(emitted === expected, `face count matches brute force (${emitted} vs ${expected})`);
}

// ---------------------------------------------------------------
section('3. Light: incremental updates equal a full recompute');
const palette = ['stone', 'air', 'air', 'neonpink', 'neoncyan', 'lantern', 'glass', 'sakura', 'water', 'plaster', 'konbini', 'air', 'slabstone', 'window'];
{
  const R = rng(9);
  const w = new World(40, 32, 40);
  w.fill(0, 0, 0, 39, 3, 39, ID.concrete);
  for (let i = 0; i < 60; i++) { const x = (R() * 36) | 0, z = (R() * 36) | 0, h = 4 + ((R() * 20) | 0); w.fill(x, 4, z, x + 3, h, z + 3, ID[palette[(R() * palette.length) | 0]]); }
  w.relight();
  let bad = 0, firstBad = -1;
  for (let e = 0; e < 200; e++) {
    const x = (R() * 40) | 0, y = 3 + ((R() * 26) | 0), z = (R() * 40) | 0;
    w.set(x, y, z, ID[palette[(R() * palette.length) | 0]]);
    const ref = w.clone(); ref.relight();
    if (!eqArr(ref.light, w.light)) { bad++; if (firstBad < 0) firstBad = e; }
  }
  ok(bad === 0, `200 random edits, compared after every edit: ${bad} mismatches${firstBad >= 0 ? ' (first at ' + firstBad + ')' : ''}`);
}
{
  const R = rng(12);
  const w = A.clone();
  let bad = 0;
  for (let e = 0; e < 200; e++) {
    const x = (R() * 96) | 0, z = (R() * 96) | 0; const top = w.topY(x, z);
    const y = Math.max(0, Math.min(47, top + ((R() * 4) | 0) - 1));
    w.set(x, y, z, ID[palette[(R() * palette.length) | 0]]);
    if (e % 20 === 19) { const ref = w.clone(); ref.relight(); if (!eqArr(ref.light, w.light)) bad++; }
  }
  ok(bad === 0, `200 random edits in the Tokyo corner, compared every 20: ${bad} mismatches`);
  // removing a neon sign voxel darkens; putting it back restores exactly
  const w2 = A.clone(); const before = w2.light.slice();
  const sr = A.meta.signs.find((q) => q.t === 'ラーメン'); const ramenX = sr.box[0], ramenY = sr.box[1], ramenZ = sr.box[2];
  const id0 = w2.get(ramenX, ramenY, ramenZ);
  w2.set(ramenX, ramenY, ramenZ, 0); w2.set(ramenX, ramenY, ramenZ, id0);
  ok(eqArr(before, w2.light), 'remove and re-add a neon voxel restores the light exactly');
  const s = A.light[A.idx(40, GY + 2, 46)];
  ok(((s >> 4) & 15) + ((s >> 8) & 15) + ((s >> 12) & 15) > 6, 'the shotengai is lit by coloured block light');
}

// ---------------------------------------------------------------
section('4. Save and load');
{
  const w = A.clone(); w.meta = A.meta;
  const ed = new Editor(w); ed.box([10, 4, 44], [14, 8, 46], ID.neonpink);
  const enc = encodeWorld(w);
  const txt = JSON.stringify(enc);
  console.log(`  save size: ${(txt.length / 1024).toFixed(1)} KB for ${w.N} voxels (${enc.palette.length} block types)`);
  const back = decodeWorld(parseImport(txt));
  ok(eqArr(back.blocks, w.blocks), 'save -> load round-trips every voxel');
  ok(eqArr(back.light, w.light), 'light after load equals light before save');
  ok(back.meta.wires.length === A.meta.wires.length && back.meta.train && back.meta.cat, 'metadata (wires, train, cat) survives');
  const e2 = encodeWorld(new World(96, 48, 96));
  ok(JSON.stringify(e2).length < 200, 'an empty world compresses to a few bytes');
}
{
  const good = encodeWorld(new World(8, 8, 8));
  const bad = (mut, label) => { let threw = false; try { const o = JSON.parse(JSON.stringify(good)); mut(o); decodeWorld(o); } catch (e) { threw = typeof e.message === 'string' && e.message.length > 0; } ok(threw, 'import rejects ' + label); };
  let threw = false; try { parseImport('{ nope'); } catch { threw = true; } ok(threw, 'import rejects non-JSON');
  threw = false; try { parseImport('x'.repeat(5 * 1024 * 1024)); } catch { threw = true; } ok(threw, 'import rejects files over 4 MB');
  bad((o) => { o.format = 'minecraft'; }, 'a foreign format');
  bad((o) => { o.v = 99; }, 'a future version');
  bad((o) => { o.dims = [8, 8]; }, 'missing dimensions');
  bad((o) => { o.dims = [4096, 8, 8]; }, 'oversized dimensions');
  bad((o) => { o.dims = [8.5, 8, 8]; }, 'fractional dimensions');
  bad((o) => { o.palette = 'stone'; }, 'a palette that is not a list');
  bad((o) => { o.palette = Array(300).fill('stone'); }, 'a palette over 256 entries');
  bad((o) => { o.rle = o.rle.slice(0, -4); }, 'truncated voxel data');
  bad((o) => { o.rle = '!!!!'; }, 'non-base64 data');
  bad((o) => { o.rle = 'AQ=='; }, 'a run that does not fill the world');
  bad((o) => { o.rle = 'AP//Aw=='; }, 'a run that overflows the world');
  bad((o) => { o.rle = 'BQE='; }, 'a palette index out of range');
  let loaded = null; try { loaded = decodeWorld(JSON.parse(JSON.stringify(good))); } catch {} ok(!!loaded, 'a valid file loads');
  const unk = JSON.parse(JSON.stringify(good)); unk.palette = ['dragonstone']; let wu = null; try { wu = decodeWorld(unk); } catch {}
  ok(wu && wu.blocks.every((b) => b === ID.placeholder), 'unknown blocks map to the placeholder block');
  const junk = JSON.parse(JSON.stringify(good)); junk.meta = { wires: [[1, 2, 'x']], props: [{ t: '<script>', x: 1 }], cat: { x: 'NaN' } }; let wj = null; try { wj = decodeWorld(junk); } catch {}
  ok(wj && wj.meta.wires.length === 0 && wj.meta.props.length === 0 && wj.meta.cat === null, 'junk metadata is dropped');
}

// ---------------------------------------------------------------
section('5. Undo / redo across 500 random operations');
{
  const R = rng(77);
  const w = new World(48, 24, 48); w.fill(0, 0, 0, 47, 3, 47, ID.concrete); w.relight();
  const ed = new Editor(w);
  const stamps = buildStamps(); stamps.push(letterStamp('ラ', 'neonred', 'signboard'), letterStamp('A', 'neoncyan'));
  const ids = PALETTE_ORDER;
  // model: the list of committed states, and a cursor
  let states = [w.blocks.slice()], cur = 0, bad = 0, ops = { edit: 0, undo: 0, redo: 0 };
  const ri = (n) => (R() * n) | 0;
  for (let k = 0; k < 500; k++) {
    const r = R();
    if (r < 0.2 && ed.canUndo) { ed.undo(); cur--; ops.undo++; }
    else if (r < 0.32 && ed.canRedo) { ed.redo(); cur++; ops.redo++; }
    else {
      ed.mirrorX = R() < 0.25; ed.mirrorZ = R() < 0.25;
      const a = [ri(48), 3 + ri(14), ri(48)], b = [a[0] + ri(9) - 4, a[1] + ri(5), a[2] + ri(9) - 4], id = R() < 0.25 ? 0 : ids[ri(ids.length)];
      const kind = ri(6);
      let n = 0;
      if (kind === 0) n = ed.place(...a, id); else if (kind === 1) n = ed.remove(...a);
      else if (kind === 2) n = ed.box(a, b, id); else if (kind === 3) n = ed.line(a, b, id, 1 + ri(4));
      else if (kind === 4) n = ed.stamp(stamps[ri(stamps.length)], a[0], a[1], a[2], ri(4));
      else n = ed.box([0, 3, 0], [47, 9, 47], id); // big bulk edit
      if (n > 0) { states = states.slice(0, cur + 1); states.push(w.blocks.slice()); cur++; if (states.length > 201) { states.shift(); cur--; } }
      ops.edit++;
    }
    if (!eqArr(w.blocks, states[cur])) bad++;
  }
  ok(bad === 0, `exact state after every step (${ops.edit} edits, ${ops.undo} undos, ${ops.redo} redos): ${bad} mismatches`);
  let steps = 0; while (ed.undo()) steps++; cur -= steps;
  ok(cur === 0 && eqArr(w.blocks, states[0]), `undo all the way (${steps} steps, capped at 200) reaches the oldest kept state`);
  while (ed.redo()) cur++;
  ok(eqArr(w.blocks, states[states.length - 1]), 'redo all the way returns to the latest state');
  const ref = w.clone(); ref.relight(); ok(eqArr(ref.light, w.light), 'light is consistent after undo/redo');
}

// ---------------------------------------------------------------
section('6. Walker collision');
{
  const R = rng(5);
  const w = A.clone(); w.meta = A.meta;
  const wk = new Walker(w);
  wk.spawn(22, 45);
  let inside = 0, moved = 0, airborne = 0, flips = 0;
  const start = wk.pos.slice();
  for (let i = 0; i < 10000; i++) {
    const input = { fwd: R() * 2 - 1, strafe: R() * 2 - 1, jump: R() < 0.1, jumpPressed: R() < 0.02, sprint: R() < 0.3, down: R() < 0.1 };
    if (i % 400 === 0) wk.yaw = R() * Math.PI * 2;
    wk.step(1 / 60 + R() * 0.03, input);
    if (wk.fly) flips++;
    if (i % 1500 === 1499) wk.spawn((R() * 90) | 0, (R() * 90) | 0); // teleport somewhere else
    if (i % 50 === 0) { // the world changes around the walker (never inside it)
      const x = Math.floor(wk.pos[0]) + ((R() * 7) | 0) - 3, y = Math.floor(wk.pos[1]) + ((R() * 5) | 0) - 1, z = Math.floor(wk.pos[2]) + ((R() * 7) | 0) - 3;
      const b = wk.box(); const hit = x + 1 > b[0] && x < b[3] && y + 1 > b[1] && y < b[4] && z + 1 > b[2] && z < b[5];
      if (!hit) w.set(x, y, z, R() < 0.5 ? 0 : ID.stone);
    }
    if (wk.blocked(wk.pos)) inside++;
    if (!wk.onGround) airborne++;
    moved = Math.max(moved, Math.hypot(wk.pos[0] - start[0], wk.pos[2] - start[2]));
  }
  ok(inside === 0, `10,000 random moves: walker never inside a solid voxel (${inside} overlaps)`);
  ok(moved > 10, `the walker actually travels (${moved.toFixed(1)} voxels from spawn)`);
  // step-up onto a slab and a block, blocked by a 2-high wall
  const f = new World(16, 16, 16); f.fill(0, 0, 0, 15, 3, 15, ID.concrete); f.setRaw(8, 4, 5, ID.slabstone); f.fill(10, 4, 0, 10, 4, 15, ID.stone); f.fill(14, 4, 0, 14, 5, 15, ID.stone); f.relight();
  const s = new Walker(f); s.spawn(5.5, 5.5); s.yaw = -Math.PI / 2; // facing +x
  for (let i = 0; i < 240; i++) s.step(1 / 60, { fwd: 1, strafe: 0, jump: false });
  ok(Math.abs(s.pos[0] - 13.45) < 0.02 && Math.abs(s.pos[1] - 4) < 0.02, `steps up a block, stops at a 2-high wall (x ${s.pos[0].toFixed(2)}, y ${s.pos[1].toFixed(2)})`);
}

console.log('\n7. The menu holds the street still');
{
  const { Game } = await import('./game.js');
  for (const panel of ['menu', 'help', 'new']) {
    const g = Object.create(Game.prototype); g.ui = { panel, hour: 18, cycle: true, drift: true, rain: true, snow: true }; g.sim = { t: 5, trainT: 3, wet: 0, snow: 0, shows: [] }; g._askT = 1; g._finT = 1;
    const before = JSON.stringify([g.ui, g.sim, g._askT, g._finT]);
    for (let i = 0; i < 600; i++) g.simTick(1 / 60);
    ok(JSON.stringify([g.ui, g.sim, g._askT, g._finT]) === before, `ten seconds with "${panel}" open: clock, train, weather and favours have not moved`);
  }
  const open = Object.create(Game.prototype); ok([null, 'time', 'palette'].every((panel) => { open.ui = { panel }; return !open.held; }), 'the block list and the time slider leave the street running');
}

console.log('\n8. The evening: strings, light, views and the scene after a favour');
{
  const { sleepingBlock, wakeList, REGIONS } = await import('./core/sleep.js');
  const { REQUESTS, RESIDENTS } = await import('./core/requests.js');
  const { STRINGS } = await import('./core/gen.js');
  const { envAt } = await import('./render/env.js');
  const V = await import('./core/views.js');
  const { Game } = await import('./game.js');
  const { Life } = await import('./core/life.js');
  const day = tokyo(1977), { world: sleepy, patches } = sleepingBlock();
  let hung = 0; for (const x of STRINGS.x) for (const z of STRINGS.z) if (['lantern', 'paperlamp'].includes(BLOCKS[day.get(x, STRINGS.y, z)].key)) hung++;
  ok(hung === STRINGS.x.length * STRINGS.z.length && STRINGS.y >= GY + 7, `every lantern on the ${STRINGS.x.length} street strings hangs, well above a head (${hung})`);
  ok(STRINGS.x.every((x) => [39, 53].every((z) => day.get(x, STRINGS.y + 1, z))), 'and every string is tied to something at both ends');
  const again = sleepingBlock(); ok(eqArr(again.world.blocks, sleepy.blocks) && again.world !== sleepy && again.world.meta !== sleepy.meta, 'each sleeping block handed out is a fresh copy');
  const w = sleepy.clone(); for (const r of REQUESTS) for (const q of [...(r.wakesFirst || []), ...r.wakes]) for (const [x, y, z, b] of wakeList(w, patches, q)) w.setRaw(x, y, z, b);
  let off = 0; for (const b of w.blocks) if (/off$/.test(BLOCKS[b].key)) off++;
  ok(off === 0, `twelve favours wake everything (${off} lights left out)`);

  // light: nothing jumps between day and night
  let prev = null, jump = 0, swap = 0; const lum = (c) => c[0] * 0.3 + c[1] * 0.6 + c[2] * 0.1;
  for (let h = 16; h <= 21; h += 0.01) { const e = envAt(h); if (prev) { jump = Math.max(jump, Math.abs(lum(e.dirCol) - lum(prev.dirCol))); const d = e.lightDir.reduce((a, v, i) => a + v * prev.lightDir[i], 0); if (d < 0.9) swap = Math.max(swap, lum(e.dirCol), lum(prev.dirCol)); } prev = { dirCol: [...e.dirCol], lightDir: [...e.lightDir] }; }
  ok(jump < 0.12 && swap < 0.03, `the sun hands over to the moon in the dark (largest step ${jump.toFixed(3)}, at the swap ${swap.toFixed(3)})`);

  // the first picture: Hana is never behind a post while the view sways, and the ground by the cherry tree is in sight
  { const at = [RESIDENTS.hana.post[0], GY, RESIDENTS.hana.post[1]], spot = REQUESTS[0].spot, bad = [];
    for (const [k, v, aspect] of [['wide', V.OPENING.opening, 1.78], ['upright', V.OPENING.openingTall, 0.46]]) for (let i = -4; i <= 4; i++) {
      const q = { ...v, yaw: v.yaw + V.DRIFT * i / 4 }; if (V.seesPerson(sleepy, q, at) < 1 || !V.sees(sleepy, q, [spot[0] + 0.5, spot[1] + 0.5, spot[2] + 0.5]) || V.crowding(sleepy, q, aspect) > 0.1) bad.push(`${k} ${i}`);
    }
    ok(!bad.length, `the first picture shows Hana and the foot of the cherry tree, however it sways ${bad.join(', ')}`); }
  // the first step on foot: she stands in front of you, nothing between, the red gate beside her, and there is room to stand
  { const sp = sleepy.meta.spawn, wk = new Walker(sleepy); wk.spawn(sp.x, sp.z, sp.yaw); const from = [wk.pos[0], wk.pos[1] + 2.6, wk.pos[2]];
    const off = (x, z) => { const dx = x - from[0], dz = z - from[2]; return { a: Math.acos((-Math.sin(sp.yaw) * dx - Math.cos(sp.yaw) * dz) / Math.hypot(dx, dz)), d: Math.hypot(dx, dz) }; };
    const h = RESIDENTS.hana.post, her = off(h[0], h[1]), gate = off(15, 37.5); let wall = 0; for (let t = 0; t < 1; t += 0.01) if (OPAQUE[sleepy.get(Math.floor(from[0] + (h[0] - from[0]) * t), Math.floor(from[1]), Math.floor(from[2] + (h[1] - from[2]) * t))]) wall++;
    ok(!wk.blocked(wk.pos) && wk.pos[1] < GY + 3 && her.a < 0.5 && her.d < 16 && gate.a < 0.7 && !wall, `the first step on foot has Hana in front, ${her.d.toFixed(1)} away, and the gate beside her (${her.a.toFixed(2)} and ${gate.a.toFixed(2)} off the middle)`); }

  // views: wherever the camera is sent, on a wide screen and an upright phone, the way is clear
  for (const aspect of [1.78, 0.46]) {
    const bad = [];
    for (const [k, r] of Object.entries(RESIDENTS)) { const p = { x: r.post[0], y: GY, z: r.post[1] }; for (const yaw of [-1.5, 1.5]) { const q = V.askView(sleepy, p, yaw, { aspect }); if (V.seesPerson(sleepy, q, [p.x, p.y, p.z]) < 1 || V.crowding(sleepy, q, aspect) > 0.1) bad.push(k); } }
    for (const [k, v0] of Object.entries(V.WAKE_VIEWS).flatMap(([k, v]) => (v.then ? [[k, v], [`${k} then`, v.then]] : [[k, v]]))) { const v = V.viewFor(v0, aspect), q = V.clearView(day, v, { aspect, see: [v.target] }); if (q.cost > 0.9 || V.crowding(day, q, aspect) > 0.1) bad.push(k); }
    for (const r of REQUESTS) if (r.look && r.spot) { const q = V.clearView(sleepy, r.look, { aspect, see: [r.spot] }); if (q.cost > 0.9) bad.push(r.id); }
    ok(!bad.length, `aspect ${aspect}: every neighbour, every shop front and every spot is in plain sight ${bad.join(' ')}`);
  }
  const WAKES = { ...V.WAKE_VIEWS, windows: V.END_STREET }; // the last windows come on while the camera holds the street
  ok(REQUESTS.every((r) => r.wakes.every((q) => REGIONS[q] && WAKES[q])), 'every part of the block that wakes has a view');

  // the camera exactly as the game places it, and where a point lands in that picture (-1..1, null = behind the lens)
  const stand = (world, v0, aspect) => { const v = V.viewFor(v0, aspect), k = Math.min(v.k || 1.7, Math.max(1, Math.min(2.1, 1.45 / aspect))); return v.fixed ? { ...v, dist: v.dist * (v.k ? k : 1) } : V.clearView(world, { ...v, dist: v.dist * k }, { aspect, see: [v.target] }); };
  const lens = (v, aspect) => { const T = Math.tan(Math.PI / 8), e = V.eyeOf(v), c = Math.cos(v.pitch), t = Math.sin(v.pitch), Y = Math.sin(v.yaw), X = Math.cos(v.yaw); return ([x, y, z]) => { const d = [x - e[0], y - e[1], z - e[2]], k = -d[0] * Y * c - d[1] * t - d[2] * X * c; return k < 1 ? null : [(d[0] * X - d[2] * Y) / (k * T * aspect), (-d[0] * Y * t + d[1] * c - d[2] * X * t) / (k * T)]; }; };
  const shows = (world, v, aspect, p, low = -1, slack = 1.4) => { const q = lens(v, aspect)(p); return !!q && Math.abs(q[0]) < 1 && q[1] < 1 && q[1] > low && V.sees(world, v, p, slack); };
  { // the point of the scene: the lights that come on are in the picture
    const dim = [];
    for (const aspect of [1.78, 0.46]) for (const r of REQUESTS) {
      if (!r.wakes.length) continue; const list = r.wakes.flatMap((q) => wakeList(sleepy, patches, q)), v0 = WAKES[r.wakes[r.wakes.length - 1]];
      const n = Math.max(...[v0, v0.then].filter(Boolean).map((q) => { const v = stand(sleepy, q, aspect); return list.filter(([x, y, z]) => shows(sleepy, v, aspect, [x + 0.5, y + 0.5, z + 0.5])).length; }));
      if (n < (list.length > 100 ? 15 : 2)) dim.push(`${r.id} ${n}/${list.length}`);
    }
    ok(!dim.length, `after every favour the camera is looking at the lights as they come on ${dim.join(', ')}`);
  }
  { // and nothing the line talks about is cut off by the edge or lies under the caption
    const grid = ([x0, y0, z0, x1, y1, z1]) => [0, 0.25, 0.5, 0.75, 1].flatMap((a) => [0, 0.33, 0.67, 1].map((b) => [x0 + (x1 - x0) * a, y0 + (y1 - y0) * b, z0 + (z1 - z0) * a])), W = V.WAKE_VIEWS, cut = [];
    const built = day.clone(); new Editor(built).stamp(buildStamps().find((q) => q.name === 'Flower shop'), 64, 4, 33, 0);
    const SUBJECTS = [['ramen front', W.ramen, [35.5, 4.5, 40.1, 44.5, 8, 40.1]], ['ramen sign', W.ramen.then, [34, 26, 41.1, 39, 43, 41.1]], ['cafe front', W.kissa, [49.5, 4.5, 51.9, 60.5, 7.5, 51.9]], ['cafe sign', W.kissa.then, [48.9, 16, 47, 48.9, 27, 51]], ['Emi\'s shop', W.karaoke, [60.5, 4.5, 40, 67.5, 10, 38]], ['karaoke sign', W.karaoke.then, [70, 30, 41.1, 75, 44, 41.1]], ['hotel sign', W.east, [89, 27, 41.1, 94, 41, 41.1]]];
    for (const aspect of [1.78, 2.16, 0.46]) for (const [name, v0, box] of SUBJECTS) { const v = stand(built, v0, aspect), P = grid(box), n = P.filter((p) => shows(built, v, aspect, p, aspect < 1 ? -0.74 : -0.56, 0.8)).length / P.length; if (n < 0.9) cut.push(`${name} ${aspect} ${n.toFixed(2)}`); }
    ok(!cut.length, `the shop that opens and the sign that lights stand whole above the caption ${cut.join(', ')}`);
    const n = [1.78, 2.16, 0.46].map((aspect) => { const v = stand(w, V.END_WIDE, aspect); return STRINGS.x.flatMap((x) => STRINGS.z.map((z) => [x + 0.5, STRINGS.y + 0.5, z + 0.5])).filter((p) => shows(w, v, aspect, p, -1, 0.9)).length; });
    ok(n.every((q) => q >= 20), `the last picture looks into the lantern street (${n.join(', ')} of 32 lanterns in sight)`);
    let dark = 0; for (let y = GY; y < w.H; y++) for (let z = 8; z <= 64; z++) for (let x = 0; x < w.W; x++) if (w.get(x, y, z) === ID.darkglass) dark++;
    ok(dark === 0, `and every window on the street is lit, as the line says (${dark} dark)`);
  }

  // the scene after a favour, on a bare game
  const bare = () => { const g = Object.create(Game.prototype), log = []; g.ui = { panel: null, mode: 'build', template: 'tokyo', show: null, reqDone: null }; g.req = { done: ['bench'] }; g.woken = new Set(); g.sim = { shows: [] }; g.orbitGoal = { yaw: 0, pitch: 0.2, dist: 20, target: [40, 6, 45] }; g.life = { visit: () => log.push('visit'), extras() {} }; g.wakeQ = []; g.emit = () => {}; g._goTo = () => log.push('camera'); g._wake = (r) => { log.push(`wake ${r}`); }; g._ask = (l) => log.push(`ask ${l}`); g._show = { r: REQUESTS[0], t: 0, k: 0, hands: false }; g.ui.show = { k: 0 }; g.log = log; return g; };
  const run = (g, sec) => { for (let i = 0; i < sec * 60; i++) g._showStep(1 / 60); };
  { const g = bare(); run(g, 1.5); const a = g.log.length; run(g, 1); const b = g.log.join(); run(g, 1.5); const c = g.log.join(); run(g, 9);
    ok(a === 0 && b === 'camera' && c.startsWith(`camera,wake ${REQUESTS[0].wakes}`) && g.log[g.log.length - 1] === 'ask true' && !g._show && !g.ui.show, `thanks, then the camera, then the lights, then the next neighbour (${g.log.join(' > ')})`); }
  { const g = bare(); run(g, 0.5); g.skipShow(); ok(g.log.join() === `wake ${REQUESTS[0].wakes},ask true` && !g._show, 'a click moves it on, and nothing stays asleep'); }
  // a brisk hand: the click after the last block does nothing, the next brings the lights, the one after that moves on
  { const g = bare(); run(g, 0.25); g.nudge(); run(g, 0.6); g.nudge(); const a = g.log.length; run(g, 0.5); g.nudge(); run(g, 0.3); g.nudge(); const b = g.log.join(); run(g, 0.5); const c = g.log.join(); g.nudge(); const held = !!g._show; run(g, 1); g.nudge();
    ok(!a && b === 'camera' && c === `camera,wake ${REQUESTS[0].wakes},visit` && held && !g._show && g.log[g.log.length - 1] === 'ask true', `an extra click never skips the thank-you; the next brings the lights, then the next neighbour (${g.log.join(' > ')})`); }
  for (const [name, press] of [['mouse', (g) => { g.drag = { kind: 'orbit', moved: false }; g._up({ pointerType: 'mouse' }); }], ['touch', (g) => { g.touches = new Map(); g.drag = { kind: 'touch', id: 1, moved: false }; g._touchUp({ pointerId: 1 }, 0, 0, false); }], ['key', (g) => { g.audio = { resume() {} }; g.keys = new Set(); g._key({ code: 'Space', preventDefault() {} }, true); }]]) {
    const g = bare(); g._local = () => [0, 0]; run(g, 0.25); press(g); const kept = !!g._show; run(g, 1.2); press(g); run(g, 1); ok(kept && g._show && g._show.k === 2, `${name}: the same`);
  }
  { // turning the favours off keeps what was earned
    const g = bare(); Object.defineProperty(g, 'request', { get: () => null }); run(g, 1); g.requestAction('off'); ok(g.log.join() === `wake ${REQUESTS[0].wakes}` && !g._show && g.req.off, 'the favours turned off during the thank-you: the lights still come on'); }
  { // the way to the gate: a jump is a jump
    const g = bare(); g.ui.mode = 'walk'; g._show = { r: REQUESTS[11], t: 0, k: 9 }; g.audio = { resume() {} }; g.keys = new Set(); const press = () => g._key({ code: 'Space', preventDefault() {} }, true);
    run(g, 0.2); press(); const a = g._show && g._jumpPressed && !g.ui.reqDone; run(g, 1.1); g.ui.mode = 'build'; g._show.at = g._show.t; run(g, 2); press(); const b = g._show && !g._show.cut; run(g, 3); press(); run(g, 0.1); const c = g._show && g._show.cut === 1; g.orbitGoal = { yaw: 0, target: [0, 0, 0] }; run(g, 1); const d = g.log.join() === 'wake windows,camera' && !g.ui.reqDone; run(g, 1); press();
    ok(a && b && c && d && !g._show && g.ui.reqDone, 'a jump at the gate skips nothing; after the street has been held a click brings the wide view, another the card'); }
  { const g = bare(); g._show = { r: REQUESTS[11], t: 0, k: 9 }; Object.defineProperty(g, 'request', { get: () => null }); g.requestAction('off'); const h = bare(); h._show = { r: REQUESTS[11], t: 0, k: 9, at: 0 }; h.skipShow(); ok(g.log.join() === 'wake windows' && h.log.includes('wake windows'), 'cut the last scene short and the windows still come on'); }
  { // the last slow turn
    const g = bare(); g.pad = {}; g.reduced = false; g.renderer = { camera: { position: { x: 0, y: 0, z: 0 }, lookAt() {}, fov: 45 } }; g.life.step = () => {}; for (const f of ['_wakeStep', '_steamStep', '_catStep', '_petalStep', '_cameraStep', '_showStep']) g[f] = () => {}; g.ui.reqDone = { finale: true }; g._show = null; g._turn = 1; g.sim = { t: 0, trainT: 0, snow: 0, wet: 0, shows: [] }; Object.defineProperty(g, 'request', { get: () => null });
    const y = g.orbitGoal.yaw, go = (n) => { for (let i = 0; i < n * 60; i++) g.simTick(1 / 60); return g.orbitGoal.yaw; }; const a = go(5); g.requestAction('next'); const b = go(20); g._turn = 1; const c = go(20);
    g.ui.reqDone = { finale: true }; g._turn = 1; let far = 0; for (let i = 0; i < 40; i++) far = Math.max(far, Math.abs(go(3) - c));
    ok(far > 0.03 && far < 0.05, `however long the card is left open the view only sways (${far.toFixed(3)} rad)`); g._turn = 0;
    ok(a > y + 0.03 && b === a && c === a && !g._turn, 'the picture turns slowly behind the last card and stands still from the moment it closes'); }
  { // a hand on the keys or the sticks is a hand on the camera
    const { Pad } = await import('./pad.js'); const mk = () => { const g = bare(); g.keys = new Set(); g.world = day; g.reduced = true; g.renderer = { camera: { position: { set() {} }, lookAt() {}, fov: 45 } }; g.orbit = { yaw: 0, pitch: 0.3, dist: 20, target: [40, 30, 45] }; g._turn = 1; g._userActed = true; return g; };
    const bad = []; for (const k of ['KeyW', 'KeyA', 'ArrowLeft', 'ArrowUp', 'Equal', 'Minus']) { const g = mk(); g._cameraStep(1 / 60); if (g._show.hands || !g._turn) bad.push('idle'); g.keys.add(k); g._cameraStep(1 / 60); if (!g._show.hands || g._turn) bad.push(k); }
    for (const [name, axes, btn] of [['left stick', [1, 0, 0, 0]], ['right stick', [0, 0, 1, 0]], ['trigger', [0, 0, 0, 0], 7]]) { const g = mk(); g.settings = { invertY: false }; g.set = () => {}; g.audio = { resume() {} }; g.stage = { querySelector: () => null, getBoundingClientRect: () => ({ width: 100, height: 100 }) }; g.ui.photo = true; const p = new Pad(g); p.read = () => ({ axes, buttons: Array.from({ length: 16 }, (_, i) => ({ pressed: i === btn, value: 0 })) }); p.step(1 / 60); if (!g._show.hands || g._turn) bad.push(name); }
    ok(!bad.length, `keys, sticks and triggers take the camera like a drag does ${bad.join(' ')}`); }
  { const g = bare(); g._show.hands = true; run(g, 14); ok(!g.log.includes('camera') && g.log.includes('ask false'), 'with a hand on the camera, the camera stays where it is'); }
  { const g = bare(); g.ui.photo = true; run(g, 9); ok(!g.log.length && g._show.t === 0, 'it waits while the postcard is open'); }
  { const g = bare(); g._show = { r: REQUESTS[11], t: 0, k: 9 }; g.orbitGoal = { yaw: 0, pitch: 0, dist: 1, target: [0, 0, 0] }; g._show.at = 0; run(g, 1.2); const quiet = !g.log.length; run(g, 6.8); const early = !quiet || g.ui.reqDone || g.log.join() !== 'wake windows'; run(g, 8); ok(!early && g.log.join() === 'wake windows,camera' && g.ui.reqDone && g.ui.reqDone.finale, 'the last one: the sky, the last dark windows coming on, the street from above, then the card'); }

  // sweeping: only on the patch the favour is about
  { const g = bare(); const M = REQUESTS.find((r) => r.id === 'mural'), C2 = REQUESTS.find((r) => r.id === 'crates'); let r = M; Object.defineProperty(g, 'request', { get: () => r }); g._show = null; g.ui.show = null; g.ui.doing = 'mural'; g.ui.tool = 'paint';
    const cell = (x, y, z, key) => g._sweepCell({ x, y, z, id: ID[key] });
    ok(cell(34, 6, 30, 'plaster') && !cell(34, 6, 41, 'plaster') && !cell(35, 6, 30, 'plaster'), 'a stroke on the bare wall paints, beside it the camera turns');
    r = C2; g.ui.doing = 'crates'; g.ui.tool = 'remove'; ok(cell(62, 4, 25, 'crate') && !cell(62, 4, 25, 'stone') && !cell(62, 4, 45, 'crate'), 'a sweep on the plot takes the crates and nothing else');
    g.ui.tool = 'place'; ok(!cell(62, 4, 25, 'crate'), 'with another tool in hand nothing is swept'); }

  // people: the one who is asking is never behind anybody, for as long as the card is open, and nobody stands in front of
  // the shop that opens
  { const bad = [], R = rng(11); let looked = 0;
    const crowd = () => { const L = new Life(day, R); for (const id of Object.keys(RESIDENTS)) L.resident(id); L.extras(6); for (let i = 0; i < 300; i++) L.step(1 / 30, null); return L; };
    for (const aspect of [1.78, 0.46]) {
      for (const [id, r] of Object.entries(RESIDENTS)) { const L = crowd(), v = V.askView(day, { x: r.post[0], y: GY, z: r.post[1] }, 0, { aspect }), eye = V.eyeOf(v); L.ask(id); L.lane = { eye, to: [[r.post[0], GY + 1.6, r.post[1]], [r.post[0], GY + 3.2, r.post[1]]] }; let n = 0; for (let i = 0; i < 900; i++) { L.step(1 / 30, { x: eye[0], z: eye[2] }); if (i > 120 && L.people.some((p) => p.id !== id && p.state !== 'sit' && L.inLane(p.x, p.z, p.y))) n++; } if (n > 25) bad.push(`${id} ${aspect} ${n}`); }
      for (const q of ['ramen', 'kissa', 'konbini', 'karaoke']) { const L = crowd(), v = stand(day, V.WAKE_VIEWS[q], aspect), F = REGIONS[q].fronts, x0 = F[0][0], x1 = F[0][1], z = F[0][2]; L.lane = { eye: V.eyeOf(v), to: [0, 0.5, 1].flatMap((k) => [1, 3.4].map((y) => [x0 + 0.5 + (x1 - x0) * k, GY + y, z + 0.5])) }; for (let i = 0; i < 48; i++) L.step(1 / 30, null); looked += L.visit(x0, x1, z); let n = 0; for (let i = 0; i < 150; i++) { L.step(1 / 30, null); if (i > 30 && L.people.some((p) => p.state !== 'sit' && L.inLane(p.x, p.z, p.y))) n++; } if (n > 25) bad.push(`${q} ${aspect} ${n}`); }
    }
    ok(!bad.length, `thirty seconds with a full street: nobody in front of the one speaking, nor of an opening shop ${bad.join(', ')}`); ok(looked >= 16, `and still they come to look, from the sides (${looked} over eight openings)`); }

  // coming back to a saved block
  { const save = (g) => JSON.parse(JSON.stringify(encodeWorld(g.world, { woken: [...g.woken] }))), open = (o, done) => { const g = bare(); g.req = { done }; g.world = decodeWorld(o); g._catchUp(g.world, o.woken); return g; };
    const four = REQUESTS.slice(0, 4).map((r) => r.id), front = [35, 4, 39, 44, 8, 39], half = sleepy.clone();
    const a = open(JSON.parse(JSON.stringify(encodeWorld(half, { woken: ['shrine', 'sento'] }))), four), woke = count(a.world, front, 'shutter') === 0;
    let put = 0; for (let x = 35; x <= 44; x++) for (let y = 4; y <= 5; y++) if (!a.world.get(x, y, 39)) { a.world.setRaw(x, y, 39, ID.shutter); put++; }
    const b = open(save(a), four); ok(woke && a.woken.has('ramen') && put > 5 && count(b.world, front, 'shutter') === put, `a waking that was cut short is finished once; ${put} shutters the player put back stay put back`);
    const g = bare(); delete g._wake; g.world = sleepy.clone(); g.audio = { shutter() {}, twinkle() {} }; g.burst = () => {}; g._wake(['ramen']); const early = g.woken.has('ramen'); for (let i = 0; i < 300; i++) g._wakeStep(1 / 60); ok(!early && g.woken.has('ramen'), 'a part of the block counts as woken when its last light is on, not before');
    // the low strings of the first version: 13 rows of three at GY + 6
    const low = (lit, keep = 39) => { const o = sleepy.clone(); o.meta = structuredClone(sleepy.meta); for (const x of STRINGS.x) { for (const z of STRINGS.z) o.setRaw(x, STRINGS.y, z, 0); if (x < 30) for (let y = GY + 1; y <= STRINGS.y + 2; y++) o.setRaw(x, y, 39, 0); }
      o.meta.wires = o.meta.wires.filter((q) => q[2] !== 39.6); o.meta.lamps = o.meta.lamps.filter((q) => q[3] !== 3); let n = 0; for (let x = 3; x < 78; x += 6) { o.meta.wires.push([x + 0.5, GY + 7.25, 39.6, x + 0.5, GY + 7.25, 52.4, 0.9]); for (const z of [42, 45, 48]) { if (n++ < keep) o.setRaw(x, GY + 6, z, lit ? ID.paperlamp : ID.lanternoff); o.meta.lamps.push([x + 0.5, GY, z + 0.5, 2.6, 0]); } } return JSON.parse(JSON.stringify(encodeWorld(o))); };
    const all = ['lantern', 'paperlamp', 'lanternoff'], LOW = [0, GY + 6, 42, 77, GY + 6, 48], NEW = [0, STRINGS.y, 42, 77, STRINGS.y, 49], res = [[false, 0], [false, 5], [true, 12]].map(([lit, n]) => { const q = open(low(lit), REQUESTS.slice(0, n).map((r) => r.id)); return count(q.world, LOW, all) === 0 && count(q.world, NEW, lit ? ['lantern', 'paperlamp'] : 'lanternoff') === 32 && q.world.meta.wires.length === sleepy.meta.wires.length && q.world.meta.lamps.length === sleepy.meta.lamps.length && q._dirtySave; });
    ok(res.every(Boolean), `an older save gets its lanterns hung high, dark or lit as they were (${res.join(' ')})`);
    const own = open(low(false, 20), []); ok(count(own.world, LOW, all) === 20 && count(own.world, NEW, all) === 0, 'unless the player has taken them down: then the street is left as it is'); }
}

// how sharp: a hitch takes points away, and quick pictures bring them back. A card that is really too slow keeps the fewer
{ const { Game } = await import('./game.js'); const make = (rich) => { const g = Object.assign(Object.create(Game.prototype), { settings: { quality: 'auto' }, rich, touch: !rich, ui: {}, ft: 16, slowT: 0, emit() {}, _initPetals() {} });
    g.renderer = { size: [1707, 932], qualityName: rich ? 'balanced' : 'low', resize() {}, setQuality(q) { this.qualityName = q; } }; g._rich(); return g; };
  const run = (g, sec, ms) => { for (let t = 0; t < sec; t += ms / 1000) g._govern(ms / 1000); return g.renderer.pixelScale; };
  for (const rich of [true, false]) { const g = make(rich), full = g.renderer.pixelScale, less = run(g, 4, 60), again = run(g, 12, 16.7); ok(less < full && again === full, `${rich ? 'a strong card' : 'a phone'}: ${full} times the points, ${less.toFixed(2)} after a hitch, ${again} again`); }
  const g = make(true); let n = 0, was = g.renderer.pixelScale; for (let k = 0; k < 40; k++) { const s = run(g, 10, g.renderer.pixelScale > 2 ? 25 : 16.7); if (s !== was) n++; was = s; } ok(g.renderer.pixelScale < 2 && g.back === 2, 'a card that cannot hold it is asked twice more and then let alone'); }

console.log(`\n${fails ? 'SOME CHECKS FAILED' : 'ALL MACHI CHECKS PASSED'}: ${passes} passed, ${fails} failed`);
process.exit(fails ? 1 : 0);
