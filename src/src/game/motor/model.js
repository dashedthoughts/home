// The engine itself, worked out sample by sample. Pure: no Web Audio in here. The audio thread runs it (motor.worklet.js), and so can a test.
//
//   a cylinder opens        a short push of gas goes into its own pipe at the crank angle where it really happens. It runs to the collector and is thrown back
//                           and forth on the way, so its echoes arrive too: all of that is written ahead into a ring (fire)
//   the pipes behind        time, not angle: the pushes come closer together as the revs rise, but each stays as long as it is, and what rings goes on ringing at
//                           the same pitch. A long last pipe, three fixed resonances, the road under the bumper
//   the air                 is torn off by the flow, so the hiss swells with every push and never changes colour
//   the way in              the cylinders suck, and slam their valves on moving air: another set of pushes, another box that rings. Behind the car you hardly hear it, in the seat you do
//   over it                 valves, gears, a turbo with weight, what it lets go of, and fuel that lights in the pipe
//   a change of gear        moves revs, spark, throttle and metal together along the clock of that gearbox (shifting)
import { MOTORS, motorFor, revsAt } from './specs.js'; import { createHum, LONG } from './hum.js'; import { createGrowl } from './growl.js';

const R = 16384, M = R - 1, STEP = 16; // the rings, and how often the slow things are worked out
const PI2 = 2 * Math.PI, clamp = (x, a, b) => (x < a ? a : x > b ? b : x), smooth = (x) => x * x * (3 - 2 * x), dB = (x) => 10 ** (x / 20);

/** a bell in the spectrum: b0 b1 b2 a1 a2 */
function bell(out, at, f, q, db, sr) { const A = 10 ** (db / 40), w = (PI2 * Math.min(f, sr * 0.45)) / sr, a = Math.sin(w) / (2 * q), k = 1 / (1 + a / A); out[at] = (1 + a * A) * k; out[at + 1] = out[at + 3] = -2 * Math.cos(w) * k; out[at + 2] = (1 - a * A) * k; out[at + 4] = (1 - a / A) * k; }
/** what a band lets through, no louder than it came */
function band(out, at, f, q, sr) { const w = (PI2 * Math.min(f, sr * 0.45)) / sr, a = Math.sin(w) / (2 * q), k = 1 / (1 + a); out[at] = a * k; out[at + 1] = 0; out[at + 2] = -a * k; out[at + 3] = -2 * Math.cos(w) * k; out[at + 4] = (1 - a) * k; }
function low(out, at, f, q, sr) { const w = (PI2 * Math.min(f, sr * 0.45)) / sr, a = Math.sin(w) / (2 * q), c = Math.cos(w), k = 1 / (1 + a); out[at] = out[at + 2] = ((1 - c) / 2) * k; out[at + 1] = (1 - c) * k; out[at + 3] = -2 * c * k; out[at + 4] = (1 - a) * k; }

/** things of metal: [Hz, level, ms] each, and a scrape of noise [level, ms, how bright 0..1]; hold = ms to come up */
const METAL = {
  dogs: { ring: [[1900, 0.5, 5], [2850, 0.4, 4], [1240, 0.35, 6]], rub: [0.9, 4, 0.7] },
  engage: { ring: [[340, 0.8, 13], [610, 0.7, 11], [2500, 0.35, 9], [780, 0.4, 10]], rub: [0.8, 6, 0.5] },
  gate: { ring: [[2350, 0.5, 13], [3420, 0.42, 11], [4730, 0.26, 9], [315, 0.45, 8], [630, 0.5, 8]], rub: [0.7, 3, 0.8] },
  home: { ring: [[2050, 0.6, 14], [2980, 0.45, 12], [4100, 0.28, 9], [315, 0.6, 9], [630, 0.65, 9]], rub: [0.9, 4, 0.7] },
  clunk: { ring: [[230, 0.8, 12], [390, 0.6, 10], [560, 0.35, 8]], rub: [0.5, 5, 0.2] },
  clutch: { ring: [[150, 0.8, 14], [260, 0.3, 9]], rub: [0.25, 4, 0.12] },
  thud: { ring: [[84, 1.5, 24], [128, 1, 18], [210, 0.4, 12]], rub: [0.4, 6, 0.1] },
  tick: { ring: [[3350, 0.6, 2.4], [4100, 0.4, 2]], rub: [0.6, 1.6, 0.9] },
};

