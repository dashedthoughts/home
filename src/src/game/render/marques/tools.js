// Small tools every car in marques.js and beside it draws with: shut lines, bands along the flank, plates, wings, lamps, pipes, number plates, mirrors.
// c = what vehicles.js hands to faces(c). Heights and lengths in metres, forward is -z, right is +x.
export const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
export const ss = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
export const mix = (a, b, t) => a + (b - a) * t, gauss = (x, w) => Math.exp(-((x / w) ** 2));

// ---------------------------------------------------------------- small tools shared by the four
/** a shut line, or any thin strip, along a path in a surface's own parameters; d = its width in the same parameters */
export const cut = (c, f, p, q, d, n = 10, slot = c.RUBBER, lift = 0.003) => c.m.patch(f, [p, q, [q[0] + d[0], q[1] + d[1]], [p[0] + d[0], p[1] + d[1]]], slot, lift, n, 2);
/** a band along the flank between two heights in metres, y0(z) to y1(z): level stays level, whatever the bottom of the body does */
export const belt = (c, z0, z1, y0, y1, slot, lift = 0.004, n = 8, k = 2) => c.m.surf((z, t) => { const y = mix(y0(z), y1(z), t), p = c.Sd(z, c.hAt(z, y)); return [p[0] + lift, y, p[2]]; }, c.lin(z0, z1, c.hi ? n : Math.ceil(n * 0.6)), c.lin(0, 1, k), slot);
/** a black corner where the nose (d = -1) or the tail (d = 1) meets the flank, so no hair of paint shows down the edge between two panels */
export const corner = (c, d, y0, y1, slot, n = 5) => { const Z = d < 0 ? c.Z0 : c.Z1; c.m.surf((k, t) => { const y = mix(y0, y1, t), q = c.Sd(Z, c.hAt(Z, y)); return [q[0] + mix(-0.014, 0.011, Math.min(1, k * 2)), y, q[2] + d * mix(0.012, -0.012, Math.max(0, k * 2 - 1))]; }, [0, 0.5, 1], c.lin(0, 1, c.hi ? n : 3), slot); };
/** a plate standing along the car at x, cut to an outline of [z, y] points */
export function plate(c, M, x, pts, th, slot, lean = 0) {
  const s = new c.THREE.Shape(pts.map(([z, y]) => new c.THREE.Vector2(z, y))), g = new c.THREE.ExtrudeGeometry(s, { depth: th, bevelEnabled: false, curveSegments: 4 });
  g.applyMatrix4(new c.THREE.Matrix4().set(0, 0, 1, x - th / 2, 0, 1, 0, 0, 1, 0, 0, 0, 0, 0, 0, 1)); if (lean) { const P = g.attributes.position; for (let i = 0; i < P.count; i++) P.setX(i, P.getX(i) + (P.getY(i) - pts[0][1]) * lean); g.computeVertexNormals(); }
  return M.geo(g, slot);
}
/** a wing across the car. y(x), z(x) take -1..1 */
export function foil(c, M, { half, y, z, chord, th = 0.03, camber = 0.03, slot, tilt = 0 }) {
  const T = Math.PI * 2;
  M.surf((x, a) => { const co = Math.cos(a), t = 0.5 + 0.5 * co, up = th * Math.sin(a) * Math.sqrt(1 - 0.8 * t), Z = (t - 0.5) * chord, Y = up - camber * 4 * t * (1 - t) + tilt * (t - 0.5) * chord; return [x * half, y(x) + Y, z(x) + Z]; }, c.lin(-1, 1, c.hi ? 15 : 7), c.lin(0, T, c.hi ? 18 : 10), slot);
  for (const s of [-1, 1]) M.surf((t, k) => { const u = (1 - t) * Math.PI, up = th * Math.sin(u) * Math.sqrt(1 - 0.8 * t) * k; return [s * half, y(s) + up - camber * 4 * t * (1 - t) + tilt * (t - 0.5) * chord, z(s) + (t - 0.5) * chord]; }, c.lin(0, 1, 7), [-1, 1], slot);
}
export const round = (c, p, r, slot, { ring = c.METAL, d = 1, glass = true } = {}) => { // a round lamp: bowl, ring, light in the middle. d = which way it looks
  const n = c.hi ? 22 : 10; if (glass) c.m.cyl(p[0], p[1], p[2] - d * 0.004, r, r, 0.012, c.LENS, 'z', n); if (ring != null) c.m.geo(new c.THREE.TorusGeometry(r, r * 0.11, 6, n).translate(p[0], p[1], p[2] + d * 0.006), ring);
  c.m.geo(new c.THREE.TorusGeometry(r * 0.68, r * 0.2, 6, n).translate(p[0], p[1], p[2] + d * 0.006), slot); c.m.ball(p[0], p[1], p[2] + d * 0.004, r * 0.3, r * 0.3, r * 0.18, slot, c.hi ? 10 : 6, c.hi ? 6 : 4);
};
export const pipe = (c, x, y, z, r, len = 0.14, slot = c.METAL) => { const n = c.hi ? 22 : 10; c.m.cyl(x, y, z, r, r * 0.94, len, slot, 'z', n, true); c.m.cyl(x, y, z + len * 0.2, r * 0.84, r * 0.84, 0.01, c.RUBBER, 'z', n); c.m.geo(new c.THREE.TorusGeometry(r * 0.94, r * 0.09, 6, n).translate(x, y, z + len / 2), slot); };

