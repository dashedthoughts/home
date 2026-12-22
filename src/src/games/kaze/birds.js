// KAZE birds: each is two or three touches of the brush, a wing, a wing, and a short body when it is near enough to have
// one. They live in a real space: a bird has a heading and a distance, so it narrows as it turns and shrinks as it goes.
// Every one keeps its own time: a few beats, then a glide on the air (longer when the wind holds them up). A small party
// crosses far off now and then, wheels, and is gone; a pair on the ground by a duelling place leaves when the blades come out.
import { INK, clamp, lerp, ribbon } from './brush.js';

const TAU = Math.PI * 2, R = Math.random;
const make = (x, y, z, o = {}) => ({ x, y, z, h: 0, sp: 46 + R() * 10, ph: R() * TAU, f: 2.1 + R() * 1.1, beat: 1, amp: 0.8, glide: R() * 2, on: R() < 0.6, dx: 0, dy: 0, dz: 0, s: 1, seed: R() * 99, ...o });

export class Birds {
  constructor() { this.parties = []; this.sat = []; this.next = 2.5; this.key = -1; this.left = new Set(); }
  clear() { this.parties.length = 0; this.sat.length = 0; this.left.clear(); this.next = 2.5; }
  // a party far away: x, y in units of the far layer, z how many times further than the road
  party(W, camX, half, n) {
    const d = R() < 0.5 ? 1 : -1, z = 3.6 + R() * 3.4, X = -d * (half * z * 0.72 + 60), y = (120 + R() * 70) * z * 0.62, B = [];
    for (let i = 0; i < n; i++) B.push(make(0, 0, 0, { dx: -i * (34 + R() * 26) - (i ? 12 : 0), dy: (R() - 0.4) * 44, dz: (R() - 0.5) * 60, s: 0.86 + R() * 0.3 }));
    this.parties.push({ x: X, y, z: z * 100, cam: camX, h: d > 0 ? 0 : Math.PI, d, t: 0, turnAt: R() < 0.55 ? 5 + R() * 8 : 1e9, turn: 0, tw: R() < 0.5 ? 1 : -1, sp: 58 + R() * 14, B, life: 46 });
  }
  step(W, s, dt, half, camX, fight, reduced, want) {
    if (this.key !== s.ch) { this.key = s.ch; this.clear(); }
    this.next -= dt; if (this.next <= 0 && !fight && want && !this.parties.length && !reduced) { this.party(W, camX, half, want + (R() < 0.4 ? 1 : 0)); this.next = 16 + R() * 14; }
    for (let i = this.parties.length - 1; i >= 0; i--) {
      const P = this.parties[i]; P.t += dt; if (P.t > P.turnAt) { P.turn = clamp(P.turn + dt / 3.4, 0, 1); P.h += P.tw * dt / 3.4 * Math.PI * (P.turn < 1 ? 0.82 : 0); }
      P.x += Math.cos(P.h) * P.sp * dt; P.z += Math.sin(P.h) * P.sp * dt * 1.2; P.z = Math.max(240, P.z); P.y += Math.sin(P.t * 0.5) * 3 * dt; if (P.t > P.life || Math.abs(P.x) > half * P.z / 100 * 1.25 + 160) { this.parties.splice(i, 1); continue; }
      for (const b of P.B) { b.h += (P.h - b.h) * Math.min(1, dt * (1.6 - 0.5 * b.s)); this.wing(b, dt, W); b.dx += (Math.sin(P.t * 0.4 + b.seed) * 5) * dt; b.dy += (b.on ? 5 : -5) * dt + Math.sin(P.t * 0.7 + b.seed) * 3 * dt; b.dy *= 1 - 0.05 * dt; }
    }
    // the pair on the road: they sit where the next fight will be, and they do not stay for it
    for (const e of s.ev) {
      if (e.done || !/fight|standoff|boss/.test(e.t) || this.left.has(e.x) || Math.abs(e.x - s.p.x) > half * 2 + 500) continue; this.left.add(e.x);
      const k = Math.floor(e.x / 50) % 3; if (k === 0 && e.t === 'fight') continue; const n = 1 + (k > 0 ? 1 : 0) + (e.t === 'boss' ? 1 : 0);
      for (let i = 0; i < n; i++) this.sat.push(make(e.x + 150 + i * (58 + ((e.x * 7) % 23)) + (i === 2 ? 40 : 0), 0, 100, { st: 'sit', t: i * 2.7 + R(), face: i % 2 ? -1 : 1, s: 0.92 + 0.14 * R(), wait: i * 0.42 + R() * 0.12, vx: 0, vy: 0 }));
    }
    for (let i = this.sat.length - 1; i >= 0; i--) {
      const b = this.sat[i]; b.t += dt; const away = b.x >= s.p.x ? 1 : -1;
      if (b.st === 'sit') { const near = Math.abs(b.x - s.p.x); if (fight ? near < 900 : near < 150) { b.wait -= dt; if (b.wait <= 0) { b.st = 'fly'; b.t = 0; { const q = 0.1 + (b.face > 0 ? 0.34 : 0) + R() * 0.12; b.h = away > 0 ? q : Math.PI - q; } b.vy = (b.face > 0 ? 250 : 190) + R() * 30; b.sp = 90; b.on = true; b.beat = 1; b.f = 5.2; b.glide = 1.1; } } if (b.x < camX - half * 2 - 300) this.sat.splice(i, 1); continue; }
      b.sp = Math.min(330, b.sp + dt * 260); b.f = lerp(b.f, 3.1, Math.min(1, dt * 0.8)); b.vy = lerp(b.vy, 150, Math.min(1, dt * 0.7)); b.h += (away > 0 ? 1 : -1) * dt * 0.06; b.x += Math.cos(b.h) * b.sp * dt; b.z += Math.abs(Math.sin(b.h)) * b.sp * dt * 0.5; b.y += b.vy * dt; this.wing(b, dt, W); if (b.t > 4) this.sat.splice(i, 1);
    }
  }
  wing(b, dt, W) {
    b.glide -= dt; if (b.glide <= 0) { b.on = !b.on; b.glide = b.on ? 0.7 + R() * 1.7 : (0.8 + R() * 2.4) * (1 + 0.6 * Math.min(1, W ? W.lvl : 0)); }
    b.beat += ((b.on ? 1 : 0) - b.beat) * Math.min(1, dt * 5); b.ph += dt * TAU * b.f * (0.25 + 0.75 * b.beat);
  }
  // one bird, drawn at screen x, y; u pixels a unit; body: near enough for a third touch
  touch(g, b, x, y, u, a, body) {
    const S = 15 * b.s * u, h = b.h, ch = Math.cos(h), sh = Math.sin(h), q = Math.sin(b.ph), up = b.beat * (0.78 * q + 0.12) + (1 - b.beat) * 0.2, lag = b.beat * (0.95 * Math.sin(b.ph - 0.95) + 0.05) + (1 - b.beat) * 0.08;
    // seen from a little below: what lies across the line of sight shows as height
    const P = (f, l, z) => [x + (ch * f - sh * l) * S, y - z * S + (sh * f + ch * l) * S * 0.34];
    for (const d of [-1, 1]) {
      const e = 0.52, a0 = P(0.1, 0, 0), a1 = P(0.24, d * e * 0.55, Math.sin(up) * e * 0.62), a2 = P(0.16, d * e * Math.cos(up * 0.8), Math.sin(up) * e), a3 = P(-0.12, d * (e + 0.34 * Math.cos(lag)), Math.sin(up) * e + Math.sin(lag) * 0.36), a4 = P(-0.42, d * (e + 0.60 * Math.cos(lag)), Math.sin(up) * e + Math.sin(lag) * 0.62);
      const w = S * (d > 0 ? 0.20 : 0.165); ribbon(g, [...a0, ...a1, ...a2, ...a3, ...a4], (t) => Math.max(0.5, w * (0.35 + 1.25 * Math.sin(Math.PI * Math.min(1, t * 0.9 + 0.12))) * (1 - t * 0.35)), INK, a * (d > 0 ? 1 : 0.86), 0);
    }
    if (body) { const b0 = P(0.46, 0, 0.05), b1 = P(0.1, 0, 0), b2 = P(-0.5, 0, 0.02); ribbon(g, [...b0, ...b1, ...b2], (t) => S * 0.2 * Math.pow(Math.sin(Math.PI * clamp(t * 0.86 + 0.1, 0, 1)), 0.7), INK, a, 0); }
  }
  far(g, v, fade) { // behind the hills' haze: pale, and paler the further
    if (fade < 0.02) return; const K = v.k; for (const P of this.parties) for (const b of P.B) { const z = Math.max(200, P.z + b.dz) / 100, x = v.W / 2 + (P.x + Math.cos(b.h) * b.dx * 1.6 - (v.camX - P.cam) * 0.16 * z) / z * K * 1.6, y = v.H * 0.40 - (P.y + b.dy) / z * K * 0.92; this.touch(g, b, x, y, K * 2.7 / z, fade * clamp(1.05 - z * 0.1, 0.32, 0.8) * Math.min(1, P.t), z < 4.6); }
  }
  near(g, v, gy, fade, t) {
    const K = v.k * v.zoom; for (const b of this.sat) {
      const z = b.z / 100, x = v.W / 2 + (b.x - v.camX) * K / (0.55 + 0.45 * z), y = v.cy + (gy(b.st === 'sit' ? b.x : b.x0 ?? b.x) - v.camY + 100) * K - b.y * K / z; if (x < -60 || x > v.W + 60 || y < -60) continue;
      if (b.st === 'sit') { // a round back, a tail; the head comes up and goes down
        if (b.x0 == null) b.x0 = b.x; const u = K * b.s, d = b.face, peck = Math.sin(b.t * 0.9 + b.seed) > 0.72 ? 1 : 0, hx = x + d * (5.4 + peck * 2) * u, hy = y - (8.6 - peck * 6.4) * u;
        ribbon(g, [x - d * 9.5 * u, y - 1.6 * u, x - d * 3 * u, y - 4.2 * u, x + d * 2.4 * u, y - 5.4 * u, hx, hy], (q) => (0.8 + 4.6 * Math.pow(Math.sin(Math.PI * clamp(q * 0.82 + 0.06, 0, 1)), 0.9)) * u, INK, 0.88 * fade, 0);
        ribbon(g, [hx - d * 0.8 * u, hy - 0.2 * u, hx + d * 3.6 * u, hy + (0.5 + peck * 1.4) * u], (q) => (2.7 * (1 - q) + 0.3) * u, INK, 0.88 * fade, 0); ribbon(g, [x - d * 0.2 * u, y - 2.4 * u, x + d * 0.4 * u, y], () => 0.8 * u, INK, 0.8 * fade, 0);
      } else this.touch(g, b, x, y, K * 0.95 / z, 0.86 * clamp((4 - b.t) / 1.5, 0, 1), true);
    }
    void t;
  }
}
