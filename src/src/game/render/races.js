// What a race puts on the road and takes away again, and the gates you find in free drive. Built when a run is set up, those of the next map while you drive towards it:
//   barriers with lit arrows wherever a road that is not on the route leaves it or joins it. They stand exactly where the car is stopped (the edges in
//   circuit.js), so nothing is shut that does not look shut
//   a start line and a finish, each under a lit frame
//   arrows round the bends, on a road or in a direction that has none of its own
// In free drive: one lit frame for every race that starts on this map, with its name on it. And for a head to head: its start, its finish, and a barrier across
// every way off in between. All of that is built while the rival is still waiting for your answer; the barriers are shown when the turnings really shut.
import { ROAD } from '../last.js';
import * as THREE from 'three';
import { getMap, main, mapId, sample, wrap, WALL, SCENE, DISTRICTS, corners, districtAt, gap, flipped, LAP_LENGTH, shutStretch, shutNow, HOUSES } from '../track/circuit.js';
import { GATES, DUELS, planOf, KINDS } from '../track/routes.js';
import { STREETS } from '../config.js';
import { signMaterial, structMaterial } from './lib.js';
import { box, mat, beam, quad, rgb, panel, signBatch, structBatch, finish } from './batch.js';

const DARK = [0.03, 0.031, 0.04], STEEL = [0.07, 0.072, 0.08], RAIL = [0.17, 0.172, 0.17], RED = [0.5, 0.03, 0.03], WHITE = [0.5, 0.5, 0.48], AMBER = rgb('#ff9a1f', 1), GATE = '#7dffd0', GO = '#fcee0a';
const EN = 'Rajdhani, "Chakra Petch", "Arial Narrow", sans-serif';

