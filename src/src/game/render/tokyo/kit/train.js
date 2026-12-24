// The loop line over the street: a riveted steel viaduct on portal piers, overhead wire and sound barriers, and a lit commuter
// train of plain steel cars with a green stripe, people standing in the windows. Both follow the same line.
import * as THREE from 'three';
import { finish } from '../../batch.js';
import { Beams, Solids, Lamps, part, line as makeLine, clamp } from './marks-lib.js';

export const TRACK = 1.95;      // each track's distance from the middle of the viaduct
const PAINT = [0.13, 0.185, 0.17], PAINT2 = [0.1, 0.135, 0.125], CON = [0.27, 0.265, 0.26], RAIL = [0.4, 0.38, 0.36];

/**
 * line: points at rail height ([x, y, z] or {x, y, z}), or leave it out for a straight line of `length` along x with the rails at `height`.
 * span: from pier to pier. gaps: [[from, to], ...] metres along where no pier may stand (a street passing under); the girders deepen there.
 * barrier: height of the sound barriers above the rails, 0 for none. under: strip lamps beneath the deck. Clear height under the girders is about height - 2.3.
 */
export const makeViaduct = (o) => finish(viaductSteps(o));
export function* viaductSteps({ line = null, length = 240, height = 7.6, span = 22, gaps = [], barrier = 0.95, wires = true, under = true, light = 1, quality = 'high', haze = 1 } = {}) {
  const L = makeLine(line || [[-length / 2, height, 0], [length / 2, height, 0]]), q = quality === 'high' ? 3 : quality === 'mid' ? 2 : 1;
  const B = new Beams(), S = new Solids(), G = new Lamps(), at = L.off.bind(L), ground = 0, W = 4.75;
  const straight = L.curve.isLineCurve3, inGap = (s) => gaps.some(([a, b]) => s > a - 1 && s < b + 1);
  const piers = []; { const n = Math.max(1, Math.round(L.length / span)); for (let i = 0; i <= n; i++) { let s = clamp((i / n) * L.length, 1.2, L.length - 1.2); if (inGap(s)) { const g = gaps.find(([a, b]) => s > a - 1 && s < b + 1); s = s - g[0] < g[1] - s ? g[0] - 1.2 : g[1] + 1.2; } if (s > 0 && s < L.length && !piers.some((p) => Math.abs(p - s) < 5)) piers.push(s); } }
  // the floodlight of a street is what the street gives it: strongest underneath, more by a lamp under the deck
  const strip = (prof, y0, c, f, { step = straight ? 24 : 5, from = 0, to = L.length } = {}) => {
    const n = Math.max(1, Math.ceil((to - from) / step));
    for (let i = 0; i < n; i++) { const a = from + ((to - from) * i) / n, b = from + ((to - from) * (i + 1)) / n; for (let k = 0; k < prof.length - 1; k++) { const [z0, h0] = prof[k], [z1, h1] = prof[k + 1]; S.quad(at(a, h0 + y0, z0), at(b, h0 + y0, z0), at(b, h1 + y0, z1), at(a, h1 + y0, z1), c, f); } }
  };
  const plate = (z, y0, y1, t, c, f, o) => strip([[z + t / 2, y0], [z + t / 2, y1], [z - t / 2, y1], [z - t / 2, y0], [z + t / 2, y0]], 0, c, f, o);
  const top = -0.55, bot = -2.15; // the girders, below the rails
  // deck and ballast
  strip([[W, top], [W, top + 0.28], [-W, top + 0.28], [-W, top], [W, top]], 0, CON, 0.35);
  yield; strip([[W - 0.5, top + 0.28], [W - 1, top + 0.42], [-W + 1, top + 0.42], [-W + 0.5, top + 0.28]], 0, [0.09, 0.085, 0.08], 0.2);
  for (const t of [-TRACK, TRACK]) for (const r of [-0.53, 0.53]) yield strip([[t + r + 0.035, -0.14], [t + r + 0.035, 0], [t + r - 0.035, 0], [t + r - 0.035, -0.14]], 0, RAIL, 0.6);
  yield;
  // four girders, the outer pair with stiffeners you can count
  const gz = [-3.7, -1.35, 1.35, 3.7];
  for (const z of gz) { yield; plate(z, bot, top, 0.05, PAINT, 0.8); plate(z, bot, bot + 0.07, 0.5, PAINT, 1.1); if (Math.abs(z) > 3) plate(z, top - 0.07, top, 0.5, PAINT, 0.6); }
  const st = q === 3 ? 1.5 : 3;
  for (let s = 0.5; s < L.length; s += st) {
    for (const e of [-1, 1]) { const z = e * 3.7; B.add(at(s, bot + 0.05, z + e * 0.1), at(s, top - 0.05, z + e * 0.1), 0.16, PAINT, { d: 0.05, flood: 0.75 }); }
    if (q > 1 && Math.round(s / st) % 2 === 0) for (const e of [-1, 1]) B.add(at(s, top - 0.75, e * 3.75), at(s, top - 0.02, e * W), 0.1, PAINT, { flood: 0.8 }); // brackets under the walkway
  }
  yield;
  for (let s = 1; s < L.length; s += q === 3 ? 3 : 6) { // cross frames between the girders
    B.add(at(s, top - 0.25, -3.7), at(s, top - 0.25, 3.7), 0.2, PAINT2, { flood: 0.8 }); if (q === 1) continue;
    B.add(at(s, bot + 0.2, -3.7), at(s, bot + 0.2, 3.7), 0.14, PAINT2, { flood: 1 });
    if (q === 3) for (let k = 0; k < 3; k++) { B.add(at(s, bot + 0.2, gz[k]), at(s, top - 0.3, gz[k + 1]), 0.1, PAINT2, { flood: 0.9 }); B.add(at(s, top - 0.3, gz[k]), at(s, bot + 0.2, gz[k + 1]), 0.1, PAINT2, { flood: 0.9 }); }
  }
  yield;
  // rivet lines and pipes along the outer face
  for (const e of [-1, 1]) { const n = Math.ceil(L.length / (straight ? 24 : 5)); for (let i = 0; i < n; i++) { const a = (L.length * i) / n, b = (L.length * (i + 1)) / n; B.add(at(a, bot + 0.55, e * 3.98), at(b, bot + 0.55, e * 3.98), 0.11, CON, { flood: 0.9 }); if (q > 1) B.add(at(a, bot + 0.36, e * 3.94), at(b, bot + 0.36, e * 3.94), 0.06, PAINT2, { flood: 0.8 }); } }

  yield;
  // sound barriers: ribbed panels between posts
  if (barrier) {
    for (const e of [-1, 1]) {
      plate(e * (W - 0.06), top, barrier, 0.06, [0.33, 0.35, 0.36], 0.34); plate(e * (W - 0.06), barrier, barrier + 0.07, 0.16, [0.42, 0.44, 0.45], 0.5);
      for (let s = 0; s <= L.length; s += 2) { B.add(at(s, top, e * W), at(s, barrier + 0.11, e * W), 0.12, [0.24, 0.26, 0.27], { flood: 0.42 }); }
      if (q === 3) for (let y = -0.3; y < barrier - 0.1; y += 0.32) { const n = Math.ceil(L.length / (straight ? 24 : 5)); for (let i = 0; i < n; i++) B.add(at((L.length * i) / n, y, e * (W - 0.01)), at((L.length * (i + 1)) / n, y, e * (W - 0.01)), 0.035, [0.17, 0.18, 0.19], { flood: 0.3 }); }
    }
  }
  yield;
  // piers: two box columns, a haunched head, a footing painted for the traffic
  for (const s of piers) {
    const o = L.at(s, {}), ry = o.ry, H = o.p.y - ground, P = (y, z, u = 0) => at(s + u, y - H, z), cw = 0.95, yb = H + bot, wide = 3.55;
    const box = (z, y, w, h, d, c, f, x = 0) => { const p = P(y, z, x); S.box(p[0], p[1], p[2], w, h, d, c, f, { ry }); };
    for (const e of [-1, 1]) {
      box(e * wide, yb / 2, cw, yb, cw, PAINT, 0.95); if (q > 1) for (const u of [-1, 1]) for (const v of [-1, 1]) B.add(P(1.4, e * wide + v * 0.47, u * 0.47), P(yb - 0.9, e * wide + v * 0.47, u * 0.47), 0.09, PAINT2, { flood: 0.9 });
      box(e * wide, 0.55, cw + 0.55, 1.1, cw + 0.55, CON, 0.9); // footing
      for (let k = 0; k < 4; k++) box(e * wide, 1.15 + k * 0.22, cw + 0.05, 0.22, cw + 0.05, k % 2 ? [0.62, 0.42, 0.03] : [0.025, 0.025, 0.025], 1);
      if (q > 1) for (const u of [-1, 1]) { B.add(P(yb - 1.9, e * wide, u * 0.2), P(yb - 0.55, e * (wide - 1.4), u * 0.2), 0.26, PAINT, { flood: 1 }); }
    }
    box(0, yb - 0.45, 0.95, 0.9, 8.4, PAINT, 1.05); box(0, yb - 0.93, 1.15, 0.07, 8.6, PAINT, 1.2);
  }
  // where a street passes: a striped height bar and strip lamps
  for (const [a, b] of gaps) for (const e of [-1, 1]) { const m = Math.round((b - a) / 0.8); for (let i = 0; i < m; i++) B.add(at(a + ((b - a) * i) / m, bot - 0.1, e * 4.12), at(a + ((b - a) * (i + 1)) / m, bot - 0.1, e * 4.12), 0.24, i % 2 ? [0.75, 0.5, 0.03] : [0.03, 0.03, 0.03], { flood: 1.4 }); }
  if (under) for (let s = 4; s < L.length - 2; s += q === 1 ? 12 : 6) for (const z of q === 1 ? [0] : [-2.5, 2.5]) { B.add(at(s - 0.6, bot + 0.02, z), at(s + 0.6, bot + 0.02, z), 0.1, [0.82, 0.95, 1], { d: 0.07, glow: 2.6 * light }); const p = at(s, bot - 0.1, z); G.add(p[0], p[1], p[2], 3.4, [0.3, 0.36, 0.4]); }
  yield;
  // overhead line: portal masts, a sagging messenger, a level contact wire, droppers
  if (wires) {
    const pitch = 44, n = Math.max(1, Math.round((L.length - 6) / pitch)), Y = 5.05, H = 6.6, mast = [0.3, 0.32, 0.33];
    for (let i = 0; i <= n; i++) {
      const s = 3 + ((L.length - 6) * i) / n;
      for (const e of [-1, 1]) { const z = e * (W + 0.3); if (q > 1) { for (const [u, v] of [[-0.17, -0.17], [0.17, -0.17], [0.17, 0.17], [-0.17, 0.17]]) B.add(at(s + u, -0.6, z + v), at(s + u, H + 0.5, z + v), 0.07, mast, { flood: 0.5 }); for (let k = 0; k < 14; k++) { const y = -0.5 + k * 0.5, o = k % 2 ? 0.17 : -0.17; B.add(at(s - o, y, z + 0.17), at(s + o, y + 0.5, z + 0.17), 0.035, mast, { flood: 0.5 }); B.add(at(s + 0.17, y, z - o), at(s + 0.17, y + 0.5, z + o), 0.035, mast, { flood: 0.5 }); } } else B.add(at(s, -0.6, z), at(s, H + 0.5, z), 0.3, mast, { flood: 0.4 }); }
      for (const y of [H - 0.25, H + 0.25]) B.add(at(s, y, -W - 0.3), at(s, y, W + 0.3), 0.08, mast, { flood: 0.45 });
      for (let k = 0; k < 14 && q > 1; k++) { const z = -W + (k * W * 2) / 14, z1 = z + (W * 2) / 14; B.add(at(s, H + (k % 2 ? 0.25 : -0.25), z), at(s, H + (k % 2 ? -0.25 : 0.25), z1), 0.045, mast, { flood: 0.45 }); }
      for (const t of [-TRACK, TRACK]) { B.add(at(s, H - 0.25, t), at(s, Y + 0.62, t), 0.09, [0.4, 0.3, 0.24], { flood: 0.5 }); if (q > 1) B.add(at(s, H - 0.5, t + 1.3), at(s, Y + 0.08, t), 0.05, mast, { flood: 0.5 }); }
      if (i === n) break;
      const s1 = 3 + ((L.length - 6) * (i + 1)) / n, m = 10, mess = (u) => Y + 0.62 + 0.5 - 2 * u * (1 - u) * 0.95 * 1 + 0;
      for (const t of [-TRACK, TRACK]) for (let k = 0; k < m; k++) { const u = k / m, v = (k + 1) / m, a = s + (s1 - s) * u, b = s + (s1 - s) * v; B.add(at(a, mess(u) - 0.0, t), at(b, mess(v), t), 0.026, [0.08, 0.075, 0.07], { flood: 0.4 }); B.add(at(a, Y, t), at(b, Y, t), 0.03, [0.16, 0.1, 0.07], { flood: 0.4 }); if (q > 1) B.add(at(a, Y, t), at(a, mess(u), t), 0.012, [0.1, 0.1, 0.1], { flood: 0.4 }); }
      for (const e of [-1, 1]) B.add(at(s, H + 0.45, e * (W + 0.3)), at(s1, H + 0.45, e * (W + 0.3)), 0.035, [0.05, 0.05, 0.055], { flood: 0.4 });
    }
    // a signal at the far end of each side
    G.add(...at(L.length - 5, 3.6, W - 0.6), 1.5, [0.2, 1.8, 0.9]); G.add(...at(5, 3.6, -W + 0.6), 1.5, [2.2, 0.15, 0.08]);
  }
  const m = { haze, flood: [1.05 * light, 1.02 * light, 1.05 * light], floodDir: [0.2, -0.75, 0.6] };
  return part('viaduct', [S.mesh({ ...m, grime: 0.28, side: THREE.DoubleSide }), B.mesh({ ...m, soft: q === 1 }), G.n ? G.mesh({ haze, gain: light }) : null], { extra: { line: L, length: L.length, piers: piers.map((s) => L.at(s, {})).map((o) => [o.p.x, o.p.z]) } });
}

