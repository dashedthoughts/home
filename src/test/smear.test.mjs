// Motion blur (render/screen.js): who smears, and who must never. node test/smear.test.mjs
import * as THREE from 'three';
import { createMovers, MOVERS, EYE_U, SHUTTER, opened } from '../src/game/render/screen.js';

let bad = 0; const ok = (name, v, more = '') => { if (!v) bad++; console.log(v ? 'ok  ' : 'BAD ', name, more); };
const cam = new THREE.PerspectiveCamera(60, 16 / 9, 0.12, 4200), DT = 1 / 60, V = 70, at = (x, z, turn = 0) => new THREE.Matrix4().makeRotationY(turn).setPosition(x, 0, z), last = { eye: new THREE.Matrix4(), turned: new THREE.Matrix4() }, u = {}; for (const k of ['uMoverN', 'uMoverIn', 'uMoverBack', 'uMoverAt']) u[k] = EYE_U[k];
const look = (x, z, turn = 0) => { cam.position.set(x, 1.6, z); cam.rotation.set(0, turn, 0); cam.updateMatrixWorld(); };
/** two pictures: the lens goes V m/s ahead (and turns by `turn`), the cars from where they were to where they are. Then how many points of a picture of 1440 lines a corner of each one smears */
function run(cars, { turn = 0 } = {}) {
  const m = createMovers(); look(0, 0); m.begin(); for (const c of cars) m.add(c.id, c.was, 0.95, 1.3, 2.2, c.mine); m.turn(); last.eye.copy(cam.matrixWorldInverse); const from = cam.position.clone();
  look(0, -V * DT, turn); last.turned.copy(cam.matrixWorldInverse).multiply(new THREE.Matrix4().makeTranslation(cam.position.clone().sub(from))); m.begin(); for (const c of cars) m.add(c.id, c.now, 0.95, 1.3, 2.2, c.mine); m.fill(u, cam, last, DT);
  const out = {}; for (const c of cars) { const w = new THREE.Vector3(0.7, 0.8, 1).applyMatrix4(c.now), e = w.clone().applyMatrix4(cam.matrixWorldInverse); out[c.id] = null;
    for (let i = 0; i < u.uMoverN.value; i++) { const q = e.clone().applyMatrix4(u.uMoverIn.value[i]); if (Math.max(Math.abs(q.x), Math.abs(q.y), Math.abs(q.z)) >= 1) continue; const a = e.clone().applyMatrix4(cam.projectionMatrix), b = e.clone().applyMatrix4(u.uMoverBack.value[i]); out[c.id] = Math.hypot((a.x - b.x) * 1280, (a.y - b.y) * 720) * (SHUTTER / DT); break; } }
  return out;
}
const step = V * DT, car = (id, x, z, v, more = {}) => ({ id, was: at(x, z), now: at(x, z - v * DT), ...more });
let r = run([car('me', 0, -5, V, { mine: true }), car('beside', 3, -6, V + 2), car('oncoming', -4, -14, -30), car('parked', 5, -9, 0)]);
ok('your own car does not smear at all', r.me < 1e-3, r.me); ok('a rival who keeps up with you does not smear at all', r.beside < 1e-3, r.beside); ok('a car that comes at you smears', r.oncoming > 4, r.oncoming?.toFixed(1)); ok('one that is parked smears as the wall behind it does', r.parked > 6, r.parked?.toFixed(1));
r = run([car('me', 0, -5, V, { mine: true }), car('beside', 3, -6, V + 2)], { turn: 0.02 }); ok('a knock that turns the lens smears nobody', r.me < 1e-3 && r.beside < 1e-3, r.beside);
{ // a bend: both of you turn about the same middle
  const a = 0.018, spin = new THREE.Matrix4().makeRotationY(a), c = { id: 'bend', was: at(3, -6), now: spin.clone().multiply(at(3, -6)).premultiply(new THREE.Matrix4().makeTranslation(0, 0, -step)) }; r = run([c], { turn: a }); ok('nor does he in a bend', r.bend < 1e-3, r.bend); }
