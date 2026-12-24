// ALISEO V6, the open one. Everything is thin and hangs: a blade of a dash in two tiers with a dark slot between them, one bent sheet of glass in its own
// hood behind a small wheel, and between the seats a slim bridge you can put your hand under, with three little levers in a polished gate. Red and black
// leather sewn in the colour of the stripes, the car's own metal along the tops of the doors, and nothing at all overhead until it rains.
import { THREE, Parts, S, FEEL, skin, area, mat4, on, lin, ss, mix, clamp, fillet, rrect, inset, disc, panel, panels, panelGeo, glazing, pane } from './kit.js';
import { chair, roomMirror, doorMirror, legs, pedals, rim } from './fittings.js';
import { hand } from './hands.js';
import { SAY } from './dials.js';
import { aliseo, SCREEN } from '../marques/aliseo.js';

const { SOFT, SUEDE, GLOSS, METAL, CARBON, BODY, STITCH, LED, KNOB, LINING, RUBBER, HOT, SKIN, SEAT, CARPET, DARK, B } = S, BLUE = S.A;
const X = 0.36, FACE = [0, 0, 640, 200], SIDE = [648, 0, 376, 60], GATE = [648, 72, 168, 40], SW = 0.352, SH = 0.11, BOW = 0.03, LAMPS = 9;
const both = (h) => [...h, ...[...h].reverse().map(([x, ...q]) => [-x, ...q])];
const dense = (o, d) => o.flatMap((a, i) => { const b = o[(i + 1) % o.length], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / d)); return Array.from({ length: n }, (_, k) => [mix(a[0], b[0], k / n), mix(a[1], b[1], k / n)]); });

/** the glass is the car's own screen, bent as it is bent, so the rain ends where the frame begins */
function glass(D, belt) { const o = glazing(D, belt), k = 1.0; return { ...o, glass: [pane((u, v) => { const p = SCREEN.at((u * 2 - 1) * k, v); return [p[0], p[1], p[2]]; }, (u, v) => [SCREEN.at((u * 2 - 1) * k, v)[0], v * o.slope], 25, 9), o.glass[1]] }; }

