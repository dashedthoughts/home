// NEON KUMITE · simulation tests. Run: node src/games/kumite/test.mjs [matches=400] [level=4]
// 1) CPU vs CPU matches across all pairings at the hardest AI level: no exceptions, NaNs, stuck states or infinite combos
// 2) win rates per character inside 35-65% (matrix printed)
// 3) per-frame invariants: in bounds, no pushbox overlap, health never rises mid-round
// 4) frame data sums, every move runs for exactly its frame count, every special comes out from its documented input
// 5) the CPU levels: a masher, one-button spam and a competent scripted player (see section 5)
// plus mechanics checks: blocking by height, throws beat block, throw tech, juggle limit, meter costs.
import { createMatch, step, specialOut, B, STAGE_L, STAGE_R, isAir, moveOf } from './sim.js';
import { FIGHTERS, ROSTER, INPUT_OF, moveTotal } from './data.js';
import { createAI, aiInput } from './ai.js';

const MATCHES = +(process.argv[2] || 400), LEVEL = +(process.argv[3] || 4);
let fails = 0; const fail = (m) => { fails++; console.log('  FAIL ' + m); };
const ok = (c, m) => { if (!c) fail(m); };
const t0 = Date.now();

// ---------------------------------------------------------------- 4) frame data
console.log('[4] frame data and inputs');
for (const id of ROSTER) {
  const ch = FIGHTERS[id];
  for (const [k, m] of Object.entries(ch.moves)) {
    for (const f of ['st', 'ac', 'rc', 'dmg']) ok(Number.isInteger(m[f]) && m[f] >= 0, `${id}.${k}.${f} = ${m[f]}`);
    ok(moveTotal(m) === m.st + m.ac + m.rc && moveTotal(m) > 0, `${id}.${k} total`);
    if (m.hits > 1) ok(m.gap && (m.hits - 1) * m.gap < m.ac, `${id}.${k} hits fit in active (${m.hits}x${m.gap} vs ${m.ac})`);
    if (m.proj) ok(m.proj.at <= m.st + m.ac && m.proj.at >= 1, `${id}.${k} projectile spawns inside the move`);
    for (const w of [...(m.inv || []), ...(m.armor || [])]) ok(w[0] <= w[1] && w[1] <= moveTotal(m), `${id}.${k} window ${w} inside move`);
    if (m.hit) ok(m.hit[0] < m.hit[2] && m.hit[1] < m.hit[3], `${id}.${k} hitbox well formed`);
    if (m.grab) ok(m.grab.rel < m.grab.dur, `${id}.${k} grab releases before it ends`);
    if (m.tier >= 3 && k !== 'VS') ok(INPUT_OF[k], `${id}.${k} has a documented input`);
  }
  // each documented move comes out from its input, and ground moves last exactly st+ac+rc frames on whiff
  for (const k of Object.keys(INPUT_OF)) {
    const m = ch.moves[k]; if (!m) continue;
    const S = createMatch({ p1: id, p2: 'rin', training: true });
    const f = S.f[0]; f.x = 200; S.f[1].x = 900; f.meter = m.cost || 0;
    const fwd = B.R, back = B.L;
    const inp = INPUT_OF[k];
    let bits = 0;
    if (inp.includes('L')) bits |= B.LP; if (inp.includes('H')) bits |= B.HP; if (inp.includes('S')) bits |= B.SP;
    if (inp.startsWith('f+')) bits |= fwd; if (inp.startsWith('b+')) bits |= back; if (inp.startsWith('d+')) bits |= B.D;
    if (inp.startsWith('air')) { step(S, B.U, 0); for (let i = 0; i < 9; i++) step(S, 0, 0); }
    if (k === 'L2' || k === 'H2' || k === 'dS') { step(S, B.D, 0); }
    step(S, bits, 0);
    ok(f.st === 'atk' && f.mv === k, `${id} ${k}: input "${inp}" gave ${f.st}:${f.mv}`);
    if (!m.air && f.st === 'atk' && f.mv === k && !m.tp) {
      // count the frames the move is on screen and running; super/EX freeze and hit-stop frames do not advance a move
      let n = 0, first = -1, guard = 0;
      while (f.st === 'atk' && f.mv === k && guard++ < 600) {
        const frozen = S.freeze > 0 || f.hs > 0;
        if (!frozen) { n++; if (first < 0 && m.ac && f.mf === m.st) first = n; }
        step(S, k === 'L2' || k === 'H2' ? B.D : 0, 0);
      }
      ok(n === moveTotal(m), `${id} ${k}: ran ${n} frames, data says ${moveTotal(m)}`);
      if (m.ac && !m.grab) ok(first === m.st + 1, `${id} ${k}: first active frame ${first}, expected ${m.st + 1}`);
    }
  }
}

// ---------------------------------------------------------------- mechanics
console.log('[+] mechanics');
function duel(p1, p2, gap = 60) { const S = createMatch({ p1, p2, training: true }); S.f[0].x = 500; S.f[1].x = 500 + gap; S.refill = false; return S; }
function run(S, a, b, n) { for (let i = 0; i < n; i++) step(S, typeof a === 'function' ? a(i) : a, typeof b === 'function' ? b(i) : b); }
function evs(S, a, b, n) { const out = []; for (let i = 0; i < n; i++) { step(S, typeof a === 'function' ? a(i) : a, typeof b === 'function' ? b(i) : b); out.push(...S.events.map((e) => e.t)); } return out; }
{ // low must be crouch-blocked; overhead must be stand-blocked
  let S = duel('rin', 'ganji', 70); let e = evs(S, (i) => (i === 0 ? B.D | B.LP : B.D), B.R, 20); ok(e.includes('hit'), 'low hits a standing blocker');
  S = duel('rin', 'ganji', 70); e = evs(S, (i) => (i === 0 ? B.D | B.LP : B.D), B.R | B.D, 20); ok(e.includes('block') && !e.includes('hit'), 'low is blocked crouching');
  S = duel('rin', 'ganji', 70); e = evs(S, (i) => (i === 0 ? B.R | B.SP : 0), B.R | B.D, 40); ok(e.includes('hit'), 'overhead (Spoke Drop) beats crouch block');
  S = duel('rin', 'ganji', 80); e = evs(S, (i) => (i === 0 ? B.R | B.SP : 0), B.R, 40); ok(e.includes('block'), 'overhead is stand-blocked');
  S = duel('rin', 'ganji', 60); e = evs(S, (i) => (i === 0 ? B.LP | B.HP : 0), B.R | B.D, 50); ok(e.includes('grab') && S.f[1].hp < S.f[1].maxhp, 'throw beats block');
  S = duel('rin', 'ganji', 60); e = evs(S, (i) => (i === 0 ? B.LP | B.HP : 0), (i) => (i === 4 ? B.LP | B.HP : 0), 50); ok(e.includes('tech') && S.f[1].hp === S.f[1].maxhp, 'throw tech');
  S = duel('ganji', 'rin', 60); e = evs(S, (i) => (i === 0 ? B.SP : 0), (i) => (i === 4 ? B.LP | B.HP : B.L), 70); ok(e.includes('grab') && !e.includes('tech') && S.f[1].hp < S.f[1].maxhp, 'command grab cannot be teched');
  S = duel('rin', 'ganji', 60); S.f[0].meter = 400; e = evs(S, (i) => (i === 0 ? B.SP | B.HP : 0), 0, 3); ok(S.f[0].mv !== 'EX', 'EX needs half a meter');
  S = duel('rin', 'ganji', 60); S.f[0].meter = 1000; run(S, (i) => (i === 0 ? B.LP | B.HP | B.SP : 0), 0, 1); ok(S.f[0].mv === 'SU' && S.f[0].meter < 100 && S.freeze > 50, 'super spends the meter and freezes the screen');
  // kara upgrade: Light then Heavy one frame later becomes a throw
  S = duel('rin', 'ganji', 60); run(S, (i) => (i === 0 ? B.LP : i === 1 ? B.LP | B.HP : 0), 0, 2); ok(S.f[0].mv === 'TH', 'L then H a frame later upgrades to a throw');
  // juggle limit: launcher, then keep hitting the falling opponent with launchers: it must stop counting after the limit
  S = duel('ganji', 'rin', 50); let maxJ = 0; for (let i = 0; i < 160; i++) { step(S, i % 8 === 0 ? B.D | B.HP : 0, 0); maxJ = Math.max(maxJ, S.f[1].jug); } ok(maxJ <= 3, 'juggle points never pass the limit');
  // counter hit adds damage
  S = duel('rin', 'ganji', 70); e = evs(S, (i) => (i === 3 ? B.LP : 0), (i) => (i === 0 ? B.HP : 0), 30); ok(e.includes('counter'), 'a jab during a heavy\'s startup is a counter hit');
  { const A = duel('rin', 'ganji', 70); run(A, (i) => (i === 3 ? B.LP : 0), 0, 30); const C = duel('rin', 'ganji', 70); run(C, (i) => (i === 3 ? B.LP : 0), (i) => (i === 0 ? B.HP : 0), 30);
    ok(C.f[1].maxhp - C.f[1].hp > A.f[1].maxhp - A.f[1].hp, 'counter hits deal more damage'); }
  // corner pushback: defender in the corner, attacker gets pushed out
  S = duel('rin', 'ganji', 60); S.f[1].x = STAGE_R - 34; S.f[0].x = STAGE_R - 34 - 62; const ax0 = S.f[0].x; run(S, (i) => (i === 0 ? B.HP : 0), B.R, 30); ok(S.f[0].x < ax0 - 5, 'corner pushback moves the attacker');
}

