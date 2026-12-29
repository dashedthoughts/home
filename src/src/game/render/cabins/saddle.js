// The first saddle: bars, a small screen, the tank between your knees. What a bike without a file of its own gets, and saddleOf(): the same saddle to another bike's measure.
// o: piv = the stem at the yoke · rake = how far it leans back (radians, minus) · half, up, back = where the hands are from the stem · dash = [x, y, z, tilt], dw, dh = the display · round = a round one
//    mirrors = [x, y, z] of the right one, null = none · black = their shells are black, not in the paint · mirror = [width, height, how much of the picture (0 to 1), tilt] of a flat glass that lies in the bike's own housing, with no stalk · cap = [y, z] of the lid on the tank, null = none · knees = points down the right leg · elbow · screen = (u, v) => a point of the glass · cowl = the dark tray under the display
//    wing = (m, w, mir, s, at) => a bike that draws its own mirrors and what they stand on: m stands still, w turns with the bars, mir takes the picture (then mirrors is null)
import { THREE, Parts, S, CW, CH, area, mat4, lin, clamp, pane, panel, panels, panelGeo, on, screen, disk, rrect } from './kit.js';
import { yoke, controls, sleeve, glove, LOOK } from './tsubame.js';

const { SOFT, GLOSS, METAL, BODY, SLEEVE, LED, KNOB, RUBBER, HOT } = S, SPLIT = 640, UV_DIAL = area(0, 0, CW, CH);

const FIRST = { piv: [0, 1.0, -0.42], rake: undefined, half: 0.36, up: -0.045, back: 0.1, dash: [0, 1.075, -0.585, -0.62], dw: 0.19, dh: 0.0985, mirrors: [0.4, 1.13, -0.58], cap: [1.079, -0.06], elbow: [0.46, 1.0, 0.18], cowl: true, yoke: true, cup: true, knees: [[0.13, 0.95, 0.52, 0.1, 0.1], [0.25, 0.93, 0.2, 0.088, 0.09], [0.265, 0.86, -0.02, 0.07, 0.075], [0.26, 0.7, 0.04, 0.06, 0.06]], screen: null };

