// The safe houses (rules in ../safehouse.js): a garage in a gap between two houses, a warehouse on the docks, a barn on the pass. Each is a real
// room with a floor, a turntable and tools on the wall, behind a shutter that goes up and down. Built once for a map, a piece at a time,
// out of the same two materials as everything else that stands still, so nothing here needs a shader of its own.
//   The sign: one lamp and our mark, a roof over a light. Mint = open, red with a bar = shut. It hangs over the kerb and is read from both ways.
//   Everything is laid out on the plan of safehouse.js: a along the road, u away from it, y up from the floor.
import * as THREE from 'three';
import { getMap, mapId, sample } from '../track/circuit.js';
import { houses, passing, planAt, PLAN, LIFT } from '../safehouse.js';
import { signMaterial, structMaterial } from './lib.js';
import { structBatch, signBatch, panel, finish } from './batch.js';

const MINT = '#a8ffd8', SHUT = '#ff4a34', EN = 'Rajdhani, "Chakra Petch", "Arial Narrow", sans-serif', JP = '"Zen Kaku Gothic New", "Noto Sans JP", "Hiragino Sans", "Yu Gothic", sans-serif';
const { door: DW, doorH: DH, half: HALF, deep: DEEP, bay: BAY, face: FACE } = PLAN, CEIL = 4.25, SLATS = 18, DARK = 3.75, clamp = (v, a, b) => (v < a ? a : v > b ? b : v), mix = (a, b, t) => a + (b - a) * t;
const LOOK = {
  garage: { wall: [0.16, 0.165, 0.155], low: [0.07, 0.085, 0.082], trim: [0.05, 0.052, 0.055], shutter: [0.17, 0.18, 0.185], high: 7.3, plate: '#1a2422', ink: '#dfe9df' },
  shed: { wall: [0.12, 0.14, 0.155], low: [0.075, 0.08, 0.085], trim: [0.05, 0.05, 0.055], shutter: [0.2, 0.12, 0.05], high: 6.6, plate: '#e4dcc4', ink: '#22201c', wide: 10.6 },
  barn: { wall: [0.085, 0.052, 0.032], low: [0.06, 0.055, 0.05], trim: [0.045, 0.028, 0.018], shutter: [0.12, 0.076, 0.044], high: 4.6, plate: '#2a1c12', ink: '#ecdcc0', wood: true },
};

/** the drawings: the mark, open and shut, and the name over each door */
function* drawings(list) {
  const c = document.createElement('canvas'), W = 1024, H = 512, uv = {}; c.width = W; c.height = H; const g = c.getContext('2d', { willReadFrequently: true }), cut = (n, x, y, w, h) => { uv[n] = [(x + 1) / W, 1 - (y + h - 1) / H, (x + w - 1) / W, 1 - (y + 1) / H]; };
  const mark = (x, col, open) => { g.save(); g.translate(x, 0); g.fillStyle = '#04100c'; g.fillRect(0, 0, 256, 256); g.strokeStyle = col; g.lineWidth = 9; g.strokeRect(12, 12, 232, 232); g.lineWidth = 27; g.lineJoin = 'miter'; g.lineCap = 'butt'; g.beginPath(); g.moveTo(38, 134); g.lineTo(128, 54); g.lineTo(218, 134); g.stroke(); g.beginPath(); g.arc(128, 172, open ? 41 : 32, 0, 7); if (open) { g.fillStyle = col; g.fill(); } else { g.lineWidth = 13; g.stroke(); g.fillStyle = col; g.fillRect(74, 164, 108, 16); } g.restore(); };
  const strokes = function* () {
    mark(0, MINT, true); mark(260, SHUT, false); yield;
    for (const [i, h] of list.entries()) { const L = LOOK[h.kind], y = 260 + i * 84; g.fillStyle = L.plate; g.fillRect(0, y, 1000, 80); g.textBaseline = 'middle'; g.fillStyle = L.ink; g.textAlign = 'left'; let s = 62; do g.font = `700 ${s}px ${EN}`; while (g.measureText(h.name).width > 560 && (s -= 2) > 20); g.fillText(h.name, 28, y + 43); g.textAlign = 'right'; s = 48; do g.font = `700 ${s}px ${JP}`; while (g.measureText(h.jp).width > 350 && (s -= 2) > 18); g.fillText(h.jp, 972, y + 42); yield; }
    tex.needsUpdate = true;
  };
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8; cut('open', 0, 0, 256, 256); cut('shut', 260, 0, 256, 256); list.forEach((h, i) => cut(h.id, 0, 260 + i * 84, 1000, 80));
  const paint = () => finish(strokes()); yield* strokes(); if (document.fonts && !document.fonts.check('700 40px Rajdhani')) document.fonts.load('700 40px Rajdhani').then(paint).catch(() => {});
  return { tex, uv };
}

