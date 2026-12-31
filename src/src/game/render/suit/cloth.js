// The cloth of a finished body (read.js) in the light of the game: a part of the shader of vehicles.js that nobody else has. Relief, seams and gloss come from one map, and the glow that a stroke of light throws on the black
// beside it from a second one, which knows how far the next stroke is. No loop reads a map, and no power is taken of anything that may be below nought.
import * as THREE from 'three';
import { mapsOf } from './read.js'; import { SHELL_LIGHT } from './shell-light.js';

/** uSuitL, uSuitM: the colour of his light and how it shines (the slot of the lines, shared with the machine). uSuitK: how strong the glow is, how dark a seam, how deep the relief, how bright a strip in a full colour */
export const SUIT_U = () => ({ tSuit: { value: null }, tGlow: { value: null }, uSuitL: { value: new THREE.Color() }, uSuitM: { value: new THREE.Vector4() }, uSuitW: { value: 0 }, uSuitK: { value: new THREE.Vector4(0.026, 0.09, 1, 0.12) } });
export const SUIT_VERT = ' uniform vec4 uSuitK; attribute vec3 aU; varying vec3 vU, vQ; varying float vSuit;';
/** a strip on him in a full colour stays that colour: as bright as the ones on the machine it would go pale, narrow as it is. Only the ice, which is half white already, keeps all of its light */
export const SUIT_SET = (cloth, line, lid) => `if (k == ${line}) vM.w *= mix(uSuitK.w, 1., smoothstep(.1, .25, min(vC.r, min(vC.g, vC.b)))); vU = aU; vQ = mat3(m) * pos; vSuit = k == ${cloth} ? 1. : k == ${lid} ? 2. + floor((aS - ${lid}.) * 50. + .5) : 0.; if (k == ${lid}) { vC = vec3(.5); vM = vec4(.5, .1, 0., 0.); } `;
export const SUIT_FRAG = /* glsl */ `
      uniform sampler2D tSuit, tGlow; uniform float uSuitW; uniform vec3 uSuitL; uniform vec4 uSuitM, uSuitK; varying vec3 vU, vQ; varying float vSuit;
      void wearing(inout vec3 n, inout vec3 alb, inout vec4 mt, inout vec3 lit){
        vec4 t = texture2D(tSuit, vU.xy); vec3 g = texture2D(tGlow, vU.xy).rgb; vec3 px = dFdx(vQ), py = dFdy(vQ); vec2 ux = dFdx(vU.xy), uy = dFdy(vU.xy); if (vSuit < .5 || vSuit > 1.5) return;
        float det = ux.x * uy.y - uy.x * ux.y, s = det < 0. ? -1. : 1.; vec3 a = (px * uy.y - py * ux.y) * s, b = (py * ux.x - px * uy.x) * s; float la = dot(a, a), lb = dot(b, b); // which way u and v run on him
        if (la > 0. && lb > 0.) { vec2 h = (t.xy * 255. - 127.5) / 127.5; float z = sqrt(max(.04, 1. - dot(h, h))); vec3 q = n + (a * inversesqrt(la) * h.x + b * inversesqrt(lb) * h.y) * uSuitK.z / z; float l = dot(q, q); if (l > .0001) n = q * inversesqrt(l); }
        float seam = clamp((1. - t.z) / .85, 0., 1.); alb *= 1. - (1. - uSuitK.y) * seam; mt.x *= 1. - .7 * seam; mt.y = min(.95, .27 + t.w); /* satin: what it mirrors has no edges */
        float w = mix(g.y, g.x, vU.z), d = clamp((w - .17) / .45, 0., 1.), f = 1. - d * d * d * (d * (d * 6. - 15.) + 10.); lit = uSuitL * uSuitM.w * uSuitK.x * f * f * sqrt(max(f, 0.));
        if (uSuitW > .5) { float gr = smoothstep(.4, .6, g.z), on = 1. - smoothstep(.145, .18, w); alb = mix(alb, vec3(.012, .014, .016), gr); alb = mix(alb, vec3(.0045), on); mt.y = mix(mt.y * .72, .12, on); lit = vec3(0.); return; } // the white one gives no light
        float on = 1. - smoothstep(.145, .18, w); alb *= 1. - on; mt.y = mix(mt.y, .95, on); lit += uSuitL * uSuitM.w * mix(uSuitK.w, 1., smoothstep(.1, .25, min(uSuitL.r, min(uSuitL.g, uSuitL.b)))) * 1.6 * on; // under a strip the cloth is as bright as the strip: where a fold swallows a piece of it nothing is missing
      }`;