// ---------------------------------------------------------------- 1-3) CPU matches
console.log(`[1-3] ${MATCHES} CPU vs CPU matches at level ${LEVEL}`);
const pairs = []; for (const a of ROSTER) for (const b of ROSTER) pairs.push([a, b]);
const wins = {}, games = {}, mat = {}; for (const a of ROSTER) { wins[a] = 0; games[a] = 0; for (const b of ROSTER) mat[a + b] = [0, 0]; }
let frames = 0, maxCombo = 0, maxComboMeter = 0, timeouts = 0, rounds = 0, perfects = 0, draws = 0;
const NUM = ['x', 'y', 'vx', 'vy', 'hp', 'meter', 'mf', 'sf', 'pv'];
for (let n = 0; n < MATCHES; n++) {
  const [p1, p2] = pairs[n % pairs.length];
  const S = createMatch({ p1, p2, stage: ['viaduct', 'alley', 'roof'][n % 3] });
  const a = createAI(LEVEL, 1000 + n * 2), b = createAI(LEVEL, 1001 + n * 2);
  const hpPrev = [S.f[0].hp, S.f[1].hp]; let round = S.round; const stuck = [{ st: '', n: 0 }, { st: '', n: 0 }];
  let k = 0;
  try {
    while (S.phase !== 'match') {
      step(S, aiInput(a, S, 0), aiInput(b, S, 1)); k++;
      if (S.round !== round) { round = S.round; hpPrev[0] = S.f[0].hp; hpPrev[1] = S.f[1].hp; }
      for (let i = 0; i < 2; i++) {
        const f = S.f[i], c = FIGHTERS[f.id];
        for (const key of NUM) if (!Number.isFinite(f[key])) { fail(`match ${n} frame ${k}: ${f.id}.${key} = ${f[key]}`); throw new Error('nan'); }
        if (f.x < STAGE_L + c.hw - 0.01 || f.x > STAGE_R - c.hw + 0.01) { fail(`match ${n} frame ${k}: ${f.id} out of bounds x=${f.x}`); throw new Error('bounds'); }
        if (f.y < -0.01) { fail(`match ${n}: ${f.id} below the floor`); throw new Error('floor'); }
        if (f.hp > hpPrev[i]) { fail(`match ${n} frame ${k}: ${f.id} health rose ${hpPrev[i]} -> ${f.hp}`); throw new Error('hp'); }
        hpPrev[i] = f.hp;
        const st = f.st + (f.mv || ''); if (st === stuck[i].st && !['idle', 'walk', 'crouch', 'guard', 'dead', 'win', 'lose'].includes(f.st)) stuck[i].n++; else { stuck[i].st = st; stuck[i].n = 0; }
        if (stuck[i].n > 600) { fail(`match ${n}: ${f.id} stuck in ${st}`); throw new Error('stuck'); }
      }
      const [f0, f1] = S.f;
      const skip = ['held', 'grab', 'dead', 'ko', 'juggle', 'down'].includes(f0.st) || ['held', 'grab', 'dead', 'ko', 'juggle', 'down'].includes(f1.st);
      if (!skip && !isAir(f0) && !isAir(f1) && f0.y === 0 && f1.y === 0) {
        const need = FIGHTERS[f0.id].hw + FIGHTERS[f1.id].hw;
        if (Math.abs(f0.x - f1.x) < need - 0.5) { fail(`match ${n} frame ${k}: pushboxes overlap (${Math.abs(f0.x - f1.x).toFixed(1)} < ${need})`); throw new Error('overlap'); }
      }
      if (k > 40000) { fail(`match ${n}: never ended`); throw new Error('long'); }
    }
  } catch (e) { if (!['nan', 'bounds', 'floor', 'hp', 'stuck', 'overlap', 'long'].includes(e.message)) { fail(`match ${n} threw: ${e.stack}`); } continue; }
  frames += k; rounds += S.rounds.length; perfects += S.rounds.filter((r) => r.perfect).length; timeouts += S.rounds.filter((r) => r.hp[0] > 0 && r.hp[1] > 0).length;
  for (let i = 0; i < 2; i++) {
    const def = S.f[1 - i];
    maxCombo = Math.max(maxCombo, S.log.maxCombo[i] / def.maxhp); maxComboMeter = Math.max(maxComboMeter, S.log.maxComboSpent[i] / def.maxhp);
    if (S.log.maxCombo[i] >= 0.6 * def.maxhp) fail(`match ${n}: ${S.f[i].id} did a meterless combo of ${S.log.maxCombo[i]} on ${def.id}`);
  }
  const w = S.result.winner;
  if (w < 0) draws++;
  if (p1 !== p2) { games[p1]++; games[p2]++; if (w === 0) { wins[p1]++; mat[p1 + p2][0]++; } else if (w === 1) { wins[p2]++; mat[p2 + p1][0]++; } mat[p1 + p2][1]++; mat[p2 + p1][1]++; }
}
console.log(`    ${MATCHES} matches, ${rounds} rounds, ${(frames / 60 / 60).toFixed(0)} sim-minutes, ${timeouts} time-outs, ${perfects} perfects, ${draws} drawn matches`);
console.log(`    biggest meterless combo ${(maxCombo * 100).toFixed(1)}% of health, biggest with meter ${(maxComboMeter * 100).toFixed(1)}%`);
console.log('    win rate (row beats column, mirrors excluded):');
console.log('            ' + ROSTER.map((r) => r.padStart(7)).join('') + '   overall');
for (const a of ROSTER) {
  const row = ROSTER.map((b) => (a === b ? '     --' : String(Math.round((100 * mat[a + b][0]) / Math.max(1, mat[a + b][1]))).padStart(6) + '%')).join('');
  const r = wins[a] / Math.max(1, games[a]);
  console.log('    ' + a.padEnd(8) + row + '   ' + (100 * r).toFixed(1) + '%');
  ok(r >= 0.35 && r <= 0.65, `${a} overall win rate ${(100 * r).toFixed(1)}% outside 35-65%`);
}
// the same at NORMAL, where most people play: no fighter may be a free win or a lost cause there
{
  console.log('[2b] win rates at NORMAL'); const w = {}, n = {}, m = {}; let sd = 1; const PER = Math.max(20, Math.round(MATCHES / 10));
  for (let i = 0; i < 4; i++) for (let j = i + 1; j < 4; j++) for (let k = 0; k < PER; k++) {
    const p = k & 1 ? [ROSTER[j], ROSTER[i]] : [ROSTER[i], ROSTER[j]], S = createMatch({ p1: p[0], p2: p[1] }), A = createAI(2, sd++), C = createAI(2, sd++);
    for (let t = 0; t < 60 * 400 && S.phase !== 'match'; t++) step(S, aiInput(A, S, 0), aiInput(C, S, 1));
    const r = S.result ? S.result.winner : -1; p.forEach((id, q) => { n[id] = (n[id] || 0) + 1; const s = r < 0 ? 0.5 : r === q ? 1 : 0; w[id] = (w[id] || 0) + s; m[id + p[1 - q]] = (m[id + p[1 - q]] || 0) + s; });
  }
  for (const a of ROSTER) { const r = (100 * w[a]) / n[a]; console.log('    ' + a.padEnd(8) + ROSTER.map((b) => (a === b ? '     --' : String(Math.round((100 * m[a + b]) / PER)).padStart(6) + '%')).join('') + '   ' + r.toFixed(1) + '%'); ok(r >= 32 && r <= 68, `${a} wins ${r.toFixed(1)}% at NORMAL, outside 32-68%`); }
}
// ---------------------------------------------------------------- 5) the CPU must be outplayed, not out-mashed
// Policies: a random button-masher (re-rolls every 6 frames, never blocks), walk-forward + Heavy every 24 frames,
// and a competent scripted player (sees the CPU 10 frames late, guards at the right height, punishes, anti-airs, techs).
console.log('[5] CPU difficulty vs masher, spam and a competent player (rounds won by the human side)');
{
  let sd = 7; const r = () => { sd = (sd * 1103515245 + 12345) & 0x7fffffff; return sd / 0x7fffffff; };
  const masher = (S, cur) => { const me = S.f[0], op = S.f[1]; if (S.frame % 6 === 0) { let b = 0; const fwd = op.x > me.x ? B.R : B.L; if (r() < 0.65) b |= fwd; if (r() < 0.08) b |= B.U; if (r() < 0.1) b |= B.D; const bt = [B.LP, B.HP, B.SP]; if (r() < 0.75) b |= bt[Math.floor(r() * 3)]; if (r() < 0.15) b |= bt[Math.floor(r() * 3)]; cur.b = b; } return S.frame % 6 < 3 ? cur.b : 0; };
  const spamH = (S) => { const f = S.f[1].x > S.f[0].x ? B.R : B.L; return S.frame % 24 < 2 ? B.HP : f; };
  const makePro = (delay = 10) => {
    const hist = []; let queue = [], punishFor = null, lastKey = '', s = 1; const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
    const AA = { rin: 'bS', ganji: 'H2', suzu: 'bS', sayo: 'H5' }, END = { rin: 'S', ganji: 'fS', suzu: 'S', sayo: 'dS' };
    const IN = { L5: B.LP, H5: B.HP, L2: B.D | B.LP, H2: B.D | B.HP, S: B.SP, fS: 'F', bS: 'BK', dS: B.D | B.SP };
    return (S) => {
      const me = S.f[0], op = S.f[1]; hist.push({ st: op.st, mv: op.mv, mf: op.mf, y: op.y, m: moveOf(op) });
      const o = hist[Math.max(0, hist.length - 1 - delay)]; const fwd = op.x > me.x ? B.R : B.L, back = op.x > me.x ? B.L : B.R, dist = Math.abs(op.x - me.x);
      const enc = (b) => (b === 'F' ? fwd | B.SP : b === 'BK' ? back | B.SP : b);
      if (me.st === 'held') return me.sf === 3 || me.sf === 4 ? B.LP | B.HP : 0;
      if (queue.length) { const q = queue[0]; if (q.wait && !(me.st === 'atk' && me.contact && me.mv === q.wait)) { if (me.st !== 'atk' || q.t++ > 30) queue = []; return 0; } queue.shift(); return q.b; }
      if (me.st === 'block') { if (o.st === 'atk' && o.m && !o.m.proj) { const left = o.m.st + o.m.ac + o.m.rc - (o.mf + delay); if (left - me.stun >= 6) punishFor = o.mv; } return back | (o.m && o.m.h === 'over' ? 0 : B.D); }
      if (!(['idle', 'walk', 'crouch', 'guard'].includes(me.st))) return back | B.D;
      const combo = (first) => { queue = [{ b: IN[first] }, { b: 0 }, { wait: first, t: 0 }, { b: B.HP }, { b: 0 }, { wait: 'H5', t: 0 }, { b: enc(IN[END[me.id]]) }, { b: 0 }]; return IN[first]; };
      if (punishFor && dist < 110) { punishFor = null; return combo('L5'); } punishFor = null;
      if (op.y > 30 && o.y > 30 && dist < 130 && op.vy < 2) return enc(IN[AA[me.id]]);
      if (o.st === 'atk' && o.m && (o.m.hit || o.m.proj) && o.mf < o.m.st + o.m.ac) return back | (o.m.h === 'over' ? 0 : B.D);
      if (o.st === 'atk' && o.m && o.mf >= o.m.st + o.m.ac && dist < 120) { const k = o.mv + (S.frame - delay - o.mf); if (k !== lastKey) { lastKey = k; return combo(dist < 80 ? 'L5' : 'H5'); } }
      if (dist > 170) return rnd() < 0.8 ? fwd : 0;
      if (dist < 75 && rnd() < 0.05) return combo('L2');
      if (dist < 75 && rnd() < 0.03) return B.LP | B.HP;
      return back | B.D;
    };
  };
  const rate = (pol, level, n, fresh) => { let w = 0, c = 0; for (const p1 of ROSTER) for (let k = 0; k < n; k++) {
    const S = createMatch({ p1, p2: ROSTER[k % 4], stage: 'viaduct' }); const ai = createAI(level, 77 + k * 31 + level); const cur = { b: 0 }; const f = fresh ? fresh() : pol;
    for (let i = 0; i < 60 * 200; i++) { step(S, f(S, cur), aiInput(ai, S, 1)); if (S.round > 1 || S.phase === 'match') break; }
    c++; w += S.f[0].wins > 0 ? 1 : S.f[1].wins > 0 ? 0 : 0.5; } return (100 * w) / c; };
  const m = [1, 2, 3, 4].map((l) => rate(masher, l, 40));
  console.log(`    masher wins vs EASY/NORMAL/HARD/RIVAL: ${m.map((x) => x.toFixed(0) + '%').join(' / ')}`);
  ok(m[0] >= 85, `EASY should lose to a masher most of the time (${m[0].toFixed(0)}%)`);
  ok(m[1] >= 50 && m[1] <= 75, `NORMAL should be around 60% vs a masher (${m[1].toFixed(0)}%)`);
  ok(m[2] >= 25 && m[2] <= 48, `HARD should be around 35% vs a masher (${m[2].toFixed(0)}%)`);
  ok(m[3] < 20, `RIVAL should beat a masher over 80% of the time (${m[3].toFixed(0)}%)`);
  ok(m[0] > m[1] && m[1] > m[2] && m[2] > m[3], 'each level is harder than the one below');
  const sp = [3, 4].map((l) => rate(spamH, l, 24));
  console.log(`    walk-forward Heavy spam wins vs HARD/RIVAL: ${sp.map((x) => x.toFixed(0) + '%').join(' / ')}`);
  ok(sp[0] < 40 && sp[1] < 25, 'one-button Heavy spam loses to HARD and RIVAL most of the time');
  const pro = rate(null, 4, 24, () => makePro(10));
  console.log(`    competent scripted player wins vs RIVAL: ${pro.toFixed(0)}%`);
  ok(pro >= 55, `a competent player (blocks, punishes) can beat RIVAL (${pro.toFixed(0)}%)`);
}