function build(D) {
  const m = new Parts(D.eye), w = new Parts([0, 0.34, 0.5]), scr = panels(), mir = panels(), [by, bz] = D.base, [hy, hz] = D.head;

  // ---- the dash: a thin black blade over a red roll, and a dark slot between them that holds the vents and the passenger's glass
  const low = (x) => ss(0.27, 0.2, Math.abs(x - X)), wrap = (x) => ss(0.5, 0.8, Math.abs(x)) ** 1.4;
  const sect = (x) => { const p = low(x), e = 0.055 * wrap(x), z = -0.45 + e - 0.035 * p, d = -0.035 * p; return fillet([
    [by - 0.006, bz - 0.008, 0], [0.72, -0.82, 0.06], [0.738 + d, -0.62, 0.05], [0.733 + d, z - 0.012, 0.008], [0.718 + d, z, 0.006], [0.708 + d, z - 0.01, 0.003], [0.704 + d, z - 0.034, 0.003], [0.652 + d * 0.5, z - 0.03, 0.003], [0.648 + d * 0.5, z + 0.006, 0.008], [0.62, z + 0.03 - 0.012 * p, 0.03], [0.565, z + 0.012, 0.03], [0.53, z - 0.06, 0.03], [0.36, z - 0.13, 0.05], [0.2, z - 0.16, 0]], 0.01, 3, false).map(([y, q]) => [x, y, q]); };
  const xs = [-0.8, -0.74, -0.66, -0.58, -0.4, -0.2, 0, 0.09, 0.13, 0.16, 0.2, 0.36, 0.52, 0.56, 0.59, 0.63, 0.68, 0.74, 0.8], mid = sect(-0.3), N = mid.length, my = (i) => [(mid[i][1] + mid[i + 1][1]) / 2, (mid[i][2] + mid[i + 1][2]) / 2];
  const kind = (i) => { const [y, z] = my(i); return y > 0.7095 ? (z < -0.478 ? SUEDE : SOFT) : y > 0.6525 && z < -0.452 ? (y > 0.7 || y < 0.654 ? METAL : GLOSS) : y > 0.55 && z > -0.47 ? SKIN : DARK; };
  const rows = xs.map(sect), dash = skin(rows, xs); m.loft(rows, kind);
  const at = (y, zmin) => { for (let i = 0; i < N - 1; i++) if (mid[i][2] > zmin && mid[i][1] >= y && mid[i + 1][1] < y) return i + (mid[i][1] - y) / (mid[i][1] - mid[i + 1][1]); return 8; };
  const brow = at(0.7355, -0.56), chin = at(0.5745, -0.6), bed = at(0.678, -0.6), face = (x, up = 0) => { const p = dash(x, bed); return mat4(p[0], p[1] + up, p[2] + 0.0006, 0); };
  m.seam(m.trace(dash, [[-0.78, brow], [0.08, brow]], 26), SOFT); m.seam(m.trace(dash, [[0.63, brow], [0.79, brow]], 6), SOFT);
  m.seam(m.trace(dash, [[-0.78, chin], [0.79, chin]], 40), SKIN);
  for (const [x, wd, n, l] of [[-0.69, 0.13, 6, 0.4], [-0.045, 0.135, 6, 0.3], [0.7, 0.1, 5, -0.4]]) m.vent(on(face(x), 0, 0, 0.0125), wd, 0.036, { n, across: true, r: 0.008, frame: METAL, slat: DARK, tip: METAL, t: 0.0018, lean: l, tab: false });
  { const M = face(-0.375); m.plate(on(M, 0, 0, 0.004), rrect(0.312, 0.05, 0.008, 4), 0.012, GLOSS, { bevel: 0.0014 }); panel(scr, on(M, 0, 0, 0.0046), 0.288, 0.046, area(...SIDE), 0, 0.004); } // what the passenger gets to see
  m.light(m.trace(dash, [[-0.78, at(0.6465, -0.6)], [0.8, at(0.6465, -0.6)]], 34), 0.0016); // one white thread under the slot

  // ---- the glass behind the wheel: one bent sheet in a hood sewn from leather
  const P = mat4(X, 0.757, -0.452, -0.2), bend = (x, y, z = 0) => [x, y, z + BOW * (x / (SW / 2)) ** 2], hood = dense(fillet(both([[0.168, -0.062, 0.012], [0.198, 0.012, 0.03], [0.182, 0.06, 0.02], [0.1, 0.071, 0.05]]), 0.02, 4), 0.026);
  { const R = [[0.955, 0.93, -0.004], [0.962, 0.945, 0.004], [0.985, 0.975, 0.026], [1, 1, 0.0305], [1.02, 1.035, 0.028], [1.03, 1.055, 0.016], [1.03, 1.05, -0.03], [0.97, 0.95, -0.09], [0.8, 0.6, -0.17]];
    m.loft(R.map(([kx, ky, z]) => hood.map(([x, y]) => { const up = ss(-0.03, 0.05, y); const q = bend(x * kx, y * ky, z > 0 ? z * (0.35 + 0.65 * up) : z); return z < -0.05 ? [q[0], q[1] - 0.012, q[2] - BOW * (x / (SW / 2)) ** 2 * 0.6] : q; })), (i) => SUEDE, { loop: true, M: P, hard: 60 });
    m.loft(lin(-0.96, 0.96, 25).map((u) => { let a = 0.07, b = -0.07; hood.forEach(([x, y], i) => { const [p, q] = hood[(i + 1) % hood.length], X0 = u * 0.19; if ((x - X0) * (p - X0) <= 0 && x !== p) { const h = y + ((q - y) * (X0 - x)) / (p - x); if (h > 0) a = h; else b = h; } }); return [b * 0.95, a * 0.96].map((y) => bend(u * 0.19, y, -0.006)); }), GLOSS, { M: P });
    const v = new THREE.Vector3(), nu = 25, st = scr.p.length / 3, [u0, v0, u1, v1] = area(...FACE); for (let j = 0; j < 2; j++) for (let i = 0; i < nu; i++) { const h = mix(0.158, 0.174, j), x = h * ((2 * i) / (nu - 1) - 1); v.set(...bend(x, (j - 0.5) * SH, -0.0024)).applyMatrix4(P); scr.p.push(v.x, v.y, v.z); scr.u.push(mix(u0, u1, x / SW + 0.5), mix(v0, v1, j)); if (i && j) { const k = st + nu + i; scr.i.push(k - nu - 1, k - nu, k, k - nu - 1, k, k - 1); } }
    const lip = (t, y) => { const i = clamp(t, 0, 0.9999) * hood.length, k = Math.floor(i), f = i - k, a = hood[k], b = hood[(k + 1) % hood.length], x = mix(a[0], b[0], f), q = mix(a[1], b[1], f), up = ss(-0.03, 0.05, q), M = v.set(...bend(x * mix(1.028, 1.03, y), q * mix(1.05, 1.05, y), mix(0.016 * (0.35 + 0.65 * up), -0.03, y))).applyMatrix4(P); return M.toArray(); }; m.seam(m.trace(lip, [[0.12, 0.3], [0.88, 0.3]], 40), SUEDE, { two: false, w: 0.008 }); }

  // ---- the column and two long blades of carbon that stay where they are when the wheel turns
  const W = mat4(D.wheel[0], D.wheel[1], D.wheel[2], -D.tilt), R = D.rim;
  m.turn(on(W, 0, 0, -0.03), [[0.0001, -0.2], [0.036, -0.2], [0.04, -0.08], [0.034, -0.056], [0.034, -0.026], [0.03, -0.022], [0.0001, -0.022]], DARK, { seg: 20 });
  for (const s of [1, -1]) { const o = fillet([[0.03, -0.014], [0.092, -0.02], [0.104, -0.074], [0.118, -0.08], [0.134, -0.03], [0.137, 0.05], [0.12, 0.138], [0.1, 0.156], [0.092, 0.146], [0.103, 0.06], [0.096, 0.02], [0.03, 0.014]].map(([x, y]) => [x * s, y]), 0.012, 3); if (s < 0) o.reverse(); m.plate(on(W, 0, 0, -0.046), o, 0.0045, CARBON, { bevel: 0.0014 });
    const M = on(W, s * 0.1185, 0.103, -0.0454, 0, 0, s * 0.16); m.plate(M, rrect(0.012, 0.0022, 0.0006, 1), 0.0006, KNOB, { bevel: 0.0002 }); if (s > 0) m.plate(M, rrect(0.0022, 0.012, 0.0006, 1), 0.0006, KNOB, { bevel: 0.0002 }); }

  // ---- the bridge: from under the slot it falls between the seats and runs back level, a hand's breadth of air beneath it
  const cx = -0.045, up = [[-0.44, 0.624], [-0.36, 0.6], [-0.27, 0.565], [-0.17, 0.54], [-0.05, 0.526], [0.1, 0.516], [0.3, 0.508], [0.62, 0.5]], ridge = (z) => { let i = 0; while (i < up.length - 2 && up[i + 1][0] < z) i++; const g = (k) => { const a = up[Math.max(0, k - 1)], b = up[Math.min(up.length - 1, k + 1)]; return (b[1] - a[1]) / (b[0] - a[0]); }, [z0, y0] = up[i], [z1, y1] = up[i + 1], h = z1 - z0, t = clamp((z - z0) / h, 0, 1); return y0 * (1 + 2 * t) * (1 - t) ** 2 + h * g(i) * t * (1 - t) ** 2 + y1 * t * t * (3 - 2 * t) + h * g(i + 1) * t * t * (t - 1); };
  const HW = 0.056, bar = fillet(both([[0.03, -0.034, 0.006], [HW - 0.004, -0.024, 0.006], [HW, -0.006, 0.004], [HW - 0.004, 0, 0.003], [HW - 0.012, 0.0004, 0]]), 0.001, 2), wd = (z) => mix(0.84, 1, ss(-0.44, -0.2, z));
  m.loft([...lin(-0.44, 0.12, 18), 0.22, 0.34, 0.48, 0.62].map((z) => bar.map(([x, y]) => [cx + x * wd(z), ridge(z) + y, z])), (i) => { const y = (bar[i][1] + bar[(i + 1) % bar.length][1]) / 2; return y > -0.0008 && Math.abs(bar[i][0]) < HW - 0.006 && Math.abs(bar[(i + 1) % bar.length][0]) < HW - 0.006 ? SUEDE : y > -0.02 ? METAL : SKIN; }, { loop: true, hard: 24 });
  const top = (z, x = 0) => mat4(cx + x, ridge(z) + 0.0006, z, -Math.PI / 2 + Math.atan2(ridge(z - 0.01) - ridge(z + 0.01), 0.02)), lay = (x, z) => [cx + x * wd(z), ridge(z) + 0.0004, z];
  for (const s of [-1, 1]) m.seam(m.trace(lay, [[s * 0.036, -0.42], [s * 0.036, 0.6]], 24), SUEDE, { two: false, w: 0.008 });
  { // the gate: a polished plate, three slots cut in it, three little levers
    const z = -0.155, M = top(z), o = rrect(0.068, 0.116, 0.009, 4), slot = rrect(0.0075, 0.05, 0.0036, 3); m.contact(M, o, SUEDE, 0.008, 0.75); m.plate(on(M, 0, 0, 0.0034), o, 0.0036, METAL, { bevel: 0.0012, holes: [-1, 0, 1].map((k) => slot.map(([a, b]) => [a + k * 0.02, b + 0.014])) }); m.face(M, inset(o, 0.004), RUBBER, { z: 0.0002 });
    for (const k of [-1, 0, 1]) { const L = on(M, k * 0.02, 0.014 + [-0.012, 0.012, 0][k + 1], 0.001, [0.22, -0.24, 0][k + 1]); m.turn(L, [[0.0024, 0], [0.0022, 0.012], [0.003, 0.0175], [0.0052, 0.0225], [0.0058, 0.029], [0.0049, 0.0345], [0.0025, 0.0368], [0.0001, 0.037]], METAL, { seg: 14, hard: 60 }); }
    panel(scr, on(M, 0, -0.0385, 0.0037), 0.0588, 0.014, area(...GATE), 0, 0.002); }
  { const M = top(-0.265); m.turn(M, [[0.0215, 0], [0.0215, 0.003], [0.02, 0.0045], [0.0172, 0.0045], [0.0166, 0.0016, RUBBER], [0.0158, 0.0016, RUBBER], [0.0155, 0.0052, GLOSS], [0.0145, 0.006, GLOSS], [0.0001, 0.0055, GLOSS]], METAL, { seg: 26 }); m.turn(on(M, 0, 0, 0.0058), [[0.0096, 0], [0.0094, 0.0005], [0.0086, 0.0005], [0.0084, 0]], LED, { seg: 22 }); } // the volume
  for (const x of [-0.019, 0.019]) m.key(top(-0.03, x), 0.03, 0.026, { slot: DARK, out: 0.003, r: 0.004, mark: METAL }); m.plate(on(top(0.055), 0, 0, 0.0016), rrect(0.05, 0.085, 0.01, 4), 0.0016, CARBON, { bevel: 0.0008 });
  for (const s of [-1, 1]) m.sweep([[cx + s * 0.034, ridge(-0.4) - 0.012, -0.4, 1], [cx + s * 0.05, 0.52, -0.5, 1.1], [cx + s * 0.06, 0.36, -0.56, 1.3]], rrect(0.012, 0.026, 0.003, 2), METAL, { n: 7 }); // its two struts
  m.loft([0, 0.5, 1].map((t) => fillet([[-0.03, -0.07], [0.03, -0.07], [0.03, 0.1], [-0.03, 0.1]], 0.02, 3).map(([a, b]) => [cx + a * (1.15 - 0.3 * Math.sin(t * Math.PI)), mix(0.3, ridge(0.32) - 0.03, t), 0.34 + b])), CARBON, { loop: true });

  // ---- floor, tunnel, sills
  const tub = fillet([[-0.82, 0.41, 0], [-0.69, 0.41, 0.014], [-0.66, 0.24, 0.03], [-0.17, 0.215, 0.03], [-0.13, 0.33, 0.03], [0.04, 0.33, 0.03], [0.08, 0.215, 0.03], [0.66, 0.24, 0.03], [0.69, 0.41, 0.014], [0.82, 0.41, 0]], 0.02, 3, false), tz = [-0.74, -0.5, -0.2, 0.2, 0.62]; m.loft(tz.map((z) => tub.map(([x, y]) => [x, y, z])), (i) => (Math.abs(tub[i][0]) > 0.68 ? CARBON : CARPET));
  m.surf((x, t) => [x, mix(0.2, 0.62, t), -0.74 + 0.03 * t], [-0.8, 0.8], [0, 1], RUBBER);
  m.plate(mat4(X, 0.236, -0.2, -Math.PI / 2), rrect(0.34, 0.34, 0.03, 4), 0.006, CARPET, { bevel: 0.002 }); m.plate(mat4(X, 0.238, -0.22, -Math.PI / 2), rrect(0.2, 0.15, 0.012, 3), 0.003, METAL, { bevel: 0.001 }); m.plate(mat4(-X, 0.31, -0.6, -0.95), rrect(0.38, 0.2, 0.016, 3), 0.005, CARBON, { bevel: 0.0012 });

  // ---- the seats, and the wall with the two fairings behind them
  const seat = [[0.375, -0.02, 0.2, 0.05, 0.06], [0.41, 0.06, 0.235, 0.085, 0.1], [0.385, 0.26, 0.25, 0.11, 0.1], [0.39, 0.4, 0.25, 0.13, 0.08], [0.54, 0.5, 0.245, 0.13, 0.06], [0.72, 0.555, 0.245, 0.12, 0.05], [0.85, 0.59, 0.21, 0.08, 0.045], [0.92, 0.605, 0.14, 0.05, 0.05], [1.01, 0.62, 0.125, 0.04, 0.045], [1.045, 0.63, 0.1, 0.02, 0.03]];
  chair(m, -X, seat, { n: 20, shell: CARBON, waist: 0.6, sink: 0.012 }); chair(m, X, seat, { to: 0.3, n: 7, shell: CARBON, waist: 0.6, sink: 0.012 });
  m.surf((x, y) => [x, y, 0.7], lin(-0.8, 0.8, 5), [0.3, 0.96], SOFT); m.plate(mat4(cx, 0.7, 0.66), rrect(0.2, 0.3, 0.02, 3), 0.02, SKIN, { bevel: 0.004 });

  // ---- the doors: the car's own metal on top, black, one red pad with the handle let into it
  const belt = by + 0.03, door = (z) => { const f = ss(-0.62, -0.38, z); return fillet([[0.86, belt - 0.012], [0.84, belt + 0.002, 0.012], [0.782, belt - 0.004, 0.012], [0.768 - 0.004 * f, belt - 0.03, 0.006], [0.782, belt - 0.036, 0.003], [0.784, belt - 0.05, 0.004], [0.764 - 0.012 * f, belt - 0.07, 0.014], [0.768 - 0.014 * f, 0.6, 0.012], [0.785, 0.584, 0.004], [0.787, 0.574, 0.004], [0.758 - 0.016 * f, 0.556, 0.016], [0.756 - 0.016 * f, 0.47, 0.02], [0.79, 0.44, 0.006], [0.785, 0.4, 0]], 0.006, 2, false); };
  const zs = [-0.78, -0.62, -0.5, -0.38, -0.2, 0.05, 0.3, 0.66], dn = door(0), nD = dn.length, what = (i) => { const y = (dn[i][1] + dn[i + 1][1]) / 2; return y > belt - 0.033 ? BODY : y > belt - 0.052 ? GLOSS : y > 0.588 ? SOFT : y > 0.57 ? METAL : y > 0.452 ? SKIN : CARBON; };
  for (const s of [-1, 1]) {
    const card = zs.map((z) => door(z).map(([x, y]) => [s * x, y, z])), f = skin(card, zs), find = (y) => { for (let i = 1; i < nD - 1; i++) if (dn[i + 1][1] <= y) return i + (dn[i][1] - y) / (dn[i][1] - dn[i + 1][1] || 1); return 1; }; m.loft(card, what);
    m.seam(m.trace(f, [[-0.7, find(belt - 0.082)], [0.62, find(belt - 0.082)]], 14), SOFT); m.seam(m.trace(f, [[-0.7, find(0.545)], [0.62, find(0.545)]], 14), SKIN, { two: false, w: 0.008 }); m.seam(m.trace(f, [[-0.7, find(0.478)], [0.62, find(0.478)]], 14), SKIN, { two: false, w: 0.008 });
    m.sweep([[s * 0.766, 0.664, -0.36, 1], [s * 0.728, 0.655, -0.33, 1.1], [s * 0.722, 0.632, -0.2, 1.15], [s * 0.73, 0.612, -0.08, 1], [s * 0.764, 0.606, -0.05, 1]], fillet(rrect(0.012, 0.024, 0.005, 3), 0, 1), METAL, { n: 16 }); // the pull
    { const p = f(-0.52, find(0.512)), M = mat4(p[0] - s * 0.002, p[1], p[2], 0, -s * (Math.PI / 2 - 0.08)); m.turn(M, [[0.052, 0], [0.052, 0.003], [0.049, 0.0045], [0.046, 0.003], [0.0001, 0.0035]], METAL, { seg: 28 }); for (let k = 0; k < 3; k++) m.turn(M, [[0.013 + k * 0.011, 0.0034], [0.0125 + k * 0.011, 0.0044], [0.0095 + k * 0.011, 0.0044], [0.009 + k * 0.011, 0.0034]], DARK, { seg: 24 }); } // a small speaker behind turned metal
    // the small fixed window in the corner of the door: its post goes up to the frame of the screen
    { const q = SCREEN.at(1, 0.6); m.sweep([[s * 0.776, belt - 0.03, -0.372, 1], [s * mix(0.776, q[0], 0.5), mix(belt - 0.03, q[1], 0.5), -0.366, 0.92], [s * q[0] * 0.988, q[1] - 0.03, q[2] + 0.012, 0.8]], rrect(0.014, 0.022, 0.003, 2), GLOSS, { n: 6 }); }
    doorMirror(m, mir, s, [0.96, 0.845, -0.63], 0.172, 0.078, [0.8, belt - 0.004, -0.58], { ry: 0.3, r: 0.026, arm: CARBON, chord: 0.024, thick: 0.007, deep: 0.07 });
  }
  // the frame of the screen, the one you see from outside: a slim flat bar in one piece from door to door, a soft corner either side, and a red lip of leather sewn under its top
  { const way = SCREEN.frame(9, 13, 8).map(([a, k]) => { const p = SCREEN.at(a, k); return [p[0] * 0.988, p[1] - 0.014, p[2] + 0.012, mix(0.9, 1, ss(0.6, 1, k))]; }), nL = way.length, prof = fillet([[-0.02, -0.012], [0.02, -0.014], [0.021, 0.006], [0.01, 0.014], [-0.016, 0.013]], 0.006, 3), rows = [], T = new THREE.Vector3(), Rr = new THREE.Vector3(), Y = new THREE.Vector3(), Z = new THREE.Vector3(0, 0.62, -0.78);
    for (let i = 0; i < nL; i++) { const a = way[Math.max(0, i - 1)], b = way[Math.min(nL - 1, i + 1)], q = way[i]; T.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize(); Rr.crossVectors(T, Z).normalize(); Y.crossVectors(Rr, T); rows.push(prof.map(([x, y]) => [q[0] + (Rr.x * x + Y.x * y) * q[3], q[1] + (Rr.y * x + Y.y * y) * q[3], q[2] + (Rr.z * x + Y.z * y) * q[3]])); }
    m.loft(rows, GLOSS, { loop: true, hard: 40 }); }
  m.sweep(lin(-0.84, 0.84, 13).map((u) => { const p = SCREEN.at(u, 1), e = ss(0.84, 0.7, Math.abs(u)); return [p[0] * 0.985, p[1] - 0.024 - 0.008 * e, p[2] + 0.018, mix(0.35, 1, e)]; }), rrect(0.034, 0.008, 0.003, 2), SOFT, { n: 21 });
  roomMirror(m, mir, mat4(0.02, hy - 0.075, hz - 0.1, 0.08, 0.42), 0.2, 0.042, [0.016, hy + 0.016, hz - 0.03], { r: 0.012, d: 0.01 });

  legs(m, X, -0.055, { apart: 0.14 }); pedals(m, X, 0.33, -0.52); m.surf((x, t) => [x * D.wb, by - 0.036 + 0.03 * t, bz - 0.05 + 0.05 * t], lin(-1, 1, 9), [0, 1], RUBBER);

  // ---- the wheel. Local: z faces the driver, y is up. Small, flat at the bottom and a little at the top, one spoke split in two below
  const line = (a) => { const c = Math.cos(a), q = Math.sin(a), soft = (y, b) => { const h = Math.max(0, 0.03 - Math.abs(Math.abs(y) - b)) / 0.03; return Math.sign(y) * (Math.min(Math.abs(y), b) - h * h * 0.0075); }; return [c * R, q < 0 ? soft(q * R, R * 0.79) : soft(q * R, R * 0.95), 1 + 0.1 * Math.exp(-(((Math.abs(c) - 0.98) / 0.12) ** 2))]; };
  const sec = fillet([[-0.0118, -0.012], [0.002, -0.0165], [0.0125, -0.008], [0.013, 0.006], [0.004, 0.0148], [-0.01, 0.0125]], 0.0085, 2);
  rim(w, line, sec, (a) => (Math.abs(Math.cos(a)) > 0.8 ? S.SEAT : SOFT), { n: 76 });
  for (const s of [-1, 1]) for (const [q, y] of [[0.6435, 1], [-0.6435, -1]]) { const a = q, p = line(a), t = line(a + 0.01), l = Math.hypot(t[0] - p[0], t[1] - p[1]), tx = (t[0] - p[0]) / l, ty = (t[1] - p[1]) / l, ring = (k, o) => sec.map(([u, v]) => [s * (p[0] + ty * u * k + tx * o), p[1] - tx * u * k + ty * o, v * k]); w.loft([ring(1, -0.0016), ring(1.06, -0.001), ring(1.06, 0.001), ring(1, 0.0016)], STITCH, { loop: true }); void y; } // a thread of colour where the two leathers meet
  const slab = fillet(both([[0.05, -0.142, 0.004], [0.031, -0.08, 0.02], [0.062, -0.047, 0.016], [0.12, -0.034, 0.03], [0.17, -0.026, 0.004], [0.171, 0.03, 0.004], [0.12, 0.034, 0.03], [0.06, 0.05, 0.02]]), 0.004, 4), gap = fillet([[-0.034, -0.133], [0.034, -0.133], [0.0165, -0.08], [-0.0165, -0.08]], 0.007, 3);
  w.plate(mat4(0, 0, 0.001), slab, 0.011, METAL, { bevel: 0.0018, top: GLOSS, holes: [gap] });
  const pad = (k) => fillet(both([[0.03, -0.05], [0.054, -0.026], [0.056, 0.024], [0.034, 0.044]]).map(([x, y]) => [x * k, y * k]), 0.02 * k, 4); w.loft([[1.02, 0], [1.02, 0.006], [0.99, 0.012], [0.92, 0.0165], [0.8, 0.019], [0.4, 0.0205], [0.02, 0.021]].map(([k, z]) => pad(1).map(([x, y]) => [x * k, y * k, z])), DARK, { loop: true, hard: 40 }); w.plate(mat4(0, -0.004, -0.008), disc(0.05, 24), 0.03, DARK, { bevel: 0.004 });
  for (const k of [-1, 0, 1]) w.sweep([[-0.013 - k * 0.002, k * 0.0068 - 0.003, 0.0206, 1], [-0.003, k * 0.0068 + 0.0014, 0.0214, 1], [0.005, k * 0.0068 - 0.0014, 0.0214, 1], [0.015 - k * 0.002, k * 0.0068 + 0.003, 0.0206, 1]], rrect(0.0018, 0.0012, 0.0004, 1), k ? METAL : LED, { n: 9, cap: 0.0004 }); // our own mark: three lines of wind
  const Z = 0.0014; for (const s of [-1, 1]) { const M = mat4(s * 0.1, 0.0005, Z); w.bezel(on(M, 0, 0, 0.0014), rrect(0.043, 0.038, 0.009, 4), 0.0011, 0.0016, METAL, { lip: 0.001 }); // the pads the thumbs slide over: dark until you look for them
    for (const [x, y] of [[0, 0.011], [0, -0.011], [0.0125, 0], [-0.0125, 0]]) { const a = Math.atan2(y, x); w.face(on(M, x, y, 0.0004, 0, 0, a), [[-0.0018, -0.0026], [0.0024, 0], [-0.0018, 0.0026]], LED); } w.turn(M, [[0.0052, 0], [0.005, 0.0007], [0.0043, 0.0007], [0.0041, 0]], METAL, { seg: 16 });
    const t = [[-0.004, -0.0045], [0.005, 0], [-0.004, 0.0045]].map(([x, y]) => [x * s, y]); if (s < 0) t.reverse(); w.key(mat4(s * 0.07, 0.0325, Z), 0.021, 0.011, { slot: DARK, out: 0.0026, r: 0.003 }); w.face(mat4(s * 0.07, 0.0325, Z + 0.0028), t.map(([x, y]) => [x * 0.62, y * 0.62]), LED); }
  { const M = mat4(0.0585, -0.0405, Z); w.turn(M, [[0.0178, 0], [0.0178, 0.0014], [0.0166, 0.002], [0.0138, 0.002], [0.0134, 0.001]], METAL, { seg: 24 }); w.knob(M, 0.0118, 0.0105, { side: B, cap: B, mark: null, seg: 22 }); w.plate(on(M, 0, 0, 0.0145, 0, 0, -0.5), fillet(both([[0.003, -0.012], [0.0042, 0], [0.0026, 0.0135]]), 0.002, 2), 0.0046, B, { bevel: 0.0008 }); w.plate(on(M, 0.0045, 0.0083, 0.0147, 0, 0, -0.5), rrect(0.0014, 0.005, 0.0004, 1), 0.0004, KNOB, { bevel: 0.0001 }); } // the red lever that sets its temper
  { const M = mat4(-0.0585, -0.0405, Z); w.turn(M, [[0.0145, 0], [0.0145, 0.0014], [0.0134, 0.002], [0.0118, 0.002], [0.0116, 0.0008, RUBBER], [0.0001, 0.0008, RUBBER]], METAL, { seg: 22 }); w.turn(on(M, 0, 0, 0.0008), [[0.007, 0], [0.007, 0.0006], [0.0056, 0.0006], [0.0056, 0]], BLUE, { seg: 18 }); }
  { const M = mat4(0, -0.066, Z); w.plate(on(M, 0, 0, 0.0016), rrect(0.044, 0.0125, 0.006, 5), 0.002, GLOSS, { bevel: 0.0006 }); w.plate(on(M, 0, 0, 0.0019), rrect(0.026, 0.0022, 0.001, 2), 0.0003, HOT, { bevel: 0.0001 }); } // touch to start
  // the lamps in the top of the rim
  const lampAt = (i, y = 0) => { const a = Math.PI / 2 - (i - (LAMPS - 1) / 2) * 0.082, p = line(a); return mat4(p[0], p[1] + y, 0.0151, 0, 0, a - Math.PI / 2); };
  w.loft(lin(-0.55, LAMPS - 0.45, 15).map((i) => { const M = lampAt(i); return [[0, -0.0065, -0.003], [0, -0.006, 0.0003], [0, 0.0055, 0.0003], [0, 0.0062, -0.004]].map((q) => new THREE.Vector3(...q).applyMatrix4(M).toArray()); }), GLOSS, { hard: 30 }); const lampA = w.c; for (let i = 0; i < LAMPS; i++) w.face(on(lampAt(i), 0, -0.0002, 0.0008), rrect(0.0118, 0.0058, 0.0014, 1), LINING); const lampN = (w.c - lampA) / LAMPS;
  const wrists = [1, -1].map((s) => { const g = 0.12, p = line(g), M = mat4(s * p[0], p[1], 0, 0, 0, s * g, s, 1, 1); hand(w, M, 0.0145); return new THREE.Vector3(0.08, -0.106, 0.094).applyMatrix4(M); }), elbows = [1, -1].map((s) => new THREE.Vector3(X + s * 0.265, 0.5, 0.32));

  // ---- the hard roof, for rain. It comes last, so that leaving it out is a shorter list and nothing more
  m.lid = m.i.length;
  { const roofAt = (u, t) => { const p = SCREEN.at(u, 1); return [mix(p[0] * 1.02, u * 0.645, ss(0, 0.6, t)), mix(p[1] - 0.004, 1.116 - 0.15 * Math.abs(u) ** 4.6, t) + 0.022 * Math.sin(Math.PI * t), mix(p[2] + 0.004, 0.62 - 0.12 * u ** 4, t)]; }; m.loft([0, 0.03, 0.12, 0.3, 0.5, 0.75, 1].map((t) => lin(-1, 1, 15).map((u) => roofAt(u, t))), SUEDE);
    for (const u of [-0.42, 0.42]) m.seam(m.trace(roofAt, [[u, 0.08], [u, 0.95]], 10), SUEDE, { two: true });
    for (const s of [-1, 1]) { m.sweep([-1, 0.1, 0.35, 0.7, 1].map((t) => { const q = t < 0 ? SCREEN.at(s, 0.87) : roofAt(s * 0.985, t); return [q[0], q[1] - 0.004, q[2] + (t < 0 ? 0.01 : 0), t < 0 ? 0.8 : 1]; }), rrect(0.044, 0.034, 0.008, 2), SOFT, { n: 12 }); const q = roofAt(s, 0.8); m.sweep([[s * 0.782, belt - 0.02, 0.44, 1.5], [s * 0.735, belt + 0.18, 0.46, 1.2], [q[0], q[1], q[2], 1.1]], rrect(0.05, 0.05, 0.008, 2), SOFT, { n: 7, up: [0, 0, 1] }); } }

  m.bake(); w.bake({ cell: 0.008, reach: 6, strength: 0.9 });
  const wheel = w.build(), slots = wheel.attributes.aS; let was = '', clock = 0;
  /** the lamps in the rim, left to right: white, then red, and all of them blue when it is time */
  const move = (_, b, dt) => { clock += dt; const v = clamp((b.rpm - 0.5) / 0.43, 0, 1), now = (b.shiftWin ?? 0) > 0.01, k = now ? (Math.sin(clock * 40) > -0.2 ? 99 : 0) : Math.round(v * LAMPS), key = `${k}`; if (key === was) return; was = key;
    for (let i = 0; i < LAMPS; i++) { const s = k === 99 ? BLUE : i >= k ? LINING : i < 5 ? KNOB : HOT; for (let j = 0; j < lampN; j++) slots.array[lampA + i * lampN + j] = s; } slots.clearUpdateRanges(); slots.addUpdateRange(lampA, LAMPS * lampN); slots.needsUpdate = true; };
  return { shell: m.build(), lid: m.lid, wheel, screens: panelGeo(scr), mirrors: panelGeo(mir), wrists, elbows, move, ...glass(D, belt), dash: [X, 0.75, -0.41], arm: 0.044 };
}

