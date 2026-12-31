// THE DOCK: everything the graphics card has to be handed, a little at a time. A block of Shibuya is ten megabytes of corners and the sheet its
// signs are cut from is sixty: handed over in one go, either holds a picture up for longer than anybody forgives. So room is made for a thing first,
// then it is filled in pieces of a quarter of a megabyte, and whoever calls decides after every piece whether there is room for another in this frame.
// What is not wholly across is not drawn (warm.js holds the gate). There is one dock for each renderer, because what is across stays across.
import * as THREE from 'three';

export const PIECE = 262144, SMALL = 49152; // bytes. What is smaller than SMALL goes at once
/** how soon a thing is wanted: metres from the eye to its nearest edge. What lies behind the way you go is no hurry. e = { x, z, dx, dz } */
export const soon = (x, z, r, e) => { const u = x - e.x, v = z - e.z, d = Math.max(0, Math.sqrt(u * u + v * v) - r); return d > 30 && u * e.dx + v * e.dz < 0 ? 30 + (d - 30) * 2.5 : d; };
/** a long array in pieces: [first element, how many] */
export function* pieces(length, bytesEach, piece = PIECE) { const n = Math.max(1, Math.floor(piece / bytesEach)); for (let i = 0; i < length; i += n) yield [i, Math.min(n, length - i)]; }
/** the real materials of a thing, whether or not something plain is standing in for them just now (warm.js) */
export const matsOf = (o) => { const m = o.userData.real || o.material; return Array.isArray(m) ? m : m ? [m] : []; };
export const texturesOf = (k) => { const l = []; if (k.map?.isTexture) l.push(k.map); for (const n in k.uniforms) { const v = k.uniforms[n].value; if (v?.isTexture && !v.isRenderTargetTexture && !l.includes(v)) l.push(v); } return l; };

const docks = new WeakMap();
export const dockOf = (renderer) => { let d = docks.get(renderer); if (!d) docks.set(renderer, (d = createDock(renderer))); return d; };

