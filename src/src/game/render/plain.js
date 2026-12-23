// The plain ones: what stands in for a wall, a sign or a car while the card is still building its real shader. A few lines each, so they are ready
// in a moment: the colour that is baked into the points, a little light from above, windows on the towers, and the night's haze.
// Things made of light (halos, pools on the road, beams) have no stand-in: a second without them is not a hole.
import * as THREE from 'three';
import { U } from './lib.js';

const AIR = 'uniform vec3 uFog, uAmb; uniform float uFogD; varying vec3 vWp; vec3 air(vec3 c){ float k = uFogD * distance(vWp, cameraPosition); return mix(c, uFog, 1. - exp(-k * k - k * .35)); }';
const PLACE = `varying vec3 vWp; varying float vL; vec4 place(){ vec4 q = vec4(position, 1.); vec3 n = normal;
#ifdef USE_INSTANCING
  q = instanceMatrix * q; n = mat3(instanceMatrix) * n;
#endif
  q = modelMatrix * q; vWp = q.xyz; vL = .55 + .45 * normalize(mat3(modelMatrix) * n).y; return projectionMatrix * viewMatrix * q; }`;
const make = (side, attrs, colour, frag) => new THREE.ShaderMaterial({ side, uniforms: { uFog: U.uFog, uAmb: U.uAmb, uFogD: U.uFogD, uWin: U.uWin }, vertexShader: `${attrs} ${PLACE} void main(){ gl_Position = place(); ${colour} }`, fragmentShader: `${AIR} varying float vL; ${frag}` });
const C = 'varying vec4 vC;', FLAT = `${C} void main(){ gl_FragColor = vec4(air(vC.rgb), 1.); }`;
const LOOKS = {
  baked: (s) => make(s, `attribute vec4 aC; ${C}`, 'vC = vec4(aC.rgb * (1. + max(0., aC.a) * 5.), 1.);', FLAT),
  kit: (s) => make(s, `attribute vec4 aC, aE; ${C} uniform vec3 uAmb;`, 'vec3 c = aC.rgb * aC.rgb, e = aE.rgb * aE.rgb * 3.; float g = aC.a * 10.2; vC = vec4(c * (uAmb * vL + e + .012) + c * min(g, 1.4) * .55, 1.);', FLAT),
  tower: (s) => make(s, `attribute vec4 aF; attribute vec2 aH; varying vec4 vF; varying float vG;`, 'vF = aF; vG = aH.y;', `varying vec4 vF; varying float vG; uniform vec3 uWin[4]; float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
    void main(){ vec2 g = vF.xy / vec2(3.2, 3.6), i = floor(g), f = fract(g); float r = h(i + vF.z), w = step(.18, f.x) * step(f.x, .82) * step(.3, f.y) * step(f.y, .8), far = smoothstep(.6, .15, max(fwidth(g.x), fwidth(g.y))); vec3 c = vec3(.012, .014, .022) * vL * 2. + uWin[1] * vG * mix(.06, w * step(.7, r) * .5, far); gl_FragColor = vec4(air(c), 1.); }`),
  dark: (s) => make(s, '', '', 'void main(){ gl_FragColor = vec4(air(uAmb * .35 * vL + .006), 1.); }'),
};
const which = (G) => { const A = G.attributes; return A.aF && A.aH ? 'tower' : A.aE && A.aC ? 'kit' : A.aC?.itemSize === 4 ? 'baked' : 'dark'; };

/** plainFor(ready) -> (object, its material, any) -> a material that is ready, or null. any: only to carry its points across, so it need not look like it */
export function plainFor(ready) {
  const made = new Map();
  return (o, m, any = false) => {
    const G = o.geometry, x = Array.isArray(m) ? m[0] : m; if (!o.isMesh || !G.attributes.position || !G.attributes.normal && !any) return null;
    if (!any && (x.blending !== THREE.NormalBlending || (x.transparent && !x.depthWrite) || G.isInstancedBufferGeometry)) return null; // light, or a thing that finds its place in a shader of its own
    const k = any ? 'dark' : which(G), n = `${k}${x.side}`; if (!made.has(n)) made.set(n, LOOKS[k](x.side)); return ready(made.get(n), o) ? made.get(n) : null;
  };
}
