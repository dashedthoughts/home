// WHAT EACH PLACE OF THE FIELD ASKS OF YOU, beside the fire, the threads, the bank (light-race.js) and the right angles (snap.js): the leap over the hole in the bridge, the block that shuts one half of the road in the red town,
// the ring that sways over the black floor. A gain if it works, never a punishment, and the same clock for all six. Rules only, no drawing in here. Where they are stands in the map (track/field.js: GAP, SCENE.block, SCENE.ring).
//
// S.light.leap  = while you are over the hole, or null: { u: 0..1 how far over it, V, burn: you burned at the edge, slow: too slow to fly, the deck is laid under your wheels }
// S.light.block = { which: 0 from the right, 1 from the left, k: 0..1 how far out it stands } · S.light.ring = { x: metres from the middle, out: seconds until it is lit again }
import { OUT } from './light.js';
import { SCENE, GAP, LAP_LENGTH, wrap, main, sample } from './track/circuit.js';

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), soft = (u) => u * u * (3 - 2 * u);
/** from: m/s you need at the edge · high: metres in the middle of the arc · push: seconds of shove on the landing for whoever burned over the edge · lost: seconds it costs to be too slow */
export const LEAP = { from: 70, high: 4, push: 0.4, lost: 1 };
/** early: seconds before the first of the six is there that it begins to move, glide: and how long that takes · slant: metres of its front that lead you into the gap, lose: the share of your speed if they have to · close: metres from its edge that still pay, pays: the tank
 *  lead: metres before it in which the others move over · ahead: metres from its middle to the edge you pass first */
export const BLOCK = { early: 3.8, glide: 1, slant: 22, lose: 0.06, close: 0.95, pays: 0.16, lead: 75, ahead: 5, end: 17 };
/** pays: the tank, out: seconds it stays dark after somebody was in it, rim: metres inside its curtain that do not count */
export const RING = { pays: 0.25, out: 2, rim: 0.5 };

/** how high over the road somebody at s is, who left the edge at speed */
export const arc = (u) => (u > 0 && u < 1 ? 4 * LEAP.high * u * (1 - u) : 0);
export const lifted = (S, r = null) => (!S.light || !GAP ? 0 : r ? (r.flies ? arc((wrap(r.d) - GAP.from) / (GAP.to - GAP.from)) : 0) : S.light.leap && !S.light.leap.slow ? arc(S.light.leap.u) : 0);

/** and how high the lens is, which comes back metres behind him: as high as his wall is there, or it would look through it from inside. So he rises first, and he is the first one down. cam: remembers that he flew */
export const follows = (S, cam) => { if (!GAP) return 0; if (S.light?.leap) cam.flew = !S.light.leap.slow; const s = wrap(S.d) - (cam.lb || 0); if (s > GAP.to || s < GAP.from - 30) cam.flew = false; const at = (q) => arc((q - GAP.from) / (GAP.to - GAP.from)); return cam.flew ? Math.max(at(s), at(s + 4)) : 0; };

