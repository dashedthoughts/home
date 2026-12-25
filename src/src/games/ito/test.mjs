// ITO headless tests:  node src/games/ito/test.mjs   (from src)
// 1) the pendulum conserves energy without pumping, 2) the auto-anchor never picks a swing that hits a wall or the street,
// 3) all eight deliveries can be won by a planner and finished by ordinary people, with a camera that behaves,
// 3a) the skill pays: letting go on the cue is the fastest way to fly, the dive looks down, the thread stays in its street,
//     glass is delivered on your feet and the gold knot is a real shortcut,
// 4) mashing never breaks it, the train carries you, and the simulation is deterministic.
import { createSim, STEP, MODE, P, MISSIONS, medalFor } from './sim/index.js';
import { newCam, stepCam } from './sim/camera.js';
import { swingCore, chooseAnchor, attachRedirect, sphereHits, newPlayer, pivotFor, perfectWindow } from './sim/physics.js';
import { insideAny, makeRng, K, HALF, roofBelow } from './sim/city.js';
import { createBot, botStep } from './sim/bot.js';
import { points, ratioFor } from './size.js';

let failed = 0;
const check = (ok, msg) => { console.log(`${ok ? 'PASS' : 'FAIL'}  ${msg}`); if (!ok) failed++; };

// ---------- 1. energy ----------
{
  const pure = { ...P, REEL: 0, RESCUE: 0, CLEAR: -1e9, DRAG: 0 };
  let worst = 0;
  for (const [L, v0, ang] of [[30, 0, 1.2], [40, 25, 0.4], [55, 12, 0.9], [22, 30, 0.2]]) {
    const s = { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, ax: 0, ay: 200, az: 0, L };
    s.x = Math.sin(ang) * L; s.y = 200 - Math.cos(ang) * L; s.vz = v0; // off-plane start: a true spherical pendulum
    const E = (q) => 0.5 * (q.vx * q.vx + q.vy * q.vy + q.vz * q.vz) + P.G * q.y;
    const E0 = E(s);
    for (let k = 0; k < 120 * 20; k++) {
      swingCore(s, STEP, 0, 0, 0, false, pure);
      const rel = Math.abs(E(s) - E0) / Math.max(1, Math.abs(0.5 * v0 * v0 + P.G * L));
      if (rel > worst) worst = rel;
    }
  }
  check(worst < 0.01, `pendulum energy drift over 20 s, 4 cases: worst ${(worst * 100).toFixed(3)}% (limit 1%)`);
}

