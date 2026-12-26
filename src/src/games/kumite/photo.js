// NEON KUMITE · a fighter who is a set of photographs. Every part of her (chest, hips, sleeves, legs, shoes, hands, three heads) is cut from a picture and laid on a front and a
// back sheet that meet at its own outline: a shallow relief, bent by the same bones as everyone else (rig.js). The file rin.pic holds the sheets, rin-p.webp the pictures and
// rin-pn.webp their fine bumps; both are made by tools/review/art/kumite/photo/bake.py. pbr.js calls paintPhoto between setting up the lamps and finishing the picture.
import { inflate } from './pack.js';
import { BONE as b } from './skel.js';
import { restOf } from './rig.js';
const ROOT = 'media/kumite/', V = '?v=1', STRIDE = 28;

// ---------------------------------------------------------------- shaders. HEAD and VS are those of pbr.js: the same bones, the same lens, the same lamps
const FS = `
in vec3 vP; in vec3 vN; in vec2 vUV; in float vAO; in vec3 vR; in vec3 vT;
layout(location=0) out vec4 oGlow; layout(location=1) out vec4 oCol;
uniform sampler2D uC, uN; uniform sampler2DShadow uSh; uniform vec4 uTint, uTip, uPaint, uMat; uniform vec4 uFrom[4], uTo[4];
// uTint: blink, brow, mouth, corners · uTip: free, second colours, points across and down · uFrom: eyes from, eyes to, mouth from, mouth to · uTo[0]: brows · uTo[1]: corners of the mouth
float sat(float x){ return clamp(x, 0.0, 1.0); }
float dith(){ return fract(52.9829189 * fract(dot(floor(gl_FragCoord.xy), vec2(0.06711056, 0.00583715)))); }
vec3 toSrgb(vec3 c){ c = clamp(c, 0.0, 1.0); return mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c)); }
vec3 paper(vec3 c){ float p = max(c.r, max(c.g, c.b)); if (p > 0.5) { float n = 0.94 - 0.1936 / (p - 0.06); c *= n / p; } return toSrgb(c); } // a photograph keeps its tones; only what would burn out bends over
float shadow(vec3 n, float nl){ if (uShadow.x < 0.5) return 1.0; vec4 q = vec4(vP + n * (uShadow.z * 1.5 + 0.5) * (1.6 - sat(nl)), 1.0); vec3 s = vec3(dot(q, uS0), dot(q, uS1), dot(q, uS2)) * 0.5 + 0.5; s.xy = clamp(s.xy, 0.0, 1.0) * uKey.w; s.z -= 0.0022; float e = uShadow.y * uShadow.w * 1.9, a = 0.0; for (int i = -1; i <= 1; i++) for (int j = -1; j <= 1; j++) a += texture(uSh, s + vec3(float(i) * e, float(j) * e, 0.0)) * (i == 0 ? 2.0 : 1.0) * (j == 0 ? 2.0 : 1.0); return a / 16.0; }
uniform vec4 uLimb[6]; // shoulder, elbow, hand of the right arm, then of the left
float under(vec3 n, vec3 a, vec3 b, float r){ vec3 p = vP + vec3(0.0, 4.0, 1.0), ab = b - a, d = a + ab * sat(dot(p - a, ab) / dot(ab, ab)) - p; float l = length(d) + 0.01; return sat(dot(n, d) / l * 0.8 + 0.2) * sat(r * r * 1.5 / (l * l) - 0.12); } // how much of the light a limb in front takes away
float hill(vec2 d, float r){ return exp(-dot(d, d) / (r * r)); }
void main(){
  bool face = vT.x > -0.999, hair = vT.y > 0.5; vec2 uv = vUV; 
  if (face) { vec2 px = uTip.zw; for (int i = 0; i < 2; i++) { vec2 p = i == 0 ? uTo[0].xy : uTo[0].zw, m = i == 0 ? uTo[1].xy : uTo[1].zw; uv.y -= uTint.y * 7.0 * px.y * hill((vUV - p) / px, 30.0); uv.y += uTint.w * 6.0 * px.y * hill((vUV - m) / px, 26.0); } }
  vec4 t = texture(uC, uv); vec3 base = t.rgb;
  if (face) { vec2 q = (uv - uFrom[0].xy) / uFrom[0].zw; vec4 l = texture(uC, uFrom[1].xy + clamp(q, 0.0, 1.0) * uFrom[1].zw); q = abs(q - 0.5); base = mix(base, l.rgb, l.a * uTint.x * step(max(q.x, q.y), 0.5)); q = (uv - uFrom[2].xy) / uFrom[2].zw; l = texture(uC, uFrom[3].xy + clamp(q, 0.0, 1.0) * uFrom[3].zw); q = abs(q - 0.5); base = mix(base, l.rgb, l.a * uTint.z * step(max(q.x, q.y), 0.5)); }
  float a = t.a, w = max(fwidth(a), 0.02); float cover = hair || face ? sat(a * 1.25 - 0.06) : sat((a - 0.5) / w + 0.5); if (cover < 0.05) discard; if (hair) cover = sat(cover + (dith() - 0.5) * 0.24);
  if (uTip.y > 0.5 && !face && !hair) { float m = (min(base.r * 1.05, base.g) - base.b) / (max(base.r, base.g) + 0.004), l = base.g; base = mix(base, l * vec3(1.42, 0.40, 0.075), smoothstep(0.36, 0.6, m) * smoothstep(0.004, 0.02, l)); }
  vec3 G = normalize(vN), V = normalize(vec3(-vP.x * 0.0021, 0.17 + (96.0 - vP.y) * 0.0021, 1.0)), L = uKey.xyz; if (!gl_FrontFacing) { if (!hair) base = vec3(0.010, 0.010, 0.012); G = -G; }
  vec3 n = G; if (!hair) { vec2 nn = texture(uN, uv).xy * 2.0 - 1.0; vec3 d1 = dFdx(vP), d2 = dFdy(vP); vec2 u1 = dFdx(vUV), u2 = dFdy(vUV); vec3 p2 = cross(d2, G), p1 = cross(G, d1), T = p2 * u1.x + p1 * u2.x, B = p2 * u1.y + p1 * u2.y; float im = inversesqrt(max(max(dot(T, T), dot(B, B)), 1e-20)); n = normalize(G + (T * nn.x + B * nn.y) * im * (face ? 0.35 : 0.7)); }
  // the pictures bring a soft light of their own; the lamp of the place leans on it: bright side, shaded side, and the shadow one limb throws on another
  float lum = dot(base, vec3(0.3, 0.6, 0.1)), top = max(base.r, max(base.g, base.b)), low = min(base.r, min(base.g, base.b)); float jacket = face || hair ? 0.0 : uTip.y > 0.5 ? smoothstep(0.5, 0.7, (base.r - base.b) / (top + 0.004)) * smoothstep(0.03, 0.08, top) : smoothstep(0.36, 0.6, (min(base.r * 1.05, base.g) - base.b) / (top + 0.004)) * smoothstep(0.01, 0.04, lum); float white = smoothstep(0.30, 0.62, lum) * (1.0 - smoothstep(0.12, 0.30, 1.0 - low / (top + 0.01)));
  float nl = dot(n, L), gl = dot(G, L), sh = shadow(G, gl), k = sat(nl * 0.66 + 0.34); if (face) { k = mix(k, sat(gl * 0.5 + 0.5), 0.6 * (1.0 - white)); sh = mix(1.0, sh, 0.72); } if (hair) k = 0.75;
  // what the drawing cannot know: a forearm before the chest, a chin over a collar, the brim over a brow, a hem over a belt all keep light away
  float trunk = 1.0 - smoothstep(15.0, 21.0, abs(vR.x)), occ = 1.0, yN = uLimb[0].w; if (!face && !hair) { if (trunk > 0.0 && vR.y > yN - 58.0) { float a = under(n, uLimb[1].xyz, uLimb[2].xyz, 6.0) + under(n, uLimb[4].xyz, uLimb[5].xyz, 5.0) + 0.8 * under(n, uLimb[0].xyz, uLimb[1].xyz, 6.0); occ *= 1.0 - 0.62 * trunk * sat(a); } float hem = yN - vR.y; occ *= 1.0 - 0.5 * trunk * (1.0 - jacket) * smoothstep(42.0, 46.0, hem) * (1.0 - smoothstep(47.0, 55.0, hem)); occ *= 1.0 - 0.5 * trunk * (1.0 - smoothstep(4.0, 9.0, abs(vR.x))) * smoothstep(-5.0, 4.0, vR.y - yN); }
  if (face) { float skin = smoothstep(0.06, 0.2, (base.r - base.b) / (top + 0.01)); occ *= 1.0 - 0.34 * skin * smoothstep(yN + 15.5, yN + 20.0, vR.y); occ *= 1.0 - 0.30 * skin * smoothstep(yN + 8.0, yN + 3.5, vR.y); }
  float fall = 0.44 + 0.56 * smoothstep(-6.0, 104.0, vP.y); // the lamps hang high: it gets darker towards the street
  vec3 K = mix(uKeyC.rgb, vec3(dot(uKeyC.rgb, vec3(0.333))), 0.3), A = uSky.rgb * 1.7 + uGround.rgb; A = mix(A, vec3(dot(A, vec3(0.333))), 0.2); vec3 air = A / max(A.r, max(A.g, A.b));
  if (jacket > 0.0) { float q = sat(lum / 0.42); base *= mix(1.0, 0.56 + 0.56 * q * q * (3.0 - 2.0 * q), jacket); base = mix(base, vec3(lum) * vec3(0.98, 1.0, 0.60), 0.06 * jacket); } // folds as deep as leather has them
  base *= mix(vec3(1.0), (0.60 + 0.40 * air) * (0.36 + 0.42 * smoothstep(-0.25, 0.85, dot(n, vec3(0.36, 0.72, 0.59)))), white); // white cloth takes the colour of the night
  vec3 c = base * (K * (0.10 + 1.12 * k * mix(0.24, 1.0, sh)) + A * (0.75 + 0.35 * n.y) * 0.85) * vAO * (face ? 0.92 : 0.94) * occ * fall;
  float nv = sat(dot(n, V)), gv = sat(dot(G, V)), e = smoothstep(0.42, 0.98, 1.0 - sat(dot(normalize(mix(G, n, 0.4)), V))); e *= e; float ra = sat(dot(G, uRimA.xyz) * 1.3 + 0.15), rb = sat(dot(G, uRimB.xyz) * 1.3 + 0.1);
  vec3 h = normalize(L + V); float sp = pow(sat(dot(n, h)), face ? 22.0 : 30.0) * sh; if (!hair) c += K * sp * (face ? 0.030 * (1.0 - white) : 0.010 + 0.05 * lum) * occ;
  if (jacket > 0.0) { float s1 = pow(sat(dot(n, normalize(vec3(-0.35 * uMode.z, 0.75, 0.55) + V))), 26.0), s2 = pow(sat(dot(n, normalize(vec3(0.55 * uMode.z, 0.35, 0.75) + V))), 40.0); c += jacket * occ * smoothstep(0.10, 0.34, lum) * ((air * 0.5 + 0.5) * s1 * 0.05 + (uRimAC.rgb * 0.016 + 0.03) * s2); } // worn leather: a broad cool gleam from above, a small one from the lamp
  c += (uRimAC.rgb * ra + uRimBC.rgb * rb * 0.9) * e * (base * 0.75 + (hair ? 0.02 : 0.035)) * (face ? mix(0.26, 0.30, white) : hair ? 0.34 : 0.72) * mix(0.35, 1.0, vAO) * mix(0.5, 1.0, occ);
  oGlow = vec4(0.0, 0.0, 0.0, cover); oCol = vec4(paper(c * uMat.x), 1.0);
}`;
const FCUT = `#version 300 es
precision highp float; uniform sampler2D uC; in vec2 vUV; void main(){ if (texture(uC, vUV).a < 0.5) discard; }`;

