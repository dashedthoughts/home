// THE FEELING OF SPEED, all of it as plain sums of the speed in metres a second, so that a test can hold them (test/feel.test.mjs, test/rush.test.mjs):
// how far back, how low and how wide the lens is, how it trembles, how long the shutter stays open, how many things rush by and how loud the air is.
// The cars reach 355 to 420 km/h, but most driving is at 80 to 220. So nearly everything opens early, from about 60 km/h, and still keeps growing to the end: 400 has to look faster than 300.
export const FLAT = 420 / 3.6; // m/s, as fast as the fastest of them goes
const part = (V) => Math.min(1.1, Math.abs(V) / FLAT), over = (V, from, to) => Math.min(1, Math.max(0, (Math.abs(V) - from) / (to - from))), soft = (u) => u * u * (3 - 2 * u);

/** the lens behind the car. It opens with speed, but only so far: past 70 degrees (it was 80) the tail of any car swells and its nose shrinks, whatever shape it has. Half of the way is done by 170 km/h,
 *  and as it opens it comes closer, so the car keeps its size, and sinks, so the road goes by faster. The rest of the speed is the road's */
export function behind(V, bike) { const q = part(V), low = q ** 0.3, near = Math.sqrt(q); return { fov: 54.9 + 15 * q ** 0.7, dist: bike ? 4.9 - 0.3 * near : 6.1 - 0.55 * near, h: bike ? 2.12 - 0.57 * low : 2 - 0.54 * low }; }
/** the lens of the home page's drive. Its first picture lies on a still that was taken long before (engine.js, frame), so this one stays as it was */
export const atHome = (V) => { const q = part(V); return { fov: 56 + 13 * q ** 1.15, dist: 6.1 + 0.05 * q, h: 2.05 - 0.5 * q }; };
/** the lens in the driver's head: less of it, or the cabin runs away from you */
export const seatFov = (V) => 57 + 13 * part(V) ** 0.85;
/** how much the nitrous throws the lens open, degrees: a good deal, but never past what a car can stand */
export const thrown = (fov) => Math.min(8, Math.max(4, 77 - fov));
/** how far down the road it looks to see which way it goes, metres: three quarters of a second and a bit */
export const sight = (V) => 8 + Math.abs(V) * 0.75;
/** the lens behind the car in a bend. It comes round a little after the car (FOLLOW, as fast as this times what is left, a second) and looks into the bend by GLANCE of what a driver does. It used to look
 *  further into it than the car had turned, so in every long bend the car stood on the outside of the picture with its nose pointing out of it: that is what being pushed outwards looks like */
export const FOLLOW = 6.5, GLANCE = 0.28;
/** in a long steady bend of this curvature: how far the nose points into it in the picture, radians */
export const noseIn = (V, k) => (V * k) / FOLLOW - 0.36 * GLANCE * Math.min(0.7, sight(V) * k);
/** a fine shake that starts at a speed and grows to the last km/h */
export const shiver = (V, from) => Math.max(0, Math.min(1.8, Math.abs(V) / 68) - from) * 0.012;
/** the road in the lens: how far it nods, radians, as a mean. On a screen of 900 lines that is two thirds of a line at 100 km/h and two at 300: you feel it and read every sign.
 *  rough: 1 = a street of the city (surface, below) */
export const tremble = (V, rough = 1) => 0.0022 * Math.min(1.15, Math.max(0, (Math.abs(V) - 12.6) / 70)) ** 0.6 * Math.min(2.4, rough);
/** a joint in the road, t seconds after the front wheels met it: one short knock, gone in a tenth of a second */
export const knock = (V, t, rough = 1) => (t < 0 || t > 0.16 ? 0 : 0.0034 * over(V, 12, 60) * Math.min(1.6, rough) * Math.exp(-t / 0.035) * Math.cos(t * 62));
/** what brakes and power do to the lens: it dips, or sits back a little. radians, long = metres a second a second */
export const dip = (long) => (long < 0 ? Math.max(-0.017, long * 0.00095) : Math.min(0.006, long * 0.0006));
/** how long the shutter is open, 1 = a quarter of a picture at sixty a second. In town the paint keeps its edges, from 100 km/h the road beside you runs. The middle of the picture is spared (screen.js) */
export const shutter = (V) => 0.36 + 0.74 * soft(over(V, 11, 31)) + over(V, 31, 85);
/** machines that have no true smear pull the rim of the picture instead */
export const rim = (V) => 1.4 * over(V, 16, 105) ** 0.85;
/** the lamps at the rim of the picture are drawn into short strokes, from about 70 km/h */
export const streak = (V) => over(V, 19, 82) ** 0.7;
/** how much of what hangs in the air and lies at the kerb is seen to rush by (rush.js), 0..1 */
export const drift = (V) => over(V, 11, 66) ** 0.62;
/** how far the stones of the road run into lines. Never all the way: a road of nothing but lines along the way you go does not move at all. smeared: the true smear is there and does it better */
export const lines = (V, smeared = 0) => over(V, 6, 34) * (0.7 - 0.35 * smeared);

