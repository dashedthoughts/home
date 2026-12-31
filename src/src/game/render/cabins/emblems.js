// The marks in the middle of the steering wheels, one for every make of this game. They are this game's own: seven of a kind, each on a ground with its own outline.
// All are built the same way: a thin polished rim, a ground of enamel, and on it shapes cut like stones, one side of every edge light and the other in shade,
// so that they can be read when they are no bigger than a finger nail. Drawn in millimetres, y up, straight towards the driver.
//   emblem(w, 'vanta', M)  lays one on a hub: M = the middle of the skin it lies on. ENAMEL = its colours, cockpit.js paints with them
import { THREE, S, on, fillet, inset, disc, lin } from './kit.js';

const { RIM, GROUND, LIGHT, SHADE, HUE, DEEP } = S, { cos, sin, PI } = Math;
/** a colour, how much light it gives back (more than 1: polished, and it sits low in a dark car), shine, roughness */
const lit = (colour, k = 1, shine = 0.9, rough = 0.24) => [new THREE.Color(colour).multiplyScalar(k), shine, rough, 0], glaze = (colour, k = 1) => lit(colour, k, 0.7, 0.12);
export const ENAMEL = {
  wedge: { [RIM]: lit('#dfe5ec', 1.6), [GROUND]: glaze('#08090c'), [LIGHT]: lit('#f3f5f7', 3), [SHADE]: lit('#a7b1c0', 2.3), [HUE]: ['#ff8a2a', 0.6, 0.2, 0, 0.6], [DEEP]: lit('#75829a', 2) },
  vespera: { [RIM]: lit('#f0c878', 1.7), [GROUND]: glaze('#b01222', 2.2), [LIGHT]: lit('#ffe070', 2.8), [SHADE]: lit('#c98c1c', 2), [HUE]: lit('#f6be3c', 2.4), [DEEP]: glaze('#4a0710', 1.2) },
  tenrai: { [RIM]: lit('#f2c247', 1.7), [GROUND]: glaze('#0a0a0d'), [LIGHT]: lit('#ffd65c', 2.3), [SHADE]: lit('#cf8a14', 1.7), [HUE]: lit('#e0a225', 1.8), [DEEP]: glaze('#0a0a0d') },
  ryusei: { [RIM]: lit('#dde3ec', 1.6), [GROUND]: glaze('#10162b'), [LIGHT]: lit('#f7f9ff', 2.2), [SHADE]: lit('#a3aec6', 1.7), [HUE]: lit('#ff7a14', 3), [DEEP]: lit('#d64a08', 2.2) },
  skadi: { [RIM]: lit('#c3d3e2', 1.5), [GROUND]: glaze('#0b1420'), [LIGHT]: lit('#d9f1ff', 1.8), [SHADE]: lit('#7ea6ca', 1.5), [HUE]: ['#8fe4ff', 0.4, 0.2, 0, 0.9], [DEEP]: lit('#4b7194', 1.5) },
  sturm: { [RIM]: lit('#d9dee6', 1.5), [GROUND]: glaze('#0c1013'), [LIGHT]: lit('#f4f7fa', 2.3), [SHADE]: lit('#8794a3', 1.5), [HUE]: lit('#c4f020', 2.2), [DEEP]: lit('#6f9410', 1.6) },
  colosse: { [RIM]: lit('#e6d8c0', 1.5), [GROUND]: glaze('#0a1830', 1.3), [LIGHT]: lit('#fff4e0', 2.4), [SHADE]: lit('#b59a78', 1.7), [HUE]: lit('#4aa3ff', 2.2), [DEEP]: lit('#1f5fae', 1.7) },
  aliseo: { [RIM]: lit('#dfe7ea', 1.3), [GROUND]: lit('#04344c', 1.3, 0.08, 0.6), [LIGHT]: lit('#f7fafc', 2), [SHADE]: lit('#4f7480', 1), [HUE]: lit('#2ff0e2', 1.7), [DEEP]: lit('#0f9d9c', 1.5) },
};

const mir = (o) => o.map(([x, ...q]) => [-x, ...q]).reverse(), turned = (o, a) => o.map(([x, y, ...q]) => [x * cos(a) - y * sin(a), x * sin(a) + y * cos(a), ...q]);

