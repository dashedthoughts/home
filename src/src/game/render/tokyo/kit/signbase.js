// The ground the sign, screen and shop kits stand on: one buffer, one shader, one draw call for everything solid, and one
// more for the soft light in the air round the signs. A whole building is two draw calls; a whole block merged is two as well.
//
//   const k = new Kit('high'); k.box(...); k.panel(...); k.tube(...); k.halo(...); k.pool(...); return k.done();
//   mergeKit(parts, { cell: 120 })   parts placed by their group's matrix -> as few static meshes as possible, in world space
//
// Colours are linear. A painted surface is lit by the night (ambient, street glow), by the player's headlights, and by the
// signs near it: `done()` bakes every lamp the part owns into the vertices round it, so a red sign really reddens its wall.
import * as THREE from 'three';
import { U, COMMON } from '../../lib.js';
import { finish } from '../../batch.js';
import { Grow, ball, corners } from '../../grow.js';

export const KIND = { PAINT: 0, SIGN: 1, LIT: 2, CLOTH: 3, TUBE: 4, WINDOW: 5, BULBS: 6, RAIL: 7, FLATWIN: 8, GLOW: 9, FACADE: 10 };
/** what a FACADE quad's windows are like: one quad is a whole wall of them, storeys 3.3 m apart (see facade() in lotwall.js) */
export const PANES = { PUNCHED: 0, RIBBON: 1, CURTAIN: 2, SLOTS: 3, DOORS: 4, BLIND: 5, WIDE: 6, LANTERN: 7 };
export const WALL = { PLAIN: 0, TILE: 1, PANEL: 2, RIBS: 3, BRICK: 4, WOOD: 5, SLATS: 6 };
export const FLICK = { STEADY: 0, DYING: 1, BLINK: 2, BUZZ: 3, CHASE: 4 };
export const kitUniforms = { tSign: { value: null }, tFront: { value: null }, uCalm: { value: 0 }, uNeon: { value: 1 }, uWall: { value: 1 } }; // uWall: how strongly signs light the walls beside them
export const lin = (hex, k = 1) => { const c = new THREE.Color(hex); return [c.r * k, c.g * k, c.b * k]; };
export const rng = (a) => () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

const h11 = (p) => { p = (p * 0.1031) % 1; p *= p + 33.33; p *= p + p; return p % 1; };
/** the same number the shader uses, so a pool on the road can stutter with its sign. mode and seed come with the pool */
export function flickerAt(mode, seed, t, calm = kitUniforms.uCalm.value) {
  if (!mode || calm) return 1;
  if (mode === 1) { const a = Math.floor(t * 11 + seed), b = Math.floor(t * 0.45 + seed * 3.7); return h11(b) < 0.55 ? 1 : h11(a) < 0.5 ? 0.12 : 0.85; }
  if (mode === 2) return ((t * 0.55 + seed / 37) % 1) < 0.72 ? 1 : 0.06;
  if (mode === 3) return 0.88 + 0.12 * Math.sin(t * 23 + seed);
  return ((t * 0.9 - seed / 12) % 1 + 1) % 1 < 0.42 ? 1 : 0.1;
}
const FLICKER = /* glsl */ `
uniform float uCalm;
float h1(float p){ p = fract(p * .1031); p *= p + 33.33; p *= p + p; return fract(p); }
float flicker(float m, float s, float t){
  if (m < .5 || uCalm > .5) return 1.;
  if (m < 1.5) return h1(floor(t * .45 + s * 3.7)) < .55 ? 1. : h1(floor(t * 11. + s)) < .5 ? .12 : .85;
  if (m < 2.5) return fract(t * .55 + s / 37.) < .72 ? 1. : .06;
  if (m < 3.5) return .88 + .12 * sin(t * 23. + s);
  return fract(t * .9 - s / 12.) < .42 ? 1. : .1;
}`;

