// REDLINE, STREET FIGHT, on the screen: what the race has to say to the player, worked out from the state and the events (brawl.js, foot.js, patrol.js). No page and no React in here, so node can
// check every word of it: test/fight-hud.test.mjs. FightHud.jsx shows it, engine.js plays the sounds.
// Every field is read as "if it is there": an older or a newer set of rules, or a rider who has only just turned up, is never a reason for the race to stop.
import { WEAPONS } from './config.js';

const num = (v, or = 0) => (Number.isFinite(v) ? v : or), clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v), side = (v) => (v < 0 ? -1 : 1);
export const NEAR = 14, SAY = 2.4; // metres: who is far enough away to be nobody's business · seconds a spoken line stands
/** names are kept in capitals; on the screen they are names, not shouting */
export const named = (n) => String(n || '').toLowerCase().replace(/(^| )\w/g, (c) => c.toUpperCase());
export const yen = (n) => `¥${Math.round(num(n)).toLocaleString('en-GB')}`;
/** how far to the end of the road, or back to the bike: the nearer, the finer */
export const metres = (m) => (m > 950 ? `${(m / 1000).toFixed(1)} km` : m > 60 ? `${Math.ceil(m / 50) * 50} m` : `${Math.max(1, Math.ceil(num(m)))} m`);

// ---------------------------------------------------------------- words. Short and dry; a man on the road is no triumph and no tragedy
export const WORDS = {
  bat: 'bat', chain: 'chain', baton: 'baton',
  into: { traffic: 'Into the traffic', wall: 'Into the wall', post: 'Into a lamp post', taxi: 'Into a taxi', bus: 'Into a bus', truck: 'Into a lorry', van: 'Into a van', car: 'Into a parked car' },
  with: { punch: 'With bare hands', backhand: 'With the back of the hand', kick: 'With a boot', bat: 'With the bat', chain: 'With the chain', baton: 'With the baton' }, loop: 'Too far back on one wheel', alone: 'The bike went without you', wrecked: 'Your bike', last: 'That was the last fall it had in it',
  cop: 'That goes in his report', fast: 'Off at {v}', off: 'Off the bike', wait: 'Hold on, you are still sliding', mount: 'Picking it up',
  run: 'Run to your bike', runKeys: 'Hold the throttle and steer', runTouch: 'Steer. Your legs do the rest', up: 'Get up', beat: 'Hit now', take: 'Take the {w}', takeTouch: 'Take it' /* what it is stands on his plate; a small phone has no room to say it twice */,
  arrest: ['He has you', 'Get away from him', 'He is right beside you'],
  help: [['Q and E', 'Hit left, hit right'], ['In time', 'When his arm is right back: take his weapon'], ['On foot', 'Steer, and hold ↑ to run']],
  touch: ['When a button turns red, hit. What he holds is yours.', 'Off the bike you run back to it. Steer.', 'Police beside you while you stand or run: arrested.'],
  first: { keys: 'When his arm is right back, hit', touch: 'When a button turns red, hit' },
};
const weapon = (w) => WORDS[w] || (w ? String(w).toLowerCase() : '');

