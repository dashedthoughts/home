// REDLINE · everything the garage can change. Pure data, shared by sim, renderer and UI.
// All names, cars and liveries are original.
import { FIT, fitted } from './custom.js';
import { hide, whiteOf } from './white.js';

// ---------------------------------------------------------------- how they drive (physics.js reads all of this)
// These are arcade figures, each after the real car: nobody is more than 20 percent off the best at anything, and whatever one gains it pays for somewhere else.
// The corners of a city are 30 to 150 m wide, and a car on real road tyres has to crawl round them. What tells our cars apart is how they get there: weight, where it
// sits, the engine, the gears, how the tail lets go. What they do with the figures is in test/figures.test.mjs, within 5 percent. Change one there and here together.
// mass tonnes with a driver · kw engine power · eta share of it that reaches the road · speeds km/h at the red line, gear by gear · cut = seconds without
// drive when it changes gear · engine (optional) = [torque from low revs, revs of the strongest, fade past it, how suddenly it arrives] · lag (optional) =
// turbos: [share of the push that waits for them, seconds they take] · top m/s · grip sideways m/s² at a standstill · aero = how much more of it each (m/s)² of
// air presses on · cda = what the air has to push aside, m² · brake m/s² · bite = how well its driven tyres put the engine down · tc (optional) = traction control:
// the wheelspin its electronics allow in a bend, less is stricter; a car without the figure has none
// turn = how fast the wheel goes round · charge = boost earned · tough = damage taken (lower is tougher) · w, l = footprint in metres
// wb = wheelbase · front = share of the weight on the front · shift = how much of it moves under power and brakes · turnInertia = how hard it is to
// turn the body (m²) · lock = most the front wheels turn (rad) · gripF, gripR = each axle's share of the grip · barF, barR = what hard cornering takes
// from each axle · peakF, peakR = slip angle of best grip (rad) · fallF, fallR = shape past it (higher falls away more) · rwd = share of drive at the
// back · power = how far the throttle takes the tail round · loose (optional) = times that, once the electronics are off or asleep · late (optional) = how late in the
// pedal it comes: 3, or 4 for a car with far more engine than tyre · bias = brakes at the front · trail (optional) = how much of them moves to the back with the wheel turned · hang (optional) = how much longer it stays sideways once you let go of the wheel · counter, caster = how the wheel follows a slide · calm = yaw damping · fin = the air on the tail · rest (optional) = how firmly it settles with the foot off the gas
// electric = no gears and no torque curve: the speed (m/s) up to which its motor shoves with all it has, and from which on it keeps its power
// two wheels only: tip = how quickly it leans over (1 = as the physics has it; a sharp one more, a long one is slow and steady) · pop = how readily a wheel leaves the road · skid = how far the back steps out under hard brakes in a bend (rad)
// paint = the paint it stands in until you pick one · works (optional) = its maker's own tone of that paint
// papers = what the garage says about it: PS, kg on the road, seconds to 100, km/h, g round a bend at 100
export const CARS = {
  wedge: {
    name: 'VANTA GT', kind: 'Grand tourer', blurb: 'Calm, heavy and hard to break. Brake late, trust it.', papers: [1130, 1790, 2.7, 390, 1.67],
    mass: 1.87, kw: 831.3, eta: 0.9, speeds: [0, 79, 119, 176, 222, 292, 373, 444, 557], cut: 0.1, engine: [0.62, 0.48, 1.15, 0.9], lag: [0.11, 0.22], top: 108.8, grip: 16.79, aero: 0.0011, brake: 17.4, bite: 0.779, tc: 3,
    turn: 1, charge: 1, tough: 0.8, w: 1.98, l: 4.72,
    wb: 2.8, front: 0.49, shift: 0.18, turnInertia: 1.9, lock: 0.62, gripF: 1.03, gripR: 1.115, barF: 0.1, barR: 0.08, peakF: 0.13, peakR: 0.1, fallF: 1.45, fallR: 1.2,
    rwd: 1, power: 3.4, bias: 0.7, counter: 1, caster: 0.8, calm: 2.7, fin: 8, wide: 0.22, soft: 0.05, cda: 0.939, loose: 2.4,
  },
  // on slicks, light, far more engine than tyre, and front wheels that turn two thirds of the way to sideways: made to be held there
  yoru: {
    name: 'YORU 90', kind: 'Drift coupe', blurb: 'The widest slides in the garage, and the most nitrous for them. It runs out of road speed first.', papers: [1220, 1370, 2.4, 365, 1.62],
    mass: 1.45, kw: 897.3, eta: 0.748, speeds: [0, 98, 148, 205, 265, 330, 405], cut: 0.06, engine: [0.62, 0.5, 1.2, 2.3], lag: [0.35, 0.3], top: 101.8, grip: 15.8, aero: 0.0017, brake: 19.83, bite: 0.775,
    turn: 1.28, charge: 1.6, tough: 0.9, w: 1.94, l: 4.51,
    wb: 2.55, front: 0.51, shift: 0.172, turnInertia: 1.797, lock: 1.1, gripF: 1.045, gripR: 1.276, barF: 0.05, barR: 0.11, peakF: 0.135, peakR: 0.11, fallF: 1.3, fallR: 1.2,
    rwd: 1, power: 21, bias: 0.7, counter: 1.033, caster: 0.948, calm: 3.08, fin: 2, wide: 0.611, soft: 0.075, sure: 4, cda: 1.036, rest: 14.249, late: 3.443, trail: 0.21, hang: 3,
  },
  // its numbers are locked by the owner (test/cars.test.mjs). cda and loose are new, and at, gas and snap are gone, because the physics no longer has a switch for them to set
  // wide and heavy at the back: it holds and holds, then swings. The twelve wants revs, the gate wants a slow hand
  vespera: {
    name: 'VESPERA 12', kind: 'Eighties wedge', blurb: 'Twelve cylinders behind your ears. Keep the revs up, let the tail go long and easy.', papers: [1250, 1630, 2.75, 385, 1.6],
    mass: 1.71, kw: 916.6, eta: 0.9, speeds: [0, 92, 142, 196, 256, 322, 396], cut: 0.16, engine: [0.62, 0.78, 1.05, 1], top: 107.4, grip: 16.73, aero: 0.0007, brake: 17.3, bite: 0.77,
    turn: 0.88, charge: 0.95, tough: 0.85, w: 1.98, l: 4.49,
    wb: 2.55, front: 0.41, shift: 0.18, turnInertia: 1.9, lock: 0.56, gripF: 1.05, gripR: 1.03, barF: 0.1, barR: 0.07, peakF: 0.15, peakR: 0.11, fallF: 1.45, fallR: 1.36,
    rwd: 1, power: 1.6, bias: 0.66, counter: 1, caster: 0.8, calm: 2.8, fin: 6, wide: 0.38, soft: 0.07, cda: 1.071, loose: 3,
  },
  // twelve cylinders and a motor that fills every hole in them, and wings that move. It breaks if you hit things
  tenrai: {
    name: 'TENRAI HX', kind: 'Hybrid hypercar', blurb: 'A twelve and a motor: all of it, at once, at any speed. It hates walls.', papers: [1140, 1585, 2.3, 415, 1.76],
    mass: 1.66, kw: 838.6, eta: 0.887, speeds: [0, 95, 134, 179, 227, 285, 350, 425], cut: 0.05, engine: [0.945, 0.41, 1.2, 1.2], top: 115.7, grip: 18.676, aero: 0.0005, brake: 22.96, bite: 0.742, tc: 1.6,
    turn: 1.1, charge: 0.55, tough: 1.6, w: 1.99, l: 4.7,
    wb: 2.65, front: 0.42, shift: 0.15, turnInertia: 1.75, lock: 0.58, gripF: 1.03, gripR: 1.12, barF: 0.08, barR: 0.07, peakF: 0.12, peakR: 0.095, fallF: 1.42, fallR: 1.22,
    rwd: 1, power: 3, bias: 0.64, counter: 0.9, caster: 0.7, calm: 3.1, fin: 6, wide: 0.12, soft: 0.03, cda: 0.71, loose: 3.3,
  },
  // nothing, nothing, then everything: the push arrives late and all at once
  ryusei: {
    name: 'RYUSEI TT', kind: 'Nineties twin turbo', blurb: 'The light one: quick to turn, slow to wake. Have the wheel straight when both turbos arrive.', papers: [950, 1300, 2.7, 375, 1.77],
    mass: 1.38, kw: 697.1, eta: 0.874, speeds: [0, 87, 151, 219, 304, 422], cut: 0.2, engine: [0.46, 0.57, 1.03, 1.9], lag: [0.68, 0.38], top: 104.6, grip: 17.27, aero: 0.0009, brake: 18.17, bite: 0.858,
    turn: 1.15, charge: 1.15, tough: 0.95, w: 1.97, l: 4.36,
    wb: 2.43, front: 0.5, shift: 0.18, turnInertia: 1.6, lock: 0.64, gripF: 1.03, gripR: 1.14, barF: 0.09, barR: 0.08, peakF: 0.13, peakR: 0.105, fallF: 1.42, fallR: 1.22,
    rwd: 1, power: 5, bias: 0.76, counter: 1, caster: 0.77, calm: 2.0, fin: 7, wide: 0.22, soft: 0.06, cda: 0.849, loose: 1.9,
  },
  // light, slippery and very long in the gears: the turbos build, then it never stops pulling. Out of a slow bend the back is yours to mind
  skadi: {
    name: 'SKADI V8', kind: 'Northern hypercar', blurb: 'The fastest here. The air holds it down in quick bends. In slow ones, mind the turbos and your right foot.', papers: [1300, 1435, 2.45, 425, 1.66],
    mass: 1.51, kw: 959.7, eta: 0.94, speeds: [0, 104, 146, 222, 272, 318, 380, 440], cut: 0.1, engine: [0.58, 0.78, 0.92, 2.6], lag: [0.32, 0.26], top: 118.5, grip: 16.942, aero: 0.0013, brake: 25.45, bite: 0.787, tc: 5,
    turn: 1.05, charge: 0.9, tough: 1.15, w: 2, l: 4.29,
    wb: 2.66, front: 0.44, shift: 0.17, turnInertia: 1.7, lock: 0.58, gripF: 1.015, gripR: 1.085, barF: 0.09, barR: 0.08, peakF: 0.125, peakR: 0.1, fallF: 1.43, fallR: 1.26,
    rwd: 1, power: 2.2, bias: 0.68, counter: 1.15, caster: 0.8, calm: 3.5, fin: 7, wide: 0.25, soft: 0.035, cda: 0.871, loose: 4,
  },
  // open: no roof until it rains, so the wind is in there with you. The motor covers the turbos, the front answers the moment you ask, and it is short enough to turn on the spot
  aliseo: {
    name: 'ALISEO V6', kind: 'Open hybrid roadster', blurb: 'Six cylinders, sky for a roof. It turns and stops the moment you think it. Long straights bore it.', papers: [1120, 1630, 2.4, 395, 1.8],
    mass: 1.71, kw: 822.5, eta: 0.89, speeds: [0, 86, 126, 171, 220, 273, 330, 385, 421], cut: 0.05, engine: [0.6, 0.58, 1.2, 1.1], lag: [0.4, 0.22], top: 110.2, grip: 18.66, aero: 0.0005, brake: 25.63, bite: 0.733, tc: 2.2,
    turn: 1.12, charge: 0.8, tough: 1.3, w: 1.96, l: 4.57, open: true, voice: 'v6',
    wb: 2.6, front: 0.42, shift: 0.15, turnInertia: 1.75, lock: 0.58, gripF: 1.03, gripR: 1.12, barF: 0.08, barR: 0.07, peakF: 0.12, peakR: 0.095, fallF: 1.42, fallR: 1.22,
    rwd: 1, power: 2.4, bias: 0.64, counter: 0.9, caster: 0.8, calm: 2.6, fin: 6, wide: 0.12, soft: 0.03, cda: 0.886, loose: 4.2,
  },
  // long, low and heavy with cells: a flat crank V8 behind you, with motors that fill every gap it leaves. Two panels over your head lift out when it is dry
  sturm: {
    name: 'STURM V8', kind: 'Hybrid targa', blurb: 'The V8 breathes out over your shoulders. Heavy and planted: lean on it early out of a bend, it holds.', papers: [1205, 1640, 2.4, 405, 1.75],
    mass: 1.72, kw: 887.2, eta: 0.89, speeds: [0, 92, 134, 184, 238, 296, 358, 424], cut: 0.05, engine: [0.66, 0.6, 1.2, 1.1], top: 112.5, grip: 18.37, aero: 0.0008, brake: 20.74, bite: 0.74, tc: 2.6,
    turn: 1.09, charge: 0.8, tough: 1.25, w: 1.94, l: 4.64, open: true,
    wb: 2.73, front: 0.425, shift: 0.15, turnInertia: 1.75, lock: 0.58, gripF: 1.025, gripR: 1.12, barF: 0.08, barR: 0.07, peakF: 0.12, peakR: 0.095, fallF: 1.42, fallR: 1.22,
    rwd: 1, power: 2.2, bias: 0.64, counter: 0.95, caster: 0.8, calm: 2.8, fin: 6, wide: 0.13, soft: 0.03, cda: 0.89, loose: 4,
  },
  // the heaviest here and the one with the longest breath: sixteen cylinders in four banks, two turbos awake early and two that wake late. It wants room to stop and a long road
  colosse: {
    name: 'COLOSSE W16', kind: 'Sixteen cylinder giant', blurb: 'Four turbos, two of them late. Then it never stops pulling. Heavy: brake early, wait in slow bends.', papers: [1500, 1850, 2.45, 415, 1.62],
    mass: 1.93, kw: 1103.2, eta: 0.901, speeds: [0, 104, 150, 204, 262, 322, 380, 436], cut: 0.06, engine: [0.7, 0.62, 0.95, 1.5], lag: [0.34, 0.3], top: 115.7, grip: 17.081, aero: 0.0009, brake: 17.967, bite: 0.764, tc: 2.6,
    turn: 1.03, charge: 0.9, tough: 1.45, w: 2.038, l: 4.544,
    wb: 2.711, front: 0.43, shift: 0.15, turnInertia: 1.9, lock: 0.57, gripF: 1.015, gripR: 1.12, barF: 0.08, barR: 0.07, peakF: 0.125, peakR: 0.1, fallF: 1.42, fallR: 1.22,
    rwd: 1, power: 2.2, bias: 0.64, counter: 1, caster: 0.8, calm: 3.2, fin: 6.5, wide: 0.13, soft: 0.03, cda: 1.032, loose: 4,
  },
  // a narrow four that beats like something bigger: the strongest in the middle of the revs, stops shorter than any other bike here, and wings that keep its front wheel on the road
  bike: {
    name: 'FALCE V4', paint: 10, second: '#d81f16' /* its own colour beside that paint */, kind: 'Winged superbike', blurb: 'It growls, and it pulls from the middle. The wings hold the nose down, so brake later than you dare.', papers: [226, 202, 2.35, 356, 1.85],
    mass: 0.282, kw: 166.1, eta: 0.883, speeds: [0, 124, 182, 238, 288, 336, 388], cut: 0.035, engine: [0.78, 0.77, 1.2, 1], top: 99.35, grip: 18.02, aero: 0.0004, brake: 17.45, bite: 0.667,
    field: 0.95, turn: 0.8, charge: 0.85, tough: 1.7, w: 0.76, l: 2.055, bike: true, tip: 1.04, pop: 0.85, lean: 0.94, rwd: 1, power: 1, bias: 0.77, peakF: 0.15, peakR: 0.15, cda: 0.2344,
  },
  // a wide angle four with two twins' worth of beat: the sharpest thing on two wheels, and the lightest
  veleno: {
    name: 'VELENO V4', paint: 3, kind: 'V4 superbike', blurb: 'Knees in, chin on the tank. It turns the moment you look, and it forgives nothing.', papers: [228, 200, 2.3, 362, 1.9],
    mass: 0.28, kw: 167.564, eta: 0.92, speeds: [0, 118, 176, 234, 288, 340, 398], cut: 0.03, engine: [0.66, 0.8, 1.25, 1.1], top: 101, grip: 18.441, aero: 0.0005, brake: 16.95, bite: 0.68,
    field: 0.95, turn: 0.8, charge: 0.8, tough: 1.8, w: 0.76, l: 2.105, bike: true, tip: 1.12, lean: 0.95, rwd: 1, power: 1, bias: 0.75, peakF: 0.15, peakR: 0.15, cda: 0.232,
  },
  // four in a row and four short pipes: little down low, a long first gear, five more close behind it, and everything it has at the very top of the revs
  diva: {
    name: 'DIVA 4', paint: 3, works: { body: '#d8201a', stripe: '#c8ccd2', line: '#fff3ea' }, kind: 'Inline four superbike', blurb: 'Quiet down low, and past ten thousand it howls. No other bike with pipes is faster.', papers: [210, 211, 2.5, 368, 1.78],
    mass: 0.291, kw: 154.454, eta: 0.95, speeds: [0, 126, 186, 244, 298, 350, 398], cut: 0.035, engine: [0.62, 0.88, 1.2, 1.1], top: 102.8, grip: 17.252, aero: 0.0005, brake: 17.13, bite: 0.694,
    field: 0.95, turn: 0.8, charge: 0.9, tough: 1.6, w: 0.75, l: 2.115, bike: true, tip: 1, pop: 1.1, lean: 0.94, rwd: 1, power: 1, bias: 0.74, peakF: 0.15, peakR: 0.15, cda: 0.209,
  },
  // one gear and no pause in it. Fastest of the five in a line, and in no hurry to leave that line
  vektor: {
    name: 'VEKTOR', paint: 3, works: { name: 'ONYX', body: '#0e0e11', line: '#f4f8ff', stripe: '#f4f8ff', trim: '#0b0b0d', flake: 0.3, rim: '#1b1c21', alloy: '#1b1c21', metal: ['#17181c', 0.3, 0.32, 0, 0] }, kind: 'Neon electric', blurb: 'One gear, no pause, a hum and then the horizon. Point it early: it likes a straight line best.', papers: [222, 265, 2.4, 378, 1.66],
    mass: 0.345, kw: 162.952, eta: 0.9, speeds: [0, 420], cut: 0.05, top: 105, grip: 16.14, aero: 0.0004, brake: 17.2, bite: 0.9,
    field: 0.95, turn: 0.8, charge: 0.9, tough: 1.5, w: 0.86, l: 2.59, bike: true, electric: 33.635, tip: 0.9, pop: 0.35, lean: 0.94, rwd: 1, power: 1, bias: 0.7, peakF: 0.15, peakR: 0.15, cda: 0.203,
  },
  // long and low: it leaves like a dropped weight, leans when it is ready, and swings its tail when you stop it
  kurenai: {
    name: 'KURENAI', paint: 3, kind: 'Long electric', blurb: 'All of it at once from standstill. Long as a boat: slow to lean, then calm. The tail swings on the brakes.', papers: [216, 290, 2.3, 360, 1.68],
    mass: 0.37, kw: 159.118, eta: 0.9, speeds: [0, 400], cut: 0.05, top: 100, grip: 16.35, aero: 0.0004, brake: 17.2, bite: 0.9,
    field: 0.95, turn: 0.8, charge: 1, tough: 1.35, w: 0.84, l: 2.947, bike: true, electric: 28.978, tip: 0.9, pop: 0.15, skid: 0.2, lean: 0.92, rwd: 1, power: 1, bias: 0.6, peakF: 0.15, peakR: 0.15, cda: 0.229,
  },
};
// the four bars in the garage, read off the figures and not off a wish: the best in the house is full, the last a little over half, the others where they fall between
{ const all = Object.values(CARS), slide = (c) => (c.bike ? 0.05 : c.tc ? 0.07 * c.tc : Math.min(1, (c.wide / CARS.yoru.wide) ** 0.66));
  const bar = (f) => { const v = all.map(f), lo = Math.min(...v), hi = Math.max(...v); return (c) => 0.55 + (0.45 * (f(c) - lo)) / (hi - lo); }, SPEED = bar((c) => c.papers[3]), LAUNCH = bar((c) => -c.papers[2]), GRIP = bar((c) => c.papers[4]), SLIDE = bar(slide);
  for (const c of all) c.stats = { SPEED: SPEED(c), LAUNCH: LAUNCH(c), GRIP: GRIP(c), SLIDE: SLIDE(c) }; }