let solid = null, air = null;
export function kitMaterial() {
  return solid || (solid = new THREE.ShaderMaterial({
    side: THREE.FrontSide, uniforms: { ...U, ...kitUniforms },
    vertexShader: /* glsl */ `
      uniform float uTime; ${FLICKER}
      attribute vec4 aC; attribute vec4 aK; attribute vec4 aE;
      varying vec4 vC; flat varying vec4 vK; varying vec3 vE; varying vec2 vUv; varying vec3 vWp; varying vec3 vNn;
      void main(){
        vC = vec4(aC.rgb * aC.rgb, aC.a * 10.2); vK = aK; vUv = uv; vE = aE.rgb;
        if (aK.x > .5 && aK.x < 4.5 && aK.x != 3.) vC.a *= flicker(aK.z, aK.y, uTime);
        vec4 q = vec4(position, 1.); vec3 nq = normal;
        #ifdef USE_INSTANCING                                          // one building, many addresses: other rooms are lit in each of them
          q = instanceMatrix * q; nq = mat3(instanceMatrix) * nq;
          if (aK.x > 4.5 && aK.x < 5.5) { vK.y = mod(aK.y + floor(instanceMatrix[3].x * 3.1 + instanceMatrix[3].z * 7.7), 251.); if (h1(vK.y + 3.) < .24) vC.a = vC.a > .3 ? .03 : .78; }
        #else                                                          // the same building, its corners already at the address (blocks.js, shells): its rooms carry their own number, and 10 more on the kind
          if (aK.x > 14.5) { vK.x = 5.; if (h1(vK.y + 3.) < .24) vC.a = vC.a > .3 ? .03 : .78; }
        #endif
        vec4 wp = modelMatrix * q; vWp = wp.xyz; vNn = mat3(modelMatrix) * nq;
        gl_Position = projectionMatrix * viewMatrix * wp; if (vK.x > .5 && vK.x < 9.5) gl_Position.z -= (aK.x > 1.5 && aK.x < 4.5 ? 2.4e-6 : 1.6e-6) * gl_Position.w; // two centimetres proud of the wall is not enough for the depth buffer far down the street
      }`,
    fragmentShader: /* glsl */ `
      ${COMMON}
      uniform sampler2D tSign, tFront; uniform float uNeon, uCalm, uWall;
      varying vec4 vC; flat varying vec4 vK; varying vec3 vE; varying vec2 vUv; varying vec3 vWp; varying vec3 vNn; // vK is flat: a seed fed to a hash must be exactly the same in every pixel, or lit windows break up into noise
      // a wall up close: joints that fade out before they can shimmer
      float joint(vec2 p, vec2 cell, float w){ vec2 f = abs(fract(p / cell) - .5) * cell, fw = fwidth(p); float a = smoothstep(.5, .1, max(fw.x / cell.x, fw.y / cell.y)); vec2 e = smoothstep(cell * .5 - w - fw, cell * .5 - w + fw * .5, f); return max(e.x, e.y) * a; }
      vec3 wallTex(vec3 c, float p, vec2 u){
        if (p < .5) return c;
        if (p < 1.5) { vec2 q = u / vec2(.24, .08), id = floor(q); return c * (1. - .42 * joint(u, vec2(.24, .08), .004)) * (.9 + .2 * h21(id) * smoothstep(.6, .1, fwidth(q.y))); }
        if (p < 2.5) return c * (1. - .5 * joint(u, vec2(1.8, .9), .012));
        if (p < 3.5) { float a = smoothstep(.5, .1, fwidth(u.x) / .1); return c * mix(1., .72 + .4 * sin(u.x * 62.8), a); }
        if (p < 4.5) { float r = floor(u.y / .075); vec2 q = vec2(u.x + mod(r, 2.) * .11, u.y); return c * (1. - .5 * joint(q, vec2(.22, .075), .005)) * (.75 + .5 * h21(vec2(floor(q.x / .22), r)) * smoothstep(.6, .1, fwidth(u.y) / .075)); }
        if (p < 5.5) { float a = smoothstep(.5, .1, fwidth(u.x) / .16); return c * mix(1., (.7 + .5 * h11(floor(u.x / .16))) * (1. - .6 * smoothstep(.07, .078, abs(mod(u.x, .16) - .08))), a) * (.85 + .3 * vn(u * vec2(30., 1.5))); }
        float a = smoothstep(.5, .1, fwidth(u.y) / .09); return c * mix(1., .62 + .55 * smoothstep(.0, .06, mod(u.y, .09)), a); // roller shutter slats
      }
      // A lit face. Coloured plastic burns in its own colour; what is written on it in white, or in light on a dark board, is the hot heart. A big pale board is
      // never a white slab: it glows no brighter than the shops, in the colour of the tubes behind it. wide = the board round this place, from the small copies of the sheet
      vec3 face(vec3 t, vec3 near, vec3 wide, float seed, float d){
        float hi = max(wide.r, max(wide.g, wide.b)), lo = min(wide.r, min(wide.g, wide.b)), pale = smoothstep(.85, .6, (hi - lo) / max(hi, .02)) * smoothstep(.04, .16, lo) * smoothstep(.3, .46, hi);
        float th = max(t.r, max(t.g, t.b)), white = smoothstep(.45, .12, (th - min(t.r, min(t.g, t.b))) / max(th, .02)) * smoothstep(.25, .7, th), h = h11(floor(seed) * .37 + 1.7);
        vec3 tube = seed < .5 ? vec3(1., .8, .52) : h < .3 ? vec3(1., .5, .2) : h < .5 ? vec3(1., .3, .5) : h < .7 ? vec3(.3, .75, 1.) : h < .85 ? vec3(1., .72, .3) : vec3(.4, 1., .72);
        vec3 own = max(vec3(0.), mix(vec3(dot(t, vec3(.3, .5, .2))), t, 1.35)) * mix(.62, 1.55, smoothstep(.1, .4, hi)), hot = t * mix(vec3(1.), wide / max(hi, .02), .35) * mix(1.2, 2.1, smoothstep(.1, .4, hi));
        own += (vec3(.6) + t * .5) * smoothstep(.8, .97, max(near.r, max(near.g, near.b)) / max(th, .02)) * smoothstep(.3, .12, hi) * step(.25, th) * .5; // the middle of a glowing stroke
        own *= 1. + .8 * smoothstep(45., 160., d); // far down the street a sign is a few dots: they still have to burn
        return mix(mix(own, hot, white), t * tube * .8, pale);
      }
      // painted things: lit by the night and by their neighbours
      // the light is worked out once a point, lightUp(), and paint() only puts a colour into it: Windows writes all of this out again for every place it is asked from
      vec3 pLight, pDamp;
      vec3 paint(vec3 alb){ alb /= 1. + .9 * max(alb.r, max(alb.g, alb.b)); return alb * pLight + pDamp; } // cream and white paint is grey at night: only what is lit from inside is bright
      void lightUp(vec3 n, vec3 V){
          float dirt = .74 + .42 * vn(vec2(vWp.x + vWp.z, vWp.y * .35) * 1.7) * vn(vec2(vWp.x + vWp.z, vWp.y * .12) * 6. + 3.) + .1 * n.y;
          vec3 e = vE * vE * 7.2 * uNeon * uWall * lampOn(vWp); float em = max(e.r, max(e.g, e.b)), up = exp(-max(vWp.y - 4., 0.) / 9.); // the night, darker the higher the wall, and what the signs beside it leave: near one a wall takes its colour, a few metres on it is dark again
          e = max(vec3(0.), mix(vec3(dot(e, vec3(.33))), e, 1.7)) * (.15 + 1.5 * smoothstep(.3, 1.7, em));
          vec3 light = mix(uAmb, vec3(dot(uAmb, vec3(.333))), .4) * (1.1 + .5 * n.y) * (.45 + .55 * up) + mix(uGlowC, vec3(dot(uGlowC, vec3(.33))), .45) * .14 * exp(-max(vWp.y, 0.) / 7.) + vec3(.012, .012, .016);
          light += e;
          light += vec3(1., .72, .5) * uDay * (.4 + .5 * max(0., n.x * .25 + n.z * .7 + n.y * .5));
          light += sunFall(vWp, n, sunSeen(vWp, n));                 // SUN
          pLight = light * dirt + vec3(1., .95, .85) * headlight(vWp, n) * 3.;
          pDamp = vE * vE * uNeon * lampOn(vWp) * .1 * spow(1. - abs(dot(n, V)), 4.);  // damp walls catch the colour at a low angle
      }
      // glass with a room behind it: u metres from its lower left corner, sz its size
      vec3 roomIn(vec2 u, vec2 sz, float sill, float seed, float type, float on, vec3 tint, float fx, vec3 n, vec3 V){
          vec3 T = normalize(vec3(n.z, 0., -n.x)), d = vec3(-dot(V, T), -V.y, max(dot(V, n), .02));
          float far = smoothstep(.12, .5, fx);
          float H = max(sz.y + sill + .25, 2.5), D = 3.2 + h11(seed) * 1.5, side = .5;
          vec3 p = vec3(u.x, u.y + sill, 0.);
          float tz = D / d.z, ty = d.y > 0. ? (H - p.y) / d.y : -p.y / min(d.y, -1e-4), tx = d.x > 0. ? (sz.x + side - p.x) / max(d.x, 1e-4) : (-side - p.x) / min(d.x, -1e-4);
          float t = min(tz, min(tx, ty)); vec3 q = p + d * t; 
          vec3 wallc = mix(vec3(.62, .58, .52), vec3(.5, .56, .6), h11(seed + 3.)) * (.8 + .4 * h11(seed + 9.));
          float fall = .4 + .6 * smoothstep(0., H, q.y);
          vec3 room;
          if (t == ty && d.y > 0.) { vec2 g = vec2(q.x / max(sz.x, 1.) , q.z / D); float tube = smoothstep(.09, .06, abs(fract(g.y * 2.) - .5)) * smoothstep(.42, .38, abs(fract(q.x / 1.6) - .5)); room = wallc * .55 + vec3(3.2) * tube * step(.35, h11(seed + 1.)); }
          else if (t == ty) room = vec3(.12, .09, .07) * (.7 + .3 * step(.5, fract(q.x * 1.2)));
          else {
            float w = t == tz ? q.x : q.z; room = wallc * fall;
            float sh = h21(vec2(floor(w / .55), floor(q.y / .42)) + seed);           // shelves, frames, things on walls
            if (q.y > .5 && q.y < H - .5 && h11(seed + 5.) > .35) room = mix(room, vec3(h21(vec2(sh, 1.)), h21(vec2(sh, 2.)), h21(vec2(sh, 3.))) * .7, step(.62, sh) * step(.1, fract(w / .55)) * step(.14, fract(q.y / .42)) * .85);
            if (q.y < .9) room *= .55;
          }
          room *= mix(1., .55, q.z / D);
          // somebody near the glass now and then
          float who = h11(seed + 21.); if (who > .72) { float zz = 1.1; vec3 r = p + d * (zz / d.z); vec2 b = vec2(r.x - sz.x * (.25 + .5 * h11(seed + 4.)), r.y); float s = min(length((b - vec2(0., 1.52)) * vec2(1.2, 1.)) - .13, max(abs(b.x) - .2 - .05 * smoothstep(1.3, 1., b.y), b.y - 1.34)); room = mix(room, vec3(.03, .025, .03), smoothstep(.03, -.01, s)); }
          room *= tint * 1.5;
          // what hangs in it
          vec2 g = u / max(sz, vec2(.1)); float cur = 0.; vec3 cc = tint * .85;
          if (type == 1.) { float e = .16 + .16 * h11(seed + 7.); cur = max(step(g.x, e), step(1. - e, g.x)); cc *= .55 + .3 * sin(u.x * 55.) * (1. - far); }
          else if (type == 2.) { cur = step(1. - (.3 + .6 * h11(seed + 7.)), g.y); cc *= .35 + .55 * mix(.6, smoothstep(.25, .7, fract(u.y / .07)), 1. - far); }
          else if (type == 3.) { cur = 1.; cc *= .5 + .45 * smoothstep(1.2, .0, length((g - vec2(.5, .75)) * vec2(.8, 1.))); }
          else if (type == 4.) { cur = 1.; cc *= (.42 + .16 * sin(u.x * 42. + sin(u.x * 9.) * 2.) * (1. - far)) * (.7 + .4 * g.y); }
          vec3 inside = mix(room, cc, cur); inside = mix(inside, mix(tint * .5, cc, cur * .8), far);
          float fr = spow(1. - max(dot(n, V), 0.), 4.);
          vec3 sky = mix(uFog, uFogTop, .5) * .25 + uGlowC * .05 * exp(-vWp.y / 12.) ;
          return inside * on * (1. - .4 * smoothstep(4.5, 7.5, vWp.y)) + sky * (.14 + .9 * fr) + vec3(.004, .005, .008);
      }
      void main(){
        float kind = floor(vK.x + .5); vec3 n = normalize(vNn), V = normalize(cameraPosition - vWp); vec3 col; if (kind < .5 || kind == 3. || kind == 7. || kind == 10.) lightUp(n, V);
        if (kind < .5 || kind == 3. || kind == 7.) {                    // ---- painted: lit by the night and by its neighbours
          vec3 alb = vC.rgb;
          if (kind == 3.) { vec4 t = texture2D(tFront, vUv); if (t.a < .5) discard; alb *= t.rgb; }
          else if (kind == 7.) { float w = .11, a = fwidth(vUv.x) / w; if (a < .35) { if (abs(fract(vUv.x / w) - .5) < .36 && vUv.y > .05 && vUv.y < vK.w / 100. - .06) discard; } else alb *= .5; }
          else alb = wallTex(alb, floor(vK.w + .5), vUv);
          col = paint(alb);
        } else if (kind == 10.) {                                       // ---- a whole wall of windows on one quad
          float flat_ = step(127.5, vK.z), code = vK.z - 128. * flat_, pat = floor(code / 8. + .01), tex = code - pat * 8., cw = vK.w * .05; vec2 cell = vec2(cw, 3.3), id = floor(vUv / cell), q = vUv - id * cell, fw = max(fwidth(vUv), vec2(.004)), A, B;
          if (pat < .5) { A = vec2(cw * .2, .95); B = vec2(cw * .8, 2.35); } else if (pat < 1.5) { A = vec2(.03, .9); B = vec2(cw - .03, 2.85); } else if (pat < 2.5) { A = vec2(.03, .16); B = vec2(cw - .03, 3.2); } else if (pat < 3.5) { A = vec2(cw * .14, 1.2); B = vec2(cw * .86, 2.2); }
          else if (pat < 4.5) { A = vec2(cw * .14, .06); B = vec2(cw * .84, 2.15); } else if (pat < 5.5) { A = vec2(cw * .5 - .32, 1.3); B = vec2(cw * .5 + .32, 2.05); } else if (pat < 6.5) { A = vec2(cw * .1, .7); B = vec2(cw * .9, 2.75); } else { A = vec2(.05, .06); B = vec2(cw - .05, 3.24); }
          float sd = floor(vK.y + .5), h = h21(id + sd * 1.37), h2 = h21(id * 1.7 + sd + 9.1), hf = h11(id.y * 7.3 + sd), wide = step(.5, pat) * step(pat, 2.5);
          if (pat > 4.5 && pat < 5.5) { if (h2 > .3) B = A; } else if (wide < .5 && pat < 6.5 && h2 > .93) B = A; // bricked up
          vec3 T = normalize(vec3(n.z, 0., -n.x)); vec2 par = vec2(-dot(V, T), -V.y) / max(dot(V, n), .18), s = q + par * (wide > .5 || pat > 6.5 ? .06 : .17); // the glass sits back in the wall
          vec2 far2 = smoothstep(vec2(.25), vec2(.8), fw / cell), cov = (B - A) / cell; vec2 mo2 = clamp((q - A) / fw + .5, 0., 1.) * clamp((B - q) / fw + .5, 0., 1.), mg2 = clamp((s - A) / fw + .5, 0., 1.) * clamp((B - s) / fw + .5, 0., 1.);
          float mo = mix(mo2.x, cov.x, far2.x) * mix(mo2.y, cov.y, far2.y), mg = mix(mg2.x, cov.x, far2.x) * mix(mg2.y, cov.y, far2.y), far = max(far2.x, far2.y);
          vec3 wall = pat > 6.5 ? vec3(.03) : vC.rgb, alb = wallTex(wall, tex, vUv); vec2 e = smoothstep(vec2(0.), vec2(.05), q) * smoothstep(vec2(0.), vec2(.05), cell - q);
          alb *= 1. - .3 * (1. - e.y) * (1. - far); alb *= 1. - .3 * smoothstep(A.y - 1.3, A.y, q.y) * step(q.y, A.y) * smoothstep(.05, .0, abs(q.x - mix(A.x, B.x, h)) - .1 * h2) * (1. - far);          // floor joints, and the streak every sill leaves
          col = paint(mix(alb, wall * (.3 + .25 * step(q.y, A.y + .1)), mo * (1. - far)));
          if (mg * mo > .004) {
            float share = vC.a, lit = wide > .5 ? (hf < share ? step(h, .86) : step(h, .07)) : step(h, share), k = wide > .5 ? hf : h2, on = lit * (.5 + .55 * h11(h * 57.)); on = mix(on, share * .75, far) + .022;
            vec3 tint = k < .34 ? vec3(1., .74, .42) : k < .66 ? vec3(1., .88, .68) : vec3(.8, .92, 1.); if (pat > 2.5 && pat < 3.5 && h2 > .72) tint = h2 > .9 ? vec3(.5, .85, 1.) : h2 > .8 ? vec3(1., .36, .6) : vec3(.66, .5, 1.); if (pat > 6.5) { tint = vC.rgb * (.8 + .4 * h); on = share * (.75 + .25 * h2); }
            float ty = wide > .5 ? (h2 < .3 ? 2. : 0.) : pat > 6.5 ? 0. : pat > 4.5 && pat < 5.5 ? 3. : h2 < .3 ? 1. : h2 < .5 ? 2. : h2 < .72 ? 4. : 0.; vec3 g;
            if (flat_ > .5) g = tint * on * (1. - .4 * smoothstep(4.5, 7.5, vWp.y) * step(pat, 6.5)) * (.35 + .3 * (s.y - A.y) / max(B.y - A.y, .1)) + mix(uFog, uFogTop, .5) * .1; else g = roomIn(clamp(s - A, vec2(0.), B - A), B - A, A.y, floor(h * 250.), ty, on, tint, max(fw.x, fw.y) * 3., n, V);
            vec2 f2 = smoothstep(vec2(.03), vec2(.055), s - A) * smoothstep(vec2(.03), vec2(.055), B - s); float fr = 1. - f2.x * f2.y; if (pat < .5 || (pat > 2.5 && pat < 4.5) || pat > 5.5) fr = max(fr, smoothstep(.04, .02, abs(s.x - (A.x + B.x) * .5))); fr *= 1. - smoothstep(.1, .3, max(fw.x, fw.y) / .5);
            g = mix(g, paint(vec3(.11, .11, .12)), fr); col = mix(col, g, clamp(mg / max(mo, .001), 0., 1.) * mo);
          }
        } else if (kind == 1.) col = face(texture2D(tSign, vUv).rgb, texture2D(tSign, vUv, 2.).rgb, texture2DLodEXT(tSign, vUv, 5.).rgb, vK.y, distance(vWp, cameraPosition)) * vC.rgb * vC.a * uNeon + uAmb * .02;
        else if (kind == 2.) { vec4 t = texture2D(tFront, vUv); if (t.a < .5) discard; col = t.rgb * vC.rgb * vC.a; }
        else if (kind == 4.) {                                          // ---- glass tube: a white-hot heart in a coloured skin
          float f = abs(dot(n, V)); vec3 dead = vC.rgb * .05 + vec3(.05, .05, .055) * (1. + 1.5 * spow(1. - f, 3.));
          col = dead + (vC.rgb * (.7 + 1.1 * f) + vec3(1.) * spow(f, 9.) * .5) * vC.a * uNeon;
        } else if (kind == 5.) {                                        // ---- a window with a room behind it
          vec2 sz = vE.xy * 12.75; float sill = vE.z * 12.75, seed = floor(vK.y + .5), type = floor(vK.w + .5), on = vC.a;
          col = roomIn(vUv, sz, sill, seed, type, on, vC.rgb, max(fwidth(vUv.x), fwidth(vUv.y)), n, V);
          float m = joint(vUv + vec2(sz.x * .5, 0.), vec2(sz.x > 1.5 ? .5 * sz.x : sz.x, 50.), .03); col *= 1. - .92 * m;
        } else if (kind == 8.) { col = vC.rgb * vC.a * (1. - .4 * smoothstep(4.5, 7.5, vWp.y)) * (.55 + .5 * vUv.y) + mix(uFog, uFogTop, .5) * .1; }
        else if (kind == 6.) {                                          // ---- chasing bulbs
          vec2 f = vec2(fract(vUv.x) - .5, vUv.y - .5); float id = floor(vUv.x), a = smoothstep(.7, .25, fwidth(vUv.x));
          float on = uCalm > .5 ? 1. : .16 + .84 * step(fract(uTime * 1.6 - (id + vK.y) / 4.), .5), b = smoothstep(.36, .2, length(f)) + .22 * smoothstep(.62, .1, length(f));
          col = vec3(.01) + vC.rgb * vC.a * on * mix(.42, b, a) * uNeon;
        } else col = vC.rgb * vC.a;                                     // ---- plain light
        if (uDark.w > 0. && kind < .5 && col.r > col.b * 3.) col = mix(vec3(col.r * .12), col, lampOn(vWp)); // warning paint has no colour there
        if (uDark.w > 0. && kind > .5 && kind != 3. && kind != 7.) {    // the race of light: windows and shops go out but for a breath, and of five signs one stays, in one colour
          float on = lampOn(vWp); if (on < 1.) { vec3 d = col * .06; if (kind == 1. || kind == 4. || kind == 6.) { float m = max(col.r, max(col.g, col.b)), q = h11(floor(vK.y + .5) * 7.7 + 3.); d = col.r > 1.7 * max(col.g, col.b) ? vec3(1., .2, .07) : q < .1 ? vec3(1.) : vec3(.52, .79, 1.); d *= m * (q < .1 ? .34 : q < .2 ? .55 : .03); } else if (kind > 8.5) d = col.b > col.r * 1.3 ? vec3(.52, .79, 1.) * max(col.g, col.b) * .012 : col.r > col.b * 1.5 ? vec3(0.) : d; /* the blue and violet edges of a house */ col = mix(d, col, on); } }
        gl_FragColor = vec4(fogged(col, vWp), 1.);
      }`,
  }));
}
/** light hanging in damp air round a sign */
export function haloMaterial() {
  return air || (air = new THREE.ShaderMaterial({
    side: THREE.DoubleSide, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { ...U, ...kitUniforms },
    vertexShader: /* glsl */ `
      uniform float uTime; ${FLICKER}
      attribute vec4 aC; attribute vec4 aK; attribute vec3 aB;
      varying vec3 vC; varying vec2 vUv; varying vec3 vB; varying float vD;
      void main(){ vec4 q = vec4(position, 1.);
        #ifdef USE_INSTANCING
          q = instanceMatrix * q;
        #endif
        vec4 mv = viewMatrix * modelMatrix * q; vD = -mv.z; vC = aC.rgb * aC.rgb * aC.a * 10.2 * flicker(aK.z, aK.y, uTime); vUv = uv; vB = aB; gl_Position = projectionMatrix * mv; }`,
    fragmentShader: /* glsl */ `
      uniform float uFogD, uNeon, uWet; uniform vec4 uDark; varying vec3 vC; varying vec2 vUv; varying vec3 vB; varying float vD;
      void main(){ vec2 q = abs(vUv) - vB.xy; float d = length(max(q, 0.)) / vB.z; float a = max(0., 1. - d); a = a * a * a * .75 + pow(a, 12.) * .25; float k = uFogD * vD; float hi = max(vC.r, max(vC.g, vC.b)), sat = 1. - min(vC.r, min(vC.g, vC.b)) / max(hi, 1e-4); vec3 c = max(vec3(0.), mix(vec3(dot(vC, vec3(.33))), vC, 1.4)); gl_FragColor = vec4(c * a * uNeon * (1. - uDark.w) * mix(.25, 1.7, smoothstep(.3, .9, sat)) * (.75 + .5 * uWet) * exp(-k * k * .8 - k * .2), 1.); }`,
  }));
}

