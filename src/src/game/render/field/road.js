// The road of the light world: black glass in plates of 24 metres. No paint, no tar, no kerbs: the rails hold it, the light beside it lies in it.
//   fieldRoad()  its material. The same meshes as every road (track3d.js), the same mirror (world.js); only what the surface is differs
//   roadLight({ x, z, h }, colour, k)  whose machine it is, once a picture: its light, and that of the wall behind it, lies on the glass
// What says how fast you are: a soft seam across every 24 m, long streaks of polish that slide by, and on the bridge a stud every 12 m along each rail. Nothing runs down the middle, and nothing stands sharp under the lens, so nothing flickers.
import * as THREE from 'three';
import { COMMON, U, roadUniforms } from '../lib.js';
import { map } from '../../track/circuit.js';

export const GLASS = { plate: 24, seam: 0.25, stud: 12, near: [6, 16] };
const own = { uMeP: { value: new THREE.Vector4(0, 0, 0, -1) }, uMeC: { value: new THREE.Color(0, 0, 0) }, uOver: { value: new THREE.Vector2() }, uHole: { value: new THREE.Vector2(-1, -1) } };
export function roadLight(p, colour, k) { own.uMeP.value.set(p.x, p.z, Math.sin(p.h), -Math.cos(p.h)); own.uMeC.value.set(colour).multiplyScalar(k); }

export function fieldRoad() {
  const { at } = map; own.uOver.value.set(at.bridge?.s0 ?? -1, at.land?.s1 ?? -1); own.uHole.value.set(map.GAP?.from ?? -1, map.GAP?.to ?? -1); // where there is no road
  return new THREE.ShaderMaterial({
    uniforms: { ...U, ...roadUniforms, ...own },
    vertexShader: /* glsl */ `attribute vec2 aP; attribute vec4 aW; varying vec2 vP, vE; varying vec3 vWp, vNn; void main(){ vP = aP; vE = aW.xy; vNn = normal; vWp = position; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }`,
    fragmentShader: /* glsl */ `
      ${COMMON}
      uniform sampler2D tMirror; uniform float uMirror; uniform mat4 uMirrorM; uniform vec4 uMeP; uniform vec3 uMeC; uniform vec2 uOver, uHole;
      varying vec2 vP, vE; varying vec3 vWp, vNn;
      void main(){
        if (vP.y > uHole.x && vP.y < uHole.y) discard;
        float x = vP.x, s = vP.y, as = max(fwidth(s), .004), aa = max(fwidth(x), .004), dist = length(cameraPosition - vWp); vec3 V = (cameraPosition - vWp) / dist, N = normalize(vNn);
        float off = smoothstep(${GLASS.near[0].toFixed(1)}, ${GLASS.near[1].toFixed(1)}, dist), fres = .04 + .96 * spow(1. - max(0., dot(N, V)), 5.);
        // the polish: broad lanes and fine hairs, all of them many times longer than wide. The hairs go where a point of the picture is wider than they are
        float broad = vn(vec2(x * .7 + 3., s * .013)), fine = mix(.5, vn(vec2(x * 5.5, s * .035 + 9.)), smoothstep(.16, .05, aa)), slide = vn(vec2(x * 1.7 + 20., s * .11)), polish = .35 * broad + .35 * fine + .5 * sq(slide);
        // what lies in the glass: one soft picture of everything that shines, wider and paler the further it has run from its foot, which is towards the lens
        vec3 sky = mix(uFogTop, uFog, .5), a = vec3(0.);
        if (uMirror > .5) { vec4 mp = uMirrorM * vec4(vWp, 1.); vec2 m = mp.xy / mp.w; float run = smoothstep(90., 5., dist), wide = mix(.0007, .0042, run), tall = mix(.004, .045, run), sum = 0., j = (h21(gl_FragCoord.xy) - .5) * .6;
          for (int i = 0; i < 21; i++) { float fi = float(i), v = floor(fi / 7.) - 1. + j * .5, u = mod(fi, 7.) - 3. + v * .33 + j * .35, w = exp(-u * u * .24 - v * v * .5); vec3 q = textureLod(tMirror, m + vec2(u * wide, v * tall), 0.).rgb; sum += w; if (q.r + q.g + q.b < 1e3) a += min(q, vec3(2.5)) * w; }
          a = a / sum * mix(1.2, .6, run); } else a = sky;
        vec3 col = vec3(.0022, .0027, .0035) + a * (.2 + .7 * fres) * (.6 + .8 * polish);
        // the glass itself takes a little of the air over it, more where it is polished: without that the near road is a hole in the picture
        col += (sky * .085 + vec3(.0026, .0033, .0042)) * polish * smoothstep(1.5, 9., dist) * (.55 + .45 * smoothstep(120., 20., dist));
        // seams between the plates
        float d = abs(mod(s + ${(GLASS.plate / 2).toFixed(1)}, ${GLASS.plate.toFixed(1)}) - ${(GLASS.plate / 2).toFixed(1)}), w = max(.05, as * .75), seam = (exp(-sq(d / w)) * min(1., .05 / w * 2.) + .16 * exp(-d * 1.6)) * off * smoothstep(420., 60., dist);
        vec3 tint = mix(vec3(.62, .74, .86), a / max(.02, max(a.r, max(a.g, a.b))), .55); col += tint * seam * ${GLASS.seam.toFixed(2)} * (.7 + .6 * broad);
        // studs along the rails of the bridge
        if (s > uOver.x && s < uOver.y) { float e = min(x + vE.x, vE.y - x) - .45, t = abs(mod(s, ${GLASS.stud.toFixed(1)}) - ${(GLASS.stud / 2).toFixed(1)}), r2 = sq(e / max(.07, aa)) + sq(t / max(.10, as)); col += vec3(.75, .88, 1.) * (exp(-r2) * .9 + .06 * exp(-(e * e + t * t) * 3.)) * off * smoothstep(700., 200., dist); }
        // your own light: under the machine, and along the wall behind it
        { vec2 q = vWp.xz - uMeP.xy; float l = dot(q, uMeP.zw), c = abs(q.x * uMeP.w - q.y * uMeP.z), b = l > 0. ? length(vec2(l * .8, c)) : c; col += uMeC * (.013 / (1. + b * b * 1.4) + .0022 * exp(-b * .3)) * smoothstep(-55., -8., l) * (.6 + .8 * polish); }
        gThin = .18; gl_FragColor = vec4(fogged(col, vWp), 1.);
      }`,
  });
}
