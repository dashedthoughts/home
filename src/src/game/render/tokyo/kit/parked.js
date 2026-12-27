// Parked things: a car meet under the lamps, taxis at a rank, delivery vans, scooters and bicycles against the rail.
//
//   const lot = makeParked({ rows: [{ from: [x, z], to: [x, z], h, gap: 3, mix: 'street' }], quality: 'high', owners: 0.6 });
//   scene.add(lot.group); lot.update(t, dt, camera);
//
// rows: from, to: where the row runs. gap: metres from one to the next. h: the way every bonnet (or handlebar) points, rotation about y, 0 = +z.
//       mix: 'street' | 'taxi' | 'kei' | 'scooter' | 'bike' | [kinds]. fill 0..1: how many bays are taken. open 0..1: bonnets up. glow 0..1: underglow
// cars: [{ kind, x, z, y, h, paint, glow: '#hex' | false, open, on }] for hand placing. kinds: gt box long coupe hatch cab kei van truck bus scooter bike
// owners 0..1: people about, dressed by people.js. near: metres of full detail
import * as THREE from 'three';
import { shoebox } from '../../marques/yoru.js';
import { SPECS, SLOT, carSteps, buildWheel, buildCaliper, buildTraffic, vehicleMaterial, dress } from '../../vehicles.js';
import { Prop, LIFE, STREET, COMMON, dice, count, lin, smooth } from './life-lib.js';
import { softMesh } from './clutter.js';
import { corners } from '../../grow.js';
import { finish } from '../../batch.js';
import { ask, order } from '../../shop.js';
import { makePeople } from './people.js';

const { PAINT, STRIPE, TRIM, RUBBER, METAL, HEAD, TAIL, DRL, LENS, CALIPER, RIM, LINE, CLOTH } = SLOT;
const slot = (s) => [s, 0, 0];
/** Prop with paint slots instead of colours */
class Slots extends Prop {
  ink2(s) { return this.pen(slot(s)); }
  out() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(this.p.done(), 3)); g.setAttribute('normal', new THREE.BufferAttribute(this.n.done(), 3)); const s = new Float32Array(this.v); for (let i = 0; i < this.v; i++) s[i] = this.c.data[i * 4]; g.setAttribute('aS', new THREE.BufferAttribute(s, 1)); g.setIndex(new THREE.BufferAttribute(corners(this.i, this.v), 1)); return g; }
}
/** many geometries into one: [geometry, matrix?, slot map?] */
function* weld(list) {
  let n = 0, m = 0; for (const [g] of list) { n += g.attributes.position.count; m += g.index.count; }
  const p = new Float32Array(n * 3), nn = new Float32Array(n * 3), s = new Float32Array(n), ix = new Uint32Array(m), v = new THREE.Vector3(); let a = 0, b = 0;
  for (const [g, M, remap] of list) {
    const P = g.attributes.position, N = g.attributes.normal, S = g.attributes.aS, c = P.count; for (let i = 0; i < c; i++) { if (i % 1500 === 1499) yield; v.fromBufferAttribute(P, i); if (M) v.applyMatrix4(M); v.toArray(p, (a + i) * 3); v.fromBufferAttribute(N, i); if (M) v.transformDirection(M); v.toArray(nn, (a + i) * 3); const q = S.getX(i); s[a + i] = remap ? remap(q) : q; }
    for (let i = 0; i < g.index.count; i++) ix[b + i] = g.index.getX(i) + a; a += c; b += g.index.count; yield;
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nn, 3)); g.setAttribute('aS', new THREE.BufferAttribute(s, 1)); g.setIndex(new THREE.BufferAttribute(ix, 1)); return g;
}

// ---------------------------------------------------------------- bodies: the house shapes, and new ones drawn out from them
const stretch = (S, kx, ky, kz, more = {}) => { const z = (a) => a.map(([p, q]) => [p * kz, q]), k = (a, f) => a.map(([p, q]) => [p, q * f]); return { ...S, L: S.L * kz, zf: S.zf * kz, zr: S.zr * kz, hw: k(z(S.hw), kx), ys: k(z(S.ys), ky), yc: k(z(S.yc), ky), roof: k(z(S.roof), ky), cab: k(z(S.cab), kx), cz: S.cz.map((q) => q * kz), screen: S.screen.map((q) => q * kz), roofPanel: S.roofPanel.map((q) => q * kz), ...more }; };
const BODY = {
  gt: SPECS.wedge, box: shoebox,
  long: stretch(shoebox, 1.02, 0.95, 1.07, { sill: 0.13 }),
  coupe: { ...stretch(SPECS.sedan, 1.02, 0.9, 0.97), sill: 0.14, wr: 0.33, tw: 0.25, tail0: 0.24, nose0: 0.15, bulge: 0.13, roof: [[-0.86, 0.835], [-0.4, 1.1], [-0.05, 1.205], [0.4, 1.225], [0.85, 1.16], [1.35, 1.0], [1.8, 0.89]], cab: [[-0.86, 0.68], [-0.3, 0.76], [0.6, 0.75], [1.8, 0.55]], cz: [-0.86, 1.8], screen: [-0.83, -0.12], roofPanel: [-0.04, 0.86] },
  hatch: { ...stretch(SPECS.hatch, 1.03, 0.95, 1), sill: 0.14, wr: 0.315, tw: 0.24, nose0: 0.15, tail0: 0.2 },
  cab: { ...stretch(SPECS.sedan, 0.97, 1.04, 0.98), roof: [[-0.98, 0.97], [-0.42, 1.36], [-0.1, 1.49], [0.5, 1.52], [1.02, 1.48], [1.42, 1.24], [1.68, 1.03]], cab: [[-0.98, 0.68], [-0.3, 0.77], [0.8, 0.78], [1.68, 0.66]], cz: [-0.98, 1.68], screen: [-0.95, -0.14], roofPanel: [-0.08, 1.04] },
};
const inv = (c, y) => { for (let i = 0; i < c.length - 1; i++) if (y >= c[i][1] && y <= c[i + 1][1]) return c[i][0] + ((c[i + 1][0] - c[i][0]) * (y - c[i][1])) / (c[i + 1][1] - c[i][1]); return c[0][0]; };
const at = (c, x) => { for (let i = 0; i < c.length - 1; i++) if (x <= c[i + 1][0]) return c[i][1] + ((c[i + 1][1] - c[i][1]) * Math.max(0, x - c[i][0])) / (c[i + 1][0] - c[i][0]); return c[c.length - 1][1]; };

/** characters as little rows of lit cells, for signs no texture reaches */
function letters(b, text, x, y, z, h, s, tilt = 0, flip = 1) {
  const N = 15, c = document.createElement('canvas'), g = c.getContext('2d', { willReadFrequently: true }); c.height = N; g.font = `700 ${N}px "Noto Sans JP", "Hiragino Sans", IPAGothic, sans-serif`; c.width = Math.ceil(g.measureText(text).width) + 1; g.font = `700 ${N}px "Noto Sans JP", "Hiragino Sans", IPAGothic, sans-serif`; g.textBaseline = 'middle'; g.fillStyle = '#fff'; g.fillText(text, 0, N / 2 + 1);
  const D = g.getImageData(0, 0, c.width, N).data, u = h / N, on = (i, j) => D[(j * c.width + i) * 4 + 3] > 115; b.ink2(s);
  b.at(x, y, z, flip > 0 ? Math.PI : 0, () => { for (let j = 0; j < N; j++) for (let i = 0; i < c.width; i++) if (on(i, j)) { let e = i; while (e < c.width && on(e, j)) e++; const x0 = (i - c.width / 2) * u, x1 = (e - c.width / 2) * u, y0 = (N / 2 - j - 1) * u; b.face([x0, y0 + u * 0.1, 0], [x1, y0 + u * 0.1, 0], [x1, y0 + u, 0], [x0, y0 + u, 0]); i = e; } }, tilt);
}

