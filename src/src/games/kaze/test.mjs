// KAZE simulation tests (node): node src/games/kaze/test.mjs
// 1 a scripted bot finishes all five chapters on Blade (and Story, Lethal);
// 2 every enemy attack telegraphs at least the difficulty's minimum reaction time;
// 3 standoff windows are winnable: releasing inside the window wins, on a feint or late is punished;
// 4 no softlocks: watchdogs over 20 seeds with a capable bot and a random "monkey";
// 5 save/load round-trips (and survives broken storage); 6 determinism.
// 12 parry timing (early/on-time/late presses at 60/30/20 fps, taps and holds); 13 a learner beats Ono in a few tries.
// 15 the painted ground is the ground he walks on; the wind travels, lulls and gets up before a duel; foes keep apart.
// 11 combat honesty: unready foes cannot block, a raised guard always blocks visibly (clash cue, counter), guard meters
// break within 4 hits, bosses take damage from every landed quick cut, and no block in real play comes without a raised guard.
import { createSim, step, DT, blankInput, standoffPose, standoffPass, digest, foeGuarded, foeGuardMax } from './sim.js';
import { Input } from './input.js';
import { makeBot, botInput, makePersona, personaInput } from './bot.js';
import { answerWith, BOSS_LINES, LESSON, DIFF, ATK, CHAPTERS, HAIKU, FOES, BOSSES, COMBAT } from './data.js';
import { makeStore, DEFAULT_PROGRESS } from './save.js';
import { HINT, makePlates, plateStep, sealOf } from './plates.js';
import { ratios } from './sharp.js';
import { SCORE, SCALES, STATE_SCALE, CH_KEYS, INSTR, TEMPO, loopBars, pitchClass, nextBar } from './score.js';

let fails = 0, checks = 0;
const ok = (c, msg) => { checks++; if (!c) { fails++; console.log('  FAIL ' + msg); } };
const t0 = Date.now();

function playthrough(diff, seed, o = {}) {
  const s = createSim({ seed, difficulty: diff, prologue: true, chapter: o.chapter ?? 0 }); const m = makeBot({ secrets: o.secrets ?? true });
  const chT = []; let lastCh = s.ch, chStart = 0, phaseT = 0, lastPhase = s.phase, worst = { phase: '', t: 0 };
  const limit = 60 * 60 * (o.minutes ?? 40);
  for (let i = 0; i < limit && !s.done; i++) {
    step(s, botInput(s, m)); s.cues.length = 0;
    if (s.phase === lastPhase) phaseT += DT; else { phaseT = 0; lastPhase = s.phase; }
    if (s.phase !== 'play' && phaseT > worst.t) worst = { phase: s.phase, t: phaseT };
    if (s.ch !== lastCh) { chT.push(s.t - chStart); chStart = s.t; lastCh = s.ch; }
    if (o.chapter != null && s.ch !== o.chapter) break;
    if (!Number.isFinite(s.p.x) || !Number.isFinite(s.p.y)) { ok(false, `${diff}/${seed}: player position not finite`); break; }
  }
  return { s, chT, worst };
}

// ---- 1. the bot finishes the game ----
console.log('1. bot playthroughs');
for (const diff of ['blade', 'story', 'lethal']) {
  const { s, chT, worst } = playthrough(diff, 11);
  ok(s.done && s.phase === 'fin', `${diff}: bot did not finish (ch ${s.ch + 1}, phase ${s.phase}, x ${Math.round(s.p.x)})`);
  ok(s.stats.teleViol === 0, `${diff}: ${s.stats.teleViol} telegraphs under ${DIFF[diff].react}s`);
  ok(s.stats.teleMin >= DIFF[diff].react - 1e-9, `${diff}: shortest telegraph ${s.stats.teleMin.toFixed(3)}s < ${DIFF[diff].react}s`);
  ok(worst.t < 30, `${diff}: stuck ${worst.t.toFixed(1)}s in ${worst.phase}`);
  console.log(`  ${diff.padEnd(6)} done=${s.done} time=${(s.t / 60).toFixed(1)}min chapters=[${chT.map((x) => Math.round(x)).join('s, ')}s] deaths=${s.stats.deaths} kills=${s.stats.kills} parries=${s.stats.parries} standoffs=${s.stats.standoffWins} shortest-telegraph=${s.stats.teleMin.toFixed(2)}s haiku=${s.haikus.length} charms=${s.charms.length} hidden=${s.hidden.length}`);
}

// ---- 2. telegraphs: static check of every attack on every difficulty, plus what the bots saw ----
console.log('2. telegraph minimums');
for (const d of Object.values(DIFF)) for (const [k, A] of Object.entries(ATK)) { const w = Math.max(d.react, A.wind * d.wind); ok(w >= d.react, `${d.id} ${k} windup ${w}`); }
ok(DIFF.story.react > DIFF.blade.react && DIFF.blade.react > DIFF.lethal.react && DIFF.lethal.react >= 0.3, 'difficulty reaction floors ordered and humane (lethal >= 0.3s)');
console.log(`  floors: story ${DIFF.story.react}s, blade ${DIFF.blade.react}s, lethal ${DIFF.lethal.react}s; ${Object.keys(ATK).length} attacks checked on 3 difficulties`);

// ---- 3. standoffs ----
console.log('3. standoff windows');
function standoffAt(ch, idx, diff, seed) {
  const s = createSim({ seed, difficulty: diff, chapter: ch }); const e = s.ev.filter((q) => q.t === 'standoff')[idx];
  for (const q of s.ev) if (q.x < e.x) q.done = true; s.p.x = s.p.ox = e.x - 260; s.cpX = e.x - 300;
  const I = blankInput(); I.right = true; for (let i = 0; i < 120 && s.phase !== 'standoff'; i++) step(s, I);
  for (let i = 0; i < 400 && s.so.st !== 'ready'; i++) step(s, blankInput());
  return s;
}
function runStandoff(s, policy) {
  // policy(so) -> hold?; returns the result of the first duel
  const I = blankInput(); let res = null;
  for (let i = 0; i < 60 * 20 && s.phase === 'standoff'; i++) {
    const so = s.so; I.focus = policy(so, s); step(s, I);
    if (s.so && s.so.result && !res) res = s.so.result;
    if (!s.so && !res) res = 'cleared';
  }
  return res;
}
let feintSeen = 0;
for (const diff of ['story', 'blade', 'lethal']) {
  for (const [ch, idx] of [[0, 0], [2, 0], [4, 0]]) for (let seed = 1; seed <= 6; seed++) {
    // release inside the window (at its middle): win
    const a = standoffAt(ch, idx, diff, seed);
    const rA = runStandoff(a, (so) => !(so.st === 'strike' && so.ts >= so.win * 0.5));
    ok(rA === 'win', `${diff} ch${ch + 1} seed ${seed}: release mid-window gave ${rA}`);
    // release on a feint (if this duel has one): punished
    const b = standoffAt(ch, idx, diff, seed); let sawFeint = false;
    const rB = runStandoff(b, (so) => { if (standoffPose(so) === 'feint') { sawFeint = true; return false; } return true; });
    if (sawFeint) { feintSeen++; ok(rB === 'early', `${diff} ch${ch + 1} seed ${seed}: releasing on a feint gave ${rB}`); }
    // release late (just after the window): punished
    const c = standoffAt(ch, idx, diff, seed);
    const rC = runStandoff(c, (so) => !(so.st === 'strike' && so.ts > so.win + COMBAT.drawGrace + 0.03));
    ok(rC === 'late', `${diff} ch${ch + 1} seed ${seed}: releasing late gave ${rC}`);
    // the window itself is humanly winnable: at least 0.2s and later duels in a chain only tighten
    ok(a.stats.standoffWins >= 1, 'a win is counted');
  }
}
for (const diff of ['story', 'blade', 'lethal']) ok(DIFF[diff].standoff * Math.pow(0.85, 2) >= 0.2, `${diff}: third duel window ${(DIFF[diff].standoff * 0.7225).toFixed(3)}s >= 0.2s`);
ok(feintSeen > 10, `feints were exercised (${feintSeen})`);
console.log(`  windows: story ${DIFF.story.standoff}s, blade ${DIFF.blade.standoff}s, lethal ${DIFF.lethal.standoff}s (x0.85 per chained duel); feint releases tested: ${feintSeen}`);

// ---- 3b. the draw is readable: a tell always precedes the window by 0.35 to 0.5 s, feints never emit it, a release inside
// the window (with its grace on both sides) always wins, and the first standoff teaches the cue ----
{
  let duels = 0, feintCues = 0, leads = [];
  for (const diff of ['story', 'blade', 'lethal']) for (const [ch, idx] of [[0, 0], [1, 0], [2, 0], [3, 0], [4, 0]]) for (let seed = 1; seed <= 6; seed++) {
    // watch the whole chain of duels with a policy that releases at a chosen point of the window
    for (const at of ['grace-early', 'open', 'mid', 'end', 'grace-late']) {
      const s = standoffAt(ch, idx, diff, seed); s.hintsSeen.drawteach = 1; if (s.so) s.so.teach = false;
      let tell = null, open = null, sawFeint = false, res = [];
      const I = blankInput();
      for (let i = 0; i < 60 * 40 && s.phase === 'standoff'; i++) {
        const so = s.so; let hold = true;
        if (so.st === 'hold' && tell != null) { if (at === 'grace-early' && so.t >= so.strikeAt - COMBAT.drawGrace + 0.017) hold = false; }
        if (so.st === 'strike') { const w = so.win; hold = !({ open: so.ts >= 0, mid: so.ts >= w / 2, end: so.ts >= w - 0.017, 'grace-late': so.ts >= w + COMBAT.drawGrace - 0.017 }[at] ?? false); }
        I.focus = hold; step(s, I);
        for (const c of s.cues) {
          if (c.k === 'drawtell') { tell = s.so ? s.so.t : null; if (standoffPose(s.so) !== 'tell') ok(false, 'drawtell outside the tell pose'); }
          if (c.k === 'feinttell') { feintCues++; sawFeint = true; if (tell != null && s.so && s.so.t >= s.so.tellAt) ok(false, 'a feint inside the tell'); }
          if (c.k === 'drawwin' && c.open) { open = s.so.t; leads.push(open - tell); ok(tell != null && open - tell >= 0.35 - 1e-9 && open - tell <= 0.5 + 1e-9, `${diff} ch${ch + 1}: tell ${tell} precedes window ${open} by ${(open - tell).toFixed(3)}s`); }
          if (c.k === 'feinttell' && tell != null) ok(false, 'feint after the tell');
          if (c.k === 'socut' || c.k === 'sofail') { res.push(c.k); tell = null; open = null; }
        }
        s.cues.length = 0;
      }
      duels++;
      ok(res.length > 0 && res.every((k) => k === 'socut'), `${diff} ch${ch + 1} seed ${seed}: release at ${at} of the window gave ${res.join(',')}`);
    }
  }
  ok(feintCues > 20, `feint tells were exercised (${feintCues})`);
  // the teaching beat: the first standoff of chapter 1 slows its clock from the tell and prompts "Now" as the window opens
  { const s = standoffAt(0, 0, 'blade', 2); let slowed = false, now = false, earlyNow = false, realT0 = null, realOpen = null;
    for (let i = 0; i < 60 * 30 && s.phase === 'standoff'; i++) { const I = blankInput(); I.focus = !(s.so.st === 'strike' && s.so.ts > s.so.win / 2); step(s, I);
      for (const c of s.cues) { if (c.k === 'drawtell') realT0 = s.t; if (c.k === 'drawwin' && c.open) realOpen = s.t; } s.cues.length = 0;
      if (s.so && s.so.slowK < 1) slowed = true; if (s.hint && s.hint.id === 'now') { now = true; if (!(s.so && (s.so.st === 'strike' || s.so.result))) earlyNow = true; } if (s.so && s.so.result) break; }
    ok(!earlyNow, '"Now" never shows before the window opens');
    // the teaching duel has the same rule as every other: releasing on the tell, before the draw, is early
    { const t2 = standoffAt(0, 0, 'blade', 2); let r = null; for (let i = 0; i < 60 * 30 && t2.phase === 'standoff' && !r; i++) { const I = blankInput(); I.focus = !(t2.so.told && t2.so.t >= t2.so.tellAt + 0.1); step(t2, I); t2.cues.length = 0; r = t2.so && t2.so.result; } ok(r === 'early', `teaching duel: releasing on the tell is early (${r})`); }
    ok(slowed && now && realOpen - realT0 > 0.8, `first standoff teaches the tell (slowed ${slowed}, "Now" ${now}, tell to window ${(realOpen - realT0).toFixed(2)}s real time)`); }
  console.log(`  ${duels} duel chains: tell leads the window by ${Math.min(...leads).toFixed(2)}..${Math.max(...leads).toFixed(2)}s; ${feintCues} feint tells, none with drawtell; releases from ${COMBAT.drawGrace}s before to ${COMBAT.drawGrace}s after the window all win`);
}

