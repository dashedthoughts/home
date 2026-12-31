// REAL: the same twelve machines on the figures of the real ones. Balanced (config.js, CARS) stays the default: there nobody is more than 20 percent off the best.
// Here a grand tourer is a grand tourer: less power, longer brakes, the grip of a road tyre. Where each figure comes from is in tools/review/FIGURES.md, test/real.test.mjs drives them.
// Only what differs from CARS stands here: what a car is like to drive (balance, tail, steering) is its own in both.
import { CARS } from './config.js';
import { hide, whiteOf } from './white.js';

const DIFF = {
  wedge: { papers: [680, 1790, 3.6, 325, 1.04], kw: 500.1, eta: 0.783, speeds: [0, 66, 99, 147, 185, 243, 311, 370, 464], top: 90.64, grip: 10.146, brake: 10.453, bite: 0.978, cda: 0.826 },
  yoru: { papers: [780, 1370, 3.6, 270, 1.15], kw: 573.7, eta: 0.82, speeds: [0, 72, 109, 151, 191, 230, 256], top: 75.3, grip: 10.829, brake: 9.519, bite: 0.754, cda: 1.036 },
  vespera: { papers: [390, 1630, 5.5, 290, 0.87], kw: 286.8, eta: 0.862, speeds: [0, 69, 107, 148, 193, 243, 298], top: 80.88, grip: 8.509, brake: 8.605, bite: 0.799, cda: 0.696 },
  tenrai: { papers: [963, 1585, 2.9, 350, 1.16], kw: 708.3, eta: 0.871, speeds: [0, 80, 113, 151, 191, 240, 295, 358], top: 97.61, grip: 12.509, brake: 10.625, bite: 0.861, cda: 0.979 },
  ryusei: { papers: [456, 1300, 4.4, 285, 1.02], kw: 335.4, eta: 0.95, speeds: [0, 66, 115, 166, 231, 321], top: 79.48, grip: 9.58, brake: 9.641, bite: 0.845, cda: 1.002 },
  skadi: { papers: [1140, 1435, 2.8, 440, 1.3], kw: 838.5, eta: 0.78, speeds: [0, 108, 151, 230, 282, 329, 393, 456], top: 122.71, grip: 13.55, brake: 11.372, bite: 0.829, cda: 0.566, engine: [0.8, 0.62, 0.92, 1.6], lag: [0.12, 0.26] },
  aliseo: { papers: [830, 1630, 2.9, 330, 1.2], kw: 610.5, eta: 0.899, speeds: [0, 72, 105, 143, 184, 228, 276, 322, 352], top: 92.03, grip: 12.29, brake: 11.778, bite: 0.883, cda: 1.134 },
  sturm: { papers: [887, 1674, 2.6, 345, 1.2], mass: 1.754, kw: 652.4, eta: 0.863, speeds: [0, 78, 114, 157, 203, 252, 305, 361], top: 96.22, grip: 12.342, brake: 11.205, bite: 0.978, cda: 1.017 },
  colosse: { papers: [1500, 1995, 2.4, 420, 1.2], mass: 2.075, kw: 1103.25, eta: 0.759, speeds: [0, 105, 152, 206, 265, 326, 385, 441], top: 117.13, grip: 12.52, brake: 11.201, bite: 1.073, cda: 0.829 },
  bike: { papers: [220, 202, 3.3, 305, 1.3], kw: 161.8, eta: 0.7, speeds: [0, 106, 156, 204, 247, 288, 332], top: 85.06, grip: 12.573, brake: 9.03, bite: 0.795, cda: 0.286 },
  veleno: { papers: [221, 203, 3, 300, 1.32], mass: 0.283, kw: 162.5, eta: 0.7, speeds: [0, 98, 146, 194, 239, 282, 330], top: 83.67, grip: 12.694, brake: 9.04, bite: 0.813, cda: 0.299 },
  diva: { papers: [204, 206, 3.3, 298, 1.25], mass: 0.286, kw: 150, eta: 0.702, speeds: [0, 102, 151, 198, 241, 283, 322], top: 83.11, grip: 12.001, brake: 8.772, bite: 0.759, cda: 0.282 },
  vektor: { papers: [204, 265, 2.6, 200, 1.15], kw: 150, eta: 0.9, speeds: [0, 181], top: 55.78, grip: 11.04, brake: 8.98, bite: 1.11, cda: 0.32, electric: 18 },
  kurenai: { papers: [203, 170, 2.9, 243, 1.05], mass: 0.25, kw: 149.3, eta: 0.8, speeds: [0, 270], top: 67.77, grip: 10.096, brake: 8.506, bite: 1.2, cda: 0.629, electric: 44.126 },
};
/** which of the two somebody drives on */
export const isReal = (c) => c?.stats === 'real';
export const REAL = Object.fromEntries(Object.entries(CARS).map(([k, c]) => [k, DIFF[k] ? { ...c, ...DIFF[k] } : c])); // one that has no real figures yet drives on its own
// the bars of the garage, on the scale of the real ones: the best is full, the weakest a third
{ const all = Object.values(REAL), bar = (f) => { const v = all.map(f), lo = Math.min(...v), hi = Math.max(...v); return (c) => 0.3 + (0.7 * (f(c) - lo)) / (hi - lo); }, SPEED = bar((c) => c.papers[3]), LAUNCH = bar((c) => -c.papers[2]), GRIP = bar((c) => c.papers[4]);
  for (const [k, c] of Object.entries(REAL)) if (DIFF[k]) c.stats = { SPEED: SPEED(c), LAUNCH: LAUNCH(c), GRIP: GRIP(c), SLIDE: c.stats.SLIDE }; }
hide(REAL, { ...whiteOf(REAL.vektor), stats: REAL.vektor.stats });
/** the machines on the figures this player drives on */
export const garageOf = (cfg) => (isReal(cfg) ? REAL : CARS);
/** his own */
export const carOf = (cfg) => garageOf(cfg)[cfg.car] || garageOf(cfg).wedge;

const KEPT = new Map();
/** the police stay as far ahead of you, or behind, as they are in Balanced: a chase is a chase on either figures */
export function unitFor(unit, cfg) {
  if (!isReal(cfg)) return unit; const k = `${unit.name}|${cfg.car}`; let u = KEPT.get(k);
  if (!u) { const a = CARS[cfg.car] || CARS.wedge, b = carOf(cfg), q = (f) => f(b) / f(a), push = q((c) => (c.kw * c.eta) / c.mass); KEPT.set(k, (u = { ...unit, name: `${unit.name} ${cfg.car}`, top: unit.top * q((c) => c.papers[3]), kw: unit.kw * push, grip: unit.grip * q((c) => c.grip), brake: unit.brake * q((c) => c.brake), cd: 0 })); }
  return u;
}