// ---------------------------------------------------------------- the glass: one big round rev counter in the middle with the gear in it, speed on its shoulder. What the car
// has left on its left, the music on its right. The passenger's strip has the same revs, lying down
const INK = '#f2f4f7', GREY = '#8f97a4', DIM = 'rgba(255,255,255,.12)', VOLT = '#8fc4ea';
function face(ui, d) {
  const { g, T, box, arc, line, hot } = ui, v = clamp(d.rpm, 0, 1), now = hot(d), cx = 320, cy = 106, R = 92, a0 = Math.PI * 0.8, sp = Math.PI * 1.4; box(0, 0, 1024, 256, '#040507');
  // revs
  arc(cx, cy, R - 7, a0, a0 + sp, 13, 'rgba(255,255,255,.07)'); arc(cx, cy, R - 7, a0 + sp * 0.875, a0 + sp, 13, 'rgba(255,48,44,.5)'); arc(cx, cy, R - 7, a0, a0 + sp * v, 13, now || (v > 0.875 ? '#ff3a36' : d.line));
  for (let i = 0; i <= 18; i++) { const a = a0 + (sp * i) / 18, c = Math.cos(a), s = Math.sin(a), big = i % 2 === 0; line(cx + c * (R - (big ? 24 : 19)), cy + s * (R - (big ? 24 : 19)), cx + c * (R - 1), cy + s * (R - 1), big ? 3 : 1.6, i > 15 ? '#ff6a62' : INK); if (big && i % 4 === 0 || i === 18) T(String(i / 2), cx + c * (R - 37), cy + s * (R - 37), 19, i > 15 ? '#ff6a62' : GREY, 'center', 600); }
  { const a = a0 + sp * v; line(cx + Math.cos(a) * 40, cy + Math.sin(a) * 40, cx + Math.cos(a) * (R - 1), cy + Math.sin(a) * (R - 1), 5, '#ff3a36', 'round'); }
  if (now) { g.fillStyle = now; g.beginPath(); g.arc(cx, cy, 38, 0, 7); g.fill(); } T(String(d.gear), cx, cy + 4, 70, now ? '#040507' : INK); 
  // speed, on the left shoulder of the dial where the eye drops first
  T(String(d.speed), 206, 48, 84, INK, 'right'); T(d.unit, 206, 90, 19, GREY, 'right', 600);
  const warm = d.tyre > 0.85 ? '#ff5a4e' : d.tyre < 0.3 ? '#7db4ff' : '#9fd6a4', row = (y, name, k, col) => { T(name, 40, y, 22, GREY, 'left', 600); box(40, y + 15, 166, 9, DIM); box(40, y + 15, 166 * clamp(k, 0, 1), 9, col); }; row(121, 'NITROUS', d.nos, d.nosOn ? '#fff' : VOLT); row(161, 'TYRES', d.tyre, warm);
  // the music
  const L = d.levels, x0 = 436, W = 170; for (let i = 0; i < 17; i++) { const q = L ? L[Math.floor((i / 17) * L.length)] : 0, k = 3 + q * 56; box(x0 + i * 10, 84 - k, 6, k, L ? (i % 4 === 0 ? d.line : INK) : 'rgba(255,255,255,.3)'); } box(x0, 88, W, 2, DIM);
  const words = (d.track || 'Radio').split(' '), out = ['']; g.font = `700 27px ${ui.F}`; for (const q of words) { const t = out[out.length - 1] ? `${out[out.length - 1]} ${q}` : q; if (g.measureText(t).width > W && out[out.length - 1]) out.push(q); else out[out.length - 1] = t; }
  out.slice(0, 2).forEach((t, i) => T(t, x0, 110 + i * 26, 27, INK, 'left')); T(SAY[d.radio] || SAY.off, x0, 111 + Math.min(2, out.length) * 26, 19, GREY, 'left', 600);
  // the passenger's strip
  const px = SIDE[0], n = 40; for (let i = 0; i < n; i++) { const k = (i + 0.5) / n, h = 10 + 16 * k * k; box(px + 12 + i * 5.6, 47 - h, 3.8, h, k <= v ? now || (k > 0.875 ? '#ff3a36' : k > v - 0.05 ? d.line : INK) : k > 0.875 ? 'rgba(255,52,48,.42)' : DIM); }
  T(String(d.gear), px + 262, 32, 44, now || d.line); T(String(d.speed), px + 364, 32, 48, INK, 'right');
  // on the gate
  box(...GATE, '#23262c'); ['R', 'A', 'L'].forEach((k, i) => T(k, GATE[0] + 27 + i * 57, GATE[1] + 21, 34, (k === 'R' ? d.gear === 'R' : k === 'A' && d.gear !== 'R') ? '#fff' : '#9aa1ad', 'center', 700));
}

