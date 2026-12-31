// What one sees of "the shell" (shell.js): a part of the shader of a rider of light, called by lid() of cloth.js with MADE of shell.js less 7. Black glass, matt armour, bright metal, and a smoked outer layer one looks into.
// All of it lives from what it mirrors, so it has a dark room of its own, worked out from the way of the ray alone: a black wet floor, a sharp horizon with haze over it, a deep sky and two long lights overhead. No map, no loop.
// Nothing here is really see-through, so nothing has to be sorted: where light lies IN the depth, the ray is bent into the glass and followed to the layer behind it, and what is there is drawn where it comes out.
export const SHELL_LIGHT = /* glsl */ `
      vec3 night(vec3 r, vec3 p, vec3 hue, vec3 own, float b){ // b = how far apart two pixels look: every edge is at least that soft
        float ac = dot(r.xz, vec2(-uRd.y, uRd.x)), al = dot(r.xz, uRd), y = r.y, a = max(abs(y), .07), x = ac / a, z = al / a, w = .03 + b * 1.4 / a, e = .006 + b * .7, go = uRs.x + dot(p.xz - uRp.xz, uRd);
        float ends = smoothstep(4.2, 2.2, abs(z + .3)), gap = mix(1., soft(mod(z * 4. + go, 11.) - 5.5, 4.9, .3 + 4. * w), 1. / (1. + 3. * w)), lamps = (soft(x - .62, .17, w) + .55 * soft(x + 1.15, .22, w)) * ends * gap / (1. + .6 * w); // two long lights that go by with the road, one near, one farther off
        vec3 up = mix(hue * .62 * exp(-max(y, 0.) * 6.5), vec3(.012, .045, .062), smoothstep(.05, .75, y)) + vec3(.90, .97, 1.) * 4.2 * lamps * smoothstep(.05, .24, y);
        vec3 low = vec3(.002, .004, .005) + hue * .10 * exp(min(y, 0.) * 9.) + vec3(.8, .95, 1.) * .34 * lamps * smoothstep(-.10, -.42, y) + own * .20 * soft(x, .42, .3 + w) * smoothstep(-.25, -.8, y); // the wet floor gives it all back, longer and weaker, and from straight below shines his own machine
        return mix(low, up, smoothstep(-e, e, y));
      }
      float stroke(vec2 p, vec2 a, vec2 b){ vec2 q = p - a, d = b - a; return length(q - d * clamp(dot(q, d) / dot(d, d), 0., 1.)); }
      float lay(float d, float w, float px){ float W = max(w, .6 * px); return (1. - smoothstep(W - .6 * px, W + .6 * px, d)) * mix(1., w / W, .5); }
      vec3 shell(float part, vec3 n, vec3 V, vec3 VL, vec3 nl, vec3 seenC, float px, float b, float key){
        float nv = clamp(dot(n, V), 0., 1.), f5 = spow(1. - nv, 5.), hi = max(uSuitL.r, max(uSuitL.g, uSuitL.b)); bool white = uSuitW > .5; vec3 own = uSuitL / max(hi, .001), hue = mix(vec3(.42, .80, .96), own, .18), lamp = white ? vec3(1.) : own, R = reflect(-V, n), P = vU, L = lamp * key;
        vec3 m = night(R, vP, hue, lamp, b) + seenC * (uEnv.w > .5 ? 0. : .3), T = refract(-VL, nl, .70), c; vec3 Q = P + T * (.015 / max(.3, -dot(T, nl))); float X = abs(P.x), near = 1. - smoothstep(.0021, .0037, px), calm = mix(.5, 1., near) /* from afar it is a black shape with light in it: what it mirrors steps back */, jd = length(vec2(P.z - .014, P.y - .022));
        if (part < 10.5) { // black glass. Behind the face, 15 mm deep, hangs a stroke of light on either side, from the temple down and in, with a hard corner
          c = vec3(.0010, .0014, .0018) + m * (.048 + .952 * f5) * 1.25 * calm; float in_ = smoothstep(-.034, -.046, P.z) * smoothstep(.050, .044, P.y), qx = abs(Q.x), d = min(stroke(vec2(qx, Q.y), vec2(.088, .030), vec2(.042, .004)), stroke(vec2(qx, Q.y), vec2(.042, .004), vec2(.036, -.016)));
          c += in_ * L * (lay(d, .0030, px) * 1.7 + .10 * exp(-d * 95.)) * (1. - f5);
        } else if (part < 11.5) { // matt armour: it takes the light broad and soft, and never gives a picture back
          float sky = n.y * .5 + .5, rim = spow(1. - nv, 3.); vec3 base = white ? vec3(.52, .54, .57) : vec3(.017, .020, .0225), wide = night(normalize(R + vec3(0., .12, 0.)), vP, hue, lamp, .42);
          c = (base * (.30 + 1.5 * sky * sky) + wide * (white ? .10 : .055 + .25 * rim)) * (white ? 1. : calm); c += L * .10 * exp(-max(jd - .024, 0.) * 85.);
          vec2 q = vec2(-P.z - .010, P.y + .047); q.x -= q.y * .62; vec2 g = q / vec2(.0150, .0125), id = floor(g), h = (fract(g) - .5) * vec2(.0150, .0125); // six small openings in the jaw, set aslant
          float box = max(abs(h.x) - .0050, abs(h.y) - .0040), on_ = (1. - smoothstep(-.5 * px, .5 * px, box)) * step(-1.5, id.x) * step(id.x, 1.5) * step(-1.5, id.y) * step(id.y, .5) * step(.05, X); c = mix(c, vec3(.001) + L * .32 * smoothstep(.0010, -.0040, h.y), on_ * mix(.6, 1., near));
          float slit = max(abs(X - .0115 - (P.y + .116) * .35) - .0065, abs(P.y + .116) - .0032); c = mix(c, vec3(.001) + L * .5 * smoothstep(-.1155, -.1185, P.y), (1. - smoothstep(-.5 * px, .5 * px, slit)) * step(P.z, -.08) * mix(.6, 1., near)); // and two slits in the prow of the chin
        } else if (part < 13.5) { // the smoked outer layer, and its edge, which carries the light like the rim of a pane
          float a = atan(abs(Q.x), Q.z) * .118, thick = 1. / max(.28, -dot(T, nl)); vec2 q = vec2(a, Q.y);
          if (part < 12.5) { float s = nl.y * .5 + .5, dp = min(stroke(q, vec2(-.02, .058), vec2(.036, .050)), min(stroke(q, vec2(.036, .050), vec2(.034, -.020)), min(stroke(q, vec2(.034, -.020), vec2(.058, -.046)), stroke(q, vec2(.034, -.020), vec2(-.02, -.034))))), mid = step(q.x, .035) * step(-.030, q.y); // the skull under it: matt, black, a panel in its middle with a joint round it and a broken edge beside the joint
            vec3 deep = vec3(.002, .003, .0035) + vec3(.012, .017, .020) * s * s * mix(.7, 1.25, mid); deep = deep * (1. - .85 * lay(dp, .0012, px)) + vec3(.045, .06, .068) * s * lay(abs(dp - .0024), .0007, px);
            float d0 = stroke(q, vec2(0., .038), vec2(0., -.012)) - .0036, d1 = stroke(q, vec2(.056, .034), vec2(.076, .000)), r1 = abs(d1 - .0088) - .0026, hole = 1. - smoothstep(.0050 - .5 * px, .0062 + .5 * px, d1), d2 = stroke(q, vec2(.124, .030), vec2(.132, .004)) - .0036;
            float d = min(d0, min(r1, d2)), lit = lay(max(d, 0.), .0002, px); deep *= mix(1., .35, hole); vec2 g = (fract(vec2(q.x + q.y * .5, q.y) / .0046) - .5) * .0046; deep += L * hole * mix(.8, .20 * (1. - smoothstep(.0009, .0009 + px, length(g))), near); // a slot in the middle, a wide one with a mesh in it to each side, a short one by the ear
            c = deep * mix(vec3(1.), own, .35) * exp(-.25 * (thick - 1.)) + own * .0035 * thick + L * (lit * mix(2.3, 1.75, near) + .11 * exp(-max(d, 0.) * 120.)); // the more smoke it looks through, the more of its colour it has
            vec3 R2 = reflect(-V, normalize(n + vec3(0., .16, 0.))); c += night(R2, vP, hue, lamp, b + .05) * .030 + m * (.050 + .95 * f5) * 1.15 * calm + L * .26 * spow(1. - nv, 3.2); // the light on its inner skin, a little beside the one on the outer
          } else c = L * (.42 + .75 * spow(1. - nv, 1.5)) + m * .22;
        } else if (part < 14.5) c = m * vec3(.78, .82, .86) + vec3(.30, .33, .35) * sq(n.y * .5 + .5) * (.25 + .75 * nv) * (.8 + .4 * smoothstep(-.02, .05, P.y)) + L * .05 * exp(-max(jd - .02, 0.) * 60.); // bright metal
        else if (part < 15.5) c = L * 2.0;
        else if (part > 16.5) c = (white ? vec3(.60, .62, .66) : vec3(.030, .034, .038)) * (.25 + 1.5 * sq(n.y * .5 + .5)) + m * .16 * calm + L * .10 * exp(-max(jd - .024, 0.) * 85.); // the broken edge of the armour: worn smooth, so it is what draws every plate
        else c = vec3(.0016, .002, .0022) + m * .010 + L * .09 * exp(-max(jd - .022, 0.) * 55.); // the dark between the plates, with a little of the light of the joint in it
        return c; }`;
