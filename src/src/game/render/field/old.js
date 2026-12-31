// The old plain: squares, right angles, nothing else, the way a very old machine would have worked it out, but of glass. A floor of squares of 40 m that runs to the horizon, blocks in storeys of 8 m, and far off three rows of great steps against a deep blue glow.
// Such a machine had few shades and one measure. So the light here falls off in steps with square corners, on every face and in the glow of the sky alike, a face has one of three blues by its direction, and every body is built in storeys of 8 m.
//   const o = old({ part, M, low });  o.group · o.slab(i, 0..1) the slab outside right angle i (0, 1, 2 in the order of the road): 0 = it rests, a pale body with a bright outline, 1 = all of it white · o.sink(0..1) all lines down to four tenths · o.update(dt) · o.dispose()
// One edge in three carries light, always the same ones: the two upper edges and the upright that meet at the corner the road reaches first. The white slab is the one bright thing. Whoever stands outside the plain sees neither the far rows nor the squares.
// Reads: stuff.js, plan.js (part: where the blocks stand; OLD: the plain), M.main (which corner of a block the road meets first).
import * as THREE from 'three';
import { COMMON, U } from '../lib.js';
import { lineMesh, rnd, free } from './stuff.js';
import { OLD } from './plan.js';

const LINE = '#5f93ff', WHITE = '#f4faff', CELL = OLD.cell, Y = OLD.y, MID = [0, 620, 680, 440], BLOCK = 0, SIDE = 1, FAR = 2, SLAB = 6, PANE = 0, VEIL = 1; // MID: middle and half axes of the ellipse in which the plain counts as "here"
const box4 = (a, b, c, d) => [[a, d], [b, d], [b, c], [a, c]];
const HERE = `float here(){ return smoothstep(.9, .6, length((cameraPosition.xz - vec2(${MID[0]}., ${MID[1]}.)) / vec2(${MID[2]}., ${MID[3]}.))); }`;
/** the glow of the sky in a direction, as if painted on the walls of a square room without end: a low band along the horizon, and over the middle of every wall right angles of light, one inside the other. So it stands at the end of every straight */
const DAWN = /* glsl */ `vec3 dawn(vec3 v){ float m = max(max(abs(v.x), abs(v.z)), .02), h = max(v.y, 0.) / m, u = min(abs(v.x), abs(v.z)) / m, q = clamp(max((u - .10) / .30, (h - .05) / .115), -1., 5.), w = clamp(fwidth(q), .001, .5), n = floor(q) + smoothstep(1. - w, 1., fract(q));
  float side = mix(.4, 1., smoothstep(-.7, .5, dot(v.xz, vec2(.6, .8)))); return (vec3(.008, .036, .22) * exp(-h / .06) + vec3(.0052, .0205, .120) * spow(.60, n + 1.) * (1. - smoothstep(4., 5., q))) * side * smoothstep(-.05, -.002, v.y); }`;

/** faces that know how large they are and where on them a point lies, so the light can fall off from every edge.  aU: along, up, width, height (metres) · aG: step of brightness, height of the whole body, kind, dice · aL: is the left, the right, the upper edge a line of light */
class Faces {
  p = []; n = []; u = []; g = []; l = []; i = [];
  face(q, { kind = BLOCK, tone, tall = 10, seed = 0.5, lit = [0, 0, 0] }) {
    const [A, B, C, D] = q, a = [C[0] - A[0], C[1] - A[1], C[2] - A[2]], b = [D[0] - B[0], D[1] - B[1], D[2] - B[2]], n = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], m = Math.hypot(...n) || 1, w = Math.hypot(B[0] - A[0], B[1] - A[1], B[2] - A[2]), h = Math.hypot(D[0] - A[0], D[1] - A[1], D[2] - A[2]), o = this.p.length / 3;
    const x = n[0] / m, y = n[1] / m, t = tone ?? (y > 0.8 ? 0.62 : x > 0.7 ? 0.64 : x < -0.7 ? 1 : 0.42); // three steps, and two faces that meet never have the same
    q.forEach((c, j) => { this.p.push(...c); this.n.push(x, y, n[2] / m); this.u.push(j === 1 || j === 2 ? w : 0, j > 1 ? h : 0, w, h); this.g.push(t, tall, kind, seed); this.l.push(...lit); }); this.i.push(o, o + 1, o + 2, o, o + 2, o + 3); return this;
  }
  /** a body over four corners. tops: which of its upper edges carry light, up: which uprights */
  body(P, lo, hi, { tops = [], ups = [], base = false, ...o }) {
    for (let i = 0; i < 4; i++) { const p = P[i], q = P[(i + 1) % 4]; this.face([[p[0], lo, p[1]], [q[0], lo, q[1]], [q[0], hi, q[1]], [p[0], hi, p[1]]], { ...o, lit: [+ups.includes(i), +ups.includes((i + 1) % 4), +tops.includes(i)] }); }
    this.face(P.map((v) => [v[0], hi, v[1]]), { ...o, tall: 1 }); if (base) this.face([...P].reverse().map((v) => [v[0], lo, v[1]]), { ...o, tall: 1, tone: 0.34 }); return this;
  }
  geometry() { const g = new THREE.BufferGeometry(); for (const [k, a, s] of [['position', this.p, 3], ['normal', this.n, 3], ['aU', this.u, 4], ['aG', this.g, 4], ['aL', this.l, 3]]) g.setAttribute(k, new THREE.Float32BufferAttribute(a, s)); g.setIndex(this.i); return g; }
}