const V3 = {}, NIGHT = [0.62, 0.72, 0.95], TUBE = [1, 0.82, 0.58];
/** one house as geometry. T = lettering that never changes */
function build(h, road, Q, T, uv) {
  const o = h.o, Y = o.y + LIFT, cs = Math.cos(o.h), sn = Math.sin(o.h), L = LOOK[h.kind], d0 = h.door, b = Q.at(o.x, o.z), share = [];
  const at = (a, u, y) => { planAt(h, a, u, V3); return [V3.x, Y + y, V3.z]; };
  const nrm = (n) => [sn * n[0] + cs * n[1] * h.side, n[2], -cs * n[0] + sn * n[1] * h.side];
  let seed = Math.round(h.s); const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  /** the light on a spot. Inside: two tubes on the ceiling and a lamp on the bench. Outside: the lamp over the door and what the street sends */
  const IN = [[-1.7, d0 + 4.2, 4.05, 1.5], [1.7, d0 + 4.2, 4.05, 1.5], [0, d0 + DEEP - 1.1, 1.75, 0.95]];
  let tubes = 0; // how much of the light just worked out comes from the tubes: that part can be switched off
  const inside = (p, n) => { let e = 0.035; tubes = 0; for (const [a, u, y, k] of IN) { const x = a - p[0], z = u - p[1], w = y - p[2], d = Math.sqrt(x * x + z * z + w * w) + 0.01, c = (x * n[0] + z * n[1] + w * n[2]) / d; const q = (k * Math.max(0.12, c)) / (0.55 + d * d * 0.16); e += q; if (k > 1) tubes += q; } const low = 0.72 + 0.28 * clamp(p[2] / 0.5, 0, 1); tubes /= e; return TUBE.map((t) => t * e * low); };
  const outside = (p, n) => { tubes = 0; const x = -p[0], z = d0 - 1.1 - p[1], w = 4.3 - p[2], d = Math.sqrt(x * x + z * z + w * w) + 0.01, c = Math.max(0.05, (x * n[0] + z * n[1] + w * n[2]) / d), e = (1.7 * c) / (0.4 + d * d * 0.13), s = 0.42 + 0.2 * n[2]; return [s * NIGHT[0] + e * 1.0, s * NIGHT[1] + e * 0.9, s * NIGHT[2] + e * 0.72]; };
  /** a flat piece between four corners [a, u, y], cut fine enough for the light on it. n = which way it faces */
  function sheet(p, n, col, { lit = inside, nu = 1, nv = 1, glow = 0, band = null, tube = 0 } = {}) {
    const W = nrm(n);
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
      const k = b.n, c = band ? band(i, j) : 1; for (const [x, y] of [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]]) { const s = x / nu, t = y / nv, q = [0, 1, 2].map((m) => mix(mix(p[0][m], p[1][m], s), mix(p[3][m], p[2][m], s), t)), l = glow ? [1, 1, 1] : lit(q, n), w = at(q[0], q[1], q[2]); b.a.position.push(...w); b.a.normal.push(...W); b.a.aC.push(col[0] * l[0] * c, col[1] * l[1] * c, col[2] * l[2] * c, glow); share.push(glow ? tube : tubes); }
      b.idx.push(k, k + 1, k + 2, k, k + 2, k + 3); b.n += 4;
    }
  }
  /** a box on the plan: centre, size, colour */
  function block(a, u, y, wa, wu, wy, col, opt = {}) {
    const A = a - wa / 2, B = a + wa / 2, C = u - wu / 2, D = u + wu / 2, E = y - wy / 2, F = y + wy / 2;
    sheet([[A, C, E], [B, C, E], [B, C, F], [A, C, F]], [0, -1, 0], col, opt); sheet([[A, D, E], [B, D, E], [B, D, F], [A, D, F]], [0, 1, 0], col, opt); sheet([[A, C, E], [A, D, E], [A, D, F], [A, C, F]], [-1, 0, 0], col, opt); sheet([[B, C, E], [B, D, E], [B, D, F], [B, C, F]], [1, 0, 0], col, opt); sheet([[A, C, F], [B, C, F], [B, D, F], [A, D, F]], [0, 0, 1], col, opt); if (E > 0.3) sheet([[A, C, E], [B, C, E], [B, D, E], [A, D, E]], [0, 0, -1], col, opt);
  }
  const out = { lit: outside }, drum = (a, u, y, R, H, col, opt = {}, n = 10) => { for (let i = 0; i < n; i++) { const p = (i / n) * 6.2832, q = ((i + 1) / n) * 6.2832, m = (p + q) / 2; sheet([[a + Math.cos(p) * R, u + Math.sin(p) * R, y], [a + Math.cos(q) * R, u + Math.sin(q) * R, y], [a + Math.cos(q) * R, u + Math.sin(q) * R, y + H], [a + Math.cos(p) * R, u + Math.sin(p) * R, y + H]], [Math.cos(m), Math.sin(m), 0], col, opt); sheet([[a, u, y + H], [a + Math.cos(p) * R, u + Math.sin(p) * R, y + H], [a + Math.cos(q) * R, u + Math.sin(q) * R, y + H], [a, u, y + H]], [0, 0, 1], col, opt); } };
  const rib = (dark) => (i) => (i % 2 ? 1 : dark), plank = Array.from({ length: 80 }, () => 0.72 + 0.5 * rnd()), wall = L.wood ? (i) => plank[i % 80] * (i % 7 === 0 ? 0.5 : 1) : rib(0.82);

  // ---- outside: the ramp up from the road, the ground before the door, and stone posts where the rail stops
  // The road slopes past the door and leans: the ramp starts on it and ends level, by the same rule that lifts the car (floor in ../safehouse.js)
  const q0 = {}, ground = (a, u) => { sample(road, h.s + a, q0); const e = q0.y - Math.sin(q0.cam) * u * h.side - Y, t = clamp((u - h.w - 0.2) / (FACE - 1), 0, 1); return e * (1 - t * t * (3 - 2 * t)) + 0.014; }, edge = (a) => ground(a, h.w), CONC = [0.12, 0.12, 0.116], US = [-0.35, 0.3, 0.9, 1.5, 2.2, 3, 4.3];
  for (let i = 0; i < 8; i++) for (let j = 0; j < 6; j++) { const a0 = -8.3 + i * 2.075, a1 = a0 + 2.075, u0 = h.w + US[j], u1 = h.w + US[j + 1], k = 0.88 + 0.12 * ((i + j) % 2); sheet([[a0, u0, ground(a0, u0)], [a1, u0, ground(a1, u0)], [a1, u1, ground(a1, u1)], [a0, u1, ground(a0, u1)]], [0, 0, 1], CONC, { ...out, band: () => k }); }
  sheet([[-8.3, h.w + 4.3, 0.014], [8.3, h.w + 4.3, 0.014], [8.3, d0 + 0.3, 0.014], [-8.3, d0 + 0.3, 0.014]], [0, 0, 1], CONC, { ...out, nu: 8 });
  for (const sd of [-1, 1]) for (let j = 0; j < 6; j++) { const a = sd * 8.3, u0 = h.w + US[j], u1 = h.w + US[j + 1]; sheet([[a, u0, -3], [a, u1, -3], [a, u1, ground(a, u1)], [a, u0, ground(a, u0)]], [sd, 0, 0], CONC, out); }
  // by the bay the wall is solid, comes in lengths of four metres and may run past the post: it has an end of its own there, and a post would stand inside it (buildWalls in track3d.js)
  const len = Math.max(1, Math.round(4 / road.ds)) * road.ds, inWall = (a) => mapId === 'kite' && Math.abs((Math.floor((h.s + a) / len) + 0.5) * len - h.s) >= 6.2;
  for (const sd of [-1, 1]) for (const [a, u] of [[6.75, h.w + 0.72], [6.75, h.w + 2.1]]) { if (u < h.w + 1 && inWall(sd * a)) continue; const y = ground(sd * a, u); drum(sd * a, u, y - 0.4, 0.17, 1.35, [0.42, 0.42, 0.4], out, 8); drum(sd * a, u, y + 0.62, 0.178, 0.16, [0.6, 0.42, 0.05], out, 8); } // the rail ends at a post, not in the air
  for (const sd of [-1, 1]) sheet([[sd * (DW - 0.1), h.w + 4.3, 0.03], [sd * (DW + 0.04), h.w + 4.3, 0.03], [sd * (DW + 0.04), d0, 0.03], [sd * (DW - 0.1), d0, 0.03]], [0, 0, 1], [0.42, 0.4, 0.34], { ...out, nv: 3 }); // two worn lines to aim between

  // ---- the front: walls each side of the door, the beam over it, the room above
  const X = L.wide || HALF, top = L.high, f = d0, face = (a0, a1, y0, y1, col, band = null) => { const n = Math.max(1, Math.round((a1 - a0) / (L.wood ? 0.24 : 0.32))); sheet([[a0, f, y0], [a1, f, y0], [a1, f, y1], [a0, f, y1]], [0, -1, 0], col, { ...out, nu: n, nv: Math.max(1, Math.round((y1 - y0) / 1.6)), band }); };
  for (const [a0, a1] of [[-X, -DW - 0.12], [DW + 0.12, X]]) { face(a0, a1, -3, 1.1, L.low, L.wood ? wall : null); face(a0, a1, 1.1, top, L.wall, wall); sheet([[a0, f - 0.05, 1.08], [a1, f - 0.05, 1.08], [a1, f - 0.05, 1.2], [a0, f - 0.05, 1.2]], [0, -1, 0], L.trim, out); }
  face(-DW - 0.12, DW + 0.12, DH, top, L.wall, wall);
  for (const sd of [-1, 1]) block(sd * (DW + 0.12), f - 0.06, DH / 2, 0.24, 0.24, DH, L.trim, { ...out, nv: 3 }); block(0, f - 0.09, DH + 0.2, DW * 2 + 0.7, 0.28, 0.4, L.trim, out);
  for (let i = 0; i < 6; i++) for (const sd of [-1, 1]) sheet([[sd * DW, f - 0.19, i * 0.3], [sd * (DW + 0.24), f - 0.19, i * 0.3 + 0.12], [sd * (DW + 0.24), f - 0.19, i * 0.3 + 0.27], [sd * DW, f - 0.19, i * 0.3 + 0.15]], [0, -1, 0], [0.5, 0.36, 0.03], out); // hazard stripes at bumper height
  const side = (sd) => { const D = f + DEEP + 0.3; sheet([[sd * X, f, -3], [sd * X, D, -3], [sd * X, D, top], [sd * X, f, top]], [sd, 0, 0], L.wall, { ...out, nu: 30, nv: 3, band: wall }); }; side(-1); side(1); sheet([[-X, f + DEEP + 0.3, -3], [X, f + DEEP + 0.3, -3], [X, f + DEEP + 0.3, top], [-X, f + DEEP + 0.3, top]], [0, 1, 0], L.wall, out);
  if (h.kind === 'garage') { // a flat roof with a parapet, two windows with somebody at home, a downpipe, a cooler on brackets
    sheet([[-X, f, top], [X, f, top], [X, f + DEEP + 0.3, top], [-X, f + DEEP + 0.3, top]], [0, 0, 1], [0.05, 0.05, 0.055], out); block(0, f + 0.02, top + 0.22, X * 2 + 0.12, 0.24, 0.5, L.trim, out);
    for (const [a, on] of [[-3.5, 1], [0, 0], [3.5, 0]]) { block(a, f - 0.03, 5.75, 1.9, 0.12, 1.3, L.trim, out); sheet([[a - 0.85, f - 0.1, 5.2], [a + 0.85, f - 0.1, 5.2], [a + 0.85, f - 0.1, 6.3], [a - 0.85, f - 0.1, 6.3]], [0, -1, 0], on ? [0.3, 0.19, 0.075] : [0.012, 0.016, 0.022], { nu: 6, glow: on ? 0.12 : 0, lit: () => [1, 1, 1], band: (i) => (on && i % 2 ? 0.8 : 1) }); }
    block(4.3, f - 0.32, 4.45, 0.95, 0.42, 0.7, [0.3, 0.3, 0.28], out); drum(4.3, f - 0.56, 4.2, 0.02, 0.5, L.trim, out, 4); block(-X + 0.2, f - 0.09, 3.4, 0.12, 0.14, 7.4, [0.1, 0.1, 0.1], out);
    for (let i = 0; i < 4; i++) drum(4.55, f - 0.55, i * 0.24, 0.36, 0.22, [0.02, 0.02, 0.022], out, 12); block(-4.4, f - 0.4, 0.45, 0.7, 0.5, 0.9, [0.1, 0.17, 0.16], out);
  } else { // a roof with a ridge along the road, its eaves out over the wall
    const mid = f + DEEP / 2 + 0.15, up = top + (h.kind === 'barn' ? 2.9 : 1.9), E = 0.75, roof = h.kind === 'barn' ? [0.07, 0.055, 0.045] : [0.09, 0.1, 0.11], n = h.kind === 'barn' ? 18 : 46;
    for (const [u0, sgn] of [[f - E, -1], [f + DEEP + 0.3 + E, 1]]) { const y0 = top - (E * (up - top)) / (mid - f); sheet([[-X - 0.5, u0, y0], [X + 0.5, u0, y0], [X + 0.5, mid, up], [-X - 0.5, mid, up]], [0, sgn * 0.45, 0.89], roof, { ...out, nu: n, nv: 2, band: rib(0.7) }); sheet([[-X - 0.5, u0, y0 - 0.14], [X + 0.5, u0, y0 - 0.14], [X + 0.5, u0, y0], [-X - 0.5, u0, y0]], [0, sgn, 0], L.trim, out); }
    for (const sd of [-1, 1]) sheet([[sd * X, f, top], [sd * X, f + DEEP + 0.3, top], [sd * X, mid, up], [sd * X, mid, up]], [sd, 0, 0], L.wall, out);
    if (h.kind === 'shed') { for (const sd of [-1, 1]) { const a = sd * 6.9; block(a, f - 0.06, 1.75, 4.2, 0.16, 3.5, [0.08, 0.088, 0.092], { ...out, nv: 14, band: (_, j) => (j % 2 ? 1 : 0.7) }); block(a, f - 0.08, 3.62, 4.6, 0.3, 0.3, L.trim, out); } // the bays next door, shut for good
      sheet([[-X, f - 0.04, top - 1.0], [X, f - 0.04, top - 1.0], [X, f - 0.04, top - 0.72], [-X, f - 0.04, top - 0.72]], [0, -1, 0], [0.42, 0.24, 0.05], out); for (let i = 0; i < 3; i++) block(-4.4 + (i % 2) * 0.1, f - 0.8, 0.08 + i * 0.16, 1.2, 1.1, 0.13, [0.2, 0.14, 0.08], out); drum(4.7, f - 0.7, 0, 0.32, 0.95, [0.04, 0.1, 0.16], out, 12); }
    else { for (let i = 0; i < 5; i++) for (let k = 0; k < 7 - (i % 2); k++) drum(3.35 + k * 0.29 + (i % 2) * 0.14, f - 0.4, 0.14 + i * 0.25 - 0.13, 0.12, 0.24, [0.16, 0.1, 0.055], out, 6); block(-4.2, f - 0.35, 0.5, 1.1, 0.6, 1.0, [0.06, 0.04, 0.026], out); for (const sd of [-1, 1]) block(sd * 3.9, f - 0.05, 2.3, 0.9, 0.1, 0.8, [0.02, 0.018, 0.016], out); }
  }
  // the name over the door, under its own lamp on a bent arm
  const nameY = h.kind === 'garage' ? 3.98 : 3.95, c0 = at(0, f - 0.12, nameY); panel(T.at(o.x, o.z), uv[h.id], ...c0, 6.1, 0.49, o.h + h.side * Math.PI / 2, 0.55);
  block(0, f - 0.55, 4.86, 0.06, 1.1, 0.06, L.trim, out); block(0, f - 1.05, 4.78, 0.44, 0.3, 0.12, L.trim, out); block(0, f - 1.05, 4.7, 0.36, 0.22, 0.03, [1, 0.86, 0.62], { glow: 0.6 });
  // the arm the mark hangs on, out over the kerb
  const su = h.w + 2.7, sa = 3.6; block(sa, (su - 1.6 + f) / 2, 8.12, 0.12, f - su + 1.6, 0.12, L.trim, out); for (const y of [4.18, 8.02]) block(sa, su, y, 0.24, 3.94, 0.12, L.trim, out); for (const u of [su - 1.91, su + 1.91]) block(sa, u, 6.1, 0.24, 0.12, 3.94, L.trim, out); if (top < 8) block(sa, f + 0.1, 6.2, 0.2, 0.2, 4, L.trim, out);

  // ---- inside
  const back = f + DEEP, FL = [0.2, 0.196, 0.185], IW = L.wood ? [0.24, 0.16, 0.1] : [0.34, 0.35, 0.33], IL = L.wood ? [0.17, 0.11, 0.07] : [0.13, 0.2, 0.185];
  sheet([[-BAY, f - 0.05, 0.005], [BAY, f - 0.05, 0.005], [BAY, back, 0.005], [-BAY, back, 0.005]], [0, 0, 1], FL, { nu: 8, nv: 12, band: (i, j) => 0.88 + 0.16 * rnd() * (1 + ((i + j) % 2) * 0.1) });
  for (const sd of [-1, 1]) { const P = (y0, y1) => [[sd * BAY, f, y0], [sd * BAY, back, y0], [sd * BAY, back, y1], [sd * BAY, f, y1]]; sheet(P(0, 1.3), [-sd, 0, 0], IL, { nu: 28, nv: 3, band: L.wood ? wall : null }); sheet(P(1.3, CEIL), [-sd, 0, 0], IW, { nu: 28, nv: 5, band: L.wood ? wall : null }); }
  sheet([[-BAY, back, 0], [BAY, back, 0], [BAY, back, 1.3], [-BAY, back, 1.3]], [0, -1, 0], IL, { nu: 20, nv: 3, band: L.wood ? wall : null }); sheet([[-BAY, back, 1.3], [BAY, back, 1.3], [BAY, back, CEIL], [-BAY, back, CEIL]], [0, -1, 0], IW, { nu: 20, nv: 5, band: L.wood ? wall : null });
  sheet([[-BAY, f, CEIL], [BAY, f, CEIL], [BAY, back, CEIL], [-BAY, back, CEIL]], [0, 0, -1], [0.11, 0.11, 0.105], { nu: 8, nv: 14, band: (_, j) => (j % 3 ? 1 : 0.6) });
  for (const [a0, a1, y0, y1] of [[-BAY, -DW, 0, CEIL], [DW, BAY, 0, CEIL], [-DW, DW, DH, CEIL]]) sheet([[a0, f + 0.12, y0], [a1, f + 0.12, y0], [a1, f + 0.12, y1], [a0, f + 0.12, y1]], [0, 1, 0], IW, { nu: 5, nv: 5, band: L.wood ? wall : null });
  for (const sd of [-1, 1]) sheet([[sd * (DW - 0.01), f - 0.1, 0], [sd * (DW - 0.01), f + 0.12, 0], [sd * (DW - 0.01), f + 0.12, DH], [sd * (DW - 0.01), f - 0.1, DH]], [-sd, 0, 0], L.trim, { nv: 4 });
  block(0, f + 0.42, DH + 0.34, DW * 2 + 0.3, 0.56, 0.6, [0.14, 0.145, 0.15], { nu: 6 }); // the drum the shutter rolls up on
  for (const sd of [-1, 1]) { block(sd * 1.7, f + 4.2, 4.14, 0.26, 3.2, 0.1, [0.3, 0.3, 0.3]); block(sd * 1.7, f + 4.2, 4.07, 0.1, 3.0, 0.05, [1, 0.88, 0.68], { glow: 0.75, tube: 0.985 }); }
  // the turntable: a steel plate in the floor with a painted ring, and tread so that you can see it is one
  { const st = h.stand, n = 40; for (let i = 0; i < n; i++) { const p = (i / n) * 6.2832, q = ((i + 1) / n) * 6.2832, ring = (r0, r1, y, col) => sheet([[Math.cos(p) * r0, st + Math.sin(p) * r0, y], [Math.cos(q) * r0, st + Math.sin(q) * r0, y], [Math.cos(q) * r1, st + Math.sin(q) * r1, y], [Math.cos(p) * r1, st + Math.sin(p) * r1, y]], [0, 0, 1], col); ring(0, 2.75, 0.02, i % 2 ? [0.13, 0.135, 0.14] : [0.115, 0.12, 0.125]); ring(2.75, 2.92, 0.022, (i >> 1) % 2 ? [0.62, 0.44, 0.04] : [0.03, 0.03, 0.03]); } }
  // the bench along the back, a board of tools over it, shelves and tyres down the sides. The corners stay free: the lens stands there
  block(0, back - 0.4, 0.86, 3.7, 0.68, 0.09, [0.3, 0.19, 0.1], { nu: 6 }); block(0, back - 0.36, 0.42, 3.4, 0.5, 0.82, [0.26, 0.05, 0.035], { nu: 6 }); for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) sheet([[-1.55 + i * 0.8, back - 0.615, 0.13 + j * 0.25], [-0.9 + i * 0.8, back - 0.615, 0.13 + j * 0.25], [-0.9 + i * 0.8, back - 0.615, 0.33 + j * 0.25], [-1.55 + i * 0.8, back - 0.615, 0.33 + j * 0.25]], [0, -1, 0], [0.36, 0.075, 0.05]);
  sheet([[-1.75, back - 0.03, 1.25], [1.75, back - 0.03, 1.25], [1.75, back - 0.03, 2.55], [-1.75, back - 0.03, 2.55]], [0, -1, 0], [0.4, 0.33, 0.22], { nu: 4, nv: 2 }); for (let i = 0; i < 15; i++) { const a = -1.58 + i * 0.225, l = 0.3 + 0.55 * rnd(), w = 0.035 + 0.05 * rnd(); block(a, back - 0.06, 2.42 - l / 2, w, 0.03, l, i % 4 ? [0.32, 0.33, 0.35] : [0.4, 0.07, 0.04]); if (i % 3 === 0) block(a, back - 0.06, 2.4, 0.13, 0.035, 0.08, [0.3, 0.31, 0.33]); }
  block(1.35, back - 0.35, 1.04, 0.42, 0.26, 0.26, [0.42, 0.07, 0.04]); drum(-1.4, back - 0.4, 0.91, 0.09, 0.26, [0.05, 0.16, 0.3]); drum(-1.1, back - 0.32, 0.91, 0.07, 0.2, [0.45, 0.36, 0.06]); block(0, back - 0.45, 1.78, 0.34, 0.2, 0.1, [0.05, 0.12, 0.1]); block(0, back - 0.45, 1.72, 0.26, 0.14, 0.02, [1, 0.85, 0.6], { glow: 0.5 });
  for (const sd of [-1, 1]) { for (const y of [1.5, 2.15]) block(sd * (BAY - 0.2), f + 4.4, y, 0.38, 4.4, 0.05, [0.2, 0.2, 0.2], { nv: 1 }); for (let i = 0; i < 12; i++) { const y = i % 2 ? 1.53 : 2.18, u = f + 2.5 + i * 0.34; if (rnd() < 0.3) drum(sd * (BAY - 0.2), u, y, 0.1, 0.24, i % 3 ? [0.3, 0.3, 0.28] : [0.35, 0.09, 0.04], {}, 8); else block(sd * (BAY - 0.2), u, y + 0.15, 0.28, 0.28, 0.3, [[0.28, 0.2, 0.11], [0.09, 0.14, 0.2], [0.24, 0.22, 0.18]][i % 3]); } for (let i = 0; i < 3; i++) drum(sd * (BAY - 0.42), f + 1.35, i * 0.23, 0.33, 0.21, [0.022, 0.022, 0.024], {}, 12); }
  // a calendar and a clock that stopped
  sheet([[-3.1, back - 0.02, 1.7], [-2.6, back - 0.02, 1.7], [-2.6, back - 0.02, 2.4], [-3.1, back - 0.02, 2.4]], [0, -1, 0], [0.5, 0.48, 0.42]); sheet([[-3.1, back - 0.03, 2.1], [-2.6, back - 0.03, 2.1], [-2.6, back - 0.03, 2.4], [-3.1, back - 0.03, 2.4]], [0, -1, 0], [0.42, 0.08, 0.05]);
  return { h, share, at, Y, nrm, sign: [sa, su], lamp: at(0, f - 1.05, 4.62), mark: at(sa, su, 6.1) };
}

