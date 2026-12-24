// VANTA GT, the modern grand tourer. Everything that matters stands in front of the driver and nothing else shouts: a blade of a dash in charcoal
// suede, a slim instrument that floats on the column and leans to you, a thin wheel with no button on it, a tall narrow screen turned your way, and a
// bare carbon spine with six machined things to touch. Warm grey leather, satin metal, one accent: the car's own line colour.
import { THREE, Parts, S, FEEL, skin, area, tall, mat4, on, lin, ss, mix, fillet, rrect, inset, disc, panel, panels, panelGeo, screen, glazing } from './kit.js';
import { chair, roomMirror, doorMirror, pillar, legs, pedals, rim, flatRim } from './fittings.js';
import { hands } from './hands.js';
import { SAY } from './dials.js';

const { SOFT, SUEDE, GLOSS, METAL, CARBON, STITCH, LED, KNOB, LINING, RUBBER, HOT, SKIN, SEAT, CARPET, ACCENT, DARK, A, B } = S;
const X = 0.36, CLUSTER = [0, 0, 640, 200], TALL = [640, 0, 256, 384], MARKS = 204; // where things lie on the canvas

function build(D) {
  const m = new Parts(D.eye), w = new Parts([0, 0.34, 0.5]), scr = panels(), mir = panels(), [by, bz] = D.base, [hy, hz] = D.head;

  // ---- the dash. One section, carried from door to door: a thin blade on top, a dark slot under it that breathes, a leather roll below
  const near = (x) => ss(0.27, 0.12, Math.abs(x - X)), wrap = (x) => ss(0.5, 0.8, Math.abs(x)) ** 1.5;
  const sect = (x) => { const e = wrap(x), p = near(x), lip = -0.4 + 0.075 * e - 0.05 * p, c = 0.766 + 0.006 * e - 0.012 * p, slot = -0.462 + 0.06 * e; return fillet([
    [by - 0.004, bz - 0.006, 0], [c, -0.56, 0.12], [c - 0.004, lip, 0.007], [c - 0.026, lip - 0.012, 0.006], [c - 0.034, slot, 0.004], [0.679, slot - 0.004, 0.004], [0.674, slot + 0.05, 0.012], [0.63, slot + 0.092, 0.03], [0.55, slot + 0.074, 0.03], [0.4, slot + 0.02, 0.05], [0.22, slot, 0]], 0.01, 2, false).map(([y, z]) => [x, y, z]); };
  const xs = [...lin(-0.8, -0.6, 5), ...lin(-0.5, 0.02, 6), 0.09, 0.13, 0.17, 0.21, 0.25, 0.3, 0.36, 0.42, 0.47, 0.51, 0.55, 0.59, 0.63, ...lin(0.67, 0.8, 5)], mid = sect(0), N = mid.length;
  const kind = (i) => { const [, y, z] = mid[i], [, y2] = mid[Math.min(N - 1, i + 1)], h = (y + y2) / 2; return h > 0.7415 || z < -0.5 ? SUEDE : h > 0.727 && z < 0 ? DARK : h > 0.6765 ? RUBBER : h > 0.5 ? SKIN : SOFT; };
  const rows = xs.map(sect); m.loft(rows, kind);
  const dash = skin(rows, xs), at = (y, z0 = -0.45) => { const q = mid; let b = 0, bd = 9; for (let i = 0; i < N - 1; i++) for (let f = 0; f < 1; f += 0.1) { const d = Math.abs(mix(q[i][1], q[i + 1][1], f) - y) + (mix(q[i][2], q[i + 1][2], f) < z0 ? 1 : 0); if (d < bd) { bd = d; b = i + f; } } return b; };
  const roll = at(0.655), lipS = at(0.7655, -0.43);
  m.seam(m.trace(dash, [[-0.77, roll], [-0.03, roll]], 26), SKIN); m.seam(m.trace(dash, [[0.12, roll], [0.77, roll]], 20), SKIN); // the seam along the roll
  m.seam(m.trace(dash, [[-0.78, lipS - 0.62], [0.1, lipS - 0.62]], 28), SUEDE, { two: false, w: 0.008 }); m.seam(m.trace(dash, [[0.62, lipS - 0.62], [0.78, lipS - 0.62]], 8), SUEDE, { two: false, w: 0.008 });
  m.gap(m.trace((x, k) => [x, by + 0.0035 + 0.006 * k, bz + 0.085 + 0.02 * k], [[-0.62, 0], [0.62, 0]], 12), 0.011); // where the air for the glass comes out
  // the slot: one satin blade in it the whole way, small vanes behind, and a line of light along its foot
  const blade = fillet([[-0.008, -0.0008], [0.006, -0.0016], [0.0075, 0], [0.006, 0.0016], [-0.008, 0.0008]], 0.0006, 1), slotZ = (x) => -0.462 + 0.06 * wrap(x);
  for (const [a, b, n] of [[-0.775, -0.045, 22], [0.585, 0.775, 7]]) { m.loft(lin(a, b, n).map((x) => blade.map(([u, v]) => [x, 0.7 + v, slotZ(x) + 0.026 + u])), METAL, { loop: true, hard: 60 }); m.light(m.trace((x, k) => [x, 0.6775 + 0.001 * k, slotZ(x) + 0.022 + 0.006 * k], [[a, 0], [b, 0]], n), 0.0022);
    for (let x = a + 0.02; x < b; x += 0.026) m.box(x, 0.7, slotZ(x) + 0.008, 0.0016, 0.036, 0.018, RUBBER, { ry: 0.25 }); }

  // ---- the instrument: a thin pod standing free of the dash on two short arms, bent a little round the driver
  const P = mat4(X, 0.77, -0.388, -0.285), pw = 0.3, ph = 0.094, face = rrect(pw + 0.014, ph + 0.014, 0.017, 5);
  m.loft([[1, 0], [1, -0.006], [0.985, -0.016], [0.86, -0.034], [0.6, -0.042]].map(([k, z]) => face.map(([x, y]) => [x * k, y * k, z - 0.001])), DARK, { loop: true, M: P }); m.face(P, inset(face, 0).map(([x, y]) => [x * 0.6, y * 0.6]), DARK, { z: -0.043, flip: true });
  m.bezel(on(P, 0, 0, 0.0024), face, 0.0016, 0.006, METAL, { lip: 0.002, bevel: 0.0005 }); m.plate(on(P, 0, 0, 0.0006), inset(face, 0.0014), 0.004, GLOSS, { bevel: 0.0004 }); panel(scr, on(P, 0, 0, 0.0011), pw, ph, area(...CLUSTER), 0, 0.011);
  { // the brow: a sliver of carbon over the glass, suede on its under side so that nothing shines back
    const rows = lin(-1, 1, 19).map((u) => { const x = u * (pw / 2 + 0.0068), y = ph / 2 + 0.0085 - 0.011 * ss(0.88, 1, Math.abs(u)) ** 2, out = 0.032 * (1 - 0.8 * u * u); return [[x, y - 0.0012, -0.012], [x, y + 0.0026, -0.012], [x, y + 0.0034, out * 0.6], [x, y + 0.0024, out], [x, y + 0.0004, out + 0.0008], [x, y - 0.001, out]]; }); m.loft(rows, (i) => (i < 2 ? CARBON : i < 4 ? METAL : SUEDE), { loop: true, M: P, hard: 30 }); }
  for (const s of [-1, 1]) m.sweep([[X + s * 0.05, 0.735, -0.424, 1], [X + s * 0.042, 0.7, -0.412, 1], [X + s * 0.022, 0.636, -0.335, 1]], rrect(0.014, 0.008, 0.002, 2), METAL, { n: 7, up: [1, 0, 0] });
  m.sweep([[X, 0.6, -0.42, 1.25], [X, 0.62, -0.3, 1.1], [X, 0.634, -0.205, 1]], fillet([[-0.034, -0.032], [0.034, -0.032], [0.027, 0.024], [-0.027, 0.024]], 0.013, 3), SOFT, { n: 5 }); // the column

  // ---- the tall screen, on its own stem
  const C = mat4(0.012, 0.672, -0.352, -0.2, 0.4); screen(m, scr, C, 0.112, 0.168, tall(...TALL), { t: 0.004, d: 0.009, r: 0.007, frame: METAL });
  m.loft([[1, -0.009], [0.9, -0.016], [0.6, -0.022]].map(([k, z]) => rrect(0.12, 0.176, 0.01, 4).map(([x, y]) => [x * k, y * k, z])), DARK, { loop: true, M: C }); m.sweep([[0.002, 0.664, -0.374, 1], [-0.004, 0.63, -0.42, 1.2]], rrect(0.05, 0.05, 0.008, 2), DARK, { n: 2, up: [1, 0, 0], cap: 0 });

  // ---- the spine: bare carbon running out from under the dash and back between the seats, leather on its flanks
  const cx = -0.02, ridge = (z) => 0.562 - 0.075 * ss(-0.4, 0.05, z) - 0.018 * ss(0.1, 0.5, z), wide = (z) => 0.05 - 0.008 * ss(-0.35, 0.1, z);
  const spine = (z) => { const y = ridge(z), b = wide(z), o = 0.105 + 0.02 * ss(-0.1, -0.4, z); return fillet([[-o - 0.012, 0.2], [-o, y - 0.075, 0.03], [-b - 0.03, y - 0.03, 0.02], [-b - 0.004, y - 0.022, 0.002], [-b, y - 0.002, 0.003], [-b + 0.008, y, 0.002], [b - 0.008, y, 0.002], [b, y - 0.002, 0.003], [b + 0.004, y - 0.022, 0.002], [b + 0.03, y - 0.03, 0.02], [o, y - 0.075, 0.03], [o + 0.012, 0.2]], 0.01, 2, false).map(([x, yy]) => [cx + x, yy, z]); };
  const sp = spine(0), nS = sp.length; m.loft([-0.43, -0.38, -0.33, -0.28, -0.23, -0.18, -0.12, -0.05, 0.03, 0.12, 0.24, 0.4, 0.6, 0.8].map(spine), (i) => { const x = Math.abs((sp[i][0] + sp[Math.min(nS - 1, i + 1)][0]) / 2 - cx), y = (sp[i][1] + sp[Math.min(nS - 1, i + 1)][1]) / 2; return y > ridge(0) - 0.024 && x < wide(0) + 0.006 ? CARBON : SKIN; });
  for (const s of [-1, 1]) m.seam(m.trace((z, k) => { const q = spine(z), i = s < 0 ? 4 : nS - 5; return [mix(q[i][0], q[i - s][0], 0.5 + k), mix(q[i][1], q[i - s][1], 0.5 + k), z]; }, [[-0.4, 0], [0.75, 0]], 18), SKIN, { two: false, w: 0.009 });
  const top = (z, x = 0) => mat4(cx + x, ridge(z) + 0.0002, z, -Math.PI / 2 + Math.atan2(ridge(z - 0.01) - ridge(z + 0.01), 0.02)); // lying on the carbon, its up is forwards
  const put = (z, o, x = 0) => { const M = top(z, x); m.contact(M, o, CARBON, 0.01, 0.75); return M; };
  { const M = put(-0.335, disc(0.019, 16)); m.turn(M, [[0.0195, 0], [0.0195, 0.003], [0.0185, 0.0042], [0.0158, 0.0042], [0.0152, 0.002, RUBBER], [0.0148, 0.002, RUBBER], [0.0146, 0.0052, ACCENT], [0.0138, 0.006, ACCENT], [0.004, 0.0054, ACCENT], [0.0001, 0.0054, ACCENT]], METAL, { seg: 24 }); // start
    m.plate(on(M, 0, 0.0008, 0.0059), rrect(0.0016, 0.0085, 0.0008, 2), 0.0004, KNOB, { bevel: 0.0002 }); }
  [0, 1, 2].forEach((k) => { const o = rrect(0.0245, 0.017, 0.003, 3), M = put(-0.291, o, (k - 1) * 0.027); m.key(M, 0.0245, 0.017, { slot: GLOSS, out: 0.0034, r: 0.003 }); panel(scr, on(M, 0, 0, 0.0036), 0.016, 0.012, area(2 + k * 50, MARKS + 2, 46, 44)); });
  for (const s of [-1, 1]) { const M = put(-0.236, disc(0.0165, 14), s * 0.021); m.knob(M, 0.0145, 0.017, { side: METAL, cap: DARK, turn: s * 0.7, seg: 22 }); }
  for (const s of [-1, 0, 1]) { const M = put(-0.186, disc(0.0065, 8), s * 0.021); m.toggle(M, 0.02, { up: s ? 1 : -1, nut: METAL }); }
  for (const z of [-0.375, -0.12]) for (const s of [-1, 1]) m.bolt(top(z, s * (wide(z) - 0.012)), 0.0036, METAL);
  { const z = 0.14, M = top(0.13); m.plate(on(M, 0, 0, 0.001), rrect(0.062, 0.15, 0.012, 4), 0.002, RUBBER, { bevel: 0.0006 }); void z; } // a tray for a phone
  m.sweep([[cx, 0.49, 0.3, 1], [cx, 0.505, 0.45, 1.04], [cx, 0.5, 0.75, 1.04]], fillet([[-0.062, -0.03], [0.062, -0.03], [0.058, 0.018], [-0.058, 0.018]], 0.014, 3), SKIN, { n: 7, cap: 0.006 }); // the armrest

  // ---- the doors: a suede roll that carries on from the dash, a pull of machined metal, an armrest that grows out of the skin
  const belt = by + 0.04, door = (z) => { const f = ss(-0.5, -0.2, z), a = ss(-0.45, -0.1, z) * ss(1.1, 0.7, z), q = 0.052 * a; return fillet([[0.812, belt - 0.006], [0.806, belt, 0.004], [0.752 - 0.004 * f, belt - 0.004, 0.014], [0.748, belt - 0.03, 0.012], [0.772, belt - 0.042, 0.006], [0.778, 0.655, 0.02], [0.772 - q, 0.61, 0.012], [0.758 - q, 0.596, 0.012], [0.764 - q, 0.548, 0.02], [0.784, 0.5, 0.03], [0.78, 0.33, 0.03], [0.755, 0.3, 0.008], [0.752, 0.2]], 0.01, 2, false); };
  const zs = [-0.66, -0.52, -0.42, -0.34, -0.26, -0.18, -0.08, 0.08, 0.3, 0.7, 1.1], dn = door(0), nD = dn.length, what = (i) => { const y = (dn[i][1] + dn[i + 1][1]) / 2; return y > belt - 0.036 ? SUEDE : y > 0.618 ? SKIN : y > 0.52 ? SKIN : y > 0.318 ? SOFT : CARPET; };
  for (const s of [-1, 1]) {
    const card = zs.map((z) => door(z).map(([x, y]) => [s * x, y, z])), f = skin(card, zs), find = (y) => { for (let i = 1; i < nD - 1; i++) if (dn[i + 1][1] <= y) return i + (dn[i][1] - y) / (dn[i][1] - dn[i + 1][1] || 1); return 1; };
    m.loft(card, what);
    m.light(m.trace(f, [[-0.5, find(belt - 0.05)], [1, find(belt - 0.05)]], 16), 0.0022); m.seam(m.trace(f, [[-0.42, find(0.64)], [1, find(0.64)]], 18), SKIN); m.gap(m.trace(f, [[-0.52, find(belt - 0.045)], [-0.515, find(0.56)], [-0.5, find(0.34)]], 10));
    m.sweep([[s * 0.792, 0.705, -0.285, 1], [s * 0.756, 0.703, -0.262, 1], [s * 0.75, 0.694, -0.15, 1], [s * 0.756, 0.685, -0.04, 1], [s * 0.792, 0.682, -0.016, 1]], rrect(0.007, 0.012, 0.003, 1), METAL, { n: 12, up: [0, 1, 0] }); // the pull
    { const G = mat4(s * 0.7795, 0.41, -0.34, 0, -s * Math.PI / 2); m.turn(G, [[0.066, 0], [0.066, 0.003], [0.063, 0.0045], [0.06, 0.003], [0.0001, 0.005]].map((q, i) => (i > 3 ? [...q, B] : q)), METAL, { seg: 20 }); } // the speaker
    for (const k of [0, 1]) m.key(mat4(s * 0.71, 0.6045, -0.02 + k * 0.034, -Math.PI / 2, 0, 0), 0.018, 0.028, { slot: DARK, out: 0.003 }); // the windows
    // the pillar, and the rail over the door in one line with it
    pillar(m, [[s * (D.wb + 0.012), by - 0.025, bz + 0.02, 1.25], [s * mix(D.wb, D.wt, 0.45), mix(by, hy, 0.5) + 0.004, mix(bz, hz, 0.47), 1], [s * (D.wt + 0.02), hy + 0.012, hz + 0.02, 1.15], [s * (D.wt + 0.04), hy + 0.036, hz + 0.3, 1.5]], 0.026, 0.046, SUEDE, { r: 0.006, n: 16 });
    m.sweep([[s * (D.wt + 0.036), hy + 0.034, hz + 0.2, 1], [s * (D.wt + 0.05), hy + 0.034, hz + 0.6, 1], [s * (D.wt + 0.05), hy + 0.01, hz + 1.3, 1]], rrect(0.046, 0.04, 0.012, 3), SUEDE, { n: 6 });
    doorMirror(m, mir, s, [0.965, 0.848, -0.67], 0.17, 0.092, [0.79, belt - 0.004, -0.6], { ry: 0.3, arm: RUBBER, chord: 0.016 });
  }

  // ---- overhead: a suede roof, two thin visors lying in it, a small light between them, the mirror on a blade
  const roofAt = (x, z) => hy + 0.022 * (1 - (x / (D.wt + 0.05)) ** 2) + 0.045 * ss(0, 0.3, z - hz) - 0.03 * ss(0.5, 1.3, z - hz);
  m.loft([-0.03, -0.012, 0.02, 0.07, 0.14, 0.24, 0.45, 0.8, 1.3].map((dz, j) => lin(-1, 1, 13).map((u) => [u * (D.wt + 0.05), roofAt(u * (D.wt + 0.05), hz + dz) + (j === 0 ? 0.014 : 0), hz + dz])), (i) => (i < 0 ? RUBBER : LINING));
  for (const x of [-0.33, 0.35]) { const M = mat4(x, roofAt(x, hz + 0.085) - 0.0035, hz + 0.085, Math.PI / 2 - 0.2); m.plate(M, rrect(0.3, 0.115, 0.014, 4), 0.006, SKIN, { bevel: 0.002 }); }
  { const M = mat4(0.01, roofAt(0, hz + 0.09) - 0.003, hz + 0.09, Math.PI / 2 - 0.16); m.plate(M, rrect(0.085, 0.09, 0.012, 4), 0.006, DARK, { bevel: 0.0015 }); for (const s of [-1, 1]) m.plate(on(M, s * 0.021, 0.012, 0.001), rrect(0.026, 0.03, 0.005, 3), 0.001, KNOB, { bevel: 0.0003 }); }
  roomMirror(m, mir, mat4(0.06, hy - 0.04, hz - 0.15, 0.08, 0.42), 0.176, 0.046, [0.046, hy + 0.004, hz - 0.2], { r: 0.014 });

  // ---- seats, floor, the wall in front of the feet, the legs
  const seat = [[0.4, 0.02, 0.2, 0.04, 0.05], [0.425, 0.1, 0.225, 0.062, 0.07], [0.4, 0.3, 0.24, 0.075, 0.08], [0.41, 0.46, 0.24, 0.085, 0.07], [0.56, 0.575, 0.235, 0.095, 0.05], [0.76, 0.65, 0.235, 0.09, 0.045], [0.9, 0.7, 0.19, 0.045, 0.04], [0.99, 0.73, 0.125, 0.02, 0.04], [1.075, 0.75, 0.105, 0.012, 0.035]];
  chair(m, -X, seat, { n: 20 }); chair(m, X, seat, { to: 0.32, n: 7, sew: false });
  m.surf((x, z) => [x, 0.2, z], lin(-0.8, 0.8, 7), lin(-0.5, 1.2, 6), CARPET); m.surf((x, y) => [x, y, -0.462 - 0.05 * (0.6 - y)], lin(-0.8, 0.8, 7), [0.2, 0.35, 0.5, 0.62], SOFT); m.plate(mat4(X, 0.206, 0.02, -Math.PI / 2), rrect(0.36, 0.5, 0.03, 3), 0.006, SOFT, { bevel: 0.002 });
  legs(m, X, -0.045, { apart: 0.152 }); pedals(m, X, 0.31, -0.4);
  m.surf((x, t) => [x * D.wb, by - 0.035 + 0.03 * t, bz - 0.05 + 0.05 * t], lin(-1, 1, 9), [0, 1], RUBBER); // where the wipers sleep

  // ---- the wheel. Local: z faces the driver, y is up the wheel
  const R = D.rim, r = 0.0118, at0 = flatRim(R, 0.8), sec = fillet([[-r, -0.011], [-r * 0.2, -0.0155], [r * 0.9, -0.009], [r, 0.006], [r * 0.35, 0.0145], [-r * 0.75, 0.0125]], 0.008, 2);
  const grip = (a) => Math.max(0, Math.cos(2 * (a > Math.PI ? 2 * Math.PI - a : a) - 0.5)) ** 3, wrap2 = (a) => { const h = Math.min(a, Math.abs(Math.PI - a), 2 * Math.PI - a); return (a < Math.PI ? h < 0.86 : h < 0.5) ? A : SOFT; };
  rim(w, (a) => [...at0(a), 1 + 0.12 * grip(a)], sec, wrap2, { n: 66 });
  const ring = (a, k = 1.05) => { const [x, y] = at0(a), T = [at0(a + 0.01), at0(a - 0.01)], l = Math.hypot(T[0][0] - T[1][0], T[0][1] - T[1][1]), tx = (T[0][0] - T[1][0]) / l, ty = (T[0][1] - T[1][1]) / l; return sec.map(([u, v]) => [x + ty * u * k, y - tx * u * k, v * k]); };
  for (const a of [0.86, Math.PI - 0.86, Math.PI + 0.5, -0.5]) w.loft([ring(a - 0.011, 1.0), ring(a - 0.009, 1.05), ring(a + 0.009, 1.05), ring(a + 0.011, 1.0)], METAL, { loop: true }); // a thin metal band where the two leathers meet
  w.loft([ring(Math.PI / 2 - 0.021, 1.0), ring(Math.PI / 2 - 0.02, 1.035), ring(Math.PI / 2 + 0.02, 1.035), ring(Math.PI / 2 + 0.021, 1.0)], ACCENT, { loop: true }); // straight ahead
  { const inner = (a, k) => { const q = ring(a, 1.0), i = q.length - 1; return [0, 1, 2].map((d) => mix(q[i][d], q[0][d], 0.5 + k * 0.1)); }; for (const [a, b, n] of [[0.88, Math.PI - 0.88, 26], [-0.48, 0.84, 18], [Math.PI - 0.84, Math.PI + 0.48, 18]]) w.seam(w.trace(inner, [[a, 0], [b, 0]], n), A, { two: false, w: 0.006, lift: 0.0013 }); }
  // spokes cut from plate, open in the middle; the boss a plain disc of leather in a metal ring
  const arm = (M, L, h0, h1) => { const o = fillet([[0.03, -h0], [L * 0.5, -h1 * 0.86], [L, -h1 * 1.25], [L, h1 * 1.25], [L * 0.5, h1 * 0.86], [0.03, h0]], 0.012, 3), hole = fillet([[0.056, -h0 * 0.34], [L - 0.014, -h1 * 0.42], [L - 0.014, h1 * 0.42], [0.056, h0 * 0.34]], 0.004, 2); w.plate(M, o, 0.006, METAL, { bevel: 0.0014, holes: [hole] }); };
  for (const s of [0, Math.PI]) arm(mat4(0, 0.006, -0.0165, 0, 0, 0).multiply(mat4(0, 0, 0, 0, 0, s ? Math.PI : 0)).multiply(mat4(0, 0, 0, 0, -0.085)), R - 0.006, 0.02, 0.0125);
  arm(mat4(0, 0, -0.0165, 0, 0, -Math.PI / 2).multiply(mat4(0, 0, 0, 0, -0.1)), R * 0.8 - 0.003, 0.015, 0.011);
  w.turn(mat4(0, 0, -0.012), [[0.036, -0.05, SOFT], [0.04, -0.024, SOFT], [0.049, -0.012, DARK], [0.051, -0.004, METAL], [0.051, 0.0035, METAL], [0.0495, 0.005, METAL], [0.0462, 0.005, METAL], [0.0452, 0.0025, RUBBER], [0.0446, 0.0025, SKIN], [0.043, 0.0062, SKIN], [0.034, 0.0095, SKIN], [0.016, 0.0108, SKIN], [0.0001, 0.0108, SKIN]], SKIN, { seg: 30, hard: 34 });
  w.plate(mat4(0, 0, -0.0008), rrect(0.0035, 0.024, 0.0016, 2), 0.0012, ACCENT, { bevel: 0.0004 }); // our own mark: one short line, straight ahead
  // the paddles: long blades of carbon behind the spokes, an edge of metal where the fingers land
  for (const s of [1, -1]) { const pol = (a, q) => [s * Math.cos(a) * q, Math.sin(a) * q], o = [...lin(-0.3, 0.62, 9).map((a) => pol(a, 0.145 - 0.012 * ss(0.2, 0.62, a))), ...lin(0.5, -0.12, 6).map((a) => pol(a, 0.082))]; if (s < 0) o.reverse(); w.plate(mat4(0, 0, -0.036), fillet(o, 0.006, 2), 0.003, CARBON, { bevel: 0.0008 }); w.sweep(lin(-0.26, 0.56, 6).map((a) => [...pol(a, 0.146 - 0.012 * ss(0.2, 0.62, a)), -0.0375, 1]), rrect(0.0045, 0.005, 0.0015, 2), METAL, { n: 10, up: [0, 0, 1] }); }
  const wrists = hands(w, R, { r: 0.0128, grip: 0.2 }), elbows = [1, -1].map((s) => new THREE.Vector3(X + s * 0.31, 0.5, 0.3));

  m.bake(); w.bake({ cell: 0.008, reach: 6, strength: 0.9 });
  return { shell: m.build(), wheel: w.build(), screens: panelGeo(scr), mirrors: panelGeo(mir), wrists, elbows, ...glazing(D, belt), dash: [X, 0.77, -0.35], arm: 0.045 };
}

