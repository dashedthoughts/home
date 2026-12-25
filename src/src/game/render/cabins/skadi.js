// SKADI V8, the northern hypercar. You sit in a bare carbon tub under one bowed visor of glass, low between two wide sills. The dash is one shallow wing in
// black suede, pale leather sweeps in from each door along the foot of the glass, and four jets of air lie on it. From its middle a narrow blade of weave falls
// at half a right angle and runs on flat between the seats: a touch screen, two knobs, and the great dial with its ten keys. There is no gear lever.
import { THREE, Parts, S, FEEL, mat4, on, lin, ss, mix, clamp, fillet, rrect, inset, disc, panels, panelGeo, pane, skin } from './kit.js';
import { chair, roomMirror, doorMirror, pillar, legs } from './fittings.js';
import { wheel, cluster, display, face, LAMP } from './skadi-wheel.js';

const { SOFT, SUEDE, GLOSS, METAL, CARBON, LED, KNOB, LINING, RUBBER, HOT, SKIN, SEAT, CARPET, ACCENT, DARK, A, B } = S; // A = pale leather on the rim
const X = 0.36, pw = (x, k) => Math.abs(x) ** k;

/** quilted leather laid on a skin f(a, b): na x nb diamonds. Each one is a small cushion: its middle stands up, its light turns away to the seam */
function quilt(m, f, [a0, a1], [b0, b1], na, nb, slot, { puff = 0.004, lean = 0.62, lift = 0.0012 } = {}) {
  const u = new THREE.Vector3(), v = new THREE.Vector3(), N = new THREE.Vector3(), E = new THREE.Vector3(), da = (a1 - a0) / na / 2, db = (b1 - b0) / nb / 2, st0 = m.c, sub = (o, p, q) => o.set(p[0] - q[0], p[1] - q[1], p[2] - q[2]);
  for (let j = 0; j <= nb * 2; j++) for (let i = 0; i <= na * 2; i++) { if ((i + j) % 2) continue; const a = a0 + i * da, b = b0 + j * db, c = f(a, b), e = 0.05;
    sub(u, f(a + da * e, b), f(a - da * e, b)); sub(v, f(a, b + db * e), f(a, b - db * e)); N.crossVectors(u, v).normalize(); E.copy(m.eye); if (E.sub(v.set(...c)).dot(N) < 0) N.negate(); const n = N.toArray(), st = m.c, up = (p, h) => p.map((q, k) => q + n[k] * h);
    m.put(up(c, puff), n, slot, [0, 0, 0]); for (const [x, y] of [[-1, 0], [0, -1], [1, 0], [0, 1]]) { const p = f(clamp(a + x * da, a0, a1), clamp(b + y * db, b0, b1)); sub(u, p, c); const l = u.length(); if (l > 1e-7) u.multiplyScalar(lean / l); m.put(up(p, lift), u.add(N).normalize().toArray(), slot, [0.62, 0, 0]); }
    for (let k = 0; k < 4; k++) m.i.push(st, st + 1 + k, st + 1 + ((k + 1) % 4)); }
  m.keep = (m.keep || []).concat([[st0, m.c]]); return m;
}

