// REDLINE free drive: what there is to do when nobody is counting laps. Pure logic, no rendering.
//
// The road runs both ways here and people keep to the left. Distances are always counted the way you are facing (turnRound in sim.js),
// so forwards is up, oncoming cars have dir -1 and a negative V, and nothing in this file needs to know which way round the lap that is.
//
// Read by the HUD (all on S): prompt { kind, text } = what the action key does here · duel = the head to head with a
// courier, from the moment he waits for you to the result (duel.js) · zone = the drift spot you are in { id, name, pts, best } · run = the way through a tunnel between two maps, on the
// clock { id, name, V, best }, V = your average so far · marks = the records { zones, cams, wins, runs, races (the gates you have found), duels (id: { beat, t }) }, saved by the page.
import * as TRACK from './track/circuit.js';
import { GATES } from './track/routes.js';

const { sample, wrap, gap } = TRACK;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const KINDS = [['truck', 0.14], ['van', 0.26], ['sedan', 0.34], ['hatch', 0.26]];

export function createRoam(ctx) {
  const { S, emit, rnd, input } = ctx, W = {};
  let H = {};
  const onLink = () => !!(S.pi && TRACK.ways[S.pi - 1]?.link);

  function reset() {
    const old = ctx.cfg().marks || {};
    Object.assign(S, { prompt: null, zone: null, run: null, marks: { zones: { ...old.zones }, cams: { ...old.cams }, wins: { ...old.wins }, runs: { ...old.runs }, races: { ...old.races }, duels: Object.fromEntries(Object.entries(old.duels || {}).map(([k, v]) => [k, { ...v }])) } }); ctx.duel.reset();
    if (S.roam) S.found = (old.files?.[TRACK.mapId] || []).slice(), S.files = S.found.length;
    H = { carT: 0, was: false, d0: null, full: false };
  }

  // ---------------------------------------------------------------- people on their way somewhere
  function kind(slow) { let r = rnd(); for (const [k, p] of KINDS) if ((r -= p) < 0) return k === 'truck' && slow && rnd() < 0.4 ? 'van' : k; return 'hatch'; }
  function put(at, dir) {
    if (!ctx.duel.free(at)) return false; // two cars have that road to themselves
    const s = wrap(at), D = TRACK.DISTRICTS[TRACK.districtAt(TRACK.main, s)]; if (!(D?.gap || D?.open) || (!D.slow && S.cars.some((c) => Math.abs(c.d - at) < 26)) || S.rivals.some((c) => Math.abs(c.d - at) < 26)) return false;
    const k = kind(D.slow); const lane = -dir * (D.slow ? (rnd() < 0.55 ? 0.28 : 0.68) : rnd() < 0.5 ? 0.25 : 0.75);
    if (S.cars.some((c) => Math.abs(c.d - at) < (c.f * lane > 0 && Math.abs(c.f - lane) < 0.2 ? 24 : 9))) return false;
    ctx.addCar(at, lane, k, (D.lanes === 2 ? 13 : D.slow ? 8.5 : 21) + rnd() * (D.slow ? 5 : 7) - (k === 'truck' ? (D.slow ? 1 : 3) : 0), dir);
    if (D.slow) { const c = S.cars[S.cars.length - 1]; if (k === 'truck' && rnd() < 0.7) { c.look = 'bus'; [c.w, c.l, c.mass] = ctx.sizes.bus; } else if (k === 'sedan' && rnd() < 0.7) { c.look = 'cab'; [c.w, c.l, c.mass] = ctx.sizes.cab; } } // in town every second car is for hire
    return true;
  }
  /** the roads between the maps are not empty either: somebody every hundred metres or so, both ways. They come and go round the bends of the tunnel, where nobody sees it */
  function through(t) {
    const L = TRACK.paths[S.pi].L, free = (at) => at > 14 && at < L - 14 && !S.through.some((c) => c.pi === S.pi && Math.abs(c.bs - at) < 40), go = (at, dir) => { if (!free(at)) return; const k = kind(false); ctx.addCar(at, -dir * (rnd() < 0.6 ? 0.25 : 0.72), k, 20 + rnd() * 8 - (k === 'truck' ? 3 : 0), dir, S.pi); };
    if (H.in !== S.pi) { H.in = S.pi; if (!S.through.length) for (let q = S.bs + 330; q < S.bs + 760; q += (120 / t) * (0.6 + rnd() * 0.6)) go(q, rnd() < 0.5 ? 1 : -1); }
    if (S.time < H.carT) return; H.carT = S.time + 0.5; const mine = S.through.filter((c) => c.pi === S.pi), on = mine.filter((c) => c.dir < 0).length; if (mine.length >= 8 * t) return;
    const dir = on * 2 <= mine.length ? -1 : 1, last = L - 15 - S.bs; go(S.bs + (dir < 0 || S.B.V > 26 ? Math.min(last > 270 ? last : 1e9, 430 + rnd() * 260) : -260 - rnd() * 50), dir);
  }
  /** is that place round a corner from here? In town the houses hide it as soon as the street has turned */
  function round(at) { const a = sample(TRACK.main, TRACK.wrap(S.d), W).h, b = sample(TRACK.main, TRACK.wrap(at), W).h, m = sample(TRACK.main, TRACK.wrap((S.d + at) / 2), W).h, off = (p, q) => Math.abs(Math.atan2(Math.sin(p - q), Math.cos(p - q))); return off(a, b) > 0.7 || off(a, m) > 0.7; }
  /** as many cars as this district should have, both ways, always brought in too far off to see it happen */
  function traffic(t) {
    if (onLink()) { if (S.cars.length && S.tunnel) S.cars = []; H.full = false; through(t); return; } H.in = 0;
    const D = TRACK.DISTRICTS[S.pi ? TRACK.districtAt(TRACK.main, S.d) : S.district], slow = !!D?.slow && D.lanes !== 2, want = slow ? Math.min(27, 30 * t) : D?.gap ? Math.min(18, ((D.lanes === 2 ? 2400 : 1500) * t) / D.gap) : 0; // a mountain road is slow but it is no town: with a couple of dozen cars on two lanes one touch shut it from wall to wall. People live in town: a couple of dozen about you there, crawling, most of them coming towards you
    if (!H.full) { H.full = true; for (let q = S.d + (S.nextT > S.d + 200 ? 330 : 90); q < S.d + 700; q += ((slow ? 30 : 110) / t) * (0.5 + rnd() * 0.9)) if (S.cars.length < 27) put(q, rnd() < (slow ? 0.36 : 0.5) ? 1 : -1); }
    if (S.time < H.carT) return; H.carT = S.time + (slow ? 0.16 : 0.3); if (S.cars.length >= want) return;
    const on = S.cars.filter((c) => c.dir < 0).length, share = slow ? 0.62 : 0.5, dir = on < S.cars.length * share ? -1 : 1; if (dir > 0 && S.B.V <= 26 && rnd() < 0.5) { put(S.d - 250 - rnd() * 50, dir); return; }
    const q = S.d + (slow ? 230 + rnd() * 480 : 620 + rnd() * 90); if (q < S.d + 560 && !round(q)) return; put(q, dir);
  }

  // ---------------------------------------------------------------- a courier on his way home. Everything else about them is in duel.js
  function cruise(R, dt) { // out for a drive, in its lane, behind whatever is in front
    const D = R.dir; let v = R.V * D, want = R.gone ? 40 : Math.abs(R.d - S.d) < 70 && S.B.V > 12 && D > 0 ? clamp(S.B.V + 1 - (R.d - S.d) * 0.06, 14, 44) : 24; sample(TRACK.main, R.d, W);
    want = Math.min(want, ctx.laneSpeed(R.d) * 0.8);
    for (const c of S.cars) { const g = (c.d - R.d) * D; if (g > 0 && g < 30 && Math.abs(c.x - R.x) < 2.1) want = Math.min(want, Math.max(0, c.V * D - 1)); }
    { const g = (S.d - R.d) * D; if (!S.pi && g > 0 && g < 22 && Math.abs(S.x - R.x) < 2.2) want = Math.min(want, Math.max(0, S.B.V * D - 1)); }
    if (R.loose > 0 && ctx.spun(R, dt)) return;
    if (R.hit > 0) { R.hit -= dt; want *= 0.7; }
    R.brake = want < v - 1; v = Math.max(0, v + clamp(want - v, -12 * dt, 7 * dt)); R.V = v * D;
    const lane = (D > 0 ? -W.bl : W.br) * 0.5; R.vx += (clamp((lane - R.x) * 0.8, -2.4, 2.4) - R.vx) * (1 - Math.exp(-dt * 4)); R.x += R.vx * dt; R.tx = R.x; R.beta *= Math.exp(-dt * 3); R.yaw += R.yawR * dt; R.yawR += (-26 * R.yaw - 8 * R.yawR) * dt; R.roll *= Math.exp(-dt * 5); R.d += R.V * dt;
  }

  // ---------------------------------------------------------------- places: drift spots, cameras, stops
  const here = () => (S.pi ? S.bs : wrap(S.d));
  const pts = () => S.score + (S.chain.live ? S.chain.pts * S.chain.mult : 0);
  function zones() {
    const s = here(), Z = S.zone; let at = null; for (const z of TRACK.ZONES) if ((z.p || 0) === S.pi && s > z.from && s < z.to) at = z;
    if (Z && at && at.id === Z.id) { Z.pts = Math.max(0, Math.round(pts() - Z.base)); return; }
    if (Z) { S.zone = null; const old = S.marks.zones[Z.id] || 0; if (Z.pts >= 100) { const best = Z.pts > old; if (best) S.marks.zones[Z.id] = Z.pts; emit({ type: 'zone', id: Z.id, name: Z.name, pts: Z.pts, best, old }); } }
    if (at) { S.zone = { id: at.id, name: at.name, pts: 0, best: S.marks.zones[at.id] || 0, base: pts() }; }
  }
  function cameras() {
    const d0 = H.d0; H.d0 = S.pi ? null : S.d; if (d0 == null || S.pi) return;
    for (const c of TRACK.CAMERAS) {
      const a = gap(wrap(d0), c.s), b = gap(wrap(S.d), c.s); if (!((a > 0 && b <= 0 && a < 60) || (a < 0 && b >= 0 && a > -60))) continue;
      const V = Math.abs(S.B.V), old = S.marks.cams[c.id] || 0, best = V > old + 0.3; if (V < 25) continue; if (best) S.marks.cams[c.id] = Math.round(V * 10) / 10;
      emit({ type: 'camera', id: c.id, name: c.name, V, best, old }); if (V > 55) ctx.raise(0.4);
    }
  }
  /** the tunnels are flat, wide and dry: in at one portal, out at the other, and what counts is your average on the way. Turning round ends it */
  function tunnel(dt) {
    const b = onLink() ? TRACK.ways[S.pi - 1] : null, R = S.run, t = b?.path.TUN[0], away = b && !(b.s1 === b.s1), was = H.bs; H.bs = b ? S.bs : null;
    if (R) { if (!b) { S.run = null; return; } R.t += dt; R.m += Math.abs(S.B.V) * dt; R.V = R.m / Math.max(0.1, R.t); }
    if (!b || was == null) return;
    if (away && !R && was < t[0] && S.bs >= t[0] && S.bs - was < 9) S.run = { id: b.link.road, name: b.link.road, t: 0, m: 0, V: S.B.V, best: S.marks.runs[b.link.road] || 0 };
    if (!away && was < t[1] && S.bs >= t[1] && S.bs - was < 9) {
      const here = TRACK.map.place; let run = null;
      if (R) { const V = Math.round(R.V * 10) / 10, old = R.best, best = V > old; if (best) S.marks.runs[R.id] = V; run = { id: R.id, V, best, old }; S.run = null; }
      emit({ type: 'out', map: TRACK.mapId, name: here.name, run });
    }
  }
  function stops(act) {
    S.prompt = null; if (S.pi) return; const s = here(), flat = TRACK.flipped ? wrap(-s) : s; // races are written down the usual way round
    let gate = null; for (const g of GATES[TRACK.mapId]) { const far = Math.abs(gap(flat, g.s)); if (far < 95 && !S.heat && !S.marks.races[g.route]) { S.marks.races[g.route] = 1; emit({ type: 'race-found', id: g.route, name: g.name, n: Object.keys(S.marks.races).length }); } if (far < g.r) gate = g; }
    if (S.heat || (S.duel && S.duel.phase !== 'offer')) return;
    if (gate) { const fast = Math.abs(S.B.V) > 14; S.prompt = { kind: 'gate', text: gate.name, route: gate.route, slow: fast }; if (act && !act.used && !fast) { act.used = true; emit({ type: 'gate', id: gate.route, name: gate.name }); } return; }
    // a photo stops the world by itself. For the garage you slow to near walking pace, but need not stand still: a phone's throttle is automatic
    for (const p of TRACK.STOPS) if (Math.abs(gap(s, p.s)) < p.r) { const fast = p.kind === 'garage' && Math.abs(S.B.V) > 14; S.prompt = { kind: p.kind, text: p.name, slow: fast }; if (act && !act.used && !fast) {  act.used = true; emit({ type: p.kind, id: p.id, name: p.name }); } return; }
  }

  function step(dt, driving) {
    const press = !!input.act && !H.was; H.was = !!input.act; const act = press && driving ? { used: false } : null;
    ctx.duel.roam(dt, act, cruise); if (ctx.duel.on()) { H.d0 = null; S.zone = S.prompt = null; return; } // nothing else asks for you while you race
    zones(); cameras(); tunnel(dt); stops(act);
  }

  return {
    reset, step, traffic, round,
    turn(turned) {
      H.d0 = H.bs = S.run = null; ctx.duel.turn(); const R = S.rivals[0];
      if (R) { turned(R); R.dir = -R.dir; R.V = -R.V; R.vx = -R.vx; R.tx = -R.tx; }
    },
    /** you are off this map for now */
    leave() { zones(); S.zone = null; ctx.duel.leave(); S.prompt = null; const F = (H.files ||= {}); F[TRACK.mapId] = S.found.slice(); },
    arrive() { const kept = H.files?.[TRACK.mapId] || ctx.cfg().marks?.files?.[TRACK.mapId] || []; S.found = kept.slice(); S.files = S.found.length; H.d0 = H.bs = null; H.in = S.pi; H.full = false; },
  };
}
