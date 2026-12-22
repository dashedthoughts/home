// ITO city: a fictional slice of west Shinjuku, built from a seed. Five districts, each with its own massing, colours and roofs:
//   NEON (north-west)   low, dense, covered in signs          TOWERS (centre)  glass and stone, the tall ones
//   RAIL (east)         sheds and tanks along the tracks       OLD (south-east) brick, bathhouse chimneys, gardens
//   GARDEN (south-west) balconies, laundry, the park and shrine
// Pure data, no DOM, no three.js: the simulation and the renderer both read it.
// Axes: x east, y up, z south (three.js convention). Street level is y = 0. Play area is ~700 x 700 m.

export const HALF = 350;

export function makeRng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Box kinds. Solid boxes collide; the renderer styles them per kind.
export const K = { TOWER: 0, PODIUM: 1, CROWN: 2, BOARD: 3, VIADUCT: 4, PILLAR: 5, WALKWAY: 6, SHRINE: 7, TORII: 8, TANK: 9, CHIMNEY: 10, STEEL: 11, LAND: 12, TRAIN: 13, STALL: 14, UNIT: 15 };
// Facade styles (the building shader draws them)
export const ST = { GRID: 0, RIBBON: 1, FINS: 2, PODS: 3, GLASS: 4, FLATS: 5, BRICK: 6, PLAIN: 7, SHED: 8, LATTICE: 9, BRACE: 10 };
export const D = { NEON: 0, TOWERS: 1, RAIL: 2, OLD: 3, GARDEN: 4 };
export const DISTRICTS = [
  { id: 'neon', name: 'Neon Row', jp: 'ネオン横丁' }, { id: 'towers', name: 'The Towers', jp: '高層街' }, { id: 'rail', name: 'Trackside', jp: '線路際' },
  { id: 'old', name: 'Old Quarter', jp: '下町' }, { id: 'garden', name: 'Garden Side', jp: '庭園町' },
];
// which district each block belongs to: rows are j (north to south), letters are i (west to east)
const MAP = ['NNNTTR', 'NNTTTR', 'NTTTTR', 'GTTTOR', 'GGGOOR', 'GGGOOR'];
const DL = { N: 0, T: 1, R: 2, O: 3, G: 4 };
export const districtAt = (city, x, z) => {
  let i = 0, j = 0;
  while (i < 5 && x > city.sx[i + 1]) i++;
  while (j < 5 && z > city.sz[j + 1]) j++;
  return DL[MAP[j][i]];
};
// wall colours per district, as printed inks (the light of the hour is applied in the shader)
const INK = [
  ['#c2417f', '#8f2f6b', '#d9604a', '#6d3a8c', '#e07a3f', '#a83a55'],
  ['#3f5fb8', '#2f4a8f', '#5a6fd0', '#3b7fa8', '#6a55b5', '#4a5a86'],
  ['#3f8f86', '#4f7a8c', '#6f9a78', '#8a8f9a', '#3a6f78'],
  ['#c8703f', '#b5533a', '#d99a55', '#a8683f', '#8f7a4a', '#cfa877'],
  ['#d98f8f', '#7fae8f', '#c9b28a', '#9f86b8', '#e0a878', '#8fa8b8'],
];
const rgb = (h) => { const n = parseInt(h.slice(1), 16); return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255]; };

// ---------- uniform grid over xz for boxes and points ----------
function makeGrid(cell) {
  const off = HALF + 3 * cell;
  const n = Math.ceil((2 * off) / cell);
  const cells = new Array(n * n);
  for (let i = 0; i < cells.length; i++) cells[i] = [];
  const ci = (v) => Math.max(0, Math.min(n - 1, Math.floor((v + off) / cell)));
  return { cell, n, cells, ci, at: (x, z) => cells[ci(x) * n + ci(z)] };
}