const builder = (given) => function* build(D) {
  const o = { ...FIRST, ...given }, kx = o.half / 0.36, yy = (y, x) => y + (o.up + 0.045) * Math.min(1, x / o.half), zz = (z, x) => z + (o.back - 0.1) * Math.min(1, x / o.half); // the bars are drawn once and pulled to where this bike has them
  const m = new Parts(D.eye), w = new Parts(), scr = panels(), mir = panels();
  const piv = o.piv, at = (x, y, z, ...r) => [x * kx, yy(y, Math.abs(x * kx)), zz(z, Math.abs(x * kx)), ...r];
  // what turns with the bars (local to the stem): clamp, clip-ons, levers, hands, cables
  if (o.yoke) yoke(w); else { w.surf((x, a) => [x * 0.118, 0.012 * Math.sin(a), 0.034 * Math.cos(a) * (1 - 0.3 * x * x) - 0.004], lin(-1, 1, 11), lin(0, Math.PI * 2, 12), METAL); w.cyl(0, 0.015, 0, 0.017, 0.019, 0.014, RUBBER, 'y', 6); w.cyl(0, 0.024, 0, 0.009, 0.009, 0.006, METAL, 'y', 16); }
  const wrists = [], elbows = [];
  for (const s of [1, -1]) {
    if (!o.yoke) w.cyl(s * 0.098, 0.018, 0, 0.0215, 0.0215, 0.034, METAL, 'y', 20);
    w.tube([at(s * 0.098, -0.012, 0, 0.016, 0.014), at(s * 0.13, -0.017, 0.012, 0.0125, 0.0125), at(s * 0.25, -0.0315, 0.057, 0.0112, 0.0112)], METAL, 8, 14);
    // the hand: the bar runs out to the side, so the hand is turned to lie along it
    const M = mat4(...at(s * 0.288, -0.0365, 0.072), 0, 0, 0).multiply(new THREE.Matrix4().makeBasis(new THREE.Vector3(s * 0.06, 0.93, 0.36).normalize(), new THREE.Vector3(-s * 0.925, 0.1, -0.36).normalize(), new THREE.Vector3(0, 0, 0).crossVectors(new THREE.Vector3(s * 0.06, 0.93, 0.36).normalize(), new THREE.Vector3(-s * 0.925, 0.1, -0.36).normalize()).multiplyScalar(s > 0 ? 1 : -1)));
{ const up = new THREE.Vector3().setFromMatrixColumn(M, 0), E = new THREE.Vector3(s * o.elbow[0], o.elbow[1], o.elbow[2]); elbows.push(E); controls(w, M, s, up, { cup: o.cup, hose: (r) => [[s * 0.12, o.up * 0.5 + 0.004, -0.07, r, r], [s * 0.07, -0.03, -0.085, r, r], [s * 0.05, -0.12, -0.1, r, r]], loom: (r) => [[s * 0.09, -0.04, -0.05, r, r], [s * 0.05, -0.12, -0.06, r, r]] });
      const pose = new THREE.Matrix4().compose(new THREE.Vector3(...piv), new THREE.Quaternion().setFromEuler(new THREE.Euler(o.rake ?? -0.42, 0, 0)), new THREE.Vector3(1, 1, 1)).invert(); wrists.push(glove(w, M, E.clone().applyMatrix4(pose))); }
    // mirrors on stalks from the nose, or none
    const [mx, my, mz] = o.mirrors || [9, -9, 9]; const [mw, mh, mu, mt] = o.mirror || [0.13, 0.056, 0.4]; if (o.mirrors && !o.mirror) m.tube([[s * (mx - 0.23), my - 0.13, mz - 0.1, 0.009, 0.012], [s * (mx - 0.13), my - 0.055, mz - 0.05, 0.007, 0.01], [s * (mx - 0.055), my - 0.015, mz - 0.02, 0.007, 0.009]], RUBBER, 8, 8); const Mm = o.mirror ? mat4(s * mx, my, mz, mt, 0, 0) : mat4(s * mx, my, mz, -0.05, -s * 0.18, s * 0.08); if (o.mirrors && !o.mirror) { m.geo(new THREE.SphereGeometry(1, 20, 12).scale(0.082, 0.042, 0.03).translate(0, 0, -0.032).applyMatrix4(Mm), o.black ? RUBBER : BODY); m.geo(new THREE.BoxGeometry(0.142, 0.066, 0.01).applyMatrix4(Mm), RUBBER); } panel(mir, Mm.clone().multiply(new THREE.Matrix4().makeTranslation(0, 0, 0.0065)), mw, mh, s > 0 ? [0.76 - mu / 2, 0.1, 0.76 + mu / 2, 0.9] : [0.24 - mu / 2, 0.1, 0.24 + mu / 2, 0.9]);
    o.wing?.(m, w, mir, s, at);
    if (o.cowl) m.tube([[s * 0.13, 0.955, -0.78, 0.012, 0.01], [s * 0.165, 0.99, -0.62, 0.014, 0.012], [s * 0.17, 1.0, -0.46, 0.012, 0.01], [s * 0.15, 0.97, -0.36, 0.008, 0.008]], SOFT, 12, 8);
}
  // the dash pod and what holds it
  const M = o.dash, G = mat4(...M); if (o.round) { const R = o.dw / 2, D2 = S.DARK; m.turn(G, [[R * 0.7, -0.04, D2], [R + 0.001, -0.03, D2], [R + 0.007, -0.006, D2], [R + 0.007, 0.002, METAL], [R + 0.006, 0.0042, METAL], [R + 0.002, 0.0046, METAL], [R + 0.0004, 0.003, D2], [R - 0.0002, -0.0004, D2]], METAL, { seg: 60 }); disk(scr, G, R, area(0, 0, 512, CH), area(512, 0, 512, CH)); }
  else if (o.flush) { m.plate(on(G, 0, 0, -0.0008), rrect(o.dw + 0.012, o.dh + 0.012, 0.012, 5), 0.03, GLOSS, { bevel: 0.0014 }); panel(scr, G, o.dw, o.dh, UV_DIAL, 0, 0.008); }
  else { screen(m, scr, G, o.dw, o.dh, UV_DIAL, { t: 0.0045, d: 0.016, r: 0.007 }); for (const s of [1, -1]) m.bolt(on(G, s * (o.dw / 2 + 0.013), 0, -0.01), 0.0036, METAL); m.plate(on(G, 0, 0, -0.012), [[-o.dw / 2 - 0.019, -0.016], [o.dw / 2 + 0.019, -0.016], [o.dw / 2 + 0.019, 0.016], [-o.dw / 2 - 0.019, 0.016]], 0.006, S.CARBON, { bevel: 0.001 }); }
  m.box(0, M[1] - 0.075, M[2] - 0.035, 0.05, 0.1, 0.03, RUBBER, { rx: -0.3 });
  if (o.cowl) m.surf((x, t) => [x * (0.15 - 0.02 * t), 0.955 + 0.045 * (1 - t) * (1 - x * x) * 0.3 + 0.02 * t, -0.82 + 0.42 * t], lin(-1, 1, 9), lin(0, 1, 6), RUBBER);
  // tank: the real one, plus a filler cap, a strap of light, and the knees that hold it
  if (o.cap) { const [cy, cz] = o.cap; m.surf((r, a) => [Math.cos(a) * 0.036 * r, cy + 0.003 * (r < 0.99), cz + Math.sin(a) * 0.036 * r], [0.02, 0.6, 0.98, 1], lin(0, Math.PI * 2, 26), METAL); for (let k = 0; k < 6; k++) m.ball(Math.cos(k * 1.047) * 0.028, cy + 0.004, cz + Math.sin(k * 1.047) * 0.028, 0.003, 0.002, 0.003, RUBBER, 8, 5); }
  const knees = {}; for (const s of [-1, 1]) { const a = m.i.length; m.tube(o.knees.map(([x, ...r]) => [s * x, ...r]), SLEEVE, 14, 12); knees[s] = [a, m.i.length]; }
  const shield = pane(o.screen || ((u, v) => { const a = (u * 2 - 1) * 1.45, r = 0.115 + 0.055 * v; return [Math.sin(a) * r, 0.985 + 0.2 * v * (0.45 + 0.55 * Math.cos(a)) + 0.012 * Math.cos(a), -0.72 + v * 0.27 - 0.1 * Math.cos(a) * (1 - 0.45 * v)]; }), (u, v) => [(u * 2 - 1) * 0.2, v * 0.3], 21, 9);
  m.bake(); w.bake({ cell: 0.008, reach: 6, strength: 0.9 }); return { shell: m.build(), wheel: w.build(), screens: panelGeo(scr), mirrors: panelGeo(mir), wrists, elbows, knees, glass: [shield], wipers: null, dash: [M[0], M[1] + 0.015, M[2] + 0.025], pivot: piv, rake: o.rake, arm: 0.041, sleeve: sleeve(), slope: 0.3 };
};