hide(CARS, whiteOf(CARS.vektor)); // after the bars: it moves nobody's

// a box with no figures of its own (the police): six gears, speed at the red line as a share of top speed
export const GEARBOX = { tops: [0, 0.27, 0.43, 0.6, 0.76, 0.92, 1.1] };
// the green part of the rev counter (rpm 0 to 1). Change up inside it and the box snaps home: a shove and a sip of nitrous. perfect, late = times the
// car's own change (cut) by hand; normal = the change of a car that names none
export const SHIFT = { first: 0.8, from: 0.88, grace: 0.12, perfect: 0.35, normal: 0.12, late: 1.9, kick: 0.18, sip: 0.04 };
// the start: have the revs in the window as the lights go out. They rush up at first and then creep, so a press a third to two thirds of a second
// early is perfect; held from the start they sit on the limiter and the tyres spin. late = a press this long after green still counts
export const LAUNCH = { climb: 2.2, fall: 1.6, perfect: [0.58, 0.86], good: [0.42, 0.965], late: [0.18, 0.35], early: 0.16 }; // early: a press this close before green is a press at green, not half a pedal
export const NITROUS = { shove: 8, top: 12, purge: 0.12, burn: 0.34, start: 0.35 };
// long = grip along the road against grip across it · eta = share of the engine's power that reaches the road · scrub = how far past the front tyres' best full lock goes · slip = share of a hard launch that only spins the wheel · spin = how fast wheelspin takes the sideways grip away · keys = the most push a held arrow key asks of the back tyres in a bend, for a key has no half way (the drift coupe lets go all the same if you keep the wheel over and the gas down) · sit = how much more the back tyres hold while nobody has asked for a slide (asked, in physics.js) · sink = how much of a dip or a crest reaches the grip · caster = how far the wheel turns itself
// into a slide with nobody holding it (all of it when Steering help is on) · fin = how firmly the tail follows the nose, more with speed; sure (optional) = how much more: with 2 a car is loose enough at town speed to swing from one slide into the next, and steady flat out · ease = seconds from letting go of the wheel until the car is straightening itself, home = how firmly it does, catch = the share of that you get for steering out of the slide · most = how far past its own wide a slide goes before it is held there (rad) · wide = how firmly a very wide slide is pulled back, into = how much of that goes if you steer further into the slide
/** the light trails of the two electric machines, m/s: nothing below from (140 km/h), all of it from full on (180) */
export const TRAIL = { from: 140 / 3.6, full: 180 / 3.6 };
export const TYRES = { long: 1.3, eta: 0.85, slip: 0.14, scrub: 1.4, spin: 1.6, keys: 0.6, fin: 0.24, caster: 0.14, wide: 6, into: 0.7, ease: 0.75, home: 26, catch: 0.5, most: 0.45, start: 0.45, warm: 0.5, hot: 0.9, sit: 0.16, sink: 0.5 };
// drift chains: points for angle and speed, a multiplier that climbs with time and with every change of side, banked when you straighten up
export const CHAIN = { rate: 40, step: 1.6, swap: 1, max: 8, grace: 0.9, min: 300, pass: 250, gift: 0.05,
  // outside a drift race and a drift spot anything done well keeps it going: a close pass, a slipstream held, a crest taken light. Each one lifts the multiplier; hold = seconds you have to find the next
  hold: 2.6, tow: 60, held: 0.8, crest: 200, light: 0.72, tip: 0.03 };
