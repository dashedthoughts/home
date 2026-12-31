// THE AIR OF THE WORLD OF LIGHT. The haze itself is the one every surface has (fogged in lib.js), in the colour of the place you are in; here is what hangs in it: the light of the tower, of the wall of fire and of the hall.
// It is a sum and no walk: how much light of a lamp or of a long tube falls into even haze on the way from here to there is known exactly. So it costs one look at the depth and some arithmetic in a pass that
// touches every point anyway (screen.js), it has no steps, no grain and no edge round anything, and no cloud ever stands in the middle of the picture.
//   GAS_U   the uniforms, shared by every shader. uGas.x = 0: there is none, and every other ride is what it was
//   GAS     GLSL for screen.js: c = gas(uv, c)
//   SKY     GLSL for the painted sky (lib.js): the same haze as fogged() lays over the houses, so that the plain has no edge
//   seen()  a colour as the finished picture shows it, back into the light that gives it
// Who sets it, and the colours of every place: field/air.js. lib.js reads this file, so nothing of the road or of a map may be asked for here.
import { Color, Vector4 } from 'three';

const V4 = (n) => Array.from({ length: n }, () => new Vector4(0, -1e4, 0, 1)), C = (n) => Array.from({ length: n }, () => new Color(0, 0, 0));
export const GAS_U = {
  uGas: { value: new Vector4(0, 0, 12, 0) },     // how much of all this there is, 0..1 · where the mist lies under a bridge: its height, how soft it ends upwards (metres), how thick it is
  uGasF: { value: new Color(0, 0, 0) },          // its colour: that of the haze at the horizon
  uGasB: { value: new Color(0, 0, 0) },          // what black is in this place
  uGasT: { value: new Vector4(0, 0, 1e4, 0) }, uGasTc: { value: new Color(0, 0, 0) }, // the tower: x, z, its tip, its foot, and its light
  uGasP: { value: V4(3) }, uGasPc: { value: C(3) }, // three lamps: where, how wide the light sits, and its colour
  uAirZ: { value: new Vector4(0, 0, 0, 0) },     // the sky straight above, and 1 when the sky is that of this world
  uAirMost: { value: 0 },                        // how much of a thing the haze always leaves standing, 0 = nothing
};
export const GAS = /* glsl */ `
uniform vec4 uGas, uGasT, uGasP[3]; uniform vec3 uGasF, uGasB, uGasTc, uGasPc[3];
// the light of a lamp that falls into even haze along a line of sight of L metres. oo, ow, ww: from the lamp to the lens (o) and the way you look (w), multiplied with one another; r = how wide the lamp is. 1 = you look right into it from far away
float gasLamp(float oo, float ow, float ww, float r, float L){ float h = sqrt(max((ww * (oo + r * r) - ow * ow), 1e-3)), k = (atan((ww * L + ow) / h) - atan(ow / h)) * r / h * .3183; return k * k; }
vec3 gasBall(vec4 p, vec3 c, vec3 at, vec3 w, float L){ vec3 o = at - p.xyz; return c * gasLamp(dot(o, o), dot(o, w), 1., p.w, L); }
vec3 gas(vec2 uv, vec3 c){
  if (uGas.x <= 0.) return c;
  float z = deep(uv); vec4 q = uInvP * vec4(vec3(uv, z) * 2. - 1., 1.); vec3 at = uCamW[3].xyz, v = mat3(uCamW) * (q.xyz / q.w); float d = max(length(v), .01), L = z >= 1. ? 5000. : d; vec3 w = v / d;
  vec3 lit = uGasB * L / (L + 7.);                                   // no black is ever quite black, but for the machine under your hands
  // the tower: a tube that stands on end. Looked at from above it is a lamp on a map
  vec2 o = at.xz - uGasT.xy; float ow = dot(o, w.xz), ww = dot(w.xz, w.xz) + 1e-4, y = at.y + w.y * clamp(-ow / ww, 0., L);
  lit += uGasTc * gasLamp(dot(o, o), ow, ww, 60., L) * smoothstep(uGasT.z + 70., uGasT.z - 90., y) * (.35 + .65 * exp(-max(0., y - uGasT.w) / 110.));
  lit += gasBall(uGasP[0], uGasPc[0], at, w, L) + gasBall(uGasP[1], uGasPc[1], at, w, L) + gasBall(uGasP[2], uGasPc[2], at, w, L);
  // the mist far under a bridge: the sum of e^-height along the way, known exactly. Whatever goes down into it is gone, and from above it is one still surface
  float a = clamp((at.y - uGas.y) / uGas.z, -1., 14.), e = clamp(-w.y * L / uGas.z, -20., a + 1.), way = exp(-a) * (abs(e) < .02 ? L : L * (exp(e) - 1.) / e), t = exp(-min(uGas.w * way, 20.));
  return mix(c, mix(uGasF, c, t) + lit, uGas.x);
}
`;

/** the air in a direction that stands y over the horizon (sine), 0 = level: by the same sum as fogged(), so nothing that fades into it has an edge, and lightest right over the horizon */
export const LIGHT_AIR = /* glsl */ `
uniform vec4 uAirZ;
vec3 lightAir(float y){ y = max(y, 0.); return mix(mix(uFog, uFogTop, clamp(y * 3.2 + .1 - .1 * exp(-y * 30.), 0., 1.)), uAirZ.rgb, smoothstep(.24, .8, y)) + uFog * .34 * exp(-y / .045); }
`;
export const SKY = /* glsl */ `${LIGHT_AIR}
// lightest at the horizon, nearly black overhead, and two level bands that stand still. In the field the dome of field/vast.js lies over it, with the same air
vec3 lightSky(vec3 d, float az){
  float y = d.y, a = abs(fract(az + .17) - .5), b = abs(fract(az + .62) - .5);
  return lightAir(y) + uFog * (.16 * exp(-sq((y - .139) / .012)) * smoothstep(.36, .25, a) + .13 * exp(-sq((y - .242) / .013)) * smoothstep(.30, .19, b)); }
`;

const curve = (o) => { const v = (o / 255) ** 2.2, c = (v + Math.sqrt(v * v + 0.0128 * v)) / 2, a = 2.51 - 2.43 * c, b = 0.03 - 0.59 * c; return (-b + Math.sqrt(b * b + 0.56 * a * c)) / (2 * a) / 1.15; }; // the last pass read backwards (post.js): the screen, the toe, the tone curve, the exposure
/** [red, green, blue] as a picker reads them off the finished picture, 0..255: the light that comes out as that */
export const seen = (v, c = new Color()) => c.setRGB(curve(v[0]), curve(v[1]), curve(v[2]));
