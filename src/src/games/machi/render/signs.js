// Shop signs as a back street has them: worn enamel plates and lit boxes in quiet colours, and one sign of bent glass
// tube that is allowed to be bright. Each stands over its plate of blocks (the blocks stay: rules, saves, picking),
// and throws a little of its light on the wall behind it and on the street below.
import * as THREE from 'three';
import { COMMON, SUNMAP } from './shaders.js';

const VERT = /* glsl */`
varying vec2 vUv; varying vec3 vW; varying vec3 vN; varying float vDist;
void main(){ vUv = uv; vec4 wp = modelMatrix * vec4(position, 1.0); vW = wp.xyz; vN = normalize((modelMatrix * vec4(normal, 0.0)).xyz); vec4 mv = viewMatrix * wp; vDist = length(mv.xyz); gl_Position = projectionMatrix * mv; }`;
const FRAG = /* glsl */`
uniform sampler2D tMap; uniform sampler2D tGlow; uniform float uOn; uniform float uGlow; uniform vec3 uTube;
uniform float uTime; uniform float uNight; uniform float uFogDensity; uniform float uExposure; uniform float uFlicker; uniform float uWet;
uniform vec3 uSkyAmb; uniform vec3 uSunDir; uniform vec3 uSunCol; uniform vec3 uFogCol; uniform vec2 uWorldC; uniform vec2 uFade;
varying vec2 vUv; varying vec3 vW; varying vec3 vN; varying float vDist;
${COMMON}
${SUNMAP}
void main(){
  vec3 N = normalize(vN), V = normalize(vW - cameraPosition);
  vec3 alb = pow(texture2D(tMap, vUv).rgb, vec3(2.2)); float g = texture2D(tGlow, vUv).r;
  float nl = dot(N, uSunDir), seen = 0.0; if (nl > 0.0) seen = sunSeen(vW, N, uSunDir) * smoothstep(0.0, 0.14, nl);
  vec3 light = uSkyAmb * (0.72 + 0.28 * N.y) * vec3(0.94, 0.95, 1.1) + uSunCol * seen * (0.42 + 0.72 * max(nl, 0.0)) + uSunCol * 0.05;
  float hum = 1.0 - 0.06 * uFlicker * step(0.93, fract(sin(floor(uTime * 9.0) * 12.9898) * 43758.5453)); // an old tube, now and then
  vec3 c = alb * light * (1.0 - 0.25 * uWet * (1.0 - vUv.y)) + mix(uTube, vec3(1.0, 0.95, 0.9), smoothstep(0.7, 1.0, g) * 0.75) * g * uGlow * uOn * hum * (0.4 + 0.6 * uNight);
  float fd = vDist * uFogDensity, fog = 1.0 - exp(-fd * fd), toSun = pow(max(dot(V, uSunDir), 0.0), 6.0) * (1.0 - uNight);
  fog = max(fog, 1.0 - exp(-vDist * uFogDensity * 0.55 * exp(-max(vW.y - 5.0, 0.0) * 0.07)));
  fog = max(fog, smoothstep(uFade.x, uFade.y, length(vW.xz - uWorldC)));
  c = mix(c, uFogCol + uSunCol * toSun * 0.3, fog);
  gl_FragColor = vec4(pow(aces(c * uExposure), vec3(1.0 / 2.2)), 1.0);
}`;
// light that has left the sign: a soft patch laid on the wall or the paving, added to what is there
const HFRAG = /* glsl */`
uniform vec3 uTube; uniform float uOn; uniform float uGlow; uniform float uNight; uniform float uExposure; uniform float uWet;
varying vec2 vUv;
void main(){ vec2 q = vUv - 0.5; float d = length(q) * 2.0, a = pow(max(1.0 - d, 0.0), 2.2); gl_FragColor = vec4(uTube * a * uGlow * uOn * smoothstep(0.25, 0.9, uNight) * uExposure * (1.0 + 0.6 * uWet), 1.0); }`;

// quiet colours for the paint, picked by the hue the old sign had
const INKS = { red: ['#6d2a24', '#e9dcc0'], blue: ['#27405a', '#e6dcc2'], amber: ['#c9a04a', '#2a211a'], pink: ['#7b4a58', '#ecdcc8'], green: ['#2f4a3c', '#e6dcc2'] };
const hueOf = (hex) => { const n = parseInt(hex.slice(1), 16), r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255; return r > 200 && b > 150 && g < 120 ? 'pink' : b > r && b >= g * 0.9 ? 'blue' : g > r && g > b ? 'green' : r > 200 && g > 150 ? 'amber' : 'red'; };
const FONT = '"Noto Sans JP", "Hiragino Sans", "Yu Gothic", sans-serif';

