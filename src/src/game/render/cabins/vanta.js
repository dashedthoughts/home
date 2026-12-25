// VANTA GT, the modern grand tourer. A long level pad of black leather over a dark channel that runs from door to door with one bright strip in it, tan
// leather below, the instruments in black glass under a hood of their own, and a broad bridge that comes down from the dash between the seats: the wide
// screen lying in the top of it, a row of keys, a ring with the starter in it, a short lever, knurled rollers either side, rails of woven carbon.
import { THREE, Parts, S, FEEL, skin, area, mat4, on, lin, ss, mix, fillet, rrect, inset, disc, panel, panels, panelGeo, screen, glazing } from './kit.js';
import { chair, roomMirror, doorMirror, pillar, legs, pedals } from './fittings.js';
import { wheel, cluster, centre, face, KEYS } from './vanta-wheel.js';

const { SOFT, SUEDE, GLOSS, METAL, CARBON, STITCH, LED, KNOB, LINING, RUBBER, HOT, SKIN, SEAT, CARPET, ACCENT, DARK, A, B } = S;
const X = 0.36, ROW = ['screen', 'rear', 'AUTO', 'lock', 'hazard', 'unlock', 'A/C', 'air', 'SYNC'];

const clampT = (t) => (t < 0 ? 0 : t > 1 ? 1 : t);
/** two things this cabin needs often. shape: a lozenge (r = 0), or with r the same drawn out to a blunt point at both ends. louvre: an outlet for air in that shape */
function tools(m) {
  const shape = (w, h, r) => { if (r) return fillet([[-w / 2, 0, 0.004], [-w / 2 + r, -h / 2, 0.009], [w / 2 - r, -h / 2, 0.009], [w / 2, 0, 0.004], [w / 2 - r, h / 2, 0.009], [-w / 2 + r, h / 2, 0.009]], 0.01, 2);
    const q = Math.min(w, h) / 2, flat = w >= h, half = lin(0, Math.PI, 8).map((a) => (flat ? [w / 2 - q + Math.sin(a) * q, -Math.cos(a) * q] : [Math.cos(a) * q, h / 2 - q + Math.sin(a) * q])); return [...half, ...half.map(([x, y]) => [-x, -y])]; };
  const wide = (o, y) => { let a = 9, b = -9; for (let i = 0; i < o.length; i++) { const p = o[i], q = o[(i + 1) % o.length]; if ((p[1] - y) * (q[1] - y) <= 0 && p[1] !== q[1]) { const x = p[0] + ((q[0] - p[0]) * (y - p[1])) / (q[1] - p[1]); a = Math.min(a, x); b = Math.max(b, x); } } return [a, b]; };
  const louvre = (M, o, d, { rows = [], bars = [], knobs = [], frame = METAL, split = false } = {}) => {
    m.bezel(on(M, 0, 0, 0.0014), inset(o, -0.0016), 0.0024, d * 0.5, frame, { lip: 0.002, bevel: 0.0007 }); const I = inset(o, 0.0006); m.loft([I.map(([x, y]) => [x, y, 0]), I.map(([x, y]) => [x, y, -d * 0.35]), I.map(([x, y]) => [x * 0.97, y * 0.86, -d])], GLOSS, { loop: true, M }); m.face(M, inset(o, 0.002), RUBBER, { z: -d + 0.0004 });
    const k = Math.min(1, d / 0.022), slat = fillet([[-0.012 * k, -0.0005], [-0.0015, -0.0012], [0, 0], [-0.0015, 0.0012], [-0.012 * k, 0.0005]], 0.0005, 1);
    for (const y of rows) { const [a, b] = wide(o, y); m.loft([a + 0.003, b - 0.003].map((x) => slat.map(([u, v]) => [x, y + v + u * 0.12 * Math.sign(y), u - 0.0025])), DARK, { loop: true, M, hard: 50 }); }
    for (const [a, b] of bars) m.loft([a, b].map((x) => [[-0.004, -0.0024], [0.0004, -0.0024], [0.0016, -0.0012], [0.0016, 0.0012], [0.0004, 0.0024], [-0.004, 0.0024]].map(([u, v]) => [x, v, u])), METAL, { loop: true, M, hard: 40 });
    for (const x of knobs) m.turn(on(M, x, 0, -0.004), [[0.0052, 0], [0.0052, 0.006], [0.0082, 0.0068, METAL], [0.0082, 0.0135, B], [0.0074, 0.015, METAL], [0.0001, 0.0148, METAL]], METAL, { seg: 16 });
    if (split) m.plate(on(M, 0, 0, 0.0018), rrect(0.018, 0.0085, 0.002, 2), 0.004, METAL, { bevel: 0.0006 }); };
  const mark = (M, w, h, slot) => m.face(M, [[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]], slot); // what is printed on a key
  const tab = (M, w, h, { slot = GLOSS, out = 0.0018, gap = 0.0009 } = {}) => { mark(on(M, 0, 0, 0.0002), w, h, RUBBER); const q = (d, z) => [[-w / 2 + d, -h / 2 + d, z], [w / 2 - d, -h / 2 + d, z], [w / 2 - d, h / 2 - d, z], [-w / 2 + d, h / 2 - d, z]]; m.loft([q(gap, 0), q(gap, out - 0.0005), q(gap + 0.0007, out)], slot, { loop: true, M }); mark(on(M, 0, 0, out), w - (gap + 0.0007) * 2, h - (gap + 0.0007) * 2, slot); }; // a small flat key
  return { shape, louvre, mark, tab };
}

