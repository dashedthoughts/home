// THE AIR between the lens and the world: how the haze thickens towards the ground, how the sun and the city tint it, and the rays that stand in it.
// AIR is part of COMMON (lib.js) and is what fogged() asks. fogged() works out k = uFogD * metres; airThick() says how much more or less of it lies along this very line of sight.
//   k *= airThick(wp, v, d);       v = wp - cameraPosition, not normalised, d = its length. 1 = the even haze there always was
//   fc = airTint(fc, v / d, d);    the colour of the haze in this direction
// uAirY: how high the ground is under the car (the pass climbs, so never measure from nought). uFxFog 0..1: the rung 'fog'. Vertex shaders have this too, see sun.js.
import * as THREE from 'three';

export const AIR_U = { uFxFog: { value: 0 }, uAirY: { value: 0 }, uAirK: { value: new THREE.Vector4(0, 0, 0, 0) } }; // uAirK: free for whoever writes airThick

export const AIR = /* glsl */ `
uniform float uFxFog, uAirY; uniform vec4 uAirK;
float airThick(vec3 wp, vec3 v, float d){ return 1.; }
vec3 airTint(vec3 fc, vec3 dir, float d){ return fc; }
`;

/** THE RAYS, a small picture of their own that screen.js lays on. Made by post.js, and only where the ladder has rungs (never on LOW, a phone or the home page).
 *  E = { renderer, U, u, draw(material, target) }: u are the uniforms every pass over the finished picture shares (screen.js, EYE_U), draw paints one over a target */
export function createRays(E) {
  return {
    /** the picture as a texture, or null while there is none */
    get texture() { return null; },
    materials: () => [],
    /** W, H: the size of the whole picture in points */
    setSize(W, H) {},
    /** after the scene, before it is laid on. on: 0..1, the rung */
    render(on) {},
    dispose() {},
  };
}
