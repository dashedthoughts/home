// THE RULES OF THE RACE OF LIGHT inside the simulation: whose light you ride in, what a close pass is worth, how riders lean past each other, breaking up and being built again, and what happens after the flag.
// sim.js asks for them only while S.light is set, and nobody else reads this file. The machine is light.js, how it rides is blade.js. No drawing in here.
// A wall of light never touches, stops or turns anybody, except in the race of solid light (hard.js), where it cuts. What is kept here is the line each rider has drawn, your own is the last.
//
// S.light = { id, me, others, follow, flow, burn, won } while such a race is on, null at any other time
//   me, others = the riders (light.js, RIDERS): others[i] is S.rivals[i] · follow = whose light you are in, an index into S.rivals, or -1 · flow, burn = 0..1, eased, how much of it, and how much you burn · won = you came home first
//   fire = the gate in the wall of fire (light.js, FIRE), or null: side = which half is bright, 1 right, -1 left · t = seconds since it changed
//   threads = how many of the threads you have cut in this row
//   turn, slab, chain, snaps = the right angles (snap.js): the one you are turning in, the one ahead { n, white, far, due: tapped, so it turns by itself }, how many of the chain you have hit, how many in all · swing = the clock of the lean and of the lens in one of them { c, t, on }, from a touch before the nose moves
import { RIDE, FOLLOW, PASS, WALLS, REST, LIGHT, FIRE, BANK, THREADS, mineOf, othersOf, gridOf, stopsBy } from './light.js';

