// Shapes on their way from one thread to another. A message carries plain numbers and arrays and no classes, so a geometry is taken apart on
// one side and put together on the other. Two things that share an array still share it afterwards.
import * as THREE from 'three';

const plain = (v) => { const p = Object.getPrototypeOf(v); return p === Object.prototype || p === null; };
/** v without its classes. moves: hears every buffer that can go over without a copy. copy: they are still needed here, so copies of them go */
export function pack(v, moves = new Set(), copy = false, seen = new Map()) {
  if (typeof v === 'function' || typeof v === 'symbol') throw new Error('a shape has no functions'); if (v === null || typeof v !== 'object') return v;
  if (seen.has(v)) return seen.get(v); const keep = (o) => { seen.set(v, o); return o; }, go = (x) => pack(x, moves, copy, seen);
  if (ArrayBuffer.isView(v)) { const a = copy || v.byteLength !== v.buffer.byteLength ? v.slice() : v; moves.add(a.buffer); return keep(a); }
  if (Array.isArray(v)) { const o = keep([]); for (const x of v) o.push(go(x)); return o; }
  if (v.isBufferGeometry) { const o = keep({ $: 'geo', at: {} }); for (const k in v.attributes) o.at[k] = go(v.attributes[k]); o.index = go(v.index); o.ball = go(v.boundingSphere); o.box = v.boundingBox ? [...v.boundingBox.min.toArray(), ...v.boundingBox.max.toArray()] : null; o.groups = go(v.groups); o.range = [v.drawRange.start, v.drawRange.count]; o.data = go(v.userData); if (v.isInstancedBufferGeometry) o.many = v.instanceCount; return o; }
  if (v.isBufferAttribute) { const o = keep({ $: 'attr', n: v.itemSize, norm: v.normalized }); if (v.isInstancedBufferAttribute) o.each = v.meshPerAttribute; if (v.isFloat16BufferAttribute) o.half = true; o.a = go(v.array); return o; }
  if (v.isVector3) return keep({ $: 'v3', p: v.toArray() });
  if (v.isSphere) return keep({ $: 'ball', p: v.center.toArray(), r: v.radius });
  if (!plain(v)) throw new Error('not for a crate: ' + v.constructor?.name);
  const o = keep({}); for (const k in v) o[k] = go(v[k]); return o;
}
/** and as it was */
export function unpack(v, seen = new Map()) {
  if (v === null || typeof v !== 'object' || ArrayBuffer.isView(v)) return v; if (seen.has(v)) return seen.get(v); const keep = (o) => { seen.set(v, o); return o; }, go = (x) => unpack(x, seen);
  if (Array.isArray(v)) { const o = keep([]); for (const x of v) o.push(go(x)); return o; }
  if (v.$ === 'geo') { const g = keep(v.many === undefined ? new THREE.BufferGeometry() : new THREE.InstancedBufferGeometry()); if (v.many !== undefined) g.instanceCount = v.many; for (const k in v.at) g.setAttribute(k, go(v.at[k])); if (v.index) g.setIndex(go(v.index)); if (v.ball) g.boundingSphere = go(v.ball); if (v.box) g.boundingBox = new THREE.Box3(new THREE.Vector3(...v.box), new THREE.Vector3(...v.box.slice(3))); g.groups = go(v.groups); g.setDrawRange(...v.range); g.userData = go(v.data); return g; }
  if (v.$ === 'attr') return keep(v.half ? new THREE.Float16BufferAttribute(v.a, v.n, v.norm) : v.each ? new THREE.InstancedBufferAttribute(v.a, v.n, v.norm, v.each) : new THREE.BufferAttribute(v.a, v.n, v.norm));
  if (v.$ === 'v3') return keep(new THREE.Vector3(...v.p));
  if (v.$ === 'ball') return keep(new THREE.Sphere(new THREE.Vector3(...v.p), v.r));
  const o = keep({}); for (const k in v) o[k] = go(v[k]); return o;
}
