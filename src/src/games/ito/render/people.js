// The people of the night, on the courier's own sculpted body: each has a build, an age, their own clothes, face, hair and way of standing.
// A person is only put together the first time they are seen.
import * as THREE from 'three';
import { joinFigure, buildOf, HEAD_SIZE, ARM, figureMaterials, faceTexture, BIND_INV, LOOK } from './figure.js';
import { B, NB, UA, LA, UL, LL, HIPX, HIPY, HIPJ, SHX, SHY, SPINE, CHEST, NECK, HEAD } from './rig.js';
import { IX, NP, POSE } from './poses.js';
import COURIER from './courier.json';
import KID from './kid.json';
import YOUNG from './head-young.json';
import GROWN from './head-grown.json';
import OLD from './head-old.json';
import LONG from './hair-long.json';
import KNOT from './hair-knot.json';
import CROP from './hair-crop.json';
import COMB from './hair-comb.json';
import WAVE from './hair-wave.json';
import SWEPT from './hair-swept.json';
import WHITE from './hair-white.json';
import { shared } from './materials.js';

const dim = (h, k = [0.5, 0.46, 0.62]) => { const n = parseInt(h.slice(1), 16); return `#${[(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v, i) => Math.round(v * k[i]).toString(16).padStart(2, '0')).join('')}`; };
// skin, hair, coat, trousers, muffler; build: height and how far they stoop; then what they wear and what the years have drawn on them
// head: young, grown or old; cut: whose hair; plain: the courier's build, clothes and stance, a plain unpainted face (nothing says how old the student and the keeper are);
// the kid is a child and stays exactly as first drawn. fem: narrower shoulders, a waist; lip: painted; collar: what they wear at the neck
export const FOLK = {
  hana: { head: 'old', cut: 'swept', collar: 'cross', skin: '#e0ad8a', hair: '#98929e', coat: '#3f6b66', legs: '#3a3947', wrap: '#e0d6c4', accent: '#e8dfcf', extra: '#b0584c', k: 0.94, stoop: 0.05, fem: 1, apron: 1, face: { age: 0.8, smile: 0.9, eye: 0.86, iris: '#6d5a3a', lip: 0.45, browCol: '#6b5f68' } },
  student: { head: 'young', cut: 'long', plain: 1, skin: '#e8b892', hair: '#2b2530', coat: '#4a566e', legs: '#5d5a63', wrap: '#c9c2b4', extra: '#d9909a', k: 0.95, stoop: 0.04, face: { smile: 0.5, iris: '#5a4a44', brow: 0.75 } },
  night: { man: 1, head: 'grown', cut: 'crop', collar: 'stand', skin: '#cf9a74', hair: '#211c26', coat: '#39465c', legs: '#2f3442', wrap: '#5a6072', extra: '#d8d3c4', k: 1.04, stoop: 0, helmet: 1, tape: 1, face: { smile: 0.4, eye: 0.9, brow: 1.25, iris: '#5a3a26' } },
  gran: { fem: 1, head: 'old', cut: 'white', collar: 'shawl', skin: '#e6bc9a', hair: '#cfccd4', coat: '#75648a', legs: '#4c4456', wrap: '#8d4a5c', accent: '#544a63', k: 0.85, stoop: 0.2, round: 1, skirt: 1, face: { age: 1, smile: 1, eye: 0.72, brow: 0.7, lip: 0.25, iris: '#6a5648', browCol: '#a39ca8' } },
  kid: { skin: '#ecbd98', hair: '#2e2329', coat: '#c79a4a', legs: '#4c5a70', wrap: '#6f8d8a', extra: '#5a6a86', k: 0.72, stoop: 0, big: 1.28, cap: 1, face: { smile: 1, eye: 1.2, brow: 0.8 } },
  writer: { man: 1, head: 'grown', cut: 'wave', collar: 'roll', skin: '#e2b48e', hair: '#4b4048', coat: '#6a5a4c', legs: '#35343f', wrap: '#8a3f3a', accent: '#6a5a4c', k: 1.02, stoop: 0.03, skirt: 0.75, face: { age: 0.2, smile: 0.3, eye: 0.9, glasses: 1, beard: 1, iris: '#59683f' } },
  driver: { man: 1, head: 'grown', cut: 'comb', collar: 'shirt', skin: '#d6a680', hair: '#8b8691', coat: '#27304c', legs: '#27304c', wrap: '#e6e0d4', accent: '#8c2f3a', extra: '#27304c', k: 1.0, stoop: 0, cap: 1, face: { age: 0.55, smile: 0.7, eye: 0.84, moustache: 1, iris: '#4a5f74', browCol: '#5f5862' } },
  keeper: { head: 'young', cut: 'knot', plain: 1, skin: '#e4b48e', hair: '#2a2229', coat: '#a37a80', legs: '#454354', wrap: '#ddd3c6', accent: '#7f947c', k: 0.94, stoop: 0.03, apron: 1, face: { smile: 0.8, iris: '#6a4a2c', brow: 0.75 } },
};
const TORSO = [IX.h, IX.s, IX.c, IX.n];
const make = (o) => Float32Array.from([...o.h, ...o.s, ...o.c, ...o.n, ...o.L, ...o.R, ...o.l, ...o.r]);
const P = {
  plain: make({ h: [0.02, 0, 0.06], s: [0.03, 0, -0.04], c: [0.03, 0.05, -0.04], n: [0.03, 0.04, 0.05], L: [-0.1, 0.1, 0.13, 0, -0.35, 0, 0.4], R: [-0.62, 0.55, 0.12, 0.2, -1.65, 0, 0.6], l: [0.02, 0.18, 0.08, 0.02, -0.04, 0], r: [-0.12, -0.2, -0.07, 0.2, -0.08, 0] }),
  wait: make({ h: [0.02, 0, 0.06], s: [0.03, 0, -0.04], c: [0.03, 0.05, -0.04], n: [0.03, 0.04, 0.05], L: [-0.1, 0.1, 0.13, 0, -0.35, 0, 0.4], R: [0.04, -0.1, -0.14, 0, -0.42, 0, 0.45], l: [0.02, 0.18, 0.08, 0.02, -0.04, 0], r: [-0.12, -0.2, -0.07, 0.2, -0.08, 0] }),
  calm: make({ h: [0.0, 0.05, -0.05], s: [0.03, 0, 0.03], c: [0.03, -0.03, 0.03], n: [0.05, 0.05, -0.05], L: [-0.3, -0.42, 0.06, -0.3, -0.92, 0, 0.6], R: [-0.34, 0.42, -0.06, 0.3, -0.98, 0, 0.6], l: [-0.08, 0.1, 0.02, 0.14, -0.06, 0], r: [0.02, -0.1, -0.03, 0.02, -0.04, 0] }), // the two old women: feet close, hands folded in front
  wave: make({ h: [0.0, 0, -0.05], s: [-0.03, 0, 0.05], c: [-0.06, -0.08, 0.06], n: [-0.12, 0.05, 0.04], L: [-0.08, 0.1, 0.16, 0, -0.35, 0, 0.35], R: [-2.65, 0, -0.42, 0, -0.45, 0, 0.0], l: [0.0, 0.18, 0.09, 0.02, -0.02, 0], r: [-0.06, -0.2, -0.09, 0.1, -0.04, 0] }),
  hold: make({ h: [-0.03, 0, 0.03], s: [-0.02, 0, 0], c: [-0.02, 0, 0], n: [0.28, 0, 0.03], L: [-0.55, -0.35, 0.02, 0, -1.2, 0, 0.5], R: [-0.55, 0.35, -0.02, 0, -1.2, 0, 0.5], l: [0.0, 0.16, 0.08, 0.02, -0.02, 0], r: [-0.08, -0.16, -0.08, 0.14, -0.06, 0] }),
  sit: make({ h: [0.1, 0, 0], s: [0.14, 0, 0.02], c: [0.14, 0, 0], n: [0.05, 0, 0], L: [-0.75, -0.3, 0.06, 0, -1.15, 0, 0.5], R: [-0.85, 0.3, -0.06, 0, -1.05, 0, 0.6], l: [-1.55, 0.1, 0.1, 1.5, 0, 0], r: [-1.5, -0.12, -0.12, 1.35, 0.05, 0] }),
  cook: make({ h: [0.06, 0, 0.03], s: [0.1, 0, 0], c: [0.1, 0.05, 0], n: [0.16, 0, 0.02], L: [-0.5, -0.2, 0.1, 0, -1.2, 0, 0.6], R: [-0.75, 0.25, -0.1, 0, -1.0, 0, 0.9], l: [0, 0.14, 0.08, 0.02, -0.02, 0], r: [-0.05, -0.14, -0.08, 0.08, -0.04, 0] }),
};
const HIDE = new Set([6, 13, 14, 15]);
const HEADS = { young: YOUNG, grown: GROWN, old: OLD }, CUTS = { long: LONG, knot: KNOT, crop: CROP, comb: COMB, wave: WAVE, swept: SWEPT, white: WHITE }, shapes = {}; // the shared body, without parcel, its string and the sling, under each head

