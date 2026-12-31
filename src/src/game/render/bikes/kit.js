// What every bike in this folder is drawn with: the tools of vehicles.js, a rider who is posed by his joints and hangs off by himself, wheels of three kinds.
// vehicles.js hands them over as K (build(q, K)), so nothing here has to be loaded in a particular order. Forward is -z, right is +x, metres, the road is y = 0.
const TAU = Math.PI * 2, clamp = (v, a, b) => (v < a ? a : v > b ? b : v), mix = (a, b, t) => a + (b - a) * t, len = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

/** the head in a bend: his eyes stay near the level of the road while the bike lies down (LEVEL: the most a neck bends sideways, radians), he looks round into the bend. The chin is tucked in, the crown goes first and he looks out from under the edge of the helmet, in a bend a touch more (CHIN) */
const LEVEL = 0.72, CHIN = -0.05;

/** K = everything build(q, K) needs, for one fineness */
export function kitOf(base, q) {
  const { THREE, Mesh, SLOT, lin, helmet } = base, hi = q > 0.6;
  /** Mesh.tube for things that stand upright too: points [x, y, z, half width across the bike, the other half]. It never twists, as long as it does not run straight out to the side */
  const tube = (m, pts, slot, seg = 10, ring = 10, power = 1) => m.surf(pipe(pts, power), lin(0, pts.length - 1, seg), lin(0, TAU, ring), slot);
  /** the skin of such a tube as a formula: (t along its points, a round it: 0 = outwards) => a point. For what is laid on it */
  function pipe(pts, power = 1) {
    const c = [0, 1, 2, 3, 4].map((k) => base.curve(pts.map((p, i) => [i, p[k]]))), T = new THREE.Vector3(), R = new THREE.Vector3(), U = new THREE.Vector3(), e = 0.01;
    return (t, a) => { T.set(c[0](t + e) - c[0](t - e), c[1](t + e) - c[1](t - e), c[2](t + e) - c[2](t - e)).normalize(); R.set(1, 0, 0).addScaledVector(T, -T.x).normalize(); U.crossVectors(R, T); const co = Math.cos(a), si = Math.sin(a), u = Math.sign(co) * Math.abs(co) ** power * c[3](t), v = Math.sign(si) * Math.abs(si) ** power * c[4](t); return [c[0](t) + R.x * u + U.x * v, c[1](t) + R.y * u + U.y * v, c[2](t) + R.z * u + U.z * v]; };
  }
  /** a body or a panel along the bike: points [x, y, z, half width, half height] */
  const body = (m, pts, slot, power = 0.8, seg = hi ? 18 : 9, ring = hi ? 18 : 9) => tube(m, pts, slot, seg, ring, power);
  /** the same thing on both sides */
  const pair = (m, f) => m.mirrorX(f);
  /** a flat plate cut to an outline of [z, y] points, th thick, standing at x */
  function plate(m, x, pts, th, slot) {
    const g = new THREE.ExtrudeGeometry(new THREE.Shape(pts.map(([z, y]) => new THREE.Vector2(z, y))), { depth: th, bevelEnabled: hi, bevelThickness: th * 0.22, bevelSize: th * 0.22, bevelSegments: 1, curveSegments: 4 });
    return m.geo(g.applyMatrix4(new THREE.Matrix4().set(0, 0, 1, x - th / 2, 0, 1, 0, 0, 1, 0, 0, 0, 0, 0, 0, 1)), slot); // turned round, not mirrored: its faces keep looking out
  }
  /** a sheet through rows of points, each row from front to back: rows[i][j] = [x, y, z]. For cowls that are not round */
  function sheet(m, rows, slot, lift = 0) {
    const n = rows.length - 1, c = rows[0].length - 1, at = (v, u) => { const i = Math.min(n - 1, Math.max(0, Math.floor(v))), j = Math.min(c - 1, Math.max(0, Math.floor(u))), a = v - i, b = u - j; return [0, 1, 2].map((k) => mix(mix(rows[i][j][k], rows[i][j + 1][k], b), mix(rows[i + 1][j][k], rows[i + 1][j + 1][k], b), a)); };
    return m.surf(at, lin(0, n, n * (hi ? 3 : 1) + 1), lin(0, c, c * (hi ? 3 : 1) + 1), slot, lift);
  }
  /** a tyre: R to the tread, w wide, thick = how far it stands out over the rim. side 0 = the axle is hidden, the wheel is closed */
  function tyre(m, R, w, thick = 0.085) { const h = w / 2, r = thick / 2, n = hi ? 48 : 20; m.surf((i, t) => { const c = Math.cos(i), s = Math.sin(i); return [h * s, Math.cos(t) * (R - r + r * c), Math.sin(t) * (R - r + r * c)]; }, lin(-2.3, 2.3, hi ? 15 : 9), lin(0, TAU, n), SLOT.RUBBER); return n; }
  /** spokes: n of them. fork = each splits in two at the rim (a Y), by that many radians. open = which side of the hub is bare, +1 right, -1 left, 0 = neither */
  function spoked({ R, w, thick = 0.085, n = 5, fork = 0.17, open = 0, slot = SLOT.RIM, disc = 0.16, sprocket = 0 }) {
    const m = new Mesh(), h = w / 2, r1 = R - thick, sg = tyre(m, R, w, thick); m.surf((x, t) => [x, Math.cos(t) * (r1 + 0.004), Math.sin(t) * (r1 + 0.004)], [-h * 0.72, h * 0.72], lin(0, TAU, sg), slot);
    for (const s of [-1, 1]) m.surf((k, t) => [s * h * 0.72, Math.cos(t) * mix(r1 - 0.014, r1 + 0.012, k), Math.sin(t) * mix(r1 - 0.014, r1 + 0.012, k)], s > 0 ? [0, 1] : [1, 0], lin(0, TAU, sg), slot); // the edge of the rim
    const bar = (a0, r0, a1, rr, wd, dp) => tube(m, [[0, Math.cos(a0) * r0, Math.sin(a0) * r0, dp, wd], [0, Math.cos(a1) * rr, Math.sin(a1) * rr, dp * 0.8, wd * 0.8]], slot, 3, hi ? 8 : 5, 0.6);
    for (let k = 0; k < n; k++) { const a = (k / n) * TAU; if (fork) { bar(a, 0.03, a, r1 * 0.5, 0.016, 0.02); for (const s of [-1, 1]) bar(a, r1 * 0.48, a + s * fork, r1 + 0.003, 0.011, 0.016); } else bar(a, 0.03, a, r1 + 0.003, 0.014, 0.018); }
    m.cyl(0, 0, 0, 0.05, 0.05, w * 0.62, SLOT.TRIM, 'x', hi ? 20 : 10); if (open) { m.cyl(open * w * 0.33, 0, 0, 0.032, 0.036, 0.02, SLOT.METAL, 'x', 6); m.cyl(open * w * 0.3, 0, 0, 0.062, 0.062, 0.012, slot, 'x', hi ? 24 : 12); } // the one big nut
    for (const s of [-1, 1]) if (disc && s !== open) { m.surf((k, t) => [s * h * 0.62, Math.cos(t) * mix(disc * 0.62, disc, k), Math.sin(t) * mix(disc * 0.62, disc, k)], s > 0 ? [0, 1] : [1, 0], lin(0, TAU, sg), SLOT.METAL); m.surf((k, t) => [s * h * 0.62, Math.cos(t) * mix(disc * 0.62, disc, k), Math.sin(t) * mix(disc * 0.62, disc, k)], s > 0 ? [1, 0] : [0, 1], lin(0, TAU, sg), SLOT.METAL); }
    if (sprocket) m.cyl(-h * 0.8, 0, 0, sprocket, sprocket, 0.008, SLOT.METAL, 'x', sg); return m;
  }
  /** a closed wheel: a dished cover on each side. mark(m, side, x(r), r1) draws on it */
  function covered({ R, w, thick = 0.09, dish = 0.012, slot = SLOT.TRIM, hub = 0.05 }, mark) {
    const m = new Mesh(), h = w / 2, r1 = R - thick, sg = tyre(m, R, w, thick), x = (r) => h * 0.8 - dish * (1 - (r / r1) ** 2);
    for (const s of [-1, 1]) { m.surf((r, t) => [s * x(r), Math.cos(t) * r, Math.sin(t) * r], s > 0 ? lin(0.01, r1 + 0.01, hi ? 7 : 4) : lin(r1 + 0.01, 0.01, hi ? 7 : 4), lin(0, TAU, sg), slot); if (hub) m.cyl(s * (x(0) + 0.006), 0, 0, hub, hub * 1.05, 0.02, SLOT.METAL, 'x', hi ? 24 : 12); mark?.(m, s, x, r1); } return m;
  }
  /** a mudguard round a tyre that stands at z: from angle a (0 = the top, plus = to the back) to b, gap = how far it stands off, w = half as wide as this, drop = how far its edges come down */
  const guard = (m, { R, z, a = -0.75, b = 0.75, gap = 0.016, w = 0.07, drop = 0.035 }, slot) => m.surf((u, t) => { const k = (t - a) / (b - a), e = 0.45 + 0.55 * Math.sin(Math.PI * clamp(k, 0.02, 0.98)) ** 0.5, r = R + gap - drop * Math.abs(u) ** 3; return [u * w * e, R + Math.cos(t) * r, z + Math.sin(t) * r]; }, lin(-1, 1, hi ? 13 : 7), lin(a, b, hi ? 17 : 8), slot);
  /** part of a ring on the side of a wheel, from angle a to b, r0 to r1 */
  const arc = (m, s, x, a, b, r0, r1, slot, lift = 0.004) => m.surf((k, t) => { const r = mix(r0, r1, k); return [s * (x(r) + lift), Math.cos(t) * r, Math.sin(t) * r]; }, s > 0 ? [0, 1] : [1, 0], lin(a, b, Math.max(4, Math.ceil(((b - a) / TAU) * (hi ? 48 : 20)))), slot);

  /**
   * The rider, from his joints (metres). Each is [x, y, z] of the right side, or [y, z] on the middle line:
   *   hip, chest, neck [y, z] · head { y, z, pitch } · shoulder, elbow, hand, knee, ankle, toe [x, y, z] · hips = half the width between the hip joints
   *   back = how much the spine is arched (metres) · hump = the race hump on it, 0..1
   *   force = true: he is of the patrol, plain and dark, with the word on his back
   *   suit = (mesh, P) => { back, head, arm, thigh, shin, foot }: a bike that draws parts of its rider itself. How he hangs off stays the same
   * hang = how far he goes into a bend at full lean, metres: { hip, chest, head, drop, knee, out = the outer knee, bones = true: his arms and legs keep their length, elbow and knee are worked out } (hands and feet always stay where they are)
   */
  function rider(P, hang) {
    const r = new Mesh(), parts = [], own = P.suit?.(r, P) || {}, part = (name, f) => { const a = r.c; (name === 'head' && base.lid ? f : own[name] || f)(); parts.push([name, a, r.c]); }, C = SLOT.CLOTH, D = SLOT.TRIM, a = hi ? 16 : 9, H = P.hip, T = P.chest, N = P.neck, hips = P.hips ?? 0.09, dz = N[1] - H[1], dy = N[0] - H[0], L = Math.hypot(dy, dz), out = [dz / L, -dy / L], bow = P.back ?? 0.03, up = out[0] * -1, bk = out[1] * -1; // [up, bk] = away from the chest, out of his back
    const spine = (t, d = 0) => { const y = t < 0.5 ? mix(H[0], T[0], t * 2) : mix(T[0], N[0], t * 2 - 1), z = t < 0.5 ? mix(H[1], T[1], t * 2) : mix(T[1], N[1], t * 2 - 1), k = bow * Math.sin(Math.PI * t) + d; return [y + up * k, z + bk * k]; }, V = (t, rx, ry, d) => { const [y, z] = spine(t, d); return [0, y, z, rx, ry]; };
    part('back', () => {
      const word = P.force && ((u, v) => { const a = (0.5 - u) * 1.5, [y, z] = spine(0.58 + v * 0.2, 0.004 + 0.118 * Math.cos(a) ** 0.85); return [-Math.sin(a) * 0.182, y, z]; });
      tube(r, [V(-0.06, 0.12, 0.1), V(0.08, 0.16, 0.128), V(0.32, 0.15, 0.115), V(0.62, 0.182, 0.125), V(0.86, 0.178, 0.098), V(1, 0.082, 0.078), V(1.06, 0.064, 0.064), [0, P.head.y - 0.062, P.head.z + 0.05, 0.058, 0.06]], C, a, a, 0.86);
      if (P.force) { tube(r, [V(0.33, 0.158, 0.121, 0), V(0.41, 0.163, 0.124, 0)], SLOT.CALIPER, 3, hi ? 26 : 16, 0.86); base.patrolWord(r, word, SLOT.CALIPER, 0.004); return; } // the patrol: a plain dark back, one pale band, the word
      if (P.hump) tube(r, [V(0.38, 0.045, 0.02, 0.1), V(0.62, 0.075, 0.05, 0.11), V(0.84, 0.06, 0.042, 0.1), V(0.98, 0.03, 0.02, 0.07)], SLOT.PAINT, 8, 8); // the hump is in the colour of the machine: from behind it is most of what you see of him
      tube(r, [V(0.1, 0.008, 0.005, 0.125), V(0.4, 0.011, 0.006, P.hump ? 0.128 : 0.122), V(0.66, 0.012, 0.006, P.hump ? 0.162 : 0.128), V(0.88, 0.008, 0.005, P.hump ? 0.142 : 0.102)], SLOT.LINE, 12, 6);
    });
    if (P.shell) part('back', () => P.shell(r)); // a piece of the machine he wears on his back: it goes with him
    part('head', () => { const n = r.s.length; helmet(r, P.head, base.lid || 'bike', q); if (P.force) base.plain(r.s, n, SLOT); });
    const lim = (pts, slot, seg = 9, ring = 9) => tube(r, pts, slot, seg, ring), S = P.shoulder, E = P.elbow, W = P.hand, K = P.knee, A = P.ankle, F = P.toe;
    part('arm', () => r.mirrorX(() => {
      r.ball(S[0] - 0.012, S[1] - 0.004, S[2] + 0.004, 0.078, 0.071, 0.084, C, 10, 7); lim([[S[0] - 0.02, S[1], S[2], 0.068, 0.07], [mix(S[0], E[0], 0.3), mix(S[1], E[1], 0.3), mix(S[2], E[2], 0.3), 0.063, 0.066], [mix(S[0], E[0], 0.72), mix(S[1], E[1], 0.72), mix(S[2], E[2], 0.72), 0.048, 0.051], [...E, 0.046, 0.047], [mix(E[0], W[0], 0.3), mix(E[1], W[1], 0.3), mix(E[2], W[2], 0.3), 0.05, 0.05], [...W, 0.031, 0.034]], C, 13, 10); /* shoulder and upper arm are one sleeve, fullest a third of the way down; the forearm is fullest under the elbow */
      r.ball(W[0], W[1], W[2], 0.05, 0.042, 0.046, SLOT.RUBBER, 9, 7); lim([[S[0] + 0.055, S[1] + 0.02, S[2], 0.006, 0.006], [E[0] + 0.05, E[1], E[2], 0.006, 0.006], [W[0] + 0.036, W[1] + 0.012, W[2] + 0.02, 0.005, 0.005]], SLOT.LINE, 9, 5);
    }));
    part('thigh', () => r.mirrorX(() => lim([[hips, H[0] - 0.005, H[1], 0.1, 0.1], [mix(hips, K[0], 0.4), mix(H[0], K[1], 0.4) + 0.012, mix(H[1], K[2], 0.4), 0.09, 0.094], [mix(hips, K[0], 0.82), mix(H[0], K[1], 0.82) + 0.004, mix(H[1], K[2], 0.82), 0.066, 0.069], [...K, 0.06, 0.062]], C, 10, 10)));
    part('shin', () => r.mirrorX(() => { r.ball(K[0] + 0.036, K[1] - 0.002, K[2] - 0.004, 0.034, 0.058, 0.05, D, 9, 7); /* the slider on the outside of the knee, not a ball for a joint */ lim([[...K, 0.061, 0.063], [mix(K[0], A[0], 0.14), mix(K[1], A[1], 0.14), mix(K[2], A[2], 0.14), 0.058, 0.061], [mix(K[0], A[0], 0.36), mix(K[1], A[1], 0.36), mix(K[2], A[2], 0.36), 0.059, 0.066], [mix(K[0], A[0], 0.78), mix(K[1], A[1], 0.78), mix(K[2], A[2], 0.78), 0.043, 0.047], [...A, 0.041, 0.044]], C, 9, 10); lim([[K[0] + 0.062, K[1], K[2], 0.005, 0.005], [mix(K[0], A[0], 0.5) + 0.052, mix(K[1], A[1], 0.5), mix(K[2], A[2], 0.5), 0.006, 0.006], [A[0] + 0.043, A[1], A[2], 0.005, 0.005]], SLOT.LINE, 8, 5); }));
    part('foot', () => r.mirrorX(() => { const hx = A[0] - (F[0] - A[0]) * 0.25, hy = A[1] - (F[1] - A[1]) * 0.28, hz = A[2] - (F[2] - A[2]) * 0.28; lim([[A[0], A[1] + 0.05, A[2], 0.047, 0.05], [A[0], A[1] - 0.01, A[2], 0.046, 0.05]], SLOT.RUBBER, 3, 8); lim([[hx, hy - 0.02, hz, 0.036, 0.04], [A[0], A[1] - 0.02, A[2], 0.044, 0.045], [mix(A[0], F[0], 0.6), mix(A[1], F[1], 0.6), mix(A[2], F[2], 0.6), 0.045, 0.034], [...F, 0.03, 0.02]], SLOT.RUBBER, 9, 9); }));
    // ---- how he hangs off: every point knows how far it is from what stays put
    const G = { hip: 0.1, chest: 0.21, head: 0.27, drop: 0.08, knee: 0.25, out: 0.03, ...hang }, sm = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }, tall = dy * dy + dz * dz, reach = len(S, W), nape = Math.max(0.05, ((P.head.y - 0.062 - H[0]) * dy + (P.head.z + 0.05 - H[1]) * dz) / tall - 1), th = [K[0] - hips, K[1] - H[0], K[2] - H[1]], tl = th[0] ** 2 + th[1] ** 2 + th[2] ** 2, sh = [A[0] - K[0], A[1] - K[1], A[2] - K[2]], sl = sh[0] ** 2 + sh[1] ** 2 + sh[2] ** 2;
    /** the joint between a and b when both bones keep their length: it bends towards where h points */
    const joint = (a, b, la, lb, h) => { const d = [0, 1, 2].map((i) => b[i] - a[i]), L = Math.min(Math.hypot(...d), (la + lb) * 0.999), u = d.map((v) => v / Math.hypot(...d)), f = (la * la - lb * lb + L * L) / (2 * L), g = Math.sqrt(Math.max(0, la * la - f * f)), k = (h[0] - a[0]) * u[0] + (h[1] - a[1]) * u[1] + (h[2] - a[2]) * u[2], p = [0, 1, 2].map((i) => h[i] - a[i] - u[i] * k), q = g / (Math.hypot(...p) || 1); return [0, 1, 2].map((i) => a[i] + u[i] * f + p[i] * q); };
    /** which way shoulder and elbow, or hip and knee, go on his right side: s = +1 the bend is on that side, -1 on the other, m = how far he hangs */
    const wrist = P.wrist || W, HJ = [hips, H[0], H[1]], hS = clamp(((S[1] - H[0]) * dy + (S[2] - H[1]) * dz) / tall, 0, 1), move = (a, by) => a.map((v, i) => v + by[i]);
    const bend = (s, m, mk) => { const dS = [s * m * mix(G.hip, G.chest, hS), -m * G.drop * mix(0.3, 1, hS), 0], dH = [s * m * G.hip, -m * G.drop * 0.3, 0], e = joint(move(S, dS), wrist, len(S, E), len(E, wrist), move(E, dS.map((v) => v * 0.4))), k = joint(move(HJ, dH), A, len(HJ, K), len(K, A), move(K, s > 0 ? [mk * G.knee, -mk * 0.03, 0] : [-m * G.out, 0, 0])); return [dS, e.map((v, i) => v - E[i]), dH, k.map((v, i) => v - K[i])]; };
    /** how much of the way of each joint every point of his arms and legs goes, worked out once: a point goes with the bone it sits on */
    const made = r.build(), share = new Float32Array(r.c * 2);
    { const R = made.attributes.position.array, on = (p, a, b) => { const d = [0, 1, 2].map((i) => b[i] - a[i]), t = clamp(((p[0] - a[0]) * d[0] + (p[1] - a[1]) * d[1] + (p[2] - a[2]) * d[2]) / (d[0] ** 2 + d[1] ** 2 + d[2] ** 2), 0, 1); return [t, len(p, a.map((v, i) => v + d[i] * t))]; };
      for (const [name, from, to] of parts) if (name === 'arm' || name === 'thigh' || name === 'shin') { const [a, b, c] = name === 'arm' ? [S, E, wrist] : [HJ, K, A]; for (let i = from; i < to; i++) { const p = [Math.abs(R[i * 3]), R[i * 3 + 1], R[i * 3 + 2]], [t, u] = on(p, a, b), [v, w] = on(p, b, c), up = name === 'thigh' || (name === 'arm' && u < w); share[i * 2] = up ? 1 - t : 0; share[i * 2 + 1] = up ? t : 1 - v; } } }
    const swing = (geo, rest, parts, lean, up = 0) => { // up = how far a wide one has rolled up on its edge
      const k = clamp(lean / 0.85, -1, 1), s = Math.sign(k), [m, mk] = room(Math.abs(k), Math.abs(lean), up, P.head.y, G.head, G.drop * 1.06, K[0], K[1], G.knee), Q = geo.attributes.position.array, ro = LEVEL * Math.tanh((lean * 0.78) / LEVEL), yw = -lean * 0.6, nod = CHIN * Math.abs(k), cn = Math.cos(nod), sn = Math.sin(nod), cr = Math.cos(ro), sr = Math.sin(ro), cy = Math.cos(yw), sy = Math.sin(yw), Y0 = P.head.y - 0.08, Z0 = P.head.z + 0.05;
      const B = G.bones && [bend(1, m, mk), bend(-1, m, mk)];
      for (const [name, from, to] of parts) for (let i = from * 3; i < to * 3; i += 3) {
        let x = rest[i], y = rest[i + 1], z = rest[i + 2];
        if (name === 'back') { const g = ((y - H[0]) * dy + (z - H[1]) * dz) / tall, h = clamp(g, 0, 1); x += s * m * (mix(G.hip, G.chest, h) + (G.head - G.chest) * clamp((g - 1) / nape, 0, 1)); y -= m * G.drop * mix(0.3, 1, h); } // his neck goes the rest of the way with the head
        else if (name === 'head') { const Y1 = y - Y0, Z2 = z - Z0, Y = Y1 * cn - Z2 * sn, Z = Y1 * sn + Z2 * cn, X1 = x * cy + Z * sy, Z1 = -x * sy + Z * cy, X2 = X1 * cr - Y * sr, Y2 = X1 * sr + Y * cr; x = X2 + s * m * G.head; y = Y2 + Y0 - m * G.drop * 1.06; z = Z1 + Z0; }
        else if (B && name !== 'foot') { const o = x < 0 ? -1 : 1, q = B[o * s < 0 ? 1 : 0], a = name === 'arm' ? 0 : 2, d = q[a], e = q[a + 1], v = share[(i / 3) * 2], w = share[(i / 3) * 2 + 1]; x += o * (d[0] * v + e[0] * w); y += d[1] * v + e[1] * w; z += d[2] * v + e[2] * w; }
        else if (name === 'arm') { const w = sm(1 - len([Math.abs(x), y, z], S) / reach); x += s * m * G.chest * w; y -= m * G.drop * w; }
        else if (name === 'thigh') { const t = clamp(((Math.abs(x) - hips) * th[0] + (y - H[0]) * th[1] + (z - H[1]) * th[2]) / tl, 0, 1), inside = x * s > 0; x += s * (m * G.hip * (1 - t) + (inside ? mk * G.knee : m * G.out) * t); y -= mk * (inside ? 0.05 : 0) * t + m * G.drop * 0.3 * (1 - t); }
        else if (name === 'shin') { const t = 1 - clamp(((Math.abs(x) - K[0]) * sh[0] + (y - K[1]) * sh[1] + (z - K[2]) * sh[2]) / sl, 0, 1), inside = x * s > 0; x += s * (inside ? mk * G.knee : m * G.out) * t; y -= mk * (inside ? 0.05 : 0) * t; }
        Q[i] = x; Q[i + 1] = y; Q[i + 2] = z;
      }
      geo.attributes.position.needsUpdate = true;
    };
    /** on the back wheel (vehicles.js, sitBack): how far his shoulders may go before his arms are straight, and where the elbow is then */
    const la = len(S, E), lb = len(E, wrist), hold = { S, share, far: (d) => len(move(S, d), wrist) - 0.985 * (la + lb), elbow: (d) => { const a = joint(S, wrist, la, lb, E), b = joint(move(S, d), wrist, la, lb, move(E, d.map((v) => v * 0.4))); return b.map((v, i) => v - a[i]); } };
    return { rider: made, parts, swing, hold, joints: P };
  }
  /** put it together. wheels = [front, rear] as { geo: a Mesh, z, R, w }. bars = what the hands hold and the dash: drawn by itself so that the view from the saddle can leave it out and draw its own */
  function whole({ m, bars, glass, wheels, man, lamps, L, W, view, trail = null, turn, broad, heel }) { // heel = how far the bodywork behind the back wheel hangs under the tyre when it stands up on it (m) · turn = how much of the steering its front wheel shows · broad = [half width, height] of the edge a wide one lies on when it leans: it rolls up on that instead of sinking in
    const from = m.c; bars?.(m); const g = m.build(); g.userData.bars = [from, m.c];
    return { body: g, glass: glass.build(), ...man, wheelGeos: wheels.map((w) => w.geo.build()), wheels: wheels.map((w) => [0, w.R, w.z, 1, w.w]), wr: Math.max(...wheels.map((w) => w.R)), tw: wheels[1].w, lamps, L, W, view, trail, turn, broad, heel };
  }
  return { ...base, ...SLOT, q, hi, TAU, clamp, mix, pipe, tube, body, pair, plate, sheet, tyre, spoked, covered, arc, guard, rider, whole };
}

/** how far a rider hangs off when the road is close: m = how far he would like to (0..1), lean in radians, up = metres the bike has rolled up on its edge, y = the middle of his head, kx, ky = his knee, then what m = 1 moves them.
 *  → [body, inside knee]: the helmet stays a forearm above the road and the slider on his knee just touches it */
export function room(m, lean, up, y, head, drop, kx, ky, knee) {
  const c = Math.cos(lean), s = Math.sin(lean); return [Math.min(m, Math.max(0, (y * c - 0.16 + up - 0.25) / (head * s + drop * c))), Math.min(m, Math.max(0, ((ky - 0.06) * c - (kx + 0.07) * s + up - 0.015) / (knee * s + 0.05 * c)))];
}
/** how the lens stands to a bike (world.js). back, up = metres further off and higher than usual behind it · hood = [ahead, height] of the view over the front ·
 *  show, end, wreck = how far off in the garage, after a race and after a crash · aim = the height the garage looks at · box = [height, half width] for photo mode */
export const VIEW = { back: 0, up: 0, hood: [0.5, 1.24], show: 4.6, end: 6.4, wreck: 7.4, aim: 0.72, box: [1.45, 0.42] };