/** his helmet (lid.js, helmet-edge.js; the shell has a text of its own, shell-light.js): vSuit - 2 says which part, vU.x how far from the light, millimetres (on the light itself: how far across it, -1 to 1). Glass lives from what it sees, and the hall of light is told here in a few lines */
export const SUIT_LID = SHELL_LIGHT + /* glsl */ `
      vec3 hall(vec3 r, vec3 p, vec3 hue, vec3 own, float b, float mist){ // mist: how soft the horizon is
        float al = dot(r.xz, uRd), ac = dot(r.xz, vec2(-uRd.y, uRd.x)), s = uRs.x + dot(p.xz - uRp.xz, uRd), e = .006 + b * .5 + mist, ab = max(abs(ac), .06), up = max(r.y, .05);
        vec3 c = mix(hue, vec3(.8, .9, 1.), .35) * .95 * exp(-max(r.y, 0.) * 8.) + vec3(.008, .011, .016); // the air: brightest where it meets the floor
        float t = 5.2 / up, x = ac * t, z = al * t + s, w = b * t, far = smoothstep(.06, .22, r.y); // two rows of lamps, long, with a gap every nine metres
        c += vec3(.86, .95, 1.) * 2.3 * far * soft(abs(x) - 2.3, .42, .05 + w) / (1. + w) * mix(1., soft(mod(z, 9.) - 4.5, 3.6, .2 + w), 1. / (1. + w * .4));
        c += vec3(.8, .92, 1.) * .035 * smoothstep(.3, 1., r.y); // and a little from right above him
        float q = 12. / ab, h = r.y * q, u = al * q + s, v = b * q; c += mix(hue, vec3(.9, .97, 1.), .4) * 1.15 * soft(mod(u, 15.) - 7.5, .55, .1 + v) / (1. + v * .8) * smoothstep(-.2, .4, h) * smoothstep(8., 5., h); // tall lights along both sides
        vec3 low = vec3(.004, .005, .006) + vec3(.21, .23, .25) * sq(smoothstep(-.04, -.95, r.y)) + own * (.55 / (1. + 24. * b) * soft(abs(ac) / max(-r.y, .2) - .62, .05, .03 + b * 1.5) * smoothstep(-.3, -.6, r.y)); float g = 1.1 / max(-r.y, .05), k = b * g; low += hue * .22 * soft(mod(al * g + s, 4.) - 2., .03, .03 + k) / (1. + 20. * k) * smoothstep(1.5, 5., g) * exp(-g * .08); // the floor: black, far out a line across it every four metres. Nearer it is his own machine: black, and its two long lights
        c = mix(c, low, smoothstep(e, -e, r.y)); return c + (hue + .25) * (mist > 0. ? 0. : 1.5) * (1. - smoothstep(.010, .010 + e * 1.5, abs(r.y - .012))) / (1. + 14. * b); // the horizon, a bright edge
      }
      float panes(vec3 r, float s){ // two broad lights over the road, one to each side, each of two fields
        vec2 q = vec2(abs(dot(r.xz, vec2(-uRd.y, uRd.x))), dot(r.xz, uRd)) / max(r.y + .45, .08); float e = .03 + s; return smoothstep(-.1, .25, r.y) * smoothstep(.24 - e, .24 + e, q.x) * smoothstep(.74 + e, .74 - e, q.x) * (1. - smoothstep(.05 + e, .05 - e, abs(q.y - .16)) * (1. - s)) * smoothstep(1.05 + e, 1.05 - e, abs(q.y - .1)); }
      vec3 lid(vec3 n, vec3 V, float b){
        float part = floor(vSuit - 1.5), nv = clamp(dot(n, V), 0., 1.), f5 = spow(1. - nv, 5.) * .7, hi = max(uSuitL.r, max(uSuitL.g, uSuitL.b)), up = n.y * .5 + .5; bool white = uSuitW > .5; vec3 R = reflect(-V, n), own = uSuitL / max(hi, .001), hue = mix(vec3(.62, .84, 1.), own, .3), L = white ? vec3(1.) : own;
        if (part > 16.5) { // the shell (shell.js). It looks into its own depth, so it has to know how he holds his head: worked out from how his places and those of the helmet (vU, metres) run over the picture
          vec3 qx = dFdx(vQ), qy = dFdy(vQ), ux = dFdx(vU), uy = dFdy(vU); float xx = dot(qx, qx), yy = dot(qy, qy), xy = dot(qx, qy), det = max(xx * yy - xy * xy, 1e-24); vec3 q3 = normalize(cross(qx, qy) + 1e-20), u3 = normalize(cross(ux, uy) + 1e-20); float vx = dot(V, qx), vy = dot(V, qy), nx = dot(n, qx), ny = dot(n, qy);
          return shell(part - 7., n, V, normalize(ux * ((vx * yy - vy * xy) / det) + uy * ((vy * xx - vx * xy) / det) + u3 * dot(V, q3)), normalize(ux * ((nx * yy - ny * xy) / det) + uy * ((ny * xx - nx * xy) / det) + u3 * dot(n, q3)), length(abs(ux) + abs(uy)) * .7, b); }
        if (part < 3.5) return vec3(.0025); // the pad
        if (part < 7.5) return vec3(.0045, .005, .006) * (.5 + up) + f5 * .012; // the collar
        if (part > 9.5 && part < 10.5) return vec3(.0022, .0026, .003); // what is seen in the gaps
        if (part > 10.5 && part < 11.5) { float k = 1. - smoothstep(.0, 1., abs(vU.x)); return mix(L, vec3(1.), .55 * k * k) * mix(.62, 2.9, k); } // the light: hot in the middle, falling off to its edges
        if (part > 11.5 && part < 12.5) return L * .24 + .003; // the walls it lies between
        if (part > 13.5) { // the great glass, and the small one under it: black, his colour in it where it turns away, the lights over the road on it, with a trace of the air's own colour and gone farther down
          bool under = part > 14.5; float w = panes(R, under ? .30 : .085), high = smoothstep(.02, .85, R.y); vec3 lamp = mix(vec3(.30, .74, .84), vec3(.86, .97, 1.), w * high) * w * mix(.10, 1., high);
          return vec3(.0012, .0016, .002) + L * (under ? .010 : .016) * spow(1. - nv, 1.5) + (hall(normalize(R + vec3(0., .34, 0.)), vP, hue, L, b, .3) * .5 + lamp * 4.2) * (.045 + .955 * f5) * (under ? .42 : 1.); }
        float front = dot(n.xz, uRd) * .5 + .5; vec3 c = (white ? vec3(.62, .64, .68) * (.10 + .8 * up * up + .25 * front) : vec3(.0080, .0095, .0114) * (.40 + .50 * up * up + .45 * front)) + panes(R, .5) * (white ? .10 : .008) + vec3(.020, .026, .031) * f5; // the plates: matt, almost black
        if (part > 8.5) { float g = max(smoothstep(.90, .995, dot(n, normalize(V + normalize(vec3(uRd.x * .5 - uRd.y * .55, .75, uRd.y * .5 + uRd.x * .55))))), smoothstep(.90, .995, dot(n, normalize(V + normalize(vec3(uRd.x * .5 + uRd.y * .55, .75, uRd.y * .5 - uRd.x * .55)))))); c = c * 1.2 + vec3(.80, .92, 1.) * g * .14; } // their broken edges: bare metal, bright only where one of the two lights over the road is caught
        if (part > 9.5) c += L * .40;
        return c + L * .115 * exp(-vU.x * .115) * step(0., vU.x); } // and the light falls on the plates beside it
`;
/** the material of the machine's own rider: everything the machine has, and his maps */
export function clothed(m, mat, look, LINE) { const U = m.uniforms; if (mat) for (const k in mat.uniforms) U[k] = mat.uniforms[k]; Object.assign(U, mapsOf(look)); U.uSuitW.value = look.white ? 1 : 0; U.uSuitL.value = U.uCol.value[LINE]; U.uSuitM.value = U.uMt.value[LINE]; return m; }