function body(o) {
  const key = `${o.head || 'kid'}${o.cut || ''}${o.fem ? 'f' : o.man ? 'm' : ''}${o.round ? 'r' : ''}${o.collar ? 'c' : ''}${o.cut && (o.cap || o.helmet || o.hat) ? 'h' : ''}`; if (shapes[key]) return shapes[key];
  const g = joinFigure(o.head ? [COURIER, HEADS[o.head], CUTS[o.cut]] : [COURIER, KID]), a = g.attributes.aA.array, I = g.index.array, out = [], p = g.attributes.position.array, n = g.attributes.normal.array, w = g.attributes.aW.array, A = a, base = p.length / 3;
  for (let k = 0; k < I.length; k += 3) { const q = a[I[k] * 4 + 3]; if (!HIDE.has(q) && a[I[k] * 4] !== B.pack && !(o.collar && q === 7)) out.push(I[k], I[k + 1], I[k + 2]); }
  if (o.collar) for (let k = 0; k < base; k++) if (a[k * 4 + 3] === 2 && p[k * 3 + 1] > 1.47) p[k * 3 + 1] = 1.47; // a straight edge at the neck of the coat
  if (o.fem) buildOf(p, a, w, base, -0.13, -0.15); else if (o.man) buildOf(p, a, w, base, 0.14, 0.03);
  if (o.round) for (let k = 0; k < base; k++) { const part = a[k * 4 + 3], y = p[k * 3 + 1]; if (part === 2 || part === 12) { const f = Math.exp(-(((y - 1.1) / 0.14) ** 2)); p[k * 3] *= 1 + 0.07 * f; p[k * 3 + 2] *= 1 + 0.16 * f; } } // softer round the middle
  if (key.endsWith('h')) for (let k = 0; k < p.length / 3; k++) if (A[k * 4 + 3] === 1 && p[k * 3 + 1] > 1.7) { // pressed flat under a hat
    const t = Math.min(1, (p[k * 3 + 1] - 1.7) / 0.03), r = Math.hypot(p[k * 3], p[k * 3 + 2] + 0.012), f = 1 + (Math.min(1, 0.092 / r) - 1) * t; p[k * 3] *= f; p[k * 3 + 2] = (p[k * 3 + 2] + 0.012) * f - 0.012; p[k * 3 + 1] = Math.min(1.782, p[k * 3 + 1]);
  }
  g.dispose(); return (shapes[key] = { p, n, a: A, w, i: out });
}
function build(o) {
  const S = body(o), Pp = [], N = [], A = [], W = [], I = S.i.slice(); let v = S.p.length / 3;
  // part: 6 accent (apron, skirt), 13 extra (hat), 1 hair; bone(x, y, z) -> [[bone, weight], ...]
  const add = (g, part, bone, f, ao = 0.9) => {
    const m = f || ((q) => q), pos = g.attributes.position, V = new THREE.Vector3(), h = new THREE.BufferGeometry(), F = new Float32Array(pos.count * 3);
    for (let k = 0; k < pos.count; k++) { V.fromBufferAttribute(pos, k); m(V); F.set([V.x, V.y, V.z], k * 3); } h.setAttribute('position', new THREE.BufferAttribute(F, 3)); h.setIndex(g.index); h.computeVertexNormals();
    for (let k = 0; k < pos.count; k++) { const x = F[k * 3], y = F[k * 3 + 1], z = F[k * 3 + 2], b = bone(x, y, z).sort((c, d) => d[1] - c[1]); while (b.length < 3) b.push([b[0][0], 0]); Pp.push(x, y, z); N.push(...[0, 1, 2].map((e) => Math.round(h.attributes.normal.array[k * 3 + e] * 127))); A.push(b[0][0], b[1][0], b[2][0], part); W.push(Math.round(b[0][1] * 255), Math.round(b[1][1] * 255), Math.round(ao * 255), 0); }
    const ix = g.index.array; for (let k = 0; k < ix.length; k++) I.push(v + ix[k]); v += pos.count; g.dispose(); h.dispose();
  };
  const lathe = (pts, n = 20, a = 0, b = Math.PI * 2) => new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)).reverse(), n, a, b), head = () => [[B.head, 1]], z0 = -0.012;
  if (o.bun && !o.head) { { const hi = o.cut ? 1 : 0; add(new THREE.SphereGeometry(0.046 + 0.005 * hi, 14, 10), 1, head, (q) => q.set(q.x * (1 + 0.12 * hi), q.y * 0.9 + 1.715 + 0.07 * hi, q.z - 0.112 + 0.032 * hi)); } }
  if (o.long) add(lathe([[0.084, 1.75], [0.099, 1.7], [0.1, 1.62], [0.098, 1.55], [0.093, 1.5 - 0.06 * o.long], [0.07, 1.47 - 0.08 * o.long], [0.066, 1.52], [0.075, 1.6]], 18, Math.PI * 0.42, Math.PI * 1.16), 1, (x, y) => { const k = Math.min(1, Math.max(0, (1.56 - y) / 0.14)) * 0.6; return [[B.head, 1 - k], [B.neck, k]]; }, (q) => q.set(q.x * 0.94, q.y + 0.006 * Math.sin(Math.atan2(q.x, q.z) * 13), q.z + z0));
  if (o.kerchief) { add(lathe([[0.001, 1.806], [0.055, 1.797], [0.093, 1.765], [0.109, 1.715], [0.108, 1.69], [0.098, 1.688]], 20), 13, head, (q) => q.set(q.x * 0.92, q.y - (q.z < 0 ? 0.03 : 0) * Math.min(1, -q.z * 12), q.z * 1.05 + z0)); add(new THREE.SphereGeometry(0.02, 8, 6), 13, head, (q) => q.set(q.x * 1.5, q.y + 1.655, q.z - 0.125)); }
  if (o.cap) { add(lathe([[0.001, 1.822], [0.07, 1.82], [0.112, 1.806], [0.119, 1.79], [0.103, 1.762], [0.104, 1.727], [0.096, 1.725]], 22), 13, head, (q) => q.set(q.x * 0.92, q.y + q.z * 0.06, q.z * 1.05 + z0)); add(lathe([[0.092, 1.735], [0.13, 1.727], [0.15, 1.717], [0.148, 1.712], [0.092, 1.728]], 12, -0.85, 1.7), 13, head, (q) => q.set(q.x * 0.84, q.y - Math.max(0, q.z - 0.09) * 0.25, q.z * 1.02 + z0), 0.75); }
  if (o.helmet) { add(lathe([[0.001, 1.835], [0.05, 1.828], [0.095, 1.795], [0.119, 1.74], [0.124, 1.692], [0.132, 1.686], [0.13, 1.68], [0.108, 1.682]], 22), 13, head, (q) => q.set(q.x * 0.93, q.y, q.z * 1.07 + z0)); }
  if (o.hat) { add(lathe([[0.001, 1.835], [0.045, 1.829], [0.087, 1.797], [0.108, 1.745], [0.111, 1.715], [0.119, 1.71], [0.121, 1.69], [0.117, 1.668], [0.102, 1.668]], 24), 13, head, (q) => q.set(q.x * 0.93, q.y, q.z * 1.06 + z0)); add(new THREE.SphereGeometry(0.03, 10, 8), 13, head, (q) => q.set(q.x, q.y + 1.848, q.z + z0)); }
  if (o.collar) {
    const ch = (x, y) => { const k = Math.min(1, Math.max(0, (y - 1.47) / 0.08)) * 0.9; return [[B.chest, 1 - k], [B.neck, k]]; }, nz = -0.018, P0 = S.p, front = (y) => { let z = 0.05; for (let k = 0; k < P0.length / 3; k++) if (S.a[k * 4 + 3] === 2 && Math.abs(P0[k * 3]) < 0.03 && Math.abs(P0[k * 3 + 1] - y) < 0.02) z = Math.max(z, P0[k * 3 + 2]); return z; };
    if (o.collar === 'stand') add(lathe([[0.072, 1.455], [0.068, 1.5], [0.066, 1.552], [0.06, 1.554], [0.058, 1.5], [0.058, 1.46]], 20, 0.16, Math.PI * 2 - 0.32), 12, ch, (q) => q.set(q.x, q.y - 0.016 * Math.max(0, q.z / 0.07), q.z * 1.02 + nz));
    if (o.collar === 'roll') add(lathe([[0.07, 1.45], [0.06, 1.485], [0.0555, 1.54], [0.0615, 1.552], [0.067, 1.535], [0.0675, 1.51], [0.061, 1.503]], 22), 7, ch, (q) => q.set(q.x, q.y - 0.012 * Math.max(0, q.z / 0.07), q.z * 1.02 + nz));
    if (o.collar === 'shirt') { // two white wings and a tie down the front of the coat
      add(lathe([[0.05, 1.46], [0.051, 1.53], [0.056, 1.536], [0.074, 1.49], [0.08, 1.472]], 20, 0.13, Math.PI * 2 - 0.26), 7, ch, (q) => { const f = Math.max(0, q.z / 0.07); q.set(q.x, q.y - 0.014 * f - (q.y < 1.48 ? 0.022 * f * f : 0), q.z * 1.04 + nz); });
      const zs = Array.from({ length: 9 }, (_, i) => front(1.27 + i * 0.024)); add(new THREE.BoxGeometry(1, 1, 0.006, 1, 8), 6, () => [[B.chest, 1]], (q) => { const t = q.y + 0.5, w = t > 0.95 ? 0.015 : t < 0.06 ? 0.004 : 0.032 - 0.018 * t; q.set(q.x * w, 1.275 + t * 0.215, zs[Math.round(t * 8)] + 0.006 + q.z); }); }
    if (o.collar === 'cross') { const zs = Array.from({ length: 12 }, (_, i) => front(1.35 + i * 0.012)); add(lathe([[0.088, 1.462], [0.07, 1.515], [0.06, 1.532], [0.054, 1.528], [0.056, 1.48]], 30), 7, ch, (q) => { // one side laid over the other, down to a point on the chest
      const f = Math.max(0, q.z / 0.07), d = Math.min(1, f) ** 3, y = q.y - 0.1 * d, z = q.z * 1.02 + nz; q.set(q.x * (1 - 0.35 * d), y, d > 0.15 ? Math.max(z, zs[Math.max(0, Math.min(11, Math.round((y - 1.35) / 0.012)))] * d + z * (1 - d) + 0.006) : z); }); }
    if (o.collar === 'shawl') { // laid round the shoulders and down to a point in front, with a darker hem
      const drape = (q) => { const r = Math.hypot(q.x, q.z), f = Math.max(0, q.z / r), low = Math.min(1, Math.max(0, (r - 0.075) / 0.12)), fold = Math.sin(Math.atan2(q.x, q.z) * 7) * low; q.set(q.x * (1.12 + 0.006 * fold), q.y - (0.15 * f * f * f + 0.03) * low, q.z * (1 - 0.36 * low) * (1 + 0.012 * fold) + nz * (1 - low) + 0.012 * low); }, sk = (x, y) => (y > 1.47 ? ch(x, y) : [[B.chest, 1]]);
      add(lathe([[0.054, 1.534], [0.066, 1.522], [0.092, 1.502], [0.14, 1.482], [0.178, 1.452], [0.198, 1.41], [0.206, 1.365]], 44, Math.PI), 7, sk, drape); add(lathe([[0.206, 1.366], [0.2095, 1.35], [0.2095, 1.338], [0.2, 1.336]], 44, Math.PI), 6, sk, drape); }
    else add(lathe([[0.112, 1.452], [0.1, 1.474], [0.086, 1.48], [0.07, 1.47], [0.066, 1.455]], 26, Math.PI), 2, ch, (q) => q.set(q.x, q.y + 0.004 - 0.012 * Math.max(0, q.z / 0.1), q.z * 0.9 + nz + 0.002)); // the coat closes round the neck
  }
  if (o.apron) add(lathe([[0.146, 1.27], [0.158, 1.16], [0.156, 1.06], [0.163, 0.95], [0.178, 0.8], [0.186, 0.62], [0.18, 0.62], [0.15, 0.95]], 16, -1.15, 2.3), 6, (x, y) => (y > 1.1 ? [[B.chest, 0.6], [B.spine, 0.4]] : y > 0.97 ? [[B.spine, 0.5], [B.hips, 0.5]] : [[B.hips, 0.7], [x > 0 ? B.ulL : B.ulR, 0.3]]), (q) => { const k = q.y > 1.12 ? 0.72 : 1; q.set(q.x * 1.02 * k, q.y, q.z * 0.86 + 0.004); });
  if (o.skirt) { const L = 0.98 - 0.56 * o.skirt; add(lathe([[0.158, 1.02], [0.172, 0.93], [0.182, 0.8 * 0.5 + (L + 0.06) * 0.5], [0.2, L + 0.03], [0.198, L], [0.18, L + 0.01], [0.15, 0.95]], 22), 6, (x, y) => { const k = Math.min(1, Math.max(0, (0.93 - y) / 0.4)) * 0.85, r = Math.min(1, Math.max(0, 0.5 + x / 0.16)); return [[B.hips, 1 - k], [B.ulL, k * r], [B.ulR, k * (1 - r)]]; }, (q) => { const a = Math.atan2(q.x, q.z), k = 1 + 0.035 * Math.sin(a * 9) * Math.min(1, Math.max(0, (0.95 - q.y) * 3)); q.set(q.x * k, q.y, q.z * 0.8 * k); }); }
  const g = new THREE.BufferGeometry(), cat = (T, a, b) => { const r = new T(a.length + b.length); r.set(a); r.set(b, a.length); return r; };
  g.setAttribute('position', new THREE.BufferAttribute(cat(Float32Array, S.p, Pp), 3)); g.setAttribute('normal', new THREE.BufferAttribute(cat(Int8Array, S.n, N), 3, true)); g.setAttribute('aA', new THREE.BufferAttribute(cat(Uint8Array, S.a, A), 4)); g.setAttribute('aW', new THREE.BufferAttribute(cat(Uint8Array, S.w, W), 4, true)); g.setIndex(I); return g;
}

