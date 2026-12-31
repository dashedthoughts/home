// COLOSSE: the wheel, and what the driver reads. A rim with a flat foot in black leather, bright arms, a round plain middle, and a round blue button on each side. Behind it one
// real speedometer with a needle, and a dark screen on each side of it that says the rest.
import { THREE, Parts, S, area, disk, disc, mat4, on, lin, mix, clamp, fillet, rrect, skin, screen } from './kit.js';
import { rim, flatRim } from './fittings.js';
import { hands } from './hands.js';
import { SAY } from './dials.js';

const { SOFT, GLOSS, METAL, DARK, RUBBER, LED, KNOB, ACCENT } = S, SILVER = S.ARMOUR, TAU = Math.PI * 2;
/** where things lie on the canvas: x, y, w, h */
const DIAL = [0, 0, 256, 256], LEFT = [262, 0, 300, 220], RIGHT = [568, 0, 300, 220];

export function instruments(m, scr, D) {
  const X = D.wheel[0], M = mat4(X, 0.722, -0.53, -0.34), r = 0.069;
  m.turn(M, [[r + 0.0105, -0.07], [r + 0.011, 0.014], [r + 0.0098, 0.021], [r + 0.0078, 0.023], [r + 0.006, 0.02], [r + 0.0045, 0.006], [r + 0.004, 0.0014, SILVER], [r + 0.0004, 0.0006, SILVER], [r - 0.0004, -0.001]], METAL, { seg: 40, hard: 50 }); disk(scr, M, r, area(...DIAL));
  for (const s of [-1, 1]) screen(m, scr, mat4(X + s * 0.143, 0.722, -0.52, -0.34, -s * 0.24), 0.108, 0.0792, area(...(s < 0 ? LEFT : RIGHT)), { t: 0.004, d: 0.02, r: 0.012, frame: GLOSS, rim: 0.0016 });
  m.loft([0, 0.5, 1].map((t) => lin(-0.23, 0.23, 13).map((a) => [X + a, mix(0.636, 0.62, t) - 0.1 * a * a, mix(-0.57, -0.47, t)])), DARK); // the shelf they stand on
}

/** what stands still behind the wheel: a cowl, two bright paddles, two stalks */
export function column(m, D) {
  const W = mat4(D.wheel[0], D.wheel[1], D.wheel[2], -D.tilt); m.turn(on(W, 0, 0, -0.03), [[0.0001, -0.2], [0.05, -0.2], [0.058, -0.04], [0.05, -0.02], [0.0001, -0.018]], DARK, { seg: 24 });
  m.loft([[-0.055, 0.052, 0.036], [-0.11, 0.07, 0.044], [-0.2, 0.08, 0.05]].map(([z, a, h]) => lin(0, Math.PI, 11).map((q) => [Math.cos(q) * a, 0.012 + Math.sin(q) * h, z])), SOFT, { M: W, hard: 70 });
  for (const s of [-1, 1]) { const f = fillet([[0.05, -0.01, 0.004], [0.115, -0.012, 0.01], [0.15, 0.0, 0.012], [0.148, 0.058, 0.014], [0.13, 0.066, 0.01], [0.114, 0.022, 0.016], [0.05, 0.014, 0.004]].map(([x, y, r]) => [x * s, y, r]), 0.006, 3); if (s < 0) f.reverse(); m.plate(on(W, 0, 0, -0.034), f, 0.005, SILVER, { bevel: 0.0014 });
    m.sweep([[s * 0.05, 0.018, -0.07, 0.8], [s * 0.11, 0.028, -0.075, 0.9], [s * 0.18, 0.034, -0.07, 1.1]].map(([x, y, z, k]) => [...new THREE.Vector3(x, y, z).applyMatrix4(W).toArray(), k]), rrect(0.011, 0.015, 0.004, 3), DARK, { n: 8, up: [0, 0, 1] }); }
}

