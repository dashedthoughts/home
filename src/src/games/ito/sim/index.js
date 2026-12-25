// ITO simulation: city + courier + the night's deliveries + free roam. Pure, deterministic, Node-testable.
import { buildCity, K, D, insideAny, clearance, districtAt } from './city.js';
import { P, MODE, newPlayer, stepPlayer } from './physics.js';
import { sweep } from './camera.js';
import { MISSIONS, medalFor, better } from './missions.js';

export const STEP = 1 / 120;
export const RING_R = 7; // drawn radius of a knot on the thread
export const RING_HIT = 12; // reaching a later knot this closely also counts the ones before it
export const CLEAN_R = 9; // through the knot
export const GRABS = 5; // the carp slips away this many times minus one
export const PASS_R = 34; // anywhere across the street
export const CUT_R = 14; // the gold knot over the roofs in the race
export const CRANE_R = 3.6;
export { MODE, P, MISSIONS, medalFor, better };
const lerpA = (arr, f) => { const a = Math.max(0, Math.floor(f)), t = f - a; return a >= arr.length - 1 ? arr[arr.length - 1] : arr[a] + (arr[a + 1] - arr[a]) * t; };

export function gridPoint(city, p) {
  const [i, j, h] = p;
  return { x: lerpA(city.sx, i), z: lerpA(city.sz, j), y: h };
}
// an open spot near the edge of a real roof close to (x, z), at about height h
// the nearest spot on the same roof with open air ahead and room behind for the camera
export function roomToLook(city, at, tx, tz) {
  const b = city.boxes[at.box]; let best = at, bd = 1e9;
  for (let x = b.x0 + 1.4; x <= b.x1 - 1.4; x += 1.5) for (let z = b.z0 + 1.4; z <= b.z1 - 1.4; z += 1.5) {
    if (insideAny(city, x, at.y + 0.3, z, 0.4)) continue;
    const l = Math.hypot(tx - x, tz - z) || 1, dx = (tx - x) / l, dz = (tz - z) / l;
    const d = Math.hypot(x - at.x, z - at.z) + (sweep(city, x, at.y + 1, z, dx, 0, dz, 24, 0.5) < 23 ? 30 : 0) + (sweep(city, x, at.y + 1, z, -dx, 0.14, -dz, 6.5, 0.6) < 6.3 ? 60 : 0);
    if (d < bd) { bd = d; best = { x, y: at.y, z, box: at.box }; }
  }
  return bd < 30 ? best : at;
}
function roofNear(city, x, z, h, dis = null, avoid = []) {
  let best = null, bd = 1e9;
  for (const r of city.roofs) {
    if (!r.top || (dis !== null && r.dis !== dis) || r.x1 - r.x0 < 8 || r.z1 - r.z0 < 8 || r.y > 95) continue;
    if (avoid.some((q) => Math.hypot(q.x - (r.x0 + r.x1) / 2, q.z - (r.z0 + r.z1) / 2) < 30)) continue;
    const m = 2.6;
    for (let u = 0; u <= 6; u++) for (let v = 0; v <= 6; v++) {
      if (u !== 0 && u !== 6 && v !== 0 && v !== 6) continue;
      const qx = r.x0 + m + ((r.x1 - r.x0 - 2 * m) * u) / 6, qz = r.z0 + m + ((r.z1 - r.z0 - 2 * m) * v) / 6;
      if (insideAny(city, qx, r.y + 1.6, qz, 1.4)) continue;
      const d = Math.hypot(qx - x, qz - z) + Math.abs(r.y - h) * 1.1;
      if (d < bd) { bd = d; best = { x: qx, y: r.y, z: qz, box: r.box }; }
    }
  }
  return best;
}

