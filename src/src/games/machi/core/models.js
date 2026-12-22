// Small voxel models for things that move or are too fine for 0.5 m voxels.
// Each is a tiny World meshed with the same mesher; `scale` is model voxels -> world voxels.
import { World } from './world.js';
import { ID } from './blocks.js';

function line(w, y0, z0, y1, z1, x0, x1, b) {
  const n = Math.max(Math.abs(y1 - y0), Math.abs(z1 - z0)) * 2 + 1;
  for (let i = 0; i <= n; i++) { const t = i / n; const y = Math.round(y0 + (y1 - y0) * t), z = Math.round(z0 + (z1 - z0) * t); for (let x = x0; x <= x1; x++) w.setRaw(x, y, z, b); }
}
// commuter train car, 14 m long. Runs along z. Original livery.
export function trainCar() {
  const w = new World(11, 15, 56);
  w.fill(1, 0, 6, 9, 1, 12, ID.black); w.fill(1, 0, 43, 9, 1, 49, ID.black);
  w.fill(1, 2, 0, 9, 2, 55, ID.steel);
  w.fill(0, 3, 0, 10, 12, 55, ID.vendwhite);
  w.fill(1, 13, 1, 9, 13, 54, ID.metal);
  for (const z of [8, 30, 48]) w.fill(3, 14, z, 7, 14, z + 4, ID.vendwhite); // roof air-con
  for (const x of [0, 10]) {
    w.fill(x, 5, 0, x, 5, 55, ID.tileblue); w.fill(x, 4, 0, x, 4, 55, ID.vermilion);
    for (let z = 2; z < 54; z++) {
      const door = (z >= 9 && z <= 12) || (z >= 26 && z <= 29) || (z >= 43 && z <= 46);
      if (door) { for (let y = 3; y <= 11; y++) w.setRaw(x, y, z, ID.steel); for (let y = 7; y <= 9; y++) w.setRaw(x, y, z, ID.konbini); }
      else if ((z % 6) < 4) for (let y = 7; y <= 10; y++) w.setRaw(x, y, z, ID.konbini);
    }
  }
  for (const z of [0, 55]) {
    w.fill(2, 7, z, 8, 10, z, ID.darkglass);
    w.setRaw(2, 5, z, ID.konbini); w.setRaw(8, 5, z, ID.konbini);
    w.fill(3, 11, z, 7, 11, z, ID.neonamber);
  }
  return { world: w, scale: 0.5 };
}
// calico cat: standing and sitting. Faces +z.
export function cat(sit = false) {
  const w = new World(5, 9, 11);
  const B = ID.plaster, O = ID.wood, K = ID.black, E = ID.neonamber;
  if (!sit) {
    for (const [x, z] of [[1, 2], [3, 2], [1, 7], [3, 7]]) { w.setRaw(x, 0, z, B); w.setRaw(x, 1, z, B); }
    w.fill(1, 2, 1, 3, 3, 8, B);
    w.fill(1, 3, 2, 3, 3, 4, O); w.fill(1, 2, 6, 2, 3, 7, K);
    w.fill(1, 3, 8, 3, 5, 10, B);
    w.fill(1, 5, 8, 2, 5, 9, O); w.setRaw(3, 5, 9, K);
    w.setRaw(1, 6, 9, O); w.setRaw(3, 6, 9, K);
    w.setRaw(1, 4, 10, E); w.setRaw(3, 4, 10, E);
    w.setRaw(2, 3, 0, O); w.setRaw(2, 4, 0, O); w.setRaw(2, 5, 0, K); w.setRaw(2, 6, 1, K);
  } else {
    w.fill(1, 0, 2, 3, 3, 6, B); w.fill(1, 1, 2, 3, 3, 3, O);
    for (const x of [1, 3]) for (let y = 0; y <= 2; y++) w.setRaw(x, y, 7, B);
    w.fill(1, 4, 5, 3, 6, 7, B); w.fill(1, 6, 5, 2, 6, 6, O);
    w.setRaw(1, 7, 6, O); w.setRaw(3, 7, 6, K);
    w.setRaw(1, 5, 8, E); w.setRaw(3, 5, 8, E); w.setRaw(1, 5, 7, B); w.setRaw(3, 5, 7, B);
    w.setRaw(0, 0, 3, O); w.setRaw(0, 0, 4, O); w.setRaw(0, 0, 5, K); w.setRaw(0, 0, 6, K);
  }
  return { world: w, scale: 0.125 };
}
// city bicycle with a front basket. Runs along z.
export function bike(frame = ID.tileblue) {
  const w = new World(3, 18, 28);
  const wheel = (cy, cz) => { for (let y = 0; y < 18; y++) for (let z = 0; z < 28; z++) { const d = Math.hypot(y - cy, z - cz); if (Math.abs(d - 5) < 0.75) w.setRaw(1, y, z, ID.black); } w.setRaw(1, cy, cz, ID.steel); };
  wheel(6, 6); wheel(6, 21);
  line(w, 6, 6, 12, 10, 1, 1, frame); line(w, 13, 9, 6, 11, 1, 1, frame); line(w, 7, 11, 13, 18, 1, 1, frame);
  line(w, 6, 21, 15, 18, 1, 1, ID.steel); line(w, 6, 6, 8, 11, 1, 1, frame);
  w.fill(0, 14, 8, 2, 14, 10, ID.black);
  w.fill(0, 16, 17, 2, 16, 18, ID.steel);
  for (let y = 12; y <= 14; y++) for (let z = 20; z <= 24; z++) for (let x = 0; x <= 2; x++) if (y === 12 || z === 20 || z === 24 || x !== 1) w.setRaw(x, y, z, ID.steel);
  w.fill(0, 12, 3, 2, 12, 7, ID.steel);
  return { world: w, scale: 0.125 };
}

