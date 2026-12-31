// The first machine from inside. He lies in a closed cabin: the edge of its canopy runs round the outer rim of the picture, two short grips stand close together over a black sill, the white
// nose shows between them and the road, and what the machine has to say is written with light in the glass. No mirrors, no clocks, no levers.
import { THREE, Parts, S, FEEL, CW, CH, area, clamp, fillet, lin, mat4, pane, panel, panels, panelGeo, rrect } from './kit.js';
import { sleeve, glove } from './grips.js';

const { METAL, BODY, STITCH, GLOVE, ARMOUR, SLEEVE, LED, RUBBER, SEAT, SKIN, DARK } = S, V = (...a) => new THREE.Vector3(...a);
const PIV = [0, 0.79, -0.61], RAKE = -0.38, HAND = [0.158, -0.026, 0.045], ELBOW = [0.37, 0.64, -0.16], ARM = 0.041;

/** the sill: from its lip, that lies low in the middle and climbs to both sides, it falls towards him. u = -1..1 across, v = 0 the lip .. 1 */
const sill = (u, v) => { const c = u * u; return [u * (0.37 - 0.02 * v), 0.668 + 0.085 * c - 0.012 * v - 0.2 * v * v, -0.68 + 0.33 * c + 0.34 * v]; };

/** what is seen of his fingers under the bar: not four separate tips but one soft glove round them, two rows of folds with a crease where they bend. In the hand's own space: the bar along y, -x below it, +z towards him */
function under(m, M) {
  const h = new Parts(), P = 0.0212, ys = lin(0.0475, -0.0375, 45), ts = [...lin(3.7, 1.95, 22), 1.88, 1.82, 1.78];
  h.loft(ts.map((t, j) => ys.map((y) => { const k = clamp(Math.round((0.035 - y) / P), 0, 3), d = (y - (0.035 - k * P)) / (P / 2), q = [0.0101, 0.0106, 0.0103, 0.0092][k], side = Math.abs(d) > 1 || (k === 0 && d > 0) || (k === 3 && d < 0), end = clamp((ts[21] + 0.16 - t) / 0.16, 0, 1);
    const f = side ? Math.sqrt(Math.max(0, 1 - Math.min(1, Math.abs(d)) ** 2.4)) : 1 - 0.3 * d * d * d * d - 0.08 * d * d, bend = Math.exp(-(((t - 2.72 - 0.05 * k) / 0.075) ** 2)) * 0.0019 + Math.exp(-(((t - 3.5) / 0.09) ** 2)) * 0.0012, full = 1 + 0.05 * Math.sin((t - 1.9) * 3.4);
    const R = 0.0268 + (q * f * full + 0.0011 - bend) * (j < 22 ? Math.sqrt(1 - end * end * 0.45) : [0.55, 0.2, -0.3][j - 22]); return [Math.cos(t) * R, y - 0.0012, Math.sin(t) * R]; })), GLOVE, { hard: 80 });
  m.join(h, M);
}

