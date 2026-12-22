// NEON KUMITE · round robin for the whole cast. Run: node src/games/kumite/roundrobin.mjs [rounds=600] [levels=2,4] [--why] [--only=sayo-suzu] [--jobs=4] [--seed=1] [--strict]
// Every pairing is played from both sides by two CPUs of the same level until each side has half of the rounds.
// 600 rounds give a 95% interval of about 4 points either way. Jobs are split over worker threads; the seeds, and so the result, do not depend on the split.
// --why prints where the damage came from: per move, how often it was used, how it ended (hit, blocked, missed) and its damage per round.
// --strict exits with 1 when a pairing is certainly (interval and all) outside 42 to 58%.
import { Worker, isMainThread, parentPort } from 'node:worker_threads';
import { fileURLToPath } from 'node:url';
import { createMatch, step } from './sim.js';
import { FIGHTERS, ROSTER } from './data.js';
import { createAI, aiInput } from './ai.js';

const CHUNK = 25; // rounds per job and side
const LO = 0.42, HI = 0.58;
const NONE = [], SHOT = { bolt: 'S', lance: 'fS', mine: 'dS', volley: 'EX' };
const row = (tab, mv) => tab[mv] || (tab[mv] = [0, 0, 0, 0]); // used, hit, blocked, damage

export function playChunk({ a, b, level, seed, rounds }) {
  const out = { a, b, level, side: [[0, 0], [0, 0]], timeouts: 0, frames: 0, dist: 0, hpLeft: [0, 0], mv: [{}, {}], first: 0, match: [] };
  for (let flip = 0; flip < 2; flip++) {
    let done = 0, k = 0;
    while (done < rounds) {
      const ids = flip ? [b, a] : [a, b], S = createMatch({ p1: ids[0], p2: ids[1] });
      const sd = seed * 100003 + flip * 50021 + k++ * 2;
      const ais = [createAI(level, sd), createAI(level, sd + 1)];
      const cur = [{ mv: null, mf: 0, r: 0 }, { mv: null, mf: 0, r: 0 }], hp = [S.f[0].hp, S.f[1].hp]; let seen = 0, w0 = 0, n0 = 0, firstHit = -1, guard = 0;
      while (S.phase !== 'match' && done < rounds && guard++ < 40000) {
        const m0 = S.f[0].mv, m1 = S.f[1].mv, shots = S.proj.length ? S.proj.slice() : NONE;
        step(S, aiInput(ais[0], S, 0), aiInput(ais[1], S, 1));
        if (S.phase === 'fight') { out.frames++; out.dist += Math.abs(S.f[0].x - S.f[1].x); }
        for (let i = 0; i < 2; i++) {
          const f = S.f[i], who = flip ? 1 - i : i, c = cur[i];
          if (f.st === 'atk') { if (c.mv !== f.mv || f.mf < c.mf) { c.mv = f.mv; c.r = 0; row(out.mv[who], f.mv)[0]++; } c.mf = f.mf; }
          else if (f.st !== 'grab') c.mv = null;
          const lost = hp[1 - i] - S.f[1 - i].hp;
          if (lost > 0) { // whose move was it: a shot that has just landed, or the move on screen
            const shot = shots.find((p) => p.owner === i && p.hitThis && (p.hits <= 0 || p.kind === 'mine' || p.next > p.age) && !S.proj.some((q) => q === p && q.hits === p.hits && q.next < q.age));
            row(out.mv[who], shot && !(f.contact && f.st === 'atk' && f.hs) ? SHOT[shot.kind] : f.mv || (f.grab && f.grab.mv) || (i ? m1 : m0) || '?')[3] += lost;
            if (firstHit < 0) firstHit = who;
          }
        }
        if (S.events.length) for (const e of S.events) if ((e.t === 'hit' || e.t === 'block' || e.t === 'grab') && e.p != null) { const c = cur[e.p]; if (c.mv && !c.r) { c.r = 1; row(out.mv[flip ? 1 - e.p : e.p], c.mv)[e.t === 'block' ? 2 : 1]++; } }
        hp[0] = S.f[0].hp; hp[1] = S.f[1].hp;
        if (S.rounds.length > seen) {
          const r = S.rounds[seen++]; done++; n0++;
          const wa = r.w < 0 ? 0.5 : (r.w === 0) !== !!flip ? 1 : 0; out.side[flip][0] += wa; out.side[flip][1]++; w0 += wa;
          if (r.hp[0] > 0 && r.hp[1] > 0) out.timeouts++;
          out.hpLeft[flip] += r.hp[0] / S.f[0].maxhp; out.hpLeft[1 - flip] += r.hp[1] / S.f[1].maxhp;
          if (firstHit >= 0 && wa !== 0.5 && (firstHit === 0) === (wa === 1)) out.first++; firstHit = -1;
        }
      }
      out.match.push([w0, n0]);
    }
  }
  return out;
}

if (!isMainThread) parentPort.on('message', (j) => parentPort.postMessage({ i: j.i, r: playChunk(j) }));