const V3 = THREE.Vector3, a1 = new V3(), a2 = new V3(), nn = new V3(), pv = new V3(), S = Math.sqrt, u8 = (v) => (v < 0 ? 0 : v > 255 ? 255 : Math.round(v));
const spare = [], tm = new THREE.Matrix4(), te = new THREE.Euler(); // half a million small things are laid with these: nothing is thrown away on the way
/** the lamps' light on corners i0 to i1. Corners come wall by wall: for every sixty four of them, first the lamps that can reach any of them (near). A plain function: the browser makes those fast, and it runs a million times for one town */
function lamplight(P, N, K, E, at, near, i0, i1, end) {
  const R = 14.2, m = at.length; let some = 0;
  for (let i = i0; i < i1; i++) {
    if (i % 64 === 0) {
      let a = Infinity, b = Infinity, c = Infinity, d = -Infinity, e = -Infinity, f = -Infinity; for (let k = i * 3, z = Math.min(i + 64, end) * 3; k < z; k += 3) { const x = P[k], y = P[k + 1], q = P[k + 2]; if (x < a) a = x; if (x > d) d = x; if (y < b) b = y; if (y > e) e = y; if (q < c) c = q; if (q > f) f = q; }
      some = 0; for (let q = 0; q < m; q += 9) { const x = at[q], y = at[q + 1], z = at[q + 8], hw = at[q + 2] + R, hy = at[q + 3] + R; if (z > c - R && z < f + R && x > a - hw && x < d + hw && y > b - hy && y < e + hy) for (let j = 0; j < 9; j++) near[some++] = at[q + j]; }
    }
    const i4 = i * 4, kd = K[i4]; if (kd !== 0 && kd !== 3 && kd !== 7 && kd !== 10) continue;
    const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2], nx = N[i4] / 127, ny = N[i4 + 1] / 127, nz = N[i4 + 2] / 127; let r = 0, g = 0, b = 0;
    for (let q = 0; q < some; q += 9) { // a sign is not a point: slide along its own height and width towards the vertex first
      const dz = near[q + 8] - z; if (dz > 14.2 || dz < -14.2) continue; let dx = near[q] - x, dy = near[q + 1] - y; const hw = near[q + 2], hy = near[q + 3]; dx = dx >= hw ? dx - hw : dx <= -hw ? dx + hw : 0; dy = dy >= hy ? dy - hy : dy <= -hy ? dy + hy : 0; const d2 = dx * dx + dy * dy + dz * dz; if (d2 > 200) continue;
      const d = Math.sqrt(d2) + 1e-4, k = (nx * dx + ny * dy + nz * dz) / d, f = (k > 0 ? k : 0) * 0.75 + 0.25, e = (near[q + 4] * f) / (0.55 + d2 * 0.9); r += near[q + 5] * e; g += near[q + 6] * e; b += near[q + 7] * e;
    }
    const sh = 1 / (1 + 0.8 * Math.max(r, g, b)); r *= sh; g *= sh; b *= sh; // a shoulder: a wall beside ten lamps keeps its colour
    E[i4] = u8(S(r / 4) * 255); E[i4 + 1] = u8(S(g / 4) * 255); E[i4 + 2] = u8(S(b / 4) * 255);
  }
}
/** n corners from v0 on, set down where M says, and the way they face, turned by e */
function setDown(P, M, v0, n) { const a = M[0], b = M[1], c = M[2], d = M[4], e = M[5], f = M[6], g = M[8], h = M[9], j = M[10], tx = M[12], ty = M[13], tz = M[14]; for (let i = v0 * 3, z = (v0 + n) * 3; i < z; i += 3) { const x = P[i], y = P[i + 1], q = P[i + 2]; P[i] = a * x + d * y + g * q + tx; P[i + 1] = b * x + e * y + h * q + ty; P[i + 2] = c * x + f * y + j * q + tz; } }
function turn(N, e, v0, n) { for (let i = v0 * 4, z = (v0 + n) * 4; i < z; i += 4) { const a = N[i], b = N[i + 1], c = N[i + 2], x = e[0] * a + e[3] * b + e[6] * c, y = e[1] * a + e[4] * b + e[7] * c, q = e[2] * a + e[5] * b + e[8] * c, l = 1 / (Math.sqrt(x * x + y * y + q * q) || 1); N[i] = x * l * 127; N[i + 1] = y * l * 127; N[i + 2] = q * l * 127; } }
/** a list of corners behind another one: every number moves up by v0 */
export function follow(to, I, i0, v0) { for (let i = 0, n = I.length; i < n; i++) to[i0 + i] = I[i] + v0; }

