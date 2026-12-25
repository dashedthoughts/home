// What stands along the wall: steel rails, tyre stacks, the wire fence, boards, brake markers, marshal posts, floodlight masts.
import * as THREE from 'three';
import { main, corners, sample, wrap, LAP_LENGTH } from '../../track/circuit.js';
import { U, COMMON, glowMaterial } from '../lib.js';
import { Batch, quad, beam, box, mat, panel, rgb } from '../batch.js';
import { beside } from './slip.js';

const STEEL = [0.2, 0.207, 0.225], DARK = [0.03, 0.031, 0.038], CONC = [0.13, 0.133, 0.142], LIT = [0.27, 0.24, 0.215], RED = [0.46, 0.03, 0.035], WHITE = [0.5, 0.5, 0.49];
export const frame = (s) => { const o = sample(main, wrap(s), {}), c = Math.cos(o.h), n = Math.sin(o.h); return { ...o, s, at: (x, y = 0, f = 0) => [o.x + c * x + n * f, o.y - Math.sin(o.cam) * x + y, o.z + n * x - c * f], edge: (side) => side * ((side < 0 ? o.wl + o.gl : o.wr + o.gr) + 0.55) }; };
const far = (s, t) => Math.abs(((s - t + 1.5 * LAP_LENGTH) % LAP_LENGTH) - LAP_LENGTH / 2);

/** a board that follows a wall: P = points along its middle line's foot, left to right as you read it. It is cut into one piece per span, so no end sinks in */
export function strip(b, uv, P, y0, tall, gain) {
  const L = [0]; for (let i = 1; i < P.length; i++) L.push(L[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][2] - P[i - 1][2]));
  for (let i = 1; i < P.length; i++) { const p = P[i - 1], q = P[i], l = L[i] - L[i - 1], nx = -(q[2] - p[2]) / l, nz = (q[0] - p[0]) / l, n = b.n, U = [i - 1, i].map((k) => uv[0] + ((uv[2] - uv[0]) * L[k]) / L[L.length - 1]);
    for (const [e, u, v] of [[p, U[0], 0], [q, U[1], 0], [q, U[1], 1], [p, U[0], 1]]) { b.a.position.push(e[0], e[1] + y0 + v * tall, e[2]); b.a.normal.push(nx, 0, nz); b.a.uv.push(u, v ? uv[3] : uv[1]); b.a.aG.push(gain); } b.idx.push(n, n + 1, n + 2, n, n + 2, n + 3); b.n += 4; }
}

