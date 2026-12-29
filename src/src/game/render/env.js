// THE SKY IN THE PAINT. A picture of the whole sky round the car, made by the game itself: the very sky that is drawn (lib.js, skyMaterial) with its cloud, its towers and its
// moon or sun at the brightness they really have, and the light of the signs further down the road. An octahedron unfolded into a square, zenith in the middle, half float.
// Beside it lie three duller ones, for what is less polished. What asks for it is city() in vehicles.js: paint, chrome, rims, glass.
//   skyLit(r, rough)     the light that comes from the way r, as a surface of that roughness gathers it. Not there in the plain make and on a phone, so whoever calls it stands behind the same switch
// uFxSky 0..1: the rung 'sky' of the ladder. At nought nothing is drawn here and nothing is read.
// It is made anew only when the hour, the weather or the place is another one, and bit by bit as you drive on: one small square a picture, never more.
import * as THREE from 'three';

const SIDE = 128, WIDE = [0, 0.14, 0.38, 0.85], LOD = [0, 0.6, 2, 3.2], STEP = 25; // points a side; how far each of the four gathers (radians), from how small a copy; metres until the signs are asked again
export const ENV_U = { uFxSky: { value: 0 }, tSky: { value: null }, uFxSkin: { value: 0 } };

export const ENV = /* glsl */ `
#if defined(LEAN) || defined(EARLY)
#else
uniform float uFxSky; uniform sampler2D tSky;
vec3 skyTile(vec2 o, float k){ return textureLod(tSky, (clamp(o * .5 + .5, ${(0.5 / SIDE).toFixed(6)}, ${(1 - 0.5 / SIDE).toFixed(6)}) + vec2(mod(k, 2.), floor(k * .5))) * .5, 0.).rgb; }
vec3 skyLit(vec3 r, float rough){
  r /= abs(r.x) + abs(r.y) + abs(r.z); vec2 o = r.xz; if (r.y < 0.) o = (1. - abs(o.yx)) * vec2(o.x < 0. ? -1. : 1., o.y < 0. ? -1. : 1.);
  float l = rough < .15 ? rough / .15 : rough < .4 ? 1. + (rough - .15) / .25 : min(3., 2. + (rough - .4) / .5), k = min(2., floor(l)); return mix(skyTile(o, k), skyTile(o, k + 1.), l - k); }
#endif
`;

/** LIGHT THROUGH THIN THINGS, uFxSkin 0..1, the rung 'skin'. No pass, no texture: a few sums where the light is known already.
 *  fleshed(nl, bend)  what comes on top of a light that stands at nl = dot(n, l) on skin: a soft red edge where light turns to shadow, wider the smaller the thing is (bend: 1 / radius in metres)
 *  through(V, l)      how much of a light behind a leaf reaches the eye: most when you look straight into it */
export const THIN = /* glsl */ `
#if defined(LEAN) || defined(EARLY)
#else
uniform float uFxSkin;
vec3 fleshed(float nl, float bend){ float c = clamp(bend * .07, .25, 1.); vec3 w = vec3(.62, .2, .1) * c, a = max(vec3(0.), (nl + w) / (1. + w)); return max(vec3(0.), a * a * (3. - 2. * min(a, vec3(1.))) - max(0., nl)) * smoothstep(.75, .1, nl) + vec3(.24, .04, .015) * c * smoothstep(-.5, .02, nl) * smoothstep(.5, .02, nl); }
float through(vec3 V, vec3 l){ float t = max(0., dot(-V, normalize(l))); return .15 * t + .85 * t * t * t * t; }
#endif
`;