// slow time: hold the key and the world runs at rate for up to lasts seconds of yours. Its own small meter: driving fast and clean fills it slowly, a close pass, a slide and a slipstream quicker. least = what it takes to begin. Never against the clock (time trial)
export const SLOW = { rate: 0.42, lasts: 3, start: 0.4, least: 0.12, clean: 0.012, pass: 0.12, slide: 0.09, tow: 0.03, from: 22 };

// the bench in the garage. Each dial runs -1 to 1 in quarters; 0 is how the car leaves the factory
export const TUNING = {
  balance: { name: 'BALANCE', low: 'GRIP', high: 'DRIFT', hint: 'How easily the back steps out' },
  gearing: { name: 'GEARING', low: 'LAUNCH', high: 'TOP SPEED', hint: 'Short gears leap, long gears fly' },
  brakes: { name: 'BRAKES', low: 'REAR', high: 'FRONT', hint: 'Rear turns in on the brakes, front stays straight' },
  nitrous: { name: 'NITROUS', low: 'LIGHT', high: 'BIG TANK', hint: 'A bigger tank lasts longer and weighs more' },
};
export const STOCK = { balance: 0, gearing: 0, brakes: 0, nitrous: 0 };
/** the car as it leaves the bench */
export function tuned(car, t = STOCK) {
  const d = (k) => Math.max(-1, Math.min(1, +(t && t[k]) || 0)), b = d('balance'), g = d('gearing'), k = d('brakes'), n = d('nitrous');
  return {
    ...car, cd: 0, tank: 1 + 0.35 * n, gearing: 1 + 0.07 * g, bite: (car.bite || 1) * (1 - 0.05 * g), eta: (car.eta || 0.85) * (1 - 0.03 * g), top: car.top * (1 + 0.045 * g), ...(car.cda ? { cda: car.cda * (1 - 0.17 * g) } : null), mass: car.mass * (1 + 0.012 * n),
    gripR: (car.gripR || 1) * (1 - 0.055 * b), calm: (car.calm || 1) * (1 - 0.2 * b), power: car.power * (1 + 0.25 * b), charge: car.charge * (1 + 0.15 * b), bias: Math.min(0.95, car.bias + 0.2 * k),
    grip: car.bike ? car.grip * (1 - 0.03 * b) : car.grip, turn: car.bike ? car.turn : car.turn * (1 + 0.05 * b),
  };
}