function build(D) {
  const m = new Parts(D.eye), w = new Parts([0, 0.34, 0.5]), scr = panels(), mir = panels(), [by, bz] = D.base, [hy, hz] = D.head;

  // ---- the curve everything follows: where the glass stands, where the dash ends, where the roof begins
  const FX = 0.79, HX = D.wt + 0.03, FZ = -0.43, HZ = hz + 0.31, foot = (x) => bz + (FZ - bz) * pw(clamp(x / FX, -1, 1), 2.9), head = (x) => hz + (HZ - hz) * pw(clamp(x / HX, -1, 1), 2.5);

  // ---- the dash: one shallow wing. A deck that climbs from the glass, a brow, a face that rolls down and away. At each end it swings back to the door
  const low = by - 0.128, crest = (x) => by + 0.052 + 0.016 * Math.exp(-((x / 0.13) ** 2)), lip = (x) => -0.475 + 0.05 * pw(x / 0.66, 2.2) + 0.2 * ss(0.64, 0.84, Math.abs(x));
  const cut = new Map(), section = (x) => { const id = Math.round(x * 1e5); let o = cut.get(id); if (o) return o; const c = crest(x), l = lip(x), g = Math.min(foot(x) - 0.03, l - 0.14);
    const p = fillet([[c - 0.026, g], [c, mix(g, l, 0.55), 0.14], [c - 0.01, l - 0.062, 0.05], [c - 0.066, l - 0.003, 0.05], [low + 0.03, l, 0.024], [low, l - 0.026, 0.024], [low + 0.012, l - 0.12, 0.02], [low + 0.1, l - 0.16]], 0.01, 6, false), L = [0]; for (let i = 1; i < p.length; i++) L.push(L[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]));
    const i1 = p.findIndex((q) => q[1] > l - 0.055), i2 = p.length - 1 - [...p].reverse().findIndex((q) => q[1] > l - 0.02); o = { p, L, K: [0, L[i1], L[i2], L[L.length - 1]] }; cut.set(id, o); return o; };
  /** the wing as a skin: x across the car, s = 0 the glass, 1 the brow, 2 the lower edge, 3 out of sight under it */
  const wing = (x, s) => { const { p, L, K } = section(x), k = Math.min(2, Math.max(0, Math.floor(s))), d = mix(K[k], K[k + 1], clamp(s - k, 0, 1)); let i = 1; while (i < p.length - 1 && L[i] < d) i++; const e = clamp((d - L[i - 1]) / (L[i] - L[i - 1] || 1), 0, 1); return [x, mix(p[i - 1][0], p[i][0], e), mix(p[i - 1][1], p[i][1], e)]; };
  const vx = new THREE.Vector3(), vs = new THREE.Vector3(), vn = new THREE.Vector3();
  /** a place on the wing: x to the right along it, z out of it. up = how far off the skin */
  const stand = (x, s, up = 0, spin = 0) => { const a = wing(x + 0.004, s), b = wing(x - 0.004, s), c = wing(x, s - 0.03), d = wing(x, s + 0.03), p = wing(x, s); vx.set(a[0] - b[0], a[1] - b[1], a[2] - b[2]).normalize(); vs.set(c[0] - d[0], c[1] - d[1], c[2] - d[2]).normalize(); vn.crossVectors(vx, vs).normalize(); vs.crossVectors(vn, vx); const M = new THREE.Matrix4().makeBasis(vx, vs, vn).setPosition(p[0] + vn.x * up, p[1] + vn.y * up, p[2] + vn.z * up); return spin ? on(M, 0, 0, 0, 0, 0, spin) : M; };
  const xs = [0, 0.06, 0.13, 0.24, 0.36, 0.48, 0.56, 0.62, 0.66, 0.69, 0.72, 0.75, 0.78, 0.81, 0.84], XS = [...xs.slice(1).reverse().map((x) => -x), ...xs], down = [0, 0.4, 0.7, 0.9, 1, 1.12, 1.25, 1.4, 1.6, 1.8, 1.9, 2, 2.1, 2.3, 3];
  m.loft(XS.map((x) => down.map((s) => wing(x, s))), (i) => (down[i] < 2 ? SUEDE : SOFT), { hard: 80 });
  // pale leather: a band that starts as a thread in the middle of the screen, widens along the glass and takes the whole end of the dash, with the speaker in it
  const deck = (x) => section(x).K[1], s0 = (x) => Math.min(0.55, 0.125 / deck(x)), s1 = (x) => { const a = Math.abs(x); return mix(s0(x), 0.97, clamp((a - 0.1) / 0.52, 0, 1) ** 0.72) + 1.12 * ss(0.63, 0.75, a); };
  const hide = (x, t) => { const s = mix(s0(x), s1(x), t), e = Math.min(1, t * 9, (1 - t) * 9), v = new THREE.Vector3(0, 0, 0).applyMatrix4(stand(x, s, 0.0046 * Math.sqrt(Math.max(0, e)) - 0.0004)); return v.toArray(); };
  for (const s of [-1, 1]) { const X1 = [0.1, 0.17, 0.25, 0.33, 0.41, 0.49, 0.56, 0.61, 0.64, 0.655, 0.67, 0.685, 0.7, 0.715, 0.73, 0.75, 0.78, 0.81, 0.838].map((x) => x * s), T = [0, 0.03, 0.12, 0.26, 0.4, 0.5, 0.58, 0.66, 0.75, 0.85, 0.94, 0.98, 1]; m.loft(X1.map((x) => T.map((t) => hide(x, t))), SKIN, { hard: 80 });
    m.seam(m.trace((x, k) => hide(x * s, k), [[0.2, 0.955], [0.4, 0.965], [0.6, 0.97], [0.68, 0.975], [0.71, 0.975]], 20), SKIN, { two: false, w: 0.006, lift: 0.0006 }); }
  // the lid on the passenger's side: only a fine line in the suede
  { const c = -0.335, W = 0.135, a = 0.55, b = 0.965, o = [[c - W, mix(a, b, 0.5)], [c - W, a + 0.05], [c - W * 0.86, a], [c, a], [c + W * 0.86, a], [c + W, a + 0.05], [c + W, mix(a, b, 0.5)], [c + W, b - 0.05], [c + W * 0.86, b], [c, b], [c - W * 0.86, b], [c - W, b - 0.05], [c - W, mix(a, b, 0.5)]]; m.gap(m.trace(wing, o, 60), 0.0026, { lift: 0.0012 }); }
  // where the screen breathes: slim slots along the foot of the glass, each in a copper rim
  for (const s of [-1, 1]) for (const x of [0.085, 0.2, 0.315, 0.43, 0.54, 0.64]) { const k = 0.072 / deck(x), M = stand(s * x, k, 0.0012), q = foot(x + 0.03) - foot(x - 0.03), t = new THREE.Vector3(s * 0.06, 0, q); const a = Math.atan2(-t.dot(vs.setFromMatrixColumn(M, 1)), t.dot(vx.setFromMatrixColumn(M, 0))), Q = on(M, 0, 0, 0, 0, 0, -a), o = rrect(0.078, 0.019, 0.0085, 1), i = inset(o, 0.0032);
    m.loft([o.map((p) => [p[0], p[1], -0.0008]), inset(o, 0.0008).map((p) => [p[0], p[1], 0.0014]), i.map((p) => [p[0], p[1], 0.0012])], ACCENT, { loop: true, M: Q }); m.face(Q, i, RUBBER, { z: 0.0010 }); }
  // out of the car: the shoulders of the tub in front of the glass, so that the visor stands on something
  for (const s of [-1, 1]) m.loft([-1.04, -0.9, -0.76, -0.62, -0.5, -0.4].map((z) => { let x = 0; while (x < FX && foot(x) < z + 0.02) x += 0.005; return [[s * (x - 0.02), by + 0.012, z], [s * mix(x, 0.86, 0.5), by + 0.013, z], [s * 0.86, by + 0.004, z], [s * 0.93, by - 0.05, z]]; }), CARBON);

  // ---- four jets of air: a carbon body that lies on the dash and tapers into it, a polished lip, five blades and a tab
  const jet = (M, r) => { m.turn(M, [[r * 0.4, -0.16, CARBON], [r * 0.78, -0.12, CARBON], [r * 0.93, -0.075, CARBON], [r * 0.965, -0.03, CARBON], [r * 0.95, -0.0205, RUBBER], [r * 1.02, -0.019, GLOSS], [r * 1.045, -0.011, GLOSS], [r * 1.03, -0.002, GLOSS], [r * 0.96, 0.0004, GLOSS], [r * 0.875, -0.003, GLOSS], [r * 0.86, -0.006, GLOSS], [r * 0.85, -0.03, RUBBER]], CARBON, { seg: 22 }); m.face(on(M, 0, 0, -0.0185), disc(r * 0.86, 16), RUBBER);
    for (const k of [-2, -1, 0, 1, 2]) { const y = k * r * 0.33, L = Math.sqrt((r * 0.86) ** 2 - y * y), q = [[-0.006, -0.0014], [0.0062, -0.0018], [0.0072, 0], [0.0062, 0.0018], [-0.006, 0.0014]]; m.loft([-L, L].map((x) => q.map(([a, b]) => [x, y + b + a * 0.3, a - 0.0105])), DARK, { loop: true, M, hard: 60 }); }
    m.plate(on(M, 0, 0.0004, -0.0014), rrect(0.0145, 0.0062, 0.0012, 2), 0.006, METAL, { bevel: 0.0008 }); };
  for (const s of [-1, 1]) { jet(mat4(s * 0.053, crest(0.05) + 0.0065, lip(0) + 0.014, -0.2, s * 0.04), 0.0425); jet(mat4(s * 0.65, crest(0.6) - 0.044, lip(0.65) + 0.062, -0.12, -s * 0.24), 0.0425); // two over the screen, one at each end
    const M = stand(s * 0.77, 1.6, 0.0044), r = 0.0505; m.turn(M, [[r * 1.06, -0.004], [r * 1.06, 0.0008], [r * 1.02, 0.002], [r * 0.95, 0.0006]], SOFT, { seg: 26 }); m.turn(M, [[r * 0.96, 0.0004], [r * 0.6, 0.0024], [0.0001, 0.0036]], B, { seg: 20 }); } // the speakers, behind black mesh

  // ---- the middle: a blade of open weave that falls from the dash at half a right angle, bends, and runs on flat between the seats. It touches neither footwell
  const F0 = [by + 0.024, lip(0) + 0.002], FALL = 0.352, BR = 0.15, H45 = Math.PI / 4;
  /** d = metres down the blade from its head: height, depth, how steep */
  const run = (d) => { const c = Math.SQRT1_2; if (d <= FALL) return [F0[0] - d * c, F0[1] + d * c, H45]; const y1 = F0[0] - FALL * c, z1 = F0[1] + FALL * c, a = (d - FALL) / BR; if (a < H45) return [y1 - BR * (Math.cos(H45 - a) - c), z1 + BR * (c - Math.sin(H45 - a)), H45 - a]; return [y1 - BR * (1 - c), z1 + BR * c + (d - FALL - BR * H45), 0]; };
  const at = (d, x = 0, up = 0) => { const [y, z, f] = run(d); return on(mat4(0, y, z, f - Math.PI / 2), x, 0, up); }, half = (d) => 0.106 - 0.03 * ss(-0.05, 0.47, d);
  const ED = 0.0135, cup = 0.462, bin = 0.562, round = (d, c, r) => Math.sqrt(Math.max(0, r * r - (d - c) ** 2)), inner = (d) => (d < cup ? half(d) - ED : d < cup + 0.056 ? round(d, cup, 0.0585) * (half(d) - ED) / 0.0585 : Math.max(0.002, round(d, bin, 0.0405)));
  const RW = [[-0.012, 0], [0.004, 0], [0.0075, 0.0022], [0.0135, 0.0022], [0.0215, 0.0085], [0.1135, 0.0085], [0.121, 0.0022], [0.24, 0.0022], [0.3465, 0.0022], [0.349, 0.034], [0.39, 0.034], [0.43, 0.034], [cup, 0.034], [0.48, 0.034], [0.495, 0.034], [0.506, 0.034], [0.5145, 0.034], [0.518, 0.006], [0.52, 0], [0.5212, 0], [0.5222, 0.02], [0.526, 0.034], [0.54, 0.034], [bin, 0.034], [0.584, 0.034], [0.598, 0.034], [0.6018, 0.02], [0.603, 0], [0.8, 0], [1.2, 0]];
  { const v = new THREE.Vector3(); m.loft(RW.map(([d, q]) => { const M = at(d), h = half(d), e = Math.max(d > 0.603 ? 0.0001 : 0.0015, Math.min(h - ED, inner(d))), k = d > 0.02 && d < 0.118 ? 0.0075 : d > 0.603 ? 0 : 0.0012, b = q > 0.0001 ? 1 : 0, deep = 0.05 + 0.16 * ss(0.36, 0.46, d);
      return [[-h * 0.62, -deep], [-h * 0.97, -deep * 0.72], [-h - 0.001, -0.02], [-h, -0.006], [-h + 0.0035, -0.0008], [-h + 0.0075, 0.0004], [-e - 0.0014, 0.0004], [-e, -0.0008 * b], [-e + k * b, -q], [0, -q], [e - k * b, -q], [e, -0.0008 * b], [e + 0.0014, 0.0004], [h - 0.0075, 0.0004], [h - 0.0035, -0.0008], [h, -0.006], [h + 0.001, -0.02], [h * 0.97, -deep * 0.72], [h * 0.62, -deep]].map(([x, z]) => v.set(x, 0, z).applyMatrix4(M).toArray()); }), (i) => (i > 6 && i < 11 ? DARK : CARBON), { hard: 34 });
    m.face(on(at(-0.012), 0, 0, 0, -Math.PI / 2), [[-0.105, 0], [0.105, 0], [0.105, 0.045], [-0.105, 0.045]], CARBON); }
  // the touch screen, sunk in its bevel
  display(m, scr, at(0.0675, 0, -0.0028), 0.153);
  // two knobs, a small button between them, two wedges
  const HUB = -0.0022;
  for (const s of [-1, 1]) { const M = at(0.1455, s * 0.0545, HUB), r = 0.0192; m.turn(M, [[r * 1.12, 0, GLOSS], [r * 1.12, 0.0016, GLOSS], [r * 1.0, 0.0024, GLOSS], [r * 0.985, 0.0115, DARK], [r * 0.95, 0.0136, DARK], [r * 0.86, 0.0142, DARK], [0.0001, 0.0132, DARK]], DARK, { seg: 20 });
    m.plate(on(at(0.1355, s * 0.0265, HUB), 0, 0, 0.0008), s > 0 ? [[-0.0075, 0.0035], [0.0015, -0.0045], [0.0065, 0.0035]].reverse() : [[-0.0065, 0.0035], [-0.0015, -0.0045], [0.0075, 0.0035]], 0.0008, GLOSS, { bevel: 0.0003 }); }
  { const M = at(0.143, 0, HUB), r = 0.0138; m.turn(M, [[r * 1.1, 0, GLOSS], [r * 1.1, 0.002, GLOSS], [r, 0.0026, DARK], [r * 0.97, 0.0062, DARK], [r * 0.9, 0.0072, DARK], [0.0001, 0.0072, DARK]], DARK, { seg: 18 }); for (const k of [-1, 0, 1]) m.face(on(M, 0, k * 0.0045, 0.0075), rrect(k ? 0.011 : 0.0145, 0.0015, 0.0006, 1), KNOB); }
  // the great dial: ten keys in a ring, their gaps lit from below, a dome in the middle and a round button in that
  { const M = at(0.2425, 0, HUB), RO = 0.0655, k0 = 0.0355, k1 = 0.0605; m.contact(M, disc(RO * 1.04, 28), DARK, 0.007, 0.75);
    m.turn(M, [[RO * 1.045, 0, GLOSS], [RO * 1.045, 0.0026, GLOSS], [RO * 1.02, 0.004, GLOSS], [RO * 0.96, 0.0042, GLOSS], [RO * 0.937, 0.0016, GLOSS]], GLOSS, { seg: 38 }); m.turn(M, [[RO * 0.945, 0.0017], [k0 * 0.97, 0.0017]], LED, { seg: 30 });
    const line = (r0, r1, a0, a1, n) => [...lin(a0, a1, n).map((a) => [Math.sin(a) * r1, Math.cos(a) * r1]), ...lin(a1, a0, n).map((a) => [Math.sin(a) * r0, Math.cos(a) * r0])].reverse(), STEP = Math.PI / 5;
    // small white signs, all from strokes: [x, y, long, thick, turn]. Lamps, windows, doors, a key: what such keys do
    const SIGN = [[[-0.0022, 0, 0.005, 0.0046, 0], [0.0032, 0.0018, 0.0034, 0.0008, 0], [0.0032, 0, 0.0034, 0.0008, 0], [0.0032, -0.0018, 0.0034, 0.0008, 0]], [[0, 0.002, 0.007, 0.0009, 0.5], [0, -0.001, 0.007, 0.0009, 0.5]], [[0, 0.0022, 0.0075, 0.001, 0], [-0.0034, -0.0004, 0.001, 0.005, 0], [0.0034, -0.0004, 0.001, 0.005, 0], [0, -0.0026, 0.0075, 0.001, 0]], [[0, 0.0022, 0.0075, 0.001, 0], [-0.0034, 0, 0.001, 0.005, 0], [0.0034, 0, 0.001, 0.005, 0], [0, -0.001, 0.0045, 0.001, 0.8]], [[-0.003, 0, 0.0036, 0.0036, 0.785], [0.0018, 0, 0.0062, 0.0011, 0], [0.004, -0.0013, 0.0011, 0.0024, 0]], [[0, -0.001, 0.0062, 0.0042, 0], [-0.0018, 0.002, 0.0009, 0.003, 0], [0.0018, 0.002, 0.0009, 0.003, 0], [0, 0.0034, 0.0044, 0.0009, 0]]], WHICH = [0, 1, 2, 3, 4, 5, 3, 2, 3, 0];
    for (let k = 0; k < 10; k++) { const a = k * STEP, g = 0.0009; m.plate(on(M, 0, 0, 0.0036), line(k0, k1, a - STEP / 2 + g / 0.048, a + STEP / 2 - g / 0.048, 5), 0.0018, DARK, { bevel: 0.0005 }); const q = 0.0482, C = on(M, Math.sin(a) * q, Math.cos(a) * q, 0.0039); for (const [x, y, l, t, r] of SIGN[WHICH[k]]) m.face(on(C, x, y, 0, 0, 0, r), rrect(l, t, 0, 0), KNOB); }
    m.turn(M, [[k0 * 0.965, 0.0016, DARK], [k0 * 0.94, 0.005, DARK], [k0 * 0.62, 0.0082, DARK], [k0 * 0.44, 0.0086, DARK], [k0 * 0.425, 0.0078, LED], [k0 * 0.385, 0.0078, LED], [k0 * 0.375, 0.0086, DARK], [k0 * 0.33, 0.0094, DARK], [0.0001, 0.0094, DARK]], DARK, { seg: 28 }); for (const [y, l] of [[0.0034, 0.0125], [0, 0.0125], [-0.0034, 0.0125]]) m.face(on(M, 0, y, 0.0098), rrect(l, 0.0019, 0, 0), HOT); }
  // the hazard button on the lip of the tray
  { const M = at(0.3305, 0, HUB); m.turn(M, [[0.0125, 0, GLOSS], [0.0125, 0.0022, GLOSS], [0.0112, 0.003, GLOSS], [0.0105, 0.0042, DARK], [0.0096, 0.005, DARK], [0.0001, 0.005, DARK]], DARK, { seg: 18 }); for (let k = 0; k < 3; k++) { const a = Math.PI + (k * 2 * Math.PI) / 3; m.face(on(M, Math.sin(a) * 0.0024, Math.cos(a) * 0.0024 - 0.0006, 0.0053, 0, 0, -a), rrect(0.0092, 0.0013, 0, 0), HOT); } }
  // the tray, the ring for a cup, and a second round well with a short post in it
  { const M = at(cup, 0, -0.0338), r = 0.0405; m.turn(M, [[r * 1.06, 0, GLOSS], [r * 1.06, 0.03, GLOSS], [r * 1.02, 0.0332, METAL], [r * 0.955, 0.0326, METAL], [r * 0.94, 0.029, DARK], [r * 0.9, 0.003, RUBBER], [r * 0.6, 0.003, RUBBER], [r * 0.57, 0.004, DARK], [0.0001, 0.004, DARK]], GLOSS, { seg: 26 });
    const N = at(bin, 0, 0); m.turn(N, [[0.0425, 0.0002, GLOSS], [0.0425, 0.002, GLOSS], [0.04, 0.0028, GLOSS], [0.0382, -0.002, GLOSS]], GLOSS, { seg: 30 }); m.turn(on(N, 0, 0, -0.0335), [[0.0125, 0, DARK], [0.0095, 0.007, DARK], [0.0095, 0.024, DARK], [0.0088, 0.0262, METAL], [0.0001, 0.0262, METAL]], DARK, { seg: 14 }); }
  // the handbrake lies along the tunnel on the driver's side
  { const [y] = run(0.8), z0 = run(0.66)[1]; m.plate(mat4(0.034, y + 0.0012, z0 + 0.13, -Math.PI / 2), rrect(0.04, 0.3, 0.018, 2), 0.001, RUBBER, { bevel: 0.0004 }); m.sweep([[0.034, y + 0.036, z0 - 0.002, 0.85], [0.034, y + 0.038, z0 + 0.06, 1.08], [0.034, y + 0.031, z0 + 0.14, 0.98], [0.034, y + 0.012, z0 + 0.21, 0.72], [0.034, y - 0.004, z0 + 0.25, 0.6]], fillet([[-0.016, -0.0125], [0.016, -0.0125], [0.016, 0.0125], [-0.016, 0.0125]], 0.0115, 2), SOFT, { n: 8, cap: 0.004 }); m.turn(mat4(0.034, y + 0.036, z0 - 0.006, 0.02, Math.PI), [[0.0098, 0], [0.0098, 0.0035], [0.0085, 0.005], [0.0001, 0.005]], METAL, { seg: 14 }); }

  // ---- the sides: a door like one soft cushion, swelling low down and sweeping up to the rear, and under it the wide bare sill of the tub
  const belt = by + 0.056, sill = 0.352, zs = [-0.225, -0.19, -0.13, -0.06, 0.02, 0.12, 0.25, 0.42, 0.68, 1.1], ys = [0, 0.006, 0.02, 0.05, 0.085, 0.12, 0.15, 0.18, 0.21, 0.24, 0.27, 0.3, 0.33, 0.35, belt - sill + 0.004];
  const door = (z, v) => { const y = belt - v, yb = mix(0.49, 0.63, ss(0.02, 0.75, z)), q = (y - yb) / (y > yb ? mix(0.085, 0.06, ss(0.1, 0.8, z)) : 0.11), swell = 0.082 * ss(-0.26, 0.14, z) * Math.exp(-q * q); return [0.803 - 0.018 * ss(0, 0.03, v) - 0.012 * ss(0.03, 0.2, v) - swell + 0.02 * ss(0.3, 0.37, v), y, z]; };
  for (const s of [-1, 1]) { const f = (z, v) => { const p = door(z, v); p[0] *= s; return p; }, stick = (z, v, up = 0) => { const p = f(z, v), a = f(z + 0.004, v), b = f(z - 0.004, v), c = f(z, v - 0.004), d = f(z, v + 0.004); vx.set(a[0] - b[0], a[1] - b[1], a[2] - b[2]).normalize().multiplyScalar(s); vs.set(c[0] - d[0], c[1] - d[1], c[2] - d[2]).normalize(); vn.crossVectors(vx, vs).normalize(); vs.crossVectors(vn, vx); return new THREE.Matrix4().makeBasis(vx, vs, vn).setPosition(p[0] + vn.x * up, p[1] + vn.y * up, p[2] + vn.z * up); };
    m.loft(zs.map((z) => ys.map((v) => f(z, v))), SKIN, { hard: 80 }); m.loft([-0.62, -0.4, -0.225, 0.1, 0.5, 1.1].map((z) => [[s * 0.85, belt - 0.03, z], [s * 0.842, belt - 0.004, z], [s * 0.832, belt + 0.002, z], [s * 0.803, belt, z]]), (i) => (i < 2 ? RUBBER : SKIN)); // the ledge under the window
    m.seam(m.trace(f, [[-0.2, 0.017], [0.4, 0.017], [1.05, 0.017]], 14), SKIN, { two: false, w: 0.006 }); m.gap(m.trace(f, [[-0.213, 0.002], [-0.212, 0.1], [-0.205, 0.2], [-0.19, 0.34]], 22), 0.011, { lift: 0.002 }); // the seal between dash and door
    m.sweep([[...f(-0.118, 0.052), 0.75, 0.6], [...f(-0.108, 0.066), 1, 1].map((q, i) => (i ? q : q - s * 0.019)), [...f(-0.098, 0.12), 1.1, 1].map((q, i) => (i ? q : q - s * 0.026)), [...f(-0.086, 0.168), 1, 1].map((q, i) => (i ? q : q - s * 0.018)), [...f(-0.08, 0.183), 0.8, 0.6]], fillet([[-0.0125, -0.0075], [0.0125, -0.0075], [0.0125, 0.0075], [-0.0125, 0.0075]], 0.0065, 1), SOFT, { n: 11, up: [s, 0, 0], cap: 0.002 }); // the strap you pull it shut with
    { const M = stick(0.005, 0.077, 0.001), o = rrect(0.096, 0.042, 0.0205, 4); m.loft([[0, -0.003], [0.0004, 0.0016], [0.002, 0.0028], [0.0046, 0.002], [0.0062, 0.0004]].map(([d, z]) => inset(o, d).map((q) => [q[0], q[1], z])), GLOSS, { loop: true, M }); m.face(M, inset(o, 0.006), RUBBER, { z: 0.0006 }); m.plate(on(M, s * 0.004, 0, 0.0058), rrect(0.062, 0.0165, 0.008, 2), 0.004, METAL, { bevel: 0.0022 }); } // the release, a bar in a black oval
    m.plate(on(stick(0.2, 0.225, 0.004), 0, 0, 0, 0, 0, -s * 0.42), rrect(0.075, 0.0085, 0.004, 1), 0.005, METAL, { bevel: 0.0018 });
    m.loft([-0.88, -0.72, -0.56, -0.4, -0.24, -0.06, 1.1].map((z) => { const k = ss(-0.98, -0.06, z), y = (q) => mix(0.2, sill + q, k), o = 0.13 * (1 - k); return [[s * 0.815, by, z], [s * 0.797, y(0.004), z], [s * mix(0.792, 0.782, k), y(0.006), z], [s * (0.69 + o), y(-0.022), z], [s * (0.665 + o), y(-0.036), z], [s * (0.645 + o), y(-0.062), z], [s * (0.6 + o), 0.199, z]]; }), (i) => (i < 1 ? SOFT : CARBON), { hard: 40 }); // it runs out into the footwell
    // the pillar: thick, dressed in suede, one line from the shoulder over the door
    pillar(m, [[s * (FX + 0.016), by - 0.02, FZ + 0.03, 1.15], [s * mix(FX + 0.008, HX + 0.008, 0.42), mix(by, hy, 0.5) + 0.004, mix(FZ, HZ, 0.47) + 0.012, 1], [s * (HX + 0.016), hy + 0.01, HZ + 0.03, 1.1], [s * (HX + 0.03), hy + 0.026, HZ + 0.25, 1.4]], 0.036, 0.05, LINING, { r: 0.014, n: 10 });
    m.sweep([[s * (HX + 0.02), hy + 0.028, HZ + 0.16, 1], [s * (HX + 0.035), hy + 0.03, HZ + 0.5, 1], [s * (HX + 0.035), hy + 0.01, HZ + 1.1, 1]], rrect(0.044, 0.04, 0.014, 2), LINING, { n: 4, cap: 0 });
    doorMirror(m, mir, s, [0.955, 0.822, -0.74], 0.165, 0.084, [0.8, by + 0.03, -0.56], { ry: 0.3, r: 0.034, arm: CARBON, chord: 0.013, thick: 0.005, deep: 0.085 });
  }

  // ---- overhead: a rail in dark suede that follows the visor, the lifted-out roof behind it quilted in diamonds, a wide oval mirror
  const RX = HX + 0.02, roof = (u, dz) => { const x = u * RX; return [x, hy + 0.02 * (1 - u * u) + 0.02 + 0.03 * ss(0, 0.3, dz) - 0.03 * ss(0.5, 1.3, dz), Math.min(head(x) + dz, 1.2)]; };
  { const us = [-1, -0.93, -0.84, -0.72, -0.56, -0.38, -0.2, 0, 0.2, 0.38, 0.56, 0.72, 0.84, 0.93, 1], rail = [[-0.025, 0.016], [-0.012, 0], [0.01, -0.005], [0.055, -0.005], [0.077, 0.002], [0.082, 0.014]]; m.loft(rail.map(([dz, up]) => us.map((u) => { const p = roof(u, dz); p[1] += up; return p; })), LINING); m.loft([0.08, 0.1, 0.2, 0.4, 0.75, 1.2].map((dz) => us.map((u) => { const p = roof(u, dz); p[1] += 0.004; return p; })), LINING); quilt(m, (u, dz) => { const p = roof(u, dz); p[1] += 0.003; return p; }, [-0.8, 0.8], [0.1, 0.62], 7, 3, LINING, { puff: -0.005, lift: -0.001 }); }
  for (const s of [-1, 1]) { const p = roof(s * 0.52, 0.03), M = mat4(p[0], p[1] - 0.0072, p[2], Math.PI / 2 - 0.02, 0, s * 0.18); m.bezel(M, rrect(0.074, 0.026, 0.006, 1), 0.002, 0.004, GLOSS); m.plate(on(M, 0, 0, -0.001), rrect(0.064, 0.017, 0.004, 1), 0.003, DARK, { bevel: 0.0012 }); } // the catches that hold the roof down
  roomMirror(m, mir, mat4(0.012, hy - 0.042, hz - 0.13, 0.08, 0.44), 0.186, 0.052, [0.008, hy + 0.012, hz - 0.115], { r: 0.0255, d: 0.018, frame: GLOSS, arm: DARK, edge: 0.0045 });

  // ---- shells of open weave: pale sides, a dark quilted middle, and on the cushion a pale pointed panel that runs back between them
  const seat = [[0.36, 0.0, 0.2, 0.035, 0.03], [0.385, 0.09, 0.215, 0.07, 0.04], [0.365, 0.3, 0.225, 0.095, 0.04], [0.385, 0.46, 0.225, 0.11, 0.035], [0.55, 0.57, 0.225, 0.12, 0.03], [0.73, 0.635, 0.23, 0.115, 0.03], [0.87, 0.68, 0.215, 0.07, 0.03], [0.965, 0.705, 0.15, 0.03, 0.03], [1.04, 0.72, 0.11, 0.02, 0.03]];
  const other = chair(m, -X, seat, { n: 14, side: SKIN, mid: SEAT }), mine = chair(m, X, seat, { to: 0.36, n: 8, side: SKIN, mid: SEAT });
  for (const [r, n, end] of [[other, 14, 12.9], [mine, 8, 7.9]]) { const f = skin(r, r.map((_, i) => i)); quilt(m, f, [1.2, end], [5.02, 8.98], n > 9 ? 11 : 4, 4, SEAT, { puff: 0.006, lift: 0.002 });
    if (n > 9) { const strap = m.trace(f, [[11.1, 5.3], [9.8, 5.6], [8.2, 6.5], [6.9, 7.9], [6, 9.3], [5.6, 10.1]], 12); m.band(strap, 0.046, SOFT, { lift: 0.0085 }); m.plate(mat4(-X + 0.215, 0.43, 0.36, -0.9, 0.2, 0.3), rrect(0.03, 0.06, 0.007, 3), 0.018, DARK, { bevel: 0.002 }); m.plate(mat4(-X + 0.215, 0.4315, 0.3575, -0.9, 0.2, 0.3), rrect(0.018, 0.02, 0.003, 2), 0.004, ACCENT, { bevel: 0.001 }); }
    const tip = n > 9 ? 4.8 : 5.4, top = (t, u) => { const k = 2.05 * clamp(1 - (t / tip) ** 1.5, 0, 1) ** 0.85, e = 1 - u * u, c = f(t, 7 + u * k); return [c[0], c[1] + 0.012 * Math.sqrt(Math.max(0, e)) * ss(tip, tip - 1.4, t) + 0.0045, c[2]]; }, T = [0.004, 0.08, 0.17, 0.28, 0.4, 0.54, 0.67, 0.78, 0.87, 0.94, 0.975, 0.998].map((t) => t * tip), U = [-1, -0.94, -0.8, -0.5, 0, 0.5, 0.8, 0.94, 1]; m.loft(T.map((t) => U.map((u) => top(t, u))), SKIN, { hard: 80 });
    for (const s of [-1, 1]) m.seam(m.trace(top, [[0.1, 0.95 * s], [tip * 0.46, 0.95 * s], [tip * 0.85, 0.93 * s], [tip * 0.96, 0.9 * s]], 11), SKIN, { two: false, w: 0.006 }); }

  // ---- the floor: dark carpet, mats with a pale cord round them, two drilled plates of aluminium for your feet
  m.surf((x, z) => [x, 0.2, z], lin(-0.7, 0.7, 5), lin(-0.9, 1.2, 5), CARPET); m.surf((x, y) => [x, y, -0.8 - 0.1 * (0.6 - y)], lin(-0.84, 0.84, 5), [0.2, 0.42, 0.72], SOFT);
  for (const s of [-1, 1]) { const o = fillet([[0.12, -0.05], [0.12, -0.52], [0.2, -0.66], [0.52, -0.66], [0.56, -0.5], [0.56, -0.05]], 0.05, 3), q = o.map(([x, z]) => ({ p: [s * x, 0.209, z], n: [0, 1, 0] })); m.plate(mat4(0, 0.208, 0, -Math.PI / 2), (s > 0 ? o : o.map(([x, z]) => [-x, z]).reverse()).map(([x, z]) => [x, -z]).reverse(), 0.006, CARPET, { bevel: 0.001 }); m.piping([...q, q[0]], 0.0032, A, 3); }
  for (const [dx, W, H, y] of [[-0.062, 0.062, 0.12, 0.33], [0.064, 0.056, 0.15, 0.315]]) { const M = mat4(X + dx, y, -0.44, -0.35), holes = []; for (let j = 0; j < 4; j++) for (const k of [-1, 1]) holes.push(disc(0.0058, 6).map(([a, b]) => [a + k * W * 0.23, b + (j - 1.5) * H * 0.21])); m.plate(M, rrect(W, H, 0.02, 3), 0.006, METAL, { bevel: 0.0014, holes }); m.sweep([[X + dx, y + 0.02, -0.45, 1], [X + dx, y + 0.17, -0.53, 1]], rrect(0.014, 0.009, 0.002, 2), DARK, { n: 2, up: [1, 0, 0], cap: 0 }); }
  legs(m, X, -0.05, { apart: 0.15 });
  cluster(m, scr, D);
  const wrists = wheel(w, D), elbows = [1, -1].map((s) => new THREE.Vector3(X + s * 0.27, 0.6, 0.32));
  // ---- the visor: one bowed pane from pillar to pillar, and the side glass that carries on from it
  const slope = Math.hypot(hy - by, hz - bz), reach = Math.min(0.62, slope * 0.7);
  const front = pane((a, v) => { const u = a * 2 - 1, x0 = u * FX, x1 = u * HX, o = 0.02 * Math.sin(Math.PI * v); return [mix(x0, x1, v) * (1 + o * 0.6), mix(by + 0.03, hy + 0.028, v) + o, mix(foot(x0), head(x1), v) - o * (1 - u * u)]; }, (a, v) => [(a * 2 - 1) * mix(FX, HX, v) * (1 + 0.25 * (a * 2 - 1) ** 2), v * slope], 33, 7);
  const window_ = pane((u, v) => [mix(FX, HX + 0.01, v), mix(belt - 0.004, hy + 0.03, v), mix(FZ, HZ, v) + u * mix(1.45, 0.9, v)], (u, v) => [v * 0.4, u * 1.4]);
  m.bake(); w.bake({ cell: 0.0065, reach: 6, strength: 0.7 });
  return { shell: m.build(), wheel: w.build(), screens: panelGeo(scr), mirrors: panelGeo(mir), wrists, elbows, glass: [front, window_], slope, wipers: [new THREE.Vector4(0.6, 0.02, reach, 0.12), new THREE.Vector4(-0.02, 0.02, reach * 0.94, 0.12)], dash: [X, 0.75, -0.19], arm: 0.045 };
}

