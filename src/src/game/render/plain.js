// The plain ones: what stands in for a wall, a sign or a car while the card is still building its real shader. A few lines each, so they are ready
// in a moment: the colour that is baked into the points, a little light from above, windows on the towers, and the night's haze.
// Things made of light (halos, pools on the road, beams) have no stand-in: a second without them is not a hole.
import * as THREE from 'three';
import { U } from './lib.js';
import { kitUniforms } from './tokyo/kit/signbase.js';

const AIR = 'uniform vec3 uFog, uAmb; uniform float uFogD; varying vec3 vWp; vec3 air(vec3 c){ float k = uFogD * distance(vWp, cameraPosition); return mix(c, uFog, 1. - exp(-k * k - k * .35)); }';
const PLACE = `varying vec3 vWp; varying float vL; vec4 place(){ vec4 q = vec4(position, 1.); vec3 n = normal;
#ifdef USE_INSTANCING
  q = instanceMatrix * q; n = mat3(instanceMatrix) * n;
#endif
  q = modelMatrix * q; vWp = q.xyz; vL = .55 + .45 * normalize(mat3(modelMatrix) * n).y; return projectionMatrix * viewMatrix * q; }`;
const make = (side, attrs, colour, frag) => new THREE.ShaderMaterial({ side, uniforms: { uFog: U.uFog, uAmb: U.uAmb, uFogD: U.uFogD, uWin: U.uWin, tSign: kitUniforms.tSign, tFront: kitUniforms.tFront }, vertexShader: `${attrs} ${PLACE} void main(){ gl_Position = place(); ${colour} }`, fragmentShader: `${AIR} varying float vL; ${frag}` });
const C = 'varying vec4 vC;', FLAT = `${C} void main(){ gl_FragColor = vec4(air(vC.rgb), 1.); }`;
const LOOKS = {
  baked: (s) => make(s, `attribute vec4 aC; ${C}`, 'vC = vec4(aC.rgb * (1. + max(0., aC.a) * 5.), 1.);', FLAT),
  kit: (s) => make(s, 'attribute vec4 aC, aK, aE; varying vec4 vC, vK; varying vec3 vE; varying vec2 vUv;', 'vC = vec4(aC.rgb * aC.rgb, aC.a * 10.2); vK = aK; vE = aE.rgb; vUv = uv;', `varying vec4 vC, vK; varying vec3 vE; varying vec2 vUv; uniform sampler2D tSign, tFront;
    void main(){ float k = floor(vK.x + .5); vec3 c = vC.rgb, wall = c / (1. + .9 * max(c.r, max(c.g, c.b))) * (vec3(dot(uAmb, vec3(.3))) * (.6 + .7 * vL) + vec3(.012) + vE * vE * 3.) * .5, o;
      if (k < .5 || k == 7.) o = wall; else if (k == 1.) o = textureLod(tSign, vUv, 3.).rgb * c * vC.a * .8; else if (k == 2. || k == 3.) { vec4 t = texture2D(tFront, vUv); if (t.a < .5) discard; o = k == 2. ? t.rgb * c * vC.a : t.rgb * wall; }
      else if (k == 10.) { vec2 g = vUv / vec2(max(vK.w * .05, .5), 3.3), q = fract(g); o = wall + vec3(1., .8, .55) * .16 * step(fract(sin(dot(floor(g), vec2(12.99, 78.23))) * 43758.5), vC.a) * step(.2, q.x) * step(q.x, .8) * step(.28, q.y) * step(q.y, .75); } else o = c * vC.a * (k == 5. || k == 8. ? .35 : 1.);
      gl_FragColor = vec4(air(o), 1.); }`),
  tower: (s) => make(s, `attribute vec4 aF; attribute vec2 aH; varying vec4 vF; varying float vG;`, 'vF = aF; vG = aH.y;', `varying vec4 vF; varying float vG; uniform vec3 uWin[4]; float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
    void main(){ vec2 g = vF.xy / vec2(3.2, 3.6), i = floor(g), f = fract(g); float r = h(i + vF.z), w = step(.18, f.x) * step(f.x, .82) * step(.3, f.y) * step(f.y, .8), far = smoothstep(.6, .15, max(fwidth(g.x), fwidth(g.y))); vec3 c = vec3(.012, .014, .022) * vL * 2. + uWin[1] * vG * mix(.06, w * step(.7, r) * .5, far); gl_FragColor = vec4(air(c), 1.); }`),
  dark: (s) => make(s, '', '', 'void main(){ gl_FragColor = vec4(air(mix(uAmb, vec3(dot(uAmb, vec3(.33))), .6) * .5 * vL + .006), 1.); }'),
};
const which = (G) => { const A = G.attributes; return A.aF && A.aH ? 'tower' : A.aE && A.aC ? 'kit' : A.aC?.itemSize === 4 ? 'baked' : 'dark'; };

/** plainFor(ready) -> (object, its material, any) -> a material that is ready, or null. any: only to carry its points across, so it need not look like it */
export function plainFor(ready) {
  const made = new Map(), get = (k, side) => { const n = `${k}${side}`; if (!made.has(n)) made.set(n, LOOKS[k](side)); return made.get(n); };
  /** every plain look there is, one after another, so that they are built before anybody needs them */
  const all = function* () { for (const k in LOOKS) for (const side of [0, 2]) for (const many of k === 'kit' || k === 'dark' ? [false, true] : [false]) yield [get(k, side), many]; };
  return Object.assign((o, m, any = false) => {
    const G = o.geometry, x = Array.isArray(m) ? m[0] : m; if (!o.isMesh || !G.attributes.position || !G.attributes.normal && !any) return null;
    if (!any && (x.blending !== THREE.NormalBlending || !x.depthWrite || !x.depthTest || G.isInstancedBufferGeometry)) return null; // light, the sky, or a thing that finds its place in a shader of its own
    const p = get(any ? 'dark' : which(G), x.side); return ready(p, o) ? p : null;
  }, { all });
}