r = run(Array.from({ length: 30 }, (_, i) => car(`c${i}`, (i % 5) * 4 - 8, -6 - 3 * i, 20))); ok('never more than there is room for, and only near ones', u.uMoverN.value <= MOVERS && r.c29 === null, u.uMoverN.value);
{ const m = createMovers(); look(0, 0); last.eye.copy(cam.matrixWorldInverse); last.turned.copy(last.eye); m.begin(); m.add('new', at(0, -8), 1, 1.3, 2); m.fill(u, cam, last, DT); const p = u.uMoverBack.value[0].elements, q = cam.projectionMatrix.elements; ok('a car that was not there in the last picture stands still in this one', p.every((v, i) => Math.abs(v - q[i]) < 1e-9)); }
{ const m = createMovers(); look(0, 0); const f = u.uMoverIn.value[0].elements.slice(); m.begin(); m.fill(u, cam, last, DT); ok('nobody there: nothing to ask', u.uMoverN.value === 0 && f.every(Number.isFinite)); }
{ // the box on the screen must hold every point of the car, or its edge would smear with the road
  const m = createMovers(); look(0, 0, 0.2); last.eye.copy(cam.matrixWorldInverse); last.turned.copy(last.eye); m.begin(); const l = [[2, -9, 0.4], [-5, -20, 2], [0, -2.4, 0]]; l.forEach(([x, z, a], i) => m.add(`b${i}`, at(x, z, a), 0.95, 1.3, 2.2)); m.fill(u, cam, last, DT); let out = 0;
  for (const [x, z, a] of l) for (let i = 0; i < 8; i++) { const e = new THREE.Vector3(i & 1 ? 0.95 : -0.95, i & 2 ? 1.3 : 0.05, i & 4 ? 2.2 : -2.2).applyMatrix4(at(x, z, a)).applyMatrix4(cam.matrixWorldInverse), p = e.clone().applyMatrix4(cam.projectionMatrix); if (e.z > -0.2) continue; if (!u.uMoverAt.value.slice(0, 3).some((r) => p.x / 2 + 0.5 > r.x && p.x / 2 + 0.5 < r.z && p.y / 2 + 0.5 > r.y && p.y / 2 + 0.5 < r.w)) out++; }
  ok('and its place on the screen holds all of it', !out && u.uMoverAt.value[0].x === -9, out); }
{ // a new car in the street must not take the place, and with it the memory, of one that has not been named yet
  const m = createMovers(); look(0, 0); last.eye.copy(cam.matrixWorldInverse); last.turned.copy(last.eye); m.begin(); m.add('a', at(3, -9), 1, 1.3, 2); m.turn(); m.begin(); m.add('new', at(-3, -20), 1, 1.3, 2); m.add('a', at(3, -8), 1, 1.3, 2); m.fill(u, cam, last, DT); const p = u.uMoverBack.value[0].elements, q = cam.projectionMatrix.elements;
  ok('a new car takes nobody\'s memory', p.some((v, i) => Math.abs(v - q[i]) > 1e-3)); }
{ // the same drive on a screen of 60, 144 and 240 pictures a second: a point goes V * dt between two of them, and its streak is that way times how much of it the shutter was open
  const long = [60, 144, 240].map((hz) => V * (1 / hz) * opened(2.7, 1 / hz)); ok('the streak is as long on a quick screen as on a slow one', long.every((l) => Math.abs(l / long[0] - 1) < 0.01), long.map((l) => l.toFixed(2)).join(' '));
  ok('and nothing opens while time stands still', opened(1, 0) === 0 && opened(1, 1e-7) <= 4); }
console.log(bad ? `${bad} BAD` : 'all good'); process.exit(bad ? 1 : 0);
