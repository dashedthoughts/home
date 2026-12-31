// REDLINE police: how wanted you are, who comes, how they drive, and how you get away. Pure logic, no rendering.
//
// Every police car runs through stepBody, the same two-axle car you drive, with a pair of hands made of maths. It has the same tyres, the
// same walls and the same gearbox. It can lock up, run wide, spin, and be spun. Two things are not physics, and both are small and fixed:
//   TOW   a car more than 100 m behind gets a slipstream it did not earn: 0.3 of a full one, about 3 percent of top speed. Never more.
//   CALL  new cars only join where you cannot see them: round a bend, under a roof, or further off than HIDE metres.
//
// Read by the HUD and the renderer (all on S): heat 0..5, heatBar 0..1 to the next, seen, cooldown 0..1, hiding, bust 0..1, bounty, bestChase,
// cops[] (every car, with role, job, pi, bs, d, x, B), strips[] (spikes), closure (the road block ahead), heli, radio, flat, slow, takedowns.
import * as TRACK from './track/circuit.js';
import { onKerb } from './track/kerbs.js';
import { stepBody, freshBody, gripAt, stopAt, gearTop, wheelFor, setTravel, nudge } from './physics.js';
import { box, boxOf, boxBack, bodyBox, bodyBack, strike, wall, shaken, scrape, skid, jar, edgeSlope, way, FACE, GRAB } from './hits.js';
import { paintFor } from './config.js';
import { RADIO, CAPTAIN, colourWord, placeWord, speak } from './radio.js';

const maybe = (name) => TRACK[name];               // things only some maps have
const { sample, wrap, lineAt, districtAt, inTunnel, curvature } = TRACK;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), PI = Math.PI;
const wrapA = (a) => (a > PI ? a - 2 * PI : a < -PI ? a + 2 * PI : a);

export const TOW = 0.3, HIDE = 640;
/** how many cars of each kind the renderer keeps ready. Nobody is called past this, so there is never a car on the road that you cannot see */
export const DRAWN = { patrol: 8, swift: 7, heavy: 5, elite: 5 };
// ---------------------------------------------------------------- the cars. Same meanings as CARS in config.js
// in the same arcade class as yours: a V6 saloon, a fast coupe, a van full of people, and the best the prefecture could buy
const BASE = { grip: 10, brake: 11, tc: 1.6, turn: 1, charge: 1, tough: 1, wb: 2.75, front: 0.53, shift: 0.17, turnInertia: 2, lock: 0.62, gripF: 1, gripR: 1.12, barF: 0.1, barR: 0.08, peakF: 0.13, peakR: 0.1, fallF: 1.45, fallR: 1.2, rwd: 0.55, power: 0.92, bias: 0.64, counter: 0.95, caster: 0.4, calm: 1.6, fin: 5, wide: 0.36, soft: 0.06 };
export const UNITS = {
  patrol: { ...BASE, name: 'police patrol', shape: 'patrol', top: 92, kw: 640, grip: 15.4, aero: 0.0006, brake: 17, bite: 0.72, mass: 1.75, w: 1.8, l: 4.9, wb: 2.85, soft: 0.085, hp: 1, skill: 0.72, pace: 0.86, pay: 500 },
  swift: { ...BASE, name: 'police swift', shape: 'swift', top: 106, kw: 900, grip: 16.8, aero: 0.0008, brake: 18.6, bite: 0.66, mass: 1.65, w: 1.9, l: 4.71, wb: 2.78, hp: 1.15, skill: 0.86, pace: 0.955, pay: 1000 },
  heavy: { ...BASE, name: 'police heavy', shape: 'heavy', top: 80, kw: 1050, grip: 13.6, aero: 0.0004, brake: 15.4, bite: 0.76, mass: 3.4, w: 1.98, l: 4.925, wb: 2.85, turnInertia: 2.8, soft: 0.1, hp: 2.8, skill: 0.7, pace: 0.85, pay: 1800 },
  elite: { ...BASE, name: 'police elite', shape: 'elite', top: 114, kw: 1100, grip: 17.6, aero: 0.001, brake: 19.6, bite: 0.62, mass: 1.6, w: 1.92, l: 4.77, wb: 2.87, hp: 1.7, skill: 0.98, pace: 0.99, pay: 3000 },
};
// ---------------------------------------------------------------- the levels
// squad = who should be after you · every = seconds between calls · boxes, pits, brakes = how often they try it, per second near you · trap = share of new
// cars that wait ahead · block = seconds between road blocks · rolling = cars in a moving block · still = a closed road with spikes and a gap · heli
// see = how far they see · cool = seconds out of sight to be free · pull = seconds boxed in and stopped before you are caught
export const LEVELS = [
  null,
  { squad: ['patrol', 'patrol'], every: 7, boxes: 0, pits: 0, brakes: 0, trap: 0.8, block: 0, see: 150, cool: 14, pull: 5.5 },
  { squad: ['patrol', 'patrol'], every: 5, boxes: 0.5, pits: 0, brakes: 0.12, trap: 0.7, block: 0, see: 175, cool: 18, pull: 4.6 },
  { squad: ['swift', 'swift', 'swift', 'patrol'], every: 5, boxes: 0.8, pits: 0.42, brakes: 0.26, trap: 0.55, block: 21, rolling: 3, see: 184, cool: 20, pull: 3.6 },
  { squad: ['swift', 'swift', 'swift', 'swift'], every: 5, boxes: 0.8, pits: 0.42, brakes: 0.26, trap: 0.5, block: 27, rolling: 3, still: 0.7, heli: true, see: 190, cool: 21, pull: 3.1 },
  { squad: ['elite', 'elite', 'swift', 'swift'], every: 3.5, boxes: 0.8, pits: 0.4, brakes: 0.28, trap: 0.55, block: 22, rolling: 4, still: 0.75, heli: true, see: 230, cool: 26, pull: 2.7 },
];
const NEED = [1, 1.15, 1.5, 2.2, 2.7, 1];       // what the bar holds at each level
const START = { patrol: 14, swift: 18, heavy: 13, elite: 20 }; // how smartly each kind gets away from the roadside (metres, as V * V / this)
const VIEW = [125, 260, 2.8];                 // a closed road is seen from at least so many metres back, at most so many, and between them for so many seconds at your speed
const GAP = 5.2;                               // the honest gap in a closed road, wall to bumper
const PASS = 4.4;                              // and in a moving one, all the time it is moving
const NAMES = { patrol: ['Unit 12', 'Unit 31', 'Unit 44', 'Unit 7'], swift: ['Swift 2', 'Swift 5', 'Swift 9'], heavy: ['Anvil 1', 'Anvil 2'], elite: [CAPTAIN, 'Heron 2'] };

/** what stands beside this bit of road: how many metres past the kerb you can see across it */
const FAR = { street: 4, plaza: 22, rail: 34, lot: 26, tunnel: 2.5, lantern: 4, docks: 14 };
const openAt = (id) => { const D = TRACK.DISTRICTS[id]; return FAR[D && D.wall] ?? FAR[id] ?? 34; };
/** places to hide: the shortcuts, the parking area, and under every bridge. A map can name its own as HIDES */
export function hidesOf() {
  const own = maybe('HIDES'); if (own) return own;
  const out = [], { main, branches, TUNNELS } = TRACK, scene = maybe('SCENE');
  branches.forEach((b, i) => { for (const u of [0.3, 0.72]) { const s = b.path.L * u; out.push({ pi: i + 1, s, d: b.s0 + (b.s1 - b.s0) * u, x: b.w - 1.5, r: 13, kind: 'alley', name: b.name }); } });
  if (scene && scene.rail) out.push({ pi: 0, s: scene.rail.s, d: scene.rail.s, x: main.WR[Math.round(scene.rail.s / main.ds)] - 1.5, r: 9, kind: 'bridge', name: 'UNDER THE LINE' });
  let from = -1; for (let i = 0; i <= main.n; i++) { const on = main.D[i] === 'lot' || main.D[i] === 'docks'; if (on && from < 0) from = i; if ((!on || i === main.n) && from >= 0) { for (const u of i - from > 160 ? [0.28, 0.7] : [0.5]) { const k = Math.round(from + (i - from) * u); out.push({ pi: 0, s: k * main.ds, d: k * main.ds, x: -(main.WL[k] - 1.5), r: 12, kind: 'lot', name: TRACK.DISTRICTS[main.D[k]].name }); } from = -1; } }
  for (const [a, b] of TUNNELS) { const s = (a + b) / 2; out.push({ pi: 0, s, d: s, x: TRACK.lookup(main, main.WR, s) - 1.5, r: 12, kind: 'roof', name: (TRACK.DISTRICTS[districtAt(main, s)] || TRACK.DISTRICTS.tunnel).name }); }
  return out;
}

const A = {}, B2 = {}, P = {}, W = {};
/** can somebody at one place see somebody at the other? Follows the road: a bend with buildings beside it hides you, open expressway does not */
export function sight(pa, sa, xa, pb, sb, xb) {
  const { paths, main } = TRACK, p = paths[pa], L = TRACK.LAP_LENGTH;
  if (pa !== pb) { sample(p, sa, A); sample(paths[pb], sb, B2); return Math.hypot(A.x + Math.cos(A.h) * xa - B2.x - Math.cos(B2.h) * xb, A.z + Math.sin(A.h) * xa - B2.z - Math.sin(B2.h) * xb) < 26; }
  let gap = sb - sa; if (!pa) { gap = ((gap % L) + L * 1.5) % L - L / 2; }
  const n = Math.min(24, Math.ceil(Math.abs(gap) / 15));
  if (!pa && Math.abs(gap) > 40 && inTunnel(0, sa) !== inTunnel(0, sa + gap)) return false;
  sample(p, sa, A); const ax = A.x + Math.cos(A.h) * xa, az = A.z + Math.sin(A.h) * xa; sample(p, sa + gap, B2); const bx = B2.x + Math.cos(B2.h) * xb, bz = B2.z + Math.sin(B2.h) * xb;
  for (let i = 1; i < n; i++) {
    const u = i / n, s = sa + gap * u; sample(p, s, W); const x = ax + (bx - ax) * u - W.x, z = az + (bz - az) * u - W.z, off = Math.abs(x * Math.cos(W.h) + z * Math.sin(W.h));
    if (off > W.wl + (pa ? 3 : openAt(districtAt(main, s)))) return false;
  }
  return true;
}

