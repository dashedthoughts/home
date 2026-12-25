// Trees as a painter blocks them in: a few big masses under one light, one drawn line round the whole crown, small
// tufts and twigs breaking the rim, a trunk that bends and forks into limbs, and a few petals coming down. The blocks stay where they are in the world (rules, saves,
// picking); only their picture is replaced. Built from the world's leaf blocks, rebuilt when one of them changes.
import * as THREE from 'three';
import { ID } from '../core/blocks.js';
import { COMMON, SUNMAP } from './shaders.js';

const KINDS = [ID.sakura, ID.leaves], BARK = ID.bark;
// the bark that is a tree's trunk and the leaves that hang on it: drawn here and not as cubes. Green leaves without a
// trunk (ivy, hedges, planters) are no tree and keep the sprays of the blocks
const MASK = { m: null, W: 0, WD: 0 };
export const treeHidden = (x, y, z) => MASK.m !== null && MASK.m[x + MASK.W * z + MASK.WD * y] === 1;
const hash = (x, y, z) => { let h = (x * 374761393 + y * 668265263 + z * 2147483647) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };

const VERT = /* glsl */`
attribute vec3 aOut; attribute vec4 aLit; attribute vec4 aPuff; attribute vec2 aCard; attribute vec4 aLow;
uniform float uTime; uniform float uSway; uniform float uHull;
varying vec3 vN; varying vec3 vOut; varying vec4 vLit; varying vec3 vW; varying vec3 vP; varying float vDist; varying vec4 vPuff; varying vec2 vCard; varying vec4 vLow;
void main(){
  vCard = aCard; vLow = aLow;
  vec3 p = position; float g = uTime * 0.8 + aPuff.x * 6.283;
  p += vec3(sin(g + p.y * 0.4), 0.35 * sin(g * 1.3 + p.x * 0.5), cos(g * 0.9 + p.z * 0.4)) * 0.05 * uSway * aPuff.y;
  // the line round the whole tree: the same shapes a little larger, seen from inside
  float far = length((viewMatrix * modelMatrix * vec4(p, 1.0)).xyz); p += normal * uHull * (0.045 + 0.0035 * far) * (aPuff.w > 1.5 ? 0.6 : 1.0);
  vec4 wp = modelMatrix * vec4(p, 1.0); vW = wp.xyz; vP = position; vN = normal; vOut = aOut; vLit = aLit; vPuff = aPuff;
  vec4 mv = viewMatrix * wp; vDist = length(mv.xyz); gl_Position = projectionMatrix * mv;
}`;
const FRAG = /* glsl */`
uniform float uTime; uniform float uNight; uniform float uBlockGain; uniform float uFogDensity; uniform float uExposure; uniform float uSnow; uniform float uHull; uniform float uCard;
uniform vec3 uSkyAmb; uniform vec3 uSunDir; uniform vec3 uSunCol; uniform vec3 uFogCol; uniform vec2 uWorldC; uniform vec2 uFade;
varying vec3 vN; varying vec3 vOut; varying vec4 vLit; varying vec3 vW; varying vec3 vP; varying float vDist; varying vec4 vPuff; varying vec2 vCard; varying vec4 vLow;
${COMMON}
${SUNMAP}
float n3(vec3 p){ return mix(vnoise(p.xz + p.y * 0.37), vnoise(p.xy * 1.1 + p.z * 0.61 + 7.0), 0.5); }
void main(){
  vec3 N = normalize(vN), V = normalize(vW - cameraPosition), O = normalize(vOut);
  float bark = step(1.5, vPuff.w), pink = vPuff.w < 0.5 ? 1.0 : 0.0;
  // one light for the whole tree: the tree's own roundness decides, the mass only bends it, and a brush breaks the edge into scallops
  vec3 scal = vec3(n3(vP * 1.3), n3(vP * 1.3 + 5.3), n3(vP * 1.3 + 9.1)) - 0.5;
  vec3 big = normalize(mix(N, O, 0.72 * (1.0 - bark)) + scal * 1.15 * (1.0 - bark) + vec3(0.0, 0.2, 0.0));
  float rag = n3(vP * 3.1), fine = n3(vP * 9.0 + 3.0);
  // the rim is torn, as blossom is: bites out of the edge, and the line behind shows through them
  float fr = 1.0 - abs(dot(N, V)), cut = 0.6 + 0.32 * rag - 0.2 * fine - 0.12 * vPuff.z + bark * 2.0 + uHull * 0.05 + 2.0 * smoothstep(0.15, -0.25, N.y) + uCard * 5.0;
  if (fr > cut) discard;
  // near the eye only: small sprays of blossom lying on the surface, and small holes right through the crown where sky shows
  float nearK = smoothstep(15.0, 9.0, vDist), leafy = (1.0 - bark) * (1.0 - uCard);
  float cr = length(vCard), ca = atan(vCard.y, vCard.x + 0.0001), lobe = 0.62 + 0.2 * sin(ca * 3.0 + vPuff.x * 40.0) + 0.14 * sin(ca * 7.0 + vPuff.x * 91.0);
  if (uCard * cr > lobe) discard;
  if (uCard * vDist > 11.0 + 4.0 * vPuff.x) discard;
  float hole = vnoise(vP.xz * 1.5 + 3.0) + 0.2 * (fine - 0.5);
  if (leafy * nearK * hole > 0.74) discard;
  float nl = dot(big, uSunDir) + (rag - 0.5) * 0.3 + (fine - 0.5) * 0.16 + uCard * (fract(vPuff.x * 7.3) - 0.5) * 0.8;
  float sky = vLit.x, open = smoothstep(0.45, 0.9, sky), seen = 0.0;
  if (open > 0.0) seen = sunSeen(vW, O, uSunDir) * open;
  float lightT = smoothstep(0.26, 0.31, nl) * seen, midT = smoothstep(-0.34, -0.29, nl + 0.25 * seen);
  float under = smoothstep(0.0, -0.75, O.y);
  vec3 deep = mix(vec3(0.33, 0.42, 0.24), vec3(0.50, 0.27, 0.40), pink), mid = mix(vec3(0.24, 0.42, 0.16), vec3(0.93, 0.56, 0.68), pink), top = mix(vec3(0.5, 0.62, 0.24), vec3(0.99, 0.74, 0.8), pink);
  vec3 col = mix(deep * (0.6 + 0.4 * midT), mid, midT * (1.0 - 0.6 * under)); col = mix(col, top, lightT);
  // the lit side is clumps, not one sheet: the side of each that turns from the sun takes a second, cooler tone with a hard edge
  float clump = n3(vP * 1.55 + 40.0 - uSunDir * 0.3) - n3(vP * 1.55 + 40.0 + uSunDir * 0.3) + (fine - 0.5) * 0.1, turn = smoothstep(0.055, 0.075, clump) * (1.0 - bark) * (1.0 - uCard);
  col = mix(col, mix(mid, top, 0.42), turn * lightT); col = mix(col, mix(deep, mid, 0.5), turn * (1.0 - lightT) * midT * 0.45);
  float s7 = fract(vPuff.x * 7.3); col = mix(col, top, uCard * step(0.5, s7) * 0.6 * (0.35 + 0.65 * midT)); col = mix(col, deep * 0.95, uCard * step(s7, 0.22) * 0.4); // sprays: some catch the light, some sit in their own shade
  // the underside is not one dark shape: lighter patches where the ground and the lamps throw light up, and twigs across it
  float dn = smoothstep(0.05, -0.55, N.y) * (1.0 - bark), pat = smoothstep(0.42, 0.56, n3(vP * 1.6 + 13.0)), up = smoothstep(-0.35, 0.35, N.y);
  col = mix(col, mix(deep, mid, 0.55) * 1.08, dn * pat * 0.8);
  float tw = abs(n3(vec3(vP.x * 2.3, vP.y * 0.8, vP.z * 2.3) + 21.0) - 0.5); col = mix(col, vec3(0.2, 0.13, 0.14), dn * nearK * 0.7 * smoothstep(0.007, 0.002, tw) * step(0.5, n3(vP * 0.7 + 31.0)) * (1.0 - uCard));
  // flecks: single flowers catching light in the shade, small holes of shadow in the light
  float fl = n3(vP * 14.0 + 11.0); col *= 1.0 + 0.16 * smoothstep(0.62, 0.7, fl) * (1.0 - lightT) - 0.12 * smoothstep(0.36, 0.3, fl) * lightT;
  float grain = n3(vec3(vP.x * 6.0, vP.y * 0.9, vP.z * 6.0));
  col = mix(col, mix(vec3(0.22, 0.15, 0.15), vec3(0.52, 0.36, 0.28), lightT) * (0.8 + 0.4 * grain), bark);
  col = pow(col, vec3(2.2));
  vec3 blk = pow(mix(vLow.yzw, vLit.yzw, up), vec3(2.35)) * uBlockGain * (1.0 + 0.5 * dn); blk = mix(blk, vec3(dot(blk, vec3(0.38, 0.45, 0.17))) * vec3(1.12, 0.98, 0.82), 0.42);
  vec3 amb = uSkyAmb * pow(sky, 1.7) * (0.7 + 0.3 * big.y) * vec3(0.94, 0.95, 1.1);
  vec3 light = amb * (0.75 + 0.25 * midT) + blk * (0.6 + 0.4 * midT) + uSunCol * (lightT * 0.5 + midT * seen * 0.12) + uSunCol * open * 0.06 + dn * (uSunCol * open * 0.09 + uSkyAmb * 0.22) * vec3(1.06, 0.95, 0.84);
  light = mix(light, vec3(dot(light, vec3(0.3, 0.5, 0.2))) * vec3(1.05, 0.98, 1.0), 0.6 * pink);
  float snow = uSnow * smoothstep(0.35, 0.75, N.y) * smoothstep(0.75, 0.95, sky); col = mix(col, vec3(0.82, 0.86, 0.95), snow * 0.85);
  vec3 c = col * light;
  // the hull is only ink: the tree's own shadow colour, darker
  float crest = smoothstep(-0.15, 0.4, N.y) * uHull; // up in the light the line is a tone of the blossom, so the torn rim reads as flowers and not as holes
  vec3 ink = pow(mix(mix(mix(vec3(0.14, 0.24, 0.13), vec3(0.24, 0.37, 0.16), crest), mix(vec3(0.4, 0.2, 0.31), vec3(0.8, 0.46, 0.58), crest), pink), vec3(0.1, 0.07, 0.08), bark), vec3(2.2)) * (amb + blk + uSunCol * open * (0.1 + 0.25 * crest));
  c = mix(c, ink, uHull);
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

// a big soft mass: an ellipsoid with slow bulges, flatter underneath
function mass(out, c, r, seed, n, m) {
  const v0 = out.pos.length / 3, s1 = seed * 17, s2 = seed * 31, s3 = seed * 47;
  for (let i = 0; i <= m; i++) {
    const a = i / m * Math.PI - Math.PI / 2, ca = Math.cos(a), sa = Math.sin(a);
    for (let k = 0; k < n; k++) {
      const b = k / n * 6.28318, d = [ca * Math.cos(b), sa, ca * Math.sin(b)];
      const w = 1 + 0.11 * Math.sin(d[0] * 4.2 + s1) + 0.1 * Math.sin(d[1] * 5 + s2) + 0.09 * Math.sin(d[2] * 4.6 + s3) + 0.06 * Math.sin((d[0] - d[2]) * 9 + s1), t = Math.min(1, Math.max(0, (d[1] + 0.55) / 0.8)), fy = 0.62 + 0.38 * t * t * (3 - 2 * t);
      out.pos.push(c[0] + d[0] * r[0] * w, c[1] + d[1] * r[1] * w * fy, c[2] + d[2] * r[2] * w);
      const q = [d[0] / r[0], d[1] / (r[1] * 0.8), d[2] / r[2]], l = Math.hypot(...q) || 1; out.nor.push(q[0] / l, q[1] / l, q[2] / l);
    }
  }
  for (let i = 0; i < m; i++) for (let k = 0; k < n; k++) { const q = (k + 1) % n, a = v0 + i * n, b = a + n; out.idx.push(a + k, b + k, a + q, a + q, b + k, b + q); }
  return out.pos.length / 3 - v0;
}
// a bent, tapering tube through points
function tube(out, pts, r0, r1, S) {
  const v0 = out.pos.length / 3, N = pts.length;
  for (let i = 0; i < N; i++) {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(N - 1, i + 1)], t = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], tl = Math.hypot(...t) || 1; t[0] /= tl; t[1] /= tl; t[2] /= tl;
    const ref = Math.abs(t[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0], u = [t[1] * ref[2] - t[2] * ref[1], t[2] * ref[0] - t[0] * ref[2], t[0] * ref[1] - t[1] * ref[0]], ul = Math.hypot(...u) || 1; u[0] /= ul; u[1] /= ul; u[2] /= ul;
    const v = [t[1] * u[2] - t[2] * u[1], t[2] * u[0] - t[0] * u[2], t[0] * u[1] - t[1] * u[0]], rr = r0 + (r1 - r0) * i / (N - 1);
    for (let k = 0; k < S; k++) { const g = k / S * 6.28318, cg = Math.cos(g), sg = Math.sin(g), n = [u[0] * cg + v[0] * sg, u[1] * cg + v[1] * sg, u[2] * cg + v[2] * sg]; out.pos.push(pts[i][0] + n[0] * rr, pts[i][1] + n[1] * rr, pts[i][2] + n[2] * rr); out.nor.push(n[0], n[1], n[2]); }
  }
  for (let i = 0; i < N - 1; i++) for (let k = 0; k < S; k++) { const q = (k + 1) % S, A = v0 + i * S, B = A + S; out.idx.push(A + k, A + q, B + k, A + q, B + q, B + k); }
  return N * S;
}
const bez = (a, b, c, n) => { const p = []; for (let i = 0; i <= n; i++) { const t = i / n, u = 1 - t; p.push([u * u * a[0] + 2 * u * t * b[0] + t * t * c[0], u * u * a[1] + 2 * u * t * b[1] + t * t * c[1], u * u * a[2] + 2 * u * t * b[2] + t * t * c[2]]); } return p; };

export class Crowns {
  constructor(R) {
    this.R = R; this.dirty = true; this.t = 0; this.mesh = null; this.hull = null; this.shade = null; this.petals = null; this.cards = null; this.trees = [];
    this.mat = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, uniforms: { ...R.U, uHull: { value: 0 }, uCard: { value: 0 } } });
    this.cmat = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, uniforms: { ...R.U, uHull: { value: 0 }, uCard: { value: 1 } }, side: THREE.DoubleSide });
    this.hmat = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, uniforms: { ...R.U, uHull: { value: 1 }, uCard: { value: 0 } }, side: THREE.BackSide });
    this.pmat = new THREE.ShaderMaterial({ vertexShader: PVERT, fragmentShader: PFRAG, uniforms: { ...R.U, uScale: { value: 720 } }, transparent: true, depthWrite: false });
    R.sunCam.layers.enable(1); // the sun sees a plain copy of the crowns, for their shadow on the street
  }
  drop() {
    for (const k of ['mesh', 'hull', 'shade', 'petals', 'cards']) if (this[k]) { this[k].parent.remove(this[k]); this[k].geometry.dispose(); this[k] = null; }
  }
  // which leaves make one tree, which bark is its trunk. Returns true when the set of hidden bark blocks has changed
  analyse() {
    const w = this.R.world, { W, H, D, blocks } = w, WD = W * D, N = blocks.length, seen = new Uint8Array(N), mask = new Uint8Array(N), trees = [], stack = [];
    const isLeaf = (b) => b === KINDS[0] || b === KINDS[1];
    const flood = (i0, ok, each) => { stack.length = 0; stack.push(i0); seen[i0] = 1; while (stack.length) { const i = stack.pop(), y = (i / WD) | 0, r = i - y * WD, z = (r / W) | 0, x = r - z * W; each(i, x, y, z); if (x > 0 && !seen[i - 1] && ok(blocks[i - 1])) { seen[i - 1] = 1; stack.push(i - 1); } if (x < W - 1 && !seen[i + 1] && ok(blocks[i + 1])) { seen[i + 1] = 1; stack.push(i + 1); } if (z > 0 && !seen[i - W] && ok(blocks[i - W])) { seen[i - W] = 1; stack.push(i - W); } if (z < D - 1 && !seen[i + W] && ok(blocks[i + W])) { seen[i + W] = 1; stack.push(i + W); } if (y > 0 && !seen[i - WD] && ok(blocks[i - WD])) { seen[i - WD] = 1; stack.push(i - WD); } if (y < H - 1 && !seen[i + WD] && ok(blocks[i + WD])) { seen[i + WD] = 1; stack.push(i + WD); } } };
    const nb = [1, -1, W, -W, WD, -WD];
    for (let i = 0; i < N; i++) if (!seen[i] && isLeaf(blocks[i])) {
      const tree = { pts: [], kind: blocks[i] === KINDS[0] ? 0 : 1, trunks: [] }, touch = [];
      flood(i, isLeaf, (j, x, y, z) => { tree.pts.push(x + 0.5, y + 0.5, z + 0.5); for (const d of nb) { const k = j + d; if (k >= 0 && k < N && blocks[k] === BARK && !seen[k]) touch.push(k); } });
      for (const k of touch) if (!seen[k]) { const tr = { n: 0, minY: 1e9, maxY: 0, base: [0, 0, 0, 0] , cells: [] }; flood(k, (b) => b === BARK, (j, x, y, z) => { mask[j] = 1; tr.n++; tr.cells.push(x, y, z); if (y < tr.minY) tr.minY = y; if (y > tr.maxY) tr.maxY = y; }); for (let q = 0; q < tr.cells.length; q += 3) if (tr.cells[q + 1] === tr.minY) { tr.base[0] += tr.cells[q] + 0.5; tr.base[2] += tr.cells[q + 2] + 0.5; tr.base[3]++; } tr.base[0] /= tr.base[3]; tr.base[2] /= tr.base[3]; tr.base[1] = tr.minY; tree.trunks.push(tr); }
      if (tree.kind === 1 && !tree.trunks.length) continue;
      if (tree.kind === 1) for (let q = 0; q < tree.pts.length; q += 3) mask[Math.floor(tree.pts[q]) + W * Math.floor(tree.pts[q + 2]) + WD * Math.floor(tree.pts[q + 1])] = 1;
      trees.push(tree);
    }
    let changed = !MASK.m || MASK.m.length !== N; if (!changed) for (let i = 0; i < N; i++) if (MASK.m[i] !== mask[i]) { changed = true; break; }
    MASK.m = mask; MASK.W = W; MASK.WD = WD; this.trees = trees; this.world = w; return changed;
  }
  build() {
    const R = this.R, w = R.world; this.drop(); this.dirty = false; this.cardTris = 0; if (!w) return;
    if (this.world !== w) this.analyse();
    const low = R.qualityName === 'low', out = { pos: [], nor: [], idx: [] }, per = [], seeds = []; let hullEnd = 0;
    const lit = (x, y, z) => { const l = w.sampleLight(x, y, z); return [(l & 15) / 15, ((l >> 4) & 15) / 15, ((l >> 8) & 15) / 15, (l >> 12) / 15]; };
    const tuftsLater = [], cardsAt = [];
    for (const [ti, T] of this.trees.entries()) {
      const P = T.pts, n = P.length / 3; let cx = 0, cy = 0, cz = 0, y0 = 1e9, y1 = 0; for (let i = 0; i < n; i++) { cx += P[i * 3]; cy += P[i * 3 + 1]; cz += P[i * 3 + 2]; y0 = Math.min(y0, P[i * 3 + 1]); y1 = Math.max(y1, P[i * 3 + 1]); } cx /= n; cy /= n; cz /= n;
      const heart = [cx, cy - 0.35 * (y1 - y0) - 0.5, cz]; // the tree is lit as if it were one round thing with its middle here
      // three to five masses: pull the leaves into groups, farthest first
      const K = Math.max(1, Math.min(n < 14 ? 1 : 7, Math.round(n / 85) + (n > 40 ? 2 : 0))), C = [[P[0], P[1], P[2]]], own = new Uint8Array(n);
      { let b = 0; for (let i = 1; i < n; i++) if (P[i * 3 + 1] > P[b * 3 + 1]) b = i; C[0] = [P[b * 3], P[b * 3 + 1], P[b * 3 + 2]]; }
      while (C.length < K) { let best = 0, bd = -1; for (let i = 0; i < n; i++) { let d = 1e9; for (const c of C) d = Math.min(d, (P[i * 3] - c[0]) ** 2 + ((P[i * 3 + 1] - c[1]) * 1.5) ** 2 + (P[i * 3 + 2] - c[2]) ** 2); if (d > bd) { bd = d; best = i; } } C.push([P[best * 3], P[best * 3 + 1], P[best * 3 + 2]]); }
      let S = [];
      for (let it = 0; it < 6; it++) {
        S = C.map(() => [0, 0, 0, 0, 0, 0, 0]);
        for (let i = 0; i < n; i++) { let b = 0, bd = 1e9; for (let k = 0; k < C.length; k++) { const d = (P[i * 3] - C[k][0]) ** 2 + ((P[i * 3 + 1] - C[k][1]) * 1.5) ** 2 + (P[i * 3 + 2] - C[k][2]) ** 2; if (d < bd) { bd = d; b = k; } } own[i] = b; const s = S[b]; s[0]++; for (let a = 0; a < 3; a++) { s[1 + a] += P[i * 3 + a]; s[4 + a] += P[i * 3 + a] ** 2; } }
        for (let k = 0; k < C.length; k++) if (S[k][0]) C[k] = [S[k][1] / S[k][0], S[k][2] / S[k][0], S[k][3] / S[k][0]];
      }
      const masses = [];
      for (let k = 0; k < C.length; k++) {
        const s = S[k]; if (!s[0]) continue; const c = C[k], sd = [0, 1, 2].map((a) => Math.sqrt(Math.max(0, s[4 + a] / s[0] - c[a] * c[a])));
        const r = [Math.max(0.62, sd[0] * 1.6 + 0.3), Math.max(0.6, sd[1] * 1.75 + 0.3), Math.max(0.62, sd[2] * 1.6 + 0.3)], seed = hash(ti * 7 + 1, k * 13 + 3, n), o = [c[0] - heart[0], c[1] - heart[1], c[2] - heart[2]], ol = Math.hypot(...o) || 1;
        const L = lit(c[0] + o[0] / ol * (r[0] + 1), c[1] + r[1] + 0.6, c[2] + o[2] / ol * (r[2] + 1)), v0 = out.pos.length / 3;
        const big = r[0] + r[2] > 5; const Lw = lit(c[0], c[1] - r[1] * 0.62 - 1.2, c[2]); per.push([mass(out, c, r, seed, big ? 14 : 11, big ? 8 : 6), null, L, seed, 0.6, 0, T.kind, heart, Lw]);
        masses.push({ c, r, seed, L, Lw, ti, kind: T.kind, heart, share: (r[0] + r[2]) * (r[0] + r[2]) });
        // tufts at the rim, most of them just proud of the mass, a few away from it on a twig
        const nt = n < 14 ? 3 : Math.min(low ? 6 : 11, 3 + Math.round((r[0] + r[2]) * 1.3));
        for (let j = 0; j < nt; j++) { const h = hash(ti + j * 5, k * 3 + j, 77), h2 = hash(j * 11, ti, k + 5), h3 = hash(k, j * 7 + 1, ti * 3), a = h * 6.283, e = -0.35 + h2 * 1.25, ce = Math.cos(e), d = [Math.cos(a) * ce, Math.sin(e), Math.sin(a) * ce], far = h3 > 0.72 ? 1.3 + h * 0.25 : 0.9 + h3 * 0.2;
          tuftsLater.push({ p: [c[0] + d[0] * r[0] * far, c[1] + d[1] * r[1] * far * (d[1] < 0 ? 0.62 : 1), c[2] + d[2] * r[2] * far], r: (0.5 + 0.2 * (r[0] + r[2]) * h2) * (n < 14 ? 0.5 : 1), seed: h, L, kind: T.kind, heart, from: far > 1.25 ? [c[0] + d[0] * r[0] * 0.8, c[1] + d[1] * r[1] * 0.5, c[2] + d[2] * r[2] * 0.8] : null, low: d[1] < 0.5 }); }
      }
      if (!low && n >= 14) cardsAt.push(masses);
      // the trunk: up from its foot with a lean, forking below the crown into limbs that go into the nearest masses
      for (const [qi, tr] of T.trunks.entries()) {
        if (tr.minY > y0 - 2.5) continue; // a loose piece of branch up in the leaves: hidden, and the limbs drawn here stand for it
        const B = tr.base, top = Math.max(B[1] + 1.5, Math.min(y0 + 1.2, tr.maxY + 1)), hgt = top - B[1], h = hash(ti, qi, 5), lean = [(h - 0.5) * 1.8, 0, (hash(qi, ti, 9) - 0.5) * 1.8];
        const fork = [B[0] + lean[0], B[1] + hgt * 0.6, B[2] + lean[2]], L = [[2, 2], [-2, -2], [2, -2], [-2, 2]].map(([dx, dz]) => lit(fork[0] + dx, fork[1], fork[2] + dz)).sort((p, q) => q[0] + q[1] - p[0] - p[1])[0], thick = Math.min(0.85, 0.42 + tr.base[3] * 0.06 + Math.cbrt(n) * 0.03);
        const pts = [[B[0], B[1], B[2]], [B[0], B[1] + 0.25, B[2]], ...bez([B[0], B[1] + 0.6, B[2]], [B[0] - lean[0] * 0.6, B[1] + hgt * 0.4, B[2] - lean[2] * 0.6], fork, 4)];
        const v0 = out.pos.length / 3; per.push([tube(out, pts, thick, thick * 0.62, low ? 6 : 8), null, L, h, 0, 0, 2, fork]);
        for (let k = 0; k < (low ? 6 : 8); k++) { const i = (v0 + k) * 3; out.pos[i] = B[0] + (out.pos[i] - B[0]) * 1.7; out.pos[i + 2] = B[2] + (out.pos[i + 2] - B[2]) * 1.7; } // the foot spreads
        per.push([mass(out, [B[0], B[1] + 0.02, B[2]], [1.8, 0.4, 1.8], h * 3 + 1, 8, 4), null, L, h, 0, 0, 2, fork]); // the roots lift the ground a little
        const near = masses.map((m) => [Math.hypot(m.c[0] - fork[0], m.c[2] - fork[2]), m]).sort((a, b) => a[0] - b[0]).slice(0, 3);
        for (const [d, m] of near) { const mid = [(fork[0] + m.c[0]) / 2 + (m.c[2] - fork[2]) * 0.12, fork[1] + (m.c[1] - fork[1]) * 0.2 + d * 0.08, (fork[2] + m.c[2]) / 2 - (m.c[0] - fork[0]) * 0.12]; per.push([tube(out, bez(fork, mid, [m.c[0], m.c[1] - m.r[1] * 0.2, m.c[2]], 4), thick * 0.55, 0.1, 5), null, L, h, 0.1, 0, 2, fork]); }
      }
    }
    hullEnd = out.idx.length; // the line goes round masses, trunk and limbs; not round every tuft
    for (const t of tuftsLater) {
      if (t.from) per.push([tube(out, [t.from, [(t.from[0] + t.p[0]) / 2, (t.from[1] + t.p[1]) / 2 - 0.15, (t.from[2] + t.p[2]) / 2], t.p], 0.05, 0.02, 3), null, t.L, t.seed, 0.6, 1, 2, t.heart]);
      per.push([mass(out, t.p, [t.r, t.r * 0.8, t.r], t.seed * 9, 6, 3), null, t.L, t.seed, 1.5, 1, t.kind, t.heart]);
      if (t.kind === 0 && t.low) seeds.push([t.p[0], t.p[1] - t.r * 0.5, t.p[2], t.seed, hash(seeds.length, 3, 1), hash(seeds.length, 7, 2), t.L]);
    }
    if (!per.length) return;
    const nv = out.pos.length / 3, aOut = new Float32Array(nv * 3), aLit = new Uint8Array(nv * 4), aPuff = new Float32Array(nv * 4); let v = 0;
    const aLow = new Uint8Array(nv * 4);
    for (const [n, , L, seed, sway, small, kind, heart, Lw] of per) for (let i = 0; i < n; i++, v++) { aLow.set((Lw || L).map((x) => Math.round(x * 255)), v * 4); aOut[v * 3] = out.pos[v * 3] - heart[0]; aOut[v * 3 + 1] = out.pos[v * 3 + 1] - heart[1]; aOut[v * 3 + 2] = out.pos[v * 3 + 2] - heart[2]; aLit.set(L.map((x) => Math.round(x * 255)), v * 4); aPuff.set([seed, sway, small, kind], v * 4); }
    const A = { position: new THREE.BufferAttribute(new Float32Array(out.pos), 3), normal: new THREE.BufferAttribute(new Float32Array(out.nor), 3), aOut: new THREE.BufferAttribute(aOut, 3), aLit: new THREE.BufferAttribute(aLit, 4, true), aPuff: new THREE.BufferAttribute(aPuff, 4), aLow: new THREE.BufferAttribute(aLow, 4, true), aCard: new THREE.BufferAttribute(new Float32Array(nv * 2), 2),
      aDat: new THREE.BufferAttribute(new Uint8Array(nv * 4), 4), aNor: new THREE.BufferAttribute(new Int8Array(nv * 4), 4) }; // the last two are what the sun's depth picture reads
    const geo = (idx) => { const g = new THREE.BufferGeometry(); for (const k in A) g.setAttribute(k, A[k]); g.setIndex(new THREE.BufferAttribute(idx, 1)); g.computeBoundingSphere(); return g; };
    const all = new Uint32Array(out.idx), g = geo(all), gh = geo(all.slice(0, hullEnd));
    this.mesh = new THREE.Mesh(g, this.mat); this.mesh.matrixAutoUpdate = false; R.scene.add(this.mesh);
    this.hull = new THREE.Mesh(gh, this.hmat); this.hull.matrixAutoUpdate = false; R.scene.add(this.hull);
    this.shade = new THREE.Mesh(geo(all), R.matDepth); this.shade.matrixAutoUpdate = false; this.shade.layers.set(1); R.worldGroup.add(this.shade);
    this.tris = (out.idx.length + hullEnd) / 3;
    // near the eye: a few hundred small sprays of blossom lying on each tree, more of them round the rim and on the up and out side
    if (cardsAt.length) {
      let total = 0; const plan = cardsAt.map((ms) => { let sh = 0; for (const m of ms) sh += m.share; const want = Math.min(1100, 120 + Math.round(sh * 6)); total += want; return [ms, sh, want]; }), scale = Math.min(1, 7000 / total);
      const cp = [], cn = [], co = [], cl = [], cw = [], cf = [], cc = [], ci = []; let q = 0;
      for (const [ms, sh, want] of plan) for (const m of ms) {
        const { c, r, seed, heart } = m, s1 = seed * 17, s2 = seed * 31, s3 = seed * 47, num = Math.round(want * scale * m.share / sh), o = [c[0] - heart[0], c[1] - heart[1] + 2, c[2] - heart[2]], ol = Math.hypot(...o) || 1;
        for (let j = 0, tries = 0; j < num && tries < num * 8; tries++) {
          const h1 = hash(tries, m.ti * 3 + 1, 11 + (seed * 997 | 0)), h2 = hash(tries * 3 + 1, 5, m.ti + (seed * 577 | 0)), h3 = hash(7, tries * 5 + 2, m.ti * 13 + (seed * 331 | 0)), sy = -0.45 + 1.45 * h2, ca = Math.sqrt(Math.max(0, 1 - sy * sy)), b = h1 * 6.28318, d = [ca * Math.cos(b), sy, ca * Math.sin(b)];
          const rim = 1 - Math.min(1, Math.abs(sy - 0.05) / 0.45), sun = Math.max(0, (d[0] * o[0] + d[1] * o[1] + d[2] * o[2]) / ol); if (h3 > 0.2 + 0.45 * rim + 0.45 * sun) continue;
          const w = 1 + 0.11 * Math.sin(d[0] * 4.2 + s1) + 0.1 * Math.sin(d[1] * 5 + s2) + 0.09 * Math.sin(d[2] * 4.6 + s3) + 0.06 * Math.sin((d[0] - d[2]) * 9 + s1), t = Math.min(1, Math.max(0, (d[1] + 0.55) / 0.8)), fy = 0.62 + 0.38 * t * t * (3 - 2 * t);
          const nq = [d[0] / r[0], d[1] / (r[1] * 0.8), d[2] / r[2]], nl = Math.hypot(...nq) || 1, nx = nq[0] / nl, ny = nq[1] / nl, nz = nq[2] / nl, lift = 0.04 + 0.1 * h3, P = [c[0] + d[0] * r[0] * w + nx * lift, c[1] + d[1] * r[1] * w * fy + ny * lift, c[2] + d[2] * r[2] * w + nz * lift];
          let inside = false; for (const k of ms) if (k !== m) { const e = ((P[0] - k.c[0]) / k.r[0]) ** 2 + ((P[1] - k.c[1]) / k.r[1]) ** 2 + ((P[2] - k.c[2]) / k.r[2]) ** 2; if (e < 0.85) { inside = true; break; } } if (inside) continue;
          // the card lies on the surface, tipped a little so that at the rim it stands proud of the line
          const tl = Math.hypot(nz, nx) || 1, T1 = [nz / tl, 0, -nx / tl], B1 = [ny * T1[2] - nz * T1[1], nz * T1[0] - nx * T1[2], nx * T1[1] - ny * T1[0]], tip = (h1 - 0.5) * 0.9, tip2 = (h2 - 0.5) * 0.9, size = 0.13 + 0.3 * h3 * (0.7 + 0.3 * rim);
          const U = [T1[0] + nx * tip, T1[1] + ny * tip, T1[2] + nz * tip], V = [B1[0] + nx * tip2, B1[1] + ny * tip2, B1[2] + nz * tip2];
          for (const [a, bb] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const X = P[0] + (U[0] * a + V[0] * bb) * size, Y = P[1] + (U[1] * a + V[1] * bb) * size, Z = P[2] + (U[2] * a + V[2] * bb) * size; cp.push(X, Y, Z); cn.push(nx, ny, nz); co.push(X - heart[0], Y - heart[1], Z - heart[2]); cl.push(...m.L.map((x) => Math.round(x * 255))); cw.push(...m.Lw.map((x) => Math.round(x * 255))); cf.push(h1, 1, 1, m.kind); cc.push(a, bb); }
          ci.push(q, q + 1, q + 2, q, q + 2, q + 3); q += 4; j++;
        }
      }
      if (q) {
        const cg = new THREE.BufferGeometry(); cg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(cp), 3)); cg.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(cn), 3)); cg.setAttribute('aOut', new THREE.BufferAttribute(new Float32Array(co), 3));
        cg.setAttribute('aLit', new THREE.BufferAttribute(new Uint8Array(cl), 4, true)); cg.setAttribute('aLow', new THREE.BufferAttribute(new Uint8Array(cw), 4, true)); cg.setAttribute('aPuff', new THREE.BufferAttribute(new Float32Array(cf), 4)); cg.setAttribute('aCard', new THREE.BufferAttribute(new Float32Array(cc), 2));
        cg.setIndex(new THREE.BufferAttribute(new Uint32Array(ci), 1)); cg.computeBoundingSphere(); this.cards = new THREE.Mesh(cg, this.cmat); this.cards.matrixAutoUpdate = false; R.scene.add(this.cards); this.cardTris = ci.length / 3;
      }
    }
    // petals
    const want = Math.min(seeds.length, R.reduced ? 0 : Math.round((R.Q.petals || 200) * 0.3)), at = (x, y, z) => w.get(x, y, z);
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
      // most changes to the street touch no leaf and no bark: look first, it costs a thousandth of the rebuild
      this.t = now; const b = this.R.world.blocks; let sig = 0; for (let i = 0; i < b.length; i++) { const v = b[i]; if (v === KINDS[0] || v === KINDS[1] || v === BARK) sig = (Math.imul(sig, 31) + i * 4 + (v === KINDS[0] ? 1 : v === BARK ? 2 : 0)) | 0; }
      if (sig !== this.sig || !this.mesh || this.world !== this.R.world) { this.sig = sig; if (this.analyse()) this.R.world.markAll(); this.build(); } else this.dirty = false;
    }
    this.pmat.uniforms.uScale.value = this.R.petals ? this.R.petals.material.uniforms.uScale.value : 720;
  }
  dispose() { this.drop(); this.mat.dispose(); this.hmat.dispose(); this.cmat.dispose(); this.pmat.dispose(); MASK.m = null; }
}
