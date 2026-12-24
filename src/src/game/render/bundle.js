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
const nameOf = (o, all) => `${all.findIndex((m) => like(m, o.material))}|${o.renderOrder}|${o.castShadow}|${Object.entries(o.geometry.attributes).map(([k, a]) => `${k}${a.itemSize}${a.normalized}${a.array.constructor.name}`).join()}`;

export function* bundle(tiles, add, most = MOST) {
  const sets = new Map(), out = [], C = 700, part = (c) => Math.floor(c.x / C) * 1000 + Math.floor(c.z / C);
  const all = []; for (const o of tiles) { o.updateWorldMatrix(true, false); if (!fits(o)) continue; if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere(); if (!all.some((m) => like(m, o.material))) all.push(o.material); const n = nameOf(o, all); if (!sets.has(n)) sets.set(n, []); sets.get(n).push(o); } yield;
  for (const set of sets.values()) {
    set.sort((a, b) => part(a.geometry.boundingSphere.center) - part(b.geometry.boundingSphere.center)); // neighbours into the same bundle
    for (let i = 0; i < set.length;) { const l = []; let n = 0; while (i < set.length && (!l.length || n + bytes(set[i].geometry) < most)) { n += bytes(set[i].geometry); l.push(set[i++]); } if (l.length > 1) out.push(yield* join(l, add)); }
  }
  return out;
}

function* join(tiles, add) {
  const G = new THREE.BufferGeometry(), first = tiles[0].geometry; let points = 0, corners = 0; for (const { geometry: g } of tiles) { points += g.attributes.position.count; corners += g.index.count; }
  for (const k in first.attributes) { const a = first.attributes[k]; G.setAttribute(k, new THREE.BufferAttribute(new a.array.constructor(points * a.itemSize), a.itemSize, a.normalized)); } G.setIndex(new THREE.BufferAttribute(new Uint32Array(corners), 1)); yield;
  let v = 0, i = 0; const ball = new THREE.Box3(), b = new THREE.Box3(), was = [];
  for (const o of tiles) { // each tile's own arrays are let go as soon as they are copied
    const g = o.geometry, n = g.attributes.position.count, m = g.index.count, I = g.index.array, J = G.index.array; for (const k in g.attributes) G.attributes[k].array.set(g.attributes[k].array, v * G.attributes[k].itemSize); for (let q = 0; q < m; q++) J[i + q] = I[q] + v;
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
  /** which tiles does this lens see? */
  const look = (F) => { L.begin(); for (const o of tiles) if (o.layers.mask === 2 && o.parent && o.visible && F.intersectsSphere(o.geometry.boundingSphere) && shown(o)) L.put(o.geometry.userData.part.i, o.geometry.userData.part.m); L.end(); };
  add(mesh); return { mesh, tiles, look };
}

const F = new THREE.Frustum(), M = new THREE.Matrix4();
/** before every picture */
export function lookAll(list, cam) { if (!list.length) return; F.setFromProjectionMatrix(M.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)); for (const b of list) b.look(F); }