// ---------------------------------------------------------------- 6) arcade story: every matchup has its lines, every fighter an intro, a rival beat and an ending
console.log('[6] arcade story script');
{
  const { STORY } = await import('./story.js'); const { POSES } = await import('./clips.js');
  for (const a of ROSTER) {
    ok(STORY.intro[a] && STORY.intro[a].length === 2 && STORY.intro[a].every((l) => l.length > 8), `${a} has a two-line intro card`);
    ok(STORY.rival[a] && STORY.rival[a].length > 20, `${a} has a rival beat`);
    ok(STORY.ending[a] && STORY.ending[a].length >= 2 && STORY.ending[a].length <= 3, `${a} has a two- or three-line ending`);
    ok(POSES[a].ending, `${a} has an ending illustration pose`);
    for (const b of ROSTER) { const l = STORY.banter[a + '>' + b]; ok(l && l.length === 2 && l[0] && l[1], `banter for ${a} vs ${b}`); }
  }
  for (const a of ROSTER) for (const b of ROSTER) if (a !== b) { const l = STORY.after[a + '>' + b]; ok(l && l.length > 20 && l.length <= 72, `${a} has something to say about the box after beating ${b}`); }
  const all = JSON.stringify(STORY); ok(!/\u2013/.test(all), 'no en-dashes in the story copy'); ok(!/\u2014|—/.test(all), 'no em-dashes in the story copy');
  console.log(`    ${Object.keys(STORY.banter).length} banter exchanges, ${Object.keys(STORY.ending).length} endings`);
}

