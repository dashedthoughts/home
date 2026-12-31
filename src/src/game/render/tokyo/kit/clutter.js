// Street furniture. Hand makeClutter a list and it comes back as three draw calls for the lot (one more per extra neighbourhood):
// solid things merged into one mesh, everything thin or soft (cables, fairy lights, halos, light on the ground) in a second,
// steam in a third. Lamps, signals and flashers run themselves on the shared clock (U.uTime).
//
//   const c = makeClutter({ quality: 'high', items: [
//     { kind: 'vending', x, z, h, style: 0..3 }, { kind: 'pole', id: 'a', x, z, h }, { kind: 'pole', id: 'b', x, z, h },
//     { kind: 'cables', from: 'a', to: 'b', drops: [[x, y, z], ...] }, { kind: 'tree', x, z, lights: '#ffd9a0' } ] });
//   scene.add(c.group); c.update(t, dt);            c.setSignal('red' | 'amber' | 'green' | 'auto');
//
// h = rotation about y, 0 faces +z (heading() turns a track heading into one). Every item takes s (scale) and y.
// kinds: vending bin bags crates foam signal lamp lampTown pole cables wire ac acs pipes cone cones barrier planter rail cover steam
//        tree lantern lanterns flag stand meter. Options are written beside each one below.
import * as THREE from 'three';
import { Prop, LIFE, STREET, SIGNAL, SIG, signal, propMaterial, dice, rgb, count } from './life-lib.js';
import { sheet } from './clutter-art.js';
import { finish } from '../../batch.js';

/** the rotation that faces the way a track heading points (0 = -z, clockwise) */
export const heading = (h) => Math.PI - h;
const TAU = Math.PI * 2, mixv = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const V = new THREE.Vector3(), W = new THREE.Vector3();

class Kit {
  constructor(q) { this.art = sheet(); this.uv = this.art.uv; this.b = new Prop(this.art.white); this.q = q; this.hi = q === 'high'; this.lo = q === 'low'; this.r = dice(1); this.f = { p: [], t: [], s: [], k: [], i: [], n: 0 }; this.puffs = []; }
  seg(n) { return Math.max(4, Math.round(n * (this.hi ? 1 : this.lo ? 0.5 : 0.72))); }
  world(x, y, z) { return V.set(x, y, z).applyMatrix4(this.b.M); }
  // ---- thin and soft things, all in the second mesh. kind 0 wire, 1 spark, 2 halo, 3 light lying on the ground, 4 shade
  four(ps, t, kind, r, ph, col, w) { const f = this.f, k = f.n, C = [[-1, -1], [1, -1], [1, 1], [-1, 1]]; ps.forEach((p, i) => { f.p.push(p[0], p[1], p[2]); f.t.push(t[0], t[1], t[2], kind); f.s.push(C[i][0], C[i][1], r, ph); f.k.push(col[0], col[1], col[2], w); }); f.i.push(k, k + 1, k + 2, k, k + 2, k + 3); f.n += 4; }
  /** a cable through local points; r in metres; sway 0..1 */
  wire(pts, r = 0.008, col = '#0b0c0e', sway = 0) {
    const P = pts.map((p) => { this.world(...p); return [V.x, V.y, V.z]; }), n = P.length, c = rgb(col), ph = this.r(), f = this.f, k0 = f.n;
    for (let i = 0; i < n; i++) { const a = P[Math.max(0, i - 1)], b = P[Math.min(n - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) || 1, sw = sway * 4 * (i / (n - 1)) * (1 - i / (n - 1)); for (const s of [-1, 1]) { f.p.push(...P[i]); f.t.push((b[0] - a[0]) / l, (b[1] - a[1]) / l, (b[2] - a[2]) / l, 0); f.s.push(s, 0, r, ph); f.k.push(c[0], c[1], c[2], sw); } if (i) { const q = k0 + i * 2; f.i.push(q - 2, q - 1, q + 1, q - 2, q + 1, q); } }
    f.n += n * 2;
  }
  span(a, b, sag, r, col, n = this.hi ? 14 : 8, sway = 0.5) { const o = []; for (let i = 0; i <= n; i++) { const t = i / n, p = mixv(a, b, t); p[1] -= sag * 4 * t * (1 - t); o.push(p); } this.wire(o, r, col, sway); return o; }
  spark(x, y, z, r, col, gain = 1) { this.world(x, y, z); const p = [V.x, V.y, V.z], c = rgb(col).map((q) => q * gain); this.four([p, p, p, p], [0, 0, 0], 1, r, this.r(), c, 0); }
  halo(x, y, z, r, col, gain = 0.3, sig = 0) { this.world(x, y, z); const p = [V.x, V.y, V.z], c = rgb(col).map((q) => q * gain); this.four([p, p, p, p], [0, 0, 0], 2, r, 0, c, sig); }
  pool(x, z, w, d, col, gain = 0.2, sig = 0) { const c = rgb(col).map((q) => q * gain), P = [[-1, 1], [1, 1], [1, -1], [-1, -1]].map(([a, b]) => { this.world(x + (a * w) / 2, 0.03, z + (b * d) / 2); return [V.x, V.y, V.z]; }); this.four(P, [0, 1, 0], 3, 0, 0, c, sig); }
  shade(x, z, w, d, a = 0.8) { const P = [[-1, 1], [1, 1], [1, -1], [-1, -1]].map(([p, q]) => { this.world(x + (p * w) / 2, 0.014, z + (q * d) / 2); return [V.x, V.y, V.z]; }); this.four(P, [0, 1, 0], 4, 0, 0, [0, 0, 0], a); } // where something stands on the ground
  fineGeometry() { const f = this.f, g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(f.p, 3)); g.setAttribute('aT', new THREE.Float32BufferAttribute(f.t, 4)); g.setAttribute('aS', new THREE.Float32BufferAttribute(f.s, 4)); g.setAttribute('aK', new THREE.Float32BufferAttribute(f.k, 4)); g.setIndex(f.i); g.computeBoundingSphere(); return g; }
}

