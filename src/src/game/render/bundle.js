// BUNDLES: a street is laid in tiles, so that what is behind you or still on its way to the card can be left out. But every tile of its own is a
// draw call of its own, and in Shibuya that made a hundred of them. So the tiles of one material share their arrays, one behind the other, and all that
// can be seen are drawn with a single call: a list of stretches. A tile stays what it was for everybody else: it is hidden, waited for and handed over by
// itself (dock.js fills only its stretch, warm.js opens its gate). It is only the drawing that they do together.
//   yield* bundle(tiles, add)   tiles: meshes that stand still, in world coordinates. Gives back the bundles. Each wants look(frustum) before every picture
import * as THREE from 'three';

const MOST = 1.2e7; // bytes in one bundle: room for more than that is not made in a moment
const NOTHING = THREE.Object3D.prototype.onBeforeRender, ONE = new THREE.Matrix4();
/** can it share? One material, points that never change, and it stands where its points say */
export const fits = (o) => { const G = o.geometry; return !!o.isMesh && !o.isInstancedMesh && !G.isInstancedBufferGeometry && !!G.index && !G.groups.length && !Array.isArray(o.material) && !o.children.length && G.drawRange.start === 0 && G.drawRange.count === Infinity && (o.onBeforeRender === NOTHING || o.userData.tiled) && o.matrixWorld.equals(ONE) && Object.values(G.attributes).every((a) => a.isBufferAttribute && a.usage === THREE.StaticDrawUsage); };
/** two materials that are one and the same: the same words, the same switches, and every number they are told is the very same one */
const like = (a, b) => a === b || (a.isShaderMaterial && b.isShaderMaterial && a.vertexShader === b.vertexShader && a.fragmentShader === b.fragmentShader && ['side', 'transparent', 'blending', 'blendSrc', 'blendDst', 'depthWrite', 'depthTest', 'polygonOffset', 'polygonOffsetFactor', 'polygonOffsetUnits', 'alphaTest', 'visible', 'name'].every((k) => a[k] === b[k]) && JSON.stringify(a.defines) === JSON.stringify(b.defines) && Object.keys(a.uniforms).length === Object.keys(b.uniforms).length && Object.keys(a.uniforms).every((k) => a.uniforms[k] === b.uniforms[k] || (b.uniforms[k] && a.uniforms[k].value?.isTexture && a.uniforms[k].value === b.uniforms[k].value)));
const bytes = (G) => Object.values(G.attributes).reduce((n, a) => n + a.array.byteLength, G.index.count * 4);
const nameOf = (o, a) => `${a}|${o.renderOrder}|${o.castShadow}|${Object.entries(o.geometry.attributes).map(([k, a]) => `${k}${a.itemSize}${a.normalized}${a.array.constructor.name}`).join()}`;

export function* bundle(tiles, add, most = MOST) {
  const sets = new Map(), out = [], C = 700, part = (c) => Math.floor(c.x / C) * 1000 + Math.floor(c.z / C);
  const all = [], known = new Map(); let seen = 0; for (const o of tiles) { if (++seen % 48 === 0) yield; o.updateWorldMatrix(true, false); if (!fits(o)) continue; if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere(); let a = known.get(o.material); if (a === undefined) { a = all.findIndex((m) => like(m, o.material)); if (a < 0) a = all.push(o.material) - 1; known.set(o.material, a); } const n = nameOf(o, a); if (!sets.has(n)) sets.set(n, []); sets.get(n).push(o); } yield;
  for (const set of sets.values()) {
    set.sort((a, b) => part(a.geometry.boundingSphere.center) - part(b.geometry.boundingSphere.center)); // neighbours into the same bundle
    for (let i = 0; i < set.length;) { const l = []; let n = 0; while (i < set.length && (!l.length || n + bytes(set[i].geometry) < most)) { n += bytes(set[i].geometry); l.push(set[i++]); } if (l.length > 1) out.push(yield* join(l, add)); }
  }
  return out;
}