export function* buildTrackside(ctx) {
  const { S, signs, add, addBatch, ticks, pit, stands, X, lite, land, calls } = ctx, G = signs.G, F = new Batch({ position: 3, aU: 3 }), inPit = (s, side) => side > 0 && (s > pit.from - 8 || s < pit.to - LAP_LENGTH + 8);
  // which side of each bend you fall off on: that wall gets tyres
  const outer = (s, side) => corners.some((c) => -c.dir === side && s > c.s - 10 && s < c.end + 45);
  const next = beside(), near = (i, side) => { const q = next(i, side); return q && q.room < 5 ? q : null; };
  const st = 2, col = (c, k) => c.map((v) => v * k); let brd = 0;
  for (const side of [-1, 1]) for (let i = 0; i < main.n; i += st) {
    const a = frame(i * main.ds), b = frame(Math.min(main.n, i + st) * main.ds === main.L ? 0 : (i + st) * main.ds), s = a.s; if (inPit(s, side)) continue;
    const bridge = far(s, X.over) < X.half + 6, B = S.at(a.x, a.z), out = outer(s, side) && a.edge(side) * side > 11, qa = near(i, side), qb = near(i + st, side), tuck = (x, q) => (q ? x - side * Math.min(0.53, Math.max(0, 1.05 - q.room)) : x), xa = tuck(a.edge(side), qa), xb = tuck(b.edge(side), qb); if (i % 40 === 0) yield; if (Math.abs(xa - xb) > 2) continue; // the mouth of a slip road
    const face = (d0, y0, d1, y1, c, g = 0) => { const p0 = a.at(xa + side * d0, y0), p1 = b.at(xb + side * d0, y0), p2 = b.at(xb + side * d1, y1), p3 = a.at(xa + side * d1, y1); if (side < 0) quad(B, p0, p1, p2, p3, c, g); else quad(B, p1, p0, p3, p2, c, g); };
    if (bridge) { // the parapet, with its line of light
      face(0, -0.1, 0, 0.95, CONC); face(0, 0.95, 0.5, 0.95, CONC); face(-0.01, 0.7, -0.01, 0.8, rgb('#3fe0d0', 0.9), 0.5); face(0.5, 0.95, 0.5, -1.6, CONC);
    } else {
      if (out) { const band = (i / st) % 2 ? RED : WHITE; face(-1.0, 0, -1.02, 0.36, DARK); face(-1.02, 0.36, -1.02, 0.72, band); face(-1.02, 0.72, -1, 1.06, DARK); face(-1, 1.06, -0.1, 1.06, [0.05, 0.051, 0.058]); }
      if (far(s, X.under) > 12.5 || far(b.s, X.under) > 12.5) { // under the bridge its wall does the work of the rail, which came out of the concrete halfway through and went back in
        for (const y of [0.18, 0.5, 0.82]) { face(0, y, -0.05, y + 0.11, STEEL); face(-0.05, y + 0.11, 0, y + 0.22, col(STEEL, 0.72)); }
        face(0.02, 0, 0.02, 1.02, [0.018, 0.018, 0.022]);
      }
      if (qa && qb) { // between this rail and the wall of a slip road, which goes down beside it: one piece of concrete, closed at its far end
        const foot = (f, x, q) => { const c = Math.cos(f.h), n = Math.sin(f.h), out = side * ((q.wall[0] - f.x) * c + (q.wall[2] - f.z) * n - x); return out > 0.16 ? q.wall : f.at(x + side * 0.16, q.y - f.y - 0.3); }, over = (f, x) => f.at(x + side * 0.16, 1.03);
        face(0, 1.03, 0.16, 1.03, CONC); const t0 = over(a, xa), t1 = over(b, xb), f0 = foot(a, xa, qa), f1 = foot(b, xb, qb); if (side < 0) quad(B, t0, t1, f1, f0, LIT); else quad(B, t1, t0, f0, f1, LIT);
        for (const [f, x, q, e] of [[a, xa, qa, i - st], [b, xb, qb, i + 2 * st]]) if (!near(e, side)) { const p = f.at(x, 1.03), r = over(f, x), u = f.at(x, -0.3), w = foot(f, x, q); quad(B, u, [w[0], q.y - 0.3, w[2]], w, p, LIT); quad(B, p, w, r, p, LIT); }
      }
    }
    // the wire: outside every bend, and wherever people sit
    const fence = bridge || outer(s, side) || stands.some((q) => q.side === side && far(s, q.mid) < q.half + 6);
    if (fence) {
      const f = F.at(a.x, a.z), n = f.n, y0 = bridge ? 0.95 : 0.9; for (const [k, x, y] of [[a, xa, y0], [b, xb, y0], [b, xb, 4.1], [a, xa, 4.1]]) { f.a.position.push(...k.at(x + side * 0.25, y)); f.a.aU.push(k === a ? s : s + st * main.ds, y, 1); }
      f.idx.push(n, n + 1, n + 2, n, n + 2, n + 3); f.n += 4;
      if (i % (st * 2) === 0) { beam(B, ...a.at(xa + side * 0.35, 0), ...a.at(xa + side * 0.35, 4.1), 0.09, STEEL); beam(B, ...a.at(xa + side * 0.35, 4.1), ...a.at(xa - side * 0.45, 4.6), 0.07, STEEL); }
    }
    // boards on the rail: in runs, then a rest, and none near a sign that calls. Each is bent along the same points as the rail behind it
    const run = Math.floor(s / 72), c = frame((i + st * 2) * main.ds), sc = c.s;
    if (!bridge && i % (st * 2) === 0 && i + st * 2 < main.n && run % 3 !== 2 && a.k * side < 0.004 && !calls.quiet(s) && !inPit(sc, side) && far(sc, X.over) > X.half + 8 && (outer(b.s, side) && b.edge(side) * side > 11) === out && (outer(sc, side) && c.edge(side) * side > 11) === out) {
      const d = out ? 1.14 : 0.12, xc = tuck(c.edge(side), near(i + st * 2, side)), pt = (f, x, g, y, u, k) => { const p = f.at(x - side * k, 0), q = g.at(y - side * k, 0); return p.map((v, n) => v + (q[n] - v) * u); };
      const foot = (k) => { const P = [pt(a, xa, b, xb, 0.08, k), pt(b, xb, b, xb, 0, k), pt(b, xb, c, xc, 0.92, k)]; return side > 0 ? P.reverse() : P; };
      strip(G.at(a.x, a.z), signs.uv[`ad${(run * 5 + (side > 0 ? 3 : 0) + (((s / 8) | 0) % 2)) % 12}`], foot(d), out ? 1.0 : 0.08, 0.96, 0.62);
      if (out) { const P = foot(1.08); for (let k = 1; k < 3; k++) { const [p, q] = [P[k - 1], P[k]], up = (v, y) => [v[0], v[1] + y, v[2]]; quad(B, up(q, 1.0), up(p, 1.0), up(p, 1.96), up(q, 1.96), DARK); } }
    }
  }
  // mesh of the fence: wires up close, a grey veil further off
  addBatch(F, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { ...U }, vertexShader: 'attribute vec3 aU; varying vec3 vU, vWp; void main(){ vU = aU; vWp = position; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }',
    fragmentShader: `${COMMON} varying vec3 vU, vWp; void main(){ vec2 q = vec2(vU.x + vU.y, vU.x - vU.y) * 6., w = fwidth(q), l = 1. - smoothstep(vec2(.07) - w, vec2(.07) + w, abs(fract(q) - .5)); float k = smoothstep(.25, .8, max(w.x, w.y)), a = mix(max(l.x, l.y) * .55, .12, k); float rope = 1. - smoothstep(.02, .02 + fwidth(vU.y), abs(fract(vU.y * .8) - .5) * 1.25); a = max(a, rope * .4 * (1. - k)); gl_FragColor = vec4(fogged(vec3(.2, .21, .23), vWp), a); }` }));

  yield;
  // ---- brake markers and the name of every bend
  for (const [i, c] of corners.entries()) {
    yield; const slow = c.level > 1 || /130R|Turn 1$|chicane$/.test(c.name), side = -c.dir;
    if (slow) for (const m of [150, 100, 50]) { const f = frame(c.s - m), x = f.edge(side) - side * 0.5; if (far(f.s, X.over) < 24 || corners.some((q) => q !== c && far(f.s, q.mid) < 45)) continue; const p = f.at(x, 1.75); panel(G.at(p[0], p[2]), signs.uv[`m${m}`], ...p, 1.5, 1, f.h, 0.7); beam(S.at(p[0], p[2]), ...f.at(x, 0), ...f.at(x, 1.3), 0.1, STEEL); }
    const f = frame(c.s - 4), x = f.edge(side) + side * 1.2, p = f.at(x, 6.3), b = S.at(p[0], p[2]); if (far(f.s, X.over) < 26) continue;
    panel(G.at(p[0], p[2]), signs.uv[`c${i}`], ...p, 7.2, 2.14, f.h - side * 0.24, 1.15); for (const u of [-2.6, 2.6]) beam(b, p[0] + Math.cos(f.h) * u, p[1] - 8, p[2] + Math.sin(f.h) * u, p[0] + Math.cos(f.h) * u, p[1] - 1, p[2] + Math.sin(f.h) * u, 0.16, STEEL);
    // lit arrows round the outside of the slow ones
    if (c.level > 1 && !calls.list.some((q) => q.arrow && q.near > c.s && q.near < c.end + 60)) { const pc = main.pieces.find((q) => q.s0 <= c.mid && q.s1 >= c.mid); for (let s = pc.s0 + 14; s < pc.s1 - 4; s += 19) { const q = frame(s), xx = q.edge(side) + side * 0.1, w = q.at(xx, 2.1), uv = signs.uv.arrow; panel(G.at(w[0], w[2]), c.dir > 0 ? uv : [uv[2], uv[1], uv[0], uv[3]], ...w, 5.4, 1.35, q.h - side * 0.75, 1.5); } }
  }

  // ---- marshal posts: a hut, a lamp panel. Green all night, red until the lights go out
  const posts = []; for (let s = 70; s < LAP_LENGTH - 20; s += 236) { const side = frame(s).k > 0.002 ? -1 : 1; if (inPit(s, side) || far(s, X.over) < 40) continue; const f = frame(s), x = f.edge(side) + side * 2, p = f.at(x, 0), b = S.at(p[0], p[2]); if (land.out(p[0], p[2]) < 0.4) continue;
    box(b, mat(...f.at(x, 1), 1.8, 3.4, 2, f.h), [0.24, 0.11, 0.03]); box(b, mat(...f.at(x, 2.85), 2.3, 0.14, 2.6, f.h), WHITE); box(b, mat(...f.at(x - side * 0.5, 1.9, -1.02), 1, 0.8, 0.06, f.h), rgb('#ffe2b0', 0.5), 0.15); posts.push([f.at(x - side * 1.3, 3.8, -0.6), f.h]); box(b, mat(...f.at(x - side * 1.3, 3.8, -0.45), 1.7, 1.25, 0.2, f.h), DARK); }
  const pm = new THREE.ShaderMaterial({ uniforms: { ...U, uC: { value: new THREE.Color() } }, vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * viewMatrix * modelMatrix * instanceMatrix * vec4(position, 1.); }', fragmentShader: 'uniform vec3 uC; varying vec2 vUv; void main(){ vec2 q = vUv * vec2(12., 9.); float w = max(fwidth(q.x), .01); float d = mix(smoothstep(.45, .3, length(fract(q) - .5)), .55, smoothstep(.3, .8, w)); gl_FragColor = vec4(uC * d * 2.2 + .004, 1.); }' });
  const im = new THREE.InstancedMesh(new THREE.PlaneGeometry(1.5, 1.05), pm, posts.length), m = new THREE.Matrix4(), e = new THREE.Euler(0, 0, 0, 'YXZ'), q = new THREE.Quaternion(), one = new THREE.Vector3(1, 1, 1), v = new THREE.Vector3(); posts.forEach(([p, h], i) => im.setMatrixAt(i, m.compose(v.set(...p), q.setFromEuler(e.set(0, -h, 0)), one))); im.frustumCulled = false; add(im);
  const GO = new THREE.Color('#1dff6a'), HOLD = new THREE.Color('#ff1420'), WARN = new THREE.Color('#ffb400'), OFF = new THREE.Color(0, 0, 0);
  ticks.push((dt, clock, st, calm) => { pm.uniforms.uC.value.copy(st && st.count > 0 ? HOLD : st && st.sand ? (calm || clock * 4 % 2 < 1 ? WARN : OFF) : GO); });

  yield;
  // ---- the masts that make it day down here
  const heads = []; for (let k = 0; k * 60 < LAP_LENGTH - 20; k++) { if (k % 8 === 7) yield; const s = k * 60, side = k % 2 ? 1 : -1, f = frame(s); let d = inPit(s, side) ? 34 : 4.5; if (stands.some((z) => z.side === side && far(s, z.mid) < z.half + 8)) d = 20; const x = f.edge(side) + side * d, p = f.at(x, 0); if (land.out(p[0], p[2]) < 1.5 || far(s, X.over) < 30 || calls.quiet(s) || calls.list.some((c) => Math.hypot(c.x - p[0], c.z - p[2]) < 70)) continue; // nor any that would shine beside a sign that calls
    const b = S.at(p[0], p[2]), t = f.at(x, 24), y0 = Math.min(land.at(p[0], p[2]), p[1]) - 1; beam(b, p[0], y0, p[2], ...t, 0.42, [0.09, 0.092, 0.102]); box(b, mat(...f.at(x - side * 0.4, 24.4), 0.7, 2.6, 6, f.h), [0.05, 0.05, 0.06]);
    for (let r = 0; r < 3; r++) for (let j = 0; j < 4; j++) box(b, mat(...f.at(x - side * 0.85, 23.5 + r * 0.85, -2.1 + j * 1.4), 0.2, 0.6, 1.1, f.h), [1, 1, 1], 0.95); heads.push(f.at(x - side * 1.2, 24.4)); }
  const gl = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), glowMaterial({ gain: 0.42 }), heads.length * 2), cc = new THREE.Color(); heads.forEach((p, i) => { gl.setMatrixAt(i * 2, m.makeScale(15, 15, 15).setPosition(...p)); gl.setColorAt(i * 2, cc.setRGB(0.85, 0.92, 1)); gl.setMatrixAt(i * 2 + 1, m.makeScale(46, 46, 46).setPosition(p[0], p[1] - 4, p[2])); gl.setColorAt(i * 2 + 1, cc.setRGB(0.05, 0.058, 0.075)); }); gl.frustumCulled = false; add(gl); void lite;
}
