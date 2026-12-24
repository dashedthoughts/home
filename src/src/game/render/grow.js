// Lists of numbers for geometry, a million of them for one map. A plain list of that length is copied again and again by the browser's memory keeper while
// somebody drives, and has to be turned into the card's kind of numbers at the end. These are that kind from the start: they only grow, and done() is a plain copy.
const EMPTY = { f: new Float32Array(0), u8: new Uint8Array(0), i8: new Int8Array(0), u32: new Uint32Array(0) };
export class Grow {
  constructor(kind = 'f') { this.data = EMPTY[kind]; this.length = 0; }
  push() {
    const n = arguments.length, l = this.length; let d = this.data; if (l + n > d.length) d = this.room(l + n);
    for (let i = 0; i < n; i++) d[l + i] = arguments[i]; return (this.length = l + n);
  }
  room(least) { const d = new this.data.constructor(Math.max(48, least, this.data.length * 2)); d.set(this.data.length > this.length ? this.data.subarray(0, this.length) : this.data); return (this.data = d); }
  /** what is in it, as an array of its own */
  done() { return this.data.slice(0, this.length); }
}
/** corners as the card likes them: short numbers as long as they reach */
export const corners = (g, n) => (n > 65535 ? g.done() : Uint16Array.from(g.data.subarray(0, g.length)));