// ---------------------------------------------------------------- 7) tapping Light alone builds a combo, and a full meter ends it in the super
console.log('[7] easy combo');
for (const a of ROSTER) for (const meter of [0, 1000]) {
  const S = createMatch({ p1: a, p2: 'ganji', training: true }); for (let i = 0; i < 40; i++) step(S, 0, 0);
  S.f[0].x = 500; S.f[1].x = 590; S.f[0].meter = meter; const seen = []; let best = 0;
  for (let i = 0; i < 200; i++) { step(S, i % 9 < 2 ? B.LP : 0, 0); const mv = S.f[0].mv; if (mv && seen[seen.length - 1] !== mv) seen.push(mv); best = Math.max(best, S.f[1].combo.hits); }
  ok(seen[0] === 'L5' && seen[1] === 'H5' && FIGHTERS[a].moves[seen[2]].tier >= 3, `${a}: light, heavy, special from one button (${seen.slice(0, 4).join(' ')})`);
  ok(best >= 3, `${a}: the easy combo connects (${best} hits)`);
  if (meter && a !== 'ganji') ok(seen.includes('SU') && best >= 6, `${a}: a full meter ends it in the super (${best} hits)`);
}

// ---------------------------------------------------------------- 7b) the lesson's 'two specials' step can be finished with every special of every fighter
console.log('[7b] lesson specials');
for (const a of ROSTER) for (const [k, bits] of [['S', B.SP], ['fS', B.R | B.SP], ['bS', B.L | B.SP], ['dS', B.D | B.SP]]) {
  const S = createMatch({ p1: a, p2: a === 'ganji' ? 'rin' : 'ganji', training: true }); for (let i = 0; i < 40; i++) step(S, 0, 0);
  S.f[0].x = 470; S.f[1].x = 620; S.f[0].meter = 480; let out = 0; for (let i = 0; i < 70; i++) { step(S, i < 3 ? bits : 0, 0); if (specialOut(S.f[0])) out = 1; } ok(out, `${a} ${k} counts as a special in the lesson`);
}