// ---------- the neighbours ----------
// A small chibi figure, 10 x 24 x 9, facing +z, feet at y = 0. Painted with slots instead of real blocks: each
// neighbour brings a palette. The vertex shader moves the legs, arms and eyelids by part.
export const SLOT = { skin: 1, hair: 2, top: 3, legs: 4, shoes: 5, accent: 6, eye: 7, cheek: 8, dark: 9, white: 10, wood: 11 };
export const PART = { body: 0, legL: 1, legR: 2, armL: 3, armR: 4, eye: 5 };
// every slot and part gets its own stand-in block id, so the ordinary mesher can cull and shade the model
const STAND = []; // index = slot + 16 * part
{
  const pool = ['asphalt', 'paving', 'concrete', 'stone', 'gravel', 'soil', 'plaster', 'cream', 'tile', 'tileblue', 'brick', 'darkwood', 'wood', 'rooftile', 'copper', 'metal', 'steel', 'vermilion', 'black', 'books', 'signboard', 'vendred', 'vendwhite', 'kei', 'tank', 'rail', 'grass', 'bark'].map((k) => ID[k]);
  for (const [s, p] of [[1, 0], [2, 0], [3, 0], [4, 0], [6, 0], [8, 0], [9, 0], [10, 0], [11, 0], [4, 1], [5, 1], [1, 1], [4, 2], [5, 2], [1, 2], [3, 3], [1, 3], [3, 4], [1, 4], [7, 5]]) STAND[s + 16 * p] = pool.shift();
}
export const STAND_BACK = new Uint8Array(256); STAND.forEach((id, i) => { if (id) STAND_BACK[id] = i; });
export function person(look = {}) {
  const w = new World(12, 27, 13);
  const S = SLOT, P = PART;
  const put = (x0, y0, z0, x1, y1, z1, s, p = 0) => w.fill(x0 + 1, y0, z0 + 2, x1 + 1, y1, z1 + 2, STAND[s + 16 * p]);
  const dig = (x0, y0, z0, x1, y1, z1) => w.fill(x0 + 1, y0, z0 + 2, x1 + 1, y1, z1 + 2, 0);
  // legs, body, arms
  put(2, 0, 2, 4, 1, 6, S.shoes, P.legL); put(5, 0, 2, 7, 1, 6, S.shoes, P.legR);
  put(2, 2, 2, 4, 6, 5, S.legs, P.legL); put(5, 2, 2, 7, 6, 5, S.legs, P.legR);
  put(2, 7, 2, 7, 12, 5, S.top);
  put(0, 9, 2, 1, 12, 4, S.top, P.armL); put(8, 9, 2, 9, 12, 4, S.top, P.armR);
  put(0, 7, 2, 1, 8, 4, S.skin, P.armL); put(8, 7, 2, 9, 8, 4, S.skin, P.armR);
  if (look.apron) { put(2, 5, 6, 7, 10, 6, S.accent); put(3, 11, 6, 3, 12, 6, S.accent); put(6, 11, 6, 6, 12, 6, S.accent); }
  else { put(4, 7, 5, 5, 12, 5, S.accent); }
  // head
  put(0, 13, 0, 9, 21, 8, S.skin);
  put(2, 16, 9, 3, 18, 9, S.eye, P.eye); put(6, 16, 9, 7, 18, 9, S.eye, P.eye);
  put(1, 15, 8, 1, 15, 8, S.cheek); put(8, 15, 8, 8, 15, 8, S.cheek);
  put(4, 14, 8, 5, 14, 8, S.cheek);
  // hair: cap over the top and back, then the style
  const h = look.hair || 'short';
  if (h !== 'bald') { put(0, 20, 0, 9, 22, 8, S.hair); put(0, 14, 0, 9, 21, 2, S.hair); put(0, 17, 3, 0, 21, 5, S.hair); put(9, 17, 3, 9, 21, 5, S.hair); put(0, 20, 8, 3, 20, 8, S.hair); put(0, 19, 8, 1, 19, 8, S.hair); put(8, 19, 8, 9, 19, 8, S.hair); dig(0, 22, 0, 0, 22, 8); dig(9, 22, 0, 9, 22, 8); }
  else { put(0, 13, 0, 9, 16, 2, S.hair); put(3, 13, 8, 6, 13, 8, S.hair); put(2, 13, 8, 2, 14, 8, S.hair); put(7, 13, 8, 7, 14, 8, S.hair); }
  if (h === 'bun') { put(3, 22, 0, 6, 25, 3, S.hair); put(7, 23, 1, 8, 23, 1, S.accent); }
  if (h === 'band') { put(0, 19, 0, 9, 20, 8, S.accent); put(-1, 18, 1, -1, 20, 2, S.accent); }
  if (h === 'bob') { put(0, 13, 0, 1, 19, 6, S.hair); put(8, 13, 0, 9, 19, 6, S.hair); put(0, 19, 8, 9, 20, 8, S.hair); }
  if (h === 'long') { put(0, 9, 0, 9, 19, 1, S.hair); put(0, 12, 2, 0, 19, 5, S.hair); put(9, 12, 2, 9, 19, 5, S.hair); put(7, 20, 9, 9, 22, 9, S.accent); }
  if (h === 'tails') { put(-1, 15, 1, -1, 19, 3, S.hair); put(10, 15, 1, 10, 19, 3, S.hair); put(-1, 19, 1, -1, 20, 3, S.accent); put(10, 19, 1, 10, 20, 3, S.accent); }
  if (h === 'tail') { put(4, 13, -2, 5, 20, -1, S.hair); put(3, 20, -1, 6, 21, -1, S.accent); put(0, 19, 0, 9, 19, 8, S.accent); }
  if (h === 'cap') { put(0, 20, 0, 9, 23, 8, S.accent); put(1, 20, 9, 8, 20, 10, S.accent); }
  if (h === 'hat') { put(1, 22, 1, 8, 25, 7, S.accent); put(-1, 21, -1, 10, 21, 10, S.accent); put(1, 22, 1, 8, 22, 7, S.legs); }
  return { world: w, scale: 0.142 * (look.scale || 1), mid: 6, midZ: 6 };
}
const DEFAULT_SLOTS = { shoes: '#2a2628', eye: '#231a20', cheek: '#e58f7e', dark: '#1b1b1f', white: '#f4f1ea', wood: '#a07850' };
// slot -> css colour
export function slotColours(look) {
  const c = { ...DEFAULT_SLOTS, skin: look.skin, hair: look.hairCol, top: look.top, legs: look.legs, accent: look.accent };
  const out = []; for (const [k, i] of Object.entries(SLOT)) out[i] = c[k] || '#ff00ff';
  return out;
}
// a front view of the model as rows of css colours (null = empty): the portrait in the speech card
export function portraitRows(look, y0 = 10, y1 = 26) {
  const { world: w } = person(look), col = slotColours(look), rows = [];
  for (let y = y1; y >= y0; y--) {
    const row = [];
    for (let x = 0; x < w.W; x++) { let c = null; for (let z = w.D - 1; z >= 0; z--) { const b = w.get(x, y, z); if (b) { const s = STAND_BACK[b]; c = [col[s & 15], z]; break; } } row.push(c); }
    rows.push(row);
  }
  return rows;
}