// ---------------------------------------------------------------- the state, as the screen wants it
const beside = (S, R) => { const g = num(R.d, 1e9) - num(S.d), dx = num(R.x) - num(S.x); return Math.abs(g) < 4 && Math.abs(dx) < 4.2 ? side(dx) : 0; };
const fighters = (S) => [...(S.rivals || []), ...(S.patrol || [])].filter((R) => R && R.brawl);
/** has his arm up beside you: he strikes next */
const raised = (R) => R.brawl.phase === 'hold' && !(R.brawl.down > 0) && !(R.brawl.stun > 0) && !R.brawl.foot;
/** and now it is right back: whoever strikes from this moment on finds him open (brawl.js, SIGN). Any earlier and the blow ends on his arm, so any earlier nothing tells you to */
const drawn = (R) => raised(R) && !!(R.brawl.sign ?? R.brawl.ripe);
/** who matters now, if the rules do not say: the nearest one still on his bike */
function nearest(S) {
  let best = null, far = NEAR; for (const R of fighters(S)) { const g = Math.hypot(num(R.d, 1e9) - num(S.d), num(R.x) - num(S.x)); if (R.brawl.down > 0 || R.brawl.foot || !(g < far)) continue; far = g; best = R; }
  return best && { id: best.id, name: best.name, hp: num(best.brawl.hp, 1) / num(best.brawl.hpMax, 1), weapon: best.brawl.weapon || null, side: side(num(best.x) - num(S.x)), near: far, cop: !!best.cop };
}
/** S = the state of the sim. Null when nobody is fighting */
/** the light of the police at the lower edge of the screen: how near they are behind you, 0..1, those on their way (S.siren) and those who are there, and from which side it comes, -1..1 */
export function lights(S) {
  let k = S.siren ? 0.75 * num(S.siren.k) : 0, x = 0; for (const R of S.patrol || []) { const g = num(S.d) - num(R.d); if (!R.brawl || R.brawl.down || g < 1 || g > 110) continue; const n = 1 - g / 130; if (n > k) { k = n; x = clamp((num(R.x) - num(S.x)) / 4, -1, 1); } } return { k: clamp(k), side: x };
}
export function reading(S) {
  const b = S && S.brawl; if (!b) return null; const him = (id) => fighters(S).find((R) => R.id === id), F = S.foe === undefined ? nearest(S) : S.foe, foot = S.foot || null, w = b.weapon || null, W = WEAPONS[w], most = num(b.hpMax, 1) || 1; let draw = null;
  if (!foot && !(S.down > 0)) for (const R of fighters(S)) { const at = drawn(R) && beside(S, R); if (at) (draw ||= {})[at < 0 ? 'l' : 'r'] = { id: R.id, weapon: R.brawl.weapon || null }; } // two of them may do it at once, one on each side
  return {
    hp: clamp(num(b.hp, 1) / most), size: clamp(most, 1, 1.6), downs: num(b.downs), combo: num(b.combo), cash: num(b.cash), weapon: w, uses: w ? clamp(Math.ceil(num(b.uses, W?.uses || 1)), 0, 24) : 0, of: w ? Math.max(1, num(W?.uses, 1), num(b.uses)) : 0,
    foe: F && !foot ? { id: F.id, name: named(F.name) || 'Somebody', hp: clamp(num(F.hp, 1)), weapon: F.weapon || null, side: side(num(F.side, 1)), near: num(F.near), cop: !!F.cop, up: ((R) => !!R && raised(R) && !drawn(R) && !!beside(S, R))(him(F.id)) } : null, draw,
    siren: lights(S),
    run: foot ? { phase: foot.phase || 'run', left: Math.max(0, num(foot.left)) } : null, foot, bust: clamp(num(S.bust)), bike: clamp(num(S.hp, 1)),
  };
}

// ---------------------------------------------------------------- a fall: what did it, and what it was worth to you
const how = (e) => WORDS.into[e.what] || WORDS.into[e.into] || WORDS.with[e.kind] || '', NTH = ['', '1st', '2nd', '3rd'], nth = (n) => NTH[n] || `${n}th`, gain = (e) => [num(e.cash) > 0 ? `+${yen(e.cash)}` : '', num(e.place) > 0 ? `up to ${nth(e.place)}` : ''].filter(Boolean).join(', ');
/** the words of the scene (takedown.js): whose name is struck out, what did it, and your gain. metric = kilometres */
export function credits(e, metric = true) {
  if (!e) return null; if (e.wreck) return { name: WORDS.wrecked, why: WORDS.last, gain: '', bad: true }; const v = num(e.V) * (metric ? 3.6 : 2.237);
  return { name: named(e.who) || 'Somebody', why: e.cop && !e.into ? WORDS.cop : e.into || !(num(e.V) >= 54) || ['bat', 'chain', 'baton'].includes(e.kind) ? how(e) : WORDS.fast.replace('{v}', `${Math.round(v / 5) * 5} ${metric ? 'km/h' : 'mph'}`), gain: gain(e), bad: false };
}
/** how far he is on his way back to the saddle, 0..1. F = the FOOT of the rules, far = metres he had to run when he set off */
export function wayBack(F, far = 0) {
  if (!F) return 1; const t = num(F.t), of = (a, b, k) => a + (b - a) * clamp(k); switch (F.phase) { case 'fly': return of(0, 0.12, t / 0.65); case 'slide': return of(0.12, 0.36, 1 - num(F.V) / Math.max(4, num(F.was, 40) * 0.8)); case 'up': return of(0.36, 0.5, t / 0.7); case 'run': return of(0.5, 0.9, 1 - num(F.left) / Math.max(1, far, num(F.left))); default: return of(0.9, 1, t / 0.7); }
}

