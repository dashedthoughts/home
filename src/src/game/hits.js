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
/** how hard a body of this size is to turn. A little more than a plain box: the heavy things are at its two ends */
export const turning = (l, w) => ((l * l + w * w) / 12) * 1.25;

// what the metal does. grab = how hard two skins drag on each other. A knock at walking pace springs back a little; the harder it is the more of it goes into bent metal
export const GRAB = { car: 0.34, stone: 0.5, rail: 0.4 };
export const spring = (rel) => 0.32 / (1 + rel / 2.2);
/** the wall you touch: a finger in front of the line it is laid along, where its face stands at the height of a door. bumper = how far a car's skin reaches past its figures */
export const FACE = WALL - 0.05, BUMPER = [0.12, 0];
const CRUSH = 0.11; // metres of bodywork that take part in a touch: two flat faces meet along their length, a corner meets with a corner

/** what the last meeting was like. n = the way out, from a to b. c, b = where they touch, counted from the middle of a and of b. j = the knock, u = how fast they closed, slip = how fast they rub */
const N = { depth: 0, ns: 0, nx: 0, cs: 0, cx: 0, bs: 0, bx: 0, j: 0, u: 0, slip: 0 };
const AX = new Float64Array(8), E = { p: 0, t0: 0, t1: 0, lean: 0 };
/** the side of a box that faces (ns, nx): how far it reaches, and from where to where along it the skin is within a crush of touching */
function skin(h, hl, hw, ns, nx) {
  const c = Math.cos(h), s = Math.sin(h), al = c * ns + s * nx, sd = c * nx - s * ns, L = al < 0 ? -hl : hl, W = sd < 0 ? -hw : hw, long = abs(al) * hl > abs(sd) * hw ? false : true;
  const drop = long ? 2 * hl * abs(al) : 2 * hw * abs(sd), f = drop > CRUSH ? CRUSH / drop : 1;
  const ta = c * nx * -1 + s * ns, tb = s * nx + c * ns; // the box's own two axes, measured along the touching line (-nx, ns)
  E.lean = Math.min(1, drop / CRUSH); E.p = L * al + W * sd; E.t0 = L * ta + W * tb; E.t1 = E.t0 - 2 * f * (long ? L * ta : W * tb); return E;
}
/**
 * Do two boxes touch, or did they at any moment of the last dt seconds? null = clear of each other. The way out is the face that was met first,
 * so at any speed you come to a stop at the side you ran into, and never inside or beyond it
 */
export function overlap(a, b, dt = 0) {
  const ds = b.s - a.s, dx = b.x - a.x, ws = (b.vs - a.vs) * dt, wx = (b.vx - a.vx) * dt, ra = a.hl + a.hw + b.hl + b.hw; if (abs(ds) > ra + abs(ws) || abs(dx) > ra + abs(wx)) return null;
  const ca = Math.cos(a.h), sa = Math.sin(a.h), cb = Math.cos(b.h), sb = Math.sin(b.h);
  AX[0] = ca; AX[1] = sa; AX[2] = -sa; AX[3] = ca; AX[4] = cb; AX[5] = sb; AX[6] = -sb; AX[7] = cb;
  let first = -1e9, last = 1;
  for (let i = 0; i < 8; i += 2) {
    const ax = AX[i], ay = AX[i + 1], p1 = ds * ax + dx * ay, p0 = p1 - ws * ax - wx * ay;
    const R = a.hl * abs(ca * ax + sa * ay) + a.hw * abs(ca * ay - sa * ax) + b.hl * abs(cb * ax + sb * ay) + b.hw * abs(cb * ay - sb * ax);
    const g = p0 < 0 ? -1 : 1, v = p1 - p0; let t = abs(p0) - R; // below nought: already that deep on this axis; else when in the step it was met, 0..1
    if (t >= 0) { if (g * v >= 0) return null; t = t / abs(v); if (t > 1) return null; }
    if (v) last = Math.min(last, ((v > 0 ? R : -R) - p0) / v);
    if (t > first + 1e-9) { first = t; N.ns = ax * g; N.nx = ay * g; N.depth = R - g * p1; }
  }
  if (first > last || N.depth <= 0) return null;
  // where: the stretch along which both skins are near enough to be pressed together
  const k = 1 - clamp(first, 0, 1), qs = ds - (first > 0 ? ws * k : 0), qx = dx - (first > 0 ? wx * k : 0), { ns, nx } = N, A = skin(a.h, a.hl, a.hw, ns, nx), p = A.p, a0 = Math.min(A.t0, A.t1), a1 = Math.max(A.t0, A.t1);
  const B = skin(b.h, b.hl, b.hw, -ns, -nx), d = -nx * qs + ns * qx, b0 = d - Math.max(B.t0, B.t1), b1 = d - Math.min(B.t0, B.t1), t = (Math.max(a0, b0) + Math.min(a1, b1)) / 2;
  N.cs = ns * p - nx * t; N.cx = nx * p + ns * t; N.bs = -ns * B.p - nx * (t - d); N.bx = -nx * B.p + ns * (t - d);
  return N;
}

