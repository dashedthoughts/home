// What stands round the circuit: boards that follow the wall, signs that face the driver, figures that count something true, and a
// steady place for anybody who asked for no flashes. Built for real, with a canvas that draws nothing. node test/suzuka.test.mjs
import assert from 'node:assert/strict';
const text = [], pen = new Proxy(function () {}, { get: (t, k) => (k === 'measureText' ? () => ({ width: 50 }) : k === 'fillText' ? (s) => text.push(String(s)) : k === Symbol.toPrimitive ? () => 0 : pen), apply: () => pen, set: () => true });
globalThis.document = { createElement: () => ({ width: 1, height: 1, getContext: () => pen, style: {} }), fonts: null };
const T = await import('../src/game/track/circuit.js'); T.useMap('suzuka');
const { structBatch, facadeBatch, signBatch, finish } = await import('../src/game/render/batch.js'), { buildSuzuka } = await import('../src/game/render/suzuka/index.js');
const { counter, HOUSE } = await import('../src/game/render/suzuka/signs.js'), { planCalls } = await import('../src/game/render/suzuka/calls.js'), { frame } = await import('../src/game/render/suzuka/trackside.js'), { cardUniforms, makeSuit } = await import('../src/game/render/tokyo/kit/cards.js');
const build = () => { const all = [], add = (m) => { m.traverse?.((o) => o.geometry && all.push(o)); return m; }, S = structBatch(), F = facadeBatch(), G = signBatch(), addBatch = (b, m) => { for (const o of b.meshes(m)) add(o); }; const city = finish(buildSuzuka({ S, F, G, atlas: { uv: {}, rect: () => [0, 0, 1, 1] }, add, addStatic: add, addBatch })); return { city, all }; };
const { city, all } = build();

