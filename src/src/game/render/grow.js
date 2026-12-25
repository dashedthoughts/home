// Lists of numbers for geometry, a million of them for one map. A plain list of that length is copied again and again by the browser's memory keeper while
// somebody drives, and has to be turned into the card's kind of numbers at the end. These are that kind from the start: they only grow, and done() is a plain copy.
import { Box3, Sphere, Vector3 } from 'three';
const EMPTY = { f: new Float32Array(0), u8: new Uint8Array(0), i8: new Int8Array(0), u32: new Uint32Array(0) };
// A part is written, copied out, and its lists are of no more use: give() keeps them for the next part, which then never has to grow. A town has thousands of parts
const spare = new Map(); let kept = 0; const ROOM = 4.8e7; // bytes at most
/** the town stands: nothing is kept any longer */
export const drain = () => { spare.clear(); kept = 0; };
export class Grow {
  constructor(kind = 'f') { this.data = EMPTY[kind]; this.length = 0; }
  push() {
    const n = arguments.length, l = this.length; let d = this.data; if (l + n > d.length) d = this.room(l + n);
    for (let i = 0; i < n; i++) d[l + i] = arguments[i]; return (this.length = l + n);
  }
  /** room for n more, to be written straight into data. Says where they begin */
  more(n) { const l = this.length; if (l + n > this.data.length) this.room(l + n); this.length = l + n; return l; }
  room(least) { const C = this.data.constructor, L = spare.get(C); let d = null; if (L?.length && L[L.length - 1].length >= least) { d = L.pop(); kept -= d.byteLength; } else d = new C(Math.max(48, least, this.data.length * 2)); if (this.data.length) d.set(this.data.length > this.length ? this.data.subarray(0, this.length) : this.data); return (this.data = d); }
  /** nobody writes here any more */
  give() { const d = this.data, C = d.constructor; this.length = 0; this.data = new C(0); if (!d.length || kept + d.byteLength > ROOM) return; if (!spare.has(C)) spare.set(C, []); spare.get(C).push(d); kept += d.byteLength; }
  /** what is in it, as an array of its own */
  done() { return this.data.slice(0, this.length); }
}
/** corners as the card likes them: short numbers as long as they reach */
export const corners = (g, n) => (n > 65535 ? g.done() : Uint16Array.from(g.data.subarray(0, g.length)));
/** the ball round a thing's points: what computeBoundingSphere() works out, number for number, without an object for every corner */
const box = new Box3(), at = new Vector3();
export function ball(g) {
  const p = g.attributes.position, P = p.array, n = p.count * 3; if (p.itemSize !== 3 || p.normalized || !(P instanceof Float32Array) || g.morphAttributes.position) { g.computeBoundingSphere(); return; }
  let a = Infinity, b = Infinity, c = Infinity, d = -Infinity, e = -Infinity, f = -Infinity; for (let i = 0; i < n; i += 3) { const x = P[i], y = P[i + 1], z = P[i + 2]; if (x < a) a = x; if (y < b) b = y; if (z < c) c = z; if (x > d) d = x; if (y > e) e = y; if (z > f) f = z; }
  box.min.set(a, b, c); box.max.set(d, e, f); box.getCenter(at); let m = 0; for (let i = 0; i < n; i += 3) { const x = at.x - P[i], y = at.y - P[i + 1], z = at.z - P[i + 2], q = x * x + y * y + z * z; if (q > m) m = q; }
  g.boundingSphere = new Sphere(at.clone(), Math.sqrt(m));
}
