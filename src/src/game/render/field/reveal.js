// THE FIRST MACHINE COMES OUT: once, when both races of light are won, in the room where you choose your colour. Ten seconds, one take, no word before it stands.
// The lobby goes dark and only the thin line under the cloth is left. Six lines, one in each colour, run over the glass from behind the lens and into one, and the lens goes after them. What six colours of light make together is white: it runs in under the cloth.
// The cloth falls. Nothing. Then two sheets of light part from the middle and draw what stands there, everything is full in one picture, and the lens goes round its flank and comes to rest where the lens of the lobby stands. So the lobby is there without a cut.
// Pure numbers, worked out from the time alone (test/line.test.mjs); room.js draws them, switch.js hands them over, engine.js counts the time.
import * as THREE from 'three';
import { COLOURS } from '../../line.js';

/** ms. gone: the lobby is dark and the lens stands far off · run: the lines on the floor · fly: the lens after them · fall: the cloth, as long as it is made for (cover.js) · draw, shut: the light, and the covers after it · full: all of it in one picture · name, start: the words · end: the lobby */
export const T = { gone: 900, run: [1150, 2850], fly: [1300, 3900], hem: [2800, 3100], fall: [3700, 5300], out: [5150, 5500], draw: [5750, 6550], shut: [6400, 7000], full: 7150, name: 8800, start: 9400, end: 10000 };
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), mix = (a, b, k) => a + (b - a) * k, part = (a, b, t) => clamp((t - a) / (b - a), 0, 1), smooth = (a, b, t) => { const k = part(a, b, t); return k * k * (3 - 2 * k); }, softer = (a, b, t) => { const k = part(a, b, t); return k * k * k * (k * (k * 6 - 15) + 10); };
const DEG = Math.PI / 180;

/** where the lens is. far = where the covered thing stands in the lobby (room.js, farOf), rest = the lens of the lobby { p, look, fov }, wide = how much farther off it has to stay on an upright picture */
export function lensAt(t, far, rest, wide) {
  const from = [-far.x, rest.p[1], rest.p[2] - far.z], k = softer(...T.fly, t), e = softer(T.draw[0] - 200, T.end, t), creep = part(T.fly[0] + 1200, T.end, t);
  const a = 64 * DEG * (1 - 0.14 * (1 - (1 - creep) ** 2)) * (1 - e), d = mix(4.3 * wide, rest.p[2], e) - 0.5 * wide * Math.sin(Math.PI * e), h = mix(0.42, rest.p[1], e), near = [Math.sin(a) * d, h, Math.cos(a) * d], eye = mix(0.46, rest.p[1], e), aim = softer(T.fly[0] - 250, T.fly[0] + 1300, t); // it turns to what it goes to before it is half way
  return { p: near.map((v, i) => mix(from[i], v, k)), look: [mix(from[0], 0, aim), mix(from[1], eye, k), 0], fov: mix(mix(rest.fov, rest.fov * 1.16, k), rest.fov, e), shift: Math.max(1 - k, e) };
}

/** what the room shows at t: the same as switch.js gives it, and `moment` for what only this has. me: is it still VEKTOR that stands in front? */
export function reveal(t) {
  const o = { draw: null, tip: [0, 0], haze: 0, seam: 0, ring: 0, glass: 1, wave: [-1, 0], motes: 0, cover: 1, empty: false, sparks: null }, before = t < T.gone;
  const M = (o.moment = { t, near: !before, hem: 0.1, fall: -1, dark: 0, thin: 1 - smooth(2300, 2900, t), head: 0, tail: 0, marks: before ? 1 - smooth(350, 800, t) : 0 });
  if (before) { const k = 1 - smooth(200, 750, t); o.haze = o.seam = o.ring = k; o.empty = t > 700; o.draw = { x: 1.42 * (1 - smooth(260, 680, t)), shut: 1 - smooth(60, 360, t), lamps: 0.62 * (1 - smooth(300, 680, t)), sheet: 0, cut: 0.8 * smooth(200, 300, t), strokes: 0.4 * k * smooth(100, 300, t) }; return o; }
  const run = part(...T.run, t); M.head = run ** 1.35; M.tail = smooth(T.run[1] - 250, T.hem[1] + 350, t); M.fall = part(...T.fall, t); M.hem = mix(0.1, 1, smooth(...T.hem, t)) * (1 - smooth(...T.out, t));
  const s = part(...T.draw, t), x = 1.45 * (s * s * (1.6 - 0.6 * s)), on = t >= T.draw[0];
  if (t < T.full) o.draw = { x: on ? x : 0, shut: part(...T.shut, t), lamps: 0.5, sheet: on ? smooth(T.draw[0], T.draw[0] + 80, t) * (1 - smooth(T.draw[1] - 120, T.draw[1] + 40, t)) * 0.16 : 0, cut: on ? 0.75 * (1 - smooth(T.draw[1] - 80, T.draw[1] + 60, t)) : 0, strokes: on ? smooth(T.draw[0], T.draw[0] + 200, t) * (1 - smooth(T.shut[0] + 100, T.full, t)) : 0 };
  M.dark = t < T.full ? 1 : 0; // what the light has not reached is there, and black: it stands in front of what shines behind it
  const up = smooth(T.full, T.full + 1500, t); o.haze = 0.12 * smooth(T.draw[1], T.full, t) + (t >= T.full ? 0.25 + 0.63 * up : 0); o.seam = t >= T.full ? 0.5 + 0.5 * up : 0; o.ring = t >= T.full ? 1 : 0; o.motes = t >= T.end ? 1 : 0;
  if (t >= T.full) { const a = (t - T.full) / 1000; if (a < 0.9) o.wave = [a * 30, 0.7 * (1 - smooth(0.25, 0.9, a))]; }
  return o;
}

