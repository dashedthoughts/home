// The place: how the street itself is drawn. Installed over the renderer (engine.js) so the people's side of that file stays untouched.
// Owns: block materials, the sun's shadow map, sky, post (shafts of light, bloom, grade, grain), cables, weather.
import * as THREE from 'three';
import { warm } from '../../warm.js';
import { POST_VERT, BRIGHT_FRAG, DOWN_FRAG, UP_FRAG, SKY_VERT } from './shaders.js';
import { PLACE_VERT, PLACE_FRAG, DEPTH_FRAG, PLACE_SKY_FRAG, PLACE_COMP_FRAG, SHAFT_FRAG, SHAFT_BLUR_FRAG } from './place-glsl.js';

// one small sheet of noise for every surface: r, g two cloudy fields, b cells (chips, clumps), a fine tooth. It tiles.
function noiseSheet(S = 256) {
  const data = new Uint8Array(S * S * 4);
  let seed = 1234567; const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  const lattice = (n) => { const a = new Float32Array(n * n); for (let i = 0; i < a.length; i++) a[i] = rnd(); return a; };
  const fbm = (base, oct) => {
    const out = new Float32Array(S * S); let amp = 1, tot = 0;
    for (let o = 0; o < oct; o++) {
      const n = base << o, L = lattice(n);
      for (let y = 0; y < S; y++) { const fy = y / S * n, y0 = Math.floor(fy), ty = fy - y0, sy = ty * ty * (3 - 2 * ty), ya = (y0 % n) * n, yb = ((y0 + 1) % n) * n;
        for (let x = 0; x < S; x++) { const fx = x / S * n, x0 = Math.floor(fx), tx = fx - x0, sx = tx * tx * (3 - 2 * tx), xa = x0 % n, xb = (x0 + 1) % n;
          out[y * S + x] += amp * ((L[ya + xa] * (1 - sx) + L[ya + xb] * sx) * (1 - sy) + (L[yb + xa] * (1 - sx) + L[yb + xb] * sx) * sy); } }
      tot += amp; amp *= 0.5;
    }
    let lo = 1e9, hi = -1e9; for (let i = 0; i < out.length; i++) { out[i] /= tot; lo = Math.min(lo, out[i]); hi = Math.max(hi, out[i]); }
    for (let i = 0; i < out.length; i++) out[i] = (out[i] - lo) / (hi - lo);
    return out;
  };
  const cells = (n) => { // distance to the nearest of n*n scattered points, wrapped
    const px = lattice(n), py = lattice(n), out = new Float32Array(S * S);
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
      const fx = x / S * n, fy = y / S * n, cx = Math.floor(fx), cy = Math.floor(fy); let best = 9;
      for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const gx = cx + i, gy = cy + j, k = ((gy + n) % n) * n + ((gx + n) % n); const dx = gx + px[k] - fx, dy = gy + py[k] - fy; best = Math.min(best, dx * dx + dy * dy); }
      out[y * S + x] = Math.min(1, Math.sqrt(best));
    }
    return out;
  };
  const r = fbm(4, 5), g = fbm(5, 5), b0 = cells(10), b1 = fbm(8, 3), a = fbm(32, 3);
  for (let i = 0; i < S * S; i++) { data[i * 4] = r[i] * 255; data[i * 4 + 1] = g[i] * 255; data[i * 4 + 2] = (b0[i] * 0.6 + b1[i] * 0.4) * 255; data[i * 4 + 3] = a[i] * 255; }
  const t = new THREE.DataTexture(data, S, S, THREE.RGBAFormat);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.colorSpace = THREE.NoColorSpace; t.needsUpdate = true;
  return t;
}

const SHADOW_SIZE = { low: 1024, balanced: 2048, high: 2048 };