// ---------- 2. auto-anchor safety ----------
{
  const sim = createSim();
  const city = sim.city;
  const rnd = makeRng(99);
  let found = 0, bad = 0, tried = 0;
  const s = { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, ax: 0, ay: 0, az: 0, L: 0 };
  const t0 = performance.now();
  while (tried < 10000) {
    const pl = newPlayer();
    pl.x = (rnd() * 2 - 1) * (HALF - 30); pl.z = (rnd() * 2 - 1) * (HALF - 30); pl.y = 4 + rnd() * 140;
    if (insideAny(city, pl.x, pl.y, pl.z, 2)) continue;
    const a = rnd() * Math.PI * 2, hs = rnd() * 45;
    pl.vx = Math.sin(a) * hs; pl.vz = Math.cos(a) * hs; pl.vy = -25 + rnd() * 40;
    const yaw = a + (rnd() - 0.5) * 1.6;
    tried++;
    const k = chooseAnchor(city, pl, -Math.sin(yaw), -Math.cos(yaw));
    if (k < 0) continue;
    found++;
    // verify with the full-rate integrator, held swing, no steering, real radius
    const pv = pivotFor(city.anchors, k, pl.x, pl.z, pl.aimDx, pl.aimDz, {});
    Object.assign(s, { x: pl.x, y: pl.y, z: pl.z, vx: pl.vx, vy: pl.vy, vz: pl.vz, ax: pv.x, ay: pv.y, az: pv.z, fl: roofBelow(city, pv.x, pv.z, pv.y - 1) });
    attachRedirect(s, pl.aimDx, pl.aimDz);
    for (let n = 0; n < 120 * 1.2; n++) {
      swingCore(s, STEP, 0, 0, 0, true, P);
      if (s.y < P.R + 0.2 || sphereHits(city, s.x, s.y, s.z, P.R)) { bad++; break; }
    }
  }
  const ms = (performance.now() - t0) / tried;
  check(bad === 0, `auto-anchor: ${tried} random situations, ${found} anchors chosen, ${bad} swings hit a wall or the street (${ms.toFixed(3)} ms per choice)`);
  // coverage where people actually swing: over streets, heading along them, 10-40 m up
  let sTried = 0, sFound = 0;
  while (sTried < 3000) {
    const pl = newPlayer();
    const ns = rnd() < 0.5;
    if (ns) { pl.x = city.sx[1 + Math.floor(rnd() * 5)] + (rnd() - 0.5) * 10; pl.z = (rnd() * 2 - 1) * 300; }
    else { pl.z = city.sz[1 + Math.floor(rnd() * 5)] + (rnd() - 0.5) * 10; pl.x = (rnd() * 2 - 1) * 300; }
    pl.y = 10 + rnd() * 30;
    if (insideAny(city, pl.x, pl.y, pl.z, 2)) continue;
    const a = (ns ? (rnd() < 0.5 ? 0 : Math.PI) : (rnd() < 0.5 ? Math.PI / 2 : -Math.PI / 2)) + (rnd() - 0.5) * 0.6, hs = 10 + rnd() * 30;
    pl.vx = Math.sin(a) * hs; pl.vz = Math.cos(a) * hs; pl.vy = -15 + rnd() * 20;
    sTried++;
    const yaw = Math.atan2(-pl.vx, -pl.vz);
    if (chooseAnchor(city, pl, -Math.sin(yaw), -Math.cos(yaw)) >= 0) sFound++;
  }
  check(sFound > sTried * 0.9, `auto-anchor coverage over streets, heading along them, 10-40 m up: ${((100 * sFound) / sTried).toFixed(1)}% of ${sTried} (limit 90%)`);
}

// ---------- 2b. swing rhythm (how it feels): a human-style chain down the long avenue ----------
{
  const sim = createSim();
  const c = sim.city;
  sim.placeAt(c.sx[0] + 30, 40, c.sz[1], -Math.PI / 2, -1);
  sim.S.pl.vx = 20;
  const inp = sim.input;
  inp.yaw = -Math.PI / 2; inp.my = 1;
  let t = 0, attachT = 0, arcs = [], sp = [], low = 1e9, high = 0, lastRelease = 0;
  while (t < 14 && sim.S.pl.x < c.sx[6] - 40) {
    const pl = sim.S.pl;
    if (pl.mode === MODE.SWING) { inp.swing = !(pl.vy > 0.5 * Math.hypot(pl.vx, pl.vy, pl.vz) && pl.lineT > 0.5); }
    else inp.swing = pl.mode === MODE.AIR ? pl.vy < -2 && t - lastRelease > 0.35 : !inp.swing;
    inp.mx = Math.max(-1, Math.min(1, (c.sz[1] - pl.z) * 0.1 - pl.vz * 0.05));
    sim.step(); t += STEP;
    for (const e of sim.S.events) { if (e.type === 'attach') attachT = t; if (e.type === 'release') { arcs.push(t - attachT); lastRelease = t; } }
    sim.S.events.length = 0;
    if (t > 2) { sp.push(Math.hypot(pl.vx, pl.vy, pl.vz)); low = Math.min(low, pl.y); high = Math.max(high, pl.y); }
  }
  const avg = (a) => a.reduce((x, y) => x + y, 0) / Math.max(1, a.length);
  sp.sort((a, b) => a - b);
  console.log(`      rhythm: ${arcs.length} swings, arc ${avg(arcs).toFixed(2)} s avg (${arcs.map((a) => a.toFixed(1)).join(' ')}), speed p10/p50/p90 ${sp[sp.length * 0.1 | 0].toFixed(0)}/${sp[sp.length >> 1].toFixed(0)}/${sp[sp.length * 0.9 | 0].toFixed(0)} m/s, height ${low.toFixed(0)}-${high.toFixed(0)} m, ${(sim.S.pl.x - c.sx[0] - 30).toFixed(0)} m in ${t.toFixed(1)} s`);
  const a = avg(arcs), m = sp[sp.length >> 1];
  check(a > 1.3 && a < 2.6 && m > 22 && m < 45, `swing rhythm in the target window (arc 1.3-2.6 s, cruise 22-45 m/s)`);
}

