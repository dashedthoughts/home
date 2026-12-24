// The acting. A pose is where the weight is, where the feet stand and where the hands are; the limbs follow from that
// (two-bone solves), so feet stay planted while the hips move over them. Pure numbers, no DOM.
import { B, PARENT, BONES } from './figure.js';
const NB = BONES.length, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), mix = (a, b, t) => a + (b - a) * t, TAU = Math.PI * 2;
const sm = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const { sin, cos, max, min, abs, sqrt, hypot } = Math;
// a value held and moved between keys on a loop: [[time, value], ...]; the last key returns to the first
export function keys(t, period, K) { t = ((t % period) + period) % period; let i = 0; while (i < K.length - 1 && K[i + 1][0] <= t) i++; const a = K[i], b = i < K.length - 1 ? K[i + 1] : [period, K[0][1]]; const u = (t - a[0]) / max(1e-6, b[0] - a[0]); return mix(a[1], b[1], u * u * u * (u * (u * 6 - 15) + 10)); }
// a small steady wander, never the same twice in a row
const drift = (t, s) => sin(t * 0.61 + s) * 0.5 + sin(t * 1.07 + s * 2.3) * 0.3 + sin(t * 0.23 + s * 5.1) * 0.4;

// numbers of a pose: hip offset xyz, then turn (nod, yaw, lean) of hips, spine, chest, neck, head; feet x lift z pitch yaw; hands xyz, elbow pole xyz, wrist turn xyz
const N = 3 + 15 + 10 + 18, FL = 18, FR = 23, HL = 28, HR = 37;
const LIFT = new Set(['smoke', 'phone', 'coffee', 'pockets', 'folded', 'runner', 'waiting']); // who puts a sole to the wall
export const O = { hip: 0, hips: 3, spine: 6, chest: 9, neck: 12, head: 15, footL: FL, footR: FR, handL: HL, handR: HR };
export const newPose = () => new Float32Array(N);
export function blend(out, a, b, t) { for (let i = 0; i < N; i++) out[i] = mix(a[i], b[i], t); return out; }

