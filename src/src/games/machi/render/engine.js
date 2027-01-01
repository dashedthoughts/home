// MACHI renderer: chunk meshes, sky, entities, particles, overlays and a light post pass. One per game.
import * as THREE from 'three';
import { warm } from '../../warm.js';
import { BLOCKS, hexLinear, ID, OPAQUE } from '../core/blocks.js';
import { meshChunk, meshWorld, FACES } from '../core/mesher.js';
import { CS } from '../core/world.js';
import { trainCar } from '../core/models.js';
import { bicycle } from './props.js';
import { Actors } from './actors.js';
import { isOff } from '../core/sleep.js';
import { VOXEL_VERT, VOXEL_FRAG, TRANS_FRAG, SKY_VERT, SKY_FRAG, POST_VERT, BRIGHT_FRAG, DOWN_FRAG, UP_FRAG, SHAFT_FRAG, COMP_FRAG, COMMON, DEPTH_VERT, DEPTH_FRAG } from './shaders.js';
import { leafSheet, noiseSheet } from './leaves.js';

export const QUALITY = {
  low: { name: 'Low', pixels: 0.41e6, post: false, petals: 140, rain: 500, bloom: 0, msaa: 0, fog: 1.25 },
  balanced: { name: 'Balanced', pixels: 0.72e6, post: true, petals: 320, rain: 1400, bloom: 0.85, msaa: 4, fog: 1 },
  high: { name: 'High', pixels: 1.3e6, post: true, petals: 600, rain: 2200, bloom: 1, msaa: 4, fog: 1 },
};
const v3 = (a) => new THREE.Vector3(a[0], a[1], a[2]);

function geomFrom(m) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(m.pos, 3));
  g.setAttribute('aDat', new THREE.BufferAttribute(m.dat, 4));
  g.setAttribute('aLit', new THREE.BufferAttribute(m.lit, 4, true));
  let nor = m.nor; if (!nor) { const n = m.pos.length / 3; nor = new Int8Array(n * 4); for (let i = 0; i < n; i++) { const F = FACES[m.dat[i * 4 + 1]].n; for (let k = 0; k < 3; k++) nor[i * 4 + k] = F[k] * 127; } }
  g.setAttribute('aNor', new THREE.BufferAttribute(nor, 4));
  g.setIndex(new THREE.BufferAttribute(m.idx, 1));
  g.computeBoundingSphere();
  return g;
}
// growable plain buffers for hand-built voxel-format geometry (skirts)
class VBuf {
  constructor() { this.p = []; this.d = []; this.l = []; this.i = []; }
  quad(pts, id, face, sky = 255) {
    const v0 = this.p.length / 3;
    for (const q of pts) { this.p.push(q[0], q[1], q[2]); this.d.push(id, face, 3, 0); this.l.push(sky, 0, 0, 0); }
    this.i.push(v0, v0 + 1, v0 + 2, v0, v0 + 2, v0 + 3);
  }
  geom() { return this.i.length ? geomFrom({ pos: Float32Array.from(this.p), dat: Uint8Array.from(this.d), lit: Uint8Array.from(this.l), idx: Uint32Array.from(this.i) }) : null; }
}

export class Renderer {
  constructor(canvas, { quality = 'balanced', reduced = false } = {}) {
    this.canvas = canvas;
    this.gl = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance', alpha: false, stencil: false, preserveDrawingBuffer: false });
    this.gl.debug.checkShaderErrors = false; // (asking after each one holds the page up)
    this.gl.outputColorSpace = THREE.LinearSRGBColorSpace; // shaders output display-ready colour
    this.gl.toneMapping = THREE.NoToneMapping;
    this.gl.setClearColor(0x05060c, 1);
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(50, 1, 0.08, 2400);
    this.reduced = reduced;
    this.size = [1, 1];
    this.lost = false;
    this.stats = { draws: 0, tris: 0, meshMs: 0, chunks: 0 };
    // shared uniforms (all voxel materials reference the same objects)
    const pal = [], em = [];
    for (let i = 0; i < 96; i++) {
      const b = BLOCKS[i];
      if (b) { const c = hexLinear(b.color); pal.push(new THREE.Vector4(c[0], c[1], c[2], b.pat)); em.push(b.em || 0); } else { pal.push(new THREE.Vector4(1, 0, 1, 17)); em.push(0); }
    }
    this.U = {
      uPal: { value: pal }, uEm: { value: em }, uTime: { value: 0 }, uNight: { value: 1 }, uBlockGain: { value: 1.5 }, uEmGain: { value: 2.2 },
      uWet: { value: 0 }, uSnow: { value: 0 }, uFogDensity: { value: 0.0035 }, uExposure: { value: 1.1 }, uFlicker: { value: reduced ? 0 : 1 },
      uSkyAmb: { value: new THREE.Vector3() }, uSunDir: { value: new THREE.Vector3(0, 1, 0) }, uSunCol: { value: new THREE.Vector3() }, uMoonDir: { value: new THREE.Vector3(0, 1, 0) },
      uFogCol: { value: new THREE.Vector3() }, uZenith: { value: new THREE.Vector3() }, uHorizon: { value: new THREE.Vector3() },
      uTrainA: { value: new THREE.Vector3(82.5, 0, 0) }, uTrainB: { value: new THREE.Vector3(82.5, 0, 1) }, uTrainCol: { value: new THREE.Vector3() },
      uWorldC: { value: new THREE.Vector2(48, 48) }, uFade: { value: new THREE.Vector2(74, 150) },
      tLeaf: { value: null }, tNoise: { value: null }, uSway: { value: reduced ? 0 : 1 }, tSun: { value: null }, uSunMat: { value: new THREE.Matrix4() }, uSunMap: { value: 0 }, uSunTex: { value: 1 / 2048 },
      tRefl: { value: null }, uReflOn: { value: 0 }, uScreen: { value: new THREE.Vector2(1, 1) },
    };
    const lt = new THREE.CanvasTexture(leafSheet()); lt.colorSpace = THREE.NoColorSpace; lt.generateMipmaps = true; lt.minFilter = THREE.LinearMipmapLinearFilter; this.U.tLeaf.value = lt;
    const nt = new THREE.DataTexture(noiseSheet(THREE.DataUtils.toHalfFloat), 512, 512, THREE.RedFormat, THREE.HalfFloatType); nt.wrapS = nt.wrapT = THREE.RepeatWrapping; nt.minFilter = nt.magFilter = THREE.LinearFilter; nt.needsUpdate = true; this.U.tNoise.value = nt;
    this.matDepth = new THREE.ShaderMaterial({ vertexShader: DEPTH_VERT, fragmentShader: DEPTH_FRAG, side: THREE.DoubleSide });
    this.sunCam = new THREE.OrthographicCamera(-74, 74, 74, -74, 1, 300); this.sunAt = new THREE.Vector3(0, -9, 0); this.sunOld = true; this.sunT = 0;
    this.reflCam = new THREE.PerspectiveCamera();
    this.waterY = 1.82; this.waterT = 0; this._wp = new THREE.Vector3(); this._wm = new THREE.Matrix4();
    this.matOpaque = new THREE.ShaderMaterial({ vertexShader: VOXEL_VERT, fragmentShader: VOXEL_FRAG, uniforms: this.U });
    this.matTrans = new THREE.ShaderMaterial({ vertexShader: VOXEL_VERT, fragmentShader: TRANS_FRAG, uniforms: this.U, transparent: true, depthWrite: false });
    this.entityMat = () => new THREE.ShaderMaterial({ vertexShader: VOXEL_VERT, fragmentShader: VOXEL_FRAG, defines: { ENTITY: 1, ...(this.qualityName === 'high' ? { HIGH: 1 } : { LOW: 1 }) }, uniforms: { ...this.U, uEntLit: { value: new THREE.Vector4(1, 0, 0, 0) } } });
    this.matGhost = new THREE.ShaderMaterial({ vertexShader: VOXEL_VERT, fragmentShader: VOXEL_FRAG, defines: { ENTITY: 1, GHOST: 1 }, uniforms: { ...this.U, uEntLit: { value: new THREE.Vector4(1, 0.6, 0.6, 0.6) } }, transparent: true, depthWrite: false });
    this.worldGroup = new THREE.Group(); this.scene.add(this.worldGroup);
    this.chunks = [];
    this.actors = new Actors(this.scene, this.U, (x, y, z) => this.litAt(x, y, z), { fine: quality === 'high' ? 2 : 1 });
    this._buildSky();
    this._buildOverlays();
    this._buildParticles();
    this.post = null;
    this.setQuality(quality);
    this._onLost = (e) => { e.preventDefault(); this.lost = true; };
    this._onRestored = () => { this.lost = false; this.rebuildAll(); this.setQuality(this.qualityName, true); };
    canvas.addEventListener('webglcontextlost', this._onLost);
    canvas.addEventListener('webglcontextrestored', this._onRestored);
  }

