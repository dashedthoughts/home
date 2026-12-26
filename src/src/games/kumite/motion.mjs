// NEON KUMITE · motion checker. Runs the real sim and the real animator headless and measures the drawings, frame by frame.
//   node src/games/kumite/motion.mjs        (also run by test.mjs)
// It fails when: a planted foot slides, a bone changes length, a knee or elbow bends the wrong way, a joint jumps between two frames,
// a limb goes through the floor, or a strike does not reach its own hitbox on the frame it can hit.
import { createMatch, step, B } from './sim.js';
import { FIGHTERS, ROSTER, moveTotal } from './data.js';
import { makeAnimator, moveClip, breathe } from './anim.js';
import { BODY, JOINTS, V } from './skel.js';
import { createAI, aiInput } from './ai.js';

const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
const BTN = { L5: 16, H5: 32, L2: 18, H2: 34, S: 64, TH: 48, EX: 96, SU: 112 };
export function checkMotion({ verbose = false, matches = 6 } = {}) {
  const bad = []; const max = { foot: 0, bone: 0, speed: 0, jerk: 0, floor: 0, reach: 0 }; let frames = 0; const worst = {};
  const note = (kind, v, lim, where) => { if (v > (worst[kind]?.v || 0)) worst[kind] = { v, where }; max[kind] = Math.max(max[kind] || 0, v); if (v > lim) bad.push(`${kind} ${v.toFixed(1)} > ${lim} at ${where}`); };
  const prev = [null, null];
  function look(S, A, inputs) {
    [0, 1].forEach((i) => {
      const f = S.f[i], a = A[i], J = a.J, b = BODY[f.id], sc = a.sc; frames++; const where = `${f.id} ${f.st}${f.mv ? ' ' + f.mv + ':' + f.mf : ''} sf${f.sf} f${S.frame}`;
      for (const [p, q, l] of [['SR', 'ER', b.uarm], ['ER', 'HR', b.farm], ['SL', 'EL', b.uarm], ['EL', 'HL', b.farm], ['QR', 'KR', b.thigh], ['KR', 'AR', b.shin], ['QL', 'KL', b.thigh], ['KL', 'AL', b.shin]]) note('bone', Math.abs(dist(J[p], J[q]) - l), 0.05, where + ' ' + p + q);
      // knees bend to the front of the hips: the joint sits in front of the straight hip-ankle line
      for (const s of ['L', 'R']) { const Q = J['Q' + s], K = J['K' + s], Y = J['A' + s]; const u = V.norm([Y[0] - Q[0], Y[1] - Q[1], Y[2] - Q[2]]); const w = [K[0] - Q[0], K[1] - Q[1], K[2] - Q[2]]; const along = V.dot(w, u); const out = V.mad(w, u, -along); const up = V.dot(u, J.pb.u), hang = V.dot(out, J.pb.f) * 0.8 + V.dot(out, J['fd' + s]) * 0.4, hinge = V.dot(out, V.cross(u, V.cross(J.pb.u, J.pb.f))) /* a leg lifted past the hip: its knee lies up and back, over the thigh */, d = up > 0.25 ? hinge : up < -0.35 ? hang : Math.max(hang, hinge); if (Math.hypot(...out) > 9) note('knee', Math.max(0, -d), 14, where + ' ' + s); }
      // elbows hang: with the hand below the shoulder the joint lies under or behind the straight shoulder-hand line, never folded up over it (a body that lies may spread its arms as they fall)
      { const up = V.norm([J.N[0] - J.P[0], J.N[1] - J.P[1], J.N[2] - J.P[2]]); if (up[1] > 0.5) for (const s of ['L', 'R']) { const Q = J['S' + s], K = J['E' + s], Y = J['H' + s], h = [Y[0] - Q[0], Y[1] - Q[1], Y[2] - Q[2]], w = [K[0] - Q[0], K[1] - Q[1], K[2] - Q[2]]; if (V.dot(h, up) > -0.35 * Math.hypot(...h)) continue; const u = V.norm(h), out = V.mad(w, u, -V.dot(w, u)); note('elbow', Math.max(0, V.dot(out, up)), f.id === 'rin' ? 9 : 13, where + ' ' + s); } }
      if (f.y < 0.5 && !a.J.rot) for (const k of ['KL', 'KR', 'EL', 'ER', 'HL', 'HR', 'P']) note('floor', Math.max(0, -J[k][1]), 3, where + ' ' + k);
      const wx = (q) => [f.x + (a.dx + q[0] * sc) * f.face, f.y + q[1] * sc, q[2] * sc]; const P = Object.fromEntries(JOINTS.map((k) => [k, wx(J[k])]));
      const o = prev[i]; const cut = !o || o.id !== f.id || Math.abs(f.x - o.x) > 40 || a.alpha < 0.5 || o.alpha < 0.5;
      if (!cut) {
        const flip = o.face !== f.face; const nm = (k) => (flip && /[LR]$/.test(k) ? k.slice(0, -1) + (k.endsWith('L') ? 'R' : 'L') : k);
        for (const s of [0, 1]) { const t = flip ? 1 - s : s; if (a.planted[s] && o.planted[t] && f.y < 0.5 && o.y < 0.5) { const k = s ? 'BR' : 'BL'; const q = o.P[nm(k)]; note('foot', Math.hypot(P[k][0] - q[0], P[k][2] - q[2]), 1.2, where + ' ' + k); } }
        const body = f.st === 'held' || S.f[1 - i].st === 'held' ? 1.9 : 1; for (const k of ['P', 'N', 'H', 'ER', 'EL', 'HR', 'HL', 'KR', 'KL', 'AR', 'AL']) { const q = o.P[nm(k)]; const v = [P[k][0] - q[0] - (f.x - o.x), P[k][1] - q[1] - (f.y - o.y), P[k][2] - q[2]]; const sp = Math.hypot(...v); const core = k === 'P' || k === 'N' || k === 'H'; const struck = f.st === 'hit' || f.st === 'juggle' || f.st === 'ko' || f.st === 'block' || o.st === 'hit'; const mm = f.st === 'atk' && FIGHTERS[f.id].moves[f.mv]; const burst = (mm && mm.st <= 6 && mm.tier >= 3 && f.mf <= mm.st) || Math.abs(J.rot || 0) > 1 || S.freeze > 0; note(core ? 'core' : 'speed', sp / body / (burst ? 1.5 : 1), core ? (struck ? 34 : 30) : 88, where + ' ' + k + (verbose ? ` rot${a.pose[33].toFixed(0)} was ${o.st} hy ${a.pose[1].toFixed(0)} y ${o.y.toFixed(0)}>${f.y.toFixed(0)} oP ${o.P.P[1].toFixed(0)} hs${f.hs} mv ${f.mv}` : '')); }
      }
      prev[i] = { id: f.id, x: f.x, y: f.y, face: f.face, P, planted: a.planted.slice(), alpha: a.alpha, st: f.st };
      // the blow lands where the rules say it lands
      if (f.st === 'atk' && f.mf === FIGHTERS[f.id].moves[f.mv].st && f.hs === 0 && inputs !== 'ai') { const m = FIGHTERS[f.id].moves[f.mv]; if (m.hit && m.ac && !m.proj && f.mv !== 'SU' && f.mv !== 'dS') { const b = m.hit; let best = 1e9; for (const k of ['HL', 'HR', 'BL', 'BR', 'KL', 'KR', 'EL', 'ER', 'AL', 'AR', 'P', 'N']) { const x = J[k][0] * sc, y = J[k][1] * sc; best = Math.min(best, Math.hypot(Math.max(b[0] - x, 0, x - b[2] - 18), Math.max(b[1] - y, 0, y - b[3]))); } note('reach', best, 14, where); } }
    });
  }
  const run = (S, A, a, b, mode) => { step(S, a, b); for (const e of S.events) if (e.t === 'hit' || e.t === 'block') A[1 - e.p].struck(e.str, S.f[1 - e.p].react); breathe(S, A[0], A[1]); [0, 1].forEach((i) => A[i].tick(S.f[i], S.f[1 - i], S)); [0, 1].forEach((i) => A[i].grip(S.f[i], S.f[1 - i], A[1 - i])); look(S, A, mode); };
  // 1) every move of every fighter, on its own
  for (const id of ROSTER) for (const mv in FIGHTERS[id].moves) {
    const m = FIGHTERS[id].moves[mv]; if (m.hidden) continue; if (!moveClip(id, mv)) { bad.push(`${id} ${mv} has no clip`); continue; }
    const S = createMatch({ p1: id, p2: 'rin', training: true }); S.f[0].meter = 1000; S.f[0].x = 300; S.f[1].x = 760; const A = [makeAnimator(id), makeAnimator('rin')]; prev[0] = prev[1] = null; const go = (n, x) => { for (let i = 0; i < n; i++) run(S, A, x, 0, 'solo'); };
    go(30, 0); const air = !!m.air, low = mv === 'L2' || mv === 'H2'; if (air) go(16, 1); if (low) go(14, 2); const dir = { f: 8, b: 4, d: 2 }[mv[0]] || 0; const btn = air ? { Lj: 16, Hj: 32, jS: 64 }[mv] : BTN[mv] || 64 | dir; go(2, btn); if (S.f[0].mv !== mv) bad.push(`${id} ${mv} did not come out (${S.f[0].mv})`); go(moveTotal(m) + 60 + (mv === 'SU' ? 60 : 0), low ? 2 : 0); go(30, 0);
  }
  // 2) getting about: walk, stop, turn, dash, jump, crouch, land
  for (const id of ROSTER) { const S = createMatch({ p1: id, p2: 'rin', training: true }); const A = [makeAnimator(id), makeAnimator('rin')]; prev[0] = prev[1] = null; const go = (n, x) => { for (let i = 0; i < n; i++) run(S, A, x, 0, 'solo'); }; S.f[1].x = 900; for (const [n, x] of [[40, 0], [50, 8], [20, 0], [44, 4], [9, 8], [9, 4], [30, 2], [20, 0], [2, 8], [3, 0], [2, 8], [40, 0], [2, 4], [3, 0], [2, 4], [40, 0], [3, 1], [70, 0], [3, 9], [70, 8], [40, 0], [260, 0]]) go(n, x); S.f[0].x = 890; S.f[1].x = 500; go(60, 0); go(40, 8); go(40, 4); }
  // 3) whole matches between CPUs: every transition the game can produce
  for (let n = 0; n < matches; n++) { const p1 = ROSTER[n % 4], p2 = ROSTER[(n * 3 + 1 + (n >> 2)) % 4]; const S = createMatch({ p1, p2 }); const ai = [createAI(3, 11 + n), createAI(4, 77 + n)]; const A = [makeAnimator(p1), makeAnimator(p2)]; A[0].intro = A[1].intro = 1; prev[0] = prev[1] = null; for (let t = 0; t < 60 * 90 && S.phase !== 'match'; t++) { const r = S.round; run(S, A, aiInput(ai[0], S, 0), aiInput(ai[1], S, 1), 'ai'); if (S.round !== r) { prev[0] = prev[1] = null; A[0].reset(); A[1].reset(); } } }
  const sum = `${frames} drawings checked · planted foot drift max ${max.foot.toFixed(2)} px · bone error max ${max.bone.toFixed(3)} · fastest hand or foot ${max.speed.toFixed(0)} px/frame · fastest body ${(max.core || 0).toFixed(0)} px/frame`;
  if (verbose) for (const k in worst) console.log('  worst', k, worst[k].v.toFixed(2), worst[k].where);
  return { bad, max, frames, sum, worst };
}
if (process.argv[1] && process.argv[1].endsWith('motion.mjs')) { const r = checkMotion({ verbose: true, matches: +process.argv[2] || 6 }); console.log(r.sum); const seen = {}; for (const b of r.bad) { const k = b.replace(/[\d.]+ >/, '>').replace(/sf\d+ f\d+/, '').replace(/:\d+/, ''); seen[k] = (seen[k] || 0) + 1; } const L = Object.entries(seen).sort((a, b) => b[1] - a[1]); if (process.argv[3]) console.log(r.bad.filter((b) => b.includes(process.argv[3])).slice(0, 12).join('\n')); console.log(`${r.bad.length} problems, ${L.length} kinds`); for (const [k, n] of L.slice(0, 60)) console.log('  ', n, 'x', k); process.exit(r.bad.length ? 1 : 0); }