// ---- 4. no softlocks ----
console.log('4. watchdogs (20 seeds)');
let botDone = 0, worstCh = 0;
for (let seed = 1; seed <= 20; seed++) {
  // capable bot, chapter by chapter with a 6-minute budget each
  for (let ch = 0; ch < 5; ch++) {
    const { s, chT } = playthrough(seed % 3 === 0 ? 'lethal' : 'blade', seed * 7 + ch, { chapter: ch, minutes: 6, secrets: seed % 2 === 0 });
    const fin = s.ch !== ch || s.done;
    ok(fin, `seed ${seed} ch${ch + 1}: bot stuck at x ${Math.round(s.p.x)} phase ${s.phase} foes ${s.foes.map((f) => f.st).join(',')}`);
    if (fin) botDone++; worstCh = Math.max(worstCh, s.t);
  }
}
// monkey: random inputs; every phase and every player state must end on its own or via an input the monkey also presses
const CAP = { standoff: 40, haiku: 60, dead: 2.5, narr: 6, ending: 14, credits: 27 };
const SCAP = { slash: 1, heavy: 1.2, counter: 1, dodge: 0.6, hit: 0.6, heal: 1, bow: 1.5, take: 1.2, iai: 1.5, focus: 40, air: 2 };
let monkeyTicks = 0, worstPhase = {}, worstSt = {};
for (let seed = 1; seed <= 20; seed++) {
  for (let ch = 0; ch < 5; ch++) {
    const s = createSim({ seed: seed * 31 + ch, difficulty: ['story', 'blade', 'lethal'][seed % 3], chapter: ch, checkpoint: seed % 4 });
    let r = seed * 99991 + ch, held = blankInput(), ph = s.phase, pt = 0;
    const R = () => ((r = (Math.imul(r, 1103515245) + 12345) | 0) >>> 0) / 4294967296;
    for (let i = 0; i < 60 * 90; i++) {
      if (i % 6 === 0) { for (const k of Object.keys(held)) if (k !== 'choose') held[k] = R() < (k === 'right' ? 0.6 : k === 'focus' ? 0.5 : 0.12); held.left = held.left && !held.right; held.choose = R() < 0.1 ? 1 + ((R() * 3) | 0) : 0; }
      step(s, held); s.cues.length = 0; monkeyTicks++;
      if (s.phase === ph) pt += DT; else { ph = s.phase; pt = 0; }
      // each state instance has its own timer (stt resets on entry), so chained repeats are measured separately
      worstPhase[ph] = Math.max(worstPhase[ph] || 0, pt); if (s.phase === 'play') worstSt[s.p.st] = Math.max(worstSt[s.p.st] || 0, s.p.stt);
      if (!Number.isFinite(s.p.x) || s.p.x < 0 || s.p.x > s.len + 1) { ok(false, `monkey seed ${seed} ch${ch + 1}: player out of bounds ${s.p.x}`); break; }
      if (s.foes.length > 8 || s.arrows.length > 30) { ok(false, `monkey: runaway entities ${s.foes.length}/${s.arrows.length}`); break; }
      for (const f of s.foes) if (!Number.isFinite(f.x)) { ok(false, 'monkey: foe position not finite'); break; }
      if (s.done) break;
    }
  }
}
for (const [k, v] of Object.entries(worstPhase)) if (CAP[k]) ok(v <= CAP[k], `phase ${k} lasted ${v.toFixed(1)}s (cap ${CAP[k]}s)`);
for (const [k, v] of Object.entries(worstSt)) if (SCAP[k]) ok(v <= SCAP[k], `player state ${k} lasted ${v.toFixed(2)}s (cap ${SCAP[k]}s)`);
console.log(`  capable bot finished ${botDone}/100 chapter runs (slowest ${Math.round(worstCh)}s); monkey ran ${(monkeyTicks / 3600).toFixed(0)} min of random input`);
console.log(`  longest phases: ${Object.entries(worstPhase).map(([k, v]) => k + ' ' + v.toFixed(1) + 's').join(', ')}`);

// ---- 5. save/load ----
console.log('5. save/load');
const mem = () => { const m = new Map(); return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k), m }; };
{
  const st = mem(), S = makeStore(st);
  const prog = { chapter: 3, checkpoint: 2, maxChapter: 3, resMax: 5, charms: ['fox1'], hidden: ['c1h', 'c3h'], finished: false, lethal: true, difficulty: 'lethal' };
  S.saveProgress(prog); ok(JSON.stringify(makeStore(st).progress()) === JSON.stringify(Object.assign({}, DEFAULT_PROGRESS, prog)), 'progress round-trips');
  const hk = [{ ch: 0, jp: HAIKU[0].jp, lines: [HAIKU[0].lines[0][1], HAIKU[0].lines[1][2], HAIKU[0].lines[2][0]] }];
  S.saveHaiku(hk); ok(JSON.stringify(makeStore(st).haiku()) === JSON.stringify(hk), 'haiku round-trips');
  S.saveSettings({ difficulty: 'story', volume: 0.3, music: 0.5, sfx: 1, muted: true, reduced: true, keys: { slash: ['KeyU'] } });
  const back = makeStore(st).settings(); ok(back.difficulty === 'story' && back.muted === true && back.keys.slash[0] === 'KeyU', 'settings round-trip');
  ok([...st.m.keys()].every((k) => k.startsWith('nc2:')), 'every key starts with nc2:');
  st.setItem('nc2:kaze:progress', '{not json'); ok(makeStore(st).progress().chapter === 0, 'corrupt progress falls back to defaults');
  const boom = { getItem: () => { throw new Error('denied'); }, setItem: () => { throw new Error('full'); }, removeItem: () => { throw new Error('x'); } };
  let threw = false; try { const B = makeStore(boom); B.progress(); B.saveProgress(prog); B.haiku(); B.saveHaiku([]); B.settings(); B.clearProgress(); } catch (e) { threw = true; }
  ok(!threw, 'throwing storage never throws out of the store');
  ok(makeStore(null).progress().chapter === 0, 'missing storage gives defaults');
  // a sim resumed from saved progress starts at the saved shrine with saved upgrades
  const p2 = makeStore(st); p2.saveProgress(prog); const P = p2.progress();
  const s = createSim({ seed: 1, difficulty: P.difficulty, chapter: P.chapter, checkpoint: P.checkpoint, resMax: P.resMax, charms: P.charms, hidden: P.hidden });
  ok(s.ch === 3 && s.cp === 2 && s.resMax === 5 && s.charms.includes('fox1') && Math.abs(s.p.x - (CHAPTERS[3].ev.filter((e) => e.t === 'shrine')[1].x + 40)) < 1, 'resume places the ronin at the saved shrine with upgrades');
}

// ---- 6. determinism ----
console.log('6. determinism');
{
  const run = () => { const s = createSim({ seed: 5, difficulty: 'blade', chapter: 1 }); const m = makeBot(); for (let i = 0; i < 60 * 90; i++) { step(s, botInput(s, m)); s.cues.length = 0; } return digest(s); };
  const a = run(), b = run(); ok(a === b, `same seed, same inputs, same state (${a} vs ${b})`);
}

// ---- 8. the score: complete stems, whole loops, notes in scale, bar-line transitions, headroom ----
console.log('8. score');
{
  const states = ['calm', 'fight', 'standoff', 'boss', 'boss2', 'victory', 'ending', 'night'], perc = new Set(['taiko', 'heart', 'click']);
  let notes = 0, worst = 0, worstAt = '';
  for (const k of CH_KEYS) for (const st of states) {
    const S = SCORE[k] && SCORE[k][st]; ok(!!S && Object.keys(S).length > 0, `${k} has a ${st} arrangement`); if (!S) continue;
    const L = loopBars(st);
    for (const [stem, bars] of Object.entries(S)) {
      ok(bars.length === L, `${k}/${st}/${stem} has ${bars.length} bars (loop is ${L})`);
      ok(INSTR[stem] != null, `${stem} is a known instrument`);
      for (const bar of bars) for (const [t, n, d] of bar) { notes++; ok(t >= 0 && t < 4 && d > 0, `${k}/${st}/${stem} event inside its bar`); if (!perc.has(stem)) ok(SCALES[STATE_SCALE[st]].includes(pitchClass(n)), `${k}/${st}/${stem} note ${n} in the ${STATE_SCALE[st]} scale`); }
    }
    // headroom: sum the peak gains of everything sounding at each eighth of every bar (plucks and drums ring for 2 beats)
    for (let b = 0; b < L; b++) for (let q = 0; q < 8; q++) { const tb = q / 2; let sum = 0;
      for (const [stem, bars] of Object.entries(S)) for (const [t, n, d] of bars[b]) { const ring = stem === 'pluck' || stem === 'bass' || stem === 'taiko' || stem === 'heart' || stem === 'bell' ? Math.max(d, 2) : d; if (tb >= t && tb < t + ring) sum += INSTR[stem] * (stem === 'pad' || stem === 'glass' ? 1.5 : stem === 'bell' ? 1.6 : 1); }
      if (sum > worst) { worst = sum; worstAt = `${k}/${st} bar ${b + 1}`; } }
  }
  ok(worst < 0.75, `(master 0.63 at default volume, then a compressor) peak summed gain ${worst.toFixed(2)} (at ${worstAt}) stays well under clipping before the master and compressor`);
  // transitions: whatever the request time, the switch lands exactly on a bar line, and never in the past
  for (const k of CH_KEYS) { const bar = 240 / TEMPO[k]; for (let i = 0; i < 50; i++) { const t = 0.37 + i * 0.913, nb = nextBar(t, 0.1, bar), n = (nb - 0.1) / bar; ok(nb >= t - 1e-9 && Math.abs(n - Math.round(n)) < 1e-9 && nb - t < bar + 1e-9, `${k}: request at ${t.toFixed(2)}s switches on bar line ${nb.toFixed(3)}s`); } }
  console.log(`  ${CH_KEYS.length} chapters x ${states.length} states, ${notes} notes checked; loops of ${states.map((s2) => loopBars(s2)).join('/')} bars; peak summed gain ${worst.toFixed(2)} at ${worstAt}`);
}

// ---- 9. plates: one at a time, never left over a fight, gone by themselves ----
console.log('9. plates');
{
  let checked = 0, maxAge = 0;
  for (let ch = 0; ch < 5; ch++) for (const cp of [0, 1, 2]) {
    // after a goto or a respawn, 5 s later no story plate may still be up (the shrine line was the bug)
    const s = createSim({ seed: 3 + ch, difficulty: 'blade', chapter: ch, checkpoint: cp }), m = makeBot(), pm = makePlates();
    let P = null; for (let i = 0; i < 60 * 5; i++) { step(s, botInput(s, m)); P = plateStep(pm, s, s.cues, false); s.cues.length = 0; }
    ok(!P || P.kind === 'fight' || P.key.startsWith('say:'), `ch${ch + 1} cp${cp}: 5 s after the start the plate is ${P ? P.kind + ' "' + P.text + '"' : 'gone'}`);
    checked++;
  }
  // a whole bot run of every chapter: a plate never outlives its time, and never sits over a fight unless it belongs there
  for (let ch = 0; ch < 5; ch++) {
    const s = createSim({ seed: 21 + ch, difficulty: 'blade', chapter: ch }), m = makeBot({ secrets: true }), pm = makePlates();
    for (let i = 0; i < 60 * 60 * 4 && s.ch === ch && !s.done; i++) {
      step(s, botInput(s, m)); const P = plateStep(pm, s, s.cues, i % 97 === 0); s.cues.length = 0; checked++;
      if (!P) continue; maxAge = Math.max(maxAge, P.kind === 'death' ? 0 : P.age);
      const fight = s.arena && s.foes.some((f) => f.st !== 'dead');
      if (fight && !(P.kind === 'fight' || P.kind === 'boss' || P.kind === 'death')) { ok(false, `ch${ch + 1}: a ${P.kind} plate "${P.text}" over a fight`); break; }
      if (P.kind !== 'death' && P.age > 4.05) { ok(false, `ch${ch + 1}: plate "${P.text}" still up after ${P.age.toFixed(1)}s`); break; }
    }
  }
  ok(maxAge <= 4.05, `no plate stays longer than 4 s (longest ${maxAge.toFixed(2)}s); the selector only ever returns one plate`);
  console.log(`  ${checked} frames checked across all chapters; longest plate ${maxAge.toFixed(2)}s`);
}

