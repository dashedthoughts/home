// NEON KUMITE · the animator. Turns the simulation's state into one solved skeleton per frame. Pure maths, no DOM, stepped once per sim frame.
//  · clips are smooth curves through sparse key drawings (clips.js), retimed so contact lands exactly on the first active frame
//  · a change of state never cuts: the difference between the old and the new motion decays away, position and velocity both
//  · feet on the floor are locked in world space and only move by taking a step
import { FIGHTERS } from './data.js';
import { CH, CI, NCH, solve, BODY } from './skel.js';
import * as K from './clips.js';

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), lerp = (a, b, t) => a + (b - a) * t, sm = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
const D2R = Math.PI / 180;
const ANG = CH.map((c) => /yaw|rot|^[ab]w$/.test(c));
const full = (base, over) => { const a = Float64Array.from(base); if (over) for (const k in over) if (k in CI) a[CI[k]] = over[k]; else if (k !== 'H' && k !== 'F') throw new Error('kumite: unknown channel ' + k); return a; };
const zero = new Float64Array(NCH); zero[CI.alpha] = 1;

// ---------------------------------------------------------------- curves
function compile(keys, b0, b1, end, rel) {
  const C = { ch: [], b0, b1, end, H: [], F: [], rel };
  for (let c = 0; c < NCH; c++) {
    const k = CH[c]; const T = [], Y = []; const add = (t, v) => { if (T.length && t <= T[T.length - 1] + 1e-6) { Y[Y.length - 1] = v; return; } T.push(t); Y.push(v); };
    if (!(keys.length && keys[0][0] <= 0 && k in keys[0][1])) add(0, b0[c]); for (const [t, p] of keys) if (k in p) add(Math.max(0, t), p[k]);
    if (T[T.length - 1] < end - 1e-6) add(end, b1[c]);
    const n = T.length; const M = new Array(n).fill(0); const d = []; for (let i = 0; i < n - 1; i++) d.push((Y[i + 1] - Y[i]) / (T[i + 1] - T[i]));
    for (let i = 1; i < n - 1; i++) if (d[i - 1] * d[i] > 0) { const h0 = T[i] - T[i - 1], h1 = T[i + 1] - T[i]; const w1 = 2 * h1 + h0, w2 = h1 + 2 * h0; M[i] = (w1 + w2) / (w1 / d[i - 1] + w2 / d[i]); }
    C.ch.push(n === 1 || Y.every((v) => Math.abs(v - Y[0]) < 1e-9) ? Y[0] : { T, Y, M });
  }
  for (const [t, p] of keys) { if (p.H) C.H.push([t, p.H]); if (p.F) C.F.push([t, p.F]); }
  for (const [, p] of keys) for (const k in p) if (!(k in CI) && k !== 'H' && k !== 'F') throw new Error('kumite: unknown channel ' + k);
  return C;
}
function sample(C, t, out) {
  t = clamp(t, 0, C.end);
  for (let c = 0; c < NCH; c++) {
    const q = C.ch[c]; if (typeof q === 'number') { out[c] = q; continue; }
    const { T, Y, M } = q; let i = 0; while (i < T.length - 2 && t > T[i + 1]) i++;
    const h = T[i + 1] - T[i], u = clamp((t - T[i]) / h, 0, 1), u2 = u * u, u3 = u2 * u;
    out[c] = (2 * u3 - 3 * u2 + 1) * Y[i] + (u3 - 2 * u2 + u) * h * M[i] + (3 * u2 - 2 * u3) * Y[i + 1] + (u3 - u2) * h * M[i + 1];
  }
  return out;
}
const stepOf = (L, t, d) => { let v = d; for (const [k, x] of L) if (t >= k - 1e-6) v = x; return v; };