// ---------- 3. a full-tilt planner and two kinds of people, on every delivery, with the real camera ----------
// "tap" never aims: hold W, swing in a plain rhythm (about 1 s on, 0.35 s off, jittered), camera on assist.
// "aimed" looks at the next knot and zips up now and then.
const mulberry = (s) => () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const wrapA = (a) => { while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a; };
const cs = { n: 0, inside: 0, wall: 0, w: [], arm: [] };
function persona(run, kind, seed, limit = 200) {
  const sim = createSim(); const { S, input } = sim; sim.startRun(run);
  const rnd = mulberry(seed), cam = newCam(); cam.yaw = input.yaw; cam.pitch = sim.runs[run].start.pitch;
  let t = 0, ph = 0, held = false, holdLen = 1, relLen = 0.35, sx = 0, sy = 0, sz = 0, st = 0, stuck = 0, pv = null;
  while (t < limit && !S.run.done) {
    const pl = S.pl; ph += STEP;
    if (held && ph > holdLen) { held = false; ph = 0; relLen = 0.35 * (0.6 + rnd() * 0.8); } else if (!held && ph > relLen) { held = true; ph = 0; holdLen = 0.6 + rnd() * 0.8; }
    let swing = held; const q = sim.target(kind === 'aimed');
    if (q && pl.mode === MODE.GROUND && ((q.person && Math.hypot(q.x - pl.x, q.z - pl.z) < 22 && Math.abs(q.y - pl.y) < 4) || q.dynamic === 'front')) swing = false;
    if (kind === 'aimed' && q) cam.yaw += wrapA(Math.atan2(-(q.x - pl.x), -(q.z - pl.z)) - cam.yaw) * Math.min(1, STEP * 3);
    Object.assign(input, { mx: 0, my: 1, swing, dash: false, dive: false, yaw: cam.yaw, pitch: cam.pitch, zip: kind === 'aimed' && !!q && q.y - pl.y > 8 && pl.zipAim !== -1 && Math.floor(t * 2) % 2 === 0 && (pl.zipAim === -2 || sim.city.perches[pl.zipAim * 4 + 1] < q.y + 14) });
    sim.step(); S.events.length = 0;
    stepCam(sim.city, cam, pl, pl.x, pl.y, pl.z, STEP, { assist: kind !== 'aimed', manual: 9, target: S.run.done ? null : sim.target(), aspect: 1.78, reduced: false, dtOk: true });
    cs.n++; cs.arm.push(Math.hypot(cam.x - pl.x, cam.y - pl.y, cam.z - pl.z));
    if (insideAny(sim.city, cam.x, cam.y, cam.z, 0)) { cs.inside++; for (const b of sim.city.boxes) if (b.kind !== K.STEEL && cam.x > b.x0 && cam.x < b.x1 && cam.y > b.y0 && cam.y < b.y1 && cam.z > b.z0 && cam.z < b.z1) { cs.wall++; break; } }
    if (pv) cs.w.push(Math.acos(Math.min(1, pv[0] * cam.fx + pv[1] * cam.fy + pv[2] * cam.fz)) / STEP); pv = [cam.fx, cam.fy, cam.fz];
    t += STEP; st += STEP; if (Math.hypot(pl.x - sx, pl.y - sy, pl.z - sz) > 25) { sx = pl.x; sy = pl.y; sz = pl.z; st = 0; } if (st > stuck) stuck = st;
  }
  return { done: S.run.done, v: S.run.v, stuck, medal: S.run.done ? medalFor(sim.runs[run], S.run) : null };
}
{
  let stuck = 0, taps = 0, tapN = 0, medals = 0, aimN = 0;
  MISSIONS.forEach((m, n) => {
    const bot = createBot(), sim = createSim(); sim.startRun(n); let t = 0;
    while (!sim.S.run.done && t < 200) { botStep(bot, sim, sim.input, STEP); sim.step(); sim.S.events.length = 0; t += STEP; }
    const top = sim.S.run.done ? medalFor(sim.runs[n], sim.S.run) : 'DNF';
    const A = [1, 2, 3, 4].map((s) => persona(n, 'aimed', s)), B = m.kind === 'seek' ? [] : [1, 2, 3, 4].map((s) => persona(n, 'tap', s));
    for (const r of [...A, ...B]) stuck = Math.max(stuck, r.stuck);
    taps += B.filter((r) => r.done).length; tapN += B.length; medals += A.filter((r) => r.medal && r.medal !== 'none').length; aimN += 4;
    const show = (L) => L.map((r) => (r.done ? `${(+r.v).toFixed(0)}${(r.medal || '-')[0]}` : 'DNF')).join(' ');
    console.log(`      ${n + 1} ${m.name}: planner ${top}; looks where they go ${show(A)}; never aims ${show(B) || '(not tried)'}`);
    check(top === 'gold' || A.some((r) => r.medal === 'gold'), `delivery ${n + 1}: gold is possible (planner ${top}, people ${A.map((r) => r.medal).join(' ')})`);
    check(A.filter((r) => r.done).length >= 3, `delivery ${n + 1}: a normal player finishes (${A.filter((r) => r.done).length}/4)`);
  });
  check(taps >= tapN * 0.85, `even without ever aiming, ${taps}/${tapN} deliveries arrive (need 85%)`);
  check(medals >= aimN * 0.8, `a normal player earns a medal on ${medals}/${aimN} (need 80%)`);
  check(stuck < 8, `nobody gets stuck: longest time inside one 25 m circle ${stuck.toFixed(1)} s (limit 8, hops and searches included)`);
  for (const k of ['w', 'arm']) cs[k].sort((a, b) => a - b);
  const q = (k, p) => cs[k][Math.min(cs[k].length - 1, Math.floor(cs[k].length * p))];
  check(cs.wall / cs.n < 1e-4, `camera inside a building on ${cs.wall} of ${cs.n} steps`);
  check(q('w', 0.99) < 4.2 && q('w', 0.5) < 1, `camera never whips: turn rate p50 ${q('w', 0.5).toFixed(2)}, p99 ${q('w', 0.99).toFixed(2)}, max ${q('w', 1).toFixed(1)} rad/s`);
  check(q('arm', 0.5) < 6.2, `courier stays large: camera ${q('arm', 0.5).toFixed(1)} m away at the median`);
}

