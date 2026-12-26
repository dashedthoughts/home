// The classic cabin: what every car had before each was given its own, and what a car without a file still gets. Two moods, by the seat's style:
// gt = a long low screen under a round hood, box = two dials in a square one, with three gauges and a cage.
import { THREE, Parts, S, CW, CH, area, mat4, lin, curve, ss, clamp, panel, panels, panelGeo, glazing } from './kit.js';
import { hands } from './hands.js';
import { SAY } from './dials.js';

const { SOFT, SUEDE, GLOSS, METAL, CARBON, BODY, STITCH, SLEEVE, LED, KNOB, LINING, RUBBER, HOT } = S, SPLIT = 640, UV_DIAL = area(0, 0, SPLIT, CH), UV_MID = area(SPLIT, 0, CW - SPLIT, CH);

// boxy: square door mirrors, for the car that wears them outside (VESPERA 12)
function* build(D, kind) {
  const boxy = kind === 'vespera', m = new Parts(D.eye), w = new Parts(), scr = panels(), mir = panels(), gt = D.style === 'gt', dy = D.dy, [by, bz] = D.base, [hy, hz] = D.head, X = 0.36;
  // the dash: one profile from the bottom of the screen over the lip and down to the knees
  const zp = curve((gt ? [bz, -0.72, -0.47, -0.375, -0.352, -0.366, -0.42, -0.43, -0.37, -0.4] : [bz, -0.6, -0.46, -0.37, -0.352, -0.352, -0.372, -0.385, -0.37, -0.4]).map((v, i) => [i, v]));
  const yp = curve((gt ? [0.728, 0.757, 0.781, 0.777, 0.757, 0.722, 0.675, 0.6, 0.52, 0.22] : [0.76, 0.772, 0.782, 0.78, 0.765, 0.7, 0.64, 0.58, 0.5, 0.22]).map((v, i) => [i, v + dy]));
  const dash = (x, t) => { const e = ss(0.45, 0.77, Math.abs(x)), pit = ss(0.172, 0.158, Math.abs(x - X)) * ss(1.25, 1.75, t), y = yp(t) + 0.012 * e; return [x, y + (Math.min(y, 0.694 + dy) - y) * pit, zp(t) + (gt ? 0.1 : 0.05) * e * ss(0.6, 3, t)]; }; // it dips where the dials sit
  m.surf(dash, [...lin(-0.79, 0.17, 24), 0.184, 0.192, 0.202, 0.215, 0.29, 0.36, 0.43, 0.505, 0.518, 0.528, 0.536, 0.55, 0.62, 0.68, 0.73, 0.76, 0.79], [0, 0.5, 1, 1.5, 2, 2.4, 2.8, 3.1, 3.4, 3.7, 4, 4.3, 4.7, 5, 5.5, 6, 6.5, 7, 8, 9], SOFT);
  const up = new THREE.Vector3(0, 0.5, 1);
  m.patch(dash, [[-0.76, 4.45], [0.12, 4.45], [0.12, 5.65], [-0.76, 5.65]], gt ? CARBON : BODY, 0.004, 24, 5, up); m.patch(dash, [[0.6, 4.45], [0.77, 4.45], [0.77, 5.65], [0.6, 5.65]], gt ? CARBON : BODY, 0.004, 8, 5, up);
  for (const [a, b] of [[-0.775, 0.13], [0.585, 0.775]]) m.patch(dash, [[a, 4.27], [b, 4.27], [b, 4.31], [a, 4.31]], LED, 0.011, 30, 2, up); // one line of light, door to door
  m.patch(dash, [[-0.76, 3.15], [0.14, 3.15], [0.14, 3.2], [-0.76, 3.2]], STITCH, 0.0016, 26, 2, up);
  for (const s of gt ? [-0.62, 0.7] : [-0.66, 0.71]) { const p = dash(s, 5.1); m.box(p[0], p[1], p[2] + 0.008, 0.1, 0.045, 0.02, GLOSS, { rx: 0.2 }); for (let k = 0; k < 4; k++) m.box(p[0], p[1] - 0.015 + k * 0.01, p[2] + 0.02, 0.088, 0.0022, 0.008, METAL, { rx: 0.4 }); }
  // the hood over the dials
  const cy = 0.768 + dy, cz = gt ? -0.45 : -0.44, cw = gt ? 0.3 : 0.31, ch = gt ? 0.12 : 0.124, ct = -0.2;
  const hoodW = gt ? 0.176 : 0.178, sq = gt ? 0.5 : 0.24, hood = (a, t, k = 1) => { const c = Math.cos(a), s = Math.max(0, Math.sin(a)); return [X + Math.sign(c) * Math.abs(c) ** sq * hoodW * k, cy - 0.075 + (gt ? 0.148 : 0.15) * s ** sq * k, cz - 0.05 + t * (0.092 + 0.02 * s)]; };
  m.surf((a, t) => hood(a, t), lin(0, Math.PI, 30), lin(0, 1, 5), SOFT); m.surf((a, t) => hood(a, t, 0.955), lin(0, Math.PI, 30), lin(0.1, 1, 4), RUBBER); m.surf((a, t) => hood(a, 1, 0.955 + 0.045 * t), lin(0, Math.PI, 30), [0, 0.5, 1], gt ? SUEDE : SOFT);
  m.box(X, cy - 0.004, cz - 0.012, cw + 0.016, ch + 0.006, 0.012, GLOSS, { rx: ct }); panel(scr, mat4(X, cy, cz, ct), cw, ch, UV_DIAL);
  // the middle: a screen turned to the driver, vents, a row of keys
  if (gt) { const M = [0.02, 0.7, -0.318, -0.16, 0.36]; m.box(M[0], M[1], M[2] - 0.012, 0.226, 0.15, 0.02, GLOSS, { rx: M[3], ry: M[4] }); panel(scr, mat4(...M), 0.206, 0.132, UV_MID); }
  else { // three round gauges on the dash top, a cassette deck under them
    for (let k = 0; k < 3; k++) { const x = -0.1 + k * 0.088, y = 0.822 + dy, z = -0.43; const g = new THREE.CylinderGeometry(0.041, 0.041, 0.06, 26, 1, true).rotateX(Math.PI / 2).applyMatrix4(mat4(x, y, z, -0.12, 0.42)); m.geo(g, GLOSS); m.geo(new THREE.TorusGeometry(0.041, 0.0035, 6, 26).applyMatrix4(mat4(x + 0.012, y + 0.003, z + 0.028, -0.12, 0.42)), METAL); panel(scr, mat4(x + 0.006, y + 0.001, z + 0.014, -0.12, 0.42), 0.078, 0.078, [(SPLIT + 128 * k) / CW, 0.5, (SPLIT + 128 * (k + 1)) / CW, 1]); }
    m.box(0.02, 0.675 + dy, -0.352, 0.21, 0.058, 0.02, GLOSS); panel(scr, mat4(0.02, 0.675 + dy, -0.3405), 0.196, 0.049, [SPLIT / CW, 0, 1, 0.4]); for (let k = 0; k < 6; k++) m.box(-0.06 + k * 0.032, 0.626 + dy, -0.35, 0.022, 0.012, 0.016, METAL); for (const x of [-0.05, 0.09]) m.cyl(x, 0.585 + dy, -0.355, 0.017, 0.019, 0.026, METAL, 'z', 18);
  }
  for (let k = 0; k < 5; k++) { const p = dash(-0.06 + k * 0.04, 6.35); m.box(p[0], p[1], p[2] + 0.008, 0.026, 0.013, 0.012, k === 2 ? HOT : KNOB, { rx: 0.5 }); }
  // console, lever, floor, firewall
  m.surf((x, t) => [x * 0.115, (0.5 + dy) - 0.1 * t + 0.012 * (1 - x * x), -0.4 + 1.1 * t], lin(-1, 1, 7), lin(0, 1, 8), SOFT); for (const s of [-1, 1]) { m.surf((y, t) => [s * 0.115, 0.2 + (0.3 + dy - 0.1 * t) * y, -0.4 + 1.1 * t], [0, 1], lin(0, 1, 5), SOFT); m.tube([[s * 0.115, 0.503 + dy, -0.39, 0.0035, 0.0035], [s * 0.115, 0.405 + dy, 0.68, 0.0035, 0.0035]], STITCH, 3, 6); }
  m.tube([[0.02, 0.46 + dy, 0.0, 0.026, 0.026], [0.018, 0.5 + dy, -0.004, 0.01, 0.01], [0.014, 0.6 + dy, -0.02, 0.008, 0.008]], RUBBER, 8, 12); m.ball(0.014, 0.62 + dy, -0.022, 0.024, 0.028, 0.024, gt ? METAL : BODY, 18, 12);
  m.surf((x, z) => [x, 0.2, z], [-0.8, 0.8], [-0.5, 1.2], LINING); m.surf((x, y) => [x, y, -0.47], [-0.8, 0.8], [0.2, 0.75 + dy], LINING);
  // knees under the wheel, the seats either side of the view
  for (const x of [X - 0.15, X + 0.15]) m.tube([[x, 0.42 + dy, 0.42, 0.085, 0.08], [x, 0.47 + dy, 0.1, 0.072, 0.07], [x * 1.0, 0.49 + dy, -0.08, 0.06, 0.06], [x, 0.36 + dy, -0.24, 0.05, 0.05], [x, 0.22, -0.32, 0.045, 0.045]], SLEEVE, 14, 12);
  m.tube([[-X, 0.4 + dy, 0.1, 0.23, 0.05], [-X, 0.4 + dy, 0.4, 0.24, 0.07], [-X, 0.62 + dy, 0.58, 0.23, 0.08], [-X, 0.95 + dy, 0.7, 0.17, 0.07]], SUEDE, 12, 14, 0.7); for (const s of [-1, 1]) m.tube([[-X + s * 0.2, 0.43 + dy, 0.12, 0.045, 0.05], [-X + s * 0.21, 0.5 + dy, 0.42, 0.05, 0.06], [-X + s * 0.2, 0.75 + dy, 0.6, 0.045, 0.06]], SOFT, 8, 10);
  // doors: a card with an armrest, a light line, the belt under the glass
  const wx = (z) => 0.785 + 0.012 * Math.cos(z * 1.6), belt = by + 0.045;
  for (const s of [-1, 1]) {
    const door = (z, h) => [s * (wx(z) - 0.02 * Math.sin(Math.PI * h) + 0.035 * ss(0.8, 0.5, h) * ss(0.25, 0.5, h) * -1.2), 0.2 + (belt - 0.2) * h, z];
    m.surf(door, lin(-0.6, 1.1, 14), lin(0, 1, 10), SOFT); m.patch(door, [[-0.4, 0.62], [0.9, 0.62], [0.9, 0.8], [-0.4, 0.8]], gt ? SUEDE : BODY, 0.004, 14, 4, new THREE.Vector3(-s, 0, 0)); m.patch(door, [[-0.4, 0.845], [1, 0.845], [1, 0.851], [-0.4, 0.851]], LED, 0.005, 16, 2, new THREE.Vector3(-s, 0, 0));
    m.tube([[s * 0.79, belt, bz + 0.1, 0.02, 0.014], [s * 0.79, belt + 0.004, -0.4, 0.026, 0.016], [s * 0.79, belt, 0.4, 0.028, 0.016], [s * 0.79, belt - 0.01, 1.1, 0.028, 0.016]], SOFT, 12, 8);
    // the pillar and the roof rail in one piece
    const pr = gt ? 0.025 : 0.021; m.tube([[s * (D.wb + 0.02), by - 0.03, bz + 0.05, pr * 1.3, pr], [s * (D.wb * 0.55 + D.wt * 0.45 + 0.02), by + (hy - by) * 0.5, bz + (hz - bz) * 0.47, pr * 1.15, pr], [s * (D.wt + 0.012), hy + 0.004, hz + 0.02, pr * 1.2, pr * 1.1], [s * (D.wt + 0.02), hy + 0.035, hz + 0.32, pr * 1.2, pr * 1.2], [s * (D.wt + 0.02), hy + 0.02, hz + 1.2, pr * 1.2, pr * 1.2]], SUEDE, 24, 10, 0.75);
    if (!gt) { m.tube([[s * (D.wb - 0.035), by - 0.05, bz + 0.1, 0.011, 0.011], [s * (D.wt - 0.03), hy - 0.02, hz + 0.05, 0.011, 0.011], [s * (D.wt - 0.03), hy - 0.005, hz + 0.5, 0.011, 0.011]], RUBBER, 14, 10); } // the cage
    // the mirrors: on the doors, or out on the wings the old way
    const mx = gt ? 0.985 : 0.8, my = gt ? 0.862 : by + 0.085, mz = gt ? -0.52 : -1.16, W = gt ? 0.17 : 0.135, H = gt ? 0.092 : 0.082, ry = -s * (gt ? 0.28 : 0.12);
    m.geo((boxy ? new THREE.BoxGeometry(W * 1.14, H * 1.2, 0.09) : new THREE.SphereGeometry(1, 20, 12).scale(W * 0.6, H * 0.66, 0.05)).translate(0, 0, -0.052).applyMatrix4(mat4(s * mx, my, mz, 0, ry)), BODY); m.geo(new THREE.BoxGeometry(W * 1.06, H * 1.1, 0.014).applyMatrix4(mat4(s * mx, my, mz + 0.004, 0, ry)), RUBBER); panel(mir, mat4(s * mx, my, mz + 0.0125, 0, ry), W, H, s > 0 ? [0.64, 0.1, 0.96, 0.9] : [0.04, 0.1, 0.36, 0.9]);
    if (gt) m.tube([[s * 0.8, belt + 0.01, -0.5, 0.012, 0.03], [s * 0.93, my - 0.03, mz - 0.02, 0.01, 0.026]], RUBBER, 4, 8); else m.tube([[s * 0.78, by - 0.07, mz - 0.02, 0.012, 0.016], [s * 0.8, my - 0.03, mz - 0.02, 0.009, 0.012]], RUBBER, 4, 8);
  }
  // header, lining, visors, the middle mirror
  m.surf((x, t) => [x * (D.wt + 0.03), hy + 0.016 * (1 - x * x) + 0.05 * Math.min(1, t * 3) - 0.02 * (t < 0.02), hz - 0.02 + t * 1.3], lin(-1, 1, 13), [0, 0.02, 0.08, 0.2, 0.5, 1], LINING); m.tube([[-D.wt, hy, hz, 0.016, 0.018], [0, hy + 0.014, hz - 0.012, 0.016, 0.018], [D.wt, hy, hz, 0.016, 0.018]], SUEDE, 14, 8);
  for (const x of [-0.34, X]) m.box(x, hy + 0.004, hz + 0.075, 0.3, 0.012, 0.13, SOFT, { rx: 0.16 });
  { const c = [gt ? 0.05 : 0.04, hy - (gt ? 0.046 : 0.05), hz - (gt ? 0.14 : 0.1)], M = mat4(c[0], c[1], c[2], 0.1, 0.42); m.geo(new THREE.BoxGeometry(0.182, 0.056, 0.02, 1, 1, 1).applyMatrix4(mat4(c[0], c[1], c[2], 0.1, 0.42)), GLOSS); panel(mir, M.clone().multiply(new THREE.Matrix4().makeTranslation(0, 0, 0.0108)), 0.172, 0.046, [0.27, 0.12, 0.73, 0.88]); m.tube([[c[0] - 0.01, c[1] + 0.02, c[2] - 0.02, 0.008, 0.008], [c[0] - 0.02, hy, hz - 0.045, 0.01, 0.01]], RUBBER, 4, 8); }
  // the black edge the wipers park on
  m.surf((x, t) => [x * D.wb, by - 0.03 + 0.03 * t, bz - 0.05 + 0.09 * t], lin(-1, 1, 9), [0, 1], RUBBER);

  yield;
  // ---- the wheel, with the hands on it. Local: z faces the driver, y is up the wheel
  const R = D.rim, T = Math.PI * 2;
  w.surf((a, b) => { const k = gt ? 1 - 0.13 * ss(-0.55, -1, Math.sin(a)) : 1, r = gt ? 0.0158 * (1 + 0.14 * Math.max(0, Math.cos(2 * a))) : 0.0145, c = Math.cos(a), s = Math.sin(a) * k; return [c * (R + r * Math.cos(b)), s * (R + r * Math.cos(b)), r * 1.12 * Math.sin(b)]; }, lin(0, T, 64), lin(0, T, 13), SUEDE);
  w.surf((a, b) => { const r = 0.0168, A = Math.PI / 2 + a; return [Math.cos(A) * (R + r * Math.cos(b)), Math.sin(A) * (R + r * Math.cos(b)), r * 1.12 * Math.sin(b)]; }, lin(-0.05, 0.05, 4), lin(0, T, 13), HOT); // straight ahead
  if (gt) {
    w.surf((x, y) => [x * 0.066 * (1 - 0.25 * y * y), y * 0.05, -0.012 + 0.014 * (1 - 0.5 * (x * x + y * y))], lin(-1, 1, 11), lin(-1, 1, 9), SOFT); w.box(0, 0, -0.03, 0.13, 0.09, 0.03, GLOSS); w.ball(0, 0.004, 0.0035, 0.014, 0.014, 0.003, METAL, 16, 8);
    for (const s of [-1, 1]) { w.tube([[s * 0.05, 0.006, -0.012, 0.012, 0.03], [s * 0.1, 0.012, -0.012, 0.01, 0.022], [s * (R - 0.004), 0.02, 0, 0.009, 0.026]], CARBON, 10, 10, 0.6); w.box(s * 0.09, 0.012, 0.0035, 0.03, 0.024, 0.006, GLOSS); w.box(s * 0.083, 0.017, 0.0075, 0.008, 0.005, 0.002, KNOB); w.box(s * 0.097, 0.017, 0.0075, 0.008, 0.005, 0.002, s > 0 ? LED : HOT); w.surf((t, y) => [s * (0.088 + 0.052 * t), y * (0.018 + 0.03 * t) + 0.012, -0.038 - 0.008 * t], lin(0, 1, 4), lin(-1, 1, 5), METAL); }
    w.tube([[0, -0.04, -0.014, 0.024, 0.01], [0, -0.1, -0.012, 0.016, 0.008], [0, -R * 0.85, 0, 0.022, 0.008]], CARBON, 8, 10, 0.6);
  } else {
    w.cyl(0, 0, -0.045, 0.036, 0.042, 0.03, METAL, 'z', 26); w.cyl(0, 0, -0.028, 0.026, 0.028, 0.014, BODY, 'z', 26); w.cyl(0, 0, -0.07, 0.03, 0.045, 0.03, RUBBER, 'z', 20);
    for (const a of [0.05, Math.PI - 0.05, -Math.PI / 2]) { const c = Math.cos(a), s = Math.sin(a); w.surf((t, u) => { const wd = 0.017 * (1 - 0.35 * Math.sin(Math.PI * t)), r = 0.036 + (R - 0.04) * t; return [c * r - s * u * wd, s * r + c * u * wd, -0.045 + 0.047 * Math.max(0, t) ** 1.4 + 0.0015 * (1 - u * u)]; }, lin(0, 1, 9), lin(-1, 1, 5), METAL); for (const t of [0.36, 0.56, 0.74]) w.ball(c * (0.036 + (R - 0.04) * t), s * (0.036 + (R - 0.04) * t), -0.041 + 0.047 * t ** 1.4, 0.0055, 0.0055, 0.002, RUBBER, 10, 6); }
  }
  const wrists = hands(w, R);
  const elbows = [1, -1].map((s) => new THREE.Vector3(X + s * 0.31, 0.5 + dy, 0.3));

  yield;
  const shell = m.build(); yield;
  return { shell, wheel: w.build(), screens: panelGeo(scr), mirrors: panelGeo(mir), wrists, elbows, ...glazing(D), dash: [X, cy, cz + 0.03], arm: 0.047, charm: gt ? null : [0.05, hy - 0.072, hz - 0.095] };
}