// body = paint, stripe = livery stripe, trim = wing / rims / accents
export const LIVERIES = [
  { name: 'BONE', body: '#d9d3c4', line: '#ff2448', stripe: '#ff003c', trim: '#15121d', flake: 0.2 },
  { name: 'SIGNAL', body: '#f0c800', line: '#ffb800', stripe: '#0d0d0d', trim: '#0d0d0d', flake: 0.15 },
  { name: 'MIDNIGHT', body: '#0d1a3c', line: '#00f0ff', stripe: '#00f0ff', trim: '#0b0b12', flake: 0.9 },
  { name: 'ROSSO', body: '#a80a1c', line: '#ffd9cc', stripe: '#f5f2ea', trim: '#111111', flake: 0.35 },
  { name: 'EMBER', body: '#d6480c', line: '#ff4a08', stripe: '#1a0d0f', trim: '#1a0d0f', flake: 0.6 },
  { name: 'GHOST', body: '#7d8696', line: '#b8ff2e', stripe: '#b8ff2e', trim: '#1b1b22', flake: 1, lock: 'win', how: 'Win a race' },
  { name: 'JADE', body: '#0b4a3a', line: '#ff9d2e', stripe: '#e9c46a', trim: '#0d1412', flake: 0.8, lock: 'files', how: 'Find 5 files' },
  { name: 'ORCHID', body: '#5a2a86', line: '#ff8ad8', stripe: '#ff8ad8', trim: '#120d1a', flake: 0.9, lock: 'drift', how: 'Score at every drift spot in free drive' },
  { name: 'FLASH', body: '#aeb6c4', line: '#ff2448', stripe: '#c4162c', trim: '#14161c', flake: 0.5, lock: 'camera', how: 'Pass every speed camera in free drive' },
  { name: 'COPPER', body: '#8a4524', line: '#ffcf9a', stripe: '#f0d9b8', trim: '#170f0c', flake: 1, lock: 'rivals', how: 'Beat all three rivals in free drive' },
  { name: 'TARMAC', body: '#24262c', line: '#f0c800', stripe: '#f0c800', trim: '#0d0d0f', flake: 0.05, lock: 'roads', how: 'Drive every road and every tunnel' },
  { name: 'BLOSSOM', body: '#d98aa2', line: '#ffffff', stripe: '#fff4f0', trim: '#1a1216', flake: 0.4, lock: 'tenfiles', how: 'Find all ten case files' },
  { name: 'LACQUER', body: '#070709', line: '#e6dfcf', stripe: '#1a1b20', trim: '#08080a', flake: 0.9, lock: 'last', how: 'Beat the last rider' },
];
// the white car of the home page and of Night Shift: asked for by name (livery: 'white'), not a paint of the garage
const WHITE = { name: 'WHITE', body: '#f6f5f1', line: '#ff2448', stripe: '#ff003c', trim: '#15121d', flake: 0.12 }, SUNSET = { ...WHITE, name: 'WHITE, SUNSET', body: '#e6fbdf' }; // the second under the pink sky, which would turn a plain white pink

