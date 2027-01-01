// REDLINE, the cut scene of an arrest, checked without a screen: when things happen, and where the lens and the officer stand at forty real arrests a map.
//   node test/busted.test.mjs [tokyo|kite|pass]      VERBOSE=1 prints the measurements
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createSim, STEP } from '../src/game/sim.js';
import { plan, cast, shotAt, blackAt, lampsAt, walkAt, under, clearOf, report, WORDS, CUES, CUTS, LAMPS, STAMP, END, SKIP, LAMP_PACE } from '../src/game/busted.js';
import * as T from '../src/game/track/circuit.js';
import * as THREE from 'three';
import { createOfficers } from '../src/game/render/officer.js';

const only = process.argv[2], check = (name, f) => { f(); console.log(`ok ${name}`); }, say = (...a) => process.env.VERBOSE && console.log('   ', ...a);
const SIZE = [0.99, 2.3, 1.25], AT = 40;

/** a chase that ended at s, x metres from the middle: the car stands, and they come and take it */
export function arrest(map, s, x, level, seed, flip = false) {
  let hit = null; const sim = createSim({ mode: 'play', seed, config: { mode: 'roam', map, start: { map, s, flip } }, onEvent: (e) => { if (e.type === 'nabbed') hit = e; } }), S = sim.S; S.x = x; S.B.V = 12; S.B.phi = (seed % 5 - 2) * 0.16; sim.police.force(level, true); S.bounty = 900 * level;
  for (let t = 0; t < 45 && !hit; t += STEP) { Object.assign(sim.input, { up: false, down: S.B.V > 0.6, axis: 0, boost: false }); S.cars = []; sim.step(STEP); } if (!hit) return null; for (let t = 0; t < 0.7; t += STEP) sim.step(STEP); return { S, hit, sim };
}

