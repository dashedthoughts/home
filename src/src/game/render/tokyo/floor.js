// What you walk on, and what is painted on the road: pavements, the plaza, yellow ribbed tiles for people who cannot see,
// thick worn zebra paint, words on the asphalt. One shader, one draw for the solid ground and one for the paint.
//   const f = createFloor(); f.quad(kind, [p0, p1, p2, p3], u, v)   metres; p counter-clockwise from above; f.meshes() once
import * as THREE from 'three';
import { U, COMMON, roadUniforms } from '../lib.js';
import { kitUniforms } from './kit/signbase.js';
import { streetSheet } from './signs.js';

export const GROUND = { ASPHALT: 0, SLAB: 1, BAR: 2, DOT: 3, ZEBRA: 4, WORD: 5, STONE: 6 };
const buf = () => ({ P: [], T: [], I: [], n: 0 });
export function createFloor() {
  const cells = new Map(), at = (k, x, z) => { const q = `${k}|${Math.floor(x / 200)},${Math.floor(z / 200)}`; if (!cells.has(q)) cells.set(q, buf()); return cells.get(q); };
  const f = {
    /** corners [x, y, z]; uv at each corner in metres (or atlas uv for WORD) */
    poly(kind, p, uv) { const b = at(kind >= 4 && kind < 6 ? 'paint' : 'solid', p[0][0], p[0][2]), i = b.n; p.forEach((q, j) => { b.P.push(...q); b.T.push(uv[j][0], uv[j][1], kind); }); b.n += p.length; for (let j = 1; j < p.length - 1; j++) b.I.push(i, i + j, i + j + 1); },
    /** a rectangle: centre, heading of its length, width across, length */
    rect(kind, x, y, z, h, w, len, uv) { const c = Math.cos(h), s = Math.sin(h), P = (u, v) => [x + c * u + s * v, y, z + s * u - c * v], a = w / 2, b = len / 2; f.poly(kind, [P(-a, -b), P(a, -b), P(a, b), P(-a, b)], uv || [[-a, -b], [a, -b], [a, b], [-a, b]]); },
    /** a strip along a list of [left, right, s] points */
    strip(kind, L) { for (let i = 1; i < L.length; i++) { const [a, b, s] = L[i - 1], [c, d, t] = L[i], w = Math.hypot(a[0] - b[0], a[2] - b[2]), v = Math.hypot(c[0] - d[0], c[2] - d[2]); f.poly(kind, [a, b, d, c], [[0, s], [w, s], [v, t], [0, t]]); } },
    meshes() {
      const out = []; for (const [k, b] of cells) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(b.P, 3)); g.setAttribute('aT', new THREE.Float32BufferAttribute(b.T, 3)); g.setIndex(b.I); g.computeBoundingSphere(); const paint = k.startsWith('paint'), m = new THREE.Mesh(g, floorMaterial(paint)); m.matrixAutoUpdate = false; m.renderOrder = paint ? 1 : 0; out.push(m); } return out;
    },
  };
  return f;
}
const mats = [null, null];
export function floorMaterial(paint) {
  if (mats[+paint]) return mats[+paint];
  const m = new THREE.ShaderMaterial({ transparent: paint, depthWrite: !paint, polygonOffset: paint, polygonOffsetFactor: -2, polygonOffsetUnits: -4, side: THREE.DoubleSide,
    vertexShader: /* glsl */ `attribute vec3 aT; varying vec3 vT; varying vec3 vWp; void main(){ vT = aT; vWp = position; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }`,
    fragmentShader: /* glsl */ `${COMMON}
      uniform sampler2D tMirror, tWord; uniform float uMirror, uNeon; uniform mat4 uMirrorM; varying vec3 vT; varying vec3 vWp;
      float gridL(vec2 p, vec2 c, float w){ vec2 f = abs(fract(p / c) - .5) * c, fw = fwidth(p); float a = smoothstep(.5, .12, max(fw.x / c.x, fw.y / c.y)); vec2 e = smoothstep(c * .5 - w - fw, c * .5 - w + fw * .5, f); return max(e.x, e.y) * a; }
      void main(){
        float kind = floor(vT.z + .5), a = 1.; vec2 p = vT.xy; vec3 alb, V = cameraPosition - vWp; float d = length(V); V /= d; float grain = mix(.5, h21(floor(vWp.xz * 60.)), smoothstep(14., 2., d)), blot = vn(vWp.xz * .5), rough = .55, edge = 0.;
        if (kind < .5) alb = vec3(.034, .035, .041) * (.75 + .4 * blot + .25 * grain);
        else if (kind < 1.5) { vec2 c = vec2(.6, .3), q = vec2(p.x + .3 * step(.5, fract(p.y / .6)), p.y); alb = vec3(.092, .088, .084) * (.72 + .34 * h21(floor(q / c)) + .2 * grain) * (.8 + .4 * blot); alb *= 1. - .55 * gridL(q, c, .008); }
        else if (kind < 3.5) { vec2 q = fract(p / .3), g = fract(p / vec2(.06)) - .5; float b = kind < 2.5 ? smoothstep(.2, .1, abs(fract(p.x / .075) - .5)) * step(abs(q.y - .5), .44) : smoothstep(.36, .2, length(g)); float n = smoothstep(16., 3., d); alb = vec3(.4, .235, .018) * (.62 + .3 * blot + .12 * grain) * (1. + .5 * (b - .45) * n) * (1. - .5 * gridL(p, vec2(.3), .006)); }
        else if (kind < 4.5) { float w = vn(vWp.xz * 1.3) * .5 + vn(vWp.xz * 5.) * .3 + vn(vWp.xz * 17.) * .2, tyre = vn(vWp.xz * vec2(.4, .4) + 5.); a = smoothstep(.2, .36, w + .16 - .14 * tyre) * .95; alb = vec3(.56, .55, .51) * (.72 + .3 * blot + .14 * grain) * (.8 + .3 * w); rough = .35; }
        else if (kind < 5.5) { a = texture2D(tWord, p).r * smoothstep(.2, .4, vn(vWp.xz * 1.6) * .5 + vn(vWp.xz * 8.) * .5 + .12) * .92; alb = vec3(.54, .53, .5); rough = .35; }
        else { alb = vec3(.14, .13, .12) * (.8 + .3 * h21(floor(p / vec2(1.2, .6))) + .15 * grain) * (.85 + .3 * blot); alb *= 1. - .6 * gridL(p, vec2(1.2, .6), .006); }
        if (a < .02) discard; if (kind > 1.5 && kind < 3.5) alb = mix(vec3(dot(alb, vec3(.2))), alb, lampOn(vWp)); // no yellow in the race of light
        float wet = uWet, pud = smoothstep(.6 - .3 * wet, .8, blot * .7 + vn(vWp.xz * .17) * .42) * wet * (kind > 3.5 && kind < 5.5 ? .3 : 1.);
        vec3 light = uAmb * .8 + mix(uGlowC, vec3(dot(uGlowC, vec3(.33))), .4) * .42 * (1. - uDay * .5) + vec3(1., .62, .42) * uDay * .35 + vec3(1., .95, .84) * headlight(vWp, vec3(0., 1., 0.)) * 5.;
        ${COMMON.includes('airAt') ? 'light += airAt(vWp) * 1.6;' : 'light += vec3(.2, .17, .2);'}
        light += sunFall(vWp, vec3(0., 1., 0.), sunSeen(vWp, vec3(0., 1., 0.))); // SUN
        vec3 col = alb * light * mix(1., .6, pud); float fr = .03 + .97 * spow(1. - max(V.y, 0.), 5.); vec3 refl = mix(uFogTop, uFog, .35) * .8 + uGlowC * .05;
        if (uMirror > .5) { vec4 mp = uMirrorM * vec4(vWp, 1.); vec2 m = mp.xy / mp.w; float far = smoothstep(60., 4., d), b = ((vn(vWp.xz * vec2(7., 7.)) - .5) * mix(.016, .003, pud) + (h21(gl_FragCoord.xy + 7.) - .5) * mix(.014, .002, pud)) * far, str = mix(.13, .03, pud) * smoothstep(1., 22., d), j = h21(gl_FragCoord.xy) - .5; vec3 s = vec3(0.); float ws = 0.; for (int i = 0; i < 5; i++) { float t = (float(i) + j) / 4., w = 1. - .75 * abs(t - .4); vec3 q = textureLod(tMirror, m + vec2(b, (t - .4) * str * 2.), 0.).rgb; if (q.r + q.g + q.b < 1e3) s += q * w; ws += w; } refl = s / ws; }
        col += refl * (fr * .8 + .06) * mix(.2, 1., pud) * mix(.4, 1.1, wet) * (1. - rough * .45);
        gl_FragColor = vec4(fogged(col, vWp), a);
      }` });
  m.uniforms = { ...U, ...kitUniforms, ...roadUniforms, tWord: { value: streetSheet().tex } }; return (mats[+paint] = m);
}
