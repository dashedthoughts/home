// SKADI V8, the northern one. A drop of dark glass set far forward: one visor from door to door, no pillar to be seen in it, and a roof panel that floats on
// the black. Behind it the body falls in a single line to a tail cut off clean. The flank is one muscle with one opening: the door skin sinks away under the
// shoulder, and the air it leads in goes behind the front edge of the rear wing. Mood and proportion only; the lamps, the nose, the intake and the tail are ours.
import { ss, mix, clamp, cut, belt, corner, plate, foil, tag } from './tools.js';

const { PI } = Math;
// THE SCOOP. Its lower and upper edge along the car, how deep it is, and where the front edge of the rear wing stands over it at a height
const sLo = (z) => mix(0.36, 0.262, ss(-0.62, 0.75, z)), sHi = (z) => mix(0.5, 0.712, ss(-0.62, 0.72, z)), sIn = (z) => 0.2 * ss(-0.62, 0.66, z) ** 1.25, wingEdge = (y) => 0.79 - 0.3 * clamp((y - 0.262) / 0.45, 0, 1) ** 1.3;
const END = [0.852, 0.872]; // the back wall of it, behind the wing's edge
// THE LAMP. An almond along the crest of the front wing: where its middle runs and how wide it is, t = 0 at the front to 1 at the back
const lampAt = (t, k) => { const q = clamp(t, 0, 1), w = Math.sin(PI * q ** 0.72) ** 0.7 * (1 - 0.42 * q); return [mix(-2.02, -1.3, t) + 0.09 * k * w, mix(0.7, 0.925, q ** 0.9) + k * 0.125 * w]; };
// THE BONNET lets the coolers' air out again: where the sharp front lip of the opening stands, a = 0 in the middle to 1 at the edge
const vent = (a) => -1.7 + 0.42 * a;