/** cut a mesh along planes [axis, sign, d] (kept inside where sign * p[axis] <= d): [what is outside, what is inside], clean edges */
function* saw(geo, planes, may) {
  const P = geo.attributes.position, N = geo.attributes.normal, S = geo.attributes.aS, I = geo.index, out = [[], []], put = (o, poly) => { for (let i = 1; i < poly.length - 1; i++) o.push(poly[0], poly[i], poly[i + 1]); };
  for (let i = 0; i < I.count; i += 3) {
    if (i % 1500 === 1497) yield; let poly = [0, 1, 2].map((k) => { const v = I.getX(i + k); return [P.getX(v), P.getY(v), P.getZ(v), N.getX(v), N.getY(v), N.getZ(v), S.getX(v)]; }); const mid = (k) => (poly[0][k] + poly[1][k] + poly[2][k]) / 3; if (!may(mid(0), mid(1), mid(2))) { put(out[0], poly); continue; }
    for (const [ax, sg, d] of planes) { const inn = [], off = []; for (let j = 0; j < poly.length; j++) { const a = poly[j], b = poly[(j + 1) % poly.length], da = sg * a[ax] - d, db = sg * b[ax] - d; (da <= 0 ? inn : off).push(a); if ((da < 0 && db > 0) || (da > 0 && db < 0)) { const t = da / (da - db), c = a.map((q, k) => q + (b[k] - q) * t); c[6] = a[6]; inn.push(c); off.push(c); } } if (off.length > 2) put(out[0], off); poly = inn; if (poly.length < 3) break; }
    if (poly.length > 2) put(out[1], poly);
  }
  const both = []; for (const o of out) { yield; const g = new THREE.BufferGeometry(), f = (a, b) => { const w = b - a, l = new Float32Array(o.length * w); for (let i = 0; i < o.length; i++) for (let k = 0; k < w; k++) l[i * w + k] = o[i][a + k]; return new THREE.BufferAttribute(l, w); }; g.setAttribute('position', f(0, 3)); g.setAttribute('normal', f(3, 6)); g.setAttribute('aS', f(6, 7)); yield; g.setIndex([...o.keys()]); both.push(g); } return both;
}
/** cut the bonnet out of a body, hinge it at the screen, and put an engine under it */
function* lift(geo, S, hi) {
  const z0 = -S.L / 2 + 0.34, z1 = S.cz[0] - 0.03, hy = at(S.yc, z1) + 0.01, W = Math.min(at(S.hw, z0), at(S.hw, z1)) * 0.76, half = () => W, [rest, hood] = yield* saw(geo, [[2, -1, -z0], [2, 1, z1], [0, 1, W], [0, -1, W]], (x, y, z) => y > at(S.ys, z) - 0.075);
  yield; const M = new THREE.Matrix4().makeTranslation(0, hy, z1).multiply(new THREE.Matrix4().makeRotationX(0.98)).multiply(new THREE.Matrix4().makeTranslation(0, -hy, -z1)), U = M.clone().multiply(new THREE.Matrix4().makeTranslation(0, -0.03, 0));
  const b = new Slots(), w = half(-1.4) - 0.02, L = z1 - z0, m = (z0 + z1) / 2, y0 = 0.4, top = at(S.yc, m) - 0.05, k = hi ? 12 : 7;
  b.ink2(RUBBER).face([-w, y0, z1], [w, y0, z1], [w, y0, z0], [-w, y0, z0]); b.ink2(TRIM); for (const s of [-1, 1]) b.face([s * w, y0, z0], [s * w, y0, z1], [s * w, top + 0.04, z1], [s * w, top + 0.02, z0]); b.face([-w, y0, z1], [w, y0, z1], [w, top + 0.04, z1], [-w, top + 0.04, z1]); b.face([-w, y0, z0], [w, y0, z0], [w, top - 0.03, z0], [-w, top - 0.03, z0]);
  b.ink2(METAL).box(0, top - 0.13, z0 + 0.09, w * 1.6, 0.2, 0.07, 0.01); b.ink2(TRIM).box(0, top - 0.02, z0 + 0.1, w * 1.7, 0.03, 0.12, 0.008);          // radiator and its shroud
  b.ink2(METAL).box(0, top - 0.24, m + 0.08, 0.42, 0.26, L * 0.56, 0.02); b.ink2(CALIPER).box(-0.06, top - 0.085, m + 0.08, 0.2, 0.1, L * 0.54, 0.03); b.ink2(TRIM).box(-0.06, top - 0.03, m + 0.08, 0.05, 0.02, L * 0.42, 0.006); // block, painted cam cover
  if (hi) for (let i = 0; i < 6; i++) b.ink2(METAL).cyl(-0.13 + (i % 2) * 0.14, top - 0.04, m - L * 0.16 + (i >> 1) * L * 0.18, 0.008, 0.008, 0.02, 5);
  yield; for (let i = 0; i < 4; i++) b.ink2(METAL).bar([[0.08, top - 0.13, m - L * 0.13 + i * L * 0.14], [0.2, top - 0.07, m - L * 0.13 + i * L * 0.14], [0.3, top - 0.1, m - L * 0.13 + i * L * 0.14]], 0.024, 6); b.bar([[0.31, top - 0.1, m - L * 0.2], [0.31, top - 0.1, m + L * 0.36]], 0.05, k, true); // runners and plenum
  b.bar([[0.31, top - 0.1, m - L * 0.2], [0.3, top - 0.09, z0 + 0.32], [0.12, top - 0.1, z0 + 0.22], [-0.24, top - 0.12, z0 + 0.22], [-0.36, top - 0.18, z0 + 0.3]], 0.038, k); b.ink2(METAL).lathe(-0.36, top - 0.27, m - 0.05, [[0.03, 0], [0.1, 0.03], [0.11, 0.1], [0.06, 0.15], [0.05, 0.17]], k); b.ink2(STRIPE).cyl(-0.42, top - 0.17, m + L * 0.3, 0.07, 0.075, 0.15, k);
  b.ink2(STRIPE).bar([[-w + 0.04, top + 0.03, z1 - 0.2], [-0.2, top + 0.045, z1 - 0.17], [0.2, top + 0.045, z1 - 0.17], [w - 0.04, top + 0.03, z1 - 0.2]], 0.02, 6); for (const s of [-1, 1]) b.ink2(METAL).cyl(s * (w - 0.07), top - 0.05, z1 - 0.2, 0.08, 0.07, 0.08, k); // strut brace
  yield; b.ink2(TRIM).box(w - 0.15, top - 0.15, z0 + 0.36, 0.2, 0.2, 0.26, 0.015); b.ink2(DRL).box(-w + 0.12, top - 0.1, z0 + 0.36, 0.12, 0.13, 0.14, 0.02); for (let i = 0; i < 4; i++) b.ink2(i % 2 ? RUBBER : CALIPER).bar([[-0.05, top - 0.04, m - L * 0.14 + i * L * 0.14], [-0.2, top + 0.0, m - L * 0.1 + i * L * 0.13], [-0.34, top - 0.12, m + L * 0.26]], 0.01, 5);
  b.at(0, hy, z1, 0, () => { b.ink2(DRL).box(0, -0.055, -L * 0.45, w * 1.1, 0.014, 0.02); b.ink2(TRIM); for (const s of [-1, 1]) b.box(s * w * 0.5, -0.045, -L * 0.45, 0.03, 0.02, L * 0.8); b.box(0, -0.045, -L * 0.75, w * 1.3, 0.02, 0.03); }, 0.98);
  b.ink2(METAL).bar([[w - 0.05, top, z0 + 0.1], [w * 0.75, hy + Math.sin(0.98) * L * 0.62 - 0.03, z1 - Math.cos(0.98) * L * 0.62]], 0.008, 5);
  yield; return yield* weld([[rest], [hood, M], [hood, U, () => TRIM], [b.out()]]);
}

