// STURM V8: the wheel, and what the driver reads. A round rim in suede with one pale mark at the top, a round boss, three arms of satin metal with black glass let into them, and a
// small round switch for the car's temper at the foot of the right one. Behind it three deep barrels: speed, the engine in the middle with a green needle, and the battery.
import { THREE, Parts, S, area, disk, disc, mat4, on, lin, mix, clamp, fillet, rrect, inset, skin } from './kit.js';
import { rim } from './fittings.js';
import { SAY } from './dials.js';

const { SOFT, SUEDE, GLOSS, METAL, DARK, RUBBER, LED, LINING, HOT, ACCENT, KNOB, CARBON } = S, SILVER = S.ARMOUR, TAU = Math.PI * 2;
/** where things lie on the canvas: the three round pictures, and the touch glass, a tall picture on its side: x, y, w, h */
const MID = [0, 0, 256, 256], LEFT = [258, 0, 200, 200], RIGHT = [460, 0, 200, 200]; export const TOUCH = [666, 2, 224, 352];
const both = (h) => [...h, ...[...h].reverse().map(([x, ...q]) => [-x, ...q])];

/** three barrels in the dark under the arch, each with a hood that stands out towards you, turned to face the eye */
export function instruments(m, scr, D) {
  const X = D.wheel[0]; for (const [dx, y, z, r, uv] of [[0, 0.682, -0.505, 0.066, MID], [-0.131, 0.66, -0.49, 0.049, LEFT], [0.131, 0.66, -0.49, 0.049, RIGHT]]) {
    const M = mat4(X + dx, y, z, -0.34, dx * -0.9); m.turn(M, [[r + 0.012, -0.075], [r + 0.0125, 0.012], [r + 0.0105, 0.021], [r + 0.0075, 0.023], [r + 0.005, 0.02], [r + 0.0035, 0.004], [r + 0.0032, 0.0012, SILVER], [r + 0.0004, 0.0004, SILVER], [r - 0.0004, -0.001]], DARK, { seg: 36, hard: 50 }); disk(scr, M, r, area(...uv)); }
  m.loft([0, 0.5, 1].map((t) => lin(-0.24, 0.24, 13).map((a) => [X + a, mix(0.6, 0.588, t) - 0.12 * a * a, mix(-0.55, -0.47, t)])), DARK); // the shelf they stand on
}

/** what stands still behind the wheel: a cowl, two stalks, two paddles */
export function column(m, D) {
  const W = mat4(D.wheel[0], D.wheel[1], D.wheel[2], -D.tilt); m.turn(on(W, 0, 0, -0.03), [[0.0001, -0.2], [0.05, -0.2], [0.058, -0.04], [0.05, -0.02], [0.0001, -0.018]], DARK, { seg: 24 });
  m.loft([[-0.055, 0.052, 0.036], [-0.11, 0.07, 0.044], [-0.2, 0.08, 0.05]].map(([z, a, h]) => lin(0, Math.PI, 11).map((q) => [Math.cos(q) * a, 0.012 + Math.sin(q) * h, z])), SOFT, { M: W, hard: 70 });
  for (const s of [-1, 1]) { const o = [[0.05, -0.012, 0.004], [0.12, -0.01, 0.01], [0.155, 0.004, 0.01], [0.15, 0.05, 0.01], [0.128, 0.056, 0.01], [0.118, 0.024, 0.012], [0.05, 0.016, 0.004]].map(([x, y, r]) => [x * s, y, r]), f = fillet(o, 0.006, 3); if (s < 0) f.reverse(); m.plate(on(W, 0, 0, -0.034), f, 0.005, SILVER, { bevel: 0.0014 }); // a paddle
    m.face(on(W, s * 0.138, 0.026, -0.0336), s > 0 ? rrect(0.009, 0.0016, 0.0003, 1) : rrect(0.009, 0.0016, 0.0003, 1), RUBBER); if (s > 0) m.face(on(W, s * 0.138, 0.026, -0.0336), rrect(0.0016, 0.009, 0.0003, 1), RUBBER);
    m.sweep([[s * 0.05, 0.02, -0.07, 0.8], [s * 0.11, 0.03, -0.075, 0.9], [s * 0.175, 0.036, -0.07, 1.2], [s * 0.205, 0.038, -0.066, 1.1]].map(([x, y, z, k]) => [...new THREE.Vector3(x, y, z).applyMatrix4(W).toArray(), k]), rrect(0.01, 0.017, 0.004, 3), DARK, { n: 10, up: [0, 0, 1] }); }
}