export default {
  look: (p) => ({
    dash: '#e6f1ff', mood: ['#d8ebff', 0.5, 0.6, -0.3], thread: '#8f959c',
    slots: { [S.GLOVE]: ['#3b4048', 0.24, 0.66, FEEL.LEATHER], [SOFT]: ['#202024', 0.22, 0.72, FEEL.LEATHER], [SUEDE]: ['#2f2f34', 0.1, 0.95, FEEL.SUEDE], [SKIN]: ['#c2bdb8', 0.22, 0.6, FEEL.LEATHER], [SEAT]: ['#232326', 0.14, 0.9, FEEL.SUEDE], [A]: ['#e2d8cc', 0.24, 0.52, FEEL.PLAIN], [B]: ['#1a1b1d', 0.4, 0.6, FEEL.PERF],
      [METAL]: ['#a3a8ae', 0.95, 0.27, FEEL.BRUSHED], [GLOSS]: ['#101113', 0.55, 0.12, FEEL.PLAIN], [DARK]: ['#292b2e', 0.45, 0.42, FEEL.PLAIN], [CARBON]: ['#1e2125', 0.5, 0.21, FEEL.WEAVE], [CARPET]: ['#1a1a1d', 0.05, 1, FEEL.CARPET], [LINING]: ['#1f1f23', 0.08, 1, FEEL.SUEDE], [ACCENT]: ['#c0692f', 0.4, 0.4, FEEL.PLAIN], [LED]: [LAMP, 0, 1, 0, 0.62] },
  }), build, face,
};