export class Actor {
  constructor(d, fig, seed = 0) {
    this.d = d; this.F = fig; this.t = seed * 3.7 + 1; this.seed = seed; this.m = new Float32Array(NB * 12); this.rot = new Float32Array(NB * 9); this.pos = new Float32Array(NB * 3);
    this.p = newPose(); this.q = newPose(); this.r = newPose(); this.wWalk = 0; this.wSit = 0; this.wWave = 0; this.wLean = 0; this.ph = seed % 1; this.spd = 0; this.px = this.pz = null; this.cl = { f: 0, vf: 0, b: 0, vb: 0, h: 0, vh: 0, hz: 0, vhz: 0 }; this.held = 0; this.look = [0, 0]; this.vyaw = 0; this.pyaw = 0;
    const J = fig.joints; this.J = J; this.Lu = J[B.armL][1] - J[B.foreL][1]; this.Lf = J[B.foreL][1] - J[B.handL][1]; this.Lt = hypot(J[B.thighL][1] - J[B.shinL][1], J[B.thighL][2] - J[B.shinL][2]); this.Ls = hypot(J[B.shinL][1] - J[B.footL][1], J[B.shinL][2] - J[B.footL][2]);
    this.leg = this.Lt + this.Ls; this.k = fig.k; this.stand(this.p, 0, 0);
  }
  // hands: by the angles of a hanging arm. a: swing ahead, e: bend, o: out from the body
  arm(P, s, a, e, o = 0.08, tw = 0) {
    const J = this.J, i = s > 0 ? HL : HR, S = J[s > 0 ? B.armL : B.armR], u = this.Lu, f = this.Lf;
    P[i] = S[0] + s * (sin(o) * (u + f * 0.6) - tw * sin(e) * f); P[i + 1] = S[1] - cos(a) * u - cos(a + e) * f; P[i + 2] = S[2] + sin(a) * u + sin(a + e) * f; P[i + 3] = s * 0.35; P[i + 4] = -0.2; P[i + 5] = -1; P[i + 6] = P[i + 7] = P[i + 8] = 0;
  }
  hand(P, s, x, y, z, px = 0.6, py = -0.6, pz = -0.5, rx = 0, ry = 0, rz = 0) { const i = s > 0 ? HL : HR; P[i] = x; P[i + 1] = y; P[i + 2] = z; P[i + 3] = s * px; P[i + 4] = py; P[i + 5] = pz; P[i + 6] = rx; P[i + 7] = ry; P[i + 8] = rz; }
  set(P, at, x, y, z) { P[at] = x; P[at + 1] = y; P[at + 2] = z; }
  foot(P, s, x, z, yaw = 0, lift = 0, pitch = 0) { const i = s > 0 ? FL : FR; P[i] = x; P[i + 1] = lift; P[i + 2] = z; P[i + 3] = pitch; P[i + 4] = yaw; }
  // standing with the weight on one leg. w -1..1: which leg carries
  stand(P, w, t) {
    const k = this.k, h = this.F.hx, br = sin(t * 1.5) * 0.012, wide = (this.d.gait && this.d.gait.wide) || 0, hunch = (this.d.gait && this.d.gait.hunch) || 0; P.fill(0);
    this.set(P, 0, w * 0.13 * k, -0.035 * k - abs(w) * 0.025 * k, 0.02 * k); this.set(P, 3, 0.02, -w * 0.1, -w * 0.1); this.set(P, 6, 0.02 + hunch * 0.6, w * 0.05, w * 0.1); this.set(P, 9, 0.0 + br + hunch * 0.6, w * 0.08, w * 0.07); this.set(P, 12, 0.03 - hunch * 0.5, 0, -w * 0.03); this.set(P, 15, 0.0 - hunch * 0.4, 0, -w * 0.04);
    for (const s of [1, -1]) { const free = max(0, -s * w); this.foot(P, s, s * (h * 0.92 + 0.05 * k + wide + free * 0.12 * k), free * 0.2 * k - 0.02, 0.16 + free * 0.34); this.arm(P, s, 0.04 + br, 0.2, 0.1); }
  }
  walk(P, ph, L, run) {
    const g = this.d.gait || {}, k = this.k, h = this.F.hx, c = cos(ph * TAU), st = 0.6, sw = (g.arm === undefined ? 0.8 : g.arm) * (0.42 + run * 0.3), hunch = g.hunch || 0; P.fill(0);
    const fz = (q) => { q = ((q % 1) + 1) % 1; if (q < st) { const u = q / st; return [L * st * (0.5 - u), 0, u < 0.16 ? 0.3 * (1 - u / 0.16) : u > 0.6 ? -0.75 * sm(0.6, 1, u) : 0]; } const u = (q - st) / (1 - st), e = u * u * (3 - 2 * u); return [L * st * (e - 0.5), (0.2 + run * 0.3) * k * sin(u * Math.PI) ** 0.8 * (u < 0.5 ? 1.1 : 0.7), u < 0.55 ? mix(-0.95, 0.05, sm(0, 0.55, u)) : mix(0.05, 0.32, sm(0.55, 1, u))]; };
    for (const s of [1, -1]) { const [z, y, p] = fz(ph + (s > 0 ? 0 : 0.5)); this.foot(P, s, s * (h * 0.62 + (g.wide || 0)), z + 0.02, 0.07, y, p); }
    const sway = sin(ph * TAU + 0.35), bob = cos(ph * TAU * 2 - 0.5), b = g.bounce || 1; // the weight goes over the standing foot
    this.set(P, 0, sway * 0.085 * k, -0.045 * k - bob * 0.022 * k * b, 0); this.set(P, 3, 0.03 + run * 0.06, -c * 0.17, -sin(ph * TAU + 0.6) * 0.085); this.set(P, 6, 0.05 + hunch + run * 0.05, c * 0.1, sin(ph * TAU + 0.6) * 0.06); this.set(P, 9, 0.02 + hunch * 0.7 + bob * 0.012, c * 0.17, sin(ph * TAU + 0.4) * 0.04); this.set(P, 12, -0.02 - hunch * 0.6, -c * 0.06, 0); this.set(P, 15, -0.02 - hunch * 0.5 + bob * 0.02, -c * 0.06, -sway * 0.03);
    const la = cos(ph * TAU - 0.42), lb = cos(ph * TAU - 0.85); this.arm(P, 1, -la * sw + 0.02, 0.28 + max(0, -lb) * 0.4 * sw * 1.6 + run * 1.0, 0.09); this.arm(P, -1, la * sw + 0.02, 0.28 + max(0, lb) * 0.4 * sw * 1.6 + run * 1.0, 0.09);
    if (g.slouch) { this.pocket(P, 1); if (!this.d.hold) this.pocket(P, -1); }
    if (this.d.hold) this.carry(P, this.d.hold, ph);
  }
  pocket(P, s) { const Y = this.F.Y, k = this.k; this.hand(P, s, s * (this.d.build.hip + 0.1), Y.hip + 0.06 * k, 0.24, 0.45, 0, -0.9, 0.1, 0, 0); }
  // what the right hand does with the thing in it while walking
  carry(P, H, ph) { const Y = this.F.Y, k = this.k; if (H === 'cane') { const c = cos(ph * TAU); this.hand(P, -1, -0.95 * k, Y.hip + 0.1 * k, 0.5 * k + c * 0.38, 0.6, -0.4, -0.7, -0.1 + c * 0.05); } else if (H === 'book' || H === 'paper') this.hand(P, -1, -0.5 * k, Y.waist + 0.25 * k, 0.55 * k, 0.8, -0.3, -0.5, 0.2, 0, 0); else if (H === 'flowers') this.hand(P, -1, -0.3 * k, Y.waist + 0.35 * k, 0.62 * k, 0.9, -0.4, -0.3, 0, 0, 0); else if (H === 'phone' || H === 'can' || H === 'camera') this.hand(P, -1, -0.42 * k, Y.waist + 0.3 * k, 0.6 * k, 0.8, -0.5, -0.4, 0, 0, 0); }
  sit(P, t, drop) {
    const k = this.k, h = this.F.hx, Y = this.F.Y; P.fill(0); this.set(P, 0, 0, -Y.hip - 0.0 + 0.24 * k, -0.05); this.set(P, 3, -0.12, 0, 0); this.set(P, 6, 0.12, 0, 0.02 * drift(t, 1)); this.set(P, 9, 0.12 + sin(t * 1.5) * 0.012, 0, 0); this.set(P, 12, -0.02, 0, 0); this.set(P, 15, -0.05 + drift(t, 2) * 0.05, drift(t, 3) * 0.25, 0);
    for (const s of [1, -1]) { this.foot(P, s, s * (h * 1.0 + 0.08), 1.55 * k, 0.12, -drop, 0); this.hand(P, s, s * 0.34 * k, Y.hip + 0.62 * k, 1.0 * k, 0.9, -0.3, -0.5, 0.5, 0, 0); }
  }
  // ---------- small habits. t: seconds; every one is a loop of a few held keys, uneven on purpose ----------
  idle(P, t) {
    const a = this.d.act, k = this.k, Y = this.F.Y, w = keys(t + this.seed, 17, [[0, 0.8], [5.2, 0.8], [6.4, -0.75], [12, -0.75], [13.1, 0.8]]); this.stand(P, w, t);
    const nod = drift(t, this.seed), turn = keys(t * 1.0 + this.seed * 3, 13, [[0, 0], [2.4, 0], [2.9, 0.5], [5.6, 0.45], [6.1, -0.15], [9.4, -0.2], [9.9, 0]]); P[O.head + 1] += turn * 0.7; P[O.neck + 1] += turn * 0.4; P[O.head] += nod * 0.03; const H = (...q) => this.hand(P, ...q);
    if (a === 'cook') { // wipes his hands on the towel, looks up, throws it over nothing, folds his arms
      const u = keys(t, 11, [[0, 0], [0.8, 1], [5.4, 1], [6.3, 0]]), r = sin(t * 7.2) * u; P[O.head] += 0.32 * u * (1 - keys(t, 11, [[0, 0], [3.2, 0], [3.6, 1], [4.6, 1], [5, 0]])); P[O.chest] += 0.08 * u;
      const A = [0.16 * k + r * 0.05, Y.waist + 0.28 * k + r * 0.09, 0.78 * k], C = [-0.12 * k - r * 0.05, Y.waist + 0.33 * k - r * 0.09, 0.8 * k], i = HL, j = HR; const hl = [0.62 * k, Y.hip + 0.45 * k, 0.32 * k], hr2 = [-0.8 * k, Y.hip + 0.12 * k, 0.12 * k];
      H(1, mix(hl[0], A[0], u), mix(hl[1], A[1], u), mix(hl[2], A[2], u), 0.95, -0.35, -0.6, 0.2 * u, 0.5 * u, 0.3 + r * 0.25); H(-1, mix(hr2[0], C[0], u), mix(hr2[1], C[1], u), mix(hr2[2], C[2], u), 0.8, -0.5, -0.5, 0.2 * u, 0.4 * u, 0.2 - r * 0.25); void i; void j;
    } else if (a === 'read') { // a page, a page, a look over the glasses
      const up = keys(t, 14, [[0, 0], [7.8, 0], [8.3, 1], [10.6, 1], [11.4, 0]]), pg = keys(t, 7, [[0, 0], [4.4, 0], [4.8, 1], [5.2, 0]]); P[O.head] += 0.38 - up * 0.42; P[O.neck] += 0.14 - up * 0.1; P[O.head + 1] = P[O.head + 1] * up + 0.05; P[O.neck + 1] *= up; P[O.chest] += 0.05;
      H(-1, -0.2 * k, Y.chest - 0.28 * k, 0.72 * k, 0.75, -0.7, -0.3, -0.35, -1.25, 0.2); H(1, mix(0.3, 0.06, pg) * k, Y.chest - 0.24 * k + pg * 0.1, 0.8 * k, 0.8, -0.7, -0.25, -0.2, 0.6, 0.1);
    } else if (a === 'cane') { // both hands on the stick, rocks back on his heels
      const r = keys(t, 9, [[0, 0], [3, 0], [3.8, 1], [5.2, 1], [6, 0]]); this.stand(P, w * 0.25, t); P[2] -= 0.05 * r; P[O.chest] -= 0.07 * r; P[O.head] += -0.05 * r + nod * 0.03; P[O.head + 1] += turn * 0.8; H(-1, -0.1 * k, Y.hip + 0.32 * k, 0.88 * k, 0.8, -0.5, -0.5, -0.5, 0.4, 0); H(1, 0.12 * k, Y.hip + 0.42 * k, 0.86 * k, 0.8, -0.5, -0.5, -0.5, 0.5, 0);
    } else if (a === 'pockets' || a === 'coffee') { // both hands away, weight in one hip, a yawn or a pull at the can
      this.pocket(P, 1); P[O.spine] += 0.05; P[O.chest] += 0.08; P[O.neck] += 0.08; P[O.head] -= 0.08; const y = keys(t, 12, [[0, 0], [6, 0], [6.9, 1], [8.4, 1], [9.2, 0]]);
      if (a === 'coffee') { H(-1, mix(-0.5, -0.12, y) * k, mix(Y.waist + 0.3 * k, Y.chin + 0.02, y), mix(0.62, 0.5, y) * k, 0.8, -0.6, -0.2, mix(0, -0.9, y), 0, 0); P[O.head] -= 0.22 * y; } else { this.pocket(P, -1); P[O.head] -= 0.12 * y; P[O.chest] -= 0.08 * y; }
    } else if (a === 'smoke') { // the hand comes up, stays, goes down again; the smoke is let go sideways
      const u = keys(t, 10, [[0, 0], [2.2, 0], [3.1, 1], [4.3, 1], [5.2, 0]]); this.pocket(P, 1); P[O.spine] += 0.03; P[O.chest] += 0.07; P[O.neck] += 0.07; H(-1, mix(-0.86, -0.12, u) * k, mix(Y.hip + 0.35 * k, Y.chin + 0.06, u), mix(0.3, 0.52, u) * k, 0.75, -0.75, -0.2, mix(0.3, -0.5, u), mix(0, 0.9, u), 0); const ex = keys(t, 10, [[0, 0], [5.3, 0], [5.8, 1], [7, 1], [7.8, 0]]); P[O.head + 1] += ex * 0.45; P[O.head] -= ex * 0.16; this.exhale = ex;
    } else if (a === 'phone') { P[O.head] += 0.36; P[O.neck] += 0.16; P[O.head + 1] *= 0.15; P[O.neck + 1] *= 0.15; H(-1, -0.18 * k, Y.chest - 0.1 * k, 0.72 * k, 0.65, -0.8, -0.1, -0.5, 0.2, 0.1); this.pocket(P, 1); const lk = keys(t, 15, [[0, 0], [9, 0], [9.5, 1], [11.5, 1], [12.2, 0]]); P[O.head] -= lk * 0.4; P[O.head + 1] += lk * 0.4;
    } else if (a === 'flowers') { // holds them up, breathes them in, puts one straight
      const u = keys(t, 12, [[0, 0], [2.6, 0], [3.6, 1], [5.6, 1], [6.6, 0]]), f = keys(t, 12, [[0, 0], [7.6, 0], [8.2, 1], [8.8, 0.7], [9.3, 1], [10, 0]]); H(-1, -0.12 * k, Y.waist + mix(0.42, 0.62, u) * k, mix(0.72, 0.58, u) * k, 0.8, -0.7, -0.2, mix(-0.2, -0.5, u), 0.2, 0); H(1, mix(0.2, 0.05, f) * k, Y.waist + mix(0.18, 1.0, f) * k, mix(0.66, 0.76, f) * k, 0.8, -0.7, -0.2, -0.2, 0.6, 0); P[O.head] += 0.1 + u * 0.24; P[O.neck] += u * 0.12; P[O.head + 2] += 0.1;
    } else if (a === 'runner') { // shakes out one leg, then pulls an arm across
      const u = keys(t, 9, [[0, 0], [0.6, 1], [3.6, 1], [4.3, 0]]), b = abs(sin(t * 4.4)) * (1 - u); P[1] -= 0.03 * b; H(1, mix(0.62, -0.25, u) * k, mix(Y.hip + 0.3 * k, Y.sh - 0.1 * k, u), mix(0.12, 0.62, u) * k, 0.8, mix(-0.4, 0.2, u), -0.5, 0, 0, 0); H(-1, mix(-0.62, 0.28, u) * k, mix(Y.hip + 0.34 * k, Y.sh - 0.02 * k, u), mix(0.12, 0.78, u) * k, 0.7, -0.8, 0, 0, 0, 0); P[O.chest + 1] -= 0.2 * u; P[O.head + 1] += 0.2 * u;
    } else if (a === 'folded') { // arms folded over the apron, a slow nod to somebody
      const n = keys(t, 8, [[0, 0], [5, 0], [5.3, 1], [5.7, 0.2], [6, 0.7], [6.5, 0]]); this.stand(P, w * 0.35, t); H(1, -0.42 * k, Y.chest - 0.24 * k, 0.78 * k, 1, -0.7, 0.1, 0, 0.9, 0.35); H(-1, 0.36 * k, Y.chest - 0.12 * k, 0.88 * k, 1, -0.7, 0.1, 0, 0.9, -0.2); P[O.head] += 0.06 + n * 0.2; P[O.head + 1] += turn * 0.6; P[O.chest] -= 0.04;
    } else if (a === 'child') { // hands behind the back, up on the toes, swings
      const u = abs(sin(t * 1.35)) ** 1.5, tw = sin(t * 1.35); this.stand(P, 0, t); P[1] += 0.0; for (const s of [1, -1]) { P[(s > 0 ? FL : FR) + 3] = -0.5 * u; H(s, s * 0.12, Y.waist - 0.02, -0.52, 1, -0.2, -0.6, 0, 0, 0); } P[O.chest + 1] += tw * 0.22; P[O.hips + 1] += tw * 0.08; P[O.head + 2] += tw * 0.1; P[O.head + 1] += turn * 0.5; P[O.head] -= 0.1; P[1] += 0.09 * u * k;
    } else if (a === 'watcher') { // the camera up, down, up on the toes to see further
      const u = keys(t, 10, [[0, 0], [2, 0], [2.7, 1], [5.2, 1], [6, 0]]); H(-1, mix(-0.3, -0.12, u) * k, mix(Y.chest - 0.3 * k, Y.chin + 0.3, u), mix(0.6, 0.62, u) * k, 1, -0.6, -0.2, mix(0, -1.5, u), 0.0, 0); H(1, mix(0.28, 0.2, u) * k, mix(Y.chest - 0.32 * k, Y.chin + 0.28, u), mix(0.62, 0.62, u) * k, 1, -0.6, -0.2, mix(-0.3, -1.4, u), 0, 0); P[O.head] -= 0.1;
    } else if (a === 'paper') { H(-1, -0.42 * k, Y.chest - 0.35 * k, 0.8 * k, 0.9, -0.6, -0.2, -0.2, 0.2, 0); H(1, 0.42 * k, Y.chest - 0.3 * k, 0.86 * k, 0.9, -0.6, -0.2, -0.2, 0.4, 0); P[O.head] += 0.3; P[O.head + 1] *= 0.2; P[O.neck] += 0.1;
    } else if (a === 'waiting') { H(-1, -0.72 * k, Y.hip + 0.16 * k, 0.12, 0.6, -0.3, -0.8); const u = keys(t, 12, [[0, 0], [4, 0], [4.8, 1], [6, 1], [6.8, 0]]); H(1, mix(0.4, 0.3, u) * k, mix(Y.waist + 0.1 * k, Y.chin + 0.35, u), mix(0.62, 0.36, u) * k, 0.9, -0.5, -0.3); P[O.head + 2] += 0.1 * u; }
    else if (a === 'hana') { // hands folded in front; now and then one goes to the small of the back
      const u = keys(t, 13, [[0, 0], [5.4, 0], [6.4, 1], [9, 1], [10.2, 0]]); this.stand(P, w * 0.4, t); H(1, mix(0.1, 0.42, u) * k, mix(Y.hip + 0.42 * k, Y.waist + 0.0 * k, u), mix(0.62, -0.42, u) * k, 1, mix(-0.4, 0, u), -0.6, 0.1, 0.4, 0.2); H(-1, -0.08 * k, Y.hip + 0.5 * k, 0.66 * k, 1, -0.4, -0.5, 0.1, 0.5, 0.2); P[O.chest] -= 0.12 * u; P[O.head] += 0.06; P[O.head + 1] += turn * 0.5; }
  }
  // back against a wall, one sole on it
  leanBack(P, t) { this.idle(P, t); const k = this.k; P[2] -= 0.2 * k; P[1] -= 0.09 * k; P[0] = 0; P[O.hips] = -0.1; P[O.spine] -= 0.06; P[O.neck] += 0.08; P[O.hips + 1] = P[O.hips + 2] = P[O.spine + 2] = 0; this.foot(P, 1, this.F.hx, 0.34 * k, 0.15); if (LIFT.has(this.d.act) && !this.d.apron && this.d.lower && this.d.lower.type === 'pants') this.foot(P, -1, -this.F.hx * 1.05, -0.42 * k, 0.1, 0.85 * k, -0.9); else this.foot(P, -1, -this.F.hx * 0.7, 0.5 * k, -0.1); }
  waveArm(P, t, w) { const k = this.k, Y = this.F.Y, s = this.d.hold ? 1 : -1, a = sin(t * 7.5), i = s > 0 ? HL : HR, v = [s * (0.95 + a * 0.17) * k, Y.chin + (0.42 + 0.04 * cos(t * 15)) * k, 0.38 * k, s * 0.9, -0.8, -0.2, -0.25, 0, -a * 0.35]; for (let q = 0; q < 9; q++) P[i + q] = mix(P[i + q], v[q], w); P[O.chest + 2] -= s * 0.05 * w; P[O.head + 2] += s * 0.06 * w; }