const bodyStuff = (own) => new THREE.ShaderMaterial({ uniforms: { ...U, uPower: { value: 1 }, ...own },
  vertexShader: /* glsl */ `attribute vec4 aU, aG; attribute vec3 aL; varying vec4 vU, vG; varying vec3 vL, vP, vN; ${HERE}
    void main(){ vU = aU; vG = aG; vL = aL; vN = normal; vec3 p = position; if (aG.z > 1.5 && aG.z < 5.5) p.y = mix(${(Y - 30).toFixed(1)}, p.y, here()); // the far rows rise as you come and are gone for the neighbours
      vP = p; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.); }`,
  fragmentShader: /* glsl */ `${COMMON}
    varying vec4 vU, vG; varying vec3 vL, vP, vN; uniform float uPower; uniform vec3 uK; uniform vec3 uAt[3];
    void main(){
      vec3 V = cameraPosition - vP; float D = length(V); V /= max(D, .01); float px = max(length(fwidth(vP)) * .7, .002), up = vP.y - ${Y.toFixed(1)}, kind = vG.z, tone = vG.x, grain = (h21(gl_FragCoord.xy) - .5) / 1500.;
      vec3 blue = vec3(.045, .17, .80), air = mix(uFog, uFogTop, .45) + vec3(.003, .013, .062) * uPower, col; float nv = clamp(abs(dot(vN, V)), 0., 1.), F = .04 + .96 * spow(1. - nv, 5.), take = .55;
      float l = vU.x, r = vU.z - vU.x, t = vU.w - vU.y; // metres to the left, the right, the upper edge
      if (kind < .5) { // a block
        float S = clamp(.22 * min(vU.z, vU.w), .3, 5.); vec3 reach = S * (.55 + .45 * vL); float m = min(t / reach.z, min(l / reach.x, r / reach.y)), q = min(m * 1.5, 4.), w = clamp(fwidth(q), .001, .5), n = floor(q) + smoothstep(1. - w, 1., fract(q)); // how many steps from the nearest edge: a light edge reaches further
        float fall = mix(.50, 1., mix(exp(-m * 1.1), spow(.52, n), .6)), lamp = vL.z * exp(-t / (S * .34)) + vL.x * exp(-l / (S * .34)) + vL.y * exp(-r / (S * .34)), low_ = smoothstep(.40, 0., up / max(vG.y, 1.)) * step(1.5, vG.y);
        col = blue * tone * (.02 + uPower * (.20 * fall + .13 * lamp)); col *= .94 + .12 * vn(vU.xy * .11 + vG.w * 40.);
        col *= mix(1., .22 + 1.1 * sq(clamp(vU.y / vU.w, 0., 1.)), step(1.1, vG.y) * step(vG.y, 1.5)); // the stones at the road: light above, gone at the foot
        float storey = abs(fract(up / 8. + .5) - .5) * 8., seam = smoothstep(.05 + px, .05, storey) * min(1., .07 / px) * step(1., t) * step(1.5, vG.y) * smoothstep(.0, .3, up); col *= 1. - .5 * seam; // a joint at every storey, from edge to edge
        col += uFogTop * F * .4 + vec3(.010, .044, .27) * uPower * F * exp(-abs(reflect(-V, vN).y) / .10) * .35; // edge on, the glass has the glow of the horizon in it
        vec3 white = vec3(0.); for (int i = 0; i < 3; i++) { vec3 to = uAt[i] + vec3(0., 4., 0.) - vP; float d = max(length(to), 1.), k = i == 0 ? uK.x : i == 1 ? uK.y : uK.z; white += vec3(.62, .78, 1.) * (.35 + .65 * k) * max(0., dot(vN, to / d)) * exp(-d / 26.); } col += white * (.10 + .5 * blue * tone) * uPower * .5;
        col = mix(col, air, low_ * mix(.42, .80, smoothstep(20., 260., D))) * exp(min(0., up) / 1.6); // what hangs below the plain goes dark at once
        col *= 1. - .85 * smoothstep(.16 + px, .16, up) * min(1., .3 / px) * step(1.5, vG.y); } // and where it stands on the floor there is a dark line
      else if (kind < 1.5) col = blue * (.004 + uPower * .02 * exp(-t / .3)) + uFogTop * F * .3; // the side of the road, down to the floor: black glass
      else if (kind < 5.5) { float row = kind - 2.; // the far rows: shapes. The further off, the more of the glow lies before them, each row one step
        col = mix(vec3(.0016, .0060, .036), vec3(.0036, .0142, .083), row * .5) * (.70 + .5 * tone); col += blue * uPower * .10 * (.6 + .4 * row) * exp(-up / 40.); take = 0.; }
      else { float i = kind - 6., k = i < .5 ? uK.x : i < 1.5 ? uK.y : uK.z, h = clamp(up / max(vG.y, 1.), 0., 1.), e = min(t, min(l, r)), at = k * 1.1 - .05, on = step(.001, k), fill = max(smoothstep(at + .012, at - .012, h) * on, step(.999, k)), front = exp(-max(0., h - at) * 7.) * on * (1. - fill); // the slab: it fills from the foot up
        float side = vU.z > 10. ? 1. : .34, rim = exp(-e / .55) * (vU.z > 10. ? 1. : .4); vec3 snow = vec3(.90, .955, 1.); vec3 rest = snow * vec3(.86, .94, 1.) * (.62 + .12 * h + .20 * rim) * uPower + uFogTop * F * .4;
        col = (mix(rest, snow * (1. + .12 * rim), fill) + vec3(.10, .15, .24) * front) * side; take = .15; }
      gl_FragColor = vec4(landmark(col, vP, take) + grain, 1.);
    }` });