export async function roundRobin({ rounds = 600, levels = [2, 4], jobs = 4, only = null, seed = 1 } = {}) {
  const list = [];
  for (const level of levels) for (let i = 0; i < ROSTER.length; i++) for (let k = i + 1; k < ROSTER.length; k++) {
    const a = ROSTER[i], b = ROSTER[k]; if (only && !only.includes(a + '-' + b) && !only.includes(b + '-' + a)) continue;
    for (let c = 0; c < Math.ceil(rounds / 2 / CHUNK); c++) list.push({ a, b, level, rounds: CHUNK, seed: seed * 1000 + c + 1 });
  }
  list.forEach((j, i) => { j.i = i; });
  const res = new Array(list.length); let next = 0;
  await Promise.all(Array.from({ length: Math.min(jobs, list.length) }, () => new Promise((yes, no) => {
    const w = new Worker(fileURLToPath(import.meta.url));
    const feed = () => { if (next < list.length) w.postMessage(list[next++]); else { w.terminate(); yes(); } };
    w.on('message', ({ i, r }) => { res[i] = r; feed(); }); w.on('error', no); feed();
  })));
  const sum = {};
  for (const r of res) {
    const key = r.level + ':' + r.a + '-' + r.b, t = sum[key] = sum[key] || { a: r.a, b: r.b, level: r.level, side: [[0, 0], [0, 0]], timeouts: 0, frames: 0, dist: 0, hpLeft: [0, 0], mv: [{}, {}], first: 0, match: [] };
    for (const f of [0, 1]) { for (const g of [0, 1]) t.side[f][g] += r.side[f][g]; t.hpLeft[f] += r.hpLeft[f]; for (const m in r.mv[f]) { const x = row(t.mv[f], m); r.mv[f][m].forEach((v, i) => { x[i] += v; }); } }
    t.timeouts += r.timeouts; t.frames += r.frames; t.dist += r.dist; t.first += r.first; t.match.push(...r.match);
  }
  for (const t of Object.values(sum)) {
    t.n = t.side[0][1] + t.side[1][1]; t.p = (t.side[0][0] + t.side[1][0]) / t.n;
    // rounds of one match share a meter, so the error is taken over matches, not rounds
    t.ci = 1.96 * Math.sqrt(t.match.reduce((s, [w, n]) => s + (w - n * t.p) ** 2, 0)) / t.n;
  }
  return Object.values(sum);
}

if (isMainThread && process.argv[1] === fileURLToPath(import.meta.url)) {
  const pos = process.argv.slice(2).filter((x) => !x.startsWith('--')), opt = (k) => { const x = process.argv.find((y) => y === '--' + k || y.startsWith('--' + k + '=')); return x ? x.split('=')[1] || true : null; };
  const t0 = Date.now(), levels = (pos[1] || '2,4').split(',').map(Number), pc = (x) => (100 * x).toFixed(1);
  const rows = await roundRobin({ rounds: +(pos[0] || 600), levels, jobs: +(opt('jobs') || 4), only: opt('only') ? opt('only').split(',') : null, seed: +(opt('seed') || 1) });
  let bad = 0;
  for (const level of levels) {
    console.log(`\nlevel ${level}: rounds won by the first name (95% interval) | as P1 / as P2 | time-outs | seconds | mean distance | first hit wins`);
    const tot = {};
    for (const t of rows.filter((x) => x.level === level)) {
      const out = t.p < LO || t.p > HI, sure = t.p + t.ci < LO || t.p - t.ci > HI; if (sure) bad++;
      for (const [id, w] of [[t.a, t.p], [t.b, 1 - t.p]]) { tot[id] = tot[id] || [0, 0]; tot[id][0] += w; tot[id][1]++; }
      console.log(`  ${(t.a + ' v ' + t.b).padEnd(14)} ${pc(t.p).padStart(5)}% ±${pc(t.ci)} | ${pc(t.side[0][0] / t.side[0][1])} / ${pc(t.side[1][0] / t.side[1][1])} | ${pc(t.timeouts / t.n)}% | ${(t.frames / t.n / 60).toFixed(1)} | ${(t.dist / t.frames).toFixed(0)} | ${pc(t.first / t.n)}% ${sure ? '<< OUTSIDE' : out ? '< outside' : ''}`);
      if (opt('why')) for (const i of [0, 1]) {
        const id = [t.a, t.b][i], m = t.mv[i];
        console.log(`      ${id.padEnd(6)} ` + Object.keys(m).sort((x, y) => m[y][3] - m[x][3]).slice(0, 14).map((k) => `${k} ${(m[k][3] / t.n).toFixed(0)}dmg ${(m[k][0] / t.n).toFixed(1)}x h${(100 * m[k][1] / Math.max(1, m[k][0])).toFixed(0)} b${(100 * m[k][2] / Math.max(1, m[k][0])).toFixed(0)}`).join(' | '));
      }
    }
    console.log('  overall        ' + Object.entries(tot).map(([id, [w, n]]) => `${id} ${pc(w / n)}%`).join('   '));
  }
  console.log(`\n${rows.reduce((s, t) => s + t.n, 0)} rounds in ${((Date.now() - t0) / 1000).toFixed(0)} s, ${bad} pairings certainly outside ${Math.round(LO * 100)} to ${Math.round(HI * 100)}%`);
  process.exit(opt('strict') && bad ? 1 : 0);
}
