// REDLINE metal: what happens when two things touch, and when one of them is a wall. Pure maths, no allocation per call.
// Everybody uses this: you, the other drivers, the traffic, the police and whatever stands in the shortcuts.
//
// A body is a box on the road: s along it, x across it, h = which way it points (0 = along the road, + = to the right), hl and hw = half its
// length and width, vs and vx = its speed along and across, r = how fast it turns, m = its mass, k = how hard it is to turn (m², 0 = it cannot be
// turned: a bike is thrown off its lean instead). m = Infinity is something that does not move.
import { lookup, paths, wrap, WALL } from './track/circuit.js';
import { setTravel, nudge } from './physics.js';

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), abs = Math.abs;
export const box = () => ({ s: 0, x: 0, h: 0, hl: 2.2, hw: 0.95, vs: 0, vx: 0, r: 0, m: 1, k: 3 });
/** how hard a body of this size is to turn. More than a plain box, because its tyres hold on to the road while it is being hit */
export const turning = (l, w) => ((l * l + w * w) / 12) * 1.7;

const AX = new Float64Array(8), N = { depth: 0, ns: 0, nx: 0, cs: 0, cx: 0 };
/** do two boxes overlap? The shallowest way out (from a to b), and roughly where they touch, counted from a. null = clear of each other */
export function overlap(a, b) {
  const ds = b.s - a.s, dx = b.x - a.x, ra = a.hl + a.hw, rb = b.hl + b.hw; if (abs(ds) > ra + rb || abs(dx) > ra + rb) return null;
  const ca = Math.cos(a.h), sa = Math.sin(a.h), cb = Math.cos(b.h), sb = Math.sin(b.h);
  AX[0] = ca; AX[1] = sa; AX[2] = -sa; AX[3] = ca; AX[4] = cb; AX[5] = sb; AX[6] = -sb; AX[7] = cb;
  let best = 1e9;
  for (let i = 0; i < 8; i += 2) {
    const ax = AX[i], ay = AX[i + 1], d = ds * ax + dx * ay;
    const q = a.hl * abs(ca * ax + sa * ay) + a.hw * abs(ca * ay - sa * ax) + b.hl * abs(cb * ax + sb * ay) + b.hw * abs(cb * ay - sb * ax) - abs(d);
    if (q <= 0) return null;
    if (q < best - 1e-9) { best = q; const g = d < 0 ? -1 : 1; N.ns = ax * g; N.nx = ay * g; }
  }
  N.depth = best;
  // where: the corners of each that are inside the other, or failing that halfway between
  let n = 0, ps = 0, px = 0;
  for (let i = 0; i < 4; i++) {
    const u = i & 1 ? 1 : -1, v = i & 2 ? 1 : -1;
    let s = u * a.hl * ca - v * a.hw * sa, x = u * a.hl * sa + v * a.hw * ca, p = s - ds, q = x - dx;
    if (abs(p * cb + q * sb) <= b.hl + 0.02 && abs(q * cb - p * sb) <= b.hw + 0.02) { ps += s; px += x; n++; }
    s = ds + u * b.hl * cb - v * b.hw * sb; x = dx + u * b.hl * sb + v * b.hw * cb;
    if (abs(s * ca + x * sa) <= a.hl + 0.02 && abs(x * ca - s * sa) <= a.hw + 0.02) { ps += s; px += x; n++; }
  }
  if (n) { N.cs = ps / n; N.cx = px / n; } else { const t = a.hl / (a.hl + b.hl); N.cs = ds * t; N.cx = dx * t; }
  return N;
}

/**
 * Two bodies meet. Momentum is shared by weight, whoever is lighter goes further, a knock at one end turns that end, and a little of it bounces.
 * They are moved apart, and their vs, vx and r are changed. Returns how fast they closed (0 = only touching, null = they do not touch at all);
 * what is left in N: the way out, and on = how squarely it was along the road
 */
export function strike(a, b, e = 0.18, mu = 0.2, along = false) {
  const c = overlap(a, b); if (!c) return null;
  if (along) { c.depth /= Math.max(0.2, abs(c.ns)); c.ns = Math.sign(b.s - a.s) || 1; c.nx = 0; }
  const ia = a.m === Infinity ? 0 : 1 / a.m, ib = b.m === Infinity ? 0 : 1 / b.m, w = c.depth / (ia + ib), { ns, nx } = c;
  a.s -= ns * w * ia; a.x -= nx * w * ia; b.s += ns * w * ib; b.x += nx * w * ib;
  const bs = c.cs - (b.s - a.s), bx = c.cx - (b.x - a.x), ka = a.k ? ia / a.k : 0, kb = b.k ? ib / b.k : 0;
  const vs = a.vs - a.r * c.cx - b.vs + b.r * bx, vx = a.vx + a.r * c.cs - b.vx - b.r * bs, rel = vs * ns + vx * nx;
  if (rel <= 0) return 0;
  const na = c.cs * nx - c.cx * ns, nb = bs * nx - bx * ns, j = ((1 + e) * rel) / (ia + ib + na * na * ka + nb * nb * kb);
  // metal drags along metal
  const ts = -nx, tx = ns, slip = vs * ts + vx * tx, ta = c.cs * tx - c.cx * ts, tb = bs * tx - bx * ts, f = clamp(slip / (ia + ib + ta * ta * ka + tb * tb * kb), -mu * j, mu * j);
  a.vs -= (ns * j + ts * f) * ia; a.vx -= (nx * j + tx * f) * ia; a.r -= (na * j + ta * f) * ka;
  b.vs += (ns * j + ts * f) * ib; b.vx += (nx * j + tx * f) * ib; b.r += (nb * j + tb * f) * kb;
  return rel;
}
export const way = N;
/** which way somebody else's car is standing on the road: 0 = along it. u.head is a police car's; the others say it in parts */
export const heading = (o) => o.head ?? (o.kind === 'rival' ? Math.atan2(o.vx, o.dir < 0 ? Math.min(-8, o.V) : Math.max(8, o.V)) + (o.beta || 0) : o.dir < 0 ? Math.PI : 0) + (o.yaw || 0);
/** how much of the road's width, and of its length, it takes up standing like that */
export const across = (o) => (o.head != null ? o.w : o.w * abs(Math.cos(o.yaw || 0)) + o.l * abs(Math.sin(o.yaw || 0)));
export const along = (o) => (o.head != null ? o.l : o.l * abs(Math.cos(o.yaw || 0)) + o.w * abs(Math.sin(o.yaw || 0)));
/** a box for anybody else, and what the knock did to them. pi = the road they are on */
export function boxOf(o, b) { b.s = o.pi ? o.bs : o.d; b.x = o.x; b.h = heading(o); b.hl = (o.Ln || o.l) / 2; b.hw = (o.W || o.w) / 2; b.vs = o.V; b.vx = o.vx || 0; b.r = o.yawR || 0; b.m = o.mass || 1; b.k = turning(b.hl * 2, b.hw * 2); return b; }
export function boxBack(o, b, s0) { const q = b.s - s0; o.d += q; if (o.pi) o.bs += q; o.x = b.x; o.V = b.vs; o.vx = b.vx; o.yawR = clamp(b.r, -4, 4); }
/** the fastest you may be going, g metres short of something that does v, to be down to its speed when you get there */
export const behind = (v, g, brake) => Math.sqrt(Math.max(0, v) ** 2 + 2 * brake * Math.max(0, g));