/** what one sees through: the rail as a clear pane, so that the squares begin right beside the road, and the blue air over the northern rim, that keeps the round houses of the next place out of a world of right angles. It parts where the road goes on, and before whoever comes near */
const airStuff = () => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: { ...U, uPower: { value: 1 } },
  vertexShader: `attribute vec4 aU, aG; varying vec4 vU; varying vec3 vP, vN; varying float vKind, vIn; ${HERE} void main(){ vU = aU; vN = normal; vKind = aG.z; vIn = here(); vP = position; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }`,
  fragmentShader: /* glsl */ `${COMMON} varying vec4 vU; varying vec3 vP, vN; varying float vKind, vIn; uniform float uPower; ${DAWN}
    void main(){ vec3 v = vP - cameraPosition; float D = length(v); v /= max(D, .01); float a; vec3 c;
      vec3 sky = mix(uFog, uFogTop, clamp(v.y * 3.2 + .1, 0., 1.)) + dawn(v) * vIn; float F = .04 + .96 * spow(1. - clamp(abs(dot(vN, v)), 0., 1.), 5.);
      if (vKind > .5) { a = .90 * vIn * smoothstep(20., 170., cameraPosition.z - vP.z) * smoothstep(22., 66., abs(vP.x)) * smoothstep(${(Y + 190).toFixed(1)}, ${(Y + 120).toFixed(1)}, vP.y); c = sky * a; }
      else { float t = vU.w - vU.y; a = .30 + .4 * F; c = uFogTop * F * .25 + vec3(.045, .17, .80) * uPower * (.07 * exp(-t / .06) + .016 * exp(-t / .3)); }
      gl_FragColor = vec4(c, a); }` });