export default {
  look: (p) => { const own = (p.name === 'ROSSO' && aliseo.tint.ROSSO) || p.line || '#9cc0dc', c = (k) => new THREE.Color(own).multiplyScalar(k); return {
    dash: '#e6eefc', mood: ['#e8eeff', 0.7, 0.64, -0.43], thread: c(0.7),
    slots: { [S.GLOVE]: ['#26272c', 0.25, 0.62, FEEL.LEATHER], [SOFT]: ['#1d1d21', 0.28, 0.62, FEEL.LEATHER], [SUEDE]: ['#18181b', 0.06, 0.95, FEEL.SUEDE], [SKIN]: ['#8e1016', 0.3, 0.58, FEEL.LEATHER], [SEAT]: ['#222226', 0.2, 0.75, FEEL.PERF], [STITCH]: [c(0.62), 0.1, 0.8, 0], [B]: ['#a80f16', 0.7, 0.26, FEEL.PLAIN],
      [METAL]: ['#74777d', 0.95, 0.24, FEEL.BRUSHED], [DARK]: ['#1b1c20', 0.55, 0.42, FEEL.PLAIN], [CARBON]: ['#2b2d33', 0.65, 0.2, FEEL.WEAVE], [CARPET]: ['#1a1a1d', 0.05, 1, FEEL.CARPET], [LINING]: ['#141418', 0.4, 0.4, 0], [LED]: ['#e6efff', 0, 1, 0, 0.6], [BLUE]: ['#4fbaff', 0, 1, 0, 0.9] },
  }; }, build, face,
};