// ---------- 3a. what the critic caught ----------
{
  // three ways to let go: 0.12 to 0.24 s after the line lights up; too early (before the bottom); too late (near the top)
  const fly = (n, how, seed, viaCut = false, limit = 90) => {
    const sim = createSim(), { S, input } = sim; sim.startRun(n);
    const rnd = mulberry(seed), cam = newCam(); cam.yaw = input.yaw; cam.pitch = sim.runs[n].start.pitch;
    let t = 0, k = false, wait = 0.25, cueT = -1, perfect = 0, rel = 0;
    while (t < limit && !S.run.done) {
      const pl = S.pl, v = Math.hypot(pl.vx, pl.vy, pl.vz) || 1, c = sim.runs[n].cut; let q = sim.target(), swing;
      if (viaCut && S.run.next >= c.at && S.run.next < c.to) q = c;
      if (pl.mode === MODE.SWING) {
        if (how === 'cue') { if (cueT < 0 && perfectWindow(pl)) cueT = t + 0.12 + rnd() * 0.12; swing = !(cueT >= 0 && t >= cueT); } else swing = !(pl.lineT > 0.35 && pl.vy / v > (how === 'early' ? -0.1 : 0.7));
      } else { cueT = -1; if (pl.mode === MODE.AIR) swing = pl.airT > wait && pl.vy < 1; else { k = !k; swing = k; } }
      if (q && q.person && pl.mode === MODE.GROUND && Math.hypot(q.x - pl.x, q.z - pl.z) < 22 && Math.abs(q.y - pl.y) < 4) swing = false;
      if (q) cam.yaw += wrapA(Math.atan2(-(q.x - pl.x), -(q.z - pl.z)) - cam.yaw) * Math.min(1, STEP * 3);
      Object.assign(input, { mx: 0, my: 1, swing, dash: false, dive: false, zip: viaCut && !!q && q.gold && pl.zipAim === -2 && Math.floor(t * 4) % 2 === 0, yaw: cam.yaw, pitch: cam.pitch + 0.12 });
      sim.step(); t += STEP;
      for (const e of S.events) if (e.type === 'release') { rel++; if (e.perfect) perfect++; wait = 0.15 + rnd() * 0.25; } S.events.length = 0;
      stepCam(sim.city, cam, pl, pl.x, pl.y, pl.z, STEP, { assist: false, manual: 9, target: null, aspect: 1.78, reduced: false, dtOk: true });
    }
    return { t: S.run.done ? S.run.t : limit, v: S.run.v, cut: !!S.run.cut, share: perfect / Math.max(1, rel) };
  };
  const mean = (a) => a.reduce((x, y) => x + y, 0) / a.length, seeds = [1, 2, 3, 4, 5, 6], got = {};
  for (const how of ['cue', 'early', 'late']) got[how] = [0, 7].flatMap((n) => seeds.map((s) => fly(n, how, s)));
  const T = (how) => mean(got[how].map((r) => r.t));
  check(T('cue') < T('early') - 2 && T('cue') < T('late') - 2, `letting go on the cue is the fastest: first and last delivery average ${T('cue').toFixed(1)} s, against ${T('early').toFixed(1)} s too early and ${T('late').toFixed(1)} s too late (${(100 * mean(got.cue.map((r) => r.share))).toFixed(0)}% perfect)`);
  check(got.cue.filter((r) => r.t < 90).length >= 11, `and it is steady: ${got.cue.filter((r) => r.t < 90).length}/12 arrive`);
  const street = seeds.map((s) => fly(4, 'cue', s)), cut = seeds.map((s) => fly(4, 'cue', s, true));
  check(cut.every((r) => r.cut) && mean(cut.map((r) => r.v)) > mean(street.map((r) => r.v)) + 3, `the gold knot wins the race: ${mean(cut.map((r) => r.v)).toFixed(1)} s ahead over the roofs, ${mean(street.map((r) => r.v)).toFixed(1)} s by the street`);

  const sim = createSim(); let worst = 0, where = '';
  MISSIONS.forEach((m, n) => (m.rings || []).forEach((p, k) => { if (!Array.isArray(p) || k === 0) return; const d = Math.abs(sim.runs[n].rings[k].y - p[2]); if (d > worst) { worst = d; where = `${m.id} ${k + 1}`; } })); // the first knot follows the start roof
  check(worst <= 9, `the thread stays where it was drawn: no knot more than ${worst.toFixed(0)} m from its height ${where} (limit 9)`);

  // every address has a face; the glass one wants your feet on the grass
  const last = sim.runs.map((r) => r.rings.at(-1)); check(last.every((q) => !q || q.person), 'somebody is at every door');
  { const g = createSim(), q = last[2]; g.startRun(2); g.S.run.next = g.S.run.total - 1; g.S.run.started = true;
    g.placeAt(q.x, 14, q.z, 0, -1); g.S.run.next = g.S.run.total - 1; let air = false; for (let k = 0; k < 400 && !g.S.run.done; k++) { g.step(); if (g.S.run.done && g.S.pl.mode !== MODE.GROUND) air = true; }
    check(g.S.run.done && !air, 'glass counts when you are standing next to her, not when you fly past'); }

  // the last knot counts when you fly past the door, so the meeting has to happen from there: every side, too low, level, high, slow and fast
  { let met = 0, all = 0, slow = 0, close = 9; last.forEach((L, n) => { if (!L) return; for (let a = 0; a < 8; a++) for (const h of [-6, 0, 6]) for (const v of [18, 34]) {
    const s = createSim(), g = a * Math.PI / 4; s.startRun(n); s.placeAt(L.x - Math.sin(g) * 6.5, L.y + (n === 2 ? Math.max(0, h) : h), L.z - Math.cos(g) * 6.5, 0, -1);
    s.S.pl.vx = Math.sin(g) * v; s.S.pl.vz = Math.cos(g) * v; s.S.run.started = s.S.run.done = true; s.S.run.next = s.S.run.total; all++;
    for (let t = 0; t < 3; t += STEP) { Object.assign(s.input, { mx: 0, my: 0, swing: false, zip: false, dash: false, dive: false }); if (!s.arrive()) s.meet(); s.step(); s.S.events.length = 0; const p = s.S.pl; if (p.mode === MODE.GROUND && Math.abs(p.y - L.y) < 1 && Math.hypot(p.x - L.x, p.z - L.z) < 2.6) { met++; slow = Math.max(slow, t); close = Math.min(close, Math.hypot(p.x - L.x, p.z - L.z)); break; } }
  } }); check(met === all && slow < 1.5 && close > 1.1, `whoever flies past the door still meets the one who waits: ${met}/${all}, ${slow.toFixed(1)} s at most (limit 1.5), never closer than ${close.toFixed(1)} m (limit 1.1)`); }
  { const gap = [], roof = []; last.forEach((L, n) => { if (!L) return; for (const o of [0, 0.25, 0.5, 1]) for (let a = 0; a < 4; a++) { const s = createSim(), g = a * Math.PI / 2; s.startRun(n); s.placeAt(L.x + Math.sin(g) * o, L.y - 1.4 + P.R, L.z + Math.cos(g) * o, 0, L.box);
    s.S.run.started = s.S.run.done = true; s.S.run.next = s.S.run.total; for (let t = 0; t < 2; t += STEP) { Object.assign(s.input, { mx: 0, my: 0, swing: false, zip: false, dash: false, dive: false }); if (!s.arrive()) s.meet(); s.step(); s.S.events.length = 0; } const p = s.S.pl; gap.push(Math.hypot(p.x - L.x, p.z - L.z)); roof.push(p.mode === MODE.GROUND && Math.abs(p.y - L.y) < 1.2); } });
    check(Math.min(...gap) > 1.4 && Math.max(...gap) < 2.2 && roof.every(Boolean), `whoever walks right into them steps back to an arm's length: ${Math.min(...gap).toFixed(2)} to ${Math.max(...gap).toFixed(2)} m (1.4 to 2.2), still on the roof ${roof.filter(Boolean).length}/${roof.length}`); }

  // the dive looks into the street, and the courier stays in the picture
  for (const reduced of [false, true]) { const d = createSim(), cam = newCam(), pl = () => d.S.pl; d.startFree(); d.placeAt(d.city.sx[3], 190, d.city.sz[1] + 40, 0, -1); pl().vz = -22; let off = 0; Object.assign(d.input, { my: 1, dive: true });
    for (let k = 0; k < 130; k++) { d.step(); d.S.events.length = 0; const p = pl(); stepCam(d.city, cam, p, p.x, p.y, p.z, STEP, { assist: true, manual: 9, target: null, aspect: 1.78, reduced, dtOk: true }); const x = p.x - cam.x, y = p.y - cam.y, z = p.z - cam.z, l = Math.hypot(x, y, z); if (k > 60) off = Math.max(off, Math.acos(Math.min(1, (x * cam.fx + y * cam.fy + z * cam.fz) / l)) * 57.3); }
    const deg = Math.asin(cam.fy) * 57.3; check(reduced ? deg < -10 && deg > -32 : deg < -32, `dive${reduced ? ' with reduced motion' : ''}: the camera looks ${(-deg).toFixed(0)} degrees down`); check(off < cam.fov / 2 - 3, `  and the courier stays in frame (${off.toFixed(0)} degrees off centre, half the frame is ${(cam.fov / 2).toFixed(0)})`); }
}

