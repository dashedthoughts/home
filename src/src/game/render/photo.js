// Photo mode, the darkroom. The night stands still (engine.js, develop): nothing here steps the game, it only walks a camera round the car and
// makes pictures of what is there. It has its own HDR picture with a readable depth, a lens blur that gathers light into discs in front of and behind the
// sharp part, the same glow as the game, and a last pass with the exposure, the look and the vignette. Loaded when it is opened, given back when it is closed.
import * as THREE from 'three';
import { FullScreenQuad } from 'three/examples/jsm/postprocessing/Pass.js';
import { SCREEN, EYE_U } from './screen.js';
import { GRADE, GRADE_U, tint } from './grade.js';
import { LOOKOUT, paths } from '../track/circuit.js';
import { createRig, roadRoom, yardRoom, openingPose, LENS } from './rig.js';

const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), V = (x, y, z) => new THREE.Vector3(x, y, z);
export { LENS };
export const SHAPES = { full: ['Full', 0], wide: ['16:9', 16 / 9], cine: ['21:9', 21 / 9], square: ['1:1', 1], post: ['4:5', 4 / 5], story: ['9:16', 9 / 16] };
// gain: colour of the light, low and high: what the shadows and the lights lean to, sat, con: contrast, mono: black and white, fade: the blacks lifted, grain
export const LOOKS = {
  plain: { name: 'Plain' },
  sodium: { name: 'Sodium', gain: [1.1, 0.99, 0.78], low: [0.012, 0, 0.012], high: [0.03, 0.01, -0.05], sat: 1.04, con: 1.12 },
  harbour: { name: 'Harbour', gain: [0.88, 1.0, 1.12], low: [-0.006, 0.012, 0.034], high: [0.02, 0.012, -0.03], sat: 0.8, con: 1.16 },
  neon: { name: 'Neon', gain: [1.04, 0.95, 1.1], low: [0.02, -0.004, 0.05], high: [0.02, -0.012, 0.02], sat: 1.42, con: 1.12 },
  silver: { name: 'Silver', con: 1.3, mono: 1, grain: 0.032 },
  roll: { name: 'Last roll', gain: [1.04, 1.0, 0.92], low: [0, 0.018, 0.02], high: [0.03, 0.012, -0.05], sat: 0.74, con: 0.94, fade: 0.055, grain: 0.028 },
};

const VERT = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }';
const OK = 'float okf(float x){ uint u = floatBitsToUint(x) & 0x7fffffffu; return u > 0x7f800000u ? 0. : clamp(x, 0., 48.); } vec3 ok3(vec3 c){ return vec3(okf(c.r), okf(c.g), okf(c.b)); }\n';
const LIN = 'uniform vec2 uNF; float lin(float d){ return uNF.x * uNF.y / (uNF.y - d * (uNF.y - uNF.x)); }\n';
// how wide a point is drawn, in parts of the picture's height: below nought in front of the sharp part, above it behind
// uFore: how much of that in front of it. What a wet road mirrors is as far away as the thing itself, so before a car that is sharp its image in the road is nearly sharp too
const COC = `${LIN}uniform vec4 uF; uniform float uFore; float coc(float z){ float a = z - uF.x, s = max(0., abs(a) - uF.y); return (a < 0. ? -uFore : 1.) * uF.z * min(1., s / (z + uF.w)); }\n`;
const SEEN = `#define WORLD t\n#define STILL\n${SCREEN}`, OVER = `#define LATER\n${SEEN}`; /* LATER: the light of the lamps hangs beside the car and not on the wall behind it. Under the lens it went soft with the wall, and close to the lamp it was gone */ // corners and rays, over the picture as it was taken (screen.js). Nothing smears: the night stands still
const pass = (uniforms, fragmentShader) => new THREE.ShaderMaterial({ uniforms, vertexShader: VERT, fragmentShader, depthTest: false, depthWrite: false });