const GREY = '#8d9192', STEEL = '#5d6266', CONC = '#6b6a66', DARK = '#1b1d20';
const ITEMS = {
  // style 0 white, 1 red, 2 blue, 3 black. glow (0..2)
  vending(k, o) {
    const b = k.b, v = (o.style ?? 0) % 4, body = ['#d9dcde', '#8e151d', '#142c60', '#15171a'][v], g = o.glow ?? 1;
    b.pen(body, { gloss: 0.6 }).box(0, 0.94, -0.03, 1.02, 1.78, 0.66, 0.02); b.pen('#0c0d0e').box(0, 0.03, -0.03, 0.96, 0.06, 0.6);
    b.pen(body, { gloss: 0.6 }); for (const s of [-1, 1]) b.box(s * 0.495, 0.95, 0.325, 0.03, 1.74, 0.07, 0.008); b.box(0, 1.815, 0.325, 1.02, 0.035, 0.07, 0.008);
    b.pen('#ffffff', { glow: 0.72 * g, gloss: 0.7, sig: o.tired ? SIG.TIRED : 0, ph: k.r() }).panel(0, 1.29, 0.306, 0.96, 1.01, k.uv[`vendW${v}`]);
    b.pen('#ffffff', { glow: 0.16 * g, gloss: 0.55 }).panel(0, 0.42, 0.33, 0.96, 0.72, k.uv[`vendD${v}`]); b.pen(body, { gloss: 0.5 }).box(0, 0.782, 0.325, 0.96, 0.016, 0.05);
    if (k.hi) { b.pen('#17181a', { gloss: 0.7 }).box(0, 0.29, 0.345, 0.8, 0.13, 0.03, 0.01); b.pen('#b9bec2', { gloss: 0.8 }).box(0.3, 0.6, 0.342, 0.2, 0.03, 0.02, 0.005); }
    k.halo(0, 1.3, 0.5, 3.0, '#dcecff', 0.055 * g); k.pool(0, 1.25, 2.4, 2.6, '#cfe4ff', 0.09 * g); k.shade(0, 0, 1.4, 1.1, 0.8);
  },
  bin(k, o) { const b = k.b, n = o.n ?? 2; for (let i = 0; i < n; i++) b.at((i - (n - 1) / 2) * 0.46, 0, 0, 0, () => { b.pen(i % 2 ? '#7d8a94' : '#9aa3a8', { gloss: 0.4 }).box(0, 0.44, 0, 0.42, 0.88, 0.4, 0.025); b.pen('#ffffff', { gloss: 0.4 }).panel(0, 0.46, 0.203, 0.36, 0.76, k.uv.bin); }); },
  // a heap of rubbish bags under a net. n
  bags(k, o) {
    const b = k.b, r = k.r, n = o.n ?? 7; for (let i = 0; i < n; i++) { const a = r() * TAU, d = Math.sqrt(r()) * 0.75, s = r.in(0.24, 0.34), col = r.pick(['#b9c0c4', '#c9ccd0', '#8fa6b8', '#20242a', '#d6d8d4']); b.pen(col, { gloss: 0.72 }); const sg = k.seg(11), f = r.in(0.92, 1.1); // a full sack sat down on the ground: widest low, slumped over the top, the neck tied off in two short ears
      b.at(Math.cos(a) * d * 1.05, i > n * 0.6 ? s * 0.85 : 0, Math.sin(a) * d * 0.5, a, () => { b.lathe(0, 0, 0, [[0.72, 0], [0.97, 0.12], [1.06, 0.34], [1.0, 0.6], [0.8, 0.84], [0.5, 1.0], [0.2, 1.1], [0.09, 1.19]].map(([q, y]) => [q * s * f, y * s]), sg); for (const e of [-1, 1]) b.bar([[0, s * 1.17, 0], [e * s * 0.16, s * 1.3, e * 0.01], [e * s * 0.3, s * 1.27, e * 0.02]], [s * 0.05, s * 0.09, s * 0.03], 5); }, r.in(-0.1, 0.1), r.in(-0.1, 0.1)); }
  },
  // beer crates, stacked. cols, rows
  crates(k, o) { const b = k.b, r = k.r, C = [o.color || r.pick(['#c79a10', '#a81c1c', '#1d4a8c']), r.pick(['#c79a10', '#a81c1c'])]; for (let i = 0; i < (o.cols ?? 2); i++) for (let j = 0, n = (o.rows ?? 3) - (i % 2); j < n; j++) b.at((i - ((o.cols ?? 2) - 1) / 2) * 0.47, j * 0.31, r.in(-0.02, 0.02), r.in(-0.07, 0.07), () => { b.pen(C[(i + j * 3) % 2], { gloss: 0.45 }).box(0, 0.15, 0, 0.44, 0.29, 0.36, 0.012); for (const s of [0, 1, 2, 3]) b.at(0, 0.15, 0, (s * Math.PI) / 2, () => b.panel(0, 0, (s % 2 ? 0.22 : 0.18) + 0.002, (s % 2 ? 0.36 : 0.44) * 0.94, 0.27, k.uv.crate)); b.pen('#1c120a', { gloss: 0.7 }); if (j === n - 1) for (let q = 0; q < 6; q++) b.cyl(-0.15 + (q % 3) * 0.15, 0.24, q < 3 ? -0.08 : 0.08, 0.03, 0.012, 0.13, 6); }); },
  foam(k, o) { const b = k.b, r = k.r; for (let i = 0; i < (o.n ?? 4); i++) b.pen('#c9cdcf', { gloss: 0.2 }).at(r.in(-0.25, 0.25), 0.13 + (i >> 1) * 0.26, (i % 2) * 0.1 - 0.05 + r.in(-0.05, 0.05), r.in(-0.3, 0.3), () => { b.box(i % 2 ? 0.3 : -0.3, 0, 0, 0.56, 0.24, 0.38, 0.02); b.box(i % 2 ? 0.3 : -0.3, 0.115, 0, 0.58, 0.03, 0.4, 0.008); }); },
  // road signals: the pole stands at the origin, the lamps hang over the road and face +z. reach (m, + is to the right as you face the lamps' front: +x),
  // height, cross: true for the other street's timing, ped: [angles] people signals on the pole, arm: false for a bare pole
  signal(k, o) {
    const b = k.b, H = o.height ?? 5.6, R = o.reach ?? 5.2, add = o.cross ? 10 : 0, s = Math.sign(R) || 1;
    b.pen('#777b7c', { gloss: 0.45 }).lathe(0, 0, 0, [[0.17, 0], [0.17, 0.04], [0.1, 0.06], [0.095, 1.2], [0.075, H + 0.7]], k.seg(12)); for (let i = 0; i < 4; i++) { const a = i * 1.57 + 0.8; b.cyl(Math.cos(a) * 0.14, 0.04, Math.sin(a) * 0.14, 0.014, 0.014, 0.04, 6); }
    b.pen('#63686a', { gloss: 0.3 }).box(0, 1.5, 0.15, 0.34, 0.5, 0.18, 0.02); b.pen('#33373a').box(0.06, 1.5, 0.245, 0.02, 0.08, 0.01);
    if (o.arm !== false) {
      b.pen('#777b7c', { gloss: 0.45 }).bar([[0, H - 0.5, 0], [s * 0.5, H - 0.12, 0], [s * 1.3, H + 0.06, 0], [R, H + 0.12, 0]], [0.055, 0.05, 0.045, 0.035], k.seg(8), true); b.bar([[0, H + 0.55, 0], [R * 0.55, H + 0.13, 0]], 0.012, 5);
      b.at(R - s * 0.62, H - 0.2, 0.06, 0, () => { const L = 0.38;
        b.pen('#8f9496', { gloss: 0.5 }).box(0, 0, 0, 1.24, 0.42, 0.13, 0.06); for (const x of [-0.4, 0.4]) b.box(x, 0.28, -0.03, 0.05, 0.2, 0.05);
        [['#18ffb4', SIG.GREEN], ['#ffae1a', SIG.AMBER], ['#ff2414', SIG.RED]].forEach(([c, g], i) => { const x = (i - 1) * L; b.pen('#0a0b0c', { gloss: 0.3 }).at(x, 0, 0.066, 0, () => b.lathe(0, 0, 0, [[0.165, 0], [0.165, 0.012]], k.seg(18)), Math.PI / 2); b.pen(c, { glow: 2.6, gloss: 0.4, sig: g + add }).panel(x, 0, 0.082, 0.3, 0.3, k.uv.lens);
          b.pen('#747a7c', { gloss: 0.3 }).at(x, 0, 0.066, 0, () => b.lathe(0, 0, 0, [[0.17, 0], [0.172, 0.24]], k.seg(14), { cap: false, arc: Math.PI * 1.15, a0: Math.PI - Math.PI * 0.575 }), Math.PI / 2);
          k.halo(x, 0, 0.2, 1.7, c, 0.32, g + add); }); });
      k.pool(R - s * 0.6, 4.5, 3.4, 9, '#ffffff', 0.0);
      for (const [c, g, x] of [['#18ffb4', SIG.GREEN, -0.4], ['#ffae1a', SIG.AMBER, 0], ['#ff2414', SIG.RED, 0.4]]) k.pool(R - s * 0.6 + x, 3.2, 2.2, 8, c, 0.1, g + add);
    }
    for (const a of o.ped || []) b.at(0, 2.75, 0, a, () => { b.pen('#6d7274', { gloss: 0.4 }).box(0, 0, 0.27, 0.4, 0.84, 0.2, 0.03); for (const y of [-0.3, 0.3]) b.bar([[0, y, 0.05], [0, y, 0.2]], 0.02, 5); [['#ff3a24', 'wait', SIG.WAIT, 0.2], ['#3cffb0', 'walk', SIG.WALK, -0.2]].forEach(([c, u, g, y]) => { b.pen('#ffffff', { glow: 2.4, sig: g + add }).panel(0, y, 0.374, 0.3, 0.3, k.uv[u]); b.pen('#4a4f51').box(0, y + 0.17, 0.43, 0.34, 0.012, 0.13); for (const s2 of [-1, 1]) b.box(s2 * 0.166, y + 0.06, 0.42, 0.01, 0.22, 0.11); k.halo(0, y, 0.45, 0.95, c, 0.22, g + add); }); });
    if (o.ped) { b.pen('#c9a21a', { gloss: 0.5 }).box(0, 1.05, 0.12, 0.13, 0.22, 0.09, 0.02); b.pen('#ff2a1a', { glow: 1.4 }).box(0, 1.1, 0.167, 0.05, 0.03, 0.006); }
  },
  // tall road lamp. H, arm (m towards +z), twin
  lamp(k, o) {
    const b = k.b, H = o.H ?? 8.4, A = o.arm ?? 1.9, c = o.color || '#ffe2bc', g = o.glow ?? 1;
    b.pen('#4a4f53', { gloss: 0.5 }).lathe(0, 0, 0, [[0.19, 0], [0.19, 0.03], [0.115, 0.05], [0.11, 1.5], [0.06, H]], k.seg(10)); b.pen('#3a3f43').box(0, 0.75, 0.105, 0.12, 0.34, 0.03, 0.01);
    for (const s of o.twin ? [1, -1] : [1]) { b.pen('#4a4f53', { gloss: 0.5 }).bar([[0, H - 0.35, 0], [0, H + 0.12, s * A * 0.25], [0, H + 0.24, s * A * 0.62], [0, H + 0.24, s * A]], [0.05, 0.045, 0.04, 0.035], k.seg(7)); b.at(0, H + 0.22, s * (A + 0.28), s < 0 ? Math.PI : 0, () => { b.pen('#3c4145', { gloss: 0.6 }).box(0, 0.02, 0, 0.27, 0.07, 0.7, 0.025); b.pen(c, { glow: 4 * g }).face([-0.1, -0.02, -0.28], [0.1, -0.02, -0.28], [0.1, -0.02, 0.28], [-0.1, -0.02, 0.28]); k.halo(0, -0.1, 0, 3.6, c, 0.5 * g); k.pool(0, 0, 8, 8, c, 0); }); b.at(0, 0, s * (A + 0.28), 0, () => k.pool(0, 0, 11, 11, c, 0.11 * g)); }
  },
  // shopping street lamp: two lit boxes on a green pole, a banner arm. H, flag: 0..2
  lampTown(k, o) {
    const b = k.b, H = o.H ?? 4.4, c = o.color || '#ffdca8', col = o.pole || '#16302a'; b.pen(col, { gloss: 0.55 }).lathe(0, 0, 0, [[0.15, 0], [0.15, 0.3], [0.09, 0.4], [0.06, 0.5], [0.05, H], [0.02, H + 0.25], [0.001, H + 0.3]], k.seg(10));
    for (const s of [-1, 1]) { b.pen(col, { gloss: 0.55 }).bar([[0, H - 0.5, 0], [s * 0.2, H - 0.18, 0], [s * 0.42, H - 0.08, 0]], 0.02, 6); b.pen(c, { glow: 1.7 }).lathe(s * 0.42, H - 0.55, 0, [[0.08, 0], [0.115, 0.06], [0.125, 0.4], [0.1, 0.42]], k.seg(8)); b.pen(col, { gloss: 0.6 }).lathe(s * 0.42, H - 0.13, 0, [[0.16, 0], [0.13, 0.05], [0.03, 0.12]], k.seg(8)); b.lathe(s * 0.42, H - 0.6, 0, [[0.05, 0], [0.1, 0.05]], k.seg(8)); k.halo(s * 0.42, H - 0.35, 0, 2.2, c, 0.34); }
    k.pool(0, 0, 7, 7, c, 0.13); if (o.flag != null) { b.pen(col).bar([[0, 3.4, 0.05], [0, 3.4, 0.62]], 0.012, 5); b.pen('#ffffff', { sway: 0.25, gloss: 0.1 }).at(0, 2.62, 0.36, Math.PI / 2, () => { const U = k.uv[`flag${o.flag % 3}`]; b.panel(0, 0, 0.008, 0.44, 1.5, U); b.at(0, 0, -0.008, Math.PI, () => b.panel(0, 0, 0, 0.44, 1.5, U)); }); }
  },
  // concrete pole with everything that has ever been bolted to it. cans (transformers 0..3), light, plate, guard. id lets cables find it. Crossarms lie along x
  pole(k, o) {
    const b = k.b, r = k.r, H = o.H ?? 11.2, rad = (y) => 0.175 - 0.055 * (y / H), n = o.cans ?? 2;
    b.pen(CONC, { gloss: 0.15 }).lathe(0, 0, 0, [[0.175, 0], [rad(H * 0.5), H * 0.5], [rad(H), H], [0.05, H + 0.05]], k.seg(12)); if (o.guard !== false) for (const u of [0, 1]) b.pen('#ffffff', { gloss: 0.45 }).lathe(0, 0.35 + u * 0.55, 0, [[0.182, 0], [0.179, 0.55]], k.seg(12), { cap: false, uv: [k.uv.stripe[0], k.uv.stripe[1], k.uv.stripe[2], k.uv.stripe[3]] });
    b.pen(STEEL, { gloss: 0.4 }); for (let i = 0; i < (k.lo ? 6 : 13); i++) { const y = 2.1 + i * 0.6, s = i % 2 ? 1 : -1; if (y < H - 0.6) b.bar([[s * 0.1, y, 0], [s * (rad(y) + 0.13), y, 0]], 0.009, 4); }
    const arm = (y, w, z = 0.14) => { b.pen(STEEL, { gloss: 0.35 }).box(0, y, z, w, 0.075, 0.075, 0.006); for (const s of [-1, 1]) b.bar([[s * w * 0.36, y - 0.03, z], [s * 0.05, y - 0.42, z * 0.9]], 0.014, 4); }, ins = (x, y, z, s = 1) => { b.pen('#d8d6cc', { gloss: 0.75 }).lathe(x, y, z, [[0.02 * s, 0], [0.05 * s, 0.03 * s], [0.028 * s, 0.06 * s], [0.05 * s, 0.09 * s], [0.028 * s, 0.12 * s], [0.035 * s, 0.17 * s], [0.012 * s, 0.19 * s]], k.seg(8)); };
    arm(H - 0.35, 1.9); arm(H - 0.35, 1.9, -0.14); for (const x of [-0.85, -0.45, 0.85]) ins(x, H - 0.31, 0.14); arm(H - 1.25, 1.5); for (const x of [-0.65, -0.3, 0.3, 0.65]) ins(x, H - 1.21, 0.14, 0.7);
    for (let i = 0; i < n; i++) { const a = n === 1 ? 0 : n === 2 ? (i ? 1 : -1) * 1.45 : (i - 1) * 1.5, x = Math.sin(a) * 0.52, z = Math.cos(a) * 0.52, y = H - 3.15; b.pen('#868b8c', { gloss: 0.35 }).lathe(x, y, z, [[0.2, 0], [0.235, 0.03], [0.235, 0.72], [0.25, 0.74], [0.25, 0.78], [0.12, 0.86]], k.seg(14)); if (!k.lo) for (let j = 0; j < 10; j++) { const q = (j / 10) * TAU; b.at(x + Math.sin(q) * 0.255, y + 0.36, z + Math.cos(q) * 0.255, q, () => b.box(0, 0, 0, 0.014, 0.56, 0.05)); } for (const s of [-0.09, 0.09]) { ins(x + s, y + 0.82, z, 0.75); k.wire([[x + s, y + 0.97, z], [x + s * 1.6, y + 1.25, z * 0.7], [x * 0.7 + s, H - 1.0, 0.16]], 0.008, '#0a0b0c'); } b.pen(STEEL).box(x * 0.5, y + 0.06, z * 0.5, Math.abs(x) + 0.12, 0.06, Math.abs(z) + 0.12); b.box(x * 0.5, y + 0.62, z * 0.5, Math.abs(x) + 0.05, 0.05, Math.abs(z) + 0.05); }
    // telephone level: closures, boxes, slack hung in loops
    b.pen('#15171a', { gloss: 0.4 }).at(0.0, 6.35, 0.23, 0, () => b.lathe(0, -0.28, 0, [[0.05, 0], [0.085, 0.04], [0.085, 0.52], [0.05, 0.56]], k.seg(9)), 0, Math.PI / 2); b.pen('#b9b8ae', { gloss: 0.3 }).box(-0.02, 5.5, 0.24, 0.3, 0.42, 0.16, 0.015); b.pen('#7f8486').box(0.05, 4.6, -0.2, 0.22, 0.32, 0.14, 0.012); arm(6.75, 0.9);
    for (let i = 0; i < (k.lo ? 1 : 3); i++) { const R = r.in(0.16, 0.26), x = r.in(-0.3, 0.3), y = r.in(5.9, 6.6), pts = []; for (let j = 0; j <= 16; j++) { const a = (j / 16) * TAU * 1.0; pts.push([x + Math.cos(a) * R, y + Math.sin(a) * R * 1.1, 0.24 + i * 0.03]); } k.wire(pts, 0.009, '#0b0c0e'); }
    for (let i = 0; i < 3; i++) { const a = 2.4 + i * 0.5; b.pen(i ? '#54585a' : '#8b8d88', { gloss: 0.35 }).bar([[Math.sin(a) * 0.2, 0, Math.cos(a) * 0.2], [Math.sin(a) * 0.19, 4.4 + i, Math.cos(a) * 0.19]], 0.022 + 0.008 * (i % 2), 5); } b.pen(STEEL); for (const y of [2.4, 3.8, 5.2]) b.lathe(0, y, 0, [[rad(y) + 0.012, 0], [rad(y) + 0.012, 0.04]], k.seg(12), { cap: false });
    if (o.plate !== false) { b.pen('#ffffff', { gloss: 0.5 }).at(0, 2.5, 0, 0, () => b.box(0, 0, 0.17, 0.25, 0.5, 0.012)); b.panel(0, 2.5, 0.178, 0.24, 0.49, k.uv.plate); }
    if (o.light !== false) { const L = o.color || '#e6f1ff'; b.pen(STEEL).bar([[0, 4.95, 0.12], [0, 5.25, 0.45], [0, 5.25, 0.8]], 0.018, 5); b.pen('#c9cdd0', { gloss: 0.4 }).box(0, 5.24, 0.95, 0.15, 0.06, 0.46, 0.02); b.pen(L, { glow: 3.2 }).box(0, 5.2, 0.96, 0.12, 0.03, 0.4); k.halo(0, 5.15, 0.96, 2.3, L, 0.4); k.pool(0, 1.0, 6, 6, L, 0.1); }
  },
  // everything strung between two poles. from, to: ids of poles, or [x, y, z] at the top. drops: points on buildings. n: how many telephone lines
  cables(k, o, ids) {
    const r = k.r, find = (q) => (typeof q === 'string' ? ids[q] : { x: q[0], y: q[1] - 11.2, z: q[2], h: o.h || 0, H: 11.2 }), A = find(o.from), B = find(o.to); if (!A || !B) return;
    const at = (P, x, y, z) => { const c = Math.cos(P.h), s = Math.sin(P.h); return [P.x + x * c + z * s, P.y + y, P.z - x * s + z * c]; }, L = Math.hypot(A.x - B.x, A.z - B.z), sg = (o.sag ?? 0.018) * L;
    const flip = Math.cos(A.h - B.h) < 0 ? -1 : 1;
    for (const x of [-0.85, -0.45, 0.85]) k.span(at(A, x, A.H - 0.12, 0.14), at(B, x * flip, B.H - 0.12, 0.14), sg, 0.008, '#0a0b0d'); for (const x of [-0.65, -0.3, 0.3, 0.65]) k.span(at(A, x, A.H - 1.07, 0.14), at(B, x * flip, B.H - 1.07, 0.14), sg * r.in(1.1, 1.5), 0.009, '#0b0c0e');
    for (let i = 0; i < (o.n ?? 6); i++) { const x = r.in(-0.42, 0.42), y = 6.75 - (i % 3) * 0.22, pts = k.span(at(A, x, y, 0.16), at(B, x * flip * r.in(0.5, 1), y + r.in(-0.1, 0.1), 0.16), sg * r.in(1.3, 2.7), i ? r.in(0.008, 0.014) : 0.024, i % 4 === 3 ? '#1c2430' : '#0b0c0e'); if (!i && k.hi) { const t = []; for (let j = 0; j < 90; j++) { const u = (j / 89) * (pts.length - 1), q = Math.min(pts.length - 2, Math.floor(u)), p = mixv(pts[q], pts[q + 1], u - q), a = j * 0.9; t.push([p[0] + Math.cos(a) * 0.03, p[1] + 0.05 + Math.sin(a) * 0.05, p[2] + Math.cos(a) * 0.03]); } k.wire(t, 0.004, '#101113', 0.5); } }
    { const t = r.in(0.06, 0.12), a = at(A, 0.2, 6.6, 0.16), b2 = at(B, 0.2 * flip, 6.6, 0.16), p = mixv(a, b2, t), q = mixv(a, b2, t + 0.55 / L); p[1] -= sg * 0.6; q[1] -= sg * 0.8; k.b.pen('#121416', { gloss: 0.45 }).bar([p, mixv(p, q, 0.12), mixv(p, q, 0.88), q], [0.03, 0.07, 0.07, 0.03], k.seg(8)); } // the splice box out on the line
    (o.drops || []).forEach((d, i) => { const P = i % 2 ? B : A; k.span(at(P, r.in(-0.4, 0.4), i % 3 ? 6.6 : P.H - 1.1, 0.16), d, sg * r.in(0.8, 1.8), 0.008, '#0b0c0e', 9); if (i % 2 === 0) k.span(at(P, r.in(-0.3, 0.3), 6.5, 0.16), [d[0], d[1] - 0.12, d[2]], sg * r.in(1.4, 2.4), 0.007, '#0b0c0e', 9); });
  },
  // any one line. points [[x, y, z], ...] or from/to with sag; r, bulbs: spacing of festoon lamps, color
  wire(k, o) { let p = o.points; if (!p) p = k.span(o.from, o.to, o.sag ?? 0.4, o.r ?? 0.008, '#0b0c0e'); else k.wire(p, o.r ?? 0.008); if (o.bulbs) { const L = Math.hypot(p[0][0] - p[p.length - 1][0], p[0][2] - p[p.length - 1][2]), n = Math.floor(L / o.bulbs); for (let i = 1; i < n; i++) { const u = (i / n) * (p.length - 1), q = Math.min(p.length - 2, Math.floor(u)), a = mixv(p[q], p[q + 1], u - q); k.b.pen(o.color || '#ffc678', { glow: 2.4 }).lathe(a[0], a[1] - 0.17, a[2], [[0.012, 0], [0.04, 0.035], [0.03, 0.09], [0.018, 0.12]], 6); k.halo(a[0], a[1] - 0.12, a[2], 0.8, o.color || '#ffc678', 0.24); } } },
  // one air conditioner on its brackets, back at z = 0
  ac(k, o) {
    const b = k.b, r = k.r; b.pen(r.pick(['#a9aaa2', '#9a9c98', '#b4b2a6']), { gloss: 0.3 }).box(0, 0.32, 0.27, 0.8, 0.56, 0.28, 0.02); b.pen('#ffffff', { gloss: 0.3 }).panel(-0.1, 0.32, 0.4125, 0.5, 0.5, k.uv.grille); b.pen('#6f726e'); for (let i = 0; i < (k.lo ? 0 : 5); i++) b.box(0.29, 0.14 + i * 0.09, 0.412, 0.16, 0.012, 0.012); b.pen(STEEL).box(-0.3, 0.02, 0.22, 0.03, 0.03, 0.42); b.box(0.3, 0.02, 0.22, 0.03, 0.03, 0.42); b.bar([[-0.3, -0.24, 0.02], [-0.3, 0.01, 0.38]], 0.012, 4); b.bar([[0.3, -0.24, 0.02], [0.3, 0.01, 0.38]], 0.012, 4);
    if (o.hose !== false) { const L = o.drop ?? 1.6; b.pen('#b8b4a4', { gloss: 0.15 }).bar([[0.4, 0.2, 0.24], [0.5, 0.18, 0.2], [0.54, 0.05, 0.09], [0.54, -L, 0.06]], [0.03, 0.032, 0.034, 0.034], 6); }
  },
  // a wall of them. cols, rows, dx, dy
  acs(k, o) { for (let i = 0; i < (o.cols ?? 3); i++) for (let j = 0; j < (o.rows ?? 4); j++) if (k.r() > (o.miss ?? 0.2)) k.b.at((i - ((o.cols ?? 3) - 1) / 2) * (o.dx ?? 1.9) + k.r.in(-0.15, 0.15), j * (o.dy ?? 3) + k.r.in(-0.1, 0.1), 0, 0, () => ITEMS.ac(k, { drop: k.r.in(0.6, 2.4) })); },
  // pipes and ducts up a wall at z = 0. H, n
  pipes(k, o) { const b = k.b, r = k.r, H = o.H ?? 7; for (let i = 0; i < (o.n ?? 5); i++) { const x = (i - 2) * 0.17 + r.in(-0.03, 0.03), R = r.in(0.018, 0.05), z = R + 0.03, y = r.in(0.5, 0.95) * H, w = r.in(0.3, 1.1) * (r() < 0.5 ? -1 : 1); b.pen(r.pick(['#4e5254', '#6d655a', '#7e8284', '#3a3530']), { gloss: 0.4 }).bar([[x, 0, z], [x, y - 0.12, z], [x + w * 0.05, y - 0.03, z], [x + Math.sign(w) * 0.12, y, z], [x + w, y, z]], R, k.seg(7)); for (let q = 1; q * 1.6 < y; q++) b.pen(STEEL).box(x, q * 1.6, z, R * 2.6, 0.04, R * 2.4); } if (!k.lo) { b.pen('#6e7476', { gloss: 0.35 }).box(0.75, 1.5, 0.1, 0.36, 0.5, 0.18, 0.015); b.pen('#17191b', { gloss: 0.8 }).panel(0.75, 1.62, 0.192, 0.2, 0.16); } b.pen('#8d9192', { gloss: 0.5 }).at(-0.7, H * 0.62, 0.16, 0, () => { b.lathe(0, 0, 0, [[0.13, 0], [0.13, H * 0.42]], k.seg(9)); b.lathe(0, H * 0.42, 0, [[0.2, 0], [0.2, 0.05], [0.02, 0.18]], k.seg(9)); }); },
  meter(k) { const b = k.b; b.pen('#7d8385', { gloss: 0.4 }).box(0, 0, 0.09, 0.3, 0.44, 0.16, 0.02); b.pen('#0d0f10', { gloss: 0.9 }).lathe(0, 0.06, 0.17, [[0.09, 0], [0.085, 0.03]], 12); },
  cone(k, o) { const b = k.b, sg = k.seg(16); b.pen('#1c1c1e', { gloss: 0.2 }).box(0, 0.02, 0, 0.38, 0.04, 0.38, 0.012); b.pen(o.color || '#d8330c', { gloss: 0.4, glow: 0.02 }).lathe(0, 0.03, 0, [[0.155, 0], [0.135, 0.02], [0.112, 0.17]], sg, { cap: false }); b.pen('#d9dcdc', { gloss: 0.7, glow: 0.08 }).lathe(0, 0.2, 0, [[0.113, 0], [0.091, 0.14]], sg, { cap: false }); b.pen(o.color || '#d8330c', { gloss: 0.4, glow: 0.02 }).lathe(0, 0.34, 0, [[0.09, 0], [0.074, 0.11]], sg, { cap: false }); b.pen('#d9dcdc', { gloss: 0.7, glow: 0.08 }).lathe(0, 0.45, 0, [[0.074, 0], [0.057, 0.11]], sg, { cap: false }); b.pen(o.color || '#d8330c', { gloss: 0.4 }).lathe(0, 0.56, 0, [[0.056, 0], [0.035, 0.13], [0.022, 0.15]], sg); },
  // a run of cones joined by striped bars. n, gap, lamp: flashers on top
  cones(k, o) { const n = o.n ?? 4, g = o.gap ?? 1.7, b = k.b; for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * g; b.at(x, 0, 0, k.r() * 0.6, () => ITEMS.cone(k, o)); if (i < n - 1) { for (let q = 0; q < 8; q++) b.pen(q % 2 ? '#121212' : '#d9a400', { gloss: 0.4 }).bar([[x + 0.03 + ((g - 0.06) * q) / 8, 0.63, 0], [x + 0.03 + ((g - 0.06) * (q + 1)) / 8, 0.63, 0]], 0.019, 6); b.pen('#121212').ring(x, 0.63, 0, 0.055, 0.009, 'y', 10, 4); } if (o.lamp) { b.pen('#ff3018', { glow: 3, sig: SIG.FLASH, ph: (i % 2) * 0.5 }).lathe(x, 0.71, 0, [[0.045, 0], [0.05, 0.05], [0.035, 0.1], [0.01, 0.115]], 9); k.halo(x, 0.77, 0, 1.0, '#ff3018', 0.4, SIG.FLASH); } } },
  // striped board on steel legs. w, lamp
  barrier(k, o) { const b = k.b, w = o.w ?? 1.5; for (const s of [-1, 1]) { b.pen('#caccc8', { gloss: 0.5 }).bar([[s * w * 0.42, 0, 0.27], [s * w * 0.42, 0.98, 0.02]], 0.017, 6); b.bar([[s * w * 0.42, 0, -0.27], [s * w * 0.42, 0.98, -0.02]], 0.017, 6); b.bar([[s * w * 0.42, 0.3, 0.19], [s * w * 0.42, 0.3, -0.19]], 0.011, 5); } for (const y of [0.52, 0.84]) for (let i = 0, n = Math.round(w / 0.25); i < n; i++) for (const s of [1, -1]) b.pen('#ffffff', { gloss: 0.5 }).at((i + 0.5) * (w / n) - w / 2, y, s * (0.05 + (0.84 - y) * 0.2), s > 0 ? 0 : Math.PI, () => b.panel(0, 0, 0.012, w / n, 0.2, k.uv.stripe)); if (o.lamp !== false) for (const s of [-1, 1]) { b.pen('#ffa51a', { glow: 3, sig: SIG.FLASH, ph: s > 0 ? 0.5 : 0 }).lathe(s * w * 0.42, 0.98, 0, [[0.05, 0], [0.055, 0.05], [0.04, 0.11], [0.01, 0.125]], 9); k.halo(s * w * 0.42, 1.04, 0, 1.1, '#ffa51a', 0.35, SIG.FLASH); } },
  // clipped shrubs in a stone trough. w, d, tall
  planter(k, o) { const b = k.b, r = k.r, w = o.w ?? 1.8, d = o.d ?? 0.55, h = o.H ?? 0.42; b.pen('#55534f', { gloss: 0.2 }).box(0, h / 2, 0, w, h, d, 0.025); b.pen('#120e0a').box(0, h - 0.01, 0, w - 0.1, 0.03, d - 0.1); const n = Math.round(w * (k.hi ? 34 : 16)), tall = o.tall ?? 0.55; for (let i = 0; i < n; i++) { const s = r.in(0.24, 0.4), x = r.in(-1, 1) * (w / 2 - 0.12), z = r.in(-1, 1) * (d / 2 - 0.08); b.pen([r.in(0.25, 0.6), r.in(0.5, 0.85), r.in(0.3, 0.5)], { gloss: 0.35, sway: 0.12, ph: r() }).at(x, h + r.in(-0.06, tall - s * 0.7), z, r() * TAU, () => b.panel(0, s / 2, 0, s, s, k.uv.leaf), r.in(-0.6, 0.5)); } },
  // a rail of clothes pushed out on the pavement
  rack(k, o) { const b = k.b, r = k.r, w = o.w ?? 1.5; b.pen('#b8bab8', { gloss: 0.7 }); for (const s of [-1, 1]) { b.bar([[s * w * 0.5, 0.05, 0], [s * w * 0.5, 1.5, 0]], 0.016, 6); b.bar([[s * w * 0.5, 0.05, -0.25], [s * w * 0.5, 0.05, 0.25]], 0.016, 6); } b.bar([[-w / 2, 1.5, 0], [w / 2, 1.5, 0]], 0.016, 6); const n = Math.round(w / (k.hi ? 0.085 : 0.14)); for (let i = 0; i < n; i++) if (r() > 0.12) b.pen(r.pick(['#1a1b1f', '#4a4640', '#22304a', '#5a2620', '#8a8478', '#30362a', '#6e5a40', '#101114', '#a49c8e']), { gloss: 0.1 }).box(-w / 2 + ((i + 0.5) * w) / n, 1.44 - r.in(0.4, 0.55), 0, 0.05, r.in(0.8, 1.05), 0.42, 0.01); k.shade(0, 0, 1.7, 0.7, 0.6); },
  // a plank bench, or a small table with two stools (style 1)
  bench(k, o) { const b = k.b, wood = '#7a5632'; if (o.style) { b.pen('#1c1d1f', { gloss: 0.4 }).bar([[0, 0, 0], [0, 0.7, 0]], 0.03, 7); b.lathe(0, 0, 0, [[0.22, 0], [0.22, 0.02], [0.03, 0.04]], 12); b.pen(wood, { gloss: 0.4 }).lathe(0, 0.7, 0, [[0.34, 0], [0.34, 0.03], [0, 0.035]], 14); b.pen('#ffd59a', { glow: 1.8 }).lathe(0, 0.74, 0, [[0.035, 0], [0.03, 0.09], [0, 0.1]], 8); for (const s of [-1, 1]) { b.pen(wood).lathe(s * 0.62, 0.42, 0.05, [[0.17, 0], [0.17, 0.035], [0, 0.04]], 10); b.pen('#1c1d1f'); for (const q of [0, 2.1, 4.2]) b.bar([[s * 0.62 + Math.cos(q) * 0.17, 0, 0.05 + Math.sin(q) * 0.17], [s * 0.62, 0.42, 0.05]], 0.012, 5); } k.halo(0, 0.82, 0, 1.1, '#ffd59a', 0.16); k.shade(0, 0, 1.7, 0.9, 0.6); return; } for (const z of [-0.12, 0, 0.12]) b.pen(wood, { gloss: 0.3 }).box(0, 0.42, z, 1.4, 0.035, 0.1, 0.006); b.pen('#1c1d1f'); for (const s of [-1, 1]) b.box(s * 0.55, 0.2, 0, 0.05, 0.4, 0.34); k.shade(0, 0, 1.6, 0.6, 0.6); },
  // white guard pipe along points [[x, z], ...] (local). y may be a third number
  rail(k, o) {
    const b = k.b, P = o.points || [[-3, 0], [3, 0]], col = o.color || '#b9bcb8'; for (let i = 0; i < P.length - 1; i++) { const [x0, z0, y0 = 0] = P[i], [x1, z1, y1 = 0] = P[i + 1], L = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.round(L / 2.1)), at = (t, y) => [x0 + (x1 - x0) * t, y0 + (y1 - y0) * t + y, z0 + (z1 - z0) * t];
      for (let j = 0; j < n; j++) { const a = (j + 0.03) / n, e = (j + 0.97) / n, c = 0.07 / L, q = [at(a, 0), at(a, 0.71), at(a + c * 0.35, 0.78), at(a + c * 1.3, 0.8), at(e - c * 1.3, 0.8), at(e - c * 0.35, 0.78), at(e, 0.71), at(e, 0)]; b.pen(col, { gloss: 0.55 }).bar(q, 0.03, k.seg(7)); for (const y of [0.32, 0.56]) b.bar([at(a, y), at(e, y)], 0.021, k.seg(6)); if (k.hi) { b.pen('#ff9a2a', { gloss: 0.8, glow: 0.35 }).box(...at((a + e) / 2, 0.44), 0.03, 0.05, 0.03); } } }
  },
  cover(k, o) { const b = k.b, R = o.R ?? 0.33, U = k.uv.cover, um = (U[0] + U[2]) / 2, vm = (U[1] + U[3]) / 2, ur = ((U[2] - U[0]) / 2) * 0.96, vr = ((U[3] - U[1]) / 2) * 0.96; b.pen('#9a9a98', { gloss: 0.75 }); const m = b.vert(0, 0.008, 0, 0, 1, 0, um, vm), s = b.v, n = k.seg(22); for (let i = 0; i <= n; i++) { const a = (i / n) * TAU; b.vert(Math.cos(a) * R, 0.008, Math.sin(a) * R, 0, 1, 0, um + Math.cos(a) * ur, vm + Math.sin(a) * vr); } for (let i = 0; i < n; i++) b.i.push(m, s + i + 1, s + i); if (o.steam) ITEMS.steam(k, { ...o, noCover: 1 }); },
  // drifting steam. H (m), w (width at the ground), a (thickness 0..1), color
  steam(k, o) { k.world(0, 0.02, 0); const n = k.hi ? 16 : k.lo ? 6 : 10; for (let i = 0; i < n; i++) k.puffs.push([V.x, V.y, V.z, o.w ?? 0.7, (i + k.r() * 0.6) / n, o.H ?? 4.2, (o.a ?? 0.32) * (typeof o.steam === 'number' ? o.steam : 1), k.r()]); },
  // zelkova: a vase of fine branches. H, lights: colour of the small lamps (false for none), leaf 0..1, pit: false without its iron grate
  tree(k, o) {
    const b = k.b, r = k.r, H = o.H ?? 9, lights = o.lights === undefined ? '#ffcf8a' : o.lights, leaf = o.leaf ?? 0, tips = [], step = k.hi ? 0.17 : k.lo ? 0.5 : 0.28, bark = o.bark || '#4a3d33'; let carry = 0;
    const lamps = (P, R, lv) => { if (!lights) return; for (let i = 0; i < P.length - 1; i++) { const L = Math.hypot(P[i + 1][0] - P[i][0], P[i + 1][1] - P[i][1], P[i + 1][2] - P[i][2]); for (carry; carry < L; carry += step * (lv ? 1 : 0.55)) { const p = mixv(P[i], P[i + 1], carry / L), a = r() * TAU, q = R + 0.02; k.spark(p[0] + Math.cos(a) * q, p[1] + r.in(-0.03, 0.03), p[2] + Math.sin(a) * q, 0.011, lights, r.in(0.8, 2.1)); } carry -= L; } };
    const grow = (x, y, z, az, el, L, R, lv) => { // el: from upright; branches climb and then fan out
      const n = lv === 0 ? 4 : lv < 3 ? 4 : 2, P = [[x, y, z]], rr = [R]; let a = az, e = el; for (let i = 1; i <= n; i++) { a += r.in(-0.22, 0.22); e += lv ? r.in(-0.06, 0.13) : r.in(-0.03, 0.03); const l = L / n; x += Math.sin(e) * Math.sin(a) * l; y += Math.cos(e) * l; z += Math.sin(e) * Math.cos(a) * l; P.push([x, y, z]); rr.push(R * (1 - (0.42 * i) / n)); }
      b.pen(bark, { gloss: 0.18, sway: lv > 1 ? 0.12 * (lv - 1) : 0, ph: 0.3 }).bar(P, rr, lv === 0 ? k.seg(9) : lv === 1 ? k.seg(6) : lv === 2 ? 4 : 3); lamps(P, R * 0.8, lv);
      const max = k.lo ? 2 : 3; if (lv >= max) { tips.push(P[P.length - 1]); return; } const kids = lv === 0 ? 5 : lv === 1 ? 4 : 3; for (let q = 0; q < kids; q++) { const f = lv === 0 ? 1 : 0.42 + 0.58 * ((q + 1) / kids), i = Math.min(n, Math.max(1, Math.round(f * n))), p = P[i], sa = lv === 0 ? (q / kids) * TAU + r.in(-0.3, 0.3) : a + (q % 2 ? 1 : -1) * r.in(0.35, 1.0); grow(p[0], p[1], p[2], sa, lv === 0 ? r.in(0.24, 0.5) : Math.min(1.15, e + r.in(-0.08, 0.3)), L * (lv === 0 ? 1.12 : r.in(0.52, 0.72)), rr[i] * (lv === 0 ? 0.62 : 0.66), lv + 1); } };
    grow(0, 0, 0, r() * TAU, r.in(0, 0.05), H * 0.28, 0.17 * (H / 9), 0); b.pen(bark, { gloss: 0.18 }).lathe(0, 0, 0, [[0.27 * (H / 9), 0], [0.2 * (H / 9), 0.12], [0.17 * (H / 9), 0.35]], k.seg(9), { cap: false });
    if (leaf) for (const t of tips) for (let i = 0; i < Math.round(leaf * (k.hi ? 7 : 3)); i++) { const s = r.in(0.7, 1.25); b.pen([r.in(0.3, 0.7), r.in(0.45, 0.8), r.in(0.25, 0.4)], { gloss: 0.3, sway: 0.5, ph: r() }).at(t[0] + r.in(-0.5, 0.5), t[1] + r.in(-0.7, 0.3), t[2] + r.in(-0.5, 0.5), r() * TAU, () => b.panel(0, 0, 0, s, s, k.uv.leaf), r.in(-0.9, 0.9), r.in(-0.7, 0.7)); }
    if (o.pit !== false) { b.pen('#3a3c3e', { gloss: 0.5 }); for (const R of [0.36, 0.52, 0.68]) b.ring(0, 0.015, 0, R, 0.02, 'y', k.seg(18), 4); for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; b.bar([[Math.cos(a) * 0.34, 0.015, Math.sin(a) * 0.34], [Math.cos(a) * 0.7, 0.015, Math.sin(a) * 0.7]], 0.016, 4); } }
    if (lights) { k.halo(0, H * 0.45, 0, H * 0.95, lights, 0.055); k.pool(0, 0, H * 0.7, H * 0.7, lights, 0.07); }
  },
  // one paper lantern hung from its top. s for size, style 0 and 1 one character, 2 a word
  lantern(k, o) { const b = k.b, v = (o.style ?? 0) % 3, ph = o.ph ?? k.r(), sw = o.sway ?? 0.35, U = k.uv[`lant${v}`], n = k.seg(12); b.pen('#0d0b0b', { gloss: 0.4, sway: sw * 0.4, ph }).lathe(0, -0.09, 0, [[0.075, 0], [0.08, 0.045], [0.02, 0.06]], n); b.pen(o.color || '#ffffff', { glow: 1.05 * (o.glow ?? 1), sway: sw, ph }).lathe(0, -0.6, 0, [[0.09, 0], [0.16, 0.05], [0.205, 0.15], [0.215, 0.26], [0.205, 0.37], [0.16, 0.47], [0.085, 0.52]], k.seg(18), { cap: false, uv: U }); b.pen('#0d0b0b', { gloss: 0.4, sway: sw, ph }).lathe(0, -0.65, 0, [[0.05, 0], [0.09, 0.05]], n); b.pen('#6a0f0a', { sway: sw * 1.2, ph }).bar([[0, -0.65, 0], [0, -0.8, 0]], [0.012, 0.02], 5); k.halo(0, -0.34, 0, 1.5, o.color || '#ff3a1c', 0.26); },
  // a string of them. from, to [x, y, z], n, sag
  lanterns(k, o) { const n = o.n ?? 8, p = k.span(o.from, o.to, o.sag ?? 0.35, 0.007, '#0b0c0e', 14, 0); for (let i = 0; i < n; i++) { const u = ((i + 0.5) / n) * (p.length - 1), q = Math.floor(u), a = mixv(p[q], p[q + 1], u - q), an = Math.atan2(o.to[0] - o.from[0], o.to[2] - o.from[2]) + Math.PI / 2; k.b.at(a[0], a[1], a[2], an + k.r.in(-0.2, 0.2), () => ITEMS.lantern(k, { style: o.style ?? (i % 3 === 1 ? 1 : 0), glow: o.glow, color: o.color }), 0, 0, o.size ?? 1); } },
  // shop banner on a pole. style 0 noodles, 1 skewers, 2 open
  flag(k, o) { const b = k.b; b.pen('#26282b', { gloss: 0.3 }).lathe(0, 0, 0, [[0.2, 0], [0.18, 0.09], [0.05, 0.13]], k.seg(10)); b.pen('#c9ccce', { gloss: 0.6 }).bar([[0, 0.1, 0], [0, 2.5, 0]], 0.012, 6); b.bar([[0, 2.46, 0], [0.56, 2.46, 0]], 0.008, 5); const U = k.uv[`flag${(o.style ?? 0) % 3}`], n = 5; for (let i = 0; i < n; i++) { const y0 = 0.55 + (1.88 * i) / n, y1 = 0.55 + (1.88 * (i + 1)) / n, bow = (y) => 0.05 * Math.sin(y * 2.1), v0 = U[1] + ((U[3] - U[1]) * i) / n, v1 = U[1] + ((U[3] - U[1]) * (i + 1)) / n; b.pen('#ffffff', { gloss: 0.12, glow: 0.12, sway: 0.5 * (1 - i / n) + 0.05, ph: 0.4 }).face([0.02, y0, 0], [0.55, y0, bow(y0) * 2], [0.55, y1, bow(y1) * 2], [0.02, y1, 0], [U[0], v0, U[2], v1]).face([0.55, y0, bow(y0) * 2 - 0.012], [0.02, y0, -0.012], [0.02, y1, -0.012], [0.55, y1, bow(y1) * 2 - 0.012], [U[0], v0, U[2], v1]); } },
  // lit sign box on wheels, both sides. style 0..3
  stand(k, o) { const b = k.b, v = (o.style ?? 0) % 4, U = k.uv[`stand${v}`]; b.pen('#2a2c2f', { gloss: 0.5 }).box(0, 0.8, 0, 0.56, 1.36, 0.2, 0.02); b.box(0, 0.08, 0, 0.6, 0.05, 0.36, 0.01); for (const s of [0, Math.PI]) b.at(0, 0.82, 0, s, () => b.pen('#ffffff', { glow: 1.15, gloss: 0.6 }).panel(0, 0, 0.102, 0.5, 1.22, U)); b.pen('#0c0d0e'); for (const x of [-0.25, 0.25]) for (const z of [-0.14, 0.14]) b.at(x, 0.035, z, 0, () => b.lathe(-0.012, 0, 0, [[0.03, -0.012], [0.03, 0.012]], 8), 0, Math.PI / 2); const c = ['#ffe6bc', '#ff5ab0', '#fff06a', '#d8ecff'][v]; k.halo(0, 0.85, 0, 2.4, c, 0.13); k.pool(0, 0, 2.6, 3, c, 0.08); k.shade(0, 0, 0.9, 0.6, 0.7); },
};
export const KINDS = Object.keys(ITEMS);
const STAND = { pole: [0.9, 0.9], signal: [0.75, 0.75], lamp: [0.8, 0.8], lampTown: [0.7, 0.7], cone: [0.62, 0.62], crates: [1.4, 0.8], bags: [2.5, 1.5], foam: [1.7, 0.9], planter: [2.5, 1.1], barrier: [1.7, 0.8], flag: [0.65, 0.65], bin: [1.3, 0.75] }; // the dark patch that seats a thing on wet ground