// Numbers no longer than the eye needs them: where a corner stands stays as it is, but which way it faces, its colour and its place on a drawing fit into half the room.
// That is a third less for the card to be handed, and to be kept. (Half a number carries three figures and a bit: a colour, not a place in town)
const HALF = new Set(['aC', 'aM']), lowT = new Uint16Array(512), hopT = new Uint8Array(512), one32 = new Float32Array(1), asInt = new Uint32Array(one32.buffer);
for (let i = 0; i < 256; i++) { const e = i - 127, [l, h] = e < -24 ? [0, 24] : e < -14 ? [0x400 >> (-e - 14), -e - 1] : e <= 15 ? [(e + 15) << 10, 13] : [0x7bff, 24]; lowT[i] = l; lowT[i | 256] = l | 0x8000; hopT[i] = hopT[i | 256] = h; }
/** a number in half the room, rounded to the nearest */
export const half = (v) => { one32[0] = v; const f = asInt[0], e = (f >> 23) & 511, m = f & 0x7fffff, h = hopT[e]; return lowT[e] + (m >> h) + (h < 24 ? (m >> (h - 1)) & 1 : 0); };
const STEPS = 12000; // points at a time: this is done while somebody chooses a car
/** room for the points of these tiles, and how to put one of them into it: [the list, put(from, into, first point, last point, where)] */
function* room(k, tiles, points) {
  const a = tiles[0].geometry.attributes[k], plain = [new THREE.BufferAttribute(new a.array.constructor(points * a.itemSize), a.itemSize, a.normalized), null]; if (!(a.array instanceof Float32Array)) return plain;
  if (k === 'normal' && a.itemSize === 3) return [new THREE.BufferAttribute(new Int16Array(points * 4), 4, true), (A, B, i, n, v) => { for (; i < n; i++) for (let q = 0; q < 3; q++) B[(v + i) * 4 + q] = Math.round(Math.max(-1, Math.min(1, A[i * 3 + q])) * 32767); }];
  if (HALF.has(k) && a.itemSize === 4) return [new THREE.Float16BufferAttribute(points * 4, 4), (A, B, i, n, v) => { for (i *= 4, n *= 4, v *= 4; i < n; i++) B[v + i] = half(A[i]); }];
  let flat = k === 'uv' && a.itemSize === 2, since = 0; if (flat) for (const o of tiles) { const A = o.geometry.attributes.uv.array; for (let i = 0; flat && i < A.length; i++) flat = A[i] >= 0 && A[i] <= 1; if (!flat) break; if ((since += A.length) > 6e4) { since = 0; yield; } }
  if (flat) return [new THREE.BufferAttribute(new Uint16Array(points * 2), 2, true), (A, B, i, n, v) => { for (i *= 2, n *= 2, v *= 2; i < n; i++) B[v + i] = Math.round(A[i] * 65535); }];
  return plain;
}

function* join(tiles, add) {
  const G = new THREE.BufferGeometry(), first = tiles[0].geometry, puts = {}; let points = 0, corners = 0; for (const { geometry: g } of tiles) { points += g.attributes.position.count; corners += g.index.count; }
  for (const k in first.attributes) { const [a, put] = yield* room(k, tiles, points); G.setAttribute(k, a); puts[k] = put; yield; } G.setIndex(new THREE.BufferAttribute(new Uint32Array(corners), 1)); yield;
  let v = 0, i = 0; const ball = new THREE.Box3(), b = new THREE.Box3(), was = [];
  for (const o of tiles) { // each tile's own arrays are let go as soon as they are copied
    const g = o.geometry, n = g.attributes.position.count, m = g.index.count, I = g.index.array, J = G.index.array;
    for (const k in g.attributes) { const A = g.attributes[k].array, B = G.attributes[k].array; if (!puts[k]) B.set(A, v * G.attributes[k].itemSize); else for (let q = 0; q < n; q += STEPS) { puts[k](A, B, q, Math.min(n, q + STEPS), v); if (n > STEPS) yield; } }
    for (let q = 0; q < m; q++) J[i + q] = I[q] + v;
    was.push([o, g, { v, n, i, m }]); ball.union(g.boundingSphere.getBoundingBox(b)); v += n; i += m; yield 'bundle';
  }
  for (const [o, g, at] of was) { const t = new THREE.BufferGeometry(); for (const k in G.attributes) t.setAttribute(k, G.attributes[k]); t.setIndex(G.index); t.setDrawRange(at.i, at.m); t.boundingSphere = g.boundingSphere; t.userData.part = at; o.geometry = t; o.userData.tile = true; }
  G.boundingSphere = ball.getBoundingSphere(new THREE.Sphere()); return create(tiles, G, add);
}