function rng(seed) { let s = (seed * 2654435761) >>> 0 || 7; return () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; }; }

// lay the characters out, top to bottom on a tall sign, left to right on a wide one
function letters(x, txt, X, Y, W, H, draw) {
  const chars = [...txt], tall = H >= W, n = chars.length, cell = (tall ? H : W) / n, fs = Math.min(tall ? W : H, cell) * 0.86;
  x.textAlign = 'center'; x.textBaseline = 'middle';
  chars.forEach((ch, i) => {
    x.save(); x.translate(tall ? X + W / 2 : X + cell * (i + 0.5), tall ? Y + cell * (i + 0.5) : Y + H / 2);
    if (tall && (ch === 'ー' || ch === '｜')) { x.rotate(Math.PI / 2); ch = 'ー'; }
    draw(ch, fs); x.restore();
  });
}

function paint(kind, sg, cv, gv, seed) {
  const x = cv.getContext('2d'), g = gv.getContext('2d'), W = cv.width, H = cv.height, R = rng(seed), [base, ink] = INKS[hueOf(sg.col)], u = Math.min(W, H);
  g.fillStyle = '#000'; g.fillRect(0, 0, W, H);
  const m = u * 0.1;
  if (kind === 'enamel') {
    // a pressed steel plate, glass enamel on it, forty winters outside
    x.fillStyle = '#1c1a1c'; x.fillRect(0, 0, W, H);
    const gr = x.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, base); gr.addColorStop(1, base); x.fillStyle = gr; x.fillRect(m * 0.3, m * 0.3, W - m * 0.6, H - m * 0.6);
    x.globalAlpha = 0.16; x.fillStyle = '#fff'; x.fillRect(m * 0.3, m * 0.3, W - m * 0.6, H * 0.28); x.globalAlpha = 0.2; x.fillStyle = '#000'; x.fillRect(m * 0.3, H * 0.72, W - m * 0.6, H * 0.28 - m * 0.3); x.globalAlpha = 1;
    x.strokeStyle = ink; x.lineWidth = u * 0.022; x.strokeRect(m, m, W - 2 * m, H - 2 * m);
    x.fillStyle = ink; letters(x, sg.t, m * 1.5, m * 1.5, W - 3 * m, H - 3 * m, (ch, fs) => { x.font = `900 ${fs}px ${FONT}`; x.fillText(ch, 0, fs * 0.04); });
    // rain marks, rust from the edge and from the four screws, chips down to the steel
    for (let i = 0; i < 26; i++) { const px = R() * W, l = (0.15 + R() * 0.5) * H; const s = x.createLinearGradient(0, 0, 0, l); s.addColorStop(0, 'rgba(20,14,10,0.22)'); s.addColorStop(1, 'rgba(20,14,10,0)'); x.fillStyle = s; x.fillRect(px, R() * H * 0.4, 1 + R() * u * 0.012, l); }
    const rust = (px, py, r) => { const s = x.createRadialGradient(px, py, 0, px, py, r); s.addColorStop(0, 'rgba(92,44,22,0.95)'); s.addColorStop(0.45, 'rgba(120,62,28,0.55)'); s.addColorStop(1, 'rgba(120,62,28,0)'); x.fillStyle = s; x.beginPath(); x.arc(px, py, r, 0, 7); x.fill(); };
    for (let i = 0; i < 34; i++) { const e = Math.floor(R() * 4), t = R(), px = e === 0 ? t * W : e === 1 ? t * W : e === 2 ? R() * m * 0.6 : W - R() * m * 0.6, py = e === 0 ? R() * m * 0.6 : e === 1 ? H - R() * m * 0.8 : t * H; rust(px, py, u * (0.02 + R() * 0.055)); }
    for (const [px, py] of [[m * 0.62, m * 0.62], [W - m * 0.62, m * 0.62], [m * 0.62, H - m * 0.62], [W - m * 0.62, H - m * 0.62]]) { rust(px, py + u * 0.02, u * 0.07); x.fillStyle = '#2a2320'; x.beginPath(); x.arc(px, py, u * 0.016, 0, 7); x.fill(); x.fillStyle = 'rgba(255,255,255,0.35)'; x.beginPath(); x.arc(px - u * 0.004, py - u * 0.004, u * 0.006, 0, 7); x.fill(); }
    for (let i = 0; i < 9; i++) { const px = m + R() * (W - 2 * m), py = m + R() * (H - 2 * m), r = u * (0.008 + R() * 0.02); x.fillStyle = '#231c1a'; x.beginPath(); for (let k = 0; k < 7; k++) { const a = k / 7 * 6.28, rr = r * (0.5 + R()); x.lineTo(px + Math.cos(a) * rr, py + Math.sin(a) * rr); } x.fill(); rust(px, py + r, r * 1.6); }
    // a lamp on a bent arm lights it from above after dark
    const l = g.createRadialGradient(W / 2, -H * 0.05, 0, W / 2, -H * 0.05, Math.max(W, H) * 0.95); l.addColorStop(0, '#6a6a6a'); l.addColorStop(0.5, '#2c2c2c'); l.addColorStop(1, '#000'); g.fillStyle = l; g.fillRect(0, 0, W, H);
    g.globalCompositeOperation = 'multiply'; g.drawImage(cv, 0, 0); g.globalCompositeOperation = 'source-over';
  } else if (kind === 'box') {
    // a tin box with a milk glass face and two tubes inside
    x.fillStyle = '#26221f'; x.fillRect(0, 0, W, H);
    const fx = m * 0.55, fw = W - 2 * fx, fh = H - 2 * fx, face = hueOf(sg.col) === 'amber' ? '#e8d39a' : '#ece2cc';
    x.fillStyle = face; x.fillRect(fx, fx, fw, fh);
    x.fillStyle = base === '#c9a04a' ? '#3a2a1c' : base; letters(x, sg.t, fx + m * 0.6, fx + m * 0.6, fw - m * 1.2, fh - m * 1.2, (ch, fs) => { x.font = `900 ${fs}px ${FONT}`; x.fillText(ch, 0, fs * 0.04); });
    // a stripe of the shop's colour top and bottom, as the sign painter would
    x.fillStyle = base; x.fillRect(fx, fx, fw, u * 0.05); x.fillRect(fx, H - fx - u * 0.05, fw, u * 0.05);
    // what it gives off: the face, brighter along the tubes, dim in the corners, dirt gathered at the bottom
    g.drawImage(cv, 0, 0);
    const tall = H >= W, t = tall ? g.createLinearGradient(0, 0, W, 0) : g.createLinearGradient(0, 0, 0, H); for (const [o, c] of [[0, 0.5], [0.3, 1], [0.5, 0.82], [0.7, 1], [1, 0.5]]) t.addColorStop(o, `rgba(0,0,0,${1 - c})`); g.fillStyle = t; g.fillRect(0, 0, W, H);
    const e = tall ? g.createLinearGradient(0, 0, 0, H) : g.createLinearGradient(0, 0, W, 0); e.addColorStop(0, 'rgba(0,0,0,0.5)'); e.addColorStop(0.08, 'rgba(0,0,0,0)'); e.addColorStop(0.9, 'rgba(0,0,0,0)'); e.addColorStop(1, 'rgba(0,0,0,0.6)'); g.fillStyle = e; g.fillRect(0, 0, W, H);
    for (let i = 0; i < 60; i++) { g.fillStyle = `rgba(0,0,0,${0.2 + R() * 0.4})`; const r = u * (0.004 + R() * 0.012); g.beginPath(); g.arc(fx + R() * fw, H - fx - R() * R() * fh * 0.25, r, 0, 7); g.fill(); }
    g.fillStyle = '#000'; g.fillRect(0, 0, W, fx); g.fillRect(0, H - fx, W, fx); g.fillRect(0, 0, fx, H); g.fillRect(W - fx, 0, fx, H);
    // by day the same dirt shows on the glass, and the tin has rusted at the seams
    for (let i = 0; i < 40; i++) { x.fillStyle = `rgba(60,48,36,${0.05 + R() * 0.1})`; x.fillRect(fx + R() * fw, fx + R() * fh * 0.5, 1 + R() * 2, R() * fh * 0.5); }
    x.strokeStyle = 'rgba(110,60,30,0.6)'; x.lineWidth = u * 0.012; x.strokeRect(fx, fx, fw, fh);
  } else {
    // bent glass tube on a dark board: the one bright sign in the street
    const gr = x.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#231d22'); gr.addColorStop(1, '#151216'); x.fillStyle = gr; x.fillRect(0, 0, W, H);
    x.strokeStyle = '#3a3036'; x.lineWidth = u * 0.03; x.strokeRect(m * 0.4, m * 0.4, W - m * 0.8, H - m * 0.8);
    for (let i = 0; i < 20; i++) { x.fillStyle = `rgba(0,0,0,${0.1 + R() * 0.15})`; x.fillRect(R() * W, R() * H, 1 + R() * 2, R() * H * 0.3); }
    const tube = (c, lw, col, blur) => letters(c, sg.t, m * 1.3, m * 1.3, W - 2.6 * m, H - 2.6 * m, (ch, fs) => { c.font = `500 ${fs}px ${FONT}`; c.lineJoin = 'round'; c.lineCap = 'round'; c.lineWidth = fs * lw; c.strokeStyle = col; c.shadowColor = col; c.shadowBlur = blur * fs; c.strokeText(ch, 0, fs * 0.04); });
    tube(x, 0.05, '#5a4a50', 0); // the glass by day
    tube(g, 0.1, '#262626', 0.25); tube(g, 0.055, '#8a8a8a', 0.06); tube(g, 0.026, '#ffffff', 0);
    for (let i = 0; i < 5; i++) { const px = m * 1.3 + R() * (W - 2.6 * m), py = m * 1.3 + R() * (H - 2.6 * m); x.fillStyle = '#0e0c0e'; x.fillRect(px - u * 0.012, py - u * 0.012, u * 0.024, u * 0.024); } // the stand-offs
  }
}

