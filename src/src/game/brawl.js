// REDLINE, STREET FIGHT: seven motorbikes, one lap, and everybody has fists. This file holds the rules of it: who comes alongside and when, who strikes whom, with what, and what it does.
// How a bike rides is the business of sim.js (stepDriver) as in every other race; here a rider is only told where to be (R.aim) and how fast to go at the most.
//
//   far    in the field, at his own distance from you   ·   close   on his way to somebody's elbow   ·   hold   beside him, arm back: the sign before he strikes
//   blow   his arm is out: he cannot follow any more, so lean away or brake now   ·   then he drops back or pulls away, and it is somebody else's turn
//
// A blow lands where a fist, a boot, a bat really gets to (BLOWS.side), and nowhere else. So that this makes nothing harder, the two bikes are drawn together for as long as an arm is back or on its way (draw):
// he does most of it, you a hand's breadth, and never towards a car or a wall. Steer away from him and it lets go of you both.
// Whom he is after is w.mark: 'YOU', or another rider's id. They have their own quarrels when you are not at hand, and whoever gets you out of one is owed something (w.grudge, -1 hates you .. 1 likes you).
// Timing is the whole of it. Strike him while he is still drawing back and he takes it on the arm, and answers sooner. Wait until his arm is right back (w.ripe, the last part of hold, and until his blow lands)
// and you stop him cold; if there is something in his hand it is yours then: that is the snatch. The red sign (w.sign, fight-hud.js) says when: whoever strikes as it lights up finds him open.
// A hard blow shoves a man sideways (w.push). What he meets there, a car, a wall or a lamp post, does the rest. That goes for them. You are never knocked into a car. A barrier you only scrape along,
// unless somebody has just struck you towards it, hard, and there is not much left of you (WALLED).
//
// What the picture reads besides: S.brawl.at = the man your blow is meant for (the rider himself, with his d and x), R.brawl.at = 'YOU' or the rider whom his is meant for. null = nobody.
// What the screen and the sound read: S.brawl, S.foe and R.brawl, and the events blow, snatch, broke, floored, alongside, taunt.
import * as TRACK from './track/circuit.js';
import { WEAPONS, STAKES } from './config.js';
import { across, along } from './hits.js';
import { createLines, MOODS } from './lines.js';

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), Q = {};
/** crowd = how many may come for you at once · rest = seconds between two of them · hold = how long he shows his arm · hurt = what a punch takes from you · armed = how many of them start with something in their hand
 *  finds = how likely somebody you beat comes back with something · tough = what is added to their strength · sprint = how hard they ride the last stretch · form = how well you have to ride to keep your place without a fight (share of the best there is) · feuds = quarrels of their own at a time */
export const FIGHT = {
  chill: { crowd: 1, rest: 1.6, hold: 1.25, hurt: 0.145, armed: 2, finds: 0.2, tough: 0, sprint: 0.88, form: 0.79, feuds: 1 },
  street: { crowd: 2, rest: 2.2, hold: 0.9, hurt: 0.2, armed: 3, finds: 0.4, tough: 0.2, sprint: 0.95, form: 0.83, feuds: 1 },
  redline: { crowd: 2, rest: 1.2, hold: 0.65, hurt: 0.255, armed: 5, finds: 0.6, tough: 0.35, sprint: 0.985, form: 0.875, feuds: 2 },
};
const STEPS = ['chill', 'street', 'redline']; // the three levels of a season, in the same order
/** dur = seconds of the swing · land = when in it the blow lands: when the arm is out (render/fight.js) · side, along = how far it reaches, metres between the two bikes, measured on the figures: an arm ends 0.95 m from the middle of his bike, and the other one begins 0.3 m before the middle of his
 *  from = as far off as he may be when it begins · hurt = share of a rider's strength · cd = before the next · shove = how hard it sends him sideways, m/s, and for how long
 *  bad = what it does to you, times what a punch does */
export const BLOWS = {
  punch: { dur: 0.36, land: 0.145, side: 1.3, along: 0.95, from: 1.95, hurt: 0.25, cd: 0.42, shove: [1.6, 0.22], bad: 1 }, backhand: { dur: 0.4, land: 0.16, side: 1.3, along: 0.95, from: 2.05, hurt: 0.32, cd: 0.52, shove: [2.8, 0.3], bad: 1.2 },
  kick: { dur: 0.5, land: 0.2, side: 1.35, along: 0.8, from: 2.7, hurt: 0.2, cd: 0.8, shove: [5.65, 0.42], bad: 1.1 },
  bat: { ...WEAPONS.bat, shove: [3.6, 0.32], bad: 1.65 }, chain: { ...WEAPONS.chain, shove: [2.6, 0.3], bad: 1.45 }, baton: { ...WEAPONS.baton, shove: [3, 0.3], bad: 1.5 },
};
/** who can take how much (a plain rider: 1) · who likes to carry what, the keenest first. One of them never does · who cannot stand whom */
const TOUGH = { kurogane: 1.3, mira: 0.95, otto: 1.1, tetsu: 1.45, sable: 1.05, juno: 0.9 }, ARMS = [['tetsu', 'bat'], ['sable', 'chain'], ['kurogane', 'bat'], ['juno', 'chain'], ['mira', 'bat']], FEUD = { kurogane: 'tetsu', tetsu: 'kurogane', mira: 'sable', sable: 'mira', otto: 'juno', juno: 'otto' };
export const BESIDE = 1.12; // metres between two bikes at each other's elbow
/** a rival's blow lands so many seconds later in its swing than yours: the picture has to know it as well (render/world.js) */
export const LATE = 0.03;
/** No two bikes are ever in one another. room = metres between their middles, along = metres one may be ahead · his, yours = m/s at which it parts them, on top of what brings them together: he goes, and only where he has nowhere to go do you */
const APART = { room: 0.82, along: 1.6, his: 4, yours: 2 };
const SLOTS = [74, 54, 37, 23, 12, -9], RUN = 420, LEAD = 95; // metres: places in the field at the start, + is before you · the last stretch, where everybody only rides · as far as the front man gets away from you
/** the two drawn together. back = share of a swing in which the arm is only going back: there it waits for him, wait seconds at the most · along = metres he may be ahead or behind · keep = as near as it brings them · his, yours = m/s sideways, at the most · up = m/s along the road · off = m/s away from him, and it lets go; slip = the same when the blow is his · gain = how soon it has them */
const DRAW = { back: 0.26, wait: 0.26, along: 2.2, keep: 1.08, his: 3, yours: 0.8, up: 4.5, off: 3.2, slip: 1.6, gain: 22 };
/** strength comes back by itself, a share of a second: riding alone, at somebody's elbow, and only this long after the last blow */
const HEAL = { alone: 0.016, close: 0.006, after: 6 };
/** struck towards a barrier, you go down there: within so many seconds of a hard blow, with less than this share of your strength left, and only if you really ride into it, m/s */
const ARRIVE = 5; // m/s2: whoever comes up to you after a quiet while is only as much faster as he can brake off again. Else he shoots past, and the wait begins anew
const WALLED = { t: 0.9, left: 0.45, into: 2.2 };
const RIPE = 0.55, SIGN = 0.14 /* seconds before that the sign lights up: no more than the quickest blow needs to land, so nobody who waits for it is ever too early */, PURSE = { into: 0.5, cop: 3, snatch: 0.4 }, RANK = { threat: 0, again: 1, siren: 1, hurt: 2, win: 3, thanks: 4 }; // from this share of his hold on he is open · what somebody on the ground is worth is STAKES.knock: a share more if he met something, times three for a policeman, a share of it for a weapon · which line wins when two want to talk