// ---------------------------------------------------------------- 7c) fair play: no unblockable set-ups, no unseen overheads, throws that work on the CPU, no lost taps
console.log('[7c] fair play');
{
  // a normal throw on the CPU lands about as often as its level says (it once escaped every single one)
  for (const [level, lo, hi] of [[1, 0.9, 1], [2, 0.7, 0.93], [4, 0.15, 0.45]]) {
    let land = 0; const N = 160;
    for (let n = 0; n < N; n++) {
      const S = createMatch({ p1: 'rin', p2: 'ganji', training: true }), ai = createAI(level, 300 + n); S.refill = false; S.f[0].x = 500; S.f[1].x = 584;
      let out = 0; for (let i = 0; i < 60 && !out; i++) { step(S, i < 1 ? B.LP | B.HP : 0, S.f[1].st === 'held' ? aiInput(ai, S, 1) : 0); if (S.f[1].st === 'tech') out = 1; else if (S.f[1].hp < S.f[1].maxhp) out = 2; }
      ok(out, 'the throw connected'); if (out === 2) land++;
    }
    console.log(`    throws that land on ${['', 'EASY', 'NORMAL', 'HARD', 'RIVAL'][level]}: ${Math.round((100 * land) / N)}%`); ok(land / N >= lo && land / N <= hi, `throws land ${land}/${N} at level ${level}`);
  }
  // no jump shows its overhead sooner than 18 frames after Up when it is also safe on block: that would be too fast to see and free to throw out
  for (const a of ROSTER) for (const [k, bits] of [['Lj', B.LP], ['Hj', B.HP], ['jS', B.SP]]) if (FIGHTERS[a].moves[k]) for (const gap of [60, 80, 100, 130]) for (let at = 4; at < 22; at++) {
    const S = createMatch({ p1: a, p2: 'suzu', training: true }); S.refill = false; const [f, d] = S.f; f.x = 450; d.x = 450 + gap; let hit = -1, fa = -1, fd = -1;
    for (let i = 0; i < 90 && (fa < 0 || fd < 0); i++) { step(S, (i < 5 ? B.R : 0) | (i < 1 ? B.U : 0) | (i === at ? bits : 0), f.x < d.x ? B.R : B.L); if (hit < 0 && S.events.some((e) => e.t === 'block' || e.t === 'hit')) hit = i; else if (hit >= 0) { if (fa < 0 && f.st === 'idle') fa = i; if (fd < 0 && ['idle', 'walk', 'guard'].includes(d.st)) fd = i; } }
    if (hit >= 0 && hit < 18) ok(fd - fa <= -3, `${a} ${k}: overhead lands ${hit} frames after Up and is ${fd - fa} on block`);
  }
  // Suzu's mine under a rising opponent plus a jump-in: some guard, held or switched once, always survives
  const G = [B.L, B.R, B.L | B.D, B.R | B.D]; let hard = 0, sd = 3; const r = () => { sd = (sd * 16807) % 2147483647; return sd / 2147483647; };
  for (let n = 0; n < 260; n++) {
    const dist = 70 + Math.floor(r() * 50), mineT = Math.floor(r() * 10), up = 24 + Math.floor(r() * 12), hitT = up + 6 + Math.floor(r() * 22), bits = r() < 0.6 ? B.HP : B.LP;
    const free = (g) => { const S = createMatch({ p1: 'suzu', p2: 'rin', training: true }); S.refill = false; const [f, d] = S.f; f.x = 500; d.x = 500 + dist; d.st = 'down'; d.sf = 0;
      for (let i = 0; i < 120; i++) { step(S, i >= mineT && i < mineT + 2 ? B.D | B.SP : i >= up && i < up + 4 ? B.U | (d.x > f.x ? B.R : B.L) : i >= hitT && i < hitT + 2 ? bits : 0, g(i)); if (S.events.some((e) => e.t === 'hit' && e.p === 0)) return false; } return true; };
    if (G.some((g) => free(() => g))) continue; hard++;
    let way = false; for (const g of G) for (const h of G) if (g !== h) for (let t = 44; t < 90 && !way; t += 2) way = free((i) => (i < t ? g : h));
    ok(way, `mine and jump-in cannot be blocked (distance ${dist}, mine ${mineT}, jump ${up}, attack ${hitT})`);
  }
  console.log(`    260 mine and jump-in set-ups, ${hard} need a change of guard, none is unblockable`);
  { // an armed mine catches a slide, and a planted low kick still clears it
    const S = duel('suzu', 'sayo', 330); run(S, (i) => (i < 2 ? B.D | B.SP : 0), 0, 50); S.f[1].x = 725; const e = evs(S, 0, (i) => (i < 2 ? B.D | B.SP : 0), 40); ok(S.f[1].hp < S.f[1].maxhp && !e.includes('fizzle'), 'sliding over a mine sets it off');
    const T = duel('suzu', 'sayo', 330); run(T, (i) => (i < 2 ? B.D | B.SP : 0), 0, 50); T.f[1].x = T.proj[0].x + 62; const q = evs(T, 0, (i) => (i < 2 ? B.D | B.LP : B.D), 12); ok(T.f[1].hp === T.f[1].maxhp && q.includes('fizzle'), 'a low kick clears a mine'); }
  { // a tap that starts and ends between two steps still counts, once; a held key is unchanged; opposite directions still cancel out
    const { createInput } = await import('./input.js'); const I = createInput(); const key = (c, d) => I.onKey({ code: c }, d);
    key('KeyJ', true); key('KeyJ', false); ok(I.bits(0) === B.LP && I.bits(0) === 0, 'a fast tap is read exactly once');
    I.touch |= B.HP; I.touch &= ~B.HP; ok(I.bits(0) === B.HP && I.bits(0) === 0, 'a fast touch tap is read exactly once');
    key('KeyD', true); ok(I.bits(0) === B.R && I.bits(0) === B.R, 'a held key stays held'); key('KeyA', true); key('KeyA', false); ok(I.bits(0) === B.R, 'a brushed key does not fight a held one'); key('KeyA', true); ok(I.bits(0) === 0, 'left and right together are neutral');
    key('KeyK', true); I.clear(); ok(I.bits(0) === 0, 'clear forgets everything');
    // a match opens clean: nothing pressed in the menus is played in it, and the button that chose the stage counts again only after it is let go
    for (const c of ['KeyS', 'KeyW', 'KeyL', 'KeyJ']) { key(c, true); key(c, false); } I.touch |= B.SP; I.touch &= ~B.SP; key('KeyD', true); key('KeyJ', true); I.begin();
    const S = createMatch({ p1: 'rin', p2: 'ganji', training: true }), seen = []; for (let i = 0; i < 12; i++) { step(S, I.bits(0), 0); seen.push(S.f[0].st); } ok(seen.every((s) => s === 'walk'), `keys from the menus are not played in training (${seen.join(' ')})`);
    key('KeyJ', false); key('KeyD', false); I.bits(0); key('KeyJ', true); ok(I.bits(0) === B.LP, 'the next press counts'); key('KeyJ', false); I.begin(); key('KeyJ', true); key('KeyJ', false); ok(I.bits(0) === B.LP, 'also when it falls before the first step');
    I.clear(); I.padBits = [B.LP | B.HP, 0]; I.begin(); ok(I.bits(0) === 0, 'a pad button held from the menus waits too'); I.padBits = [0, 0]; I.bits(0); I.padBits = [B.HP, 0]; ok(I.bits(0) === B.HP, 'and works after it is let go');
    const { readFileSync } = await import('node:fs'); ok(/E\.start = [\s\S]*?input\.begin\(\)[\s\S]*?E\.stepOnce = /.test(readFileSync(new URL('./engine.js', import.meta.url), 'utf8')), 'the engine opens every match with input.begin'); }
  for (const a of ROSTER) for (const [bits, mv] of [[B.LP, 'L5'], [B.HP, 'H5']]) { const S = duel(a, 'ganji', 200); step(S, bits, 0); ok(S.f[0].mv === mv && S.f[0].st === 'atk', `${a} ${mv} starts on the very frame it is pressed`); }
}