// ---------------------------------------------------------------- library: every clip compiled once per fighter
const LIB = {};
function lib(id) {
  if (LIB[id]) return LIB[id];
  const st = full(zero, K.STANCE[id]), cr = full(st, K.CROUCH[id]), gd = full(st, K.GUARD[id]), gc = full(cr, K.GUARDC[id]);
  const air = { up: full(st, K.AIR[id].up), top: full(st, K.AIR[id].top), dn: full(st, K.AIR[id].dn) };
  const L = LIB[id] = { id, st, cr, gd, gc, air, mv: {}, grab: {}, sc: FIGHTERS[id].scale, hurt: {} };
  for (const mv in FIGHTERS[id].moves) {
    const m = FIGHTERS[id].moves[mv]; let c = K.MOVES[id][mv]; if (!c) continue; const spin = c.spin || 0, rot = c.rot || 0; if (c.k) c = c.k;
    const ac = m.ac, tm = (u) => (u <= 1 ? u * m.st : u <= 2 ? m.st + (u - 1) * ac : m.st + ac + (u - 2) * m.rc);
    const low = mv === 'L2' || mv === 'H2'; const b0 = m.air ? air.top : low ? cr : st; let b1 = m.air ? air.dn : low ? cr : st;
    if (m.dive) b1 = full(b0, { ...c[c.length - 1][1], ...c[c.length - 2][1] });
    if (spin || rot) { b1 = Float64Array.from(b1); for (const k of ['pyaw', 'cyaw', 'hyaw']) b1[CI[k]] += spin; if (spin) { b1[CI.aw] -= spin; b1[CI.bw] -= spin; } b1[CI.rot] += rot; }
    L.mv[mv] = compile(c.map(([t, p]) => [tm(t), p]), b0, b1, m.st + ac + m.rc);
  }
  for (const mv in K.GRABS[id]) { const g = K.GRABS[id][mv], m = FIGHTERS[id].moves[mv]; const dur = (m.grab || m.seq).dur; const from = full(st); sample(L.mv[mv], m.st, from); const C = compile(g.k, from, st, dur + 3); C.grip = g.grip; L.grab[mv] = C; }
  for (const k in K.HURT) L.hurt[k] = compile(K.HURT[k], zero, zero, 1);
  L.blocked = compile(K.BLOCKED, zero, zero, 1);
  L.dash = compile(K.DASH[id].f, st, st, FIGHTERS[id].dashF[0]); L.dashB = compile(K.DASHB[id], st, st, FIGHTERS[id].dashB[0]);
  L.jsq = compile(K.JSQ, zero, zero, 60); L.landc = compile(K.LANDC, zero, zero, 14);
  L.fall = {}; const tu = K.TUMBLE[id] || {}; for (const k in K.FALL) L.fall[k] = full(st, tu[k] || K.FALL[k]);
  const dz = K.FLOOR[id] - 13; const lie = L.lie = full(st, { ...(tu.lie || K.LIE), hy: K.FLOOR[id] }); L.charge = compile(K.CHARGE[id], st, full(st, Object.assign({}, ...K.CHARGE[id].map((q) => q[1]))), 60); L.down = compile((tu.down || K.DOWN).map(([t, p]) => [t, p.hy ? { ...p, hy: p.hy + dz } : p]), L.fall.dn, lie, 23); const ga = full(lie, K.GATHER[id]); L.gather = compile([], lie, ga, 11); L.rise = compile(K.RISE[id], ga, st, 19);
  L.tech = compile(K.TECH, zero, zero, 17);
  L.held = {}; for (const k in K.HELD) L.held[k] = full(st, K.HELD[k]);
  L.fidget = compile(K.FIDGET[id], st, st, K.FIDGET[id][K.FIDGET[id].length - 1][0] + 8);
  const seq = (o, e) => { const n = o.k[o.k.length - 1][0]; const last = full(st); if (o.hold) for (const [, p] of o.k) for (const k in p) if (k in CI) last[CI[k]] = p[k]; const c = compile(o.k, st, o.hold ? last : st, n); c.o = o; return c; };
  L.intro = seq(K.INTRO[id]); L.win = seq({ ...K.WIN[id], hold: 1 }); L.lose = seq({ ...K.LOSE, k: K.LOSE.k.map(([t, p]) => [t, t ? { ...p, hy: st[CI.hy] - 8 } : p]) });
  return L;
}
export function moveClip(id, mv) { return lib(id).mv[mv]; }
export function stillPose(id, name) { const L = lib(id); const o = K.POSES[id][name] || (name === 'win' ? K.POSES[id].ending : {}); return { p: full(L.st, o), H: o.H || K.HANDS[id], F: o.F || 'idle' }; }

