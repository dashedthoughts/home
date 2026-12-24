// The page the filming build opens: index.html?mood=outrun|street&shape=wide|tall. window.film.go(frame, draw) puts everything where it is on
// that picture of the take. Nothing is simulated: the car runs along its lane at a speed that is a plain formula of the time, so any picture
// can be taken alone, in any order, by several browsers at once, and comes out the same.
import { createRedline } from '../../src/game/engine.js';
import * as CONFIG from '../../src/game/config.js';
import { U } from '../../src/game/render/lib.js';
import { TAKE, PRE } from './road.js';

const q = new URLSearchParams(location.search), mood = q.get('mood') || 'street', tall = q.get('shape') === 'tall', DUR = 27, FPS = 60, N = DUR * FPS;
Object.assign(window.FILM, { mood, clock: 100 });
Object.assign(CONFIG.QUALITY.high, { pixels: 1e9, samples: +(q.get('aa') || 4), mirror: +(q.get('mirror') || 0.5), bloom: 0.5, reach: 5000 });
const g = createRedline(document.getElementById('c'), { mode: 'attract', view: 'chase', watch: true, config: { quality: 'high', time: mood === 'outrun' ? 'outrun' : 'tokyo', car: mood === 'outrun' ? 'vespera' : 'wedge', livery: 0, police: false, weather: 'clear', effects: 'full', glow: mood === 'outrun' ? 0 : 4 } });
g.pause();
// how far along the take, in metres, and how fast: once round in DUR seconds, a breath quicker on the bridge
const W = (Math.PI * 2) / DUR, V0 = TAKE / DUR, SW = 2.2, ST = 6, dist = (t) => V0 * t - (SW / W) * (Math.cos(W * (t - ST)) - Math.cos(-W * ST)), speed = (t) => V0 + SW * Math.sin(W * (t - ST));
const START = +(q.get('start') || 335), CUT = 62; // where the first picture is taken (metres along the road), and how far into the tunnel the car is when it is carried from the second to the first
// The road and the clock both start again at one place only, deep in the tunnel. over(t): is the car past it. A picture and the second before it are always
// on the same side, so the lens never sees the jump; from the last picture to the first everything runs straight on.
const over = (t) => START + dist(t) >= PRE + TAKE + CUT, place = (t, past = over(t)) => START + dist(t) - (past ? TAKE : 0), clockAt = (t, past) => 100 + t - (past ? DUR : 0);
const S = g.state(), B = S.B, world = g.world, sim = g.sim;
S.cars = []; S.rivals = []; S.through = [];
const LANE = 1.85; let last = null, side = false;
function pose(t, past) {
  const s = place(t, past), V = speed(t); S.d = s; S.bs = s; S.pi = 0; S.x = LANE + 0.12 * Math.sin(W * 3 * t); B.V = V; S.speed = V; S.time = t; S.tunnel = s < PRE + 216 || s > PRE + TAKE; S.district = S.tunnel ? 'tunnel' : s > 560 && s < 1050 ? 'bridge' : 'shore';
  B.wf = B.wr = V / 0.34; B.brake = 0; B.boosting = false; B.kick = 0; B.lat = 0; B.long = 0; B.phi = 0; B.beta = 0; B.delta = 0.004 * Math.sin(W * 7 * t); B.steer = 0; B.pitch = 0.002 * Math.sin(W * 40 * t); B.roll = 0.0035 * Math.sin(W * 23 * t + 1); B.heave = 0.006 * Math.sin(W * 47 * t); B.bump = 0; B.rubF = B.rubR = 0; S.brakeLight = false; S.shake = 0; S.wall = 0; S.off = 0; S.kerb = 0; S.wet = false; S.wetNow = false; S.count = 0; S.tail = 0;
}
const fx = g.fx; fx.frame = tall ? JSON.parse(q.get('frame') || '{"x":0,"y":0.02,"zoom":1.25,"tall":true}') : JSON.parse(q.get('frame') || '{"x":0.21,"y":0.02,"zoom":1}');
window.film = {
  N, FPS, speed: (i) => Math.round(speed((i / FPS) % DUR) * 3.6), at: (i) => place((i / FPS) % DUR),
  /** the picture i. The lens follows the car with a little lag, so it is given a second to settle first */
  go(i, warm = 120, past = over(i / FPS)) { // past can be told, to see the same moment in the other tunnel: the two must look the same
    if (last === null || i !== last + 1 || past !== side) { world.snap(); for (let k = warm; k > 0; k--) step(i - k, past); }
    step(i, past); last = i; side = past; g.advance(0, 1 / 60, true);
  },
  cut: () => { for (let i = 0; i < N; i++) if (over(i / FPS)) return i; return N; }, g, U,
};
function step(i, past) {
  const t = i / FPS; window.FILM.clock = clockAt(t, past); pose(t, past); world.update(sim, 1 / FPS, fx);
}
document.title = 'ready';