// ---------------------------------------------------------------- the short messages
/** an event of the race as a message: [title, second line, tone, ms], or nothing. Only what is about you, or what happened by your hand: seven people fight here, and the rest of it is their business */
export function news(e, st = {}) {
  if (!e) return null; const you = e.by === 'YOU', who = named(e.who), by = named(e.by), w = weapon(e.weapon);
  switch (e.type) {
    case 'snatch': return you ? [w ? `The ${w} is yours` : 'That is yours now', e.from ? `${named(e.from)} wants it back` : '', 'good', 1700] : e.from === 'YOU' ? [`${by || 'Somebody'} took your ${w || 'weapon'}`, '', 'slow', 1700] : null;
    case 'broke': return you ? [`The ${w || 'weapon'} is finished`, 'Bare hands again', '', 1500] : null;
    case 'floored': return e.who === 'YOU' ? [by && !you ? `${by} took you down` : 'You are down', how(e), 'slow', 1700] : you && who ? [`${who} is down`, [how(e), gain(e)].filter(Boolean).join(', '), 'good', 1700] : null;
    case 'fell': return ['You are down', e.into === 'loop' ? WORDS.loop : how(e) || WORDS.alone, 'slow', 1700];
    case 'sirens': return ['Sirens behind you', num(e.n, 1) > 1 ? 'Two police riders, coming fast' : 'A police rider, coming fast', 'bad', 2600];
    case 'unit': return e.told ? null /* you have been warned */ : ['Police on a motorbike', `${named(e.name) || 'One of them'} wants you off the road`, 'bad', 2200];
    case 'arrest': return ['Arrested', by ? `${by} was quicker on foot` : '', 'bad', 2200];
    case 'mount': return e.who === 'YOU' && num(st.bike, 1) < 0.34 ? ['Your bike is nearly done', 'It will not take many more falls', 'slow', 2200] : null;
    default: return null;
  }
}

// ---------------------------------------------------------------- what somebody says: one voice at a time, and a second one waits only while it is still news
export function createSpeech() {
  let now = null, next = null; const long = (l) => clamp(0.9 + l.split(/\s+/).length * 0.21, SAY, 3.2); // eleven words need a breath more than three
  return {
    hear(e) { if (!e || !e.line) return; const q = { name: named(e.name) || 'Somebody', line: String(e.line), mood: ['threat', 'thanks', 'hurt', 'win'].includes(e.mood) ? e.mood : 'threat', t: 0, dur: long(String(e.line)) }; if (now && now.name !== q.name) next = { ...q, age: 0 }; else now = q; }, // his own next word takes the place of his last
    /** he has just hit the road: whatever he was threatening is over */
    drop(name) { const n = named(name); if (now?.name === n && now.mood === 'threat') now = null; if (next?.name === n && next.mood === 'threat') next = null; },
    /** dt = seconds of driving: a pause does not eat a line */
    step(dt) { if (now && (now.t += dt) >= now.dur) now = null; if (next && (next.age += dt) > 3) next = null; if (!now && next) { now = next; next = null; } return now; },
    clear() { now = next = null; }, get now() { return now; },
  };
}

// ---------------------------------------------------------------- sounds: what a blow sounds like, how loud something is that happens down the road, and the ones no event tells of
/** which of the sounds in audio.js a blow is */
export const KNOCK = { punch: 'fist', backhand: 'backhand', kick: 'boot', bat: 'bat', chain: 'chain', baton: 'baton' };
/** 1 beside you, gone after 70 m */
export const earshot = (S, id) => { const R = fighters(S || {}).find((r) => r.id === id); return R ? clamp(1 - Math.abs(num(R.d, 1e9) - num(S.d)) / 70) ** 1.5 : 0; };
/** the sounds nobody announces: an arm through the air, a body that starts to slide, and running feet. Call it once a picture; it hands back [name, how hard, what] */
export function createCues() {
  const was = new Map(); let step = 0, foot = false, phase = ''; const out = [];
  const arm = (id, b, near) => { const t = num(b.t), old = was.get(id) || 0; was.set(id, t); if (t > old + 1e-6 && near > 0) out.push(['whoosh', near, b.kind || 'punch']); };
  return {
    reset() { was.clear(); step = 0; phase = ''; },
    step(S, dt) {
      out.length = 0; if (!S || !S.brawl) return out; arm('you', S.brawl, 0.8); for (const R of fighters(S)) arm(R.id, R.brawl, beside(S, R) ? 0.5 : 0);
      const F = S.foot; if (!F) { phase = ''; step = 0.7; return out; } if (F.phase === 'slide' && phase !== 'slide') out.push(['slide', clamp(num(F.V, 10) / 26, 0.2, 1)]); phase = F.phase;
      if (F.phase !== 'run' || !(F.V > 0.6)) return out; const v = num(F.V); step += (dt * v) / (0.62 + 0.13 * v); // the faster he runs, the longer the stride: two and a half steps a second at a jog, four flat out
      if (step >= 1) { step %= 1; foot = !foot; out.push(['step', clamp(v / 7, 0.35, 1), foot]); } return out;
    },
  };
}