// ---------------------------------------------------------------- walking: the planted foot moves back exactly as fast as the body moves forward
const CTR = { rin: 13, ganji: 7, suzu: 4, sayo: 11 };
function gait(id, ph, dir, L, out) {
  const G = K.GAIT[id], D = 0.6; out.set(L.st); const w = Math.PI * 2; const pl = ph - Math.floor(ph);
  for (const [k, off, sg] of [['a', 0, 1], ['b', 0.5, -1]]) {
    let p = pl + off; p -= Math.floor(p); let x, y = 0, pit = 0;
    if (p < D) { x = G.stride * (D / 2 - p); if (p < 0.08) { y = 3.6 * (1 - p / 0.08); pit = -14 * (1 - p / 0.08); } if (p > D - 0.2) pit = G.toe * sm((p - D + 0.2) / 0.2); }
    else { const u = (p - D) / (1 - D), e = u + (u * u * (3 - 2 * u) - u) * 0.72; x = G.stride * (e - 0.5) * D; y = G.lift * Math.sin(Math.PI * u) ** 0.8 + 3.6 * u * u; pit = lerp(G.toe * 1.25, -14, sm(u * 1.15)); }
    out[CI[k + 'x']] = sg * CTR[id] + x; out[CI[k + 'y']] = y; out[CI[k + 'p']] = pit; out[CI[k + 'w']] = lerp(out[CI[k + 'w']], 10, sg > 0 ? 1 : 0.4);
  }
  const c = Math.cos(w * pl), s = Math.sin(w * pl), lag = Math.cos(w * (pl - 0.09));
  out[CI.hy] += -3.4 - G.bob * Math.cos(2 * w * (pl - 0.07)); out[CI.hx] += dir * 1.5; out[CI.pyaw] += -G.sway * c + 6; out[CI.cyaw] += G.sway * 0.75 * lag; out[CI.lean] += dir > 0 ? G.lean : -G.lean * 1.3; out[CI.side] += G.roll * s;
  out[CI.lx] += -3.4 * lag; out[CI.ly] += 1.8 * Math.cos(2 * w * (pl - 0.16)); out[CI.rx] += 4 * lag; out[CI.ry] += 1.8 * Math.cos(2 * w * (pl - 0.2)); out[CI.hpit] += 1;
  return out;
}
// a flat-out run, used when a fighter jogs in: both feet leave the floor between steps
export function runPose(id, ph, out) {
  const L = lib(id); out.set(L.st); const w = Math.PI * 2, S = 150, D = 0.34; const pl = ph - Math.floor(ph);
  for (const [k, off] of [['a', 0], ['b', 0.5]]) {
    let p = pl + off; p -= Math.floor(p); let x, y = 0, pit = 0;
    if (p < D) { x = S * (D * 0.42 - p); pit = p > D * 0.45 ? 46 * sm((p - D * 0.45) / (D * 0.55)) : -6 * (1 - p / (D * 0.45)); }
    else { const u = (p - D) / (1 - D); x = lerp(-S * D * 0.58, S * D * 0.42, u + (sm(u) - u) * 1.05); y = 34 * Math.sin(Math.PI * Math.min(1, u * 1.35)) ** 1.1 * (u < 0.74 ? 1 : 0) + 15 * Math.sin(Math.PI * u) ** 1.4; pit = lerp(78, -8, sm(u * 1.05)); }
    out[CI[k + 'x']] = x; out[CI[k + 'y']] = Math.max(0, y); out[CI[k + 'p']] = pit; out[CI[k + 'w']] = 4;
  }
  const c = Math.cos(w * (pl - 0.03)); const fl = Math.cos(2 * w * (pl - 0.12));
  out[CI.hy] = L.st[CI.hy] - 3 - 4.6 * fl; out[CI.hx] = 4; out[CI.lean] = 24; out[CI.plean] = 14; out[CI.pyaw] = 88 - 16 * c; out[CI.cyaw] = 82 + 24 * c; out[CI.hyaw] = 72; out[CI.hpit] = -2;
  const arm = (a, sg) => { const s = sg * c; out[CI[a + 'x']] = 4 + 26 * s; out[CI[a + 'y']] = -32 + 13 * s + 5 * Math.abs(s); out[CI[a + 'e']] = 14; }; arm('l', -1); arm('r', 1); out[CI.rz] = 14; out[CI.lz] = -10;
  return out;
}

// ---------------------------------------------------------------- turning round: the same body written down for the other facing
const MIR = (() => { const m = CH.map((k, i) => [i, 1, 0]); const set = (k, from, s, o = 0) => { m[CI[k]] = [CI[from], s, o]; };
  for (const k of ['hx', 'pyaw', 'plean', 'lean', 'cyaw', 'hyaw', 'hrol', 'rot']) set(k, k, -1);
  for (const [a, b] of [['l', 'r'], ['r', 'l']]) { set(a + 'x', b + 'x', -1); for (const q of ['y', 'z', 'e', 'w']) set(a + q, b + q, 1); }
  for (const [a, b] of [['a', 'b'], ['b', 'a']]) { set(a + 'x', b + 'x', -1); for (const q of ['y', 'z', 'p', 'k']) set(a + q, b + q, 1); set(a + 'w', b + 'w', -1, 180); }
  return m; })();
function mirror(p, vel) { const o = new Float64Array(NCH); for (let i = 0; i < NCH; i++) { const [f, s, k] = MIR[i]; o[i] = p[f] * s + (vel ? 0 : k); } return o; }
const wrap = (a) => { a %= 360; return a > 180 ? a - 360 : a < -180 ? a + 360 : a; };