export function createMotor(rate, opts = {}) {
  const sr = rate, light = !!opts.light, dt = STEP / sr, W = new Float64Array(64), ms = sr / 1000; // W = everything a sample hands to the next
  const pushA = new Float32Array(R), pushB = new Float32Array(R), suck = new Float32Array(R), bang = new Float32Array(R), metal = new Float32Array(R), tail = new Float32Array(R), far = new Float32Array(R);
  const c = new Float64Array(45); // the resonances: 3 behind, 2 in the way in, 1 valves, 1 the roof, 1 the cabin's own boom, 1 spare
  let seed = (opts.seed || 1) | 0; const rnd = () => { seed = (Math.imul(seed, 1664525) + 1013904223) | 0; return (seed >>> 0) / 4294967296; }, bellish = () => (rnd() + rnd() + rnd() - 1.5) * 1.41; // the second one: mean 0, spread about 0.7
  let m = null, id = '', next = null, own = [], ev = [], at = 0, pos = 0, G = 1, D = 1, awake = false;
  // what was asked for, and what is heard
  const want = { rpm: 0, load: 0, V: 0, spool: -1, gear: 1, limit: 0, deep: 0, on: 0, boost: 0, brake: 0, every: 1 / 60 }; // every = s between two messages
  let r1 = 0, r2 = 0, load = 0, V = 0, on = 0, spool = 0, wind = 0, heard = 0, strength = 1, tone = 0, wild = 0, wander = 0, swing = 0, sh = null, limT = 0, limOff = false, dip = 0, fuel = 0, was = 0, off = 0, gearHz = 1, time = 0, quietK = 0;
  let owed = [], sinceBang = 1, puff = null, swell = 0, airUp = 0, flow = 0.3, down = 0, foot = 0, jolt = 0, lax = 0;
  const slow = new Float64Array(3), clockNow = () => time; let hum = null, left = 0; const made = new Map(); let stood = 0; const ask = {}; let shown = 0;

  function sit(name, spec) {
    m = spec || motorFor(name); id = name; at = 0; W.fill(0); for (const r of [pushA, pushB, suck, bang, metal, tail, far]) r.fill(0);
    let s = m.seed * 7919 + 13; const draw = () => (s = (s * 16807) % 2147483647) / 2147483647, spread = () => (draw() + draw() + draw() + draw() + draw() + draw() - 3) * 1.414; // the same engine every time
    const span = m.turns * 360, n = m.cyl.length, two = m.pipe.length > 2 ? (p) => (p % m.pipe.length >= m.pipe.length / 2 ? 1 : 0) : (p) => p % 2; ev = [];
    own = m.cyl.map(([deg, p, L], i) => { const [w, x] = m.pipe[p % m.pipe.length]; return { a: w * (1 + spread() * m.skew[0]), late: (spread() * m.skew[1]) / 360, side: two(p), first: ((L + x + 0.4) / 560) * sr, back: ((2 * L) / 560) * sr, breath: (1 + spread() * 0.1) * (two(p) ? m.lung ?? 1 : 1), deg, i, off: 0 }; });
    { const [un, bank] = m.over; for (const o of own) o.off = un * spread() + (o.side ? -bank : bank); } // foot off nothing presses the cylinders into line any more: each goes its own way, and one bank fades before the other
    for (const o of own) { ev.push({ a: (((o.deg + 40) % span) / span), kind: 0, o }); ev.push({ a: ((o.deg + 40 + (m.rotary ? 400 : 310)) % span) / span, kind: 1, o }); if (m.valves[0] && !light) { ev.push({ a: ((o.deg + 40 + 250) % span) / span, kind: 2, o }); ev.push({ a: ((o.deg + 40 + 545) % span) / span, kind: 2, o }); } }
    ev.sort((x, y) => x.a - y.a); G = sr / (PI2 * m.fc); D = Math.min(R - 8, Math.round(sr / m.tail[0]));
    m.ring.forEach(([f, q, g], i) => bell(c, i * 5, f, q, g, sr)); for (let i = 0; i < 2; i++) { const [f, q, g] = m.intake[2 + i]; bell(c, 15 + i * 5, f, q, g + 4, sr); }
    band(c, 25, m.valves[1], 1.3, sr); low(c, 30, m.seat[0], 0.65, sr); bell(c, 35, 118, 2.2, 6, sr);
    r1 = r2 = heard = revsAt(m, want.rpm); load = tone = want.load; spool = wind = 0; sh = null; owed = []; puff = null; swell = airUp = 0; was = want.load; off = 0; fuel = 0; limT = 0; strength = 1; foot = 0; for (let i = 0; i < 3; i++) slow[i] = 0;
    stood = left = 0; if (m.hum) { const kind = m.hum.growls ? createGrowl : createHum; hum = made.get(kind) || kind(sr, opts.seed || 1); made.set(kind, hum); hum.reset(); }
  }

  // ---- things that happen
  /** a soft bump written into a ring, `when` samples from now, its area 1 */
  function bump(ring, when, half, a) { if (half < 1.1) half = 1.1; const from = Math.ceil(when - half), to = Math.floor(when + half), k = (a * 0.9375) / half, inv = 1 / half; for (let i = from; i <= to; i++) { const x = (i - when) * inv, y = 1 - x * x; ring[(pos + i) & M] += k * y * y; } }
  function fire(o, ago) {
    const rough = wild, perRev = sr * 60 / heard; let a = o.a * (1 + rough * bellish()) * (1 + lax * o.off) * strength, late = 0;
    if (m.miss && heard < 2600) { const p = m.miss * clamp((2600 - heard) / 900, 0, 1) * (1 - 0.6 * load); if (rnd() < p) a *= 0.12 + 0.25 * rnd(); }
    late = (o.late + rough * 0.02 * bellish()) * perRev; if (late < -o.first) late = -o.first;
    const t0 = o.first - ago + late + 2 * ms, half = ms * m.snap * (1 + 0.8 * (1 - tone)) * (0.85 + 0.5 * rnd()), ring = o.side ? pushB : pushA;
    bump(ring, t0, half, a); let g = a; const many = light ? 2 : 4; for (let k = 1; k <= many; k++) { g *= -m.echo; bump(ring, t0 + k * o.back, half * (1 + 0.4 * k), g); }
    const push = Math.min(perRev * 0.2, R * 0.2); bump(ring, t0 + push * 0.9, push, a * 0.34 * (1 - (1 - m.over[2]) * lax)); // and then the piston drives out what is left
    // unburnt fuel that finds a flame
    if (owed.length && owed[0].t <= time && sinceBang > owed[0].gap) { const q = owed[0]; boom(o.first - ago, q); sinceBang = 0; if (--q.n <= 0) owed.shift(); }
  }
  function draw(o, ago) { const per = sr * 60 / heard, a = o.breath * (0.35 + 0.65 * tone) * flow * (1 + wild * bellish()), half = Math.min(per * 0.27, R * 0.2); bump(suck, half - ago + 1, half, -a * 1.3); bump(suck, 2 * half - ago + ms, ms * 0.45, a * 0.5); }
  /** a bang in the pipe: a jolt and a tearing noise, both dying away */
  function boom(when, { lv, hz, hard, ms: len }) {
    const n = Math.min(R - 4000, Math.ceil(len * ms * 5)), k = Math.exp(-1 / (len * ms)), up = Math.max(4, ms * (1.1 - 0.85 * hard)), kn = 1 - Math.exp((-PI2 * hz * (1.2 + 3 * hard)) / sr), f = (PI2 * hz * (0.85 + 0.3 * rnd())) / sr, a = lv * (0.75 + 0.5 * rnd()), start = Math.max(0, Math.round(when)); let y = 0, y2 = 0, e = 1, ph = 0;
    for (let i = 0; i < n; i++) { y += kn * (rnd() * 2 - 1 - y); y2 += kn * 0.1 * (y - y2); const q = i < up ? smooth(i / up) : 1; ph += f * (1 - 0.35 * i / n); bang[(pos + start + i) & M] += a * q * e * (1 - i / n) * ((y - y2) * (1.5 + 1.2 * (1 - hard)) + (1 - 0.65 * hard) * Math.sin(ph)); e *= k; }
  }
  function strike(kind, lv, when = 0) {
    const q = METAL[kind]; if (!q) return; const start = Math.round(when), way = 0.94 + 0.12 * rnd(), n = Math.min(R - 2000, Math.round(ms * 5 * Math.max(...q.ring.map((x) => x[2]))));
    for (const [hz, a, len] of q.ring) { if (hz * way > sr * 0.45) continue; const w = (PI2 * hz * way) / sr, r = Math.exp(-1 / (len * ms)), k = 2 * r * Math.cos(w), rr = r * r; let y1 = 0, y2 = 0, x = a * lv * Math.sin(w) * (0.85 + 0.3 * rnd()); for (let i = 0; i < n; i++) { const y = k * y1 - rr * y2 + (i === 0 ? x : 0); y2 = y1; y1 = y; metal[(pos + start + i) & M] += y; } }
    { const [a, len, bright] = q.rub, r = Math.exp(-1 / (len * ms)), kl = 0.06 + 0.6 * bright, up = ms * 0.35, N = Math.min(n, Math.round(len * ms * 6)); let e = a * lv, y = 0, z = 0; for (let i = 0; i < N; i++) { y += kl * (rnd() * 2 - 1 - y); z += 0.04 * (y - z); metal[(pos + start + i) & M] += (y - z) * e * Math.min(1, i / up) * (1 - i / N); e *= r; } }
  }
  const owe = (t, n, k = m.pops, db = k.db, gap = 0.0145) => { if (n > 0) owed.push({ t, n, gap, lv: 0.62 * dB(db - 8), hz: k.hz, hard: k.hard, ms: k.ms }); owed.sort((a, b) => a.t - b.t); };
  const letGo = (half = 1) => { const d = m.dump; if (!d || spool < 0.4) return; if (d.kind !== 'flutter') puff = { ...d, t: 0, lv: d.lv * half * spool, kind: 'blow' }; if (d.kind !== 'blow') { const p = { kind: 'flutter', t: d.kind === 'both' ? -0.09 : 0, n: d.n[0] + Math.floor(rnd() * (d.n[1] - d.n[0] + 1)), gap: d.gap, lv: d.lv * half * spool, hits: Array.from({ length: 8 }, () => 0.5 + 0.5 * rnd()) }; if (puff && d.kind === 'both') puff.then = p; else puff = p; } };

  /** a change of gear: { up, was, now = revs 0..1 before and after, cut = s without drive, usual = the same on an ordinary one, load, pace = how fast time runs } */
  function shift(e) {
    if (!m || m.hum) return; /* no gears, nothing to change */ for (const k in e) if (typeof e[k] === 'number' && !Number.isFinite(e[k])) return; const p = e.up ? m.up : m.down, k = e.cut && e.usual ? clamp(e.cut / e.usual, 0.3, 2) : 1, from = heard > 0 ? heard : revsAt(m, e.was ?? want.rpm), to = revsAt(m, e.now ?? want.rpm);
    sh = { p, up: !!e.up, k, t: 0, from, to, pace: e.pace || 1, hard: e.up ? clamp((e.load ?? load) * (0.35 + 0.65 * clamp((from / m.red - 0.45) / 0.4, 0, 1)), 0, 1) : clamp((from / m.red - 0.25) / 0.35, 0, 1), clacks: m.first && e.up && want.gear < 2 /* the change is told before the new gear is */ ? p.clacks.map(([t, kind, lv, sc]) => [t, kind, lv * m.first[2], sc]) : [...p.clacks], bursts: 0, done: false, gone: false };
    for (const q of owed) q.n = 0; owed = [];
  }
  /** the revs, the spark and the pedal `t` ms into the change. Sets strength, tone and wild for the pushes that follow; answers the revs */
  function shifting(dial, s) {
    const { p, k } = s, t = s.t * 1000; let rev = dial, S = 1, L = load, grow = 0;
    if (s.up) {
      const f = p.scale ? k : 1, a = p.hold * f, b = Math.max(a + 22, p.land * f), low2 = s.to * (1 - p.under), end = b + p.settle, x = clamp((t - a) / (b - a), 0, 1);
      if (t < b) rev = s.from + (low2 - s.from) * (p.line ? x : p.steep ? 1 - (1 - x) ** 2 : smooth(x)); else if (t < end) rev = low2 + (s.to - low2) * smooth((t - b) / p.settle); else { const span = 150 + Math.min(700, (2600 * Math.abs(dial - s.to)) / s.to); const w = smooth(clamp((t - end) / span, 0, 1)); rev = s.to + (dial - s.to) * w; if (w >= 1) s.done = true; }
      const [h0, h1, deep, back] = p.hole, z = Math.max(h0 + 12, h1 * (p.scale || p.box === 'twin' ? k : 1)), need = 0.25 + 0.75 * s.hard, d = 1 - (1 - deep) * need;
      const g = t < h0 ? 1 : t < z ? 1 + (d - 1) * Math.min(1, (t - h0) / 6) : t < z + back ? d + (1 - d) * ((t - z) / back) : 1; S = g; if (p.dim) L = load * (1 - p.dim * (1 - (g - d) / Math.max(0.01, 1 - d)) * (g < 1 ? 1 : 0));
      if (t >= b && p.shake) { const u = t - b; rev *= 1 - p.shake * s.hard * Math.sin((PI2 * u) / 88) * Math.exp(-u / 80); } // the shafts wind up and swing back
      if (t >= z) { const u = t - z; if (p.rough && u < p.rough[1]) grow = p.rough[0] * s.hard * (1 - u / p.rough[1]); if (p.swell && u < p.swell[1]) S *= 1 + (dB(p.swell[0] * s.hard) - 1) * Math.sin(Math.PI * Math.min(1, u / p.swell[1] + 0.12)); airUp = p.air && u < p.air[1] ? dB(p.air[0] * s.hard) - 1 : 0; }
      const q = p.burst; if (q && !s.bursts && t >= z + q.at) { s.bursts = 1; if (s.hard > 0.45 && rnd() < q.p) owe(time, q.n[0] + Math.floor(rnd() * (q.n[1] - q.n[0] + 1)), q, q.db - 6 * (1 - s.hard) + 3 * (rnd() - 0.5), q.gap / 1000); }
      if (p.dump && !s.gone && t > p.dump) { s.gone = true; if (s.hard > 0.4) letGo(p.puff || 1); } if (p.sag) dip = p.sag * Math.sin(Math.PI * clamp(t / 320, 0, 1));
      for (const q2 of s.clacks) if (!q2.hit && t >= q2[0] * (q2[3] ? k : 1)) { strike(q2[1], q2[2]); s.clacks = s.clacks.filter((x2) => x2 !== q2); break; }
    } else {
      const a = p.dip, b = a + p.up, e2 = b + p.back, peak = s.to * (1 + p.over);
      if (t < a) { rev = s.from * (1 - 0.03 * (t / a)); L = 0; S = 0.7; } else if (t < b) { const x = (t - a) / p.up, y = smooth(Math.min(1, (t - a) / Math.min(65, p.up))), s0 = a ? 0.7 : 1; rev = s.from + (Math.max(peak, s.from) - s.from) * smooth(x); L = Math.max(load, p.load * y); S = s0 + (1.25 - s0) * y; } else { const x = clamp((t - b) / p.back, 0, 1); rev = peak + (dial - peak) * smooth(x); S = 1 + 0.25 * Math.max(0, 1 - x * 3); L = Math.max(load, p.load * Math.max(0, 1 - x * 3)); if (t >= e2) s.done = true; }
      if (!s.bursts && t > b + 30) { s.bursts = 1; let n = p.pops[0] + Math.floor(rnd() * (p.pops[1] - p.pops[0] + 1)); if (p.bang && rnd() < p.bang) n = Math.max(1, n); if (s.hard > 0.25) owe(time, n, m.pops, m.pops.db - 3, 0.016 + 0.03 * rnd()); }
      for (const q2 of s.clacks) if (t >= q2[0]) { strike(q2[1], q2[2]); s.clacks = s.clacks.filter((x2) => x2 !== q2); break; }
    }
    s.t += dt * s.pace; strength = S; tone = L; wild += grow; jolt = grow; return rev;
  }

  // the slow things, three thousand times a second
  function slowly() {
    time += dt; sinceBang += dt; const k = 1 - Math.exp(-dt / clamp(0.6 * want.every, 0.011, 0.1)); /* few pictures a second: glide from one to the next instead of climbing stairs */ const dial = revsAt(m, want.rpm); r1 += (dial - r1) * k; r2 += (r1 - r2) * k; load += (want.load - load) * (1 - Math.exp(-dt / 0.018)); V += (want.V - V) * (1 - Math.exp(-dt / 0.03));
    if (!next) on += (want.on - on) * (1 - Math.exp(-dt / (want.on > on ? 0.025 : quietK || 0.1)));
    if (next) { slow[0] = 1; on *= 1 - Math.exp(-dt / 0.0001) ? 1 - dt / 0.004 : 1; if (on < 0.002) { const n = next; next = null; const keep = want.on; sit(n[0], n[1]); on = 0; want.on = keep; } }
    // at rest one turn is not quite like the next; foot down they nearly are
    const rest = clamp(1 - (r2 - m.idle) / (m.idle * 0.9), 0, 1); wild = m.wild[0] + (m.wild[1] - m.wild[0]) * (1 - load); wild += (m.wild[2] - wild) * rest; strength = 1; tone = load; dip = 0; airUp = 0;
    let rev = r2; jolt = 0; if (sh) { rev = shifting(r2, sh); if (sh.done) sh = null; } lax = (1 - tone) * (1 - 0.7 * rest);
    // the red line: the spark goes, the pipe keeps what it was given
    if (want.limit && !sh) { limT += dt * m.limit[0]; const x = limT % 1, cut = x < m.limit[1]; if (cut && !limOff) { limOff = true; if (rnd() < m.limit[3]) owe(time + (0.4 * m.limit[1]) / m.limit[0], 1 + Math.floor(rnd() * 2), m.pops, m.pops.db - 2, 0.014); } if (!cut) limOff = false; if (cut) { strength *= m.limit[2]; } down += ((cut ? 0.012 : 0) - down) * dt * 60; } else { limT = 0; limOff = false; down += (0 - down) * dt * 30; }
    // the foot comes off, and stays off a moment
    if (load > 0.5) { was = 1; off = 0; foot = Math.min(1, foot + dt * 3); if (owed.length && !sh && !want.limit) owed = owed.filter((q) => q.t <= time); } else if (load < 0.16 && was && !sh) { off += dt; if (off > 0.03) { was = 0; const r = r2 / m.red; letGo(); if (r > 0.5 && foot > 0.5) { const n = m.pops.groups[0] + Math.round(rnd() * (m.pops.groups[1] - m.pops.groups[0])); let t = time + 0.05 + 0.11 * rnd(); for (let i = 0; i < n; i++) { owe(t, 2 + Math.floor(rnd() * 3.4), m.pops, m.pops.db - 1.2 * i - 5 * (1 - clamp((r - 0.4) / 0.45, 0, 1)), 0.0132 + 0.004 * rnd()); t += 0.09 + (0.12 + 0.1 * i) * rnd(); } } foot = 0; } } else if (load > 0.16) off = 0;
    if (r2 < m.red * 0.33 && !sh) owed = [];
    // no engine holds its revs to a hair
    wander += (rnd() * 2 - 1 - wander) * dt * 7; swing += (wander - swing) * dt * 9; rev *= (1 + swing * (0.012 + 0.05 * rest)) * (1 - down) * (1 - 0.42 * want.deep); heard = Math.max(200, rev);
    const r = heard / m.red, boost = want.boost ? 1 : 0;
    // the turbo has weight: it is late up and later down, and its note is its own speed, not the engine's
    if (m.turbo) { const to = want.spool >= 0 ? want.spool : load * clamp((r - 0.2) / 0.4, 0, 1); spool += (to * (1 - dip) - spool) * (1 - Math.exp(-dt / (to > spool ? 0.1 : 0.07))); const race = Math.max(to * (0.7 + 0.3 * Math.min(1.05, r)), 0.25 * r) * (1 - dip) * (1 - 0.3 * Math.max(0, 1 - strength)); wind += (race - wind) * (1 - Math.exp(-dt / (race > wind ? 0.22 : 0.65))); }
    if (puff) { puff.t += dt; const q = puff, t = q.t * 1000; if (q.kind === 'blow') { const x = t / q.ms; slow[1] = q.from * (q.to / q.from) ** Math.min(1, x); slow[2] = x < 1.4 ? q.lv * Math.min(1, t / 12) * Math.exp(-2.6 * x * x) * (1 - x / 1.4) : 0; if (x >= 1.4) puff = q.then || null; else if (q.then && t > 90) { q.then.t = 0; puff = q.then; } } else { const i = Math.floor(t / q.gap), x = t < 0 ? 0 : (t - i * q.gap) / q.gap; slow[1] = 3800 - 500 * Math.min(1, t / (q.gap * q.n)); slow[2] = t < 0 || i >= q.n ? 0 : q.lv * q.hits[i % 8] * Math.min(1, x * 9) * Math.exp(-2.7 * x) * (1 - x ** 6); if (i >= q.n) puff = null; } } else slow[2] = 0;
    flow = (0.3 + 0.7 * tone) * (0.55 + 0.45 * Math.min(1, r)) * (1 + 0.15 * boost);
    if (m.first) { if (V < 0.25) stood = 1; else if (stood && V > 0.6 && load > 0.3) { stood = 0; strike(m.first[0], m.first[1]); } } // a big gearbox taking up the slack as it moves off
    // numbers for the samples
    const flap = m.flap ? m.flap[2] + (1 - m.flap[2]) * smooth(clamp((heard - m.flap[0]) / (m.flap[1] - m.flap[0]), 0, 1)) : 1; // a lid in the pipe that opens in the middle of the revs
    const idleSoft = 0.55 + 0.45 * (1 - rest), fc = m.fc * (0.6 + 0.4 * tone) * idleSoft * (1 + 0.25 * boost) * flap, n = m.n[1] + (m.n[0] - m.n[1]) * tone, steep = clamp(1.8 * (n - 1), 0.05, 1);
    W[40] = 1 - Math.exp((-PI2 * fc) / sr); W[41] = 1 - Math.exp((-PI2 * fc * (1 + 3 * (2 - n))) / sr); W[42] = steep; W[43] = G * (1.32 - 0.32 * tone) * (1 + (m.lift - 1) * (1 - tone) * (1 - rest)) * (0.55 + 0.45 * Math.min(1.1, r)) * (1 + ((m.purr || 2.8) - 1) * rest); W[44] = m.bite * tone;
    const gas = (0.2 + 0.8 * tone) * (0.35 + 0.65 * Math.min(1.1, r)) * m.hiss[0] * flap; W[45] = gas * (1 + airUp); W[46] = gas * (0.05 + 0.13 * Math.max(0, 1 - strength)) + 0.002; // the spark may be gone, the gas still runs
    W[50] = 1.1 + 9 * jolt * (m.brap || 1); W[47] = m.turbo ? (m.turbo[0] + m.turbo[1] * wind ** 0.8) / sr : 0; const quietly = m.light ? Math.max(spool * spool, 0.55 * wind * (1 - load) * r) : spool * spool; W[48] = m.turbo ? m.turbo[2] * quietly * (0.4 + 0.6 * Math.max(load, m.light ? 0.6 : 0)) : 0; W[49] = m.turbo ? m.turbo[3] * wind * (0.25 + 0.75 * tone) * spool : 0;
    if (m.climb) { bell(c, 15, m.climb[0] + (m.climb[1] - m.climb[0]) * clamp((heard - 5000) / 3500, 0, 1), m.intake[2][1], m.intake[2][2] + 4, sr); }
    gearHz += ((want.gear || 1) - gearHz) * dt * 90;
  }

  const phase = new Float64Array(6), dPhase = new Float64Array(6), lvA = new Float64Array(6), lvB = new Float64Array(6), toA = new Float64Array(6), toB = new Float64Array(6); let inc = 0;
  function sings() { // gears and motors: thin tones, tied to the road, to the revs or to the shaft behind the gears
    const list = m.sing, r = heard / 60; for (let i = 0; i < 4; i++) { const q = list[i]; if (!q) { toA[i] = toB[i] = 0; continue; } const [by, x, lv, a, b] = q, hz = by === 'road' ? x * V * (1 - 0.42 * want.deep) : by === 'revs' ? x * r : x * r * (1.28 - 0.14 * Math.min(6, gearHz)); dPhase[i] = hz / sr; const see = hz < 40 || hz > sr * 0.42 ? 0 : Math.min(1, by === 'road' ? V / 22 : r / 40) * (by === 'road' ? 1 - 0.35 * tone + (want.brake ? 0.3 : 0) : 0.35 + 0.65 * Math.max(tone, 0.3)); toA[i] = lv * a * see; toB[i] = lv * b * see; }
  }
  /** a machine that hums (hum.js): the same foot, the same speed, the same fading in and out, and no engine */
  function hums(back, seat, at0, N) {
    const g0 = m.gain[0], g1 = m.gain[1], A = hum.outA, B = hum.outB, was0 = W[39], step = (on - was0) / N; W[39] = on; let gate = was0;
    for (let i = 0; i < N; i++) {
      if (left <= 0) { // its pitch is the speed of the wheel; only at a standstill does the foot move it a little
        const x = clamp(Math.max((0.45 * Math.exp(-V / 3) * (r2 - m.idle)) / (m.red - m.idle), V / m.top), 0, 1.08); shown = m.idle + (m.red - m.idle) * x;
        ask.x = x; ask.load = load; ask.V = V; ask.brake = want.brake ? 1 : 0; ask.boost = want.boost ? 1 : 0; ask.tank = want.boost || undefined; ask.deep = want.deep; hum.block(m.hum, ask, LONG); left = LONG;
      }
      const j = LONG - left--; gate += step; const a = A[j] * g0 * gate, b = B[j] * g1 * gate; back[at0 + i] = a > 0.8 ? 0.8 + 0.2 * Math.tanh((a - 0.8) * 5) : a < -0.8 ? -0.8 + 0.2 * Math.tanh((a + 0.8) * 5) : a; seat[at0 + i] = b > 0.8 ? 0.8 + 0.2 * Math.tanh((b - 0.8) * 5) : b < -0.8 ? -0.8 + 0.2 * Math.tanh((b + 0.8) * 5) : b;
    }
    heard = shown; pos += N;
  }
  /** n samples into two arrays: what is heard behind the car, and from its seat */
  function render(back, seat, n, from = 0) {
    if (!m || (!awake && !want.on)) { back.fill(0, from, from + n); seat.fill(0, from, from + n); return false; }
    awake = true; const g0 = m.gain[0], g1 = m.gain[1] * m.seat[1], inB = m.intake[0], inS = m.intake[1], tk = m.tail[1], kh = 1 - Math.exp((-PI2 * m.hiss[1]) / sr), kl = 1 - Math.exp((-PI2 * Math.min(sr * 0.4, m.hiss[2])) / sr), kn = 1 - Math.exp((-PI2 * Math.min(sr * 0.4, m.hiss[3] || 3500)) / sr), kt = 1 - Math.exp((-PI2 * 900) / sr), kd = Math.exp((-PI2 * 24) / sr), kTick = Math.exp(-1 / (0.9 * ms)), vA = m.valves[0], bounce = Math.round(sr * 0.00088), f1 = Math.round(sr * 0.0231), f2 = Math.round(sr * 0.0296), f3 = Math.round(sr * 0.0372), f4 = Math.round(sr * 0.0463), kf2 = 1 - Math.exp((-PI2 * 1600) / sr), span = m.turns * 60 * sr;
    for (let done = 0; done < n;) {
      const N = Math.min(STEP, n - done); slowly(); if (m.hum) { hums(back, seat, from + done, N); done += N; continue; } sings();
      if (!m) break; const incTo = heard / span, dInc = (incTo - inc) / N, gate0 = W[39], dGate = (on - gate0) / N; W[39] = on; let gate = gate0; if (inc === 0) inc = incTo;
      let ph = W[0], a1 = W[1], a2 = W[2], b1 = W[3], b2 = W[4], nh = W[5], nl = W[6], tf = W[7], x1 = W[8], x2 = W[9], y1 = W[10], y2 = W[11], z1 = W[12], z2 = W[13], u1 = W[14], u2 = W[15], v1 = W[16], v2 = W[17], hx = W[18], hy = W[19], w1 = W[20], w2 = W[21], tick = W[22], i1 = W[23], s1 = W[24], s2 = W[25], p1 = W[26], q1 = W[27], q2 = W[28], o1 = W[29], o2 = W[30], tp = W[31], tl = W[32], tr = W[33], hq = W[34], hr = W[35], ff = W[36], lG = W[37], lB = W[38], n2 = W[51];
      const kf = W[40], kg = W[41], mm = W[42], amp = W[43], bite = W[44], h1 = W[45], h0 = W[46], tInc = W[47], tTo = W[48], tRush = W[49], pf = slow[2] > 0 ? 2 * Math.sin(Math.PI * Math.min(0.22, slow[1] / sr)) : 0, pTo = slow[2], low = W[50];
      const c0 = c[0], c1 = c[1], c2 = c[2], c4 = c[4], d0 = c[5], d1 = c[6], d2 = c[7], d4 = c[9], e0 = c[10], e1 = c[11], e2 = c[12], e4 = c[14], f0 = c[15], g_1 = c[16], g_2 = c[17], g_4 = c[19], j0 = c[20], j1 = c[21], j2 = c[22], j4 = c[24], k0 = c[25], k3 = c[28], k4 = c[29], l0 = c[30], l1 = c[31], l3 = c[33], l4 = c[34], r0 = c[35], r1_ = c[36], r2_ = c[37], r4 = c[39];
      for (let i = 0; i < N; i++) {
        inc += dInc; ph += inc; gate += dGate;
        while (at >= ev.length ? ph >= 1 : ph >= ev[at].a) { if (at >= ev.length) { at = 0; ph -= 1; continue; } const q = ev[at++], ago = (ph - q.a) / inc; if (q.kind === 0) fire(q.o, ago); else if (q.kind === 1) draw(q.o, ago); else tick += 0.6 + 0.4 * tone + 0.35 * bellish() * 0.5; }
        const j = pos & M, w = (seed = (Math.imul(seed, 1664525) + 1013904223) | 0) * 4.656612873e-10; lG += (amp - lG) * 0.01; lB += (h1 - lB) * 0.01;
        a1 += kf * (pushA[j] * lG - a1); a2 += kg * (a1 - a2); b1 += kf * (pushB[j] * lG - b1); b2 += kg * (b1 - b2); pushA[j] = 0; pushB[j] = 0;
        const ya = a1 + mm * (a2 - a1), yb = b1 + mm * (b2 - b1); let s = ya + ya * ya * bite + yb + yb * yb * bite;
        nh += kh * (w - nh); const air = w - nh; nl += kl * (air - nl); const push = s > 0 ? s : 0; n2 += kn * (nl * (push * lB + h0 + tRush * 0.3) + nh * push * lB * low - n2); s += n2 + bang[j]; bang[j] = 0;
        tf += kt * (tail[(pos - D) & M] - tf); s += tk * tf; tail[j] = s;
        { const y = c0 * s + x1; x1 = c1 * s - c1 * y + x2; x2 = c2 * s - c4 * y; s = y; } { const y = d0 * s + y1; y1 = d1 * s - d1 * y + y2; y2 = d2 * s - d4 * y; s = y; } { const y = e0 * s + z1; z1 = e1 * s - e1 * y + z2; z2 = e2 * s - e4 * y; s = y; }
        hy = s - hx + kd * hy; hx = s; s = hy; // no steady pressure
        // the way in
        i1 += 0.35 * (suck[j] * lG * 0.5 - i1); suck[j] = 0; let t = i1 + nl * (i1 < 0 ? -i1 : 0) * lB * 0.9; { const y = f0 * t + u1; u1 = g_1 * t - g_1 * y + u2; u2 = g_2 * t - g_4 * y; t = y; } { const y = j0 * t + v1; v1 = j1 * t - j1 * y + v2; v2 = j2 * t - j4 * y; t = y; } hr = t - hq + kd * hr; hq = t; t = hr;
        // metal
        tick *= kTick; let me; { const x = w * tick, y = k0 * x + w1; w1 = -k3 * y + w2; w2 = -k0 * x - k4 * y; me = y * vA; }
        // what spins
        let gA = 0, gB = 0; for (let q = 0; q < 3; q++) { if (toA[q] === 0 && lvA[q] < 1e-7) continue; let p = phase[q] + dPhase[q]; if (p > 1) p -= 1; phase[q] = p; const x = p < 0.5 ? 16 * p * (0.5 - p) : -16 * (p - 0.5) * (1 - p), y = x * (0.775 + 0.225 * (x < 0 ? -x : x)); lvA[q] += (toA[q] - lvA[q]) * 0.002; lvB[q] += (toB[q] - lvB[q]) * 0.002; gA += y * lvA[q]; gB += y * lvB[q]; }
        let sp = 0, rush = 0; if (tInc > 0) { tr += (tTo - tr) * 0.002; tp += tInc * (1 + 0.012 * nl); if (tp > 1) tp -= 1; const x = tp < 0.5 ? 16 * tp * (0.5 - tp) : -16 * (tp - 0.5) * (1 - tp); sp = x * (0.775 + 0.225 * (x < 0 ? -x : x)) * tr; rush = air * tRush * 0.22; }
        if (pTo > 0 || p1 > 1e-5) { p1 += (pTo - p1) * 0.01; q1 += pf * q2; q2 += pf * (w - q1 - 0.55 * q2); sp += q2 * p1; }
        const cl = metal[j]; metal[j] = 0; 
        // behind: the pipe, its reflection off the road, and the street a little later
        let o = s * 0.86 + 0.2 * far[(pos - bounce) & M]; ff += kf2 * (0.07 * far[(pos - f1) & M] - 0.06 * far[(pos - f2) & M] + 0.055 * far[(pos - f3) & M] - 0.045 * far[(pos - f4) & M] - ff); far[j] = s; o += ff + t * inB + me + gA + sp + cl * 0.12; o *= g0 * gate; back[from + done + i] = o > 0.8 ? 0.8 + 0.2 * Math.tanh((o - 0.8) * 5) : o < -0.8 ? -0.8 + 0.2 * Math.tanh((o + 0.8) * 5) : o;
        // in the seat: the pipe through steel and glass, and all that sits in front of it
        let b; { const y = l0 * s + s1; s1 = l1 * s - l3 * y + s2; s2 = l0 * s - l4 * y; b = y; } { const y = r0 * b + o1; o1 = r1_ * b - r1_ * y + o2; o2 = r2_ * b - r4 * y; b = y; } b = (b + t * inS + me * 1.6 + gB + sp * 1.15 + rush * 0.7 + cl * 0.4 + s * 0.05) * g1 * gate; seat[from + done + i] = b > 0.8 ? 0.8 + 0.2 * Math.tanh((b - 0.8) * 5) : b < -0.8 ? -0.8 + 0.2 * Math.tanh((b + 0.8) * 5) : b;
        pos++;
      }
      W[0] = ph; W[1] = a1; W[2] = a2; W[3] = b1; W[4] = b2; W[5] = nh; W[6] = nl; W[7] = tf; W[8] = x1; W[9] = x2; W[10] = y1; W[11] = y2; W[12] = z1; W[13] = z2; W[14] = u1; W[15] = u2; W[16] = v1; W[17] = v2; W[18] = hx; W[19] = hy; W[20] = w1; W[21] = w2; W[22] = tick; W[23] = i1; W[24] = s1; W[25] = s2; W[26] = p1; W[27] = q1; W[28] = q2; W[29] = o1; W[30] = o2; W[31] = tp; W[32] = tl; W[33] = tr; W[34] = hq; W[35] = hr; W[36] = ff; W[37] = lG; W[38] = lB; W[51] = n2;
      done += N;
    }
    if (!want.on && on < 1e-4) { awake = false; sh = null; } return true;
  }

  return {
    render, shift, strike,
    /** which car. The one before fades out first */
    seat(name, spec) { if (name === id && !next) return; if (!m || !awake) { sit(name, spec); W[39] = on = 0; } else next = [name, spec]; },
    /** revs 0..1, foot 0..1, m/s and the rest; whatever is left out stays */
    set(x) { for (const k in x) if (typeof x[k] === 'number' && !Number.isFinite(x[k])) { x = { ...x, [k]: want[k] ?? 0 }; } /* one bad number would stay in the pipes for good */
      if (x.on && !want.on && !awake) { Object.assign(want, x); if (m) { const f = m; sit(id, f); on = 0; W[39] = 0; inc = 0; } return; } Object.assign(want, x); if (x.on) quietK = 0; },
    quiet(k = 0.1) { want.on = 0; quietK = k; owed = []; },
    get id() { return id; }, get spec() { return m; },
    /** for the tests and the pictures: what the model is doing now */
    look: () => ({ rpm: heard, strength, tone, wild, spool, wind, owed: owed.length, on, time, phase: W[0], shifting: !!sh, puff: slow[2], hum: m?.hum ? hum.look() : null }),
  };
}

/** half the work: made at half the rate and drawn up again. For phones, and for whoever drives past */
export function createHalf(rate, opts = {}) {
  const inner = createMotor(rate / 2, { ...opts, light: true }), A = new Float32Array(1024), B = new Float32Array(1024); let la = 0, lb = 0;
  return { ...inner, get id() { return inner.id; }, get spec() { return inner.spec; }, render(back, seat, n, from = 0) { const h = n >> 1; if (!inner.render(A, B, h)) { la = lb = 0; back.fill(0, from, from + n); seat.fill(0, from, from + n); return false; } for (let i = 0; i < h; i++) { const a = A[i], b = B[i], k = from + 2 * i; back[k] = (la + a) * 0.5; back[k + 1] = a; seat[k] = (lb + b) * 0.5; seat[k + 1] = b; la = a; lb = b; } return true; } };
}
export { MOTORS, motorFor, revsAt };
