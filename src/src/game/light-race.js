// THE RULES OF THE RACE OF LIGHT inside the simulation: whose light you ride in, what a close pass is worth, how riders meet (nobody rides through anybody), breaking up and being built again, and what happens after the flag.
// sim.js asks for them only while S.light is set, and nobody else reads this file. The machine is light.js, how it rides is blade.js. No drawing in here.
// In open light a wall never touches, stops or turns anybody. In Glitch it holds, in the race of solid light it cuts (both: hard.js). What is kept here is the line each rider has drawn, your own is the last.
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
import { SCENE, LAP_LENGTH, wrap, sample, main } from './track/circuit.js';
import { setTravel } from './physics.js';

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), GRAIN = 2, KEPT = 512; // a line is kept as one place every GRAIN metres, the last KEPT of them
export function createLight({ S, emit, fill, cfg, still, settleAt, speed, end }) {
  let lines = [], was = 0; const snap = createSnap({ S, emit }), deeds = createDeeds({ S, emit, fill }), easy = () => cfg().difficulty === 'chill', mine = { manner: 'red' }, pack = createPack({ S, level: () => cfg().difficulty, best: (R, d) => speed(R?.spec || S.car, d, (prof) => snap.limits(R || mine, prof, easy())) });
  const hard = createHard({ S, emit, lineOf: (i, d) => lineOf(i, d), wipe: (i) => lines[i]?.t.fill(-99), shatter: (side) => shatter(side), edge: (d) => edge(d), grain: GRAIN });
  /** the six for this start: where the five others stand, in the shape sim.js makes its drivers from */
  const field = () => othersOf(cfg()).map((r, i) => ({ ...r, kind: 'rival', ...gridOf(i), tx: gridOf(i).x, spec: LIGHT, w: LIGHT.w, l: LIGHT.l, mass: LIGHT.mass }));
  function start(race) { for (const M of met) { M.g = null; M.how = ''; M.t = -9; } lines = [...othersOf(cfg()), null].map(() => ({ x: new Float32Array(KEPT), t: new Float32Array(KEPT).fill(-99), last: null, side: 0 })); const L = { id: race.id, me: mineOf(cfg()), others: othersOf(cfg()), follow: -1, flow: 0, burn: 0, won: false, v0: 0, fire: SCENE?.fire ? { side: 1, t: 0, ahead: null } : null, threads: 0 }; was = S.d; pack.start(); snap.start(L); deeds.start(L); const how = cfg().hard; L.glitch = how === 'glitch' ? { tight: 0 } : null; L.hard = how && !L.glitch ? {} : null; return L; }
  const ready = () => { S.light.hard = hard.start(!!S.light.hard); }; // the five are there now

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
    apart(dt, racing); draw(); hard.cut(dt, racing); aside(dt); fire(dt, racing); threads(racing); deeds.after(dt, racing); if (racing && SCENE?.bank && !S.down) { const [a, b, side] = SCENE.bank, s = wrap(S.d); if (s > a && s < b && S.x * side > BANK.from) fill(BANK.pays * dt); } const L = S.light, V = S.B.V; let wake = 0, who = -1;
    S.rivals.forEach((r, i) => {
      const x = lineOf(i, S.d), q = lines[i]; if (x === null || S.down || r.gone) { q.side = 0; return; }
      const off = S.x - x, side = Math.sign(off); if (side && q.side && side !== q.side && V > 5) emit({ type: 'cross', idx: i, side, V }); if (side) q.side = side; // through his wall: a ripple and a tone, no more
      const g = r.d - S.d; if (g > FOLLOW.near && g < FOLLOW.far && Math.abs(off) < FOLLOW.wide && V > FOLLOW.from && r.V > 14) { const w = 1 - (0.5 * (g - FOLLOW.near)) / (FOLLOW.far - FOLLOW.near); if (w > wake) { wake = w; who = i; } }
    });
    if (!racing) { wake = 0; who = -1; } if (who >= 0 && L.follow < 0) emit({ type: 'follow', idx: who }); L.follow = who; L.flow += clamp((who >= 0 ? 1 : 0) - L.flow, -4 * dt, 3 * dt); L.burn += clamp((S.B.boosting ? 1 : 0) - L.burn, -3 * dt, 8 * dt); if (wake) fill(dt * FOLLOW.tank * wake); return wake;
  }

  // ---------------------------------------------------------------- the others
  /** somebody g metres ahead of you: a close pass pays. Whoever is passed that closely gets half of it */
  function meet(o, g, dt, racing) {
    if (o.gone) return; if (Math.abs(g) > PASS.again) o.passed = false; if (!racing || S.down || o.passed || Math.abs(g) > 6) return;
    const faster = S.B.V - o.V, gone = g < 0 && faster > PASS.over, came = g > 0 && -faster > PASS.over; if (!gone && !came) return; o.passed = true;
    if (Math.abs(o.x - S.x) - (o.w + S.car.w) / 2 < PASS.gap) { fill(gone ? PASS.pays : PASS.paid); if (gone) S.nearMisses++; emit({ type: 'nearmiss', side: Math.sign(o.x - S.x), by: gone ? 'YOU' : o.name, idx: S.rivals.indexOf(o) }); }
  }
  // ---------------------------------------------------------------- two machines are two solid things. Nobody rides through anybody, in either light
  // Met from behind, the one behind is stopped at his tail, gives him most of what he was faster by, and looks for a way round. Met from the side, both are moved apart at once and the blow goes on sideways: you can press
  // somebody to the barrier, and be pressed there. Only a corner clipped is let slide past. It costs nobody a life and nobody breaks: what it costs is speed and the line you were on.
  const met = Array.from({ length: 36 }, () => ({ g: null, x: 0, how: '', t: -9 })), SIDE = 0.08, AWAY = { clip: 0.3, round: 2.6, apart: 23, back: 0.62, blow: 2.2, again: 0.35, shove: 1.5, thrown: 7, soft: 5, his: 0.3, file: 0.9 }, Q = {};
  const edge = (d) => { sample(main, wrap(d), Q); return [-(Q.bl - 0.62), Q.br - 0.62]; }, fast = (o) => (o === S ? S.B.V * Math.cos(S.B.phi) : o.V), across = (o) => (o === S ? S.B.V * Math.sin(S.B.phi) : o.vx || 0);
  const go = (o, v, x) => { if (o === S) { const V = S.B.V; if (V > 1) setTravel(S.B, Math.max(0.5, v), x); } else { o.V = Math.max(0, v); if (!o.turn) o.vx = x; /* in a right angle his nose belongs to the corner: he is moved aside, not turned */ } };
  /** a rival in a right angle goes by the lines of that corner (snap.js, rival): what moves him has to be told there, or the next step puts him back. f, a = metres along the road and across it */
  const told = (o, f, a) => { const T = o.turn; if (!T) return; const h = sample(main, wrap(o.d), Q).h, X = Math.sin(h) * f + Math.cos(h) * a, Z = -Math.cos(h) * f + Math.sin(h) * a; T.t += X * T.c.fa[0] + Z * T.c.fa[1]; T.e += X * T.c.out[0] + Z * T.c.out[1]; };
  /** o goes w metres aside, as far as there is road. Returns what he could not go */
  const shift = (o, w) => { const [l, r] = edge(o.d), to = clamp(o.x + w, Math.min(l, o.x), Math.max(r, o.x)), by = to - o.x; o.x = to; if (o !== S) { o.tx = clamp(o.tx + by, l, r); told(o, 0, by); } return w - by; };
  function two(a, b, M, dt, racing) { // b is ahead of a or beside him, or the other way round
    const la = a === S ? S.car : a, lb = b === S ? S.car : b, L = (la.l + lb.l) / 2, W = (la.w + lb.w) / 2 + SIDE, g = b.d - a.d, dx = b.x - a.x, og = L - Math.abs(g), ox = W - Math.abs(dx), was = M.g, wasX = M.x; M.g = g; M.x = dx;
    if (a.turn && b.turn && !S.light.glitch && og > -AWAY.file) { const w = Math.min(og + AWAY.file, AWAY.soft * dt) / 2, s = g < 0 ? -1 : 1; a.d -= s * w; b.d += s * w; told(a, -s * w, 0); told(b, s * w, 0); } // two of the others come to a right angle side by side: they ease into single file before it, for in it their lines cross
    if (og <= 0 || ox <= 0) { M.how = ''; return; }
    if (!M.how) M.how = was !== null && Math.abs(was) >= L - 0.02 && Math.abs(wasX) < W - 0.02 ? 'rear' : was !== null && Math.abs(wasX) >= W - 0.02 ? 'side' : og < ox * 1.5 ? 'rear' : 'side';
    if (M.how === 'rear' && ox < W * AWAY.clip) M.how = 'side';
    const n = dx < 0 ? -1 : 1, mine = a === S || b === S; let blow = 0;
    if (M.how === 'rear') {
      const [back, lead] = g > 0 ? [a, b] : [b, a], u = fast(back) - fast(lead); if (u > 0) { blow = u; const j = u * AWAY.back; go(back, fast(back) - j, across(back)); go(lead, fast(lead) + j, across(lead)); }
      const w = Math.min(og, Math.max(0.12, (AWAY.apart + Math.max(0, u)) * dt)); back.d -= w * 0.7; lead.d += w * 0.3; told(back, -w * 0.7, 0); told(lead, w * 0.3, 0);
      if (back !== S && racing) { const s = back.x < lead.x ? -1 : 1, [l, r] = edge(back.d), free = s < 0 ? back.x - l : r - back.x; shift(back, (free > W - Math.abs(dx) ? s : -s) * AWAY.round * dt); } // he does not sit there: round him on the side he is on, if there is room
    } else {
      const c = (across(a) - across(b)) * n, w = Math.min(ox, (!mine && !S.light.glitch && (a.turn || b.turn) ? AWAY.soft + 20 * Math.max(0, ox - 0.05) : AWAY.apart + Math.max(0, c)) * dt); /* two of the others in a right angle ease apart, so that it stays one clean line */ const his = mine && (a.turn || b.turn) ? AWAY.his : 0.5, k = a === S ? 1 - his : b === S ? his : 0.5; /* one of them in a right angle gives less of it than you: there he keeps to his line */ let left = shift(a, -n * w * k); left = shift(b, n * w * (1 - k) - left); if (left) shift(a, left);
      if (c > 0) { blow = c; const j = c * AWAY.back, give = (o) => Math.min(j, o === S ? AWAY.shove : AWAY.thrown); go(a, fast(a), across(a) - n * give(a)); go(b, fast(b), across(b) + n * give(b)); }
    }
    M.g = b.d - a.d; M.x = b.x - a.x; if (!mine) return; const o = a === S ? b : a, side = Math.sign(o.x - S.x) || 1, gap = o.d - S.d, rear = M.how === 'rear';
    S.rubs = { t: S.time, ds: rear ? Math.sign(gap) * S.car.l / 2 : clamp(gap / 2, -1, 1), x: rear ? (o.x - S.x) / 2 : side * S.car.w / 2, v: Math.min(28, 6 + 1.5 * blow + 0.4 * Math.abs(S.B.V - o.V)), mat: 'car' };
    if (blow > AWAY.blow && S.time - M.t > AWAY.again) { M.t = S.time; emit({ type: 'clash', idx: S.rivals.indexOf(o), side, rear, ahead: gap > 0, k: clamp(blow / 14, 0.15, 1), u: blow }); }
  }
  /** once a step, before the lines are drawn: nobody is left standing in anybody. Three times, for whoever is pushed from one into the next */
  function apart(dt, racing) {
    if (!dt || S.count > 0) return; const R = S.rivals, all = R.length; for (let k = 0; k < 3; k++) for (let i = 0; i <= all; i++) { const b = i === all ? S : R[i], off = i === all ? !!S.down : !!b.gone; for (let j = 0; j < i; j++) { const M = met[i * 6 + j]; if (off || R[j].gone) { M.g = null; M.how = ''; continue; } two(R[j], b, M, k ? 0.5 * dt : dt, racing); } }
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
  const away = (R, dt) => hard.away(R, dt), dear = (R, c) => hard.dear(R, c), way = (R, c) => hard.way(R ? S.rivals.indexOf(R) : 5, c), watch = (dt) => { pack.watch(dt); hard.hunt(dt, cfg().difficulty); }, hunted = (R) => hard.after(R), room = (R) => hard.room(R);
  return { start, ready, field, pack, snap, hands, moved, follow, lineOf, meet, shatter, broken, after, cap, away, dear, way, watch, hunted, room };
}
