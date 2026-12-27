// THE SUN: one warm light, low over the horizon, and the shadows it throws. SUN is part of COMMON (lib.js), so every shader has it, also the vertex shaders of the
// rain: whatever may only stand in a fragment shader (gl_FragCoord, dFdx) goes behind #ifndef VERTEX.
//   float seen = sunSeen(wp, n);          1 = the sun reaches this point, 0 = something stands in between. n: which way the surface looks
//   light += sunFall(wp, n, seen);        the sun's own light on a surface: comes on top of the light that is there, and is multiplied by the colour of the surface with it
// Both are called on lines of their own in the road, the walls, the ground, the mountain, the cars and the things in the street. What sunOn() and the streaks draw is
// multiplied by seen there. uFxSun: 0..1, the rung 'shadow' of the ladder. 0 = no shadow map is drawn and none may be read. uSunC is black whenever there is no sun.
// uPass: 0 the picture itself, 1 the wet road's mirror, 2 the driving mirrors, 3 the shadow map: in 1 and 2 the cheapest look there is.
import * as THREE from 'three';

const none = () => { const t = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1); t.needsUpdate = true; return t; };
/** all of it lies in U (lib.js). tSun: what stands still, tSunCar: what moves. uSunM, uSunCarM: from the world into them. uSunBox: whatever the shader wants to know of their size */
export const SUN_U = {
  uFxSun: { value: 0 }, uPass: { value: 0 },
  tSun: { value: none() }, uSunM: { value: new THREE.Matrix4() }, uSunBox: { value: new THREE.Vector4(1, 1, 1, 1) },
  tSunCar: { value: none() }, uSunCarM: { value: new THREE.Matrix4() },
};

export const SUN = /* glsl */ `
uniform float uFxSun, uPass;
float sunSeen(vec3 wp, vec3 n){ return 1.; }
float sunSeenFast(vec3 wp){ return 1.; }
vec3 sunFall(vec3 wp, vec3 n, float seen){ return vec3(0.); }
`;

/** made by world.js, once. h = { renderer, scene, camera, U, place: () => the map in use, me: () => your car } */
export function createSun(h) {
  return {
    /** the materials it draws with, for warm.js: a material, or [material, true] for one that is worn by many copies at once (instanced) */
    materials: () => [],
    /** before every picture (engine.js, photo.js), after everything has its place and before the mirrors. on: 0..1, the rung. Draw the still map only when the car has moved on */
    render(on, S) {},
    /** another map, another time of day, another quality: what was drawn no longer holds */
    stale() {},
    /** nobody needs it for now (LOW, a small card): give the maps back */
    rest() {},
    dispose() {},
  };
}
