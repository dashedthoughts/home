// WHAT IS LAID OVER THE FINISHED PICTURE OF THE WORLD: dark corners (AO), the rays of the air (air.js, createRays) and the smear of motion.
// Everything here reads the picture's own depth. It is worked out small and laid on in a shader that touches every point anyway, so it never costs a pass of its own:
//   nobody in the seat: in the last pass (post.js, Final).   in the seat: in the pass that puts the world behind the cabin (seats.js, CockpitPass), so the cabin stays clean.
//   photo mode: in the three shaders there that look at the raw picture (photo.js), without the smear.
//   c = screen(uv, c);     uv: 0..1, c: what the picture shows there. Whoever includes SCREEN has first said #define WORLD <the sampler with the picture>
// uFxAo, uFxRays, uFxBlur 0..1: the rungs. 0 = skip it. What burns (brighter than about 1) is not darkened. The car you drive and what stands still are never smeared.
import * as THREE from 'three';
import { RAYS } from './air.js';

const none = (v) => { const t = new THREE.DataTexture(new Uint8Array(v), 1, 1); t.needsUpdate = true; return t; }, m4 = (n) => Array.from({ length: n }, () => new THREE.Matrix4());
export const MOVERS = 12; // so many cars have a movement of their own

/** the uniforms all of it shares. post.js fills them for every picture */
export const EYE_U = {
  uFxAo: { value: 0 }, uFxRays: { value: 0 }, uFxBlur: { value: 0 },
  uLaid: { value: 1 },                                 // 0 = this shader is not to lay anything on: somebody before it has
  tAo: { value: none([255, 255, 255, 255]) }, tRays: { value: none([0, 0, 0, 0]) },
  tDepth: { value: null },                             // the depth of the world, 0..1 as the card keeps it, one sample a point. Read it with texelFetch or textureLod
  uDots: { value: new THREE.Vector4(1, 1, 1, 1) },       // 1 / width, 1 / height, width, height of the whole picture
  uNearFar: { value: new THREE.Vector2(0.12, 4200) },
  uInvP: { value: new THREE.Matrix4() },               // from the screen (-1..1) to the eye's own space: metres right, up, minus ahead
  uCamW: { value: new THREE.Matrix4() },               // from there into the world
  uBack: { value: new THREE.Matrix4() },               // from the eye's space now to where that point stood on the screen in the last picture, for whatever stands still
  uCut: { value: 1 },                                  // 1 = the last picture was of something else: nothing may smear
  uShut: { value: 0 },                                 // how much of the way between two pictures the shutter was open
  uTick: { value: 0 },                                 // counts the pictures, 0..63: turns the noise
  uMoverN: { value: 0 }, uMoverIn: { value: m4(MOVERS) }, // from the eye's space into the box of car i: inside when all three lie within -1..1
  uMoverBack: { value: m4(MOVERS) },                   // like uBack, for a point that rides on car i
};

/** helpers, for every pass that reads the depth: metres(uv) ahead of the lens, eyeAt(uv) = the point in the eye's space */
export const DEPTH = /* glsl */ `
uniform highp sampler2D tDepth; uniform vec4 uDots; uniform vec2 uNearFar; uniform mat4 uInvP, uCamW; uniform float uTick;
float deep(vec2 uv){ return textureLod(tDepth, uv, 0.).x; }
float metres(vec2 uv){ return uNearFar.x * uNearFar.y / (uNearFar.y - deep(uv) * (uNearFar.y - uNearFar.x)); }
vec3 eyeAt(vec2 uv){ vec4 p = uInvP * vec4(vec3(uv, deep(uv)) * 2. - 1., 1.); return p.xyz / p.w; }
`;

export const SCREEN = /* glsl */ `
${DEPTH}
uniform float uFxAo, uFxRays, uFxBlur, uLaid, uCut, uShut; uniform sampler2D tAo, tRays; uniform mat4 uBack;
${RAYS}
vec3 screen(vec2 uv, vec3 c){
  c = airRays(uv, c);                                               // AIR
  return c; }
`;

/** THE CORNERS, a small picture. E: see createRays in air.js */
export function createAo(E) {
  return { get texture() { return null; }, materials: () => [], setSize(W, H) {}, render(on) {}, dispose() {} };
}

/** does the smear stand in for the old streaks at the edge of the picture (uSpeed, uBoost in post.js)? 1 when it is written: engine.js then turns those down by as much of it as there is */
export const SMEARS = 0;
export const SHUTTER = 0.3 / 60; // seconds it stays open: three tenths of a picture at sixty

/** Who moves, and where he was in the last picture. world.js tells it while it puts the cars in their places; a car is known by any object that is his alone */
export function createMovers(most = 40) {
  const all = Array.from({ length: most }, () => ({ key: null, now: new THREE.Matrix4(), was: new THREE.Matrix4(), W: 1, H: 1, L: 1, d: 0, on: false, old: false })), near = []; let n = 0;
  const inv = new THREE.Matrix4(), box = new THREE.Matrix4(), nearer = (a, b) => a.d - b.d;
  return {
    /** before the cars are put in their places */
    begin() { for (const e of all) e.on = false; },
    /** key: his own object. m: where he stands (matrixWorld). W, L: half his width and length, H: his height */
    add(key, m, W, H, L) {
      let e = null, free = null; for (const q of all) { if (q.key === key) { e = q; break; } if (!free && !q.on) free = q; } if (!e) { if (!free) return; e = free; e.key = key; e.old = false; }
      e.now.copy(m); e.W = W; e.H = H; e.L = L; e.on = true;
    },
    /** the nearest of them into the uniforms, first your own. lastPV: what the last picture was seen with */
    fill(u, camera, lastPV) {
      near.length = 0; const c = camera.matrixWorld.elements; for (const e of all) if (e.on) { const p = e.now.elements; e.d = Math.hypot(p[12] - c[12], p[13] - c[13], p[14] - c[14]); if (e.d < 160) near.push(e); } near.sort(nearer); n = Math.min(MOVERS, near.length); u.uMoverN.value = n;
      for (let i = 0; i < n; i++) {
        const e = near[i]; box.makeScale(e.W + 0.12, e.H / 2 + 0.04, e.L + 0.15); box.elements[13] = e.H / 2 + 0.08; box.premultiply(e.now); // the box, a hand wider than the car. Its floor is just over the road, which does not ride with it
        u.uMoverIn.value[i].copy(box).invert().multiply(camera.matrixWorld); inv.copy(e.now).invert(); u.uMoverBack.value[i].copy(lastPV).multiply(e.old ? e.was : e.now).multiply(inv).multiply(camera.matrixWorld);
      }
    },
    /** the picture is made: this is now the last one */
    turn() { for (const e of all) if (e.on) { e.was.copy(e.now); e.old = true; } else { e.old = false; e.key = null; } },
    clear() { for (const e of all) { e.key = null; e.on = e.old = false; } }, get count() { return n; },
  };
}