// A livery goes over the paint: a film with the paint showing wherever it is cut away. Drawn in render/liveries.js, to the measure of the car it is on.
// line, stripe = the lights and small parts that go with it · seen = the colour the police call out · best = the car it was drawn for
// rim, caliper = the wheels and brakes a car gets with it. '' = bare paint. Saved by id, so the order here is free
export const WRAPS = [
  { id: 'onigawara', name: 'ONIGAWARA', note: 'The body shop\'s show car: your paint, screwed on arches, the name along the sill.', seen: '', stripe: '#1b1c21', line: '#ffe9c9', rim: '#6e4f28', caliper: '#c9ccd1', best: 'yoru' },
  { id: 'namiura', name: 'NAMIURA WORKS', note: 'The tyre maker\'s own car: white, with your paint coming in over the back wheels.', seen: '#f6f6f3', stripe: '#12348f', line: '#8fc4ff', rim: '#dcdcd8', caliper: '#1a1c22', best: 'wedge' },
  { id: 'zanzo', name: 'TEAM ZANZO', note: 'Drift team: your paint in front, bone behind, cut on the slant.', seen: '', stripe: '#121318', line: '#ffb48a', rim: '#17181d', caliper: '#e8e4da', best: 'ryusei' },
  { id: 'tsumuji', name: 'TSUMUJI ATTACK', note: 'Time attack car: bare carbon, one bright colour, few names.', seen: '#1b1d22', stripe: '#d4ff1c', line: '#d4ff1c', rim: '#2a2c31', caliper: '#b9bcc2', best: 'tenrai', lock: 'win', how: 'Win a race' },
  { id: 'kamaitachi', name: 'KAMAITACHI', note: 'Street crew: your paint on one side, ink on the other, and three sickles of wind along each door.', seen: '', stripe: '#13111b', line: '#ff5c7a', rim: '#17161f', caliper: '#f4f3ee', best: 'skadi' },
];
/** the liveries that were here before, and what a car that was saved in one wears now */
export const GONE = { gulp: 'zanzo', nibble: 'zanzo', sawtooth: 'zanzo', breaker: 'namiura', night24: 'namiura', pond: 'onigawara', after: 'onigawara', inkstorm: 'onigawara' };
/** what a feat pays besides its paint */
export const wrapOf = (lock) => WRAPS.find((w) => w.lock === lock);
/** a light paint? Some liveries go dark on it */
export const isPale = (hex) => { const n = parseInt(hex.slice(1), 16); return 0.3 * (n >> 16) + 0.59 * ((n >> 8) & 255) + 0.11 * (n & 255) > 128; };
/** the number of the paint it wears. Until you pick one yourself (painted), a vehicle that has a colour of its own (CARS.paint) stands in that */
export const paintNo = (c) => c.livery || (c.painted ? 0 : CARS[c.car]?.paint ?? 0);
/** that paint as this vehicle has it: its own first one may be a tone of its maker's */
export const coatOf = (c, n = paintNo(c)) => { const L = LIVERIES[n] || LIVERIES[0], own = CARS[c.car]; return own?.works && own.paint === n ? OWN[c.car] ||= { ...L, ...own.works } : L; }, OWN = {};
let lastPaint = null;
/** what the car wears: its paint, and the livery over it. The same object as long as nothing changes */
export function paintFor(c) {
  const L = c.livery === 'white' ? (c.time === 'outrun' ? SUNSET : WHITE) : coatOf(c), W = WRAPS.find((w) => w.id === c.wrap), deg = W ? resolveQuality(c.quality) : '', small = deg === 'low', fine = deg === 'high', own = W && !CARS[c.car]?.bike, fit = c.livery === 'white' ? null : fitted(c.fit, c.car, CARS[c.car]?.bike), key = `${L.name}${L.body}|${W?.id || ''}|${deg}|${own}${fit ? JSON.stringify(fit) : ''}`; // how sharp the sheet is: 200, 400 or 600 points a metre
  if (lastPaint?.key !== key) lastPaint = W ? { ...L, stripe: W.stripe, line: W.line, ...(own ? { rim: W.rim, caliper: W.caliper } : null), wrap: W.id, seen: W.seen || L.body, small, fine, pale: isPale(L.body), ...fit, key } : { ...L, seen: L.body, ...fit, key };
  return lastPaint;
}