// ---------------------------------------------------------------- the train
const CAR = 19.5, PITCH = 20, HW = 1.475, FLOOR = 1.13;
const INSIDE = /* glsl */ `
uniform vec3 uStripe;
// look through the glass: a lit box with two rows of ceiling tubes, seats along the walls, people standing at the straps
vec3 carriage(vec3 p, vec3 r, float car){
  float s = sign(p.z); r /= max(abs(r.z), 1e-4); // one step = one metre across the car
  float tF = 2.78, tC = r.y > 0. ? (3.36 - p.y) / r.y : 1e3, tD = r.y < 0. ? (${FLOOR.toFixed(2)} - p.y) / r.y : 1e3, t = min(tF, min(tC, tD)); vec3 h = p + r * t, c;
  if (t == tC) { float z = abs(h.z); c = vec3(.86, .87, .84) + vec3(1.5) * smoothstep(.1, .07, abs(z - .62)) * step(.06, abs(fract(h.x / 2.44) - .5)); float ad = step(abs(h.z), .06) * step(.3, fract(h.x / .62)); c = mix(c, vec3(.5, .3, .22) + .5 * h21(vec2(floor(h.x / .62), car)), ad); }
  else if (t == tD) c = vec3(.17, .165, .16);
  else { float y = h.y - ${FLOOR.toFixed(2)}; float dx = abs(mod(h.x + 2.44, 4.88) - 2.44), door = step(dx, .68); float w = step(.92, y) * step(y, 1.78) * step(.1, abs(dx - .0) * door + (1. - door)) * step(.1, abs(dx - .78));
    c = mix(vec3(.62, .62, .58), vec3(.05, .06, .09), w); c = mix(c, uStripe * .55, (1. - door) * step(.38, y) * step(y, .86)); c = mix(c, vec3(.3) + .55 * h21(vec2(floor(h.x / .8), car + 4.)), step(1.86, y) * step(y, 2.1) * step(.05, fract(h.x / .8)));
    float id = floor(h.x / .47), f = fract(h.x / .47) - .5; float sit = step(.32, h21(vec2(id, car * 7. + s))) * (1. - door); // the seated row on the far side
    float hd = step(length(vec2(f * .47, y - 1.16)), .105), bd = step(abs(f), .4) * step(.4, y) * step(y, 1.05); vec3 cl = vec3(.05, .055, .07) + .22 * sq(h21(vec2(id, car + 9.))); c = mix(c, cl, bd * sit); c = mix(c, y > 1.18 ? vec3(.03, .025, .022) : vec3(.55, .37, .27), hd * sit); }
  for (int k = 0; k < 4; k++) { float tk = .42 + float(k) * .62; if (tk > t) break; vec3 g = p + r * tk; float x = g.x / .52 + float(k) * .41 + car * 3.7, id = floor(x), f = (fract(x) - .5) * .52, y = g.y - ${FLOOR.toFixed(2)};
    float a = h21(vec2(id + 40. * float(k), car + s * 5.)); if (a > .5) continue; float b = fract(a * 37.), H = 1.52 + .24 * b; f += (b - .5) * .14;
    float head = length(vec2(f, (y - H + .12) * .86)) - .098, body = max(abs(f) - mix(.2, .15, smoothstep(.9, .2, y)) + .05 * smoothstep(H - .32, H - .22, y), max(y - H + .25, -y)), arm = a < .22 ? max(abs(f - .17 - (y - H) * .05) - .035, max(y - 1.86, H - .5 - y)) : 1.;
    float top = .6 + .5 * smoothstep(.6, 1.6, y);
    if (min(head, min(body, arm)) < 0.) { vec3 cl = b < .55 ? vec3(.035, .04, .055) : b < .75 ? vec3(.2, .19, .18) : b < .88 ? vec3(.42, .4, .37) : vec3(.18, .06, .05); c = head < 0. ? ((y > H - .1 || b > .5) ? vec3(.03, .024, .02) : vec3(.6, .41, .3)) : cl; c *= top; break; }
  }
  return c * vec3(1., .97, .9);
}`;
const LOOK = /* glsl */ `
if (mode > 1.5 && mode < 2.5) { // a side: u along the car, v height above the rail
  float u = vU.x, y = vU.y - ${FLOOR.toFixed(2)}, dx = abs(mod(u + 2.44, 4.88) - 2.44), fu = fwidth(u), fy = fwidth(y), aa = clamp(max(fu / .5, fy / .4) - .35, 0., 1.);
  float inDoor = bar(dx, .67, fu), steel = .9 + .1 * vn(vec2(u * .4, y * 40.)), seam = (1. - .5 * bar(dx - .67, .014, fu)) * (1. - .55 * bar(mod(u + 2.44, 4.88) - 2.44, .01, fu)) * (1. - .25 * bar(y - .74, .008, fy));
  float ws = bar(y - 1.33, .47, fy) * (1. - bar(dx, .9, fu)) * bar(u, 9.15, fu), wd = bar(y - 1.3, .43, fy) * bar(abs(dx) - .345, .24, fu), win = max(ws * (1. - bar(dx - 2.44, .035, fu)), wd);
  float rim = max(bar(y - 1.33, .52, fy) * (1. - bar(dx, .85, fu)) * bar(u, 9.2, fu), bar(y - 1.3, .47, fy) * bar(abs(dx) - .345, .28, fu));
  vec3 skin = vec3(.44, .46, .48) * steel * seam; float st = max(bar(y - .5, .15, fy), bar(y - 2.02, .05, fy)); skin = mix(skin, uStripe, st); skin = mix(skin, vec3(.02), rim * .85);
  float sp = spow(1. - abs(dot(n, V)), 4.) * .5; col = lit(skin, n, vWp, vC.a) + uFogTop * sp + skin * exp(-sq((y + .3) * 2.)) * .12;
  vec3 r = vLp - vLc; vec3 near = win > .01 && aa < .99 ? carriage(vLp, r, vI) : vec3(0.); near = mix(near, vec3(.5, .49, .44) * (.75 + .25 * h21(vec2(floor(u / 1.2), vI))), aa);
  col = mix(col, near * uInside + uFogTop * sp, win);
  float led = bar(y - 1.98, .085, fy) * bar(u - 3.6, .42, fu); vec2 px = floor(vec2(u, y) / .028); col = mix(col, vec3(.01) + vec3(1.6, .75, .12) * step(.5, h21(floor(px / vec2(1., 1.)) + floor(px.x / 5.))) * step(1.92, y), led);
}
if (mode > 2.5 && mode < 3.5) { // the cab end: u across, v up. A black mask, a route board, the driver's dim light
  float u = vU.x, y = vU.y - ${FLOOR.toFixed(2)}, fu = fwidth(u), fy = fwidth(y); vec2 q = abs(vec2(u, y - 1.32)) - vec2(1.02, .62); float mask = smoothstep(.1, .06, length(max(q, 0.))), stp = bar(y - .28, .14, fy);
  vec3 skin = mix(vec3(.5, .52, .54), uStripe, stp); col = lit(skin, n, vWp, vC.a + .5); vec3 gl = vec3(.012, .013, .016) + uFogTop * .35 * smoothstep(.7, 1.9, y + u * .3) + vec3(.09, .11, .1) * smoothstep(1.1, .8, y) * bar(u + .45, .3, .1);
  float br = bar(y - 1.76, .1, fy) * bar(u, .5, fu); vec2 px = floor(vec2(u, y) / .036); gl = mix(gl, vec3(1.7, .85, .16) * step(.45, h21(px + floor(px.x / 6.) * 3.)), br * step(-.42, u)); col = mix(col, gl, mask);
  float hl = max(bar(abs(u) - 1.12, .11, fu) * bar(y - .52, .055, fy), 0.); col = mix(col, vI < .5 ? vec3(4., 4., 3.7) : vec3(3.4, .1, .05), hl);
}`;
const VERT = `if (aU.z > 8.5 && mod(vI, 3.) > .5) w.xyz = M[3].xyz;`; // only every third car carries a pantograph

