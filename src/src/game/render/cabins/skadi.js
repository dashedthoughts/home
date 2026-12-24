// SKADI V8, the northern hypercar. You sit in a bare carbon tub under one bowed visor of glass: the pillars stand far out and far back, and the dash is
// a crescent that runs in the same curve from sill to sill. Pale quilted leather, open weave, aluminium worked like a watch. One round instrument
// stands on a stalk inside the wheel: its ring turns with your hands, its face stays level. The light is cool and white, and there is little of it.
import { THREE, Parts, S, FEEL, area, mat4, on, lin, ss, mix, clamp, fillet, rrect, inset, disc, panel, panels, panelGeo, pane, skin, spline } from './kit.js';
import { chair, roomMirror, doorMirror, pillar, legs, pedals, rim } from './fittings.js';
import { hands } from './hands.js';
import { SAY } from './dials.js';

const { SOFT, SUEDE, GLOSS, METAL, CARBON, STITCH, LED, KNOB, LINING, RUBBER, SKIN, SEAT, CARPET, ACCENT, DARK, A, B } = S; // A = pale leather on the rim, B = knurled aluminium
const X = 0.36, RING = [0, 0, 256, 256], SONG = [256, 0, 256, 256], KEYS = 514, pw = (x, k) => Math.abs(x) ** k;
const POD = [0, 0.106, 0.004], PR = 0.0575; // the instrument in the wheel's own space, and the radius of its glass

/** quilted leather laid on a skin f(a, b): na x nb diamonds. Each one is a small cushion: its middle stands up, its light turns away to the seam */
function quilt(m, f, [a0, a1], [b0, b1], na, nb, slot, { puff = 0.004, lean = 0.62, lift = 0.0012 } = {}) {
  const u = new THREE.Vector3(), v = new THREE.Vector3(), N = new THREE.Vector3(), E = new THREE.Vector3(), da = (a1 - a0) / na / 2, db = (b1 - b0) / nb / 2, st0 = m.c, sub = (o, p, q) => o.set(p[0] - q[0], p[1] - q[1], p[2] - q[2]);
  for (let j = 0; j <= nb * 2; j++) for (let i = 0; i <= na * 2; i++) { if ((i + j) % 2) continue; const a = a0 + i * da, b = b0 + j * db, c = f(a, b), e = 0.05;
    sub(u, f(a + da * e, b), f(a - da * e, b)); sub(v, f(a, b + db * e), f(a, b - db * e)); N.crossVectors(u, v).normalize(); E.copy(m.eye); if (E.sub(v.set(...c)).dot(N) < 0) N.negate(); const n = N.toArray(), st = m.c, up = (p, h) => p.map((q, k) => q + n[k] * h);
    m.put(up(c, puff), n, slot, [0, 0, 0]); for (const [x, y] of [[-1, 0], [0, -1], [1, 0], [0, 1]]) { const p = f(clamp(a + x * da, a0, a1), clamp(b + y * db, b0, b1)); sub(u, p, c); const l = u.length(); if (l > 1e-7) u.multiplyScalar(lean / l); m.put(up(p, lift), u.add(N).normalize().toArray(), slot, [0.62, 0, 0]); }
    for (let k = 0; k < 4; k++) m.i.push(st, st + 1 + k, st + 1 + ((k + 1) % 4)); }
  m.keep = (m.keep || []).concat([[st0, m.c]]); return m;
}
/** a ring like the crown of a watch: a polished foot, a knurled flank, a polished edge. cap = what lies in it */
const crown = (m, M, r, h, cap = CARBON, seg = 26, dish = 0.0016) => m.turn(M, [[r * 1.1, 0, METAL], [r * 1.1, 0.0014, METAL], [r * 1.02, 0.0022, METAL], [r, 0.003, METAL], [r, h - 0.0024, B], [r * 0.985, h - 0.0016, METAL], [r * 0.93, h, METAL], [r * 0.82, h, METAL], [r * 0.79, h - dish, METAL], [0.0001, h - dish, cap]], METAL, { seg });