/**
 * The knock itself, for a against b at the spot in N (b may be null: a wall). Weight, how each is hard to turn, where it was struck, how much springs
 * back and how much the skins drag are all in one sum, and what comes out never holds more energy than what went in. Returns how fast they closed
 */
function knock(a, b, mu, firm = 1) {
  const { ns, nx } = N, ts = -nx, tx = ns, ia = a.m === Infinity ? 0 : 1 / a.m, ib = !b || b.m === Infinity ? 0 : 1 / b.m, ka = a.k ? ia / a.k : 0, kb = b && b.k ? ib / b.k : 0;
  const cs = N.cs * firm, cx = N.cx * firm, bs = N.bs * firm, bx = N.bx * firm;
  const vs = a.vs - a.r * cx - (b ? b.vs - b.r * bx : 0), vx = a.vx + a.r * cs - (b ? b.vx + b.r * bs : 0), un = vs * ns + vx * nx, ut = vs * ts + vx * tx;
  N.u = Math.max(0, un); N.slip = ut; N.j = 0; if (un <= 0) return 0;
  const na = cs * nx - cx * ns, nb = bs * nx - bx * ns, ta = cs * tx - cx * ts, tb = bs * tx - bx * ts;
  const Kn = ia + ib + na * na * ka + nb * nb * kb, Kt = ia + ib + ta * ta * ka + tb * tb * kb, K = na * ta * ka + nb * tb * kb, want = (1 + spring(un)) * un;
  if (b) mu /= 1 + un / 14; // hard enough, and the panels tear past each other instead of hooking up
  else if (na * ta * ut < 0 && mu * abs(ta) > abs(na)) mu = abs(na / ta); // the corner that ploughs along a wall folds before it can drag the nose any deeper in
  const det = Kn * Kt - K * K; let j = (want * Kt - ut * K) / det, f = (ut * Kn - want * K) / det; // enough to stop them sliding on each other
  if (!(j > 0) || abs(f) > mu * j) { const g = Math.sign(ut) || 1; j = want / Math.max(Kn * 0.25, Kn + g * mu * K); f = g * mu * j; } // more than the skins can hold: they slide
  const work = j * un + f * ut, cost = 0.5 * (j * j * Kn + 2 * j * f * K + f * f * Kt); if (cost > work) { const q = work > 0 ? work / cost : 0; j *= q; f *= q; }
  const js = ns * j + ts * f, jx = nx * j + tx * f; N.j = Math.hypot(js, jx);
  a.vs -= js * ia; a.vx -= jx * ia; a.r -= (na * j + ta * f) * ka;
  if (b) { b.vs += js * ib; b.vx += jx * ib; b.r += (nb * j + tb * f) * kb; }
  return un;
}

/**
 * Two bodies meet, now or during the last dt seconds. They are moved apart by weight (somebody with a wall at their back, pin = the side it is on,
 * gives no ground) and the knock is shared out. Returns how fast they closed (0 = only touching, null = they do not touch at all); the rest is in way.
 * along: there is no room beside it, so out is back the way you came
 */