function carBody(cab, q) {
  const S = new Solids(), h = CAR / 2, F = 0.55, steel = [0.46, 0.48, 0.5], dark = [0.05, 0.052, 0.056], grey = [0.2, 0.21, 0.22];
  const x1 = cab ? h - 0.35 : h, side = [[1.4, 0.98], [HW, 1.22], [HW, 3.34]], roof = [[HW, 3.34], [1.36, 3.56], [1, 3.72], [-1, 3.72], [-1.36, 3.56], [-HW, 3.34]];
  for (const e of [-1, 1]) for (let k = 0; k < 2; k++) { const [z0, y0] = side[k], [z1, y1] = side[k + 1], a = e > 0 ? -h : x1, b = e > 0 ? x1 : -h, m = k ? 2 : 0; S.quad([a, y0, z0 * e], [b, y0, z0 * e], [b, y1, z1 * e], [a, y1, z1 * e], steel, F, { mode: m, uv: [[a, y0], [b, y0], [b, y1], [a, y1]] }); }
  for (let k = 0; k < roof.length - 1; k++) S.quad([-h, roof[k][1], roof[k][0]], [x1, roof[k][1], roof[k][0]], [x1, roof[k + 1][1], roof[k + 1][0]], [-h, roof[k + 1][1], roof[k + 1][0]], grey, 0.4);
  S.quad([-h, 0.98, -1.4], [x1, 0.98, -1.4], [x1, 0.98, 1.4], [-h, 0.98, 1.4], dark, 0.4);
  // ends
  const end = (x, d, mode, c) => { const o = [[-1.4, 0.98], [1.4, 0.98], [HW, 1.22], [HW, 3.34], [1, 3.72], [-1, 3.72], [-HW, 3.34], [-HW, 1.22]]; const P = (z, y, X = x) => [X, y, z]; for (const [i, j, k, l] of [[0, 1, 2, 7], [7, 2, 3, 6], [6, 3, 4, 5]]) { const v = [o[i], o[j], o[k], o[l]], p = v.map(([z, y]) => P(z, y)), uv = v.map(([z, y]) => [z, y]); if (d < 0) S.quad(p[0], p[1], p[2], p[3], c, F, { mode, uv }); else S.quad(p[1], p[0], p[3], p[2], c, F, { mode, uv: [uv[1], uv[0], uv[3], uv[2]] }); } };
  end(-h, -1, 0, dark);
  if (cab) { // a raked nose: the sides run forward to it
    const n = h; S.quad([n, 1.0, 1.32], [n, 1.0, -1.32], [n - 0.12, 3.42, -1.3], [n - 0.12, 3.42, 1.3], steel, F, { mode: 3, uv: [[1.32, 1.0], [-1.32, 1.0], [-1.3, 3.42], [1.3, 3.42]] });
    for (const e of [-1, 1]) { const A = [x1, 1.22, e * HW], B = [n, 1.0, e * 1.32], C = [n - 0.12, 3.42, e * 1.3], D = [x1, 3.34, e * HW]; if (e > 0) S.quad(A, B, C, D, steel, F); else S.quad(B, A, D, C, steel, F); }
    S.quad([n - 0.12, 3.42, 1.3], [n - 0.12, 3.42, -1.3], [x1, 3.72, -1], [x1, 3.72, 1], grey, 0.4); S.box(n - 0.25, 0.72, 0, 0.3, 0.55, 2.5, dark, 0.5); S.box(n + 0.1, 0.86, 0, 0.5, 0.2, 0.24, dark, 0.4);
  } else end(h, 1, 0, dark);
  S.box(-h - 0.25, 2.1, 0, 0.5, 2.1, 1.2, dark, 0.3); // the gangway
  // under the floor and on the roof
  for (const x of [-6.9, 6.9]) { S.box(x, 0.62, 0, 3.1, 0.34, 2.3, dark, 0.45); for (const w of [-1.05, 1.05]) for (const z of [-0.62, 0.62]) S.box(x + w, 0.43, z, 0.84, 0.86, 0.13, [0.1, 0.095, 0.09], 0.6); }
  if (q > 1) for (const [x, w] of [[-3.6, 2.2], [-0.8, 2.6], [2.3, 2.4], [4.4, 1]]) for (const z of [-0.95, 0.95]) S.box(x, 0.68, z, w, 0.6, 0.7, dark, 0.5);
  for (const x of [-4.6, 4.6]) S.box(x, 3.86, 0, 3.4, 0.3, 1.7, [0.26, 0.27, 0.28], 0.4);
  if (!cab && q > 1) { const mk = (x, y, z, w, hh, d, o) => { const i = S.n; S.box(x, y, z, w, hh, d, [0.24, 0.25, 0.26], 0.5, o); for (let k = i; k < S.n; k++) S.u[k * 4 + 2] = 9; }; mk(0.1, 4.12, 0, 1.7, 0.06, 0.06, { rz: 0.5 }); mk(0.1, 4.62, 0, 1.6, 0.05, 0.05, { rz: -0.62 }); mk(-0.55, 5.03, 0, 0.08, 0.05, 1.7); mk(-0.25, 5.03, 0, 0.06, 0.05, 1.5); mk(0.8, 3.82, 0, 1.1, 0.12, 1.3); }
  return S;
}

