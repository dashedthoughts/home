// The first saddle: bars, a small screen, the tank between your knees. What a bike without a file of its own gets.
import { THREE, Parts, S, CH, area, mat4, lin, clamp, pane, panel, panels, panelGeo } from './kit.js';
import { hand } from './hands.js';

const { SOFT, GLOSS, METAL, BODY, SLEEVE, LED, KNOB, RUBBER, HOT } = S, SPLIT = 640, UV_DIAL = area(0, 0, SPLIT, CH);

function* build(D) {
  const m = new Parts(D.eye), w = new Parts(), scr = panels(), mir = panels();
  const piv = [0, 1.0, -0.42];
  // what turns with the bars (local to the stem): clamp, clip-ons, levers, hands, cables
  w.surf((x, a) => [x * 0.118, 0.012 * Math.sin(a), 0.034 * Math.cos(a) * (1 - 0.3 * x * x) - 0.004], lin(-1, 1, 11), lin(0, Math.PI * 2, 12), METAL); w.cyl(0, 0.015, 0, 0.017, 0.019, 0.014, RUBBER, 'y', 6); w.cyl(0, 0.024, 0, 0.009, 0.009, 0.006, METAL, 'y', 16);
  const wrists = [], elbows = [];
  for (const s of [1, -1]) {
    w.cyl(s * 0.098, 0.018, 0, 0.0215, 0.0215, 0.034, METAL, 'y', 20); w.cyl(s * 0.098, 0.037, 0, 0.012, 0.012, 0.006, s > 0 ? HOT : LED, 'y', 14);
    w.tube([[s * 0.098, -0.012, 0, 0.018, 0.014], [s * 0.15, -0.02, 0.018, 0.0125, 0.0125], [s * 0.36, -0.045, 0.1, 0.0125, 0.0125]], METAL, 8, 10); w.tube([[s * 0.225, -0.029, 0.047, 0.0175, 0.0175], [s * 0.352, -0.044, 0.097, 0.0175, 0.0175]], RUBBER, 5, 12); w.ball(s * 0.362, -0.0455, 0.101, 0.016, 0.016, 0.012, METAL, 12, 8);
    w.box(s * 0.196, -0.018, 0.034, 0.05, 0.034, 0.04, GLOSS, { ry: -s * 0.37 }); w.box(s * 0.2, 0.0, 0.05, 0.012, 0.004, 0.01, s > 0 ? HOT : KNOB, { ry: -s * 0.37 });
    w.tube([[s * 0.18, -0.02, 0.002, 0.007, 0.005], [s * 0.26, -0.03, 0.0, 0.008, 0.004], [s * 0.345, -0.042, 0.052, 0.006, 0.004]], METAL, 9, 8); // lever
    w.cyl(s * 0.17, 0.022, -0.006, 0.02, 0.018, 0.03, s > 0 ? GLOSS : METAL, 'y', 16); w.tube([[s * 0.17, 0.0, -0.01, 0.0035, 0.0035], [s * 0.13, 0.03, -0.09, 0.0035, 0.0035], [s * 0.05, -0.02, -0.15, 0.0035, 0.0035]], RUBBER, 10, 6);
    // the hand: the bar runs out to the side, so the hand is turned to lie along it
    const M = mat4(s * 0.288, -0.0365, 0.072, 0, 0, 0).multiply(new THREE.Matrix4().makeBasis(new THREE.Vector3(s * 0.06, 0.93, 0.36).normalize(), new THREE.Vector3(-s * 0.925, 0.1, -0.36).normalize(), new THREE.Vector3(0, 0, 0).crossVectors(new THREE.Vector3(s * 0.06, 0.93, 0.36).normalize(), new THREE.Vector3(-s * 0.925, 0.1, -0.36).normalize()).multiplyScalar(s > 0 ? 1 : -1)));
    hand(w, M); wrists.push(new THREE.Vector3(0.08, -0.106, 0.094).applyMatrix4(M)); elbows.push(new THREE.Vector3(s * 0.46, 1.0, 0.18));
    // mirrors on stalks from the nose
    m.tube([[s * 0.17, 1.0, -0.68, 0.009, 0.012], [s * 0.27, 1.075, -0.63, 0.007, 0.01], [s * 0.345, 1.115, -0.6, 0.007, 0.009]], RUBBER, 8, 8); const Mm = mat4(s * 0.4, 1.13, -0.58, -0.05, -s * 0.18, s * 0.08); m.geo(new THREE.SphereGeometry(1, 20, 12).scale(0.082, 0.042, 0.03).translate(0, 0, -0.032).applyMatrix4(Mm), BODY); m.geo(new THREE.BoxGeometry(0.142, 0.066, 0.01).applyMatrix4(Mm), RUBBER); panel(mir, Mm.clone().multiply(new THREE.Matrix4().makeTranslation(0, 0, 0.0065)), 0.13, 0.056, s > 0 ? [0.56, 0.1, 0.96, 0.9] : [0.04, 0.1, 0.44, 0.9]);
    m.tube([[s * 0.13, 0.955, -0.78, 0.012, 0.01], [s * 0.165, 0.99, -0.62, 0.014, 0.012], [s * 0.17, 1.0, -0.46, 0.012, 0.01], [s * 0.15, 0.97, -0.36, 0.008, 0.008]], SOFT, 12, 8);
}
  // the dash pod and what holds it
  const M = [0, 1.075, -0.585, -0.62]; m.box(M[0], M[1] - 0.006, M[2] - 0.012, 0.208, 0.118, 0.022, GLOSS, { rx: M[3] }); panel(scr, mat4(...M), 0.19, 0.0985, UV_DIAL); m.box(0, 1.0, -0.62, 0.05, 0.1, 0.03, RUBBER, { rx: -0.3 });
  m.surf((x, t) => [x * (0.15 - 0.02 * t), 0.955 + 0.045 * (1 - t) * (1 - x * x) * 0.3 + 0.02 * t, -0.82 + 0.42 * t], lin(-1, 1, 9), lin(0, 1, 6), RUBBER);
  // tank: the real one, plus a filler cap, a strap of light, and the knees that hold it
  m.surf((r, a) => [Math.cos(a) * 0.036 * r, 1.079 + 0.003 * (r < 0.99) - 0.0, -0.06 + Math.sin(a) * 0.036 * r], [0.02, 0.6, 0.98, 1], lin(0, Math.PI * 2, 26), METAL); for (let k = 0; k < 6; k++) m.ball(Math.cos(k * 1.047) * 0.028, 1.083, -0.06 + Math.sin(k * 1.047) * 0.028, 0.003, 0.002, 0.003, RUBBER, 8, 5);
  for (const s of [-1, 1]) m.tube([[s * 0.13, 0.95, 0.52, 0.1, 0.1], [s * 0.25, 0.93, 0.2, 0.088, 0.09], [s * 0.265, 0.86, -0.02, 0.07, 0.075], [s * 0.26, 0.7, 0.04, 0.06, 0.06]], SLEEVE, 14, 12);
  const screen = pane((u, v) => { const a = (u * 2 - 1) * 1.45, r = 0.115 + 0.055 * v; return [Math.sin(a) * r, 0.985 + 0.2 * v * (0.45 + 0.55 * Math.cos(a)) + 0.012 * Math.cos(a), -0.72 + v * 0.27 - 0.1 * Math.cos(a) * (1 - 0.45 * v)]; }, (u, v) => [(u * 2 - 1) * 0.2, v * 0.3], 21, 9);
  return { shell: m.build(), wheel: w.build(), screens: panelGeo(scr), mirrors: panelGeo(mir), wrists, elbows, glass: [screen], wipers: null, dash: [0, 1.09, -0.56], pivot: piv, arm: 0.046, slope: 0.3 };
}