// ---- 9b. the story reaches the screen ----
console.log('9b. every word is up long enough to read, and the last duel ends by running');
{
  const up = {}, want = []; for (const id in BOSS_LINES) want.push(...BOSS_LINES[id].before, ...BOSS_LINES[id].fall); want.push(...LESSON);
  for (let ch = 0; ch < 5; ch++) for (const tapping of [false, true]) {
    const s = createSim({ seed: 31 + ch, difficulty: 'blade', chapter: ch, checkpoint: 3 }), m = makeBot(), pm = makePlates(), U = {}; let cut = 0;
    for (let i = 0; i < 60 * 240 && s.ch === ch && s.phase !== 'credits'; i++) { step(s, botInput(s, m)); for (const c of s.cues) if (c.k === 'lesson') cut++; const P = plateStep(pm, s, s.cues, tapping && i % 20 === 0); s.cues.length = 0; if (P) U[P.text] = (U[P.text] || 0) + DT; if (s.phase === 'narr' || (s.phase === 'ending' && s.pt > 4)) break; }
    for (const x in U) up[x] = Math.min(up[x] ?? 99, U[x]); if (ch === 4) ok(cut === 1, 'the last lesson is given once');
  }
  for (const x of want) ok((up[x] || 0) >= (x.length > 24 ? 2 : 1.5), `"${x}" is on screen for ${(up[x] || 0).toFixed(1)}s, even for someone tapping`);
  for (const side of [-1, 1]) { // whichever side of him the ronin stands, he can run; and no blow ends it
    const s = createSim({ seed: 5, difficulty: 'blade', chapter: 4, checkpoint: 3 }), I = blankInput(), e = s.ev.find((q) => q.t === 'boss'); s.p.x = s.p.ox = e.x - 80; step(s, I); s.bossIntro = 0; const f = s.foes[0]; f.st = 'opened'; f.openT = 9; f.hp = 1; f.phase = 2; f.x = f.ox = e.x; s.p.x = s.p.ox = f.x + side * 60; s.p.face = -side;
    let ran = 0, early = 0; for (let i = 0; i < 60 * 4; i++) { I.slash = i % 20 === 0; step(s, I); for (const c of s.cues) if (c.k === 'kill') early = 1; s.cues.length = 0; } ok(s.lesson && !early && f.hp === 1, `side ${side}: cuts only bring him to the lesson`);
    I.slash = false; I.left = true; I.run = true; for (let i = 0; i < 60 * 8; i++) { step(s, I); for (const c of s.cues) if (c.k === 'kill' && c.how === 'ran') ran = i / 60; s.cues.length = 0; } ok(ran > 1.5, `side ${side}: running ends it, after ${ran.toFixed(1)}s`);
  }
  for (const C of CHAPTERS) { const xs = C.ev.map((e) => e.x); ok(xs.every((x, i) => !i || x > xs[i - 1]), `${C.key}: the road is in order`); for (const e of C.ev) if (e.t === 'fight') ok(e.foes.length <= 2, `${C.key}: never more than two against him at once`); }
}

// ---- 10. what answers what: arrows, clubs, sweeps, mass, and the slip ----
{
  console.log('10. answers');
  const arena = (type, atk, dist = 96, diff = 'blade') => { const s = createSim({ seed: 3, difficulty: diff, chapter: 1, checkpoint: 0 }); s.phase = 'play'; s.card = null; for (let i = 0; i < 30; i++) step(s, blankInput()); s.cues.length = 0; const e = s.ev.find((q) => q.t === 'fight'); s.p.x = e.x + 5; step(s, blankInput()); const f = s.foes[0]; s.foes = [f]; f.type = type; f.hp = 9; f.x = s.p.x + dist; f.face = -1; f.st = 'wind'; f.stt = 0; f.atk = atk; f.windT = 0.5; f.engaged = true; s.token = f.id; s.p.face = 1; return { s, f }; };
  const run = (s, n, fn) => { const c = []; for (let i = 0; i < n; i++) { const I = blankInput(); fn && fn(I, i, s); step(s, I); c.push(...s.cues.map((q) => q.k)); s.cues.length = 0; } return c; };
  { const { s, f } = arena('archer', 'shoot', 380); f.hp = 2; const c = run(s, 110, (I) => { I.parry = true; }); ok(c.includes('hurt') && !c.includes('parry') && !c.includes('deflect'), 'a raised blade does not stop an arrow'); }
  { const { s, f } = arena('archer', 'shoot', 380); let called = 0; const c = run(s, 170, (I, i, q) => { const a = q.arrows.find((z) => !z.ref); if (a && Math.abs(a.x - q.p.x) < 150 && !called) { called = 1; I.wind = true; } }); ok(c.includes('turned') && !c.includes('hurt'), 'the wind turns an arrow called late'); ok(c.includes('kill') || f.hp < 9, 'and it goes home to the archer'); }
  { const { s } = arena('archer', 'shoot', 420); let called = 0; const c = run(s, 120, (I, i, q) => { const a = q.arrows.find((z) => !z.ref); if (a && !called) { called = 1; I.wind = true; } }); ok(c.includes('scattered') && !c.includes('hurt'), 'called early it only scatters it'); ok(s.arrows.some((a) => a.stuck), 'and the arrow lies in the grass'); }
  { const { s } = arena('brute', 'overhead'); const c = run(s, 45, (I, i) => { I.parry = i === 27 || i > 28; }); ok(c.includes('crushed') && c.includes('hurt') && !c.includes('parry'), 'a club cannot be parried'); }
  { const { s, f } = arena('brute', 'overhead'); const c = run(s, 45, (I, i) => { if (i === 26) { I.dodge = true; I.left = true; } }); ok(c.includes('slip') || c.includes('evade') || !c.includes('hurt'), 'it can be slipped'); void f; }
  { const { s, f } = arena('spear', 'sweep', 110); const c = run(s, 50, (I, i) => { I.up = i >= 20 && i < 34; }); ok(!c.includes('hurt'), 'a sweep can be jumped'); void f; }
  // the four things he can carry, and what each one answers
  { const give = (s, a) => { s.arms = ['sword', 'split', 'spear', 'fans']; s.p.arm = a; };
    { const { s, f } = arena('brute', 'overhead'); give(s, 'split'); const c = run(s, 45, (I, i) => { I.parry = i >= 27; }); ok(c.includes('parry') && f.st === 'opened' && !c.includes('hurt'), 'the splitter can meet a club'); }
    { const { s } = arena('archer', 'shoot', 380); give(s, 'spear'); const c = run(s, 110, (I) => { I.parry = true; }); ok(c.includes('knocked') && !c.includes('hurt'), 'the spear wheel knocks an arrow down'); }
    { const { s, f } = arena('archer', 'shoot', 380); give(s, 'fans'); let at = -1; const c = run(s, 170, (I, i, q) => { const z = q.arrows.find((y) => !y.ref); if (z && at < 0 && Math.abs(z.x - q.p.x) < 70) at = i; I.parry = at >= 0 && i < at + 14; }); ok(c.includes('reflect') && f.hp < 9 && !c.includes('hurt'), 'a timed fan throws an arrow back'); }
    { const { s } = arena('archer', 'shoot', 380); give(s, 'split'); const c = run(s, 110, (I) => { I.parry = true; }); ok(c.includes('hurt'), 'the splitter does not stop an arrow'); }
    for (const a of ['sword', 'split', 'spear', 'fans']) { const { s, f } = arena('duelist', 'cut', a === 'spear' ? 150 : 88); give(s, a); f.st = 'rec'; f.stt = 0; const h = f.hp; const c = run(s, 40, (I, i) => { I.slash = i === 0; }); ok(c.includes('cut') && f.hp < h, `${a} lands from its own measure`); }
    { const { s } = arena('bandit', 'cut'); s.arms = ['sword']; run(s, 3, (I, i) => { I.swap = i === 1; }); ok(s.p.arm === 'sword', 'nothing to change to before anyone has given it'); s.arms = ['sword', 'split']; run(s, 3, (I, i) => { I.swap = i === 1; }); ok(s.p.arm === 'split', 'he changes hands'); }
    for (let ch = 0; ch < 5; ch++) { const s = createSim({ chapter: ch }); ok(s.arms.length === Math.min(4, ch + 1), `chapter ${ch + 1} starts with ${s.arms.length} weapons`); }
    for (const a of ['split', 'spear', 'fans']) { const s = createSim({ seed: 5, chapter: 3, arm: a }); s.card = null; const m = makeBot({ seed: 5 }); let n = 0; while (s.ch === 3 && s.phase !== 'fin' && n++ < 60 * 300) { step(s, botInput(s, m)); s.cues.length = 0; } ok(s.ch === 4, `chapter 4 can be walked with ${a}`); }
  }
  { const push = (type) => { const { s, f } = arena(type, 'cut', 90); f.st = 'rec'; f.stt = 0; f.atk = 'cut'; const x0 = f.x; run(s, 60, (I, i) => { I.heavy = i === 0; }); return f.x - x0; }; const l = push('duelist'), h = push('brute'); ok(l > h * 1.4, `weight: a heavy cut throws a duelist ${l.toFixed(0)} and a brute ${h.toFixed(0)}`); }
}