  // ---------- one step. q: what the street wants of this person ----------
  step(dt, q, H) { // H: one head in world units
    dt = min(dt, 0.1); this.t += dt; const t = this.t, k = this.k; let v = 0; if (this.px !== null && dt > 0) { v = hypot(q.x - this.px, q.z - this.pz) / dt / H; if (v > 14) v = 0; } this.px = q.x; this.pz = q.z; this.spd += (v - this.spd) * min(1, dt * 9);
    let dy = q.yaw - this.pyaw; dy = Math.atan2(sin(dy), cos(dy)); this.pyaw = q.yaw; this.vyaw += ((dt > 0 ? dy / dt : 0) - this.vyaw) * min(1, dt * 8);
    const ease = (a, on, r) => a + ((on ? 1 : 0) - a) * min(1, dt * r); this.wWalk = ease(this.wWalk, this.spd > 0.6, 9); this.wSit = ease(this.wSit, q.sit > 0.4, 6); this.wWave = ease(this.wWave, q.wave > 0.4, 7); this.wLean = ease(this.wLean, q.lean, 5);
    const run = clamp((this.spd - 6.2) / 4, 0, 1), g = this.d.gait || {}, L = max(0.6, (2.35 + this.spd * 0.36) * (g.stride || 1)) * k; this.ph += this.spd * dt / L;
    const P = this.p, Q = this.q; this.exhale = 0; this.idle(P, t); if (this.wLean > 0.01) { this.leanBack(Q, t); blend(P, P, Q, this.wLean); }
    if (this.wWalk > 0.01) { this.walk(Q, this.ph, L, run); blend(P, P, Q, this.wWalk); }
    if (this.wSit > 0.01) { this.sit(Q, t, (q.seat === undefined ? 0.5 : q.seat) / H); blend(P, P, Q, this.wSit); }
    if (this.wWave > 0.01) this.waveArm(P, t, this.wWave);
    if (q.up) { P[O.head] -= 0.42 * q.up; P[O.neck] -= 0.2 * q.up; P[O.chest] -= 0.06 * q.up; }
    if (q.face !== undefined) { this.look[0] += (clamp(q.face, -1.15, 1.15) - this.look[0]) * min(1, dt * 5); const f = this.look[0]; P[O.head + 1] = P[O.head + 1] * 0.25 + f * 0.6; P[O.neck + 1] = f * 0.3; P[O.chest + 1] += f * 0.14; } else this.look[0] *= 1 - min(1, dt * 4);
    if (q.hop > 0) { P[1] -= 0.0; const u = q.hop; this.arm(P, 1, 2.6 * u, 0.4, 0.35); this.arm(P, -1, 2.6 * u, 0.4, 0.35); }
    this.solve(P);
    // cloth and hair: drawn on twos, a beat behind the body
    this.held += dt; if (this.held >= 1 / 12) { const h = min(0.12, this.held); this.held = 0; const C = this.cl, vel = this.spd / 6, lag = (p, vv, goal, kk, c) => { for (let i = 0; i < 3; i++) { C[vv] += ((goal - C[p]) * kk - C[vv] * c) * h / 3; C[p] += C[vv] * h / 3; } }; const wind = sin(t * 1.9 + this.seed) * 0.03 + sin(t * 3.1) * 0.02; lag('f', 'vf', this.legF - vel * 0.1 + wind, 90, 11); lag('b', 'vb', this.legB + vel * 0.32 + wind, 70, 9); lag('h', 'vh', min(0.34, vel * 0.32) + wind * 1.5 + abs(this.vyaw) * 0.05, 60, 7); lag('hz', 'vhz', clamp(-this.vyaw * 0.14, -0.6, 0.6) + sin(this.ph * TAU) * 0.14 * this.wWalk, 60, 7); }
    this.pack();
  }
  // ---- matrices ----
  R(b, R, parent) { const o = this.rot, i = b * 9; if (parent < 0) { for (let q = 0; q < 9; q++) o[i + q] = R[q]; return; } const p = parent * 9; for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) o[i + r * 3 + c] = o[p + r * 3] * R[c] + o[p + r * 3 + 1] * R[3 + c] + o[p + r * 3 + 2] * R[6 + c]; }
  at(b, from, out) { const J = this.J, p = from * 9, o = this.rot, d0 = J[b][0] - J[from][0], d1 = J[b][1] - J[from][1], d2 = J[b][2] - J[from][2]; for (let r = 0; r < 3; r++) out[b * 3 + r] = this.pos[from * 3 + r] + o[p + r * 3] * d0 + o[p + r * 3 + 1] * d1 + o[p + r * 3 + 2] * d2; }
  solve(P) {
    const J = this.J, pos = this.pos, rot = this.rot; let R = trunkR(P[3], P[4], P[5]);
    pos[0] = J[0][0] + P[0]; pos[1] = J[0][1] + P[1]; pos[2] = J[0][2] + P[2]; this.R(0, R, -1);
    // the ankles first, from how each foot stands; then the hips come down until both legs reach
    const A = {}; for (const [s, i, L] of [[1, FL, 'L'], [-1, FR, 'R']]) { const an = J[B['foot' + L]], ball = J[B['toe' + L]], pi = P[i + 3], yaw = s * P[i + 4], pv = pi < 0 ? [0, 0, ball[2]] : [0, 0, an[2] - 0.22 * this.k], y = an[1], z = an[2] - pv[2], c = cos(-pi), sn = sin(-pi); const ay = y * c - z * sn, az = pv[2] + y * sn + z * c; const zz = az - an[2]; A[L] = [P[i] + sin(yaw) * zz, P[i + 1] + ay, P[i + 2] + cos(yaw) * zz + an[2], pi, yaw, P[i + 1]]; }
    for (let n = 0; n < 2; n++) for (const L of ['L', 'R']) { const T = B['thigh' + L]; this.at(T, 0, pos); const a = A[L], h = hypot(a[0] - pos[T * 3], a[2] - pos[T * 3 + 2]), reach = this.leg * 0.996, top = a[1] + sqrt(max(0.01, reach * reach - h * h)); if (pos[T * 3 + 1] > top) pos[1] -= pos[T * 3 + 1] - top; }
    let mx = -9, mn = 9; for (const [s, L] of [[1, 'L'], [-1, 'R']]) { const T = B['thigh' + L], S = B['shin' + L], F = B['foot' + L], a = A[L]; this.at(T, 0, pos); this.two(T, S, F, a, [sin(a[4]) * 0.35 + s * 0.05, 0, 1], this.Lt, this.Ls, -1); pos[F * 3] = a[0]; pos[F * 3 + 1] = a[1]; pos[F * 3 + 2] = a[2]; R = mulYX(a[4], -a[3]); this.R(F, R, -1); const E = B['toe' + L]; this.at(E, F, pos); R = mulYX(a[4], a[5] < 0.05 * this.k && a[3] < 0 ? 0 : -a[3] * 0.6); this.R(E, R, -1); const o = rot[T * 9 + 7], fw = Math.asin(clamp(-o, -1, 1)); mx = max(mx, fw); mn = min(mn, fw); }
    this.legF = max(0, mx) * 0.95; this.legB = max(0, -mn) * 0.9;
    for (const [b, i] of [[1, 6], [2, 9], [3, 12], [4, 15]]) { this.at(b, PARENT[b], pos); this.R(b, trunkR(P[i], P[i + 1], P[i + 2]), PARENT[b]); }
    // a hand down in a pocket folds up small, or its fingers come out through the cloth
    { const Y = this.F.Y, k = this.k, bx = this.d.build.hip + 0.1; this.fist = [1, -1].map((s) => { const i = s > 0 ? HL : HR; return 1 - 0.68 * (1 - sm(0.07 * k, 0.22 * k, hypot(P[i] - s * bx, P[i + 1] - Y.hip - 0.06 * k, P[i + 2] - 0.24))); }); }
    // hands: their place is given on the resting chest and carried along with it
    for (const [s, i, L] of [[1, HL, 'L'], [-1, HR, 'R']]) {
      const U = B['arm' + L], F = B['fore' + L], H = B['hand' + L]; this.at(U, 2, pos); const c = 18, d = [P[i] - J[2][0], P[i + 1] - J[2][1], P[i + 2] - J[2][2]], T = [0, 1, 2].map((r) => pos[6 + r] + rot[c + r * 3] * d[0] + rot[c + r * 3 + 1] * d[1] + rot[c + r * 3 + 2] * d[2]), pl = [0, 1, 2].map((r) => rot[c + r * 3] * P[i + 3] + rot[c + r * 3 + 1] * P[i + 4] + rot[c + r * 3 + 2] * P[i + 5]);
      this.two(U, F, H, T, pl, this.Lu, this.Lf, 1); this.at(H, F, pos); this.R(H, limbR(-P[i + 6], -s * P[i + 7], s * P[i + 8]), F);
    }
    this.at(B.prop, B.handR, pos); if (this.d.hold === 'cane') { const c = max(0.01, pos[B.prop * 3 + 1]); void c; this.R(B.prop, trunkR(0.05, 0, 0), -1); } else if (this.d.hold === 'cig' || this.d.hold === 'towel') this.R(B.prop, IDENT, B.handR); else if (this.d.hold === 'bag') this.R(B.prop, IDENT, -1); else { const y = P[HR + 6]; this.R(B.prop, trunkR(this.d.hold === 'phone' || this.d.hold === 'book' || this.d.hold === 'paper' ? -0.45 : -y * 0.4, this.d.hold === 'book' ? 1.35 : 0, 0), 2); }
  }
  // two bones from the root to a target. The bend goes toward the pole. sgn 1: an elbow, -1: a knee
  two(a, b, c, T, pole, la, lb, sgn) {
    const p = this.pos, ax = p[a * 3], ay = p[a * 3 + 1], az = p[a * 3 + 2]; let dx = T[0] - ax, dy = T[1] - ay, dz = T[2] - az, d = hypot(dx, dy, dz) || 1e-4; const D = clamp(d, abs(la - lb) + 0.02, la + lb - 0.004); dx /= d; dy /= d; dz /= d;
    const u = (la * la - lb * lb + D * D) / (2 * D), h = sqrt(max(0, la * la - u * u)); let q = pole[0] * dx + pole[1] * dy + pole[2] * dz, nx = pole[0] - dx * q, ny = pole[1] - dy * q, nz = pole[2] - dz * q; const nl = hypot(nx, ny, nz) || 1; nx /= nl; ny /= nl; nz /= nl;
    const ex = ax + dx * u + nx * h, ey = ay + dy * u + ny * h, ez = az + dz * u + nz * h, tx = ax + dx * D, ty = ay + dy * D, tz = az + dz * D; p[b * 3] = ex; p[b * 3 + 1] = ey; p[b * 3 + 2] = ez;
    // the hinge: across the plane of the bend. An elbow opens ahead (pole behind it), a knee behind
    const hx = -sgn * (ny * dz - nz * dy), hy = -sgn * (nz * dx - nx * dz), hz = -sgn * (nx * dy - ny * dx);
    this.aim(a, ax - ex, ay - ey, az - ez, la, hx, hy, hz); this.aim(b, ex - tx, ey - ty, ez - tz, lb, hx, hy, hz);
  }
  aim(b, yx, yy, yz, l, xx, xy, xz) { yx /= l; yy /= l; yz /= l; const n = hypot(yx, yy, yz) || 1; yx /= n; yy /= n; yz /= n; const q = xx * yx + xy * yy + xz * yz; xx -= yx * q; xy -= yy * q; xz -= yz * q; const m = hypot(xx, xy, xz) || 1; xx /= m; xy /= m; xz /= m; const zx = xy * yz - xz * yy, zy = xz * yx - xx * yz, zz = xx * yy - xy * yx, o = this.rot, i = b * 9; o[i] = xx; o[i + 1] = yx; o[i + 2] = zx; o[i + 3] = xy; o[i + 4] = yy; o[i + 5] = zy; o[i + 6] = xz; o[i + 7] = yz; o[i + 8] = zz; }
  pack() {
    const C = this.cl, pos = this.pos, J = this.J, o = this.rot, m = this.m; for (const [b, x, z] of [[B.hairA, C.h, C.hz], [B.hairB, C.h * 0.7, C.hz * 0.8], [B.clothF, -C.f, 0], [B.clothB, C.b, C.hz * 0.2]]) { this.at(b, PARENT[b], pos); this.R(b, trunkR(x, 0, z), PARENT[b]); }
    for (let b = 0; b < NB; b++) { const i = b * 9, j = J[b], z = this.fist && (b === B.handL ? this.fist[0] : b === B.handR ? this.fist[1] : 1) || 1; for (let r = 0; r < 3; r++) { const a0 = o[i + r * 3] * z, a1 = o[i + r * 3 + 1] * z, a2 = o[i + r * 3 + 2] * z; m[b * 12 + r * 4] = a0; m[b * 12 + r * 4 + 1] = a1; m[b * 12 + r * 4 + 2] = a2; m[b * 12 + r * 4 + 3] = pos[b * 3 + r] - (a0 * j[0] + a1 * j[1] + a2 * j[2]); } }
  }
}
const IDENT = [1, 0, 0, 0, 1, 0, 0, 0, 1];
// nod x, turn y, lean z (to the person's own left): Ry Rx Rz, rows
function trunkR(x, y, z) { z = -z; const cx = cos(x), sx = sin(x), cy = cos(y), sy = sin(y), cz = cos(z), sz = sin(z); return [cy * cz + sy * sx * sz, -cy * sz + sy * sx * cz, sy * cx, cx * sz, cx * cz, -sx, -sy * cz + cy * sx * sz, sy * sz + cy * sx * cz, cy * cx]; }
function mulYX(y, x) { return trunkR(x, y, 0); }
function limbR(x, y, z) { const cx = cos(x), sx = sin(x), cy = cos(y), sy = sin(y), cz = cos(z), sz = sin(z); // Rx Rz Ry
  return [cz * cy, -sz, cz * sy, cx * sz * cy + sx * sy, cx * cz, cx * sz * sy - sx * cy, sx * sz * cy - cx * sy, sx * cz, sx * sz * sy + cx * cy]; }
