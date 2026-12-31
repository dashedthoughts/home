// The one tower of the light world. Everybody sees it from everywhere, and it wears the colour of whoever leads: every seam, every fin and the light
// from its head. With all of that switched off it is still there, a great dark body in front of the haze.
//   const t = tower({ low });   t.group: its foot at the origin, metres, y up, its front looks along +z
//   t.lead(colour)  a new leader: his colour climbs from the foot to the tip in 0.6 s by itself      t.climb(k)  the same by hand, 0..1
//   t.beam(k)       0..1: the shaft shoots out of the head up to the cloud and lights it             t.gate(k)   0..1: the front parts, 34 m wide at 1, white behind it
//   t.update(dt)    once a picture
// It knows nothing of a road or a race. The leaves of the gate, the colour and the shaft are all moved in the shaders: nothing is built again while you ride.
import * as THREE from 'three';
import { COMMON, U } from '../lib.js';

const TAU = Math.PI * 2, SIDE = Math.PI / 3, FACE = Math.cos(SIDE / 2), GATE = 90, TIP = 400, CLOUD = 900;
const mix = (a, b, t) => a + (b - a) * t, frac = (x) => x - Math.floor(x), rnd = (n) => frac(Math.sin(n * 127.1 + 3.7) * 43758.5453);
// three storeys, each with its own channel for the light: from, to, radius below and above, half the channel, its depth, half the seam
const PARTS = [
  { y0: 0, y1: 128, r0: 34, r1: 31, c: 2.7, d: 3.2, w: 0.65, rows: 11, cols: 2 },
  { y0: 128, y1: 268, r0: 24.5, r1: 20, c: 2.1, d: 2.6, w: 0.5, rows: 11, cols: 2 },
  { y0: 268, y1: 388, r0: 14, r1: 9.4, c: 1.5, d: 1.9, w: 0.38, rows: 9, cols: 1 },
];
/** radius (to a corner) of a storey. The first one stands upright as far as the gate goes, so that the gate is 34 m wide from sill to lintel */
const radius = (p, y) => (p.y0 === 0 ? mix(p.r0, p.r1, Math.max(0, (y - GATE - 4) / (p.y1 - GATE - 4))) : mix(p.r0, p.r1, (y - p.y0) / (p.y1 - p.y0)));

/** points for the one body. Every corner: where it is, which way it looks, and what the light needs to know of it.
 *  aA: across the face from its seam, how far out of the face, how deep the seam lies, the heading of the face
 *  aB: across a line of light (metres), half that line, which leaf of the gate it hangs on (-1, 0, 1), what it is (0 body, 1 white hall, 2 edge of a leaf, 3 mouth of the shaft) + a shade of its own below 1 */
class Points {
  p = []; n = []; a = []; b = []; i = []; side = 0; what = 0; seam = 99;
  /** four corners, counter-clockwise seen from outside, each [x, y, z, across, out, line] */
  quad(q, line = 0, shade = 0.5) {
    const [A, B, , D] = q, C = q[2], u = [C[0] - A[0], C[1] - A[1], C[2] - A[2]], v = [D[0] - B[0], D[1] - B[1], D[2] - B[2]], n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...n) || 1, k = this.p.length / 3;
    for (const c of q) { this.p.push(c[0], c[1], c[2]); this.n.push(n[0] / l, n[1] / l, n[2] / l); this.a.push(c[3] ?? 0, c[4] ?? 0, this.seam, this.head ?? 0); this.b.push(c[5] ?? 0, line, this.side, this.what + Math.min(0.98, shade * 0.98)); }
    this.i.push(k, k + 1, k + 2, k, k + 2, k + 3);
  }
  geometry() { const g = new THREE.BufferGeometry(); for (const [k, a, s] of [['position', this.p, 3], ['normal', this.n, 3], ['aA', this.a, 4], ['aB', this.b, 4]]) g.setAttribute(k, new THREE.Float32BufferAttribute(a, s)); g.setIndex(this.i); return g; }
}
/** a frame that stands on a face: across, up, out from the middle of that face */
const on = (head, p) => { const s = Math.sin(head), c = Math.cos(head); return (u, y, d, line = 0) => { const o = radius(p, y) * FACE + d; return [o * s + u * c, y, o * c - u * s, u, d, line]; }; };

