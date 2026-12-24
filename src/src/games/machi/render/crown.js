// Tree crowns as a painter blocks them in: loose clusters with a light side, a shadow side and a drawn, ragged edge,
// sky showing between them, and a few petals coming down. The blocks stay where they are in the world (rules, saves,
// picking); only their picture is replaced. Built from the world's leaf blocks, rebuilt when one of them changes.
import * as THREE from 'three';
import { ID } from '../core/blocks.js';
import { COMMON, SUNMAP } from './shaders.js';

const KINDS = [ID.sakura, -1]; // the second kind, green leaves, is left to the blocks' own sprays
const hash = (x, y, z) => { let h = (x * 374761393 + y * 668265263 + z * 2147483647) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };

const VERT = /* glsl */`
attribute vec3 aOut; attribute vec4 aLit; attribute vec4 aPuff;
uniform float uTime; uniform float uSway;
varying vec3 vN; varying vec3 vOut; varying vec4 vLit; varying vec3 vW; varying vec3 vP; varying float vDist; varying vec4 vPuff;
void main(){
  vec3 p = position; float g = uTime * 0.8 + aPuff.x * 6.283;
  p += vec3(sin(g + p.y * 0.4), 0.35 * sin(g * 1.3 + p.x * 0.5), cos(g * 0.9 + p.z * 0.4)) * 0.055 * uSway * aPuff.y;
  vec4 wp = modelMatrix * vec4(p, 1.0); vW = wp.xyz; vP = position; vN = normal; vOut = aOut; vLit = aLit; vPuff = aPuff;
  vec4 mv = viewMatrix * wp; vDist = length(mv.xyz); gl_Position = projectionMatrix * mv;
}`;
const FRAG = /* glsl */`
uniform float uTime; uniform float uNight; uniform float uBlockGain; uniform float uFogDensity; uniform float uExposure; uniform float uSnow;
uniform vec3 uSkyAmb; uniform vec3 uSunDir; uniform vec3 uSunCol; uniform vec3 uFogCol; uniform vec2 uWorldC; uniform vec2 uFade;
varying vec3 vN; varying vec3 vOut; varying vec4 vLit; varying vec3 vW; varying vec3 vP; varying float vDist; varying vec4 vPuff;
${COMMON}
${SUNMAP}
float n3(vec3 p){ return mix(vnoise(p.xz + p.y * 0.37), vnoise(p.xy * 1.1 + p.z * 0.61 + 7.0), 0.5); }
void main(){
  vec3 N = normalize(vN), V = normalize(vW - cameraPosition), O = normalize(vOut);
  float fr = 1.0 - abs(dot(N, V));
  // the edge is torn, as blossom is: bites out of the rim, deeper on small outer clumps
  float rag = n3(vP * 3.1), fine = n3(vP * 9.0 + 3.0), cut = 0.5 + 0.34 * rag - 0.2 * fine - 0.1 * vPuff.z;
  float bark = step(1.5, vPuff.w); cut += bark * 2.0;
  if (fr > cut) discard;
  float pink = vPuff.w < 0.5 ? 1.0 : 0.0;
  // light: the big form of the whole crown first, the small form of the clump second, the edge between tones broken by hand
  vec3 big = normalize(mix(N, O, 0.5) + vec3(0.0, 0.25, 0.0));
  float nl = dot(big, uSunDir) + (rag - 0.5) * 0.5 + (fine - 0.5) * 0.22;
  float sky = vLit.x, open = smoothstep(0.45, 0.9, sky), seen = 0.0;
  if (open > 0.0) seen = sunSeen(vW, O, uSunDir) * open;
  float lightT = smoothstep(0.3, 0.36, nl) * seen, midT = smoothstep(-0.36, -0.3, nl + 0.25 * seen);
  float under = smoothstep(0.1, -0.7, big.y) * 0.5 + (1.0 - vPuff.z) * 0.0;
  vec3 deep = mix(vec3(0.33, 0.42, 0.24), vec3(0.50, 0.27, 0.40), pink), mid = mix(vec3(0.24, 0.42, 0.16), vec3(0.93, 0.56, 0.68), pink), top = mix(vec3(0.5, 0.62, 0.24), vec3(0.99, 0.8, 0.84), pink);
  vec3 col = mix(deep * (0.55 + 0.45 * midT), mid, midT * (1.0 - 0.45 * under)); col = mix(col, top, lightT);
  // flecks: single flowers catching light in the shade, small holes of shadow in the light
  float fl = n3(vP * 14.0 + 11.0); col *= 1.0 + 0.16 * smoothstep(0.62, 0.7, fl) * (1.0 - lightT) - 0.14 * smoothstep(0.36, 0.3, fl) * lightT;
  col = mix(col, mix(vec3(0.1, 0.07, 0.08), vec3(0.34, 0.22, 0.2), lightT), bark);
  col = pow(col, vec3(2.2));
  vec3 blk = pow(vLit.yzw, vec3(2.35)) * uBlockGain; blk = mix(blk, vec3(dot(blk, vec3(0.38, 0.45, 0.17))) * vec3(1.12, 0.98, 0.82), 0.42);
  vec3 amb = uSkyAmb * pow(sky, 1.7) * (0.7 + 0.3 * big.y) * vec3(0.94, 0.95, 1.1);
  vec3 light = amb * (0.75 + 0.25 * midT) + blk * (0.6 + 0.4 * midT) + uSunCol * (lightT * 0.5 + midT * seen * 0.12) + uSunCol * open * 0.06;
  light = mix(light, vec3(dot(light, vec3(0.3, 0.5, 0.2))) * vec3(1.05, 0.98, 1.0), 0.6 * pink);
  // snow lies on the tops
  float snow = uSnow * smoothstep(0.35, 0.75, N.y) * smoothstep(0.75, 0.95, sky); col = mix(col, vec3(0.82, 0.86, 0.95), snow * 0.85);
  vec3 c = col * light;
  // the drawn line: just inside the torn rim, heavy on the shadow side, gone where the sun eats it
  float line = smoothstep(cut - 0.11, cut - 0.05, fr) * (1.0 - 0.8 * lightT) * (0.55 + 0.45 * smoothstep(60.0, 20.0, vDist));
  c = mix(c, c * mix(vec3(0.3, 0.42, 0.3), vec3(0.42, 0.2, 0.34), pink), line);
  float fd = vDist * uFogDensity, fog = 1.0 - exp(-fd * fd), toSun = pow(max(dot(V, uSunDir), 0.0), 6.0) * (1.0 - uNight);
  fog = max(fog, 1.0 - exp(-vDist * uFogDensity * 0.55 * exp(-max(vW.y - 5.0, 0.0) * 0.07)));
  fog = max(fog, smoothstep(uFade.x, uFade.y, length(vW.xz - uWorldC)));
  c = mix(c, uFogCol + uSunCol * toSun * 0.3, fog);
  gl_FragColor = vec4(pow(aces(c * uExposure), vec3(1.0 / 2.2)), 1.0);
}`;
// petals: no memory, each one's place is worked out from the clock
const PVERT = /* glsl */`
attribute vec4 aFall; uniform float uTime; uniform float uScale; uniform float uSway;
varying float vA; varying float vSpin; varying vec4 vLit; attribute vec4 aLit;
void main(){
  float T = aFall.y, age = fract(uTime / T + aFall.x), live = 0.55, k = age / live, s = aFall.x * 37.0;
  vec3 p = position; p.y -= aFall.z * k * k * 0.35 + aFall.z * k * 0.65;
  p.x += (sin(k * 9.0 + s) * 0.5 + k * 2.2) * uSway; p.z += (cos(k * 7.0 + s * 1.3) * 0.5 + k * 0.9) * uSway;
  vA = age < live ? smoothstep(0.0, 0.06, k) * smoothstep(1.0, 0.9, k) : 0.0; vSpin = uTime * (1.5 + aFall.w * 2.5) * uSway + s; vLit = aLit;
  vec4 mv = viewMatrix * modelMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * mv;
  gl_PointSize = clamp(uScale * 0.11 * (0.7 + 0.6 * aFall.w) / max(-mv.z, 0.5), 1.5, 12.0) * (vA > 0.0 ? 1.0 : 0.0);
}`;
const PFRAG = /* glsl */`
uniform vec3 uSkyAmb; uniform vec3 uSunCol; uniform float uExposure; uniform float uBlockGain;
varying float vA; varying float vSpin; varying vec4 vLit;
${COMMON}
void main(){
  vec2 q = gl_PointCoord - 0.5; float c = cos(vSpin), s = sin(vSpin); q = vec2(q.x * c - q.y * s, q.x * s + q.y * c);
  q.y *= 1.0 + 1.6 * abs(sin(vSpin * 0.7)); // it turns edge on as it falls
  float d = length(q * vec2(1.0, 1.7)) + 0.12 * q.x; if (d > 0.42 || vA < 0.02) discard;
  vec3 light = uSkyAmb * vLit.x + uSunCol * 0.7 * smoothstep(0.6, 1.0, vLit.x) + pow(vLit.yzw, vec3(2.35)) * uBlockGain;
  vec3 col = pow(vec3(1.0, 0.8, 0.85), vec3(2.2)) * light;
  gl_FragColor = vec4(pow(aces(col * uExposure), vec3(1.0 / 2.2)), vA);
}`;