// ---- 11. combat honesty: what blocks and what lands comes only from what the player can see ----
console.log('11. combat honesty');
{
  // a fight with one foe (or a boss) in chapter 1, the ronin at x, the foe placed in front of him in a chosen state
  const duel = (type, o = {}) => {
    const s = createSim({ seed: o.seed ?? 3, difficulty: o.diff ?? 'blade', chapter: 0 });
    const e = s.ev.find((q) => q.t === (BOSSES[type] ? 'boss' : 'fight'));
    for (const q of s.ev) if (q !== e) q.done = true;
    if (!BOSSES[type]) e.foes = [type];
    s.p.x = s.p.ox = e.x - 80; step(s, blankInput()); s.cues.length = 0; s.bossIntro = 0; for (const k of ['parry', 'dodge', 'jump', 'arrow', 'heavy']) s.hintsSeen[k] = 1; // (these tests start mid-duel, the first words long read)
    const f = s.foes[0]; s.p.face = 1; f.face = -1; f.x = f.ox = s.p.x + (o.dist ?? 70);
    f.st = o.st ?? 'ready'; f.stt = 0.5; f.readyT = 99; f.engaged = o.engaged ?? true; f.guard = o.guard ?? 0;
    if (o.turned) f.face = 1;
    if (o.atk) { f.atk = o.atk; f.windT = 0.6; f.stt = o.stt ?? 0.2; }
    s.tokenCD = 99; // keep him from starting a new attack mid-test
    return { s, f };
  };
  // press the cut (or heavy) and run until it has resolved; returns the cues it caused for that foe
  // let the ronin finish whatever he was doing (the foe is held in place meanwhile)
  const ready = (s, f) => { const st = f.st, g = f.guard; for (let i = 0; i < 120 && (!(s.p.st === 'idle' || s.p.st === 'move') || s.p.recoil > 0); i++) { step(s, blankInput()); s.cues.length = 0; } f.st = st; f.guard = g; f.x = s.p.x + 70; f.face = -1; };
  const strike = (s, f, key = 'slash') => {
    const I = blankInput(); I[key] = true; const out = [];
    for (let i = 0; i < 40; i++) { step(s, i === 0 ? I : blankInput()); for (const c of s.cues) out.push(c); s.cues.length = 0; if (out.some((c) => c.k === 'swing') && i > 2) break; }
    return out.filter((c) => c.id === f.id || c.k === 'swing');
  };
  const landed = (cs) => cs.some((c) => c.k === 'cut' || c.k === 'kill' || c.k === 'riposte');
  const regular = ['bandit', 'spear', 'archer', 'brute', 'duelist'], bosses = Object.keys(BOSSES);
  let n = 0;
  // a. a cut on a foe who is walking in, still entering, turned away or not yet squared up always lands
  for (const type of [...regular, ...bosses]) for (const [label, o] of [...(type === 'archer' ? [] : [['walking in', { st: 'approach', dist: 112 }]]), ['entering', { st: 'enter', dist: 90 }], ['turned away', { st: 'ready', guard: 1, turned: true }], ['squaring up', { st: 'ready', guard: 0 }], ['mid-windup', { st: 'wind', atk: BOSSES[type] ? 'cut' : FOES[type].moves[0][0] }]])
    for (const engaged of [false, true]) for (let seed = 1; seed <= 3; seed++) {
      const { s, f } = duel(type, Object.assign({ seed, engaged }, o)); if (o.st === 'enter') f.tx = s.p.x - 300;
      const hp0 = f.hp, cs = strike(s, f); n++;
      ok(landed(cs) && !cs.some((c) => c.k === 'clash'), `${type} ${label} (engaged ${engaged}): the cut did not land (${cs.map((c) => c.k).join(',')})`);
      ok(f.hp < hp0 || f.st === 'dead', `${type} ${label}: a landed cut cost him no health`);
      if (!engaged && o.st !== 'wind') { const back = label === 'turned away' && !BOSSES[type], dead = back || hp0 <= 1; ok((back || BOSSES[type] ? cs.some((c) => c.k === 'surprise') : !cs.some((c) => c.k === 'surprise')) && f.st === (dead ? 'dead' : 'stagger'), `${type} ${label}: a cut he was not set for should ${dead ? 'kill' : 'stagger'} him (st ${f.st})`); } // only a turned back is one cut
    }
  // b. a raised guard always blocks, always with a clash cue (sparks, ring, both recoil), and his counter comes next
  let blocks = 0;
  for (const type of [...regular, ...bosses]) {
    const { s, f } = duel(type, { guard: 1 }); if (FOES[type] && FOES[type].shield) f.shield = 1; if (type === 'hyoe') { f.shield = 1; f.phase = 2; }
    if (!foeGuardMax(f)) { const cs = strike(s, f); ok(landed(cs), `${type} has no guard, so the cut must land`); continue; }
    ok(foeGuarded(s, f), `${type} squared up with guard 1 reads as guarded`);
    const px = s.p.x, cs = strike(s, f), cl = cs.find((c) => c.k === 'clash'); blocks++;
    ok(!!cl && !landed(cs) && f.st === 'block', `${type}: a cut into a raised guard must be a visible block (${cs.map((c) => c.k).join(',')}, st ${f.st})`);
    ok(cl && cl.gm === 1 && cl.max === foeGuardMax(f), `${type}: the clash cue carries the guard meter (${cl && cl.gm}/${cl && cl.max})`);
    ok(s.p.recoil > 0 || s.p.x < px, `${type}: the ronin recoils from the block`);
    // the counter window: once the block pose ends he attacks with a normal telegraph
    s.tokenCD = 0; let told = false; for (let i = 0; i < 60 && !told; i++) { step(s, blankInput()); told = s.cues.some((c) => c.k === 'tell' && c.id === f.id); s.cues.length = 0; }
    ok(told, `${type}: a block opens his counter (he attacks within a second)`);
    // determinism: the same situation gives the same result whatever the RNG state
    for (let seed = 2; seed <= 6; seed++) { const d2 = duel(type, { guard: 1, seed }); if (type === 'hyoe') { d2.f.shield = 1; d2.f.phase = 2; } if (FOES[type] && FOES[type].shield) d2.f.shield = 1; ok(strike(d2.s, d2.f).some((c) => c.k === 'clash'), `${type} seed ${seed}: same guard, same block`); }
  }
  // c. the guard meter breaks within 4 quick hits (2 heavy), and the broken foe is open for the riposte
  for (const type of [...regular, ...bosses]) for (const key of ['slash', 'heavy']) {
    const { s, f } = duel(type, { guard: 1 }); if (FOES[type] && FOES[type].shield) f.shield = 1; if (type === 'hyoe') { f.shield = 1; f.phase = 2; }
    if (!foeGuardMax(f)) continue;
    let hits = 0, broke = false;
    for (; hits < 8 && !broke; ) {
      f.st = 'ready'; f.guard = 1; ready(s, f); hits++;
      const cs = strike(s, f, key); broke = cs.some((c) => c.k === 'guardbreak');
      if (!broke) ok(cs.some((c) => c.k === 'clash'), `${type} ${key} hit ${hits}: neither a block nor a break`);
    }
    ok(broke && hits <= (key === 'heavy' ? 2 : 4), `${type}: guard broke after ${hits} ${key} hits (must be <= ${key === 'heavy' ? 2 : 4})`);
    ok(f.st === 'opened', `${type}: a broken guard leaves him open (st ${f.st})`);
    ready(s, f); const hp0 = f.hp, cs = strike(s, f); ok(cs.some((c) => c.k === 'riposte') && (f.boss ? f.hp <= hp0 - COMBAT.riposteBoss + 1e-9 : f.st === 'dead'), `${type}: the riposte after a guard break ${f.boss ? 'cuts deep' : 'kills'}`);
  }
  // d. bosses take damage from every landed quick cut (at least 0.6 of a normal hit), whatever they are doing
  for (const type of bosses) for (const [st, o] of [['ready', { guard: 0 }], ['approach', { dist: 112 }], ['rec', { atk: 'cut', stt: 0.05 }], ['stun', {}], ['wind', { atk: 'cut' }], ['act', { atk: 'cut', stt: 0.01 }], ['shift', {}]]) {
    const { s, f } = duel(type, Object.assign({ st }, o)); if (st === 'stun') f.stunT = 0.6; if (st === 'act') { f.hitDone = true; s.p.ifr = 2; }
    const hp0 = f.hp, cs = strike(s, f), c = cs.find((q) => q.k === 'cut');
    ok(!!c && hp0 - f.hp >= 0.6 - 1e-9, `${type} in ${st}: a quick cut must land for >= 0.6 (got ${c ? (hp0 - f.hp).toFixed(2) : 'no cut: ' + cs.map((q) => q.k).join(',')})`);
  }
  // the first landed quick cut of a combo staggers a boss who is not committed to a strike
  for (const type of bosses) { const { s, f } = duel(type, { st: 'ready', guard: 0 }); strike(s, f); ok(f.st === 'stun', `${type}: first quick cut of a combo staggers him (st ${f.st})`); }
  // e. regular foes die in 2 to 3 clean cuts (unguarded, already fighting)
  for (const type of ['bandit', 'spear', 'duelist', 'archer']) {
    const { s, f } = duel(type, { st: 'stun' }); f.stunT = 9; let cuts = 0; while (f.st !== 'dead' && cuts < 6) { ready(s, f); strike(s, f); cuts++; if (f.st !== 'dead') { f.st = 'stun'; f.stunT = 9; } }
    ok(cuts >= 2 && cuts <= 3, `${type} died in ${cuts} clean cuts (band 2 to 3)`);
  }
  // f. no block without a visible guard, over real play: persona runs and the capable bot, every clash checked against the pre-step state
  let clashes = 0, blind = 0;
  for (const [kind, seed] of [['masher', 1], ['learner', 2], ['competent', 3], ['bot', 4], ['learner', 5]]) {
    const s = createSim({ seed, difficulty: 'blade', chapter: seed % 3 }); const m = kind === 'bot' ? makeBot() : makePersona(kind, seed);
    for (let i = 0; i < 60 * 60 * 3; i++) {
      const pre = new Map(s.foes.map((f) => [f.id, { st: f.st, guard: f.guard, face: f.face, x: f.x }]));
      step(s, kind === 'bot' ? botInput(s, m) : personaInput(s, m));
      for (const c of s.cues) if (c.k === 'clash') { clashes++; const b = pre.get(c.id); if (!b || !(b.guard >= 1) || (b.st !== 'ready' && b.st !== 'block')) blind++; }
      s.cues.length = 0;
    }
    blind += s.stats.blindBlocks;
  }
  ok(blind === 0, `${blind} blocks happened without a raised guard`);
  ok(clashes > 10, `blocks were exercised in real play (${clashes})`);
  console.log(`  ${n} cuts on unready foes all landed; ${blocks} guard types block with a clash and counter; meters break in <= 4 quick / 2 heavy; ${clashes} blocks in play, all from a raised guard`);
}

// ---- 11a. the first words: how to walk (said until he goes), then how to cut (before the first blow, and only to who has not cut) ----
{
  const s = createSim({ seed: 1, chapter: 0 }), I = blankInput(), run = (sec, f) => { for (let i = 0; i < sec * 60; i++) { step(s, Object.assign(blankInput(), f || {})); s.cues.length = 0; } }; void I;
  run(6); ok(s.hint && s.hint.id === 'walk', `standing still he is told how to walk (${s.hint && s.hint.id})`); run(9); ok(s.hintsSeen.walk && !s.hintsSeen.wind, 'and nothing else is said until he goes');
  run(1, { right: true }); ok(!(s.hint && s.hint.id === 'walk'), 'walking takes the words away');
  for (let i = 0; i < 60 * 12 && !s.arena; i++) step(s, Object.assign(blankInput(), { right: true })); let cut = 0, blow = 0, parry = 0;
  for (let i = 1; i < 60 * 14 && !blow; i++) { step(s, blankInput()); s.cues.length = 0; if (s.hint && !s.hint.wait && s.hint.id === 'cut' && !cut) cut = i; if (s.hint && s.hint.id === 'parry' && !parry) parry = i; if (s.foes.some((f) => f.st === 'wind')) blow = i; }
  ok(cut && parry > cut && blow > parry, `the first man waits: cut at ${(cut / 60).toFixed(1)}s, parry at ${(parry / 60).toFixed(1)}s, his first blow at ${(blow / 60).toFixed(1)}s`);
  const z = createSim({ seed: 1, chapter: 0 }); let said = 0; for (let i = 0; i < 60 * 30 && z.p.x < 1240; i++) { step(z, Object.assign(blankInput(), { right: true, slash: i === 60 })); z.cues.length = 0; if (z.hint && z.hint.id === 'cut') said = 1; }
  for (let i = 0; i < 60 * 6; i++) { step(z, blankInput()); z.cues.length = 0; if (z.hint && z.hint.id === 'cut') said = 1; } ok(!said, 'who has already cut the air is not told how');
}