/** lays boards [name, w, h] out in rows on a sheet W wide that is as tall as they need: { H, at: { name: [x, y] } } */
export function sheet(list, W = 1024) {
  const at = {}; let x = 0, y = 0, row = 0;
  for (const [name, w, h] of list) { if (x + w > W) { x = 0; y += row + 4; row = 0; } at[name] = [x, y]; x += w + 4; row = Math.max(row, h); }
  let H = 512; while (H < y + row) H *= 2; return { H, at };
}
/** every start of this map that has a board: the races of the menu, and the head to heads of free drive */
const starts = (id) => [...GATES[id].map((p) => ({ id: p.route, name: p.name })), ...DUELS.filter((r) => r.map === id && !GATES[id].some((p) => p.route === r.id)), ...[...STREETS, ROAD].filter((r) => r.map === id)]; // (the last ones have half a board: it stands twice as high)
/** every board one map needs */
export const boardsOf = (id) => [['right', 198, 104], ['left', 198, 104], ['closed', 400, 104], ['finish', 1000, 190], ...starts(id).map((p) => [`start-${p.id}`, p.map ? 500 : 1000, 96]), ...GATES[id].map((p) => [`gate-${p.route}`, 500, 120])];
/** the boards: arrows either way, start, finish, closed, and the names of this map's races */
function* boards(id) {
  const W = 1024, { H, at } = sheet(boardsOf(id), W), c = document.createElement('canvas'), uv = {}, cells = []; c.width = W; c.height = H; const g = c.getContext('2d', { willReadFrequently: true });
  const cell = (name, w, h, draw) => { const [px, py] = at[name]; cells.push([px, py, w, h, draw]); uv[name] = [(px + 1) / W, 1 - (py + h - 1) / H, (px + w - 1) / W, 1 - (py + 1) / H]; };
  const txt = (s, x, y, size, col, max, a = 'center', w = 700) => { g.textAlign = a; g.textBaseline = 'middle'; g.fillStyle = col; do g.font = `${w} ${size}px ${EN}`; while (g.measureText(s).width > max && (size -= 2) > 12); g.fillText(s, x, y); };
  for (const d of [1, -1]) cell(d > 0 ? 'right' : 'left', 198, 104, (w, h) => { g.fillStyle = '#0c0c0e'; g.fillRect(0, 0, w, h); g.save(); if (d < 0) { g.translate(w, 0); g.scale(-1, 1); } g.fillStyle = '#ffd21a'; for (const x of [14, 72, 130]) { g.beginPath(); g.moveTo(x, 12); g.lineTo(x + 26, 12); g.lineTo(x + 54, h / 2); g.lineTo(x + 26, h - 12); g.lineTo(x, h - 12); g.lineTo(x + 28, h / 2); g.fill(); } g.restore(); });
  cell('closed', 400, 104, (w, h) => { g.fillStyle = '#121214'; g.fillRect(0, 0, w, h); txt('ROAD CLOSED', w / 2, h / 2 + 4, 66, '#ffb21a', w - 30); });
  const check = (w, h) => { g.fillStyle = '#0a0a0c'; g.fillRect(0, 0, w, h); g.fillStyle = '#f2efe6'; const q = h / 4; for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++) if ((i + j) % 2) { g.fillRect(i * q, j * q, q, q); g.fillRect(w - (i + 1) * q, j * q, q, q); } };
  cell('finish', 1000, 190, (w, h) => { check(w, h); txt('FINISH', w / 2, h / 2 + 8, 172, '#fcee0a', w - 420); });
  for (const p of starts(id)) { cell(`start-${p.id}`, p.map ? 500 : 1000, 96, (w, h) => { g.fillStyle = '#0a0a0c'; g.fillRect(0, 0, w, h); g.strokeStyle = '#f2efe6'; g.lineWidth = 5; g.strokeRect(5, 5, w - 10, h - 10); /* a board with an edge: on a night sky the letters alone hang in the air */ txt(p.name.toUpperCase(), w / 2, h / 2 + 4, 70, '#f2efe6', w - 60); }); }
  for (const p of GATES[id]) cell(`gate-${p.route}`, 500, 120, (w, h) => { g.fillStyle = '#07120f'; g.fillRect(0, 0, w, h); g.strokeStyle = GATE; g.lineWidth = 5; g.strokeRect(5, 5, w - 10, h - 10); txt(p.name, w / 2, 46, 58, '#f4fffa', w - 40); txt(KINDS[p.kind], w / 2, 93, 34, GATE, w - 40); });
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  const strokes = function* () { for (const [x, y, w, h, draw] of cells) { g.save(); g.translate(x, y); g.beginPath(); g.rect(0, 0, w, h); g.clip(); draw(w, h); g.restore(); yield; } tex.needsUpdate = true; }, paint = () => finish(strokes());
  yield* strokes(); if (typeof document !== 'undefined' && document.fonts && !document.fonts.check('700 40px Rajdhani')) document.fonts.load('700 40px Rajdhani').then(paint).catch(() => {});
  return { tex, uv, dispose: () => tex.dispose() };
}
/** a place on a road, with x to the right, y up and f forwards */
const frame = (path, s) => { const o = sample(path, path.closed ? ((s % path.L) + path.L) % path.L : s, {}), c = Math.cos(o.h), n = Math.sin(o.h), t = Math.tan(o.cam || 0); return { ...o, at: (x, y = 0, f = 0) => [o.x + c * x + n * f, o.y - t * x + y + o.g * f, o.z + n * x - c * f] }; };