export function createBrawl(ctx) {
  const { S, emit, rnd, fill } = ctx, talk = createLines(rnd), you = { you: true, id: 'YOU', name: 'YOU', d: 0, x: 0, V: 0, vx: 0, w: 0.7, l: 2.1 }; let next = 0, lonely = 0, grace = 0, last = null, late = null, feud = 0, wish = null, seen = null, hitOn = null, all = [], L = FIGHT.street, rank = 1;
  const cfg = () => ctx.cfg?.().fight || null, fighters = () => ctx.fighters?.() || (S.patrol?.length ? [...S.rivals, ...S.patrol] : S.rivals), V = () => S.B.V * Math.cos(S.B.phi), who = (id) => (id === 'YOU' ? you : all.find((o) => o.id === id) || null);
  /** the level: the season's if there is one, else how hard you asked for it. On EASY nobody comes in twos, whatever the season says */
  function setLevel() { const n = cfg()?.level, easy = ctx.difficulty() === 'chill'; rank = n != null ? clamp(n | 0, 0, 2) : Math.max(0, STEPS.indexOf(ctx.difficulty())); if (n == null && !FIGHT[ctx.difficulty()]) rank = 1; L = FIGHT[STEPS[rank]]; if (easy && rank) L = { ...L, crowd: 1, hold: Math.max(1, L.hold) }; }
  /** everything a rider needs to fight. o = what he brings: weapon, hpMax, slot, grudge */
  function join(R, o = {}) {
    const w = R.brawl || {}, hpMax = clamp(o.hpMax ?? w.hpMax ?? (R.cop ? 1.2 : (TOUGH[R.id] || 1) + L.tough), 0.6, 1.6), weapon = o.weapon ?? w.weapon ?? (R.cop ? 'baton' : null);
    R.brawl = { t: 0, dur: 0.4, side: 1, kind: 'punch', stun: 0, down: 0, phase: 'far', wait: 0, cd: 1.5, slot: -14, hit: 0, foul: 0, to: 0, foot: null, ...w, on: w.on || 1, hp: w.hp > 0 ? Math.min(w.hp, hpMax) : hpMax, hpMax, weapon, uses: weapon ? w.uses || WEAPONS[weapon].uses : 0, grudge: clamp(o.grudge ?? w.grudge ?? 0, -1, 1), mark: null, push: null, ripe: false, sign: false, at: null, near: 0, hurtBy: null, hurtAt: -99, owed: 0, truce: 0, falls: 0, lay: false, len: L.hold, ...(o.slot != null ? { slot: o.slot } : {}), ready: true };
    return R.brawl;
  }
  function reset(on) {
    S.foe = null; S.brawl = null; if (!on) return; setLevel(); const F = cfg(), kit = F?.kit || {}, hpMax = 1 + 0.15 * clamp(kit.armour || 0, 0, 2), mine = WEAPONS[kit.weapon] ? kit.weapon : null; next = 3; grace = lonely = 0; last = late = wish = seen = hitOn = null; feud = 9; talk.reset();
    S.brawl = { t: 0, dur: 0.36, side: 1, kind: 'punch', hit: 0, cd: 0, at: null, near: 0, wound: 0, hp: hpMax, hpMax, downs: 0, falls: 0, knocked: 0, combo: 0, swings: 0, lands: 0, press: -9, was: 0, weapon: mine, uses: mine ? WEAPONS[mine].uses : 0, snatches: 0, cash: 0, form: L.form, lay: false, sent: null, held: -9, beat: 0.034, want: 0, kick: false, wantAt: -9 };
    const seat = S.rivals.map((R) => [R, (R.pace || 0.95) + rnd() * 0.05]).sort((a, b) => b[1] - a[1]).map((q) => q[0]), bag = ARMS.map((a) => [a, rnd() + ARMS.indexOf(a) * 0.12]).sort((a, b) => a[1] - b[1]).slice(0, L.armed).map((q) => q[0]); // the quickest is up the road, not always the same one, and who has brought something is not always the same either
    S.rivals.forEach((R, i) => { R.aim = null; R.brawl = null; const g = F?.grudges?.[R.id] || 0, arm = bag.find((a) => a[0] === R.id); join(R, { slot: SLOTS[seat.indexOf(R) % SLOTS.length], grudge: g, weapon: arm ? arm[1] : g < -0.5 ? (rnd() < 0.5 ? 'bat' : 'chain') : null }); R.brawl.cd = i * 1.5; });
  }

  // ---- the road beside him
  /** is there road for somebody to be moved to, and nobody on it? */
  function clear(d, x, to, but) {
    TRACK.sample(TRACK.main, TRACK.wrap(d), Q); if (to > Q.br - 0.7 || to < -Q.bl + 0.7) return false; const a = Math.min(x, to) - 1.5, b = Math.max(x, to) + 1.5;
    return !ctx.others().some((o) => o !== but && !o.me && o.d - d > -9 && o.d - d < 45 && o.x > a - 0.4 && o.x < b + 0.4 && (o.d - d < 9 || o.kind !== 'rival'));
  }
  /** nobody and nothing where he is about to be moved to, now or in the next second */
  function free(o, to) {
    TRACK.sample(TRACK.main, TRACK.wrap(o.d), Q); if ((to > Q.br - 0.9 && to > o.x) || (to < 0.9 - Q.bl && to < o.x)) return false;
    return !ctx.others().some((c) => c !== o && !c.me && !c.brawl && c.d - o.d > -5 && c.d - o.d < (o.you ? 15 + 2.4 * Math.max(0, o.V - c.V) : 9 + 1.4 * Math.max(0, o.V - c.V)) && Math.abs(c.x - to) < across(c) / 2 + 0.75 && Math.abs(c.x - to) < Math.abs(c.x - o.x) + 0.01);
  }
  const touches = (K, a, b) => Math.abs(a.d - b.d) <= K.along && Math.hypot(a.x - b.x, (a.d - b.d) * 0.7) <= K.side;
  /** you are on your way to the other side: what counts is where the bike goes, in a bend the bars say nothing about it */
  const away = (R, by) => S.B.V * Math.sin(S.B.phi) * Math.sign(R.x - S.x) < -by;
  /** A strikes at B: the two come together, A's w.near = how fast. k = how much of it. False if they cannot */
  function draw(A, B, K, dt, k = 1) {
    const w = A.you ? S.brawl : A.brawl, R = A.you ? B : B.you ? A : null; if (S.pi || (R && (S.down || away(R, A.you ? DRAW.off : DRAW.slip))) || [A, B].some((o) => !o.you && (o.near || o.loose > 0 || o.brawl.down))) { w.near = 0; return false; }
    const dx = B.x - A.x, s = Math.sign(dx) || 1, off = Math.abs(dx) - Math.max(DRAW.keep, K.side - 0.25), dd = B.d - A.d; w.near = off > 0 ? Math.min(w.near + DRAW.gain * dt, off * 9 + 0.2, (DRAW.his + DRAW.yours) * k) : 0;
    for (const [o, dir] of [[A, s], [B, -s]]) { const part = o.you ? DRAW.yours : R ? DRAW.his : (DRAW.his + DRAW.yours) / 2, m = Math.min(off / 2, (w.near * part) / (DRAW.his + DRAW.yours) * dt) * dir; if (off > 0) { if (!free(o, o.x + m * 12)) { if (!o.you) return false; continue; } o.x += m; if (o.you) S.x += m; else if (o.aim) o.tx = o.x; } }
    const m = R || A, o = m === A ? B : A, g = o.d - m.d; if (!m.push) { if (Math.abs(g) > 0.3) m.d += Math.sign(g) * Math.min(Math.abs(g) - 0.3, DRAW.up * k * dt); m.V += clamp(o.V - m.V, -12 * dt, 12 * dt); if (A.you) m.vx += clamp(o.vx - m.vx, -14 * dt, 14 * dt); } return true;
  }
  /** knee to knee they lean on each other, but neither rides inside the other */
  function part(dt) {
    if (S.down || S.pi) return; const mine = S.B.V * Math.sin(S.B.phi); for (const R of all) {
      if (R.brawl.down || R.near || R.loose > 0.6 /* he is being thrown about by a crash */) continue; const dx = R.x - S.x, n = dx < 0 ? -1 : 1, in_ = APART.room - Math.abs(dx); if (in_ <= 0 || Math.abs(R.d - S.d) > APART.along) continue;
      const into = Math.max(0, (mine - R.vx) * n), m = Math.min(in_, (APART.his + into) * dt); you.x = S.x; you.d = S.d; you.V = V();
      if (free(R, R.x + n * (m + 0.05))) { R.x += n * m; R.tx = R.x; if (R.aim) R.aim.x = n > 0 ? Math.max(R.aim.x, R.x) : Math.min(R.aim.x, R.x); if ((R.vx - mine) * n < 0) R.vx = mine; } else { const k = Math.min(in_, (APART.yours + Math.max(into, mine * n)) * dt); /* he has a wall behind him: as fast as you come in you are held off */ if (free(you, S.x - n * (k + 0.05))) S.x -= n * k; }
    }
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
    TRACK.sample(TRACK.main, TRACK.wrap(R.d), Q); if (p.v && dir * R.x > (dir > 0 ? Q.wr + Q.gr : Q.wl + Q.gl) - R.w / 2 - 0.35) { const at = post(R.d, dir) ? 'post' : 'wall'; if (at === 'wall' && R.learns && w.hp > w.hpMax * WALLED.left) { w.hp -= 0.35; w.stun = Math.max(w.stun, 0.9); w.push = null; R.vx = -dir * 2.2; R.V *= 0.93; crash(R, dir, 0, 0.2, 'stone'); return; } /* a police rider with strength left stays up on it, as you do: it costs him, and sparks */ crash(R, dir, 0, 0.45, 'stone'); floor(R, dir, p.by, at); return; }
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
  /** money for you, n times what a man on the ground is worth at this level. No more than the season pays out for a race (season.js): what you see counted is what you get */
  const pay = (n) => { if (cfg()?.last) return; /* the last rider is ridden for nothing */ const k = STAKES.knock[rank]; S.brawl.cash = Math.min(STAKES.most * k, S.brawl.cash + Math.round(k * n)); };
  /** back into the field. If he got one in he comes out of it in front of you, else he goes back to the side of you he came from: to be past somebody you have to put him down, or outride him */
  function leave(R, won = false) {
    const w = R.brawl, his = w.mark === 'YOU'; w.phase = 'far'; w.mark = w.at = null; w.ripe = false; w.cd = 3.5 + rnd() * 2.5 + 1.2 * w.grudge; if (his) { const q = 9 + rnd() * 9; w.slot = won ? Math.max(w.slot, q) : w.slot > 0 ? Math.max(q, w.slot * 0.6) : Math.min(-q, w.slot * 0.6); next = Math.max(next, L.rest * (0.7 + rnd() * 0.6)); } if (!w.push) R.aim = null;
  }
  /** he is off. by = whoever did it, into = what he met */
  function floor(R, side, by, into = null) {
    const w = R.brawl, f = S.brawl, from = w.mark, had = f.cash, V = R.V; leave(R); w.t = w.stun = 0; w.push = null; R.aim = null; w.down = 1e-4; w.side = side; w.hp = 0; w.to = side; w.falls++; w.thrown = !!by.you; R.plan = null; R.boost = R.defend = 0; if (by.brawl) by.brawl.put = (by.brawl.put || 0) + 1; if (by.you) { f.downs++; pay((R.cop ? PURSE.cop : 1) + (into ? PURSE.into : 0)); fill(0.4); sour(R, -0.35); }
    emit({ type: 'floored', who: R.name, by: by.name, id: R.id, side, n: by.you ? f.downs : w.falls, into, V, kind: by.you ? f.kind : by.brawl?.kind, cash: f.cash - had }); if (by.you) { saved(R, from, 2); if (!wish || wish.about !== 'thanks') tell(R, 'hurt', 0.7); }
  }
  /** you struck somebody who was after somebody else, or had just hurt him: that one saw it */
  function saved(R, from, much) {
    for (const o of all) { const w = o.brawl; if (o === R || o.cop || w.down || Math.abs(o.d - S.d) > 70 || !(from === o.id || (w.hurtBy === R.id && S.time - w.hurtAt < 8))) continue; w.owed += much; if (w.owed < 2) continue; w.owed = 0; w.hurtBy = null; w.truce = S.time + 20; sour(o, 0.45); if (w.mark === 'YOU') leave(o); tell(o, 'thanks', 0.8); }
  }
  /** somebody strikes a rider */
  function take(R, by, kind, side, hurt, hard, stun = 0.75) {
    const w = R.brawl, K = BLOWS[kind], from = w.mark; w.hp -= hurt; w.stun = stun; w.t = 0; w.foul++; w.wait = 0; w.ripe = false; w.at = null; if (w.phase === 'hold' || w.phase === 'blow') w.phase = 'close'; w.hurtBy = by.id; w.hurtAt = S.time;
    emit({ type: 'blow', by: by.name, on: R.name, id: R.id, side, kind, hard }); shove(R, side, K, by, hard); if (by.you) { sour(R, -0.08); if (w.hp > 0.02) saved(R, from, 1); } if (w.hp <= 0.02) floor(R, side, by);
  }

  // ---- your hands
  const WITH = 3.4, reach = (side) => { let best = null, far = WITH; for (const R of all) { const dx = (R.x - S.x) * side; if (!R.brawl.down && dx > 0.2 && dx < far && Math.abs(R.d - S.d) < 2.5) { far = dx; best = R; } } return best; };
  /** one press: whatever you hold, or your fist, and the second quick one the same way comes back as the back of your hand. A boot for somebody further off, and for a double press */
  function swing(side, boot) {
    const f = S.brawl, o = reach(side), dx = o ? Math.abs(o.x - S.x) : 0, arm = f.weapon, long = BLOWS[arm || 'punch'].from - (arm || o?.brawl.weapon ? 0.05 : 0.25), kind = boot || dx > long ? 'kick' : arm || (f.was === side && f.kind === 'punch' && S.time - f.press < 1.1 ? 'backhand' : 'punch'), K = BLOWS[kind];
    f.press = S.time; f.was = side; f.t = f.dur = K.dur; f.side = side; f.kind = kind; f.hit = 0; f.cd = K.cd; f.open = true; f.swings++; f.wound = f.near = 0; f.at = o && dx <= K.from && Math.abs(o.d - S.d) <= DRAW.along ? o : null;
  }
  /** a key, a thumb or a pad says "pressed" in every picture for as long as it is down. A new press begins after a gap longer than a picture takes (f.beat) */
  function presses(input) {
    const f = S.brawl, side = input.punchL ? -1 : input.punchR ? 1 : 0; input.punchL = input.punchR = false; if (!side) return; const gap = S.time - f.held, fresh = gap > f.beat * 1.7 + 0.004 || side !== f.from; f.beat = gap < 0.075 && gap > 0.004 ? Math.min(f.beat * 1.1, gap) : f.beat; f.held = S.time;
    if (fresh) { f.kick = side === f.from && S.time - f.first < 0.36 && f.t > 0; f.want = side; f.wantAt = f.first = S.time; f.from = side; } else if (f.cd <= 0 && !f.want) { f.want = side; f.wantAt = S.time; f.kick = false; } // held down it goes on
  }
  function mine(dt, racing, input) {
    const f = S.brawl; f.cd -= dt; presses(input); if (f.want && S.time - f.wantAt > (f.kick ? 0.5 : 0.16)) f.want = 0; // pressed a breath too early it still counts
    if (f.want && racing && !S.down && !S.pi && f.cd <= (f.kick ? 0.08 : 0)) { const s = f.want; f.want = 0; swing(s, f.kick); f.kick = false; }
    if (f.t <= 0) return; const K = BLOWS[f.kind], M = f.at; let t = f.t - dt; if (f.open && M) { you.x = S.x; const come = draw(you, M, K, dt); if (come && !touches(K, S, M) && f.wound < DRAW.wait && t < f.dur * (1 - DRAW.back)) { t = f.dur * (1 - DRAW.back); f.wound += dt; } } // the arm is back and he is not there yet: a moment more
    f.t = Math.max(0, t); if (!f.t) f.at = null; if (!f.open || f.dur - f.t < K.land) return; f.open = false;
    const R = M && !M.brawl.down && (M.x - S.x) * f.side > 0 && touches(K, S, M) ? M : all.find((o) => !o.brawl.down && (o.x - S.x) * f.side > 0.2 && touches(K, S, o)); if (!R) { f.combo = 0; return; } f.at = R; hitOn = { R, till: S.time + 1.8 };
    const w = R.brawl, ripe = w.ripe || w.t > 0, guard = w.phase === 'hold' && !ripe, hard = f.kind !== 'punch' || ripe || f.combo > 1, held = w.weapon; f.hit = 1; f.lands++; f.combo++; S.shake = Math.max(S.shake, hard ? 0.2 : 0.12); if (f.kind === f.weapon) spend(f, 'YOU');
    // a police rider learns: the same thing twice, fists or boot or club, and the second one is on his arm, unless you wait until he opens up. And while you are busy with him his partner gets his turn
    const same = f.kind === 'punch' || f.kind === 'backhand' ? 'fist' : f.kind, again = !!R.learns && w.knew === same && S.time - w.knewAt < R.learns; if (R.cop) { w.knew = same; w.knewAt = S.time; if (R.learns) for (const o of all) { const q = o.brawl; if (o !== R && o.cop && !q.down && q.mark === 'YOU' && q.phase === 'hold') q.wait = Math.max(q.wait, q.len * RIPE - SIGN); } f.cop = { id: R.id, at: S.time }; }
    if (again && !ripe && !guard) { w.hp = Math.max(0.05, w.hp - K.hurt * 0.2); f.combo = 0; if (w.phase === 'close' && w.stun > 0.2) w.stun = 0.2; emit({ type: 'blow', by: 'YOU', on: R.name, id: R.id, side: f.side, kind: f.kind, hard: false, guard: true }); return; }
    if (guard && f.kind !== 'kick') { w.hp = Math.max(0.05, w.hp - K.hurt * 0.4); w.wait = Math.max(w.wait, w.len * RIPE); w.foul++; f.combo = 0; sour(R, -0.04); emit({ type: 'blow', by: 'YOU', on: R.name, id: R.id, side: f.side, kind: f.kind, hard: false, guard: true }); return; } // too early: on the arm, and now it is coming
    if (held && ripe && f.kind !== 'kick') { // his arm is right back and you are inside it
      const uses = w.uses; w.weapon = null; w.uses = 0; if (!f.weapon || uses > f.uses) { f.weapon = held; f.uses = uses; f.snatches++; pay(PURSE.snatch); sour(R, -0.15); emit({ type: 'snatch', by: 'YOU', from: R.name, id: R.id, weapon: held }); } else emit({ type: 'broke', by: R.name, weapon: held }); take(R, you, f.kind, f.side, K.hurt, true, 1.1); return;
    }
    take(R, you, f.kind, f.side, K.hurt * (ripe ? 1.3 : 1), hard, ripe ? 1 : 0.75);
  }
  /** his blow lands, or it does not */
  function struck(R) {
    const w = R.brawl, f = S.brawl, B = S.B, K = BLOWS[w.kind], T = who(w.mark); if (!T || !touches(K, R, T) || (T.x - R.x) * w.side < 0) return; const hard = w.kind !== 'punch';
    if (!T.you) { if (T.brawl.down) return; w.hit = 1; if (w.kind === w.weapon) spend(w, R.name); take(T, R, w.kind, w.side, K.hurt * 0.7, hard); return; }
    if (S.down || S.safe > 0) return; w.hit = 1; f.combo = 0; if (hard) f.sent = { by: R, side: w.side, at: S.time }; f.hp = Math.max(0, f.hp - L.hurt * K.bad * (w.weapon ? R.blow || 1 : 1) /* police: patrol.js, LAW */ * (1 - 0.15 * w.grudge)); B.V *= 0.95; S.shake = Math.max(S.shake, 0.3); B.wob = Math.max(B.wob || 0, 0.4 + 0.3 * (1 - f.hp / f.hpMax)); emit({ type: 'blow', by: R.name, on: 'YOU', id: R.id, side: w.side, kind: w.kind, hard }); if (w.kind === w.weapon) spend(w, R.name);
    if (clear(S.d, S.x, S.x + w.side * 1.3, R)) ctx.push(w.side * (hard ? 2.4 : 1.7)); if (f.hp <= 0) { f.knocked++; grace = 3.5; ctx.fall(w.side); emit({ type: 'floored', who: 'YOU', by: R.name, id: R.id, side: w.side, n: f.knocked, into: null, kind: w.kind }); sour(R, 0.25); tell(R, 'win', 0.5); }
  }

  /** you have just met the barrier on that side: was it he who put you there? Then you are off, and he has done it */
  function walled(side, into) {
    const f = S.brawl, q = f.sent; if (!q || q.side !== side || S.time - q.at > WALLED.t || into < WALLED.into || f.hp > f.hpMax * WALLED.left || S.down || S.safe > 0) return false; f.sent = null; f.knocked++; grace = 3.5;
    emit({ type: 'floored', who: 'YOU', by: q.by.name, id: q.by.id, side, n: f.knocked, into: 'wall' }); sour(q.by, 0.25); tell(q.by, 'win', 0.5); return true;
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
    const w = R.brawl, T = who(w.mark), me = !!T?.you; if (!T || R.loose > 0 || (R.cop && S.down) /* you on the ground: that is what he came for */ || (me ? quiet : T.brawl.down || Math.abs(T.d - R.d) > 45 || S.end - R.d < RUN)) { leave(R); return; }
    const g = R.d - T.d, side0 = w.on; if (w.phase === 'close' && (R.x - T.x) * side0 < (Math.abs(g) > 4 ? -0.8 : lonely > 2.5 ? -1.6 : -99) && fits(T, -side0)) {
      const O = all.find((o) => o !== R && !o.brawl.down && o.brawl.mark === w.mark && o.brawl.on === -side0 && o.brawl.phase !== 'far'); // each of them on the side the other one wants, and neither gets there: they change
      if (O ? lonely > 2.5 && O.brawl.phase === 'close' && ((O.x - T.x) * side0 > 0.8 || Math.abs(O.d - T.d) > Math.abs(g) + 3) : !taken(T.id, -side0, R)) { w.on = -side0; if (O) O.brawl.on = side0; }
    } const side = w.on; w.wait += dt; // he comes on the side he is on
    if (w.stun > 0) { w.stun -= dt; if (w.stun <= 0 && w.foul > 1 && rnd() < (w.grudge < -0.5 ? 0.45 : 0.75)) { leave(R); return; } } // twice is enough for most of them: he drops back to think about it
    if (w.phase === 'blow') { if (w.t > 0) { if (w.dur - w.t < BLOWS[w.kind].land) draw(R, T, BLOWS[w.kind], dt, 0.4); return; } w.at = null; if (w.hit && me && w.grudge < -0.25 && rank && !w.twice && rnd() < 0.5) { w.twice = true; w.phase = 'close'; w.wait = 3; } else { w.twice = false; leave(R, me && w.hit > 0); } return; } // somebody with a score to settle does not leave it at one
    if (Math.abs(g) > 24) { if (!w.push) R.aim = null; w.wait -= dt * 0.6; if (me && Math.abs(g) > 42 && w.wait > 1.2) { leave(R); w.cd = 0.5; return; } /* he does not keep the place from somebody who could be here sooner */ } else { R.aim ||= { x: 0, v: 0 }; R.aim.x = T.x + side * BESIDE; R.aim.v = T.vx; } /* until he is near he rides his own line, round whatever is in the way */ const out = (R.x - T.x) * side, near = Math.abs(g) < 1.8 && out > 0.7 && out < 2.4;
    if (w.phase === 'close') {
      if (near && w.stun <= 0) {
        const r = rnd(); w.phase = 'hold'; w.wait = 0; w.side = -side; w.kind = w.weapon || (r < 0.2 ? 'kick' : r < 0.42 ? 'backhand' : 'punch'); w.at = me ? 'YOU' : T; w.near = 0; w.sign = false; w.len = me ? Math.max(0.5, L.hold * (1 + 0.2 * w.grudge)) + (w.kind === w.weapon ? 0.15 : 0) : 0.55;
        if (me) { emit({ type: 'alongside', who: R.name, id: R.id, side, kind: w.kind }); if (rnd() < 0.55) tell(R, w.falls && w.grudge < 0 ? 'again' : 'threat'); }
      } else if (w.wait > 6.5) leave(R);
    } else if (Math.abs(g) > 3.5 || Math.abs(R.x - T.x) > 3.4) { w.phase = 'close'; w.wait = 3; w.ripe = false; w.at = null; } // you shook him off: he tries once more
    else { const K = BLOWS[w.kind], long = { side: K.side - 0.04, along: K.along }; draw(R, T, K, dt, 0.4); w.ripe = w.wait > w.len * RIPE; w.sign = w.wait > w.len * RIPE - SIGN; if (w.wait > w.len) { if (touches(long, R, T)) { w.phase = 'blow'; w.t = w.dur = K.dur; w.hit = 0; } else if (w.wait > w.len + 0.6) { w.phase = 'close'; w.wait = 4; w.ripe = false; w.at = null; } } } // he does not strike at the air: out of his reach he comes nearer first, and gives up
  }
  /** their own quarrels, where you can see them: two who are near each other and have nothing to do with you just now */
  function quarrel(dt, quiet) {
    feud -= dt; if (feud > 0 || all.filter((o) => o.brawl.mark && o.brawl.mark !== 'YOU' && o.brawl.phase !== 'far' && !o.cop).length >= L.feuds) return; feud = 1.2; let best = 0, A = null, B = null;
    for (const a of all) { const w = a.brawl; if (w.down || a.front || w.phase !== 'far' || w.stun > 0 || a.loose > 0 || Math.abs(a.d - S.d) > 130 || (!quiet && Math.abs(a.d - S.d) < 14)) continue; for (const b of all) { const q = b.brawl, g = Math.abs(a.d - b.d); if (a === b || q.down || q.phase !== 'far' || g > 34 || (a.cop && b.cop) || (S.down && (a.cop || b.cop))) continue; const c = 1 + (FEUD[a.id] === b.id ? 1.5 : 0) + (w.hurtBy === b.id ? 2.5 : 0) + (a.cop || b.cop ? 0.8 : 0) - g / 20 + rnd() * 1.5; if (c > best) { best = c; A = a; B = b; } } }
    if (A && goFor(A, B)) feud = 3.5 + rnd() * 3.5;
  }
  /** where everybody would like to be in the field. Ride better than they expect and you come up on them, worse and they come past */
  function places(dt, left) {
    const f = S.brawl; if (!S.down && !S.pi) f.form += (clamp(V() / Math.max(8, ctx.speed ? ctx.speed(null) : V() / 0.85), 0, 1.05) - f.form) * Math.min(1, dt / 12); let near = null, far = 1e9; /* the next free one moves up, also while another is on his way: that one may not get there */ if (lonely > 1) for (const R of all) { const g = Math.abs(R.d - S.d); if (!R.brawl.down && !R.cop && R.brawl.phase === 'far' && !(R.brawl.truce > S.time) && g < far) { far = g; near = R; } }
    const lead = 38 + (LEAD - 38) * clamp((left - 600) / 1600, 0, 1); // towards the end the front man is there to be had
    for (const R of S.rivals) { const w = R.brawl; if (w.phase !== 'far' || w.down) continue; let v = clamp((L.form + ((R.pace || 0.955) - 0.955) * 0.7 - f.form) * 26, -1.7, 1.5); if (R === near && Math.abs(w.slot) > 11) v = -Math.sign(w.slot) * 7; else if (Math.abs(w.slot) < 8) v = (v < 0 ? -1 : 1) * 4; w.slot = clamp(w.slot + v * dt, -46, lead); }
  }
  /** the one who matters: whoever is after you, else the nearest within 14 metres. He stays the one for a moment, so that the name does not flicker */
  function foe() {
    let pick = null, best = 14; if (hitOn && (S.time > hitOn.till || !all.includes(hitOn.R) || Math.abs(hitOn.R.d - S.d) > 14 || hitOn.R.brawl.down > 1.2)) hitOn = null; if (hitOn) pick = hitOn.R; /* whom you have just hit is the one you want to see */ else for (const R of all) { const w = R.brawl, g = Math.hypot(R.d - S.d, (R.x - S.x) * 0.5), c = g - (w.mark === 'YOU' ? 6 : 0) - (seen?.R === R ? 2.5 : 0); if (g < 14 && c < best && (!w.down || (seen?.R === R && w.down < 1.2))) { best = c; pick = R; } }
    if (!pick || S.down) { seen = S.foe = null; return; } if (seen?.R !== pick) { seen = { R: pick }; S.foe = {}; } const w = pick.brawl, o = S.foe; o.id = pick.id; o.name = pick.name; o.hp = clamp(w.hp / w.hpMax, 0, 1); o.weapon = w.weapon; o.side = pick.x < S.x ? -1 : 1; o.near = Math.hypot(pick.d - S.d, pick.x - S.x); o.cop = !!pick.cop; o.ripe = !!w.ripe && w.mark === 'YOU';
  }

  /** once a step, before anybody moves */
  function step(dt, racing, input) {
    const f = S.brawl, left = S.end - S.d; all = fighters(); for (const R of all) if (!R.brawl?.ready) join(R); you.d = S.d; you.x = S.x; you.V = V(); you.vx = S.B.V * Math.sin(S.B.phi); you.w = S.car.w; you.l = S.car.l;
    mine(dt, racing, input); if (S.down) { if (!f.lay) { f.lay = true; f.weapon = f.at = null; f.uses = f.t = f.want = f.combo = 0; } grace = Math.max(grace, 2); if (f.hp <= 0) f.hp = f.hpMax * 0.7; } else { f.lay = false; grace -= dt; f.hp = Math.min(f.hpMax, f.hp + dt * 0.015); }
    if (racing && !S.pi && S.d - S.from > 200 && left > RUN + 200) S.rivals.forEach((R, i) => { // lost in the dark behind you: the next one out of it is nearer. Never closer than your mirror shows
      if (R.d < S.d - 38 && !R.brawl.down && R.loose > 0) { R.loose = R.hit = R.yaw = R.yawR = R.vx = 0; R.V = Math.max(R.V, Math.min(V(), 0.8 * (ctx.speed ? ctx.speed(R) : 30))); } // and a knock he takes back there costs him a moment, not the race
      const to = S.d - 88 - i * 7; if (R.d < S.d - 125 && !R.brawl.down && !ctx.others().some((o) => o !== R && Math.abs(o.d - to) < 9)) { R.d = to; R.x = R.tx = clamp(TRACK.lineAt(to), -3, 3); R.vx = R.think = R.loose = R.hit = R.yaw = R.yawR = 0; R.V = Math.max(R.V, Math.min(V(), 45)); }
    });
    if (lonely > 3 && !S.down && left > RUN + 200) { let N = null; if (!S.rivals.some((R) => !R.brawl.down && R.d > S.d - 40 && R.d < S.d + 40)) for (const R of S.rivals) if (!R.brawl.down && !(R.loose > 0) && R.d < S.d && (!N || R.d > N.d)) N = R; const to = S.d - 48; if (N && (N !== late || lonely > 7) && N.d < to - 6 && !ctx.others().some((o) => o !== N && Math.abs(o.d - to) < 7)) { late = N; N.d = to; N.x = N.tx = clamp(TRACK.lineAt(to), -3, 3); N.vx = N.think = N.hit = N.yaw = N.yawR = 0; N.V = Math.max(N.V, Math.min(V() + 4, 50)); N.brawl.cd = 0; } } else if (!lonely) late = null; // still nobody: one of them is nearer than you thought
    const quiet = !racing || S.pi || S.down || grace > 0 || left < RUN; next -= dt; let busy = 0, by = false;
    for (const R of all) {
      const w = R.brawl; w.cd -= dt * (lonely > 3 ? 3 : 1); if (w.down) { if (!w.lay) { w.lay = true; w.weapon = null; w.uses = 0; w.phase = 'far'; w.mark = w.at = null; w.ripe = false; w.push = null; R.aim = null; } continue; } if (w.lay) up(R);
      if (Math.abs(R.d - S.d) < 2.5 && Math.abs(R.x - S.x) < 2.8) by = true; if (S.time - w.hurtAt > HEAL.after) w.hp = Math.min(w.hpMax, w.hp + dt * (w.phase === 'far' ? HEAL.alone : HEAL.close)); const was = w.t; w.t = Math.max(0, w.t - dt); const K = BLOWS[w.kind]; if (was > 0 && w.dur - was < K.land + LATE && w.dur - w.t >= K.land + LATE) struck(R);
      if (w.phase === 'far') { if (w.stun > 0) w.stun -= dt; } else { if (w.mark === 'YOU') busy++; engaged(R, dt, quiet); } if (w.push) sent(R, dt);
    }
    part(dt);
    if (racing) { places(dt, left); if (left > RUN) quarrel(dt, quiet); speak(); } foe();
    lonely = by ? 0 : S.down ? 3.1 : S.pi ? Math.min(4.6, lonely + dt) /* a side road is quiet, but they have not forgotten you: they are there when you come out of it */ : grace > 0 && lonely > 3 ? lonely : quiet ? 0 : lonely + dt * 1.35; if (lonely > 3) next = Math.min(next, 0.2); // nobody at your elbow for a while: the next one does not wait his turn
    if (quiet || next > 0 || busy >= L.crowd + (lonely > 4.5 && L.crowd > 1 ? 1 : 0)) return; // the ones on their way stand in each other's way: one more may come
    let pick = null, best = 1e9; const open = lonely > 3 ? 30 : 0; for (const R of all) { const w = R.brawl, g = R.d - S.d, a = Math.abs(g); if (w.down || w.phase !== 'far' || w.cd > (lonely > 4 ? 12 : 0) || (w.truce > S.time && lonely < 15) || R.loose > 0 || a > (g > 0 ? 26 - 18 * w.grudge : 48) + open) continue; const c = a + 22 * w.grudge + (R === last && lonely < 5 ? 40 : 0) - (R.cop ? (R.after && R.after !== 'YOU' ? -25 : 22) : 0); if (c < best) { best = c; pick = R; } }
    if (!pick || !goFor(pick, you)) return; last = pick; next = L.rest;
  }
  /** a police rider goes for one of the others (pair.js) */
  const send = (R, T) => R.brawl.phase === 'far' && !(R.brawl.stun > 0) && !T.brawl?.down && !taken(T.id, 1, R) && !taken(T.id, -1, R) && goFor(R, T);
  /** they hear it as you do: one of those near you says so, and everybody rides a little harder until they have had a look at who it is */
  const alarm = () => { const R = S.rivals.filter((o) => !o.brawl.down && Math.abs(o.d - S.d) < 60).sort((a, b) => Math.abs(a.d - S.d) - Math.abs(b.d - S.d))[0]; if (R) tell(R, 'siren', 1.4); };
  /** the most he may do now: in the field he keeps his distance from you, at somebody's elbow he keeps that one's pace, on the last stretch he rides for himself. Nobody up the road stops to wait for you: he only takes it easy */
  const ahead = (R) => { let n = 0; for (const o of S.rivals) if (o !== R && !o.brawl.down && o.d > S.d - 60 && o.d < R.d) n++; return n < 2; }; // one of the two nearest up the road, when you are far behind them all
  const cap = (R) => (R.pen && R.pen.till > S.time ? Math.min(R.pen.v, most(R)) : most(R)); // somebody sits before his wheel and brakes him (pair.js)
  function most(R) {
    const w = R.brawl, g = R.d - S.d, v = V(); if (S.end - S.d < RUN || S.done || S.over) { R.chase = false; return 999; } R.chase = R.chase ? g < -16 : g < -30; /* left behind: he comes after you with all he has */
    if (w.phase !== 'far') { const T = who(w.mark), q = T ? R.d - T.d : 0, u = T ? T.V : v; if (w.phase === 'blow') return Math.max(8, u - q); if (!T?.you || lonely < 3) return Math.max(8, u + clamp(-q * 0.9, -13, 16)); return Math.max(8, u + (Math.abs(q) < 1.2 ? -q * 0.9 : -Math.sign(q) * (q > 0 ? clamp(q * 1.5, 3, 22) : clamp(Math.sqrt(2 * ARRIVE * -q), 3, 26)))); /* you have been alone for a while: he does not creep up over the last few metres, he arrives */ }
    const near = g >= (S.down || grace > 0 ? 0 : 70) && ahead(R); /* you are on the ground: two of them sit up and look round */ let easy = g > 6 || v < 15 ? (lonely > 3 || S.down || grace > 0 ? (near ? 0.36 : g < 70 ? 0.5 : 0.62) : 0.7) * (ctx.speed ? ctx.speed(R) : 0) : 12; if (near && (lonely > 3 || S.down || grace > 0)) easy = Math.min(easy, 8 + 0.3 * v); return Math.max(12, easy, v + clamp((w.slot * clamp(v / 45, 0.5, 1.3) - g) * 0.25, -12, 18)); // a distance on the road is a time: in a hairpin it is a few lengths, flat out it is a hundred metres
  }
  /** how hard he rides: to stay with you he may use all the bike has, and a breath more when he is out of your sight */
  const pace = (R, own) => (S.end - S.d < RUN ? Math.max(own, L.sprint + ((R.pace || 0.955) - 0.955) * 0.5) : R.d - S.d < -90 || (lonely > 2 && R.d - S.d < -25) ? (lonely > 3 ? 1.2 : 1.1) : S.siren ? 1.05 : 1.02);
  /** what the end of a race is told besides: the purse, blows struck and landed, how often you were on the ground (falls) and how often somebody put you there (knocked), and who thinks what of you now */
  const tally = () => ({ cash: S.brawl.cash, swings: S.brawl.swings, lands: S.brawl.lands, falls: S.brawl.falls, knocked: S.brawl.knocked, snatches: S.brawl.snatches, grudges: Object.fromEntries(S.rivals.map((R) => [R.id, +R.brawl.grudge.toFixed(2)])) });
  /** nobody has been beside you for a while and he is on his way up to you: a breath more than his bike has */
  const eager = (R) => (lonely > 2.5 && R.brawl.mark === 'YOU' && R.brawl.phase === 'close' && S.d - R.d > 1.2 && S.d - R.d < 90 ? (lonely > 6 ? 9 : 6) : 0);
  return { reset, join, send, alarm, walled, eager, step, slide, cap, pace, clear, tally };
}