function build(low) {
  const m = new Points(), up = (k) => !low || k;
  for (const p of PARTS) for (let f = 0; f < 6; f++) {
    const head = f * SIDE, at = on(head, p), gate = !f && !p.y0; m.head = head; m.seam = p.d; m.what = 0;
    // a storey is cut at the lintel of the gate, so that the two leaves end there
    for (const [lo, hi] of p.y0 ? [[p.y0, p.y1]] : [[0, GATE], [GATE + 0.8, p.y1]]) {
      const leaf = gate && !lo, half = (y) => radius(p, y) / 2, q = (s, a, b, c, d, line, shade) => m.quad(s > 0 ? [a, b, c, d] : [b, a, d, c], line, shade);
      for (const s of [-1, 1]) {
        m.side = leaf ? s : 0; const X = (u) => s * u;
        // the floor of the channel with half the seam on it, its wall, and the skin behind the plates
        q(s, at(0, lo, -p.d, 0), at(X(p.c), lo, -p.d, p.c), at(X(p.c), hi, -p.d, p.c), at(0, hi, -p.d, 0), p.w, 0.3);
        q(s, at(X(p.c), lo, -p.d), at(X(p.c), lo, 0), at(X(p.c), hi, 0), at(X(p.c), hi, -p.d), 0, 0.5);
        q(s, at(X(p.c), lo, -1.1), at(X(half(lo)), lo, -1.1), at(X(half(hi)), hi, -1.1), at(X(p.c), hi, -1.1), 0, 0.15);
        // plates, one storey over the other, no two at the same depth, with a joint you could stand in
        const rows = Math.max(1, Math.round((p.rows * (low ? 0.6 : 1) * (hi - lo)) / (p.y1 - p.y0))), cols = low ? 1 : p.cols;
        for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
          const id = f * 97 + r * 13 + c * 5 + (s > 0 ? 3 : 0) + p.y0, y0 = mix(lo, hi, r / rows) + 0.35, y1 = mix(lo, hi, (r + 1) / rows) - 0.35, d = -[0, 0.35, 0.75, 0][Math.floor(rnd(id) * 4)], e = 0.34, sh = 0.35 + 0.5 * rnd(id + 9);
          const cut = 0.52 + 0.1 * rnd(f * 7 + p.y0), ua = (y) => (c ? mix(p.c, half(y) - 1.3, cut) + 0.3 : p.c + (cols > 1 ? 0 : 0)), ub = (y) => (c || cols < 2 ? half(y) - 1.3 : mix(p.c, half(y) - 1.3, cut) - 0.3);
          const o = [[ua(y0), y0], [ub(y0), y0], [ub(y1), y1], [ua(y1), y1]], w = [[ua(y0) + e, y0 + e], [ub(y0) - e, y0 + e], [ub(y1) - e, y1 - e], [ua(y1) + e, y1 - e]], P = (v, dd) => at(X(v[0]), v[1], dd);
          q(s, P(w[0], d), P(w[1], d), P(w[2], d), P(w[3], d), 0, sh);
          for (let k = 0; k < 4; k++) { const j = (k + 1) % 4; q(s, P(o[k], d - e), P(o[j], d - e), P(w[j], d), P(w[k], d), 0, sh); if (!low && k !== 2) q(s, P(o[k], -1.1), P(o[j], -1.1), P(o[j], d - e), P(o[k], d - e), 0, 0.2); }
        }
        // ribs on the wall of the channel: the seam lights them from the side, and they say how big it is
        if (up(0)) for (let y = lo + 3; y < hi - 2; y += 6) { const a = p.c * 0.62, t = 0.45, z0 = -p.d, z1 = -0.7;
          q(s, at(X(a), y, z1), at(X(p.c), y, z1), at(X(p.c), y + t, z1), at(X(a), y + t, z1)); q(s, at(X(a), y, z0), at(X(a), y, z1), at(X(a), y + t, z1), at(X(a), y + t, z0)); q(s, at(X(a), y + t, z1), at(X(p.c), y + t, z1), at(X(p.c), y + t, z0), at(X(a), y + t, z0)); q(s, at(X(a), y, z0), at(X(p.c), y, z0), at(X(p.c), y, z1), at(X(a), y, z1)); }
        // the other sides of a leaf: six metres thick, white where it meets its brother
        if (leaf) { m.what = 2; q(s, at(0, lo, -7), at(0, lo, -p.d), at(0, hi, -p.d), at(0, hi, -7), 0, 0.5); m.what = 0; q(s, at(X(17), lo, -7), at(0, lo, -7), at(0, hi, -7), at(X(17), hi, -7), 0, 0.2); q(s, at(X(17), lo, -1.1), at(X(17), lo, -7), at(X(17), hi, -7), at(X(17), hi, -1.1), 0, 0.2); q(s, at(0, hi, -1.1), at(X(17), hi, -1.1), at(X(17), hi, -7), at(0, hi, -7), 0, 0.3); }
      }
    }
    // fins: a blade on every corner, wide at the foot, that runs on past the ledge and stands free there
    {
      const ang = head + SIDE / 2, s = Math.sin(ang), c = Math.cos(ang), last = p.y0 > 200, over = last ? TIP - p.y1 : p.y0 ? 17 : 22, T = [1.35, 0.95, 0.65][PARTS.indexOf(p)];
      const out = (y) => (p.y0 ? (last ? 2.1 : 3.2) : 3.6 + 6.4 * (1 - Math.min(1, y / 105)) ** 2), root = (y) => (y > p.y1 ? radius(p, p.y1) - (last ? 5.2 : 1.5) * ((y - p.y1) / over) : radius(p, Math.min(y, p.y1)) - 2), edge = (y) => radius(p, Math.min(y, p.y1)) + out(y) - (last ? 2.6 : 1.2) * Math.max(0, (y - p.y1) / over) ** 2;
      const V = (r, t, y, line = 0) => [r * s + t * c, y, r * c - t * s, 9, 0, line]; m.head = ang; m.seam = 99;
      const cuts = p.y0 ? [p.y0, p.y1, p.y1 + over] : low ? [0, 50, GATE, GATE + 0.8, p.y1, p.y1 + over] : [0, 12, 26, 42, 60, 76, GATE, GATE + 0.8, 108, p.y1, p.y1 + over];
      for (let k = 0; k + 1 < cuts.length; k++) {
        const a = cuts[k], b = cuts[k + 1]; if (b - a < 1) { m.side = 0; continue; } m.side = !p.y0 && b <= GATE && (f === 0 || f === 5) ? (f ? -1 : 1) : 0; const free = a >= p.y1, w = 0.22 + 0.1 * (p.y0 ? 0 : 1);
        m.quad([V(edge(a), -T, a, -T), V(edge(a), T, a, T), V(edge(b), T, b, T), V(edge(b), -T, b, -T)], w, 0.4); // its edge, with a thin line down it
        for (const e of [-1, 1]) { const Q = [V(root(a), e * T, a), V(edge(a), e * T, a), V(edge(b), e * T, b), V(root(b), e * T, b)]; m.quad(e > 0 ? [Q[1], Q[0], Q[3], Q[2]] : Q, 0, 0.45 + 0.2 * (k % 2)); }
        if (free) m.quad([V(root(a), T, a), V(root(a), -T, a), V(root(b), -T, b), V(root(b), T, b)], 0, 0.3);
        if (k + 2 === cuts.length || (!p.y0 && b === GATE)) m.quad([V(root(b), -T, b), V(edge(b), -T, b), V(edge(b), T, b), V(root(b), T, b)], 0, 0.6);
        if (!p.y0 && a === GATE + 0.8) m.quad([V(root(a), T, a), V(edge(a), T, a), V(edge(a), -T, a), V(root(a), -T, a)], 0, 0.6);
      }
      m.side = 0;
    }
  }
  // ledges where it steps in, and the roof: a thick slab that throws a line of light round the whole body, and machines on it
  m.seam = 99;
  const hex = (r, y, k, line = 0) => { const a = k * SIDE - SIDE / 2; return [Math.sin(a) * r, y, Math.cos(a) * r, 9, 0, line]; }, belt = (r0, y0, r1, y1, line = 0, shade = 0.5) => { for (let k = 0; k < 6; k++) { m.head = k * SIDE; const h = Math.hypot(r1 - r0, y1 - y0) / 2; m.quad([hex(r0, y0, k, -h), hex(r0, y0, k + 1, -h), hex(r1, y1, k + 1, h), hex(r1, y1, k, h)], line, shade); } };
  for (const [y, r, inner, w] of [[128, 31, 20, 0.28], [268, 20, 11, 0.22], [388, 9.4, 3.6, 0.16]]) { const o = r + (y > 300 ? 0.8 : 1.8); belt(r, y - 5, o, y - 3.4, 0, 0.35); belt(o, y - 3.4, o, y, w, 0.5); belt(o, y, o - 0.7, y + 0.7, 0, 0.8); belt(o - 0.7, y + 0.7, inner, y + 0.7, 0, 0.55); }
  const box = (x0, x1, y0, y1, z0, z1, shade = 0.5, side = 0) => { m.side = side; const v = (x, y, z) => [x, y, z, 9, 0]; const F = [[v(x0, y0, z1), v(x1, y0, z1), v(x1, y1, z1), v(x0, y1, z1)], [v(x1, y0, z0), v(x0, y0, z0), v(x0, y1, z0), v(x1, y1, z0)], [v(x1, y0, z1), v(x1, y0, z0), v(x1, y1, z0), v(x1, y1, z1)], [v(x0, y0, z0), v(x0, y0, z1), v(x0, y1, z1), v(x0, y1, z0)], [v(x0, y1, z1), v(x1, y1, z1), v(x1, y1, z0), v(x0, y1, z0)]]; for (const q of F) m.quad(q, 0, shade); m.side = 0; };
  if (!low) for (const [y, r] of [[128.7, 27.3], [268.7, 16.6]]) for (let k = 0; k < 18; k++) { const a = (k / 18) * TAU + 0.09, w = 0.9 + 1.3 * rnd(k + y), h = 1.6 + 5 * rnd(k * 3 + y) ** 2, x = Math.sin(a) * r * FACE, z = Math.cos(a) * r * FACE; box(x - w, x + w, y, y + h, z - w, z + w, 0.4 + 0.3 * rnd(k)); }
  // the mouth of the shaft, between the six blades of the crown
  m.what = 3; belt(3.6, 388.7, 3.6, 391.5, 0, 0.5); belt(3.6, 391.5, 0.01, 391.5, 0, 0.5); m.what = 0;
  // a stepped foot on the five sides that are no gate
  for (let k = 1; k < 6; k++) { const h = k * SIDE, s = Math.sin(h), c = Math.cos(h), v = (u, y, o) => [o * s + u * c, y, o * c - u * s, 9, 0]; m.head = h;
    for (const [o0, o1, y0, y1, w] of [[29, 42, 0, 1.6, 15.4], [29, 38, 1.6, 3.4, 14.6], [29, 34.4, 3.4, 5.6, 13.8]]) { m.quad([v(-w, y0, o1), v(w, y0, o1), v(w, y1, o1), v(-w, y1, o1)], 0, 0.5); m.quad([v(-w, y1, o1), v(w, y1, o1), v(w, y1, o0), v(-w, y1, o0)], 0, 0.75); for (const e of [-1, 1]) { const Q = [v(e * w, y0, o1), v(e * w, y0, o0), v(e * w, y1, o0), v(e * w, y1, o1)]; m.quad(e > 0 ? Q : [Q[1], Q[0], Q[3], Q[2]], 0, 0.4); } } }
  // the white hall behind the gate: frames one behind the other, each a little brighter, and a wall of light at the end
  m.what = 1; const H = GATE - 2, zF = 34 * FACE, zB = -12, n = low ? 2 : 4, hall = (x, y, z) => [x, y, z, (zF - z) / (zF - zB), 0];
  m.quad([hall(-17, 0, zB), hall(17, 0, zB), hall(17, H, zB), hall(-17, H, zB)], 0, 0.9);
  for (let k = 0; k < n; k++) { const a = mix(zF - 1.2, zB, k / n), b = mix(zF - 1.2, zB, (k + 0.45) / n), c = mix(zF - 1.2, zB, (k + 1) / n), g = 1.1;
    for (const e of [-1, 1]) { const w = (x, z, y) => hall(e * x, y, z), t = (q, s) => m.quad(e > 0 ? q : [q[1], q[0], q[3], q[2]], 0, s); t([w(17 - g, a, 0), w(17 - g, b, 0), w(17 - g, b, H), w(17 - g, a, H)], 0.45); t([w(17 - g, b, 0), w(17, b, 0), w(17, b, H), w(17 - g, b, H)], 0.1); t([w(17, b, 0), w(17, c, 0), w(17, c, H), w(17, b, H)], 0.7); t([w(17, a, 0), w(17 - g, a, 0), w(17 - g, a, H), w(17, a, H)], 0.05); }
    m.quad([hall(-17, H - g, a), hall(17, H - g, a), hall(17, H - g, b), hall(-17, H - g, b)].reverse(), 0, 0.4); m.quad([hall(-17, H, b), hall(17, H, b), hall(17, H, c), hall(-17, H, c)].reverse(), 0, 0.65); m.quad([hall(-17, H - g, a), hall(17, H - g, a), hall(17, H, a), hall(-17, H, a)], 0, 0.05); }
  m.what = 0; m.side = 0; m.head = 0; m.quad([[-17, H, zF - 1.2, 9, 0], [17, H, zF - 1.2, 9, 0], [17, GATE + 0.8, zF - 1.2, 9, 0], [-17, GATE + 0.8, zF - 1.2, 9, 0]], 0, 0.3); m.quad([[-17, GATE + 0.8, zF - 1.2, 9, 0], [17, GATE + 0.8, zF - 1.2, 9, 0], [17, GATE + 0.8, zF, 9, 0], [-17, GATE + 0.8, zF, 9, 0]].reverse(), 0, 0.3);
  return m.geometry();
}