/** a shut edge: pts = [{ p: [x, y, z] on the line, h: which way the race goes there }], side = the shut side, for whoever races past it. Blocks along it, and arrows over it */
function barrier(Q, T, uv, pts, side, { arrows = true, word = true } = {}) {
  if (pts.length < 2) return; let run = 0, nextBlock = 0, nextArrow = 3, n = 0; const steel = !!SCENE?.pass, len = pts.slice(1).reduce((a, q, i) => a + Math.hypot(q.p[0] - pts[i].p[0], q.p[2] - pts[i].p[2]), 0);
  for (let i = 1; i < pts.length; i++) {
    const [ax, ay, az] = pts[i - 1].p, [bx, by, bz] = pts[i].p, d = Math.hypot(bx - ax, bz - az); if (d < 0.01) continue; const h = Math.atan2(bx - ax, -(bz - az)), b = Q.at(ax, az), R = [Math.cos(pts[i].h) * side, Math.sin(pts[i].h) * side], on = (t, out, y) => [ax + ((bx - ax) * t) / d + R[0] * out, ay + ((by - ay) * t) / d + y, az + ((bz - az) * t) / d + R[1] * out];
    if (steel) { for (const [y0, y1, e] of [[0.42, 0.56, 0.05], [0.56, 0.66, 0], [0.66, 0.8, 0.05]]) quad(b, on(0, e, y0), on(d, e, y0), on(d, e, y1), on(0, e, y1), RAIL); if (n++ % 2 === 0) beam(b, ...on(0, 0.12, -0.5), ...on(0, 0.12, 0.76), 0.13, STEEL); }
    else for (; nextBlock < run + d; nextBlock += 2.1) { const t = nextBlock - run; box(b, mat(...on(t, 0.25, 0.42), 0.5, 0.86, 1.98, h), n % 2 ? RED : WHITE); if (n % 4 === 0) box(b, mat(...on(t, 0.25, 1.0), 0.2, 0.26, 0.2, h), AMBER, 0.6); n++; }
    if (arrows) for (; nextArrow < Math.min(run + d, len - 1); nextArrow += 11) { const t = nextArrow - run, p = on(t, 0.75, 1.62), face = pts[i].h; panel(T.at(p[0], p[2]), uv[side < 0 ? 'right' : 'left'], ...p, 2.3, 1.2, face - side * 0.12, 1.25); for (const k of [-0.8, 0.8]) beam(b, p[0] + Math.cos(face) * k, p[1] - 1.7, p[2] + Math.sin(face) * k, p[0] + Math.cos(face) * k, p[1] - 0.55, p[2] + Math.sin(face) * k, 0.07, STEEL); }
    if (word && run <= len * 0.6 && run + d > len * 0.6) { const p = on(0, 1.5, 3.1); panel(T.at(p[0], p[2]), uv.closed, ...p, 4, 1.04, pts[i].h, 1.1); for (const k of [-1.6, 1.6]) beam(b, p[0] + Math.cos(pts[i].h) * k, p[1] - 3.2, p[2] + Math.sin(pts[i].h) * k, p[0] + Math.cos(pts[i].h) * k, p[1] - 0.5, p[2] + Math.sin(pts[i].h) * k, 0.1, STEEL); }
    run += d;
  }
}

/** every edge of the lap that is shut now but built open. all = the edges with it open, now = as they are, each [left, right]; dir = the way the race goes; i0 to i1 = the piece of lap to look at */
function shutEdges(M, all, now, dir, use, i0 = 0, i1 = M.main.n) {
  const m = M.main;
  for (const sd of [-1, 1]) {
    const A = all[sd < 0 ? 0 : 1], B = now[sd < 0 ? 0 : 1]; let run = [], miss = 0; const end = () => { if (run.length > 4) use(dir > 0 ? run : run.reverse(), sd * dir); run = []; };
    for (let k = i0; k <= i1; k++) { const i = i0 || i1 !== m.n ? ((k % m.n) + m.n) % m.n : k; if (A[i] - B[i] > 0.5) { const f = frame(m, i * m.ds); run.push({ p: f.at(sd * (B[i] + WALL)), h: f.h + (dir < 0 ? Math.PI : 0) }); miss = 0; } else if (run.length && miss++ > 3) end(); } end();
  }
}

