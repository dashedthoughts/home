// SKADI V8, the cover over its engine: from the back edge of the roof two humps run down to the tail and die away in it. Between them lies a valley: first the upright window behind the
// seats, deep down between two steep walls, then a painted bridge, then the window over the engine, narrow in front and wide at the back, and behind it the open end where the heat gets out.
import { ss, mix, clamp } from './tools.js';

const { PI } = Math;
const line = (P) => (z) => { if (z <= P[0][0]) return P[0][1]; let i = 0; while (i < P.length - 2 && z > P[i + 1][0]) i++; const k = clamp((z - P[i][0]) / (P[i + 1][0] - P[i][0]), 0, 1); return mix(P[i][1], P[i + 1][1], k); };
// crest = how far out the top of a hump stands, foot = where its inner wall meets the floor of the valley, deep = how far that floor lies under the crests
const crest = line([[0.36, 0.33], [0.7, 0.335], [1.0, 0.36], [1.4, 0.42], [1.88, 0.46]]), foot = line([[0.36, 0.2], [0.5, 0.165], [0.72, 0.115], [0.8, 0.105], [1.0, 0.15], [1.4, 0.215], [1.6, 0.23], [1.88, 0.34]]);
const deep = line([[0.366, 0.012], [0.4, 0.035], [0.5, 0.078], [0.62, 0.108], [0.72, 0.112], [0.8, 0.096], [1.0, 0.076], [1.2, 0.05], [1.36, 0.034], [1.43, 0.03], [1.462, 0.074], [1.6, 0.042], [1.75, 0.012], [1.85, 0]]); // behind the window it drops once more: the open end
/** how much lower than the plain dome the skin lies at z, x from the middle */
export const dip = (z, x) => deep(z) * (1 - ss(foot(z), crest(z), Math.abs(x)));