{ // every lettered board on a rail stays on the road's side of it, from end to end
  const M = all.filter((o) => o.geometry.attributes.aG?.itemSize === 1); let boards = 0, sunk = 0, worst = 9;
  const wall = (x, z) => { let b = 1e9, k = 0; for (let i = 0; i < T.main.n; i++) { const d = (T.main.X[i] - x) ** 2 + (T.main.Z[i] - z) ** 2; if (d < b) { b = d; k = i; } } let best = -1e9; // how far this point is beyond the drawn rail, a straight line every two samples
    for (const i of [k - 3, k - 2, k - 1, k, k + 1, k + 2]) { const i0 = i - (((i % 2) + 2) % 2), A = frame(i0 * T.main.ds), B = frame((i0 + 2) * T.main.ds), side = (x - A.x) * Math.cos(A.h) + (z - A.z) * Math.sin(A.h) < 0 ? -1 : 1, p = A.at(A.edge(side)), q = B.at(B.edge(side)), l = Math.hypot(q[0] - p[0], q[2] - p[2]), ux = (q[0] - p[0]) / l, uz = (q[2] - p[2]) / l, u = (x - p[0]) * ux + (z - p[2]) * uz; if (u < -0.02 || u > l + 0.02) continue; const v = ((x - p[0]) * -uz + (z - p[2]) * ux) * side; best = Math.max(best, v); } return best; };
  const { from, to } = T.SCENE.pit, n = Math.round((to - from) / 11), P = Array.from({ length: n + 1 }, (_, i) => { const f = frame(from + ((to - from) * i) / n); return f.at(f.edge(1)); }); // the pit wall is drawn in longer pieces
  const pit = (x, z) => { let best = -1e9; for (let i = 0; i < n; i++) { const p = P[i], q = P[i + 1], l = Math.hypot(q[0] - p[0], q[2] - p[2]), ux = (q[0] - p[0]) / l, uz = (q[2] - p[2]) / l, u = (x - p[0]) * ux + (z - p[2]) * uz, v = (x - p[0]) * -uz + (z - p[2]) * ux; if (u > 0 && u < l && Math.abs(v) < 3) best = Math.max(best, v); } return best; };
  for (const m of M) { const p = m.geometry.attributes.position; for (let i = 0; i < p.count; i += 4) { const y = p.getY(i + 3) - p.getY(i); if (Math.abs(y - 0.96) > 0.01 && Math.abs(y - 0.6) > 0.01) continue; boards++; for (const j of [i, i + 1]) { const o = (y < 0.7 ? pit : wall)(p.getX(j), p.getZ(j)); if (o < -900) continue; worst = Math.min(worst, -o); if (o > -0.02) sunk++; } } }
  console.log(`     ${boards} pieces of board, the nearest stands ${worst.toFixed(2)} m clear of its wall`); assert(boards > 300); assert.equal(sunk, 0, `${sunk} ends inside the wall`);
}
{ // a sign that calls is dead ahead of where it is read from, big enough to see, and nobody advertises near it
  const { makeLand } = await import('../src/game/render/suzuka/land.js'), land = makeLand(), { list, quiet } = planCalls({ land, stands: [], taken: [] }); assert(list.length >= 7);
  for (const c of list) { const f = frame(c.s), dx = c.x - f.x, dz = c.z - f.z, d = Math.hypot(dx, dz), off = Math.atan2(dx, -dz) - f.h; assert(Math.abs(Math.atan2(Math.sin(off), Math.cos(off))) < 0.12, `${c.id} is off to one side`); const w = c.size || c.arrow || c.rules || c.cards * 5; assert((w / d) * 57 > 6, `${c.id}: ${((w / d) * 57).toFixed(1)} degrees wide`); assert(quiet(c.s) && quiet(c.near)); assert(land.out(c.x, c.z) > 3, `${c.id} is on the track`); }
  const near = ['S curves', 'Degner 2', 'Spoon', '130R', 'Last chicane']; for (const n of near) { const q = T.corners.find((k) => k.name === n); assert(list.some((c) => T.wrap(q.s - c.s + 60) < 260), `nothing calls at ${n}`); }
}
{ // the figures. Lights: 3, 2, 1, held at nought on green, then what is left of the lap to beat
  assert.deepEqual([3.4, 2.5, 1.2, 0.1].map((count) => counter({ count, raceT: 0, lapT: 0 }).left), [3, 3, 2, 1]); assert.equal(counter({ count: 2, raceT: 0 }).third, 'dark');
  assert.deepEqual(counter({ count: 0, raceT: 0.5, lapT: 0.5 }), { left: 0, third: 'go' }); assert.deepEqual(counter({ count: 0, raceT: 30, lapT: 30, record: 100.2 }), { left: 71, third: 'record' }); assert.deepEqual(counter({ count: 0, raceT: 30, lapT: 30, record: 0 }), { left: HOUSE - 30, third: 'house' });
  assert.equal(counter({ count: 0, raceT: 300, lapT: 200, record: 100 }).left, 0, 'never below nought'); assert.equal(counter(null).left, HOUSE); assert(text.includes(`${Math.floor(HOUSE / 60)}:${String(HOUSE % 60).padStart(2, '0')}`), 'the card names another time');
}
{ // no flashes means none: no tear, no burst, no camera, no card that takes the whole place over
  const u = (k) => all.find((o) => o.material?.uniforms?.[k]).material.uniforms[k]; for (const calm of [true, false]) { let cut = 9, on = 0, dim = 1; for (let t = calm ? 0 : 500; t < (calm ? 200 : 700); t += 0.05) { city.tick(0.05, t, { count: 0, raceT: t, lapT: t % 100 }, calm); cut = Math.min(cut, u('uCut').value); on = Math.max(on, cardUniforms.uOn.value); dim = Math.min(dim, u('uDim').value); }
    if (calm) { assert(cut > 5 && on === 0 && dim === 1); assert.equal(u('uFlash').value, 0); } else { assert(cut < 0.1 && on === 1); assert.equal(u('uFlash').value, 1); } }
  city.tick(0.1, 900, { count: 1.99, raceT: 0, lapT: 0 }, true); assert(u('uCut').value > 5, 'the lights do not burst either');
}
for (const size of [9, 13, 38]) { // however big the suit, its lit tubes stand clear of the plate, or they would shine out of its back
  const m = makeSuit({ suit: 'heart', size, mount: 'roof', dead: 'none' }).group.children.find((q) => q.userData.kit === 'cards'), { position: p, aK, aC } = m.geometry.attributes; let low = 9;
  for (let i = 0; i < p.count; i++) if (aK.array[i * 4] === 2 && aK.array[i * 4 + 2] !== 3 && aC.array[i * 4 + 3] > 0) low = Math.min(low, p.getZ(i)); assert(low > 0.06 && low < 9, `size ${size}: a lit tube reaches ${low.toFixed(2)}`);
}
for (const side of [-1, 1]) { // the ground beside the asphalt goes all the way round: with an odd number of steps two metres of it were missing at the line
  const at = []; for (const m of all) if (m.material?.uniforms?.uHole) { const g = m.geometry.attributes.aG; for (let i = 0; i < g.count; i++) if (g.getX(i) < 0.2 && Math.sign(g.getW(i)) === side) at.push(g.getY(i)); }
  at.sort((a, b) => a - b); assert(at.length > 1000 && at[0] < 0.01); assert(at.at(-1) > T.LAP_LENGTH - 0.01, `side ${side}: the ground stops ${(T.LAP_LENGTH - at.at(-1)).toFixed(2)} m before the line`); for (let i = 1; i < at.length; i++) assert(at[i] - at[i - 1] < 4.1, `side ${side}: no ground at ${at[i].toFixed(0)} m`);
}
{ // on the bridge the ground ends inside the parapet: a strip of it came out through the side, and through the sign on it
  const X = T.SCENE.cross, L = T.LAP_LENGTH; let seen = 0;
  for (const m of all) if (m.material?.uniforms?.uHole) { const g = m.geometry.attributes.aG; for (let i = 0; i < g.count; i++) if (i % 7 < 5 && g.getX(i) < 26 && Math.abs(((g.getY(i) - X.over + 1.5 * L) % L) - L / 2) < X.half + 6) { seen++; assert(g.getX(i) < 1.05, `ground ${g.getX(i).toFixed(2)} m out from the asphalt on the bridge, at ${g.getY(i).toFixed(0)} m`); } }
  assert(seen > 40, 'no ground found on the bridge');
}
{ // and none of it lies across the road that goes under: the hill came down over the white line at the way out
  const X = T.SCENE.cross, on = []; for (let d = -40; d <= 40; d += 0.5) { const f = frame(T.wrap(X.under + d)); for (const k of [-1, 1]) for (let x = 0; x < Math.abs(f.edge(k)) - 0.05; x += 0.4) on.push(f.at(k * x, 0)); }
  for (const m of all) if (m.material?.uniforms?.uHole) { const p = m.geometry.attributes.position, I = m.geometry.index;
    for (let t = 0; t < I.count; t += 3) { const [a, b, c] = [0, 1, 2].map((k) => [p.getX(I.getX(t + k)), p.getY(I.getX(t + k)), p.getZ(I.getX(t + k))]); if (Math.hypot(a[0] - X.x, a[2] - X.z) > 90) continue; const D = (b[2] - c[2]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[2] - c[2]); if (Math.abs(D) < 1e-6) continue;
      for (const q of on) { const u = ((b[2] - c[2]) * (q[0] - c[0]) + (c[0] - b[0]) * (q[2] - c[2])) / D, v = ((c[2] - a[2]) * (q[0] - c[0]) + (a[0] - c[0]) * (q[2] - c[2])) / D, w = 1 - u - v; if (u < 0 || v < 0 || w < 0) continue; const y = u * a[1] + v * b[1] + w * c[1] - q[1]; assert(y < 0.1 || y > 5, `${y.toFixed(2)} m of hill over the road under the bridge`); } } }
}
for (const s of text) assert(!/[\u2013\u2014]/.test(s), s);
console.log('suzuka ok');
