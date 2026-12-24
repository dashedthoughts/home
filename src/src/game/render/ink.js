// DRAWN EFFECTS: what the car does, drawn with one wet brush. Twelve drawings a second that step, on places that move in every picture. Smoke off the back tyres, one flowing shape a tyre,
// a whip round the car when a slide changes sides, a flame a pipe on nitrous, hairlines above 300, strokes along a wall, a star at a blow, a cut of air past a car.
// The drawings are made by tools/ink/make.cjs: one sheet, media/redline/ink.webp. A drawing is red where its colour goes, green for the pale line, blue for the
// shade, black for the ink round it and white for the ink inside it. One mesh, one shader, at most forty quads, and nothing is made while you drive.
// The rules it keeps (test/ink.test.mjs): the car, both back wheels and the road ahead stay clear, nothing comes near the lens, and there is one accent at a time.
import * as THREE from 'three';
import { U } from './lib.js';
import { fresh } from './fx.js';
import { GLOWS } from '../config.js';
import SHEET from './ink-atlas.js';

export const MOST = 40, EACH = 9, FEW = 6; // quads in all, pieces in the smoke of one tyre, and on a small machine
export const LENS = { from: 2.5, whole: 3.4, near: 2.9 }, TOP = 1.2; // metres: nearer to the lens than the first nothing is drawn, past the second it has its full size. Smoke never stands higher than the door mirrors
const WAY = 32, STEP = 0.2, GOES = [1.7, 2.6, 3.5, 4.6], RISES = [0.4, 0.62, 0.86, 1.05], WIDE = [0.7, 1.2, 1.7, 2.2]; // by how hard it slides, the first for wheels that only spin: how long the smoke is, how high, how far it spreads to its own side. Metres
const FPS = SHEET.fps, B = SHEET.books, LIFE = { whip: 0.5, near: 5 / FPS, crash: 7 / FPS, streak: 3 / FPS }, RANK = { near: 1, whip: 2, crash: 3 };
const BONE = '#e8e2d4', DUSK = '#c3c8d6', COOL = '#767d95', PALE = '#fffaf0', YELLOW = '#ffd21a', HOT = '#ff3a1c', CYAN = '#00f0ff';
for (const k in B) B[k].dusk = k === 'plume' ? 1 : 0; // smoke is darker down by the road
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), ss = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

const material = (sheet) => new THREE.ShaderMaterial({
  uniforms: { tInk: sheet, uTail: { value: new THREE.Color(0, 0, 0) }, uHot: { value: new THREE.Color(0, 0, 0) }, uHeat: { value: 0 } }, transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false,
  // a quad: a corner, the way along its foot, the way up at its near end and at its far end. So pieces laid end to end bend like a ribbon. way: how far along the smoke, -1 = this is no smoke
  vertexShader: `attribute vec4 aP; attribute vec4 aX; attribute vec4 aY; attribute vec4 aZ; attribute vec4 aT; attribute vec4 aF; attribute vec4 aS; varying vec2 vUv; varying vec4 vF; varying vec4 vS; varying float vWay; varying float vLow;
    void main(){ vLow = mix(.6, 1., smoothstep(.1, .8, uv.y)) * aY.w + 1. - aY.w; vUv = aT.xy + aT.zw * uv; vF = aF; vS = aS; vWay = mix(aX.w, aZ.w, uv.x); vec4 mv = viewMatrix * vec4(aP.xyz + aX.xyz * uv.x + mix(aY.xyz, aZ.xyz, uv.x) * uv.y, 1.); gl_Position = projectionMatrix * mv;
      vec4 q = projectionMatrix * vec4(mv.xyz * (1. - aP.w / max(length(mv.xyz), .5)), 1.); /* a little nearer than it is, so that the road does not cut its foot off */ gl_Position.z = q.z / max(q.w, .01) * gl_Position.w; }`,
  // fwidth keeps every edge as sharp as a cut, however large the drawing is shown. In the smoke the tail lamps redden what is near them, and the car's colour burns in the shade by the tyre
  fragmentShader: `uniform sampler2D tInk; uniform vec3 uTail; uniform vec3 uHot; uniform float uHeat; varying vec2 vUv; varying vec4 vF; varying vec4 vS; varying float vWay; varying float vLow;
    void main(){ vec4 m = texture2D(tInk, vUv); vec4 w = max(fwidth(m), vec4(.02)); vec4 k = clamp((m - .5) / w + .5, 0., 1.); vec3 c = k.rgb; float s = c.r + c.g + c.b; c /= max(s, 1.); s = min(s, 1.);
      float a = k.a * vF.a; if (a < .004) discard; float on = step(0., vWay); float u = max(vWay, 0.); float lamp = on * exp(-5. * u); float heat = on * uHeat * (1. - smoothstep(.12, .5, u));
      vec3 red = mix(vec3(1.), vec3(1., .3, .27), lamp * min(1., uTail.r * 2.)); vec3 fill = vF.rgb * red + uTail * lamp * .16; vec3 shade = mix(vS.rgb * red, uHot, heat) + uTail * lamp * .08; a *= (1. - .14 * on) * (1. - .7 * on * smoothstep(.45, 1., u)); vec3 inkc = mix(vec3(.0035, .0035, .006), vS.rgb * .3, on * .8); /* smoke has a soft dark edge, not a black one */
      gl_FragColor = vec4(inkc * (1. - s) + (fill * c.r + mix(vec3(1., .956, .871) * vS.a, vF.rgb * 1.25, on) * c.g + shade * c.b) * vLow, a); }`,
});