// ---------- 3b. mash everything, everywhere: no NaN, never inside a wall, never frozen ----------
{
  const sim = createSim(), { S, input, city } = sim, rnd = makeRng(5); let bad = 0, nan = 0, frozen = 0, still = 0, fast = 0;
  sim.startFree();
  for (let k = 0; k < 120 * 240; k++) {
    if (k % 25 === 0) Object.assign(input, { mx: Math.round(rnd() * 2 - 1), my: rnd() < 0.7 ? 1 : -1, swing: rnd() < 0.55, dash: rnd() < 0.15, zip: rnd() < 0.12, dive: rnd() < 0.1, yaw: input.yaw + (rnd() - 0.5) * 1.8, pitch: rnd() - 0.6 });
    sim.step(); S.events.length = 0; const p = S.pl, v = Math.hypot(p.vx, p.vy, p.vz);
    if (!Number.isFinite(p.x + p.y + p.z + v)) { nan++; break; }
    if (insideAny(city, p.x, p.y, p.z, -0.05)) bad++;
    if (v < 0.3 && input.my) { if (++still > 480) frozen++; } else still = 0;
    fast = Math.max(fast, v);
  }
  check(!nan && !bad && !frozen && fast < 90, `four minutes of button mashing: ${nan} NaN, ${bad} steps inside a wall, ${frozen} frozen, top speed ${fast.toFixed(0)} m/s`);
}