/** at this coarseness the paint pokes through lamps laid on it: stand them off a little */
function proud(geo, level, all = 0) { const g = geo.clone(), P = g.attributes.position, N = g.attributes.normal, S = g.attributes.aS, k = level === 2 ? 1 : 1.7; for (let i = 0; i < P.count; i++) { const s = S.getX(i), x = P.getX(i), y = P.getY(i) - 0.55, z = P.getZ(i), out = N.getX(i) * x * 1.5 + N.getY(i) * y + N.getZ(i) * z < 0 ? -1 : 1, d = out * (all ? all * 0.012 : s === LENS ? 0.012 : s === HEAD || s === TAIL ? 0.02 : s === DRL ? 0.022 : 0) * k; if (d) P.setXYZ(i, P.getX(i) + N.getX(i) * d, P.getY(i) + N.getY(i) * d, P.getZ(i) + N.getZ(i) * d); } return g; }

const WH = { gt: 'gt', box: 'box', long: 'box', coupe: 'gt', hatch: 'gt', cab: 'gt' };
export function* carGeometry(kind, level, open) { // level 2 near, 1 middle, 0 far
  const S = BODY[kind], q = [0.18, 0.36, 0.55][level], c = yield* carSteps(S, q, { driver: false }), list = []; yield; let body = proud(c.body, level); yield; const cab = kind === 'cab';
  if (open) body = yield* lift(body, S, level === 2); const drop = cab ? 0 : 0.035, D = new THREE.Matrix4().makeTranslation(0, -drop, 0); list.push([body, D, (s) => (s === RIM ? METAL : s)], [proud(c.glass, level, level ? 0.45 : 1), D, () => LENS]);
  const st = cab ? 0 : { gt: 0.42, box: -0.36, long: 0.3, coupe: 0.46, hatch: -0.3 }[kind], camber = cab ? 0 : 0.06, wq = [0, 0.18, 0.55][level];
  yield; if (level) { const wg = buildWheel(c.wr, c.tw, wq, WH[kind]), cg = level === 2 && !cab ? buildCaliper(c.wr, c.tw) : null; yield; const E = new THREE.Euler(), Q = new THREE.Quaternion(), one = new THREE.Vector3(1, 1, 1); for (const [x, y, z, sg] of c.wheels) { E.set(0.4 + z, (sg < 0 ? Math.PI : 0) + (z < 0 ? st : 0), z < 0 ? 0 : 0, 'YXZ'); const M = new THREE.Matrix4().makeTranslation(x + sg * (cab ? 0 : 0.018), y, z).multiply(new THREE.Matrix4().makeRotationZ(sg * camber)).multiply(new THREE.Matrix4().compose(new THREE.Vector3(), Q.setFromEuler(E), one)); list.push([wg, M]); if (cg) { E.x = 0; list.push([cg, new THREE.Matrix4().makeTranslation(x + sg * 0.018, y, z).multiply(new THREE.Matrix4().makeRotationZ(sg * camber)).multiply(new THREE.Matrix4().makeRotationFromEuler(E))]); } } }
  yield; const b = new Slots(), ys = (z) => at(S.ys, z) - drop, seg = [6, 8, 14][level]; if (!level) for (const [x, y, z, sg] of c.wheels) b.at(x, y, z, 0, () => { b.ink2(RUBBER).lathe(0, 0, 0, [[c.wr, -c.tw / 2], [c.wr, c.tw / 2]], 10); const Y = -sg * (c.tw / 2 + 0.006), R = c.wr * 0.74; b.ink2(RIM); for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2 + z, o = (e, q) => [Math.cos(a + e) * R * q, Y, Math.sin(a + e) * R * q]; b.face(...(sg < 0 ? [o(-0.6, 0.12), o(-0.2, 1), o(0.2, 1), o(0.6, 0.12)] : [o(0.6, 0.12), o(0.2, 1), o(-0.2, 1), o(-0.6, 0.12)])); } }, 0, Math.PI / 2);
  const Z1 = S.L / 2;
  if (kind === 'coupe') { // a ducktail and a tall wing on swan necks, side skirts, a lip
    b.ink2(TRIM); b.box(0, 1.17, Z1 - 0.16, 1.62, 0.022, 0.26, 0.008); for (const s of [-1, 1]) { b.box(s * 0.815, 1.13, Z1 - 0.14, 0.014, 0.17, 0.32, 0.005); b.bar([[s * 0.42, ys(Z1 - 0.35), Z1 - 0.36], [s * 0.42, 1.13, Z1 - 0.34], [s * 0.42, 1.19, Z1 - 0.22]], 0.013, 5); b.box(s * (at(S.hw, 0) - 0.02), S.sill - drop - 0.01, 0, 0.09, 0.03, 1.9, 0.01); } b.box(0, 0.09, -Z1 + 0.15, 1.22, 0.022, 0.3, 0.008);
    b.ink2(METAL); for (const s of [-1, 1]) b.at(s * 0.52, 0.27, Z1 - 0.02, 0, () => b.lathe(0, 0, 0, [[0.05, 0], [0.055, 0.12], [0.045, 0.12], [0.04, 0.03]], seg, { cap: false }), Math.PI / 2);
    b.ink2(STRIPE).face([-0.2, at(S.yc, -Z1 + 0.5) - drop + 0.03, -Z1 + 0.5], [-0.05, at(S.yc, -Z1 + 0.5) - drop + 0.035, -Z1 + 0.5], [-0.05, at(S.yc, -1.0) - drop + 0.035, -1.0], [-0.2, at(S.yc, -1.0) - drop + 0.03, -1.0]);
  } else if (kind === 'hatch') { b.ink2(TRIM).box(0, at(S.roof, 1.5) - drop + 0.03, 1.66, 1.18, 0.024, 0.34, 0.01); b.box(0, 0.09, -Z1 + 0.14, 1.16, 0.022, 0.28, 0.008); for (const s of [-1, 1]) { b.box(s * (at(S.hw, 0) - 0.02), S.sill - drop - 0.01, 0, 0.08, 0.03, 1.7, 0.01); b.ink2(DRL).at(s * 0.52, 0.42, -Z1 - 0.1, 0, () => b.lathe(0, 0, 0, [[0.07, -0.02], [0.07, 0.01]], seg), Math.PI / 2); b.ink2(TRIM); } b.ink2(METAL).at(0.45, 0.25, Z1, 0, () => b.lathe(0, 0, 0, [[0.06, 0], [0.065, 0.12], [0.05, 0.12]], seg, { cap: false }), Math.PI / 2); }
  else if (cab) { // the lantern on the roof, the red word in the screen, a band down the side, mirrors out on the wings
    const ry = at(S.roof, 0.2) + 0.012; b.ink2(DRL).lathe(0, ry, 0.2, [[0.001, 0], [0.19, 0.0], [0.2, 0.03], [0.17, 0.12], [0.1, 0.165], [0.001, 0.17]], [8, 10, 18][level]); b.ink2(STRIPE).lathe(0, ry - 0.005, 0.2, [[0.23, 0], [0.23, 0.02], [0.2, 0.03]], [8, 10, 18][level]);
    if (level === 2) { const gz = inv(S.roof, 1.2); b.ink2(TRIM).at(-0.42, 1.12, gz - 0.13, 0, () => b.box(0, 0, 0, 0.42, 0.18, 0.012), 0.62); letters(b, '空車', -0.42, 1.125, gz - 0.15, 0.15, LINE, -0.62); letters(b, 'タクシー', 0, ry + 0.075, 0.2 - 0.2, 0.085, RUBBER, 0.25); letters(b, 'タクシー', 0, ry + 0.075, 0.2 + 0.2, 0.085, RUBBER, 0.25, -1); }
    for (const s of [-1, 1]) { b.ink2(STRIPE); const x = (z) => s * (at(S.hw, z) + 0.006); for (let i = 0, n = 10; i < n; i++) { const a = -1.0 + (i / n) * 2.0, e = -1.0 + ((i + 1) / n) * 2.0, w = [x(a), x(e)]; b.face([w[0], 0.6, a], [w[1], 0.6, e], [w[1], 0.68, e], [w[0], 0.68, a]); } b.ink2(TRIM).bar([[s * 0.72, ys(-1.45), -1.5], [s * 0.78, ys(-1.45) + 0.17, -1.52]], 0.01, 5); b.box(s * 0.79, ys(-1.45) + 0.2, -1.52, 0.13, 0.1, 0.05, 0.02); }
  }
  yield; if (b.v) list.push([b.out()]); return { geo: yield* weld(list), L: S.L, W: at(S.hw, S.zr), lamps: { head: c.lamps.head, tail: c.lamps.tail } };
}

