// DRAWN EFFECTS: what the car does, drawn with one wet brush. Twelve drawings a second that step, on places that move in every picture. Smoke off the back tyres,
// a whip round the car when a slide changes sides, a flame a pipe on nitrous, hairlines above 300, strokes along a wall, a star at a blow, a cut of air past a car.
// The drawings are made by tools/ink/make.cjs: one sheet, media/redline/ink.webp. A drawing is red where its colour goes, green for the pale line, blue for the
// shade, black for the ink round it and white for the ink inside it. One mesh, one shader, at most forty quads, and nothing is made while you drive.
// The rules it keeps (test/ink.test.mjs): the car, both back wheels and the road ahead stay clear, nothing comes near the lens, and there is one accent at a time.
import * as THREE from 'three';
import { U } from './lib.js';
import { fresh } from './fx.js';
import { GLOWS } from '../config.js';
import SHEET from './ink-atlas.js';

export const MOST = 40, EACH = 9, FEW = 4; // quads in all, puffs behind one wheel, and on a small machine
export const LENS = { from: 2.5, whole: 3.4 }, TOP = 0.95; // metres: nearer to the lens than the first nothing is drawn, past the second it has its full size. Smoke never stands higher than the door mirrors
const FPS = SHEET.fps, B = SHEET.books, LIFE = { puff: 9 / FPS, whip: 0.5, near: 5 / FPS, crash: 7 / FPS, streak: 3 / FPS }, RANK = { near: 1, whip: 2, crash: 3 };
const BONE = '#e8e2d4', COOL = '#8b90a3', PALE = '#fffaf0', YELLOW = '#ffd21a', HOT = '#ff3a1c', CYAN = '#00f0ff';
for (const k in B) B[k].dusk = k.startsWith('drift') || k === 'burn' ? 1 : 0; // smoke is darker down by the road
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), ss = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

const material = (sheet) => new THREE.ShaderMaterial({
  uniforms: { tInk: sheet }, transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false,
  vertexShader: `attribute vec4 aP; attribute vec4 aX; attribute vec4 aY; attribute vec4 aT; attribute vec4 aF; attribute vec4 aS; varying vec2 vUv; varying vec4 vF; varying vec4 vS; varying float vIn; varying float vLow;
    void main(){ vLow = mix(.62, 1., smoothstep(.05, .75, uv.y)) * aY.w + 1. - aY.w; vUv = aT.xy + aT.zw * uv; vF = aF; vS = aS; vIn = aX.w; vec4 mv = viewMatrix * vec4(aP.xyz + aX.xyz * uv.x + aY.xyz * uv.y, 1.); gl_Position = projectionMatrix * mv;
      vec4 q = projectionMatrix * vec4(mv.xyz * (1. - aP.w / max(length(mv.xyz), .5)), 1.); /* a little nearer than it is, so that the road does not cut its foot off */ gl_Position.z = q.z / max(q.w, .01) * gl_Position.w; }`,
  // fwidth keeps every edge as sharp as a cut, however large the drawing is shown
  fragmentShader: `uniform sampler2D tInk; varying vec2 vUv; varying vec4 vF; varying vec4 vS; varying float vIn; varying float vLow;
    void main(){ vec4 m = texture2D(tInk, vUv); vec4 w = max(fwidth(m), vec4(.02)); vec4 k = clamp((m - .5) / w + .5, 0., 1.); float i = min(k.r, min(k.g, k.b)); vec3 c = k.rgb - i; float s = c.r + c.g + c.b; c /= max(s, 1.); s = min(s, 1.);
      float a = k.a * vF.a * mix(1., clamp(s + i, 0., 1.), vIn); if (a < .004) discard;
      gl_FragColor = vec4(vec3(.0035, .0035, .006) * (1. - s) + (vF.rgb * c.r + vec3(1., .956, .871) * (vS.a * c.g) + vS.rgb * c.b) * vLow, a); }`,
});

/** the sheet, fetched on its own time. onto a canvas, because the dock hands those over in strips (dock.js) */
async function fetchSheet(url) {
  const im = new Image(); im.decoding = 'async'; im.src = url; await im.decode(); const c = document.createElement('canvas'); c.width = im.naturalWidth; c.height = im.naturalHeight; c.getContext('2d').drawImage(im, 0, 0); return c;
}