export function buildCity(seed = 1729) {
  const rnd = makeRng(seed);
  const R = (a, b) => a + (b - a) * rnd();
  const pick = (a) => a[Math.floor(rnd() * a.length)];
  const boxes = []; // {x0,y0,z0,x1,y1,z1,kind,bid,col,st,lit,dis,...}
  const add = (x0, y0, z0, x1, y1, z1, kind, bid, o = {}) => {
    const b = { x0: Math.min(x0, x1), y0, z0: Math.min(z0, z1), x1: Math.max(x0, x1), y1, z1: Math.max(z0, z1), kind, bid, col: o.col || [0.4, 0.4, 0.5], st: o.st ?? ST.PLAIN, lit: o.lit || 0, dis: o.dis ?? 1, i: boxes.length };
    if (o.bal) b.bal = o.bal;
    if (o.shape) b.shape = o.shape;
    boxes.push(b);
    return b;
  };

  // ---- street grid: 6 x 6 superblocks, avenues wider ----
  const NB = 6;
  const sx = [], sz = [], wx = [], wz = [];
  for (let i = 0; i <= NB; i++) {
    const base = -HALF + 14 + (i * (2 * HALF - 28)) / NB;
    const jit = i === 0 || i === NB ? 0 : R(-9, 9);
    sx.push(base + jit); sz.push(base + R(-9, 9) * (i === 0 || i === NB ? 0 : 1));
    wx.push(i === 2 || i === 4 ? 30 : i === 0 || i === NB ? 24 : 22);
    wz.push(i === 1 || i === 3 ? 30 : i === 0 || i === NB ? 24 : 22);
  }
  const PARK = { i: 1, j: 4 }, MARK = { i: 3, j: 3 };
  const VIADUCT_COL = 5; // along street x = sx[5], north-south
  const WALK_ROW = 2; // elevated walkway along street z = sz[2], from sx[1] to sx[4]
  const core = { x: -20, z: -40 }; // tallest towers cluster here

  const towers = [], roofs = [], masts = [], props = [], ledges = [], steel = [];
  let bid = 0;

  // ---- one building on a lot: a massing recipe per type, all from boxes ----
  function build(lx0, lz0, lx1, lz1, dis, nLots) {
    const b = bid++;
    const cx0 = (lx0 + lx1) / 2, cz0 = (lz0 + lz1) / 2;
    const f = Math.max(0, 1 - Math.hypot(cx0 - core.x, cz0 - core.z) / 330);
    const col = rgb(pick(INK[dis]));
    const col2 = rgb(pick(INK[dis]));
    let H, type;
    if (dis === D.TOWERS) { H = 70 + 165 * Math.pow(f, 1.1) * R(0.55, 1); if (rnd() < 0.16) H *= 0.55; type = pick(['taper', 'notch', 'twin', 'fins', 'brace', 'ribbon', 'taper', 'notch']); }
    else if (dis === D.NEON) { H = R(26, 62); if (rnd() < 0.15) H += 34; type = pick(['stack', 'slab', 'step', 'brick', 'stack', 'pods']); }
    else if (dis === D.RAIL) { H = R(24, 56); type = pick(['shed', 'slab', 'tank', 'pods', 'brace']); }
    else if (dis === D.OLD) { H = R(22, 40); type = pick(['brick', 'bath', 'flats', 'step', 'brick']); }
    else { H = R(30, 66); type = pick(['flats', 'flats', 'step', 'slab', 'pods']); }
    const inset = nLots >= 6 ? R(1.6, 3) : R(3.5, 7);
    let x0 = lx0 + inset, x1 = lx1 - inset, z0 = lz0 + inset, z1 = lz1 - inset;
    // slender towers: shrink the long side
    if (x1 - x0 > 46 && type !== 'twin' && type !== 'shed') { const c = (x0 + x1) / 2 + R(-4, 4), h = R(16, 22); x0 = c - h; x1 = c + h; }
    if (z1 - z0 > 46 && type !== 'twin' && type !== 'shed') { const c = (z0 + z1) / 2 + R(-4, 4), h = R(16, 22); z0 = c - h; z1 = c + h; }
    const w = x1 - x0, d = z1 - z0;
    if (w < 9 || d < 9) return;
    const lit = dis === D.TOWERS ? R(0.35, 0.8) : R(0.45, 0.9);
    const T = (a0, y0, c0, a1, y1, c1, o = {}) => add(a0, y0, c0, a1, y1, c1, K.TOWER, b, { col, lit, dis, ...o });
    const roof = (bx, o = {}) => { roofs.push({ x0: bx.x0, z0: bx.z0, x1: bx.x1, z1: bx.z1, y: bx.y1, bid: b, dis, box: bx.i, ...o }); return bx; };
    let top; // the highest walkable box

    if ((dis === D.TOWERS || dis === D.NEON) && nLots <= 2 && rnd() < 0.7) { // a shopping podium around the foot
      add(lx0 + 2.5, 0, lz0 + 2.5, lx1 - 2.5, R(11, 19), lz1 - 2.5, K.PODIUM, b, { col: col2, st: rnd() < 0.5 ? ST.RIBBON : ST.GRID, lit: 0.8, dis });
    }
    if (type === 'taper') { // many small setbacks and a point: the classic skyline tooth
      const n = 3 + Math.floor(rnd() * 2); let y = 0; const hh = [0.52, 0.76, 0.91, 1];
      let a0 = x0, a1 = x1, c0 = z0, c1 = z1;
      for (let k = 0; k < n; k++) {
        const t1 = k === n - 1 ? H : H * hh[k];
        top = T(a0, y, c0, a1, t1, c1, { st: ST.GLASS }); y = t1;
        if (k < n - 1) { const s = R(2, 4); if (a1 - a0 > 2 * s + 10 && c1 - c0 > 2 * s + 10) { ledges.push(top); a0 += s; a1 -= s; c0 += s; c1 -= s; } }
      }
      masts.push({ x: (a0 + a1) / 2, z: (c0 + c1) / 2, y0: y, y1: y + R(16, 30), spire: true });
    } else if (type === 'notch') { // cross plan with arms of different heights
      const nx = w * R(0.2, 0.3), nz = d * R(0.2, 0.3), st = pick([ST.GRID, ST.FINS, ST.GLASS]);
      const h1 = H * R(0.72, 0.86), h2 = H * R(0.86, 0.95);
      ledges.push(T(x0, 0, z0 + nz, x1, h1, z1 - nz, { st })); ledges.push(T(x0 + nx, 0, z0, x1 - nx, h2, z1, { st }));
      top = T(x0 + nx + 1.5, h1, z0 + nz + 1.5, x1 - nx - 1.5, H + 5, z1 - nz - 1.5, { st: ST.PLAIN, col: col2 });
      roof(boxes[top.i - 2]); roof(boxes[top.i - 1]);
    } else if (type === 'twin' && Math.max(w, d) > 40) { // two shafts and a sky bridge
      const ax = w >= d, st = pick([ST.GRID, ST.RIBBON]), H2 = H * R(0.78, 0.92), m = 0.4;
      const A = ax ? [x0, z0, x0 + w * m, z1] : [x0, z0, x1, z0 + d * m], B = ax ? [x1 - w * m, z0, x1, z1] : [x0, z1 - d * m, x1, z1];
      top = T(A[0], 0, A[1], A[2], H, A[3], { st });
      roof(T(B[0], 0, B[1], B[2], H2, B[3], { st }));
      const by = H2 * R(0.55, 0.8), cc = ax ? (z0 + z1) / 2 : (x0 + x1) / 2;
      if (ax) add(A[2], by, cc - 4, B[0], by + 6, cc + 4, K.WALKWAY, b, { col: col2, st: ST.RIBBON, lit: 1, dis }); else add(cc - 4, by, A[3], cc + 4, by + 6, B[1], K.WALKWAY, b, { col: col2, st: ST.RIBBON, lit: 1, dis });
    } else if (type === 'stack') { // shifted boxes, piled up like parcels
      const n = Math.max(3, Math.round(H / 11)); const h = H / n, s = Math.min(2.6, inset * 0.7);
      for (let k = 0; k < n; k++) { const ox = k ? R(-s, s) : 0, oz = k ? R(-s, s) : 0; top = T(x0 + ox, k * h, z0 + oz, x1 + ox, (k + 1) * h, z1 + oz, { st: k % 2 ? ST.GRID : ST.RIBBON, col: k % 2 ? col : col2 }); }
    } else if (type === 'step') { // terraces down to one side, planted
      const n = 3, ax = rnd() < 0.5, dir = rnd() < 0.5; let y = 0, a0 = x0, a1 = x1, c0 = z0, c1 = z1;
      for (let k = 0; k < n; k++) {
        const t1 = H * (k + 1) / n; top = T(a0, y, c0, a1, t1, c1, { st: ST.GRID }); y = t1;
        if (k < n - 1) { ledges.push(top); roof(top, { terrace: true }); const s = (ax ? w : d) * 0.24; if (ax) { if (dir) a0 += s; else a1 -= s; } else if (dir) c0 += s; else c1 -= s; }
      }
    } else if (type === 'pods') { // capsule flats: a core with square pods, round windows
      const n = Math.max(3, Math.round(H / 9)), h = H / n;
      for (let k = 0; k < n; k++) { const s = k % 2 ? 1.4 : 0; top = T(x0 + s, k * h, z0 + (1.4 - s), x1 - s, (k + 1) * h, z1 - (1.4 - s), { st: ST.PODS }); }
    } else if (type === 'flats') { // apartments with balconies all the way up
      top = T(x0, 0, z0, x1, H, z1, { st: ST.FLATS, bal: 1.2 });
    } else if (type === 'bath') { // a bathhouse: low hall, tall chimney
      const h = Math.min(H, 24); top = T(x0, 0, z0, x1, h, z1, { st: ST.BRICK });
      const qx = x0 + w * 0.22, qz = z0 + d * 0.25;
      add(qx - 1.5, h, qz - 1.5, qx + 1.5, h + R(20, 30), qz + 1.5, K.CHIMNEY, b, { col: [0.86, 0.8, 0.72], dis, shape: 'round' });
    } else if (type === 'shed') {
      const h = Math.min(H, 30); top = T(x0, 0, z0, x1, h, z1, { st: ST.SHED });
      for (let k = 0; k < 3; k++) { const a = x0 + w * (0.12 + k * 0.3); add(a, h, z0 + 3, a + w * 0.13, h + 1.8, z1 - 3, K.UNIT, b, { col: [0.55, 0.75, 0.75], st: ST.RIBBON, lit: 1, dis }); }
    } else if (type === 'tank') { // a big water tower beside a low shed
      const h = Math.min(H * 0.6, 26); top = T(x0, 0, z0, x1, h, z1, { st: ST.SHED });
      const r = Math.min(6.5, Math.min(w, d) * 0.3), qx = (x0 + x1) / 2, qz = (z0 + z1) / 2;
      add(qx - r * 0.7, h, qz - r * 0.7, qx + r * 0.7, h + 9, qz + r * 0.7, K.STEEL, b, { col: [0.5, 0.42, 0.45], st: ST.LATTICE, dis });
      top = add(qx - r, h + 9, qz - r, qx + r, h + 19, qz + r, K.TANK, b, { col, dis, shape: 'round' });
    } else {
      const st = type === 'brick' ? ST.BRICK : type === 'fins' ? ST.FINS : type === 'brace' ? ST.BRACE : type === 'ribbon' ? ST.RIBBON : pick([ST.GRID, ST.RIBBON, ST.FINS]);
      if (H > 90 && rnd() < 0.6) { const y = H * R(0.6, 0.75), s = R(3, 6); const lo = T(x0, 0, z0, x1, y, z1, { st }); ledges.push(lo); roof(lo, { terrace: true }); top = T(x0 + s, y, z0 + s, x1 - s, H, z1 - s, { st }); }
      else top = T(x0, 0, z0, x1, H, z1, { st });
    }
    roof(top, { top: true });
    const t = { bid: b, dis, type, x0: top.x0, z0: top.z0, x1: top.x1, z1: top.z1, top: top.y1, H: top.y1, cx: (top.x0 + top.x1) / 2, cz: (top.z0 + top.z1) / 2, box: top.i, lot: [lx0, lz0, lx1, lz1] };
    towers.push(t);
    const tw = top.x1 - top.x0, td = top.z1 - top.z0;
    // crown: a plant room on most, a helipad or a mast on the tall ones
    if (type !== 'taper' && type !== 'tank' && tw > 14 && td > 14) {
      if (rnd() < 0.55) {
        const cw = tw * R(0.28, 0.42), cd = td * R(0.28, 0.42), ex = top.x0 + 2.5 + rnd() * (tw - cw - 5), ez = top.z0 + 2.5 + rnd() * (td - cd - 5);
        const c = add(ex, top.y1, ez, ex + cw, top.y1 + R(3.5, 9), ez + cd, K.CROWN, b, { col: col2, st: ST.PLAIN, dis });
        if (top.y1 > 110 && rnd() < 0.7) masts.push({ x: (c.x0 + c.x1) / 2, z: (c.z0 + c.z1) / 2, y0: c.y1, y1: c.y1 + R(12, 24) });
      } else if (dis !== D.TOWERS || rnd() < 0.4) { // a timber water tank on legs
        const r = R(1.7, 2.4), qx = top.x0 + 4 + rnd() * (tw - 8), qz = top.z0 + 4 + rnd() * (td - 8);
        add(qx - r, top.y1, qz - r, qx + r, top.y1 + r * 2.6, qz + r, K.TANK, b, { col: [0.62, 0.4, 0.28], dis, shape: 'tank' });
      }
    }
    // rooftop billboards, mostly over Neon Row
    if (top.y1 < 85 && type !== 'tank' && rnd() < (dis === D.NEON ? 0.75 : 0.22)) {
      const ax = rnd() < 0.5, len = Math.min(ax ? tw : td, R(13, 22)) - 1.5;
      if (len > 8) {
        const h = len * 0.5, y = top.y1 + 2;
        if (ax) { const z = rnd() < 0.5 ? top.z0 + 1.2 : top.z1 - 2; t.board = add(t.cx - len / 2, y, z, t.cx + len / 2, y + h, z + 0.8, K.BOARD, b, { dis }); }
        else { const x = rnd() < 0.5 ? top.x0 + 1.2 : top.x1 - 2; t.board = add(x, y, t.cz - len / 2, x + 0.8, y + h, t.cz + len / 2, K.BOARD, b, { dis }); }
      }
    }
  }

  for (let i = 0; i < NB; i++) {
    for (let j = 0; j < NB; j++) {
      const bx0 = sx[i] + wx[i] / 2, bx1 = sx[i + 1] - wx[i + 1] / 2, bz0 = sz[j] + wz[j] / 2, bz1 = sz[j + 1] - wz[j + 1] / 2;
      if ((i === PARK.i && j === PARK.j) || (i === MARK.i && j === MARK.j)) continue;
      const dis = DL[MAP[j][i]], r = rnd(), lots = [];
      const splitX = (n) => { const a = [bx0]; for (let k = 1; k < n; k++) a.push(bx0 + (bx1 - bx0) * (k / n + R(-0.06, 0.06))); a.push(bx1); return a; };
      const splitZ = (n) => { const a = [bz0]; for (let k = 1; k < n; k++) a.push(bz0 + (bz1 - bz0) * (k / n + R(-0.06, 0.06))); a.push(bz1); return a; };
      let nx, nz;
      if (dis === D.TOWERS) { [nx, nz] = r < 0.3 ? [1, 1] : r < 0.55 ? [2, 1] : r < 0.75 ? [1, 2] : [2, 2]; }
      else if (dis === D.NEON) [nx, nz] = r < 0.5 ? [3, 2] : [2, 3];
      else if (dis === D.OLD) [nx, nz] = r < 0.4 ? [3, 2] : r < 0.7 ? [2, 3] : [2, 2];
      else if (dis === D.RAIL) [nx, nz] = r < 0.5 ? [2, 2] : [1, 2];
      else [nx, nz] = r < 0.5 ? [2, 2] : [3, 2];
      const X = splitX(nx), Z = splitZ(nz);
      for (let a = 0; a < nx; a++) for (let c = 0; c < nz; c++) lots.push([X[a], Z[c], X[a + 1], Z[c + 1]]);
      for (const l of lots) build(...l, dis, lots.length);
    }
  }

  // ---- rail viaduct, north-south over street sx[5] ----
  const vx = sx[VIADUCT_COL], vHalf = 7;
  const viaduct = { x: vx, half: vHalf, y0: 11, y1: 14, z0: -HALF - 40, z1: HALF + 40 };
  const CONC = [0.62, 0.6, 0.66];
  add(vx - vHalf, 11, viaduct.z0, vx + vHalf, 14, viaduct.z1, K.VIADUCT, bid++, { col: CONC, dis: D.RAIL });
  for (let z = -HALF + 6; z < HALF; z += 30) add(vx - 2.2, 0, z - 1.6, vx + 2.2, 11, z + 1.6, K.PILLAR, -1, { col: CONC, dis: D.RAIL });
  // gantries over the tracks: something to swing from above the train
  const gantries = [];
  for (let z = -HALF + 36; z < HALF - 20; z += 60) { add(vx - vHalf - 0.6, 27, z - 0.5, vx + vHalf + 0.6, 28.4, z + 0.5, K.STEEL, -3, { col: [0.75, 0.32, 0.28], st: ST.LATTICE, dis: D.RAIL }); gantries.push(z); }

  // ---- elevated pedestrian walkway along street sz[2] ----
  const wzc = sz[WALK_ROW], wHalf = 4;
  const walk = { z: wzc, half: wHalf, x0: sx[1] - 10, x1: sx[4] + 10, y0: 8, y1: 9.2 };
  walk.box = add(walk.x0, 8, wzc - wHalf, walk.x1, 9.2, wzc + wHalf, K.WALKWAY, bid++, { col: CONC }).i;
  for (let x = walk.x0 + 8; x < walk.x1; x += 26) add(x - 1, 0, wzc - 1, x + 1, 8, wzc + 1, K.PILLAR, -1, { col: CONC });

  // ---- park + shrine clearing ----
  const px0 = sx[PARK.i] + wx[PARK.i] / 2, px1 = sx[PARK.i + 1] - wx[PARK.i + 1] / 2;
  const pz0 = sz[PARK.j] + wz[PARK.j] / 2, pz1 = sz[PARK.j + 1] - wz[PARK.j + 1] / 2;
  const park = { x0: px0, x1: px1, z0: pz0, z1: pz1, cx: (px0 + px1) / 2, cz: (pz0 + pz1) / 2 };
  const hx = park.cx, hz = park.z0 + 18;
  const VERM = [0.86, 0.2, 0.2];
  add(hx - 9, 0, hz - 6, hx + 9, 7, hz + 6, K.SHRINE, bid++, { col: [0.42, 0.2, 0.2], dis: D.GARDEN });
  const tz = park.cz + 14;
  park.torii = { x: hx, z: tz, w: 11, h: 10 };
  add(hx - 5.6, 0, tz - 0.5, hx - 4.6, 9, tz + 0.5, K.TORII, -1, { col: VERM, dis: D.GARDEN });
  add(hx + 4.6, 0, tz - 0.5, hx + 5.6, 9, tz + 0.5, K.TORII, -1, { col: VERM, dis: D.GARDEN });
  add(hx - 7.5, 9, tz - 0.7, hx + 7.5, 10.2, tz + 0.7, K.TORII, -1, { col: VERM, dis: D.GARDEN });
  park.hall = { x: hx, z: hz };
  park.trees = [];
  for (let k = 0; k < 70; k++) {
    const x = R(px0 + 4, px1 - 4), z = R(pz0 + 4, pz1 - 4);
    if (Math.abs(x - hx) < 14 && z < tz + 6) continue; // keep the approach to the shrine clear
    park.trees.push({ x, z, r: R(3, 5.5), h: R(8, 15), pink: rnd() < 0.45 });
  }

  // ---- the landmark: Thread Tower, a lattice needle with two round decks, on its own plaza ----
  const mx0 = sx[MARK.i] + wx[MARK.i] / 2, mx1 = sx[MARK.i + 1] - wx[MARK.i + 1] / 2, mz0 = sz[MARK.j] + wz[MARK.j] / 2, mz1 = sz[MARK.j + 1] - wz[MARK.j + 1] / 2;
  const L = { x: (mx0 + mx1) / 2, z: (mz0 + mz1) / 2, bid: bid++, decks: [92, 176], top: 262, x0: mx0, x1: mx1, z0: mz0, z1: mz1 };
  {
    const c = { col: [0.95, 0.36, 0.24], st: ST.LATTICE, dis: D.TOWERS }, B = L.bid;
    add(L.x - 17, 0, L.z - 17, L.x + 17, 7, L.z + 17, K.LAND, B, { col: [0.9, 0.86, 0.8], st: ST.RIBBON, lit: 1 });
    for (const [a, b2] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
      add(L.x + a * 15 - 1.8, 7, L.z + b2 * 15 - 1.8, L.x + a * 15 + 1.8, 34, L.z + b2 * 15 + 1.8, K.LAND, B, c);
      add(L.x + a * 11 - 1.6, 34, L.z + b2 * 11 - 1.6, L.x + a * 11 + 1.6, 62, L.z + b2 * 11 + 1.6, K.LAND, B, c);
      add(L.x + a * 7.5 - 1.4, 62, L.z + b2 * 7.5 - 1.4, L.x + a * 7.5 + 1.4, 90, L.z + b2 * 7.5 + 1.4, K.LAND, B, c);
    }
    add(L.x - 17, 33, L.z - 17, L.x + 17, 35, L.z + 17, K.LAND, B, { col: [0.95, 0.9, 0.82] });
    add(L.x - 13, 61, L.z - 13, L.x + 13, 63, L.z + 13, K.LAND, B, { col: [0.95, 0.9, 0.82] });
    L.deck1 = add(L.x - 14, 90, L.z - 14, L.x + 14, 99, L.z + 14, K.LAND, B, { col: [0.95, 0.9, 0.84], st: ST.RIBBON, lit: 1, shape: 'deck' }).i;
    add(L.x - 5, 99, L.z - 5, L.x + 5, 174, L.z + 5, K.LAND, B, c);
    L.deck2 = add(L.x - 10, 174, L.z - 10, L.x + 10, 182, L.z + 10, K.LAND, B, { col: [0.95, 0.9, 0.84], st: ST.RIBBON, lit: 1, shape: 'deck' }).i;
    add(L.x - 2.4, 182, L.z - 2.4, L.x + 2.4, 222, L.z + 2.4, K.LAND, B, c);
    masts.push({ x: L.x, z: L.z, y0: 222, y1: 262, spire: true, land: true });
  }

  // ---- construction cranes standing on three roofs, arms out over the streets ----
  const jibs = [];
  {
    const cand = towers.filter((t) => t.dis !== D.RAIL && t.H > 55 && t.H < 150 && t.type !== 'taper' && t.type !== 'tank' && t.x1 - t.x0 > 14 && t.z1 - t.z0 > 14).sort((a, b) => Math.abs(a.H - 90) - Math.abs(b.H - 90));
    for (const t of cand) {
      if (jibs.length >= 4) break;
      if (jibs.some((q) => Math.hypot(q.x - t.cx, q.z - t.cz) < 170)) continue;
      const x = t.cx + (t.x1 - t.x0) * 0.25, z = t.cz + (t.z1 - t.z0) * 0.25, y = t.top + R(24, 34);
      const ax = rnd() < 0.5, dir = rnd() < 0.5 ? 1 : -1, c = { col: [1, 0.72, 0.16], st: ST.LATTICE, dis: t.dis };
      add(x - 1, t.top, z - 1, x + 1, y, z + 1, K.STEEL, t.bid, c);
      const a0 = -14 * dir, a1 = 46 * dir;
      if (ax) add(x + a0, y, z - 0.9, x + a1, y + 1.8, z + 0.9, K.STEEL, t.bid, c); else add(x - 0.9, y, z + a0, x + 0.9, y + 1.8, z + a1, K.STEEL, t.bid, c);
      jibs.push({ x, z, y, ax, dir, tip: ax ? { x: x + a1, z } : { x, z: z + a1 }, back: ax ? { x: x + a0, z } : { x, z: z + a0 } });
    }
  }

  // ---- the gate over the mouth of Neon Row ----
  const gate = { x: sx[1], z: sz[1] + wz[1] / 2 + 14, w: wx[1] / 2 + 1.5, y: 17 };
  {
    const c = { col: [0.9, 0.25, 0.55], dis: D.NEON };
    add(gate.x - gate.w - 1, 0, gate.z - 1, gate.x - gate.w + 1, gate.y, gate.z + 1, K.STEEL, -4, { ...c, st: ST.LATTICE });
    add(gate.x + gate.w - 1, 0, gate.z - 1, gate.x + gate.w + 1, gate.y, gate.z + 1, K.STEEL, -4, { ...c, st: ST.LATTICE });
    gate.box = add(gate.x - gate.w - 2, gate.y, gate.z - 0.8, gate.x + gate.w + 2, gate.y + 5, gate.z + 0.8, K.BOARD, -4, c).i;
  }

  // ---- Hana's noodle stall, tucked under the tracks ----
  const stall = { x: vx, z: sz[1] + 21 };
  // slide it between two pillars
  { let bz = stall.z, bd = -1; for (let z = stall.z - 14; z < stall.z + 14; z += 1) { let m = 1e9; for (const b of boxes) if (b.kind === K.PILLAR && Math.abs(b.x0 + 2.2 - vx) < 3) m = Math.min(m, Math.abs((b.z0 + b.z1) / 2 - z)); if (m > bd) { bd = m; bz = z; } } stall.z = bz; }
  stall.box = add(stall.x - 3.4, 0, stall.z - 2, stall.x + 3.4, 3.4, stall.z + 2, K.STALL, -5, { col: [0.7, 0.3, 0.2], dis: D.RAIL }).i;

  // ---- spatial grid of boxes (bounds grown by 4 m so point queries need one cell) ----
  const PAD = 4;
  const bgrid = makeGrid(24);
  for (const b of boxes) {
    const i0 = bgrid.ci(b.x0 - PAD), i1 = bgrid.ci(b.x1 + PAD), j0 = bgrid.ci(b.z0 - PAD), j1 = bgrid.ci(b.z1 + PAD);
    for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) bgrid.cells[i * bgrid.n + j].push(b.i);
  }

  // ---- anchors: points just outside top edges (and corners, chimneys, crane arms, gantries) ----
  const anchors = []; // flat [x,y,z, box] * n
  const SP = 11;
  const buried = (x, y, z) => { const c = bgrid.at(x, z); for (const k of c) { const b = boxes[k]; if (x > b.x0 && x < b.x1 && y > b.y0 && y < b.y1 && z > b.z0 && z < b.z1) return true; } return false; };
  const push = (x, y, z, i) => { if (!buried(x, y, z)) anchors.push(x, y, z, i); };
  const edgePoints = (b, y) => {
    const o = 0.6, xs = [b.x0 - o, b.x1 + o], zs = [b.z0 - o, b.z1 + o];
    for (const x of xs) for (const z of zs) push(x, y, z, b.i);
    const nx = Math.max(0, Math.floor((b.x1 - b.x0) / SP) - 1), nz = Math.max(0, Math.floor((b.z1 - b.z0) / SP) - 1);
    for (let k = 1; k <= nx; k++) { const x = b.x0 + ((b.x1 - b.x0) * k) / (nx + 1); push(x, y, b.z0 - o, b.i); push(x, y, b.z1 + o, b.i); }
    for (let k = 1; k <= nz; k++) { const z = b.z0 + ((b.z1 - b.z0) * k) / (nz + 1); push(b.x0 - o, y, z, b.i); push(b.x1 + o, y, z, b.i); }
  };
  for (const b of boxes) {
    if ([K.TOWER, K.CROWN, K.BOARD, K.TANK, K.CHIMNEY, K.LAND].includes(b.kind) || (b.kind === K.PODIUM && b.y1 > 16) || (b.kind === K.WALKWAY && b.y1 > 20)) edgePoints(b, b.y1 + 0.3);
    else if (b.kind === K.STEEL && b.y0 > 12) edgePoints(b, b.y0 - 0.3);
  }
  // tower corners: every 15 m up each vertical corner edge (so there is a line to throw at any altitude)
  for (const b of boxes) {
    if ((b.kind !== K.TOWER && b.kind !== K.LAND) || b.y1 - b.y0 < 20) continue;
    const o = 0.6;
    for (let y = b.y0 + (b.y0 < 1 ? 18 : 8); y < b.y1 - 6; y += 15) for (const x of [b.x0 - o, b.x1 + o]) for (const z of [b.z0 - o, b.z1 + o]) push(x, y, z, b.i);
  }
  // viaduct and walkway underside edges (for low runs), every 15 m along their length
  for (let z = -HALF + 10; z < HALF - 10; z += 15) anchors.push(vx - vHalf - 0.6, 10.7, z, -1, vx + vHalf + 0.6, 10.7, z, -1);
  for (let x = walk.x0 + 6; x < walk.x1 - 6; x += 15) anchors.push(x, 7.7, wzc - wHalf - 0.6, -1, x, 7.7, wzc + wHalf + 0.6, -1);
  for (const m of masts) anchors.push(m.x, m.y1, m.z, -2);
  const A = new Float32Array(anchors);
  const nA = A.length / 4;
  const agrid = makeGrid(40);
  for (let k = 0; k < nA; k++) agrid.at(A[k * 4], A[k * 4 + 2]).push(k);

  // ---- perches (zip targets): open roof corners, walkway, viaduct deck, crane tips ----
  const perch = [];
  const covered = (x, y, z, self, m = 1) => { const c = bgrid.at(x, z); for (const k of c) { const b = boxes[k]; if (b.i !== self && b.y0 < y + 1.8 && b.y1 > y + 0.05 && x > b.x0 - m && x < b.x1 + m && z > b.z0 - m && z < b.z1 + m) return true; } return false; };
  for (const b of boxes) {
    if (![K.TOWER, K.PODIUM, K.CROWN, K.LAND].includes(b.kind) || b.x1 - b.x0 < 5 || b.z1 - b.z0 < 5) continue;
    const ins = 1.6;
    for (const [x, z] of [[b.x0 + ins, b.z0 + ins], [b.x1 - ins, b.z0 + ins], [b.x0 + ins, b.z1 - ins], [b.x1 - ins, b.z1 - ins]]) if (!covered(x, b.y1, z, b.i)) perch.push(x, b.y1, z, b.i);
  }
  for (const q of jibs) { const b = boxes.find((c) => c.kind === K.STEEL && Math.abs(c.y0 - q.y) < 0.01 && Math.abs((c.x0 + c.x1) / 2 - (q.tip.x + q.back.x) / 2) < 1 && Math.abs((c.z0 + c.z1) / 2 - (q.tip.z + q.back.z) / 2) < 1); if (b) perch.push(q.tip.x + (q.ax ? -2 * q.dir : 0), b.y1, q.tip.z + (q.ax ? 0 : -2 * q.dir), b.i); }
  for (let x = walk.x0 + 10; x < walk.x1 - 10; x += 40) perch.push(x, walk.y1, wzc, walk.box);
  const viIdx = boxes.findIndex((b) => b.kind === K.VIADUCT);
  for (let z = -HALF + 20; z < HALF - 20; z += 45) perch.push(vx, 14, z, viIdx);
  const PR = new Float32Array(perch);
  const nP = PR.length / 4;
  const pgrid = makeGrid(40);
  for (let k = 0; k < nP; k++) pgrid.at(PR[k * 4], PR[k * 4 + 2]).push(k);

  // ---- vertical neon signs (visual only), on street-facing faces; Neon Row is covered in them ----
  const signs = [];
  for (const b of boxes) {
    if (!(b.kind === K.PODIUM || (b.kind === K.TOWER && b.y0 === 0))) continue;
    const n = b.dis === D.NEON ? 5 : b.dis === D.OLD ? (rnd() < 0.5 ? 1 : 0) : b.dis === D.TOWERS ? (rnd() < 0.5 ? 2 : 1) : rnd() < 0.5 ? 1 : 0;
    for (let k = 0; k < n; k++) {
      const face = Math.floor(rnd() * 4);
      const h = Math.min(b.y1 - 5, R(7, 16));
      if (h < 6) continue;
      const y0 = R(5, Math.max(5.5, Math.min(b.y1 - h - 1, 24)));
      const u = R(0.12, 0.88);
      let x, z, nx = 0, nz = 0;
      if (face === 0) { x = b.x0 + (b.x1 - b.x0) * u; z = b.z0; nz = -1; } else if (face === 1) { x = b.x0 + (b.x1 - b.x0) * u; z = b.z1; nz = 1; }
      else if (face === 2) { x = b.x0; z = b.z0 + (b.z1 - b.z0) * u; nx = -1; } else { x = b.x1; z = b.z0 + (b.z1 - b.z0) * u; nx = 1; }
      signs.push({ x, z, nx, nz, y0, h, kind: Math.floor(rnd() * 1e6) });
    }
  }
  // animated billboards: big flat screens on facades at mid height
  const screens = [];
  for (const t of towers) {
    const g = boxes.find((b) => b.bid === t.bid && b.kind === K.TOWER && b.y0 === 0);
    if (!g || rnd() > (t.dis === D.NEON ? 0.8 : t.dis === D.TOWERS ? 0.55 : 0.2)) continue;
    if (g.bal || g.st === ST.PODS) continue;
    const face = Math.floor(rnd() * 4);
    const w = Math.min(face < 2 ? g.x1 - g.x0 : g.z1 - g.z0, R(12, 26)) - 3;
    if (w < 7) continue;
    const h = w * 0.625, y0 = R(14, Math.max(15, Math.min(60, g.y1 - h - 3)));
    if (y0 + h > g.y1 - 1) continue;
    screens.push({ face, t: { x0: g.x0, x1: g.x1, z0: g.z0, z1: g.z1, cx: (g.x0 + g.x1) / 2, cz: (g.z0 + g.z1) / 2 }, w, h, y0, seed: Math.floor(rnd() * 1e6) });
  }

  // ---- trains: long moving boxes on both tracks. They are solid, and you can stand on the roof. ----
  const TR = { cars: 7, car: 20, v: 21, w: 2.1, off: 3.3, y0: 14.5, y1: 18.6, gap: 560 };
  TR.len = TR.cars * TR.car;
  const dyn = [];
  for (let k = 0; k < 4; k++) {
    const dir = k < 2 ? 1 : -1, cx = vx - TR.off * dir;
    const b = { x0: cx - TR.w, x1: cx + TR.w, y0: TR.y0, y1: TR.y1, z0: 0, z1: 0, kind: K.TRAIN, bid: -9, col: CONC, st: 0, lit: 0, dis: D.RAIL, i: boxes.length, vz: TR.v * dir, dir, slot: k % 2 };
    boxes.push(b); dyn.push(b);
  }
  const span = TR.gap * 2;
  const city = {
    seed, boxes, towers, roofs, ledges, sx, sz, wx, wz, NB, viaduct, gantries, walk, park, masts, signs, screens, props, steel, jibs, gate, stall, landmark: L, train: TR, dyn,
    anchors: A, nAnchors: nA, agrid, perches: PR, nPerches: nP, pgrid, bgrid, rnd,
    // trains are a pure function of time, so replays and ghosts line up
    setTime(t) {
      for (const b of dyn) {
        const u = (((t * TR.v + 180 + b.slot * TR.gap + (b.dir < 0 ? 250 : 0)) % span) + span) % span - span / 2; // -560..560 centre
        b.z0 = u * b.dir - TR.len / 2; b.z1 = b.z0 + TR.len;
      }
    },
  };
  city.setTime(0);
  return city;
}

