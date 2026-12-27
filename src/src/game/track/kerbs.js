// Where a racing kerb is painted: the picture draws it from here (render/track3d.js) and the tyres feel it from here (sim.js), so the car never shakes on one that is not there.
// Always the usual way round: a point of the lap has the same kerb whichever way it is driven.
import { getMap, main, mapId, flipped } from './circuit.js';

const DONE = new WeakMap();
/** { L, R }: how much kerb each edge of the lap has, 0..1, step by step along it. -1 = a town street: grey stone and town paint, and nothing to feel */
export function kerbs(id = mapId) {
  const M = getMap(id), m = M.main; let k = DONE.get(M); if (k) return k;
  const L = new Float32Array(m.n + 1), R = new Float32Array(m.n + 1), at = (s) => m.D[Math.min(m.n, Math.max(0, Math.round((((s % m.L) + m.L) % m.L) / m.ds)))];
  const town = (d) => M.id === 'tokyo' && M.DISTRICTS[d]?.wall === 'street'; // a real street of the city, never a racing circuit's red and white
  for (const c of M.corners) { // inside of the bend through it, outside on the way out
    if (M.SCENE?.pass) break; // gutters up there, no racing kerbs
    const d = at(c.mid); if (M.DISTRICTS[d].open || town(d) || (M.id === 'tokyo' && d === 'lot')) continue; // a car park is not a circuit either
    const p = m.pieces.find((q) => q.s0 <= c.mid && q.s1 >= c.mid);
    for (let i = Math.max(0, Math.floor((p.s0 - 46) / m.ds)), end = Math.min(m.n, Math.ceil((p.s1 + 46) / m.ds)); i <= end; i++) {
      const s = i * m.ds, f = Math.min(1, Math.max(0, Math.min(s - (p.s0 - 4), p.s1 + 4 - s) / 10));
      const o = Math.min(1, Math.max(0, Math.min(s - (c.mid + 6), p.s1 + 46 - s) / 12));
      const e = Math.min(1, Math.max(0, Math.min(s - (p.s0 - 46), p.s0 + 12 - s) / 12));
      const [a, b] = c.dir > 0 ? [R, L] : [L, R];
      a[i] = Math.max(a[i], f); b[i] = Math.max(b[i], o, e);
    }
  }
  for (let i = 0; i <= m.n; i++) if (town(m.D[Math.min(i, m.n - 1)])) L[i] = R[i] = -1;
  DONE.set(M, (k = { L, R })); return k;
}
/** is there a kerb under a wheel at x on the lap, at s? P = the road there (sample). Where the asphalt opens for a side road there is none */
export function onKerb(s, x, P) {
  const right = x > 0; if (main.FROM || (right ? x < P.wr - 0.9 || P.wr > P.br + 0.3 : x > 0.9 - P.wl || P.wl > P.bl + 0.3)) return false;
  const k = kerbs(), f = flipped ? main.L - s : s, A = right !== flipped ? k.R : k.L; return A[Math.min(A.length - 1, Math.max(0, Math.round(f / main.ds)))] > 0.5;
}