// ---------------------------------------------------------------- what the glass says: speed first, revs as one long rising line, the rest small and grey
const INK = '#e2e5ec', GREY = '#8b909c', DIM = 'rgba(255,255,255,.13)';
function face(ui, d) {
  const { g, T, box, line, hot, upright, clamp } = ui, v = clamp(d.rpm, 0, 1), now = hot(d), [cx, cy, cw, ch] = CLUSTER; box(cx, cy, cw, 256, '#050608');
  // the revs: from thin to thick, full width
  const x0 = 22, x1 = cw - 22, W = x1 - x0, y = 44, H = (k) => 7 + 19 * k * k, wedge = (a, b, col) => { g.fillStyle = col; g.beginPath(); const n = 10; for (let i = 0; i <= n; i++) { const k = a + ((b - a) * i) / n; g.lineTo(x0 + W * k, y - H(k)); } g.lineTo(x0 + W * b, y); g.lineTo(x0 + W * a, y); g.fill(); };
  wedge(0, 1, DIM); wedge(0.88, 1, 'rgba(255,50,52,.42)'); if (v > 0.004) wedge(0, v, now || INK); if (v > 0.03) { g.fillStyle = now || d.line; g.fillRect(x0 + W * v - 4, y - H(v) - 5, 5, H(v) + 9); }
  for (let i = 0; i <= 8; i++) { const x = x0 + (W * i) / 8; box(x - 1.5, y - H(i / 8) - 1, 3, H(i / 8) + 2, '#050608'); T(String(i), clamp(x, x0 + 5, x1 - 5), y + 15, 21, i > 6 ? '#ff6a62' : GREY, 'center', 600); }
  // the speed, and the gear beside it
  T(String(d.speed), cx + 372, 118, 132, INK, 'right', 700); T(d.unit, cx + 384, 98, 25, GREY, 'left', 600); T(String(d.gear), cx + 78, 118, 100, now || d.line, 'center', 700); box(cx + 142, 88, 2, 60, DIM);
  // the bottle and the tyres: two thin lines, read from the corner of the eye
  const row = (yy, name, k, col) => { T(name, 470, yy, 21, GREY, 'left', 600); box(470, yy + 14, 148, 7, DIM); box(470, yy + 14, 148 * clamp(k, 0, 1), 7, col); };
  row(88, 'NITROUS', d.nos, d.nosOn ? '#fff' : '#58c2ff'); row(130, 'TYRES', d.tyre, d.tyre > 0.85 ? '#ff5a4e' : d.tyre < 0.3 ? '#7db4ff' : '#c9d6c4');
  // what is printed on the keys
  ['R', 'N', 'D'].forEach((k, i) => T(k, 25 + i * 50, MARKS + 26, 42, (k === 'R' ? d.gear === 'R' : k === 'D' && d.gear !== 'R') ? d.line : '#b9bdc6', 'center', 600));
  // the tall screen: how hard the car leans on its tyres, and the music
  upright(...TALL, (w, h) => {
    box(0, 0, w, h, '#06070a'); const X0 = w / 2, Y0 = 122, R = 86; for (const k of [1, 0.5]) ui.arc(X0, Y0, R * k, 0, 7, 2, 'rgba(255,255,255,.16)'); line(X0 - R - 8, Y0, X0 + R + 8, Y0, 1.5, 'rgba(255,255,255,.12)'); line(X0, Y0 - R - 8, X0, Y0 + R + 8, 1.5, 'rgba(255,255,255,.12)');
    const px = clamp(d.lat / 26, -1, 1) * R, py = clamp(-d.long / 30, -1, 1) * -R; line(X0, Y0, X0 + px, Y0 - py, 4, 'rgba(255,255,255,.3)', 'round'); g.fillStyle = d.line; g.beginPath(); g.arc(X0 + px, Y0 - py, 10, 0, 7); g.fill();
    T((Math.hypot(d.lat, d.long) / 9.81).toFixed(1), 20, 28, 34, INK, 'left', 600); T('G', 64, 31, 20, GREY, 'left', 600);
    const L = d.levels, n = 24; for (let i = 0; i < n; i++) { const q = L ? L[Math.floor((i / n) * L.length)] : 0, k = 3 + q * 34; box(20 + i * 9, 274 - k, 5, k, i / n < 0.999 ? (L ? INK : 'rgba(255,255,255,.25)') : INK); } box(20, 278, w - 40, 2, d.line);
    // the song in two lines if it needs them
    const words = (d.track || 'Radio').split(' '), out = ['']; g.font = `700 32px ${ui.F}`; for (const q of words) { const t = out[out.length - 1] ? `${out[out.length - 1]} ${q}` : q; if (g.measureText(t).width > w - 38 && out[out.length - 1]) out.push(q); else out[out.length - 1] = t; }
    out.slice(0, 2).forEach((t, i) => T(t, 20, 305 + i * 30, 32, INK, 'left', 700)); T(SAY[d.radio] || SAY.off, 20, 366, 21, GREY, 'left', 600);
  });
}