// ---------------------------------------------------------------- a kei van: a tall small box, all corners rounded
function keiGeometry(level) {
  const b = new Slots(), W = 0.74, z0 = -1.68, z1 = 1.68, y0 = 0.26, H = 1.86, hi = level === 2, seg = [7, 10, 18][level], n = [5, 8, 14][level];
  // the outline from front bumper over the roof to the tail, and how far in the corners tuck
  const PR = [[z0 + 0.05, y0], [z0, 0.42], [z0 + 0.005, 0.72], [z0 + 0.06, 0.92], [z0 + 0.32, 1.42], [z0 + 0.52, 1.74], [z0 + 0.68, 1.83], [z0 + 1.0, H], [0.4, H + 0.01], [z1 - 0.25, H - 0.01], [z1 - 0.1, H - 0.06], [z1 - 0.03, 1.7], [z1, 1.0], [z1 - 0.01, 0.42], [z1 - 0.05, y0]];
  const wide = (y) => W * (1 - 0.1 * smooth(0.95, H, y) - 0.03 * smooth(0.5, y0, y)), us = lin(-1, 1, [5, 7, 11][level]), RR = 0.09;
  const s0 = b.v; b.ink2(PAINT); // over the top
  PR.forEach(([z, y], i) => { const a = PR[Math.max(0, i - 1)], c = PR[Math.min(PR.length - 1, i + 1)]; let ny = -(c[0] - a[0]), nz = c[1] - a[1]; const l = Math.hypot(ny, nz); ny /= -l; nz /= -l; for (const u of us) { const e = Math.max(0, (Math.abs(u) - 0.86) / 0.14), t = RR * (1 - Math.sqrt(1 - e * e * 0.96)); b.vert(u * wide(y), y - ny * t, z - nz * t, Math.sign(u) * e * 0.9, ny * (1 - e * 0.5), nz * (1 - e * 0.5)); } });
  for (let i = 0; i < PR.length - 1; i++) for (let j = 0; j < us.length - 1; j++) { const q = s0 + i * us.length + j; b.i.push(q, q + 1, q + us.length + 1, q, q + us.length + 1, q + us.length); }
  const front = (y) => { for (let i = 0; i < 7; i++) if (y <= PR[i + 1][1]) return PR[i][0] + ((PR[i + 1][0] - PR[i][0]) * (y - PR[i][1])) / (PR[i + 1][1] - PR[i][1]); return z0 + 1; }, back = (y) => { for (let i = PR.length - 1; i > 8; i--) if (y <= PR[i - 1][1]) return PR[i][0] + ((PR[i - 1][0] - PR[i][0]) * (y - PR[i][1])) / (PR[i - 1][1] - PR[i][1]); return z1 - 0.2; };
  const rows = [y0, 0.42, 0.6, 0.72, 0.95, 1.2, 1.5, 1.7, 1.8]; for (const s of [-1, 1]) { const k = b.v; rows.forEach((y) => { for (let j = 0; j <= n; j++) { const a = front(y) + RR * 0.9, c = back(y) - RR * 0.9, z = a + ((c - a) * j) / n; b.vert(s * (wide(y) + 0.002), y, z, s, 0.12, 0); } }); for (let i = 0; i < rows.length - 1; i++) for (let j = 0; j < n; j++) { const q = k + i * (n + 1) + j; b.i.push(q, q + 1, q + n + 2, q, q + n + 2, q + n + 1); } }
  const X = (y) => wide(y) + 0.008; // side glass, doors, wheels, arches
  for (const s of [-1, 1]) { b.ink2(LENS); for (const [a0, a1, t0, t1] of [[-1.18, -0.52, -0.86, -0.52], [-0.44, 0.42, -0.44, 0.42], [0.5, 1.5, 0.5, 1.45]]) b.face([s * X(1.05), 1.05, a0], [s * X(1.05), 1.05, a1], [s * X(1.62), 1.62, t1], [s * X(1.62), 1.62, t0]); b.ink2(RUBBER); for (const z of [-0.48, 0.46]) b.face([s * X(0.4), 0.4, z], [s * X(0.4), 0.4, z + 0.012], [s * X(1.7), 1.7, z + 0.012], [s * X(1.7), 1.7, z]); b.face([s * X(0.93), 0.93, -0.44], [s * X(0.93), 0.93, 1.5], [s * X(0.93), 0.955, 1.5], [s * X(0.93), 0.955, -0.44]);
    b.ink2(TRIM).box(s * 0.755, 0.86, -0.62, 0.02, 0.03, 0.12); b.box(s * 0.755, 0.86, -0.3, 0.02, 0.03, 0.12); b.box(s * 0.86, 1.12, -1.2, 0.1, 0.2, 0.07, 0.02); b.bar([[s * 0.72, 1.04, -1.18], [s * 0.86, 1.08, -1.2]], 0.012, 4);
    for (const z of [-1.18, 1.12]) b.at(s * 0.695, 0.275, z, 0, () => { b.ink2(RUBBER).lathe(0, 0, 0, [[0.2, -0.075], [0.265, -0.07], [0.275, -0.04], [0.275, 0.04], [0.265, 0.07], [0.2, 0.075]], seg); b.ink2(METAL).lathe(0, 0, 0, s < 0 ? [[0.19, 0.06], [0.17, 0.072], [0.06, 0.08]] : [[0.06, -0.08], [0.17, -0.072], [0.19, -0.06]], seg); }, 0, Math.PI / 2);
    for (const z of [-1.18, 1.12]) { b.ink2(RUBBER); const k = b.v, m = 12; b.vert(s * (X(0.4) + 0.001), 0.28, z, s, 0, 0); for (let i = 0; i <= m; i++) { const a = -0.05 + ((Math.PI + 0.1) * i) / m; b.vert(s * (X(0.4) + 0.001), 0.28 + Math.sin(a) * 0.33, z + Math.cos(a) * 0.33, s, 0, 0); if (i) b.i.push(k, k + i, k + i + 1); } }
    b.ink2(LENS).box(s * 0.55, 0.76, z0 + 0.015, 0.27, 0.19, 0.06, 0.03); b.ink2(HEAD).box(s * 0.55, 0.77, z0 - 0.012, 0.16, 0.1, 0.03, 0.02); b.ink2(TAIL).box(s * 0.66, 0.98, z1 - 0.005, 0.09, 0.34, 0.04, 0.012); }
  const f2 = (y, x) => [x, y, front(y) - 0.012]; b.ink2(LENS); { const ys = [1.0, 1.14, 1.28, 1.42, 1.54, 1.66], q = (y) => 0.63 - (y - 1) * 0.12; for (let i = 0; i < 5; i++) b.face(f2(ys[i], q(ys[i])), f2(ys[i], -q(ys[i])), f2(ys[i + 1], -q(ys[i + 1])), f2(ys[i + 1], q(ys[i + 1]))); } b.face([-0.56, 1.06, z1 + 0.004], [0.56, 1.06, z1 + 0.004], [0.53, 1.62, z1 - 0.022], [-0.53, 1.62, z1 - 0.022]);
  b.ink2(TRIM).box(0, 0.4, z0 + 0.03, 1.36, 0.2, 0.1, 0.03); b.box(0, 0.4, z1 - 0.03, 1.36, 0.18, 0.1, 0.03); b.ink2(METAL).box(0, 0.42, z0 - 0.03, 0.33, 0.165, 0.01); b.box(0, 0.8, z1 + 0.008, 0.33, 0.165, 0.01); b.ink2(TRIM); for (const x of [-0.3, 0.12]) b.bar([[x - 0.05, 1.03, front(1.03) - 0.03], [x + 0.32, 1.1, front(1.1) - 0.03]], 0.008, 4);
  if (hi) for (const x of [-0.5, 0, 0.5]) { b.ink2(METAL).bar([[x, H + 0.07, -0.7], [x, H + 0.07, 1.3]], 0.012, 5); b.bar([[-0.6, H + 0.06, x * 1.6 + 0.3], [0.6, H + 0.06, x * 1.6 + 0.3]], 0.014, 5); }
  b.ink2(RUBBER).face([-0.68, 0.25, z1 - 0.1], [0.68, 0.25, z1 - 0.1], [0.68, 0.25, z0 + 0.1], [-0.68, 0.25, z0 + 0.1]);
  return { geo: b.out(), L: 3.36, W, lamps: { head: [[0.55, 0.77, z0]], tail: [[0.66, 0.98, z1]] } };
}
// ---------------------------------------------------------------- two wheels
function scooterGeometry(level) {
  const b = new Slots(), k = [6, 8, 14][level], n = [8, 12, 22][level], R = 0.215, zf = -0.62, zr = 0.6;
  for (const z of [zf, zr]) { b.ink2(RUBBER).ring(0, R, z, R - 0.045, 0.045, 'x', n, level === 2 ? 8 : 5); b.ink2(METAL).at(0, R, z, 0, () => b.lathe(0, 0, 0, [[0.13, -0.03], [0.14, 0], [0.13, 0.03]], k), 0, Math.PI / 2); }
  const body = (pts, s, sec = k) => { b.ink2(s); const s0 = b.v, P = pts.map((p) => new THREE.Vector3(p[0], p[1], p[2])); pts.forEach((p, i) => { const a = P[Math.max(0, i - 1)], c = P[Math.min(P.length - 1, i + 1)], T = c.clone().sub(a).normalize(), U = new THREE.Vector3().crossVectors(T, new THREE.Vector3(1, 0, 0)).normalize(); for (let j = 0; j <= sec; j++) { const g = (j / sec) * Math.PI * 2, cx = Math.cos(g), sy = Math.sin(g), q = 0.8, x = Math.sign(cx) * Math.abs(cx) ** q * p[3], y = Math.sign(sy) * Math.abs(sy) ** q * p[4]; b.vert(p[0] + x, p[1] + U.y * y, p[2] + U.z * y, cx / p[3] * 0.1, U.y * sy, U.z * sy); } }); for (let i = 0; i < pts.length - 1; i++) for (let j = 0; j < sec; j++) { const q = s0 + i * (sec + 1) + j; b.i.push(q, q + 1, q + sec + 2, q, q + sec + 2, q + sec + 1); } };
  body([[0, 0.26, -0.33, 0.12, 0.03], [0, 0.4, -0.38, 0.17, 0.045], [0, 0.66, -0.47, 0.18, 0.055], [0, 0.86, -0.5, 0.13, 0.06], [0, 0.95, -0.5, 0.04, 0.03]], PAINT); body([[0, 0.46, zf - 0.22, 0.03, 0.01], [0, 0.47, zf - 0.02, 0.075, 0.03], [0, 0.45, zf + 0.2, 0.07, 0.02]], PAINT); // shield, front guard
  body([[0, 0.23, -0.34, 0.13, 0.03], [0, 0.22, 0.0, 0.15, 0.035], [0, 0.24, 0.16, 0.14, 0.05]], TRIM); body([[0, 0.3, 0.12, 0.09, 0.05], [0, 0.48, 0.22, 0.15, 0.16], [0, 0.55, 0.5, 0.16, 0.13], [0, 0.6, 0.82, 0.1, 0.07], [0, 0.62, 0.92, 0.03, 0.02]], PAINT);
  body([[0, 0.71, 0.1, 0.08, 0.03], [0, 0.745, 0.25, 0.135, 0.05], [0, 0.76, 0.5, 0.14, 0.05], [0, 0.77, 0.75, 0.1, 0.035], [0, 0.77, 0.8, 0.02, 0.01]], CLOTH); b.ink2(METAL).bar([[0.07, 0.62, -0.5], [0.07, R, zf]], 0.018, 5); b.bar([[-0.07, 0.62, -0.5], [-0.07, R, zf]], 0.018, 5); b.ink2(METAL).bar([[0.13, 0.24, 0.3], [0.15, 0.27, 0.6], [0.15, 0.32, 0.86]], [0.03, 0.045, 0.045], k, true); b.ink2(TRIM).box(-0.11, 0.25, 0.45, 0.09, 0.15, 0.45, 0.03);
  b.ink2(RUBBER).bar([[-0.34, 0.98, -0.36], [-0.2, 0.99, -0.44], [0, 0.97, -0.49], [0.2, 0.99, -0.44], [0.34, 0.98, -0.36]], 0.016, 5); body([[0, 0.9, -0.56, 0.04, 0.03], [0, 0.95, -0.55, 0.11, 0.07], [0, 1.03, -0.48, 0.07, 0.03]], PAINT); b.ink2(HEAD).at(0, 0.945, -0.625, 0, () => b.lathe(0, 0, 0, [[0.06, -0.015], [0.05, 0.012]], k), Math.PI / 2); b.ink2(TAIL).box(0, 0.6, 0.93, 0.13, 0.05, 0.03, 0.012); b.ink2(METAL).box(0, 0.45, 0.92, 0.17, 0.12, 0.008);
  for (const s of [-1, 1]) { b.ink2(TRIM).bar([[s * 0.24, 0.99, -0.43], [s * 0.3, 1.2, -0.42]], 0.006, 4); b.ink2(LENS).at(s * 0.31, 1.24, -0.42, 0, () => b.lathe(0, 0, 0, [[0.055, -0.01], [0.055, 0.01]], k), Math.PI / 2); } b.ink2(STRIPE).box(0, 0.96, 0.86, 0.34, 0.3, 0.32, 0.035); b.ink2(TRIM).box(0, 0.8, 0.8, 0.2, 0.03, 0.3); b.ink2(METAL).bar([[-0.08, 0.2, 0.18], [-0.22, 0.015, 0.24]], 0.012, 5);
  return { geo: b.out(), L: 1.75, W: 0.3, lamps: { head: [], tail: [] }, slim: 1 };
}
function bikeGeometry(level) {
  const b = new Slots(), hi = level === 2, n = [10, 16, 28][level], sec = [3, 4, 6][level], R = 0.335, zf = -0.57, zr = 0.52, bar = (p, r, s = sec) => b.bar(p, r, s);
  for (const z of [zf, zr]) { b.ink2(RUBBER).ring(0, R, z, R - 0.016, 0.016, 'x', n, sec); b.ink2(METAL).ring(0, R, z, R - 0.036, 0.009, 'x', n, 4); if (level) for (let i = 0; i < (hi ? 14 : 7); i++) { const a = (i / (hi ? 14 : 7)) * Math.PI * 2; b.ink2(METAL).bar([[i % 2 ? 0.02 : -0.02, R, z], [0, R + Math.sin(a) * (R - 0.04), z + Math.cos(a) * (R - 0.04)]], 0.0022, 3); } b.ink2(METAL).at(0, R, z, 0, () => b.lathe(0, 0, 0, [[0.022, -0.045], [0.022, 0.045]], 6), 0, Math.PI / 2); }
  b.ink2(PAINT); bar([[0, 0.76, -0.42], [0, 0.56, -0.24], [0, 0.36, 0.0], [0, 0.29, 0.1]], 0.02); if (hi) bar([[0, 0.7, -0.44], [0, 0.48, -0.26], [0, 0.33, -0.02]], 0.012); bar([[0, 0.29, 0.1], [0, 0.6, 0.2]], 0.017); bar([[0, 0.66, -0.45], [0, 0.82, -0.4]], 0.021); for (const s of [-0.045, 0.045]) { bar([[s * 0.3, 0.56, 0.19], [s, R, zr]], 0.009); bar([[s * 0.6, 0.29, 0.12], [s, R, zr]], 0.01); bar([[s * 0.7, 0.67, -0.45], [s, 0.52, -0.49], [s, R, zf]], 0.011); }
  b.ink2(METAL); bar([[0, 0.58, 0.19], [0, 0.82, 0.27]], 0.012); bar([[0, 0.8, -0.4], [0, 0.96, -0.36]], 0.012); bar([[-0.27, 0.99, -0.16], [-0.27, 1.0, -0.26], [-0.12, 1.0, -0.37], [0, 0.97, -0.37], [0.12, 1.0, -0.37], [0.27, 1.0, -0.26], [0.27, 0.99, -0.16]], 0.011); for (const [z, a0, a1] of [[zf, 0.35, 2.4], [zr, 0.1, 2.6]]) { const p = lin(0, 1, hi ? 12 : 6).map((t) => { const a = a0 + (a1 - a0) * t; return [0, R + Math.sin(a) * (R + 0.022), z + Math.cos(a) * (R + 0.022)]; }); for (const s of [-0.02, 0.02]) for (let i = 0; i < p.length - 1; i++) if (s > 0) b.face([-0.026, p[i][1], p[i][2]], [0.026, p[i][1], p[i][2]], [0.026, p[i + 1][1], p[i + 1][2]], [-0.026, p[i + 1][1], p[i + 1][2]]); }
  b.ink2(RUBBER); for (const s of [-1, 1]) bar([[s * 0.27, 0.99, -0.15], [s * 0.27, 0.985, -0.05]], 0.016, 6); b.ink2(CLOTH).box(0, 0.86, 0.31, 0.19, 0.055, 0.17, 0.025); b.box(0, 0.86, 0.19, 0.07, 0.045, 0.16, 0.02); b.ink2(TRIM).box(0.05, 0.3, 0.32, 0.02, 0.09, 0.46, 0.008); b.ink2(METAL); bar([[0.07, 0.29, 0.1], [0.08, 0.14, 0.16]], 0.009); bar([[-0.07, 0.29, 0.1], [-0.08, 0.44, 0.04]], 0.009); b.ink2(RUBBER).box(0.13, 0.14, 0.16, 0.09, 0.02, 0.07); b.box(-0.13, 0.44, 0.04, 0.09, 0.02, 0.07);
  b.ink2(METAL); for (const s of [-0.06, 0, 0.06]) bar([[s, 0.7, 0.32], [s, 0.7, 0.72]], 0.006, 4); for (const s of [-0.05, 0.05]) bar([[s, 0.7, 0.62], [s, R, zr]], 0.006, 4); bar([[-0.05, R, zr], [-0.17, 0.012, zr + 0.1], [0.17, 0.012, zr + 0.1], [0.05, R, zr]], 0.008, 4);
  { const y = [0.72, 0.82, 0.92, 0.99], w = [0.13, 0.145, 0.16, 0.172], d = [0.09, 0.1, 0.115, 0.125], z = -0.6, box = (i, r) => bar([[-w[i], y[i], z - d[i]], [w[i], y[i], z - d[i]], [w[i], y[i], z + d[i]], [-w[i], y[i], z + d[i]], [-w[i], y[i], z - d[i]]], r, 4); box(0, 0.004); box(3, 0.008); if (level) { box(1, 0.003); box(2, 0.003); const m = hi ? 7 : 4; for (let i = 0; i <= m; i++) { const t = (i / m) * 2 - 1; for (const s of [-1, 1]) { bar([[t * w[0], y[0], z + s * d[0]], [t * w[3], y[3], z + s * d[3]]], 0.0026, 3); bar([[s * w[0], y[0], z + t * d[0]], [s * w[3], y[3], z + t * d[3]]], 0.0026, 3); } bar([[t * w[0], y[0], z - d[0]], [t * w[0], y[0], z + d[0]]], 0.0026, 3); } } }
  b.ink2(HEAD).at(0, 0.66, -0.55, 0, () => b.lathe(0, 0, 0, [[0.032, -0.02], [0.02, 0.04]], 8), Math.PI / 2); b.ink2(TAIL).box(0, 0.62, 0.77, 0.05, 0.04, 0.02, 0.008); return { geo: b.out(), L: 1.75, W: 0.26, lamps: { head: [], tail: [] }, slim: 1 };
}

