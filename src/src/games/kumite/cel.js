// NEON KUMITE · cel and ink. Draws a sculpted, posed body the way a film's paint department would: two flat tones with a crisp edge, a third for the deepest
// fold, one light for everybody (with real cast shadows), a rim from the scene behind, and a line that swells on the dark side and thins out in the light.
// One small WebGL canvas serves every fighter and every portrait; the result is stamped into the 2D picture.
import { open } from './pack.js';
import { NBONE } from './skel.js';
const SHADOW = 1024;
const VS = `#version 300 es
precision highp float; precision highp int;
layout(location=0) in vec3 aP; layout(location=1) in vec3 aN; layout(location=2) in vec4 aM; layout(location=3) in vec4 aB; layout(location=4) in vec4 aW;
uniform vec4 uB[${NBONE * 3}]; uniform vec4 uView; uniform vec4 uL; uniform vec4 uLine; uniform vec3 uKey; uniform vec3 uSx; uniform vec3 uSy; uniform float uFree; uniform float uMode; uniform vec3 uC;
out vec3 vN; out vec4 vM; out vec3 vS; out vec3 vR; out vec3 vP; out vec3 vH;
void main(){
  vec3 p = aP, n = aN;
  if (uFree < 0.5) { ivec3 b = ivec3(aB.xyz + 0.5) * 3; vec4 h = vec4(aP, 1.0); vec3 q = vec3(0.0), m = vec3(0.0);
    for (int i = 0; i < 3; i++) { float w = i == 0 ? aW.x : i == 1 ? aW.y : aW.z; int k = i == 0 ? b.x : i == 1 ? b.y : b.z; q += w * vec3(dot(uB[k], h), dot(uB[k + 1], h), dot(uB[k + 2], h)); m += w * vec3(dot(uB[k].xyz, aN), dot(uB[k + 1].xyz, aN), dot(uB[k + 2].xyz, aN)); }
    p = q; n = normalize(m); }
  vN = n; vM = aM * vec4(1.0, 1.0 / 255.0, 0.01, 1.0); vR = aP; vP = p; vH = vec3(dot(uB[12].xyz, aP - uC), dot(uB[13].xyz, aP - uC), dot(uB[14].xyz, aP - uC)); vS = vec3(dot(p, uSx) * uL.x + uL.y, dot(p, uSy) * uL.x + uL.z, dot(p, uKey) * uL.w);
  if (uMode > 1.5) { gl_Position = vec4(vS.x, vS.y, -vS.z, 1.0); return; }
  float z = p.z; vec2 s = vec2(p.x, p.y - z * 0.17); s += (s - vec2(0.0, 96.0)) * z * 0.0021; // a long lens: things that come at you grow a little
  if (uMode > 0.5) { // ink: the back of the body, a little larger, pushed away from the light
    vec2 d = vec2(n.x, n.y - n.z * 0.17); float l = length(d); d = l > 0.001 ? d / l : vec2(0.0); float a = dot(d, uKey.xy); float wob = 0.78 + 0.34 * sin(aP.x * 0.31 + aP.y * 0.23) * sin(aP.y * 0.19 - aP.z * 0.27 + 1.7);
    float w = uLine.x * aM.z * 0.01 * clamp(0.74 - a * 0.62, 0.16, 1.4) * wob * (1.0 + z * 0.006) + uLine.y; s += d * w; z -= uLine.z; }
  gl_Position = vec4(s.x * uView.x + uView.z, s.y * uView.y + uView.w, -z / 400.0, 1.0);
}`;
const FS = `#version 300 es
precision highp float; precision highp int; precision highp sampler2DShadow;
in vec3 vN; in vec4 vM; in vec3 vS; in vec3 vR; in vec3 vP; in vec3 vH; out vec4 o;
uniform vec3 uKey; uniform vec3 uRim; uniform vec4 uRimC; uniform vec3 uCol[48]; uniform vec4 uKind[16]; uniform vec3 uAmb; uniform vec3 uGlow; uniform float uMode; uniform vec4 uHead; uniform sampler2DShadow uSh; uniform sampler2D uFace; uniform vec4 uTone; uniform vec4 uLine; uniform vec3 uLit; uniform vec4 uBounce; uniform vec4 uTip;
float edge(float a, float x){ float w = max(fwidth(x), 0.0005) * 0.75; return smoothstep(a - w, a + w, x); }
void main(){
  if (uMode > 1.5) { o = vec4(1.0); return; }
  int m = int(vM.x + 0.5); vec3 base = uCol[m * 3], shade = uCol[m * 3 + 1], ink = uCol[m * 3 + 2]; vec4 K = uKind[m]; // K: gloss, rim, face, metal
  if (uMode > 0.5) { o = vec4(ink, 1.0); return; }
  if (K.x > 0.05 && uTip.a > 0.0) { float t = (vR.y - uHead.y) / uHead.z + 0.07 * sin(vR.x * 1.7 + vR.z * 1.1); float f = smoothstep(-0.35, -1.25, t) * uTip.a; base = mix(base, uTip.rgb, f); shade = mix(shade, uTip.rgb * 0.5, f); } // the hair takes a second colour toward its tips
  vec3 n = normalize(vN); if (!gl_FrontFacing) n = -n; float ao = vM.y; vec3 ns = n; if (K.z > 0.5) { ns = normalize(mix(n, normalize(vH * vec3(1.0, 0.8, 1.0)), 0.9)); ao = 0.0; }
  float tone = K.z > 0.5 ? uTone.x * 0.35 : uTone.x; vec3 sp = vec3(vS.xy * 0.5 + 0.5, 0.5 - 0.5 * vS.z - 0.0035); float shade0 = 0.0; for (int i = 0; i < 4; i++) shade0 += texture(uSh, sp + vec3(i < 2 ? -0.0006 : 0.0006, (i == 0 || i == 2) ? -0.0006 : 0.0006, 0.0)); shade0 *= 0.25;
  if (K.z > 0.5) shade0 = 1.0; // the shadow of hair on the face is drawn with the face
  float d = dot(ns, uKey); float l = min(d - ao * uTone.y, (shade0 - 0.5) * 0.9 + 0.02 + tone); float lit = edge(tone, l);
  float deep = max(edge(uTone.z, ao), 0.0) * (1.0 - lit * 0.75) ; deep = max(deep, (1.0 - lit) * edge(0.62, -d) * 0.7);
  float under = edge(0.42, -n.y + 0.16 * dot(n.xy, -uRim.xy)) * (1.0 - lit) * (1.0 - ao * 0.8) * smoothstep(150.0, 20.0, vP.y) * step(K.z, 0.5); // the wet street answers from below
  base *= uLit; vec3 sh = shade * uAmb; sh = mix(sh, base * uBounce.rgb + uBounce.rgb * 0.12, under * uBounce.a * 1.6); vec3 c = mix(sh, base, lit); c = mix(c, sh * vec3(0.55, 0.5, 0.62), deep * 0.85);
  if (K.w > 0.5) { float r = reflect(vec3(0.0, 0.0, -1.0), n).y; float band = edge(0.30, r) * (1.0 - edge(0.62, r)); c = mix(c, base * 1.32 + 0.12, band * (0.35 + 0.65 * lit)); c = mix(c, sh * 0.5, edge(0.35, -r) * 0.8); }
  if (K.x > 0.05) { vec3 q = normalize(vH); float s1 = sin(vR.x * 1.9 + vR.z * 1.3), s2 = sin(vR.x * 0.7 - vR.z * 0.9 + 1.0); float up = q.y - 0.62 - 0.018 * s1 - 0.03 * abs(fract(atan(q.x, q.z) * 4.5) - 0.5); float wid = (0.04 + 0.012 * s2) * smoothstep(-0.2, 0.5, dot(q, normalize(uKey + vec3(0.0, 0.0, 0.6)))); float band = edge(0.0, wid - abs(up)) * step(0.02, wid); c = mix(c, uGlow, band * lit * step(ao, 0.7) * 0.85); }
  else if (K.x > 0.0) { vec3 h = normalize(uKey + vec3(0.0, 0.25, 1.0)); float g = dot(n, h) + 0.05 * sin(vR.x * 2.1 + vR.z * 1.7) ; c = mix(c, uGlow, edge(1.0 - K.x, g) * lit * step(ao, 0.7)); }
  if (K.z > 0.5) { vec2 uv = (vR.xy - uHead.xy) / uHead.z; vec4 t = texture(uFace, vec2(0.5 + uv.x * 0.5, 0.45 - uv.y * 0.5 + 0.0)); float f = smoothstep(0.05, 0.3, vN.z * 0.0 + (vR.z - uHead.w)); t *= f; vec3 lt = mix(uAmb * 0.86, uLit, lit); c = c * (1.0 - t.a) + t.rgb * lt; }
  float side = dot(normalize(vec2(n.x, n.y) + 0.0001), uRim.xy), thin = length(n.xy); float rim = edge(K.x > 0.05 ? 0.962 : 0.945 - 0.04 * K.y, thin) * edge(0.35, side) * K.y * (1.0 - ao * 0.9);
  c = mix(c, mix(base, vec3(1.0), 0.25) * uRimC.rgb * 1.15 + uRimC.rgb * 0.25, clamp(rim * uRimC.a, 0.0, 1.0));
  o = vec4(clamp(c, 0.0, 1.0), 1.0);
}`;
const hex = (h) => { const n = parseInt(h.slice(1), 16); return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255]; };