/** two posts and a beam of light over the road, with a board in it. wide = metres past the edge the posts stand */
function arch(Q, T, path, s, uv, { color, high = 6.5, board = 1.5, both = false, back = 0, mast = 0 }) { // mast = metres of light standing on top of each post, to be seen from a long way off
  const f = frame(path, s), b = Q.at(f.x, f.z), L = -(f.wl + 1.15), R = f.wr + 1.15, c = (L + R) / 2, w = R - L, lit = rgb(color, 0.95), W = Math.min(w * 0.9, 15);
  for (const x of [L, R]) { box(b, mat(...f.at(x, high / 2 - 0.4), 0.42, high + 0.8, 0.5, f.h), DARK); for (const k of [-1, 1]) box(b, mat(...f.at(x - Math.sign(x) * 0.02, high / 2 + 0.2, k * 0.27), 0.16, high - 1, 0.05, f.h), lit, 0.8); }
  if (mast) for (const x of [L, R]) { box(b, mat(...f.at(x, high + mast / 2, 0), 0.3, mast, 0.3, f.h), lit, 0.8); box(b, mat(...f.at(x, high + mast, 0), 0.9, 0.5, 0.9, f.h), lit, 0.8); }
  box(b, mat(...f.at(c, high + 0.2), w + 0.42, 0.34, 0.5, f.h), DARK); box(b, mat(...f.at(c, high - 0.02), w - 0.4, 0.1, 0.2, f.h), lit, 0.8);
  const H = W * (uv[3] - uv[1]) / (uv[2] - uv[0]), y = high + 0.45 + (H * board) / 2; panel(T.at(f.x, f.z), uv, ...f.at(c, y, -0.28), W, H * board, f.h + back * Math.PI, 1.25); if (both) panel(T.at(f.x, f.z), uv, ...f.at(c, y, 0.28), W, H * board, f.h + (1 - back) * Math.PI, 1.25);
}
/** a line across the road. two = black and white squares, else one lit strip. half = half its width in metres, lit = how bright */
function across(Q, path, s, two, color, half = 0.12, lit = 0.6) {
  const f = frame(path, s), b = Q.at(f.x, f.z), n = Math.round((f.wl + f.wr) / 0.9), w = (f.wl + f.wr) / n;
  if (!two) { quad(b, f.at(-f.wl, 0.035, -half), f.at(f.wr, 0.035, -half), f.at(f.wr, 0.035, half), f.at(-f.wl, 0.035, half), rgb(color, 0.7), lit); return; }
  for (let i = 0; i < n; i++) for (const k of [0, 1]) quad(b, f.at(-f.wl + i * w, 0.03, k * 0.9), f.at(-f.wl + (i + 1) * w, 0.03, k * 0.9), f.at(-f.wl + (i + 1) * w, 0.03, (k + 1) * 0.9), f.at(-f.wl + i * w, 0.03, (k + 1) * 0.9), (i + k) % 2 ? [0.62, 0.62, 0.6] : [0.02, 0.02, 0.022]);
}