/** a gloved right hand closed round the rim. The rim runs along y through the origin, +x is outside, +z faces you; the cuff is where every cabin's cuff is */
function fist(w, M) {
  const { GLOVE } = S, h = new Parts();
  h.tube([[0.07, -0.088, 0.078, 0.021, 0.026], [0.06, -0.058, 0.056, 0.021, 0.031], [0.049, -0.026, 0.037, 0.02, 0.0365], [0.041, -0.002, 0.021, 0.0175, 0.0405], [0.037, 0.004, 0.008, 0.0145, 0.0395], [0.034, 0.004, -0.002, 0.008, 0.035]], GLOVE, 11, 14, 0.8); h.ball(0.034, -0.02, 0.036, 0.0195, 0.027, 0.0165, GLOVE, 9, 6);
  for (let k = 0; k < 4; k++) { const y = 0.0365 - k * 0.0212, q = [0.0104, 0.011, 0.0106, 0.0092][k], o = [0, 0.0025, 0.0015, -0.003][k]; h.tube([[0.037 + o, y - 0.002, 0.018, q * 0.9, q], [0.0385 + o, y, 0.006, q * 1.16, q * 1.08], [0.0355 + o, y + 0.001, -0.008, q * 1.02, q], [0.028, y + 0.002, -0.0215, q * 1.08, q * 1.03], [0.01, y + 0.002, -0.0285, q * 0.96, q * 0.97], [-0.008, y + 0.001, -0.027, q * 0.94, q * 0.95], [-0.0215, y, -0.0205, q * 0.8, q * 0.86], [-0.0275, y, -0.016, 0.0004, 0.0004]], GLOVE, 12, 8); }
  h.tube([[0.05, -0.036, 0.043, 0.019, 0.019], [0.037, -0.013, 0.0395, 0.0178, 0.017], [0.023, 0.0025, 0.0345, 0.0142, 0.0134], [0.0095, 0.011, 0.0295, 0.0131, 0.0126], [-0.004, 0.0162, 0.0252, 0.0119, 0.011], [-0.0155, 0.0195, 0.0222, 0.0112, 0.01], [-0.0235, 0.0215, 0.0205, 0.0086, 0.0076], [-0.0272, 0.0225, 0.0198, 0.0004, 0.0004]], GLOVE, 14, 10);
  h.tube([[0.063, -0.073, 0.067, 0.0262, 0.0302], [0.066, -0.08, 0.072, 0.0272, 0.0315], [0.078, -0.104, 0.091, 0.029, 0.034]], RUBBER, 5, 14, 0.85); w.join(h, M);
}