  // ---------------- world ----------------
  setWorld(world) { for (const _ of this.settingWorld(world)); }
  /** the same in pieces: while the game opens, the page may draw between them */
  *settingWorld(world) {
    this.world = world;
    for (const c of this.chunks) this._dropChunk(c);
    this.chunks = new Array(world.nChunks).fill(null).map(() => ({ op: null, tr: null }));
    world.markAll();
    this.U.uWorldC.value.set(world.W / 2, world.D / 2);
    const R = Math.hypot(world.W, world.D) / 2;
    this.U.uFade.value.set(R + 6, R + 86);
    this._buildSkirt();
    this._buildEntities(); yield;
    this.clearPeople();
    this.wiresVersion = -1;
    this._buildSigns(); yield;
    this._buildPools();
    this.pools2 = null;
    // the reflection plane sits on the most common water surface
    const hist = new Map();
    for (let i = 0; i < world.N; i++) if (world.blocks[i] === ID.water) { const y = (i / world.WD) | 0; if (world.blocks[i + world.WD] !== ID.water) hist.set(y, (hist.get(y) || 0) + 1); }
    let best = -1, bn = 0; for (const [y, n] of hist) if (n > bn) { bn = n; best = y; }
    this.waterY = best >= 0 ? best + 0.82 : null;
  }
  _dropChunk(c) { if (!c) return; for (const k of ['op', 'tr']) if (c[k]) { this.worldGroup.remove(c[k]); c[k].geometry.dispose(); c[k] = null; } }
  remesh(ci) {
    const m = meshChunk(this.world, ci);
    const c = this.chunks[ci];
    for (const [k, buf, mat] of [['op', m.opaque, this.matOpaque], ['tr', m.trans, this.matTrans]]) {
      if (c[k]) { this.worldGroup.remove(c[k]); c[k].geometry.dispose(); c[k] = null; }
      if (buf.ni) { const mesh = new THREE.Mesh(geomFrom(buf), mat); mesh.matrixAutoUpdate = false; mesh.frustumCulled = true; this.worldGroup.add(mesh); c[k] = mesh; }
    }
    this.world.dirty[ci] = 0; this.sunOld = true; this.waterOld = true;
  }
  // remesh dirty chunks, nearest to `focus` first, within a time budget (ms). Returns how many remain.
  processDirty(budget = 4, focus = null) {
    const w = this.world; if (!w) return 0;
    const list = [];
    for (let i = 0; i < w.nChunks; i++) if (w.dirty[i]) list.push(i);
    if (!list.length) return 0;
    if (focus) {
      const d = (i) => { const cx = (i % w.cx) * CS + 8, cz = (((i / w.cx) | 0) % w.cz) * CS + 8, cy = ((i / (w.cx * w.cz)) | 0) * CS + 8; return (cx - focus[0]) ** 2 + (cy - focus[1]) ** 2 + (cz - focus[2]) ** 2; };
      list.sort((a, b) => d(a) - d(b));
    }
    const t0 = performance.now();
    let n = 0;
    for (const ci of list) { this.remesh(ci); n++; if (performance.now() - t0 > budget) break; }
    this.stats.meshMs = performance.now() - t0;
    if (n === list.length) this.wiresDirty = true;
    return list.length - n;
  }
  flush() { this.processDirty(1e9); this._buildWires(); }
  rebuildAll() { if (this.world) { this.world.markAll(); this._buildSkirt(); this._buildEntities(); } }

