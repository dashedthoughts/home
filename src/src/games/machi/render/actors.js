// The people on the street: builds each figure once, poses it every frame and lights it like a drawn cel.
import * as THREE from 'three';
import { COMMON, SUNMAP } from './shaders.js';
import { buildFigure, BONES } from './figure.js';
import { drawSheet } from './sheet.js';
import { Actor } from './acting.js';
import { CAST } from './cast.js';
import { buildCat, catSheet, CatActor } from './cat.js';
const NB = BONES.length;

export const ACTOR_VERT = /* glsl */`
attribute vec3 aNor; attribute vec4 aCol; attribute vec4 aBone;
uniform vec4 uB[${NB * 3}]; uniform vec3 uKey; uniform float uPx; uniform float uFoot; // uPx: one screen point at a distance of one
varying vec3 vN; varying vec3 vC; varying vec2 vT; varying float vKind; varying vec3 vW; varying float vInk; varying float vDist;
void main(){
  int a = int(aBone.x + 0.5) * 3, b = int(aBone.y + 0.5) * 3; float w = aBone.z / 255.0;
  vec4 r0 = mix(uB[a], uB[b], w), r1 = mix(uB[a + 1], uB[b + 1], w), r2 = mix(uB[a + 2], uB[b + 2], w), p = vec4(position, 1.0);
  vec3 q = vec3(dot(r0, p), dot(r1, p), dot(r2, p)), n = normalize(vec3(dot(r0.xyz, aNor), dot(r1.xyz, aNor), dot(r2.xyz, aNor)));
  vec4 wp = modelMatrix * vec4(q, 1.0); n = normalize((modelMatrix * vec4(n, 0.0)).xyz);
  vec4 mv = viewMatrix * wp; vDist = length(mv.xyz); vInk = aCol.a;
#ifdef LINE
  // the line: thin toward the light, full where the weight sits, never wider than the figure can carry
  float lit = dot(n, uKey) * 0.5 + 0.5, under = clamp(-n.y, 0.0, 1.0), wd = mix(1.5, 0.45, smoothstep(0.25, 0.9, lit)) + under * 0.55;
  wp.xyz += n * min(wd * uPx * vDist, 0.014) * aCol.a; mv = viewMatrix * wp; mv.z -= 0.004;
#endif
  vN = n; vC = aCol.rgb; vT = uv; vKind = aBone.w; vW = wp.xyz;
#ifdef CAST
  // laid down on the ground, away from the light
  vec3 dr = normalize(vec3(uKey.x, max(uKey.y, 0.24), uKey.z)); wp.xyz -= dr * ((wp.y - uFoot) / dr.y); wp.y = uFoot + 0.035; vW = wp.xyz; mv = viewMatrix * wp;
#endif
  gl_Position = projectionMatrix * mv;
}`;
// the shadow a figure throws: flat, soft toward the head, only where the sun gets to
export const CAST_FRAG = /* glsl */`
uniform vec3 uKey; uniform vec3 uFootAt; uniform float uSunOn; uniform float uNight; varying vec3 vW; varying float vDist;
${SUNMAP}
void main(){ float d = length(vW.xz - uFootAt.xz), a = 0.56 * uSunOn * (1.0 - smoothstep(1.0, 9.0, d) * 0.75) * sunSeen(vW + vec3(0.0, 0.06, 0.0), vec3(0.0, 1.0, 0.0), uKey) * (1.0 - 0.45 * uNight) * (1.0 - smoothstep(60.0, 110.0, vDist)); if (a < 0.01) discard; gl_FragDepth = floor(gl_FragCoord.z * 1048576.0) / 1048576.0 - 0.000004; gl_FragColor = vec4(0.055, 0.03, 0.1, a); }`;
export const ACTOR_FRAG = /* glsl */`
uniform sampler2D tSheet; uniform vec2 uCell; uniform vec4 uEntLit; uniform vec3 uKey; uniform vec4 uKeyMix; uniform vec3 uBack;
uniform vec3 uSkyAmb; uniform vec3 uSunCol; uniform vec3 uSunDir; uniform vec3 uFogCol; uniform float uFogDensity; uniform float uExposure; uniform float uBlockGain; uniform float uNight; uniform float uSunOn;
varying vec3 vN; varying vec3 vC; varying vec2 vT; varying float vKind; varying vec3 vW; varying float vInk; varying float vDist;
${COMMON}
${SUNMAP}
vec3 lin(vec3 c){ return pow(c, vec3(2.2)); }
float edge(float v, float at, float w){ float f = max(fwidth(v), 0.0001) * 0.75 + w; return smoothstep(at - f, at + f, v); }
void main(){
  int kind = int(vKind + 0.5);
  vec3 base = vC;
  if (vT.x > -0.5 && vT.x < 1.5) { vec2 t = vT; if (kind == 3) t += uCell; vec4 s = texture2D(tSheet, t); base = base * (1.0 - s.a) + s.rgb; }
  base = lin(base); base = mix(vec3(dot(base, vec3(0.3, 0.55, 0.15))), base, 0.86); // film colour: nothing shouts
  // what light there is: the sky, the sun and the lamps
  vec3 blk = pow(uEntLit.yzw, vec3(2.0)) * uBlockGain; blk = mix(blk, vec3(dot(blk, vec3(0.35, 0.45, 0.2))), 0.3);
  vec3 amb = uSkyAmb * pow(uEntLit.x, 1.7), sun = uSunCol * uSunOn;
#ifndef LINE
  sun *= mix(1.0, sunSeen(vW, vec3(0.0, 0.0, 0.0), uSunDir), 0.92);
#else
  sun *= 0.6; // the line is dark: it need not know if the sun finds it
#endif
  vec3 fill = amb * 0.95 + blk * 0.42 + vec3(0.016, 0.017, 0.026);
  vec3 key = sun * 0.6 + blk * 0.72 + amb * 0.32; key = mix(key, vec3(dot(key, vec3(0.35, 0.45, 0.2))), 0.18);
#ifdef LINE
  vec3 c = mix(base * 0.16, vec3(0.022, 0.014, 0.026), 0.55) * (fill * 0.8 + key * 0.45 + 0.12);
#else
  vec3 N = normalize(vN), V = normalize(cameraPosition - vW);
  float nl = dot(N, uKey);
  // two tones with a crisp edge, a third for the deepest folds
  float a = edge(nl, kind == 3 ? 0.02 : 0.1, 0.012), deep = 1.0 - edge(nl, -0.52, 0.02);
  vec3 cool = mix(vec3(0.78, 0.76, 1.02), vec3(0.9, 0.8, 0.94), uNight);
  vec3 shade = fill * cool * (1.0 - 0.26 * deep), light = fill + key * (0.72 + 0.28 * smoothstep(0.1, 0.95, nl));
  vec3 c = base * mix(shade, light, a);
  if (kind == 1 || kind == 3) { // skin: the edge of the shadow burns a little
    float band = edge(nl, kind == 3 ? -0.06 : 0.0, 0.03) * (1.0 - a); c += base * vec3(0.34, 0.07, 0.03) * band * (key + fill) * 0.8;
  }
  if (kind == 2) { // hair: one broken band of light across the locks
    vec3 up = normalize(vec3(uKey.x * 0.5, 0.9, uKey.z * 0.5) + V * 0.55); float jag = (fract(vT.x * 7.13) - 0.5) * 0.14 + sin(vT.x * 90.0) * 0.02, h = dot(N, up);
    float bandH = edge(h, 0.86 + jag, 0.008) * (1.0 - edge(h, 0.955 + jag * 0.6, 0.008)); c = mix(c, (base * 1.8 + vec3(0.075, 0.066, 0.085)) * mix(shade, light, 0.55 + 0.45 * a), bandH * 0.75 * smoothstep(-0.45, 0.2, nl));
  }
  if (kind == 4) { float s = pow(max(dot(reflect(-uKey, N), V), 0.0), 24.0); c += light * edge(s, 0.35, 0.03) * 0.3; }
  if (kind == 5) c = base * (3.0 + 2.0 * uNight);
  // light from behind along the edge, on the side away from the key
  float rim = 1.0 - max(dot(N, V), 0.0); float back = max(dot(N, uBack), 0.0);
  c += (base * 0.7 + 0.12) * edge(rim * (0.55 + 0.6 * back), 0.62, 0.02) * (sun * 0.55 + blk * 0.8 + amb * 0.7);
#endif
  float fd = vDist * uFogDensity; c = mix(c, uFogCol, 1.0 - exp(-fd * fd));
  gl_FragColor = vec4(film(aces(c * uExposure)), 1.0);
}`;