/** the floor: squares as soft light in glass. Over the plain itself it only adds to what lies there, beyond its rim it is the glass as well */
function squares(own, low) {
  const p = [], ix = []; for (const [a, b, c, d] of [[-OLD.x, OLD.x, OLD.z0, OLD.z1], [OLD.x, 1500, 60, 2100], [-1100, OLD.x, OLD.z1, 2100]]) { const o = p.length / 3; for (const v of box4(a, b, c, d)) p.push(v[0], Y + 0.02, v[1]); ix.push(o, o + 1, o + 2, o, o + 2, o + 3); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix);
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, defines: low ? { FEW: 1 } : {}, uniforms: { ...U, uPower: { value: 1 }, ...own },
    vertexShader: `varying vec3 vP; varying float vIn; ${HERE} void main(){ vP = position; vIn = here(); gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); gl_Position.z -= .0006; }`, // a hair nearer than the floor it lies on, by the same share of the way at any distance
    fragmentShader: /* glsl */ `${COMMON} varying vec3 vP; varying float vIn; uniform vec2 uGate; uniform vec3 uK; uniform vec3 uAt[3]; uniform float uSink, uPower;
      // lines at every step_ metres: never thinner than a point and a half of the picture, and paler only when the next line comes too close to be told from it
      vec2 rows_(vec2 q, float step_, float w, vec2 px, float wide){ vec2 g = abs(fract(q / step_ + .5) - .5) * step_, k = max(vec2(w), px * .75); return smoothstep(k + px * .5, k - px * .5, g) * smoothstep(vec2(3.), vec2(wide), step_ / px); }
      void main(){ vec3 V = cameraPosition - vP; float D = length(V); vec2 q = vP.xz - vec2(${(-OLD.x).toFixed(1)}, ${OLD.z0.toFixed(1)}), dx = dFdx(vP.xz), dy = dFdy(vP.xz), px = max(sqrt(dx * dx + dy * dy), vec2(.002)), g = abs(fract(q / ${CELL}. + .5) - .5) * ${CELL}., near = smoothstep(vec2(3.), vec2(26.), ${CELL}. / px);
        vec2 core = rows_(q, ${CELL}., .09, px, 26.), halo = exp(-g / (.9 + px)) * near; float away = exp(-sq(D / 620.));
        float k = max(core.x, core.y) * .95 + (halo.x + halo.y) * .20 + (2. - near.x - near.y) * .035; // squares too narrow for the picture run together into an even light
        #ifndef FEW
        vec2 fine = rows_(q, 8., .03, px, 13.); k += max(fine.x, fine.y) * mix(.24, .62, smoothstep(90., 15., D)) * smoothstep(240., 60., D);
        #endif
        k += floor(h21(floor(q / ${CELL}.)) * 3.) * .03; // every square has one of three shades
        vec3 c = vec3(.11, .32, 1.) * k * away * (1. - .6 * uSink); // what a white slab throws on the glass before it
        for (int i = 0; i < 3; i++) { float s = .35 + .65 * (i == 0 ? uK.x : i == 1 ? uK.y : uK.z), d = length(vP.xz - uAt[i].xz); c += vec3(.5, .7, 1.) * s * .09 * exp(-d / 20.); }
        float rim = max(max(-${OLD.x}. - vP.x, vP.x - ${OLD.x}.), max(${OLD.z0}. - vP.z, vP.z - ${OLD.z1}.)), over = smoothstep(0., 60., rim), end = smoothstep(60., 260., vP.z) * smoothstep(-1100., -800., vP.x) * (1. - step(uGate.x, vP.z) * step(vP.z, uGate.y) * step(vP.x, -370.));
        vec3 body = mix(vec3(.0012, .003, .014), vec3(.0070, .0290, .175), 1. - exp(-sq(D / 720.))); c += body * over;
        gl_FragColor = vec4((c * uPower + (h21(gl_FragCoord.xy) - .5) / 1500. * over) * vIn * end, over * vIn * end); }` })); m.name = 'squares'; return m;
}

