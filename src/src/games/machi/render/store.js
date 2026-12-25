// The corner store: its front painted as a lit sheet with the shop's name, and what is inside it: goods on the shelves,
// a wall of cold drinks, the till, magazines behind the window. All of it is one sheet of paint and one mesh, laid a
// finger's width in front of the blocks. The blocks stay (rules, saves, building). A piece whose blocks have been
// changed is not drawn, and the blocks show as they are.
import * as THREE from 'three';
import { ID, OPAQUE } from '../core/blocks.js';
import { COMMON, SUNMAP } from './shaders.js';

const VERT = /* glsl */`
attribute vec2 aGlow; varying vec2 vUv; varying vec2 vGlow; varying vec3 vW; varying vec3 vN; varying float vDist;
void main(){ vUv = uv; vGlow = aGlow; vW = position; vN = normal; vec4 mv = viewMatrix * vec4(position, 1.0); vDist = length(mv.xyz); gl_Position = projectionMatrix * mv; }`;
// aGlow: how much of the tubes' light the piece gets, and whether it stands indoors
const FRAG = /* glsl */`
uniform sampler2D tMap; uniform float uOn; uniform float uNight; uniform float uFogDensity; uniform float uExposure;
uniform vec3 uSkyAmb; uniform vec3 uSunDir; uniform vec3 uSunCol; uniform vec3 uFogCol; uniform vec2 uWorldC; uniform vec2 uFade;
varying vec2 vUv; varying vec2 vGlow; varying vec3 vW; varying vec3 vN; varying float vDist;
${COMMON}
${SUNMAP}
void main(){
  vec3 alb = texture2D(tMap, vUv).rgb; alb *= alb;
  float nl = dot(vN, uSunDir), seen = 0.0; if (nl > 0.0 && vGlow.y < 0.5) seen = sunSeen(vW, vN, uSunDir) * smoothstep(0.0, 0.14, nl);
  vec3 light = uSkyAmb * mix(0.8, 0.22, vGlow.y) + uSunCol * seen * (0.4 + 0.6 * max(nl, 0.0));
  light += vec3(1.0, 0.93, 0.8) * vGlow.x * uOn * mix(0.45, 1.0, uNight);
  vec3 c = alb * light;
  float fd = vDist * uFogDensity, fog = max(1.0 - exp(-fd * fd), smoothstep(uFade.x, uFade.y, length(vW.xz - uWorldC)));
  gl_FragColor = vec4(film(aces(mix(c, uFogCol, fog) * uExposure)), 1.0);
}`;

const SHEET = 1024, FONT = '"Noto Sans JP", "Hiragino Sans", "Yu Gothic", sans-serif';
const AT = { front: [0, 0, 1024, 150], goods: [0, 160, 512, 192], goods2: [512, 160, 512, 192], cold: [0, 360, 768, 256], till: [0, 624, 256, 256], mags: [264, 624, 400, 150], end: [780, 360, 75, 150], dark: [870, 360, 40, 40], screen: [920, 360, 90, 90] };
const WARES = ['#8c4a38', '#b98a4a', '#d8c9a4', '#4f6455', '#38506a', '#7a5a4a', '#a8a08e', '#6d3f4b', '#c9b27a', '#566b7c', '#9a6a3e', '#e4dcc6'];
function rng(seed) { let s = (seed * 2654435761) >>> 0 || 7; return () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; }; }