/** the sheet, fetched on its own time. onto a canvas, because the dock hands those over in strips (dock.js) */
async function fetchSheet(url) {
  const im = new Image(); im.decoding = 'async'; im.src = url; await im.decode(); const c = document.createElement('canvas'); c.width = im.naturalWidth; c.height = im.naturalHeight; c.getContext('2d').drawImage(im, 0, 0); return c;
}

/** enter(mesh): called once, when the sheet is there. Until then the old effects do all of it */
export function createInk({ enter = () => {}, load = () => fetchSheet('./media/redline/ink.webp') } = {}) {
  const geo = new THREE.InstancedBufferGeometry(), q = new THREE.PlaneGeometry(1, 1), at = {}, A = {}; geo.index = q.index; geo.setAttribute('position', q.attributes.position); geo.setAttribute('uv', q.attributes.uv);
  for (const k of ['aP', 'aX', 'aY', 'aZ', 'aT', 'aF', 'aS']) { A[k] = new Float32Array(MOST * 4); at[k] = new THREE.InstancedBufferAttribute(A[k], 4).setUsage(THREE.DynamicDrawUsage); geo.setAttribute(k, at[k]); } const { aP, aX, aY, aZ, aT, aF, aS } = A, LIST = Object.values(at);
  const sheet = { value: null }, mesh = new THREE.Mesh(geo, material(sheet)); mesh.frustumCulled = false; mesh.renderOrder = 7.5; mesh.visible = false; mesh.name = 'ink'; geo.instanceCount = 0;
  let ready = false, gone = false, on = false, few = false, still = false, n = 0, clock = 0;
  load().then((im) => { if (gone || !im) return; const t = new THREE.CanvasTexture(im); t.flipY = false; t.premultiplyAlpha = false; t.colorSpace = THREE.NoColorSpace; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = 4; sheet.value = t; ready = true; enter(mesh); }).catch(() => {}); // no sheet, no drawings: the smoke, sparks and flames of old

  // ---- what there is of everything. All of it is kept beside the car: x, y, z = metres from it, along the world
  // smoke of one tyre: long, high = metres. free = how far its beginning has let go of the tyre. way: where the tyre has been, a point every STEP metres, the newest at `at`
  const wheels = [0, 1].map((w) => ({ w, x: 0, y: 0, z: 0, ox: 0, oz: 0, long: 0, high: 0, free: 0, side: w ? 1 : -1, px: 0, pz: 0, at: 0, have: 0, wayX: new Float64Array(WAY), wayZ: new Float64Array(WAY) })), streaks = Array.from({ length: 4 }, (_, i) => ({ t: 9, wait: 0.1 + i * 0.12, x: 0, y: 0, z: 0, v: 0, side: i % 2 ? 1 : -1 }));
  const accent = { t: 9, life: 0, rank: 0, book: B.near, size: 1, flip: 1, x: 0, y: 0, z: 0, keep: 1, turn: 0 }, touch = { t: 9, x: 0, y: 0, z: 0, ax: 0, az: 0 };
  const me = { x: 0, y: 0, z: 0, X: 0, Z: 1, W: 1, L: 4.6, gx: 0, gz: 0, tx: 0, tz: 1, V: 0, light: 1, lamp: 1, stop: 0 }; // X, Z: its nose. tx, tz: the way it goes. gx, gz: how the road slopes
  let car = null, seed = 7, dir = 0, dirT = 9, whipT = 9, jet = 0, full = 0, wide = 0, heat = 0; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647; // a die of its own: with or without the drawings the rest of the night falls the same way
  const line = new THREE.Color(), deep = new THREE.Color(), dark = new THREE.Color(), bone = new THREE.Color(BONE), cool = new THREE.Color(COOL), pale = new THREE.Color(PALE), yellow = new THREE.Color(YELLOW), hot = new THREE.Color(HOT), glow = new THREE.Color(), glowD = new THREE.Color(); let painted = null, lit = -1; const hsl = { h: 0, s: 0, l: 0 }, dusk = new THREE.Color(DUSK), smoke = new THREE.Color();
  function paint(p, g) {
    if (painted !== p) { painted = p; line.set(p.line); line.getHSL(hsl); if (hsl.s < 0.25 || hsl.l > 0.86) line.set(p.body); deep.copy(line).multiplyScalar(0.55); dark.copy(line).multiplyScalar(0.2); }
    if (lit !== g) { lit = g; glow.set(GLOWS[g]?.color || CYAN); glowD.copy(glow).multiplyScalar(0.3); }
  }
  const clear = () => { for (const w of wheels) { w.long = w.high = w.free = 0; w.have = 0; } for (const s of streaks) s.t = 9; accent.t = accent.life = 0; accent.rank = 0; touch.t = 9; jet = full = wide = heat = 0; dir = 0; };

  /** one accent at a time: a crash beats a change of sides beats a near miss. False when something bigger is still there */
  function begin(kind, book, size, x, y, z, { life = LIFE[kind], keep = 1, flip = 1, turn = 0 } = {}) {
    const a = accent, r = RANK[kind], busy = a.t < a.life; if (busy && (a.rank > r || (a.rank === r && (kind !== 'crash' || (a.t < 0.25 && a.size >= size))))) return false;
    a.t = 0; a.life = life; a.rank = r; a.book = book; a.size = size; a.x = x; a.y = y; a.z = z; a.keep = keep; a.flip = flip; a.turn = turn; return true;
  }
  /** where the tyre has been: a point every so many metres, wherever between two pictures that falls */
  function tread(w) {
    const x = me.x + w.x, z = me.z + w.z; if (!w.have) { w.px = x; w.pz = z; w.have = 1; w.wayX[w.at] = x; w.wayZ[w.at] = z; return; }
    let dx = x - w.px, dz = z - w.pz, l = Math.hypot(dx, dz); if (l < STEP) return; if (l > 15) { w.have = 0; tread(w); return; } /* put somewhere else */ if (l > STEP * WAY) { w.px = x - dx / l * STEP * WAY; w.pz = z - dz / l * STEP * WAY; dx = x - w.px; dz = z - w.pz; l = STEP * WAY; }
    for (let n = Math.floor(l / STEP + 1e-6); n > 0; n--) { w.px += dx / l * STEP; w.pz += dz / l * STEP; w.at = (w.at + 1) % WAY; w.wayX[w.at] = w.px; w.wayZ[w.at] = w.pz; if (w.have < WAY) w.have++; }
  }
  const Q = { x: 0, z: 0 };
  /** the place s metres back along that way, from the car. Where it has not been far enough: straight back */
  function back(w, s) {
    const n = w.have, x0 = me.x + w.x, z0 = me.z + w.z, gap = n ? Math.hypot(x0 - w.wayX[w.at], z0 - w.wayZ[w.at]) : 0; let ax = x0, az = z0, r = s;
    if (s > 0 && n > 1) { let i = w.at, l = gap; for (let k = 0; k < n; k++) { const bx = w.wayX[i], bz = w.wayZ[i]; if (r <= l) { const f = l > 1e-6 ? r / l : 0; Q.x = ax + (bx - ax) * f - me.x; Q.z = az + (bz - az) * f - me.z; return; } r -= l; ax = bx; az = bz; i = (i + WAY - 1) % WAY; l = STEP; } }
    const still_ = Math.abs(me.V) < 1, bx = still_ ? me.X : me.tx, bz = still_ ? me.Z : me.tz; Q.x = ax - bx * r - me.x; Q.z = az - bz * r - me.z;
  }

  const HX = [0, 0, 0, 0], HY = [0, 0, 0, 0], PX = new Float32Array(EACH + 1), PY = new Float32Array(EACH + 1), PZ = new Float32Array(EACH + 1), PH = new Float32Array(EACH + 1), CX = new Float32Array(EACH + 1), CY = new Float32Array(EACH + 1), CZ = new Float32Array(EACH + 1); // the corners of the car just over the road, as the lens sees them
  /** the lower edge of the car at a place across the picture */
  const under = (x) => { let y = 9; for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) if (HX[i] <= x && HX[j] >= x) { const d = HX[j] - HX[i], v = d < 1e-6 ? Math.min(HY[i], HY[j]) : HY[i] + (HY[j] - HY[i]) * ((x - HX[i]) / d); if (v < y) y = v; } return y; };

  // ---- how a quad is laid. These stand out here, and not in draw, so that a picture makes nothing new
  let e = null, cx = 0, cy = 0, cz = 0, RX = 1, RY = 0, RZ = 0, UX = 0, UY = 1, UZ = 0, to = 0, goes = 1; // the lens: where from the car, its right, its up. to, goes: the smoke in hand, how far to the side, how far back
  const near = (x, y, z) => ss(LENS.from, LENS.whole, Math.hypot(x - cx, y - cy, z - cz)), frame = (b, t) => (still ? Math.min(4, b.n - 1) : b.loop ? Math.floor(t * FPS) % b.n : Math.min(b.n - 1, Math.floor(t * FPS + 1e-6)));
  /** one drawing: foot, the two edges of the whole cell, colours. */
  const put = (b, i, x, y, z, ax, ay, az, bx, by, bz, fill, shade, a, gain, dim, pull) => {
    if (n >= MOST) return; const j = n * 4, u = b.at[i][0] / SHEET.size, w = b.at[i][1] / SHEET.size, W = b.w / SHEET.size, H = b.h / SHEET.size, fx = b.foot[0], fy = 1 - b.foot[1];
    aP[j] = me.x + x - ax * fx - bx * fy; aP[j + 1] = me.y + y - ay * fx - by * fy; aP[j + 2] = me.z + z - az * fx - bz * fy; aP[j + 3] = pull; aX[j] = ax; aX[j + 1] = ay; aX[j + 2] = az; aX[j + 3] = -1; aZ[j] = bx; aZ[j + 1] = by; aZ[j + 2] = bz; aZ[j + 3] = -1; aY[j] = bx; aY[j + 1] = by; aY[j + 2] = bz; aY[j + 3] = b.dusk;
    aT[j] = u; aT[j + 1] = w + H; aT[j + 2] = W; aT[j + 3] = -H; aF[j] = fill.r * dim; aF[j + 1] = fill.g * dim; aF[j + 2] = fill.b * dim; aF[j + 3] = a; aS[j] = shade.r * dim; aS[j + 1] = shade.g * dim; aS[j + 2] = shade.b * dim; aS[j + 3] = gain; n++;
  };
  /** facing the lens. size: metres across what is drawn. turn: about its foot */
  const face = (b, i, x, y, z, size, flip, turn, fill, shade, a, gain, dim, pull = 0.3) => { const w = size / (b.box[2] - b.box[0]), h = w * b.h / b.w, c = Math.cos(turn), s = Math.sin(turn); put(b, i, x, y, z, (RX * c + UX * s) * w * flip, (RY * c + UY * s) * w * flip, (RZ * c + UZ * s) * w * flip, (UX * c - RX * s) * h, (UY * c - RY * s) * h, (UZ * c - RZ * s) * h, fill, shade, a, gain, dim, pull); };
  /** along a line in the world (unit d), turned about it to face the lens. thick: times the width it was drawn with */
  const along = (b, i, x, y, z, dx, dy, dz, len, thick, fill, shade, a, gain, dim, pull = 0.1) => {
    const w = len / (b.box[2] - b.box[0]), h = w * b.h / b.w * thick, vx = x + dx * len * 0.5 - cx, vy = y + dy * len * 0.5 - cy, vz = z + dz * len * 0.5 - cz; let nx = dy * vz - dz * vy, ny = dz * vx - dx * vz, nz = dx * vy - dy * vx; const l = Math.hypot(nx, ny, nz) || 1, q = (ny < 0 ? -1 : 1) / l; nx *= q; ny *= q; nz *= q; put(b, i, x, y, z, dx * w, dy * w, dz * w, nx * h, ny * h, nz * h, fill, shade, a, gain, dim, pull);
  };
  /** lying on the road. x axis along (dx, dz) */
  const flatOn = (b, i, x, y, z, dx, dz, w, h, flip, fill, shade, a, dim) => put(b, i, x, y + 0.02, z, dx * w, (dx * me.gx + dz * me.gz) * w, dz * w, -dz * h * flip, (-dz * me.gx + dx * me.gz) * h * flip, dx * h * flip, fill, shade, a, 1, dim, 0.12);
  /** s metres along the smoke of wheel w: back the way it came, and out to its side */
  const spot = (w, s) => { const o = Math.max(0, s) / w.long, q = to * o * (1.15 - 0.15 * o); back(w, s * goes); Q.x += RX * q; Q.z += RZ * q; };

  return {
    mesh, clear, get on() { return on; }, get ready() { return ready; }, /** what the test looks at */ peek: { wheels, streaks, accent, touch, me, attributes: A, count: () => n },
    /** before anything else in a picture: are the drawings on? want: the switch and the view. calm: nothing may flash */
    stage(want, calm, small) { const was = on; on = ready && !!want; still = !!calm; few = !!small; if (was && !on) { clear(); mesh.visible = false; geo.instanceCount = n = 0; } return on; },
    /** the car this moment. v: its model, o: the road under it, h: the way it goes, S: the game, light 0..1, spin: revving on the grid. True: the drawn smoke stands in for the grey */
    drive(v, S, o, h, dt, { spin = 0, light = 1, look, gl = 0 } = {}) {
      if (!on) return false; const R = v.root, E = R.matrixWorld.elements, D = S.B, k = Math.tan(o.cam || 0), g = o.g || 0, c = Math.cos(o.h), s = Math.sin(o.h); clock += dt; paint(look, gl);
      me.x = R.position.x; me.y = R.position.y; me.z = R.position.z; { const l = Math.hypot(E[8], E[10]) || 1; me.X = -E[8] / l; me.Z = -E[10] / l; } me.W = v.W; me.L = v.L; me.gx = g * s - k * c; me.gz = -g * c - k * s; me.tx = Math.sin(h); me.tz = -Math.cos(h); me.V = D.V; me.light = 0.6 + 0.3 * clamp(light, 0, 1); me.lamp = clamp(light, 0, 1); me.stop = S.brakeLight ? 1 : 0;
      if (v.bike) { jets(v, D, dt); flat(v, D, dt); return false; }
      const V = Math.abs(D.V), rub = D.rubR, N = v.wheels.length; for (const w of wheels) { const H = v.wheels[N - 2 + w.w].hub.position, sg = w.w ? 1 : -1, x = Math.abs(H.x) * sg, z = H.z; w.ox = E[0] * sg; w.oz = E[2] * sg; w.x = E[0] * x + E[8] * z; w.z = E[2] * x + E[10] * z; w.y = w.x * me.gx + w.z * me.gz + 0.02; tread(w); }
      if (D.drift) { whipT += dt; if (dir && D.drift !== dir && dirT < 1 && whipT > 2 && !still) { if (begin('whip', B.whip, 3.5, -me.X * 1.5, 0.03, -me.Z * 1.5, { flip: D.drift })) whipT = 0; } dir = D.drift; dirT = 0; } else { dirT += dt; whipT += dt; }
      const slip = Math.abs(D.beta), level = !D.drift && slip < 0.1 ? 0 : !D.drift || D.driftT < 0.4 || slip < 0.2 ? 1 : D.driftT > 1.3 && slip > 0.3 ? 3 : 2, smoke = rub > 0.32 && V > 3; full += ((level === 3 && smoke ? 1 : 0) - full) * Math.min(1, dt * 8);
      const held = spin > 0.32 && V < 1; // revving on the line it stands behind each wheel, and off the line that same smoke trails away
      { const k = 1 - Math.exp(-dt * 5), on = smoke || held; if (on) { wide += ((held ? 1.6 : WIDE[level]) - wide) * k; heat += ((level === 3 ? 1 : level === 2 ? 0.6 : 0) - heat) * k; }
        for (const w of wheels) { if (on) { if (!w.long) w.long = 0.3; const L = held ? 2.4 : GOES[level], H = held ? 0.82 : RISES[level]; w.long += clamp(L - w.long, -dt * 4, dt * 9); w.high += (H - w.high) * (1 - Math.exp(-dt * 8)); w.free = Math.max(0, w.free - dt * 14); } else if (w.long) { w.free += dt * 9; w.high *= Math.exp(-dt * 2.5); if (w.free > w.long * 0.82) w.long = w.high = w.free = 0; } } }
      jets(v, D, dt); flat(v, D, dt); return smoke || held || wheels[0].long > 0;
    },
    /** a blow against you. p: where, dv: metres a second lost */
    hit(p, dv) { if (!on || dv < 2.5) return; const size = dv < 8 ? 1 : dv < 16 ? 1.8 : 2.8, x = p.x - me.x, z = p.z - me.z, l = Math.hypot(x, z) || 1, off = -0.1; begin('crash', size === 1 ? B.crashS : size < 2 ? B.crashM : B.crashL, size, x + x / l * off, p.y - me.y + size * 0.06, z + z / l * off, { keep: 0.8, turn: (rnd() - 0.5) * 0.9, life: still ? 2 / FPS : LIFE.crash }); },
    /** it rubs along something at p, now */
    rub(p, nx, nz) { if (!on) return; touch.t = 0; touch.x = p.x - me.x; touch.y = p.y - me.y; touch.z = p.z - me.z; touch.ax = -nx; touch.az = -nz; const far = touch.x * me.X + touch.z * me.Z + me.L * 0.47; if (far > 0 && me.X * me.tx + me.Z * me.tz > 0.98) { touch.x -= me.X * far; touch.z -= me.Z * far; } }, // flat along it the whole flank rubs: the strokes come off its back end, where you see them
    /** a car went by with a hand's breadth between you, on this side */
    pass(side) { if (!on) return; const c = -me.Z, s = me.X; /* to the right of the nose */ begin('near', B.near, 0.5, c * side * (me.W + 0.5) + me.X * 0.3, 0.85, s * side * (me.W + 0.5) + me.Z * 0.3, { keep: 0.9, flip: side }); },
    draw, dispose() { gone = true; if (!mesh.parent) { sheet.value?.dispose(); geo.dispose(); mesh.material.dispose(); } },
  };

  // ---- nitrous and flat out
  function jets(v, D, dt) { jet = clamp(jet + (D.boosting ? dt * 7 : -dt * 9), 0, 1); if (jet > 0) { v.root.updateMatrixWorld(); car = v; } }
  function flat(v, D, dt) {
    for (const s of streaks) { if (s.t < LIFE.streak) { s.t += dt; s.z += dt * 5; continue; } if (still || D.V * 3.6 < 300) continue; s.wait -= dt; if (s.wait > 0) continue; s.t = 0; s.wait = 0.08 + 0.36 * rnd(); s.v = rnd() < 0.5 ? 0 : 3; s.x = s.side * (v.W + 0.25 + 0.7 * rnd()); s.y = 0.25 + 0.75 * rnd(); s.z = -1.2 + 1.4 * rnd(); }
  }

  // ---- the quads. Worked out for the lens that takes the picture, so a photograph from anywhere is right too
  function draw(dt, lens) {
    if (!on) return; n = 0; const li = me.light; e = lens.matrixWorld.elements; cx = e[12] - me.x; cy = e[13] - me.y; cz = e[14] - me.z;
    RX = e[0]; RY = e[1]; RZ = e[2]; UX = e[4]; UY = e[5]; UZ = e[6];
    // on the road first
    if (full > 0.05) for (const w of wheels) { const len = 3 * full, k = near(w.x - me.tx * len, w.y, w.z - me.tz * len); if (k < 0.05) continue; const L = len * (0.35 + 0.65 * k), b = B.lay, W = L / (b.box[2] - b.box[0]); flatOn(b, still ? 0 : Math.floor(clock * FPS + w.w * 2) % b.n, w.x, w.y, w.z, -me.tx, -me.tz, W, 0.1 / (b.box[3] - b.box[1]), 1, deep, dark, 0.4 * full, 0.6 * li); }
    const a = accent, busy = a.t < a.life; if (busy) { a.t += dt; const back = (1 - a.keep) * me.V * dt; a.x -= me.tx * back; a.z -= me.tz * back; }
    if (busy && a.rank === RANK.whip) { const k = near(a.x - me.tx * 1.7, a.y, a.z - me.tz * 1.7), w = a.size * (0.5 + 0.5 * k) / (a.book.box[2] - a.book.box[0]); if (k > 0.02) flatOn(a.book, Math.min(7, Math.floor(a.t / a.life * 8)), a.x, a.x * me.gx + a.z * me.gz, a.z, -me.Z, me.X, w, w, -a.flip, bone, deep, 0.75, 0.45 * li); }
    // ---- smoke
    { let i = 0; for (; i < 4;) { const sx = i & 1 ? 1 : -1, sz = i & 2 ? 1 : -1, x = sx * me.W * 0.97, z = sz * me.L * 0.46, wx = -me.Z * x - me.X * z, wz = me.X * x - me.Z * z, wy = wx * me.gx + wz * me.gz + 0.22, d = Math.max(0.3, -((wx - cx) * e[8] + (wy - cy) * e[9] + (wz - cz) * e[10])); HX[i] = ((wx - cx) * RX + (wy - cy) * RY + (wz - cz) * RZ) / d; HY[i++] = ((wx - cx) * UX + (wy - cy) * UY + (wz - cz) * UZ) / d; } }
    const lo = Math.min(HX[0], HX[1], HX[2], HX[3]), hi = Math.max(HX[0], HX[1], HX[2], HX[3]);
    const day = Math.max(U.uDay.value, Math.min(1, U.uSunC.value.r)), dim = (0.24 + 0.22 * me.lamp) * (1 - day) + 0.6 * day, b = B.plume, most = few ? FEW : EACH, cell = b.box[3] - b.box[1], fy = 1 - b.foot[1], uni = mesh.material.uniforms;
    uni.uTail.value.setRGB(1, 0.035, 0.02).multiplyScalar((me.stop ? 0.6 : 0.34) * (1 - 0.7 * day)); uni.uHeat.value = heat * 0.55; smoke.copy(bone).lerp(dusk, 0.7 * (1 - day)); { const c = U.uSunC.value, m = Math.max(c.r, c.g, c.b); if (m > 0.05) { const k = 0.4 * day; smoke.r *= 1 - k + k * c.r / m; smoke.g *= 1 - k + k * c.g / m; smoke.b *= 1 - k + k * c.b / m; } } /* bone by day, bone in the shade at night */ uni.uHot.value.copy(line).multiplyScalar(0.5 * dim + 0.1);
    for (const w of wheels) {
      if (!w.long) continue; const lean = w.ox * RX + w.oz * RZ; if (lean * w.side < -0.15) w.side = -w.side; // the side of the picture this wheel is on: that way its smoke spreads and rolls
      // the way it came runs at the lens from behind the car and across the picture from the side. Seen from behind the smoke is thrown out sideways as it falls back, or you would look along it
      back(w, 2); const across = Math.min(1, Math.hypot((Q.x - w.x) * RX + (Q.z - w.z) * RZ) / 2); to = clamp(lean * 3, -1, 1) * wide * (1 - 0.8 * across); goes = 0.42 + 0.58 * across;
      let long = w.long; { const L0 = long; for (let i = 1, was = 9; i <= 8; i++) { const s = L0 * i / 8; spot(w, s); const d = Math.hypot(Q.x - cx, Q.x * me.gx + Q.z * me.gz - cy, Q.z - cz); if (d < LENS.near) { long = L0 * (i - 1 + (was > d ? clamp((was - LENS.near) / (was - d), 0, 1) : 0)) / 8; break; } was = d; } } if (long < w.free + 0.35) continue; // it ends before it comes to the lens
      const f = still ? 4 : (Math.floor(clock * FPS) + w.w * 5) % b.n;
      for (let i = 0; i <= most; i++) { spot(w, w.free + (i / most - b.foot[0]) / (1 - b.foot[0]) * (long - w.free) - 0.1); PX[i] = Q.x; PZ[i] = Q.z; PY[i] = Q.x * me.gx + Q.z * me.gz + 0.02; }
      // up, leaning away from the line it follows. The same all along, so that the curls keep their shape
      const dx = (PX[most] - PX[0]) * RX + (PY[most] - PY[0]) * RY + (PZ[most] - PZ[0]) * RZ, dy = (PX[most] - PX[0]) * UX + (PY[most] - PY[0]) * UY + (PZ[most] - PZ[0]) * UZ, dl = Math.hypot(dx, dy) || 1; let nx = -dy / dl * w.side * 0.6, ny = dx / dl * w.side * 0.6 + 0.6; { const l = Math.hypot(nx, ny) || 1; nx /= l; ny = Math.max(0.3, ny / l); }
      const size = Math.min(TOP, clamp(dl / 3.3, w.high * 0.55, w.high * 1.45) * Math.min(1, 0.35 + (long - w.free) / 2.2)); // as high as it was drawn for that length, or the curls would be pulled out long
      for (let i = 0; i <= most; i++) {
        const u = i / most, full_ = 0.2 + 0.62 * ss(0, 0.4, u) + 0.4 * u; let h = size * near(PX[i], PY[i], PZ[i]) * Math.min(1, Math.pow(Math.hypot(PX[i] - cx, PY[i] - cy, PZ[i] - cz) / Math.hypot(w.x - cx, w.y - cy, w.z - cz), 0.45)); /* it billows as it leaves the tyre, but the lens does not make a wall of it. As thick at its end as at its start it was a rope */
        { const d = -((PX[i] - cx) * e[8] + (PY[i] - cy) * e[9] + (PZ[i] - cz) * e[10]); if (d < 0.5) h = 0; else { const X = ((PX[i] - cx) * RX + (PY[i] - cy) * RY + (PZ[i] - cz) * RZ) / d, Y = ((PX[i] - cx) * UX + (PY[i] - cy) * UY + (PZ[i] - cz) * UZ) / d, X1 = clamp(X + nx * h * full_ / d, lo, hi), X0 = clamp(X, lo, hi), in_ = 1 - ss(0, 0.05, Math.max(lo - Math.max(X, X + nx * h * full_ / d), Math.min(X, X + nx * h * full_ / d) - hi)); // in front of the car it stays under the sills
          if (in_ > 0) h *= 1 + (clamp((Math.min(under(X0), under(X1)) - Y) * d / Math.max(0.01, ny * h * full_), 0.12, 1) - 1) * in_; } }
        PH[i] = h; CX[i] = RX * nx + UX * ny; CY[i] = RY * nx + UY * ny; CZ[i] = RZ * nx + UZ * ny;
      }
      for (let i = 1; i <= most; i++) PH[i] = Math.min(PH[i], PH[i - 1] + 0.3); for (let i = most - 1; i >= 0; i--) PH[i] = Math.min(PH[i], PH[i + 1] + 0.3); for (let p = 0; p < 2; p++) for (let i = 1, a = PH[0]; i < most; i++) { const v = PH[i]; PH[i] = (a + 2 * v + PH[i + 1]) / 4; a = v; } // no steps in it
      for (let i = 0; i < most; i++) {
        const m = n * 4, k = i + 1, h0 = PH[i] / cell, h1 = PH[k] / cell; if (n >= MOST) break; if (h0 + h1 < 0.04) continue; put(b, f, 0, 0, 0, 0, 0, 0, CX[i] * h0, CY[i] * h0, CZ[i] * h0, smoke, cool, 1, 1, dim, 0.22);
        const x0 = PX[i] - CX[i] * h0 * fy, y0 = PY[i] - CY[i] * h0 * fy, z0 = PZ[i] - CZ[i] * h0 * fy; aP[m] = me.x + x0; aP[m + 1] = me.y + y0; aP[m + 2] = me.z + z0; aX[m] = PX[k] - CX[k] * h1 * fy - x0; aX[m + 1] = PY[k] - CY[k] * h1 * fy - y0; aX[m + 2] = PZ[k] - CZ[k] * h1 * fy - z0; aX[m + 3] = i / most; aZ[m] = CX[k] * h1; aZ[m + 1] = CY[k] * h1; aZ[m + 2] = CZ[k] * h1; aZ[m + 3] = k / most;
        aT[m] += i / most * aT[m + 2]; aT[m + 2] /= most;
      }
    }
    // hairlines beside the car
    for (const s of streaks) { if (s.t >= LIFE.streak) continue; const rx = -me.tz, rz = me.tx, x = rx * s.x - me.tx * s.z, z = rz * s.x - me.tz * s.z, k = near(x - me.tx * 2.6, s.y, z - me.tz * 2.6), len = 2.6 * (0.3 + 0.7 * k); if (k > 0.02) along(B.streak, s.v + Math.min(2, Math.floor(s.t * FPS)), x, s.y + x * me.gx + z * me.gz, z, -me.tx, -(me.tx * me.gx + me.tz * me.gz), -me.tz, len, 0.55, s.v ? line : bone, cool, 0.85, 1, li); }
    // strokes off a wall, as long as it touches and nothing has crashed there
    if (touch.t < 0.07) { touch.t += dt; if (!(busy && a.rank === RANK.crash)) { const k = near(touch.x, touch.y, touch.z), out = touch.ax * RX + touch.az * RZ < 0 ? -1 : 1; if (k > 0.05) face(B.scrape, frame(B.scrape, clock), touch.x - touch.ax * 0.22, touch.y - 0.12, touch.z - touch.az * 0.22, 0.68 * k, out, -0.2 * out, yellow, hot, 1, 1, li, 1.8); /* before the wall, or the wall would cut it off */ } }
    if (jet > 0 && car) { const P = car.lamps.pipe, M = car.body.matrixWorld.elements; for (let i = 0; i < Math.min(4, P.length); i++) { const p = P[i], x = M[0] * p[0] + M[4] * p[1] + M[8] * p[2] + M[12] - me.x, y = M[1] * p[0] + M[5] * p[1] + M[9] * p[2] + M[13] - me.y, z = M[2] * p[0] + M[6] * p[1] + M[10] * p[2] + M[14] - me.z, d = Math.hypot(x - cx, y - cy, z - cz), len = Math.min(2.1, Math.max(0, d - LENS.from) * 1.05) * jet; if (len > 0.15) along(B.nitro, still ? 4 : (Math.floor(clock * FPS) + i * 3) % 8, x, y, z, M[8], M[9] - 0.03, M[10], len, 0.66 * 2.1 / Math.max(len, 1.2), glow, glowD, 1, 1.7, 1, 0.05); } }
    if (busy && a.rank !== RANK.whip) { const k = near(a.x, a.y, a.z), i = frame(a.book, a.t); if (k > 0.05) face(a.book, i, a.x, a.y + a.x * me.gx + a.z * me.gz, a.z, a.size * k, a.flip, a.turn, yellow, hot, 1, a.rank === RANK.crash && i === 0 ? 1.7 : 1, li, a.rank === RANK.crash ? 1 : 0.35); }
    mesh.visible = n > 0; geo.instanceCount = n; if (n) for (let i = 0; i < LIST.length; i++) fresh(LIST[i], n);
  }
}