if (!only) {
  check('the scene is under six seconds, four pictures, each long enough to read, and every sound belongs to a picture', () => {
    assert.ok(END >= 5 && END < 6 && STAMP < END && SKIP === 0.5); assert.equal(CUTS.length, 4); for (let i = 1; i < 4; i++) assert.ok(CUTS[i] - CUTS[i - 1] >= 1.4 && CUTS[i] - CUTS[i - 1] <= 2.4); assert.ok(STAMP > CUTS[3] + 0.2 && LAMPS > CUTS[1] + 0.4 && LAMPS + 0.5 < CUTS[2], 'the lamps go out while you look at them');
    for (let i = 1; i < CUES.length; i++) assert.ok(CUES[i][0] >= CUES[i - 1][0]); let last = -1; for (let t = 0; t < 12; t += 1 / 120) { const q = shotAt(t); assert.ok(q.i >= last && q.u >= 0 && q.u <= 1); last = q.i; } assert.equal(last, 3);
    const turn = +/: t \* ([\d.]+), face/.exec(readFileSync(new URL('../src/game/render/police.js', import.meta.url), 'utf8'))[1]; assert.ok((turn * LAMP_PACE * 2) / (2 * Math.PI) < 1.5, 'a light bar flashes slowly in the scene');
    assert.deepEqual([lampsAt(0).brake, lampsAt(LAMPS - 0.01).head, lampsAt(LAMPS + 0.5).brake, lampsAt(LAMPS + 0.5).head], [1, 1, 0, 0]); let w = -1; for (let t = CUTS[2]; t < CUTS[3]; t += 0.05) { const v = walkAt(t); assert.ok(v >= w && v <= 1); w = v; }
  });
  check('with movement and flashes off: each picture stands still, goes down to black and comes up slowly', () => {
    for (let i = 0; i < 4; i++) { const a = shotAt(CUTS[i] + 0.05, true).u, b = shotAt((CUTS[i + 1] ?? 9) - 0.05, true).u; assert.equal(a, b); } let was = blackAt(0, true); for (let t = 0; t < 9; t += 1 / 60) { const b = blackAt(t, true); assert.ok(b >= 0 && b <= 1 && Math.abs(b - was) < 0.05, 'too quick'); was = b; } for (const c of CUTS.slice(1)) assert.ok(blackAt(c, true) > 0.99); assert.equal(blackAt(STAMP, true), 0); assert.equal(blackAt(CUTS[1], false), 0);
  });
  check('the numbers and the line fit what happened, in plain words', () => {
    const e = { lost: 5210.4, time: 83, heat: 3.6, takedowns: 0, over: false }, den = { name: 'SHED NINE', dist: 412, why: 'seen' }; assert.ok(/Shed Nine/.test(report(e, den).line) && /410/.test(report(e, den).line)); assert.ok(!/Shed/.test(report(e, { ...den, why: 'used' }).line), 'a shut door is no comfort'); assert.equal(report(e).lost, 5210); assert.equal(report(e).heat, 3);
    assert.ok(/Arakawa/.test(report({ ...e, heat: 5, captain: true }).line)); assert.ok(!/Arakawa/.test(report({ ...e, heat: 5 }).line), 'only when she is really there'); assert.ok(/2/.test(report({ ...e, takedowns: 2 }, null, 0, 0).line)); assert.ok(/12,300/.test(report(e, null, 12300).note)); assert.equal(report({ ...e, over: true }, null, 900).note, WORDS.race); assert.ok(WORDS.lines.short.includes(report({ ...e, time: 12 }).line));
    const all = []; (function walk(o) { for (const v of Object.values(o)) typeof v === 'string' ? all.push(v) : walk(v); })(WORDS); for (const s of all) assert.ok(!/[\u2013\u2014]/.test(s) && s.length < 64, s);
    for (let p = 0; p < 1; p += 0.05) for (const h of [1, 3, 5]) for (const t of [10, 90]) for (const k of [0, 3]) { const r = report({ lost: 10, time: t, heat: h, takedowns: k }, null, 0, p); assert.ok(r.line && r.officer && !/[{}]/.test(r.line + r.officer + r.note)); }
  });
}
if (!only) check('the officers are grown men on two feet: seven to eight heads tall, cheap, on the road in every step, the torch at the height of his shoulder and forwards, and the one who waits stands otherwise', () => {
  for (const low of [false, true]) {
    const C = createOfficers({ low }), I = C.man.geo.index, geo = C.root.children[0].geometry, B = C.mate.children[0].geometry, P = geo.attributes.position, was = P.array; C.root.updateMatrixWorld(); assert.ok(I.count / 3 < (low ? 7000 : 12000), `${I.count / 3} triangles`); assert.equal(C.root.children.length + C.mate.children.length, 2, 'one draw call each');
    const ends = (g) => { let lo = 9, hi = -9; for (let i = 1; i < g.attributes.position.array.length; i += 3) { const y = g.attributes.position.array[i]; assert.ok(Number.isFinite(y)); lo = Math.min(lo, y); hi = Math.max(hi, y); } return [lo, hi]; }, V = new THREE.Vector3(), D = new THREE.Vector3();
    for (let i = 0; i <= 40; i++) { const go = i < 32 ? 1 : (40 - i) / 8; C.step(i * 0.05, go, 0.5, Math.sin(i), i % 2); const [lo, hi] = ends(geo); assert.ok(lo > -0.03 && lo < 0.03, `his lowest point at ${lo.toFixed(3)}, step ${i}`); assert.ok(hi > 1.72 && hi < 1.86, `${hi.toFixed(2)} m tall`); C.beam(V, D); assert.ok(V.y > 1.2 && V.y < 1.6 && V.z < -0.2 && V.x > 0.1, `the torch at ${V.toArray().map((v) => v.toFixed(2))}`); assert.ok(D.z < -0.9 && D.y < 0.1 && D.y > -0.45, `it shines ${D.toArray().map((v) => v.toFixed(2))}`); }
    assert.equal(P.array, was, 'the same points, only moved'); C.wait(0, 0); C.step(0, 0, 0, 0, 0); ends(B); let far = 0; for (let i = 0; i < P.array.length; i++) far = Math.max(far, Math.abs(P.array[i] - B.attributes.position.array[i])); assert.ok(far > 0.3, 'two of the same'); say(`${low ? 'low' : 'high'}: ${I.count / 3} triangles`);
  }
});
if (!only) for (const low of [false, true]) {
  const C = createOfficers({ low }), plain = C.man.geo.index.count; C.step(0, 0, 0, 0, 0); C.root.visible = true; const ok = await C.finer(); // the clothes that come as a file
  check(`${low ? 'low' : 'high'}: the two put on the finer clothes when they have come, never in front of the lens, and stand, walk and shine as before`, () => {
    assert.equal(ok, false, 'he is in the picture: he does not change there'); assert.equal(C.man.geo.index.count, plain); C.root.visible = false; assert.ok(C.change()); assert.ok(!C.change(), 'once'); const I = C.man.geo.index, geo = C.root.children[0].geometry, B = C.mate.children[0].geometry, P = geo.attributes.position, was = P.array, V = new THREE.Vector3(), D = new THREE.Vector3();
    assert.ok(I.count !== plain && I.count / 3 < (low ? 6200 : 16000), `${I.count / 3} triangles`); assert.equal(C.root.children.length + C.mate.children.length, 2, 'one draw call each'); assert.equal(C.geo, geo); assert.ok(B.drawRange.count < I.count, 'the other one has no lamp in his hand'); C.root.updateMatrixWorld();
    for (let i = 0; i <= 40; i++) { const go = i < 32 ? 1 : (40 - i) / 8; C.step(i * 0.05, go, 0.5, Math.sin(i), i % 2); let lo = 9, hi = -9; for (let j = 1; j < P.array.length; j += 3) { assert.ok(Number.isFinite(P.array[j])); lo = Math.min(lo, P.array[j]); hi = Math.max(hi, P.array[j]); } assert.ok(lo > -0.035 && lo < 0.03, `his lowest point at ${lo.toFixed(3)}, step ${i}`); assert.ok(hi > 1.7 && hi < 1.86, `${hi.toFixed(2)} m tall`); C.beam(V, D); assert.ok(V.y > 1.2 && V.y < 1.6 && V.z < -0.2 && V.x > 0.1 && D.z < -0.8, 'the torch'); }
    assert.equal(P.array, was, 'the same points, only moved'); for (const i of [0, 1]) { C.foot(i, V); assert.ok(V.y > 0.04 && V.y < 0.3 && V.x * (i ? 1 : -1) > 0, 'his ankles'); } say(`${low ? 'low' : 'high'}: ${I.count / 3} triangles`);
  });
}
if (!only) check('caught in a street fight: you stand on your feet beside the bike that lies there, he and his machine stand clear of both, all of it on the road, and four pictures can be made of it', () => {
  let seed = 5; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, bad = [];
  for (const map of ['kite', 'pass']) for (let i = 0; i < 24; i++) {
    T.useMap(map, false); const d = 60 + rnd() * (T.main.L - 120), o = T.sample(T.main, d, {}), l = Math.min(o.wl, o.bl ?? o.wl), r = Math.min(o.wr, o.br ?? o.wr), at = () => -l + 1.4 + rnd() * (l + r - 2.8), bx = at(), afoot = i % 4 !== 3, near = i % 3 === 0;
    const S = { pi: 0, bs: 0, d, x: bx, B: { phi: 0, beta: 0, V: 0 }, cops: [], blocks: [], closure: null, tunnel: false, foot: afoot ? { bd: d, bx, bh: rnd() * 3, side: i % 2 ? 1 : -1, d: d + (near ? 0.2 : (rnd() - 0.5) * 60), x: near ? bx + 0.2 : at() } : null, patrol: [{ id: 'u', name: 'Unit 1', d: d + (rnd() - 0.5) * (near ? 2 : 30), x: at(), brawl: { down: 0 } }] };
    const C = cast(S, [0.45, 1.05, 1.5]), P = plan(C.S, C.size), w = `${map} ${d.toFixed(0)} ${i}`, gap = (a, b, x) => Math.hypot(a.d - b, a.x - x), on = (q, m) => q.x > -l + m && q.x < r - m;
    if (!!C.man !== afoot || !!C.foot !== afoot || C.by !== S.patrol[0]) bad.push(`${w}: not the people who were there`); if (P.shots.length !== 4) bad.push(`${w}: ${P.shots.length} pictures`);
    if (C.man && (gap(C.man, d, bx) < 1.29 || gap(C.man, d, bx) > 3.41 || !on(C.man, 0.7))) bad.push(`${w}: he stands ${gap(C.man, d, bx).toFixed(2)} m from his bike, at ${C.man.x.toFixed(2)} of ${(-l).toFixed(1)} to ${r.toFixed(1)}`);
    if (gap(C.his, d, bx) < 1.99 || (C.man && gap(C.his, C.man.d, C.man.x) < 1.49) || gap(C.his, d, bx) > 14 || !on(C.his, 0.7)) bad.push(`${w}: the police bike, ${gap(C.his, d, bx).toFixed(2)} m from yours`);
  } assert.deepEqual(bad, []); assert.equal(cast({ d: 9, x: 0, patrol: [] }, [1, 1, 1]), null, 'nobody there: an arrest of the old kind');
});
for (const map of only ? [only] : ['tokyo', 'kite', 'pass']) check(`${map}: at ${AT} arrests the lens is on the road side of every kerb, clear of every car, sees what it shows, and the officer walks on free road`, () => {
  let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, bad = [], n = { ok: 0, again: 0, officer: 0, mate: 0, seen: 0, back: 0, last: 0, ms: 0 }; let near = 9;
  for (let i = 0; i < AT; i++) {
    const flip = i % 2 === 1; T.useMap(map, flip); const s = rnd() * T.main.L, o = T.sample(T.main, s, {}), x = -o.wl + 1.4 + rnd() * (o.wl + o.wr - 2.8), level = 1 + (i % 5), a = arrest(map, s, x, level, 3 + i, flip); if (!a) { bad.push(`${s.toFixed(0)}: never caught`); continue; }
    const t0 = performance.now(), P = plan(a.S, SIZE); n.ms = Math.max(n.ms, performance.now() - t0); n.ok++; const at = `${map} ${flip ? 'back ' : ''}s ${a.S.d.toFixed(0)} x ${a.S.x.toFixed(1)}`; assert.equal(P.shots.length, 4);
    P.shots.forEach((q, k) => { if (q.last) { n.last++; return; } if (q.again) n.again++; for (const u of [0, 0.25, 0.5, 0.75, 1]) { const p = [0, 1, 2].map((j) => q.p0[j] + (q.p1[j] - q.p0[j]) * u), h = q.local[0][1] + (q.local[1][1] - q.local[0][1]) * u, g = under(P.st, p[0], p[2]), c = clearOf(P.st, p[0], p[2], h); near = Math.min(near, c); if (!g.ok) bad.push(`${at} shot ${k}: off the road`); if (p[1] - g.y < 0.45) bad.push(`${at} shot ${k}: ${(p[1] - g.y).toFixed(2)} m over the road`); if (c < 0.5) bad.push(`${at} shot ${k}: ${c.toFixed(2)} m from a car`); if (P.st.tunnel && h > 4.3) bad.push(`${at} shot ${k}: in the roof`); } });
    { const p = P.shots[0].p0, m = P.st.me, a = Math.atan2(m.x - p[0], -(m.z - p[2])); if (P.st.boxes.some((b) => b.who && b.who.role && Math.abs(Math.atan2(Math.sin(Math.atan2(b.x - p[0], -(b.z - p[2])) - a), Math.cos(Math.atan2(b.x - p[0], -(b.z - p[2])) - a))) < 0.55)) n.seen++; }
    if (P.mate) { n.mate++; const M = P.mate; if (!under(P.st, M.x, M.z).ok || clearOf(P.st, M.x, M.z, 0.5) < 0.4) bad.push(`${at}: the second one stands in something`); if (P.officer) for (let u = 0; u <= 1; u += 0.1) if (Math.hypot(P.officer.a[0] + (P.officer.b[0] - P.officer.a[0]) * u - M.x, P.officer.a[1] + (P.officer.b[1] - P.officer.a[1]) * u - M.z) < 1) bad.push(`${at}: the two walk into each other`); }
    if (P.officer) { n.officer++; if (P.officer.back) n.back++; for (let u = 0; u <= 1; u += 0.1) { const x1 = P.officer.a[0] + (P.officer.b[0] - P.officer.a[0]) * u, z1 = P.officer.a[1] + (P.officer.b[1] - P.officer.a[1]) * u; if (!under(P.st, x1, z1).ok || clearOf(P.st, x1, z1, 0.5) < 0.25) bad.push(`${at}: the officer walks into something`); } }
  }
  assert.ok(n.seen >= AT * 0.85, `police in the first picture at ${n.seen} of ${AT}`); assert.ok(n.mate >= AT * 0.4, `a second one at ${n.mate} of ${AT}`); say(map, n, `nearest car ${near.toFixed(2)} m`); assert.deepEqual(bad, []); assert.ok(n.ok >= AT * 0.95 && n.last <= 1 && n.again <= AT * 0.15 && n.officer >= AT * 0.8, JSON.stringify(n));
});