export function wheel(w, D) {
  const R = D.rim, sec = fillet([[-0.0165, -0.011], [0, -0.0172], [0.0156, -0.0105], [0.0162, 0.004], [0.003, 0.016], [-0.0135, 0.0118]], 0.0095, 2), flat = flatRim(R, 0.82, 0.024), line = (a) => { const [x, y] = flat(a); return [x, y, 1 + 0.08 * Math.exp(-(((Math.sin(a) - 0.3) / 0.22) ** 2))]; };
  rim(w, line, sec, SOFT, { n: 64 });
  { const as = lin(0, TAU, 97), f = skin(as.map((a) => { const p = line(a), l = Math.hypot(p[0], p[1]); return sec.map(([u, v]) => { const k = (l + u * p[2] * 1.012) / l; return [p[0] * k, p[1] * k, v * p[2] * 1.012]; }); }), as), i = sec.length - 2; w.seam(w.trace(f, [[0.02, i], [TAU - 0.02, i]], 92), SOFT, { two: false, w: 0.006 }); }
  // the arms: two to each side that open like a fork, two that run down to the flat foot
  const arm = (P, r = 0.006) => { for (const s of [-1, 1]) { const o = fillet(P.map(([x, y, q]) => [x * s, y, q]), r, 3); if (s < 0) o.reverse(); w.plate(on(mat4(0, 0, 0.012), 0, 0, 0, 0, -s * 0.05), o, 0.011, SILVER, { bevel: 0.0035 }); } };
  arm([[0.045, 0.004, 0.004], [0.095, 0.004, 0.02], [0.166, 0.012, 0.004], [0.165, 0.036, 0.004], [0.1, 0.022, 0.02], [0.045, 0.03, 0.004]]); arm([[0.045, -0.034, 0.004], [0.1, -0.032, 0.02], [0.167, -0.036, 0.004], [0.169, -0.016, 0.004], [0.1, -0.014, 0.02], [0.045, -0.01, 0.004]]); arm([[0.018, -0.045, 0.004], [0.034, -0.095, 0.02], [0.044, -0.142, 0.004], [0.066, -0.14, 0.004], [0.053, -0.09, 0.02], [0.042, -0.04, 0.004]]);
  for (const s of [-1, 1]) {
    const P = on(mat4(0, 0, 0.0125), 0, 0, 0, 0, -s * 0.05); w.plate(on(P, s * 0.112, -0.004, -0.002), rrect(0.056, 0.026, 0.008, 3), 0.008, GLOSS, { bevel: 0.001 }); for (const k of [-1, 0, 1]) w.key(on(P, s * (0.112 + k * 0.0165), -0.004, -0.0014), 0.0145, 0.02, { slot: DARK, mark: LED, r: 0.003, out: 0.0016 });
    const B = mat4(s * 0.082, -0.066, 0.006); w.sweep([[s * 0.046, -0.044, 0, 1], [s * 0.082, -0.066, 0, 1]], rrect(0.022, 0.012, 0.005, 2), SILVER, { n: 3 }); w.turn(B, [[0.019, -0.01], [0.019, 0.0065], [0.0178, 0.009], [0.0158, 0.0094], [0.0152, 0.0082, ACCENT], [0.0148, 0.0098, ACCENT], [0.0125, 0.0112, ACCENT], [0.0001, 0.0122, ACCENT]], SILVER, { seg: 20 }); w.face(on(B, 0, 0, 0.0124), s > 0 ? rrect(0.0024, 0.012, 0.0008, 1) : disc(0.0034, 14), KNOB); // starts, and tempers
  }
  // the middle: a round of leather in a bright ring, plain
  w.turn(mat4(0, 0, 0.004), [[0.06, -0.02], [0.061, 0.008], [0.0585, 0.017], [0.0545, 0.0205, METAL], [0.052, 0.0205, METAL], [0.0505, 0.019], [0.046, 0.022], [0.03, 0.0262], [0.0001, 0.0278]], SOFT, { seg: 36, hard: 34 }); w.turn(mat4(0, 0, 0.0318), [[0.0135, -0.001], [0.0135, 0.0008], [0.0128, 0.0014], [0.0001, 0.0014]], SILVER, { seg: 22 });
  void RUBBER; void clamp; return { wrists: hands(w, R, { grip: 0.24 }), elbows: [1, -1].map((s) => new THREE.Vector3(D.wheel[0] + s * 0.29, 0.48, 0.6)) };
}