export function strike(a, b, dt = 0, mu = GRAB.car, along = false) {
  const c = overlap(a, b, dt); if (!c) return null;
  if (along && abs(c.nx) > 0.3) { const reach = (o) => o.hl * abs(Math.cos(o.h)) + o.hw * abs(Math.sin(o.h)); c.ns = Math.sign(b.s - a.s) || 1; c.nx = 0; c.depth = Math.max(0, reach(a) + reach(b) - abs(b.s - a.s)); }
  let ia = a.m === Infinity || (a.pin && a.pin * c.nx < -0.25) ? 0 : 1 / a.m, ib = b.m === Infinity || (b.pin && b.pin * c.nx > 0.25) ? 0 : 1 / b.m;
  if (!ia && !ib) { const g = Math.sign(b.s - a.s) || 1, w = Math.min(0.12, c.depth); if (a.m !== Infinity) a.s -= g * w; if (b.m !== Infinity) b.s += g * w; } // both against a wall: one of them has to go ahead of the other
  else { const w = (c.depth + 1e-4) / (ia + ib); a.s -= c.ns * w * ia; a.x -= c.nx * w * ia; b.s += c.ns * w * ib; b.x += c.nx * w * ib; }
  if (jam.on) { const g = Math.sign(b.s - a.s) || 1, w = Math.min(jam.far, c.depth); if (a.m !== Infinity) a.s -= g * w; if (b.m !== Infinity) b.s += g * w; }
  return knock(a, b, mu);
}
/** wedged across a narrow road and going round in circles: from now on they also give way along it (sim.js, untangle) */
export const jam = { on: false, far: 0.15 }; // far = how much of it at a time: more, once a few hand widths have not been enough
/**
 * A body against the wall on one side (+1 right). lim = metres from the middle of the road to its face, slope = how fast it runs away from the
 * middle. Any corner of it may touch, and that corner is what gets pushed: the nose is thrown off the wall, the tail comes round and slaps it, and
 * what is left slides along. A touch at walking pace takes no hold of a corner, so you can always steer away. null = clear of it
 */
export function wall(b, side, lim, slope = 0, mu = GRAB.stone) {
  const t = Math.atan(slope), ns = -Math.sin(t) , nx = side * Math.cos(t), A = skin(b.h, b.hl, b.hw, ns, nx), depth = A.p - (side * lim - b.x) * nx; if (depth <= 0) return null;
  const q = A.t0 + (A.t1 - A.t0) * (0.5 - 0.2 * A.lean); /* the corner that is deepest carries the most of it */ N.ns = ns; N.nx = nx; N.depth = depth; N.cs = ns * A.p - nx * q; N.cx = nx * A.p + ns * q; b.x -= (depth / nx); b.pin = side;
  const un = (b.vs - b.r * N.cx) * ns + (b.vx + b.r * N.cs) * nx; const r0 = b.r, u = knock(b, null, mu, N.cs * b.vs > 0 ? 1 : un < 0.5 ? 0 : clamp((un - 0.5) / 1.5, 0, 1)), out = -side * Math.sign(N.cs), into = side * Math.sin(b.h) * Math.cos(b.h); // out = the turn that takes this corner off the wall
  if (!b.k) return u;
  if (b.r * out < 0 && r0 * out < 0) b.r = Math.max(0, r0 * out) * out; // whatever leans on a wall is held by it: it never turns further in
  if (u > 3 && into * Math.sign(b.vs) > 0.12) { const w = Math.min(0.9 + 0.035 * u, 0.4 * u / Math.sqrt(b.k), 2.6) * clamp((into - 0.12) * 5, 0, 1); if (b.r * out < w) b.r = out * w; } // steep: the nose springs off what it folded on, with a small part of what the knock swallowed
  if (u > 6) b.r = clamp(b.r, -3, 3); return u;
}
export const way = N;
/**
 * Two wheels against something that runs along beside them, a barrier for one. No angle up to RUB.easy stops a bike: it is turned along the thing, a little away from it so that it does not meet it
 * again at once, and pays by the angle, a few hundredths of its speed for a brush and an eighth for thirty degrees. From there on it is more and more a wall, and square on it is a stop.
 * b is as it was when it touched (vs, vx before the knock), the way out is in N. What it does now is written into b. Returns the angle, radians, or -1 if it was on its way out already
 */
