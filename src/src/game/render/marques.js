// The cars that have a file of their own in marques/, all our own: an eighties twelve with blades down its sides, a hybrid with the air running through
// it, a nineties twin turbo on a tuner's diet, and a northern one with a visor for a windscreen (marques/skadi.js). An era each, never a maker.
//
// Each spec is the same curves as the others in vehicles.js plus:  cut(z, H, y) = how deep the flank is cut in there, metres
// rake(z, y) = how far a point near the nose or the tail leans back or forward
// dip(z, a) = how far the deck drops, a = 0 on the centre line to 1 at the edge · zs = extra stations where the shape turns fast
// wrR, twR, archR = the rear axle's own sizes · poke, camber = how the wheels sit, front and rear · sz, seatUp = where the seats are
// own(c) = a body of its own (marques/shell.js): the shared skin, glass and people stay away, and it makes all of them, a step at a time
// visor = no painted pillars, rails or roof panel from the shared builder: faces(c) lays the roof and the engine cover round the glass itself
// faces(c) = everything laid on the body. Forward is -z, right is +x, metres. seat = what the cabin in cockpit.js needs.
import { ss, mix, tag } from './marques/tools.js';
import { yoru } from './marques/yoru.js';
import { vespera } from './marques/vespera.js';
import { tenrai } from './marques/tenrai.js';
import { ryusei } from './marques/ryusei.js';
import { skadi, fork } from './marques/skadi.js';
import { aliseo, twin } from './marques/aliseo.js';
export { tag };

export const MARQUES = { yoru, vespera, tenrai, ryusei, skadi, aliseo };

/** what the cabin builder needs to seat the driver in each: the same shape as SEATS in cockpit.js */
export const COCKPITS = Object.fromEntries(Object.entries(MARQUES).filter(([, s]) => s.seat).map(([k, s]) => [k, s.seat]));

// ---------------------------------------------------------------- wheels: x = across, the outside face at +h
const TAU = Math.PI * 2;
export const WHEELS = {
  // a five pointed star: broad flat spokes in one face with the rim, five clear windows between them, one nut in the middle. The wide back wheel wears it deeper
  five({ m, rr, h, q, lin, lathe, RIM, TRIM, RUBBER, METAL }) {
    const R = rr * 0.87, D = h > 0.14 ? 0.05 : 0.026, n = q > 0.5 ? 7 : 3; lathe([[h - 0.001, rr], [h - 0.003, rr - 0.01], [h - 0.012, R + 0.012], [h - D, R - 0.004], [h - D - 0.03, R - 0.008]], RIM);
    for (let k = 0; k < 5; k++) {
      const a0 = (k / 5) * TAU, f = (t, v) => { const r = 0.02 + (R - 0.018) * t, u = (v - 0.5) * 2 * mix(0.044, 0.035, Math.min(1, Math.max(0, t) * 2.2)) * (1 + 0.75 * ss(0.7, 1, t)), x = h - D + 0.006 - 0.004 * (1 - Math.max(0, t)); return [x, Math.cos(a0) * r - Math.sin(a0) * u, Math.sin(a0) * r + Math.cos(a0) * u]; };
      m.surf(f, lin(0, 1, n), [0, 1], RIM); if (q > 0.5) for (const v of [0, 1]) m.surf((t, e) => { const p = f(t, v); return [p[0] - 0.045 * e, p[1], p[2]]; }, lin(0, 1, n), [0, 1], TRIM);
    }
    m.cyl(h - D - 0.052, 0, 0, R, R, 0.006, RUBBER, 'x', q > 0.5 ? 20 : 10); m.cyl(h - D + 0.004, 0, 0, 0.044, 0.05, 0.02, RIM, 'x', 14); // dark behind the windows: this is what makes it a star m.cyl(h - D + 0.02, 0, 0, 0.022, 0.028, 0.03, METAL, 'x', 6);
  },
  // seven split blades from a small hub, dark, with a bright edge
  blade({ m, rr, h, q, lin, lathe, RIM, TRIM }) {
    lathe([[h - 0.006, rr - 0.004], [h - 0.02, rr - 0.03], [h - 0.05, rr - 0.034]], RIM);
    for (let k = 0; k < 7; k++) for (const s of [-1, 1]) {
      const a0 = (k / 7) * TAU, f = (t, v) => { const r = 0.036 + (rr - 0.05) * t, a = a0 + s * (0.05 + 0.13 * t * t) + 0.12 * t, u = (v - 0.5) * 0.032 * (1.25 - 0.55 * t), x = h - 0.055 + 0.044 * Math.max(0, t) ** 1.6 - 0.012 * Math.abs(v - 0.5) * 2; return [x, Math.cos(a) * r - Math.sin(a) * u, Math.sin(a) * r + Math.cos(a) * u]; };
      m.surf(f, lin(0, 1, q > 0.5 ? 8 : 3), [0, 0.5, 1], TRIM); if (q > 0.5) { m.surf((t, e) => { const p = f(t, s > 0 ? 1 : 0); return [p[0] - 0.03 * e, p[1], p[2]]; }, lin(0, 1, 6), [0, 1], TRIM); m.surf((t, e) => { const p = f(t, s > 0 ? 1 - 0.1 * e : 0.1 * e); return [p[0] + 0.002, p[1], p[2]]; }, lin(0.12, 0.98, 6), [0, 1], RIM); }
    }
    m.cyl(h - 0.036, 0, 0, 0.026, 0.044, 0.045, RIM, 'x', 12);
  },
  // six thick spokes sunk deep behind a polished lip
  star({ m, rr, h, q, lin, lathe, RIM, TRIM, METAL }) {
    const R = rr * 0.84, D = 0.085; lathe([[h - 0.002, rr], [h - 0.006, rr - 0.014], [h - 0.05, R + 0.008], [h - D + 0.03, R], [h - D + 0.004, R - 0.004]], METAL);
    for (let k = 0; k < 6; k++) {
      const a0 = (k / 6) * TAU, f = (t, v) => { const r = 0.03 + (R - 0.024) * t, u = (v - 0.5) * 2 * 0.036 * (1 - 0.18 * Math.sin(Math.PI * t) + 0.3 * t ** 4), x = h - D - 0.006 + 0.03 * t * t - 0.012 * Math.abs(2 * v - 1) ** 2; return [x, Math.cos(a0) * r - Math.sin(a0) * u, Math.sin(a0) * r + Math.cos(a0) * u]; };
      m.surf(f, lin(0, 1, q > 0.5 ? 8 : 3), [0, 0.25, 0.5, 0.75, 1], RIM); if (q > 0.5) for (const v of [0, 1]) m.surf((t, e) => { const p = f(t, v); return [p[0] - 0.036 * e, p[1], p[2]]; }, lin(0, 1, 6), [0, 1], RIM);
      if (q > 0.7) { const a = a0 + Math.PI / 6; m.cyl(h - 0.034, Math.cos(a) * (R + 0.012), Math.sin(a) * (R + 0.012), 0.007, 0.007, 0.012, TRIM, 'x', 6); }
    }
    m.cyl(h - D + 0.012, 0, 0, 0.036, 0.046, 0.05, RIM, 'x', 14); if (q > 0.7) for (let k = 0; k < 5; k++) { const a = (k / 5) * TAU; m.cyl(h - D + 0.014, Math.cos(a) * 0.058, Math.sin(a) * 0.058, 0.0085, 0.0085, 0.03, TRIM, 'x', 6); }
  },
  fork, twin, // SKADI V8 and ALISEO V6, beside their drawings
};