// ---------------------------------------------------------------- the file
async function unzip(buf) { if (typeof DecompressionStream !== 'undefined') { try { return new Uint8Array(await new Response(new Blob([buf]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer()); } catch (e) { /* the plain way below */ } } return inflate(new Uint8Array(buf), 1 << 24); }
const HEADS = { headQ: 3, headP: 4, headF: 5 };
export async function openPhoto(id) {
  const r = await fetch(`${ROOT}${id}.pic${V}`); if (!r.ok) throw new Error(r.status); const u8 = await unzip(await r.arrayBuffer()), dv = new DataView(u8.buffer, u8.byteOffset, u8.byteLength); if (dv.getUint32(0, true) !== 0x43495052) throw new Error('not a picture figure');
  const len = dv.getUint32(4, true), J = JSON.parse(new TextDecoder().decode(u8.subarray(8, 8 + len))), o = 8 + len; const D = { id, photo: true, J, n: J.n, verts: u8.slice(o, o + J.n * STRIDE), idx: new Uint16Array(u8.slice(o + J.n * STRIDE, o + J.n * STRIDE + J.t * 2).buffer), rects: {}, fit: { ring: () => [0, 0, 0, 10], legs: [10, 8, 7, 1, 1, -1, 11, 0, 6] }, lists: [], hands: { R: {}, L: {} }, pics: null, card: null };
  const join = (f) => { const a = []; for (const p of J.parts) if (f(p)) { const l = a[a.length - 1]; if (l && l.at + l.n === p.at) l.n += p.n; else a.push({ at: p.at, n: p.n }); } return a; };
  D.body = join((p) => !p.group); D.hand = {}; for (const h of ['fist', 'open']) for (const s of 'LR') D.hand[h + s] = join((p) => p.name === h + s); D.head = {}; for (const h in HEADS) D.head[h] = join((p) => p.name === h); return D;
}
const small = {}, large = {}; let X0 = null;
// kit: what pbr.js lends (the card, its pictures and its places)
export async function photoPics(id, kit, sharper) { const get = (s) => Promise.all([kit.picture(`${ROOT}${id}-p${s}.webp${V}`), kit.picture(`${ROOT}${id}-pn${s}.webp${V}`)]); small[id] = await get('-s'); large[id] = { get: () => get(''), got: null, busy: false, sharper }; }
function setup(kit) { const X = kit.X(); if (X.photo && X.photo.P === X.P) return X.photo; const gl = X.gl, mk = (vs, fs) => { const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) { const q = gl.createShader(t); gl.shaderSource(q, s); gl.compileShader(q); if (!gl.getShaderParameter(q, gl.COMPILE_STATUS) && !gl.isContextLost()) console.warn('kumite photo', gl.getShaderInfoLog(q)); gl.attachShader(p, q); } gl.linkProgram(p); return p; };
  const F = (X.photo = { P: X.P, p: mk(kit.VS.replace(/vT = vec3\([^;]*;/, 'vT = t;'), kit.HEAD + FS), cut: mk(kit.VS.replace('#version 300 es\n', '#version 300 es\n#define SHADOW 1\n'), FCUT), card: {} }); for (const p of [F.p, F.cut]) { p.u = {}; for (const n of ['uC', 'uN', 'uSh', 'uTint', 'uTip', 'uMat', 'uFrom', 'uTo', 'uLimb']) p.u[n] = gl.getUniformLocation(p, n); for (const [n, i] of [['Bones', 0], ['Frame', 1]]) { const q = gl.getUniformBlockIndex(p, n); if (q !== gl.INVALID_INDEX) gl.uniformBlockBinding(p, q, i); } gl.useProgram(p); if (p.u.uC) gl.uniform1i(p.u.uC, 0); if (p.u.uN) gl.uniform1i(p.u.uN, 1); if (p.u.uSh) gl.uniform1i(p.u.uSh, 3); } return F; }
export const warmPhoto = (kit) => { if (kit.X() && !kit.X().dead) setup(kit); };
function card(kit, D, near) { const F = setup(kit), X = kit.X(), gl = X.gl; let c = F.card[D.id]; if (!c) { const vb = gl.createBuffer(), ib = gl.createBuffer(); gl.bindVertexArray(null); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, D.verts, gl.STATIC_DRAW); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, D.idx, gl.STATIC_DRAW); c = F.card[D.id] = { va: kit.layout(gl, vb, ib), t: small[D.id].map((q, i) => kit.upload(q, i === 0)), full: null }; }
  const Q = large[D.id]; if (near && !c.full && !kit.isPhone() && Q) { if (Q.got) { c.full = Q.got.map((q, i) => kit.upload(q, i === 0)); } else if (!Q.busy) { Q.busy = true; Q.get().then((g) => { Q.got = g; Q.sharper && Q.sharper(D.id); }, () => setTimeout(() => { Q.busy = false; }, 8000)); } } return c; }