export default {
  look: (p) => ({
    dash: '#dfe6f5', mood: [p.line || '#8ff2ff', 0.85, 0.676, -0.43], thread: '#b9ab98',
    slots: { [S.GLOVE]: ['#352d28', 0.22, 0.66, FEEL.LEATHER], [SOFT]: ['#25252a', 0.28, 0.66, FEEL.LEATHER], [SUEDE]: ['#2b2a2d', 0.1, 0.95, FEEL.SUEDE], [SKIN]: ['#6d6259', 0.3, 0.6, FEEL.LEATHER], [SEAT]: ['#5f564e', 0.22, 0.7, FEEL.PERF], [A]: ['#1f1f23', 0.22, 0.7, FEEL.PERF], [B]: ['#34353a', 0.5, 0.4, FEEL.PERF],
      [METAL]: ['#85888e', 0.9, 0.32, FEEL.BRUSHED], [DARK]: ['#1d1e22', 0.55, 0.4, FEEL.PLAIN], [CARBON]: ['#24262b', 0.5, 0.22, FEEL.WEAVE], [CARPET]: ['#1f1d1c', 0.05, 1, FEEL.CARPET], [LINING]: ['#262528', 0.06, 1, FEEL.SUEDE], [STITCH]: [new THREE.Color(p.line || '#8ff2ff').multiplyScalar(0.5), 0.1, 0.8, 0], [LED]: [p.line || '#8ff2ff', 0, 1, 0, 0.5] },
  }), build, face,
};
