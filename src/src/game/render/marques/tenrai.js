import { clamp, ss, mix, gauss, cut, belt, corner, plate, foil, pipe, tag, mirror } from './tools.js';

// TENRAI HX
// A drop of glass set far forward, and round it a body with holes in it: air goes in at the nose and out over the bonnet, in at the
// door and out through the tail. Two struts bridge from the roof to the hips with daylight under them.
const tLo = (z) => mix(0.3, 0.3, ss(-0.8, 0.8, z)), tHi = (z) => mix(0.52, 0.795, ss(-0.75, 0.5, z));
const tSlot = (a) => -1.9 + 0.6 * a * a; // the slot in the bonnet: where its front lip ends, swept back like the leading edge of a wing
export const tenrai = {
  L: 4.6, wr: 0.335, wrR: 0.352, zf: -1.36, zr: 1.27, tw: 0.25, twR: 0.335, arch: 0.368, archR: 0.386, sill: 0.13, tail0: 0.44, floor1: 0.24, nose0: 0.114, snout: -0.055, lip: 0.016,
  hw: [[-2.3, 0.7], [-2.25, 0.79], [-2.12, 0.87], [-1.8, 0.95], [-1.36, 0.985], [-0.95, 0.955], [-0.5, 0.89], [0, 0.9], [0.55, 0.97], [0.95, 1.0], [1.27, 1.005], [1.8, 0.965], [2.12, 0.88], [2.25, 0.8], [2.3, 0.72]],
  ys: [[-2.3, 0.405], [-2.05, 0.548], [-1.72, 0.7], [-1.36, 0.775], [-1.0, 0.75], [-0.4, 0.725], [0.2, 0.775], [0.8, 0.865], [1.27, 0.91], [1.8, 0.895], [2.3, 0.84]],
  yc: [[-2.3, 0.312], [-1.9, 0.44], [-1.5, 0.564], [-1.2, 0.648], [-1.0, 0.692], [-0.6, 0.77], [0.4, 0.83], [1.0, 0.8], [1.6, 0.775], [2.3, 0.8]],
  prof: [[0, 0.085], [0.08, 0.035], [0.3, 0.012], [0.55, 0], [0.8, 0.012], [0.92, 0.04], [1, 0.095]], scallop: 0, bulge: 0.13, bulgeR: 0.09, peak: 0.36,
  zs: [-1.9, -1.885, -1.42, -0.95, -0.9, -0.85, -0.75, -0.65, 0.78, 0.8, 0.82, 0.84, 0.86],
  cut: (z, H, y) => 0.2 * ss(-0.9, 0.2, z) * (1 - ss(0.815, 0.862, z)) * ss(tLo(z) - 0.035, tLo(z) + 0.05, y) * (1 - ss(tHi(z) - 0.05, tHi(z) + 0.02, y))
    + 0.095 * (z > -1.02 ? 1 - ss(-0.95, -0.7, z) : 0) * ss(0.2, 0.25, y) * (1 - ss(0.56, 0.64, y)), rows: // the second: where the front wheel breathes out
    (z) => [tLo(z) - 0.035, tLo(z) + 0.05, tHi(z) - 0.05, tHi(z) + 0.02],
  dip: (z, a) => 0.075 * ss(tSlot(a) - 0.05, tSlot(a) - 0.012, z) * (1 - ss(tSlot(a) + 0.03, tSlot(a) + 0.42, z)) * (1 - ss(0.34, 0.54, a)) + // the nose duct comes out behind a sharp lip, and the bonnet climbs back to its own line
    0.17 * gauss(a - 0.62, 0.17) * ss(0.05, 0.7, z) * (1 - 0.55 * ss(1.6, 2.2, z)),
  roof: [[-1.2, 0.67], [-0.8, 0.85], [-0.4, 1.01], [0, 1.092], [0.28, 1.1], [0.7, 1.05], [1.1, 0.965], [1.62, 0.84]],
  cab: [[-1.2, 0.5], [-0.9, 0.62], [-0.4, 0.715], [0, 0.715], [0.4, 0.62], [0.8, 0.45], [1.2, 0.29], [1.62, 0.15]], cz: [-1.2, 1.62], tumble: 0.25, square: 0.32,
  rail: 0.9, railAt: (z) => mix(0.2, 0.9, clamp((z + 1.18) / 1.0, 0, 1)), screen: [-1.14, -0.2], roofPanel: [-0.14, 0.62], roofSlot: 2, style: 'marque', wheel: 'blade', sz: -0.2, mirrors: true, wing: { at: [0, 0.9, 1.95], rise: 0.13, tilt: [-0.1, -0.98] },
  seat: { eye: [0.36, 0.945, 0.29], tip: 0.11, base: [0.7, -1.14], head: [1.05, -0.17], wb: 0.74, wt: 0.58, wheel: [0.36, 0.64, -0.2], tilt: 0.38, rim: 0.17, dy: -0.03, style: 'gt', cut: -1.12, roof: 1, sq: 0.4, hood: 1.0 },
  faces(c) {
    const { m, aero, stay, nose, tail, Sd, deck, canopy, hi, mid, lin, lamps, Z0, Z1, S } = c, { PAINT, STRIPE, TRIM, RUBBER, METAL, HEAD, TAIL, DRL, LINE, LENS, RED, CALIPER } = c;
    // THE FRONT, from the road up. A flat splitter with a real edge to it, standing out from under the nose; above it a sharp leading edge, low in the middle, and the face
    // set back in its shade. Air has three ways in and three ways out: the middle mouth cools the car and comes out of the slot in the bonnet, each corner duct feeds the
    // wheel and leaves behind it, and what goes under the splitter runs the length of the floor to the fins at the back
    c.slab(m, (x) => c.plan(x) - 0.062, 0.92, 0.088, 0.024, 0.85, TRIM, 0, S.zf - S.arch - 0.012);
    m.patch(nose, [[-0.53, 0.04], [0.53, 0.04], [0.4, 0.74], [-0.4, 0.74]], RUBBER, 0.005, 12, 5); if (hi) for (const v of [0.26, 0.5]) m.surf((u, t) => { const p = nose(u * (0.49 - 0.18 * v), v + 0.05 * t); return [p[0], p[1], p[2] - 0.008 - 0.022 * (1 - t)]; }, lin(-1, 1, 8), [0, 1], TRIM); // the coolers, two vanes across them
    m.mirrorX(() => {
      m.surf((u, v) => { const p = nose(mix(0.69, 0.56, v) + (1 - mix(0.69, 0.56, v)) * u, mix(0.04, 0.8, v)); return [p[0] + 0.01 * u ** 4, p[1], p[2] - 0.007 - 0.004 * u]; }, hi ? [0, 0.2, 0.4, 0.6, 0.75, 0.85, 0.93, 1] : [0, 0.4, 0.75, 1], lin(0, 1, hi ? 9 : 5), RUBBER); belt(c, Z0, -2.13, (z) => c.low(z) + 0.012, (z) => mix(0.35, 0.27, (z - Z0) / 0.17), RUBBER, 0.01, 6, hi ? 9 : 5); // the corner duct runs round on to the flank
      corner(c, -1, c.low(Z0) + 0.012, 0.35, RUBBER, 9);
      belt(c, -2.13, -1.735, c.low, (z) => c.low(z) + 0.045, TRIM, 0.006, 6, 4); // and the floor shows below it
      // the lamp: the tail's own line, seen from the front. Level under the leading edge, a kick up at the corner, then back along the wing the way the air goes, to a point
      const vAt = (u, y) => { let a = 0, b = 1; for (let i = 0; i < 12; i++) { const v = (a + b) / 2; if (nose(u, v)[1] < y) a = v; else b = v; } return (a + b) / 2; }, kick = (u) => 0.02 * Math.log(1 + Math.exp(Math.min(40, (u - 0.74) / 0.02)));
      const at = (s, dy, off) => { const k = clamp(s - 1, 0, 1), u = Math.min(s, 1), y = 0.283 + 0.24 * kick(u) + 0.235 * k + dy * (1 - k * k), z = mix(Z0, -1.86, k), p = s <= 1 ? nose(u, vAt(u, y)) : Sd(z, c.hAt(z, y)); return [p[0] + off * (s <= 1 ? 0.5 * u ** 8 : 1), p[1], p[2] - off * (1 - k)]; };
      const band = (lo, up, off, slot) => { for (const q of [hi ? [0.6, 0.66, 0.7, 0.74, 0.78, 0.84, 0.92, 1] : [0.6, 0.72, 0.8, 1], lin(1, 2, hi ? 9 : 4)]) m.surf((s, t) => at(s, mix(lo, up, t), off), q, [0, 1], slot); };
      band(-0.022, 0.02, hi ? 0.01 : 0.016, TRIM); band(-0.0075, 0.0075, hi ? 0.015 : 0.024, DRL);
      if (mid) for (const u of [0.7, 0.785, 0.87]) { const p = nose(u, vAt(u, 0.243)); m.box(p[0], 0.243, p[2] - 0.012, 0.042, 0.02, 0.02, HEAD, { ry: -0.3 }); } { const p = nose(0.785, vAt(0.785, 0.243)); lamps.head.push([p[0], 0.35, p[2] - 0.02]); lamps.halo = 0.5; } // where its glow hangs: a little over the lamp, clear of the road
      // the slot in the bonnet, under a lip that shades it
      m.surf((t, u) => { const p = deck(tSlot(u) - 0.02 + 0.36 * t, u); return [p[0], p[1] + (hi ? 0.01 : 0.024), p[2]]; }, lin(0, 1, hi ? 10 : 5), hi ? [0, 0.1, 0.2, 0.3, 0.36, 0.42, 0.47] : [0, 0.17, 0.33, 0.47], RUBBER);
      { const L = (t, u) => { const p = deck(tSlot(u) - 0.12, u), q = deck(tSlot(u) - 0.2, u), d = (p[1] - q[1]) / (p[2] - q[2]); return [p[0], p[1] + 0.001 + d * 0.135 * t + 0.009 * t, p[2] + 0.135 * t]; }; m.surf(L, [0, 0.5, 1], lin(0, 0.475, hi ? 8 : 4), PAINT); m.surf((k, u) => { const p = L(1, u); return [p[0], p[1] - 0.018 * k, p[2] - 0.01 * k]; }, [0, 1], lin(0, 0.475, hi ? 8 : 4), PAINT); }
      for (const wall of [0, 1]) m.surf((t, u) => { const z = tSlot(0) - 0.04 + 0.45 * t, w = 0.05 - 0.034 * t; return [wall ? w : w * u, deck(z, 0)[1] + S.dip(z, 0) + 0.008 - (wall ? 0.004 + 0.086 * u : 0.004 * u * u), z]; }, lin(0, 1, hi ? 8 : 4), [0, 1], PAINT); // a spine down the middle parts the two streams
      if (hi) m.surf((t, u) => { const z = tSlot(u) + 0.13 + 0.045 * t; return [deck(z, u)[0], deck(z, u)[1] + S.dip(z, u) * (0.62 + 0.3 * t), z]; }, [0, 0.5, 1], lin(0.05, 0.46, 7), PAINT); // and a vane across each half turns the air up and over the glass
      // the top of the arch cut into slats, level with the paint: the pressure the wheel pumps up gets out here
      for (let k = 0; k < (hi ? 5 : 2); k++) { const d = hi ? 0.066 : 0.15, z = -1.53 + k * d; m.patch(deck, [[z, 0.7], [z + d * 0.55, 0.7], [z + d * 0.55 + 0.012, 0.9], [z + 0.012, 0.9]], RUBBER, 0.004, 2, 3); }
      // the tunnel along the door, a floating rail across its mouth, the live line inside
      m.surf((z, t) => { const y = mix(tLo(z) + 0.035, tHi(z) - 0.03, 0.45 + (t - 0.45) * Math.max(0, ss(-0.55, 0.12, z)) ** 0.8), p = Sd(z, c.hAt(z, y)); return [p[0] + 0.003, y, z]; }, lin(-0.53, 0.845, hi ? 26 : 8), lin(0, 1, hi ? 9 : 4), RUBBER);
      m.surf((z, t) => { const y = mix(tLo(z) + 0.09, tLo(z) + 0.105, t), p = Sd(z, c.hAt(z, y)); return [p[0] + 0.006, y, z]; }, lin(-0.42, 0.8, hi ? 26 : 8), [0, 1], LINE);
      m.tube([[c.hw(-0.86) - 0.03, 0.42, -0.86, 0.012, 0.02], [c.hw(-0.5) + 0.028, 0.4, -0.5, 0.016, 0.045], [c.hw(0.1) + 0.05, 0.43, 0.1, 0.016, 0.055], [c.hw(0.6) + 0.024, 0.53, 0.6, 0.015, 0.05], [c.hw(0.9) - 0.03, 0.62, 0.92, 0.012, 0.03]], PAINT, hi ? 18 : 8, hi ? 10 : 6, 0.7);
      m.tube([[c.hw(-0.95) - 0.05, 0.102, -0.95, 0.09, 0.012], [c.hw(0) + 0.03, 0.102, 0, 0.1, 0.012], [c.hw(0.88) - 0.0, 0.102, 0.86, 0.09, 0.012]], TRIM, 10, 6); m.patch(Sd, [[-0.96, 0.0], [0.86, 0.0], [0.86, 0.16], [-0.96, 0.12]], TRIM, 0.004, 20, 3);
      if (mid) { cut(c, Sd, [-0.78, 0.13], [-0.66, 0.995], [0.007, 0], 16); cut(c, Sd, [0.3, 0.8], [0.4, 0.995], [0.007, 0], 5); cut(c, deck, [-1.24, 0.0], [-1.1, 0.62], [0.008, 0], 10); }
      { const end = (t) => mix(-0.835, -0.765, t), Y = (k, t) => mix(0.23, 0.605 - 0.045 * k, t); m.surf((k, t) => { const z = mix(-0.988, end(t), k), y = Y(k, t), p = Sd(z, c.hAt(z, y)); return [p[0] + (hi ? 0.004 : 0.01), y, z]; }, lin(0, 1, 5), lin(0, 1, hi ? 7 : 4), RUBBER);
        for (const v of hi ? [0.32, 0.62] : [0.5]) m.surf((k, t) => { const z = mix(-0.985, end(v) + 0.02, k), y = Y(k, v) + 0.012 * t + 0.03 * k; return [c.skin(z, c.hAt(z, y))[0] - 0.01 - 0.035 * t, y, z]; }, lin(0, 1, 4), [0, 1], TRIM); } // the way out behind the wheel: its back edge leans with the door line, vanes across it
      // struts: from the roof edge out to the hip, clear of the deck
      { const r0 = canopy(0.34, S.rail - 0.1), h1 = deck(1.62, 0.8), w = 0.11, T = (t, u, k) => { const z = mix(0.3, 1.66, t), bow = Math.sin(Math.PI * t) * 0.055; return [mix(r0[0], h1[0], Math.max(0, t) ** 1.25) + (u - 0.5) * mix(w, 0.16, t), mix(r0[1] - 0.012, h1[1] + 0.004, t) + bow - k * 0.02 + 0.012 * (1 - (2 * u - 1) ** 2), z]; };
        const tt = lin(0, 1, hi ? 18 : 8); m.surf((t, u) => T(t, u, 0), tt, lin(0, 1, 5), PAINT); m.surf((t, u) => T(t, u, 1), tt, [0, 1], TRIM); for (const u of [0, 1]) m.surf((t, k) => T(t, u, k), tt, [0, 1], PAINT); }
      m.patch(deck, [[0.55, 0.5], [2.1, 0.46], [2.1, 0.76], [0.5, 0.74]], TRIM, 0.004, 18, 7); // the floor of the channel beside the glass
      if (hi) for (let k = 0; k < 6; k++) m.surf((u, t) => { const p = deck(1.0 + k * 0.17 + 0.08 * t, u); return [p[0], p[1] + 0.008 + 0.024 * t, p[2]]; }, lin(0.5, 0.74, 5), [0, 1], RUBBER);
      // glasshouse: dark all round
      m.patch(canopy, [[0.36, 0.05], [0.56, 0.05], [0.44, S.rail], [0.3, S.rail]], TRIM, 0.006, 4, 6); m.patch(canopy, [[0.7, 0.05], [1.58, 0.05], [1.56, S.rail], [0.66, S.rail]], TRIM, 0.006, 8, 6);
      mirror(c, -0.74, { y: 0.15, x: 0.12, w: 0.1, h: 0.04 });
      // the tail lamp: ONE line of light either side of the pipes, dead level, that kicks up over the hip and runs out to a point on the flank.
      // Heights are in metres, so it stays straight while the bodywork above it rolls. A bright core in fluted red glass, in a smoked black channel
      { const vAt = (u, y) => { let a = 0, b = 1; for (let i = 0; i < 13; i++) { const v = (a + b) / 2; if (tail(u, v)[1] < y) a = v; else b = v; } return (a + b) / 2; }, bend = (u) => 0.022 * Math.log(1 + Math.exp(Math.min(40, (u - 0.7) / 0.022)));
        const at = (s, dy, off) => { // s 0..1 from the middle to the corner, 1..2 along the flank
          const k = clamp(s - 1, 0, 1), u = Math.min(s, 1), y = 0.684 + 0.4 * bend(u) + 0.026 * k + dy * (1 - k * k), z = mix(Z1, 1.84, k), p = s <= 1 ? tail(u, vAt(u, y)) : Sd(z, c.hAt(z, y)), o = mix(0.6 * u ** 8, 1, ss(0, 0.4, k)), d = Math.hypot(1, o); return [p[0] + (off * o) / d, p[1], p[2] + (off * (1 - 0.8 * ss(0, 0.4, k))) / d]; };
        const n = hi ? [...lin(0.215, 0.64, 7), ...lin(0.66, 0.76, 6), ...lin(0.8, 1, 7)] : [0.215, 0.62, 0.69, 0.74, 0.88, 1], f = lin(1, 2, hi ? 9 : 4);
        const band = (lo, up, off, slot, crown = 0) => { for (const q of [n, f]) m.surf((s, t) => at(s, mix(lo, up, t), off + crown * (1 - (2 * t - 1) ** 2)), q, crown && hi ? [0, 0.25, 0.5, 0.75, 1] : [0, 1], slot); };
        band(-0.044, 0.04, 0.02, LENS); band(-0.031, 0.03, 0.025, RED); band(-0.0145, 0.0135, 0.029, TAIL, 0.008);
        if (hi) for (let k = 0; k < 66; k++) { const s0 = 0.232 + k * 0.0195; m.surf((i, t) => at(s0 + 0.0085 * i + 0.009 * t, mix(-0.031, 0.03, t), 0.0265), [0, 1], [0, 1], CALIPER); } }
      { const p = tail(0.115, 0.7); pipe(c, p[0], p[1], p[2] + 0.0, 0.066, 0.13); lamps.pipe.push([p[0], p[1], p[2] + 0.06], [-p[0], p[1], p[2] + 0.06]); } lamps.tail.push(tail(0.8, 0.8));
      for (const u of [0.14, 0.38, 0.62, 0.86]) { const p = tail(u, 0); plate(c, m, p[0], [[Z1 - 0.62, 0.16], [Z1 + 0.02, 0.24], [Z1 + 0.05, 0.42], [Z1 - 0.1, 0.46], [Z1 - 0.62, 0.2]], 0.012, TRIM); }
    });
    m.patch(tail, [[-0.97, 0], [0.97, 0], [0.93, 0.8], [-0.93, 0.8]], RUBBER, 0.012, 20, 6); if (hi) for (let k = 0; k < 2; k++) m.patch(tail, [[-0.9, 0.36 + k * 0.1], [0.9, 0.36 + k * 0.1], [0.9, 0.375 + k * 0.1], [-0.9, 0.375 + k * 0.1]], TRIM, 0.022, 16, 2);
    { const p = tail(0, 0.27); tag(c, [0, p[1], p[2] + 0.05], 1, 'TNR-01', 0.32); }
    // a spine from the roof to the tail
    m.surf((z, t) => { const h = 0.05 * ss(0.62, 1.0, z) * (1 - 0.4 * ss(1.7, 2.15, z)), y = Math.max(z < 1.6 ? c.roof(z) : 0, deck(z, 0)[1]); return [0.012 * (1 - 2 * Math.abs(t)) * 0 + (t * 0.02) * (1 - 0.6 * (1 - Math.abs(t))), y - 0.02 + (h + 0.02) * (1 - Math.abs(t)), z]; }, lin(0.62, 2.16, hi ? 18 : 8), [-1, -0.2, 0, 0.2, 1], PAINT);
    // the wing that moves: its own part, hinged where it stands
    foil(c, aero, { half: 0.79, y: (x) => 0.035 - 0.02 * x * x, z: (x) => 0.03 - 0.05 * x * x, chord: 0.3, th: 0.02, camber: 0.022, slot: PAINT, tilt: 0.05 }); aero.surf((x, t) => [x * 0.77, 0.062 - 0.02 * x * x, 0.155 - 0.05 * x * x + 0.018 * t], lin(-1, 1, 11), [0, 1], TAIL);
    (hi ? stay : aero).mirrorX(() => { (hi ? stay : aero).box(0.42, -0.17, 0.0, 0.02, 0.4, 0.07, TRIM); }); /* legs of their own only where you see them */ aero.mirrorX(() => { aero.box(0.792, 0.02, 0.0, 0.012, 0.075, 0.32, TRIM); });
  },
};
