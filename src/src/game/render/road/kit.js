// What the cars on the road are fitted with: number plates, door mirrors, wipers, wheels. The bodies are cut from the same kind of skin as the police cars (cops/frame.js).
// Their paint slots have a few words of their own (dressed in road/index.js): LINE = the ground of the plate, BLUE = its figures, CALIPER = amber glass, RED = red glass that is not lit, DRL = clear glass.
import { spokes, steel } from '../cops/kit.js';
import { tag } from '../marques/tools.js';

/** a plate of the size they have here, with figures nobody owns. back = 1 behind, -1 in front */
export function number(k, { x = 0, y, z, back = 1, text = '43-18' }) { const { m, TRIM, LINE, BLUE, mid } = k; m.box(x, y, z, 0.35, 0.185, 0.01, TRIM); tag({ m, hi: mid, RIM: LINE, RUBBER: BLUE }, [x, y, z + back * 0.006], back, text, 0.33, 0.165, 0.011); }
/** a round lamp in its own bowl, looking along d */
export function eye(k, [x, y], r, slot, { d = [0.12, 0, -1], out = 0.012, ring = k.METAL } = {}) { const z = (d[2] < 0 ? k.noseZ : k.tailZ)(x, y) - Math.sign(d[2]) * -out; k.m.mirrorX(() => { k.turn([x, y, z], d, [[r, 0], [r * 0.55, 0.006], [0, 0.009]], slot, 14); if (k.mid && ring !== null) k.turn([x, y, z], d, [[r * 1.22, -0.004], [r, 0.004]], ring, 14); }); }
/** two arms at the foot of the screen */
export function wipers(k, list) { if (k.mid) for (const p of list) k.line(p, 'top', 0.008, k.RUBBER, 0.012); }

export const ROAD_WHEELS = {
  roadFine: spokes({ F: 0.655, n: 16, w0: 0.013, w1: 0.017, dish: 0.018, cap: 0.045, capSlot: 'RIM', lip: 0.012 }), // the taxi: a cover with sixteen fine spokes
  roadSteel: steel({ F: 0.6 }), // vans: pressed steel and a small cap
  roadHeavy: steel({ F: 0.56 }), // lorry and bus: a small steel rim in a tall tyre
  roadStar: spokes({ F: 0.665, n: 5, w0: 0.036, w1: 0.05, dish: 0.026, cap: 0.05, capSlot: 'RIM' }), // the hybrid: five broad ones
  roadCrown: spokes({ F: 0.665, n: 9, twin: 0.42, w0: 0.011, w1: 0.014, dish: 0.022, cap: 0.045, capSlot: 'RIM' }), // the tall family one: nine bright pairs
  roadSix: spokes({ F: 0.665, n: 8, twin: 0.3, w0: 0.014, w1: 0.016, dish: 0.02, cap: 0.04 }), // the small ones: eight pairs
  roadEight: spokes({ F: 0.68, n: 8, w0: 0.02, w1: 0.026, dish: 0.03, cap: 0.034 }), // the open one: eight straight ones
  roadTen: spokes({ F: 0.7, n: 10, twin: 0.4, w0: 0.012, w1: 0.012, dish: 0.03 }), // the saloon: ten fine pairs
};
/** a condition for paint on the side: only where the skin looks more to the side than back */
export const flank = (x, y, z, t) => t[0][3] + t[1][3] + t[2][3] > Math.abs(t[0][5] + t[1][5] + t[2][5]);
/** what lies inside a solid body: a dark lining a hand under the skin, so that a hair crack between two cut panels shows dark and never the street behind */
export function lining(k, z0, z1) {
  const { m, sideX, topY, TRIM } = k, K = k.mid ? 12 : 5, Z = Array.from({ length: K + 1 }, (_, i) => z0 + ((z1 - z0) * i) / K), S = Z.map((z) => { const t = topY(0.2, z) - 0.05, b = Math.min(0.92, t - 0.06), x = sideX(z, 0.7) - 0.12, y = sideX(z, b) - 0.09, r = Math.max(0.2, Math.min(y, sideX(z, t - 0.12) - 0.1)); return [[0, 0.5], [x, 0.5], [x, 0.7], [y, b], [r, t - 0.1], [r - 0.12, t], [0, t]]; });
  m.mirrorX(() => m.surf((j, i) => { const n = Math.max(0, Math.min(K - 1, Math.floor(i))), e = Math.max(0, Math.min(5, Math.floor(j))), u = i - n, t = j - e, on = (a, b, w) => a + (b - a) * w, P = (row, c) => on(row[e][c], row[e + 1][c], t); return [on(P(S[n], 0), P(S[n + 1], 0), u), on(P(S[n], 1), P(S[n + 1], 1), u), on(Z[n], Z[n + 1], u)]; }, [0, 1, 2, 3, 4, 5, 6], Z.map((_, i) => i), TRIM));
}