function face({ g, T, hot: shiftCol }, d) { // a long bar of revs over a very large number
    const hot = shiftCol(d); g.fillStyle = hot ? '#240609' : '#05070a'; g.fillRect(0, 0, SPLIT, CH); const n = 30; for (let i = 0; i < n; i++) { const k = i / n, h = 34 + 44 * k * k; g.fillStyle = k < d.rpm ? (k > 0.84 ? '#ff2a30' : hot || '#f3f1ea') : k > 0.84 ? 'rgba(255,42,48,.28)' : 'rgba(255,255,255,.12)'; g.fillRect(22 + i * 20, 100 - h, 15, h); }
    T(String(d.speed), 398, 180, 150, '#fff', 'right'); T(d.unit, 412, 222, 30, '#8e98b0', 'left', 600); g.strokeStyle = hot || d.line; g.lineWidth = 6; g.strokeRect(520, 122, 96, 112); T(String(d.gear), 568, 184, 100, hot || '#fff');
    T('NOS', 24, 138, 26, '#8fd8ff', 'left', 600); g.fillStyle = 'rgba(255,255,255,.12)'; g.fillRect(24, 158, 112, 20); g.fillStyle = d.nosOn ? '#fff' : '#37b6ff'; g.fillRect(24, 158, 112 * clamp(d.nos, 0, 1), 20); T('TYRE', 24, 200, 22, '#8e98b0', 'left', 600); g.fillStyle = 'rgba(255,255,255,.12)'; g.fillRect(24, 216, 112, 12); g.fillStyle = d.tyre > 0.85 ? '#ff4a48' : '#a6f08a'; g.fillRect(24, 216, 112 * clamp(d.tyre, 0, 1), 12);
}

/** a saddle to another bike's measure, with a face of its own if it has one: face(ui, d) as in dials.js, on SPLIT by CH points of canvas; with lines = n on 1024 by n, round = on 512 by 512 */
export const clockTime = () => { const n = new Date(); return `${n.getHours()}:${String(n.getMinutes()).padStart(2, '0')}`; }, degrees = (d) => Math.round((Math.abs(d.lean || 0) * 180) / Math.PI);
export const DIAL = [SPLIT, CH], saddleOf = (o, own = face, look = LOOK) => ({ look, build: builder(o), face: (ui, d) => { const { g } = ui; if (o.round) for (const k of [0, 1]) { g.save(); g.beginPath(); g.rect(k * 512, 0, 512, CH); g.clip(); g.translate(k * 512, -k * CH); own(ui, d); g.restore(); } // a round picture, 512 by 512, lies on the canvas as an upper and a lower half
  else { g.save(); g.scale(o.lines ? 1 : CW / SPLIT, o.lines ? CH / o.lines : 1); own(ui, d); g.restore(); } } });
export default saddleOf({});