  // the city continues beyond the lot: extrude the ground profile (and the viaduct) outward, fading into haze
  _buildSkirt() {
    if (this.skirt) for (const m of this.skirt) { this.scene.remove(m); m.geometry.dispose(); }
    this.skirt = [];
    const w = this.world, L = 90;
    const op = new VBuf(), tr = new VBuf();
    const topAt = (x, z) => { for (let y = Math.min(3, w.H - 1); y >= 0; y--) { const b = w.get(x, y, z); if (b) return [y, b]; } return [-1, ID.asphalt]; };
    const edge = (n, get, emit) => { // n cells along an edge
      const prof = []; for (let i = 0; i < n; i++) prof.push(topAt(...get(i)));
      for (let i = 0; i < n; i++) {
        const [y, b] = prof[i];
        const h = b === ID.water ? y + 0.82 : y + 1;
        emit(i, h, b, prof[i + 1] ? (prof[i + 1][1] === ID.water ? prof[i + 1][0] + 0.82 : prof[i + 1][0] + 1) : null, prof[i + 1] ? prof[i + 1][1] : null);
      }
    };
    const put = (b) => (b === ID.water ? tr : op);
    // west (x < 0) and east (x > W)
    for (const side of [-1, 1]) {
      const xe = side < 0 ? 0 : w.W - 1, xa = side < 0 ? -L : w.W, xb = side < 0 ? 0 : w.W + L;
      edge(w.D, (i) => [xe, i], (z, h, b, hn, bn) => {
        put(b).quad([[xa, h, z], [xa, h, z + 1], [xb, h, z + 1], [xb, h, z]], b, 2);
        if (b === ID.water) op.quad([[xa, h - 0.82, z], [xa, h - 0.82, z + 1], [xb, h - 0.82, z + 1], [xb, h - 0.82, z]], ID.soil, 2);
        if (hn !== null && hn !== h) { const lo = Math.min(h, hn), hi = Math.max(h, hn); const lb = (hn < h ? b : bn) === ID.water ? ID.stone : ID.stone; if (hn < h) op.quad([[xa, lo - 1, z + 1], [xa, hi, z + 1], [xb, hi, z + 1], [xb, lo - 1, z + 1]].reverse(), lb, 4); else op.quad([[xa, lo - 1, z + 1], [xa, hi, z + 1], [xb, hi, z + 1], [xb, lo - 1, z + 1]], lb, 5); }
      });
    }
    for (const side of [-1, 1]) {
      const ze = side < 0 ? 0 : w.D - 1, za = side < 0 ? -L : w.D, zb = side < 0 ? 0 : w.D + L;
      edge(w.W, (i) => [i, ze], (x, h, b) => { put(b).quad([[x, h, za], [x + 1, h, za], [x + 1, h, zb], [x, h, zb]].reverse(), b, 2); });
    }
    for (const [xa, xb, za, zb] of [[-L, 0, -L, 0], [w.W, w.W + L, -L, 0], [-L, 0, w.D, w.D + L], [w.W, w.W + L, w.D, w.D + L]]) op.quad([[xa, 4, za], [xa, 4, zb], [xb, 4, zb], [xb, 4, za]], ID.asphalt, 2);
    // viaduct continuation: extrude the edge slices around the train line
    const t = w.meta && w.meta.train;
    if (t) {
      const x0 = Math.max(0, Math.floor(t.x - 6)), x1 = Math.min(w.W - 1, Math.ceil(t.x + 6));
      for (const side of [-1, 1]) {
        const ze = side < 0 ? 0 : w.D - 1, za = side < 0 ? -L * 1.6 : w.D, zb = side < 0 ? 0 : w.D + L * 1.6;
        for (let x = x0; x <= x1; x++) for (let y = 4; y < Math.min(w.H, 24); y++) {
          const b = w.get(x, y, ze); if (!b) continue;
          if (!w.get(x, y + 1, ze)) op.quad([[x, y + 1, za], [x, y + 1, zb], [x + 1, y + 1, zb], [x + 1, y + 1, za]], b, 2);
          if (!w.get(x - 1, y, ze)) op.quad([[x, y, za], [x, y, zb], [x, y + 1, zb], [x, y + 1, za]], b, 1);
          if (!w.get(x + 1, y, ze)) op.quad([[x + 1, y, za], [x + 1, y + 1, za], [x + 1, y + 1, zb], [x + 1, y, zb]], b, 0);
          if (y > 4 && !w.get(x, y - 1, ze)) op.quad([[x, y, za], [x + 1, y, za], [x + 1, y, zb], [x, y, zb]], b, 3);
        }
      }
    }
    // low building silhouettes around the lot, leaving the streets, canal and viaduct corridors open
    const sil = (x0, y0, z0, x1, y1, z1, id) => {
      op.quad([[x0, y1, z0], [x0, y1, z1], [x1, y1, z1], [x1, y1, z0]], id, 2);
      op.quad([[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], id, 4);
      op.quad([[x0, y0, z0], [x0, y1, z0], [x1, y1, z0], [x1, y0, z0]], id, 5);
      op.quad([[x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [x1, y0, z1]], id, 0);
      op.quad([[x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]], id, 1);
    };
    let seed = 7; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    const mats = [ID.steel, ID.concrete, ID.tileblue, ID.darkglass, ID.brick];
    const open = (a, ranges) => ranges.some(([p, q]) => a + 1 > p && a < q);
    const t2 = w.meta && w.meta.train;
    const nsOpen = t2 ? [[t2.x - 7, t2.x + 7]] : [];
    for (const side of [-1, 1]) {
      // north / south rows
      for (let x = -40; x < w.W + 40;) { const wd = 6 + Math.floor(rnd() * 8); if (!open(x, nsOpen) && !open(x + wd, nsOpen)) { const z0 = side < 0 ? -32 - Math.floor(rnd() * 10) - 12 : w.D + 32 + Math.floor(rnd() * 10); const h = 4 + 8 + Math.floor(rnd() * 26); sil(x, 4, z0, x + wd - 1, h, z0 + 12, mats[Math.floor(rnd() * mats.length)]); } x += wd + 1; }
      // west / east rows, leaving the shotengai, lane and canal open
      for (let z = -40; z < w.D + 40;) { const wd = 6 + Math.floor(rnd() * 8); if (!open(z, [[38, 54], [62, 86]]) && !open(z + wd, [[38, 54], [62, 86]])) { const x0 = side < 0 ? -32 - Math.floor(rnd() * 10) - 12 : w.W + 32 + Math.floor(rnd() * 10); const h = 4 + 8 + Math.floor(rnd() * 26); sil(x0, 4, z, x0 + 12, h, z + wd - 1, mats[Math.floor(rnd() * mats.length)]); } z += wd + 1; }
    }
    // far ground ring below everything (hidden by the skirts near the lot, pure haze beyond)
    const far = new VBuf(), F = 1800;
    // a ring with a hole over the lot and its skirts (which carry the sunken canal)
    const a0 = -L, a1 = w.W + L, b0 = -L, b1 = w.D + L;
    for (const [xa, xb, za, zb] of [[-F, F, -F, b0], [-F, F, b1, F], [-F, a0, b0, b1], [a1, F, b0, b1]]) far.quad([[xa, 3.9, za], [xa, 3.9, zb], [xb, 3.9, zb], [xb, 3.9, za]], ID.asphalt, 2);
    for (const [vb, mat] of [[op, this.matOpaque], [tr, this.matTrans], [far, this.matOpaque]]) {
      const g = vb.geom(); if (!g) continue;
      const m = new THREE.Mesh(g, mat);
      if (vb === far) { m.position.y = -0.2; m.renderOrder = -1; }
      this.scene.add(m); this.skirt.push(m);
    }
  }

  // ---------------- sky ----------------
  _buildSky() {
    this.skyU = { tNoise: this.U.tNoise,
      uZenith: this.U.uZenith, uHorizon: this.U.uHorizon, uGlow: { value: new THREE.Vector3() }, uSunDir: { value: new THREE.Vector3(0, 1, 0) }, uMoonDir: this.U.uMoonDir,
      uSunCol: this.U.uSunCol, uStars: { value: 1 }, uNight: this.U.uNight, uExposure: this.U.uExposure, uTime: this.U.uTime, uFogCol: this.U.uFogCol, uSunVis: { value: 0 },
    };
    const sky = new THREE.Mesh(new THREE.SphereGeometry(1000, 32, 16), new THREE.ShaderMaterial({ vertexShader: SKY_VERT, fragmentShader: SKY_FRAG, uniforms: this.skyU, side: THREE.BackSide, depthWrite: false }));
    sky.renderOrder = 10; // (last of the solid things: only the sky that shows is painted)
    sky.frustumCulled = false;
    this.sky = sky; this.scene.add(sky);
  }
  setEnv(e) {
    const U = this.U;
    U.uZenith.value.set(...e.zenith); U.uHorizon.value.set(...e.horizon); U.uFogCol.value.set(...e.fog);
    U.uSkyAmb.value.set(...e.skyAmb); U.uSunCol.value.set(...e.dirCol); U.uSunDir.value.set(...e.lightDir); U.uMoonDir.value.set(...e.moonDir);
    U.uBlockGain.value = e.blockGain; U.uEmGain.value = e.emGain; U.uNight.value = e.night; U.uExposure.value = e.exposure;
    this.skyU.uGlow.value.set(...e.glow); this.skyU.uSunDir.value.set(...e.sunDir); this.skyU.uStars.value = e.stars; this.skyU.uSunVis.value = e.sunVis;
    this.env = e;
  }

  // the nearest piece of street is painted first, so that what it hides costs nothing
  _nearFirst(e) {
    for (const k of this.chunks) if (k && k.op) { const g = k.op.geometry, b = g.boundingSphere || (g.computeBoundingSphere(), g.boundingSphere); k.op.renderOrder = -500 + Math.min(490, Math.max(0, Math.hypot(b.center.x - e.x, b.center.y - e.y, b.center.z - e.z) - b.radius * 0.5)); }
    for (const b of this.bikes || []) if (b.fine) { const d = Math.hypot(b.p.x - e.x, b.p.y - e.y, b.p.z - e.z), g = d > (this.qualityName === 'low' ? 16 : 24) ? b.plain : b.fine; if (b.mesh.geometry !== g) b.mesh.geometry = g; }
  }
  _skyMake(w, h) {
    if (this.skyRT) return;
    this.skyRT = new THREE.WebGLRenderTarget(w, h, { depthBuffer: false, generateMipmaps: false }); this.skyScene = new THREE.Scene(); this._skyM = new THREE.Matrix4();
    this.skyCard = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.99999, 1.0); }', fragmentShader: 'uniform sampler2D tSrc; varying vec2 vUv; void main(){ gl_FragColor = vec4(texture2D(tSrc, vUv).rgb, 1.0); }', uniforms: { tSrc: { value: this.skyRT.texture } }, depthWrite: false }));
    this.skyCard.frustumCulled = false; this.skyCard.renderOrder = 10; this.skyCard.visible = false; this.scene.add(this.skyCard);
  }
  // on Low the sky is painted at half size, and only again when the view turns or the clouds have moved on
  _skySheet(cam, now) {
    const k = this.qualityName === 'low' ? 0.5 : 0.7, w = Math.max(2, Math.floor(this.canvas.width * k)), h = Math.max(2, Math.floor(this.canvas.height * k));
    this._skyMake(w, h);
    if (this.skyRT.width !== w || this.skyRT.height !== h) { this.skyRT.setSize(w, h); this._skyAt = 0; }
    cam.updateMatrixWorld(); const m = this._skyM2 || (this._skyM2 = new THREE.Matrix4()); m.copy(cam.matrixWorld).setPosition(0, 0, 0).premultiply(cam.projectionMatrix);
    if (!this._skyAt || now - this._skyAt > 250 || !m.equals(this._skyM)) {
      this._skyM.copy(m); this._skyAt = now; const par = this.sky.parent; this.sky.visible = true; this.skyScene.add(this.sky); this.gl.setRenderTarget(this.skyRT); this.gl.render(this.skyScene, cam); par.add(this.sky);
    }
    this.sky.visible = false; this.skyCard.visible = true;
  }
  // the street once more from where the sun stands, for the shadows: only when the sun or the street has moved
  _sunMap() {
    const d = this.U.uSunDir.value, now = performance.now(), w = this.world; if (d.y < 0.03) { this.U.uSunMap.value = 0; this.sunOld = true; return; }
    if (!this.sunOld && this.sunAt.dot(d) > 0.99999) return; if (this.U.uSunMap.value && now - this.sunT < (this.qualityName === 'low' ? 1200 : 220)) return;
    const N = this.qualityName === 'low' ? 1024 : 2048; if (!this.sunRT || this.sunRT.width !== N) { if (this.sunRT) this.sunRT.dispose(); this.sunRT = new THREE.WebGLRenderTarget(N, N, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, generateMipmaps: false, depthBuffer: true }); this.U.tSun.value = this.sunRT.texture; this.U.uSunTex.value = 1 / N; }
    const c = this.sunCam; c.position.set(w.W / 2 + d.x * 140, 14 + d.y * 140, w.D / 2 + d.z * 140); c.up.set(0, 1, 0); c.lookAt(w.W / 2, 14, w.D / 2); c.updateMatrixWorld(); c.updateProjectionMatrix();
    const was = []; for (const k of this.chunks) if (k) { if (k.tr) { was.push([k.tr, k.tr.visible]); k.tr.visible = false; } if (k.op) k.op.material = this.matDepth; }
    const col = this.gl.getClearColor(this._cc || (this._cc = new THREE.Color())).getHex(); this.gl.setClearColor(0xffffff, 1); this.gl.setRenderTarget(this.sunRT); this.gl.clear(); this.gl.render(this.worldGroup, c); this.gl.setClearColor(col, 1); this.gl.setRenderTarget(null);
    for (const k of this.chunks) if (k && k.op) k.op.material = this.matOpaque; for (const [m, v] of was) m.visible = v;
    this.U.uSunMat.value.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse); this.U.uSunMap.value = 1; this.sunAt.copy(d); this.sunOld = false; this.sunT = now;
  }

  // ---------------- entities: train, cat, bikes ----------------
  _buildEntities() {
    if (this.ents) for (const o of this.ents) { this.scene.remove(o); o.traverse((m) => { if (m.isMesh) { m.geometry.dispose(); m.material.dispose(); } }); }
    this.ents = [];
    const mk = (model, mat) => { const m = meshWorld(model.world, true); const g = geomFrom(m.opaque); const mesh = new THREE.Mesh(g, mat); mesh.scale.setScalar(model.scale); return mesh; };
    const meta = this.world.meta || {};
    // train: three cars sharing one geometry
    this.train = null;
    if (meta.train) {
      const model = trainCar(); const mat = this.entityMat();
      const grp = new THREE.Group(); const g0 = mk(model, mat);
      const len = model.world.D * model.scale;
      for (let k = 0; k < 3; k++) { const m = k ? new THREE.Mesh(g0.geometry, mat) : g0; m.scale.setScalar(model.scale); m.position.set(-model.world.W * model.scale / 2, 0, -k * (len + 0.6) - len); grp.add(m); }
      grp.visible = false; this.scene.add(grp); this.ents.push(grp);
      this.train = { grp, mat, len: 3 * (len + 0.6) };
    }
    this.cat = !!meta.cat;
    // bikes
    this.bikes = [];
    const frames = [ID.tileblue, ID.vermilion, ID.cream];
    (meta.props || []).forEach((p, i) => {
      if (p.t !== 'bike') return;
      const mat = this.entityMat(); mat.side = THREE.DoubleSide;
      const grp = new THREE.Group(); const fine = geomFrom(bicycle(frames[i % 3])), plain = geomFrom(bicycle(frames[i % 3], true)); const m = new THREE.Mesh(fine, mat); m.rotation.z = 0.06;
      grp.add(m);
      grp.position.set(p.x, p.y, p.z); grp.rotation.y = p.r + Math.PI / 2;
      this.scene.add(grp); this.ents.push(grp); this.bikes.push({ grp, mat, p, fine, plain, mesh: m });
    });
    this._refreshEntityLight();
  }
  litAt(x, y, z) {
    const l = this.world.sampleLight(x, y, z);
    return [(l & 15) / 15, ((l >> 4) & 15) / 15, ((l >> 8) & 15) / 15, (l >> 12) / 15];
  }
  _refreshEntityLight() {
    for (const b of this.bikes) {
      const { x, y, z } = b.p;
      const supported = this.world.get(Math.floor(x), Math.floor(y) - 1, Math.floor(z)) !== 0 && this.world.get(Math.floor(x), Math.floor(y), Math.floor(z)) === 0;
      b.grp.visible = supported;
      b.mat.uniforms.uEntLit.value.set(...this.litAt(x, y + 0.5, z));
    }
  }
  setTrain(t) { // t: { on, z, dir, x, y }
    const T = this.train; if (!T) return;
    T.grp.visible = !!t.on;
    if (!t.on) { this.U.uTrainCol.value.set(0, 0, 0); return; }
    T.grp.position.set(t.x, t.y, t.z); T.grp.rotation.y = t.dir > 0 ? 0 : Math.PI;
    const tail = t.z - t.dir * T.len;
    this.U.uTrainA.value.set(t.x, t.y + 4, Math.min(t.z, tail)); this.U.uTrainB.value.set(t.x, t.y + 4, Math.max(t.z, tail));
    const n = this.env ? this.env.night : 1;
    this.U.uTrainCol.value.set(1.0, 0.9, 0.72).multiplyScalar(0.35 + 0.9 * n);
    T.mat.uniforms.uEntLit.value.set(...this.litAt(t.x, t.y + 3, Math.max(1, Math.min(this.world.D - 2, t.z))));
  }
  // ---------------- the neighbours and the cat: drawn figures, see actors.js ----------------
  clearPeople() { if (this.actors) this.actors.clear(); }
  // list: the life's people plus { asking, talking, hidden }; cat: the sim's cat or null; t: seconds
  setPeople(list, cat, t) {
    const cam = this.camera, px = 2 * Math.tan(cam.fov * Math.PI / 360) / Math.max(1, this.size[1]);
    this.actors.set(list, t, cam.position, px * (this.touchy ? 0.9 : 1.1), this.cat ? cat : null, this.qualityName === 'low' ? 42 : 95);
  }
  // soft contact shadows under everyone, one instanced draw
  setShadows(list) {
    if (!this.shadows) {
      const g = new THREE.PlaneGeometry(1, 1); g.rotateX(-Math.PI / 2);
      this.shadows = new THREE.InstancedMesh(g, new THREE.ShaderMaterial({
        vertexShader: 'varying vec2 vUv; void main(){ vUv = uv * 2.0 - 1.0; gl_Position = projectionMatrix * viewMatrix * instanceMatrix * vec4(position, 1.0); }',
        fragmentShader: 'varying vec2 vUv; void main(){ float d = dot(vUv, vUv); gl_FragColor = vec4(0.0, 0.0, 0.03, 0.46 * smoothstep(1.0, 0.15, d)); }',
        transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
      }), 40);
      this.shadows.frustumCulled = false; this.shadows.renderOrder = 2; this.scene.add(this.shadows); this._sm = new THREE.Matrix4();
    }
    const n = Math.min(40, list.length);
    for (let i = 0; i < n; i++) { const [x, y, z, r] = list[i]; this._sm.makeScale(r * 2, 1, r * 2).setPosition(x, y + 0.04, z); this.shadows.setMatrixAt(i, this._sm); }
    this.shadows.count = n; this.shadows.instanceMatrix.needsUpdate = true;
  }
  // a breathing box of light that says "here"
  setSpot(box, t) {
    if (!this.spot) {
      const g = new THREE.BoxGeometry(1, 1, 1);
      this.spot = new THREE.Mesh(g, new THREE.ShaderMaterial({
        uniforms: { uT: { value: 0 }, uSize: { value: new THREE.Vector3(1, 1, 1) } },
        vertexShader: 'varying vec3 vP; varying vec3 vN; void main(){ vP = position + 0.5; vN = normal; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
        fragmentShader: `uniform float uT; uniform vec3 uSize; varying vec3 vP; varying vec3 vN;
          void main(){ if (abs(vN.y) > 0.5) discard; vec3 q = vP * uSize; float u = abs(vN.x) > 0.5 ? q.z : q.x; float w = abs(vN.x) > 0.5 ? uSize.z : uSize.x;
            float foot = exp(-q.y * 0.9); float dash = step(0.5, fract((u + uT * 0.8) * 0.5)) * smoothstep(0.34, 0.24, q.y);
            float edge = smoothstep(0.16, 0.05, min(u, w - u)) * smoothstep(1.8, 0.2, q.y);
            float a = foot * (0.2 + 0.1 * sin(uT * 3.0)) + dash * 0.8 + edge * 0.55; gl_FragColor = vec4(vec3(1.0, 0.86, 0.36), a); }`,
        transparent: true, depthWrite: false, side: THREE.DoubleSide }));
      this.spot.renderOrder = 6; this.scene.add(this.spot);
    }
    this.spot.visible = !!box; if (!box) return;
    const [x0, y0, z0, x1, y1, z1] = box; const s = [x1 - x0 + 1, Math.min(4, y1 - y0 + 1), z1 - z0 + 1];
    this.spot.scale.set(s[0] + 0.1, s[1], s[2] + 0.1); this.spot.position.set(x0 + s[0] / 2, y0 + s[1] / 2 + 0.03, z0 + s[2] / 2);
    this.spot.material.uniforms.uSize.value.set(...s); this.spot.material.uniforms.uT.value = t;
  }
  // coloured chips, sparkles and fireworks: one points draw, fed from the sim
  setSparks(P, C, n) {
    if (!this.sparks) {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P.length), 3).setUsage(THREE.DynamicDrawUsage));
      g.setAttribute('aC', new THREE.BufferAttribute(new Float32Array(C.length), 4).setUsage(THREE.DynamicDrawUsage)); // rgb + size (negative = glows)
      this.sparks = new THREE.Points(g, new THREE.ShaderMaterial({
        uniforms: { uScale: this.petals.material.uniforms.uScale },
        vertexShader: `attribute vec4 aC; uniform float uScale; varying vec3 vC; varying float vG; varying float vS; // vS: smoke, its strength
          void main(){ vC = aC.rgb; vG = step(aC.a, 0.0); vS = 0.0; float sz = abs(aC.a), top = 40.0; if (aC.a < -99.0) { vS = floor(sz / 100.0) / 100.0; sz = mod(sz, 100.0); top = 150.0; } vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_PointSize = clamp(uScale * sz / max(-mv.z, 0.5), 1.0, top); gl_Position = projectionMatrix * mv; }`,
        fragmentShader: `varying vec3 vC; varying float vG; varying float vS;
          void main(){ vec2 p = gl_PointCoord - 0.5; if (vS > 0.0) { gl_FragColor = vec4(vC, vS * smoothstep(1.0, 0.1, length(p) * 2.0)); } else if (vG > 0.5) { float d = length(p) * 2.0; float k = smoothstep(1.0, 0.0, d); gl_FragColor = vec4(vC * (0.6 + k), k * k); } else { float sh = p.y < -0.16 ? 1.12 : p.x > 0.16 ? 0.72 : 0.92; gl_FragColor = vec4(vC * sh, 1.0); } }`,
        transparent: true, depthWrite: false, blending: THREE.NormalBlending }));
      this.sparks.frustumCulled = false; this.sparks.renderOrder = 8; this.scene.add(this.sparks);
    }
    const g = this.sparks.geometry; g.setDrawRange(0, n); this.sparks.visible = n > 0; if (!n) return;
    g.attributes.position.array.set(P.subarray(0, n * 3)); g.attributes.aC.array.set(C.subarray(0, n * 4));
    g.attributes.position.needsUpdate = true; g.attributes.aC.needsUpdate = true;
  }

  // ---------------- warm light pools on the ground under street lamps (additive, night only) ----------------
  _buildPools() {
    if (this.pools) { this.scene.remove(this.pools); this.pools.geometry.dispose(); }
    this.pools = null;
    const L = ((this.world.meta && this.world.meta.lamps) || []).filter(([x, y, z]) => { const l = this.world.sampleLight(x, y + 1.5, z); return ((l >> 4) & 15) > 4; }); if (!L.length) return;
    const p = [], uv = [], idx = [], col = [];
    L.forEach(([x, y, z, r, red], i) => {
      const yy = y + 0.03; p.push(x - r, yy, z - r, x - r, yy, z + r, x + r, yy, z + r, x + r, yy, z - r); uv.push(-1, -1, -1, 1, 1, 1, 1, -1); idx.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3);
      const c = red ? [1.0, 0.36, 0.2] : [1.0, 0.72, 0.42]; for (let k = 0; k < 4; k++) col.push(...c);
    });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('aCol', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx);
    this.pools = new THREE.Mesh(g, this.poolMat || (this.poolMat = new THREE.ShaderMaterial({
      uniforms: { uNight: this.U.uNight },
      vertexShader: 'attribute vec3 aCol; varying vec2 vUv; varying vec3 vCol; void main(){ vUv = uv; vCol = aCol; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: 'uniform float uNight; varying vec2 vUv; varying vec3 vCol; void main(){ float d = length(vUv); float k = pow(max(0.0, 1.0 - d), 2.2) * 0.42 * uNight; gl_FragColor = vec4(vCol * k, 1.0); }',
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1,
    })));
    this.pools.renderOrder = 2; this.scene.add(this.pools);
  }

  // ---------------- generated shop signs: glowing text drawn on canvas, laid on the voxel plates ----------------
  _buildSigns() {
    if (this.signs) for (const q of this.signs) { this.scene.remove(q.mesh); q.mesh.geometry.dispose(); q.mesh.material.map.dispose(); q.mesh.material.dispose(); }
    this.signs = [];
    const list = (this.world.meta && this.world.meta.signs) || [];
    if (!list.length || typeof document === 'undefined') return;
    const PX = 72;
    for (const sg of list) {
      const cv = document.createElement('canvas'); cv.width = sg.iw * PX; cv.height = sg.ih * PX;
      const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.NoColorSpace; tex.anisotropy = 4;
      const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
      const mesh = new THREE.Mesh(new THREE.PlaneGeometry(sg.iw, sg.ih), mat);
      const [nx, nz] = sg.n, [rx, rz] = sg.r, k = (sg.iw - 1) / 2;
      mesh.position.set(sg.x + 0.5 + rx * k + nx * 0.515, sg.y + 1 - sg.ih / 2, sg.z + 0.5 + rz * k + nz * 0.515);
      mesh.rotation.y = Math.atan2(nx, nz);
      mesh.renderOrder = 3;
      this.scene.add(mesh);
      const q = { sg, mesh, cv, tex };
      this.signs.push(q);
      this._drawSign(q);
    }
    // redraw once the display font is ready (the page loads Noto Sans JP; fall back to any CJK font until then)
    try {
      const txt = list.map((q) => q.t).join('');
      const F = document.fonts, face = ['900 64px "Noto Sans JP"', txt]; if (F && F.load && !F.check(...face)) F.load(...face).then(() => { if (this.signs) for (const q of this.signs) this._drawSign(q); }).catch(() => {});
    } catch { /* fonts API missing */ }
    this._signVis();
  }
  _drawSign(q) {
    const { sg, cv, tex } = q, x = cv.getContext('2d'), PX = cv.width / sg.iw;
    const chars = [...sg.t], cell = cv.height / chars.length, fs = Math.min(cv.width, cell) * 0.86;
    x.clearRect(0, 0, cv.width, cv.height);
    x.font = `900 ${fs}px "Noto Sans JP", "Hiragino Sans", "Yu Gothic", sans-serif`;
    x.textAlign = 'center'; x.textBaseline = 'middle';
    const hot = (h, k) => { const n = parseInt(h.slice(1), 16); const c = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => Math.round(v + (255 - v) * k)); return `rgb(${c})`; };
    chars.forEach((ch, i) => {
      const cy = cell * (i + 0.5);
      x.save(); x.translate(cv.width / 2, cy);
      if (ch === 'ー' || ch === '｜') { x.rotate(Math.PI / 2); ch = 'ー'; } // long vowel mark runs vertically in tategaki
      for (const [blur, col, a] of [[PX * 0.5, sg.col, 0.9], [PX * 0.18, sg.col, 1], [0, hot(sg.col, 0.55), 1]]) { x.shadowColor = sg.col; x.shadowBlur = blur; x.globalAlpha = a; x.fillStyle = col; x.fillText(ch, 0, fs * 0.04); }
      x.restore();
    });
    tex.needsUpdate = true;
  }
  // hide a sign's text once most of its plate has been removed
  _signVis() {
    if (!this.signs) return;
    for (const q of this.signs) {
      const [x0, y0, z0, x1, y1, z1] = q.sg.box; let n = 0, t = 0;
      for (let y = y0; y <= y1; y++) for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) { t++; if (this.world.get(x, y, z)) n++; }
      q.mesh.visible = n >= t * 0.75;
      let on = 0, dead = 0; for (let y = y0 - 2; y <= y1 + 2; y++) for (let z = z0 - 2; z <= z1 + 2; z++) for (let x = x0 - 2; x <= x1 + 2; x++) { const b = this.world.get(x, y, z); if (!b) continue; if (isOff(b)) dead++; else if (BLOCKS[b].em > 0.3) on++; }
      const off = dead > on; if (off !== q.off) { q.off = off; q.mesh.material.color.setScalar(off ? 0.2 : 1); q.mesh.material.opacity = off ? 0.75 : 1; }
    }
  }

  // ---------------- wires ----------------
  _buildWires() {
    if (this.wires) { this.scene.remove(this.wires); this.wires.geometry.dispose(); }
    this.wires = null;
    const meta = this.world.meta; if (!meta || !meta.wires || !meta.wires.length) { this._signVis(); this._buildPools(); return; }
    const att = (x, y, z) => { for (let dy = -1; dy <= 1; dy++) for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) if (this.world.get(Math.floor(x) + dx, Math.floor(y) + dy, Math.floor(z) + dz)) return true; return false; };
    const pts = [];
    for (const [ax, ay, az, bx, by, bz, sag] of meta.wires) {
      if (!att(ax, ay, az) || !att(bx, by, bz)) continue;
      const N = 14;
      for (let i = 0; i < N; i++) for (const t of [i / N, (i + 1) / N]) pts.push(ax + (bx - ax) * t, ay + (by - ay) * t - sag * 4 * t * (1 - t), az + (bz - az) * t);
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
    this.wires = new THREE.LineSegments(g, this.wireMat || (this.wireMat = new THREE.LineBasicMaterial({ color: 0x07070a, transparent: true, opacity: 0.9 })));
    this.scene.add(this.wires);
    this.wiresDirty = false;
    this._signVis(); this._buildPools();
  }

  // ---------------- overlays ----------------
  _buildOverlays() {
    const edges = new THREE.EdgesGeometry(new THREE.BoxGeometry(1, 1, 1));
    this.hover = new THREE.LineSegments(edges, new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.9, depthTest: true }));
    this.hover.visible = false; this.hover.renderOrder = 5; this.scene.add(this.hover);
    this.face = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ color: 0xfcee0a, transparent: true, opacity: 0.22, depthWrite: false, side: THREE.DoubleSide }));
    this.face.visible = false; this.face.renderOrder = 6; this.scene.add(this.face);
    this.ghostBox = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ color: 0x00f0ff, transparent: true, opacity: 0.16, depthWrite: false }));
    this.ghostEdges = new THREE.LineSegments(edges, new THREE.LineBasicMaterial({ color: 0x00f0ff }));
    this.ghostBox.visible = this.ghostEdges.visible = false; this.scene.add(this.ghostBox); this.scene.add(this.ghostEdges);
    this.ghostStamp = null;
  }
  setHover(h, tool) {
    if (!h) { this.hover.visible = this.face.visible = false; return; }
    this.hover.visible = true; this.face.visible = true;
    const s = 1.012;
    this.hover.position.set(h.x + 0.5, h.y + 0.5, h.z + 0.5); this.hover.scale.setScalar(s);
    const col = tool === 'remove' ? 0xff4d6d : tool === 'paint' ? 0xff2bd6 : tool === 'pick' ? 0x00f0ff : 0xfcee0a;
    this.face.material.color.setHex(col);
    this.face.material.opacity = this.subtle ? 0.07 : 0.2;
    this.hover.material.opacity = this.subtle ? 0.55 : 0.9;
    this.hover.material.color.setHex(tool === 'remove' ? 0xff4d6d : 0xffffff);
    this.face.position.set(h.x + 0.5 + h.nx * 0.508, h.y + 0.5 + h.ny * 0.508, h.z + 0.5 + h.nz * 0.508);
    this.face.rotation.set(h.ny ? -Math.PI / 2 * h.ny : 0, h.nx ? Math.PI / 2 * h.nx : h.nz < 0 ? Math.PI : 0, 0);
  }
  setGhost(box, mode) { // box: [x0,y0,z0,x1,y1,z1] inclusive
    if (!box) { this.ghostBox.visible = this.ghostEdges.visible = false; return; }
    const [x0, y0, z0, x1, y1, z1] = box;
    const sx = x1 - x0 + 1, sy = y1 - y0 + 1, sz = z1 - z0 + 1;
    for (const o of [this.ghostBox, this.ghostEdges]) { o.visible = true; o.position.set(x0 + sx / 2, y0 + sy / 2, z0 + sz / 2); o.scale.set(sx + 0.03, sy + 0.03, sz + 0.03); }
    const c = mode === 'clear' ? 0xff4d6d : mode === 'select' ? 0xfcee0a : 0x00f0ff;
    this.ghostBox.material.color.setHex(c); this.ghostEdges.material.color.setHex(c);
  }
  // geometry of one block (for the placement ghost and the pop), cached per id
  blockGeom(id) {
    this._bg = this._bg || new Map();
    if (!this._bg.has(id)) {
      const data = new Uint8Array([id]);
      const w = { W: 1, H: 1, D: 1, blocks: data, light: new Uint16Array(1), get(x, y, z) { return x || y || z ? 0 : id; } };
      const m = meshWorld(w, true);
      this._bg.set(id, m.opaque.ni ? geomFrom(m.opaque) : null);
    }
    return this._bg.get(id);
  }
  setPlaceGhost(id, pos) {
    if (!this.placeGhost) { this.placeGhost = new THREE.Mesh(new THREE.BufferGeometry(), this.matGhost); this.placeGhost.renderOrder = 7; this.scene.add(this.placeGhost); }
    const g = id && pos ? this.blockGeom(id) : null;
    this.placeGhost.visible = !!g;
    if (g) { this.placeGhost.geometry = g; this.placeGhost.position.set(pos[0], pos[1], pos[2]); }
  }
  // a quick outward pop when a block lands (the real voxel is meshed underneath)
  pop(x, y, z, id) {
    if (this.reduced) return;
    const g = this.blockGeom(id); if (!g) return;
    this.pops = this.pops || [];
    let p = this.pops.find((q) => q.t >= 1);
    if (!p) { if (this.pops.length >= 6) p = this.pops[0]; else { const mat = this.entityMat(); mat.uniforms.uEntLit.value.set(1, 0.85, 0.85, 0.85); p = { mesh: new THREE.Mesh(g, mat), t: 1 }; p.mesh.renderOrder = 4; this.scene.add(p.mesh); this.pops.push(p); } }
    p.mesh.geometry = g; p.c = [x + 0.5, y + 0.5, z + 0.5]; p.t = 0; p.mesh.visible = true;
  }
  // a whole piece springs up from its foot
  popStamp(stamp, x, y, z) {
    if (this.reduced) return;
    const w = { W: stamp.w, H: stamp.h, D: stamp.d, blocks: stamp.data, light: new Uint16Array(stamp.data.length), get(a, b, c) { return a < 0 || b < 0 || c < 0 || a >= this.W || b >= this.H || c >= this.D ? 0 : this.blocks[a + this.W * (c + this.D * b)]; } };
    const m = meshWorld(w, true); if (!m.opaque.ni) return;
    if (!this.stampPop) { const mat = this.entityMat(); this.stampPop = { mesh: new THREE.Mesh(new THREE.BufferGeometry(), mat), t: 1 }; this.stampPop.mesh.renderOrder = 4; this.scene.add(this.stampPop.mesh); }
    const p = this.stampPop; p.mesh.geometry.dispose(); p.mesh.geometry = geomFrom(m.opaque); p.at = [x, y, z, stamp.w, stamp.d]; p.t = 0;
    p.mesh.material.uniforms.uEntLit.value.set(...this.litAt(x + stamp.w / 2, y + stamp.h + 0.5, z + stamp.d / 2));
  }
  _stepPops(dt) {
    const sp = this.stampPop;
    if (sp) {
      if (sp.t >= 1) sp.mesh.visible = false;
      else { sp.t = Math.min(1, sp.t + dt / 0.42); const e = Math.sin(sp.t * Math.PI * 2.2) * Math.exp(-sp.t * 3.2) * 0.3; const sy = 1.012 + e, sx = 1.012 + 0.05 * (1 - sp.t) - e * 0.4; const [x, y, z, w, d] = sp.at; sp.mesh.visible = true; sp.mesh.scale.set(sx, sy, sx); sp.mesh.position.set(x + w / 2 * (1 - sx), y, z + d / 2 * (1 - sx)); }
    }
    if (!this.pops) return;
    for (const p of this.pops) {
      if (p.t >= 1) { p.mesh.visible = false; continue; }
      p.t = Math.min(1, p.t + dt / 0.2);
      const s = 1.01 + 0.3 * Math.sin(p.t * Math.PI) * (1 - p.t * 0.5);
      p.mesh.scale.setScalar(s); p.mesh.position.set(p.c[0] - 0.5 * s, p.c[1] - 0.5 * s, p.c[2] - 0.5 * s);
    }
  }
  setStampGhost(stamp, pos) {
    if (this.ghostStampSrc !== stamp) {
      if (this.ghostStamp) { this.scene.remove(this.ghostStamp); this.ghostStamp.geometry.dispose(); this.ghostStamp = null; }
      this.ghostStampSrc = stamp;
      if (stamp) {
        const w = { W: stamp.w, H: stamp.h, D: stamp.d, blocks: stamp.data, light: new Uint16Array(stamp.data.length), get(x, y, z) { return x < 0 || y < 0 || z < 0 || x >= this.W || y >= this.H || z >= this.D ? 0 : this.blocks[x + this.W * (z + this.D * y)]; } };
        const m = meshWorld(w, true);
        if (m.opaque.ni) { this.ghostStamp = new THREE.Mesh(geomFrom(m.opaque), this.matGhost); this.ghostStamp.renderOrder = 7; this.scene.add(this.ghostStamp); }
      }
    }
    if (this.ghostStamp) { this.ghostStamp.visible = !!pos; if (pos) this.ghostStamp.position.set(pos[0], pos[1], pos[2]); }
  }

  // ---------------- particles: petals and rain ----------------
  _buildParticles() {
    const MAXP = 700;
    this.petalPos = new Float32Array(MAXP * 3);
    const pg = new THREE.BufferGeometry();
    pg.setAttribute('position', new THREE.BufferAttribute(this.petalPos, 3).setUsage(THREE.DynamicDrawUsage));
    const seeds = new Float32Array(MAXP); for (let i = 0; i < MAXP; i++) seeds[i] = Math.random();
    pg.setAttribute('aSeed', new THREE.BufferAttribute(seeds, 1));
    pg.setDrawRange(0, 0);
    this.petals = new THREE.Points(pg, new THREE.ShaderMaterial({
      uniforms: { uTime: this.U.uTime, uScale: { value: 400 }, uSkyAmb: this.U.uSkyAmb, uFogCol: this.U.uFogCol, uFogDensity: this.U.uFogDensity, uExposure: this.U.uExposure, uNight: this.U.uNight },
      vertexShader: `attribute float aSeed; uniform float uTime; uniform float uScale; varying float vSeed; varying float vDist;
        void main(){ vSeed = aSeed; vec4 mv = modelViewMatrix * vec4(position, 1.0); vDist = -mv.z; gl_PointSize = clamp(uScale * 0.14 / max(vDist, 0.5), 1.5, 14.0); gl_Position = projectionMatrix * mv; }`,
      fragmentShader: `uniform float uTime; uniform vec3 uSkyAmb; uniform vec3 uFogCol; uniform float uFogDensity; uniform float uExposure; uniform float uNight; varying float vSeed; varying float vDist;
        ${COMMON}
        void main(){ vec2 p = gl_PointCoord - 0.5; float a = uTime * (1.0 + vSeed * 2.0) + vSeed * 20.0; float c = cos(a), s = sin(a);
          p = mat2(c, -s, s, c) * p; p.y *= 1.0 / (0.35 + 0.65 * abs(sin(a * 0.7)));
          if (dot(p * vec2(1.0, 1.6), p) > 0.2) discard;
          vec3 col = vec3(1.0, 0.62, 0.75) * (uSkyAmb * 2.2 + vec3(0.35, 0.22, 0.25) * uNight);
          float fd = vDist * uFogDensity; col = mix(col, uFogCol, 1.0 - exp(-fd * fd));
          gl_FragColor = vec4(pow(aces(col * uExposure), vec3(1.0 / 2.2)), 1.0); }`,
    }));
    this.petals.frustumCulled = false; this.scene.add(this.petals);
    // rain: thin slips of light wrapped in a box around the camera, animated entirely on the GPU
    const RN = 2200;
    const rp = new Float32Array(RN * 12), re = new Float32Array(RN * 8), ri = [];
    for (let i = 0; i < RN; i++) { const x = Math.random() * 56, y = Math.random() * 40, z = Math.random() * 56, v = i * 4; for (let k = 0; k < 4; k++) { rp.set([x, y, z], (v + k) * 3); re.set([k & 1, k >> 1], (v + k) * 2); } ri.push(v, v + 1, v + 2, v + 2, v + 1, v + 3); }
    const rg = new THREE.BufferGeometry(); rg.setAttribute('position', new THREE.BufferAttribute(rp, 3)); rg.setAttribute('aEnd', new THREE.BufferAttribute(re, 2)); rg.setIndex(ri);
    this.rain = new THREE.Mesh(rg, new THREE.ShaderMaterial({
      uniforms: { uTime: this.U.uTime, uCam: { value: new THREE.Vector3() }, uFogCol: this.U.uFogCol, uSkyAmb: this.U.uSkyAmb, uNight: this.U.uNight }, side: THREE.DoubleSide,
      vertexShader: `attribute vec2 aEnd; uniform float uTime; uniform vec3 uCam; varying float vA; varying float vS;
        void main(){ vec3 box = vec3(30.0, 24.0, 30.0); vec3 p = position; float s = fract(position.x * 7.31); p.y -= uTime * (40.0 + s * 12.0); p.x -= uTime * 4.0;
          p = mod(p - uCam + box * 0.5, box) - box * 0.5 + uCam; vec4 a = viewMatrix * vec4(p, 1.0), b = viewMatrix * vec4(p + vec3(0.17, 1.9 + s, 0.0), 1.0); vec2 d = normalize(b.xy - a.xy + 0.00001);
          vec4 q = mix(a, b, aEnd.x); q.xy += vec2(-d.y, d.x) * (aEnd.y - 0.5) * max(0.016, -a.z * 0.0011); vS = aEnd.y; vA = (1.0 - aEnd.x) * smoothstep(1.5, 5.0, -a.z) * smoothstep(26.0, 13.0, -a.z) * step(3.9, p.y);
          gl_Position = projectionMatrix * q; }`,
      fragmentShader: `uniform vec3 uFogCol; uniform vec3 uSkyAmb; uniform float uNight; varying float vA; varying float vS; void main(){ gl_FragColor = vec4(mix(vec3(0.62, 0.67, 0.78), uFogCol, 0.25) + uSkyAmb + vec3(0.12, 0.07, 0.02) * uNight, 0.5 * vA * (1.0 - abs(vS - 0.5) * 1.2)); }`,
      transparent: true, depthWrite: false,
    }));
    this.rain.frustumCulled = false; this.rain.visible = false; this.scene.add(this.rain);
  }
  _makeSnow() {
    const N = 2600, p = new Float32Array(N * 3); for (let i = 0; i < N * 3; i++) p[i] = Math.random() * (i % 3 === 1 ? 34 : 56);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3));
    this.snow = new THREE.Points(g, new THREE.ShaderMaterial({
      uniforms: { uTime: this.U.uTime, uCam: this.rain.material.uniforms.uCam, uSkyAmb: this.U.uSkyAmb, uScale: this.petals.material.uniforms.uScale },
      vertexShader: `uniform float uTime; uniform vec3 uCam; uniform float uScale; varying float vA;
        void main(){ vec3 box = vec3(27.0, 21.0, 27.0); vec3 p = position; float s = fract(position.x * 7.31); p.y -= uTime * (2.6 + s * 2.0); p.x += sin(uTime * 0.7 + position.z) * 1.4 - uTime * 0.8; p.z += cos(uTime * 0.5 + position.x) * 1.2;
          p = mod(p - uCam + box * 0.5, box) - box * 0.5 + uCam; vec4 mv = viewMatrix * vec4(p, 1.0); vA = smoothstep(17.0, 11.0, length(p - uCam)) * smoothstep(1.0, 5.0, -mv.z);
          gl_PointSize = clamp(uScale * (0.1 + 0.16 * s * s) / max(-mv.z, 0.5), 1.0, 22.0); gl_Position = projectionMatrix * mv; }`,
      fragmentShader: `uniform vec3 uSkyAmb; varying float vA; void main(){ float d = length(gl_PointCoord - 0.5) * 2.0; gl_FragColor = vec4(vec3(0.72, 0.77, 0.88) + uSkyAmb * 0.6, smoothstep(1.0, 0.35, d) * 0.9 * vA); }`,
      transparent: true, depthWrite: false }));
    this.snow.frustumCulled = false; this.snow.renderOrder = 7; this.scene.add(this.snow);
  }
  setSnow(k) { if (k > 0.02 && !this.snow) this._makeSnow(); if (this.snow) { this.snow.visible = k > 0.02; this.snow.geometry.setDrawRange(0, Math.floor(2600 * Math.min(1, k) * (this.Q.post ? 1 : 0.5))); } }
  setPetals(arr, n) { this.petalPos.set(arr.subarray(0, n * 3)); const g = this.petals.geometry; g.attributes.position.needsUpdate = true; g.setDrawRange(0, n); }
  setRain(on, amount = 1) { this.rain.visible = on; this.rain.geometry.setDrawRange(0, Math.floor(this.Q.rain * amount) * 6); }

  // ---------------- quality + post ----------------
  // Low and Balanced take the short way through the paint of the blocks, High the long one. The clouds are short on Low only
  _cheap() {
    const q = this.qualityName, all = new Set(); this.scene.traverse((o) => { if (o.material) all.add(o.material); }); for (const m of [this.matOpaque, this.matTrans, this.matGhost, this.sky.material]) all.add(m); this.actors.low = q === 'low';
    for (const m of all) if (m.isShaderMaterial && m.uniforms.tNoise) { const want = q === 'high' ? 'HIGH' : q === 'low' || m !== this.sky.material ? 'LOW' : '', D = m.defines || {}, has = D.LOW ? 'LOW' : D.HIGH ? 'HIGH' : ''; if (has !== want) { m.defines = { ...D }; delete m.defines.LOW; delete m.defines.HIGH; if (want) m.defines[want] = 1; m.needsUpdate = true; } }
  }
  setQuality(name, force = false) {
    if (!QUALITY[name]) name = 'balanced';
    if (name === this.qualityName && !force) return;
    if (this.crowns && name !== this.qualityName) { this.crowns.sig = null; this.crowns.dirty = true; } this.qualityName = name; this.Q = QUALITY[name]; this._cheap();
    this._disposePost();
    if (this.Q.post) { if (this.spare) { this.post = this.spare; this.spare = null; } else this._makePost(); }
    this.resize(this.size[0], this.size[1], true);
  }
  resize(w, h, force = false) {
    // a stage that is not laid out yet (0x0 on mount) draws nothing: zero-size render targets only spam GL warnings
    if (!force || w > 1 || h > 1) this.laidOut = w >= 2 && h >= 2;
    w = Math.max(1, Math.floor(w)); h = Math.max(1, Math.floor(h));
    if (!force && w === this.size[0] && h === this.size[1] && this._pr) return;
    this.size = [w, h];
    const dpr = typeof window !== 'undefined' ? Math.min(2, window.devicePixelRatio || 1) : 1;
    const pr = Math.min(dpr, Math.sqrt((this.Q.pixels * (this.pixelScale || 1)) / (w * h)));
    this._pr = pr;
    this.gl.setPixelRatio(pr); this.gl.setSize(w, h, false);
    this.camera.aspect = w / h; this.camera.updateProjectionMatrix();
    this.petals.material.uniforms.uScale.value = h * pr;
    if (this.post) this._sizePost(Math.max(1, Math.floor(w * pr)), Math.max(1, Math.floor(h * pr)));
  }
  _makePost() {
    const tri = new THREE.BufferGeometry();
    tri.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
    tri.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 2, 0, 0, 2], 2));
    const mat = (frag, uniforms) => new THREE.ShaderMaterial({ vertexShader: POST_VERT, fragmentShader: frag, uniforms, depthTest: false, depthWrite: false });
    const P = {
      cam: new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), quad: new THREE.Mesh(tri), scene: new THREE.Scene(),
      bright: mat(BRIGHT_FRAG, { tSrc: { value: null }, uTexel: { value: new THREE.Vector2() }, uThreshold: { value: 0.72 } }),
      down: mat(DOWN_FRAG, { tSrc: { value: null }, uTexel: { value: new THREE.Vector2() } }),
      up: mat(UP_FRAG, { tSrc: { value: null }, tAdd: { value: null }, uTexel: { value: new THREE.Vector2() } }),
      shaft: mat(SHAFT_FRAG, { tWide: { value: null }, uShaft: { value: new THREE.Vector4() }, uShaftCol: { value: new THREE.Vector3(1, 0.8, 0.6) }, uAspect: { value: 1 } }),
      comp: mat(COMP_FRAG, { tScene: { value: null }, tBloom: { value: null }, tBlur: { value: null }, tWide: { value: null }, uGrain: { value: 0.03 }, uFrame: { value: 0 }, tShaft: { value: null }, uBloom: { value: 0.8 }, uTilt: { value: 0 }, uFocus: { value: 0.5 }, uVignette: { value: 0.35 }, uTexel: { value: new THREE.Vector2() } }),
      rts: [],
    };
    P.quad.frustumCulled = false; P.scene.add(P.quad);
    this.post = P;
  }
  _sizePost(w, h) {
    const P = this.post;
    for (const r of P.rts) r.dispose();
    const opt = { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false, generateMipmaps: false };
    P.scene_rt = new THREE.WebGLRenderTarget(w, h, { ...opt, depthBuffer: true, samples: this.Q.msaa });
    P.half = new THREE.WebGLRenderTarget(Math.max(1, w >> 1), Math.max(1, h >> 1), opt);
    P.blur = new THREE.WebGLRenderTarget(Math.max(1, w >> 1), Math.max(1, h >> 1), opt);
    P.d = [2, 3, 4, 5].map((s) => new THREE.WebGLRenderTarget(Math.max(1, w >> s), Math.max(1, h >> s), opt));
    P.sh = new THREE.WebGLRenderTarget(Math.max(1, w >> 3), Math.max(1, h >> 3), opt);
    P.u = [2, 3, 4].map((s) => new THREE.WebGLRenderTarget(Math.max(1, w >> s), Math.max(1, h >> s), opt));
    const rk = this.qualityName === 'high' ? 2 : 3; P.refl = new THREE.WebGLRenderTarget(Math.max(1, Math.floor(w / rk)), Math.max(1, Math.floor(h / rk)), { ...opt, depthBuffer: true });
    P.rts = [P.scene_rt, P.half, P.blur, P.refl, P.sh, ...P.d, ...P.u];
    P.w = w; P.h = h;
  }
  // what the first picture would otherwise have to make in one go, one piece at a time, each made just once: first the people and the sky's sheet
  // (then warm() has nearly every shader to hand to the driver while the street is cut into blocks) ...
  *folk(people, cat) {
    if (cat && !this.actors.map.has('cat')) { this.actors._make('cat'); yield; }
    for (const p of people) if (!this.actors.map.has(p.id)) { this.actors._make(p.id, p.look); yield; }
    this._skyMake(2, 2); this._cheap();
  }
  // ... and when the street stands, the trees, the lamps, the shrine and the shop, as render() would
  *grown() {
    for (const o of [this.crowns, this.lamps, this.shrine, this.store]) if (o) { o.step(performance.now()); yield; }
    if (this.crowns) this._crown = this.crowns.mesh; this._cheap();
  }
  // every shader of the first picture, read by the driver before it is drawn
  warm(gone) {
    const P = this.post, J = [[this.scene, this.camera, P ? P.scene_rt : null]];
    const sun = new THREE.Scene(); sun.add(new THREE.Mesh(this.sky.geometry, this.matDepth)); J.push([sun, this.sunCam, null]); // the street as the sun sees it
    if (P) for (const m of [P.bright, P.down, P.up, P.shaft, P.comp]) { const s = new THREE.Scene(); s.add(new THREE.Mesh(P.quad.geometry, m)); J.push([s, P.cam, m === P.comp ? null : P.half]); }
    return warm(this.gl, J, gone);
  }
  // another quality's shaders, read by the driver while this one goes on drawing. Then the change itself costs no pause
  prepare(name, gone) {
    const was = this.qualityName, Q = QUALITY[name]; if (!Q || !Q.post || this.post) return Promise.resolve(true);
    this._makePost(); const P = this.post; this.post = null; this.spare = P; const rt = new THREE.WebGLRenderTarget(4, 4, { samples: Q.msaa });
    this.qualityName = name; this._cheap(); const J = [[this.scene, this.camera, rt]], sky = new THREE.Scene(), par = this.sky.parent; sky.add(this.sky); J.push([sky, this.camera, rt]);
    for (const m of [P.bright, P.down, P.up, P.shaft, P.comp]) { const c = new THREE.Scene(); c.add(new THREE.Mesh(P.quad.geometry, m)); J.push([c, P.cam, m === P.comp ? null : rt]); }
    const done = warm(this.gl, J, gone); par.add(this.sky); this.qualityName = was; this._cheap();
    return done.then((ok) => { rt.dispose(); return ok; });
  }
  _disposePost() {
    if (!this.post) return;
    for (const r of this.post.rts) r.dispose();
    for (const k of ['bright', 'down', 'up', 'comp']) this.post[k].dispose();
    this.post.quad.geometry.dispose();
    this.post = null;
  }
  _pass(mat, target) { const P = this.post; P.quad.material = mat; this.gl.setRenderTarget(target); this.gl.render(P.scene, P.cam); }

  // can any still water be seen from here? If not, the mirror is not painted at all. A few dozen lines of sight
  // through the blocks, looked at again five times a second; what was seen stays seen for a second
  _waterSeen(cam) {
    const now = performance.now(), w = this.world, B = w.blocks, W = w.W, D = w.D;
    if (!this.pools2 || (this.waterOld && now - this.waterT > 400)) {
      this.waterOld = false; this.waterT = now; this.pools2 = []; let n = 0, edge = null;
      for (let i = 0; i < w.N; i++) if (B[i] === ID.water && B[i + w.WD] !== ID.water) { const y = (i / w.WD) | 0, q = i - y * w.WD, z = (q / W) | 0, x = q - z * W; if (x === 0 && z % 3 === 0) (edge = edge || []).push([y, z]); if (n++ % 7 === 0) this.pools2.push(x + 0.5, y + 0.95, z + 0.5); }
      if (edge && this.skirt) for (const [y, z] of edge) for (let k = 4; k < 80; k += 8) this.pools2.push(-k, y + 0.95, z + 0.5, W + k, y + 0.95, z + 0.5); // the canal runs on past the edge of the block
      this.waterAsk = 0;
    }
    if (now - (this.waterAsk || 0) < 200) return now - (this.waterYes || -9999) < 1000; this.waterAsk = now;
    const P = this.pools2, e = cam.position, v = this._wp, m = this._wm.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse);
    for (let i = 0; i < P.length; i += 3) {
      v.set(P[i], P[i + 1], P[i + 2]); const dx = v.x - e.x, dy = v.y - e.y, dz = v.z - e.z, L = Math.hypot(dx, dy, dz); v.applyMatrix4(m); if (L > 170 || Math.abs(v.x) > 1.1 || Math.abs(v.y) > 1.1 || v.z > 1) continue;
      let open = true; for (let t = 0.5; t < L - 0.8; t += 0.7) { const x = Math.floor(e.x + dx * t / L), y = Math.floor(e.y + dy * t / L), z = Math.floor(e.z + dz * t / L); if (x >= 0 && z >= 0 && y >= 0 && x < W && z < D && y < w.H && OPAQUE[B[x + z * W + y * w.WD]]) { open = false; break; } }
      if (open) { this.waterYes = now; return true; }
    }
    return now - (this.waterYes || -9999) < 1000;
  }
  // planar reflection of the scene in the water plane (oblique near-plane clip, as in three's Reflector)
  _renderReflection(cam) {
    const P = this.post, wet = this.U.uWet.value > 0.2 && this.U.uSnow.value < 0.5, wy = wet ? 4.005 : this.waterY; // after rain the street itself is the mirror
    this.U.uReflOn.value = 0;
    if (!P || !P.refl || wy === null || cam.position.y < wy + 0.05 || (!wet && !this._waterSeen(cam))) return;
    // ripples hide it if the mirror is one picture old: every second one is enough, unless the view has jumped
    const at = this._mirAt || (this._mirAt = new THREE.Vector3(1e9, 0, 0)), q0 = this._mirQ || (this._mirQ = new THREE.Quaternion());
    if (this.qualityName !== 'high' && this._mirOf === P.refl && this._mirWet === wet && !this._mirOld && at.distanceTo(cam.position) < 0.6 && Math.abs(q0.dot(cam.quaternion)) > 0.9998) { this._mirOld = true; this.U.uReflOn.value = wet ? 2 : 1; return; }
    this._mirOld = false; this._mirWet = wet; this._mirOf = P.refl; at.copy(cam.position); q0.copy(cam.quaternion);
    this.U.tRefl.value = null; // (never read the picture while it is being painted)
    const N = new THREE.Vector3(0, 1, 0), M = new THREE.Vector3(cam.position.x, wy, cam.position.z);
    const rot = new THREE.Matrix4().extractRotation(cam.matrixWorld);
    const view = M.clone().sub(cam.position).reflect(N).negate().add(M);
    const look = new THREE.Vector3(0, 0, -1).applyMatrix4(rot).add(cam.position);
    const target = M.clone().sub(look).reflect(N).negate().add(M);
    const rc = this.reflCam;
    rc.position.copy(view); rc.up.set(0, 1, 0).applyMatrix4(rot).reflect(N); rc.lookAt(target);
    rc.near = cam.near; rc.far = cam.far; rc.fov = cam.fov; rc.aspect = cam.aspect;
    rc.updateMatrixWorld(); rc.projectionMatrix.copy(cam.projectionMatrix);
    const plane = new THREE.Plane().setFromNormalAndCoplanarPoint(N, M); plane.applyMatrix4(rc.matrixWorldInverse);
    const cp = new THREE.Vector4(plane.normal.x, plane.normal.y, plane.normal.z, plane.constant);
    const pm = rc.projectionMatrix.elements, q = new THREE.Vector4((Math.sign(cp.x) + pm[8]) / pm[0], (Math.sign(cp.y) + pm[9]) / pm[5], -1, (1 + pm[10]) / pm[14]);
    cp.multiplyScalar(2 / cp.dot(q));
    pm[2] = cp.x; pm[6] = cp.y; pm[10] = cp.z + 1 - 0.003; pm[14] = cp.w;
    rc.projectionMatrixInverse.copy(rc.projectionMatrix).invert();
    // hide what should not reflect: water itself, overlays, rain
    const hidden = [];
    for (const c of this.chunks) if (c && c.tr && c.tr.visible) { c.tr.visible = false; hidden.push(c.tr); }
    for (const o of [this.hover, this.face, this.ghostBox, this.ghostEdges, this.rain, this.snow, this.spot, this.shadows, this.stampPop && this.stampPop.mesh, this.ghostStamp, this.placeGhost, this.pools, ...(this.skirt || []).filter((m) => m.material === this.matTrans)]) if (o && o.visible) { o.visible = false; hidden.push(o); }
    if (this.crowns && this.crowns.hull && this.crowns.hull.visible) { this.crowns.hull.visible = false; hidden.push(this.crowns.hull); }
    for (const p of this.actors.map.values()) for (const m of [p.ink, p.shade]) if (m.visible) { m.visible = false; hidden.push(m); } // no lines and no shadows in the mirror
    this.sky.position.copy(rc.position);
    this.gl.setRenderTarget(P.refl); this.gl.render(this.scene, rc);
    for (const o of hidden) o.visible = true;
    this.sky.position.copy(cam.position);
    this.U.tRefl.value = P.refl.texture; this.U.uReflOn.value = wet ? 2 : 1;
  }

  render(opts = {}) {
    if (this.lost || !this.world || !this.laidOut) return;
    const cam = this.camera;
    if (this.crowns && this.crowns.mesh !== this._crown) { this._crown = this.crowns.mesh; this._cheap(); } // drawn since the last picture
    this.gl.info.autoReset = false; this.gl.info.reset();
    this.sky.position.copy(cam.position);
    this.rain.material.uniforms.uCam.value.copy(cam.position);
    this.U.uFogDensity.value = (opts.fog ?? 0.0032) * this.Q.fog;
    const gl = this.gl;
    this._nearFirst(cam.position);
    this._sunMap();
    const now = performance.now(); this._stepPops(Math.min(0.05, (now - (this._lastR || now)) / 1000)); this._lastR = now;
    if (!this.post) { this.U.uReflOn.value = 0; this._skySheet(cam, now); gl.setRenderTarget(null); gl.render(this.scene, cam); }
    else {
      const P = this.post, card = this.qualityName !== 'high'; this.sky.visible = true; if (this.skyCard) this.skyCard.visible = false;
      cam.updateMatrixWorld();
      this._renderReflection(cam); if (card) this._skySheet(cam, now);
      this.U.uScreen.value.set(P.w, P.h);
      gl.setRenderTarget(P.scene_rt); gl.render(this.scene, cam);
      const tx = (rt) => P.bright.uniforms.uTexel.value.set(1 / rt.width, 1 / rt.height);
      P.bright.uniforms.tSrc.value = P.scene_rt.texture; tx(P.scene_rt); this._pass(P.bright, P.half);
      let src = P.half;
      for (const d of P.d) { P.down.uniforms.tSrc.value = src.texture; P.down.uniforms.uTexel.value.set(1 / src.width, 1 / src.height); this._pass(P.down, d); src = d; }
      // upsample and accumulate: d3 -> u2 (+d2), u2 -> u1 (+d1), u1 -> u0 (+d0)
      let cur = P.d[3];
      for (let k = 2; k >= 0; k--) { P.up.uniforms.tSrc.value = cur.texture; P.up.uniforms.tAdd.value = P.d[k].texture; P.up.uniforms.uTexel.value.set(1 / cur.width, 1 / cur.height); this._pass(P.up, P.u[k]); cur = P.u[k]; }
      const tilt = opts.tilt || 0;
      if (tilt > 0) { P.down.uniforms.tSrc.value = P.scene_rt.texture; P.down.uniforms.uTexel.value.set(1 / P.w, 1 / P.h); this._pass(P.down, P.blur); }
      const C = P.comp.uniforms, S = P.shaft.uniforms;
      C.tScene.value = P.scene_rt.texture; C.tBloom.value = P.u[0].texture; C.tBlur.value = P.blur.texture;
      C.uBloom.value = this.Q.bloom * (opts.bloom ?? 0.75); C.uTilt.value = tilt; C.uFocus.value = opts.focus ?? 0.5; C.uVignette.value = opts.vignette ?? 0.3;
      C.uTexel.value.set(1 / (P.w >> 1), 1 / (P.h >> 1)); C.tWide.value = P.u[2].texture; S.tWide.value = P.u[2].texture; S.uAspect.value = P.w / P.h; C.tShaft.value = P.sh.texture; C.uFrame.value = this.reduced ? 0 : Math.floor(now / 1000 * 12) % 97;
      const sd = this.skyU.uSunDir.value, fw = this._fw || (this._fw = new THREE.Vector3()), sp = this._sp || (this._sp = new THREE.Vector3()); cam.getWorldDirection(fw); const ahead = fw.dot(sd); sp.copy(sd).multiplyScalar(1000).add(cam.position).project(cam);
      S.uShaft.value.set(sp.x * 0.5 + 0.5, sp.y * 0.5 + 0.5, Math.max(0, Math.min(1, (ahead - 0.35) * 3)) * this.skyU.uSunVis.value * (1 - this.U.uNight.value * 0.8), 0); const sc = this.U.uSunCol.value, sm = Math.max(sc.x, sc.y, sc.z, 0.01); S.uShaftCol.value.set(sc.x / sm, sc.y / sm, sc.z / sm);
      this._pass(P.shaft, P.sh); this._pass(P.comp, null);
    }
    const info = gl.info.render;
    this.stats.draws = info.calls; this.stats.tris = info.triangles;
  }
  // a print at a fixed size, whatever the window is
  print(w, h, opts) {
    const keep = this.size, pr = this._pr, cam = this.camera;
    this.gl.setPixelRatio(1); this.gl.setSize(w, h, false); cam.aspect = w / h; cam.zoom = opts.zoom || 1; cam.updateProjectionMatrix();
    this.petals.material.uniforms.uScale.value = h; if (this.post) this._sizePost(w, h);
    this.laidOut = true; this.render(opts);
    const c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').drawImage(this.canvas, 0, 0);
    this._pr = pr; cam.zoom = 1; this.resize(keep[0], keep[1], true);
    this.render(opts);
    return c;
  }
  screenshot(opts) { this.render(opts); return this.canvas.toDataURL('image/png'); }
  dispose() {
    this.canvas.removeEventListener('webglcontextlost', this._onLost);
    this.canvas.removeEventListener('webglcontextrestored', this._onRestored);
    for (const c of this.chunks) this._dropChunk(c);
    if (this.skirt) for (const m of this.skirt) m.geometry.dispose();
    if (this.ents) for (const o of this.ents) o.traverse((m) => { if (m.isMesh) { m.geometry.dispose(); m.material.dispose(); } });
    if (this.wires) this.wires.geometry.dispose();
    if (this.pools) this.pools.geometry.dispose();
    this.clearPeople();
    if (this.signs) for (const q of this.signs) { q.mesh.geometry.dispose(); q.mesh.material.map.dispose(); }
    if (this.ghostStamp) this.ghostStamp.geometry.dispose();
    if (this._bg) for (const g of this._bg.values()) if (g) g.dispose();
    if (this.placeGhost) this.placeGhost.geometry = new THREE.BufferGeometry();
    if (this.pops) for (const p of this.pops) p.mesh.geometry = new THREE.BufferGeometry();
    this.scene.traverse((o) => { if (o.geometry) o.geometry.dispose(); if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => m.dispose()); });
    if (this.sunRT) this.sunRT.dispose(); if (this.skyRT) this.skyRT.dispose(); if (this.skyCard) { this.skyCard.geometry.dispose(); this.skyCard.material.dispose(); } this.U.tLeaf.value.dispose(); this.U.tNoise.value.dispose(); this.matDepth.dispose(); this.matOpaque.dispose(); this.matTrans.dispose(); this.matGhost.dispose();
    this._disposePost();
    this.gl.dispose();
    try { this.gl.forceContextLoss(); } catch { /* already gone */ }
  }
}
import { installObjects } from './objects.js';
installObjects(Renderer); // crowns, train, signs and lamps drawn by their own files