// ---------------------------------------------------------------- the soft mesh and the steam
let solidM = null, fineM = null, steamM = null; const vp = new THREE.Vector4();
function fineMaterial() {
  return new THREE.ShaderMaterial({
    uniforms: { ...LIFE, ...signal, uPx: { value: 0.002 } }, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    vertexShader: /* glsl */ `
      attribute vec4 aT, aS, aK; uniform float uTime, uPx, uFogD; ${SIGNAL}
      varying vec4 vC; varying vec2 vQ; varying vec3 vP; flat varying float vKd;
      void main(){
        vec3 p = (modelMatrix * vec4(position, 1.)).xyz; vec3 v = cameraPosition - p; float d = length(v); v /= d; float px = uPx * d; vKd = aT.w; vQ = aS.xy; vC = vec4(aK.rgb, 1.);
        vec3 rt = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]), up = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]);
        if (aT.w < .5) { float a = uTime * .9 + aS.w * 6.28; p.xz += vec2(sin(a), cos(a * .7)) * aK.w * .06; vec3 T = normalize(mat3(modelMatrix) * aT.xyz), s = cross(T, v); s /= max(length(s), .05); float w = max(aS.z, px * .62); p += s * aS.x * w; vC.a = min(1., aS.z / w); }
        else if (aT.w < 1.5) { float w = max(aS.z * 1.5, px * 1.15); p += (rt * aS.x + up * aS.y) * w; vC.rgb *= pow(aS.z * 1.5 / w, 1.1) * (.75 + .25 * sin(uTime * (1. + aS.w * 2.) + aS.w * 40.)); vC.a = 0.; }
        else if (aT.w < 2.5) { p += (rt * aS.x + up * aS.y) * aS.z * .5 + v * min(aS.z * .3, d * .4); vC.rgb *= sigOn(aK.w, 0.); vC.a = 0.; float k = uFogD * d; vC.rgb *= exp(-k * k * .6); }
        else if (aT.w < 3.5) { p += v * d * .0022; vC.rgb *= sigOn(aK.w, 0.); vC.a = 0.; }
        else { p += v * d * .0012; vC.a = aK.w; }
        vP = p; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.); if (vC.a + vC.r + vC.g + vC.b < .002) gl_Position = vec4(2., 2., 2., 1.); }`,
    fragmentShader: /* glsl */ `
      ${STREET}
      varying vec4 vC; varying vec2 vQ; varying vec3 vP; flat varying float vKd;
      void main(){
        if (vKd < .5) { Str s = street(vP); vec3 c = vC.rgb * lit(s, vec3(0., 1., 0.), vP.y, .5) + (s.cA + s.cB) * .012; gl_FragColor = vec4(fogged(c, vP) * vC.a, vC.a); return; }
        if (vKd > 3.5) { vec2 q = max(abs(vQ) - vec2(.22, .5), 0.) / vec2(.78, .5); gl_FragColor = vec4(0., 0., 0., (1. - smoothstep(0., 1., length(q))) * vC.a); return; }
        float d = length(vQ), a = max(0., 1. - d); if (vKd < 1.5) a = smoothstep(1., .35, d) * 1.6; else if (vKd < 2.5) a = pow(a, 2.6) * .5 + pow(a, 9.) * .9; else a *= a;
        float k = uFogD * length(vP - cameraPosition); gl_FragColor = vec4(vC.rgb * a * exp(-k * k) * mix(.08, 1., lampOn(vP)), 0.);
      }`,
  });
}
function steamMaterial() {
  return new THREE.ShaderMaterial({
    uniforms: LIFE, transparent: true, depthWrite: false,
    vertexShader: /* glsl */ `
      attribute vec4 iP, iQ; uniform float uTime; varying vec2 vQ; varying float vA, vS; varying vec3 vP;
      void main(){
        float t = fract(uTime * (.085 + .03 * iQ.w) + iQ.x), H = iQ.y; vec3 p = iP.xyz; p.y += H * pow(t, .8);
        float a = uTime * .23 + iP.x * .13; p.x += (sin(a) * .5 + .75) * t * t * H * .42 + sin(uTime * .8 + iQ.w * 20. + t * 5.) * .12 * t; p.z += cos(a * .8) * t * t * H * .22;
        float s = iP.w * (.7 + 3.4 * pow(t, .75)); float rot = iQ.w * 6.28 + uTime * (iQ.w - .5) * .5, c = cos(rot), n = sin(rot); vQ = position.xy;
        vec4 mv = viewMatrix * modelMatrix * vec4(p, 1.); mv.xy += mat2(c, n, -n, c) * position.xy * s; vA = iQ.z * smoothstep(0., .1, t) * pow(max(0., 1. - t), 1.5) * smoothstep(.5, 2.5, -mv.z); vS = iQ.w * 40. + t * .7; vP = p + vec3(0., position.y * s, 0.);
        gl_Position = projectionMatrix * mv; }`,
    fragmentShader: /* glsl */ `
      ${STREET}
      varying vec2 vQ; varying float vA, vS; varying vec3 vP;
      void main(){ float d = length(vQ) * 2.; vec2 q = vQ * 3.2 + vS; float n = vn(q) * .6 + vn(q * 2.3 + 5.) * .4; float a = smoothstep(1., .1, d) * smoothstep(.25, .75, n + .28 * (1. - d)) * vA;
        Str s = street(vP); vec3 c = (s.cA * .5 + s.cB * .38 + uShop * .28 * exp(-vP.y * .5)) * (.55 + .6 * n) * uStreet + uAmb; gl_FragColor = vec4(fogged(c, vP), a * .75); }`,
  });
}