export function createEnv(renderer, skyMat, U) {
  // eight triangles: over each of them the way to look changes evenly, so the card finds every point's way by itself
  const g = new THREE.BufferGeometry(), way = [[0, 1, 0], [1, 0, 0], [0, 0, 1], [-1, 0, 0], [0, 0, -1], [0, -1, 0], [0, -1, 0], [0, -1, 0], [0, -1, 0]], at = [0, 0, 1, 0, 0, 1, -1, 0, 0, -1, 1, 1, -1, 1, -1, -1, 1, -1];
  g.setAttribute('position', new THREE.Float32BufferAttribute(way.flat(), 3)); g.setAttribute('aO', new THREE.Float32BufferAttribute(at, 2)); g.setIndex([0, 1, 2, 0, 2, 3, 0, 3, 4, 0, 4, 1, 1, 5, 2, 2, 6, 3, 3, 7, 4, 4, 8, 1]);
  const vert = 'attribute vec2 aO; varying vec3 vD; void main(){ vD = position; gl_Position = vec4(aO, 0., 1.); }', flat = { side: THREE.DoubleSide, depthTest: false, depthWrite: false };
  const draw = new THREE.ShaderMaterial({ ...flat, transparent: true, uniforms: { ...skyMat.uniforms, uAt: { value: new THREE.Vector3() }, uMuch: { value: 1 } }, vertexShader: vert,
    fragmentShader: `${skyMat.fragmentShader.replace('void main(){', 'void theSky(){')}
      uniform vec3 uAt; uniform float uMuch;
      void main(){ theSky(); vec3 d = normalize(vD), c = min(gl_FragColor.rgb, vec3(6.)), b = normalize(uBody.xyz);
        c += uBodyC * smoothstep(cos(uBody.w * 1.5), cos(uBody.w * .8), dot(d, b)) * mix(9., 16., max(uSun, uLow)); // the picture has to hold its moon back, a mirror does not
        vec3 f = vec3(d.x, max(d.y, 0.), d.z); c += (airAt(uAt + f * 45.) * 1.1 + airAt(uAt + f * 110.) * .9) * smoothstep(.75, .02, d.y); // the signs further off, each in its own quarter of the sky
        c = mix(c, vec3(.014, .015, .02) + uGlowC * .012 + airAt(uAt) * .05, smoothstep(.0, -.06, d.y)); // and the road below
        gl_FragColor = vec4(c, uMuch); }` });
  const dull = new THREE.ShaderMaterial({ ...flat, uniforms: { tRaw: { value: null }, uR: { value: 0 }, uL: { value: 0 } }, vertexShader: vert, fragmentShader: /* glsl */ `
      uniform sampler2D tRaw; uniform float uR, uL; varying vec3 vD;
      vec2 fold(vec3 r){ r /= abs(r.x) + abs(r.y) + abs(r.z); vec2 o = r.xz; if (r.y < 0.) o = (1. - abs(o.yx)) * vec2(o.x < 0. ? -1. : 1., o.y < 0. ? -1. : 1.); return o * .5 + .5; }
      void main(){ vec3 n = normalize(vD), t = normalize(cross(n, abs(n.y) < .9 ? vec3(0., 1., 0.) : vec3(1., 0., 0.))), b = cross(n, t); vec4 s = vec4(0.);
        for (int i = 0; i < 24; i++) { float a = float(i) * 2.39996, q = sqrt((float(i) + .5) / 24.), w = 1. - .7 * q * q; s += vec4(textureLod(tRaw, fold(n + (t * cos(a) + b * sin(a)) * q * uR), uL).rgb * w, w); }
        gl_FragColor = vec4(s.rgb / s.a, 1.); }` });
  const mesh = new THREE.Mesh(g, draw), stage = new THREE.Scene(), cam = new THREE.Camera(); mesh.frustumCulled = false; stage.add(mesh); stage.matrixWorldAutoUpdate = false;
  let raw = null, four = null, turn = 0, left = 0; const seen = new Float32Array(20), now = new Float32Array(20), last = new THREE.Vector3(1e9, 0, 0);
  function open() { const o = { type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter }; raw = new THREE.WebGLRenderTarget(SIDE, SIDE, { ...o, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }); four = new THREE.WebGLRenderTarget(SIDE * 2, SIDE * 2, o); dull.uniforms.tRaw.value = raw.texture; U.tSky.value = four.texture; }
  function sky(much) { draw.uniforms.uMuch.value = much; mesh.material = draw; renderer.setRenderTarget(raw); renderer.render(stage, cam); }
  function tile(k) { four.viewport.set((k % 2) * SIDE, (k >> 1) * SIDE, SIDE, SIDE); dull.uniforms.uR.value = WIDE[k]; dull.uniforms.uL.value = LOD[k]; mesh.material = dull; renderer.setRenderTarget(four); renderer.render(stage, cam); }
  /** is it another hour, weather or place? */
  function other() { const k = skyMat.uniforms; let i = 0; for (const c of [k.uZen, k.uHor, k.uBand, k.uBodyC, U.uFog]) { now[i++] = c.value.r; now[i++] = c.value.g; now[i++] = c.value.b; } now[i++] = U.uCity.value; now[i++] = U.uDeep.value; const b = k.uBody.value; now[i++] = b.x / 4; now[i++] = b.y / 4; now[i++] = b.z / 4; let d = 0; for (i = 0; i < 20; i++) d = Math.max(d, Math.abs(now[i] - seen[i])); if (d > 0.01) seen.set(now); return d > 0.01; }
  return {
    materials: () => [draw, dull],
    /** before every picture. on: 0..1, the rung. p: where the car stands */
    render(on, p) {
      if (on <= 0) return; if (!raw) open(); const far = p.distanceToSquared(last), all = other() || far > 160 * 160; if (all || far > STEP * STEP) { last.copy(p); draw.uniforms.uAt.value.copy(p); left = all ? 0 : 15; turn = 0; } if (!all && !left) return;
      const rt = renderer.getRenderTarget(), auto = renderer.autoClear; renderer.autoClear = false;
      if (all) { sky(1); for (let k = 0; k < 4; k++) tile(k); } else { left--; const k = turn++ % 5; if (k) tile(k - 1); else sky(0.55); } // the old one goes over into the new
      renderer.autoClear = auto; renderer.setRenderTarget(rt);
    },
    dispose() { raw?.dispose(); four?.dispose(); draw.dispose(); dull.dispose(); g.dispose(); U.tSky.value = null; raw = null; },
  };
}
