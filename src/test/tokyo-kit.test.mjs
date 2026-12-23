// The Tokyo sign, screen and shop kit: builds every part at every level with a dummy canvas, and holds it to its budgets.
// node test/tokyo-kit.test.mjs   (add --table to print draw calls and triangles)
import assert from 'node:assert';
const ctx = () => new Proxy({ measureText: (s) => ({ width: s.length * 50 }), createLinearGradient: () => ({ addColorStop() {} }), getImageData: (x, y, w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }) }, { get: (o, k) => (k in o ? o[k] : () => {}), set: (o, k, v) => ((o[k] = v), true) });
globalThis.document = { createElement: () => ({ getContext: ctx, width: 0, height: 0 }) };
const K = '../src/game/render/tokyo/kit/', S = await import(K + 'signs.js'), F = await import(K + 'fronts.js'), V = await import(K + 'screens.js'), G = await import(K + 'glyphs.js'), L = await import(K + 'lettering.js');
const names = new Map(), table = process.argv.includes('--table'), rows = [], T = (name, q, p) => { rows.push([name, q, p.stats.draws, Math.round(p.stats.tris), (p.pools || []).length]); names.set(p, name); return p; };

// the words
assert(S.SIGNS.length >= 70, 'at least seventy signs'); assert.equal(new Set(S.SIGNS.map((s) => s[1] + s[3] + s[0])).size, S.SIGNS.length, 'no sign twice');
for (const s of S.SIGNS) { assert(G.canDraw(s[2]) && G.canDraw(s[4]), `kana for ${s[3]} can be drawn without a font: ${s[2]} ${s[4]}`); assert(!/[\u2013\u2014]/.test(s.join('')), 'no dashes'); }
for (const [t] of S.TUBES) assert(G.canDraw(t), `${t} can be bent in tube`);

