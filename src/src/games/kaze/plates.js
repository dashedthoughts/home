// KAZE plates: every line of text that appears over the painting goes through here, so there is only ever ONE.
// Pure (no DOM): the renderer draws what plateStep returns; test.mjs runs the same selector headlessly.
// Each plate lives in sim time (2.5 to 4 s by length), fades by itself, can be dismissed by any input once it has been
// readable for 1 s (except fight prompts), and never sits over a fight unless it is a fight prompt or a boss's line.
import { BOSSES } from './data.js';
import { BOSS_LINES, DEATH_LINES, SHRINE_LINE, OPENINGS, LESSON, speech } from './data.js';
// the name on his seal: what stands after the "of" in it (one of them has a name of one sign)
export const sealOf = (id) => BOSSES[id].jp.slice(-2).replace('の', '');
export const HINT = {
  parry: { keys: ['parry', 'rclick'], text: 'White glint: steel on steel. Parry' }, dodge: { keys: ['dodge'], text: 'Dark glint: too heavy for a blade. Slip past it' },
  walk: { keys: ['right'], text: 'Walk on, to the right' }, cut: { keys: ['slash', 'click'], text: 'Strike, and strike again' },
  gift: { keys: ['swap'], text: 'Change what you carry' },
  arrowdrop: { keys: ['parry'], text: 'The spear can knock an arrow down. Raise your guard' }, arrowback: { keys: ['parry'], text: 'Iron fans throw arrows back. Time your guard' },
  club: { keys: ['swap'], text: 'He is heavier than a blade. Change what you carry' },
  arrow: { keys: ['wind', 'dodge'], text: 'No blade stops an arrow. Call the wind, or roll' },
  riposte: { keys: ['slash'], text: 'He is open. Strike now' }, heavy: { keys: ['heavy'], text: 'A heavy cut breaks a guard' },
  focus: { keys: ['focus'], text: 'Hold to face him. Release when he draws' }, wind: { keys: ['wind'], text: 'Ask the wind the way' },
  now: { keys: ['focus'], text: 'Now' }, // [combat] the first standoff's teaching beat: shown as the release window opens
  bow: { keys: ['interact'], text: 'Bow at the shrine to rest' }, jump: { keys: ['up'], text: 'He swings low. Jump it' },
};
const PRI = { fight: 5, death: 4, boss: 3, story: 2, prompt: 1 };
export const plateDur = (text) => Math.min(4, Math.max(2.5, 2.5 + text.length / 30));
export function makePlates() { return { act: null, done: new Set(), say: null, fall: null, death: null, deadAt: {}, shrine: null, sim: null, arena: null, nearVisit: 0, lastNear: null }; }