let GLX = null; // one context, made when first asked for
export function cel() {
  if (GLX) return GLX.dead ? null : GLX;
  const c = document.createElement('canvas'); const gl = c.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: true, preserveDrawingBuffer: true, powerPreference: 'high-performance' }); if (!gl) { GLX = { dead: true }; return null; }
  const X = GLX = { c, gl, meshes: {}, lost: 0 };
  const start = () => {
    const sh = (t, s) => { const q = gl.createShader(t); gl.shaderSource(q, s); gl.compileShader(q); if (!gl.getShaderParameter(q, gl.COMPILE_STATUS) && !gl.isContextLost()) console.warn('kumite shader', gl.getShaderInfoLog(q)); return q; };
    const p = X.p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(p); gl.useProgram(p); X.u = {}; for (const n of ['uB', 'uView', 'uL', 'uLine', 'uKey', 'uSx', 'uSy', 'uFree', 'uMode', 'uRim', 'uRimC', 'uCol', 'uKind', 'uAmb', 'uGlow', 'uHead', 'uSh', 'uFace', 'uTone', 'uC', 'uLit', 'uBounce', 'uTip']) X.u[n] = gl.getUniformLocation(p, n);
    X.st = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, X.st); gl.texImage2D(gl.TEXTURE_2D, 0, gl.DEPTH_COMPONENT24, SHADOW, SHADOW, 0, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, null); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE], [gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    X.fb = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, X.fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, X.st, 0); gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    X.dyn = { vb: gl.createBuffer(), ib: gl.createBuffer(), va: gl.createVertexArray() }; layout(gl, X.dyn); gl.enable(gl.DEPTH_TEST); gl.uniform1i(X.u.uSh, 0); gl.uniform1i(X.u.uFace, 1); X.meshes = {};
  };
  c.addEventListener('webglcontextlost', (e) => { e.preventDefault(); X.lost = 1; }); c.addEventListener('webglcontextrestored', () => { X.lost = 0; start(); }); start(); return X;
}
const STRIDE = 36; // float3 position, byte4 normal, byte4 material, byte4 bones, float3 weights
function layout(gl, m) { gl.bindVertexArray(m.va); gl.bindBuffer(gl.ARRAY_BUFFER, m.vb); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, m.ib); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, STRIDE, 0); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 3, gl.BYTE, true, STRIDE, 12); gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 4, gl.UNSIGNED_BYTE, false, STRIDE, 16); gl.enableVertexAttribArray(3); gl.vertexAttribPointer(3, 4, gl.UNSIGNED_BYTE, false, STRIDE, 20); gl.enableVertexAttribArray(4); gl.vertexAttribPointer(4, 3, gl.FLOAT, false, STRIDE, 24); gl.bindVertexArray(null); }