// ---------- 3c. the train carries you ----------
{
  const sim = createSim(), { S, input, city } = sim; sim.startFree(); input.my = 0; let best = 0;
  for (let k = 0; k < 120 * 120 && !best; k++) { sim.step(); S.events.length = 0; const c = city.dyn.find((b) => b.z0 > -150 && b.z1 < 150); if (!c) continue;
    sim.placeAt((c.x0 + c.x1) / 2, c.y1 + 0.6, (c.z0 + c.z1) / 2, 0, c.i); const z = S.pl.z; for (let q = 0; q < 240; q++) { sim.step(); S.events.length = 0; } best = Math.abs(S.pl.z - z) || 0.01; }
  check(best > 12, `standing still on the train roof moves you ${best.toFixed(0)} m in 2 s`);
}

// ---------- 4. determinism ----------
{
  const runOnce = () => { const sim = createSim(); const bot = createBot(); sim.startRun(1); for (let k = 0; k < 120 * 12; k++) { botStep(bot, sim, sim.input, STEP); sim.step(); sim.S.events.length = 0; } return [sim.S.pl.x, sim.S.pl.y, sim.S.pl.z].map((v) => v.toFixed(6)).join(','); };
  const a = runOnce(), b = runOnce();
  check(a === b, `simulation is deterministic (${a})`);
}