// ---------------------------------------------------------------- paint. One material for everything parked
let fleetM = null;
function fleetMaterial() {
  if (fleetM) return fleetM; const m = vehicleMaterial({ instanced: true }); Object.assign(m.uniforms, { uNeonA: LIFE.uNeonA, uNeonB: LIFE.uNeonB, uShop: LIFE.uShop, uStreet: LIFE.uStreet });
  dress(m, { body: '#888', stripe: '#c9ccd2', trim: '#111', flake: 0.5, line: '#ff2a18' }, { rim: '#9aa0a8', caliper: '#c8141f', cloth: '#1a1a1e' }); m.uniforms.uMt.value[LINE].w = 2.4;
  const sub = (k, a, b) => { if (!m[k].includes(a)) throw new Error('parked.js: the vehicle shader has moved on: ' + a.slice(0, 40)); m[k] = m[k].replace(a, b); };
  sub('vertexShader', 'attribute vec4 aI;', 'attribute vec4 aU; varying vec3 vG; attribute vec4 aI;');
  sub('vertexShader', 'if (k == 0) vC = aI.rgb;', `if (k == 0) vC = aI.rgb; vG = aU.rgb; float hue = floor(aU.w), on = fract(aU.w) * 2.;
          if (k == ${RIM}) vC = hue < 1. ? vec3(.36, .38, .41) : hue < 2. ? vec3(.42, .25, .07) : hue < 3. ? vec3(.62) : hue < 4. ? vec3(.03) : vec3(.2, .06, .03);
          if (k == ${STRIPE}) vC = hue < 1. ? vec3(.6) : hue < 2. ? vec3(.02) : hue < 3. ? vec3(.5, .02, .03) : hue < 4. ? vec3(.62, .4, .02) : vec3(.03, .12, .4);
          if (k == ${HEAD} || k == ${DRL}) { vM.w *= on; vC *= mix(.3, 1., min(1., on)); }`);
  m.fragmentShader = m.fragmentShader.replace(COMMON, STREET); sub('fragmentShader', 'uniform vec3 uRp', 'varying vec3 vG; uniform vec3 uRp');
  const tail = m.fragmentShader.lastIndexOf('gl_FragColor = vec4(fogged(c, vP), 1.);'); if (tail < 0) throw new Error('parked.js: the vehicle shader has moved on');
  m.fragmentShader = m.fragmentShader.slice(0, tail) + `{ Str s = street(vP); float gl = 1. - vM.y; c += alb * lit(s, n, vP.y - uRp.y, .1) * .55 * mix(.4, 1., under) + sheen(s, n, V, gl * .8) * gl * .9 * mix(.3, 1., under); // the street's own colours on the paint
          float h = vP.y - uRp.y; c += vG * (alb * 1.4 + .05 * gl) * (exp(-h * 5.5) * (.35 + .65 * max(0., -n.y)) + .5 * exp(-h * 11.)); }
        ` + m.fragmentShader.slice(tail);
  return (fleetM = m);
}