// ---------------------------------------------------------------- the animator
const GROUND = new Set(['idle', 'walk', 'crouch', 'guard', 'jsq', 'land', 'dash', 'hit', 'block', 'atk', 'grab', 'win', 'lose', 'tech', 'rise']);
export function makeAnimator(id) {
  const L = lib(id), sc = L.sc; const tgt = new Float64Array(NCH), tprev = new Float64Array(NCH), tmp = new Float64Array(NCH), tmp2 = new Float64Array(NCH);
  const A = { id, sc, pose: Float64Array.from(L.st), J: solve(id, L.st), hands: K.HANDS[id], face: 'idle', alpha: 1, t: 0, dx: 0, limb: null, smear: [], ghost: 0, blink: 0, step: 0, planted: [false, false] };
  let last = Float64Array.from(L.st), vel = new Float64Array(NCH), off = new Float64Array(NCH), ov = new Float64Array(NCH), W = 0.5;
  let key = '', face = 1, ph = 0, lastX = null, stunT = 1, lastVx = 0, idleN = 0, walkDir = 1, foot = null, fcur = [null, null], hsT = 0, rootRel = 0, relV = 0;
  const F = () => ({ on: false, x: 0, z: 0, ox: 0, oz: 0, oy: 0, vx: 0, vz: 0, vy: 0, st: 0, n: 0, sx: 0, sz: 0, wait: 0 }); let ft = [F(), F()];
  A.reset = () => { key = ''; lastX = null; ft = [F(), F()]; off.fill(0); ov.fill(0); ph = 0; idleN = 0; A.dx = 0; A.smear.length = 0; };
  const add = (out, base, C, t, k = 1) => { sample(C, t, tmp); for (let i = 0; i < NCH; i++) out[i] = base[i] + tmp[i] * k; out[CI.alpha] = 1; return out; };
  const mix3 = (out, a, b, c, u) => { for (let i = 0; i < NCH; i++) out[i] = u < 0 ? lerp(b[i], a[i], sm(-u)) : lerp(b[i], c[i], sm(u)); return out; };

  // the drawing the state asks for, at clip time t (which may run one frame behind to measure its speed)
  function want(f, o, S, out, back) {
    const st = f.st, sf = Math.max(0, f.sf - back); let H = null, Fc = null;
    const use = (C, t) => { sample(C, t, out); H = stepOf(C.H, t, null); Fc = stepOf(C.F, t, null); };
    if (S.phase === 'intro' && S.round === 1 && A.intro) {
      const I = K.INTRO[id], t = Math.max(0, S.pt - back); const n = I.run || I.walk || 0;
      if (t < n && I.run) { runPose(id, ph, out); Fc = 'focus'; } else if (t < n) { gait(id, ph, 1, L, out); } else use(L.intro, t);
      if (t >= 80) breathe(out, t);
    } else if (S.freeze > 0 && S.freezeKind === 'super' && S.freezeBy === f.side) { use(L.charge, 61 - S.freeze - back);
    } else if (st === 'atk' && L.mv[f.mv]) {
      const m = FIGHTERS[id].moves[f.mv]; const creep = f.hs > 0 ? Math.min(0.9, hsT * 0.07) : 0; use(L.mv[f.mv], Math.max(0, f.mf - back + creep)); if (!Fc) Fc = f.mf < m.st + m.ac + 2 ? 'focus' : 'idle';
    } else if (st === 'grab') { const C = L.grab[f.grab && f.grab.mv]; if (C) use(C, sf + (f.hs > 0 ? Math.min(0.9, hsT * 0.07) : 0)); else out.set(L.st); }
    else if (st === 'held') {
      const h = f.y / sc; mix3(out, L.held.front, L.held.lift, L.held.over, clamp(h < 60 ? h / 60 - 1 : (h - 60) / 80, -1, 1)); H = [0, 0]; Fc = 'held'; const w = sm(h / 40);
      out[CI.ax] += w * 9 * Math.sin(A.t * 0.42); out[CI.bx] += w * 9 * Math.sin(A.t * 0.42 + 2.2); out[CI.by] += w * 6 * Math.sin(A.t * 0.36);
      if (o && o.st === 'grab' && o.grab && o.grab.seq) { const hits = FIGHTERS[o.id].moves[o.grab.mv].seq.hits; let q = -99, n = 0; for (const [t] of hits) if (o.sf >= t) { q = t; n++; } const u = q < 0 ? sf / 10 : (o.sf - back - q) / 14; if (u < 1) add(out, Float64Array.from(out), L.hurt[n % 3 === 2 ? 'gut' : n % 3 ? 'head' : 'up'], Math.max(0, u), 0.95); Fc = 'hit'; }
    } else if (st === 'juggle' || st === 'ko' || st === 'reset') {
      const v = f.vy + back * 0.56; mix3(out, L.fall.up, L.fall.top, L.fall.dn, clamp(v > 0 ? -v / 6 : -v / 6, -1, 1)); H = [0, 0]; Fc = 'hit';
      if (st === 'reset') { const q = sm((4 - v) / 7) * 0.92; for (let i = 0; i < NCH; i++) out[i] = lerp(out[i], L.air.dn[i], q); }
      const wob = 7; out[CI.lx] += wob * Math.sin(A.t * 0.31); out[CI.ry] += wob * Math.sin(A.t * 0.27 + 1); out[CI.ay] += 5 * Math.sin(A.t * 0.24);
    } else if (st === 'down' || st === 'dead') { if (st === 'down' && sf > 23) { sample(L.gather, sf - 23, out); Fc = 'block'; } else { use(L.down, sf); Fc = 'ko'; } H = [0, 0]; }
    else if (st === 'rise') use(L.rise, sf);
    else if (st === 'tech') { add(out, L.st, L.tech, sf); H = stepOf(L.tech.H, sf, null); Fc = 'atk'; }
    else if (st === 'air') { const v = (f.vy + back * FIGHTERS[id].grav) / FIGHTERS[id].jumpV; mix3(out, L.air.up, L.air.top, L.air.dn, clamp(-v * 1.5, -1, 1)); }
    else if (st === 'jsq') add(out, L.st, L.jsq, sf);
    else if (st === 'land') { add(out, held(f) ? L.cr : L.st, L.landc, sf); }
    else if (st === 'dash') { use(f.dashDir > 0 ? L.dash : L.dashB, sf); Fc = 'focus'; }
    else if (st === 'hit') {
      const u = clamp(sf / Math.max(1, stunT), 0, 1); const lo = f.crouchBlk; const w = [0.6, 0.8, 1, 1.12][A.hitStr] * (lo ? 0.75 : 1); const C = L.hurt[A.react]; add(out, lo ? L.cr : L.st, C, u, w); H = [0, 0]; if (id === 'rin') { H = K.HANDS.rin; out[CI.hyaw] = Math.max(out[CI.hyaw], 26); out[CI.cyaw] = Math.max(out[CI.cyaw], 34); out[CI.le] = Math.min(out[CI.le], 34); } // she keeps her fists, and her face to the one who hit her
      Fc = u < 0.62 ? 'hit' : 'block';
      if (f.hs > 0) out[CI.hx] += (hsT % 2 ? 1 : -1) * Math.min(4.5, 1.2 + A.hitStr * 1.2) * Math.exp(-hsT * 0.16);
    } else if (st === 'block') { const lo = f.crouchBlk; const u = clamp(sf / Math.max(1, stunT), 0, 1); add(out, lo ? L.gc : L.gd, L.blocked, u, [0.6, 0.8, 1, 1.2][A.hitStr]); H = K.GUARD[id].H; Fc = 'block'; if (f.hs > 0) out[CI.hx] += (hsT % 2 ? 0.8 : -0.8) * Math.exp(-hsT * 0.2); }
    else if (st === 'guard') { out.set(L.gd); H = K.GUARD[id].H; Fc = 'focus'; breathe(out, A.t - back, 0.5); }
    else if (st === 'crouch') { out.set(L.cr); breathe(out, A.t - back, 0.6); }
    else if (st === 'walk') { gait(id, ph - back * walkDir * 0.03, walkDir, L, out); }
    else if (st === 'win' || st === 'lose') { const C = st === 'win' ? L.win : L.lose; use(C, sf); const lo = C.o.loop; if (lo) { const s = Math.sin((sf / lo.T) * Math.PI * 2) * sm(sf / 40); out[CI.hy] += (lo.hy || 1) * s; out[CI.lean] += (lo.lean || 0) * s; out[CI.ly] += (lo.ly || 0) * s; } }
    else { // idle
      out.set(L.st); const n = L.fidget.end, q = (idleN % 420) - 210; if (S.phase === 'fight' && q > 0 && q < n) use(L.fidget, q - back); breathe(out, A.t - back);
    }
    A._H = H || K.HANDS[id]; A._F = Fc || 'idle'; return out;
  }
  const held = (f) => (f.inp & 2) !== 0;
  function breathe(out, t, k = 1) {
    const B = K.BREATH[id], w = (Math.PI * 2 * t) / B.T; const s = Math.sin(w), s1 = Math.sin(w - 0.7), s2 = Math.sin(w - 1.3), q = B.weave ? Math.sin(w * 0.5) : Math.sin(w - 0.4);
    out[CI.hy] += (B.hy * s - B.hy * 0.6) * k; out[CI.hx] += B.hx * q * k; out[CI.cyaw] += B.cyaw * (B.weave ? Math.sin(w * 0.5 - 0.6) : s1) * k; out[CI.lean] += B.lean * s1 * k; out[CI.ly] += B.hand * s2 * k; out[CI.ry] += B.hand * 0.8 * Math.sin(w - 1.7) * k; out[CI.lx] += B.hand * 0.5 * Math.cos(w - 1.1) * k;
    out[CI.bp] += B.heel * (0.5 + 0.5 * s) * k; out[CI.ap] += B.heel * 0.6 * (0.5 + 0.5 * s) * k; out[CI.hpit] += B.head * s2 * k;
  }
  function keyOf(f, S) {
    if (S.phase === 'intro' && S.round === 1 && A.intro) { const I = K.INTRO[id]; const n = I.run || I.walk || 0; return S.pt < n ? 'in0' : 'in1'; }
    if (S.freeze > 0 && S.freezeKind === 'super' && S.freezeBy === f.side) return 'charge';
    switch (f.st) { case 'atk': return 'atk' + f.mv + (f.sf <= 1 && f.mf <= 1 ? '' : ''); case 'grab': return 'grab' + (f.grab ? f.grab.mv : ''); case 'hit': return 'hit' + A.hitSer; case 'block': return 'block' + A.hitSer + f.crouchBlk; case 'dead': return 'down'; case 'ko': case 'juggle': return 'jug' + A.hitSer; case 'dash': return 'dash' + f.dashDir; case 'land': return held(f) ? 'landlo' : 'land'; default: return f.st; }
  }
  const T_IN = (f, k) => { const m = f.mv && FIGHTERS[id].moves[f.mv]; if (k.startsWith('atk')) return clamp(m.st * 0.95, 3.4, 9); if (k.startsWith('hit')) return 2.6; if (k.startsWith('block')) return 3; if (k.startsWith('jug')) return 5; if (k.startsWith('grab')) return 5; return { idle: 11, walk: 9, crouch: 8, guard: 6, jsq: 4, air: 6, land: 5, landlo: 6, down: 5, held: 5, rise: 6, tech: 4, reset: 8, win: 14, lose: 14, charge: 8, dash1: 5, 'dash-1': 5, in1: 7 }[k] || 7; };
  A.hitSer = 0; A.hitStr = 1; A.react = 'gut'; A.intro = 0; let prevMf = 0, prevSf = 0;

  // called for every hit or block event on this fighter, before tick
  A.struck = (str, react) => { A.hitSer++; A.hitStr = clamp(str | 0, 0, 3); A.react = react || 'gut'; };

  A.tick = (f, o, S) => {
    A.t++;
    if (lastX === null || (Math.abs(f.x - lastX) > 60 && f.st !== 'held')) { if (lastX !== null && face !== f.face) { last = mirror(last); vel = mirror(vel, true); } lastX = f.x; for (const q of ft) { q.on = false; q.st = 0; } if (!key) { face = f.face; } A.jump = 1; face = f.face; }
    const intro = S.phase === 'intro' && S.round === 1 && A.intro; let mvx = f.x - lastX;
    // walk-ons: the drawing starts off to the side and travels in
    if (intro) { const I = K.INTRO[id], n = I.run || I.walk || 0; const v = (I.run ? 9.4 : 2.9); const nd = -v * Math.max(0, n - S.pt) * 1; const skid = I.run && S.pt >= n && S.pt < n + 1 ? 0 : 0; mvx = (nd - A.dx + skid) * f.face; if (key === '') { A.dx = nd; mvx = 0; } A.dx = nd; }
    else A.dx = (A.off || 0) * f.face; // see breathe(): a little air between two bodies that stand close
    lastX = f.x;
    if (f.face !== face) { // turn on the spot: relabel, then let the blend carry the hips and shoulders round through the camera
      face = f.face; last = mirror(last); vel = mirror(vel, true); off = mirror(off, true); ov = mirror(ov, true); ft = [ft[1], ft[0]]; key += '!';
    }
    if (f.st === 'walk' || intro) { const d = (mvx * f.face) / sc; if (Math.abs(d) > 0.01) walkDir = d > 0 ? 1 : -1; ph += d / (intro && K.INTRO[id].run ? 150 : K.GAIT[id].stride); }
    hsT = f.hs > 0 || S.freeze > 0 ? hsT + 1 : 0;
    if (f.st === 'idle' && S.phase === 'fight') idleN++; else idleN = 0;
    let k = keyOf(f, S); const restart = f.st === 'atk' && f.mf < prevMf && key.startsWith('atk') ? 1 : 0; prevMf = f.st === 'atk' ? f.mf : 0; const reIdle = f.st === 'idle' && prevSf > 212 && idleN === 1; prevSf = idleN;
    want(f, o, S, tgt, 0);
    if (k !== key || restart) {
      if (key === '') { off.fill(0); ov.fill(0); vel.fill(0); last.set(tgt); }
      else {
        if (f.st === 'walk') { /* start the stride on the foot that is already forward */ }
        if ((f.st === 'hit' || f.st === 'block') && k !== key) stunT = Math.max(4, f.stun);
        if (f.st === 'hit' || f.st === 'block') want(f, o, S, tgt, 0);
        tprev.set(want(f, o, S, tmp2, f.hs > 0 ? 0 : 1)); want(f, o, S, tgt, 0);
        for (let i = 0; i < NCH; i++) { let d = last[i] - tprev[i]; if (ANG[i]) d = wrap(d); off[i] = d; const lim = ANG[i] || /lean|hpit|hrol|side/.test(CH[i]) ? 16 : 11; ov[i] = clamp(vel[i], -lim, lim) - clamp(tgt[i] - tprev[i], -lim, lim); if (d * ov[i] > 0) ov[i] *= 0.45; }
      }
      W = 4.4 / T_IN(f, k.replace(/!/g, '')); if (key.includes('!')) W = Math.min(W, 4.4 / 9); const turn = Math.max(Math.abs(off[CI.rot]), Math.abs(off[CI.lean]) * 0.8, Math.abs(off[CI.plean]) * 0.8); if (turn > 40) W = Math.min(W, 4.4 / clamp(turn / 8, 5, 18)); key = k;
    }
    const e = Math.exp(-W); for (let i = 0; i < NCH; i++) { const j = ov[i] + W * off[i]; off[i] = (off[i] + j) * e; ov[i] = (ov[i] - j * W) * e; }
    const p = A.pose; for (let i = 0; i < NCH; i++) { p[i] = tgt[i] + off[i]; }
    for (let i = 0; i < NCH; i++) { let d = p[i] - last[i]; if (ANG[i]) d = wrap(d); vel[i] = d; last[i] = p[i]; }
    p[CI.alpha] = clamp(p[CI.alpha], 0, 1);
    feet(f, S, p, intro);
    A.hands = A._H; A.face = A._F; A.alpha = p[CI.alpha];
    finish(f, p);
  };

  A.dbg = () => ({ ft, ex: [A.J.exL, A.J.exR] });
  function feet(f, S, p, intro) {
    const rx = f.x + A.dx * f.face; const ground = f.y < 0.5 && GROUND.has(f.st); A.step = 0;
    const walk = f.st === 'walk' || (intro && S.pt < 60); const calm = f.st === 'idle' || f.st === 'crouch' || f.st === 'guard' || f.st === 'win' || f.st === 'lose';
    const lying = f.st === 'rise' && f.sf < 9;
    for (let i = 0; i < 2; i++) {
      const q = ft[i], g = ft[1 - i], k = i ? 'b' : 'a'; const ix = CI[k + 'x'], iy = CI[k + 'y'], iz = CI[k + 'z']; const px = p[ix], pz = p[iz], py = p[iy];
      const w = rx + px * f.face * sc; const free = !ground || py > 1.4 || lying || Math.abs(p[CI.rot]) > 0.4;
      if (free && q.st > 0) q.st = 0;
      if (free) {
        if (q.on) { q.on = false; q.vx = q.vz = 0; }
        const W2 = ground ? 0.55 : 0.8, e = Math.exp(-W2); for (const [a, v] of [['ox', 'vx'], ['oz', 'vz'], ['oy', 'vy']]) { const j = q[v] + W2 * q[a]; q[a] = (q[a] + j) * e; q[v] = (q[v] - j * W2) * e; }
      } else {
        if (q.st > 0) { // mid-step: carry the foot from where it stood to where the pose wants it
          q.t++; const u = Math.min(1, q.t / q.n), s = sm(u); q.ox = q.sx * (1 - s) ; q.oz = q.sz * (1 - s); q.oy = q.h * Math.sin(Math.PI * s); const drift = 0;
          if (u >= 1) { q.st = 0; q.oy = 0; q.on = true; q.x = w; q.z = pz; q.ox = q.oz = 0; A.step = 1; }
        } else {
          if (!q.on) { q.on = true; q.x = w + q.ox * f.face * sc; q.z = pz + q.oz; q.oy = 0; q.vx = q.vz = q.vy = 0; q.wait = 0; if (f.st !== 'idle') A.step = 1; }
          q.ox = ((q.x - w) * f.face) / sc; q.oz = q.z - pz; const d = Math.hypot(q.ox, q.oz);
          q.wait = calm ? q.wait + 1 : 0; const lim = walk ? 30 : calm ? (q.wait > 7 ? 2.2 : 12) : 8; const hard = walk ? 40 : 26;
          if (d > lim && (g.st === 0 || d > hard) && !(f.hs > 0)) { q.st = 1; q.t = 0; q.on = false; q.sx = q.ox; q.sz = q.oz; const v = Math.abs(f.x - (A.px ?? f.x)); q.n = clamp(Math.round(4 + d * 0.15) - (calm ? -2 : 1), 4, 11); q.h = clamp(2.5 + d * 0.16, 3, 9); q.wait = 0; }
        }
      }
      p[ix] = px + q.ox; p[iz] = pz + q.oz; p[iy] = Math.max(0, py + q.oy);
      A.planted[i] = q.on;
    }
    A.px = f.x;
  }
  function finish(f, p) { // legs never stretch: if a planted foot is out of reach the hips sink to it, and in the end the foot gives way
    let J = solve(id, p); for (let n = 0; n < 7; n++) { const ex = Math.max(A.planted[0] ? J.exL : 0, A.planted[1] ? J.exR : 0); if (ex < 0.12) break; if (n === 0) A._hy = p[CI.hy]; if (A._hy - p[CI.hy] > 13.9) break; p[CI.hy] = Math.max(A._hy - 14, p[CI.hy] - ex * 1.5 - 0.2); J = solve(id, p); }
    // still out of reach: that foot stops holding the floor and starts a step from exactly where it is
    [['L', 0, 'a'], ['R', 1, 'b']].forEach(([k, i, c]) => { const q = ft[i], ex = J['ex' + k]; if (!A.planted[i] || ex < 0.8) return; q.on = false; q.st = 1; q.t = 0; q.n = 5; q.h = 5; q.sx = q.ox + J['B' + k][0] - p[CI[c + 'x']]; q.sz = q.oz; A.planted[i] = false; });
    A.J = J;
  }

  // hands on the other body during a throw
  let gw = 0;
  A.grip = (f, d, D, SF) => {
    const C = f.st === 'grab' && f.grab && L.grab[f.grab.mv]; let on = 0; if (C && C.grip && d.st === 'held') for (let i = 0; i < C.grip.length; i += 2) if (f.sf >= C.grip[i] && f.sf <= C.grip[i + 1]) on = 1;
    gw += (on - gw) * (on ? 0.42 : 0.5); if (gw < 0.02) { gw = 0; return; } if (d.st !== 'held' && gw < 0.5) { gw = 0; return; }
    const p = A.pose, N = A.J.N; const to = (q) => [((d.x + (D.dx || 0) * d.face + q[0] * d.face * D.sc - f.x) * f.face) / sc - N[0], (d.y + q[1] * D.sc - f.y) / sc - N[1], q[2]];
    const V = D.J; const a = to([(V.N[0] * 2 + V.SL[0]) / 3, (V.N[1] * 2 + V.SL[1]) / 3 - 24, V.SL[2] * 0.6]), b = to([(V.W[0] + V.N[0] * 1.4 + V.SR[0]) / 3.4, (V.W[1] + V.N[1] * 1.4 + V.SR[1]) / 3.4 - 12, V.SR[2] * 0.7 + 4]); if (id === 'rin') { a[0] -= 5; b[0] -= 9; b[1] += 12; } // she takes hold of the front edge of the clothes, where a fist can be seen to close on something
    const e = sm(gw); for (const [k, q, wd] of [['l', a, 1], ['r', b, f.grab && f.grab.mv === 'SU' && f.sf < 34 && f.sf > 8 ? 0 : 1]]) { p[CI[k + 'x']] = lerp(p[CI[k + 'x']], q[0], e * wd); p[CI[k + 'y']] = lerp(p[CI[k + 'y']], q[1], e * wd); p[CI[k + 'z']] = lerp(p[CI[k + 'z']], q[2], e * wd); }
    A.J = solve(id, p); A.hands = [5, 5];
  };
  // the striking limb of a move, found once by looking at the contact drawing
  const limbs = {}; const limbOf = (mv) => { if (mv in limbs) return limbs[mv]; const m = FIGHTERS[id].moves[mv]; let k = null; if (m && m.hit && !m.grab && L.mv[mv]) { const J = solve(id, sample(L.mv[mv], m.st, new Float64Array(NCH))); k = tipOf(J, m, ['HL', 'HR', 'BL', 'BR']); } return (limbs[mv] = k); };
  function tipOf(J, m, list) { const b = m.hit, cx = (b[0] + b[2] * 1.6) / 2.6, cy = (b[1] + b[3]) / 2; let best = null, bd = 1e9; for (const k of list) { const d = Math.hypot(J[k][0] * sc - cx, J[k][1] * sc - cy); if (d < bd) { bd = d; best = k; } } return best; }
  A.limbOf = limbOf;
  const ats = {}; A.limbAt = (mv, k) => ats[mv] || (ats[mv] = solve(id, sample(L.mv[mv], FIGHTERS[id].moves[mv].st - 0.4, new Float64Array(NCH)))[k].slice(0, 2)); // where the blow lands in the drawing held through the hit-stop
  A.trail = (f) => { // world path of the limb while it is fast: the renderer turns it into a smear
    const m = f.st === 'atk' ? FIGHTERS[id].moves[f.mv] : null; let k = m && f.mf >= m.st - 3 && f.mf <= m.st + Math.min(m.ac, 8) + 2 ? limbOf(f.mv) : null; if (f.st === 'grab' && f.grab && f.grab.seq) k = ['HL', 'HR', 'BR'].reduce((a, b) => (A.J[a][0] > A.J[b][0] ? a : b));
    if (!k) { if (f.hs <= 0) A.smear.splice(0, 2); return; } if (A.limb !== k) { A.limb = k; A.smear.length = 0; }
    // the stroke reaches the point of contact, waits there with the blow, and is gone the moment the limb comes back
    const held = f.hs > 0; if (m && f.contact && !held) { A.smear.length = 0; A.stuck = 0; return; } if (held && A.stuck) return; A.stuck = held ? 1 : 0; const q = A.J[k]; A.smear.push([f.x + (A.dx + q[0] * sc) * f.face, f.y + (q[1] - q[2] * 0.17) * sc]); if (A.smear.length > 5) A.smear.shift();
  };
  // the striking hand or foot, for smears and for the hitbox check
  A.tip = (f) => { const m = f.st === 'atk' && FIGHTERS[id].moves[f.mv]; return m && m.hit ? tipOf(A.J, m, ['HL', 'HR', 'BL', 'BR', 'KL', 'KR', 'EL', 'ER']) : null; };
  return A;
}
// Two people standing toe to toe read as one shape. The rules keep their distance; the drawings stand up to ten units further back each, eased, with the feet still planted.
const APART = new Set(['idle', 'walk', 'crouch', 'guard', 'block', 'hit', 'atk', 'land', 'jsq', 'win', 'tech']);
export function breathe(S, A0, A1) {
  const [a, b] = S.f, d = Math.abs(a.x - b.x), on = a.y < 1 && b.y < 1 && APART.has(a.st) && APART.has(b.st); const w = on ? clamp((122 - d) * 0.5, 0, 10) : 0, s = a.x <= b.x ? -1 : 1;
  for (const [A, q] of [[A0, s], [A1, -s]]) { const o = A.off || 0; A.off = Math.abs(w * q - o) < 0.05 ? w * q : o + (w * q - o) * 0.16; }
}
export const WALK_STRIDE = (id) => K.GAIT[id].stride;