import { createSnap } from './snap.js';
import { createPack } from './pack.js';
import { createDeeds } from './deeds.js';
import { createHard, PILLAR } from './hard.js';
import { SCENE, LAP_LENGTH, wrap } from './track/circuit.js';

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), GRAIN = 2, KEPT = 512; // a line is kept as one place every GRAIN metres, the last KEPT of them
export function createLight({ S, emit, fill, cfg, still, settleAt, speed, end }) {
  let lines = [], was = 0; const snap = createSnap({ S, emit }), deeds = createDeeds({ S, emit, fill }), easy = () => cfg().difficulty === 'chill', mine = { manner: 'red' }, pack = createPack({ S, level: () => cfg().difficulty, best: (R, d) => speed(R?.spec || S.car, d, (prof) => snap.limits(R || mine, prof, easy())) });
  const hard = createHard({ S, emit, lineOf: (i, d) => lineOf(i, d), wipe: (i) => lines[i]?.t.fill(-99), shatter: (side) => shatter(side) });
  /** the six for this start: where the five others stand, in the shape sim.js makes its drivers from */
  const field = () => othersOf(cfg()).map((r, i) => ({ ...r, kind: 'rival', ...gridOf(i), tx: gridOf(i).x, spec: LIGHT, w: LIGHT.w, l: LIGHT.l, mass: LIGHT.mass }));
  function start(race) { lines = [...othersOf(cfg()), null].map(() => ({ x: new Float32Array(KEPT), t: new Float32Array(KEPT).fill(-99), last: null, side: 0 })); const L = { id: race.id, me: mineOf(cfg()), others: othersOf(cfg()), follow: -1, flow: 0, burn: 0, won: false, v0: 0, fire: SCENE?.fire ? { side: 1, t: 0, ahead: null } : null, threads: 0 }; was = S.d; pack.start(); snap.start(L); deeds.start(L); L.hard = cfg().hard ? {} : null; return L; }
  const ready = () => { S.light.hard = hard.start(!!cfg().hard); }; // the five are there now

  // ---------------------------------------------------------------- the lines
  function draw() { [...S.rivals, S].forEach((r, i) => { const q = lines[i]; if (r === S ? S.down : r.gone) { q.last = null; return; } const k = Math.floor(r.d / GRAIN); if (q.last === null) q.last = k - 1; for (let j = Math.max(q.last + 1, k - KEPT + 1); j <= k; j++) { const n = ((j % KEPT) + KEPT) % KEPT; q.x[n] = r.x; q.t[n] = S.time; } q.last = Math.max(q.last, k); }); }
  /** where the light of rival i crosses the road at d, metres from the middle, or null where there is none (any more) */
  function lineOf(i, d) { const q = lines[i], k = Math.floor(d / GRAIN); if (!q || q.last === null || k > q.last || k <= q.last - KEPT) return null; const n = ((k % KEPT) + KEPT) % KEPT; return S.time - q.t[n] > WALLS.life ? null : q.x[n]; }
  /** the gate in the fire: the bright half is open and fills the tank, the burning one is shut. They change over again and again, and from FIRE.hold seconds before it they stay as they are: that long you have to see it */
  function fire(dt, racing) {
    const F = S.light.fire; if (!F) return; const g = (((SCENE.fire - S.d) % LAP_LENGTH) + LAP_LENGTH) % LAP_LENGTH, through = F.ahead !== null && F.ahead < 40 && g > F.ahead + LAP_LENGTH / 2; F.ahead = g; F.t += dt;
    if (through && racing) { const bright = Math.sign(S.x) === F.side; if (bright) fill(FIRE.pays); emit({ type: 'fire', side: S.x < 0 ? -1 : 1, bright, V: S.B.V }); if (!bright && Math.abs(S.x) > FIRE.post && !(S.safe > 0)) hard.lose('gate'); }
    if (F.t >= FIRE.every && g > FIRE.hold * Math.max(1, S.B.V) && g < LAP_LENGTH - 40) { F.side = -F.side; F.t = 0; }
  }
  /** the pillars of light over the road in the hall, on one curve: close by one pays, into one costs */
  function threads(racing) {
    const from = was, list = SCENE?.threads; was = S.d; if (!list || !racing || S.down || S.d <= from || S.d - from > 20) return; const a = wrap(from), b = a + S.d - from;
    list.forEach((q, i) => { if (q.s <= a || q.s > b) return; if (!i) S.light.threads = 0; const by = Math.abs(S.x - q.x * (S.d > LAP_LENGTH ? THREADS.wide : 1)); if (S.down || by > PILLAR.near) return; if (by < PILLAR.hit && !(S.safe > 0)) { emit({ type: 'pillar', i, side: Math.sign(q.x) * 0.5, V: S.B.V }); if (S.light.hard) hard.lose('pillar'); else { S.B.V *= 1 - PILLAR.cost; S.B.kt = 0; } return; } const n = ++S.light.threads, all = i === list.length - 1 && n === list.length; fill(THREADS.pays + (all ? THREADS.all : 0)); emit({ type: 'thread', i, n, all, side: Math.sign(q.x) * 0.5 }); });
  }
  /** once a step, after everybody has moved. Returns the wake you are in, 0..1: less drag, and a tank that fills */
  function follow(dt, racing) {
    draw(); hard.cut(dt, racing); aside(dt); fire(dt, racing); threads(racing); deeds.after(dt, racing); if (racing && SCENE?.bank && !S.down) { const [a, b, side] = SCENE.bank, s = wrap(S.d); if (s > a && s < b && S.x * side > BANK.from) fill(BANK.pays * dt); } const L = S.light, V = S.B.V; let wake = 0, who = -1;
    S.rivals.forEach((r, i) => {
      const x = lineOf(i, S.d), q = lines[i]; if (x === null || S.down || r.gone) { q.side = 0; return; }
      const off = S.x - x, side = Math.sign(off); if (side && q.side && side !== q.side && V > 5) emit({ type: 'cross', idx: i, side, V }); if (side) q.side = side; // through his wall: a ripple and a tone, no more
      const g = r.d - S.d; if (g > FOLLOW.near && g < FOLLOW.far && Math.abs(off) < FOLLOW.wide && V > FOLLOW.from && r.V > 14) { const w = 1 - (0.5 * (g - FOLLOW.near)) / (FOLLOW.far - FOLLOW.near); if (w > wake) { wake = w; who = i; } }
    });
    if (!racing) { wake = 0; who = -1; } if (who >= 0 && L.follow < 0) emit({ type: 'follow', idx: who }); L.follow = who; L.flow += clamp((who >= 0 ? 1 : 0) - L.flow, -4 * dt, 3 * dt); L.burn += clamp((S.B.boosting ? 1 : 0) - L.burn, -3 * dt, 8 * dt); if (wake) fill(dt * FOLLOW.tank * wake); return wake;
  }

  // ---------------------------------------------------------------- the others
  /** somebody g metres ahead of you: you lean past each other, and a close pass pays. Whoever is passed that closely gets half of it */
  function meet(o, g, dt, racing) {
    if (o.gone) return; lean(o, g, dt); if (Math.abs(g) > PASS.again) o.passed = false; if (!racing || S.down || o.passed || Math.abs(g) > 6) return;
    const faster = S.B.V - o.V, gone = g < 0 && faster > PASS.over, came = g > 0 && -faster > PASS.over; if (!gone && !came) return; o.passed = true;
    if (Math.abs(o.x - S.x) - (o.w + S.car.w) / 2 < PASS.gap) { fill(gone ? PASS.pays : PASS.paid); if (gone) S.nearMisses++; emit({ type: 'nearmiss', side: Math.sign(o.x - S.x), by: gone ? 'YOU' : o.name, idx: S.rivals.indexOf(o) }); }
  }
  const push = (ov, dt) => Math.min(ov, 2.6 * dt), HELD = 0.5, BY = 2; // one right behind the other: he goes no faster than the one in front, and BY m/s
  function lean(o, g, dt) {
    const dx = o.x - S.x, n = dx < 0 ? -1 : 1, ov = (o.w + S.car.w) / 2 + 0.06 - Math.abs(dx); if (!dt || S.down || ov <= 0 || Math.abs(g) > (o.l + S.car.l) / 2 + 0.3) return;
    const m = push(ov, dt); o.x += n * m * 0.5; S.x -= n * m * 0.5; if (Math.abs(dx) > HELD) return; const v = S.B.V * Math.cos(S.B.phi); if (g > 0) { if (v > o.V + BY) S.B.V *= (o.V + BY) / v; } else o.V = Math.max(Math.min(o.V, Math.max(0, v) + BY), o.V - 60 * dt);
  }
  function between(a, b, dt) {
    if (a.gone || b.gone) return;
    const g = a.d - b.d, dx = a.x - b.x, ov = (a.w + b.w) / 2 + 0.06 - Math.abs(dx); if (!dt || ov <= 0 || Math.abs(g) > (a.l + b.l) / 2 + 0.3) return;
    const m = push(ov, dt) * (dx < 0 ? -1 : 1); a.x += m / 2; b.x -= m / 2; if (Math.abs(dx) > HELD) return; const [rear, lead] = g > 0 ? [b, a] : [a, b]; rear.V = Math.max(Math.min(rear.V, lead.V + BY), rear.V - 60 * dt); // he eases off, he does not stop dead
  }

  // ---------------------------------------------------------------- met a barrier square on: he breaks into points of light, and is built again where he was. S.down = seconds since. To 0.15 s they burst, to 0.6 they fall, to 1.2 the lines come back, to RIDE.build the body
  function shatter(side) { const B = S.B; S.light.last = hard.paid(); S.down = 1e-4; S.downV = S.vWas || 0; S.light.v0 = B.V; S.again = 0; S.jam = S.tryT = S.tipR = S.tipP = S.tipRv = S.tipPv = 0; emit({ type: 'shatter', side, V: S.downV, d: S.d, x: S.x, phi: B.phi, lean: B.lean }); }
  function broken(dt) {
    const B = S.B, t = (S.down += dt), L = S.light; S.tipR = S.tipP = S.tipRv = S.tipPv = 0; B.V = L.v0 * Math.max(0, 1 - t / 0.15); B.throttle = B.brake = B.lat = B.long = B.r = B.leanR = 0; B.boosting = false; B.wf = B.wr = B.V; if (t > 0.6) B.lean = B.phi = B.beta = 0; S.wrong = S.stuck = 0;
    if (L.last && t > 1.3) { L.out1 = true; S.pos = S.field; end('out'); return; } if (L.last) return; // that was his last life
    if (t < RIDE.build) return; still(RIDE.out); B.h = B.sw = B.swT = B.low = B.lose = B.kt = 0; settleAt(1.5); S.down = 0; S.safe = 1.2; emit({ type: 'rebuild' });
  }

  // ---------------------------------------------------------------- after the flag. Lost: a straight brake to rest at REST.at. Won: the throttle stays open, for that is the way out
  function after(inp, V, sensible) {
    const L = S.light; if (S.doneT <= 0.02) L.won = S.pos === 1; if (L.won) { inp.throttle = V < sensible * 1.1 ? 1 : 0; inp.brake = V > sensible * 1.15 ? 0.6 : 0; return; }
    const left = S.end + REST.at - S.d, need = (V * V) / (2 * Math.max(0.05, left)); inp.throttle = 0; inp.brake = V < 1 ? 0.45 : need > REST.stop * 0.86 || (L.stops && left > 0) ? clamp(need / REST.stop / (1 + (LIGHT.aero * V * V) / LIGHT.grip), 0, 1) : left <= 0 ? 1 : 0; L.stops ||= inp.brake > 0; if (!L.stops && V < Math.min(50, Math.sqrt(40 * Math.max(0, left)))) inp.throttle = 0.7; // somebody held him up: he still rides to where he is to stand
  }
  /** whoever is home keeps to the left of the middle: there on the right you come to rest (REST.x), and nobody may stand in your way */
  const aside = (dt) => { for (const r of S.rivals) if (r.home && r.x > REST.left && !(r.x > S.x - 1.4 && r.d > S.d - 5 && r.d - S.d < 8 + Math.max(0, S.B.V - r.V) * 1.4) /* not across your bows */) { r.x -= Math.min(r.x - REST.left, 3 * dt * clamp(r.V / 12, 0, 1)); r.tx = Math.min(r.tx, REST.left); r.vx = Math.min(r.vx, 0); } };
  /** how fast rival r may still go so that they come to rest one behind the other */
  const cap = (r) => { if (r.home && r.place === undefined) r.place = S.rivals.filter((q) => q !== r && q.home).length + (S.done ? 1 : 0); return stopsBy(r.d - S.end, r.place ?? S.rivals.filter((q) => q.home).length); };
  /** what the road itself does with the machine in this step: the leap (deeds.js), the right angles (snap.js) */
  const hands = (inp, dt, racing, help) => deeds.hands(inp, dt, racing) || snap.step(inp, dt, racing, help), moved = (dt) => { snap.moved(dt); return deeds.moved() || !!S.light.turn; };
  /** a rival in this step: true when he is not to be driven. And what a place across the road costs him */
  const away = (R, dt) => hard.away(R, dt), dear = (R, c) => hard.dear(R, c), way = (R, c) => hard.way(R ? S.rivals.indexOf(R) : 5, c), watch = (dt) => { pack.watch(dt); hard.hunt(dt, cfg().difficulty); }, hunted = (R) => hard.after(R);
  return { start, ready, field, pack, snap, hands, moved, follow, lineOf, meet, between, shatter, broken, after, cap, away, dear, way, watch, hunted };
}