// a lumpy ball: n around, m up, squashed, pushed about by a little noise so no two are alike
function lump(out, c, r, sq, seed, n, m) {
  const v0 = out.pos.length / 3;
  for (let i = 0; i <= m; i++) {
    const a = i / m * Math.PI - Math.PI / 2, ca = Math.cos(a), sa = Math.sin(a);
    for (let k = 0; k < n; k++) {
      const b = k / n * 6.28318 + seed * 6, d = [ca * Math.cos(b), sa, ca * Math.sin(b)];
      const w = (i === 0 || i === m) ? 1 : 0.9 + 0.2 * hash((seed * 977) | 0, i * 7 + 3, k * 13 + 1);
      const s = [r * w, r * sq * w, r * w];
      out.pos.push(c[0] + d[0] * s[0], c[1] + d[1] * s[1], c[2] + d[2] * s[2]);
      const q = [d[0], d[1] / sq, d[2]], l = Math.hypot(...q) || 1; out.nor.push(q[0] / l, q[1] / l, q[2] / l);
    }
  }
  for (let i = 0; i < m; i++) for (let k = 0; k < n; k++) { const q = (k + 1) % n, a = v0 + i * n, b = a + n; out.idx.push(a + k, b + k, a + q, a + q, b + k, b + q); }
  return out.pos.length / 3 - v0;
}