// ---------------------------------------------------------------- 7d) counterplay: every strong move has an answer, and no button wins on its own
console.log('[7d] counterplay');
{
  // Mirror Veil really hits what it catches, on the ground and in the air (a caught jump-in once floated away untouched) ...
  for (const p of ROSTER) for (const [k, bits, air] of [['H5', B.HP, 0], ['Hj', B.HP, 1], ['Lj', B.LP, 1]]) {
    let caught = 0, struck = 0;
    for (const gap of air ? [90, 120, 150, 190] : [95]) for (let at = air ? 8 : 1; at < (air ? 34 : 2); at += 2) for (let v = 1; v < 44; v += 3) {
      const S = duel(p, 'sayo', gap); let pr = 0; for (let i = 0; i < 90; i++) { step(S, air && i < 5 ? B.U | B.R : i === at ? bits : 0, i === v ? B.R | B.SP : 0); if (S.events.some((e) => e.t === 'parry')) pr = 1; }
      if (pr) { caught++; if (S.f[0].hp < S.f[0].maxhp) struck++; }
    }
    ok(caught > 0 && struck === caught, `Mirror Veil caught ${p} ${k} ${caught} times and struck ${struck}`);
  }
  // ... with either of them against either wall: she must turn to the side she really ended up on
  for (const p of ROSTER) for (const wall of ['L', 'R']) for (const who of [0, 1]) {
    let caught = 0, struck = 0, far = 0; const right = (wall === 'R') === (who === 1); // is Sayo to the right of the attacker?
    for (const gap of [70, 95, 125, 160]) for (const bits of [B.HP, B.LP]) for (let at = 8; at < 34; at += 4) for (let v = 1; v < 44; v += 4) {
      const S = duel(p, 'sayo', 100), [f, d] = S.f, s = right ? 1 : -1, hw = FIGHTERS[who ? 'sayo' : p].hw, w = wall === 'R' ? STAGE_R - hw : STAGE_L + hw;
      if (who) { d.x = w; f.x = w - s * gap; } else { f.x = w; d.x = w + s * gap; } f.face = s; d.face = -s; const to = s > 0 ? B.R : B.L; let pr = 0;
      for (let i = 0; i < 90; i++) { step(S, i < 5 ? B.U | to : i === at ? bits : 0, i === v ? to | B.SP : 0); if (S.events.some((e) => e.t === 'parry')) { pr = 1; if (d.face !== (f.x >= d.x ? 1 : -1)) far++; } }
      if (pr) { caught++; if (f.hp < f.maxhp) struck++; }
    }
    ok(caught > 20 && struck === caught && !far, `Mirror Veil at the ${wall} wall, ${who ? 'Sayo' : p} cornered: caught ${p} ${caught} times, struck ${struck}, faced away ${far}`);
  }
  // ... and it can be waited out: the stance ends before the move does
  { const m = FIGHTERS.sayo.moves.bS; ok(moveTotal(m) - m.parry[1] >= 8, 'Mirror Veil leaves an opening at its end');
    let hit = 0; for (let t = 0; t < 26; t++) { const S = duel('rin', 'sayo', 90); const e = evs(S, (i) => (i === t ? B.LP : 0), (i) => (i === 0 ? B.R | B.SP : 0), 40); if (e.includes('hit') && !e.includes('parry')) hit++; } ok(hit >= 5, `a jab at the end of the stance lands (${hit} timings)`); }
  // Ganji's super grab is not a riddle: whoever sees the flash and holds Up is gone, whoever stands still is not
  for (const q of ROSTER) { const go = (r) => { const S = duel('ganji', q, 100); S.f[0].meter = 1000; return evs(S, (i) => (i < 2 ? B.LP | B.HP | B.SP : 0), (i) => (i >= r ? B.U : 0), 130).includes('grab'); }; ok(go(999), `Lights Out grabs a standing ${q}`); for (const r of [0, 15, 30, 45, 58]) ok(!go(r), `${q} jumps out of Lights Out after ${r} frames`); }
  // his light attacks still lead into the slower Hammer Fist
  for (const b of [B.LP, B.D | B.LP]) { const S = duel('ganji', 'rin', 85); let best = 0; for (let i = 0; i < 70; i++) { step(S, i === 0 ? b : i > 7 && i < 14 && (i & 1) ? B.HP : 0, best ? B.R : 0); best = Math.max(best, S.f[1].combo.hits); } ok(best === 2, 'Ganji: light into Hammer Fist is a true combo'); }
  // a fighter hit out of the air by a super is drawn down, never snapped to the floor
  { let worst = 0; for (let at = 6; at < 40; at += 2) { const S = duel('rin', 'ganji', 120); S.f[0].meter = 1000; let y = 0; for (let i = 0; i < 140; i++) { step(S, i >= at && i < at + 2 ? B.LP | B.HP | B.SP : 0, i < 3 ? B.U : 0); if (S.f[1].st === 'held' && S.f[1].sf <= 8) worst = Math.max(worst, Math.abs(S.f[1].y - y)); y = S.f[1].y; } } ok(worst < 26, `caught in the air: moved ${worst.toFixed(0)} px in one frame`); }
  // loops: any two attacks repeated in the corner, at five rhythms, against someone who guards as soon as they can
  { let top = 0, who = ''; const E = { L5: B.LP, L2: B.D | B.LP, H5: B.HP, H2: B.D | B.HP, S: B.SP, fS: B.R | B.SP, bS: B.L | B.SP, dS: B.D | B.SP };
    for (const p of ROSTER) for (const a in E) for (const b in E) for (const gap of [0, 2, 5, 9, 14]) {
      const S = duel(p, 'rin', 0), [f, d] = S.f; d.x = STAGE_R - 25; f.x = d.x - FIGHTERS[p].hw - 50; d.hp = d.maxhp = 1e6; let q = 0, w = 0, last = null, open = 0;
      for (let i = 0; i < 420; i++) { f.meter = 0; const free = f.st === 'idle' || f.st === 'crouch' || (f.st === 'atk' && f.contact && f.mv !== last); let x = 0; if (free && w-- <= 0 && !(i & 1)) { x = E[q++ & 1 ? b : a]; w = gap; last = f.mv; } else if (f.st === 'idle' && d.x - f.x > 90) x = B.R; step(S, x, open ? B.R : 0); const h = d.combo.hits; if (h) open = 1; if (h > top) { top = h; who = `${p} ${a} ${b}`; } }
    }
    console.log(`    longest repeated string without meter: ${top} hits (${who})`); ok(top <= 10, `no infinite: ${top} hits from ${who}`); }
  // the same with eyes open: launch, touch the falling body at a chosen height, launch again as it lands. Two such loops once killed from full health.
  // The other side does the least clever thing that should work: hold the right guard. After the first string nothing may land.
  { let top = 0, who = '', n = 0; const E = { L5: B.LP, L2: B.D | B.LP, H5: B.HP, H2: B.D | B.HP, S: B.SP, fS: B.R | B.SP, bS: B.L | B.SP, dS: B.D | B.SP }, FREE = ['idle', 'walk', 'crouch', 'guard'];
    const script = (p, q, a, b, high, late, guard) => { const S = duel(p, q, 100), [f, d] = S.f; d.x = STAGE_R - FIGHTERS[q].hw; f.x = d.x - FIGHTERS[p].hw - FIGHTERS[q].hw - 28; let last = '', w = 0, hits = 0, prev = 0;
      for (let i = 0; i < 700; i++) { f.meter = 0; d.hp = d.maxhp; let x = 0; const far = d.x - f.x > 94;
        if (FREE.includes(f.st)) { if (!hits) x = E[a]; else if (d.st === 'juggle' && last !== b) { if (d.vy < 0 && d.y < high) x = E[b]; } else if (d.st === 'juggle' || d.st === 'down' || d.st === 'rise') x = 0; else if (last !== a) { if (w-- <= 0) x = E[a]; } else if (far && f.st !== 'crouch') x = B.R; }
        if (x & prev & 112) x = 0; prev = x; const m = f.st === 'atk' ? moveOf(f) : null, h = S.proj.length ? S.proj[0].def.h : m ? m.h : 'mid';
        step(S, x, guard === 'mash' ? (hits ? [0, B.LP, 0, B.HP, 0, B.SP][i % 6] : 0) : hits ? B.R | (h === 'over' ? 0 : B.D) : 0); if (f.st === 'atk' && f.mf <= 1) { if (f.mv === b && last !== b) w = late; last = f.mv; } for (const e of S.events) if (e.t === 'hit' && e.p === 0) hits++; }
      return hits; };
    for (const p of ROSTER) for (const a in E) { const m = FIGHTERS[p].moves[a]; if (!m || (m.proj || m).kd !== 2) continue;
      for (const b of ['L5', 'L2', 'H5']) for (const high of [75, 95, 130]) for (const late of [0, 3, 6]) { const h = script(p, 'ganji', a, b, high, late, 'guard'); n++; if (h > top) { top = h; who = `${p} ${a} ${b}`; } } }
    console.log(`    ${n} launch, touch, launch scripts in the corner: at most ${top} hits on a guard (${who})`); ok(top <= 8, `no state-driven loop: ${top} hits from ${who}`);
    for (const [p, a] of [['suzu', 'fS'], ['rin', 'bS']]) for (const q of ROSTER) for (const late of [0, 2, 4, 6]) for (const g of ['guard', 'mash']) { const h = script(p, q, a, 'L5', p === 'suzu' ? 95 : 75, late, g); ok(h <= 8, `${p} ${a}, jab, ${a} on ${q} (${g}, ${late} late): ${h} hits`); } }
  // one button pressed for a whole round: walk into range and do it again. Two grabs in a row teach every level above EASY to stop standing there
  { const spam = (p, bits, k, lv, n, mix = 0) => { let w = 0; for (let g = 0; g < n; g++) { const S = createMatch({ p1: p, p2: ROSTER[g % 4] }), ai = createAI(lv, 900 + g * 7), [me, op] = S.f, m = FIGHTERS[p].moves[k], range = m.hit[2] + FIGHTERS[op.id].hw - 6; let prev = 0, c = 0;
      for (let t = 0; t < 60 * 75 && S.round === 1 && S.phase !== 'match'; t++) { const f = op.x > me.x ? B.R : B.L, b = ['idle', 'walk', 'crouch', 'guard'].includes(me.st) && Math.abs(op.x - me.x) < range && !['down', 'rise', 'juggle'].includes(op.st) && !(prev & 112) ? (mix && c++ % 4 === 3 ? B.LP : bits) : f; prev = b; step(S, b, aiInput(ai, S, 1)); }
      const r = S.rounds[0]; w += !r || r.w < 0 ? 0.5 : r.w === 0 ? 1 : 0; } return (100 * w) / n; };
    const NAME = { TH: 'throws', S: 'Last Call', L5: 'jabs' };
    for (const [k, bits, who, max] of [['TH', B.LP | B.HP, ROSTER, { 2: 45, 3: 30, 4: 15 }], ['S', B.SP, ['ganji'], { 2: 50, 3: 40, 4: 40 }], ['L5', B.LP, ROSTER, { 3: 65, 4: 45 }]]) { const say = [];
      for (const lv in max) { const r = who.map((p) => spam(p, bits, k, +lv, who.length > 1 ? 16 : 40)); say.push(`vs ${['', 'EASY', 'NORMAL', 'HARD', 'RIVAL'][lv]} ${r.map((x) => x.toFixed(0) + '%').join(' ')}`); who.forEach((p, i) => ok(r[i] <= max[lv], `${p}: only ${NAME[k]} beats level ${lv} ${r[i].toFixed(0)}% of the time, at most ${max[lv]}%`)); }
      console.log(`    only ${NAME[k]}: ${say.join(' · ')}`); }
    // the same with a jab after every third grab, so that the answer is to the habit and not to a perfect row of one button
    for (const [p, k, bits, max] of [['rin', 'TH', B.LP | B.HP, 45], ['ganji', 'TH', B.LP | B.HP, 45], ['ganji', 'S', B.SP, 55]]) { const r = spam(p, bits, k, 2, 32, 1); console.log(`    ${p}, three ${NAME[k]} and a jab: vs NORMAL ${r.toFixed(0)}%`); ok(r <= max, `${p}: three ${k} and a jab beat NORMAL ${r.toFixed(0)}% of the time`); } }
}

