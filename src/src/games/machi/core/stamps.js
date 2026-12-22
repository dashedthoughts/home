// Ready-made stamps. Built in a scratch world with the same generator pieces, then cut out.
import { World } from './world.js';
import { ID } from './blocks.js';
import { GLYPHS } from './glyphs.js';

function cut(w, name) {
  // trim to the occupied bounds
  let x0 = w.W, y0 = w.H, z0 = w.D, x1 = -1, y1 = -1, z1 = -1;
  for (let y = 0; y < w.H; y++) for (let z = 0; z < w.D; z++) for (let x = 0; x < w.W; x++) if (w.get(x, y, z)) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); z0 = Math.min(z0, z); x1 = Math.max(x1, x); y1 = Math.max(y1, y); z1 = Math.max(z1, z); }
  const sw = x1 - x0 + 1, sh = y1 - y0 + 1, sd = z1 - z0 + 1;
  const data = new Uint8Array(sw * sh * sd);
  for (let y = 0; y < sh; y++) for (let z = 0; z < sd; z++) for (let x = 0; x < sw; x++) data[x + sw * (z + sd * y)] = w.get(x0 + x, y0 + y, z0 + z);
  return { name, w: sw, h: sh, d: sd, data };
}
function make(name, sx, sy, sz, fn) { const w = new World(sx, sy, sz); fn((x, y, z, k) => w.setRaw(x, y, z, ID[k])); return cut(w, name); }