export class Kit {
  constructor(quality = 'high') {
    this.q = quality; this.hi = quality === 'high'; this.lo = quality === 'low';
    this.m = new THREE.Matrix4(); this.stack = [];
    this.P = new Grow(); this.N = new Grow('i8'); this.T = new Grow(); this.C = new Grow('u8'); this.K = new Grow('u8'); this.E = new Grow('u8'); this.I = new Grow('u32'); this.n = 0;
    this.hP = new Grow(); this.hT = new Grow(); this.hC = new Grow('u8'); this.hK = new Grow('u8'); this.hB = new Grow(); this.hI = new Grow('u32'); this.hn = 0;
    this.pools = []; this.lamps = [];
  }
  /** everything drawn inside fn is moved: k.at(x, y, z, turn, () => ...) */
  at(x, y, z, turn, fn, tilt = 0) { const was = spare.pop() || new THREE.Matrix4(); was.copy(this.m); this.m.multiply(tm.makeRotationFromEuler(te.set(tilt, turn, 0, 'YXZ')).setPosition(x, y, z)); fn(); this.m.copy(was); spare.push(was); return this; }
  vert(p, n, u, v, c, gain, kind, seed, fl, par, e) {
    pv.set(p[0], p[1], p[2]).applyMatrix4(this.m); this.P.push(pv.x, pv.y, pv.z);
    pv.set(n[0], n[1], n[2]).transformDirection(this.m); this.N.push(Math.round(pv.x * 127), Math.round(pv.y * 127), Math.round(pv.z * 127), 0);
    this.T.push(u, v); this.C.push(u8(S(c[0]) * 255), u8(S(c[1]) * 255), u8(S(c[2]) * 255), u8(gain * 25)); this.K.push(kind, u8(seed), fl, u8(par));
    if (e) this.E.push(u8(e[0] * 20), u8(e[1] * 20), u8(e[2] * 20), 255); else this.E.push(0, 0, 0, 255);
    return this.n++;
  }
  /** four corners, counter-clockwise from the front. o: { gain, kind, uv: [u0, v0, u1, v1], seed, fl, wall, e, div } */
  quad(p0, p1, p2, p3, c, o = {}) {
    a1.set(p1[0] - p0[0], p1[1] - p0[1], p1[2] - p0[2]); a2.set(p3[0] - p0[0], p3[1] - p0[1], p3[2] - p0[2]);
    const w = a1.length(), h = a2.length(), uv = o.uv, u0 = uv ? uv[0] : o.u || 0, v0 = uv ? uv[1] : o.v || 0, u1 = uv ? uv[2] : (o.u || 0) + w, v1 = uv ? uv[3] : (o.v || 0) + h;
    if (w < 1e-5 || h < 1e-5) a2.set(p2[0] - p0[0], p2[1] - p0[1], p2[2] - p0[2]);
    nn.crossVectors(a1, a2).normalize().transformDirection(this.m);
    const nx = o.div ? Math.max(1, Math.min(24, Math.round(w / o.div))) : 1, ny = o.div ? Math.max(1, Math.min(40, Math.round(h / o.div))) : 1, st = this.n, { P, N, T, C, K, E, I } = this, M = this.m.elements, e = o.e; // the colour, the way it looks and the light are the same for all of it
    const n0 = Math.round(nn.x * 127), n1 = Math.round(nn.y * 127), n2 = Math.round(nn.z * 127), c0 = u8(S(c[0]) * 255), c1 = u8(S(c[1]) * 255), c2 = u8(S(c[2]) * 255), c3 = u8((o.gain ?? 1) * 25), k0 = o.kind || 0, k1 = u8(o.seed || 0), k2 = o.fl || 0, k3 = u8(o.wall || 0), e0 = e ? u8(e[0] * 20) : 0, e1 = e ? u8(e[1] * 20) : 0, e2 = e ? u8(e[2] * 20) : 0;
    if (nx === 1 && ny === 1) { // nearly all of them: four corners, written straight into the lists
      const p = P.more(12), n = N.more(16), t = T.more(8), q = C.more(16), k = K.more(16), l = E.more(16), P_ = P.data, N_ = N.data, T_ = T.data, C_ = C.data, K_ = K.data, E_ = E.data;
      for (let j = 0; j < 4; j++) { const c = j === 0 ? p0 : j === 1 ? p1 : j === 2 ? p3 : p2, x = c[0], y = c[1], z = c[2], a = p + j * 3, b = j * 4; P_[a] = M[0] * x + M[4] * y + M[8] * z + M[12]; P_[a + 1] = M[1] * x + M[5] * y + M[9] * z + M[13]; P_[a + 2] = M[2] * x + M[6] * y + M[10] * z + M[14];
        N_[n + b] = n0; N_[n + b + 1] = n1; N_[n + b + 2] = n2; N_[n + b + 3] = 0; C_[q + b] = c0; C_[q + b + 1] = c1; C_[q + b + 2] = c2; C_[q + b + 3] = c3; K_[k + b] = k0; K_[k + b + 1] = k1; K_[k + b + 2] = k2; K_[k + b + 3] = k3; E_[l + b] = e0; E_[l + b + 1] = e1; E_[l + b + 2] = e2; E_[l + b + 3] = 255; }
      T_[t] = T_[t + 4] = u0; T_[t + 1] = T_[t + 3] = v0; T_[t + 2] = T_[t + 6] = u0 + (u1 - u0); T_[t + 5] = T_[t + 7] = v0 + (v1 - v0);
      const i = I.more(6), I_ = I.data; I_[i] = st; I_[i + 1] = st + 1; I_[i + 2] = st + 3; I_[i + 3] = st; I_[i + 4] = st + 3; I_[i + 5] = st + 2; this.n += 4; return;
    }
    for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) {
      const s = i / nx, t = j / ny, x = (p0[0] * (1 - s) + p1[0] * s) * (1 - t) + (p3[0] * (1 - s) + p2[0] * s) * t, y = (p0[1] * (1 - s) + p1[1] * s) * (1 - t) + (p3[1] * (1 - s) + p2[1] * s) * t, z = (p0[2] * (1 - s) + p1[2] * s) * (1 - t) + (p3[2] * (1 - s) + p2[2] * s) * t;
      P.push(M[0] * x + M[4] * y + M[8] * z + M[12], M[1] * x + M[5] * y + M[9] * z + M[13], M[2] * x + M[6] * y + M[10] * z + M[14]); N.push(n0, n1, n2, 0); T.push(u0 + (u1 - u0) * s, v0 + (v1 - v0) * t); C.push(c0, c1, c2, c3); K.push(k0, k1, k2, k3); E.push(e0, e1, e2, 255);
    }
    this.n += (nx + 1) * (ny + 1); for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const a = st + j * (nx + 1) + i, d = a + nx + 1; I.push(a, a + 1, d + 1, a, d + 1, d); }
  }
  /** an upright panel facing +z (ry turns it): centre and size */
  panel(x, y, z, w, h, c, o = {}) { const f = () => this.quad([-w / 2, -h / 2, 0], [w / 2, -h / 2, 0], [w / 2, h / 2, 0], [-w / 2, h / 2, 0], c, o); this.at(x, y, z, o.ry || 0, f, o.rx || 0); }
  /** a box by its centre and size. skip: letters of the faces to leave out: f b l r t d */
  box(x, y, z, w, h, d, c, o = {}) {
    const X = w / 2, Y = h / 2, Z = d / 2, s = o.skip || '', p = (a, b, e) => [x + a * X, y + b * Y, z + e * Z];
    if (!s.includes('f')) this.quad(p(-1, -1, 1), p(1, -1, 1), p(1, 1, 1), p(-1, 1, 1), c, o);
    if (!s.includes('b')) this.quad(p(1, -1, -1), p(-1, -1, -1), p(-1, 1, -1), p(1, 1, -1), c, o);
    if (!s.includes('r')) this.quad(p(1, -1, 1), p(1, -1, -1), p(1, 1, -1), p(1, 1, 1), c, o);
    if (!s.includes('l')) this.quad(p(-1, -1, -1), p(-1, -1, 1), p(-1, 1, 1), p(-1, 1, -1), c, o);
    if (!s.includes('t')) this.quad(p(-1, 1, 1), p(1, 1, 1), p(1, 1, -1), p(-1, 1, -1), c, o);
    if (!s.includes('d')) this.quad(p(-1, -1, -1), p(1, -1, -1), p(1, -1, 1), p(-1, -1, 1), c, o);
  }
  /** a square bar between two points */
  bar(a, b, t, c, o = {}) {
    const d = new V3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), L = d.length(); if (L < 1e-4) return; const m = new THREE.Matrix4().makeRotationFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new V3(0, 1, 0), d.divideScalar(L))).setPosition((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2);
    this.stack.push(this.m.clone()); this.m.multiply(m); this.box(0, 0, 0, t, L, t, c, { skip: 'td', ...o }); this.m.copy(this.stack.pop());
  }
  /** a surface turned round the y axis: profile [[radius, y], ...] from the bottom up */
  turned(x, y, z, prof, seg, c, o = {}) {
    const st = this.n, np = prof.length;
    prof.forEach(([r, h], j) => { const q = prof[Math.min(j + 1, np - 1)], b = prof[Math.max(j - 1, 0)], ny = b[0] - q[0], nr = q[1] - b[1]; for (let i = 0; i <= seg; i++) { const a = (i / seg) * Math.PI * 2 + (o.turn || 0), s = Math.sin(a), k = Math.cos(a), u = o.uv ? o.uv[0] + (o.uv[2] - o.uv[0]) * ((i / seg * (o.rep || 1)) % 1.0001) : i, v = o.uv ? o.uv[1] + (o.uv[3] - o.uv[1]) * (j / (np - 1)) : h; this.vert([x + s * r, y + h, z + k * r], [s * nr, ny, k * nr], u, v, c, o.gain ?? 1, o.kind || 0, o.seed || 0, o.fl || 0, o.wall || 0); } });
    for (let j = 0; j < np - 1; j++) for (let i = 0; i < seg; i++) { const a = st + j * (seg + 1) + i, d = a + seg + 1; this.I.push(a, a + 1, d + 1, a, d + 1, d); }
  }
  /** a glass tube along a list of points [x, y, z] */
  tube(pts, r, c, gain, o = {}) {
    const n = o.sides || (this.hi ? 6 : this.lo ? 3 : 4), L = pts.length; if (L < 2) return; const st = this.n, t = new V3(), s = new V3(), q = new V3(0, 0, 1);
    for (let i = 0; i < L; i++) {
      const a = pts[Math.max(0, i - 1)], b = pts[Math.min(L - 1, i + 1)]; t.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize(); q.set(0, 0, 1); if (Math.abs(t.z) > 0.9) q.set(1, 0, 0); s.crossVectors(t, q).normalize(); q.crossVectors(s, t);
      for (let j = 0; j < n; j++) { const g = (j / n) * Math.PI * 2, u = Math.cos(g), v = Math.sin(g), N = [s.x * u + q.x * v, s.y * u + q.y * v, s.z * u + q.z * v]; this.vert([pts[i][0] + N[0] * r, pts[i][1] + N[1] * r, pts[i][2] + N[2] * r], N, 0, 0, c, gain, KIND.TUBE, o.seed || 0, o.fl || 0, 0); }
    }
    for (let i = 0; i < L - 1; i++) for (let j = 0; j < n; j++) { const a = st + i * n + j, b = st + i * n + ((j + 1) % n); this.I.push(a, a + n, b + n, a, b + n, b); }
  }
  /** soft light in the air: a flat quad round something w x h, reaching r metres past it */
  halo(x, y, z, w, h, r, c, gain, o = {}) {
    const X = w / 2 + r, Y = h / 2 + r, i = this.hn, f = () => { for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { pv.set(a * X, b * Y, 0).applyMatrix4(this.m); this.hP.push(pv.x, pv.y, pv.z); this.hT.push(a * X, b * Y); this.hC.push(u8(S(c[0]) * 255), u8(S(c[1]) * 255), u8(S(c[2]) * 255), u8(gain * 25)); this.hK.push(0, u8(o.seed || 0), o.fl || 0, 0); this.hB.push(w / 2, h / 2, r); } };
    this.at(x, y, z, o.ry || 0, f); this.hI.push(i, i + 1, i + 2, i, i + 2, i + 3); this.hn += 4;
  }
  /** a light the street should feel: baked into this part's own walls, and handed on as a glow pool for the wet road */
  pool(x, y, z, c, strength, o = {}) {
    pv.set(x, y, z).applyMatrix4(this.m); const p = { x: pv.x, y: pv.y, z: pv.z, color: c.slice(), strength, radius: o.radius || 2 + Math.sqrt(strength) * 2.2, w: o.w || 1, h: o.h || 1, mode: o.fl || 0, seed: o.seed || 0 };
    if (!o.quiet) this.pools.push(p); if (!o.dry) this.lamps.push(p); return p;
  }
  bake() { finish(this.baking()); }
  *baking() {
    const { lamps } = this, P = this.P.data, N = this.N.data, K = this.K.data, E = this.E.data, m = lamps.length; if (!m) return;
    const at = new Float64Array(m * 9); lamps.forEach((l, i) => { at.set([l.x, l.y, l.w / 2, l.h / 2, l.strength, l.color[0], l.color[1], l.color[2], l.z], i * 9); }); // thousands of corners by dozens of lamps
    const near = new Float64Array(m * 9); for (let i = 0; i < this.n; i += 2048) { if (i) yield; lamplight(P, N, K, E, at, near, i, Math.min(i + 2048, this.n), this.n); }
  }
  meshes() {
    const out = [];
    if (this.n) { const g = new THREE.BufferGeometry(), A = THREE.BufferAttribute; g.setAttribute('position', new A(this.P.done(), 3)); g.setAttribute('normal', new A(this.N.done(), 4, true)); g.setAttribute('uv', new A(this.T.done(), 2)); g.setAttribute('aC', new A(this.C.done(), 4, true)); g.setAttribute('aK', new A(this.K.done(), 4)); g.setAttribute('aE', new A(this.E.done(), 4, true)); g.setIndex(new A(corners(this.I, this.n), 1)); const m = new THREE.Mesh(g, kitMaterial()); m.userData.kit = 'solid'; out.push(m); }
    if (this.hn) { const g = new THREE.BufferGeometry(), A = THREE.BufferAttribute; g.setAttribute('position', new A(this.hP.done(), 3)); g.setAttribute('uv', new A(this.hT.done(), 2)); g.setAttribute('aC', new A(this.hC.done(), 4, true)); g.setAttribute('aK', new A(this.hK.done(), 4)); g.setAttribute('aB', new A(this.hB.done(), 3)); g.setIndex(new A(corners(this.hI, this.hn), 1)); const m = new THREE.Mesh(g, haloMaterial()); m.userData.kit = 'halo'; m.renderOrder = 5; out.push(m); }
    for (const m of out) ball(m.geometry);
    for (const k of ['P', 'N', 'T', 'C', 'K', 'E', 'I', 'hP', 'hT', 'hC', 'hK', 'hB', 'hI']) this[k].give(); this.n = this.hn = 0;
    return out;
  }
  done(extra) { return finish(this.doneSteps(extra)); }
  /** the same in steps: what the lamps do to every corner takes the longest */
  *doneSteps(extra = {}) {
    yield* this.baking(); const group = new THREE.Group(); let tris = 0; const ms = this.meshes(); for (const m of ms) { group.add(m); tris += m.geometry.index.count / 3; }
    return { group, pools: this.pools, stats: { draws: ms.length, tris }, dispose() { for (const m of ms) m.geometry.dispose(); }, ...extra };
  }
}

