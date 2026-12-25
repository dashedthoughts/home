// Scripted hands for the lap checks in cars.test.mjs. The driver is the one in sim.test.mjs: change both together.
import { createSim, STEP } from '../src/game/sim.js';
import { WEATHER } from '../src/game/config.js';
import { gripAt, wheelFor } from '../src/game/physics.js';
import { across } from '../src/game/hits.js';
import * as T from '../src/game/track/circuit.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
// digital = keys only; delay = reaction; pace = share of the car's best
/** the same car on a wet road: less grip, longer braking, the same engine */
const DAMP = new Map(), damp = (car) => { let c = DAMP.get(car); if (!c) DAMP.set(car, c = { ...car, grip: car.grip * WEATHER.rain.grip, aero: (car.aero || 0) * WEATHER.rain.grip, brake: car.brake * WEATHER.rain.brake }); return c; };
export function driver({ digital = false, delay = 0, pace = 1, cut = false, manual=false, drift=false, brave=false } = {}) {
  const q = []; let st = 0, br=false, tick=0, jam=0, round=0, side=0;
  return (inp, S, sim) => {
    const B = S.B, V = Math.max(1,B.V), road = S.wet && !brave ? damp(S.car) : S.car /* on a wet road he keeps the same share of what the wet road allows. brave: he drives as if it were dry, and slides for it */, prof = sim.profile(road), at = (d) => prof[Math.floor((T.wrap(d) / T.LAP_LENGTH) * prof.length) % prof.length]; let tx, k, aim;
    if (S.pi) {
      const p = T.paths[S.pi]; tx = 0; for (const b of S.blocks) if (b.p === S.pi && !b.gone && b.s > S.bs - 3 && b.s - S.bs < 45) { tx = b.x > 0 ? -1.6 : 1.6; break; }
      let vm = 99; for (let g = 0; g < 90; g += 6) { const c = Math.sqrt(road.grip*1.5 / Math.max(Math.abs(T.curvature(p, S.bs + g)), 1e-4)); vm = Math.min(vm, Math.sqrt(c * c + 20 * g)); } const out = T.branches[S.pi - 1]; if (out && out.s1 === out.s1) for (let g = 0; g < 50; g += 10) vm = Math.min(vm, Math.sqrt(at(out.s1 + g) ** 2 + 16 * Math.max(0, p.L - S.bs + g))); /* and to the speed of the bend it comes out in */ aim = vm * Math.min(pace, 0.95); k = T.curvature(p, S.bs + V * (0.12+delay));
    } else {
      tx = T.lineAt(S.d + V * (digital ? 0.36 : 0.3)); const s = T.wrap(S.d), turning = cut && T.branches.find((b) => (cut === true || b.id === cut) && b.s0 - s > 0 && b.s0 - s < 90); if (turning) tx = turning.o0;
      if (!turning && !S.fork?.in) { let best = tx, bc = 1e9; for (const c of [tx, -5.6, -3.6, -1.8, 0, 1.8, 3.6, 5.6]) { let v = Math.abs(c - tx) * 0.5 + Math.abs(c - S.x) * 0.15; for (const o of [...S.cars, ...S.rivals, ...S.cops]) { const g = o.d - S.d, look = 10 + Math.max(0, V - o.V) * 2.6; if (g > -5 && g < look && Math.abs(o.x - c) < (across(o) + S.car.w) / 2 + 0.5) v += 24 - (20 * g) / look; } if (v < bc) { bc = v; best = c; } } tx = best; }
      aim = Math.min(at(S.d + V * (0.05+delay)),at(S.d+V*(.2+delay))) * pace * (S.car.lock > 1 && !digital ? 0.94 : 1); if (turning) { aim *= 0.95; const p = T.paths[T.branches.indexOf(turning) + 1]; for (let g = 0; g < 60; g += 6) aim = Math.min(aim, Math.sqrt(road.grip * 1.3 / Math.max(Math.abs(T.curvature(p, g)), 1e-4) + 16 * (g + turning.s0 - s)) * Math.min(pace, 0.95)); } /* down to the speed of the side street before it begins */ /* a car set up to slide wants a little in hand */; k = T.curvature(T.main, S.d + V * ((S.car.bike?.34:0.12)+delay));
    }
    if (round > 0) { round -= STEP; tx = side; }
    const phi = clamp((tx - S.x) * (round > 0 ? 0.25 : digital ? 0.03 : 0.05), round > 0 ? -0.5 : -0.3, round > 0 ? 0.5 : 0.3), lead=(S.car.bike?.3:digital?.2:.06)+delay*.8, kn=T.curvature(T.paths[S.pi],S.pi?S.bs:S.d), dphi=B.lat/Math.max(8,V)-kn*V, soon=B.phi+dphi*lead, be=B.beta+(B.r-B.lat/Math.max(8,V))*delay*.6, slip=S.car.bike?0:Math.sign(be)*Math.max(0,Math.abs(be)-.1);
    const f=(k*V*V+(phi-soon)*V*(S.car.bike?2.6:digital?2.4:4))/gripAt(S.car,V,{grip:(S.wet?.8:1)*(S.pi?1.5:1)});
    q.push([clamp(wheelFor(S.car,f)-slip*(digital?1.6:2),-1,1), V - aim]); if (q.length > Math.round(delay / STEP) + 1) q.shift();
    const [a, ov] = q[0]; br = ov>(digital?1.5:.5)||(br&&ov>0); inp.auto = false; inp.hand = false; 
    inp.down=digital&&br; inp.up=digital&&!br&&ov<.6&&Math.abs(B.beta)<.6; if(!digital){inp.brake=clamp(ov*.35-.1,0,1)*(1-.45*Math.abs(a))*clamp(1.3-Math.abs(B.beta)*3,.3,1);inp.throttle=clamp(.7-ov*.5,0,1)*clamp(1.15-Math.abs(B.beta)*2.2,.3,1)/* with real power the foot minds the tail */;}
    if (digital) { // taps: a share of each tenth of a second
      const w=(tick++%14)/14, back=phi-soon; st=Math.abs(a)>.8||Math.abs(a)>.12+w*.75?Math.sign(a):0; if((V<14||[...S.cars,...S.cops].some(o=>o.d>S.d&&o.d-S.d<(o.l+S.car.l)/2+.6&&Math.abs(o.x-S.x)<(across(o)+S.car.w)/2))&&Math.abs(back)>.06)st=Math.sign(back); /* crawling through sand or behind a wreck: hold the wheel over until it comes round */
      jam = jam < 0 ? Math.min(0, jam + STEP) : V < (jam > 0 || V < 7 ? 99 : 22) && V < aim * 0.6 + 3 && !S.pi && [...S.cars, ...S.cops, ...(S.posts || [])].some((o) => o.d > S.d && o.d - S.d < (o.l + S.car.l) / 2 + 1 && Math.abs(o.x - S.x) < (across(o) + S.car.w) / 2) ? jam + STEP : 0; if (jam > 2.5) { jam = -2.4; round = 7; side = S.x > 0 ? S.x - 4 : S.x + 4; } if (jam < 0) { inp.up = false; inp.down = true; st = 0; } // shoving a wreck along gets nobody anywhere: back off it and go round
      inp.left = st < 0; inp.right = st > 0; inp.axis = 0; } else inp.axis = a;
    if (drift && !S.car.bike) { if (!digital) tick++; const kk = T.curvature(T.paths[S.pi], (S.pi ? S.bs : S.d) + V * 0.35); inp.hand = Math.abs(kk) > 0.0045 && V > 15 && !B.drift && (tick % 60) < 26; if (inp.hand) { inp.axis = Math.sign(kk); inp.left = inp.right = false; } if (B.drift) { inp.throttle = 1; inp.brake = 0; } } // a handbrake tap into every real bend, then on the power
    if(manual)inp.shiftUp=B.rpm>(B.gear===1?.83:.92)&&!inp.shiftUp;
    inp.boost = (S.boost > 0.25 && Math.abs(k) < 0.004 && V > 25 && aim > V + 3) || S.bust > 0.5; // boxed in: the page says Boost, so it boosts
  };
}
export const EXPERT = {}, KEYS = { digital: true, delay: 0.1, pace: 0.92 };
/** one clean lap of a map, in seconds; NaN if the car never gets home */
export function lap(map, car, hands) {
  T.useMap(map); let end = null; const go = driver(hands), sim = createSim({ mode: 'play', seed: 1, config: { mode: 'trial', car, map }, onEvent: (e) => { if (e.type === 'over' || e.type === 'complete') end = e; } });
  for (let t = 0; t < 420 && !end; t += STEP) { go(sim.input, sim.S, sim); sim.step(STEP); }
  return end?.reason === 'finish' ? end.time : NaN;
}
/** keys, evened out: one tap more or less can move a lap by a second, so take the mean of three pairs of hands a shade apart */
export const keysLap = (map, car) => [0.905, 0.92, 0.935].reduce((t, pace) => t + lap(map, car, { ...KEYS, pace }) / 3, 0);