const SIZE = 1.3;
export function createPerson(scene, key, over = {}) {
  const o = { ...FOLK[key], ...over }, node = new THREE.Object3D(), cur = Float32Array.from(o.fem ? P.calm : o.man ? P.wait : P.plain), eul = new THREE.Euler(), q = new THREE.Quaternion(), one = new THREE.Vector3(1, 1, 1), v = new THREE.Vector3(), up = new THREE.Vector3(), m = new THREE.Matrix4(), base = new THREE.Matrix4(), scl = new THREE.Vector3();
  let mesh = null, geo = null, mats = null, face = null, hatOn = !!o.hat; const seed = key.length * 1.7 + key.charCodeAt(0) * 0.31;
  const bones = Array.from({ length: NB }, () => new THREE.Matrix4()), skin = Array.from({ length: NB }, () => new THREE.Matrix4());
  const mk = (out, par, x, y, z, rx, ry, rz) => { q.setFromEuler(eul.set(rx, ry, rz, 'YXZ')); m.compose(v.set(x, y, z), q, one); out.multiplyMatrices(par, m); };
  const api = {
    node, position: node.position, rotation: node.rotation, visible: false, wave: 0, hold: 0, sit: false, cook: false, k: o.k, scaleBy: 1,
    wearHat(on) { if (on === hatOn) return; hatOn = on; o.hat = on ? 1 : 0; if (mesh) { geo.dispose(); geo = build(o); mesh.geometry = geo; } },
    update(t, dt) {
      if (!api.visible) { if (mesh) mesh.visible = false; return; }
      if (!mesh) {
        const lit = LOOK.lit.slice(), set = (i, c) => { lit[i] = c; }; set(0, o.skin); set(1, o.hair); for (const i of [2, 9, 10]) set(i, o.coat); for (const i of [3, 11]) set(i, o.legs); set(4, '#3a3336'); set(5, '#5a5256'); set(7, o.wrap); set(8, o.skin); set(12, dim(o.coat, [0.8, 0.8, 0.85])); set(6, o.accent || o.coat); set(13, o.extra || o.coat);
        const shade = lit.map((c, i) => (i === 0 || i === 8 ? dim(c, [0.72, 0.58, 0.64]) : dim(c)));
        face = faceTexture({ ...o.face, fine: !o.big }, 256); mats = figureMaterials({ value: skin }, { lit, shade }, face, !o.big); mats.uniforms.uTape.value = o.tape ? 1 : 0; mats.uniforms.uFace.value.set(shared.uSun.value.x * 0.3, 0, shared.uSun.value.z * 0.3); geo = build(o); mesh = new THREE.Mesh(geo, mats.body); mesh.frustumCulled = false; mesh.matrixAutoUpdate = false; scene.add(mesh);
      }
      mesh.visible = true; const U = mats.uniforms, w = api.wave, h = api.hold, tgt = api.sit ? P.sit : api.cook ? P.cook : o.fem ? P.calm : o.man ? P.wait : P.plain, kk = 1 - Math.exp(-(dt || 0.016) * 7), breath = Math.sin(t * 1.5 + seed);
      for (let i = 0; i < NP; i++) { let a = tgt[i]; const upper = i >= 3 && i < 26; if (upper || !api.sit) { if (w > 0.01 && (!api.cook || i >= IX.R || i < 12)) a += (P.wave[i] - a) * w; if (h > 0.01 && upper) a += (P.hold[i] - a) * h; } cur[i] += (a - cur[i]) * kk; }
      const c = Float32Array.from(cur), st = o.stoop; c[IX.s] += st * 0.7; c[IX.c] += st * 0.6 + breath * 0.014; c[IX.n] += -st * 0.95 + Math.sin(t * 0.7 + seed) * 0.03; c[IX.n + 1] += Math.sin(t * 0.43 + seed * 2) * 0.12 * (1 - h); if (w > 0.05) { c[IX.R + 2] += Math.sin(t * 6.2 + seed) * 0.26 * w; c[IX.R + 4] -= (0.2 + 0.2 * Math.sin(t * 6.2 + seed - 0.7)) * w; c[IX.s + 2] += Math.sin(t * 6.2 + seed) * 0.02 * w; } if (api.cook) c[IX.R + 1] += Math.sin(t * 2.6) * 0.22 * (1 - w);
      const al = o.head && !o.plain ? ARM : 1, s = SIZE * o.k * api.scaleBy, drop = api.sit ? 0.82 / s - 0.02 : (HIPY - 0.014) - st * 0.02; base.compose(v.set(node.position.x, node.position.y + drop * s, node.position.z), q.setFromEuler(eul.set(0, node.rotation.y, 0)), scl.setScalar(s));
      mk(bones[B.hips], base, 0, 0, 0, c[0], c[1], c[2]); mk(bones[B.spine], bones[B.hips], 0, SPINE - HIPY, 0, c[3], c[4], c[5]); mk(bones[B.chest], bones[B.spine], 0, CHEST - SPINE, 0, c[6], c[7], c[8]); mk(bones[B.neck], bones[B.chest], 0, NECK - CHEST, -0.015, c[9] * 0.45, c[10] * 0.4, c[11] * 0.4); mk(bones[B.head], bones[B.neck], 0, HEAD - NECK, 0.01, c[9] * 0.55, c[10] * 0.6, c[11] * 0.6); bones[B.head].scale(up.setScalar(o.big || (o.plain ? 1 : HEAD_SIZE)));
      for (const [i, sd, a, l, ha, fi] of [[IX.L, 1, B.uaL, B.laL, B.haL, B.fiL], [IX.R, -1, B.uaR, B.laR, B.haR, B.fiR]]) { const r = Math.min(1, Math.max(0, (-c[i] - 1.1) / 1.6)); mk(bones[a], bones[B.chest], sd * ((SHX - 0.012) * (o.fem ? 0.86 : o.man ? 1.13 : 1) - r * 0.02), SHY - CHEST - 0.02 + r * 0.075, -0.01, c[i], c[i + 1] + c[i + 3], c[i + 2]); mk(bones[l], bones[a], 0, -UA * al, 0, c[i + 4], 0, 0); mk(bones[ha], bones[l], 0, -LA * al, 0, c[i + 5], 0, 0); mk(bones[fi], bones[ha], 0, -0.086, 0, 0, 0, -sd * c[i + 6]); }
      for (const [i, sd, a, l, f, to] of [[IX.l, 1, B.ulL, B.llL, B.ftL, B.toL], [IX.r, -1, B.ulR, B.llR, B.ftR, B.toR]]) { mk(bones[a], bones[B.hips], sd * HIPX, HIPJ - HIPY, 0, c[i], c[i + 1], c[i + 2]); mk(bones[l], bones[a], 0, -UL, 0, c[i + 3], 0, 0); mk(bones[f], bones[l], 0, -LL, 0, c[i + 4], 0, 0); mk(bones[to], bones[f], 0, -0.05, 0.098, c[i + 5], 0, 0); }
      bones[B.pack].copy(bones[B.chest]); for (let k = 0; k < NB; k++) skin[k].multiplyMatrices(bones[k], BIND_INV[k]); if (al !== 1) for (const k of [B.uaL, B.laL, B.uaR, B.laR]) skin[k].multiplyMatrices(m.copy(bones[k]).scale(up.set(1, al, 1)), BIND_INV[k]);
      U.uHang.value.set(1 - Math.min(1, Math.max(0, -c[IX.L])), 1 - Math.min(1, Math.max(0, -c[IX.R]))); if (al !== 1) U.uHang.value.multiplyScalar(1.6); U.uT.value = t; U.uBlink.value = (t + seed) % 4.1 < 0.14 ? 1 : 0; U.uFlow.value.set(0.02 * Math.sin(t + seed), 0, 0.015); void TORSO;
    },
    // where the two hands are, for whatever they are given
    hands(out) { return out.setFromMatrixPosition(bones[B.haL]).add(v.setFromMatrixPosition(bones[B.haR])).multiplyScalar(0.5); },
    dispose() { if (mesh) { scene.remove(mesh); geo.dispose(); mats.body.dispose(); mats.cloth.dispose(); face.dispose(); } },
  };
  return api;
}
