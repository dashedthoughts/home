// REDLINE, STREET FIGHT: seven motorbikes, one lap, and everybody has fists. This file holds the rules of it: who comes alongside and when, who strikes whom, with what, and what it does.
// How a bike rides is the business of sim.js (stepDriver) as in every other race; here a rider is only told where to be (R.aim) and how fast to go at the most.
//
//   far    in the field, at his own distance from you   ·   close   on his way to somebody's elbow   ·   hold   beside him, arm back: the sign before he strikes
//   blow   his arm is out: he cannot follow any more, so lean away or brake now   ·   then he drops back or pulls away, and it is somebody else's turn
//
// Whom he is after is w.mark: 'YOU', or another rider's id. They have their own quarrels when you are not at hand, and whoever gets you out of one is owed something (w.grudge, -1 hates you .. 1 likes you).
// Timing is the whole of it. Strike him while he is still drawing back and he takes it on the arm, and answers sooner. Wait until his arm is right back (w.ripe, the last part of hold, and until his blow lands)
// and you stop him cold; if there is something in his hand it is yours then: that is the snatch.
// A hard blow shoves a man sideways (w.push). What he meets there, a car, a wall or a lamp post, does the rest. That goes for them. You are never knocked into anything.
//
// What the screen and the sound read: S.brawl, S.foe and R.brawl, and the events blow, snatch, broke, floored, alongside, taunt.
import * as TRACK from './track/circuit.js';
import { WEAPONS } from './config.js';
import { across, along } from './hits.js';
import { createLines, MOODS } from './lines.js';

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), Q = {};
/** crowd = how many may come for you at once · rest = seconds between two of them · hold = how long he shows his arm · hurt = what a punch takes from you · armed = how many of them start with something in their hand
 *  finds = how likely somebody you beat comes back with something · tough = what is added to their strength · sprint = how hard they ride the last stretch · form = how well you have to ride to keep your place without a fight (share of the best there is) · feuds = quarrels of their own at a time */
export const FIGHT = {
  chill: { crowd: 1, rest: 1.6, hold: 1.25, hurt: 0.16, armed: 2, finds: 0.2, tough: 0, sprint: 0.88, form: 0.79, feuds: 1 },
  street: { crowd: 2, rest: 1.6, hold: 0.9, hurt: 0.22, armed: 3, finds: 0.4, tough: 0.2, sprint: 0.95, form: 0.835, feuds: 1 },
  redline: { crowd: 2, rest: 0.9, hold: 0.65, hurt: 0.28, armed: 5, finds: 0.6, tough: 0.35, sprint: 0.985, form: 0.88, feuds: 2 },
};
const STEPS = ['chill', 'street', 'redline']; // the three levels of a season, in the same order
/** dur = seconds of the swing · land = when in it the blow lands · side, along = how far it reaches, metres between the two bikes · hurt = share of a rider's strength · cd = before the next · shove = how hard it sends him sideways, m/s, and for how long
 *  bad = what it does to you, times what a punch does */
export const BLOWS = {
  punch: { dur: 0.36, land: 0.11, side: 1.95, along: 1.9, hurt: 0.25, cd: 0.42, shove: [1.6, 0.22], bad: 1 }, backhand: { dur: 0.4, land: 0.13, side: 2.05, along: 1.9, hurt: 0.32, cd: 0.52, shove: [2.8, 0.3], bad: 1.2 },
  kick: { dur: 0.5, land: 0.17, side: 2.7, along: 2.1, hurt: 0.2, cd: 0.8, shove: [5.4, 0.42], bad: 1.1 },
  bat: { ...WEAPONS.bat, shove: [3.6, 0.32], bad: 1.65 }, chain: { ...WEAPONS.chain, shove: [2.6, 0.3], bad: 1.45 }, baton: { ...WEAPONS.baton, shove: [3, 0.3], bad: 1.5 },
};
/** who can take how much (a plain rider: 1) · who likes to carry what, the keenest first. One of them never does · who cannot stand whom */
const TOUGH = { kurogane: 1.3, mira: 0.95, otto: 1.1, tetsu: 1.45, sable: 1.05, juno: 0.9 }, ARMS = [['tetsu', 'bat'], ['sable', 'chain'], ['kurogane', 'bat'], ['juno', 'chain'], ['mira', 'bat']], FEUD = { kurogane: 'tetsu', tetsu: 'kurogane', mira: 'sable', sable: 'mira', otto: 'juno', juno: 'otto' };
const BESIDE = 1.5, SLOTS = [74, 54, 37, 23, 12, -9], RUN = 420, LEAD = 95; // metres: at your elbow · places in the field at the start, + is before you · the last stretch, where everybody only rides · as far as the front man gets away from you
const RIPE = 0.55, PURSE = { floor: 50, into: 25, cop: 150, snatch: 20 }, RANK = { threat: 0, again: 1, hurt: 2, win: 3, thanks: 4 }; // from this share of his hold on he is open · what lies on the road for you, times the level · which line wins when two want to talk

