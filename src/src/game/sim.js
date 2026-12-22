// REDLINE simulation: the race itself. Pure logic, fixed step, seeded: no rendering, no DOM. Metres and seconds.
// Everything on the road has d = distance driven from the start line (it keeps counting over the laps; s = wrap(d)) and
// x = metres right of the centre line. The player can also be on a shortcut: pi = 1 or 2, with bs = distance along it.
import { CARS, DIFFICULTY, WEATHER, MODES, RIVALS } from './config.js';
import { stepBody, freshBody, gripAt, DT } from './physics.js';
import {
  main, paths, branches, corners, sample, wrap, mainS, inTunnel, districtAt, lineAt, LAP_LENGTH as L, LINE_K, speedProfile,
  FILE_SPOTS, BLOCKS, POLICE_POSTS, SECTORS, WALL,
} from './track/circuit.js';

export const STEP = DT;
export const TOTAL_FILES = FILE_SPOTS.length;
export const MAX = 70; // the cruise dial on Night Shift is a fraction of this (252 km/h)
const GRID = [-12, -21, -30, -39];
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const lerp = (a, b, t) => a + (b - a) * t;

export function mulberry(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const PROFILES = {};
const profile = (car) => (PROFILES[car.name] ||= speedProfile({ lat: car.grip * 0.94, brake: car.brake * 0.72, accel: car.accel * 0.8, top: car.top }));
const LANES4 = [-0.75, -0.25, 0.25, 0.75];

export function createSim(opts = {}) {
  const emit = opts.onEvent || (() => {});
  let mode = opts.mode || 'attract';
  let cfg = { mode: 'race', car: 'wedge', difficulty: 'street', weather: 'clear', assist: false, police: true, ...(opts.config || {}) };
  // the raw controls. axis is analogue (pad, touch drag); hand = handbrake
  const input = { left: false, right: false, up: false, down: false, hand: false, boost: false, axis: 0, throttle: 0, brake: 0, auto: false };
  const S = {};
  const inp = { steer: 0, throttle: 0, brake: 0, hand: false, boost: false };
  const env = { grip: 1, brake: 1, k: 0, x: 0, draft: 0, boost: 0, canBoost: true, assist: false, aim: 0, top: 1, locked: false };
  const ev = {};
  const P = {}, Q = {};
  let rnd = Math.random;
  let ghost = null;

  const rules = () => MODES[cfg.mode] || MODES.race;
  const diff = () => DIFFICULTY[cfg.difficulty] || DIFFICULTY.street;

  // ------------------------------------------------------------------ setup
  function driver(o) {
    return { d: 0, x: 0, V: 0, vx: 0, yaw: 0, yawR: 0, roll: 0, tx: 0, think: 0, boost: 0, boostCd: 6 + rnd() * 6, wide: 0, press: 0, defend: 0, side: 0, brake: false, hit: 0, w: 1.95, l: 4.5, mass: 1.25, kind: 'rival', beta: 0, ...o };
  }

  function reset(seed) {
    rnd = seed != null ? mulberry(seed) : Math.random;
    const car = CARS[cfg.car] || CARS.wedge, R = rules(), play = mode === 'play';
    Object.assign(S, {
      time: 0, raceT: 0, count: play && !R.rolling ? 3.4 : 0, lastCount: 9, launchAt: -1, launch: '', roll: play && !!R.rolling, held: false, // roll = already moving, the clock starts at the line
      mode: cfg.mode, laps: R.laps, lap: 1, lapT: 0, bestLap: 0, lapTimes: [], splits: [], allSplits: [], sector: 0,
      pi: 0, bs: 0, d: play ? (R.rivals ? GRID[3] : R.rolling ? -100 : -12) : (seed != null ? 40 : [40, 1150, 4200, 4320][Math.floor(rnd() * 4)]), x: play && R.rivals ? 2.6 : 0,
      B: freshBody(car), car, boost: play ? 0.35 : 0, draft: 0, hp: 1, over: false, overT: 0, reason: '', done: false, doneT: 0,
      found: [], files: 0, nearMisses: 0, driftBest: 0, driftTotal: 0, top: 0, dist: 0, hits: 0,
      cars: [], rivals: [], cops: [], chase: 0, lost: 0, chaseCd: play ? 18 : 0, bust: 0, escaped: 0,
      blocks: BLOCKS.map((b) => ({ ...b, gone: 0, vs: 0, vx: 0 })),
      pos: 1, field: 1, uid: 1, nextT: 0, wallT: 0, wall: 0, kerb: false, shake: 0, flash: 0, hitstop: 0, safe: 0,
      wet: false, tunnel: false, district: 'skyway', corner: null, fork: null, brakeLight: false,
      ghostAt: null, rec: [], recs: [], recT: 0, speed: 0, z: 0, auto: null, hurtT: 0, posT: -9, wasPress: false, wetNow: false,
    });
    if (play && R.rivals) {
      S.rivals = RIVALS.map((r, i) => driver({ ...r, idx: i, d: GRID[i], x: i % 2 ? 2.6 : -2.6, tx: i % 2 ? 2.6 : -2.6, spec: CARS[r.car], w: CARS[r.car].w, l: CARS[r.car].l, mass: CARS[r.car].mass }));
      S.field = 1 + S.rivals.length; S.pos = S.field;
    }
    if (!play) { S.auto = driver({ d: S.d, V: 40, spec: car, w: car.w, l: car.l }); S.B.V = 40; }
    if (S.roll) { S.B.V = 50; S.B.gear = 4; S.B.rpm = 0.8; }
    S.nextT = S.d + (play ? 260 : 120);
    settle();
  }

  /** where the player is on the main lap, 0..L */
  const lapS = () => wrap(S.d);
  const speedS = () => S.B.V * Math.cos(S.B.phi);

  function settle() {
    if (S.pi) sample(paths[S.pi], S.bs, P); else sample(main, lapS(), P);
    S.district = S.pi ? paths[S.pi].D[0] : districtAt(main, lapS());
    S.tunnel = inTunnel(S.pi, S.d);
    S.speed = S.B.V;
  }

  // ------------------------------------------------------------------ traffic: ordinary cars, one lane each, never side by side
  function spawnTraffic() {
    const R = rules(), t = mode === 'play' ? R.traffic * diff().traffic : 0; // the autopilot has the road to itself: it cannot be hit, so it must never meet anything
    if (!t || S.done) return;
    while (S.nextT < S.d + 720) {
      const s = wrap(S.nextT), dist = districtAt(main, s);
      const base = dist === 'skyway' || dist === 'bridge' ? 78 : dist === 'tunnel' ? 105 : 150;
      const at = S.nextT;
      S.nextT += (base * (0.7 + rnd() * 0.8)) / t;
      if (mode === 'play' && S.laps && at > S.laps * L - 60) continue;     // the run to the flag stays clear
      if (dist === 'coil') continue;
      const f = LANES4[(rnd() * 4) | 0], slow = dist === 'lantern' || dist === 'docks';
      const r = rnd(), kind = r < 0.16 && !slow ? 'truck' : r < 0.42 ? 'van' : r < 0.72 ? 'sedan' : 'hatch';
      const V = (slow ? 15 : 23) + rnd() * 7 - (kind === 'truck' ? 3 : 0);
      if (S.cars.some((c) => Math.abs(c.d - at) < 24)) continue;
      sample(main, s, Q);
      S.cars.push({ id: S.uid++, d: at, f, x: f * Q.wl, V, cruise: V, vx: 0, yaw: 0, yawR: 0, kind, paint: (rnd() * 6) | 0, hit: 0, brake: false, passed: false, w: kind === 'truck' ? 2.4 : kind === 'van' ? 1.95 : 1.8, l: kind === 'truck' ? 8.6 : kind === 'van' ? 4.9 : kind === 'hatch' ? 3.9 : 4.5, mass: kind === 'truck' ? 3.4 : kind === 'van' ? 1.5 : 1 });
    }
  }
  function stepTraffic(dt) {
    for (const c of S.cars) {
      let want = c.cruise;
      if (c.hit > 0) { c.hit += dt; want = 0; } // knocked: hazards on, rolls to a stop
      else {
        for (const o of S.cars) if (o !== c && o.d > c.d && o.d - c.d < 26 && Math.abs(o.x - c.x) < 2) want = Math.min(want, Math.max(0, o.V - 1));
        const g = S.d - c.d; // it brakes for you too
        if (!S.pi && g > 0 && g < 26 && Math.abs(S.x - c.x) < 2.1) want = Math.min(want, Math.max(0, S.B.V - 1));
      }
      c.brake = want < c.V - 0.6;
      c.V = Math.max(0, c.V + clamp(want - c.V, (c.hit ? -7 : -11) * dt, 4 * dt));
      sample(main, c.d, Q);
      if (c.hit) {
        c.x += c.vx * dt; c.vx *= Math.exp(-dt * 1.5); c.yaw += c.yawR * dt; c.yawR *= Math.exp(-dt * 1.6);
        const lim = Q.wl - c.w / 2;
        if (Math.abs(c.x) > lim) { c.x = Math.sign(c.x) * lim; c.vx *= -0.3; }
      } else c.x += clamp(c.f * Q.wl - c.x, -2 * dt, 2 * dt);
      c.d += c.V * dt;
    }
    if (S.cars.length && (S.time * 4 | 0) !== ((S.time - dt) * 4 | 0)) S.cars = S.cars.filter((c) => c.d > S.d - 110 && c.d < S.d + 1100);
  }

  // ------------------------------------------------------------------ the other drivers
  const others = [];
  function gather() {
    others.length = 0;
    for (const c of S.cars) others.push(c);
    for (const r of S.rivals) others.push(r);
    for (const k of S.cops) others.push(k);
    if (!S.pi && mode === 'play') { ME.d = S.d; ME.x = S.x; ME.V = S.B.V; ME.w = S.car.w; ME.l = S.car.l; others.push(ME); }
  }
  const ME = { me: true, d: 0, x: 0, V: 0, w: 2, l: 4.5 };

  function lineSpeed(prof, d) { const f = (wrap(d) / L) * prof.length, i = f | 0, n = prof.length; return lerp(prof[i % n], prof[(i + 1) % n], f - i); }

  function nextCorner(s) { // the next corner on the lap from s
    let best = null, bd = 1e9;
    for (const c of corners) { let g = c.s - s; if (g < 0) g += L; if (g < bd) { bd = g; best = c; } }
    return [best, bd];
  }

  /** one computer driver: follows the racing line at `pace`, passes, defends, makes the odd mistake */
  function stepDriver(R, dt, pace, cap = 999) {
    sample(main, R.d, Q);
    const W = Q.wl - 1.35, prof = profile(R.spec || CARS.wedge);
    const line = clamp(lineAt(R.d + R.V * 0.3), -W, W);
    let base = line;
    if (R.defend > 0) { R.defend -= dt; base = R.side * W * 0.72; }
    R.think -= dt;
    if (R.think <= 0) {
      R.think = 0.1;
      // look at six places to be: the line and five lanes. Pay for leaving the line, for moving, and for whatever is in the way
      let best = base, cost = 1e9;
      const bend = Math.abs(Q.k) * 60;
      for (let i = -1; i < 5; i++) {
        const c = i < 0 ? base : (-0.9 + i * 0.45) * W;
        let v = Math.abs(c - base) * (0.35 + bend * 0.4) + Math.abs(c - R.x) * 0.22 + Math.abs(c - R.tx) * 0.12;
        for (const o of others) {
          if (o === R) continue;
          const g = o.d - R.d, half = (o.w + R.w) / 2, near = (o.l + R.l) / 2;
          if (g > -near - 1 && g < near + 1) { // side by side: do not move into it
            if ((o.x - R.x) * (o.x - c) <= 0 || Math.abs(o.x - c) < half + 0.35) v += 40;
          } else if (g > 0) {
            const reach = near + 9 + Math.max(0, R.V - o.V) * 2.3;
            if (g < reach && Math.abs(o.x - c) < half + 0.45) v += 5 + 16 * (1 - g / reach);
          }
        }
        if (v < cost) { cost = v; best = c; }
      }
      R.tx = best;
      R.blocked = cost > 30;
    }
    // speed: the line's own limit, slower when off it, slower behind something it cannot get round
    let want = lineSpeed(prof, R.d + R.V * 0.06) * pace;
    want *= 1 - Math.min(0.05, Math.abs(R.x - line) * 0.008) * Math.min(1, Math.abs(Q.k) * 60);
    if (R.wide > 0) { R.wide -= dt; want *= 0.88; }
    if (R.boost > 0) { R.boost -= dt; want = Math.min(want + 9, lineSpeed(prof, R.d + 30) + 9); }
    want = Math.min(want, cap);
    for (const o of others) {
      if (o === R) continue;
      const g = o.d - R.d - (o.l + R.l) / 2;
      if (g > -1 && g < 3 + Math.max(0, R.V - o.V) * 0.85 && Math.abs(o.x - R.x) < (o.w + R.w) / 2 + 0.1) want = Math.min(want, Math.max(o.V - 0.5, 4));
    }
    if (R.hit > 0) { R.hit -= dt; want *= 0.72; }
    const wet = S.wetNow && !inTunnel(0, R.d) ? 0.93 : 1;
    want *= wet;
    const spec = R.spec || CARS.wedge, a = want - R.V;
    R.brake = a < -1.2;
    R.V = Math.max(0, R.V + clamp(a, -spec.brake * 0.9 * dt, spec.accel * (R.boost > 0 ? 1.4 : 1) * Math.max(0.12, 1 - (R.V / (spec.top + 12)) ** 2) * dt));
    // sideways: smooth, limited by speed; the nose leans into the move and into the bend
    const vm = Math.min(7.5, 0.7 + R.V * 0.13), wv = clamp((R.tx - R.x) * 1.5, -vm, vm);
    R.vx += clamp(wv - R.vx, -16 * dt, 16 * dt);
    R.x += R.vx * dt;
    if (Math.abs(R.x) > Q.wl - R.w / 2 + 0.3) { R.x = Math.sign(R.x) * (Q.wl - R.w / 2 + 0.3); R.vx *= -0.2; }
    const latA = Q.k * R.V * R.V;
    const slide = clamp(latA / 24, -1, 1) * (Math.abs(Q.k) > 0.012 ? 0.2 : 0.05);
    R.beta += (slide - R.beta) * (1 - Math.exp(-dt * 4));
    R.yaw += R.yawR * dt; R.yawR += (-26 * R.yaw - 8 * R.yawR) * dt;
    R.roll += (-clamp(latA / 26, -1.2, 1.2) * 0.05 - R.roll) * (1 - Math.exp(-dt * 6));
    R.d += (R.V / Math.max(0.5, 1 - R.x * Q.k)) * dt;
  }

  function stepRivals(dt) {
    if (S.hp > 0 && S.hp < 0.5 && !S.over && !S.done && S.time - (S.hurtT || 0) > 6) S.hp = Math.min(0.5, S.hp + dt * 0.03); // keep it clean for a while and the car comes back
    const D = diff();
    for (const R of S.rivals) {
      const g = R.d - S.d; // + = ahead of you
      // the band: a few percent either way, over hundreds of metres. You should never see it work.
      let pace = D.pace * R.pace;
      if (g > 45) pace *= 1 - Math.min(D.band, (g - 45) / 1500);
      else if (g < -35) pace *= 1 + Math.min(0.045, (-g - 35) / 3000);
      const s = wrap(R.d), [c, cd] = nextCorner(s);
      const closeBehind = g > 3 && g < 24 && !S.pi;
      // pressure: sit on a rival's bumper and, sooner or later, it brakes too late
      R.press = closeBehind && S.B.V > 25 ? R.press + dt : Math.max(0, R.press - dt * 0.5);
      if (R.press > 3.2 && cd < 25 && R.wide <= 0 && R.cornerSeen !== c) { R.cornerSeen = c; if (rnd() < 0.34) { R.wide = 1.5; R.defend = 1.3; R.side = -c.dir; R.press = 0; if (g < 60) emit({ type: 'mistake', who: R.name }); } }
      // defending: one move, to the inside of the next corner, held until it is through
      if (R.bold > 0.5 && closeBehind && S.B.V > R.V - 1 && cd < 170 && cd > 30 && R.defend <= 0 && R.wide <= 0 && R.defCorner !== c) {
        R.defCorner = c;
        if (rnd() < 0.55 * R.bold + 0.2) { R.side = c.dir; R.defend = Math.min(3.4, cd / Math.max(20, R.V) + 0.5); }
      }
      R.boostCd -= dt;
      if (R.boostCd <= 0 && cd > 210 && S.raceT > 8 && ((g < -6 && g > -160) || closeBehind)) { R.boost = 1.7 + R.bold * 0.6; R.boostCd = 13 + rnd() * 9; }
      if (S.done || S.over) pace *= 0.82;
      stepDriver(R, dt, pace, S.count > 0 ? 0 : 999);
      const lap = Math.floor(R.d / L) + 1;
      if (S.laps && lap > S.laps && !R.home) { R.home = S.raceT || 0.001; }
    }
  }

  // ------------------------------------------------------------------ police: pass a parked cruiser flat out and it follows
  function stepPolice(dt) {
    const on = mode === 'play' && rules().police && cfg.police !== false && !S.done && !S.over && S.count <= 0;
    if (S.chaseCd > 0) S.chaseCd -= dt;
    if (on && !S.cops.length && S.chaseCd <= 0 && !S.pi) {
      const s = lapS();
      for (const p of POLICE_POSTS) if (s >= p.s && s < p.s + 12 && S.B.V > 50) {
        sample(main, p.s, Q);
        S.cops.push(driver({ kind: 'cop', d: S.d - 14, x: p.x * (Q.wl - 1.4), V: 22, spec: { ...CARS.wedge, top: 83, accel: 21, grip: 24.5 }, mass: 1.5, w: 1.94, l: 4.7 }));
        S.chase = 0.001; S.lost = 0; S.bust = 0;
        emit({ type: 'police' });
      }
    }
    if (!S.cops.length) return;
    S.chase += dt;
    let near = 1e9, held = false;
    for (const K of S.cops) {
      const g = S.d - K.d;
      near = Math.min(near, g);
      const cap = S.B.V < 17 && g < 40 ? (g < 4 ? 0 : g * 0.9) : g < 5 ? S.B.V + 2.5 : g < 26 ? S.B.V + 7 + g * 0.2 : 999;
      stepDriver(K, dt, 0.955 * (g > 60 ? 1.03 : 1), cap);
      if (Math.abs(g) < 13 && S.B.V < 17 && !S.pi) held = true;
    }
    if (S.count <= 0 && !S.over) {
      S.bust = clamp(S.bust + (held ? dt / 2.1 : -dt * 0.8), 0, 1);
      if (S.bust >= 1) { end('busted'); return; }
    }
    if (S.chase > 14 && S.cops.length === 1 && near < 90 && diff().pace > 0.92) {
      S.cops.push(driver({ kind: 'cop', d: S.d - 90, x: 0, V: S.B.V, spec: S.cops[0].spec, mass: 1.5, w: 1.94, l: 4.7 }));
    }
    S.lost = near > 140 ? S.lost + dt : 0;
    if ((S.lost > 1.6 || S.chase > 34) && !S.over) { S.cops = []; S.chaseCd = 40; S.bust = 0; S.chase = 0; S.escaped++; S.boost = Math.min(1, S.boost + 0.4); emit({ type: 'escaped' }); }
  }

  // ------------------------------------------------------------------ contact: two boxes, shared momentum, a little bounce
  function hurt(amount) {
    if (!rules().damage || mode !== 'play' || S.over || S.done) return 0;
    if (S.safe > 0) amount *= 0.25;
    const a = amount * S.car.tough * diff().damage;
    S.hurtT = S.time;
    S.hp = Math.max(0, S.hp - a);
    if (S.hp <= 0) end('wreck');
    return a;
  }
  function jolt(k) { if (cfg.effects !== 'reduced') { S.shake = Math.max(S.shake, k); } }

  function contact(o, dt) {
    const B = S.B, ds = o.d - S.d, dx = o.x - S.x, hl = (o.l + S.car.l) / 2, hw = (o.w + S.car.w) / 2;
    if (Math.abs(ds) >= hl || Math.abs(dx) >= hw) return;
    const os = hl - Math.abs(ds), ox = hw - Math.abs(dx);
    let vs = B.V * Math.cos(B.phi), vx = B.V * Math.sin(B.phi);
    const m1 = S.car.mass, m2 = o.mass, e = 0.18;
    const side = ox < os * 0.55 || Math.abs(ds) < hl * 0.55;
    let hit = 0;
    if (side) {
      const n = Math.sign(dx) || 1, rel = vx - o.vx;
      S.x -= n * ox * (m2 / (m1 + m2)); o.x += n * ox * (m1 / (m1 + m2));
      if (rel * n > 0) {
        const j = ((1 + e) * rel) / (1 / m1 + 1 / m2);
        vx -= j / m1; o.vx += j / m2; hit = Math.abs(rel);
        B.bRate += n * Math.min(2, hit * 0.12) * Math.sign(ds || 1);
        o.yawR = (o.yawR || 0) + n * Math.min(2.2, hit * 0.16) * -Math.sign(ds || 1);
      }
      vs -= Math.min(3, 1.2 + hit * 0.25) * dt * 8;                         // door to door costs a little, all the time
    } else {
      const n = Math.sign(ds) || 1, rel = vs - o.V;
      S.d -= S.pi ? 0 : n * os * (m2 / (m1 + m2)); o.d += n * os * (m1 / (m1 + m2)) + n * 0.02;
      if (rel * n > 0) {
        const j = ((1 + e) * rel) / (1 / m1 + 1 / m2);
        vs -= j / m1; o.V = Math.max(0, o.V + j / m2); hit = Math.abs(rel);
        const off = clamp(dx / hw, -1, 1);
        vx -= off * hit * 0.1 * (n > 0 ? 1 : 0); o.vx += off * hit * 0.16;
        o.yawR = (o.yawR || 0) + off * n * Math.min(3.4, hit * 0.13);
        B.bRate -= off * n * Math.min(1.6, hit * 0.05);
      }
    }
    if (B.V >= 0) { B.V = Math.max(0, Math.hypot(vs, vx)); if (B.V > 0.5) B.phi = Math.atan2(vx, Math.max(0.1, vs)); }
    const hard = hit > (side ? 3.2 : 7);
    if (hit > 1.5 && S.time - (o.lastHit || -9) > 0.4) {
      o.lastHit = S.time;
      const sev = clamp(hit / (side ? 12 : 42), 0.08, 1);
      const cost = hard ? hurt(side ? (hit - 3) * 0.006 : 0.03 + (hit - 7) / 210) : 0;
      if (hard) { S.hits++; B.drift = 0; if (o.kind !== 'rival' && o.kind !== 'cop') o.hit = 0.001; else o.hit = 0.5; S.safe = Math.max(S.safe, 1.2); if (S.launchBonus) S.launchBonus = 0; }
      jolt(0.1 + 0.5 * sev); if (hit > 16 && cfg.effects !== 'reduced') S.hitstop = 0.045;
      emit({ type: 'hit', sev, side, hard, cost, x: S.x + dx * 0.5, ds: ds * 0.5, who: o.name || o.kind, cop: o.kind === 'cop' });
    }
  }

  // ------------------------------------------------------------------ walls: they turn you along them and take speed, never stop you dead
  function walls(dt) {
    const B = S.B, path = paths[S.pi];
    if (S.pi) sample(path, S.bs, P); else sample(main, lapS(), P);
    const head = B.phi + B.beta, half = S.car.w / 2 + Math.abs(Math.sin(head)) * S.car.l * 0.36;
    const right = P.wr + WALL - half, left = -(P.wl + WALL - half);
    S.wallT = Math.max(0, S.wallT - dt);
    let side = 0;
    if (S.x > right) { S.x = right; side = 1; } else if (S.x < left) { S.x = left; side = -1; }
    if (side) {
      const into = B.V * Math.sin(B.phi) * side;
      if (into > 0.05) {
        const sev = clamp(into / 20, 0, 1);
        if (into > 1.6) {
          B.V *= 1 - Math.min(0.5, 0.012 * into + 0.0012 * into * into);
          B.phi = -B.phi * (0.12 + 0.1 * sev);
          B.bRate -= side * Math.min(3.4, into * 0.26);                      // the nose is thrown off the wall
          if (B.drift && into > 5) B.drift = 0;
          B.lat *= 0.2;
          if (S.wallT <= 0) {
            const cost = into > 8 ? hurt(0.02 + (into - 8) * 0.008) : 0;
            if (into > 8) S.hits++;
            jolt(0.06 + 0.5 * sev); if (into > 13 && cfg.effects !== 'reduced') S.hitstop = 0.04;
            emit({ type: 'wall', side, sev, cost, x: S.x + side * half });
            S.wallT = 0.25;
          }
        } else B.phi = 0;
      }
      B.V = Math.max(Math.min(B.V, 6), B.V - (2.5 + 0.075 * B.V) * dt);        // scraping along
      S.wall = side;
    } else S.wall = 0;
    S.kerb = S.x > P.wr - 0.9 || S.x < -(P.wl - 0.9);
  }

  // ------------------------------------------------------------------ the end of a run
  function end(reason) {
    if (S.over || S.done) return;
    S.reason = reason;
    if (reason === 'wreck' || reason === 'busted') { S.over = true; S.B.drift = 0; } else S.done = true;
    const r = {
      type: S.over ? 'over' : 'complete', reason, mode: cfg.mode, pos: S.pos, field: S.field, time: S.raceT, laps: S.lapTimes.slice(), bestLap: S.lapTimes.length ? Math.min(...S.lapTimes) : 0,
      splits: S.allSplits.map((a) => a.slice()), files: S.files, found: S.found.slice(), top: S.top, dist: S.dist, drift: S.driftBest, nearMisses: S.nearMisses, hits: S.hits, escaped: S.escaped,
      standings: standings(), rec: bestRec(), car: cfg.car,
    };
    emit(r);
  }
  /** the path of the quickest lap of this run: next time it is your ghost */
  function bestRec() { let b = -1; S.lapTimes.forEach((t, i) => { if (b < 0 || t < S.lapTimes[b]) b = i; }); return b < 0 ? null : S.recs[b] || null; }
  /** everyone still on the road when you cross the line gets the time their pace points to, so the table always says by how much */
  function standings() {
    const len = S.laps * L, home = (r) => r.home || (S.reason === 'finish' && len && r.d > len * 0.5 ? (S.raceT * len) / Math.min(r.d, len - 0.5) : 0);
    const rows = S.rivals.map((r) => ({ name: r.name, d: r.d, home: home(r) }));
    rows.push({ name: 'YOU', you: true, d: S.d, home: S.reason === 'finish' ? S.raceT : 0 });
    return rows.sort((a, b) => (a.home && b.home ? a.home - b.home : b.d - a.d));
  }

  // ------------------------------------------------------------------ the demo driver behind the home page and Night Shift
  function stepAttract(dt) {
    const A = S.auto, cap = Math.max(12, MAX * (cfg.cruise || 0.86));
    gather();
    stepDriver(A, dt, 0.8, cap);
    const B = S.B;
    const a = (A.V - B.V) / dt;
    B.long += (clamp(a, -20, 12) - B.long) * (1 - Math.exp(-dt * 5));
    S.d = A.d; S.x = A.x; B.V = A.V; B.phi = Math.atan2(A.vx, Math.max(8, A.V)); B.beta = A.beta * 0.5;
    sample(main, S.d, P);
    B.lat = P.k * A.V * A.V; B.steer = clamp(P.k * 26 + A.vx * 0.05, -1, 1);
    B.roll = A.roll; B.pitch += (clamp(B.long / 30, -1, 1) * 0.03 - B.pitch) * dt * 5;
    B.throttle = A.brake ? 0 : 0.6; B.brake = A.brake ? 0.6 : 0;
    B.rpm = 0.4 + 0.4 * (A.V / 80); B.gear = clamp(1 + (A.V / 14 | 0), 1, 6);
    S.brakeLight = A.brake; S.boost = 0.4 + 0.4 * (A.V / 80);
    S.wetNow = !!(WEATHER[cfg.weather] || WEATHER.clear).rain; S.wet = S.wetNow && !S.tunnel;
    stepTraffic(dt); spawnTraffic();
    settle();
  }

  // ------------------------------------------------------------------ step
  function step(dt) {
    S.time += dt;
    if (S.flash > 0) S.flash -= dt;
    if (S.shake > 0) S.shake = Math.max(0, S.shake - dt * (0.6 + S.shake * 2));
    if (S.hitstop > 0) { S.hitstop -= dt; return; }
    if (S.safe > 0) S.safe -= dt;
    if (S.hp < 1 && !S.over && S.time - (S.hurtT || 0) > 6) S.hp = Math.min(1, S.hp + dt * 0.012); // clean driving mends it, slowly
    if (mode !== 'play') { stepAttract(dt); return; }

    const B = S.B, R = rules(), W = WEATHER[cfg.weather] || WEATHER.clear;
    S.wetNow = !!W.rain;
    S.tunnel = inTunnel(S.pi, S.d);
    S.wet = S.wetNow && !S.tunnel;

    // ---- controls
    inp.steer = clamp((input.right ? 1 : 0) - (input.left ? 1 : 0) + input.axis, -1, 1);
    const auto = input.auto;
    inp.brake = Math.max(input.down ? 1 : 0, input.brake);
    inp.throttle = Math.max(input.up ? 1 : 0, input.throttle, auto && inp.brake < 0.3 ? 1 : 0);
    inp.hand = input.hand; inp.boost = input.boost;

    // ---- the lights: be on the throttle as the last one goes out and you get the jump
    if (S.count > 0) {
      const press = (input.up || input.throttle > 0.5 || input.boost), was = S.wasPress;
      if (press && !was) S.launchAt = S.count;
      if (!press) S.launchAt = -1;
      S.wasPress = press;
      S.count -= dt;
      const n = Math.ceil(S.count);
      if (n !== S.lastCount && n >= 1 && n <= 3) emit({ type: 'count', n });
      S.lastCount = n;
      B.throttle = inp.throttle; B.rpm += ((press ? 0.72 + 0.1 * Math.sin(S.time * 30) : 0.16) - B.rpm) * dt * 8;
      if (S.count <= 0) {
        S.launch = S.launchAt > 0 && S.launchAt <= 0.62 ? 'perfect' : S.launchAt > 0 && S.launchAt <= 1.1 ? 'good' : '';
        if (S.launch) { B.kick = S.launch === 'perfect' ? 0.45 : 0.2; S.boost = Math.min(1, S.boost + (S.launch === 'perfect' ? 0.3 : 0.12)); B.V = S.launch === 'perfect' ? 2.6 : 1.2; }
        S.held = press;
        emit({ type: 'go', launch: S.launch });
      }
    } else if (!R.rolling && !S.launch && !S.held && S.raceT < 0.35 && (input.up || input.throttle > 0.5 || input.boost)) { // a beat late still counts: that is what 'as the lights turn green' means to a hand
      S.launch = S.raceT < 0.18 ? 'perfect' : 'good'; S.held = true;
      B.kick = Math.max(B.kick, S.launch === 'perfect' ? 0.45 : 0.2); S.boost = Math.min(1, S.boost + (S.launch === 'perfect' ? 0.3 : 0.12)); B.V = Math.max(B.V, S.launch === 'perfect' ? 2.6 : 1.2);
      emit({ type: 'launch', launch: S.launch });
    }
    const racing = S.count <= 0 && !S.over && !S.done, timed = racing && !S.roll; // racing = you may drive, timed = the clock runs
    if (timed) { S.raceT += dt; S.lapT += dt; }
    if (S.over) S.overT += dt;
    if (S.done) S.doneT += dt;

    if (!racing) {
      inp.steer = 0; inp.hand = false; inp.boost = false;
      if (S.count > 0) { inp.throttle = 0; inp.brake = 0; }
      else if (S.done) { inp.throttle = B.V < 34 ? 0.4 : 0; inp.brake = B.V > 46 ? 0.35 : 0; }
      else { inp.throttle = 0; inp.brake = S.reason === 'busted' ? 1 : 0.55; }
    }

    // ---- the car
    env.grip = W.grip < 1 && !S.wet ? 1 : W.grip; env.brake = S.wet ? W.brake : 1;
    if (S.pi) { env.grip *= 1.5; S.boost = Math.min(1, S.boost + dt * 0.1); } // rough old tarmac off the main road: it bites, and it fills the tank
    if (S.kerb) env.grip *= 0.95;
    env.k = P.k; env.x = S.x; env.draft = S.draft; env.boost = S.boost; env.canBoost = racing; env.locked = !racing;
    env.assist = !!cfg.assist || !!R.assist || !racing;
    env.aim = S.pi ? 0 : clamp(lineAt(S.d + B.V * 0.5) * 0.7, -P.wl + 2.4, P.wl - 2.4);
    env.top = R.assist && cfg.mode === 'zen' ? 0.78 : 1;
    ev.drift = false; ev.driftEnd = 0; ev.kick = 0; ev.shift = 0;
    if (S.count <= 0) stepBody(B, inp, env, dt, ev);
    S.brakeLight = inp.brake > 0.2;
    if (B.boosting) S.boost = Math.max(0, S.boost - dt * 0.36);
    if (B.drift) { S.boost = Math.min(1, S.boost + dt * 0.3 * (B.slip / 0.45) * (B.V / 42) * S.car.charge); S.driftBest = Math.max(S.driftBest, B.driftT); S.driftTotal += dt; }
    if (ev.shift) emit({ type: 'shift', up: ev.shift > 0 });
    if (ev.drift) emit({ type: 'drift' });
    if (ev.driftEnd > 0.7) emit({ type: 'drift-end', t: ev.driftEnd, kick: ev.kick });

    // ---- move along the road
    const c = Math.cos(B.phi) * B.V / Math.max(0.35, 1 - S.x * P.k);
    S.x += B.V * Math.sin(B.phi) * dt;
    const d0 = S.d;
    if (S.pi) {
      const b = branches[S.pi - 1], base = Math.floor((S.d - b.s0 + 1) / L) * L;
      S.bs = Math.max(0, S.bs + c * dt);
      if (S.bs >= b.path.L) { S.d = base + b.s1 + (S.bs - b.path.L); S.x += b.o1; S.pi = 0; S.bs = 0; B.kick = 0.7; S.boost = Math.min(1, S.boost + 0.35); emit({ type: 'rejoin', name: b.name }); } // a shortcut pays: out you come with a shove and a fuller tank
      else S.d = base + mainS(S.pi, S.bs);
    } else {
      S.d += c * dt;
      const s0 = wrap(d0), s1 = wrap(S.d);
      for (let i = 0; i < branches.length; i++) {
        const b = branches[i];
        if (s0 < b.s0 && s1 >= b.s0) {
          const mid = P.wl + 0.6; // the nose of the split
          if (Math.abs(S.x - mid) < S.car.w / 2 + 0.35) { // clipped it: glance off to the nearer side
            const to = S.x >= mid ? 1 : -1; S.x = mid + to * (S.car.w / 2 + 0.7);
            B.V *= 0.72; B.bRate += to * 2; const cost = hurt(0.08); jolt(0.5); emit({ type: 'wall', side: -to, sev: 0.7, cost, x: mid });
          }
          if (S.x > mid) { S.pi = i + 1; S.bs = s1 - b.s0; S.x -= b.o0; emit({ type: 'fork', name: b.name, i: S.pi }); }
        }
      }
    }
    const moved = S.d - d0;
    if (S.roll && S.d >= 0) { S.roll = false; emit({ type: 'go', launch: '', rolling: true }); }
    if (racing) S.dist += Math.max(0, B.V * dt);
    S.top = Math.max(S.top, B.V);
    walls(dt);

    // ---- everyone else
    gather();
    stepTraffic(dt); spawnTraffic();
    if (S.rivals.length) stepRivals(dt);
    stepPolice(dt);
    if (S.over && S.reason === 'busted') return;

    // ---- wake, contact, close passes
    let wake = 0;
    if (!S.pi) {
      for (const o of others) {
        if (o.me) continue;
        const g = o.d - S.d;
        if (g > 5 && g < 44 && Math.abs(o.x - S.x) < 1.7 && B.V > 28 && o.V > 14) wake = Math.max(wake, 1 - (g - 5) / 60);
        if (Math.abs(g) < 9) contact(o, dt);
        if (racing && o.kind !== 'cop' && !o.hit && !o.passed && g < 0 && g > -6 && B.V - o.V > 12) {
          o.passed = true;
          if (Math.abs(o.x - S.x) - (o.w + S.car.w) / 2 < 0.95 && S.time - (o.lastHit || -9) > 1) { S.nearMisses++; S.boost = Math.min(1, S.boost + 0.1); emit({ type: 'nearmiss', side: Math.sign(o.x - S.x) }); }
        }
      }
      // rivals and cruisers also lean on each other and on traffic
      for (let i = 0; i < others.length; i++) for (let j = i + 1; j < others.length; j++) {
        const a = others[i], b = others[j];
        if (a.me || b.me) continue;
        const gd = b.d - a.d, gx = b.x - a.x, hl = (a.l + b.l) / 2, hw = (a.w + b.w) / 2;
        if (Math.abs(gd) < hl && Math.abs(gx) < hw) {
          if (hw - Math.abs(gx) < hl - Math.abs(gd)) { const n = (Math.sign(gx) || 1) * (hw - Math.abs(gx)) / 2; a.x -= n; b.x += n; }
          else { const n = Math.sign(gd) || 1, m = (a.V + b.V) / 2, q = (hl - Math.abs(gd)) / 2; a.d -= n * q; b.d += n * q; if ((a.V - b.V) * n > 0) { a.V = m - n; b.V = m + n; } }
        }
      }
    }
    if (wake > 0 && racing) { S.draft = Math.min(1, S.draft + dt * 1.5 * wake); S.boost = Math.min(1, S.boost + dt * 0.1); } else S.draft = Math.max(0, S.draft - dt * 1.4);

    // ---- things in the shortcuts
    for (const k of S.blocks) {
      if (k.gone > 0) { k.gone += dt; continue; }
      if (k.p !== S.pi) continue;
      const g = k.s - S.bs, dx = k.x - S.x;
      if (Math.abs(g) < (k.l + S.car.l) / 2 && Math.abs(dx) < (k.w + S.car.w) / 2) {
        if (k.soft) { k.gone = 0.001; k.vs = B.V; k.vx = Math.sign(dx || 1); B.V *= 0.9; B.bRate -= Math.sign(dx || 1) * 0.8; jolt(0.22); emit({ type: 'smash', kind: k.kind, x: k.x, s: k.s, p: k.p }); }
        else {
          const oxx = (k.w + S.car.w) / 2 - Math.abs(dx), oss = (k.l + S.car.l) / 2 - Math.abs(g), n = Math.sign(dx) || 1;
          if (oxx < oss * 1.6) { // along its side
            S.x -= n * oxx; const into = B.V * Math.sin(B.phi) * n; if (into > 0) { B.phi = -B.phi * 0.2; B.V *= 1 - Math.min(0.3, into * 0.02); }
            if (S.wallT <= 0) { S.wallT = 0.3; emit({ type: 'wall', side: n, sev: clamp(into / 16, 0.1, 1), cost: into > 7 ? hurt(0.05) : 0, x: S.x + n }); jolt(0.2); }
          } else { // nose first
            S.x -= n * (oxx + 0.1); const cost = hurt(0.05 + B.V / 420); B.V *= 0.45; B.bRate -= n * 2.5; S.hits++; jolt(0.55); emit({ type: 'wall', side: n, sev: 1, cost, x: k.x });
          }
        }
      }
    }

    // ---- case files
    if (racing && R.files) for (let i = 0; i < TOTAL_FILES; i++) {
      const f = FILE_SPOTS[i];
      if (f.p !== S.pi || S.found.includes(i)) continue;
      const g = f.p ? f.s - S.bs : wrap(f.s - S.d + L / 2) - L / 2;
      if (Math.abs(g) < 3.2 && Math.abs(f.x - S.x) < 1.25 + S.car.w / 2) {
        S.found.push(i); S.files++;
        S.hp = Math.min(1, S.hp + 0.14); S.boost = Math.min(1, S.boost + 0.2);
        emit({ type: 'casefile', n: S.files, idx: i });
        if (S.files === TOTAL_FILES && !S.laps) end('files');
      }
    }

    // ---- laps, splits, position
    if (timed && moved > 0) {
      const s = S.d - (S.lap - 1) * L;
      while (S.sector < SECTORS.length && s >= SECTORS[S.sector].s) {
        S.splits.push(S.lapT);
        const last = S.sector === SECTORS.length - 1;
        emit({ type: 'split', i: S.sector, lap: S.lap, t: S.lapT, name: SECTORS[S.sector].name, last });
        S.sector++;
        if (last) {
          S.lapTimes.push(S.lapT); S.allSplits.push(S.splits); S.splits = []; S.sector = 0; S.recs.push(S.rec); S.rec = []; S.recT = 0;
          if (S.laps && S.lap >= S.laps) { rank(); end('finish'); break; }
          S.lap++; S.lapT = 0; emit({ type: 'lap', lap: S.lap, t: S.lapTimes[S.lapTimes.length - 1], final: S.lap === S.laps });
          break;
        }
      }
    }
    if (S.rivals.length && !S.done && !S.over) rank();

    // ---- your ghost
    if (R.ghost && timed && !S.done) {
      S.recT -= dt;
      if (S.recT <= 0) { S.recT += 0.1; S.rec.push(S.pi, Math.round((S.pi ? S.bs : S.d - (S.lap - 1) * L) * 10) / 10, Math.round(S.x * 100) / 100, Math.round((B.phi + B.beta) * 100) / 100); }
    }
    settle();
    if (((S.time * 15) | 0) !== (((S.time - dt) * 15) | 0)) signs();
  }

  function rank() {
    let p = 1;
    for (const r of S.rivals) if (r.d > S.d) p++;
    if (p !== S.pos && S.raceT > 3) {
      const up = p < S.pos;
      if (S.time - (S.posT || -9) > 1.2) { const o = S.rivals.filter((r) => Math.abs(r.d - S.d) < 12)[0]; emit({ type: up ? 'overtake' : 'overtaken', pos: p, who: o ? o.name : '' }); S.posT = S.time; }
    }
    S.pos = p;
  }

  // what is coming: the next corner with the speed it wants, and the next fork
  function signs() {
    const s = lapS(), V = S.B.V;
    S.corner = null; S.fork = null;
    if (S.pi) return;
    const reach = Math.max(70, V * 2.6);
    for (const c of corners) {
      let g = c.s - s; if (g < -L / 2) g += L;
      if (g < reach && s < c.mid && g > -40) {
        const can = Math.sqrt(gripAt(S.car, 40, env) * c.R * 1.12);
        S.corner = { dir: c.dir, level: c.level, dist: Math.max(0, g), can, brake: V > can * 1.04 && g < ((V * V - can * can) / (2 * S.car.brake * 0.72)) + V * 0.45 };
        break;
      }
    }
    for (const b of branches) { const g = b.s0 - s; if (g > 0 && g < 230) S.fork = { name: b.name, dist: g, in: S.x > P.wl * 0.6 }; }
  }

  // ------------------------------------------------------------------ the ghost
  function ghostPose(t, o) {
    if (!ghost) return null;
    const n = ghost.length / 4, f = t / 0.1, i = Math.floor(f);
    if (i >= n - 1 || t < 0) return null;
    const a = i * 4, b = a + 4, u = f - i;
    if (ghost[a] !== ghost[b]) { o.pi = ghost[a]; o.s = ghost[a + 1]; o.x = ghost[a + 2]; o.h = ghost[a + 3]; return o; }
    o.pi = ghost[a]; o.s = lerp(ghost[a + 1], ghost[b + 1], u); o.x = lerp(ghost[a + 2], ghost[b + 2], u); o.h = lerp(ghost[a + 3], ghost[b + 3], u);
    return o;
  }

  reset(opts.seed);
  return {
    S, input, step, reset, ghostPose, profile, standings,
    /** end a free run where you are */
    park() { if (S.count <= 0) end('park'); },
    setGhost(g) { ghost = g && g.length > 40 ? g : null; },
    hasGhost: () => !!ghost,
    get mode() { return mode; },
    setMode(m) { mode = m; },
    configure(c) {
      const carChanged = c.car && c.car !== cfg.car;
      cfg = { ...cfg, ...c };
      if (carChanged) { S.car = CARS[cfg.car] || CARS.wedge; S.B.car = S.car; if (S.auto) { S.auto.spec = S.car; S.auto.w = S.car.w; S.auto.l = S.car.l; } }
    },
    get config() { return cfg; },
  };
}
export { LINE_K };