function buildRuns(city) {
  const L = city.landmark, pk = city.park;
  const resolvePt = (p, avoid) => {
    if (Array.isArray(p)) return gridPoint(city, p);
    if (p.park) return { x: pk.cx, z: pk.cz + (p.dz || 0), y: 1.4, person: true, box: -2 };
    if (p.board) return { x: city.viaduct.x, y: 20, z: 0, dynamic: 'board' };
    if (p.front) return { x: city.viaduct.x, y: 20, z: 0, dynamic: 'front' };
    if (p.tower && p.top) return { x: L.x - 7, y: 182 + 1.4, z: L.z + 7, person: true, box: L.deck2 };
    if (p.tower) return { x: L.x + Math.cos(p.a * Math.PI) * p.r, y: p.h, z: L.z + Math.sin(p.a * Math.PI) * p.r, hook: true };
    if (p.roof) { const g = gridPoint(city, [p.roof[0], p.roof[1], p.h || 34]); const r = roofNear(city, g.x, g.z, g.y, p.dis ?? null, avoid || []); return { x: r.x, y: r.y + 1.4, z: r.z, person: true, box: r.box }; }
    return p;
  };
  return MISSIONS.map((m, idx) => {
    const avoid = [];
    const rings = (m.rings || []).map((p) => resolvePt(p));
    for (const q of rings) { // nudge any knot that clips a structure (keeps the route honest if the seed changes)
      if (q.dynamic || q.person || q.hook) continue;
      const open = (x, z) => clearance(city, x, q.y, z, 9) >= 7;
      if (open(q.x, q.z)) continue;
      const s = [[6, 0], [-6, 0], [0, 6], [0, -6]].find(([dx, dz]) => open(q.x + dx, q.z + dz)); // sideways first: a street knot stays in its street
      if (s) { q.x += s[0]; q.z += s[1]; continue; }
      let k = 0; while (k++ < 24 && !open(q.x, q.z)) q.y += 3;
    }
    const hides = (m.hides || []).map((g) => { const r = roofNear(city, lerpA(city.sx, g[0]), lerpA(city.sz, g[1]), 42, null, avoid); avoid.push(r); return { x: r.x, y: r.y + 0.9, z: r.z, box: r.box }; });
    const path = (m.path || []).map((p) => { const g = gridPoint(city, p); let k = 0; while (k++ < 24 && clearance(city, g.x, g.y, g.z, 9) < 6) g.y += 3; return g; });
    const first = rings[0] || path[0] || hides[0];
    // start on an open roof edge, facing the first knot
    let at;
    if (m.start.stall) at = roofNear(city, city.stall.x + (first.x - city.stall.x) * 0.25, city.stall.z + (first.z - city.stall.z) * 0.25, 34);
    else { const g = gridPoint(city, [...m.start.roof, 0]); at = roofNear(city, g.x, g.z, m.start.h, m.start.dis ?? null); }
    const best = roomToLook(city, { x: at.x, y: at.y + P.R, z: at.z, box: at.box }, first.x, first.z);
    if (rings.length && !rings[0].person) first.y = Math.max(first.y, best.y - 18);
    const yaw = Math.atan2(-(first.x - best.x), -(first.z - best.z));
    const pitch = Math.max(-0.4, Math.min(0.12, Math.atan2(first.y - (best.y + 2), Math.hypot(first.x - best.x, first.z - best.z)) - 0.04));
    for (let k = 0; k < rings.length; k++) {
      const a = k === 0 ? best : rings[k - 1], b = rings[Math.min(k + 1, rings.length - 1)], q = rings[k];
      const dx = k === rings.length - 1 ? q.x - a.x : b.x - a.x, dz = k === rings.length - 1 ? q.z - a.z : b.z - a.z;
      const l = Math.hypot(dx, dz) || 1; q.fx = dx / l; q.fz = dz / l;
    }
    const cut = m.cut ? { ...m.cut, ...gridPoint(city, m.cut.p), gold: true } : null;
    if (cut) { let k = 0; while (k++ < 24 && clearance(city, cut.x, cut.y, cut.z, 9) < 7) cut.y += 3; }
    let len = 0, px = best.x, py = best.y, pz = best.z; const cum = [];
    for (const q of rings) { if (!q.dynamic) { len += Math.hypot(q.x - px, q.y - py, q.z - pz); px = q.x; py = q.y; pz = q.z; } cum.push(len); }
    return { ...m, cut, idx, rings, hides, path, start: { ...best, yaw, pitch }, length: len, cum, assist: m.assist };
  });
}

// things worth a photograph in free roam: { id, name, x, y, z, r: how far away you may stand }
function buildSights(city) {
  const L = city.landmark, pk = city.park, q = city.jibs[0], s = city.stall, g = city.gate;
  const bath = city.boxes.find((b) => b.kind === K.CHIMNEY);
  return [
    { id: 'tower', name: 'Thread Tower', hint: 'You can see it from anywhere.', x: L.x, y: 150, z: L.z, r: 420 },
    { id: 'stall', name: 'Hana’s stall', hint: 'Under the tracks, red lantern.', x: s.x, y: 2.5, z: s.z, r: 60 },
    { id: 'gate', name: 'The gate of Neon Row', hint: 'North-west, over the avenue.', x: g.x, y: g.y + 2, z: g.z, r: 130 },
    { id: 'torii', name: 'The shrine gate', hint: 'In the park, among the cherry trees.', x: pk.torii.x, y: 8, z: pk.torii.z, r: 90 },
    { id: 'chimney', name: 'A bathhouse chimney', hint: 'The Old Quarter still heats its own water.', x: (bath.x0 + bath.x1) / 2, y: bath.y1 - 6, z: (bath.z0 + bath.z1) / 2, r: 150, any: 'chimney' },
    { id: 'jib', name: 'A crane at rest', hint: 'Yellow arm, long shadow.', x: q.x, y: q.y, z: q.z, r: 170, any: 'jib' },
    { id: 'whale', name: 'The sky whale', hint: 'It drifts over the roofs. Look up.', x: 0, y: 0, z: 0, r: 260, moving: 'whale' },
    { id: 'train', name: 'The last train', hint: 'It never stops running.', x: 0, y: 0, z: 0, r: 130, moving: 'train' },
  ];
}
// the balloon whale over the city: a slow loop, a pure function of time
export function whaleAt(t, out) { const a = t * 0.012 + 2.2; out.x = Math.cos(a) * 190; out.z = Math.sin(a) * 150 - 20; out.y = 205 + Math.sin(t * 0.13) * 5; out.yaw = -a; return out; }