// ---------------------------------------------------------------- her tail: strips of the pictured one along the string that cloth.js swings
const P3 = (a, k) => [a[k], a[k + 1], a[k + 2]], M = 12; const LOCK = [[1, 0.15, -0.2, 1, 0.96], [0, -0.75, 0.55, 1, 0.9], [1, 0.95, 0.25, -1, 0.98], [0, 0.5, -0.5, -1, 1.02]];
export function photoTail(S, K, D) { const s = K.by && K.by.tail; if (!s || !s.on) return; S.group(2, 's', true); const n = s.n, L = s.L, len = s.d.len * (n - 1), T = D.J.tails;
  for (const [w, turn, off, flip, long] of LOCK) { const t = T[w]; let p0 = -1, p1 = -1; for (let i = 0; i <= M; i++) { const g = i / M, u = Math.min(0.999, (g * t.l * long) / len) * (n - 1), k = Math.min(n - 2, u | 0), f = u - k, A = P3(L, Math.max(0, k - 1) * 3), B = P3(L, k * 3), C = P3(L, k * 3 + 3), E = P3(L, Math.min(n - 1, k + 2) * 3); const c = [0, 1, 2].map((e) => 0.5 * (2 * B[e] + (C[e] - A[e]) * f + (2 * A[e] - 5 * B[e] + 4 * C[e] - E[e]) * f * f + (3 * B[e] - A[e] - 3 * C[e] + E[e]) * f * f * f)); let d = [0, 1, 2].map((e) => C[e] - B[e] + 0.001); const l = Math.hypot(...d); d = d.map((e) => e / l);
      let x = [-d[1], d[0], 0]; let q = Math.hypot(x[0], x[1]) || 1; x = [x[0] / q, x[1] / q, 0]; const z = [d[1] * x[2] - d[2] * x[1], d[2] * x[0] - d[0] * x[2], d[0] * x[1] - d[1] * x[0]], ca = Math.cos(turn), sa = Math.sin(turn), e = [0, 1, 2].map((j) => x[j] * ca + z[j] * sa), nn = [0, 1, 2].map((j) => z[j] * ca - x[j] * sa); const h = t.w[Math.round(g * 8)] * 0.92, o = off * 1.6 * Math.sin(Math.min(1, g * 3) * 1.57); const R = t.r, v = R[1] + R[3] * (0.02 + 0.96 * g), u0 = R[0] + R[2] * (flip > 0 ? 0 : 1), u1 = R[0] + R[2] * (flip > 0 ? 1 : 0), ao = 0.72 + 0.28 * Math.min(1, Math.max(0, z[2] * off + 0.6));
      const a = S.pt(c[0] - e[0] * h + nn[0] * o, c[1] - e[1] * h + nn[1] * o, c[2] - e[2] * h + nn[2] * o, nn[0] - e[0] * 0.6, nn[1] - e[1] * 0.6, nn[2] - e[2] * 0.6, u0, v, ao, -1, 1, -1), y = S.pt(c[0] + e[0] * h + nn[0] * o, c[1] + e[1] * h + nn[1] * o, c[2] + e[2] * h + nn[2] * o, nn[0] + e[0] * 0.6, nn[1] + e[1] * 0.6, nn[2] + e[2] * 0.6, u1, v, ao, -1, 1, -1); if (i) { S.tri(p0, p1, a); S.tri(p1, y, a); } p0 = a; p1 = y; } } }

