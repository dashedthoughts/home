// What an officer wears (patrol.js), in the light of the game: a part of the shader of vehicles.js that only they have. One map tells relief, shade and gloss of the cloth, a second one its colours. What has no map (helmet, belt, holster) brings its
// own shade along with its points. No loop reads a map, and no power is taken of anything that may be below nought. And the reader of the file: it comes when a chase can begin, and not before.
import * as THREE from 'three';
import { meshOf, inflate, greyOf, pictureOf, mapOf } from './read.js';

export const WORN_U = () => ({ tWorn: { value: null }, tDye: { value: null }, uWornK: { value: new THREE.Vector4(1.25, 1.3, 0.1, 1.5) }, uWornL: { value: 0.55 } }); // how deep the relief, the brightest shade in the map, how much of their own blue and red light the leather throws back: face on, and at its edges. uWornL: how strong the two lights over the street are on them
export const WORN_VERT = ' attribute vec4 aU; varying vec4 vU; varying vec3 vQ;';
export const WORN_SET = 'vU = aU; vQ = mat3(m) * pos; ';
export const WORN_FRAG = /* glsl */ `
      uniform sampler2D tWorn, tDye; uniform vec4 uWornK; uniform float uWornL; varying vec4 vU; varying vec3 vQ; float gWorn = 1.;
      void worn(inout vec3 n, inout vec3 alb, inout vec4 mt){
        vec4 t = texture2D(tWorn, vU.xy); vec3 d = texture2D(tDye, vU.xy).rgb; vec3 px = dFdx(vQ), py = dFdy(vQ); vec2 ux = dFdx(vU.xy), uy = dFdy(vU.xy); gWorn = vU.z; if (vU.w < .5) { alb *= .25 + .75 * vU.z; mt.x *= .3 + .7 * vU.z; return; }
        float det = ux.x * uy.y - uy.x * ux.y, s = det < 0. ? -1. : 1.; vec3 a = (px * uy.y - py * ux.y) * s, b = (py * ux.x - px * uy.x) * s; float la = dot(a, a), lb = dot(b, b); // which way u and v run on them
        if (la > 0. && lb > 0.) { vec2 h = (t.xy * 255. - 127.5) / 127.5; float z = sqrt(max(.04, 1. - dot(h, h))); vec3 q = n + (a * inversesqrt(la) * h.x + b * inversesqrt(lb) * h.y) * uWornK.x / z; float l = dot(q, q); if (l > .0001) n = q * inversesqrt(l); }
        gWorn = t.z * uWornK.y; alb = d * d * (d * .3 + .7) * (.12 + .88 * gWorn); mt = vec4(.055 * min(1., .15 + gWorn), t.w, 0., 0.); }
      // a lamp high up on one side of the road and the cold air on the other: without them cloth is one dark patch at night and no fold is seen. Each has a narrow highlight on leather and a broad one on cloth. And the lamps of their own machines along everything that turns away
      vec3 edged(vec3 n, vec3 V, vec3 alb, vec4 mt, vec3 lamps, vec3 warm){
        float e = 1. - clamp(dot(n, V), 0., 1.), g = min(1.2, gWorn), q = 1. - mt.y, tight = 6. + 130. * q * q; vec2 w = vec2(-uRd.y, uRd.x); vec3 a = normalize(vec3(w.x * .8 + uRd.x * .25, .75, w.y * .8 + uRd.y * .25)), b = normalize(vec3(-w.x * .9, .35, -w.y * .9)), c = vec3(0.);
        float da = clamp(dot(n, a), 0., 1.), db = clamp(dot(n, b), 0., 1.), sa = spow(clamp(dot(n, normalize(a + V)), .001, 1.), tight), sb = spow(clamp(dot(n, normalize(b + V)), .001, 1.), tight), k = q * (.35 + 1.6 * q);
        c += warm * (alb * da * .85 + k * sa * da * .55) + vec3(.46, .60, .92) * (alb * db * .55 + k * sb * .30 * step(.0, db));
        return (c * uWornL + lamps * (uWornK.z + uWornK.w * e * e * e) * (1.05 - mt.y) * .22) * g; }
`;

let got = null, asked = null;
/** fetch what they wear: resolves to true when it is here */
export const fetchPatrol = () => (asked ||= import('./patrol.js').then(async ({ default: d }) => { const open = (l) => Promise.all(l.map(inflate)); got = { near: await open(d.body.near), low: await open(d.body.low), maps: d.maps, grip: d.grip, way: d.way }; return true; }).catch(() => { asked = null; return false; }));
export const patrolHere = () => !!got;
/** one of them as he stands: { geo, bones, share, hands } like buildSuit, on 25 bones. torch = corners of triangles before the lamp in his hand. grip, way: where that is and which way it shines */
export function buildPatrol(low) {
  const [M, L] = got[low ? 'low' : 'near'].map(meshOf), n = M.n + L.n, c = M.I.length + L.I.length, P = new Float32Array(n * 3), N = new Float32Array(n * 3), S = new Float32Array(n), A = new Float32Array(n * 4), I = new Uint16Array(c), bones = new Uint8Array(n * 2), share = new Float32Array(n);
  for (const [m, a, b] of [[M, 0, 0], [L, M.n, M.I.length]]) { P.set(m.P, a * 3); N.set(m.N, a * 3); bones.set(m.bones, a * 2); share.set(m.share, a); for (let i = 0; i < m.I.length; i++) I[b + i] = m.I[i] + a; for (let i = 0; i < m.n; i++) { const k = m.slot[i] & 15, j = a + i; S[j] = k; A[j * 4] = m.uv[i * 2]; A[j * 4 + 1] = m.uv[i * 2 + 1]; A[j * 4 + 2] = (m.slot[i] >> 4) / 15; A[j * 4 + 3] = k === 7 ? 1 : 0; } }
  const geo = new THREE.BufferGeometry(); for (const [w, B, z] of [['position', P, 3], ['normal', N, 3], ['aS', S, 1], ['aU', A, 4]]) geo.setAttribute(w, new THREE.BufferAttribute(B, z)); geo.setIndex(new THREE.BufferAttribute(I, 1)); geo.computeBoundingSphere();
  return { geo, bones, share, hands: true, torch: M.I.length, grip: got.grip, way: got.way };
}
const PLAIN = mapOf(new Uint8Array([128, 128, 196, 128]), 1, 1), NAVY = mapOf(new Uint8Array([59, 69, 96, 255]), 1, 1);
/** the maps into the uniforms of a material. Resolves when they are there; until then it is plain navy cloth */
export async function patrolMaps(u, low) {
  u.tWorn.value = PLAIN; u.tDye.value = NAVY; if (typeof createImageBitmap === 'undefined') return; const k = low ? 1024 : 2048, m = got.maps, o = new Uint8Array(k * k * 4);
  for (const [c, s] of [m.nx, m.ny, m.shade, m.rough].entries()) { const d = await greyOf(s, k, k); for (let i = 0; i < d.length; i += 4) o[i + c] = d[i]; }
  const q = low ? 512 : 1024, dye = mapOf(new Uint8Array(await pictureOf(m.dye, q, q)), q, q, low ? 1 : 4); u.tWorn.value = mapOf(o, k, k, low ? 1 : 4); u.tDye.value = dye;
}
