// THE COAT: the clear lacquer over a car's paint, a second, sharper shine above the softer one of the colour underneath. Only vehicles.js includes it, behind city() and
// signs(), whose names it uses (vP the point, gSeen the sun on it).
//   n = coatSkin(n, vL, px)                          which way the lacquer looks (a little orange peel close up)
//   c = coat(c, base, refl, n, V, F, rough, paint)   c: the finished colour without it. base: the paint's own, refl: what the panel mirrors at its own roughness,
//                                                    F: its share of mirror, paint: 1 on lacquered bodywork, 0 on rubber, glass, bare metal and matt film
// uFxCoat 0..1: the rung 'coat'. It is cheap (no texture, no second pass) and stays on phones too.
export const COAT_U = { uFxCoat: { value: 0 } };

export const COAT = /* glsl */ `
uniform float uFxCoat;
// lacquer is never as flat as glass: a skin of ripples half a centimetre long. Only seen with your nose on it, and gone well before a ripple is as small as a dot
vec3 coatSkin(vec3 n, vec3 l, float px){ float k = uFxCoat * smoothstep(.0021, .0009, px); if (k <= 0.) return n;
  return normalize(n + (vec3(vn(l.yz * 190.), vn(l.zx * 190. + 3.), vn(l.xy * 190. + 7.)) - .5) * .016 * k); }
vec3 coat(vec3 c, vec3 base, vec3 refl, vec3 n, vec3 V, float F, float rough, float paint){
  float k = uFxCoat * paint; if (k < .004 || uPass > .5) return c;
  float nv = clamp(dot(n, V), 0., 1.), e = 1. - nv, f = .04 + .96 * e * e * e * e * e; vec3 r = reflect(-V, n), o = vec3(0.); refl *= (1. - .75 * uHigh) * (1. - .85 * clamp(uFuzz - 1., 0., 1.)); // on the mountain there is no street to mirror (uHigh). From the seat you look along your own bonnet, which is all mirror as it is (uFuzz 2)
  // under lacquer a colour is deeper: what comes back out of it has been through the pigment twice. White and silver give some of their even light to the mirror over them,
  // a strong colour keeps all of its own: a grey street laid over red is only dust
  float hi = max(base.r, max(base.g, base.b)), grey = smoothstep(.25, .85, min(base.r, min(base.g, base.b)) / max(hi, 1e-4)); o += base * (mix(vec3(1.), base / max(hi, 1e-4), .35) * (1. - f) * mix(1.06, .78, grey) - 1.);
  // the lacquer's own mirror: the street in it, more of it the further a panel turns away, so that every curve ends in a bright line and a dark one
  float edge = e * e * e; o += refl * mix(.07 * edge, .05 + .42 * edge, grey) / (1. + rough * 4.);
  // what shines by itself stands in it sharp and stronger than white: a lamp is a lamp, not a lighter patch of paint. Walls and sky stay what they were
  float l = dot(refl, vec3(.3, .5, .2)); o += refl * smoothstep(.9, 2.6, l) * (.2 + .7 * f) / (1. + rough * rough * 40.); // and not where a panel turns so fast that it would only be crumbs of light
  o += uSunC * gSeen * (spow(max(0., dot(r, uSunD)), 1400.) * 14. + spow(max(0., dot(r, uSunD)), 90.) * .9) * (.12 + f); // the sun: a point with a soft ring of the paint's own round it
  // your own headlamps in the paint of whoever drives ahead: two points in the lacquer, a wide warm gleam in the colour under it
  float b = headlight(vP, n); if (b > .004) { vec3 u = normalize(vec3(-uHeadD.z, 0., uHeadD.x)) * .62, a = normalize(normalize(uHeadP + u - vP) + V), d = normalize(normalize(uHeadP - u - vP) + V); float p = max(0., dot(n, a)), q = max(0., dot(n, d));
    o += vec3(1., .96, .88) * min(b, 1.2) * ((spow(p, 1800.) + spow(q, 1800.)) * 3.4 + (spow(p, 60.) + spow(q, 60.)) * .09); }
  return max(vec3(0.), c + o * k);
}
`;
