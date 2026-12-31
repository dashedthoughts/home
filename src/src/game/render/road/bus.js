// BUS: the low city bus of every big town. One long box with a lit row of windows, two doors on the kerb side, a word of light over the driver, the cooling on the roof.
import { slab, brick, mirrors } from './slab.js';
import { number, eye } from './kit.js';
import { GL } from '../marques/tools.js';

const low = (z) => (z < -3.55 ? 0.35 : z < -3.2 ? 0.35 - (z + 3.55) * 0.24 : z < 4.3 ? 0.265 : 0.265 + (z - 4.3) * 0.16), WIN = [[-4.52, -3.6], [-3.43, -2.16], [-1.95, -0.93], [-0.75, 0.22], [0.42, 1.36], [1.55, 3.15], [3.31, 4.9]];
/** what you see through the windows at night: tinted glass, a ceiling with its line of light, the far side in the dark, seats, poles and some people on their way home. It all lies in the panes, so there is
 *  no room behind them to draw. BLUE is that light here, and a fraction of it a darker part (road/index.js) */
const RIDERS = [[-3.12, 1.8], [-2.5, 1.78], [-1.42, 2.02], [-0.26, 1.8], [0.9, 2.05], [2.02, 1.86], [2.86, 1.83], [3.7, 1.88], [4.46, 1.84]], SEATS = [-2.88, -2.27, -0.02, 2.24, 3.08, 3.93, 4.69], POLES = [-3.78, -1.2, 0.68, 1.72];
const HALF = (y) => (y < 2.3 ? 1.2425 - ((y - 1.27) / 1.03) * 0.0105 : 1.232 - ((y - 2.3) / 0.25) * 0.01); // the side of the bus at that height (slab, below)
function inside(k) {
  const { paint, flat, round, pocket, mid, BLUE, TRIM } = k, on = (x) => x > 1, within = (z, w) => WIN.some(([a, b]) => z - w > a + 0.01 && z + w < b - 0.01);
  if (mid) for (const [a, b] of WIN) pocket(round([[a, 1.34, 0.03], [b, 1.34, 0.03], [b, 2.4, 0.03], [a, 2.4, 0.03]], 2), 'side', { deep: 0.022, floor: BLUE + 0.17, side: TRIM, cond: on });
  // near: thin shapes one before the other in the depth of the frame. Far: sawn into the skin, so that nothing can flicker
  const put = (o, s, up) => (mid ? flat(o, (z, y) => [HALF(y) - 0.022 + up, y, z], [1, 0, 0], s) : paint(o, 'side', s, on)), band = (a, b, y0, y1, s, up) => put([[a, y0], [b, y0], [b, y1], [a, y1]], s, up), e = mid ? 0.012 : 0;
  for (const [a, b] of WIN) { if (!mid) band(a, b, 1.34, 2.2, BLUE + 0.17); band(a + e, b - e, 2.2, 2.4 - e, BLUE + 0.05, 0.003); if (mid) band(a + e, b - e, 2.275, 2.3, BLUE + 0.335, 0.006); if (mid) band(a + e, b - e, 1.34 + e, 1.5, BLUE + 0.24, 0.003); }
  if (mid) for (const z of POLES) if (within(z, 0.02)) band(z - 0.012, z + 0.012, 1.35, 2.2, BLUE, 0.006);
  for (const [z, y] of RIDERS) if (within(z, 0.19)) { if (!mid) { put([[z - 0.17, 1.34], [z + 0.17, 1.34], [z + 0.08, y], [z - 0.1, y]], BLUE + 0.29); continue; } const w = 0.19, h = y - 0.24, n = 9; put([[z - w, 1.35], [z + w, 1.35], [z + w, h - 0.05], [z + 0.11, h + 0.01], [z - 0.11, h + 0.01], [z - w, h - 0.05]], BLUE + 0.3, 0.009); put(Array.from({ length: n }, (_, i) => { const t = (i / n) * Math.PI * 2 + 0.4; return [z - 0.02 + Math.cos(t) * 0.092, y - 0.12 + Math.sin(t) * 0.12]; }), BLUE + 0.3, 0.009); }
  if (mid) for (const z of SEATS) if (within(z, 0.08)) put([[z - 0.06, 1.35], [z + 0.07, 1.35], [z + 0.05, 1.7], [z - 0.02, 1.7]], BLUE + 0.27, 0.012);
}
const D = {
  step: 0.2, end: [-4.93, 5.5], zf: -2.65, zr: 2.65, wr: 0.478, tw: 0.275, arch: 0.565, wheel: 'roadHeavy', rim: '#d2d5d8', caliper: '#17171a', poke: [-0.03, -0.03], front: -4.3, rear: 5.0, well: 0.215, sill: 0.3, wide: 1.2425, roof: [-4.8, 0, 5.3], under: [1.05, 1.05],
  form: { yb: [[-4.9, 0.36], [-3.2, 0.27], [4.3, 0.27], [5.45, 0.44]] },
  slab: { crown: 0.035, along: 8, lift: (y, z) => (y < 0.3 ? low(z) - y : y < 0.56 ? Math.max(0, z - 4.9) * 0.1 : 0), levels: [
    [0.265, -4.83, 1.205, 5.36, 0.2, 0.12, 0.11], [0.46, -4.925, 1.238, 5.49, 0.2, 0.12, 0.11], [0.61, -4.93, 1.2425, 5.5, 0.2, 0.12, 0.11], [0.64, -4.9, 1.2425, 5.485, 0.2, 0.12, 0.11], [1.18, -4.895, 1.2425, 5.46, 0.2, 0.12, 0.11], [1.27, -4.875, 1.2425, 5.455, 0.2, 0.12, 0.11],
    [2.3, -4.765, 1.232, 5.42, 0.2, 0.13, 0.11], [2.55, -4.74, 1.222, 5.4, 0.2, 0.14, 0.11], [2.68, -4.725, 1.19, 5.375, 0.2, 0.15, 0.11], [2.745, -4.69, 1.12, 5.33, 0.2, 0.15, 0.1], [2.775, -4.6, 0.98, 5.24, 0.2, 0.15, 0.08]] },
  sideGlass: [], screen: [[-0.1, 1.29], [1.13, 1.29, 0.03], [1.12, 2.27, 0.03], [-0.1, 2.27]], cowlY: 1.2, screenZ: -3, back: [[-0.1, 2.0], [1.03, 2.0, 0.05], [1.0, 2.56, 0.08], [-0.1, 2.59]],
  shuts: [[[[-2.05, 0.66], [0.3, 0.66]], undefined, 0], [[[3.27, 0.66], [4.28, 0.66]], undefined, 0], [[[4.28, 1.24], [4.28, 0.29]], undefined, 0], [[[-1.35, 0.66], [-1.35, 0.28]], undefined, 0], [[[1.47, 1.24], [1.47, 0.28]], undefined, 0], [[[4.99, 2.5], [4.99, 0.4]], undefined, 0], [[[-4.55, 2.53], [4.98, 2.53]], undefined, 0], [[[0.32, 1.24], [0.32, 0.28]], undefined, 0]],
  livery(k) {
    const { paint, round, n, TRIM, STRIPE, oval } = k; k.all(k.PAINT);
    for (const v of ['side', 'front', 'rear']) { const [a, b] = v === 'side' ? [-5.1, 5.6] : [-0.1, 1.4], c = v === 'side' ? (x) => x > 0.9 : v === 'front' ? (x, y, z) => z < -4.5 : (x, y, z) => z > 5.2; if (v !== 'front') { paint([[a, 0.98], [b, 0.98], [b, 1.17], [a, 1.17]], v, STRIPE, c); if (k.mid) paint([[a, 0.9], [b, 0.9], [b, 0.94], [a, 0.94]], v, STRIPE, c); } else paint([[a, 0.98], [b, 0.98], [b, 1.17], [a, 1.17]], v, STRIPE, c); }
    paint([[-4.6, 1.265], [4.98, 1.265], [4.98, 2.46], [-4.6, 2.46]], 'side', TRIM, (x) => x > 1.0); for (const z of [-2.65, 2.65]) paint(round([[z - 0.62, 0.2], [z - 0.62, 0.78, 0.3], [z - 0.4, 1.065, 0.2], [z + 0.4, 1.065, 0.2], [z + 0.62, 0.78, 0.3], [z + 0.62, 0.2]], n), 'side', TRIM); void oval;
    paint(round([[-0.1, 2.35], [1.13, 2.35, 0.02], [1.1, 2.64, 0.06], [-0.1, 2.715]], n), 'front', TRIM, (x, y, z) => z < -4.4); paint(round([[-0.1, 1.265], [1.16, 1.265], [1.15, 2.3], [-0.1, 2.3]], n), 'front', TRIM, (x, y, z) => z < -4.4); paint([[-4.95, 1.265], [-4.6, 1.265], [-4.6, 2.3], [-4.95, 2.3]], 'side', TRIM, (x) => x > 1.0);
    paint([[-0.1, 0.1], [1.3, 0.1], [1.3, 0.37], [-0.1, 0.37]], 'front', TRIM, (x, y, z) => z < -4.5); paint(round([[-0.1, 1.97], [1.06, 1.97, 0.06], [1.03, 2.59, 0.09], [-0.1, 2.62]], n), 'rear', TRIM, (x, y, z) => z > 5.1);
  },
  cuts(k) {
    const { pocket, paint, round, n, TRIM, RUBBER, DRL, LENS } = k; inside(k);
    paint([[-4.82, 1.34], [-4.62, 1.34], [-4.62, 2.26], [-4.74, 2.26]], 'side', LENS, (x) => x > 1); // the driver's own window runs on round the corner
    pocket(round([[-0.1, 2.4], [0.72, 2.4, 0.02], [0.72, 2.63, 0.02], [-0.1, 2.63]], n), 'front', { deep: 0.03, floor: RUBBER, side: TRIM });
    pocket(round([[1.235, 0.92], [0.82, 0.92, 0.02], [0.775, 0.625, 0.02], [1.235, 0.625]], n), 'front', { deep: 0.025, floor: RUBBER, side: TRIM, cond: (x, y, z) => z < -4.6 }); paint([[-4.75, 0.625], [-4.6, 0.7], [-4.62, 0.92], [-4.8, 0.92]], 'side', RUBBER, (x) => x > 1.1);
    pocket(round([[1.18, 0.535, 0.02], [0.81, 0.535, 0.02], [0.8, 0.435, 0.02], [1.18, 0.435, 0.02]], n), 'front', { deep: 0.015, floor: DRL, side: TRIM, cond: (x, y, z) => z < -4.6 }); paint([[1.02, 0.44], [1.17, 0.44], [1.17, 0.53], [1.02, 0.53]], 'front', k.CALIPER, (x, y, z) => z < -4.6);
    pocket(round([[1.13, 1.43, 0.02], [0.75, 1.43, 0.02], [0.75, 1.2, 0.02], [1.13, 1.2, 0.02]], n), 'rear', { deep: 0.015, floor: TRIM, side: TRIM }); pocket(round([[5.06, 1.6, 0.02], [5.23, 1.6, 0.02], [5.23, 1.33, 0.02], [5.06, 1.33, 0.02]], n), 'side', { deep: 0.02, floor: RUBBER, side: TRIM }); pocket(round([[1.1, 0.6, 0.02], [0.89, 0.6, 0.02], [0.89, 0.505, 0.02], [1.1, 0.505, 0.02]], n), 'rear', { deep: 0.012, floor: k.RED, side: TRIM });
  },
  parts(k) {
    const { m, line, noseZ, tailZ, sideX, mid, TRIM, RUBBER, METAL, HEAD, TAIL, CALIPER, RED, DRL, PAINT, LINE, STRIPE, BLUE } = k; void RED;
    eye(k, [1.03, 0.79], 0.06, HEAD, { d: [0.12, 0, -1], out: -0.004 }); eye(k, [0.89, 0.77], 0.05, HEAD, { d: [0.08, 0, -1], out: -0.004 }); 
    // where it goes, in lights: a number and a word
    { const z = noseZ(0.3, 2.5) + 0.02, bar = (x, y, w, h, rz = 0) => { const c = Math.cos(rz), q = Math.sin(rz); m.surf((i, j) => { const u = (i - 0.5) * w, v = (0.5 - j) * h; return [x + u * c - v * q, y + u * q + v * c, z - 0.006]; }, [0, 1], [0, 1], LINE); }; // seen from in front, so the words run towards the left of the bus
      const word = (text, x0, wide, tall, t) => [...text].forEach((c, i) => (GL[c] || '').split(' ').filter(Boolean).forEach((s) => { const [a, b, e, f] = [...s].map(Number), sx = wide * 0.33, sy = tall / 2, ax = x0 - i * wide - a * sx, ay = 2.515 + (b - 1) * sy, bx = x0 - i * wide - e * sx, by = 2.515 + (f - 1) * sy; bar((ax + bx) / 2, (ay + by) / 2, Math.hypot(bx - ax, by - ay) + t, t, Math.atan2(by - ay, bx - ax)); }));
      if (mid) { word('61', 0.62, 0.12, 0.15, 0.022); word('STATION', 0.28, 0.115, 0.11, 0.015); } else { bar(0.52, 2.515, 0.2, 0.13); bar(-0.1, 2.515, 0.74, 0.09); } }
    if (mid) { line([[0, 0.625], [1.18, 0.625]], 'front', 0.005, RUBBER); line([[0.02, 1.29], [0.02, 2.27]], 'front', 0.012, TRIM, 0.004); line([[0, 0.645], [1.18, 0.645]], 'rear', 0.005, RUBBER); line([[0, 1.9], [0.72, 1.9], [0.72, 1.45], [0.7, 0.68]], 'rear', 0.004, RUBBER); for (const [a, b] of [[[0.12, 1.3], [0.95, 1.36]], [[-0.02, 1.32], [-0.02, 1.32]]]) if (a[0] > 0) line([a, b], 'front', 0.011, RUBBER, 0.016); line([[0, 2.665], [1.05, 2.625]], 'rear', 0.006, TRIM); 
      for (const [a, b] of [[-3.36, 0.52], [-1.05, 0.4], [1.88, 0.4]]) m.mirrorX(() => m.cyl(sideX(a, b) + 0.004, b, a, 0.035, 0.035, 0.012, CALIPER, 'x', 10)); for (const z of [1.55, 3.31]) line([[z + 0.02, 1.98], [z + (z > 3 ? 1.55 : 1.56), 1.98]], 'side', 0.018, TRIM, -0.014); for (const y of [1.38, 1.44, 1.5, 1.555]) line([[5.075, y], [5.215, y]], 'side', 0.009, METAL, -0.012); }
    for (const [a, b, s] of [[0.965, 1.115, CALIPER], [0.77, 0.935, TAIL]]) m.mirrorX(() => m.box((a + b) / 2, 1.315, tailZ(0.9, 1.315) - 0.004, b - a, 0.2, 0.024, s)); m.box(0, 1.8, tailZ(0, 1.8) + 0.006, 0.34, 0.03, 0.02, TAIL); if (mid) for (const x of [-0.16, 0.04]) m.cyl(x, 0.95, tailZ(0, 0.95) + 0.004, 0.035, 0.035, 0.03, TRIM, 'z', 10); if (mid) for (const x of [-0.5, 0.5]) m.box(x, 0.71, tailZ(x, 0.71) + 0.004, 0.2, 0.03, 0.02, RUBBER);
    number({ ...k, LINE: STRIPE, BLUE: DRL }, { y: 0.49, z: noseZ(0, 0.5) - 0.012, back: -1, text: '24-01' }); number({ ...k, LINE: STRIPE, BLUE: DRL }, { y: 1.17, z: tailZ(0, 1.17) + 0.014, text: '24-01' });
    // the kerb side: two leaves in front that fold, one in the middle that slides, each a frame that stands out round its glass
    const side = (z0, z1, y0, y1, slot, x0, x1) => m.box(-(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, x1 - x0, y1 - y0, z1 - z0, slot), X = 1.2425; void X;
    { const door = (z0, z1, y0, y1, g0, g1, cuts, foot) => { side(z0, z1, y0, y1, foot ? TRIM : PAINT, 1.2, 1.2445); side(z0, z1, y1 - 0.05, y1, TRIM, 1.2, 1.262); side(z0, z1, y0, y0 + 0.05, TRIM, 1.2, 1.262); for (const z of [z0, ...cuts, z1]) { const a = Math.max(z0, Math.min(z1 - 0.05, z - 0.025)); side(a, a + 0.05, y0, y1, TRIM, 1.2, 1.262); } const E = [z0, ...cuts, z1]; for (let i = 0; i < E.length - 1; i++) { if (!foot) side(E[i] + 0.03, E[i + 1] - 0.03, 1.24, g0, TRIM, 1.2, 1.256); side(E[i] + 0.045, E[i + 1] - 0.045, g0, g1, BLUE + 0.13, 1.2, 1.25); side(E[i] + 0.03, E[i + 1] - 0.03, g1, y1, TRIM, 1.2, 1.256); } };
      door(-4.6, -3.52, 0.36, 2.46, 0.58, 2.2, [-4.06], true); door(0.33, 1.45, 0.29, 2.46, 1.4, 2.2, [], false); side(0.38, 1.4, 0.98, 1.17, STRIPE, 1.2, 1.248); if (mid) side(0.38, 1.4, 0.9, 0.94, STRIPE, 1.2, 1.248); }
    // on the roof: the cooling in two long hoods, with slots in front and fans on top, and two domes over the hatches
    m.mirrorX(() => { const P = [[-2.94, 2.77], [-2.94, 2.9], [-2.76, 3.035], [0.14, 3.035], [0.35, 2.93], [0.35, 2.77]]; for (let i = 1; i < 5; i++) { const [a, b] = [P[i - 1], P[i]], [c] = [P[i + 1]]; void c; m.surf((t, x) => [x, a[1] + (b[1] - a[1]) * t, a[0] + (b[0] - a[0]) * t], [0, 1], [0.04, 0.96], PAINT); } m.surf((t, x) => [x, 2.93 - 0.16 * t, 0.35], [0, 1], [0.04, 0.96], PAINT); for (const s of [0.04, 0.96]) for (let i = 1; i < 4; i++) m.surf((t, y) => { const z = P[i][0] + (P[i + 1][0] - P[i][0]) * t, h = P[i][1] + (P[i + 1][1] - P[i][1]) * t; return [s, 2.74 + (h - 2.74) * y, z]; }, [0, 1], [0, 1], PAINT + 0.14);
      if (mid) { for (let i = 0; i < 8; i++) m.box(0.12 + i * 0.108, 2.965, -2.855, 0.055, 0.02, 0.15, RUBBER, { rx: -0.64 }); m.cyl(0.5, 3.037, -2.32, 0.21, 0.21, 0.012, RUBBER, 'y', 16); for (const z of [-1.9, -0.28]) m.box(0.5, 3.035, z, 0.92, 0.008, 0.012, TRIM); } });
    for (const z of [-3.88, 4.55]) m.ball(0, 2.79, z, 0.33, 0.13, 0.33, PAINT + 0.1, mid ? 12 : 8, mid ? 6 : 5);
    mirrors(k, { x: [1.17, 1.36], y: [1.98, 2.32], z: -5.0, foot: [1.12, 2.55, -4.6], d: 0.07, r: 0.018 }); m.mirrorX(() => m.tube([[1.1, 2.6, -4.62, 0.018, 0.018], [1.24, 2.58, -4.92, 0.018, 0.018], [1.26, 2.3, -5.03, 0.018, 0.018]], TRIM, 4, 5));
    m.mirrorX(() => { for (const z of [-2.65, 2.65]) m.cyl(z > 0 ? 0.76 : 0.6, 0.478, z, z > 0 ? 0.478 : 0.2, z > 0 ? 0.478 : 0.2, z > 0 ? 0.25 : 0.4, RUBBER, 'x', mid ? 16 : 8); });
    brick(k, [0, 1.08], [0.5, 2.6], [-4.45, 5.2], TRIM); // the dark inside
  },
  lamps: { head: (k) => [[1.0, 0.78, k.noseZ(1.0, 0.78)]], tail: (k) => [[0.85, 1.315, k.tailZ(0.85, 1.315)]], pipe: () => [[-0.8, 0.35, 5.3]] },
};
export const bus = slab(D);