const PAINTS = { street: ['#0e1a5a', '#c9ccd0', '#7d0a14', '#b8420c', '#1c1e22', '#5a1a8a', '#0c5a4a', '#d8a80c', '#2a6ab0', '#e6e4dc', '#8a8f96', '#8a1644', '#3a4a1a', '#0a0b0d'], taxi: ['#10131c', '#1a2a5a', '#d89a08', '#0d4a34', '#c8c8c4'], kei: ['#d2d4d2', '#c2c8cc', '#8a9aa0', '#d6d0b8', '#5a6a5a'], van: ['#b9bcbe', '#c8c4b4', '#20242a', '#7f8a90', '#c9ccd0'], truck: ['#b9bcbe', '#1c3357', '#c9a227', '#3b4a42'], bus: ['#c9c6b8', '#a9bda6', '#c9b892'], two: ['#c8c4b8', '#7a1420', '#1a3a5a', '#1a1c1f', '#5a7a6a', '#c89a3a', '#d8d8d4'] };
const GLOWS = ['#ff2a8a', '#22c8ff', '#8a3aff', '#2aff9a', '#ff5a1a', '#3a5aff'];
const MIX = { street: ['gt', 'box', 'long', 'coupe', 'hatch', 'coupe', 'box'], taxi: ['cab'], kei: ['kei'], scooter: ['scooter', 'scooter', 'bike'], bike: ['bike', 'bike', 'bike', 'scooter'] };
const plain = (kind) => WORK.includes(kind) || kind === 'kei'; // one model for near and far
const kindLamps = (p) => !WORK.includes(p.kind) || p.on > 0.5; // a lit bus at its stop has its cabin on, not its main beam
const WORK = ['van', 'truck', 'bus'], workGeometry = (kind) => { const t = buildTraffic(kind); return { geo: t.body, L: t.L, W: t.W, lamps: t.lamps, both: 1 }; };
const cache = new Map(), once = (k, f) => { if (!cache.has(k)) cache.set(k, f()); return cache.get(k); };
const shape = (kind, level, open) => once(`${kind}${level}${open ? 'o' : ''}`, () => (kind === 'kei' ? keiGeometry(level) : kind === 'scooter' ? scooterGeometry(level) : kind === 'bike' ? bikeGeometry(level) : WORK.includes(kind) ? workGeometry(kind) : finish(carGeometry(kind, level, open))));
/** model every kind of car once, a step each: for a map that is built while somebody drives */
export function* modelCars(opt) { for (const [k, level, open, id] of forms(opt)) { if (BODY[k] && !cache.has(id)) { const made = yield* order('parked', [k, level, open], () => carGeometry(k, level, open)); once(id, () => made); } else shape(k, level, open); yield; } }
/** they will be wanted: the workshop can begin (shop.js) */
export const askCars = (opt) => { for (const [k, level, open, id] of forms(opt)) if (BODY[k] && !cache.has(id)) ask('parked', k, level, open); };
function forms({ quality = 'high', kinds = ['gt', 'box', 'long', 'coupe', 'hatch'] } = {}) { const l = []; for (const k of kinds) for (const level of [quality === 'high' ? 2 : 1, 0]) for (const open of k === 'gt' || k === 'cab' || plain(k) ? [false] : [false, true]) l.push([k, level, open, `${k}${level}${open ? 'o' : ''}`]); return l; }
export const KINDS = ['gt', 'box', 'long', 'coupe', 'hatch', 'cab', 'kei', 'van', 'truck', 'bus', 'scooter', 'bike'];