const RUBS = { easy: 0.54, hard: 0.87, away: 0.055, cost: [0.015, 0.215], least: 0.6 }; // radians: up to here a scrape, from here on a crash, and how far away from it you leave · share of the speed, and that much more for every radian · m/s into it: less is leaning on it, and free
export { RUBS as RUB };
export function glance(b, vs, vx, RUB = RUBS) { // RUB: another price for the race of light (light.js, RIDE.rub)
  const { ns, nx } = N, V = Math.hypot(vs, vx), un = vs * ns + vx * nx; if (un <= 0) { b.vs = vs; b.vx = vx; return -1; }
  const ts = vs - un * ns, tx = vx - un * nx, T = Math.hypot(ts, tx), a = Math.asin(Math.min(1, un / Math.max(V, 1e-6))); if (T < 1e-3) { b.vs = b.vx = 0; return a; }
  const u = clamp((a - RUB.easy) / (RUB.hard - RUB.easy), 0, 1), w = u * u * (3 - 2 * u), light = 1 - RUB.cost[0] * (RUB.soft ? Math.min(1, un / RUB.soft) : 1) - RUB.cost[1] * Math.min(a, RUB.easy), v = un < RUB.least ? T : V * (light + (T / V * 0.92 - light) * w), o = un < RUB.least ? 0 : RUB.away * (1 - w * 0.5), c = Math.cos(o) * v / T, s = Math.sin(o) * v;
  b.vs = ts * c - ns * s; b.vx = tx * c - nx * s; return a;
}
/** which way somebody else's car is standing on the road: 0 = along it. u.head is a police car's; the others say it in parts */
export const heading = (o) => o.head ?? (o.kind === 'rival' ? Math.atan2(o.vx, o.dir < 0 ? Math.min(-8, o.V) : Math.max(8, o.V)) + (o.beta || 0) : o.dir < 0 ? Math.PI : 0) + (o.yaw || 0);
/** how much of the road's width, and of its length, it takes up standing like that */
export const across = (o) => (o.head != null ? o.w : o.w * abs(Math.cos(o.yaw || 0)) + o.l * abs(Math.sin(o.yaw || 0)));
export const along = (o) => (o.head != null ? o.l : o.l * abs(Math.cos(o.yaw || 0)) + o.w * abs(Math.sin(o.yaw || 0)));
/** a box for anybody else, and what the knock did to them. pi = the road they are on. A police car has a whole body of its own (B), and hears about it there */
export function boxOf(o, b) {
  const kin = o.kind === 'rival' || o.kind === 'cop'; b.s = o.pi ? o.bs : o.d; b.x = o.x; b.h = heading(o); b.hl = (o.Ln || o.l) / 2 + (kin ? BUMPER[0] : 0); b.hw = (o.W || o.w) / 2 + (kin ? BUMPER[1] : 0);
  b.vs = o.V; b.vx = o.vx || 0; b.r = (o.B ? o.B.r : 0) + (o.yawR || 0); b.m = o.mass || 1; b.k = turning(b.hl * 2, b.hw * 2); b.pin = o.pin || 0; return b;
}
export function boxBack(o, b, s0) { const q = b.s - s0; o.d += q; if (o.pi) o.bs += q; o.x = b.x; o.V = b.vs; o.vx = b.vx; if (o.kind === 'rival') { const t = b.h - heading(o); o.nose = clamp((o.nose || 0) + Math.atan2(Math.sin(t), Math.cos(t)), -0.6, 0.6); } /* what is still to come of a knock: his nose is drawn turning to the way he now goes, and not there at once */ o.yawR = clamp(b.r, -6, 6) - (o.B ? o.B.r : 0); }
/** the same for a car with a body B, driven by you or by the police: L metres long, W wide, standing at s, x */
export function bodyBox(B, b, s, x, L, W) {
  const two = B.car.bike; b.s = s; b.x = x; b.h = B.phi + B.beta; b.hl = L / 2 + (two ? 0 : BUMPER[0]); b.hw = W / 2 + (two ? 0 : BUMPER[1]); b.vs = B.V * Math.cos(B.phi); b.vx = B.V * Math.sin(B.phi); b.r = two ? 0 : B.r; b.m = B.car.mass; b.k = two ? 0 : turning(L, W); b.pin = 0; return b;
}
/** two wheels cannot be spun by a knock: they are thrown off their lean instead */
export function bodyBack(B, b) { const dx = b.vx - B.V * Math.sin(B.phi), r = clamp(b.r, -6, 6); if (abs(b.vs - B.V * Math.cos(B.phi)) + abs(dx) > 1e-9) setTravel(B, b.vs, b.vx); if (B.car.bike) nudge(B, dx * 0.7); else B.r = r; }