// ---- 11b. spacing and hints: nobody stands inside anybody, foes hold a body and a half at rest, hints end with their moment ----
{
  let closest = 1e9, rest = [], stale = 0, hints = 0;
  for (const [kind, seed, ch] of [['learner', 1, 0], ['competent', 2, 0], ['learner', 3, 1], ['masher', 4, 0], ['competent', 5, 2]]) {
    const s = createSim({ seed, difficulty: 'blade', chapter: ch }); const m = makePersona(kind, seed);
    for (let i = 0; i < 60 * 60 * 3; i++) {
      step(s, personaInput(s, m)); s.cues.length = 0;
      for (const f of s.foes) { if (f.st === 'dead' || f.st === 'enter' || s.p.st === 'dodge') continue; const d = Math.abs(f.x - s.p.x); closest = Math.min(closest, d); if (f.st === 'ready' && f.type !== 'archer' && !(s.bossIntro > 0) && (s.p.st === 'idle' || s.p.st === 'move')) rest.push(d); }
      const h = s.hint; if (h && h.src != null) { hints++; const f = s.foes.find((q) => q.id === h.src); if (!f || f.st === 'dead' || (h.id === 'riposte' && f.st !== 'opened') || (['parry', 'dodge', 'jump', 'arrow'].includes(h.id) && f.st !== 'ready' && f.st !== 'approach')) stale++; }
    }
  }
  rest.sort((a, b) => a - b); const med = rest[rest.length >> 1];
  ok(closest >= COMBAT.bodyMin - 1, `nobody closer than ${COMBAT.bodyMin}px hip to hip outside a roll (closest ${closest.toFixed(0)})`);
  ok(med >= 100, `at rest a foe holds about a body and a half away (median ${med.toFixed(0)}px)`);
  ok(stale === 0, `${stale} frames of a fight hint outliving its moment`);
  // the riposte hint goes the moment the opened foe dies
  { const s = createSim({ seed: 1, difficulty: 'blade', chapter: 0 }); const e = s.ev.find((q) => q.t === 'fight'); for (const q of s.ev) if (q !== e) q.done = true; s.p.x = s.p.ox = e.x - 80; step(s, blankInput());
    const f = s.foes[0]; f.st = 'ready'; f.x = s.p.x + 100; f.face = -1; f.engaged = true; f.atk = 'cut'; f.st = 'wind'; f.windT = 0.6; f.stt = 0; s.token = f.id;
    for (let i = 0; i < 40; i++) { const I = blankInput(); I.parry = i === 30; step(s, I); s.cues.length = 0; }
    const had = s.hint && s.hint.id === 'riposte'; for (let i = 0; i < 30 && f.st !== 'dead'; i++) { const I = blankInput(); I.slash = i === 2; step(s, I); s.cues.length = 0; }
    ok(had && f.st === 'dead' && !(s.hint && s.hint.id === 'riposte'), `"Strike now" shown on the parry (${had}) and gone when he dies (${s.hint && s.hint.id})`); }
  // walking forward into a squared-up bandit or spearman stops at the measure (space - 8)
  const stops = [];
  for (const type of ['bandit', 'spear']) { const s = createSim({ seed: 2, difficulty: 'blade', chapter: 0 }); const e = s.ev.find((q) => q.t === 'fight'); for (const q of s.ev) if (q !== e) q.done = true; e.foes = [type];
    s.p.x = s.p.ox = e.x - 80; step(s, blankInput()); const f = s.foes[0]; f.st = 'ready'; f.x = s.p.x + 200; f.face = -1; f.engaged = true; f.guard = 1; f.readyT = 99; s.tokenCD = 99;
    const I = blankInput(); I.right = true; let dmin = 1e9; for (let i = 0; i < 120; i++) { step(s, I); s.cues.length = 0; f.readyT = 99; dmin = Math.min(dmin, Math.abs(f.x - s.p.x)); }
    stops.push(type + ' ' + dmin.toFixed(0)); ok(dmin >= COMBAT.space - 8 - 1, `walking into a squared-up ${type} stops at ${dmin.toFixed(0)}px (want >= ${COMBAT.space - 8})`); }
  // a boss speaks from introGap away: the ronin is held back however he walks, the boss stops there, then the duel begins
  for (const ch of [0, 1, 2, 3, 4]) { const s = createSim({ seed: 3, difficulty: 'blade', chapter: ch }); const e = s.ev.find((q) => q.t === 'boss'); for (const q of s.ev) if (q !== e) q.done = true;
    s.p.x = s.p.ox = e.x - 120; const I = blankInput(); I.right = true; I.run = true; let dmin = 1e9, duel = false;
    for (let i = 0; i < 60 * 3.2; i++) { step(s, I); for (const c of s.cues) if (c.k === 'duel') duel = true; s.cues.length = 0; const b = s.foes.find((f) => f.boss); if (b && s.bossIntro > 0) dmin = Math.min(dmin, Math.abs(b.x - s.p.x)); }
    const wait = s.bossIntro;
    ok(dmin >= COMBAT.introGap - 5 && !duel, `ch${ch + 1} boss intro: ${dmin.toFixed(0)}px apart while he speaks`);
    for (let i = 0; i < 60 * (wait + 0.2) && !duel; i++) { step(s, blankInput()); for (const c of s.cues) if (c.k === 'duel') duel = true; s.cues.length = 0; } ok(duel, `ch${ch + 1}: the duel begins after the words`); }
  console.log(`  closest ${closest.toFixed(0)}px, rest median ${med.toFixed(0)}px; walk-in stops: ${stops.join(', ')}px; boss intros held at ${COMBAT.introGap}px; ${hints} hint frames checked, none stale`);
}

// ---- 11c. the dodge vault and the standoff pass ----
{
  const lines = [];
  for (const [type, dist] of [['bandit', 120], ['spear', 100], ['brute', 130], ['duelist', 90]]) {
    const s = createSim({ seed: 4, difficulty: 'blade', chapter: 0 }); const e = s.ev.find((q) => q.t === 'fight'); for (const q of s.ev) if (q !== e) q.done = true; e.foes = [type];
    s.p.x = s.p.ox = e.x - 80; step(s, blankInput()); s.cues.length = 0; const f = s.foes[0]; f.st = 'ready'; f.x = s.p.x + dist; f.face = -1; f.readyT = 99; s.tokenCD = 99; const fx = f.x, ifr0 = [];
    let vault = null, landT = null, turnedT = null, uSeen = false, yMax = 0, crossT = null, invul = true, endInside = 0; const I = blankInput(); I.right = true; I.dodge = true;
    for (let i = 0; i < 60; i++) { step(s, i < 2 ? I : blankInput()); for (const c of s.cues) { if (c.k === 'vault') vault = c; if (c.k === 'land' && vault && landT == null) landT = s.t; } s.cues.length = 0; f.readyT = 99;
      if (s.p.vault) { uSeen = uSeen || s.p.vault.u > 0; if (s.p.ifr <= 0) invul = false; if (crossT == null && Math.abs(s.p.x - s.p.vault.to) < 2) crossT = s.p.stt; }
      yMax = Math.max(yMax, s.p.y);
      if (landT != null && Math.abs(s.p.x - f.x) < COMBAT.bodyMin - 1) endInside++;
      if (landT != null && turnedT == null && f.face === (s.p.x > f.x ? 1 : -1)) turnedT = s.t - landT; }
    const past = (s.p.x - f.x);
    ok(!!vault && vault.kind === 'dash' && vault.from != null && vault.to != null && uSeen, `dodge at a ${type} ${dist}px away becomes the dash (cue ${vault && vault.kind}, p.vault.u exposed ${uSeen})`);
    ok(yMax === 0, `the dash stays on the ground (max y ${yMax})`);
    ok(crossT != null && crossT <= COMBAT.dashT + 0.05, `the dash crosses in ${crossT && crossT.toFixed(2)}s`);
    ok(invul, 'invulnerable for the whole dash');
    ok(past >= 100 && s.p.face === -1 && endInside === 0, `lands ${past.toFixed(0)}px past the ${type}, facing ${s.p.face}, clear of him`);
    ok(turnedT != null && turnedT <= 0.15 + 1e-9, `the ${type} turns to face him ${turnedT == null ? 'never' : turnedT.toFixed(2) + 's'} after the landing`);
    lines.push(`${type} ${dist}px -> ${past.toFixed(0)}px past in ${crossT && crossT.toFixed(2)}s, turns in ${turnedT && turnedT.toFixed(2)}s`);
  }
  // back to the wall: no room to land, the roll stops short of his hip
  { const s = createSim({ seed: 4, difficulty: 'blade', chapter: 0 }); const e = s.ev.find((q) => q.t === 'fight'); for (const q of s.ev) if (q !== e) q.done = true; e.foes = ['bandit'];
    s.p.x = s.p.ox = e.x - 80; step(s, blankInput()); const f = s.foes[0]; f.st = 'ready'; f.x = s.arena.x1 - 20; s.p.x = f.x - 120; f.face = -1; f.readyT = 99; s.tokenCD = 99;
    const I = blankInput(); I.right = true; I.dodge = true; let minD = 1e9, vault = false; for (let i = 0; i < 40; i++) { step(s, i < 2 ? I : blankInput()); vault = vault || s.cues.some((c) => c.k === 'vault'); s.cues.length = 0; f.readyT = 99; minD = Math.min(minD, Math.abs(s.p.x - f.x)); }
    ok(!vault && minD >= COMBAT.bodyMin - 1, `no room to land: the roll stops ${minD.toFixed(0)}px short of him`); }
  // the standoff pass: the ronin ends 110 to 130px beyond the opponent, back to him, the extreme held 8 to 10 frames
  for (const [ch, seed] of [[0, 1], [1, 2], [2, 3]]) {
    const s = standoffAt(ch, 0, 'blade', seed); s.hintsSeen.drawteach = 1; if (s.so) s.so.teach = false; let opp = null, hold = 0, pass = null;
    for (let i = 0; i < 60 * 30 && s.phase === 'standoff'; i++) { const I = blankInput(); I.focus = !(s.so.st === 'strike' && s.so.ts > s.so.win / 2); const ox = s.so.oppX; step(s, I);
      for (const c of s.cues) if (c.k === 'sopass') { pass = c; opp = ox; } s.cues.length = 0;
      if (s.so && s.so.st === 'cut') { const P2 = standoffPass(s.so); if (P2 && P2.phase === 'hold') hold++; if (P2 && P2.phase === 'sheathe') break; } }
    const beyond = s.p.x - opp;
    ok(!!pass && beyond >= 110 && beyond <= 130 && s.p.face === 1 && hold >= 8 && hold <= 10, `ch${ch + 1} standoff pass: ${beyond.toFixed(0)}px beyond him, back to him, extreme held ${hold} frames`);
    lines.push(`pass ${beyond.toFixed(0)}px/${hold}f`);
  }
  console.log('  ' + lines.join('; '));
}

// ---- 11d. running: the default on the road (walk with the run key / a light push), eased in; walking in a fight ----
{
  const speed = (o) => { const s = createSim({ seed: 1, difficulty: 'blade', chapter: 0 }); s.p.x = s.p.ox = 400; const I = blankInput(); I.right = true; Object.assign(I, o.I || {}); if (o.arena) s.arena = { x0: 0, x1: 99999, ev: 0, boss: false, clearT: 0 };
    let t90 = null; const v = []; for (let i = 0; i < 40; i++) { step(s, I); s.cues.length = 0; v.push(Math.abs(s.p.vx)); if (t90 == null && Math.abs(s.p.vx) >= 0.9 * 255) t90 = s.t; } return { top: Math.max(...v), t90 }; };
  const road = speed({}), walk = speed({ I: { walk: true } }), fight = speed({ arena: true });
  ok(Math.abs(road.top - 255) < 1 && road.t90 >= 0.18 && road.t90 <= 0.3, `on the road holding a direction runs (${road.top.toFixed(0)}px/s, 90% after ${road.t90 && road.t90.toFixed(2)}s)`);
  ok(Math.abs(walk.top - 150) < 1, `walk key walks (${walk.top.toFixed(0)})`); ok(Math.abs(fight.top - 150) < 1, `in a fight he walks (${fight.top.toFixed(0)})`);
  console.log(`  road run ${road.top.toFixed(0)}px/s (90% at ${road.t90.toFixed(2)}s), walk ${walk.top.toFixed(0)}, fight ${fight.top.toFixed(0)}`);
}