// 30 paper cranes in interesting places, chosen deterministically from the city
function buildCranes(city) {
  const out = [];
  const ok = (x, y, z) => !insideAny(city, x, y, z, 1.2) && y > 2 && !out.some((c) => Math.hypot(c.x - x, c.y - y, c.z - z) < 30);
  const push = (x, y, z, where) => { if (out.length < 30 && ok(x, y, z)) { out.push({ x, y, z, where }); return true; } return false; };
  const tops = city.roofs.filter((r) => r.top).sort((a, b) => b.y - a.y);
  let n = 0;
  for (const b of tops) { if (n >= 5) break; if (push(b.x0 + 2.5, b.y + 1.6, b.z0 + 2.5, 'summit')) n++; }
  for (const q of city.jibs) push(q.tip.x, q.y + 3.4, q.tip.z, 'crane arm');
  n = 0;
  for (const b of city.ledges) { if (n >= 4 || b.y1 < 40) continue; if (push(b.x0 + 1.6, b.y1 + 1.4, b.z0 + 1.6, 'ledge')) n++; }
  const w = city.walk, v = city.viaduct, pk = city.park, L = city.landmark;
  push(L.x - 8, 183.6, L.z - 8, 'tower deck'); push(L.x + 11, 100.6, L.z + 11, 'tower deck');
  push(w.x0 + (w.x1 - w.x0) * 0.2, w.y1 + 1.4, w.z, 'walkway'); push(w.x0 + (w.x1 - w.x0) * 0.62, w.y0 - 2.5, w.z + 3, 'under the walkway');
  push(v.x, 15.4, -120, 'tracks'); push(v.x, 15.4, 160, 'tracks'); push(v.x + 4, 6, 40, 'under the tracks');
  push(pk.torii.x, 11.8, pk.torii.z, 'torii'); push(pk.hall.x, 12.4, pk.hall.z, 'shrine roof');
  push(city.gate.x, city.gate.y + 6.4, city.gate.z, 'the gate');
  n = 0; for (const b of city.boxes) { if (n >= 3 || b.kind !== K.CHIMNEY) continue; if (push((b.x0 + b.x1) / 2, b.y1 + 1.6, (b.z0 + b.z1) / 2, 'chimney')) n++; }
  n = 0; for (const b of city.boxes) { if (n >= 3 || b.kind !== K.BOARD || b.bid < 0) continue; if (push((b.x0 + b.x1) / 2, b.y1 + 1.3, (b.z0 + b.z1) / 2, 'billboard')) n++; }
  const rnd = city.rnd;
  let guard = 0;
  while (out.length < 30 && guard++ < 400) push(city.sx[Math.floor(rnd() * 7)] + (rnd() - 0.5) * 8, 14 + rnd() * 60, city.sz[Math.floor(rnd() * 7)] + (rnd() - 0.5) * 8, 'sky');
  return out;
}