export const skadi = {
  L: 4.1, wr: 0.335, wrR: 0.358, zf: -1.35, zr: 1.33, tw: 0.255, twR: 0.34, arch: 0.362, archR: 0.386, sill: 0.125, tail0: 0.37, floor1: 0.2, nose0: 0.112, lip: 0.012, snout: 0.02,
  hw: [[-2.05, 0.68], [-2.0, 0.77], [-1.88, 0.855], [-1.65, 0.93], [-1.35, 0.965], [-0.95, 0.945], [-0.45, 0.918], [0, 0.915], [0.5, 0.945], [0.95, 0.985], [1.33, 1.0], [1.65, 0.982], [1.88, 0.925], [2.0, 0.862], [2.05, 0.815]],
  ys: [[-2.05, 0.415], [-1.85, 0.535], [-1.62, 0.668], [-1.34, 0.74], [-1.0, 0.742], [-0.5, 0.718], [0, 0.735], [0.5, 0.785], [0.95, 0.845], [1.33, 0.872], [1.7, 0.862], [2.05, 0.812]],
  yc: [[-2.05, 0.395], [-1.8, 0.475], [-1.45, 0.562], [-1.1, 0.655], [-0.5, 0.74], [0.6, 0.8], [1.2, 0.84], [1.7, 0.852], [2.05, 0.838]],
  prof: [[0, 0.075], [0.08, 0.028], [0.3, 0.006], [0.55, 0], [0.8, 0.012], [0.93, 0.045], [1, 0.1]], scallop: 0, bulge: 0.17, bulgeR: 0.05, peak: 0.36,
  zs: [-1.64, -1.62, -1.6, -1.58, -1.55, -0.6, -0.5, -0.4, 0.4, 0.5, 0.6, 0.7, 0.78, END[0], 0.862, END[1], 0.882],
  cut: (z, H, y) => sIn(z) * (1 - ss(END[0], END[1], z)) * ss(sLo(z) - 0.03, sLo(z) + 0.05, y) * (1 - ss(sHi(z) - 0.07, sHi(z) + 0.012, y)), rows: (z) => [sLo(z) - 0.03, sLo(z) + 0.05, sHi(z) - 0.07, sHi(z) + 0.012],
  roof: [[-1.06, 0.655], [-0.95, 0.725], [-0.7, 0.855], [-0.4, 0.985], [-0.1, 1.078], [0.12, 1.112], [0.32, 1.115], [0.6, 1.09], [1.0, 1.015], [1.45, 0.93], [1.9, 0.862]],
  cab: [[-1.06, 0.1], [-1.0, 0.3], [-0.88, 0.46], [-0.65, 0.62], [-0.35, 0.725], [0, 0.765], [0.3, 0.76], [0.7, 0.71], [1.2, 0.6], [1.6, 0.49], [1.9, 0.38]], cz: [-1.06, 1.9], tumble: 0.26, square: 0.3, crown: 0.66,
  // under the leading edge the face of the nose stands a hand's width back, so what is black there is a hole with a brow over it. The tail leans the other way and tucks under
  rake: (z, y) => (z < -1.7 ? 0.1 * (1 - ss(0.66, 0.78, (y - 0.112) / (0.303 + 0.6 * (z + 2.05)))) * (1 - ss(-2.05, -1.74, z)) : z > 1.7 ? -0.1 * (1 - ss(0.36, 0.62, y)) * ss(1.72, 2.05, z) : 0),
  dip: (z, a) => { const z0 = vent(a); return 0.06 * ss(z0 - 0.02, z0 + 0.02, z) * (1 - ss(z0 + 0.06, z0 + 0.42, z)) * ss(1 / 9, 1 / 6, a) * (1 - ss(4 / 9, 0.5, a)); },
  visor: true, even: true, style: 'marque', wheel: 'fork', sz: -0.05, mirrors: true, poke: [0.012, 0.012],
  seat: { eye: [0.36, 0.95, 0.3], tip: 0.11, base: [0.685, -1.03], head: [1.05, -0.19], wb: 0.75, wt: 0.57, wheel: [0.36, 0.607, -0.14], tilt: 0.42, rim: 0.174, dy: -0.025, style: 'gt', cut: -1.0, roof: 1, sq: 0.4, hood: 0.97 },
  faces(c) {
    const { m, nose, tail, Sd, deck, canopy, hi, mid, lin, lamps, Z0, Z1, S } = c, { PAINT, TRIM, RUBBER, METAL, HEAD, TAIL, DRL, LENS } = c;
    const nv = (y) => (y - c.low(Z0)) / (c.ys(Z0) - c.low(Z0)), tv = (y) => (y - c.low(Z1)) / (c.ys(Z1) - c.low(Z1)), at = (y) => () => y;
    // THE GLASSHOUSE. A panel of roof with black all round it, then the engine cover: its front edge is the back edge of the visor, low down it comes forward to the door
    const RA = 0.86, off = (z, a, l) => { const p = canopy(z, a), n = Math.max(0, Math.sin(a)); return [p[0] * (1 + l * 0.8), p[1] + l * n, p[2]]; };
    const back = (a) => { const k = clamp(Math.min(a, PI - a) / 0.95, 0, 1); return mix(0.1, 0.62, 1 - (1 - k) ** 2.4); };
    const panel = (t, a) => { const q = Math.abs(a - PI / 2) / (PI / 2 - RA), z0 = -0.15 + 0.12 * q * q + 0.07 * q ** 10, z1 = 0.535 - 0.07 * q ** 10; return [mix(z0, z1, t), a]; };
    m.surf((t, a) => off(...panel(t, a), 0.016), lin(0, 1, hi ? 15 : mid ? 7 : 4), lin(RA, PI - RA, hi ? 21 : mid ? 9 : 5), PAINT);
    const rim = (f) => (s, k) => { const [z, a] = panel(...f(s)); return off(z, a, 0.016 - 0.014 * k); };
    for (const t of [0, 1]) m.surf(rim((s) => [t, s]), lin(RA, PI - RA, hi ? 21 : 7), [0, 1], TRIM); for (const a of [RA, PI - RA]) m.surf(rim((s) => [s, a]), lin(0, 1, hi ? 13 : 5), [0, 1], TRIM);
    const cover = (t, a) => [mix(back(a), S.cz[1], t), a];
    m.surf((t, a) => off(...cover(t, a), 0.009), hi ? [...lin(0, 0.3, 7), ...lin(0.36, 1, 14)] : lin(0, 1, mid ? 9 : 5), [...lin(-0.02, PI + 0.02, hi ? 41 : mid ? 19 : 11)], PAINT);
    m.surf((a, k) => off(back(a), a, 0.009 - 0.012 * k), lin(0, PI, hi ? 41 : 13), [0, 1], TRIM);
    // hidden in the glass: the black pillars, the header, and a black foot all round it
    m.mirrorX(() => {
      m.surf((t, w) => { const z = mix(-0.8, -0.1, t), a = mix(0.13, RA + 0.02, Math.max(0, t) ** 0.9) + w; return off(z, a, 0.003); }, lin(0, 1, hi ? 12 : 5), [-0.05, 0.05], TRIM);
      m.surf((z, w) => off(z, mix(-0.03, 0.1, w), 0.004), lin(S.cz[0] + 0.02, 0.3, hi ? 22 : 9), [0, 1], TRIM);
      m.surf((z, w) => off(z, RA + mix(-0.05, 0.03, w), 0.003), lin(-0.1, 0.62, hi ? 10 : 4), [0, 1], TRIM);
    });
    m.surf((a, w) => { const q = (a - PI / 2) / (PI / 2 - RA); return off(mix(-0.21, -0.11, w) + 0.12 * q * q, a, 0.003); }, lin(RA, PI - RA, hi ? 13 : 5), [0, 1], TRIM); m.surf((a, w) => off(mix(0.5, 0.64, w), a, 0.003), lin(RA - 0.05, PI - RA + 0.05, hi ? 13 : 5), [0, 1], TRIM);
    // the engine under a black window in the cover, with blades across it that let the heat out backwards
    const eng = (z, u) => { const w = mix(0.42, 0.2, ss(0.7, 1.7, z)); return off(z, PI / 2 - u * w, 0.013); };
    m.surf(eng, lin(0.72, 1.66, hi ? 14 : 5), lin(-1, 1, hi ? 9 : 5), RUBBER); { const n = hi ? 7 : 3; for (let k = 0; k < n; k++) { const z = 0.78 + (k * 0.8) / (n - 1); m.surf((u, t) => { const p = eng(z + 0.085 * t, u * 0.95); return [p[0], p[1] + 0.002 + 0.014 * t, p[2]]; }, lin(-1, 1, hi ? 9 : 5), [0, 1], TRIM); }
      m.mirrorX(() => m.surf((z, w) => { const p = eng(z, 1 + 0.16 * (1 + w)), f = ss(0.62, 0.8, z) * (1 - ss(1.5, 1.8, z)); return [p[0], p[1] - 0.006 + (1 - w * w) * 0.03 * f, p[2]]; }, lin(0.62, 1.8, hi ? 16 : 6), hi ? [-1, -0.7, -0.3, 0.2, 0.6, 1] : [-1, 0, 1], PAINT)); } // a low ridge either side of it, running out into the tail

    // THE FRONT, from the road up: a thin splitter, one wide low mouth for the coolers, a duct at each corner, then plain skin to the bonnet
    c.slab(m, (x) => c.plan(x) - 0.022, 0.86, 0.082, 0.018, 0.8, TRIM, 0, S.zf - S.arch - 0.012);
    const face = (y0, y1, u, v) => nose(u, nv(mix(y0, y1, v)));
    m.surf((u, v) => { const p = face(0.116, 0.342, u, v), l = hi ? 0.004 : 0.024; return [p[0] + l * u ** 7, p[1], p[2] - l]; }, hi ? lin(-1, 1, 23) : [-1, -0.94, -0.88, -0.8, -0.53, -0.27, 0, 0.27, 0.53, 0.8, 0.88, 0.94, 1], lin(0, 1, hi ? 7 : 5), RUBBER); if (hi) for (const y of [0.18, 0.245]) m.surf((u, t) => { const p = nose(u, nv(y)); return [p[0], p[1] + 0.005 * (1 - 2 * t), p[2] - 0.014]; }, lin(-0.8, 0.8, 17), [0, 1], TRIM);
    m.mirrorX(() => {
      // a blade each side from the splitter up to the brow parts the middle mouth from the corner ducts. It leans out with the corner of the car
      const B = (v, k, w) => { const y = mix(0.106, 0.35, v), u = mix(0.47, 0.62, v), p = nose(u, nv(y)), q = nose(u, nv(0.362)); return [p[0] + w * 0.013, y, mix(q[2] + 0.012 + 0.05 * (1 - v) ** 2, p[2] + 0.02, k)]; };
      for (const w of [-1, 1]) m.surf((v, k) => B(v, k, w), lin(0, 1, hi ? 6 : 3), [0, 1], PAINT); m.surf((v, w) => B(v, 0, w), lin(0, 1, hi ? 6 : 3), [-1, 1], PAINT);
      m.surf((t, v) => { const y = mix(0.118, 0.34, v), z = mix(Z0, -1.915 - 0.05 * v - 0.05 * v ** 6, t), p = Sd(z, c.hAt(z, y)); return [p[0] + (hi ? 0.007 : 0.023), p[1], p[2] - (hi ? 0.004 : 0.024 * (1 - t))]; }, lin(0, 1, hi ? 7 : 4), lin(0, 1, hi ? 9 : 6), RUBBER); corner(c, -1, 0.12, 0.34, RUBBER, 9); // the corner duct looks round the side: a painted edge closes it
      // the lamp: smoked glass let into the crest of the wing, two thin lines along its inside edge like the tracks of a pair of skis, and three lit cells beside them
      const lens = (t, k, l) => { const p = deck(...lampAt(t, k)); return [p[0], p[1] + l, p[2] - l * 0.5]; }, tt = lin(0.0, 1, hi ? 24 : 8), kk = lin(-1, 1, hi ? 9 : 4);
      m.surf((t, k) => lens(t, k * 1.13, 0.004), tt, kk, TRIM); m.surf((t, k) => lens(t, k, 0.006), lin(0.02, 0.98, tt.length), kk, LENS);
      for (const [a, b] of [[0.38, 0.52], [0.68, 0.82]]) m.surf((t, w) => lens(t, -mix(a, b, w), hi ? 0.009 : 0.013), lin(0.05, 0.86, hi ? 22 : 8), [0, 1], DRL);
      for (const [t0, t1] of [[0.13, 0.24], [0.275, 0.375], [0.41, 0.5]]) { m.surf((t, k) => lens(mix(t0 - 0.008, t1 + 0.008, t), mix(-0.2, 0.68, k), 0.0085), lin(0, 1, hi ? 4 : 2), lin(0, 1, hi ? 5 : 2), METAL); m.surf((t, k) => lens(mix(t0 + 0.012, t1 - 0.012, t), mix(-0.08, 0.56, k), 0.0105), lin(0, 1, hi ? 4 : 2), lin(0, 1, hi ? 5 : 2), HEAD); }
      lamps.head.push(lens(0.24, 0.2, 0.01));

      // THE SCOOP: painted as far as the light goes, then black. Over its end stands the front edge of the rear wing, a skin with a thickness and the air goes in behind it
      const yAt = (z, t) => (t < 1 ? mix(sLo(z) - 0.034, sLo(z) + 0.05, t) : t < 2 ? mix(sLo(z) + 0.05, sHi(z) - 0.07, t - 1) : mix(sHi(z) - 0.07, sHi(z) + 0.012, t - 2)); // the rows of the flank under it, so the black lies on the paint and never dips through it
      m.surf((s, t) => { const z = s > 1 ? mix(END[0] - 0.002, END[1], s - 1) : mix(mix(0.38, 0.2, t < 1 ? t * 0.17 : t < 2 ? 0.17 + (t - 1) * 0.66 : 0.83 + (t - 2) * 0.17), END[0] - 0.002, s), y = yAt(z, t), p = Sd(z, c.hAt(z, y)); return [p[0] + 0.005 - 0.011 * Math.max(0, s - 1), y + 0.012 * (1 - ss(0, 0.6, t)), s < 1 ? z : z - 0.006]; }, [...lin(0, 0.995, hi ? 14 : 6), 1, 1.5, 2], hi ? [0, 0.33, 0.67, ...lin(1, 2, 9), 2.33, 2.67, 3] : mid ? [0, 1, 1.33, 1.67, 2, 3] : [0, 1, 2, 3], RUBBER);
      const y0 = sLo(0.8) - 0.035, y1 = sHi(0.8) + 0.02, skin = (t, v, o = 0.0065) => { const y = mix(y0, y1, v), z = mix(wingEdge(y), 0.932, t); return [c.skin(z, c.hAt(z, y))[0] + o * (1 - 2 * ss(0.7, 1, t)), y, z]; }, vv = lin(0, 1, hi ? 15 : 6);
      m.surf(skin, lin(0, 1, hi ? 7 : 3), vv, PAINT); m.surf((v, k) => { const p = skin(0, v), g = k * PI * 0.5; return [p[0] - 0.022 * (1 - Math.cos(g)) - 0.012 * k, p[1], p[2]]; }, vv, [0, 0.5, 1], PAINT); m.surf((t, v) => { const p = skin(t, v); return [p[0] - 0.036, p[1], p[2]]; }, lin(0, 1, 3), vv, TRIM);
      // the sill: black, with a blade under it that keeps the air beneath the floor
      belt(c, -0.925, 0.93, c.low, (z) => c.low(z) + 0.055, TRIM, 0.004, 14, 3); m.tube([[c.hw(-0.9) - 0.085, 0.112, -0.92, 0.105, 0.016], [c.hw(0) - 0.03, 0.112, 0, 0.12, 0.016], [c.hw(0.9) - 0.055, 0.112, 0.92, 0.11, 0.016]], RUBBER, hi ? 10 : 6, 6);
      if (mid) { cut(c, Sd, [-0.8, 0.1], [-0.7, 0.995], [0.007, 0], 16); cut(c, Sd, [0.33, 0.86], [0.2, 0.995], [0.007, 0], 6); m.surf((a, k) => { const p = deck(-1.285 + 0.36 * a * a + 0.007 * k, a); return [p[0], p[1] + 0.003, p[2]]; }, lin(0, 0.7, hi ? 16 : 7), [0, 1], TRIM); }
      { const z = -0.5, X = c.hw(z) + 0.09, Y = c.ys(z) + 0.125; m.tube([[c.hw(z) - 0.075, c.ys(z) - 0.012, z - 0.04, 0.008, 0.02], [c.hw(z) + 0.01, Y - 0.05, z - 0.03, 0.006, 0.014], [X - 0.05, Y - 0.018, z - 0.012, 0.006, 0.013]], TRIM, hi ? 9 : 4, hi ? 8 : 5); // a mirror on a thin stalk
        m.tube([[X, Y, z - 0.085, 0.012, 0.006], [X, Y, z - 0.06, 0.055, 0.02], [X, Y, z - 0.015, 0.082, 0.031], [X, Y, z + 0.03, 0.088, 0.035], [X, Y, z + 0.034, 0.082, 0.031]], PAINT, hi ? 12 : 6, hi ? 18 : 9, 0.85); m.tube([[X, Y, z + 0.028, 0.082, 0.031], [X, Y, z + 0.0285, 0.002, 0.002]], LENS, 2, hi ? 18 : 9, 0.85); }
      // the opening in the bonnet: black under its lip, bare again where the floor has climbed back to the skin
      m.surf((t, a) => { const p = deck(vent(a) + mix(-0.012, 0.27, t), a); return [p[0], p[1] + (hi ? 0.007 : 0.02) + (hi ? 0.012 : 0.03) * Math.max(0, Math.sin(PI * t) * Math.sin(PI * (a - 0.115) / 0.38)) ** 0.5, p[2]]; }, lin(0, 1, hi ? 11 : 5), lin(0.115, 0.495, hi ? 13 : 5), RUBBER); if (hi) for (const t of [0.36, 0.66]) m.surf((a, k) => { const p = deck(vent(a) + 0.27 * t + 0.03 * k, a); return [p[0], p[1] + 0.02 + 0.016 * k, p[2]]; }, lin(0.17, 0.44, 7), [0, 1], TRIM);

      // THE TAIL: a dark band with one thin ring of light a side, and the two thin lines of the front lamps running into it from the middle
      { const y = 0.69, p = tail(0.735, tv(y)), n = hi ? 40 : 16; m.geo(new c.THREE.TorusGeometry(0.079, 0.005, hi ? 6 : 4, n).translate(p[0], p[1], p[2] + 0.014), METAL); m.geo(new c.THREE.TorusGeometry(0.069, 0.0075, hi ? 8 : 5, n).translate(p[0], p[1], p[2] + 0.02), TAIL); for (const d of [-0.018, 0.018]) m.patch(tail, [[0.44, tv(y + d - 0.0045)], [0.648, tv(y + d - 0.0045)], [0.648, tv(y + d + 0.0045)], [0.44, tv(y + d + 0.0045)]], TAIL, 0.017, 4, 2); lamps.tail.push([p[0], p[1], p[2] + 0.02]); }
      m.patch(tail, [[0.88, tv(0.45)], [0.965, tv(0.45)], [0.965, tv(0.565)], [0.905, tv(0.565)]], RUBBER, 0.006, 3, 4); // the arch breathes out here
      for (const x of [0.15, 0.32, 0.49, 0.67]) plate(c, m, x, x > 0.6 ? [[1.45, 0.125], [1.99, 0.2], [2.025, 0.24], [2.03, 0.42], [1.45, 0.24]] : [[1.45, 0.15], [1.93, 0.245], [1.99, 0.29], [2.0, 0.42], [1.45, 0.24]], 0.012, TRIM); // the fins of the floor, all in one line with the tail
      plate(c, m, 0.4, [[1.77, 0.83], [1.85, 0.83], [1.95, 0.952], [1.87, 0.952]], 0.016, TRIM);
    });
    m.patch(tail, [[-0.985, tv(0.595)], [0.985, tv(0.595)], [0.97, tv(0.765)], [-0.97, tv(0.765)]], RUBBER, 0.006, 16, 4); if (hi) for (let k = 0; k < 6; k++) { const y = 0.61 + k * 0.026; m.patch(tail, [[-0.42, tv(y)], [0.42, tv(y)], [0.42, tv(y + 0.008)], [-0.42, tv(y + 0.008)]], TRIM, 0.013, 12, 2); } // the hot air of the engine bay leaves between the rings
    m.patch(tail, [[-0.985, 0], [0.985, 0], [0.8, tv(0.5)], [-0.8, tv(0.5)]], TRIM, hi ? 0.007 : 0.022, 14, 4);
    { const p = tail(0, tv(0.4)), n = hi ? 28 : 12, z = p[2] + 0.05; m.cyl(0, 0.4, z, 0.088, 0.08, 0.16, METAL, 'z', n, true); m.cyl(0, 0.4, z + 0.02, 0.078, 0.078, 0.01, RUBBER, 'z', n); m.geo(new c.THREE.TorusGeometry(0.084, 0.007, 7, n).translate(0, 0.4, z + 0.08), METAL); lamps.pipe.push([0, 0.4, z + 0.1]); }
    { const p = tail(0, tv(0.68)); tag(c, [0, p[1], p[2] + 0.02], 1, 'SKA-08', 0.32, 0.085, 0.0075); }
    // the deck ends in an edge you could cut yourself on, and the band sits in its shade
    { const lip = (u, t) => { const p = deck(Z1, u * 0.97); return [p[0], p[1] + 0.003 + 0.016 * t * t * (1 - 0.6 * u ** 6), p[2] - 0.1 * (1 - t) + 0.024 * t]; }; m.surf(lip, lin(-1, 1, hi ? 17 : 9), [0, 0.5, 1], PAINT); m.surf((u, t) => { const p = lip(u, 1); return [p[0], p[1] - 0.032 * t, p[2] - 0.02 * t]; }, lin(-1, 1, hi ? 17 : 9), [0, 1], PAINT); }
    foil(c, m, { half: 0.76, y: (x) => 0.965 - 0.055 * Math.abs(x) ** 3.5, z: (x) => 1.91 - 0.06 * x * x, chord: 0.22, th: 0.016, camber: 0.018, slot: PAINT, tilt: 0.1 });
  },
};

