// The cloth of a finished body (read.js) in the light of the game: a part of the shader of vehicles.js that nobody else has. Relief, seams and gloss come from one map, and the glow that a stroke of light throws on the black
// beside it from a second one, which knows how far the next stroke is. No loop reads a map, and no power is taken of anything that may be below nought.
import * as THREE from 'three';
import { mapsOf } from './read.js';

/** uSuitL, uSuitM: the colour of his light and how it shines (the slot of the lines, shared with the machine). uSuitK: how strong the glow is, how dark a seam, how deep the relief, how bright a strip in a full colour */
export const SUIT_U = () => ({ tSuit: { value: null }, tGlow: { value: null }, uSuitL: { value: new THREE.Color() }, uSuitM: { value: new THREE.Vector4() }, uSuitW: { value: 0 }, uSuitK: { value: new THREE.Vector4(0.026, 0.09, 1, 0.12) } });
export const SUIT_VERT = ' uniform vec4 uSuitK; attribute vec3 aU; varying vec3 vU, vQ; varying float vSuit;';
/** a strip on him in a full colour stays that colour: as bright as the ones on the machine it would go pale, narrow as it is. Only the ice, which is half white already, keeps all of its light */
export const SUIT_SET = (cloth, line, lid) => `if (k == ${line}) vM.w *= mix(uSuitK.w, 1., smoothstep(.1, .25, min(vC.r, min(vC.g, vC.b)))); vU = aU; vQ = mat3(m) * pos; vSuit = k == ${cloth} ? 1. : k == ${lid} ? 2. + floor((aS - ${lid}.) * 40. + .5) : 0.; if (k == ${lid}) { vC = vec3(.5); vM = vec4(.5, .1, 0., 0.); } `;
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
/** his helmet (lid.js): vSuit - 2 says which part, vU where on it, metres. Mirror and glass live from what they see, and the hall of light is dark: so they see that hall as one draws it for a polished thing. A sharp horizon, two rows of
 *  lamps overhead that go by with the road, tall lights to the sides, the glow of his own machine from below. What really hangs there (city, signs) is added. No map, no loop. Lines are drawn from vU: never narrower than a
 *  pixel, and paler for it, so that from afar they neither crawl nor break into dots */