export const GLOWS = [
  { name: 'CYAN', color: '#00f0ff' },
  { name: 'MAGENTA', color: '#ff2bd6' },
  { name: 'ACID', color: '#b8ff2e' },
  { name: 'AMBER', color: '#ffb000' },
  { name: 'OFF', color: null },
];

// Time of day: sky, haze, ambient light and the colour of the windows. Blacks stay black; colour comes from lamps.
// win = warm, neutral, and two accents that only a few windows get. body = moon or sun: direction, size (radians), colour
// light = a low sun: up degrees over the horizon (where it stands belongs to the map, render/sun.js), falls and power the light it lays on things, glint and shine what flashes in paint, glass and wet road
export const TIMES = {
  tokyo: {
    name: 'MIDNIGHT', zenith: '#03050d', horizon: '#141c38', glow: '#8a5a3c', fog: '#090c17', fogTop: '#111930', amb: '#20273f', cloud: '#0f1827',
    win: ['#ffc98a', '#fff1d8', '#ff9a4a', '#a9dcff'], stars: 0.35, body: [-0.5, 0.42, -0.75, 0.028], bodyColor: '#e8ecff', haze: 0.0013, day: 0,
  },
  dusk: {
    name: 'DUSK', zenith: '#0c1033', horizon: '#8a3f45', glow: '#d9774a', fog: '#2a2038', fogTop: '#5a3448', amb: '#4a4468',
    win: ['#ffc98a', '#fff1d8', '#ff9a4a', '#a9dcff'], stars: 0.25, body: [0.6, 0.3, -0.7, 0.032], bodyColor: '#ff9a62', haze: 0.0013, day: 0.12,
    light: { up: 12, falls: '#ff8f5c', power: 2, glint: '#ff6a3c', shine: 0.6 },
  },
  midnight: {
    name: 'BLUE HOUR', zenith: '#040a22', horizon: '#1f3f78', glow: '#4a78b8', fog: '#0c1a36', fogTop: '#1b3462', amb: '#30477a',
    win: ['#ffd29a', '#eef4ff', '#ffb060', '#8fd8ff'], stars: 0.6, body: [-0.5, 0.42, -0.75, 0.03], bodyColor: '#dfe9ff', haze: 0.0012, day: 0,
  },
  dawn: {
    name: 'DAWN', zenith: '#22305e', horizon: '#f09a62', glow: '#ffb27a', fog: '#6b5468', fogTop: '#c98468', amb: '#6d6a90',
    win: ['#ffc98a', '#fff1d8', '#ff9a4a', '#a9dcff'], stars: 0, body: [0.34, 0.1, 0.94, 0.05], bodyColor: '#ffd9a0', haze: 0.0012, day: 0.55,
    light: { up: 13, falls: '#ffc48c', power: 2.6, glint: '#ffa860', shine: 0.6 },
  },
  outrun: {
    name: 'OUTRUN', zenith: '#150a33', horizon: '#c23a72', glow: '#ff7a59', fog: '#35163f', fogTop: '#7a2a5a', amb: '#4d3468',
    win: ['#ffd08a', '#ffe9c0', '#ff7ab0', '#8fe9ff'], stars: 0.2, body: [0.15, 0.14, -1, 0.16], bodyColor: '#ffb35c', haze: 0.0013, day: 0.16, sun: true,
    light: { up: 14, falls: '#ffa860', power: 2.8, glint: '#ff7a3a', shine: 1 },
  },
};

export const WEATHER = {
  clear: { name: 'CLEAR', grip: 1.0, brake: 1, rain: 0, wet: 0.55 },
  // rain: less grip and longer braking. Tunnels stay dry.
  rain: { name: 'RAIN', grip: 0.8, brake: 0.78, rain: 1, wet: 1.0 },
};

// the sky and the road of the race of light (light.js). In no menu and in no list, found by their names only
Object.defineProperty(TIMES, 'lines', { value: { name: 'LINES', zenith: '#09161c', horizon: '#203840', glow: '#0b1c26', fog: '#203840', fogTop: '#102027', amb: '#14222a', cloud: '#0a1218', win: ['#0c1a22', '#0a1218', '#05080a', '#0e2630'], stars: 0, body: [-0.5, 0.42, -0.75, 0.028], bodyColor: '#000000', haze: 0.0006, day: 0 } });
Object.defineProperty(WEATHER, 'slick', { value: { name: 'SLICK', grip: 1, brake: 1, rain: 0, wet: 1 } });

// difficulty = how quick the other drivers are and how much traffic there is
export const DIFFICULTY = {
  chill: { name: 'EASY', pace: 0.83, band: 0.27, traffic: 0.6, damage: 0.05 },
  street: { name: 'NORMAL', pace: 0.925, band: 0.15, traffic: 1, damage: 0.1 },
  redline: { name: 'HARD', pace: 1.0, band: 0.05, traffic: 1.25, damage: 0.2 },
};

