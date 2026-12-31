// The cars on the road, each one a vehicle that really drives in Japan (sizes: ../../road.js, sources: tools/review/FIGURES.md). One shape for each, near and far, wheels and all, so that
// the whole traffic is one draw for each kind you can see.
import * as THREE from 'three';
import { carSteps, buildWheel, SLOT } from '../vehicles.js';
import { taxi } from './taxi.js';
import { van } from './van.js';
import { hybrid } from './hybrid.js';
import { saloon } from './saloon.js';
import { lounge } from './lounge.js';
import { compact } from './compact.js';
import { kei } from './kei.js';
import { roadster } from './roadster.js';
import { tray } from './tray.js';
import { lorry } from './lorry.js';
import { bus } from './bus.js';

export const ROAD_SPECS = { cab: taxi, box: van, hybrid, saloon, lounge, compact, kei, roadster, tray, lorry, bus };
/** DEEP = clear glass with a dark lamp behind it. Six paints for each kind, in the shares you meet them, and what else is its own: a plate is white with green figures, green with white ones on a car that drives for money */
const DEEP = { DRL: ['#767f8a', 0.1] }, OWN = { LINE: ['#e6e8e2', 0.22], BLUE: ['#0f4a30', 0], CALIPER: ['#ff8a1c', 0.16], RED: ['#7d0610', 0.12], DRL: ['#c4ccd6', 0.22], RUBBER: ['#08080a', 0] }, HIRE = { LINE: ['#1d6a43', 0.16], BLUE: ['#eef2ec', 0.2] }, SMALL = { LINE: ['#e8b51a', 0.2], BLUE: ['#0c0c0c', 0] }; // yellow with black ones on the smallest class
export const ROAD_LOOKS = {
  cab: { paint: ['#0b1236', '#0b1236', '#0a0f2c', '#0b1236', '#08080b', '#0b1236'], own: { ...OWN, ...HIRE, STRIPE: ['#e8ecff', 1.1] } },
  box: { paint: ['#d9dcdc', '#e3e4e0', '#d9dcdc', '#9a9fa4', '#101115', '#cfc6b2'], own: OWN },
  hybrid: { paint: ['#dfe2e4', '#a7adb3', '#dfe2e4', '#121318', '#5e1016', '#2b4a63'], own: OWN },
  lounge: { paint: ['#0c0d11', '#e6e6e2', '#0c0d11', '#e6e6e2', '#2a1a2c', '#8f959b'], own: { ...OWN, ...DEEP } },
  compact: { paint: ['#dfe2e4', '#a7adb3', '#7d1420', '#1f4f86', '#dfe2e4', '#15161a'], own: { ...OWN, ...DEEP } },
  kei: { paint: ['#e3e4e0', '#d9dcdc', '#a7adb3', '#cbbf9f', '#e3e4e0', '#3c4a3f'], own: { ...OWN, ...DEEP, ...SMALL } },
  tray: { paint: ['#e3e4e0', '#d9dcdc', '#e3e4e0', '#a7adb3', '#e3e4e0', '#2f4f7a'], own: { ...OWN, ...DEEP, ...SMALL } },
  lorry: { paint: ['#e3e4e0', '#2f5fa0', '#e3e4e0', '#d9dcdc', '#e3e4e0', '#2c6a4a'], own: { ...OWN, ...DEEP, STRIPE: ['#d3d6d8', 0], METAL: ['#a9aeb2', 0.25] } },
  bus: { paint: ['#c9c6b8', '#b9c3c6', '#c9b892', '#a9bda6', '#c9c6b8', '#b9c3c6'], own: { ...OWN, DRL: ['#e6e8e4', 0.3], BLUE: ['#35332b', 2.6], LINE: ['#ffa21c', 1.9], STRIPE: ['#0f5a3a', 0] } }, // its windows are lit
  roadster: { paint: ['#8e0f1c', '#4a4d52', '#e2e4e3', '#8e0f1c', '#0c0d11', '#2b4a63'], own: { ...OWN, ...DEEP, CLOTH: ['#0b0b0d', 0] } },
  saloon: { paint: ['#e2e4e3', '#0c0d11', '#8f959b', '#0c0d11', '#3b3f45', '#16243d'], own: OWN },
};
const Q = { near: 0.5, far: 0.3 };

/** a car in steps: { body, L, W, H, lamps }. level = near | far */
export function* roadSteps(id, level = 'near') {
  const S = ROAD_SPECS[id], q = Q[level], near = level === 'near', c = yield* carSteps(S, q, { driver: false }), list = [c.body]; yield;
  for (const [x, y, z, sg, tw = c.tw] of c.wheels) { const g = near ? buildWheel(y, tw, q, S.wheel) : hub(y, tw); if (sg < 0) g.rotateY(Math.PI); list.push(g.translate(x, y, z)); yield; }
  let n = 0, k = 0; for (const g of list) { n += g.attributes.position.count; k += g.index.count; } const p = new Float32Array(n * 3), N = new Float32Array(n * 3), s = new Float32Array(n), I = new Uint32Array(k); n = k = 0;
  for (const g of list) { const a = g.attributes; p.set(a.position.array, n * 3); N.set(a.normal.array, n * 3); s.set(a.aS.array, n); const ix = g.index.array; for (let i = 0; i < ix.length; i++) I[k + i] = ix[i] + n; k += ix.length; n += a.position.count; }
  const body = new THREE.BufferGeometry(); body.setAttribute('position', new THREE.BufferAttribute(p, 3)); body.setAttribute('normal', new THREE.BufferAttribute(N, 3)); body.setAttribute('aS', new THREE.BufferAttribute(s, 1)); body.setIndex(new THREE.BufferAttribute(n < 65536 ? Uint16Array.from(I) : I, 1)); body.computeBoundingSphere(); body.computeBoundingBox();
  return { body, L: S.L, W: c.W, H: body.boundingBox.max.y, wr: c.wr, lamps: { head: c.lamps.head, tail: c.lamps.tail } };
}
/** a wheel far off: a tyre, a rim, a cap */
function hub(r, w) {
  const m = [], put = (g, slot) => { g.rotateZ(-Math.PI / 2); g.setAttribute('aS', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count).fill(slot), 1)); m.push(g); };
  put(new THREE.CylinderGeometry(r, r, w, 16), SLOT.RUBBER); put(new THREE.CircleGeometry(r * 0.66, 12).rotateX(-Math.PI / 2).translate(0, w / 2 + 0.006, 0), SLOT.RIM + 0.17); put(new THREE.CircleGeometry(r * 0.2, 8).rotateX(-Math.PI / 2).translate(0, w / 2 + 0.01, 0), SLOT.TRIM);
  const P = [], N = [], S = [], I = []; for (const g of m) { const o = P.length / 3; P.push(...g.attributes.position.array); N.push(...g.attributes.normal.array); S.push(...g.attributes.aS.array); I.push(...Array.from(g.index.array, (i) => i + o)); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('aS', new THREE.Float32BufferAttribute(S, 1)); g.setIndex(I); return g;
}
export function buildRoad(id, level) { const w = roadSteps(id, level); let r = w.next(); while (!r.done) r = w.next(); return r.value; }
const kept = new Map();
/** the same, made once and kept: for whoever only reads it. The workshop makes the taxi that drives and the one at the rank from one shape */
export function* roadKept(id, level) { const k = id + level; if (!kept.has(k)) { const r = yield* roadSteps(id, level); if (!kept.has(k)) kept.set(k, r); } return kept.get(k); }
