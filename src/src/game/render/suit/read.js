// The riders of the machines of light: one body for a man and one for a woman, six drawings of light on them, and two helmets. The bodies are modelled, not worked out: they come as files (tools/suit/pack.py; whose body it was: README.md). The helmets are worked out (lid.js). All of it is fetched
// only with the machine it belongs to. Until they are here it has the suit of bikes/vektor-suit.js.
// They stand as REST of afoot.js says, on the 25 bones of saddle.js (limbs). near = up close, in the garage. road = everywhere else.
import * as THREE from 'three';
import { lidOf, LIDS } from './lid.js';
import { bands } from './ribbon.js';

/** who wears what when nobody has chosen */
export const WEARS = { ice: ['man', 'ice', 'blade'], red: ['man', 'red', 'visor'], amber: ['woman', 'amber', 'visor'], blue: ['man', 'blue', 'blade'], green: ['man', 'green', 'visor'], rose: ['woman', 'rose', 'blade'] };
const BODY = ['man', 'woman'], KEY = 'six-', NAMES = {};
/** a rider's clothes by their name: 'six-red' = what RED wears, 'six-red.woman.blade' = drawing, body and helmet, '' = you, as you are in the ordinary game */
export function look(name = '') { if (NAMES[name]) return NAMES[name]; const [who, b, l] = (name.startsWith(KEY) ? name.slice(KEY.length) : 'ice').split('.'), W = WEARS[who] || WEARS.ice; return (NAMES[name] = who === 'white' ? { draw: 'ice', body: 'man', lid: 'blade', white: true } : { draw: W[1], body: BODY.includes(b) ? b : W[0], lid: LIDS.includes(l) ? l : l ? 'blade' : W[2] }); }
export const nameOf = (L) => `${KEY}${L.white ? 'white' : L.draw}.${L.body}.${L.lid}`;
/** what belongs to the first machine: white cloth, graphite where it bends, black strips that give no light */
export const WHITE_SUIT = `${KEY}white`;