// ---------------------------------------------------------------- one drawing
const LIMB = new Float32Array(24), ARM = [['uaR', 'SR'], ['faR', 'ER'], ['haR', 'HR'], ['uaL', 'SL'], ['faL', 'EL'], ['haL', 'HL']]; function limbs(id, m) { const Q = restOf(id); ARM.forEach(([k, j], i) => { const o = b[k] * 12, p = Q[j]; for (let r = 0; r < 3; r++) LIMB[i * 4 + r] = m[o + r * 4] * p[0] + m[o + r * 4 + 1] * p[1] + m[o + r * 4 + 2] * p[2] + m[o + r * 4 + 3]; }); LIMB[3] = Q.N[1]; }
const c01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v), v4 = new Float32Array(4), F16 = new Float32Array(16), T16 = new Float32Array(16), show = [];
export function photoReady(D) { return !!small[D.id]; }
export function paintPhoto(kit, o, c) { // c: { sn, full, low, msaa, px0, py0, pw, qh, w, h, t, near }
  const D = o.D, X = kit.X(), gl = X.gl, F = setup(kit), C = card(kit, D, c.near), T = C.full || C.t, S = o.loose && o.loose.t ? o.loose : null, dy = S ? kit.looseMesh(S) : null; let draws = 0, tris = 0; const go = (L) => { for (const g of L) { gl.drawElements(gl.TRIANGLES, g.n, gl.UNSIGNED_SHORT, g.at * 2); draws++; tris += g.n / 3; } };
  const m = o.bones, h = b.H * 12, yaw = (Math.atan2(-m[h + 8], m[h + 10]) * 180) / Math.PI; show.length = 0; // which of her three heads: from the front, three quarter, from the side; near a border she keeps the one she has
  { const w = (F.last || (F.last = new Map())), was = o.owner === 'still' ? '' : w.get(o.owner) || '', k = yaw > 142 || yaw < -142 ? 'headF' : yaw < -60 ? 'headP' : yaw > (was === 'headP' ? 57 : 63) ? 'headP' : yaw > (was === 'headF' ? 30 : 25) ? 'headQ' : 'headF'; w.set(o.owner, k); show.push(k, 1); }
  const H = [0, 1].map((i) => D.hand[(o.hands[i] === 'fist' || o.hands[i] === 'grab' ? 'fist' : 'open') + 'LR'[i]]);
  gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.disable(gl.BLEND); gl.disable(gl.CULL_FACE); if (!c.low) kit.shadowMap(c.full); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, T[0]);
  if (!c.low) { gl.bindFramebuffer(gl.FRAMEBUFFER, X.shF); gl.viewport(0, 0, c.sn, c.sn); gl.enable(gl.SCISSOR_TEST); gl.scissor(0, 0, c.sn, c.sn); gl.clear(gl.DEPTH_BUFFER_BIT); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1.5, 2); gl.useProgram(F.cut); gl.bindVertexArray(C.va); go(D.body); H.forEach(go); go(D.head[show[0]]); gl.disable(gl.POLYGON_OFFSET_FILL); }
  gl.bindFramebuffer(gl.FRAMEBUFFER, c.t.f); gl.viewport(0, 0, c.w, c.h); gl.enable(gl.SCISSOR_TEST); gl.scissor(c.px0, c.py0, c.pw, c.qh); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, T[1]); gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, c.low ? null : X.sh);
  const u = F.p.u, W = o.face || [0, 0, 0, 0, 0, 0, 0, 0]; gl.useProgram(F.p); limbs(D.id, m); gl.uniform4fv(u.uLimb, LIMB); if (c.msaa) gl.enable(gl.SAMPLE_ALPHA_TO_COVERAGE); v4[0] = 1.0; gl.uniform4fv(u.uMat, v4); v4[0] = c01(W[0] * 1.15 - 0.06); v4[1] = W[2] * 1.1 - W[3]; { const q = c01((W[5] + W[6] * 0.2 - 0.22) / 0.3); v4[2] = q * q * (3 - 2 * q); } v4[3] = W[4] - W[7]; gl.uniform4fv(u.uTint, v4); v4[0] = 1; v4[1] = o.alt ? 1 : 0; v4[2] = v4[3] = 1; gl.uniform4fv(u.uTip, v4); gl.bindVertexArray(C.va); go(D.body); H.forEach(go);
  for (let i = 0; i < show.length; i += 2) { const q = D.J.heads[show[i]]; F16.set(q.eyes.src, 0); F16.set(q.eyes.dst, 4); F16.set(q.mouth.src, 8); F16.set(q.mouth.dst, 12); T16.set(q.brow[0], 0); T16.set(q.brow[1], 2); T16.set(q.mc[0], 4); T16.set(q.mc[1], 6); gl.uniform4fv(u.uFrom, F16); gl.uniform4fv(u.uTo, T16); v4[0] = show[i + 1]; v4[1] = o.alt ? 1 : 0; v4[2] = q.px; v4[3] = q.py; gl.uniform4fv(u.uTip, v4); go(D.head[show[i]]); }
  if (S) { v4[0] = 1; v4[1] = 0; gl.uniform4fv(u.uTip, v4); gl.bindVertexArray(dy.va); gl.drawElements(gl.TRIANGLES, S.t, gl.UNSIGNED_SHORT, 0); draws++; tris += S.t / 3; }
  gl.disable(gl.SAMPLE_ALPHA_TO_COVERAGE); gl.disable(gl.DEPTH_TEST); gl.bindVertexArray(X.none); return [draws, tris];
}
