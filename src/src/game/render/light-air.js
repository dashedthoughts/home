// THE AIR OF THE WORLD OF LIGHT. Haze that lies low over the floor and lets what is far stand in it, in the colour of the place you are in, with the light of the tower, of the wall of fire and of the hall hanging in it.
// It is a sum and no walk: how much haze lies on a line of sight, and how much light of a lamp or of a long tube falls into it on the way, are both known exactly. So it costs one look at the depth and some arithmetic in a pass that
// touches every point anyway (screen.js), it has no steps, no grain and no edge round anything, and no cloud ever stands in the middle of the picture.
//   GAS_U   the uniforms, shared by the last pass, the black glass of the road (field/road.js) and the dark stuff (field/stuff.js). uGas.x = 0: there is none, and every other ride is what it was
//   GAS     GLSL for screen.js: c = gas(uv, c)
//   SKY     GLSL for the painted sky (lib.js): the same haze as fogged() lays over the houses, so that the plain has no edge
//   seen()  a colour as the finished picture shows it, back into the light that gives it
// Who sets it, and the colours of every place: field/air.js. lib.js reads this file, so nothing of the road or of a map may be asked for here.
import { Color, Vector4 } from 'three';

const V4 = (n) => Array.from({ length: n }, () => new Vector4(0, 0, 0, 1)), C = (n) => Array.from({ length: n }, () => new Color(0, 0, 0));
export const GAS_U = {
  uGas: { value: new Vector4(0, 0, 30, 0.002) }, // how much of it there is, 0..1 · the height of the floor it lies on · metres to where a third of it is left · how thick it is at the floor, for each metre
  uGasC: { value: new Color(0, 0, 0) },          // the haze between the houses
  uGasF: { value: new Color(0, 0, 0) },          // the haze at the horizon: what everything far away stands in, and what lies in the glass
  uGasB: { value: new Color(0, 0, 0) },          // what black is in this place
  uGasT: { value: new Vector4(0, 0, 1e4, 0) }, uGasTc: { value: new Color(0, 0, 0) }, // the tower: x, z, its tip, its foot, and its light
  uGasP: { value: V4(3) }, uGasPc: { value: C(3) }, // three lamps: where, and how wide the light sits
  uGasD: { value: 0 },                           // its slow drift
  uAirZ: { value: new Vector4(0, 0, 0, 0) },     // the sky straight above, and 1 when the sky is that of this world
  uAirMost: { value: 0 },                        // how much of a thing the haze always leaves standing, 0 = nothing
};
export const GAS = /* glsl */ `
uniform vec4 uGas, uGasT, uGasP[3]; uniform vec3 uGasC, uGasF, uGasB, uGasTc, uGasPc[3]; uniform float uGasD;
// the light of a lamp that falls into even haze along a line of sight of L metres: o = from the lamp to the lens, w = the way you look, r = how wide the lamp is. 1 = you look right into it from far away
float gasLamp(float oo, float ow, float ww, float r, float L){ float h = sqrt(max(ww * (oo + r * r) - ow * ow, 1e-3)); return (atan((ww * L + ow) / h) - atan(ow / h)) * r / h * .3183; }
vec3 gasBall(vec3 o, vec3 w, float r, float L){ return vec3(gasLamp(dot(o, o), dot(o, w), 1., r, L)); }
vec3 gas(vec2 uv, vec3 c){
  if (uGas.x <= 0.) return c;
  float z = deep(uv); vec4 q = uInvP * vec4(vec3(uv, z) * 2. - 1., 1.); vec3 at = uCamW[3].xyz, v = mat3(uCamW) * (q.xyz / q.w); float d = max(length(v), .01), L = z >= 1. ? 5000. : d; vec3 w = v / d;
  float a = clamp((at.y - uGas.y) / uGas.z, -1., 12.), k = w.y / uGas.z, e = clamp(-k * L, -20., a + 1.);  // it thins out upwards. The sum of e^-height along the way; under its floor it grows no thicker
  float way = exp(-a) * (abs(e) < .02 ? L : L * (exp(e) - 1.) / e); if (e > a + .999) way = exp(-a) * (exp(e) - 1.) / max(-k, 1e-4) + max(0., L + e / k) * 2.72;
  vec2 p = at.xz + w.xz * min(L, 700.); way *= 1. + .13 * sin(p.x * .0047 + uGasD) * sin(p.y * .0039 - uGasD * .7) + .07 * sin((p.x + p.y) * .009 + uGasD * 1.6);  // a little more here, a little less there, hundreds of metres wide
  float t = exp(-min(uGas.w * way * L / (L + 22.), 20.)), hot = max(c.r, max(c.g, c.b));                // clear round you: the machine stands in no veil
  vec3 haze = mix(uGasC, uGasF, smoothstep(90., 900., L)) * (1. - t) + uGasB * L / (L + 9.);
  // the tower: a tube that stands on end. Looked at from above it is a lamp on a flat map
  vec2 o = at.xz - uGasT.xy; float ow = dot(o, w.xz), ww = dot(w.xz, w.xz) + 1e-4, y = at.y + w.y * clamp(-ow / ww, 0., L);
  haze += uGasTc * gasLamp(dot(o, o), ow, ww, 26., L) * smoothstep(uGasT.z + 90., uGasT.z - 60., y) * (.22 + .78 * exp(-max(0., y - uGasT.w) / 90.));
  haze += uGasPc[0] * gasLamp(dot(at - uGasP[0].xyz, at - uGasP[0].xyz), dot(at - uGasP[0].xyz, w), 1., uGasP[0].w, L) + uGasPc[1] * gasLamp(dot(at - uGasP[1].xyz, at - uGasP[1].xyz), dot(at - uGasP[1].xyz, w), 1., uGasP[1].w, L) + uGasPc[2] * gasLamp(dot(at - uGasP[2].xyz, at - uGasP[2].xyz), dot(at - uGasP[2].xyz, w), 1., uGasP[2].w, L);
  return mix(c, c * mix(t, 1., .8 * smoothstep(.2, 1.1, hot)) + haze, uGas.x);  // what burns shines through
}
`;

export const SKY = /* glsl */ `
uniform vec4 uAirZ;
// lightest at the horizon, nearly black overhead, and two level bands that stand still. The first two colours are those of fogged(), by the same sum
vec3 lightSky(vec3 d, float az){
  float y = d.y; vec3 c = mix(mix(uFog, uFogTop, clamp(y * 3.2 + .1, 0., 1.)), uAirZ.rgb, smoothstep(.24, .8, y));
  float a = abs(fract(az + .17) - .5), b = abs(fract(az + .62) - .5);
  return c + uFog * (.16 * exp(-sq((y - .139) / .012)) * smoothstep(.36, .25, a) + .13 * exp(-sq((y - .242) / .013)) * smoothstep(.30, .19, b)); }
`;

const curve = (o) => { const v = (o / 255) ** 2.2, c = (v + Math.sqrt(v * v + 0.0128 * v)) / 2, a = 2.51 - 2.43 * c, b = 0.03 - 0.59 * c; return (-b + Math.sqrt(b * b + 0.56 * a * c)) / (2 * a) / 1.15; }; // the last pass read backwards (post.js): the screen, the toe, the tone curve, the exposure
/** [red, green, blue] as a picker reads them off the finished picture, 0..255: the light that comes out as that */
export const seen = (v, c = new Color()) => c.setRGB(curve(v[0]), curve(v[1]), curve(v[2]));