function* build(D) {
  const m = new Parts(D.eye), w = new Parts(), scr = panels(), wrists = [], elbows = [], pose = new THREE.Matrix4().compose(V(...PIV), new THREE.Quaternion().setFromEuler(new THREE.Euler(RAKE, 0, 0)), V(1, 1, 1)).invert();
  // ---- the sill: a round lip, satin black behind it, and one thread of light just inside the lip
  const us = lin(-1, 1, 36); m.loft(us.map((u) => [[0.016, 0.03], [0.006, 0.012], [0.002, 0.004], [0, 0]].map(([d, z]) => { const p = sill(u, 0); return [p[0], p[1] - d, p[2] - 0.012 + z * 0.4]; })), DARK, { hard: 60 });
  m.surf((v, u) => sill(u, v), [0, 0.04, 0.12, 0.25, 0.5, 0.8, 1], us, DARK); m.light(m.trace((u, v) => sill(u, v), [[-0.98, 0.075], [-0.5, 0.075], [0, 0.075], [0.5, 0.075], [0.98, 0.075]], 60), 0.0022, LED);
  yield;
  // ---- the grips. They turn together: a flat black bridge, and on each end a short bar in his fist, a ring of light where it ends
  { const o = fillet([[-0.076, -0.013, 0.004], [-0.03, -0.021, 0.02], [0.03, -0.021, 0.02], [0.076, -0.013, 0.004], [0.076, 0.012, 0.004], [0.026, 0.02, 0.02], [-0.026, 0.02, 0.02], [-0.076, 0.012, 0.004]], 0.004, 4); w.plate(mat4(0, -0.004, 0, -Math.PI / 2 + 0.25), o, 0.016, DARK, { bevel: 0.003 }); w.cyl(0, -0.05, -0.012, 0.02, 0.026, 0.09, DARK, 'y', 20); w.plate(mat4(0, -0.0032, 0.001, -Math.PI / 2 + 0.25), rrect(0.052, 0.0022, 0.0009, 2), 0.001, LED, { bevel: 0.0002 }); }
  for (const s of [1, -1]) {
    const up = V(s * 0.05, 0.94, 0.34).normalize(), run = V(-s * 0.93, 0.09, -0.35).addScaledVector(up, 0); run.addScaledVector(up, -run.dot(up)).normalize(); const third = V(0, 0, 0).crossVectors(up, run).multiplyScalar(s > 0 ? 1 : -1), C = V(s * HAND[0], HAND[1], HAND[2]), M = new THREE.Matrix4().makeBasis(up, run, third).setPosition(C), at = (t) => C.clone().addScaledVector(run, t), Q = (t, r) => [...at(t).toArray(), r, r];
    w.tube([Q(0.1, 0.0105), Q(0.07, 0.0115), Q(0.055, 0.0135), Q(-0.05, 0.0145), Q(-0.056, 0.0162), Q(-0.0605, 0.0162)], DARK, 12, 18); w.tube([Q(-0.0605, 0.0135), Q(-0.0635, 0.0135)], LED, 2, 18); w.tube([Q(-0.0635, 0.0162), Q(-0.0705, 0.016), Q(-0.073, 0.012), Q(-0.0735, 0.0004)], METAL, 6, 18); w.tube([Q(0.062, 0.0158), Q(0.0665, 0.0158)], METAL, 2, 18);
    const E = V(s * ELBOW[0], ELBOW[1], ELBOW[2]); elbows.push(E); { const W = glove(w, M, E.clone().applyMatrix4(pose)); under(w, M); W.glove[1] = w.i.length; wrists.push(W); } yield;
  }
  // ---- the edge of the canopy: one frame, drawn for a picture two wide and two high, one metre ahead of the lens; move() below pulls it to the picture there is. Outside it, the dark inside of the shell
  const f = new Parts([0, 0, 0]), n = 72, rim = (k, z, q = 9) => Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), l = (Math.abs(c) ** q + Math.abs(s) ** q) ** (-1 / q); return [c * l * k, s * l * k * (s < 0 ? 1.35 : 1), z]; }); // open below: there his arms and the sill close it
  f.loft([rim(1.022, -1.06), rim(1.0, -1.022), rim(0.99, -1.0), rim(0.992, -0.985), rim(1.01, -0.978), rim(2.4, -0.97, 30)], DARK, { loop: true, hard: 80 }); f.loft([rim(1.0205, -1.061), rim(1.0235, -1.058)], METAL, { loop: true });
  // what it says stands in the air over the nose, in light
  panel(scr, mat4(0, 0.858, -0.7, -0.36), 0.3, 0.112, area(0, 0, CW, CH), 0.012);
  w.bake({ cell: 0.008, reach: 6, strength: 0.45 });
  return { shell: m.build(), wheel: w.build(), screens: panelGeo(scr), mirrors: panelGeo(panels()), wrists, elbows, glass: [pane((u, v) => [(u - 0.5) * 0.002, 0.5 + v * 0.002, -0.7], (u, v) => [u, v], 2, 2)], dash: [0, 0.8, -0.66], pivot: PIV, rake: RAKE, arm: ARM, sleeve: sleeve(), slope: 0.3, beam: true, loose: f.build(), charm: [0, 0, 0], move };
}

/** the canopy goes with the head, a little behind it: charm = the frame, lens = the camera, seat = what it hangs in */
const P = new THREE.Vector3(), Q = new THREE.Quaternion(), K = new THREE.Vector3(), I = new THREE.Matrix4(), L = new THREE.Matrix4(), late = { x: 0, y: 0, r: 0 };
function move(charm, B, dt, lens, seat, lean = 0) {
  if (!lens) return; const k = dt ? 1 - Math.exp(-dt * 6) : 1; late.x += (clamp(B.lat || 0, -14, 14) * 0.0016 - late.x) * k; late.y += (clamp(B.long || 0, -14, 14) * 0.0011 - late.y) * k; late.r += (lean * 0.05 - late.r) * k;
  I.copy(seat.matrix).invert().multiply(L.compose(lens.position, lens.quaternion, K.set(1, 1, 1))).decompose(P, Q, K); const h = Math.tan((lens.fov * Math.PI) / 360) * 0.4; charm.position.copy(P); charm.quaternion.copy(Q); charm.rotateZ(late.r); charm.translateX(late.x * 0.4); charm.translateY(late.y * 0.4); charm.scale.set(h * lens.aspect, h, 0.4);
}