const paint = {
  gt({ g, T, arc, needle, gauge, bar, hot: shiftCol }, d) { // one big arc of revs, the gear in the middle, speed to the right, the tank to the left
    const x = 320, y = 150, r = 118, a0 = Math.PI * 0.86, sp = Math.PI * 1.28, v = clamp(d.rpm, 0, 1), hot = shiftCol(d); g.fillStyle = hot ? '#1a0508' : '#05060a'; g.fillRect(0, 0, SPLIT, CH); 
    const gr = g.createRadialGradient(x, y, 20, x, y, 260); gr.addColorStop(0, 'rgba(70,90,140,.3)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, SPLIT, CH);
    arc(x, y, r, a0, a0 + sp, 22, 'rgba(255,255,255,.09)'); arc(x, y, r, a0 + sp * 0.86, a0 + sp, 22, 'rgba(255,42,48,.4)'); arc(x, y, r, a0, a0 + sp * v, 22, hot || d.line); for (let i = 0; i <= 8; i++) { const a = a0 + (sp * i) / 8; g.strokeStyle = '#05060a'; g.lineWidth = 3; g.beginPath(); g.moveTo(x + Math.cos(a) * 104, y + Math.sin(a) * 104); g.lineTo(x + Math.cos(a) * 132, y + Math.sin(a) * 132); g.stroke(); T(String(i), x + Math.cos(a) * 86, y + Math.sin(a) * 86, 20, i > 6 ? '#ff5a58' : '#c9d2e6', 'center', 600); }
    needle(x + Math.cos(a0 + sp * v) * 60, y + Math.sin(a0 + sp * v) * 60, 74, a0 + sp * v, '#fff', 5, 0); T(String(d.gear), x, y - 4, 92, hot || '#fff'); T('GEAR', x, y + 52, 18, '#8e98b0', 'center', 600);
    T(String(d.speed), 628, 122, 104, '#fff', 'right'); T(d.unit, 626, 186, 26, '#8e98b0', 'right', 600);
    T('NITROUS', 18, 84, 22, d.nosOn ? '#fff' : '#8fd8ff', 'left', 600); bar(18, 102, 156, 24, d.nos, d.nosOn ? '#fff' : '#37b6ff', 10); T('TYRES', 18, 156, 22, '#8e98b0', 'left', 600); bar(18, 174, 156, 14, d.tyre, d.tyre > 0.85 ? '#ff4a48' : d.tyre < 0.3 ? '#6fb6ff' : '#a6f08a', 10);
  },
  box({ g, T, arc, needle, gauge, bar, hot: shiftCol }, d) { // two honest dials and a warning lamp
    g.fillStyle = '#08080a'; g.fillRect(0, 0, SPLIT, CH); const ink = '#ffb25a', hot = shiftCol(d); gauge(186, 134, 116, d.rpm * 0.93, 9, 0.84, ink, 1, '#ff5a1f'); gauge(456, 134, 116, d.speed / (d.unit === 'mph' ? 275 : 440), 11, 1, ink, d.unit === 'mph' ? 25 : 40, '#ff5a1f'); T('x1000', 186, 204, 17, ink, 'center', 600); T(d.unit, 456, 204, 18, ink, 'center', 600);
    g.fillStyle = '#1d1206'; g.fillRect(292, 60, 58, 74); T(String(d.gear), 321, 100, 70, hot || '#ffcf8a'); g.fillStyle = hot || '#2a0d0a'; g.beginPath(); g.arc(321, 26, 14, 0, 7); g.fill(); g.fillStyle = '#1d1206'; g.fillRect(416, 158, 80, 26); T(String(d.speed), 456, 172, 28, '#ffcf8a');
    T('NOS', 321, 164, 20, ink, 'center', 600); for (let i = 0; i < 8; i++) { g.fillStyle = i / 8 < d.nos ? (d.nosOn ? '#fff' : '#5fc4ff') : '#1c1c20'; g.fillRect(299, 236 - i * 8, 44, 6); }
  },
  mid({ g, T, arc, needle, gauge, bar, hot: shiftCol }, d) { // the radio, with whatever is really playing
    const x = SPLIT, w = CW - SPLIT; g.fillStyle = '#07080d'; g.fillRect(x, 0, w, CH); const L = d.levels, n = 20; for (let i = 0; i < n; i++) { const v = L ? L[Math.floor((i / n) * L.length)] : 0, k = Math.max(1, Math.round(v * 11)); for (let j = 0; j < 11; j++) { g.fillStyle = j < k ? (j > 8 ? '#ff4a48' : d.line) : 'rgba(255,255,255,.06)'; g.fillRect(x + 22 + i * 17, 158 - j * 12, 13, 8); } }
    T(d.track || 'Radio', x + 22, 194, 34, '#fff', 'left'); T(SAY[d.radio] || SAY.off, x + 22, 226, 22, '#8e98b0', 'left', 600);
  },
  pods({ g, T, arc, needle, gauge, bar, hot: shiftCol }, d) { g.fillStyle = '#050506'; g.fillRect(SPLIT, 0, CW - SPLIT, CH); const ink = '#ffb25a'; gauge(SPLIT + 64, 64, 60, d.nos, 4, 1, ink, 0, '#ff5a1f'); gauge(SPLIT + 192, 64, 60, d.tyre, 4, 0.85, ink, 0, '#ff5a1f'); gauge(SPLIT + 320, 64, 60, d.load, 4, 0.9, ink, 0, '#ff5a1f'); T('NOS', SPLIT + 64, 104, 18, ink); T('TYRE', SPLIT + 192, 104, 18, ink); T('TURBO', SPLIT + 320, 104, 18, ink);
    g.fillStyle = '#1d1206'; g.fillRect(SPLIT + 8, 164, 368, 84); T(d.radio === 'playing' ? d.track : SAY[d.radio] || SAY.off, SPLIT + 20, 192, 32, '#ffcf8a', 'left'); const L = d.levels; for (let i = 0; i < 24; i++) { const v = L ? L[Math.floor((i / 24) * L.length)] : 0.03; g.fillStyle = '#ff8a3c'; g.fillRect(SPLIT + 20 + i * 14.6, 242 - v * 28, 11, v * 28 + 2); } },
};
export default {
  look: (p, D) => (D.style === 'box' ? { dash: '#ffb469', slots: { [SOFT]: ['#2a2b31', 0.3, 0.72, 1], [KNOB]: ['#ff9a3c', 0, 1, 0, 0.7] } } : null),
  build,
  face(ui, d, D) { if (D.style === 'box') { paint.box(ui, d); paint.pods(ui, d); } else { paint.gt(ui, d); paint.mid(ui, d); } },
};