export function wheel(w, D) {
  const R = D.rim, sec = fillet([[-0.0165, -0.011], [0, -0.0175], [0.0158, -0.0105], [0.0165, 0.004], [0.003, 0.0165], [-0.0135, 0.012]], 0.0095, 2), grip = (a) => 1 + 0.1 * Math.exp(-(((Math.sin(a) - 0.32) / 0.2) ** 2)), line = (a) => [Math.cos(a) * R, Math.sin(a) * R, grip(a)], TOP = Math.PI / 2, HALF = 0.045;
  rim(w, line, sec, (a) => (Math.abs(a - TOP) < HALF ? KNOB : SUEDE), { n: 88 });
  { const as = lin(0, TAU, 97), f = skin(as.map((a) => sec.map(([u, v]) => { const k = grip(a) * 1.012; return [Math.cos(a) * (R + u * k), Math.sin(a) * (R + u * k), v * k]; })), as), i = sec.length - 2; w.seam(w.trace(f, [[1.62, i], [TAU - 0.02, i]], 64), SUEDE, { two: false, w: 0.006 }); w.seam(w.trace(f, [[0.02, i], [1.52, i]], 24), SUEDE, { two: false, w: 0.006 }); }
  // the arms: satin metal, broad at the boss, a little broader again where they reach the rim
  for (const s of [-1, 1]) { const o = fillet([[0.045, -0.036, 0.004], [0.09, -0.032, 0.02], [0.15, -0.033, 0.01], [0.167, -0.026, 0.006], [0.17, 0.022, 0.006], [0.15, 0.029, 0.012], [0.1, 0.034, 0.02], [0.045, 0.05, 0.004]].map(([x, y, r]) => [x * s, y, r]), 0.006, 3); if (s < 0) o.reverse(); w.plate(on(mat4(0, 0, 0.012), 0, 0, 0, 0, -s * 0.05), o, 0.011, SILVER, { bevel: 0.0035 });
    const P = on(mat4(0, 0, 0.0125), 0, 0, 0, 0, -s * 0.05), g = fillet([[0.074, -0.0235, 0.004], [0.15, -0.023, 0.006], [0.156, 0.012, 0.006], [0.14, 0.0185, 0.008], [0.08, 0.024, 0.004]].map(([x, y, r]) => [x * s, y, r]), 0.004, 3); if (s < 0) g.reverse(); w.plate(on(P, 0, 0, 0.0008), g, 0.004, GLOSS, { bevel: 0.0008 });
    const K = on(P, s * 0.142, -0.003, 0.0008); w.turn(K, [[0.0085, 0], [0.0085, 0.003], [0.0072, 0.0044], [0.0001, 0.0044]], DARK, { seg: 20 }); w.turn(K, [[0.0092, 0], [0.0092, 0.0008], [0.0086, 0.001]], METAL, { seg: 20 });
    for (const [x, y, a, b] of [[0.12, 0.008, 0.017, 0.012], [0.12, -0.0095, 0.017, 0.012], [0.098, 0.0085, 0.017, 0.013], [0.098, -0.0095, 0.017, 0.013]]) w.key(on(P, s * x, y, 0.001), a, b, { slot: DARK, mark: LED, r: 0.002, out: 0.0018 }); }
  { const o = fillet(both([[0.02, -0.158, 0.004], [0.024, -0.11, 0.01], [0.036, -0.05, 0.004]]).reverse(), 0.004, 3), g = fillet(both([[0.0135, -0.148, 0.004], [0.0155, -0.11, 0.004], [0.019, -0.074, 0.006]]).reverse(), 0.004, 3); w.plate(mat4(0, 0, 0.0115), o, 0.01, SILVER, { bevel: 0.003, holes: [] }); w.plate(mat4(0, 0, 0.0128), g, 0.004, GLOSS, { bevel: 0.0008 }); w.face(mat4(0, -0.112, 0.013), fillet(both([[0.0085, -0.024, 0.003], [0.0105, 0.024, 0.003]]).reverse(), 0.003, 3), LINING); for (const s of [-1, 1]) for (const y of [-0.142, -0.0805]) w.bolt(mat4(s * (y < -0.1 ? 0.0095 : 0.0135), y, 0.0128), 0.0026); }
  // the boss: a cushion of leather, a bright ring let into it, and this car's own mark, a gust in three strokes on a dark round
  w.turn(mat4(0, 0, 0.004), [[0.066, -0.02], [0.067, 0.008], [0.064, 0.0165], [0.058, 0.0205], [0.0465, 0.0232], [0.0455, 0.0226, METAL], [0.044, 0.0238, METAL], [0.0432, 0.0232], [0.03, 0.026], [0.0001, 0.0272]], SOFT, { seg: 48, hard: 34 });
  { const M = mat4(0, 0, 0.0316); w.turn(M, [[0.0138, -0.0016], [0.0138, 0.0008], [0.0128, 0.0014, METAL], [0.0122, 0.0006, GLOSS], [0.0001, 0.0006, GLOSS]], METAL, { seg: 32 }); for (const [y, a, b] of [[0.0044, -0.0074, 0.0052], [0, -0.0088, 0.0088], [-0.0044, -0.0046, 0.0072]]) { const n = 9, c = lin(0, 1, n).map((t) => [mix(a, b, t), y + 0.0011 * Math.sin(t * TAU), 0.0011 * Math.sin(Math.PI * clamp(t, 0.06, 0.94)) ** 0.7]); w.face(on(M, 0, 0, 0.0009), [...c.map(([x, q, k]) => [x, q - k]), ...c.reverse().map(([x, q, k]) => [x, q + k])], y ? METAL : ACCENT); } }
  // the switch of tempers, hung under the right arm: a black round with a red heart
  { const M = mat4(0.088, -0.062, 0.006); w.sweep([[0.05, -0.04, -0.002, 1], [0.088, -0.062, -0.002, 1]], rrect(0.026, 0.012, 0.005, 2), DARK, { n: 3 }); w.turn(M, [[0.0195, -0.012], [0.0195, 0.006], [0.018, 0.0085], [0.0155, 0.009], [0.0148, 0.0078], [0.0085, 0.0078], [0.0082, 0.0098, HOT], [0.0068, 0.0108, HOT], [0.0001, 0.011, HOT]], DARK, { seg: 30 }); for (let k = 0; k < 4; k++) { const a = k * TAU / 4 + 0.6; w.face(on(M, Math.cos(a) * 0.0118, Math.sin(a) * 0.0118, 0.0081, 0, 0, a), rrect(0.0032, 0.0011, 0.0003, 1), LED); } }
  const wrists = [1, -1].map((s) => { const g = 0.2, M = mat4(s * Math.cos(g) * R, Math.sin(g) * R, 0, 0, 0, s * g, s, 1, 1); fist(w, M); return new THREE.Vector3(0.08, -0.106, 0.094).applyMatrix4(M); }), elbows = [1, -1].map((s) => new THREE.Vector3(D.wheel[0] + s * 0.29, 0.44, 0.6));
  void inset; void disc; void CARBON; return { wrists, elbows };
}