/** the glow behind the far rows, on the inside of a drum */
function sky() {
  const g = new THREE.CylinderGeometry(2000, 2000, 4200, 40, 1, true).translate(MID[0], 2000, MID[1]), m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.BackSide, blending: THREE.AdditiveBlending, uniforms: { ...U },
    vertexShader: `varying vec3 vP; varying float vIn; ${HERE} void main(){ vP = position; vIn = here(); gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }`,
    fragmentShader: `${COMMON} varying vec3 vP; varying float vIn; ${DAWN} void main(){ vec3 v = vP - cameraPosition; gl_FragColor = vec4(dawn(v / max(length(v), .01)) * vIn + (h21(gl_FragCoord.xy) - .5) / 3000., 1.); }` })); m.name = 'glow'; m.renderOrder = -1; return m;
}

export function old({ part, M, low = false }) {
  const own = { uSink: { value: 0 }, uTide: { value: 0 }, uK: { value: new THREE.Vector3() }, uGate: { value: new THREE.Vector2(1e9, 1e9) }, uAt: { value: [0, 1, 2].map(() => new THREE.Vector3(0, -1e4, 0)) } }, group = new THREE.Group(), L = [], S = new Faces(), G = new Faces(); group.name = 'old';
  const slabs = part.solids.filter((q) => q.kind === 'rush' && q.poly.some((v, i) => { const w = q.poly[(i + 1) % 4]; return Math.hypot(v[0] - w[0], v[1] - w[1]) > 20; })), A = M?.main;
  /** the corner the road comes to first: there the light of a block turns and goes down */
  const corner = (P) => { let best = 0, m = 1e18; if (A) P.forEach((v, i) => { let d = 1e18; for (let j = Math.floor(5250 / A.ds); j < A.n; j += 5) { const e = Math.hypot(A.X[j] - v[0], A.Z[j] - v[1]) + j * A.ds * 0.03; if (e < d) d = e; } if (d < m) { m = d; best = i; } }); return best; };
  /** a box, and light on the edges that meet at its corner k: 'top' the two upper ones, 'down' the upright too */
  const cube = (a, b, c, d, lo, hi, o, light = 'top down') => {
    const P = box4(a, b, c, d), k = o.k, tops = light.includes('top') ? [k, (k + 3) % 4] : [], ups = light.includes('down') ? [k] : []; S.body(P, lo, hi, { ...o, tall: o.tall ?? hi - Y, tops, ups, base: lo > Y + 1 });
    for (const i of tops) { const p = P[i], q = P[(i + 1) % 4]; L.push([[p[0], hi + 0.03, p[1]], [q[0], hi + 0.03, q[1]], 0.12, LINE, 1]); } for (const i of ups) L.push([[P[i][0], lo, P[i][1]], [P[i][0], hi, P[i][1]], 0.12, LINE, 1, -1]); };
  part.solids.forEach((q, i) => {
    const P = q.poly; if (slabs.includes(q)) { S.body(P, q.y0, q.y1, { kind: SLAB + slabs.indexOf(q), tall: q.y1 - Y }); return; }
    if (q.kind !== 'block') { S.body(P, q.y0, q.y1, { tall: 1.2, seed: 0.5, tops: [0, 1, 2, 3] }); for (let n = 0; n < 4; n++) { const u = P[n], v = P[(n + 1) % 4]; L.push([[u[0], q.y1 + 0.02, u[1]], [v[0], q.y1 + 0.02, v[1]], 0.04, LINE, 0.55]); } return; } // the stones at the road, one every twenty metres, all the same: the beat of the ride
    const xs = P.map((v) => v[0]), zs = P.map((v) => v[1]), a = Math.min(...xs), b = Math.max(...xs), c = Math.min(...zs), d = Math.max(...zs), h = q.y1 - Y, s = (n) => Y + Math.max(8, Math.round((h * n) / 8) * 8), m = (a + b) / 2, n = (c + d) / 2, k = Math.floor(rnd(i * 3.3 + 1) * 5.999), g = 8, o = { k: corner(box4(a, b, c, d)), tall: h, seed: rnd(i + 0.5) }, west = o.k === 0 || o.k === 3;
    if (h < 12 || low) cube(a, b, c, d, q.y0, q.y1, o);                                                                                                                             // plain
    else if (k < 2) { cube(a, b, c, d, q.y0, s(0.4), o); cube(a + g, b - g, c + g, d - g, s(0.4), s(0.75), o); cube(a + 2 * g, b - 2 * g, c + 2 * g, d - 2 * g, s(0.75), s(1.1), o); } // steps
    else if (k === 2) { cube(a, a + g, c, d, q.y0, q.y1, o, west ? 'down' : ''); cube(b - g, b, c, d, q.y0, q.y1, o, west ? '' : 'down'); cube(a, b, c, d, q.y1, q.y1 + 8, o, 'top down'); } // two walls and a lid: a square gate
    else if (k === 3) { cube(a, m, c, n, q.y0, s(1.25), o); cube(m, b, c, n, q.y0, s(0.6), o); cube(a, m, n, d, q.y0, s(0.85), o); cube(m, b, n, d, q.y0, s(0.3), o); }           // four quarters, four heights
    else if (k === 4) { cube(a, b, c, d, q.y0, s(0.55), o); cube(a + g, a + 2 * g, c + g, c + 2 * g, s(0.55), s(1.4), o); }                                                      // flat, with a tower on it
    else cube(a, b, c, d, q.y0, q.y1, o); });
  const gate = [1e9, 1e9]; if (A) for (let j = Math.floor(5100 / A.ds); j < A.n; j++) if (Math.abs(A.X[j] + OLD.x) < 12 && A.Y[j] < Y + 0.3) { const w = Math.max(A.WL?.[j] || 8, A.WR?.[j] || 8) + 0.6; gate[0] = Math.min(gate[0], A.Z[j] - w); gate[1] = Math.max(gate[1] > 1e8 ? -1e9 : gate[1], A.Z[j] + w); } own.uGate.value.set(...gate); // the road comes in a little lower than the plain: its rim and its floor are open there
  let rail = true; // plan.js writes the rail first, then the rim of the plain, 40 m high, then what the road stands on
  for (const { p } of part.quads) {
    const ys = p.map((v) => v[1]), tall = Math.max(...ys) - Math.min(...ys), o = { kind: tall < 2.2 ? SIDE : BLOCK, tall: Math.max(tall, 1), tone: 0.34 }, [a, b, c, d] = p, z0 = Math.min(a[2], b[2]), z1 = Math.max(a[2], b[2]); if (tall > 39) rail = false; if (rail) { G.face(p, { kind: PANE }); continue; }
    if (tall < 39 || Math.abs(a[0] + OLD.x) > 1 || Math.abs(b[0] + OLD.x) > 1 || gate[0] < z0 || gate[1] > z1) { S.face(p, o); continue; }
    const to = (z) => { const t = (z - a[2]) / (b[2] - a[2]), l = (u, v) => u.map((e, k) => e + (v[k] - e) * t); return [l(a, b), l(d, c)]; }, [e, f] = [...gate].sort((u, v) => Math.abs(u - a[2]) - Math.abs(v - a[2])).map(to); S.face([a, e[0], e[1], d], o); S.face([f[0], b, c, f[1]], o); }
  // the far rows: 600, 750 and 900 m beyond the last bend, to the east and to the south, the further the higher. Every shape is steps from both sides, a stair from one side, or a slab, in whole squares and whole storeys
  const great = (x, z, long, h, row, r, side) => { const o = { kind: FAR + row, tall: h, seed: r }, put = (u, w, d, hi) => { const [dx, dz, a, b] = side ? [u, 0, w, d] : [0, u, d, w]; S.body(box4(x + dx - a / 2, x + dx + a / 2, z + dz - b / 2, z + dz + b / 2), Y - 30, Y + hi, o); }, n = r < 0.45 ? 3 : 4, up = (i) => Math.round((h * (i + 1)) / n / 8) * 8;
    if (r < 0.45) for (let i = 0; i < n; i++) put(0, long - i * 80, 100 - i * 20, up(i)); else if (r < 0.8) for (let i = 0; i < n; i++) put(((r < 0.62 ? 1 : -1) * i * 40) / 2, long - i * 40, 100 - i, up(i)); else put(0, 80, 60, h * 1.25); };
  for (let row = 0; row < (low ? 2 : 3); row++) for (const side of [0, 1]) for (let i = 0; i < 7; i++) { const off = 600 + 150 * row, r = frac(i * 0.618 + row * 0.37 + side * 0.21 + 0.05), e = rnd(row * 13 + side * 7 + i * 2.9 + 5), long = r < 0.45 ? 240 : 200 + 40 * Math.round(e), at = (side ? -940 : 180) + 40 * Math.round(((i + row * 0.41) * (300 + 20 * row)) / 40), h = 8 * Math.round((56 + 40 * e) * (1 + 0.6 * row) / 8); if (at > (side ? off : 772 + off)) continue; great(side ? at : off + 40, side ? 772 + off + 40 : at, long, h, row, r, side); }
  // the light on the rail comes in short pieces, and where two of them meet it would lie double. In a straight they become one, up to 40 m long
  let open = []; for (const [p, q, w, c, k] of part.lines) if (w < 0.09) { const u = open.find((v) => Math.hypot(v[1][0] - p[0], v[1][1] - p[1], v[1][2] - p[2]) < 0.05), len = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]); if (u && len(u[0], q) < 41 && len(u[0], p) + len(p, q) - len(u[0], q) < 0.004) { u[1] = q; continue; } const v = [p, q, 0.06, c, k * 0.36]; open = [...open, v].slice(-4); L.push(v); } for (const v of L) if (v[2] === 0.06) { const [p, q] = v, d = p.map((e, i) => (q[i] - e) * 0.012 / Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2])); v[0] = p.map((e, i) => e + d[i]); v[1] = q.map((e, i) => e - d[i]); } // a hand's breadth between them, that their round ends fill
  for (const l of part.lines) if (l[2] === 0.1 || l[2] === 0.14) L.push([l[0], l[1], l[2], l[3], l[4] * (l[2] === 0.1 ? 0.25 : 0.5)]); // where the road stands on the floor. The edges of the blocks are drawn anew, on the shapes that stand there now
  slabs.forEach((q, i) => { const P = q.poly, T = q.y1 + 0.05; own.uAt.value[i].set((P[0][0] + P[2][0]) / 2, Y, (P[0][1] + P[2][1]) / 2); for (let k = 0; k < 4; k++) { const p = P[k], v = P[(k + 1) % 4]; L.push([[p[0], T, p[1]], [v[0], T, v[1]], 0.2, WHITE, 1, i + 1], [[p[0], Y, p[1]], [p[0], T, p[1]], 0.2, WHITE, 1, i + 1]); } });
  const dark = new THREE.Mesh(S.geometry(), bodyStuff({ uK: own.uK, uAt: own.uAt })); dark.name = 'dark'; group.add(dark);
  // near by a line steps back behind the face it belongs to, from afar it is gone before it could flicker. An upright runs out downwards, into the haze
  const lines = lineMesh(L, { haze: 0.5, far: [420, 1000], uniforms: { uSink: own.uSink, uTide: own.uTide }, head: 'uniform float uSink, uTide;', paint: 'float d_ = length(cameraPosition - vP), own_ = step(vTag, .5); c *= (1. - .6 * uSink) * mix(1., (1. - .04 * step(.5, fract(uTide * 8.))) * mix(.32, .8, smoothstep(20., 130., d_)), own_) * mix(1., smoothstep(.12, .95, vT), step(vTag, -.5));' }); lines.renderOrder = 3; group.add(lines); // a breath of four in a hundred, as on an old tube
  group.add(squares({ uGate: own.uGate, uK: own.uK, uAt: own.uAt, uSink: own.uSink }, low));
  G.face([[-1300, Y - 40, OLD.z0 - 1], [1500, Y - 40, OLD.z0 - 1], [1500, Y + 200, OLD.z0 - 1], [-1300, Y + 200, OLD.z0 - 1]], { kind: VEIL }); const clear = new THREE.Mesh(G.geometry(), airStuff()); clear.name = 'clear'; clear.renderOrder = 2; group.add(clear); // after the lights of the next place, before its own
  group.add(sky());
  return { group, slab(i, k) { if (i >= 0 && i < 3) own.uK.value.setComponent(i, k); }, sink(k) { own.uSink.value = k; }, update(dt) { own.uTide.value = (own.uTide.value + dt) % 3600; }, dispose() { free(group); } };
}
function frac(x) { return x - Math.floor(x); }