/** all that is only light: the shaft with its cones, and what falls out of the gate. aT: 0 shaft, 1 floor before the gate, 2 the air before it · how strong · u · v */
function lights(low) {
  const p = [], n = [], t = [], ix = [], put = (x, y, z, a, b, c, d, e, f, g) => { p.push(x, y, z); n.push(a, b, c); t.push(d, e, f, g); }, seg = low ? 14 : 36;
  for (const [r0, r1, k, y0] of low ? [[3, 5, 3.2, 391], [14, 44, 0.34, 391]] : [[3.2, 3.5, 3.4, 391], [4.5, 14, 0.5, 391], [9, 42, 0.22, 391], [16, 130, 0.1, 391]]) { const o = p.length / 3; for (let j = 0; j <= seg; j++) { const a = (j / seg) * TAU, s = Math.sin(a), c = Math.cos(a); put(s * r0, y0, c * r0, s, 0, c, 0, k, j / seg, 0); put(s * r1, CLOUD, c * r1, s, 0, c, 0, k, j / seg, 1); if (j < seg) ix.push(o + j * 2, o + j * 2 + 2, o + j * 2 + 3, o + j * 2, o + j * 2 + 3, o + j * 2 + 1); } }
  const z = 34 * FACE, flat = (q, up, kind) => { const o = p.length / 3; for (const [x, y, zz, u, v] of q) put(x, y, zz, ...up, kind, 1, u, v); ix.push(o, o + 1, o + 2, o, o + 2, o + 3); };
  flat([[-90, 0.12, z + 150, -90, 150], [90, 0.12, z + 150, 90, 150], [90, 0.12, z - 40, 90, -40], [-90, 0.12, z - 40, -90, -40]], [0, 1, 0], 1);
  for (let k = 0; k < (low ? 1 : 4); k++) { const d = z + 5 + k * 9, w = 1.25 + k * 0.22; flat([[-17 * w, 0, d, -w, 0], [17 * w, 0, d, w, 0], [17 * w, GATE * 1.12, d, w, 1.12], [-17 * w, GATE * 1.12, d, -w, 1.12]], [0, 0, 1], 2); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('aT', new THREE.Float32BufferAttribute(t, 4)); g.setIndex(ix); return g;
}

const COLOUR = /* glsl */ `uniform vec3 uNow, uWas; uniform float uClimb, uGate, uShaft, uTide;
  // whose colour burns at this height: the new one below the edge that climbs, white on the edge itself
  vec3 worn(float y){ float e = uClimb * 1.12 - .06, h = y / ${TIP.toFixed(1)}; return mix(uNow, uWas, smoothstep(e - .012, e + .012, h)) + vec3(1.6) * exp(-sq((h - e) / .028)) * step(.001, uClimb) * step(uClimb, .999); }`;
const BODY = {
  vertexShader: /* glsl */ `attribute vec4 aA, aB; varying vec4 vA, vB; varying vec3 vP, vL, vN; varying vec2 vF; uniform float uGate;
    void main(){ vA = aA; vB = aB; vec3 p = position; p.x += aB.z * uGate * 17.; p.z += abs(aB.z) * 2.6 * smoothstep(0., .08, uGate); vL = position; vN = mat3(modelMatrix) * normal;
      float s = sin(aA.w), c = cos(aA.w); vF = vec2(normal.x * c - normal.z * s, normal.x * s + normal.z * c); vec4 w = modelMatrix * vec4(p, 1.); vP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
  fragmentShader: /* glsl */ `${COMMON}
    varying vec4 vA, vB; varying vec3 vP, vL, vN; varying vec2 vF; ${COLOUR}
    void main(){
      float kind = floor(vB.w + .001), shade = vB.w - kind; vec3 n = normalize(vN), V = normalize(cameraPosition - vP), lit = worn(vL.y); float open = smoothstep(0., .05, uGate);
      float px = max(fwidth(vB.x), 1e-4), nv = clamp(dot(n, V), 0., 1.);
      if (kind > .5 && kind < 1.5) { // the hall: white, never flat. Its frames stand one behind the other and the far end is the brightest
        float deep = clamp(vA.x, 0., 1.), k = mix(.42, .95, deep) * (.5 + .75 * shade); if (deep > .985) k = .95 + .75 * exp(-sq(vL.x / 9.)) * (.55 + .45 * exp(-sq((vL.y - 14.) / 30.))) - .2 * smoothstep(.06, .0, abs(fract(vL.x / 5.6 + .5) - .5)) ; k *= .8 + .2 * smoothstep(60., 0., vL.y);
        gl_FragColor = vec4(landmark(mix(vec3(.93, .98, 1.), lit, .1 * (1. - deep)) * k * open, vP, .05), 1.); return; }
      // the body: nearly black stone that is a little glossy. What gives it its form is the paler sky in it, more the flatter you look along a face
      vec3 sky = mix(uFog, uFogTop, .5), base = vec3(.03, .034, .038) * (.3 + 1.4 * shade);
      float grain = 1. - .22 * vn(vec2(vA.x * .9 + vA.w * 7., vL.y * .06)) - .1 * vn(vec2(vA.x * 5., vL.y * .35)); // water has run down it
      vec3 R = reflect(-V, n), up = mix(uFog, uFogTop, clamp(R.y * 1.6 + .2, 0., 1.)); float F = .05 + .95 * spow(1. - nv, 5.);
      vec3 key = vec3(-.62, .47, .63), h = normalize(key + V); float gl = spow(max(0., dot(n, h)), 22.);
      vec3 col = base * grain * (sky * (1.6 + 3. * max(0., n.y)) + uFogTop * 7. * max(0., dot(n, key))) + up * F * (.35 + .6 * shade) * grain + uFogTop * gl * (.12 + .5 * shade) * grain;
      col *= mix(.3, 1., smoothstep(620., 110., length(cameraPosition - vP))); // from afar it is one dark thing before the haze, from its foot it is made of parts
      // the seam lights the walls of its own channel: a line of light, so it falls off with the distance and not with its square
      vec2 to = vec2(-vA.x, -vA.z - vA.y); float far = max(length(to), .35); float got = max(0., dot(vF, to / far)) / (far + .5); col += lit * got * (vec3(.05) + base * 5.) * step(vA.z, 50.) * 1.5 * step(vB.y, .001);
      col += lit * .014 * exp(-abs(vA.x) * .5) * step(vA.z, 50.);                                   // and hangs a little in the air before the face
      col += lit * base * exp(-vL.y / 9.) * .55 * (1. - max(0., n.y));                        // the glass below gives some of it back
      col += (base * 4. + .02) * uNow * uShaft * (max(0., n.y) + .25) * smoothstep(250., 400., vL.y); // the shaft on the crown
      if (vB.y > 0.) { // a line of light, never thinner than a point of the picture: farther off it is as wide and paler
        float w = max(vB.y, px * .52), a = abs(vB.x), k = smoothstep(w + px * .5, w - px * .5, a) * (vB.y / w), close = smoothstep(.16, .04, px);
        float in_ = sq(clamp(1. - a / w, 0., 1.)); vec3 c = lit * (1.15 + .35 * in_) + vec3(.55) * in_ * dot(lit, vec3(.34));
        c *= 1. - .6 * close * smoothstep(.055, .03, abs(fract(vL.y / 6. + .5) - .5) * 6.) - .1 * vn(vec2(vL.y * .05 - uTide * 1.6, 3.));  // joints in the tube, and it breathes slowly
        c *= 1. + .3 * smoothstep(600., 1400., length(cameraPosition - vP)); // from the far end of the axis his colour still stands from foot to tip
        col = mix(col, c, k); col += lit * .2 * exp(-max(0., a - vB.y) * 1.3) * (1. - k); }
      if (kind > 1.5 && kind < 2.5) col += vec3(.9, .97, 1.) * open * (.35 + .5 * smoothstep(-3., -7., vA.y));      // the cut edge of a leaf in the white that comes out
      if (kind > 2.5) col = uNow * (.5 + 1.6 * uShaft) + vec3(1.2) * uShaft;
      gl_FragColor = vec4(landmark(col, vP, .15), 1.);
    }`,
};
const LIGHT = {
  vertexShader: /* glsl */ `attribute vec4 aT; varying vec4 vT; varying vec3 vP, vN, vL; void main(){ vT = aT; vL = position; vec4 w = modelMatrix * vec4(position, 1.); vP = w.xyz; vN = mat3(modelMatrix) * normal; gl_Position = projectionMatrix * viewMatrix * w; gl_Position.z -= .0006 * step(.5, aT.x) * step(aT.x, 1.5) * gl_Position.w; }`,
  fragmentShader: /* glsl */ `${COMMON}
    varying vec4 vT; varying vec3 vP, vN, vL; ${COLOUR}
    void main(){ vec3 V = normalize(cameraPosition - vP), c = vec3(0.); vec3 white = mix(vec3(.93, .98, 1.), uNow, .14);
      if (vT.x < .5) { float f = abs(dot(normalize(vN), V)), top = mix(.0, 1.08, uShaft), v = vT.w, n = .75 + .5 * vn(vec2(vT.z * 24., vL.y * .035 - uTide * .42)) ;
        float a = f * f * f * vT.y * smoothstep(top, top - .06, v) * step(.001, uShaft) * n; a *= vT.y > 1. ? 1. : mix(1., .55, v); c = mix(uNow, vec3(1.), vT.y > 1. ? .5 * f * f : .04) * a + vec3(1.5) * a * exp(-sq((v - top) / .03)) * step(uShaft, .995); }
      else if (vT.x < 1.5) { float w = 17. * uGate, z = max(vT.w, 0.), s = 2.5 + z * .42, x = abs(vT.z); // what falls on the ground: as wide as the gap, wider and softer the farther out
        float a = smoothstep(w + s, max(0., w - s * .6), x) * exp(-z / 30.) * smoothstep(150., 90., z) * smoothstep(-2., 1., vT.w) * min(1., uGate * 9.); c = white * a * .11; }
      else { float w = max(uGate, .001), x = abs(vT.z) / w, a = smoothstep(1.5, .2, x) * smoothstep(1.12, .5, vT.w) * min(1., uGate * 6.); c = white * a * .022; }
      gl_FragColor = vec4(c, 1.); }`,
};
const SKY = {
  vertexShader: 'varying vec2 vU; varying vec3 vP; void main(){ vU = position.xz; vec4 w = modelMatrix * vec4(position, 1.); vP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
  fragmentShader: /* glsl */ `${COMMON}
    varying vec2 vU; varying vec3 vP; ${COLOUR}
    void main(){ float r = length(vU), on = smoothstep(.75, 1., uShaft); if (on <= 0. || r > 1900.) discard; vec2 q = vU * .0042 + vec2(uTide * .01, uTide * .006), b = q + .7 * vec2(vn(q * 1.7), vn(q * 1.7 + 9.));
      float n = .52 * vn(b) + .27 * vn(b * 2.3 + 3.) + .14 * vn(b * 5.1) + .07 * vn(b * 11.); n = smoothstep(.22, .82, n);
      float a = 3.2 * exp(-r / 55.) + .8 * exp(-r / 210.) + .16 * exp(-r / 620.); a *= mix(n * n * (.35 + n) * 1.25, 1., .4 * exp(-r / 50.)) * smoothstep(1900., 900., r) * on;
      gl_FragColor = vec4(mix(uNow * (.35 + .65 * min(1., a * 1.6)), vec3(1.), .55 * exp(-r / 70.)) * a, 1.); }`,
};

export function tower({ low = false } = {}) {
  const own = { uNow: { value: new THREE.Color('#bfe6ff') }, uWas: { value: new THREE.Color('#bfe6ff') }, uClimb: { value: 1 }, uGate: { value: 0 }, uShaft: { value: 0 }, uTide: { value: 0 } }, group = new THREE.Group(); group.name = 'tower';
  const make = (geo, src, o = {}) => { const m = new THREE.Mesh(geo, new THREE.ShaderMaterial({ ...src, uniforms: { ...U, ...own }, ...o })); group.add(m); return m; }, air = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide };
  const body = make(build(low), BODY), light = make(lights(low), LIGHT, air), sky = make(new THREE.PlaneGeometry(3800, 3800).rotateX(Math.PI / 2).translate(0, CLOUD, 0), SKY, air); body.name = 'body'; light.name = 'light'; sky.name = 'cloud'; light.renderOrder = 2; sky.renderOrder = 1;
  body.geometry.computeBoundingSphere(); body.geometry.boundingSphere.radius += 20; const seen = () => { sky.visible = own.uShaft.value > 0.7; light.visible = own.uShaft.value > 0 || own.uGate.value > 0; }; seen();
  let run = false; const c01 = (k) => Math.min(1, Math.max(0, k)), next = new THREE.Color();
  return {
    group,
    lead(colour) { next.set(colour); if (next.equals(own.uNow.value)) return; own.uWas.value.copy(own.uNow.value); own.uNow.value.copy(next); own.uClimb.value = 0; run = true; },
    climb(k) { own.uClimb.value = c01(k); run = false; },
    beam(k) { own.uShaft.value = c01(k); seen(); },
    gate(k) { own.uGate.value = c01(k); seen(); },
    update(dt) { own.uTide.value = (own.uTide.value + dt) % 3600; if (run) { own.uClimb.value = Math.min(1, own.uClimb.value + dt / 0.6); run = own.uClimb.value < 1; } },
    dispose() { for (const m of [body, light, sky]) { m.geometry.dispose(); m.material.dispose(); } },
  };
}