/** the drawing board: M is the skin, everything on it is in millimetres. h = how high over the skin */
function board(w, M) {
  const v = new THREE.Vector3(), at = (p) => v.set(p[0] / 1000, p[1] / 1000, p[2] / 1000).applyMatrix4(M).toArray(), N = new THREE.Vector3(), B = new THREE.Vector3();
  const flat = (p, slot) => { N.set(0, 0, 0); p.forEach((a, i) => { const b = p[(i + 1) % p.length]; N.add(B.set((a[1] - b[1]) * (a[2] + b[2]), (a[2] - b[2]) * (a[0] + b[0]), (a[0] - b[0]) * (a[1] + b[1]))); }); const n = N.normalize().transformDirection(M).toArray(), st = w.c; for (const a of p) w.put(at(a), n, slot, [0, 0, 0]);
    for (const t of THREE.ShapeUtils.triangulateShape(p.map((a) => new THREE.Vector2(a[0], a[1])), [])) w.i.push(st + t[0], st + t[1], st + t[2]); };
  return {
    /** the ground: a rim that swells up out of the skin and falls to the enamel. foot = how far it reaches down, a little wider there, so that it ends in the skin */
    ground(o, { t = 1.3, h = 2.1, sunk = 0.7, foot = 1.2 } = {}) { const ring = (d, z) => inset(o, d).map((p) => at([...p, z])); w.loft([ring(-1, -foot), ring(t * 0.15, h * 0.8), ring(t * 0.55, h), ring(t, h - sunk)], RIM, { loop: true, hard: 30 }); const e = inset(o, t).map((p) => [...p, h - sunk]), st = w.c, n = new THREE.Vector3(0, 0, 1).transformDirection(M).toArray(); for (const p of e) w.put(at(p), n, GROUND, [0, 0, 0]);
      for (const q of THREE.ShapeUtils.triangulateShape(e.map((p) => new THREE.Vector2(p[0], p[1])), [])) w.i.push(st + q[0], st + q[1], st + q[2]); return h - sunk; },
    /** cut faces: [slot, [x, y, height]...]. Where a face has no neighbour it drops straight to the ground at z, unless it lies almost on it */
    cut(z, faces) { const seen = new Map(), key = (a) => `${a[0].toFixed(2)},${a[1].toFixed(2)}`; for (const [slot, ...p] of faces) { flat(p.map((a) => [a[0], a[1], z + a[2]]), slot); p.forEach((a, i) => { const b = p[(i + 1) % p.length], k = [key(a), key(b)].sort().join(); seen.set(k, seen.has(k) ? null : [a, b, slot]); }); }
      for (const e of seen.values()) if (e && e[0][2] + e[1][2] > 0.3) { const [a, b, slot] = e, st = w.c, n = new THREE.Vector3(b[1] - a[1], a[0] - b[0], 0.0001).normalize().transformDirection(M).toArray(); const u = b[1] - a[1], v = a[0] - b[0], k = 0.22 / (Math.hypot(u, v) || 1); for (const q of [[a[0] + u * k, a[1] + v * k, z - 0.05], [b[0] + u * k, b[1] + v * k, z - 0.05], [b[0], b[1], z + b[2]], [a[0], a[1], z + a[2]]]) w.put(at(q), n, slot, [0, 0, 0]); w.i.push(st, st + 1, st + 2, st, st + 2, st + 3); } },
  };
}
/** a star of n points round x, y: every point has a light and a dark side. r = [length of each point...], deep = how deep it is cut, bend = how far the points are swept round */
const star = (x, y, r, deep, h, a = LIGHT, b = SHADE, bend = 0, e = 0.12) => { const n = r.length, P = (q, l, z) => [x + cos(q) * l, y + sin(q) * l, z], f = []; for (let i = 0; i < n; i++) { const q = PI / 2 - (i * PI * 2) / n, s = PI / n, tip = P(q - bend, r[i], e), mid = [x, y, h]; f.push([a, mid, tip, P(q + s, deep, e)], [b, mid, P(q - s, deep, e), tip]); } return f; };
/** a blade with a ridge down its middle: line = [x, y, half its width]... from one end to the other. a = the side to the left of the way */
const blade = (line, h, a, b, e = 0.12) => { const f = [], n = line.length, S3 = line.map(([x, y, t], i) => { const p = line[Math.max(0, i - 1)], q = line[Math.min(n - 1, i + 1)], l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, u = (-(q[1] - p[1]) / l) * t, k = ((q[0] - p[0]) / l) * t; return [[x + u, y + k, e], [x, y, t < 0.05 ? e : e + (h - e) * Math.min(1, t / 1.2)], [x - u, y - k, e]]; });
  for (let i = 0; i < n - 1; i++) { const A = S3[i], B = S3[i + 1], side = (S, k, j) => (line[k][2] < 0.05 ? [] : [S[j]]); f.push([a, A[1], B[1], ...side(B, i + 1, 0), ...side(A, i, 0)], [b, A[1], ...side(A, i, 2), ...side(B, i + 1, 2), B[1]]); } return f; };
