// DRAWN EFFECTS: what the car does, drawn with one wet brush. Twelve drawings a second that step, on places that move in every picture. Smoke off the back tyres that swells, rises and rolls
// out to the side, a whip round the car when a slide changes sides, a flame a pipe on nitrous, hairlines above 300, strokes along a wall, a star at a blow, a cut of air past a car.
// The drawings are made by tools/ink/make.cjs: one sheet, media/redline/ink.webp. A drawing is red where its colour goes, green for the pale line, blue for the
// shade, black for the ink round it. One mesh, one shader, at most forty quads, and nothing is made while you drive.
// The rules it keeps (test/ink.test.mjs): the car, both back wheels and the road ahead stay clear, nothing comes near the lens, and there is one accent at a time.
import * as THREE from 'three';
import { U } from './lib.js';
import { fresh } from './fx.js';
import { GLOWS } from '../config.js';
import SHEET from './ink-atlas.js';

export const MOST = 40, EACH = [12, 6], FEW = [6, 4]; // quads in all, pieces in the smoke of the tyre on the outside of the slide and of the one on the inside, and on a small machine
export const LENS = { from: 2.5, whole: 3.4 }, TOP = 1.75; // metres: nearer to the lens than the first nothing is drawn, past the second it has its full size. How high the smoke stands when it is oldest, about a roof
const NODES = 72, GAP = 0.22, AMOUNT = [0.26, 0.4, 0.8, 1]; // the way a tyre has gone: how many places are kept, metres between them. By how hard it slides, the first for wheels that only spin: how much smoke
const FPS = SHEET.fps, B = SHEET.books, LIFE = { whip: 0.5, near: 5 / FPS, crash: 7 / FPS, streak: 3 / FPS }, RANK = { near: 1, whip: 2, crash: 3 };
const BONE = '#e8e2d4', DUSK = '#c3c8d6', COOL = '#767d95', PALE = '#fffaf0', YELLOW = '#ffd21a', HOT = '#ff3a1c', EMBER = '#ff9a24', CYAN = '#00f0ff';
B.plume.at_ = Array.from({ length: 61 }, (_, i) => { const T = B.plume.way; let k = 0; while (k < T.length - 2 && T[k + 1] < i / 60) k++; return (k + (i / 60 - T[k]) / (T[k + 1] - T[k])) / 4; }); // the other way round: so far along the sheet is how many metres on
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), ss = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

const material = (sheet) => new THREE.ShaderMaterial({
  uniforms: { tInk: sheet, uTail: { value: 0 } }, transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false,
  // a quad: a corner, the way along its foot, the way up at its near end and at its far end. So pieces laid end to end bend like a ribbon. aX.w, aZ.w: how old the smoke is there, 0 to 1, or -1 = this is no smoke. Then aY.w, aS.w are its light
  vertexShader: `attribute vec4 aP; attribute vec4 aX; attribute vec4 aY; attribute vec4 aZ; attribute vec4 aT; attribute vec4 aF; attribute vec4 aS; varying vec2 vUv; varying vec4 vF; varying vec4 vS; varying vec3 vWay;
    void main(){ vUv = aT.xy + aT.zw * uv; vF = aF; vS = aS; vWay = vec3(mix(aX.w, aZ.w, uv.x), uv.y, mix(aY.w, aS.w, uv.x)); vec4 mv = viewMatrix * vec4(aP.xyz + aX.xyz * uv.x + mix(aY.xyz, aZ.xyz, uv.x) * uv.y, 1.); gl_Position = projectionMatrix * mv;
      vec4 q = projectionMatrix * vec4(mv.xyz * (1. - aP.w / max(length(mv.xyz), .5)), 1.); /* a little nearer than it is, so that the road does not cut its foot off */ gl_Position.z = q.z / max(q.w, .01) * gl_Position.w; }`,
  // fwidth keeps every edge as sharp as a cut, however large the drawing is shown. Smoke gets thin towards its top and its end, and the tail lamps redden what is near them
  fragmentShader: `uniform sampler2D tInk; uniform float uTail; varying vec2 vUv; varying vec4 vF; varying vec4 vS; varying vec3 vWay;
    void main(){ vec4 m = texture2D(tInk, vUv); vec4 w = max(fwidth(m), vec4(.02)); vec4 k = clamp((m - .5) / w + .5, 0., 1.); vec3 c = k.rgb; float s = c.r + c.g + c.b; c /= max(s, 1.); s = min(s, 1.); float a = k.a * vF.a; if (a < .004) discard; vec3 ink = vec3(.0035, .0035, .006);
      if (vWay.x < 0.) { gl_FragColor = vec4(ink * (1. - s) + vF.rgb * c.r + vec3(1., .956, .871) * vS.a * c.g + vS.rgb * c.b, a); return; }
      float u = vWay.x, red = uTail * exp(-6. * u); a *= (1. - .62 * smoothstep(.36, 1., u)) * (1. - .28 * smoothstep(.2, .75, vWay.y) * smoothstep(.0, .3, u));
      gl_FragColor = vec4(ink * (1. - s) + vWay.z * (vF.rgb * mix(vec3(1.), vec3(1., .5, .44), red) * c.r + (vF.rgb * 1.5 + vec3(1.2, .1, .06) * red) * c.g + vS.rgb * mix(vec3(1.), vec3(1.15, .5, .5), red) * c.b), a); }`,
});