// ---------------------------------------------------------------- its wheel: seven thin spokes that fork before they reach the rim, standing right out at the edge
export function fork({ m, rr, h, q, lin, lathe, RIM, TRIM }) {
  const TAU = PI * 2, R = rr - 0.012; lathe([[h - 0.002, rr], [h - 0.006, rr - 0.012], [h - 0.03, R - 0.006], [h - 0.07, R - 0.01]], RIM);
  const hub = 0.034, D = 0.05, x = (t) => h - D + (D - 0.008) * Math.max(0, t) ** 2;
  for (let k = 0; k < 7; k++) for (const s of [-1, 1]) {
    const a0 = (k / 7) * TAU, f = (t, v) => { const r = hub + (R - hub) * t, sp = s * (0.0055 + 0.2 * r * ss(0.38, 1, t) * 0.9), u = (v - 0.5) * 0.0125 * (1.15 - 0.3 * t); return [x(t) - 0.004 * Math.abs(2 * v - 1), Math.cos(a0) * r - Math.sin(a0) * (sp + u), Math.sin(a0) * r + Math.cos(a0) * (sp + u)]; };
    const n = q > 0.5 ? 9 : 4; m.surf(f, lin(0, 1, n), [0, 0.5, 1], RIM); if (q > 0.5) for (const v of [0, 1]) m.surf((t, e) => { const p = f(t, v); return [p[0] - 0.026 * e, p[1], p[2]]; }, lin(0, 1, n), [0, 1], TRIM);
  }
  m.cyl(h - D + 0.004, 0, 0, 0.034, 0.044, 0.022, RIM, 'x', 14); m.cyl(h - D + 0.018, 0, 0, 0.017, 0.02, 0.012, TRIM, 'x', 6);
}