/**
 * line: the same one the viaduct was given (makeViaduct returns it as .line). track: 1 or -1, which side. cars: 8 to 11.
 * speed in metres a second (negative runs the other way). wait: metres of empty line between two passes. stripe: any colour.
 * Call update(t). Cars appear at one end of the line and leave at the other, so run the line on past what the player can see.
 */
export function makeTrain({ line = null, length = 240, height = 7.6, track = 1, cars = 10, speed = 16, wait = 60, phase = 0, stripe = '#1f9a3c', light = 1, quality = 'high', haze = 1 } = {}) {
  const L = line?.off ? line : makeLine(line || [[-length / 2, height, 0], [length / 2, height, 0]]), q = quality === 'high' ? 3 : quality === 'mid' ? 2 : 1;
  const uniforms = { uStripe: { value: new THREE.Color(stripe) }, uInside: { value: 1.15 * light } }, o = { haze, flood: [0.8, 0.82, 0.88], floodDir: [0, -0.35, 1], uniforms, key: `train${stripe}${light}`, look: LOOK, head: 'uniform float uInside;' + INSIDE, vert: VERT };
  const mid = carBody(false, q).instanced(Math.max(1, cars - 2), o), ends = carBody(true, q).instanced(2, o);
  const F = new Lamps(); for (const z of [-1.12, 1.12]) { F.add(CAR / 2 + 0.1, FLOOR + 0.52, z, 3.6, [1.3, 1.28, 1.15]); } F.add(CAR / 2 + 2, FLOOR + 0.5, 0, 11, [0.16, 0.16, 0.14]);
  const R = new Lamps(); for (const z of [-1.12, 1.12]) R.add(CAR / 2 + 0.1, FLOOR + 0.52, z, 2.2, [1.5, 0.06, 0.03]);
  const front = F.mesh({ haze }), back = R.mesh({ haze }), dir = speed < 0 ? -1 : 1, run = L.length + cars * PITCH + wait, off = TRACK * track;
  const a = {}, b = {}, X = new THREE.Vector3(), Y = new THREE.Vector3(), Z = new THREE.Vector3(), M = new THREE.Matrix4(), none = new THREE.Matrix4().makeScale(0, 0, 0);
  const place = (s, flip) => { // two bogies on the rails, the body between them
    L.at(s + 6.9, a); L.at(s - 6.9, b); const ka = Math.hypot(a.tx, a.tz) || 1, kb = Math.hypot(b.tx, b.tz) || 1;
    a.p.x -= (a.tz / ka) * off; a.p.z += (a.tx / ka) * off; b.p.x -= (b.tz / kb) * off; b.p.z += (b.tx / kb) * off;
    X.subVectors(a.p, b.p).normalize(); if (flip) X.negate(); Z.set(-X.z, 0, X.x).normalize(); Y.crossVectors(Z, X); M.makeBasis(X, Y, Z); M.setPosition((a.p.x + b.p.x) / 2, (a.p.y + b.p.y) / 2, (a.p.z + b.p.z) / 2); return M;
  };
  for (const m of [front, back]) m.matrixAutoUpdate = false;
  const state = { head: 0 };
  const update = (t) => {
    const d = (((Math.abs(speed) * t + phase) % run) + run) % run, head = dir > 0 ? d : L.length - d; state.head = head;
    for (let i = 0; i < cars; i++) {
      const s = head - dir * (i + 0.5) * PITCH, on = s > -PITCH * 0.5 && s < L.length + PITCH * 0.5, e = i === 0 || i === cars - 1;
      const m = on ? place(s, (dir > 0) === (i === cars - 1)) : none;
      if (e) { ends.setMatrixAt(i ? 1 : 0, m); const l = i ? back : front; l.visible = on; if (on) { l.matrix.copy(m); l.matrixWorldNeedsUpdate = true; } } else mid.setMatrixAt(i - 1, m);
    }
    mid.instanceMatrix.needsUpdate = ends.instanceMatrix.needsUpdate = true;
  };
  const p = part('train', [mid, ends, front, back], { update, extra: { line: L, state, cars, length: cars * PITCH } });
  update(0); return p;
}
