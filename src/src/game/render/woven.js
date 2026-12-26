import * as THREE from 'three';

/** several lists of four numbers each, one after the other for every thing, in one array: they change together in every picture, so they go to the card together, with one call and not with one for each list.
 *  Hands back the array the numbers are written into (thing i, list k: from (i * names.length + k) * 4 on) and what says that n things have changed */
export function woven(geo, names, most) {
  const wide = names.length * 4, all = new THREE.InstancedInterleavedBuffer(new Float32Array(Math.max(1, most) * wide), wide, 1).setUsage(THREE.DynamicDrawUsage);
  names.forEach((n, k) => geo.setAttribute(n, new THREE.InterleavedBufferAttribute(all, 4, k * 4))); return { data: all.array, wide, send: (n) => { all.clearUpdateRanges(); all.addUpdateRange(0, n * wide); all.needsUpdate = true; } };
}