const flower = (n) => (n % 3 === 0 ? 'fern' : 'flowers');
// a small shop, 8 wide and 7 deep, open to the front (+z)
function shopFront(s, wall, awn, awn2, trade) {
  for (let x = 0; x < 8; x++) for (let z = 0; z < 7; z++) { s(x, 0, z, 'wood'); s(x, 7, z, 'concrete'); }
  for (let y = 1; y < 7; y++) for (let x = 0; x < 8; x++) for (let z = 0; z < 7; z++) { if (x === 0 || x === 7 || z === 0) s(x, y, z, wall); }
  for (const x of [0, 7]) for (let y = 1; y < 7; y++) s(x, y, 6, 'darkwood');
  for (let x = 1; x < 7; x++) { s(x, 6, 6, 'signboard'); s(x, 6, 3, x % 2 ? 'shoplight' : wall); }
  for (let x = 0; x < 8; x++) { s(x, 5, 7, x % 2 ? awn : awn2); s(x, 5, 8, x % 2 ? awn : awn2); s(x, 6, 7, x % 2 ? awn : awn2); }
  for (let x = 0; x < 8; x++) { s(x, 8, 0, 'concrete'); s(x, 8, 6, 'concrete'); } for (let z = 0; z < 7; z++) { s(0, 8, z, 'concrete'); s(7, 8, z, 'concrete'); }
  trade(s);
}
export function buildStamps() {
  const S = [];
  const add = (group, ...a) => { const st = make(...a); st.group = group; S.push(st); return st; };
  add('Street', 'Bench', 4, 2, 2, (s) => { for (let x = 0; x < 4; x++) { s(x, 0, 1, 'slabwood'); s(x, 0, 0, 'slabwood'); s(x, 1, 0, 'slabwood'); } s(0, 0, 0, 'darkwood'); s(3, 0, 0, 'darkwood'); });
  add('Street', 'Street lamp', 3, 9, 1, (s) => { for (let y = 0; y < 8; y++) s(0, y, 0, 'pole'); s(1, 7, 0, 'steel'); s(2, 7, 0, 'slabconc'); s(2, 6, 0, 'paperlamp'); s(0, 8, 0, 'slabconc'); });
  add('Street', 'Vending machine', 2, 4, 1, (s) => { for (const x of [0, 1]) { s(x, 0, 0, 'black'); s(x, 1, 0, 'vendred'); s(x, 2, 0, 'screen'); s(x, 3, 0, 'konbini'); } });
  add('Street', 'Lantern string', 1, 2, 9, (s) => { for (let z = 0; z < 9; z += 2) s(0, 0, z, z % 4 ? 'paperlamp' : 'lantern'); });
  add('Street', 'Cafe table', 5, 5, 3, (s) => { s(2, 0, 1, 'pole'); s(2, 1, 1, 'slabwood'); s(0, 0, 1, 'slabwood'); s(4, 0, 1, 'slabwood'); });
  add('Street', 'Crates', 3, 3, 2, (s) => { s(0, 0, 0, 'crate'); s(1, 0, 0, 'crate'); s(2, 0, 1, 'crate'); s(1, 1, 0, 'crate'); });
  add('Street', 'Power pole', 3, 18, 1, (s) => { for (let y = 0; y < 18; y++) s(1, y, 0, 'pole'); s(0, 16, 0, 'steel'); s(1, 16, 0, 'steel'); s(2, 16, 0, 'steel'); s(1, 10, 0, 'konbini'); });
  add('Shops', 'Flower shop', 8, 9, 10, (s) => shopFront(s, 'cream', 'paintmint', 'plaster', (q) => {
    for (const x of [1, 2, 5, 6]) { q(x, 1, 6, 'wood'); q(x, 2, 6, flower(x)); q(x, 1, 4, 'crate'); q(x, 2, 4, flower(x + 1)); }
    for (const x of [0, 1, 6, 7]) { q(x, 0, 9, 'crate'); q(x, 1, 9, flower(x + 1)); }
    for (let x = 1; x < 7; x++) { q(x, 8, 1, 'grass'); q(x, 8, 2, x % 2 ? 'flowers' : 'fern'); }
  }));
  add('Shops', 'Noodle bar', 8, 9, 10, (s) => shopFront(s, 'wood', 'vermilion', 'plaster', (q) => {
    for (let x = 1; x < 7; x++) { q(x, 1, 5, 'darkwood'); q(x, 4, 6, 'norenblue'); q(x, 0, 8, x % 2 ? 'slabwood' : 'wood'); }
    q(0, 4, 9, 'lantern'); q(7, 4, 9, 'lantern'); q(2, 2, 2, 'steel'); q(4, 2, 2, 'steel');
  }));
  add('Shops', 'Festival stall', 7, 7, 5, (s) => {
    for (const [x, z] of [[0, 0], [6, 0], [0, 4], [6, 4]]) for (let y = 0; y < 5; y++) s(x, y, z, 'woodpost');
    for (let x = 0; x < 7; x++) for (let z = 0; z < 5; z++) s(x, 5, z, x % 2 ? 'vermilion' : 'plaster');
    for (let x = 1; x < 6; x++) { s(x, 0, 3, 'wood'); s(x, 1, 3, x % 2 ? 'slabwood' : 'paintsun'); }
    s(1, 4, 4, 'lantern'); s(3, 4, 4, 'paperlamp'); s(5, 4, 4, 'lantern'); s(3, 4, 1, 'shoplight');
  });
  add('Shops', 'Awning', 8, 2, 2, (s) => { for (let x = 0; x < 8; x++) { s(x, 1, 0, x % 2 ? 'paintcoral' : 'plaster'); s(x, 0, 1, x % 2 ? 'paintcoral' : 'plaster'); } });
  add('Shops', 'Town house', 9, 15, 9, (s) => {
    for (let y = 0; y < 10; y++) for (let x = 0; x < 9; x++) for (let z = 0; z < 8; z++) if (x === 0 || x === 8 || z === 0 || z === 7 || y === 5) s(x, y, z, y === 5 ? 'darkwood' : x % 8 === 0 && z % 7 === 0 ? 'darkwood' : 'plaster');
    for (const x of [2, 3, 5, 6]) for (const y of [7, 8]) { s(x, y, 7, 'window'); s(x, y, 0, 'window'); }
    for (let y = 0; y < 4; y++) { s(4, y, 7, y < 3 ? 'darkwood' : 'plaster'); } s(6, 2, 7, 'shoji'); s(7, 2, 7, 'shoji'); s(1, 2, 7, 'shoji'); s(2, 2, 7, 'shoji'); s(3, 3, 8, 'paperlamp');
    for (let k = 0; k < 5; k++) for (let x = 0; x < 9; x++) { s(x, 10 + k, k, 'rooftile'); s(x, 10 + k, 8 - k, 'rooftile'); if (x === 0 || x === 8) for (let z = k + 1; z < 8 - k; z++) s(x, 10 + k, z, 'plaster'); }
  });
  add('Shops', 'Stairs', 3, 5, 5, (s) => { for (let k = 0; k < 5; k++) for (let x = 0; x < 3; x++) { for (let y = 0; y < k; y++) s(x, y, 4 - k, 'stone'); s(x, k, 4 - k, 'stairstoneN'); } });
  add('Green', 'Cherry tree', 11, 12, 11, (s) => {
    for (let y = 0; y < 6; y++) s(5, y, 5, 'bark');
    for (let y = -3; y <= 3; y++) for (let z = -5; z <= 5; z++) for (let x = -5; x <= 5; x++) { const e = x * x + (y * 1.5) ** 2 + z * z; if (e < 22 && ((x * 7 + y * 13 + z * 5) & 7) !== 0) s(5 + x, 8 + y, 5 + z, 'sakura'); }
  });
  add('Green', 'Green tree', 9, 11, 9, (s) => {
    for (let y = 0; y < 5; y++) s(4, y, 4, 'bark');
    for (let y = -3; y <= 3; y++) for (let z = -4; z <= 4; z++) for (let x = -4; x <= 4; x++) { const e = x * x + (y * 1.2) ** 2 + z * z; if (e < 15 && ((x * 5 + y * 11 + z * 3) & 7) !== 1) s(4 + x, 7 + y, 4 + z, 'leaves'); }
  });
  add('Green', 'Planter', 3, 2, 1, (s) => { for (let x = 0; x < 3; x++) { s(x, 0, 0, 'wood'); s(x, 1, 0, x === 1 ? 'fern' : 'flowers'); } });
  add('Green', 'Flower bed', 5, 2, 5, (s) => { for (let x = 0; x < 5; x++) for (let z = 0; z < 5; z++) { const e = x === 0 || z === 0 || x === 4 || z === 4; s(x, 0, z, e ? 'stone' : 'grass'); if (!e) s(x, 1, z, flower(x + z * 2)); } });
  add('Green', 'Hedge', 6, 2, 1, (s) => { for (let x = 0; x < 6; x++) { s(x, 0, 0, 'leaves'); s(x, 1, 0, 'leaves'); } });
  add('Shrine', 'Torii', 17, 13, 1, (s) => {
    for (const x of [5, 11]) { s(x, 0, 0, 'black'); for (let y = 1; y <= 9; y++) s(x, y, 0, 'vermilion'); }
    for (let x = 4; x <= 12; x++) { s(x, 7, 0, 'vermilion'); s(x, 9, 0, 'vermilion'); }
    s(8, 8, 0, 'signboard');
    for (let x = 2; x <= 14; x++) s(x, 10, 0, 'black');
    s(2, 11, 0, 'black'); s(14, 11, 0, 'black'); s(1, 11, 0, 'slabwood'); s(15, 11, 0, 'slabwood');
  });
  add('Shrine', 'Stone lantern', 1, 5, 1, (s) => { s(0, 0, 0, 'stone'); s(0, 1, 0, 'pole'); s(0, 2, 0, 'stone'); s(0, 3, 0, 'paperlamp'); s(0, 4, 0, 'slabstone'); });
  add('Shrine', 'Red bridge', 4, 4, 13, (s) => { for (let z = 0; z < 13; z++) { const y = z < 2 || z > 10 ? 0 : z < 4 || z > 8 ? 1 : 2; for (let x = 0; x < 4; x++) s(x, y, z, 'wood'); s(0, y + 1, z, 'vermilion'); s(3, y + 1, z, 'vermilion'); } });
  add('Rooftop', 'Water tank', 4, 7, 4, (s) => { for (const [x, z] of [[0, 0], [3, 0], [0, 3], [3, 3]]) { s(x, 0, z, 'pole'); s(x, 1, z, 'pole'); } for (let y = 2; y < 6; y++) for (let z = 0; z < 4; z++) for (let x = 0; x < 4; x++) s(x, y, z, 'tank'); for (let z = 1; z < 3; z++) for (let x = 1; x < 3; x++) s(x, 6, z, 'slabconc'); });
  return S;
}
// a sign letter as a flat stamp in the XY plane (reads correctly from +z)
export function letterStamp(ch, neonKey = 'neonpink', backKey = null) {
  const gl = GLYPHS[ch];
  if (!gl) return null;
  const h = gl.length, w = gl[0].length;
  const pad = backKey ? 1 : 0;
  const W = w + pad * 2, H = h + pad * 2;
  const data = new Uint8Array(W * H);
  for (let r = 0; r < H; r++) for (let c = 0; c < W; c++) {
    const gr = r - pad, gc = c - pad;
    const on = gr >= 0 && gc >= 0 && gr < h && gc < w && gl[gr][gc] === '#';
    data[c + W * (H - 1 - r)] = on ? ID[neonKey] : backKey ? ID[backKey] : 0;
  }
  return { name: ch, w: W, h: H, d: 1, data };
}