// ---------------------------------------------------------------- the pictures
const INK = '#f1f4f8', GREY = '#93a0b0', BLUE = '#6fc3f2', RED = '#ff4a3d', A0 = Math.PI * 0.75, SPAN = Math.PI * 1.5;
export function face(ui, d) {
  const { g, T, box, arc, line } = ui, now = ui.hot(d), top = /mph/i.test(d.unit) ? 320 : 500; box(0, 0, 1024, 256, '#05070a');
  { const c = 128, R = 122, at = (k) => A0 + SPAN * k, q = g.createRadialGradient(c, c, 20, c, c, 126); q.addColorStop(0, '#1d2229'); q.addColorStop(1, '#080a0d'); g.fillStyle = q; g.beginPath(); g.arc(c, c, 126, 0, 7); g.fill(); arc(c, c, R, 0, 7, 2.6, 'rgba(220,230,245,.6)');
    for (let i = 0; i <= 50; i++) { const a = at(i / 50), x = Math.cos(a), y = Math.sin(a), big = i % 5 === 0; line(c + x * (R - 4), c + y * (R - 4), c + x * (R - (big ? 20 : 11)), c + y * (R - (big ? 20 : 11)), big ? 3.2 : 1.4, INK); if (i % 10 === 0) T(String((top * i) / 50), c + x * (R - 38), c + y * (R - 38) + 1, 22, INK, 'center', 600); }
    T(String(d.speed), c, c + 66, 38, INK, 'center', 700); T(d.unit, c, c + 91, 15, GREY, 'center', 600); const a = at(clamp(d.speed / top, 0, 1.02)), x = Math.cos(a), y = Math.sin(a); line(c - x * 20, c - y * 20, c + x * (R - 10), c + y * (R - 10), 5, RED, 'round'); g.fillStyle = '#c7ced8'; g.beginPath(); g.arc(c, c, 14, 0, 7); g.fill(); g.fillStyle = '#20252c'; g.beginPath(); g.arc(c, c, 9, 0, 7); g.fill(); }
  { const x0 = 262, w = 300; box(x0, 0, w, 220, now || '#0a0e13'); const ink = now ? '#05070a' : INK, v = clamp(d.rpm, 0, 1.02); T(String(d.gear), x0 + 150, 92, 108, ink, 'center', 700); T('GEAR', x0 + 150, 24, 17, now ? ink : GREY, 'center', 600); for (let i = 0; i < 24; i++) box(x0 + 18 + i * 11, 164, 8, 30, i / 24 < v ? (i > 20 ? RED : i > 16 ? INK : BLUE) : 'rgba(255,255,255,.12)'); T(`${(v * 7).toFixed(1)}`, x0 + 18, 146, 19, now ? ink : GREY, 'left', 600); T('x1000', x0 + w - 18, 146, 15, now ? ink : GREY, 'right', 600); }
  { const x0 = 568, w = 300, warm = d.tyre > 0.85 ? RED : d.tyre < 0.3 ? '#7ab4ff' : BLUE; box(x0, 0, w, 220, '#0a0e13'); T('BOOST', x0 + 18, 26, 18, GREY, 'left', 600); T(`${Math.round(clamp(d.nos, 0, 1) * 100)}`, x0 + w - 18, 28, 34, d.nosOn ? '#fff' : INK, 'right', 700); box(x0 + 18, 50, w - 36, 9, 'rgba(255,255,255,.13)'); box(x0 + 18, 50, (w - 36) * clamp(d.nos, 0, 1), 9, d.nosOn ? '#fff' : BLUE);
    T('POWER', x0 + 18, 84, 18, GREY, 'left', 600); box(x0 + 100, 79, w - 118, 9, 'rgba(255,255,255,.13)'); box(x0 + 100, 79, (w - 118) * clamp(d.load, 0, 1), 9, '#ff9d3c'); T(d.tyre > 0.85 ? 'TYRES HOT' : d.tyre < 0.3 ? 'TYRES COLD' : 'TYRES GOOD', x0 + 18, 116, 18, warm, 'left', 600); box(x0 + 18, 136, w - 36, 1.5, 'rgba(255,255,255,.2)');
    let t = d.track || 'Radio'; g.font = `600 23px ${ui.F}`; while (t.length > 3 && g.measureText(t).width > w - 40) t = `${t.slice(0, -2).trimEnd()}…`; T(t, x0 + 18, 162, 23, INK, 'left', 600); T(SAY[d.radio] || SAY.off, x0 + 18, 190, 17, '#9fb2c8', 'left', 500); }
}
