// One HDR target, a restrained bloom, and one final pass that does everything else: tone map, a touch of edge blur at speed,
// vignette. No film grain, no scanlines, no colour fringing. The picture should look like a clean night, not a filter.
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { CockpitPass } from './cockpit.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';

// One bad pixel (not a number) must never reach the blur: it takes the whole frame with it and the screen goes white. The usual test, !(x >= 0.),
// is one that Windows drivers are allowed to throw away, and they do. This one reads the bits of the number, which nothing can optimise out.
const SOUND = 'float okf(float x){ uint u = floatBitsToUint(x) & 0x7fffffffu; return u > 0x7f800000u ? 0. : clamp(x, 0., 64.); } vec3 ok3(vec3 c){ return vec3(okf(c.r), okf(c.g), okf(c.b)); }\n';

const Final = {
  uniforms: { tDiffuse: { value: null }, tBloom: { value: null }, uSpeed: { value: 0 }, uBoost: { value: 0 }, uFade: { value: 0 }, uExp: { value: 1 }, uAspect: { value: 1.7 }, uFlash: { value: 0 }, uLens: { value: 0 }, uT: { value: 0 } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }',
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse, tBloom; uniform float uSpeed, uBoost, uFade, uExp, uAspect, uFlash, uLens, uT; varying vec2 vUv;
    ${SOUND}float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
    vec3 aces(vec3 x){ return clamp((x * (2.51 * x + .03)) / (x * (2.43 * x + .59) + .14), 0., 1.); }
    // a few drops on the lens: they land, sit, slip a little and dry. xy = how far each bends the picture, z = where it is
    vec3 lens(vec2 uv){ vec3 o = vec3(0.); for (int i = 0; i < 2; i++) { float fi = float(i), n = 3.2 + 2.6 * fi; vec2 p = uv * vec2(uAspect, 1.) * n + fi * 4.7, c = floor(p); float s = h(c + fi * 31.), t = uT * (.16 + .1 * s) + s * 11., k = floor(t), f = t - k; float a = h(c * 1.7 + k * 3.1 + fi), b = h(c * 2.3 + k * 5.3); if (a > .2 * uLens) continue;
        vec2 d = fract(p) - vec2(.32 + .36 * b, .62 - .22 * f * f); d.x += .05 * sin(d.y * 12. + s * 9.); d.y *= .82; float r = (.05 + .13 * s * b) * smoothstep(0., .03, f) * (1. - .8 * smoothstep(.6, 1., f)), l = length(d), m = smoothstep(r, r * .62, l); o = mix(o, vec3(d / r, m), m); }
      return o; }
    void main(){
      vec2 c = vUv - vec2(.5, .55); float r = length(c * vec2(uAspect, 1.));
      float b = uSpeed * smoothstep(.45, 1.15, r) * .045 + uBoost * smoothstep(.42, 1.1, r) * .034; // on nitrous the picture runs out past you: only a small round of it, the car and the road it goes to, stands still
      vec3 col;
      if (b < .0008) col = ok3(texture2D(tDiffuse, vUv).rgb + texture2D(tBloom, vUv).rgb);
      else { col = vec3(0.); float j = h(gl_FragCoord.xy) * .25; for (int i = 0; i < 5; i++) { vec2 q = vec2(.5, .55) + c * (1. - b * (float(i) + j) * .25); col += ok3(texture2D(tDiffuse, q).rgb + texture2D(tBloom, q).rgb); } col /= 5.; }
      if (uLens > .01) { vec3 w = lens(vUv); if (w.z > .01) { float bw = dot(w.xy, w.xy); vec2 at = clamp(vUv - w.xy * vec2(.05, .085) * (.5 + bw), .002, .998); vec3 q = ok3(texture2D(tDiffuse, at).rgb + texture2D(tBloom, at).rgb); col = mix(col, min(q, vec3(8.)) * (1.12 - .5 * smoothstep(.5, 1.1, bw)) + .006, w.z * .8); } }
      col = min(ok3(col), vec3(12.));
      if (uBoost > .01) { // and light tears along its edge, in thin strokes that all point to where you are going
        vec2 q = c * vec2(uAspect, 1.); float a = atan(q.y, q.x) * 28., k = floor(a), s = h(vec2(k, 3.)), t = uT * (1.6 + 1.2 * s) + s * 17., g = h(vec2(k, floor(t))), l = r - .34 - .5 * h(vec2(k, 9.)) - .5 * fract(t);
        float w = abs(fract(a) - .5) * 2.; col += (vec3(.35, .75, 1.) + col) * uBoost * step(.62, g) * smoothstep(.5, .05, w / (.35 + .9 * r)) * smoothstep(0., .22, l) * smoothstep(.42, .95, r) * .17; }
      col += vec3(.1, .5, 1.) * uBoost * smoothstep(.6, 1.2, r) * .07 + vec3(1.) * uFlash * .25;
      col *= uExp * (1. - .34 * smoothstep(.6, 1.35, r));
      col = aces(col); col = col * col / (col + .0032); // a toe: the last of the haze goes to black, everything a driver reads stays where it was
      col = mix(pow(col * 12.92 / 12.92, vec3(1. / 2.2)), vec3(.027, .02, .04), uFade);
      gl_FragColor = vec4(col + (h(gl_FragCoord.xy + .5) - .5) / 255., 1.);
    }`,
};

export function createPost(renderer, scene, camera, { samples = 4, bloom = 0.5, cabin = null } = {}) {
  const size = renderer.getSize(new THREE.Vector2()), pr = renderer.getPixelRatio();
  const rt = new THREE.WebGLRenderTarget(size.x * pr, size.y * pr, { type: THREE.HalfFloatType, samples, resolveDepthBuffer: false }); // nobody reads the depth afterwards
  const composer = new EffectComposer(renderer, rt);
  composer.addPass(new RenderPass(scene, camera));
  const cp = new CockpitPass(() => cabin); composer.addPass(cp);
  const bp = new UnrealBloomPass(new THREE.Vector2(size.x * bloom, size.y * bloom), 0.32, 0, 1.0);
  composer.addPass(bp);
  bp.materialHighPassFilter.fragmentShader = bp.materialHighPassFilter.fragmentShader.replace(/vec4 texel = ([^;]+);/, 'vec4 texel = $1; texel = vec4(ok3(texel.rgb), 1.); texel.rgb *= min(1., 1.9 / max(texel.r, max(texel.g, max(texel.b, .01))));'); bp.materialHighPassFilter.fragmentShader = SOUND + bp.materialHighPassFilter.fragmentShader.replace('float v = luminance( texel.xyz );', 'float v = mix(luminance(texel.xyz), max(texel.r, max(texel.g, texel.b)), .38);'); // it draws a picture a quarter the size, and one look a point sees four of its sixteen pixels: a thin tube was there in one picture and gone in the next, and its glow blinked. Four looks see them all
  bp.materialHighPassFilter.fragmentShader = bp.materialHighPassFilter.fragmentShader.replace('void main() {', 'vec4 one(vec2 at) {').replace('texture2D( tDiffuse, vUv )', 'texture2D( tDiffuse, at )').replace('gl_FragColor = mix( outputColor, texel, alpha );', 'return mix( outputColor, texel, alpha );') + 'void main() { vec2 e = 1. / vec2(textureSize(tDiffuse, 0)); gl_FragColor = (one(vUv + e) + one(vUv - e) + one(vUv + vec2(e.x, -e.y)) + one(vUv + vec2(-e.x, e.y))) * .25; }';
  if (!/vec4 one\(vec2 at\) \{[^]*texture2D\( tDiffuse, at \)[^]*return mix\(/.test(bp.materialHighPassFilter.fragmentShader)) throw new Error('post.js: three.js has changed its glow shader');
  bp.materialHighPassFilter.needsUpdate = true; // red and blue tubes glow as soon as white ones do
  bp.compositeMaterial.uniforms.bloomFactors.value = [1, 0.75, 0.42, 0.16, 0.05]; // light clings to what burns: the wide veil turned walls and sky to milk
  // three.js stops each blur where its bell is still at 0.6 of its height, which draws a square round every lamp. A narrower bell is gone by the edge
  for (const m of bp.separableBlurMaterials) { const u = m.uniforms.gaussianCoefficients, n = u.value.length, s = n / 2.4; u.value = u.value.map((_, i) => Math.exp((-0.5 * i * i) / (s * s))); }
  const fin = new ShaderPass(Final); composer.addPass(fin);
  // the glow is added in the last pass: laying it over the picture first cost a second full screen with every sample of it, and a second resolve
  const quad = bp.fsQuad, paint = quad.render.bind(quad); quad.render = (r) => { if (quad.material !== bp.blendMaterial) paint(r); }; fin.uniforms.tBloom.value = bp.renderTargetsHorizontal[0].texture;
  return {
    composer, lens: fin.uniforms, bloom: bp, seat: cp,
    /** every material the passes draw with, so that their shaders can be asked for in time */
    materials: () => [bp.materialHighPassFilter, ...bp.separableBlurMaterials, bp.compositeMaterial, fin.material, ...(cabin ? [cp.q.material] : [])],
    setSize(w, h) { composer.setPixelRatio(renderer.getPixelRatio()); composer.setSize(w, h); const k = bloom * renderer.getPixelRatio(); bp.setSize(w * k, h * k); fin.uniforms.uAspect.value = w / h; },
    render(dt) { composer.render(dt); },
    dispose() { composer.dispose(); bp.dispose(); cp.dispose(); rt.dispose(); },
  };
}