const softOf = (k) => soften(new THREE.Mesh(k.fineGeometry(), fineM ||= fineMaterial()));
/** the three stuffs clutter is made of, for a mesh whose points were made elsewhere */
export const clutterStuff = () => { const art = sheet(); return { props: (solidM ||= propMaterial(art.tex)), fine: (fineM ||= fineMaterial()), steam: (steamM ||= steamMaterial()) }; };
export const soften = (m) => { m.renderOrder = 8; m.onBeforeRender = (r, _s, cam) => { r.getCurrentViewport(vp); fineM.uniforms.uPx.value = 2 / (cam.projectionMatrix.elements[5] * Math.max(1, vp.w)); fineM.uniformsNeedUpdate = true; }; return m; };
/** halos, pools, shades, wires and sparks for some other part: fill(kit) draws them, back comes one mesh */
export function softMesh(fill, quality = 'high') { const k = new Kit(quality); fill(k); return k.f.n ? softOf(k) : null; }

export const makeClutter = (o) => finish(clutterSteps(o));
/** the same a few things at a time, for a map that is built while somebody drives */
export function* clutterSteps({ items = [], quality = 'high', seed = 1, cell = 90 } = {}) {
  const art = sheet(); solidM ||= propMaterial(art.tex); steamM ||= steamMaterial();
  const group = new THREE.Group(); group.name = 'clutter'; const ids = {}, cells = new Map();
  for (const o of items) if (o.kind === 'pole' && o.id) ids[o.id] = { x: o.x || 0, y: o.y || 0, z: o.z || 0, h: o.h || 0, H: o.H ?? 11.2 };
  for (const [i, o] of items.entries()) {
    const f = ITEMS[o.kind]; if (!f) continue; const p = o.kind === 'cables' ? ids[o.from] || { x: 0, z: 0 } : o, key = `${Math.round((p.x || 0) / cell)},${Math.round((p.z || 0) / cell)}`; if (!cells.has(key)) cells.set(key, new Kit(quality));
    const k = cells.get(key); k.r = dice(seed * 131 + (o.seed ?? i) * 7 + 1); if (o.kind === 'cables') f(k, o, ids); else k.b.at(o.x || 0, o.y || 0, o.z || 0, o.h || 0, () => { f(k, o); const s = STAND[o.kind]; if (s) k.shade(0, 0, s[0], s[1], 0.75); }, 0, 0, o.s || 1);
    yield;
  }
  for (const k of cells.values()) {
    yield; if (k.b.v) group.add(new THREE.Mesh(k.b.geometry(), solidM));
    if (k.f.n) group.add(softOf(k));
    if (k.puffs.length) {
      const g = new THREE.InstancedBufferGeometry(), q = new THREE.PlaneGeometry(1, 1); g.index = q.index; g.setAttribute('position', q.attributes.position); g.setAttribute('iP', new THREE.InstancedBufferAttribute(new Float32Array(k.puffs.flatMap((p) => p.slice(0, 4))), 4)); g.setAttribute('iQ', new THREE.InstancedBufferAttribute(new Float32Array(k.puffs.flatMap((p) => p.slice(4))), 4)); g.instanceCount = k.puffs.length;
      const bx = new THREE.Box3(); for (const p of k.puffs) { bx.expandByPoint(W.set(p[0] - 2, p[1], p[2] - 2)); bx.expandByPoint(W.set(p[0] + 4, p[1] + p[5] + 1, p[2] + 2)); } g.boundingSphere = bx.getBoundingSphere(new THREE.Sphere()); const m = new THREE.Mesh(g, steamM); m.renderOrder = 7; group.add(m);
    }
  }
  return {
    group, update() {}, // the shared clock (U.uTime) moves everything
    /** hold every signal, or let them run. The other street always shows the opposite */
    setSignal(s) { signal.uSig.value.x = { auto: 0, green: 1, amber: 2, red: 3 }[s] ?? 0; },
    dispose() { group.traverse((o) => o.geometry?.dispose()); group.removeFromParent(); },
    get stats() { return count(group); },
  };
}
// one of anything, for a quick look or a lone prop
const one = (kind) => (o = {}) => makeClutter({ quality: o.quality, seed: o.seed, items: [{ ...o, kind }] });
export const makeVending = one('vending'), makeSignal = one('signal'), makeLamp = one('lamp'), makePole = one('pole'), makeTree = one('tree'), makeSteam = one('steam'), makeLanterns = one('lanterns'), makeRail = one('rail'), makeCones = one('cones'), makePlanter = one('planter');
