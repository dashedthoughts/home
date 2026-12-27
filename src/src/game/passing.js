// What you hear go by, and how near it was: lamp posts, cars, the mouth of a tunnel, the joints of the road, and the wall beside you. Everything is measured from the drive itself, so a post
// a hand away cracks past your ear and one across the street is only a breath. Nothing in the game reads any of it. How loud a thing is: render/lens.js, whoosh. How it sounds: audio.js, by.
import { sample, DISTRICTS } from './track/circuit.js';
import { lampGap } from './render/track3d.js';
import { JOINT, whoosh, surface } from './render/lens.js';

const HARD = { tunnel: 1, rail: 0.75, quay: 0.6, street: 0.22, lot: 0.3, plaza: 0 }, HALF = 0.95; // how much of your own noise the edge of the road throws back; half a car
/** answers a function: (S, paths, scene, say) -> { loud, tone, hush, side }: the ground under you and the wall beside you. say(what, side -1..1, how loud 0..1, how fast) is called for everything that has just gone by */
export function createPassing() {
  const was = new WeakMap(), o = {}, out = { loud: 1, tone: 1, hush: 0, side: 0 }; let post = [0, 0], joint = 0, tunnel = null, on = -1, at = 0;
  return (S, paths, scene, say) => {
    const V = Math.abs(S.B.V); let path = paths[S.pi], s = S.pi ? S.bs : S.d, x = S.x, hand = 1; const jump = on !== S.pi || Math.abs(s - at) > 25; on = S.pi; at = s; sample(path, s, o);
    const g = surface(S, scene), l = o.wl + x - HALF, r = o.wr - x - HALF, hard = S.tunnel ? 1 : scene?.pass ? 0.6 : HARD[DISTRICTS[S.district]?.wall] ?? 0.4; out.loud = g.loud; out.tone = g.tone;
    const near = Math.max(0, Math.min(l, r)); out.hush = hard * Math.min(1, V / 75) ** 1.3 * (1.6 / (1.2 + near)) * (S.tunnel ? 1.25 : 1); out.side = (l < r ? -1 : 1) * Math.min(0.7, 1.2 / (1 + near));
    const j = Math.floor(s / JOINT); if (j !== joint && !jump && g.joints) say('joint', 0, Math.min(1, Math.max(0, (V - 10) / 45)), V); joint = j;
    if (tunnel !== null && tunnel !== S.tunnel && !jump) say('mouth', 0, Math.min(1, V / 70), V); tunnel = S.tunnel;
    if (path.twin) { s = path.L - s; path = path.twin; hand = -1; } // the posts stand where they stand, whichever way you go
    const G = path.closed ? lampGap(path) : 0; if (G > 5 && G < 200) for (let k = 0; k < 2; k++) { const n = Math.floor((s - (k ? G / 2 : 0)) / G); if (n !== post[k] && !jump && !S.tunnel) { const side = (k ? 1 : -1) * hand, q = whoosh(V, (side < 0 ? l : r) + 0.8); if (q > 0.03) say('lamp', side, Math.min(1, q), V); } post[k] = n; }
    for (let k = 0; k < 2; k++) { const list = k ? S.rivals : S.cars; for (let i = 0; i < list.length; i++) { const c = list[i], pi = c.pi || 0; if (pi !== S.pi) { was.delete(c); continue; } const gap = pi ? c.bs - S.bs : c.d - S.d, old = was.get(c); if (Math.abs(gap) > 60) { if (old !== undefined) was.delete(c); continue; } was.set(c, gap);
      if (old === undefined || jump || (old < 0) === (gap < 0) || Math.abs(old - gap) > 12) continue; const dx = c.x - S.x, rel = Math.abs(S.B.V - c.V), q = whoosh(rel, Math.abs(dx) - 2 * HALF) * (c.kind === 'truck' ? 1.4 : c.kind === 'van' ? 1.2 : 1); if (q > 0.03) say('car', Math.max(-1, Math.min(1, dx / 3)), Math.min(1.3, q), rel); } }
    return out;
  };
}