/** Many placed parts in, few static meshes out (world space, no transform, tiled so they can be culled). Screens and other
 *  moving meshes are left alone: they come back in `rest`, with their world matrix set. Pools come back in world space. */
export function mergeKit(parts, o) { const g = mergeSteps(parts, o); for (;;) { const r = g.next(); if (r.done) return r.value; } }
/** the same a tile at a time, for a map that is built while somebody drives */
export function* mergeSteps(parts, { cell = 120 } = {}) {
  const tiles = new Map(), rest = [], pools = [], p = new V3(), nm = new THREE.Matrix3();
  for (const it of parts) {
    const g = it.group; g.updateMatrixWorld(true);
    for (const q of it.pools || []) { p.set(q.x, q.y, q.z).applyMatrix4(g.matrixWorld); pools.push({ ...q, x: p.x, y: p.y, z: p.z }); }
    g.traverse((m) => {
      if (!m.isMesh) return; if (!m.userData.kit) { rest.push(m); return; }
      p.setFromMatrixPosition(m.matrixWorld); if (!p.x && !p.z) { const q = m.geometry; if (!q.boundingSphere) q.computeBoundingSphere(); if (q.boundingSphere.center.length() > cell) p.copy(q.boundingSphere.center); } /* drawn in the city's own metres: it stands where its points are, not at the corner of the map. All of those were one piece a kilometre wide, drawn from everywhere */ const key = `${m.userData.kit}|${Math.floor(p.x / cell)},${Math.floor(p.z / cell)}`; if (!tiles.has(key)) tiles.set(key, []); tiles.get(key).push(m);
    });
  }
  const meshes = []; yield;
  for (const list of tiles.values()) {
    const g = new THREE.BufferGeometry(), names = Object.keys(list[0].geometry.attributes), nv = list.reduce((a, m) => a + m.geometry.attributes.position.count, 0), ni = list.reduce((a, m) => a + m.geometry.index.count, 0);
    const out = {}; for (const k of names) { const a = list[0].geometry.attributes[k]; out[k] = new THREE.BufferAttribute(new a.array.constructor(nv * a.itemSize), a.itemSize, a.normalized); }
    const idx = new Uint32Array(ni); let v0 = 0, i0 = 0, since = 0; yield;
    for (const m of list) {
      const src = m.geometry, n = src.attributes.position.count; for (const k of names) out[k].array.set(src.attributes[k].array, v0 * out[k].itemSize);
      setDown(out.position.array, m.matrixWorld.elements, v0, n); if (out.normal) { nm.getNormalMatrix(m.matrixWorld); turn(out.normal.array, nm.elements, v0, n); }
      const I = src.index.array; follow(idx, I, i0, v0); v0 += n; i0 += I.length; if ((since += n) > 9000) { since = 0; yield; }
    }
    for (const k of names) g.setAttribute(k, out[k]); g.setIndex(new THREE.BufferAttribute(idx, 1)); ball(g);
    const m = new THREE.Mesh(g, list[0].material); m.matrixAutoUpdate = false; m.userData.static = true; m.renderOrder = list[0].renderOrder; m.userData.kit = list[0].userData.kit; meshes.push(m); yield;
  }
  return { meshes, rest, pools, stats: { draws: meshes.length + rest.length, tris: meshes.reduce((a, m) => a + m.geometry.index.count / 3, 0) }, dispose() { for (const m of meshes) m.geometry.dispose(); } };
}