export function makeParked({ rows = [], cars = [], quality = 'high', owners = 0, seed = 1, near, lamp = '#ffd9ae', lampLight = 0.75, walls = 0.9, dry = null } = {}) {
  const r = dice(seed * 17 + 5), list = [], people = [], NEAR = near ?? (quality === 'high' ? 26 : quality === 'mid' ? 16 : 9), top = quality === 'high' ? 2 : 1, low = 0, col = new THREE.Color();
  const lin3 = (h) => { col.set(h); return [col.r, col.g, col.b]; };
  function put(c, row = {}) {
    const kind = c.kind, two = kind === 'scooter' || kind === 'bike', street = !two && kind !== 'cab' && kind !== 'kei' && !WORK.includes(kind), open = c.open ?? (street && kind !== 'gt' && r() < (row.open ?? 0.22)), glow = c.glow === false || !street ? null : c.glow || (r() < (row.glow ?? 0.55) ? r.pick(GLOWS) : null);
    const paint = c.paint || r.pick(PAINTS[two ? 'two' : kind === 'cab' ? 'taxi' : kind === 'kei' || WORK.includes(kind) ? kind : 'street']), on = c.on ?? (kind === 'cab' ? 0.9 : street ? (r() < 0.45 ? 0.6 : 0) : 0), g = glow ? lin3(glow) : [0, 0, 0];
    const p = { kind, open: !!open, x: c.x, y: c.y ?? 0, z: c.z, h: c.h ?? 0, paint: lin3(paint), g: g.slice(), glow: g, hasGlow: !!glow, on, hue: kind === 'cab' ? 2 : Math.floor(r() * 5), tail: c.tail ?? (on ? 0.12 : 0), S: shape(kind, top, false) }; list.push(p);
    if (street && r() < (c.owner ?? owners)) stand(p);
  }
  function stand(p) { // someone with their car: leaning on the wing, crouched at a wheel, looking into the engine, or two of them talking
    const c = Math.cos(p.h), s = Math.sin(p.h), F = p.S.L / 2, P = (x, z, h, kind, o = {}) => { for (let f = z; ; f -= 0.3) { const X = p.x + x * c + f * s, Z = p.z - x * s + f * c; if (!dry || dry(X, Z)) return people.push({ x: X, z: Z, y: p.y, h: p.h + h, kind, ...o }); if (f < F + 0.6) return 0; } }, /* nearer to the car while there is no room, or not at all */ W = p.S.W, a = r(), g = r() < 0.5 ? 1 : -1;
    if (p.open) { P(g * (W + 0.32), F - 0.75, -g * 1.75, 'talk'); if (a < 0.7) P(-g * 0.35, F + 0.55, Math.PI + 0.2 * g, r.pick(['filming', 'puffer', 'phone'])); }
    else if (a < 0.4) P(g * (W + 0.27), F * 0.35, g * 1.45, 'lean'); else if (a < 0.55) P(g * (W + 0.62), F * 0.55, -g * 1.5, 'crouch'); else if (a < 0.8) { P(g * 0.5, F + 0.75, r.in(-0.5, 0.2) + g * 0.9, 'talk'); P(g * 1.35, F + 1.0, -g * 1.3, r.pick(['puffer', 'bucket', 'phoneW'])); } else P(r.in(-0.6, 0.6), F + 2.0, Math.PI + r.in(-0.2, 0.2), 'filming');
  }
  for (const R of rows) { const [ax, az] = R.from, [bx, bz] = R.to, L = Math.hypot(bx - ax, bz - az), kinds = Array.isArray(R.mix) ? R.mix : MIX[R.mix || 'street'], two = kinds.every((k) => k === 'bike' || k === 'scooter'), n = Math.max(1, Math.floor(L / (R.gap ?? (two ? 0.62 : 2.9))) + 1); let last = ''; for (let i = 0; i < n; i++) { if (r() > (R.fill ?? 0.92)) continue; const t = n > 1 ? i / (n - 1) : 0.5; let k = r.pick(kinds); if (k === last && kinds.length > 2) k = r.pick(kinds); last = k; const j = two ? 0.1 : 0.035; put({ kind: k, x: ax + (bx - ax) * t + r.in(-j, j), z: az + (bz - az) * t + r.in(-j, j) * 2, y: R.y ?? 0, h: (R.h ?? 0) + r.in(-j, j) * (two ? 1.4 : 1) }, R); } }
  for (const c of cars) put(c);

  const group = new THREE.Group(); group.name = 'parked'; const M0 = fleetMaterial(), all = M0.uniforms, own = {}; for (const k in all) if (!(k in LIFE)) own[k] = all[k]; M0.uniforms = own; const mat = M0.clone(); M0.uniforms = all; // uniforms are copied by clone: only its own, the shared ones stay shared
  for (const k in LIFE) if (all[k]) mat.uniforms[k] = LIFE[k]; const mid = new THREE.Vector3(); for (const p of list) mid.add(new THREE.Vector3(p.x, p.y, p.z)); if (list.length) mid.multiplyScalar(1 / list.length);
  mat.uniforms.uRp.value.copy(mid); mat.uniforms.uRc.value.set(lamp); mat.uniforms.uLamp.value = lampLight; mat.uniforms.uEnv.value.set(walls, 16, 0, 0); mat.uniforms.uRs.value.set(0, 0, 9, 24); if (list[0]) mat.uniforms.uRd.value.set(Math.sin(list[0].h + Math.PI / 2), Math.cos(list[0].h + Math.PI / 2));
  const ball = new THREE.Sphere(mid.clone(), 3), v = new THREE.Vector3(); for (const p of list) ball.radius = Math.max(ball.radius, v.set(p.x, p.y, p.z).distanceTo(mid) + 3);
  const meshes = new Map(), M = new THREE.Matrix4();
  for (const p of list) for (const level of plain(p.kind) ? [low] : [top, low]) { const k = `${p.kind}${level}${p.open ? 'o' : ''}`; if (!meshes.has(k)) meshes.set(k, { kind: p.kind, open: p.open, level, max: 0 }); meshes.get(k).max++; }
  for (const m of meshes.values()) { const base = shape(m.kind, m.level, m.open).geo, g = new THREE.BufferGeometry(); g.setIndex(base.index); for (const a of ['position', 'normal', 'aS']) g.setAttribute(a, base.attributes[a]); m.aI = new THREE.InstancedBufferAttribute(new Float32Array(m.max * 4), 4); m.aU = new THREE.InstancedBufferAttribute(new Float32Array(m.max * 4), 4); g.setAttribute('aI', m.aI); g.setAttribute('aU', m.aU); m.im = new THREE.InstancedMesh(g, mat, m.max); m.im.boundingSphere = ball; m.im.count = 0; group.add(m.im); }
  // shadows, underglow on the wet ground, lamp halos: one more draw
  const soft = softMesh((k) => { for (const p of list) { const S = p.S, w = S.W * 2; k.b.at(p.x, p.y, p.z, p.h, () => {
    if (S.slim) { k.shade(0, 0, 0.5, S.L * 1.02, 0.75); return; } k.shade(0, 0, w * 1.42, S.L * 1.2, 0.6); k.shade(0, 0, w * 1.12, S.L * 1.03, 0.95);
    if (p.hasGlow) { k.pool(0, 0, w * 2.5, S.L * 1.6, p.glow, 0.75); k.pool(0, 0, w * 1.5, S.L * 1.15, p.glow, 0.9); }
    for (const s of [-1, 1]) { if (p.on && kindLamps(p)) for (const h of S.lamps.head.slice(0, 1)) { k.halo(s * h[0], h[1], -h[2] + 0.1, 1.1, '#eaf2ff', 0.3 * p.on); } if (p.on) for (const h of S.lamps.tail.slice(0, 1)) k.halo(s * h[0], h[1], -h[2] - 0.08, 0.8, '#ff1420', 0.3); }
    if (p.on) k.pool(0, S.L / 2 + 2.2, 3.6, 5, '#fff0d8', 0.1 * p.on); if (p.kind === 'cab') k.halo(0, 1.68, -0.2, 1.3, '#fff0d0', 0.26);
  }); } }); if (soft) group.add(soft);
  const crowd = people.length ? makePeople({ people, quality, seed: seed + 9 }) : null; if (crowd) group.add(crowd.group);

  const eye = new THREE.Vector3(1e6, 0, 0), last = new THREE.Vector3(1e9, 0, 0), un = new THREE.Matrix4(); let given = false;
  for (const m of meshes.values()) m.im.onBeforeRender = (_a, _b, cam) => { if (!given && cam.isPerspectiveCamera) eye.setFromMatrixPosition(cam.matrixWorld).applyMatrix4(un.copy(group.matrixWorld).invert()); };
  function sort() {
    last.copy(eye); let other = false; for (const p of list) { const x = p.x - eye.x, z = p.z - eye.z, near = x * x + z * z < NEAR * NEAR && !plain(p.kind); if (near !== p.near) { p.near = near; other = true; } } if (!other) return; // nobody has come near or gone away: the card has it all
    for (const m of meshes.values()) m.n = 0;
    for (const p of list) { const level = p.near ? top : low, m = meshes.get(`${p.kind}${level}${p.open ? 'o' : ''}`), i = m.n++; M.makeRotationY(p.h + Math.PI).setPosition(p.x, p.y, p.z); m.im.setMatrixAt(i, M); m.aI.setXYZW(i, ...p.paint, p.tail); m.aU.setXYZW(i, ...p.g, p.hue + p.on * 0.49); }
    for (const m of meshes.values()) { m.im.count = m.n; m.im.visible = m.n > 0; m.im.instanceMatrix.needsUpdate = m.aI.needsUpdate = m.aU.needsUpdate = true; }
  }
  sort();
  return {
    group, cars: list, crowd,
    update(t, dt = 0, cam = null) { if (cam) { given = true; eye.copy(cam.isCamera ? cam.position : cam).applyMatrix4(un.copy(group.matrixWorld).invert()); } if (last.distanceToSquared(eye) > 4) sort(); crowd?.update(t, dt, cam); },
    dispose() { for (const m of meshes.values()) { m.im.geometry.dispose(); m.im.dispose(); } soft?.geometry.dispose(); crowd?.dispose(); mat.dispose(); group.removeFromParent(); },
    folk: people, get stats() { const o = {}; for (const [k, m] of meshes) o[k] = Math.round(m.im.geometry.index.count / 3); return { cars: list.length, owners: people.length, ...count(group), each: o }; },
  };
}