// ---------------------------------------------------------------- 8) motion: planted feet stay put, limbs keep their length, nothing jumps between two drawings
console.log('[8] motion of the drawn fighters');
{
  const { checkMotion } = await import('./motion.mjs'); const r = checkMotion({ matches: 8 });
  console.log(`    ${r.frames} drawings checked, ${r.bad.length} problems, planted foot drift at most ${r.max.foot.toFixed(2)} px`); ok(r.frames > 40000, 'enough drawings were checked'); ok(r.bad.length === 0, `no motion problems (${r.bad.slice(0, 5).join('; ')})`);
}

// ---------------------------------------------------------------- 9) the bars, the clock and the called words draw in every state, at three sizes, and never leave the drawing state unbalanced
console.log('[9] bars and called words');
{
  const { drawHud } = await import('./hud.js'); let depth = 0, words = []; const g = { addColorStop() {} }; const ctx = new Proxy({}, { get: (o, k) => (k in o ? o[k] : k === 'measureText' ? (s) => ({ width: String(s).length * 9 }) : k === 'createLinearGradient' ? () => g : k === 'save' ? () => { depth++; } : k === 'restore' ? () => { depth--; } : k === 'fillText' ? (s, x, y) => { words.push([s, x, y]); } : () => {}), set: (o, k, v) => { if (typeof v === 'number' && !Number.isFinite(v)) fail(`the bars set ${String(k)} to ${v}`); o[k] = v; return true; } });
  for (const [W, H] of [[1280, 720], [390, 844], [844, 390]]) for (const st of [{}, { hit: 1 }, { ann: 'ROUND 1' }, { ko: 1 }, { training: 1 }, { late: 1 }]) {
    const S = createMatch({ p1: 'rin', p2: 'suzu', seed: 1 }); S.phase = 'fight'; S.timer = st.late ? 200 : 3000; S.f[0].wins = 1; const fr = (v) => ({ hpShown: v, hpTrail: v + 0.1, meterShown: v * 1000 }); words = [];
    const R = { W, H, t: 1, frame: 9, edge: { l: 0, r: 0, t: 0 }, portrait: H > W, touch: W < 900, reduced: false, fr: [fr(0.2), fr(1)], combo: st.hit ? [{ hits: 3, t: 5 }, { hits: 2, t: 50, done: true }] : [null, null], ann: st.ann ? { s: st.ann, t: 3, life: 60 } : null, koT: st.ko ? 5 : 0, koAt: st.ko ? [W * 0.3, 80] : null, training: st.training ? { dmg: 10, combo: 2, comboDmg: 20, adv: -2, startup: 4, dummy: 'stand' } : null };
    try { drawHud(ctx, S, R, { tags: ['P1', 'P2'] }); } catch (e) { fail(`the bars at ${W}x${H} ${JSON.stringify(st)}: ${e.message}`); } ok(depth === 0, 'save and restore match'); const said = words.map((w) => w[0]); ok(said.includes(FIGHTERS.rin.name) && said.includes(FIGHTERS.suzu.name), 'both names are written'); if (st.hit) ok(said.includes('3 hits'), 'the combo is written'); if (st.ann) ok(said.includes(st.ann), 'the call is written'); if (st.ko) ok(said.includes('K.O.'), 'K.O. is written'); ok(words.every((w) => Number.isFinite(w[1]) && Number.isFinite(w[2])), 'words have a place');
  }
}