function face({ g, T, hot: shiftCol }, d) { // a long bar of revs over a very large number
    const hot = shiftCol(d); g.fillStyle = hot ? '#240609' : '#05070a'; g.fillRect(0, 0, SPLIT, CH); const n = 30; for (let i = 0; i < n; i++) { const k = i / n, h = 34 + 44 * k * k; g.fillStyle = k < d.rpm ? (k > 0.84 ? '#ff2a30' : hot || '#f3f1ea') : k > 0.84 ? 'rgba(255,42,48,.28)' : 'rgba(255,255,255,.12)'; g.fillRect(22 + i * 20, 100 - h, 15, h); }
    T(String(d.speed), 398, 180, 150, '#fff', 'right'); T(d.unit, 412, 222, 30, '#8e98b0', 'left', 600); g.strokeStyle = hot || d.line; g.lineWidth = 6; g.strokeRect(520, 122, 96, 112); T(String(d.gear), 568, 184, 100, hot || '#fff');
    T('NOS', 24, 138, 26, '#8fd8ff', 'left', 600); g.fillStyle = 'rgba(255,255,255,.12)'; g.fillRect(24, 158, 112, 20); g.fillStyle = d.nosOn ? '#fff' : '#37b6ff'; g.fillRect(24, 158, 112 * clamp(d.nos, 0, 1), 20); T('TYRE', 24, 200, 22, '#8e98b0', 'left', 600); g.fillStyle = 'rgba(255,255,255,.12)'; g.fillRect(24, 216, 112, 12); g.fillStyle = d.tyre > 0.85 ? '#ff4a48' : '#a6f08a'; g.fillRect(24, 216, 112 * clamp(d.tyre, 0, 1), 12);
}

export default { look: () => null, build, face };
