// The cloth of a finished body (read.js) in the light of the game: a part of the shader of vehicles.js that nobody else has. Relief, seams and gloss come from one map, and the glow that a stroke of light throws on the black
// beside it from a second one, which knows how far the next stroke is. No loop reads a map, and no power is taken of anything that may be below nought.
import * as THREE from 'three';
import { mapsOf } from './read.js';

/** uSuitL, uSuitM: the colour of his light and how it shines (the slot of the lines, shared with the machine). uSuitK: how strong the glow is, how dark a seam, how deep the relief, how bright a strip in a full colour */
export const SUIT_U = () => ({ tSuit: { value: null }, tGlow: { value: null }, uSuitL: { value: new THREE.Color() }, uSuitM: { value: new THREE.Vector4() }, uSuitW: { value: 0 }, uSuitK: { value: new THREE.Vector4(0.026, 0.09, 1, 0.12) } });
export const SUIT_VERT = ' uniform vec4 uSuitK; attribute vec3 aU; varying vec3 vU, vQ; varying float vSuit;';
/** a strip on him in a full colour stays that colour: as bright as the ones on the machine it would go pale, narrow as it is. Only the ice, which is half white already, keeps all of its light */
export const SUIT_SET = (cloth, line) => `if (k == ${line}) vM.w *= mix(uSuitK.w, 1., smoothstep(.1, .25, min(vC.r, min(vC.g, vC.b)))); vU = aU; vQ = mat3(m) * pos; vSuit = k == ${cloth} ? 1. : 0.; `;
export const SUIT_FRAG = /* glsl */ `
      uniform sampler2D tSuit, tGlow; uniform float uSuitW; uniform vec3 uSuitL; uniform vec4 uSuitM, uSuitK; varying vec3 vU, vQ; varying float vSuit;
      void wearing(inout vec3 n, inout vec3 alb, inout vec4 mt, inout vec3 lit){
        vec4 t = texture2D(tSuit, vU.xy); vec3 g = texture2D(tGlow, vU.xy).rgb; vec3 px = dFdx(vQ), py = dFdy(vQ); vec2 ux = dFdx(vU.xy), uy = dFdy(vU.xy); if (vSuit < .5) return;
        float det = ux.x * uy.y - uy.x * ux.y, s = det < 0. ? -1. : 1.; vec3 a = (px * uy.y - py * ux.y) * s, b = (py * ux.x - px * uy.x) * s; float la = dot(a, a), lb = dot(b, b); // which way u and v run on him
        if (la > 0. && lb > 0.) { vec2 h = (t.xy * 255. - 127.5) / 127.5; float z = sqrt(max(.04, 1. - dot(h, h))); vec3 q = n + (a * inversesqrt(la) * h.x + b * inversesqrt(lb) * h.y) * uSuitK.z / z; float l = dot(q, q); if (l > .0001) n = q * inversesqrt(l); }
        float seam = clamp((1. - t.z) / .85, 0., 1.); alb *= 1. - (1. - uSuitK.y) * seam; mt.x *= 1. - .7 * seam; mt.y = min(.95, .27 + t.w); /* satin: what it mirrors has no edges */
        float w = mix(g.y, g.x, vU.z), d = clamp((w - .17) / .45, 0., 1.), f = 1. - d * d * d * (d * (d * 6. - 15.) + 10.); lit = uSuitL * uSuitM.w * uSuitK.x * f * f * sqrt(max(f, 0.));
        if (uSuitW > .5) { float gr = smoothstep(.4, .6, g.z), on = 1. - smoothstep(.145, .18, w); alb = mix(alb, vec3(.012, .014, .016), gr); alb = mix(alb, vec3(.0045), on); mt.y = mix(mt.y * .72, .12, on); lit = vec3(0.); return; } // the white one gives no light
        float on = 1. - smoothstep(.145, .18, w); alb *= 1. - on; mt.y = mix(mt.y, .95, on); lit += uSuitL * uSuitM.w * mix(uSuitK.w, 1., smoothstep(.1, .25, min(uSuitL.r, min(uSuitL.g, uSuitL.b)))) * 1.6 * on; // under a strip the cloth is as bright as the strip: where a fold swallows a piece of it nothing is missing
      }`;
/** the material of the machine's own rider: everything the machine has, and his maps */
export function clothed(m, mat, look, LINE) { const U = m.uniforms; if (mat) for (const k in mat.uniforms) U[k] = mat.uniforms[k]; Object.assign(U, mapsOf(look)); U.uSuitW.value = look.white ? 1 : 0; U.uSuitL.value = U.uCol.value[LINE]; U.uSuitM.value = U.uMt.value[LINE]; return m; }