/** the six lines on the glass. from = where the lens stood when it was dark; they end under the cloth, at the middle of the machine */
export function createSix(low) {
  const n = low ? 48 : 96, P = [], I = [], L = COLOURS.map((c) => new THREE.Color(c.hex)); // [how far along, which side, which line]
  for (let l = 0; l < 6; l++) for (let i = 0; i <= n; i++) { const s = (i / n) ** 1.0; for (const side of [-1, 1]) P.push(s, side, l); if (i < n) { const a = (l * (n + 1) + i) * 2; I.push(a, a + 1, a + 2, a + 2, a + 1, a + 3); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I);
  const u = { uFrom: { value: new THREE.Vector2(0, 40) }, uTo: { value: new THREE.Vector2(0, 0.66) }, uGo: { value: new THREE.Vector3(0, 0, 0) }, uCol: { value: L }, uGap: { value: 0.34 } };
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    vertexShader: `uniform float uGap; uniform vec2 uFrom, uTo; uniform vec3 uCol[6]; varying vec3 vC; varying vec4 vS;
      void main(){ float s = position.x, l = position.z, one = smoothstep(.50, .88, s); vec2 d = uTo - uFrom; float far = length(d); d /= far; vec2 n = vec2(-d.y, d.x); float half_ = .42, o = (l - 2.5) * uGap * (1. - one);
        vec2 q = uFrom + d * far * s + n * (o + position.y * half_); vS = vec4(s, position.y * half_, far, one); vC = mix(uCol[int(l + .5)], vec3(.17), smoothstep(.76, .90, s)); gl_Position = projectionMatrix * modelViewMatrix * vec4(q.x, .006, q.y, 1.); }`,
    fragmentShader: `precision highp float; varying vec3 vC; varying vec4 vS; uniform vec3 uGo; // uGo: the tip, the end that runs after it, how bright
      void main(){ float s = vS.x, v = abs(vS.y), px = max(fwidth(vS.y), 1e-5), w = max(.0055, px * .75), back = (uGo.x - s) * vS.z; if (back < 0. || s < uGo.y) discard;
        float core = (1. - smoothstep(w - px * .5, w + px * .5, v)) * min(1., .0055 / w + .3), tip = exp(-back / 1.6), k = (.75 + 2.6 * tip) * uGo.z, fade = smoothstep(.42, .16, v);
        gl_FragColor = vec4((vC * (core * 1.5 + (.05 * exp(-v / .03) + .006 * exp(-v / .14)) * fade) + vec3(.5) * core * tip * .35) * k, 1.); }` }));
  m.frustumCulled = false; m.renderOrder = 6; m.visible = false; m.userData.now = true;
  return { mesh: m, show(M, from, tall) { m.visible = !!M && M.near && M.head > 0 && M.tail < 1; if (!m.visible) return; u.uFrom.value.set(from[0] + (tall ? 0.9 : -0.55), from[2] + 1.5); u.uGap.value = tall ? 0.2 : 0.34; /* all six in an upright picture */ u.uGo.value.set(M.head, M.tail, 1); }, dispose() { g.dispose(); m.material.dispose(); } };
}

/** the few long lines that say what the light finds, drawn just ahead of it: the back from nose to tail, read off the skin itself, the lower edge of the shell, and the two wheels. put(points): a line, metres, x to the side you look at */
export function outline(me, put) {
  const a = me.body.children[0].geometry.attributes.position.array, N = 52, z0 = -1.18, z1 = 1.3, top = new Array(N).fill(-9); for (let i = 0; i < a.length; i += 3) { if (Math.abs(a[i]) > 0.09) continue; const j = Math.floor(((a[i + 2] - z0) / (z1 - z0)) * N); if (j >= 0 && j < N) top[j] = Math.max(top[j], a[i + 1]); }
  const back = []; for (let j = 0; j < N; j++) if (top[j] > 0.2) back.push([0, top[j], z0 + ((j + 0.5) / N) * (z1 - z0)]); for (let r = 0; r < 2; r++) for (let j = 1; j < back.length - 1; j++) back[j][1] = (back[j - 1][1] + 2 * back[j][1] + back[j + 1][1]) / 4; if (back.length > 3) put(back, 0.006);
  for (const [z, y, r] of [[-0.902, 0.322, 0.34], [0.9, 0.385, 0.385]]) { const c = []; for (let i = 0; i <= 48; i++) { const b = (i / 48) * Math.PI * 2; c.push([0.2, y + Math.sin(b) * r, z + Math.cos(b) * r]); } put(c, 0.006); }
}