/** a smooth way through points, n steps */
const way = (p, n) => { const c = new THREE.CatmullRomCurve3(p.map((q) => new THREE.Vector3(...q)), false, 'centripetal'); return c.getPoints(n).map((q) => [q.x, q.y, Math.max(0, q.z)]); };

const DRAW = {
  /** VANTA GT: a raven's head looking left, cut like a stone, a heavy straight beak and a shaggy throat, in a slim lozenge */
  vanta(b) { const z = b.ground(fillet([[-31, 0, 2.5], [0, -18.5, 6], [31, 0, 2.5], [0, 18.5, 6]], 0, 3), { t: 1.2, foot: 1.6 }), l = 0.5;
    const tip = [-20.6, -3.4, l], beak = [-13.4, 0.2, 1.9], brow = [-5, 2.3, 2.6], crown = [1.6, 2.8, 2.7], nape = [9, 0.8, 2.5], jaw = [-2.4, -1.6, 1.2], cheek = [3, -3.8, 1.9], front = [-6.6, 4.7, l], top = [4.4, 8.4, l], back = [21.4, 1, l], chin = [-5.4, -6, l], g1 = [-0.6, -7.6, 0.7], g2 = [5, -7.6, 0.7], g3 = [10.4, -5.8, 0.7];
    b.cut(z, [[LIGHT, tip, beak, brow, front, [-12.6, 3.3, l], [-17.6, 0.9, l]], [DEEP, tip, [-17.4, -2.4, l], [-8, -2, 0.8], jaw, brow, beak], [LIGHT, brow, crown, top, [-1.4, 7.4, l], front], [SHADE, crown, nape, back, [16, 5, l], [10.6, 7.9, l], top], [SHADE, jaw, cheek, nape, crown, brow],
      [LIGHT, jaw, chin, [-4.4, -10.2, l], g1, cheek], [DEEP, cheek, g1, [1.6, -13.6, l], g2], [SHADE, cheek, g2, [9, -11.2, l], g3, nape], [DEEP, nape, g3, [16.6, -6.4, l], [14.6, -2.8, l], back]]);
    b.cut(z, [[SHADE, [-16.2, -3.5, l], [-12, -5.4, l], [-6.4, -6, l], [-3.6, -2.7, 1.1], [-8, -3, 0.9]]]);
    const eye = (slot, r, h) => [slot, ...disc(r, 7).map(([u, v]) => [u - 0.8, v + 4, h - v * 0.35])]; b.cut(z + 1.6, [eye(GROUND, 1.5, 0.75)]); b.cut(z + 1.7, [eye(HUE, 0.95, 0.8)]); },
  /** VESPERA 12: the evening star over the line of the sea, its long foot on the water, and two strokes of its light */
  vespera(b) { const z = b.ground(disc(21, 32), { t: 1.2 }), y = -7, R = 20, x = Math.sqrt(R * R - y * y), a = Math.atan2(y, x);
    b.cut(z, [[DEEP, ...lin(PI - a, PI * 2 + a, 12).map((q) => [cos(q) * R, sin(q) * R, 0.1])]]); const line = (q, l, t) => [HUE, [-l, q, 0.14], [0, q - t, 0.14], [l, q, 0.14], [0, q + t, 0.14]]; b.cut(z, [[HUE, [-x, y - 0.55, 0.14], [x, y - 0.55, 0.14], [x, y + 0.55, 0.14], [-x, y + 0.55, 0.14]], line(-11.1, 10.5, 1.3), line(-15.2, 6, 1.15)]);
    b.cut(z + 0.1, star(0, 7, [11, 11.4, 13.4, 11.4], 3.4, 2.3)); },
  /** TENRAI HX: three bolts, bent like commas, that chase each other round a drum */
  tenrai(b) { const z = b.ground(fillet(lin(0, 5, 6).map((i) => [cos((i * PI) / 3 + PI / 6) * 28, sin((i * PI) / 3 + PI / 6) * 28]), 9, 4), { t: 1.5 }), P = (g, r, t) => [cos((g * PI) / 180) * r * 1.13, sin((g * PI) / 180) * r * 1.13, t];
    for (let k = 0; k < 3; k++) { const go = (p, n) => way(p.map(([g, r, t]) => P(g + k * 120 + 28, r, t)), n); // a round head that runs out to a point, and before it ends the bolt jumps outward and goes on
      b.cut(z, blade(go([[-48, 7.6, 0], [-30, 8.4, 2.4], [-12, 8.9, 4], [4, 9.4, 4.1], [22, 10.3, 3.2], [40, 11.6, 1.8], [60, 13.2, 0]], 11), 2, SHADE, LIGHT)); b.cut(z + 0.1, blade(go([[8, 15.6, 0], [28, 15.2, 2.2], [56, 16.3, 1.8], [98, 19.3, 0]], 6), 1.6, SHADE, LIGHT)); }
    b.cut(z, star(0, 0, [2.9, 2.9, 2.9], 2.9, 1.2, LIGHT, SHADE)); },
  /** RYUSEI TT: a splinter of a star that falls, and three straight trails behind it, on a leaning plate with its corners cut */
  ryusei(b) { const z = b.ground(fillet([[-20, -17, 3], [31, -17, 9], [20, 17, 3], [-31, 17, 9]], 0, 1), { t: 1.2, foot: 1.8 }), x = 9.5, y = -4, g = -0.5, at = (s, o, t) => [x - cos(g) * s - sin(g) * o, y - sin(g) * s + cos(g) * o, t], trail = (o, from, to, t, ...c) => b.cut(z, blade([at(from - 2, o * 0.9, 0), at(from + 4, o, t), at(to, o * 1.1, 0)], 1.9, ...c));
    trail(5.4, 1, 23, 1.9, SHADE, LIGHT); trail(0, 4, 33, 2.3, SHADE, LIGHT); trail(-5.6, 2, 27, 2, DEEP, HUE);
    b.cut(z + 0.5, star(0, 0, [13.5, 9.6, 8.4, 8.4, 9.6], 4, 3.2).map(([s, ...p]) => [s, ...turned(p, g - PI / 2).map(([u, v, h]) => [u + x, v + y, h])])); },
  /** SKADI V8: a wolf looks at you, cut from ice, its eyes alight */
  skadi(b) { const half = [[0, -23.5, 2], [15.5, -9.5, 5], [19.5, 7, 3], [12.5, 23.5, 1.6], [4, 14.5, 2]], z = b.ground(fillet([...half, ...mir(half.slice(1))], 0, 2), { t: 1.2, foot: 1.6 }), l = 0.5;
    const ear = [[0, 6.6, 1.3], [3.4, 2.2, 1.9], [11.8, 5, l], [13.6, 8.4, l], [11.6, 18.8, l], [5.8, 11.2, 1], [0, 9, l]], root = [2.5, 0.6, 1.2], side = [4.3, -6, 1.8], lip = [3.4, -8.9, 1.7], low = [1.5, -11.3, 1], under = [0, -12.2, 1.1], fur = [8, -9.2, 0.6];
    const nose = [[0, 5.4, 1.9], [0, -7.7, 3], lip, side, root], tip = [[0, -7.7, 3], under, low, lip], cheek = [root, side, fur, [12.4, -8.6, l], [11.4, -4.9, l], [14.6, -2.9, l], [13.2, 1.6, l], [7, -2.9, 1.2], [3.6, -1.5, 1.2]], chin = [side, lip, low, under, [0, -17, l], [3.8, -14.4, l], [8, -13.6, l], fur], eye = [[3.6, 0.7, 0.3], [6.8, -1.7, 0.3], [11.8, 3.1, 0.3]];
    b.cut(z, [[LIGHT, ...mir(ear)], [SHADE, ...ear], [LIGHT, ...mir(nose)], [SHADE, ...nose], [GROUND, ...mir(tip)], [GROUND, ...tip], [RIM, ...mir(cheek)], [DEEP, ...cheek], [SHADE, ...mir(chin)], [DEEP, ...chin]]); b.cut(z, [[HUE, ...eye], [HUE, ...mir(eye)]]); },
  /** STURM V8: the flag that is hoisted before a storm, torn at its mast side, and on it three gusts, broad at the head and drawn out to points. The one in the middle is alight */
  sturm(b) { const z = b.ground(fillet([[-26, -17.5, 2.5], [4, -14.5, 9], [33, 1.5, 2.5], [6, 15.5, 9], [-26, 17.5, 2.5], [-20.5, 0, 4]], 0, 3), { t: 1.3, foot: 2.6 }), gust = (p, h, c, d) => b.cut(z, blade(way(p, 9), h, c, d));
    gust([[-21.5, 9.6, 0], [-14, 11.8, 2.1], [-4, 10.6, 2.6], [6, 8.8, 2.2], [15, 8.2, 1.2], [21.5, 6.6, 0]], 2.2, LIGHT, SHADE); gust([[-16.6, -0.6, 0], [-9, 2.2, 2.3], [2, 1, 2.9], [12, -0.2, 2.3], [21, 1.4, 1.2], [29, 1.6, 0]], 2.7, HUE, DEEP); gust([[-21.5, -11.6, 0], [-14, -8.6, 2.1], [-4, -9, 2.6], [6, -8.8, 2.2], [14, -6.6, 1.2], [20.5, -4.6, 0]], 2.2, LIGHT, SHADE); },
  /** COLOSSE W16: the giant that stands astride the way into a harbour, a crown of light over its head and one long wave between its feet */
  colosse(b) { const z = b.ground(fillet([[-19, -18.5, 3], [19, -18.5, 3], [27, 3, 5], [0, 22, 7], [-27, 3, 5]], 0, 3), { t: 1.3, foot: 2.6 });
    for (const s of [-1, 1]) b.cut(z, blade([[0, 6.4, 0], [s * 3.6, 1.6, 2.1], [s * 8, -6.4, 2.7], [s * 12.4, -14.2, 2.3], [s * 13.8, -16.4, 0]], 2.4, s < 0 ? SHADE : LIGHT, s < 0 ? LIGHT : SHADE));
    b.cut(z, star(0, 11.2, [7, 3.6, 5.6, 3.2, 3.2, 3.2, 5.6, 3.6], 1.9, 2.2)); b.cut(z, blade(way([[-7.4, -14.4, 0], [-3.6, -12.4, 1.1], [0.4, -13.6, 1.5], [4, -13, 1.1], [7.6, -11.2, 0]], 8), 1.6, HUE, DEEP)); },
  /** ALISEO V6: a wind rose with swept points that seems to spin, and two streaks of wind that run round it and out into the tip of a drop */
  aliseo(b) { const g = 0.87, R = 21, a = lin(1.72, 6.3, 21).map((q) => [cos(q) * R, sin(q) * R]), z = b.ground([...a, [21.6, 9], [22.4, 18], [23.4, 25.6], [22.6, 26.6], [15.4, 23.2], [6, 21.2]], { t: 1.3, foot: 3 }), x = -2.6, y = 1.8;
    b.cut(z, star(x, y, [13.4, 9.4, 13.4, 9.4, 13.4, 9.4, 13.4, 9.4], 4.4, 2.6, LIGHT, SHADE, 0.17));
    b.cut(z, blade(way([[-16.4, -7.4, 0], [-10.6, -13, 1.1], [0, -16.5, 1.6], [10, -13.2, 1.6], [16, -5.4, 1.5], [17.5, 4, 1.3], [17.9, 13, 0.9], [20.6, 22.6, 0]], 14), 1.5, HUE, DEEP)); b.cut(z, blade(way([[10.8, -7.4, 0], [13.4, 0, 0.75], [13.6, 9, 0.75], [15.8, 19, 0]], 6), 1.1, HUE, DEEP)); },
};
/** lays the mark of a make on a hub. size = 1 as drawn */
export function emblem(w, name, M, size = 1) { const st = w.c; DRAW[name](board(w, on(M).scale(new THREE.Vector3(size, size, size)))); w.keep = (w.keep || []).concat([[st, w.c]]); return w; }