export function cover(c, off, DOOR, BACK) {
  const { m, hi, mid, lin } = c, { PAINT, TRIM, RUBBER, LENS } = c;
  const on = (z, x, d = 0) => { const side = x < 0 ? -1 : 1, X = Math.abs(x); let a = 0, b = PI / 2; for (let i = 0; i < 15; i++) { const h = (a + b) / 2; if (off(z, h, 0)[0] > X) a = h; else b = h; } const p = off(z, (a + b) / 2, d); return [side * X, p[1] - dip(z, X), p[2]]; };
  const top = (z) => { let a = 0, b = PI / 2; for (let i = 0; i < 15; i++) { const h = (a + b) / 2; if (off(z, h, 0)[0] > crest(z)) a = h; else b = h; } return (a + b) / 2; }; // the angle at which the crest stands
  // the outer half of a hump follows the door glass; its inner half goes over the crest, down the wall and across the floor
  const out = hi ? [0, 0.03, 0.08, 0.15, 0.24, 0.35, 0.48, 0.62, 0.8, 1] : mid ? [0, 0.08, 0.25, 0.55, 1] : [0, 0.2, 1], inn = hi ? [0, 0.12, 0.25, 0.4, 0.55, 0.7, 0.85, 1] : mid ? [0, 0.35, 0.7, 1] : [0, 1];
  const ts = hi ? [0, 0.02, 0.05, 0.09, ...lin(0.13, 0.4, 7), 0.47, 0.54, 0.62, 0.702, 0.714, 0.7265, 0.78, 0.86, 0.93, 1] : mid ? [0, 0.05, 0.15, 0.3, 0.5, 0.7, 0.728, 0.85, 1] : [0, 0.2, 0.5, 1], half = [...out, ...inn.slice(1).map((v) => 1 + v), 3];
  m.mirrorX(() => m.surf((t, h) => { if (h <= 1) { const v = h; const z0 = mix(0.366, BACK, t), A = top(z0) * v, z = mix(DOOR(A), BACK, t), p = off(z, top(z) * v, 0.009); return [p[0], p[1] - dip(z, p[0]), p[2]]; } const z = mix(DOOR(9), BACK, t), x = h < 2 ? mix(crest(z), foot(z), h - 1) : foot(z) * (3 - h); return on(z, x, 0.009); }, ts, half, PAINT + 0.0012)); // outside, though it lies as near the middle as the seats (vehicles.js: cab)
  if (!mid) { m.surf((t, u) => { const z = mix(0.8, 1.45, t); return on(z, u * (foot(z) - 0.012), 0.02); }, [0, 0.5, 1], [-1, 1], RUBBER); m.surf((t, u) => { const z = mix(0.42, 0.7, t); return on(z, u * foot(z), 0.02); }, [0, 1], [-1, 1], RUBBER); return; }
  const g = hi ? 0.0115 : 0.015, W = (z) => foot(z) - 0.012;
  m.mirrorX(() => {
    // the upright window behind the seats, black up its walls to the edge of the roof
    m.surf((t, u) => { const z = mix(0.372, 0.735 - 0.03 * u ** 3, t); return on(z, u * mix(crest(z) - 0.03, foot(z) + 0.012, ss(0, 0.45, t)), g); }, lin(0, 1, hi ? 9 : 5), hi ? [0, 0.4, 0.62, 0.75, 0.88, 1] : [0, 0.6, 1], RUBBER);
    if (hi) m.surf((t, u) => { const z = mix(0.43, 0.7, t); return on(z, u * (foot(z) - 0.02), g + 0.003); }, lin(0, 1, 5), [0, 0.5, 1], TRIM);
    if (hi) for (let k = 0; k < 9; k++) m.surf((a, b) => { const z = mix(0.38, 0.398, b); return on(z, (k + 0.2 + 0.5 * a) * 0.024, g + 0.004 * b); }, [0, 1], [0, 1], TRIM); // the teeth under the roof's edge
    // the window over the engine in its black frame, and through it the ribs of what lies under it
    const zz = (t, u) => mix(0.815 + 0.03 * u ** 4, 1.39 + 0.012 * u * u, t);
    m.surf((t, u) => { const z = zz(t, u); return on(z, u * W(z), g); }, lin(0, 1, hi ? 10 : 5), hi ? [0, 0.4, 0.75, 1] : [0, 1], LENS);
    m.surf((t, u) => { const z = mix(0.81, 1.41, t); return on(z, W(z) + mix(-0.011, 0.007, u), g + 0.003); }, lin(0, 1, hi ? 10 : 5), [0, 1], TRIM); m.surf((u, k) => on(zz(0, u) + mix(-0.012, 0.01, k), u * W(0.82), g + 0.003), [0, 0.5, 1], [0, 1], TRIM);
    if (hi) for (let k = 1; k < 5; k++) m.surf((u, e) => { const z = 0.82 + 0.115 * k + 0.012 * e; return on(z, u * (W(z) - 0.012), g + 0.002 + 0.003 * e); }, [0, 0.5, 1], [0, 1], TRIM);
    // behind it the open end: the skin steps down and the black of it runs out over the deck
    m.surf((z, u) => { const w = foot(z) + mix(0.012, -0.05, ss(1.5, 1.72, z)); return on(z, u * w, g + 0.004); }, hi ? [1.424, 1.432, 1.447, 1.462, 1.5, 1.56, 1.62, 1.67, 1.72] : [1.43, 1.465, 1.72], hi ? [0, 0.4, 0.75, 1] : [0, 1], RUBBER);
  });
}

/** black down the middle of the roof: a long strip that begins as a mouth in the front of it. off = the painted dome, lifted */
export function spine(c, off) {
  const { m, hi, mid, lin } = c, { TRIM, RUBBER } = c, l = hi ? 0.0115 : mid ? 0.02 : 0.03, W = 0.145;
  const on = (z, x, d) => { let a = 0, b = PI / 2; const X = Math.abs(x); for (let i = 0; i < 14; i++) { const h = (a + b) / 2; if (off(z, h, 0)[0] > X) a = h; else b = h; } const p = off(z, (a + b) / 2, d); return [x, p[1], p[2]]; };
  m.mirrorX(() => { m.surf((t, u) => on(mix(-0.463 + 0.07 * u ** 4, 0.172, t), u * W, l), lin(0, 1, hi ? 15 : 5), hi ? [0, 0.3, 0.6, 0.8, 0.92, 1] : [0, 0.6, 1], RUBBER); if (hi) m.surf((t, u) => on(mix(-0.41 + 0.03 * u ** 4, 0.12, t), u * 0.11, l + 0.002), lin(0, 1, 11), [0, 0.5, 0.85, 1], TRIM); });
}
