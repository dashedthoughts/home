// The right angle under the glass (snap.js): every corner at many speeds, tap times and places across the road, and of each ride where he is, where he points, how he lies and where the lens looks, 120 times a second.
// For light.test.mjs, and for whoever wants the numbers: node test/snap-ride.mjs
import * as THREE from 'three';
import { grid, race, T, STEP } from './light-ride.mjs';
import { corners } from '../src/game/snap.js';
import { createLightView } from '../src/game/render/light-view.js';

export const D = 180 / Math.PI, HZ = 120, EVERY = Math.round(1 / HZ / STEP), gap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const o = {}, o2 = {};
/** the lens behind him, eased as render/world.js does it (chase) and then handed to the race of light. Gives where it looks, without its slant */
export function lensOf(full = true) {
  const camera = new THREE.PerspectiveCamera(60, 16 / 9), view = createLightView({ camera }), cam = { first: true, yaw: 0, pitch: 0, look: 0, roll: 0, fov: 60, over: 0 }, root = new THREE.Object3D(), me = { root, laid: null }, f = new THREE.Vector3();
  return { cam, camera, step(S, dt) {
    T.sample(T.main, T.wrap(S.d), o); const hx = o.h, ahead = T.sample(T.main, T.wrap(S.d + 10 + S.B.V * 0.45), o2).h; root.position.set(o.x + Math.cos(hx) * S.x, o.y, o.z + Math.sin(hx) * S.x); root.rotation.y = -hx - S.B.phi - S.B.beta;
    if (cam.first) { cam.yaw = hx; cam.pitch = Math.atan(o.g); cam.look = 0; } cam.yaw += gap(hx + S.B.phi * 0.8 + S.B.beta * 0.28 - cam.yaw) * (cam.first ? 1 : 1 - Math.exp(-dt * 5)); cam.pitch += (Math.atan(o.g) - cam.pitch) * (1 - Math.exp(-dt * 5)); cam.look += (Math.max(-0.7, Math.min(0.7, gap(ahead - hx))) * 0.36 - cam.look) * (1 - Math.exp(-dt * 3.2));
    view.lens(S, me, cam, o, 'chase', dt, full, (v) => v); cam.first = false; camera.getWorldDirection(f); return Math.atan2(f.x, -f.z);
  } };
}
/** comes along to corner id, e metres outside the middle, at so many km/h, and taps so many seconds before it (as the clock on the wall would have it at that speed; null = never). gas: he keeps it open · late: he taps only so many seconds after the last place to turn */
export function turn({ id, e = 0, kmh = 315, tap = 0.2, chain = 0, assist = false, gas = kmh > 205, full = true, steer = 0, late = null }) {
  const { sim, S, events } = grid({ map: 'field', assist }); while (S.count > 0 || S.raceT < 0.1) sim.step(STEP); const c = corners().find((q) => q.id === id), V = kmh / 3.6, lens = lensOf(full), rows = [], from = events.length; S.rivals.forEach((r) => { r.d = c.s - 1500; });
  const all = corners(), i0 = all.indexOf(c), from0 = i0 ? all[i0 - 1].s + 26 : c.s - 115; Object.assign(S, { d: Math.max(c.s - c.w - 20 - V * ((tap ?? 0.4) + 0.3), i0 === 1 ? 0 : from0), x: 0, boost: 0 }); S.x = T.sample(T.main, T.wrap(S.d), o).k ? 0 : -c.side * e; S.B.V = V; S.B.phi = 0; S.light.chain = chain; let done = 0, over = -9, met = 0; // from where the road before it is straight
  for (let k = 0; k < 6 / STEP; k++) {
    const s0 = (c.s - c.w - S.d) / V, v = Math.max(6, S.B.V), bend = T.curvature(T.main, S.d + v * 0.1); sim.input.up = gas; sim.input.axis = steer || (Math.abs(bend) > 0.01 || S.light.turn ? 0 : Math.max(-1, Math.min(1, (bend * v * v) / 42 + ((-c.side * e - S.x) * 0.05 - S.B.phi) * v * 0.1))); sim.input.hand = (late !== null ? S.light.turn?.t >= late : tap !== null && s0 <= tap) && done < 0.08 / STEP; if (sim.input.hand) done++; /* as long as a thumb stays down */ const n = events.length; sim.step(STEP); T.sample(T.main, T.wrap(S.d), o); if (S.light.turn || S.light.swing) { over = Math.max(over, Math.abs(S.x) - (S.x < 0 ? o.wl : o.wr)); met += events.slice(n).filter((q) => ['wall', 'shatter'].includes(q.type)).length; }
    if (k % EVERY === 0) { const yaw = lens.step(S, EVERY * STEP), h = T.sample(T.main, T.wrap(S.d), o).h; rows.push({ t: S.time, x: o.x + Math.cos(h) * S.x, z: o.z + Math.sin(h) * S.x, h: h + S.B.phi, lean: S.B.lean, V: S.B.V, yaw, roll: lens.cam.roll, fov: lens.cam.fov, d: S.d, turn: !!S.light.turn, brake: S.B.brake }); } if (S.d - c.s > 72 || S.down) break;
  }
  const mine = events.slice(from); return { S, c, rows, over, how: mine.filter((q) => q.type === 'snap').map((q) => q.how).join(), met, touched: mine.some((q) => q.type === 'wall' || q.type === 'shatter') /* a barrier anywhere on the way */, at: mine.find((q) => q.type === 'snap') };
}
/** what is worst in a list of rows. rate, jerk: of the heading, degrees a second and by how much that changes from one row to the next · slip: metres a step is off what speed and heading say · yaw, yawJerk: the same of the lens · past: degrees the lens goes beyond where it comes to rest · lean, roll: radians in one row */
export function worst(rows, hb, side) {
  const w = { rate: 0, jerk: 0, slip: 0, yaw: 0, yawJerk: 0, past: 0, lean: 0, roll: 0, time: 0 }; let h0 = null, y0 = null;
  rows.forEach((b, i) => { if (!i) return; const a = rows[i - 1], dt = 1 / HZ, r = (gap(b.h - a.h) * D) / dt, y = b.yaw === undefined ? 0 : (gap(b.yaw - a.yaw) * D) / dt, m = a.h + gap(b.h - a.h) / 2, v = (a.V + b.V) / 2; w.rate = Math.max(w.rate, Math.abs(r)); w.yaw = Math.max(w.yaw, Math.abs(y)); if (h0 !== null) { w.jerk = Math.max(w.jerk, Math.abs(r - h0)); w.yawJerk = Math.max(w.yawJerk, Math.abs(y - y0)); } h0 = r; y0 = y; if (Math.abs(r) > 20) w.time += dt;
    w.slip = Math.max(w.slip, Math.hypot(b.x - a.x - Math.sin(m) * v * dt, b.z - a.z + Math.cos(m) * v * dt)); if (b.yaw !== undefined) w.past = Math.max(w.past, gap(b.yaw - hb) * side * D); w.lean = Math.max(w.lean, Math.abs(b.lean - a.lean)); if (b.roll !== undefined) w.roll = Math.max(w.roll, Math.abs(b.roll - a.roll)); });
  return w;
}
/** the rows of one turn: from 0.3 s before the nose moves until the road is his again */
export const part = ({ rows }) => { const i = rows.findIndex((r) => r.turn), j = rows.findIndex((r, k) => k > i && !r.turn); return i < 0 ? [] : rows.slice(Math.max(0, i - 0.3 * HZ), j < 0 ? rows.length : j + 1); };
/** a whole race, and every turn of the others in it: their rows, by rider and corner */
export function others(o = {}) {
  const all = [], on = {}; race({ map: 'field', assist: false, ...o, each: (S, sim, n) => { if (n % EVERY) return; S.rivals.forEach((R, i) => { const q = on[i]; if (R.turn && q?.T !== R.turn) all.push((on[i] = { T: R.turn, name: R.name, c: R.turn.c, rows: [...(q?.last || [])], after: 0 })); const p = on[i] || (on[i] = {}); T.sample(T.main, T.wrap(R.d), o2); const row = { x: o2.x + Math.cos(o2.h) * R.x, z: o2.z + Math.sin(o2.h) * R.x, h: o2.h + Math.atan2(R.vx, Math.max(8, R.V)) + (R.yaw || 0) + (R.nose || 0), lean: 0, V: R.V, d: R.d, off: Math.abs(R.x) - Math.min(o2.wl, o2.wr) }; p.last = [row]; if (p.rows && (R.turn === p.T || p.after++ < 3)) p.rows.push(row); }); } }); return all;
}
if (process.argv[1]?.endsWith('snap-ride.mjs')) {
  const max = {}, how = {}, miss = []; let n = 0, over = -9; const only = process.argv[2] === 'one';
  if (only) { const q = turn({ id: process.argv[3] || 'o1', e: +(process.argv[4] || 0), kmh: +(process.argv[5] || 315), tap: process.argv[6] === 'null' ? null : +(process.argv[6] || 1), chain: +(process.argv[7] || 0) }); const i = q.rows.findIndex((r) => r.turn); console.log(q.how, q.over.toFixed(2)); q.rows.slice(Math.max(0, i - 24), i + 90).forEach((r, k) => console.log(((k - 24) / HZ).toFixed(3), (r.h * D).toFixed(1), (r.yaw * D).toFixed(1), r.lean.toFixed(2), (r.V * 3.6).toFixed(0), r.x.toFixed(2), r.z.toFixed(2), r.fov.toFixed(1), r.roll.toFixed(3))); process.exit(); }
  for (const id of ['r5', 'o1', 'o2', 'o3']) for (const e of [-7, -3, 0, 3, 6]) for (const kmh of [110, 200, 245, 315, 400]) for (const tap of [2.45, 1.6, 0.9, 0.4, 0.2, 0.05, null]) for (const chain of id === 'r5' || id === 'o1' ? [0] : [0, 1]) {
    const q = turn({ id, e, kmh, tap, chain }), w = worst(part(q), q.c.hb, q.c.side), at = `${id} e${e} ${kmh} tap ${tap} chain ${chain}`; n++; how[`${tap}:${q.how}`] = (how[`${tap}:${q.how}`] || 0) + 1; if (q.how && q.how !== 'caught') over = Math.max(over, q.over); if (q.met) miss.push(at + ' met'); if (tap !== null && q.how !== 'hit' && q.how !== 'early') miss.push(at + ' ' + q.how); const M = (max[q.how === 'caught' ? 'caught' : 'tapped'] ||= {}); for (const k in w) if (!M[k] || w[k] > M[k][0]) M[k] = [+w[k].toFixed(3), at];
  }
  console.log(n, 'turns', JSON.stringify(how)); console.log(max); console.log('over the edge', over.toFixed(2)); console.log(miss.length, miss.slice(0, 20));
  const R = others(), m = {}; for (const q of R) { const w = worst(q.rows, q.c.hb, q.c.side); for (const k in w) if (!m[k] || w[k] > m[k][0]) m[k] = [+w[k].toFixed(3), `${q.name} ${q.c.id}`]; m.off = Math.max(m.off ?? -9, ...q.rows.map((r) => r.off)); } console.log('the others', R.length, m);
}