// ---------------------------------------------------------------- 10) mercy for a weak phone, on made-up machines
console.log('[10] slow machines give up one thing at a time');
{
  const { makeEase, STEPS } = await import('./ease.js'); const run = (ms, sec = 60) => { const Z = makeEase(), at = []; for (let t = 0; t < sec;) { const d = ms(Z, t) / 1000; t += d; if (Z.tick(d)) at.push(t); } return [Z, at]; };
  ok(run(() => 16.7)[0].n === 0, '60 a second gives up nothing'); ok(run((Z, t) => (Math.floor(t) % 5 === 0 ? 40 : 16.7))[0].n === 0, 'one bad second in five gives up nothing');
  const [Z, at] = run((q) => 34 - q.n * 1.5); /* each step helps a little, none enough */ console.log(`    34 ms a picture: ${STEPS.map((s, i) => `${at[i].toFixed(1)} s ${s}`).join(', ')}`); ok(Z.n === STEPS.length && Z.dry && Z.calm && Z.lite, 'a hopeless machine goes all the way'); ok(at.every((t, i) => t - (at[i - 1] || 0) >= 2), 'never two steps within two seconds');
  { const [V, vt] = run((q) => 100 - q.n * 5); console.log(`    100 ms a picture: ${vt.map((t) => t.toFixed(1) + ' s').join(', ')}`); ok(V.n === STEPS.length, 'the slowest machine of all goes all the way too'); } ok(run((q, t) => (t % 10 < 0.1 ? 100 : 16.7))[0].n === 0, 'one long stop now and then gives up nothing');
  const [Y] = run((q) => 30 * q.fine * q.fine); ok(Y.n === 1 && !Y.dry, 'a machine helped by a smaller canvas stops there'); const [X] = run((q) => (q.dry ? 18 : 30)); ok(X.n === 3 && !X.calm, 'a machine helped by a dry street keeps its crowd');
  // it comes back
  const [B, bt] = run((q, t) => (t < 5 ? 40 : 16.7)); console.log(`    slow for 5 s only: ${bt.map((t) => t.toFixed(1) + ' s').join(', ')}`); ok(bt.length > 1 && B.n === 0 && B.fine === 1, 'a slow start is forgiven, the picture is sharp again');
  const [P, pt] = run(() => 33.4, 200); console.log(`    battery saver, 33 ms whatever is given up: sharp again after ${pt[pt.length - 1].toFixed(1)} s`); ok(P.n === 0 && P.fine === 1 && !P.lite && pt.length === STEPS.length + 1, 'what does not help is given back, and left alone');
  const [W, wt] = run((q) => (q.n ? 16.7 : 30), 300); ok(W.n === 1 && wt.length <= 3, 'a machine that needs the smaller canvas is not sent up and down for ever');
  { const Q = makeEase(); let was = 0; for (let t = 0; t < 40; t += 0.0167) { Q.tick(t < 3 ? 0.04 : 0.0167, false); was = Math.max(was, Q.n); } ok(was > 0 && Q.n === was, 'nothing comes back in the middle of a round'); }
}

// ---------------------------------------------------------------- 11) the light that comes and goes: always 0..1, moves softly, and never flashes
console.log('[11] train, beacon and bulb');
{
  const { pulseOf, tickStage } = await import('./stages.js');
  for (const id of ['viaduct', 'alley', 'roof']) { const st = { id, t: 0, excite: 0, people: [], walkers: [], train: { x: -2200, v: 0, wait: 90 } }; let last = pulseOf(st), top = 0, low = 1, jump = 0, up = false, rises = 0, worst = 0, seen = [];
    for (let i = 0; i < 3600; i++) { tickStage(st); const p = st.pulse; ok(p >= 0 && p <= 1, `${id}: the pulse stays in 0..1`); top = Math.max(top, p); low = Math.min(low, p); jump = Math.max(jump, Math.abs(p - last)); if (p > last + 1e-4 && !up) { up = true; seen.push(i); } else if (p < last - 1e-4) up = false; last = p; seen = seen.filter((k) => i - k < 60); worst = Math.max(worst, seen.length); }
    console.log(`    ${id}: ${low.toFixed(2)} to ${top.toFixed(2)}, at most ${worst} swells a second`); ok(top > 0.5 && top - low > 0.3, `${id}: the light really comes and goes`); ok(jump < 0.08 && worst <= 2, `${id}: it never flashes`); }
}

// ---------------------------------------------------------------- 12) the drawn portraits: everyone has one, in both colours, every point is a number, and the canvas comes back as it was
console.log('[12] portraits');
{
  const { DRAWN, drawn, drawPortrait, stands, drawStanding } = await import('./portraits/index.js');
  // proportions, measured from the marks each drawing carries: head height is the unit
  const far = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]);
  for (const id of ROSTER) { const m = DRAWN[id].marks, F = (await import(`./portraits/full/${id}.js`)).marks, man = id === 'ganji', H = far(m.crown, m.chin), h = far(F.crown, F.chin), tall = (Math.max(...F.feet.map((p) => p[1])) - F.crown[1]) / h, down = ((m.eye[0] - m.crown[0]) * (m.chin[0] - m.crown[0]) + (m.eye[1] - m.crown[1]) * (m.chin[1] - m.crown[1])) / H / H;
    ok(down > 0.46 && down < 0.56, `${id}: eyes half way down the skull (${down.toFixed(2)})`); ok(tall > 7.2 && tall < (man ? 8 : 7.55), `${id}: ${tall.toFixed(2)} heads tall`);
    for (const [k, w] of [['portrait', far(...m.shoulders) / H], ['standing', far(...F.shoulders) / h]]) ok(man ? w > 2.25 && w < 2.55 : w > 1.6 && w < 1.95, `${id}: ${k}, shoulders ${w.toFixed(2)} heads wide`); }
  for (const id of ROSTER) { ok(drawn(id), `${id}: has a drawn portrait`); const v = DRAWN[id].view; ok(v.y - v.h / 2 >= 60 && v.y - v.h / 2 - 30 + 1120 <= 1270, `${id}: the drawing fills the tallest card`);
    for (const alt of [false, true]) { let depth = 0, bad = 0, shapes = 0, style = true; const ctx = new Proxy({}, { get: (o, k) => (k in o ? o[k] : (...a) => { if (/Gradient$/.test(k)) { if (a.some((x) => !Number.isFinite(x))) bad++; return { addColorStop: (t, c) => { if (!(t >= 0 && t <= 1) || !/^(#|rgba?\()/.test(String(c))) style = false; } }; } if (k === 'getTransform') return { a: 1, b: 0 }; if (k === 'save') depth++; if (k === 'restore') depth--; if (k === 'fill') shapes++; if (a.some((x) => typeof x === 'number' && !Number.isFinite(x))) bad++; }), set: (o, k, x) => { if (/Style$/.test(k) && !(x && x.addColorStop) && !/^(#|rgba?\()/.test(String(x))) style = false; o[k] = x; return true; } });
      drawPortrait(ctx, id, alt); if (stands(id)) drawStanding(ctx, id, alt); ok(depth === 0, `${id}: save and restore are balanced`); ok(!bad, `${id}: every point is a number`); ok(style, `${id}: every colour is there`); ok(shapes > 60, `${id}: the whole drawing is there`); if (!alt) console.log(`    ${id}: ${shapes} shapes`); } }
}

console.log(`\n${fails ? fails + ' CHECKS FAILED' : 'ALL KUMITE CHECKS PASSED'} (${((Date.now() - t0) / 1000).toFixed(1)} s)`);
process.exit(fails ? 1 : 0);