function build(D) {
  const m = new Parts(D.eye), w = new Parts([0, 0.34, 0.5]), scr = panels(), mir = panels(), [by, bz] = D.base, [hy, hz] = D.head;

  // ---- the curve everything follows: where the glass stands, where the dash ends, where the roof begins
  const FX = 0.79, HX = D.wt + 0.03, FZ = -0.43, HZ = hz + 0.31, foot = (x) => bz + (FZ - bz) * pw(clamp(x / FX, -1, 1), 2.9), head = (x) => hz + (HZ - hz) * pw(clamp(x / HX, -1, 1), 2.5);
  const lip = (x) => -0.575 + 0.3 * pw(x / 0.8, 2.6), crest = (x) => 0.71 + 0.028 * pw(x / 0.8, 3);

  // ---- the dash: a crescent wing of bare weave, a leather nose, a dark slot, and quilted leather that falls away under it
  const xs = [-0.8, -0.76, -0.7, -0.62, -0.53, -0.43, -0.32, -0.2, -0.08, 0.08, 0.2, 0.32, 0.43, 0.53, 0.62, 0.7, 0.76, 0.8];
  const sect = (x) => { const c = crest(x), l = lip(x), g = Math.min(foot(x) - 0.03, l - 0.09); return fillet([[c - 0.012, g, 0], [c + 0.004, mix(g, l, 0.5), 0.06], [c, l - 0.036, 0.002], [c - 0.0015, l - 0.0335, 0], [c - 0.003, l - 0.031, 0.002], [c - 0.004, l - 0.006, 0.014], [c - 0.04, l, 0.014], [c - 0.047, l - 0.03, 0.006], [c - 0.053, l - 0.12, 0]], 0.01, 3, false).map(([y, z]) => [x, y, z]); };
  const rows = xs.map(sect), mid = sect(0), N = mid.length, dash = skin(rows, xs), sAt = (y, z) => { let b = 0, bd = 9; for (let i = 0; i < N - 1; i++) for (let f = 0; f < 1; f += 0.1) { const d = Math.hypot(mix(mid[i][1], mid[i + 1][1], f) - y, mix(mid[i][2], mid[i + 1][2], f) - z); if (d < bd) { bd = d; b = i + f; } } return b; };
  m.loft(rows, (i) => { const z = (mid[i][2] + mid[i + 1][2]) / 2, y = (mid[i][1] + mid[i + 1][1]) / 2; return y < crest(0) - 0.044 ? RUBBER : z < lip(0) - 0.0352 ? CARBON : z < lip(0) - 0.0308 && y > crest(0) - 0.01 ? METAL : SKIN; });
  m.seam(m.trace(dash, lin(-0.78, 0.78, 9).map((x) => [x, sAt(crest(0) - 0.004, lip(0) - 0.02)]), 44), SKIN, { two: false, w: 0.007 });
  // out of the car: the shoulders of the tub in front of the glass, so that the visor stands on something
  for (const s of [-1, 1]) m.loft([-1.04, -0.9, -0.76, -0.62, -0.5, -0.4].map((z) => { let x = 0; while (x < FX && foot(x) < z + 0.02) x += 0.005; return [[s * (x - 0.02), by + 0.012, z], [s * mix(x, 0.86, 0.5), by + 0.013, z], [s * 0.86, by + 0.004, z], [s * 0.93, by - 0.05, z]]; }), CARBON);
  m.gap(m.trace((x, k) => [x, crest(x) - 0.004 + 0.004 * k, foot(x) + 0.075], [[-0.55, 0], [0, 0], [0.55, 0]], 22), 0.01, { lift: 0.0035 }); // where the glass breathes
  const belly = (x, t) => { const l = lip(x); return [x, mix(crest(x) - 0.052, 0.3, t), l - 0.112 + 0.092 * Math.sin(Math.PI * Math.min(1, t * 0.86 + 0.02)) - 0.03 * t]; };
  m.loft(xs.map((x) => lin(0, 1, 9).map((t) => belly(x, t))), SKIN); for (const [a, b, n] of [[-0.78, -0.09, 11], [0.09, 0.78, 11]]) quilt(m, belly, [a, b], [0.08, 0.7], n, 4, SKIN);
  m.light(m.trace((x, k) => { const q = belly(x, 0.035); return [x, q[1], q[2] + 0.002 * k]; }, lin(-0.78, 0.78, 9).map((x) => [x, 0]), 40), 0.0024); // one cool line in the slot
  const port = (M, r) => { m.turn(M, [[r * 0.72, -0.024, RUBBER], [r * 0.78, -0.002, RUBBER], [r * 0.8, 0.007, METAL], [r * 0.87, 0.009, METAL], [r * 0.96, 0.0075, METAL], [r, 0.005, METAL], [r, -0.006, B], [r * 0.9, -0.02, METAL]].reverse().map((q) => q), METAL, { seg: 26 }); m.face(on(M, 0, 0, -0.016), disc(r * 0.78, 18), RUBBER);
    for (const k of [-1, 0, 1]) m.plate(on(M, k * r * 0.4, 0, 0.004, 0, 0.35), rrect(0.0022, r * (k ? 1.28 : 1.52), 0.0008, 1), 0.012, METAL, { bevel: 0.0005 }); m.turn(on(M, 0, 0, 0.0052), [[r * 0.17, -0.003], [r * 0.17, 0.001], [r * 0.12, 0.002], [0.0001, 0.002]], METAL, { seg: 12 }); }; // air: an aluminium eye with three blades
  for (const x of [-0.6, 0.655]) { const q = belly(x, 0.2); port(mat4(x, q[1] + 0.012, q[2] + 0.018, -0.1, x > 0 ? -0.5 : 0.55), 0.036); }

  // ---- the middle: a bracelet of aluminium links that hangs from the dash and lies down along the tunnel. The head of the watch is the second dial
  const path = spline([[0.668, -0.468], [0.628, -0.43], [0.59, -0.375], [0.566, -0.305], [0.553, -0.225], [0.545, -0.13], [0.538, -0.02], [0.53, 0.1]]), half = (t) => 0.05 - 0.006 * ss(0, 0.35, t) - 0.004 * ss(0.4, 1, t);
  const at = (t, x = 0, up = 0) => { const p = path(t), a = path(Math.max(0, t - 0.01)), b = path(Math.min(1, t + 0.01)), dy = a[0] - b[0], dz = a[1] - b[1], r = Math.atan2(-dz, dy); return on(mat4(0, p[0], p[1], -r), x, 0, up); }; // its y runs up the bracelet, its z stands out of it
  const len = (a, b) => Math.hypot(path(a)[0] - path(b)[0], path(a)[1] - path(b)[1]);
  { const T = lin(0, 1, 15), prof = (t) => { const h = half(t); return [[-h - 0.05, -0.28], [-h - 0.042, -0.05], [-h - 0.02, -0.012], [-h - 0.006, -0.0075], [h + 0.006, -0.0075], [h + 0.02, -0.012], [h + 0.042, -0.05], [h + 0.05, -0.28]]; };
    const row = (t) => { const M = at(t), v = new THREE.Vector3(), up = path(t); return prof(t).map(([x, d]) => (d > -0.02 ? v.set(x, 0, d).applyMatrix4(M).toArray() : [x, up[0] + d, up[1] + (d < -0.1 ? -0.02 : 0)])); }; m.loft([...T.map(row), ...[0.24, 0.45, 0.8].map((z) => prof(1).map(([x, d]) => [x, 0.53 + d, z]))], CARBON, { hard: 30 }); }
  const link = (t0, t1, k = 1) => { const t = (t0 + t1) / 2, h = half(t) * k; m.plate(at(t), fillet([[-h, -len(t0, t) + 0.0011], [h, -len(t0, t) + 0.0011], [h, len(t, t1) - 0.0011], [-h, len(t, t1) - 0.0011]], 0.0035, 2), 0.0075, METAL, { bevel: 0.0022 }); return at(t, 0, 0.0002); };
  const cuts = [0.115, 0.19, 0.255, 0.42, 0.535, 0.63, 0.68, 0.73, 0.78, 0.83, 0.88, 0.93, 0.98], links = cuts.slice(1).map((c, i) => link(cuts[i], c));
  [-1, 0, 1].forEach((k) => { const M = on(links[1], k * 0.0285, 0, 0); m.key(M, 0.025, 0.0155, { slot: GLOSS, out: 0.0032, r: 0.0035 }); panel(scr, on(M, 0, 0, 0.0034), 0.017, 0.0125, area(KEYS + 2 + (k + 1) * 50, 2, 46, 44)); });
  { const M = links[2]; m.contact(M, disc(0.03, 20), METAL, 0.008, 0.7); crown(m, M, 0.027, 0.0125, CARBON, 34, 0.004); m.turn(on(M, 0, 0, 0.0085), [[0.0155, 0], [0.0155, 0.0032], [0.0145, 0.0042], [0.0118, 0.0042], [0.0112, 0.0034]], METAL, { seg: 24 }); m.turn(on(M, 0, 0, 0.0085), [[0.0112, 0.0034], [0.0106, 0.0044], [0.0001, 0.0052]], ACCENT, { seg: 20 }); m.plate(on(M, 0, 0.0006, 0.0138), rrect(0.0015, 0.0075, 0.0007, 2), 0.0004, KNOB, { bevel: 0.0002 });
    for (let k = 0; k < 12; k++) { const a = (k / 12) * Math.PI * 2; m.plate(on(M, Math.sin(a) * 0.0185, Math.cos(a) * 0.0185, 0.0088, 0, 0, -a), rrect(0.0009, 0.0028, 0.0003, 1), 0.0004, k ? METAL : KNOB, { bevel: 0.0001 }); } } // start, in a ring with twelve marks
  for (const s of [-1, 1]) { const M = on(links[3], s * 0.0215, 0, 0); m.contact(M, disc(0.0165, 14), METAL, 0.006, 0.6); crown(m, M, 0.0145, 0.0155, DARK, 24); m.plate(on(M, s * 0.0038, 0.006, 0.0142), rrect(0.0011, 0.0055, 0.0004, 1), 0.0005, KNOB, { bevel: 0.0001 }); }
  for (const s of [-1, 0, 1]) m.toggle(on(links[4], s * 0.022, 0, 0), 0.019, { up: s === 1 ? -1 : 1, nut: METAL });
  // the head: a second round glass, turned your way
  const C = mat4(0, 0.69, -0.404, -0.31, 0.45), cr = 0.066, round = (M, r, dial, seg = 40) => { m.turn(M, [[r * 0.5, -0.03, DARK], [r * 0.82, -0.026, DARK], [r * 1.03, -0.014, METAL], [r * 1.085, -0.011, METAL], [r * 1.085, -0.002, B], [r * 1.07, 0.0002, METAL], [r * 1.035, 0.0022, METAL], [r * 1.012, 0.0018, METAL], [r, -0.0008, METAL], [r * 0.99, -0.0008, GLOSS]], METAL, { seg }); panel(scr, M, r * 2, r * 2, area(...dial), 0, r * 0.9999); };
  scr.disc = (M, r, uv) => { const st = scr.p.length / 3, v = new THREE.Vector3(), n = 40, put = (x, y) => { v.set(x * r, y * r, 0).applyMatrix4(M); scr.p.push(v.x, v.y, v.z); scr.u.push(mix(uv[0], uv[2], x / 2 + 0.5), mix(uv[1], uv[3], y / 2 + 0.5)); }; put(0, 0); for (let i = 0; i < n; i++) put(Math.cos((i / n) * Math.PI * 2), Math.sin((i / n) * Math.PI * 2)); for (let i = 0; i < n; i++) scr.i.push(st, st + 1 + i, st + 1 + ((i + 1) % n)); return [st, st + n + 1]; };
  void round; m.turn(C, [[cr * 0.45, -0.034, DARK], [cr * 0.8, -0.028, DARK], [cr * 1.0, -0.016, DARK], [cr * 1.075, -0.0125, METAL], [cr * 1.09, -0.011, METAL], [cr * 1.09, -0.002, B], [cr * 1.075, 0.0004, METAL], [cr * 1.03, 0.0026, METAL], [cr * 1.012, 0.002, METAL], [cr * 1.0, -0.0004, METAL]], METAL, { seg: 44 }); scr.disc(C, cr * 1.002, area(...SONG));
  m.sweep([[0, 0.672, -0.434, 1], [0, 0.65, -0.45, 1.1]], rrect(0.03, 0.03, 0.008, 2), METAL, { n: 2, up: [1, 0, 0], cap: 0 });
  // the pad between the seats
  { const pad = (x, z) => [x, 0.548 + 0.014 * (1 - (x / 0.066) ** 2) - 0.02 * ss(0.17, 0.13, z), z]; m.loft([0.125, 0.13, 0.15, 0.3, 0.8].map((z, j) => [[-0.069, 0.505], [-0.068, 0.54 - (j < 1) * 0.02], [-0.056, 0.55 - (j < 1) * 0.02], [0.056, 0.55 - (j < 1) * 0.02], [0.068, 0.54 - (j < 1) * 0.02], [0.069, 0.505]].map(([x, y]) => [x, y, z])), SKIN, { hard: 70 }); quilt(m, pad, [-0.058, 0.058], [0.14, 0.78], 2, 11, SKIN, { puff: 0.003 }); }

  // ---- the column: a slim arm of aluminium that comes out of the dark
  m.sweep([[X, 0.63, -0.5, 1.2], [X, 0.633, -0.36, 1], [X, 0.65, -0.2, 0.9]], fillet([[-0.026, -0.024], [0.026, -0.024], [0.02, 0.02], [-0.02, 0.02]], 0.01, 3), CARBON, { n: 5 }); m.turn(mat4(X, 0.648, -0.215, -0.42 + 0), [[0.03, -0.012], [0.032, -0.008, B], [0.032, 0.004, B], [0.029, 0.007], [0.02, 0.008]], METAL, { seg: 24 });

  // ---- the sides: the tub itself, a high sill of open weave you rest your arm on, and a slim quilted door above it
  const belt = by + 0.056, door = [[0.815, belt - 0.008], [0.808, belt, 0.004], [0.768, belt - 0.001, 0.008], [0.756, belt - 0.02, 0.008], [0.763, belt - 0.034, 0.004], [0.782, belt - 0.042, 0.004], [0.778, 0.6, 0.02], [0.772, 0.553, 0.012], [0.762, 0.548, 0.004], [0.668, 0.54, 0.018], [0.645, 0.505, 0.02], [0.655, 0.32, 0.03], [0.665, 0.2]], dn = fillet(door, 0.01, 2, false), nD = dn.length;
  const zs = [-0.62, -0.5, -0.4, -0.3, -0.15, 0.1, 0.5, 1.1], what = (i) => { const y = (dn[i][1] + dn[i + 1][1]) / 2; return y > belt - 0.03 ? SUEDE : y > belt - 0.041 ? RUBBER : y > 0.5505 ? SKIN : CARBON; };
  for (const s of [-1, 1]) {
    m.loft(zs.map((z) => dn.map(([x, y]) => [s * x, y, z])), what); const flank = (z, y) => { let i = 1; while (i < nD - 2 && dn[i + 1][1] > y) i++; const e = (dn[i][1] - y) / (dn[i][1] - dn[i + 1][1] || 1); return [s * mix(dn[i][0], dn[i + 1][0], clamp(e, 0, 1)), y, z]; };
    quilt(m, flank, [-0.42, 0.95], [0.562, belt - 0.05], 19, 2, SKIN); m.light(m.trace((z, k) => [s * (0.7795 + 0.001 * k), belt - 0.043 - 0.002 * k, z], [[-0.45, 0], [1, 0]], 12), 0.0022);
    m.piping(m.trace((z, k) => [s * (0.7685 + 0.001 * k), 0.5515 + 0.001 * k, z], [[-0.45, 0], [1, 0]], 8), 0.0022, METAL, 6); // a thin rail where the door meets the tub
    { const M = mat4(s * 0.777, 0.622, -0.2, 0, -s * Math.PI / 2); m.contact(M, disc(0.036, 20), SKIN, 0.012, 0.7); crown(m, M, 0.031, 0.016, CARBON, 30, 0.003); m.plate(on(M, 0, 0, 0.018), rrect(0.05, 0.007, 0.003, 3), 0.005, METAL, { bevel: 0.0012 }); } // you turn this to open the door
    for (const k of [0, 1, 2]) m.bolt(mat4(s * 0.71, 0.5442, -0.3 + k * 0.32, -Math.PI / 2, 0, 0), 0.0042, METAL); // the tub is bolted, and shows it
    // the pillar: a dark blade far out, one line from the shoulder over the door
    pillar(m, [[s * (FX + 0.012), by - 0.02, FZ + 0.02, 1.2], [s * mix(FX, HX, 0.42), mix(by, hy, 0.5) + 0.006, mix(FZ, HZ, 0.47), 1], [s * (HX + 0.008), hy + 0.012, HZ + 0.02, 1.1], [s * (HX + 0.025), hy + 0.03, HZ + 0.24, 1.4]], 0.019, 0.04, CARBON, { r: 0.005, n: 14 });
    m.sweep([[s * (HX + 0.02), hy + 0.028, HZ + 0.16, 1], [s * (HX + 0.035), hy + 0.03, HZ + 0.5, 1], [s * (HX + 0.035), hy + 0.01, HZ + 1.1, 1]], rrect(0.036, 0.034, 0.01, 3), CARBON, { n: 5 });
    doorMirror(m, mir, s, [0.955, 0.822, -0.74], 0.165, 0.084, [0.8, by + 0.03, -0.56], { ry: 0.3, r: 0.034, arm: CARBON, chord: 0.013, thick: 0.005, deep: 0.085 });
  }

  // ---- overhead: the edge of the roof follows the visor; bare weave, then dark suede; two small white lamps
  const RX = HX + 0.02, roof = (u, dz) => { const x = u * RX; return [x, hy + 0.02 * (1 - u * u) + 0.02 + 0.03 * ss(0, 0.3, dz) - 0.03 * ss(0.5, 1.3, dz), Math.min(head(x) + dz, 1.2)]; };
  { const us = [-1, -0.93, -0.84, -0.72, -0.56, -0.38, -0.2, 0, 0.2, 0.38, 0.56, 0.72, 0.84, 0.93, 1]; m.loft([-0.025, -0.01, 0.012, 0.045].map((dz, j) => us.map((u) => { const p = roof(u, dz); if (!j) p[1] += 0.016; return p; })), CARBON); m.loft([0.045, 0.047, 0.1, 0.2, 0.4, 0.75, 1.2].map((dz, j) => us.map((u) => { const p = roof(u, dz); if (j) p[1] -= 0.003; return p; })), LINING); }
  for (const s of [-1, 1]) { const M = mat4(s * 0.05, roof(0, 0.11)[1] - 0.004, hz + 0.11, Math.PI / 2 - 0.1); m.turn(M, [[0.018, 0], [0.018, 0.003], [0.0165, 0.0045], [0.0125, 0.0035], [0.0001, 0.003, KNOB]], METAL, { seg: 18 }); }
  roomMirror(m, mir, mat4(0.02, hy - 0.038, hz - 0.13, 0.08, 0.44), 0.168, 0.038, [0.012, hy + 0.012, hz - 0.13], { r: 0.0185, d: 0.01, frame: METAL, arm: METAL, edge: 0.0018 });

  // ---- shells of open weave with quilted leather laid in them, floor, bulkhead, legs
  const seat = [[0.36, 0.0, 0.2, 0.035, 0.03], [0.385, 0.09, 0.215, 0.07, 0.04], [0.365, 0.3, 0.225, 0.095, 0.04], [0.385, 0.46, 0.225, 0.11, 0.035], [0.55, 0.57, 0.225, 0.12, 0.03], [0.73, 0.635, 0.23, 0.115, 0.03], [0.87, 0.68, 0.215, 0.07, 0.03], [0.965, 0.705, 0.15, 0.03, 0.03], [1.04, 0.72, 0.11, 0.02, 0.03]];
  const other = chair(m, -X, seat, { n: 18, side: CARBON, sew: false }), mine = chair(m, X, seat, { to: 0.32, n: 7, side: CARBON, sew: false });
  { const pad = (r) => { const f = skin(r, r.map((_, i) => i)); return (t, u) => f(t, u); }; quilt(m, pad(other), [0.6, 16.6], [5.02, 8.98], 13, 4, SKIN, { puff: 0.006, lift: 0.002 }); quilt(m, pad(mine), [0.6, 5.9], [5.02, 8.98], 4, 4, SKIN, { puff: 0.006, lift: 0.002 }); }
  m.surf((x, z) => [x, 0.2, z], lin(-0.7, 0.7, 5), lin(-0.6, 1.2, 5), CARPET); m.surf((x, y) => [x, y, -0.6 - 0.05 * (0.6 - y)], lin(-0.8, 0.8, 5), [0.2, 0.42, 0.64], SOFT); m.plate(mat4(X, 0.206, -0.06, -Math.PI / 2), rrect(0.3, 0.5, 0.02, 2), 0.006, METAL, { bevel: 0.002 });
  legs(m, X, -0.05, { apart: 0.15 }); pedals(m, X, 0.31, -0.42);

  // ---- the wheel. Local: z faces the driver, y is up the wheel. A thin round rim, two slim arms of aluminium, a hub no bigger than a coin
  const R = D.rim, r = 0.0108, sec = fillet([[-r, -0.008], [-r * 0.1, -0.0135], [r, -0.007], [r, 0.006], [r * 0.2, 0.013], [-r * 0.85, 0.009]], 0.007, 2), circ = (a) => [Math.cos(a) * R, Math.sin(a) * R], g0 = -0.42, g1 = 0.8, side = (a) => { const q = Math.atan2(Math.sin(a), Math.abs(Math.cos(a))); return q > g0 && q < g1; };
  rim(w, (a) => [...circ(a), 1 + 0.1 * side(a)], sec, (a) => (side(a) ? A : CARBON), { n: 72 });
  const ring = (a, k) => sec.map(([u, v]) => [Math.cos(a) * (R + u * k), Math.sin(a) * (R + u * k), v * k]), band = (a, b, k, sl) => w.loft([ring(a, 1), ring(a + 0.002, k), ring(b - 0.002, k), ring(b, 1)], sl, { loop: true });
  for (const a of [g0, g1, Math.PI - g0, Math.PI - g1]) band(a - 0.013, a + 0.013, 1.16, METAL); band(Math.PI / 2 - 0.018, Math.PI / 2 + 0.018, 1.06, ACCENT); // metal where leather meets weave, and one mark straight ahead
  for (const f of [0, Math.PI]) w.seam(w.trace((a, k) => { const q = f ? Math.PI - a : a, d = R - r * 1.02 + k * 0.001; return [Math.cos(q) * d, Math.sin(q) * d, 0.0005 + k * 0.004]; }, [[g0 + 0.03, 0], [g1 - 0.03, 0]], 16), A, { two: false, w: 0.006, lift: 0.0009 });
  for (const s of [-1, 1]) { const blade = fillet([[-0.0055, -0.0028], [0.0055, -0.0028], [0.0055, 0.0012], [0.0032, 0.0028], [-0.0032, 0.0028], [-0.0055, 0.0012]], 0.0008, 1), e0 = -0.02, e1 = -0.3, end = (a) => [s * Math.cos(a) * (R - 0.006), Math.sin(a) * (R - 0.006), -0.002];
    w.sweep([[s * 0.018, 0.0, -0.02, 1.5], [s * 0.062, 0.0065, -0.0165, 1.2], [s * 0.118, 0.007, -0.008, 0.95], [...end(e0), 1.15]], blade, METAL, { n: 12, up: [0, 0, 1].map((q) => q), cap: 0.0008 }); // the arm
    w.sweep([[s * 0.074, 0.003, -0.0165, 0.9], [s * 0.112, -0.014, -0.0105, 0.8], [s * 0.143, -0.034, -0.005, 0.85], [...end(e1), 1.1]], blade, METAL, { n: 9, up: [0, 0, 1], cap: 0.0008 }); // it forks towards the rim
    { const M = mat4(s * 0.087, 0.0072, -0.0092, 0, s * -0.14); w.plate(M, rrect(0.034, 0.0165, 0.008, 4), 0.005, GLOSS, { bevel: 0.0012 }); for (const k of [-1, 1]) w.plate(on(M, k * 0.009, 0, 0.0003), rrect(k * s > 0 ? 0.0055 : 0.0018, k * s > 0 ? 0.0012 : 0.0055, 0.0005, 1), 0.0003, KNOB, { bevel: 0.0001 }); } // two touches of glass for the thumbs
    { const pol = (a, q) => [s * Math.cos(a) * q, Math.sin(a) * q], o = [...lin(-0.2, 0.5, 7).map((a) => pol(a, 0.15)), ...lin(0.42, -0.06, 5).map((a) => pol(a, 0.112))]; if (s < 0) o.reverse(); w.plate(mat4(0, 0, -0.034), fillet(o, 0.006, 2), 0.0028, METAL, { bevel: 0.0008 }); w.sweep([[s * 0.02, 0, -0.04, 1], [s * 0.12, 0.004, -0.037, 0.8]], rrect(0.008, 0.004, 0.001, 1), DARK, { n: 2, up: [0, 0, 1], cap: 0 }); } } // the paddles
  w.turn(mat4(0, 0, -0.012), [[0.022, -0.045, DARK], [0.024, -0.02, DARK], [0.03, -0.014, METAL], [0.0305, -0.012, METAL], [0.0305, 0.001, B], [0.0295, 0.003, METAL], [0.0265, 0.0045, METAL], [0.0235, 0.0045, METAL], [0.0228, 0.0022, METAL], [0.0001, 0.0036, CARBON]], METAL, { seg: 34 }); w.plate(mat4(0, 0, -0.0075), fillet([[0, -0.009], [0.0062, 0.002], [0.0032, 0.002], [0, 0.0088], [-0.0032, 0.002], [-0.0062, 0.002]], 0.0006, 1), 0.0014, METAL, { bevel: 0.0003 }); // our own mark: a splinter of ice
  // the instrument on its stalk. The ring belongs to the wheel; the face is carried by move() below and never tips over
  const Q = mat4(...POD); for (const s of [-1, 1]) w.sweep([[s * 0.009, 0.016, -0.026, 1], [s * 0.0075, 0.046, -0.028, 0.9], [s * 0.006, 0.09, -0.019, 0.9]], rrect(0.0056, 0.0056, 0.002, 2), METAL, { n: 7, up: [1, 0, 0] });
  w.turn(Q, [[PR * 0.3, -0.021, DARK], [PR * 0.7, -0.018, DARK], [PR * 0.97, -0.0105, METAL], [PR * 1.055, -0.0085, METAL], [PR * 1.07, -0.007, METAL], [PR * 1.07, -0.0005, B], [PR * 1.055, 0.0014, METAL], [PR * 1.035, 0.0022, METAL], [PR * 1.008, 0.0008, DARK], [PR * 0.998, -0.0006, DARK]], METAL, { seg: 52 });
  const wrists = hands(w, R, { r: 0.0118, grip: 0.24 }), elbows = [1, -1].map((s) => new THREE.Vector3(X + s * 0.27, 0.6, 0.32));
  const K = mat4(...D.wheel, -D.tilt), face0 = scr.disc(on(K, POD[0], POD[1], POD[2]), PR, area(...RING));

  // ---- the visor: one bowed pane from pillar to pillar, and the side glass that carries on from it
  const slope = Math.hypot(hy - by, hz - bz), reach = Math.min(0.62, slope * 0.7);
  const front = pane((a, v) => { const u = a * 2 - 1, x0 = u * FX, x1 = u * HX, o = 0.02 * Math.sin(Math.PI * v); return [mix(x0, x1, v) * (1 + o * 0.6), mix(by + 0.03, hy + 0.028, v) + o, mix(foot(x0), head(x1), v) - o * (1 - u * u)]; }, (a, v) => [(a * 2 - 1) * mix(FX, HX, v) * (1 + 0.25 * (a * 2 - 1) ** 2), v * slope], 33, 7);
  const window_ = pane((u, v) => [mix(FX, HX + 0.01, v), mix(belt - 0.004, hy + 0.03, v), mix(FZ, HZ, v) + u * mix(1.45, 0.9, v)], (u, v) => [v * 0.4, u * 1.4]);
  m.bake(); w.bake({ cell: 0.008, reach: 6, strength: 0.9 });
  const screens = panelGeo(scr), home = scr.p.slice(face0[0] * 3, face0[1] * 3), p0 = new THREE.Vector3(), p1 = new THREE.Vector3(), Zt = new THREE.Vector3(0, 0, 1); let was = 0, hub = null;
  /** the face goes where the ring goes and stays level: only its middle moves, on the circle the stalk describes */
  const move = (charm) => { hub = hub || charm.parent?.children.find((o) => o.isGroup); if (!hub) return; const a = hub.rotation.z; if (Math.abs(a - was) < 1e-5) return; was = a; const c = p0.set(...POD).applyAxisAngle(Zt, a).applyMatrix4(K), o = p1.set(...POD).applyMatrix4(K), P = screens.attributes.position; c.sub(o); for (let i = face0[0], k = 0; i < face0[1]; i++, k += 3) P.setXYZ(i, home[k] + c.x, home[k + 1] + c.y, home[k + 2] + c.z); P.needsUpdate = true; };
  return { shell: m.build(), wheel: w.build(), screens, mirrors: panelGeo(mir), wrists, elbows, move, glass: [front, window_], slope, wipers: [new THREE.Vector4(0.6, 0.02, reach, 0.12), new THREE.Vector4(-0.02, 0.02, reach * 0.94, 0.12)], dash: [X, 0.75, -0.19], arm: 0.045 };
}