// ---------------------------------------------------------------- what has come
const got = { body: { man: {}, woman: {} }, light: { man: {}, woman: {} }, maps: {}, graphite: {} }, files = { strokes: () => import('./strokes.js'), white: () => import('./white.js'), you: () => import('./you.js'), 'you-near': () => import('./you-near.js'), six: () => import('./six.js'), 'woman-near': () => import('./woman-near.js') }, asked = {}, failed = new Set(), set = { half: false, near: true };
/** a small machine: maps of half the size, and nobody up close */
export const spare = (on) => { set.half = on; set.near = !on; };
const bytes = (s) => { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < u.length; i++) u[i] = b.charCodeAt(i); return u; };
export const inflate = async (s) => new Uint8Array(await new Response(new Blob([bytes(s)]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer());
const fetchFile = (name) => (asked[name] ||= files[name]().then(async ({ default: d }) => {
  const jobs = [], open = (from, to, k) => jobs.push(inflate(from[k]).then((u) => { to[k] = u; }));
  for (const b in d.body) for (const k in d.body[b]) open(d.body[b], got.body[b], k);
  for (const b in d.light) for (const w in d.light[b]) { const o = (got.light[b][w] = { glow: d.light[b][w].glow }); open(d.light[b][w], o, 'near'); open(d.light[b][w], o, 'road'); }
  if (d.strokes) got.strokes = d.strokes; Object.assign(got.maps, d.maps); Object.assign(got.graphite, d.graphite); await Promise.all(jobs); failed.delete(name); return true;
}).catch(() => { asked[name] = null; failed.add(name); return false; }));
const wants = (L, near) => ['strokes', ...(L.white ? ['white'] : []), ...(L.body === 'man' ? (L.draw === 'ice' ? ['you'] : ['you', 'six']) : ['six']), ...(near && set.near ? [L.body === 'man' ? 'you-near' : 'woman-near'] : [])];
const has = (L, near) => !!(got.strokes && (!L.white || got.graphite[L.body]) && got.body[L.body].road && got.light[L.body][L.draw]?.road && got.light[L.body][L.draw]?.near && (!near || !set.near || got.body[L.body].near));
/** are these clothes here? near = also for up close */
export const suitHere = (name, near = false) => has(look(name), near);
/** fetch them. Resolves to true when they can be worn */
export const fetchSuit = (name, near = false) => { const L = look(name); return Promise.all(wants(L, near).map(fetchFile)).then(() => has(L, near)); };
/** they are on their way, and he is not to be seen in anything else meanwhile */
/** does he wear something that comes as a file? The rider of VEKTOR only in the world of light (six-...): in the ordinary game his first suit is drawn by bikes/vektor-suit.js. Whoever asks for a file that he then does not wear asks for ever */
export const filed = (car, lid) => car === 'white' || (car === 'vektor' && !!lid?.startsWith('six-'));
export const suitDue = (name, near = false) => { const w = wants(look(name), near); return !suitHere(name, near) && w.some((f) => asked[f]) && !w.some((f) => failed.has(f)); };

// ---------------------------------------------------------------- the shapes
const read = new Map();
/** a mesh of pack.py: { n, P, N, slot, bones, share, uv, I } */
export function meshOf(u) {
  if (read.has(u)) return read.get(u); const D = new DataView(u.buffer, u.byteOffset), n = D.getUint16(0, true), t = D.getUint16(2, true) * 3, has = u[4]; let at = 5;
  const raw = (c) => { const o = new Uint16Array(c); for (let i = 0; i < c; i++) o[i] = u[at + i] | (u[at + c + i] << 8); at += 2 * c; return o; }, sums = (w) => { const r = raw(n * w), o = new Float32Array(n * w); for (let c = 0; c < w; c++) for (let i = 0, v = 0; i < n; i++) { const z = r[c * n + i]; v += z & 1 ? -((z + 1) >> 1) : z >> 1; o[i * w + c] = v; } return o; };
  const P = sums(3).map((v) => v / 8000), O = sums(2), N = new Float32Array(n * 3); for (let i = 0; i < n; i++) { let x = O[i * 2] / 127, y = O[i * 2 + 1] / 127; const z = 1 - Math.abs(x) - Math.abs(y), k = Math.max(0, -z); x += x < 0 ? k : -k; y += y < 0 ? k : -k; const l = Math.hypot(x, y, z) || 1; N[i * 3] = x / l; N[i * 3 + 1] = y / l; N[i * 3 + 2] = z / l; }
  const slot = has & 1 ? u.subarray(at, (at += n)) : null, bones = has & 2 ? new Uint8Array(n * 2) : null, share = bones && new Float32Array(n); if (bones) { for (let i = 0; i < n; i++) { bones[i * 2] = u[at + i]; bones[i * 2 + 1] = u[at + n + i]; share[i] = u[at + 2 * n + i] / 64; } at += 3 * n; }
  const uv = has & 4 ? sums(2) : null; if (uv) for (let i = 0; i < n; i++) { uv[i * 2] /= 4096; uv[i * 2 + 1] /= 8192; } const I = raw(t); for (let i = 0, high = 0; i < t; i++) { I[i] = high - I[i]; if (I[i] === high) high++; }
  const o = { n, P, N, slot, bones, share, uv, I }; read.set(u, o); return o;
}
/** the light on him: smooth bands along the strokes of his drawing (ribbon.js) */
const strips = new Map(), lightOf = (b, w, q) => { const k = `${b} ${w} ${q}`; if (!strips.has(k)) strips.set(k, bands(got.strokes[b][w], meshOf(got.body[b][q]), q === 'near')); return strips.get(k); };
/** the middle of his helmet as he stands, and how big hers is against his */
const TOP = [0, 1.655, -0.05], HER = 0.94;
/** him standing, dressed: { geo, bones, share } like buildMan of afoot.js, but on 25 bones (hands: true). road = [points, corners of triangles] of the plainer one, which comes first; behind it lies the one for up close, if it is wanted. aU = where on the maps, and which side of him (0 left, 1 right) */
export function buildSuit(name, near, SLOT) {
  const L = look(name), sorts = near && set.near && got.body[L.body].near ? ['road', 'near'] : ['road'], k = L.body === 'woman' ? HER : 1; let n = 0, c = 0; const all = [];
  const laid = []; for (const q of sorts) for (const what of ['body', 'light', 'lid']) { const M = what === 'light' ? lightOf(L.body, L.draw, q) : what === 'body' ? meshOf(got.body[L.body][q]) : lidOf(L.lid, q === 'near'); if (what === 'light') laid.push([M, n, all[all.length - 1][3], c]); all.push([what, M, n, c]); n += M.n; c += M.I.length; }
  const P = new Float32Array(n * 3), N = new Float32Array(n * 3), S = new Float32Array(n), U = new Float32Array(n * 3), I = n > 65535 ? new Uint32Array(c) : new Uint16Array(c), bones = new Uint8Array(n * 2), share = new Float32Array(n);
  for (const [what, M, a, b] of all) {
    N.set(M.N, a * 3); for (let i = 0; i < M.I.length; i++) I[b + i] = M.I[i] + a;
    for (let i = 0; i < M.n; i++) { const j = a + i, x = M.P[i * 3]; for (let e = 0; e < 3; e++) P[j * 3 + e] = what === 'lid' ? M.P[i * 3 + e] * k + TOP[e] : M.P[i * 3 + e];
      S[j] = what === 'body' ? SLOT.CLOTH : what === 'light' ? (L.white ? SLOT.LENS : SLOT.LINE + 0.335) : SLOT.RIM + M.slot[i] / 50 /* which part of it: cloth.js, lid */; if (what === 'lid') U.set(M.U.subarray(i * 3, i * 3 + 3), j * 3); else { U[j * 3] = M.uv ? M.uv[i * 2] : 0.5; U[j * 3 + 1] = M.uv ? M.uv[i * 2 + 1] : 0.6; U[j * 3 + 2] = Math.min(1, Math.max(0, 0.5 + x * 60)); }
      if (M.bones) { bones[j * 2] = M.bones[i * 2]; bones[j * 2 + 1] = M.bones[i * 2 + 1]; share[j] = M.share[i]; } else bones[j * 2] = bones[j * 2 + 1] = 4; } }
  const geo = new THREE.BufferGeometry(); for (const [w, A, z] of [['position', P, 3], ['normal', N, 3], ['aS', S, 1], ['aU', U, 3]]) geo.setAttribute(w, new THREE.BufferAttribute(A, z)); geo.setIndex(new THREE.BufferAttribute(I, 1)); geo.computeBoundingSphere();
  const F = all[3]; return { bands: laid /* and which cloth lies under each: press.js */, geo, bones, share, hands: true, look: L, road: F ? [F[2], F[3]] : [n, c] };
}

// ---------------------------------------------------------------- the maps
const blank = (...v) => { const t = new THREE.DataTexture(new Uint8Array(v), 1, 1); t.needsUpdate = true; return t; }, PLAIN = blank(128, 128, 255, 128), DARK = blank(255, 255, 255, 255), held = {};
/** a picture as its points, w x h. Of a grey one only the first of four numbers counts */
export const pictureOf = (s, w, h) => greyOf(s, w, h);
/** points as a map */
export const mapOf = (o, w, h, sharp = 1) => { const t = new THREE.DataTexture(o, w, h); if (w > 1) { t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = sharp; } t.needsUpdate = true; return t; };
export async function greyOf(s, w, h) { const im = await createImageBitmap(new Blob([bytes(s)], { type: 'image/webp' })), c = typeof OffscreenCanvas === 'undefined' ? Object.assign(document.createElement('canvas'), { width: w, height: h }) : new OffscreenCanvas(w, h), g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0, w, h); im.close?.(); return g.getImageData(0, 0, w, h).data; }
async function join(list, w, h, u) { if (typeof createImageBitmap === 'undefined') return; const o = new Uint8Array(w * h * 4).fill(255); for (let c = 0; c < list.length; c++) { const d = await greyOf(list[c], w, h), low = list.least && c < 2 ? list.least : 0; for (let i = 0; i < d.length; i += 4) o[i + c] = Math.max(low, d[i]); }
  const t = new THREE.DataTexture(o, w, h); t.wrapS = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = set.half ? 1 : 4; t.needsUpdate = true; u.value = t; }
const once = (k, first, f) => { if (!held[k]) { held[k] = { value: first }; f(held[k]).catch(() => { held[k] = null; }); } return held[k]; };
/** the maps of his clothes as uniforms; they fill as the pictures are read. tSuit: relief (two ways), seams, how rough. tGlow: how far the next stroke of light is, on his right and on his left */
export const mapsOf = (L) => ({ tSuit: once(`suit ${L.body}`, PLAIN, (u) => { const m = got.maps[L.body], k = set.half ? 2 : 1; return join([m.nx, m.ny, m.seam, m.rough], 1024 / k, 2048 / k, u); }), tGlow: once(`glow ${L.body} ${L.draw}${L.white ? ' white' : ''}`, DARK, (u) => { const [r, l] = got.light[L.body][L.draw].glow; const under = (a) => Object.assign(a, { least: 47 }); /* the bands lie on his cloth: it does not have to shine under them itself */ return L.white ? join(under([r, l || r, got.graphite[L.body]]), 512, 1024, u) : join(under([r, l || r]), 256, 512, u); }) }); // white: and where it is graphite