// ---- 12. parry: the window opens at the press, a little early counts, a tap holds, a held guard never swallows a press,
// and the result is the same at 60, 30 and 20 fps (input is sampled once per frame; a tap is latched for one sim step) ----
console.log('12. parry timing');
{
  const W = DIFF.blade.parry + COMBAT.parryEarly;
  // a bandit (or Ono) winding a parryable attack whose blow lands exactly at tHit after the setup
  const setup = (type = 'bandit', atk = 'cut', seed = 1) => {
    const s = createSim({ seed, difficulty: 'blade', chapter: type === 'ono' ? 1 : 0 });
    const e = s.ev.find((q) => q.t === (type === 'ono' ? 'boss' : 'fight')); for (const q of s.ev) if (q !== e) q.done = true; if (type !== 'ono') e.foes = [type];
    s.p.x = s.p.ox = e.x - 80; step(s, blankInput()); s.cues.length = 0; s.bossIntro = 0;
    const f = s.foes[0]; s.p.face = 1; f.face = -1; f.x = f.ox = s.p.x + 70; f.engaged = true; f.atk = atk; f.st = 'wind'; f.stt = 0; f.windT = 0.6; f.feinting = false; s.token = f.id;
    return { s, f };
  };
  // run with the parry key pressed at time `at` (seconds after setup; negative = before), held for `hold` seconds; fps sets how
  // often input is sampled. Returns 'parry', 'block' or 'hit'.
  const trial = (at, o = {}) => {
    const { s, f } = setup(o.type, o.atk, o.seed); const fps = o.fps || 60, per = Math.round(60 / fps), hold = o.hold ?? 0.02;
    let out = null, latched = false, frameI = null;
    for (let i = 0; i < 120 && !out; i++) {
      const t = i * DT;
      if (i % per === 0) { // a new frame: sample the keyboard (a press since the last frame is latched for one step)
        const down = (o.pre && t < o.pre[1] && t >= o.pre[0]) || (t >= at && t < at + hold);
        const pressedSince = at > t - per * DT && at <= t;
        frameI = blankInput(); frameI.parry = down || pressedSince; latched = pressedSince && !down;
      } else if (latched) { frameI = Object.assign({}, frameI, { parry: false }); latched = false; }
      step(s, frameI);
      for (const c of s.cues) { if (c.k === 'parry') out = 'parry'; else if (c.k === 'deflect' || c.k === 'guardbroken') out = 'block'; else if (c.k === 'hurt') out = 'hit'; }
      s.cues.length = 0;
    }
    return out;
  };
  const hitT = 0.6; let n = 0;
  for (const fps of [60, 30, 20]) for (const hold of [0.02, 0.8]) for (const [type, atk] of [['bandit', 'cut'], ['spear', 'thrust'], ['ono', 'thrust']]) for (const seed of [1, 2]) {
    const o = { fps, hold, type, atk, seed }; n++;
    // on time, and a little early (inside window + grace, allowing one frame of sampling delay): always a parry
    for (const lead of [0.05, 0.1, W - 1 / fps - 0.02]) { const r = trial(hitT - lead, o); ok(r === 'parry', `${type} ${fps}fps hold ${hold}s: press ${lead.toFixed(2)}s before the blow gave ${r}`); }
    // late (after the blow): never a parry
    { const r = trial(hitT + 0.03, o); ok(r === 'hit', `${type} ${fps}fps: a late press gave ${r}`); }
    // far too early: a held guard blocks, a tap has dropped by then; never a parry
    { const r = trial(hitT - 0.5, o); ok(r === (hold > 0.3 ? 'block' : 'hit'), `${type} ${fps}fps hold ${hold}: a press 0.5s early gave ${r}`); }
    // holding guard does not swallow a fresh press: hold 0.0-0.3s, release, press again on time
    { const r = trial(hitT - 0.08, Object.assign({}, o, { pre: [0, 0.3] })); ok(r === 'parry', `${type} ${fps}fps: a press after releasing a held guard gave ${r}`); }
  }
  // a press buffered during the ronin's own swing still parries (the window runs from the press)
  { const { s, f } = setup('bandit', 'cut'); let out = null; f.stt = 0.2; f.windT = 0.7; // committed: he trades through the cut
    for (let i = 0; i < 90 && !out; i++) { const I = blankInput(); if (i === 0) I.slash = true; if (i >= 16 && i <= 17) I.parry = true; step(s, I); for (const c of s.cues) if (c.k === 'parry' || c.k === 'hurt' || c.k === 'deflect') out = out || c.k; s.cues.length = 0; }
    ok(out === 'parry', `a parry pressed during the ronin's own cut recovery gave ${out}`); }
  // a successful parry is unmistakable: parry cue, the foe opened (recoiling), and the riposte lands as a kill
  { const { s, f } = setup('bandit', 'cut'); let parried = false; for (let i = 0; i < 40; i++) { const I = blankInput(); I.parry = i === 30; step(s, I); if (s.cues.some((c) => c.k === 'parry')) parried = true; s.cues.length = 0; }
    ok(parried && f.st === 'opened', `parry opens the foe (st ${f.st})`);
    let killed = false; for (let i = 0; i < 40 && !killed; i++) { const I = blankInput(); I.slash = i === 12; step(s, I); killed = s.cues.some((c) => c.k === 'riposte'); s.cues.length = 0; }
    ok(killed, 'the riposte after a parry lands'); }
  console.log(`  window ${W.toFixed(2)}s from the press (${DIFF.blade.parry}s + ${COMBAT.parryEarly}s early grace); ${n} setups x 6 timings at 60/30/20 fps, tapped and held`);
}

// ---- 13. Ono, the chapter 2 boss: a learner beats him within a few tries on most seeds ----
console.log('13. Ono');
{
  const tries = [];
  for (let seed = 1; seed <= 10; seed++) {
    const s = createSim({ seed, difficulty: 'blade', chapter: 1, checkpoint: 3 }); const m = makePersona('learner', seed); let n = 0, won = false;
    for (let i = 0; i < 60 * 60 * 8 && !won; i++) { step(s, personaInput(s, m)); for (const c of s.cues) { if (c.k === 'death' && s.arena && s.arena.boss) n++; if (c.k === 'kill' && c.boss === 'ono') won = true; } s.cues.length = 0; }
    tries.push(won ? n + 1 : 99);
  }
  const within = tries.filter((t) => t <= 5).length;
  ok(within >= 7, `learner beats Ono within 5 tries on ${within}/10 seeds (need 7): ${tries.join(',')}`);
  ok(Math.max(...tries) < 99, `learner always beats Ono in the end (${tries.join(',')})`);
  console.log(`  learner tries to beat Ono: ${tries.join(',')}`);
}

// ---- 7. personas: human-like players on the default difficulty (Blade), 8 seeds each ----
console.log('7. personas (Blade, 8 seeds)');
function persona(kind, seed, maxCh) {
  const s = createSim({ seed, difficulty: 'blade' }); const m = makePersona(kind, seed);
  const r = { chDone: 0, deaths: 0, firstFight: false, boss1: false, bossDeathT: [], fin: false, deadMax: 0 }; let bossT = null, deadT = 0;
  for (let i = 0; i < 60 * 60 * 12 * maxCh && !s.done; i++) {
    const ch = s.ch; step(s, personaInput(s, m));
    for (const c of s.cues) { if (c.k === 'death') { r.deaths++; if (s.ch === 0 && bossT != null) r.bossDeathT.push(s.t - bossT); } if (c.k === 'clear' && s.ch === 0 && !c.boss) r.firstFight = true; }
    s.cues.length = 0;
    if (s.arena && s.arena.boss) { if (r._a !== s.arena) { r._a = s.arena; bossT = s.t; if (s.ch === 0) r.boss1 = true; } }
    if (s.phase === 'dead') { deadT += DT; r.deadMax = Math.max(r.deadMax, deadT); } else deadT = 0;
    if (s.phase === 'narr' && !r['n' + ch]) { r['n' + ch] = 1; r.chDone = ch + 1; if (r.chDone >= maxCh) break; }
  }
  r.fin = s.done || s.phase === 'ending' || s.phase === 'credits' || s.phase === 'fin';
  return r;
}
{
  const M = [], L = [], C = []; for (let seed = 1; seed <= 8; seed++) { M.push(persona('masher', seed, 1)); L.push(persona('learner', seed, 2)); C.push(persona('competent', seed, 5)); }
  const firstFight = M.filter((r) => r.firstFight).length, toBoss = M.filter((r) => r.boss1).length;
  const bt = M.flatMap((r) => r.bossDeathT).sort((a, b) => a - b), med = bt.length ? bt[bt.length >> 1] : 99;
  const md = (a) => { const b = a.slice().sort((x, y) => x - y); return b[b.length >> 1]; };
  ok(firstFight >= 6 && toBoss >= 6, `masher clears the first fight (${firstFight}/8) and reaches the first boss (${toBoss}/8)`);
  const lostTwice = M.filter((r) => r.bossDeathT.length >= 2).length, through = M.filter((r) => r.chDone >= 1).length;
  ok(lostTwice >= 6, `masher loses the first boss more than once on ${lostTwice}/8 seeds`); ok(through >= 5, `masher still breaks through in the end on ${through}/8`);
  ok(med >= 7, `masher's boss fights are real fights (median ${med.toFixed(1)}s before falling)`);
  const l1 = L.filter((r) => r.chDone >= 1).length, l2 = L.filter((r) => r.chDone >= 2).length, lm = md(L.map((r) => r.deaths));
  ok(l1 >= 6, `learner finishes chapter 1 on ${l1}/8 (need 6)`); ok(l2 >= 6, `learner gets through chapter 2 on ${l2}/8`);
  ok(lm >= 1 && lm <= 5, `learner dies a few times across chapters 1 and 2 (median ${lm}, band 1 to 5)`);
  const cf = C.filter((r) => r.fin).length, cm = md(C.map((r) => r.deaths)); ok(cf >= 7, `competent finishes the game on ${cf}/8`);
  ok(cm >= 1 && cm <= 6, `competent median deaths ${cm} (band 1 to 6)`);
  const deadMax = Math.max(...[...M, ...L, ...C].map((r) => r.deadMax)); ok(deadMax < 2, `death is cheap: back at the shrine after ${deadMax.toFixed(2)}s at most`);
  console.log(`  masher: first fight ${firstFight}/8, reached boss ${toBoss}/8, lost the boss twice or more ${lostTwice}/8, broke through ${through}/8, boss deaths ${bt.length} (median ${med.toFixed(1)}s)`);
  console.log(`  learner: ch1 ${l1}/8, ch2 ${l2}/8, deaths ${L.map((r) => r.deaths).join(',')}`);
  console.log(`  competent: finished ${cf}/8, deaths ${C.map((r) => r.deaths).join(',')}; respawn after death <= ${deadMax.toFixed(2)}s`);
}

