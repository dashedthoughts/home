// The road of the light world: a black mirror in plates of 6 by 12 metres. No paint, no tar, no kerbs: the rails hold it, the light beside it lies in it.
//   fieldRoad()  its material. The same meshes as every road (track3d.js), the same mirror (world.js); only what the surface is differs
//   roadLight({ x, z, h }, colour, k)  whose machine it is, once a picture: its light, and that of the wall behind it, lies on the glass
// What says how fast you are: the joints run through every long image that lies in the glass, and each plate holds it a little differently. Without lights over it, it is only black: no sheen, no marks, nothing in the middle.
import * as THREE from 'three';
import { COMMON, U, roadUniforms } from '../lib.js';
import { map } from '../../track/circuit.js';
import { GROW, GROWN } from './grid.js'; // on the bridge a net of light is drawn into the glass

export const GLASS = { plate: 12, wide: 6, near: [3, 9] };
const own = { uMeP: { value: new THREE.Vector4(0, 0, 0, -1) }, uMeC: { value: new THREE.Color(0, 0, 0) }, uHole: { value: new THREE.Vector2(-1, -1) }, uGrow: GROW };
export function roadLight(p, colour, k) { own.uMeP.value.set(p.x, p.z, Math.sin(p.h), -Math.cos(p.h)); own.uMeC.value.set(colour).multiplyScalar(k); }

export function fieldRoad() {
  own.uHole.value.set(map.GAP?.from ?? -1, map.GAP?.to ?? -1); // where there is no road
  return new THREE.ShaderMaterial({
    uniforms: { ...U, ...roadUniforms, ...own },
    vertexShader: /* glsl */ `attribute vec2 aP; attribute vec4 aW; varying vec2 vP, vE; varying vec3 vWp, vNn; void main(){ vP = aP; vE = aW.xy; vNn = normal; vWp = position; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }`,
    fragmentShader: /* glsl */ `
      ${COMMON}
      uniform sampler2D tMirror; uniform float uMirror; uniform mat4 uMirrorM; uniform vec4 uMeP; uniform vec3 uMeC; uniform vec2 uHole;
      varying vec2 vP, vE; varying vec3 vWp, vNn; ${GROWN}
      void main(){
        if (vP.y > uHole.x && vP.y < uHole.y) discard;
        float x = vP.x, s = vP.y, as = max(fwidth(s), .004), aa = max(fwidth(x), .004), dist = length(cameraPosition - vWp); vec3 V = (cameraPosition - vWp) / dist, N = normalize(vNn);
        float off = smoothstep(${GLASS.near[0].toFixed(1)}, ${GLASS.near[1].toFixed(1)}, dist), fres = .04 + .96 * spow(1. - max(0., dot(N, V)), 5.);
        // plates of six metres by twelve: each lies a hair out of true, so what stands in the glass is one long image that breaks at every joint. Inside a plate it wavers a little, as in glass that was poured
        vec2 g = vec2(x / ${GLASS.wide.toFixed(1)}, s / ${GLASS.plate.toFixed(1)}) + .5, id = floor(g), t2 = vec2(h21(id + 3.), h21(id * 1.7 + 11.)) - .5; float even = smoothstep(260., 60., dist);
        vec2 bent = (t2 * vec2(.012, .014) + vec2(vn(vec2(x * .9, s * .21)) - .5, 0.) * .011) * smoothstep(80., 6., dist) * even, e2 = (.5 - abs(fract(g) - .5)) * vec2(${GLASS.wide.toFixed(1)}, ${GLASS.plate.toFixed(1)}), jw = max(vec2(.022), vec2(aa, as) * .75); // the joints: gone before they are thinner than a point of the picture
        float slit = max(exp(-sq(e2.x / jw.x)) * min(1., .03 / jw.x), exp(-sq(e2.y / jw.y)) * min(1., .05 / jw.y)) * off * smoothstep(240., 40., dist), polish = (.86 + .28 * h21(id + 7.) * even) * (.8 + .4 * vn(vec2(x * .7 + 3., s * .013)));
        // what lies in the glass: everything that shines, drawn out towards the lens, the longer and wider the further it has run from its foot
        vec3 sky = mix(uFogTop, uFog, fres), a = vec3(0.);
        if (uMirror > .5 && uMirror < .9) { vec4 mp = uMirrorM * vec4(vWp, 1.); vec2 m = mp.xy / mp.w + bent; float run = smoothstep(90., 5., dist), tall = mix(.0080, .036, run), wide = mix(.0042, .008, run) /* never less than a point of that mirror, or its points are seen as teeth */, sum = 0., j = h21(gl_FragCoord.xy) - .5; // a weak machine: a third of the looks into a small mirror, which is soft by itself
          for (int i = 0; i < 7; i++) { float v = float(i) - 3. + j * .5, w = exp(-v * v * .16); vec3 q = textureLod(tMirror, m + vec2((mod(float(i) * 2., 3.) - 1.) * wide, v * tall), 0.).rgb; sum += w; if (q.r + q.g + q.b < 1e3) a += min(q, vec3(1.2)) * w; }
          a /= sum; } else if (uMirror > .9) { vec4 mp = uMirrorM * vec4(vWp, 1.); vec2 m = mp.xy / mp.w + bent; float run = smoothstep(90., 5., dist), wide = mix(.0010, .0062, run), tall = mix(.0035, .034, run), sum = 0., j = h21(gl_FragCoord.xy) - .5;
          for (int i = 0; i < 21; i++) { float fi = float(i), n = floor((fi + .5) / 3.), v = n - 3. + j * .2, u = fi - 3. * n - 1. + v * .24 /* each row a little further to the side, so that three columns make one soft band and not three lines */, w = exp(-u * u * .5 - v * v * .16); vec3 q = textureLod(tMirror, m + vec2(u * wide, v * tall), 0.).rgb; sum += w; if (q.r + q.g + q.b < 1e3) a += min(q, vec3(1.2)) * w; }
          a /= sum; } else a = sky;
        // black glass gives back less than half of what stands over it, and more the flatter you look along it
        vec3 col = vec3(.0010, .0024, .0032) + a * mix(.26, .50, fres) * polish * (1. - .72 * slit);
        col += (a * .10 + uFog * .05) * slit;                       // the edge of a plate catches a little of it
        // your own light: under the machine, and along the wall behind it
        { vec2 q = vWp.xz - uMeP.xy; float l = dot(q, uMeP.zw), c = abs(q.x * uMeP.w - q.y * uMeP.z), b = l > 0. ? length(vec2(l * .8, c)) : c; col += uMeC * (.007 / (1. + b * b * 1.4) + .0022 * exp(-b * .3)) * smoothstep(-55., -8., l) * (.6 + .8 * polish); }
        if (uGrow.x > .5) col += deckNet(x, s, aa, as, dist) * .42 * polish;
        gThin = .18; gl_FragColor = vec4(fogged(col, vWp), 1.);
      }`,
  });
}