// ---------------------------------------------------------------- opening a pack written by the sculptor
export function unpack(J) { // the packed body (pack.js) → one vertex and one index buffer with ranges
  const O = open(J), names = Object.keys(O); let N = 0, T = 0; for (const k of names) { N += O[k].n; T += O[k].t; } const vb = new ArrayBuffer(N * STRIDE), f = new Float32Array(vb), i8 = new Int8Array(vb), u8 = new Uint8Array(vb), ib = new Uint32Array(T), at = {}; let v0 = 0, t0 = 0;
  for (const k of names) { const { n, t, I, P, N: M, A } = O[k];
    for (let j = 0; j < n; j++) { const o = (v0 + j) * STRIDE, w = o >> 2, q = j * 8; f[w] = P[j * 3] / 56; f[w + 1] = P[j * 3 + 1] / 56; f[w + 2] = P[j * 3 + 2] / 56; let a = M[j * 2] / 127.5 - 1, c = M[j * 2 + 1] / 127.5 - 1; const e = 1 - Math.abs(a) - Math.abs(c); if (e < 0) { const p = (1 - Math.abs(c)) * (a >= 0 ? 1 : -1), r = (1 - Math.abs(a)) * (c >= 0 ? 1 : -1); a = p; c = r; } const l = Math.hypot(a, c, e) || 1; i8[o + 12] = (a / l) * 127; i8[o + 13] = (c / l) * 127; i8[o + 14] = (e / l) * 127; u8[o + 16] = A[q]; u8[o + 17] = A[q + 1] * 17; u8[o + 18] = A[q + 2] * 5; u8[o + 20] = A[q + 3]; u8[o + 21] = A[q + 4]; u8[o + 22] = A[q + 5]; const w0 = A[q + 6] / 31, w1 = A[q + 7] / 31; f[w + 6] = w0; f[w + 7] = w1; f[w + 8] = Math.max(0, 1 - w0 - w1); }
    for (let j = 0; j < t; j++) ib[t0 + j] = I[j] + v0; at[k] = [t0, t]; v0 += n; t0 += t; }
  return twins({ vb, ib, at }, J.twin || [], J.swap);
}
// a left side for every part that was only sculpted on the right
function twins(D, list, swap) { const L = list.filter((k) => D.at[k]); if (!L.length) return D; const u32 = D.ib, add = L.reduce((a, k) => a + D.at[k][1], 0); const ib = new Uint32Array(u32.length + add); ib.set(u32); const map = new Map(), at = D.at; let t = u32.length; const N = D.vb.byteLength / STRIDE; const src = [];
  for (const k of L) { const [s, n] = at[k]; at[k.slice(0, -1) + 'L'] = [t, n]; for (let i = 0; i < n; i += 3) for (const j of [0, 2, 1]) { const v = u32[s + i + j]; let q = map.get(v); if (q === undefined) { q = N + src.length; src.push(v); map.set(v, q); } ib[t++] = q; } }
  const vb = new ArrayBuffer((N + src.length) * STRIDE), u8 = new Uint8Array(vb), i8 = new Int8Array(vb), f = new Float32Array(vb); u8.set(new Uint8Array(D.vb)); src.forEach((v, i) => { const o = (N + i) * STRIDE; u8.copyWithin(o, v * STRIDE, (v + 1) * STRIDE); if (swap && swap[u8[o + 16]] != null) u8[o + 16] = swap[u8[o + 16]]; f[o >> 2] *= -1; i8[o + 12] = -i8[o + 12]; for (let b = 20; b < 23; b++) { const q = u8[o + b]; u8[o + b] = q < 5 ? q : q < 17 ? q + 12 : q - 12; } }); return { vb, ib, at }; }