// ---------- queries (allocation-free; results go into caller arrays) ----------
let stamp = 1;
const seen = new Uint32Array(16384);
export function boxesAt(city, x, z) { return city.bgrid.at(x, z); }

// boxes whose padded bounds overlap the xz rectangle; dedup via stamp
export function boxesInRect(city, x0, z0, x1, z1, out) {
  const g = city.bgrid;
  const i0 = g.ci(x0), i1 = g.ci(x1), j0 = g.ci(z0), j1 = g.ci(z1);
  stamp++;
  let n = 0;
  for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) {
    const c = g.cells[i * g.n + j];
    for (let k = 0; k < c.length; k++) { const b = c[k]; if (seen[b] !== stamp) { seen[b] = stamp; out[n++] = b; } }
  }
  return n;
}

// segment vs box (slab test), box grown by r. Returns true on hit within (t0, t1).
export function segHitsBox(b, x, y, z, dx, dy, dz, r, t0 = 0, t1 = 1) {
  let tmin = t0, tmax = t1;
  const lo = [b.x0 - r, b.y0 - r, b.z0 - r], hi = [b.x1 + r, b.y1 + r, b.z1 + r];
  const o = [x, y, z], d = [dx, dy, dz];
  for (let a = 0; a < 3; a++) {
    if (Math.abs(d[a]) < 1e-9) { if (o[a] < lo[a] || o[a] > hi[a]) return false; continue; }
    let ta = (lo[a] - o[a]) / d[a], tb = (hi[a] - o[a]) / d[a];
    if (ta > tb) { const s = ta; ta = tb; tb = s; }
    if (ta > tmin) tmin = ta;
    if (tb < tmax) tmax = tb;
    if (tmin > tmax) return false;
  }
  return true;
}
const segBuf = new Int32Array(4096);
export function segmentClear(city, x, y, z, x2, y2, z2, r, ignore = -1) {
  const n = boxesInRect(city, Math.min(x, x2) - r, Math.min(z, z2) - r, Math.max(x, x2) + r, Math.max(z, z2) + r, segBuf);
  const dx = x2 - x, dy = y2 - y, dz = z2 - z;
  for (let k = 0; k < n; k++) {
    const b = city.boxes[segBuf[k]];
    if (b.i === ignore) continue;
    if (segHitsBox(b, x, y, z, dx, dy, dz, r)) return false;
  }
  for (let k = 0; k < city.dyn.length; k++) if (city.dyn[k].i !== ignore && segHitsBox(city.dyn[k], x, y, z, dx, dy, dz, r)) return false;
  return true;
}
// distance from a point to the nearest solid surface (boxes in this cell + street), capped
export function clearance(city, x, y, z, cap = 8) {
  const c = city.bgrid.at(x, z);
  let best = Math.min(cap, y);
  for (let k = 0; k < c.length; k++) {
    const b = city.boxes[c[k]];
    const qx = x < b.x0 ? b.x0 : x > b.x1 ? b.x1 : x;
    const qy = y < b.y0 ? b.y0 : y > b.y1 ? b.y1 : y;
    const qz = z < b.z0 ? b.z0 : z > b.z1 ? b.z1 : z;
    const d = Math.hypot(x - qx, y - qy, z - qz);
    if (d < best) best = d;
  }
  return best;
}
export function insideAny(city, x, y, z, r = 0) {
  const c = city.bgrid.at(x, z);
  for (let k = 0; k < c.length; k++) {
    const b = city.boxes[c[k]];
    if (x > b.x0 - r && x < b.x1 + r && y > b.y0 - r && y < b.y1 + r && z > b.z0 - r && z < b.z1 + r) return true;
  }
  return false;
}
// highest roof under (x, z) at or below y (for shadows / landing), 0 = street
export function roofBelow(city, x, z, y) {
  const c = city.bgrid.at(x, z);
  let best = 0;
  for (let k = 0; k < c.length; k++) {
    const b = city.boxes[c[k]];
    if (x >= b.x0 && x <= b.x1 && z >= b.z0 && z <= b.z1 && b.y1 <= y + 0.01 && b.y1 > best) best = b.y1;
  }
  for (let k = 0; k < city.dyn.length; k++) { const b = city.dyn[k]; if (x >= b.x0 && x <= b.x1 && z >= b.z0 && z <= b.z1 && b.y1 <= y + 0.01 && b.y1 > best) best = b.y1; }
  return best;
}