/** enter(mesh): called once, when the sheet is there. Until then the old effects do all of it */
export function createInk({ enter = () => {}, load = () => fetchSheet('./media/redline/ink.webp') } = {}) {
  const geo = new THREE.InstancedBufferGeometry(), q = new THREE.PlaneGeometry(1, 1), at = {}, A = {}; geo.index = q.index; geo.setAttribute('position', q.attributes.position); geo.setAttribute('uv', q.attributes.uv);
  for (const k of ['aP', 'aX', 'aY', 'aT', 'aF', 'aS']) { A[k] = new Float32Array(MOST * 4); at[k] = new THREE.InstancedBufferAttribute(A[k], 4).setUsage(THREE.DynamicDrawUsage); geo.setAttribute(k, at[k]); } const { aP, aX, aY, aT, aF, aS } = A, LIST = Object.values(at);
  const sheet = { value: null }, mesh = new THREE.Mesh(geo, material(sheet)); mesh.frustumCulled = false; mesh.renderOrder = 7.5; mesh.visible = false; mesh.name = 'ink'; geo.instanceCount = 0;
  let ready = false, gone = false, on = false, few = false, still = false, n = 0, clock = 0;
  load().then((im) => { if (gone || !im) return; const t = new THREE.CanvasTexture(im); t.flipY = false; t.premultiplyAlpha = false; t.colorSpace = THREE.NoColorSpace; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = 4; sheet.value = t; ready = true; enter(mesh); }).catch(() => {}); // no sheet, no drawings: the smoke, sparks and flames of old

  // ---- what there is of everything. All of it is kept beside the car: x, y, z = metres from it, along the world
  const puff = () => ({ t: 9, x: 0, y: 0, z: 0, size: 1, level: 1, side: 1, book: B.driftA, no: 0, back: 0, out: 0 });
  const wheels = [0, 1].map((w) => ({ w, owe: w * 0.5, k: 0, no: 0, x: 0, y: 0, z: 0, ox: 0, oz: 0, puffs: Array.from({ length: EACH }, puff) })), streaks = Array.from({ length: 4 }, (_, i) => ({ t: 9, wait: 0.1 + i * 0.12, x: 0, y: 0, z: 0, v: 0, side: i % 2 ? 1 : -1 }));
  const accent = { t: 9, life: 0, rank: 0, book: B.near, size: 1, flip: 1, x: 0, y: 0, z: 0, keep: 1, turn: 0 }, touch = { t: 9, x: 0, y: 0, z: 0, ax: 0, az: 0 };
  const me = { x: 0, y: 0, z: 0, X: 0, Z: 1, W: 1, L: 4.6, gx: 0, gz: 0, tx: 0, tz: 1, V: 0, light: 1 }; // X, Z: its nose. tx, tz: the way it goes. gx, gz: how the road slopes
  let car = null, seed = 7, dir = 0, dirT = 9, whipT = 9, burn = 0, jet = 0, full = 0, rev = false; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647; // a die of its own: with or without the drawings the rest of the night falls the same way
  const line = new THREE.Color(), deep = new THREE.Color(), bone = new THREE.Color(BONE), cool = new THREE.Color(COOL), pale = new THREE.Color(PALE), yellow = new THREE.Color(YELLOW), hot = new THREE.Color(HOT), glow = new THREE.Color(), glowD = new THREE.Color(); let painted = null, lit = -1; const hsl = { h: 0, s: 0, l: 0 };
  function paint(p, g) {
    if (painted !== p) { painted = p; line.set(p.line); line.getHSL(hsl); if (hsl.s < 0.25 || hsl.l > 0.86) line.set(p.body); deep.copy(line).multiplyScalar(0.55); }
    if (lit !== g) { lit = g; glow.set(GLOWS[g]?.color || CYAN); glowD.copy(glow).multiplyScalar(0.3); }
  }
  const clear = () => { for (const w of wheels) { w.owe = w.w * 0.5; for (const p of w.puffs) p.t = 9; } for (const s of streaks) s.t = 9; accent.t = accent.life = 0; accent.rank = 0; touch.t = 9; burn = jet = full = 0; dir = 0; rev = false; };

  /** one accent at a time: a crash beats a change of sides beats a near miss. False when something bigger is still there */
  function begin(kind, book, size, x, y, z, { life = LIFE[kind], keep = 1, flip = 1, turn = 0 } = {}) {
    const a = accent, r = RANK[kind], busy = a.t < a.life; if (busy && (a.rank > r || (a.rank === r && (kind !== 'crash' || (a.t < 0.25 && a.size >= size))))) return false;
    a.t = 0; a.life = life; a.rank = r; a.book = book; a.size = size; a.x = x; a.y = y; a.z = z; a.keep = keep; a.flip = flip; a.turn = turn; return true;
  }
  const spawn = (w, level, size) => { const most = few ? FEW : EACH; w.k = (w.k + 1) % most; const p = w.puffs[w.k]; if (p.t < LIFE.puff) return; p.t = 0; p.x = w.x; p.y = w.y; p.z = w.z; p.level = level; p.size = size * (0.9 + 0.2 * rnd()); p.book = w.no % 3 === 1 ? B.driftB : B.driftA; p.no = w.no++; p.back = 8 + 2 * rnd(); p.out = 0.5 + 0.4 * rnd(); p.side = 0; };

  const HX = [0, 0, 0, 0], HY = [0, 0, 0, 0], LINEUP = new Uint8Array(EACH); // the corners of the car just over the road, as the lens sees them
  /** the lower edge of the car at a place across the picture */
  const under = (x) => { let y = 9; for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) if (HX[i] <= x && HX[j] >= x) { const d = HX[j] - HX[i], v = d < 1e-6 ? Math.min(HY[i], HY[j]) : HY[i] + (HY[j] - HY[i]) * ((x - HX[i]) / d); if (v < y) y = v; } return y; };

  return {
    mesh, clear, get on() { return on; }, get ready() { return ready; }, /** what the test looks at */ peek: { wheels, streaks, accent, touch, me, attributes: A, count: () => n },
    /** before anything else in a picture: are the drawings on? want: the switch and the view. calm: nothing may flash */
    stage(want, calm, small) { const was = on; on = ready && !!want; still = !!calm; few = !!small; if (was && !on) { clear(); mesh.visible = false; geo.instanceCount = n = 0; } return on; },
    /** the car this moment. v: its model, o: the road under it, h: the way it goes, S: the game, light 0..1, spin: revving on the grid. True: the drawn smoke stands in for the grey */
    drive(v, S, o, h, dt, { spin = 0, light = 1, look, gl = 0 } = {}) {
      if (!on) return false; const R = v.root, E = R.matrixWorld.elements, D = S.B, k = Math.tan(o.cam || 0), g = o.g || 0, c = Math.cos(o.h), s = Math.sin(o.h); clock += dt; paint(look, gl);
      me.x = R.position.x; me.y = R.position.y; me.z = R.position.z; { const l = Math.hypot(E[8], E[10]) || 1; me.X = -E[8] / l; me.Z = -E[10] / l; } me.W = v.W; me.L = v.L; me.gx = g * s - k * c; me.gz = -g * c - k * s; me.tx = Math.sin(h); me.tz = -Math.cos(h); me.V = D.V; me.light = 0.6 + 0.3 * clamp(light, 0, 1);
      if (v.bike) { jets(v, D, dt); flat(v, D, dt); return false; }
      const V = Math.abs(D.V), rub = D.rubR, N = v.wheels.length; for (const w of wheels) { const H = v.wheels[N - 2 + w.w].hub.position, sg = w.w ? 1 : -1, x = Math.abs(H.x) * sg, z = H.z; w.ox = E[0] * sg; w.oz = E[2] * sg; w.x = E[0] * x + E[8] * z; w.z = E[2] * x + E[10] * z; w.y = w.x * me.gx + w.z * me.gz + 0.02; }
      if (D.drift) { whipT += dt; if (dir && D.drift !== dir && dirT < 1 && whipT > 2 && !still) { if (begin('whip', B.whip, 3.5, -me.X * 1.5, 0.03, -me.Z * 1.5, { flip: D.drift })) whipT = 0; } dir = D.drift; dirT = 0; } else { dirT += dt; whipT += dt; }
      const slip = Math.abs(D.beta), level = !D.drift || D.driftT < 0.4 || slip < 0.2 ? 1 : D.driftT > 1.3 && slip > 0.3 ? 3 : 2, smoke = rub > 0.32 && V > 3; full += ((level === 3 && smoke ? 1 : 0) - full) * Math.min(1, dt * 8);
      { const held = spin > 0.32 && V < 1; burn = clamp(burn + (held ? dt * 6 : -dt * 9), 0, 1); if (rev && !held && V > 1) { rev = false; for (const w of wheels) { spawn(w, 1, 1.1); w.owe = 0.8; } } else if (held) rev = true; } // off the line: what stood there trails behind for a moment
      if (smoke && dt > 0) { const most = few ? FEW : EACH, rate = Math.min(level === 1 ? 6 : level === 2 ? 7 : 8, (most * 0.98) / LIFE.puff), size = level === 1 ? 1 : level === 2 ? 1.25 : 1.5; for (const w of wheels) { w.owe += dt * rate; if (w.owe >= 1) { w.owe %= 1; spawn(w, level, size); } } }
      jets(v, D, dt); flat(v, D, dt); return smoke || burn > 0;
    },
    /** a blow against you. p: where, dv: metres a second lost */
    hit(p, dv) { if (!on || dv < 2.5) return; const size = dv < 8 ? 1 : dv < 16 ? 1.8 : 2.8, x = p.x - me.x, z = p.z - me.z, l = Math.hypot(x, z) || 1, off = size * 0.12; begin('crash', size === 1 ? B.crashS : size < 2 ? B.crashM : B.crashL, size, x + x / l * off, p.y - me.y + size * 0.06, z + z / l * off, { keep: 0.8, turn: (rnd() - 0.5) * 0.9, life: still ? 2 / FPS : LIFE.crash }); },
    /** it rubs along something at p, now */
    rub(p, nx, nz) { if (!on) return; touch.t = 0; touch.x = p.x - me.x; touch.y = p.y - me.y; touch.z = p.z - me.z; touch.ax = -nx; touch.az = -nz; },
    /** a car went by with a hand's breadth between you, on this side */
    pass(side) { if (!on) return; const c = -me.Z, s = me.X; /* to the right of the nose */ begin('near', B.near, 0.5, c * side * (me.W + 0.5) + me.X * 0.3, 0.85, s * side * (me.W + 0.5) + me.Z * 0.3, { keep: 0.9, flip: side }); },
    draw, dispose() { gone = true; if (!mesh.parent) { sheet.value?.dispose(); geo.dispose(); mesh.material.dispose(); } },
  };

  // ---- nitrous and flat out
  function jets(v, D, dt) { jet = clamp(jet + (D.boosting ? dt * 7 : -dt * 9), 0, 1); if (jet > 0) { v.root.updateMatrixWorld(); car = v; } }
  function flat(v, D, dt) {
    for (const s of streaks) { if (s.t < LIFE.streak) { s.t += dt; s.z += dt * 5; continue; } if (still || D.V * 3.6 < 300) continue; s.wait -= dt; if (s.wait > 0) continue; s.t = 0; s.wait = 0.12 + 0.5 * rnd(); s.v = rnd() < 0.5 ? 0 : 3; s.x = s.side * (v.W + 0.25 + 0.7 * rnd()); s.y = 0.25 + 0.75 * rnd(); s.z = -1.2 + 1.4 * rnd(); }
  }

  // ---- the quads. Worked out for the lens that takes the picture, so a photograph from anywhere is right too
  function draw(dt, lens) {
    if (!on) return; n = 0; const e = lens.matrixWorld.elements, cx = e[12] - me.x, cy = e[13] - me.y, cz = e[14] - me.z, li = me.light;
    const near = (x, y, z) => ss(LENS.from, LENS.whole, Math.hypot(x - cx, y - cy, z - cz)), frame = (b, t) => (still ? Math.min(4, b.n - 1) : b.loop ? Math.floor(t * FPS) % b.n : Math.min(b.n - 1, Math.floor(t * FPS + 1e-6)));
    /** one drawing: foot, the two edges of the whole cell, colours. inside: only what is within the outer line */
    const put = (b, i, x, y, z, ax, ay, az, bx, by, bz, fill, shade, a, gain, dim, pull, inside) => {
      if (n >= MOST) return; const j = n * 4, u = b.at[i][0] / SHEET.size, w = b.at[i][1] / SHEET.size, W = b.w / SHEET.size, H = b.h / SHEET.size, fx = b.foot[0], fy = 1 - b.foot[1];
      aP[j] = me.x + x - ax * fx - bx * fy; aP[j + 1] = me.y + y - ay * fx - by * fy; aP[j + 2] = me.z + z - az * fx - bz * fy; aP[j + 3] = pull; aX[j] = ax; aX[j + 1] = ay; aX[j + 2] = az; aX[j + 3] = inside; aY[j] = bx; aY[j + 1] = by; aY[j + 2] = bz; aY[j + 3] = b.dusk;
      aT[j] = u; aT[j + 1] = w + H; aT[j + 2] = W; aT[j + 3] = -H; aF[j] = fill.r * dim; aF[j + 1] = fill.g * dim; aF[j + 2] = fill.b * dim; aF[j + 3] = a; aS[j] = shade.r * dim; aS[j + 1] = shade.g * dim; aS[j + 2] = shade.b * dim; aS[j + 3] = gain; n++;
    };
    const RX = e[0], RY = e[1], RZ = e[2], UX = e[4], UY = e[5], UZ = e[6]; // the lens's right and up
    /** facing the lens. size: metres across what is drawn. turn: about its foot */
    const face = (b, i, x, y, z, size, flip, turn, fill, shade, a, gain, dim, pull = 0.3, inside = 0) => { const w = size / (b.box[2] - b.box[0]), h = w * b.h / b.w, c = Math.cos(turn), s = Math.sin(turn); put(b, i, x, y, z, (RX * c + UX * s) * w * flip, (RY * c + UY * s) * w * flip, (RZ * c + UZ * s) * w * flip, (UX * c - RX * s) * h, (UY * c - RY * s) * h, (UZ * c - RZ * s) * h, fill, shade, a, gain, dim, pull, inside); };
    /** along a line in the world (unit d), turned about it to face the lens. thick: times the width it was drawn with */
    const along = (b, i, x, y, z, dx, dy, dz, len, thick, fill, shade, a, gain, dim, pull = 0.1) => {
      const w = len / (b.box[2] - b.box[0]), h = w * b.h / b.w * thick, vx = x + dx * len * 0.5 - cx, vy = y + dy * len * 0.5 - cy, vz = z + dz * len * 0.5 - cz; let nx = dy * vz - dz * vy, ny = dz * vx - dx * vz, nz = dx * vy - dy * vx; const l = Math.hypot(nx, ny, nz) || 1, q = (ny < 0 ? -1 : 1) / l; nx *= q; ny *= q; nz *= q; put(b, i, x, y, z, dx * w, dy * w, dz * w, nx * h, ny * h, nz * h, fill, shade, a, gain, dim, pull, 0);
    };
    /** lying on the road. x axis along (dx, dz) */
    const flatOn = (b, i, x, y, z, dx, dz, w, h, flip, fill, shade, a, dim) => put(b, i, x, y + 0.02, z, dx * w, (dx * me.gx + dz * me.gz) * w, dz * w, -dz * h * flip, (-dz * me.gx + dx * me.gz) * h * flip, dx * h * flip, fill, shade, a, 1, dim, 0.12, 0);

    // on the road first
    if (full > 0.05) for (const w of wheels) { const len = 3 * full, k = near(w.x - me.tx * len, w.y, w.z - me.tz * len); if (k < 0.05) continue; const L = len * (0.35 + 0.65 * k), b = B.lay, W = L / (b.box[2] - b.box[0]); flatOn(b, still ? 0 : Math.floor(clock * FPS + w.w * 2) % b.n, w.x, w.y, w.z, -me.tx, -me.tz, W, 0.2 / (b.box[3] - b.box[1]), 1, line, deep, 0.6 * full, li); }
    const a = accent, busy = a.t < a.life; if (busy) { a.t += dt; const back = (1 - a.keep) * me.V * dt; a.x -= me.tx * back; a.z -= me.tz * back; }
    if (busy && a.rank === RANK.whip) { const k = near(a.x - me.tx * 1.7, a.y, a.z - me.tz * 1.7), w = a.size * (0.5 + 0.5 * k) / (a.book.box[2] - a.book.box[0]); if (k > 0.02) flatOn(a.book, Math.min(7, Math.floor(a.t / a.life * 8)), a.x, a.x * me.gx + a.z * me.gz, a.z, -me.Z, me.X, w, w, -a.flip, line, deep, 1, li); }
    // ---- smoke. Whatever else is on takes its quads first: smoke gives way
    const left = MOST - n - (busy && a.rank !== RANK.whip ? 1 : 0) - (touch.t < 0.07 ? 1 : 0) - (jet > 0 && car ? Math.min(4, car.lamps.pipe.length) : 0) - 4 - (burn > 0 ? 2 : 0);
    { let i = 0; for (; i < 4;) { const sx = i & 1 ? 1 : -1, sz = i & 2 ? 1 : -1, x = sx * me.W * 0.97, z = sz * me.L * 0.46, wx = -me.Z * x - me.X * z, wz = me.X * x - me.Z * z, wy = wx * me.gx + wz * me.gz + 0.22, d = Math.max(0.3, -((wx - cx) * e[8] + (wy - cy) * e[9] + (wz - cz) * e[10])); HX[i] = ((wx - cx) * RX + (wy - cy) * RY + (wz - cz) * RZ) / d; HY[i++] = ((wx - cx) * UX + (wy - cy) * UY + (wz - cz) * UZ) / d; } }
    const lo = Math.min(HX[0], HX[1], HX[2], HX[3]), hi = Math.max(HX[0], HX[1], HX[2], HX[3]);
    /** how much of its size a drawing may have at (x, y, z): w, h = metres across and up, sd = which way it goes on the picture. Where it would stand in front of the car it stays under the sills */
    const allowed = (x, y, z, w, h, sd) => {
      const d = -((x - cx) * e[8] + (y - cy) * e[9] + (z - cz) * e[10]); if (d < 0.5) return 0; const X = ((x - cx) * RX + (y - cy) * RY + (z - cz) * RZ) / d, Y = ((x - cx) * UX + (y - cy) * UY + (z - cz) * UZ) / d, a0 = Math.max(lo, sd > 0 ? X : X - w / d), a1 = Math.min(hi, sd > 0 ? X + w / d : X); if (a1 - a0 < 0.012) return 1;
      let low = Math.min(under(a0), under(a1)); for (let i = 0; i < 4; i++) if (HX[i] > a0 && HX[i] < a1) low = Math.min(low, HY[i]); return clamp(((low - Y) * d) / h, 0, 1);
    };
    /** metres a foot has to step aside, towards sd, to stand clear of the car. 9 = too far, it stays in front of it */
    const aside = (x, y, z, sd) => { const d = Math.max(0.3, -((x - cx) * e[8] + (y - cy) * e[9] + (z - cz) * e[10])), X = ((x - cx) * RX + (y - cy) * RY + (z - cz) * RZ) / d, g = (sd > 0 ? hi - X : X - lo) * d + 0.02; return g <= 0.02 ? 0 : g < 0.5 ? g : 9; };
    const smoke = (p, inside) => {
      const b = p.book, f = frame(b, p.t), u = p.t / LIFE.puff, tall = (b.h * (b.box[3] - b.box[1])) / (b.w * (b.box[2] - b.box[0])); let size = Math.min(p.size * (0.82 + 0.3 * u) * (still ? 1 - ss(0.7, 1, u) : 1), TOP / tall) * near(p.x, p.y, p.z); const by = aside(p.x, p.y, p.z, p.side), x = by < 9 ? p.x + RX * p.side * by : p.x, z = by < 9 ? p.z + RZ * p.side * by : p.z; if (by === 9) size *= allowed(x, p.y, z, size, size * tall, p.side); if (size < 0.12) return;
      const c = p.level === 1 ? 0 : p.level === 2 ? 2 : 4, own = f < c; face(b, f, x, p.y, z, size, p.side, 0, own ? line : bone, own ? deep : cool, 1, 1, li, 0.3, inside); // the colour burns near the tyre and cools as the puff gets old
    };
    for (const w of wheels) {
      const most = few ? FEW : EACH, own = (w.ox * RX + w.oz * RZ) > 0 ? 1 : -1, yaw = me.X * RX + me.Z * RZ, tail = Math.abs(yaw) < 0.16 ? own : yaw > 0 ? -1 : 1; // tail: straight on, each wheel throws its smoke to its own side. In a slide both throw it to the side the tail is on, away from the flank you see
      for (const p of w.puffs) { if (p.t >= LIFE.puff) continue; if (!p.side) { p.side = tail; const out = tail === own ? 0.24 : 0; p.x += w.ox * out; p.z += w.oz * out; } p.t += dt; const u = p.t / LIFE.puff, b = Math.min(1 + p.back * u * u, Math.max(0, me.V)) * dt; p.x += -me.tx * b + RX * p.side * p.out * dt; p.z += -me.tz * b + RZ * p.side * p.out * dt; p.y = p.x * me.gx + p.z * me.gz + 0.02; }
      if (burn > 0) { const b = B.burn, x = w.x + w.ox * 0.22, z = w.z + w.oz * 0.22, k = near(x, w.y, z) * (0.4 + 0.6 * burn); if (k > 0.05) face(b, frame(b, clock + w.w * 0.3), x, w.y, z, 1.75 * k, own, 0, bone, cool, 1, 1, li); }
      // a clump is four puffs on end: all of them whole, then the insides of all of them again, so that it has one line round it and not four
      let m = 0; for (let i = 1; i <= most; i++) { const q = (w.k + i) % most; if (w.puffs[q].t < LIFE.puff) LINEUP[m++] = q; } // the oldest first
      for (let i = Math.max(0, m - Math.max(0, left >> 2)); i < m;) {
        const id = w.puffs[LINEUP[i]].no >> 2; let j = i; while (j < m && w.puffs[LINEUP[j]].no >> 2 === id) j++;
        for (let pass = 0; pass < 2; pass++) for (let l = i; l < j; l++) smoke(w.puffs[LINEUP[l]], pass);
        i = j;
      }
    }
    // hairlines beside the car
    for (const s of streaks) { if (s.t >= LIFE.streak) continue; const rx = -me.tz, rz = me.tx, x = rx * s.x - me.tx * s.z, z = rz * s.x - me.tz * s.z, k = near(x - me.tx * 2.6, s.y, z - me.tz * 2.6), len = 2.6 * (0.3 + 0.7 * k); if (k > 0.02) along(B.streak, s.v + Math.min(2, Math.floor(s.t * FPS)), x, s.y + x * me.gx + z * me.gz, z, -me.tx, -(me.tx * me.gx + me.tz * me.gz), -me.tz, len, 0.55, s.v ? line : bone, cool, 0.85, 1, li); }
    // strokes off a wall, as long as it touches and nothing has crashed there
    if (touch.t < 0.07) { touch.t += dt; if (!(busy && a.rank === RANK.crash)) { const dx = -me.tx + touch.ax * 0.12, dz = -me.tz + touch.az * 0.12, l = Math.hypot(dx, dz) || 1, k = near(touch.x, touch.y, touch.z); if (k > 0.05) along(B.scrape, frame(B.scrape, clock), touch.x, touch.y - 0.1, touch.z, dx / l, 0.1, dz / l, 0.8 * k, 1, yellow, hot, 1, 1, li, 0.35); } }
    if (jet > 0 && car) { const P = car.lamps.pipe, M = car.body.matrixWorld.elements; for (let i = 0; i < Math.min(4, P.length); i++) { const p = P[i], x = M[0] * p[0] + M[4] * p[1] + M[8] * p[2] + M[12] - me.x, y = M[1] * p[0] + M[5] * p[1] + M[9] * p[2] + M[13] - me.y, z = M[2] * p[0] + M[6] * p[1] + M[10] * p[2] + M[14] - me.z, d = Math.hypot(x - cx, y - cy, z - cz), len = Math.min(2.5, Math.max(0, d - LENS.from) * 1.05) * jet; if (len > 0.15) along(B.nitro, still ? 4 : (Math.floor(clock * FPS) + i * 3) % 8, x, y, z, M[8], M[9] - 0.03, M[10], len, 0.62 * 2.5 / Math.max(len, 1.2), glow, glowD, 1, 1.5, 1, 0.05); } }
    if (busy && a.rank !== RANK.whip) { const k = near(a.x, a.y, a.z), i = frame(a.book, a.t); if (k > 0.05) face(a.book, i, a.x, a.y + a.x * me.gx + a.z * me.gz, a.z, a.size * k, a.flip, a.turn, yellow, hot, 1, a.rank === RANK.crash && i === 0 ? 1.7 : 1, li, 0.35); }
    mesh.visible = n > 0; geo.instanceCount = n; if (n) for (let i = 0; i < 6; i++) fresh(LIST[i], n);
  }
}