export const SUIT_LID = /* glsl */ `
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
      float line(float d, float w, float px){ float W = max(w, .62 * px); return (1. - smoothstep(W - .5 * px, W + .5 * px, abs(d))) * mix(1., w / W, .55); }
      vec3 lid(vec3 n, vec3 V, vec3 seenC, float px, float b, float key){
        float part = floor(vSuit - 1.5), nv = clamp(dot(n, V), 0., 1.), f5 = spow(1. - nv, 5.) * .7, hi = max(uSuitL.r, max(uSuitL.g, uSuitL.b)); vec3 R = reflect(-V, n), own = uSuitL / max(hi, .001), hue = mix(vec3(.62, .84, 1.), own, .3), lamp = uSuitW > .5 ? vec3(1.) : own;
        vec3 m = hall(part < .5 ? normalize(R + vec3(0., .05, 0.)) : R, vP, hue, lamp, b, 0.) /* so that the edge of the floor lies under the lights of the helmet and not on them */ + seenC * (uEnv.w > .5 ? 0. : .35), L = lamp * key; bool white = uSuitW > .5; vec3 P = vU; float X = abs(P.x), lit = 0., halo = 0., dark = 0.; vec3 c;
        float az = atan(X, -P.z), k = clamp(az / 1.693, 0., 1.); k = k * k * (3. - 2. * k); // how far round, as lid.js has the glass
        float joint = .012 + .03 * smoothstep(-.02, .13, P.y) - .03 * smoothstep(.02, .13, -P.y); // the edge of the tall one's glass (lid.js, FACE)
        if (part < .5) { // the mirror. White: a pearl, that shines by itself and mirrors like lacquer
          float J = -P.y - .036; if (J > 0.) dark = line(P.z - .024 + .30 * J, .0008, px); // the joint from the ear down to the hem
          if (P.z > .02) { float d = (P.y + .002 - .80 * (P.z - .0177)) * .781; lit = line(d, .0029, px); halo = exp(-abs(d) * 95.); dark = max(dark, line(d, .0048, px)); } // the line from one ear up over the back of the crown to the other: seen from behind over his shoulders
          if (white) { float up = n.y * .5 + .5; c = vec3(.60, .62, .66) * (.16 + .62 * up) + vec3(.02, .0, .03) * f5 * 4. + m * (.05 + .95 * f5) * .8; } else c = m * mix(vec3(.44, .48, .54), vec3(1.), f5) + vec3(.004, .005, .006);
        } else if (part < 1.5) { // the wide glass, and behind it a slim band of light from ear to ear
          float y = mix(.006, .003, k), d = P.y - y; lit = line(d, .0033, px) * (.86 + .14 * smoothstep(.0, .4, abs(fract(az * 38.) - .5))); halo = exp(-abs(d) * 75.) + .35 * line(d + .013, .0012, px); c = vec3(.0012, .0016, .002) + m * (.036 + .964 * f5) * 1.3;
        } else if (part < 2.5) c = m * mix(vec3(.62, .67, .74), vec3(1.), f5) + .006; // the rim: brighter metal
        else if (part < 3.5) c = vec3(.0025) + m * .012;
        else if (part < 4.5) { vec3 q = P - vec3(sign(P.x) * .117, -.002, .0177); float d = length(q.yz) - .0251; lit = line(d, .0026, px); halo = .8; c = vec3(.002) + m * .02; } // the ring on the ear
        else if (part < 5.5) { float d = (P.y + .045 - .95 * (P.z - .008)) * .725; lit = line(d, .0028, px); halo = exp(-abs(d) * 90.); dark = max(line(P.z - joint - .0006, .0008, px), line(d, .0046, px)); c = (white ? vec3(.55, .57, .6) * (.2 + .6 * (n.y * .5 + .5)) : vec3(.004)) + m * (.03 + .5 * f5); } // the shell of the tall one: satin
        else if (part < 6.5) { c = vec3(.0012, .0016, .002) + m * (.042 + .958 * f5) * 1.5; if (X < .108) { float u = clamp((P.z + .118) / .13, 0., 1.), d = (P.y + .112 - .070 * spow(max(u, .0001), 1.6)) / sqrt(1. + .74 * u); lit = line(d, .0028, px); halo = exp(-abs(d) * 90.); dark = line(P.z - joint + .0006, .0008, px); } } // the tall glass (and, farther out than it is wide, the lens on an ear of the mirror): one stroke along the jaw, closed at the chin, from the ear on up over the back of the crown
        else if (part < 7.5) c = vec3(.004) + m * (.035 + .3 * f5); // the hem
        else if (part < 9.5 || part > 12.5 && part < 13.5) { // the plates of the edge: matt, so they show their form by the way they face. The broken edges between them are bare metal and catch the light
          float up = n.y * .5 + .5, front = dot(n.xz, uRd) * .5 + .5; c = (white ? vec3(.62, .64, .68) : vec3(.036, .040, .046)) * (.10 + (white ? .8 : .42) * up * up + .25 * front) + panes(R, .5) * (white ? .10 : .022) + vec3(.03, .036, .042) * f5;
          if (part > 8.5) c = c * 1.5 + panes(R, .2) * .16 + .022 * up; if (part > 9.5) c += L * .55; }
        else if (part < 10.5) c = vec3(.0025, .003, .0035);
        else if (part < 11.5) { c = vec3(0.); lit = 1.; }
        else if (part < 12.5) c = L * .42 + .004;
        else { float d = part > 14.5 ? .22 : 1.; c = vec3(.0012, .0016, .002) + lamp * .016 * spow(1. - nv, 1.5) * d + (hall(normalize(R + vec3(0., .34, 0.)), vP, hue, lamp, b, .3) * .5 + panes(R, .0) * mix(vec3(.80, .93, 1.), lamp, .15) * 4. * (.45 + .55 * smoothstep(.15, .75, R.y))) * (.045 + .955 * f5) * d; } // the great glass: black, a breath of his colour in it where it turns away, two broad clear lights on it
        c *= 1. - .93 * dark; return c * (1. - lit) + L * (lit * 2.1 + halo * .055); }`;
/** the material of the machine's own rider: everything the machine has, and his maps */
export function clothed(m, mat, look, LINE) { const U = m.uniforms; if (mat) for (const k in mat.uniforms) U[k] = mat.uniforms[k]; Object.assign(U, mapsOf(look)); U.uSuitW.value = look.white ? 1 : 0; U.uSuitL.value = U.uCol.value[LINE]; U.uSuitM.value = U.uMt.value[LINE]; return m; }