export class ShopSigns {
  constructor(R) { this.R = R; this.items = new Map(); this.shells = new Map(); this.group = new THREE.Group(); R.scene.add(this.group); }
  clear() {
    for (const it of this.items.values()) { for (const k of ['mesh', 'wall', 'pool']) if (it[k]) { this.group.remove(it[k]); it[k].geometry.dispose(); it[k].material.dispose(); } it.tex.dispose(); it.glow.dispose(); }
    for (const s of this.shells.values()) { this.group.remove(s); s.geometry.dispose(); s.material.dispose(); }
    this.items.clear(); this.shells.clear(); if (this.metal) { this.metal.dispose(); this.metal = null; }
  }
  // which of the street's signs is the bright one, and what the others are
  kindOf(sg, i, list) { const star = list.findIndex((q) => /^[A-Z]+$/.test(q.t)); const bright = star >= 0 ? list[star].t : list[0].t; return sg.t === bright ? 'tube' : sg.ih >= 9 ? 'box' : i % 2 ? 'box' : 'enamel'; }
  // called for every sign whenever the renderer draws its text (first time, and again when the font has come)
  draw(q, list) {
    const R = this.R, sg = q.sg, i = list.indexOf(sg); let it = this.items.get(sg);
    if (!it) {
      const [x0, y0, z0, x1, y1, z1] = sg.box, [nx, nz] = sg.n, [rx, rz] = sg.r, w = Math.abs(rx) * (x1 - x0 + 1) + Math.abs(rz) * (z1 - z0 + 1), h = y1 - y0 + 1, d = Math.abs(nx) * (x1 - x0 + 1) + Math.abs(nz) * (z1 - z0 + 1);
      const c = [(x0 + x1 + 1) / 2, (y0 + y1 + 1) / 2, (z0 + z1 + 1) / 2], kind = this.kindOf(sg, i, list), PX = Math.min(64, Math.floor(1024 / Math.max(w, h)));
      const cv = document.createElement('canvas'), gv = document.createElement('canvas'); cv.width = gv.width = Math.round(w * PX); cv.height = gv.height = Math.round(h * PX);
      const tex = new THREE.CanvasTexture(cv), glow = new THREE.CanvasTexture(gv); for (const t of [tex, glow]) { t.colorSpace = THREE.NoColorSpace; t.anisotropy = 4; }
      const n = parseInt(sg.col.slice(1), 16), raw = new THREE.Vector3(((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255), warm = new THREE.Vector3(1.0, 0.82, 0.58);
      const tubeCol = kind === 'tube' ? new THREE.Vector3(1.0, 0.24, 0.13) : kind === 'box' ? warm.clone().lerp(raw, 0.12) : warm;
      const U = { ...R.U, tMap: { value: tex }, tGlow: { value: glow }, uOn: { value: 1 }, uGlow: { value: kind === 'tube' ? 3.4 : kind === 'box' ? 1.25 : 0.9 }, uTube: { value: tubeCol } };
      const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w + 0.1, h + 0.1), new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, uniforms: U }));
      mesh.position.set(c[0] + nx * (d / 2 + 0.06), c[1], c[2] + nz * (d / 2 + 0.06)); mesh.rotation.y = Math.atan2(nx, nz); this.group.add(mesh);
      // the tin it is made of, round the blocks
      const key = sg.box.join(); if (!this.shells.has(key)) {
        if (!this.metal) { const mc = document.createElement('canvas'); mc.width = mc.height = 8; const mx = mc.getContext('2d'); mx.fillStyle = '#2a2523'; mx.fillRect(0, 0, 8, 8); mx.fillStyle = '#1b1818'; mx.fillRect(0, 5, 8, 3); this.metal = new THREE.CanvasTexture(mc); this.metal.colorSpace = THREE.NoColorSpace; this.black = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1); this.black.needsUpdate = true; }
        const shell = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0 + 1.1, h + 0.1, z1 - z0 + 1.1), new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, uniforms: { ...R.U, tMap: { value: this.metal }, tGlow: { value: this.black }, uOn: { value: 0 }, uGlow: { value: 0 }, uTube: { value: warm } } }));
        shell.position.set(c[0], c[1], c[2]); this.group.add(shell); this.shells.set(key, shell);
      }
      // its light on the wall behind and the paving below
      const halo = (pw, ph, k) => new THREE.Mesh(new THREE.PlaneGeometry(pw, ph), new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: HFRAG, uniforms: { ...R.U, uOn: U.uOn, uGlow: { value: U.uGlow.value * k }, uTube: { value: tubeCol } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }));
      let wall = null, pool = null; const world = R.world;
      if (kind !== 'enamel') {
        const bx = Math.floor(c[0] - nx * (d / 2 + 0.5)), bz = Math.floor(c[2] - nz * (d / 2 + 0.5)); // is there a wall behind it?
        if (world.get(bx, Math.floor(c[1]), bz)) { wall = halo(w + 7, h + 7, kind === 'tube' ? 0.12 : 0.16); wall.position.set(c[0] - nx * (d / 2 - 0.03), c[1], c[2] - nz * (d / 2 - 0.03)); wall.rotation.y = Math.atan2(nx, nz); wall.renderOrder = 2; this.group.add(wall); }
        const px = c[0] + nx * (d / 2 + 2.2), pz = c[2] + nz * (d / 2 + 2.2); let gy = y0 - 1; while (gy > 0 && !world.get(Math.floor(px), gy, Math.floor(pz))) gy--;
        if (y0 - gy < 26) { const fall = 1 / (1 + (y0 - gy) * 0.09); pool = halo(w + 9, 11, (kind === 'tube' ? 0.3 : 0.22) * fall); pool.rotation.x = -Math.PI / 2; pool.rotation.z = Math.atan2(nx, nz); pool.position.set(px, gy + 1.03, pz); pool.renderOrder = 2; this.group.add(pool); }
      }
      it = { mesh, wall, pool, cv, gv, tex, glow, kind, U, key }; this.items.set(sg, it);
    }
    paint(it.kind, sg, it.cv, it.gv, 11 + i * 7); it.tex.needsUpdate = true; it.glow.needsUpdate = true;
  }
  // after the renderer has decided what shows and what sleeps: follow it, and take its plain letters away
  sync(signs) {
    for (const q of signs) {
      const it = this.items.get(q.sg); if (!it) continue; const on = q.mesh.visible, shell = this.shells.get(it.key);
      it.mesh.visible = on; if (it.wall) it.wall.visible = on; if (it.pool) it.pool.visible = on; if (shell) shell.visible = on; it.U.uOn.value = q.off ? 0 : 1; q.mesh.visible = false;
    }
  }
  dispose() { this.clear(); this.R.scene.remove(this.group); if (this.black) this.black.dispose(); }
}