export function createPolice(ctx) {
  const specOf = ctx.unit || ((role) => UNITS[role]); // on real figures they are scaled with you (real.js)
  const { S, input, emit, rnd, contact, profile, lineSpeed, fill } = ctx;
  const ev = {}, inp = { steer: 0, throttle: 0, brake: 0, hand: false, boost: false }, env = { grip: 1, brake: 1, k: 0, x: 0, cam: 0, slope: 0, wet: false, kerb: false, draft: 0, boost: 0, canBoost: false, assist: 0, help: 0, top: 1, locked: false };
  let hides = null, onMap = null, H = {};
  const lvl = () => LEVELS[clamp(S.heat, 1, 5)];
  const cap = () => { const h = Math.min(TRACK.map.HEAT ?? 5, ctx.rules().heat ?? 5); // a map may say how many it has room for
    return S.mode === 'race' && ctx.cfg().difficulty === 'chill' ? Math.min(2, h) : h; }; // a first race is not for losing to the police
  const worn = () => (S.mode === 'roam' && S.heat > 2 ? clamp(((H.top || 0) - 45 - 10 * S.heat) / 60, 0, 1) : 0); // free drive: hold out against the big levels and they wear down. 0 fresh, 1 = at the end of their night
  const mild = () => S.mode === 'race' && ctx.cfg().difficulty !== 'redline'; // in a race the police cost you places. Only on hard are they out to end it
  const hands = () => ({ chill: 0.9, street: 1, redline: 1.05 }[ctx.cfg().difficulty] || 1);
  const pick = (a) => a[(rnd() * a.length) | 0];
  const place = (u) => (u.pi ? u.bs : wrap(u.d));
  const together = (u) => u.pi === S.pi;
  /** how far ahead of you it is, along the road you are both on */
  const lead = (u) => (S.pi && u.pi === S.pi ? u.bs - S.bs : u.d - S.d);
  const idle = (u) => u.job === 'parked' || u.job === 'shoved' || u.job === 'wait';
  /** could you be looking at it? Anything that has to vanish waits until you are not */
  const inView = (u) => { const g = lead(u); return g > -130 && g < HIDE && (g < 60 && g > -25 || sight(S.pi, S.pi ? S.bs : S.d, S.x, u.pi, place(u), u.x)); };

  function reset() {
    Object.assign(S, { heat: 0, heatBar: 0, seen: false, unseen: 0, cooldown: 0, hiding: null, bust: 0, bounty: 0, bank: ctx.rules().laps ? 0 : S.bank || 0, bestChase: ctx.rules().laps ? null : S.bestChase || null, /* a race counts its own; free drive counts the evening */ cops: [], strips: [], closure: null, heli: null, radio: null, flat: 0, slow: 0, takedowns: 0, chase: 0, lost: 0, escaped: 0, nick: 0, beat: null, tail: 0 });
    H = { id: 1, call: 2, blockT: 14, plan: 0, scan: 0, talk: 0, talkP: 0, queue: null, lock: 0, cd: S.chaseCd || 0, near: 0, hits: S.hits, seenBy: '', shove: 0, learn: new Map(), beatT: 12, spree: 0, peak: 0, known: 0, names: {}, push: 1, slow: 0 };
    onMap = TRACK.main; hides = hidesOf();
  }

  // ---------------------------------------------------------------- words
  const about = () => { const c = ctx.cfg(), L = paintFor(c), D = TRACK.DISTRICTS[S.district] || {}; return { car: S.car.bike ? 'motorbike' : (S.car.kind || 'car').toLowerCase(), colour: colourWord(L.seen), place: placeWord(D.name) }; };
  /** p = how much it matters. A line that matters more cuts in; one that matters less is dropped, not saved up */
  function say(kind, who = 'Control', p = 1) {
    if (!RADIO[kind] || ctx.quiet?.()) return;
    if (H.talk > 0 && p <= H.talkP) return;
    if (p < 3 && S.time - (H[`last_${kind}`] ?? -99) < 14) return;
    H[`last_${kind}`] = S.time;
    let i = (rnd() * RADIO[kind].length) | 0; if (H[`i_${kind}`] === i) i = (i + 1) % RADIO[kind].length; H[`i_${kind}`] = i; // never the same line twice running
    const text = speak(RADIO[kind][i], about()), t = 1.5 + text.length * 0.042;
    S.radio = { who, text, t, id: H.id++ }; H.talk = t; H.talkP = p;
    emit({ type: 'radio', who, text, dur: t });
  }

  // ---------------------------------------------------------------- heat
  function raise(v) {
    if (mild()) v *= 0.55;
    if (S.over || S.done || S.nick > 0 || (!S.heat && S.chaseCd > 0)) return; // the quiet after a chase is quiet
    if (ctx.rules().laps) v *= 0.7;                                         // a race is short: it climbs more slowly there
    if (H.lock) return;
    S.heatBar += v / NEED[S.heat];
    while (S.heatBar >= 1) {
      if (S.heat >= cap()) { S.heatBar = 1; return; }
      if (S.heat === 0) { S.heatBar = 0; start('called'); return; }
      S.heatBar -= 1; level(S.heat + 1);
    }
  }
  function level(n) {
    S.heat = n; H.peak = Math.max(H.peak, n); H.call = Math.min(H.call, 1.5); H.blockT = Math.min(H.blockT, 9); fill(0.15);
    emit({ type: 'heat', level: n }); if (n > 1) say(`level${n}`, n === 5 ? CAPTAIN : 'Control', 4);
    if (n > 2) for (const u of S.cops) if (u.role === 'patrol' && S.cops.filter((c) => c.role === 'patrol' && !c.leave).length > 1) { u.leave = true; break; } // the slow ones make room
  }
  function start(how, from = null) {
    if (S.heat) return;
    // they remember the car: every getaway makes the next chase start one level up, and quiet driving lets them forget (a level a minute and a half)
    const n = clamp(Math.floor(H.known) + 1, 1, cap()); S.heat = n; S.heatBar = 0; S.chase = 0.001; S.bounty = 0; S.takedowns = 0; S.unseen = 0; S.cooldown = 0; S.seen = true; S.bust = 0; H.peak = n; H.call = 0.5; H.blockT = 12; H.slow = 0;
    if (from?.u) wake(from.u, from.job || 'tail'); else if (from) add('patrol', { d: from.d, x: from.x, V: from.V || 0, phi: from.phi || 0, pi: 0, job: from.job || 'tail' });
    H.fresh = 18; // it takes them a moment to find a car they have only heard about
    // whoever is parked by the road further on heard that too
    for (const u of S.posts.slice()) { const g = u.d - S.d; if (g > -60 && g < 650) wake(u, 'trap', false); } posts();
    emit({ type: 'police', level: n }); say(n > 1 ? `level${n}` : how, n === 5 ? CAPTAIN : 'Control', 4);
  }
  /** the patrol cars asleep at the roadside. Each is a car like any other: solid, and it can be shoved. Pass one flat out, or hit it, and that very car comes after you */
  function wake(u, job, lights = true) { if (S.cops.includes(u) || !room('patrol')) return; S.posts = S.posts.filter((q) => q !== u); u.job = job; u.lights = lights; u.planT = 0; S.cops.push(u); }
  function posts() {
    const live = ctx.awake(); if (!live) { S.posts.length = 0; return; }
    if (S.posts.length) S.posts = S.posts.filter((u) => { const g = u.d - S.d; return g > -130 && g < 760; });
    if (S.heat || (H.postT = (H.postT ?? 0) - 1) > 0) return; H.postT = 20; const fresh = !H.posted; H.posted = true;
    TRACK.POLICE_POSTS.forEach((p, i) => {
      const g = wrap(p.s - S.d); if (ctx.taken?.(S.d + g)) return; if (S.route && (S.d + g < S.from + 400 || S.d + g > S.end - 200)) return; if (g > 700 || (!fresh && g < 345) || S.posts.some((u) => u.post === i) || S.cops.some((u) => u.role === 'patrol' && Math.abs(u.d - S.d - g) < 30)) return;
      sample(TRACK.main, p.s, W); S.posts.push(unit('patrol', { d: S.d + g, x: p.x * ((p.x < 0 ? W.bl : W.br) - 1.35), phi: p.turned ? PI : 0, job: 'parked', lights: false, post: i }));
    });
  }
  /** one more car of this kind: is there one left to draw? If not, the furthest wreck or empty car that is out of your sight makes way */
  function room(role) {
    const same = S.cops.filter((c) => c.role === role); if (same.length < DRAWN[role]) return true; let far = null;
    for (const c of same) if ((c.out || c.leave || (idle(c) && c.closure !== S.closure)) && !inView(c) && (!far || Math.abs(lead(c)) > Math.abs(lead(far)))) far = c;
    if (!far) return false; S.cops = S.cops.filter((c) => c !== far); return true;
  }
  /** null when every car of this kind is already out */
  function add(role, o) { if (!room(role)) return null; const u = unit(role, o); S.cops.push(u); return u; }
  function unit(role, o) {
    const spec = specOf(role), B = freshBody(spec), pool = NAMES[role], n = (H.names[role] = (H.names[role] || 0) + 1) - 1;
    let name = pool[n % pool.length]; if (role === 'elite') name = S.cops.some((c) => c.name === CAPTAIN) ? pool[1] : pool[0];
    B.V = o.V || 0; if (B.V > 5) while (B.gear < 6 && B.V > gearTop(spec, B.gear) * 0.9) B.gear++;
    B.phi = o.phi || 0;
    const u = { id: H.id++, kind: 'cop', role, name, car: spec, B, pi: 0, bs: 0, d: 0, x: 0, V: 0, vx: 0, V0: 0, vx0: 0, yaw: 0, yawR: 0, beta: 0, roll: 0, brake: false, hit: 0, w: spec.w, l: spec.l, W: spec.w, Ln: spec.l, mass: spec.mass, hp: spec.hp, job: 'tail', jobT: 0, side: 1, tx: o.x || 0, dir: 1, out: 0, outT: 0, oops: 0, stuck: 0, back: 0, fwd: 0, tries: 0, age: 0, touched: -9, lights: true, leave: false, wob: rnd() * 6, take: 0, aimV: 0, boost: role === 'elite' ? 0.6 : 0, ...o };
    show(u); return u;
  }

  // ---------------------------------------------------------------- one car: read the road, hold the wheel, stay between the walls
  /** what everybody else reads: speed along and across, and how wide and long it is the way it is standing */
  function show(u) {
    const B = u.B, h = B.phi + B.beta, c = Math.abs(Math.cos(h)), s = Math.abs(Math.sin(h));
    u.V = u.V0 = B.V * Math.cos(B.phi); u.vx = u.vx0 = B.V * Math.sin(B.phi); u.beta = B.beta; u.roll = B.roll; u.head = h;
    u.w = u.W * c + u.Ln * s * 0.92; u.l = u.Ln * c + u.W * s;
  }
  /** somebody knocked it since last time */
  function take(u) {
    const B = u.B; if (u.V !== u.V0 || u.vx !== u.vx0) { const dv = Math.hypot(u.V - u.V0, u.vx - u.vx0); setTravel(B, u.V, u.vx); if (u.job === 'parked' && dv > 2) u.job = u.role === 'heavy' ? 'tail' : 'shoved'; }
    if (u.yawR) { nudge(B, clamp(u.yawR, -6, 6)); u.yawR = 0; }
  }
  /** the fastest this car can go here */
  function limit(u) {
    const s = place(u), V = Math.abs(u.B.V), pace = u.car.pace * hands() * (u.oops > 0 ? 1.16 : 1);
    if (u.dir < 0) return 30;
    if (u.pi) { let v = 70; const p = TRACK.paths[u.pi]; for (let g = 0; g < 80; g += 8) { const c = Math.sqrt((u.car.grip * 1.15) / Math.max(Math.abs(curvature(p, s + g)), 1e-4)); v = Math.min(v, Math.sqrt(c * c + 2 * 17 * g)); } return v * pace; }
    const off = Math.abs(u.x - lineAt(s)), prof = profile(u.car);
    let v = Math.min(lineSpeed(prof, u.d + V * 0.05), lineSpeed(prof, u.d + V * 0.2)) * pace * (1 - Math.min(0.09, off * 0.012) * Math.min(1, Math.abs(W.k) * 60));
    if (S.wetNow && !inTunnel(0, s)) v *= 0.93;
    if (u.take) { const b = TRACK.ways[u.take - 1], g = b.s0 - s; v = Math.min(v, Math.sqrt(30 * 30 + 2 * 16 * Math.max(0, g))); }
    return v;
  }
  function drive(u, dt) {
    const B = u.B, p = TRACK.paths[u.pi], s = place(u), V = Math.max(1, Math.abs(B.V)), dir = u.dir;
    const q = dir > 0 ? wrapA(B.phi) : wrapA(PI - B.phi), head = dir > 0 ? wrapA(B.phi + B.beta) : wrapA(PI - B.phi - B.beta);
    inp.hand = false; inp.boost = false;
    if (u.job === 'parked') { inp.steer = 0; inp.throttle = 0; inp.brake = 1; return; }
    if (u.out) { inp.steer = 0; inp.throttle = 0; inp.brake = u.outT > 0.7 ? 0.8 : 0.1; return; } // a wreck rolls to a stop, it does not back away, and nobody has their foot down hard in it: it can be pushed aside
    // you stopped and it went past: it backs up to you, looking over its shoulder
    if (u.fwd > 0) { u.fwd -= dt; inp.throttle = V < 7 ? 0.6 : 0; inp.brake = 0; inp.steer = clamp(-dir * head * 3, -1, 1); return; } // backed into something: a little way forward, straightening up, and then it tries again
    if (u.rev) { const want = clamp((u.x - u.tx) * 0.1, -0.35, 0.35), fast = B.V < -Math.min(11, 1.5 + (lead(u) - 6) * 0.7); inp.throttle = fast ? 0.6 : 0; inp.brake = fast ? 0 : 1; inp.steer = clamp((head - want) * 2.4, -1, 1); u.stuck = Math.abs(B.V) < 0.6 ? u.stuck + dt : 0; if (u.stuck > 0.9) { u.stuck = 0; u.fwd = 1.1; } return; }
    // nose in a wall: back out like anybody would, wheel over, then go again
    if (u.back > 0) { u.back -= dt; inp.throttle = 0; inp.brake = 1; inp.steer = clamp(dir * head * 3, -1, 1); return; }
    u.stuck = V < 1.6 && u.aimV > 6 ? u.stuck + dt : Math.max(0, u.stuck - dt * 2);
    if (u.stuck > 0.9) { u.stuck = 0; u.back = 1.1; u.tries++; if (u.tries > 5) u.leave = true; }
    let ov = Math.abs(B.V) - u.aimV;
    if (Math.abs(head) > 1.15) { inp.steer = -Math.sign(head) * dir; inp.throttle = V < 8 ? 0.7 : 0.1; inp.brake = V > 12 ? 0.8 : 0; return; }
    const hard = u.job === 'pit' && u.strike > 0, near = u.close ? 1 : 0;
    const lat = clamp((u.tx - u.x) * (0.05 + 0.03 * near + (V < 20 ? 0.05 : 0)), -0.32 - 0.1 * near, 0.32 + 0.1 * near) + (hard ? 0.16 * u.side : 0);
    const ahead = curvature(p, s + dir * V * 0.12) * dir, soon = q + dir * (B.lat / Math.max(8, V) - P.k * V * dir) * 0.06;
    env.grip = u.eg; const f = dir * ((ahead * V * V + (lat - soon) * V * 4) / gripAt(u.car, V, env)), slip = Math.sign(B.beta) * Math.max(0, Math.abs(B.beta) - 0.1);
    inp.steer = clamp(wheelFor(u.car, clamp(f, -1.2, 1.2)) - slip * 2, -1, 1);
    inp.brake = u.slam > 0 ? 1 : clamp(ov * 0.35 - 0.1, 0, 1) * (1 - 0.45 * Math.abs(inp.steer));
    if (u.aimV < 0.5 && V < 3) inp.brake = 0.45;                                                        // stopped means stopped, not reversing
    inp.throttle = inp.brake > 0.1 ? 0 : clamp(0.7 - ov * 0.5, 0, 1) * (Math.abs(B.beta) > 0.2 ? 0.6 : 1);
    inp.boost = u.boost > 0.1 && ov < -6 && Math.abs(ahead) < 0.004 && lead(u) < -25;
  }
  /** the same walls you have, and the same price */
  function fence(u, dt = 0) {
    take(u); const B = u.B; if (dt) { sample(TRACK.paths[u.pi], place(u), P); u.scrape = 0; } u.pin = 0; const E = dt ? P : sample(TRACK.paths[u.pi], place(u), W), R = E.wr + (E.gr || 0) + FACE, L = E.wl + (E.gl || 0) + FACE, side = u.x > (R - L) / 2 ? 1 : -1, b = bodyBox(B, bA, place(u), u.x, u.Ln, u.W), vs = b.vs, vx = b.vx, sa = b.s, into = wall(b, side, side > 0 ? R : L, edgeSlope(u.pi, place(u), side), GRAB.stone);
    if (into === null) { if (dt && u.job !== 'parked') scrape(B, dt); return false; }
    if (!u.out) b.r = B.r + (b.r - B.r) * 0.5; /* they are trained for this */ u.x = b.x; u.pin = u.scrape = side; bodyBack(B, b); shaken(B, side, into); const dv = Math.hypot(b.vs - vs, b.vx - vx); if (dv > 3) { jar(u, b.h, b.vs - vs, b.vx - vx, b.m); u.daze = Math.max(u.daze || 0, clamp((dv - 3) * 0.05, 0, u.pi ? 0.35 : 0.7)); } if (dt) { scrape(B, dt); const h = wrapA((u.dir > 0 ? 0 : PI) - B.phi - B.beta); if (!u.out && u.job !== 'parked' && u.aimV > 6 && Math.abs(B.V) < 2.5 && Math.abs(h) > 0.2) B.phi = wrapA(B.phi + Math.sign(h) * 2.2 * dt); } show(u); // nose in a wall: round it comes
    if (dv > 4 && S.time - (u.wallT || -9) > 0.3) { const sev = clamp(dv / 20, 0, 1); u.wallT = S.time; emit({ type: 'unit-wall', id: u.id, sev, side, ds: way.cs, x: b.x + way.cx, s: sa, pi: u.pi, ns: way.ns, nx: way.nx, slip: way.slip, mat: 'stone' }); hurt(u, dv > 7 ? (dv - 7) * 0.05 : 0, sev, 'wall'); }
    return true;
  }
  function roll(u, dt) {
    const B = u.B, p = TRACK.paths[u.pi]; sample(p, place(u), P);
    if (u.job === 'parked' && Math.abs(B.V) < 0.05) { B.V = 0; return; }
    const wet = S.wetNow && !inTunnel(u.pi, place(u)), W8 = ctx.weather();
    if (u.daze > 0) u.daze -= dt;
    env.grip = u.eg = (u.daze > 0 ? 0.5 : 1) * (wet ? W8.grip : 1) * (u.pi && !TRACK.ways[u.pi - 1].link ? 1.5 : 1) * (u.flat ? 0.6 : 1); env.brake = wet ? W8.brake : 1; env.k = P.k; env.x = u.x; env.cam = P.cam; env.slope = P.g; env.az = B.V * B.V * Math.cos(B.phi) ** 2 * TRACK.rise(p, place(u)); env.wet = wet; env.kerb = !u.pi && onKerb(place(u), u.x, P);
    const g = -lead(u); env.draft = g > 100 && !u.leave ? TOW : 0; env.boost = u.boost; env.canBoost = u.boost > 0;
    drive(u, dt); env.grip = u.eg; ev.shift = 0;
    if (u.out) u.loose = true;
    if (u.loose || (u.job === 'parked' && Math.abs(B.V) > 0.3)) { const b = bodyBox(B, bA, 0, u.x, u.Ln, u.W), q = Math.exp(-dt * 3), h = b.h; skid(b, dt, P.k, 0.85, Math.hypot(b.vs, b.vx) > 3 ? 0.6 : 0.3); setTravel(B, b.vs, b.vx); B.beta = wrapA(B.beta + b.h - h); B.r = b.r; B.pitch *= q; B.roll *= q; B.heave *= q; } // nobody at the wheel: it slides and scrapes to rest whichever way it was pushed
    else stepBody(B, inp, env, dt, ev);
    u.brake = inp.brake > 0.25; if (B.boosting) u.boost = Math.max(0, u.boost - dt * 0.3); else if (u.role === 'elite') u.boost = Math.min(0.6, u.boost + dt * 0.04);
    if (u.job === 'shoved') { B.V *= Math.exp(-dt * (B.V < 0 ? 5 : u.outT > 0.4 ? 0.9 : 0.25)); }
    const c = (Math.cos(B.phi) * B.V) / Math.max(0.35, 1 - u.x * P.k); u.x += B.V * Math.sin(B.phi) * dt;
    const L = TRACK.LAP_LENGTH;
    if (u.pi) {
      const b = TRACK.ways[u.pi - 1], near = (m) => m + L * Math.round((u.d - m) / L); u.bs += c * dt;
      if (u.bs >= b.path.L && b.s1 === b.s1) { u.d = near(b.s1) + (u.bs - b.path.L); u.x += b.o1; u.tx += b.o1; u.pi = 0; u.bs = 0; }
      else if (u.bs < 0 && b.s0 === b.s0) { u.d = near(b.s0) + u.bs; u.x += b.o0; u.tx += b.o0; u.pi = 0; u.bs = 0; }
      else { u.bs = clamp(u.bs, 0, b.path.L); u.d = near(TRACK.mainS(u.pi, u.bs)); }
    } else {
      const s0 = wrap(u.d); u.d += c * dt; const s1 = wrap(u.d);
      for (let i = 0; i < TRACK.ways.length; i++) {
        const b = TRACK.ways[i]; const on = s0 < b.s0 && s1 >= b.s0 && s1 - s0 < 99, back = S.roam && s0 > b.s1 && s1 <= b.s1 && s0 - s1 < 99; const mid = b.side > 0 ? P.br + 0.6 : -(P.bl + 0.6), to = u.x >= mid ? 1 : -1, beside = u.W / 2 + 0.6 - Math.abs(u.x - mid), short = B.V > 5 ? wrap(b.s0 - s1) : 1e9;
        if (beside > 0 && short < 2 + B.V * 0.4) u.x += to * Math.min(beside, (2 + B.V * 0.12) * dt); // it sees the post coming and goes by on one side of it
        if (!on && !back) continue;
        if (beside > 0.3) { hurt(u, 0.25, 0.6, 'wall'); B.V *= 0.6; nudge(B, to * 2.4); }
        if ((u.x - mid) * b.side > 0) { u.pi = i + 1; u.bs = on ? s1 - b.s0 : b.path.L - (b.s1 - s1); u.x -= on ? b.o0 : b.o1; u.tx = 0; u.take = 0; break; } u.take = 0;
      }
    }
    fence(u, dt);
  }

  /** damage. Enough of it, and that car is finished */
  function hurt(u, a, sev, how) {
    if (u.out || a <= 0) return; u.hp -= a;
    if (u.hp > 0) { if (how === 'wall' && a > 0.2 && u.oops > 0) say(u.name === CAPTAIN ? 'captainDown' : 'oops', u.name, 2); return; }
    const mine = S.time - u.touched < 5, big = mine && (sev > 0.5 || u.role === 'heavy' || u.role === 'elite'); u.out = sev > 0.62 && Math.abs(u.B.V) > 24 ? 2 : 1; u.outT = 0; u.lights = false; u.spin = (rnd() < 0.5 ? -1 : 1) * (1 + sev);
    if (u.job === 'parked') u.job = 'shoved';
    nudge(u.B, u.spin * 1.8);
    if (S.heat && !(S.nick > 0)) { const pay = Math.round((u.car.pay * (mine ? 1 : 0.4)) / 50) * 50; S.bounty += pay; if (mine) { S.takedowns++; raise(S.time - (u.rammed ?? -9) < 5 ? 0.28 : 0.06); /* it wrecked itself on you: you get the credit, not the blame */ fill(0.3); } if (big && ctx.cfg().effects !== 'reduced') S.slow = 0.5; emit({ type: 'takedown', role: u.role, who: u.name, mine, big, pay, id: u.id, n: S.takedowns }); say(u.name === CAPTAIN ? 'captainDown' : 'down', u.name, 3); }
  }

  // ---------------------------------------------------------------- who is where: the plan, five times a second
  const free = (u) => !u.out && !u.leave && u.job !== 'parked' && u.job !== 'shoved';
  const mates = (job) => { for (const u of S.cops) if (free(u) && u.job === job) return u; return null; };
  /** two more of them close round you: now the one in front can really lean on the brakes */
  const shut = () => { let n = 0; for (const u of S.cops) if (free(u) && together(u) && u.job !== 'front' && Math.abs(lead(u)) < 14) n++; return n > 1; };
  /** where your car will be in t seconds: what you are doing now, and, for the captain, what you did here last time */
  function yourLine(t, reads) {
    let x = S.x + clamp(S.B.V * Math.sin(S.B.phi) * t, -3, 3);
    if (reads && !S.pi) { const was = H.learn.get(Math.round(wrap(S.d + S.B.V * t) / 14)); x = was != null ? x * 0.35 + was * 0.65 : x * 0.5 + lineAt(S.d + S.B.V * t) * 0.5; }
    return x;
  }
  function plan(u, dt) {
    const T = lvl(), g = lead(u), V = S.B.V, hw = (u.W + S.car.w) / 2, same = together(u); u.age += dt; u.jobT -= dt; u.close = false; u.room = P;
    sample(TRACK.paths[u.pi], place(u), W); const wl = W.bl - u.W / 2 - 0.15, wr = W.br - u.W / 2 - 0.15;
    const lim = limit(u), line = u.pi ? 0 : clamp(lineAt(u.d + u.V * 0.3), -wl, wr);
    u.slam = Math.max(0, (u.slam || 0) - dt); if (u.oops > 0) u.oops -= dt;
    let x = line, v = lim;
    if (u.leave) { u.lights = false; v = Math.min(lim * 0.8, 24); x = u.dir < 0 ? (u.x < 0 ? -wl : wr) : clamp(3, -wl, wr); return set(u, x, v, wl, wr, dt); }
    if (S.nick > 0) { v = g > -7 ? 0 : clamp((-g - 6) * 0.7, 0, Math.min(lim, 14)); return set(u, u.x, v, wl, wr, dt); }
    if (u.job === 'trap') { u.lights = false; v = 0; x = u.x; if (g < 40 + Math.max(V * 1.25, S.unseen < 3 ? (V * V) / START[u.role] : 0)) { u.heard = S.time; /* it hears you coming: the faster you are the sooner it sets off, so that it is up to speed when you get there and not standing still as you go by */ u.job = tight() ? 'pull' : 'front'; u.jobT = 6; u.lights = true; } return set(u, x, v, wl, wr, dt); }
    const back = same && V < 9 && Math.abs(wrapA(u.B.phi + u.B.beta)) < 1.35 && u.B.V < 14, missed = back && !S.hiding && S.unseen < 12 && g > 60 && g < 420; // you stopped after it had pulled out ahead: it comes back to look
    if (!missed && !S.seen && S.unseen > (g < 0 ? 5 : 1.4) && !(S.time - u.heard < 6)) { // for a few seconds they still know which way you went. After that they are looking for you: slower, lamps on, down one side and then the other
      v = Math.min(lim, 22 + 3 * S.heat); if (g > 260) v = Math.min(v, 9); x = clamp(line + Math.sin(S.time * 0.5 + u.wob) * 2.5, -wl, wr); if (!u.pi) follow(u, 0.5); return set(u, x, v, wl, wr, dt);
    }
    if (u.job === 'roll') return rolling(u, g, lim, wl, wr, dt);
    if (u.job === 'drop') { if (g < -3 || u.jobT <= 0) u.job = 'tail'; u.tx = clamp(u.slot ?? u.x, -wl, wr); u.aimV = Math.max(8, u.block.V - 6); return; } // out of the moving block: straight back in its own lane
    if (u.job === 'pull') { x = u.x < 0 ? -wl * 0.72 : wr * 0.72; if (g < -3 || g > 60 + V * 3) { u.job = 'tail'; u.jobT = 1; } return set(u, x, Math.min(lim, Math.max(26, V * 0.95)), wl, wr, dt); } // it saw you coming: up to speed in its own lane as you go by
    if (u.job === 'ram') { x = clamp(yourLine(clamp(g / Math.max(20, V + 20), 0, 1.4), false), -wl, wr); if (g < -4) { u.dir = 1; u.job = 'tail'; } return set(u, x, 24, wl, wr, dt, true); }
    if (!u.pi && S.pi !== u.pi) follow(u, 1);
    u.rev = missed || (back && S.seen && g > (u.rev ? 6.4 : 9.5) && g < 170);
    if (u.rev) { u.job = 'front'; u.jobT = 3; return set(u, clamp(S.x + (u.id % 2 ? 0.8 : -0.8), -wl, wr), 0, wl, wr, dt, true); }
    // a car close enough to do something picks a job and sticks with it for a few seconds
    if (same && g > -34 && g < 26 && u.jobT <= 0) choose(u, T, g);
    // the honest mistake: carrying too much speed into a corner. Better drivers do it less
    if (!u.oops && u.role !== 'heavy' && Math.abs(W.k) < 0.004 && u.V > 38 && Math.abs(curvature(TRACK.paths[u.pi], place(u) + u.V * 1.3)) > 0.011 && u.lastBend !== Math.round(place(u) / 90)) { u.lastBend = Math.round(place(u) / 90); if (rnd() < 0.3 * (1.12 - u.car.skill)) { u.oops = 1.7; if (Math.abs(g) < 120) say('oops', u.name, 1); } } if (u.oops < 0) u.oops = 0;
    if (!same || g < -34 || g > 40) { x = line; v = g > 40 ? Math.min(lim, Math.max(V < 9 && g < 420 ? 0 : 16, V * (0.94 - 0.22 * clamp((g - 40) / (40 + V), 0, 1)))) : lim; /* it lets you come up to it, and is nearly at your speed when you do */ if (u.job !== 'front') u.job = 'tail'; }
    else if (u.job === 'left' || u.job === 'right') { // alongside, then lean on you
      const sg = u.job === 'left' ? -1 : 1, along = Math.abs(g) < 3.2; u.close = Math.abs(g) < 12; u.side = -sg;
      x = clamp(S.x + sg * (along ? hw - 0.12 : hw + 0.9), -wl, wr); if (Math.abs(x - S.x) < hw - 0.5) { u.job = 'tail'; u.jobT = 1.5; }
      v = Math.min(lim * 1.02, V + clamp((0.4 - g) * 1.1, -10, 16)); if (V < 14) v = clamp(-g * 1.2 + V, 0, 16);
    } else if (u.job === 'front') { // get ahead, sit there, and use the brakes
      if (g < 5.5) { const sg = u.lane || (u.lane = S.x > (wr - wl) / 2 ? -1 : 1); u.close = g > -14; x = clamp(S.x + sg * (hw + 0.75), -wl, wr); v = Math.min(lim * 1.03, V + 15); }
      else { u.lane = 0; u.close = true; x = clamp(yourLine(clamp(g / Math.max(12, V), 0, 0.5), u.name === CAPTAIN), -wl, wr); v = Math.min(lim, Math.max(0, V * (S.heat > 1 ? (shut() ? 0.78 : S.heat > 2 ? 0.9 : 0.93) : H.slow > 15 ? 0.9 : 1) - (g < 12 ? 1.5 : 0) + (g > 14 ? -4 : 0) + (g < 8 ? 2.5 : 0)));
        const C = S.closure, by = C && !u.pi ? C.d - u.d : 999; if (by > -40 && by < 170) { u.slam = 0; v = Math.min(lim, V + 7); x = clamp(C.gap, -wl, wr); } else // never in your way at the only gap there is
        if (g < 15 && V > 14 && !u.slam && rnd() < (H.slow > 15 ? Math.max(0.2, T.brakes) : T.brakes) * dt * 2) { u.slam = 0.5 + 0.3 * rnd(); u.jobT = Math.max(u.jobT, 2); say('brake', u.name, 1); emit({ type: 'brake-check', id: u.id }); }
        if (V < 12) v = g < 7.5 ? 0 : Math.max(0, V - 1); }
    } else if (u.job === 'pit') { // nose beside your back wheel, then turn in
      u.close = true; const aim = -(S.car.l * 0.5 + u.Ln * 0.28), e = g - aim; if (u.strike > 0) { u.strike -= dt; x = S.x - u.side * 0.2; v = V + 1.5; if (u.strike <= 0) { u.job = 'tail'; u.jobT = 2 + rnd() * 2; } }
      else { x = clamp(S.x - u.side * (hw + 0.55), -wl, wr); v = Math.min(lim * 1.02, V + clamp(-e * 1.3, -10, 16)); u.set = Math.abs(e) < 1.5 && Math.abs(Math.abs(S.x - u.x) - hw - 0.4) < 0.9 ? (u.set || 0) + dt : 0; if (u.set > 0.2) { u.set = 0; u.strike = 0.55; say('pit', u.name, 1); } if (Math.abs(x - S.x) < hw) { u.job = 'tail'; u.jobT = 1; } }
    } else { // sit behind, a little to one side so as to see past you
      const back = (8 + V * (S.heat > 1 ? 0.06 : 0.12)) * (1 + 3 * worn()); x = clamp(S.x * 0.75 + line * 0.25 + (u.id % 2 ? 1.5 : -1.5) + Math.sin(S.time * 0.35 + u.wob) * 0.5, -wl, wr); /* off your corner and behind the lens: right on the bumper it filled the middle of your picture */ v = Math.min(lim, V + clamp((-g - back) * 0.6, -14, 24)); u.close = -g < 20;
      if (V < 13) { const sg = u.id % 2 ? 1 : -1; if (-g < 20) x = clamp(S.x + sg * (hw + 0.4), -wl, wr); v = g > 2 && S.heat === 1 && tight() ? 9 : g > -2 ? 0 : clamp((-g - 1) * 0.9, 0, 14); } // you are slow: pull up beside you
      if (g > 0 && (S.heat === 1 || mild())) { const sg = (u.x > S.x ? wr - S.x : S.x + wl) > hw + 0.9 ? (u.x > S.x ? 1 : -1) : u.x > S.x ? -1 : 1; x = clamp(S.x + sg * (hw + 0.9), -wl, wr); } // on level 1, and in a race, a car that ends up ahead of you leaves you a way past
    }
    if (same && g < 0) v = Math.min(v, Math.sqrt(V * V + 2 * 13 * Math.max(0, -g - (u.job === 'tail' && V > 13 ? 7.5 : 5))) + (V < 13 ? 2.5 : 7)); // braking distance is braking distance
    set(u, x, v, wl, wr, dt, u.close);
  }
  /** a mountain road, two cars wide (W = where the car that is thinking stands) */
  const tight = () => !S.pi && W.bl + W.br < 11;
  /** choose what to try, by level and by what the others are already doing */
  function choose(u, T, g) {
    const roomL = S.x + W.bl, roomR = W.br - S.x, sg = roomR > roomL ? 1 : -1, r = rnd(); u.jobT = 1.2 + rnd(); u.lane = 0;
    if (S.B.V < 13) { const taken = mates('front'); if (S.heat > 1 && !taken && u.job !== 'front') { u.job = 'front'; u.jobT = 5; } else if (u.job !== 'front') { u.job = 'tail'; } return; }
    if (u.role === 'heavy') { u.job = r < 0.6 ? (sg > 0 ? 'right' : 'left') : 'tail'; u.jobT = 3; return; }
    if (r < T.pits * 1.2 && S.B.V > 24 && g < 3 && !mates('pit')) { u.job = 'pit'; u.side = -sg; u.jobT = 5; u.strike = 0; u.set = 0; return; }
    if (r < T.pits * 1.2 + (S.heat === 1 && H.slow > 15 ? 0.45 : T.boxes)) { // even one car on its own will try to stop somebody it can keep up with
      if (!mates('front') && (S.heat > 1 || !tight())) { u.job = 'front'; u.jobT = 6 + rnd() * 3; // (on a road two cars wide nobody could get past it, so one car alone stays behind)
        say('box', u.name, 1); return; }
      const s = !mates(sg > 0 ? 'right' : 'left') ? sg : -sg, j = s > 0 ? 'right' : 'left'; if (!mates(j) && (s > 0 ? roomR : roomL) > u.W + S.car.w / 2 + 0.3) { u.job = j; u.jobT = 3.5 + rnd() * 2.5; return; }
    }
    u.job = 'tail'; u.jobT = 1.5 + rnd() * 1.5; if (rnd() < 0.25) say(S.heat === 1 && u.car.top - 4 < S.B.V ? 'slow' : 'follow', u.name, 0.5);
  }
  /** you went down a side road: does this car come too? */
  function follow(u, eager) {
    const s = wrap(u.d); if (u.take && TRACK.ways[u.take - 1].s0 - s < 0) u.take = 0;
    TRACK.ways.forEach((b, i) => { const g = b.s0 - s; if (g > 20 && g < 130 && u.asked !== i + 1) { u.asked = i + 1; u.take = (S.pi === i + 1 && rnd() < 0.55 + 0.4 * eager * u.car.skill) || (!S.seen && rnd() < 0.3) ? i + 1 : 0; } if (g < 0 && u.asked === i + 1) u.asked = 0; });
  }
  /** a wall of cars on the move. The way past is a place of its own that wanders slowly; the cars stand on either side of it and none of them may enter */
  function rolling(u, g, lim, wl, wr, dt) {
    const K = u.block, pad = u.W / 2 + 0.15; u.lights = true; if (K.t !== S.time) lay(K, wl + pad, wr + pad, g, Math.min(0.2, S.time - K.t));
    if (g < -3) { u.job = 'tail'; u.jobT = 0; K.cars.splice(K.cars.indexOf(u), 1); say('loose', u.name, 1); return; } if (g > 620) u.leave = true;
    let v = Math.min(lim, K.V + clamp((K.d + u.row - u.d) * 0.8, -4, 4)); for (const o of S.cars) { const q = o.d - u.d; if (q > 0 && q < 34 && Math.abs(o.x - u.x) < (o.w + u.W) / 2) v = Math.min(v, Math.max(0, o.V - 1)); }
    u.close = true; u.tx = clamp(u.slot, -wl, wr); u.aimV = v;
  }
  function lay(K, wl, wr, g, dt) {
    K.t = S.time; K.cars = K.cars.filter((u) => u.job === 'roll' && !u.out && !u.leave); K.V += clamp((g > 240 ? Math.min(K.top, S.B.V * 0.7) : 17) - K.V, -(g < 170 ? 8 : 1) * dt, 3 * dt); K.d += K.V * dt;
    const w = K.w; let L = K.cars.filter((u) => u.hand < 0), R = K.cars.filter((u) => u.hand > 0);
    // the road gets narrower: one car drops out, the gap does not
    while (K.cars.length > 1 && wl + wr - PASS < K.cars.length * w) { const u = (L.length > R.length ? L : R).pop(); u.job = 'drop'; u.jobT = 5; K.cars.splice(K.cars.indexOf(u), 1); L = L.filter((c) => c !== u); R = R.filter((c) => c !== u); }
    const lo = -wl + L.length * w + PASS / 2, hi = wr - R.length * w - PASS / 2; if (Math.abs(K.to - K.gap) < 0.1 || K.to < lo || K.to > hi) K.to = lo + (hi - lo) * rnd();
    K.gap = clamp(K.gap + clamp(K.to - K.gap, -0.25 * dt, 0.25 * dt), lo, hi); const a = K.gap - PASS / 2 + wl, b = wr - K.gap - PASS / 2;
    L.forEach((u, i) => { u.slot = -wl + (a * (i + 0.5)) / L.length; }); R.forEach((u, i) => { u.slot = wr - (b * (i + 0.5)) / R.length; });
  }
  /** the wish, then the traffic: look at six places to be and take the cheapest */
  function set(u, x, v, wl, wr, dt, brave = false) {
    if (u.take && !u.pi) { const b = TRACK.ways[u.take - 1], g = b.s0 - wrap(u.d); if (g > 0 && g < 85) { u.tx = b.o0; u.aimV = v; return; } }
    if (u.pi && !brave) for (const b of S.blocks) if (b.p === u.pi && !b.gone && b.s > u.bs - 3 && b.s - u.bs < 40) { x = b.x > 0 ? -1.4 : 1.4; break; }
    let best = x, cost = 1e9, slow = 99;
    for (let i = -1; i < 6; i++) {
      const c = i < 0 ? x : -wl + ((wl + wr) * i) / 5; let q = Math.abs(c - x) * 1.1 + Math.abs(c - u.x) * 0.12, lead1 = 99;
      const see = (o, w, l, ov) => { const gg = ((u.pi ? o.bs - u.bs : o.d - u.d)) * u.dir, nr = (l + u.l) / 2, rv = Math.max(0, u.V * u.dir - ov * u.dir), reach = nr + 6 + rv * 1.7; if (gg < -nr - 0.5 || gg > reach || Math.abs(o.x - c) > (w + u.w) / 2 + 0.35) return; if (gg < nr + 0.5) { q += (o.x - u.x) * (c - u.x) > 0 ? 16 : 3; return; } q += 5 + 18 * (1 - gg / reach); if (Math.abs(o.x - c) < (w + u.W) / 2 && rv > 0) lead1 = Math.min(lead1, Math.abs(ov) + Math.sqrt(2 * 16 * Math.max(0, gg - nr - 1))); };
      if (!u.pi) { for (const o of S.cars) if (Math.abs(o.d - u.d) < 130) see(o, o.w, o.l, o.V); for (const o of S.rivals) see(o, o.w, o.l, o.V); } else for (const o of S.through) if (o.pi === u.pi && Math.abs(o.bs - u.bs) < 130) see(o, o.w, o.l, o.V);
      for (const o of S.cops) if (o !== u && o.pi === u.pi && Math.abs(o.d - u.d) < 130) see(o, o.w, o.l, o.V);
      for (const o of S.strips) if (o.pi === u.pi) see(o, o.w, 1, 0);
      if (!brave && u.pi === S.pi) see({ d: S.d, bs: S.bs, x: S.x }, S.car.w, S.car.l, S.B.V);
      if (q < cost) { cost = q; best = c; slow = lead1; }
    }
    u.tx += clamp(best - u.tx, -14 * dt, 14 * dt); if (Math.abs(best - u.tx) > 9) u.tx = best;
    u.aimV = Math.min(v, slow);
  }

  // ---------------------------------------------------------------- calling cars in, only where you cannot see it happen
  const hidden = (d) => { for (const x of [-5, 0, 5]) if (sight(S.pi, S.pi ? S.bs : S.d, S.x, 0, d, x)) return false; return true; }; // whichever lane it takes
  const unseenAt = (d) => { const g = d - S.d; return Math.abs(g) > HIDE || (g < 0 ? g < -230 || (g < -90 && hidden(d)) : g > 150 && !S.pi && hidden(d)); };
  const clearOf = (d, r) => !S.cops.some((c) => !c.pi && Math.abs(c.d - d) < r) && !S.rivals.some((c) => Math.abs(c.d - d) < r + 6);
  const plain = (d) => { const s = wrap(d); return !TRACK.ways.some((b) => s > b.s0 - 90 && s < b.s0 + 25 || s > b.s1 - 20 && s < b.s1 + 95) && !(S.laps && (d > S.end - 260 || d < S.from + 60)); };
  const onLink = () => !!(S.pi && TRACK.ways[S.pi - 1].link); // nobody is called into the tunnels between maps
  const sweep = (d, r) => { for (const c of S.cars) if (Math.abs(c.d - d) < r) c.gone = true; };
  function dispatch(dt) {
    const T = lvl(); H.call -= dt; if (H.call > 0 || onLink() || S.cooldown > [0, 0.4, 0.4, 0.45, 0.5, 0.8][S.heat]) return; // once you have been out of sight for a while nobody new turns up in front of you: that lead is yours to finish
    const on = S.cops.filter((c) => free(c) && c.job !== 'roll'), squad = mild() ? T.squad.slice(-2) : worn() > 0.6 ? T.squad.slice(0, -1) : T.squad, want = squad.slice(); for (const c of on) { const i = want.indexOf(c.role); if (i >= 0) want.splice(i, 1); }
    if (!want.length || on.length >= squad.length + 1) { H.call = 1; return; }
    const role = want[0], ahead = S.B.V > 12 && (S.heat === 1 ? on.length > 0 || H.fresh > 0 : rnd() < T.trap); // no use waiting further on for a car that has stopped
    for (let k = 0; k < 9; k++) {
      const d = ahead ? S.d + 190 + k * 60 + rnd() * 50 : S.d - 130 - k * 26; if (!unseenAt(d) || !clearOf(d, 16) || !plain(d)) continue;
      sample(TRACK.main, d, W); const wide = W.br;
      if (ahead) { const sg = rnd() < 0.5 ? -1 : 1; sweep(d, 22); if (!add(role, { d, x: sg * (wide - 1.3), V: 0, job: 'trap', lights: false })) break; }
      else { const x = clamp(lineAt(d), -wide + 2, wide - 2); sweep(d, 14); if (!add(role, { d, x, V: Math.min(specOf(role).top * 0.9, lineSpeed(profile(specOf(role)), d) * 0.92, Math.max(26, S.B.V + 9)) })) break; }
      H.call = T.every * (0.8 + 0.5 * rnd()); if (role === 'heavy') say('heavy', 'Control', 2); return;
    }
    H.call = 0.8;
  }
  function closeRoad(dt) {
    const T = lvl(); if (!T.block || S.pi) return; H.blockT -= dt; if (H.blockT > 0 || !S.seen || S.closure || S.cops.some((c) => c.job === 'roll')) return;
    const still = rnd() < (T.still || 0);
    for (let k = 0; k < 14; k++) {
      const d = S.d + (still ? 330 : 280) + k * 34; if (!unseenAt(d) || !plain(d) || !clearOf(d, 40)) continue;
      sample(TRACK.main, d, W); const s = wrap(d), D = TRACK.DISTRICTS[districtAt(TRACK.main, s)] || {}; if (D.open || inTunnel(0, s) || Math.abs(W.k) > 0.006 || Math.abs(curvature(TRACK.main, s - 60)) > 0.009) continue;
      const wide = [W.bl, W.br], fast = Math.min(Math.max(S.B.V, 0.8 * lineSpeed(profile(S.car), d - 200)), S.car.top), view = clamp(fast * VIEW[2], VIEW[0], VIEW[1]);
      if (!sight(0, d - VIEW[0], 0, 0, d, 0) || !sight(0, d - view, 0, 0, d, 0)) continue; // fair: a block can always be seen from 125 m back, and from further off where people come at it faster
      if (still) staticBlock(d, ...wide, view); else rollingBlock(d, ...wide);
      H.blockT = T.block * (0.85 + 0.4 * rnd()); return;
    }
    H.blockT = 1.2;
  }
  /** as many cars as leave a way past. On a mountain road that is one */
  function rollingBlock(d, wl, wr) {
    const role = S.heat > 3 ? 'swift' : 'patrol', w = specOf(role).w + 0.3, n = Math.max(1, Math.min(lvl().rolling, Math.floor((wl + wr - PASS) / w))), left = (rnd() * (n + 1)) | 0, top = Math.max(24, S.B.V * 0.62); sweep(d, 60);
    const K = { V: top, top, d, w, gap: -wl + left * w + PASS / 2 + rnd() * (wl + wr - PASS - n * w), to: 99, t: S.time, cars: [] };
    for (let i = 0; i < n; i++) { const u = add(role, { d: d + (i % 2) * 1.2, row: (i % 2) * 1.2, hand: i < left ? -1 : 1, V: top, job: 'roll', block: K }); if (u) K.cars.push(u); }
    lay(K, wl, wr, d - S.d, 0); for (const u of K.cars) u.x = u.tx = u.slot;
    say('rolling', 'Control', 3); emit({ type: 'block', kind: 'rolling', d });
  }
  function staticBlock(d, wl, wr, view = VIEW[0]) {
    const spot = [-1, 0, 1][(rnd() * 3) | 0], gx = spot < 0 ? -wl + GAP / 2 - 0.2 : spot > 0 ? wr - GAP / 2 + 0.2 : (wr - wl) / 2 + (rnd() - 0.5) * 2, C = { d, gap: gx, side: spot, half: GAP / 2, wl, wr, ids: [], barriers: [], flares: [], t: 0, passed: false };
    sweep(d, 90); let heavy = false;
    for (const [a, b] of [[-wl, gx - GAP / 2], [gx + GAP / 2, wr]]) {
      let x = a, left = b - a; if (left < 1) continue;
      if (left >= 3.9) { S.strips.push({ id: H.id++, pi: 0, bs: 0, d: d - 26, x: (a + b) / 2, w: left, live: true }); }
      while (left >= 4.4) { let big = !heavy && rnd() < 0.75 && left >= 4.9; /* five metres of van, and none of it in the gap */ if (big && !room('heavy')) big = false; const role = big ? 'heavy' : 'patrol', len = big ? 5 : 4.6, u = add(role, { d: d + (rnd() - 0.5), x: x + len / 2, V: 0, phi: (rnd() < 0.5 ? 1 : -1) * (1.36 + rnd() * 0.2), job: 'parked', closure: C }); if (!u) break; C.ids.push(u.id); heavy = heavy || big; x += len; left -= len; }
      while (left >= 1.2) { C.barriers.push({ x: x + 0.75, d: d - 1.5, gone: 0, vs: 0, vx: 0 }); x += 1.5; left -= 1.5; }
      for (let q = a + 0.4; q < b; q += 1.6) C.flares.push({ x: q, d: d - 27.5 });
    }
    for (const back of [58, 92, 126, 170, 215, 260]) if (back <= view + 1) for (const sg of [-1, 1]) C.flares.push({ x: gx + sg * (GAP / 2 + 0.1), d: d - back }); // three pairs of flares lead you to the gap, and up to six where the road is fast
    // behind it, a heavy car with its engine running
    if (S.heat > 3) { const at = d + 95; if (unseenAt(at) || at - S.d > 400) { sweep(at, 14); add('heavy', { d: at, x: clamp(-gx * 0.6, -wl + 2, wr - 2), V: 0, phi: PI, dir: -1, job: 'wait', closure: C }); } }
    S.closure = C; queue(C, true); say('static', 'Control', 3); emit({ type: 'block', kind: 'static', d, side: spot });
  }
  /** ordinary drivers see the flares a long way off: they file into the outer lane away from the gap and stop there, so the way to the gap stays open */
  function queue(C, first = false) {
    const side = (c) => (C.side ? -C.side : Math.sign(c.x) || 1);
    for (const c of S.cars) { const q = (C.d - c.d) * (c.dir || 1); if (q <= 0 || q > 430 || c.hit) { c.halt = 0; continue; } if (first && Math.abs(c.d - S.d) < 60) continue; c.f = 0.75 * side(c); sample(TRACK.main, c.d, W); const x = c.f * (c.f < 0 ? W.bl : W.br); if (first && unseenAt(c.d)) c.x = x; c.halt = q < 165 ? (Math.abs(c.x - x) < 0.6 || q < 30 ? 2 : 1) : 0; }
  }
  /** a closed road is over: whoever was waiting behind it goes home, and cars left standing far out of sight are fetched */
  function clear(C) {
    S.cops = S.cops.filter((u) => !(u.closure === C && idle(u) && u.job !== 'shoved' && !inView(u)));
    for (const u of S.cops) if (u.closure === C && u.job === 'wait') { u.job = 'tail'; u.leave = true; u.planT = 0; }
  }
  function watchBlock(dt) {
    const C = S.closure; if (!C) return; C.t += dt; const g = C.d - S.d;
    for (const b of C.barriers) { if (b.gone) { b.gone += dt; continue; } if (!S.pi && Math.abs(b.d - S.d) < S.car.l / 2 + 0.3 && Math.abs(b.x - S.x) < S.car.w / 2 + 0.8) { b.gone = 0.001; b.vs = S.B.V; b.vx = Math.sign(b.x - S.x) || 1; S.B.V *= 0.95; raise(0.08); emit({ type: 'smash', kind: 'barrier', x: b.x }); } }
    for (const u of S.cops) if (S.heat && u.job === 'wait' && u.closure === C && g < 150) { u.job = 'ram'; u.lights = true; say('heavy', u.name, 2); }
    if (S.heat && !C.said && g < Math.max(230, S.B.V * 4.5) && g > 0) { C.said = true; emit({ type: 'block-near', side: C.side, dist: g }); say('spikes', 'Control', 2); }
    if (!C.passed && g < -4) { C.passed = true; const clean = !C.touched && !(S.flat > 0.9); S.bounty += clean ? 800 : 300; if (S.heat) say(C.touched ? 'ram' : S.flat > 0.9 ? 'spiked' : 'through', 'Control', 3); emit({ type: 'block-passed', clean }); raise(0.18);
      for (const u of S.cops) if (u.closure === C && u.job === 'parked') { if (u.role === 'patrol' && rnd() < 0.5) { u.job = 'tail'; u.closure = null; } } }
    if (g < -260 || g > 1100 || (!S.heat && (g < -60 || g > 420))) { S.closure = null; S.strips.length = 0; clear(C); }
  }
  function spikes(d0) {
    for (const t of S.strips) if (t.live && t.pi === S.pi && d0 < t.d && S.d >= t.d && Math.abs(S.x - t.x) < t.w / 2 + S.car.w / 2 - 0.25) { t.live = false; S.flat = 1; ctx.jolt(0.35); emit({ type: 'spiked', x: t.x }); say('spiked', 'Control', 4); }
    for (const u of S.cops) if (!u.flat && !u.out && u.V > 5) for (const t of S.strips) if (t.pi === u.pi && Math.abs(u.d - t.d) < 0.8 && Math.abs(u.x - t.x) < t.w / 2) { u.flat = true; hurt(u, 0.5, 0.3, 'spikes'); }
  }

  // ---------------------------------------------------------------- the helicopter: a heavy thing that has to turn round
  function fly(dt) {
    let h = S.heli; const want = S.heat >= 4 && lvl().heli && !S.done && (h || (S.nick <= 0 && !S.over)); // one that is there when they have you keeps its lamp on you
    if (!h) { if (!want) return; sample(TRACK.main, S.d - 420, A); h = S.heli = { x: A.x, y: A.y + 90, z: A.z, vx: 0, vz: 0, lx: A.x, lz: A.z, lvx: 0, lvz: 0, sees: false, lostT: 0, on: 1, h: 0, bank: 0, away: false }; say('heliUp', 'Nightjar', 3); }
    h.away = !want; sample(TRACK.paths[S.pi], S.pi ? S.bs : S.d, A); const px = A.x + Math.cos(A.h) * S.x, pz = A.z + Math.sin(A.h) * S.x, head = A.h + S.B.phi, V = S.B.V;
    const cover = S.tunnel || (S.pi && hides.some((q) => q.pi === S.pi && q.kind === 'alley')) || under();
    // it flies to a place behind and beside you, with limited push, so hard braking and tight streets throw it off
    const tx = px + Math.sin(head) * (V * 0.7 - 34) + Math.cos(head) * 26, tz = pz - Math.cos(head) * (V * 0.7 - 34) + Math.sin(head) * 26;
    let ax = (h.away ? h.x + 300 - h.x : (tx - h.x) * 0.55) - h.vx * 0.95, az = (h.away ? 200 : (tz - h.z) * 0.55) - h.vz * 0.95; if (!h.away) { ax += Math.sin(head) * V * 0.95; az -= Math.cos(head) * V * 0.95; } const am = Math.hypot(ax, az), k = Math.min(1, 17 / (am + 1e-6)); h.vx += ax * k * dt; h.vz += az * k * dt; const sp = Math.hypot(h.vx, h.vz); if (sp > 78) { h.vx *= 78 / sp; h.vz *= 78 / sp; }
    h.x += h.vx * dt; h.z += h.vz * dt; h.y += (A.y + (h.away ? 220 : 46 + 10 * Math.sin(S.time * 0.23)) - h.y) * dt * 0.5; if (sp > 4) h.h += wrapA(Math.atan2(h.vx, -h.vz) - h.h) * dt * 1.6; h.bank += (clamp((ax * Math.cos(h.h) + az * Math.sin(h.h)) * k * 0.028, -0.5, 0.5) - h.bank) * dt * 2.5;
    // the lamp: aimed by hand. While it has you it leads you; once it has lost you it sweeps the road ahead
    if (h.sees) { const e = 1.1; const ex = (px + Math.sin(head) * V * 0.12 - h.lx), ez = (pz - Math.cos(head) * V * 0.12 - h.lz); h.lvx += (Math.sin(head) * V - h.lvx) * dt * 2.6 + ex * e * dt * 9; h.lvz += (-Math.cos(head) * V - h.lvz) * dt * 2.6 + ez * e * dt * 9; }
    else { const s = Math.sin(S.time * 0.8) * 26, t = V * 0.35 + 14 + 24 * Math.sin(S.time * 0.47), gx = (cover ? h.gx ?? px : px) + Math.sin(A.h) * t + Math.cos(A.h) * s - h.lx, gz = (cover ? h.gz ?? pz : pz) - Math.cos(A.h) * t + Math.sin(A.h) * s - h.lz; h.lvx += (gx * 1.2 - h.lvx) * dt * 2.2; h.lvz += (gz * 1.2 - h.lvz) * dt * 2.2; }
    const lv = Math.hypot(h.lvx, h.lvz); if (lv > 95) { h.lvx *= 95 / lv; h.lvz *= 95 / lv; } h.lx += h.lvx * dt; h.lz += h.lvz * dt; h.ly = A.y;
    const off = Math.hypot(px - h.lx, pz - h.lz), in_ = !cover && !h.away && off < (h.sees ? 8.5 : 5.5) && Math.hypot(h.x - px, h.z - pz) < 230;
    if (in_ && !h.sees) { h.sees = true; if (h.lostT > 1.5) say('heliBack', 'Nightjar', 2); h.lostT = 0; } else if (!in_ && h.sees) { h.sees = false; h.gx = px; h.gz = pz; say('heliLost', 'Nightjar', 2); } if (!h.sees) h.lostT += dt;
    if (h.away) { h.on = Math.max(0, h.on - dt * 0.5); if (Math.hypot(h.x - px, h.z - pz) > 600) S.heli = null; } else h.on = Math.min(1, h.on + dt);
  }
  const under = () => { for (const q of hides) if (q.kind === 'bridge' && !S.pi && Math.abs(wrap(S.d - q.s + 200) - 200) < q.r) return true; return false; };

  // ---------------------------------------------------------------- being seen, lying low, being caught
  function look(dt) {
    const T = lvl(), s = S.pi ? S.bs : S.d, L = TRACK.LAP_LENGTH; H.scan -= dt;
    // a hiding place: be in it, be slow
    let spot = null; for (const q of hides) if (q.pi === S.pi && (q.pi ? Math.abs(S.bs - q.s) : Math.abs(((S.d - q.s) % L + L * 1.5) % L - L / 2)) < q.r && (q.pi || q.kind === 'bridge' || Math.sign(S.x) === Math.sign(q.x) && Math.abs(S.x - q.x) < 3.4)) spot = q;
    S.hiding = spot && Math.abs(S.B.V) < 5 ? spot : null; S.spot = spot;
    if (H.scan <= 0) {
      H.scan = 0.2; let by = '';
      const reach = T.see * (1 - 0.65 * worn()) * (S.wetNow && !S.tunnel ? 0.8 : 1) * (1 + 0.35 * clamp((S.B.V - 45) / 45, 0, 1)); // at 300 km/h a gap of 150 m is not two seconds: they do not lose you for that
      for (const u of S.cops) { u.sees = false; if (u.out || u.leave) continue; const g = lead(u), ag = Math.abs(g); if (u.job === 'trap' && ag > 150) continue; if (S.hiding ? ag > 6 || Math.abs(S.B.V) < 3 && !S.seen : ag > (S.seen ? reach : reach * 0.6)) continue; u.sees = sight(u.pi, place(u), u.x, S.pi, s, S.x); if (u.sees) by = u.name; }
      if (S.heli && S.heli.sees) by = 'Nightjar';
      H.seenBy = by;
    }
    const seen = !!H.seenBy;
    if (seen) { if (!S.seen && S.unseen > 2) { say('found', H.seenBy, 3); emit({ type: 'found' }); } S.seen = true; S.unseen = 0; S.cooldown = Math.max(0, S.cooldown - dt * 1.2); }
    else {
      S.unseen += dt; if (S.unseen > 1.2 && S.seen) { S.seen = false; say('lost', pickName(), 3); emit({ type: 'unseen' }); }
      if (!S.seen) { S.cooldown += (dt / T.cool) * (1 + 1.5 * worn()) * (S.hiding ? 2.4 : H.fresh > 0 ? 0.4 : 1); if (S.unseen > 5) say('search', 'Control', 1); }
    }
    if (S.cooldown >= 1) away();
  }
  const pickName = () => { let n = 'Control', bd = 1e9; for (const u of S.cops) if (free(u) && Math.abs(lead(u)) < bd) { bd = Math.abs(lead(u)); n = u.name; } return n; };
  /** the chase is over. Everybody goes home; a closed road still in front of your eyes stays shut until you are past, but the spikes are pulled in */
  function finish() {
    const C = S.closure; S.heat = 0; S.heatBar = 0; S.cooldown = 0; S.unseen = 0; S.seen = false; S.bust = 0; S.lost = 0; S.strips.length = 0; H.lock = 0;
    if (C && !(C.d - S.d > -60 && C.d - S.d < 420 && !unseenAt(C.d))) S.closure = null; const old = new Set(S.cops.map((u) => u.closure)); for (const K of old) if (K) clear(K);
    for (const u of S.cops) u.leave = !u.out && !idle(u) ? true : u.leave;
  }
  const record = () => ({ bounty: S.bounty, time: S.chase, heat: H.peak, takedowns: S.takedowns, caught: false });
  function keep(r) { const best = !S.bestChase || r.bounty > S.bestChase.bounty; if (best) S.bestChase = r; S.bank += r.bounty; S.escaped++; return best; }
  /** you lost them, or (bored) they looked at what they were chasing and went home */
  function away(bored = false) {
    const r = record(), best = keep(r); H.known = bored ? 0 : S.heat + 0.5; S.chaseCd = ctx.rules().laps ? 28 : bored ? 30 : 35; fill(0.4); say(bored ? (S.heat > 2 ? 'tired' : 'bored') : 'gone', 'Control', 5); finish(); S.chase = 0; emit({ type: 'escaped', ...r, best, bored, total: S.bank });
  }
  /** a shutter came down between you and them: the chase is over, once, the bounty is yours and nobody remembers the car */
  function safe(name) {
    if (!S.heat || S.nick > 0) return null; const r = record(), best = keep(r); r.heat = Math.max(r.heat, S.heat); H.known = 0; S.chaseCd = 30; say('gone', 'Control', 5); finish(); S.chase = 0; emit({ type: 'escaped', ...r, best, bored: false, safe: name, total: S.bank }); return r;
  }
  /** the run ends with them still after you. Over the line, or parked where they cannot see you, counts as a getaway. Stopping in front of them does not */
  function flag(reason) {
    if (!S.heat || S.nick > 0 || S.bounty < 1) return null; const r = { ...record(), kept: reason === 'finish' || reason === 'files' || (reason === 'park' && !S.seen) }; if (r.kept) keep(r); S.bounty = 0; return r;
  }
  function caught(dt) {
    const T = lvl(), V = Math.abs(S.B.V); let n = 0, wall = 0; // near enough to put a hand on your door
    if (V < 6) for (const u of S.cops) { if (u.out || u.leave || !together(u)) continue; const g = lead(u), dx = u.x - S.x; if (Math.abs(g) < 9 && Math.abs(dx) < 6.5) n++; }
    if (S.wall) wall = 1; const boxed = n > 0 && (V < 2.2 || n + wall > 1);
    const was = S.bust; S.bust = clamp(S.bust + (boxed ? (dt / (T.pull * (mild() ? 1.8 : 1))) * (0.8 + 0.2 * Math.min(3, n)) : -dt * (V > 6 ? 1.1 : 0.35)), 0, 1);
    if (was < 0.35 && S.bust >= 0.35) { say('bust', pickName(), 4); emit({ type: 'boxed' }); }
    // the last chance: past half way a stab of boost throws you out of the box, once
    if (S.bust > 0.45 && !H.shove && input.boost && S.boost > 0.08) { H.shove = 1; S.boost = Math.max(0, S.boost - 0.1); S.B.kick = Math.max(S.B.kick, 1.1); S.bust = 0.3; for (const u of S.cops) if (Math.abs(lead(u)) < 10) { u.daze = 1.1; } say('loose', pickName(), 4); emit({ type: 'breakout' }); }
    if (S.bust === 0) H.shove = 0;
    if (S.bust >= 1) nab();
  }
  function nab() {
    const lost = S.bounty, r = { lost, time: S.chase, heat: H.peak, takedowns: S.takedowns }; say('busted', pickName(), 6); S.bounty = 0; S.bestChase = S.bestChase || null;
    if (ctx.rules().laps && !(S.mode === 'race' && ctx.cfg().difficulty === 'chill')) { S.busts = (S.busts || 0) + 1; emit({ type: 'nabbed', ...r, over: true }); ctx.end('busted'); return; }
    S.nick = 3.4; S.busts = (S.busts || 0) + 1; H.known = 0; emit({ type: 'nabbed', ...r, over: false });
  }

  // ---------------------------------------------------------------- metal
  /** two things that are not you: shared momentum, and whoever weighs less goes further */
  const bA = box(), bB = box();
  function bump(a, b, dt) {
    const p = boxOf(a, bA), q = boxOf(b, bB), sa = p.s, sb = q.s, v0 = p.vs, v1 = p.vx, w0 = q.vs, w1 = q.vx, hit = strike(p, q, dt); if (hit === null) return;
    const side = Math.abs(way.nx) > Math.abs(way.ns), at = { ds: way.cs, x: p.x + way.cx, s: sa, pi: a.pi || 0, ns: way.ns, nx: way.nx, slip: way.slip, mat: 'car' }; boxBack(a, p, sa); boxBack(b, q, sb); if (hit < 0.5) return;
    const da = Math.hypot(p.vs - v0, p.vx - v1), db = Math.hypot(q.vs - w0, q.vx - w1), sev = clamp((da + db) / 34, 0.05, 1), big = hit > (side ? 4 : 7); ctx.struck(a, da); ctx.struck(b, db); if (da > 2) jar(a, p.h, p.vs - v0, p.vx - v1, p.m); if (db > 2) jar(b, q.h, q.vs - w0, q.vx - w1, q.m);
    if (big && S.time - (a.bumpT || -9) > 0.35) { a.bumpT = S.time; emit({ type: 'unit-hit', id: a.id, sev, side, ...at }); }
    if (big) { const f = side ? 0.03 : 0.021; if (a.job !== 'parked' && !(b.kind === 'cop' && a.leave)) hurt(a, Math.max(0, 2 * f * da - 0.1), sev, 'hit'); if (b.kind === 'cop') hurt(b, Math.max(0, 2 * f * db - 0.1), sev, 'hit'); } // by what it took itself, so the lighter of the two is worse off
  }
  function collide(dt) {
    const C = S.posts.length ? [...S.cops, ...S.posts] : S.cops;
    for (let i = 0; i < C.length; i++) {
      const u = C[i];
      if (u.pi === S.pi && Math.abs(lead(u)) < 12) {
        const g = lead(u), n = Math.sign(u.x - S.x) || 1, vs = S.B.V * Math.cos(S.B.phi), mine = Math.abs(g) < (S.car.l + u.l) * 0.36 ? S.B.V * Math.sin(S.B.phi) * n > -u.vx * n : g > 0 ? vs > u.V + (u.job === 'front' || u.brake ? 9 : 0) && !(u.slam > 0) : vs < -1, was = S.hits, up = !u.out && !idle(u); // who ran into whom
        const hit = contact(u, dt); if (hit > 1.2) { u.touched = S.time; if (mine) u.rammed = S.time; } H.hits += S.hits - was;
        if (hit > 3 && S.time - (u.payT || -9) > 0.5) { u.payT = S.time; if (u.closure) u.closure.touched = true; const sev = clamp(hit / 26, 0, 1); if (S.heat) { raise(mine ? (0.05 + sev * 0.26) * (0.5 + 0.5 * keen()) : 0.015); if (!(S.nick > 0)) S.bounty += 100; } hurt(u, Math.max(0, (hit - 3) * (mine ? 0.05 : 0.02) * ((2 * S.car.mass) / (S.car.mass + u.mass))), sev, 'you'); if (!S.heat && ctx.on() && up && !(S.nick > 0) && (u.leave ? mine && hit > 12 : S.chaseCd <= 0 || (mine && hit > 6))) { S.chaseCd = 0; if (S.beat === u) { S.beat = null; u.job = 'tail'; u.lights = true; } start('spotted'); } if (u.strike > 0) say('pitHit', u.name, 1); }
        if (hit > 1.5 && S.posts.includes(u) && !S.heat && ctx.on() && S.chaseCd <= 0 && !(S.nick > 0)) start('spotted', { u, d: u.d, job: 'tail' }); // you hit a policeman
      }
      for (let j = i + 1; j < C.length; j++) if (C[j].pi === u.pi && Math.abs(C[j].d - u.d) < 9 && !(u.job === 'parked' && C[j].job === 'parked')) bump(u, C[j], dt);
      if (!u.pi) { for (const o of S.cars) if (Math.abs(o.d - u.d) < 10) bump(u, o, dt); for (const o of S.rivals) if (Math.abs(o.d - u.d) < 8) bump(u, o, dt); } else for (const o of S.through) if (o.pi === u.pi && Math.abs(o.bs - u.bs) < 9) bump(u, o, dt);
    }
    if (S.cars.some((c) => c.gone)) S.cars = S.cars.filter((c) => !c.gone || Math.abs(c.d - S.d) < 120);
    const K = S.closure; if (K) queue(K); else for (const c of S.cars) if (c.halt) c.halt = 0;
  }

  // ---------------------------------------------------------------- a patrol car out for a drive (free drive only)
  const beatX = (dir) => -1.9 * dir; // a patrol car keeps left like everybody else
  function beat(dt) {
    if (S.beat) { const u = S.beat, g = lead(u); if (S.heat || g < -200 || g > 1200) { S.beat = null; return; } return; }
    if (S.heat || ctx.rules().laps || S.pi) return; H.beatT -= dt; if (H.beatT > 0) return; H.beatT = 4;
    const d = S.d + 420 + rnd() * 260; if (!unseenAt(d) || !plain(d)) return; H.beatT = 40 + rnd() * 30; sweep(d, 20); const dir = S.roam && rnd() < 0.5 ? -1 : 1; S.beat = add('patrol', { d, x: beatX(dir), V: 21, dir, phi: dir < 0 ? PI : 0, job: 'beat', lights: false });
  }

  /** you turned round, and the map with you: the same cars in the same places, by their new numbers. They have to turn round too */
  function turn() {
    onMap = TRACK.main; hides = hidesOf(); H.learn.clear(); H.d0 = null;
    for (const u of [...S.cops, ...S.posts]) {
      u.d = -u.d; u.x = -u.x; u.tx = -u.tx; if (u.pi) u.bs = TRACK.paths[u.pi].L - u.bs; u.B.phi = wrapA(u.B.phi + PI); u.side = -u.side; u.lane = -(u.lane || 0); u.slot = -(u.slot || 0); u.take = 0; u.asked = 0; u.strike = 0; u.back = 0; u.fwd = 0;
      if (u.job === 'beat') u.dir = -u.dir; else if (u.job === 'ram' || u.job === 'roll') { u.job = 'tail'; u.dir = 1; } else u.dir = 1; if (u.job === 'left') u.job = 'right'; else if (u.job === 'right') u.job = 'left'; show(u);
    }
    for (const t of S.strips) { t.d = -t.d; t.x = -t.x; }
    const C = S.closure; if (C) { C.d = -C.d; C.gap = -C.gap; C.side = -C.side; [C.wl, C.wr] = [C.wr, C.wl]; for (const b of [...C.barriers, ...C.flares]) { b.d = -b.d; b.x = -b.x; if (b.vs) { b.vs = -b.vs; b.vx = -b.vx; } } C.passed = C.said = true; }
  }
  /** through the tunnel onto another map: whoever was right behind you comes too, the rest are called again on the other side */
  function arrive(cops) { S.posts = []; H.posted = false; S.cops = cops; for (const u of cops) { u.take = u.asked = 0; show(u); } S.strips = []; S.closure = null; S.heli = null; S.beat = null; onMap = TRACK.main; hides = hidesOf(); H.learn.clear(); H.d0 = null; H.call = 3; H.blockT = 12; if (!ctx.awake()) { S.cops = []; if (S.heat) away(false); } } // onto the race circuit: they turn back at the gate, and you got away
  /** 0 = well inside what the car can do, 1 = flat out */
  const keen = () => clamp((H.push - 0.62) / 0.28, 0, 1);
  function step(dt) {
    if (TRACK.main !== onMap) { const keep = S.heat; S.cops = []; S.posts = []; H.posted = false; S.strips = []; S.closure = null; S.heli = null; S.beat = null; onMap = TRACK.main; hides = hidesOf(); H.learn.clear(); H.call = 1; S.heat = keep; } // you drove onto another map: they are called again there
    const on = ctx.on(); if (S.chaseCd > 0) S.chaseCd -= dt; if (S.flat > 0) S.flat = Math.max(0, S.flat - dt / 17); if (H.talk > 0) H.talk -= dt; if (S.radio && (S.radio.t -= dt) <= 0) S.radio = null;
    posts(); if (!on && !S.cops.length && !S.heli && !S.posts.length) return;
    if (on && !S.heat && S.chaseCd <= 0 && S.nick <= 0) {
      S.heatBar = Math.max(0, S.heatBar - dt * 0.012); H.known = Math.max(0, H.known - dt / (ctx.rules().laps ? 240 : 90));
      if (!S.pi) { const s = wrap(S.d); for (const p of TRACK.POLICE_POSTS) if (s >= p.s - (p.turned ? 0 : 30 + S.B.V * 3.6) && s < p.s + 12 && S.B.V > 58) { const u = S.posts.find((q) => q.d > S.d - 13 && Math.abs(wrap(q.d - p.s + 99) - 99) < 25); if (u) { start('spotted', { u, d: u.d, job: p.turned ? 'tail' : 'pull' }); break; } } } // it has a radar and hears you coming, so it is rolling by the time you pass. One that faces the other way has to turn round first
      if (S.beat && !S.heat && lead(S.beat) < 4 && lead(S.beat) > -20 && S.B.V > 46) { const u = S.beat; S.beat = null; u.job = 'tail'; u.dir = 1; u.lights = true; start('spotted'); }
    }
    if (on) beat(dt);
    if (!S.pi && S.B.V > 12) H.learn.set(Math.round(wrap(S.d) / 14), S.x);
    if (S.nearMisses > H.near) { H.near = S.nearMisses; if (S.nick > 0) { /* they have you */ } else if (S.heat && S.seen) { S.bounty += 50; raise(0.07); } else if (on && S.chaseCd <= 0) raise(0.22); } else H.near = S.nearMisses;
    if (S.hits > H.hits && on) raise(S.heat ? 0.02 + 0.04 * keen() : 0.3); H.hits = S.hits;
    if (S.heat && on && !(S.nick > 0)) {
      S.chase += dt; if (S.seen) { S.bounty += dt * (10 + 14 * S.heat * S.heat); raise(dt * (0.003 + 0.01 * keen() + (S.B.V > 76 ? 0.01 : 0))); }
      // how hard you are driving, against what your car could do here. Somebody pottering along does not get the helicopter for it, and a lone patrol car loses interest
      if (H.fresh > 0) H.fresh -= S.seen && H.seenBy ? 99 : dt;
      H.push += (clamp(S.pi ? 0.9 : S.B.V / Math.max(18, lineSpeed(profile(S.car), S.d)), 0, 1.1) - H.push) * dt * 0.2; H.slow = Math.max(0, H.slow + (H.push < 0.8 ? (S.B.V > 6 && S.seen ? dt : 0) : -dt * 2)); if (H.slow > 62 * S.heat && S.heat < 3 && S.bust < 0.05) { away(true); return; }
      H.top = S.heat > 2 ? (H.top || 0) + dt : 0; if (mild() && H.top > 50 && S.bust < 0.05 && !S.closure && !H.lock) { away(true); return; } // a normal race: a hard minute at the top level, then the road is yours again
      if (S.mode === 'roam' && H.top > 130 + 20 * S.heat && S.bust < 0.05 && !S.closure && !H.lock) { away(true); return; }
      dispatch(dt); closeRoad(dt); look(dt); if (S.heat && !S.house) caught(dt);
    }
    if (S.nick > 0) { S.nick -= dt; if (S.nick <= 0) { S.nick = 0; S.chaseCd = 40; finish(); S.chase = 0; ctx.released(); emit({ type: 'released' }); } }
    watchBlock(dt); fly(dt);
    const d0 = H.d0 ?? S.d; if (S.strips.length) spikes(d0); H.d0 = S.d;
    for (const u of S.cops) {
      take(u); if (u.out) u.outT += dt; u.planT = (u.planT || 0) - dt; if (u.daze > 0) u.daze -= dt;
      if (u.planT <= 0 && !u.out && u.job !== 'parked' && u.job !== 'shoved' && u.job !== 'wait') { u.planT = 0.05; if (u.job === 'beat') { sample(TRACK.main, u.d, W); set(u, beatX(u.dir), S.heat ? 40 : 21, W.bl - 1.1, W.br - 1.1, 0.05); if (S.heat) { u.job = 'tail'; u.lights = true; u.dir = 1; } } else plan(u, 0.05); }
      if (u.job === 'shoved' || u.job === 'wait') u.aimV = 0; if (u.daze > 0) u.aimV = 0;
      if (u.job === 'wait') { u.B.V = 0; show(u); continue; }
      roll(u, dt); show(u);
    }
    for (const u of S.posts) if (u.job !== 'parked') { u.aimV = 0; roll(u, dt); show(u); }
    collide(dt); for (const u of S.cops) { take(u); show(u); } for (const u of S.posts) { take(u); show(u); }
    // gone: wrecks and leavers once they are out of sight, and anybody who has been left behind for good
    if (((S.time * 4) | 0) !== (((S.time - dt) * 4) | 0)) {
      S.cops = S.cops.filter((u) => { const g = lead(u), far = Math.abs(g); if (u.job === 'beat') return S.beat === u; if (u.job === 'parked' || u.job === 'shoved' || u.job === 'wait') return g > -190; if (u.out) return g > -120 && far < 700; if (u.pi && g < -125 && u.B.V < S.B.V && TRACK.ways[u.pi - 1].link) { u.out = 1; return false; } /* came to grief in the tunnel: the chase goes on without him */ if ((u.job === 'trap' || free(u)) && S.B.V < 8 && S.unseen > 2 && g > 120 && !inView(u)) return false; if (u.leave || !S.heat) return !(far > 260 || (g < -60 && far > 140)); return far < (g > 0 ? 900 : 430); });
      if (H.peak >= 5 && S.seen && rnd() < 0.02) { const c = S.cops.find((u) => u.name === CAPTAIN && free(u)); if (c && Math.abs(lead(c)) < 80) say('reads', CAPTAIN, 1); }
    }
    S.lost = S.unseen; let t = 0; if (S.heat) for (const u of S.cops) { if (u.out || !u.lights || !together(u)) continue; const g = lead(u); if (g < -3.5 && g > -11) t = Math.max(t, Math.min(1, (g + 11) / 3)); } S.tail += (t - S.tail) * Math.min(1, dt * 1.6); // somebody close behind: the camera gives you room to see them
  }

  reset();
  return {
    reset, step, sight, fence: (u) => fence(u), hides: () => hides, raise, start, flag, safe, word: (kind) => say(kind, pickName(), 5),
    /** the player turned flashes off */
    calm: () => ctx.cfg().effects === 'reduced',
    /** is anybody near enough to arrest you? Then nothing puts your car back on the road for free */
    crowd: () => S.heat > 0 && (S.bust > 0 || S.nick > 0 || S.cops.some((u) => !u.out && !u.leave && together(u) && Math.hypot(lead(u), u.x - S.x) < 10)),
    /** what burst tyres do to your car: one line after the weather has had its say */
    tyres(e) { if (S.flat > 0) { e.grip *= 1 - 0.3 * Math.min(1, S.flat * 1.6); e.top = Math.min(e.top, 1 - 0.42 * Math.min(1, S.flat * 1.5)); } },
    /** test and photo hook: a chase at this level now. hold = it stays there */
    force(n, hold = false) { if (!S.heat) start('spotted', { d: S.d - 30, x: 0, V: S.B.V }); else if (!S.cops.some((u) => free(u) && u.job !== 'trap' && Math.abs(lead(u)) < 60)) add('patrol', { d: S.d - 30, x: 0, V: S.B.V }); S.heat = n; H.fresh = 0; S.heatBar = 0; H.peak = n; H.call = 0; H.blockT = 6; H.lock = hold ? 1 : 0; if (hold) S.chaseCd = 0; },
    block(kind, d, view) { sample(TRACK.main, d, W); if (kind === 'static') staticBlock(d, W.bl, W.br, view); else rollingBlock(d, W.bl, W.br); }, add,
    turn, arrive,
  };
}
/** what the page needs, five numbers and two lists, ready for a HUD */
export function policeHud(S, police) {
  const hot = S.heat > 0;
  return {
    heat: S.heat, heatBar: S.heatBar, seen: S.seen, cooldown: S.cooldown, hiding: !!S.hiding, bust: S.bust, nick: S.nick > 0, bounty: Math.round(S.bounty), chase: S.chase, takedowns: S.takedowns, flat: S.flat, radio: S.radio, bestChase: S.bestChase, bank: Math.round(S.bank || 0),
    units: S.cops.filter((u) => u.job !== 'beat' && (u.lights || u.sees) && !u.out).map((u) => ({ id: u.id, pi: u.pi, s: u.pi ? u.bs : wrap(u.d), x: u.x, role: u.role, parked: u.job === 'parked' })),
    den: S.den, house: S.house, calm: police.calm(),
    // whoever is behind you, nearest first: how far, and how far to the side
    rear: !hot || S.nick > 0 ? [] : S.cops.filter((u) => u.lights && !u.out && u.pi === S.pi).map((u) => ({ id: u.id, dist: -(S.pi ? u.bs - S.bs : u.d - S.d), side: u.x - S.x, role: u.role })).filter((u) => u.dist > 3.5 && u.dist < 80).sort((a, b) => a.dist - b.dist).slice(0, 3),
    closure: hot && S.closure && S.closure.d > S.d ? { near: !!S.closure.said, s: wrap(S.closure.d), side: S.closure.side, dist: S.closure.d - S.d } : null, hides: hot && !S.seen ? police.hides() : [], canBreak: S.bust > 0.45 && S.boost > 0.08,
  };
}