/** one mesh of which only some stretches are drawn, all with one call: begin(), put(first corner, how many) ..., end() before every picture */
export function stretches(mesh, most, hook = null) {
  const from = new Int32Array(most), many = new Int32Array(most); let n = 0, all = 0, last = -1;
  // three.js asks for one stretch. The card is given the list, or where it cannot read lists, one stretch after another. (Three corners: dock.js trying it out)
  mesh.onBeforeRender = (renderer, ...rest) => { hook?.(renderer, ...rest); const gl = renderer.getContext(), X = renderer.extensions.get('WEBGL_multi_draw'); gl.drawElements = (mode, count, type, at) => { delete gl.drawElements; if (count === 3) return gl.drawElements(mode, count, type, at); if (X && n > 1) return X.multiDrawElementsWEBGL(mode, many, 0, type, from, 0, n); for (let k = 0; k < n; k++) gl.drawElements(mode, many[k], type, from[k]); }; };
  mesh.onAfterRender = (renderer) => { delete renderer.getContext().drawElements; };
  return { begin() { n = all = 0; last = -1; }, put(i, m) { if (i === last) many[n - 1] += m; else { from[n] = i * 4; many[n++] = m; } last = i + m; all += m; }, end() { mesh.geometry.setDrawRange(0, all); mesh.visible = n > 0; } };
}

function create(tiles, G, add) {
  const mesh = new THREE.Mesh(G, tiles[0].material), L = stretches(mesh, tiles.length, tiles[0].onBeforeRender === NOTHING ? null : tiles[0].onBeforeRender);
  mesh.name = tiles[0].name || tiles[0].userData.kit || 'bundle'; mesh.renderOrder = tiles[0].renderOrder; mesh.matrixAutoUpdate = false; mesh.frustumCulled = false; mesh.visible = false; mesh.userData.bundle = tiles;
  const shown = (o) => { for (let p = o; p; p = p.parent) if (!p.visible) return false; return true; };
  // a town is some thousand tiles, and each lens asks for all of them in every picture: where they stand (the middle and the radius) lies together in one list, and only what is in sight is asked anything else
  const many = tiles.length, B = new Float64Array(many * 4); tiles.forEach((o, i) => { const { center: c, radius: r } = o.geometry.boundingSphere; B.set([c.x, c.y, c.z, -r], i * 4); });
  /** which tiles does this lens see? six planes, four numbers each */
  function look(E) {
    L.begin();
    next: for (let i = 0, j = 0; i < many; i++, j += 4) {
      const x = B[j], y = B[j + 1], z = B[j + 2], r = B[j + 3]; for (let k = 0; k < 24; k += 4) if (E[k] * x + E[k + 1] * y + E[k + 2] * z + E[k + 3] < r) continue next;
      const o = tiles[i]; if (o.layers.mask === 2 && o.parent && o.visible && shown(o)) { const p = o.geometry.userData.part; L.put(p.i, p.m); }
    }
    L.end();
  }
  add(mesh); return { mesh, tiles, look };
}

const F = new THREE.Frustum(), M = new THREE.Matrix4(), E = new Float64Array(24);
/** before every picture */
export function lookAll(list, cam) { if (!list.length) return; F.setFromProjectionMatrix(M.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)); F.planes.forEach(({ normal: n, constant: c }, i) => { E[i * 4] = n.x; E[i * 4 + 1] = n.y; E[i * 4 + 2] = n.z; E[i * 4 + 3] = c; }); for (const b of list) b.look(E); }