// number plates: our own letters, a few strokes each, so they can be read from beside the car
export const GL = { A: '0002 0221 0121 2120 0111', B: '0002 0212 1211 0111 1121 2120 0020', C: '2202 0200 0020', D: '0002 0212 1221 2110 1000', E: '2202 0200 0020 0111', F: '2202 0200 0111', G: '2202 0200 0020 2021 2111', H: '0002 2022 0121', I: '1012', J: '2220 2000 0001', K: '0002 0122 0120', L: '0200 0020', M: '0002 0211 1122 2220', N: '0002 0220 2022', O: '0002 0222 2220 2000', P: '0002 0222 2221 2101', Q: '0002 0222 2220 2000 1120', R: '0002 0222 2221 2101 1120', S: '2202 0201 0121 2120 2000', T: '0222 1210', U: '0200 0020 2022', V: '0210 1022', W: '0200 0011 1120 2022', X: '0022 0220', Y: '0211 2211 1110', Z: '0222 2200 0020', 0: '0002 0222 2220 2000', 1: '1012 1201', 2: '0222 2221 2101 0100 0020', 3: '0222 2220 2000 0121', 4: '0201 0121 2220', 5: '2202 0201 0121 2120 2000', 6: '2202 0200 0020 2021 2101', 7: '0222 2210', 8: '0002 0222 2220 2000 0121', 9: '0020 2022 2202 0201 0121', '-': '0121' };
export function tag(c, p, d, text, w = 0.34, h = 0.105, ink = 0.012) { c.m.box(p[0], p[1], p[2], w, h, 0.012, c.RIM); if (c.hi) write(c, p, d, text, w, h * 0.56, ink, c.RUBBER); } // p = where, d = +1 looks back, -1 looks forward
function write(c, p, d, text, w, gh, ink, slot, t = 0.0055, own = {}) { // own = letters of a car's own: strokes as [x0, y0, x1, y1], 0..2 each way
  const n = text.length, gw = (w * 0.84) / n, x0 = -(w * 0.84) / 2 + gw * 0.18, z = p[2] + d * ink;
  [...text].forEach((ch, k) => (own[ch] || (GL[ch] || '').split(' ').filter(Boolean)).forEach((s) => {
    const [a, b, e, f] = [...s].map(Number), sx = gw * 0.3, sy = gh / 2, X0 = x0 + k * gw + a * sx, Y0 = -gh / 2 + b * sy, X1 = x0 + k * gw + e * sx, Y1 = -gh / 2 + f * sy, L = Math.hypot(X1 - X0, Y1 - Y0) || 1, nx = (-(Y1 - Y0) / L) * t, ny = ((X1 - X0) / L) * t, ex = ((X1 - X0) / L) * t * 0.9, ey = ((Y1 - Y0) / L) * t * 0.9;
    c.m.surf((i, j) => [p[0] + d * (mix(X0 - ex, X1 + ex, i) + nx * (j * 2 - 1)), p[1] + mix(Y0 - ey, Y1 + ey, i) + ny * (j * 2 - 1), z], [0, 1], [0, 1], slot);
  }));
}
/** a plate that looks back, dark or light, with a raised edge and our own letters on it . The letters stand 8 mm proud: some depth buffers are coarse and would let the plate eat them */
export function plateText(c, p, text, w, h, slot, ink, own, t = 0.0048) { c.m.box(p[0], p[1], p[2], w, h, 0.01, slot); if (c.hi) { for (const s of [-1, 1]) { c.m.box(p[0], p[1] + s * (h / 2 - 0.008), p[2] + 0.012, w - 0.012, 0.0028, 0.004, ink); c.m.box(p[0] + s * (w / 2 - 0.008), p[1], p[2] + 0.012, 0.0028, h - 0.014, 0.004, ink); } write(c, p, 1, text, w * 0.94, h * 0.4, 0.0135, ink, t, own); } }
/** a mirror on a thin arm */
export function mirror(c, z, { y = 0.15, x = 0.08, w = 0.1, h = 0.055, slot = c.PAINT, arm = c.TRIM } = {}) {
  const X = c.hw(z) + x, Y = c.ys(z) + y, m = c.m; m.ball(X, Y, z, w, h, 0.07, slot, c.hi ? 16 : 8, c.hi ? 10 : 5); m.box(X, Y, z + 0.05, w * 1.55, h * 1.35, 0.018, c.LENS); m.tube([[c.hw(z) - 0.1, c.ys(z) - 0.01, z - 0.03, 0.016, 0.028], [X - w * 0.7, Y - h * 0.5, z - 0.005, 0.011, 0.024]], arm, 4, 6);
}
