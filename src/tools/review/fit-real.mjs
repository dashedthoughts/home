// Finds the numbers of src/game/real.js for the published ones of a car: put its line into T, then node tools/review/fit-real.mjs <car>. What comes out goes into DIFF, the published ones into FIGURES.md and STOP of test/real.test.mjs.
import { measure } from '../../test/figures.test.mjs';
import { CARS } from '../../src/game/config.js';
// PS, kg on the road, 0-100, 100-200, top, 100-0, g
const T = {
 wedge:[680,1790,3.6,7.0,325,32.7,1.04], yoru:[780,1370,3.6,4.7,270,35,1.15], vespera:[390,1630,5.5,12.7,290,39,0.87],
 tenrai:[963,1585,2.9,4.0,350,32.7,1.16], ryusei:[456,1300,4.4,7.6,285,35,1.02], skadi:[1140,1435,2.8,0,440,30.5,1.3],
 sturm:[887,1674,2.6,4.6,345,31,1.2], aliseo:[830,1630,2.9,4.7,330,30,1.2], bike:[220,202,3.3,4.4,305,38,1.3], veleno:[221,203,3.2,4.3,300,38,1.32], diva:[204,206,3.3,5,298,39,1.25],
 vektor:[204,265,2.5,0,200,39,1.0], kurenai:[203,170,2.9,5.6,243,40,1.05] };
const out = {}, FIX = { yoru: { cda: 1.036, speeds: [0, 72, 109, 151, 191, 230, 258] }, skadi: { engine: [0.8, 0.62, 0.92, 1.6], lag: [0.12, 0.26], eta: 0.78 }, vektor: { electric: 22, eta: .9 }, kurenai: { eta: .8 } };
for (const [k, [ps, kg, t1, t2, top, stop, g]] of Object.entries(T).filter(([k]) => CARS[k] && (!process.argv[2] || process.argv.slice(2).includes(k)))) {
  const c = CARS[k], q = top / c.papers[3], o = { mass: +((kg + 80) / 1000).toFixed(3), kw: ps * .7355, eta: c.eta, speeds: c.speeds.map((v) => Math.round(v * q)), top: +(top / 3.6 * 1.004).toFixed(2), grip: c.grip * g / c.papers[4], aero: c.aero, brake: c.brake * 21.5 / stop, bite: c.bite, cda: c.cda, ...(c.electric ? { electric: c.electric, bite: 1.2 } : {}), ...FIX[k] };
  let m; for (let n = 0; n < 70; n++) { m = measure({ ...c, ...o }); const s = (a, b, p = 1) => Math.min(1.25, Math.max(.8, (a / b) ** p)); if (k !== 'yoru') o.cda *= s(m.top, top, 1.5); o.brake *= s(m.stop, stop); o.grip *= s(g, m.g || .3, .9); if (c.electric) o.electric = Math.max(8, o.electric * s(t1, m.t100, .4)); else o.bite *= s(m.t100 || 30, t1, .4); if (t2 && !c.electric) o.eta *= s(m.t200 || 60, t2, .6); o.eta = Math.min(.97, Math.max(.6, o.eta)); o.cda = Math.min(1.6, Math.max(.12, o.cda)); }
  const r = {}; for (const f in o) r[f] = Array.isArray(o[f]) ? o[f] : +o[f].toFixed(f === 'aero' ? 4 : 3); out[k] = r; m = measure({ ...c, ...r });
  console.log(k.padEnd(8), [m.t100, m.t200, m.mile, m.top, m.stop, m.g, m.g250].map((v) => (v || 0).toFixed(2)).join(' '), '| want', t1, t2, top, stop, g); console.log('   ', JSON.stringify(r));
}