{ // cel() gives only its three steps. A line drawn exactly on one of them can never be crossed, and the Windows shader compiler falls over folding that away: the whole tab lost its graphics
  const fs = await import('node:fs'), dir = new URL('./render/', import.meta.url), all = fs.readdirSync(dir).filter((f) => f.endsWith('.js')).map((f) => [f, fs.readFileSync(new URL(f, dir), 'utf8')]);
  const steps = [...all.map(([, t]) => /float cel\(float \w+\) \{ return ([^}]*)\}/.exec(t)?.[1]).find(Boolean).matchAll(/[?:] (\d\.\d+)/g)].map((m) => +m[1]); let seen = 0; const bad = [];
  for (const [f, t] of all) for (const v of new Set([...t.matchAll(/float (\w+) = cel\(/g)].map((m) => m[1]))) for (const m of t.matchAll(new RegExp(`\\b${v} [<>]=? (\\d\\.\\d+)`, 'g'))) { seen++; if (steps.some((q) => Math.abs(q - +m[1]) < 0.02)) bad.push(`${f}: ${m[0]}`); }
  let uses = 0, named = 0; for (const [, t] of all) { uses += [...t.matchAll(/(?<!float )\bcel\(/g)].length; named += [...t.matchAll(/float \w+ = cel\(/g)].length; } // every use goes through a name, so none escapes the look above
  check(uses === named, `every shade from cel() is kept under a name (${named} of ${uses})`);
  { // the same trap with step(): it gives only 0 and 1, so nothing may be asked at exactly 0 or 1
    let looked = 0; const worse = []; for (const [f, t] of all) for (const v of new Set([...t.matchAll(/[ ,](\w+) = step\(/g)].map((m) => m[1]))) for (const m of t.matchAll(new RegExp(`\\b${v} [<>]=? (\\d\\.\\d+)`, 'g'))) { looked++; if (+m[1] < 0.02 || Math.abs(+m[1] - 1) < 0.02) worse.push(`${f}: ${m[0]}`); }
    check(looked >= 3 && !worse.length, `nothing is asked at exactly 0 or 1 of a step() (${looked} looked at)${worse.length ? ': ' + worse.join(', ') : ''}`);
  }
  check(steps.length === 3 && seen >= 2 && !bad.length, `no shade is asked for at exactly a step of cel() (${steps.join(', ')}; ${seen} looked at)${bad.length ? ': ' + bad.join(', ') : ''}`);
}

// the lesson says "hold Space, throws a line": it does, on every delivery, for somebody who touches nothing else
{
  const slow = [];
  for (let n = 0; n < 8; n++) {
    const sim = createSim(); sim.startRun(n); let at = -1;
    for (let k = 0; k < 3 / STEP && at < 0; k++) { Object.assign(sim.input, { mx: 0, my: 0, swing: k > 30, dash: false, zip: false, dive: false, yaw: sim.runs[n].start.yaw, pitch: 0 }); sim.step(); sim.S.events.length = 0; if (sim.S.pl.mode === MODE.SWING) at = k * STEP; }
    if (at < 0) slow.push(n + 1);
  }
  check(!slow.length, `holding swing from a standstill throws a line within 3 s on all eight${slow.length ? ', not on ' + slow.join(', ') : ''}`);
}

// ---------- the size of the picture ----------
{
  const SCREENS = [[1280, 720, 1], [1707, 932, 1.5], [1920, 1080, 1], [2560, 1440, 1]], drawn = (s, ...a) => ratioFor(...s, points(...a));
  check(SCREENS.every((s) => drawn(s, 'balanced', true, true, false) > s[2] * 0.97), 'a quick card draws every point of the screen, up to 2560 x 1440');
  check([true, false].every((rich) => SCREENS.every((s) => drawn(s, 'high', false, rich, false) >= drawn(s, 'balanced', true, rich, false))), 'High is never softer than Auto');
}

console.log(failed ? `\n${failed} CHECK(S) FAILED` : '\nALL ITO CHECKS PASSED');
process.exit(failed ? 1 : 0);