export function installPlace(Renderer) {
  const R = Renderer.prototype;
  const base = { setEnv: R.setEnv, remesh: R.remesh, setWorld: R.setWorld, makePost: R._makePost, sizePost: R._sizePost, disposePost: R._disposePost, setQuality: R.setQuality, dispose: R.dispose };

  // called from the constructor once the shared uniforms exist: swap in the painted materials and the sky
  R._buildSky = function () {
    const U = this.U;
    if (typeof location !== 'undefined' && /glcheck/.test(location.search)) this.gl.debug.checkShaderErrors = true;
    this.noise = noiseSheet();
    Object.assign(U, {
      tN: { value: this.noise }, tSh: { value: null }, uShM: { value: new THREE.Matrix4() }, uShTexel: { value: new THREE.Vector2(1 / 2048, 1 / 2048) }, uShOn: { value: 0 },
      uSway: { value: this.reduced ? 0 : 1 }, uGradeFwd: { value: 0 }, uFogSun: { value: new THREE.Vector3() }, uSunTrue: { value: new THREE.Vector3(0, 1, 0) },
    });
    this.matOpaque.dispose(); this.matGhost.dispose();
    this.matOpaque = new THREE.ShaderMaterial({ vertexShader: PLACE_VERT, fragmentShader: PLACE_FRAG, uniforms: U });
    this.entityMat = () => new THREE.ShaderMaterial({ vertexShader: PLACE_VERT, fragmentShader: PLACE_FRAG, defines: { ENTITY: 1 }, uniforms: { ...U, uEntLit: { value: new THREE.Vector4(1, 0, 0, 0) } } });
    this.matGhost = new THREE.ShaderMaterial({ vertexShader: PLACE_VERT, fragmentShader: PLACE_FRAG, defines: { ENTITY: 1, GHOST: 1 }, uniforms: { ...U, uEntLit: { value: new THREE.Vector4(1, 0.6, 0.6, 0.6) } }, transparent: true, depthWrite: false });
    this.matDepth = new THREE.ShaderMaterial({ vertexShader: PLACE_VERT, fragmentShader: DEPTH_FRAG, uniforms: U, colorWrite: false, polygonOffset: true, polygonOffsetFactor: 1.2, polygonOffsetUnits: 2 });
    this.skyU = {
      uZenith: U.uZenith, uHorizon: U.uHorizon, uMid: { value: new THREE.Vector3() }, uAnti: { value: new THREE.Vector3() }, uGlow: { value: new THREE.Vector3() }, uSunDir: { value: new THREE.Vector3(0, 1, 0) }, uMoonDir: U.uMoonDir,
      uSunCol: U.uSunCol, uCloudLit: { value: new THREE.Vector3() }, uCloudShade: { value: new THREE.Vector3() }, uCloud: { value: 1 }, uStars: { value: 1 }, uNight: U.uNight, uExposure: U.uExposure, uTime: U.uTime,
      uFogCol: U.uFogCol, uSunVis: { value: 0 }, uGradeFwd: U.uGradeFwd, uDrift: { value: this.reduced ? 0 : 1 }, tN: U.tN,
    };
    const sky = new THREE.Mesh(new THREE.SphereGeometry(1000, 32, 16), new THREE.ShaderMaterial({ vertexShader: SKY_VERT, fragmentShader: PLACE_SKY_FRAG, uniforms: this.skyU, side: THREE.BackSide, depthWrite: false }));
    sky.renderOrder = -10; sky.frustumCulled = false;
    this.sky = sky; this.scene.add(sky);
    this.shadow = { rt: null, cam: new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 100), dir: new THREE.Vector3(), dirty: true, last: 0, size: 0 };
  };

  R.setEnv = function (e) {
    base.setEnv.call(this, e);
    const S = this.skyU, U = this.U;
    S.uMid.value.set(...e.mid); S.uAnti.value.set(...e.anti); S.uCloudLit.value.set(...e.cloudLit); S.uCloudShade.value.set(...e.cloudShade);
    U.uSunTrue.value.set(...e.sunDir);
    // haze toward the sun takes the colour of the horizon there
    const k = e.sunVis * 0.75;
    U.uFogSun.value.set(e.fog[0] + (e.horizon[0] * 1.15 - e.fog[0]) * k, e.fog[1] + (e.horizon[1] * 1.15 - e.fog[1]) * k, e.fog[2] + (e.horizon[2] * 1.15 - e.fog[2]) * k);
    const sh = this.shadow, d = U.uSunDir.value;
    if (sh.dir.distanceToSquared(d) > 0.00008) sh.dirty = true; // about half a degree
  };

  R.remesh = function (ci) { base.remesh.call(this, ci); this.shadow.dirty = true; this.shadow.edit = true; };
  R.setWorld = function (w) { base.setWorld.call(this, w); this.shadow.dirty = true; this.shadow.edit = true; };

  // ---------------- the sun's shadow map: drawn only when the light or the blocks change ----------------
  R._shadowUpdate = function () {
    const sh = this.shadow, gl = this.gl, w = this.world, now = performance.now();
    if (!sh.dirty || !w) return;
    if (!sh.edit && now - sh.last < 180) return;                   // the clock moving the sun: a few times a second is plenty
    if (sh.edit && w.dirty.some((d) => d) && now - sh.last < 120) return; // blocks still being meshed
    const size = SHADOW_SIZE[this.qualityName] || 2048;
    if (!sh.rt || sh.size !== size) {
      if (sh.rt) sh.rt.dispose();
      const dt = new THREE.DepthTexture(size, size); dt.compareFunction = THREE.LessEqualCompare; dt.minFilter = dt.magFilter = THREE.LinearFilter;
      sh.rt = new THREE.WebGLRenderTarget(size, size, { depthBuffer: true, depthTexture: dt, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, generateMipmaps: false });
      sh.size = size; this.U.tSh.value = dt; this.U.uShTexel.value.set(1 / size, 1 / size);
    }
    const L = this.U.uSunDir.value, cam = sh.cam, C = new THREE.Vector3(w.W / 2, w.H / 2, w.D / 2), rad = Math.hypot(w.W, w.H, w.D) / 2 + 4;
    cam.position.copy(C).addScaledVector(L, rad); cam.up.set(0, 1, 0); if (Math.abs(L.y) > 0.98) cam.up.set(1, 0, 0);
    cam.lookAt(C); cam.updateMatrixWorld(); cam.matrixWorldInverse.copy(cam.matrixWorld).invert();
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9, z0 = 1e9, z1 = -1e9; const p = new THREE.Vector3();
    for (let i = 0; i < 8; i++) { p.set(i & 1 ? w.W : 0, i & 2 ? w.H : 0, i & 4 ? w.D : 0).applyMatrix4(cam.matrixWorldInverse); x0 = Math.min(x0, p.x); x1 = Math.max(x1, p.x); y0 = Math.min(y0, p.y); y1 = Math.max(y1, p.y); z0 = Math.min(z0, p.z); z1 = Math.max(z1, p.z); }
    cam.left = x0; cam.right = x1; cam.bottom = y0; cam.top = y1; cam.near = Math.max(0.1, -z1 - 1); cam.far = -z0 + 1; cam.updateProjectionMatrix();
    this.U.uShM.value.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse);
    const hid = [];
    for (const c of this.chunks) { if (!c) continue; if (c.op) c.op.material = this.matDepth; if (c.tr && c.tr.visible) { c.tr.visible = false; hid.push(c.tr); } }
    const was = gl.getRenderTarget();
    gl.setRenderTarget(sh.rt); gl.clear(true, true, false); gl.render(this.worldGroup, cam);
    gl.setRenderTarget(was);
    for (const c of this.chunks) if (c && c.op) c.op.material = this.matOpaque;
    for (const o of hid) o.visible = true;
    this.U.uShOn.value = 1;
    sh.dir.copy(L); sh.dirty = false; sh.edit = false; sh.last = now;
  };

  // ---------------- post ----------------
  R._makePost = function () {
    base.makePost.call(this);
    const P = this.post;
    const mat = (frag, uniforms) => new THREE.ShaderMaterial({ vertexShader: POST_VERT, fragmentShader: frag, uniforms, depthTest: false, depthWrite: false });
    P.comp.dispose();
    P.comp = mat(PLACE_COMP_FRAG, { tScene: { value: null }, tBloom: { value: null }, tBlur: { value: null }, tShaft: { value: null }, uBloom: { value: 0.8 }, uTilt: { value: 0 }, uFocus: { value: 0.5 }, uVignette: { value: 0.35 }, uTexel: { value: new THREE.Vector2() },
      uShaft: { value: 0 }, uShaftCol: { value: new THREE.Vector3() }, uGrain: { value: 0.05 }, uSeed: { value: 0 }, uRes: { value: new THREE.Vector2(1, 1) } });
    P.shaft = mat(SHAFT_FRAG, { tDepth: { value: null }, uInvVP: { value: new THREE.Matrix4() }, uCam: { value: new THREE.Vector3() }, uSunDir: this.U.uSunDir, uFar: { value: 120 }, tSh: this.U.tSh, uShM: this.U.uShM, uShTexel: this.U.uShTexel, uShOn: this.U.uShOn });
    P.shaftBlur = mat(SHAFT_BLUR_FRAG, { tSrc: { value: null }, uTexel: { value: new THREE.Vector2() } });
    P.black = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1); P.black.needsUpdate = true;
  };
  R._sizePost = function (w, h) {
    base.sizePost.call(this, w, h);
    const P = this.post;
    const dt = new THREE.DepthTexture(w, h); dt.minFilter = dt.magFilter = THREE.NearestFilter;
    P.scene_rt.depthTexture = dt;
    const opt = { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false, generateMipmaps: false };
    P.sA = new THREE.WebGLRenderTarget(Math.max(1, w >> 2), Math.max(1, h >> 2), opt);
    P.sB = new THREE.WebGLRenderTarget(Math.max(1, w >> 2), Math.max(1, h >> 2), opt);
    P.rts.push(P.sA, P.sB);
  };
  R._disposePost = function () {
    const P = this.post;
    if (P) { for (const k of ['shaft', 'shaftBlur']) if (P[k]) P[k].dispose(); if (P.black) P.black.dispose(); }
    base.disposePost.call(this);
  };
  R.warm = function (gone) {
    const P = this.post, J = [[this.scene, this.camera, P ? P.scene_rt : null]];
    if (P) for (const m of [P.bright, P.down, P.up, P.shaft, P.shaftBlur, P.comp]) { const s = new THREE.Scene(); s.add(new THREE.Mesh(P.quad.geometry, m)); J.push([s, P.cam, m === P.comp ? null : P.half]); }
    return warm(this.gl, J, gone);
  };

  R.render = function (opts = {}) {
    if (this.lost || !this.world || !this.laidOut) return;
    const cam = this.camera, gl = this.gl, U = this.U, e = this.env;
    gl.info.autoReset = false; gl.info.reset();
    this.sky.position.copy(cam.position);
    this.rain.material.uniforms.uCam.value.copy(cam.position);
    U.uFogDensity.value = (opts.fog ?? 0.0032) * this.Q.fog;
    const now = performance.now(); this._stepPops(Math.min(0.05, (now - (this._lastR || now)) / 1000)); this._lastR = now;
    this._shadowUpdate();
    if (!this.post) { U.uReflOn.value = 0; U.uGradeFwd.value = 1; gl.setRenderTarget(null); gl.render(this.scene, cam); }
    else {
      const P = this.post;
      U.uGradeFwd.value = 0;
      cam.updateMatrixWorld();
      this._renderReflection(cam);
      U.uScreen.value.set(P.w, P.h);
      gl.setRenderTarget(P.scene_rt); gl.render(this.scene, cam);
      const tx = (rt) => P.bright.uniforms.uTexel.value.set(1 / rt.width, 1 / rt.height);
      P.bright.uniforms.tSrc.value = P.scene_rt.texture; tx(P.scene_rt); this._pass(P.bright, P.half);
      let src = P.half;
      for (const d of P.d) { P.down.uniforms.tSrc.value = src.texture; P.down.uniforms.uTexel.value.set(1 / src.width, 1 / src.height); this._pass(P.down, d); src = d; }
      let cur = P.d[3];
      for (let k = 2; k >= 0; k--) { P.up.uniforms.tSrc.value = cur.texture; P.up.uniforms.tAdd.value = P.d[k].texture; P.up.uniforms.uTexel.value.set(1 / cur.width, 1 / cur.height); this._pass(P.up, P.u[k]); cur = P.u[k]; }
      const tilt = (opts.tilt || 0) * 0.5; // a soft focus, not a toy town
      if (tilt > 0) { P.down.uniforms.tSrc.value = P.scene_rt.texture; P.down.uniforms.uTexel.value.set(1 / P.w, 1 / P.h); this._pass(P.down, P.blur); }
      const C = P.comp.uniforms;
      // shafts of light through the haze, at a quarter of the picture
      const sl = e ? Math.max(e.dirCol[0], e.dirCol[1], e.dirCol[2]) : 0;
      const shaftK = U.uShOn.value > 0 && sl > 0.02 ? (opts.shaft ?? 1) : 0;
      if (shaftK > 0) {
        const S = P.shaft.uniforms;
        S.tDepth.value = P.scene_rt.depthTexture; S.uInvVP.value.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse).invert(); S.uCam.value.copy(cam.position);
        this._pass(P.shaft, P.sA);
        P.shaftBlur.uniforms.tSrc.value = P.sA.texture; P.shaftBlur.uniforms.uTexel.value.set(1 / P.sA.width, 1 / P.sA.height); this._pass(P.shaftBlur, P.sB);
        C.tShaft.value = P.sB.texture;
        const low = 1 - Math.min(1, Math.max(0, U.uSunDir.value.y) * 1.4); // the lower the light, the longer its road through the air
        const g = (0.035 + 0.3 * low * low) / Math.max(1, sl * 0.9);
        C.uShaftCol.value.set(e.dirCol[0] * g, e.dirCol[1] * g, e.dirCol[2] * g);
      } else C.tShaft.value = P.black;
      C.uShaft.value = shaftK;
      C.tScene.value = P.scene_rt.texture; C.tBloom.value = P.u[0].texture; C.tBlur.value = P.blur.texture;
      C.uBloom.value = this.Q.bloom * (opts.bloom ?? 0.75); C.uTilt.value = tilt; C.uFocus.value = opts.focus ?? 0.5; C.uVignette.value = opts.vignette ?? 0.3;
      C.uTexel.value.set(1 / (P.w >> 1), 1 / (P.h >> 1));
      C.uRes.value.set(P.w, P.h); C.uGrain.value = opts.grain ?? 0.045; C.uSeed.value = this.reduced ? 1 : Math.floor(U.uTime.value * 24) % 97; // grain held on twos
      this._pass(P.comp, null);
    }
    const info = gl.info.render;
    this.stats.draws = info.calls; this.stats.tris = info.triangles;
  };

  R.dispose = function () {
    if (this.shadow && this.shadow.rt) this.shadow.rt.dispose();
    if (this.noise) this.noise.dispose();
    if (this.matDepth) this.matDepth.dispose();
    base.dispose.call(this);
  };
}