function build(D) {
  const m = new Parts(D.eye), w = new Parts([0, 0.34, 0.5]), scr = panels(), mir = panels(), [by, bz] = D.base, [hy, hz] = D.head;

  // everything hangs on the glass and the wheel: up() carries a height with the foot of the windscreen, Z a place with the wheel
  const Y = by - 0.735, Z = D.wheel[2] + 0.142, up = (y) => y + Y * ss(0.42, 0.68, y), WD = D.wb + 0.045;
  const { louvre, shape, mark, tab } = tools(m);

  // ---- the dash. A long level pad of black leather, a stitched lip under it, a dark channel from door to door with one bright strip in it,
  // a ledge of tan leather below, the glovebox curling back to the knees
  const wrap = (x) => ss(0.52, WD, Math.abs(x)) ** 1.4, lip = (x) => -0.392 + Z + 0.07 * wrap(x), drop = (x) => -0.012 * wrap(x), mid = (x) => ss(0.186, 0.156, Math.abs(x));
  const JOIN = X - 0.12, cornersL = (x) => { const l = lip(x), h = drop(x), c = 0.075 * mid(x); return [
    [by - 0.004, bz - 0.006, 0], [up(0.771) + h, -0.56 + Z, 0.12], [up(0.765) + h, l - 0.014, 0.024], [up(0.745) + h, l, 0.01], [up(0.74) + h, l - 0.009, 0.002], [up(0.736) + h, l - 0.004, 0.003], [up(0.7165) + h, l + 0.004, 0.006], [up(0.712) + h, l - 0.036, 0.003], [up(0.671) + h, l - 0.04, 0.003],
    [up(0.667) + h, l + 0.006 - c, 0.005], [up(0.655) + h, l + 0.019 - c, 0.012], [up(0.617), l + 0.012 - c, 0.006], [up(0.612), l - 0.004 - c, 0.002], [up(0.606), l + 0.004 - c, 0.004], [up(0.55), l + 0.012 - c, 0.05], [0.45, l - 0.04 - c * 0.5, 0.06], [0.34, -0.5 + Z, 0]]; };
  const cornersR = (x) => { const l = lip(x), h = drop(x), k = ss(JOIN, JOIN + 0.1, x), L = cornersL(x); return [
    [by - 0.004, bz - 0.006, 0], [up(0.771) + h, -0.56 + Z, 0.12], [up(0.765) + h, l - 0.014, 0.024], [up(0.745) + h, l, 0.01], [up(0.74) + h, l - 0.009, 0.002], [up(0.736) + h, l - 0.004, 0.003], [up(0.715) + h, l + 0.004, 0.02], [up(0.7) + h, l + 0.006, 0.01], [up(0.626) + h, l + 0.014, 0.006],
    [up(0.622) + h, l + 0.034, 0.005], [up(0.608) + h, l + 0.04, 0.01], [up(0.59), l + 0.024, 0.006], [up(0.585), l + 0.004, 0.002], [up(0.58), l + 0.012, 0.004], [up(0.545), l + 0.012, 0.03], [0.45, l - 0.03, 0.06], [0.34, -0.5 + Z, 0]].map((q, i) => q.map((v, j) => mix(L[i][j], v, k))); }; // behind the wheel the channel runs out into plain leather, and the ledge drops under the outlet
  const round = (f) => (x) => fillet(f(x), 0.01, 2, false).map(([y, z]) => [x, y, z]), sectL = round(cornersL), sectR = round(cornersR);
  const xl = [...lin(-WD, -0.56, 5), -0.44, -0.3, -0.2, -0.186, -0.171, -0.156, -0.08, 0, 0.08, 0.156, 0.171, 0.186, JOIN], xr = [JOIN, JOIN + 0.035, JOIN + 0.065, JOIN + 0.1, 0.46, ...lin(0.57, WD, 5)], rowL = xl.map(sectL), rowR = xr.map(sectR), ref = sectL(0.3), N = ref.length;
  const hgt = (r, i) => (r[i][1] + r[Math.min(N - 1, i + 1)][1]) / 2, matL = (i) => { const y = hgt(ref, i), z = (ref[i][2] + ref[Math.min(N - 1, i + 1)][2]) / 2 - lip(0.3); return y > up(0.7135) ? SOFT : y > up(0.6695) || (y > up(0.6665) && z < 0) ? GLOSS : y > up(0.615) ? SKIN : SOFT; };
  const refR = sectR(0.5), matR = (i) => { const y = hgt(refR, i); return y > up(0.6235) ? SOFT : y > up(0.5865) ? SKIN : SOFT; };
  m.loft(rowL, matL); m.loft(rowR, matR);
  const dL = skin(rowL, xl), dR = skin(rowR, xr), find = (r, y, from = 0) => { for (let i = from; i < N - 1; i++) if (r[i + 1][1] <= y && r[i][1] >= y) return i + (r[i][1] - y) / (r[i][1] - r[i + 1][1] || 1); return from; }, top = ref.findIndex((q, i) => i > 1 && q[1] < up(0.768));
  { const a = find(ref, up(0.728), top), b = find(refR, up(0.727), top); // the rows of thread: along the edge of the pad and along the ledge, and the long seam down the middle of the top
    m.seam(m.trace(dL, [[-WD + 0.02, a], [JOIN, a]], 24), SOFT, { two: false, w: 0.008 }); m.seam(m.trace(dR, [[JOIN, b], [WD - 0.02, b]], 14), SOFT, { two: false, w: 0.008 });
    m.seam(m.trace(dL, [[0, 0.05], [0, top - 1]], 12), SOFT); }
  m.gap(m.trace((x, k) => [x, by + 0.0035 + 0.006 * k, bz + 0.085 + 0.02 * k], [[-0.62, 0], [0.62, 0]], 12), 0.011); // where the air for the glass comes out
  // the bright strip, and the air: a long lozenge in the middle with two outlets, a short one at the far end, a tall six sided one beside the wheel
  const SY = up(0.6925), turnAt = (x) => Math.atan2(lip(x - 0.004) - lip(x + 0.004), 0.008), blade = fillet([[-0.004, -0.0036], [0.0015, -0.0036], [0.0042, 0], [0.0015, 0.0036], [-0.004, 0.0036]], 0.001, 1), farX = -WD + 0.115;
  for (const [a, b, n] of [[farX + 0.066, -0.138, 14], [0.138, JOIN + 0.05, 5], [-WD + 0.005, farX - 0.066, 4]]) m.loft(lin(a, b, n).map((x) => blade.map(([u, v]) => [x, SY + drop(x) + v, lip(x) - 0.001 + u])), METAL, { loop: true, hard: 50 });
  louvre(mat4(0, SY, lip(0) - 0.0005), shape(0.272, 0.0385, 0), 0.028, { rows: [-0.0105, 0.0105], bars: [[-0.128, -0.068], [-0.042, 0.042], [0.068, 0.128]], knobs: [-0.055, 0.055], split: true });
  louvre(mat4(farX, SY + drop(farX), lip(farX) - 0.0005, 0, turnAt(farX)), shape(0.14, 0.036, 0), 0.026, { rows: [-0.01, 0.01], bars: [[-0.064, -0.014], [0.014, 0.064]], knobs: [0] });
  { const x = Math.min(D.wheel[0] + 0.268, WD - 0.165), q = dR(x, find(refR, up(0.668), top)), M = mat4(x, up(0.667) + drop(x), q[2] + 0.0125, -0.09, turnAt(x)), o = shape(0.174, 0.066, 0.033);
    m.loft([[-0.011, -0.014], [-0.006, -0.0035], [0, 0.0004]].map(([d, z]) => inset(o, d).map(([a, b]) => [a, b, z])), SOFT, { loop: true, M }); louvre(M, o, 0.011, { rows: [-0.021, -0.0105, 0.0105, 0.021], bars: [[-0.08, -0.012], [0.012, 0.08]], knobs: [0], frame: GLOSS });
    m.plate(on(M, 0, -0.03, 0.0008), rrect(0.112, 0.005, 0.002, 2), 0.003, CARBON, { bevel: 0.0006 }); // its lower lip
    // the lamp switch under it
    const L = mat4(x - 0.012, up(0.546), lip(x) + 0.0155, -0.04, turnAt(x)), p = rrect(0.128, 0.046, 0.012, 4); m.bezel(on(L, 0, 0, 0.0004), inset(p, -0.003), 0.0032, 0.006, SOFT, { lip: 0.001 }); m.plate(L, p, 0.005, GLOSS, { bevel: 0.0012 }); m.turn(on(L, 0.004, -0.002, 0), [[0.0225, 0], [0.0222, 0.003], [0.0205, 0.0065, METAL], [0.0195, 0.0072, METAL], [0.018, 0.0066], [0.0001, 0.0058]], GLOSS, { seg: 24 }); mark(on(L, 0.004, 0.012, 0.0068), 0.0016, 0.006, KNOB);
    for (const [a, b] of [[-0.047, 0.01], [-0.047, -0.01], [0.049, 0.01], [0.049, -0.01]]) { tab(on(L, a, b, 0.0002), 0.022, 0.015, { out: 0.0016 }); mark(on(L, a, b, 0.002), 0.007, 0.0018, KNOB); } }
  { const x = WD - 0.054, q = dR(x, find(refR, up(0.675), top)), M = mat4(x, up(0.678) + drop(x), q[2] + 0.003, -0.05, turnAt(x) - 0.1), o = shape(0.024, 0.066, 0); m.plate(M, o, 0.012, GLOSS, { bevel: 0.0026 }); m.plate(on(M, 0, 0, 0.0003), inset(o, 0.0065), 0.0006, RUBBER, { bevel: 0.0003 }); } // the small oval that clears the side glass
  { // the glovebox: its gap, its catch
    const y0 = find(ref, up(0.6), top), g = [[-0.21, y0], [-0.215, y0 + 1.2], [-0.23, N - 2.2]]; m.gap(m.trace(dL, g, 8)); m.key(mat4(-0.245, up(0.588), lip(-0.245) + 0.0085, -0.05, 0), 0.034, 0.014, { slot: METAL, out: 0.0016, r: 0.004 }); }
  // small dark pods on the pad: one in the middle, one in the far corner
  const pod = (x, z, w, d, h) => { const q = (zz) => mix(by, up(0.77), ss(0, 1, clampT((zz - bz) / (-0.45 + Z - bz)) * 1.15)), M = mat4(x, q(z) + 0.001, z, -Math.PI / 2 + 0.05), o = shape(w, d, 0); m.contact(M, o, SOFT, 0.014, 0.8); m.loft([[0, -0.006], [0, h * 0.6], [0.002, h], [0.006, h], [0.008, h - 0.003]].map(([k, zz]) => inset(o, k).map(([a, b]) => [a, b, zz])), GLOSS, { loop: true, M }); m.face(M, inset(o, 0.008), RUBBER, { z: h - 0.003 }); for (const k of [-1, 0, 1]) m.box(x + k * w * 0.2, q(z) + h - 0.001, z, 0.002, 0.002, d * 0.5, DARK); };
  pod(0, mix(bz, -0.4 + Z, 0.36), 0.105, 0.05, 0.007); pod(-WD + 0.16, mix(bz, -0.4 + Z, 0.36), 0.07, 0.042, 0.007);

  const glass = cluster(m, scr, D); // the instruments under their hood, and the column

  // ---- the bridge: one slope from the channel down to between the seats. The screen lies in the top of it, then the row of keys, then the board
  // with the ring, the lever and the rollers. A rail runs down each side, woven inside, leather outside
  const C0 = [up(0.6685), -0.414 + Z], C1 = [up(0.591), -0.333 + Z], C2 = [up(0.577), -0.3135 + Z], C3 = [up(0.482), -0.075 + Z], C4 = [up(0.463), -0.02 + Z], END = 0.03 + Z;
  const way = (a, b) => ({ L: Math.hypot(b[0] - a[0], b[1] - a[1]), rx: -Math.atan2(b[1] - a[1], a[0] - b[0]), M(x, t, h = 0) { const l = this.L; return on(mat4(x, mix(a[0], b[0], t / l), mix(a[1], b[1], t / l), this.rx), 0, 0, h); } }), W1 = way(C0, C1), W2 = way(C1, C2), W3 = way(C2, C3); // t = metres down the slope
  const prof = ([y, z], w, h, out = 0) => { const l = w + 0.034 + out; return fillet([[-l + 0.012, 0.2], [-l + 0.006, y - 0.17, 0.02], [-l + 0.02, y - 0.075, 0.016], [-l + 0.004, y - 0.05 + h * 0.5, 0.01], [-l, y - 0.02 + h * 0.7, 0.012], [-l + 0.006, y + h, 0.009], [-w - 0.015, y + h + 0.001, 0.003], [-w - 0.012, y + h - 0.003, 0.002], [-w - 0.002, y + 0.004, 0.003], [-w, y, 0.002], [w, y, 0.002], [w + 0.002, y + 0.004, 0.003], [w + 0.012, y + h - 0.003, 0.002], [w + 0.015, y + h + 0.001, 0.003], [l - 0.006, y + h, 0.009], [l, y - 0.02 + h * 0.7, 0.012], [l - 0.004, y - 0.05 + h * 0.5, 0.01], [l - 0.02, y - 0.075, 0.016], [l - 0.006, y - 0.17, 0.02], [l - 0.012, 0.2]], 0.01, 2, false).map(([x, yy]) => [x, yy, z]); };
  { const mixP = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t)], rows = [prof([C0[0] + 0.001, C0[1] - 0.014], 0.139, -0.002, 0.02), prof(C0, 0.139, -0.001, 0.024), prof(mixP(C0, C1, 0.33), 0.1385, 0.008, 0.026), prof(mixP(C0, C1, 0.66), 0.1375, 0.0165, 0.013), prof(C1, 0.136, 0.022, 0.003), prof(C2, 0.134, 0.022), prof(mixP(C2, C3, 0.33), 0.128, 0.018), prof(mixP(C2, C3, 0.66), 0.121, 0.018), prof(C3, 0.114, 0.02), prof(mixP(C3, C4, 0.5), 0.111, 0.027), prof(C4, 0.108, 0.036), prof([C4[0] + 0.004, END], 0.106, 0.034)], q = rows[6], n = q.length;
    m.loft(rows, (i) => { const x = Math.abs((q[i][0] + q[Math.min(n - 1, i + 1)][0]) / 2); return x < 0.1275 ? GLOSS : x < 0.1415 && (q[i][1] + q[Math.min(n - 1, i + 1)][1]) / 2 > mix(C2[0], C3[0], 0.33) ? CARBON : SKIN; });
    const zs = rows.map((r) => r[0][2]), f = skin(rows, zs), i0 = q.findIndex((p) => p[0] > -0.128 - 0.0195), i1 = n - 1 - i0; for (const i of [i0 - 0.7, i1 + 0.7]) m.seam(m.trace(f, [[zs[1], i], [END - 0.004, i]], 16), SKIN, { two: false, w: 0.008 });
    // on each flank, down by the knee, the black oval with the keys that move the seat
    for (const s of [-1, 1]) { const M = mat4(s * 0.146, 0.385, -0.2 + Z, 0, s * Math.PI / 2 - s * 0.06), o = shape(0.112, 0.046, 0); m.plate(on(M, 0, 0, 0.004), o, 0.012, GLOSS, { bevel: 0.003 }); m.plate(on(M, -0.012, 0.003, 0.009, 0, 0, 0.1), rrect(0.04, 0.009, 0.004, 3), 0.006, METAL, { bevel: 0.0015 }); m.plate(on(M, 0.03, 0.002, 0.009, 0, 0, -0.15), rrect(0.009, 0.024, 0.004, 3), 0.006, METAL, { bevel: 0.0015 }); } }
  centre(m, scr, W1.M(0, W1.L * 0.49, 0.0024), 0.243);
  m.plate(W2.M(0, W2.L * 0.5, 0.0026), rrect(0.2556, 0.0176, 0.0018, 2), 0.004, DARK, { bevel: 0.0008 }); // the nine keys, one strip with cuts in it
  ROW.forEach((k, i) => { const M = W2.M((i - 4) * 0.0283, W2.L * 0.5, 0.0029); if (i) mark(on(M, -0.01415, 0, 0), 0.0009, 0.0166, RUBBER); panel(scr, M, 0.0205, 0.0156, area(...KEYS[k])); });
  const icon = (M, k, w) => panel(scr, M, w, (w * (KEYS[k][3] + 2)) / (KEYS[k][2] + 2), area(...KEYS[k])); // the little pictures printed on the keys
  { // the board: two raised wings and the strip between them
    const wing = (s) => { const o = fillet([[0.034, -W3.L + 0.018], [0.0985, -W3.L + 0.018], [0.1205, -0.008], [0.034, -0.008]].map(([a, b]) => [a * s, b, 0.005]), 0.005, 2); return s < 0 ? o.reverse() : o; }, B0 = W3.M(0, 0, 0.0014);
    for (const s of [-1, 1]) { m.plate(B0, wing(s), 0.003, CARBON, { bevel: 0.001 }); m.bezel(on(B0, 0, 0, 0.0001), inset(wing(s), -0.0012), 0.0014, 0.003, METAL, { lip: 0.0004, bevel: 0.0002 });
      const c = s * 0.0735; for (const k of [0, 1]) { const y = -0.034 - k * 0.0335, F = on(B0, c, y, 0); m.face(F, rrect(0.038, 0.021, 0.0025, 2), RUBBER, { z: 0.0003 }); m.turn(on(F, -0.0155, 0, 0.0005, 0, Math.PI / 2), [[0.0001, 0, METAL], [0.0074, 0, METAL], [0.0078, 0.0032, METAL], [0.0074, 0.0036, METAL], [0.0074, 0.0274, B], [0.0078, 0.0278, METAL], [0.0074, 0.031, METAL], [0.0001, 0.031, METAL]], METAL, { seg: 12 }); icon(on(F, 0, 0.0158, 0.0004), ['TEMP', k ? (s < 0 ? 'FAN' : 'VOLUME') : 'TEMP'][k], 0.024); }
      for (const k of [-1, 1]) { const F = on(B0, c + k * 0.0105, -0.0905, 0); tab(F, 0.0195, 0.0135); icon(on(F, 0, 0, 0.002), k < 0 ? 'heat' : 'cool', 0.0125); }
      for (let k = 0; k < 4; k++) { const F = on(B0, s * (0.0725 - k * 0.0028), -0.1145 - k * 0.0168, 0, 0, 0, s * -0.09); tab(F, 0.034, 0.0155); icon(on(F, 0, 0, 0.002), ['damper', 'pipe', 'slip', 'park'][k], 0.0115); } }
    // the ring that picks the mode with the starter in it, and the short lever behind it
    { const F = on(B0, 0, -0.033, 0); m.contact(F, disc(0.0285, 20), GLOSS, 0.008, 0.8); m.turn(F, [[0.0285, 0], [0.0282, 0.0024], [0.027, 0.0036], [0.027, 0.0135, B], [0.0262, 0.0152, METAL], [0.0215, 0.0158, METAL], [0.0202, 0.0122, METAL], [0.0195, 0.0122, RUBBER], [0.0184, 0.015, DARK], [0.0001, 0.0146, DARK]], METAL, { seg: 28 }); icon(on(F, 0, 0, 0.0151), 'START', 0.026); }
    { const F = on(B0, 0, -0.0815, 0); m.plate(on(F, 0, -0.004, 0.0004), rrect(0.056, 0.05, 0.004, 3), 0.001, RUBBER, { bevel: 0.0004 }); m.sweep([[0, -0.006, 0, 1], [0, -0.004, 0.012, 0.94], [0, 0, 0.02, 0.9]].map(([a, b, c, k]) => [...new THREE.Vector3(a, b, c).applyMatrix4(F).toArray(), k]), rrect(0.028, 0.018, 0.004, 2), DARK, { n: 4, up: [1, 0, 0] });
      const G = on(F, 0, 0, 0.026, 0.12), side = fillet([[-0.016, -0.0095], [0.013, -0.0125], [0.0195, -0.002], [0.016, 0.0095], [-0.012, 0.011], [-0.0185, 0.003]], 0.006, 3); m.loft([[-0.0262, 0.8], [-0.0255, 0.93], [-0.0235, 1], [0.0235, 1], [0.0255, 0.93], [0.0262, 0.8]].map(([x, k]) => side.map(([y, z]) => [x, y * k, z * k])), SKIN, { loop: true, M: G }); for (const s of [-1, 1]) m.face(on(G, s * 0.0262, 0, 0, 0, s * Math.PI / 2), side.map(([y, z]) => [-s * z * 0.8, y * 0.8]).reverse(), METAL, { z: 0.0001 });
      m.loft([[-0.0215, 1.02], [0.0215, 1.02]].map(([x, k]) => fillet([[-0.0135, 0.0095], [0.0125, 0.0095], [0.0125, 0.0112], [-0.0125, 0.0123]], 0.001, 1).map(([y, z]) => [x, y * k, z * k])), METAL, { loop: true, M: G }); }
    { const y = -0.1275; m.key(on(B0, -0.0165, y, -0.0004), 0.024, 0.026, { slot: GLOSS, out: 0.0024, r: 0.002 }); icon(on(B0, -0.0165, y, 0.0022), 'P', 0.014); m.plate(on(B0, 0.0165, y, 0), rrect(0.024, 0.03, 0.002, 2), 0.0014, DARK, { bevel: 0.0004 }); [0, 1, 2].forEach((k) => icon(on(B0, 0.0165, y + (1 - k) * 0.0095, 0.0003), 'RND'[k], 0.0095)); m.plate(on(B0, 0, -0.1505, 0.0002), rrect(0.058, 0.0115, 0.0025, 2), 0.0014, DARK, { bevel: 0.0005 }); icon(on(B0, 0, -0.1505, 0.0004), 'gt', 0.022); }
    { const a = -0.1605, b = -W3.L + 0.004, h = a - b, F = on(B0, 0, (a + b) / 2, 0.0004); m.plate(F, rrect(0.062, h, 0.004, 3), 0.002, GLOSS, { bevel: 0.0008 }); m.plate(on(F, 0, h / 2 - 0.009, 0.003), rrect(0.052, 0.015, 0.003, 3), 0.003, METAL, { bevel: 0.001 }); m.plate(on(F, 0, -0.008, 0.0004), rrect(0.0022, h - 0.02, 0.0008, 1), 0.0006, METAL, { bevel: 0.0002 }); } } // the lid of the tray, with its bright line
  // the armrest: a frame of leather, and a lid quilted in diamonds
  { const zz = [0.004, 0.01, 0.03, 0.09, 0.2, 0.4, 0.6, 0.85].map((z) => z + Z), y = (z) => 0.507 + 0.008 * ss(0, 0.2, z - Z), fr = (z, k) => { const w = 0.142 - 0.0015 * (z < 0.02 + Z), Yt = y(z) - k; return fillet([[-w + 0.01, 0.2], [-w + 0.004, 0.36, 0.02], [-w, Yt - 0.03, 0.014], [-w + 0.006, Yt - 0.002, 0.012], [-0.112, Yt, 0.003], [-0.108, Yt - 0.008, 0.002], [0.108, Yt - 0.008, 0.002], [0.112, Yt, 0.003], [w - 0.006, Yt - 0.002, 0.012], [w, Yt - 0.03, 0.014], [w - 0.004, 0.36, 0.02], [w - 0.01, 0.2]], 0.01, 2, false).map(([x, yy]) => [x, yy, z]); }; m.loft(zz.map((z, j) => fr(z, j ? 0 : 0.008)), SKIN);
    m.loft([0.2, y(Z) - 0.004].map((yy) => [[-0.13, yy, 0.004 + Z], [0.13, yy, 0.004 + Z]]), SKIN); const w = 0.105, z0 = 0.014 + Z, z1 = 0.4595 + Z, U = w / 4, V = 0.0405, fold = (x, z) => { const a = x / U, b = (z - z0) / V; return Math.min(Math.abs(Math.sin(((a + b) * Math.PI) / 2)), Math.abs(Math.sin(((a - b) * Math.PI) / 2))); };
    const edge = (x, z) => clampT(Math.min(w - Math.abs(x), z - z0) / 0.012), lid = (x, z) => [x, y(z) - 0.013 + edge(x, z) * (0.015 + 0.0052 * fold(x, z) ** 0.7) + 0.004 * (1 - (x / w) ** 2), z];
    { const nx = 16, nz = 22, st = m.c, e = 0.004; for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { const x = -w + (i * w) / 8, z = z0 + (j * V) / 2, d = [lid(x + e, z)[1] - lid(x - e, z)[1], lid(x, z + e)[1] - lid(x, z - e)[1]], l = Math.hypot(d[0], d[1], e * 2); m.put(lid(x, z), [-d[0] / l, (e * 2) / l, -d[1] / l], SKIN, [0, 0, 0]); }
      for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = st + j * (nx + 1) + i, b = a + 1, c = a + nx + 2, q = a + nx + 1; if ((i + j + 1) % 4 === 0 || (i + j) % 2 === 0 && (i - j + 400) % 4 !== 0) m.i.push(a, q, b, b, q, c); else m.i.push(a, q, c, a, c, b); } }
    for (let k = -4; k < 7; k++) for (const s of [-1, 1]) { const g = (t) => { const x = -w + 0.012 + t * (2 * w - 0.024); return [x, z0 + ((s * x) / U + k * 2) * V]; }, ok = [...Array(17)].map((_, i) => i / 16).filter((t) => { const z = g(t)[1]; return z > z0 + 0.01 && z < z1 - 0.004; }); if (ok.length > 2) m.seam(m.trace((x, z) => lid(x, z), [g(ok[0]), g(ok[ok.length - 1])], 9), SKIN, { two: false, w: 0.005, lift: 0.0009 }); }
    m.plate(mat4(0, y(Z) - 0.001, 0.016 + Z, -Math.PI / 2 + 0.3), rrect(0.07, 0.016, 0.004, 3), 0.004, METAL, { bevel: 0.0012 }); } // the tab that lifts it

  // ---- the doors: black leather above, one thin blade of metal sweeping up to the pull, a padded shelf of tan leather, a bin at the foot
  const belt = by + 0.04, dw = WD - 0.805, door = (z) => { const f = ss(-0.5, -0.2, z - Z); return fillet([[0.812, belt - 0.006], [0.806, belt, 0.004], [0.75 - 0.004 * f, belt - 0.004, 0.018], [0.7465, belt - 0.035, 0.016], [0.764, belt - 0.075, 0.03], [0.773, up(0.655), 0.03], [0.774, 0.58, 0.02], [0.778, 0.5, 0.03], [0.776, 0.4, 0.02], [0.75, 0.375, 0.008], [0.746, 0.3, 0.02], [0.75, 0.2]], 0.01, 2, false).map(([x, y]) => [x + dw, y]); };
  const zs = [-0.66, -0.52, -0.4, -0.3, -0.2, -0.05, 0.3, 1.1].map((z) => z + Z), dn = door(0), nD = dn.length, what = (i) => { const y = (dn[i][1] + dn[i + 1][1]) / 2; return y > 0.37 ? SOFT : CARPET; };
  for (const s of [-1, 1]) {
    const card = zs.map((z) => door(z).map(([x, y]) => [s * x, y, z])), f = skin(card, zs), at = (y) => { for (let i = 1; i < nD - 1; i++) if (dn[i + 1][1] <= y) return i + (dn[i][1] - y) / (dn[i][1] - dn[i + 1][1] || 1); return 1; };
    m.loft(card, what); m.seam(m.trace(f, [[-0.5 + Z, at(belt - 0.03)], [1, at(belt - 0.03)]], 18), SOFT, { two: false, w: 0.008 }); m.gap(m.trace(f, [[-0.52 + Z, at(belt - 0.045)], [-0.515 + Z, at(0.56)], [-0.5 + Z, at(0.42)]], 10));
    // the blade: it rises from behind you to the pull at its front end, and grows as it goes
    const by0 = (z) => mix(0.612, up(0.694), ss(1.0, -0.36, z - Z) ** 0.9), bl = lin(-0.4, 1.0, 14).map((z) => z + Z), half = (z) => 0.0035 + 0.0045 * ss(0.5, -0.3, z - Z), upx = (z, y, o) => { const p = f(z, at(y)); return [p[0] - s * o, p[1], p[2]]; };
    m.loft(bl.map((z) => { const y = by0(z), h = half(z); return [upx(z, y + h, 0.0002), upx(z, y + h * 0.8, 0.0045), upx(z, y - h * 0.2, 0.006), upx(z, y - h * 0.9, 0.0035), upx(z, y - h, 0.0002)]; }), METAL, { hard: 30 }); m.band(m.trace((z, t) => upx(z, by0(z) - half(z) - 0.0035 - 0.002 * t, 0), [[-0.4 + Z, 0], [1 + Z, 0]], 20), 0.006, RUBBER, { dark: 0.8 });
    { const z = -0.315 + Z, y = by0(z), p = f(z, at(y)), M = mat4(p[0] - s * 0.001, y, z, 0, -s * Math.PI / 2, -s * 0.05), o = shape(0.13, 0.034, 0); m.plate(M, o, 0.002, GLOSS, { bevel: 0.0006 }); m.bezel(on(M, 0, 0, 0.0012), inset(o, -0.0014), 0.0016, 0.004, METAL, { lip: 0.001, bevel: 0.0004 }); m.sweep([[-0.05, 0.002, 0.004, 0.9], [-0.03, 0.003, 0.012, 1], [0.02, 0.002, 0.016, 1], [0.05, 0, 0.006, 0.8]].map(([a, b, c, k]) => [...new THREE.Vector3(a, b, c).applyMatrix4(M).toArray(), k]), rrect(0.016, 0.005, 0.002, 1), METAL, { n: 5, up: [0, 1, 0] }); }
    // the shelf, with a long soft edge, and the switches in an oval at its front
    const sx = (k) => s * (0.782 + dw - k), shelfY = (z) => up(0.556) + 0.03 * ss(0.0, 0.55, z - Z), g = (z) => ss(-0.33, -0.2, z - Z), shelf = [-0.33, -0.32, -0.3, -0.27, -0.22, -0.14, 0, 0.25, 0.55, 1.05].map((z) => z + Z).map((z) => { const w = 0.03 + 0.062 * g(z), y = shelfY(z), t = 0.02 + 0.026 * g(z); return fillet([[0, y + 0.002], [w * 0.8, y, 0.012], [w, y - 0.012, 0.014], [w - 0.006, y - t, 0.014], [w * 0.5, y - t - 0.02, 0.02], [0, y - t - 0.055]], 0.01, 3, false).map(([k, yy]) => [sx(k), yy, z]); });
    const sh = skin(shelf, shelf.map((r) => r[0][2])); m.loft(shelf, SKIN, { hard: 70 }); { const r = shelf[0], c = [r[0][0], shelfY(-0.33 + Z) - 0.02, r[0][2] - 0.008]; m.loft([r, r.map(() => c)], SKIN, { hard: 180 }); } m.seam(m.trace(sh, [[-0.28 + Z, 1.5], [1, 1.5]], 18), SKIN, { two: false, w: 0.008 });
    { const z = -0.165 + Z, y = shelfY(z), M = mat4(sx(0.046), y + 0.0024, z, -Math.PI / 2, 0, s * 0.06), o = shape(0.044, 0.1, 0); m.contact(M, o, SKIN, 0.008, 0.6); m.plate(on(M, 0, 0, 0.0016), o, 0.005, GLOSS, { bevel: 0.0016 }); for (const k of [-1, 1]) m.key(on(M, k * 0.0095, 0.012, 0.0014), 0.016, 0.026, { slot: DARK, out: 0.003, r: 0.004 }); m.turn(on(M, 0, -0.026, 0.0014), [[0.0085, 0], [0.0085, 0.002], [0.0076, 0.0032], [0.0001, 0.0026]], METAL, { seg: 16 }); }
    // quilting on the pad above the shelf, the bin below, the loudspeaker in front
    { const tall = (z) => Math.min(by0(z) - 0.02, shelfY(z) + 0.008 + 0.068 * ss(-0.02, 0.3, z - Z)), q = (z, y) => upx(z, y, 0.0004), Q = lin(0.02, 0.72, 9).map((z) => z + Z); m.loft(Q.map((z, j) => { const e = j === 0 || j === 8 ? 0 : 1, a = shelfY(z), b = tall(z); return [q(z, a), upx(z, a + (b - a) * 0.1, 0.006 * e), upx(z, mix(a, b, 0.5), 0.009 * e), upx(z, b - (b - a) * 0.1, 0.006 * e), q(z, b)]; }), SKIN, { hard: 70 }); const pf = (z, t) => { const a = shelfY(z), b = tall(z); return upx(z, mix(a, b, t), 0.0085); }; for (let k = 2; k < 13; k++) for (const d of [-1, 1]) { const za = 0.05 + k * 0.056 + Z, zb = za + d * 0.056; if (Math.min(za, zb) < 0.03 + Z || Math.max(za, zb) > 0.71 + Z) continue; m.seam(m.trace(pf, [[za, 0.12], [zb, 0.88]], 2), SKIN, { two: false, w: 0.0055, lift: 0.0012 }); } }
    { const z = -0.37 + Z, p = f(z, at(0.52)), M = mat4(p[0] - s * 0.001, 0.505, z, 0, -s * Math.PI / 2), o = shape(0.15, 0.1, 0.05); m.plate(on(M, 0, 0, 0.002), o, 0.004, A, { bevel: 0.001 }); }
    { const w = 0.05, zz = lin(-0.24, 0.8, 7).map((z) => z + Z); m.loft(zz.map((z, j) => { const k = j ? 1 : 0.4; return fillet([[0, 0.42], [w * k * 0.9, 0.424, 0.004], [w * k, 0.418, 0.004], [w * k * 0.8, 0.3, 0.02], [w * 0.3 * k, 0.25]], 0.004, 2, false).map(([a, y]) => [sx(a), y, z]); }), SOFT); }
    // the pillar, and the rail over the door in one line with it
    pillar(m, [[s * (D.wb + 0.012), by - 0.025, bz + 0.02, 1.25], [s * mix(D.wb, D.wt, 0.45), mix(by, hy, 0.5) + 0.004, mix(bz, hz, 0.47), 1], [s * (D.wt + 0.02), hy + 0.012, hz + 0.02, 1.15], [s * (D.wt + 0.04), hy + 0.036, hz + 0.3, 1.5]], 0.029, 0.046, SOFT, { r: 0.009, n: 12 });
    m.sweep([[s * (D.wt + 0.036), hy + 0.034, hz + 0.2, 1], [s * (D.wt + 0.05), hy + 0.034, hz + 0.6, 1], [s * (D.wt + 0.05), hy + 0.01, hz + 1.3, 1]], rrect(0.046, 0.04, 0.012, 3), LINING, { n: 6 });
    doorMirror(m, mir, s, [D.wb + 0.205, by + 0.113, -0.67 + Z], 0.17, 0.092, [0.79, belt - 0.004, -0.6 + Z], { ry: 0.3, arm: RUBBER, chord: 0.016 });
  }

  // ---- overhead: a dark lining, two visors lying in it, the lamp console between them, the mirror under its shroud
  const roofAt = (x, z) => hy + 0.022 * (1 - (x / (D.wt + 0.05)) ** 2) + 0.045 * ss(0, 0.3, z - hz) - 0.03 * ss(0.5, 1.3, z - hz);
  m.loft([-0.03, -0.012, 0.02, 0.07, 0.14, 0.24, 0.45, 0.8, 1.3].map((dz, j) => lin(-1, 1, 13).map((u) => [u * (D.wt + 0.05), roofAt(u * (D.wt + 0.05), hz + dz) + (j === 0 ? 0.014 : 0), hz + dz])), (i) => (i < 0 ? RUBBER : LINING));
  for (const x of [-0.31, 0.33]) { const M = mat4(x, roofAt(x, hz + 0.085) - 0.0035, hz + 0.085, Math.PI / 2 - 0.2); m.plate(M, rrect(0.3, 0.115, 0.014, 4), 0.006, LINING, { bevel: 0.002 }); }
  { const M = mat4(0, roofAt(0, hz + 0.1) - 0.003, hz + 0.1, Math.PI / 2 - 0.16); m.plate(on(M, 0, 0, 0.004), rrect(0.12, 0.13, 0.02, 5), 0.012, DARK, { bevel: 0.003 }); for (const s of [-1, 1]) { m.plate(on(M, s * 0.032, -0.012, 0.0046), rrect(0.034, 0.03, 0.008, 3), 0.001, KNOB, { bevel: 0.0003 }); tab(on(M, s * 0.018, 0.034, 0.004), 0.03, 0.016); } }
  roomMirror(m, mir, mat4(0.03, hy - 0.045, hz - 0.15, 0.08, 0.4), 0.19, 0.05, [0.012, hy + 0.004, hz - 0.17], { r: 0.012, d: 0.022, edge: 0.004 });
  { const B1 = mat4(0.006, hy + 0.002, hz - 0.13, Math.PI / 2 - 0.36); m.plate(on(B1, 0, 0, 0.018), rrect(0.07, 0.085, 0.016, 3), 0.03, DARK, { bevel: 0.006 }); } // the box behind it that watches the road

  // ---- seats in one tall piece, floor, the wall in front of the feet, the legs
  const seat = [[0.385, 0.02, 0.195, 0.03, 0.05], [0.425, 0.085, 0.21, 0.052, 0.07], [0.4, 0.3, 0.214, 0.075, 0.08], [0.41, 0.46, 0.218, 0.085, 0.07], [0.56, 0.575, 0.238, 0.115, 0.055], [0.74, 0.645, 0.258, 0.115, 0.05], [0.86, 0.685, 0.232, 0.07, 0.045], [0.94, 0.71, 0.16, 0.03, 0.045], [1.04, 0.735, 0.13, 0.02, 0.045], [1.1, 0.752, 0.105, 0.012, 0.035]].map(([y, z, ...q]) => [y, z + Z, ...q]);
  { const F = chair(m, -X, seat, { n: 18, shell: SOFT }), at = (a, u) => { const j = Math.min(F.length - 1.001, Math.max(0, a)), k = Math.floor(j), i = 7 + u * 2.4, i0 = Math.floor(i), e = i - i0; return [0, 1, 2].map((d) => mix(mix(F[k][i0][d], F[k][i0 + 1][d], e), mix(F[k + 1][i0][d], F[k + 1][i0 + 1][d], e), j - k)); };
    for (let k = -2; k < 12; k++) for (const s of [-1, 1]) { const a = k * 1.6 + (s > 0 ? 0 : 1.6 * 2), b = a + s * 1.6 * 2, c = (q) => Math.min(16.5, Math.max(0.6, q)), ta = (c(a) - a) / (b - a), tb = (c(b) - a) / (b - a); if (Math.abs(tb - ta) < 0.15) continue; m.seam(m.trace(at, [[mix(a, b, ta), mix(-1, 1, ta) * 0.82], [mix(a, b, tb), mix(-1, 1, tb) * 0.82]], 5), SEAT, { two: false, w: 0.006, lift: 0.0016 }); } }
  chair(m, X, seat, { to: 0.32, n: 7, sew: false, shell: SOFT });
  m.surf((x, z) => [x, 0.2, z + Z], lin(-0.8, 0.8, 7), lin(-0.5, 1.2, 6), CARPET); m.surf((x, y) => [x, y, -0.462 + Z - 0.05 * (0.6 - y)], lin(-0.8, 0.8, 7), [0.2, 0.35, 0.5, 0.62], CARPET); for (const s of [-1, 1]) { m.plate(mat4(s * X, 0.207, 0.0 + Z, -Math.PI / 2), rrect(0.38, 0.6, 0.04, 3), 0.007, SKIN, { bevel: 0.0045, top: CARPET }); }
  legs(m, X, -0.045, { apart: 0.132 }); pedals(m, X, 0.31, -0.4 + Z); for (const [dx, w, h] of [[-0.05, 0.072, 0.038], [0.075, 0.038, 0.092]]) m.plate(on(mat4(X + dx, 0.31, -0.4 + Z, -0.35), 0, 0, 0.0015), rrect(w, h, 0.006, 3), 0.0015, RUBBER, { bevel: 0.0005 });
  m.plate(mat4(X - 0.175, 0.3, -0.42 + Z, -0.5), rrect(0.07, 0.17, 0.01, 3), 0.01, METAL, { bevel: 0.002, holes: [-1, 0, 1].map((k) => rrect(0.045, 0.008, 0.003, 2).map(([a, b]) => [a, b + k * 0.045])) }); // the rest for the left foot
  m.surf((x, t) => [x * D.wb, by - 0.035 + 0.03 * t, bz - 0.05 + 0.05 * t], lin(-1, 1, 9), [0, 1], RUBBER); // where the wipers sleep

  // ---- the wheel. Its hide has a slot of its own, a shade lighter: it stands upright, away from the light, and would look redder than the dash
  const wrists = wheel(w, D, { skin: ACCENT }), elbows = [1, -1].map((s) => new THREE.Vector3(X + s * 0.31, 0.5, 0.3));

  m.bake(); w.bake({ cell: 0.008, reach: 6, strength: 0.9 });
  return { shell: m.build(), wheel: w.build(), screens: panelGeo(scr), mirrors: panelGeo(mir), wrists, elbows, ...glazing(D, belt), dash: glass.dash, arm: glass.arm };
}