function meshOf(X, id, D) { let m = X.meshes[id]; if (m) return m; const gl = X.gl; m = X.meshes[id] = { vb: gl.createBuffer(), ib: gl.createBuffer(), va: gl.createVertexArray(), at: D.at }; layout(gl, m); gl.bindVertexArray(null); gl.bindBuffer(gl.ARRAY_BUFFER, m.vb); gl.bufferData(gl.ARRAY_BUFFER, D.vb, gl.STATIC_DRAW); gl.bindVertexArray(m.va); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, D.ib, gl.STATIC_DRAW); gl.bindVertexArray(null); return m; }

// loose cloth is built fresh for each drawing: points as [x, y, z, nx, ny, nz, material, cavity, line], triangles as indices
export function makeSoup(n = 3000, t = 15000) { const vb = new ArrayBuffer(n * STRIDE); const S = { vb, f: new Float32Array(vb), i8: new Int8Array(vb), u8: new Uint8Array(vb), ib: new Uint32Array(t), n: 0, t: 0 }; S.clear = () => { S.n = S.t = 0; }; S.pt = (p, nn, m, ao = 0, line = 1) => { const o = S.n * STRIDE, w = o >> 2; if (o + STRIDE > vb.byteLength) return S.n - 1; S.f[w] = p[0]; S.f[w + 1] = p[1]; S.f[w + 2] = p[2]; const l = Math.hypot(nn[0], nn[1], nn[2]) || 1; S.i8[o + 12] = (nn[0] / l) * 127; S.i8[o + 13] = (nn[1] / l) * 127; S.i8[o + 14] = (nn[2] / l) * 127; S.u8[o + 16] = m; S.u8[o + 17] = ao * 255; S.u8[o + 18] = line * 100; return S.n++; }; S.tri = (a, b, c) => { if (S.t + 3 > t) return; S.ib[S.t++] = a; S.ib[S.t++] = b; S.ib[S.t++] = c; }; return S; }