/**
 * Nobody at the wheel, or nobody in charge of it: a car on four tyres that drag. Each axle is pulled back against the way it is being moved, hard
 * sideways, less the way its wheels roll, so it slews, spins, straightens out and comes to rest by itself. k = how the road bends under it
 */
export function skid(b, dt, k = 0, hold = 0.85, roll = 0.6) {
  const c = Math.cos(b.h), s = Math.sin(b.h), ax = b.hl * 0.58; let fs = 0, fx = 0, tq = 0;
  for (let g = -1; g < 2; g += 2) {
    const ps = ax * c * g, px = ax * s * g, vs = b.vs - b.r * px, vx = b.vx + b.r * ps, u = vs * c + vx * s, v = vx * c - vs * s, sp = Math.hypot(u, v); if (sp < 1e-4) continue;
    const F = Math.min(4.9 * hold * (0.35 + 0.65 * clamp((sp - 1) / 4, 0, 1)), sp / (dt * 2.6)) / sp, fu = -u * F * (abs(v) > abs(u) ? 1 : roll + (1 - roll) * abs(v) / (abs(u) + 1e-6)), fv = -v * F, qs = fu * c - fv * s, qx = fu * s + fv * c; // pushed along slowly it rolls more easily, so a light one can be shoved out of the way
    fs += qs; fx += qx; tq += ps * qx - px * qs;
  }
  b.vs += fs * dt; b.vx += fx * dt; b.r += (tq / b.k) * dt; b.r -= clamp(b.r, -0.5 * dt, 0.5 * dt); b.h += b.r * dt;
  if (k) { const q = -k * b.vs * dt, vs = b.vs; b.vs = vs - b.vx * q; b.vx += vs * q; b.h += q; }
}

// ---- up on two wheels. A knock lifts the side (or the end) it came from; the car falls back on its springs, and is caught long before it goes over
const TIP = [0.38, 0.17]; // radians: a side, an end
/** dv = the change of speed it took, along and across the road */
export function jar(o, h, dvs, dvx, m = 1) {
  const c = Math.cos(h), s = Math.sin(h), f = dvs * c + dvx * s, g = dvx * c - dvs * s, w = 1 / Math.sqrt(Math.max(0.6, m)), q = (v, from) => Math.sign(v) * Math.max(0, abs(v) - from);
  o.tipRv = clamp((o.tipRv || 0) + q(g, 2.5) * 0.17 * w, -2.1, 2.1); o.tipPv = clamp((o.tipPv || 0) + q(f, 5) * (f < 0 ? 0.075 : 0.03) * w, -1.4, 1.4); o.tipR ||= 0; o.tipP ||= 0;
}
/** true when it lands */
export function settle(o, dt) {
  if (!o.tipRv && !o.tipPv && !o.tipR && !o.tipP) return false; let land = false;
  for (const [a, v, G, most] of [['tipR', 'tipRv', 6.4, TIP[0]], ['tipP', 'tipPv', 7.5, TIP[1]]]) {
    const was = o[a], up = Math.sign(was || o[v]); if (!up) continue; o[v] -= up * G * dt; let q = was + o[v] * dt; if (abs(q) > most) { q = up * most; o[v] = 0; }
    if (q * up <= 0) { land ||= abs(o[v]) > 0.7; o[v] = abs(o[v]) > 0.5 ? -o[v] * 0.2 : 0; q = 0; } o[a] = q;
  }
  return land;
}
/** the fastest you may be going, g metres short of something that does v, to be down to its speed when you get there */
export const behind = (v, g, brake) => Math.sqrt(Math.max(0, v) ** 2 + 2 * brake * Math.max(0, g));