export function createSim(opts = {}) {
  const city = buildCity(opts.seed ?? 1729);
  const runs = buildRuns(city), cranes = buildCranes(city), sights = buildSights(city);
  const S = {
    t: 0, pl: newPlayer(), mode: 'free', run: null, events: [], paused: false, wind: 0,
    style: { chain: 0, best: 0, score: 0, airT: 0, lastAct: 0 },
    stats: { top: 0, maxChain: 0, swings: 0, perfects: 0, dist: 0 },
    cranes: new Uint8Array(cranes.length), craneCount: 0, district: -1,
    ghostRec: [],
  };
  const input = { mx: 0, my: 0, swing: false, dash: false, zip: false, dive: false, yaw: 0, pitch: 0 };

  // yaw here is a camera yaw (forward = (-sin, -cos)); the courier faces the same way
  function placeAt(x, y, z, yaw, box) {
    const pl = newPlayer();
    pl.x = pl.px = x; pl.y = pl.py = y; pl.z = pl.pz = z;
    pl.yaw = yaw + Math.PI;
    if (box >= 0 || box === -2) { pl.mode = MODE.GROUND; pl.roof = box; pl.landT = 9; } else pl.mode = MODE.AIR;
    S.pl = pl;
    input.yaw = yaw;
  }
  function resetStats() {
    S.style.chain = 0; S.style.best = 0; S.style.score = 0; S.style.airT = 0;
    S.stats.top = 0; S.stats.maxChain = 0; S.stats.swings = 0; S.stats.perfects = 0; S.stats.dist = 0;
    S.ghostRec = [];
  }
  function startRun(n) {
    const r = runs[n];
    resetStats();
    S.mode = 'run'; S.t = 0; city.setTime(0); S.wind = 0;
    S.run = {
      idx: n, kind: r.kind, t: 0, started: false, next: 0, total: r.kind === 'seek' ? r.hides.length : r.kind === 'balloon' ? GRABS : r.rings.length,
      done: false, finishT: 0, splits: [], close: 1e9, clean: false, cleans: 0, heat: 100, hp: 100, v: 0, near: 1e9,
      rival: r.kind === 'race' ? { s: 0, x: r.start.x, y: r.start.y + 4, z: r.start.z, fx: 0, fz: 1, done: false, t: 0, gap: 0 } : null,
      carp: r.kind === 'balloon' ? { u: 0, x: r.path[0].x, y: r.path[0].y, z: r.path[0].z, v: 14, gust: 0, cool: 0 } : null,
      found: r.kind === 'seek' ? new Uint8Array(r.hides.length) : null, clue: 0, dyn: { x: 0, y: 20, z: 0, fx: 0, fz: 1, dynamic: null },
    };
    placeAt(r.start.x, r.start.y, r.start.z, r.start.yaw, r.start.box);
    S.events.push({ type: 'runstart', idx: n });
  }
  function startFree(at) {
    resetStats();
    S.mode = 'free'; S.run = null; S.wind = 0;
    const p = at || runs[0].start;
    placeAt(p.x, p.y, p.z, p.yaw || 0, p.box ?? -1);
  }
  function chainBump(k, what) {
    const st = S.style;
    st.chain += k; st.score += 10 * k * Math.max(1, st.chain); st.lastAct = S.t;
    if (st.chain > st.best) st.best = st.chain;
    if (st.chain > S.stats.maxChain) S.stats.maxChain = st.chain;
    S.events.push({ type: 'style', chain: st.chain, what, k });
  }
  function chainBreak() {
    if (S.style.chain >= 3) S.events.push({ type: 'chainend', chain: S.style.chain });
    S.style.chain = 0;
  }

  // the southbound train that suits the courier best: roof point to aim for
  function trainTarget(out, front) {
    const pl = S.pl; let b = null, bd = 1e9;
    if (pl.mode === MODE.GROUND && pl.roof >= 0 && city.boxes[pl.roof].kind === K.TRAIN && city.boxes[pl.roof].dir > 0) b = city.boxes[pl.roof];
    else for (const q of city.dyn) { if (q.dir < 0) continue; const z = Math.max(q.z0 + 12, Math.min(q.z1 - 12, pl.z)); let d = Math.abs(z - pl.z); if (q.z0 > pl.z) d *= 2.2; if (q.z1 > 330) d += 200; if (d < bd) { bd = d; b = q; } }
    out.x = (b.x0 + b.x1) / 2; out.y = b.y1 + 1; out.fx = 0; out.fz = 1; out.box = b.i;
    out.z = front ? b.z1 - 3 : Math.max(b.z0 + 12, Math.min(b.z1 - 12, pl.z + 14));
    return out;
  }
  // where the job wants you right now (null: nothing to point at). hidden = true also answers for things the player has to find.
  function target(hidden = false) {
    const run = S.run; if (!run || run.done) return null;
    const r = runs[run.idx];
    if (run.kind === 'balloon') { const c = run.carp; run.dyn.x = c.x; run.dyn.y = c.y - 1.5; run.dyn.z = c.z; run.dyn.dynamic = 'carp'; return run.dyn; }
    if (run.kind === 'seek') {
      if (!hidden && run.clue < 0) return null;
      let b = null, bd = 1e9; for (let k = 0; k < r.hides.length; k++) { if (run.found[k]) continue; const h = r.hides[k], d = Math.hypot(h.x - S.pl.x, h.y - S.pl.y, h.z - S.pl.z); if (d < bd) { bd = d; b = h; } }
      return hidden || (b && bd < 45) ? b : null;
    }
    const q = r.rings[run.next];
    if (q && q.dynamic) { run.dyn.dynamic = q.dynamic; return trainTarget(run.dyn, q.dynamic === 'front'); }
    return q;
  }

  const ev = [];
  const guide = { x: 0, y: 0, z: 0, k: 0, mag: 0, ax: 0, az: 0 };
  function finish() {
    const run = S.run, r = runs[run.idx];
    run.done = true; run.finishT = run.t;
    run.v = run.kind === 'heat' ? Math.round(run.heat) : run.kind === 'glass' ? Math.round(run.hp) : run.kind === 'race' ? run.rival.gap : run.t;
    S.events.push({ type: 'finish', idx: run.idx, t: run.t, v: run.v, medal: medalFor(r, run), top: S.stats.top, chain: S.stats.maxChain });
  }
  function knot(r, last) {
    const run = S.run;
    run.splits.push(run.t); run.next++;
    if (run.kind === 'heat') run.heat = Math.min(100, run.heat + (run.clean ? 7 : 3));
    S.events.push({ type: 'ring', i: run.next - 1, last, t: run.t, clean: run.clean });
    if (run.clean && !last) { chainBump(1, 'knot'); run.cleans++; }
    run.clean = false;
    if (last) finish();
  }
  // position on the start -> knots polyline at arc length s
  function along(r, s, out) {
    let px = r.start.x, py = r.start.y + 4, pz = r.start.z, c = 0;
    for (let k = 0; k < r.rings.length; k++) {
      const q = r.rings[k], l = Math.hypot(q.x - px, q.y - py, q.z - pz) || 1;
      if (s < c + l || k === r.rings.length - 1) { const u = Math.min(1, (s - c) / l); out.fx = (q.x - px) / l; out.fz = (q.z - pz) / l; out.x = px + (q.x - px) * u; out.y = py + (q.y - py) * u + 2; out.z = pz + (q.z - pz) * u; out.seg = k; return; }
      c += l; px = q.x; py = q.y; pz = q.z;
    }
  }
  function carpAt(path, u, out) { // closed Catmull-Rom through the path
    const n = path.length, i = Math.floor(u), f = u - i, p = (k) => path[((i + k) % n + n) % n];
    const cr = (a, b, c, d) => 0.5 * (2 * b + (c - a) * f + (2 * a - 5 * b + 4 * c - d) * f * f + (3 * b - a - 3 * c + d) * f * f * f);
    const A = p(-1), B = p(0), C = p(1), E = p(2);
    out.x = cr(A.x, B.x, C.x, E.x); out.y = cr(A.y, B.y, C.y, E.y); out.z = cr(A.z, B.z, C.z, E.z);
    return Math.hypot(C.x - B.x, C.y - B.y, C.z - B.z);
  }

  function step() {
    const dt = STEP;
    S.t += dt;
    city.setTime(S.t);
    const pl = S.pl;
    const run = S.run, r = run ? runs[run.idx] : null;
    if (run && !run.done && !run.started) {
      if (input.swing || input.dash || input.zip || Math.abs(input.mx) + Math.abs(input.my) > 0.1) { run.started = true; S.events.push({ type: 'go' }); }
    }
    const diveBefore = pl.diveT;
    // the thread: anchor choice leans toward the next knot
    let q = run && !run.done ? target() : null;
    const want = q; // the knot that counts
    if (run) run.toCut = false;
    if (q && r.cut && run.next >= r.cut.at && run.next < r.cut.to) { // looking at the gold knot is choosing it: the line, the zip and the camera go along
      const look = (p) => { const x = p.x - pl.x, z = p.z - pl.z, l = Math.hypot(x, z) || 1; return (-Math.sin(input.yaw) * x - Math.cos(input.yaw) * z) / l; };
      const a = look(r.cut); if (a > 0.85 && a > look(q)) { run.toCut = true; q = r.cut; }
    }
    if (q && r.assist.guide) {
      const nx = run.toCut ? r.rings[r.cut.to] : r.rings[run.next + 1];
      guide.x = q.x; guide.y = q.y; guide.z = q.z; guide.k = r.assist.guide; guide.mag = r.assist.magnet;
      // anticipate the turn: close to a knot, lines are picked toward a point past it, on the way to the next one
      guide.ax = q.x; guide.az = q.z;
      const d = Math.hypot(q.x - pl.x, q.z - pl.z);
      if (nx && !nx.dynamic && !q.dynamic && d < 40) { const lx = nx.x - q.x, lz = nx.z - q.z, ll = Math.hypot(lx, lz) || 1, w = (1 - d / 40) * 28; guide.ax += (lx / ll) * w; guide.az += (lz / ll) * w; }
      input.guide = guide;
    } else input.guide = null;
    input.goal = q && ((q.person && run.kind !== 'glass') || q.hook || q.gold || (q.dynamic === 'board' && pl.roof !== q.box)) ? q : null;
    if (pl.mode === MODE.ZIP && q && q.dynamic && pl.zBox === q.box) { pl.zx = q.x; pl.zz = q.z; } // the line follows the train
    ev.length = 0;
    stepPlayer(city, pl, input, dt, ev, S.t);
    // storm gusts: a slow sideways push you can lean on
    S.wind = 0;
    if (r && r.wind && run.started && !run.done) {
      const calm = Math.max(0, 1 - run.next / (r.rings.length - 1)); // it blows itself out on the way up
      const g = Math.sin(S.t * 0.7) * Math.sin(S.t * 0.23 + 1); S.wind = Math.sign(g) * Math.max(0, Math.abs(g) - 0.2) * 1.25 * calm;
      if (pl.mode === MODE.AIR || pl.mode === MODE.SWING) { pl.vx += S.wind * 8 * dt; pl.vz += S.wind * 3 * dt; }
    }
    // physics events -> style + job rules + forward
    for (let k = 0; k < ev.length; k++) {
      const e = ev[k];
      switch (e.type) {
        case 'release': if (e.rising) chainBump(e.perfect ? 2 : 1, e.perfect ? 'perfect' : 'swing'); if (e.perfect) S.stats.perfects++; break;
        case 'attach': S.stats.swings++; if (diveBefore > 0.5 && Math.hypot(pl.vx, pl.vy, pl.vz) > 30) chainBump(2, 'dive'); break;
        case 'wall': chainBump(1, 'wallrun'); if (run && run.kind === 'glass' && !run.done && e.slam > 15 && !(q && q.person && Math.hypot(q.x - pl.x, q.z - pl.z) < 40)) hurt((e.slam - 15) * 1.3 + 4); break;
        case 'kick': chainBump(1, 'kick'); break;
        case 'close': chainBump(1, 'close'); break;
        case 'perch': chainBump(1, 'zip'); break;
        case 'land':
          if (e.street) chainBreak();
          if (run && !run.done && run.kind === 'glass') { const soft = q && q.person && Math.hypot(q.x - pl.x, q.z - pl.z) < 40 ? 24 : 17; if (e.fall > soft) hurt((e.fall - soft) * 1.4 + 4); } // the lawn forgives more than a roof
          if (run && !run.done && run.kind === 'heat' && e.street) { run.heat = Math.max(0, run.heat - 7); S.events.push({ type: 'spill' }); }
          break;
        default:
      }
      S.events.push(e);
    }
    if (pl.mode === MODE.GROUND && pl.groundT > 0.9 && S.style.chain) chainBreak();
    const sp = Math.hypot(pl.vx, pl.vy, pl.vz);
    if (sp > S.stats.top) S.stats.top = sp;
    S.stats.dist += sp * dt;
    if (run && !run.done) {
      if (run.started) {
        run.t += dt;
        if (run.kind === 'heat') run.heat = Math.max(0, run.heat - dt * 2.1);
        if (run.rival) stepRival(r, run, dt);
        if (run.carp) stepCarp(r, run, pl, dt);
      }
      if (run.kind === 'seek') stepSeek(r, run, pl, dt);
      else if (r.cut && run.next >= r.cut.at && run.next < r.cut.to && segDist(pl.px, pl.py, pl.pz, pl.x, pl.y, pl.z, r.cut.x, r.cut.y, r.cut.z) < CUT_R) {
        while (run.next < r.cut.to) { run.splits.push(run.t); run.next++; } // over the roofs: everything the street had in between is behind you
        run.clean = false; run.close = 1e9; run.cut = true; chainBump(3, 'cut');
        S.events.push({ type: 'cut' });
      } else if (run.kind !== 'balloon' && q) {
        q = want; const last = run.next >= r.rings.length - 1;
        let hit;
        if (q.dynamic === 'board') hit = pl.mode === MODE.GROUND && pl.roof === q.box;
        else if (q.dynamic === 'front') { hit = pl.mode === MODE.GROUND && pl.roof === q.box && Math.abs(pl.z - q.z) < 6; if (!hit && !(pl.mode === MODE.GROUND && pl.roof === q.box) && (pl.y < 12 || Math.abs(pl.x - q.x) > 26)) { run.next--; S.events.push({ type: 'fell' }); } }
        else if (q.person) hit = segDist(pl.px, pl.py, pl.pz, pl.x, pl.y, pl.z, q.x, q.y, q.z) < (run.kind === 'glass' ? 14 : 7.5) && (run.kind !== 'glass' || pl.mode === MODE.GROUND); // glass is delivered on your feet, so the last landing counts
        else {
          // the thread is a route, not a hoop: flying past a knot anywhere across the street counts, and cutting a corner
          // skips what you cut. Going through it is "clean" and pays (warmth, chain).
          const sd = segDist(pl.px, pl.py, pl.pz, pl.x, pl.y, pl.z, q.x, q.y, q.z);
          if (sd < CLEAN_R) { hit = true; run.clean = true; }
          else if (gateCross(pl, q, PASS_R)) { hit = true; run.clean = run.close < CLEAN_R + 1.5; }
          else {
            run.close = Math.min(run.close, sd);
            for (let a = 1; a <= 2 && !hit; a++) {
              const w = r.rings[run.next + a]; if (!w || w.dynamic) break;
              const dw = Math.hypot(w.x - pl.x, w.y - pl.y, w.z - pl.z);
              if (dw < RING_HIT || (dw < 46 && dw < sd * 0.7)) { for (let c = 0; c < a; c++) { run.clean = false; knot(r, false); } if (dw < CLEAN_R && !w.person) { run.clean = true; knot(r, false); } return after(run, pl); }
            }
          }
        }
        if (hit) { knot(r, last); run.close = 1e9; }
      }
      record(run, pl);
    }
    after(run, pl);
  }
  // ghost: 10 Hz
  function record(run, pl) {
      if (run.started && Math.round(run.t * 120) % 12 === 0) S.ghostRec.push(Math.round(pl.x * 10), Math.round(pl.y * 10), Math.round(pl.z * 10), Math.round(pl.yaw * 100), pl.mode);
  }
  function after(run, pl) {
    // cranes + districts (free roam)
    if (S.mode === 'free') {
      for (let k = 0; k < cranes.length; k++) {
        if (S.cranes[k]) continue;
        const c = cranes[k];
        if (Math.abs(c.x - pl.x) > 6 || Math.abs(c.z - pl.z) > 6) continue;
        if (segDist(pl.px, pl.py, pl.pz, pl.x, pl.y, pl.z, c.x, c.y, c.z) < CRANE_R) {
          S.cranes[k] = 1; S.craneCount++;
          chainBump(1, 'crane');
          S.events.push({ type: 'crane', i: k, count: S.craneCount, total: cranes.length });
        }
      }
    }
    const di = districtAt(city, pl.x, pl.z);
    if (di !== S.district) { S.district = di; S.events.push({ type: 'district', d: di }); }
  }
  function hurt(n) { const run = S.run; run.hp = Math.max(0, run.hp - n); S.events.push({ type: 'crack', n, hp: run.hp }); }
  function stepRival(r, run, dt) {
    const v = run.rival, base = r.length / 38;
    // it keeps the race close: a little faster when it is behind, a little slower when it is far ahead
    const pl = S.pl, q = r.rings[Math.min(run.next, r.rings.length - 1)];
    const mine = r.cum[Math.min(run.next, r.cum.length - 1)] - Math.hypot(q.x - pl.x, q.y - pl.y, q.z - pl.z);
    const lead = v.s - mine;
    const k = Math.max(0.74, Math.min(1.16, 1 - lead / 260));
    if (!v.done) { v.s += base * k * dt; along(r, v.s, v); if (v.s >= r.length) { v.done = true; v.t = run.t; S.events.push({ type: 'rivaldone' }); } }
    v.lead = lead;
    v.gap = Math.round((v.done ? v.t - run.t : (r.length - v.s) / (base * 0.95)) * 10) / 10;
  }
  function stepCarp(r, run, pl, dt) {
    const c = run.carp;
    const L0 = carpAt(r.path, c.u, c) || 1;
    const d = Math.hypot(c.x - pl.x, c.y - pl.y, c.z - pl.z);
    // the first two grabs only get a tassel: a gust takes it
    c.tired = (c.tired || 0) + dt; // it runs out of breath if you keep after it
    const want = c.gust > 0 ? 30 : d > 90 ? 5 : c.tired > 9 ? 5 : 11;
    c.gust -= dt; c.cool -= dt; c.v += (want - c.v) * Math.min(1, dt * 2.5);
    c.u = (c.u + (c.v * dt) / L0) % r.path.length;
    if (d < 9.5 && c.cool <= 0) {
      c.tired = 0;
      run.next++; c.cool = 2; c.gust = 1.4; run.splits.push(run.t);
      const last = run.next >= GRABS;
      S.events.push({ type: 'grab', n: run.next, last });
      S.events.push({ type: 'ring', i: run.next - 1, last, t: run.t });
      if (last) finish();
    }
  }
  function stepSeek(r, run, pl, dt) {
    run.near = 1e9;
    for (let k = 0; k < r.hides.length; k++) {
      if (run.found[k]) continue;
      const h = r.hides[k], d = Math.hypot(h.x - pl.x, h.y - pl.y, h.z - pl.z);
      if (d < run.near) run.near = d;
      if (d < 5.5) {
        run.found[k] = 1; run.next++; run.splits.push(run.t);
        const last = run.next >= r.hides.length;
        S.events.push({ type: 'kitten', i: k, n: run.next, last }); S.events.push({ type: 'ring', i: run.next - 1, last, t: run.t });
        if (last) { finish(); return; }
      }
    }
    // the bell: a ping whose rate is the distance
    run.clue -= dt;
    if (run.clue <= 0 && run.started) { run.clue = Math.max(0.16, Math.min(2.2, run.near / 45)); S.events.push({ type: 'bell', near: run.near }); }
  }

  // after the last knot: whoever flew past the door throws one more line and lands beside the one who waits.
  // Call it before each step(); true while the line is pulling. If something stands in the way for three seconds, they are simply there.
  function arrive(gap = 1.8) {
    const run = S.run, pl = S.pl, q = run && run.done && runs[run.idx].rings.at(-1);
    if (!q || !q.person) return false;
    if (pl.mode === MODE.ZIP) return true;
    if (pl.mode === MODE.GROUND && pl.roof === q.box && Math.hypot(q.x - pl.x, q.z - pl.z) < (q.box < 0 ? 30 : 1e9)) return false;
    run.late = (run.late || 0) + STEP;
    const top = q.y - 1.4 + P.R, dx = q.x - pl.x, dz = q.z - pl.z, d = Math.hypot(dx, dz), b = q.box >= 0 ? city.boxes[q.box] : null;
    if (pl.mode === MODE.AIR && pl.y > top + 0.6 && run.late < 0.7 && d < 12) return false; // still coming down onto the roof
    // a spot an arm's length away on their side of the roof; if the edge or a wall is there, the next one round
    let x = q.x, z = q.z; const a0 = Math.atan2(-dx, -dz);
    for (const e of [0, 0.5, -0.5, 1, -1, 1.6, -1.6, 2.2, -2.2, Math.PI]) {
      x = q.x + Math.sin(a0 + e) * gap; z = q.z + Math.cos(a0 + e) * gap;
      if ((!b || (x > b.x0 + 0.7 && x < b.x1 - 0.7 && z > b.z0 + 0.7 && z < b.z1 - 0.7)) && !insideAny(city, x, top + 0.2, z, 0.5)) break;
    }
    if (run.late > 3) { const yaw = Math.atan2(-(q.x - x), -(q.z - z)); placeAt(x, top, z, yaw, q.box); return false; }
    pl.zx = x; pl.zy = top; pl.zz = z; pl.zBox = q.box; pl.mode = MODE.ZIP; pl.zT = 0; pl.aIdx = -1;
    S.events.push({ type: 'zip' });
    return true;
  }

  // the last metres on foot, then face to face, an arm's length and a parcel apart
  function meet() {
    const pl = S.pl, q = S.run && runs[S.run.idx].rings.at(-1); if (!q || !q.person) return;
    const dx = q.x - pl.x, dz = q.z - pl.z, d = Math.hypot(dx, dz);
    if (d > 1.9) { input.yaw = Math.atan2(-dx, -dz); input.my = d > 5 ? 1 : 0.45; if (pl.mode === MODE.AIR && d > 3) input.my = 1; } else if (pl.mode === MODE.GROUND) {
      pl.vx *= 0.8; pl.vz *= 0.8; pl.zBox = -1;
      const k = Math.min(1, STEP * 5); let ux = dx / (d || 1), uz = dz / (d || 1);
      if (d < 0.6) { const b = q.box >= 0 ? city.boxes[q.box] : null, cx = b ? q.x - (b.x0 + b.x1) / 2 : 1, cz = b ? q.z - (b.z0 + b.z1) / 2 : 0, c = Math.hypot(cx, cz) || 1; ux = cx / c; uz = cz / c; } // walked right into them: a step back, towards the middle of the roof
      if (d < 1.5) { pl.x += (q.x - ux * 1.7 - pl.x) * k; pl.z += (q.z - uz * 1.7 - pl.z) * k; }
      let e = Math.atan2(ux, uz) - pl.yaw; while (e > Math.PI) e -= 2 * Math.PI; while (e < -Math.PI) e += 2 * Math.PI; pl.yaw += e * k;
    }
  }

  return { S, city, runs, cranes, sights, input, step, startRun, startFree, placeAt, target, arrive, meet };
}

// did this step cross the knot's plane (normal = its facing) within `R` of the centre?
export function gateCross(pl, q, R) {
  const a = (pl.px - q.x) * q.fx + (pl.pz - q.z) * q.fz, b = (pl.x - q.x) * q.fx + (pl.z - q.z) * q.fz;
  if (!(a < 0 && b >= 0)) return false;
  const t = a / (a - b);
  const x = pl.px + (pl.x - pl.px) * t, y = pl.py + (pl.y - pl.py) * t, z = pl.pz + (pl.z - pl.pz) * t;
  return Math.hypot(x - q.x, y - q.y, z - q.z) < R;
}

export function segDist(ax, ay, az, bx, by, bz, px, py, pz) {
  const dx = bx - ax, dy = by - ay, dz = bz - az;
  const l2 = dx * dx + dy * dy + dz * dz;
  let t = l2 > 1e-9 ? ((px - ax) * dx + (py - ay) * dy + (pz - az) * dz) / l2 : 0;
  t = t < 0 ? 0 : t > 1 ? 1 : t;
  const qx = ax + dx * t - px, qy = ay + dy * t - py, qz = az + dz * t - pz;
  return Math.sqrt(qx * qx + qy * qy + qz * qz);
}
void D;