// one row of goods from x0 to x1, standing on y, at most h high. The same thing stands three to six times side by side
function row(c, R, x0, x1, y, h, bottles) {
  let x = x0; while (x < x1 - 6) {
    const kind = bottles ? (R() < 0.7 ? 'bottle' : 'can') : ['box', 'bag', 'cup', 'box', 'bottle'][Math.floor(R() * 5)], w = kind === 'bag' ? 24 + R() * 8 : kind === 'box' ? 14 + R() * 16 : kind === 'cup' ? 20 : 11 + R() * 3, t = h * (kind === 'can' || kind === 'cup' ? 0.52 : 0.68 + R() * 0.26), col = WARES[Math.floor(R() * WARES.length)], lab = WARES[Math.floor(R() * WARES.length)], n = 3 + Math.floor(R() * 4);
    for (let i = 0; i < n && x + w < x1; i++, x += w + 1.6) {
      if (R() < 0.07) continue; // sold
      c.fillStyle = col; c.beginPath();
      if (kind === 'bottle') { c.moveTo(x, y); c.lineTo(x, y - t * 0.66); c.quadraticCurveTo(x, y - t * 0.8, x + w * 0.34, y - t * 0.86); c.lineTo(x + w * 0.34, y - t); c.lineTo(x + w * 0.66, y - t); c.lineTo(x + w * 0.66, y - t * 0.86); c.quadraticCurveTo(x + w, y - t * 0.8, x + w, y - t * 0.66); c.lineTo(x + w, y); }
      else if (kind === 'cup') { c.moveTo(x + 3, y); c.lineTo(x, y - t); c.lineTo(x + w, y - t); c.lineTo(x + w - 3, y); }
      else if (kind === 'bag') { c.moveTo(x + 1, y); c.quadraticCurveTo(x + 4, y - t / 2, x, y - t); c.lineTo(x + w, y - t); c.quadraticCurveTo(x + w - 4, y - t / 2, x + w - 1, y); }
      else c.rect(x, y - t, w, t);
      c.fill(); c.fillStyle = lab; c.fillRect(x + (kind === 'box' ? 0 : 1.5), y - t * 0.56, w - (kind === 'box' ? 0 : 3), t * 0.24);
      c.fillStyle = 'rgba(255,246,220,0.28)'; c.fillRect(x + w * 0.12, y - t * 0.8, 1.6, t * 0.7); c.fillStyle = 'rgba(20,12,16,0.34)'; c.fillRect(x + w * 0.76, y - t * 0.84, w * 0.24, t * 0.84);
    }
    x += 3 + R() * 5;
  }
}
function paint(c) {
  const box = (k, f) => { const [x, y, w, h] = AT[k]; c.save(); c.beginPath(); c.rect(x - 3, y - 3, w + 6, h + 6); c.clip(); c.translate(x, y); f(w, h, rng(x * 3 + y + 5)); c.restore(); };
  const dirt = (w, h, R, n) => { for (let i = 0; i < n; i++) { const x = R() * w, l = h * (0.2 + R() * 0.7), g = c.createLinearGradient(0, 0, 0, l); g.addColorStop(0, 'rgba(50,38,26,0.2)'); g.addColorStop(1, 'rgba(50,38,26,0)'); c.fillStyle = g; c.fillRect(x, 0, 1 + R() * 3, l); } };
  c.fillStyle = '#1c181b'; c.fillRect(0, 0, SHEET, SHEET);
  box('front', (w, h, R) => {
    c.fillStyle = '#2a2624'; c.fillRect(-3, -3, w + 6, h + 6); c.fillStyle = '#e6dabb'; c.fillRect(7, 7, w - 14, h - 14);
    for (const y of [38, 96]) { const g = c.createLinearGradient(0, y - 30, 0, y + 30); g.addColorStop(0, 'rgba(255,250,230,0)'); g.addColorStop(0.5, 'rgba(255,250,230,0.6)'); g.addColorStop(1, 'rgba(255,250,230,0)'); c.fillStyle = g; c.fillRect(7, y - 30, w - 14, 60); } // the tubes behind it
    c.fillStyle = '#35506a'; c.fillRect(7, h - 34, w - 14, 27); c.fillStyle = '#5c7a5e'; c.fillRect(7, h - 42, w - 14, 5);
    c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#2c4358'; c.font = `900 78px ${FONT}`; ['よ', 'る', 'べ'].forEach((ch, i) => c.fillText(ch, w * 0.5 + (i - 1) * 104, 60));
    c.fillStyle = '#93473a'; c.beginPath(); c.arc(w * 0.5 - 200, 58, 31, 0, 7); c.fill(); c.fillStyle = '#e6dabb'; c.beginPath(); c.arc(w * 0.5 - 189, 50, 26, 0, 7); c.fill(); // a moon on its back
    c.fillStyle = '#4a4440'; c.font = `700 26px ${FONT}`; c.fillText('酒・たばこ', 128, 62); c.fillText('食品・雑貨', w - 128, 62);
    for (let i = 1; i < 7; i++) { c.fillStyle = 'rgba(40,30,24,0.4)'; c.fillRect(i * w / 7 - 1, 7, 2, h - 14); }
    dirt(w, h, R, 46);
  });
  box('end', (w, h) => { c.fillStyle = '#2a2624'; c.fillRect(-3, -3, w + 6, h + 6); c.fillStyle = '#cfc2a4'; c.fillRect(6, 7, w - 12, h - 14); c.fillStyle = '#35506a'; c.fillRect(6, h - 34, w - 12, 27); });
  for (const k of ['goods', 'goods2']) box(k, (w, h, R) => {
    c.fillStyle = '#4a4038'; c.fillRect(-3, -3, w + 6, h + 6); const n = 4, s = h / n;
    for (let i = 0; i < n; i++) {
      const y = (i + 1) * s - 9; c.fillStyle = 'rgba(16,10,14,0.5)'; c.fillRect(0, i * s, w, 10); row(c, R, 4, w - 4, y, s - 13, false);
      c.fillStyle = '#d9cfb6'; c.fillRect(0, y, w, 9); c.fillStyle = '#8d8474'; c.fillRect(0, y + 7, w, 2); for (let x = 8; x < w; x += 24 + R() * 22) { c.fillStyle = R() < 0.2 ? '#b8574a' : '#f1ead6'; c.fillRect(x, y + 1, 13, 6); }
    }
    c.fillStyle = '#b9ae96'; for (const x of [0, w / 2 - 2, w - 4]) c.fillRect(x, 0, 4, h);
  });
  box('cold', (w, h, R) => {
    c.fillStyle = '#23262a'; c.fillRect(-3, -3, w + 6, h + 6); const n = 6, dw = w / n;
    for (let i = 0; i < n; i++) {
      const x = i * dw + 6, ww = dw - 12; c.fillStyle = '#7f949a'; c.fillRect(x, 10, ww, h - 26); c.save(); c.beginPath(); c.rect(x, 10, ww, h - 26); c.clip();
      for (let k = 0; k < 4; k++) { const y = 10 + (k + 1) * (h - 26) / 4 - 5; row(c, R, x + 2, x + ww + 4, y, (h - 26) / 4 - 8, true); c.fillStyle = '#d5dcd8'; c.fillRect(x, y, ww, 4); }
      const g = c.createLinearGradient(x, 0, x + ww, 0); g.addColorStop(0, 'rgba(235,250,250,0.42)'); g.addColorStop(0.16, 'rgba(235,250,250,0)'); g.addColorStop(1, 'rgba(10,20,30,0.2)'); c.fillStyle = g; c.fillRect(x, 10, ww, h - 26);
      c.fillStyle = 'rgba(240,250,250,0.12)'; c.beginPath(); c.moveTo(x + ww * 0.3, 10); c.lineTo(x + ww * 0.62, 10); c.lineTo(x + ww * 0.2, h); c.lineTo(x - ww * 0.12, h); c.fill(); c.restore();
      c.fillStyle = '#b8bcb8'; c.fillRect(x + ww - 7, h * 0.4, 4, h * 0.26); // the handle
    }
  });
  box('till', (w, h, R) => { // the counter: steamed buns in their case above, a rack of small sweets below
    c.fillStyle = '#c9bda0'; c.fillRect(-3, -3, w + 6, h + 6); c.fillStyle = '#6e4a34'; c.fillRect(-3, -3, w + 6, 15); c.fillStyle = '#3a2c26'; c.fillRect(14, 30, w - 28, 128);
    for (let k = 0; k < 3; k++) { row(c, R, 18, w - 18, 30 + (k + 1) * 42 - 6, 32, false); c.fillStyle = '#a39880'; c.fillRect(14, 30 + (k + 1) * 42 - 6, w - 28, 5); }
    c.fillStyle = '#35506a'; c.fillRect(0, 186, w, 24); c.fillStyle = 'rgba(30,20,16,0.35)'; c.fillRect(0, h - 16, w, 16); dirt(w, h, R, 12);
  });
  box('mags', (w, h, R) => {
    c.fillStyle = '#2c2826'; c.fillRect(-3, -3, w + 6, h + 6);
    for (let k = 0; k < 2; k++) for (let i = 0; i < 9; i++) {
      const x = 6 + i * 44, y = 8 + k * 72, col = WARES[Math.floor(R() * WARES.length)], ink = WARES[Math.floor(R() * WARES.length)]; c.fillStyle = col; c.fillRect(x, y, 38, 54); c.fillStyle = ink; c.fillRect(x + 3, y + 4, 32, 9);
      c.fillStyle = 'rgba(24,16,20,0.55)'; c.beginPath(); c.arc(x + 19, y + 29, 7, 0, 7); c.fill(); c.beginPath(); c.moveTo(x + 6, y + 54); c.quadraticCurveTo(x + 8, y + 38, x + 19, y + 37); c.quadraticCurveTo(x + 30, y + 38, x + 32, y + 54); c.fill();
      c.fillStyle = '#8d8474'; c.fillRect(0, y + 50, w, 5);
    }
  });
  box('screen', (w, h) => { c.fillStyle = '#25292b'; c.fillRect(-3, -3, w + 6, h + 6); c.fillStyle = '#9db8a6'; c.fillRect(14, 12, w - 28, 26); c.fillStyle = '#33443c'; c.fillRect(w - 46, 20, 26, 11); for (let i = 0; i < 12; i++) { c.fillStyle = i === 11 ? '#a8503f' : '#8b8a80'; c.fillRect(16 + (i % 4) * 15, 46 + Math.floor(i / 4) * 12, 11, 8); } });
}