// what each mode turns on. laps 0 = until you park or open the tenth file
export const MODES = {
  roam: { name: 'FREE DRIVE', laps: 0, rivals: false, traffic: 0.9, police: true, heat: 5, damage: false, files: true, roam: true, blurb: 'Four places, one road. Go anywhere, either way round.' },
  race: { name: 'RACE', laps: 2, ghost: true, rivals: true, traffic: 1, police: true, heat: 3, damage: true, files: true, blurb: 'Laps, sprints and duels against the other couriers.' },
  brawl: { name: 'STREET FIGHT', laps: 1, rivals: true, brawl: true, bikes: true, traffic: 0.7, police: true, heat: 2, damage: true, files: false, blurb: 'Seven motorbikes, one lap, no manners. Strike left and right, stay on your wheels.' },
  trial: { name: 'TIME TRIAL', laps: 1, rolling: true, ghost: true, rivals: false, traffic: 0, police: false, damage: false, files: false, blurb: 'A flying lap on an empty road, against your own ghost.' },
  zen: { name: 'ZEN', laps: 1, rivals: false, traffic: 0.6, police: false, damage: false, files: true, assist: true, blurb: 'One slow lap towards sunrise. Nothing can go wrong.' },
  free: { name: 'FREE RUN', laps: 0, rivals: false, traffic: 0.9, police: true, heat: 5, damage: false, files: true, hidden: true, blurb: 'The whole city, no finish line. Park up when you like.' },
};
export const RIVALS = [
  { id: 'kurogane', name: 'KUROGANE', car: 'tenrai', body: '#0b0b0f', stripe: '#ff1f3d', pace: 1.0, bold: 1 },
  { id: 'mira', name: 'MIRA', car: 'ryusei', body: '#e8e4da', stripe: '#ff7a2a', pace: 0.965, bold: 0.6 },
  { id: 'otto', name: 'OTTO', car: 'vespera', body: '#1f5a4a', stripe: '#e9c46a', pace: 0.935, bold: 0.3 },
];
// who turns up for a street fight, each on one of the five bikes. The three couriers and three who only come for this. manner = whose way of riding he has (racers.js)
export const BRAWLERS = [
  { ...RIVALS[0], car: 'veleno', manner: 'kurogane' }, { ...RIVALS[1], car: 'vektor', manner: 'mira' }, { ...RIVALS[2], car: 'diva', manner: 'otto' },
  { id: 'tetsu', name: 'TETSU', car: 'kurenai', body: '#8f1a22', stripe: '#f2efe6', pace: 0.96, bold: 0.9, manner: 'kurogane' },
  { id: 'sable', name: 'SABLE', car: 'bike', body: '#23262e', stripe: '#8fd3ff', pace: 0.95, bold: 0.7, manner: 'mira' },
  { id: 'juno', name: 'JUNO', car: 'veleno', body: '#d9a514', stripe: '#15161a', pace: 0.94, bold: 0.5, manner: 'otto' },
];
/** what somebody in a street fight may have in his hand. side, along = how far it really reaches, metres between the two bikes · from = as far off as he may be when the swing begins: the two are drawn together on the way (brawl.js, draw) · hurt = share of a rider's strength · uses = blows before it is gone · dur, land, cd = as in BLOWS (brawl.js) */
export const WEAPONS = {
  bat: { name: 'BAT', dur: 0.46, land: 0.19, side: 1.85, along: 1.3, from: 2.35, hurt: 0.6, cd: 0.62, uses: 7 },
  chain: { name: 'CHAIN', dur: 0.56, land: 0.235, side: 2.05, along: 1.5, from: 3, hurt: 0.5, cd: 0.78, uses: 9 },
  baton: { name: 'BATON', dur: 0.4, land: 0.16, side: 1.6, along: 1.2, from: 2.15, hurt: 0.52, cd: 0.5, uses: 12 }, // only the police carry one, until you take it off them
};
/** The season of street fights (season.js): five roads that are already there, each longer, later and busier from level to level. legs = the three of them: from and to in metres along the lap,
 *  as in track/routes.js, which makes races of them. back = driven against the lap · traffic = times what the mode and the level put on the road · ways = the shortcuts that are open */
export const STREETS = [
  { id: 'high', map: 'kite', name: 'High Road', line: 'Skyway, lantern market, river tunnel.', ways: ['alley'], legs: [{ from: 900, to: 4600, time: 'dusk' }, { from: 100, to: 5200, time: 'tokyo' }, { from: 5000, to: 10550, time: 'tokyo', rain: true }] },
  { id: 'river', map: 'tokyo', name: 'River Road', line: 'Round the Tower, down to the river, up to the bridge.', ways: ['lower'], legs: [{ from: 2150, to: 6000, time: 'dusk' }, { from: 995, to: 6200, time: 'midnight' }, { from: 160, to: 6420, time: 'tokyo', rain: true }] },
  { id: 'fox', map: 'pass', name: 'Fox Road', line: 'A mountain, two lanes, no lamps in the wood.', ways: [], traffic: 1.8, legs: [{ from: 2250, to: 5650, time: 'dusk' }, { from: 100, to: 4700, time: 'midnight' }, { from: 100, to: 5650, time: 'tokyo' }] },
  { id: 'dock', map: 'kite', name: 'Dock Road', line: 'Past the cranes, under the river, home by the skyway.', back: true, ways: [], legs: [{ from: 4420, to: 860, time: 'midnight' }, { from: 4900, to: 80, time: 'tokyo' }, { from: 5280, to: 5890, time: 'tokyo', rain: true }] },
  { id: 'bay', map: 'tokyo', name: 'Bay Road', line: 'Under the harbour, along the bay, over the bridge.', back: true, ways: [], legs: [{ from: 200, to: 6150, time: 'midnight' }, { from: 1010, to: 5700, time: 'tokyo', rain: true }, { from: 2300, to: 5700, time: 'dawn' }] },
];
/** the money of it, in yen. Everything with three figures is one for each level. purse = by place, first to last · knock = for everybody you put on the road, most = as often as that is paid
 *  repair = what a bike costs that is all broken, a share of it for a share of the damage, and never more than share of what the race paid if you came home · fine = an arrest · start = what you begin with · through = the last place that counts */