// ------------------------------------------------------------------ walls
/** how fast an edge moves across per metre of road, between two points either side of s. Where a road opens or ends there is no wall to measure */
export function edgeSlope(pi, s, side, grass = true) {
  const p = paths[pi], at = pi ? s : wrap(s), one = (q) => { const z = pi ? clamp(q, 0, p.L) : wrap(q); return lookup(p, side > 0 ? p.WR : p.WL, z) + (grass && p.GL ? lookup(p, side > 0 ? p.GR : p.GL, z) : 0); };
  const d = (one(at + 2) - one(at - 2)) / 4;
  return abs(d) > 0.6 ? 0 : d;
}
/**
 * A body B (yours or a police car's) against the rail on one side (+1 right). slope = how fast that rail runs away from the road's middle.
 * The part of its speed that goes into the rail is gone, a third of that again is rubbed off along it, and the end that touched is pushed
 * away. The rail never steers: it cannot point the car down the road for you. Returns the speed it went in with
 */
export function rail(B, side, slope, dt) {
  const t = Math.atan(slope) * side, ct = Math.cos(t), st = Math.sin(t), vs = B.V * Math.cos(B.phi), vx = B.V * Math.sin(B.phi);
  const into = (vx * ct - vs * st) * side, bike = !!B.car.bike; let along = vs * ct + vx * st;
  if (into > 0) {
    const sev = clamp(into / 20, 0, 1), head = B.phi + B.beta - t, nose = Math.sin(head) * side, fwd = Math.cos(head);
    const off = into > 0.8 ? Math.min(5, into * (0.12 + 0.1 * sev)) : 0;
    along -= Math.sign(along) * Math.min(abs(along), RUB * (into + off));
    if (bike) along *= 1 - (into > 4 ? Math.min(0.32, 0.26 + (into - 4) * 0.01) : clamp((into - 0.8) * 0.07, 0, 0.22)); // two wheels: it stays up, but only just
    const s = along * ct - (-off * side) * st, x = along * st + (-off * side) * ct;
    setTravel(B, s, x);
    if (bike) B.wob = Math.max(B.wob, Math.min(1.1, 0.25 + into * 0.14));
    if (into > 1.6) {
      // whichever corner touched is pushed off the rail: the nose swings out, or a tail that was hanging out is tapped straight. Square on, neither
      if (bike) { B.lean -= 0.3 * side * sev; nudge(B, -side * Math.min(3, into * 0.35)); B.r *= 0.3; }
      else { B.r *= 0.5; nudge(B, (nose > 0 ? -1 : 0.6) * side * Math.min(1.1, into * 0.09) * clamp(fwd * 1.6, 0.1, 1)); }
      B.lat *= 0.2;
    }
  }
  B.touch = 0.1; // still on it: scrape() carries on until it lets go
  return Math.max(0, into);
}
/** along a rail, one step of it. A brush is cheap. Leaning on it is not: after half a second the metal folds on to the tyre, and flat out against a wall you are down to a crawl */
export function scrape(B, dt) {
  if (!(B.touch > 0)) { B.rub = Math.max(0, B.rub - 0.6 * dt); return; }
  B.touch -= dt; B.rub = Math.min(LEAN[0] + LEAN[1], B.rub + dt);
  const drag = (SCRAPE[0] + SCRAPE[1] * abs(B.V)) * (B.car.bike ? 3.5 : 1) * (1 + LEAN[2] * clamp((B.rub - LEAN[0]) / LEAN[1], 0, 1));
  if (B.V > 6) B.V = Math.max(6, B.V - drag * dt); else if (B.V < -2) B.V = Math.min(-2, B.V + SCRAPE[0] * dt);
}
// rub = share of the speed into a rail that is lost along it · scrape = m/s² lost while touching it, and how much more of that per m/s · lean = s before it starts to bite, s until it bites hardest, how much harder
export const RUB = 0.34, SCRAPE = [4, 0.15], LEAN = [0.5, 1.2, 2];
export { WALL };