// a figure a few dozen points tall: neighbouring corners of the same limb and colour fall together, and what is flat is dropped
function tiny(F, cell = 0.17) {
  const at = new Map(), to = new Uint32Array(F.pos.length / 3), idx = [];
  for (let i = 0; i < to.length; i++) {
    const k = [0, 1, 2].map((j) => Math.round(F.pos[i * 3 + j] / cell)).join() + '|' + F.bone[i * 4] + '|' + F.bone[i * 4 + 3] + '|' + (F.col[i * 4] >> 5) + '.' + (F.col[i * 4 + 1] >> 5) + '.' + (F.col[i * 4 + 2] >> 5);
    if (!at.has(k)) at.set(k, i); to[i] = at.get(k);
  }
  for (let i = 0; i < F.idx.length; i += 3) { const a = to[F.idx[i]], b = to[F.idx[i + 1]], c = to[F.idx[i + 2]]; if (a !== b && b !== c && a !== c) idx.push(a, b, c); }
  return { ...F, idx: new Uint32Array(idx) };
}
const CAT = 1.32; // a little larger than life: it is seen from far off
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
export class Actors {
  // U: the renderer's shared uniforms; litAt(x, y, z) -> [sky, r, g, b] 0..1
  constructor(scene, U, litAt, { fine = 1 } = {}) { this.scene = scene; this.U = U; this.litAt = litAt; this.fine = fine; this.map = new Map(); this.uPx = { value: 0.002 }; this.last = 0; }
  _make(id, look) {
    const cat = id === 'cat', d = cat ? { height: 1, seed: 1 } : CAST[id] || CAST.x2, F = cat ? { ...buildCat(), heads: 1 } : buildFigure(d), geo = (F) => { const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(F.pos, 3)); g.setAttribute('aNor', new THREE.BufferAttribute(F.nor, 3)); g.setAttribute('aCol', new THREE.BufferAttribute(F.col, 4, true)); g.setAttribute('aBone', new THREE.BufferAttribute(F.bone, 4)); g.setAttribute('uv', new THREE.BufferAttribute(F.uv, 2)); g.setIndex(new THREE.BufferAttribute(F.idx, 1));
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, F.heads * 0.5, 0), F.heads * (cat ? 1.2 : 0.75)); return g; }, g = geo(F), F2 = cat ? null : { ...buildFigure(d, true), heads: F.heads }, g2 = cat ? null : geo(F2), g3 = cat ? null : geo(tiny(F2));
    const tex = new THREE.CanvasTexture(cat ? catSheet() : drawSheet(d, F, this.fine)); tex.flipY = false; tex.premultiplyAlpha = true; tex.colorSpace = THREE.NoColorSpace; tex.anisotropy = 4;
    const actor = cat ? new CatActor() : new Actor(d, F, d.seed || 1), H = cat ? CAT : d.height / F.heads, bones = []; for (let i = 0; i < NB * 3; i++) bones.push(new THREE.Vector4());
    const own = { uB: { value: bones }, uEntLit: { value: new THREE.Vector4(1, 0, 0, 0) }, uKey: { value: new THREE.Vector3(0, 1, 0) }, uBack: { value: new THREE.Vector3(0, 0, -1) }, tSheet: { value: tex }, uCell: { value: new THREE.Vector2() }, uPx: this.uPx, uSunOn: { value: 1 }, uFoot: { value: 0 }, uFootAt: { value: new THREE.Vector3() } }, u = { ...this.U, ...own };
    const mat = new THREE.ShaderMaterial({ vertexShader: ACTOR_VERT, fragmentShader: ACTOR_FRAG, uniforms: u }), line = new THREE.ShaderMaterial({ vertexShader: ACTOR_VERT, fragmentShader: ACTOR_FRAG, uniforms: u, defines: { LINE: 1 }, side: THREE.BackSide });
    const grp = new THREE.Group(), body = new THREE.Mesh(g, mat), ink = new THREE.Mesh(g, line); const cast = new THREE.ShaderMaterial({ vertexShader: ACTOR_VERT, fragmentShader: CAST_FRAG, uniforms: { ...u, uKey: this.U.uSunDir }, defines: { CAST: 1 }, transparent: true, side: THREE.DoubleSide }), shade = new THREE.Mesh(g, cast); shade.renderOrder = 1; shade.frustumCulled = false; grp.add(body, ink, shade); grp.scale.setScalar(H); this.scene.add(grp); void look;
    const p = { grp, body, g2, g3, ink, shade, cast, g, mat, line, tex, actor, own, H, d, F, lit: null, dir: [0, 1, 0], blink: 0, talk: 0 }; this.map.set(id, p); return p;
  }
  // which way the lamplight comes from, felt by looking a little to each side
  _light(p, x, y, z, dt) {
    p.own.uFootAt.value.copy(p.grp.position); p.own.uFoot.value = p.foot === undefined ? p.grp.position.y : p.foot; const l = this.litAt(x, y, z), r = 1.6, lum = (q) => q[1] * 0.4 + q[2] * 0.4 + q[3] * 0.2, d = [lum(this.litAt(x + r, y, z)) - lum(this.litAt(x - r, y, z)), lum(this.litAt(x, y + 1.4, z)) - lum(this.litAt(x, y - 1, z)) + 0.05, lum(this.litAt(x, y, z + r)) - lum(this.litAt(x, y, z - r))];
    const n = Math.hypot(...d) || 1; for (let i = 0; i < 3; i++) d[i] /= n; d[1] = Math.max(d[1] * 0.6, 0.22);
    const sun = this.U.uSunCol.value, S = this.U.uSunDir.value, open = Math.min(1, Math.max(0, (l[0] - 0.7) / 0.3)), ks = (sun.x + sun.y + sun.z) / 3 * open, kb = Math.max(...l.slice(1)) ** 2 * this.U.uBlockGain.value * 0.8, t = ks / (ks + kb + 1e-4), k = [0, 1, 2].map((i) => d[i] * (1 - t) + [S.x, S.y, S.z][i] * t), a = p.lit ? Math.min(1, dt * 7) : 1;
    if (!p.lit) p.lit = l.slice(); for (let i = 0; i < 4; i++) p.lit[i] += (l[i] - p.lit[i]) * a; for (let i = 0; i < 3; i++) p.dir[i] += (k[i] - p.dir[i]) * a;
    const m = Math.hypot(...p.dir) || 1; p.own.uEntLit.value.set(...p.lit); p.own.uKey.value.set(p.dir[0] / m, p.dir[1] / m, p.dir[2] / m); p.own.uBack.value.set(-p.dir[0] / m, 0.25, -p.dir[2] / m); p.own.uSunOn.value = open;
  }
  // the cat; c: the sim's { x, y, z, yaw, state, hop }
  _cat(c, dt) {
    const p = this.map.get('cat') || this._make('cat'); p.grp.position.set(c.x, c.y, c.z); p.grp.rotation.y = c.yaw; const m = p.actor.step(dt, c, CAT), b = p.own.uB.value; for (let i = 0; i < NB * 3; i++) b[i].set(m[i * 4], m[i * 4 + 1], m[i * 4 + 2], m[i * 4 + 3]);
    this._light(p, c.x, c.y + 0.6, c.z, dt || 1); return p;
  }
  // cat: the sim's cat or null. far: past this the line is thinner than the screen can show, so it is left out
  set(list, time, cam, px, cat = null, far = 90) {
    const dt = Math.min(0.1, Math.max(0, time - this.last)); this.last = time; this.uPx.value = px; const seen = new Set(); if (cat) { seen.add('cat'); this._cat(cat, dt); }
    for (const q of list) {
      seen.add(q.id); const p = this.map.get(q.id) || this._make(q.id, q.look), A = p.actor; p.grp.visible = !q.hidden;
      const y = q.y - (q.state === 'sit' ? 0 : 0); p.grp.position.set(q.x, y, q.z); p.foot = q.sit > 0.5 ? y - 0.5 : y; p.grp.rotation.y = q.yaw;
      let face; if (q.asking && cam) face = wrap(Math.atan2(cam.x - q.x, cam.z - q.z) - q.yaw);
      A.step(dt, { x: q.x, z: q.z, yaw: q.yaw, sit: q.sit || 0, wave: q.wave || 0, hop: q.hopT > 0 ? Math.sin(Math.min(1, q.hopT) * Math.PI) ** 0.5 : 0, lean: !!q.lean, up: q.lookUp || 0, face, seat: q.seat }, p.H);
      const m = A.m, b = p.own.uB.value; for (let i = 0; i < NB * 3; i++) b[i].set(m[i * 4], m[i * 4 + 1], m[i * 4 + 2], m[i * 4 + 3]);
      const talk = q.talking && Math.sin(time * 13) + Math.sin(time * 7.3) > 0.1, cell = q.hopT > 0 ? 3 : q.blink > 0.5 ? 1 : talk ? 2 : 0; p.own.uCell.value.set((cell % 2) * 0.5, (cell >> 1) * 0.25);
      this._light(p, q.x, q.y + p.d.height * 0.55, q.z, dt || 1);
    }
    for (const [id, p] of this.map) { if (!seen.has(id)) { this._drop(p); this.map.delete(id); } else if (cam) { const d = Math.hypot(cam.x - p.grp.position.x, cam.y - p.grp.position.y, cam.z - p.grp.position.z) * px; p.ink.visible = d < far * (this.low ? 0.0004 : 0.0007); p.shade.visible = d < far * (this.low ? 0.0003 : 0.0009); const g = p.g3 && d > (this.low ? 0.028 : 0.045) ? p.g3 : p.g2 && d > (this.low ? 0.01 : 0.014) ? p.g2 : p.g; if (p.body.geometry !== g) p.body.geometry = p.ink.geometry = g; if (p.g2) p.shade.geometry = p.g2; } }
  }
  smokes(id) { const p = this.map.get(id); return p && p.d && p.d.act === 'smoke' ? p.actor : null; }
  // where a hand or the head is, in the world: for smoke and pins
  point(id, bone) { if (typeof bone === 'string') bone = BONES.indexOf(bone); const p = this.map.get(id); if (!p) return null; const q = p.actor.pos, c = Math.cos(p.grp.rotation.y), s = Math.sin(p.grp.rotation.y), x = q[bone * 3] * p.H, y = q[bone * 3 + 1] * p.H, z = q[bone * 3 + 2] * p.H; return [p.grp.position.x + c * x + s * z, p.grp.position.y + y, p.grp.position.z - s * x + c * z]; }
  _drop(p) { this.scene.remove(p.grp); p.g.dispose(); if (p.g2) { p.g2.dispose(); p.g3.dispose(); } p.mat.dispose(); p.line.dispose(); p.cast.dispose(); p.tex.dispose(); }
  clear() { for (const p of this.map.values()) this._drop(p); this.map.clear(); }
}