const W = 1024, H = 384, SEG = [[1, 1, 1, 0, 1, 1, 1], [0, 0, 1, 0, 0, 1, 0], [1, 0, 1, 1, 1, 0, 1], [1, 0, 1, 1, 0, 1, 1], [0, 1, 1, 1, 0, 1, 0], [1, 1, 0, 1, 0, 1, 1], [1, 1, 0, 1, 1, 1, 1], [1, 0, 1, 0, 0, 1, 0], [1, 1, 1, 1, 1, 1, 1], [1, 1, 1, 1, 0, 1, 1]]; // top, upper left, upper right, middle, lower left, lower right, foot
/** black is nothing here: only what is lit stands in the glass. The speed, and round it one open ring in two halves: left what is in the tank, right how hard it pulls, or brakes */
function face({ g, T }, d) {
  g.save(); g.scale(1, CH / H); g.fillStyle = '#000'; g.fillRect(0, 0, W, H); g.lineCap = 'round'; g.lineJoin = 'round'; const X = W / 2, line = d.line || '#fff';
  const glow = (f, col, w) => { g.strokeStyle = col; for (const [a, k] of [[0.1, 4.5], [0.22, 2.3], [1, 1]]) { g.globalAlpha = a; g.lineWidth = w * k; g.beginPath(); f(); g.stroke(); } g.globalAlpha = 1; };
  const s = String(d.speed), cw = 92, ch = 168, gap = 34, x0 = X - (s.length * (cw + gap) - gap) / 2, y0 = 84;
  glow(() => [...s].forEach((q, i) => { const o = SEG[+q], x = x0 + i * (cw + gap), y = y0 + ch / 2, e = y0 + ch, r = x + cw; [[x, y0, r, y0], [x, y0, x, y], [r, y0, r, y], [x, y, r, y], [x, y, x, e], [r, y, r, e], [x, e, r, e]].forEach(([a, b, p, z], j) => { if (o[j]) { g.moveTo(a, b); g.lineTo(p, z); } }); }), '#f2fbff', 8); T(d.unit, X, 304, 38, '#a9b8c8', 'center', 600);
  const half = (side, q, col) => { const a = (t) => (side < 0 ? Math.PI * (0.80 + 0.40 * t) : Math.PI * (0.20 - 0.40 * t)), R = 330, arc = (t) => { g.moveTo(X + Math.cos(a(0)) * R, 176 + Math.sin(a(0)) * R * 0.62); for (let i = 1; i <= 30; i++) g.lineTo(X + Math.cos(a((t * i) / 30)) * R, 176 + Math.sin(a((t * i) / 30)) * R * 0.62); }; g.strokeStyle = 'rgba(200,225,245,.16)'; g.lineWidth = 4; g.beginPath(); arc(1); g.stroke(); if (q > 0.01) glow(() => arc(Math.min(1, q)), col, 7); };
  const back = d.brake > 0.05; half(-1, d.nos, d.nosOn ? '#ffffff' : line); half(1, back ? d.brake : d.throttle, back ? '#ffa23c' : '#eaf6ff'); g.restore();
}

/** white leathers and white gloves with a thread of light down the arm; all that belongs to the machine is black */
const look = (p) => { const line = p.line || '#ffffff'; return { dash: '#dcecff', thread: '#8d939e', mood: ['#cfe4ff', 0.25, 0.68, -0.6],
  slots: { [GLOVE]: ['#bfc3ca', 0.35, 0.42, FEEL.PLAIN], [SLEEVE]: ['#aeb2ba', 0.35, 0.46, FEEL.PLAIN], [SEAT]: ['#ccd0d6', 0.4, 0.36, FEEL.PLAIN], [ARMOUR]: ['#eceef2', 0.6, 0.24, FEEL.PLAIN], [STITCH]: [line, 0, 1, 0, 0.55], [LED]: [line, 0, 1, 0, 0.75], [DARK]: ['#0d0e11', 0.5, 0.3, FEEL.PLAIN], [METAL]: ['#3a3e45', 0.9, 0.28, FEEL.PLAIN], [RUBBER]: ['#8d929b', 0.3, 0.5, FEEL.PLAIN], [BODY]: ['#d9dce1', 0.5, 0.2, FEEL.PLAIN], [SKIN]: ['#121318', 0.3, 0.7, FEEL.LEATHER] } }; };
export default { look, build, face };