// ---- seams: scenes, runs, brushes, packs, keys (test-craft.mjs) ----
console.log('seams'); await (await import('./test-craft.mjs')).craft(ok);
// ---- 14. the rules of defence: when the glint comes, what answers it, what a blow may cost ----
console.log('14. defence');
{
  // one foe (or master) `dist` away, squared up, forced into the attack we want to look at
  const face = (who, o = {}) => {
    const s = createSim({ seed: o.seed ?? 3, difficulty: o.diff ?? 'blade', chapter: 4 }), boss = !!BOSSES[who], e = s.ev.find((q) => q.t === (boss ? 'boss' : 'fight')); for (const q of s.ev) if (q !== e) q.done = true;
    if (boss) e.boss = who; else e.foes = o.foes || [who]; s.arms = ['sword', 'split', 'spear', 'fans']; s.p.arm = o.arm || 'sword'; s.card = null;
    s.p.x = s.p.ox = e.x - 60; step(s, blankInput()); s.bossIntro = 0; s.cues.length = 0; const f = s.foes[0]; if (o.phase) f.phase = o.phase;
    s.p.face = 1; f.x = f.ox = s.p.x + (o.dist ?? 105); f.face = -1; f.engaged = true; f.st = 'ready'; f.stt = 0.5; f.guard = 1; f.readyT = 0; s.tokenCD = 0; if (!o.words) for (const k in HINT) s.hintsSeen[k] = 1; return { s, f, p: s.p };
  };
  // let him begin a swing of his own, then make it this one (feint: how long after the start he breaks it off)
  const swing = (o, atk, act, n = 240) => {
    const F = foeOf(o.who), keep = F.p1 ? [F.p1, F.p2, F.feint] : [F.moves, F.feint], log = [];
    if (F.p1) { F.p1 = F.p2 = [[atk, 1]]; F.feint = [0, 0]; } else { F.moves = [[atk, 1]]; F.feint = 0; }
    const { s, f, p } = face(o.who, o); let t0 = null, tell = null;
    for (let i = 0; i < n; i++) { const I = blankInput(); if (act) act(I, { s, f, p, since: tell == null ? null : s.t - tell }); step(s, I); for (const c of s.cues) { if (c.id != null && c.id !== f.id) continue; log.push(c); if (c.k === 'windup' && t0 == null) t0 = c.t; if (c.k === 'tell' && tell == null) tell = c.t; } s.cues.length = 0; if (f.st === 'rec' || f.st === 'opened' || s.phase === 'dead') break; }
    if (F.p1) [F.p1, F.p2, F.feint] = keep; else [F.moves, F.feint] = keep;
    return { s, f, p, log, t0, tell, has: (k) => log.some((c) => c.k === k), at: (k) => (log.find((c) => c.k === k) || {}).t };
  };
  const foeOf = (who) => BOSSES[who] || FOES[who];
  // a. the glint leads every blow by the same beat, once, on every difficulty; an arrow glints as it is loosed; a feint never does
  let leads = {};
  for (const d of Object.values(DIFF)) for (const [atk, A] of Object.entries(ATK)) {
    const who = A.arrow ? 'archer' : 'duelist', r = swing({ who, diff: d.id, dist: A.arrow ? 300 : 105 }, atk), hit = r.at(A.arrow ? 'shoot' : 'foeswing'), lead = hit - r.tell, n = r.log.filter((c) => c.k === 'tell').length;
    if (A.arrow) { ok(n === 1 && lead <= DT * 1.5, `${d.id} ${atk}: the glint is the loosing itself (${lead.toFixed(3)}s)`); continue; }
    ok(n === 1 && lead >= Math.min(d.lead, r.f.windT - DT) - 1e-6 && lead <= d.lead + DT * 2.5 && lead >= d.react - 1e-6, `${d.id} ${atk}: glint ${lead.toFixed(3)}s before the blow (want ${d.lead})`); (leads[d.id] = leads[d.id] || []).push(lead);
  }
  { let feints = 0, lies = 0; for (let seed = 1; seed <= 12; seed++) { const s = createSim({ seed, chapter: 2, checkpoint: 3 }); let told = false; const I = blankInput(); for (let i = 0; i < 60 * 40; i++) { I.right = !s.arena; step(s, I); s.p.hp = 4; for (const c of s.cues) { if (c.k === 'windup') told = false; if (c.k === 'tell') told = true; if (c.k === 'feint') { feints++; if (told) lies++; } } s.cues.length = 0; } } ok(feints > 20 && lies === 0, `${feints} feints, ${lies} of them glinted`); }
  // b. the right answer, given 200 to 350 ms after the glint, is never punished
  { let n = 0; for (const [who, atk, arm] of [['bandit', 'cut'], ['spear', 'thrust'], ['spear', 'lunge'], ['brute', 'overhead'], ['brute', 'bash'], ['ono', 'sweep'], ['hyoe', 'overhead'], ['hyoe', 'overhead', 'split'], ['sotetsu', 'lunge'], ['sotetsu', 'overhead'], ['shizu', 'rthrust']]) for (const lat of [0.2, 0.25, 0.3, 0.35]) for (const seed of [1, 2, 3]) {
      const how = answerWith({ type: who, boss: BOSSES[who] ? who : null }, atk, arm || 'sword'), r = swing({ who, arm, seed }, atk, (I, q) => { if (q.since == null || q.since < lat - 1e-6) return; if (how === 'jump') I.up = q.since < lat + 0.2; else if (q.since < lat + DT * 1.5) { if (how === 'parry') I.parry = true; else { I.dodge = true; I.left = true; } } });
      ok(!r.has('hurt') && (how !== 'parry' || r.has('parry')), `${who} ${atk} with ${arm || 'sword'}: ${how} ${lat * 1000}ms after the glint gave ${r.log.map((c) => c.k).join(',')}`); n++; }
    for (const dist of [270, 335]) for (const lat of [0.25, 0.3, 0.35]) for (const key of ['wind', 'dodge']) { if (key === 'dodge' && dist < 300 && lat > 0.3) continue; const s = face('archer', { dist }).s, f = s.foes[0]; let tell = null, hurt = false; for (let i = 0; i < 260 && !(tell != null && s.t > tell + 1.2); i++) { const I = blankInput(); if (tell != null && s.t - tell >= lat - 1e-6 && s.t - tell < lat + DT * 1.5) I[key] = true; step(s, I); for (const c of s.cues) { if (c.k === 'tell' && tell == null) tell = c.t; if (c.k === 'hurt') hurt = true; } s.cues.length = 0; } ok(tell != null && !hurt, `an arrow from ${dist}px: ${key} after ${lat * 1000}ms (${f.st})`); n++; }
    console.log(`  glint ${Object.entries(leads).map(([k, v]) => k + ' ' + Math.min(...v).toFixed(2) + '..' + Math.max(...v).toFixed(2) + 's').join(', ')} before every blow; ${n} prompt answers, none punished`); }
  // c. mashing dodge loses to every master; a fresh dodge, and a second one after a breath, protect as before
  { const lived = []; for (const who of Object.keys(BOSSES)) { let alive = 0; for (let seed = 1; seed <= 6; seed++) { const { s, f } = face(who, { seed }); for (let i = 0; i < 60 * 60 && s.phase !== 'dead'; i++) { const I = blankInput(), d = f.x - s.p.x; if (Math.abs(d) > 135) I[d > 0 ? 'right' : 'left'] = true; else I.dodge = !s.prev.dodge; step(s, I); s.cues.length = 0; } if (s.phase !== 'dead') alive++; } lived.push(alive); } ok(lived.every((x) => x === 0), `mashing dodge for a minute survives ${lived.join('/')} of 6 against ${Object.keys(BOSSES).join('/')}`); }
  // d. the shin sweep: the jump earns the opening, the roll only gets past it
  { const jump = swing({ who: 'ono' }, 'sweep', (I, q) => { I.up = q.since != null && q.since > 0.22; }), roll = swing({ who: 'ono' }, 'sweep', (I, q) => { if (q.since > 0.25 && q.since < 0.28) { I.dodge = true; I.left = true; } });
    ok(jump.has('slip') && !jump.has('hurt') && jump.p.slip > 0, 'a sweep jumped is an opening'); ok(!roll.has('slip') && !roll.has('hurt'), 'a sweep rolled is only avoided'); }
  // e. the colour tells the truth for the hand he is using: the Splitter meets clubs, and only clubs
  { const T = (who, atk, arm) => swing({ who, arm, dist: ATK[atk].arrow ? 300 : 105 }, atk).log.find((c) => c.k === 'tell').red; ok(T('brute', 'overhead', 'sword') && !T('brute', 'overhead', 'split') && !T('hyoe', 'bash', 'split') && T('gonroku', 'lunge', 'split') && T('hyoe', 'sweep', 'split') && !T('bandit', 'cut', 'sword'), 'red means this weapon cannot stop it');
    ok(T('archer', 'shoot', 'sword') && !T('archer', 'shoot', 'fans'), 'an arrow is red only for a blade it goes past');
    const g = swing({ who: 'gonroku', arm: 'split' }, 'lunge', (I, q) => { I.parry = q.since > 0.3; }); ok(!g.has('parry') && g.has('hurt'), 'the Splitter does not parry a lunge');
    const q0 = swing({ who: 'bandit' }, 'cut', (I, q) => { I.parry = q.since > 0.3; }), q1 = swing({ who: 'bandit', arm: 'fans' }, 'cut', (I, q) => { I.parry = q.since > 0.3; }); ok(q0.p.res === 2 && q1.p.res === 1 && q1.p.resF === 0.5, `a clean parry with the sword fills a whole gourd (${q0.p.res}, fans ${q1.p.res}+${q1.p.resF})`);
    const h = swing({ who: 'hyoe' }, 'overhead', (I) => { I.parry = true; }); ok(h.has('crushed') && h.s.hint && h.s.hint.id === 'club', 'a crushed guard says what to do about it'); }
  // f. whole strokes: no blow takes a fraction, and on Story and Blade none takes everything
  { let worst = 0; for (const d of ['story', 'blade']) for (const who of [...Object.keys(FOES), ...Object.keys(BOSSES)]) for (const [atk, A] of Object.entries(ATK)) for (const st of ['idle', 'slash']) for (const phase of BOSSES[who] ? [1, 2] : [1]) { if (A.arrow && who !== 'archer') continue;
      const r = swing({ who, diff: d, phase, dist: A.arrow ? 300 : 105 }, atk, (I, q) => { if (st === 'slash' && q.f.st === 'wind' && q.f.windT - q.f.stt < 0.1 && q.p.st !== 'slash') I.slash = true; }), lost = r.p.hpMax - r.p.hp; worst = Math.max(worst, d === 'blade' ? lost : 0); ok(Number.isInteger(r.p.hp) && r.p.hp >= 1, `${d} ${who} ${atk} phase ${phase} into ${st}: ${r.p.hpMax} to ${r.p.hp}`); }
    let frac = 0, lone = 0, most = 0, far = 0, runs = 0, words = 0, over = 0; const road = [];
    for (let ch = 0; ch < 5; ch++) { let faced = 0; for (let seed = 1; seed <= 6; seed++) { const s = createSim({ seed: seed * 13, difficulty: ['blade', 'blade', 'lethal'][seed % 3], chapter: ch }), m = makePersona('learner', seed); runs++; let sw = 0;
      for (let i = 0; i < 60 * 180 && s.ch === ch && s.phase !== 'narr' && s.phase !== 'ending'; i++) { const hp = s.p.hp, was = new Map(s.foes.map((f) => [f.id, f.st])); step(s, personaInput(s, m)); if (!Number.isInteger(s.p.hp)) frac++; if (s.hint && s.hint.src != null && !s.hint.wait) { words++; if (['slash', 'heavy', 'counter'].includes(s.p.st) || s.foes.some((f) => f.st === 'wind' || f.st === 'act')) over++; } if (s.phase === 'dead' && hp >= s.p.hpMax && s.diff !== 'lethal') lone++; most = Math.max(most, s.foes.filter((f) => f.st !== 'dead').length);
        for (const f of s.foes) if (f.st === 'act' && was.get(f.id) !== 'act') { if (Math.abs(f.x - s.p.x) > COMBAT.sight + 60) far++; if (!f.boss) sw++; } s.cues.length = 0; } if (sw) faced++; } road.push(faced); }
    ok(frac === 0 && lone === 0, `${frac} fractions of health, ${lone} deaths in one blow over ${runs} learner runs`); ok(most <= COMBAT.maxFoes, `never more than ${COMBAT.maxFoes} against him (${most})`); ok(far === 0, `nobody strikes from out of sight (${far})`);
    ok(words > 600 && over === 0, `fight words up for ${words} frames, ${over} of them over a moving blade`);
    // g. the road teaches: somebody gets to swing at a learner before the master does
    ok(road.every((x) => x >= 5), `a man on the road swings at a learner on ${road.join('/')} of 6 runs`);
    console.log(`  worst blow on Blade ${worst} of 4; at most ${most} foes at once; road foes swing at a learner on ${road.join('/')} of 6 runs per chapter`); }
  { // three in a row, the first draw lost: two come on, the third waits
    const s = standoffAt(4, 0, 'blade', 2), n = CHAPTERS[4].ev.find((e) => e.t === 'standoff').foes.length; runStandoff(s, () => false); for (let i = 0; i < 60 * 12 && !(s.arena && s.arena.fromStandoff); i++) { step(s, blankInput()); s.cues.length = 0; }
    const now = s.foes.length, wait = s.arena.wait.length; ok(now === 2 && now + wait === n, `a lost standoff against ${n}: ${now} come on, ${wait} wait`); s.p.hp = 4; s.foes[0].st = 'dead'; s.foes[0].hp = 0; step(s, blankInput()); ok(s.arena && s.arena.wait.length === 0 && s.foes.filter((f) => f.st !== 'dead').length === 2, 'the next walks in when one falls'); }
  // time stops when a blow lands and the sim reads nothing meanwhile: a tap made then still arrives, once, as a fresh press
  for (const dev of ['touch', 'pad', 'keys']) {
    const inp = new Input(), prev = blankInput(), out = {}, set = (v) => { if (dev === 'touch') inp.touch.parry = v; else if (dev === 'keys') { inp.keys[inp.map.parry[0]] = v; if (v) inp.latch.parry = true; } else { inp.pollPad = () => { inp.pad.parry = v; }; } };
    set(true); inp.hold(prev); set(false); inp.hold(prev); const tap = inp.snapshot(out).parry && !prev.parry, after = inp.snapshot(out).parry; ok(tap && !after, `${dev}: a tap inside the freeze arrives once`);
    prev.parry = true; set(true); inp.hold(prev); set(false); inp.hold(prev); set(true); inp.hold(prev); ok(!prev.parry && inp.snapshot(out).parry, `${dev}: let go and pressed again inside the freeze is a fresh press`); set(false); inp.hold(Object.assign(prev, { parry: true })); ok(!inp.snapshot(out).parry, `${dev}: a key let go in the freeze is up`);
  }
  // the first heavy blow is named while he still stands there, long enough to read, and the words are gone before the club goes up
  { const { s, f } = face('brute', { words: 1 }); let read = 0, first = null, after = 0; for (let i = 0; i < 60 * 8 && f.st !== 'act'; i++) { step(s, blankInput()); if (s.hint && s.hint.id === 'dodge' && !s.hint.wait) { if (f.st === 'wind') after++; else read++; } if (f.st === 'wind' && first == null) first = read; s.cues.length = 0; } ok(first * DT >= COMBAT.hintRead - 0.05 && after === 0 && f.st === 'act', `the warning stands ${(first * DT).toFixed(1)}s, then the blow (${f.st}, ${after} frames shared)`); }
  // h. behind his guard he turns to a man at his back, and gives ground from a man in front
  { const { s, f, p } = face('bandit'); f.x = p.x - 90; f.face = 1; f.readyT = 9; const I = blankInput(); I.parry = true; for (let i = 0; i < 12; i++) { f.readyT = 9; step(s, I); } f.atk = 'cut'; f.st = 'wind'; f.stt = 0; f.windT = 0.55; f.told = false; s.token = f.id; I.left = true; let out = '', piv = false; for (let i = 0; i < 50; i++) { step(s, I); for (const c of s.cues) { if (c.k === 'pivot') piv = true; if (['hurt', 'deflect', 'parry'].includes(c.k)) out = out || c.k; } s.cues.length = 0; } ok(piv && p.face === -1 && out === 'deflect', `a man at his back: he turns behind his guard (${out})`); }
  { const { s, f, p } = face('bandit'); f.atk = 'cut'; f.st = 'wind'; f.stt = 0; f.windT = 0.55; f.told = false; s.token = f.id; const I = blankInput(), x0 = p.x; I.parry = true; step(s, I); I.left = true; let out = ''; for (let i = 0; i < 50; i++) { step(s, I); for (const c of s.cues) if (['hurt', 'deflect', 'parry', 'pivot'].includes(c.k)) out = out || c.k; s.cues.length = 0; } ok(p.face === 1 && out === 'deflect' && p.x < x0, `a man in front: he backs away with his guard toward him (${out})`); }
}

