// One HDR target, a restrained bloom, and one final pass that does everything else: tone map, a touch of edge blur at speed,
// vignette. No film grain, no scanlines, no colour fringing. The picture should look like a clean night, not a filter.
// The order: the scene, with its depth -> the small pictures (dark corners, rays) -> the cabin over the world, if somebody sits in it -> the glow -> the last pass.
// What the small pictures hold, and the smear of motion, is laid over the WORLD only: in the cabin's own pass when you sit in it, in the last pass otherwise (screen.js).
import * as THREE from 'three';
import { FullScreenQuad } from 'three/examples/jsm/postprocessing/Pass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { CockpitPass } from './seats.js';
import { U, COMMON } from './lib.js';
import { SCREEN, DEPTH, EYE_U, opened, createAo } from './screen.js';
import { createRays } from './air.js';
import { createBeam } from './beam.js';
import { GRADE, GRADE_U } from './grade.js';
import { GAS_U } from './light-air.js';

// One bad pixel (not a number) must never reach the blur: it takes the whole frame with it and the screen goes white. The usual test, !(x >= 0.),
// is one that Windows drivers are allowed to throw away, and they do. This one reads the bits of the number, which nothing can optimise out.
const SOUND = 'float okf(float x){ uint u = floatBitsToUint(x) & 0x7fffffffu; return u > 0x7f800000u ? 0. : clamp(x, 0., 64.); } vec3 ok3(vec3 c){ return vec3(okf(c.r), okf(c.g), okf(c.b)); }\n';

