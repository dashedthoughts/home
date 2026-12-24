// THE PLUME: all the smoke of one tyre as one drawing. It leaves the tyre thin, swells, rolls over itself, thins out and ends in a loose curl. +x is away from the tyre.
// A loop of twelve: a curl is born at the tyre every two drawings, rides back along the plume and is gone after sixteen. Six curls that are not alike, so it does not tick
const B = require('./brush.cjs'); const { lanes, curve, scroll, mark, hair, prof, lerp, clamp, ss, INK, FILL, SHADE } = B;
const Y = 200, LEN = 500, LIFE = 16, OUT = 3.6; // the road, how long it is, drawings in the life of a curl, the line round it
const KIND = [{ r: 31, up: 20, a: 3.6, turn: 7.4 }, { r: 19, up: 2, a: 3.2, turn: 6.6 }, { r: 26, up: 30, a: 3.8, turn: 7.6 }, { r: 17, up: 9, a: 3.3, turn: 6.4 }, { r: 28, up: 8, a: 3.5, turn: 7.2 }, { r: 20, up: 24, a: 3.7, turn: 6.8 }];
const env = (u) => ss(-.06, .42, u) * Math.pow(1 - ss(.44, 1.06, u), .85); // how full the smoke is along the way
exports.plume = (g, f) => {
  const L = []; for (let j = 8; j >= 0; j--) { const t = f % 2 + 2 * j; if (t < LIFE) L.push({ t, v: (((Math.floor(f / 2) - j) % 6) + 6) % 6 }); } // the oldest first: the new ones roll over them
  const sway = (x) => 5 * Math.sin(x / 74 - f * Math.PI / 6), foot = (x) => Y - 7 - 20 * ss(140, LEN, x) + sway(x) * ss(40, 200, x);
  const curls = L.map(({ t, v }) => {
    const K = KIND[v], u = t / LIFE, x = 16 + LEN * Math.pow(u, .92), R = K.r * env(u) * 1.02 + 2.5, y = foot(x) - R * .9 - K.up * ss(.05, .6, u), old = ss(.62, 1, u), w = R * 1.42, back = lerp(4.4, 2.2, old) * R + 18, from = [Math.max(-6, x - back - R), Math.min(Y - 4, foot(x - back) + 2 - old * 16)];
    const P = scroll({ cx: x, cy: y, R, a0: K.a, sweep: K.turn * lerp(.5, 1, ss(.04, .3, u)), k: .16, from, squash: .84 }), h = .24 * ss(.1, .3, u) * (1 - old);
    return { t, u, P, R, o: { w, p: prof.plume, seed: 11 + v * 30, dryA: .22 + .2 * old, gaps: .12 + .2 * old, roundB: .08, res: 120, shade: .5, scal: [[.34, .46, h], [.46, .58, h * 1.2]] } };
  });
  // the body that carries them: one stroke along the road, from a split brush at the tyre to nothing
  const S = []; for (let i = 0; i <= 14; i++) { const x = -6 + (LEN * .8 + 6) * i / 14; S.push([x, foot(x) - 9 * env(x / LEN)]); } S[0][1] = Y - 5;
  const so = { w: 54, p: (u) => .16 + .84 * ss(-.03, .4, u) * Math.pow(1 - ss(.45, 1.02, u), .9), seed: 5 + (f % 3) * 7, dryA: .1, dryB: .5, gaps: .1, res: 150, roundB: .02 }, sc = curve(S, 150), body = lanes(sc, so);
  // one line round all of it
  g.lineJoin = g.lineCap = 'round'; g.strokeStyle = INK; g.lineWidth = OUT * 2; g.stroke(body);
  for (const c of curls) { const b = lanes(curve(c.P, 120), c.o); if (!b) continue; g.lineWidth = Math.min(OUT, 1.6 + c.R * .14) * 2; g.stroke(b); g.save(); g.translate(1.4, 2.4); g.stroke(b); g.restore(); }
  g.fillStyle = FILL; g.fill(body); { const s = lanes(sc, { ...so, seed: 9, dryA: .3, dryB: .5, gaps: .3, vr: () => [-.1, 1.1] }); if (s) { g.save(); g.clip(body); g.fillStyle = SHADE; g.fill(s); g.restore(); } }
  // and thin ones inside, where one curl lies on the next
  for (const c of curls) mark(g, c.P, { ...c.o, out: clamp(c.R * .05, .7, 1.7), streak: c.R > 18 ? 4 : 0, line: c.R > 13 ? [{ v: -.66, a: .34, b: .66, t: clamp(c.R * .1, 1.4, 3) }] : null });
  // wind along the foot: three strokes that ride back with it
  for (let i = 0; i < 3; i++) { const u = ((f / 12 + i / 3) % 1), a = .04 + u * .62; hair(g, sc, { p: so.p, w: so.w, v: [.1, .5, -.2][i], a, b: a + .16, t: 2.6 * Math.sin(Math.PI * clamp(u * .9 + .08)), color: INK }); }
};