export function createHouses(scene, { glows, pools }) {
  let kit = null, of = '', list = []; const C = new THREE.Color(), WARM = new THREE.Color('#ffd9a0'), MC = new THREE.Color(MINT), RC = new THREE.Color(SHUT), RED = new THREE.Color('#ff1424'), BLUE = new THREE.Color('#2448ff'), W = {}, v = new THREE.Vector3(), eye = { a: 0, u: 0, y: 0, set: false, phase: '' };
  /** those of a map that is left behind go with it (place.js, free), if they came with it */
  const clear = () => { if (kit && kit.group.parent === scene) { scene.remove(kit.group); kit.group.traverse((m) => m.geometry?.dispose()); kit.B?.tex.dispose(); kit.glass?.dispose(); } kit = null; list = []; };
  /** the shutter: slats, and between them the light from the other side. Its points are moved, not the mesh, so it is drawn like any other wall */
  function shutter(q, steel) {
    const { h, at } = q, b = structBatch(), c = b.at(0, 0), H = (DH + 0.06) / SLATS, L = LOOK[h.kind], u0 = h.door + 0.02;
    const put = (y0, y1, u, col, glow, n) => { const k = c.n, N = q.nrm([0, -1, n]); for (const [a, y] of [[-DW, y0], [DW, y0], [DW, y1], [-DW, y1]]) { c.a.position.push(...at(a, u, y)); c.a.normal.push(...N); c.a.aC.push(...col, glow); } c.idx.push(k, k + 1, k + 2, k, k + 2, k + 3); c.n += 4; };
    for (let i = 0; i < SLATS; i++) { const s = 0.75 + 0.35 * (i / SLATS); put(i * H, (i + 0.42) * H, u0, L.shutter.map((x) => x * s), 0, 0.3); put((i + 0.42) * H, (i + 0.86) * H, u0, L.shutter.map((x) => x * s * 0.62), 0, -0.3); }
    q.gaps = c.n; for (let i = 0; i < SLATS; i++) put((i + 0.86) * H, (i + 1) * H, u0, [0.3, 0.2, 0.1], 0.05, 0);
    const m = b.meshes(steel)[0], P = m.geometry.attributes.position; P.setUsage(THREE.DynamicDrawUsage); m.geometry.attributes.aC.setUsage(THREE.DynamicDrawUsage); q.shutter = m; q.rest = Float32Array.from({ length: P.count }, (_, i) => P.getY(i)); q.open = 0; q.tint = -1; return m;
  }
  function lift(q, open) { if (Math.abs(open - q.open) < 1e-3) return; q.open = open; const P = q.shutter.geometry.attributes.position, up = open * (DH + 0.04), top = q.Y + DH + 0.06; for (let i = 0; i < P.count; i++) P.setY(i, Math.min(top, q.rest[i] + up)); P.needsUpdate = true; }
  /** what shines through between the slats: r, g, b */
  function tint(q, r, g, b, k) { const key = Math.round(r * 60) * 1e6 + Math.round(g * 60) * 1e3 + Math.round(b * 60) + k * 7; if (key === q.tint) return; q.tint = key; const A = q.shutter.geometry.attributes.aC; for (let i = q.gaps; i < A.count; i++) A.setXYZW(i, r, g, b, k); A.needsUpdate = true; }
  /** the light inside: 1 = tubes on, 0 = only the lamp on the bench. Rewritten when somebody touches the switch, not in between */
  function power(q, k) { if (q.power === k) return; q.power = k; const A = q.parts[0].geometry.attributes.aC, P = A.array; q.full ||= Float32Array.from(P); for (let i = 0; i < q.share.length; i++) { const s = 1 - q.share[i] * (1 - k); if (q.share[i]) for (let c = 0; c < 3; c++) P[i * 4 + c] = q.full[i * 4 + c] * s; } A.needsUpdate = true; const D = q.shutter.geometry.attributes.aC, s = 0.03 + 0.97 * k; /* with the tubes off a shutter is black: only what comes in between its slats is light */ q.slats ||= Float32Array.from(D.array); for (let i = 0; i < q.gaps; i++) for (let c = 0; c < 3; c++) D.array[i * 4 + c] = q.slats[i * 4 + c] * s; D.needsUpdate = true; }
  /** the mark over the kerb, read from both ways: its picture changes when the door does */
  function board(q, B, glass) { const b = signBatch(), c = b.at(0, 0), h = q.h; for (const back of [0, 1]) panel(c, B.uv.open, ...q.mark, 3.7, 3.7, h.o.h + back * Math.PI, 1.5); const f = 0.14; for (let i = 0; i < 8; i++) { const s = i < 4 ? -1 : 1; c.a.position.data[i * 3] += Math.sin(h.o.h) * f * s; c.a.position.data[i * 3 + 2] -= Math.cos(h.o.h) * f * s; } const m = b.meshes(glass)[0]; q.board = m; q.state = 'open'; return m; }
  function show(q, state) { if (q.state === state) return; q.state = state; const A = q.board.geometry.attributes.uv, u = kit.B.uv[state], g = q.board.geometry.attributes.aG; for (let i = 0; i < 8; i++) { A.setXY(i, i % 4 === 0 || i % 4 === 3 ? u[0] : u[2], i % 4 < 2 ? u[1] : u[3]); g.setX(i, state === 'open' ? 1.5 : 1.0); } A.needsUpdate = g.needsUpdate = true; }
  /** the houses of a map, whichever is in use, in steps: { id, group, list, B: their drawings, glass } */
  function* pack(id) {
    const M = getMap(id), H = houses(M.HOUSES || [], M.main), K = { id, group: new THREE.Group(), list: [], B: null, glass: null }; K.group.matrixAutoUpdate = false; if (!H.length) return K;
    const B = (K.B = yield* drawings(H)), glass = (K.glass = signMaterial(B.tex)), steel = structMaterial({ side: THREE.DoubleSide }); yield;
    for (const h of H) { const Q = structBatch(), T = signBatch(), q = build(h, M.main, Q, T, B.uv); yield; q.parts = [...Q.meshes(steel), ...T.meshes(glass), shutter(q, steel), board(q, B, glass)]; for (const m of q.parts) { m.matrixAutoUpdate = false; m.name = m === q.shutter ? 'shutter' : `safe house ${h.id}`; K.group.add(m); } K.list.push(q); yield; }
    return K;
  }
  /** these are the ones in use from now on. Those that were built beside their map stand in it already */
  function take(K) { clear(); kit = K; of = K.id; list = K.list; if (!K.group.parent) scene.add(K.group); }
  const cur = (S) => houses()[S.house.i], here = (q) => list[q.i];

  return {
    pack, take,
    /** once a frame, before the cars. den = the rules (null when nobody drives) */
    update(S, den, t, cam, quiet) {
      if (of !== mapId) take(finish(pack(mapId))); const K = S.house;
      for (const q of list) {
        const d = Math.hypot(q.h.o.x - cam.position.x, q.h.o.z - cam.position.z), on = d < 1100; for (const m of q.parts) m.visible = on; if (!on) continue;
        const mine = K && K.i === q.h.i, why = den ? den.why(q.h) : 'open', state = mine ? (K.phase === 'back' ? 'shut' : 'open') : why === 'open' ? 'open' : 'shut'; show(q, state); const col = state === 'open' ? MC : RC, big = 1 + Math.min(d, 300) * 0.02; lift(q, mine ? 1 - K.shut : 0); power(q, mine && K.phase === 'held' && K.chase ? (K.t < 0.12 ? 1 : K.t < DARK ? 0 : K.t < DARK + 0.1 || quiet ? 1 : K.t < DARK + 0.2 ? 0.35 : 1) : 1);
        // the one lamp: on top of the mark. It burns, it does not blink
        glows.add(q.mark[0], q.mark[1] + 2.5, q.mark[2], 1.9 * big, col, state === 'open' ? 1.5 : 0.9); if (d > 300) continue; glows.add(q.lamp[0], q.lamp[1], q.lamp[2], 1.5, WARM, 0.5); const g = q.at(3.6, q.h.w + 1.4, 0.04), l = q.at(0, q.h.door - 1.5, 0.04); pools.add(g[0], g[1], g[2], 7, col, state === 'open' ? 0.2 : 0.12, 7); pools.add(l[0], l[1], l[2], 6, WARM, 0.2, 6);
        if (mine && K.shut < 0.98) { const p = q.at(0, q.h.door - 1, 0.05); pools.add(p[0], p[1], p[2], 6.4, WARM, 0.5 * (1 - K.shut), 8, q.h.o.h + Math.PI / 2); }
        if (!mine || K.phase !== 'held') { tint(q, 0.34, 0.22, 0.1, 0.06); continue; }
        // the held breath: sirens go by outside, and their light comes in between the slats. Slow: each colour comes round less than twice a second
        let red = 0, blue = 0; const a = K.chase ? passing(K.t) : null; if (a !== null) { const near = Math.exp(-a * a / 60), turn = quiet ? 0.5 : 0.5 + 0.5 * Math.sin(K.t * 8.4); red = near * turn; blue = near * (1 - turn); for (let i = -2; i < 3; i++) { const p = q.at(clamp(i - a * 0.16, -3.2, 3.2), q.h.door + 2.4, 0.045); pools.add(p[0], p[1], p[2], 0.7, C.copy(RED).lerp(BLUE, 1 - turn), 0.5 * near, 5.2, q.h.o.h + Math.PI / 2 - a * 0.02); } W.a = a; }
        W.k = Math.max(red, blue); W.red = red; W.blue = blue; tint(q, 0.12 + red * 1.3, 0.15 + blue * 0.24, 0.24 + blue * 1.5, 0.08 + 0.6 * W.k);
      }
    },
    /** what the police view should add to its lamps while a siren goes by: { x, y, z, k }, or null */
    passing(S) { const K = S.house; if (!K || K.phase !== 'held' || !K.chase || !(W.k > 0.02)) return null; planAt(cur(S), W.a, cur(S).w - 1, v); W.x = v.x; W.y = cur(S).o.y + 1.5; W.z = v.z; return W; },
    /** seat() has put the car on the road as if it went on for ever. On the ramp it climbs to the floor of the house and stands level */
    level(root, S) { const K = S.house, f = K.floor, Y = cur(S).o.y + LIFT + 0.02; root.position.y = mix(root.position.y, Y, f); root.rotation.x *= 1 - f; root.rotation.z *= 1 - f; root.userData.roll = (root.userData.roll || 0) * (1 - f); },
    /** the light a car stands in: under the tubes inside, the street's own outside */
    light(m, S) { const f = S.house.floor, on = list[S.house.i]?.power ?? 1; if (f < 0.05) return; m.uLamp.value = mix(m.uLamp.value, 0.17 + 0.78 * on, f); m.uRc.value.lerp(WARM, f * 0.8); m.uEnv.value.x *= 1 - f * (0.97 - 0.17 * on); if (f > 0.9) { m.uSt.value = on > 0.5 ? 0 : 1; for (const c of m.uSgC.value) c.setScalar(0); m.uEnv.value.w = on > 0.5 ? 0.6 : 0; } },
    /** your own lamps, 1 = on: they go out with the tubes and stay out until the street is quiet */
    lamps(S) { const K = S.house; return K.phase !== 'held' || !K.chase ? 1 : K.t < DARK ? clamp(1 - (K.t - 0.12) / 0.14, 0, 1) : clamp((K.t - DARK - 0.45) / 0.1, 0, 1); },
    /** is this place inside a house? Then no rain falls there */
    roofed(p, S) { const K = S.house; if (!K) return false; const h = cur(S), x = p.x - h.o.x, z = p.z - h.o.z, u = (x * Math.cos(h.o.h) + z * Math.sin(h.o.h)) * h.side, a = x * Math.sin(h.o.h) - z * Math.cos(h.o.h); return Math.abs(a) < BAY && u > h.door && u < h.door + DEEP; },
    /**
     * The lens while the house has your car. In: it stays behind on the road and turns after you, the shutter comes down in front of it.
     * Held: from the back corner of the bay, the car on its turntable and the shutter behind it. Out: from behind the car, following it on to the road.
     * Says false when the lens of the drive should have the picture
     */
    lens(camera, S, dt, clock, fov) {
      const K = S.house, h = cur(S), D = Math.max(0, dt), Y = h.o.y + LIFT; if (eye.phase !== K.phase) { eye.phase = K.phase; eye.set = false; eye.t = 0; }
      eye.t += D; const look = (a, u, y) => { planAt(h, a, u, v); v.y = y; camera.up.set(0, 1, 0); camera.lookAt(v); }, stand = (a, u, y) => { planAt(h, a, u, v); v.y = y; camera.position.copy(v); };
      if (K.phase === 'in' || K.phase === 'back') {
        const p = camera.position; if (K.th < 0.12 && K.u < h.w - 1) { eye.set = false; return false; }
        if (!eye.set) { eye.set = true; const x = p.x - h.o.x, z = p.z - h.o.z; eye.a = x * Math.sin(h.o.h) - z * Math.cos(h.o.h); eye.u = (x * Math.cos(h.o.h) + z * Math.sin(h.o.h)) * h.side; eye.y = p.y; eye.la = K.a + 3; eye.lu = K.u; } // from wherever it was: no cut
        const k = 1 - Math.exp(-D * 1.5), q = 1 - Math.exp(-D * 5); eye.a += (Math.max(-10.5, Math.min(eye.a, -7.5)) - eye.a) * k; eye.u += (Math.min(h.w - 1.6, K.u) - eye.u) * k * 0.6; eye.y += (h.o.y + 1.75 - eye.y) * k; eye.la += (K.a + Math.cos(K.th) * 2 - eye.la) * q; eye.lu += (Math.min(K.u + Math.sin(K.th) * 2, h.door + 2) - eye.lu) * q;
        stand(eye.a, eye.u, eye.y); look(eye.la, eye.lu, Y + 1.0); camera.fov = fov(52); return true;
      }
      if (K.phase === 'held') { const z = clamp(K.t / 5, 0, 1), s = 1 - (1 - z) ** 2; stand(mix(-3.05, -2.75, s), h.door + DEEP - mix(0.95, 1.25, s), Y + mix(1.5, 1.2, s)); const tall = camera.aspect < 0.9; look(tall ? -0.1 : 0.35, h.stand - (tall ? 0.1 : 1.5), Y + (tall ? 0.7 : 0.85)); camera.fov = fov(tall ? 72 : 62); return true; } // an upright phone would cut its nose off
      if (K.u < h.w + 2 && Math.abs(K.th) < 0.12) { eye.set = false; return false; }
      const c = Math.cos(K.th), n = Math.sin(K.th), far = Math.min(6.2, h.door + DEEP - 0.5 - K.u + 0.0); let a = K.a - c * 6.2, u = K.u - n * far; if (u > h.door - 0.4) a = clamp(a, -(u < h.door + 0.5 ? DW - 0.4 : BAY - 0.5), u < h.door + 0.5 ? DW - 0.4 : BAY - 0.5); stand(a, u, Y + 2.35); look(K.a + c * 6, K.u + n * 6, Y + 0.95); camera.fov = fov(56); return true;
    },
    recut() { eye.phase = ''; }, get list() { return list; }, get group() { return kit?.group; },
    dispose() { clear(); },
  };
}