/** the sheet, fetched on its own time. onto a canvas, because the dock hands those over in strips (dock.js) */
async function fetchSheet(url) {
  const im = new Image(); im.decoding = 'async'; im.src = url; await im.decode(); const c = document.createElement('canvas'); c.width = im.naturalWidth; c.height = im.naturalHeight; c.getContext('2d').drawImage(im, 0, 0); return c;
}

/** wait: the sheet is not fetched before fetch() asks for it. enter(mesh): called once, when the sheet is there. Until then the old effects do all of it */
export function createInk({ enter = () => {}, load = () => fetchSheet('./media/redline/ink.webp'), wait = false } = {}) {
  const geo = new THREE.InstancedBufferGeometry(), q = new THREE.PlaneGeometry(1, 1), at = {}, A = {}; geo.index = q.index; geo.setAttribute('position', q.attributes.position); geo.setAttribute('uv', q.attributes.uv);
  for (const k of ['aP', 'aX', 'aY', 'aZ', 'aT', 'aF', 'aS']) { A[k] = new Float32Array(MOST * 4); at[k] = new THREE.InstancedBufferAttribute(A[k], 4).setUsage(THREE.DynamicDrawUsage); geo.setAttribute(k, at[k]); } const { aP, aX, aY, aZ, aT, aF, aS } = A, LIST = Object.values(at);
  const sheet = { value: null }, mesh = new THREE.Mesh(geo, material(sheet)); mesh.frustumCulled = false; mesh.renderOrder = 7.5; mesh.visible = false; mesh.name = 'ink'; geo.instanceCount = 0;
  let ready = false, gone = false, on = false, few = false, still = false, n = 0, clock = 0;
  let asked = false; const fetch = () => { if (asked) return; asked = true; load().then((im) => { if (gone || !im) return; const t = new THREE.CanvasTexture(im); t.flipY = false; t.premultiplyAlpha = false; t.colorSpace = THREE.NoColorSpace; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = 4; sheet.value = t; ready = true; enter(mesh); }).catch(() => {}); }; if (!wait) fetch(); // no sheet, no drawings: the smoke, sparks and flames of old

  // ---- what there is of everything. All of it is kept beside the car: x, y, z = metres from it, along the world
  // the tyres. x, y, z: where it meets the road. ox, oz: out of the car on its side. on: how much smoke comes off it, 0 to 1. size: how big a plume is drawn. all: metres it has gone. ride: drawings since the start. nodes: places on its way, laid in the world and left there:
  // where, how much smoke, which way and how far that rolls out, in what light. at: the newest, side: which side of the picture it leans to
  const wheels = [0, 1].map((w) => ({ w, x: 0, y: 0, z: 0, ox: 0, oz: 0, on: 0, size: 0.6, less: 0, px: 0, pz: 0, was: 0, all: 0, ride: w * 2.6, have: 0, last: -99, tx: 0, tz: 0, side: 1, at: 0, wayX: new Float64Array(NODES), wayY: new Float64Array(NODES), wayZ: new Float64Array(NODES), wayS: new Float64Array(NODES), wayN: new Float32Array(NODES), wayU: new Float32Array(NODES), wayV: new Float32Array(NODES), wayL: new Float32Array(NODES) })), streaks = Array.from({ length: 4 }, (_, i) => ({ t: 9, wait: 0.1 + i * 0.12, x: 0, y: 0, z: 0, v: 0, side: i % 2 ? 1 : -1 }));
  const accent = { t: 9, life: 0, rank: 0, book: B.near, size: 1, flip: 1, x: 0, y: 0, z: 0, keep: 1, turn: 0 }, touch = { t: 9, x: 0, y: 0, z: 0, ax: 0, az: 0 };
  const me = { x: 0, y: 0, z: 0, X: 0, Z: 1, W: 1, L: 4.6, gx: 0, gz: 0, tx: 0, tz: 1, V: 0, light: 1, lamp: 1, stop: 0 }; // X, Z: its nose. tx, tz: the way it goes. gx, gz: how the road slopes
  let car = null, seed = 7, dir = 0, dirT = 9, whipT = 9, jet = 0, full = 0; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647; // a die of its own: with or without the drawings the rest of the night falls the same way
  const line = new THREE.Color(), deep = new THREE.Color(), dark = new THREE.Color(), bone = new THREE.Color(BONE), cool = new THREE.Color(COOL), pale = new THREE.Color(PALE), yellow = new THREE.Color(YELLOW), hot = new THREE.Color(HOT), ember = new THREE.Color(EMBER), glow = new THREE.Color(), glowD = new THREE.Color(); let painted = null, lit = -1; const hsl = { h: 0, s: 0, l: 0 }, dusk = new THREE.Color(DUSK), smoke = new THREE.Color(), shadow = new THREE.Color();
  function paint(p, g) {
    if (painted !== p) { painted = p; line.set(p.line); line.getHSL(hsl); if (hsl.s < 0.25 || hsl.l > 0.86) line.set(p.body); deep.copy(line).multiplyScalar(0.55); dark.copy(line).multiplyScalar(0.2); }
    if (lit !== g) { lit = g; glow.set(GLOWS[g]?.color || CYAN); glowD.copy(glow).multiplyScalar(0.3); }
  }
  const clear = () => { for (const w of wheels) { w.on = w.was = w.have = 0; w.last = -99; } for (const s of streaks) s.t = 9; accent.t = accent.life = 0; accent.rank = 0; touch.t = 9; jet = full = 0; dir = 0; };

  /** one accent at a time: a crash beats a change of sides beats a near miss. False when something bigger is still there */
  function begin(kind, book, size, x, y, z, { life = LIFE[kind], keep = 1, flip = 1, turn = 0 } = {}) {
    const a = accent, r = RANK[kind], busy = a.t < a.life; if (busy && (a.rank > r || (a.rank === r && (kind !== 'crash' || (a.t < 0.25 && a.size >= size))))) return false;
    a.t = 0; a.life = life; a.rank = r; a.book = book; a.size = size; a.x = x; a.y = y; a.z = z; a.keep = keep; a.flip = flip; a.turn = turn; return true;
  }
  /** the tyre goes on: a place is left behind every so many metres, wherever between two pictures that falls. go: metres it counts as */
  function tread(w, go) {
    const x = me.x + w.x, y = me.y + w.y, z = me.z + w.z, a = w.all, dx = x - w.px, dz = z - w.pz, far = Math.hypot(dx, dz) > 15, on0 = w.was; w.px = x; w.pz = z; w.was = w.on; w.all += go; if (!w.have || far) { w.have = 1; w.at = 0; node(w, x, y, z, w.all, w.on); return; } /* put somewhere else */ if (go < 1e-6) return;
    for (let n = 0, s = w.wayS[w.at] + GAP; n < NODES && s <= w.all; n++, s += GAP) { const f = (s - a) / go; w.at = (w.at + 1) % NODES; if (w.have < NODES) w.have++; node(w, x - dx * (1 - f), y, z - dz * (1 - f), s, on0 + (w.on - on0) * f); }
  }
  const node = (w, x, y, z, s, on_) => { const i = w.at; w.wayX[i] = x; w.wayY[i] = y; w.wayZ[i] = z; w.wayS[i] = s; w.wayN[i] = on_; w.wayU[i] = w.tx; w.wayV[i] = w.tz; w.wayL[i] = me.lamp; };
  const mid = (T, i, j, f) => T[i] + (T[j] - T[i]) * f, Q = { x: 0, y: 0, z: 0, on: 0, lamp: 0 }, pages = B.plume, table = (T, q) => { const k = clamp(q, 0, pages.long) * 4, i = Math.min(T.length - 2, Math.floor(k)); return T[i] + (T[i + 1] - T[i]) * (k - i); };
  /** the smoke that is s metres old, from the car: it stays where it was laid, and only rolls out to its side */
  function spot(w, s) {
    const o = 1 - Math.exp(-s / 2.2), k = (w.all - s - w.wayS[w.at]) / GAP; if (k >= 0 || w.have < 2) { const f = clamp(s / Math.max(1e-6, w.all - w.wayS[w.at]), 0, 1), i = w.at; Q.x = w.x + (w.wayX[i] - me.x - w.x) * f + w.tx * o; Q.z = w.z + (w.wayZ[i] - me.z - w.z) * f + w.tz * o; Q.y = w.y; Q.on = w.have < 2 ? 0 : w.on; Q.lamp = me.lamp; return; }
    const n = Math.min(Math.floor(-k), w.have - 2), f = Math.min(1, -k - n), i = (w.at - n + NODES) % NODES, j = (i - 1 + NODES) % NODES; Q.x = mid(w.wayX, i, j, f) - me.x + mid(w.wayU, i, j, f) * o; Q.y = mid(w.wayY, i, j, f) - me.y; Q.z = mid(w.wayZ, i, j, f) - me.z + mid(w.wayV, i, j, f) * o; Q.on = -k > w.have - 1 ? 0 : mid(w.wayN, i, j, f); Q.lamp = mid(w.wayL, i, j, f);
  }

  const HX = [0, 0, 0, 0], HY = [0, 0, 0, 0], [PX, PY, PZ, PH, PQ, PL, PU, PN] = Array.from({ length: 8 }, () => new Float32Array(EACH[0] + 1)); // the corners of the car just over the road, as the lens sees them
  /** the lower edge of the car at a place across the picture */
  const under = (x) => { let y = 9; for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) if (HX[i] <= x && HX[j] >= x) { const d = HX[j] - HX[i], v = d < 1e-6 ? Math.min(HY[i], HY[j]) : HY[i] + (HY[j] - HY[i]) * ((x - HX[i]) / d); if (v < y) y = v; } return y; };

  // ---- how a quad is laid. These stand out here, and not in draw, so that a picture makes nothing new
  let e = null, cx = 0, cy = 0, cz = 0, RX = 1, RY = 0, RZ = 0, UX = 0, UY = 1, UZ = 0; // the lens: where from the car, its right, its up
  const near = (x, y, z) => ss(LENS.from, LENS.whole, Math.hypot(x - cx, y - cy, z - cz)), frame = (b, t) => (still ? Math.min(4, b.n - 1) : b.loop ? Math.floor(t * FPS) % b.n : Math.min(b.n - 1, Math.floor(t * FPS + 1e-6)));
  /** one drawing: foot, the two edges of the whole cell, colours. */
  const put = (b, i, x, y, z, ax, ay, az, bx, by, bz, fill, shade, a, gain, dim, pull) => {
    if (n >= MOST) return; const j = n * 4, u = b.at[i][0] / SHEET.size, w = b.at[i][1] / SHEET.size, W = b.w / SHEET.size, H = b.h / SHEET.size, fx = b.foot[0], fy = 1 - b.foot[1];
    aP[j] = me.x + x - ax * fx - bx * fy; aP[j + 1] = me.y + y - ay * fx - by * fy; aP[j + 2] = me.z + z - az * fx - bz * fy; aP[j + 3] = pull; aX[j] = ax; aX[j + 1] = ay; aX[j + 2] = az; aX[j + 3] = aZ[j + 3] = -1; aZ[j] = aY[j] = bx; aZ[j + 1] = aY[j + 1] = by; aZ[j + 2] = aY[j + 2] = bz; aY[j + 3] = 1;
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
  return {
    mesh, clear, fetch, get on() { return on; }, get ready() { return ready; }, get small() { return few; }, /** what the test looks at */ peek: { wheels, streaks, accent, touch, me, attributes: A, count: () => n },
    /** before anything else in a picture: are the drawings on? want: the switch and the view. calm: nothing may flash */
    stage(want, calm, small) { const was = on; on = ready && !!want; still = !!calm; few = !!small; if (was && !on) { clear(); mesh.visible = false; geo.instanceCount = n = 0; } return on; },
    /** the car this moment. v: its model, o: the road under it, h: the way it goes, S: the game, light 0..1, spin: revving on the grid. True: the drawn smoke stands in for the grey */
    drive(v, S, o, h, dt, { spin = 0, light = 1, look, gl = 0 } = {}) {
      if (!on) return false; const R = v.root, E = R.matrixWorld.elements, D = S.B, k = Math.tan(o.cam || 0), g = o.g || 0, c = Math.cos(o.h), s = Math.sin(o.h); clock += dt; paint(look, gl);
      me.x = R.position.x; me.y = R.position.y; me.z = R.position.z; { const l = Math.hypot(E[8], E[10]) || 1; me.X = -E[8] / l; me.Z = -E[10] / l; } me.W = v.W; me.L = v.L; me.gx = g * s - k * c; me.gz = -g * c - k * s; me.tx = Math.sin(h); me.tz = -Math.cos(h); me.V = D.V; me.light = 0.6 + 0.3 * clamp(light, 0, 1); me.lamp = clamp(light, 0, 1); me.stop = S.brakeLight ? 1 : 0;
      if (v.bike) { jets(v, D, dt); flat(v, D, dt); return false; }
      const V = Math.abs(D.V), rub = D.rubR, N = v.wheels.length; for (const w of wheels) { const H = v.wheels[N - 2 + w.w].hub.position, sg = w.w ? 1 : -1, x = Math.abs(H.x) * sg, z = H.z; w.ox = E[0] * sg; w.oz = E[2] * sg; w.x = E[0] * x + E[8] * z; w.z = E[2] * x + E[10] * z; w.y = w.x * me.gx + w.z * me.gz + 0.02; }
      if (D.drift) { whipT += dt; if (dir && D.drift !== dir && dirT < 1 && whipT > 2 && !still) { if (begin('whip', B.whip, 3.5, -me.X * 1.5, 0.03, -me.Z * 1.5, { flip: D.drift })) whipT = 0; } dir = D.drift; dirT = 0; } else { dirT += dt; whipT += dt; }
      const slip = Math.abs(D.beta), level = slip < 0.1 ? 0 : !D.drift || D.driftT < 0.4 || slip < 0.2 ? 1 : D.driftT > 1.3 && slip > 0.3 ? 3 : 2, wall = S.rubs && S.rubs.mat !== 'road' && S.time - S.rubs.t < 0.3 && slip < 0.2, smoke = rub > 0.32 && V >= 1 && !(S.off > 0.3) && !wall; /* along a wall the strokes tell it */ full += ((level === 3 && smoke ? 1 : 0) - full) * Math.min(1, dt * 8);
      const held = spin > 0.32 && V < 1; // revving on the line it stands behind each wheel, and off the line that same smoke trails away
      { const go = Math.max(V, 9) * dt, amount = smoke ? AMOUNT[level] : held ? 0.4 : 0, c = me.X * me.tx + me.Z * me.tz, ex = c * me.tx - me.X, ez = c * me.tz - me.Z, swing = held ? 0 : Math.min(1, Math.hypot(ex, ez) / 0.32); // ex, ez: the way the tail hangs out
        for (const w of wheels) { const o = w.ox * -me.tz + w.oz * me.tx < 0 ? -1 : 1, outer = w.ox * ex + w.oz * ez >= 0, far = held ? 1.7 : outer ? 0.6 + 2.3 * swing : 0.6, back = held ? 1.5 : 0; w.tx = -me.tz * o * far - me.X * back; w.tz = me.tx * o * far - me.Z * back; if (amount) w.less = outer ? 0 : swing;
          w.on += (amount * (1 - 0.62 * w.less) - w.on) * (1 - Math.exp(-dt * (amount ? 9 : 5))); if (w.on < 0.02) w.on = 0; if (amount) w.size += ((held ? 0.36 : (0.25 + 0.65 * amount) * (1 - 0.66 * w.less)) - w.size) * (1 - Math.exp(-dt * 5)); tread(w, go); w.ride += go / (B.plume.step * w.size); if (w.on > 0) w.last = w.all; } }
      jets(v, D, dt); flat(v, D, dt); return smoke || held || !!wall || wheels[0].on > 0 || wheels[1].on > 0;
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
    { let i = 0; for (; i < 4;) { const sx = i & 1 ? 1 : -1, sz = i & 2 ? 1 : -1, x = sx * me.W * 0.97, z = sz * me.L * 0.46, wx = -me.Z * x - me.X * z, wz = me.X * x - me.Z * z, wy = wx * me.gx + wz * me.gz + 0.2, d = Math.max(0.3, -((wx - cx) * e[8] + (wy - cy) * e[9] + (wz - cz) * e[10])); HX[i] = ((wx - cx) * RX + (wy - cy) * RY + (wz - cz) * RZ) / d; HY[i++] = ((wx - cx) * UX + (wy - cy) * UY + (wz - cz) * UZ) / d; } }
    const lo = Math.min(HX[0], HX[1], HX[2], HX[3]), hi = Math.max(HX[0], HX[1], HX[2], HX[3]), deep_ = cx * e[8] + cy * e[9] + cz * e[10];
    const day = Math.max(U.uDay.value, Math.min(1, U.uSunC.value.r)), b = B.plume, W = b.w / SHEET.size, H = b.h / SHEET.size, foot = 1 - b.foot[1]; mesh.material.uniforms.uTail.value = (me.stop ? 1 : 0.8) * (1 - 0.7 * day);
    smoke.copy(bone).lerp(dusk, 0.7 * (1 - day)); { const c = U.uSunC.value, m = Math.max(c.r, c.g, c.b); if (m > 0.05) { const k = 0.4 * day; smoke.r *= 1 - k + k * c.r / m; smoke.g *= 1 - k + k * c.g / m; smoke.b *= 1 - k + k * c.b / m; shadow.copy(cool); shadow.r *= 1 - k + 1.5 * k * c.r / m; shadow.g *= 1 - k + 1.5 * k * c.g / m; shadow.b *= 1 - k + 1.5 * k * c.b / m; } else shadow.copy(cool); } // bone by day, bone in the shade at night, and what the sun makes of it
    const far0 = (wheels[0].x - wheels[1].x) * e[8] + (wheels[0].z - wheels[1].z) * e[10] < 0 ? 0 : 1; for (let t = 0; t < 2; t++) { // the farther tyre first
      const w = wheels[t ? 1 - far0 : far0]; if (w.all - w.last > b.long * w.size || w.have < 2) continue; const most = (few ? FEW : EACH)[w.less > 0.5 ? 1 : 0], f = still ? 1 : Math.floor(w.ride) % b.n, r = still ? 0 : w.ride % 1 - 0.5; // which drawing, and how far its whorls have ridden on with the road since
      for (let i = 0; i <= most; i++) { const q = b.at_[i / most * 60 | 0], s = (q - 2 * (1 - Math.exp(-q / 4))) * w.size; /* the car draws the young smoke along with it for a moment */ spot(w, s); PN[i] = ss(0.03, 0.3, Q.on); PX[i] = Q.x; PY[i] = Q.y; PZ[i] = Q.z; PQ[i] = q; PL[i] = (0.22 + 0.26 * Q.lamp) * (1 - day) + 0.6 * day; PH[i] = TOP * table(b.high, q) * Q.on; PU[i] = table(b.way, q - r * b.step * q / (q + 1.4)); }
      { const m = most >> 1, ax = PX[m] - PX[0], az = PZ[m] - PZ[0], a = ax * RX + az * RZ, l = Math.hypot(ax, az) || 1, thin = 1 - Math.min(1, Math.abs(a) / l); if (Math.abs(a) > 0.12 * l) w.side = a > 0 ? 1 : -1; for (let i = 1; i <= most; i++) { const s = PQ[i] * w.size, o = w.side * thin * 0.36 * s; PX[i] += RX * o; PZ[i] += RZ * o; } } // seen from behind it is as broad as from the side: smoke is no curtain that you could look along
      // up, leaning back the way it goes. The same all along, so that the whorls keep their shape
      const m = most >> 1, dx = (PX[m] - PX[0]) * RX + (PY[m] - PY[0]) * RY + (PZ[m] - PZ[0]) * RZ, dy = (PX[m] - PX[0]) * UX + (PY[m] - PY[0]) * UY + (PZ[m] - PZ[0]) * UZ, dl = Math.hypot(dx, dy) || 1; let nx = -dy / dl * w.side * 0.6, ny = dx / dl * w.side * 0.6 + 0.6; { const l = Math.hypot(nx, ny) || 1; nx /= l; ny = Math.max(0.3, ny / l); }
      for (let i = 0; i <= most; i++) {
        const d = -((PX[i] - cx) * e[8] + (PY[i] - cy) * e[9] + (PZ[i] - cz) * e[10]); let h = PH[i]; if (d < 0.2) h = 0; else { const X = ((PX[i] - cx) * RX + (PY[i] - cy) * RY + (PZ[i] - cz) * RZ) / d, Y = ((PX[i] - cx) * UX + (PY[i] - cy) * UY + (PZ[i] - cz) * UZ) / d, X2 = X + nx * h / d, X1 = clamp(X2, lo, hi), X0 = clamp(X, lo, hi), in_ = (1 - ss(0, 0.045, Math.max(lo - Math.max(X, X2), Math.min(X, X2) - hi))) * (1 - ss(deep_ + 0.4, deep_ + 1.6, d)); // in front of the car it stays under the sills
          if (in_ > 0) h *= 1 + (clamp((Math.min(under(X0), under(X1)) - Y) * d / Math.max(0.01, ny * h), 0.2, 1) - 1) * in_; }
        PH[i] = i ? Math.min(h, PH[i - 1] + 0.05 + 0.6 * Math.hypot(PX[i] - PX[i - 1], PZ[i] - PZ[i - 1]) + 0.9 * Math.hypot((PX[i] - PX[i - 1]) * RX + (PZ[i] - PZ[i - 1]) * RZ, (PX[i] - PX[i - 1]) * UX + (PZ[i] - PZ[i - 1]) * UZ)) : h; } // it grows, it does not jump
      for (let i = 1, a = PH[0]; i < most; i++) { const v = PH[i]; PH[i] = (a + 2 * v + PH[i + 1]) / 4; a = v; } // no corners in it
      for (let i = 0; i <= most; i++) PH[i] *= ss(1.95, 2.8, Math.hypot(PX[i] - cx, PY[i] - cy, PZ[i] - cz)); // and last of all: nothing before the lens
      for (let i = 0; i < most; i++) {
        const j = n * 4, k = i + 1, h0 = PH[i] * b.cell, h1 = PH[k] * b.cell; if (n >= MOST) break; if (h0 + h1 < 0.05) continue; const ux = RX * nx + UX * ny, uy = RY * nx + UY * ny, uz = RZ * nx + UZ * ny, x0 = PX[i] - ux * h0 * foot, y0 = PY[i] - uy * h0 * foot, z0 = PZ[i] - uz * h0 * foot; put(b, f, 0, 0, 0, 0, 0, 0, 0, 0, 0, smoke, shadow, (PN[i] + PN[k]) / 2, PL[k], 1, 0.6);
        aP[j] = me.x + x0; aP[j + 1] = me.y + y0; aP[j + 2] = me.z + z0; aX[j] = PX[k] - ux * h1 * foot - x0; aX[j + 1] = PY[k] - uy * h1 * foot - y0; aX[j + 2] = PZ[k] - uz * h1 * foot - z0; aX[j + 3] = PQ[i] / b.long; aY[j] = ux * h0; aY[j + 1] = uy * h0; aY[j + 2] = uz * h0; aY[j + 3] = PL[i]; aZ[j] = ux * h1; aZ[j + 1] = uy * h1; aZ[j + 2] = uz * h1; aZ[j + 3] = PQ[k] / b.long;
        aT[j] = b.at[f][0] / SHEET.size + PU[i] * W; aT[j + 2] = (PU[k] - PU[i]) * W;
      }
    }
    // hairlines beside the car
    for (const s of streaks) { if (s.t >= LIFE.streak) continue; const rx = -me.tz, rz = me.tx, x = rx * s.x - me.tx * s.z, z = rz * s.x - me.tz * s.z, k = near(x - me.tx * 2.6, s.y, z - me.tz * 2.6), len = 2.6 * (0.3 + 0.7 * k); if (k > 0.02) along(B.streak, s.v + Math.min(2, Math.floor(s.t * FPS)), x, s.y + x * me.gx + z * me.gz, z, -me.tx, -(me.tx * me.gx + me.tz * me.gz), -me.tz, len, 0.55, s.v ? line : bone, cool, 0.85, 1, li); }
    // strokes off a wall, as long as it touches and nothing has crashed there
    if (touch.t < 0.07) { touch.t += dt; if (!(busy && a.rank === RANK.crash)) { const k = near(touch.x, touch.y, touch.z), out = touch.ax * RX + touch.az * RZ < 0 ? -1 : 1; if (k > 0.05) face(B.scrape, frame(B.scrape, clock), touch.x - touch.ax * 0.22, touch.y - 0.12, touch.z - touch.az * 0.22, 0.68 * k, out, -0.2 * out, ember, hot, 1, 1.9, 1.25, 1.8); /* before the wall, or the wall would cut it off */ } }
    if (jet > 0 && car) { const P = car.lamps.pipe, M = car.body.matrixWorld.elements; for (let i = 0; i < Math.min(4, P.length); i++) { const p = P[i], x = M[0] * p[0] + M[4] * p[1] + M[8] * p[2] + M[12] - me.x, y = M[1] * p[0] + M[5] * p[1] + M[9] * p[2] + M[13] - me.y, z = M[2] * p[0] + M[6] * p[1] + M[10] * p[2] + M[14] - me.z, d = Math.hypot(x - cx, y - cy, z - cz), len = Math.min(2.1, Math.max(0, d - LENS.from) * 1.05) * jet; if (len > 0.15) along(B.nitro, still ? 4 : (Math.floor(clock * FPS) + i * 3) % 8, x, y, z, M[8], M[9] - 0.03, M[10], len, 0.92 * 2.1 / Math.max(len, 1.2), glow, glowD, 1, 1.7, 1, 0.05); } }
    if (busy && a.rank !== RANK.whip) { const k = near(a.x, a.y, a.z), i = frame(a.book, a.t); if (k > 0.05) face(a.book, i, a.x, a.y + a.x * me.gx + a.z * me.gz, a.z, a.size * k, a.flip, a.turn, yellow, hot, 1, a.rank === RANK.crash && i === 0 ? 1.7 : 1, li, a.rank === RANK.crash ? 1 : 0.35); }
    mesh.visible = n > 0; geo.instanceCount = n; if (n) for (let i = 0; i < LIST.length; i++) fresh(LIST[i], n);
  }
}