export default {
  look: () => ({
    dash: '#e9e2d2', mood: ['#ffd2a0', 0.34, 0.68, -0.392], thread: '#c08d63',
    slots: { [S.GLOVE]: ['#352d28', 0.22, 0.66, FEEL.LEATHER], [SOFT]: ['#25272d', 0.3, 0.62, FEEL.LEATHER], [SUEDE]: ['#26262a', 0.1, 0.95, FEEL.SUEDE], [SKIN]: ['#b27050', 0.3, 0.58, FEEL.LEATHER], [SEAT]: ['#a06347', 0.22, 0.68, FEEL.PERF], [A]: ['#1f1f23', 0.22, 0.7, FEEL.PERF], [B]: ['#c3c6ca', 0.95, 0.3, FEEL.KNURL], [GLOSS]: ['#0b0c0f', 0.7, 0.1, FEEL.PLAIN],
      [METAL]: ['#b4b7ba', 0.9, 0.28, FEEL.BRUSHED], [DARK]: ['#17191d', 0.6, 0.36, FEEL.PLAIN], [CARBON]: ['#2b3038', 0.6, 0.2, FEEL.WEAVE], [CARPET]: ['#16181c', 0.05, 1, FEEL.CARPET], [LINING]: ['#222226', 0.06, 1, FEEL.SUEDE], [STITCH]: ['#a8764e', 0.1, 0.8, 0], [LED]: ['#6fa8ff', 0, 1, 0, 0.45], [HOT]: ['#ff3a34', 0, 1, 0, 0.75], [ACCENT]: ['#c07c52', 0.3, 0.54, FEEL.LEATHER] },
  }), build, face,
};