// ---------------------------------------------------------------- the pictures. The middle dial reads the engine with a green needle, the speed in figures at its foot
const INK = '#eef1f6', GREY = '#98a0ac', GREEN = '#b9e81c', RED = '#ff352f', A0 = Math.PI * 0.75, SPAN = Math.PI * 1.5;
export function face(ui, d) {
  const { g, T, box, arc, line } = ui, now = ui.hot(d), ring = (cx, cy, r, dark = '#15171b') => { const q = g.createRadialGradient(cx, cy, r * 0.2, cx, cy, r); q.addColorStop(0, dark); q.addColorStop(1, '#07080a'); g.fillStyle = q; g.beginPath(); g.arc(cx, cy, r, 0, 7); g.fill(); };
  box(0, 0, 1024, 256, '#050608');
  { const cx = 128, cy = 128, R = 122, v = clamp(d.rpm, 0, 1.03), at = (k) => A0 + (SPAN * k) / 10; ring(cx, cy, 126, '#22252a'); arc(cx, cy, R, 0, 7, 3, 'rgba(210,220,235,.55)'); arc(cx, cy, R - 8, at(9.2), at(10), 9, RED);
    for (let i = 0; i <= 50; i++) { const a = at(i / 5), c = Math.cos(a), s = Math.sin(a), big = i % 5 === 0; line(cx + c * (R - 4), cy + s * (R - 4), cx + c * (R - (big ? 21 : 12)), cy + s * (R - (big ? 21 : 12)), big ? 3.4 : 1.5, i > 45 ? RED : INK); if (big) T(String(i / 5), cx + c * (R - 38), cy + s * (R - 38) + 1, 25, i > 45 ? RED : INK, 'center', 600); }
    if (now) { g.fillStyle = now; g.beginPath(); g.arc(cx, cy, 44, 0, 7); g.fill(); } T(String(d.gear), cx, cy + 2, 54, now ? '#05070a' : INK, 'center', 700); T(String(d.speed), cx, cy + 74, 40, INK, 'center', 600); T(d.unit, cx, cy + 99, 15, GREY, 'center', 600);
    const a = at(v * 10), c = Math.cos(a), s = Math.sin(a); line(cx + c * 47, cy + s * 47, cx + c * (R - 9), cy + s * (R - 9), 6, GREEN, 'round'); arc(cx, cy, 46, 0, 7, 3, '#30343b'); }
  { const cx = 358, cy = 100, R = 95, top = /mph/i.test(d.unit) ? 240 : 400, at = (k) => A0 + SPAN * k; ring(cx, cy, 99); arc(cx, cy, R, 0, 7, 2.4, 'rgba(210,220,235,.5)'); for (let i = 0; i <= 40; i++) { const a = at(i / 40), c = Math.cos(a), s = Math.sin(a), big = i % 5 === 0; line(cx + c * (R - 3), cy + s * (R - 3), cx + c * (R - (big ? 16 : 9)), cy + s * (R - (big ? 16 : 9)), big ? 2.6 : 1.2, INK); if (big) T(String((top * i) / 40), cx + c * (R - 31), cy + s * (R - 31) + 1, 16.5, INK, 'center', 600); }
    const a = at(clamp(d.speed / top, 0, 1.02)), c = Math.cos(a), s = Math.sin(a); line(cx - c * 14, cy - s * 14, cx + c * (R - 8), cy + s * (R - 8), 4.4, GREEN, 'round'); g.fillStyle = '#1b1e23'; g.beginPath(); g.arc(cx, cy, 12, 0, 7); g.fill(); T(d.unit, cx, cy + 62, 17, GREY, 'center', 600); }
  { const cx = 560, cy = 100, R = 95; ring(cx, cy, 99); arc(cx, cy, R, 0, 7, 2.4, 'rgba(210,220,235,.5)'); const a0 = Math.PI * 0.8, sp = Math.PI * 0.9, w_ = 10; arc(cx, cy, R - 12, a0, a0 + sp, w_, 'rgba(255,255,255,.12)'); arc(cx, cy, R - 12, a0, a0 + sp * clamp(d.nos, 0.004, 1), w_, d.nosOn ? '#fff' : GREEN); // the charge that waits for you, and under it what the engine gives
    T('BOOST', cx, cy - 33, 17, GREY, 'center', 600); T(`${Math.round(clamp(d.nos, 0, 1) * 100)}`, cx, cy - 4, 42, d.nosOn ? '#fff' : INK, 'center', 600); T(d.tyre > 0.85 ? 'TYRES HOT' : d.tyre < 0.3 ? 'TYRES COLD' : 'TYRES GOOD', cx, cy + 32, 15, d.tyre > 0.85 ? RED : d.tyre < 0.3 ? '#7ab4ff' : GREEN, 'center', 600); box(cx - 40, cy + 50, 80, 6, 'rgba(255,255,255,.14)'); box(cx - 40, cy + 50, 80 * clamp(d.load, 0, 1), 6, '#ff9d3c'); T('POWER', cx, cy + 68, 13.5, GREY, 'center', 600); }
  // the glass on the ramp: what plays, then the car from above with its four tyres
  ui.upright(...TOUCH, (w, h) => { const q = g.createLinearGradient(0, 0, 0, h); q.addColorStop(0, '#16202c'); q.addColorStop(1, '#090c11'); g.fillStyle = q; g.fillRect(0, 0, w, h); box(0, 0, w, 30, 'rgba(255,255,255,.06)'); T('MEDIA', 14, 16, 17, INK, 'left', 600); T('CAR', w - 14, 16, 17, GREY, 'right', 600);
    const words = (t) => { const o = ['']; g.font = `600 25px ${ui.F}`; for (const s of t.split(' ')) { const n = o[o.length - 1] ? `${o[o.length - 1]} ${s}` : s; if (g.measureText(n).width > w - 28 && o[o.length - 1]) o.push(s); else o[o.length - 1] = n; } return o.slice(0, 2); }; let y = 56; for (const t of words(d.track || 'Radio')) { T(t, 14, y, 25, INK, 'left', 600); y += 26; } T(SAY[d.radio] || SAY.off, 14, y, 17, '#9fb2c8', 'left', 500);
    const L = d.levels; for (let i = 0; i < 16; i++) { const v = L ? L[Math.floor((i / 16) * L.length)] : 0, k = 4 + v * 34; box(14 + i * 12.4, 164 - k, 8, k, L ? GREEN : 'rgba(210,222,240,.4)'); } box(14, 176, w - 28, 1.5, 'rgba(255,255,255,.2)');
    const kx = w / 2, ky = 262, warm = d.tyre > 0.85 ? RED : d.tyre < 0.3 ? '#6aa8ff' : GREEN; g.strokeStyle = '#c9d6e6'; g.lineWidth = 2; g.fillStyle = 'rgba(160,190,225,.12)'; g.beginPath(); g.moveTo(kx - 22, ky - 70); g.quadraticCurveTo(kx, ky - 80, kx + 22, ky - 70); g.quadraticCurveTo(kx + 34, ky - 48, kx + 30, ky - 10); g.quadraticCurveTo(kx + 38, ky + 24, kx + 30, ky + 66); g.quadraticCurveTo(kx, ky + 74, kx - 30, ky + 66); g.quadraticCurveTo(kx - 38, ky + 24, kx - 30, ky - 10); g.quadraticCurveTo(kx - 34, ky - 48, kx - 22, ky - 70); g.fill(); g.stroke(); g.beginPath(); g.ellipse(kx, ky - 6, 20, 26, 0, 0, 7); g.stroke();
    for (const [x, yy] of [[-46, -56], [34, -56], [-48, 24], [36, 24]]) { g.fillStyle = warm; g.beginPath(); g.roundRect(kx + x, ky + yy, 12, 32, 4); g.fill(); } });
}