export const STAKES = { start: 10000, through: 3, purse: [50000, 35000, 25000, 12000, 8000, 4000, 2000], times: [1, 1.8, 3], knock: [1500, 2500, 4000], most: 12, repair: [18000, 30000, 48000], share: 0.5, fine: [15000, 30000, 50000] };
/** what money buys. A weapon is for one race, whatever is left of it. Armour and tune are bolted on and stay: a price for each step */
export const SHOP = { bat: { name: 'Bat', weapon: true, price: [12000], note: 'For one race' }, chain: { name: 'Chain', weapon: true, price: [18000], note: 'For one race' }, armour: { name: 'Armour', price: [80000, 220000], note: 'You take more' }, tune: { name: 'Engine', price: [110000, 300000], note: 'A little quicker' } };
/** the bike with the engine work you have paid for, 0 to 2 steps of it: a hand's breadth, never a different machine */
export const worked = (car, n = 0) => { const k = Math.max(0, Math.min(2, n | 0)); return !k || !car.bike ? car : { ...car, top: car.top * (1 + 0.01 * k), kw: car.kw * (1 + 0.025 * k), ...(car.electric ? { electric: car.electric * (1 + 0.02 * k) } : null), brake: car.brake * (1 + 0.015 * k), grip: car.grip * (1 + 0.01 * k) }; };
/** what has left the garage, and what stands in its place: whoever had the one picked, in a save or a link, gets the other. Its records stay its own (lib/store.js) */
export const PLACE = { kolben: 'diva' }, nowIs = (car) => (Object.hasOwn(PLACE, car) ? PLACE[car] : car);
/** what you ride in this mode: whoever comes to a street fight with a car gets a bike, the one used last if there is one */
export const rideIn = (mode, was, before) => { const car = nowIs(was), last = nowIs(before); return !MODES[mode]?.bikes || CARS[car]?.bike ? car : CARS[last]?.bike ? last : 'bike'; };

// Render budgets are in pixels, not device ratios: a 4K laptop and a phone both get a frame they can hold at 60.
// HIGH is every point of the screen up to 2560x1440 (what AUTO may climb to on a strong card), so choosing it by hand is never less sharp than AUTO.
// AUTO (default) resolves to BALANCED on desktops and LOW on phones, and steps down to LOW by itself if a machine can't hold the frame rate.
export const QUALITY = {
  auto: { name: 'AUTO' },
  low: { name: 'LOW', pixels: 0.72e6, samples: 4, bloom: 0.4, mirror: 0, glass: 0.22, reach: 520, detail: 0.6 },
  balanced: { name: 'BALANCED', pixels: 1.25e6, samples: 4, bloom: 0.4, mirror: 0.35, reach: 900, detail: 1 },
  high: { name: 'HIGH', pixels: 3.75e6, samples: 4, bloom: 0.5, mirror: 0.5, reach: 1400, detail: 1 },
};
/** The floor under LOW, for graphics on the board and old phones. Nobody picks it: the engine goes there by itself when LOW at its smallest is still too much (govern.js). Half the points, the black glass holds less, the far air is the plain haze.
 *  glass: how large the mirror in the black floor of the light world is where every other road goes without one (world.js) */
export const LEAST = { ...QUALITY.low, pixels: 0.46e6, glass: 0.14, least: true };
export const isPhone = () => typeof window !== 'undefined' && (navigator.maxTouchPoints > 0 && Math.min(screen.width, screen.height) < 820);
export const resolveQuality = (q) => (q === 'auto' || !QUALITY[q] ? (isPhone() ? 'low' : 'balanced') : q);

// best laps and ghosts belong to a car on a map. Kite Bay came first, so its old saves keep their old names
// c.route = a race that is not the full lap (Shell.jsx decides): it keeps records of its own
// @2 = driven on real figures. Anything without it was set by the old, much quicker cars and is left where it lies: the two are never compared
export const keyOf = (kind, c) => (c.route ? `rl:${kind}@2:r:${c.route}` : c.map === 'kite' ? `rl:${kind}@2` : `rl:${kind}@2:${c.map || DEFAULT_CONFIG.map}`) + (kind === 'race' ? '' : `:${c.car}`) + (c.stats === 'real' && !c.route?.startsWith('light-') /* one machine for all, whatever the figures */ ? ':real' : ''); // the two figures (real.js) are never compared either

export const DEFAULT_CONFIG = {
  map: 'tokyo',      // see track/circuit.js
  start: null,       // where free drive begins: { map, s, flip }. s counts the way the car faces. null = the map's own start
  mode: 'roam',      // roam | race | trial | zen
  car: 'wedge',
  livery: 0,         // the paint, a number in LIVERIES: saved settings from before the liveries mean this
  painted: false,    // true = you picked the paint yourself, the first one too (paintNo)
  wrap: '',          // the livery over it, an id in WRAPS
  fit: { ...FIT },   // wheels, brakes, rear, lamps, plate, helmet, seats (custom.js)
  glow: 4,
  time: 'tokyo',
  weather: 'clear',
  difficulty: 'street',
  tc: true,          // traction control, in the cars that have it (CARS.tc)
  assist: null,      // a light second hand on the wheel, and one eye on the wheelspin: null = on for touch, off for keys. Off means off
  police: true,
  tilt: false,       // touch devices only: the phone itself is the wheel (Tilt.jsx)
  gears: 'auto',     // 'auto' | 'manual': change with Q and E, or the pad's bumpers
  rider: 'man', // 'man' | 'woman': who sits on your bike (render/her.js)
  stats: 'balanced', // 'balanced' | 'real': whose figures everybody drives on (real.js)
  tune: { balance: 0, gearing: 0, brakes: 0, nitrous: 0 }, // the bench, see TUNING
  auto: null,        // automatic throttle: null = on for touch, off for keys
  effects: 'full',   // 'full' | 'reduced' (no shake, no flashes, no blur)
  inked: false,      // true = smoke, flames and blows drawn with a brush (render/ink.js), for those who ask for it. A new name: the old one (drawn) was on for everybody and may lie saved
  scenes: true,      // STREET FIGHT: the scene for a takedown that means something, once in a race at the most (takedown.js). false = never
  blur: true,        // motion blur (render/screen.js), and the streaks at the edge of the picture where there is none (phones, LOW). false = as sharp at speed as standing still
  quality: 'auto',
  sound: true,
  music: true,
  volume: 0.7,
  units: 'kmh',
};

export const SLOGANS = [
  'FIND A WAY', 'SAID ≠ MEANT', 'BRAND IS A MEMORY', 'MEMELORE',
  'NO FREE LUNCH', 'SHIP IT', 'STAY CURIOUS', 'KEEP DRIVING',
];

// Night Shift's city: plain Tokyo street signage instead of the site's own lines
export const TOKYO_SIGNS = ['ラーメン', '喫茶 夜', 'カラオケ', '居酒屋', '東京 24H', '夜行バス', 'ネオン', '銭湯', '深夜営業', '高速 出口'];