// ---------------------------------------------------------------- the faces. Calm, white on black: a ring of fine strokes for the revs, the speed in the middle
const INK = '#eef4fa', GREY = '#93a0ad', DIM = 'rgba(214,232,255,.2)', ICE = '#a9dcff', TAU = Math.PI * 2;
function face(ui, d) {
  const { g, T, arc, box, line, hot, clamp } = ui, v = clamp(d.rpm, 0, 1), now = hot(d), cx = 128, cy = 128; box(0, 0, 1024, 256, '#05070a');
  // the revs: sixty strokes from seven o'clock to five, like the minutes of a watch. The last ones are red. "Change up now" fills the whole ring
  const a0 = Math.PI * 0.75, sp = Math.PI * 1.5, n = 60; if (now) arc(cx, cy, 116, 0, TAU, 20, now);
  for (let i = 0; i <= n; i++) { const k = i / n, a = a0 + sp * k, big = i % 10 === 0, lit = k <= v, red = k > 0.88, r1 = 124, r0 = lit ? 104 : big ? 108 : 114, c = Math.cos(a), s = Math.sin(a); line(cx + c * r0, cy + s * r0, cx + c * r1, cy + s * r1, lit ? 4.6 : big ? 3.4 : 2.2, now ? '#05070a' : red ? (lit ? '#ff4038' : '#a8312d') : lit ? INK : big ? GREY : DIM); }
  { const a = a0 + sp * v; line(cx + Math.cos(a) * 94, cy + Math.sin(a) * 94, cx + Math.cos(a) * 126, cy + Math.sin(a) * 126, 7, now || d.line, 'round'); }
  T(String(d.speed), cx, 125, 104, '#ffffff', 'center', 700); T(d.unit, cx, 174, 22, GREY, 'center', 600); T(String(d.gear), cx, 57, 50, now || ICE, 'center', 700);
  // the bottle and the tyres: two arcs that close in the gap at the foot, each with its letter
  const pair = (a, b, k, col) => { arc(cx, cy, 90, Math.min(a, b), Math.max(a, b), 8, DIM); const e = a + (b - a) * clamp(k, 0, 1); if (k > 0.01) arc(cx, cy, 90, Math.min(a, e), Math.max(a, e), 8, col); };
  pair(Math.PI * 0.8, Math.PI * 0.54, d.nos, d.nosOn ? '#ffffff' : '#4fbcff'); pair(Math.PI * 0.2, Math.PI * 0.46, d.tyre, d.tyre > 0.85 ? '#ff5a4e' : d.tyre < 0.3 ? '#7db4ff' : '#cfe0cf');
  T('NOS', 96, 199, 18, '#7fcfff', 'center', 700); T('TYRE', 160, 199, 18, '#cfe0cf', 'center', 700);

  // the second glass: the music. Its bars stand round the edge like the marks of a dial and breathe inwards
  const X0 = 384, L = d.levels, m = 48; for (let i = 0; i < m; i++) { const j = i < m / 2 ? i : m - 1 - i, q = L ? L[Math.floor((j / (m / 2)) * L.length)] : 0, a = -Math.PI / 2 + ((i + 0.5) / m) * TAU, r = 122, k = 5 + q * 30; line(X0 + Math.cos(a) * r, cy + Math.sin(a) * r, X0 + Math.cos(a) * (r - k), cy + Math.sin(a) * (r - k), 5, L ? (q > 0.7 ? '#ffffff' : ICE) : DIM); }
  const words = (d.track || 'Radio').split(' '), out = ['']; g.font = `700 36px ${ui.F}`; for (const q of words) { const t = out[out.length - 1] ? `${out[out.length - 1]} ${q}` : q; if (g.measureText(t).width > 160 && out[out.length - 1]) out.push(q); else out[out.length - 1] = t; }
  const two = out.slice(0, 2); two.forEach((t, i) => { const k = Math.min(1, 164 / Math.max(1, (g.font = `700 36px ${ui.F}`, g.measureText(t).width))); T(t, X0, 118 + (i - (two.length - 1) / 2) * 34, 36 * k, INK, 'center', 700); });
  { const say = SAY[d.radio] || SAY.off, [s0, s1] = say.includes('. ') ? say.split('. ') : [say, '']; T(s0, X0, 171, 21, GREY, 'center', 600); if (s1) T(s1, X0, 192, 21, GREY, 'center', 600); } box(X0 - 18, 68, 36, 3, d.line);
  // what is printed on the keys
  ['R', 'N', 'D'].forEach((k, i) => T(k, KEYS + 25 + i * 50, 26, 42, (k === 'R' ? d.gear === 'R' : k === 'D' && d.gear !== 'R') ? '#ffffff' : '#7f8a96', 'center', 700));
}