/** the wind round the car: next to nothing in town, there from 80 km/h, a storm at the end. A gain (audio.js) */
export const wind = (V) => 0.012 * over(V, 3, 20) + 0.27 * over(V, 20, FLAT) ** 1.3;
/** the tyres on the road, by the ground under them */
export const roar = (V, loud = 1) => 0.11 * over(V, 5, 75) ** 1.15 * loud;
/** how loud somebody or something goes by: rel = how fast past you, m/s, off = metres between its side and you. Nothing under 45 km/h */
export const whoosh = (rel, off) => over(rel, 12, 95) ** 1.2 * (2.2 / (1.6 + Math.max(0, off)));

export const JOINT = 18; // metres between two joints of the road: where they are drawn (lib.js, roadMaterial), felt and heard
const G = { rough: 1, loud: 1, tone: 1, joints: 1 };
/** the ground under the wheels: rough = what the lens feels of it, loud and tone = what is heard, joints = how hard they knock */
export function surface(S, scene) {
  const circuit = !!scene?.circuit, pass = !!scene?.pass; G.rough = circuit ? 0.55 : pass ? 1.2 : S.tunnel ? 0.75 : 1; G.loud = circuit ? 0.75 : pass ? 1.15 : 1; G.tone = circuit ? 0.8 : S.tunnel ? 1.25 : 1; G.joints = circuit || pass || S.tunnel ? 0 : 1;
  if (S.kerb) { G.rough = 1.9; G.loud *= 1.5; G.tone = 0.6; } if (S.off > 0.3) { G.rough = 2.2; G.loud = S.sand ? 2.1 : 1.5; G.tone = S.sand ? 1.5 : 0.45; G.joints = 0; } return G;
}

// ---- THE RACE OF LIGHT (light.js). Low, close and perfectly still: nothing in it shakes, bobs or swings past where it is going. The speed is told by the lines at the kerb
export const LOW = { h: 1.35, back: 5, up: 3.4, from: 55, to: 70, best: 118, // metres, metres, degrees the lens looks up, its angle standing and at `best` m/s
  wheel: { h: 0.45, side: 1.05, back: 1.75, up: 1.5, fov: 62 }, // the third view: beside the back wheel, a hand's breadth over the road
  home: { h: 0.45, back: 7, by: 500 } }; // for whoever has won: it sinks and falls back a little, all the way until so many metres past the line
/** past = metres since the line, for the winner only. calm: somebody has asked for less movement, so the angle does not open */
export function lowLens(V, past = 0, calm = false, to = {}) {
  const q = calm ? 0.35 : soft(over(V, 0, LOW.best)), w = soft(over(Math.max(0, past), 0, LOW.home.by)); to.fov = LOW.from + (LOW.to - LOW.from) * q; to.h = LOW.h + (LOW.home.h - LOW.h) * w; to.back = LOW.back + (LOW.home.back - LOW.back) * w; to.up = LOW.up; return to;
}
/** the race of light, the first time a lap that he breaks: the lens is thrown to his side, on the side away from the barrier, and is behind him again before he is whole. out, on, h: metres aside, ahead and up;
 *  at: what it looks at, metres ahead and up; times in seconds since the blow */
export const STRUCK = { out: 2.3, on: 0.6, h: 1.05, fov: 48, at: [0.9, 0.62], in: 0.08, until: 0.75, back: 0.3 };
/** how much of that there is, 0..1 */
export const struck = (t) => (t > 0 ? soft(Math.min(1, t / STRUCK.in)) * (1 - soft(over(t, STRUCK.until, STRUCK.until + STRUCK.back))) : 0);