export function createPhoto(engine, { garage = false, end = false } = {}) { // end: the closing shot of a run. The car stands on the lookout, or where it was wrecked
  const K = engine.darkroom, { renderer, canvas, fx, sim, world, warm } = K, S = sim.S, cam = world.camera, quad = new FullScreenQuad();
  const set = { mm: 50, roll: 0, blur: 0.5, focus: 0, auto: true, ev: 0, look: 'plain', vig: 0.35, shape: 'full', time: K.cfg().time, weather: K.cfg().weather }, was = { time: set.time, weather: set.weather };
  let rig = null, pose = null, car = null, start = null, raf = 0, dirty = 3, moved = true, gone = false, sized = '', busy = false, far = Infinity, free = null, dressed = true; const yard = garage || (end && /win|lose|dawn/.test(world.outro())), tun = S.tunnel && !yard;

  // ---- targets: made at the first picture, sized with it
  const half = { type: THREE.HalfFloatType, depthBuffer: false }, full = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: Math.max(4, K.samples || 0) });
  full.depthTexture = new THREE.DepthTexture(4, 4, THREE.UnsignedIntType);
  const soft = new THREE.WebGLRenderTarget(4, 4, half), small = [0, 1].map(() => new THREE.WebGLRenderTarget(4, 4, half)), eye = new THREE.WebGLRenderTarget(4, 4), one = new THREE.WebGLRenderTarget(1, 1, { depthBuffer: false }), eyeCam = new THREE.PerspectiveCamera(3, 1, 0.05, 60);
  eye.depthTexture = new THREE.DepthTexture(4, 4, THREE.UnsignedIntType);
  const uNF = { value: new THREE.Vector2(0.12, 4200) }, uF = { value: new THREE.Vector4() }, uA = { value: 1.7 }, uR = { value: 0.03 }, uFore = { value: 1 };
  // half the size, and how wide each point will be drawn beside its colour
  const pre = pass({ ...EYE_U, t: { value: full.texture }, d: { value: full.depthTexture }, uNF, uF, uFore, uP: { value: new THREE.Vector2() } }, `${OK}${COC}uniform sampler2D t, d; uniform vec2 uP; varying vec2 vUv;
    ${OVER}
    void main(){ vec3 c = vec3(0.); float n = 0., lo = 9., hi = -9.; for (int i = 0; i < 4; i++) { vec2 q = vUv + (vec2(i & 1, i >> 1) - .5) * uP; float k = coc(lin(texture2D(d, q).x)); vec3 s = ok3(screen(q, texture2D(t, q).rgb)); c += s; n += 1.; lo = min(lo, k); hi = max(hi, k); }
      gl_FragColor = vec4(c / n, -lo > hi ? lo : hi); }`);
  // the lens: light is gathered from a disc. What lies behind never runs over the car, what lies in front runs over everything
  const lens = (N) => pass({ t: { value: small[0].texture }, uA, uR, uPx: { value: 0.002 } }, `uniform sampler2D t; uniform float uA, uR, uPx; varying vec2 vUv;
    void main(){ float c0 = texture2D(t, vUv).a, m = uPx * 1.6, own = smoothstep(uPx * .5, uPx * 1.5, -texture2D(t, vUv).a); vec4 B = vec4(0.), F = vec4(texture2D(t, vUv).rgb, 1.) * own * .5; float n = 0.; // own: this point lies in front itself. Then it is all blur, however little, and goes over from sharp without a step
      for (int i = 0; i < ${N}; i++) { float r = sqrt((float(i) + .5) / ${N}.), a = float(i) * 2.39996323; vec2 q = r * uR * vec2(cos(a), sin(a)); vec4 s = texture2D(t, vUv + q / vec2(uA, 1.)); float l = r * uR, g = 1. + 5. * smoothstep(.55, 3.5, max(s.r, max(s.g, s.b))), f = clamp((-s.a - l + m) / m, 0., 1.) * step(uPx, -s.a); // a lamp keeps its strength and becomes a disc, instead of being thinned out to nothing
        B += vec4(s.rgb, 1.) * g * clamp((max(min(c0, s.a), 0.) - l + m) / m, 0., 1.); F += vec4(s.rgb, 1.) * g * f; n += f; }
      B.rgb /= max(B.a, 1e-4); F.rgb /= max(F.a, 1e-4); float f = max(own, clamp(n * 3.14159 / ${N}., 0., 1.)); gl_FragColor = vec4(mix(B.rgb, F.rgb, f), f); }`);
  const live = lens(K.samples > 2 ? 84 : 56), fine = lens(220);
  const fill = pass({ t: { value: small[1].texture }, uS: { value: new THREE.Vector2() } }, 'uniform sampler2D t; uniform vec2 uS; varying vec2 vUv; void main(){ vec4 c = texture2D(t, vUv) * 4.; for (int i = 0; i < 4; i++) { vec2 q = vec2(i < 2 ? -1. : 1., (i & 1) == 0 ? -1. : 1.); c += texture2D(t, vUv + q * uS) + 2. * texture2D(t, vUv + vec2(q.x + q.y, q.x - q.y) * .5 * uS * 1.4); } gl_FragColor = c / 16.; }');
  const mix = pass({ ...EYE_U, t: { value: full.texture }, d: { value: full.depthTexture }, b: { value: small[0].texture }, uNF, uF, uFore, uPx: { value: 0.002 } }, `${OK}${COC}uniform sampler2D t, d, b; uniform float uPx; varying vec2 vUv;
    ${OVER}
    void main(){ vec4 s = texture2D(b, vUv); float k = smoothstep(uPx * .6, uPx * 1.8, coc(lin(texture2D(d, vUv).x))); k = k + s.a - k * s.a; gl_FragColor = vec4(mix(ok3(screen(vUv, texture2D(t, vUv).rgb)), ok3(s.rgb), k), 1.); }`);
  const last = pass({ ...EYE_U, ...GRADE_U(), uLaid: { value: 1 }, t: { value: null }, g: { value: null }, uExp: { value: 1 }, uVig: { value: 0 }, uBox: { value: new THREE.Vector4(0, 0, 1, 1) }, uA, kGain: { value: V(1, 1, 1) }, kLow: { value: V(0, 0, 0) }, kHigh: { value: V(0, 0, 0) }, uK: { value: new THREE.Vector4(1, 1, 0, 0) }, uGr: { value: 0 }, uPart: { value: 1 } }, `${OK}uniform sampler2D t, g; uniform float uPart, uExp, uVig, uA, uGr; uniform vec4 uBox, uK; uniform vec3 kGain, kLow, kHigh; varying vec2 vUv;
    ${SEEN}
    ${GRADE}
    float h(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
    vec3 aces(vec3 x){ return clamp((x * (2.51 * x + .03)) / (x * (2.43 * x + .59) + .14), 0., 1.); }
    void main(){ vec3 w = texture2D(t, vUv).rgb; 
      #ifdef BARE
      #else
      if (uLaid > .5) w = screen(vUv, w); else w = airBeams(vUv, w);
      #endif
      vec3 c = min(ok3(w + texture2D(g, vUv).rgb * .55), vec3(12.)); vec2 p = (vUv - uBox.xy) / uBox.zw - .5; float r = length(p * vec2(1.15, 1.));
      c *= uExp * (1. - uVig * smoothstep(.22, .86, r)); c = aces(c); c = c * c / (c + .0032); c = pow(c, vec3(1. / 2.2));
      #ifndef BARE
      if (uGrade > 0.) c = graded(c); // the colours of the hour, as in the race: the look of the film goes on top
      #endif
      c *= kGain; float l = clamp(dot(c, vec3(.2126, .7152, .0722)), 0., 1.); c = mix(vec3(l), c, uK.x * (1. - uK.z)); c += kLow * (1. - l) * (1. - l) + kHigh * l * l;
      c = clamp(c, 0., 1.); vec3 s = c * c * (3. - 2. * c); c = uK.y > 1. ? mix(c, s, (uK.y - 1.) * 2.2) : mix(vec3(.42), c, uK.y); c = uK.w + c * (1. - uK.w);
      vec2 cell = floor(p * vec2(uA * uBox.z / uBox.w, 1.) * 760.); c += (h(cell) + h(cell + 71.) - 1.) * uGr * (.3 + 2.6 * l * (1. - l)); gl_FragColor = vec4(c + (h(gl_FragCoord.xy) - .5) / 255., uPart); }`); last.transparent = true; // uPart: how much of what is there already it covers, see fold()
  if (!K.rungs) for (const m of [pre, mix, last]) m.defines = { BARE: 1 }; // a phone or LOW: its shaders do not carry what is never there
  // one number back from the card: how far away the nearest thing in this little picture is, or the thing under a finger
  const ask = pass({ d: { value: null }, uNF: { value: new THREE.Vector2(0.05, 60) }, uAt: { value: V(0, 0, 0) } }, `${LIN}uniform sampler2D d; uniform vec3 uAt; varying vec2 vUv; void main(){ float z = 1.; if (uAt.z > .5) z = texture2D(d, uAt.xy).x; else for (int i = 0; i < 16; i++) z = min(z, texelFetch(d, ivec2(i & 3, i >> 2), 0).x); float m = clamp(lin(z) / 1000., 0., .99999); vec3 e = fract(m * vec3(1., 255., 65025.)); e.xy -= e.yz / 255.; gl_FragColor = vec4(e, 1.); }`), px = new Uint8Array(4);
  const draw = (m, to) => { quad.material = m; renderer.setRenderTarget(to); quad.render(renderer); };
  const metres = (tex, x, y, near, end) => { const u = ask.uniforms; u.d.value = tex; u.uNF.value.set(near, end); u.uAt.value.set(x || 0, y || 0, x == null ? 0 : 1); draw(ask, one); renderer.readRenderTargetPixels(one, 0, 0, 1, 1, px); renderer.setRenderTarget(null); return (px[0] / 255 + px[1] / 65025 + px[2] / 16581375) * 1000; };

  // ---- the camera
  const L = V(), P = V();
  function measure() { // how far the air is free from what we look at to where we want to stand: a lorry, a sign, a gantry, a garage door
    const me = world.player(), a = rig.settle(pose); L.set(a.tx, a.ty, a.tz); P.set(a.x, a.y, a.z); const d = L.distanceTo(P); if (d < 0.3) return Infinity;
    eyeCam.position.copy(L); eyeCam.up.set(0, 1, 0); if (Math.abs(P.y - L.y) > d * 0.99) eyeCam.up.set(1, 0, 0); eyeCam.lookAt(P); eyeCam.fov = (2 * Math.atan(0.14 / d) * 180) / Math.PI; eyeCam.far = d + 2; eyeCam.updateProjectionMatrix(); eyeCam.updateMatrixWorld();
    const show = me.root.visible; me.root.visible = false; renderer.setRenderTarget(eye); renderer.clear(); renderer.render(world.scene, eyeCam); me.root.visible = show; const z = metres(eye.depthTexture, null, null, 0.05, eyeCam.far); return z < d + 0.35 ? Math.max(0.05, z - 0.4) : Infinity;
  }
  const frameBox = (W = canvas.clientWidth, H = canvas.clientHeight) => { const a = W / H, k = SHAPES[set.shape][1] || a; return k > a ? { w: 1, h: a / k } : { w: k / a, h: 1 }; };
  const tanV = () => { const a = Math.max(0.2, canvas.clientWidth / Math.max(1, canvas.clientHeight)); return a >= 1 ? 18 / set.mm / a : 18 / set.mm; }; // the long side is a frame of film 36 mm wide
  let zoomTo = 1; // the part of the picture's height that is drawn: a frame, when it is saved
  const aim = (c) => { // world.js calls this where the driving camera would be placed
    const a = rig.settle(pose, far); L.set(a.tx, a.ty, a.tz); P.set(a.x, a.y, a.z); c.position.copy(P); c.up.set(0, 1, 0); if (P.distanceTo(L) < 0.12) L.set(a.x - Math.sin(pose.az), a.y - 0.4, a.z + Math.cos(pose.az)); c.lookAt(L); c.rotateZ((-set.roll * Math.PI) / 180); c.fov = (2 * Math.atan(tanV() * zoomTo) * 180) / Math.PI;
    free = a.d;
  };
  function place() {
    const me = world.player(), r = me.root, H = me.bike ? me.view.box[0] : 1.24; car = { x: r.position.x, y: r.position.y, z: r.position.z, h: -r.rotation.y, W: me.bike ? me.view.box[1] : me.W, L: me.L, H };
    const room = yard ? yardRoom(car, LOOKOUT.h, LOOKOUT.g || 0) : roadRoom(S.pi, S.pi ? S.bs : S.d, car); rig = createRig(room, car); pose = openingPose(room, car); start = { ...pose }; fit(); set.mm = start.mm;
  }
  /** the lens that has the whole car in the first picture, on a phone held either way */
  function fit() { const a = canvas.clientWidth / Math.max(1, canvas.clientHeight); start.mm = clamp(Math.round(a < 1 ? (18 * start.dist * a) / 2.75 : (18 / a) * (start.dist / 1.5)), 20, 50); }
  const wetNow = () => (garage ? S.wetNow : set.weather === 'rain' && !S.tunnel);
  /** the night as it stands, from here. The one thing of the drive that is touched is whether it rains, and it is put back at once */
  function look() { const w = S.wetNow, dt = dressed ? 1e-7 : 0; if (set.weather !== was.weather) S.wetNow = wetNow(); try { K.still(dt); } finally { S.wetNow = w; } dressed = true; }

  const focus = () => { cam.updateMatrixWorld(); return P.set(car.x, car.y + car.H * 0.45, car.z).applyMatrix4(cam.matrixWorldInverse).z * -1; };
  function size(W, H) {
    const key = `${W}x${H}`; if (sized === key) return; sized = key; renderer.setPixelRatio(1); renderer.setSize(W, H, false); full.setSize(W, H); soft.setSize(W, H); const w = Math.max(2, W >> 1), h = Math.max(2, H >> 1); for (const t of small) t.setSize(w, h);
    const g = Math.max(0.25, Math.min(0.5, 420 / H)); K.bloom.setSize(W * g, H * g); K.small(W, H); world.resize(W, H); world.sizeMirror(W, H); uA.value = W / H; pre.uniforms.uP.value.set(1 / W, 1 / H); mix.uniforms.uPx.value = 1 / H;
  }
  /** the finished picture is several, each a part of a point to one side, laid over each other: an edge between a lamp and the night is then as smooth as any other. The graphics card's own way mixes them before the light is developed, and that leaves steps */
  const SIDE = [[0.125, 0.375], [-0.375, 0.125], [0.375, -0.125], [-0.125, -0.375]];
  function fold(W, H, best) { if (!K.rungs) return picture(W, H, best); try { SIDE.forEach(([x, y], i) => { cam.setViewOffset(W, H, x, y, W, H); last.uniforms.uPart.value = 1 / (i + 1); picture(W, H, best); }); } finally { cam.clearViewOffset(); last.uniforms.uPart.value = 1; } }
  function picture(W, H, best = false) {
    size(W, H); renderer.info.reset(); look(); warm.look(Infinity); world.renderSun(K.on('shadow'), !!K.rungs); world.renderMirror(); const box = best ? 1 / zoomTo : 1;
    renderer.setRenderTarget(full); renderer.clear(); renderer.render(world.scene, cam); K.sight(full, cam, K.on, { cut: true });
    const z = set.auto ? Math.max(0.4, focus()) : set.focus; if (set.auto) set.focus = z; const R = set.blur * 0.034 * clamp(Math.pow(set.mm / 50, 0.55), 0.62, 1.6) * box;
    uNF.value.set(cam.near, cam.far); uF.value.set(z, set.auto ? 1.75 : Math.min(1.2, z * 0.09), R * (1 + 0.35 * clamp(z / 12, 0, 1)), z * 0.18); uR.value = uF.value.z; uFore.value = garage ? 1 : set.weather === 'rain' && !S.tunnel ? 0.4 : 0.75; let from = full;
    if (R > 0.0012) { const g = best ? fine : live, n = best ? 220 : K.samples > 2 ? 84 : 56; g.uniforms.uPx.value = 2 / H; draw(pre, small[0]); draw(g, small[1]); const e = Math.max(1.2 / small[1].height, (uR.value / Math.sqrt(n)) * 0.85); fill.uniforms.uS.value.set(e / uA.value, e); draw(fill, small[0]); draw(mix, soft); from = soft; }
    K.bloom.render(renderer, null, from, 0.016, false);
    const u = last.uniforms, k = LOOKS[set.look], b = frameBox(); u.t.value = from.texture; u.uLaid.value = from === full ? 1 : 0; u.g.value = K.bloom.renderTargetsHorizontal[0].texture; u.uExp.value = 1.15 * 2 ** set.ev; u.uVig.value = set.vig; if (best) u.uBox.value.set(0, 0, 1, 1); else u.uBox.value.set((1 - b.w) / 2, (1 - b.h) / 2, b.w, b.h);
    tint(u, set.time, set.weather === 'rain', garage || fx.grade === false ? 0 : K.on('relief')); u.kGain.value.set(...(k.gain || [1, 1, 1])); u.kLow.value.set(...(k.low || [0, 0, 0])); u.kHigh.value.set(...(k.high || [0, 0, 0])); u.uK.value.set(k.sat ?? 1, k.con ?? 1, k.mono || 0, k.fade || 0); u.uGr.value = k.grain || 0; const was = renderer.autoClear; renderer.autoClear = was && u.uPart.value === 1; draw(last, null); renderer.autoClear = was;
  }
  function render(fine = false) { if (gone || busy) return; const r = K.pixelRatio(); if (moved) { moved = false; far = Infinity; far = measure(); } (fine ? fold : picture)(Math.max(2, Math.round(canvas.clientWidth * r)), Math.max(2, Math.round(canvas.clientHeight * r))); }

  const heard = new Set(), tell = () => { for (const f of heard) f(api); };
  let step = null, t0 = 0, calm = 0;
  function frame(now) { if (gone) return; raf = requestAnimationFrame(frame); const dt = Math.min(0.05, (now - (t0 || now)) / 1000); t0 = now; if (step?.(dt)) touch(); if (K.fetch(8)) touch(false); if (dirty > 0) { dirty--; render(); if (!dirty) { tell(); calm = 8; } } else if (calm > 0 && !--calm && K.rungs) render(true); } // nobody has touched anything for a moment: once more, as fine as it can be
  const touch = (m = true) => { dirty = Math.max(dirty, 2); if (m) moved = true; };

  const api = {
    set, get pose() { return pose; }, get free() { return free; }, box: () => frameBox(), tunnel: tun, state: () => S, get car() { return car; }, render, metres: () => measure(),
    on(f) { heard.add(f); return () => heard.delete(f); },
    /** what the hands do between two pictures: f(dt) → has anything moved? */
    hands(f) { step = f; },
    draw() { const mm = start.mm; fit(); if (set.mm === mm && start.mm !== mm) { set.mm = start.mm; tell(); } sized = ''; touch(false); if (!raf) render(); }, dress: (cfg) => ({ ...cfg, time: set.time, weather: set.weather }),
    orbit(a, e) { pose.az += a; pose.el += e; touch(); },
    /** nearer or further. The step is a part of the way, so it is as fine close by as it is quick from afar */
    zoom(k) { if (free != null && k < 1 && free < pose.dist - 0.3) pose.dist = Math.max(0.6, free); pose.dist *= k; touch(); },
    /** walk: metres to the right and ahead as the camera sees it, and up */
    move(r, f, u = 0) { const c = Math.cos(pose.az), n = Math.sin(pose.az); pose.x += -c * r - n * f; pose.z += -n * r + c * f; pose.y += u; touch(); },
    height(y) { pose.y = y; touch(); },
    home() { const { mm, ...p } = start; Object.assign(pose, p); set.mm = mm; set.roll = 0; set.auto = true; touch(); tell(); },
    change(p) {
      const sky = ('time' in p && p.time !== set.time) || ('weather' in p && p.weather !== set.weather); Object.assign(set, p); set.mm = clamp(set.mm, ...LENS); if ('focus' in p) set.auto = false;
      if (sky) { world.applyConfig(api.dress(K.cfg())); dressed = false; } touch(false); dirty = 3; tell();
    },
    /** sharp here: a point of the screen, 0..1 from the top left */
    point(x, y) { const z = metres(full.depthTexture, x, 1 - y, cam.near, cam.far); if (z > 0.2) { set.focus = Math.min(z, 400); set.auto = Math.abs(z - focus()) < 2.2 && Math.hypot(x - 0.5, y - 0.5) < 0.3 ? set.auto : false; dirty = 2; tell(); } return z; },
    sound() { const b = K.bus?.(); if (!b) return; const { ac, out, noise } = b, now = ac.currentTime; for (const [at, f, g, d] of [[0, 3400, 0.5, 0.018], [0.012, 900, 0.42, 0.03], [0.085, 2600, 0.36, 0.02], [0.1, 620, 0.3, 0.04]]) { const s = ac.createBufferSource(), q = ac.createBiquadFilter(), v = ac.createGain(); s.buffer = noise; q.type = 'bandpass'; q.frequency.value = f; q.Q.value = 0.9; v.gain.setValueAtTime(0, now + at); v.gain.linearRampToValueAtTime(g, now + at + 0.002); v.gain.exponentialRampToValueAtTime(0.0005, now + at + d); s.connect(q); q.connect(v); v.connect(out); s.start(now + at, Math.random() * 0.5, d + 0.05); } },
    /** the picture, at twice the window's size, only what is inside the frame. sign: a word for the corner */
    async save(sign = '', font = 'sans-serif') {
      if (busy || gone) return null; const w = canvas.clientWidth, h = canvas.clientHeight, b = frameBox(), a = (w * b.w) / (h * b.h), most = Math.min(8192, renderer.capabilities.maxTextureSize, renderer.capabilities.maxRenderbufferSize || 8192); let H = Math.sqrt((4 * w * h) / a), W = H * a; const k = Math.min(1, most / Math.max(W, H)); W = Math.round((W * k) / 2) * 2; H = Math.round((H * k) / 2) * 2;
      busy = true; let blob = null; try {
        zoomTo = b.h; K.fetch(700); fold(W, H, true); let from = canvas;
        if (sign) { const c = document.createElement('canvas'), g = c.getContext('2d'), q = Math.min(W, H); c.width = W; c.height = H; g.drawImage(canvas, 0, 0); g.font = `700 ${Math.round(q * 0.026)}px ${font}`; g.letterSpacing = `${(q * 0.026 * 0.34).toFixed(1)}px`; g.fillStyle = 'rgba(255,255,255,.86)'; g.textBaseline = 'alphabetic'; g.shadowColor = 'rgba(0,0,0,.5)'; g.shadowBlur = q * 0.008; g.fillText(sign, q * 0.045, H - q * 0.045); from = c; }
        const made = new Promise((r) => { from.toBlob(r, 'image/png'); }); zoomTo = 1; busy = false; sized = ''; render(); blob = await made; // what is on the canvas was read when it was asked for: it can go back to its size at once
      } finally { zoomTo = 1; busy = false; sized = ''; }
      touch(false); return { blob, W, H };
    },
    close() {
      if (gone) return; gone = true; cancelAnimationFrame(raf); heard.clear(); step = null; if (set.time !== was.time || set.weather !== was.weather) world.applyConfig(K.cfg());
      for (const t of [full, soft, ...small, eye, one]) { t.depthTexture?.dispose(); t.dispose(); } for (const m of [pre, live, fine, fill, mix, last, ask]) m.dispose(); quad.dispose(); engine.develop(null);
    },
  };
  engine.develop(api); fx.photo = aim; // from here on the world asks us where the camera is
  place(); render(); render(); raf = requestAnimationFrame(frame); return api;
}
