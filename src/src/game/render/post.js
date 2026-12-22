// One HDR target, a restrained bloom, and one final pass that does everything else: tone map, a touch of edge blur at speed,
// vignette. No film grain, no scanlines, no colour fringing. The picture should look like a clean night, not a filter.
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';

const Final = {
  uniforms: { tDiffuse: { value: null }, uSpeed: { value: 0 }, uBoost: { value: 0 }, uFade: { value: 0 }, uExp: { value: 1 }, uAspect: { value: 1.7 }, uFlash: { value: 0 } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }',
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse; uniform float uSpeed, uBoost, uFade, uExp, uAspect, uFlash; varying vec2 vUv;
    float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
    vec3 aces(vec3 x){ return clamp((x * (2.51 * x + .03)) / (x * (2.43 * x + .59) + .14), 0., 1.); }
    void main(){
      vec2 c = vUv - vec2(.5, .55); float r = length(c * vec2(uAspect, 1.));
      float b = uSpeed * smoothstep(.45, 1.15, r) * .045;
      vec3 col;
      if (b < .0008) col = texture2D(tDiffuse, vUv).rgb;
      else { col = vec3(0.); float j = h(gl_FragCoord.xy) * .25; for (int i = 0; i < 5; i++) col += texture2D(tDiffuse, vec2(.5, .55) + c * (1. - b * (float(i) + j) * .25)).rgb; col /= 5.; }
      if (!(col.r + col.g + col.b < 1e4)) col = vec3(0.);
      col += vec3(.1, .5, 1.) * uBoost * smoothstep(.6, 1.2, r) * .12 + vec3(1.) * uFlash * .25;
      col *= uExp * (1. - .34 * smoothstep(.6, 1.35, r));
      col = aces(col);
      col = mix(pow(col * 12.92 / 12.92, vec3(1. / 2.2)), vec3(.027, .02, .04), uFade);
      gl_FragColor = vec4(col + (h(gl_FragCoord.xy + .5) - .5) / 255., 1.);
    }`,
};

export function createPost(renderer, scene, camera, { samples = 4, bloom = 0.5 } = {}) {
  const size = renderer.getSize(new THREE.Vector2()), pr = renderer.getPixelRatio();
  const rt = new THREE.WebGLRenderTarget(size.x * pr, size.y * pr, { type: THREE.HalfFloatType, samples });
  const composer = new EffectComposer(renderer, rt);
  composer.addPass(new RenderPass(scene, camera));
  const bp = new UnrealBloomPass(new THREE.Vector2(size.x * bloom, size.y * bloom), 0.34, 0.5, 1.0);
  composer.addPass(bp);
  // one bad pixel must never be able to spread through the blur and take the whole frame with it
  bp.materialHighPassFilter.fragmentShader = bp.materialHighPassFilter.fragmentShader.replace(/vec4 texel = ([^;]+);/, 'vec4 texel = $1; if (!(texel.r + texel.g + texel.b < 1e4)) texel = vec4(0.);'); bp.materialHighPassFilter.needsUpdate = true;
  const fin = new ShaderPass(Final); composer.addPass(fin);
  return {
    composer, lens: fin.uniforms, bloom: bp,
    setSize(w, h) { composer.setPixelRatio(renderer.getPixelRatio()); composer.setSize(w, h); const k = bloom * renderer.getPixelRatio(); bp.setSize(w * k, h * k); fin.uniforms.uAspect.value = w / h; },
    render(dt) { composer.render(dt); },
    dispose() { composer.dispose(); bp.dispose(); rt.dispose(); },
  };
}