// ------------------------------------------------------------------ walls
/** the mouth of a side road is a step in the wall and not a slope: nobody is thrown off a corner that is still two metres away. n = how many posts of the edge to look at, either way */
export function stepped(pi, s, side, n = 2) {
  const p = paths[pi], W = side > 0 ? p.WR : p.WL, i = Math.round((pi ? s : wrap(s)) / p.ds);
  for (let j = i - n; j < i + n; j++) { const a = p.closed ? (j + p.n) % p.n : clamp(j, 0, p.n - 1); if (abs(W[a + 1] - W[a]) > 0.8 * p.ds) return true; }
  return false;
}
/** how fast an edge moves across per metre of road, between two points either side of s. Where a road opens or ends there is no wall to measure */
export function edgeSlope(pi, s, side, grass = true) {
  const p = paths[pi], at = pi ? s : wrap(s), one = (q) => { const z = pi ? clamp(q, 0, p.L) : wrap(q); return lookup(p, side > 0 ? p.WR : p.WL, z) + (grass && p.GL ? lookup(p, side > 0 ? p.GR : p.GL, z) : 0); };
  if (stepped(pi, s, side)) return 0;
  return (one(at + 2) - one(at - 2)) / 4;
}
/** what a wall does to two wheels besides stopping them: the bars are knocked out of your hands. into = how fast it went in */
export function shaken(B, side, into, light = false, calm = false) { // light = glance (above) has said what it costs already. calm = it wobbles nobody (the race of light)
  B.touch = 0.1; if (calm) return; B.press = (B.press || 0) + (clamp(B.steer * side, 0, 1) - (B.press || 0)) * 0.06; if (into > 1.2 && B.hands === 0) B.idle = Math.min(5, (B.idle || 0) + 0.4); /* see scrape */ if (!B.car.bike || into < 0.8) return; const sev = clamp(into / 20, 0, 1);
  B.V *= 1 - 0.26 * Math.max(0, (B.idle || 0) - 1); if (light) { B.wob = Math.max(B.wob, Math.min(0.6, 0.2 + into * 0.02)); B.lean -= 0.12 * side * sev; B.r *= 0.3; B.lat *= 0.2; return; }
  B.V *= 1 - (into > 4 ? Math.min(0.3, 0.2 + (into - 4) * 0.01) : clamp((into - 0.8) * 0.06, 0, 0.2)); B.wob = Math.max(B.wob, Math.min(1.1, 0.25 + into * 0.14)); B.lean -= 0.3 * side * sev; B.r *= 0.3; B.lat *= 0.2;
}
/** along a rail, one step of it. A light touch costs little and you can hold it for as long as you like. Leaning on it does not pay: press = how hard the car is being
 *  steered or thrown into it, and after half a second of that the metal folds on to the tyre. gas = foot down at walking pace: nothing holds on to somebody who is trying to get away */
export function scrape(B, dt, gas = false) {
  if (B.hands !== 0) B.idle = Math.max(0, (B.idle || 0) - 1.5 * dt); else if (B.touch > 0) B.idle = Math.min(5, (B.idle || 0) + dt); // nobody at the wheel: a wall that does your steering for you charges for it
  if (!(B.touch > 0)) { B.rub = Math.max(0, B.rub - 0.6 * dt); B.press = 0; return; }
  B.touch -= dt; B.rub = Math.min(LEAN[0] + LEAN[1], B.rub + dt); const low = gas ? 17 : 6; // foot down, a wall never holds you under 60 km/h
  const drag = (SCRAPE[0] + SCRAPE[1] * abs(B.V)) * (B.car.bike ? 1.5 : 1) * (1 + LEAN[2] * clamp(((B.press || 0) - 0.2) * 1.25, 0, 1) * clamp((B.rub - LEAN[0]) / LEAN[1], 0, 1) + 1.1 * Math.max(0, (B.idle || 0) - 1));
  if (B.V > low) B.V = Math.max(low, B.V - Math.min(MOST, drag) * dt); else if (B.V < -2) B.V = Math.min(-2, B.V + SCRAPE[0] * dt); // however badly you lean on it, it is a scrape and not a brick
}
// scrape = m/s² lost while touching it, and how much more of that per m/s · lean = s before it starts to bite, s until it bites hardest, how much harder
export const SCRAPE = [2.9, 0.06], LEAN = [0.5, 1.2, 2.5], MOST = 17;
export { WALL };