// a limb from inside the crown out to a clump: a bent, tapering tube
function limb(out, a, b, c, r) {
  const v0 = out.pos.length / 3, N = 5, S = 5;
  for (let i = 0; i < N; i++) {
    const t = i / (N - 1), u = 1 - t, p = [u * u * a[0] + 2 * u * t * b[0] + t * t * c[0], u * u * a[1] + 2 * u * t * b[1] + t * t * c[1], u * u * a[2] + 2 * u * t * b[2] + t * t * c[2]], rr = r * (1 - 0.75 * t);
    for (let k = 0; k < S; k++) { const g = k / S * 6.28318, n = [Math.cos(g), 0.2 * Math.sin(g * 2), Math.sin(g)]; out.pos.push(p[0] + n[0] * rr, p[1] + n[1] * rr, p[2] + n[2] * rr); out.nor.push(n[0], n[1], n[2]); }
  }
  for (let i = 0; i < N - 1; i++) for (let k = 0; k < S; k++) { const q = (k + 1) % S, A = v0 + i * S, B = A + S; out.idx.push(A + k, B + k, A + q, A + q, B + k, B + q); }
  return N * S;
}

export class Crowns {
  constructor(R) {
    this.R = R; this.dirty = true; this.t = 0; this.mesh = null; this.shade = null; this.petals = null;
    this.mat = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, uniforms: R.U });
    this.pmat = new THREE.ShaderMaterial({ vertexShader: PVERT, fragmentShader: PFRAG, uniforms: { ...R.U, uScale: { value: 720 } }, transparent: true, depthWrite: false });
    R.sunCam.layers.enable(1); // the sun sees a plain copy of the crowns, for their shadow on the street
  }
  drop() {
    for (const k of ['mesh', 'shade', 'petals']) if (this[k]) { this[k].parent.remove(this[k]); if (k !== 'shade') this[k].geometry.dispose(); this[k] = null; }
  }
  build() {
    const R = this.R, w = R.world; this.drop(); this.dirty = false; if (!w) return;
    const { W, H, D } = w, vox = w.blocks || null, at = vox && vox.length === W * H * D ? (x, y, z) => (x < 0 || y < 0 || z < 0 || x >= W || y >= H || z >= D ? 0 : vox[x + W * (z + D * y)]) : (x, y, z) => w.get(x, y, z);
    const leaf = (x, y, z) => { const b = at(x, y, z); return b === KINDS[0] || b === KINDS[1]; };
    const out = { pos: [], nor: [], idx: [] }, per = []; // per puff: [verts, out xyz, lit rgba, seed, sway, small, kind]
    const seeds = [];
    const fine = R.qualityName === 'low' ? [8, 5] : [10, 6];
    // one clump for every two-block cell that has leaf in it and touches the air
    for (let cy = 0; cy < H; cy += 2) for (let cz = 0; cz < D; cz += 2) for (let cx = 0; cx < W; cx += 2) {
      let n = 0, sx = 0, sy = 0, sz = 0, open = 0, kind = 0;
      for (let j = 0; j < 2; j++) for (let k = 0; k < 2; k++) for (let i = 0; i < 2; i++) {
        const x = cx + i, y = cy + j, z = cz + k, b = at(x, y, z); if (b !== KINDS[0] && b !== KINDS[1]) continue;
        n++; sx += x + 0.5; sy += y + 0.5; sz += z + 0.5; kind = b === KINDS[0] ? 0 : 1;
        if (!leaf(x + 1, y, z) || !leaf(x - 1, y, z) || !leaf(x, y + 1, z) || !leaf(x, y - 1, z) || !leaf(x, y, z + 1) || !leaf(x, y, z - 1)) open++;
      }
      if (!n) continue;
      const c = [sx / n, sy / n, sz / n];
      // which way is out of the crown here, and how deep inside are we
      let gx = 0, gy = 0, gz = 0, m = 0; for (let j = -3; j <= 3; j++) for (let k = -3; k <= 3; k++) for (let i = -3; i <= 3; i++) if (leaf(cx + i, cy + j, cz + k)) { gx += i; gy += j; gz += k; m++; }
      const gl = Math.hypot(gx, gy, gz), full = m / 343, o = gl > 0.5 ? [-gx / gl, -gy / gl, -gz / gl] : [0, 1, 0];
      const h = hash(cx, cy, cz), h2 = hash(cz, cx, cy), h3 = hash(cy, cz, cx);
      if (!open) { if (((cx + cy + cz) & 2) || h > 0.5) continue; } // the heart of the crown: a few dark clumps, not a solid
      const l = w.sampleLight(c[0] + o[0] * 1.6, c[1] + o[1] * 1.6, c[2] + o[2] * 1.6), lit = [(l & 15) / 15, ((l >> 4) & 15) / 15, ((l >> 8) & 15) / 15, (l >> 12) / 15];
      // leave some cells on the skin empty: that is where the sky comes through
      if (open && h3 < 0.3 && full > 0.08) continue;
      const r = open ? 0.9 + 0.95 * h * h * h + 0.04 * n : 1.5, p = [c[0] + (h2 - 0.5) * 0.8 + o[0] * 0.25, c[1] + (h3 - 0.5) * 0.5 + o[1] * 0.25, c[2] + (h - 0.5) * 0.8 + o[2] * 0.25];
      per.push([lump(out, p, r, 0.74 + 0.16 * h2, h, fine[0], fine[1]), o, lit, h, 1, open ? 0.3 : 0, kind]);
      if (open) {
        // a small clump thrown off the big one, to break the outline
        if (h2 > 0.35) { const a = h * 6.28, q = [p[0] + o[0] * r * 0.85 + Math.cos(a) * 0.7, p[1] + o[1] * r * 0.7 + (h3 - 0.5) * 0.9, p[2] + o[2] * r * 0.85 + Math.sin(a) * 0.7]; per.push([lump(out, q, 0.5 + 0.35 * h3, 0.8, h2, 6, 4), o, lit, h2, 1.6, 1, kind]); }
        if (h3 > 0.72) per.push([limb(out, [p[0] - o[0] * 4.2, p[1] - o[1] * 2.2 - 2.4, p[2] - o[2] * 4.2], [p[0] - o[0] * 1.6, p[1] - 1.1, p[2] - o[2] * 1.6], p, 0.26), o, lit, h, 0.25, 0, 2]);
        if (kind === 0 && o[1] < 0.6) seeds.push([p[0] + o[0] * r, p[1] - r * 0.4, p[2] + o[2] * r, h, h2, h3, lit]);
      }
    }
    if (!per.length) return;
    const nv = out.pos.length / 3, aOut = new Float32Array(nv * 3), aLit = new Uint8Array(nv * 4), aPuff = new Float32Array(nv * 4); let v = 0;
    for (const [n, o, lit, seed, sway, small, kind] of per) for (let i = 0; i < n; i++, v++) { aOut.set(o, v * 3); aLit.set(lit.map((x) => Math.round(x * 255)), v * 4); aPuff.set([seed, sway, small, kind], v * 4); }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(out.pos), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(out.nor), 3));
    g.setAttribute('aOut', new THREE.BufferAttribute(aOut, 3)); g.setAttribute('aLit', new THREE.BufferAttribute(aLit, 4, true)); g.setAttribute('aPuff', new THREE.BufferAttribute(aPuff, 4));
    // what the sun's depth picture reads: nothing special about these points
    g.setAttribute('aDat', new THREE.BufferAttribute(new Uint8Array(nv * 4), 4)); g.setAttribute('aNor', new THREE.BufferAttribute(new Int8Array(nv * 4), 4));
    g.setIndex(new THREE.BufferAttribute(new Uint32Array(out.idx), 1)); g.computeBoundingSphere();
    this.mesh = new THREE.Mesh(g, this.mat); this.mesh.matrixAutoUpdate = false; R.scene.add(this.mesh);
    this.shade = new THREE.Mesh(g, R.matDepth); this.shade.matrixAutoUpdate = false; this.shade.layers.set(1); R.worldGroup.add(this.shade);
    this.tris = out.idx.length / 3;
    // petals
    const want = Math.min(seeds.length, R.reduced ? 0 : Math.round((R.Q.petals || 200) * 0.3));
    if (want > 0) {
      const P = new Float32Array(want * 3), F = new Float32Array(want * 4), L = new Uint8Array(want * 4), step = seeds.length / want;
      for (let i = 0; i < want; i++) {
        const s = seeds[Math.floor(i * step)], x = s[0], y = s[1], z = s[2]; let gy = Math.floor(y) - 1; while (gy > 0 && !at(Math.floor(x + 2), gy, Math.floor(z + 1))) gy--;
        P.set([x, y, z], i * 3); F.set([s[3], 7 + s[4] * 9, Math.max(1, y - gy - 1), s[5]], i * 4); L.set(s[6].map((q) => Math.round(q * 255)), i * 4);
      }
      const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(P, 3)); pg.setAttribute('aFall', new THREE.BufferAttribute(F, 4)); pg.setAttribute('aLit', new THREE.BufferAttribute(L, 4, true));
      this.petals = new THREE.Points(pg, this.pmat); this.petals.frustumCulled = false; this.petals.renderOrder = 2; R.scene.add(this.petals);
    }
  }
  // called every picture: rebuild a moment after the last block changed, never more than a few times a second
  step(now) {
    if (this.dirty && now - this.t > 160) {
      // most changes to the street do not touch a leaf: look first, it costs a thousandth of the rebuild
      this.t = now; const b = this.R.world.blocks; let sig = 0; for (let i = 0; i < b.length; i++) { const v = b[i]; if (v === KINDS[0] || v === KINDS[1]) sig = (Math.imul(sig, 31) + i * 2 + (v === KINDS[0] ? 1 : 0)) | 0; }
      if (sig !== this.sig || !this.mesh || this.world !== this.R.world) { this.sig = sig; this.world = this.R.world; this.build(); } else this.dirty = false;
    }
    this.pmat.uniforms.uScale.value = this.R.petals ? this.R.petals.material.uniforms.uScale.value : 720;
  }
  dispose() { this.drop(); this.mat.dispose(); this.pmat.dispose(); }
}