// S.light.out   = home first in the field, or null: { past: metres since the flag, left: metres to the white, rate: how fast time runs, white: 0..1, since: seconds in the white }
export function createDeeds({ S, emit, fill }) {
  let was = 0, slid = 0, paid = -1, go = false; const o = {}, before = [];
  const start = (L) => { L.leap = L.out = null; L.block = SCENE?.block ? { which: 0, k: 0, on: false, lap: 0 } : null; L.ring = SCENE?.ring ? { x: 0, out: 0 } : null; was = S.d; slid = 0; paid = -1; before.length = 0; };
  const through = (from, to, s) => { const a = wrap(from), b = a + to - from; return to > from && to - from < 40 && ((a < s && b >= s) || (a < s + LAP_LENGTH && b >= s + LAP_LENGTH)); };

  // ---------------------------------------------------------------- the leap
  /** before the machine moves: over the hole nobody steers and nobody brakes. Hands back what blade.js must do, or null */
  function hands(inp, dt, racing) {
    go = racing; const T = S.light?.leap, B = S.B; if (S.light?.out) { const k = Math.exp(-dt * (S.light.out.white ? 60 : 4)); /* in the white there is nothing to lean on */ S.x *= Math.exp(-dt * 0.8); return { phi: B.phi * k, lean: B.lean * k, beta: 0 }; } /* straight at the gate */ if (!T || T.slow) return null; inp.brake = 0; inp.hand = inp.boost = false; const k = Math.exp(-dt * 5); return { phi: B.phi * k, lean: B.lean * k, beta: 0 };
  }
  function edge(s) {
    const B = S.B; if (!go || S.down || s < GAP.from || s >= GAP.to || B.V < 1) return; const slow = B.V < LEAP.from; S.light.leap = { u: 0, V: slow ? (100 * B.V) / (100 + LEAP.lost * B.V) : B.V, burn: !slow && !!B.boosting, slow }; emit({ type: 'leap', slow, burn: S.light.leap.burn, V: B.V });
  }
  /** after it has moved. True while you fly: there is no barrier out there */
  function moved() {
    const L = S.light; if (!GAP || !L) return false; const B = S.B, s = wrap(S.d); if (!L.leap) edge(s); const T = L.leap; if (!T) return false;
    if (s >= GAP.from - 5 && s < GAP.to) { T.u = clamp((s - GAP.from) / (GAP.to - GAP.from), 0, 1); B.V = T.slow ? Math.min(B.V, T.V) : T.V; } else { L.leap = null; if (T.burn) B.kt = LEAP.push; emit({ type: 'leapt', slow: T.slow, burn: T.burn, V: B.V, s: GAP.to }); return false; }
    if (T.slow) return false; sample(main, s, o); S.x = clamp(S.x, 1 - o.wl, o.wr - 1); return true;
  }

  // ---------------------------------------------------------------- the block
  /** the side of the road it shuts for whoever is in lap n: the first time the outside of the next bend stays free, then the inside */
  const sideOf = (which) => (which ? -1 : 1);
  function block(dt, racing) {
    const K = S.light.block; if (!K) return; const Q = SCENE.block.s, all = [S, ...S.rivals], lead = all.reduce((a, r) => (r.d > a.d ? r : a)), V = Math.max(45, lead === S ? S.B.V : lead.V), last = Math.min(...all.map((r) => r.d));
    const lap = Math.floor((lead.d - Q + LAP_LENGTH) / LAP_LENGTH), to = lap * LAP_LENGTH + Q - lead.d; // the next time the first of them comes by
    if (!K.on && K.k === 0 && racing && to > 0 && to < V * BLOCK.early) { K.on = true; K.lap = lap; K.which = lap % 2; emit({ type: 'block', how: 'glide', side: sideOf(K.which), far: Q + K.lap * LAP_LENGTH - S.d }); }
    if (K.on && (last > K.lap * LAP_LENGTH + Q + 60 || (to > 0 && to < V * (BLOCK.early + 1.5) && lap > K.lap))) K.on = false;
    const k = K.k; K.k = clamp(K.k + (K.on ? dt : -dt) / BLOCK.glide, 0, 1); if (K.on && k < 1 && K.k === 1) emit({ type: 'block', how: 'stands', side: sideOf(K.which), far: Q + K.lap * LAP_LENGTH - S.d });
    if (!K.k) return; const side = sideOf(K.which), out = soft(K.k), at = Q + K.lap * LAP_LENGTH;
    // how far to its side somebody g metres before its edge may still ride: the slant is long for them, they have seen it coming
    const room = (g, long, w, half) => { const wide = o.wr + 1.1, edge = wide * (1 - out) - half; return g > long || g < -(BLOCK.end - BLOCK.ahead) ? 99 : g <= 0 ? edge : edge + ((w - edge) * g) / long; };
    for (const r of S.rivals) { const g = at + BLOCK.ahead - r.d; if (g > BLOCK.lead + BLOCK.slant || g < -14) continue; sample(main, wrap(r.d), o); const m = room(Math.max(g - BLOCK.slant, g < 0 ? g : 0), BLOCK.lead, o.wr, r.w / 2 + 0.5); if (r.x * side > m) { r.x = m * side; r.vx = 0; } r.tx = Math.min(r.tx * side, m) * side; }
    const g = at + BLOCK.ahead - S.d; if (S.down || g > BLOCK.slant) { slid = 0; return; } sample(main, wrap(S.d), o); const m = room(g, BLOCK.slant, o.wr, S.car.w / 2), over = S.x * side - m;
    if (over > 0) { if (!slid) emit({ type: 'block', how: 'slides', side }); const by = Math.min(over, 0.6), share = Math.min(BLOCK.lose - Math.min(slid, BLOCK.lose), (by / o.wr) * BLOCK.lose); slid += Math.max(share, 1e-6); S.x -= by * side; S.B.V *= 1 - share; if (S.B.phi * side > 0) S.B.phi *= 0.8; }
    if (g <= 0 && g > -8 && paid !== K.lap) { paid = K.lap; const gap = m - S.x * side; if (racing && !slid && gap < BLOCK.close) { fill(BLOCK.pays); emit({ type: 'block', how: 'close', side }); } }
  }

  // ---------------------------------------------------------------- the ring
  function ring(dt, racing) {
    const R = S.light.ring; if (!R) return; const Q = SCENE.ring; R.x = Q.sway * Math.sin((2 * Math.PI * Math.max(0, S.raceT)) / Q.every); R.out = Math.max(0, R.out - dt); if (!racing) return;
    const inside = (d0, d, x) => through(d0, d, Q.s) && Math.abs(x - R.x) < Q.r - RING.rim;
    if (!S.down && !R.out && inside(was, S.d, S.x)) { R.out = RING.out; fill(RING.pays); emit({ type: 'ring', idx: -1, side: 0 }); }
    S.rivals.forEach((r, i) => { if (!R.out && before[i] !== undefined && inside(before[i], r.d, r.x)) { R.out = RING.out; emit({ type: 'ring', idx: i, side: Math.sign(r.x - S.x) }); } });
  }

  // ---------------------------------------------------------------- the way out
  function out(dt) {
    const L = S.light; if (!SCENE?.field || !S.done || !L.won) return; const O = (L.out ||= { past: 0, left: OUT.white, rate: 1, white: 0, since: 0 }); O.past = S.d - S.end; O.left = Math.max(0, OUT.white - O.past);
    if (O.left > 0 && !O.white) { O.rate = O.past > OUT.slow ? OUT.pace : 1; return; } if (!O.white) emit({ type: 'white' }); O.rate = 1; O.white = Math.min(1, O.white + dt / OUT.in); O.since += dt;
  }

  /** once a step, after everybody has moved */
  function after(dt, racing) {
    if (!S.light) return; block(dt, racing); ring(dt, racing); out(dt);
    S.rivals.forEach((r, i) => { if (GAP) { const s = wrap(r.d); if (s < GAP.from || s >= GAP.to) r.flies = null; else r.flies ??= r.V >= LEAP.from; } before[i] = r.d; }); was = S.d;
  }
  return { start, hands, moved, after };
}