export default {
  look: (p) => ({
    dash: '#e6f1ff', mood: ['#d8ebff', 0.8, 0.655, -0.5], thread: '#8f959c',
    slots: { [S.GLOVE]: ['#3b4048', 0.24, 0.66, FEEL.LEATHER], [SOFT]: ['#1d1f24', 0.2, 0.75, FEEL.LEATHER], [SUEDE]: ['#3a3d43', 0.1, 0.95, FEEL.SUEDE], [SKIN]: ['#a9a8a4', 0.22, 0.62, FEEL.LEATHER], [SEAT]: ['#a09f9b', 0.2, 0.66, FEEL.LEATHER], [A]: ['#b3b2ae', 0.2, 0.66, FEEL.LEATHER], [B]: ['#a5abb3', 0.9, 0.34, FEEL.KNURL],
      [METAL]: ['#a3a9b1', 0.95, 0.27, FEEL.BRUSHED], [DARK]: ['#1c1f24', 0.55, 0.4, FEEL.PLAIN], [CARBON]: ['#343940', 0.6, 0.2, FEEL.WEAVE], [CARPET]: ['#24262a', 0.05, 1, FEEL.CARPET], [LINING]: ['#25272c', 0.06, 1, FEEL.SUEDE], [STITCH]: [new THREE.Color(p.line || '#8ff2ff').multiplyScalar(0.5), 0.1, 0.8, 0], [ACCENT]: [new THREE.Color(p.line || '#8ff2ff').multiplyScalar(0.55), 0.5, 0.4, 0], [LED]: ['#d8ebff', 0, 1, 0, 0.62] },
  }), build, face,
};