const finite = (p) => p.group.traverse((m) => { if (!m.isMesh) return; const a = m.geometry.attributes; for (const k in a) for (const v of a[k].array) if (!Number.isFinite(v)) throw new Error('bad number in ' + k + ' of ' + names.get(p)); const n = a.position.count; for (const i of m.geometry.index.array) if (i >= n) throw new Error('bad index'); });
for (const q of ['high', 'mid', 'low']) {
  const parts = [T('box sign 4 m', q, S.makeSign({ sign: '替玉受験', w: 4, quality: q })), T('blade 4 m', q, S.makeBlade({ sign: '終電逃し', h: 4, quality: q })), T('floor column, 6', q, S.makeStack({ count: 6, quality: q })), T('neon ラーメン 1 m', q, S.makeNeon({ text: 'ラーメン', size: 1, quality: q })), T('neon 麻雀 blade', q, S.makeNeonBlade({ text: '麻雀', quality: q })), T('neon cat', q, S.makeNeon({ icon: 'cat', quality: q })), T('roof sign 8 m', q, S.makeRoofSign({ sign: '百円王国', quality: q })), T('sign wall 9 x 20', q, S.makeSignWall({ quality: q, density: 1, seed: 4 }))];
  for (const shape of ['flat', 'corner']) { const s = T(`screen, ${shape}`, q, V.makeScreen({ shape, w: shape === 'flat' ? 12 : 22, h: 8, quality: q })), was = s.glow.color; s.update(3); const a = was.slice(); s.update(16); assert(was === s.glow.color && s.pools[0].color === was, 'the glow is changed in place'); assert(a.some((v, i) => Math.abs(v - was[i]) > 1e-3), 'the glow follows the picture'); parts.push(s); }
  for (const shop of F.SHOPS) parts.push(T(`shop: ${shop}`, q, F.makeShop({ shop, w: 7, quality: q, seed: 2 })));
  for (const style of F.STYLES) parts.push(T(`building: ${style}, 8 x 6 floors`, q, F.makeFront({ style, shop: 'ramen', w: 8, floors: 6, quality: q, seed: 5 })));
  for (const p of parts) { finite(p); assert(p.stats.draws <= 3, 'three draw calls at most'); assert(p.stats.tris < { high: 24000, mid: 14500, low: 4800 }[q], `budget: ${JSON.stringify(p.stats)}`); for (const g of p.pools) assert([g.x, g.y, g.z, g.strength, ...g.color].every(Number.isFinite)); }
  const street = Array.from({ length: 12 }, (_, i) => { const p = F.makeFront({ quality: q, seed: i + 1, w: 6 + (i % 4), floors: 4 + (i % 5), density: 1.1 }); p.group.position.set(i * 9, 0, 0); p.group.rotation.y = i % 2 ? Math.PI : 0; return p; }), m = S.mergeKit(street, { cell: 200 });
  assert(m.meshes.length === 2, 'a block of twelve buildings is two draw calls'); assert.equal(Math.round(m.stats.tris), Math.round(street.reduce((a, p) => a + p.stats.tris, 0))); rows.push(['street of 12, merged', q, m.stats.draws, Math.round(m.stats.tris), m.pools.length]); parts.forEach((p) => p.dispose());
}
// the same seed is the same building at every level: same signs lighting the same road
for (let seed = 1; seed < 12; seed++) { const P = ['high', 'mid', 'low'].map((quality) => F.makeFront({ seed, quality, w: 9, floors: 6 }).pools.map((p) => [p.x, p.y, p.z].map((v) => v.toFixed(2)).join()).join(' ')); assert.equal(P[0], P[1], `seed ${seed}, mid`); assert.equal(P[0], P[2], `seed ${seed}, low`); }
if (table) for (const n of new Set(rows.map((r) => r[0]))) console.log(n.padEnd(32), rows.filter((r) => r[0] === n).map((r) => `${r[1]} ${r[2]}dc ${String(r[3]).padStart(6)}t ${r[4]}p`).join('   '));
assert(L.hasJapanese);
{ // nobody holds an umbrella up on a dry night, and a crowd that is walking still puts them up when the rain comes
  const { makePeople } = await import(K + 'people.js'), { U } = await import('../src/game/render/lib.js'); U.uWet.value = 0.55;
  const c = makePeople({ polygon: [[0, 0], [30, 0], [30, 20], [0, 20]], count: 80, walk: 0.5, seed: 4 }), kinds = () => new Map(c.people.map((p) => [p, p.kind])), dry = kinds(), changed = () => { const now = kinds(); return c.people.filter((p) => now.get(p) !== dry.get(p)).length; };
  c.update(1, 1 / 60); assert.equal(changed(), 0); U.uWet.value = 1; c.update(1.02, 1 / 60); assert(changed() > 20, `${changed()} of 80 took cover`); U.uWet.value = 0.55; c.update(1.04, 1 / 60); assert.equal(changed(), 0, 'and down again after it');
}
{ // a road sign's lettering stands clear of the board behind it: 1 cm apart, the two swapped places from frame to frame down the road
  const R = await import(K + 'gantry.js'); for (const q of ['high', 'mid', 'low']) for (const p of [R.makeRoadSign({ sign: { kind: 'guide', to: 'shibuya', arrow: 'up' }, bottom: 2.6, quality: q }), R.makeGantry({ width: 14, signs: [{ kind: 'guide', to: 'shibuya' }, { kind: 'message', jp: '安全運転', en: 'Drive safely' }], quality: q })]) {
    const g = p.group.children[0].geometry, P = g.attributes.position, U = Object.values(g.attributes).find((a) => a.itemSize === 4 && a.array.some((v) => v > 4.5 && v < 6.5)), I = g.index.array, V = (i) => [P.getX(i), P.getY(i), P.getZ(i)]; let faces = 0;
    const quads = []; for (let i = 0; i < I.length; i += 6) { const v = [...new Set(I.slice(i, i + 6))].map(V), z = v.map((a) => a[2]), x = v.map((a) => a[0]), y = v.map((a) => a[1]); if (Math.max(...z) - Math.min(...z) < 1e-6) quads.push({ z: z[0], x0: Math.min(...x), x1: Math.max(...x), y0: Math.min(...y), y1: Math.max(...y), sign: Math.round(U.getZ(I[i])) > 4 }); }
    for (const f of quads.filter((k) => k.sign)) { faces++; for (const b of quads) if (!b.sign && b.x0 < f.x1 && b.x1 > f.x0 && b.y0 < f.y1 && b.y1 > f.y0 && b.z < f.z + 0.02) assert(f.z - b.z >= 0.05, `${q}: ${(f.z - b.z).toFixed(3)} m clear`); }
    assert(faces > 0, 'the sign was found');
  }
}
console.log('tokyo kit: ok');