export function createRaces(scene) {
  let group = null, key = '', B = null, of = '', glass = null, duel = null, held = null, bars = null, steel = structMaterial({ side: THREE.DoubleSide });
  const clear = () => { if (!group) return; group.removeFromParent(); group.traverse((m) => m.geometry?.dispose()); group = null; };
  const drop = () => { if (!duel) return; scene.remove(duel); duel.traverse((m) => m.geometry?.dispose()); duel = bars = null; };
  const sheetOf = () => { if (of !== mapId) { B?.dispose(); B = finish(boards(mapId)); of = mapId; if (glass) glass.uniforms.map.value = B.tex; else glass = signMaterial(B.tex); } };
  const lay = (g, Q, T, s = steel, l = glass) => { for (const m of [...Q.meshes(s), ...T.meshes(l)]) g.add(m); g.matrixAutoUpdate = false; return g; };
  /** the frame of one race in free drive. The full lap starts under the arch that always stands there, with its name on */
  function gate(Q, T, uv, m, g) { if (g.s > 5) arch(Q, T, m, g.s, uv[`gate-${g.route}`], { color: GATE, high: 6, both: true, board: 1 }); across(Q, m, g.s, false, GATE); }
  /** everything free drive wants on a map that is not in use yet, in steps */
  function* pack(id) {
    const B = yield* boards(id), glass = signMaterial(B.tex), steel = structMaterial({ side: THREE.DoubleSide }), Q = structBatch(), T = signBatch(), m = getMap(id).main; yield;
    for (const g of GATES[id]) { gate(Q, T, B.uv, m, g); yield; } return { id, B, glass, steel, group: lay(new THREE.Group(), Q, T, steel, glass) };
  }
  /** and now it is in use, and you are in it */
  function take(K) { clear(); drop(); B?.dispose(); glass?.dispose(); steel.dispose(); ({ B, glass, steel, group } = K); of = K.id; held = null; key = `${of}|roam |0`; if (!group.parent) scene.add(group); }
  function build(S, race) {
    clear(); sheetOf();
    const Q = structBatch(), T = signBatch(), uv = B.uv, r = S.route, M = getMap(mapId), dir = r?.back ? -1 : 1;
    if (S.roam) for (const g of GATES[mapId]) { if (!held || !within(g.s)) gate(Q, T, uv, M.main, g); }
    else if (race) {
      if (r?.loop) looped(Q, T, uv, M, r); else shutEdges(M, M.widths(M.branches.map((b) => b.id)), M.widths(r ? r.ways || [] : M.branches.filter((b) => !b.back).map((b) => b.id)), dir, (pts, sd) => barrier(Q, T, uv, pts, sd));
      for (const h of HOUSES || []) { const pts = []; for (let s = h.s - 6.6; s <= h.s + 6.7; s += 1.65) { const f = frame(main, s); pts.push({ p: f.at(h.side * ((h.side < 0 ? f.wl : f.wr) + WALL)), h: f.h }); } barrier(Q, T, uv, pts, h.side, { arrows: false, word: false }); } // the gap before a safe house: its door opens in free drive only, and in a race you hit something there that nobody could see
      if (r?.light) across(Q, main, r.from, false, '#bfe6ff', 0.02, 0.22); // the race of light has no frame over its line, only the line, and that is a hair
      else if (r) {
        const p = planOf(r), from = r.loop ? 0 : p.from;
        arch(Q, T, main, from, uv[`start-${r.road || r.id}`], { color: '#ffffff', both: true, ...(r.road ? { board: 1 } : null) }); across(Q, main, from, true);
        if (!r.loop) { arch(Q, T, main, from + p.len, uv.finish, { color: GO, high: 7, board: 1, mast: 9 }); across(Q, main, from + p.len, true); }
        if (S.shutBehind) { const f = frame(main, from - S.shutBehind - 3), pts = []; for (let i = 0; i <= 8; i++) { const x = -f.wl - 0.3 + ((f.wl + f.wr + 0.6) * i) / 8; pts.push({ p: f.at(x), h: f.h + Math.PI }); } barrier(Q, T, uv, pts, -1, { arrows: false, word: true }); } // read by whoever turns round
        if (r.back || r.loop) bends(Q, T, uv, p, r);
      }
    }
    group = lay(new THREE.Group(), Q, T); scene.add(group);
  }
  /** no other race's gate stands in the way of a head to head */
  function within(s) { const Z = shutStretch(mapId, held), L = main.L; return [s - L, s, s + L].some((q) => q > Z.a - 30 && q < Z.b + 30); }
  /** a head to head in free drive: a frame and a line at both ends, arrows round the bends, and (in a group of its own, hidden for now) everything that shuts */
  function lane(r) {
    drop(); sheetOf(); const Q = structBatch(), T = signBatch(), q = structBatch(), t = signBatch(), uv = B.uv, M = getMap(mapId), p = planOf(r), Z = shutStretch(mapId, r), m = M.main;
    arch(Q, T, main, p.from, uv[`start-${r.id}`], { color: '#ffffff', both: true, board: uv[`gate-${r.id}`] ? 1.5 : 1 }); across(Q, main, p.from, true);
    arch(Q, T, main, p.from + p.len, uv.finish, { color: GO, high: 7, both: true, board: 1, mast: 9 }); across(Q, main, p.from + p.len, true); if (r.back) bends(q, t, uv, p, r);
    shutEdges(M, [m.openL, m.openR], M.widths([]), r.back ? -1 : 1, (pts, sd) => barrier(q, t, uv, pts, sd), Math.round(Z.a / m.ds), Math.round(Z.b / m.ds));
    duel = lay(new THREE.Group(), Q, T); bars = lay(new THREE.Group(), q, t); bars.visible = false; duel.add(bars); scene.add(duel);
  }
  /** what stands for a head to head stays until you cannot see it go: he may have driven off without you, right under his own start line */
  function stands(S) {
    if (S.duel) return S.duel.route; if (held?.map !== mapId) return null; if (S.pi) return held;
    const s = flipped ? LAP_LENGTH - wrap(S.d) : wrap(S.d); return Math.min(Math.abs(gap(s, held.from)), Math.abs(gap(s, held.to))) < 700 ? held : null;
  }
  /** where the ring of its own leaves the lap and comes back to it: the rest of the lap is shut along the edge the road now has */
  function looped(Q, T, uv, M, r) {
    const b = M.branches.find((q) => q.id === r.loop), sd = b.side, m = M.main, P = main, s0 = b.s0 - r.from, s1 = s0 + b.path.L, o = {};
    for (const [a, z] of [[s0 - 90, s0 + 4], [s1 - 4, s1 + 92]]) { const pts = []; for (let s = a; s <= z; s += 2) { const f = frame(P, s), x = -sd * ((sd < 0 ? f.wr : f.wl) + WALL), p = f.at(x); if (s > s0 && s < s1) { pts.push({ p, h: f.h }); continue; } sample(m, P.FROM[Math.round(wrap(s) / P.ds)], o); const off = (p[0] - o.x) * Math.cos(o.h) + (p[2] - o.z) * Math.sin(o.h); if ((sd < 0 ? o.br : o.bl) - Math.abs(off) * (Math.sign(off) === -sd ? 1 : -1) > -WALL + 0.5) pts.push({ p, h: f.h }); } barrier(Q, T, uv, pts, -sd); }
  }
  /** arrows along the outside of every bend you have to slow for, where the road has none of its own for this direction */
  function bends(Q, T, uv, p, r) {
    const own = r.loop ? getMap(r.map).branches.find((q) => q.id === r.loop) : null, s0 = own ? own.s0 - r.from : 0;
    for (const c of corners) {
      if (c.R > 160 || (own ? c.s < s0 || c.s > s0 + own.path.L : c.mid < p.from || c.mid > p.from + p.len)) continue; const D = DISTRICTS[districtAt(main, c.mid)]; if (D.open && !flipped) continue; // the great square has tall ones of its own, for whoever comes down the avenue (track3d.js)
      const side = -c.dir, len = Math.min(c.end - c.s, 130), step = c.R < 50 ? 8 : 13;
      for (let s = c.s + 3; s < c.s + len; s += step) { const f = frame(main, s), x = side * ((side < 0 ? f.wl : f.wr) + (D.wall === 'street' ? 1.5 : 0.9)); if ((side < 0 ? f.wl - f.bl : f.wr - f.br) > 0.4) continue; const q = f.at(x, 1.75); panel(T.at(q[0], q[2]), uv[c.dir > 0 ? 'right' : 'left'], ...q, 2.1, 1.1, f.h + c.dir * 0.45, -1.2); beam(Q.at(q[0], q[2]), q[0], q[1] - 1.8, q[2], q[0], q[1] - 0.5, q[2], 0.1, DARK); }
    }
  }
  return {
    pack, take,
    /** once a frame. Builds only when something has changed: the map, the race, or free drive */
    update(S, play) {
      const r = play && S.roam ? stands(S) : null; if (r !== held) { held = r; if (r) lane(r); else drop(); } if (bars) bars.visible = shutNow() === held;
      const k = `${mapId}|${play ? (S.roam ? `roam ${held?.id || ''}` : S.route?.id || 'lap') : ''}|${S.shutBehind || 0}`; if (k === key) return; key = k; if (play) build(S, true); else clear(); },
    get group() { return group; }, get duel() { return duel; },
    dispose() { clear(); drop(); B?.dispose(); },
  };
}