const Final = {
  uniforms: { ...EYE_U, ...GRADE_U(), uAirZ: GAS_U.uAirZ, uLaid: { value: 1 }, uSeat: { value: 0 }, tDiffuse: { value: null }, tBloom: { value: null }, uSpeed: { value: 0 }, uStreak: { value: 0 }, uRun: { value: 1 }, uBoost: { value: 0 }, uFade: { value: 0 }, uExp: { value: 1 }, uAspect: { value: 1.7 }, uFlash: { value: 0 }, uLens: { value: 0 }, uT: { value: 0 }, uEdge: { value: new THREE.Vector3() } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }',
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse, tBloom; uniform vec4 uAirZ; uniform vec3 uEdge; uniform float uSpeed, uSeat, uStreak, uRun, uBoost, uFade, uExp, uAspect, uFlash, uLens, uT; varying vec2 vUv;
    #define WORLD tDiffuse
    ${SCREEN}
    #ifndef BARE
    ${GRADE}
    #endif
    ${SOUND}float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
    vec3 aces(vec3 x){ return clamp((x * (2.51 * x + .03)) / (x * (2.43 * x + .59) + .14), 0., 1.); }
    // a few drops on the lens: they land, sit, slip a little and dry. xy = how far each bends the picture, z = where it is
    vec3 lens(vec2 uv){ vec3 o = vec3(0.); for (int i = 0; i < 2; i++) { float fi = float(i), n = 3.2 + 2.6 * fi; vec2 p = uv * vec2(uAspect, 1.) * n + fi * 4.7, c = floor(p); float s = h(c + fi * 31.), t = uT * (.16 + .1 * s) + s * 11., k = floor(t), f = t - k; float a = h(c * 1.7 + k * 3.1 + fi), b = h(c * 2.3 + k * 5.3); if (a > .2 * uLens) continue;
        vec2 d = fract(p) - vec2(.32 + .36 * b, .62 - .22 * f * f); d.x += .05 * sin(d.y * 12. + s * 9.); d.y *= .82; float r = (.05 + .13 * s * b) * smoothstep(0., .03, f) * (1. - .8 * smoothstep(.6, 1., f)), l = length(d), m = smoothstep(r, r * .62, l); o = mix(o, vec3(d / r, m), m); }
      return o; }
    void main(){
      vec2 c = vUv - vec2(.5, .55); float r = length(c * vec2(uAspect, 1.));
      float b = (uSpeed * smoothstep(.45, 1.15, r) * .045 + uBoost * smoothstep(.42, 1.1, r) * .034) * (1. - uFxBlur) * uRun * (1. - uSeat); /* in the seat the world has it already (seats.js), and the hands stay sharp. The true smear stands in for it. uRun: 0 = no motion blur of any kind is wanted */ // on nitrous the picture runs out past you: only a small round of it, the car and the road it goes to, stands still
      vec3 col = vec3(0.), glow = vec3(0.); int n = b < .0008 ? 1 : 5; float j = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))); // each point begins somewhere else on the first fifth of the way, so five looks make one smear. Beginning all at nearly the same spot they made five copies: the signs at the rim had their letters twice
      #ifdef CALM
      n = 1; col = ok3(textureLod(tDiffuse, vUv, 0.).rgb); glow = ok3(textureLod(tBloom, vUv, 0.).rgb); // the garage, where nothing drives
      #else
      for (int i = 0; i < 5; i++) if (i < n) { vec2 q = n == 1 ? vUv : vec2(.5, .55) + c * (1. - b * (float(i) + j) * .2); col += ok3(textureLod(tDiffuse, q, 0.).rgb); glow += ok3(textureLod(tBloom, q, 0.).rgb); } col /= float(n);
      #endif
      #ifdef EDGE
      if (uEdge.z > 0. && n == 1) {
        vec3 t = col / (1. + col), lo = t, hi = t, all = vec3(0.); for (int i = 0; i < 4; i++) { vec2 o = i < 2 ? vec2(float(i) * 2. - 1., 0.) : vec2(0., float(i) * 2. - 5.); vec3 q = ok3(textureLod(tDiffuse, vUv + o * uEdge.xy, 0.).rgb); q /= 1. + q; lo = min(lo, q); hi = max(hi, q); all += q; }
        t = clamp(t + (t - all * .25) * .55 * uEdge.z, lo, hi); col = t / max(1. - t, vec3(.01)); }
      #endif
      if (uLaid > .5) col = screen(vUv, col);                       // everything that is laid over the world, once and outside the loop: on Windows a loop is written out in full, with all the loops inside it
      col += glow / float(n);
      #ifndef CALM
      { float e = uStreak * uRun * smoothstep(.62, 1.25, r); if (e > .02) { // what burns at the rim, a lamp or a tube, is drawn out a little along the way it goes. Only what is brighter than white, so nothing else is touched
        vec3 g = vec3(0.); for (int i = 0; i < 6; i++) { vec3 a = ok3(textureLod(tDiffuse, vec2(.5, .55) + c * (1. - .075 * e * (float(i) + j) / 6.), 0.).rgb); g += min(max(a - 1.1, 0.), 5.) * (1. - float(i) / 7.); } col += g * .1 * e; } }
      if (uLens > .01) { vec3 w = lens(vUv); if (w.z > .01) { float bw = dot(w.xy, w.xy); vec2 bent = clamp(vUv - w.xy * vec2(.05, .085) * (.5 + bw), .002, .998); vec3 q = ok3(textureLod(tDiffuse, bent, 0.).rgb + textureLod(tBloom, bent, 0.).rgb); col = mix(col, min(q, vec3(8.)) * (1.12 - .5 * smoothstep(.5, 1.1, bw)) + .006, w.z * .8); } }
      #endif
      col = min(ok3(col), vec3(12.));
      #ifndef CALM
      if (uBoost > .01) { // and light tears along its edge, in thin strokes that all point to where you are going
        vec2 q = c * vec2(uAspect, 1.); float a = atan(q.y, q.x) * 28., k = floor(a), s = h(vec2(k, 3.)), t = uT * (1.6 + 1.2 * s) + s * 17., g = h(vec2(k, floor(t))), l = r - .34 - .5 * h(vec2(k, 9.)) - .5 * fract(t);
        float w = abs(fract(a) - .5) * 2.; col += (vec3(.35, .75, 1.) + col) * uBoost * step(.62, g) * smoothstep(.5, .05, w / (.35 + .9 * r)) * smoothstep(0., .22, l) * smoothstep(.42, .95, r) * .17; }
      #endif
      col += vec3(.1, .5, 1.) * uBoost * smoothstep(.6, 1.2, r) * .07 + vec3(1.) * uFlash * .25;
      col *= uExp * (1. - mix(.34, .15, uAirZ.w) * smoothstep(.6, 1.35, r)); // in the world of light the sky is lightest at its rim
      col = aces(col); col = col * col / (col + .0032); // a toe: the last of the haze goes to black, everything a driver reads stays where it was
      col = mix(pow(col * 12.92 / 12.92, vec3(1. / 2.2)), vec3(.027, .02, .04), uFade);
      #ifndef BARE
      if (uGrade > 0.) col = graded(col); // the colours of the hour (grade.js)
      #endif
      gl_FragColor = vec4(col + (h(gl_FragCoord.xy + .5) - .5) / 255., 1.);
    }`,
};

/** rungs: may any effect stand here (ladder.top)? Without them there is no depth to read, no small picture and no second look at anything. movers: who has a movement of his own (screen.js, from the world) */
export function createPost(renderer, scene, camera, { samples = 4, bloom = 0.5, cabin = () => null, rungs = false, air = false /* no rungs, but the light in the air (light-air.js) */, makes = false, movers = null } = {}) {
  const size = renderer.getSize(new THREE.Vector2()), pr = renderer.getPixelRatio(), W0 = Math.max(1, Math.floor(size.x * pr)), H0 = Math.max(1, Math.floor(size.y * pr));
  const make = () => new THREE.WebGLRenderTarget(W0, H0, { type: THREE.HalfFloatType, samples, resolveDepthBuffer: false }); // the depth is only settled to one sample a point when somebody reads it
  const world = make(), inside = make(); // the world, and the world with the cabin over it: that one is asked for behind the first pictures (prime)
  if (rungs || air) { world.depthTexture = new THREE.DepthTexture(W0, H0, THREE.UnsignedIntType); world.depthTexture.minFilter = world.depthTexture.magFilter = THREE.NearestFilter; }
  const quad = new FullScreenQuad(), draw = (material, target) => { const was = renderer.autoClear; renderer.autoClear = false; quad.material = material; renderer.setRenderTarget(target); quad.render(renderer); renderer.autoClear = was; };
  const u = EYE_U, E = { renderer, U, u, draw }, ao = rungs ? createAo(E) : null, rays = rungs ? createRays(E, COMMON + DEPTH) : null, beam = rungs ? createBeam(E, DEPTH) : null, blank = { ao: u.tAo.value, rays: u.tRays.value, beam: u.tBeam.value };
  const cp = new CockpitPass(cabin); if (!rungs) cp.q.material.defines = { BARE: 1 }; else if (makes) cp.q.material.userData.pass = {};
  const bp = new UnrealBloomPass(new THREE.Vector2(size.x * bloom, size.y * bloom), 0.32, 0, 1.0);
  bp.materialHighPassFilter.fragmentShader = bp.materialHighPassFilter.fragmentShader.replace(/vec4 texel = ([^;]+);/, 'vec4 texel = $1; texel = vec4(ok3(texel.rgb), 1.); texel.rgb *= min(1., 1.9 / max(texel.r, max(texel.g, max(texel.b, .01))));'); bp.materialHighPassFilter.fragmentShader = SOUND + bp.materialHighPassFilter.fragmentShader.replace('float v = luminance( texel.xyz );', 'float v = mix(luminance(texel.xyz), max(texel.r, max(texel.g, texel.b)), .38);'); // it draws a picture a quarter the size, and one look a point sees four of its sixteen pixels: a thin tube was there in one picture and gone in the next, and its glow blinked. Four looks see them all
  bp.materialHighPassFilter.fragmentShader = bp.materialHighPassFilter.fragmentShader.replace('void main() {', 'vec4 one(vec2 at) {').replace('texture2D( tDiffuse, vUv )', 'texture2D( tDiffuse, at )').replace('gl_FragColor = mix( outputColor, texel, alpha );', 'return mix( outputColor, texel, alpha );') + 'void main() { vec2 e = 1. / vec2(textureSize(tDiffuse, 0)); gl_FragColor = (one(vUv + e) + one(vUv - e) + one(vUv + vec2(e.x, -e.y)) + one(vUv + vec2(-e.x, e.y))) * .25; }';
  if (!/vec4 one\(vec2 at\) \{[^]*texture2D\( tDiffuse, at \)[^]*return mix\(/.test(bp.materialHighPassFilter.fragmentShader)) throw new Error('post.js: three.js has changed its glow shader');
  bp.materialHighPassFilter.needsUpdate = true; // red and blue tubes glow as soon as white ones do
  const CLING = [1, 0.75, 0.42, 0.16, 0.05], WIDE = [1, 0.8, 0.55, 0.3, 0.12]; /* the second: in the world of light (light-air.js), where there is air for it to hang in */ bp.compositeMaterial.uniforms.bloomFactors.value = CLING; // light clings to what burns: the wide veil turned walls and sky to milk
  // three.js stops each blur where its bell is still at 0.6 of its height, which draws a square round every lamp. A narrower bell is gone by the edge
  for (const m of bp.separableBlurMaterials) { m.fragmentShader = m.fragmentShader.replace(/texture2D\( colorTexture, ([^)]+) \)/g, 'textureLod(colorTexture, $1, 0.)'); /* a picture without small versions: the same, and Windows need not work out in a loop which of them it would be */ const u = m.uniforms.gaussianCoefficients, n = u.value.length, s = n / 2.4; u.value = u.value.map((_, i) => Math.exp((-0.5 * i * i) / (s * s))); }
  const lens = {}; for (const k in Final.uniforms) lens[k] = k in EYE_U && k !== 'uLaid' ? EYE_U[k] : { value: Final.uniforms[k].value };
  let thick = true; /* is there any light in the air? only asked with air */ const own0 = rungs ? {} : air ? { BARE: 1, AIR: 1, EDGE: 1 } : { BARE: 1, EDGE: 1 }, fin = new THREE.ShaderMaterial({ uniforms: lens, vertexShader: Final.vertexShader, fragmentShader: Final.fragmentShader, defines: { ...own0 }, depthTest: false, depthWrite: false }); if (makes) fin.userData.pass = { ...own0 }; // two makes (rich.js): the garage is opened with the short one
  for (const k of ['uSpeed', 'uBoost', 'uRun', 'uAspect']) cp.q.material.uniforms[k] = lens[k];
  // the glow is added in the last pass: laying it over the picture first cost a second full screen with every sample of it, and a second resolve
  const own = bp.fsQuad, paint = own.render.bind(own); own.render = (r) => { if (own.material !== bp.blendMaterial) paint(r); }; lens.tBloom.value = bp.renderTargetsHorizontal[0].texture;
  const last = { eye: new THREE.Matrix4(), turned: new THREE.Matrix4() }, from0 = new THREE.Vector3(), here0 = new THREE.Vector3(), step0 = new THREE.Matrix4(); /* where the lens stood in the last picture (screen.js, fill) */ let bare = 1 /* 0 in the race of light in the city: its walls are light, and light has no dark corners */, seen = camera, W = W0, H = H0, tick = 0, cuts = -1, first = true, wanted = 0, primed = false;
  /** what stands over a picture that has a depth of its own: the small pictures are drawn for it, and the shared uniforms tell of this lens. smear: 0..1. open: how much longer the shutter stays open (nitrous). feign: metres the lens is said to have come since, though everything stands (engine.js, costs). dt: seconds since the last one. For photo.js too */
  function sight(target, cam, on, { dt = 0, cut = false, smear = 0, open = 1, feign = 0 } = {}) {
    if (U.uDark.value.w > 0) bare = 0; else if (bare < 1) bare = Math.min(1, bare + dt); u.uFxAo.value = ao ? on('ao') * bare : 0; u.uFxRays.value = rays ? on('rays') : 0; u.uFxBeam.value = beam ? on('beam') : 0; u.uFxBlur.value = rungs && dt > 0 ? smear : 0; tick = (tick + 1) % 64; u.uTick.value = tick;
    u.tDepth.value = target.depthTexture; u.uDots.value.set(1 / target.width, 1 / target.height, target.width, target.height); u.uNearFar.value.set(cam.near, cam.far); u.uInvP.value.copy(cam.projectionMatrixInverse); u.uCamW.value.copy(cam.matrixWorld);
    u.uCut.value = cut ? 1 : 0; u.uShut.value = opened(open, dt); here0.setFromMatrixPosition(cam.matrixWorld); if (cut) { from0.copy(here0); last.eye.copy(cam.matrixWorldInverse); }
    if (feign) { from0.setFromMatrixColumn(cam.matrixWorld, 2).multiplyScalar(feign).add(here0); u.uCut.value = 0; }
    last.turned.copy(cam.matrixWorldInverse).multiply(step0.makeTranslation(here0.x - from0.x, here0.y - from0.y, here0.z - from0.z)); if (feign) last.eye.copy(last.turned); u.uBack.value.copy(cam.projectionMatrix).multiply(step0.copy(last.turned).multiply(cam.matrixWorld)); seen = cam;
    if (u.uFxBlur.value > 0) movers?.fill(u, cam, last, dt);
    if (u.uFxAo.value > 0) ao.render(u.uFxAo.value); if (u.uFxRays.value > 0) rays.render(u.uFxRays.value); if (u.uFxBeam.value > 0) beam.render(u.uFxBeam.value); u.tBeam.value = beam?.texture || blank.beam; u.tAo.value = ao?.texture || blank.ao; u.tRays.value = rays?.texture || blank.rays;
  }
  const small = (w, h) => { ao?.setSize(w, h); rays?.setSize(w, h); beam?.setSize(w, h); };
  /** this picture is now the last one */
  const turn = () => { from0.copy(here0); last.eye.copy(seen.matrixWorldInverse); movers?.turn(); };
  return {
    lens, bloom: bp, seat: cp, eye: u, sight, small, rungs, // small(W, H): the size of the picture the small ones belong to (photo.js has its own)
   
    /** every material the passes draw with, so that their shaders can be asked for in time: those of the first picture, the one that lays the seat over it, and those of the effects, which come behind (warm.js, lift) */
    /** false: the floor under LOW goes without it */ air(v) { thick = v; },
    materials: () => [bp.materialHighPassFilter, ...bp.separableBlurMaterials, bp.compositeMaterial, fin], seats: () => (cabin ? [cp.q.material] : []), effects: () => [...(ao ? ao.materials() : []), ...(rays ? rays.materials() : []), ...(beam ? beam.materials() : [])],
    setSize(w, h) {
      const p = renderer.getPixelRatio(); W = Math.max(1, Math.floor(w * p)); H = Math.max(1, Math.floor(h * p)); world.setSize(W, H); inside.setSize(W, H); small(W, H); const k = bloom * p; bp.setSize(w * k, h * k); lens.uAspect.value = w / h; /* a small picture that the page draws larger: its edges a little firmer, as they will be seen, never past what stands beside them, so nothing gets a rim */ lens.uEdge.value.set(1 / W, 1 / H, rungs || p > (globalThis.devicePixelRatio || 1) * 0.97 ? 0 : 1); first = true;
      if ((primed && cabin()) || cp.enabled) renderer.initRenderTarget(inside);
    },
    /** on: (rung) => 0..1. dt: seconds of the drive since the last picture. cuts: counts up whenever the lens jumps (world.js). smear: 0 = nothing may smear now (garage, reduced motion, a menu) */
    render({ on = () => 0, dt = 0, cut = 0, smear = 1, open = 1, feign = 0 } = {}) {
      const was = renderer.autoClear; renderer.autoClear = false; const cold = first || cut !== cuts; first = false; cuts = cut;
      wanted = air ? GAS_U.uGas.value.x * +thick : rungs ? GAS_U.uGas.value.x + on('ao') + on('rays') + on('beam') + on('blur') * smear : 0; world.resolveDepthBuffer = wanted > 0;
      renderer.setRenderTarget(world); renderer.clear(); renderer.render(scene, camera); let from = world;
      sight(world, camera, wanted > 0 ? on : () => 0, { dt, cut: cold, smear: on('blur') * smear, open, feign });
      if (cp.enabled) { cp.render(renderer, inside, world); from = inside; } lens.uLaid.value = wanted > 0 && !cp.enabled ? 1 : 0; lens.uSeat.value = cp.enabled ? 1 : 0;
      { const on = GAS_U.uAirZ.value.w > 0.5; bp.compositeMaterial.uniforms.bloomFactors.value = on ? WIDE : CLING; bp.strength = on ? 0.3 : 0.32; } bp.render(renderer, null, from, dt, false); lens.tDiffuse.value = from.texture; draw(fin, null); turn(); renderer.autoClear = was;
    },
    /** every pass of the small pictures once, where nobody sees it: many cards finish a shader with the first thing it draws, and a rung that comes back in a drive must not stop it */
    prime() { primed = true; if (cabin()) renderer.initRenderTarget(inside); /* and the second picture, for the first time somebody sits down */ if (!rungs) return; const t = renderer.getRenderTarget(); ao.render(1); rays.render(1, true); beam.render(1, true); renderer.setRenderTarget(t); },
    dispose() { ao?.dispose(); rays?.dispose(); beam?.dispose(); bp.dispose(); cp.dispose(); fin.dispose(); quad.dispose(); for (const t of [world, inside]) { t.depthTexture?.dispose(); t.dispose(); } u.tDepth.value = null; u.tAo.value = blank.ao; u.tRays.value = blank.rays; u.tBeam.value = blank.beam; },
  };
}