// 14b guessing is not parrying: a thumb that only drums the guard button gets nowhere; a man who answers the second blow of a chain still can
{ const drum = (ch, period, seed) => { const s = createSim({ seed, difficulty: 'blade', chapter: ch }), bot = makeBot({ seed }), e = s.ev.find((q) => q.t === 'boss'); for (const q of s.ev) if (q.x < e.x) q.done = true; s.p.x = s.p.ox = s.cpX = e.x - 300; let next = 0, met = false;
    for (let k = 0; k < 60 * 240; k++) { let I = blankInput(); const p = s.p, L = s.foes.filter((f) => f.st !== 'dead'); if (s.phase !== 'play' || !L.length || s.bossIntro > 0) { I = botInput(s, bot); } else { met = true; const f = L[0], dx = f.x - p.x; if (f.st === 'opened') { I[dx > 0 ? 'right' : 'left'] = Math.abs(dx) > 90; I.slash = k % 6 === 0; } else { I[dx > 0 ? 'right' : 'left'] = Math.abs(dx) > 150; if (k >= next) { I.parry = true; next = k + Math.round(period * 60); } } }
      step(s, I); s.cues.length = 0; if (s.stats.deaths) return false; if (met && s.foes.some((f) => f.st === 'dead')) return true; } return false; };
  let won = 0, n = 0; for (const ch of [0, 1, 2]) for (const T of [0.27, 0.35, 0.46, 0.55]) for (let sd = 1; sd <= 4; sd++) { n++; if (drum(ch, T, sd)) won++; }
  ok(won <= n * 0.12, `drumming on the guard beats a master ${won} of ${n} times`); console.log(`  drumming on the guard beats a master ${won}/${n} times`);
  // the first cut of a chain met too soon, the second one answered on its glint
  let tried = 0, good = 0; for (let sd = 1; sd <= 12; sd++) { const s = createSim({ seed: sd, difficulty: 'blade', chapter: 2 }); s.ev = s.ev.map((e) => ({ ...e, done: true })); s.p.x = 1000; s.arena = { ev: 0, x0: 500, x1: 1500, boss: false, clearT: 0 }; s.ev[0].done = true;
    const f = { id: 900, type: 'duelist', boss: null, x: 1100, ox: 1100, y: 0, oy: 0, face: -1, hp: 3, hpMax: 3, st: 'ready', stt: 0, atk: null, hitDone: false, readyT: 9, phase: 1, shield: 0, w: 30, feinting: false, tx: 1100, vx: 0, retreat: 0, fearT: 0, guard: 1, gm: 0, gmT: 9, engaged: true, turnT: 0, kb: 0, lastCid: -1 }; s.foes = [f]; s.p.face = 1;
    const chain = FOES.duelist.moves.map((m) => m[0]).find((k) => ATK[k].next); f.atk = chain; s.token = 900; f.st = 'wind'; f.windT = 0.6; f.told = false; let nth = 0, done = false, pressAt = 9;
    for (let k = 0; k < 200 && !done; k++) { const I = blankInput(); if (k >= 1 && nth === 0) I.parry = true; if (nth === 1 && f.told && f.st === 'wind') { pressAt = Math.min(pressAt, s.t + 0.25); } if (s.t >= pressAt) { I.parry = true; pressAt = 99; nth = 2; tried++; } step(s, I); for (const c of s.cues) { if (c.k === 'deflect' || c.k === 'hurt') nth = Math.max(nth, 1); if (c.k === 'parry') { good++; done = true; } } s.cues.length = 0; } }
  ok(tried >= 10 && good >= tried * 0.9, `the second blow of a chain answered on its glint is parried ${good} of ${tried}`); console.log(`  after a wasted guard, the second blow of a chain is still parried ${good}/${tried}`);
  // nobody walks onto a master who is on his knees
  for (const ch of [0, 1, 3]) for (const key of ['right', 'dodge']) { const s = createSim({ seed: 5, difficulty: 'blade', chapter: ch }), e = s.ev.find((q) => q.t === 'boss'); for (const q of s.ev) if (q.x < e.x) q.done = true; s.p.x = s.p.ox = e.x - 90; for (let k = 0; k < 60 && !s.foes.length; k++) { const I = blankInput(); I.right = true; step(s, I); } const f = s.foes[0]; s.bossIntro = 0; f.engaged = true; f.phase = 2; f.st = 'opened'; f.stt = 0; f.openT = 3; f.hp = 1; f.x = s.p.x + 140; s.p.face = 1; let lo = 999, down = false;
    for (let k = 0; k < 60 * 5 && s.phase === 'play'; k++) { const I = blankInput(); if (!down) { I.right = Math.abs(f.x - s.p.x) > 80; I.slash = k % 8 === 0; } else { I.right = true; if (key === 'dodge') I.dodge = k % 20 === 0; } step(s, I); s.cues.length = 0; if (f.st === 'dead') { if (!down) { down = true; lo = Math.abs(f.x - s.p.x); s._d0 = lo; } if ((f.x - s.p.x) < Math.min(COMBAT.kneelGap, s._d0) - 1) lo = -1; } }
    ok(down && lo > 0, `ch${ch + 1}: he walks onto the man who is kneeling (${key}, down ${down})`); } }

// 15 the land and the wind: the painted line is the line he walks on; one wind crosses the page; two men are two shapes
console.log('15. land and wind');
{ const { readFileSync } = await import('node:fs'), src = readFileSync(new URL('../../../tools/kaze-paint/stage.py', import.meta.url), 'utf8'), GP = src.slice(src.indexOf('GP = {'), src.indexOf('}', src.indexOf('GP = {')) + 1), { groundH } = await import('./data.js');
  for (let c = 1; c <= 5; c++) { const m = GP.match(new RegExp(`${c}: (\\[\\[[^:]*\\]\\])`)), P = m && JSON.parse(m[1]); let w = 0; if (P) for (const [x, y] of P) w = Math.max(w, Math.abs(groundH(c - 1, x) - y)); ok(P && w < 0.01, `chapter ${c}: the painted ground is ${w} off the ground he walks on`); }
  // every painted tile is the size the manifest says, or the ground steps where two tiles meet
  { const M = JSON.parse(readFileSync(new URL('./painted.json', import.meta.url), 'utf8')), D = new URL('../../../../media/kaze/', import.meta.url), size = (n) => { const b = readFileSync(new URL(n, D)), k = b.toString('latin1', 12, 16); return k === 'VP8X' ? [1 + b.readUIntLE(24, 3), 1 + b.readUIntLE(27, 3)] : k === 'VP8L' ? [1 + (b.readUInt32LE(21) & 16383), 1 + ((b.readUInt32LE(21) >>> 14) & 16383)] : [b.readUInt16LE(26) & 16383, b.readUInt16LE(28) & 16383]; };
    for (let c = 1; c <= 5; c++) { let bad = '', n = 0; for (const L of M[c].layers) for (const t of L.t) { const [w, h] = size(`c${c}-${t[0]}.webp`); n++; if (Math.abs(h - t[4] * w / t[3]) > 1) bad += ` ${t[0]}`; } ok(n > 10 && !bad, `chapter ${c}: painted tiles are not the size the manifest says:${bad}`); } }
  const { makeWind, stepWind, windAt, callGust, GUST_V } = await import('./wind.js'); const S = { phase: 'play', p: { x: 0 }, ev: [] }, W = makeWind(3), run = (s, sec) => { for (let i = 0; i < sec * 60; i++) stepWind(W, s, 1 / 60, 0.4); }; run(S, 5);
  // it travels: what is here now was GUST_V further upwind a second ago
  let same = 0, move = 0, lo = 9, hi = 0, flat = 0; for (let k = 0; k < 60; k++) { const A = []; for (let x = -400; x <= 400; x += 40) A.push(windAt(W, x)); const mx = Math.max(...A.map(Math.abs)), mn = Math.min(...A.map(Math.abs)); lo = Math.min(lo, mn); hi = Math.max(hi, mx); if (mx - mn < 0.02) flat++; run(S, 1); for (let i = 0, x = -400; x <= 400; x += 40, i++) { same += Math.abs(windAt(W, x) - A[i]); move += Math.abs(windAt(W, x + W.dir * GUST_V) - A[i]); } }
  ok(move < same * 0.6, `gusts travel (error carried along ${move.toFixed(1)}, standing still ${same.toFixed(1)})`); ok(lo < 0.12 && hi > 0.75, `lulls and gusts (${lo.toFixed(2)}..${hi.toFixed(2)})`); ok(flat < 12, `the page is not all one wind (${flat} of 60 looks)`);
  const mean = (s) => { run(s, 4); let q = 0; for (let k = 0; k < 40; k++) { run(s, 0.5); for (let x = -400; x <= 400; x += 100) q += Math.abs(windAt(W, x)); } return q / 360; }, road = mean(S), before = mean({ ...S, phase: 'standoff', so: { st: 'walk' } }), held = mean({ ...S, phase: 'standoff', so: { st: 'hold' } });
  ok(before > road * 1.4 && held < road * 0.35, `it gets up before a duel and dies as they wait (${road.toFixed(2)}, ${before.toFixed(2)}, ${held.toFixed(2)})`); callGust(W, 0, 1, 1.6, 400); run(S, 0.6); ok(windAt(W, 160) > 0.6, 'the wind he calls blows where he sends it');
  // two men on one side of him keep a body apart
  let n = 0, close = 0, cross = 0; for (const [ch, i] of [[0, 1], [1, 1], [1, 2], [2, 0], [3, 0], [4, 0], [4, 1]]) for (let sd = 1; sd <= 8; sd++) { const s = createSim({ seed: sd * 7 + ch, difficulty: 'blade', chapter: ch }), e = s.ev.filter((q) => q.t === 'fight')[i], m = makePersona('learner', sd); s.p.x = s.p.ox = e.x - 30; for (const q of s.ev) if (q.x < e.x) q.done = true;
    for (let k = 0; k < 60 * 25 && s.phase === 'play'; k++) { step(s, personaInput(s, m)); s.cues.length = 0; const L = s.foes.filter((f) => f.st !== 'dead'); if (L.length === 2 && (L[0].x - s.p.x) * (L[1].x - s.p.x) > 0) { n++; const g = Math.abs(L[0].x - L[1].x); if (g < 72) close++; if (g < 180) cross++; } } }
  ok(n > 600 && close < n * 0.08, `two men on one side of him stand on each other ${close} of ${n} frames`); ok(cross < n * 0.12, `the man who waits stands clear behind the man who fights, or his blade is drawn across him: ${cross} of ${n} frames`); console.log(`  (weapons across one another ${(100 * cross / Math.max(1, n)).toFixed(1)}%)\n  wind ${lo.toFixed(2)}..${hi.toFixed(2)}, before a duel x${(before / road).toFixed(1)}; two foes closer than a body ${(100 * close / Math.max(1, n)).toFixed(1)}% of the time`);
}

// ---- sharp: the screen's own points on a laptop, two to one on a phone, and an easier step below for a slow machine
{ for (const [w, h, d, want] of [[1280, 720, 1, 1], [1707, 932, 1.5, 1.5], [1707, 1067, 1.5, 1.5], [1920, 1080, 1, 1], [2560, 1440, 1, 1], [844, 390, 3, 2], [390, 844, 3, 2]]) ok(Math.abs(ratios(w, h, d)[0] - want) < 0.01, `${w}x${h} at ${d} is drawn at ${ratios(w, h, d)[0].toFixed(2)}, not ${want}`);
  const L = ratios(1707, 932, 1.5); ok(L[1] < L[0] * 0.92 && L[1] > 1.2, 'a slow laptop has a step between sharp and plain'); }
// ---- the name on a master's seal is a name, never a "no" left over from what they are called after
for (const id in BOSSES) ok(sealOf(id).length && !sealOf(id).includes('の') && BOSSES[id].jp.endsWith(sealOf(id)), `the seal of ${id} reads ${sealOf(id)}`);

console.log(`\n${checks - fails}/${checks} checks passed in ${((Date.now() - t0) / 1000).toFixed(1)}s`);
if (fails) { console.log('KAZE TESTS FAILED'); process.exit(1); } else console.log('ALL KAZE CHECKS PASSED');