export function plateStep(m, s, cues, input) {
  if (m.sim !== s) { Object.assign(m, makePlates()); m.sim = s; }
  for (const c of cues || []) {
    if (c.k === 'respawn' || c.k === 'chapter') { if (!(m.act && m.act.kind === 'death' && c.k === 'respawn')) m.act = null; m.say = null; m.fall = null; m.shrine = null; }
    if (c.k === 'death') { const k = s.ch + ':' + s.cp; m.death = m.deadAt[k] ? null : { t0: c.t ?? s.t, ch: s.ch }; m.deadAt[k] = 1; } // said once at each shrine, then silence
    if (c.k === 'blessing') m.shrine = { t0: c.t ?? s.t, n: (m.shrine ? m.shrine.n + 1 : 1) };
    if (c.k === 'kill' && c.boss) m.fall = { t0: c.t ?? s.t, id: c.boss };
  }
  if (s.arena && m.arena !== s.arena && !s.arena.boss) m.say = { t0: s.t, ev: s.arena.ev };
  m.arena = s.arena;
  const nearKey = s.near && s.phase === 'play' && !s.arena ? s.near.kind + ':' + s.near.ev : null;
  if (nearKey !== m.lastNear) { m.lastNear = nearKey; if (nearKey) m.nearVisit++; }
  // candidates, highest priority first
  const C = [];
  const fight = !!s.arena && s.foes.some((f) => f.st !== 'dead');
  if (s.hint && !s.hint.wait /* (it waits for the blades to be still) */ && s.phase !== 'dead' && HINT[s.hint.id]) C.push({ key: 'hint:' + s.hint.id + ':' + Math.round(s.t - s.hint.t), kind: 'fight', keys: HINT[s.hint.id].keys, text: HINT[s.hint.id].text, pos: 'high' });
  if (s.phase === 'standoff' && s.so && s.ch === 0 && s.so.ev === s.ev.findIndex((q) => q.t === 'standoff') /* [combat] only the first standoff carries the prompt */ && !(s.hint && s.hint.id === 'now') /* [combat] the teaching "Now" takes over */ && (s.so.st === 'ready' || s.so.st === 'hold' || s.so.st === 'strike')) C.push({ key: 'so:' + s.so.ev + ':' + s.so.idx + ':' + (s.so.st === 'ready' ? 'r' : 'h'), kind: 'fight', keys: ['focus'], text: s.so.st === 'ready' ? 'Hold to face him' : 'Release when he draws', pos: 'low' });
  if (m.death && s.t - m.death.t0 < 2.8 && !s.arena || m.death && s.phase === 'dead') C.push({ key: 'death:' + m.death.t0.toFixed(2), kind: 'death', label: '風', text: DEATH_LINES[m.death.ch], pos: s.phase === 'dead' ? 'mid' : 'low', at: m.death.t0, dur: 2.8 });
  // the master speaks, one line after the other, with room for each (data.js, speech)
  if (s.bossIntro > 0 && s.introWords && s.bossIntro > 0.6) { const b = s.foes.find((f) => f.boss), el = s.introLen - s.bossIntro; if (b) for (const [text, t0, t1] of speech(b.boss).lines) if (el >= t0 && el < t1) C.push({ key: 'boss:' + b.boss + ':' + t0.toFixed(2), kind: 'boss', label: sealOf(b.boss), text, pos: 'low', at: s.t - (el - t0), dur: t1 - t0 }); }
  // the first man on each road says what they are all here for
  const say = (ev, on) => { const e = s.ev[ev]; if (e && e.say && on) C.push({ key: 'say:' + s.ch, kind: 'boss', label: '', text: e.say, pos: 'low', dur: 2.6 }); };
  if (m.say && s.arena && s.t - m.say.t0 < 3) say(m.say.ev, s.foes.some((f) => f.st !== 'dead') && !s.foes.some((f) => f.st === 'dead'));
  if (s.phase === 'standoff' && s.so && s.so.idx === 0 && (s.so.st === 'walk' || s.so.st === 'ready')) say(s.so.ev, true);
  // the last lesson
  if (s.lesson && !s.lesson.done) { const t = s.lesson.t, b = sealOf('sotetsu'); if (t >= 1 && t < 3.6) C.push({ key: 'lesson0', kind: 'boss', label: b, text: LESSON[0], pos: 'low', dur: 2.6 }); else if (t >= 4) { const n = Math.floor((t - 4) / 8); if ((t - 4) % 8 < 3.4) C.push(Object.assign({ key: 'lesson1:' + n, kind: 'boss', label: b, text: LESSON[1], pos: 'low', dur: 3.4 }, n ? { keys: ['left'] } : {})); } }
  // what he says as he kneels: each line has its own time, and no key can wave it away
  if (m.fall) { const F = BOSS_LINES[m.fall.id].fall, one = F.length < 2; for (let k = 0; k < F.length; k++) { const at = m.fall.t0 + k * 2.2, dur = one ? 2.6 : [1.8, 3.4][k]; if (s.t >= at && s.t < at + dur) C.push({ key: 'fall:' + m.fall.id + ':' + k, kind: 'boss', label: BOSSES[m.fall.id].jp.slice(-2), text: F[k], pos: 'low', at, dur }); } }
  if (m.shrine && s.t - m.shrine.t0 < 4) C.push({ key: 'shrine:' + m.shrine.n + ':' + m.shrine.t0.toFixed(2), kind: 'story', label: '社', text: SHRINE_LINE, pos: 'low' });
  if (s.card && s.card.ch === 0 && s.card.t > 0.9 && s.card.t < 4.3) C.push({ key: 'open0', kind: 'story', label: '竹', text: OPENINGS[0], pos: 'low', dur: 3.4 });
  if (nearKey) C.push({ key: 'near:' + nearKey + ':' + m.nearVisit, kind: 'prompt', near: s.near, keys: ['interact'], text: { bow: 'Bow', sit: 'Sit', take: 'Take the charm' }[s.near.kind], pos: 'near' });
  // a fight is no place for anything but fight prompts and the boss's own lines
  const ok = (c) => !m.done.has(c.key) && (!fight || c.kind === 'fight' || c.kind === 'boss' || c.kind === 'death');
  const best = C.filter(ok).sort((a, b) => PRI[b.kind] - PRI[a.kind] || (a.order || 0) - (b.order || 0))[0] || null;
  // the active plate ends by time, by input once readable, or when something more important arrives
  const a = m.act;
  if (a) {
    const age = s.t - a.t0, still = C.some((c) => c.key === a.key);
    const released = a.key.startsWith('hint:now:') && !(s.so && s.so.st === 'strike'); // [inkfx] the teaching "Now" clears on the release
    const ended = released || age > a.dur || !still || (input && age > 1 && a.kind !== 'fight' && a.kind !== 'boss' && a.kind !== 'death') || (fight && !(a.kind === 'fight' || a.kind === 'boss' || a.kind === 'death'));
    if (ended || (best && best.key !== a.key && PRI[best.kind] > PRI[a.kind])) { m.done.add(a.key); m.act = null; }
  }
  if (!m.act && best && ok(best)) { const born = best.kind === 'story' && best.key.startsWith('shrine') ? m.shrine.t0 : best.at != null ? best.at : s.t; const dur = best.dur || plateDur(best.text); if (s.t - born < dur) m.act = Object.assign({}, best, { t0: born, dur }); else m.done.add(best.key); }
  if (!m.act) return null;
  const now = m.act.key.startsWith('hint:now:'); // [inkfx] the teaching "Now" is there at full strength on the window frame, no fade in
  const age = s.t - m.act.t0, alpha = (now ? 1 : Math.min(1, age / 0.25)) * Math.min(1, Math.max(0, (m.act.dur - age) / 0.35));
  return Object.assign({}, m.act, { age, alpha });
}