export class Store {
  constructor(R) { this.R = R; this.dirty = true; this.t = 0; this.mesh = null; this.sig = ''; }
  sheet() {
    if (this.tex) return this.tex; const cv = document.createElement('canvas'); cv.width = cv.height = SHEET; const c = cv.getContext('2d'); paint(c);
    const t = this.tex = new THREE.CanvasTexture(cv); t.colorSpace = THREE.NoColorSpace; t.anisotropy = 4;
    const F = document.fonts, face = [`900 78px ${FONT}`, 'よるべ']; if (F && F.load && !F.check(...face)) F.load(...face).then(() => { if (this.tex === t) { paint(c); t.needsUpdate = true; } }, () => {});
    return t;
  }
  drop() { if (this.mesh) { this.R.scene.remove(this.mesh); this.mesh.geometry.dispose(); this.mesh.material.dispose(); this.mesh = null; } }
  // which pieces still stand on the blocks they were made for, and whether the shop is awake
  look() {
    const w = this.R.world, m = w.meta && w.meta.landmarks && w.meta.landmarks.konbini; if (!m) return null; const [x, y, , , , z] = m, F = [ID.konbini, ID.neonblue, ID.neongreen], OFF = [ID.paneloff, ID.neonoff];
    const all = (x0, y0, z0, x1, y1, z1, ok) => { for (let a = x0; a <= x1; a++) for (let b = y0; b <= y1; b++) for (let d = z0; d <= z1; d++) if (!ok(w.get(a, b, d))) return false; return true; }, solid = (b) => b > 0 && OPAQUE[b] === 1;
    const lit = F.includes(w.get(x, y + 5, z)), on = lit ? F : OFF, S = [6, 3, 0].map((k) => all(x + 2, y, z - 11 + k + 0, x + 9, y + 2, z - 11 + k + 0, solid));
    return { x, y, z, lit, front: all(x, y + 5, z, x + 13, y + 6, z, (b) => on.includes(b)), S, cold: all(x + 1, y, z - 13, x + 12, y + 3, z - 13, (b) => b === ID.glass), till: all(x + 10, y, z - 5, x + 11, y + 1, z - 3, solid), screen: [ID.screen, ID.darkglass].includes(w.get(x + 11, y + 2, z - 4)), L: all(x, y, z - 12, x, y + 2, z - 5, solid), Rt: all(x + 13, y, z - 12, x + 13, y + 2, z - 7, solid), win: all(x + 1, y, z - 1, x + 5, y + 1, z - 1, (b) => b === ID.glass) };
  }
  build(q) {
    this.drop(); if (!q) return; const { x, y, z } = q, pos = [], nor = [], uv = [], gl = [], idx = [], e = 0.03;
    // a flat piece: its lower left corner as one sees it, the way to its right, how wide and high, which way it looks
    const put = (k, p, r, wd, h, n, glow, inside) => { const [ax, ay, aw, ah] = AT[k], b = pos.length / 3; for (const [u, v] of [[0, 0], [1, 0], [1, 1], [0, 1]]) { pos.push(p[0] + r[0] * wd * u, p[1] + h * v, p[2] + r[1] * wd * u); nor.push(n[0], 0, n[1]); uv.push((ax + aw * u) / SHEET, 1 - (ay + ah * (1 - v)) / SHEET); gl.push(glow, inside); } idx.push(b, b + 1, b + 2, b, b + 2, b + 3); };
    const S = [1, 0], N = [0, 1];
    if (q.front) { put('front', [x - 0.04, y + 4.98, z + 1 + e], S, 14.08, 2.04, N, 1.25, 0); put('end', [x - e, y + 4.98, z], [0, 1], 1 + e, 2.04, [-1, 0], 0.5, 0); put('end', [x + 14 + e, y + 4.98, z + 1 + e], [0, -1], 1 + e, 2.04, [1, 0], 0.5, 0); }
    [6, 3, 0].forEach((k, i) => { if (q.S[i]) put(i % 2 ? 'goods2' : 'goods', [x + 2, y, z - 10 + k + e], S, 8, 3, N, 0.95 - i * 0.12, 1); });
    if (q.cold) put('cold', [x + 1, y, z - 12 + e], S, 12, 4, N, 1.15, 1);
    if (q.till) { put('till', [x + 10, y, z - 2 + e], S, 2, 2, N, 0.8, 1); put('till', [x + 10 - e, y, z - 5], [0, 1], 3, 2, [-1, 0], 0.7, 1); }
    if (q.screen) { const a = x + 11 - e, b = z - 4 - e, s = 1 + 2 * e; put('screen', [a, y + 2, b + s], S, s, s, N, 0.9, 1); put('dark', [a, y + 2, b], [0, 1], s, s, [-1, 0], 0.8, 1); }
    if (q.L) put('goods2', [x + 1 + e, y, z - 4], [0, -1], 8, 3, [1, 0], 0.75, 1);
    if (q.Rt) put('goods', [x + 13 - e, y, z - 12], [0, 1], 6, 3, [-1, 0], 0.75, 1);
    if (q.win) put('mags', [x + 1.1, y + 0.1, z - 1.2], S, 4.7, 1.75, N, 0.8, 1);
    if (!idx.length) return;
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('aGlow', new THREE.Float32BufferAttribute(gl, 2)); g.setIndex(idx); g.computeBoundingSphere();
    this.mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, defines: this.R.qualityName === 'high' ? { HIGH: 1 } : { LOW: 1 }, uniforms: { ...this.R.U, tMap: { value: this.sheet() }, uOn: { value: q.lit ? 1 : 0 } } })); this.mesh.matrixAutoUpdate = false; this.R.scene.add(this.mesh);
  }
  step(now) { if (!this.dirty || now - this.t < 160) return; this.t = now; this.dirty = false; const q = this.look(), sig = JSON.stringify(q); if (sig !== this.sig) { this.sig = sig; this.build(q); } }
  dispose() { this.drop(); if (this.tex) { this.tex.dispose(); this.tex = null; } }
}