export function createBrawl(ctx) {
  const { S, emit, rnd, fill } = ctx, talk = createLines(rnd), you = { you: true, id: 'YOU', name: 'YOU', d: 0, x: 0, V: 0, vx: 0, w: 0.7, l: 2.1 }; let next = 0, lonely = 0, grace = 0, last = null, late = null, feud = 0, wish = null, seen = null, all = [], L = FIGHT.street, rank = 1;
  const cfg = () => ctx.cfg?.().fight || null, fighters = () => ctx.fighters?.() || (S.patrol?.length ? [...S.rivals, ...S.patrol] : S.rivals), V = () => S.B.V * Math.cos(S.B.phi), who = (id) => (id === 'YOU' ? you : all.find((o) => o.id === id) || null);
  /** the level: the season's if there is one, else how hard you asked for it. On EASY nobody comes in twos, whatever the season says */
  function setLevel() { const n = cfg()?.level, easy = ctx.difficulty() === 'chill'; rank = n != null ? clamp(n | 0, 0, 2) : Math.max(0, STEPS.indexOf(ctx.difficulty())); if (n == null && !FIGHT[ctx.difficulty()]) rank = 1; L = FIGHT[STEPS[rank]]; if (easy && rank) L = { ...L, crowd: 1, hold: Math.max(1, L.hold) }; }
  /** everything a rider needs to fight. o = what he brings: weapon, hpMax, slot, grudge */
  function join(R, o = {}) {
    const w = R.brawl || {}, hpMax = clamp(o.hpMax ?? w.hpMax ?? (R.cop ? 1.2 : (TOUGH[R.id] || 1) + L.tough), 0.6, 1.6), weapon = o.weapon ?? w.weapon ?? (R.cop ? 'baton' : null);
    R.brawl = { t: 0, dur: 0.4, side: 1, kind: 'punch', stun: 0, down: 0, phase: 'far', wait: 0, cd: 1.5, slot: -14, hit: 0, foul: 0, to: 0, foot: null, ...w, on: w.on || 1, hp: w.hp > 0 ? Math.min(w.hp, hpMax) : hpMax, hpMax, weapon, uses: weapon ? w.uses || WEAPONS[weapon].uses : 0, grudge: clamp(o.grudge ?? w.grudge ?? 0, -1, 1), mark: null, push: null, ripe: false, hurtBy: null, hurtAt: -99, owed: 0, truce: 0, falls: 0, lay: false, len: L.hold, ...(o.slot != null ? { slot: o.slot } : {}), ready: true };
    return R.brawl;
  }
  function reset(on) {
    S.foe = null; S.brawl = null; if (!on) return; setLevel(); const F = cfg(), kit = F?.kit || {}, hpMax = 1 + 0.15 * clamp(kit.armour || 0, 0, 2), mine = WEAPONS[kit.weapon] ? kit.weapon : null; next = 3; grace = lonely = 0; last = late = wish = seen = null; feud = 9; talk.reset();
    S.brawl = { t: 0, dur: 0.36, side: 1, kind: 'punch', hit: 0, cd: 0, hp: hpMax, hpMax, downs: 0, falls: 0, combo: 0, lands: 0, press: -9, was: 0, weapon: mine, uses: mine ? WEAPONS[mine].uses : 0, snatches: 0, cash: 0, form: L.form, lay: false, held: -9, beat: 0.034, want: 0, kick: false, wantAt: -9 };
    const seat = S.rivals.map((R) => [R, (R.pace || 0.95) + rnd() * 0.05]).sort((a, b) => b[1] - a[1]).map((q) => q[0]), bag = ARMS.map((a) => [a, rnd() + ARMS.indexOf(a) * 0.12]).sort((a, b) => a[1] - b[1]).slice(0, L.armed).map((q) => q[0]); // the quickest is up the road, not always the same one, and who has brought something is not always the same either
    S.rivals.forEach((R, i) => { R.aim = null; R.brawl = null; const g = F?.grudges?.[R.id] || 0, arm = bag.find((a) => a[0] === R.id); join(R, { slot: SLOTS[seat.indexOf(R) % SLOTS.length], grudge: g, weapon: arm ? arm[1] : g < -0.5 ? (rnd() < 0.5 ? 'bat' : 'chain') : null }); R.brawl.cd = i * 1.5; });
  }

  // ---- the road beside him
  /** is there road for somebody to be moved to, and nobody on it? */
  function clear(d, x, to, but) {
    TRACK.sample(TRACK.main, TRACK.wrap(d), Q); if (to > Q.br - 0.7 || to < -Q.bl + 0.7) return false; const a = Math.min(x, to) - 1.5, b = Math.max(x, to) + 1.5;
    return !ctx.others().some((o) => o !== but && !o.me && o.d - d > -9 && o.d - d < 45 && o.x > a - 0.4 && o.x < b + 0.4 && (o.d - d < 9 || o.kind !== 'rival'));
  }
  /** a lamp post stands every forty metres behind the wall, left and right in turn (as render/track3d.js puts them), except in a tunnel, under a deck and on the mountain */
  function post(d, side) {
    const P = TRACK.main; if (TRACK.SCENE?.pass || TRACK.inTunnel(0, d) || TRACK.DISTRICTS[TRACK.districtAt(P, TRACK.wrap(d))]?.roof) return false; let s = TRACK.wrap(d); if (P.twin) { s = P.L - s; side = -side; }
    const G = P.L / Math.round(P.L / 38), u = (((s - (side > 0 ? G / 2 : 0)) % G) + G) % G; return Math.min(u, G - u) < 3;
  }
  /** a blow sends him sideways. A light one only where there is room; a hard one sends him wherever that is, and he had better hope for road. Never into you */
  function shove(R, dir, K, by, hard) {
    const [v, t] = K.shove, far = v * t; if (!hard && !clear(R.d, R.x, R.x + dir * (far + 0.3), R)) return; if (!by.you && Math.abs(R.d - S.d) < 5 && (S.x - R.x) * dir > 0 && (S.x - R.x) * dir < far + 1.4) return;
    R.vx += dir * v * 0.8; R.brawl.push = { t, v: dir * v, dir, by, hard, reel: hard ? 0.35 + v * 0.11 : 0 };
  }
  /** he is on his way sideways: is there anything there? Out of a hard one he reels on for a moment with both hands full, and goes straight into whatever is in front of him there */
  function sent(R, dt) {
    const w = R.brawl, p = w.push, dir = p.dir; if (p.t > 0) p.t -= dt; else { p.v = 0; p.reel -= dt; } if ((p.t <= 0 && p.reel <= 0) || w.down || R.loose > 0) { w.push = null; if (w.phase === 'far') R.aim = null; return; }
    R.aim ||= { x: 0, v: 0 }; R.aim.x = R.tx = R.x; R.aim.v = p.v; R.think = 0.1; R.plan = null; R.defend = 0; if (!p.hard || R.V < 8) return;
    TRACK.sample(TRACK.main, TRACK.wrap(R.d), Q); if (p.v && dir * R.x > (dir > 0 ? Q.wr + Q.gr : Q.wl + Q.gl) - R.w / 2 - 0.35) { const at = post(R.d, dir) ? 'post' : 'wall'; crash(R, dir, 0, 0.45, 'stone'); floor(R, dir, p.by, at); return; }
    for (const o of ctx.others()) {
      if (o.me || o.brawl || o === R || (o.pi || 0) !== 0 || (o.x - R.x) * dir <= (p.v ? 0 : -9) || (!p.v && (o.d < R.d || R.V - o.V < 4)) || Math.abs(o.x - R.x) > (across(o) + R.w) / 2 + 0.22 || Math.abs(o.d - R.d) > (along(o) + R.l) / 2 + 0.25 + (p.v ? 0 : 0.25)) continue;
      crash(R, dir, clamp(o.d - R.d, -1, 1), 0.5, 'car'); if (o.cruise != null) { o.hit ||= 0.001; o.vx += dir * 1.1; o.yawR += (o.d > R.d ? -1 : 1) * dir * 0.22; } /* whoever drives it stops where he can */ if (o.V < 0) R.V *= 0.3; else if (o.d > R.d + 1) R.V = Math.min(R.V, o.V * 0.85); else R.V *= 0.8; R.vx = -dir * 1.5; floor(R, dir, p.by, 'traffic'); w.to = -dir; return; // he bounces off it, back towards the road he came from
    }
  }
  const crash = (R, dir, ds, sev, mat) => emit({ type: 'clash', ds, x: R.x + (dir * R.w) / 2, ns: 0, nx: dir, cs: ds, cx: (dir * R.w) / 2, h: 0, slip: R.V * 0.6, sev, pi: 0, s: R.d, mat });

  // ---- what is said
  /** he has something to say: in a moment (after), and not at all if it cannot be said soon */
  function tell(R, about, after = 0) { if (wish && RANK[wish.about] > RANK[about]) return; wish = { R, about, at: S.time + after, till: S.time + after + (RANK[about] > 1 ? 3.5 : 0.3) }; }
  function speak() {
    if (!wish || S.time < wish.at) return; const { R, about } = wish; if (S.time > wish.till || Math.abs(R.d - S.d) > 90 || !all.includes(R)) { wish = null; return; } if (!talk.ready(S.time)) return;
    wish = null; const line = talk.say(R, about, S.time); if (line) emit({ type: 'taunt', id: R.id, name: R.name, line, mood: MOODS[about] });
  }

  // ---- what a blow does
  const sour = (R, by) => { R.brawl.grudge = clamp(R.brawl.grudge + by, -1, 1); }, spend = (w, name) => { if (!w.weapon || --w.uses > 0) return; const weapon = w.weapon; w.weapon = null; w.uses = 0; emit({ type: 'broke', by: name, weapon }); };
  /** back into the field. If he got one in he comes out of it in front of you, else he goes back to the side of you he came from: to be past somebody you have to put him down, or outride him */
  function leave(R, won = false) {
    const w = R.brawl, his = w.mark === 'YOU'; w.phase = 'far'; w.mark = null; w.ripe = false; w.cd = 3.5 + rnd() * 2.5 + 1.2 * w.grudge; if (his) { const q = 9 + rnd() * 9; w.slot = won ? Math.max(w.slot, q) : w.slot > 0 ? Math.max(q, w.slot * 0.6) : Math.min(-q, w.slot * 0.6); next = Math.max(next, L.rest * (0.7 + rnd() * 0.6)); } if (!w.push) R.aim = null;
  }
  /** he is off. by = whoever did it, into = what he met */
  function floor(R, side, by, into = null) {
    const w = R.brawl, f = S.brawl, from = w.mark; leave(R); w.t = w.stun = 0; w.push = null; R.aim = null; w.down = 1e-4; w.side = side; w.hp = 0; w.to = side; w.falls++; R.plan = null; R.boost = R.defend = 0; if (by.you) { f.downs++; f.cash += (R.cop ? PURSE.cop : PURSE.floor) * (1 + rank) + (into ? PURSE.into : 0); fill(0.4); sour(R, -0.35); }
    emit({ type: 'floored', who: R.name, by: by.name, id: R.id, side, n: by.you ? f.downs : w.falls, into }); if (by.you) { saved(R, from, 2); if (!wish || wish.about !== 'thanks') tell(R, 'hurt', 0.7); }
  }
  /** you struck somebody who was after somebody else, or had just hurt him: that one saw it */
  function saved(R, from, much) {
    for (const o of all) { const w = o.brawl; if (o === R || o.cop || w.down || Math.abs(o.d - S.d) > 70 || !(from === o.id || (w.hurtBy === R.id && S.time - w.hurtAt < 8))) continue; w.owed += much; if (w.owed < 2) continue; w.owed = 0; w.hurtBy = null; w.truce = S.time + 20; sour(o, 0.45); if (w.mark === 'YOU') leave(o); tell(o, 'thanks', 0.8); }
  }
  /** somebody strikes a rider */
  function take(R, by, kind, side, hurt, hard, stun = 0.75) {
    const w = R.brawl, K = BLOWS[kind], from = w.mark; w.hp -= hurt; w.stun = stun; w.t = 0; w.foul++; w.wait = 0; w.ripe = false; if (w.phase === 'hold' || w.phase === 'blow') w.phase = 'close'; w.hurtBy = by.id; w.hurtAt = S.time;
    emit({ type: 'blow', by: by.name, on: R.name, id: R.id, side, kind, hard }); shove(R, side, K, by, hard); if (by.you) { sour(R, -0.08); if (w.hp > 0.02) saved(R, from, 1); } if (w.hp <= 0.02) floor(R, side, by);
  }

  // ---- your hands
  const WITH = 3.4, reach = (side) => { let best = null, far = WITH; for (const R of all) { const dx = (R.x - S.x) * side; if (!R.brawl.down && dx > 0.2 && dx < far && Math.abs(R.d - S.d) < 2.5) { far = dx; best = R; } } return best; };
  /** one press: whatever you hold, or your fist, and the second quick one the same way comes back as the back of your hand. A boot for somebody further off, and for a double press */
  function swing(side, boot) {
    const f = S.brawl, o = reach(side), dx = o ? Math.abs(o.x - S.x) : 0, arm = f.weapon, long = BLOWS[arm || 'punch'].side - (arm || o?.brawl.weapon ? 0.05 : 0.25), kind = boot || dx > long ? 'kick' : arm || (f.was === side && f.kind === 'punch' && S.time - f.press < 1.1 ? 'backhand' : 'punch'), K = BLOWS[kind];
    f.press = S.time; f.was = side; f.t = f.dur = K.dur; f.side = side; f.kind = kind; f.hit = 0; f.cd = K.cd; f.open = true;
  }
  /** a key, a thumb or a pad says "pressed" in every picture for as long as it is down. A new press begins after a gap longer than a picture takes (f.beat) */
  function presses(input) {
    const f = S.brawl, side = input.punchL ? -1 : input.punchR ? 1 : 0; input.punchL = input.punchR = false; if (!side) return; const gap = S.time - f.held, fresh = gap > f.beat * 1.7 + 0.004 || side !== f.from; f.beat = gap < 0.075 && gap > 0.004 ? Math.min(f.beat * 1.1, gap) : f.beat; f.held = S.time;
    if (fresh) { f.kick = side === f.from && S.time - f.first < 0.36 && f.t > 0; f.want = side; f.wantAt = f.first = S.time; f.from = side; } else if (f.cd <= 0 && !f.want) { f.want = side; f.wantAt = S.time; f.kick = false; } // held down it goes on
  }
  function mine(dt, racing, input) {
    const f = S.brawl; f.cd -= dt; presses(input); if (f.want && S.time - f.wantAt > (f.kick ? 0.5 : 0.16)) f.want = 0; // pressed a breath too early it still counts
    if (f.want && racing && !S.down && !S.pi && f.cd <= (f.kick ? 0.08 : 0)) { const s = f.want; f.want = 0; swing(s, f.kick); f.kick = false; }
    if (f.t <= 0) return; f.t = Math.max(0, f.t - dt); const K = BLOWS[f.kind]; if (!f.open || f.dur - f.t < K.land) return; f.open = false;
    const R = reach(f.side); if (!R || Math.abs(R.x - S.x) > K.side || Math.abs(R.d - S.d) > K.along) { f.combo = 0; return; }
    const w = R.brawl, ripe = w.ripe || w.t > 0, guard = w.phase === 'hold' && !ripe, hard = f.kind !== 'punch' || ripe || f.combo > 1, held = w.weapon; f.hit = 1; f.lands++; f.combo++; S.shake = Math.max(S.shake, hard ? 0.2 : 0.12); if (f.kind === f.weapon) spend(f, 'YOU');
    if (guard && f.kind !== 'kick') { w.hp = Math.max(0.05, w.hp - K.hurt * 0.4); w.wait = Math.max(w.wait, w.len * RIPE); w.foul++; f.combo = 0; sour(R, -0.04); emit({ type: 'blow', by: 'YOU', on: R.name, id: R.id, side: f.side, kind: f.kind, hard: false, guard: true }); return; } // too early: on the arm, and now it is coming
    if (held && ripe && f.kind !== 'kick') { // his arm is right back and you are inside it
      const uses = w.uses; w.weapon = null; w.uses = 0; if (!f.weapon || uses > f.uses) { f.weapon = held; f.uses = uses; f.snatches++; f.cash += PURSE.snatch * (1 + rank); sour(R, -0.15); emit({ type: 'snatch', by: 'YOU', from: R.name, id: R.id, weapon: held }); } else emit({ type: 'broke', by: R.name, weapon: held }); take(R, you, f.kind, f.side, K.hurt, true, 1.1); return;
    }
    take(R, you, f.kind, f.side, K.hurt * (ripe ? 1.3 : 1), hard, ripe ? 1 : 0.75);
  }
  /** his blow lands, or it does not */
  function struck(R) {
    const w = R.brawl, f = S.brawl, B = S.B, K = BLOWS[w.kind], T = who(w.mark); if (!T || Math.abs(R.x - T.x) > K.side || Math.abs(R.d - T.d) > K.along || (T.x - R.x) * w.side < 0) return; const hard = w.kind !== 'punch';
    if (!T.you) { if (T.brawl.down) return; w.hit = 1; if (w.kind === w.weapon) spend(w, R.name); take(T, R, w.kind, w.side, K.hurt * 0.7, hard); return; }
    if (S.down || S.safe > 0) return; w.hit = 1; f.combo = 0; f.hp = Math.max(0, f.hp - L.hurt * K.bad * (1 - 0.15 * w.grudge)); B.V *= 0.95; S.shake = Math.max(S.shake, 0.3); B.wob = Math.max(B.wob || 0, 0.4 + 0.3 * (1 - f.hp / f.hpMax)); emit({ type: 'blow', by: R.name, on: 'YOU', id: R.id, side: w.side, kind: w.kind, hard }); if (w.kind === w.weapon) spend(w, R.name);
    if (clear(S.d, S.x, S.x + w.side * 1.3, R)) ctx.push(w.side * (hard ? 2.4 : 1.7)); if (f.hp <= 0) { f.falls++; grace = 3.5; ctx.fall(w.side); emit({ type: 'floored', who: 'YOU', by: R.name, id: R.id, side: w.side, n: f.falls, into: null }); sour(R, 0.25); tell(R, 'win', 0.5); }
  }

  // ---- down and up again
  /** down on his side and sliding towards the edge of the road, then up again and after you */
  function slide(R, dt) {
    const w = R.brawl; w.down += dt; TRACK.sample(TRACK.main, TRACK.wrap(R.d), Q); R.V = Math.max(0, R.V - (w.down < 1.2 ? 8.5 : 15) * dt); R.brake = false; R.beta *= Math.exp(-dt * 3); R.yaw *= Math.exp(-dt * 3); R.yawR = 0;
    const edge = Q.bl - 0.9, k = Math.min(1, R.V / 10); R.vx = clamp(w.to * edge - R.x, -3.2, 3.2) * k; R.x += R.vx * dt; R.d += R.V / Math.max(0.5, 1 - R.x * Q.k) * dt; R.tx = R.x; R.think = R.loose = R.hit = 0;
    if (w.down > 2.2 && R.V < 17) { w.down = 0; R.vx = 0; }
  }
  /** on his wheels again, however he got there. Whoever has been put down by you comes back sooner, and maybe with something he found */
  function up(R) {
    const w = R.brawl; w.lay = false; w.hp = w.hpMax * 0.85; w.cd = 3 + 2 * w.grudge + rnd(); w.slot = -10 - rnd() * 8; w.back = S.time; w.hurtBy = null; w.owed = 0; if (R.cop) { w.weapon = 'baton'; w.uses = WEAPONS.baton.uses; } else if (w.grudge < -0.3 && rnd() < L.finds) { w.weapon = rnd() < 0.55 ? 'bat' : 'chain'; w.uses = WEAPONS[w.weapon].uses; }
  }

  // ---- who goes for whom
  const taken = (id, s, but) => all.some((o) => o !== but && o.brawl.mark === id && o.brawl.phase !== 'far' && o.brawl.on === s), fits = (T, s) => { TRACK.sample(TRACK.main, TRACK.wrap(T.d), Q); return T.x + s * BESIDE < Q.br - 0.9 && T.x + s * BESIDE > -Q.bl + 0.9; };
  /** go to somebody's elbow: the side he is on already, else the other one. False if there is no room */
  function goFor(R, T) { const his = R.x > T.x ? 1 : -1, ok = (s) => fits(T, s) && !taken(T.id, s, R), side = ok(his) ? his : ok(-his) ? -his : 0; if (!side) return false; Object.assign(R.brawl, { phase: 'close', mark: T.id, on: side, wait: 0, foul: 0, ripe: false }); R.plan = null; R.defend = 0; return true; }
  /** somebody at your elbow, or on his way there */
  function engaged(R, dt, quiet) {
    const w = R.brawl, T = who(w.mark), me = !!T?.you; if (!T || R.loose > 0 || (me ? quiet : T.brawl.down || Math.abs(T.d - R.d) > 45 || S.end - R.d < RUN)) { leave(R); return; }
    const g = R.d - T.d, side0 = w.on; if (w.phase === 'close' && Math.abs(g) > 4 && (R.x - T.x) * side0 < -0.8 && fits(T, -side0) && !taken(T.id, -side0, R)) w.on = -side0; const side = w.on; w.wait += dt; // he comes on the side he is on
    if (w.stun > 0) { w.stun -= dt; if (w.stun <= 0 && w.foul > 1 && rnd() < (w.grudge < -0.5 ? 0.45 : 0.75)) { leave(R); return; } } // twice is enough for most of them: he drops back to think about it
    if (w.phase === 'blow') { if (w.t > 0) return; if (w.hit && me && w.grudge < -0.25 && rank && !w.twice && rnd() < 0.5) { w.twice = true; w.phase = 'close'; w.wait = 3; } else { w.twice = false; leave(R, me && w.hit > 0); } return; } // somebody with a score to settle does not leave it at one
    if (Math.abs(g) > 24) { if (!w.push) R.aim = null; w.wait -= dt * 0.6; if (me && Math.abs(g) > 42 && w.wait > 1.2) { leave(R); w.cd = 0.5; return; } /* he does not keep the place from somebody who could be here sooner */ } else { R.aim ||= { x: 0, v: 0 }; R.aim.x = T.x + side * BESIDE; R.aim.v = T.vx; } /* until he is near he rides his own line, round whatever is in the way */ const out = (R.x - T.x) * side, near = Math.abs(g) < 1.8 && out > 0.85 && out < 2.6;
    if (w.phase === 'close') {
      if (near && w.stun <= 0) {
        const r = rnd(); w.phase = 'hold'; w.wait = 0; w.side = -side; w.kind = w.weapon && out < BLOWS[w.weapon].side ? w.weapon : out > 1.85 || r < 0.2 ? 'kick' : r < 0.42 ? 'backhand' : 'punch'; w.len = me ? Math.max(0.5, L.hold * (1 + 0.2 * w.grudge)) + (w.kind === w.weapon ? 0.15 : 0) : 0.55;
        if (me) { emit({ type: 'alongside', who: R.name, id: R.id, side, kind: w.kind }); if (rnd() < 0.55) tell(R, w.falls && w.grudge < 0 ? 'again' : 'threat'); }
      } else if (w.wait > 6.5) leave(R);
    } else if (Math.abs(g) > 3.5 || Math.abs(R.x - T.x) > 3.4) { w.phase = 'close'; w.wait = 3; w.ripe = false; } // you shook him off: he tries once more
    else { w.ripe = w.wait > w.len * RIPE; if (w.wait > w.len) { w.phase = 'blow'; w.t = w.dur = BLOWS[w.kind].dur; w.hit = 0; } }
  }
  /** their own quarrels, where you can see them: two who are near each other and have nothing to do with you just now */
  function quarrel(dt, quiet) {
    feud -= dt; if (feud > 0 || all.filter((o) => o.brawl.mark && o.brawl.mark !== 'YOU').length >= L.feuds) return; feud = 1.2; let best = 0, A = null, B = null;
    for (const a of all) { const w = a.brawl; if (w.down || w.phase !== 'far' || w.stun > 0 || a.loose > 0 || Math.abs(a.d - S.d) > 130 || (!quiet && Math.abs(a.d - S.d) < 14)) continue; for (const b of all) { const q = b.brawl, g = Math.abs(a.d - b.d); if (a === b || q.down || q.mark || g > 34 || (a.cop && b.cop)) continue; const c = 1 + (FEUD[a.id] === b.id ? 1.5 : 0) + (w.hurtBy === b.id ? 2.5 : 0) + (a.cop || b.cop ? 0.8 : 0) - g / 20 + rnd() * 1.5; if (c > best) { best = c; A = a; B = b; } } }
    if (A && goFor(A, B)) feud = 3.5 + rnd() * 3.5;
  }
  /** where everybody would like to be in the field. Ride better than they expect and you come up on them, worse and they come past */
  function places(dt, left) {
    const f = S.brawl; if (!S.down && !S.pi) f.form += (clamp(V() / Math.max(8, ctx.speed ? ctx.speed(null) : V() / 0.85), 0, 1.05) - f.form) * Math.min(1, dt / 12); let near = null, far = 1e9; if (lonely > 2) for (const R of all) { const g = Math.abs(R.d - S.d); if (!R.brawl.down && !R.cop && g < far) { far = g; near = R; } }
    const lead = 38 + (LEAD - 38) * clamp((left - 600) / 1600, 0, 1); // towards the end the front man is there to be had
    for (const R of S.rivals) { const w = R.brawl; if (w.phase !== 'far' || w.down) continue; let v = clamp((L.form + ((R.pace || 0.955) - 0.955) * 0.7 - f.form) * 26, -1.7, 1.5); if (R === near && Math.abs(w.slot) > 11) v = -Math.sign(w.slot) * 7; else if (Math.abs(w.slot) < 8) v = (v < 0 ? -1 : 1) * 4; w.slot = clamp(w.slot + v * dt, -46, lead); }
  }
  /** the one who matters: whoever is after you, else the nearest within 14 metres. He stays the one for a moment, so that the name does not flicker */
  function foe() {
    let pick = null, best = 14; for (const R of all) { const w = R.brawl, g = Math.hypot(R.d - S.d, (R.x - S.x) * 0.5), c = g - (w.mark === 'YOU' ? 6 : 0) - (seen?.R === R ? 2.5 : 0); if (g < 14 && c < best && (!w.down || (seen?.R === R && w.down < 1.2))) { best = c; pick = R; } }
    if (!pick || S.down) { seen = S.foe = null; return; } if (seen?.R !== pick) { seen = { R: pick }; S.foe = {}; } const w = pick.brawl, o = S.foe; o.id = pick.id; o.name = pick.name; o.hp = clamp(w.hp / w.hpMax, 0, 1); o.weapon = w.weapon; o.side = pick.x < S.x ? -1 : 1; o.near = Math.hypot(pick.d - S.d, pick.x - S.x); o.cop = !!pick.cop; o.ripe = !!w.ripe && w.mark === 'YOU';
  }

  /** once a step, before anybody moves */
  function step(dt, racing, input) {
    const f = S.brawl, left = S.end - S.d; all = fighters(); for (const R of all) if (!R.brawl?.ready) join(R); you.d = S.d; you.x = S.x; you.V = V(); you.vx = S.B.V * Math.sin(S.B.phi); you.w = S.car.w; you.l = S.car.l;
    mine(dt, racing, input); if (S.down) { if (!f.lay) { f.lay = true; f.weapon = null; f.uses = f.t = f.want = f.combo = 0; } grace = Math.max(grace, 2); if (f.hp <= 0) f.hp = f.hpMax * 0.7; } else { f.lay = false; grace -= dt; f.hp = Math.min(f.hpMax, f.hp + dt * 0.015); }
    if (racing && !S.pi && S.d - S.from > 200 && left > RUN + 200) S.rivals.forEach((R, i) => { // lost in the dark behind you: the next one out of it is nearer. Never closer than your mirror shows
      if (R.d < S.d - 38 && !R.brawl.down && R.loose > 0) { R.loose = R.hit = R.yaw = R.yawR = R.vx = 0; R.V = Math.max(R.V, Math.min(V(), 0.8 * (ctx.speed ? ctx.speed(R) : 30))); } // and a knock he takes back there costs him a moment, not the race
      const to = S.d - 88 - i * 7; if (R.d < S.d - 125 && !R.brawl.down && !ctx.others().some((o) => o !== R && Math.abs(o.d - to) < 9)) { R.d = to; R.x = R.tx = clamp(TRACK.lineAt(to), -3, 3); R.vx = R.think = R.loose = R.hit = R.yaw = R.yawR = 0; R.V = Math.max(R.V, Math.min(V(), 45)); }
    });
    if (lonely > 3 && left > RUN + 200) { let N = null; for (const R of S.rivals) if (!R.brawl.down && !(R.loose > 0) && (!N || Math.abs(R.d - S.d) < Math.abs(N.d - S.d))) N = R; const to = S.d - 48; if (N && (N !== late || lonely > 7) && N.d < to - 6 && !ctx.others().some((o) => o !== N && Math.abs(o.d - to) < 7)) { late = N; N.d = to; N.x = N.tx = clamp(TRACK.lineAt(to), -3, 3); N.vx = N.think = N.hit = N.yaw = N.yawR = 0; N.V = Math.max(N.V, Math.min(V() + 4, 50)); N.brawl.cd = 0; } } else if (!lonely) late = null; // still nobody: one of them is nearer than you thought
    const quiet = !racing || S.pi || S.down || grace > 0 || left < RUN; next -= dt; let busy = 0, by = false;
    for (const R of all) {
      const w = R.brawl; w.cd -= dt * (lonely > 3 ? 3 : 1); if (w.down) { if (!w.lay) { w.lay = true; w.weapon = null; w.uses = 0; w.phase = 'far'; w.mark = null; w.ripe = false; w.push = null; R.aim = null; } continue; } if (w.lay) up(R);
      if (Math.abs(R.d - S.d) < 2.5 && Math.abs(R.x - S.x) < 2.8) by = true; w.hp = Math.min(w.hpMax, w.hp + dt * (w.phase === 'far' ? 0.035 : 0.015)); const was = w.t; w.t = Math.max(0, w.t - dt); const K = BLOWS[w.kind]; if (was > 0 && w.dur - was < K.land + 0.06 && w.dur - w.t >= K.land + 0.06) struck(R);
      if (w.phase === 'far') { if (w.stun > 0) w.stun -= dt; } else { if (w.mark === 'YOU') busy++; engaged(R, dt, quiet); } if (w.push) sent(R, dt);
    }
    if (racing) { places(dt, left); if (left > RUN) quarrel(dt, quiet); speak(); } foe();
    lonely = by || quiet ? 0 : lonely + dt; if (lonely > 3) next = Math.min(next, 0.2); // nobody at your elbow for a while: the next one does not wait his turn
    if (quiet || next > 0 || busy >= L.crowd + (lonely > 4.5 && L.crowd > 1 ? 1 : 0)) return; // the ones on their way stand in each other's way: one more may come
    let pick = null, best = 1e9; const open = lonely > 3 ? 30 : 0; for (const R of all) { const w = R.brawl, g = R.d - S.d, a = Math.abs(g); if (w.down || w.phase !== 'far' || w.cd > (lonely > 4 ? 12 : 0) || (w.truce > S.time && lonely < 8) || R.loose > 0 || a > (g > 0 ? 26 - 18 * w.grudge : 48) + open) continue; const c = a + 22 * w.grudge + (R === last && lonely < 5 ? 40 : 0) - (R.cop ? 8 : 0); if (c < best) { best = c; pick = R; } }
    if (!pick || !goFor(pick, you)) return; last = pick; next = L.rest;
  }
  /** the most he may do now: in the field he keeps his distance from you, at somebody's elbow he keeps that one's pace, on the last stretch he rides for himself. Nobody up the road stops to wait for you: he only takes it easy */
  const ahead = (R) => { let n = 0; for (const o of S.rivals) if (o !== R && !o.brawl.down && o.d > S.d - 60 && o.d < R.d) n++; return n < 2; }; // one of the two nearest up the road, when you are far behind them all
  function cap(R) {
    const w = R.brawl, g = R.d - S.d, v = V(); if (S.end - S.d < RUN || S.done || S.over) { R.chase = false; return 999; } R.chase = R.chase ? g < -16 : g < -30; /* left behind: he comes after you with all he has */
    if (w.phase !== 'far') { const T = who(w.mark), q = T ? R.d - T.d : 0, u = T ? T.V : v; return w.phase === 'blow' ? Math.max(8, u - q) : Math.max(8, u + clamp(-q * 0.9, -13, T?.you && lonely > 3 ? 21 : 16)); }
    const easy = g > 6 || v < 15 ? (lonely > 3 || S.down || grace > 0 ? (g < 70 ? 0.5 : ahead(R) ? 0.36 : 0.62) : 0.7) * (ctx.speed ? ctx.speed(R) : 0) : 12; return Math.max(12, easy, v + clamp((w.slot * clamp(v / 45, 0.5, 1.3) - g) * 0.25, -12, 18)); // a distance on the road is a time: in a hairpin it is a few lengths, flat out it is a hundred metres
  }
  /** how hard he rides: to stay with you he may use all the bike has, and a breath more when he is out of your sight */
  const pace = (R, own) => (S.end - S.d < RUN ? Math.max(own, L.sprint + ((R.pace || 0.955) - 0.955) * 0.5) : R.d - S.d < -90 || (lonely > 2 && R.d - S.d < -25) ? (lonely > 3 ? 1.2 : 1.1) : 1.02);
  /** what the end of a race is told besides: the purse, and who thinks what of you now */
  const tally = () => ({ cash: S.brawl.cash, snatches: S.brawl.snatches, grudges: Object.fromEntries(S.rivals.map((R) => [R.id, +R.brawl.grudge.toFixed(2)])) });
  return { reset, join, step, slide, cap, pace, clear, tally };
}