function createDock(renderer) {
  const gl = renderer.getContext(), across = new WeakSet(), stage = new THREE.Scene(), lens = new THREE.PerspectiveCamera(), at = new THREE.Vector2(); stage.matrixWorldAutoUpdate = false;
  // three.js reads five settings back before every strip of a drawing, and each of those answers is a wait for the card: more than half of the time that handing drawings over took.
  // Nobody but three.js touches them, and it always puts back what it found, so they are what they are at the start: nought
  if (gl.getParameter) { const N = new Set([gl.UNPACK_ROW_LENGTH, gl.UNPACK_IMAGE_HEIGHT, gl.UNPACK_SKIP_PIXELS, gl.UNPACK_SKIP_ROWS, gl.UNPACK_SKIP_IMAGES]), ask = gl.getParameter; gl.getParameter = (n) => (N.has(n) ? 0 : ask.call(gl, n)); }
  let rt = null, samples = 4, sent = 0, piece = PIECE; const under = new WeakMap(), room = new WeakMap(), whole = new WeakSet(), owing = new WeakMap(); /* owing: array -> its buffer, while there is only room for it on the card and not all of its numbers */ // for tiles that share their arrays (bundle.js). room: array -> the buffer made for it. whole: an array that went over with a picture, all at once
  const has = (o) => { if (o.userData.bundle) return true; if (!across.has(o.geometry)) return false; for (const m of matsOf(o)) for (const t of texturesOf(m)) if (t.image && t.version > 0 && !across.has(t)) return false; return true; };
  /** one triangle of a thing is drawn where nobody sees it, with material m. The card makes room for all of its points, and the driver finishes its own
   *  part of the shader. later: whoever asks will fill the big arrays himself; they come back as [buffer, array] and have only room so far. Everybody else gets a thing that is wholly there: an empty array
   *  that nobody filled once kept the steel of the Tower and the street lamps out of the picture for good */
  function put(o, m, later = false) {
    const big = [], t = renderer.getRenderTarget(), G = o.geometry, r = G.drawRange, part = [r.start, r.count], many = o.count, many_ = o.isInstancedMesh || G.isInstancedBufferGeometry, /* where many of one stand: a few numbers each, so they go at once */ was = [o.material, o.children, o.visible, o.frustumCulled, o.layers.mask];
    rt ||= new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples, resolveDepthBuffer: false });
    gl.bufferData = (where, a, use) => { const P = WebGL2RenderingContext.prototype.bufferData; if (!ArrayBuffer.isView(a)) return P.call(gl, where, a, use); if (!later || a.byteLength <= SMALL || (many_ && a.byteLength <= PIECE)) { sent += a.byteLength; return P.call(gl, where, a, use); } P.call(gl, where, a.byteLength, use); const b = gl.getParameter(where === gl.ELEMENT_ARRAY_BUFFER ? gl.ELEMENT_ARRAY_BUFFER_BINDING : gl.ARRAY_BUFFER_BINDING); owing.set(a, b); return big.push([b, a]); };
    o.material = m; o.children = []; o.visible = true; o.frustumCulled = false; o.layers.mask = 1; stage.children = [o]; G.setDrawRange(0, 3); if (o.isInstancedMesh) o.count = Math.min(1, many);
    try { renderer.setRenderTarget(rt); renderer.render(stage, lens); } finally { delete gl.bufferData; renderer.setRenderTarget(t); stage.children = []; G.setDrawRange(...part); if (o.isInstancedMesh) o.count = many; [o.material, o.children, o.visible, o.frustumCulled, o.layers.mask] = was; }
    return big;
  }
  /** a drawing. Two may ask for the same one at once: whoever comes second goes on with the strips of the first. Each with strips of his own, the small versions of the drawing were never made, and every sign in the street stayed black */
  function* picture(t) {
    if (across.has(t)) return; let g = under.get(t); if (!g) { under.set(t, (g = strips(t))); t.addEventListener('dispose', () => { under.delete(t); across.delete(t); /* given back: whoever lays this town a second time has to bring it again */ }); }
    while (!g.next().done) yield; under.delete(t);
  }
  /** in strips. The small versions of it are made by the card when the last strip is there.
   *  Every sheet is painted in plain memory (willReadFrequently), and so is the strip: a canvas that lies on the card costs it eleven milliseconds for each strip of a coloured sheet, one in memory less than half of one.
   *  With 512 strips in the great sheet of signs that was five seconds of the card, and whoever asked it anything meanwhile stood still for up to three */
  function* strips(t) {
    if (across.has(t) || !t.image || !(t.version > 0)) return; const im = t.image, W = im.width, H = im.height, data = im.data && ArrayBuffer.isView(im.data) ? im.data : null, size = data ? data.byteLength : W * H * 4 || 0;
    if (size < piece * 1.5 || !(data || im.getContext) || t.isCompressedTexture || t.isCubeTexture) { renderer.initTexture(t); sent += size; across.add(t); yield; return; }
    const mips = t.generateMipmaps, h = Math.max(4, Math.floor((piece * H) / size)), c = data ? null : document.createElement('canvas'), g = c?.getContext('2d', { willReadFrequently: true }), each = data ? data.length / H : 0; if (c) c.width = W;
    t.source.dataReady = false; renderer.initTexture(t); t.source.dataReady = true; yield; // room for it first
    for (let y = 0; y < H; y += h) {
      const n = Math.min(h, H - y), last = y + h >= H; let part;
      if (data) { part = new THREE.DataTexture(data.subarray(y * each, (y + n) * each), W, n, t.format, t.type); part.needsUpdate = true; } else { c.height = n; g.drawImage(im, 0, -y); part = new THREE.CanvasTexture(c); }
      t.generateMipmaps = mips && last; renderer.copyTextureToTexture(part, t, null, at.set(0, t.flipY ? H - y - n : y)); part.dispose(); sent += (size * n) / H; if (!last) yield;
    }
    t.generateMipmaps = mips; across.add(t); t.onUpdate?.(t); yield; // all of it is there
  }
  /** Points for arrays that other tiles are being drawn from already (bundle.js) go over in a small array of their own, and the card copies them into place. Written
   *  straight in, a browser may wait until the card has let go of the big array, or send all of it again for the next picture */
  function pour(buffer, a, i, n, corners) {
    const small = gl.createBuffer(), from = corners ? gl.ELEMENT_ARRAY_BUFFER : gl.COPY_READ_BUFFER, was = corners && gl.getParameter(gl.VERTEX_ARRAY_BINDING); if (corners) gl.bindVertexArray(null); // corners may only be copied from corners, and the list of whoever was drawn last must stay his
    gl.bindBuffer(from, small); gl.bufferData(from, a, gl.STATIC_DRAW, i, n); if (corners) { gl.bindBuffer(from, null); gl.bindVertexArray(was); gl.bindBuffer(gl.COPY_READ_BUFFER, small); }
    gl.bindBuffer(gl.COPY_WRITE_BUFFER, buffer); gl.copyBufferSubData(gl.COPY_READ_BUFFER, gl.COPY_WRITE_BUFFER, 0, i * a.BYTES_PER_ELEMENT, n * a.BYTES_PER_ELEMENT); gl.bindBuffer(gl.COPY_READ_BUFFER, null); gl.bindBuffer(gl.COPY_WRITE_BUFFER, null); gl.deleteBuffer(small);
  }
  /** a thing with its drawings and all its points, piece by piece. m: a material whose shader is ready. still(o): does anybody want it still? */
  function* load(o, m, still = () => true) {
    for (const k of matsOf(o)) for (const t of texturesOf(k)) { yield* picture(t); if (!still(o)) return; }
    if (o.userData.bundle) return; const G0 = o.geometry, big = put(o, m, true), part = o.geometry.userData.part; yield;
    if (!part) for (const x of [...Object.values(o.geometry.attributes), o.geometry.index, o.instanceMatrix, o.instanceColor]) if (x && owing.has(x.array) && !big.some((q) => q[1] === x.array)) big.push([owing.get(x.array), x.array]); // begun for somebody who left before all of it was across
    if (part) { const G = o.geometry; for (const [buffer, a] of big) room.set(a, buffer); if (!whole.has(G.index.array)) { big.length = 0; for (const x of [...Object.values(G.attributes), G.index]) if (room.has(x.array)) big.push([room.get(x.array), x.array, ...(x === G.index ? [part.i, part.m] : [part.v * x.itemSize, part.n * x.itemSize])]); } }
    for (const [buffer, a, i0 = 0, all = a.length] of big) for (const [i, n] of pieces(all, a.BYTES_PER_ELEMENT, piece)) { if (!still(o)) return; if (part) pour(buffer, a, i0 + i, n, a === o.geometry.index.array); else { gl.bindBuffer(gl.COPY_WRITE_BUFFER, buffer); gl.bufferSubData(gl.COPY_WRITE_BUFFER, (i0 + i) * a.BYTES_PER_ELEMENT, a, i0 + i, n); gl.bindBuffer(gl.COPY_WRITE_BUFFER, null); } sent += n * a.BYTES_PER_ELEMENT; yield; }
    if (!part) for (const [, a] of big) owing.delete(a); across.add(G0);
  }
  /** is there only room for its points so far? */
  const hollow = (o) => { const G = o.geometry; for (const n in G.attributes) if (owing.has(G.attributes[n].array)) return true; return !!G.index && owing.has(G.index.array); };
  return { has, hollow, painted: (t) => across.has(t), put, picture, load, /** the next picture may hand over its points itself, all at once */ trust(o) { across.add(o.geometry); if (o.geometry.userData.part) whole.add(o.geometry.index.array); }, /** bytes handed over so far */ get sent() { return sent; }, /** while nothing moves the pieces may be bigger: fewer of them, less time in all */ size(n = PIECE) { piece = n; }, /** the trial picture is made the way the real one is, with as many samples to a dot: many cards finish a shader for one kind of picture only, and would do it again in the drive */ like(n = 4) { if (n !== samples) { rt?.dispose(); rt = null; } samples = n; }, dispose() { rt?.dispose(); rt = null; docks.delete(renderer); } };
}
