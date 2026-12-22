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

// ---------------------------------------------------------------- 8) motion: planted feet stay put, limbs keep their length, nothing jumps between two drawings
console.log('[8] motion of the drawn fighters');
{
  const { checkMotion } = await import('./motion.mjs'); const r = checkMotion({ matches: 8 });
  console.log(`    ${r.frames} drawings checked, ${r.bad.length} problems, planted foot drift at most ${r.max.foot.toFixed(2)} px`); ok(r.frames > 40000, 'enough drawings were checked'); ok(r.bad.length === 0, `no motion problems (${r.bad.slice(0, 5).join('; ')})`);
}

console.log(`\n${fails ? fails + ' CHECKS FAILED' : 'ALL KUMITE CHECKS PASSED'} (${((Date.now() - t0) / 1000).toFixed(1)} s)`);
process.exit(fails ? 1 : 0);