// draw one figure. o: { w, h (pixels), k (pixels a unit), ox, oy (root, pixels from the left and top), data, id, bones, parts, soup, look, face, head, key, rimDir, rim, amb, line }
export function paint(o) {
  const X = cel(); if (!X || X.lost || X.gl.isContextLost()) return null; const { gl, u, c } = X; const w = Math.ceil(o.w), h = Math.ceil(o.h);
  if (c.width < w || c.height < h) { c.width = Math.max(c.width, w); c.height = Math.max(c.height, h); }
  const m = meshOf(X, o.id, o.data); gl.useProgram(X.p); gl.uniform4fv(u.uB, o.bones);
  const K = o.key, kl = Math.hypot(...K), L = K.map((v) => v / kl); const up = Math.abs(L[1]) > 0.95 ? [1, 0, 0] : [0, 1, 0]; const cr = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], nr = (a) => { const l = Math.hypot(...a); return a.map((v) => v / l); }; const sx = nr(cr(up, L)), sy = cr(L, sx); const mid = o.mid || [0, 90, 0], R = 1 / 128;
  const dt = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; gl.uniform3fv(u.uKey, L); gl.uniform3fv(u.uSx, sx); gl.uniform3fv(u.uSy, sy); gl.uniform4f(u.uL, R, -dt(mid, sx) * R, -dt(mid, sy) * R, 1 / 400);
  const draw = () => { gl.uniform1f(u.uFree, 0); gl.bindVertexArray(m.va); for (const k of o.parts) { const q = m.at[k]; if (q) gl.drawElements(gl.TRIANGLES, q[1], gl.UNSIGNED_INT, q[0] * 4); } if (o.soup && o.soup.t) { gl.uniform1f(u.uFree, 1); gl.bindVertexArray(X.dyn.va); gl.drawElements(gl.TRIANGLES, o.soup.t, gl.UNSIGNED_INT, 0); } };
  if (o.soup && o.soup.t) { gl.bindVertexArray(X.dyn.va); gl.bindBuffer(gl.ARRAY_BUFFER, X.dyn.vb); gl.bufferData(gl.ARRAY_BUFFER, new Uint8Array(o.soup.vb, 0, o.soup.n * STRIDE), gl.DYNAMIC_DRAW); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, o.soup.ib.subarray(0, o.soup.t), gl.DYNAMIC_DRAW); }
  gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, faceTex(X, o.face)); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, null);
  gl.disable(gl.CULL_FACE); gl.bindFramebuffer(gl.FRAMEBUFFER, X.fb); gl.viewport(0, 0, SHADOW, SHADOW); gl.disable(gl.SCISSOR_TEST); gl.clear(gl.DEPTH_BUFFER_BIT); gl.uniform1f(u.uMode, 2); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1.5, 2); draw(); gl.disable(gl.POLYGON_OFFSET_FILL); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  gl.bindTexture(gl.TEXTURE_2D, X.st); gl.viewport(0, c.height - h, w, h); gl.enable(gl.SCISSOR_TEST); gl.scissor(0, c.height - h, w, h); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
  gl.uniform4f(u.uView, (2 * o.k) / w, (2 * o.k) / h, (2 * o.ox) / w - 1, 1 - (2 * o.oy) / h); const k = o.look; { const q = k.tip ? hex(k.tip) : [0, 0, 0]; gl.uniform4f(u.uTip, q[0], q[1], q[2], k.tip ? 0.85 : 0); } if (!k.u) { k.u = new Float32Array(144); k.kd = new Float32Array(64); k.mats.forEach((q, i) => { k.u.set(hex(q.c), i * 9); k.u.set(hex(q.s), i * 9 + 3); k.u.set(hex(q.i || '#120c1a'), i * 9 + 6); k.kd.set([q.gloss || 0, q.rim == null ? 1 : q.rim, q.face ? 1 : 0, q.metal ? 1 : 0], i * 4); }); } gl.uniform3fv(u.uCol, k.u); gl.uniform4fv(u.uKind, k.kd);
  const rc = hex(o.rim || '#ffb35c'), rd = o.rimDir || [-0.8, 0.6], rl = Math.hypot(...rd); gl.uniform3f(u.uRim, rd[0] / rl, rd[1] / rl, 0); gl.uniform4f(u.uRimC, rc[0], rc[1], rc[2], o.rimK == null ? 1 : o.rimK); gl.uniform3fv(u.uAmb, o.amb || [1, 1, 1]); gl.uniform3fv(u.uLit, o.lit || [1, 1, 1]); gl.uniform4fv(u.uBounce, o.bounce || [0, 0, 0, 0]); gl.uniform3fv(u.uGlow, hex(k.shine || '#8c86a8')); gl.uniform4f(u.uTone, o.tone || 0.12, 0.42, 0.66, 0); gl.uniform4f(u.uLine, o.line || 1, o.hair || 0.1, 0.9, 0); gl.uniform4f(u.uHead, o.head[0], o.head[1], o.head[2], o.head[3]); gl.uniform3f(u.uC, o.head[0], o.head[1] - o.head[2] * 0.12, o.head[3] - o.head[2] * 0.35);
  gl.uniform1f(u.uMode, 0); draw(); gl.enable(gl.CULL_FACE); gl.cullFace(gl.FRONT); gl.uniform1f(u.uMode, 1); draw(); gl.disable(gl.CULL_FACE); gl.bindVertexArray(null); return c;
}
function faceTex(X, F) { // F: { c (canvas), v (version) }
  const gl = X.gl; if (!F) { if (!X.none) { X.none = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, X.none); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4)); } return X.none; }
  if (!X.ft) X.ft = new WeakMap(); let t = X.ft.get(F); if (!t) { t = { x: gl.createTexture(), v: -1 }; X.ft.set(F, t); } if (t.v !== F.v) { t.v = F.v; gl.bindTexture(gl.TEXTURE_2D, t.x); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, F.c); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); } return t.x;
}
