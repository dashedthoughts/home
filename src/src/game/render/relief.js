// RELIEF: which way a surface really looks where it is not flat. Stones and cracks in asphalt, beds and joints in rock, grooves between tiles. Slopes come from
// formulas, never from dFdx, and are gone before they are smaller than a dot of the picture (px = metres a dot covers here), so nothing sparkles.
// Fragment shaders only, included beside COMMON by those that call it. uFxRelief 0..1: the rung 'relief'. uPass > .5 = a picture in a mirror: no relief there.
//   n = roadRelief(p, n, px, wet, rough, cav);   p: metres across and along the road. rough: how dull the surface is, 0..1, may be changed. cav: 1, less where light does not get in
//   n = rockRelief(wp, n, px, cav);              rock and soil on the mountain
//   n = wallRelief(wp, n, px, kind, cav);        kind 0 concrete, 1 glazed tiles
// Each gives back the new normal in the world. Everything a call gives back is used by the light that follows it, so a lamp, a headlight or the sun finds the cracks.
// rake() is how a light that comes in low finds them: a slope of a few hundredths is nothing under the noon sun and everything in front of a headlamp.
export const RELIEF_U = { uFxRelief: { value: 0 } };

export const RELIEF = /* glsl */ `
uniform float uFxRelief;
// set by whoever calls roadRelief, before he does: the way the road runs (xz), how far its stones have run into lines (uRush), how worn it is (0 a circuit .. 1 a street, more on the mountain)
vec4 gRoad = vec4(0., 1., 0., 1.);
float gTar = 0.; // comes back from roadRelief: 1 on a crack that was closed with tar: black, and smoother than the stones
// noise and its slope: value 0..1, then how fast it rises across and along
vec3 vnd(vec2 p){ vec2 i = floor(p), f = p - i, u = f*f*(3.-2.*f), du = 6.*f*(1.-f); float a = h21(i), b = h21(i + vec2(1,0)), c = h21(i + vec2(0,1)), d = h21(i + vec2(1,1)), k = a - b - c + d;
  return vec3(a + (b - a)*u.x + (c - a)*u.y + k*u.x*u.y, du*(vec2(b - a, c - a) + k*u.yx)); }
// the middling grain of rock, turned and bent out of its squares: along the wall it stood there as rows of bricks. skin.js paints with the same one
vec2 grain(vec2 s, float a){ return mat2(2.7, -2.6, 1.9, 3.7) * s + vec2(1.9, -1.3) * a + 3.; }
// how much brighter or darker a tilted spot is in light from l than the flat ground round it (n: flat, m: tilted), held within what looks real
float rake(vec3 m, vec3 n, vec3 l){ return clamp(1. + dot(m - n, l) / (max(0., dot(n, l)) + .1), .3, 2.1); }
#if defined(LEAN) || defined(EARLY)
vec3 roadRelief(vec2 p, vec3 n, float px, float wet, inout float rough, inout float cav){ return n; }
vec3 rockRelief(vec3 wp, vec3 n, float px, inout float cav){ return n; }
vec3 wallRelief(vec3 wp, vec3 n, float px, float kind, inout float cav){ return n; }
#else
vec3 roadRelief(vec2 p, vec3 n, float px, float wet, inout float rough, inout float cav){
  vec2 w = max(fwidth(p), vec2(1e-4));
  if (uFxRelief < .004 || uPass > .5 || px > .6) return n;
  float dry = 1. - min(1., wet * 1.1), rush = gRoad.z, wear = gRoad.w, o = 1.; vec2 g = vec2(0.);
  // the ground is never level: long soft waves, seen in what a wet road mirrors and where a headlamp lies flat on it
  vec3 a = vnd(p * vec2(1.3, .5) + 21.); g += a.yz * vec2(1.3, .5) * .012; float f = 1. - smoothstep(.25, .8, px * 4.); if (f > 0.) { a = vnd(p * vec2(4.3, 2.9) + 3.); g += a.yz * vec2(4.3, 2.9) * .0042 * f * (.4 + .6 * dry); }
  // stones, the same ones that are painted on it (agg in lib.js): round, a third of them proud. At speed only the lines they leave
  f = (1. - smoothstep(.2, .62, px * 30.)) * dry; if (f > 0.) { a = vnd(p * 30.); g += a.yz * .038 * f * (1. - rush); o *= 1. - .12 * f * (1. - rush) * smoothstep(.55, .15, a.x); }
  f = (1. - smoothstep(.2, .62, px * 78.)) * dry; if (f > 0.) { a = vnd(p * 78. + 7.); g += a.yz * .17 * f * (1. - rush); o *= 1. - .3 * f * (1. - rush) * smoothstep(.6, .15, a.x); }
  f = (1. - smoothstep(.2, .62, px * 170.)) * dry * (1. - rush); if (f > 0.) { a = vnd(mat2(.8, .6, -.6, .8) * p * 170.); g += (mat2(.8, -.6, .6, .8) * a.yz) * .2 * f; o *= 1. - .3 * f * smoothstep(.5, .1, a.x); }
  f = rush * dry * (1. - smoothstep(.2, .62, w.x * 34.)); if (f > 0.) g.x += vnd(p * vec2(34., .9)).y * .016 * f;
  if (wear > .02) {
    // cracks: where a slow noise crosses its middle, bent by two quicker ones, so they wander along the road, fork and stop. Only where the road is old
    float old = smoothstep(.62 - .2 * wear, .78 - .2 * wear, vn(p * vec2(.13, .037) + 5.)) * (1. - .4 * rush);
    if (old > 0.) {
      vec3 b = vnd(p * 1.9 + 11.), c = vnd(p * 8.3); vec2 q = p * vec2(.58, .17) + vec2(.34, -.2) * b.x + vec2(.07, .05) * c.x; a = vnd(q);
      vec2 e = vec2((.58 + .34 * 1.9 * b.y + .07 * 8.3 * c.y) * a.y + (-.2 * 1.9 * b.y + .05 * 8.3 * c.y) * a.z, (.34 * 1.9 * b.z + .07 * 8.3 * c.z) * a.y + (.17 - .2 * 1.9 * b.z + .05 * 8.3 * c.z) * a.z);
      float l = length(e), d = (a.x - .5) / max(l, .06), foot = dot(abs(e), w) / max(l, .06); e /= max(l, .06); old *= smoothstep(.14, .36, l); // no small rings where the noise only just gets there
      float tar = smoothstep(.5, .56, vn(p * vec2(.21, .021) + 47.)), hw = mix(.005 + .004 * c.x, .017 + .008 * b.x, tar), W = max(hw, foot * .8), k = d / W, bell = exp(-k * k * 1.6), thin = hw / W * old; // thinner than a dot of the picture: as wide as the dot, and fainter for it
      g += e * k * bell * thin * mix(1.5 * dry, .16, tar); o *= 1. - mix(.8, .5, tar) * bell * thin; gTar = max(gTar, tar * bell * thin);
    }
    // where the road was opened and closed again: a rectangle of younger asphalt with a line of tar round it
    vec2 z = vec2(3.3, 17.), at = p / z; at.y += h11(floor(at.x) + 3.) * 7.; vec2 id = floor(at), r = vec2(h21(id + 1.7), h21(id + 9.2)); 
    if (r.x > 1. - .13 * wear) { vec2 h = vec2(.55 + .9 * r.y, 1.2 + 6. * fract(r.y * 7.3)), q = (fract(at) - .5) * z, d2 = abs(q) - h; float d = max(d2.x, d2.y), foot = d2.x > d2.y ? w.x : w.y, W = max(.017, foot * .8), k = d / W, bell = exp(-k * k), thin = .017 / W;
      thin *= 1. - .3 * rush; o *= (1. - .16 * smoothstep(W, -W, d)) * (1. - .4 * bell * thin); g += (d2.x > d2.y ? vec2(sign(q.x), 0.) : vec2(0., sign(q.y))) * -bell * thin * .22; gTar = max(gTar, bell * thin * .5); }
  }
  gTar *= uFxRelief; rough = mix(rough, min(rough, .3), gTar); cav *= mix(1., o, uFxRelief * (1. - .6 * min(1., wet)));
  return normalize(n - (vec3(-gRoad.y, 0., gRoad.x) * g.x + vec3(gRoad.x, 0., gRoad.y) * g.y) * uFxRelief);
}
// rock is drawn on the wall it is on. The beds are the ones painted in pass/skin.js (big, a, bed there and here must agree): each stands out over the one below, joints run across them, and all of it is broken
vec3 rockRelief(vec3 wp, vec3 n, float px, inout float cav){
  bool zy = abs(n.x) > abs(n.z); vec2 side = zy ? wp.zy : wp.xy; vec3 X = zy ? vec3(0., 0., 1.) : vec3(1., 0., 0.), G = vec3(0.);
  px = max(px, length(fwidth(wp)) * .55); // seen along the slope a dot covers more of it
  if (uFxRelief < .004 || uPass > .5 || px > .5) return n;
  float o = 1., f; vec3 a = vnd(wp.xz * .9 + wp.y * .4), b; float big = vn(wp.xz * .06), steep = smoothstep(.8, .52, n.y + (a.x - .5) * .16);
  if (steep > 0.) {
    f = (1. - smoothstep(.05, .28, px)) * steep * (.35 + .65 * smoothstep(.3, .6, vn(side * .23 + 9.))); b = vnd(side * vec2(.8, 1.1) + 40.); float bed = side.y * .62 + big * 1.7 + a.x * .3, t = fract(bed + .5), k = floor(bed + .5), foot = px * .62; // t 0..1 up one bed
    vec3 up = vec3(0., .62, 0.) + vec3(.9 * a.y, .4 * (a.y + a.z), .9 * a.z) * .3; // which way the beds climb
    float proud = .25 + .75 * h11(k * 1.7 + 3.), lip = smoothstep(0., .1 + foot, t) * smoothstep(1., .93 - foot, t); // the foot of a bed lies under the lip of... its own face leans out, then breaks back sharply
    G += up * f * proud * (mix(-.55, .5, t) * lip - 1.5 * smoothstep(.12 + foot, .0, t) + 1.1 * smoothstep(.9 - foot, 1., t)); o *= 1. - .6 * f * proud * smoothstep(.13 + foot, .02, t);
    float jx = side.x * .21 + k * .37 + a.x * .12 + (b.x - .5) * .16, j = fract(jx) - .5, W = max(.012, px * .3); G += X * f * -1.3 * j / W * exp(-j * j / (W * W)) * .012 / W; o *= 1. - .5 * f * exp(-j * j / (W * W)) * .012 / W;
    G += (X * b.y * .8 + vec3(0., 1., 0.) * b.z * 1.1) * .32 * f;
  }
  vec3 Y = vec3(0., 1., 0.); if (steep < .5) { side = wp.xz; X = vec3(1., 0., 0.); Y = vec3(0., 0., 1.); } // a gentle slope is seen from above
  f = 1. - smoothstep(.2, .62, px * 3.3); if (f > 0.) { vec2 q = grain(side, a.x); b = vnd(q); G += (X * (b.y * 2.7 - b.z * 2.6) + Y * (b.y * 1.9 + b.z * 3.7)) * .034 * f * mix(.4, 1., steep); o *= 1. - .25 * f * smoothstep(.45, .1, b.x); }
  f = (1. - smoothstep(.2, .62, px * 11.)) * (.3 + .7 * smoothstep(.35, .75, b.x)) * (.35 + .65 * smoothstep(.3, .7, a.x)); if (f > 0.) { // coarse here, smooth there: the same grain everywhere looks like a pattern printed on it
     b = vnd(mat2(.8, .6, -.6, .8) * side * 11.); G += (X * (b.y * .8 + b.z * -.6) + Y * (b.y * .6 + b.z * .8)) * .15 * f; o *= 1. - .16 * f * smoothstep(.45, .1, b.x); }
  f = 1. - smoothstep(.2, .62, px * 37.); if (f > 0.) { b = vnd(side * 37.); G += (X * b.y + Y * b.z) * .2 * f; }
  cav *= mix(1., o, uFxRelief); G -= n * dot(G, n); return normalize(n - G * uFxRelief);
}
vec3 wallRelief(vec3 wp, vec3 n, float px, float kind, inout float cav){
  if (uFxRelief < .004 || uPass > .5 || px > .3) return n;
  vec3 X = vec3(-n.z, 0., n.x); float l = length(X.xz); if (l < .3) return n; X /= l; vec2 p = vec2(dot(wp, X), wp.y), g = vec2(0.); float o = 1., f;
  if (kind > .5) { // tiles, laid as they are painted (structMaterial): a groove round each, a cushion of glaze, and none of them set quite true
    vec2 z = vec2(.62, .31), t = p * vec2(1., 1.02) / z, id = floor(t), q = fract(t) - .5; f = 1. - smoothstep(.06, .2, px); vec2 r = vec2(h21(id + 2.3), h21(id + 8.1)) - .5, e = abs(q), W = max(vec2(.012), px * .8 / z);
    g = -r * .075 * f + sign(q) * smoothstep(.5 - W * 3., vec2(.5), e) * .2 * f * .012 / W; o = 1. - .35 * f * max(smoothstep(.5 - W.x * 2., .5, e.x) * .012 / W.x, smoothstep(.5 - W.y * 2., .5, e.y) * .012 / W.y); }
  else { // concrete: flat to the hand, not to a lamp
    vec3 a; f = 1. - smoothstep(.2, .62, px * 1.7); if (f > 0.) { a = vnd(p * 1.7 + 5.); g += a.yz * .03 * f; } f = 1. - smoothstep(.2, .62, px * 9.); if (f > 0.) { a = vnd(p * 9.); g += a.yz * .045 * f; } f = 1. - smoothstep(.2, .62, px * 47.); if (f > 0.) { a = vnd(p * 47.); g += a.yz * .07 * f; } }
  cav *= mix(1., o, uFxRelief); return normalize(n - (X * g.x + vec3(0., 1., 0.) * g.y) * uFxRelief);
}
#endif
`;
